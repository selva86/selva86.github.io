// GET /api/admin/recovery-test?to=<allowlisted email>
//
// Sends BOTH cart-recovery emails (touch 1 "15% off inside" and touch 2
// "expires tomorrow") verbatim to a test address, with a dummy code that is
// NOT minted in Paddle. Recipients are hard-restricted to the test
// allowlist, so neither the admin session nor the CRON_SECRET can be used
// to email anyone else. Auth mirrors /api/admin/email-plan.

import type { Env, RequestData } from "../../_middleware";
import { json, jsonError } from "../../_lib/errors";
import { recoveryEmail, recoveryCodeEmail, reminderEmail } from "../../_lib/cartrecovery";
import { sendMail } from "../../_lib/email";
// One sender for every non-receipt email since 2026-12-23, so the preview has
// to use the same mailbox the real sweep now uses or it tests the wrong thing.
import { SENDER as RECOVERY_SENDER, REPLY_TO as RECOVERY_REPLY_TO } from "../../_lib/email-templates";

const DEFAULT_ADMIN = "selva86@gmail.com";
const DEFAULT_ALLOWLIST = "selva@r-statistics.co,selva86@gmail.com";

function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

export const onRequestGet: PagesFunction<Env & { CRON_SECRET?: string; EMAIL_TEST_ALLOWLIST?: string }, string, RequestData> = async (context) => {
  const env = context.env;
  const admin = (env as { ADMIN_EMAIL?: string }).ADMIN_EMAIL || DEFAULT_ADMIN;
  const u = context.data.user;
  const bearer = (context.request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const isAdmin = !!u && (u.email || "").toLowerCase() === admin.toLowerCase();
  const isCron = !!env.CRON_SECRET && !!bearer && timingSafeEq(bearer, env.CRON_SECRET);
  if (!isAdmin && !isCron) return jsonError(403, "forbidden", "Admin or cron only");

  const to = (new URL(context.request.url).searchParams.get("to") || "").trim().toLowerCase();
  const allow = new Set(
    (env.EMAIL_TEST_ALLOWLIST || DEFAULT_ALLOWLIST).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  );
  if (!to) return jsonError(400, "bad_to", "Pass ?to=<allowlisted email>");
  if (!allow.has(to)) return jsonError(403, "not_allowlisted", "Test sends only reach the allowlist");

  const code = "BACK15TESTX";
  // Three touches since the daily-funnel playbook (Section 5C.1), so the
  // preview sends three. It used to send two, and after the restructure those
  // two would have been touch 1 and touch 3, quietly hiding the only email in
  // the flow that now carries the discount.
  const t1 = recoveryEmail("");                 // 1 to 4h, no discount
  const t2 = recoveryCodeEmail(code);           // 22 to 24h, the 15% code
  // 3 hours is what a real final reminder carries: touch 3 lands 20 to 22h
  // after touch 2 against a 24h code, so the gap is 2 to 4 hours.
  const t3 = reminderEmail(code, 3);            // 44 to 46h, the close
  const sent = [];
  for (const t of [t1, t2, t3]) {
    const r = await sendMail(env, {
      to: { email: to },
      subject: t.subject,
      htmlBody: t.html, textBody: t.text,
      from: RECOVERY_SENDER, replyTo: RECOVERY_REPLY_TO,
    });
    sent.push(r.ok);
  }
  return json({ touch1: sent[0], touch2: sent[1], touch3: sent[2], to,
    subjects: [t1.subject, t2.subject, t3.subject],
    note: "dummy code, not minted in Paddle" });
};
