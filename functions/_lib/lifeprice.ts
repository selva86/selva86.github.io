// The Lifetime price rise, announced by email before it happens.
//
// Off until BOTH are set in KV:
//   lifeprice:at         unix seconds of the price change (use 12:00 UTC on the day)
//   flag:lifetime-price  on
//
// Two emails per person at most: a notice from 14 days before, and a reminder on
// the last day to those who got the notice. Only people who said yes to offers
// (users.email_offers = 1). Free members and annual members get different copy;
// Lifetime, team and monthly members get nothing. The ledger key stops repeats,
// and nothing is sent once the date has passed.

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

export async function lifepriceSends(
  env: { DB: D1Database; KV: KVNamespace }, now: number,
): Promise<LifepriceSend[]> {
  if ((await env.KV.get("flag:lifetime-price")) !== "on") return [];
  const at = parseInt((await env.KV.get("lifeprice:at")) || "0", 10);
  const phase = lifepricePhase(at, now);
  if (!phase) return [];
  const data = { change_date: dayName(at), last_day: dayName(at - DAY) };

  const ANNUAL = `EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.id
      AND s.plan IN ('allaccess_year','single_year') AND s.status = 'active')`;
  const groups: Array<[string, string]> = [
    ["lifeprice-member", `u.pro_until > ?1 AND ${ANNUAL}`],
    // A team seat is Pro without pro_until, so it has to be excluded by name.
    // No m.status: production org_members does not have that column.
    ["lifeprice-free", `COALESCE(u.pro_until, 0) != -1 AND COALESCE(u.pro_until, 0) <= ?1
      AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.id AND s.status IN ('active','trialing','past_due'))
      AND NOT EXISTS (SELECT 1 FROM org_members m WHERE m.user_id = u.id)`],
  ];
  const out: LifepriceSend[] = [];
  for (const [base, who] of groups) {
    const key = phase === "last" ? `${base}-last` : base;
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_offers = 1 AND ${who}
         AND NOT EXISTS (SELECT 1 FROM sent_emails e WHERE e.user_id = u.id AND e.email_key = ?2)
         AND (?3 = '' OR EXISTS (SELECT 1 FROM sent_emails e WHERE e.user_id = u.id AND e.email_key = ?3))
       ORDER BY u.created_at DESC LIMIT ${SLICE}`,
    ).bind(now, key, phase === "last" ? base : "").all<LifepriceUser>();
    for (const u of rows.results ?? []) out.push({ u, key, data: { first_name: u.display_name, ...data } });
  }
  return out;
}
