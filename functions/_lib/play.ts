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

/** A right answer is worth its level: 1 easy, 2 medium, 3 hard, 4 expert. That
 *  comes to about 4 XP a minute, which is what a lesson pays. The quick-fire
 *  games pay one XP per handful of right answers, and the most answers one
 *  round of them may claim is `max`. www/play-games.js shows the same prices. */
const LEVELLED = [
  "parts", "odd", "steady", "match", "shift", "draw", "gap", "judge", "band", "shop", "tune", "alpha",
  "boxcox", "name", "residuals", "lag", "leak", "order", "finish", "talk",
];
const FLAT: Record<string, { per: number; pays: number; max: number }> = {
  speed: { per: 4, pays: 1, max: 24 }, updown: { per: 3, pays: 1, max: 10 }, memory: { per: 1, pays: 2, max: 1 },
};
export const roundXp = (r: Round): number => {
  const f = FLAT[r.game];
  return f ? Math.floor(r.right / f.per) * f.pays : r.right * r.level;
};
/** Passing a level's checkpoint (two stars or better) pays once. */
const CHECKPOINT_XP: Record<string, number> = { "l1-check": 10, "l2-check": 15, "l3-check": 20, "l4-check": 25, "l5-check": 30 };
export const PLAY_TRACKS = ["foundations", "analyst", "ds", "researcher", "ts", "product-ds"] as const;
export const PLAY_CAP_XP = 60;          // a day, from rounds: about one lesson's worth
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
  parts: Record<string, Record<string, number>>;      // the same by section: "<hub>-ex-<section>-<n>"
  games: Array<{ track: string; game: string; rounds: number; right: number; asked: number; best: number }>;
  sets: Record<string, Record<string, number>>;       // the most stars on each set, by track
}

export async function buildPlay(DB: D1Database, userId: string): Promise<PlayState> {
  await ensureTable(DB);
  const [hubs, ledger, games] = await Promise.all([
    DB.prepare(`SELECT hub_slug AS h, CAST(substr(exercise_id, instr(exercise_id, '-ex-') + 4) AS INTEGER) AS s,
              SUM(xp_awarded) AS n, COUNT(DISTINCT exercise_id) AS k
         FROM exercise_attempts WHERE user_id = ?1 AND passed = 1 GROUP BY h, s`)
      .bind(userId).all<{ h: string; s: number; n: number; k: number }>(),
    // These carry the track at the front of ref: "ts:draw", "ts:<week>:lessons".
    DB.prepare(
      `SELECT substr(ref, 1, instr(ref, ':') - 1) AS t, SUM(xp) AS n FROM xp_ledger
        WHERE user_id = ?1 AND action IN ('play', 'play.check', 'quest.done', 'goal') GROUP BY t`,
    ).bind(userId).all<{ t: string; n: number }>(),
    DB.prepare("SELECT track, game, rounds, right_n, asked, best FROM learner_plays WHERE user_id = ?1")
      .bind(userId).all<{ track: string; game: string; rounds: number; right_n: number; asked: number; best: number }>(),
  ]);
  const track_xp: Record<string, number> = {}, solved: Record<string, number> = {};
  const parts: PlayState["parts"] = {}, sets: PlayState["sets"] = {}, rows = games.results ?? [];
  const add = (t: string | undefined, n: number) => { if (t && (PLAY_TRACKS as readonly string[]).includes(t)) track_xp[t] = (track_xp[t] || 0) + Number(n || 0); };
  for (const r of hubs.results ?? []) {
    add(trackOfHub.get(r.h), r.n);
    if (!(r.h in (hubTracksJson as Record<string, string>))) continue;
    solved[r.h] = (solved[r.h] || 0) + Number(r.k);
    (parts[r.h] = parts[r.h] || {})[r.s] = Number(r.k);
  }
  for (const r of ledger.results ?? []) add(r.t, r.n);
  for (const g of rows) if (g.game.startsWith("set:")) (sets[g.track] = sets[g.track] || {})[g.game.slice(4)] = g.best;
  return {
    track_xp, solved, parts, sets,
    games: rows.filter((g) => !g.game.startsWith("set:")).map((g) => ({ track: g.track, game: g.game, rounds: g.rounds, right: g.right_n, asked: g.asked, best: g.best })),
  };
}

export interface Round { track: string; game: string; level: number; right: number; asked: number; best: number }

/** null when it is not a round this hub can produce. */
export function parseRound(b: Record<string, unknown>): Round | null {
  const game = typeof b.game === "string" ? b.game : "", flat = Object.hasOwn(FLAT, game) ? FLAT[game] : undefined;
  if ((!flat && !LEVELLED.includes(game)) || !(PLAY_TRACKS as readonly unknown[]).includes(b.track)) return null;
  const int = (v: unknown, hi: number) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.round(v as number))) : 0);
  const asked = Math.max(1, int(b.asked, 60)), right = Math.min(int(b.right, flat ? flat.max : 1), asked);
  return { track: b.track as string, game, level: Math.max(1, int(b.level, 4)), right, asked, best: int(b.best, 9999) };
}

