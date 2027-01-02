// Runs on every request. Verifies JWT if present, attaches { user, payload } to
// data so endpoint handlers can read `context.data.user` without re-verifying.
// Does NOT enforce auth; that is per-endpoint. Unauthenticated requests pass
// through with user=null.
//
// Also (Phase 1.4):
// - Rejects (treats as anon) if the session_id is in KV revoked list.
// - Upserts a row in `sessions` table on first sight of a session_id; bumps
//   last_seen_at on subsequent requests with 60s throttle (KV-backed) so we
//   don't write to D1 on every single page load.

import { extractToken, verifyJWT, type JWTPayload } from "./_lib/auth";
import { getUserById, isSessionRevoked, upsertSession, upsertUserFromSupabase, type User } from "./_lib/db";
import { settleFirstSight } from "./_lib/signup-claim";
import { SITE_KEY } from "./_lib/site-key";
import { parseDeviceLabel } from "./_lib/devices";
import { resolveScope, scopeCovers } from "./_lib/entitlement";
import { claimPass, PASS_TRACK } from "./_lib/pass";
import { isProActive } from "./_lib/db";
import { readCookie, verifyIdCookie, ID_COOKIE } from "./_lib/idcookie";
import { resolveDailyAccess, flagshipLesson, type DailyAccess } from "./_lib/dailyflagship";
import proLessonsJson from "./_data/pro-lessons.json";
import renamedPagesJson from "./_data/renamed-pages.json";
import miniCoursesJson from "./_data/mini-courses.json";

// Slug -> roadmap track key of built lesson pages whose access is Pro
// (generated at build time by Scripts/build_lessons_tracker.py). Requests for
// these pages get their locked step content stripped server-side unless the
// requester's entitlement scope covers the lesson's track, so the paid lesson
// body never reaches a non-entitled client.
const PRO_LESSONS = proLessonsJson as Record<string, string>;
const LESSON_PREVIEW_STEPS = 2; // must match PREVIEW_STEPS in www/lesson-mode.js

// Old slug -> new slug for pages that were renamed or retired after
// publication, so the indexed URL keeps its link equity instead of 404ing.
// `_redirects` cannot do this on a `pages_build_output_dir` project (proven
// ineffective; see the deviations table in CLAUDE.md), and middleware runs
// ahead of the asset server, so this map is the only reliable 301 mechanism
// here.
//
// Keys and values are site-root-relative slugs with NO leading slash and NO
// `.html` extension. Nested paths are supported: "tools/old-tool" ->
// "tools/new-tool" redirects /tools/old-tool.html and its extensionless twin.
// Add an entry whenever a published page is renamed. Never remove one.
const RENAMED_PAGES = renamedPagesJson as Record<string, string>;

// Windowed nurture lessons (Plans/01_email_and_nurture/windowed-lessons-
// implementation-plan.md): slug -> sequence number, for BUILT lessons only
// (the factory fills slugs as lessons ship). A windowed page serves only to
// Pro, or to the user whose seq:<n> email was sent within the window; anyone
// else is 302d to the graceful expiry page. Never in PRO_LESSONS.
interface MiniCoursesData {
  window_hours: number;
  sequence: Array<{ seq: number; kind: string; slug?: string | null }>;
}
const MINI = miniCoursesJson as unknown as MiniCoursesData;
const WINDOWED: Record<string, number> = {};
for (const it of MINI.sequence) {
  if (it.kind === "lesson" && it.slug) WINDOWED[it.slug] = it.seq;
}
const WINDOW_SEC = (MINI.window_hours || 72) * 3600;

