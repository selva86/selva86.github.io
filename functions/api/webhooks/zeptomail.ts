// POST /api/webhooks/zeptomail?key=<secret> - delivery/engagement events.
//
// ZeptoMail webhooks (Mail Agent -> Webhooks) POST here for opens, clicks,
// bounces. Auth = shared secret in the URL (configure the full URL including
// ?key= in the ZeptoMail dashboard; value = ZEPTOMAIL_WEBHOOK_SECRET).
//
// Parsing is deliberately defensive: ZeptoMail's payload shape has varied
// (event_name arrays, nested event_message), so this extracts the event type
// and recipient from several candidate locations and stores a raw slice in
// meta. Rows land in email_events; a hard bounce or complaint flips
// users.email_status, which the brain treats as full suppression.

import type { Env, RequestData } from "../../_middleware";
import { json, jsonError, err401 } from "../../_lib/errors";

function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

// Map ZeptoMail event names onto our canonical set.
function canonicalEvent(raw: string): string | null {
  const s = raw.toLowerCase();
  if (s.includes("hardbounce")) return "bounce";
  if (s.includes("softbounce")) return "soft_bounce";
  if (s.includes("open")) return "open";
  if (s.includes("click")) return "click";
  if (s.includes("delivered") || s.includes("delivery")) return "delivered";
  if (s.includes("spam") || s.includes("complaint") || s.includes("abuse")) return "complaint";
  if (s.includes("unsubscribe")) return "unsubscribe";
  return null;
}

/* Which address in the payload is the READER?
 *
 * The old version returned the first email-like string a depth-first walk
 * found, preferring a few recipient-ish keys but only when they sat on the
 * object currently being walked. On a real ZeptoMail hardbounce that is the
 * wrong string. The shape, read off a stored payload on 2026-12-24:
 *
 *   event_name: ["hardbounce"]
 *   event_message: [{ email_info: {
 *       email_reference: "2518b...@bounce-zem.r-statistics.co",   <- returned
 *       reply_to: [{ address: "akshay@r-statistics.co" }],
 *       bounce_address: "akshay@bounce-zem.r-statistics.co",
 *       ... the recipient, further down ... } }]
 *
 * email_info carries none of the preferred keys, so the blind fallback ran
 * and email_reference won. The consequence was not cosmetic: the handler
 * only flips users.email_status when the address JOINS a user row, and an
 * envelope address never does. Measured on production the same day: 135
 * distinct bounces recorded, 135 of them an @bounce-zem address, and
 * users.email_status set to "bounced" on exactly ZERO rows. The brain's
 * suppression gate reads that column, so it has never once fired, and every
 * address that hard-bounced is still being mailed on every run.
 *
 * Three ordered preferences now, each a fallback for the one before, so this
 * can only do better than the old walk and never worse:
 *   1. an address under a recipient-named key, on someone else's domain
 *   2. any address on someone else's domain
 *   3. anything at all (the old behaviour)
 * Our own domains are infrastructure in a bounce payload: the return path,
 * the bounce mailbox and the reply-to are all ours, and the reader never is.
 * Keeping them as a last resort means a bounce to our own address still
 * records something rather than nothing. */
const OUR_DOMAINS = /(^|\.)r-statistics\.co$/i;
const NOT_RECIPIENT = new Set([
  "email_reference", "bounce_address", "return_path", "reply_to",
  "from", "from_address", "sender", "mail_from",
]);
const RECIPIENT_KEYS = new Set([
  "email_address", "recipient", "recipient_address", "to", "to_address", "receiver",
]);

interface Found { email: string; preferred: boolean }

