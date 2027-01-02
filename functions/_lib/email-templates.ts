// Lifecycle email templates. Bodies are the copy SSOT verbatim:
// Plans/01_email_and_nurture/email-copy-book.md - edit copy THERE first, then
// mirror here.
//
// Voice pass v2 (2026-08-13, owner feedback): these render as PLAIN PERSONAL
// NOTES, not marketing mail. No card chrome, no logo header, no button - a
// short note from a person (Akshay or Guyen, below) with inline links, exactly what a human
// would send from their mail client. That is both the voice fix and the
// Gmail-Promotions fix: buttons, benefit bullets, and branded shells are what
// the tab classifier keys on. The styled emailShell stays in use for receipts
// and fulfilment only.
//
// Token rule (P3): a line whose data is missing is DROPPED, never faked.

import lifecycleJson from "../_data/lifecycle-emails.json";
import tracksJson from "../_data/tracks.json";
import { DEFAULT_OFFER } from "./offer";

export type EmailCategory = "account" | "progress" | "nurture" | "offers";

// The two people these emails come from (owner, 2026-10-18): Akshay sends the
// lessons and the knowledge, Guyen looks after buying and support. So every
// "offers" email (the pass arc, the wall note, price alerts, closed lessons),
// cart recovery and the contact centre come from Guyen; daily lessons,
// nurture, welcomes and account notes from Akshay. Each mailbox is a
// Cloudflare Email Routing rule; the catch-all DROPS any other address, so a
// new sender needs its rule before it sends, or replies vanish.
export const SENDER = { email: "akshay@r-statistics.co", name: "Akshay from r-statistics.co" };
export const REPLY_TO = { email: "akshay@r-statistics.co", name: "Akshay" };
export const SALES_SENDER = { email: "guyenmai@r-statistics.co", name: "Guyen from r-statistics.co" };
export const SALES_REPLY_TO = { email: "guyenmai@r-statistics.co", name: "Guyen" };

// ONE sender for every non-receipt email (owner, playbook Section 3). Gmail
// scores Primary Tab placement per (sender, recipient) relationship, so the
// old Akshay/Guyen split reset that trust on exactly the offers and cart
// recovery that most needed the Primary Tab. The category argument stays in
// the signature because every call site passes it and the footer reason still
// varies by category; it simply no longer picks a mailbox.
//
// Operational consequence, deliberate: replies to offers and cart recovery now
// land in akshay@ instead of guyenmai@. Both mailboxes keep their Cloudflare
// Email Routing rules, so nothing bounces, and SALES_SENDER stays exported for
// the contact centre, which is a human conversation rather than a broadcast.
export function senderFor(_category: EmailCategory): { from: typeof SENDER; replyTo: typeof REPLY_TO } {
  return { from: SENDER, replyTo: REPLY_TO };
}

export interface RenderedEmail {
  subject: string;
  preheader: string;
  text: string;
  html: string;
  category: EmailCategory;
  reason: string; // footer transparency line, without the prefix
}

export interface TemplateData {
  first_name?: string | null;
  pass_end_date?: string;      // "Sep 8"
  hub_url?: string;            // taster hub (1a)
  hub_name?: string;
  course_title?: string;       // 1b
  next_lesson_url?: string;    // falls back to the DA roadmap
  reset_date?: string;         // cap-hit
  change_date?: string;        // lifeprice-*: the day Lifetime goes up
  last_day?: string;           // lifeprice-*: the day before it
  join_url?: string;           // invite-series one-click opt-in (signed)
  unsubscribe_url?: string;    // one-click, HMAC-signed
  // Daily lesson series (nurture.ts): which day of the user's own walk this
  // send is (1 = first lesson). Drives the first-two-weeks footer vote and the
  // reply-as-data postscript; NOT the seq number, so reorders keep it honest.
  seq_day?: number;
  vote_up_url?: string;
  vote_down_url?: string;
  // Price-alert flow (pricealerts.ts)
  code?: string;
  offer_url?: string;
  expires_line?: string;
  percent?: string;            // the discount, from KV offer:config