export async function recordRound(
  DB: D1Database, userId: string, r: Round, now = Math.floor(Date.now() / 1000),
): Promise<{ xp: number; capped: boolean }> {
  await ensureTable(DB);
  const [last, earned] = await Promise.all([
    DB.prepare("SELECT MAX(last_at) AS t FROM learner_plays WHERE user_id = ?1 AND game NOT LIKE 'set:%'").bind(userId).first<{ t: number | null }>(),
    DB.prepare("SELECT COALESCE(SUM(xp), 0) AS n FROM xp_ledger WHERE user_id = ?1 AND action = 'play' AND at >= ?2").bind(userId, dayStart(now)).first<{ n: number }>(),
  ]);
  const tooFast = now - Number(last?.t ?? 0) < MIN_GAP_S;
  await DB.prepare(
    `INSERT INTO learner_plays (user_id, track, game, rounds, right_n, asked, best, last_at) VALUES (?1, ?2, ?3, 1, ?4, ?5, ?6, ?7)
     ON CONFLICT(user_id, track, game) DO UPDATE SET rounds = rounds + 1, right_n = right_n + excluded.right_n,
       asked = asked + excluded.asked, best = MAX(best, excluded.best), last_at = excluded.last_at`,
  ).bind(userId, r.track, r.game, r.right, r.asked, r.best, now).run();
  const room = Math.max(0, PLAY_CAP_XP - Number(earned?.n ?? 0)), want = roundXp(r);
  const xp = tooFast ? 0 : Math.min(room, want);
  if (xp > 0) {
    await DB.prepare("INSERT INTO xp_ledger (user_id, action, ref, xp, at) VALUES (?1, 'play', ?2, ?3, ?4)").bind(userId, `${r.track}:${r.game}`, xp, now).run();
    await DB.prepare("UPDATE users SET total_xp = total_xp + ?2 WHERE id = ?1").bind(userId, xp).run();
    await touchStreak(DB, userId, now);
  }
  return { xp, capped: want > 0 && room < want };
}

export interface SetDone { track: string; set: string; stars: number }

export function parseSet(b: Record<string, unknown>): SetDone | null {
  if (typeof b.set !== "string" || !/^[a-z][a-z0-9-]{1,30}$/.test(b.set) || !(PLAY_TRACKS as readonly unknown[]).includes(b.track)) return null;
  const stars = Number(b.stars);
  return stars === 1 || stars === 2 || stars === 3 ? { track: b.track as string, set: b.set, stars } : null;
}

/** A finished set keeps its most stars, as a learner_plays row called
 *  "set:<id>". It pays nothing itself, except a checkpoint the first time. */
export async function recordSet(DB: D1Database, userId: string, d: SetDone, now = Math.floor(Date.now() / 1000)): Promise<number> {
  await ensureTable(DB);
  await DB.prepare(
    `INSERT INTO learner_plays (user_id, track, game, rounds, right_n, asked, best, last_at) VALUES (?1, ?2, ?3, 1, 0, 0, ?4, ?5)
     ON CONFLICT(user_id, track, game) DO UPDATE SET rounds = rounds + 1, best = MAX(best, excluded.best), last_at = excluded.last_at`,
  ).bind(userId, d.track, `set:${d.set}`, d.stars, now).run();
  const xp = Object.hasOwn(CHECKPOINT_XP, d.set) && d.stars >= 2 ? CHECKPOINT_XP[d.set] : 0, ref = `${d.track}:${d.set}`;
  if (!xp) return 0;
  const paid = await DB.prepare(
    `INSERT INTO xp_ledger (user_id, action, ref, xp, at) SELECT ?1, 'play.check', ?2, ?3, ?4
      WHERE NOT EXISTS (SELECT 1 FROM xp_ledger WHERE user_id = ?1 AND action = 'play.check' AND ref = ?2)`,
  ).bind(userId, ref, xp, now).run();
  if (!paid.meta.changes) return 0;
  await DB.prepare("UPDATE users SET total_xp = total_xp + ?2 WHERE id = ?1").bind(userId, xp).run();
  return xp;
}

/** Rounds and sets played before there was an account. Taken once, on an empty
 *  record, so it cannot be used to skip the pace limit later. */
export async function claimRounds(DB: D1Database, userId: string, list: Round[], sets: SetDone[] = [], now = Math.floor(Date.now() / 1000)): Promise<number> {
  await ensureTable(DB);
  if (await DB.prepare("SELECT 1 AS x FROM learner_plays WHERE user_id = ?1 LIMIT 1").bind(userId).first()) return 0;
  let xp = 0;
  const rounds = list.slice(0, 10);
  for (let i = 0; i < rounds.length; i++) xp += (await recordRound(DB, userId, rounds[i], now - (rounds.length - 1 - i) * MIN_GAP_S)).xp;
  for (const d of sets.slice(0, 40)) xp += await recordSet(DB, userId, d, now);
  return xp;
}
