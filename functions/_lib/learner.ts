// What the dashboard knows about a learner's route: which lessons they have
// finished, and what they told us they are here for.
//
// FINISHED LESSONS need no new table. The lesson player has posted a dated
// lesson_complete signal since it shipped (www/lesson-mode.js ->
// /api/signal), with the user id when the reader is signed in, so the history
// was already on the server. Until 2026-12-31 the dashboard ignored it and
// read localStorage, which made a learner's progress vanish on a second
// device. Completions made while signed out exist only in that browser; the
// dashboard uploads those slugs once and they are kept in learner_prefs.
//
// None of this decides access. entitlement.ts and _middleware.ts do. A reader
// who forges a finished lesson changes a tick on their own dashboard.

export const TRACK_KEYS = ["foundations", "analyst", "ds", "researcher", "ts", "product-ds"] as const;
export const LEVELS = ["new", "basics", "comfortable"] as const;
export const GOALS = [3, 5, 10] as const;
const MAX_SLUGS = 1000;
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$/;

export interface LearnerPrefs { track: string | null; level: string | null; weekly_goal: number | null }
export interface DoneLesson { slug: string; at: number }
interface PrefsRow extends LearnerPrefs { synced_done: string | null }

let tableReady = false;
async function ensurePrefsTable(DB: D1Database): Promise<void> {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS learner_prefs (" +
    "user_id TEXT PRIMARY KEY, track TEXT, level TEXT, weekly_goal INTEGER, " +
    "synced_done TEXT, updated_at INTEGER NOT NULL)",
  ).run();
  tableReady = true;
}

export function cleanSlugs(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const s of raw) {
    if (typeof s === "string" && SLUG_RE.test(s)) out.add(s);
    if (out.size >= MAX_SLUGS) break;
  }
  return [...out];
}

/** "/Some-Lesson.html" or "/Some-Lesson" -> "Some-Lesson"; null for anything else. */
export function slugOfPath(path: string | null): string | null {
  const s = String(path || "").replace(/^\/+/, "").replace(/\.html$/, "");
  return SLUG_RE.test(s) ? s : null;
}

function parseDone(raw: string | null | undefined): string[] {
  try { return cleanSlugs(JSON.parse(raw || "[]")); } catch { return []; }
}

export async function buildLearner(DB: D1Database, userId: string): Promise<{ prefs: LearnerPrefs; done: DoneLesson[] }> {
  await ensurePrefsTable(DB);
  const [row, sig] = await Promise.all([
    DB.prepare("SELECT track, level, weekly_goal, synced_done FROM learner_prefs WHERE user_id = ?1")
      .bind(userId).first<PrefsRow>(),
    // A database that has never recorded a signal has no such table yet.
    DB.prepare(
      `SELECT path, MIN(at) AS at FROM intent_signals
        WHERE user_id = ?1 AND signal = 'lesson_complete' GROUP BY path`,
    ).bind(userId).all<{ path: string; at: number }>().catch(() => null),
  ]);
  const at = new Map<string, number>();
  // 0 = finished, date unknown. It counts as done and never towards a week.
  for (const s of parseDone(row?.synced_done)) at.set(s, 0);
  for (const r of sig?.results ?? []) {
    const s = slugOfPath(r.path);
    if (s) at.set(s, Math.min(at.get(s) || Infinity, r.at));
  }
  return {
    prefs: { track: row?.track ?? null, level: row?.level ?? null, weekly_goal: row?.weekly_goal ?? null },
    done: [...at].map(([slug, t]) => ({ slug, at: t })),
  };
}

export interface LearnerPatch { track?: string; level?: string; weekly_goal?: number; done?: string[] }

/** null when a field is present and not one we offer. */
export function parsePatch(b: Record<string, unknown>): LearnerPatch | null {
  const p: LearnerPatch = {};
  if (b.track !== undefined) {
    if (!(TRACK_KEYS as readonly unknown[]).includes(b.track)) return null;
    p.track = b.track as string;
  }
  if (b.level !== undefined) {
    if (!(LEVELS as readonly unknown[]).includes(b.level)) return null;
    p.level = b.level as string;
  }
  if (b.weekly_goal !== undefined) {
    if (!(GOALS as readonly unknown[]).includes(b.weekly_goal)) return null;
    p.weekly_goal = b.weekly_goal as number;
  }
  if (b.done !== undefined) p.done = cleanSlugs(b.done);
  return Object.keys(p).length ? p : null;
}

export async function saveLearner(DB: D1Database, userId: string, p: LearnerPatch): Promise<void> {
  await ensurePrefsTable(DB);
  let synced: string | null = null;
  if (p.done && p.done.length) {
    const row = await DB.prepare("SELECT synced_done FROM learner_prefs WHERE user_id = ?1")
      .bind(userId).first<{ synced_done: string | null }>();
    synced = JSON.stringify(cleanSlugs([...parseDone(row?.synced_done), ...p.done]));
  }
  // COALESCE: a field the caller left out keeps its stored value.
  await DB.prepare(
    `INSERT INTO learner_prefs (user_id, track, level, weekly_goal, synced_done, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(user_id) DO UPDATE SET
       track       = COALESCE(excluded.track, track),
       level       = COALESCE(excluded.level, level),
       weekly_goal = COALESCE(excluded.weekly_goal, weekly_goal),
       synced_done = COALESCE(excluded.synced_done, synced_done),
       updated_at  = excluded.updated_at`,
  ).bind(userId, p.track ?? null, p.level ?? null, p.weekly_goal ?? null, synced, Math.floor(Date.now() / 1000)).run();
}