  /* The four "when do you want to start?" fields (today_url, week_url,
     month_url, someday_url) were removed on 2026-12-23 with the question that
     used them. renew_url stays: alert-closed still offers "tell me next time". */
  confirm_url?: string;        // the one link in alert-verify
  closing_line?: string;       // alert-reoffer: whether another one follows
  renew_url?: string;
  // Quiet-five-days probe (brain.ts)
  pause_url?: string;
  keep_url?: string;
  // Data Analyst pass coupon (pass-27, and the optional lines on pass-30/31)
  coupon_code?: string;
  coupon_expiry?: string;
  coupon_line?: string;
  coupon_last_call?: string;
  // Wall follow-up (3e)
  lesson_title?: string;
  track_name?: string;
  // The wall email answers "what is behind it" with the track's own numbers
  // and syllabus rather than adjectives. Both are derived in brain.ts from
  // pro-lessons.json, the same file the gate uses, so they cannot drift from
  // what the reader actually hit.
  locked_count?: number;
  track_topics?: string;
  lesson_url?: string;
  // Per-recipient tracking context (brain fills it): the same HMAC signature
  // as the unsubscribe link. When present, the HTML body gets the open pixel
  // and every link routes through /api/email/click so opens/clicks attribute
  // to the exact email_key. Text bodies keep direct links.
  track?: { uid: string; sig: string; key: string };
  free_url?: string;           // alert-unsure: the free way to judge it
  closed_count?: number | string;  // closed-shelf: how many shut on them
  lesson_list?: string;
  // ---- flagship daily funnel (playbook Sections 5 and 5B) ----------------
  step_num?: number;            // where the reader stopped inside a daily lesson
  mins_left?: number;           // hours left on the 48h window, rendered as minutes of work
  closes_line?: string;         // "Thursday, 18 December, 1:00 PM UTC"
  done_count?: number;          // lessons finished in the course this email is about
  total_count?: number;
  remaining_count?: number;
  completed_total?: number;     // lessons finished across the whole daily series
  overview_url?: string;        // the track roadmap
  pricing_url?: string;
  billing_url?: string;
  checkout_url?: string;
  hours_left?: number;          // cart recovery touch 3
  current_track_name?: string;  // track-expansion: the track they already paid for
  target_track_name?: string;   // track-expansion: the one they just hit a gate in
  recommended_track_name?: string;
  completed_milestone?: string; // free-track-grad: what they just finished
  minutes_line?: string;        // "About 12 minutes." or empty, never invented
  track_count?: number;         // how many tracks actually carry lessons        // closed-shelf: a few of their titles
}

const SITE = "https://r-statistics.co";
const PREFS_URL = `${SITE}/account.html#emails`;

function utm(url: string, key: string): string {
  const abs = url.startsWith("http") ? url : SITE + (url.startsWith("/") ? url : "/" + url);
  return `${abs}${abs.includes("?") ? "&" : "?"}utm_source=email&utm_campaign=${encodeURIComponent(key)}`;
}


function trackUrl(d: TemplateData, url: string): string {
  if (!d.track) return url;
  const abs = url.startsWith("http") ? url : SITE + (url.startsWith("/") ? url : "/" + url);
  return `${SITE}/api/email/click?u=${encodeURIComponent(d.track.uid)}&k=${encodeURIComponent(d.track.key)}&t=${d.track.sig}&to=${encodeURIComponent(abs)}`;
}

function openPixel(d: TemplateData): string {
  if (!d.track) return "";
  return `<img src="${SITE}/api/email/open?u=${encodeURIComponent(d.track.uid)}&k=${encodeURIComponent(d.track.key)}&t=${d.track.sig}" width="1" height="1" alt="" style="display:block;border:0">`;
}

// Text footer. Account emails carry no unsubscribe (they are the service);
// everything else gets reason + preferences + one-click unsubscribe.
function footerText(category: EmailCategory, reason: string, d: TemplateData): string {
  if (category === "account") return "";
  const unsub = d.unsubscribe_url ? ` | Unsubscribe: ${d.unsubscribe_url}` : "";
  return `\n\n--\nYou get this because ${reason}.\nEmail preferences: ${PREFS_URL}${unsub}`;
}

function footerHtml(category: EmailCategory, reason: string, d: TemplateData): string {
  if (category === "account") return "";
  const unsub = d.unsubscribe_url
    ? ` &middot; <a href="${d.unsubscribe_url}" style="color:#8a8f98">Unsubscribe</a>`
    : "";
  return `<p style="margin:28px 0 0;font-size:12px;color:#8a8f98">You get this because ${reason}.<br>` +
    `<a href="${PREFS_URL}" style="color:#8a8f98">Email preferences</a>${unsub}</p>`;
}

