// POST /api/slide-clarity - per-slide teaching telemetry for the lesson player.
//
// WHY ITS OWN ENDPOINT
// --------------------
// This is deliberately NOT /api/signal and NOT /api/feedback.
//
//   /api/signal writes intent_signals, which is purchase intent, and its
//   handler also kicks off sweepAbandonedCheckouts() on every call. Routing
//   thirty slide views per lesson through it would both pollute the lead
//   tables and multiply a cart-recovery sweep by traffic.
//
//   /api/feedback runs Turnstile and mails the owner. A learner saying "slide
//   7 did not land" must cost one keystroke and send no email; a verification
//   challenge on a telemetry beacon would simply mean no data.
//
// So: fire and forget, always 204, no Turnstile, no email, no sweep.
//
// TWO WRITE PATHS, ON PURPOSE
// ---------------------------
//   kind:"event"  one row per (session_id, slug, step_idx), upserted. Written
//                 when the learner flags a slide, picks a reason, or undoes.
//                 Carries the passive friction signals alongside.
//   kind:"views"  ONE batched payload per lesson, sent on lesson_complete or
//                 pagehide via sendBeacon. Plain Continue clicks never touch
//                 D1 individually: that is roughly 30 writes per lesson
//                 reduced to one, while still giving an exact unclear/views
//                 rate because the denominator is counted client side and
//                 shipped once.
//
// Always 204, even for garbage. The client never reads the response and a
// prober learns nothing. Tables are created on first use, the same pattern
// intent_signals and traffic_daily already use.

import type { Env, RequestData } from "../_middleware";

const REASONS = new Set(["too_dense", "missing_step", "unclear_code"]);

/* Per-IP cap. Generous on purpose: a learner moving briskly through a long
   lesson can legitimately emit a dozen events, and the cost of dropping a real
   one is a hole in the data. The cap exists to stop a script, not a reader. */
const RATE_PER_MIN = 60;

async function rateLimited(env: Env, ip: string): Promise<boolean> {
  if (!ip) return false;
  try {
    const key = `sc:rl:${ip}:${Math.floor(Date.now() / 60000)}`;
    const cur = parseInt((await env.KV.get(key)) || "0", 10) || 0;
    if (cur >= RATE_PER_MIN) return true;
    // TTL 120s so the bucket outlives its minute without accumulating keys.
    await env.KV.put(key, String(cur + 1), { expirationTtl: 120 });
    return false;
  } catch (_) {
    // KV unavailable is not a reason to drop real telemetry.
    return false;
  }
}

async function ensureTables(DB: D1Database): Promise<void> {
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS slide_clarity_events (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT," +
      "session_id TEXT NOT NULL," +
      "user_id TEXT," +
      "anon_id TEXT," +
      "slug TEXT NOT NULL," +
      "step_idx INTEGER NOT NULL," +
      "step_heading TEXT," +
      "step_count INTEGER," +
      "unclear INTEGER NOT NULL DEFAULT 0," +
      "reason TEXT," +
      "undone INTEGER NOT NULL DEFAULT 0," +
      "backtrack_count INTEGER NOT NULL DEFAULT 0," +
      "quiz_miss_next INTEGER NOT NULL DEFAULT 0," +
      "dwell_ms INTEGER," +
      "partial_beats INTEGER NOT NULL DEFAULT 0," +
      "created_at INTEGER NOT NULL," +
      "updated_at INTEGER NOT NULL," +
      "UNIQUE(session_id, slug, step_idx)" +
      ")",
  ).run();
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_sc_slug_step ON slide_clarity_events (slug, step_idx)",
  ).run();
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_sc_heading ON slide_clarity_events (slug, step_heading)",
  ).run();
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_sc_created ON slide_clarity_events (created_at)",
  ).run();
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS slide_clarity_views (" +
      "slug TEXT NOT NULL," +
      "step_heading TEXT NOT NULL DEFAULT ''," +
      "step_idx INTEGER NOT NULL," +
      "step_count INTEGER," +
      "views INTEGER NOT NULL DEFAULT 0," +
      "updated_at INTEGER," +
      "PRIMARY KEY (slug, step_heading, step_idx)" +
      ")",
  ).run();
}

const str = (v: unknown, cap: number): string | null =>
  typeof v === "string" && v.length ? v.slice(0, cap) : null;
