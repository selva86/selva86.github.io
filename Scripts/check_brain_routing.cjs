#!/usr/bin/env node
/* Behavioural gate for the three decisions runBrain makes about WHO gets mail.
 *
 *   node Scripts/check_brain_routing.cjs
 *
 * This runs runBrain itself against an in-memory D1 and KV, which no other
 * gate here does. check_daily_funnel.cjs exercises the calendar, the access
 * states, the links and the rendering; all of that was green on 2026-12-24
 * while the brain was sending the wrong series to every new reader, because
 * none of it asks the brain who it would actually mail.
 *
 * Three things are checked, each the subject of a bug found in an owner dry
 * run on 2026-12-24:
 *
 *   1. ROUTING. The legacy seq:N walk and the flagship dseq:N series must
 *      partition readers, never overlap. A new reader belongs to the
 *      flagship series; a reader mid-way through the legacy walk stays on it.
 *      Both blocks push at priority 8, so an overlap is decided by a stable
 *      sort on source order, which is not a decision anyone made.
 *   2. THE QUIET CAP. Turning flag:daily-funnel on drops the silence rung
 *      from 15 unopened to 5, which makes a backlog of readers eligible in
 *      one run. The ladder is rationed per run, longest silence first.
 *   3. THE ADDRESS GUARD. A row that cannot be a mailbox is refused in
 *      arbitration, so it is visible in a dry run rather than in a bounce
 *      report, and a VALID address is never refused.
 *
 * Needs the repo's node_modules for esbuild. Bundles to a temp directory and
 * cleans up after itself, so it never leaves build output in the tree.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..');

/* node_modules is ~276 MB, so most worktrees here do not carry their own.
 * Same search order as check_daily_funnel.cjs: this tree, the main checkout
 * beside it, then any sibling that has one. */
