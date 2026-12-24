// GET /api/admin/email-plan - the brain's dry run: who would get what today
// and WHY (the arbitration trace), without sending or writing anything.
// The eyeball step before any flag turns on.
//
//   ?force_daily=1          evaluate as if this were the 13:00 UTC run, AND
//                           assume flag:daily-funnel is on, so the whole
//                           funnel trace is readable before the flag is
//                           flipped in production KV
//   ?assume_funnel=0        with force_daily, drop that assumption and
//                           show the run exactly as it stands today
//   ?preview=<template>     render that template with sample data and return
//                           the subject, preheader and HTML as JSON. Reads the
//                           KV copy override, so it shows what would really go
//                           out, not what shipped. Nothing is sent.
//   ?send_test=<template>   render that template with sample data and send it
//                           to the admin's own inbox (recorded as test_sent)
//
//   For both, <template> is a lifecycle key, seq:<n> for a legacy windowed
//   lesson, or dseq:<n> for one of the 31 flagship daily sends.
//   ?to=<address>           allowlist-only override of the test recipient
//
// Admin-gated the same way as /api/admin/stats (ADMIN_EMAIL match). A test
// send can only ever reach EMAIL_TEST_ALLOWLIST, so neither the admin session
// nor the CRON_SECRET can be used to mail a reader.

import type { Env, RequestData } from "../../_middleware";
import { json, err401, err403, jsonError } from "../../_lib/errors";
import { runBrain, unsubUrl, userSig, wallSample } from "../../_lib/brain";
import { renderEmail, TEMPLATES, senderFor } from "../../_lib/email-templates";
import { renderSeqEmail, seqUrl, getSeqCopy, SEQ_ITEMS } from "../../_lib/nurture";
import { renderDailyEmail, getDailyCopy, dailyUrl } from "../../_lib/dailyemails";
import { LAST_SEND } from "../../_lib/dailycadence";
import { sendMail } from "../../_lib/email";
import { getUserById } from "../../_lib/db";
import { readCookie, verifyIdCookie, ID_COOKIE } from "../../_lib/idcookie";

const DEFAULT_ADMIN = "selva86@gmail.com";
const DEFAULT_ALLOWLIST = "selva@r-statistics.co,selva86@gmail.com";

function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

const SAMPLE = {
  first_name: "Selva",
  pass_end_date: "Sep 11",
  hub_url: "/R-Interview-Questions.html",
  course_title: "Data Wrangling with dplyr",
  next_lesson_url: "/roadmap/v2/data-analyst.html",
  reset_date: "Sep 1",
  // The wall email is entirely track-derived, so without these the test send
  // renders "one of  in the same track" and tells you nothing about the real
  // email. Figures come from the live maps, not from a copy frozen here.
  // No lesson_url/offer_url here on purpose: every template resolves those as
  // `d.offer_url || utm("/pricing.html", key)`, so a bare path supplied here
  // wins and ships a relative, untracked link. Leaving them unset lets each
  // template build its own absolute utm URL, which is what really goes out.
  lesson_title: "Nested cross-validation and Bayesian tuning",
  ...wallSample("ds"),
};

