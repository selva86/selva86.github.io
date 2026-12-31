// GET /api/me/dash - everything the dashboard needs, in one answer.
//
// WHY THIS EXISTS. The dashboard used to make nine requests that landed at
// nine different moments, and each arrival re-ran a render function that
// replaced a whole container with innerHTML. renderFlight() could run six
// times in one page load, renderAct() four, renderBadges() and
// renderMilestones() three. Nothing reserved height (the only skeleton rule
// was `.dh-skel{opacity:.55}`, which dims text and reserves no space), so
// every one of those passes moved everything below it down the page. That is
// the redrawing a reader sees.
//
// Batching is the half of the fix that lives on the server. The other half is
// in www/dashboard.js: wait for the whole payload, then render each section
// exactly once. Neither half works alone, so do not "optimise" this endpoint
// back into pieces that arrive separately.
//
// Each section below is built by the SAME function the standalone endpoint
// uses, imported rather than copied, so /api/me/stats and the stats block of
// this payload can never disagree. A failure in any one section degrades that
// section to null and leaves the rest of the dashboard standing: a dashboard
// that is missing its badge shelf is worth far more than a dashboard that is
// missing entirely.

import type { Env, RequestData } from "../../_middleware";
import { json, err401 } from "../../_lib/errors";
import { listCertificates, listReadingProgress } from "../../_lib/db";
import { computeDailySet, DAILY_BONUS_XP } from "../../_lib/daily";
import { buildStats } from "./stats";
import { buildTracks } from "./tracks";
import { buildShelf } from "./shelf";
import { buildHubs } from "./hubs";

const SAVED_LIMIT = 5;

/* Settle a section without letting it take the page down with it. Promise.all
   rejects on the first failure; this keeps every other section's result. */
function soft<T>(p: Promise<T>): Promise<T | null> {
  return p.then((v) => v, () => null);
}

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  const u = context.data.user;
  if (!u) return err401();

  const DB = context.env.DB;
  const origin = new URL(context.request.url).origin;

  const [stats, tracks, certRows, reading, savedRes, daily, shelf, hubs, optinRow] =
    await Promise.all([
      soft(buildStats(DB, u.id)),
      soft(buildTracks(context.env, u, origin)),
      soft(listCertificates(DB, u.id)),
      soft(listReadingProgress(DB, u.id, { kind: "in_progress", limit: 1, offset: 0 })),
      soft(
        DB.prepare(
          `SELECT post_slug, saved_at FROM saved_posts
            WHERE user_id = ? ORDER BY saved_at DESC LIMIT ?`,
        ).bind(u.id, SAVED_LIMIT).all<{ post_slug: string; saved_at: number }>(),
      ),
      soft(dailyBlock(context.env, u.id)),
      soft(buildShelf(context.env, u.id, u, true)),
      soft(buildHubs(DB, u.id)),
      soft(
        DB.prepare(
          `SELECT email_optin_decided_at, email_nurture, email_offers
             FROM users WHERE id = ?1`,
        ).bind(u.id).first<{
          email_optin_decided_at: number | null;
          email_nurture: number;
          email_offers: number;
        }>(),
      ),
    ]);

  /* The saved count is a separate cheap aggregate rather than a window
     function, because the rail prints "34 saved posts" and the list above it
     shows five. Reporting 5 there would be wrong, and reading every row to
     count them would be wasteful for a reader with hundreds. */
  const savedTotal = await soft(
    DB.prepare("SELECT COUNT(*) AS n FROM saved_posts WHERE user_id = ?")
      .bind(u.id).first<{ n: number }>(),
  );

  return json({
    stats,
    tracks,
    certs: certRows
      ? {
          items: certRows.map((c) => ({
            public_id: c.public_id,
            track: c.track,
            track_name: c.track_name,
            recipient_name: c.recipient_name,
            skills: c.skills_json ? JSON.parse(c.skills_json) : [],
            issued_at: c.issued_at,
            score: c.score,
            status: c.status,
            verify_url: c.public_id ? `${origin}/cert/${c.public_id}` : null,
          })),
        }
      : null,
    reading: reading ? { items: reading.items, has_more: reading.has_more } : null,
    saved: savedRes
      ? {
          items: (savedRes.results || []).map((r) => ({ slug: r.post_slug, saved_at: r.saved_at })),
          total: Number(savedTotal?.n ?? 0),
        }
      : null,
    daily,
    shelf,
    hubs: hubs ? { hubs } : null,
    optin: optinRow
      ? {
          decided: !!optinRow.email_optin_decided_at,
          nurture: !!optinRow.email_nurture,
          offers: !!optinRow.email_offers,
        }
      : null,
  });
};

/* The daily set plus whether today's completion bonus has already been paid.
   Same two reads /api/me/daily does, in the same order. */
async function dailyBlock(env: Env, userId: string) {
  const set = await computeDailySet(env.DB, userId);
  const bonusRow = await env.DB.prepare(
    "SELECT 1 AS x FROM xp_ledger WHERE user_id = ?1 AND action = 'daily.bonus' AND ref = ?2 LIMIT 1",
  ).bind(userId, set.date).first<{ x: number }>().catch(() => null);
  return { ...set, bonus_awarded: !!bonusRow, bonus_xp: DAILY_BONUS_XP };
}