async function hmacHexMw(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Serve a windowed lesson or redirect to the expiry page. Fail-CLOSED to the
// expiry page (it is graceful and names what is open), never to a 404.
async function serveWindowedLesson(
  context: { request: Request; env: Env },
  res: Response,
  slug: string,
  seq: number,
): Promise<Response> {
  try {
    // 1. Pro (or track scope) opens everything, forever.
    const scope = await requesterScope(context);
    if (scope !== "0") return windowedOk(res);
    // 2. Resolve WHO: the signed link token (?u&t, same per-user HMAC as
    //    unsubscribe/tracking) wins over the session, so email clicks work
    //    signed-out on any device.
    const url = new URL(context.request.url);
    let uid: string | null = null;
    const tu = url.searchParams.get("u"), tt = url.searchParams.get("t");
    const secret = (context.env as { EMAIL_UNSUB_SECRET?: string }).EMAIL_UNSUB_SECRET || "";
    if (tu && tt && secret && (await hmacHexMw(secret, tu)) === tt.toLowerCase()) {
      uid = tu;
    } else {
      const token = extractToken(context.request);
      if (token) {
        const payload = await verifyJWT(token, context.env as never).catch(() => null);
        uid = payload?.sub ?? null;
      }
    }
    // 3. The window: their seq:<n> email sent within the last 72h.
    if (uid) {
      const row = await context.env.DB.prepare(
        "SELECT sent_at FROM sent_emails WHERE user_id = ?1 AND email_key = ?2",
      ).bind(uid, `seq:${seq}`).first<{ sent_at: number }>();
      if (row && Math.floor(Date.now() / 1000) - row.sent_at < WINDOW_SEC) {
        return windowedOk(res);
      }
    }
  } catch { /* fall through to the expiry page */ }
  const to = new URL(context.request.url);
  to.pathname = "/lesson-locked.html";
  to.search = `?slug=${encodeURIComponent(slug)}`;
  return new Response(null, {
    status: 302,
    headers: { Location: to.toString(), "Cache-Control": "private, no-store" },
  });
}

function windowedOk(res: Response): Response {
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}

// Resolve the requester's Pro entitlement for a page request. Fail-closed:
// any error means "not Pro" (they get the stripped page; the client's
// reload-once path retries after hydration). KV-cached briefly so hot lesson
// browsing does not hit D1 on every page.
/* True when this signed-in reader had already opened this lesson before it
   was regated. Fail-closed: any error means "not grandfathered", which is the
   same outcome as before the map existed. One KV read, only on a lesson the
   reader is not otherwise entitled to. */
async function grandfathered(
  context: { request: Request; env: Env },
  lessonSlug: string,
): Promise<boolean> {
  try {
    const sub = await requesterSub(context);
    if (!sub) return false;
    const raw = await context.env.KV.get(`gf:${sub}`);
    if (!raw) return false;
    const slugs = JSON.parse(raw) as string[];
    return Array.isArray(slugs) && slugs.indexOf(lessonSlug) !== -1;
  } catch {
    return false;
  }
}

/* Who is asking, for a page that an EMAIL may have sent them to.
   The signed link token (?u&t, the same per-user HMAC as unsubscribe and click
   tracking) wins over the session, exactly as serveWindowedLesson resolves it,
   so a daily email opened on a phone that was never signed in still works.
   Falls back to the identity cookie or a bearer token. Never throws. */
async function requesterSubOrLink(context: { request: Request; env: Env }): Promise<string | null> {
  try {
    const url = new URL(context.request.url);
    const tu = url.searchParams.get("u"), tt = url.searchParams.get("t");
    const secret = (context.env as { EMAIL_UNSUB_SECRET?: string }).EMAIL_UNSUB_SECRET || "";
    if (tu && tt && secret && (await hmacHexMw(secret, tu)) === tt.toLowerCase()) return tu;
  } catch { /* fall through to the session */ }
  return requesterSub(context);
}

/* Stamp the daily-email state the player reads. Used on BOTH paths: the open
   window (unstripped) and the expired one (stripped), because the player needs
   to tell "you have time left" from "your window closed" and renders a
   different thing for each. */
function stampDaily(res: Response, daily: DailyAccess): Response {
  return new HTMLRewriter()
    .on("body", {
      element(el) {
        el.setAttribute("data-daily-state", daily.state);
        if (daily.closesAt) el.setAttribute("data-daily-closes-at", String(daily.closesAt));
      },
    })
    .transform(res);
}

async function serveProLesson(
  context: { request: Request; env: Env },
  res: Response,
  lessonTrack: string,
  lessonSlug: string,
): Promise<Response> {
  const scope = await requesterScope(context);
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "private, no-store");
  if (scopeCovers(scope, lessonTrack)) return out;
  // Grandfathering (2026-11-11 regating): 17 lessons that were free became
  // Pro when the free tier was redistributed to the opening lesson of every
  // section. Anyone who had already opened one keeps it, for good. The map
  // lives in KV as gf:<user id> -> ["slug", ...] rather than in this repo,
  // which is public: it is a list of who read what. 49 users, 146 pairs,
  // taken from reading_progress on the day of the change.
  if (await grandfathered(context, lessonSlug)) return out;
  // Flagship daily-email access (playbook sections 1 and 6). One of the 26
  // lessons the daily series drips into, opened by someone we actually sent
  // there, serves in full for the life of their window and forever once they
  // finish it. This grants ONE LESSON, never the track: `scope` is untouched,
  // so the rail, the certificate and every other Pro lesson stay locked.
  //
  // The in-memory slug lookup comes first so the other 419 Pro lessons never
  // pay for a D1 read. Fail-closed throughout: no row, a shut window, or any
  // error leaves `state` at "none" and the strip below runs as it always has.
  let daily: DailyAccess = { state: "none", closesAt: 0, send: 0 };
  if (flagshipLesson(lessonSlug)) {
    const uid = await requesterSubOrLink(context);
    if (uid) daily = await resolveDailyAccess(context.env.DB, uid, lessonSlug);
    if (daily.state === "always" || daily.state === "open") return stampDaily(out, daily);
  }
  // Claim-to-start DA pass: a signed-in free user opening a gated DA-track
  // lesson for the first time claims their 30 days right here, and this very
  // page serves in full. The KV scope cache is busted so the claim takes
  // effect everywhere immediately. Replays are no-ops (claimPass guards).
  if (lessonTrack === PASS_TRACK) {
    try {
      if ((await context.env.KV.get("flag:da-pass")) === "on") {
        const sub = await requesterSub(context);
        if (sub) {
          const user = await getUserById(context.env.DB, sub);
          if (user && !isProActive(user) && !user.pass_claimed_at) {
            if (await claimPass(context.env.DB, user.id)) {
              await context.env.KV.delete(`prolesson:${sub}`).catch(() => undefined);
              return out; // their pass just started; serve the full lesson
            }
          }
        }
      }
    } catch { /* fail closed to the normal strip */ }
  }
  let stepIdx = 0;
  return new HTMLRewriter()
    .on("body", {
      element(el) {
        el.setAttribute("data-stripped", "1");
        // An expired 48h window is stripped like any other locked page, but it
        // is NOT the same situation and must not read as one. The playbook
        // retires the 302 to lesson-locked.html for these: the reader keeps a
        // playable first two steps and the player shows the "your 48-hour
        // window closed" modal on Continue instead of a cold redirect.
        if (daily.state === "expired") {
          el.setAttribute("data-daily-state", "expired");
          if (daily.closesAt) el.setAttribute("data-daily-closes-at", String(daily.closesAt));
        }
      },
    })
    .on("section.lesson-step", {
      element(el) { if (stepIdx++ >= LESSON_PREVIEW_STEPS) el.setInnerContent("", { html: false }); },
    })
    .transform(out);
}

