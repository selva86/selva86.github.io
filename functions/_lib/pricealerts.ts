// The "email me if there is ever a discount" flow (owner-approved 2026-08-29).
//
// A visitor clicks the quiet button on pricing / lesson-locked / Why-Pro.
// That click is the purest purchase-intent signal there is ("I want this,
// price is the blocker") and doubles as explicit offers consent
// (users.email_offers = 1, audit_log row). One row per address in
// price_alerts is the whole state machine:
//
//   click  -> confirmation email (sent synchronously by /api/price-alert) with
//             four one-click intent links: today / week / month / someday
//   intent -> offer_due_at   today: next hourly run   week: +24h
//                            month: +21d   someday: +45d   (no answer: +72h)
//   due    -> a personal single-use 23% Paddle code, annual plans only, 7-day
//             expiry snapped to hh:30 so the hourly cron lands exactly 30 min
//             before it; the offer email links pricing.html?code=... which
//             applies the code at checkout
//   T-24h  -> one reminder, only if still unbought
//   T-30m  -> the "last 30 minutes" note, only to people who OPENED the offer
//             or the reminder and still have not bought (silent readers never
//             get it)
//   expiry -> the close: no more emails unless they click "tell me next time"
//             (renew = eligible again after 60 days)
//   every step stops the moment a purchase is detected (local Pro state, or
//   the Paddle customer's transactions).
//
// Sends go through the personal-note renderer (Akshay voice); copy lives in
// _data/lifecycle-emails.json under alert-* and is dashboard-editable via
// KV emailcopy:<template>. flag:price-alerts gates the sweep; flag:email-live
// off = allowlist-only, same as the brain.

import type { Env } from "../_middleware";
import { sendMail, emailLive } from "./email";
import { renderEmail, senderFor, type TemplateData } from "./email-templates";
import { createPaddleDiscount, hasPurchased } from "./cartrecovery";
import { readOfferConfig } from "./offer";

const SITE = "https://r-statistics.co";
const SWEEP_INTERVAL = 30 * 60;
const MAX_SENDS_PER_SWEEP = 40;
const DEFAULT_ALLOWLIST = "selva@r-statistics.co,selva86@gmail.com";
/* The percentage moved to KV offer:config on 2026-10-19 so that this flow, the
   pricing page and the Pro wall cannot quote different numbers to the same
   person. OFFER_DAYS stays as the default code life; offerExpiry still snaps to
   hh:30 whatever it is, which is what lets the "last 30 minutes" note ride the
   hourly cron with no scheduler of its own. */
const OFFER_DAYS = 7;
/* The biweekly re-offer, owner-approved 2026-12-23, behind its OWN flag so
   merging this does not start it.

   The request was a fortnightly 23% code to everyone who ever asked. That is
   not a discount, it is the price: a list learns within two cycles that
   waiting two weeks is cheaper than buying, and fortnightly urgency stops
   reading as urgency. These three numbers are what make it a re-offer instead.
   A second code converts far worse than a first (8 of the 31 first codes sold,
   which is 26%), and a third is close to noise, so the cap is where the
   economics stop rather than where patience does. */
const REOFFER_INTERVAL = 14 * 86400;   // how often the sweep looks, not how often a person hears
const REOFFER_COOLDOWN = 90 * 86400;   // since THEIR last code, not since the last run
const REOFFER_MAX = 2;                 // per person, ever
const REOFFER_HOURS = 24;              // a last call is only a last call if it is rare

export type AlertEnv = Env & {
  EMAIL_UNSUB_SECRET?: string;
  EMAIL_TEST_ALLOWLIST?: string;
  PADDLE_PRICE_SINGLE_YEAR?: string;
  PADDLE_PRICE_AA_YEAR?: string;
  ZOHO_ZEPTOMAIL_TOKEN: string;
  ZOHO_ZEPTOMAIL_SENDER: string;
};