export const onRequestGet: PagesFunction<Env & { EMAIL_UNSUB_SECRET?: string; EMAIL_TEST_ALLOWLIST?: string; CRON_SECRET?: string }, string, RequestData> = async (context) => {
  // Auth: the admin's own session, OR the CRON_SECRET bearer (infrastructure).
  // Either way, test sends can only reach the allowlist, so the secret cannot
  // be used to email anyone else.
  /* /api/* resolves context.data.user from a bearer only, so typing this URL
     into a browser while signed in returned 401 and "open the dry run in a
     browser" was not actually true. Same rsc-id cookie fallback as
     /api/admin/digest: the signed identity cookie the middleware already
     verifies for every Pro lesson, with the same secret. */
  let u = context.data.user;
  if (!u) {
    const secret = (context.env as { EDGE_ID_SECRET?: string }).EDGE_ID_SECRET || "";
    const sub = secret
      ? await verifyIdCookie(secret, readCookie(context.request, ID_COOKIE))
      : null;
    if (sub) u = await getUserById(context.env.DB, sub).catch(() => null);
  }
  const admin = (context.env as { ADMIN_EMAIL?: string }).ADMIN_EMAIL || DEFAULT_ADMIN;
  const auth = context.request.headers.get("Authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const isCron = !!context.env.CRON_SECRET && timingSafeEq(bearer, context.env.CRON_SECRET);
  const isAdmin = !!u && (u.email || "").toLowerCase() === admin.toLowerCase();
  if (!isAdmin && !isCron) return u ? err403("Restricted.") : err401();

  const url = new URL(context.request.url);
  const testKey = url.searchParams.get("send_test");
  const previewKey = url.searchParams.get("preview");

  if (previewKey) {
    let r = null;
    if (previewKey.startsWith("dseq:")) {
      /* The 31 flagship daily sends. send_test could reach these from the day
         the daily wave landed; preview could not, so the only way to READ one
         was to mail it to yourself. The link is the signed-out form, because a
         preview has no reader to sign for: dailyUrl falls back to the bare page
         when no sig is passed, which is exactly what a public treat sends. */
      const n = parseInt(previewKey.slice(5), 10);
      const dest = dailyUrl(n, "preview-user", undefined);
      if (!dest) return jsonError(404, "no_send", `dseq:${n} is not in the registry (1-${LAST_SEND}).`);
      r = renderDailyEmail(n, dest, { ...SAMPLE }, await getDailyCopy(context.env.KV, n));
      if (!r) return jsonError(404, "no_copy", `No copy exists for dseq:${n}`);
    } else if (previewKey.startsWith("seq:")) {
      const n = parseInt(previewKey.slice(4), 10);
      const dest = seqUrl(n, "preview-user", undefined) || "https://r-statistics.co/";
      r = renderSeqEmail(n, dest, { ...SAMPLE }, await getSeqCopy(context.env.KV, n));
      if (!r && SEQ_ITEMS[n]) return jsonError(404, "no_copy", "No copy written for this seq yet");
    } else if (TEMPLATES[previewKey]) {
      let ovr = null;
      try { const raw = await context.env.KV.get(`emailcopy:${previewKey}`); if (raw) ovr = JSON.parse(raw); } catch { /* default */ }
      r = renderEmail(previewKey, { ...SAMPLE }, ovr);
    } else {
      return jsonError(404, "no_template",
        `Unknown template. Have: ${Object.keys(TEMPLATES).join(", ")}, seq:<n>, dseq:<1-${LAST_SEND}>`);
    }
    if (!r) return jsonError(500, "render_failed", "Template rendered null");
    /* data_keys makes an empty token visible as what it is. Without it, a
       template rendering "one of  in the same track" looks like broken copy
       when the real cause is data that never reached the renderer. */
    return json({ template: previewKey, subject: r.subject, preheader: r.preheader,
      category: r.category, reason: r.reason, text: r.text, html: r.html,
      data_keys: Object.keys(SAMPLE).sort() });
  }

  if (testKey) {
    if (!TEMPLATES[testKey] && !testKey.startsWith("seq:") && !testKey.startsWith("dseq:")) {
      return jsonError(404, "no_template",
        `Unknown template. Have: ${Object.keys(TEMPLATES).join(", ")}, seq:<n>, dseq:<1-${LAST_SEND}>`);
    }
    const allow = new Set((context.env.EMAIL_TEST_ALLOWLIST || DEFAULT_ALLOWLIST)
      .split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
    const to = (url.searchParams.get("to") || u?.email || admin).toLowerCase();
    if (!allow.has(to)) return err403("Test sends are allowlist-only.");
    const uid = u?.id || "test-recipient";
    const sig = await userSig(context.env, uid);
    const testData = {
      ...SAMPLE,
      unsubscribe_url: await unsubUrl(context.env, uid, `test:${testKey}`),
      ...(sig ? { track: { uid, sig, key: `test:${testKey}` } } : {}),
    };
    let r;
    if (testKey.startsWith("dseq:")) {
      /* The 31 flagship daily sends. They live in their own copy store and
         render through renderDailyEmail, so until this branch existed the only
         way to see one was to turn flag:daily-funnel on and wait for 13:00 UTC,
         which is the opposite of a dry run: 14 of the 45 emails in the funnel
         could be inspected and 31 could not.
         The link is signed with the admin's own sig, exactly as the real send
         is, so clicking it in the test email exercises the same
         resolveDailyAccess path a reader hits. It will land on the Pro wall or
         the full page depending on the admin's own entitlement, not on
         anything this endpoint fakes. */
      const n = parseInt(testKey.slice(5), 10);
      const dest = dailyUrl(n, uid, sig);
      if (!dest) return jsonError(404, "no_send", `dseq:${n} is not in the registry (1-${LAST_SEND}).`);
      r = renderDailyEmail(n, dest, testData, await getDailyCopy(context.env.KV, n));
    } else if (testKey.startsWith("seq:")) {
      const n = parseInt(testKey.slice(4), 10);
      const dest = seqUrl(n, uid, sig) || "https://r-statistics.co/";
      // ?day=N renders the email as the reader's day-N send: the footer vote
      // (days 1-12) and the reply postscript (days 3, 10) appear exactly as
      // they would in the real send; votes from a test attribute to test:<key>.
      const day = parseInt(url.searchParams.get("day") || "0", 10);
      if (day > 0 && sig) {
        const vb = `https://r-statistics.co/api/email/vote?u=${encodeURIComponent(uid)}&k=${encodeURIComponent(`test:${testKey}`)}&t=${sig}&v=`;
        Object.assign(testData, { seq_day: day, vote_up_url: vb + "up", vote_down_url: vb + "down" });
      }
      r = renderSeqEmail(n, dest, testData, await getSeqCopy(context.env.KV, n));
    } else {
      let ovr = null;
      try { const raw = await context.env.KV.get(`emailcopy:${testKey}`); if (raw) ovr = JSON.parse(raw); } catch { /* default */ }
      if (testKey === "quiet-probe" && sig) {
        // Real signed links for the admin's own account, so the test email
        // behaves exactly like a live probe (pause = 14 days, keep = clear).
        const pb = `https://r-statistics.co/api/email/pause?u=${encodeURIComponent(uid)}&t=${sig}&d=`;
        Object.assign(testData, { pause_url: pb + "14", keep_url: pb + "0" });
      }
      r = renderEmail(testKey, testData, ovr);
    }
    if (!r) return jsonError(500, "render_failed", "Template rendered null (seq without copy?)");
    const res = await sendMail(context.env, {
      to: { email: to },
      subject: `[TEST] ${r.subject}`,
      htmlBody: r.html, textBody: r.text,
      ...senderFor(r.category),
    });
    await context.env.DB.prepare(
      "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, ?3, 'test_sent', ?4, ?5)",
    ).bind(uid, to, testKey, Math.floor(Date.now() / 1000), res.ok ? "ok" : (res.error || String(res.status))).run();
    return json({ sent: res.ok, to, template: testKey, subject: r.subject, error: res.error ?? null });
  }

  /* Previewing the 13:00 run with flag:daily-funnel off only shows the status
     quo, which is not what anyone opens this endpoint to see, so force_daily
     carries the assumption with it. runBrain drops the assumption whenever
     execute is true, so it cannot reach the cron and cannot send anything.
     ?assume_funnel=0 turns it back off for a look at the real current run. */
  const forceDaily = url.searchParams.get("force_daily") === "1";
  const assumeDailyFunnel = forceDaily && url.searchParams.get("assume_funnel") !== "0";
  const result = await runBrain(context.env, {
    execute: false,
    forceDaily,
    assumeDailyFunnel,
  });
  return json({
    mode: result.mode,
    daily_run: result.daily_run,
    /* Reported back because the trace is unreadable without it: a reader
       cannot otherwise tell an assumed funnel from a flag that is really on. */
    assumed_daily_funnel: assumeDailyFunnel,
    count: result.decisions.length,
    decisions: result.decisions,
    templates: Object.keys(TEMPLATES),
  });
};
