// Checks for the billing alerts, run against the real source.
//
//   A refused API key is ONE finding that names the key, not nine missing prices.
//   hasPurchased() answers null, never false, when Paddle cannot be asked, and
//   the cart sweep then mails nobody and leaves no marker.
//   A Lifetime buyer whose old subscription will not cancel raises an alert.
//   One refund, delivered as several events, moves the ledger once.
//
// Run: node Scripts/functions-truth/billing-alerts.test.mjs
import { mkdtempSync } from "node:fs";
import { createHmac } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const esbuild = await import("esbuild");
const out = mkdtempSync(path.join(tmpdir(), "billing-alerts-"));
async function load(rel) {
  const outfile = path.join(out, rel.replace(/\W/g, "_") + ".mjs");
  await esbuild.build({ entryPoints: [path.join(ROOT, "functions", rel)], bundle: true,
    format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile, logLevel: "error" });
  return import(pathToFileURL(outfile).href);
}
const [I, C, P, W, L] = await Promise.all([
  load("api/cron/integrity.ts"), load("_lib/cartrecovery.ts"),
  load("_lib/payments.ts"), load("api/webhooks/paddle.ts"),
  load("api/billing/lifetime-credit.ts")]);

let n = 0, fails = 0;
function eq(a, b, label) {
  n++;
  try { assert.deepEqual(a, b); }
  catch { fails++; console.log(`  FAIL ${label}\n       got  ${JSON.stringify(a)}\n       want ${JSON.stringify(b)}`); }
}
const ok = (c, label) => eq(!!c, true, label);

// Every statement is recorded; `answer(sql, args)` supplies reads.
function fakeEnv(answer = () => null, extra = {}) {
  const ran = [], kv = new Map(Object.entries(extra.kv || {}));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => { ran.push({ sql, args }); return answer(sql, args) ?? null; },
    all: async () => { ran.push({ sql, args }); const r = answer(sql, args); return { results: Array.isArray(r) ? r : [] }; },
    run: async () => { ran.push({ sql, args }); return { meta: { changes: 1 } }; },
  });
  return { ran, env: {
    DB: { prepare: (s) => stmt(s), batch: async (l) => Promise.all(l.map((s) => s.run())) },
    KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => void kv.set(k, v), delete: async (k) => void kv.delete(k) },
    PADDLE_API_KEY: "pdl_live_test", CRON_SECRET: "s", ENVIRONMENT: "dev", PADDLE_WEBHOOK_SECRET: "whsec",
    ZOHO_ZEPTOMAIL_TOKEN: "t", ZOHO_ZEPTOMAIL_SENDER: "x@example.com",
    PADDLE_PRICE_AA_YEAR: "pri_y", PADDLE_PRICE_LIFETIME: "pri_life", ...(extra.env || {}) } };
}
let mails = [];
function net(paddle) {
  mails = [];
  globalThis.fetch = async (url, init = {}) => {
    url = String(url?.url || url);
    if (url.includes("paddle.com")) { const [s, b] = paddle(url, init); return new Response(JSON.stringify(b), { status: s }); }
    mails.push(String(init.body || "")); return new Response("{}", { status: 200 });
  };
}
const denied = (code) => () => [403, { error: { code } }];
const alerts = (ran) => ran.filter((r) => /INSERT INTO ops_alerts/.test(r.sql)).map((r) => r.args);

