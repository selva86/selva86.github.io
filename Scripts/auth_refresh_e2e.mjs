// Browser checks of the access-token renewal (www/auth-hydrate.js rsAuth.freshToken) on the gated pages, and of the
// sign-in page's stall timer. Ported from machinelearningplus.com (branch fix-auth-refresh, Scripts/auth_refresh_e2e.mjs).
// Local only: it serves the repo root with `python -m http.server` (its own process, stopped at the end) and stubs
// every API and Supabase call with page.route, so no account and no network are needed, except esm.sh for the sign-in
// page's client library.
//
//   node Scripts/auth_refresh_e2e.mjs
//
// The seeded session is expired (its JWT exp is in the past) and holds a refresh token. Checks: dashboard.html,
// account.html, account-billing.html, account-certificates.html and team.html stay put and call the API with the
// renewed token, which is written back to the same localStorage key in supabase-js's shape; one renewal per page; a
// token the server refuses although it looks current is renewed too; a refused renewal re-reads storage (another tab
// renewed first); a failed renewal removes the dead session and still goes to signin.html; signin.html shows the form
// after about 6 s when the session check hangs, keeps the session, and lays the card out as a fresh visit does.
//
// The storage key: supabase-js names it sb-<first label of the Supabase host>-auth-token. The stub host below makes
// that sb-stub-auth-token; on the live site it is the shared project's sb-<ref>-auth-token. The pages under test find
// any sb-*-auth-token key, so the stub key exercises the same code.
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = path.resolve(import.meta.dirname, "..");
const require = createRequire(path.join(ROOT, "package.json"));
const { chromium } = require("playwright");

const SUPA = "https://stub.supabase.test";
const KEY = "sb-stub-auth-token";            // supabase-js's key for that URL
const USER = { id: "u-test", email: "learner@example.com", display_name: "Test Learner", created_at: 1700000000 };
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version" };

