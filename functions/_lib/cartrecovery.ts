// Abandoned-checkout recovery. THREE touches since the daily-funnel playbook
// (Section 5C.1): rescue friction at FULL PRICE first, discount only if the
// price really was the blocker, then one clean close.
//
//   touch 1   1 to 2h    ZERO discount. Names the real reasons a checkout
//                        stalls, and answers the two questions that actually
//                        hold people up: the 14-day refund and the
//                        company-ready invoice.
//   touch 2   22 to 24h  Single-use 15% Paddle code, 24h expiry, restricted to
//                        the price they were looking at where we know it.
//   touch 3   44 to 46h  The code has 2 to 4h left. Last note, then silence.
//
// What changed and why: the old flow led with 15% off at the 2h mark. That
// answered a question most leads had not asked, left full-price revenue on the
// table, and taught anyone who noticed that abandoning a checkout is worth 15%.
// Moving the code to touch 2 means the discount is only ever spent on the
// people who did not come back without one.
//
// Copy lives in _data/lifecycle-emails.json under cart-recovery-1/2/3 and
// renders through the LIFECYCLE registry, so the admin dashboard can edit it
// like every other email. It used to be inline string arrays in this file,
// which is why it was the last copy nobody could edit without a deploy.
//
// Sender is Akshay, like every other non-receipt email (playbook Section 3).
import type { Env } from "../_middleware";
import { ensureIntentTable } from "../api/signal";
import { paddleApiBase } from "./paddle";
import { sendMail } from "./email";
import { renderEmail, SENDER, REPLY_TO, type TemplateData } from "./email-templates";
// Recovery mail is part of buying, so it comes from Guyen, who looks after
// buying and support (owner, 2026-10-18; Akshay keeps the lessons). From a
// person, like every other non-receipt email on this site: a support alias
// offering a coupon reads as marketing, a note from a person asking what went
// wrong reads as a question, and it is the reply that is actually useful.
const RECOVERY_SENDER = SENDER;
const RECOVERY_REPLY_TO = REPLY_TO;
import { notifyAdminEvent } from "./notify";

const SWEEP_INTERVAL = 1800;          // seconds between real runs
// Touch 1 band. The playbook says 1 to 2h; the band is widened to 4h on
// purpose, because the sweep is throttled to one run per 30 minutes and capped
// at MAX_SENDS_PER_SWEEP, so a 2h band can silently drop a lead on a busy
// afternoon and a friction rescue at 3h is still a friction rescue. The old
// band ran to 48h, which is why nothing was ever dropped before.
const MIN_AGE = 1 * 3600;
const MAX_AGE = 4 * 3600;
const MAX_SENDS_PER_SWEEP = 10;
// Touch 2 mints the code, so its clock starts at touch 2, not at the lead.
const T2_MIN = 22 * 3600;
const T2_MAX = 24 * 3600;
const CODE_HOURS = 24;                // how long the touch-2 code lives
// Touch 3 lands 22h after touch 2, which leaves the code 2 to 4h of life.
const T3_MIN = 20 * 3600;
const T3_MAX = 22 * 3600;

interface PaddleEnv { PADDLE_API_KEY?: string }

function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 120;
}

function genCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let tail = "";
  const buf = new Uint8Array(5);
  crypto.getRandomValues(buf);
  for (const b of buf) tail += chars[b % chars.length];
  return "BACK15" + tail;
}

