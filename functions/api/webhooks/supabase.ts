// POST /api/webhooks/supabase
//
// Receives Supabase Database Webhook events on the auth.users table and
// mirrors changes into our D1 users table.
//
// Security model:
// - Supabase Database Webhooks have no built-in signing; security is
//   shared-secret-in-header. Configure Supabase to send
//   Authorization: Bearer ${SUPABASE_WEBHOOK_SECRET} on every request.
// - We reject any request without that exact header (401, no body leak).
// - Constant-time secret comparison to avoid timing-based extraction.
// - Idempotent: retry-safe via webhook_events.id PK and INSERT OR IGNORE.
//
// Supabase Database Webhook payload shape (auth.users):
//   {
//     "type":   "INSERT" | "UPDATE" | "DELETE",
//     "table":  "users",
//     "schema": "auth",
//     "record":     <new row>      // null for DELETE
//     "old_record": <previous row> // null for INSERT
//   }

import type { Env } from "../../_middleware";
import { json, jsonError, err401 } from "../../_lib/errors";
import { getUserById, upsertUserFromSupabase, recordNewsletterOptIn } from "../../_lib/db";
import { notifyNewSignup } from "../../_lib/notify";
import { siteTag, webhookPlan } from "../../_lib/signup-site";
import { recordSignupSource } from "../../_lib/signup-source";
import { SITE_KEY } from "../../_lib/site-key";

interface SupabaseAuthRecord {
  id: string;
  email: string | null;
  phone?: string | null;
  raw_user_meta_data?: Record<string, unknown> | null;
  raw_app_meta_data?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
  email_confirmed_at?: string | null;
  banned_until?: string | null;
  deleted_at?: string | null;
}

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE";
  table: string;
  schema: string;
  record: SupabaseAuthRecord | null;
  old_record: SupabaseAuthRecord | null;
}

const BEARER_PREFIX = "Bearer ";

