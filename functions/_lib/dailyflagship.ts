// Flagship daily-email access (Plans/01_email_and_nurture/daily-email-playbook.md
// sections 1, 2 and 6).
//
// Every daily email now drips into a BUILT flagship Career Track lesson instead
// of a *-Mini-* shadow lesson. That lesson is a Pro page, so the edge has to
// answer one extra question before stripping it: did WE send this reader here,
// and is their window still open?
//
// The four access states, straight from section 1 of the playbook:
//
//   always    send 1 has no clock at all. A weekend signup must never meet a
//             lockout on their very first lesson.
//   open      sends 2 to 31 are open for window_hours from their own sent_at.
//   complete  a lesson they finished stays open forever. Finishing is the
//             reward; taking it back would punish it.
//   expired   the window closed and they did not finish. This does NOT redirect
//             to lesson-locked.html the way the legacy windowed lessons do. The
//             page serves stripped, with the first two steps live, and the
//             player shows its own upgrade modal on Continue.
//
// Nothing here writes. Nothing here grants entitlement: a reader in an open
// window sees ONE lesson unstripped, never the track, and never the
// certificate. resolveScope() is untouched and remains the only answer to
// "is this person Pro".
//
// The ledger key is `dseq:<send>`, a separate namespace from the `seq:<n>`
// that mini-courses.json uses. That separation is the whole reason inbox links
// already sent keep working: serveWindowedLesson still reads seq:<n> and
// knows nothing about this file.

import dailyJson from "../_data/daily-flagship.json";
import manifestJson from "../_data/exercise-manifest.json";

export interface FlagshipSend {
  send: number;
  week: number;
  day: string;
  kind: "lesson" | "public";
  slug: string;
  subject: string;
  copy_source: string;
  always_open?: boolean;
  track?: string;
  track_label?: string;
  course?: string;
  course_title?: string;
  course_pos?: number;
  course_total?: number;
}

interface DailyData {
  window_hours: number;
  always_open_send: number;
  complete_ratio: number;
  taper: { from_day: number; weekday: string; per_week: number };
  sequence: FlagshipSend[];
}

const DAILY = dailyJson as unknown as DailyData;
const HUBS = (manifestJson as unknown as { hubs: Record<string, Record<string, string>> }).hubs;

export const DAILY_WINDOW_SEC = (DAILY.window_hours || 48) * 3600;
export const ALWAYS_OPEN_SEND = DAILY.always_open_send || 1;
export const DAILY_TAPER = DAILY.taper;
export const DAILY_SENDS: FlagshipSend[] = DAILY.sequence;
export const MAX_SEND = DAILY.sequence.reduce((m, s) => (s.send > m ? s.send : m), 0);

export const SEND_BY_NUM: Record<number, FlagshipSend> = {};
export const SEND_BY_SLUG: Record<string, FlagshipSend> = {};
for (const s of DAILY.sequence) {
  SEND_BY_NUM[s.send] = s;
  // A slug appears once in the registry; if a future edit duplicates one, the
  // FIRST send wins, so the earliest window is the one that can open the page.
  if (!SEND_BY_SLUG[s.slug]) SEND_BY_SLUG[s.slug] = s;
}

/** The sent_emails ledger key for a flagship send. Never collides with seq:<n>. */
export function dailyKey(send: number): string {
  return `dseq:${send}`;
}

/** Is this slug one of the 26 gated flagship daily lessons? Public treats are
 *  free pages and are deliberately excluded: they need no window. */
export function flagshipLesson(slug: string): FlagshipSend | null {
  const s = SEND_BY_SLUG[slug];
  return s && s.kind === "lesson" ? s : null;
}

export type DailyState = "none" | "always" | "open" | "expired";

export interface DailyAccess {
  state: DailyState;
  /** unix seconds the window shuts; 0 when there is no clock. */
  closesAt: number;
  send: number;
}

const NO_ACCESS: DailyAccess = { state: "none", closesAt: 0, send: 0 };

/**
 * Has this reader finished every gated check in this lesson?
 *
 * Completion is DERIVED, exactly as badges-mini.ts derives mini-course
 * completion: one row per passed exercise in exercise_attempts, compared with
 * the gated count in the exercise manifest. Nothing is stored.
 *
 * Fail-CLOSED on both error and the degenerate case: a lesson with no gated
 * exercises returns false rather than true. badges-mini counts an ungated part
 * as done, which is right for a badge, but here the same shortcut would hand
 * permanent access to anyone who was ever sent the email.
 */
