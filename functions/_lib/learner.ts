// What the dashboard remembers about a learner: which lessons they have
// finished, what they are here for, and the plan they set.
//
// FINISHED LESSONS need no new table. The lesson player has posted a dated
// lesson_complete signal since it shipped (www/lesson-mode.js ->
// /api/signal), with the user id when the reader is signed in, so the history
// was already on the server. Until 2026-12-31 the dashboard ignored it and
// read localStorage, which made a learner's progress vanish on a second
// device. Completions made while signed out exist only in that browser; the
// dashboard uploads those slugs once and they are kept in synced_done.
//
// None of this decides access. entitlement.ts and _middleware.ts do. A reader
// who forges a finished lesson changes a tick on their own dashboard.

export const TRACK_KEYS = ["foundations", "analyst", "ds", "researcher", "ts", "product-ds"] as const;
export const LEVELS = ["new", "basics", "comfortable"] as const;
export const GOALS = [3, 5, 7, 10, 14] as const;
const MAX_SLUGS = 1000;
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$/;
const DAY_RE = /^20\d\d-[01]\d-[0-3]\d$/;

export interface OwnMilestone { id: string; text: string; due: string; done: boolean }
export interface Plan { start: string; days: number[]; own: OwnMilestone[] }
/** [spacing box, next due (unix), which question of the lesson comes next] */
export type RecallRow = [number, number, number];
export interface LearnerState {
  track: string | null;
  track_at: number;                    // when they last chose it
  level: string | null;
  weekly_goal: number | null;
  daily_min: number | null;            // minutes a day; null is the default in minutes.ts
  plan: Plan | null;
  known: string[];                     // course ids they marked "I know this"
  extra: string[];                     // course ids added from other tracks
  notes_seen: number;                  // notifications read up to here
  recall: Record<string, RecallRow>;   // lesson slug -> its spacing
}
export interface DoneLesson { slug: string; at: number }
interface Row {
  track: string | null; level: string | null; weekly_goal: number | null;
  state_json: string | null; synced_done: string | null;
}

let tableReady = false;
async function ensureTable(DB: D1Database): Promise<void> {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS learner_state (" +
    "user_id TEXT PRIMARY KEY, track TEXT, level TEXT, weekly_goal INTEGER, " +
    "state_json TEXT, synced_done TEXT, updated_at INTEGER NOT NULL)",
  ).run();
  tableReady = true;
}

export function cleanSlugs(raw: unknown, max = MAX_SLUGS): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const s of raw) {
    if (typeof s === "string" && SLUG_RE.test(s)) out.add(s);
    if (out.size >= max) break;
  }
  return [...out];
}

/** "/Some-Lesson.html" or "/Some-Lesson" -> "Some-Lesson"; null for anything else. */
export function slugOfPath(path: string | null): string | null {
  const s = String(path || "").replace(/^\/+/, "").replace(/\.html$/, "");
  return SLUG_RE.test(s) ? s : null;
}