// ---- the pricing check ---------------------------------------------------
async function integrity(paddle, answer, extra) {
  net(paddle); const f = fakeEnv(answer, extra);
  const r = await I.onRequestPost({ env: f.env, request: new Request("https://x/api", { method: "POST", headers: { Authorization: "Bearer s" } }) });
  return { body: await r.json(), ran: f.ran };
}
{
  const r = await integrity(denied("invalid_token"));
  eq(r.body.findings.map((f) => f.check), ["paddle_key_rejected"], "a refused key is one finding");
  ok(r.body.findings[0].detail.includes("invalid_token"), "and carries Paddle's own code");
  ok(r.body.findings[0].detail.includes("redeploy"), "and says to redeploy");
  eq(alerts(r.ran).map((a) => a[0]), ["paddle_key_rejected"], "one alert, of the right kind");
  eq(mails.length, 1, "one email");
}
for (const [days, want] of [[10, 0], [3, 1], [0.5, 1], [-1, 0]]) {
  const r = await integrity(denied("forbidden"), undefined, { kv: { "lifeprice:at": String(Math.floor(Date.now() / 1000 + days * 86400)) } });
  eq(alerts(r.ran).filter((a) => a[0] === "price_change_due").length, want, `Lifetime price reminder with ${days} days left`);
  eq(mails.filter((m) => m.includes("$348")).length, want, `and it is emailed: ${days}`);
}
{
  const r = await integrity(denied("forbidden"));
  ok(r.body.findings[0].detail.includes("lacks a permission"), "forbidden reads as a permission problem");
}
{
  const r = await integrity((u) => u.includes("/prices/") ? [404, {}] : [200, { data: [] }]);
  ok(r.body.findings.length === 2 && r.body.findings.every((f) => f.check === "price_missing"), "a missing price still says so");
}
{
  const r = await integrity((u) => u.includes("/prices/") ? [200, { data: { id: "p", status: "active" } }] : [200, { data: [] }]);
  eq([r.body.ok, mails.length], [true, 0], "a healthy run is silent");
}

// ---- already bought? -----------------------------------------------------
const buyer = (status) => (u) => u.includes("/customers") ? [200, { data: [{ id: "ctm" }] }] : [200, { data: status ? [{ status }] : [] }];
const key = { PADDLE_API_KEY: "pdl_live_test" };
net(denied("invalid_token")); eq(await C.hasPurchased(key, "a@b.co"), null, "refused lookup is unknown");
net((u) => u.includes("/customers") ? [200, { data: [{ id: "c" }] }] : [500, {}]); eq(await C.hasPurchased(key, "a@b.co"), null, "half a lookup is unknown");
net(buyer("completed")); eq(await C.hasPurchased(key, "a@b.co"), true, "a buyer");
net(buyer(null)); eq(await C.hasPurchased(key, "a@b.co"), false, "a customer who never paid");
net(() => [200, { data: [] }]); eq(await C.hasPurchased(key, "a@b.co"), false, "unknown to Paddle");

async function sweep(paddle) {
  net(paddle);
  const f = fakeEnv((sql) => /signal = 'checkout_lead'/.test(sql) ? [{ email: "lead@b.co", anon_id: "a", user_id: null, last_at: 1 }] : null,
    { kv: { "flag:cart-recovery": "on" }, env: { ENVIRONMENT: "production" } });
  await C.sweepAbandonedCheckouts(f.env);
  return { mails: mails.length, markers: f.ran.filter((r) => /INSERT INTO intent_signals/.test(r.sql)).length };
}
eq(await sweep(denied("invalid_token")), { mails: 0, markers: 0 }, "Paddle down: nobody mailed, lead still due");
ok((await sweep(buyer(null))).mails > 0, "Paddle up: the cart email still goes");

// ---- the webhook ---------------------------------------------------------
async function hook(event, paddle, answer) {
  net(paddle); const f = fakeEnv(answer);
  const raw = JSON.stringify({ event_id: "evt_1", occurred_at: new Date().toISOString(), ...event });
  const ts = Math.floor(Date.now() / 1000), h1 = createHmac("sha256", "whsec").update(`${ts}:${raw}`).digest("hex");
  const waits = [];
  const res = await W.onRequestPost({ env: f.env, data: {}, waitUntil: (p) => waits.push(p),
    request: new Request("https://x/api", { method: "POST", body: raw, headers: { "Paddle-Signature": `ts=${ts};h1=${h1}` } }) });
  await Promise.all(waits);
  return { status: res.status, ran: f.ran };
}
const U = { id: "u1", email: "buyer@b.co", pro_until: 0, paddle_customer_id: "ctm_1" };
const lifetime = { event_type: "transaction.completed", data: { id: "txn_1", status: "completed", customer_id: "ctm_1", origin: "web",
  custom_data: { user_id: "u1" }, items: [{ price: { id: "pri_life" }, quantity: 1 }],
  details: { totals: { total: "27800", grand_total: "27800", currency_code: "USD" } } } };
