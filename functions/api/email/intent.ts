// GET /api/email/intent?a=<alert id>&t=<hmac>&w=<confirm|renew|today|week|month|someday>
//
// Three jobs, all reached from a price-alert email and all signed with the
// same pa:<id> HMAC. 302s to /email-thanks.html.
//
//   confirm  the anonymous half of the double opt-in, added 2026-12-23. Until
//            this is clicked the row is inert: the sweep's WHERE clause skips
//            it, so no offer, no Paddle code, and the owner has not been told
//            it exists. Clicking stamps confirmed_at, starts the 72 hour
//            clock from the click rather than from the submission, and sends
//            the owner the notification that used to fire on submit.
//   renew    "tell me next time" in the close, 60 days out.
//   today | week | month | someday
//            dead as of 2026-12-23: the question that produced them is gone
//            from the confirmation email, and offerDueAt no longer branches on
//            them. Still ACCEPTED, because emails carrying those four links
//            are sitting in inboxes right now and a click should land on a
//            thank-you rather than on "invalid". They now resolve to the same
//            72 hours as everyone else.

import type { Env, RequestData } from "../../_middleware";
import { sweepPriceAlerts, verifyAlertSig, offerDueAt, type AlertEnv } from "../../_lib/pricealerts";
import { notifyAdminEvent } from "../../_lib/notify";

const WHEN = new Set(["confirm", "renew", "today", "week", "month", "someday"]);

export const onRequestGet: PagesFunction<Env & AlertEnv, string, RequestData> = async (context) => {
  const p = new URL(context.request.url).searchParams;
  const id = parseInt(p.get("a") || "", 10);
  const t = p.get("t") || "", w = p.get("w") || "";
  let ok = false;
  try {
    if (Number.isFinite(id) && WHEN.has(w) && (await verifyAlertSig(context.env, id, t))) {
      const now = Math.floor(Date.now() / 1000);
      const DB = context.env.DB;
      const row = await DB.prepare("SELECT user_id, email, surface, country, offer_sent_at, closed_sent_at, confirmed_at FROM price_alerts WHERE id = ?1").bind(id)
        .first<{ user_id: string | null; email: string; surface: string | null; country: string | null; offer_sent_at: number | null; closed_sent_at: number | null; confirmed_at: number | null }>();
      if (row) {
        if (w === "confirm") {
          /* Idempotent on purpose. Mail clients prefetch links, people click
             twice, and a second click must not restart the clock or send the
             owner a second notification about one person. */
          if (!row.confirmed_at) {
            await DB.prepare(
              "UPDATE price_alerts SET confirmed_at = ?1, offer_due_at = ?2 WHERE id = ?3 AND confirmed_at IS NULL",
            ).bind(now, offerDueAt(null, now), id).run();
            try {
              context.waitUntil(notifyAdminEvent(context.env, {
                subject: `Discount alert confirmed: ${row.email}`,
                headline: "Someone confirmed they want to hear about a discount",
                rows: [
                  ["Email", row.email],
                  ["Account", row.user_id ? "signed in" : "anonymous, confirmed by email"],
                  ["Surface", row.surface || "pricing"],
                  ["Country", row.country || "unknown"],
                  ["Next", "the code goes out 72 hours from now, unless they buy first"],
                ],
                replyTo: row.email,
              }));
            } catch { /* best effort */ }
          }
        } else if (w === "renew") {
          // Back on the list for the next occasion: a clean row, due in 60 days.
          await DB.prepare(
            `UPDATE price_alerts SET intent = 'renew', intent_at = ?1, offer_due_at = ?2, created_at = ?1,
               offer_sent_at = NULL, offer_code = NULL, offer_expires_at = NULL, reminder_sent_at = NULL,
               last30_sent_at = NULL, closed_sent_at = NULL, unsubscribed_at = NULL
             WHERE id = ?3`,
          ).bind(now, offerDueAt("renew", now), id).run();
        } else if (!row.offer_sent_at) {
          await DB.prepare(
            "UPDATE price_alerts SET intent = ?1, intent_at = ?2, offer_due_at = ?3 WHERE id = ?4",
          ).bind(w, now, offerDueAt(w, now), id).run();
          /* "Today" means today. Every other answer is due hours or weeks out
             and the hourly sweep is the right pace for them, but this one is
             the warmest signal the funnel produces and it was being left to sit
             for whatever was left of the hour. Sent after the response, so the
             redirect is not held up, and through the same sweep so there is
             only ever one implementation of it. */
          if (w === "today") {
            context.waitUntil(
              sweepPriceAlerts(context.env, { onlyId: id }).catch(() => {}),
            );
          }
        }
        await DB.prepare(
          "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?5, 'intent', ?3, ?4)",
        ).bind(row.user_id || `pa:${id}`, row.email, now, w, w === "confirm" ? "alert-verify" : "alert-confirm").run();
        ok = true;
        /* confirm has already sent its own notification above, and it is a
           different event: "this address is real and wants this", not "this
           reader answered a question". Sending both would mean two emails
           about one click. */
        if (w !== "confirm") {
          const WHEN_TEXT: Record<string, string> = {
            renew: "tell me next time: back on the list, next occasion in 60 days",
            today: "today (a link from before 2026-12-23; the code now goes out in 72 hours like everyone else)",
            week: "this week (a link from before 2026-12-23; 72 hours)",
            month: "a month or two (a link from before 2026-12-23; 72 hours)",
            someday: "someday (a link from before 2026-12-23; 72 hours)",
          };
          try {
            context.waitUntil(notifyAdminEvent(context.env, {
              subject: `Discount intent: ${w} (${row.email})`,
              headline: "A discount-alert reader clicked a timing link",
              rows: [["Email", row.email], ["Answer", WHEN_TEXT[w] || w], ["Offer already sent", row.offer_sent_at ? "yes (answer ignored)" : "no"]],
              replyTo: row.email,
            }));
          } catch { /* best effort */ }
        }
      }
    }
  } catch { /* never block the page */ }
  return new Response(null, {
    status: 302,
    headers: { Location: `/email-thanks.html?t=${ok ? "intent" : "invalid"}&w=${encodeURIComponent(w)}`, "Cache-Control": "private, no-store" },
  });
};
