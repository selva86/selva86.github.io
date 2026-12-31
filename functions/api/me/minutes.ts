// GET  /api/me/minutes   the daily goal, the last ten days and the streak.
// POST /api/me/minutes   { day, add }  seconds since the last report
//                        { day, more } five more minutes on today's target
//                        { day, goal } minutes a day from now on, 5 to 60
// The rules are in _lib/minutes.ts.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err500, jsonError } from "../../_lib/errors";
import { buildMinutes, parseReport, reportMinutes } from "../../_lib/minutes";
import { buildLearner } from "../../_lib/learner";
import { getStats } from "../../_lib/db";

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  try {
    const [learner, stats] = await Promise.all([buildLearner(context.env.DB, u.id), getStats(context.env.DB, u.id)]);
    return json({ minutes: await buildMinutes(context.env.DB, u.id, learner.state.daily_min), streak: stats.current_streak_days });
  } catch (e) { return err500(`minutes failed: ${String((e as Error)?.message || e)}`); }
};

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  let body: unknown;
  try { body = await context.request.json(); } catch { return jsonError(400, "bad_body", "Invalid JSON"); }
  const report = body && typeof body === "object" ? parseReport(body as Record<string, unknown>) : null;
  if (!report) return jsonError(400, "bad_body", "Not a daily goal report");
  try {
    const out = await reportMinutes(context.env.DB, u.id, report);
    return json({ ...out, streak: (await getStats(context.env.DB, u.id)).current_streak_days });
  } catch (e) { return err500(`minutes failed: ${String((e as Error)?.message || e)}`); }
};
