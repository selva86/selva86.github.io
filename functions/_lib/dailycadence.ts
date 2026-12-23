// The send calendar for the flagship daily series (playbook Section 2).
//
//   Week 1      sends 1 to 5 on the first five WEEKDAYS from the day they join,
//               then send 6, a public treat, on the Saturday that follows.
//   Weeks 2-8   lessons on Mon / Wed / Fri, public treats on Saturday.
//   Sunday      never.
//   Day 57+     one a week, Tuesday, drawn from the rest of their track.
//
// The implementation deliberately holds NO week number and no absolute
// calendar. It answers one question, "is this user's next send due today?",
// from two facts: which send is next, and what day it is. Everything else falls
// out of that.
//
// The bi-weekly Saturday treat is the part that looks like it needs a week
// counter and does not. A treat is only ever due on a Saturday and a lesson
// only on a lesson day, so the three lessons that sit between two treats are
// what push the next treat out by a fortnight. For a Monday signup this
// reproduces the playbook calendar exactly (treats land in weeks 1, 2, 4, 6 and
// 8); for a Thursday signup it slides the whole walk by three days and keeps
// every rule intact, which is what "signup-day alignment" asks for.

import registry from "../_data/daily-flagship.json";

export interface CadenceSend {
  send: number;
  kind: "lesson" | "public";
  slug: string;
  always_open?: boolean;
  target_minutes?: number | null;
  track?: string;
  track_label?: string;
  course?: string;
  course_title?: string;
  course_pos?: number;
  course_total?: number;
}

const REG = registry as unknown as {
  window_hours: number;
  always_open_send: number;
  complete_ratio: number;
  taper: { from_day: number; weekday: string; per_week: number };
  sequence: CadenceSend[];
};

export const SENDS: CadenceSend[] = REG.sequence;
export const LAST_SEND = SENDS.length;
export const TAPER_FROM_DAY = REG.taper.from_day;      // 57
export const TAPER_PER_WEEK = REG.taper.per_week;      // 1
export const COMPLETE_RATIO = REG.complete_ratio;

/** Sends 1 to 5 may land on any weekday, so a reader who joins on a Thursday
 *  still gets five lessons on five consecutive working days. */
export const SPRINT_LAST_SEND = 5;

const SUN = 0, MON = 1, TUE = 2, WED = 3, FRI = 5, SAT = 6;
const LESSON_DAYS = new Set([MON, WED, FRI]);

/** Day of week in UTC. The brain runs on a UTC cron, so every decision here is
 *  UTC, which also keeps a 48h window the same length for every reader. */
export function utcDow(nowSec: number): number {
  return new Date(nowSec * 1000).getUTCDay();
}

/** Midnight-aligned whole days between two unix seconds, so "day 57" means the
 *  57th calendar day and not 56 days and 23 hours. */
export function daysBetween(fromSec: number, toSec: number): number {
  return Math.floor(toSec / 86400) - Math.floor(fromSec / 86400);
}

export interface DueArgs {
  nextSend: number;        // the lowest send this reader has not received
  nowSec: number;
  lastSentAt: number;      // 0 if they have had none yet
  seriesStartedAt: number; // when they joined the series (their send 1)
}

export interface DueVerdict {
  due: boolean;
  reason: string;
}

/**
 * Is `nextSend` due for this reader right now?
 *
 * One send a day is enforced by the brain's own one-a-day rule, but this also
 * refuses a second send inside the same UTC day on its own, so the function is
 * safe to reason about in isolation and in a test.
 */
export function sendDue(a: DueArgs): DueVerdict {
  const dow = utcDow(a.nowSec);
  if (dow === SUN) return { due: false, reason: "Sunday is off" };
  if (a.lastSentAt && daysBetween(a.lastSentAt, a.nowSec) < 1) {
    return { due: false, reason: "already had a send today" };
  }
  if (a.nextSend > LAST_SEND) return { due: false, reason: "series finished; taper decides" };

  const item = SENDS[a.nextSend - 1];
  if (!item) return { due: false, reason: `send ${a.nextSend} is not in the registry` };

  if (item.kind === "public") {
    return dow === SAT
      ? { due: true, reason: `public treat, Saturday` }
      : { due: false, reason: "public treats only land on Saturday" };
  }
  // Week 1 sprint: any weekday.
  if (a.nextSend <= SPRINT_LAST_SEND) {
    return dow === SAT
      ? { due: false, reason: "week 1 sprint runs on weekdays" }
      : { due: true, reason: `week 1 sprint, send ${a.nextSend}` };
  }
  return LESSON_DAYS.has(dow)
    ? { due: true, reason: `core arc, ${dow === MON ? "Monday" : dow === WED ? "Wednesday" : "Friday"}` }
    : { due: false, reason: "core-arc lessons land Mon, Wed and Fri" };
}

/**
 * After send 31 an engaged free reader drops to one email a week on Tuesday.
 * `sentThisWeek` is how many taper sends they have already had in the current
 * 7-day stretch, so a missed Tuesday does not double up the following week.
 */
export function taperDue(a: {
  nowSec: number;
  seriesStartedAt: number;
  lastSentAt: number;
}): DueVerdict {
  if (utcDow(a.nowSec) !== TUE) return { due: false, reason: "the taper is Tuesday only" };
  const day = daysBetween(a.seriesStartedAt, a.nowSec) + 1;
  if (day < TAPER_FROM_DAY) return { due: false, reason: `day ${day}, taper starts on day ${TAPER_FROM_DAY}` };
  if (a.lastSentAt && daysBetween(a.lastSentAt, a.nowSec) < 7) {
    return { due: false, reason: "already had a taper send this week" };
  }
  return { due: true, reason: `taper, day ${day}` };
}

/** The ledger key for a flagship send. A separate namespace from the legacy
 *  seq:N, so links already sitting in inboxes are untouched. */
export function dailyKeyFor(send: number): string {
  return `dseq:${send}`;
}

/** The next send a reader has not received, from their ledger keys. */
export function nextSendFrom(keys: Iterable<string>): number {
  const have = new Set<number>();
  for (const k of keys) {
    if (k.startsWith("dseq:")) {
      const n = parseInt(k.slice(5), 10);
      if (Number.isFinite(n)) have.add(n);
    }
  }
  let n = 1;
  while (have.has(n)) n++;
  return n;
}

/** "About 12 minutes." or nothing at all. Never a number no file backs. */
export function minutesLineFor(send: number): string {
  const m = SENDS[send - 1]?.target_minutes;
  return m ? `About ${m} minutes.` : "";
}
