// The campaigns on the email dashboard, and the numbers behind them.
//
// A campaign is a set of email keys. Everything is read from email_events, so a
// campaign needs no table of its own: add a line to CAMPAIGNS and its history shows.
//
// Every figure counts PEOPLE who were sent the campaign, not emails. An open by
// someone with no recorded send (an old test) is left out, so no rate passes 100%.

export interface Campaign {
  id: string; name: string; about: string;
  flag: string | null;          // the KV switch that starts and stops it
  prefixes: string[];           // email_key starts with one of these
}

export const CAMPAIGNS: Campaign[] = [
  { id: "lifeprice", name: "Lifetime price change", flag: "lifetime-price", prefixes: ["lifeprice-"],
    about: "One notice before the price goes up, and one reminder on the last day" },
  { id: "invite", name: "Daily lesson invitation", flag: "invite-series", prefixes: ["invite-series"],
    about: "One invitation per person to join the daily lessons" },
  { id: "alerts", name: "Discount waitlist", flag: "price-alerts", prefixes: ["alert-"],
    about: "Confirmation, code and reminders for people who asked about a discount" },
  { id: "cart", name: "Unfinished checkout", flag: "cart-recovery", prefixes: ["cart-recovery"],
    about: "Follow-up after someone starts a checkout and leaves" },
  { id: "pass", name: "Data Analyst 30-day pass", flag: "da-pass", prefixes: ["pass-"],
    about: "Emails in the last week of the free pass" },
  { id: "wall", name: "Pro lesson follow-up", flag: "wall-email", prefixes: ["wall:"],
    about: "Sent after someone opens a locked Pro lesson" },
  { id: "quiet", name: "Quiet reader check-in", flag: "quiet-probe", prefixes: ["quiet-"],
    about: "Asks people who stopped opening lessons whether to pause" },
];

export const BUY_WINDOW = 30 * 86400;

// Prefixes come from the list above, never from a request.
const match = (c: Campaign) =>
  "(" + c.prefixes.map((p) => `substr(email_key, 1, ${p.length}) = '${p}'`).join(" OR ") + ")";

const PEOPLE = (group: string, where: string) => `
  SELECT ${group} AS g, user_id,
    MIN(CASE WHEN event = 'sent' THEN at END) AS sent_at,
    MAX(CASE WHEN event = 'sent' THEN at END) AS last_sent_at,
    COUNT(CASE WHEN event = 'sent' THEN 1 END) AS sends,
    MIN(CASE WHEN event = 'open' THEN at END) AS opened_at,
    MIN(CASE WHEN event = 'click' THEN at END) AS clicked_at,
    COUNT(CASE WHEN event = 'click' THEN 1 END) AS clicks,
    MIN(CASE WHEN event = 'unsubscribe' THEN at END) AS unsub_at
  FROM email_events
  WHERE user_id IS NOT NULL AND event IN ('sent', 'open', 'click', 'unsubscribe') AND ${where}
  GROUP BY 1, 2 HAVING sent_at IS NOT NULL`;

// The first new purchase within 30 days of the first email. It followed the
// email; that does not prove the email caused it.
const BOUGHT = `(SELECT p.plan FROM payments p WHERE p.user_id = e.user_id
  AND p.kind IN ('first', 'one_time') AND p.billed_at >= e.sent_at AND p.billed_at < e.sent_at + ${BUY_WINDOW}
  ORDER BY p.billed_at LIMIT 1)`;

// Some mail apps click or show the link without loading the pixel, so a click counts as an open.
const TOTALS = `COUNT(*) AS people, SUM(sends) AS sends, MIN(sent_at) AS first_at, MAX(last_sent_at) AS last_at,
  SUM(opened_at IS NOT NULL OR clicked_at IS NOT NULL) AS opened, SUM(clicked_at IS NOT NULL) AS clicked,
  SUM(unsub_at IS NOT NULL) AS unsubscribed, SUM(${BOUGHT} IS NOT NULL) AS bought`;

export interface Totals {
  g: string; people: number; sends: number; first_at: number; last_at: number;
  opened: number; clicked: number; unsubscribed: number; bought: number;
}

export async function campaignTotals(db: D1Database): Promise<Map<string, Totals>> {
  const label = "CASE " + CAMPAIGNS.map((c) => `WHEN ${match(c)} THEN '${c.id}'`).join(" ") + " END";
  const any = "(" + CAMPAIGNS.map(match).join(" OR ") + ")";
  const r = await db.prepare(`SELECT e.g, ${TOTALS} FROM (${PEOPLE(label, any)}) e GROUP BY e.g`).all<Totals>();
  return new Map((r.results ?? []).map((t) => [t.g, t]));
}

// One row per email in the campaign. "wall:Some-Lesson" and "quiet-probe:date" fold into one.
export async function campaignEmails(db: D1Database, c: Campaign): Promise<Totals[]> {
  const base = "CASE WHEN instr(email_key, ':') > 0 THEN substr(email_key, 1, instr(email_key, ':') - 1) ELSE email_key END";
  const r = await db.prepare(
    `SELECT e.g, ${TOTALS} FROM (${PEOPLE(base, match(c))}) e GROUP BY e.g ORDER BY first_at`).all<Totals>();
  return r.results ?? [];
}

export const PERSON_FILTERS: Record<string, string> = {
  all: "1", opened: "(opened_at IS NOT NULL OR clicked_at IS NOT NULL)", clicked: "clicked_at IS NOT NULL",
  unopened: "opened_at IS NULL AND clicked_at IS NULL", bought: "bought IS NOT NULL", unsubscribed: "unsub_at IS NOT NULL",
};
export const PAGE = 50;

export async function campaignPeople(
  db: D1Database, c: Campaign, filter: string, search: string, page: number,
): Promise<{ total: number; rows: Record<string, unknown>[] }> {
  const from = `FROM (SELECT e.*, u.email, u.display_name, u.email_status, ${BOUGHT} AS bought
      FROM (${PEOPLE("'x'", match(c))}) e LEFT JOIN users u ON u.id = e.user_id)
    WHERE ${PERSON_FILTERS[filter] ?? "1"}
      AND (?1 = '' OR instr(lower(COALESCE(email, '') || ' ' || COALESCE(display_name, '')), ?1) > 0)`;
  const q = search.trim().toLowerCase();
  const [n, r] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS n ${from}`).bind(q).first<{ n: number }>(),
    db.prepare(`SELECT email, display_name, email_status, sends, last_sent_at, opened_at, clicked_at, clicks, unsub_at, bought
      ${from} ORDER BY COALESCE(clicked_at, 0) DESC, COALESCE(opened_at, 0) DESC, last_sent_at DESC, user_id
      LIMIT ${PAGE} OFFSET ?2`).bind(q, page * PAGE).all<Record<string, unknown>>(),
  ]);
  return { total: n?.n ?? 0, rows: r.results ?? [] };
}