function obj(raw: string | null | undefined): Record<string, unknown> {
  try { const v = JSON.parse(raw || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
function list(raw: string | null | undefined): string[] {
  try { return cleanSlugs(JSON.parse(raw || "[]")); } catch { return []; }
}

export function cleanPlan(v: unknown): Plan | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  if (typeof p.start !== "string" || !DAY_RE.test(p.start)) return null;
  const days = Array.isArray(p.days)
    ? [...new Set(p.days.filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort()
    : [];
  if (!days.length) return null;
  const own: OwnMilestone[] = [];
  for (const m of Array.isArray(p.own) ? p.own : []) {
    if (own.length >= 20 || !m || typeof m !== "object") continue;
    const x = m as Record<string, unknown>;
    const text = typeof x.text === "string" ? x.text.replace(/\s+/g, " ").trim().slice(0, 120) : "";
    if (!text || typeof x.due !== "string" || !DAY_RE.test(x.due)) continue;
    own.push({ id: String(x.id || own.length).slice(0, 24), text, due: x.due, done: x.done === true });
  }
  return { start: p.start, days, own };
}

function cleanRecall(v: unknown): Record<string, RecallRow> {
  const out: Record<string, RecallRow> = {};
  if (!v || typeof v !== "object") return out;
  for (const [k, r] of Object.entries(v as Record<string, unknown>)) {
    if (!SLUG_RE.test(k) || !Array.isArray(r) || r.length !== 3 || !r.every((n) => Number.isFinite(n) && (n as number) >= 0)) continue;
    out[k] = [Math.min(9, Math.floor(r[0])), Math.floor(r[1]), Math.min(999, Math.floor(r[2]))];
  }
  return out;
}

function shape(row: Row | null): LearnerState {
  const s = obj(row?.state_json);
  return {
    track: row?.track ?? null,
    track_at: Number(s.track_at) || 0,
    level: row?.level ?? null,
    weekly_goal: row?.weekly_goal ?? null,
    daily_min: Number(s.daily_min) || null,
    plan: cleanPlan(s.plan),
    known: cleanSlugs(s.known, 100),
    extra: cleanSlugs(s.extra, 12),
    notes_seen: Number(s.notes_seen) || 0,
    recall: cleanRecall(s.recall),
  };
}

export async function buildLearner(DB: D1Database, userId: string): Promise<{ state: LearnerState; done: DoneLesson[] }> {
  await ensureTable(DB);
  const [row, sig] = await Promise.all([
    DB.prepare("SELECT track, level, weekly_goal, state_json, synced_done FROM learner_state WHERE user_id = ?1")
      .bind(userId).first<Row>(),
    // A database that has never recorded a signal has no such table yet.
    DB.prepare(
      `SELECT path, MIN(at) AS at FROM intent_signals
        WHERE user_id = ?1 AND signal = 'lesson_complete' GROUP BY path`,
    ).bind(userId).all<{ path: string; at: number }>().catch(() => null),
  ]);
  const at = new Map<string, number>();
  // 0 = finished, date unknown. It counts as done and never towards a week.
  for (const s of list(row?.synced_done)) at.set(s, 0);
  for (const r of sig?.results ?? []) {
    const s = slugOfPath(r.path);
    if (s) at.set(s, Math.min(at.get(s) || Infinity, r.at));
  }
  return { state: shape(row), done: [...at].map(([slug, t]) => ({ slug, at: t })) };
}

export interface LearnerPatch {
  track?: string; level?: string; weekly_goal?: number; daily_min?: number; done?: string[];
  plan?: Plan | null; known?: string[]; extra?: string[]; notes_seen?: number;
  recall?: Record<string, RecallRow>;
}

const oneOf = (list: readonly unknown[], v: unknown) => list.includes(v);

/** null when a field is present and not something the dashboard offers. */
export function parsePatch(b: Record<string, unknown>): LearnerPatch | null {
  const p: LearnerPatch = {};
  if (b.track !== undefined) { if (!oneOf(TRACK_KEYS, b.track)) return null; p.track = b.track as string; }
  if (b.level !== undefined) { if (!oneOf(LEVELS, b.level)) return null; p.level = b.level as string; }
  if (b.weekly_goal !== undefined) { if (!oneOf(GOALS, b.weekly_goal)) return null; p.weekly_goal = b.weekly_goal as number; }
  if (b.plan !== undefined) {
    p.plan = b.plan === null ? null : cleanPlan(b.plan);
    if (b.plan !== null && !p.plan) return null;
  }
  if (b.done !== undefined) p.done = cleanSlugs(b.done);
  if (b.known !== undefined) p.known = cleanSlugs(b.known, 100);
  if (b.extra !== undefined) p.extra = cleanSlugs(b.extra, 12);
  if (b.notes_seen !== undefined) { if (!Number.isFinite(b.notes_seen)) return null; p.notes_seen = Math.floor(b.notes_seen as number); }
  if (b.recall !== undefined) p.recall = cleanRecall(b.recall);
  return Object.keys(p).length ? p : null;
}

export async function saveLearner(DB: D1Database, userId: string, p: LearnerPatch, now = Math.floor(Date.now() / 1000)): Promise<void> {
  await ensureTable(DB);
  const row = await DB.prepare("SELECT track, level, weekly_goal, state_json, synced_done FROM learner_state WHERE user_id = ?1")
    .bind(userId).first<Row>();
  const s = shape(row);
  if (p.track) { s.track = p.track; s.track_at = now; }
  if (p.level) s.level = p.level;
  if (p.weekly_goal) s.weekly_goal = p.weekly_goal;
  if (p.daily_min) s.daily_min = p.daily_min;
  if (p.plan !== undefined) s.plan = p.plan;
  if (p.known) s.known = p.known;
  if (p.extra) s.extra = p.extra;
  if (p.notes_seen) s.notes_seen = Math.max(s.notes_seen, p.notes_seen);
  if (p.recall) {
    // One answer at a time arrives, so merge; keep the most recently due 600.
    const all = Object.entries({ ...s.recall, ...p.recall }).sort((a, b) => b[1][1] - a[1][1]).slice(0, 600);
    s.recall = Object.fromEntries(all);
  }
  const done = p.done?.length ? cleanSlugs([...list(row?.synced_done), ...p.done]) : list(row?.synced_done);
  const { track, level, weekly_goal, ...rest } = s;
  await DB.prepare(
    `INSERT INTO learner_state (user_id, track, level, weekly_goal, state_json, synced_done, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT(user_id) DO UPDATE SET track = excluded.track, level = excluded.level,
       weekly_goal = excluded.weekly_goal, state_json = excluded.state_json,
       synced_done = excluded.synced_done, updated_at = excluded.updated_at`,
  ).bind(userId, track, level, weekly_goal, JSON.stringify(rest), JSON.stringify(done), now).run();
}
