// Every daily lesson a reader has been emailed, whether it is open today, and
// the mini courses those lessons make up. This is the `emails` block of
// /api/me/dash, drawn by the dashboard's Daily lessons tab.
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
import { dailyUrl } from "./dailyemails";
import { resolveScope, scopeCovers } from "./entitlement";
import { SEQ_ITEMS, getSeqPlan, seqSendable, seqUrl } from "./nurture";
import { hmacSha256Hex } from "./paddle";

type InboxEnv = { DB: D1Database; KV: KVNamespace; EMAIL_UNSUB_SECRET?: string };

const MINI = mini as unknown as {
  window_hours: number;
  courses: Record<string, { title: string; parts: Array<{ seq: number; subject: string; slug?: string | null }> }>;
};
const SEQ_WINDOW_SEC = MINI.window_hours * 3600;
const HUBS = (manifest as unknown as { hubs: Record<string, Record<string, string>> }).hubs;
const PRO = proLessons as unknown as Record<string, string>;

/** A mini course and its parts in order, named, including the ones that have
 *  not been emailed yet. A part nobody has written yet is not promised here. */
export interface InboxCourse { id: string; title: string; parts: Array<{ key: string; subject: string }> }

const SEQ_COURSES: InboxCourse[] = Object.entries(MINI.courses).map(([id, c]) => ({
  id, title: c.title,
  parts: c.parts.filter((p) => p.slug && seqSendable(p.seq)).map((p) => ({ key: `seq:${p.seq}`, subject: p.subject })),
})).filter((c) => c.parts.length);

const DAILY_COURSES: InboxCourse[] = [];
for (const s of SENDS as Array<(typeof SENDS)[number] & { subject: string }>) {
  if (s.kind === "public" || !s.course) continue;
  let c = DAILY_COURSES.find((x) => x.id === s.course);
  if (!c) DAILY_COURSES.push((c = { id: s.course, title: s.course_title || "", parts: [] }));
  c.parts.push({ key: `dseq:${s.send}`, subject: s.subject });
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
  /** The id of its mini course, one of `courses`. */
  course: string | null;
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
      course: s.course ?? null, minutes: s.target_minutes ?? null,
    };
  }
  const s = SEQ_ITEMS[n];
  return {
    key, subject: s.subject, sent_at: sentAt, url: path(seqUrl(n, uid, signed)), ...a, page: s.kind === "public",
    course: s.course ?? null, minutes: null,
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
    /* The series they are on, and any course an earlier series sent them. */
    courses: [...DAILY_COURSES, ...SEQ_COURSES].filter((c) => (flagship ? DAILY_COURSES : SEQ_COURSES).includes(c)
      || c.parts.some((p) => f.sent.has(p.key))),
    next: ahead[0]?.subject ?? null,
    /* Lessons a paying reader can open before the email arrives. */
    ahead: f.scope === "0" ? [] : ahead.filter((x) => x.open && !x.page),
  };
}
