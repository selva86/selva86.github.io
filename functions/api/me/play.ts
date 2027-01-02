// GET  /api/me/play   what the practice hub shows: the daily goal, track XP, records.
// POST /api/me/play   { track, game, level, right, asked, best } after one round,
//                     { track, set, stars } after a set of them, or
//                     { rounds: [...], sets: [...] } once, for what was played signed out.
// Prices and limits are in _lib/play.ts.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err500, jsonError } from "../../_lib/errors";
import { buildPlay, claimRounds, parseRound, parseSet, recordRound, recordSet } from "../../_lib/play";
import { buildLearner } from "../../_lib/learner";
import { buildMinutes } from "../../_lib/minutes";
import { getStats } from "../../_lib/db";

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  try {
    const [play, learner, stats] = await Promise.all([
      buildPlay(context.env.DB, u.id), buildLearner(context.env.DB, u.id), getStats(context.env.DB, u.id),
    ]);
    const minutes = await buildMinutes(context.env.DB, u.id, learner.state.daily_min);
    return json({ play, minutes, state: learner.state, done: learner.done, streak: stats.current_streak_days });
  } catch (e) { return err500(`play failed: ${String((e as Error)?.message || e)}`); }
};

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  let body: unknown;
  try { body = await context.request.json(); } catch { return jsonError(400, "bad_body", "Invalid JSON"); }
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const each = <T>(list: unknown, n: number, f: (r: Record<string, unknown>) => T | null) =>
    (Array.isArray(list) ? list.slice(0, n).map((r) => f((r || {}) as Record<string, unknown>)).filter((r): r is NonNullable<typeof r> => !!r) : []);
  const round = parseRound(b), done = parseSet(b), many = each(b.rounds, 10, parseRound);
  if (!round && !done && !many.length) return jsonError(400, "bad_body", "Not a round this hub has");
  try {
    const paid = round ? await recordRound(context.env.DB, u.id, round)
      : { xp: done ? await recordSet(context.env.DB, u.id, done) : await claimRounds(context.env.DB, u.id, many, each(b.sets, 40, parseSet)), capped: false };
    const [play, stats] = await Promise.all([buildPlay(context.env.DB, u.id), getStats(context.env.DB, u.id)]);
    return json({ ...paid, play, streak: stats.current_streak_days });
  } catch (e) { return err500(`round failed: ${String((e as Error)?.message || e)}`); }
};
