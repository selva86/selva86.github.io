// Transactional email via Zoho ZeptoMail.
//
// Env config:
//   ZOHO_ZEPTOMAIL_TOKEN   - Bearer token (already includes the
//                            'Zoho-enczapikey ' prefix per Zoho convention).
//   ZOHO_ZEPTOMAIL_SENDER  - Sender email, e.g. 'noreply@r-statistics.co'.
//
// API: https://api.zeptomail.in/v1.1/email (Indian datacenter; matches the
// region selected at signup per CLAUDE.md Phase 0 setup notes).
//
// All sends are best-effort. Callers should use context.waitUntil() so
// the user response isn't gated on email delivery; failures are logged
// and the caller can retry via a separate path (e.g., cron) if needed.

const ZEPTOMAIL_ENDPOINT = "https://api.zeptomail.in/v1.1/email";

export interface SendMailArgs {
  to: { email: string; name?: string };
  subject: string;
  htmlBody: string;
  textBody: string;
  // Optional reply-to (defaults to the sender so replies go nowhere useful).
  replyTo?: { email: string; name?: string };
  // Optional from override. Default stays the neutral noreply sender; the
  // lifecycle emails pass a person (see email-templates SENDER). The address
  // must be on the ZeptoMail-verified domain.
  from?: { email: string; name?: string };
}

export interface SendMailResult {
  ok: boolean;
  status: number;
  body?: unknown;
  error?: string;
}

export const DEFAULT_ALLOWLIST = "selva@r-statistics.co,selva86@gmail.com";

/* flag:email-live is the switch that lets email reach real people, and it is
   only ever honoured in production. Every branch preview shares the DEV KV
   namespace, so setting that flag there turned every branch deployment into a
   live mailer pointed at the dev database: a test that drove the price-alert
   endpoint on a preview really did try to mail @example.com addresses through
   ZeptoMail. Reading the flag through here means a preview stays in dev mode
   whatever the flag says.

   This fails CLOSED. If the ENVIRONMENT var ever goes missing in production,
   email stops rather than quietly going out from somewhere it should not. A
   stopped mailer is noticed and recovered; mail sent to strangers from a test
   branch is neither. */
export async function emailLive(
  env: { KV: KVNamespace; ENVIRONMENT?: string },
): Promise<boolean> {
  if (env.ENVIRONMENT !== "production") return false;
  return (await env.KV.get("flag:email-live")) === "on";
}

function allowlisted(env: { EMAIL_TEST_ALLOWLIST?: string }, address: string): boolean {
  return (env.EMAIL_TEST_ALLOWLIST || DEFAULT_ALLOWLIST)
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
    .includes((address || "").toLowerCase());
}

/* A refused send leaves a row, because the callers mostly ignore the result and
   the console is not kept. The daily check counts these. No address is stored. */
async function recordSendFailure(DB: D1Database | undefined, status: number, subject: string, why: string): Promise<void> {
  if (!DB) return;
  try {
    await DB.prepare("INSERT INTO audit_log (user_id, actor, action, ref, meta_json, at) VALUES (NULL, 'system', 'email.send.failed', ?, ?, ?)")
      .bind(String(status), JSON.stringify({ subject, why: why.slice(0, 300) }), Math.floor(Date.now() / 1000)).run();
  } catch (_) { /* never affects the send path */ }
}

export async function sendMail(
  env: {
    ZOHO_ZEPTOMAIL_TOKEN: string; ZOHO_ZEPTOMAIL_SENDER: string;
    ENVIRONMENT?: string; EMAIL_TEST_ALLOWLIST?: string; DB?: D1Database;
  },
  args: SendMailArgs,
): Promise<SendMailResult> {
  /* The backstop. It lives down here rather than at the call sites because of
     eighteen places that send mail, only three ever consulted the live flag:
     the weekly recap, cart recovery, fulfilment, team invites and the waitlist
     would mail real people straight from a branch deployment. No call site,
     present or future, can get around it here.

     It sits ahead of the config check on purpose. Previews currently have no
     ZeptoMail credentials, so a blocked send used to report
     "missing_email_config", which is incidental and would stop being true the
     moment somebody set those secrets to test a branch. Refusing first means
     the reason given is the policy, and the refusal always reaches the logs.

     Outside production nothing leaves except to the allowlist, so owner-bound
     mail (the digest, signup notices, feedback) still works on a preview and
     nobody else is reachable. */
  if (env.ENVIRONMENT !== "production" && !allowlisted(env, args.to.email)) {
    console.warn(`[email] refused outside production: ${args.to.email} (${args.subject})`);
    return { ok: false, status: 0, error: "blocked_outside_production" };
  }
  if (!env.ZOHO_ZEPTOMAIL_TOKEN || !env.ZOHO_ZEPTOMAIL_SENDER) {
    return { ok: false, status: 0, error: "missing_email_config" };
  }
  // The stored token already begins with "Zoho-enczapikey "; using as-is.
  const auth = env.ZOHO_ZEPTOMAIL_TOKEN.startsWith("Zoho-enczapikey ")
    ? env.ZOHO_ZEPTOMAIL_TOKEN
    : `Zoho-enczapikey ${env.ZOHO_ZEPTOMAIL_TOKEN}`;

  const payload: Record<string, unknown> = {
    from: args.from
      ? { address: args.from.email, name: args.from.name || args.from.email }
      : { address: env.ZOHO_ZEPTOMAIL_SENDER, name: "r-statistics.co" },
    to: [{ email_address: { address: args.to.email, name: args.to.name || args.to.email } }],
    subject: args.subject,
    htmlbody: args.htmlBody,
    textbody: args.textBody,
  };
  if (args.replyTo) {
    payload.reply_to = [{ address: args.replyTo.email, name: args.replyTo.name || args.replyTo.email }];
  }

  try {
    const resp = await fetch(ZEPTOMAIL_ENDPOINT, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      console.warn(`[email] ZeptoMail send failed: ${resp.status}`, body);
      await recordSendFailure(env.DB, resp.status, args.subject, JSON.stringify(body));
      return { ok: false, status: resp.status, body, error: "send_failed" };
    }
    return { ok: true, status: resp.status, body };
  } catch (e) {
    const msg = (e as Error).message;
    console.warn(`[email] ZeptoMail network error: ${msg}`);
    await recordSendFailure(env.DB, 0, args.subject, msg);
    return { ok: false, status: 0, error: msg };
  }
}