/**
 * How many of a lesson's gated checks count as "finished".
 *
 * ONE number decides this for the whole funnel, and it has to, because two
 * places ask the question: this module, for whether a page stays unlocked
 * forever, and brain.ts, for whether an email should talk about a lesson as
 * finished. Until 2026-12-23 only brain.ts read the ratio and this file
 * required every check, so setting the dial to 0.8 would have produced the
 * worst possible split: an email telling a reader everything they finished
 * stays unlocked, over a page that still stripped it.
 */
export const COMPLETE_RATIO = DAILY.complete_ratio;

/** Gated checks a reader must pass on this lesson for it to count as done. */
export function checksNeeded(slug: string): number {
  const gated = Object.keys(HUBS[slug] || {}).length;
  if (!gated) return 0;
  return Math.max(1, Math.ceil(gated * COMPLETE_RATIO));
}

export async function lessonCompleted(
  db: D1Database,
  userId: string,
  slug: string,
): Promise<boolean> {
  try {
    const need = checksNeeded(slug);
    if (!need) return false;
    const row = await db.prepare(
      `SELECT COUNT(DISTINCT exercise_id) AS n FROM exercise_attempts
       WHERE user_id = ?1 AND hub_slug = ?2 AND passed = 1`,
    ).bind(userId, slug).first<{ n: number }>();
    return (row?.n ?? 0) >= need;
  } catch {
    return false;
  }
}

/**
 * Resolve this reader's daily-email access to this flagship lesson.
 *
 * Fail-CLOSED: any error, any missing row, and the caller strips the page
 * exactly as it did before this module existed.
 *
 * Order matters. `always` is checked before the clock so send 1 can never
 * read as expired, and `complete` is checked before `expired` so finishing a
 * lesson on the last hour of its window does not lock it an hour later.
 */
export async function resolveDailyAccess(
  db: D1Database,
  userId: string,
  slug: string,
): Promise<DailyAccess> {
  const item = flagshipLesson(slug);
  if (!item || !userId) return NO_ACCESS;
  try {
    const row = await db.prepare(
      "SELECT sent_at FROM sent_emails WHERE user_id = ?1 AND email_key = ?2",
    ).bind(userId, dailyKey(item.send)).first<{ sent_at: number }>();
    if (!row) return NO_ACCESS;           // we never sent them here
    if (item.always_open || item.send === ALWAYS_OPEN_SEND) {
      return { state: "always", closesAt: 0, send: item.send };
    }
    const closesAt = row.sent_at + DAILY_WINDOW_SEC;
    if (Math.floor(Date.now() / 1000) < closesAt) {
      return { state: "open", closesAt, send: item.send };
    }
    if (await lessonCompleted(db, userId, slug)) {
      return { state: "open", closesAt: 0, send: item.send };
    }
    return { state: "expired", closesAt, send: item.send };
  } catch {
    return NO_ACCESS;
  }
}

export interface ActiveWindow {
  slug: string;
  title: string;
  closes_at: number;
  always_open: boolean;
}

/**
 * Every flagship lesson this reader may open right now, for the left rail.
 *
 * One query, not one per lesson: the whole dseq: namespace comes back in a
 * single read and the window maths happens here. An expired row is dropped
 * unless the lesson was completed, which is the "unlocked forever" rule.
 * `streak_days` counts consecutive calendar days with at least one send,
 * counting back from the most recent one.
 */