const db = (sql) => /SELECT external_id FROM subscriptions/.test(sql) ? [{ external_id: "sub_old" }]
  : /FROM webhook_events/.test(sql) ? null : /FROM users/.test(sql) ? U : null;
{
  const r = await hook(lifetime, denied("invalid_token"), db);
  eq(r.status, 200, "lifetime webhook still succeeds");
  const a = alerts(r.ran).filter((x) => x[0] === "double_billing_risk");
  eq(a.length, 1, "a failed cancel raises one alert");
  ok(a[0]?.[3].includes("sub_old") && a[0]?.[2].includes("buyer@b.co"), "naming the customer and the subscription");
}
{
  const r = await hook(lifetime, () => [200, { data: {} }], db);
  eq(alerts(r.ran).filter((x) => x[0] === "double_billing_risk").length, 0, "a successful cancel is silent");
}
const adj = (action, status) => ({ event_type: "adjustment.updated", data: { id: "adj_1", action, status, transaction_id: "txn_1",
  customer_id: "ctm_1", totals: { total: "5000" }, currency_code: "USD" } });
const moved = (r) => r.ran.filter((x) => /UPDATE payments/.test(x.sql)).length;
const seenApproved = (sql, a) => /FROM webhook_events/.test(sql) && /adjustment/.test(sql) ? { ok: 1 } : db(sql, a);
{
  let r = await hook(adj("refund", "pending_approval"), () => [200, {}], db);
  eq([moved(r), mails.length], [0, 1], "a pending refund is announced, not booked");
  ok(mails[0].includes("buyer@b.co"), "and the email names the customer");
  r = await hook(adj("refund", "approved"), () => [200, {}], db);
  eq([moved(r), mails.length], [1, 1], "an approved refund is booked");
  r = await hook(adj("refund", "approved"), () => [200, {}], seenApproved);
  eq([moved(r), mails.length], [0, 0], "the same refund again is neither booked nor mailed");
  r = await hook(adj("chargeback_warning", "approved"), () => [200, {}], db);
  eq(moved(r), 0, "a chargeback warning takes no money");
  ok(mails[0].includes("CHARGEBACK WARNING"), "and is not called a refund");
}
{
  await hook({ event_type: "transaction.payment_failed", data: { id: "txn_2", customer_id: "ctm_1", details: { totals: { total: "900", currency_code: "USD" } } } }, () => [200, {}], db);
  ok(mails.some((m) => m.includes("Payment FAILED") && m.includes("buyer@b.co")), "a failed payment names the customer");
}
eq(P.adjustmentLabel("refund", "pending_approval"), "Refund, pending approval", "readable label");

// ---- daily: missed charges, write access, our own mail --------------------
const healthy = (txns) => (u, init) => init.method ? [400, { error: { code: "bad_request" } }]
  : u.includes("/prices/") ? [200, { data: { id: "p", status: "active" } }]
  : u.includes("/transactions") ? [200, { data: txns }] : [200, { data: [] }];