export interface AlertRow {
  id: number; user_id: string | null; email: string; surface: string | null; country: string | null;
  created_at: number; reason: string | null;
  intent: string | null; intent_at: number | null; offer_due_at: number | null;
  offer_sent_at: number | null; offer_code: string | null; offer_expires_at: number | null;
  reminder_sent_at: number | null; last30_sent_at: number | null; closed_sent_at: number | null;
  purchased_at: number | null; unsubscribed_at: number | null;
  confirmed_at: number | null;
  reoffer_count: number | null; last_offer_at: number | null;
  display_name?: string | null; pro_until?: number | null;
}

async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Every signed link for an alert row signs "pa:<id>", account or not, so the
// endpoints never need to know whether a user exists.
export function alertSubject(id: number): string { return `pa:${id}`; }
export async function alertSig(env: { EMAIL_UNSUB_SECRET?: string }, id: number): Promise<string | null> {
  if (!env.EMAIL_UNSUB_SECRET) return null;
  return hmacHex(env.EMAIL_UNSUB_SECRET, alertSubject(id));
}
export async function verifyAlertSig(env: { EMAIL_UNSUB_SECRET?: string }, id: number, t: string): Promise<boolean> {
  const want = await alertSig(env, id);
  return !!want && want === (t || "").toLowerCase();
}

/* One fixed delay, because the question that used to set it is gone from the
   confirmation email (2026-12-23, owner decision).

   It was dropped on its own numbers. Of 38 rows: the 23 people who ignored the
   question and fell through to this 72 hour default bought 7 times, the 7 who
   answered "this week" bought once, and the 3 who answered "today, honestly"
   bought none. The answer predicted nothing and cost up to 45 days of delay,
   which is 45 days in which a single-use code does not exist and the reader
   forgets they asked.

   72 hours is kept rather than shortened because it is the bucket that
   actually converted, not because three days is special. "renew" survives:
   the alert-closed email still offers "tell me next time", and that is a
   request to be left alone for a while rather than an answer to a question. */
export function offerDueAt(intent: string | null, at: number): number {
  if (intent === "renew") return at + 60 * 86400;
  return at + 72 * 3600;
}

// Seven days out, snapped to hh:30, so the :00 cron run before expiry is
// exactly 30 minutes early: the "last 30 minutes" note needs no scheduler.
export function offerExpiry(sentAt: number, hours: number = OFFER_DAYS * 24): number {
  const base = sentAt + Math.max(1, hours) * 3600;
  return Math.floor(base / 3600) * 3600 + 1800;
}

function fmtExpiry(sec: number): string {
  return new Date(sec * 1000).toLocaleString("en-US", {
    weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC",
  }) + " UTC";
}

function genCode(percent: string): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  // The percent is in the code because the pricing banner reads it back out of
  // the code itself, so a PRO23 code can never display as anything but 23%.
  let s = "PRO" + percent;
  const b = new Uint8Array(6); crypto.getRandomValues(b);
  for (const x of b) s += A[x % A.length];
  return s;
}

async function trackData(env: AlertEnv, row: AlertRow, key: string): Promise<TemplateData> {
  const uid = row.user_id || alertSubject(row.id);
  const sig = env.EMAIL_UNSUB_SECRET ? await hmacHex(env.EMAIL_UNSUB_SECRET, uid) : "";
  const stopSig = await alertSig(env, row.id);
  const d: TemplateData = { first_name: row.display_name || null };
  // Every alert-* template may say {percent}; supply it here rather than at each
  // call site, because renderEmail leaves an unknown placeholder in the body as
  // literal "{percent}" and that would ship to a reader.
  d.percent = String((await readOfferConfig(env)).percent);
  if (sig) d.track = { uid, sig, key };
  if (stopSig) d.unsubscribe_url = `${SITE}/api/price-alert/stop?a=${row.id}&t=${stopSig}`;
  return d;
}

async function copyFor(env: AlertEnv, template: string) {
  try { const raw = await env.KV.get(`emailcopy:${template}`); if (raw) return JSON.parse(raw); } catch { /* default */ }
  return null;
}

