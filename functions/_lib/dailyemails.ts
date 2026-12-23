// Rendering for the flagship daily series. The shape deliberately mirrors
// _lib/nurture.ts, which does the same job for the legacy mini-course walk, so
// the two can run side by side without a reader ever seeing the difference.
//
// Copy lives in _data/daily-emails.json keyed by SEND number; which lesson a
// send points at, and what window it carries, lives in _data/daily-flagship.json.
// Splitting words from schedule is what lets the owner rewrite an email from
// the dashboard without touching the calendar, and re-point a send without
// touching the words.

import dailyEmailsJson from "../_data/daily-emails.json";
import tracksJson from "../_data/tracks.json";
import proLessonsJson from "../_data/pro-lessons.json";
import { SENDS, minutesLineFor } from "./dailycadence";
import { renderPersonalNote, type RenderedEmail, type TemplateData } from "./email-templates";

const COPY = dailyEmailsJson as unknown as Record<string, { subject: string; preheader: string; body: string; slug: string }>;
const PRO_TRACK = proLessonsJson as unknown as Record<string, string>;

export interface DailyCopy { subject?: string; preheader: string; body: string }

/** A send is sendable when it has copy and, for a lesson, a built page. The
 *  registry generator already proves every slug exists, so this is a runtime
 *  belt to the generator's braces rather than the only check. */
export function dailySendable(send: number): boolean {
  const it = SENDS[send - 1];
  return !!(it && COPY[String(send)]);
}

/** Where the email points. A lesson carries the personal token so the click
 *  works signed-out on any device; a public treat goes bare. */
export function dailyUrl(send: number, uid: string, sig: string | undefined): string | null {
  const it = SENDS[send - 1];
  if (!it) return null;
  const base = `https://r-statistics.co/${it.slug}.html`;
  if (it.kind === "public") return base;
  return sig ? `${base}?u=${encodeURIComponent(uid)}&t=${sig}` : base;
}

/** KV override, same contract as the legacy emailcopy:seq:<n>. An edit saved
 *  from the dashboard reaches the next send with no deploy. */
export async function getDailyCopy(kv: KVNamespace, send: number): Promise<DailyCopy | null> {
  try {
    const raw = await kv.get(`emailcopy:dseq:${send}`);
    if (raw) {
      const o = JSON.parse(raw) as DailyCopy;
      if (o && typeof o.body === "string" && o.body.includes("{url}")) return o;
    }
  } catch { /* fall through to the bundled copy */ }
  const c = COPY[String(send)];
  return c ? { subject: c.subject, preheader: c.preheader, body: c.body } : null;
}

export function defaultDailyCopy(send: number): DailyCopy | null {
  const c = COPY[String(send)];
  return c ? { subject: c.subject, preheader: c.preheader, body: c.body } : null;
}

export function renderDailyEmail(
  send: number, url: string, d: TemplateData, copy?: DailyCopy | null,
): RenderedEmail | null {
  const it = SENDS[send - 1];
  const c = copy ?? defaultDailyCopy(send);
  if (!it || !c) return null;
  const first = (d.first_name || "").trim().split(/\s+/)[0] || "there";
  const body = c.body
    .replace(/\{first_name\}/g, "__FIRST__")
    .replace(/\{url\}/g, url)
    .replace(/\{minutes_line\}/g, minutesLineFor(send))
    .replace(/__FIRST__/g, first)
    // A send with no recorded duration leaves an empty token behind, which
    // would otherwise show as a double space before the sign-off.
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ");
  return renderPersonalNote({
    key: `dseq:${send}`,
    category: "nurture",
    reason: "you turned on the daily lesson series",
    subject: c.subject || COPY[String(send)]?.subject || "",
    preheader: c.preheader,
    body,
    data: d,
  });
}

/* ---- the week 9+ evergreen spotlight -------------------------------------
 *
 * After send 31 an engaged free reader gets one lesson a week instead of three.
 * The pool is their own track's remaining Pro lessons, read from tracks.json,
 * which the CI build regenerates from courses.json, so the spotlight follows
 * the catalogue rather than a list that would go stale the day a lesson lands.
 * Free lessons are skipped: a reader can already open those, so spotlighting
 * one would promise an unlock that is not an unlock.
 */
interface TrackHub { slug: string; url?: string; total?: number }
interface TrackRow { id: string; roadmap_track?: string; name?: string; hubs?: TrackHub[] }
const TRACKS = ((tracksJson as { tracks?: TrackRow[] }).tracks ?? []);

/** Slug to a readable title, which is all these slugs need: they are written
 *  as sentences already. Avoids importing the 222 KB courses.json at the edge
 *  for one string. */
export function titleFromSlug(slug: string): string {
  return slug.replace(/-/g, " ");
}

export interface TaperPick { slug: string; title: string; track: string }

export function taperPick(trackKey: string | null, sentKeys: Iterable<string>): TaperPick | null {
  const sent = new Set<string>();
  for (const k of sentKeys) {
    if (k.startsWith("dtaper:")) sent.add(k.slice(7));
    if (k.startsWith("dseq:")) {
      const n = parseInt(k.slice(5), 10);
      const it = SENDS[n - 1];
      if (it) sent.add(it.slug);
    }
  }
  const ordered = trackKey
    ? [...TRACKS].sort((a, b) => Number(b.roadmap_track === trackKey) - Number(a.roadmap_track === trackKey))
    : TRACKS;
  for (const t of ordered) {
    for (const h of t.hubs ?? []) {
      if (!h.slug || sent.has(h.slug)) continue;
      if (!PRO_TRACK[h.slug]) continue;        // free lesson: nothing to unlock
      return { slug: h.slug, title: titleFromSlug(h.slug), track: t.roadmap_track || t.id };
    }
  }
  return null;
}
