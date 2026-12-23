// GET /api/me/daily-windows - which flagship daily lessons this reader may
// open right now, and how many consecutive days they have been sent one.
//
// Consumed by hydrateDailyWindows() in www/lesson-mode.js, which draws the
// "From your email" rail shelf and the 48-hour countdown strip. Shape is fixed
// by that caller:
//
//   { active: [{ slug, title, closes_at, always_open }], streak_days }
//
// Derived entirely from the dseq: send ledger plus the registry in
// _data/daily-flagship.json. No unlock state is stored anywhere, which is the
// same stance /api/me/shelf takes for the legacy windowed lessons.
//
// FLAGSHIP DAILY ONLY. Every row read here is keyed `dseq:<send>`. The legacy
// `seq:<n>` rows that /api/me/shelf reads are a separate namespace and are not
// reachable from this endpoint, so an inbox link already sent keeps working
// and keeps answering from the endpoint it always did.

import type { Env, RequestData } from "../../_middleware";
import { json, err401 } from "../../_lib/errors";
import { activeWindows, MAX_SEND } from "../../_lib/dailyflagship";

/* Same per-user HMAC as unsubscribe, click tracking and the windowed rail.
 * Lifted verbatim from /api/me/shelf rather than shared, matching how that
 * endpoint already carries its own copy: one trust boundary, no new one. */
async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

export const onRequestGet: PagesFunction<Env, string, RequestData> = async (context) => {
  /* A session always wins. The signed link is consulted only when nobody is
   * signed in, so a link can never be used to read one account's windows from
   * inside another's session. Same ordering, and same reason, as
   * /api/me/shelf. The page gate in _middleware.ts deliberately reverses this
   * and lets the link win, because there the point is to open a lesson on a
   * phone that was never signed in. */
  let uid = context.data.user?.id ?? null;
  if (!uid) {
    const url = new URL(context.request.url);
    const lu = url.searchParams.get("u") || "";
    const lt = (url.searchParams.get("t") || "").toLowerCase();
    const secret = (context.env as { EMAIL_UNSUB_SECRET?: string }).EMAIL_UNSUB_SECRET || "";
    if (secret && lu && lt && timingSafeEq(await hmacHex(secret, lu), lt)) uid = lu;
  }
  if (!uid) return err401();

  const { active, streak_days } = await activeWindows(context.env.DB, uid);
  return json({ active, streak_days, total_sends: MAX_SEND });
};
