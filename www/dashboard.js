/* dashboard.js: /dashboard.html. Home, My plan, Practice, Achievements.

   ONE PAINT. Every request is settled before anything is drawn, and each view
   is drawn once. The page before this one drew on every arrival, up to six
   times for one list, and jumped each time. If you need more data, add it to
   boot()'s Promise.all. Two things arrive later, the slide preview and the
   recall question, because which page they come from depends on that data;
   both fill a box whose size is already fixed.

   Shared with the practice hubs: www/learn-kit.js (requests, levels, the XP
   bar, questions out of lessons) and www/daily-goal.js (the minutes dial).

   Finished lessons come from the server (/api/me/dash -> learner.done), merged
   with this browser's own record for lessons finished while signed out.
   Course art is www/course-art.js. ?demo=new | free | pro draws a sample
   learner over the real catalogue; add &levelup=1 for the level-up moment. */
(() => {
  'use strict';
  const K = window.RSKit, { esc, fmt, plural, pct, href, token, fresh, api, soft, emblem, loadPage, readQuiz } = K, $ = (id) => document.getElementById(id);
  const bar = (a, b, label) => `<span class="bar" role="progressbar" aria-label="${esc(label || 'Progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(a, b)}"><i data-w="${pct(a, b)}"></i></span>`;
  const len = (m) => (m < 60 ? `${m} min` : `${m < 150 ? (m / 60).toFixed(1).replace('.0', '') : Math.round(m / 60)} h`);
  const DAY = 864e5, MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const noon = (d) => { const x = d ? new Date(d) : new Date(); x.setHours(12, 0, 0, 0); return x; };
  const plus = (d, n) => { const x = noon(d); x.setDate(x.getDate() + n); return x; };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = (s) => new Date(s + 'T12:00:00');
  const wd = (d) => (d.getDay() + 6) % 7;
  const short = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const long = (d) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const since = (sec) => { const d = Math.round((noon() - noon(sec * 1000)) / DAY); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`; };
  const TODAY = noon(), MONDAY = plus(TODAY, -wd(TODAY));

  const ic = (d, c) => `<svg class="i${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    ok: ic('<path d="M20 6 9 17l-5-5" stroke-width="3"/>'), x: ic('<path d="M18 6 6 18M6 6l12 12"/>'), play: ic('<path d="M7 4l13 8-13 8z"/>', ' f'),
    lock: ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'), bell: ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>'), quiz: ic('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>'), fire: ic('<path d="M12 2c1 4 7 6 7 12a7 7 0 0 1-14 0c0-3 2-4 3-7 1 2 2 2 2 2 0-3 1-5 2-7z"/>', ' f'),
    book: ic('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 0 2 2h13"/>'), target: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    seal: ic('<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>'), code: ic('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>'), mail: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    cap: ic('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5"/>'), cal: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>'), down: ic('<path d="M6 9l6 6 6-6"/>'), right: ic('<path d="M9 6l6 6-6 6"/>'), gift: ic('<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7S9 1 6.5 3.500 12 7 12 7zM12 7s3-6 5.500-3.500S12 7 12 7z"/>')
  };
  const CERT = '<svg class="certi" viewBox="0 0 56 42" aria-hidden="true"><rect x=".75" y=".75" width="54.500" height="40.500" rx="4" fill="#fbf7ea" stroke="#e4d9b8" stroke-width="1.500"/><path d="M11 12h23M11 18h15M11 24h19" stroke="#c9b988" stroke-width="2.200" stroke-linecap="round"/><path d="M38 31l-1.500 7 5-2.400 5 2.400L45 31" fill="#e3bb5f"/><circle cx="41.500" cy="25" r="7.500" fill="#1f7a55"/><path d="M38.500 25.200l2.200 2 3.800-4" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/></svg>';
  const FLAME = (c) => `<svg class="flame${c ? ' cold' : ''}" viewBox="0 0 32 40" aria-hidden="true"><path fill="#e8842c" d="M16 1c2 7.500 12 12 12 24a12 12 0 0 1-24 0c0-6.500 4.200-9.600 5.600-14.400C11.200 13.400 12.600 15 14.200 16 13.600 10.400 14.400 5.600 16 1z"/><path fill="#ffd98a" d="M16 21.500c1.400 3.200 5.600 4.800 5.600 9a5.600 5.600 0 0 1-11.200 0c0-3.400 3.400-5.300 5.600-9z"/></svg>`;

  /* ---------- tracks and their stages (sections are courses.json's own) ---------- */
  const TRACKS = {
    foundations: { name: 'New to R', ask: 'R from scratch', goal: 'Learn R from the first line', cert: 'r-fundamentals', stages: [['Learn to speak R', 'Values, data frames and functions', [1, 2, 3]], ['Work with real data', 'Files, text and dates', [4, 5]], ['Write code that lasts', 'Iteration, debugging and projects', [6, 7, 8]]] },
    analyst: { name: 'Data Analyst', ask: 'Data Analysis', goal: 'Clean, explore, chart and report', cert: 'data-analyst', stages: [['Get data into shape', 'Filter, join and reshape', [1, 2]], ['Find the story', 'Explore, then chart it in ggplot2', [3, 4, 5]], ['Share it at work', 'Big tables, dashboards and reports', [6, 7, 8, 9]]] },
    ds: { name: 'Data Scientist', ask: 'Machine Learning', goal: 'Build and judge predictive models', cert: 'data-scientist', stages: [['Train your first models', 'Regression, classification and trees', [1, 2, 3, 4]], ['Make models better', 'Features, tuning and honest evaluation', [5, 6, 7, 8, 9]], ['Put models to work', 'Explain, test cause and ship', [10, 11, 12]], ['Go deeper', 'GLMs, kernels, survival and Bayes', [13, 14, 15, 16]], ['Decide with confidence', 'Experiments, drift and uncertainty', [17, 18, 19, 20, 21]]] },
    researcher: { name: 'Applied Statistician', ask: 'Applied Statistics', goal: 'Tests, regression and study design', cert: 'researcher', stages: [['Reason from a sample', 'Probability, estimation and the right test', [1, 2, 3, 4]], ['Model relationships', 'ANOVA, regression and GLMs', [5, 6, 7, 8]], ['Handle messy structure', 'Mixed effects, smooth curves and Bayes', [9, 10, 11]], ['Get to cause', 'Experiments, causal methods and survival', [12, 13, 14]], ['Defend your results', 'Measurement, missing data and reporting', [15, 16]]] },
    ts: { name: 'Forecaster', ask: 'Forecasting', goal: 'Time series and forecasts', cert: 'forecaster', stages: [['Read a time series', 'Trend, seasonality and forecast accuracy', [1, 2, 3]], ['Build your first forecasts', 'Regression, smoothing and ARIMA', [4, 5, 6, 7]], ['Model harder series', 'Hidden states, cycles and volatility', [8, 9, 10, 11]], ['Forecast in the real world', 'Hierarchies, machine learning and live systems', [12, 13, 14, 15, 16]]] },
    'product-ds': { name: 'Product Data Scientist', ask: 'Product Analytics', goal: 'Metrics and experiments', cert: 'product-ds', stages: [['Pick the right metric', 'Diagnose a drop, design the measure', [1, 2]], ['Run tests you can trust', 'Power, validity and sensitivity', [3, 4, 5]], ['Measure the hard cases', 'Networks, segments and no A/B test', [6, 7, 8]], ['Make the call', 'Long-term effects and decisions', [9, 10]]] }
  };
  const ORDER = ['analyst', 'ds', 'researcher', 'ts', 'product-ds', 'foundations'];
  const FACE = { analyst: 'da-eda', ds: 'ds-classification', researcher: 'res-estimation', ts: 'ts-expert', 'product-ds': 'pds-causal', foundations: 'nr-basics' };
  const LEVELS = [['new', 'New to R', 'Start with the basics, then your track'], ['basics', 'Know the basics', 'I have written some R'], ['comfortable', 'Comfortable', 'I use R regularly']];
  const GOALS = [3, 5, 7, 10, 14];
  const XP = { beginner: 10, intermediate: 25, advanced: 50 };

  const Q = new URLSearchParams(location.search);
  const demo = { new: 'new', free: 'free', pro: 'pro', 1: 'free' }[Q.get('demo')];
  /* Tracks with a practice hub of their own. The page reads www/play/<track>.json. */
  const HUBS = { ts: '/time-series-practice.html' }, BANK = 3, hub = () => (R && HUBS[R.key] ? HUBS[R.key] + (demo ? '?demo=' + demo : '') : null);
  let S = {}, st = {}, done = {}, C = {}, all = [], picking = false, R = null, F = null, drawn = false;
  /* The names and order of a hub's sets, so Practice can say which one is next.
     Worth a moment's wait, no more: without them the card offers a mix. */
  const banks = {}, bank = (k) => (!HUBS[k] || banks[k] ? Promise.resolve() : Promise.race([soft(`/www/play/${k}.json?v=${BANK}`).then((b) => { banks[k] = b; }), new Promise((z) => setTimeout(z, 1200))]));

  /* ---------- requests ---------- */
  const post = (path, body) => (demo ? Promise.resolve({ ok: true }) : K.post(path, body));
  const save = (patch) => { Object.assign(st, patch); if (patch.track) st.track_at = Date.now() / 1000; return post('/api/me/learn', patch); };
  const quiet = (p) => p.catch((e) => console.error('[dashboard] not saved', e));
  const sig = (s, m) => { if (!demo) K.sig(s, m); };
  const toSignin = () => location.replace('/signin.html?next=/dashboard.html');

  /* ---------- the catalogue, the route, the next lesson ---------- */
  const isDone = (l) => l.slug in done || (st.known || []).includes(l.c.id);
  /* Display only. _middleware.ts decides what actually opens. */
  function covers(key) {
    const me = S.me || {}, plan = me.plan || {}, pass = me.pass;
    if (me.pro) return plan.kind !== 'single' || !plan.track || plan.track === key;
    return !!(pass && pass.track === key && (pass.active || !pass.claimed));
  }
  function loadCatalogue(cs) {
    C = {}; all = [];
    cs.courses.forEach((c) => {
      if (!c.roadmap) return;
      const x = { id: c.course_id, title: c.title, landing: c.landing, key: c.roadmap.track, sec: c.roadmap.section, ord: String(c.curriculum_id) };
      x.lessons = c.lessons.filter((l) => l.built !== false).map((l) => ({ slug: l.slug, title: l.title, name: l.short || l.title, xp: l.xp || 0, blurb: l.subtitle, min: l.min || 15, steps: l.steps || '', quiz: l.kind === 'quiz', pro: l.access === 'pro', c: x }));
      x.lessons.forEach((l, i) => { l.n = i + 1; });
      C[x.id] = x; all.push(x);
    });
    all.sort((a, b) => a.sec - b.sec || a.ord.localeCompare(b.ord, undefined, { numeric: true }));
  }
  const locked = (l) => l.pro && !covers(l.c.key);
  const cDone = (c) => c.lessons.filter(isDone).length;
  const full = (c) => cDone(c) === c.lessons.length;
  const left = (c) => c.lessons.filter((l) => !isDone(l)).reduce((a, l) => a + l.min, 0);
  const lastAt = (c) => Math.max(0, ...c.lessons.map((l) => done[l.slug] || 0));
  function buildRoute(key) {
    const T = TRACKS[key], stages = [], add = (title, line, list) => list.length && stages.push({ title, line, courses: list });
    if (st.level === 'new' && key !== 'foundations') add('Learn R first', 'The basics every course here uses', all.filter((c) => c.key === 'foundations'));
    const extra = (st.extra || []).map((id) => C[id]).filter((c) => c && c.key !== key);
    T.stages.forEach(([title, line, secs]) => add(title, line, all.filter((c) => c.key === key && secs.includes(c.sec))));
    add('Added by you', 'From other tracks', extra.filter((c) => !stages.some((s) => s.courses.includes(c))));
    const courses = stages.flatMap((s) => s.courses), lessons = courses.flatMap((c) => c.lessons);
    return { key, T, stages, courses, lessons, done: lessons.filter(isDone).length };
  }
  /* The chosen track, else the one with the most finished lessons, else none. */
  function trackKey() {
    if (TRACKS[st.track]) return st.track;
    let best = 0, k = null;
    ORDER.forEach((t) => { const n = all.filter((c) => c.key === t).reduce((a, c) => a + cDone(c), 0); if (n > best) { best = n; k = t; } });
    return k;
  }
  /* The furthest step the player recorded for a lesson in this browser. */
  function reached(l) { try { const s = JSON.parse(localStorage.getItem('rsc-lesson-v1:' + href(l.slug))); return s && s.furthest > 0 ? s.furthest : 0; } catch (e) { return 0; } }
  /* What Continue opens: the course studied last while it is unfinished, on the
     route or not, unless they have chosen a track since. In it, a lesson they
     are part way through, else the first one not done. */
  function focus(r) {
    const recent = all.filter((c) => lastAt(c) > (st.track_at || 0) && !full(c)).sort((a, b) => lastAt(b) - lastAt(a))[0];
    const c = recent || r.courses.find((x) => !full(x));
    if (!c) return null;
    const open = c.lessons.filter((l) => !isDone(l));
    const l = open.find((x) => reached(x) && !locked(x)) || open[0];
    const free = r.lessons.find((x) => !isDone(x) && !locked(x));
    return { c, l, at: demo ? 1 : reached(l), locked: locked(l), free: free || null, stage: r.stages.findIndex((s) => s.courses.includes(c)) };
  }

  /* ---------- numbers ---------- */
  const goal = () => st.weekly_goal || 5;
  const weekLessons = () => Object.values(done).filter((t) => t * 1000 >= MONDAY - DAY / 2).length;
  /* The level belongs to the track: see www/learn-kit.js. */
  const sizes = () => all.filter((c) => c.key === R.key).map((c) => c.lessons.reduce((a, l) => a + l.xp, 0));
  const level = () => K.level(((S.play && S.play.track_xp) || {})[R.key], sizes());
  function studyDays() {
    const d = { ...((S.activity && S.activity.days) || {}) };
    Object.values(done).forEach((t) => { if (t) { const k = new Date(t * 1000).toISOString().slice(0, 10); d[k] = (d[k] || 0) + 1; } });
    return d;
  }
  const streak = () => (S.stats && S.stats.current_streak_days) || 0;
  const studiedToday = () => S.stats && S.stats.last_active_date === new Date().toISOString().slice(0, 10);
  const risk = () => streak() > 0 && !studiedToday();
  function certOf(key) {
    const id = TRACKS[key].cert, own = ((S.certs && S.certs.items) || []).find((c) => c.track === id && c.status !== 'revoked');
    const t = ((S.tracks && S.tracks.tracks) || []).find((x) => x.id === id);
    return { own, t, need: Math.round(((t && t.threshold) || 0.8) * 100), have: t ? Math.min(100, Math.floor(t.pct * 100)) : 0 };
  }
  const RANKC = { Newcomer: '#6d7680', Apprentice: '#5f74ad', Practitioner: '#2f74b5', Analyst: '#1f7a55', Expert: '#a9720f', Master: '#6d3fc4' };
  const rank = () => S.rank || { name: 'Newcomer', index: 0, ladder: [] };

  /* ---------- shared bits ---------- */
  const cover = (c) => RSArt.svg(c.id);
  const tile = (c) => `<span class="tile">${RSArt.svg(c.id, { sm: 1 })}</span>`;
  function lessonRow(l, now) {
    const d = isDone(l);
    return `<li class="${d ? 'd' : l === now ? 'n' : ''}"><a href="${href(l.slug)}" data-sig="lesson"><span class="k">${d ? I.ok : l.quiz ? I.quiz : l.n}</span><span class="t" title="${esc(l.title)}">${esc(l.name)}</span>${locked(l) && !d ? `<small title="Part of Pro">${I.lock}</small>` : ''}</a></li>`;
  }
  const go6 = (url, label, s) => `<a class="go6" href="${esc(url)}" data-sig="${s}"><i>${I.play}</i>${label}</a>`;
  const upgrade = (label, where, cls) => `<a class="btn ${cls || ''}" href="/pricing.html" data-upgrade="${where}" data-sig="upgrade:${where}">${label}</a>`;

  /* ---------- home ---------- */
  function statusBox() {
    const n = weekLessons(), flank = (icon, v, t, cls) => `<button type="button" class="flk ${cls || ''}" data-week>${icon}<b>${v}</b><small>${t}</small></button>`;
    return K.today(flank(I.fire, streak(), 'day streak', risk() ? 'risk' : 'hot'), flank(I.book, `${n}/${goal()}`, 'lessons'), planRow());
  }
  /* When they will finish, and whether they are keeping to it. */
  function planRow() {
    if (!F) return '';
    const g = schedule(planOf()), e = g.end, late = st.plan && g.gap < 0;
    const say = !st.plan ? ['Set a finish date', `${short(e)} at ${goal()} a week`] : [late ? `${plural(-g.gap, 'lesson')} behind` : g.gap > 0 ? `${plural(g.gap, 'lesson')} ahead` : 'On track', `Finish by ${short(e)}`];
    return `<a class="plan" href="#plan" data-goplan data-sig="plan-strip"><span class="due" aria-hidden="true"><small>${e.toLocaleDateString('en-US', { month: 'short' })}</small>${e.getDate()}</span><span><b class="${late ? 'late' : ''}">${say[0]}</b><small>${say[1]}</small></span>${I.right}</a>`;
  }
  const QT = { lessons: (n) => `Finish ${plural(n, 'lesson')}`, first_try: (n) => `Solve ${n} on the first try, no hints`, days: (n) => `Study on ${plural(n, 'day')}`, fix: (n) => (n === 1 ? 'Solve an exercise you missed' : `Solve ${n} exercises you missed`) };
  function weekSheet() {
    const s = S.stats || {}, fz = s.streak_freezes || 0, q = (S.quests && S.quests.items) || [];
    sheet(`<button type="button" class="x" data-close aria-label="Close">${I.x}</button><div class="sb"><h2>This week</h2>
      <div class="wkrow">${FLAME(!streak())}<span class="n">${streak()}</span><div>day streak<small>${risk() ? 'Solve one exercise today to keep it' : 'Best: ' + plural(s.longest_streak_days || 0, 'day')}</small></div></div>
      <div class="wkrow"><div>${fz ? `<b>${plural(fz, 'streak freeze')}</b> saved for a missed day` : 'No streak freeze saved yet'}<small>You earn one for every 7 days in a row, two at most.</small></div></div>
      <div class="goal">Lessons a week<div class="seg">${GOALS.map((g) => `<button type="button" data-goal="${g}" aria-pressed="${g === goal()}">${g}</button>`).join('')}</div></div>
      ${q.length ? `<div class="h"><h3>Weekly quests</h3><span>${plural(Math.max(1, Math.ceil((S.quests.ends * 1000 - Date.now()) / DAY)), 'day')} left</span></div>${q.map((x) => { const ok = x.progress >= x.target; return `<div class="quest${ok ? ' ok' : ''}"><span class="c">${ok ? I.ok : ''}</span><div>${QT[x.kind](x.target)}${ok ? '' : bar(x.progress, x.target)}</div><em>+${x.xp} XP</em></div>`; }).join('')}<p class="sub">All three earn another ${S.quests.all_xp} XP.</p>` : ''}</div>`, 'wksheet'); grow();
  }
  /* The next lesson. Its course runs down the left, and the picture is what the
     step they will land on shows, once that page has been read. */
  function nextCard() {
    if (!F) {
      const c = certOf(R.key);
      return K.feature({ label: 'Your route', title: 'You finished every lesson on this route', line: c.own ? 'Your certificate is ready to share.' : `Your certificate needs ${c.need}% of the graded checks. You have ${c.have}%.`,
        act: `${go6('/account-certificates.html', c.own ? 'See my certificate' : 'Check my certificate', 'certificate')}<button type="button" class="lnk" data-pick>Pick your next track</button>`, art: RSArt.svg(R.courses[R.courses.length - 1].id, { bare: 1 }) });
    }
    const { c, l, at } = F, i = l.n - 1, N = 6, from = Math.max(0, Math.min(i - 2, c.lessons.length - N)), n = l.steps.length || 1, k = Math.min(at, n - 1);
    const sell = !F.locked && R.lessons.some((x) => !isDone(x) && locked(x)), mins = Math.max(1, Math.round(l.min * (1 - k / n)));
    const rail = `<div class="rail"><a class="crs" href="/${c.landing}"><b>${esc(c.title)}</b></a><div class="rp">${bar(cDone(c), c.lessons.length, 'Lessons done in this course')}<small>${cDone(c)} of ${c.lessons.length}</small></div><ol class="tl" aria-label="Lessons in this course">${c.lessons.slice(from, from + N).map((x) => lessonRow(x, l)).join('')}</ol>${sell ? upgrade(`${I.lock}Unlock the full track`, 'status', 'gold') : ''}</div>`;
    return K.feature({ rail, label: 'Your next lesson', title: `<a href="${F.locked ? '/' + c.landing : href(l.slug)}" data-sig="slide">${esc(l.name)}</a>`, line: F.locked || !at ? esc(l.blurb || '') : '&nbsp;', art: K.art(l.title, c.id, { bare: 1 }),
      act: F.locked ? `<a class="go6" href="/pricing.html" data-upgrade="next" data-sig="upgrade:next"><i>${I.lock}</i>Unlock this lesson</a>${F.free ? `<a class="lnk" href="${href(F.free.slug)}" data-sig="free-lesson">Try a free lesson</a>` : ''}` : go6(href(l.slug), at ? 'Continue' : 'Start lesson', 'continue'),
      foot: `${n > 30 ? bar(F.locked ? 0 : k, n, 'Steps done in this lesson') : K.segs(n, (x) => (F.locked ? '' : x < k ? 'd' : x === k ? 'n' : ''))}<p><b>${F.locked ? 'Part of Pro' : at ? `Step ${k + 1} of ${n}` : plural(n, 'step')}</b><span>${mins} min${at && !F.locked ? ' left' : ''}</span></p>` });
  }
  function miniChart(cfg) {
    const D = (cfg.data || []).filter((p) => isFinite(p.y)); if (D.length < 3) return '';
    const xs = D.map((p, i) => (typeof p.x === 'number' ? p.x : i)), ys = D.map((p) => +p.y), g = (cfg.geoms || []).join();
    const x0 = Math.min(...xs), x1 = Math.max(...xs), bars = /bar|col|hist/.test(g), y0 = bars ? Math.min(0, ...ys) : Math.min(...ys), y1 = Math.max(...ys);
    const X = (v) => (6 + (288 * (v - x0)) / (x1 - x0 || 1)).toFixed(1), Y = (v) => (104 - (96 * (v - y0)) / (y1 - y0 || 1)).toFixed(1);
    const of = D.map((p) => p.fill || p.color || p.colour || p.group || ''), sets = [...new Set(of)], ink = (k) => ['var(--art-a)', 'var(--art-b)', 'var(--art-d)'][k % 3];
    let o = '';
    if (bars) { const w = Math.max(2, 230 / D.length); o = D.map((p, i) => `<rect x="${X(xs[i]) - w / 2}" y="${Y(ys[i])}" width="${w}" height="${104 - Y(ys[i])}" fill="var(--art-a)"/>`).join(''); }
    else if (/line|area|step/.test(g)) o = sets.map((s, k) => { const p = D.map((_, i) => (of[i] === s ? X(xs[i]) + ' ' + Y(ys[i]) : '')).filter(Boolean).join('L'); return `${sets.length > 1 ? '' : `<path d="M${p}L${X(x1)} 108L${X(x0)} 108Z" fill="var(--art-c)" opacity=".7"/>`}<path d="M${p}" fill="none" stroke="${ink(k)}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`; }).join('');
    else o = D.map((_, i) => `<circle cx="${X(xs[i])}" cy="${Y(ys[i])}" r="3" fill="${ink(sets.indexOf(of[i]))}"/>`).join('');
    return `<svg viewBox="0 0 300 112" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
  }
  function fillSlide() {
    const art = $('ft-art'), line = $('ft-line'); if (!art || !F || F.locked) return;
    const { l, at } = F, blurb = () => { if (at) line.textContent = l.blurb || ''; };
    loadPage(l.slug).then((doc) => {
      if (!F || F.l !== l) return;
      const steps = doc.querySelectorAll('.lesson-step'), s = steps[Math.min(at, l.steps.length - 1)], h = s && s.querySelector('h2');
      if (!h) return blurb();                          // a Pro page arrives without its later steps
      if (at) line.textContent = h.textContent.trim();
      const quiz = s.querySelector('.lesson-opt-tx'), pre = [...s.querySelectorAll('pre,textarea')].find((x) => x.textContent.trim()), img = s.querySelector('img[src*="www/"]'), w = s.querySelector('[data-widget-type="chart-plotter"]');
      let v = '';
      if (img) v = `<img src="${esc(img.getAttribute('src').replace(/^\/?www\//, '/www/'))}" alt="">`;
      else if (w) { try { v = miniChart(JSON.parse(w.dataset.widgetConfig)); } catch (e) { v = ''; } }
      else if (pre && !quiz) v = `<pre>${esc(pre.textContent.trim().split('\n').slice(0, 7).join('\n'))}</pre>`;
      if (v) art.innerHTML = `<span class="pg">${v}</span>`;
    }).catch(blurb);
  }
  /* The daily habit beside the lessons: play, look back, a short lesson, R. */
  function doors() {
    const d = due(), tasks = ((S.daily && S.daily.tasks) || []).filter((t) => !t.done), h = hub(), m = mailNext(), q = (S.quests && S.quests.items) || [], qd = q.filter((x) => x.progress >= x.target).length, o = [];
    const nx = h && banks[R.key] && K.nextSet(banks[R.key].levels, ((S.play && S.play.sets) || {})[R.key] || {});
    const door = (tag, attrs, pic, name, line, big) => `<${tag} class="card door${big ? ' big' : ''}" ${attrs}><span class="p">${K.pic(pic)}</span><span class="b"><b>${name}</b><small>${line}</small></span>${big ? `<i>${I.play}</i>` : ''}</${tag}>`;
    if (h) o.push(door('a', `href="${h}#play" data-sig="play"`, nx ? nx.game : 'draw', nx ? nx.name : 'Surprise Mix', nx ? `Next game, level ${nx.level + 1}` : 'A bit of everything', 1));
    if (d.length) o.push(door('button', `type="button" data-review="${d[0].slug}" data-sig="review"`, 'memory', K.NAMES.memory, `${plural(d.length, 'question')} to revisit`));
    else if (h) o.push(door('a', `href="${h}#talk" data-sig="talk"`, 'talk', K.NAMES.talk, 'A short mock interview'));
    if (m) o.push(door('a', 'href="#emails" data-gomail data-sig="email-lesson"', 'mail', 'Daily Lesson', m.closes_at ? `<span data-ends="${m.closes_at}">${leftShort(m.closes_at)}</span> left to open it` : `New ${since(m.sent_at).toLowerCase()}`));
    if (tasks.length) o.push(door('a', 'href="#practice" data-gopractice data-sig="code"', 'code', 'R Warm-up', `${plural(tasks.length, 'exercise')} for today`));
    if (o.length < 3) o.push(door('a', 'href="/exercises/" data-sig="code"', tasks.length ? 'finish' : 'code', 'Exercise Sets', 'Pick a topic and solve'));
    return `<section class="today2" aria-label="Practice"><div class="rh"><h2>Practice</h2>${q.length ? `<button type="button" class="qs" data-week>${q.map((_, i) => `<i class="${i < qd ? 'on' : ''}"></i>`).join('')}${qd} of ${q.length} quests</button>` : ''}${h ? `<a class="lnk" href="${h}" aria-label="All ${esc(R.T.name)} practice">See all</a>` : ''}</div><div class="doors n${o.length}">${o.join('')}</div></section>`;
  }

  /* ---------- Flashback: a question out of a lesson they finished ----------
     Spaced: right answers push the lesson out 3, 7, 16, 35, then 90 days, a
     wrong one brings it back tomorrow. The question is read from the lesson
     page itself, so there is no second question bank to maintain. */
  const skip = new Set();
  const bySlug = (s) => { for (const c of all) for (const l of c.lessons) if (l.slug === s) return l; return null; };
  function due() {
    return K.due(done, st.recall, (s) => { const l = !skip.has(s) && bySlug(s); return l && l.steps.includes('q'); }).map(bySlug);
  }
  function askRecall(box, l) {
    const tries = l ? [l] : due().slice(0, 4), next = () => {
      const x = tries.shift();
      if (!x) { box.innerHTML = '<div><h2>${K.NAMES.memory}</h2><p class="sub">Nothing to review right now. Questions from the lessons you finish come back here after a few days.</p></div>'; return; }
      loadPage(x.slug).then((doc) => {
        const qs = readQuiz(doc); if (!qs.length) { skip.add(x.slug); return next(); }
        const row = (st.recall || {})[x.slug] || [0, 0, 0], z = qs[row[2] % qs.length];
        box.dataset.slug = x.slug; box._z = z; box._row = row;
        box.innerHTML = `<div><h2>${K.NAMES.memory}</h2><p class="sub">From <a class="lnk" href="${href(x.slug)}">${esc(x.name)}</a>${done[x.slug] ? ', finished ' + since(done[x.slug]).toLowerCase() : ''}</p><p class="q">${z.q}</p></div><div class="opts2">${z.opts.map((o, i) => `<button type="button" class="opt" data-opt="${esc(o.i)}"><i>${'ABCDEF'[i]}</i><span>${o.t}</span></button>`).join('')}</div>`;
      }).catch(() => { skip.add(x.slug); next(); });
    };
    next();
  }
  function answer(btn) {
    const box = btn.closest('.recall'), z = box._z, ok = btn.dataset.opt === z.ok, slug = box.dataset.slug;
    box.querySelectorAll('.opt').forEach((o) => { o.disabled = true; if (o.dataset.opt === z.ok) o.classList.add('ok'); else if (o === btn) o.classList.add('no'); });
    const row = K.nextRecall(box._row, ok);
    quiet(post('/api/me/play', { track: R ? R.key : 'foundations', game: 'memory', right: ok ? 1 : 0, asked: 1, best: 0 }).then((r) => { if (r.play) { S.play = r.play; drawXp(); } }));
    st.recall = { ...st.recall, [slug]: row }; quiet(post('/api/me/learn', { recall: { [slug]: row } })); sig('dash_click', 'recall:' + (ok ? 'right' : 'wrong'));
    const more = due().length;
    box.firstElementChild.insertAdjacentHTML('beforeend', `<div class="fb" role="status"><b>${ok ? 'Right.' : 'Not this time.'}</b> ${ok ? z.yes : z.no}${ok ? ' <span class="xpn">+2 XP</span>' : ''}<div class="act"><span class="sub">Back ${ok ? 'in ' + K.GAPS[row[0]] + ' days' : 'tomorrow'}.</span>${more ? `<button type="button" class="lnk" data-recall>Another one (${more} due)</button>` : ''}</div></div>`);
  }

  /* ---------- the route ---------- */
  function courseTile(c) {
    const n = c.lessons.length, d = cDone(c), cur = F && F.c === c, free = c.lessons.filter((l) => !locked(l)).length, known = (st.known || []).includes(c.id), mins = c.lessons.reduce((a, l) => a + l.min, 0);
    let tag = '', meta = `${plural(n, 'lesson')}, ${len(mins)}`, foot = 'Not started', cls = '';
    if (d === n) { cls = ' done'; meta = known ? 'You know this' : lastAt(c) ? 'Finished ' + short(new Date(lastAt(c) * 1000)) : 'Finished'; foot = `<span class="lnk">Review</span>`; }
    else if (cur) { cls = ' now'; foot = bar(d, n) + pct(d, n) + '%'; }
    else if (d) { tag = '<span class="tag o">In progress</span>'; foot = bar(d, n) + pct(d, n) + '%'; }
    else if (free < n) foot = I.lock + (free ? ` ${free} free, ${n - free} with Pro` : ' With Pro');
    return `<button type="button" class="card cc${cls}" data-course="${c.id}"><span class="p cov">${cover(c)}${tag}${d === n ? `<span class="ok">${I.ok}</span>` : ''}</span><span class="b"><b>${esc(c.title)}</b><small>${meta}</small><span class="f">${foot}</span></span></button>`;
  }
  function routeView() {
    const here = F ? F.stage : -1, ct = certOf(R.key);
    const stages = R.stages.map((s, i) => {
      const d = s.courses.filter(full).length, past = d === s.courses.length, begun = !past && s.courses.some(cDone), open = i === here || (here < 0 && i === 0), n = s.courses.length;
      return `<div class="stage${past ? ' past' : ''}${i === here ? ' here' : ''}${open ? '' : ' shut'}"><span class="sn">${past ? I.ok : i + 1}</span><div class="sh"><div><h3>${esc(s.title)}${i === here ? ' <span class="tag g">You are here</span>' : ''}</h3><p>${esc(s.line)}</p></div><p class="sm"><b>${past ? 'Done' : len(s.courses.reduce((a, c) => a + left(c), 0)) + (begun ? ' left' : '')}</b>${begun ? `${d} of ${n} courses` : plural(n, 'course')}</p></div>
        <div class="thumbs">${s.courses.map((c) => `<button type="button" class="tile" data-course="${c.id}" title="${esc(c.title)}" aria-label="${esc(c.title)}">${RSArt.svg(c.id, { sm: 1 })}</button>`).join('')}<button type="button" class="more" data-open aria-label="Show the courses in ${esc(s.title)}">${I.down}</button></div><div class="cards${n === 4 ? ' four' : ''}">${s.courses.map(courseTile).join('')}</div></div>`;
    }).join('');
    return `<section class="route" aria-label="Your route"><div class="rh"><h2>Your route to ${esc(R.T.name)}</h2><div class="rpg">${bar(R.done, R.lessons.length, 'Lessons done on this route')}<span>${R.done} of ${R.lessons.length} lessons</span></div></div>${stages}
      <div class="stage end"><span class="sn">${I.seal}</span><div class="sh"><div><h3>${ct.own ? 'You are certified' : 'Get certified'}</h3><p>${esc((ct.t && ct.t.name) || R.T.name + ' certificate')}</p></div>${ct.own ? `<a class="btn" href="${esc(ct.own.verify_url || '/account-certificates.html')}">View and share</a>` : ct.t && ct.t.claimable ? '<a class="btn" href="/account-certificates.html">Claim it</a>' : `<p class="sm"><b>${ct.have}%</b>${ct.need}% needed</p>`}</div>${ct.own ? '' : bar(ct.have, ct.need, 'Checks passed')}</div></section>`;
  }
  /* The switcher under the greeting. It is the only way to change track on the
     page: a second link beside the route title and a list of the other tracks
     at the foot said the same thing twice more. */
  function trackMenu() {
    return `<h3>Switch track</h3>${ORDER.map((k) => { const cs = all.filter((c) => c.key === k), n = cs.reduce((a, c) => a + c.lessons.length, 0), d = cs.reduce((a, c) => a + cDone(c), 0), fr = cs.reduce((a, c) => a + c.lessons.filter((l) => !locked(l)).length, 0), on = R && k === R.key; return `<button type="button" class="ti" ${on ? 'aria-current="true"' : `data-track="${k}"`}><span class="tile">${RSArt.svg(FACE[k], { sm: 1 })}</span><span><b>${TRACKS[k].name}</b><small>${d ? `${d} of ${n} lessons` : fr < n ? `${fr} free lessons` : `${n} lessons`}</small></span>${on ? I.ok : ''}</button>`; }).join('')}<button type="button" class="lnk" data-pick>Change my R level</button>`;
  }
  function picker() {
    const chosen = TRACKS[st.track] ? st.track : null;
    return `<form class="card pad pick" data-form><h2>${picking ? 'What are you here for?' : 'Two questions, then your first lesson'}</h2>
      <fieldset><legend>What do you want to do with R?</legend><div class="optg">${ORDER.slice(0, 5).map((k) => `<label><input type="radio" name="track" value="${k}" required${chosen === k ? ' checked' : ''}><span class="p cov">${RSArt.svg(FACE[k])}</span><span class="x"><b>${TRACKS[k].ask}</b><small>${TRACKS[k].goal}</small></span></label>`).join('')}</div></fieldset>
      <fieldset><legend>How much R do you know?</legend><div class="optg three">${LEVELS.map(([v, t, s]) => `<label><input type="radio" name="level" value="${v}" required${st.level === v ? ' checked' : ''}><span class="x"><b>${t}</b><small>${s}</small></span></label>`).join('')}</div></fieldset>
      <div class="act"><button class="go6" type="submit"><i>${I.play}</i>Show my route</button>${picking ? '<button type="button" class="lnk" data-cancel>Cancel</button>' : ''}</div><p class="err" role="alert" hidden></p></form>`;
  }
  function optinCard() {
    const o = S.optin; if (!o || !o.decided || o.nurture) return '';
    try { if (Date.now() - (+localStorage.getItem('rsc-optin-dismiss') || 0) < 14 * DAY) return ''; } catch (e) { return ''; }
    return '<div class="card optin"><div><b>A short lesson in your inbox each morning</b><span class="sub">Free, and kept in your Daily lessons tab.</span></div><div><button type="button" class="btn line" data-optin>Send me the lessons</button><button type="button" class="lnk" data-optin-no>Not now</button></div></div>';
  }
  const drawHome = () => { $('view-home').innerHTML = !R || picking ? picker() : `<div class="duo">${nextCard()}${statusBox()}</div>${doors()}${optinCard()}${routeView()}`; const w = $('dh-wk'); if (w) { const d = studyDays(); RSDaily.week(w, (k) => d[k]); } RSDaily.paint(); };

  /* ---------- my plan ---------- */
  const DEFAULT_DAYS = [0, 1, 2, 3, 4];
  /* Every lesson not yet done when the plan began gets a day: the weekly goal
     spread over the chosen weekdays, in route order. Fixed by the start date,
     so finishing late shows as late instead of quietly moving the dates. */
  function schedule(plan) {
    const t0 = day(plan.start) - DAY / 2, g = goal(), k = plan.days.length, items = [];
    const list = R.lessons.filter((l) => !(st.known || []).includes(l.c.id) && !(l.slug in done && done[l.slug] * 1000 < t0));
    for (let d = day(plan.start), i = 0, n = 0; i < list.length && n < 1500; d = plus(d, 1), n++) {
      const j = plan.days.indexOf(wd(d)); if (j < 0) continue;
      for (let q = Math.floor(((j + 1) * g) / k) - Math.floor((j * g) / k); q > 0 && i < list.length; q--) items.push({ l: list[i++], d: new Date(d) });
    }
    const courses = [];
    items.forEach((x) => { let c = courses.find((y) => y.c === x.l.c); if (!c) courses.push((c = { c: x.l.c, from: x.d, n: 0, got: 0 })); c.to = x.d; c.n++; if (isDone(x.l)) c.got++; });
    const want = items.filter((x) => x.d < plus(TODAY, 0)).length, got = items.filter((x) => isDone(x.l)).length;
    return { items, courses, end: items.length ? items[items.length - 1].d : TODAY, gap: got - want };
  }
  const planOf = () => st.plan || { start: iso(TODAY), days: DEFAULT_DAYS, own: [] };
  function planSet(p, live) {
    return `<div class="set"><div><span>Lessons a week</span><div class="seg">${GOALS.map((g) => `<button type="button" data-goal="${g}" aria-pressed="${g === goal()}">${g}</button>`).join('')}</div></div><div><span>Study days</span><div class="seg">${MON.map((d, i) => `<button type="button" data-day="${i}" aria-pressed="${p.days.includes(i)}">${d}</button>`).join('')}</div></div>${live ? `<div><span>Remind me at</span><div class="seg"><input type="time" id="dh-time" value="18:00" aria-label="Study time"><button type="button" class="btn line" data-ics>${I.cal}Add to my calendar</button></div></div>` : ''}</div>`;
  }
  function gantt(s, plan) {
    const a = plus(day(plan.start), -wd(day(plan.start))), end = [s.end, ...plan.own.map((m) => day(m.due))].reduce((x, y) => (y > x ? y : x)), span = Math.max(14, Math.round((end - a) / DAY) + 4), X = (d) => ((noon(d) - a) / DAY / span) * 100;
    const step = Math.max(1, Math.ceil(span / 7 / 9)) * 7, ticks = [];
    for (let n = 0; n < span - 3; n += step) if (Math.abs(X(plus(a, n)) - X(TODAY)) > 5) ticks.push(`<span style="left:${X(plus(a, n)).toFixed(2)}%">${short(plus(a, n))}</span>`);
    const now = X(TODAY) >= 0 && X(TODAY) <= 100 ? `<span class="today" style="left:${X(TODAY).toFixed(2)}%">@</span>` : '';
    const rows = s.courses.map((x) => { const l = X(x.from), w = X(plus(x.to, 1)) - l, late = x.got < x.n && x.to < plus(TODAY, 0); return `<div class="lb">${tile(x.c)}<span>${esc(x.c.title)}</span></div><div class="lane" title="${esc(x.c.title)}: ${short(x.from)} to ${short(x.to)}, ${x.got} of ${x.n} done"><span class="gb${late ? ' late' : ''}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%"><i style="width:${pct(x.got, x.n)}%"></i></span><span class="gm" style="left:${(l + w).toFixed(2)}%"></span>${now.replace('@', '')}</div>`; }).join('');
    const own = plan.own.length ? `<div class="lb">Your own milestones</div><div class="lane">${plan.own.map((m) => `<span class="gm own" style="left:${X(day(m.due)).toFixed(2)}%" title="${esc(m.text)}, ${short(day(m.due))}"></span>`).join('')}${now.replace('@', '')}</div>` : '';
    return `<div class="gwrap"><div class="gantt"><div class="ax"></div><div class="ax">${ticks.join('')}${now.replace('@', '<b>Today</b>')}</div>${rows}${own}</div></div>`;
  }
  function drawPlan() {
    const v = $('view-plan');
    if (!R) { v.innerHTML = '<div class="card pad"><div class="phead"><div><h2>Pick a track to get a plan</h2><p class="sub">Your plan sets a day for every lesson and a finish date for every course.</p></div><button type="button" class="btn" data-pick>Pick a track</button></div></div>'; return; }
    const live = !!st.plan, p = planOf(), s = schedule(p), rest = s.items.filter((x) => !isDone(x.l)), mins = rest.reduce((a, x) => a + x.l.min, 0);
    if (!rest.length) { v.innerHTML = `<div class="card pad"><div class="phead"><div><h2>${esc(R.T.name)} is finished</h2><p class="sub">Pick your next track and plan that one.</p></div><button type="button" class="btn" data-pick>Change track</button></div></div>`; return; }
    const word = s.gap < 0 ? `<span class="state down">${plural(-s.gap, 'lesson')} behind</span>` : s.gap > 0 ? `<span class="state up">${plural(s.gap, 'lesson')} ahead</span>` : '<span class="state up">On track</span>';
    const head = `<div class="phead"><div><h2>${live ? 'Finish' : 'You could finish'} ${esc(R.T.name)} by ${long(s.end)}</h2><p class="sub">${plural(rest.length, 'lesson')} left, about ${len(mins)}.${live ? ` ${word}.` : ' Choose your pace, then start.'}</p></div>${live ? (s.gap < 0 ? '<button type="button" class="btn" data-replan>Re-plan from today</button>' : '') : `<button type="button" class="go6" data-startplan><i>${I.play}</i>Start this plan</button>`}</div>${planSet(p, live)}`;
    const wkEnd = plus(MONDAY, 6), week = s.items.filter((x) => (x.d >= MONDAY && x.d <= wkEnd) || (x.d < MONDAY && !isDone(x.l))).slice(0, 12);
    const ms = [...s.courses.map((x) => ({ at: x.to, html: `<b>Finish ${esc(x.c.title)}</b><small>${x.got === x.n ? 'Done' : plural(x.n - x.got, 'lesson') + ' left, about ' + len(left(x.c))}`, ok: x.got === x.n })), ...p.own.map((m) => ({ at: day(m.due), html: `<label><input type="checkbox" data-own="${esc(m.id)}"${m.done ? ' checked' : ''}><b>${esc(m.text)}</b></label><small>Your milestone`, ok: m.done, x: m.id }))].sort((a, b) => a.at - b.at);
    const msRow = (m) => { const late = !m.ok && m.at < plus(TODAY, 0); return `<li class="${m.ok ? 'd' : late ? 'late' : ''}"><i></i><time>${short(m.at)}</time><div>${m.html}${late ? ', overdue' : ''}</small></div>${m.x ? `<button type="button" class="x2" data-ownx="${esc(m.x)}" aria-label="Remove this milestone">${I.x}</button>` : ''}</li>`; };
    const firstOpen = ms.findIndex((m) => !m.ok), shown = ms.slice(Math.max(0, firstOpen - 1), Math.max(0, firstOpen - 1) + 6), hid = ms.length - shown.length;
    const add = all.filter((c) => c.key !== R.key && !R.courses.includes(c) && !full(c));
    v.innerHTML = `<div class="card pad">${head}
      <div class="sec"><div class="h"><h2>Your timeline</h2><span>Filled: done so far. Diamond: course finished.</span></div>${gantt(s, p)}</div>
      <div class="sec pcols"><div><div class="h"><h2>This week</h2><span>${weekLessons()} of ${goal()} lessons done</span></div><ol class="wl">${week.map((x) => `<li class="${isDone(x.l) ? 'd' : x.d < plus(TODAY, 0) ? 'late' : ''}"><a href="${href(x.l.slug)}" data-sig="plan-lesson"><time>${x.d < MONDAY ? short(x.d) : MON[wd(x.d)]}</time><span class="t" title="${esc(x.l.title)}">${esc(x.l.name)}</span><small class="sub">${isDone(x.l) ? I.ok + ' Done' : x.d < plus(TODAY, 0) ? 'Overdue' : locked(x.l) ? 'Pro' : x.l.min + ' min'}</small></a></li>`).join('') || '<li class="sub">Nothing planned for the rest of this week.</li>'}</ol></div>
      <div><div class="h"><h2>Milestones</h2>${hid > 0 ? `<button type="button" class="lnk" data-allms>Show all ${ms.length}</button>` : ''}</div><ol class="ms" id="dh-ms">${shown.map(msRow).join('')}</ol>
      ${live ? `<form class="frm" data-ownform><input type="text" name="text" maxlength="120" placeholder="Add your own, like a project" aria-label="Milestone" required><input type="date" name="due" min="${iso(TODAY)}" aria-label="Due date" required><button class="btn line">Add</button></form>` : ''}</div></div>
      ${live ? `<div class="sec"><div class="h"><h2>Add a course from another track</h2></div><form class="frm" data-extraform><select name="id" aria-label="Course">${ORDER.filter((k) => k !== R.key).map((k) => `<optgroup label="${TRACKS[k].name}">${add.filter((c) => c.key === k).map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn line">Add to my route</button></form>${(st.extra || []).map((id) => C[id]).filter(Boolean).map((c) => `<p class="sub" style="margin-top:10px">${esc(c.title)} <button type="button" class="x2" data-extrax="${c.id}" aria-label="Remove ${esc(c.title)}">${I.x}</button></p>`).join('')}</div>` : ''}</div>`;
    v._ms = ms.map(msRow);
  }
  /* A repeating calendar entry for the study days, in their local time. */
  function ics() {
    const p = planOf(), t = ($('dh-time').value || '18:00').replace(':', ''), end = schedule(p).end, z = (d) => iso(d).replace(/-/g, '');
    let d = TODAY; while (!p.days.includes(wd(d))) d = plus(d, 1);
    const fin = String(Math.min(2359, +t + 30 + (+t % 100 >= 30 ? 40 : 0))).padStart(4, '0');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//r-statistics.co//Study plan//EN', 'BEGIN:VEVENT', `UID:plan-${p.start}@r-statistics.co`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${z(d)}T${t}00`, `DTEND:${z(d)}T${fin}00`, `RRULE:FREQ=WEEKLY;BYDAY=${p.days.map((i) => 'MO,TU,WE,TH,FR,SA,SU'.split(',')[i]).join()};UNTIL=${z(end)}T235959`, `SUMMARY:R lesson: ${R.T.name}`, 'URL:https://r-statistics.co/dashboard.html', 'DESCRIPTION:Your next lesson is at https://r-statistics.co/dashboard.html', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'r-study-plan.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- practice ---------- */
  const ring = (a, b) => `<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${pct(a, b)} 100"/><text x="22" y="26.500" text-anchor="middle">${pct(a, b)}%</text></svg>`;
  const hubName = (s) => { const x = String(s).replace(/\.html$/, '').replace(/-in-R$/, '').replace(/-/g, ' '); return /^[a-z]+ [a-z]/.test(x) && !/^(dplyr|ggplot2|stringr|purrr|tidyr) /.test(x) ? x[0].toUpperCase() + x.slice(1) : x; };
  function drawPractice() {
    const d = S.daily || {}, tasks = d.tasks || [], A = S.activity || {}, un = A.unfinished || [], sp = A.spree || { current: 0, best: 0 }, days = A.days || {}, dl = due();
    const hubs = Object.entries((S.hubs && S.hubs.hubs) || {}).filter(([, h]) => h.total && h.done < h.total).sort((a, b) => b[1].last_at - a[1].last_at).slice(0, 4);
    const today = tasks.length ? `<div class="h"><h2>R Warm-up</h2><span>${tasks.filter((t) => t.done).length} of ${tasks.length} done today. Finish all for <span class="xpn">+${d.bonus_xp} XP</span></span></div><div class="three">${tasks.map((t) => `<div class="task"><div class="u"><span>${esc(t.difficulty[0].toUpperCase() + t.difficulty.slice(1))}</span><span class="xpn">+${XP[t.difficulty] || 10} XP</span></div><b>${esc(hubName(t.hub))}</b><small>${esc(t.reason[0].toUpperCase() + t.reason.slice(1))}</small>${t.done ? `<span class="dn">${I.ok}Done</span>` : `<a class="btn" href="${esc(t.href || href(t.hub))}?studio=1#${esc(t.exercise_id || '')}" data-sig="daily">Solve it</a>`}</div>`).join('')}</div>` : '';
    const unRow = (u) => { const l = u.lesson && bySlug(u.hub); return `<div class="row">${l ? tile(l.c) : `<span class="tile" style="font-size:20px;color:var(--green)">${I.code}</span>`}<div><b>${esc(l ? 'A check in ' + l.name : u.title || hubName(u.hub))}</b><small>${l ? esc(l.c.title) : esc(hubName(u.hub)) + (u.num ? ' ' + u.num : '')}, ${plural(u.tries, 'try', 'tries')} so far</small></div><a class="btn line" href="${href(u.hub)}${l ? '' : '?studio=1#' + esc(u.id)}" data-sig="unfinished">Try again</a></div>`; };
    const hubRow = ([k, h]) => `<div class="row">${ring(h.done, h.total)}<div><b>${esc(hubName(k))}</b><small>${h.done} of ${h.total} solved${h.next ? ', next: ' + esc(h.next.title || h.next.num) : ''}</small></div><a class="btn line" href="/${k}.html?studio=1${h.next ? '#' + esc(h.next.id) : ''}" data-sig="hub">Resume</a></div>`;
    const revRow = (l) => `<div class="row">${tile(l.c)}<div><b>${esc(l.name)}</b><small>${done[l.slug] ? 'Finished ' + since(done[l.slug]).toLowerCase() : 'Due for review'}</small></div><button type="button" class="btn line" data-review="${l.slug}">Review</button></div>`;
    const wk = MON.map((_, i) => days[iso(plus(MONDAY, i))] || 0), max = Math.max(5, ...wk), rd = S.reading && S.reading.items && S.reading.items[0];
    const sec = (t, note, html) => (html ? `<div class="sec"><div class="h"><h2>${t}</h2><span>${note}</span></div>${html}</div>` : '');
    const main = sec('Worth another try', 'Started, not solved yet', un.slice(0, 4).map(unRow).join('')) + sec(K.NAMES.memory, `${plural(dl.length, 'lesson')} to revisit`, dl.slice(0, 4).map(revRow).join('')) + sec('Exercise sets in progress', '<a class="lnk" href="/exercises/">All exercises</a>', hubs.map(hubRow).join(''));
    $('view-practice').innerHTML = `${hub() ? `<a class="card hubrow" href="${hub()}" data-sig="hub-row"><span class="p">${['draw', 'match', 'shift', 'talk'].map(K.pic).join('')}</span><span><b>${esc(R.T.name)} practice</b><small>Games, mock interviews and R exercises, from easy to expert</small></span><i>${I.play}</i></a>` : ''}<div class="card pad">${today}<div class="two"><div>${main || '<div class="sec"><div class="h"><h2>Nothing waiting</h2></div><p class="sub">Exercises you miss and lessons due for review show up here. <a class="lnk" href="/exercises/">Browse the exercises</a></p></div>'}</div><div>
      <div class="sec"><div class="h"><h2>First-try streak</h2></div><div class="spree"><b>${sp.current}</b><span>solved in a row on the first try, with no hint. Your best is ${sp.best}.</span></div><div class="dots">${Array.from({ length: 10 }, (_, i) => `<i class="${i < sp.current ? 'on' : ''}"></i>`).join('')}</div></div>
      <div class="sec"><div class="h"><h2>Solved this week</h2><span>${fmt(wk.reduce((a, b) => a + b, 0))} in all</span></div><div class="bars">${wk.map((n, i) => `<div class="${n ? '' : 'z'}" title="${FULL[i]}: ${n}"><em>${n}</em><i style="height:${Math.max(4, Math.round((n / max) * 88))}px"></i>${MON[i]}</div>`).join('')}</div></div>
      ${rd ? `<div class="sec"><div class="h"><h2>Still reading</h2></div><p><a class="lnk" href="${href(rd.slug.replace(/\.html$/, ''))}">${esc(S.titles[rd.slug.replace(/\.html$/, '')] || hubName(rd.slug))}</a></p><p class="sub">${Math.round(rd.scroll_pct || 0)}% read${rd.last_section ? ', last at ' + esc(rd.last_section) : ''}</p></div>` : ''}
    </div></div></div>`;
  }

  /* ---------- achievements ---------- */
  const TIERS = [['Bronze', '#a96f35'], ['Silver', '#8894a3'], ['Gold', '#cf9f2f'], ['Platinum', '#3f9896'], ['Diamond', '#5d6fdc']];
  function heat() {
    const d = studyDays(), start = plus(MONDAY, -52 * 7); let cells = '', mo = '', last = -1;
    for (let w = 0; w < 53; w++) {
      const t = plus(start, w * 7);
      if (t.getMonth() !== last && t.getDate() <= 7 && w < 51) { mo += `<span style="left:${((w / 53) * 100).toFixed(2)}%">${t.toLocaleDateString('en-US', { month: 'short' })}</span>`; } last = t.getMonth();
      for (let i = 0; i < 7; i++) { const x = plus(t, i), n = d[iso(x)] || 0; cells += `<i class="${x > plus(TODAY, 0) ? 'off' : n ? 'l' + (n > 9 ? 4 : n > 5 ? 3 : n > 2 ? 2 : 1) : ''}" title="${short(x)}${n ? ': ' + n : ''}"></i>`; }
    }
    return `<div class="heat"><div class="mo">${mo}</div><div class="g">${cells}</div></div><div class="lg">Less <i></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> More</div>`;
  }
  function tiers(name, icon, v, steps, say) {
    const got = steps.filter((s) => v >= s).length, nx = steps[got];
    return `<div><h3>${name}</h3><p>${nx == null ? 'Every tier earned.' : `${say(nx)} for ${TIERS[got][0]}. You have ${fmt(v)}.`}</p><div class="coins">${TIERS.map(([t, c], i) => `<span class="${i < got ? 'on' : i === got ? 'nx' : ''}" title="${t}: ${steps[i]}"${i < got ? ` style="background:${c}"` : ''}>${icon}</span>`).join('')}</div>${nx == null ? '' : bar(v, nx)}</div>`;
  }
  function drawRecord() {
    const s = S.stats || {}, lv = R && level(), rk = rank(), n = Object.keys(done).filter(bySlug).length, m = S.shelf && S.shelf.milestones, A = S.activity || {}, q = s.quality || {}, me = (S.me && S.me.user) || {}, pr = S.profile || {};
    const certs = ((S.certs && S.certs.items) || []).filter((c) => c.status !== 'revoked'), badges = (S.shelf && S.shelf.badges) || [], names = {}; ((S.cat && S.cat.courses) || []).forEach((c) => { names[c.id] = c.title; });
    const need = (r) => [r.xp && fmt(r.xp) + ' XP', r.solved && r.solved + ' solved', r.certs && plural(r.certs, 'certificate')].filter(Boolean).join(r.name === 'Apprentice' ? ' or ' : ', ') || 'Where everyone starts';
    const can = Object.entries(done).sort((a, b) => b[1] - a[1]).map(([k]) => bySlug(k)).filter((l) => l && !l.quiz && l.blurb);
    $('view-record').innerHTML = `<div class="card pad"><div class="rank">${emblem(rk.index + 1, 104, RANKC[rk.name])}<div><h2>${esc(rk.name)}</h2><p class="sub">${rk.next ? esc(rk.next.line) : `${fmt(s.total_xp)} XP`}, every track counted</p>${lv ? `${bar(lv.into, lv.need)}<p class="sub">Level ${lv.n} of ${lv.of} in ${esc(R.T.name)}${lv.top ? '' : `, ${fmt(lv.need - lv.into)} XP to the next`}</p>` : ''}<p style="margin-top:8px">${plural(n, 'lesson')} finished, ${plural(s.solved || 0, 'exercise')} solved, ${fmt(q.unaided || 0)} of them with no hint${me.created_at ? `. Joined ${short(new Date(me.created_at * 1000))}, ${new Date(me.created_at * 1000).getFullYear()}` : ''}</p></div></div>
      <div class="ladder">${rk.ladder.map((r, i) => `<div class="${i === rk.index ? 'me' : i > rk.index ? 'no' : ''}">${emblem(i + 1, 44, RANKC[r.name])}<b>${esc(r.name)}</b><small>${need(r)}</small></div>`).join('')}</div>
      <div class="sec two"><div><div class="h"><h2>Your study days</h2><span>Last 12 months</span></div>${heat()}
        <div class="sec"><div class="h"><h2>Achievements</h2><span>Bronze, Silver, Gold, Platinum, Diamond</span></div><div class="tracks">
          ${tiers('Streak', I.fire, s.longest_streak_days || 0, [7, 14, 30, 60, 100], (x) => `Study ${x} days in a row`)}${tiers('Lessons', I.book, n, [5, 25, 75, 200, 400], (x) => `Finish ${x} lessons`)}${tiers('Sharpshooter', I.target, (A.spree && A.spree.best) || 0, [3, 5, 10, 20, 40], (x) => `Solve ${x} in a row on the first try`)}
          ${tiers('Problem solver', I.code, s.solved || 0, [10, 50, 150, 400, 1000], (x) => `Solve ${fmt(x)} exercises`)}${tiers('Courses', I.cap, all.filter(full).length, [1, 3, 8, 15, 30], (x) => `Finish ${plural(x, 'course')}`)}${tiers('Certificates', I.seal, certs.length, [1, 2, 3, 4, 5], (x) => `Earn ${plural(x, 'certificate')}`)}</div></div>
        ${m && (m.earned.length || m.next) ? `<div class="sec"><div class="h"><h2>Milestones</h2><span>${m.earned.length} of ${m.total}${m.next ? `. Next: ${esc(m.next.name)}, ${m.next.left} more ${esc(m.next.unit)}` : ''}</span></div><div class="gems">${m.earned.map((b) => `<span title="${esc(b.blurb)}">${b.art}${esc(b.name)}</span>`).join('')}</div></div>` : ''}</div>
      <div><div class="h"><h2>What you can do now</h2></div>${can.length ? `<ul class="cando">${can.slice(0, 6).map((l) => `<li>${I.ok}<a href="${href(l.slug)}">${esc(l.blurb)}</a></li>`).join('')}</ul>` : '<p class="sub">Every lesson you finish adds a line here.</p>'}
        <div class="sec"><div class="h"><h2>Certificates</h2><a class="lnk" href="/account-certificates.html">All</a></div>${certs.map((c) => `<div class="crt">${CERT}<div><b>${esc(c.track_name)}</b><small>${short(new Date(c.issued_at * 1000))}${c.score != null ? ', ' + c.score + '%' : ''}</small><a href="${esc(c.verify_url)}">View</a>${c.linkedin ? `<a href="${esc(c.linkedin)}" target="_blank" rel="noopener">Add to LinkedIn</a>` : ''}</div></div>`).join('')}${badges.map((b) => `<div class="crt"><span class="tile">${I.seal}</span><div><b>${esc(names[b.badge] || hubName(b.badge))}</b><small>Mini course badge, ${short(new Date(b.earned_at * 1000))}</small><a href="/badge/${esc(b.public_id)}">View</a></div></div>`).join('')}${certs.length || badges.length ? '' : '<p class="sub">Pass 80% of a track’s graded checks to earn its certificate.</p>'}</div>
        ${pr.handle ? `<div class="sec"><div class="h"><h2>Your public profile</h2><span>${pr.public ? 'Public' : 'Hidden'}</span></div><p class="sub">${pr.public ? 'Your rank, certificates and study days on one page you can put on your resume. Your email never shows.' : 'Only you can see your progress.'}</p><span class="url">r-statistics.co/u/${esc(pr.handle)}</span><a class="btn line" href="/u/${esc(pr.handle)}">View my profile</a> &nbsp; <a class="lnk" href="/account.html">Settings</a></div>` : ''}
        ${S.saved && S.saved.total ? `<div class="sec"><a class="lnk" href="/saved-posts.html">${plural(S.saved.total, 'saved post')}</a></div>` : ''}</div></div></div>`;
  }

  /* ---------- daily lessons ----------
     Every lesson they were emailed, whether it is open, and for how long. The
     server says when each one closes (functions/_lib/inbox.ts), so nothing here
     knows how long a lesson stays open. The email itself is not shown: it is in
     their inbox, and this page is for what it opens. */
  let mailBy = 'course', mailOpenN = -1, miniOn = null;
  const paid = () => !!(S.me && S.me.pro), onPass = () => !!(S.me && S.me.pass && S.me.pass.active);
  const inbox = () => (S.emails && S.emails.items) || [];
  const mailOpen = (m) => m.open && (!m.closes_at || m.closes_at * 1000 > Date.now());
  const mailTodo = (m) => mailOpen(m) && !m.finished && !m.page;
  const mailShut = () => (paid() || onPass() ? [] : inbox()).filter((m) => !mailOpen(m) && !m.finished);
  /* Worth a number on the tab: a clock is running, or it came within one window. */
  const mailNew = (m) => mailTodo(m) && !!m.sent_at && (!!m.closes_at || Date.now() / 1000 - m.sent_at < S.emails.window_hours * 3600);
  const mailNext = () => { const l = inbox().filter(mailNew), c = l.filter((m) => m.closes_at).sort((a, b) => a.closes_at - b.closes_at); return c[0] || l[0]; };
  const span = (h) => (h % 24 || h < 72 ? plural(h, 'hour') : plural(h / 24, 'day'));
  const leftShort = (at) => { const m = Math.max(1, Math.round((at * 1000 - Date.now()) / 6e4)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`; };
  const leftLong = (at) => { const m = Math.max(1, Math.round((at * 1000 - Date.now()) / 6e4)), h = Math.round((m % 1440) / 60); return m < 60 ? plural(m, 'minute') : m < 2880 ? plural(Math.round(m / 60), 'hour') : plural(Math.floor(m / 1440), 'day') + (h ? ` ${plural(h, 'hour')}` : ''); };
  const leftShare = (m) => Math.max(2, Math.min(100, (100 * (m.closes_at - Date.now() / 1000)) / (m.closes_at - m.sent_at)));
  /* The mini courses have no cover of their own, so each borrows the plot it teaches. */
  const MAILART = { 'inference-from-zero': 'res-inference', 'arima-from-zero': 'ts-arima', 'reading-model-output': 'ds-regression', 'regression-health-check': 'res-linear-models', 'which-test': 'res-test-selection', 'beyond-straight-lines': 'res-glm', 'bayesian-decisions': 'res-bayes', 'hidden-structure': 'res-multivariate', 'data-that-clumps': 'res-mixed', resampling: 'res-estimation', 'time-series-toolkit': 'ts-decomposition', 'foundations-extras': 'res-probability' };
  const mini = (id) => S.emails.courses.find((c) => c.id === id);
  const miniArt = (id, o) => RSArt.svg(MAILART[id] || id, o);
  const mailArt = (m, o) => (m.page ? K.pic(/interview/i.test(m.subject) ? 'talk' : 'code') : K.art(m.subject, MAILART[m.course] || m.course, o));
  const mailFind = (k) => [...inbox(), ...S.emails.ahead].find((m) => m.key === k);
  const mailPlace = (m) => { const c = m.course && mini(m.course); return c ? [c.title, c.parts.findIndex((p) => p.key === m.key) + 1, c.parts.length] : null; };
  const ends = (m, full) => `<span data-ends="${m.closes_at}"${full ? ' data-long' : ''}>${(full ? leftLong : leftShort)(m.closes_at)}</span>`;
  /* One lesson in a list. A closed one opens its course, which says what to do about it. */
  function mailRow(m) {
    const open = mailOpen(m), at = mailPlace(m), s = m.finished ? `<em class="ok">${I.ok}Finished</em>` : !open ? `<em>${I.lock}Closed</em>` : m.closes_at ? `<em class="t">${ends(m)} left</em>` : m.page ? '' : '<em class="t">Open</em>';
    const body = `<span class="tile">${mailArt(m, { sm: 1 })}</span><span class="w"><b>${esc(m.subject)}</b><small>${at ? `${esc(at[0])}, part ${at[1]}` : 'Free to read at any time'}</small></span>${s}`;
    return open ? `<a class="ml" href="${esc(m.url)}" data-sig="email-lesson">${body}</a>` : `<button type="button" class="ml shut" data-mini="${m.course}">${body}</button>`;
  }
  /* finished, open now, closed, or not emailed yet */
  const partState = (p) => { const m = mailFind(p.key); return !m ? 'wait' : m.finished ? 'ok' : mailOpen(m) ? 'on' : 'shut'; };
  const PARTS = [['ok', 'Finished'], ['on', 'Open now'], ['shut', 'Closed'], ['wait', 'Not sent yet']];
  const square = (k, t) => `<i class="${k}">${k === 'ok' ? I.ok : k === 'shut' ? I.lock : t}</i>`;
  function miniCard(c) {
    const st_ = c.parts.map(partState), n = st_.filter((x) => x === 'ok').length, next = c.parts.map((p) => mailFind(p.key)).filter((m) => m && mailTodo(m) && m.closes_at).sort((a, b) => a.closes_at - b.closes_at)[0];
    return `<button type="button" class="card cc mc" data-mini="${c.id}"><span class="p cov">${miniArt(c.id)}${n === c.parts.length ? `<span class="ok">${I.ok}</span>` : ''}</span><span class="b"><b>${esc(c.title)}</b><span class="pts" aria-hidden="true">${st_.map((k, i) => square(k, i + 1)).join('')}</span><span class="f"><span>${n} of ${c.parts.length} finished</span>${next ? `<em>${ends(next)} left</em>` : ''}</span></span></button>`;
  }
  function openMini(id) {
    const c = mini(id), shut = c.parts.some((p) => partState(p) === 'shut'), all_ = mailShut().length; miniOn = id;
    const row = (p, i) => {
      const k = partState(p), m = mailFind(p.key), open = m && mailOpen(m), note = k === 'wait' ? 'Not sent yet' : !open ? `${m.finished ? 'Finished, closed' : 'Closed'} ${short(new Date(m.closes_at * 1000))}` : m.closes_at ? `${ends(m)} left` : k === 'ok' ? 'Finished' : m.sent_at ? 'Open' : 'Open early';
      const body = `${square(k, i + 1)}<span class="w"><b>${esc(p.subject)}</b><small>${note}</small></span>`;
      return `<li class="${k}">${open ? `<a href="${esc(m.url)}" data-sig="email-lesson">${body}<em>${k === 'ok' ? 'Review' : 'Open'}</em></a>` : `<span>${body}</span>`}</li>`;
    };
    sheet(`<button type="button" class="x" data-close aria-label="Close">${I.x}</button><div class="sp cov">${miniArt(id)}</div><div class="sb"><h2>${esc(c.title)}</h2><p class="sub">${c.parts.filter((p) => partState(p) === 'ok').length} of ${plural(c.parts.length, 'short lesson')} finished</p><ol class="pl">${c.parts.map(row).join('')}</ol>${shut && all_ ? `<div class="act">${upgrade(all_ > 1 ? `Unlock all ${all_} closed lessons` : 'Unlock this lesson', 'emails', 'gold')}</div>` : ''}</div>`, 'mini');
  }
  function mailDates() {
    const mon = MONDAY - 432e5, last = plus(MONDAY, -7) - 432e5, yr = new Date().getFullYear(), G = [];
    [...inbox().filter((m) => !m.page), ...S.emails.ahead].forEach((m) => {
      const d = new Date(m.sent_at * 1000), g = !m.sent_at ? 'Not emailed yet' : d >= mon ? 'This week' : d >= last ? 'Last week' : d.toLocaleDateString('en-US', { month: 'long', ...(d.getFullYear() === yr || TODAY - d < 200 * DAY ? {} : { year: 'numeric' }) });
      if (!G.length || G[G.length - 1][0] !== g) G.push([g, []]); G[G.length - 1][1].push(m);
    });
    return G.map(([g, l]) => `<h3>${g}</h3><div class="mls">${l.map(mailRow).join('')}</div>`).join('');
  }
  function mailCourses() {
    const cs = S.emails.courses, has = (c) => c.parts.some((p) => { const m = mailFind(p.key); return m && m.sent_at; }), todo = (c) => Math.min(...c.parts.map((p) => { const m = mailFind(p.key); return m && mailTodo(m) ? m.closes_at || 9e9 : 1e11; }));
    const mine = cs.filter(has).sort((a, b) => todo(a) - todo(b)), later = cs.filter((c) => !has(c)), seen = new Set(mine.flatMap((c) => c.parts.map(partState)));
    return `<div class="cards mcs">${mine.map(miniCard).join('')}</div><p class="key">${PARTS.filter(([k]) => seen.has(k)).map(([k, t]) => `<span><span class="pts">${square(k, '')}</span>${t}</span>`).join('')}</p>
      ${later.length ? `<h3>Coming up</h3><div class="mls">${later.map((c) => `<button type="button" class="ml" data-mini="${c.id}"><span class="tile">${miniArt(c.id, { sm: 1 })}</span><span class="w"><b>${esc(c.title)}</b><small>${plural(c.parts.length, 'short lesson')}</small></span></button>`).join('')}</div>` : ''}`;
  }
  function mailRule() {
    const E = S.emails, noClock = inbox().every((m) => mailOpen(m) && !m.closes_at);
    return noClock && paid() ? 'Every lesson stays open on your plan' : noClock && onPass() ? 'Every lesson is open during your free pass'
      : `Each lesson stays open for ${span(E.window_hours)}${E.finished_stay ? ', or for good once you finish it' : ''}`;
  }
  function mailFoot() {
    const E = S.emails, on = !!E.on;
    const say = !on ? ['Daily lessons are off', 'Everything here stays'] : E.paused_until ? ['Paused', `Back on ${short(new Date(E.paused_until * 1000))}`] : E.next ? ['Next in your inbox', E.next] : ['Daily lessons are on', ''];
    return `<span><small>${say[0]}</small>${say[1] ? `<b>${esc(say[1])}</b>` : ''}</span><button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="Email me the daily lesson" data-mailon><i></i></button>`;
  }
  /* The lesson to do now: the one that closes first, else the newest unfinished one. */
  function mailTop() {
    const E = S.emails, soon = (a, b) => (a.closes_at || 9e9) - (b.closes_at || 9e9) || b.sent_at - a.sent_at, todo = [...inbox().filter(mailTodo).sort(soon), ...E.ahead], m = todo[0], shut = mailShut().length, rest = todo.slice(1, 4);
    const at = m && mailPlace(m), unlock = shut ? upgrade(shut > 1 ? `Unlock all ${shut} closed lessons` : 'Unlock the one you missed', 'emails', 'gold') : '';
    const big = m ? K.feature({ label: 'Your daily lesson', title: `<a href="${esc(m.url)}" data-sig="email-lesson">${esc(m.subject)}</a>`, line: `Part ${at[1]} of ${esc(at[0])}`, act: go6(m.url, 'Open the lesson', 'email-lesson'), art: mailArt(m, { bare: 1 }),
      foot: m.closes_at ? `<span class="bar"><i data-w="${leftShare(m).toFixed(0)}"></i></span><p><b class="${m.closes_at * 1000 - Date.now() < 432e5 ? 'late' : ''}">Closes in ${ends(m, 1)}</b>${m.minutes ? `<span>${m.minutes} min</span>` : ''}</p>` : `${K.segs(at[2], (i) => { const p = mini(m.course).parts[i]; return p.key === m.key ? 'n' : partState(p) === 'ok' ? 'd' : ''; })}<p><b>${paid() ? 'Open on your plan' : onPass() ? 'Open during your free pass' : 'This one stays open'}</b>${m.minutes ? `<span>${m.minutes} min</span>` : ''}</p>` })
      : K.feature({ label: 'Your daily lesson', title: shut ? 'Nothing is open right now' : 'You’re all caught up', line: E.on ? 'Your next lesson will show up here.' : 'Every lesson you have been sent is below.', act: unlock || '<button type="button" class="btn line" data-gopractice>Practice instead</button>', art: K.pic('check') });
    return `<div class="duo">${big}<section class="card mside" aria-label="More daily lessons">${rest.length ? `<h3>Also open</h3><div>${rest.map(mailRow).join('')}</div>` : `<h3>Nothing else is open</h3><div class="calm">${K.pic('mail')}</div>`}<div class="mft">${mailFoot()}</div></section></div>
      <section class="minis"><div class="rh"><div><h2>Mini courses</h2><p class="sub">${mailRule()}</p></div><div class="rt">${m ? unlock : ''}<div class="seg" role="group" aria-label="Sort by">${[['course', 'By course'], ['date', 'By date']].map(([k, t]) => `<button type="button" data-mailby="${k}" aria-pressed="${k === mailBy}">${t}</button>`).join('')}</div></div></div><div id="dh-minis">${mailBy === 'date' ? mailDates() : mailCourses()}</div></section>`;
  }
  function drawMail() {
    const v = $('view-emails'), E = S.emails, n = inbox().filter(mailNew).length, tab = $('dh-mailn');
    tab.hidden = !n; tab.textContent = n; mailOpenN = inbox().filter(mailOpen).length;
    if (!E) { v.innerHTML = '<div class="card pad"><h2>Daily lessons</h2><p class="sub">Your lessons did not load. Refresh the page to try again.</p></div>'; return; }
    if (!inbox().length && !E.ahead.length) {
      v.innerHTML = `${K.feature({ label: 'Daily lessons', title: E.on ? 'Your first lesson is on its way' : 'A short lesson every morning', line: `${E.on ? 'You will find it here and in your inbox.' : 'One idea a day, in your inbox and here. Free.'} ${mailRule()}.`, act: E.on ? '<button type="button" class="btn line" data-gopractice>Practice while you wait</button>' : '<button type="button" class="btn" data-optin>Send me the lessons</button>', art: K.pic('mail') })}
        <section class="minis"><div class="rh"><h2>What you will get</h2></div><div class="mls">${E.courses.map((c) => `<button type="button" class="ml" data-mini="${c.id}"><span class="tile">${miniArt(c.id, { sm: 1 })}</span><span class="w"><b>${esc(c.title)}</b><small>${plural(c.parts.length, 'short lesson')}</small></span></button>`).join('')}</div></section>`; return;
    }
    const pages = inbox().filter((m) => m.page);
    v.innerHTML = `${mailTop()}${pages.length ? `<section class="minis"><div class="rh"><h2>Free reads</h2></div><div class="mls">${pages.map(mailRow).join('')}</div></section>` : ''}`; grow();
  }
  setInterval(() => {
    if (document.hidden || !drawn || !S.emails) return;
    if (inbox().filter(mailOpen).length !== mailOpenN) {        // one has just closed
      drawMail(); drawBell(); if (!picking) { drawHome(); fillSlide(); grow(); }
      if ($('dh-sheet').open && $('dh-sheet').classList.contains('mini')) openMini(miniOn);
      return;
    }
    document.querySelectorAll('[data-ends]').forEach((e) => { e.textContent = ('long' in e.dataset ? leftLong : leftShort)(+e.dataset.ends); });
  }, 3e4);

  /* ---------- the bell ---------- */
  function notes() {
    const o = [], t0 = Math.floor(TODAY / 1000) - 43200, add = (icon, text, at, url) => o.push({ icon, text, at, url }), pass = S.me && S.me.pass;
    if (pass && pass.coupon) add(I.gift, `Your code ${pass.coupon.code} ends ${short(new Date(pass.coupon.expires_at * 1000))}`, t0, '/pricing.html');
    if (risk() && streak() > 1) add(I.fire, `Solve one exercise today to keep your ${streak()} day streak`, t0, '#practice');
    if (R && st.plan) { const g = schedule(st.plan).gap; if (g < 0) add(I.cal, `You are ${plural(-g, 'lesson')} behind your plan`, t0, '#plan'); }
    ((S.tracks && S.tracks.tracks) || []).filter((t) => t.claimable).forEach((t) => add(I.seal, `You can claim ${t.name}`, t0, '/account-certificates.html'));
    inbox().filter(mailNew).slice(0, 3).forEach((x) => add(I.mail, x.closes_at ? `${x.subject}: closes in ${leftLong(x.closes_at)}` : x.subject, x.sent_at, x.url));
    ((S.certs && S.certs.items) || []).forEach((c) => add(I.seal, `Your ${c.track_name} certificate is ready to share`, c.issued_at, c.verify_url || '#record'));
    ((S.shelf && S.shelf.milestones && S.shelf.milestones.earned) || []).slice(0, 3).forEach((b) => add(I.target, `You earned ${b.name}: ${b.blurb}`, b.at, '#record'));
    return o.sort((a, b) => b.at - a.at).slice(0, 7);
  }
  function drawBell() {
    const list = notes(), n = list.filter((x) => x.at > (st.notes_seen || 0)).length;
    $('dh-bell').innerHTML = `<button type="button" class="bell" data-bell aria-expanded="false" aria-label="Notifications${n ? ', ' + n + ' new' : ''}">${I.bell}${n ? `<span>${n}</span>` : ''}</button><div class="pop bellpop" id="dh-notes" role="dialog" aria-label="Notifications" hidden><div class="h"><h3>Notifications</h3></div>${list.map((x) => `<a class="note${x.at > (st.notes_seen || 0) ? ' new' : ''}" href="${esc(x.url)}"><i>${x.icon}</i><span>${esc(x.text)}<small>${since(x.at)}</small></span></a>`).join('') || '<p class="sub" style="padding:8px 18px">Nothing new. Badges, certificates and daily lessons show up here.</p>'}<a class="ft" href="/account.html">Email settings</a></div>`;
  }

  /* ---------- the course sheet and the level-up ---------- */
  function sheet(html, cls) { const d = $('dh-sheet'); d.className = 'sheet ' + (cls || ''); d.innerHTML = html; if (!d.open) d.showModal(); }
  function openCourse(id) {
    const c = C[id], known = (st.known || []).includes(id), nx = c.lessons.find((l) => !isDone(l)), d = cDone(c);
    sheet(`<button type="button" class="x" data-close aria-label="Close">${I.x}</button><div class="sp cov">${cover(c)}</div><div class="sb"><h2>${esc(c.title)}</h2><p class="sub">${d} of ${plural(c.lessons.length, 'lesson')} finished, about ${len(left(c))} left</p><ol class="tl">${c.lessons.map((l) => lessonRow(l, nx)).join('')}</ol><div class="act">${nx ? (locked(nx) ? upgrade('Unlock this course', 'course') : go6(href(nx.slug), d ? 'Continue' : 'Start the course', 'sheet-continue')) : ''}<a class="lnk" href="/${c.landing}">Course page</a>${known ? `<button type="button" class="lnk" data-unknow="${id}">I don’t know this after all</button>` : nx ? `<button type="button" class="lnk" data-know="${id}">I know this already</button>` : ''}</div></div>`);
  }
  function levelUp(n) {
    const cols = ['#e3bb5f', '#57b98a', '#fff', '#e8842c'], b = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 6.283, r = 100 + (i % 3) * 34; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px;background:${cols[i % 4]}"></i>`; }).join('');
    sheet(`<div class="em">${b}${emblem(n, 108, '#1f7a55', '#e3bb5f')}</div><h2>Level ${n}</h2><p>${esc(R.T.name)}, ${n} of ${sizes().length}</p><button type="button" class="btn gold" data-close>Keep going</button>`, 'up');
  }
  function maybeLevelUp() {
    if (!R) return; const n = level().n; if (Q.has('levelup')) return levelUp(n + 1); if (demo) return;
    try { const k = 'rs-dash-level:' + R.key, seen = +localStorage.getItem(k) || 0; localStorage.setItem(k, n); if (seen && n > seen) { levelUp(n); sig('dash_click', 'level-up:' + n); } } catch (e) { /* no storage, no party */ }
  }

  /* ---------- draw ---------- */
  function drawXp() {
    const el = $('dh-xp'); if (!R) { el.innerHTML = ''; return; }
    const c = F && F.c, x = c ? c.lessons.filter((l) => !isDone(l)).reduce((a, l) => a + l.xp, 0) : 0, h = hub();
    K.navBar(el, { name: R.T.name, lv: level(), ways: [x ? { url: F.locked ? '/' + c.landing : href(F.l.slug), pic: tile(c), name: c.title, line: 'Lessons left in this course', xp: `${fmt(x)} XP` } : null, h ? { url: h, pic: `<span class="tile">${K.pic('draw')}</span>`, name: 'Practice games', line: 'Harder levels pay more', xp: '1 to 4 XP each' } : null, { url: '/exercises/', pic: `<span class="tile">${K.pic('code')}</span>`, name: 'R exercises', line: 'Solve one with no hints', xp: '10 to 50 XP' }].filter(Boolean) });
  }
  function drawTop() {
    const u = (S.me && S.me.user) || {}, first = String(u.display_name || (u.email || '').split('@')[0]).trim().split(/\s+/)[0].slice(0, 18), h = new Date().getHours(), pass = S.me && S.me.pass;
    $('dh-h1').innerHTML = `${Object.keys(done).length || (S.stats && S.stats.solved) ? (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') : 'Welcome'}${first ? `, <em>${esc(first)}</em>` : ''}`;
    $('dh-sub').innerHTML = !R ? 'Let’s find where to start' : `<button type="button" class="tsw" data-tracks aria-expanded="false" aria-haspopup="true" aria-label="Track: ${esc(R.T.name)}. Switch track">${esc(R.T.name)}${I.down}</button>${pass && pass.active && !S.me.pro && R.key === pass.track ? `<span>Free until ${short(new Date(pass.ends_at * 1000))}</span>` : ''}`;
    $('dh-tracks').innerHTML = R ? trackMenu() : '';
  }
  function drawBar() {
    const b = $('dh-bar'), ok = R && F && !F.locked && !picking; b.hidden = !ok || view !== 'home';
    if (ok) b.innerHTML = `${tile(F.c)}<div><b>${esc(F.l.name)}</b><small>Lesson ${F.l.n}${F.at ? ', step ' + (F.at + 1) : ''}</small></div><a class="btn" href="${href(F.l.slug)}" data-sig="bar">${F.at ? 'Continue' : 'Start'}</a>`;
    if (barIO) barIO.disconnect(); const act = $('dh-act');
    if (ok && act && window.IntersectionObserver) { barIO = new IntersectionObserver((es) => es.forEach((x) => b.classList.toggle('away', x.isIntersecting))); barIO.observe(act); }
  }
  let barIO = null, view = 'home';
  const grow = () => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('i[data-w]').forEach((i) => { i.style.width = i.dataset.w + '%'; })));
  function draw() {
    const k = trackKey(); R = k ? buildRoute(k) : null; F = R ? focus(R) : null;
    drawTop(); drawXp(); drawHome(); drawPlan(); drawMail(); drawPractice(); drawRecord(); drawBell(); drawBar(); grow(); heatEnd();
    if (R && !picking) fillSlide();
    drawn = true;
  }
  const heatEnd = () => document.querySelectorAll('.heat').forEach((h) => { h.scrollLeft = h.scrollWidth; });
  const VIEWS = ['home', 'plan', 'emails', 'practice', 'record'];
  function show(v, focusTab) {
    if (!VIEWS.includes(v)) v = 'home';
    VIEWS.forEach((x) => { const t = $('tab-' + x), s = $('view-' + x), on = x === v; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; s.hidden = !on; s.classList.toggle('go', on && drawn && view !== v); if (on && focusTab) t.focus({ preventScroll: true }); });
    if (view !== v) sig('dash_click', 'tab:' + v); view = v;
    heatEnd();
    $('dh-bar').hidden = v !== 'home' || !R || !F || F.locked || picking;
  }
  const go = (v, f) => { show(v, f); history.replaceState(null, '', v === 'home' ? location.pathname + location.search : '#' + v); };
  function pop(id, btn) { const p = $(id); if (!p) return; const open = p.hidden; closePops(); if (open) { p.hidden = false; btn.setAttribute('aria-expanded', 'true'); } }
  function closePops() { ['dh-notes', 'dh-tracks', 'kit-xp'].forEach((id) => { const p = $(id); if (p) p.hidden = true; }); document.querySelectorAll('[data-bell],[data-tracks],[data-xp]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  function repick() { picking = true; closePops(); $('dh-sheet').close(); drawHome(); go('home'); window.scrollTo(0, 0); }
  /* A plan's dates belong to one track. Switching keeps the pace and the days
     and starts the clock again, or the new track would open weeks behind. */
  const restart = () => (st.plan ? { plan: { ...st.plan, start: iso(TODAY) } } : {});
  const setPlan = (p) => { quiet(save({ plan: p })); draw(); };

  /* ---------- the reader does something ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    const on = (s) => t.closest(s), sg = on('[data-sig]'); let x;
    if (sg) sig('dash_click', sg.dataset.sig);
    if (on('[data-upgrade]')) { try { gtag('event', 'dashboard_upgrade_click', { placement: on('[data-upgrade]').dataset.upgrade }); } catch (err) { /* blocked */ } return; }
    if ((x = on('[role=tab]'))) return go(x.id.slice(4));
    if ((x = on('[data-tracks]'))) {
      const b = x.getBoundingClientRect(), box = $('dh').getBoundingClientRect(), p = $('dh-tracks');
      p.style.top = `${b.bottom - box.top + 8}px`; p.style.left = `${b.left - box.left}px`; return pop('dh-tracks', x);
    }
    if (on('[data-goplan]')) { e.preventDefault(); go('plan'); return window.scrollTo(0, 0); }
    if (on('[data-gomail]')) { e.preventDefault(); go('emails'); return window.scrollTo(0, 0); }
    if (on('[data-gopractice]')) { e.preventDefault(); go('practice'); return window.scrollTo(0, 0); }
    if ((x = on('[data-xp]'))) return pop('kit-xp', x);
    if (on('[data-week]')) return weekSheet();
    if ((x = on('[data-bell]'))) { pop('dh-notes', x); if (!$('dh-notes').hidden) { const b = x.querySelector('span'); if (b) { b.remove(); quiet(save({ notes_seen: Math.floor(Date.now() / 1000) })); } } return; }
    if ((x = on('.bellpop a[href^="#"]'))) { e.preventDefault(); closePops(); return go(x.getAttribute('href').slice(1)); }
    if (!on('.pop')) closePops();
    if (on('[data-close]') || t.id === 'dh-sheet') return $('dh-sheet').close();
    if ((x = on('[data-goal]'))) { const inWeek = on('.wksheet'); quiet(save({ weekly_goal: +x.dataset.goal })); draw(); if (inWeek) weekSheet(); return; }
    if ((x = on('[data-day]'))) { const p = planOf(), i = +x.dataset.day, d = p.days.includes(i) ? p.days.filter((y) => y !== i) : [...p.days, i].sort(); if (!d.length) return; if (st.plan) return setPlan({ ...p, days: d }); st.plan = { ...p, days: d }; draw(); st.plan = null; DEFAULT_DAYS.splice(0, 9, ...d); return drawPlan(); }
    if (on('[data-startplan]')) return setPlan({ start: iso(TODAY), days: [...DEFAULT_DAYS], own: [] });
    if (on('[data-replan]')) return setPlan({ ...st.plan, start: iso(TODAY) });
    if (on('[data-ics]')) return ics();
    if ((x = on('[data-allms]'))) { $('dh-ms').innerHTML = $('view-plan')._ms.join(''); return x.remove(); }
    if ((x = on('[data-ownx]'))) return setPlan({ ...st.plan, own: st.plan.own.filter((m) => m.id !== x.dataset.ownx) });
    if ((x = on('[data-extrax]'))) { quiet(save({ extra: st.extra.filter((y) => y !== x.dataset.extrax) })); return draw(); }
    if (on('[data-pick]')) return repick();
    if (on('[data-cancel]')) { picking = false; return draw(); }
    if ((x = on('[data-open]'))) { x.closest('.stage').classList.remove('shut'); return grow(); }
    if ((x = on('[data-course]'))) { sig('dash_click', 'course:' + x.dataset.course); return openCourse(x.dataset.course); }
    if ((x = on('[data-know]'))) { quiet(save({ known: [...(st.known || []), x.dataset.know] })); $('dh-sheet').close(); return draw(); }
    if ((x = on('[data-unknow]'))) { quiet(save({ known: st.known.filter((y) => y !== x.dataset.unknow) })); $('dh-sheet').close(); return draw(); }
    if ((x = on('[data-track]'))) { picking = false; closePops(); quiet(save({ track: x.dataset.track, ...restart() })); return bank(st.track).then(() => { draw(); window.scrollTo(0, 0); }); }
    if ((x = on('.opt'))) return answer(x);
    if ((x = on('[data-recall]'))) return askRecall(x.closest('.recall'));
    if ((x = on('[data-review]'))) { sheet(`<button type="button" class="x" data-close aria-label="Close">${I.x}</button><section class="recall"><div><h2>${K.NAMES.memory}</h2><p class="sub">Finding your question...</p></div></section>`); RSDaily.run(true); return askRecall($('dh-sheet').querySelector('.recall'), bySlug(x.dataset.review)); }
    if ((x = on('[data-mini]'))) { sig('dash_click', 'mini:' + x.dataset.mini); return openMini(x.dataset.mini); }
    if ((x = on('[data-mailby]'))) { mailBy = x.dataset.mailby; document.querySelectorAll('[data-mailby]').forEach((b) => b.setAttribute('aria-pressed', b === x)); $('dh-minis').innerHTML = mailBy === 'date' ? mailDates() : mailCourses(); return; }
    if ((x = on('[data-mailon]'))) {
      const to = x.getAttribute('aria-checked') !== 'true', foot = x.closest('.mft'); x.disabled = true;
      (demo ? Promise.resolve() : post('/api/me/email-prefs', { nurture: to })).then(() => { S.optin = { ...S.optin, nurture: to }; S.emails.on = to; foot.innerHTML = mailFoot(); foot.querySelector('.sw').focus({ preventScroll: true }); sig('dash_click', 'daily-email:' + (to ? 'on' : 'off')); }).catch(() => { x.disabled = false; foot.querySelector('small').textContent = 'That did not save. Try again.'; });
      return;
    }
    if ((x = on('[data-optin]'))) {
      x.disabled = true;
      post('/api/me/email-optin', { optin: true, surface: 'dashboard-card', default_state: 'off' }).then(() => { S.optin = { ...S.optin, nurture: true }; if (S.emails) S.emails.on = true; const card = x.closest('.optin'); if (card) card.innerHTML = '<div><b>You’re in.</b><span class="sub">The first lesson is on its way.</span></div>'; drawMail(); try { gtag('event', 'nurture_optin', { placement: 'dashboard-card' }); } catch (err) { /* blocked */ } }).catch(() => { x.disabled = false; });
      return;
    }
    if ((x = on('[data-optin-no]'))) { try { localStorage.setItem('rsc-optin-dismiss', String(Date.now())); } catch (err) { /* blocked */ } x.closest('.optin').remove(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePops();
    if (e.target.closest && e.target.closest('[role=tab]') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) go(VIEWS[(VIEWS.indexOf(view) + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length], true);
  });
  document.addEventListener('change', (e) => { const x = e.target.closest('[data-own]'); if (x) setPlan({ ...st.plan, own: st.plan.own.map((m) => (m.id === x.dataset.own ? { ...m, done: x.checked } : m)) }); });
  document.addEventListener('submit', (e) => {
    const f = e.target; if (!f.matches('[data-form],[data-ownform],[data-extraform]')) return; e.preventDefault();
    if (f.matches('[data-ownform]')) return setPlan({ ...st.plan, own: [...st.plan.own, { id: Date.now().toString(36), text: f.elements.text.value.trim(), due: f.elements.due.value, done: false }] });
    if (f.matches('[data-extraform]')) { quiet(save({ extra: [...new Set([...(st.extra || []), f.elements.id.value])].slice(0, 12) })); return draw(); }
    const b = f.querySelector('[type=submit]'), err = f.querySelector('.err'); b.disabled = true;
    save({ track: f.elements.track.value, level: f.elements.level.value, ...(f.elements.track.value === st.track ? {} : restart()) }).then(() => bank(st.track)).then(() => { picking = false; sig('dash_click', 'track:' + st.track); draw(); window.scrollTo(0, 0); }).catch(() => { b.disabled = false; err.hidden = false; err.textContent = 'That did not save. Check your connection and try again.'; });
  });
  $('dh-sheet').addEventListener('close', () => { RSDaily.run(false); RSDaily.pause(); });
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  /* ---------- boot ---------- */
  function start(me, d, cs, sidebar, cat) {
    S = d || {}; S.me = me; S.cat = cat; S.titles = {};
    (sidebar || []).forEach((sec) => (sec.items || []).forEach((it) => { if (it.href && it.text) S.titles[it.href.replace(/^\/|\.html$/g, '')] = it.text; }));
    loadCatalogue(cs);
    const L = S.learner || { state: {}, done: [] };
    st = L.state; done = {}; L.done.forEach((x) => { done[x.slug] = x.at; });
    if (!demo) {
      const mine = [];
      all.forEach((c) => { let got = {}; try { got = (JSON.parse(localStorage.getItem('rsc-course-v1:' + c.id)) || {}).completed || {}; } catch (e) { /* unreadable */ } c.lessons.forEach((l) => { if (got[l.slug] && !(l.slug in done)) { done[l.slug] = 0; mine.push(l.slug); } }); });
      if (mine.length && S.learner) quiet(post('/api/me/learn', { done: mine }));
    }
    const M = { minutes: S.minutes || {}, streak: streak() }; RSDaily.start(M, { demo: !!demo }); if (demo && Q.has('goal')) { RSDaily.secs = RSDaily.target + 24; RSDaily.xp = 20; }
    return bank(trackKey()).then(() => {
    show(location.hash.slice(1)); draw(); if (demo && Q.has('goal')) RSDaily.party(); else if (RSDaily.pause()) document.addEventListener('rsd-closed', maybeLevelUp, { once: true }); else maybeLevelUp(); sig('dash_view', `${me.pro ? 'pro' : 'free'}:${st.track || 'none'}`);
    });
  }
  function sample(f, cs) {
    loadCatalogue(cs);
    const now = Math.floor(Date.now() / 1000), d = demo === 'new' ? { stats: {}, emails: { ...f.dash.emails.free, on: false, items: [], ahead: [] }, optin: { decided: true, nurture: false }, learner: { state: {}, done: [] }, activity: { days: {}, spree: { current: 0, best: 0 }, unfinished: [] }, rank: { ...f.dash.rank, name: 'Newcomer', index: 0, next: null } } : f.dash;
    if (demo === 'new') return d;
    d.emails = d.emails[demo === 'pro' ? 'pro' : 'free']; [...d.emails.items, ...d.emails.ahead].forEach((m) => { if (m.sent_at) m.sent_at += now; if (m.closes_at) m.closes_at += now; });
    d.minutes = K.sampleDays(); d.play = { track_xp: { ts: 1180 }, games: [], solved: {}, sets: { ts: K.sampleSets } };
    d.stats.last_active_date = new Date().toISOString().slice(0, 10); d.quests.ends = MONDAY / 1000 + 6.5 * 86400;
    for (let i = 0; i < 360; i++) { const r = (i * 37 + 11) % 17; if (i < 12 || (i < 220 && r > 6) || r > 13) d.activity.days[iso(plus(TODAY, -i))] = 1 + (r % 8) + (i < 30 ? 2 : 0); }
    const ts = all.filter((c) => c.key === 'ts'); let k = 0;
    ts.slice(0, 3).forEach((c, i) => c.lessons.slice(0, i === 2 ? 2 : 99).forEach((l) => { d.learner.done.push({ slug: l.slug, at: 0 }); k++; }));
    d.learner.done.forEach((x, i) => { x.at = now - Math.round(((k - 1 - i) * 1.55 + 0.05) * 86400); });
    d.learner.state = { track: 'ts', track_at: 0, level: 'basics', weekly_goal: 5, known: [], extra: [], notes_seen: now - 2 * 86400, recall: {}, plan: { start: iso(plus(TODAY, -15)), days: [0, 1, 2, 3, 4], own: [{ id: 'a', text: 'Forecast my own store’s sales', due: iso(plus(TODAY, 24)), done: false }] } };
    return d;
  }
  function boot() {
    const shared = [soft('/courses.json', { cache: 'no-cache' }, 25000), soft('/www/sidebar.json'), soft('/api/nurture/catalog')];
    const fail = (e) => { $('dh-sub').textContent = 'Your dashboard did not load. Refresh the page to try again.'; console.error('[dashboard]', e); };
    if (demo) return Promise.all([soft('/www/dashboard-demo.json?v=4'), ...shared]).then((r) => start({ user: { display_name: 'Selva Prabhakaran', created_at: 1789000000 }, pro: demo === 'pro' }, sample(r[0], r[1]), r[1], r[2], r[3])).catch(fail);
    fresh().then((t) => {
      if (!t) return toSignin();
      return Promise.all([api('/api/me'), api('/api/me/dash'), ...shared]).then((r) => {
        if (!r[0] || !r[0].user) return toSignin();
        if (!r[2]) throw new Error('courses.json did not load');
        /* The opt-in screen is another page, so go there before painting this one. */
        const o = r[1].optin; let routed;
        if (o && !o.decided) {
          try { routed = sessionStorage.getItem('rsc-optin-routed'); sessionStorage.setItem('rsc-optin-routed', '1'); } catch (e) { routed = 1; }
          if (!routed) { location.href = '/email-optin.html?next=%2Fdashboard.html'; return; }
        }
        return start(r[0], r[1], r[2], r[3], r[4]);
      });
    }).catch((e) => (e && e.signedOut ? toSignin() : fail(e)));
  }
  boot();
})();
