// POST /api/price-alert  { surface, email? }  -> { ok, sent, already }
//
// The "email me if there is ever a discount" button. Signed-in: the account
// email is used and users.email_offers flips to 1 with an audit_log row (the
// consent the offers category needs). Signed-out: the body carries the email
// the visitor typed. One row per address in price_alerts; the confirmation
// email (with the four one-click intent links) is sent synchronously so the
// UI can truthfully say "sent". Repeat clicks never double-send: an existing
// open row returns already=true.

import type { Env, RequestData } from "../_middleware";
import { json, jsonError } from "../_lib/errors";
import { sendAlertConfirmation, type AlertEnv, type AlertRow } from "../_lib/pricealerts";
import { ensureIntentTable } from "./signal";
import { notifyAdminEvent } from "../_lib/notify";

const SURFACES = new Set(["pricing", "pricing-bar", "lesson-locked", "why-pro", "dashboard"]);
/* Which answer to "Still deciding?" produced this row. "price" is the original
   behaviour and stays the default, so older callers that send no reason keep
   working unchanged. "no_time" never reaches here: that answer goes straight to
   the price-lock checkout and writes no alert row. */
const REASONS = new Set(["price", "unsure"]);

function looksLikeEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 200;
}

export const onRequestPost: PagesFunction<Env & AlertEnv, string, RequestData> = async (context) => {
  let b: { surface?: unknown; email?: unknown; reason?: unknown; a?: unknown };
  try { b = await context.request.json(); } catch { return jsonError(400, "bad_body", "Invalid JSON"); }
  const u = context.data.user;
  const surface = typeof b.surface === "string" && SURFACES.has(b.surface) ? b.surface : "pricing";
  const reason = typeof b.reason === "string" && REASONS.has(b.reason) ? b.reason : "price";
  /* Anonymous readers were all collapsed into one null bucket here, which is
     why the admin panel reported 17 alerts as "5 people". */
  const anonId = typeof b.a === "string" && b.a.length <= 40 ? b.a : null;
  const typed = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const email = (u?.email || typed || "").toLowerCase();
  if (!looksLikeEmail(email)) return jsonError(400, "bad_email", "Please enter a valid email address.");

  const now = Math.floor(Date.now() / 1000);
  const country = context.request.headers.get("CF-IPCountry") || "";
  /* Double opt-in, anonymous submissions only (2026-12-23). Supabase has
     already proved a signed-in reader owns this address, through a magic link
     or an OAuth provider, so a second confirmation would protect nothing and
     delay the owner's notification on the warmest leads on the site. A
     signed-out reader typed a string into a box that accepts any string, on a
     domain that also carries magic links and receipts. */
  const confirmedAt = u ? now : null;
  const DB = context.env.DB;

  const existing = await DB.prepare("SELECT * FROM price_alerts WHERE email = ?1").bind(email).first<AlertRow>();
  let row: AlertRow;
  if (existing && !existing.unsubscribed_at && !existing.closed_sent_at && !existing.purchased_at) {
    // Already on the list and the flow is open: no second confirmation.
    if (u && !existing.user_id) {
      await DB.prepare("UPDATE price_alerts SET user_id = ?1 WHERE id = ?2").bind(u.id, existing.id).run();
    }
    return json({ ok: true, sent: false, already: true });
  }
  if (existing) {
    // A closed / expired / unsubscribed row asked again: reopen it fresh.
    /* confirmed_at is recomputed from THIS request rather than carried over.
       The reopen path fires on a row that was closed, unsubscribed or bought,
       and an anonymous caller can reach it with any address, so carrying an
       old confirmation forward would let a third party put an unsubscribed
       person back on the list without them ever clicking anything. Signed in
       it is stamped, because the address belongs to the session. */
    await DB.prepare(
      `UPDATE price_alerts SET user_id = COALESCE(?1, user_id), surface = ?2, country = ?3, created_at = ?4,
         reason = ?5, confirmed_at = ?6, reoffer_count = 0,
         intent = NULL, intent_at = NULL, offer_due_at = NULL, offer_sent_at = NULL, offer_code = NULL,
         offer_expires_at = NULL, reminder_sent_at = NULL, last30_sent_at = NULL, closed_sent_at = NULL,
         purchased_at = NULL, unsubscribed_at = NULL
       WHERE id = ?7`,
    ).bind(u?.id ?? null, surface, country, now, reason, confirmedAt, existing.id).run();
    /* reoffer_count resets, last_offer_at does not. Somebody who came back to
       the pricing page and pressed the button again has re-engaged on their
       own, which is a better signal than any automated re-offer, so they get
       a first offer with its full 7 day window and a fresh budget of two.
       last_offer_at survives because it records when a code was last minted
       for this address, which stays true whatever the counter says. */
    row = { ...existing, user_id: u?.id ?? existing.user_id, surface, country, created_at: now,
      reason, confirmed_at: confirmedAt, reoffer_count: 0,
      intent: null, intent_at: null, offer_due_at: null, offer_sent_at: null, offer_code: null, offer_expires_at: null,
      reminder_sent_at: null, last30_sent_at: null, closed_sent_at: null, purchased_at: null, unsubscribed_at: null };
  } else {
    const ins = await DB.prepare(
      "INSERT INTO price_alerts (user_id, email, surface, country, created_at, reason, confirmed_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    ).bind(u?.id ?? null, email, surface, country, now, reason, confirmedAt).run();
    const id = Number(ins.meta?.last_row_id ?? 0);
    /* reason belongs here as much as in the INSERT: this object, not the
       database row, is what sendAlertConfirmation reads to pick the template. */
    row = { id, user_id: u?.id ?? null, email, surface, country, created_at: now,
      reason, confirmed_at: confirmedAt, reoffer_count: 0, last_offer_at: null,
      intent: null, intent_at: null, offer_due_at: null, offer_sent_at: null, offer_code: null, offer_expires_at: null,
      reminder_sent_at: null, last30_sent_at: null, closed_sent_at: null, purchased_at: null, unsubscribed_at: null };
  }
  if (u) {
    row.display_name = u.display_name;
    await DB.batch([
      DB.prepare("UPDATE users SET email_offers = 1 WHERE id = ?1").bind(u.id),
      DB.prepare(
        "INSERT INTO audit_log (user_id, actor, action, ref, meta_json, at) VALUES (?1, 'user', 'email_offers_optin', ?2, ?3, ?4)",
      ).bind(u.id, `price-alert:${surface}`, JSON.stringify({ country, email }), now),
    ]);
  }
  // The intent signal feeds the admin hot-leads panel like every other beacon.
  try {
    await ensureIntentTable(DB);
    await DB.prepare(
      "INSERT INTO intent_signals (at, user_id, anon_id, signal, path, meta) VALUES (?1, ?2, ?3, 'price_alert', ?4, ?5)",
    ).bind(now, u?.id ?? null, anonId, surface, email).run();
  } catch { /* best effort */ }

  const sent = await sendAlertConfirmation(context.env, row);
  /* The owner hears about every raised hand, but only once the address is
     real. An unconfirmed anonymous row is a string somebody typed, and
     notifying on it would mean the notification stops meaning "a person wants
     this" the first time the box is used for anything else. The confirm
     handler in /api/email/intent sends it instead, the moment they click.
     Best effort, never blocks the response. */
  if (confirmedAt) {
    try {
      context.waitUntil(notifyAdminEvent(context.env, {
        subject: `Discount alert requested: ${email}`,
        headline: "Someone asked to be told about a discount",
        rows: [
          ["Email", email],
          ["Account", u ? `signed in (${u.display_name || u.id})` : "anonymous"],
          ["Surface", surface],
          ["Country", country || "unknown"],
          ["Confirmation", sent ? "sent" : "not sent (dev mode / allowlist)"],
          ["Next", "the code goes out 72 hours from now, unless they buy first"],
        ],
        replyTo: email,
      }));
    } catch { /* best effort */ }
  }
  /* pending tells the caller the row exists but is doing nothing yet, which is
     what the UI needs in order to say "check your inbox" rather than
     "you are on the list". */
  return json({ ok: true, sent, already: false, pending: !confirmedAt });
};
