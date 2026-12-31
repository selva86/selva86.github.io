// Three weekly quests. Fixed the first time the dashboard opens in a week,
// from where the learner is then, so the target never moves under them.
// Progress is counted from what they did since Monday (UTC, like the streak).
//
// XP is paid once per quest. learner_quests.paid is a bitmask, and the UPDATE
// that sets a bit only matches a row where that bit is still clear, so two
// open tabs cannot both be paid. Last week is settled too: a quest finished
// on Sunday night still pays when they come back on Monday.

import { FIRST_TRIES } from "./activity";

export type QuestKind = "lessons" | "first_try" | "days" | "fix";
export interface Quest { kind: QuestKind; target: number; xp: number }
export interface QuestView extends Quest { progress: number }
export const ALL_THREE_XP = 50;
const WEEK = 7 * 86400;

export function weekStartUtc(now: number): number {
  const day = Math.floor(now / 86400);
  return (day - ((day + 3) % 7)) * 86400;      // 1970-01-01 was a Thursday
}

export function pickQuests(goal: number, unfinished: number, daysLeft: number): Quest[] {
  return [
    { kind: "lessons", target: Math.max(1, Math.ceil((goal * daysLeft) / 7)), xp: 50 },
    { kind: "first_try", target: daysLeft >= 4 ? 3 : 2, xp: 40 },
    unfinished > 0
      ? { kind: "fix", target: Math.min(2, unfinished), xp: 40 }
      : { kind: "days", target: Math.min(4, daysLeft), xp: 40 },
  ];
}

let tableReady = false;
async function ensureTable(DB: D1Database): Promise<void> {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS learner_quests (user_id TEXT NOT NULL, week INTEGER NOT NULL, " +
    "items TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, week))",
  ).run();
  tableReady = true;
}

async function counts(DB: D1Database, userId: string, from: number): Promise<Record<QuestKind, number>> {
  const to = from + WEEK;
  const one = (sql: string) => DB.prepare(sql).bind(userId, from, to).first<{ n: number }>().then((r) => Number(r?.n ?? 0), () => 0);
  const lessonDays = `SELECT at / 86400 AS d FROM intent_signals WHERE user_id = ?1 AND signal = 'lesson_complete' AND at >= ?2 AND at < ?3`;
  const passDays = `SELECT submitted_at / 86400 AS d FROM exercise_attempts WHERE user_id = ?1 AND passed = 1 AND submitted_at >= ?2 AND submitted_at < ?3`;
  const [lessons, first_try, days, fix] = await Promise.all([
    /* First completion only: replaying a finished lesson is not a new one. */
    one(`SELECT COUNT(*) AS n FROM (SELECT path, MIN(at) AS a FROM intent_signals
          WHERE user_id = ?1 AND signal = 'lesson_complete' GROUP BY path) WHERE a >= ?2 AND a < ?3`),
    one(`SELECT COUNT(*) AS n FROM (${FIRST_TRIES}) WHERE ok = 1 AND submitted_at >= ?2 AND submitted_at < ?3`),
    one(`SELECT COUNT(DISTINCT d) AS n FROM (${lessonDays} UNION ${passDays})`)
      .then((n) => n || one(`SELECT COUNT(DISTINCT d) AS n FROM (${passDays})`)),   // no signals table yet
    one(`SELECT COUNT(*) AS n FROM exercise_attempts p WHERE p.user_id = ?1 AND p.passed = 1
          AND p.submitted_at >= ?2 AND p.submitted_at < ?3 AND EXISTS (SELECT 1 FROM exercise_attempts f
            WHERE f.user_id = ?1 AND f.hub_slug = p.hub_slug AND f.exercise_id = p.exercise_id
              AND f.passed = 0 AND f.id < p.id)`),
  ]);
  return { lessons, first_try, days, fix };
}

async function pay(DB: D1Database, userId: string, week: number, bit: number, xp: number, ref: string, now: number, track: string): Promise<number> {
  const claim = await DB.prepare(
    "UPDATE learner_quests SET paid = paid | ?3 WHERE user_id = ?1 AND week = ?2 AND (paid & ?3) = 0",
  ).bind(userId, week, bit).run();
  if (!claim.meta?.changes) return 0;
  await DB.prepare("INSERT INTO xp_ledger (user_id, action, ref, xp, at) VALUES (?1, 'quest.done', ?2, ?3, ?4)")
    .bind(userId, `${track}:${week}:${ref}`, xp, now).run();      // the track in front is what _lib/play.ts counts
  await DB.prepare("UPDATE users SET total_xp = total_xp + ?2 WHERE id = ?1").bind(userId, xp).run();
  return xp;
}

async function settle(DB: D1Database, userId: string, week: number, now: number, track: string): Promise<{ items: QuestView[]; paidNow: number } | null> {
  const row = await DB.prepare("SELECT items, paid FROM learner_quests WHERE user_id = ?1 AND week = ?2")
    .bind(userId, week).first<{ items: string; paid: number }>();
  if (!row) return null;
  const quests = JSON.parse(row.items) as Quest[];
  const c = await counts(DB, userId, week);
  const items = quests.map((q) => ({ ...q, progress: Math.min(q.target, c[q.kind]) }));
  let paidNow = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].progress >= items[i].target && !(row.paid & (1 << i))) paidNow += await pay(DB, userId, week, 1 << i, items[i].xp, items[i].kind, now, track);
  }
  if (items.every((q) => q.progress >= q.target) && !(row.paid & 8)) paidNow += await pay(DB, userId, week, 8, ALL_THREE_XP, "all", now, track);
  return { items, paidNow };
}

export async function buildQuests(
  DB: D1Database, userId: string, goal: number, unfinished: number, track: string | null, now = Math.floor(Date.now() / 1000),
): Promise<{ items: QuestView[]; all_xp: number; ends: number; paid_now: number }> {
  await ensureTable(DB);
  const week = weekStartUtc(now), daysLeft = 7 - Math.floor((now - week) / 86400);
  await DB.prepare("INSERT OR IGNORE INTO learner_quests (user_id, week, items) VALUES (?1, ?2, ?3)")
    .bind(userId, week, JSON.stringify(pickQuests(goal, unfinished, daysLeft))).run();
  const last = await settle(DB, userId, week - WEEK, now, track || "-");
  const cur = await settle(DB, userId, week, now, track || "-");
  return { items: cur?.items ?? [], all_xp: ALL_THREE_XP, ends: week + WEEK, paid_now: (last?.paidNow ?? 0) + (cur?.paidNow ?? 0) };
}