export async function activeWindows(
  db: D1Database,
  userId: string,
): Promise<{ active: ActiveWindow[]; streak_days: number }> {
  const empty = { active: [] as ActiveWindow[], streak_days: 0 };
  if (!userId) return empty;
  try {
    const res = await db.prepare(
      "SELECT email_key, sent_at FROM sent_emails WHERE user_id = ?1 AND email_key LIKE 'dseq:%'",
    ).bind(userId).all<{ email_key: string; sent_at: number }>();
    const rows = res.results || [];
    if (!rows.length) return empty;

    const now = Math.floor(Date.now() / 1000);
    const active: ActiveWindow[] = [];
    const expiredCandidates: Array<{ item: FlagshipSend }> = [];

    for (const r of rows) {
      const send = Number(String(r.email_key).slice(5));
      const item = SEND_BY_NUM[send];
      if (!item || item.kind !== "lesson") continue;
      if (item.always_open || item.send === ALWAYS_OPEN_SEND) {
        active.push({ slug: item.slug, title: item.subject, closes_at: 0, always_open: true });
        continue;
      }
      const closesAt = r.sent_at + DAILY_WINDOW_SEC;
      if (now < closesAt) {
        active.push({ slug: item.slug, title: item.subject, closes_at: closesAt, always_open: false });
      } else {
        expiredCandidates.push({ item });
      }
    }

    // A finished lesson stays open. Only expired rows need the completion
    // lookup, so a reader with no expired windows costs no extra queries.
    for (const e of expiredCandidates) {
      if (await lessonCompleted(db, userId, e.item.slug)) {
        active.push({ slug: e.item.slug, title: e.item.subject, closes_at: 0, always_open: false });
      }
    }

    // Streak: distinct send DAYS, consecutive, ending at the latest send.
    const days = [...new Set(rows.map((r) => Math.floor(r.sent_at / 86400)))].sort((a, b) => b - a);
    let streak = 0;
    for (let i = 0; i < days.length; i++) {
      if (i === 0 || days[i] === days[i - 1] - 1) streak += 1;
      else break;
    }
    return { active, streak_days: streak };
  } catch {
    return empty;
  }
}

/* ---- the 23% founder / graduate coupon ------------------------------------
 *
 * Modelled on mintPassCoupon in _lib/pass.ts, with its own KV namespace per
 * reason so a reader who earns a founder code and later a graduate code gets
 * two distinct single-use codes rather than one shared one. Returns the
 * existing code when there already is a live one, so a retried run never mints
 * a second discount against the same reader.
 */
export interface DailyCoupon { code: string; expires_at: number }

export const DAILY_COUPON_HOURS = 72;
export const DAILY_COUPON_PERCENT = "23";

type CouponEnv = {
  KV: KVNamespace; PADDLE_API_KEY?: string;
  PADDLE_PRICE_SINGLE_MONTH?: string; PADDLE_PRICE_SINGLE_YEAR?: string;
  PADDLE_PRICE_AA_MONTH?: string; PADDLE_PRICE_AA_YEAR?: string;
};

export async function dailyCoupon(
  env: { KV: KVNamespace }, kind: string, userId: string, nowSec = Math.floor(Date.now() / 1000),
): Promise<DailyCoupon | null> {
  try {
    const raw = await env.KV.get(`dailycode:${kind}:${userId}`);
    if (!raw) return null;
    const c = JSON.parse(raw) as DailyCoupon;
    return c && c.code && c.expires_at > nowSec ? c : null;
  } catch { return null; }
}

export async function mintDailyCoupon(
  env: CouponEnv,
  kind: "founder" | "grad",
  userId: string,
  mint: (e: CouponEnv, o: { code: string; percent: string; expiresAt: number; priceIds?: string[]; description: string; recur: boolean }) => Promise<boolean>,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<DailyCoupon | null> {
  const have = await dailyCoupon(env, kind, userId, nowSec);
  if (have) return have;
  if (!env.PADDLE_API_KEY) return null;
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = kind === "founder" ? "DAILY23" : "GRAD23";
  const b = new Uint8Array(6); crypto.getRandomValues(b);
  for (const x of b) code += A[x % A.length];
  const expiresAt = nowSec + DAILY_COUPON_HOURS * 3600;
  const priceIds = [env.PADDLE_PRICE_SINGLE_MONTH, env.PADDLE_PRICE_SINGLE_YEAR,
                    env.PADDLE_PRICE_AA_MONTH, env.PADDLE_PRICE_AA_YEAR]
    .filter((x): x is string => !!x);
  const ok = await mint(env, {
    code, percent: DAILY_COUPON_PERCENT, expiresAt, priceIds, recur: true,
    description: `Daily series ${kind} code for user ${userId}`,
  });
  if (!ok) return null;
  const c: DailyCoupon = { code, expires_at: expiresAt };
  await env.KV.put(`dailycode:${kind}:${userId}`, JSON.stringify(c),
    { expirationTtl: DAILY_COUPON_HOURS * 3600 + 86400 }).catch(() => undefined);
  return c;
}
