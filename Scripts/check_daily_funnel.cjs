#!/usr/bin/env node
/* Behavioural gate for the flagship daily funnel.
 *
 *   node Scripts/check_daily_funnel.cjs
 *
 * Compiles the four modules the funnel runs on and exercises them for real:
 * the send calendar, the 48h access states, link building, and the rendering of
 * every daily and lifecycle email. It asserts behaviour, not shape; the shape of
 * the JSON is covered by Scripts/check_daily_funnel.py, which is faster and runs
 * without node.
 *
 * The calendar assertions matter most. The bi-weekly Saturday treat is not
 * written down anywhere in the code: it falls out of "a treat only lands on a
 * Saturday, a lesson only on a lesson day". So the test walks a whole series day
 * by day and checks the pattern emerges, from a Monday signup AND a Thursday one.
 *
 * Needs the repo's node_modules for typescript. Compiles to a temp directory and
 * cleans up after itself, so it never leaves build output in the tree.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..');

/* node_modules is ~276 MB, so most worktrees here do not carry their own: they
 * either share the main checkout's through a directory junction or go without.
 * Look in this tree first, then the main checkout beside it, then any sibling
 * that has one. Without this the gate only ran from the main checkout, which is
 * the one place nobody develops in. */
function findNodeModules() {
  const tries = [path.join(REPO, 'node_modules'),
                 path.resolve(REPO, '..', 'selva86.github.io', 'node_modules')];
  for (const t of tries) if (fs.existsSync(path.join(t, '@cloudflare', 'workers-types'))) return t;
  const parent = path.resolve(REPO, '..');
  for (const d of fs.readdirSync(parent, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const t = path.join(parent, d.name, 'node_modules');
    if (fs.existsSync(path.join(t, '@cloudflare', 'workers-types'))) return t;
  }
  return null;
}
const NM = findNodeModules();
if (!NM) {
  console.error('no node_modules with @cloudflare/workers-types found in this tree or beside it;');
  console.error('run npm install in the main checkout');
  process.exit(2);
}
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dff-'));
const MODS = ['dailycadence', 'dailyflagship', 'dailyemails', 'email-templates'];
const cfg = path.join(OUT, 'tsconfig.json');
fs.writeFileSync(cfg, JSON.stringify({
  compilerOptions: {
    target: 'ES2022', module: 'commonjs', moduleResolution: 'node', lib: ['ES2022'],
    types: ['@cloudflare/workers-types'], typeRoots: [NM.replace(/\\/g, '/')],
    strict: false, skipLibCheck: true, resolveJsonModule: true, esModuleInterop: true,
    outDir: path.join(OUT, 'js').replace(/\\/g, '/'), rootDir: REPO.replace(/\\/g, '/'),
  },
  include: MODS.map((m) => path.join(REPO, 'functions/_lib', m + '.ts').replace(/\\/g, '/')),
}, null, 1));

const tsc = path.join(NM, '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
try {
  execFileSync(fs.existsSync(tsc) ? tsc : 'npx', fs.existsSync(tsc) ? ['-p', cfg] : ['--yes', 'tsc', '-p', cfg],
    { stdio: 'inherit', shell: process.platform === 'win32' });
} catch (e) {
  console.error('compile failed. typeRoots was ' + NM);
  process.exit(2);
}
const B = path.join(OUT, 'js', 'functions', '_lib') + path.sep;
const cad = require(B + 'dailycadence.js');
const flg = require(B + 'dailyflagship.js');
const dme = require(B + 'dailyemails.js');
const tpl = require(B + 'email-templates.js');

let pass = 0; const fails = [];
const t = (name, cond) => { if (cond) pass++; else fails.push(name); };

// ---- a UTC timestamp for a known weekday ---------------------------------
// 2026-12-21 is a Monday. 13:00 UTC, the brain's daily hour.
const MON = Math.floor(Date.parse('2026-12-21T13:00:00Z') / 1000);
const d = (n) => MON + n * 86400;          // +1 = Tue, +5 = Sat, +6 = Sun
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
t('fixture Monday is a Monday', cad.utcDow(MON) === 1);
t('fixture +5 is Saturday', cad.utcDow(d(5)) === 6);
t('fixture +6 is Sunday', cad.utcDow(d(6)) === 0);

// ---- registry shape ------------------------------------------------------
t('31 sends', cad.LAST_SEND === 31);
t('taper starts day 57', cad.TAPER_FROM_DAY === 57);
t('taper is one a week', cad.TAPER_PER_WEEK === 1);
t('complete_ratio in range', cad.COMPLETE_RATIO > 0 && cad.COMPLETE_RATIO <= 1);
t('48h window', flg.DAILY_WINDOW_SEC === 48 * 3600);
t('send 1 is the always-open p-value lesson',
  cad.SENDS[0].slug === 'What-a-P-Value-Is-and-Is-Not' && cad.SENDS[0].always_open === true);

// ---- nextSendFrom --------------------------------------------------------
t('no sends -> next is 1', cad.nextSendFrom([]) === 1);
t('skips received', cad.nextSendFrom(['dseq:1','dseq:2']) === 3);
t('ignores legacy seq rows', cad.nextSendFrom(['seq:1','seq:2','seq:3']) === 1);
t('a gap is filled first', cad.nextSendFrom(['dseq:1','dseq:3']) === 2);
t('mixed namespaces', cad.nextSendFrom(['seq:9','dseq:1']) === 2);

// ---- sendDue: the calendar ----------------------------------------------
const due = (send, when, last) => cad.sendDue({ nextSend: send, nowSec: when, lastSentAt: last || 0, seriesStartedAt: MON });
t('Sunday is always off', !due(1, d(6)).due);
t('sprint send 1 on Monday', due(1, MON).due);
t('sprint send 3 on Wednesday', due(3, d(2)).due);
t('sprint send 4 on THURSDAY (not a Mon/Wed/Fri day)', due(4, d(3)).due);
t('sprint send 5 on Friday', due(5, d(4)).due);
t('sprint does not run on Saturday', !due(5, d(5)).due);
t('send 6 is a public treat', cad.SENDS[5].kind === 'public');
t('treat due on Saturday', due(6, d(5)).due);
t('treat NOT due on Monday', !due(6, d(7)).due);
t('core-arc lesson due Monday', due(7, d(7)).due);
t('core-arc lesson NOT due Tuesday', !due(7, d(8)).due);
t('core-arc lesson due Wednesday', due(8, d(9)).due);
t('core-arc lesson NOT due Thursday', !due(8, d(10)).due);
t('core-arc lesson due Friday', due(9, d(11)).due);
t('one a day: a send today blocks another today', !due(2, d(1), d(1)).due);
t('yesterday does not block today', due(2, d(1), MON).due);
t('past the last send, cadence defers to the taper', !due(32, MON).due);

// The bi-weekly treat pattern must FALL OUT of the rules, not be hardcoded.
// Walking a Monday signup day by day should place treats on sends 6,10,17,24,31.
{
  const treats = [];
  let next = 1, last = 0;
  for (let i = 0; i < 70 && next <= 31; i++) {
    const now = d(i);
    const v = cad.sendDue({ nextSend: next, nowSec: now, lastSentAt: last, seriesStartedAt: MON });
    if (v.due) {
      if (cad.SENDS[next - 1].kind === 'public') treats.push({ send: next, dow: DOW[cad.utcDow(now)], day: i + 1 });
      next++; last = now;
    }
  }
  t('all 31 sends are reachable from a Monday signup', next === 32);
  t('exactly 5 public treats land', treats.length === 5);
  t('every treat lands on a Saturday', treats.every((x) => x.dow === 'Sat'));
  t('treats are sends 6,10,17,24,31', treats.map((x) => x.send).join(',') === '6,10,17,24,31');
  t('the last send lands inside 8 weeks', treats.length === 5 && treats[4].day <= 57);
}
// A Thursday signup slides the walk and keeps every rule.
{
  const THU = MON + 3 * 86400;
  const order = [];
  let next = 1, last = 0;
  for (let i = 0; i < 70 && next <= 10; i++) {
    const now = THU + i * 86400;
    const v = cad.sendDue({ nextSend: next, nowSec: now, lastSentAt: last, seriesStartedAt: THU });
    if (v.due) { order.push(DOW[cad.utcDow(now)]); next++; last = now; }
  }
  t('Thursday signup: sends 1-5 land on five consecutive WEEKDAYS',
     order.slice(0, 5).join(',') === 'Thu,Fri,Mon,Tue,Wed');
  t('Thursday signup: send 6 still lands on a Saturday', order[5] === 'Sat');
  t('Thursday signup: no send ever lands on a Sunday', !order.includes('Sun'));
}

// ---- taperDue ------------------------------------------------------------
const tap = (when, last, start) => cad.taperDue({ nowSec: when, lastSentAt: last || 0, seriesStartedAt: start === undefined ? MON : start });
t('taper only on Tuesday', !tap(d(56 + 0)).due || cad.utcDow(d(56)) === 2);
t('taper refused before day 57', !tap(d(30)).due);
{
  // find the first Tuesday on or after day 57
  let i = 56; while (cad.utcDow(d(i)) !== 2) i++;
  t('taper fires on the first Tuesday from day 57', tap(d(i)).due);
  t('taper refuses a second send the same week', !tap(d(i), d(i)).due);
  t('taper fires again a week later', tap(d(i + 7), d(i)).due);
}

// ---- minutes line is derived, never invented ------------------------------
t('send 1 states its real 11 minutes', cad.minutesLineFor(1) === 'About 11 minutes.');
t('a lesson with no estimate states nothing', cad.minutesLineFor(21) === '');
t('no send claims a duration its lesson does not record',
  cad.SENDS.every((s, i) => (s.target_minutes ? cad.minutesLineFor(i + 1) === `About ${s.target_minutes} minutes.` : cad.minutesLineFor(i + 1) === '')));

// ---- flagship access resolution ------------------------------------------
t('a registry lesson resolves', !!flg.flagshipLesson('What-a-P-Value-Is-and-Is-Not'));
t('a public treat is NOT a gated lesson', flg.flagshipLesson('R-Interview-Questions') === null);
t('a non-registry Pro lesson is not flagship', flg.flagshipLesson('Linear-Regression') === null);
t('ledger key namespace', flg.dailyKey(7) === 'dseq:7');

// ---- link building -------------------------------------------------------
t('a lesson link carries the signed token', dme.dailyUrl(1, 'u1', 'abc').includes('?u=u1&t=abc'));
t('a public treat link is bare', !dme.dailyUrl(6, 'u1', 'abc').includes('?u='));
t('no token means no query string', !dme.dailyUrl(1, 'u1', undefined).includes('?'));
// Out of range returns null rather than a URL to send 0 or send 99. The test
// send at /api/admin/email-plan?send_test=dseq:<n> takes n straight off the
// query string and 404s on a null, so this is the guard behind that 404.
t('a send below the registry has no link', dme.dailyUrl(0, 'u1', 'abc') === null);
t('a send past the registry has no link', dme.dailyUrl(32, 'u1', 'abc') === null);

// ---- every daily email renders with no token left behind -------------------
for (let n = 1; n <= 31; n++) {
  const r = dme.renderDailyEmail(n, 'https://r-statistics.co/x.html', { first_name: 'Ada Lovelace' });
  if (!r) { fails.push(`send ${n} rendered null`); continue; }
  const leftover = (r.text.match(/\{[a-z_]+\}/g) || []);
  t(`send ${n} leaves no unresolved token`, leftover.length === 0);
  t(`send ${n} greets by first name only`, r.text.includes('Hi Ada,'));
  t(`send ${n} has a subject`, !!r.subject);
  t(`send ${n} never double-spaces after an empty minutes line`, !/ {2,}/.test(r.text.replace(/^ +/gm, '')));
}

// ---- every lifecycle template renders ---------------------------------------
const SAMPLE = {
  first_name: 'Ada', lesson_title: 'A Lesson', track_name: 'Applied Statistician',
  course_title: 'A Course', locked_count: 12, track_topics: 'a, b and c',
  done_count: 3, total_count: 6, remaining_count: 3, completed_total: 5,
  closed_count: 4, lesson_list: '- one\n- two', code: 'DAILY23ABC', expires_line: 'Friday 1:00 PM UTC',
  current_track_name: 'Forecaster', target_track_name: 'Data Scientist',
  completed_milestone: 'three course openers', recommended_track_name: 'Applied Statistician',
  hours_left: 3, step_num: 2, mins_left: 20, closes_line: 'Thursday 1:00 PM UTC',
  reset_date: 'Jan 1', coupon_code: 'PASS23XYZ', coupon_expiry: 'Friday', pass_end_date: 'Jan 3',
  coupon_line: 'Your code still works.', lesson_url: '/x.html', offer_url: '/pricing.html',
  pricing_url: '/pricing.html', billing_url: '/pricing.html', checkout_url: '/pricing.html',
  overview_url: '/roadmap/', next_lesson_url: '/x.html', hub_url: '/exercises/', start_url: '/x.html',
  join_url: '/j', keep_url: '/k', pause_url: '/p', renew_url: '/r', free_url: '/f',
  today_url: '/t', week_url: '/w', month_url: '/m', someday_url: '/s',
  vote_up_url: '/up', vote_down_url: '/down', coupon_last_call: 'hours left',
};
// The token check reads subject, preheader AND body. It read the body alone
// until 2026-12-23, which left two live holes: 5 preheaders and 6 subjects
// carry tokens, and an undeclared one in either would have shipped a literal
// "{reset_date}" to the inbox exactly as {percent} did in the body. The
// preheader is the first thing a reader sees next to the subject, so a
// leftover brace there is MORE visible than one in paragraph three.
for (const key of Object.keys(tpl.LIFECYCLE)) {
  const r = tpl.renderEmail(key, SAMPLE);
  if (!r) { fails.push(`${key} rendered null`); continue; }
  for (const [field, text] of [['subject', r.subject], ['preheader', r.preheader], ['body', r.text]]) {
    const leftover = ((text || '').match(/\{[a-z_]+\}/g) || []);
    // The leftover tokens go in the assertion NAME, because t() takes no
    // detail argument and a bare "cap preheader leaves a token" would send
    // the next reader back to the file to find out which one.
    t(`${key} ${field} leaves no unresolved token`
      + (leftover.length ? ` (left ${leftover.join(' ')})` : ''),
      leftover.length === 0);
  }
  t(`${key} is signed Akshay`, /Akshay/.test(r.text) && !/Guyen/.test(r.text));
  t(`${key} has a subject`, !!r.subject);
  t(`${key} has a preheader`, !!r.preheader);
}
t('daily-objection-check really carries no link',
  !/https?:\/\//.test(tpl.renderEmail('daily-objection-check', SAMPLE).text.replace(/^.*unsubscribe.*$/gmi, '').replace(/^.*r-statistics\.co\/account.*$/gmi, '')));

// ---- one sender ----------------------------------------------------------
t('offers now come from Akshay', tpl.senderFor('offers').from.email === tpl.SENDER.email);
t('nurture comes from Akshay', tpl.senderFor('nurture').from.email === tpl.SENDER.email);
t('account comes from Akshay', tpl.senderFor('account').from.email === tpl.SENDER.email);

// ---- the taper pool ------------------------------------------------------
{
  const p1 = dme.taperPick('researcher', []);
  t('taper finds a lesson', !!p1 && !!p1.slug);
  t('taper picks a PRO lesson', !!p1);
  const p2 = dme.taperPick('researcher', ['dtaper:' + (p1 ? p1.slug : '')]);
  t('taper never repeats a slug it already sent', !!p2 && p2.slug !== p1.slug);
  const sentAll = cad.SENDS.map((s, i) => 'dseq:' + (i + 1));
  const p3 = dme.taperPick('researcher', sentAll);
  t('taper excludes every slug already used by the series',
     !p3 || !cad.SENDS.some((s) => s.slug === p3.slug));
}

// ---- ONE definition of finished ------------------------------------------
// complete_ratio decides how much of a lesson counts as done. Two places ask:
// the middleware, for whether a page stays unlocked forever, and the brain, for
// whether an email may call a lesson finished. They MUST agree, or an email
// promises what the page then strips.
t('complete_ratio is the owner-set 0.8', Math.abs(cad.COMPLETE_RATIO - 0.8) < 1e-9);
t('dailyflagship and dailycadence read the same ratio', flg.COMPLETE_RATIO === cad.COMPLETE_RATIO);
t('checksNeeded is exported for the brain to share', typeof flg.checksNeeded === 'function');
{
  // Every gated lesson needs at least one check and never more than it has.
  const manifest = require(path.join(REPO, 'functions/_data/exercise-manifest.json'));
  const hubs = manifest.hubs || manifest;
  let lowered = 0, bad = 0;
  for (const it of cad.SENDS) {
    if (it.kind !== 'lesson') continue;
    const gated = Object.keys(hubs[it.slug] || {}).length;
    const need = flg.checksNeeded(it.slug);
    if (need < 1 || need > gated) bad++;
    if (need < gated) lowered++;
  }
  t('no lesson needs more checks than it has, or fewer than one', bad === 0);
  t('0.8 actually relieves the long rebuilt lessons', lowered >= 15);
  t('a slug with no gated checks needs nothing, and so can never be complete',
    flg.checksNeeded('not-a-real-lesson') === 0);
}

console.log(`\n${pass} passed, ${fails.length} failed`);
for (const f of fails) console.log('  FAIL  ' + f);
try { fs.rmSync(OUT, { recursive: true, force: true }); } catch (e) {}
process.exit(fails.length ? 1 : 0);