// Constant-time string comparison. Does NOT leak via early-exit; only the
// length is checkable (a non-issue for high-entropy secrets we generate).
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // 1. Verify shared secret. Accept either header name:
  //    - X-Webhook-Secret: <secret>          (preferred; Supabase's pg_net
  //                                            strips Authorization headers
  //                                            for SSRF safety)
  //    - Authorization: Bearer <secret>       (fallback for non-pg_net senders)
  const xSecret = context.request.headers.get("X-Webhook-Secret")?.trim() ?? "";
  const authHeader = context.request.headers.get("Authorization") ?? "";
  const bearerSecret = authHeader.startsWith(BEARER_PREFIX)
    ? authHeader.slice(BEARER_PREFIX.length).trim()
    : "";
  const presented = xSecret || bearerSecret;
  const expected = context.env.SUPABASE_WEBHOOK_SECRET ?? "";
  if (presented.length === 0 || presented.length !== expected.length) return err401();
  if (!timingSafeEqual(presented, expected)) return err401();

  // 2. Parse body
  let payload: WebhookPayload;
  try {
    payload = (await context.request.json()) as WebhookPayload;
  } catch {
    return jsonError(400, "bad_request", "Invalid JSON body");
  }
  // Diagnostic: every accepted webhook request logs what it's about, by the
  // account's id only: no email or name in the Functions logs. console.log, as
  // it is routine and the error stream stays for errors (if wrangler pages
  // deployment tail's pretty format hides it, tail with --format json).
  console.log(
    `[diag.webhook.supabase] type=${payload.type} schema=${payload.schema} table=${payload.table} record_id=${payload.record?.id ?? payload.old_record?.id ?? "(none)"}`,
  );
  if (!payload.type || !payload.table || payload.schema !== "auth") {
    return jsonError(400, "bad_request", "Unexpected payload shape");
  }
  if (payload.table !== "users") {
    // Webhook misconfigured against a different table; ignore safely.
    console.warn(`[webhook.supabase] ignoring table=${payload.table}`);
    return json({ ok: true, ignored: true });
  }

  const target = payload.record ?? payload.old_record;
  if (!target?.id) return jsonError(400, "bad_request", "Missing user id");

  // 3. Deterministic idempotency key.
  // Uses the row's updated_at (or created_at as fallback). Both are
  // identical on INSERT; on UPDATE Supabase bumps updated_at so the key
  // differs per logical change. On DELETE we read from old_record.
  // Retries of the same delivery produce the same key -> dedup.
  const ts = target.updated_at || target.created_at || "unknown";
  const eventId = `supabase:${target.id}:${payload.type}:${ts}`;

  // 3b. Shared Supabase project with machinelearningplus.com (rules in
  //     _lib/signup-site.ts): both sites' webhooks receive every auth.users
  //     change. A magic-link signup carries user_metadata.site (signin.html,
  //     signin-modal.js); only the matching site creates the row, notifies and
  //     syncs the opt-in. An UPDATE for anyone else (legacy untagged accounts,
  //     ML+ accounts) refreshes the row only if this site already has it, so
  //     existing members stay current. Untagged new accounts (Google, GitHub,
  //     one-tap, the sign-in nudge's magic link) are mirrored by no webhook:
  //     each site creates them on their first authenticated request and
  //     decides there whether they signed up here (_lib/signup-claim.ts).
  //     DELETE always applies: an account removed in Supabase is removed
  //     everywhere.
  const signupTag = siteTag(payload.record?.raw_user_meta_data);
  const plan = webhookPlan(payload.type, signupTag, SITE_KEY);
  const ownSignup = plan.own;

  // 4. Apply change FIRST (so we don't mark processed before success),
  //    then atomically insert the dedup record. Race-safe via INSERT OR IGNORE.
  try {
    if (payload.type === "INSERT" || payload.type === "UPDATE") {
      if (plan.mirror === "skip") {
        console.log(`[webhook.supabase] ${payload.type} for site "${signupTag || "(untagged)"}" skipped on ${SITE_KEY}: ${target.id}`);
      } else if (!payload.record?.email) {
        // Email-less users not supported (Supabase provider config blocks them).
        console.warn(`[webhook.supabase] user without email: ${target.id}`);
      } else if (plan.mirror === "refresh" && !(await getUserById(context.env.DB, payload.record.id))) {
        console.log(`[webhook.supabase] UPDATE for site "${signupTag || "(untagged)"}" skipped on ${SITE_KEY} (no row here): ${target.id}`);
      } else {
        const meta = payload.record.raw_user_meta_data ?? {};
        await upsertUserFromSupabase(context.env.DB, {
          id: payload.record.id,
          email: payload.record.email,
          display_name:
            (meta.full_name as string) ||
            (meta.name as string) ||
            payload.record.email.split("@")[0],
          avatar_url: (meta.avatar_url as string) || undefined,
          // Set only for this site's own signups; a refresh never attributes.
          signup_site: ownSignup ? SITE_KEY : undefined,
        });
      }
    } else if (payload.type === "DELETE") {
      // Soft-delete: set deleted_at, retain row for FK integrity + audit.
      const now = Math.floor(Date.now() / 1000);
      await context.env.DB
        .prepare("UPDATE users SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL")
        .bind(now, target.id)
        .run();
      // Phase 1.4: revoke all active sessions for this user (D1 + KV).
      const sids = await context.env.DB
        .prepare("SELECT session_id FROM sessions WHERE user_id = ? AND revoked_at IS NULL")
        .bind(target.id)
        .all<{ session_id: string }>();
      await context.env.DB
        .prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
        .bind(now, target.id)
        .run();
      const sessionIds = (sids.results || []).map(r => r.session_id);
      await Promise.all(
        sessionIds.map(sid =>
          context.env.KV.put(`revoked:${sid}`, "1", { expirationTtl: 7200 }).catch(() => {}),
        ),
      );
      // Belt+suspenders: also flip the user-level KV flag (used by anything
      // that checks user-revoked rather than session-revoked).
      await context.env.KV
        .put(`user-revoked:${target.id}`, "1", { expirationTtl: 7 * 24 * 60 * 60 })
        .catch((e) => console.warn(`[webhook.supabase] KV revoke failed: ${e}`));
      // Subscription cancellation, refund processing, and Paddle/Razorpay
      // API cleanup land in Phase 4 (payments) — flagged in audit_log here
      // so the eventual cleanup cron can pick them up.
    }
  } catch (e) {
    const msg = (e as Error).message;
    console.error(`[webhook.supabase] apply failed: ${msg}`);
    // Record the failure so we can replay later if needed.
    await context.env.DB
      .prepare(
        "INSERT OR IGNORE INTO webhook_events (id, provider, payload_json, processed_at, error_message) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(eventId, "supabase", JSON.stringify(payload), null, msg)
      .run()
      .catch(() => {});
    return jsonError(500, "internal", "Webhook apply failed");
  }

  // 5. Mark processed atomically. INSERT OR IGNORE handles concurrent retries:
  //    if another concurrent request already inserted this id, we skip — same
  //    end state.
  const now = Math.floor(Date.now() / 1000);
  const dedupResult = await context.env.DB
    .prepare(
      "INSERT OR IGNORE INTO webhook_events (id, provider, payload_json, processed_at) VALUES (?, ?, ?, ?)",
    )
    .bind(eventId, "supabase", JSON.stringify(payload), now)
    .run();
  const isReplay = (dedupResult.meta?.changes ?? 0) === 0;

  if (!isReplay) {
    // 6. Audit log only on first-processing (not replays).
    await context.env.DB
      .prepare(
        "INSERT INTO audit_log (user_id, actor, action, ref, at) VALUES (?, 'webhook', ?, ?, ?)",
      )
      .bind(target.id, `supabase.user.${payload.type.toLowerCase()}`, target.id, now)
      .run()
      .catch((e) => console.warn(`[webhook.supabase] audit_log insert failed: ${e}`));

    // 7. Admin "new signup" notification: on a CONFIRMED signup only, and only
    //    for this site's tag (OAuth accounts arrive untagged and are notified
    //    at first sight instead, by _lib/signup-claim.ts).
    //    INSERT with email already confirmed = pre-confirmed tagged signup.
    //    UPDATE that flips email_confirmed_at null -> set = magic-link confirm.
    //    Raw INSERTs without confirmation (unclicked magic links / typos) are
    //    intentionally skipped. notifyNewSignup() is flag-gated + KV-deduped.
    const rec = payload.record;
    const justConfirmed = ownSignup && (
      (payload.type === "INSERT" && !!rec?.email_confirmed_at) ||
      (payload.type === "UPDATE" && !!rec?.email_confirmed_at && !payload.old_record?.email_confirmed_at));
    if (justConfirmed && rec?.email) {
      const provider = (rec.raw_app_meta_data?.provider as string) || undefined;
      // Signup attribution: signin.html stamps these into user_metadata on the
      // magic-link path (OAuth signups have none; the email just omits rows).
      const meta = rec.raw_user_meta_data ?? {};
      const source = {
        page: (meta.signup_page as string | undefined) || undefined,
        trigger: (meta.signup_trigger as string | undefined) || undefined,
        next: (meta.signup_next as string | undefined) || undefined,
      };
      context.waitUntil(
        notifyNewSignup(context.env, { id: rec.id, email: rec.email, provider }, source),
      );
      // The same source, saved onto the account (set once): the magic link may
      // be opened on another device, where no parked source exists.
      context.waitUntil(
        recordSignupSource(context.env.DB, rec.id, source).catch((e) =>
          console.warn(`[webhook.supabase] signup source not saved: ${e}`),
        ),
      );
      // 8. Newsletter consent sync (Phase 6/A): the sign-in nudge records the
      //    opt-in as marketing_opt_in in user_metadata on the magic-link path.
      //    Confirmed-only, same gate as the admin email — an unclicked or
      //    typo'd magic-link address must never enter newsletter_subs.
      //    (OAuth opt-ins arrive via /api/newsletter/claim-optin instead.)
      if (rec.raw_user_meta_data?.marketing_opt_in) {
        const source =
          (rec.raw_user_meta_data?.marketing_opt_in_source as string) || "signup";
        context.waitUntil(
          recordNewsletterOptIn(context.env.DB, {
            userId: rec.id,
            email: rec.email,
            source,
          }).catch((e) =>
            console.warn(`[webhook.supabase] newsletter opt-in sync failed: ${e}`),
          ),
        );
      }
    }
  }

  return json({ ok: true, type: payload.type, user_id: target.id, replay: isReplay });
};

// GET is forbidden — webhook endpoints should never accept GET.
export const onRequestGet: PagesFunction<Env> = async () => {
  return jsonError(405, "method_not_allowed", "POST only");
};