const T1 = { id: "txn_x", details: { totals: { grand_total: "5000", currency_code: "USD" } } };
{
  let r = await integrity(healthy([T1]), () => null);
  eq(r.body.unrecorded_charges, ["txn_x (50.00 USD)"], "a charge missing from the ledger is found");
  eq(alerts(r.ran).map((a) => a[0]), ["paid_not_recorded"], "and alerted");
  r = await integrity(healthy([T1, { id: "txn_0", details: { totals: { grand_total: "0" } } }]), (q) => /FROM payments/.test(q) ? { ok: 1 } : null);
  eq([r.body.ok, mails.length], [true, 0], "recorded and zero-value charges are silent");
  const base = healthy([]);
  r = await integrity((u, i) => i.method && u.endsWith("/discounts") ? [403, { error: { code: "forbidden" } }] : base(u, i));
  ok(r.body.findings[0]?.detail.includes("permission to create discounts"), "a read-only key is caught by name");
  r = await integrity(healthy([]), (q) => /email\.send\.failed/.test(q) ? { n: 7, last: "credits" } : null);
  ok(r.body.mail_failing?.includes("7 emails"), "refused mail is reported in the response");
}

// ---- auto-renew off, payouts ---------------------------------------------
const off = { event_type: "subscription.updated", data: { id: "sub_1", status: "active", customer_id: "ctm_1", items: [{ price: { id: "pri_y" }, quantity: 1 }],
  custom_data: { user_id: "u1" }, scheduled_change: { action: "cancel", effective_at: "2027-09-23T00:00:00Z" } } };
{
  await hook(off, () => [200, {}], db);
  ok(mails.length === 1 && mails[0].includes("Auto-renew turned OFF: buyer@b.co, access ends 2027-09-23"), "switching renewal off is one email");
  await hook({ ...off, data: { ...off.data, scheduled_change: null } }, () => [200, {}], db);
  eq(mails.length, 0, "an ordinary update is silent");
  await hook({ event_type: "payout.paid", data: { id: "pay_1", status: "paid", amount: "123456", currency_code: "USD" } }, () => [200, {}], db);
  ok(mails.length === 1 && mails[0].includes("1234.56 USD"), "a payout states the amount");
}

// ---- the Lifetime credit ---------------------------------------------------
const DAY = 86400, now = Math.floor(Date.now() / 1000);
const row = (o) => ({ gross: 14384, refunded: 0, currency: "CAD", period_start: now - 100 * DAY, period_end: now + 265 * DAY, ...o });
eq(P.unusedCredit([row({})], now).credit, 10443, "the unused share of what was paid");
eq(P.unusedCredit([row({ refunded: 14384 })], now).credit, 0, "refunded money is not credited again");
eq(P.unusedCredit([row({ period_end: now - 1 })], now), null, "an ended period covers nothing");
eq(P.unusedCredit([row({}), row({ gross: 1000, period_start: now, period_end: now + 10 * DAY })], now).credit, 11443, "a mid-term upgrade charge counts too");
async function credit(paddle, rows) {
  let sent = null;
  net((u, i) => { if (u.endsWith("/discounts")) sent = JSON.parse(i.body); return paddle(u, i); });
  const f = fakeEnv((q) => /FROM payments/.test(q) ? rows : /FROM subscriptions/.test(q) ? { external_id: "sub_1", plan: "allaccess_year", status: "active" } : null);
  const r = await L.onRequestPost({ env: f.env, data: { user: U }, request: new Request("https://x/api", { method: "POST" }) });
  return { status: r.status, body: await r.json(), sent, kinds: alerts(f.ran).map((a) => a[0]) };
}
const sub = (u) => u.endsWith("/discounts") ? [201, { data: {} }] : [200, { data: { id: "sub_1", status: "active", items: [], currency_code: "CAD" } }];
{
  let r = await credit(sub, [row({})]);
  eq([r.status, r.sent?.currency_code, r.sent?.amount, r.sent?.restrict_to, r.sent?.usage_limit], [200, "CAD", "10443", ["pri_life"], 1], "the code is minted in the buyer's currency, Lifetime only, once");
  eq(r.body.credit, 10443, "and the page is told the same figure");
  r = await credit(denied("invalid_token"), [row({})]);
  eq([r.status, r.kinds], [502, ["lifetime_credit_failed"]], "a refused key is an error and an alert, not a zero credit");
  r = await credit(sub, []);
  eq([r.status, r.kinds], [502, ["lifetime_credit_failed"]], "an unknown payment is never full price");
}

console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