// Who is asking, for PAGE requests. The signed identity cookie (`rsc-id`, set
// by /api/me, 30-day sliding) is checked first; a Bearer/JWT-cookie holder is
// the fallback so API-style requests and the transition period keep working.
// Returns the user id or null; never throws.
async function requesterSub(context: { request: Request; env: Env }): Promise<string | null> {
  const secret = context.env.EDGE_ID_SECRET || "";
  if (secret) {
    const sub = await verifyIdCookie(secret, readCookie(context.request, ID_COOKIE));
    if (sub) return sub;
  }
  const token = extractToken(context.request);
  if (!token) return null;
  const payload = await verifyJWT(token, context.env as never).catch(() => null);
  return payload?.sub ?? null;
}

// Entitlement scope of the requester: "0" | "all" | <track>. Fail-closed to
// "0" on any error; KV-cached briefly (the purchase webhook deletes the cache
// key so an upgrade takes effect immediately).
async function requesterScope(context: { request: Request; env: Env }): Promise<string> {
  try {
    const sub = await requesterSub(context);
    if (!sub) return "0";
    const kvKey = `prolesson:${sub}`;
    const cached = await context.env.KV.get(kvKey);
    if (cached) return cached;
    const user = await getUserById(context.env.DB, sub);
    const scope = await resolveScope(context.env, user);
    await context.env.KV.put(kvKey, scope, { expirationTtl: 300 });
    return scope;
  } catch (_) {
    return "0";
  }
}

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  CERTS: R2Bucket;
  AVATARS: R2Bucket;
  EXPORTS: R2Bucket;
  COURSE_MEDIA: R2Bucket;
  SUPABASE_JWT_SECRET?: string;   // optional; only needed for legacy HS256 tokens
  EDGE_ID_SECRET?: string;        // signs the rsc-id identity cookie (functions/_lib/idcookie.ts)
  // Price-lock prices: the annual plans with the first charge 60 days out.
  PADDLE_PRICE_SINGLE_YEAR_LOCK?: string;
  PADDLE_PRICE_AA_YEAR_LOCK?: string;
  SUPABASE_URL: string;           // used to fetch JWKS for ES256 verification
  SUPABASE_WEBHOOK_SECRET: string; // shared secret for /api/webhooks/supabase
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  PADDLE_API_KEY: string;
  PADDLE_WEBHOOK_SECRET: string;
  PADDLE_CLIENT_TOKEN?: string;    // public client-side token (test_/live_) for Paddle.js checkout
  PADDLE_TEAMS_PRICE_ID?: string;  // teams per-seat price id, used by checkout + webhook matching
  PADDLE_PRICE_SINGLE_MONTH?: string; // individual-plan price ids, surfaced via /api/_auth-config
  PADDLE_PRICE_SINGLE_YEAR?: string;
  PADDLE_PRICE_AA_MONTH?: string;
  PADDLE_PRICE_AA_QUARTER?: string;   // roadmap Pro panel only; see _auth-config
  PADDLE_PRICE_AA_YEAR?: string;
  PADDLE_PRICE_LIFETIME?: string;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  RAZORPAY_WEBHOOK_SECRET: string;
  ZOHO_AUTH_TOKEN: string;
  ZOHO_LIST_KEY: string;
  ZOHO_CAMPAIGNS_API_DOMAIN: string;     // e.g. https://www.zohoapis.in
  ZOHO_ZEPTOMAIL_TOKEN: string;
  ZOHO_ZEPTOMAIL_SENDER: string;
  SENTRY_DSN: string;
  ENVIRONMENT: string;
  SITE_ORIGIN: string;
  /* Cloudflare Turnstile secret for the public forms (functions/_lib/form-guard.ts).
     Optional on purpose: while it is unset nothing is challenged, so the forms
     keep working before the keys exist. Set it with
     `wrangler pages secret put TURNSTILE_SECRET` to turn verification on. */
  TURNSTILE_SECRET?: string;
}

