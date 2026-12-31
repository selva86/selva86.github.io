// The practice hub's bank: what a round pays, and how much XP a learner holds
// in each track.
//
// Rounds are played and graded in the browser, like every quiz in a lesson.
// So the browser says how it went and THIS FILE says what that is worth: a
// price per game, a ceiling per day, and a floor on how fast rounds can
// arrive. A forged result is worth at most what an honest hour would be.

import tracksJson from "../_data/tracks.json";
import hubTracksJson from "../_data/hub-tracks.json";
import { touchStreak } from "./db";

/** XP for each right answer, and the most answers one round may claim. */
export const GAMES: Record<string, { xp: number; max: number }> = {
  draw: { xp: 15, max: 1 }, order: { xp: 10, max: 1 }, match: { xp: 10, max: 1 }, shift: { xp: 15, max: 1 },
  odd: { xp: 10, max: 1 }, steady: { xp: 10, max: 1 }, band: { xp: 10, max: 1 }, speed: { xp: 2, max: 15 },
  talk: { xp: 10, max: 1 }, memory: { xp: 5, max: 1 },
};
export const PLAY_TRACKS = ["foundations", "analyst", "ds", "researcher", "ts", "product-ds"] as const;
export const PLAY_CAP_XP = 300;         // a day, from practice alone: about 45 minutes of it
const MIN_GAP_S = 3;

const HUB_LABEL: Record<string, string> = {
  "Time Series": "ts", "Data Analyst": "analyst", "Data Wrangling": "analyst", "Visualization": "analyst",
  "Data Scientist": "ds", "Machine Learning": "ds", "Statistics": "researcher", "Researcher": "researcher",
  "Learn R": "foundations", "New to R": "foundations",
};
const trackOfHub = new Map<string, string>();
for (const [hub, label] of Object.entries(hubTracksJson as Record<string, string>)) {
  if (HUB_LABEL[label]) trackOfHub.set(hub, HUB_LABEL[label]);
}
// Lessons last, so a lesson's own track always wins over a hub label.
for (const t of (tracksJson as unknown as { tracks: Array<{ roadmap_track?: string; hubs: Array<{ slug: string }> }> }).tracks) {
  if (t.roadmap_track) for (const h of t.hubs) trackOfHub.set(h.slug, t.roadmap_track);
}

let tableReady = false;
async function ensureTable(DB: D1Database): Promise<void> {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS learner_plays (user_id TEXT NOT NULL, track TEXT NOT NULL, game TEXT NOT NULL, " +
    "rounds INTEGER NOT NULL DEFAULT 0, right_n INTEGER NOT NULL DEFAULT 0, asked INTEGER NOT NULL DEFAULT 0, " +
    "best INTEGER NOT NULL DEFAULT 0, last_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, track, game))",
  ).run();
  tableReady = true;
}

export const dayStart = (now: number) => now - (now % 86400);

export interface PlayState {
  track_xp: Record<string, number>;
  solved: Record<string, number>;        // exercises solved, by practice hub
  games: Array<{ track: string; game: string; rounds: number; right: number; asked: number; best: number }>;
}

export async function buildPlay(DB: D1Database, userId: string): Promise<PlayState> {
  await ensureTable(DB);
  const [hubs, ledger, games] = await Promise.all([
    DB.prepare("SELECT hub_slug AS h, SUM(xp_awarded) AS n, COUNT(DISTINCT exercise_id) AS k FROM exercise_attempts WHERE user_id = ?1 AND passed = 1 GROUP BY hub_slug")
      .bind(userId).all<{ h: string; n: number; k: number }>(),
    // These carry the track at the front of ref: "ts:draw", "ts:<week>:lessons".
    DB.prepare(
      `SELECT substr(ref, 1, instr(ref, ':') - 1) AS t, SUM(xp) AS n FROM xp_ledger
        WHERE user_id = ?1 AND action IN ('play', 'quest.done', 'goal') GROUP BY t`,
    ).bind(userId).all<{ t: string; n: number }>(),
    DB.prepare("SELECT track, game, rounds, right_n, asked, best FROM learner_plays WHERE user_id = ?1")
      .bind(userId).all<{ track: string; game: string; rounds: number; right_n: number; asked: number; best: number }>(),
  ]);
  const track_xp: Record<string, number> = {}, solved: Record<string, number> = {};
  const add = (t: string | undefined, n: number) => { if (t && (PLAY_TRACKS as readonly string[]).includes(t)) track_xp[t] = (track_xp[t] || 0) + Number(n || 0); };
  for (const r of hubs.results ?? []) {
    add(trackOfHub.get(r.h), r.n);
    if (r.h in (hubTracksJson as Record<string, string>)) solved[r.h] = Number(r.k);
  }
  for (const r of ledger.results ?? []) add(r.t, r.n);
  return {
    track_xp, solved,
    games: (games.results ?? []).map((g) => ({ track: g.track, game: g.game, rounds: g.rounds, right: g.right_n, asked: g.asked, best: g.best })),
  };
}