// The plain personal-note wrapper. Deliberately looks like a human email:
// default-ish font stack, no card, no header, links inline, nothing branded.
function personalShell(preheader: string, contentHtml: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#ffffff">
<div style="display:none;max-height:0;overflow:hidden">${preheader}</div>
<div style="max-width:560px;padding:8px 16px;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a1d23">
${contentHtml}
</div>
</body></html>`;
}

// Side-effect links (a vote, a pause, an intent answer) are the user's answer,
// not a visit: they bypass the click tracker so they never inflate CTR.
function isAnswerLink(url: string): boolean {
  return /\/api\/email\/(vote|pause|intent)\?/.test(url) || /\/api\/price-alert\/stop\?/.test(url);
}

function toHtmlParas(text: string, d: TemplateData): string {
  // Plain paragraphs; a [label -> url] line becomes a plain inline link.
  return text.split(/\n\n+/).map((p) => {
    const m = p.match(/^\[(.+?) -> (.+?)\]$/);
    if (m) return `<p style="margin:0 0 16px"><a href="${isAnswerLink(m[2]) ? m[2] : trackUrl(d, m[2])}" style="color:#2056d2">${m[1]}</a></p>`;
    return `<p style="margin:0 0 16px">${p.replace(/\n/g, "<br>")}</p>`;
  }).join("");
}

export function renderPersonalNote(args: {
  key: string; category: EmailCategory; reason: string;
  subject: string; preheader: string; body: string; data: TemplateData;
}): RenderedEmail {
  return assemble(args);
}

function assemble(args: {
  key: string; category: EmailCategory; reason: string;
  subject: string; preheader: string; body: string; data: TemplateData;
}): RenderedEmail {
  const text = args.body + footerText(args.category, args.reason, args.data);
  const html = personalShell(
    args.preheader,
    toHtmlParas(args.body, args.data) + footerHtml(args.category, args.reason, args.data) + openPixel(args.data),
  );
  return { subject: args.subject, preheader: args.preheader, text, html, category: args.category, reason: args.reason };
}

// ------------------------------------------------------------------
// Lifecycle templates, data-driven (editable from the dashboard).
// Copy: _data/lifecycle-emails.json (KV override emailcopy:<key> beats it).
// Every token resolves via fills() with a safe fallback, so an edited body
// can never render an empty hole; link tokens are utm-tagged and (in HTML)
// click-tracked. required = tokens a saved edit must keep.
// ------------------------------------------------------------------

export interface EmailCopy { subject: string; preheader: string; body: string }
/* First lesson of the track a page belongs to. Narrow patterns on purpose:
   a wrong offer is worse than the default, which is the on-ramp. Kept in step
   with www/announce-bar.js and email-optin.html. */
function firstLessonFor(page?: string): string {
  const src = String(page || "");
  const families: Array<[RegExp, string]> = [
    [/(install-r|rstudio|r-syntax|is-r-worth|free-r-courses|learn-r|r-data-types|r-vectors|r-factors|r-lists|r-matrices|r-control-flow|getting-started)/i,
     "/R-Syntax-and-First-Objects.html"],
    [/(time-series|arima|forecast|garch|kalman|exponential-smoothing|stationarit|acf-and-pacf|cointegration|seasonal|holt-winters)/i,
     "/What-Makes-Time-Series-Different.html"],
    [/(regression|machine-learning|random-forest|gradient-boost|xgboost|classification|clustering|neural-net|causal-inference|conformal|cross-validat)/i,
     "/Framing-a-Problem-as-ML.html"],
    [/(ggplot|visuali|dplyr|tidyverse|wrangl|pipe-operator|cheat-sheet|data-frame|tidyr|stringr|lubridate)/i,
     "/Importing-and-Tidy-Data-in-R.html"],
  ];
  for (const [re, href] of families) if (re.test(src)) return href;
  return "/R-Syntax-and-First-Objects.html";
}

const DEFAULT_COPY = lifecycleJson as unknown as Record<string, EmailCopy>;

interface LifecycleMeta {
  key: string; category: EmailCategory; reason: string;
  fills: (d: TemplateData) => Record<string, string>;
  linkTokens: string[]; // filled with utm'd absolute URLs
  required: string[];
}

function firstName(d: TemplateData): string {
  return (d.first_name || "").trim().split(/\s+/)[0] || "there";
}

// How many career tracks a buyer actually gets. DERIVED from tracks.json, which
// the CI build regenerates from courses.json on every push, so the number in an
// email cannot drift from the number of tracks that really carry lessons. It is
// a token rather than a word in the copy because three different counts were in
// circulation when this was written: the playbook said six, tracks.json defined
// seven of which five carried lessons on the committed file, and pricing.html
// still says "All four tracks". The page is the one that needs an owner edit;
// the email at least cannot be wrong about its own data.
const TRACK_COUNT = ((tracksJson as { tracks?: { lessons?: number }[] }).tracks ?? [])
  .filter((t) => (t.lessons ?? 0) > 0).length;

// "About 12 minutes." when the lesson records an estimate, nothing at all when it
// does not. The ported MLPlus copy claimed a flat 15 minutes and the playbook a
// flat 7; the real spread across the 31 flagship lessons is 6 to 15 and nine of
// them record nothing, so an invented number was the likeliest thing to ship.
function minutesLine(d: TemplateData): string {
  return d.minutes_line || "";
}

export const LIFECYCLE: Record<string, LifecycleMeta> = {
  "welcome-exercise": {
    key: "welcome", category: "account", reason: "you created an r-statistics.co account",
    linkTokens: ["hub_url"], required: ["hub_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "the end of your first 30 days",
      hub_url: utm(d.hub_url || "/exercises/", "welcome"),
    }),
  },
  "welcome-lesson": {
    key: "welcome", category: "account", reason: "you created an r-statistics.co account",
    linkTokens: ["next_lesson_url"], required: ["next_lesson_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "the end of your first 30 days",
      next_lesson_url: utm(d.next_lesson_url || "/roadmap/v2/data-analyst.html", "welcome"),
      course_line: d.course_title
        ? `${d.course_title} is open again and your place is saved, so you can carry on right where the wall stopped you.`
        : "The lesson you were reading is open again and your place is saved.",
    }),
  },
  "welcome-browsing": {
    key: "welcome", category: "account", reason: "you created an r-statistics.co account",
    linkTokens: ["start_url"], required: ["start_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "the end of your first 30 days",
      start_url: utm("/roadmap/v2/data-analyst.html", "welcome"),
    }),
  },
  /* The account that took the welcome and still never opened a lesson. One
     link, pointed at the first lesson of whichever track the page they
     signed up from belongs to. Families match www/announce-bar.js and
     email-optin.html, so the offer that brought them in is the track the
     email sends them back to. */
  "activate": {
    key: "activate", category: "account", reason: "you created an r-statistics.co account",
    linkTokens: ["start_url"], required: ["start_url"],
    fills: (d) => ({
      first_name: firstName(d),
      start_url: utm(firstLessonFor(d.hub_url), "activate"),
    }),
  },
  "pass-23": {
    key: "pass-23", category: "offers", reason: "your Data Analyst pass ends this week",
    linkTokens: ["next_lesson_url"], required: ["next_lesson_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "soon",
      next_lesson_url: utm(d.next_lesson_url || "/roadmap/v2/data-analyst.html", "pass-23"),
    }),
  },
  "pass-27": {
    key: "pass-27", category: "offers", reason: "your Data Analyst pass ends in three days",
    linkTokens: ["offer_url"], required: ["coupon_code", "offer_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "in three days",
      coupon_code: d.coupon_code || "your personal code",
      coupon_expiry: d.coupon_expiry || "72 hours from now",
      offer_url: d.offer_url || utm("/pricing.html", "pass-27"),
    }),
  },
  "pass-30": {
    key: "pass-30", category: "offers", reason: "your Data Analyst pass ends today",
    linkTokens: ["next_lesson_url"], required: ["next_lesson_url"],
    fills: (d) => ({
      first_name: firstName(d),
      next_lesson_url: utm(d.next_lesson_url || "/roadmap/v2/data-analyst.html", "pass-30"),
      coupon_line: d.coupon_line || "",
    }),
  },
  "pass-31": {
    key: "pass-31", category: "offers", reason: "your Data Analyst pass just ended",
    linkTokens: [], required: [],
    fills: (d) => ({ first_name: firstName(d), coupon_last_call: d.coupon_last_call || "" }),
  },
  "wall": {
    key: "wall", category: "offers", reason: "you opened a Pro lesson on r-statistics.co",
    linkTokens: ["lesson_url", "offer_url"], required: ["lesson_title", "lesson_url", "offer_url"],
    fills: (d) => ({
      first_name: firstName(d),
      lesson_title: d.lesson_title || "that lesson",
      track_name: d.track_name || "same",
      locked_count: d.locked_count ? String(d.locked_count) : "",
      track_topics: d.track_topics || "the rest of the applied work",
      lesson_url: d.lesson_url || utm("/roadmap/", "wall"),
      offer_url: d.offer_url || utm("/pricing.html", "wall"),
    }),
  },
  "cap": {
    key: "cap", category: "progress", reason: "you used all 25 free exercises this month",
    linkTokens: ["pricing_url"], required: ["pricing_url"],
    fills: (d) => ({
      first_name: firstName(d),
      reset_date: d.reset_date || "the 1st",
      pricing_url: utm("/pricing.html", "cap"),
    }),
  },
  "invite-series": {
    key: "invite-series", category: "nurture", reason: "an invitation to the daily lesson series",
    linkTokens: ["join_url"], required: ["join_url"],
    fills: (d) => ({
      first_name: firstName(d),
      join_url: d.join_url || SITE,
    }),
  },
  "flip": {
    key: "flip", category: "account", reason: "you have an r-statistics.co account",
    linkTokens: ["start_url"], required: ["start_url"],
    fills: (d) => ({
      first_name: firstName(d),
      pass_end_date: d.pass_end_date || "30 days from today",
      start_url: utm("/roadmap/v2/data-analyst.html", "flip"),
    }),
  },
};

// 2026-08-29: the price-alert flow (pricealerts.ts) and the quiet-five-days
// probe (brain.ts). Same shape, same editable-copy layer; the URL tokens are
// signed per recipient and are answer links (never click-tracked).
Object.assign(LIFECYCLE, {
  /* Answered "not sure it is for me" on the pricing box. Not a discount
     request, so this carries no offer link and the sweep never follows it. */
  "alert-unsure": {
    key: "alert-unsure", category: "offers", reason: "you asked about this on the pricing page",
    linkTokens: ["free_url"],
    required: ["free_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      free_url: d.free_url || SITE + "/Importing-and-Tidy-Data-in-R.html",
    }),
  },
  /* The closed shelf: daily lessons that shut behind a reader who was using
     them. Every number in it is that person's own. */
  "closed-shelf": {
    key: "closed-shelf", category: "offers", reason: "you are on the daily lessons",
    linkTokens: ["offer_url"],
    required: ["offer_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      closed_count: String(d.closed_count ?? ""),
      lesson_list: String(d.lesson_list ?? ""),
      offer_url: d.offer_url || SITE + "/pricing.html",
    }),
  },
  /* Sent to a reader whose address was already verified by Supabase, so there
     is nothing for them to click. It carried four "when do you want to start?"
     links until 2026-12-23; they set a delay of up to 45 days and predicted
     nothing, so both the links and the question are gone. */
  "alert-confirm": {
    key: "alert-confirm", category: "offers", reason: "you asked to hear about discounts",
    // Both empty, and both required by LifecycleMeta: this email asks nothing
    // and links nowhere, which is the point of it.
    linkTokens: [], required: [],
    fills: (d: TemplateData) => ({ first_name: firstName(d) }),
  },
  /* The anonymous half of the double opt-in. One link, and the row does
     nothing at all until it is clicked: no offer, no Paddle code, no
     notification. confirm_url is required rather than defaulted, because a
     default would turn a broken signature into a dead-end email that looks
     fine. */
  "alert-verify": {
    /* The footer reason cannot claim "you asked", because whether they asked
       is exactly what this email exists to find out. If a stranger typed this
       address into the box, a footer telling the reader they asked for it is
       the line that turns a confirmation into a complaint. */
    key: "alert-verify", category: "offers",
    reason: "this address was used to ask about discounts on r-statistics.co",
    linkTokens: ["confirm_url"], required: ["confirm_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      confirm_url: d.confirm_url || "",
    }),
  },
  // The Lifetime price rise (lifeprice.ts). The dates come from KV lifeprice:at, never from copy.
  "lifeprice-free": {
    key: "lifeprice-free", category: "offers", reason: "you said yes to offers from r-statistics.co",
    linkTokens: ["price_url"], required: ["change_date", "price_url", "last_day"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      change_date: d.change_date || "",
      last_day: d.last_day || "",
      price_url: utm("/pricing.html", "lifeprice-free") + "#lifetime",
    }),
  },
  "lifeprice-member": {
    key: "lifeprice-member", category: "offers", reason: "you have an annual plan and said yes to offers",
    linkTokens: ["price_url"], required: ["change_date", "price_url", "last_day"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      change_date: d.change_date || "",
      last_day: d.last_day || "",
      price_url: utm("/pricing.html", "lifeprice-member") + "#lifetime",
    }),
  },
  "lifeprice-free-last": {
    key: "lifeprice-free-last", category: "offers", reason: "you said yes to offers from r-statistics.co",
    linkTokens: ["price_url"], required: ["change_date", "price_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      change_date: d.change_date || "",
      last_day: d.last_day || "",
      price_url: utm("/pricing.html", "lifeprice-free-last") + "#lifetime",
    }),
  },
  "lifeprice-member-last": {
    key: "lifeprice-member-last", category: "offers", reason: "you have an annual plan and said yes to offers",
    linkTokens: ["price_url"], required: ["change_date", "price_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      change_date: d.change_date || "",
      last_day: d.last_day || "",
      price_url: utm("/pricing.html", "lifeprice-member-last") + "#lifetime",
    }),
  },
  "alert-offer": {
    key: "alert-offer", category: "offers", reason: "you asked to hear about discounts",
    linkTokens: ["offer_url"], required: ["code", "offer_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      code: d.code || "",
      offer_url: d.offer_url || SITE + "/pricing.html",
      expires_line: d.expires_line || "the end of the week",
    }),
  },
  /* The biweekly re-offer. A separate template from alert-offer because that
     one's preheader states "It works for 7 days", which is false here, and
     because an email arriving months after the first one has to say so rather
     than read like a duplicate. closing_line is required rather than
     defaulted: it is the sentence that says whether another code follows, and
     a default would quietly promise the wrong thing. */
  "alert-reoffer": {
    key: "alert-reoffer", category: "offers", reason: "you asked to hear about discounts",
    linkTokens: ["offer_url"], required: ["code", "offer_url", "closing_line"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      code: d.code || "",
      offer_url: d.offer_url || SITE + "/pricing.html",
      expires_line: d.expires_line || "",
      closing_line: d.closing_line || "",
    }),
  },
  "alert-reminder": {
    key: "alert-reminder", category: "offers", reason: "you asked to hear about discounts",
    linkTokens: ["offer_url"], required: ["code", "offer_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      code: d.code || "",
      offer_url: d.offer_url || SITE + "/pricing.html",
      expires_line: d.expires_line || "this time tomorrow",
    }),
  },
  "alert-last30": {
    key: "alert-last30", category: "offers", reason: "you asked to hear about discounts",
    linkTokens: ["offer_url"], required: ["code", "offer_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      code: d.code || "",
      offer_url: d.offer_url || SITE + "/pricing.html",
    }),
  },
  "alert-closed": {
    key: "alert-closed", category: "offers", reason: "you asked to hear about discounts",
    linkTokens: ["renew_url"], required: ["renew_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      renew_url: d.renew_url || SITE + "/pricing.html",
    }),
  },
  "quiet-probe": {
    key: "quiet-probe", category: "nurture", reason: "you turned on the daily lesson series",
    linkTokens: ["pause_url", "keep_url"], required: ["pause_url", "keep_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      pause_url: d.pause_url || PREFS_URL,
      keep_url: d.keep_url || PREFS_URL,
    }),
  },
  /* The end of the silence ladder: asked twice and still nothing opened, so
     the lessons stop. One link, because by this point a choice is just another
     decision to ignore, and the link is the one that brings them back. */
  "quiet-last-call": {
    key: "quiet-last-call", category: "nurture", reason: "you turned on the daily lesson series",
    linkTokens: ["keep_url"], required: ["keep_url"],
    fills: (d: TemplateData) => ({
      first_name: firstName(d),
      keep_url: d.keep_url || PREFS_URL,
    }),
  },

  // ---- the flagship daily funnel (playbook Section 5) --------------------
  // All seven come from Akshay in plain text. Six are "offers" and so obey the
  // 5-day conversion cooldown in brain.ts; daily-mid-rescue is "progress",
  // because it carries no pitch at all and exists only to save a half-finished
  // lesson before its window shuts.
  "daily-mid-rescue": {
    key: "daily-mid-rescue", category: "progress",
    reason: "you started a daily lesson that is still open",
    linkTokens: ["lesson_url"], required: ["lesson_url", "lesson_title"],
    fills: (d) => ({
      first_name: firstName(d),
      lesson_title: d.lesson_title || "your daily lesson",
      lesson_url: utm(d.lesson_url || "/dashboard.html", "daily-mid-rescue"),
      step_num: String(d.step_num ?? 2),
      mins_left: String(d.mins_left ?? 10),
      closes_line: d.closes_line || "the window closes",
      course_title: d.course_title || "the course",
    }),
  },
  "daily-momentum": {
    key: "daily-momentum", category: "offers",
    reason: "you have been finishing the daily lessons",
    linkTokens: ["offer_url"], required: ["offer_url", "course_title"],
    fills: (d) => ({
      first_name: firstName(d),
      course_title: d.course_title || "this course",
      track_name: d.track_name || "your track",
      done_count: String(d.done_count ?? 0),
      total_count: String(d.total_count ?? 0),
      remaining_count: String(d.remaining_count ?? 0),
      track_count: String(d.track_count ?? TRACK_COUNT),
      offer_url: utm(d.offer_url || "/pricing.html", "daily-momentum"),
    }),
  },
  "daily-reopen": {
    key: "daily-reopen", category: "offers",
    reason: "daily lessons closed on your account while you were away",
    linkTokens: ["offer_url"], required: ["offer_url", "lesson_list"],
    fills: (d) => ({
      first_name: firstName(d),
      closed_count: String(d.closed_count ?? 0),
      lesson_list: d.lesson_list || "",
      track_count: String(d.track_count ?? TRACK_COUNT),
      offer_url: utm(d.offer_url || "/pricing.html", "daily-reopen"),
    }),
  },
  "daily-founder-offer": {
    key: "daily-founder-offer", category: "offers",
    reason: "you have completed several daily lessons",
    linkTokens: ["offer_url"], required: ["offer_url", "code", "expires_line"],
    fills: (d) => ({
      first_name: firstName(d),
      completed_total: String(d.completed_total ?? 0),
      track_name: d.track_name || "your track",
      track_count: String(d.track_count ?? TRACK_COUNT),
      code: d.code || "",
      expires_line: d.expires_line || "",
      offer_url: utm(d.offer_url || "/pricing.html", "daily-founder-offer"),
    }),
  },
  "daily-expense-kit": {
    key: "daily-expense-kit", category: "offers",
    reason: "you are on the daily lessons",
    linkTokens: ["pricing_url"], required: ["pricing_url"],
    fills: (d) => ({
      first_name: firstName(d),
      track_count: String(d.track_count ?? TRACK_COUNT),
      pricing_url: utm(d.pricing_url || "/pricing.html", "daily-expense-kit"),
    }),
  },
  "daily-track-match": {
    key: "daily-track-match", category: "offers",
    reason: "you are on the daily lessons",
    linkTokens: ["overview_url"], required: ["overview_url", "track_name"],
    fills: (d) => ({
      first_name: firstName(d),
      track_name: d.track_name || "your track",
      overview_url: utm(d.overview_url || "/roadmap/", "daily-track-match"),
    }),
  },
  // Zero links on purpose (playbook Section 5, email 7): the only call to
  // action is a reply, which is also the strongest Primary Tab signal Gmail
  // reads. linkTokens is empty and nothing here resolves to a URL.
  "daily-objection-check": {
    key: "daily-objection-check", category: "offers",
    reason: "you have completed several daily lessons",
    linkTokens: [], required: [],
    fills: (d) => ({
      first_name: firstName(d),
      completed_total: String(d.completed_total ?? 0),
    }),
  },

  // ---- the three sitewide triggers (playbook Section 5B) ----------------
  "pricing-browse": {
    key: "pricing-browse", category: "offers",
    reason: "you looked at the Pro plans recently",
    linkTokens: ["pricing_url"], required: ["pricing_url"],
    fills: (d) => ({
      first_name: firstName(d),
      track_count: String(d.track_count ?? TRACK_COUNT),
      pricing_url: utm(d.pricing_url || "/pricing.html", "pricing-browse"),
    }),
  },
  // The one conversion email a PAYING member can receive. Pro suppression in
  // brain.ts exempts it, because a Single Track member hitting a gate in a
  // second track is the one case where the paid plan genuinely does not cover
  // what they just tried to open.
  "track-expansion": {
    key: "track-expansion", category: "offers",
    reason: "you opened a lesson outside your current track",
    linkTokens: ["billing_url"], required: ["billing_url", "current_track_name"],
    fills: (d) => ({
      first_name: firstName(d),
      current_track_name: d.current_track_name || "your track",
      target_track_name: d.target_track_name || "another track",
      track_count: String(d.track_count ?? TRACK_COUNT),
      billing_url: utm(d.billing_url || "/pricing.html", "track-expansion"),
    }),
  },
  "free-track-grad": {
    key: "free-track-grad", category: "offers",
    reason: "you finished a free course on r-statistics.co",
    linkTokens: ["offer_url"], required: ["offer_url", "code", "completed_milestone"],
    fills: (d) => ({
      first_name: firstName(d),
      completed_milestone: d.completed_milestone || "the free foundation",
      recommended_track_name: d.recommended_track_name || "your next",
      code: d.code || "",
      expires_line: d.expires_line || "",
      offer_url: utm(d.offer_url || "/pricing.html", "free-track-grad"),
    }),
  },

  // ---- abandoned checkout, three touches (playbook Section 5C.1) --------
  // Rendered from _lib/cartrecovery.ts, which owns the timing and the Paddle
  // code. {link} is the pricing page with the code pre-applied; touch 1 has no
  // code, so its link is the plain checkout return.
  "cart-recovery-1": {
    key: "cart-recovery-1", category: "offers",
    reason: "you started a checkout at r-statistics.co",
    linkTokens: ["checkout_url"], required: ["checkout_url"],
    fills: (d) => ({
      first_name: firstName(d),
      checkout_url: utm(d.checkout_url || "/pricing.html?src=recovery", "cart-recovery-1"),
    }),
  },
  "cart-recovery-2": {
    key: "cart-recovery-2", category: "offers",
    reason: "you started a checkout at r-statistics.co",
    linkTokens: ["link"], required: ["link", "code"],
    fills: (d) => ({
      first_name: firstName(d),
      code: d.code || "",
      link: utm(d.checkout_url || "/pricing.html?src=recovery2", "cart-recovery-2"),
    }),
  },
  "cart-recovery-3": {
    key: "cart-recovery-3", category: "offers",
    reason: "you started a checkout at r-statistics.co",
    linkTokens: ["link"], required: ["link", "code"],
    fills: (d) => ({
      first_name: firstName(d),
      code: d.code || "",
      hours_left: String(d.hours_left ?? 3),
      link: utm(d.checkout_url || "/pricing.html?src=recovery3", "cart-recovery-3"),
    }),
  },

  // ---- week 9+ evergreen spotlight (playbook Section 2, taper row) -------
  // Written here rather than lifted from the playbook, which specifies the
  // cadence for this send but no copy. Category is "nurture", not "offers":
  // it IS the lesson, so it must not be rationed by the conversion cooldown.
  "daily-taper": {
    key: "daily-taper", category: "nurture",
    reason: "you turned on the daily lesson series",
    linkTokens: ["lesson_url"], required: ["lesson_url", "lesson_title"],
    fills: (d) => ({
      first_name: firstName(d),
      lesson_title: d.lesson_title || "this week's lesson",
      track_name: d.track_name || "your",
      lesson_url: utm(d.lesson_url || "/dashboard.html", "daily-taper"),
    }),
  },
} as Record<string, LifecycleMeta>);

export const TEMPLATES: Record<string, true> = Object.fromEntries(
  Object.keys(LIFECYCLE).map((k) => [k, true as const]),
) as Record<string, true>;

export function defaultLifecycleCopy(template: string): EmailCopy | null {
  return DEFAULT_COPY[template] ?? null;
}

export function renderEmail(template: string, d: TemplateData, copy?: EmailCopy | null): RenderedEmail | null {
  const meta = LIFECYCLE[template];
  const c = copy ?? DEFAULT_COPY[template];
  if (!meta || !c) return null;
  // Two tokens every template may use without declaring them. Both exist to
  // stop a number being typed into copy: track_count is derived from
  // tracks.json and minutes_line from the lesson's own target_minutes. A
  // template's own fills still win, because meta.fills(d) is spread last.
  const map: Record<string, string> = {
    track_count: String(TRACK_COUNT),
    minutes_line: minutesLine(d),
    // The discount percentage. alert-offer and alert-closed have BOTH used
    // {percent} in their copy since they were written and neither declared it
    // in fills, so both have been rendering a literal "{percent}% off" to real
    // price-alert subscribers. Caught 2026-12-23 by the render test, which
    // asserts that no template leaves a token behind. Defaulted here rather
    // than in those two entries so the same cannot happen to a third.
    percent: String(d.percent ?? DEFAULT_OFFER.percent),
    ...meta.fills(d),
  };
  const fill = (t: string) => t.replace(/\{([a-z_]+)\}/g, (_m, k) => (map[k] !== undefined ? map[k] : `{${k}}`));
  return assemble({
    key: meta.key, category: meta.category, reason: meta.reason,
    subject: fill(c.subject), preheader: fill(c.preheader), body: fill(c.body), data: d,
  });
}

export function lifecycleTokens(template: string): { allowed: string[]; required: string[] } | null {
  const meta = LIFECYCLE[template];
  if (!meta) return null;
  const sample = meta.fills({});
  // The dashboard editor validates copy against this list, so the two global
  // tokens have to appear here too or it would reject copy that renders fine.
  const allowed = [...new Set(["track_count", "minutes_line", "percent", ...Object.keys(sample)])];
  return { allowed, required: meta.required };
}

