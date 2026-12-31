// The daily goal: minutes of learning per day, 15 unless they pick another.
//
// www/daily-goal.js counts seconds while a lesson, an exercise page or a
// practice game is on screen and in use, and sends them every half minute.
// The browser decides what counts as use; this file decides how much time can
// have passed: never more than the clock has moved since the last report, so
// a day's goal cannot be reached faster than by spending the time.
//
// Days are the learner's own calendar days, sent as YYYY-MM-DD, because a
// goal that resets at 5:30 in the morning is not a daily goal.

import { TRACK_KEYS, buildLearner, saveLearner } from "./learner";
import { touchStreak } from "./db";

export const DEFAULT_GOAL_MIN = 15;
export const GOAL_XP = 20;              // once a day, for reaching it
const MORE_S = 300;                     // "Add 5 more minutes"
const FIRST_REPORT_S = 120, MAX_REPORT_S = 1800;

export interface DayRow { day: string; secs: number; target: number; met: boolean }
export interface Minutes { goal: number; days: DayRow[] }

let tableReady = false;
async function ensureTable(DB: D1Database): Promise<void> {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS learner_days (user_id TEXT NOT NULL, day TEXT NOT NULL, secs INTEGER NOT NULL DEFAULT 0, " +
    "target INTEGER NOT NULL, met_at INTEGER, beat_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day))",
  ).run();
  tableReady = true;
}

/** Their calendar can be a day either side of UTC and no further. */
export function validDay(v: unknown, now: number): v is string {
  if (typeof v !== "string") return false;
  return [-1, 0, 1].some((d) => new Date((now + d * 86400) * 1000).toISOString().slice(0, 10) === v);
}

/** The last ten days: this week's row on the dashboard, and today. */
export async function buildMinutes(DB: D1Database, userId: string, goal: number | null | undefined, now = Math.floor(Date.now() / 1000)): Promise<Minutes> {
  await ensureTable(DB);
  const from = new Date((now - 10 * 86400) * 1000).toISOString().slice(0, 10);
  const r = await DB.prepare("SELECT day, secs, target, met_at FROM learner_days WHERE user_id = ?1 AND day >= ?2 ORDER BY day")
    .bind(userId, from).all<{ day: string; secs: number; target: number; met_at: number | null }>();
  return { goal: goal || DEFAULT_GOAL_MIN, days: (r.results ?? []).map((x) => ({ day: x.day, secs: x.secs, target: x.target, met: !!x.met_at })) };
}

export interface Report { day: string; add?: number; more?: boolean; goal?: number }

/** One report. met_now is true for exactly one of them each time the target is passed. */
export async function reportMinutes(DB: D1Database, userId: string, r: Report, now = Math.floor(Date.now() / 1000)) {
  await ensureTable(DB);
  const learner = await buildLearner(DB, userId);
  const goal = r.goal || learner.state.daily_min || DEFAULT_GOAL_MIN;
  if (r.goal && r.goal !== learner.state.daily_min) await saveLearner(DB, userId, { daily_min: r.goal }, now);

  await DB.prepare("INSERT OR IGNORE INTO learner_days (user_id, day, target) VALUES (?1, ?2, ?3)").bind(userId, r.day, goal * 60).run();
  const [row, last] = await Promise.all([
    DB.prepare("SELECT secs, target, met_at FROM learner_days WHERE user_id = ?1 AND day = ?2").bind(userId, r.day).first<{ secs: number; target: number; met_at: number | null }>(),
    DB.prepare("SELECT MAX(beat_at) AS t FROM learner_days WHERE user_id = ?1").bind(userId).first<{ t: number | null }>(),
  ]);
  const before = row!, beat = Number(last?.t ?? 0);
  const room = beat ? now - beat + 2 : FIRST_REPORT_S;
  const add = Math.max(0, Math.min(r.add || 0, room, MAX_REPORT_S));
  const secs = before.secs + add;
  let target = r.goal && !before.met_at ? r.goal * 60 : before.target;
  if (r.more) target = Math.max(target, Math.floor(secs / 60) * 60) + MORE_S;

  const crossed = before.secs < target && secs >= target;
  await DB.prepare("UPDATE learner_days SET secs = secs + ?3, target = ?4, beat_at = CASE WHEN ?3 > 0 THEN ?5 ELSE beat_at END WHERE user_id = ?1 AND day = ?2")
    .bind(userId, r.day, add, target, now).run();
  let xp = 0;
  if (secs >= target && !before.met_at) {
    // Two tabs can report at once; only the one that sets met_at is paid.
    const won = await DB.prepare("UPDATE learner_days SET met_at = ?3 WHERE user_id = ?1 AND day = ?2 AND met_at IS NULL").bind(userId, r.day, now).run();
    if (won.meta.changes) {
      xp = GOAL_XP;
      const track = learner.state.track && (TRACK_KEYS as readonly string[]).includes(learner.state.track) ? learner.state.track : "";
      await DB.prepare("INSERT INTO xp_ledger (user_id, action, ref, xp, at) VALUES (?1, 'goal', ?2, ?3, ?4)").bind(userId, `${track}:${r.day}`, xp, now).run();
      await DB.prepare("UPDATE users SET total_xp = total_xp + ?2 WHERE id = ?1").bind(userId, xp).run();
      await touchStreak(DB, userId, now);
    }
  }
  return { met_now: crossed || xp > 0, xp, minutes: await buildMinutes(DB, userId, goal, now) };
}

/** null when it is not a report this clock sends. */
export function parseReport(b: Record<string, unknown>, now = Math.floor(Date.now() / 1000)): Report | null {
  if (!validDay(b.day, now)) return null;
  const r: Report = { day: b.day };
  if (b.add !== undefined) { if (!Number.isFinite(b.add) || (b.add as number) < 0) return null; r.add = Math.floor(b.add as number); }
  if (b.goal !== undefined) { const g = b.goal as number; if (!Number.isInteger(g) || g < 5 || g > 60 || g % 5) return null; r.goal = g; }
  if (b.more === true) r.more = true;
  return r;
}
