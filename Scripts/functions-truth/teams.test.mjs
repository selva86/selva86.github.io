// A Teams purchase, end to end, on a real SQLite database.
//
//   signed Paddle webhook -> org + owner seat -> owner is Pro -> invites up to
//   the paid seats and no further -> accept -> member is Pro -> cancel -> nobody is.
//
// The database is built from schema.sql, or from a dump of the live schema:
//   node Scripts/functions-truth/teams.test.mjs [prod_schema.json [migration.sql]]
// (npx wrangler d1 execute r-stats-prod --remote --json
//    --command "SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL")
// The live database once lacked the Teams columns while schema.sql had them, so
// only the second form proves production can take a Teams order.
import { mkdtempSync, readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const esbuild = await import("esbuild");
const out = mkdtempSync(path.join(tmpdir(), "teams-"));
async function load(rel) {
  const outfile = path.join(out, rel.replace(/\W/g, "_") + ".mjs");
  await esbuild.build({ entryPoints: [path.join(ROOT, "functions", rel)], bundle: true,
    format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile, logLevel: "error" });
  return import(pathToFileURL(outfile).href);
}
const [W, INV, ACC, ME, ENT] = await Promise.all(["api/webhooks/paddle.ts", "api/teams/[id]/invites.ts",
  "api/teams/invites/accept.ts", "api/teams/me.ts", "_lib/entitlement.ts"].map(load));

const sql = new DatabaseSync(":memory:");
const [dump, migration] = process.argv.slice(2);
if (dump) {
  const t = readFileSync(dump, "utf8");
  const rows = JSON.parse(t.slice(t.indexOf("[")))[0].results.filter((r) => !/^(sqlite_|_cf)/.test(r.name));
  for (const type of ["table", "index"]) for (const r of rows) if (r.type === type) sql.exec(r.sql);
  if (migration) sql.exec(readFileSync(migration, "utf8"));
} else sql.exec(readFileSync(path.join(ROOT, "schema.sql"), "utf8"));

const stmt = (q, a = []) => {
  const st = () => { const p = sql.prepare(q); p.setAllowUnknownNamedParameters?.(true); return p; };
  const arg = /\?\d/.test(q) ? [Object.fromEntries(a.map((v, i) => [`?${i + 1}`, v]))] : a;
  return { bind: (...b) => stmt(q, b.map((v) => v === undefined ? null : v)),
    first: async () => st().get(...arg) ?? null, all: async () => ({ results: st().all(...arg) }),
    run: async () => ({ meta: { changes: Number(st().run(...arg).changes) } }) };
};
const kv = new Map();
const env = { DB: { prepare: (q) => stmt(q), batch: async (l) => { const r = []; for (const s of l) r.push(await s.run()); return r; } },
  KV: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => void kv.set(k, v), delete: async (k) => void kv.delete(k) },
  PADDLE_WEBHOOK_SECRET: "whsec", PADDLE_TEAMS_PRICE_ID: "pri_team", ENVIRONMENT: "dev", SITE_ORIGIN: "https://x",
  ZOHO_ZEPTOMAIL_TOKEN: "t", ZOHO_ZEPTOMAIL_SENDER: "x@example.com" };
const mails = [];
globalThis.fetch = async (u, i = {}) => { mails.push(String(i.body || "")); return new Response("{}", { status: 200 }); };
console.error = console.warn = () => {};

let n = 0, fails = 0;
const eq = (a, b, l) => { n++; try { assert.deepEqual(a, b); } catch { fails++; console.log(`  FAIL ${l}\n       got  ${JSON.stringify(a)}\n       want ${JSON.stringify(b)}`); } };

const now = Math.floor(Date.now() / 1000), iso = (s) => new Date(s * 1000).toISOString();
const person = (id) => { sql.prepare("INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)").run(id, `${id}@x.com`, now); return { id, email: `${id}@x.com`, pro_until: null }; };
const owner = person("owner"), staff = ["a", "b", "c", "d", "e"].map(person);
let seq = 0;
async function paddle(event_type, status = "active") {
  const body = JSON.stringify({ event_id: `evt_${++seq}`, event_type, occurred_at: iso(now + seq), data: { id: "sub_1", status, customer_id: "ctm_1",
    custom_data: { user_id: "owner", plan: "teams" }, current_billing_period: { starts_at: iso(now), ends_at: iso(now + 365 * 86400) },
    items: [{ quantity: 5, price: { id: "pri_team" } }] } });
  const sig = createHmac("sha256", "whsec").update(`${now}:${body}`).digest("hex");
  const waits = [];
  const r = await W.onRequestPost({ env, data: {}, params: {}, waitUntil: (p) => waits.push(p),
    request: new Request("https://x/api", { method: "POST", body, headers: { "Paddle-Signature": `ts=${now};h1=${sig}` } }) });
  await Promise.allSettled(waits); return r.status;
}
const call = async (h, user, body, id) => { const r = await h({ env, data: { user }, params: { id }, waitUntil() {},
  request: new Request("https://x/api", body ? { method: "POST", body: JSON.stringify(body) } : {}) }); return { s: r.status, b: await r.json() }; };
const pro = async (u) => (await ENT.resolvePro(env.DB, u)).pro;

try {
  eq(await pro(owner), false, "not Pro before buying");
  eq(await paddle("subscription.created"), 200, "the webhook accepts a Teams purchase");
  eq(await paddle("subscription.activated"), 200, "and the follow-up event");
  const orgs = sql.prepare("SELECT * FROM orgs").all();
  eq([orgs.length, orgs[0]?.seats_purchased, orgs[0]?.status], [1, 5, "active"], "one team, five seats, active");
  eq(await pro(owner), true, "the buyer is Pro");
  const id = orgs[0]?.id;
  const inv = await call(INV.onRequestPost, owner, { emails: staff.map((s) => s.email) }, id);
  eq(inv.b.results?.map((r) => r.status), ["invited", "invited", "invited", "invited", "no_seats"], "four invites fit beside the owner, the fifth does not");
  eq(inv.b.seats, { total: 5, assigned: 5, available: 0 }, "seat count");
  const token = sql.prepare("SELECT token FROM org_invites WHERE email = 'a@x.com'").get()?.token;
  eq((await call(ACC.onRequestPost, staff[1], { token })).s, 403, "someone else's invite is refused");
  eq((await call(ACC.onRequestPost, staff[0], { token })).s, 200, "the invited person can accept");
  eq([await pro(staff[0]), await pro(staff[1])], [true, false], "accepting gives Pro, being invited does not");
  const me = await call(ME.onRequestGet, owner);
  eq([me.b.teams?.length, me.b.teams?.[0]?.members?.length, me.b.teams?.[0]?.invites?.length], [1, 2, 3], "the team page lists members and invites");
  eq(await paddle("subscription.canceled", "canceled"), 200, "cancel is accepted");
  eq([await pro(owner), await pro(staff[0])], [false, false], "and ends access for everyone");
} catch (e) { fails++; console.log("  THREW " + e.message); }
console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
