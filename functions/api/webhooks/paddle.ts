// POST /api/webhooks/paddle
//
// Receives Paddle notifications and reconciles Teams subscriptions into the
// orgs/org_members tables. Paddle is the source of truth for BILLED seats
// (subscription quantity) and lifecycle status.
//
// Security + reliability:
// - HMAC-SHA256 signature verify over the RAW body (see _lib/paddle.ts).
// - Idempotent + replay-safe via webhook_events.id (Paddle event_id) PK.
// - Verified against the raw request text; JSON is parsed from the same string.
//
// Scope: TEAMS subscriptions reconcile into orgs (_lib/teams.ts). INDIVIDUAL
// plans (Single Track / All-Access / Lifetime) fulfill through _lib/billing.ts:
// subscription.* -> users.pro_until + subscriptions mirror; transaction.completed
// -> lifetime grant; customer.created/updated -> users.paddle_customer_id link.
// Everything else is acknowledged and ignored. Which plan was bought is read
// from the item price ids only (_lib/paddle-plan.ts); custom_data comes from
// the buyer's browser and only routes the purchase (user_id, email, track).

import type { Env } from "../../_middleware";
import { json, jsonError } from "../../_lib/errors";
import { verifyPaddleSignature, isPaddleSourceIp, cancelSubscriptionNow } from "../../_lib/paddle";
import { getUserById, getUserByEmail } from "../../_lib/db";
import { notifyAdminEvent } from "../../_lib/notify";
import { alertOps } from "../../_lib/ops-alert";
import { sendFulfilmentEmail, formatMoney, type FulfilmentPlan } from "../../_lib/fulfilment";

// Valid roadmap track keys for Single Track scoping (matches courses.json
// roadmap.track values). Anything else in custom_data.track is ignored.
// `product-ds` is accepted here before it reaches the pricing page, so the
// order of deploys cannot produce a purchase that writes no scope. `researcher`
// stays even though it now displays as "Applied Statistician": the KEY is what
// paying customers have in KV `tracks:<uid>`, and renaming it would revoke it.
const TRACK_KEYS = new Set(["ds", "ts", "researcher", "developer", "analyst", "foundations", "product-ds"]);
function normalizeTrack(v: unknown): string {
  const t = typeof v === "string" ? v.trim().toLowerCase() : "";
  return TRACK_KEYS.has(t) ? t : "";
}
import { upsertOrgFromSubscription, updateOrgLifecycle } from "../../_lib/teams";
import {
  resolveSubscriptionUser, mirrorSubscription, applyIndividualEntitlement,
  applyLifetimePurchase, linkPaddleCustomer,
} from "../../_lib/billing";
import { individualPlan, isPriceLock, teamsSeatQuantity, planLabel } from "../../_lib/paddle-plan";
import { recordPayment, recordAdjustment, adjustmentMovesMoney, adjustmentLabel, subHistory, money, ordinal, type PaymentKind } from "../../_lib/payments";

interface PaddlePrice {
  id?: string;
  product_id?: string;
  custom_data?: Record<string, unknown> | null;
}
interface PaddleItem {
  price?: PaddlePrice;
  quantity?: number;
}
interface PaddleSubscriptionData {
  id?: string;
  status?: string;
  customer_id?: string;
  current_billing_period?: { starts_at?: string; ends_at?: string } | null;
  scheduled_change?: { action?: string; effective_at?: string } | null;
  items?: PaddleItem[];
  custom_data?: Record<string, unknown> | null;
  // transaction.* fields (same envelope shape, different entity)
  subscription_id?: string | null;
  details?: {
    totals?: {
      total?: string; grand_total?: string; tax?: string; discount?: string;
      earnings?: string; currency_code?: string;
    };
    // What Paddle actually pays out, after tax and fees. Usually USD, and so
    // usually a different currency from totals.currency_code.
    payout_totals?: { earnings?: string; currency_code?: string } | null;
  } | null;
  // How the transaction came about. 'subscription_recurring' = a renewal, and
  // renewals must never re-trigger the customer welcome email.
  origin?: string;
  currency_code?: string;
  billing_period?: { starts_at?: string; ends_at?: string } | null;
  invoice_number?: string | null;
  billed_at?: string | null;
  discount_id?: string | null;
  // customer.* fields
  email?: string;
  // adjustment.* fields
  action?: string;
  transaction_id?: string;
  totals?: { total?: string; currency_code?: string } | null;
  // payout.* fields
  amount?: string;
}