function b64u(o) { return Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
function jwt(expIn) {
  const now = Math.floor(Date.now() / 1000);
  return b64u({ alg: "HS256", typ: "JWT" }) + "." + b64u({ sub: USER.id, email: USER.email, exp: now + expIn, iat: now, n: Math.random() }) + ".sig";
}
const OLD = jwt(-600), NEW = jwt(3600), LIVE = jwt(1800);
// supabase-js's stored shape; expires_at follows the token's own exp, as supabase-js writes it
function session(access, refresh) {
  const exp = JSON.parse(Buffer.from(access.split(".")[1], "base64url").toString()).exp;
  return { access_token: access, token_type: "bearer", expires_in: 3600, expires_at: exp,
    refresh_token: refresh, user: { id: USER.id, email: USER.email, user_metadata: { full_name: USER.display_name } } };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freePort() {
  return new Promise((res) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`); }

// One page run. opts.token: how the Supabase token endpoint answers ("ok" | "fail" | "used-by-other-tab" | "hang").
// opts.me: how /api/me answers an unknown token ("401" | "null"). opts.seed: the stored access token (default OLD).
async function run(browser, base, pagePath, opts = {}) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const seen = { me: [], gate: [], refresh: 0, signin: false, errors: [] };   // gate: the page's own check (team)
  const seedTok = opts.seed || OLD;
  const accepted = new Set([NEW, opts.acceptSeed ? opts.seed : null].filter(Boolean));
  page.on("pageerror", (e) => seen.errors.push(String(e.message || e)));
  page.on("request", (r) => { if (r.isNavigationRequest() && /\/signin(\.html|\/)/.test(r.url()) && !pagePath.startsWith("/signin")) seen.signin = r.url(); });

  await ctx.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith(base) || u.startsWith(SUPA) || (opts.esm && u.startsWith("https://esm.sh/"))) return route.fallback();
    return route.abort();
  });
  // the stub Supabase host answers CORS like the real one (the calls carry apikey and Authorization headers)
  await ctx.route(SUPA + "/**", (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    return route.fallback();
  });
  await ctx.route(SUPA + "/auth/v1/token**", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fallback();
    seen.refresh++;
    const mode = opts.token || "ok";
    const send = (status, o) => route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(o) });
    if (mode === "hang") return;                                         // never answers
    if (mode === "fail") return send(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
    if (mode === "used-by-other-tab") {
      await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, session(NEW, "r-other")]);
      return send(400, { code: 400, error_code: "refresh_token_already_used", msg: "Already Used" });
    }
    const body = JSON.parse(route.request().postData() || "{}");
    if (body.refresh_token !== "r-old") return send(400, { code: 400, error_code: "refresh_token_not_found" });
    return send(200, { access_token: NEW, token_type: "bearer", expires_in: 3600, refresh_token: "r-new", user: session(NEW).user });
  });
  await ctx.route(base + "/api/**", (route) => {
    const req = route.request(), u = new URL(req.url()), auth = (req.headers().authorization || "").replace(/^Bearer /, "");
    const ok = accepted.has(auth);
    const json = (status, o) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(o) });
    if (u.pathname === "/api/_auth-config") return json(200, { url: SUPA, anonKey: "anon-test-key" });
    if (u.pathname === "/api/me") {
      seen.me.push(auth === NEW ? "NEW" : auth === OLD ? "OLD" : auth ? "other" : "none");
      if (ok) return json(200, { user: USER, pro: false });
      return opts.me === "null" ? json(200, { user: null, pro: false }) : json(401, { error: { code: "unauthorized" } });
    }
    if (u.pathname === "/api/me/email-optin") return json(200, { decided: true, nurture: true });
    const tag = auth === NEW ? "NEW" : auth === seedTok ? "SEED" : auth ? "other" : "none";
    if (u.pathname === "/api/teams/me") seen.gate.push(tag);
    if (u.pathname === "/api/teams/me") return ok ? json(200, { teams: [] }) : json(401, {});
    if (u.pathname.startsWith("/api/me/")) return ok ? json(200, { items: [], sessions: [], tracks: [] }) : json(401, {});
    return json(200, {});
  });

  // seed the stored session on the origin, then open the page
  await page.goto(base + "/robots.txt");
  if (!opts.noSeed) await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, session(seedTok, "r-old")]);
  const t0 = Date.now();
  await page.goto(base + pagePath, { waitUntil: "domcontentloaded" });
  return { ctx, page, seen, t0 };
}

async function stored(page) {
  return page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, KEY);
}
// signin.html: Loading... (#booting) and the form (#ui) swap with the `hidden` class
const formState = (page) => page.evaluate(() => ({
  booting: !document.getElementById("booting").classList.contains("hidden"),
  form: !document.getElementById("ui").classList.contains("hidden"),
}));
const formShown = (page, timeout) => page.waitForFunction(() => !document.getElementById("ui").classList.contains("hidden"), null, { timeout }).catch(() => {});

async function gatedStays(browser, base, label, pagePath, opts = {}) {
  const { ctx, page, seen } = await run(browser, base, pagePath, opts);
  await sleep(opts.wait || 3500);
  const s = await stored(page);
  const url = page.url();
  check(`${label}: stays on the page`, !seen.signin && url.includes(pagePath), seen.signin ? "went to " + seen.signin : url);
  check(`${label}: /api/me answered for the renewed token`, seen.me.includes("NEW"), "tokens sent: " + seen.me.join(","));
  if (opts.gate) check(`${label}: the page's own check used the renewed token`, seen.gate.length && seen.gate[seen.gate.length - 1] === "NEW", "tokens sent: " + seen.gate.join(","));
  if (opts.expectRefresh !== false) check(`${label}: one renewal`, seen.refresh === 1, "renewals: " + seen.refresh);
  check(`${label}: renewed session stored in supabase-js shape`, s && s.access_token === NEW && typeof s.expires_at === "number" && s.user && s.user.id === USER.id && (s.refresh_token === "r-new" || s.refresh_token === "r-other"),
    s ? `refresh=${s.refresh_token} expires_at=${s.expires_at}` : "none");
  if (seen.errors.length) console.log("      page errors: " + seen.errors.slice(0, 3).join(" | "));
  await ctx.close();
}

async function main() {
  const port = await freePort();
  const srv = spawn("python", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let i = 0; i < 50; i++) { try { const r = await fetch(base + "/robots.txt"); if (r.ok) break; } catch (e) {} await sleep(200); }
    const browser = await chromium.launch({ headless: true });

    // the gated pages with an expired token: renewed, no trip to sign-in
    await gatedStays(browser, base, "dashboard", "/dashboard.html");
    await gatedStays(browser, base, "dashboard (/api/me says user null)", "/dashboard.html", { me: "null" });
    await gatedStays(browser, base, "account settings", "/account.html");
    await gatedStays(browser, base, "account billing", "/account-billing.html");
    await gatedStays(browser, base, "account certificates", "/account-certificates.html");
    await gatedStays(browser, base, "team", "/team.html", { gate: true });
    // a token that looks current but the server refuses: renewed on the refusal
    await gatedStays(browser, base, "dashboard, refused live token", "/dashboard.html", { seed: LIVE });
    await gatedStays(browser, base, "account, refused live token", "/account.html", { seed: LIVE });
    await gatedStays(browser, base, "team, refused live token", "/team.html", { seed: LIVE, gate: true });
    // another tab renewed first: Supabase says already used, storage holds that tab's session
    await gatedStays(browser, base, "dashboard, other tab renewed first", "/dashboard.html", { token: "used-by-other-tab" });

    // a current token: no renewal at all
    {
      const { ctx, page, seen } = await run(browser, base, "/dashboard.html", { seed: LIVE, acceptSeed: true });
      await sleep(2500);
      check("dashboard, current token: no renewal, stays", seen.refresh === 0 && !seen.signin && page.url().includes("/dashboard.html"), `renewals ${seen.refresh}`);
      await ctx.close();
    }

    // a failed renewal still sends the visitor to sign in
    for (const [label, p] of [["dashboard", "/dashboard.html"], ["account", "/account.html"], ["account billing", "/account-billing.html"], ["team", "/team.html"]]) {
      const { ctx, page, seen } = await run(browser, base, p, { token: "fail" });
      await sleep(3500);
      check(`${label}, failed renewal: goes to signin.html`, !!seen.signin && /next=/.test(seen.signin), seen.signin || "stayed");
      check(`${label}, failed renewal: one renewal, dead session removed`, seen.refresh === 1 && (await stored(page)) === null, `renewals ${seen.refresh}`);
      await ctx.close();
    }

    // signin.html: no session, the form shows straight away (its card is the reference layout below)
    let freshCard = null;
    {
      const { ctx, page, t0 } = await run(browser, base, "/signin.html", { noSeed: true, esm: true });
      await formShown(page, 10000);
      const at = Date.now() - t0;
      freshCard = await page.locator(".card").boundingBox();
      check("signin, no session: form shows quickly", at < 4000, `${at} ms`);
      await ctx.close();
    }
    // signin.html: the token refresh hangs, the form shows at about 6 s, the session is kept
    {
      const { ctx, page, seen, t0 } = await run(browser, base, "/signin.html", { token: "hang", esm: true });
      await page.waitForTimeout(Math.max(0, 4500 - (Date.now() - t0)));
      const early = await formState(page);
      await formShown(page, 9000);
      const at = Date.now() - t0;
      const late = await formState(page);
      const box = await page.locator(".card").boundingBox();
      const s = await stored(page);
      check("signin, hanging refresh: still loading at 4.5 s", early.booting && !early.form, JSON.stringify(early));
      check("signin, hanging refresh: form shows at about 6 s", !late.booting && late.form && at >= 5000 && at <= 8000, `shown after ${at} ms, refresh calls ${seen.refresh}`);
      check("signin, hanging refresh: session kept", s && s.access_token === OLD && s.refresh_token === "r-old");
      check("signin, hanging refresh: card laid out as on a fresh visit", box && freshCard && Math.abs(box.y - freshCard.y) < 1 && Math.abs(box.height - freshCard.height) < 1,
        `${freshCard && freshCard.height} vs ${box && box.height}`);
      // the form works: a magic link request goes out
      let otp = 0;
      await ctx.route(SUPA + "/auth/v1/otp**", (r) => {
        if (r.request().method() === "OPTIONS") return r.fallback();
        otp++; return r.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: "{}" });
      });
      await page.fill("#email", "learner@example.com");
      await page.click("#btn-magic");
      await page.waitForFunction(() => /inbox/.test(document.getElementById("msg").textContent), null, { timeout: 5000 }).catch(() => {});
      check("signin, after the stall: magic link form works", otp === 1, `otp calls ${otp}`);
      if (seen.errors.length) console.log("      page errors: " + seen.errors.slice(0, 3).join(" | "));
      await ctx.close();
    }
    // signin.html: a current session still forwards at once
    {
      const { ctx, page } = await run(browser, base, "/signin.html?next=/dashboard.html", { seed: LIVE, acceptSeed: true, esm: true });
      const ok = await page.waitForURL(/email-optin/, { timeout: 8000 }).then(() => true, () => false);
      check("signin, current session: forwards", ok, page.url());
      await ctx.close();
    }
    // signin.html: an expired session that supabase-js renews still forwards
    {
      const { ctx, page, seen } = await run(browser, base, "/signin.html?next=/dashboard.html", { esm: true });
      const ok = await page.waitForURL(/email-optin/, { timeout: 8000 }).then(() => true, () => false);
      check("signin, expired session renewed: forwards", ok && seen.refresh === 1, `${page.url()}, renewals ${seen.refresh}`);
      await ctx.close();
    }

    await browser.close();
  } finally {
    srv.kill();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
