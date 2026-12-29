// GET /api/admin/slide-clarity - the Slide Clarity Queue for /admin/analytics.html.
//
// Ranks slides by how much friction learners actually hit on them, so the next
// rewrite is chosen by evidence rather than by guess. Grouped by
// (slug, step_heading) rather than (slug, step_idx) because splitting a lesson
// renumbers every index after the split: the heading is what survives a
// renumber, and step_count is what tells you which revision a row came from.
//
// Admin-gated exactly like the other panels on that page.
//
// Query params:
//   days      lookback window, default 30, max 365
//   min_views minimum views before a row can rank, default 20
//   limit     rows returned, default 40, max 200

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err403 } from "../../_lib/errors";

const DEFAULT_ADMIN = "selva86@gmail.com";

type Row = {
  slug: string;
  step_heading: string;
  step_idx: number;
  step_count: number | null;
  sessions: number;
  unclear: number;
  backtracks: number;
  quiz_misses: number;
  partial: number;
  too_dense: number;
  needs_detail: number;
  unclear_code: number;
  dwell_med: number | null;
};

async function tablesExist(DB: D1Database): Promise<boolean> {
  const r = await DB.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('slide_clarity_events','slide_clarity_views')",
  ).first<{ n: number }>();
  return Number(r?.n ?? 0) === 2;
}

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();
  const admin = (context.env as { ADMIN_EMAIL?: string }).ADMIN_EMAIL || DEFAULT_ADMIN;
  if ((u.email || "").toLowerCase() !== admin.toLowerCase()) return err403("Restricted.");

  const url = new URL(context.request.url);
  const clampInt = (name: string, def: number, lo: number, hi: number) => {
    const n = parseInt(url.searchParams.get(name) || "", 10);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def;
  };
  const days = clampInt("days", 30, 1, 365);
  const minViews = clampInt("min_views", 20, 0, 100000);
  const limit = clampInt("limit", 40, 1, 200);

  const DB = context.env.DB;
  // The player creates both tables on first use. Before any learner has
  // touched a lesson they do not exist, and that is an empty queue, not an
  // error: say so plainly instead of returning a 500.
  if (!(await tablesExist(DB))) {
    return json({ ok: true, pending_migration: true, days, min_views: minViews, rows: [], totals: null });
  }

  const since = Math.floor(Date.now() / 1000) - days * 86400;

  // Explicit flags and passive friction, one row per slide heading.
  // COUNT(DISTINCT session_id) is the session denominator for the signals that
  // are recorded per learner; `views` below is the true impression count.
  const ev = await DB.prepare(
    `SELECT slug,
            COALESCE(step_heading,'') AS step_heading,
            MIN(step_idx)             AS step_idx,
            MAX(step_count)           AS step_count,
            COUNT(DISTINCT session_id) AS sessions,
            SUM(CASE WHEN unclear = 1 AND undone = 0 THEN 1 ELSE 0 END) AS unclear,
            SUM(backtrack_count)      AS backtracks,
            SUM(quiz_miss_next)       AS quiz_misses,
            SUM(partial_beats)        AS partial,
            SUM(CASE WHEN reason = 'too_dense'    THEN 1 ELSE 0 END) AS too_dense,
            SUM(CASE WHEN reason = 'needs_detail' THEN 1 ELSE 0 END) AS needs_detail,
            SUM(CASE WHEN reason = 'unclear_code' THEN 1 ELSE 0 END) AS unclear_code,
            CAST(AVG(dwell_ms) AS INTEGER) AS dwell_med
       FROM slide_clarity_events
      WHERE created_at >= ?1
      GROUP BY slug, COALESCE(step_heading,'')`,
  )
    .bind(since)
    .all<Row>();

  // The denominator, plus the newest step_count we have seen for each lesson.
  const vw = await DB.prepare(
    `SELECT slug, COALESCE(step_heading,'') AS step_heading,
            SUM(views) AS views, MAX(step_count) AS step_count
       FROM slide_clarity_views
      GROUP BY slug, COALESCE(step_heading,'')`,
  ).all<{ slug: string; step_heading: string; views: number; step_count: number | null }>();

  const viewMap = new Map<string, { views: number; step_count: number | null }>();
  const latestCount = new Map<string, number>();
  for (const r of vw.results || []) {
    viewMap.set(`${r.slug}\u0000${r.step_heading}`, { views: Number(r.views || 0), step_count: r.step_count });
    const c = Number(r.step_count || 0);
    if (c > (latestCount.get(r.slug) || 0)) latestCount.set(r.slug, c);
  }
  for (const r of ev.results || []) {
    const c = Number(r.step_count || 0);
    if (c > (latestCount.get(r.slug) || 0)) latestCount.set(r.slug, c);
  }

  const rows = (ev.results || []).map((r) => {
    const key = `${r.slug}\u0000${r.step_heading}`;
    const v = viewMap.get(key);
    // No views row yet (beacon lost, or the learner never finished) means the
    // flagging sessions are the only impressions we can prove.
    const views = Math.max(Number(v?.views ?? 0), Number(r.sessions || 0));
    const unclear = Number(r.unclear || 0);
    const backtracks = Number(r.backtracks || 0);
    const quizMisses = Number(r.quiz_misses || 0);
    const unclearRate = views ? unclear / views : 0;
    const backtrackRate = views ? backtracks / views : 0;
    const quizMissRate = views ? quizMisses / views : 0;

    // Composite friction. An explicit "I did not follow that" is the strongest
    // evidence and is weighted accordingly; a missed next check is the next
    // strongest because it is behaviour rather than opinion; a backtrack is the
    // weakest because re-reading is also just how people read.
    const score = unclearRate * 100 * 0.6 + quizMissRate * 100 * 0.25 + backtrackRate * 100 * 0.15;

    const thisCount = Number(r.step_count || 0);
    const newest = latestCount.get(r.slug) || 0;
    const reasons = [
      { reason: "too_dense", n: Number(r.too_dense || 0) },
      { reason: "needs_detail", n: Number(r.needs_detail || 0) },
      { reason: "unclear_code", n: Number(r.unclear_code || 0) },
    ].filter((x) => x.n > 0).sort((a, b) => b.n - a.n);

    return {
      slug: r.slug,
      step_heading: r.step_heading,
      step_idx: Number(r.step_idx || 0),
      step_count: thisCount || null,
      latest_step_count: newest || null,
      // True when this row was recorded against an older revision of the
      // lesson, so its slide numbering predates the current build. Shown in
      // the UI so a pre-rewrite row is never read as a post-rewrite one.
      stale_revision: !!(thisCount && newest && thisCount !== newest),
      views,
      sessions: Number(r.sessions || 0),
      unclear,
      unclear_rate: Math.round(unclearRate * 1000) / 10,
      backtracks,
      backtrack_rate: Math.round(backtrackRate * 1000) / 10,
      quiz_misses: quizMisses,
      quiz_miss_rate: Math.round(quizMissRate * 1000) / 10,
      partial_beats: Number(r.partial || 0),
      dwell_ms: r.dwell_med === null ? null : Number(r.dwell_med),
      reasons,
      top_reason: reasons.length ? reasons[0].reason : null,
      score: Math.round(score * 10) / 10,
      below_threshold: views < minViews,
    };
  });

  // Rows under the view threshold are kept but sorted last: a 100% unclear
  // rate on two views is noise, and hiding it outright would make a new lesson
  // look clean rather than unmeasured.
  rows.sort((a, b) => {
    if (a.below_threshold !== b.below_threshold) return a.below_threshold ? 1 : -1;
    return b.score - a.score;
  });

  const ranked = rows.filter((r) => !r.below_threshold);
  const totals = {
    slides_tracked: rows.length,
    slides_ranked: ranked.length,
    total_views: rows.reduce((s, r) => s + r.views, 0),
    total_unclear: rows.reduce((s, r) => s + r.unclear, 0),
    stale_rows: rows.filter((r) => r.stale_revision).length,
  };

  return json({ ok: true, days, min_views: minViews, totals, rows: rows.slice(0, limit) });
};
