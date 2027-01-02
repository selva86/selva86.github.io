// The campaign numbers on the email dashboard: people counted once, list and
// detail agree, filters and search work, strangers are refused.
// Run: node Scripts/functions-truth/campaigns.test.mjs
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const esbuild = await import("esbuild");
const outfile = path.join(mkdtempSync(path.join(tmpdir(), "camp-")), "c.mjs");
await esbuild.build({ entryPoints: [path.join(ROOT, "functions/api/admin/campaigns.ts")], bundle: true,
  format: "esm", platform: "neutral", mainFields: ["module", "main"], outfile, logLevel: "error" });
const A = await import(pathToFileURL(outfile).href);

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(path.join(ROOT, "schema.sql"), "utf8"));
const user = db.prepare("INSERT INTO users (id, email, display_name, created_at) VALUES (?, ?, ?, 1)");
const ev = db.prepare("INSERT INTO email_events (user_id, email_key, event, at) VALUES (?, ?, ?, ?)");
const pay = db.prepare("INSERT INTO payments (id, user_id, plan, kind, billed_at, created_at) VALUES (?, ?, ?, ?, ?, 1)");
for (const id of ["ana", "bo", "cy", "di", "tester"]) user.run(id, id + "@x.co", id.toUpperCase());
const F = "lifeprice-free", L = "lifeprice-free-last", T = 1e9, D = 86400;
for (const u of ["ana", "bo", "cy", "di"]) ev.run(u, F, "sent", T);
ev.run("ana", L, "sent", T + 9 * D);
for (const at of [1, 2, 3]) ev.run("ana", F, "open", T + at * D);          // opened three times, one person
ev.run("ana", F, "click", T + D); ev.run("ana", L, "click", T + 9 * D);
ev.run("bo", F, "click", T + D);                                           // clicked with images off
ev.run("cy", F, "unsubscribe", T + D);
ev.run("tester", F, "open", T);                                            // never sent: not counted
ev.run("di", "seq:1", "open", T); ev.run("di", "wall:Some-Lesson", "sent", T); ev.run("di", "wall:Other", "sent", T);
pay.run("t1", "ana", "lifetime", "one_time", T + 10 * D);
pay.run("t2", "bo", "allaccess_month", "renewal", T + D);                  // a renewal is not a sale
pay.run("t3", "cy", "single_year", "first", T + 31 * D);                   // too late to count
pay.run("t4", "di", "single_year", "first", T - D);                        // bought before the email

const stmt = (q, a = {}) => ({ bind: (...b) => stmt(q, Object.fromEntries(b.map((v, i) => [`?${i + 1}`, v]))),
  first: async () => db.prepare(q).get(a) ?? null, all: async () => ({ results: db.prepare(q).all(a) }) });
const env = { DB: { prepare: (q) => stmt(q) }, KV: { get: async (k) => k === "flag:lifetime-price" ? "on" : null } };
const get = async (qs = "", email = "selva86@gmail.com") => {
  const r = await A.onRequestGet({ env, data: { user: email && { email } }, request: new Request("https://x/api/admin/campaigns" + qs) });
  return { s: r.status, b: await r.json() };
};
let n = 0; const eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
const nums = (t) => [t.people, t.sends, t.opened, t.clicked, t.unsubscribed, t.bought];

eq((await get("", null)).s, 401, "signed out"); eq((await get("", "other@x.co")).s, 403, "not the admin");
const list = (await get()).b.campaigns, life = list.find((c) => c.id === "lifeprice");
eq(nums(life), [4, 5, 2, 2, 1, 1], "each person counts once; a click counts as an open");
eq([life.on, list.find((c) => c.id === "wall").on], [true, false], "on and off");
eq([list.find((c) => c.id === "wall").people, list.find((c) => c.id === "invite").people], [1, 0], "two lessons, one person; nothing sent is zero");
const one = (await get("?c=lifeprice")).b;
eq(one.emails.map((e) => [e.g, e.people, e.opened, e.clicked]), [[F, 4, 2, 2], [L, 1, 1, 1]], "each email on its own");
eq((await get("?c=wall")).b.emails.map((e) => e.g), ["wall"], "lessons fold into one line");
for (const [f, want] of Object.entries({ all: 4, opened: life.opened, clicked: life.clicked, unopened: 2, bought: life.bought, unsubscribed: life.unsubscribed, nonsense: 4 }))
  eq([(await get("?c=lifeprice&filter=" + f)).b.total, (await get("?c=lifeprice&filter=" + f)).b.people.length], [want, want], "list and detail agree: " + f);
const ana = (await get("?c=lifeprice&q=ANA")).b;
eq([ana.total, ana.people[0].email, ana.people[0].bought, ana.people[0].clicks, ana.people[0].sends], [1, "ana@x.co", "lifetime", 2, 2], "search, and one person's row");
eq((await get("?c=lifeprice&q=" + encodeURIComponent("' OR 1=1 --"))).b.total, 0, "search text is not SQL");
eq((await get("?c=nope")).s, 404, "unknown campaign");
console.log(`${n}/${n} checks passed`);
