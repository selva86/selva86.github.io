// The ops alarm clock. One deployable, two schedules, and nothing else: all
// the logic and every provider secret live on the Pages project, so this
// Worker holds exactly one secret (CRON_SECRET, same value as the Pages side)
// and one binding, EMAIL, which reaches the owner's verified address and no one
// else. It exists for the two things the site cannot report about itself: that
// it did not answer, and that its own mail provider is refusing to send.
//
//   0 * * * *    hourly  -> /api/cron/email-brain
//   40 2 * * *   daily   -> /api/cron/integrity
//
// Why 02:40 for the integrity check: the daily operator digest fires at 03:00
// UTC (DIGEST_HOUR_UTC in functions/_lib/digest.ts). Running the check twenty
// minutes earlier means a finding and the digest arrive in the same reading,
// rather than the alert landing hours away from the numbers it bears on.
//
// Deploy:  cd workers/email-brain && npx wrangler deploy
// Secret:  npx wrangler secret put CRON_SECRET  (value must match Pages)

export interface Env {
  CRON_SECRET: string;
  EMAIL: { send(m: { to: string; from: string; subject: string; text: string }): Promise<unknown> };
}

const INTEGRITY = "/api/cron/integrity";
const OWNER = "selva86@gmail.com";   // must match destination_address in wrangler.toml

async function tellOwner(env: Env, subject: string, text: string): Promise<void> {
  try {
    await env.EMAIL.send({ to: OWNER, from: "alerts@r-statistics.co", subject: `[action needed] ${subject}`, text });
  } catch (e) {
    console.log("fallback email failed:", String(e));
  }
}

/* Which endpoint each schedule rings. Cloudflare hands scheduled() the cron
   string exactly as wrangler.toml spells it, so these keys must stay
   character-for-character identical to the [triggers] crons list in that
   file. They are the same two lines in both places on purpose: an edit that
   changes one and not the other is a schedule that fires and does nothing,
   which is why an unmatched cron logs loudly below instead of falling back to
   a default. Guessing wrong here would either double-send the brain's email
   or silently stop it. */
const ROUTES: Record<string, string> = {
  "0 * * * *": "/api/cron/email-brain",
  "40 2 * * *": INTEGRITY,
};

async function ring(path: string, env: Env): Promise<void> {
  try {
    const r = await fetch(`https://r-statistics.co${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
    });
    // Log the outcome so `wrangler tail` shows each run's summary.
    const body = await r.text();
    console.log(`${path}:`, r.status, body.slice(0, 300));
    // Only the daily run reports, so a long outage is one email a day.
    if (path !== INTEGRITY) return;
    if (!r.ok) {
      await tellOwner(env, "The daily billing check did not run", `r-statistics.co answered HTTP ${r.status}.\n\n${body.slice(0, 500)}`);
      return;
    }
    const failing = (JSON.parse(body) as { mail_failing?: string | null }).mail_failing;
    if (failing) {
      await tellOwner(env, "r-statistics.co emails are not being delivered",
        `${failing}\n\nCheck ZeptoMail credits first. Receipts and sign-in notices may be affected.\nThis message came through Cloudflare, not ZeptoMail.`);
    }
  } catch (e) {
    console.log(`${path} failed:`, String(e));
    if (path === INTEGRITY) await tellOwner(env, "The daily billing check did not run", String(e));
  }
}

export default {
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const path = ROUTES[controller.cron];
    if (!path) {
      console.log("UNROUTED CRON, nothing ran:", controller.cron, "known:", Object.keys(ROUTES).join(" / "));
      return;
    }
    ctx.waitUntil(ring(path, env));
  },
};