// Transaction origins that represent a purchase worth confirming to the buyer.
// Excludes 'subscription_recurring' (a renewal: the reminder covers that) and
// 'subscription_payment_method_change' (a zero-value card update).
const FULFIL_ORIGINS = new Set(["web", "api", "subscription_charge", "subscription_update"]);

interface PaddleEvent {
  event_id?: string;
  event_type?: string;
  occurred_at?: string;
  data?: PaddleSubscriptionData;
}

// Plan resolution (individualPlan, isPriceLock, teamsSeatQuantity) lives in
// _lib/paddle-plan.ts: price ids only, never the buyer-writable custom_data.

function isoToUnix(iso?: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.floor(t / 1000) : null;
}

// Paddle sends every amount as a minor-unit string ("1499"). Absent, empty
// and unparseable all mean "no figure", never 0: a stored 0 would read in the
// ledger as a free charge.
function intOrNull(v?: string | null): number | null {
  if (v == null || v === "") return null;
  const n = parseInt(String(v), 10);
  return Number.isFinite(n) ? n : null;
}

// Map Paddle subscription status -> our org.status. active/trialing grant seats;
// everything else revokes (hasActiveSeat requires org.status = 'active').
function mapStatus(paddle?: string): string {
  switch (paddle) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
      return "past_due";
    case "paused":
    case "canceled":
      return "canceled";
    default:
      return "past_due"; // unknown -> conservative (no entitlement)
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const raw = await context.request.text();

  // 0. Source-IP allowlist (Paddle's published delivery IPs; skipped in local
  // dev where the harness posts from localhost). Signature is still primary.
  if (context.env.ENVIRONMENT !== "dev") {
    const ip = context.request.headers.get("CF-Connecting-IP");
    const src = await isPaddleSourceIp(context.env, ip);
    if (!src.allowed) {
      console.error(`[webhook.paddle] rejected source ip ${ip} (${src.reason})`);
      return jsonError(403, "forbidden", "Source IP not allowlisted."); // trailing period = union-list build marker
    }
  }

  // 1. Verify signature over the raw body.
  const sig = context.request.headers.get("Paddle-Signature");
  const verify = await verifyPaddleSignature(raw, sig, context.env.PADDLE_WEBHOOK_SECRET);
  if (!verify.ok) {
    // Surface the distinct reason. Collapsing every cause into "bad_signature"
    // made a timestamp-tolerance rejection indistinguishable from a genuine
    // key mismatch, which is why 107 rejected deliveries went undiagnosed.
    console.error(`[webhook.paddle] signature rejected: ${verify.reason}`);
    return jsonError(401, "bad_signature", `Signature verification failed: ${verify.reason}`);
  }

  // 2. Parse the (already-verified) body.
  let event: PaddleEvent;
  try {
    event = JSON.parse(raw) as PaddleEvent;
  } catch {
    return jsonError(400, "bad_request", "Invalid JSON body");
  }
  const eventId = event.event_id || "";
  const eventType = event.event_type || "";
  const data = event.data || {};
  const subId = data.id || "";
  console.error(
    `[diag.webhook.paddle] event_type=${eventType} event_id=${eventId} sub=${subId} status=${data.status ?? "(none)"}`,
  );
  if (!eventId || !eventType) return jsonError(400, "bad_request", "Missing event_id/event_type");

  // 3. Idempotency: if we already processed this event_id, no-op.
  const already = await context.env.DB
    .prepare("SELECT 1 AS ok FROM webhook_events WHERE id = ?")
    .bind(eventId)
    .first<{ ok: number }>();
  if (already) {
    return json({ ok: true, replay: true, event_id: eventId });
  }

  // 4. Route the event.
  const now = Math.floor(Date.now() / 1000);
  const occurredAt = isoToUnix(event.occurred_at) ?? now;
  let processedNote = "ignored";
  // Customer fulfilment email, filled in by the transaction.completed branch
  // and dispatched below only when this delivery is not a replay. Kept out of
  // the try so the send decision survives the routing block's scope.
  let fulfilment: FulfilmentPlan | null = null;
  // What the ledger made of this charge ('renewal', 'first', ...), so the
  // owner notification below can say which it was instead of calling every
  // charge "Payment received".
  let paymentKind: PaymentKind | null = null;
  try {
    if (eventType.startsWith("subscription.") && subId) {
      const teamsPriceId = (context.env as unknown as { PADDLE_TEAMS_PRICE_ID?: string }).PADDLE_TEAMS_PRICE_ID;
      const seats = teamsSeatQuantity(data, teamsPriceId);
      if (seats === null) {
        // Not a Teams subscription: individual-plan fulfillment.
        const plan = individualPlan(data, context.env);
        if (!plan) {
          /* individualPlan() resolves a plan only from the configured
             PADDLE_PRICE_* ids and returns null for everything else, which
             entitles nothing. That is correct and deliberate, but it means a
             price sold before it was added to the configuration takes the
             money and grants no access. Nothing here can fix that, so it is
             reported rather than retried: the answer will not change until
             somebody edits the environment. */
          console.warn(`[webhook.paddle] sub ${subId} matches no known plan; ignoring`);
          processedNote = "unmatched_sub_ignored";
          const seen = (data.items || [])
            .map((i) => i.price?.id).filter(Boolean).join(", ") || "(no price on the event)";
          await alertOps(context.env, {
            kind: "paid_not_entitled", severity: "critical", ref: subId,
            summary: `Subscription ${subId} was paid for a price the site does not recognise`,
            rows: [
              ["Subscription", subId],
              ["Price id on the event", seen],
              ["Paddle customer", data.customer_id || "(none)"],
              ["What happened", "Paddle took the payment. No access was granted to anybody."],
              ["Why", "That price id is in no PADDLE_PRICE_* variable, so it resolves to no plan."],
              ["To fix", "Add the price id to the environment and to paddle-plan.ts, then replay this event in Paddle."],
            ],
          });
        } else {
          const input = {
            subId,
            eventType,
            status: data.status || "unknown",
            customerId: data.customer_id || null,
            periodEnd: isoToUnix(data.current_billing_period?.ends_at),
            priceLock: isPriceLock(data, context.env),
            cancelAtPeriodEnd: data.scheduled_change?.action === "cancel",
            plan,
            userId: (data.custom_data?.user_id as string | undefined) || "",
            email: (data.custom_data?.email as string | undefined) || null,
            occurredAt,
            nowSec: now,
          };
          const resolved = await resolveSubscriptionUser(context.env.DB, input);
          /* A database that could not answer is not a buyer who does not
             exist. Throwing reaches this handler's catch, which returns 500
             and has Paddle retry, and a retry is the one thing that can still
             put this right without a person. */
          if (resolved.cause === "lookup_failed") {
            throw new Error(`user lookup failed for sub ${subId}: ${resolved.error}`);
          }
          const user = resolved.user;
          if (!user) {
            // No matching account: record the delivery, alert loudly. Paddle
            // has been paid; support resolves by linking the account manually.
            console.error(`[webhook.paddle] UNRESOLVED individual sub ${subId} (plan=${plan}, customer=${input.customerId})`);
            processedNote = "individual_unresolved_user";
            await alertOps(context.env, {
              kind: "paid_not_entitled", severity: "critical", ref: subId,
              summary: `Paid subscription ${subId} matches no account`,
              rows: [
                ["Plan paid for", plan],
                ["Subscription", subId],
                ["Paddle customer", input.customerId || "(none)"],
                ["Email at checkout", input.email || "(none)"],
                ["What happened", "Paddle took the payment. Nobody was given access."],
                ["To fix", "Find the buyer in Paddle and link that customer id to their account, then replay the event."],
              ],
            });
          } else {
            const mirrored = await mirrorSubscription(context.env.DB, { ...input, resolvedUserId: user.id });
            if (mirrored === "stale") {
              processedNote = "individual_stale_skipped";
            } else {
              await linkPaddleCustomer(context.env.DB, user.id, input.customerId);
              const note = await applyIndividualEntitlement(context.env.DB, user, input);
              processedNote = `individual_${note}`;
              // Track scope: Single plans entitle one roadmap track (chosen on
              // the pricing page, carried in checkout custom_data); all-catalog
              // plans clear the scope. Drop the lesson-serving scope cache so
              // the change takes effect on the very next page load.
              const track = normalizeTrack(data.custom_data?.track);
              if (plan.startsWith("single") && track) {
                await context.env.KV.put(`tracks:${user.id}`, track).catch(() => {});
              } else if (!plan.startsWith("single")) {
                await context.env.KV.delete(`tracks:${user.id}`).catch(() => {});
              }
              await context.env.KV.delete(`prolesson:${user.id}`).catch(() => {});
            }
          }
        }
      } else {
        const status = mapStatus(data.status);
        const periodEnd = isoToUnix(data.current_billing_period?.ends_at);
        const customerId = data.customer_id || null;

        if (eventType === "subscription.canceled") {
          await updateOrgLifecycle(context.env.DB, {
            subscriptionId: subId, status: "canceled", currentPeriodEnd: periodEnd, seats, nowSec: now,
          });
          processedNote = "teams_canceled";
        } else if (eventType === "subscription.past_due") {
          await updateOrgLifecycle(context.env.DB, {
            subscriptionId: subId, status: "past_due", currentPeriodEnd: periodEnd, seats, nowSec: now,
          });
          processedNote = "teams_past_due";
        } else {
          // created / activated / updated / trialing / resumed: upsert full org.
          const ownerUserId = (data.custom_data?.user_id as string | undefined) || "";
          let ownerEmail: string | null = null;
          if (ownerUserId) {
            const u = await getUserById(context.env.DB, ownerUserId).catch(() => null);
            ownerEmail = u?.email ?? null;
          } else {
            // Fallback: try to match by an email in custom_data.
            const email = (data.custom_data?.email as string | undefined) || null;
            if (email) {
              const u = await getUserByEmail(context.env.DB, email).catch(() => null);
              if (u) ownerEmail = u.email;
            }
            if (!ownerEmail) {
              console.warn(`[webhook.paddle] teams sub ${subId} has no resolvable owner (no custom_data.user_id)`);
              /* Recorded, not emailed: the org row is still written and seats
                 can be assigned once an owner is known, so this is a thing to
                 chase rather than an emergency. */
              await alertOps(context.env, {
                kind: "paid_not_entitled", severity: "warn", ref: subId,
                summary: `Teams subscription ${subId} has no resolvable owner`,
                rows: [
                  ["Subscription", subId],
                  ["Paddle customer", customerId || "(none)"],
                  ["Seats", String(seats)],
                  ["What happened", "The team was created with no owner, so nobody can assign its seats."],
                  ["To fix", "Set the owner on the org, then the seats become assignable."],
                ],
              });
            }
          }
          const resolvedOwnerId = ownerUserId ||
            (ownerEmail ? (await getUserByEmail(context.env.DB, ownerEmail))?.id || "" : "");
          const name = (data.custom_data?.team_name as string | undefined) ||
            (ownerEmail ? `${ownerEmail.split("@")[0]}'s team` : "Team");
          await upsertOrgFromSubscription(context.env.DB, {
            subscriptionId: subId,
            customerId,
            ownerUserId: resolvedOwnerId,
            ownerEmail,
            seats,
            status,
            currentPeriodEnd: periodEnd,
            name,
            nowSec: now,
          });
          processedNote = `teams_upsert_${status}`;
        }
      }
    } else if (eventType === "transaction.completed" && data.id) {
      // Lifetime is a one-time transaction (no subscription entity). Recurring
      // plans fulfill via subscription.* events; for those we only take the
      // chance to link the Paddle customer id.
      const plan = individualPlan(data, context.env);
      const userId = (data.custom_data?.user_id as string | undefined) || "";
      const email = (data.custom_data?.email as string | undefined) || null;
      const resolvedTxn = await resolveSubscriptionUser(context.env.DB, {
        subId: data.subscription_id || data.id, userId, customerId: data.customer_id || null, email,
      });
      /* Same rule as the subscription branch above: a lookup that failed is
         retried, a lookup that found nothing is handed to a person. */
      if (resolvedTxn.cause === "lookup_failed") {
        throw new Error(`user lookup failed for txn ${data.id}: ${resolvedTxn.error}`);
      }
      const user = resolvedTxn.user;

      /* Record the money first, before any fulfilment branching. Every
         completed transaction lands in the ledger, including renewals (which
         fulfil nothing) and charges whose buyer we could not match to an
         account (user_id NULL, so the row is still there to reconcile). A
         failure here must never cost the customer their entitlement, so it
         is caught and logged rather than thrown. */
      try {
        const T = data.details?.totals;
        paymentKind = await recordPayment(context.env.DB, {
          txnId: data.id,
          userId: user?.id || null,
          customerId: data.customer_id || null,
          subscriptionId: data.subscription_id || null,
          plan: plan || (teamsSeatQuantity(data, (context.env as unknown as { PADDLE_TEAMS_PRICE_ID?: string }).PADDLE_TEAMS_PRICE_ID) !== null ? "teams" : null),
          origin: data.origin || "web",
          status: data.status || "completed",
          currency: T?.currency_code || data.currency_code || null,
          gross: intOrNull(T?.grand_total ?? T?.total),
          tax: intOrNull(T?.tax),
          discount: intOrNull(T?.discount),
          earnings: intOrNull(data.details?.payout_totals?.earnings ?? T?.earnings),
          earningsCurrency: data.details?.payout_totals?.currency_code || T?.currency_code || null,
          discountId: data.discount_id || null,
          invoiceNumber: data.invoice_number || null,
          country: user?.country || null,
          billedAt: isoToUnix(data.billed_at) ?? occurredAt,
          periodStart: isoToUnix(data.billing_period?.starts_at),
          periodEnd: isoToUnix(data.billing_period?.ends_at),
          nowSec: now,
        });
      } catch (e) {
        /* Deliberately not rethrown: the comment above this block is right
           that a ledger failure must never cost the customer their access.
           But the money is then real and absent from the table the accounts
           are reconciled against, which nobody would notice at month end. */
        const msg = (e as Error).message;
        console.error(`[webhook.paddle] payments insert failed for ${data.id}: ${msg}`);
        await alertOps(context.env, {
          kind: "paid_not_recorded", severity: "critical", ref: data.id,
          summary: `Payment ${data.id} is missing from the ledger`,
          rows: [
            ["Transaction", data.id],
            ["Error", msg],
            ["What happened", "The charge went through. Entitlement was unaffected, but the payments row did not save."],
            ["To fix", "Reconcile this transaction from Paddle into payments."],
          ],
        });
      }

      if (plan === "lifetime") {
        if (!user) {
          /* The largest single charge on the site, and until now the quietest
             way to lose one. */
          console.error(`[webhook.paddle] UNRESOLVED lifetime txn ${data.id} (customer=${data.customer_id})`);
          processedNote = "lifetime_unresolved_user";
          await alertOps(context.env, {
            kind: "paid_not_entitled", severity: "critical", ref: data.id,
            summary: `LIFETIME purchase ${data.id} matches no account`,
            rows: [
              ["Transaction", data.id],
              ["Paid", money(intOrNull(data.details?.totals?.grand_total ?? data.details?.totals?.total),
                data.details?.totals?.currency_code || data.currency_code || null) || "(unknown)"],
              ["Paddle customer", data.customer_id || "(none)"],
              ["Email at checkout", email || "(none)"],
              ["What happened", "Lifetime access was paid for and granted to nobody."],
              ["To fix", "Link the Paddle customer to their account, then replay this transaction."],
            ],
          });
        } else {
          const totalStr = data.details?.totals?.total;
          await applyLifetimePurchase(context.env.DB, {
            txnId: data.id,
            userId: user.id,
            customerId: data.customer_id || null,
            amount: totalStr != null && totalStr !== "" ? parseInt(totalStr, 10) : null,
            currency: data.details?.totals?.currency_code || null,
            occurredAt,
            nowSec: now,
          });
          await linkPaddleCustomer(context.env.DB, user.id, data.customer_id || null);
          processedNote = "lifetime_granted";
          // A member switching from an annual/monthly plan: their unused time
          // was credited at checkout (api/billing/lifetime-credit), so the
          // subscription ends today. Paddle's subscription.canceled event then
          // updates the mirror row; pro_until is already -1 (lifetime).
          const buyerEmail = user.email;
          const lifetimeCancelAlert = (sub: string, why: string) => alertOps(context.env, {
            kind: "double_billing_risk", severity: "critical", ref: `${data.id}:${sub}`,
            summary: `Lifetime buyer may still be billed: ${buyerEmail}`,
            rows: [
              ["Customer", buyerEmail], ["Subscription", sub],
              ["Lifetime payment", data.id || ""], ["Why", why],
              ["Fix", "Cancel this customer's old subscription in Paddle, effective immediately."],
            ],
          });
          try {
            const subs = await context.env.DB
              .prepare("SELECT external_id FROM subscriptions WHERE provider = 'paddle' AND user_id = ? AND external_id LIKE 'sub_%' AND status IN ('active','trialing','past_due')")
              .bind(user.id).all<{ external_id: string }>();
            for (const r of subs.results || []) {
              const done = await cancelSubscriptionNow(context.env, r.external_id);
              console.log(`[webhook.paddle] lifetime ${data.id}: cancel ${r.external_id} -> ${done}`);
              if (!done) await lifetimeCancelAlert(r.external_id, "Paddle did not accept the cancellation");
            }
          } catch (e) {
            console.error(`[webhook.paddle] lifetime cancel sweep failed: ${(e as Error).message}`);
            await lifetimeCancelAlert("(could not be looked up)", (e as Error).message);
          }
          await context.env.KV.delete(`tracks:${user.id}`).catch(() => {});
          await context.env.KV.delete(`prolesson:${user.id}`).catch(() => {});
        }
      } else if (user) {
        await linkPaddleCustomer(context.env.DB, user.id, data.customer_id || null);
        processedNote = "txn_customer_linked";
      } else {
        processedNote = "txn_ignored";
      }

      // Customer fulfilment email. Only when a site account was actually
      // entitled: an unresolved buyer has nothing unlocked yet, so telling
      // them "your account is open" would be a lie (the owner is alerted on
      // that path instead). Renewals, card updates and zero-value
      // transactions are excluded by origin/amount.
      const totalRaw = data.details?.totals?.total;
      const totalMinor = totalRaw != null && totalRaw !== "" ? parseInt(String(totalRaw), 10) : 0;
      const origin = data.origin || "web";
      if (user && plan && FULFIL_ORIGINS.has(origin) && totalMinor > 0) {
        fulfilment = {
          kind: plan === "lifetime" ? "lifetime" : "subscription",
          refId: data.id,
          userId: user.id,
          to: { email: user.email, name: user.display_name },
          plan,
          track: normalizeTrack(data.custom_data?.track) || null,
          money: formatMoney(totalRaw, data.details?.totals?.currency_code || data.currency_code),
          renewalAt: isoToUnix(data.billing_period?.ends_at),
          subscriptionId: data.subscription_id || null,
        };
      }
    } else if (eventType.startsWith("adjustment.") && data.transaction_id) {
      /* A refund, credit or chargeback. Paddle sends it as its own entity, so
         without this branch the ledger would keep showing the original charge
         as money we still have. Entitlement is deliberately NOT revoked here:
         a refunded customer keeping access to the end of the period they paid
         for is the owner's stated policy, and reversing it silently from a
         webhook is not a decision this code should make. */
      if (!adjustmentMovesMoney(data.action, data.status)) {
        processedNote = `adjustment_${data.action || "unknown"}_not_applied`;
      } else {
        const already = await context.env.DB
          .prepare(
            `SELECT 1 AS ok FROM webhook_events
              WHERE provider = 'paddle' AND processed_at IS NOT NULL
                AND json_extract(payload_json, '$.event_type') LIKE 'adjustment.%'
                AND json_extract(payload_json, '$.data.id') = ?
                AND json_extract(payload_json, '$.data.status') = 'approved' LIMIT 1`,
          )
          .bind(data.id || "").first();
        if (already) {
          processedNote = "adjustment_duplicate";
        } else {
          const applied = await recordAdjustment(context.env.DB, {
            txnId: data.transaction_id,
            action: data.action || "refund",
            total: intOrNull(data.totals?.total),
            at: occurredAt,
          });
          processedNote = applied ? `adjustment_${data.action}_recorded` : "adjustment_no_matching_payment";
        }
      }
    } else if ((eventType === "customer.created" || eventType === "customer.updated") && data.id && data.email) {
      // Customer entity: link paddle_customer_id to the account with that email.
      const user = await getUserByEmail(context.env.DB, data.email).catch(() => null);
      if (user) {
        await linkPaddleCustomer(context.env.DB, user.id, data.id);
        processedNote = "customer_linked";
      } else {
        processedNote = "customer_no_match";
      }
    }
  } catch (e) {
    const msg = (e as Error).message;
    console.error(`[webhook.paddle] apply failed: ${msg}`);
    await context.env.DB
      .prepare(
        "INSERT OR IGNORE INTO webhook_events (id, provider, payload_json, processed_at, error_message) VALUES (?, 'paddle', ?, ?, ?)",
      )
      .bind(eventId, raw, null, msg)
      .run()
      .catch(() => {});
    return jsonError(500, "internal", "Webhook apply failed");
  }

  // 5. Mark processed (idempotency). INSERT OR IGNORE handles concurrent retries.
  const dedup = await context.env.DB
    .prepare("INSERT OR IGNORE INTO webhook_events (id, provider, payload_json, processed_at) VALUES (?, 'paddle', ?, ?)")
    .bind(eventId, raw, now)
    .run();
  const isReplay = (dedup.meta?.changes ?? 0) === 0;

  if (!isReplay) {
    await context.env.DB
      .prepare("INSERT INTO audit_log (user_id, actor, action, ref, meta_json, at) VALUES (?, 'webhook', ?, ?, ?, ?)")
      .bind(null, `paddle.${eventType}`, subId || eventId, JSON.stringify({ note: processedNote }), now)
      .run()
      .catch((e) => console.warn(`[webhook.paddle] audit_log insert failed: ${e}`));

    // Owner notification for revenue-relevant events. Fire-and-forget after
    // the response so webhook latency is unaffected; replays never re-notify.
    const eventEmail = (data.custom_data?.email as string | undefined)
      || (data.email as string | undefined) || "";
    const T = data.details?.totals;
    const moneyStr = money(intOrNull(T?.grand_total ?? T?.total), T?.currency_code || data.currency_code || null);
    // The plan actually paid for (price id), not the buyer-writable custom_data.
    const plan = planLabel(data, context.env,
      (context.env as unknown as { PADDLE_TEAMS_PRICE_ID?: string }).PADDLE_TEAMS_PRICE_ID);

    /* A renewal and a first sale both arrive as transaction.completed, and
       both used to be announced as "Payment received". They need different
       things from the owner, so they get different subjects: a renewal is
       retention holding, a first sale is a new customer to welcome. */
    const isRenewal = eventType === "transaction.completed" && paymentKind === "renewal";
    /* A card update posts a zero-value transaction.completed. It is not a
       payment, the ledger skips it, and announcing it as "Payment received:
       0.00 USD" is pure inbox noise that teaches you to ignore the subject. */
    const zeroValueTxn = eventType === "transaction.completed"
      && (intOrNull(T?.grand_total ?? T?.total) ?? 0) <= 0;
    // An adjustment knows its own amount and which way the money went.
    const adjMoney = money(intOrNull(data.totals?.total), data.currency_code || null);
    const adjLabel = adjustmentLabel(data.action, data.status);
    /* Auto-renew switched off. Paddle reports it as one more
       subscription.updated, and says nothing else until the plan ends, which is
       too late to ask why. The KV marker makes it one email per switch-off;
       switching renewal back on clears it. */
    let renewalOff = false;
    if (eventType === "subscription.updated" && subId) {
      const offKey = `renewoff:${subId}`;
      if (data.scheduled_change?.action === "cancel") {
        renewalOff = !(await context.env.KV.get(offKey).catch(() => null));
        if (renewalOff) await context.env.KV.put(offKey, "1", { expirationTtl: 400 * 86400 }).catch(() => undefined);
      } else {
        await context.env.KV.delete(offKey).catch(() => undefined);
      }
    }
    const NOTIFY: Record<string, string> = {
      ...(renewalOff ? { "subscription.updated": "Auto-renew turned OFF" } : {}),
      "payout.paid": "Payout sent to your bank",
      "transaction.completed": isRenewal ? "Renewal charged" : "Payment received",
      "transaction.payment_failed": "Payment FAILED",
      "subscription.created": "New subscription",
      "subscription.canceled": "Subscription canceled",
      "subscription.past_due": "Subscription past due",
      "adjustment.updated": adjLabel,
      "adjustment.created": adjLabel,
    };
    const headline = zeroValueTxn || processedNote === "adjustment_duplicate" ? undefined : NOTIFY[eventType];
    if (headline) {
      /* Built inside waitUntil because the extra context costs a DB read or
         two, and the webhook response must not wait for an email. */
      context.waitUntil((async () => {
        const extra: Array<[string, string]> = [];
        /* Transactions and adjustments carry a customer id, not an email, so
           without this the owner was told a payment failed but not whose. */
        const buyer = eventEmail || (data.customer_id
          ? (await context.env.DB
              .prepare("SELECT email FROM users WHERE paddle_customer_id = ? AND deleted_at IS NULL LIMIT 1")
              .bind(data.customer_id).first<{ email: string }>().catch(() => null))?.email || ""
          : "");
        const ledgerSub = data.subscription_id || (eventType.startsWith("subscription.") ? subId : "");
        try {
          if (ledgerSub) {
            const h = await subHistory(context.env.DB, ledgerSub);
            if (h) {
              if (isRenewal) {
                extra.push(["Charge number", `${ordinal(h.charges)} charge on this subscription`]);
                const nextAt = isoToUnix(data.billing_period?.ends_at);
                if (nextAt) {
                  extra.push(["Next renewal", `${new Date(nextAt * 1000).toISOString().slice(0, 10)}${moneyStr ? ", " + moneyStr : ""}`]);
                }
              }
              if (eventType === "subscription.canceled") {
                if (h.lastGross != null) extra.push(["Was paying", money(h.lastGross, h.lastCurrency)]);
                extra.push(["Charges collected", String(h.charges)]);
                if (h.earnings) extra.push(["Collected to date", money(h.earnings, "USD") + " net"]);
                if (h.firstAt) {
                  const days = Math.max(1, Math.round((now - h.firstAt) / 86400));
                  extra.push(["Customer since", `${new Date(h.firstAt * 1000).toISOString().slice(0, 10)} (${days} days)`]);
                }
              }
            }
            /* What the customer keeps. A cancellation never claws back the
               period already paid for, so the useful fact is when access
               actually stops, not that the plan ended today. */
            if (eventType === "subscription.canceled") {
              const row = await context.env.DB
                .prepare(`SELECT u.pro_until FROM subscriptions s JOIN users u ON u.id = s.user_id
                           WHERE s.provider = 'paddle' AND s.external_id = ?`)
                .bind(ledgerSub)
                .first<{ pro_until: number | null }>()
                .catch(() => null);
              if (row?.pro_until === -1) extra.push(["Access", "lifetime, unaffected"]);
              else if (row?.pro_until) extra.push(["Access ends", new Date(row.pro_until * 1000).toISOString().slice(0, 10)]);
            }
          }
        } catch (e) {
          console.warn(`[webhook.paddle] notification context lookup failed: ${(e as Error).message}`);
        }

        let subjectTail: string;
        if (renewalOff) {
          const ends = (data.scheduled_change?.effective_at || "").slice(0, 10);
          subjectTail = `${buyer ? ": " + buyer : ""}${ends ? ", access ends " + ends : ""}`;
          if (ends) extra.push(["Access ends", ends]);
          extra.push(["Worth doing", "Reply to this email to ask them why, while they are still a member."]);
        } else if (eventType === "payout.paid") {
          const sum = money(intOrNull(data.amount), data.currency_code || null);
          subjectTail = sum ? `: ${sum}` : "";
          if (sum) extra.push(["Payout", sum]);
        } else if (eventType === "subscription.canceled") {
          const wasPaying = extra.find((r) => r[0] === "Was paying");
          subjectTail = (plan ? `: ${plan}` : "") + (wasPaying ? `, was ${wasPaying[1]}` : "");
        } else if (eventType.startsWith("adjustment.")) {
          subjectTail = adjMoney ? `: ${adjMoney}` : "";
          if (data.transaction_id) extra.push(["Against transaction", data.transaction_id]);
          if (processedNote === "adjustment_no_matching_payment") {
            extra.push(["Warning", "no matching charge in the ledger, so nothing was marked refunded"]);
          }
        } else {
          subjectTail = `${moneyStr ? ": " + moneyStr : ""}${plan ? " (" + plan + ")" : ""}`;
        }

        await notifyAdminEvent(context.env, {
          subject: `[r-statistics.co] ${headline}${subjectTail}`,
          headline,
          rows: [
            ["Event", eventType],
            ...(plan ? [["Plan", plan] as [string, string]] : []),
            ...(normalizeTrack(data.custom_data?.track) ? [["Track", normalizeTrack(data.custom_data?.track)] as [string, string]] : []),
            ...(moneyStr ? [["Amount", moneyStr] as [string, string]] : []),
            ...(buyer ? [["Customer", buyer] as [string, string]] : []),
            ...extra,
            ...(ledgerSub ? [["Subscription", ledgerSub] as [string, string]] : []),
            ["Ref", data.id || eventId],
            ["Note", processedNote],
            ["Ledger", "https://r-statistics.co/admin/contacts.html#tab=money"],
          ],
          ...(buyer ? { replyTo: buyer } : {}),
        });
      })());
    }

    // Customer-facing purchase email, alongside (never instead of) the owner
    // notification above. Gated by KV flag `fulfilment-email`, default off
    // until launch; while off it records to audit_log what it would have sent.
    // Reached only on a non-replay delivery, and idempotent again on the
    // transaction id inside sendFulfilmentEmail.
    if (fulfilment) {
      context.waitUntil(sendFulfilmentEmail(context.env, fulfilment));
    }
  }

  return json({ ok: true, event_id: eventId, note: processedNote, replay: isReplay });
};

export const onRequestGet: PagesFunction<Env> = async () =>
  jsonError(405, "method_not_allowed", "POST only");
