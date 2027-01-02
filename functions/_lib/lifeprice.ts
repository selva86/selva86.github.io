// The Lifetime price rise, announced by email before it happens.
//
// Off until BOTH are set in KV:
//   lifeprice:at         unix seconds of the price change (use 12:00 UTC on the day)
//   flag:lifetime-price  on
//
// Two emails per person at most: a notice from 14 days before, and a reminder on
// the last day to those who got the notice. Free members and annual members get
// different copy; Lifetime, team and monthly members get nothing. The ledger key
// stops repeats, and nothing is sent once the date has passed.
//
// Who: people who said yes to offers. With flag:lifeprice-all also on, people who
// were never asked as well, never anyone who said no, unsubscribed or paused, and
// not where the law wants a yes first (ASKED_FIRST), when the country is known.

import type { TemplateData } from "./email-templates";

const DAY = 86400;
const SLICE = 150;      // per run, inside the brain's own send budget
const START_HOUR = 13;  // UTC, the hour the rest of the day's mail goes out

export interface LifepriceUser {
  id: string; email: string; display_name: string | null; created_at: number;
  pro_until: number | null; signup_gate: string | null; signup_slug: string | null;
  email_status: string | null; email_progress: number;
}
export interface LifepriceSend { u: LifepriceUser; key: string; data: TemplateData }

const dayName = (at: number) =>
  new Date(at * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export function lifepricePhase(at: number, now: number): "notice" | "last" | null {
  if (!(at > 0) || now >= at) return null;
  if (new Date(now * 1000).getUTCHours() < START_HOUR) return null;
  if (at - now <= DAY) return "last";
  // No first notice in the final three days: it would be two emails back to back.
  return at - now <= 14 * DAY && at - now > 3 * DAY ? "notice" : null;
}

const REACHABLE = `u.deleted_at IS NULL AND (u.email_status IS NULL OR u.email_status = 'ok')
  AND COALESCE(u.nurture_paused_until, 0) <= ?1`;
const SAID_YES = "u.email_offers = 1";
// EU, EEA, UK, Switzerland and Canada.
const ASKED_FIRST = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH CA"
  .split(" ").map((c) => `'${c}'`).join(",");
// Every "no" on record: the sign-up screen, the preferences page, an unsubscribe.
// NOT IN, not NOT EXISTS: audit_log has no index on user_id, and asking it once per
// person read 31 million rows on the live database. This reads each table once.
const NEVER_ASKED = `COALESCE(u.email_offers, 0) = 0 AND u.email_progress = 1
  AND COALESCE(u.country, '') NOT IN (${ASKED_FIRST})
  AND u.id NOT IN (SELECT a.user_id FROM audit_log a WHERE a.user_id IS NOT NULL AND a.action = 'email_optin'
    AND json_extract(a.meta_json, '$.optin') = 0)
  AND u.id NOT IN (SELECT x.user_id FROM email_events x WHERE x.user_id IS NOT NULL
    AND x.event IN ('unsubscribe', 'prefs_change'))`;

const GROUPS: Array<[string, string]> = [
  ["lifeprice-member", `u.pro_until > ?1 AND EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.id
    AND s.plan IN ('allaccess_year','single_year') AND s.status = 'active')`],
  // A team seat is Pro without pro_until, so it has to be excluded by name.
  ["lifeprice-free", `COALESCE(u.pro_until, 0) != -1 AND COALESCE(u.pro_until, 0) <= ?1
    AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.id AND s.status IN ('active','trialing','past_due'))
    AND NOT EXISTS (SELECT 1 FROM org_members m WHERE m.user_id = u.id AND m.status = 'active')`],
];

export async function lifepriceSends(
  env: { DB: D1Database; KV: KVNamespace }, now: number,
): Promise<LifepriceSend[]> {
  if ((await env.KV.get("flag:lifetime-price")) !== "on") return [];
  const at = parseInt((await env.KV.get("lifeprice:at")) || "0", 10);
  const phase = lifepricePhase(at, now);
  if (!phase) return [];
  const data = { change_date: dayName(at), last_day: dayName(at - DAY) };
  const all = (await env.KV.get("flag:lifeprice-all")) === "on";

  const out: LifepriceSend[] = [];
  for (const [base, who] of GROUPS) {
    const key = phase === "last" ? `${base}-last` : base;
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM users u
       WHERE ${REACHABLE} AND (${SAID_YES}${all ? ` OR (${NEVER_ASKED})` : ""}) AND ${who}
         AND NOT EXISTS (SELECT 1 FROM sent_emails e WHERE e.user_id = u.id AND e.email_key = ?2)
         AND (?3 = '' OR EXISTS (SELECT 1 FROM sent_emails e WHERE e.user_id = u.id AND e.email_key = ?3))
       ORDER BY u.email_offers DESC, u.created_at DESC LIMIT ${SLICE}`,
    ).bind(now, key, phase === "last" ? base : "").all<LifepriceUser>();
    for (const u of rows.results ?? []) out.push({ u, key, data: { first_name: u.display_name, ...data } });
  }
  return out;
}

// How many people each setting would reach, for the campaign dashboard.
export async function lifepriceAudience(
  db: D1Database, now: number,
): Promise<{ said_yes: number; never_asked: number }> {
  const any = GROUPS.map(([, who]) => `(${who})`).join(" OR ");
  const r = await db.prepare(
    `SELECT SUM(${SAID_YES}) AS said_yes, SUM(${NEVER_ASKED}) AS never_asked
     FROM users u WHERE ${REACHABLE} AND (${any})`,
  ).bind(now).first<{ said_yes: number | null; never_asked: number | null }>();
  return { said_yes: r?.said_yes ?? 0, never_asked: r?.never_asked ?? 0 };
}
