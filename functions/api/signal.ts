// POST /api/signal - first-party purchase-intent beacons.
//
// Tiny fire-and-forget endpoint the pricing page and the lesson player call
// (fetch keepalive) when a visitor does something that signals buying intent:
// viewing pricing, starting checkout, hitting a paywall or sign-in wall,
// starting/finishing free lessons. Rows land in D1 `intent_signals` and feed
// the "Purchase intent" panel on /admin/analytics.html plus the hot-leads
// join. Anonymous visitors are tracked by a client-random anon id (localStorage,
// no cookie, no fingerprinting); signed-in requests also carry user_id so a
// lead's trail stitches together when they sign up.
//
// Always 204 (even for garbage) - the client never needs feedback, and probes
// learn nothing. Table is created on first use (same pattern as traffic_daily).

import type { Env, RequestData } from "../_middleware";
import { sweepAbandonedCheckouts } from "../_lib/cartrecovery";
import { notifyObjection } from "../_lib/notify";

const SIGNALS = new Set([
  "pricing_view", "pricing_toggle", "checkout_start", "checkout_closed",
  "purchase_client", "checkout_lead", "paywall_hit", "signin_wall_hit",
  "lesson_start", "lesson_complete", "cert_view", "track_view",
  // 2026-08-29: parity pricing + the price-alert flow
  "parity_view", "offer_view", "price_alert",
  /* 2026-09-21: pro_wall_hit was missing, and it is the one signal with an
     email waiting on it. lesson-mode.js has fired it from upgradeGateForMember
     since the player shipped, brain.ts queries for it to send the wall
     follow-up, flag:wall-email has been on, and intent_signals held zero rows
     of it because line 48 dropped every one. An allowlist that silently
     discards a signal the client is already sending is a trap; if another
     joins the client, add it here in the same commit. */
  "pro_wall_hit",
  /* 2026-09-29: which objection the reader picked on the pricing box. Worth its
     own signal because one of the three answers ("no time right now") goes
     straight to the price-lock checkout and never writes a price_alerts row, so
     without this the box's own conversion is unmeasurable. meta carries the
     answer. Read the note above before adding another: an allowlist that
     silently drops a signal the client already sends is how pro_wall_hit lost
     months of data. */
  "objection",
  /* 2026-10-19: the offer moved off the homepage bar and onto the pricing page,
     where it is asked for rather than broadcast. offer_shown fires when the page
     is allowed to name a discount, offer_click when someone asks for the code.
     Collected through this endpoint rather than counted server side on purpose:
     pricing_view is collected the same way, and a funnel assembled from two
     different collection methods cannot be compared. An ad blocker that eats
     one eats them all, which keeps the ratio honest even when the absolute
     number is low. */
  "offer_shown", "offer_click",
  /* 2026-11-13: the announcement strip (www/announce-bar.js). bar_view once per
     session per path when the strip is inserted, bar_click on the CTA; meta
     carries the campaign key.

     Added in the same commit as the client, which is the rule two comments
     above and the one this file keeps learning the hard way. The strip shipped
     on 2026-11-11 sending `announce_click`, which was never listed here, and
     it sent it through `window.rsSignal`, which does not exist. Two days of a
     sitewide bar produced no data at all. */
  "bar_view", "bar_click",
  /* 2026-11-13: the strip's offer arm. bar_code_open when the email field is
     revealed, bar_code_sent when a code actually went out. The pair is the
     funnel that matters: bar_view -> bar_code_open -> bar_code_sent, and then
     the redemption, which is counted in bar_offers rather than here because
     Paddle is the only thing that knows it happened. */
  "bar_code_open", "bar_code_sent",
  /* 2026-11-13: the v2 course pages (www/roadmap-fanout.js). track_view was
     already in this list and had never been sent by anything, so a course
     page visit has never been recorded first party; it now has a sender.
     track_lesson carries `track|state` for the three outcomes the page can
     give a reader: open, signin, locked.

     DELIBERATELY SEPARATE FROM pro_wall_hit. The course page runs the lesson
     in an iframe, so lesson-mode.js fires pro_wall_hit with the iframe's
     pathname, which is the lesson's URL. Those rows cannot tell a wall hit on
     a lesson page from one inside a course page, and the course page draws
     its own lock while hiding the lesson's. Two different things, two names. */
  "track_lesson",
  /* 2026-11-13: sent by lesson-locked.html since that page shipped, and
     dropped here every time, because it was never added. The third instance
     of this exact bug found today, after announce_click and track_view. */
  "lesson_window_closed",
  /* 2026-12-31: dashboard v2. One view per page load, and one name for every
     click with the target in meta ("continue", "upgrade:next", "tab:plan"),
     so adding a button never means adding a signal here. */
  "dash_view", "dash_click",
]);

let tableReady = false;
export async function ensureIntentTable(DB: D1Database) {
  if (tableReady) return;
  await DB.prepare(
    "CREATE TABLE IF NOT EXISTS intent_signals (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, " +
    "user_id TEXT, anon_id TEXT, signal TEXT NOT NULL, path TEXT, meta TEXT)"
  ).run();
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_intent_at ON intent_signals (at)"
  ).run();
  /* The contact centre filters by WHO and by WHICH SIGNAL, neither of which the
     `at` index serves. At a few thousand rows that costs nothing, but this table
     is the only one that grows with traffic (every pricing view, every wall hit),
     so without these two a 100x growth turns every admin query into a full scan.
     Composite on (user_id, at) so a per-user timeline is one range scan. */
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_intent_user_at ON intent_signals (user_id, at)"
  ).run();
  await DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_intent_signal_at ON intent_signals (signal, at)"
  ).run();
  tableReady = true;
}

export const onRequestPost: PagesFunction<Env, string, RequestData> = async (context) => {
  const done = new Response(null, { status: 204 });
  try {
    const raw = await context.request.text();
    if (!raw || raw.length > 2048) return done;
    let b: { s?: unknown; p?: unknown; m?: unknown; a?: unknown } = {};
    try { b = JSON.parse(raw); } catch (_) { return done; }
    const s = typeof b.s === "string" ? b.s : "";
    if (!SIGNALS.has(s)) return done;
    const clean = (v: unknown, cap: number) =>
      typeof v === "string" ? v.slice(0, cap) : null;
    const anon = clean(b.a, 40);
    const path = clean(b.p, 200);
    const meta = clean(b.m, 200);
    await ensureIntentTable(context.env.DB);
    await context.env.DB.prepare(
      "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?,?,?,?,?,?)"
    ).bind(
      Math.floor(Date.now() / 1000),
      context.data.user?.id ?? null,
      anon,
      s,
      path,
      meta,
    ).run();
    /* Mail the owner the moment somebody says what is in the way. After the
       insert, so the row is recorded even if the mail fails, and inside
       waitUntil so the 204 is never held up by ZeptoMail. */
    if (s === "objection") {
      const email = context.data.user?.email ?? null;
      context.waitUntil(notifyObjection(context.env, { answer: meta || "", path, email, anonId: anon }));
    }
  } catch (_) { /* never fail the caller */ }
  // opportunistic cart-recovery sweep (KV-throttled to one run / 30 min)
  try { context.waitUntil(sweepAbandonedCheckouts(context.env)); } catch (_) {}
  return done;
};
