/* Track page v2 behaviour: the gated player, localized plan prices, and the
   one-time offer.

   Three deliberate choices, each because the alternative is worse:

   1. The player is a poster until someone asks to run it. Mounting the real
      lesson on page load would pull the R runtime into a landing page for
      every visitor, nearly all of whom are reading. The poster carries the
      real first step's words, so it is a preview rather than a picture.

   2. Prices are localized by Paddle at runtime, and the page stays on the
      baked USD if Paddle is not configured. Same dormancy rule as
      pricing.html: no client token means no localized figures, never a
      half-localized page.

   3. The offer mints a code server side when the dialog is shown, and never
      displays one on page load. That rule is already set in /api/offer: a
      code handed to a page load is a code that leaks. Checkout is reached by
      deep-linking /pricing.html?code=..., so there is one checkout path on
      the site and not a second copy of the Paddle controller here. */
(function () {
  'use strict';

  var body = document.body;
  var me = null;          // filled by auth-hydrated
  var hydrated = false;

  /* A third local copy of the beacon in lesson-mode.js, for the same reason
     announce-bar.js has the second: lesson-mode.js is content-hashed into 416
     pages, so exporting its helper would mean a full rebuild to share fifteen
     lines, and a separate shared file would cost every page another request.
     Same endpoint, same `rsc-aid` key, same payload, so the rows join up.

     Every name sent here must be in the SIGNALS allowlist in
     functions/api/signal.ts, which drops anything else without a word. */
  function anonId() {
    try {
      var a = localStorage.getItem('rsc-aid');
      if (!a) {
        a = Math.random().toString(36).slice(2, 12);
        localStorage.setItem('rsc-aid', a);
      }
      return a;
    } catch (e) { return ''; }
  }

  function signal(sig, meta, onceKey) {
    try {
      if (onceKey) {
        var k = 'rs-sig:' + sig + ':' + location.pathname + ':' + onceKey;
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, '1');
      }
      fetch('/api/signal', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          s: sig, p: location.pathname, m: String(meta || ''), a: anonId()
        })
      }).catch(function () {});
    } catch (e) { /* measurement must never break the page */ }
  }

  /* Which track, read off the path. There is no track key in the markup, and
     adding one would mean editing fourteen pages to learn something the URL
     already says. The overview and the track page are distinguished because
     they are different intentions: one is being read, the other is being
     used. */
  function trackInfo() {
    var m = /\/roadmap\/v2\/([a-z0-9-]+?)(-overview)?\.html$/i.exec(location.pathname);
    if (!m) return null;
    return { track: m[1].toLowerCase(), page: m[2] ? 'overview' : 'track' };
  }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ------------------------------------------------------------- rail --- */

  /* The rail is the navigation: a click loads that lesson into the player and
     stays on this page. A locked lesson loads exactly as a free one does,
     because the lesson's own gate IS the lock and it shows a real preview
     first. All this page adds is the one thing the gate does not say, the
     price, which is why the plan box appears only then. */
  function initRail() {
    var wrap = $('[data-rmx-player]');
    var pro = $('.rmx-pro');
    var links = $$('[data-rmx-lesson]');
    if (!wrap || !links.length) return;

    function select(a, load, fromClick) {
      var slug = a.getAttribute('data-rmx-lesson');
      if (!slug) return;
      for (var i = 0; i < links.length; i++) links[i].removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      if (load) {
        var lt = a.querySelector('.rmx-lt');
        setLesson(slug, lt ? lt.textContent.trim() : slug, a.getAttribute('data-pro') === '1');
      }
      if (pro) {
        if (a.getAttribute('data-pro') === '1' && !userPro()) pro.removeAttribute('hidden');
        else pro.setAttribute('hidden', '');
      }
      try { history.replaceState(null, '', '#' + slug); } catch (e) {}
      // only pull the page up when the player is not already in view
      if (fromClick && wrap.getBoundingClientRect().top < 0) {
        wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        // modified clicks are left alone so "open in a new tab" still works
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        select(a, true, true);
      });
    });

    function bySlug(slug) {
      for (var i = 0; i < links.length; i++) {
        if (links[i].getAttribute('data-rmx-lesson') === slug) return links[i];
      }
      return null;
    }

    var hash = (location.hash || '').replace(/^#/, '');
    var deep = hash ? bySlug(hash) : null;
    if (deep) { select(deep, true, false); return; }

    // nothing asked for: mark the lesson the frame already holds
    var href = wrap.getAttribute('data-lesson-href') || '';
    var first = bySlug(href.replace(/^\//, '').replace(/\.html$/, ''));
    if (first) first.setAttribute('aria-current', 'true');
  }

  /* ------------------------------------------------------------ player --- */

  /* The player has three states and the script decides which from who is
     asking, not from what was clicked:

       signin  a free lesson, nobody signed in. The lesson is loaded and
               readable, with a light scrim and a play button over it: what
               the overlay withholds is the use of it, not the sight of it.
       locked  a Pro lesson and no Pro plan. A lock, no play button, and the
               lesson is never requested, so there is nothing to read in the
               markup or lift out with devtools.
       open    mounted and running.

     The cover's blurred bars are an empty skeleton rather than the real text
     dimmed, which is the difference between hiding a lesson and pretending
     to. */
  var P = { wrap: null, slug: '', title: '', pro: false };

  function userPro() { return !!(me && me.pro); }
  function anon() { return body.classList.contains('state-anon') || (hydrated && !(me && me.user)); }

  function mountFrame() {
    if (!P.wrap) return;
    var src = '/' + P.slug + '.html';
    var f = $('iframe.rmx-frame', P.wrap);
    if (f) {
      if (f.getAttribute('src') !== src) f.setAttribute('src', src);
      return;
    }
    f = document.createElement('iframe');
    f.className = 'rmx-frame';
    f.setAttribute('title', P.title + ', interactive lesson');
    f.addEventListener('load', function () { dressFrame(f); });
    f.setAttribute('src', src);
    P.wrap.appendChild(f);
  }

  function dropFrame() {
    if (!P.wrap) return;
    var f = $('iframe.rmx-frame', P.wrap);
    if (f && f.parentNode) f.parentNode.removeChild(f);
  }

  function renderPlayer() {
    if (!P.wrap) return;
    var logicalState = (P.pro && !userPro()) ? 'locked' : (anon() ? 'signin' : 'open');
    /* Option 1 Full-Bleed Unified Workspace: always let the real embedded
       lesson player render live without the legacy cover curtain. Free lessons
       are immediately interactive right in the page, and Pro lessons show the
       lesson player's own sharp v5 Unlock Pro Access modal cleanly inside the
       full-bleed stage. Analytics still report logicalState cleanly. */
    P.wrap.setAttribute('data-state', 'open');

    var pro = $('.rmx-pro');
    if (pro) {
      if (P.pro && !userPro()) pro.removeAttribute('hidden');
      else pro.setAttribute('hidden', '');
    }

    var ti = hydrated ? trackInfo() : null;
    if (ti) signal('track_lesson', ti.track + '|' + logicalState, logicalState);

    mountFrame();
  }

  function setLesson(slug, title, pro) {
    P.slug = slug;
    P.title = title || slug;
    P.pro = !!pro;
    renderPlayer();
  }

  function initPlayer() {
    P.wrap = $('[data-rmx-player]');
    if (!P.wrap) return;
    var href = P.wrap.getAttribute('data-lesson-href') || '';
    P.slug = href.replace(/^\//, '').replace(/\.html$/, '');
    P.title = P.wrap.getAttribute('data-lesson-title') || P.slug;
    P.pro = false;   // the opening lesson is always a free one

    var play = $('[data-rmx-play]', P.wrap);
    if (play) {
      play.addEventListener('click', function (e) {
        // a modified click keeps working as the plain link it is
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        if (anon() && window.rsSignin && typeof window.rsSignin.open === 'function') {
          /* Back to this page with the lesson in the hash, so they return to
             the lesson they asked for rather than the top of the track. */
          window.rsSignin.open({
            next: location.pathname + '#' + P.slug,
            trigger: 'track-player'
          });
          return;
        }
        P.wrap.setAttribute('data-state', 'open');
        mountFrame();
      });
    }
    renderPlayer();
  }

  /* Two things have to go inside the frame or the embed gives itself away: the
     site navbar, which would be the second one on the page, and the lesson's
     own course rail, which repeats what this page lists on both sides of the
     player and costs 264px of reading width. Hiding them from the parent keeps
     the change here rather than in 1,300 lesson pages and their shared CSS.
     .lm-app is position:fixed and offset below the navbar, so it is lifted. */
  var EMBED_CSS =
    'body > .container, footer.rsft, .fbanner, #mobile-sidebar { display: none !important; }' +
    '.rs-announce { display: none !important; }' +
    '.lm-app { top: 0 !important; height: 100vh !important; height: 100dvh !important; }' +
    '.lm-body > .lm-rail { display: none !important; }' +
    '.lm-top .lm-exit, .lm-top .lm-rail-toggle, .lm-top .lm-cert { display: none !important; }' +
    '.lm-crumbs a { pointer-events: none; color: inherit; text-decoration: none; }' +
    '.rmx-popout { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: #475569; text-decoration: none; padding: 5px 10px; border-radius: 7px; border: 1px solid #d8e0eb; background: #f8fafc; white-space: nowrap; transition: color .14s, border-color .14s, background .14s; }' +
    '.rmx-popout:hover { color: #0f172a; border-color: #94a3b8; background: #fff; }' +
    '.rmx-popout svg { width: 12px; height: 12px; display: block; }' +
    '@media (max-width: 640px) { .rmx-popout span { display: none; } .rmx-popout { padding: 6px; } }';

  var POPOUT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

  function injectPopoutButton(d) {
    try {
      var tr = d.querySelector('.lm-top-right');
      if (!tr || tr.querySelector('.rmx-popout')) return;
      var a = d.createElement('a');
      a.className = 'rmx-popout';
      a.href = '/' + P.slug + '.html';
      a.target = '_top';
      a.title = 'Open standalone full-screen lesson';
      a.innerHTML = '<span>Full screen</span>' + POPOUT_SVG;
      var fs = tr.querySelector('.lm-fs');
      if (fs) { fs.style.display = 'none'; tr.insertBefore(a, fs); }
      else tr.appendChild(a);
    } catch (e) {}
  }

  function dressFrame(f) {
    /* Every reach into the frame is wrapped. A page that cannot tidy the frame
       should still show a working lesson, never a broken one. */
    try {
      var d = f.contentDocument;
      if (!d || !d.head) return;
      if (!d.getElementById('rmx-embed')) {
        var s = d.createElement('style');
        s.id = 'rmx-embed';
        s.textContent = EMBED_CSS;
        d.head.appendChild(s);
        routeFrameLinks(d);
      }
      injectPopoutButton(d);
      setTimeout(function () { injectPopoutButton(d); syncRailProgress(); }, 350);
    } catch (e) {}
  }

  /* Sync completed lessons from shared rsc-course-v1:<courseId> localStorage
     into the unified Deep Forest rail so checkmarks and progress stay live. */
  function syncRailProgress() {
    try {
      var rows = $$('.rmx-rail a.rmx-l[data-slug]');
      if (!rows.length) return;
      var completed = {};
      var seenCourses = {};
      rows.forEach(function (r) {
        var cid = r.getAttribute('data-course');
        if (!cid || seenCourses[cid]) return;
        seenCourses[cid] = true;
        try {
          var raw = JSON.parse(localStorage.getItem('rsc-course-v1:' + cid) || '{}');
          if (raw && raw.completed) {
            Object.keys(raw.completed).forEach(function (k) { if (raw.completed[k]) completed[k] = true; });
          }
        } catch (e) {}
      });
      var doneCount = 0;
      rows.forEach(function (r) {
        var slug = r.getAttribute('data-slug');
        var isDone = !!completed[slug];
        r.classList.toggle('is-done', isDone);
        var mk = r.querySelector('.rmx-mk');
        if (mk) {
          if (isDone) {
            if (!mk.getAttribute('data-orig-n')) mk.setAttribute('data-orig-n', mk.textContent || '');
            mk.innerHTML = '&#10003;';
          } else if (mk.getAttribute('data-orig-n')) {
            mk.textContent = mk.getAttribute('data-orig-n');
          }
        }
        if (isDone) doneCount++;
      });
      var doneEl = $('[data-rmx-done]');
      if (doneEl) doneEl.textContent = doneCount + ' done';
      var barEl = $('[data-rmx-bar]');
      if (barEl) barEl.style.width = Math.round((doneCount / Math.max(1, rows.length)) * 100) + '%';
      /* Mirror completion state onto the connected overview spine nodes,
         course certificate rows, and roadmap course index */
      var doneByCourse = {};
      $$('a.ov-row[data-slug]').forEach(function (ovRow) {
        var slug = ovRow.getAttribute('data-slug');
        var cid = ovRow.getAttribute('data-course') || '';
        var isDone = !!completed[slug];
        ovRow.classList.toggle('is-done', isDone);
        var nd = ovRow.querySelector('.ov-node');
        if (nd) nd.innerHTML = isDone ? '&#10003;' : '';
        if (cid && isDone) doneByCourse[cid] = (doneByCourse[cid] || 0) + 1;
      });
      $$('.ov-sec[data-sec-course]').forEach(function (sec) {
        var cid = sec.getAttribute('data-sec-course');
        var tot = parseInt(sec.getAttribute('data-sec-total') || '0', 10) || 0;
        var dn = doneByCourse[cid] || 0;
        var earned = tot > 0 && dn >= tot;
        sec.classList.toggle('is-done', earned);
        var bar = sec.querySelector('[data-sec-bar]');
        if (bar) bar.style.width = (tot > 0 ? Math.round((dn / tot) * 100) : 0) + '%';
        var dot = sec.querySelector('.ov-step-dot');
        if (dot) {
          if (earned) {
            if (!dot.getAttribute('data-orig-n')) dot.setAttribute('data-orig-n', dot.textContent || '');
            dot.innerHTML = '&#10003;';
          } else if (dot.getAttribute('data-orig-n')) {
            dot.textContent = dot.getAttribute('data-orig-n');
          }
        }
      });
      $$('.ov-course-cert[data-cert-course]').forEach(function (cc) {
        var cid = cc.getAttribute('data-cert-course');
        var tot = parseInt(cc.getAttribute('data-cert-total') || '0', 10) || 0;
        var dn = doneByCourse[cid] || 0;
        var earned = tot > 0 && dn >= tot;
        cc.classList.toggle('is-earned', earned);
        var st = cc.querySelector('[data-cert-status]');
        if (st) {
          if (earned) st.textContent = 'Earned';
          else if (dn > 0) st.textContent = dn + ' of ' + tot + ' done';
        }
      });
    } catch (e) {}
  }

  /* A link inside the frame must never strand a reader in it. The lesson's own
     gate offers previous and next lessons and a way back to the course, and
     followed inside the frame those would render a page with its navigation
     hidden and no way out. Another lesson loads into the player and moves the
     rail with it; anything else leaves the frame for the real window. */
  function routeFrameLinks(d) {
    d.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      if (a.classList && a.classList.contains('rmx-popout')) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var url;
      try { url = new URL(href, d.baseURI); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === '/signin.html' || url.pathname === '/signin') {
        e.preventDefault();
        var backNext = location.pathname + (P.slug ? '#' + P.slug : '');
        var trig = url.searchParams.get('trig') || 'track-player-gate';
        var emailParam = url.searchParams.get('email') || '';
        var qs = '?next=' + encodeURIComponent(backNext) + '&src=' + encodeURIComponent(location.pathname) + '&trig=' + encodeURIComponent(trig);
        if (emailParam) qs += '&email=' + encodeURIComponent(emailParam);
        if (!emailParam && window.rsSignin && typeof window.rsSignin.open === 'function') {
          window.rsSignin.open({ next: backNext, trigger: trig });
        } else {
          window.location.href = '/signin.html' + qs;
        }
        return;
      }
      var slug = url.pathname.replace(/^\//, '').replace(/\.html$/, '');
      var row = null;
      try { row = document.querySelector('[data-rmx-lesson="' + slug.replace(/["\\]/g, '') + '"]'); } catch (err) {}
      e.preventDefault();
      if (row) row.click(); else window.location.href = url.href;
    }, true);
  }

  /* ------------------------------------------------------------ prices --- */

  function money(amount, currency) {
    var n = parseInt(amount, 10);
    if (!isFinite(n)) return '';
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency', currency: currency || 'USD',
        minimumFractionDigits: 0, maximumFractionDigits: 0
      }).format(n / 100);
    } catch (e) { return (n / 100).toFixed(0) + ' ' + (currency || ''); }
  }

  function localizePrices() {
    var slots = Array.prototype.slice.call(document.querySelectorAll('[data-rmx-price]'));
    if (!slots.length) return;
    fetch('/api/_auth-config', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (cfg) {
        var p = cfg && cfg.paddle;
        if (!p || !p.clientToken) return;          // dormant: keep the baked USD
        var aa = (p.prices && p.prices.allaccess) || {};
        var ids = { year: aa.year, quarter: aa.quarter, month: aa.month, lifetime: p.prices && p.prices.lifetime };
        /* Quarterly is the one plan that may not be provisioned. Remove the
           row rather than leave it showing the baked USD fallback above a
           button that cannot resolve a price. */
        if (!ids.quarter) dropOpt('quarter');
        var items = [];
        /* The monthly price is previewed although nothing shows it: the saving
           and the per-month equivalent are worked out from the real localized
           figures, because a saving calculated in dollars is wrong in rupees
           and the page would be quoting one while charging the other. */
        ['year', 'quarter', 'month', 'lifetime'].forEach(function (k) {
          if (ids[k] && items.indexOf(ids[k]) < 0) items.push(ids[k]);
        });
        if (!items.length) return;
        loadPaddle(p, function () {
          window.Paddle.PricePreview({ items: items.map(function (id) { return { priceId: id, quantity: 1 }; }) })
            .then(function (r) {
              var lines = (r && r.data && r.data.details && r.data.details.lineItems) || [];
              var byId = {}, raw = {};
              var ccy = (r && r.data && r.data.currencyCode) || 'USD';
              lines.forEach(function (li) {
                var pid = li.price && li.price.id;
                if (!pid) return;
                byId[pid] = (li.formattedTotals && li.formattedTotals.total) || '';
                raw[pid] = parseInt((li.totals && li.totals.total) || '0', 10);
              });
              slots.forEach(function (el) {
                var txt = byId[ids[el.getAttribute('data-rmx-price')]];
                if (txt) el.textContent = txt;
              });
              restate(raw, ids, ccy);
            }).catch(function () {});
        });
      }).catch(function () {});
  }

  /* Remove a plan row the catalog does not carry, so the panel never shows a
     price nobody can buy. */
  function dropOpt(term) {
    var el = $('[data-rmx-opt="' + term + '"]');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  /* The per-month equivalents and the annual saving, from the figures Paddle
     actually quoted this visitor, because a saving worked out in dollars is
     wrong in rupees. A term whose price is missing loses its badge rather than
     guessing one: a wrong discount claim is worse than none. Quarterly has no
     badge by design, so the annual saving stays the one number in the box. */
  function restate(raw, ids, ccy) {
    var month = raw[ids.month];
    [['year', 12], ['quarter', 3]].forEach(function (pair) {
      var term = pair[0], months = pair[1], total = raw[ids[term]];
      var pm = $('[data-rmx-permonth="' + term + '"]');
      var save = $('[data-rmx-save="' + term + '"]');
      if (!total || !month) { if (save) save.style.display = 'none'; return; }
      if (pm) {
        try {
          pm.textContent = 'about ' + new Intl.NumberFormat(undefined, {
            style: 'currency', currency: ccy, maximumFractionDigits: 0
          }).format(total / months / 100) + ' a month';
        } catch (e) {}
      }
      if (save) {
        var pct = Math.round((1 - (total / months) / month) * 100);
        if (pct > 0) save.textContent = 'save ' + pct + '%';
        else save.style.display = 'none';
      }
    });
  }

  /* The plan rows are a choice, not cards to compare, so picking one moves
     where the button goes. */
  function initPlans() {
    var opts = $$('[data-rmx-opt]');
    var buy = $('[data-rmx-buy]');
    if (!opts.length) return;

    function aim(term) {
      if (!buy) return;
      buy.setAttribute('data-rmx-term', term || 'year');
      buy.href = term === 'lifetime' ? '/pricing.html#lifetime' : '/pricing.html#plans';
    }

    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        opts.forEach(function (x) {
          x.classList.remove('on');
          x.setAttribute('aria-pressed', 'false');
        });
        b.classList.add('on');
        b.setAttribute('aria-pressed', 'true');
        aim(b.getAttribute('data-rmx-opt'));
      });
    });

    /* Quarterly is sold here and deliberately not on the pricing page, so
       sending a quarterly buyer there would land them on a page without the
       plan they just picked. It opens Paddle from this page instead, through
       the same checkout every other purchase goes through, so the customData
       the entitlement webhook reads is built in exactly one place. The href
       stays a working fallback if that script never loads. */
    if (buy) {
      var on = $('[data-rmx-opt].on');
      aim(on ? on.getAttribute('data-rmx-opt') : 'year');
      buy.addEventListener('click', function (ev) {
        if (buy.getAttribute('data-rmx-term') !== 'quarter') return;
        if (!window.rsCheckout) return;
        ev.preventDefault();
        window.rsCheckout.open('allaccess', { term: 'quarter' });
      });
    }
  }

  function loadPaddle(cfg, done) {
    if (window.Paddle) { try { done(); } catch (e) {} return; }
    var s = document.createElement('script');
    s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
    s.onload = function () {
      try {
        window.Paddle.Environment.set(cfg.environment === 'production' ? 'production' : 'sandbox');
        window.Paddle.Initialize({ token: cfg.clientToken });
        done();
      } catch (e) {}
    };
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------- offer --- */

  var offerShown = false;

  /* Minutes and seconds, in two boxes. Hours are folded into the minutes
     rather than shown, because a clock that reads 01:00:00 is a deadline and
     one that reads 59:12 is a decision. */
  function countdown(mm, ss, until, onEnd) {
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var left = until - Math.floor(Date.now() / 1000);
      if (left <= 0) {
        mm.textContent = '00'; ss.textContent = '00';
        if (onEnd) onEnd();
        return;
      }
      mm.textContent = pad(Math.floor(left / 60));
      ss.textContent = pad(left % 60);
      setTimeout(tick, 1000);
    }
    tick();
  }

  function showOffer(o) {
    var dlg = $('#rmxOffer');
    if (!dlg || offerShown) return;
    offerShown = true;
    var pct = $('[data-rmx-pct]', dlg);
    if (pct) pct.textContent = o.percent + '%';
    var code = $('[data-rmx-code]', dlg);
    if (code) code.textContent = o.code;
    /* What the coupon covers comes from the server, which derives it from the
       same price list it restricted the Paddle discount to. If Lifetime is not
       configured there, the dialog stops claiming it. */
    var applies = $('[data-rmx-applies]', dlg);
    if (applies && o.applies) applies.textContent = o.applies;
    var cta = $('[data-rmx-take]', dlg);
    if (cta) {
      cta.href = '/pricing.html?code=' + encodeURIComponent(o.code) + '&src=track';
      cta.textContent = 'Use ' + o.percent + '% coupon →';
    }
    var mm = $('[data-rmx-mm]', dlg), ss = $('[data-rmx-ss]', dlg);
    if (mm && ss && o.expires_at) {
      countdown(mm, ss, o.expires_at, function () {
        /* Expired while open. Saying so beats leaving a dead button that
           fails at checkout. */
        if (cta) { cta.removeAttribute('href'); cta.textContent = 'This offer has expired'; }
      });
    }

    /* Copy puts the code on the clipboard and says so in place, because a
       button that reports nothing leaves people clicking it twice. */
    var cp = $('[data-rmx-copy]', dlg);
    if (cp) {
      cp.addEventListener('click', function () {
        var label = $('.cplab', cp) || cp;
        function said(t) { label.textContent = t; setTimeout(function () { label.textContent = 'Copy'; }, 1600); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(o.code).then(function () { said('Copied'); }).catch(function () { said('Press Ctrl C'); });
        } else { said('Press Ctrl C'); }
      });
    }

    dlg.classList.add('on');
    dlg.setAttribute('aria-hidden', 'false');
    var close = $('.ox', dlg);
    if (close) close.focus();
  }

  function closeOffer() {
    var dlg = $('#rmxOffer');
    if (!dlg) return;
    dlg.classList.remove('on');
    dlg.setAttribute('aria-hidden', 'true');
  }

  function armOffer() {
    var target = $('[data-rmx-offertrigger]');
    var dlg = $('#rmxOffer');
    if (!target || !dlg || !('IntersectionObserver' in window)) return;

    /* Signed-in and not paying is decided by the server, not here: the browser's
       idea of a plan lags a lapsed one, and offering a discount on a plan
       somebody already holds is the one outcome worth engineering against. */
    var io = new IntersectionObserver(function (entries, obs) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      obs.disconnect();
      fetch('/api/offer/once', { method: 'POST', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (o) { if (o && o.code && o.percent) showOffer(o); })
        .catch(function () {});
    }, { rootMargin: '0px 0px -25% 0px' });
    io.observe(target);

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.classList && e.target.classList.contains('ox'))) closeOffer();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeOffer();
    });
  }

  /* ------------------------------------------- course certificates --- */

  /* Every Course Certificate row ships inert from the builder, carrying the
     progress line a signed-out reader should see. Only once auth-hydrated
     says who is asking can a row become a control, so the whole tier is
     hydrated from one call to /api/me/tracks?include=courses. That slice adds
     no database work: the endpoint already loaded solves, certificates and
     plan scope for the track tier and reuses all three.

     Four states, in the order they are checked. Held beats earnable beats
     blocked beats progress, because a learner who already owns the credential
     should never be shown a price.

     No capsule shapes and no uppercase kickers here (AGENTS.md section 3):
     the control is a square-cornered link or button that says what it does. */

  var certToken = null;
  var certHydrated = false;

  function certRows() {
    return Array.prototype.slice.call(
      document.querySelectorAll('.ov-course-cert[data-cert-course]'));
  }

  function certStatusEl(row) { return row.querySelector('[data-cert-status]'); }

  /* The row turns into a link. Replacing the status span outright would drop
     the data-cert-status hook the next render needs, so its contents are
     swapped and the element itself kept. */
  function certSetAction(row, kind, label, href) {
    var el = certStatusEl(row);
    if (!el) return;
    el.textContent = '';
    var node = document.createElement(href ? 'a' : 'button');
    node.className = 'ov-cc-act is-' + kind;
    if (href) { node.setAttribute('href', href); } else { node.setAttribute('type', 'button'); }
    node.appendChild(document.createTextNode(label + ' '));
    var ar = document.createElement('span');
    ar.setAttribute('aria-hidden', 'true');
    ar.innerHTML = '&rarr;';
    node.appendChild(ar);
    el.appendChild(node);
    return node;
  }

  function certSetText(row, text) {
    var el = certStatusEl(row);
    if (el) el.textContent = text;
  }

  function certShowEarned(row, verifyUrl) {
    row.classList.add('is-earned');
    certSetAction(row, 'view', 'View certificate', verifyUrl);
  }

  function certClaim(row, courseId, btn) {
    if (!certToken) return;
    btn.disabled = true;
    btn.classList.add('is-busy');
    var original = btn.textContent;
    btn.textContent = 'Claiming...';
    fetch('/api/cert/mint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + certToken },
      body: JSON.stringify({ track_id: 'course:' + courseId })
    })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) {
        if (d && d.verify_url) {
          certShowEarned(row, d.verify_url);
          signal('course_cert_claimed', courseId);
          return;
        }
        /* The mint refused. It is the only authority on eligibility and plan
           scope, so its answer replaces whatever this page believed. */
        btn.disabled = false;
        btn.classList.remove('is-busy');
        btn.textContent = original;
        if (d && d.error === 'pro_required') {
          certSetAction(row, 'lock', 'Unlock with Pro', '/pricing.html');
        } else if (d && d.message) {
          certSetText(row, d.message);
        }
      })
      .catch(function () {
        btn.disabled = false;
        btn.classList.remove('is-busy');
        btn.textContent = original;
      });
  }

  function certRender(row, c) {
    if (c.minted && c.minted.verify_url) { certShowEarned(row, c.minted.verify_url); return; }
    if (c.claimable) {
      var btn = certSetAction(row, 'claim', 'Claim certificate', null);
      if (btn) {
        btn.addEventListener('click', function () {
          certClaim(row, c.course_id, btn);
        });
      }
      return;
    }
    if (c.eligible && c.block === 'needs_pro') {
      certSetAction(row, 'lock', 'Unlock with Pro', '/pricing.html');
      return;
    }
    /* Still working through it. Checks are the real bar, so once any are
       solved the row counts those rather than lessons. */
    if (c.solved > 0 && c.total_exercises > 0) {
      certSetText(row, c.solved + ' of ' + c.total_exercises + ' checks');
    }
  }

  function hydrateCourseCerts() {
    if (certHydrated) return;
    var rows = certRows();
    if (!rows.length) return;
    certHydrated = true;
    fetch('/api/me/tracks?include=courses', {
      headers: certToken
        ? { 'Accept': 'application/json', 'Authorization': 'Bearer ' + certToken }
        : { 'Accept': 'application/json' },
      credentials: 'same-origin'
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.courses) return;
        var byId = {};
        for (var i = 0; i < d.courses.length; i++) byId[d.courses[i].course_id] = d.courses[i];
        rows.forEach(function (row) {
          var c = byId[row.getAttribute('data-cert-course')];
          if (c) { try { certRender(row, c); } catch (err) {} }
        });
      })
      .catch(function () {});
  }

  /* -------------------------------------------------------------- init --- */

  /* Who is asking only becomes known here, so the cover is re-decided: a
     signed-in reader gets the lesson mounted without touching anything, and a
     Pro subscriber gets the starred ones too. */
  document.addEventListener('auth-hydrated', function (e) {
    hydrated = true;
    me = (e.detail && e.detail.me) || null;
    certToken = (e.detail && e.detail.token) || null;
    try { renderPlayer(); } catch (err) {}
    /* Signed in only. A signed-out reader keeps the progress copy the builder
       shipped, which is the honest state for someone with no progress to show. */
    if (me && me.user) { try { hydrateCourseCerts(); } catch (err) {} }
  });

  function init() {
    initPlayer();
    initRail();
    syncRailProgress();
    window.addEventListener('storage', syncRailProgress);
    initPlans();
    localizePrices();
    armOffer();
    /* The number that did not exist. Cloudflare's daily top-15 never lists a
       track page because they sit under the cutoff, so until now the only
       honest answer to "how many people opened a course page" was that
       nobody knew. Deduped per session per path. */
    var ti = trackInfo();
    if (ti) signal('track_view', ti.track + '|' + ti.page, 'v');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