export interface RequestData {
  user: User | null;
  payload: JWTPayload | null;
  session_id: string | null;
  lazy_created?: boolean;  // this request created the D1 row (first sight); /api/me skips its retry
  // PagesFunction's Data generic is constrained to Record<string, unknown>;
  // without this index signature every endpoint using RequestData raises
  // TS2344. Type-only; no runtime effect.
  [key: string]: unknown;
}

const TOUCH_THROTTLE_SEC = 600; // skip session upsert if we touched it < 10 min ago (KV write budget)

export const onRequest: PagesFunction<Env, string, RequestData> = async (context) => {
  // --- Phase 8: block source/config files from being served ---
  // This legacy pages_build_output_dir project ignores .assetsignore, and
  // _redirects cannot 404 files that exist as static assets. Middleware runs
  // ahead of the asset server, so a 404 here is the reliable block.
  // CAREFUL: /posts/ is the user-facing Compendium, so only *.md under it is
  // blocked here, never the directory or its generated HTML. Same treatment for
  // /lessons/ (interactive lesson markdown source) and the _lessons/ fragment
  // dir: source must 404 while the built /<slug>.html lesson pages serve 200.
  const path = new URL(context.request.url).pathname;
  /* _?mocks, not _mocks: the underscore-less mocks/ directory holds two
     lesson-locked design mocks and was never in this list, so both were
     served on the apex. Measured 2026-12-23:
     https://r-statistics.co/mocks/lesson-locked-recommended.html -> 200.
     Nothing links to either, so they were unlisted rather than hidden. */
  const BLOCK_DIRS = /^\/(?:_posts|_lessons|_build|Scripts|Plan|Plans|_archive|_?mocks|post_plans|workers)(?:\/|$)/i;
  const BLOCK_FILES = /^\/(?:wrangler\.toml|schema\.sql|package\.json|package-lock\.json|tsconfig\.json|BUILD-PHASE-0\.md|CLAUDE\.md|AGENTS\.md|post_queue\.json|curriculum-status\.json|pseo-status\.json|lessons-status\.json|\.dev\.vars(?:\.example)?|\.gitignore|\.claudecodeignore|CNAME)$/i;
  const BLOCK_SOURCE_MD = /^\/(?:posts|lessons)\/.+\.md$/i;
  /* Eight saved pages from another site, deleted 2027-01-02. Pages keeps serving
     a recently requested file for up to a week after a deploy removes it, so
     deleting them was not enough on its own: each still returned 200. */
  const BLOCK_REMOVED = /^\/(?:bd_(?:careers|free|gifts|hb|home|inc)|bootdev_(?:courses|pricing))(?:\.html)?$/i;
  if (BLOCK_DIRS.test(path) || BLOCK_FILES.test(path) || BLOCK_SOURCE_MD.test(path) || BLOCK_REMOVED.test(path)) {
    return new Response("Not Found", { status: 404 });
  }

  // --- The production pages.dev alias duplicates the whole site ---
  // r-statistics-co.pages.dev serves every page with no noindex (Cloudflare
  // noindexes only branch and hash previews), so search engines could index a
  // second copy. Readers and crawlers get a 301 to the same path on the custom
  // domain. /api/* and /.well-known/* are left alone in case a webhook or
  // integration still calls this host. Previews (<branch>.r-statistics-co.
  // pages.dev) do not match. Assets excluded in _routes.json never reach this
  // line; _headers gives them X-Robots-Tag: noindex on this host instead.
  // robots.txt stays open on purpose: crawlers must fetch pages to see the 301.
  const reqUrl = new URL(context.request.url);
  if (reqUrl.hostname === "r-statistics-co.pages.dev"
      && (context.request.method === "GET" || context.request.method === "HEAD")
      && !path.startsWith("/api/") && !path.startsWith("/.well-known/")) {
    return new Response(null, {
      status: 301,
      headers: {
        "Location": "https://r-statistics.co" + reqUrl.pathname + reqUrl.search,
        "X-Robots-Tag": "noindex",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  // --- Static assets: no user context needed ---
  // Belt to _routes.json's braces: any asset request that still reaches the
  // Function skips auth entirely. Assets carry the session cookie (browsers
  // send it on every same-origin request), and before this line each such
  // request paid JWT verification plus three KV reads. Runs AFTER the block
  // lists above so /_build/foo.css and friends still 404.
  const ASSET_EXT = /\.(?:css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|txt|xml|json|csv|pdf|webmanifest|mp4|webm|wasm|pf_meta|pf_index|pf_fragment|pf_filter)$/i;
  // /api/* and /.well-known/* are function routes even when their URL ends in
  // an asset extension (badge.json, did.json, a future export.csv): they must
  // keep full middleware context, so only true asset paths short-circuit.
  if (context.request.method === "GET" && ASSET_EXT.test(path)
      && !path.startsWith("/api/") && !path.startsWith("/.well-known/")) {
    // Routed .json endpoints (badge.json, did.json) still execute via next();
    // give them the same anonymous defaults the auth block would have set.
    context.data.user = null;
    context.data.payload = null;
    context.data.session_id = null;
    return context.next();
  }

  // --- 301 renamed pages to their new slug ---
  // Must run before the .html rewrite below, which would otherwise hand the
  // old path to the asset server (404 for a deleted page, or a stale 200 for
  // one still on disk). Both `/Old.html` and the extensionless `/Old` twin
  // redirect to the canonical `/New.html`. Nested paths (`/tools/Old.html`)
  // are matched too, so the key may contain slashes.
  // Own-property lookup only: a bare `RENAMED_PAGES[key]` also matches
  // inherited Object members, so `/constructor.html` would 301 to garbage.
  const renameKey = path.endsWith(".html") ? path.slice(1, -".html".length) : path.slice(1);
  if (renameKey && Object.prototype.hasOwnProperty.call(RENAMED_PAGES, renameKey)) {
    const to = new URL(context.request.url);
    to.pathname = "/" + RENAMED_PAGES[renameKey] + ".html";
    return new Response(null, {
      status: 301,
      headers: { Location: to.toString(), "Cache-Control": "public, max-age=86400" },
    });
  }

  // --- Phase 8: preserve .html URLs (serve 200, no 308 redirect to clean) ---
  // CF Pages default 308-redirects /X.html -> /X. All ~1,300 pages are indexed
  // and canonical-tagged as .html, so we keep .html serving 200 by rewriting
  // the request to the clean path (which the asset server serves 200) and
  // returning that response at the original .html URL. No loop: context.next()
  // goes to the asset server, not back through this middleware.
  if (path.endsWith(".html")) {
    const url = new URL(context.request.url);
    url.pathname = path.endsWith("/index.html")
      ? path.slice(0, -"index.html".length) // /foo/index.html -> /foo/ ; /index.html -> /
      : path.slice(0, -".html".length);      // /foo.html -> /foo
    const res = await context.next(new Request(url.toString(), context.request));

    // --- Pro lesson enforcement (server-side) ---
    // The client paywall is UX, not security: the full lesson body ships in
    // the HTML. For Pro lessons, strip every step beyond the preview unless
    // the requester is Pro. Responses depend on auth, so they must never be
    // cached or served stale across entitlement states.
    const lessonSlug = path.slice(1, -".html".length);
    if (!path.slice(1).includes("/") && WINDOWED[lessonSlug] !== undefined) {
      return serveWindowedLesson(context, res, lessonSlug, WINDOWED[lessonSlug]);
    }
    if (!path.slice(1).includes("/") && PRO_LESSONS[lessonSlug]) {
      return serveProLesson(context, res, PRO_LESSONS[lessonSlug], lessonSlug);
    }

    // Restore edge/browser caching for HTML. Worker responses default to
    // no-store; pages are static shells (auth/personalization is client-side
    // via /api/me, which stays no-store), so a short TTL + stale-while-
    // revalidate is safe and balances freshness against frequent republishes.
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "public, max-age=300, stale-while-revalidate=86400");
    return out;
  }

  // Extensionless twin of a Pro lesson page (/X serves alongside /X.html on
  // this project) must get the identical treatment or the strip is trivially
  // bypassed by dropping the extension.
  const cleanSlug = path.slice(1);
  if (context.request.method === "GET" && !cleanSlug.includes("/") && !cleanSlug.includes(".") && WINDOWED[cleanSlug] !== undefined) {
    const res = await context.next();
    return serveWindowedLesson(context, res, cleanSlug, WINDOWED[cleanSlug]);
  }
  if (context.request.method === "GET" && !cleanSlug.includes("/") && !cleanSlug.includes(".") && PRO_LESSONS[cleanSlug]) {
    const res = await context.next();
    return serveProLesson(context, res, PRO_LESSONS[cleanSlug], cleanSlug);
  }

  context.data.user = null;
  context.data.payload = null;
  context.data.session_id = null;

  const token = extractToken(context.request);
  if (!token) return context.next();

  const payload = await verifyJWT(token, context.env);
  if (!payload?.sub) return context.next();

  // Derive session_id. Newer Supabase JWTs include it as a claim; older
  // configs don't, so fall back to a deterministic synthetic id so the
  // sessions UI still has one row per JWT.
  const sessionId = (payload.session_id as string | undefined)
    || `synth:${payload.sub}:${payload.iat ?? 0}`;

  // Hard revocation check: if this session is in the KV revoke list, treat
  // as anon. The Supabase JWT itself stays valid until its natural expiry
  // (~1h) but our app refuses it.
  if (await isSessionRevoked(context.env.KV, sessionId)) {
    return context.next();
  }

  context.data.payload = payload;
  context.data.session_id = sessionId;
  context.data.user = await getUserById(context.env.DB, payload.sub);

  // Shared Supabase project (machinelearningplus.com signs in with the same
  // accounts): the auth webhook mirrors only this site's tagged signups, so an
  // untagged account (Google, GitHub, one-tap) or one from the sister site has
  // a valid session here but no D1 row yet. Create it on the first
  // authenticated request of any kind, not only on /api/me, so no endpoint
  // answers 401 to a signed-in person (ML+ found that loop on 2026-10-06).
  // settleFirstSight then reads the account from Supabase and decides whether
  // it signed up here (attribution, tag write-back and the owner's email;
  // _lib/signup-site.ts).
  if (!context.data.user && payload.email) {
    try {
      const meta = (payload.user_metadata ?? {}) as Record<string, unknown>;
      await upsertUserFromSupabase(context.env.DB, {
        id: payload.sub,
        email: payload.email,
        display_name: (meta.full_name as string) || (meta.name as string) || payload.email.split("@")[0],
        avatar_url: (meta.avatar_url as string) || undefined,
        country: context.request.headers.get("CF-IPCountry") || undefined,
      });
      context.data.user = await getUserById(context.env.DB, payload.sub);
      const fresh = context.data.user;
      if (fresh) {
        context.data.lazy_created = true;
        context.waitUntil(settleFirstSight(context.env, SITE_KEY,
          { id: fresh.id, email: fresh.email, created_at: fresh.created_at }, token));
      }
    } catch (e) {
      console.error(`[auth] lazy user create failed for ${payload.sub}: ${(e as Error).message}`);
    }
  }

  // Throttled session upsert: avoid 1 D1 write per page load by skipping if
  // we touched this session within the last 60s. KV is the throttle store
  // (cheap reads, eventual consistency is fine).
  try {
    const touchKey = `session-touched:${sessionId}`;
    const touched = await context.env.KV.get(touchKey);
    if (!touched) {
      const ua = context.request.headers.get("user-agent") || "";
      await upsertSession(context.env.DB, {
        session_id: sessionId,
        user_id: payload.sub,
        device: parseDeviceLabel(ua),
        user_agent: ua,
        expires_at: payload.exp ?? Math.floor(Date.now() / 1000) + 3600,
      });
      await context.env.KV.put(touchKey, "1", { expirationTtl: TOUCH_THROTTLE_SEC });
    }
  } catch (e) {
    // Don't block the request if session bookkeeping fails.
    console.error("[middleware] session upsert failed:", (e as Error).message);
  }

  return context.next();
};
