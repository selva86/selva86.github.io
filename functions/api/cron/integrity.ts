// POST /api/cron/integrity   Bearer CRON_SECRET
//
// Asks the three questions that, left unasked, let a pricing change break
// something quietly. Each of them is here because it actually went wrong.
//
//   1. Does every price id the site is configured with still exist in Paddle,
//      and is it still active? A checkout against an archived price fails at
//      the moment of payment, which is the single worst moment to find out.
//
//   2. Does each price-lock price still mirror the annual price it is
//      documented to mirror, override for override? On 2026-11-12 the India
//      annual price was raised and its two lock twins were not. The locks are
//      described in their own Paddle descriptions as mirroring the annual
//      price "including every regional override", and for several hours they
//      did not. Nothing would have reported it: the lock is a real, buyable
//      price, so Indian buyers would simply have paid the old figure through
//      it, indefinitely, and the books would have balanced.
//
//   3. Is every live subscription on a price the site still recognises? A
//      subscription whose price id is not in the configuration entitles
//      NOTHING on its next renewal, because individualPlan() resolves plans
//      only from configured ids. That failure would land on the renewal date,
//      long after the change that caused it.
//
//   4. Did every charge Paddle completed in the last week reach our ledger? A
//      webhook that silently stops arriving grants nobody access.
//
//   5. Can the key still WRITE? Upgrades, credits and Manage billing need it,
//      and a read-only key passes every check above.
//
//   6. Is our own mail being refused? Reported in `mail_failing`, because an
//      alert about broken email cannot travel by that email. The cron Worker
//      reads it and writes to the owner through Cloudflare instead.
//
// Reports through ops-alert, so a finding reaches the owner rather than the
// console. Returns the full report either way, so it is also worth running by
// hand after any pricing change.

import type { Env, RequestData } from "../../_middleware";
import { json, jsonError } from "../../_lib/errors";
import { paddleApiBase } from "../../_lib/paddle";
import { alertOps } from "../../_lib/ops-alert";
import { planFromCatalog } from "../../_lib/paddle-plan";

interface PaddlePrice {
  id: string;
  status?: string;
  custom_data?: Record<string, unknown> | null;
  description?: string;
  unit_price?: { amount?: string; currency_code?: string };
  unit_price_overrides?: Array<{
    country_codes?: string[];
    unit_price?: { amount?: string; currency_code?: string };
  }>;
}

type Finding = { check: string; severity: "critical" | "warn"; detail: string };

/* 401 and 403 mean Paddle refused US, and say nothing about the thing asked
   for. Keeps Paddle's own error code, because the fix depends on it: forbidden
   is a missing permission, anything else is the key itself. */
async function refusal(r: Response): Promise<string | null> {
  if (r.status !== 401 && r.status !== 403) return null;
  const b = (await r.json().catch(() => null)) as { error?: { code?: string } } | null;
  return `HTTP ${r.status}, ${b?.error?.code || "no error code"}`;
}

