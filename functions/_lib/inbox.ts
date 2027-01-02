// Every daily email a reader has been sent, and what each one opens today.
// Behind the dashboard's Daily emails tab (GET /api/me/emails and the `emails`
// block of /api/me/dash).
//
// NO WINDOW LENGTH IS WRITTEN HERE, AND NONE MAY BE. Two series send daily
// emails, `seq:<n>` and `dseq:<n>`, and each registry carries its own
// window_hours. The page gate in _middleware.ts reads the same two numbers, so
// changing one in _data/ moves the gate and this tab together. The browser is
// given closes_at per email and never does window maths of its own.
//
// access() restates the gate's rules, because the gate decides one page at a
// time and this needs the whole list in one read. If a rule changes in
// serveWindowedLesson or resolveDailyAccess, change it here too.

import mini from "../_data/mini-courses.json";
import manifest from "../_data/exercise-manifest.json";
import proLessons from "../_data/pro-lessons.json";
import type { User } from "./db";
import { ALWAYS_OPEN_SEND, DAILY_WINDOW_SEC, checksNeeded } from "./dailyflagship";
import { LAST_SEND, SENDS, nextSendFrom } from "./dailycadence";
import { dailyUrl, getDailyCopy } from "./dailyemails";
import { resolveScope, scopeCovers } from "./entitlement";
import { SEQ_ITEMS, getSeqCopy, getSeqPlan, seqSendable, seqUrl } from "./nurture";
import { hmacSha256Hex } from "./paddle";

type InboxEnv = { DB: D1Database; KV: KVNamespace; EMAIL_UNSUB_SECRET?: string };

const MINI = mini as unknown as {
  window_hours: number;
  courses: Record<string, { title: string; parts: Array<{ part: number; slug?: string | null }> }>;
};
const SEQ_WINDOW_SEC = MINI.window_hours * 3600;
const HUBS = (manifest as unknown as { hubs: Record<string, Record<string, string>> }).hubs;
const PRO = proLessons as unknown as Record<string, string>;

const PLACE: Record<string, { part: number; parts: number }> = {};
for (const c of Object.values(MINI.courses)) {
  for (const p of c.parts) if (p.slug) PLACE[p.slug] = { part: p.part, parts: c.parts.length };
}

export interface InboxItem {
  key: string;
  subject: string;
  /** Unix seconds; 0 for a lesson a paying reader can open before its email. */
  sent_at: number;
  /** Path to the lesson. Carries the reader's own link token while a window is
   *  what opens it, exactly as the email did. */
  url: string;
  open: boolean;
  /** When it shuts, or shut. 0 when there is no clock on it. */
  closes_at: number;
  finished: boolean;
  /** A free page rather than a lesson. */
  page: boolean;
  course: string | null;
  course_title: string | null;
  part: number | null;
  parts: number | null;
  minutes: number | null;
}

interface Facts { scope: string; passed: Map<string, number>; now: number }

function access(key: string, sentAt: number, f: Facts): { open: boolean; closes_at: number; finished: boolean } | null {
  const flagship = key.startsWith("dseq:");
  const n = Number(key.slice(key.indexOf(":") + 1));
  const it = flagship ? SENDS[n - 1] : SEQ_ITEMS[n];
  if (!it) return null;
  if (it.kind === "public") return { open: true, closes_at: 0, finished: false };
  const slug = it.slug || "";
  if (!slug) return null;
  const need = flagship ? checksNeeded(slug) : Object.keys(HUBS[slug] || {}).length;
  const finished = need > 0 && (f.passed.get(slug) ?? 0) >= need;
  const closes = sentAt + (flagship ? DAILY_WINDOW_SEC : SEQ_WINDOW_SEC);
  const free = flagship
    ? !PRO[slug] || scopeCovers(f.scope, PRO[slug])
      || (sentAt > 0 && (!!SENDS[n - 1].always_open || n === ALWAYS_OPEN_SEND || finished))
    : f.scope !== "0";
  if (free) return { open: true, closes_at: 0, finished };
  return { open: sentAt > 0 && closes > f.now, closes_at: sentAt ? closes : 0, finished };
}

function item(key: string, sentAt: number, f: Facts, uid: string, sig: string): InboxItem | null {
  const a = access(key, sentAt, f);
  if (!a) return null;
  const n = Number(key.slice(key.indexOf(":") + 1));
  const signed = a.open && a.closes_at ? sig : undefined;
  const path = (u: string | null) => (u || "").replace("https://r-statistics.co", "");
  if (key.startsWith("dseq:")) {
    const s = SENDS[n - 1] as (typeof SENDS)[number] & { subject: string };
    return {
      key, subject: s.subject, sent_at: sentAt, url: path(dailyUrl(n, uid, signed)), ...a, page: s.kind === "public",
      course: s.course ?? null, course_title: s.course_title ?? null,
      part: s.course_pos ?? null, parts: s.course_total ?? null, minutes: s.target_minutes ?? null,
    };
  }
  const s = SEQ_ITEMS[n], at = PLACE[s.slug || ""];
  return {
    key, subject: s.subject, sent_at: sentAt, url: path(seqUrl(n, uid, signed)), ...a, page: s.kind === "public",
    course: s.course ?? null, course_title: (s.course && MINI.courses[s.course]?.title) || null,
    part: at?.part ?? null, parts: at?.parts ?? null, minutes: null,
  };
}

