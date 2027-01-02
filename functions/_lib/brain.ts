// The email brain: one run = derive state from facts, collect candidates,
// apply consent, arbitrate, send at most one non-account email per user, write
// the ledger. Design SSOT: Plans/01_email_and_nurture/email-program-v2.md s7.
//
// STATE IS DERIVED, NEVER STORED. The only writes are the sent_emails ledger
// and email_events log rows. A purchase, a consent change, or a pass expiry
// changes tomorrow's derivation; nothing here needs to be cancelled.
//
// Heartbeat: hourly (a cron Worker POSTs /api/cron/email-brain). Emails carry
// a send policy: FAST ones (welcome) fire on any run once their min-age is
// met; DAILY ones (pass arc, cap-hit) fire only in the 13:00 UTC run.
//
// Development mode vs live (the owner's switch):
//   flag:email-engine  "on" = the brain runs at all (master kill)
//   flag:email-live    "on" = sends reach everyone, and ONLY in production:
//                       previews share the dev KV namespace, so the flag is
//                       read through emailLive() which refuses outside
//                       production. Anything else = dev mode:
//                       only the test allowlist receives real email; every
//                       other decision is logged as a would_send event with
//                       NO ledger write, so flipping live later delivers the
//                       still-eligible emails for real.
// Per-email flags gate each sender (welcome-email, lifecycle-engine, cap-email).

import type { User } from "./db";
import { resolvePass, passCoupon, mintPassCoupon } from "./pass";
import proLessonsJson from "../_data/pro-lessons.json";
import { meterMonth, METER_LIMIT } from "./meter";
import { sendMail, emailLive } from "./email";
import { renderEmail, senderFor, type TemplateData, type EmailCategory } from "./email-templates";
import { seqSendable, seqUrl, renderSeqEmail, getSeqCopy, getSeqPlan, SEQ_ITEMS } from "./nurture";
import { SENDS, LAST_SEND, sendDue, taperDue, nextSendFrom, dailyKeyFor, minutesLineFor } from "./dailycadence";
import { renderDailyEmail, getDailyCopy, dailyUrl, taperPick, titleFromSlug } from "./dailyemails";
import { DAILY_WINDOW_SEC, DAILY_COUPON_HOURS, mintDailyCoupon, checksNeeded } from "./dailyflagship";
import { createPaddleDiscount } from "./cartrecovery";
import { SITE_KEY } from "./site-key";
import { lifepriceSends } from "./lifeprice";

export interface BrainEnv {
  DB: D1Database;
  KV: KVNamespace;
  ZOHO_ZEPTOMAIL_TOKEN: string;
  ZOHO_ZEPTOMAIL_SENDER: string;
  EMAIL_UNSUB_SECRET?: string;
  EMAIL_TEST_ALLOWLIST?: string;
  // Only "production" lets email reach anyone but the allowlist (see emailLive).
  ENVIRONMENT?: string;
  // Pass day-27 coupon minting (pass.ts); absent = the coupon emails are skipped.
  PADDLE_API_KEY?: string;
  PADDLE_PRICE_SINGLE_MONTH?: string;
  PADDLE_PRICE_SINGLE_YEAR?: string;
  PADDLE_PRICE_AA_MONTH?: string;
  PADDLE_PRICE_AA_YEAR?: string;
}

const TRACK_NAMES: Record<string, string> = {
  foundations: "New to R", analyst: "Data Analyst", ds: "Data Scientist", ts: "Forecaster",
  researcher: "Applied Statistician", "product-ds": "Product Data Scientist",
  developer: "R Developer", mleng: "ML Engineer",
};
const PRO_LESSON_TRACK = proLessonsJson as Record<string, string>;
// Track key to roadmap page. Hardcoded because the roadmap filenames are not
// derivable from the track key and there are only seven of them; a wrong link
// here is a 404 in an email, so it is listed rather than guessed.
const ROADMAP_PAGE: Record<string, string> = {
  foundations: "new-to-r", analyst: "data-analyst", ds: "data-scientist",
  ts: "forecaster", researcher: "applied-statistician", developer: "r-developer",
  productds: "product-data-scientist",
};

/* The wall email answers "what is behind it" with the track's own figures
   instead of adjectives, so both halves of that answer are derived here from
   the same file the gate reads.

   TRACK_LOCKED counts the Pro lessons in each track. TRACK_TOPICS names a few
   of them in prose, taken verbatim in substance from the syllabus published on
   pricing.html, so the email can never promise something the page does not.
   Prose, not a bulleted list: renderPersonalNote sends these as plain personal
   notes precisely because benefit bullets are what the Promotions classifier
   keys on. */
const TRACK_LOCKED: Record<string, number> = (() => {
  const n: Record<string, number> = {};
  for (const t of Object.values(PRO_LESSON_TRACK)) n[t] = (n[t] || 0) + 1;
  return n;
})();

export function wallSample(trackKey = "ds"): {
  track_name: string; locked_count: number; track_topics: string;
} {
  /* The admin test send renders from live figures rather than a frozen
     sample, so the test email cannot drift from what subscribers receive
     as lessons are added to a track. */
  return {
    track_name: TRACK_NAMES[trackKey] || TRACK_NAMES.ds,
    locked_count: TRACK_LOCKED[trackKey] || 0,
    track_topics: TRACK_TOPICS[trackKey] || TRACK_TOPICS.ds,
  };
}

const TRACK_TOPICS: Record<string, string> = {
  /* These name lessons that EXIST. Sourcing them from pricing.html was a
     mistake: that page is ideal-first, the same as the roadmap, so it sells
     sections nobody has written yet. GARCH, duckdb, gt and non-equi joins all
     appeared there and none has a lesson. Check any edit against the built
     titles in courses.json before shipping it. */
  ds: "leak-free feature engineering, nested cross-validation, calibrated probabilities, model interpretability with SHAP, and putting a model into production",
  ts: "seasonal ARIMA and ETS, dynamic harmonic regression and TBATS for awkward seasonality, the Kalman filter, and judging a forecast with rolling-origin cross-validation",
  analyst: "joins, pivoting and rectangling, data.table for data bigger than memory, report-ready tables, and Quarto dashboards and Shiny",
};