async function getPrice(apiKey: string, id: string): Promise<PaddlePrice | { error: string; refused?: string }> {
  try {
    const r = await fetch(`${paddleApiBase(apiKey)}/prices/${id}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!r.ok) {
      const refused = await refusal(r);
      return refused ? { error: refused, refused } : { error: `HTTP ${r.status}` };
    }
    const b = (await r.json()) as { data?: PaddlePrice };
    return b.data ?? { error: "no data" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/* A price reduced to the thing that must match: its base, and each override
   keyed by the exact set of countries it covers. Country order is not
   meaningful to Paddle, so it is sorted; otherwise a harmless reordering
   would read as drift and every run would cry wolf. */
function shape(p: PaddlePrice): string {
  const base = `${p.unit_price?.amount}${p.unit_price?.currency_code}`;
  const ovs = (p.unit_price_overrides ?? [])
    .map((o) => `${[...(o.country_codes ?? [])].sort().join("+")}=${o.unit_price?.amount}${o.unit_price?.currency_code}`)
    .sort();
  return [base, ...ovs].join(" | ");
}

export const onRequestPost: PagesFunction<Env & { CRON_SECRET?: string }, string, RequestData> = async (context) => {
  const auth = context.request.headers.get("Authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const secret = context.env.CRON_SECRET || "";
  if (!secret || bearer !== secret) return jsonError(401, "unauthorized", "Bad cron secret.");

  const apiKey = context.env.PADDLE_API_KEY;
  if (!apiKey) return jsonError(503, "not_configured", "No Paddle API key.");
  const quiet = new URL(context.request.url).searchParams.get("quiet") === "1";

  const env = context.env as unknown as Record<string, string | undefined>;
  const CONFIGURED: Array<[string, string | undefined]> = [
    ["PADDLE_PRICE_SINGLE_MONTH", env.PADDLE_PRICE_SINGLE_MONTH],
    ["PADDLE_PRICE_SINGLE_YEAR", env.PADDLE_PRICE_SINGLE_YEAR],
    ["PADDLE_PRICE_AA_MONTH", env.PADDLE_PRICE_AA_MONTH],
    ["PADDLE_PRICE_AA_QUARTER", env.PADDLE_PRICE_AA_QUARTER],
    ["PADDLE_PRICE_AA_YEAR", env.PADDLE_PRICE_AA_YEAR],
    ["PADDLE_PRICE_LIFETIME", env.PADDLE_PRICE_LIFETIME],
    ["PADDLE_PRICE_SINGLE_YEAR_LOCK", env.PADDLE_PRICE_SINGLE_YEAR_LOCK],
    ["PADDLE_PRICE_AA_YEAR_LOCK", env.PADDLE_PRICE_AA_YEAR_LOCK],
    ["PADDLE_TEAMS_PRICE_ID", env.PADDLE_TEAMS_PRICE_ID],
  ];

  const findings: Finding[] = [];
  /* What Paddle refused to answer. On 2027-01-01 an expired key was reported as
     nine missing prices, which sent the reader to the catalog when the catalog
     was fine. Refusals are one problem with one fix, so they make one finding. */
  const refusals: Array<{ what: string; why: string }> = [];
  const fetched: Record<string, PaddlePrice> = {};
  const checked: Array<{ name: string; id: string; status: string }> = [];

  // ---- 1. every configured price exists and is active ---------------------
  for (const [name, id] of CONFIGURED) {
    if (!id) continue;                        // unset is a decision, not drift
    const p = await getPrice(apiKey, id);
    if ("error" in p) {
      if (p.refused) { refusals.push({ what: name, why: p.refused }); continue; }
      findings.push({ check: "price_missing", severity: "critical",
        detail: `${name} (${id}) could not be read from Paddle: ${p.error}` });
      continue;
    }
    fetched[name] = p;
    checked.push({ name, id, status: p.status || "unknown" });
    if (p.status && p.status !== "active") {
      findings.push({ check: "price_inactive", severity: "critical",
        detail: `${name} (${id}) is ${p.status}. A checkout against it will fail at payment.` });
    }
  }

  // ---- 2. each lock still mirrors its annual twin --------------------------
  const MIRRORS: Array<[string, string]> = [
    ["PADDLE_PRICE_AA_YEAR_LOCK", "PADDLE_PRICE_AA_YEAR"],
    ["PADDLE_PRICE_SINGLE_YEAR_LOCK", "PADDLE_PRICE_SINGLE_YEAR"],
  ];
  for (const [lockName, twinName] of MIRRORS) {
    const lock = fetched[lockName], twin = fetched[twinName];
    if (!lock || !twin) continue;
    const a = shape(lock), b = shape(twin);
    if (a !== b) {
      findings.push({ check: "lock_drift", severity: "critical",
        detail: `${lockName} no longer mirrors ${twinName}.\n  lock: ${a}\n  twin: ${b}` });
    }
  }

  // ---- 3. every live subscription is on a price we still recognise --------
  const known = new Set(CONFIGURED.map(([, id]) => id).filter(Boolean) as string[]);
  /* Reported, never alerted: a subscription on a retired price is normal and
     correct, and it is useful to see how many are still out there. */
  const legacy: string[] = [];
  let subsSeen = 0;
  try {
    const r = await fetch(`${paddleApiBase(apiKey)}/subscriptions?per_page=200&status=active`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (r.ok) {
      const b = (await r.json()) as { data?: Array<{ id: string; items?: Array<{ price?: { id?: string } }> }> };
      for (const s of b.data ?? []) {
        subsSeen++;
        for (const it of s.items ?? []) {
          const pid = it.price?.id;
          if (!pid || known.has(pid)) continue;
          /* Not configured is not the same as not entitling. A superseded
             price keeps its subscribers on purpose, and individualPlan falls
             back to the catalog metadata for exactly that case, so ask the
             same function the webhook asks rather than a copy of its rule. */
          const p = await getPrice(apiKey, pid);
          /* An unreadable price is not an orphaned one. */
          if ("error" in p) {
            if (p.refused) refusals.push({ what: `price ${pid}`, why: p.refused });
            else findings.push({ check: "price_unreadable", severity: "warn",
              detail: `Could not read ${pid}, billed by ${s.id}: ${p.error}` });
            continue;
          }
          const viaCatalog = planFromCatalog(p.custom_data);
          if (viaCatalog) {
            legacy.push(`${s.id} bills retired price ${pid}, entitling ${viaCatalog} from catalog metadata`);
            continue;
          }
          findings.push({ check: "subscription_orphaned", severity: "critical",
            detail: `Live subscription ${s.id} bills price ${pid}, which is in no PADDLE_PRICE_* variable ` +
                    `and carries no usable catalog metadata. It will entitle NOTHING on its next renewal.` });
        }
      }
    } else {
      const refused = await refusal(r);
      if (refused) refusals.push({ what: "subscription list", why: refused });
      else findings.push({ check: "subscriptions_unreadable", severity: "warn",
        detail: `Could not list subscriptions: HTTP ${r.status}` });
    }
  } catch (e) {
    findings.push({ check: "subscriptions_unreadable", severity: "warn",
      detail: `Could not list subscriptions: ${(e as Error).message}` });
  }

  // ---- 4. every completed charge reached the ledger -----------------------
  const unrecorded: string[] = [];
  let chargesSeen = 0;
  try {
    const iso = (ago: number) => new Date(Date.now() - ago * 1000).toISOString();
    // The last hour is left alone: a webhook still in flight is not missing.
    const r = await fetch(`${paddleApiBase(apiKey)}/transactions?status=completed&per_page=30` +
      `&billed_at[GTE]=${encodeURIComponent(iso(7 * 86400))}&billed_at[LT]=${encodeURIComponent(iso(3600))}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (r.ok) {
      const b = (await r.json()) as { data?: Array<{ id: string; details?: { totals?: { grand_total?: string; total?: string; currency_code?: string } } }> };
      for (const t of b.data ?? []) {
        const T = t.details?.totals;
        const minor = parseInt(T?.grand_total ?? T?.total ?? "0", 10);
        if (!(minor > 0)) continue;           // card updates post zero-value charges
        chargesSeen++;
        const row = await context.env.DB.prepare("SELECT 1 AS ok FROM payments WHERE id = ?").bind(t.id).first();
        if (!row) unrecorded.push(`${t.id} (${(minor / 100).toFixed(2)} ${T?.currency_code || ""})`);
      }
    } else {
      const refused = await refusal(r);
      if (refused) refusals.push({ what: "transaction list", why: refused });
      else findings.push({ check: "transactions_unreadable", severity: "warn", detail: `Could not list transactions: HTTP ${r.status}` });
    }
  } catch (e) {
    findings.push({ check: "transactions_unreadable", severity: "warn", detail: `Could not check recent charges: ${(e as Error).message}` });
  }

  // ---- 5. the key can write -------------------------------------------------
  /* Each request is invalid on purpose: no body, or an id that cannot exist. A
     key with the permission gets a validation or not-found error and nothing
     is created; only a refusal counts. Statuses are returned so a reader can
     see what Paddle actually said. */
  const writeProbe: Record<string, string> = {};
  const nobody = "0".repeat(26);
  for (const [what, method, path] of [
    ["create discounts", "POST", "/discounts"],
    ["change subscriptions", "PATCH", `/subscriptions/sub_${nobody}`],
    ["open the billing portal", "POST", `/customers/ctm_${nobody}/portal-sessions`],
  ]) {
    try {
      const r = await fetch(`${paddleApiBase(apiKey)}${path}`, {
        method, headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: "{}",
      });
      const refused = await refusal(r.clone());
      const b = (await r.json().catch(() => null)) as { error?: { code?: string } } | null;
      writeProbe[what] = `HTTP ${r.status} ${b?.error?.code || ""}`.trim();
      if (refused) refusals.push({ what: `permission to ${what}`, why: refused });
    } catch (e) { writeProbe[what] = (e as Error).message; }
  }

  // ---- 6. our own mail ------------------------------------------------------
  let mailFailing: string | null = null;
  try {
    const m = await context.env.DB.prepare(
      "SELECT COUNT(*) AS n, MAX(meta_json) AS last FROM audit_log WHERE action = 'email.send.failed' AND at > ?",
    ).bind(Math.floor(Date.now() / 1000) - 86400).first<{ n: number; last: string | null }>();
    // One or two is a bad address. Three in a day is the provider.
    if ((m?.n ?? 0) >= 3) mailFailing = `${m!.n} emails were refused in the last 24 hours. Example: ${m!.last || "(none)"}`;
  } catch { /* the other checks still report */ }

  if (refusals.length) {
    const permissionOnly = refusals.every((x) => x.why.endsWith("forbidden"));
    findings.unshift({ check: "paddle_key_rejected", severity: "critical",
      detail: `${[...new Set(refusals.map((x) => x.why))].join("; ")}. Refused: ${refusals.map((x) => x.what).join(", ")}. ` +
        (permissionOnly
          ? "The key works but lacks a permission. Edit its permissions in Paddle > Settings > Authentication."
          : "The key is probably expired or revoked. Create a new one in Paddle > Settings > Authentication, " +
            "save it as PADDLE_API_KEY on Cloudflare Pages, then redeploy: a new secret does nothing until a new deployment.") +
        " Until then plan upgrades, Manage billing, Lifetime credit and new discount codes may fail." });
  }

  // ---- report -------------------------------------------------------------
  const critical = findings.filter((f) => f.severity === "critical");
  if (findings.length && !quiet) {
    /* One alert for the whole run, not one per finding. A reprice that misses
       a tier usually trips several checks at once, and they are one problem
       with one fix. The dedupe ref keeps a daily run from re-emailing an
       unfixed finding more than its hourly ceiling allows. */
    await alertOps(context.env, {
      kind: refusals.length ? "paddle_key_rejected" : "catalog_drift",
      severity: critical.length ? "critical" : "warn",
      ref: `integrity:${findings.map((f) => f.check).sort().join(",")}`,
      summary: refusals.length
        ? "Paddle rejected the API key: billing is partly down"
        : critical.length
        ? `Pricing integrity: ${critical.length} problem${critical.length === 1 ? "" : "s"} that will cost a sale`
        : `Pricing integrity: ${findings.length} thing${findings.length === 1 ? "" : "s"} to look at`,
      rows: findings.map((f) => [f.check, f.detail] as [string, string]),
    });
  }

  // ---- a dated Lifetime price change (KV lifeprice:at) ----------------------
  // The emails promise a date, and Paddle does not change a price by itself.
  const changeAt = parseInt((await context.env.KV.get("lifeprice:at")) || "0", 10);
  const left = changeAt - Math.floor(Date.now() / 1000);
  if (left > 0 && left <= 4 * 86400 && !quiet) {
    const when = new Date(changeAt * 1000).toUTCString();
    await alertOps(context.env, {
      kind: "price_change_due", severity: "critical", ref: `lifeprice:${Math.ceil(left / 86400)}`,
      summary: `The Lifetime price must go up in Paddle on ${when.slice(5, 16)}`,
      rows: [
        ["When", when],
        ["In Paddle", "Lifetime price: $278 to $348, and every country price up 25%"],
        ["On the site", "pricing.html and the roadmap pages still say $278; publish those the same day"],
        ["Why", "Members were told the date by email"],
      ],
    });
  }

  if (unrecorded.length && !quiet) {
    await alertOps(context.env, {
      kind: "paid_not_recorded", severity: "critical", ref: `missed:${unrecorded.join(",")}`,
      summary: `${unrecorded.length} Paddle payment${unrecorded.length === 1 ? "" : "s"} never reached the site`,
      rows: [
        ["Payments", unrecorded.join(", ")],
        ["What it means", "Paddle took the money but its webhook did not arrive, so the buyer may have no access."],
        ["To fix", "In Paddle, open Events > Notifications, find the failed deliveries and replay them."],
      ],
    });
  }
  if (mailFailing && !quiet) {
    await alertOps(context.env, {
      kind: "email_failing", severity: "critical", ref: "daily",
      summary: "The site's emails are being refused", rows: [["Detail", mailFailing], ["Check", "ZeptoMail credits and sending domain"]],
    });
  }

  return json({
    ok: findings.length === 0 && !unrecorded.length && !mailFailing,
    checked_prices: checked,
    live_subscriptions_seen: subsSeen,
    on_retired_prices: legacy,
    recent_charges_checked: chargesSeen,
    unrecorded_charges: unrecorded,
    write_probe: writeProbe,
    mail_failing: mailFailing,
    findings,
  });
};