const int = (v: unknown, lo: number, hi: number): number => {
  const n = typeof v === "number" ? Math.floor(v) : parseInt(String(v ?? ""), 10);
  if (!Number.isFinite(n)) return 0;
  return Math.min(hi, Math.max(lo, n));
};
const bit = (v: unknown): number => (v === 1 || v === true || v === "1" ? 1 : 0);

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const done = new Response(null, { status: 204 });
  try {
    const raw = await context.request.text();
    // A views rollup for a very long lesson is the biggest legitimate body.
    if (!raw || raw.length > 16384) return done;

    let b: Record<string, unknown>;
    try {
      b = JSON.parse(raw) as Record<string, unknown>;
    } catch (_) {
      return done;
    }

    const kind = typeof b.kind === "string" ? b.kind : "";
    if (kind !== "event" && kind !== "views") return done;

    const slug = str(b.slug, 160);
    if (!slug) return done;

    const ip = context.request.headers.get("cf-connecting-ip") || "";
    if (await rateLimited(context.env, ip)) return done;

    const DB = context.env.DB;
    await ensureTables(DB);
    const now = Math.floor(Date.now() / 1000);
    const userId = context.data.user?.id ?? null;

    if (kind === "event") {
      const sessionId = str(b.session_id, 64);
      if (!sessionId) return done;
      const reasonRaw = str(b.reason, 32);
      const reason = reasonRaw && REASONS.has(reasonRaw) ? reasonRaw : null;
      await DB.prepare(
        "INSERT INTO slide_clarity_events (" +
          "session_id, user_id, anon_id, slug, step_idx, step_heading, step_count," +
          "unclear, reason, undone, backtrack_count, quiz_miss_next, dwell_ms," +
          "partial_beats, created_at, updated_at" +
          ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(session_id, slug, step_idx) DO UPDATE SET " +
          // A later event for the same slide supersedes the earlier one, which
          // is how "flag, then pick a reason, then undo" collapses to one row.
          "unclear = excluded.unclear," +
          "reason = COALESCE(excluded.reason, slide_clarity_events.reason)," +
          "undone = excluded.undone," +
          // These only ever grow, so never let a later payload lower them.
          "backtrack_count = MAX(slide_clarity_events.backtrack_count, excluded.backtrack_count)," +
          "quiz_miss_next = MAX(slide_clarity_events.quiz_miss_next, excluded.quiz_miss_next)," +
          "dwell_ms = MAX(COALESCE(slide_clarity_events.dwell_ms,0), COALESCE(excluded.dwell_ms,0))," +
          "partial_beats = excluded.partial_beats," +
          "step_heading = COALESCE(excluded.step_heading, slide_clarity_events.step_heading)," +
          "step_count = COALESCE(excluded.step_count, slide_clarity_events.step_count)," +
          "user_id = COALESCE(excluded.user_id, slide_clarity_events.user_id)," +
          "updated_at = excluded.updated_at",
      )
        .bind(
          sessionId,
          userId,
          str(b.anon_id, 40),
          slug,
          int(b.step_idx, 0, 999),
          str(b.step_heading, 180),
          int(b.step_count, 0, 999),
          bit(b.unclear),
          reason,
          bit(b.undone),
          int(b.backtrack_count, 0, 999),
          bit(b.quiz_miss_next),
          int(b.dwell_ms, 0, 3600000),
          bit(b.partial_beats),
          now,
          now,
        )
        .run();
      return done;
    }

    // kind === "views": one batched payload per lesson.
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 200) : [];
    if (!rows.length) return done;
    const stepCount = int(b.step_count, 0, 999);
    const stmt = DB.prepare(
      "INSERT INTO slide_clarity_views (slug, step_heading, step_idx, step_count, views, updated_at) " +
        "VALUES (?,?,?,?,?,?) " +
        "ON CONFLICT(slug, step_heading, step_idx) DO UPDATE SET " +
        "views = slide_clarity_views.views + excluded.views," +
        "step_count = COALESCE(excluded.step_count, slide_clarity_views.step_count)," +
        "updated_at = excluded.updated_at",
    );
    const batch = rows
      .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
      .map((r) =>
        stmt.bind(
          slug,
          str(r.step_heading, 180) ?? "",
          int(r.step_idx, 0, 999),
          stepCount,
          int(r.views, 0, 500),
          now,
        ),
      );
    if (batch.length) await DB.batch(batch);
  } catch (_) {
    /* never fail the caller: a dropped beacon is a missing data point */
  }
  return done;
};