function collectEmails(node: unknown, out: Found[], depth = 0, key = "", preferred = false): void {
  if (depth > 8 || node == null || out.length > 40) return;
  if (typeof node === "string") {
    const m = node.match(/[^\s@"<>,;]+@[^\s@"<>,;]+\.[^\s@"<>,;]{2,}/);
    if (m) out.push({ email: m[0].toLowerCase(), preferred });
    return;
  }
  if (Array.isArray(node)) {
    for (const v of node) collectEmails(v, out, depth + 1, key, preferred);
    return;
  }
  if (typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      const lk = k.toLowerCase();
      if (NOT_RECIPIENT.has(lk)) continue;          // ours, never the reader
      collectEmails(v, out, depth + 1, lk, preferred || RECIPIENT_KEYS.has(lk));
    }
  }
}

function domainOf(e: string): string {
  const at = e.lastIndexOf("@");
  return at < 0 ? "" : e.slice(at + 1);
}

export function findEmail(payload: unknown): string | null {
  const found: Found[] = [];
  collectEmails(payload, found);
  const theirs = found.filter((f) => !OUR_DOMAINS.test(domainOf(f.email)));
  return theirs.find((f) => f.preferred)?.email
      ?? theirs[0]?.email
      ?? found[0]?.email
      ?? null;
}

function findEventNames(payload: unknown): string[] {
  const out: string[] = [];
  const walk = (node: unknown, depth: number) => {
    if (depth > 5 || node == null) return;
    if (Array.isArray(node)) { node.forEach((v) => walk(v, depth + 1)); return; }
    if (typeof node === "object") {
      const o = node as Record<string, unknown>;
      for (const k of ["event_name", "event", "event_type"]) {
        const v = o[k];
        if (typeof v === "string") out.push(v);
        if (Array.isArray(v)) v.forEach((x) => typeof x === "string" && out.push(x));
      }
      Object.values(o).forEach((v) => walk(v, depth + 1));
    }
  };
  walk(payload, 0);
  return out;
}

// The secret may arrive as ?key= in the URL (how we document it) or via the
// Authorization header (ZeptoMail's webhook config offers header-auth boxes;
// either the raw secret or "Bearer <secret>" is accepted).
function authorized(request: Request, secret: string): boolean {
  if (!secret) return false;
  const key = new URL(request.url).searchParams.get("key") || "";
  if (key && timingSafeEq(key, secret)) return true;
  const h = request.headers.get("Authorization") || "";
  const v = h.startsWith("Bearer ") ? h.slice(7) : h;
  return !!v && timingSafeEq(v, secret);
}

// ZeptoMail's "Verify" button may probe the endpoint before any event flows;
// answer GET with a plain 200 so verification succeeds.
export const onRequestGet: PagesFunction<Env & { ZEPTOMAIL_WEBHOOK_SECRET?: string }, string, RequestData> = async (context) => {
  if (!authorized(context.request, context.env.ZEPTOMAIL_WEBHOOK_SECRET || "")) return err401();
  return json({ ok: true, ready: true });
};

export const onRequestPost: PagesFunction<Env & { ZEPTOMAIL_WEBHOOK_SECRET?: string }, string, RequestData> = async (context) => {
  if (!authorized(context.request, context.env.ZEPTOMAIL_WEBHOOK_SECRET || "")) return err401();

  let payload: unknown;
  try { payload = await context.request.json(); } catch { return jsonError(400, "bad_body", "Invalid JSON"); }

  const now = Math.floor(Date.now() / 1000);
  const email = findEmail(payload);
  const events = findEventNames(payload).map(canonicalEvent).filter(Boolean) as string[];
  /* 400 cut the payload off before the recipient key, which is exactly the
     part anyone debugging this needs. 2000 still bounds the row. */
  const meta = JSON.stringify(payload).slice(0, 2000);

  if (!events.length) {
    // Unknown shape: log it so the dashboard shows something to debug.
    await context.env.DB.prepare(
      "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (NULL, ?1, NULL, 'unknown', ?2, ?3)",
    ).bind(email, now, meta).run();
    return json({ ok: true, recorded: 0 });
  }

  let userId: string | null = null;
  if (email) {
    const row = await context.env.DB.prepare("SELECT id FROM users WHERE lower(email) = ?1")
      .bind(email).first<{ id: string }>();
    userId = row?.id ?? null;
  }

  for (const ev of events) {
    await context.env.DB.prepare(
      "INSERT INTO email_events (user_id, email, email_key, event, at, meta) VALUES (?1, ?2, NULL, ?3, ?4, ?5)",
    ).bind(userId, email, ev, now, meta).run();
    if (userId && (ev === "bounce" || ev === "complaint")) {
      await context.env.DB.prepare("UPDATE users SET email_status = ?1 WHERE id = ?2")
        .bind(ev === "bounce" ? "bounced" : "complained", userId).run();
    }
  }
  return json({ ok: true, recorded: events.length });
};
