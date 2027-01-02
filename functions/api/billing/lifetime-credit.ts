// POST /api/billing/lifetime-credit
//
// For a member on an annual or monthly plan who wants Lifetime: works out the
// value of the unused part of what they paid for the current billing period
// (the payments ledger, in the currency they paid in), mints a one-use flat discount for exactly that amount
// (restricted to the Lifetime price, 48h validity), and returns the code so
// the pricing page can open checkout with it applied. The annual plan is
// cancelled by the webhook when the Lifetime payment lands.
//
// { code: null, credit: 0 } when there is nothing to credit (no active
// subscription, a trial, or under one unit of currency left). Anything that
// stops us KNOWING the credit is a 502 and an alert, never a zero: on
// 2027-01-01 a refused Paddle key read as "no unused time left" and a member
// with nine paid months was offered Lifetime at full price.

import type { Env, RequestData } from "../../_middleware";
import { json, jsonError, err401 } from "../../_lib/errors";
import { activeIndividualSub } from "../../_lib/plan";
import { getSubscription, createFlatDiscount } from "../../_lib/paddle";
import { unusedCredit, money, type PaidRow } from "../../_lib/payments";
import { alertOps } from "../../_lib/ops-alert";

function code(): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  let s = "LIFE";
  for (const x of b) s += a[x % a.length];
  return s;
}

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  const lifetimePrice = context.env.PADDLE_PRICE_LIFETIME;
  if (!lifetimePrice) return jsonError(503, "not_configured", "Lifetime is not available yet.");

  const sub = await activeIndividualSub(context.env.DB, u.id);
  if (!sub) return json({ code: null, credit: 0 });

  // One code per member per day; re-issuing on every click would litter the
  // Paddle discount list and each code is single-use anyway.
  // "2": codes cached under the old key were minted in the list currency.
  const kvKey = `lifecredit2:${u.id}`;
  const cached = await context.env.KV.get(kvKey, "json").catch(() => null) as { code: string; credit: number; currency: string } | null;
  if (cached?.code) return json({ ...cached, reused: true });

  const failed = async (why: string) => {
    await alertOps(context.env, {
      kind: "lifetime_credit_failed", severity: "critical", ref: u.id,
      summary: `A member could not get their Lifetime credit: ${u.email}`,
      rows: [
        ["Customer", u.email], ["Plan", sub.plan], ["Subscription", sub.external_id], ["Why", why],
        ["What they saw", "A message asking them to email support. Checkout did not open."],
        ["To fix", "Work out their unused months and send them a Lifetime-only discount code in the currency they pay in."],
      ],
    });
    return jsonError(502, "paddle_error", "Could not prepare your credit. Nothing was charged.");
  };

  const live = await getSubscription(context.env, sub.external_id);
  if (!live) return failed("Paddle would not return their subscription");
  if (live.status === "canceled" || live.status === "trialing") return json({ code: null, credit: 0 });

  const now = Math.floor(Date.now() / 1000);
  const paid = await context.env.DB
    .prepare(
      `SELECT gross, refunded, currency, period_start, period_end FROM payments
        WHERE subscription_id = ? AND gross > 0 AND currency IS NOT NULL
          AND period_start IS NOT NULL AND period_end > ? ORDER BY billed_at DESC`,
    )
    .bind(sub.external_id, now).all<PaidRow>().catch(() => null);
  const unused = paid ? unusedCredit(paid.results || [], now) : null;
  if (!unused) {
    // past_due has genuinely not paid for this period; anyone else should have a row.
    if (paid && live.status === "past_due") return json({ code: null, credit: 0 });
    return failed("No payment covering the current period was found in the payments table");
  }
  const { credit, currency, endsAt } = unused;
  if (credit < 100) return json({ code: null, credit: 0 });

  const c = code();
  const ok = await createFlatDiscount(context.env, {
    code: c,
    amount: credit,
    currency,
    expiresAt: now + 48 * 3600,
    priceIds: [lifetimePrice],
    description: `Lifetime credit: unused ${sub.plan} time for user ${u.id} (sub ${sub.external_id})`,
  });
  if (!ok) return failed(`Paddle refused to create the ${money(credit, currency)} discount`);
  const out = { code: c, credit, currency, ends_at: endsAt };
  await context.env.KV.put(kvKey, JSON.stringify(out), { expirationTtl: 24 * 3600 }).catch(() => undefined);
  return json(out);
};