function allowedTo(env: AlertEnv, live: boolean, email: string): boolean {
  if (live) return true;
  const allow = new Set((env.EMAIL_TEST_ALLOWLIST || DEFAULT_ALLOWLIST).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
  return allow.has(email.toLowerCase());
}

async function logEvent(env: AlertEnv, row: AlertRow, key: string, event: string, meta: string) {
  const uid = row.user_id || alertSubject(row.id);
  await env.DB.prepare(
    "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
  ).bind(uid, row.email, key, event, Math.floor(Date.now() / 1000), meta.slice(0, 180)).run().catch(() => {});
}

async function sendTemplate(env: AlertEnv, row: AlertRow, template: string, key: string, extra: Partial<TemplateData>, why: string): Promise<boolean> {
  const data = Object.assign(await trackData(env, row, key), extra);
  const r = renderEmail(template, data, await copyFor(env, template));
  if (!r) return false;
  const res = await sendMail(env, {
    to: { email: row.email, name: row.display_name || undefined },
    subject: r.subject, htmlBody: r.html, textBody: r.text, ...senderFor(r.category),
  });
  await logEvent(env, row, key, res.ok ? "sent" : "error", res.ok ? why : (res.error || String(res.status)));
  return res.ok;
}

/* Render an alert email without sending or logging it, so a test send can show
 * the real thing without inventing a row, writing to email_events or minting a
 * discount in Paddle. */
export async function previewAlertEmail(
  env: AlertEnv, template: string, extra: Record<string, unknown>,
): Promise<{ subject: string; html: string; text: string } | null> {
  const data = Object.assign(
    {
      first_name: "Selva",
      percent: String((await readOfferConfig(env)).percent),
      unsubscribe_url: `${SITE}/api/price-alert/stop?a=0&t=preview`,
    },
    extra,
  ) as TemplateData;
  const r = renderEmail(template, data, await copyFor(env, template));
  return r ? { subject: r.subject, html: r.html, text: r.text } : null;
}

export { fmtExpiry as formatOfferExpiry };

// ---- the confirmation, sent synchronously by /api/price-alert ------------
export async function sendAlertConfirmation(env: AlertEnv, row: AlertRow): Promise<boolean> {
  const live = await emailLive(env);
  const template = row.reason === "unsure" ? "alert-unsure" : "alert-confirm";
  if (!allowedTo(env, live, row.email)) { await logEvent(env, row, template, "would_send", "dev mode"); return false; }
  /* "Not sure it is for me" is not "too expensive". Asking that person when
     they hope to start makes no sense, and the four intent links would drag
     them into the discount flow they did not ask for. They get one email that
     answers the objection they actually raised, with nothing to click through
     to an offer. */
  if (template === "alert-unsure") {
    return sendTemplate(env, row, "alert-unsure", "alert-unsure", {
      free_url: `${SITE}/Importing-and-Tidy-Data-in-R.html`,
    }, `unsure, from ${row.surface || "pricing"}`);
  }
  /* Double opt-in, anonymous only (2026-12-23).

     A signed-in reader's address was verified by Supabase before they ever
     reached this button, through a magic link or an OAuth provider. Asking
     them to prove it again protects nothing and delays the owner's
     notification on the warmest leads there are.

     A signed-out reader typed a string into a box. That box accepts any
     string, on a domain that also sends magic links and receipts, so one
     poisoned address costs sign-in deliverability rather than a list entry.
     They get a single link and nothing happens until they click it: no offer,
     no Paddle code, and no notification to the owner. */
  if (row.confirmed_at) {
    return sendTemplate(env, row, "alert-confirm", "alert-confirm", {},
      `asked from ${row.surface || "pricing"}, address already verified`);
  }
  const t = await alertSig(env, row.id);
  if (!t) return false;
  return sendTemplate(env, row, "alert-verify", "alert-verify", {
    confirm_url: `${SITE}/api/email/intent?a=${row.id}&t=${t}&w=confirm`,
  }, `asked from ${row.surface || "pricing"}, awaiting confirmation`);
}

// null = Paddle could not be asked. Callers hold the email and retry next sweep.
async function purchased(env: AlertEnv, row: AlertRow, now: number): Promise<boolean | null> {
  if (row.pro_until === -1 || (row.pro_until ?? 0) > now) return true;
  if (row.user_id) {
    const u = await env.DB.prepare("SELECT pro_until FROM users WHERE id = ?1").bind(row.user_id).first<{ pro_until: number | null }>();
    if (u && (u.pro_until === -1 || (u.pro_until ?? 0) > now)) return true;
  }
  if (env.PADDLE_API_KEY) return hasPurchased(env, row.email);
  return false;
}

async function markPurchased(env: AlertEnv, row: AlertRow, now: number) {
  await env.DB.prepare("UPDATE price_alerts SET purchased_at = ?1 WHERE id = ?2 AND purchased_at IS NULL").bind(now, row.id).run();
  await logEvent(env, row, "alert-flow", "converted", "purchase detected, flow stopped");
}

async function engaged(env: AlertEnv, row: AlertRow): Promise<boolean> {
  const uid = row.user_id || alertSubject(row.id);
  const r = await env.DB.prepare(
    "SELECT 1 AS x FROM email_events WHERE user_id = ?1 AND email_key IN ('alert-offer','alert-reminder') AND event IN ('open','click') LIMIT 1",
  ).bind(uid).first<{ x: number }>();
  return !!r;
}

// ---- the hourly sweep -----------------------------------------------------
/* opts.onlyId runs the sweep against a single alert, which is how a reader who
 * has just said "today" gets their offer in seconds rather than at the next
 * hourly tick. It is the same code path on purpose: one implementation of "mint
 * the code and send the offer", so the instant send and the hourly send cannot
 * drift apart. A targeted run skips the sweep throttle and never writes
 * alert-sweep:last, so it can neither be blocked by the last sweep nor delay
 * the next one. */
/* The biweekly re-offer. Reopens a closed row and lets sweepPriceAlerts do the
   sending, rather than minting and mailing here: there is then exactly one
   implementation of "send an offer", one place that checks for a purchase
   first, one place that mints a Paddle code, and one place that can get it
   wrong.

   Behind flag:alert-reoffer, which is NOT flag:price-alerts. Merging this must
   not start mailing people who were closed out months ago, and sharing the
   existing flag would have done precisely that the moment it landed.

   Returns how many rows it reopened, so a caller or a test can see it work
   without reading the database. */
export async function sweepReoffers(env: AlertEnv, opts: { force?: boolean } = {}): Promise<number> {
  try {
    if ((await env.KV.get("flag:alert-reoffer")) !== "on") return 0;
    const now = Math.floor(Date.now() / 1000);
    if (!opts.force) {
      const last = Number((await env.KV.get("alert-reoffer:last")) || 0);
      if (now - last < REOFFER_INTERVAL) return 0;
      await env.KV.put("alert-reoffer:last", String(now));
    }
    /* The cooldown is measured from THEIR last code, not from the last run,
       which is the difference between a re-offer and a fortnightly campaign.
       COALESCE falls back to offer_sent_at for rows written before
       last_offer_at existed, and to 0 only for a row that somehow closed
       without ever being offered, which should be re-offered.

       reason = 'unsure' is excluded here as well as in the main sweep. Without
       it those rows would have reoffer_count incremented by this function and
       then be skipped by the sender, burning a re-offer on an email nobody
       receives. */
    const rows = (await env.DB.prepare(
      `SELECT id, reoffer_count FROM price_alerts
        WHERE unsubscribed_at IS NULL
          AND purchased_at IS NULL
          AND confirmed_at IS NOT NULL
          AND closed_sent_at IS NOT NULL
          AND COALESCE(reoffer_count, 0) < ?1
          AND COALESCE(last_offer_at, offer_sent_at, 0) < ?2
          AND (reason IS NULL OR reason <> 'unsure')
        ORDER BY COALESCE(last_offer_at, offer_sent_at, 0)
        LIMIT 100`,
    ).bind(REOFFER_MAX, now - REOFFER_COOLDOWN).all<{ id: number; reoffer_count: number | null }>()).results ?? [];
    if (!rows.length) return 0;

    for (const r of rows) {
      /* offer_due_at = now, so the sender picks it up on this same tick. The
         72 hour wait is for somebody who just asked and is still reading the
         page; this reader asked months ago and has already waited. */
      await env.DB.prepare(
        `UPDATE price_alerts
            SET reoffer_count = COALESCE(reoffer_count, 0) + 1,
                offer_due_at = ?1, offer_sent_at = NULL, offer_code = NULL,
                offer_expires_at = NULL, reminder_sent_at = NULL,
                last30_sent_at = NULL, closed_sent_at = NULL,
                intent = NULL, intent_at = NULL
          WHERE id = ?2 AND closed_sent_at IS NOT NULL`,
      ).bind(now, r.id).run();
    }
    /* force, because the sender's own 30 minute guard may have just run. The
       rows are reopened either way; this only decides whether they go now or
       within the half hour. */
    await sweepPriceAlerts(env, { force: true });
    return rows.length;
  } catch (_) {
    return 0; // never break the cron
  }
}

export async function sweepPriceAlerts(
  env: AlertEnv, opts: { force?: boolean; onlyId?: number } = {},
): Promise<void> {
  try {
    if ((await env.KV.get("flag:price-alerts")) !== "on") return;
    const now = Math.floor(Date.now() / 1000);
    const targeted = typeof opts.onlyId === "number";
    if (!opts.force && !targeted) {
      const last = Number((await env.KV.get("alert-sweep:last")) || 0);
      if (now - last < SWEEP_INTERVAL) return;
      await env.KV.put("alert-sweep:last", String(now));
    }
    /* Two clicks arriving together would each see offer_sent_at still null and
     * each send. Cheap lock, short enough to be forgotten long before the
     * hourly sweep would retry a genuine failure. */
    if (targeted) {
      const lock = `alert-instant:${opts.onlyId}`;
      if (await env.KV.get(lock)) return;
      await env.KV.put(lock, "1", { expirationTtl: 300 });
    }
    const live = await emailLive(env);
    /* confirmed_at IS NOT NULL is the double opt-in gate, and it belongs in
       the query rather than in the loop: every branch below sends mail, so a
       guard placed in one of them is a guard the next branch will not have.
       An anonymous row that is never confirmed simply never appears here. */
    // bind() is only called when there is a placeholder to fill, rather than
    // relying on a zero-argument bind being a no-op
    const stmt = env.DB.prepare(
      `SELECT p.*, u.display_name, u.pro_until FROM price_alerts p LEFT JOIN users u ON u.id = p.user_id
       WHERE p.unsubscribed_at IS NULL AND p.purchased_at IS NULL AND p.closed_sent_at IS NULL
         AND p.confirmed_at IS NOT NULL
         ${targeted ? "AND p.id = ?1" : ""}
       ORDER BY p.created_at LIMIT 300`,
    );
    const rows = (await (targeted ? stmt.bind(opts.onlyId) : stmt).all<AlertRow>()).results ?? [];

    let sends = 0;
    for (const row of rows) {
      if (sends >= MAX_SENDS_PER_SWEEP) break;
      if (!allowedTo(env, live, row.email)) continue;
      /* Somebody who said "not sure it is for me" never asked about price.
         offerDueAt's default would mail them 23% off after three days, which
         answers a question they did not ask and spends margin on the segment
         least moved by it. They had their one email at sign-up; the flow ends
         there unless they come back and say price themselves. */
      if (row.reason === "unsure") continue;
      const due = row.offer_due_at ?? offerDueAt(row.intent, row.intent_at ?? row.created_at);

      // 1) the offer
      if (!row.offer_sent_at) {
        if (due > now) continue;
        const bought = await purchased(env, row, now);
        if (bought === null) continue;
        if (bought) { await markPurchased(env, row, now); continue; }
        const cfg = await readOfferConfig(env);
        const code = genCode(String(cfg.percent));
        /* A re-offer is the same percentage and a much shorter window. 24
           hours on someone's FIRST code would be hostile, they have not heard
           from us before; on a second, months later, "last call" is simply
           true, and it is the only thing that makes a repeat discount
           different from a standing one. */
        const again = (row.reoffer_count ?? 0) > 0;
        const expires = offerExpiry(now, again ? REOFFER_HOURS : cfg.hours);
        const priceIds = [env.PADDLE_PRICE_SINGLE_YEAR, env.PADDLE_PRICE_AA_YEAR].filter((x): x is string => !!x);
        const ok = await createPaddleDiscount(env, {
          code, percent: String(cfg.percent), expiresAt: expires, priceIds, recur: true,
          description: `Price alert offer (auto) for alert #${row.id}`,
        });
        if (!ok) continue; // retried next sweep
        const offerUrlNew = `${SITE}/pricing.html?code=${encodeURIComponent(code)}&src=alert&exp=${expires}`;
        const sent = again
          ? await sendTemplate(env, row, "alert-reoffer", "alert-reoffer", {
            code, expires_line: fmtExpiry(expires), offer_url: offerUrlNew,
            /* Said plainly, and only when it is true. A "last chance" that is
               followed by another one is the thing that teaches a list to
               ignore every future one. */
            closing_line: (row.reoffer_count ?? 0) >= REOFFER_MAX
              ? "This is the last code I will send you."
              : "If this one is not the moment either, I will try you once more and then stop.",
          }, `re-offer ${row.reoffer_count} of ${REOFFER_MAX}`)
          : await sendTemplate(env, row, "alert-offer", "alert-offer", {
            code, expires_line: fmtExpiry(expires), offer_url: offerUrlNew,
          }, `first offer, intent=${row.intent || "none"}`);
        if (sent) {
          sends++;
          await env.DB.prepare(
            "UPDATE price_alerts SET offer_sent_at = ?1, offer_code = ?2, offer_expires_at = ?3, offer_due_at = ?4, last_offer_at = ?1 WHERE id = ?5",
          ).bind(now, code, expires, due, row.id).run();
        }
        continue;
      }

      const exp = row.offer_expires_at ?? 0;
      const left = exp - now;
      const offerUrl = `${SITE}/pricing.html?code=${encodeURIComponent(row.offer_code || "")}&src=alert&exp=${exp}`;

      /* 2) the T-24h reminder (one run's window), unbought only.
            Never on a re-offer: that code lives 24 hours, so "left <= 25h"
            is already true on the next sweep after the send, and the reader
            would get a reminder about a code that arrived minutes ago. The
            last-30-minutes note below still applies, because it is gated on
            having opened something rather than on the clock alone. */
      if (!row.reminder_sent_at && (row.reoffer_count ?? 0) === 0
          && left <= 25 * 3600 && left > 24 * 3600 - 300) {
        const bought = await purchased(env, row, now);
        if (bought === null) continue;
        if (bought) { await markPurchased(env, row, now); continue; }
        if (await sendTemplate(env, row, "alert-reminder", "alert-reminder",
          { code: row.offer_code || "", offer_url: offerUrl, expires_line: fmtExpiry(exp) }, "24h before expiry")) {
          sends++;
          await env.DB.prepare("UPDATE price_alerts SET reminder_sent_at = ?1 WHERE id = ?2").bind(now, row.id).run();
        }
        continue;
      }

      // 3) the last 30 minutes: only the people who opened and still hold back
      if (!row.last30_sent_at && left > 0 && left <= 45 * 60) {
        if (!(await engaged(env, row))) continue;
        const bought = await purchased(env, row, now);
        if (bought === null) continue;
        if (bought) { await markPurchased(env, row, now); continue; }
        if (await sendTemplate(env, row, "alert-last30", "alert-last30",
          { code: row.offer_code || "", offer_url: offerUrl }, "30 minutes before expiry, engaged")) {
          sends++;
          await env.DB.prepare("UPDATE price_alerts SET last30_sent_at = ?1 WHERE id = ?2").bind(now, row.id).run();
        }
        continue;
      }

      // 4) the close, after expiry
      if (left <= 0 && exp > 0) {
        const bought = await purchased(env, row, now);
        if (bought === null) continue;
        if (bought) { await markPurchased(env, row, now); continue; }
        const t = await alertSig(env, row.id);
        if (await sendTemplate(env, row, "alert-closed", "alert-closed",
          { renew_url: `${SITE}/api/email/intent?a=${row.id}&t=${t}&w=renew` }, "code expired, closing")) {
          sends++;
          await env.DB.prepare("UPDATE price_alerts SET closed_sent_at = ?1 WHERE id = ?2").bind(now, row.id).run();
        }
      }
    }
  } catch (_) { /* never break the caller */ }
}
