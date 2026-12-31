// POST /api/me/learn { track?, level?, weekly_goal?, done?: [slug] }
//
// Saves what the learner picked on the dashboard, and once per browser the
// lessons they finished there while signed out. See _lib/learner.ts.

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
  if (!patch) return jsonError(400, "bad_body", "Unknown track, level or weekly_goal");
  try {
    await saveLearner(context.env.DB, u.id, patch);
    return json({ ok: true });
  } catch (e) {
    return err500(`learn failed: ${String((e as Error)?.message || e)}`);
  }
};