export interface Round { track: string; game: string; right: number; asked: number; best: number }

/** null when it is not a round this hub can produce. */
export function parseRound(b: Record<string, unknown>): Round | null {
  const g = typeof b.game === "string" ? GAMES[b.game] : undefined;
  if (!g || !(PLAY_TRACKS as readonly unknown[]).includes(b.track)) return null;
  const int = (v: unknown, hi: number) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.round(v as number))) : 0);
  const asked = Math.max(1, int(b.asked, 60)), right = Math.min(int(b.right, g.max), asked);
  return { track: b.track as string, game: b.game as string, right, asked, best: int(b.best, 9999) };
}

export async function recordRound(
  DB: D1Database, userId: string, r: Round, now = Math.floor(Date.now() / 1000),
): Promise<{ xp: number; capped: boolean }> {
  await ensureTable(DB);
  const [last, earned] = await Promise.all([
    DB.prepare("SELECT MAX(last_at) AS t FROM learner_plays WHERE user_id = ?1").bind(userId).first<{ t: number | null }>(),
    DB.prepare("SELECT COALESCE(SUM(xp), 0) AS n FROM xp_ledger WHERE user_id = ?1 AND action = 'play' AND at >= ?2").bind(userId, dayStart(now)).first<{ n: number }>(),
  ]);
  const tooFast = now - Number(last?.t ?? 0) < MIN_GAP_S;
  await DB.prepare(
    `INSERT INTO learner_plays (user_id, track, game, rounds, right_n, asked, best, last_at) VALUES (?1, ?2, ?3, 1, ?4, ?5, ?6, ?7)
     ON CONFLICT(user_id, track, game) DO UPDATE SET rounds = rounds + 1, right_n = right_n + excluded.right_n,
       asked = asked + excluded.asked, best = MAX(best, excluded.best), last_at = excluded.last_at`,
  ).bind(userId, r.track, r.game, r.right, r.asked, r.best, now).run();
  const room = Math.max(0, PLAY_CAP_XP - Number(earned?.n ?? 0)), want = r.right * GAMES[r.game].xp;
  const xp = tooFast ? 0 : Math.min(room, want);
  if (xp > 0) {
    await DB.prepare("INSERT INTO xp_ledger (user_id, action, ref, xp, at) VALUES (?1, 'play', ?2, ?3, ?4)").bind(userId, `${r.track}:${r.game}`, xp, now).run();
    await DB.prepare("UPDATE users SET total_xp = total_xp + ?2 WHERE id = ?1").bind(userId, xp).run();
    await touchStreak(DB, userId, now);
  }
  return { xp, capped: want > 0 && room < want };
}

/** Rounds played before there was an account. Taken once, on an empty record,
 *  so it cannot be used to skip the pace limit later. */
export async function claimRounds(DB: D1Database, userId: string, list: Round[], now = Math.floor(Date.now() / 1000)): Promise<number> {
  await ensureTable(DB);
  if (await DB.prepare("SELECT 1 AS x FROM learner_plays WHERE user_id = ?1 LIMIT 1").bind(userId).first()) return 0;
  let xp = 0;
  const rounds = list.slice(0, 10);
  for (let i = 0; i < rounds.length; i++) xp += (await recordRound(DB, userId, rounds[i], now - (rounds.length - 1 - i) * MIN_GAP_S)).xp;
  return xp;
}