function fmtHour(sec: number): string {
  const d = new Date(sec * 1000);
  return d.toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

export interface Decision {
  user_id: string;
  email: string;
  key: string;            // ledger key, e.g. 'welcome', 'pass-23', 'cap:2026-08'
  template: string;       // template registry key
  category: EmailCategory;
  action: "sent" | "would_send" | "skipped" | "error";
  reason: string;         // arbitration trace, human-readable
}

export interface BrainResult {
  ran: boolean;
  mode: "live" | "development" | "disabled";
  daily_run: boolean;
  decisions: Decision[];
}

const DAILY_HOUR_UTC = 13;

/* ---- global conversion guardrails (playbook Sections 2 and 5) -------------
 *
 * Three rules sit above every individual trigger, because a trigger that is
 * correct on its own can still be wrong in company. They are enforced once, in
 * arbitration, rather than re-stated inside each block, so a new trigger
 * inherits them by existing rather than by remembering to.
 *
 *  1. At most ONE conversion email per reader every 5 days. Two exemptions,
 *     both deliberate: daily-mid-rescue carries no pitch at all and exists to
 *     save a half-finished lesson before its clock runs out, and cart recovery
 *     is a transaction the reader themselves started.
 *  2. The moment a reader becomes Pro, every conversion trigger stops. One
 *     exemption: track-expansion, which is the single case where a PAYING
 *     member hit something their plan genuinely does not cover.
 *  3. Silence ends the series rather than feeding an inbox nobody opens.
 */
const CONVERSION_COOLDOWN_DAYS = 5;

/* A deliverable-looking address: exactly one @, something either side, a dot
 * in the domain, a 2+ letter TLD, no whitespace, no comma, no angle brackets.
 * This is deliberately a SHAPE check and not RFC 5322: the job is to stop a
 * row that can only ever bounce from being handed to ZeptoMail on every run,
 * not to adjudicate exotic-but-legal addresses. Anything it is unsure about
 * it lets through, because a false refusal silently stops a real reader's
 * email and nobody would see it.
 *
 * Added 2026-12-24 after a dry-run review. Worth knowing what it did and did
 * not find: production holds ZERO malformed rows today (1,590 users, 0 with a
 * double @, 0 failing the shape test), so this is a guard against a bad row
 * arriving, not a repair of one that is there. */
export function mailable(email: string | null | undefined): boolean {
  const e = (email || "").trim();
  if (!e || e.length > 254) return false;
  if (/[\s,<>"';()\[\]\\]/.test(e)) return false;
  const at = e.indexOf("@");
  if (at < 1 || at !== e.lastIndexOf("@")) return false;   // zero, or two or more
  const domain = e.slice(at + 1);
  if (domain.length < 4 || !domain.includes(".")) return false;
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return false;
  return /\.[a-z]{2,}$/i.test(domain);
}

// Every email that SELLS. Used for rule 2, Pro suppression: none of these
// should reach someone who has just paid. Safe to draw widely, because the
// worst case is one fewer sales email to a new customer.
const CONVERSION_KEYS = new Set([
  "daily-momentum", "daily-reopen", "daily-founder-offer", "daily-expense-kit",
  "daily-track-match", "daily-objection-check", "pricing-browse", "track-expansion",
  "free-track-grad", "wall", "cap", "pass-23", "pass-27", "pass-30", "pass-31",
  "alert-offer", "alert-reminder", "alert-last30", "alert-closed", "alert-unsure",
  "alert-confirm",
]);

/* Rule 1, the 5-day limit, is drawn NARROWLY, and this is the one place where
 * the playbook's word "global" cannot be taken literally.
 *
 * The Data Analyst pass arc is a fixed four-step countdown whose bands are
 * days 23-25, 26-28, 29 ONLY, and 30-32. Rate-limit it to one email every five
 * days and the arithmetic kills it: pass-23 goes on day 23, pass-27 is pushed
 * from day 26 to day 28, and pass-30's band is a single day, so it is blocked
 * with no second chance and NEVER SENDS. pass-31 then lands 2 to 4 days after
 * pass-27 and never sends either. Two emails in a live, owner-tuned arc would
 * have disappeared silently, on a flag flip that looks unrelated to them.
 *
 * The arc does not need the limit anyway: its own day bands already guarantee
 * at most four emails in ten days, and it ends.
 *
 * alert-* are listed above for Pro suppression but are not reachable here at
 * all: the price-alert sweep in _lib/pricealerts.ts sends them directly rather
 * than queueing a candidate, so arbitration never sees them.
 *
 * What IS rationed: the ten daily-funnel triggers, plus wall and cap, none of
 * which has a narrow band to miss. Two exemptions inside that set, both
 * deliberate: daily-mid-rescue carries no pitch and exists to save a lesson
 * whose clock is running out, and cart recovery is a checkout the reader
 * started themselves.
 */
const COOLDOWN_KEYS = new Set([
  "daily-momentum", "daily-reopen", "daily-founder-offer", "daily-expense-kit",
  "daily-track-match", "daily-objection-check", "pricing-browse", "track-expansion",
  "free-track-grad", "wall", "cap",
]);
const COOLDOWN_EXEMPT = new Set([
  "daily-mid-rescue", "cart-recovery-1", "cart-recovery-2", "cart-recovery-3",
]);
// The one conversion email a paying member may still receive.
const PRO_ALLOWED = new Set(["track-expansion"]);

/** Is this reader Pro right now? -1 means Lifetime. */
function isPro(u: { pro_until: number | null }, now: number): boolean {
  const p = u.pro_until ?? 0;
  return p === -1 || p > now;
}
const MAX_SENDS_PER_RUN = 200;
const DEFAULT_ALLOWLIST = "selva@r-statistics.co,selva86@gmail.com";
const SITE = "https://r-statistics.co";

const fmtDate = (sec: number) =>
  new Date(sec * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function userSig(env: BrainEnv, userId: string): Promise<string | undefined> {
  if (!env.EMAIL_UNSUB_SECRET) return undefined;
  return hmacHex(env.EMAIL_UNSUB_SECRET, userId);
}

export async function unsubUrl(env: BrainEnv, userId: string, emailKey = ""): Promise<string | undefined> {
  const t = await userSig(env, userId);
  if (!t) return undefined;
  const k = emailKey ? `&k=${encodeURIComponent(emailKey)}` : "";
  return `${SITE}/api/email/unsubscribe?u=${encodeURIComponent(userId)}&t=${t}${k}`;
}

type UserRow = Pick<User, "id" | "email" | "display_name" | "created_at" | "pro_until"> & {
  signup_gate: string | null;
  signup_slug: string | null;
  email_status: string | null;
  email_progress: number;
};

interface Candidate {
  u: UserRow;
  key: string;
  template: string;
  category: EmailCategory;
  priority: number; // lower wins
  data: TemplateData;
  why: string;
}

export async function runBrain(
  env: BrainEnv,
  opts: { now?: number; execute?: boolean; forceDaily?: boolean; assumeDailyFunnel?: boolean } = {},
): Promise<BrainResult> {
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  const execute = opts.execute === true;
  /* A DRY RUN may assume flag:daily-funnel is on, so the whole decision trace
     can be read before the flag is flipped in production KV. Gated on
     !execute and nothing else, deliberately: both callers accept
     ?force_daily=1, and the cron one runs with execute true, so an
     assumption that honoured the flag alone would let a query string start
     mailing the funnel to every eligible subscriber. A dry run writes
     nothing: every INSERT, UPDATE and KV put below sits behind execute, and
     the three funnel blocks only push candidates. */
  const assumeDailyFunnel = !execute && opts.assumeDailyFunnel === true;

  if ((await env.KV.get("flag:email-engine")) !== "on") {
    return { ran: false, mode: "disabled", daily_run: false, decisions: [] };
  }
  const live = await emailLive(env);
  // The daily batch is RESUMABLE. It used to get exactly one window a day, so
  // a run that was cut off part way through simply lost the rest of the list,
  // and because the list had no order it lost the same people every day: on
  // 2026-10-03, 98 of 242 opted-in readers got their lesson and the other 144
  // had never had one. A run that reaches its end stamps the day done; the
  // absence of that stamp is the only reliable signal that it was cut off, so
  // the later hours of the day read it and continue the batch. One KV get per
  // quiet hour. Every block below is keyed in the ledger and every reader is
  // held to one email a day, so continuing cannot double-send.
  const dayStamp = new Date(now * 1000).toISOString().slice(0, 10);
  const doneKey = `brain-daily-done:${dayStamp}`;
  const hourNow = new Date(now * 1000).getUTCHours();
  let dailyRun = opts.forceDaily || hourNow === DAILY_HOUR_UTC;
  if (!dailyRun && hourNow > DAILY_HOUR_UTC) {
    dailyRun = (await env.KV.get(doneKey)) !== "done";
  }
  const allow = new Set(
    (env.EMAIL_TEST_ALLOWLIST || DEFAULT_ALLOWLIST).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  );

  const flags = {
    welcome: (await env.KV.get("flag:welcome-email")) === "on",
    arc: (await env.KV.get("flag:lifecycle-engine")) === "on",
    cap: (await env.KV.get("flag:cap-email")) === "on",
    meter: (await env.KV.get("flag:exercise-meter")) === "on",
    seq: (await env.KV.get("flag:nurture-sequence")) === "on",
    wall: (await env.KV.get("flag:wall-email")) === "on",
    flip: (await env.KV.get("flag:flip-broadcast")) === "on",
    closedShelf: (await env.KV.get("flag:closed-shelf")) === "on",
    activate: (await env.KV.get("flag:activate-email")) === "on",
    // The whole flagship daily funnel, cadence and all ten conversion
    // triggers, behind ONE switch. Off means nothing below changes what any
    // current subscriber receives.
    dailyFunnel: (await env.KV.get("flag:daily-funnel")) === "on" || assumeDailyFunnel,
  };

  const candidates: Candidate[] = [];
  const decisions: Decision[] = [];
  const dayStart = now - (now % 86400);

  // ONE ledger snapshot serves the seq walk, the per-candidate dedupe, and
  // the one-a-day rule. Before this, those were per-user/per-candidate
  // queries, and each D1 call counts against the Workers subrequest budget:
  // the 2026-08-25 daily run died on that cap mid-send. One subrequest now.
  const ledgerRows = (await env.DB.prepare(
    "SELECT user_id, email_key, sent_at FROM sent_emails",
  ).all<{ user_id: string; email_key: string; sent_at: number }>()).results ?? [];
  const ledger = new Map<string, Map<string, number>>();
  for (const r of ledgerRows) {
    let m = ledger.get(r.user_id);
    if (!m) { m = new Map(); ledger.set(r.user_id, m); }
    m.set(r.email_key, r.sent_at);
  }

  // ---- welcome (account, FAST: any run; 30min settle so backfill can set
  // signup_gate; 48h validity window, then it is noise) --------------------
  if (flags.welcome) {
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM users u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN ?1 AND ?2
         -- Shared Supabase project: a row also appears when a machinelearningplus.com
         -- member visits for the first time (signup_site = 'mlplus'). Only rsc's own
         -- signups (legacy rows have NULL) get rsc's welcome.
         AND (u.signup_site IS NULL OR u.signup_site = ?3)
         AND NOT EXISTS (SELECT 1 FROM sent_emails s WHERE s.user_id = u.id AND s.email_key = 'welcome')
       LIMIT 200`,
    ).bind(now - 48 * 3600, now - 30 * 60, SITE_KEY).all<UserRow>();
    for (const u of rows.results ?? []) {
      const gate = (u.signup_gate || "").toLowerCase();
      const pass = await resolvePass(env, u as unknown as User, now).catch(() => null);
      const slug = (u.signup_slug || "").replace(/\.html$/, "");
      // "Pick up where you left off" only when that lesson really is open to
      // them now: a free lesson, or an analyst one while the pass runs.
      const track = PRO_LESSON_TRACK[slug];
      const lessonOpen = gate === "lesson" && !!slug &&
        (!track || (track === "analyst" && !!pass && (!pass.claimed || pass.active)));
      const template =
        gate === "exercise" ? "welcome-exercise" :
        lessonOpen ? "welcome-lesson" : "welcome-browsing";
      candidates.push({
        u, key: "welcome", template, category: "account", priority: 0,
        data: {
          first_name: u.display_name,
          pass_end_date: pass && pass.claimed ? fmtDate(pass.ends_at) : undefined,
          hub_url: slug ? `/${slug}.html` : undefined,
          next_lesson_url: lessonOpen ? `/${slug}.html` : undefined,
        },
        why: `signup ${Math.round((now - u.created_at) / 60)}min ago, gate=${gate || "none"}`,
      });
    }
  }

  // ---- activation nudge (account, DAILY): the account that took the welcome
  // and still never opened a lesson. 1,227 of 1,383 accounts are in that
  // state, so the 2-to-7-day window is doing the rate limiting: everyone
  // older than a week has already missed it and gets nothing. One email, one
  // link, once, and never to anyone who has started anything. ---------------
  if (flags.activate && dailyRun) {
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM users u
       WHERE u.deleted_at IS NULL
         AND u.created_at BETWEEN ?1 AND ?2
         AND (u.signup_site IS NULL OR u.signup_site = ?3)
         AND (u.pro_until IS NULL OR u.pro_until < ?4)
         -- never opened and never finished anything. lesson_start only began
         -- recording on 2026-11-11, so for a while lesson_complete is doing
         -- most of the work here; both are checked so it stays correct after.
         AND NOT EXISTS (SELECT 1 FROM intent_signals s
                          WHERE s.user_id = u.id
                            AND s.signal IN ('lesson_start', 'lesson_complete'))
         AND NOT EXISTS (SELECT 1 FROM sent_emails e
                          WHERE e.user_id = u.id AND e.email_key = 'activate')
       LIMIT 200`,
    ).bind(now - 7 * 86400, now - 2 * 86400, SITE_KEY, now).all<UserRow>();
    for (const u of rows.results ?? []) {
      const slug = (u.signup_slug || "").replace(/\.html$/, "");
      candidates.push({
        u, key: "activate", template: "activate", category: "account", priority: 1,
        data: {
          first_name: u.display_name,
          hub_url: slug ? `/${slug}.html` : undefined,
        },
        why: `signed up ${Math.round((now - u.created_at) / 86400)}d ago, no lesson opened`,
      });
    }
  }

  // ---- pass arc (offers, DAILY). resolvePass is null while flag:da-pass is
  // off, so the whole arc is silent until the flip - by derivation. ---------
  if (flags.arc && dailyRun) {
    if ((await env.KV.get("flag:da-pass")) === "on") {
      // Claim-to-start: the arc runs on CLAIM day, so every email in it
      // reaches someone who actually opened the track. Unclaimed users are
      // simply not in the arc.
      const rows = await env.DB.prepare(
        `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
                u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
                u.pass_claimed_at
         FROM users u
         WHERE u.deleted_at IS NULL AND u.pass_claimed_at IS NOT NULL
           AND u.pass_claimed_at >= ?1
         LIMIT 2000`,
      ).bind(now - 34 * 86400)
        .all<UserRow & { pass_claimed_at: number }>();
      for (const u of rows.results ?? []) {
        // Pro users have nothing expiring that matters; derivation retires them.
        if (u.pro_until === -1 || (u.pro_until ?? 0) > now) continue;
        const start = u.pass_claimed_at;
        const day = Math.floor((now - start) / 86400);
        const endsAt = start + 30 * 86400;
        const dataCommon: TemplateData = {
          first_name: u.display_name,
          pass_end_date: fmtDate(endsAt),
          next_lesson_url: "/roadmap/v2/data-analyst.html",
        };
        if (day >= 23 && day <= 25) {
          candidates.push({ u, key: "pass-23", template: "pass-23", category: "offers", priority: 5, data: dataCommon, why: `pass day ${day}` });
        } else if (day >= 26 && day <= 28) {
          // The one-time 72-hour code (copy book 2c). Minted only when this
          // run really sends, so dry runs never litter Paddle with codes.
          const c = (execute && live)
            ? await mintPassCoupon(env, u.id, now).catch(() => null)
            : { code: "PASS23PREVIEW", expires_at: now + 72 * 3600 };
          if (c) {
            candidates.push({ u, key: "pass-27", template: "pass-27", category: "offers", priority: 2, data: {
              ...dataCommon, coupon_code: c.code, coupon_expiry: fmtHour(c.expires_at),
              offer_url: `${SITE}/pricing.html?code=${encodeURIComponent(c.code)}&src=pass&exp=${c.expires_at}`,
            }, why: `pass day ${day}, coupon ${c.code}` });
          }
        } else if (day === 29 && now < endsAt) {  // the last full day (day 30 never satisfies now < endsAt)
          const c = await passCoupon(env, u.id, now);
          candidates.push({ u, key: "pass-30", template: "pass-30", category: "offers", priority: 1, data: {
            ...dataCommon,
            coupon_line: c ? `Your 23% code ${c.code} still works until ${fmtHour(c.expires_at)}.` : "",
          }, why: `pass last day, ends ${fmtDate(endsAt)}` });
        } else if (day >= 30 && day <= 32) {
          const c = await passCoupon(env, u.id, now);
          candidates.push({ u, key: "pass-31", template: "pass-31", category: "offers", priority: 6, data: {
            ...dataCommon,
            coupon_last_call: c ? `One practical note: your 23% code ${c.code} is valid for a few more hours, until ${fmtHour(c.expires_at)}. After that it is gone.` : "",
          }, why: `pass day ${day}, landed` });
        }
      }
    }
  }

  // ---- wall follow-up (offers, FAST; copy book 3e). A signed-in free user
  // hit a Pro lesson wall (intent signal pro_wall_hit, written by the player)
  // 30 minutes to 24 hours ago. Once per lesson ever, at most once per 14
  // days, three lifetime. Pro users drop out by derivation. --------------------
  if (flags.wall) {
    const rows = await env.DB.prepare(
      `SELECT i.user_id, i.path, i.meta, MAX(i.at) AS at,
              u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM intent_signals i JOIN users u ON u.id = i.user_id
       WHERE i.signal = 'pro_wall_hit' AND i.user_id IS NOT NULL
         AND i.at BETWEEN ?1 AND ?2
         AND u.deleted_at IS NULL
         AND (u.pro_until IS NULL OR (u.pro_until <> -1 AND u.pro_until < ?3))
       GROUP BY i.user_id, i.path
       LIMIT 300`,
    ).bind(now - 24 * 3600, now - 30 * 60, now).all<UserRow & { user_id: string; path: string; meta: string | null; at: number }>();
    for (const r of rows.results ?? []) {
      const slug = (r.path || "").replace(/^\//, "").replace(/\.html?$/i, "");
      if (!slug) continue;
      const key = `wall:${slug}`;
      const mine = ledger.get(r.id);
      if (mine?.has(key)) continue;
      const wallKeys = [...(mine?.keys() ?? [])].filter((k) => k.startsWith("wall:"));
      if (wallKeys.length >= 3) continue;
      const lastWall = Math.max(0, ...wallKeys.map((k) => mine?.get(k) ?? 0));
      if (lastWall && now - lastWall < 14 * 86400) continue;
      // meta = courseId:lessonOrder|title (player); title falls back to the slug words.
      const title = ((r.meta || "").split("|")[1] || slug.replace(/-/g, " ")).trim();
      /* Everything this email says is derived from the track, so an unmapped
         slug has nothing honest to say and is skipped rather than padded. The
         gate reads this same map, so a wall hit off-map should not happen. */
      const trackKey = PRO_LESSON_TRACK[slug] || "";
      const track = TRACK_NAMES[trackKey];
      if (!track || !TRACK_LOCKED[trackKey] || !TRACK_TOPICS[trackKey]) continue;
      candidates.push({ u: r, key, template: "wall", category: "offers", priority: 3, data: {
        first_name: r.display_name,
        lesson_title: title,
        track_name: track,
        locked_count: TRACK_LOCKED[trackKey],
        track_topics: TRACK_TOPICS[trackKey],
        lesson_url: `${SITE}/${slug}.html?utm_source=email&utm_campaign=wall`,
        offer_url: `${SITE}/pricing.html?utm_source=email&utm_campaign=wall`,
      }, why: `pro wall on ${slug} ${Math.round((now - r.at) / 60)}min ago` });
    }
  }

  /* ---- the closed shelf (offers). Daily lessons shut 72 hours after they
     arrive, so an engaged reader quietly accumulates lessons they worked
     through and can no longer reopen. Nothing has ever told them that, and it
     is the one argument for Pro that is both entirely true and impossible for
     anyone else to make.

     CLOSED_MIN is the pile worth mentioning. ENGAGED_MIN is what makes the
     email honest: of the 151 accounts with nine or more closed lessons, only
     34 have ever finished one. Mailing the other 117 would tell people who
     never opened anything that they had "missed" a great deal, which is both
     untrue in spirit and the fastest way to get marked as spam. Once per
     person, ever. ---------------------------------------------------------- */
  // closed-shelf is RETIRED (playbook Section 5C.5), replaced by daily-reopen,
  // which says the same thing without the guilt framing and counts the windows
  // that actually closed. The block stays behind its own flag so an operator
  // can still run the old copy for a cohort mid-flight, but flag:daily-funnel
  // now switches it OFF: running both would mail two versions of one idea to
  // the same reader, five days apart, and the cooldown cannot tell them apart.
  if (flags.closedShelf && !flags.dailyFunnel && dailyRun) {
    const CLOSED_MIN = 9;
    const ENGAGED_MIN = 2;
    const WINDOW_SEC = 72 * 3600;
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              COUNT(*) AS closed_n,
              (SELECT COUNT(*) FROM intent_signals i
                WHERE i.user_id = u.id AND i.signal = 'lesson_complete') AS engaged
         FROM sent_emails s JOIN users u ON u.id = s.user_id
        WHERE s.email_key LIKE 'seq:%' AND s.sent_at < ?1
          AND u.deleted_at IS NULL
          AND (u.pro_until IS NULL OR (u.pro_until <> -1 AND u.pro_until < ?2))
        GROUP BY u.id
       HAVING closed_n >= ?3 AND engaged >= ?4
        LIMIT 200`,
    ).bind(now - WINDOW_SEC, now, CLOSED_MIN, ENGAGED_MIN)
      .all<UserRow & { closed_n: number; engaged: number }>();

    const eligible = (rows.results ?? []).filter((r) => !ledger.get(r.id)?.has("closed-shelf"));
    if (eligible.length) {
      /* One query for every closed lesson belonging to the whole cohort, rather
         than one per person: this runs hourly and the row count is small. */
      const ids = eligible.map((r) => r.id);
      const marks = ids.map(() => "?").join(",");
      const seqRows = (await env.DB.prepare(
        `SELECT user_id, email_key, sent_at FROM sent_emails
          WHERE email_key LIKE 'seq:%' AND sent_at < ? AND user_id IN (${marks})`,
      ).bind(now - WINDOW_SEC, ...ids).all<{ user_id: string; email_key: string; sent_at: number }>()).results ?? [];
      const byUser = new Map<string, { seq: number; at: number }[]>();
      for (const r of seqRows) {
        const n = parseInt(String(r.email_key).split(":")[1] || "", 10);
        if (!Number.isFinite(n)) continue;
        const list = byUser.get(r.user_id) || [];
        list.push({ seq: n, at: r.sent_at });
        byUser.set(r.user_id, list);
      }
      for (const r of eligible) {
        const mine = (byUser.get(r.id) || []).sort((a, b) => b.at - a.at);
        const titles = mine
          .map((x) => SEQ_ITEMS[x.seq] && SEQ_ITEMS[x.seq].subject)
          .filter((t): t is string => !!t)
          .slice(0, 3);
        if (titles.length < 1) continue;   // nothing honest to name
        candidates.push({
          u: r, key: "closed-shelf", template: "closed-shelf", category: "offers", priority: 4,
          data: {
            first_name: r.display_name,
            closed_count: r.closed_n,
            lesson_list: titles.map((t) => "  " + t).join("\n"),
            offer_url: `${SITE}/pricing.html?utm_source=email&utm_campaign=closed-shelf`,
          },
          why: `${r.closed_n} closed, ${r.engaged} finished`,
        });
      }
    }
  }

  // ---- the flip announcement (account, FAST, one-time broadcast; copy book
  // 4). Everyone whose account predates KV flip:at gets it exactly once, in
  // slices of 150 per run so the hourly Worker never trips its budget. ----------
  if (flags.flip) {
    const flipAt = parseInt((await env.KV.get("flip:at")) || "0", 10);
    if (flipAt > 0) {
      const rows = await env.DB.prepare(
        `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
                u.signup_gate, u.signup_slug, u.email_status, u.email_progress
         FROM users u
         WHERE u.deleted_at IS NULL AND u.created_at < ?1
           AND NOT EXISTS (SELECT 1 FROM sent_emails s WHERE s.user_id = u.id AND s.email_key = 'flip')
         ORDER BY u.created_at DESC
         LIMIT 150`,
      ).bind(flipAt).all<UserRow>();
      for (const u of rows.results ?? []) {
        candidates.push({ u, key: "flip", template: "flip", category: "account", priority: 0,
          data: { first_name: u.display_name }, why: "flip announcement (one-time)" });
      }
    }
  }

  // ---- the Lifetime price rise (offers, FAST, dated; lifeprice.ts). Top priority
  // because it is the only email here with a real deadline. ---------------------
  // Caught here so a fault in a one-off campaign can never stop the daily lessons.
  const lifeprice = await lifepriceSends(env, now).catch((e) => {
    console.error("lifeprice failed", e);
    return [];
  });
  for (const s of lifeprice) {
    candidates.push({ u: s.u as UserRow, key: s.key, template: s.key, category: "offers", priority: 0,
      data: s.data, why: "Lifetime price rise" });
  }

  // ---- cap-hit (progress, DAILY; only meaningful while the meter is live).
  // Candidates by cheap SQL first, exact meter math per candidate after. ----
  if (flags.cap && flags.meter && dailyRun) {
    const monthStart = Math.floor(Date.UTC(
      new Date(now * 1000).getUTCFullYear(), new Date(now * 1000).getUTCMonth(), 1) / 1000);
    const monthKey = `cap:${new Date(now * 1000).toISOString().slice(0, 7)}`;
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              MAX(a.submitted_at) AS last_at, COUNT(*) AS n
       FROM exercise_attempts a JOIN users u ON u.id = a.user_id
       WHERE a.submitted_at >= ?1 AND a.source IS NOT 'backfill' AND u.deleted_at IS NULL
       GROUP BY a.user_id HAVING n >= ?2
       LIMIT 200`,
    ).bind(monthStart, METER_LIMIT).all<UserRow & { last_at: number; n: number }>();
    for (const u of rows.results ?? []) {
      if (u.pro_until === -1 || (u.pro_until ?? 0) > now) continue;
      if (now - u.last_at > 48 * 3600) continue; // validity: cap + 48h, else the wall already told them
      const m = await meterMonth(env.DB, u.id); // exact, lesson-hubs excluded
      if (m.attempts < METER_LIMIT) continue;
      candidates.push({
        u, key: monthKey, template: "cap", category: "progress", priority: 4,
        data: { first_name: u.display_name, reset_date: fmtDate(Date.parse(m.resetsIso + "T00:00:00Z") / 1000) },
        why: `hit ${m.attempts}/${METER_LIMIT} this month`,
      });
    }
  }

  // ---- nurture sequence (nurture, DAILY Mon-Sat; the send IS the lesson
  // unlock, so this must never fire for an unbuilt lesson - users hold at
  // the frontier until the factory catches up). Opt-in only. Sundays belong
  // to the recap. seq 0 (write-your-first-script) goes only to level_r=new
  // users; everyone else starts at seq 1. ----------------------------------
  if (flags.seq && dailyRun && new Date(now * 1000).getUTCDay() !== 0) {
    // The admin plan decides which emails are on and in what order.
    const seqPlan = await getSeqPlan(env.KV);
    const seqOrder: number[] = [];
    for (const p of seqPlan) if (p.enabled) seqOrder.push(p.seq);
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              u.level_r, u.nurture_paused_until
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_nurture = 1
       LIMIT 2000`,
    ).all<UserRow & { level_r: string | null; nurture_paused_until: number | null }>();
    for (const u of rows.results ?? []) {
      // The quiet-probe pause: the walk simply waits, then resumes in place.
      if (u.nurture_paused_until && u.nurture_paused_until > now) continue;
      const ledgerKeys = [...(ledger.get(u.id)?.keys() ?? [])];
      /* The other half of the routing contract stated below the flagship
       * block: "the two never touch the same reader". The flagship block
       * enforced its half (it declines anyone mid-way through the legacy
       * walk) and this block enforced none of its own, so a BRAND NEW reader
       * was queued by both. Both push at priority 8, Array#sort is stable, and
       * this block runs 450 lines earlier, so the tie was broken by source
       * position and seq:1 won every time.
       *
       * That was not a one-day delay. Winning the tie wrote a seq: row, which
       * made hasLegacy true on the next run, which made the flagship block
       * skip that reader for good. One tie and they were on the legacy walk
       * permanently, which is why a dry run with the flag on showed zero
       * dseq:* sends rather than a few.
       *
       * With the flag off this changes nothing: every reader is a legacy
       * reader and the condition is vacuous. */
      if (flags.dailyFunnel) {
        const hasLegacy = ledgerKeys.some((k) => k.startsWith("seq:"));
        const hasFlagship = ledgerKeys.some((k) => k.startsWith("dseq:"));
        if (!hasLegacy || hasFlagship) continue;
      }
      const have = new Set<number>();
      for (const k of ledgerKeys) {
        if (k.startsWith("seq:")) have.add(parseInt(k.slice(4), 10));
      }
      // Next email = the first ENABLED plan entry this user has not received.
      // Reorders and switches apply cleanly mid-sequence: nobody repeats an
      // email, and a disabled one is simply never their next.
      let next = -1;
      for (const s of seqOrder) {
        if (s === 0 && (have.size > 0 || u.level_r !== "new")) continue; // seq 0 is only ever a FIRST email, and only for new-to-R users
        if (!have.has(s)) { next = s; break; }
      }
      if (next < 0 || !SEQ_ITEMS[next]) continue;
      if (!seqSendable(next)) continue; // frontier hold: lesson not built yet
      candidates.push({
        u, key: `seq:${next}`, template: `seq:${next}`, category: "nurture", priority: 8,
        data: { first_name: u.display_name, seq_day: have.size + 1 },
        why: `sequence day ${have.size + 1}, seq ${next} (${SEQ_ITEMS[next].kind})`,
      });
    }
  }



  /* ---- the daily funnel's shared facts -------------------------------------
   *
   * Ten triggers below all want the same two things: how much of the flagship
   * series each reader has actually finished, and what they have been clicking
   * on. Both are fetched ONCE per run, in bulk, rather than per reader. The
   * brain has died on the Workers subrequest cap before (2026-08-25), and ten
   * triggers times two thousand readers is exactly how that happens again.
   */
  const dailyDone = new Map<string, Set<string>>();      // user -> finished flagship slugs
  const dailyStarted = new Map<string, Set<string>>();   // user -> flagship slugs touched at all
  const signalsByUser = new Map<string, Array<{ signal: string; at: number; path: string | null }>>();
  if (flags.dailyFunnel && dailyRun) {
    const slugs = SENDS.filter((x) => x.kind === "lesson").map((x) => x.slug);
    // checksNeeded() is the SAME function the middleware uses to decide whether
    // a page stays unlocked, so an email can never describe a lesson as
    // finished that the page would still strip.
    const need = new Map<string, number>();
    for (const s of slugs) need.set(s, checksNeeded(s));
    const ph = slugs.map(() => "?").join(",");
    const att = (await env.DB.prepare(
      `SELECT user_id, hub_slug, COUNT(DISTINCT exercise_id) AS n
       FROM exercise_attempts WHERE passed = 1 AND hub_slug IN (${ph})
       GROUP BY user_id, hub_slug`,
    ).bind(...slugs).all<{ user_id: string; hub_slug: string; n: number }>()).results ?? [];
    for (const r of att) {
      let st = dailyStarted.get(r.user_id);
      if (!st) { st = new Set(); dailyStarted.set(r.user_id, st); }
      st.add(r.hub_slug);
      const want = need.get(r.hub_slug) ?? 0;
      if (want > 0 && r.n >= want) {
        let dn = dailyDone.get(r.user_id);
        if (!dn) { dn = new Set(); dailyDone.set(r.user_id, dn); }
        dn.add(r.hub_slug);
      }
    }
    const sig = (await env.DB.prepare(
      `SELECT user_id, signal, at, path FROM intent_signals
       WHERE user_id IS NOT NULL AND at >= ?1
         AND signal IN ('pricing_view','checkout_start','pro_wall_hit','paywall_hit','lesson_start','lesson_complete')
       ORDER BY at DESC LIMIT 20000`,
    ).bind(now - 60 * 86400).all<{ user_id: string; signal: string; at: number; path: string | null }>()).results ?? [];
    for (const r of sig) {
      let a = signalsByUser.get(r.user_id);
      if (!a) { a = []; signalsByUser.set(r.user_id, a); }
      a.push({ signal: r.signal, at: r.at, path: r.path });
    }
  }

  /** Which track a reader leans toward, from the flagship lessons they have
   *  finished. Ties go to the first in registry order, which is the series'
   *  own opening track, so a reader with no clear lean is not told a random
   *  one is "already building". */
  function dominantTrack(uid: string, keys: string[], done: Map<string, Set<string>>): string | null {
    const tally = new Map<string, number>();
    const finished = done.get(uid) ?? new Set<string>();
    for (const k of keys) {
      if (!k.startsWith("dseq:")) continue;
      const it = SENDS[parseInt(k.slice(5), 10) - 1];
      if (!it || !it.track) continue;
      const weight = finished.has(it.slug) ? 3 : 1;   // finishing counts for more than receiving
      tally.set(it.track, (tally.get(it.track) ?? 0) + weight);
    }
    let best: string | null = null, bestN = 0;
    for (const it of SENDS) {
      if (!it.track) continue;
      const n = tally.get(it.track) ?? 0;
      if (n > bestN) { bestN = n; best = it.track; }
    }
    return bestN > 0 ? best : null;
  }

  /** The reader-facing name of a track, taken from the registry's own labels
   *  so an email and a roadmap page never call the same track two things. */
  function trackLabel(track: string | null): string {
    if (!track) return "your track";
    for (const it of SENDS) if (it.track === track && it.track_label) return it.track_label;
    return "your track";
  }

  /* ---- the ten behavioural conversion triggers (playbook 5 and 5B) ---------
   *
   * Each one only QUEUES a candidate. The three global guardrails (5-day
   * conversion cooldown, Pro suppression, one email a day) are applied once in
   * arbitration, so nothing here repeats them and a new trigger inherits them.
   */
  if (flags.dailyFunnel && dailyRun) {
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              u.email_optin_decided_at, u.nurture_paused_until
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_nurture = 1
       LIMIT 2000`,
    ).all<UserRow & { email_optin_decided_at: number | null; nurture_paused_until: number | null }>();

    for (const u of rows.results ?? []) {
      if (u.nurture_paused_until && u.nurture_paused_until > now) continue;
      const mine = ledger.get(u.id);
      const keys = [...(mine?.keys() ?? [])];
      const dseqKeys = keys.filter((k) => k.startsWith("dseq:"));
      if (!dseqKeys.length) continue;             // not on the flagship series yet

      const finished = dailyDone.get(u.id) ?? new Set<string>();
      const started = dailyStarted.get(u.id) ?? new Set<string>();
      const sigs = signalsByUser.get(u.id) ?? [];
      const pro = isPro(u, now);
      const seriesStart = Math.min(...dseqKeys.map((k) => mine?.get(k) ?? now));
      const day = Math.floor((now - seriesStart) / 86400) + 1;
      const completedTotal = finished.size;
      const had = (k: string) => !!mine?.has(k);
      const sentAt = (k: string) => mine?.get(k) ?? 0;
      /* A trigger that may repeat writes a DATED ledger key, because the
       * dedupe above refuses a key the reader already has and a bare key would
       * turn "once a month" into "once ever". Its own cooldown therefore has to
       * read by PREFIX, not by exact key. Getting this wrong is silent in both
       * directions: daily-mid-rescue was once-ever instead of fortnightly, and
       * daily-reopen, pricing-browse and track-expansion had no per-trigger
       * limit at all, leaving only the 5-day global one. Caught 2026-12-23
       * before any of them had sent. */
      const lastWithPrefix = (prefix: string) => {
        let at = 0;
        for (const [k, t] of mine ?? []) {
          if ((k === prefix || k.startsWith(prefix + ":")) && t > at) at = t;
        }
        return at;
      };

      // --- 1. daily-mid-rescue (progress, no pitch, max 1 per 14d) ---------
      // Started a daily lesson, has not finished it, and the 48h clock is
      // still running. "Started" is a passed-or-attempted check on that hub,
      // because nothing records a step number; what it really proves is that
      // they got far enough in to touch a graded check, which is the state the
      // email describes.
      if (!pro) {
        const lastRescue = lastWithPrefix("daily-mid-rescue");
        if (!lastRescue || now - lastRescue > 14 * 86400) {
          for (const k of dseqKeys) {
            const n = parseInt(k.slice(5), 10);
            const it = SENDS[n - 1];
            if (!it || it.kind !== "lesson" || it.always_open) continue;
            const age = now - sentAt(k);
            if (age < 18 * 3600 || age > 24 * 3600) continue;     // the 18 to 24h band
            if (finished.has(it.slug) || !started.has(it.slug)) continue;
            const closesAt = sentAt(k) + DAILY_WINDOW_SEC;
            if (closesAt <= now) continue;                        // window already shut
            candidates.push({
              // Priority 3, not 5. This one has hours left on a real clock and
              // carries no pitch, so losing the day to cap (4) or a daily sales
              // trigger (4 to 6) would cost the reader a lesson they had already
              // started. It still yields to the pass countdown (1 and 2), which
              // is also deadline-bound and carries money.
              u, key: `daily-mid-rescue:${Math.floor(now / 86400)}`, template: "daily-mid-rescue", category: "progress", priority: 3,
              data: {
                first_name: u.display_name, lesson_title: it.course_title || titleFromSlug(it.slug),
                lesson_url: `${SITE}/${it.slug}.html`, course_title: it.course_title || "the course",
                step_num: 2, mins_left: Math.max(1, Math.round((closesAt - now) / 3600)),
                closes_line: fmtHour(closesAt),
              },
              why: `mid-lesson rescue on ${it.slug}, ${Math.round(age / 3600)}h in, window open`,
            });
            break;
          }
        }
      }

      // --- 2. daily-momentum (once ever) ------------------------------------
      if (!pro && !had("daily-momentum")) {
        let recent = 0;
        for (const k of dseqKeys) {
          const it = SENDS[parseInt(k.slice(5), 10) - 1];
          if (it && finished.has(it.slug) && now - sentAt(k) <= 7 * 86400) recent++;
        }
        // Or halfway through a flagship course, which is the certificate pull.
        let bestCourse: { title: string; pos: number; total: number; track: string | null } | null = null;
        const byCourse = new Map<string, { done: number; total: number; title: string; track: string | null }>();
        for (const it of SENDS) {
          if (it.kind !== "lesson" || !it.course) continue;
          const e = byCourse.get(it.course) ?? { done: 0, total: it.course_total ?? 0, title: it.course_title ?? it.course, track: it.track ?? null };
          if (finished.has(it.slug)) e.done++;
          byCourse.set(it.course, e);
        }
        for (const [, e] of byCourse) {
          if (e.total > 0 && e.done / e.total >= 0.5 && (!bestCourse || e.done > bestCourse.pos)) {
            bestCourse = { title: e.title, pos: e.done, total: e.total, track: e.track };
          }
        }
        if (recent >= 3 || bestCourse) {
          const c = bestCourse ?? { title: "your current course", pos: completedTotal, total: completedTotal, track: dominantTrack(u.id, keys, dailyDone) };
          candidates.push({
            u, key: "daily-momentum", template: "daily-momentum", category: "offers", priority: 6,
            data: {
              first_name: u.display_name, course_title: c.title, track_name: trackLabel(c.track),
              done_count: c.pos, total_count: c.total, remaining_count: Math.max(0, c.total - c.pos),
              offer_url: `${SITE}/pricing.html?src=daily-momentum`,
            },
            why: bestCourse ? `${c.pos}/${c.total} of ${c.title}` : `${recent} lessons finished in 7 days`,
          });
        }
      }

      // --- 3. daily-reopen (max 1 per 30d; replaces closed-shelf) -----------
      if (!pro) {
        const lastReopen = lastWithPrefix("daily-reopen");
        if ((!lastReopen || now - lastReopen > 30 * 86400) && completedTotal >= 1) {
          const closed: string[] = [];
          for (const k of dseqKeys) {
            const it = SENDS[parseInt(k.slice(5), 10) - 1];
            if (!it || it.kind !== "lesson" || it.always_open) continue;
            if (finished.has(it.slug)) continue;
            if (now - sentAt(k) > DAILY_WINDOW_SEC) closed.push(it.course_title || titleFromSlug(it.slug));
          }
          if (closed.length >= 3) {
            candidates.push({
              u, key: `daily-reopen:${Math.floor(now / 86400)}`, template: "daily-reopen", category: "offers", priority: 6,
              data: {
                first_name: u.display_name, closed_count: closed.length,
                lesson_list: closed.slice(0, 5).map((t) => `- ${t}`).join("\\n"),
                offer_url: `${SITE}/pricing.html?src=daily-reopen`,
              },
              why: `${closed.length} windows closed, ${completedTotal} finished`,
            });
          }
        }
      }

      // --- 4. daily-founder-offer (day 10 to 14, >= 2 finished, once ever) --
      if (!pro && !had("daily-founder-offer") && day >= 10 && day <= 14 && completedTotal >= 2) {
        const c = env.PADDLE_API_KEY
          ? await mintDailyCoupon(env, "founder", u.id, createPaddleDiscount, now)
          : { code: "DAILY23PREVIEW", expires_at: now + DAILY_COUPON_HOURS * 3600 };
        if (c) {
          candidates.push({
            u, key: "daily-founder-offer", template: "daily-founder-offer", category: "offers", priority: 4,
            data: {
              first_name: u.display_name, completed_total: completedTotal,
              track_name: trackLabel(dominantTrack(u.id, keys, dailyDone)),
              code: c.code, expires_line: fmtHour(c.expires_at),
              offer_url: `${SITE}/pricing.html?code=${encodeURIComponent(c.code)}&src=daily-founder&exp=${c.expires_at}`,
            },
            why: `day ${day}, ${completedTotal} finished, code ${c.code}`,
          });
        }
      }

      // --- 5. daily-expense-kit (day 16 to 18, once ever) -------------------
      if (!pro && !had("daily-expense-kit") && day >= 16 && day <= 18) {
        const sawPricing = sigs.some((x) => x.signal === "pricing_view");
        if (completedTotal >= 2 || sawPricing) {
          candidates.push({
            u, key: "daily-expense-kit", template: "daily-expense-kit", category: "offers", priority: 6,
            data: { first_name: u.display_name, pricing_url: `${SITE}/pricing.html?src=daily-expense` },
            why: `day ${day}, ${completedTotal} finished${sawPricing ? ", saw pricing" : ""}`,
          });
        }
      }

      // --- 6. daily-track-match (day 21, once ever) -------------------------
      if (!pro && !had("daily-track-match") && day >= 21 && day <= 23) {
        const track = dominantTrack(u.id, keys, dailyDone);
        const opened = sigs.filter((x) => x.signal === "lesson_start" || x.signal === "lesson_complete").length;
        if (track && (completedTotal >= 2 || opened >= 2)) {
          const label = trackLabel(track);
          candidates.push({
            u, key: "daily-track-match", template: "daily-track-match", category: "offers", priority: 6,
            data: {
              first_name: u.display_name, track_name: label,
              overview_url: `${SITE}/roadmap/v2/${ROADMAP_PAGE[track] ?? "data-analyst"}.html?src=daily-track-match`,
            },
            why: `day ${day}, dominant track ${track}`,
          });
        }
      }

      // --- 7. daily-objection-check (day 28, >= 4 finished, ZERO links) -----
      if (!pro && !had("daily-objection-check") && day >= 28 && day <= 30 && completedTotal >= 4) {
        candidates.push({
          u, key: "daily-objection-check", template: "daily-objection-check", category: "offers", priority: 6,
          data: { first_name: u.display_name, completed_total: completedTotal },
          why: `day ${day}, ${completedTotal} finished, still free`,
        });
      }

      // --- 8. pricing-browse (>= 2 views in 48h, no checkout, max 1 per 30d) -
      if (!pro) {
        const last = lastWithPrefix("pricing-browse");
        if (!last || now - last > 30 * 86400) {
          const views = sigs.filter((x) => x.signal === "pricing_view" && now - x.at <= 48 * 3600)
                            .sort((a, b) => a.at - b.at);
          if (views.length >= 2) {
            const second = views[1].at;
            const startedCheckout = sigs.some((x) => x.signal === "checkout_start" && x.at >= second);
            const sinceSecond = now - second;
            // 3 to 4h after the second view, per the playbook. The brain runs
            // hourly, so the band is widened by an hour to survive a skipped run.
            if (!startedCheckout && sinceSecond >= 3 * 3600 && sinceSecond <= 8 * 3600) {
              candidates.push({
                u, key: `pricing-browse:${Math.floor(now / 86400)}`, template: "pricing-browse", category: "offers", priority: 5,
                data: { first_name: u.display_name, pricing_url: `${SITE}/pricing.html?src=pricing-browse` },
                why: `${views.length} pricing views in 48h, no checkout`,
              });
            }
          }
        }
      }

      // --- 9. track-expansion (the one conversion email a PAYING member gets) -
      // A Single Track member hit a gate in a different track. KV tracks:<uid>
      // holds their one paid track; no key means All-Access, which has nothing
      // to expand into.
      if (pro) {
        const last = lastWithPrefix("track-expansion");
        if (!last || now - last > 60 * 86400) {
          const scope = await env.KV.get(`tracks:${u.id}`);
          const owned = (scope || "").split(",").map((x) => x.trim()).filter(Boolean);
          if (owned.length === 1) {
            const gate = sigs.find((x) =>
              (x.signal === "pro_wall_hit" || x.signal === "paywall_hit") &&
              now - x.at >= 4 * 3600 && now - x.at <= 12 * 3600 &&
              !!x.path && !!PRO_LESSON_TRACK[x.path] && PRO_LESSON_TRACK[x.path] !== owned[0]);
            if (gate && gate.path) {
              candidates.push({
                u, key: `track-expansion:${Math.floor(now / 86400)}`, template: "track-expansion", category: "offers", priority: 4,
                data: {
                  first_name: u.display_name,
                  current_track_name: trackLabel(owned[0]),
                  target_track_name: trackLabel(PRO_LESSON_TRACK[gate.path]),
                  billing_url: `${SITE}/pricing.html?src=track-expansion`,
                },
                why: `single-track ${owned[0]} hit a gate in ${PRO_LESSON_TRACK[gate.path]}`,
              });
            }
          }
        }
      }

      // --- 10. free-track-grad (once ever, 23% graduate code) ---------------
      // Finished the free foundation: every gated lesson of the New to R track
      // that this reader has been sent, or three flagship course openers.
      if (!pro && !had("free-track-grad") && completedTotal >= 3) {
        const openers = [...finished].filter((slug) => {
          const it = SENDS.find((x) => x.slug === slug);
          return !!it && it.course_pos === 1;
        }).length;
        const milestone = openers >= 3 ? "three course openers" : null;
        if (milestone) {
          const c = env.PADDLE_API_KEY
            ? await mintDailyCoupon(env, "grad", u.id, createPaddleDiscount, now)
            : { code: "GRAD23PREVIEW", expires_at: now + DAILY_COUPON_HOURS * 3600 };
          if (c) {
            candidates.push({
              u, key: "free-track-grad", template: "free-track-grad", category: "offers", priority: 4,
              data: {
                first_name: u.display_name, completed_milestone: milestone,
                recommended_track_name: trackLabel(dominantTrack(u.id, keys, dailyDone)),
                code: c.code, expires_line: fmtHour(c.expires_at),
                offer_url: `${SITE}/pricing.html?code=${encodeURIComponent(c.code)}&src=free-grad&exp=${c.expires_at}`,
              },
              why: `finished ${milestone}, code ${c.code}`,
            });
          }
        }
      }
    }
  }

  /* ---- the flagship daily series (nurture, DAILY; flag:daily-funnel) -------
   *
   * The 31-send, 8-week walk from Plans/01_email_and_nurture/daily-email-playbook.md.
   * It runs BESIDE the legacy mini-course sequence above rather than replacing
   * it, and the two never touch the same reader: a reader who already has seq:
   * rows and no dseq: rows stays on the legacy walk until it finishes, so the
   * windowed links already in their inbox keep working exactly as they did.
   * New readers, and anyone already on a dseq: row, walk the flagship series.
   *
   * The ledger key is dseq:N. The 48h window and the always-open first lesson
   * are enforced at the edge by _middleware.ts reading the same registry, so
   * the email and the page cannot disagree about what is open.
   */
  if (flags.dailyFunnel && dailyRun) {
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              u.email_optin_decided_at, u.nurture_paused_until
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_nurture = 1
       LIMIT 2000`,
    ).all<UserRow & { email_optin_decided_at: number | null; nurture_paused_until: number | null }>();

    for (const u of rows.results ?? []) {
      if (u.nurture_paused_until && u.nurture_paused_until > now) continue;
      const mine = ledger.get(u.id);
      const keys = [...(mine?.keys() ?? [])];
      const hasLegacy = keys.some((k) => k.startsWith("seq:"));
      const hasFlagship = keys.some((k) => k.startsWith("dseq:"));
      // A reader mid-way through the legacy walk is left on it. Moving them
      // would restart their series from lesson one and strand every link they
      // already have.
      if (hasLegacy && !hasFlagship) continue;

      const nextSend = nextSendFrom(keys);
      let firstSentAt = 0, lastSentAt = 0;
      for (const [k, at] of mine ?? []) {
        if (!k.startsWith("dseq:")) continue;
        if (at > lastSentAt) lastSentAt = at;
        if (!firstSentAt || at < firstSentAt) firstSentAt = at;
      }
      // Their series start: the first flagship send once they have had one,
      // otherwise the day they opted in, otherwise the day the account was
      // made. Derived rather than stored, so none of this needed a migration.
      const startedAt = firstSentAt || u.email_optin_decided_at || u.created_at;

      if (nextSend > LAST_SEND) {
        // Week 9 and on: one spotlight a week, Tuesday, for readers who are
        // still engaged and still free. A Pro reader has the whole catalogue
        // already, so the taper would be noise.
        if (isPro(u, now)) continue;
        const t = taperDue({ nowSec: now, seriesStartedAt: startedAt, lastSentAt });
        if (!t.due) continue;
        // Their dominant track, inferred from the flagship lessons they
        // actually finished; null simply means the pool is walked in catalogue
        // order rather than theirs.
        const pick = taperPick(dominantTrack(u.id, keys, dailyDone), keys);
        if (!pick) continue;
        candidates.push({
          u, key: `dtaper:${pick.slug}`, template: "daily-taper", category: "nurture", priority: 9,
          data: {
            first_name: u.display_name,
            lesson_title: pick.title,
            lesson_url: `${SITE}/${pick.slug}.html`,
            track_name: trackLabel(pick.track),
          },
          why: `${t.reason}, spotlight ${pick.slug}`,
        });
        continue;
      }

      const verdict = sendDue({ nextSend, nowSec: now, lastSentAt, seriesStartedAt: startedAt });
      if (!verdict.due) continue;
      const item = SENDS[nextSend - 1];
      candidates.push({
        u, key: dailyKeyFor(nextSend), template: `dseq:${nextSend}`, category: "nurture", priority: 8,
        data: {
          first_name: u.display_name,
          seq_day: nextSend,
          minutes_line: minutesLineFor(nextSend),
          lesson_title: item.course_title,
        },
        why: `flagship send ${nextSend} (${item.kind}), ${verdict.reason}`,
      });
    }
  }

  /* ---- the silence ladder (nurture, DAILY; flag:quiet-probe).
   *
   * A reader who stops opening used to get one question, once, ever. Ignore
   * it and the lessons kept arriving indefinitely: 31 opted-in readers had
   * received lessons and never opened a single one. That is pointless for
   * them and it is the thing that decides whether anyone else's email reaches
   * an inbox at all, because a list full of never-opened mail is what a spam
   * filter reads as a list worth distrusting.
   *
   * So the question repeats, and then it ends:
   *
   *   15 unopened lessons -> "should I pause these?"
   *   30 unopened         -> the same question again
   *   45 unopened         -> a final notice saying they stop
   *   then                -> they stop, with one click to bring them back
   *
   * At one lesson a day, six days a week, that is first contact after about
   * two and a half weeks of silence, and quiet after about seven and a half.
   * Three emails over nearly two months is not nagging.
   *
   * The count is the UNBROKEN run of unopened lessons, newest first, so a
   * single open anywhere resets the whole ladder to zero and a reader who
   * comes back is never chased. Opens are read from the pixel and click rows
   * over 180 days, which has to be longer than the ladder itself or an open
   * at the start of it would scroll out of the window and be miscounted as
   * silence. ------------------------------------------------------------- */
  if (flags.seq && dailyRun && (await env.KV.get("flag:quiet-probe")) === "on") {
    // 5 unopened, not 15 (playbook Sections 2 and 3). The old rung was written
    // for a six-a-week cadence, where 15 unopened was two and a half weeks of
    // silence. The flagship series settles at three a week, so 15 would be five
    // weeks of mailing someone who has stopped reading, which is the exact
    // thing that decides whether anyone else's mail reaches an inbox. At three
    // a week, 5 unopened is a little under a fortnight: close to what the old
    // number meant in time, and far less in wasted sends.
    const QUIET_STEP = flags.dailyFunnel ? 5 : 15;
    const PARK_SECONDS = 3650 * 86400;
    /* The rung drops from 15 to 5 the moment flag:daily-funnel goes on, and
     * every reader already sitting between those two numbers becomes eligible
     * in the SAME run. Measured on the 2026-12-24 dry run: about 66 of them,
     * holding 6 to 43 unopened emails each.
     *
     * That is a backlog release, not a steady state, and it is the worst
     * possible shape to hand a mailbox provider: 66 messages in one hour to
     * the least engaged addresses on the list, which are also the ones most
     * likely to be dead, to bounce, or to hit "spam". The steady state after
     * the backlog drains is a handful a day.
     *
     * So the ladder is rationed, worst silence first. The backlog drains in
     * about five days instead of one hour, the order is deterministic, and it
     * is self-draining: sending quiet-probe:1 moves that reader onto a rung
     * that needs twice the silence, so they leave the queue rather than
     * sitting at the front of it.
     *
     * Parking is NOT capped. It sends nothing, so it costs no reputation, and
     * capping it would keep people on a list they have stopped reading. */
    const QUIET_MAX_PER_RUN = 15;
    const quietCands: Array<{ c: Candidate; unopened: number }> = [];
    const engagedKeys = new Set<string>();
    const ev = (await env.DB.prepare(
      `SELECT DISTINCT user_id, email_key FROM email_events
       WHERE event IN ('open','click') AND (email_key LIKE 'seq:%' OR email_key LIKE 'dseq:%') AND at >= ?1`,
    ).bind(now - 180 * 86400).all<{ user_id: string; email_key: string }>()).results ?? [];
    for (const r of ev) engagedKeys.add(`${r.user_id}|${r.email_key}`);
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress,
              u.nurture_paused_until
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_nurture = 1
       LIMIT 2000`,
    ).all<UserRow & { nurture_paused_until: number | null }>();
    for (const u of rows.results ?? []) {
      if (u.nurture_paused_until && u.nurture_paused_until > now) continue;
      const mine = ledger.get(u.id);
      const seqSends: Array<{ key: string; at: number }> = [];
      // Both series count toward the same ladder. A reader who ignored ten
      // legacy lessons and then five flagship ones has ignored fifteen, and
      // counting only one namespace would reset their silence to zero the day
      // they were moved across.
      for (const [k, at] of mine ?? []) if (k.startsWith("seq:") || k.startsWith("dseq:")) seqSends.push({ key: k, at });
      if (seqSends.length < QUIET_STEP) continue;
      seqSends.sort((a, b) => b.at - a.at);
      // give the newest lesson a day to be opened before counting it against them
      if (now - seqSends[0].at < 20 * 3600) continue;
      let unopened = 0;
      for (const s of seqSends) {
        if (engagedKeys.has(`${u.id}|${s.key}`)) break;
        unopened += 1;
      }
      if (unopened < QUIET_STEP) continue;

      /* Which rung are they on? The legacy `quiet-probe` key counts as the
         first question, so the 96 readers who already had it are not asked
         the same thing twice. */
      const asked1 = !!(mine?.has("quiet-probe") || mine?.has("quiet-probe:1"));
      const asked2 = !!mine?.has("quiet-probe:2");
      const toldLast = !!mine?.has("quiet-last-call");

      const sig = await userSig(env, u.id);
      if (!sig) continue;
      const base = `${SITE}/api/email/pause?u=${encodeURIComponent(u.id)}&t=${sig}`;

      if (toldLast) {
        /* They were warned and still have not opened anything. Stop. Consent
           is untouched: they never withdrew it, so this parks the series
           rather than opting them out, and the keep link below clears the
           park and resumes them exactly where they left off. Being parked
           excludes them from every block above, this one included, so it
           happens once.

           This is the one rung that is a state change rather than an email,
           so unlike the rest of candidate collection it has to respect the
           dry run: without this guard, opening the admin preview would park
           people for real. */
        if (!execute) {
          decisions.push({
            user_id: u.id, email: u.email, key: "quiet-stopped", template: "-",
            category: "nurture", action: "would_send",
            reason: `[dry-run] would stop the series: ${unopened} unopened after the final notice`,
          });
          continue;
        }
        try {
          await env.DB.prepare("UPDATE users SET nurture_paused_until = ?1 WHERE id = ?2")
            .bind(now + PARK_SECONDS, u.id).run();
          await env.DB.prepare(
            `INSERT INTO email_events (user_id, email, email_key, event, at, meta)
             VALUES (?1, ?2, 'quiet-stopped', 'pause', ?3, ?4)`,
          ).bind(u.id, u.email, now, `${unopened} unopened after the final notice`).run();
        } catch { /* try again tomorrow */ }
        continue;
      }

      if (asked2 && unopened >= 3 * QUIET_STEP) {
        quietCands.push({ unopened, c: {
          u, key: "quiet-last-call", template: "quiet-last-call", category: "nurture", priority: 7,
          data: { first_name: u.display_name, keep_url: `${base}&d=0` },
          why: `${unopened} lesson emails unopened, final notice`,
        } });
      } else if (asked1 && !asked2 && unopened >= 2 * QUIET_STEP) {
        quietCands.push({ unopened, c: {
          u, key: "quiet-probe:2", template: "quiet-probe", category: "nurture", priority: 7,
          data: {
            first_name: u.display_name,
            pause_url: `${base}&d=14`,
            keep_url: `${base}&d=0`,
          },
          why: `${unopened} lesson emails unopened, asking a second time`,
        } });
      } else if (!asked1) {
        quietCands.push({ unopened, c: {
          u, key: "quiet-probe:1", template: "quiet-probe", category: "nurture", priority: 7,
          data: {
            first_name: u.display_name,
            pause_url: `${base}&d=14`,
            keep_url: `${base}&d=0`,
          },
          why: `${unopened} lesson emails unopened`,
        } });
      }
    }

    /* Longest silence first, then oldest account, so the order is total and a
     * run is reproducible rather than dependent on how D1 returned the rows. */
    quietCands.sort((a, b) => (b.unopened - a.unopened) || (a.c.u.created_at - b.c.u.created_at));
    for (const q of quietCands.slice(0, QUIET_MAX_PER_RUN)) candidates.push(q.c);
    for (const q of quietCands.slice(QUIET_MAX_PER_RUN)) {
      decisions.push({
        user_id: q.c.u.id, email: q.c.u.email, key: q.c.key, template: q.c.template,
        category: q.c.category, action: "skipped",
        reason: `quiet ladder rationed: ${quietCands.length} due, ${QUIET_MAX_PER_RUN} a run, ${q.unopened} unopened so this one waits`,
      });
    }
  }

  // ---- daily-series invitation (nurture, DAILY; one-time per user, gated
  // on flag:invite-series). Capped per run so the base is invited over
  // several daily runs - a deliberate deliverability warmup ramp. The
  // sent_emails key doubles as the once-only guard. --------------------------
  if (dailyRun && (await env.KV.get("flag:invite-series")) === "on") {
    // 60/run keeps the whole daily run inside the Workers subrequest budget
    // (the 2026-08-25 run at 150 blew the free plan's 50-cap mid-send) and
    // doubles as a gentler deliverability ramp: the base is invited in ~9 runs.
    const INVITE_CAP = 60;
    const rows = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, u.pro_until,
              u.signup_gate, u.signup_slug, u.email_status, u.email_progress
       FROM users u
       WHERE u.deleted_at IS NULL AND u.email_progress = 1 AND u.email_nurture = 0
         AND (u.email_status IS NULL OR u.email_status = 'ok')
         AND NOT EXISTS (SELECT 1 FROM sent_emails s
                         WHERE s.user_id = u.id AND s.email_key = 'invite-series')
       ORDER BY u.created_at
       LIMIT ${INVITE_CAP}`,
    ).all<UserRow>();
    for (const u of rows.results ?? []) {
      const sig = await userSig(env, u.id);
      if (!sig) continue;
      candidates.push({
        u, key: "invite-series", template: "invite-series", category: "nurture", priority: 6,
        data: {
          first_name: u.display_name,
          join_url: `${SITE}/api/email/join-series?u=${encodeURIComponent(u.id)}&t=${sig}`,
        },
        why: "one-time invitation to the daily lesson series",
      });
    }
  }

  /* ---- write down what the day owes, BEFORE anything is sent.
   *
   * The starvation on 2026-10-03 went unnoticed for weeks because nothing
   * compared what was due against what went out: 242 readers were owed a
   * lesson, 99 got one, and no record of the first number existed anywhere.
   * The daily digest now reports both, which is what makes any future
   * divergence loud regardless of its cause.
   *
   * Recorded here rather than at the end so it survives a run that is cut
   * off, which is exactly the case worth reporting. First write of the day
   * wins: the catch-up runs after 13:00 see a shorter list and must not
   * overwrite the day's total. ------------------------------------------- */
  if (dailyRun && execute) {
    const owedKey = `brain-owed:${dayStamp}`;
    try {
      if (!(await env.KV.get(owedKey))) {
        const owed = new Set(
          candidates.filter((c) => c.key.startsWith("seq:")).map((c) => c.u.id),
        ).size;
        await env.KV.put(owedKey, String(owed), { expirationTtl: 14 * 86400 });
      }
    } catch { /* the digest reports "not recorded" rather than a wrong number */ }
  }

  // ---- arbitrate + send ---------------------------------------------------
  const byUser = new Map<string, Candidate[]>();
  for (const c of candidates) {
    if (!byUser.has(c.u.id)) byUser.set(c.u.id, []);
    (byUser.get(c.u.id) as Candidate[]).push(c);
  }

  // Serve the longest-waiting reader first. A Map iterates in insertion order,
  // which here was the order the database happened to return rows in, so the
  // same prefix of the list was served every single day and everyone past the
  // cut-off waited forever. Ordering by who was last written to means a run
  // that only gets through part of the list still gets through the part that
  // has waited longest, and the queue rotates instead of starving. Account mail
  // (welcome, receipts) is time-critical and keeps the front of the queue.
  // Transactional mail does not count as having been served. A reader who
  // signed up on Thursday, got their welcome on Thursday and has still never
  // had a lesson has waited longer FOR A LESSON than someone who had one on
  // Monday, and counting the welcome against them put them behind that person.
  // The one-a-day rule already discounts welcome for the same reason.
  const TRANSACTIONAL = new Set(["welcome", "flip"]);
  const lastTouch = (uid: string): number => {
    let m = 0;
    for (const [k, at] of ledger.get(uid) ?? []) {
      if (TRANSACTIONAL.has(k)) continue;
      if (at > m) m = at;
    }
    return m;
  };
  const queue = [...byUser.keys()].sort((a, b) => {
    const aAcct = (byUser.get(a) as Candidate[]).some((c) => c.category === "account") ? 0 : 1;
    const bAcct = (byUser.get(b) as Candidate[]).some((c) => c.category === "account") ? 0 : 1;
    if (aAcct !== bAcct) return aAcct - bAcct;
    return lastTouch(a) - lastTouch(b);
  });

  // The same lesson copy serves every reader on that lesson, and the same
  // override serves every reader on that template, but both were being fetched
  // from KV once per send: ~240 round trips a day on the critical path of a run
  // that is racing a wall-clock limit. Fetch each one once per run instead.
  const copyCache = new Map<string, unknown>();
  const seqCopyCache = new Map<number, Awaited<ReturnType<typeof getSeqCopy>>>();
  const dailyCopyCache = new Map<number, Awaited<ReturnType<typeof getDailyCopy>>>();

  // Yield before the platform cuts us off. The daily run had grown long enough
  // to be killed in mid-loop, and an abrupt kill is not free: the ledger row is
  // written before the send, so the reader being processed at that moment is
  // recorded as having had their lesson and never receives it. Stopping on our
  // own clock turns that into a clean hand-off. The budget is set well inside
  // the request limit, and the hours after 13:00 continue the batch, so this
  // costs nothing but the wait.
  const RUN_BUDGET_MS = 60_000;
  const startedAt = Date.now();
  let yielded = false;

  let sends = 0;
  for (const userId of queue) {
    const list = byUser.get(userId) as Candidate[];
    const u = list[0].u;
    if (u.email_status === "bounced" || u.email_status === "complained") {
      decisions.push({ user_id: userId, email: u.email, key: "-", template: "-", category: "account", action: "skipped", reason: `suppressed: ${u.email_status}` });
      continue;
    }
    /* Checked here rather than in each block so every email the engine can
     * send inherits it, and so a dry run names the row instead of the owner
     * finding it in a bounce report. */
    if (!mailable(u.email)) {
      decisions.push({ user_id: userId, email: u.email, key: "-", template: "-", category: "account", action: "skipped", reason: "unmailable address: fails the shape check, every send would bounce" });
      continue;
    }
    // Ledger dedupe (covers re-runs inside a day too).
    const pending: Candidate[] = [];
    const userLedger = ledger.get(userId);
    for (const c of list) {
      if (!userLedger?.has(c.key)) pending.push(c);
    }
    if (!pending.length) continue;

    // Consent per category (account always passes; offers arc is
    // service-adjacent per plan s4 and sends; progress honors the toggle).
    const allowed = pending.filter((c) =>
      c.category === "account" ? true :
      c.category === "progress" ? u.email_progress === 1 :
      c.category === "nurture" ? true : // sender already filtered on email_nurture=1
      true,
    );
    for (const c of pending.filter((x) => !allowed.includes(x))) {
      decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: "consent: progress opted out" });
    }
    if (!allowed.length) continue;
    let allowedCands: Candidate[] = allowed;

    // ---- guardrail 2: Pro suppression ------------------------------------
    // Checked here rather than in each block so an upgrade that lands between a
    // block queueing a candidate and the send loop reaching it still stops the
    // email. The ledger dedupe above cannot do this: nothing was sent, so there
    // is no row to dedupe against.
    const pro = isPro(u, now);
    if (pro) {
      const blocked = allowedCands.filter((c) => CONVERSION_KEYS.has(c.template) && !PRO_ALLOWED.has(c.template));
      for (const c of blocked) {
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: "pro: conversion triggers suppressed on upgrade" });
      }
      allowedCands = allowedCands.filter((c) => !blocked.includes(c));
      if (!allowedCands.length) continue;
    }

    // ---- guardrail 1: one conversion email every 5 days -------------------
    // Measured from the last conversion email actually SENT, read off the same
    // ledger snapshot, so no extra query. A reader can still receive a lesson
    // or a welcome inside the window; only selling is rationed.
    const convCands = allowedCands.filter((c) => COOLDOWN_KEYS.has(c.template) && !COOLDOWN_EXEMPT.has(c.template));
    if (convCands.length) {
      let lastConv = 0;
      let lastConvKey = "";
      for (const [k, at] of userLedger ?? []) {
        const base = k.includes(":") ? k.slice(0, k.indexOf(":")) : k;
        if ((COOLDOWN_KEYS.has(k) || COOLDOWN_KEYS.has(base)) && !COOLDOWN_EXEMPT.has(base) && at > lastConv) {
          lastConv = at; lastConvKey = k;
        }
      }
      if (lastConv && now - lastConv < CONVERSION_COOLDOWN_DAYS * 86400) {
        const daysAgo = Math.floor((now - lastConv) / 86400);
        for (const c of convCands) {
          decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: `conversion cooldown: ${lastConvKey} sent ${daysAgo}d ago, limit 1 per ${CONVERSION_COOLDOWN_DAYS}d` });
        }
        allowedCands = allowedCands.filter((c) => !convCands.includes(c));
        if (!allowedCands.length) continue;
      }
    }

    // One non-account email per user per day; account emails ride along free.
    const accountMails = allowedCands.filter((c) => c.category === "account");
    let others = allowedCands.filter((c) => c.category !== "account").sort((a, b) => a.priority - b.priority);
    if (others.length) {
      let sentTodayKey: string | null = null;
      if (userLedger) {
        for (const [k, at] of userLedger) {
          if (k !== "welcome" && at >= dayStart) { sentTodayKey = k; break; }
        }
      }
      if (sentTodayKey) {
        for (const c of others) decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: `one-a-day: ${sentTodayKey} already sent today` });
        others = [];
      } else {
        for (const c of others.slice(1)) decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: `lost arbitration to ${others[0].key}` });
        others = others.slice(0, 1);
      }
    }

    for (const c of [...accountMails, ...others]) {
      if (sends >= MAX_SENDS_PER_RUN || Date.now() - startedAt > RUN_BUDGET_MS) {
        yielded = true;
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "skipped", reason: sends >= MAX_SENDS_PER_RUN ? "run send cap reached; a later run continues the batch" : "run time budget reached; a later run continues the batch" });
        continue;
      }
      const devBlocked = !live && !allow.has((u.email || "").toLowerCase());
      if (!execute) {
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: devBlocked ? "would_send" : "sent", reason: `[dry-run] ${c.why}` });
        continue;
      }
      if (devBlocked) {
        // One simulation row per (user, key) per day - the hourly heartbeat
        // would otherwise re-log the same pending users 24x and drown the
        // dashboard in duplicates.
        const already = await env.DB.prepare(
          "SELECT 1 AS x FROM email_events WHERE user_id = ?1 AND email_key = ?2 AND event = 'would_send' AND at >= ?3 LIMIT 1",
        ).bind(userId, c.key, dayStart).first<{ x: number }>();
        if (!already) {
          await env.DB.prepare(
            "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, 'would_send', ?4, ?5)",
          ).bind(userId, u.email, c.key, now, c.why).run();
        }
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "would_send", reason: `dev mode: ${c.why}` });
        continue;
      }
      // Ledger BEFORE send: a crash between the two loses one email, never
      // doubles it. Send failure rolls the row back, best effort.
      const ins = await env.DB.prepare(
        "INSERT OR IGNORE INTO sent_emails (user_id, email_key, sent_at) VALUES (?1, ?2, ?3)",
      ).bind(userId, c.key, now).run();
      if ((ins.meta?.changes ?? 0) === 0) continue; // raced by another run
      // One signature per user, not two: the unsubscribe link and the tracking
      // token are the same HMAC, and it was being computed twice per send.
      const sig = await userSig(env, userId);
      c.data.unsubscribe_url = sig
        ? `${SITE}/api/email/unsubscribe?u=${encodeURIComponent(userId)}&t=${sig}&k=${encodeURIComponent(c.key)}`
        : undefined;
      if (sig) c.data.track = { uid: userId, sig, key: c.key };
      let r: ReturnType<typeof renderEmail>;
      if (c.template.startsWith("seq:")) {
        const seqN = parseInt(c.template.slice(4), 10);
        const dest = seqUrl(seqN, userId, sig);
        if (!seqCopyCache.has(seqN)) seqCopyCache.set(seqN, await getSeqCopy(env.KV, seqN));
        const copy = seqCopyCache.get(seqN) ?? null;
        if (sig) {
          const vb = `${SITE}/api/email/vote?u=${encodeURIComponent(userId)}&k=${encodeURIComponent(c.key)}&t=${sig}&v=`;
          c.data.vote_up_url = vb + "up";
          c.data.vote_down_url = vb + "down";
        }
        r = dest ? renderSeqEmail(seqN, dest, c.data, copy) : null;
      } else if (c.template.startsWith("dseq:")) {
        // The flagship series. Same two-step shape as the legacy walk above:
        // a signed URL so the click works signed-out, and a per-send KV copy
        // override fetched once per run rather than once per reader.
        const sendN = parseInt(c.template.slice(5), 10);
        const dest = dailyUrl(sendN, userId, sig);
        if (!dailyCopyCache.has(sendN)) dailyCopyCache.set(sendN, await getDailyCopy(env.KV, sendN));
        const copy = dailyCopyCache.get(sendN) ?? null;
        if (sig) {
          const vb = `${SITE}/api/email/vote?u=${encodeURIComponent(userId)}&k=${encodeURIComponent(c.key)}&t=${sig}&v=`;
          c.data.vote_up_url = vb + "up";
          c.data.vote_down_url = vb + "down";
        }
        r = dest ? renderDailyEmail(sendN, dest, c.data, copy) : null;
      } else {
        if (!copyCache.has(c.template)) {
          let o: unknown = null;
          try {
            const raw = await env.KV.get(`emailcopy:${c.template}`);
            if (raw) o = JSON.parse(raw);
          } catch { /* default */ }
          copyCache.set(c.template, o);
        }
        r = renderEmail(c.template, c.data, copyCache.get(c.template) as never);
      }
      if (!r) {
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "error", reason: "no template" });
        continue;
      }
      const res = await sendMail(env, {
        to: { email: u.email, name: u.display_name || undefined },
        subject: r.subject, htmlBody: r.html, textBody: r.text,
        ...senderFor(r.category),
      });
      if (res.ok) {
        sends += 1;
        await env.DB.prepare(
          "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, 'sent', ?4, ?5)",
        ).bind(userId, u.email, c.key, now, c.why).run();
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "sent", reason: c.why });
      } else {
        await env.DB.prepare("DELETE FROM sent_emails WHERE user_id = ?1 AND email_key = ?2").bind(userId, c.key).run();
        await env.DB.prepare(
          "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, 'error', ?4, ?5)",
        ).bind(userId, u.email, c.key, now, (res.error || String(res.status)).slice(0, 180)).run();
        decisions.push({ user_id: userId, email: u.email, key: c.key, template: c.template, category: c.category, action: "error", reason: res.error || `status ${res.status}` });
      }
    }
  }

  // Reaching this line is the proof the whole list was worked through, so the
  // later hours of the day can stand down. A run that is cut off never gets
  // here, which is exactly when the later hours should pick the batch up.
  if (dailyRun && execute && !yielded) {
    try { await env.KV.put(doneKey, "done", { expirationTtl: 3 * 86400 }); } catch { /* retry next hour */ }
  }
  return { ran: true, mode: live ? "live" : "development", daily_run: dailyRun, decisions };
}