async function paddleGet(env: PaddleEnv, path: string): Promise<any | null> {
  try {
    const resp = await fetch(paddleApiBase(env.PADDLE_API_KEY!) + path, {
      headers: { Authorization: `Bearer ${env.PADDLE_API_KEY}` },
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch (_) { return null; }
}

// Has this email completed (or be mid-flight on) a Paddle transaction?
// Authoritative check against Paddle itself, so buyers whose checkout email
// differs from any site account are never nagged.
//
// Three answers, not two. null means Paddle could not be asked, and a caller
// must then send nothing and leave no marker, so the next sweep tries again.
// Reading a failed lookup as "no" would nag people who have already paid.
export async function hasPurchased(env: PaddleEnv, email: string): Promise<boolean | null> {
  const cust = await paddleGet(env, `/customers?email=${encodeURIComponent(email)}`);
  if (!Array.isArray(cust?.data)) return null;
  const id = cust.data[0]?.id;
  if (!id) return false;
  const tx = await paddleGet(env, `/transactions?customer_id=${encodeURIComponent(id)}&per_page=10`);
  if (!Array.isArray(tx?.data)) return null;
  const rows: Array<{ status?: string }> = tx.data;
  return rows.some((t) => ["completed", "paid", "billed"].includes(t.status || ""));
}

/* RENEWAL PRICE LOCK (owner decision 2026-10-18). Every discount here can
   create a subscription, and every one of them recurs, so a renewal charges
   what the customer first paid. Paddle defaults `recur` to false, which turns
   a welcome discount into a silent price rise at the first renewal: a 30% code
   is a 43% jump a year later, arriving with no warning and no conversation.
   `recur` is a required field rather than an optional one so that a new caller
   has to make the decision rather than inherit Paddle's. */
// Generic single-use percentage code (shared with the price-alert flow).
//
// Two entry points for one job. The boolean one is what pass.ts, pricealerts.ts
// and offer.ts have always called, and it keeps its contract exactly.
//
// The WithId one exists because payments.discount_id holds PADDLE'S ID, never
// the code string. A programme that keeps only the code it sent can report how
// many codes went out and can never match one to the payment that redeemed it,
// so every personal-code flow here has been able to measure its cost and not
// its return. Keeping the id at mint time is the only moment it is free.
export async function createPaddleDiscount(
  env: PaddleEnv,
  o: { code: string; percent: string; expiresAt: number; priceIds?: string[]; description: string;
       recur: boolean },
): Promise<boolean> {
  return (await createPaddleDiscountWithId(env, o)).ok;
}

export async function createPaddleDiscountWithId(
  env: PaddleEnv,
  o: { code: string; percent: string; expiresAt: number; priceIds?: string[]; description: string;
       recur: boolean },
): Promise<{ ok: boolean; id: string | null }> {
  try {
    const body: Record<string, unknown> = {
      description: o.description,
      type: "percentage",
      amount: o.percent,
      enabled_for_checkout: true,
      code: o.code,
      usage_limit: 1,
      recur: o.recur,
      maximum_recurring_intervals: null,   // null = for as long as they stay
      expires_at: new Date(o.expiresAt * 1000).toISOString(),
    };
    if (o.priceIds && o.priceIds.length) body.restrict_to = o.priceIds;
    const resp = await fetch(paddleApiBase(env.PADDLE_API_KEY!) + "/discounts", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.PADDLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!resp.ok) return { ok: false, id: null };
    /* ok stays true even when the body cannot be read. The discount exists at
       this point: reporting a failure would send the caller off to mint a
       second one, and the first would still be live and redeemable. A missing
       id costs a row in a report; a duplicate code costs money. */
    try {
      const b = (await resp.json()) as { data?: { id?: string } };
      return { ok: true, id: b.data?.id || null };
    } catch (_) {
      return { ok: true, id: null };
    }
  } catch (_) { return { ok: false, id: null }; }
}

async function createDiscount(
  env: PaddleEnv, code: string, priceId: string | null,
): Promise<boolean> {
  try {
    const body: Record<string, unknown> = {
      description: "Checkout recovery (auto)",
      type: "percentage",
      amount: "15",
      enabled_for_checkout: true,
      code,
      usage_limit: 1,
      recur: true,
      maximum_recurring_intervals: null,
      expires_at: new Date(Date.now() + CODE_HOURS * 3600 * 1000).toISOString(),
    };
    if (priceId) { body.restrict_to = [priceId]; }
    const resp = await fetch(paddleApiBase(env.PADDLE_API_KEY!) + "/discounts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.PADDLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    return resp.ok;
  } catch (_) { return false; }
}

/* Opens, clicks and a one-click unsubscribe, like every other email here, so
   the contact centre can show what a recovery note led to. Only for a lead
   with an account on this site: the open and click ledger is keyed by account,
   so a checkout email that matches no account goes out untracked, as before.
   Same signature as the brain's (userSig); computed here because brain.ts
   reaches this file through pass.ts, and importing it back would be a cycle. */
type TrackEnv = { DB: D1Database; EMAIL_UNSUB_SECRET?: string };

async function accountFor(env: TrackEnv, userId: string | null, email: string): Promise<string | null> {
  if (userId) return userId;
  const r = await env.DB.prepare("SELECT id FROM users WHERE email = ?1 COLLATE NOCASE AND deleted_at IS NULL LIMIT 1")
    .bind(email).first<{ id: string }>().catch(() => null);
  return r?.id ?? null;
}

async function trackData(env: TrackEnv, uid: string | null, key: string): Promise<TemplateData> {
  if (!uid || !env.EMAIL_UNSUB_SECRET) return {};
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.EMAIL_UNSUB_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const raw = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(uid));
  const sig = [...new Uint8Array(raw)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return {
    track: { uid, sig, key },
    unsubscribe_url: `https://r-statistics.co/api/email/unsubscribe?u=${encodeURIComponent(uid)}&t=${sig}&k=${encodeURIComponent(key)}`,
  };
}

async function logSent(env: TrackEnv, uid: string | null, email: string, key: string, meta: string): Promise<void> {
  if (!uid) return;
  await env.DB.prepare(
    "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, 'sent', ?4, ?5)",
  ).bind(uid, email, key, Math.floor(Date.now() / 1000), meta.slice(0, 180)).run().catch(() => {});
}

function recoveryLink(code: string, src: string): string {
  return `https://r-statistics.co/pricing.html?code=${encodeURIComponent(code)}&src=${src}`;
}

function rendered(template: string, d: TemplateData): { subject: string; html: string; text: string } | null {
  const r = renderEmail(template, d);
  return r ? { subject: r.subject, html: r.html, text: r.text } : null;
}

/** Touch 1, 1 to 2h, no discount. Kept as a named export because the admin
 *  recovery-test endpoint renders it for preview. */
export function recoveryEmail(_code: string, data: TemplateData = {}): { subject: string; html: string; text: string } {
  return rendered("cart-recovery-1", { ...data, checkout_url: "https://r-statistics.co/pricing.html?src=recovery" })
    ?? { subject: "", html: "", text: "" };
}

/** Touch 2, 22 to 24h, carries the 15% code. */
export function recoveryCodeEmail(code: string, data: TemplateData = {}): { subject: string; html: string; text: string } {
  return rendered("cart-recovery-2", { ...data, code, checkout_url: recoveryLink(code, "recovery2") })
    ?? { subject: "", html: "", text: "" };
}

/** Touch 3, the final 2 to 4h reminder. */
export function reminderEmail(code: string, hoursLeft = 3, data: TemplateData = {}): { subject: string; html: string; text: string } {
  return rendered("cart-recovery-3", { ...data, code, hours_left: hoursLeft, checkout_url: recoveryLink(code, "recovery3") })
    ?? { subject: "", html: "", text: "" };
}

// Touch 2: every touch-1 recovery T2_MIN..T2_MAX old whose lead still has not
// bought. This is where the 15% code is MINTED, which is the whole point of the
// three-touch shape: a lead who came back on touch 1 never costs a discount.
// Leads that predate this change already carry a recovery_code row from their
// touch 1; the JOIN below tolerates that, it simply reuses the stored code
// instead of minting a second one.
async function sweepCodeOffers(env: Env & PaddleEnv, now: number): Promise<void> {
  const due = await env.DB.prepare(
    "SELECT r.meta AS email, r.user_id, r.anon_id, r.at AS sent_at, r.path AS price_id, " +
    "       (SELECT c.path FROM intent_signals c WHERE c.signal = 'recovery_code' AND c.meta = r.meta " +
    "        ORDER BY c.at DESC LIMIT 1) AS code " +
    "FROM intent_signals r " +
    "WHERE r.signal = 'recovery_sent' AND r.path != 'skipped:purchased' " +
    "AND r.at BETWEEN ?1 AND ?2 " +
    "AND r.meta NOT IN (SELECT meta FROM intent_signals WHERE signal = 'recovery2_sent') " +
    "GROUP BY r.meta LIMIT 10"
  ).bind(now - T2_MAX, now - T2_MIN)
    .all<{ email: string; user_id: string | null; anon_id: string | null; sent_at: number; price_id: string | null; code: string | null }>();

  for (const d of due.results ?? []) {
    const email = (d.email || "").trim().toLowerCase();
    if (!looksLikeEmail(email)) continue;
    const bought = await hasPurchased(env, email);
    if (bought === null) continue;   // Paddle did not answer: hold, retry next sweep
    if (bought) {
      await env.DB.prepare(
        "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery2_sent', 'skipped:purchased', ?)"
      ).bind(now, d.user_id, d.anon_id, email).run().catch(() => {});
      continue;
    }
    const priceId = d.price_id && /^pri_/.test(d.price_id) ? d.price_id : null;
    let code = d.code;
    let minted = false;
    if (!code) {
      code = genCode();
      if (!(await createDiscount(env, code, priceId))) continue;  // no marker: retried next sweep
      minted = true;
    }
    const uid = await accountFor(env, d.user_id, email);
    const mail = recoveryCodeEmail(code, await trackData(env, uid, "cart-recovery-2"));
    if (!mail.subject) continue;
    const res = await sendMail(env, {
      to: { email }, subject: mail.subject, htmlBody: mail.html, textBody: mail.text,
      from: RECOVERY_SENDER, replyTo: RECOVERY_REPLY_TO,
    });
    if (!res.ok) continue;   // no marker: retried on a later sweep inside the band
    await logSent(env, uid, email, "cart-recovery-2", `code ${code}, ${priceId || "any plan"}`);
    await env.DB.prepare(
      "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery2_sent', ?, ?)"
    ).bind(now, d.user_id, d.anon_id, code, email).run().catch(() => {});
    if (minted) {
      // The code and the hour it was minted, so touch 3 can state real hours left.
      await env.DB.prepare(
        "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery_code', ?, ?)"
      ).bind(now, d.user_id, d.anon_id, code, email).run().catch(() => {});
    }
    await notifyAdminEvent(env, {
      subject: `Recovery code sent: ${email}`,
      headline: "Checkout recovery touch 2 sent (15% code)",
      rows: [["Lead", email], ["Code", code], ["Price", priceId || "any plan"]],
      replyTo: email,
    });
  }
}

// Touch 3: the close. Fires T3_MIN..T3_MAX after touch 2, which leaves the
// 24h code 2 to 4h of life, and states the real figure rather than a fixed
// phrase, because the band is two hours wide.
async function sweepFinalReminders(env: Env & PaddleEnv, now: number): Promise<void> {
  const due = await env.DB.prepare(
    "SELECT r.meta AS email, r.user_id, r.anon_id, r.at AS sent_at, r.path AS code FROM intent_signals r " +
    "WHERE r.signal = 'recovery2_sent' AND r.path != 'skipped:purchased' AND r.path != '' " +
    "AND r.at BETWEEN ?1 AND ?2 " +
    "AND r.meta NOT IN (SELECT meta FROM intent_signals WHERE signal = 'recovery3_sent') " +
    "GROUP BY r.meta LIMIT 10"
  ).bind(now - T3_MAX, now - T3_MIN)
    .all<{ email: string; user_id: string | null; anon_id: string | null; sent_at: number; code: string }>();

  for (const d of due.results ?? []) {
    const email = (d.email || "").trim().toLowerCase();
    if (!looksLikeEmail(email) || !d.code) continue;
    const bought = await hasPurchased(env, email);
    if (bought === null) continue;   // Paddle did not answer: hold, retry next sweep
    if (bought) {
      await env.DB.prepare(
        "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery3_sent', 'skipped:purchased', ?)"
      ).bind(now, d.user_id, d.anon_id, email).run().catch(() => {});
      continue;
    }
    const hoursLeft = Math.max(1, Math.round((d.sent_at + CODE_HOURS * 3600 - now) / 3600));
    const uid = await accountFor(env, d.user_id, email);
    const mail = reminderEmail(d.code, hoursLeft, await trackData(env, uid, "cart-recovery-3"));
    if (!mail.subject) continue;
    const res = await sendMail(env, {
      to: { email }, subject: mail.subject, htmlBody: mail.html, textBody: mail.text,
      from: RECOVERY_SENDER, replyTo: RECOVERY_REPLY_TO,
    });
    if (!res.ok) continue;
    await logSent(env, uid, email, "cart-recovery-3", `code ${d.code}, ${hoursLeft}h left`);
    await env.DB.prepare(
      "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery3_sent', ?, ?)"
    ).bind(now, d.user_id, d.anon_id, d.code, email).run().catch(() => {});
  }
}

export async function sweepAbandonedCheckouts(env: Env & PaddleEnv): Promise<void> {
  try {
    if ((await env.KV.get("flag:cart-recovery")) !== "on") return;
    if (!env.PADDLE_API_KEY) return;

    // throttle to one real run per SWEEP_INTERVAL
    const now = Math.floor(Date.now() / 1000);
    const last = Number((await env.KV.get("cart-sweep:last")) || 0);
    if (now - last < SWEEP_INTERVAL) return;
    await env.KV.put("cart-sweep:last", String(now));

    await ensureIntentTable(env.DB);
    const leads = await env.DB.prepare(
      "SELECT meta AS email, anon_id, user_id, MAX(at) AS last_at FROM intent_signals " +
      "WHERE signal = 'checkout_lead' AND at BETWEEN ?1 AND ?2 " +
      "AND meta NOT IN (SELECT meta FROM intent_signals WHERE signal = 'recovery_sent') " +
      "GROUP BY meta ORDER BY last_at DESC LIMIT 25"
    ).bind(now - MAX_AGE, now - MIN_AGE)
      .all<{ email: string; anon_id: string | null; user_id: string | null; last_at: number }>();

    let sent = 0;
    for (const lead of leads.results ?? []) {
      if (sent >= MAX_SENDS_PER_SWEEP) break;
      const email = (lead.email || "").trim().toLowerCase();
      if (!looksLikeEmail(email)) continue;
      const bought = await hasPurchased(env, email);
      if (bought === null) continue;   // Paddle did not answer: hold, retry next sweep
      if (bought) {
        // record so the dashboard shows the lead converted and we never re-check
        await env.DB.prepare(
          "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery_sent', 'skipped:purchased', ?)"
        ).bind(now, lead.user_id, lead.anon_id, email).run().catch(() => {});
        continue;
      }

      // price the lead was looking at, for a restricted code (best effort)
      const ps = await env.DB.prepare(
        "SELECT meta FROM intent_signals WHERE signal = 'checkout_start' AND " +
        "((anon_id IS NOT NULL AND anon_id = ?1) OR (user_id IS NOT NULL AND user_id = ?2)) " +
        "ORDER BY at DESC LIMIT 1"
      ).bind(lead.anon_id, lead.user_id).first<{ meta: string | null }>().catch(() => null);
      const priceId = ps?.meta && /^pri_/.test(ps.meta) ? ps.meta : null;

      // No code at touch 1. That is the change: the discount is minted at touch
      // 2, and only for leads who did not come back without one.
      const uid = await accountFor(env, lead.user_id, email);
      const mail = recoveryEmail("", await trackData(env, uid, "cart-recovery-1"));
      if (!mail.subject) continue;
      const res = await sendMail(env, {
        to: { email },
        subject: mail.subject,
        htmlBody: mail.html,
        textBody: mail.text,
        from: RECOVERY_SENDER, replyTo: RECOVERY_REPLY_TO,
      });
      if (!res.ok) continue;   // no marker: retried later
      await logSent(env, uid, email, "cart-recovery-1", `no discount, ${priceId || "any plan"}`);

      sent++;
      await env.DB.prepare(
        "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?, ?, ?, 'recovery_sent', ?, ?)"
      ).bind(now, lead.user_id, lead.anon_id, priceId || "", email).run().catch(() => {});
      await notifyAdminEvent(env, {
        subject: `Recovery email sent: ${email}`,
        headline: "Checkout recovery touch 1 sent (no discount)",
        rows: [["Lead", email], ["Price", priceId || "any plan"]],
        replyTo: email,
      });
    }
    await sweepCodeOffers(env, now);
    await sweepFinalReminders(env, now);
  } catch (e) {
    console.warn(`[cart-recovery] sweep failed: ${(e as Error).message}`);
  }
}