async function facts(env: InboxEnv, user: User): Promise<Facts & { sent: Map<string, number> }> {
  const [rows, passes, scope] = await Promise.all([
    env.DB.prepare(
      "SELECT email_key, sent_at FROM sent_emails WHERE user_id = ?1 AND (email_key LIKE 'seq:%' OR email_key LIKE 'dseq:%')",
    ).bind(user.id).all<{ email_key: string; sent_at: number }>(),
    env.DB.prepare(
      "SELECT hub_slug, COUNT(DISTINCT exercise_id) AS n FROM exercise_attempts WHERE user_id = ?1 AND passed = 1 GROUP BY hub_slug",
    ).bind(user.id).all<{ hub_slug: string; n: number }>(),
    resolveScope(env, user),
  ]);
  return {
    sent: new Map((rows.results ?? []).map((r) => [r.email_key, r.sent_at])),
    passed: new Map((passes.results ?? []).map((r) => [r.hub_slug, Number(r.n)])),
    scope, now: Math.floor(Date.now() / 1000),
  };
}

export async function buildInbox(env: InboxEnv, user: User) {
  const f = await facts(env, user);
  const sig = env.EMAIL_UNSUB_SECRET ? await hmacSha256Hex(env.EMAIL_UNSUB_SECRET, user.id) : "";
  const make = (key: string, at: number) => item(key, at, f, user.id, sig);
  const items = [...f.sent].map(([k, at]) => make(k, at)).filter((x): x is InboxItem => !!x)
    .sort((a, b) => b.sent_at - a.sent_at);

  /* The series they are on: the one that wrote last, or for someone who has
     had nothing yet, the one the brain would start them on. */
  const flagship = items.length
    ? items[0].key.startsWith("dseq:")
    : (await env.KV.get("flag:daily-funnel").catch(() => null)) === "on";

  /* What is still to come, in sending order. */
  let rest: string[];
  if (flagship) {
    rest = SENDS.slice(nextSendFrom(f.sent.keys()) - 1, LAST_SEND).map((s) => `dseq:${s.send}`);
  } else {
    const level = (user as { level_r?: string | null }).level_r;
    rest = (await getSeqPlan(env.KV)).filter((p) => p.enabled && !f.sent.has(`seq:${p.seq}`))
      .filter((p) => p.seq !== 0 || (!items.length && level === "new")).map((p) => `seq:${p.seq}`);
    const gap = rest.findIndex((k) => !seqSendable(Number(k.slice(4))));
    if (gap >= 0) rest = rest.slice(0, gap);      // the sender waits at the first lesson that is not written yet
  }
  const ahead = rest.map((k) => make(k, 0)).filter((x): x is InboxItem => !!x);
  const u = user as { email_nurture?: number; nurture_paused_until?: number | null };
  return {
    on: u.email_nurture === 1,
    paused_until: (u.nurture_paused_until ?? 0) > f.now ? u.nurture_paused_until! : 0,
    window_hours: (flagship ? DAILY_WINDOW_SEC : SEQ_WINDOW_SEC) / 3600,
    finished_stay: flagship,
    items,
    next: ahead[0]?.subject ?? null,
    /* Lessons a paying reader can open before the email arrives. */
    ahead: f.scope === "0" ? [] : ahead.filter((x) => x.open && !x.page),
  };
}

/* The emails say how long a lesson stays open and how long it takes. Both were
   true on the day; beside a live clock they are a second, older answer. */
const STALE = /\bopen (for|forever|to read anytime)\b|\bstays? open\b|\bunlocked\b|\b\d+-hour clock\b|^About \d+ minutes/i;

/** One email as it was written, minus its button and its clock. Only an email
 *  this reader was sent, or one whose lesson they can open anyway. */
export async function readEmail(env: InboxEnv, user: User, key: string) {
  const m = /^(d?seq):(\d{1,3})$/.exec(key);
  if (!m) return null;
  const f = await facts(env, user), at = f.sent.get(key) ?? 0, a = access(key, at, f);
  if (!a || (!at && (f.scope === "0" || !a.open))) return null;
  const n = Number(m[2]), copy = m[1] === "dseq" ? await getDailyCopy(env.KV, n) : await getSeqCopy(env.KV, n);
  if (!copy) return null;
  const first = (user.display_name || "").trim().split(/\s+/)[0] || "there";
  const text = copy.body.split(/\n{2,}/)
    .filter((p) => !p.includes("{url}"))
    .map((p) => p.replace(/\{minutes_line\}/g, "").split(/(?<=[.?!])\s+/).filter((s) => !STALE.test(s)).join(" ").trim())
    .filter(Boolean)
    .map((p) => p.replace(/\{first_name\}/g, () => first));
  return { key, text };
}