// Reusable plain-text HTML email shell so individual call sites only write
// the body copy. Inline styles (Outlook/Gmail-friendly), light theme.
export function emailShell(args: {
  preheader: string;
  contentHtml: string;
  ctaUrl?: string;
  ctaLabel?: string;
}): string {
  const cta = args.ctaUrl && args.ctaLabel ? `
    <tr><td style="padding:0 32px 24px;">
      <a href="${args.ctaUrl}" style="display:inline-block;background:#2056d2;color:#fff;font-family:'Helvetica Neue',Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:6px">${args.ctaLabel}</a>
    </td></tr>` : "";
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>r-statistics.co</title></head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:'Helvetica Neue',Arial,sans-serif;color:#0a0d14">
<div style="display:none;max-height:0;overflow:hidden">${args.preheader}</div>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background:#f4f6f9">
  <tr><td align="center" style="padding:32px 16px">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="560" style="max-width:560px;background:#fff;border-radius:12px;border:1px solid #e4e7ee">
      <tr><td style="padding:24px 32px 12px;font-family:'Courier New',monospace;font-weight:600;font-size:15px;color:#0a0d14">
        r-statistics.co
      </td></tr>
      <tr><td style="padding:0 32px 24px;font-size:15px;line-height:1.6;color:#1f2533">
        ${args.contentHtml}
      </td></tr>
      ${cta}
      <tr><td style="padding:16px 32px 24px;border-top:1px solid #e4e7ee;font-size:12px;color:#6b7280;line-height:1.6">
        r-statistics.co &middot; R tutorials for working data scientists &middot;
        <a href="https://r-statistics.co" style="color:#2056d2;text-decoration:none">r-statistics.co</a>
      </td></tr>
    </table>
  </td></tr>
</table></body></html>`;
}

// Convenience wrapper for the certificate-earned email. Caller passes
// recipient details + cert metadata; we compose subject, HTML, and text
// and ship via sendMail.
export async function sendCertificateEmail(
  env: { ZOHO_ZEPTOMAIL_TOKEN: string; ZOHO_ZEPTOMAIL_SENDER: string },
  args: {
    to: { email: string; name: string };
    trackName: string;
    verifyUrl: string;
    publicId: string;
    imageUrl?: string;  // the track's certificate image (screenshots/og-cert-<track>.png)
  },
): Promise<SendMailResult> {
  const subject = `Your ${args.trackName} certificate is issued`;
  const contentHtml = `
    <p style="font-size:17px;font-weight:600;color:#0a0d14;margin:0 0 12px">
      Congratulations, ${args.to.name}.
    </p>
    <p>You've earned the <strong>${args.trackName}</strong> certificate from r-statistics.co.</p>
    ${args.imageUrl ? `<p style="margin:18px 0"><a href="${args.verifyUrl}"><img src="${args.imageUrl}" width="520" alt="${args.trackName} certificate" style="display:block;width:100%;max-width:520px;height:auto;border:1px solid #E3E6E4;border-radius:8px"></a></p>` : ""}
    <p>Your credential is now live at the public verify URL below. Add it to LinkedIn, share it with employers, or download the Open Badges JSON for badge wallets.</p>
    <p style="font-family:'Courier New',monospace;font-size:13px;background:#f4f6f9;padding:12px;border-radius:6px;word-break:break-all">
      ${args.verifyUrl}
    </p>
    <p>Certificate ID: <strong>${args.publicId}</strong></p>
  `;
  const textBody =
    `Congratulations, ${args.to.name}.\n\n` +
    `You have earned the ${args.trackName} certificate from r-statistics.co.\n\n` +
    `Verify URL: ${args.verifyUrl}\n` +
    `Certificate ID: ${args.publicId}\n\n` +
    `Add it to LinkedIn, share it with employers, or download the Open Badges JSON ` +
    `for credential wallets.\n\n` +
    `-- r-statistics.co`;
  const htmlBody = emailShell({
    preheader: `Your ${args.trackName} certificate is live.`,
    contentHtml,
    ctaUrl: args.verifyUrl,
    ctaLabel: "View your certificate",
  });
  return sendMail(env, {
    to: { email: args.to.email, name: args.to.name },
    subject, htmlBody, textBody,
  });
}
