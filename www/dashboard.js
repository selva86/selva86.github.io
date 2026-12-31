/* dashboard.js: /dashboard.html. Home, My plan, Achievements.

   ONE PAINT. Every request is settled before anything is drawn, and each view
   is drawn once. The previous page drew on every arrival, up to six times for
   one list, and the page jumped each time. If you need more data, add it to
   boot()'s Promise.all; never render from a request's own .then().
   A view is redrawn only when the reader changes something.

   Finished lessons come from the server (/api/me/dash -> learner.done), merged
   with this browser's own record for lessons finished while signed out.
   ?demo=new | free | pro draws sample data without an account. */
(function () {
  'use strict';
  var RM = window.RM || {}, RM2 = window.RM2 || {};
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return (n || 0).toLocaleString('en-US'); }
  function plural(n, one, many) { return fmt(n) + ' ' + (n === 1 ? one : (many || one + 's')); }
  function day(d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  function dateOf(sec) { return new Date(sec * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }

  var TRACKS = {
    foundations: { name: 'New to R', page: 'new-to-r', goal: 'Learn R from the first line' },
    analyst: { name: 'Data Analyst', page: 'data-analyst', ask: 'Data Analysis', goal: 'Clean, explore, chart and report' },
    ds: { name: 'Data Scientist', page: 'data-scientist', ask: 'Machine Learning', goal: 'Build and judge predictive models' },
    researcher: { name: 'Applied Statistician', page: 'researcher', ask: 'Applied Statistics', goal: 'Tests, regression and study design' },
    ts: { name: 'Forecaster', page: 'forecaster', ask: 'Forecasting', goal: 'Time series and forecasts' },
    'product-ds': { name: 'Product Data Scientist', page: 'product-data-scientist', ask: 'Product Analytics', goal: 'Metrics and experiments' }
  };
  var ORDER = ['foundations', 'analyst', 'ds', 'researcher', 'ts', 'product-ds'];
  var LEVELS = [['new', 'New to R', 'Start from the first line'], ['basics', 'Know the basics', 'I have written some R'], ['comfortable', 'Comfortable', 'I use R regularly']];
  var GOALS = [3, 5, 10];
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  var S = {}, done = {}, prefs = {}, picking = false;
  var demo = (location.search.match(/[?&]demo=(new|free|pro|1)\b/) || [])[1];

  /* ---------- requests ---------- */
  function token() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('sb-') !== 0 || k.indexOf('-auth-token') < 0) continue;
        var p = JSON.parse(localStorage.getItem(k));
        if (p && typeof p.access_token === 'string') return p.access_token;
        if (Array.isArray(p) && typeof p[0] === 'string') return p[0];
      }
    } catch (e) { /* storage blocked: treated as signed out */ }
    return null;
  }
  function api(path) {
    return fetch(path, { credentials: 'same-origin', headers: { Authorization: 'Bearer ' + token() } }).then(function (r) {
      if (r.status === 401) { var e = new Error('401'); e.signedOut = true; throw e; }
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return r.json();
    });
  }
  /* Six seconds at most: one paint means a stalled request would hold up the
     whole page, and nothing asked for this way is worth that. */
  function soft(url, opts) {
    opts = opts || {};
    if (window.AbortSignal && AbortSignal.timeout) opts.signal = AbortSignal.timeout(6000);
    return fetch(url, opts).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function post(path, body) {
    if (demo) return Promise.resolve({ ok: true });
    return fetch(path, { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); });
  }
  function toSignin() { location.replace('/signin.html?next=/dashboard.html'); }

  /* ---------- the route ---------- */
  function href(slug) { return '/' + slug + '.html'; }
  function courses(key) {
    return ((S.courses && S.courses.courses) || []).filter(function (c) { return c.roadmap && c.roadmap.track === key; })
      .sort(function (a, b) { return a.roadmap.section - b.roadmap.section || String(a.curriculum_id).localeCompare(String(b.curriculum_id), undefined, { numeric: true }); })
      .map(function (c) {
        var ls = c.lessons.filter(function (l) { return l.built !== false; }).sort(function (a, b) { return a.order - b.order; });
        return { title: c.title, landing: c.landing, lessons: ls, done: ls.filter(function (l) { return l.slug in done; }).length };
      });
  }
  /* Display only. _middleware.ts decides what actually opens. */
  function covers(key) {
    var me = S.me || {}, plan = me.plan || {}, pass = me.pass;
    if (me.pro) return plan.kind !== 'single' || !plan.track || plan.track === key;
    return !!(pass && pass.track === key && (pass.active || !pass.claimed));
  }
  function route(key) {
    var cs = courses(key), open = covers(key), r = { key: key, courses: cs, total: 0, done: 0, free: 0, open: open, left: [] };
    cs.forEach(function (c, i) {
      c.lessons.forEach(function (l) {
        r.total++;
        l.locked = l.access === 'pro' && !open;
        if (l.access !== 'pro') r.free++;
        if (l.slug in done) r.done++; else r.left.push({ l: l, c: c, i: i });
      });
    });
    r.next = r.left[0] || null;
    r.nextFree = r.left.filter(function (x) { return !x.l.locked; })[0] || null;
    return r;
  }
  /* The chosen track, else the one with most finished lessons, else none. A
     reader who is new to R is taken through New to R first. */
  function trackKey() {
    var k = TRACKS[prefs.track] ? prefs.track : null;
    if (!k) {
      var best = 0;
      ORDER.forEach(function (t) { var n = route(t).done; if (n > best) { best = n; k = t; } });
    }
    if (k && prefs.level === 'new' && k !== 'foundations' && route('foundations').next) return 'foundations';
    return k;
  }

  /* ---------- numbers ---------- */
  function weekStart() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
  function lessonsThisWeek() { var s = weekStart() / 1000; return Object.keys(done).filter(function (k) { return done[k] >= s; }).length; }
  function goal() { return prefs.weekly_goal || 5; }
  function level(xp) { var l = 1; while (50 * (l + 1) * l <= xp) l++; var base = 50 * l * (l - 1), need = 100 * l; return { n: l, into: xp - base, need: need }; }
  function studied() {
    var on = {};
    ((S.stats && S.stats.days) || []).forEach(function (d) { if (d.solved || d.xp) on[d.d] = 1; });
    Object.keys(done).forEach(function (k) { if (done[k]) on[new Date(done[k] * 1000).toISOString().slice(0, 10)] = 1; });
    return on;
  }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function bar(a, b) { return '<span class="bar"><i style="width:' + pct(a, b) + '%"></i></span>'; }

  /* ---------- home ---------- */
  function statusPanel() {
    var st = S.stats || {}, lv = level(st.total_xp || 0), on = studied(), ws = weekStart(), n = lessonsThisWeek();
    var today = new Date().toDateString();
    var week = 'MTWTFSS'.split('').map(function (ch, i) {
      var d = new Date(ws); d.setDate(d.getDate() + i);
      var key = new Date(d.getTime() + 432e5).toISOString().slice(0, 10);
      return '<span class="' + (on[key] ? 'on ' : '') + (d.toDateString() === today ? 'now' : '') + '"><i></i>' + ch + '</span>';
    }).join('');
    var mail = ((S.shelf && S.shelf.open) || []).filter(function (o) { return o.slug && !o.finished; })[0];
    return '<div class="status">' +
      '<div><div class="lv"><b>Level ' + lv.n + '</b><small>' + fmt(lv.need - lv.into) + ' XP to level ' + (lv.n + 1) + '</small></div>' + bar(lv.into, lv.need) + '</div>' +
      '<dl><div><dt>Streak</dt><dd>' + plural(st.current_streak_days || 0, 'day') + '</dd></div><div><dt>This week</dt><dd>' + n + ' of ' + goal() + ' lessons</dd></div></dl>' +
      '<div class="week" aria-label="Days you studied this week">' + week + '</div>' +
      (mail ? '<div class="mail"><small>From your email, closes in ' + hours(mail.closes_at) + ' hours</small><br><a href="' + esc(href(mail.slug)) + '">' + esc(mail.subject) + '</a></div>' : '') +
      '</div>';
  }
  function hours(at) { return Math.max(1, Math.round((at * 1000 - Date.now()) / 36e5)); }

  function lessonItem(l, n, nowSlug) {
    var isDone = l.slug in done;
    return '<li class="' + (isDone ? 'is-done' : l.slug === nowSlug ? 'is-now' : '') + '"><a href="' + esc(href(l.slug)) + '">' +
      '<span class="mk">' + (isDone ? CHECK : n) + '</span><span class="t">' + esc(l.title) + '</span>' +
      '<span class="tag">' + (isDone ? '' : l.locked ? 'Pro' : l.access === 'pro' ? '' : 'Free') + '</span></a></li>';
  }
  function nextCard(r) {
    if (!r.next) {
      return '<div class="next"><div class="main"><h2>You have finished every ' + esc(TRACKS[r.key].name) + ' lesson.</h2>' +
        '<p>Check what is left for the certificate, or pick your next track below.</p><div class="go"><a class="btn" href="/account-certificates.html">See my certificate</a></div></div></div>';
    }
    var x = r.next, c = x.c, l = x.l, at = c.lessons.indexOf(l), from = Math.max(0, Math.min(at - 1, c.lessons.length - 5));
    var started = r.done > 0, go;
    if (l.locked) {
      go = '<a class="btn" data-upgrade="next-lesson" href="/pricing.html">Unlock this lesson</a>' +
        (r.nextFree ? '<a class="lnk" href="' + esc(href(r.nextFree.l.slug)) + '">Free lesson: ' + esc(r.nextFree.l.title) + '</a>' : '');
    } else go = '<a class="btn" href="' + esc(href(l.slug)) + '">' + (started ? 'Continue' : 'Start') + ' lesson ' + (at + 1) + '</a>';
    return '<div class="next"><div class="main"><p class="crs">' + esc(c.title) + '</p><h2>' + esc(l.title) + '</h2>' +
      '<p>' + esc(l.locked ? 'This lesson is part of Pro. ' + (l.subtitle || '') : l.subtitle || '') + '</p>' + bar(c.done, c.lessons.length) +
      '<span class="cnt">' + c.done + ' of ' + plural(c.lessons.length, 'lesson') + ' finished</span><div class="go">' + go + '</div></div>' +
      '<ol class="steps">' + c.lessons.slice(from, from + 5).map(function (y, i) { return lessonItem(y, from + i + 1, l.slug); }).join('') + '</ol></div>';
  }
  function routeList(r) {
    var here = r.next ? r.next.i : -1, t = TRACKS[r.key];
    var rows = r.courses.map(function (c, i) {
      var full = c.done === c.lessons.length, free = c.lessons.filter(function (l) { return !l.locked; }).length;
      var st = full ? 'Finished' : i === here ? 'You are here' : c.done ? c.done + ' of ' + c.lessons.length : r.open || free === c.lessons.length ? plural(c.lessons.length, 'lesson') : free + ' of ' + c.lessons.length + ' free';
      return '<details class="crs' + (full ? ' done' : '') + (i === here ? ' here' : '') + '"><summary><span class="no">' + (full ? '<span class="mk">' + CHECK + '</span>' : i + 1) + '</span><b>' + esc(c.title) + '</b>' +
        bar(c.done, c.lessons.length) + '<span class="st">' + st + '</span><span class="cv" aria-hidden="true">&rsaquo;</span></summary><ol class="les">' +
        c.lessons.map(function (l, j) { return lessonItem(l, j + 1, r.next && r.next.l.slug); }).join('') +
        (c.landing ? '<li class="all"><a href="/' + esc(c.landing) + '"><span></span><span class="lnk">About this course</span></a></li>' : '') + '</ol></details>';
    }).join('');
    var lockedLeft = r.left.filter(function (x) { return x.l.locked; }).length;
    var later = r.key === 'foundations' && prefs.track && prefs.track !== 'foundations' ? 'Then on to ' + TRACKS[prefs.track].name + '. ' : '';
    return '<section class="reg"><div class="rh"><div><h2>Your route: ' + esc(t.name) + '</h2><p>' + later + r.done + ' of ' + plural(r.total, 'lesson') + ' finished in ' + plural(r.courses.length, 'course') + '</p></div>' +
      '<button type="button" class="lnk" data-pick>Change track</button></div><div class="rows">' + rows + '</div>' +
      /* One ask on the page: when the next lesson is locked, the card above
         already makes it. */
      (lockedLeft && !(r.next && r.next.l.locked) ? '<div class="unlock"><div><b>' + plural(lockedLeft, 'more lesson') + ' on this route come with Pro</b><span>Pro also opens the graded exercises without a monthly limit, and the certificate.</span></div><a class="btn" data-upgrade="route" href="/pricing.html">See Pro plans</a></div>' : '') + '</section>';
  }
  function hubName(s) { return String(s).replace(/\.html$/, '').replace(/-in-R$/, '').replace(/-/g, ' '); }
  function practice() {
    var rows = [], d = S.daily || {};
    (d.tasks || []).forEach(function (t) {
      if (!t.done) rows.push({ t: hubName(t.hub), m: 'Today’s set, ' + (t.reason || t.track || ''), n: '', h: t.href || '/' + t.hub + '.html?studio=1', a: 'Solve' });
    });
    ((S.shelf && S.shelf.open) || []).filter(function (o) { return o.slug && !o.finished; }).slice(1).forEach(function (o) {
      var h = hours(o.closes_at);
      rows.push({ t: o.subject, m: 'Email lesson', n: h + ' hours left', c: h <= 24 ? 'hot' : h <= 48 ? 'warm' : '', h: href(o.slug), a: 'Open' });
    });
    var hubs = (S.hubs && S.hubs.hubs) || {};
    Object.keys(hubs).filter(function (k) { return hubs[k].total && hubs[k].done < hubs[k].total; })
      .sort(function (a, b) { return hubs[b].last_at - hubs[a].last_at; }).slice(0, 3).forEach(function (k) {
        var h = hubs[k], n = h.next;
        rows.push({ t: hubName(k), m: n ? 'Next: ' + n.num + ' ' + n.title : 'In progress', n: h.done + ' of ' + h.total, h: '/' + k + '.html?studio=1' + (n ? '#' + n.id : ''), a: 'Resume' });
      });
    var rd = S.reading && S.reading.items && S.reading.items[0];
    if (rd) rows.push({ t: title(rd.slug), m: 'Tutorial' + (rd.last_section ? ', ' + rd.last_section : ''), n: Math.round(rd.scroll_pct || 0) + '% read', h: href(rd.slug.replace(/\.html$/, '')), a: 'Resume' });
    if (!rows.length) return '';
    var note = d.bonus_xp && (d.tasks || []).length ? (d.all_done ? 'Today’s set is done, +' + d.bonus_xp + ' XP.' : 'Finish today’s set for +' + d.bonus_xp + ' XP.') : '';
    return '<section class="reg"><div class="rh"><div><h2>Practice and reading</h2><p>' + note + '</p></div><a class="lnk" href="/exercises/">All exercises</a></div><div class="rows">' +
      rows.slice(0, 7).map(function (r) {
        return '<a class="row" href="' + esc(r.h) + '"><span class="t"><b>' + esc(r.t) + '</b><small>' + esc(r.m) + '</small></span><span class="n ' + (r.c || '') + '">' + esc(r.n) + '</span><span class="a">' + r.a + '</span></a>';
      }).join('') + '</div></section>';
  }
  function title(slug) { return S.titles[slug.replace(/\.html$/, '')] || hubName(slug); }
  function others(key) {
    return '<section class="reg"><div class="rh"><h2>Other tracks</h2></div><div class="others">' + ORDER.filter(function (k) { return k !== key; }).map(function (k) {
      var r = route(k);
      return '<button type="button" data-track="' + k + '"><b>' + TRACKS[k].name + '</b><span>' + (r.done ? r.done + ' of ' + r.total + ' finished' : TRACKS[k].goal) + '</span></button>';
    }).join('') + '</div></section>';
  }
  function picker() {
    function radio(name, v, b, small, on) { return '<label><input type="radio" name="' + name + '" value="' + v + '"' + (on ? ' checked' : '') + ' required><b>' + b + '</b><small>' + small + '</small></label>'; }
    return '<form class="pick" data-form><h2>' + (picking ? 'Change your track' : 'Two questions, then your first lesson') + '</h2>' +
      '<fieldset><legend>What do you want to do with R?</legend><div class="opts">' + ORDER.slice(1).map(function (k) { return radio('track', k, TRACKS[k].ask, TRACKS[k].goal, prefs.track === k); }).join('') + '</div></fieldset>' +
      '<fieldset><legend>How much R do you know?</legend><div class="opts">' + LEVELS.map(function (l) { return radio('level', l[0], l[1], l[2], prefs.level === l[0]); }).join('') + '</div></fieldset>' +
      '<button class="btn" type="submit">Show my route</button>' + (picking ? ' &nbsp; <button type="button" class="lnk" data-cancel>Cancel</button>' : '') + '<p class="err" role="alert" hidden></p></form>';
  }
  function optinCard() {
    var o = S.optin;
    if (!o || !o.decided || o.nurture) return '';
    try { if (Date.now() - (+localStorage.getItem('rsc-optin-dismiss') || 0) < 14 * 864e5) return ''; } catch (e) { return ''; }
    return '<div class="optin"><div><b>A short lesson in your inbox each morning</b><span>Free. Each one stays open for three days.</span></div><div><button type="button" class="lnk" data-optin>Send me the lessons</button><button type="button" class="lnk" data-optin-no>Not now</button></div></div>';
  }
  function drawHome() {
    var key = trackKey(), r = key && route(key);
    $('view-home').innerHTML = !key || picking ? picker() : optinCard() + '<div class="duo">' + statusPanel() + nextCard(r) + '</div>' + routeList(r) + practice() + others(key);
  }

  /* ---------- my plan ---------- */
  function drawPlan() {
    var key = trackKey(), v = $('view-plan');
    if (!key) { v.innerHTML = '<div class="phead"><div><h2>Pick a track to get a plan</h2><p class="sub">Your plan sets a finish date from the lessons you have left and your weekly pace.</p></div><button type="button" class="btn" data-pick>Pick a track</button></div>'; return; }
    var r = route(key), g = goal(), n = lessonsThisWeek(), left = r.left.length;
    /* This week still has max(0, g - n) lessons in it; every later week has g. */
    var room = Math.max(0, g - n), end = weekStart(); end.setDate(end.getDate() + 6);
    function by(count) { var w = count <= room ? 0 : Math.ceil((count - room) / g), d = new Date(end); d.setDate(d.getDate() + 7 * w); return d; }
    var pickGoal = '<label class="goal">Lessons a week <select data-goal>' + GOALS.map(function (x) { return '<option' + (x === g ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>';
    if (!left) { v.innerHTML = '<div class="phead"><div><h2>' + esc(TRACKS[key].name) + ' is finished</h2><p class="sub">Pick another track to plan the next one.</p></div><button type="button" class="btn" data-pick>Change track</button></div>'; return; }
    var seen = 0, sched = r.courses.map(function (c) {
      var k = c.lessons.length - c.done; if (!k) return '';
      seen += k;
      var pro = c.lessons.filter(function (l) { return l.locked && !(l.slug in done); }).length;
      return '<li><time>' + day(by(seen)) + '</time><b>' + esc(c.title) + '</b><span class="tag">' + plural(k, 'lesson') + (pro ? ', ' + pro + ' with Pro' : '') + '</span></li>';
    }).join('');
    var fin = by(left), now = r.left.slice(0, room);
    v.innerHTML = '<div class="phead"><div><h2>Finish ' + esc(TRACKS[key].name) + ' by ' + fin.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '</h2><p class="sub">' +
      plural(left, 'lesson') + ' left at ' + g + ' a week. The dates move with you if you fall behind or get ahead.</p></div>' + pickGoal + '</div>' +
      '<section class="reg"><div class="rh"><div><h2>This week</h2><p>' + n + ' of ' + g + ' lessons finished' + (n >= g ? '. Goal met.' : ', until ' + day(end)) + '</p></div></div>' +
      (now.length ? '<ol class="les rows" style="padding:8px 4px">' + now.map(function (x) { return lessonItem(x.l, x.c.lessons.indexOf(x.l) + 1, r.next.l.slug); }).join('') + '</ol>' : '') + '</section>' +
      '<section class="reg"><div class="rh"><h2>Course by course</h2></div><ol class="sched rows">' + sched + '</ol></section>';
  }

  /* ---------- achievements ---------- */
  function drawRecord() {
    var st = S.stats || {}, q = st.quality || {}, wk = st.weeks || [], max = Math.max.apply(null, wk.concat(1)), m = S.shelf && S.shelf.milestones;
    var figs = [[Object.keys(done).length, 'lessons finished'], [st.solved, 'exercises solved'], [q.unaided, 'solved with no hint'], [st.longest_streak_days, 'days, longest streak']];
    var won = {}, certs = ((S.certs && S.certs.items) || []).filter(function (c) { return c.status !== 'revoked'; }).map(function (c) {
      won[c.track] = 1;
      return '<div class="cert won"><b>' + esc(c.track_name) + '</b>' + (c.verify_url ? '<a href="' + esc(c.verify_url) + '">View and share</a>' : '<span></span>') + '<small>' + dateOf(c.issued_at) + (c.score != null ? ', ' + c.score + '%' : '') + '</small></div>';
    }).join('');
    ((S.tracks && S.tracks.tracks) || []).filter(function (t) { return !won[t.id] && t.pct > 0; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3).forEach(function (t) {
      var need = Math.round((t.threshold || 0.8) * 100), have = Math.min(100, Math.floor(t.pct * 100));
      certs += '<div class="cert"><b>' + esc(t.name) + '</b><small>' + (t.claimable ? '<a href="/account-certificates.html">Claim it</a>' : have + '% of the ' + need + '% needed') + '</small>' + bar(Math.min(have, need), need) + '</div>';
    });
    var names = {}; ((S.cat && S.cat.courses) || []).forEach(function (c) { names[c.id] = c.title; });
    var badges = ((S.shelf && S.shelf.badges) || []).map(function (b) { return '<div class="cert won"><b>' + esc(names[b.badge] || hubName(b.badge)) + '</b><a href="/badge/' + esc(b.public_id) + '">View</a><small>' + dateOf(b.earned_at) + '</small></div>'; }).join('');
    $('view-record').innerHTML = '<div class="figs">' + figs.map(function (f) { return '<div><b>' + fmt(f[0]) + '</b><span>' + f[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="cols"><div>' +
      '<section class="reg"><div class="rh"><div><h2>Your year</h2><p>' + plural(st.active_days_year || 0, 'active day') + ' in the last 52 weeks</p></div></div><div class="year" aria-hidden="true">' +
      wk.map(function (n) { return '<i class="' + (n ? 'l' + Math.max(1, Math.ceil(4 * n / max)) : '') + '"></i>'; }).join('') + '</div></section>' +
      (m ? '<section class="reg"><div class="rh"><div><h2>Milestones</h2><p>' + m.earned.length + ' of ' + m.total + (m.next ? '. Next: ' + esc(m.next.name) + ', ' + m.next.left + ' more ' + esc(m.next.unit) : '') + '</p></div></div><div class="gems">' +
        m.earned.map(function (b) { return '<span title="' + esc(b.blurb) + '">' + b.art + esc(b.name) + '</span>'; }).join('') + '</div></section>' : '') +
      '</div><div><section class="reg"><div class="rh"><h2>Certificates</h2><a class="lnk" href="/account-certificates.html">All</a></div><div class="rows">' + (certs || '<p class="sub" style="padding:13px 0">Pass 80% of a track’s graded checks to earn its certificate.</p>') + '</div></section>' +
      (badges ? '<section class="reg"><div class="rh"><h2>Mini course badges</h2></div><div class="rows">' + badges + '</div></section>' : '') +
      (S.saved && S.saved.total ? '<section class="reg"><a class="lnk" href="/saved-posts.html">' + plural(S.saved.total, 'saved post') + '</a></section>' : '') + '</div></div>';
  }

  function drawTop() {
    var u = (S.me && S.me.user) || {}, first = String(u.display_name || (u.email || '').split('@')[0]).split(' ')[0], h = new Date().getHours(), key = trackKey();
    $('dh-h1').textContent = (Object.keys(done).length ? (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') : 'Welcome') + (first ? ', ' + first : '') + '.';
    $('dh-sub').textContent = key ? 'On the ' + TRACKS[key].name + ' track' : 'Let’s find where to start.';
  }
  function draw() { drawTop(); drawHome(); drawPlan(); drawRecord(); }

  /* ---------- tabs ---------- */
  var VIEWS = ['home', 'plan', 'record'];
  function show(v, focus) {
    if (VIEWS.indexOf(v) < 0) v = 'home';
    VIEWS.forEach(function (x) {
      var t = $('tab-' + x), on = x === v;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('view-' + x).hidden = !on;
      if (on && focus) t.focus();
    });
  }
  function go(v, focus) { show(v, focus); history.replaceState(null, '', v === 'home' ? location.pathname + location.search : '#' + v); }

  /* ---------- the reader changes something ---------- */
  function save(patch) { Object.keys(patch).forEach(function (k) { prefs[k] = patch[k]; }); return post('/api/me/learn', patch); }
  function pick() { picking = true; drawHome(); go('home'); window.scrollTo(0, 0); }
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target : null, x;
    if (!el) return;
    if ((x = el.closest('[role=tab]'))) return go(x.id.slice(4));
    if (el.closest('[data-pick]')) return pick();
    if (el.closest('[data-cancel]')) { picking = false; return drawHome(); }
    if ((x = el.closest('[data-track]'))) {
      picking = false;
      /* Choosing a track by name means that one, so stop routing through New to R. */
      save(prefs.level === 'new' ? { track: x.dataset.track, level: 'basics' } : { track: x.dataset.track }).catch(function () {});
      draw(); return window.scrollTo(0, 0);
    }
    if ((x = el.closest('[data-upgrade]'))) { try { gtag('event', 'dashboard_upgrade_click', { placement: x.dataset.upgrade }); } catch (err) {} return; }
    if ((x = el.closest('[data-optin]'))) {
      x.disabled = true;
      post('/api/me/email-optin', { optin: true, surface: 'dashboard-card', default_state: 'off' }).then(function () {
        S.optin.nurture = true; x.closest('.optin').innerHTML = '<div><b>You’re in.</b><span>The first lesson is on its way.</span></div>';
        try { gtag('event', 'nurture_optin', { placement: 'dashboard-card' }); } catch (err) {}
      }).catch(function () { x.disabled = false; });
      return;
    }
    if (el.closest('[data-optin-no]')) { try { localStorage.setItem('rsc-optin-dismiss', String(Date.now())); } catch (err) {} el.closest('.optin').remove(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!e.target.closest || !e.target.closest('[role=tab]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    go(VIEWS[(VIEWS.indexOf(e.target.id.slice(4)) + (e.key === 'ArrowRight' ? 1 : 2)) % 3], true);
  });
  document.addEventListener('change', function (e) {
    if (!e.target.matches('[data-goal]')) return;
    save({ weekly_goal: +e.target.value }).catch(function () {});
    draw(); var s = document.querySelector('[data-goal]'); if (s) s.focus();
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    var b = f.querySelector('.btn'), err = f.querySelector('.err'); b.disabled = true;
    save({ track: f.track.value, level: f.level.value }).then(function () { picking = false; draw(); window.scrollTo(0, 0); })
      .catch(function () { b.disabled = false; err.hidden = false; err.textContent = 'That did not save. Check your connection and try again.'; });
  });

  /* ---------- boot ---------- */
  function start(me, d, cs, sidebar, cat) {
    S = d || {}; S.me = me; S.courses = cs; S.cat = cat; S.titles = {};
    (sidebar || []).forEach(function (sec) { (sec.items || []).forEach(function (it) { if (it.href && it.text) S.titles[it.href.replace(/^\/|\.html$/g, '')] = it.text; }); });
    var L = S.learner || { prefs: {}, done: [] };
    prefs = L.prefs; done = {};
    L.done.forEach(function (x) { done[x.slug] = x.at; });
    if (!demo) {
      var fresh = [];
      ((cs && cs.courses) || []).forEach(function (c) {
        var got = {}; try { got = (JSON.parse(localStorage.getItem('rsc-course-v1:' + c.course_id)) || {}).completed || {}; } catch (e) { /* unreadable */ }
        c.lessons.forEach(function (l) { if (got[l.slug] && !(l.slug in done)) { done[l.slug] = 0; fresh.push(l.slug); } });
      });
      if (fresh.length && S.learner) post('/api/me/learn', { done: fresh }).catch(function () {});
    }
    draw(); show(location.hash.slice(1));
  }
  function boot() {
    var shared = [soft('/courses.json', { cache: 'no-cache' }), soft('/www/sidebar.json'), soft('/api/nurture/catalog')];
    if (demo) return Promise.all([soft('/www/dashboard-demo.json')].concat(shared)).then(function (r) {
      var f = r[0], now = Date.now() / 1000 | 0, d = demo === 'new' ? { learner: { prefs: {}, done: [] }, stats: {} } : f.dash;
      (f.dash.shelf.open || []).forEach(function (o, i) { o.closes_at = now + (12 + 27 * i) * 3600; });
      if (demo !== 'new') {
        S.courses = r[1]; var ls = courses('ts');
        ls.slice(0, 2).forEach(function (c, i) { c.lessons.slice(0, i ? 3 : 8).forEach(function (l, j) { d.learner.done.push({ slug: l.slug, at: now - (i ? j * 86400 : (20 - j) * 86400) }); }); });
      }
      start({ user: { display_name: 'Selva Prabhakaran' }, pro: demo === 'pro' }, d, r[1], r[2], r[3]);
    });
    if (!token()) return toSignin();
    Promise.all([api('/api/me'), api('/api/me/dash')].concat(shared)).then(function (r) {
      if (!r[0] || !r[0].user) return toSignin();
      if (!r[2]) throw new Error('courses.json did not load');
      /* The opt-in screen is another page, so go there before painting this one. */
      var o = r[1].optin, routed;
      if (o && !o.decided) {
        try { routed = sessionStorage.getItem('rsc-optin-routed'); sessionStorage.setItem('rsc-optin-routed', '1'); } catch (e) { routed = 1; }
        if (!routed) { location.href = '/email-optin.html?next=%2Fdashboard.html'; return; }
      }
      start(r[0], r[1], r[2], r[3], r[4]);
    }).catch(function (e) {
      if (e && e.signedOut) return toSignin();
      $('dh-sub').textContent = 'Your dashboard did not load. Refresh the page to try again.';
      try { console.error('[dashboard]', e); } catch (err) {}
    });
  }
  boot();
})();
