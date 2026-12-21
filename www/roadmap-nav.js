/* roadmap-nav.js - sitewide navbar Courses menu (desktop panel + mobile sheet).
   Upgrades the masthead Courses link (href /roadmap/):
   - Desktop (>1023px): centered 2-zone panel on hover / click / keyboard.
   - Mobile / tablet (<=1023px): full-screen sheet from the Courses row of the drawer.
   Progressive enhancement: with no JS the link still goes to /roadmap/.
   Styles live in /www/courses-nav.css (CSS_V below). Pages pin this script at
   frozen ?v=11 with short-TTL headers so edits ship without a page sweep. */
(function () {
  'use strict';
  if (window.__roadmapNav) return; window.__roadmapNav = 1;

  var CSS_V = 6;
  var R = '/roadmap/';
  var V2 = R + 'v2/';
  var ARR = ' &rarr;';
  var AWARD_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5L7 22l5-2.8L17 22l-1.5-8.5"/></svg>';

  /* Six live interactive career tracks (symmetrical 2x3 grid).
     Each links to its v2 overview storefront; Resume links straight to the next lesson. */
  var LIVE = [
    { id: 'newr', track: 'foundations', slug: 'new-to-r', name: 'New to R', href: V2 + 'new-to-r-overview.html',
      cert: 'Certified R Fundamentals', desc: 'First lines of R, vectors, data frames, and functions.',
      free: 1, sf: 1, icon: 'M5 8l4 4-4 4M12 16h7' },
    { id: 'da', track: 'analyst', slug: 'data-analyst', name: 'Data Analyst', href: V2 + 'data-analyst-overview.html',
      cert: 'Certified R Data Analyst', desc: 'Wrangle with dplyr, visualize with ggplot2, and report.',
      sf: 1, icon: 'M4 20h16M6 20v-6M10 20V9M14 20v-8M18 20V5' },
    { id: 'ds', track: 'ds', slug: 'data-scientist', name: 'Data Scientist', href: V2 + 'data-scientist-overview.html',
      cert: 'Certified R Data Scientist', desc: 'Machine learning, tidymodels, and deployment.',
      sf: 1, icon: 'M8 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M20 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M14 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0M8 7h8M7 9l4 6M17 9l-4 6' },
    { id: 'rs', track: 'researcher', slug: 'researcher', name: 'Applied Statistician', href: V2 + 'researcher-overview.html',
      cert: 'Certified R Statistician', desc: 'Inference, mixed models, Bayesian, and survival.',
      sf: 1, icon: 'M3 19h18M4 18c3 0 4-11 8-11s5 11 8 11' },
    { id: 'fc', track: 'ts', slug: 'forecaster', name: 'Forecaster', href: V2 + 'forecaster-overview.html',
      cert: 'Certified R Forecaster', desc: 'ETS, ARIMA, state space, and deep forecasting.',
      sf: 1, icon: 'M3 17l5-5 4 3 6-7M14 8h4v4' },
    { id: 'pd', track: 'product-ds', slug: 'product-data-scientist', name: 'Product Data Scientist', href: V2 + 'product-data-scientist-overview.html',
      cert: 'Certified R Product Data Scientist', desc: 'Metrics, A/B testing, and causal decisions.',
      sf: 1, icon: 'M4 19V9m5 10V5m5 14v-7m5 7V8' }
  ];

  /* Planned tracks (0 built lessons yet): tucked cleanly in the footer, never crowding live tracks. */
  var UPCOMING = [
    { id: 'rd', track: 'developer', slug: 'r-developer', name: 'R Developer', href: V2 + 'r-developer-overview.html',
      desc: 'Packages, performance, and production Shiny.',
      soon: 1, icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM4 7.5l8 4.5 8-4.5M12 12v9' },
    { id: 'ml', track: 'mleng', slug: 'ml-engineer', name: 'ML Engineer', href: V2 + 'ml-engineer-overview.html',
      desc: 'Pipelines, API serving, and MLOps.',
      soon: 1, icon: 'M4 5h16v5H4zM4 14h16v5H4zM8 7.5h.01M8 16.5h.01' }
  ];

  var ALL = LIVE.concat(UPCOMING);
  var BY = {}; ALL.forEach(function (t) { if (t.track) BY[t.track] = t; });

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function ico(d, s) {
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }
  function tile(t, s) {
    return '<span class="cm-tile' + (t.soon ? ' is-soon' : '') + '">' + ico(t.icon, s) + '</span>';
  }
  function currentSlug() {
    var m = /\/roadmap\/(?:v2\/)?([a-z0-9-]+?)(?:-overview)?\.html$/i.exec(location.pathname || '');
    return m ? m[1].toLowerCase() : '';
  }
  function isCurrent(t) {
    var cur = currentSlug();
    return !!(cur && t.slug === cur);
  }
  function rowAttrs(t) {
    return ' href="' + t.href + '"' +
      (t.track ? ' data-cm-track="' + t.track + '"' : '') +
      (t.sf ? ' data-cm-sf="1"' : '') +
      (isCurrent(t) ? ' aria-current="page"' : '');
  }

  /* ---------- desktop panel ---------- */
  function trackRow(t) {
    var cur = isCurrent(t) ? ' is-current' : '';
    var tagHtml = t.free ? '<span class="cm-tag cm-tag-free">Free</span>' : '';
    return '<a class="cm-a cm-row' + cur + '"' + rowAttrs(t) + '>' +
      tile(t, 18) +
      '<span class="cm-body">' +
        '<span class="cm-nm">' +
          '<span class="cm-name">' + t.name + '</span>' +
          tagHtml +
        '</span>' +
        '<span class="cm-desc">' + t.desc + '</span>' +
      '</span>' +
      '<span class="cm-go" aria-hidden="true">&rarr;</span>' +
    '</a>';
  }

  function featDefault() {
    return '<div class="cm-fhead">' +
        '<span class="cm-ft1">Interactive R Tracks</span>' +
        '<p class="cm-fd">Run live R in your browser with graded code checks. Every track starts with free interactive lessons.</p>' +
      '</div>' +
      '<div class="cm-fcert">' +
        AWARD_SVG +
        '<span>Course &amp; track <b>certificates</b> verifiable on LinkedIn</span>' +
      '</div>' +
      '<a class="cm-a cm-fbtn cm-bottom" href="' + LIVE[0].href + '" data-cm-track="foundations" data-cm-sf="1">New to R? Start free' + ARR + '</a>';
  }

  function featCont(p) {
    var t = BY[p.tk];
    return '<div class="cm-fh">' +
        '<span class="cm-ftile">' + ico(t.icon, 20) + '</span>' +
        '<span class="cm-ftwrap">' +
          '<span class="cm-ft1">' + t.name + '</span>' +
          '<span class="cm-ftsub">Continue learning</span>' +
        '</span>' +
      '</div>' +
      '<div class="cm-prog">' +
        '<div class="cm-pl"><span>Course ' + p.sec + ' of ' + p.secs + '</span><b>' + p.pct + '%</b></div>' +
        '<div class="cm-bar" role="progressbar" aria-label="' + esc(t.name) + ' progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p.pct + '"><i style="width:' + p.pct + '%"></i></div>' +
      '</div>' +
      '<a class="cm-a cm-fbtn" href="' + esc(p.resume) + '">Resume lesson' + ARR + '</a>' +
      '<div class="cm-done" data-cm-done hidden></div>';
  }

  function panelHTML() {
    var upLinks = UPCOMING.map(function (u) {
      return '<a class="cm-a cm-uplink' + (isCurrent(u) ? ' is-current' : '') + '" href="' + u.href + '">' + u.name + '</a>';
    }).join('<span class="cm-updot" aria-hidden="true">&middot;</span>');

    return '<div class="cm-feat" data-cm-feat>' + featDefault() + '</div>' +
      '<div class="cm-main">' +
        '<div class="cm-hd">' +
          '<span class="cm-h2">Career tracks</span>' +
          '<a class="cm-a cm-cmp" href="' + R + '">Compare all tracks' + ARR + '</a>' +
        '</div>' +
        '<div class="cm-list">' +
          '<div class="cm-grid">' + LIVE.map(trackRow).join('') + '</div>' +
        '</div>' +
        '<div class="cm-foot">' +
          '<span class="cm-up"><span class="cm-uplab">Upcoming:</span> ' + upLinks + '</span>' +
          '<a class="cm-a cm-vfy" href="/verify/">Verify a certificate' + ARR + '</a>' +
        '</div>' +
      '</div>';
  }

  /* ---------- learner progress (signed in) ---------- */
  var FREE = { foundations: 1, analyst: 1 };
  var RANK = { foundations: 0, analyst: 1, ds: 2, ts: 2, researcher: 2, 'product-ds': 2, developer: 2 };
  var coursesP = null, state = null, signedIn = false, token = '', progRan = 0;

  function readDone(cid) {
    try { return (JSON.parse(localStorage.getItem('rsc-course-v1:' + cid) || 'null') || {}).completed || {}; }
    catch (e) { return {}; }
  }

  function computeProgress(isPro) {
    coursesP = coursesP || fetch('/courses.json').then(function (r) { return r.json(); });
    return coursesP.then(function (d) {
      var by = {};
      (d.courses || []).forEach(function (c, ci) {
        var rm = c.roadmap || {}, tk = rm.track; if (!(tk in RANK)) return;
        var done = readDone(c.course_id), sec = rm.section || 0;
        var b = by[tk] || (by[tk] = { L: [], done: 0, total: 0, max: 0 });
        if (sec > b.max) b.max = sec;
        (c.lessons || []).forEach(function (l) {
          if (l.built === false) return;
          var x = !!done[l.slug];
          b.L.push({ slug: l.slug, sec: sec, ci: ci, o: l.order || 0, done: x });
          b.total++; if (x) b.done++;
        });
      });
      var best = null;
      Object.keys(by).forEach(function (tk) {
        var b = by[tk];
        if (!b.done || b.done >= b.total || (!FREE[tk] && !isPro)) return;
        if (!best || RANK[tk] > RANK[best.tk] || (RANK[tk] === RANK[best.tk] && b.done > best.b.done)) best = { tk: tk, b: b };
      });
      if (!best) return null;
      var L = best.b.L.sort(function (a, z) { return a.sec - z.sec || a.ci - z.ci || a.o - z.o; });
      var last = -1, i, next = null;
      for (i = 0; i < L.length; i++) if (L[i].done) last = i;
      for (i = last + 1; i < L.length && !next; i++) if (!L[i].done) next = L[i];
      for (i = 0; i < L.length && !next; i++) if (!L[i].done) next = L[i];
      return { tk: best.tk, sec: next.sec, secs: best.b.max, pct: Math.max(1, Math.round(100 * best.b.done / best.b.total)), resume: '/' + next.slug + '.html' };
    });
  }

  function refresh(isPro) {
    if (progRan && (progRan === 2 || !isPro)) return;
    progRan = isPro ? 2 : 1;
    computeProgress(isPro).then(function (p) { state = p; applyState(); }).catch(function () {});
  }

  var doneAsked = false, doneData = null;
  function paintDone() {
    var c = doneData; if (!c || !c.url) return;
    document.querySelectorAll('[data-cm-done]').forEach(function (el) {
      el.innerHTML = '<a class="cm-a cm-donea" href="' + esc(c.url) + '">' + AWARD_SVG + '<span><b>' + esc(c.track) + '</b> earned</span></a>';
      el.hidden = false;
    });
  }

  function fillCompleted() {
    if (doneAsked || !state || !token) return; doneAsked = true;
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('cm-done') || 'null'); } catch (e) {}
    var use = function (c) { doneData = c; paintDone(); };
    if (cached && cached.at > Date.now() - 600000) { use(cached.c); return; }
    fetch('/api/me/tracks', { headers: { Authorization: 'Bearer ' + token } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var got = null;
        ((j && j.tracks) || []).forEach(function (t) {
          if (!t.minted || !t.minted.public_id) return;
          if (!got || (t.minted.issued_at || 0) > got.at) {
            var nav = BY[t.roadmap_track];
            got = { at: t.minted.issued_at || 0, url: t.minted.verify_url, track: nav ? nav.name : t.name, cert: t.name };
          }
        });
        var c = got ? { url: got.url, track: got.track, cert: got.cert } : null;
        try { sessionStorage.setItem('cm-done', JSON.stringify({ at: Date.now(), c: c })); } catch (e) {}
        use(c);
      }).catch(function () {});
  }

  var feat = null, sheet = null;
  function applyState() {
    if (feat) feat.innerHTML = (signedIn && state) ? featCont(state) : featDefault();
    if (sheet) sheetState();
    paintDone();
  }

  /* ---------- mobile / tablet sheet (<=1023px) ---------- */
  function sheetRow(t) {
    var cur = isCurrent(t) ? ' is-current' : '';
    var tagHtml = t.free
      ? '<span class="cm-tag cm-tag-free">Free</span>'
      : (t.soon ? '<span class="cm-tag cm-tag-soon">Coming soon</span>' : '');
    return '<a class="cm-srow' + cur + '"' + rowAttrs(t) + '>' +
      tile(t, 18) +
      '<span class="cm-st">' +
        '<span class="cm-sn">' + t.name + '</span>' +
        '<span class="cm-sc">' + t.desc + '</span>' +
      '</span>' +
      tagHtml +
    '</a>';
  }

  function ctaFromPage() {
    var c = document.querySelector('.sitenav .snav-btn, nav.nav .snav-btn');
    var label = c ? (c.textContent || '').replace(/[\u2192>]+\s*$/, '').trim() : '';
    return { label: /^upgrade$/i.test(label) ? 'Upgrade to Pro' : 'Get Certified', href: '/pricing.html' };
  }

  function buildSheet() {
    var cta = ctaFromPage();
    var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 15 12 9 18 15"/></svg>';
    sheet = document.createElement('div');
    sheet.className = 'cm-sheet'; sheet.id = 'cm-sheet';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'Courses');
    sheet.innerHTML =
      '<div class="cm-top">' +
        '<a class="cm-brand" href="/"><img src="/logo-mark.svg" alt="" width="28" height="28">r-statistics.co</a>' +
        '<button class="cm-x" type="button" aria-label="Close menu">&times;</button>' +
      '</div>' +
      '<div class="cm-scroll">' +
        '<a class="cm-cont" data-cm-cont hidden></a>' +
        '<div class="cm-card">' +
          '<button class="cm-chd" type="button" aria-expanded="true" aria-controls="cm-cbody"><span class="cm-ct">Career tracks</span>' + CHEV + '</button>' +
          '<div class="cm-cbody" id="cm-cbody">' +
            LIVE.map(sheetRow).join('') +
            '<div class="cm-sup">' + UPCOMING.map(sheetRow).join('') + '</div>' +
            '<a class="cm-sall" href="' + R + '">Compare all tracks' + ARR + '</a>' +
          '</div>' +
        '</div>' +
        '<div class="cm-nav">' +
          '<a class="cm-nl" href="/dashboard.html" data-cm-dash hidden><span>Dashboard</span></a>' +
          '<a class="cm-nl" href="/tutorials/" data-cm-fw><span>Tutorials</span><span class="cm-chev" aria-hidden="true">&rsaquo;</span></a>' +
          '<a class="cm-nl" href="/exercises/" data-cm-fw><span>Practice</span><span class="cm-chev" aria-hidden="true">&rsaquo;</span></a>' +
          '<a class="cm-nl" href="/pricing.html"><span>Pricing</span></a>' +
          '<a class="cm-nl" href="/tools/"><span>Tools</span></a>' +
        '</div>' +
      '</div>' +
      '<div class="cm-pin"><a class="cm-pinb" href="' + esc(cta.href) + '">' + esc(cta.label) + ARR + '</a></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.cm-x').addEventListener('click', function () { closeSheet(true); });
    var chd = sheet.querySelector('.cm-chd'), cbody = sheet.querySelector('.cm-cbody');
    chd.addEventListener('click', function () {
      var on = chd.getAttribute('aria-expanded') !== 'true';
      chd.setAttribute('aria-expanded', on ? 'true' : 'false'); cbody.hidden = !on;
    });
    sheet.querySelectorAll('[data-cm-fw]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var h = a.getAttribute('href');
        var row = document.querySelector('.mnav-link[href="' + h + '"],.snav-dlink[href="' + h + '"]');
        if (!row || window.innerWidth > 1023) return;
        e.preventDefault(); closeSheet(false); row.click();
      });
    });
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(sheet.querySelectorAll('a[href],button'), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    sheetState();
  }

  function sheetState() {
    var dash = sheet.querySelector('[data-cm-dash]'); if (dash) dash.hidden = !signedIn;
    var c = sheet.querySelector('[data-cm-cont]');
    if (signedIn && state) {
      var t = BY[state.tk];
      c.href = state.resume;
      c.innerHTML =
        '<span class="cm-cr"><span class="cm-cn2">' + t.name + '</span><span class="cm-cs">Course ' + state.sec + ' of ' + state.secs + ' &middot; ' + state.pct + '%</span></span>' +
        '<span class="cm-bar" aria-hidden="true"><i style="width:' + state.pct + '%"></i></span>';
      c.setAttribute('aria-label', 'Continue ' + t.name + ', course ' + state.sec + ' of ' + state.secs + ', ' + state.pct + '% done');
      c.hidden = false;
    } else c.hidden = true;
  }

  var opener = null;
  function openSheet(from) {
    ensureCss();
    if (!sheet) buildSheet(); else sheetState();
    opener = from || null;
    document.documentElement.classList.add('cm-lock');
    sheet.classList.add('cm-open');
    setTimeout(function () { var x = sheet.querySelector('.cm-x'); if (x) x.focus(); }, 30);
  }

  function closeSheet(refocus) {
    if (!sheet || !sheet.classList.contains('cm-open')) return;
    sheet.classList.remove('cm-open');
    document.documentElement.classList.remove('cm-lock');
    if (refocus && opener && opener.focus) opener.focus();
  }

  /* ---------- wiring ---------- */
  function init() {
    var link = document.querySelector('.sitenav .snav-links a[href="/roadmap/"]') || document.querySelector('.nav a[href="/roadmap/"]');
    if (link && !link.closest('.rn-wrap')) desktop(link);
    Array.prototype.forEach.call(document.querySelectorAll('.mnav-link[href="/roadmap/"]'), function (a) {
      if (!a.querySelector('.ex-caret')) a.insertAdjacentHTML('beforeend', ' <span class="ex-caret" aria-hidden="true">&#9662;</span>');
    });
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('.mnav-link[href="/roadmap/"],.snav-dlink[href="/roadmap/"]');
      if (!a || window.innerWidth > 1023) return;
      e.preventDefault(); openSheet(a);
    });
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !sheet || !sheet.classList.contains('cm-open')) return;
      e.stopPropagation(); closeSheet(true);
    }, true);
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('.cm-drop [data-cm-sf], .cm-sheet [data-cm-sf]');
      if (!a) return;
      try { if (typeof gtag === 'function') gtag('event', 'nav_start_free_click', { track: a.getAttribute('data-cm-track') || '' }); } catch (_) {}
    }, true);
  }

  function ensureCss() {
    if (document.head.querySelector('link[data-cm-css]')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/www/courses-nav.css?v=' + CSS_V;
    l.setAttribute('data-cm-css', ''); document.head.appendChild(l);
  }

  function desktop(link) {
    ensureCss();
    var wrap = document.createElement('div'); wrap.className = 'rn-wrap';
    link.parentNode.insertBefore(wrap, link); wrap.appendChild(link);
    link.classList.add('rn-trigger');
    for (var ci = 0; ci < link.childNodes.length; ci++) {
      var tn = link.childNodes[ci];
      if (tn.nodeType === 3 && /^\s*Roadmap\s*$/.test(tn.nodeValue)) tn.nodeValue = tn.nodeValue.replace('Roadmap', 'Courses');
    }
    if (!link.querySelector('.ex-caret') && !link.querySelector('svg')) {
      link.insertAdjacentHTML('beforeend', '<svg class="nav-car" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>');
    }
    var drop = document.createElement('div');
    drop.className = 'cm-drop'; drop.id = 'cm-courses';
    drop.setAttribute('role', 'region'); drop.setAttribute('aria-label', 'Courses');
    drop.innerHTML = panelHTML();
    var bridge = document.createElement('div'); bridge.className = 'cm-bridge'; bridge.setAttribute('aria-hidden', 'true');
    wrap.appendChild(bridge); wrap.appendChild(drop);
    feat = drop.querySelector('[data-cm-feat]');
    link.setAttribute('aria-haspopup', 'true'); link.setAttribute('aria-expanded', 'false'); link.setAttribute('aria-controls', 'cm-courses');

    function fixOn() {
      var on = drop.querySelectorAll('a.on');
      if (!on.length) return;
      on.forEach(function (a) { a.classList.remove('on'); });
      link.classList.add('on');
    }
    setTimeout(fixOn, 0); window.addEventListener('load', fixOn);

    var open = false, via = '', closeT = null, hideT = null;
    function place() {
      var cw = document.documentElement.clientWidth || window.innerWidth;
      var pad = cw < 1160 ? 32 : 48;
      var w = Math.min(940, cw - pad);
      var header = link.closest('.sitenav') || link.closest('nav') || wrap.parentNode;
      var hb = header.getBoundingClientRect(), wb = wrap.getBoundingClientRect(), lb = link.getBoundingClientRect();
      var top = Math.round(hb.bottom - wb.top + 8);
      var left = Math.round((cw - w) / 2 - wb.left);
      var minLeft = Math.round(16 - wb.left);
      var maxLeft = Math.round(cw - 16 - w - wb.left);
      left = Math.max(minLeft, Math.min(left, maxLeft));
      drop.style.width = w + 'px';
      drop.style.left = left + 'px';
      drop.style.top = top + 'px';
      drop.style.maxHeight = Math.max(260, Math.floor(window.innerHeight - hb.bottom - 24)) + 'px';

      var bw = Math.min(w, 340);
      var bl = Math.round(lb.left + lb.width / 2 - bw / 2 - wb.left);
      bl = Math.max(left, Math.min(bl, left + w - bw));
      var bt = Math.round(lb.bottom - wb.top);
      bridge.style.left = bl + 'px';
      bridge.style.width = bw + 'px';
      bridge.style.top = bt + 'px';
      bridge.style.height = Math.max(0, top - bt) + 'px';
    }

    function setOpen(o, how) {
      if (o === open) return;
      clearTimeout(closeT); clearTimeout(hideT);
      open = o; via = o ? how : '';
      if (o) { wrap.classList.add('cm-shown'); place(); fillCompleted(); void drop.offsetWidth; }
      else hideT = setTimeout(function () { if (!open) wrap.classList.remove('cm-shown'); }, 170);
      wrap.classList.toggle('rn-open', o);
      document.documentElement.classList.toggle('cm-dopen', o);
      link.setAttribute('aria-expanded', o ? 'true' : 'false');
      if (o && how === 'key') setTimeout(function () { var f = drop.querySelector('a[href]'); if (f) f.focus(); }, 40);
    }

    function canHover() { return window.innerWidth > 1023 && window.matchMedia('(hover:hover)').matches; }
    wrap.addEventListener('mouseenter', function () { if (canHover()) { clearTimeout(closeT); setOpen(true, 'hover'); } });
    wrap.addEventListener('mouseleave', function () { if (canHover() && open) closeT = setTimeout(function () { setOpen(false); }, 160); });
    link.addEventListener('click', function (e) {
      if (window.innerWidth <= 1023) return;
      e.preventDefault();
      if (e.detail === 0) { setOpen(!open, 'key'); return; }
      if (open && via === 'hover') return;
      setOpen(!open, 'click');
    });
    link.addEventListener('keydown', function (e) {
      if (window.innerWidth <= 1023) return;
      if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); setOpen(!open, 'key'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true, 'key'); else { var f = drop.querySelector('a[href]'); if (f) f.focus(); } }
    });
    document.addEventListener('click', function (e) { if (open && !wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !open) return;
      var inside = wrap.contains(document.activeElement);
      setOpen(false); if (inside) link.focus();
    });
    wrap.addEventListener('focusout', function (e) { if (open && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
    window.addEventListener('resize', function () { if (open) { if (window.innerWidth <= 1023) setOpen(false); else place(); } });
  }

  document.addEventListener('auth-hydrated', function (e) {
    var me = e && e.detail && e.detail.me;
    if (e && e.detail && e.detail.token) token = e.detail.token;
    if (me && me.user) { signedIn = true; refresh(!!me.pro); }
    else if (signedIn) { signedIn = false; state = null; applyState(); }
  });

  function boot() {
    init();
    var b = document.body;
    if (b && b.classList.contains('state-pro')) { signedIn = true; refresh(b.classList.contains('pro')); }
  }
  if (document.readyState !== 'loading') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