function findNodeModules() {
  const tries = [path.join(REPO, 'node_modules'),
                 path.resolve(REPO, '..', 'selva86.github.io', 'node_modules')];
  for (const t of tries) if (fs.existsSync(path.join(t, 'esbuild'))) return t;
  const parent = path.resolve(REPO, '..');
  for (const d of fs.readdirSync(parent, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const t = path.join(parent, d.name, 'node_modules');
    if (fs.existsSync(path.join(t, 'esbuild'))) return t;
  }
  return null;
}
const NM = findNodeModules();
if (!NM) {
  console.error('no node_modules with esbuild found in this tree or beside it;');
  console.error('run npm install in the main checkout');
  process.exit(2);
}

const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-'));
const entry = path.join(OUT, 'entry.ts');
fs.writeFileSync(entry, [
  `export { runBrain, mailable } from ${JSON.stringify(path.join(REPO, 'functions/_lib/brain.ts').replace(/\\/g, '/'))};`,
  `export { findEmail } from ${JSON.stringify(path.join(REPO, 'functions/api/webhooks/zeptomail.ts').replace(/\\/g, '/'))};`,
].join('\n'));

const bundle = path.join(OUT, 'brain.cjs');
const esb = path.join(NM, '.bin', process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild');
try {
  execFileSync(esb, [entry, '--bundle', '--format=cjs', '--platform=node',
    '--outfile=' + bundle, '--log-level=error'],
    { stdio: 'inherit', shell: process.platform === 'win32' });
} catch {
  console.error('bundle failed');
  process.exit(2);
}
const { runBrain, mailable, findEmail } = require(bundle);

let pass = 0; const fails = [];
const t = (name, cond, extra) => {
  if (cond) pass++;
  else fails.push(name + (extra ? '  [' + extra + ']' : ''));
};

/* A UTC Wednesday at 13:00: a lesson day for both series, and the hour the
 * daily pass runs. */
const NOW = Math.floor(Date.parse('2026-12-30T13:00:00Z') / 1000);
const DAY = 86400;

function mkEnv({ users, sent = [], flags = {} }) {
  const F = {
    'flag:email-engine': 'on', 'flag:email-live': 'off',
    'flag:nurture-sequence': 'on', 'flag:quiet-probe': 'on',
    ...flags,
  };
  const KV = {
    get: async (k) => (k in F ? F[k] : null),
    put: async () => {}, delete: async () => {}, list: async () => ({ keys: [] }),
  };
  const pick = (sql) => {
    const q = String(sql).replace(/\s+/g, ' ');
    if (q.includes('FROM sent_emails')) return sent.map((s) => ({ user_id: s.u, email_key: s.k, sent_at: s.at }));
    if (q.includes('FROM users')) return users;
    return [];
  };
  const DB = {
    prepare: (sql) => {
      const mk = () => ({
        all: async () => ({ results: pick(sql) }),
        first: async () => pick(sql)[0] ?? null,
        run: async () => ({ success: true }),
      });
      return Object.assign({ bind: () => mk() }, mk());
    },
  };
  return {
    DB, KV,
    EMAIL_TEST_ALLOWLIST: 'selva86@gmail.com',
    SITE_ORIGIN: 'https://r-statistics.co',
    // userSig returns undefined without this, and the quiet ladder skips a
    // reader it cannot sign a pause link for, so the cap would test nothing.
    EMAIL_UNSUB_SECRET: 'routing-gate-secret',
  };
}

function user(id, over) {
  return Object.assign({
    id, email: id + '@example.com', display_name: id, created_at: NOW - 40 * DAY,
    pro_until: null, signup_gate: 'browsing', signup_slug: null,
    email_status: null, email_progress: 1, level_r: 'some',
    nurture_paused_until: null, email_optin_decided_at: NOW - 40 * DAY,
  }, over || {});
}

const run = (env, opts) => runBrain(env, Object.assign({ now: NOW, execute: false, forceDaily: true }, opts || {}));
const willSend = (r, id) => r.decisions.some((d) => d.user_id === id && (d.action === 'send' || d.action === 'would_send'));
const keysFor = (r, id) => r.decisions.filter((d) => d.user_id === id && (d.action === 'send' || d.action === 'would_send')).map((d) => d.key);

(async () => {

  // ---- 1. routing: the two series partition readers -----------------------
  {
    const users = ['newreader', 'legacyreader', 'flagshipreader', 'bothreader'].map((id) => user(id));
    const sent = [
      { u: 'legacyreader', k: 'seq:1', at: NOW - 3 * DAY },
      { u: 'flagshipreader', k: 'dseq:1', at: NOW - 3 * DAY },
      { u: 'bothreader', k: 'seq:1', at: NOW - 9 * DAY },
      { u: 'bothreader', k: 'dseq:1', at: NOW - 3 * DAY },
    ];
    const on = await run(mkEnv({ users, sent, flags: { 'flag:daily-funnel': 'on' } }), { assumeDailyFunnel: true });

    const isD = (k) => k.startsWith('dseq:');
    const isS = (k) => k.startsWith('seq:');
    t('routing: a NEW reader is queued for the flagship series',
      keysFor(on, 'newreader').some(isD), keysFor(on, 'newreader').join(','));
    t('routing: a NEW reader is NOT queued for the legacy walk',
      !keysFor(on, 'newreader').some(isS), keysFor(on, 'newreader').join(','));
    t('routing: a LEGACY reader stays on the legacy walk',
      keysFor(on, 'legacyreader').some(isS), keysFor(on, 'legacyreader').join(','));
    t('routing: a LEGACY reader is not pulled onto the flagship series',
      !keysFor(on, 'legacyreader').some(isD));
    t('routing: a FLAGSHIP reader continues the flagship series',
      keysFor(on, 'flagshipreader').some(isD));
    t('routing: a FLAGSHIP reader is never queued for legacy',
      !keysFor(on, 'flagshipreader').some(isS));
    t('routing: a reader holding BOTH continues the flagship series',
      keysFor(on, 'bothreader').some(isD) && !keysFor(on, 'bothreader').some(isS));
    /* The symptom the owner saw. Both blocks pushed at priority 8 and the
       legacy one runs ~450 lines earlier, so a stable sort handed it every
       tie, and winning the tie wrote a seq: row that routed the reader onto
       the legacy walk for good. */
    t('routing: nothing loses arbitration to a legacy seq any more',
      !on.decisions.some((d) => /lost arbitration to seq:/.test(d.reason || '')),
      (on.decisions.find((d) => /lost arbitration to seq:/.test(d.reason || '')) || {}).reason);
    t('routing: every reader gets exactly one lesson email',
      ['newreader', 'legacyreader', 'flagshipreader', 'bothreader']
        .every((id) => keysFor(on, id).filter((k) => isD(k) || isS(k)).length === 1));

    // With the flag off nothing about the legacy walk may change.
    const off = await run(mkEnv({ users, sent, flags: {} }));
    t('routing: flag off, a new reader still gets the legacy walk',
      keysFor(off, 'newreader').some(isS));
    t('routing: flag off, no flagship send is queued at all',
      !off.decisions.some((d) => String(d.key).startsWith('dseq:')));
  }

  // ---- 2. the quiet ladder is rationed per run ----------------------------
  {
    const users = []; const sent = [];
    for (let i = 0; i < 40; i++) {
      const id = 'silent' + String(i).padStart(2, '0');
      users.push(user(id, { created_at: NOW - (200 + i) * DAY }));
      const n = 6 + i;                       // 6 .. 45 unopened
      for (let s = 1; s <= n; s++) sent.push({ u: id, k: 'dseq:' + s, at: NOW - (n - s + 2) * DAY });
    }
    const r = await run(mkEnv({ users, sent, flags: { 'flag:daily-funnel': 'on' } }), { assumeDailyFunnel: true });
    const queued = r.decisions.filter((d) => (d.action === 'send' || d.action === 'would_send') && /^quiet-/.test(d.key));
    const rationed = r.decisions.filter((d) => /quiet ladder rationed/.test(d.reason || ''));

    t('quiet cap: at most 15 quiet-* emails in one run', queued.length === 15, 'got ' + queued.length);
    t('quiet cap: the rest are rationed, not dropped', rationed.length === 25, 'got ' + rationed.length);
    t('quiet cap: each rationed row says why it waited',
      rationed.length > 0 && rationed.every((d) => /unopened so this one waits/.test(d.reason)));

    const unopenedOf = (d) => parseInt((String(d.reason).match(/(\d+) lesson emails unopened/) || [])[1], 10);
    const got = queued.map(unopenedOf).sort((a, b) => b - a);
    const want = []; for (let i = 0; i < 15; i++) want.push(45 - i);
    t('quiet cap: the longest silences are the ones chosen',
      JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got));
    t('quiet cap: a reader is never both queued and rationed',
      !queued.some((q) => rationed.some((x) => x.user_id === q.user_id)));

    // Flag off: rung is 15, so only the 31 with >=15 unopened are eligible.
    const off = await run(mkEnv({ users, sent, flags: {} }));
    const offQ = off.decisions.filter((d) => (d.action === 'send' || d.action === 'would_send') && /^quiet-/.test(d.key));
    const offR = off.decisions.filter((d) => /quiet ladder rationed/.test(d.reason || ''));
    t('quiet cap: applies with the flag off too (15 of 31 eligible)',
      offQ.length === 15 && offR.length === 16, offQ.length + '/' + offR.length);
  }

  // ---- 3. the address guard -----------------------------------------------
  {
    const users = [
      user('good', { email: 'reader@example.com' }),
      user('doubleat', { email: 'a@alumni.example.acxy@gmail.com' }),
      user('noat', { email: 'notanemail' }),
      // The row an owner dry run flagged. It is VALID and must never be refused.
      user('realiit', { email: '24210049@alumni.iitgn.ac.in' }),
      user('bounced', { email: 'dead@example.com', email_status: 'bounced' }),
    ];
    const r = await run(mkEnv({ users, sent: [], flags: { 'flag:daily-funnel': 'on' } }), { assumeDailyFunnel: true });
    const blocked = (id) => r.decisions.some((d) => d.user_id === id && /unmailable address/.test(d.reason || ''));

    t('address guard: a normal address still gets its email', willSend(r, 'good'));
    t('address guard: a REAL long academic address is not refused', willSend(r, 'realiit'));
    t('address guard: a double-@ address is refused before any send', blocked('doubleat') && !willSend(r, 'doubleat'));
    t('address guard: an address with no @ is refused', blocked('noat') && !willSend(r, 'noat'));
    t('address guard: the bounced suppression still fires', !willSend(r, 'bounced'));
    t('address guard: and still names the reason',
      r.decisions.some((d) => d.user_id === 'bounced' && /suppressed: bounced/.test(d.reason || '')));

    // The shape check itself.
    ['a@b.co', '24210049@alumni.iitgn.ac.in', 'x.y+z@sub.domain.co.uk', 'UPPER@Example.COM']
      .forEach((e) => t('mailable accepts ' + e, mailable(e) === true));
    ['a@b.acxy@c.com', 'no-at-sign', '@nodomain.com', 'user@', 'a@b', 'a@.com', 'a@b.',
      'a@b..co', 'a b@c.com', 'a@b,c.com', '<a@b.com>', '', null, undefined]
      .forEach((e) => t('mailable refuses ' + JSON.stringify(e), mailable(e) === false));
  }

  // ---- 4. a bounce is attributed to the READER, not the envelope ----------
  {
    /* The shape below was read off a real stored payload on 2026-12-24. The
       old walk returned email_reference, which joins no user row, so
       users.email_status was never set and the brain's suppression gate had
       never once fired in production. */
    const real = { event_name: ['hardbounce'], event_message: [{ email_info: {
      email_reference: '2518b.2aaa.m1.97d91710@bounce-zem.r-statistics.co',
      is_smtp_trigger: false, remote_ip: '172.69.134.239',
      reply_to: [{ address: 'akshay@r-statistics.co', name: 'Akshay' }],
      subject: 'Posterior predictive checks, in 5 minutes',
      bounce_address: 'akshay@bounce-zem.r-statistics.co',
      to: [{ email_address: { address: 'reader@example.org', name: 'A Reader' } }] } }] };
    t('bounce: resolves the reader, not the return path',
      findEmail(real) === 'reader@example.org', String(findEmail(real)));

    const alt = JSON.parse(JSON.stringify(real));
    delete alt.event_message[0].email_info.to;
    alt.event_message[0].email_info.details = [{ unknown_key: 'other@mailbox.net' }];
    t('bounce: an unknown recipient key still beats our own domains',
      findEmail(alt) === 'other@mailbox.net', String(findEmail(alt)));

    const ours = { event_name: ['hardbounce'], event_message: [{ email_info: {
      email_reference: 'x@bounce-zem.r-statistics.co',
      to: [{ email_address: { address: 'selva@r-statistics.co' } }] } }] };
    t('bounce: falls back to our own address rather than nothing',
      findEmail(ours) === 'selva@r-statistics.co', String(findEmail(ours)));

    const open = { event_name: ['email_open'], event_message: [{ email_info: {
      email_reference: 'y@bounce-zem.r-statistics.co',
      to: [{ email_address: { address: 'opener@gmail.com' } }] } }] };
    t('bounce: an open event still resolves the opener',
      findEmail(open) === 'opener@gmail.com', String(findEmail(open)));
    t('bounce: an empty payload returns null rather than throwing', findEmail({}) === null);
  }

  try { fs.rmSync(OUT, { recursive: true, force: true }); } catch { /* temp dir */ }

  console.log('');
  for (const f of fails) console.log('  FAIL  ' + f);
  console.log('');
  console.log(pass + ' passed, ' + fails.length + ' failed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
