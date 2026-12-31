// POST /api/me/learn: whatever the learner just changed on the dashboard
// (track, level, weekly goal, plan, known or added courses, notifications
// read, a recall answer), and once per browser the lessons they finished
// there while signed out. Fields left out keep their value. _lib/learner.ts
// says what each may hold.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err500, jsonError } from "../../_lib/errors";
import { parsePatch, saveLearner } from "../../_lib/learner";

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  let body: unknown;
  try { body = await context.request.json(); } catch { return jsonError(400, "bad_body", "Invalid JSON"); }
  if (!body || typeof body !== "object") return jsonError(400, "bad_body", "Expected an object");
  const patch = parsePatch(body as Record<string, unknown>);
  if (!patch) return jsonError(400, "bad_body", "Nothing to save, or a value the dashboard does not offer");
  try {
    await saveLearner(context.env.DB, u.id, patch);
    return json({ ok: true });
  } catch (e) {
    return err500(`learn failed: ${String((e as Error)?.message || e)}`);
  }
};
