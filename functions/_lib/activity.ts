// What a learner has been doing, read out of exercise_attempts: which days,
// which exercises are still unsolved, and how long their run of first-try
// passes is. All of it is derived; nothing here is stored.

import { hubOutline, problemNumber } from "./badges-hub";
import { isLessonHub } from "./exercises";

export interface Unfinished { hub: string; id: string; tries: number; at: number; lesson: boolean; title: string; num: string | null }
export interface Activity {
  days: Record<string, number>;                 // YYYY-MM-DD (UTC, like the streak) -> passes
  spree: { current: number; best: number };     // first-try passes in a row, no hint and no solution read
  unfinished: Unfinished[];
}

/** Newest first in, longest and current run of true out. */
export function spreeOf(newestFirst: boolean[]): { current: number; best: number } {
  let best = 0, run = 0, current = -1;
  for (const ok of newestFirst) {
    if (ok) { run++; best = Math.max(best, run); } else { if (current < 0) current = run; run = 0; }
  }
  return { current: current < 0 ? run : current, best };
}

export const FIRST_TRIES =
  `SELECT hub_slug, exercise_id, submitted_at,
          (passed = 1 AND COALESCE(hints_used, 0) = 0 AND COALESCE(solution_seen, 0) = 0) AS ok
     FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY hub_slug, exercise_id ORDER BY submitted_at, id) AS rn
             FROM exercise_attempts WHERE user_id = ?1 AND COALESCE(source, '') != 'backfill')
    WHERE rn = 1`;

export async function buildActivity(DB: D1Database, userId: string, now = Math.floor(Date.now() / 1000)): Promise<Activity> {
  const [days, firsts, open] = await Promise.all([
    DB.prepare(
      `SELECT strftime('%Y-%m-%d', submitted_at, 'unixepoch') AS d, COUNT(*) AS n FROM exercise_attempts
        WHERE user_id = ?1 AND passed = 1 AND submitted_at >= ?2 GROUP BY d`,
    ).bind(userId, now - 372 * 86400).all<{ d: string; n: number }>(),
    DB.prepare(`${FIRST_TRIES} ORDER BY submitted_at DESC LIMIT 1000`).bind(userId).all<{ ok: number }>(),
    /* MAX(passed) = 0: a later failed retry of something already solved is
       logged as passed = 0 too, and must not come back as unfinished. */
    DB.prepare(
      `SELECT hub_slug, exercise_id, COUNT(*) AS n, MAX(submitted_at) AS at FROM exercise_attempts
        WHERE user_id = ?1 GROUP BY hub_slug, exercise_id HAVING MAX(passed) = 0
        ORDER BY at DESC LIMIT 12`,
    ).bind(userId).all<{ hub_slug: string; exercise_id: string; n: number; at: number }>(),
  ]);
  return {
    days: Object.fromEntries((days.results ?? []).map((r) => [r.d, r.n])),
    spree: spreeOf((firsts.results ?? []).map((r) => !!r.ok)),
    unfinished: (open.results ?? []).map((r) => {
      const lesson = isLessonHub(r.hub_slug);
      return {
        hub: r.hub_slug, id: r.exercise_id, tries: r.n, at: r.at, lesson,
        title: lesson ? "" : hubOutline(r.hub_slug).titleOf[r.exercise_id] || "",
        num: problemNumber(r.exercise_id),
      };
    }),
  };
}
