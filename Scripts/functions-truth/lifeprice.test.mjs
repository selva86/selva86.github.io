// Who gets the Lifetime price emails, when, and that the copy renders complete.
// Run: node Scripts/functions-truth/lifeprice.test.mjs
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const esbuild = await import("esbuild");
const out = mkdtempSync(path.join(tmpdir(), "lifeprice-"));
async function load(rel) {
  const outfile = path.join(out, rel.replace(/\W/g, "_") + ".mjs");
  await esbuild.build({ entryPoints: [path.join(ROOT, "functions", rel)], bundle: true,
    format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile, logLevel: "error" });
  return import(pathToFileURL(outfile).href);
}
const [P, T] = await Promise.all([load("_lib/lifeprice.ts"), load("_lib/email-templates.ts"), load("_lib/brain.ts")]);
let n = 0; const eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };

const at = Date.UTC(2027, 0, 19, 12) / 1000, t = (d, h) => Date.UTC(2027, 0, d, h) / 1000;
for (const [d, h, want] of [[4, 14, null], [5, 9, null], [5, 13, "notice"], [15, 14, "notice"], [17, 14, null],
  [18, 9, null], [18, 13, "last"], [18, 23, "last"], [19, 12, null], [19, 14, null], [25, 14, null]])
  eq(P.lifepricePhase(at, t(d, h)), want, `Jan ${d} ${h}:00`);
eq(P.lifepricePhase(0, t(5, 13)), null, "no date, no mail");

const db = new DatabaseSync(":memory:");
db.exec(`CREATE TABLE users(id,email,display_name,created_at,pro_until,signup_gate,signup_slug,email_status,email_progress,email_offers,deleted_at,country,nurture_paused_until);
CREATE TABLE subscriptions(user_id,plan,status); CREATE TABLE org_members(org_id,user_id,role,joined_at,status DEFAULT 'active');
CREATE TABLE audit_log(user_id,action,meta_json); CREATE TABLE email_events(user_id,event); CREATE TABLE sent_emails(user_id,email_key);`);
const far = t(19, 0) + 2e7;
const add = (id, pro, offers = 1, plan, status = "active", del = null) => {
  db.prepare("INSERT INTO users VALUES(?,?,?,1,?,null,null,'ok',1,?,?,null,null)").run(id, id + "@x.co", "Ana B", pro, offers, del);
  if (plan) db.prepare("INSERT INTO subscriptions VALUES(?,?,?)").run(id, plan, status);
};
add("free", null); add("lapsed", 5, 1, "allaccess_year", "canceled"); add("noconsent", null, 0); add("gone", null, 1, null, "", 9);
add("annual", far, 1, "allaccess_year"); add("single", far, 1, "single_year"); add("annualno", far, 0, "allaccess_year");
add("monthly", far, 1, "allaccess_month"); add("pastdue", 5, 1, "allaccess_month", "past_due");
add("life", -1, 1, "lifetime"); add("switched", -1, 1, "allaccess_year", "canceled");
add("seat", null); db.exec("INSERT INTO org_members VALUES('o','seat','member',1,'active')");
const kv = { "flag:lifetime-price": "on", "lifeprice:at": String(at) };
const env = { KV: { get: async (k) => kv[k] ?? null }, DB: { prepare: (sql) => ({ bind: (...a) => ({ all: async () => ({
  results: db.prepare(sql).all(Object.fromEntries(a.map((v, i) => [`?${i + 1}`, v]))) }),
  first: async () => db.prepare(sql).get(Object.fromEntries(a.map((v, i) => [`?${i + 1}`, v]))) }) }) } };
const who = async (now) => (await P.lifepriceSends(env, now)).map((s) => s.key + ":" + s.u.id).sort();

eq(await who(t(5, 13)), ["lifeprice-free:free", "lifeprice-free:lapsed", "lifeprice-member:annual", "lifeprice-member:single"], "notice audience");
eq(await who(t(18, 13)), [], "no reminder without a notice");
// Never asked is not the same as said no.
for (const id of ["refused", "left", "prefs", "paused", "german", "indian"]) add(id, null, 0);
db.exec(`INSERT INTO audit_log VALUES('refused','email_optin','{"optin":false}'),('noconsent','email_optin','{"optin":true}');
INSERT INTO email_events VALUES('left','unsubscribe'),('prefs','prefs_change');
UPDATE users SET nurture_paused_until=9e9 WHERE id='paused'; UPDATE users SET country='DE' WHERE id='german'; UPDATE users SET country='IN' WHERE id='indian';`);
const yes = ["lifeprice-free:free", "lifeprice-free:lapsed", "lifeprice-member:annual", "lifeprice-member:single"];
eq(await who(t(5, 13)), yes, "the wider group needs its own switch");
kv["flag:lifeprice-all"] = "on";
eq(await who(t(5, 13)), [...yes, "lifeprice-free:indian", "lifeprice-free:noconsent", "lifeprice-member:annualno"].sort(), "never asked, and nobody who said no");
eq({ ...(await P.lifepriceAudience(env.DB, t(5, 13))) }, { said_yes: 4, never_asked: 3 }, "dashboard count matches the send");
delete kv["flag:lifeprice-all"];
for (const [u, k] of [["free", "lifeprice-free"], ["lapsed", "lifeprice-free"], ["annual", "lifeprice-member"], ["single", "lifeprice-member"]])
  db.prepare("INSERT INTO sent_emails VALUES(?,?)").run(u, k);
eq(await who(t(6, 13)), [], "never twice");
db.exec("UPDATE users SET pro_until=-1 WHERE id='annual'; UPDATE users SET pro_until=-1 WHERE id='free'");
eq(await who(t(18, 14)), ["lifeprice-free-last:lapsed", "lifeprice-member-last:single"], "buyers get no reminder");
kv["flag:lifetime-price"] = "off"; eq(await who(t(5, 13)), [], "flag off"); 

for (const k of ["lifeprice-free", "lifeprice-member", "lifeprice-free-last", "lifeprice-member-last"]) {
  const r = T.renderEmail(k, { first_name: "Ana B", change_date: "January 19", last_day: "January 18" });
  const all = r.subject + r.preheader + r.text + r.html;
  eq(/\{[a-z_]+\}/.test(all), false, k + " has no empty token"); eq(all.includes("\u2014"), false, k + " em-dash");
  eq(all.includes("January 19"), true, k + " date"); eq(all.includes("#lifetime"), true, k + " link");
  eq(/[$\u20ac\u20b9]\s?\d/.test(all), false, k + " quotes no price: regions differ"); eq(r.category, "offers", k);
  if (process.argv.includes("--print")) console.log(`\n=== ${k}\nSubject: ${r.subject}\nPreview: ${r.preheader}\n\n${r.text}`);
}
console.log(`${n}/${n} checks passed`);
