/* lesson-mode.js - interactive lesson player (post_type: LESSON).
 *
 * Builds a full-screen overlay from the .lesson-step nodes md2lesson emits,
 * shows one step at a time, gates Continue on quizzes/try-its, mounts widgets
 * when their step is shown, persists resume state, reports solves to the
 * exercise grading backend (shared XP/streak), and preview-gates Pro lessons.
 *
 * Consumes the contract in _build/lesson-contract.md. With no JS, the steps
 * render as a normal crawlable document and none of this runs.
 */
(function () {
  'use strict';

  var PREVIEW_STEPS = 2;            // free preview before the Pro paywall
  var RESUME_KEY = 'rsc-lesson-v1:' + location.pathname;
  // A u&t token in the URL means this open arrived from a sequence email.
  // One GA4 event marks the arrival (the funnel step between the email
  // click and lesson_step_shown). The token stays in the URL on purpose:
  // signed-out readers need it to survive a reload within the window.
  try {
    var _q = new URLSearchParams(location.search);
    if (_q.get('u') && _q.get('t') && typeof gtag === 'function') {
      gtag('event', 'email_lesson_open', { lesson: location.pathname.slice(1).replace(/[.]html?$/i, '') });
    }
  } catch (e) {}

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    var content = document.getElementById('content') || document.body;
    var steps = Array.prototype.slice.call(content.querySelectorAll('.lesson-step'));
    if (!steps.length) return;

    var body = document.body;
    var ds = body.dataset || {};
    var access = (body.getAttribute('data-lesson-access') || 'free').toLowerCase();
    // Windowed = a daily-email lesson. Hoisted because the chrome below needs it.
    // Every daily-lesson behaviour in this file is gated on it; a track lesson
    // never reaches any of it.
    var windowed = access === 'windowed';
    var courseTitle = ds.courseTitle || 'Course';
    // the lesson's own title is its cover-step H2 (this is what the roadmap row shows); the
    // course title stays as the exit target + rail header. Keeps chrome == roadmap == cover.
    var lessonTitle = (function () {
      var h = steps[0] && steps[0].querySelector('h2');
      if (!h) return courseTitle;
      var c = h.cloneNode(true);                       // drop any heading anchor-link ("#") before reading
      Array.prototype.forEach.call(c.querySelectorAll('a'), function (a) { if ((a.textContent || '').trim() === '#') a.parentNode.removeChild(a); });
      var t = (c.textContent || '').trim().replace(/^#\s*/, '').replace(/\s*#$/, '').trim();
      return t || courseTitle;
    })();
    var lessonKind = (ds.lessonKind || '').toLowerCase();       // 'quiz' for a section quiz
    var showCounter = !!(ds.courseLesson && ds.courseTotal) && lessonKind !== 'quiz';
    var landing = ds.courseLanding || '/';
    var nextHref = ds.courseNext || '';
    var prevHref = ds.coursePrev || '';   // on the page already; the gate uses it
    var total = steps.length;
    var courseId = ds.courseId || '';
    var curSlug = location.pathname.replace(/^\//, '').replace(/index\.html?$/i, '').replace(/\.html?$/i, '').replace(/\/$/, '');
    var COURSE_KEY = 'rsc-course-v1:' + courseId;
    var railCourse = null;
    var allCourses = [];          // every course in courses.json (for the drill-up rail)
    var trackIndex = null;        // {track, trackLabel, sections:{n:{n,label,courses[]}}} for the current track
    var railLevel = 'lessons';    // in-player drill-up: 'lessons' | 'section' | 'track'
    var curSection = null;        // the current lesson's section number
    var viewSection = null;       // section shown at the 'section' level (defaults to curSection)
    var railWired = false;        // the delegated rail click handler is attached once

    /* ---- resume state ---- */
    var metaEl = content.querySelector('.lm-meta');
    var targetMinutes = parseFloat((metaEl && metaEl.getAttribute('data-target-minutes')) || '7') || 7;
    var targetSeconds = Math.round(targetMinutes * 60);
    var state = { furthest: 0, passed: {}, solvedBlocks: {}, missedBlocks: {}, elapsed_s: 0, wrong: 0, hints: 0, stars: 0, xp: 0, streak: 0, feedback: null };
    try {
      var saved = JSON.parse(localStorage.getItem(RESUME_KEY));
      if (saved && typeof saved === 'object') {
        state.furthest = saved.furthest || 0;
        state.passed = saved.passed || {};
        if (saved.solvedBlocks && typeof saved.solvedBlocks === 'object') state.solvedBlocks = saved.solvedBlocks;
        if (saved.missedBlocks && typeof saved.missedBlocks === 'object') state.missedBlocks = saved.missedBlocks;
        if (typeof saved.elapsed_s === 'number' && saved.elapsed_s >= 0) state.elapsed_s = saved.elapsed_s;
        if (typeof saved.wrong === 'number' && saved.wrong >= 0) state.wrong = saved.wrong;
        if (typeof saved.hints === 'number' && saved.hints >= 0) state.hints = saved.hints;
        if (typeof saved.stars === 'number' && saved.stars >= 0) state.stars = saved.stars;
        if (typeof saved.xp === 'number' && saved.xp >= 0) state.xp = saved.xp;
        if (typeof saved.streak === 'number' && saved.streak >= 0) state.streak = saved.streak;
        if (saved.feedback && typeof saved.feedback === 'object') state.feedback = saved.feedback;
        if (saved.code && typeof saved.code === 'object') state.code = saved.code;   // passing try-it answers
      }
    } catch (e) {}
    function save() { try { localStorage.setItem(RESUME_KEY, JSON.stringify(state)); } catch (e) {} }
    function fmtTime(sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      var m = Math.floor(sec / 60), s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    /* ---- build overlay chrome ---- */
    var app = document.createElement('div');
    app.className = 'lm-app';
    app.innerHTML =
      '<div class="lm-top">' +
        /* A sidebar-panel glyph, not a hamburger. Below 860px this button sits
           a hundred-odd pixels under the site navbar's own hamburger, and two
           identical three-line icons stacked read as one duplicated control.
           This is the same panel icon the tutorial sidebar already uses, so it
           says "open the lesson list" rather than "open a second menu". */
        '<button class="lm-rail-toggle" type="button" aria-label="Show lessons in this course">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
          '<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="9.5" y1="4" x2="9.5" y2="20"/>' +
          '<path d="m14 9.5 2.5 2.5-2.5 2.5"/></svg></button>' +
        '<a class="lm-exit" href="' + esc(landing) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>' +
          esc(courseTitle) + '</a>' +
        '<span class="lm-title">' + esc(lessonTitle) +
          (showCounter ? ' <span>&middot; Lesson ' + esc(ds.courseLesson) + ' of ' + esc(ds.courseTotal) + '</span>' : '') +
        '</span>' +
        '<div class="lm-top-right">' +
          '<div class="lm-meta-bar" aria-label="Lesson progress metrics">' +
            '<span class="lm-xp-chip' + (state.xp > 0 ? ' has-xp' : '') + '" aria-label="Session XP" aria-live="polite">' +
              '<b class="lm-xp-val">' + (state.xp || 0) + '</b><span class="lm-xp-unit"> XP</span></span>' +
            '<span class="lm-meta-sep" aria-hidden="true"></span>' +
            '<span class="lm-timer" aria-label="Lesson time">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>' +
              '<span class="lm-timer-val">' + fmtTime(state.elapsed_s) + '</span></span>' +
            '<span class="lm-meta-sep" aria-hidden="true"></span>' +
            '<span class="lm-stepn"><span class="lm-stepw">Step </span><b class="lm-cur">1</b> / ' + total + '</span>' +
          '</div>' +
          '<button class="lm-sound" type="button" aria-label="Mute lesson sound effects" title="Toggle sound effects">' +
            '<svg class="lm-snd-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>' +
            '<svg class="lm-snd-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg></button>' +
          '<button class="lm-fs" type="button" aria-label="Toggle fullscreen">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>' +
          '<a class="lm-cert" href="/pricing.html">Get certified</a>' +
        '</div>' +
      '</div>' +
      '<div class="lm-body">' +
        '<nav class="lm-rail" aria-label="Lessons in this course"></nav>' +
        '<div class="lm-main">' +
          '<div class="lm-segs">' + steps.map(function (s) {
            var st = s.getAttribute('data-step-type') || '';
            var h2 = s.querySelector('h2');
            var tip = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
            return '<i' + ((st === 'quiz' || st === 'tryit' || s.hasAttribute('data-gate')) ? ' data-practice=""' : '') +
                   (tip ? ' data-tip="' + esc(tip) + '"' : '') + '></i>';
          }).join('') + '</div>' +
          (windowed ? '<div class="lm-win" hidden></div>' : '') +
          '<div class="lm-stage"></div>' +
          '<div class="lm-stepper">' +
            '<button class="lm-back" disabled>&larr; Back</button>' +
            '<span class="lm-mid"></span>' +
            '<button class="lm-cont">Continue &rarr;</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stage = app.querySelector('.lm-stage');
    steps.forEach(function (s) { stage.appendChild(s); });   // move steps into the player
    body.appendChild(app);
    body.classList.add('lesson-js-ready');
    // The site navbar stays visible above the player: measure it so the fixed
    // .lm-app starts right below it (0 when a page has no navbar).
    function setNavH() {
      var nav = document.querySelector('body > .container > .sitenav');
      var h = nav ? nav.offsetHeight : 0;
      document.documentElement.style.setProperty('--lm-nav-h', h + 'px');
    }
    setNavH();
    window.addEventListener('resize', setNavH);
    setTimeout(setNavH, 600);
    document.documentElement.style.overflow = 'hidden';   // the page scroll lives on <html>; locking body alone leaves a stray scrollbar behind the overlay

    var segEls = Array.prototype.slice.call(app.querySelectorAll('.lm-segs i'));
    // Segment tooltip: hovering a progress segment names its step.
    var segTip = document.createElement('div');
    segTip.className = 'lm-seg-tip';
    app.appendChild(segTip);
    var segsWrap = app.querySelector('.lm-segs');
    segsWrap.addEventListener('mouseover', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'I' || !t.getAttribute('data-tip')) return;
      segTip.textContent = t.getAttribute('data-tip');
      segTip.style.display = 'block';
      var r = t.getBoundingClientRect(), a = app.getBoundingClientRect();
      segTip.style.top = (r.bottom - a.top + 8) + 'px';
      segTip.style.left = '0px';
      var x = r.left + r.width / 2 - a.left - segTip.offsetWidth / 2;
      segTip.style.left = Math.max(10, Math.min(x, a.width - segTip.offsetWidth - 10)) + 'px';
    });
    segsWrap.addEventListener('mouseout', function (e) {
      if (e.target && e.target.tagName === 'I') segTip.style.display = 'none';
    });
    // Click a visited segment to jump back to that step (gating untouched:
    // only steps at or before the furthest visited are reachable).
    segsWrap.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'I') return;
      var k = segEls.indexOf(t);
      if (k < 0 || k === i || k > (state.furthest || 0)) return;
      if (locked && !gateHold) { renderProGate(); return; }
      i = k;
      render();
    });
    // Keyboard: ArrowRight/Enter continue, ArrowLeft back. Never while typing
    // in the R editor or a form control, never with a modifier held.
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return;
      if (a && a.closest && a.closest('.webr-editor')) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (a && a.tagName === 'BUTTON' && a !== contBtn) return;
        if (a && a.tagName === 'A') return;
        if (!contBtn.disabled) { e.preventDefault(); contBtn.click(); }
      } else if (e.key === 'ArrowLeft') {
        if (!backBtn.disabled) { e.preventDefault(); backBtn.click(); }
      }
    });
    var lastStepTracked = -1;
    var lastRenderedStep = -1;
    var xpChipEl = app.querySelector('.lm-xp-chip');
    var xpValEl = app.querySelector('.lm-xp-val');
    var lastClientXpAt = 0;
    var timerEl = app.querySelector('.lm-timer-val') || app.querySelector('.lm-timer');
    var curEl = app.querySelector('.lm-cur');
    var midEl = app.querySelector('.lm-mid');
    var backBtn = app.querySelector('.lm-back');
    var contBtn = app.querySelector('.lm-cont');
    var soundBtn = app.querySelector('.lm-sound');
    var celebrated = false;
    var timerTicks = 0;

    /* ---- tactile Web Audio chimes (escalating pentatonic combo, zero external audio) ---- */
    var SOUND_KEY = 'rsc-lm-sound';
    var soundMuted = false;
    try { soundMuted = localStorage.getItem(SOUND_KEY) === 'muted'; } catch (e) {}
    var audioCtx = null;
    function getAudioCtx() {
      if (soundMuted) return null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
        return audioCtx;
      } catch (e) { return null; }
    }
    function playTone(freq, delaySec, durSec, peakGain, wave) {
      var ctx = getAudioCtx();
      if (!ctx) return;
      try {
        var t0 = ctx.currentTime + (delaySec || 0);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(peakGain || 0.08, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (durSec || 0.22));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + (durSec || 0.22) + 0.02);
      } catch (e) {}
    }
    var lmSound = {
      checkOk: function (streak) {
        // Ascending C-major pentatonic staircase (C5, D5, E5, G5, A5, C6) for Duolingo/Balatro combo lift
        var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        var f = scale[Math.min(scale.length - 1, Math.max(0, (streak || 1) - 1))];
        playTone(f, 0, 0.22, 0.085, 'sine');
        playTone(f * 1.25, 0.055, 0.26, 0.055, 'triangle');
      },
      retryOk: function () {
        playTone(392.0, 0, 0.16, 0.06, 'sine');
        playTone(493.88, 0.06, 0.2, 0.06, 'sine');
      },
      miss: function () {
        playTone(196.0, 0, 0.11, 0.055, 'triangle');
        playTone(164.81, 0.055, 0.13, 0.045, 'triangle');
      },
      complete: function (stars) {
        var notes = stars >= 3 ? [523.25, 659.25, 783.99, 987.77, 1174.66] : [523.25, 659.25, 783.99];
        notes.forEach(function (n, idx) { playTone(n, 0.06 + idx * 0.085, 0.34, 0.075, idx === notes.length - 1 ? 'triangle' : 'sine'); });
      }
    };
    function syncSoundBtn() {
      if (!soundBtn) return;
      soundBtn.classList.toggle('is-muted', soundMuted);
      soundBtn.setAttribute('aria-pressed', soundMuted ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', soundMuted ? 'Unmute lesson sound effects' : 'Mute lesson sound effects');
      var onIc = soundBtn.querySelector('.lm-snd-on');
      var offIc = soundBtn.querySelector('.lm-snd-off');
      if (onIc) onIc.hidden = soundMuted;
      if (offIc) offIc.hidden = !soundMuted;
    }
    syncSoundBtn();
    if (soundBtn) soundBtn.addEventListener('click', function () {
      soundMuted = !soundMuted;
      try { localStorage.setItem(SOUND_KEY, soundMuted ? 'muted' : 'on'); } catch (e) {}
      syncSoundBtn();
      if (!soundMuted) lmSound.checkOk(1);
    });

    /* ---- halfway & almost-there milestone micro-toasts ---- */
    var milestoneShown = { half: false, almost: false };
    var mileToastTimer = null;
    function showMilestoneToast(text) {
      if (!text) return;
      try {
        var old = app.querySelector('.lm-mile-toast');
        if (old) old.remove();
        if (mileToastTimer) { clearTimeout(mileToastTimer); mileToastTimer = null; }
        var el = document.createElement('div');
        el.className = 'lm-mile-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        el.innerHTML = '<span class="lm-mile-dot" aria-hidden="true"></span><span>' + esc(text) + '</span>';
        app.appendChild(el);
        setTimeout(function () { el.classList.add('on'); }, 24);
        mileToastTimer = setTimeout(function () {
          el.classList.remove('on');
          setTimeout(function () { el.remove(); }, 300);
          mileToastTimer = null;
        }, 2800);
      } catch (e) {}
    }
    function checkStepMilestone(idx, fromSolve) {
      if (locked || accountLocked || total < 6) return;
      var halfIdx = Math.floor(total * 0.45);
      if (fromSolve && !milestoneShown.half && idx >= halfIdx && idx < total - 3) {
        milestoneShown.half = true;
        var stMsg = (state.streak || 0) >= 2
          ? 'Halfway through · ' + state.streak + ' clean checks in a row'
          : 'Halfway through · great momentum';
        setTimeout(function () { showMilestoneToast(stMsg); }, 420);
        return;
      }
      if (!fromSolve && !milestoneShown.almost && idx >= total - 4 && idx < total - 1) {
        var s = steps[idx];
        var stType = s && (s.getAttribute('data-step-type') || '');
        if (stType === 'tryit' && !state.passed[idx]) {
          milestoneShown.almost = true;
          showMilestoneToast('Final hands-on R check · one win from completion');
        }
      }
    }
    function popSegment(idx) {
      var seg = segEls[idx];
      if (!seg || prefersReducedMotion()) return;
      seg.classList.remove('lm-seg-pop');
      void seg.offsetWidth;
      seg.classList.add('lm-seg-pop');
      setTimeout(function () { seg.classList.remove('lm-seg-pop'); }, 620);
    }

    /* ---- daily momentum & streak tracker (localStorage, deduped per slug/day) ---- */
    var MOMENTUM_KEY = 'rsc-daily-momentum';
    function localYmd(d) {
      var y = d.getFullYear();
      var m = d.getMonth() + 1;
      var day = d.getDate();
      return y + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
    }
    function recordDailyMomentum(slug) {
      var now = new Date();
      var today = localYmd(now);
      var yest = localYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
      var data = { lastDate: '', streakDays: 0, todayDate: today, todaySlugs: [] };
      try {
        var raw = JSON.parse(localStorage.getItem(MOMENTUM_KEY));
        if (raw && typeof raw === 'object') data = raw;
      } catch (e) {}
      if (data.todayDate !== today) { data.todayDate = today; data.todaySlugs = []; }
      if (!Array.isArray(data.todaySlugs)) data.todaySlugs = [];
      if (slug && data.todaySlugs.indexOf(slug) === -1) data.todaySlugs.push(slug);
      if (data.lastDate !== today) {
        data.streakDays = (data.lastDate === yest) ? ((data.streakDays || 0) + 1) : 1;
        data.lastDate = today;
      }
      if (!data.streakDays || data.streakDays < 1) data.streakDays = 1;
      try { localStorage.setItem(MOMENTUM_KEY, JSON.stringify(data)); } catch (e) {}
      return { streakDays: data.streakDays, todayCount: Math.max(1, data.todaySlugs.length) };
    }

    /* ---- Pro gating ---- */
    // stripped = the server removed locked step content for this (non-Pro)
    // request; the shells remain so step counts stay honest. A stripped page
    // is always treated as locked client-side regardless of any local state.
    var stripped = body.getAttribute('data-stripped') === '1';
    // Windowed nurture lessons: the SERVER is the only gate (the middleware
    // 302s expired windows to the expiry page before this code ever runs),
    // so the client never account-walls or pro-walls them.
    // `windowed` is declared at the top of this closure, beside `access`.
    // Mini courses award badges, not certificates: the Get-certified button
    // is the wrong promise here, and the player has its own Pro moments.
    if (windowed) { var certBtn = app.querySelector('.lm-cert'); if (certBtn) certBtn.style.display = 'none'; }
    var locked = (!windowed && (access === 'pro') && !body.classList.contains('pro')) || stripped;
    if (!stripped) { try { sessionStorage.removeItem('rsc-lm-reload:' + location.pathname); } catch (e) {} }
    // Gate v2 hold: a signed-in visitor holding a FULL (unstripped) Pro page
    // was verified Pro at the edge; give auth-hydrate a beat to confirm before
    // walling so paying users never see the gate flash. Anonymous visitors and
    // stripped pages gate instantly.
    // Stripped pages hold too when a session exists: the edge may simply not
    // have had the identity cookie yet (first load after sign-in, or a lapsed
    // cookie). auth-hydrate settles it either way - a Pro answer reloads once
    // for the full page, a free answer walls - so the wall never flashes for
    // a paying member. Anonymous visitors still gate instantly.
    var gateHold = locked && hasAuthToken();
    if (gateHold) setTimeout(function () { if (gateHold) { gateHold = false; if (locked) render(); } }, stripped ? 2500 : 700);

    /* ---- account gate (free courses): OFF as of 2026-11-11. It used to open
       the first 2 lessons of a course to anyone and ask for a free account from
       lesson 3. See accountGated below for why it went and how to put it back.
       Mutually exclusive with the Pro wall above (Pro lessons use
       access==='pro'; this only ever fired on free courses). */
    var FREE_PREVIEW_LESSONS = 2;
    var lessonOrder = parseInt(ds.courseLesson || '0', 10) || 0;
    function hasAuthToken() {
      try { if (API && API.token && API.token()) return true; } catch (e) {}
      try { for (var n = 0; n < localStorage.length; n++) { var k = localStorage.key(n); if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) return true; } } catch (e) {}
      return body.classList.contains('state-pro');
    }
    var signedIn = hasAuthToken();
    /* A free lesson is readable without an account. Phase 3: gate what needs
       state, never what can be read. Progress, graded exercises, the practice
       studio and certificates all still require signing in, which is where the
       account earns its keep; the prose and the verified output do not.

       After the regating this only ever affected New to R, because every other
       free lesson is now lesson 1 of its section and was never gated here. 27
       New to R lessons were behind this, and New to R is the on-ramp that
       matches the Install R traffic, so it is the last place to put a wall.

       One line to revert: restore the lessonOrder test below. The thing to
       watch is signups, which the wall was converting at 2,198 hits to 1,383
       accounts. FREE_PREVIEW_LESSONS is kept so that revert is a one-word
       change. */
    var accountGated = false && lessonOrder > FREE_PREVIEW_LESSONS;
    var accountLocked = accountGated && !signedIn;

    /* ---- Data Analyst 30-day pass (plan s5) ---- */
    // Set from /api/me on hydration. An ACTIVE pass on a full (unstripped)
    // Pro page unlocks it: the edge already resolved the pass into scope and
    // served the full body, the client just stops second-guessing. Stripped
    // pages stay walled - the edge ruled them outside the pass. An EXPIRED
    // pass only changes the gate's copy, never its behavior.
    var passState = null;

    var meState = null;
    document.addEventListener('auth-hydrated', function (e) {
      var me = e.detail && e.detail.me;
      meState = me || null;
      passState = (me && me.pass) || null;
      if (me && me.user) signedIn = true;
      if (me && me.user && !me.pro && locked) upgradeGateForMember();
      if (passState && passState.active && locked && !stripped) {
        locked = false;
        render();
      }
      if (passState && passState.claimed && !passState.active) updateGatePassCopy();
      renderPassChip();
      renderRail();
      if (me && me.pro && locked) {
        if (stripped) {
          // The locked steps are not in this response. auth-hydrate has just
          // synced the auth cookie, so one reload serves the full page
          // server-side. Guarded so a stale entitlement can never loop.
          try {
            var rk = 'rsc-lm-reload:' + location.pathname;
            if (!sessionStorage.getItem(rk)) { sessionStorage.setItem(rk, '1'); location.reload(); return; }
          } catch (err) {}
        } else { locked = false; render(); }
      }
      if (me && me.user && accountLocked) { accountLocked = false; signedIn = true; render(); }
      if (gateHold) { gateHold = false; if (locked) render(); }
      hydrateSolved();
      maybeResumeGateCheckout();
    });

    /* ---- grading ---- */
    var API = window.RSCExerciseAPI;
    var hub = API ? API.hubSlugFromPath() : '';
    function exerciseId(step) {
      var ex = step.querySelector('.exercise');
      return ex ? ex.getAttribute('data-exercise-id') : '';
    }
    function markPassed(idx, solved) {
      if (state.passed[idx]) return;
      state.passed[idx] = true;
      save();
      if (solved === false) return;   // the gate opens on any answer, but a wrong answer earns no XP
      var id = exerciseId(steps[idx]);
      if (API && id) API.reportSolve(hub, id, 0).then(handleAttemptExtras);
    }
    function hydrateSolved() {
      if (!API) return;
      API.fetchSolved(hub).then(function (ids) {
        if (!ids || !ids.length) return;
        steps.forEach(function (step, idx) {
          var id = exerciseId(step);
          if (id && ids.indexOf(id) !== -1 && !state.passed[idx]) {
            state.passed[idx] = true;
            step.classList.add('passed');
          }
        });
        save();
        render();
      });
    }

    /* ---- interactive block helpers + progressive hints ---- */
    var INTERACTIVE_SEL = '.lesson-quiz, .lesson-multi, .lesson-reorder, .lesson-fill, .lesson-predict, .lesson-match, .lesson-slider, .lesson-tryit';
    function blockKey(step, el) {
      var idx = steps.indexOf(step);
      var all = Array.prototype.slice.call(step.querySelectorAll(INTERACTIVE_SEL));
      return idx + ':' + all.indexOf(el);
    }
    function prefersReducedMotion() {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
    }
    function updateXpChip(bump) {
      if (!xpChipEl || !xpValEl) return;
      xpValEl.textContent = String(state.xp || 0);
      xpChipEl.classList.toggle('has-xp', (state.xp || 0) > 0);
      if (bump && !prefersReducedMotion()) {
        xpChipEl.classList.remove('lm-xp-bump');
        void xpChipEl.offsetWidth;
        xpChipEl.classList.add('lm-xp-bump');
      }
    }
    function celebrateBlockSolve(el, award, streak, firstTry) {
      try {
        var reduced = prefersReducedMotion();
        var pulseTarget = el;
        if (el.classList.contains('lesson-quiz') || el.classList.contains('lesson-predict')) {
          pulseTarget = el.querySelector('.lesson-opt.correct') || el;
        }
        if (pulseTarget && !reduced) {
          pulseTarget.classList.remove('lm-celebrate-pulse');
          void pulseTarget.offsetWidth;
          pulseTarget.classList.add('lm-celebrate-pulse');
          setTimeout(function () { pulseTarget.classList.remove('lm-celebrate-pulse'); }, 620);
        }
        var anchor = (el.classList.contains('lesson-quiz') || el.classList.contains('lesson-predict'))
          ? (el.querySelector('.lesson-opt.correct') || el)
          : (el.querySelector('.lesson-check-btn, .lesson-tryit-check') || el);
        var rect = anchor.getBoundingClientRect();
        var appRect = app.getBoundingClientRect();
        var cx = rect.left + Math.min(rect.width * 0.5, 220) - appRect.left;
        var cy = rect.top - appRect.top;
        cx = Math.max(76, Math.min(cx, appRect.width - 96));
        cy = Math.max(66, Math.min(cy, appRect.height - 90));

        var pill = document.createElement('div');
        pill.className = 'lm-xp-float' + (firstTry && streak >= 2 ? ' is-streak' : '');
        pill.setAttribute('aria-hidden', 'true');
        pill.textContent = '+' + award + ' XP' + (firstTry && streak >= 2 ? ' \u00b7 ' + streak + ' in a row' : '');
        pill.style.left = cx + 'px';
        pill.style.top = cy + 'px';
        app.appendChild(pill);
        setTimeout(function () { pill.remove(); }, 1250);

        if (firstTry && !reduced) {
          var burst = document.createElement('div');
          burst.className = 'lm-spark-burst';
          burst.setAttribute('aria-hidden', 'true');
          burst.style.left = cx + 'px';
          burst.style.top = (cy + 10) + 'px';
          var palette = ['#1f7a55', '#10b981', '#f59e0b', '#34d399', '#fbbf24', '#059669', '#2563eb', '#10b981'];
          for (var k = 0; k < 8; k++) {
            var ang = (Math.PI * 2 * k) / 8 + (k % 2 ? 0.18 : -0.14);
            var dist = 28 + (k % 3) * 10;
            var dot = document.createElement('i');
            dot.className = 'lm-spark';
            dot.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
            dot.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 6) + 'px');
            dot.style.background = palette[k % palette.length];
            burst.appendChild(dot);
          }
          app.appendChild(burst);
          setTimeout(function () { burst.remove(); }, 650);
        }
      } catch (e) {}
    }
    var nudgeTimer = null;
    function nudgeContinue() {
      if (!contBtn || contBtn.disabled || prefersReducedMotion()) return;
      if (nudgeTimer) { clearTimeout(nudgeTimer); nudgeTimer = null; }
      contBtn.classList.remove('lm-nudge');
      void contBtn.offsetWidth;
      contBtn.classList.add('lm-nudge');
      nudgeTimer = setTimeout(function () { contBtn.classList.remove('lm-nudge'); nudgeTimer = null; }, 1100);
    }
    function markBlockSolved(step, el, solved) {
      var idx = steps.indexOf(step);
      var key = blockKey(step, el);
      var wasSolved = !!(state.solvedBlocks[key] || el.classList.contains('lm-solved'));
      var wasGated = step.hasAttribute('data-gate') && !step.classList.contains('passed');
      el.classList.add('lm-solved');
      state.solvedBlocks[key] = true;
      var earnXp = solved !== false && !wasSolved;
      var award = 0;
      var firstTry = false;
      if (earnXp) {
        firstTry = !(state.missedBlocks && state.missedBlocks[key]);
        award = firstTry ? (el.classList.contains('lesson-tryit') ? 15 : 10) : 5;
        state.xp = (state.xp || 0) + award;
        state.streak = firstTry ? ((state.streak || 0) + 1) : 0;
        lastClientXpAt = Date.now();
      }
      var all = Array.prototype.slice.call(step.querySelectorAll(INTERACTIVE_SEL));
      var allDone = all.every(function (b) { return b.classList.contains('lm-solved'); });
      if (allDone) {
        step.classList.add('passed');
        markPassed(idx, solved !== false);
      }
      save();
      render();
      if (earnXp) {
        updateXpChip(true);
        celebrateBlockSolve(el, award, state.streak, firstTry);
        if (firstTry) lmSound.checkOk(state.streak);
        else lmSound.retryOk();
      }
      if (allDone) {
        popSegment(idx);
        checkStepMilestone(idx, true);
      }
      if (wasGated && allDone) nudgeContinue();
    }
    function recordMiss(step, el) {
      state.wrong = (state.wrong || 0) + 1;
      state.streak = 0;
      lmSound.miss();
      if (step && el) {
        state.missedBlocks = state.missedBlocks || {};
        state.missedBlocks[blockKey(step, el)] = true;
      }
      save();
    }
    function detShuffle(arr, seed) {
      var out = arr.slice();
      var s = Math.abs(seed || 17) + 13;
      for (var k = out.length - 1; k > 0; k--) {
        s = (s * 1664525 + 1013904223) % 4294967296;
        var j = s % (k + 1);
        var tmp = out[k]; out[k] = out[j]; out[j] = tmp;
      }
      // Ensure non-trivial permutation when length > 1
      var same = out.length > 1 && out.every(function (item, idx) { return item === arr[idx]; });
      if (same) { var t = out[0]; out[0] = out[out.length - 1]; out[out.length - 1] = t; }
      return out;
    }

    /* ---- progressive hints ---- */
    app.querySelectorAll('.lesson-hints').forEach(function (box) {
      var btn = box.querySelector('.lesson-hint-btn');
      var lbl = box.querySelector('.lesson-hint-lbl');
      var list = box.querySelector('.lesson-hint-list');
      var items = Array.prototype.slice.call(box.querySelectorAll('.lesson-hint-item'));
      var shown = 0;
      if (!btn || !items.length) return;
      btn.addEventListener('click', function () {
        if (shown >= items.length) return;
        if (list) list.hidden = false;
        items[shown].hidden = false;
        shown += 1;
        state.hints = (state.hints || 0) + 1;
        save();
        btn.setAttribute('aria-expanded', 'true');
        var nextText = shown >= items.length
          ? 'Hints (' + shown + '/' + items.length + ')'
          : 'Next hint (' + shown + '/' + items.length + ')';
        if (lbl) lbl.textContent = nextText;
        else btn.textContent = nextText;
        if (shown >= items.length) btn.disabled = true;
      });
    });

    /* ---- quiz & predict wiring ---- */
    app.querySelectorAll('.lesson-quiz, .lesson-predict').forEach(function (quiz) {
      var step = quiz.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var correct = parseInt(quiz.getAttribute('data-correct'), 10);
      var retry = quiz.getAttribute('data-retry') === '1';
      var opts = Array.prototype.slice.call(quiz.querySelectorAll('.lesson-opt'));
      var okFb = quiz.querySelector('.lesson-qfb-ok');
      var noFb = quiz.querySelector('.lesson-qfb-no');
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, quiz)]) {
        quiz.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      }
      opts.forEach(function (opt) {
        opt.addEventListener('click', function () {
          if (quiz.classList.contains('answered')) return;
          var chosen = parseInt(opt.getAttribute('data-i'), 10);
          var right = chosen === correct;
          if (!right && retry) {
            if (opt.classList.contains('wrong')) return;
            opt.classList.add('wrong');
            recordMiss(step, quiz);
            if (noFb) noFb.classList.add('show');
            if (okFb) okFb.classList.remove('show');
            return;
          }
          quiz.classList.add('answered');
          opts.forEach(function (o, j) {
            o.classList.add('dim');
            if ((j + 1) === correct) o.classList.remove('dim');
          });
          opt.classList.remove('dim');
          opt.classList.add(right ? 'correct' : 'wrong');
          if (!right) {
            recordMiss(step, quiz);
            if (opts[correct - 1]) opts[correct - 1].classList.add('correct');
          }
          if (noFb) noFb.classList.toggle('show', !right);
          if (okFb) okFb.classList.toggle('show', right);
          markBlockSolved(step, quiz, right);
        });
      });
    });

    /* ---- multi-select wiring ---- */
    app.querySelectorAll('.lesson-multi').forEach(function (box) {
      var step = box.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var expected = (box.getAttribute('data-correct') || '').split(',').filter(Boolean).map(Number).sort(function (a, b) { return a - b; });
      var opts = Array.prototype.slice.call(box.querySelectorAll('.lesson-mopt'));
      var btn = box.querySelector('.lesson-check-btn');
      var okFb = box.querySelector('.lesson-qfb-ok');
      var noFb = box.querySelector('.lesson-qfb-no');
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, box)]) {
        box.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      }
      opts.forEach(function (opt) {
        opt.addEventListener('click', function () {
          if (box.classList.contains('lm-solved')) return;
          var on = !opt.classList.contains('selected');
          opt.classList.toggle('selected', on);
          opt.classList.remove('wrong');
          opt.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
      if (btn) btn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        var picked = opts.filter(function (o) { return o.classList.contains('selected'); })
          .map(function (o) { return parseInt(o.getAttribute('data-i'), 10); })
          .sort(function (a, b) { return a - b; });
        var pass = picked.length === expected.length && picked.every(function (v, k) { return v === expected[k]; });
        if (pass) {
          opts.forEach(function (o) {
            var k = parseInt(o.getAttribute('data-i'), 10);
            o.classList.remove('wrong');
            if (expected.indexOf(k) !== -1) o.classList.add('correct');
            else o.classList.add('dim');
          });
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          btn.disabled = true;
          markBlockSolved(step, box, true);
        } else {
          recordMiss(step, box);
          opts.forEach(function (o) {
            var k = parseInt(o.getAttribute('data-i'), 10);
            var sel = o.classList.contains('selected');
            o.classList.toggle('wrong', sel && expected.indexOf(k) === -1);
          });
          if (noFb) noFb.classList.add('show');
          if (okFb) okFb.classList.remove('show');
        }
      });
    });

    /* ---- reorder wiring (buttons + drag-and-drop) ---- */
    app.querySelectorAll('.lesson-reorder').forEach(function (box, bIdx) {
      var step = box.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var list = box.querySelector('.lesson-ro-list');
      var items = Array.prototype.slice.call(list.querySelectorAll('.lesson-ro-item'));
      var btn = box.querySelector('.lesson-check-btn');
      var okFb = box.querySelector('.lesson-qfb-ok');
      var noFb = box.querySelector('.lesson-qfb-no');
      var solved = !!(state.passed[idx] || state.solvedBlocks[blockKey(step, box)]);
      if (solved) {
        box.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      } else {
        detShuffle(items, (idx + 1) * 31 + bIdx * 7).forEach(function (it) { list.appendChild(it); });
      }
      var dragged = null;
      list.addEventListener('dragstart', function (e) {
        if (box.classList.contains('lm-solved')) { e.preventDefault(); return; }
        dragged = e.target.closest('.lesson-ro-item');
        if (dragged) dragged.classList.add('dragging');
      });
      list.addEventListener('dragend', function () {
        if (dragged) dragged.classList.remove('dragging');
        dragged = null;
      });
      list.addEventListener('dragover', function (e) {
        if (!dragged) return;
        e.preventDefault();
        var target = e.target.closest('.lesson-ro-item');
        if (!target || target === dragged) return;
        var rect = target.getBoundingClientRect();
        if (e.clientY < rect.top + rect.height / 2) list.insertBefore(dragged, target);
        else list.insertBefore(dragged, target.nextSibling);
      });
      list.addEventListener('click', function (e) {
        if (box.classList.contains('lm-solved')) return;
        var up = e.target.closest('.lesson-ro-up');
        var dn = e.target.closest('.lesson-ro-dn');
        var item = e.target.closest('.lesson-ro-item');
        if (!item) return;
        if (up && item.previousElementSibling) list.insertBefore(item, item.previousElementSibling);
        else if (dn && item.nextElementSibling) list.insertBefore(item.nextElementSibling, item);
      });
      if (btn) btn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        var cur = Array.prototype.slice.call(list.querySelectorAll('.lesson-ro-item'));
        var pass = cur.every(function (el, k) { return parseInt(el.getAttribute('data-order'), 10) === (k + 1); });
        if (pass) {
          cur.forEach(function (el) { el.classList.remove('wrong'); el.classList.add('correct'); el.draggable = false; });
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          btn.disabled = true;
          markBlockSolved(step, box, true);
        } else {
          recordMiss(step, box);
          cur.forEach(function (el, k) {
            var rightPos = parseInt(el.getAttribute('data-order'), 10) === (k + 1);
            el.classList.toggle('correct', rightPos);
            el.classList.toggle('wrong', !rightPos);
          });
          if (noFb) noFb.classList.add('show');
          if (okFb) okFb.classList.remove('show');
        }
      });
    });

    /* ---- fill-in-the-blank wiring ---- */
    app.querySelectorAll('.lesson-fill').forEach(function (box, bIdx) {
      var step = box.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var slots = Array.prototype.slice.call(box.querySelectorAll('.lesson-blank-slot'));
      var bank = box.querySelector('.lesson-chip-bank');
      var chips = Array.prototype.slice.call(bank.querySelectorAll('.lesson-chip'));
      var checkBtn = box.querySelector('.lesson-check-btn');
      var resetBtn = box.querySelector('.lesson-reset-btn');
      var okFb = box.querySelector('.lesson-qfb-ok');
      var noFb = box.querySelector('.lesson-qfb-no');
      detShuffle(chips, (idx + 3) * 19 + bIdx * 11).forEach(function (c) { bank.appendChild(c); });
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, box)]) {
        box.classList.add('lm-solved');
        slots.forEach(function (s) { s.textContent = s.getAttribute('data-answer'); s.classList.add('filled', 'correct'); });
        if (state.passed[idx]) step.classList.add('passed');
      }
      function clearSlot(slot) {
        var cid = slot.getAttribute('data-chip-id');
        if (cid != null && cid !== '') {
          var c = bank.querySelector('.lesson-chip[data-chip="' + cid + '"]');
          if (c) { c.classList.remove('used'); c.disabled = false; }
        }
        slot.removeAttribute('data-chip-id');
        slot.removeAttribute('data-val');
        slot.textContent = '___';
        slot.classList.remove('filled', 'wrong', 'correct');
      }
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          if (box.classList.contains('lm-solved') || chip.classList.contains('used')) return;
          var empty = slots.filter(function (s) { return !s.classList.contains('filled'); })[0];
          if (!empty) return;
          empty.textContent = chip.getAttribute('data-val');
          empty.setAttribute('data-val', chip.getAttribute('data-val'));
          empty.setAttribute('data-chip-id', chip.getAttribute('data-chip'));
          empty.classList.add('filled');
          empty.classList.remove('wrong');
          chip.classList.add('used');
          chip.disabled = true;
        });
      });
      slots.forEach(function (slot) {
        slot.addEventListener('click', function () {
          if (box.classList.contains('lm-solved') || !slot.classList.contains('filled')) return;
          clearSlot(slot);
        });
      });
      if (resetBtn) resetBtn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        slots.forEach(clearSlot);
        if (noFb) noFb.classList.remove('show');
      });
      if (checkBtn) checkBtn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        var allRight = true;
        slots.forEach(function (s) {
          var got = (s.getAttribute('data-val') || '').trim().toLowerCase();
          var want = (s.getAttribute('data-answer') || '').trim().toLowerCase();
          var ok = got !== '' && got === want;
          if (!ok) allRight = false;
          s.classList.toggle('correct', ok);
          s.classList.toggle('wrong', !ok);
        });
        if (allRight) {
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          checkBtn.disabled = true;
          if (resetBtn) resetBtn.disabled = true;
          markBlockSolved(step, box, true);
        } else {
          recordMiss(step, box);
          if (noFb) noFb.classList.add('show');
          if (okFb) okFb.classList.remove('show');
        }
      });
    });

    /* ---- match-pairs wiring ---- */
    app.querySelectorAll('.lesson-match').forEach(function (box, bIdx) {
      var step = box.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var lefts = Array.prototype.slice.call(box.querySelectorAll('.lesson-match-l'));
      var rightCol = box.querySelector('.lesson-match-right');
      var rights = Array.prototype.slice.call(rightCol.querySelectorAll('.lesson-match-r'));
      var checkBtn = box.querySelector('.lesson-check-btn');
      var resetBtn = box.querySelector('.lesson-reset-btn');
      var okFb = box.querySelector('.lesson-qfb-ok');
      var noFb = box.querySelector('.lesson-qfb-no');
      detShuffle(rights, (idx + 5) * 29 + bIdx * 13).forEach(function (r) { rightCol.appendChild(r); });
      var pairs = {};   // leftIdx -> rightEl
      var activeLeft = null;
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, box)]) {
        box.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      }
      function paintPairs() {
        lefts.forEach(function (l, k) {
          var tag = l.querySelector('.lesson-match-tag');
          l.classList.toggle('active', l === activeLeft);
          l.classList.remove('wrong');
          var r = pairs[k];
          if (r) {
            l.classList.add('paired');
            l.setAttribute('data-color', String((k % 5) + 1));
            if (tag) tag.textContent = String(k + 1);
          } else {
            l.classList.remove('paired');
            l.removeAttribute('data-color');
            if (tag) tag.textContent = '';
          }
        });
        rights.forEach(function (r) {
          var tag = r.querySelector('.lesson-match-tag');
          r.classList.remove('paired', 'wrong');
          r.removeAttribute('data-color');
          if (tag) tag.textContent = '';
        });
        Object.keys(pairs).forEach(function (k) {
          var r = pairs[k];
          if (!r) return;
          var n = Number(k);
          r.classList.add('paired');
          r.setAttribute('data-color', String((n % 5) + 1));
          var tag = r.querySelector('.lesson-match-tag');
          if (tag) tag.textContent = String(n + 1);
        });
      }
      lefts.forEach(function (l, k) {
        l.addEventListener('click', function () {
          if (box.classList.contains('lm-solved')) return;
          if (pairs[k]) { delete pairs[k]; activeLeft = l; paintPairs(); return; }
          activeLeft = (activeLeft === l) ? null : l;
          paintPairs();
        });
      });
      rights.forEach(function (r) {
        r.addEventListener('click', function () {
          if (box.classList.contains('lm-solved')) return;
          // Remove any existing link pointing to this right card
          Object.keys(pairs).forEach(function (k) { if (pairs[k] === r) delete pairs[k]; });
          if (activeLeft) {
            var lk = lefts.indexOf(activeLeft);
            pairs[lk] = r;
            activeLeft = null;
          }
          paintPairs();
        });
      });
      if (resetBtn) resetBtn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        pairs = {}; activeLeft = null; paintPairs();
        if (noFb) noFb.classList.remove('show');
      });
      if (checkBtn) checkBtn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        var allRight = lefts.every(function (l, k) {
          var r = pairs[k];
          return r && r.getAttribute('data-pair') === l.getAttribute('data-pair');
        });
        if (allRight) {
          lefts.forEach(function (l) { l.classList.add('correct'); });
          rights.forEach(function (r) { r.classList.add('correct'); });
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          checkBtn.disabled = true;
          if (resetBtn) resetBtn.disabled = true;
          markBlockSolved(step, box, true);
        } else {
          recordMiss(step, box);
          lefts.forEach(function (l, k) {
            var r = pairs[k];
            var ok = !!(r && r.getAttribute('data-pair') === l.getAttribute('data-pair'));
            l.classList.toggle('wrong', !ok);
            if (r) r.classList.toggle('wrong', !ok);
          });
          if (noFb) noFb.classList.add('show');
          if (okFb) okFb.classList.remove('show');
        }
      });
    });

    /* ---- slider-guess wiring ---- */
    app.querySelectorAll('.lesson-slider').forEach(function (box) {
      var step = box.closest('.lesson-step');
      var idx = steps.indexOf(step);
      var input = box.querySelector('.lesson-slider-input');
      var valEl = box.querySelector('.lesson-slider-val');
      var reveal = box.querySelector('.lesson-slider-reveal');
      var btn = box.querySelector('.lesson-check-btn');
      var okFb = box.querySelector('.lesson-qfb-ok');
      var noFb = box.querySelector('.lesson-qfb-no');
      var ans = parseFloat(box.getAttribute('data-answer'));
      var tol = parseFloat(box.getAttribute('data-tol'));
      var unit = box.getAttribute('data-unit') || '';
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, box)]) {
        box.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      }
      if (input && valEl) {
        input.addEventListener('input', function () {
          valEl.textContent = input.value + unit;
        });
      }
      if (btn && input) btn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved')) return;
        var guess = parseFloat(input.value);
        var diff = Math.abs(guess - ans);
        var pass = diff <= tol + 1e-9;
        if (pass) {
          if (reveal) {
            reveal.hidden = false;
            reveal.textContent = 'Your estimate: ' + guess + unit + ' | Exact value: ' + ans + unit;
          }
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          input.disabled = true;
          btn.disabled = true;
          markBlockSolved(step, box, true);
        } else {
          recordMiss(step, box);
          var dir = guess < ans ? 'Too low' : 'Too high';
          if (reveal) {
            reveal.hidden = false;
            reveal.textContent = dir + ' (' + guess + unit + '). Try nudging the slider ' + (guess < ans ? 'right.' : 'left.');
          }
          if (noFb) noFb.classList.add('show');
          if (okFb) okFb.classList.remove('show');
        }
      });
    });

    /* ---- try-it: run the learner's passing code ----
       Check only matches the code against a pattern. Later steps can use what the
       answer creates (a fitted `fit`, a `tree`, a function), and the page used to
       never run it, so those cells failed with "object not found". On a pass the
       learner's own code now runs in the page's R session, through the same runWebR
       the Run buttons use (one session, same output panel, same first-run set-up),
       so they see its output and the next cells find its objects. */
    function runTryit(tryit, code) {
      if (typeof window.runWebR !== 'function' || !code.trim()) return;
      var box = tryit.querySelector('.lesson-tryit-run');
      if (!box) {
        box = document.createElement('div');
        box.className = 'webr-container lesson-tryit-run';
        // inline display:none, not the hidden attribute: webr.css gives .webr-run-btn a display
        box.innerHTML = '<div class="webr-code-block"><div class="webr-editor" style="display:none"></div>' +
          '<button type="button" class="webr-run-btn" style="display:none" tabindex="-1"></button>' +
          '<pre class="webr-output" aria-live="polite"></pre></div><div class="webr-plot-output"></div>';
        var actions = tryit.querySelector('.lesson-tryit-actions');
        tryit.insertBefore(box, actions ? actions.nextSibling : null);
      }
      var btn = box.querySelector('.webr-run-btn');
      if (btn.disabled) return;   // still running the previous pass
      box.querySelector('.webr-editor').textContent = code;
      var run = window.runWebR(btn);
      // Code that only assigns (fit <- ...) prints nothing; webr-init.js marks that run
      // is-quiet. Here the useful thing to say is that what it made carries on.
      return Promise.resolve(run).then(function () {
        var out = box.querySelector('.webr-output');
        if (out.classList.contains('is-quiet')) {
          out.textContent = 'Your code ran. It printed nothing; what it made is ready for the next steps.';
        }
      });
    }

    /* ---- catch-up: re-run the earlier steps' code after a reload ----
       The R session starts empty on every page load, but a resumed lesson opens at the
       step the learner reached, with the earlier steps done. Running that step's code
       then failed with "object not found": what the earlier steps made was never made in
       this session. webr-init.js now calls window.beforeCodeRun before every run; here it
       first runs, in page order, every earlier code block not yet run in this page load
       and every passed try-it (the learner's saved answer, else the solution). That is
       the order the lessons were written and verified in. Blocks still holding a blank
       are skipped (they cannot run). On a straight run through a lesson every earlier
       block has already run, so this does nothing. */
    var ranNow = (typeof WeakSet === 'function') ? new WeakSet() : null;
    var catchingUp = false;
    var BLANK = /#\s*your code here|(^|[^\w])_{3,}(?!\w)/i;
    function tryitAnswer(tryit, idx) {
      var mine = state.code && state.code[idx];
      if (mine && mine.trim()) return mine;
      var sol = tryit.querySelector('.lesson-tryit-sol code');
      if (!sol) return '';
      return sol.textContent.split('\n').filter(function (l) { return l.indexOf('#>') !== 0; }).join('\n').trim();
    }
    function codeBefore(target) {
      var els = app.querySelectorAll('.webr-container:not(.lesson-tryit-run), .lesson-tryit');
      var todo = [];
      for (var k = 0; k < els.length; k++) {
        var el = els[k];
        if (el === target || el.contains(target)) break;
        if (!(el.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
        if (ranNow.has(el)) continue;
        if (el.classList.contains('lesson-tryit')) {
          var tIdx = steps.indexOf(el.closest('.lesson-step'));
          var answer = state.passed[tIdx] ? tryitAnswer(el, tIdx) : '';
          if (answer && !BLANK.test(answer)) todo.push({ el: el, answer: answer });
        } else {
          var ed = el.querySelector('.webr-editor');
          var src = ed ? ed.textContent : '';
          if (src.trim() && !BLANK.test(src) && el.querySelector('.webr-run-btn')) todo.push({ el: el });
        }
      }
      return todo;
    }
    window.beforeCodeRun = async function (btn) {
      if (catchingUp || !ranNow) return;           // a run this catch-up started
      var target = btn.closest('.webr-container');
      if (!target) return;
      var host = target.classList.contains('lesson-tryit-run') ? target.closest('.lesson-tryit') : target;
      var todo = codeBefore(target);
      ranNow.add(host);
      if (!todo.length) return;
      catchingUp = true;
      var out = target.querySelector('.webr-output');
      var label = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('running');
      btn.textContent = 'Catching up...';
      try {
        for (var k = 0; k < todo.length; k++) {
          if (out) {
            out.classList.remove('has-content', 'has-error', 'has-message', 'is-quiet', 'is-placeholder');
            out.classList.add('is-catching');
            out.textContent = 'Running the code from the earlier steps first (' + (k + 1) + ' of ' + todo.length + '), so this block has what they made.';
          }
          var u = todo[k];
          ranNow.add(u.el);
          if (u.answer) await runTryit(u.el, u.answer);
          else await window.runWebR(u.el.querySelector('.webr-run-btn'));
        }
      } finally {
        catchingUp = false;
        if (out) { out.classList.remove('is-catching'); out.textContent = ''; }
        btn.innerHTML = label;                        // runWebR sets its own label next
      }
    };

    /* ---- try-it wiring ---- */
    app.querySelectorAll('.lesson-tryit').forEach(function (tryit) {
      var step = tryit.closest('.lesson-step');
      var idx = steps.indexOf(step);
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, tryit)]) {
        tryit.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
      }
      var input = tryit.querySelector('.lesson-tryit-input');
      var checkBtn = tryit.querySelector('.lesson-tryit-check');
      var ok = tryit.querySelector('.lesson-tryit-ok');
      var no = tryit.querySelector('.lesson-tryit-no');
      var re = null;
      try { re = new RegExp(tryit.getAttribute('data-check-regex')); } catch (e) {}
      if (checkBtn) checkBtn.addEventListener('click', function () {
        var pass = re ? re.test(input.value) : true;
        if (ok) ok.classList.toggle('show', pass);
        if (no) no.classList.toggle('show', !pass);
        if (pass) {
          // keep the passing answer: after a reload the catch-up runs it again for the later steps
          state.code = state.code || {};
          state.code[idx] = input.value;
          markBlockSolved(step, tryit, true);
          runTryit(tryit, input.value);
        } else {
          recordMiss(step, tryit);
        }
      });
    });

    /* ---- navigation ---- */
    // Resume: an in-progress lesson reopens where you left off; a COMPLETED lesson
    // reopens at step 1 (review mode) so a finished lesson is never a dead-end.
    var completedLesson = (state.furthest || 0) >= total - 1;
    var i = completedLesson ? 0 : Math.min(state.furthest || 0, total - 1);
    if (!completedLesson && i > 0) {
      showNudgeToast('Picked up where you left off: step ' + (i + 1) + ' of ' + total + '.');
    }
    // A locked viewer never resumes past the preview, whatever localStorage says.
    if (locked) i = Math.min(i, PREVIEW_STEPS - 1);
    var showingPaywall = false;

    function gated(idx) {
      return steps[idx].hasAttribute('data-gate') && !steps[idx].classList.contains('passed');
    }

    /* ---- pass-2 award moments: nudge toast + badge modal ---- */
    var cachedHandle = null;
    function myHandle() {
      if (cachedHandle) return Promise.resolve(cachedHandle);
      try {
        var tk = API && API.token && API.token();
        if (!tk) return Promise.resolve(null);
        return fetch('/api/me/profile', { headers: { 'Authorization': 'Bearer ' + tk } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (p) { cachedHandle = p && p.handle; return cachedHandle; })
          .catch(function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    }
    function showNudgeToast(text) {
      try {
        var el = document.createElement('div');
        el.className = 'lm-nudge-toast';
        el.textContent = text;
        body.appendChild(el);
        setTimeout(function () { el.classList.add('on'); }, 30);
        setTimeout(function () {
          el.classList.remove('on');
          setTimeout(function () { el.remove(); }, 400);
        }, 5200);
      } catch (e) {}
    }
    function showXpPulse(n) {
      try {
        var el = document.createElement('div');
        el.className = 'lm-xp-pulse';
        el.textContent = '+' + n + ' XP';
        app.appendChild(el);
        setTimeout(function () { el.classList.add('on'); }, 20);
        setTimeout(function () { el.classList.remove('on'); }, 1900);
        setTimeout(function () { el.remove(); }, 2400);
      } catch (e) {}
    }
    function showAwardModal(badge) {
      myHandle().then(function (h) {
        try {
          var wrap = document.createElement('div');
          wrap.className = 'lm-award';
          var profileUrl = h ? location.origin + '/u/' + h : location.origin;
          var cardUrl = h ? '/u/' + h + '/badge-card.svg?id=' + encodeURIComponent(badge.id) : '';
          wrap.innerHTML =
            '<div class="lm-award-box">' +
              '<h3>Badge earned</h3>' +
              '<p class="lm-award-name">' + esc(badge.name) + '</p>' +
              (cardUrl ? '<img class="lm-award-card" alt="' + esc(badge.name) + ' share card" src="' + cardUrl + '">' : '') +
              '<div class="lm-award-row">' +
                (h ? '<a class="lm-award-btn li" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(profileUrl) + '">Share on LinkedIn</a>' : '') +
                (h ? '<a class="lm-award-btn" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=' + encodeURIComponent('Just earned the ' + badge.name + ' badge on r-statistics.co: ' + profileUrl) + '">Share on X</a>' : '') +
                '<button class="lm-award-btn keep" type="button">Keep going</button>' +
              '</div>' +
            '</div>';
          wrap.addEventListener('click', function (ev) {
            if (ev.target === wrap || (ev.target.classList && ev.target.classList.contains('keep'))) wrap.remove();
          });
          body.appendChild(wrap);
        } catch (e) {}
      });
    }
    function handleAttemptExtras(res) {
      if (!res) return;
      try {
        if (typeof res.xp_awarded_now === 'number' && res.xp_awarded_now > 0) {
          if (Date.now() - lastClientXpAt > 3500) showXpPulse(res.xp_awarded_now);
        }
        if (res.new_badges && res.new_badges.length) {
          showAwardModal(res.new_badges[0]);
        } else if (res.nudge) {
          showNudgeToast(res.nudge);
        }
        if (res.freeze_used_today) {
          showNudgeToast('A streak freeze saved your streak. Keep it rolling today.');
        }
      } catch (e) {}
    }

    /* First-party intent beacon (see /api/signal). Deduped per session per
       signal+lesson so reloads and re-renders do not spam. */
    function rsSignal(sig, meta) {
      try {
        var k = 'rs-sig:' + sig + ':' + location.pathname;
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, '1');
        var a = localStorage.getItem('rsc-aid');
        if (!a) { a = Math.random().toString(36).slice(2, 12); localStorage.setItem('rsc-aid', a); }
        var hdrs = { 'Content-Type': 'application/json' };
        try {
          var tk = window.RSCExerciseAPI && window.RSCExerciseAPI.token && window.RSCExerciseAPI.token();
          if (tk) hdrs['Authorization'] = 'Bearer ' + tk;
        } catch (e) {}
        fetch('/api/signal', { method: 'POST', keepalive: true, headers: hdrs,
          body: JSON.stringify({ s: sig, p: location.pathname, m: meta || '', a: a }) }).catch(function () {});
      } catch (e) {}
    }

    function renderPaywall() {
      showingPaywall = true;
      rsSignal('paywall_hit', courseId ? courseId + ':' + lessonOrder : '');
      steps.forEach(function (s) { s.classList.remove('on'); });
      var pw = stage.querySelector('.lm-paywall');
      if (!pw) {
        pw = document.createElement('div');
        pw.className = 'lm-paywall';
        pw.innerHTML = '<h3>Continue this course with Pro</h3>' +
          '<p>The first lessons are free. Unlock the full ' + esc(courseTitle) +
          ' course, every interactive lesson, and your certificate with Pro.</p>' +
          '<a href="/pricing.html">See plans &rarr;</a>';
        stage.appendChild(pw);
      }
      pw.style.display = '';
      curEl.textContent = Math.min(i + 1, total);
      midEl.textContent = 'Preview complete';
      backBtn.disabled = false;
      contBtn.disabled = true;
      stage.scrollTop = 0;
    }

    /* Countdown chip in the top bar, day 1 onward (plan: springing it late
       is a trap; showing it early is the device). Only meaningful on Pro
       lessons a pass is holding open; replaces the Get-certified link there. */
    function renderPassChip() {
      var tr = app.querySelector('.lm-top-right');
      if (!tr || tr.querySelector('.lm-pass')) return;
      if (!passState || !passState.active || access !== 'pro') return;
      var a = document.createElement('a');
      a.className = 'lm-pass';
      a.href = '/pricing.html';
      a.textContent = 'Pass: ' + passState.days_left + ' day' +
        (passState.days_left === 1 ? '' : 's') + ' left';
      var cert = tr.querySelector('.lm-cert');
      if (cert) { tr.insertBefore(a, cert); cert.style.display = 'none'; }
      else tr.appendChild(a);
      try { if (typeof gtag === 'function') gtag('event', 'pass_chip_view', { lesson: curSlug, days_left: passState.days_left }); } catch (e) {}
    }

    /* The gate is built once and cached; if it exists when the expired pass
       state arrives, rewrite its copy in place. The guardrail: pass copy
       always says what stays free. */
    function updateGatePassCopy() {
      var g = stage.querySelector('.lm-gate');
      if (!g || body.classList.contains('pro')) return;
      var h = g.querySelector('h3');
      if (h && h.textContent !== 'Your 30-day Data Analyst pass has ended') {
        h.textContent = 'Your 30-day Data Analyst pass has ended';
      }
      if (!g.querySelector('.lm-gate-pass-note')) {
        var n = document.createElement('p');
        n.className = 'lm-gate-pass-note';
        var cpn = gateCoupon();
        n.textContent = cpn
          ? 'Everything you finished stays on your profile. Your 23% code ' + cpn.code + ' works until ' + new Date(cpn.expires_at * 1000).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' }) + '.'
          : 'Everything you finished stays on your profile, and every section still starts with a free lesson.';
        if (h && h.parentNode) h.parentNode.insertBefore(n, h.nextSibling);
      }
    }

    /* ---- Pro gate v2: instant wall over a faded first-content-step teaser.
       The server already strips steps 3+ for non-entitled requests, so the
       teaser exposes only what the old 2-step preview served anyway. ---- */
    function teardownGate() {
      var g = stage.querySelector('.lm-gate'); if (g) g.style.display = 'none';
      stage.classList.remove('lm-gatelock');
      steps.forEach(function (s) { s.classList.remove('lm-teaser', 'lm-teaser-quiz'); });
      var sg = app.querySelector('.lm-segs'); if (sg) sg.classList.remove('lm-gated');
      var sp = app.querySelector('.lm-stepper'); if (sp) sp.classList.remove('lm-gated');
    }
    function fillGateFreeLink() {
      var a = stage.querySelector('[data-gate-free]');
      if (!a || !railCourse || !railCourse.lessons) return;
      for (var j = 0; j < railCourse.lessons.length; j++) {
        var l = railCourse.lessons[j];
        if (String(l.access || '').toLowerCase() !== 'pro' && l.built !== false && l.slug !== curSlug) {
          a.href = '/' + esc(l.slug) + '.html'; a.hidden = false; return;
        }
      }
    }
    /* Wall-to-checkout (2026-09-17). A signed-in free member at the wall is at
       peak intent, so the wall itself sells: the local price, one click into
       Paddle, and the pass coupon applied when one exists. Anonymous visitors
       keep the sign-in path; the pricing page stays one link away. */
    var gateUpgraded = false;
    var gatePlan = 'allaccess';
    var gateCheckoutResumed = false;
    function gateCoupon() { return (passState && passState.coupon && passState.coupon.code) ? passState.coupon : null; }
    function loadCheckoutScript(onReady) {
      if (window.rsCheckout) { if (onReady) window.rsCheckout.ready(onReady); return; }
      var existing = document.getElementById('rs-checkout-js');
      if (existing) {
        existing.addEventListener('load', function () { if (window.rsCheckout && onReady) window.rsCheckout.ready(onReady); });
        return;
      }
      var sc = document.createElement('script');
      sc.id = 'rs-checkout-js';
      sc.src = '/www/checkout.js?v=1';
      sc.defer = true;
      sc.onload = function () { if (window.rsCheckout && onReady) window.rsCheckout.ready(onReady); };
      document.head.appendChild(sc);
    }
    function syncGatePrices(g) {
      if (!g) return;
      loadCheckoutScript(function (p) {
        var aaY = p.price('allaccess', 'year');
        var aaM = p.price('allaccess', 'month');
        var stY = p.price('single', 'year');
        var aaEl = g.querySelector('[data-plan-price="allaccess"]');
        var stEl = g.querySelector('[data-plan-price="single"]');
        if (aaEl && aaY) aaEl.innerHTML = '<b>' + esc(aaY) + '</b><span>/yr</span>';
        if (stEl && stY) stEl.innerHTML = '<b>' + esc(stY) + '</b><span>/yr</span>';
        var note = g.querySelector('.lm-gate-price');
        var c = gateCoupon();
        if (note && c) {
          var cPct = (String(c.code).match(/^(?:PASS|PRO|SAVE|BACK)(\d{1,2})/) || [0, '23'])[1];
          note.textContent = 'Your ' + cPct + '% code ' + c.code + ' applies automatically at checkout.';
          note.hidden = false;
        } else if (note && aaM) {
          note.textContent = 'Or from ' + aaM + '/month on flexible billing.';
          note.hidden = false;
        }
      });
    }
    function launchGateCheckout(plan) {
      plan = plan || gatePlan || 'allaccess';
      var cp = gateCoupon();
      var rm = curRoadmap();
      var trk = (rm && rm.track) || '';
      try { if (typeof gtag === 'function') gtag('event', 'pro_gate_cta', { target: 'checkout', plan: plan, lesson: curSlug }); } catch (e) {}
      if (!hasAuthToken()) {
        var sep = location.search ? '&' : '?';
        var nextUrl = location.pathname + location.search + (location.search.indexOf('checkout=') === -1 ? sep + 'checkout=' + encodeURIComponent(plan) : '');
        location.href = '/signin.html?next=' + encodeURIComponent(nextUrl);
        return;
      }
      if (window.rsCheckout) {
        window.rsCheckout.open(plan, { term: 'year', track: trk || undefined, code: cp ? cp.code : null });
      } else {
        loadCheckoutScript(function () {
          if (window.rsCheckout) window.rsCheckout.open(plan, { term: 'year', track: trk || undefined, code: cp ? cp.code : null });
          else location.href = '/pricing.html';
        });
      }
    }
    function maybeResumeGateCheckout() {
      if (gateCheckoutResumed || !locked || !hasAuthToken()) return;
      try {
        var qs = new URLSearchParams(location.search);
        var wanted = qs.get('checkout');
        if (wanted === 'allaccess' || wanted === 'single') {
          gateCheckoutResumed = true;
          gatePlan = wanted;
          if (history && history.replaceState) {
            qs.delete('checkout');
            var clean = location.pathname + (qs.toString() ? '?' + qs.toString() : '') + location.hash;
            history.replaceState(null, '', clean);
          }
          launchGateCheckout(wanted);
        }
      } catch (e) {}
    }
    function upgradeGateForMember() {
      var g = stage.querySelector('.lm-gate');
      if (!g || gateUpgraded || body.classList.contains('pro')) return;
      gateUpgraded = true;
      var title = (document.querySelector('h1') || {}).textContent || document.title || curSlug;
      rsSignal('pro_wall_hit', (courseId ? courseId + ':' + lessonOrder : '') + '|' + String(title).replace(/\s+/g, ' ').trim().slice(0, 120));
      var si = g.querySelector('.lm-gate-signin-row');
      if (si) si.hidden = true;
      var price = g.querySelector('.lm-gate-price');
      var fine = g.querySelector('.lm-gate-fine');
      var c = gateCoupon();
      var cPct = c ? (String(c.code).match(/^(?:PASS|PRO|SAVE|BACK)(\d{1,2})/) || [0, '23'])[1] : '';
      if (price && c) {
        price.textContent = 'Your ' + cPct + '% code ' + c.code + ' applies automatically at checkout.';
        price.hidden = false;
      }
      if (!c && fine && !g.querySelector('[data-gate-offer]')) {
        fetch('/api/offer', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (!d || !d.enabled || !d.percent) return;
            var ask = document.createElement('a');
            ask.className = 'lm-gate-alt';
            ask.setAttribute('data-gate-offer', '1');
            ask.href = '/pricing.html?ask=price#deciding';
            ask.textContent = 'Is the price the problem? I will email you a ' + d.percent
              + '% code for the annual plans';
            fine.insertAdjacentElement('beforebegin', ask);
          })
          .catch(function () {});
      }
      syncGatePrices(g);
    }
    function renderProGate() {
      steps.forEach(function (s) { s.classList.remove('on'); });
      var pw = stage.querySelector('.lm-paywall'); if (pw) pw.style.display = 'none';
      var teaser = steps.length > 1 ? steps[1] : steps[0];
      if (teaser) {
        teaser.classList.add('on', 'lm-teaser');
        if (lessonKind === 'quiz') teaser.classList.add('lm-teaser-quiz');
        if (window.LessonWidgets) { try { window.LessonWidgets.mountAll(teaser); } catch (e) {} }
      }
      stage.classList.add('lm-gatelock');
      var g = stage.querySelector('.lm-gate');
      if (!g) {
        var isProUser = body.classList.contains('pro');
        var isSignedIn = hasAuthToken();
        var desc = '';
        try {
          var m = document.querySelector('meta[name="Description"]') || document.querySelector('meta[name="description"]');
          desc = (m && m.getAttribute('content')) || '';
        } catch (e) {}
        var pos = 'Pro lesson'
          + (ds.courseLesson && ds.courseTotal ? ' · ' + esc(ds.courseLesson) + ' of ' + esc(ds.courseTotal) : '')
          + (total ? ' · ' + total + ' steps' : '');
        var coverH2 = steps[0] && steps[0].querySelector('h2');
        var lessonName = '';
        if (coverH2) {
          var h2Clone = coverH2.cloneNode(true);
          h2Clone.querySelectorAll('a, .anchorjs-link, .headerlink').forEach(function (a) { a.remove(); });
          lessonName = (h2Clone.textContent || '').replace(/^\s*#+\s*/, '').replace(/\s*#+\s*$/, '').trim();
        }
        var nextSignin = encodeURIComponent(location.pathname + location.search);
        var heading = isProUser
          ? 'This lesson is in a different track'
          : (passState && passState.claimed && !passState.active
              ? 'Your 30-day Data Analyst pass has ended'
              : (lessonName ? 'Unlock ' + esc(lessonName) : 'Unlock this Pro lesson'));
        g = document.createElement('div');
        g.className = 'lm-gate';
        // tex2jax_ignore: MathJax runs on lesson pages and would otherwise
        // treat the $ signs in the price cards as inline-math delimiters.
        g.innerHTML = '<div class="lm-gate-card tex2jax_ignore">' +
          '<div class="lm-gate-body">' +
            '<div class="lm-gate-top">' +
              '<span class="lm-gate-ic" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>' +
              '</span>' +
              '<p class="lm-gate-pos">' + pos + '</p>' +
            '</div>' +
            '<h3>' + heading + '</h3>' +
            (desc ? '<p class="lm-gate-desc">' + esc(desc) + '</p>' : '') +
            '<div class="lm-gate-plans" role="radiogroup" aria-label="Choose a Pro plan">' +
              '<button type="button" class="lm-gate-plan on" data-gate-plan="allaccess" role="radio" aria-checked="true">' +
                '<span class="lm-gp-radio" aria-hidden="true"></span>' +
                '<span class="lm-gp-info">' +
                  '<span class="lm-gp-top"><span class="lm-gp-name">All-Access</span><span class="lm-gp-tag">Best value</span></span>' +
                  '<span class="lm-gp-sub">Every track, interactive course &amp; certificate</span>' +
                '</span>' +
                '<span class="lm-gp-price" data-plan-price="allaccess"><b>$128</b><span>/yr</span></span>' +
              '</button>' +
              '<button type="button" class="lm-gate-plan" data-gate-plan="single" role="radio" aria-checked="false">' +
                '<span class="lm-gp-radio" aria-hidden="true"></span>' +
                '<span class="lm-gp-info">' +
                  '<span class="lm-gp-top"><span class="lm-gp-name">Single Track</span></span>' +
                  '<span class="lm-gp-sub">Full access to ' + esc(courseTitle ? 'this track' : 'one track') + '</span>' +
                '</span>' +
                '<span class="lm-gp-price" data-plan-price="single"><b>$65</b><span>/yr</span></span>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="lm-gate-cta" data-gate-cta data-gate-buy="allaccess">' +
              (isProUser ? 'Upgrade to All-Access &rarr;' : 'Unlock All-Access &rarr;') +
            '</button>' +
            '<p class="lm-gate-price" hidden></p>' +
            '<p class="lm-gate-fine">14-day refund guarantee · Cancel anytime · <a href="/pricing.html">All plans</a></p>' +
          '</div>' +
          '<div class="lm-gate-foot">' +
            '<span class="lm-gate-signin-row"' + (isSignedIn ? ' hidden' : '') + '>Have an account? <a class="lm-gate-signin" href="/signin.html?next=' + nextSignin + '">Sign in</a></span>' +
            '<a class="lm-gate-free" data-gate-free hidden>Try a free lesson &rarr;</a>' +
          '</div>' +
          '</div>';
        stage.appendChild(g);
        g.addEventListener('click', function (ev) {
          var planBtn = ev.target.closest && ev.target.closest('[data-gate-plan]');
          if (planBtn) {
            gatePlan = planBtn.getAttribute('data-gate-plan') || 'allaccess';
            g.querySelectorAll('[data-gate-plan]').forEach(function (b) {
              var on = b === planBtn;
              b.classList.toggle('on', on);
              b.setAttribute('aria-checked', on ? 'true' : 'false');
            });
            var ctaBtn = g.querySelector('[data-gate-cta]');
            if (ctaBtn) {
              ctaBtn.setAttribute('data-gate-buy', gatePlan);
              ctaBtn.innerHTML = gatePlan === 'single'
                ? 'Unlock Single Track &rarr;'
                : (isProUser ? 'Upgrade to All-Access &rarr;' : 'Unlock All-Access &rarr;');
            }
            return;
          }
          var t = ev.target.closest && ev.target.closest('[data-gate-cta],[data-gate-free]');
          if (!t) return;
          if (t.hasAttribute('data-gate-buy')) {
            ev.preventDefault();
            launchGateCheckout(t.getAttribute('data-gate-buy') || gatePlan);
            return;
          }
          try { if (typeof gtag === 'function') gtag('event', 'pro_gate_cta', { target: 'free-lesson', lesson: curSlug }); } catch (e) {}
        });
        syncGatePrices(g);
        try { if (typeof gtag === 'function') gtag('event', 'pro_gate_view', { lesson: curSlug, course: courseId || '' }); } catch (e) {}
      } else { g.style.display = ''; }
      if (passState && passState.claimed && !passState.active) updateGatePassCopy();
      if (meState && meState.user && !meState.pro) upgradeGateForMember();
      fillGateFreeLink();
      segEls.forEach(function (e2) { e2.className = ''; });
      curEl.textContent = 1;
      midEl.textContent = 'Pro lesson';
      backBtn.disabled = true;
      contBtn.disabled = true;
      var sg2 = app.querySelector('.lm-segs'); if (sg2) sg2.classList.add('lm-gated');
      var sp2 = app.querySelector('.lm-stepper'); if (sp2) sp2.classList.add('lm-gated');
      stage.scrollTop = 0;
    }

    function renderSignInWall() {
      rsSignal('signin_wall_hit', courseId ? courseId + ':' + lessonOrder : '');
      steps.forEach(function (s) { s.classList.remove('on'); });
      var w = stage.querySelector('.lm-signin');
      if (!w) {
        var next = encodeURIComponent(location.pathname + location.search);
        w = document.createElement('div');
        w.className = 'lm-signin';
        w.innerHTML = '<h3>Create a free account to keep going</h3>' +
          '<p>You have started <b>' + esc(courseTitle) + '</b>. It is free to continue: a free account unlocks the rest of this course, saves your progress, and lets you pick up on any device.</p>' +
          '<a class="lm-signin-cta" href="/signin.html?next=' + next + '">Sign in to continue &rarr;</a>' +
          '<p class="lm-signin-fine">Free account, no card. Your first two lessons stay open.</p>' +
          '<a class="lm-signin-back" href="' + esc(exitTarget()) + '">&larr; Back to ' + esc(exitLabel()) + '</a>';
        stage.appendChild(w);
      } else { w.style.display = ''; }
      segEls.forEach(function (e) { e.className = ''; });
      curEl.textContent = Math.min(lessonOrder || (i + 1), total);
      midEl.textContent = 'Free account needed';
      backBtn.disabled = true;
      contBtn.disabled = true;
      stage.scrollTop = 0;
    }

    function render() {
      if (accountLocked) { renderSignInWall(); return; }
      // Gate v2: locked lessons never render content - the gate over its
      // faded teaser is the entire experience until entitlement unlocks.
      if (locked && !gateHold) { renderProGate(); return; }
      teardownGate();
      /* The learner is looking at real lesson content: past the Pro gate and
         past the sign-in wall. rsSignal dedupes per session per path, so this
         fires once per lesson opened. /api/signal has always accepted
         lesson_start; nothing ever sent it, which is why activation had a
         numerator (lesson_complete) and no denominator. */
      rsSignal('lesson_start', courseId ? courseId + ':' + lessonOrder : curSlug);
      var sw = stage.querySelector('.lm-signin'); if (sw) sw.style.display = 'none';
      if (showingPaywall) { var p = stage.querySelector('.lm-paywall'); if (p) p.style.display = 'none'; showingPaywall = false; }
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      segEls.forEach(function (e, k) {
        var cls = k < i ? 'done' : (k === i ? 'cur' : '');
        if (e.hasAttribute('data-practice') && (state.passed[k] || (steps[k] && steps[k].classList.contains('passed')))) {
          cls = (cls ? cls + ' ' : '') + 'solved';
        }
        e.className = cls;
      });
      curEl.textContent = i + 1;
      var stepChanged = i !== lastRenderedStep;
      lastRenderedStep = i;
      if (i !== lastStepTracked) {
        lastStepTracked = i;
        try { if (typeof gtag === 'function') gtag('event', 'lesson_step_shown', { lesson: curSlug, step: i + 1, total: total }); } catch (e) {}
      }
      midEl.textContent = locked
        ? 'Preview · step ' + (i + 1) + ' of ' + total
        : 'Step ' + (i + 1) + ' of ' + total;
      backBtn.disabled = i === 0;
      var last = i === total - 1;
      contBtn.classList.remove('lm-nudge');
      contBtn.innerHTML = last ? (nextHref ? 'Next lesson &rarr;' : 'Finish &check;') : 'Continue &rarr;';
      contBtn.disabled = gated(i);
      if (i > state.furthest) { state.furthest = i; save(); }
      if (window.LessonWidgets) window.LessonWidgets.mountAll(steps[i]);
      if (stepChanged) {
        checkStepMilestone(i, false);
        stage.scrollTop = 0;
      }
      if (last) { if (courseId) markCourseLessonDone(curSlug); showCompleteActions(); }   // last step = done + next-actions
    }

    function go(delta) {
      var target = i + delta;
      if (target < 0 || target >= total) {
        if (target >= total && i === total - 1 && nextHref) { location.href = nextHref; }
        return;
      }
      // Gate v2 belt-and-suspenders: no stepping while locked, any direction.
      if (locked && !gateHold) { renderProGate(); return; }
      i = target;
      render();
    }

    backBtn.addEventListener('click', function () {
      if (showingPaywall) { render(); return; }
      go(-1);
    });
    contBtn.addEventListener('click', function () { go(1); });
    document.addEventListener('keydown', function (e) {
      // Never hijack arrow keys while the reader is typing in a code editor,
      // input, or any editable field - there the arrows must move the caret.
      var t = e.target;
      if (t && (t.isContentEditable ||
                (t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) ||
                (t.closest && t.closest('.webr-container, .webr-editor, .webr-editor-input, [contenteditable="true"]')))) {
        return;
      }
      if (e.key === 'ArrowRight' && !contBtn.disabled) go(1);
      else if (e.key === 'ArrowLeft' && !backBtn.disabled) go(-1);
    });

    /* ---- course rail (left playlist) + fullscreen ----
       The rail is built from /courses.json (fetched once). It lists the course's
       lessons in order with done ticks (from a per-course localStorage set that
       every lesson page shares) and Pro locks. If the fetch fails or there is no
       matching course, the rail stays empty (CSS hides it) and the player works
       exactly as before via the next/prev already in body.dataset. */
    function courseState() { try { return JSON.parse(localStorage.getItem(COURSE_KEY)) || {}; } catch (e) { return {}; } }
    function courseSave(s) { try { localStorage.setItem(COURSE_KEY, JSON.stringify(s)); } catch (e) {} }
    function markCourseLessonDone(slug) {
      if (!slug) return;
      var s = courseState(); s.completed = s.completed || {};
      if (!s.completed[slug]) { s.completed[slug] = true; s.last = slug; courseSave(s); renderRail(); rsSignal('lesson_complete', courseId ? courseId + ':' + lessonOrder : slug); }
    }
    /* ---- the drill-up rail: lessons -> section -> track, all from courses.json ----
       Default view is this course's lessons. The up-button climbs to the section
       (sibling interactive courses) then the track (its sections), and from there
       out to the roadmap. Built only when the course has roadmap data; without it
       the rail is the simple single-course list, exactly as before. */
    function curRoadmap() { return (railCourse && railCourse.roadmap) || null; }
    function buildTrackIndex() {
      var rm = curRoadmap(); if (!rm || !rm.track) return null;
      var idx = { track: rm.track, trackLabel: rm.trackLabel || rm.track, sections: {} };
      allCourses.forEach(function (c) {
        if (!c.roadmap || c.roadmap.track !== rm.track) return;
        var n = c.roadmap.section;
        var sec = idx.sections[n] || (idx.sections[n] = { n: n, label: c.roadmap.sectionLabel || ('Section ' + n), courses: [] });
        sec.courses.push(c);
      });
      return idx;
    }
    function sectionNums() { return Object.keys(trackIndex.sections).map(Number).sort(function (a, b) { return a - b; }); }
    var RAIL_LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    function railLessonRows(course, done, pro) {
      var h = '';
      (course.lessons || []).forEach(function (l) {
        var cur = l.slug === curSlug, isDone = !!done[l.slug];
        var lk = String(l.access || '').toLowerCase() === 'pro' && !pro;
        var soon = l.built === false;
        var cls = 'lm-rail-item' + (cur ? ' current' : '') + (isDone ? ' done' : '') + (lk ? ' locked' : '') + (soon ? ' soon' : '');
        var mk = isDone ? '<span class="lm-rail-mk done">&#10003;</span>' : '<span class="lm-rail-mk">' + (l.order || '') + '</span>';
        var badge = soon ? '<span class="lm-rail-badge">soon</span>' : (lk ? '<span class="lm-rail-lock" title="Pro lesson" aria-label="Pro lesson">' + RAIL_LOCK_SVG + '</span>' : '');
        var inner = mk + '<span class="lm-rail-tx">' + esc(l.title) + '</span>' + badge;
        if (cur || soon) h += '<li><span class="' + cls + '"' + (cur ? ' aria-current="step"' : '') + '>' + inner + '</span></li>';
        else h += '<li><a class="' + cls + '" href="/' + esc(l.slug) + '.html">' + inner + '</a></li>';
      });
      return h;
    }
    function railUp(label) {
      return '<button type="button" class="lm-rail-up" data-rail-up>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>' +
        '<span>' + esc(label) + '</span></button>';
    }
    function renderLessonsLevel(done, pro, hasUp) {
      var dn = railCourse.lessons.filter(function (l) { return done[l.slug]; }).length;
      var rm = curRoadmap();
      var up = (hasUp && rm) ? railUp(rm.sectionLabel || 'This section') : '';
      return '<div class="lm-rail-head">' + up +
        '<span class="lm-rail-title">' + esc(railCourse.title) + '</span>' +
        '<span class="lm-rail-prog">' + dn + ' / ' + railCourse.lessons.length + ' done</span></div>' +
        '<ol class="lm-rail-list">' + railLessonRows(railCourse, done, pro) + '</ol>';
    }
    function renderSectionLevel(done, pro) {
      var sec = trackIndex.sections[viewSection];
      if (!sec) return renderLessonsLevel(done, pro, true);
      var h = '<div class="lm-rail-head">' + railUp(trackIndex.trackLabel) +
        '<span class="lm-rail-eyebrow">Section ' + esc(sec.n) + '</span>' +
        '<span class="lm-rail-title">' + esc(sec.label) + '</span></div>';
      sec.courses.forEach(function (c) {
        var isCur = c.course_id === courseId;
        var cdn = (c.lessons || []).filter(function (l) { return done[l.slug]; }).length;
        h += '<div class="lm-rail-course' + (isCur ? ' current' : '') + '">' +
          '<div class="lm-rail-csub">' + esc(c.title) + '<span>' + cdn + ' / ' + (c.lessons || []).length + '</span></div>' +
          '<ol class="lm-rail-list">' + railLessonRows(c, done, pro) + '</ol></div>';
      });
      return h;
    }
    function renderTrackLevel(done, pro) {
      var h = '<div class="lm-rail-head">' + railUp('The roadmap') +
        '<span class="lm-rail-eyebrow">Track</span>' +
        '<span class="lm-rail-title">' + esc(trackIndex.trackLabel) + '</span></div><ol class="lm-rail-list">';
      sectionNums().forEach(function (n) {
        var sec = trackIndex.sections[n], isCur = n === curSection;
        var nLes = sec.courses.reduce(function (a, c) { return a + (c.lessons || []).length; }, 0);
        h += '<li><button type="button" class="lm-rail-item lm-rail-secrow' + (isCur ? ' current' : '') + '" data-rail-section="' + esc(n) + '">' +
          '<span class="lm-rail-mk">' + esc(n) + '</span>' +
          '<span class="lm-rail-tx">' + esc(sec.label) + '<span class="lm-rail-sub">' + nLes + ' lesson' + (nLes === 1 ? '' : 's') + '</span></span>' +
          '<svg class="lm-rail-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></button></li>';
      });
      return h + '</ol><a class="lm-rail-foot" href="' + roadmapTrackUrl(curRoadmap()) + '">Full ' + esc(trackIndex.trackLabel) + ' roadmap &rarr;</a>';
    }
    function renderRail() {
      var rail = app.querySelector('.lm-rail');
      if (!rail || !railCourse || !railCourse.lessons) return;
      app.classList.add('lm-has-rail');
      var st = courseState(), done = st.completed || {}, pro = body.classList.contains('pro') || !!(passState && passState.active);
      if (!curRoadmap() || !trackIndex) { rail.innerHTML = renderLessonsLevel(done, pro, false); return; }
      if (railLevel === 'track') rail.innerHTML = renderTrackLevel(done, pro);
      else if (railLevel === 'section') rail.innerHTML = renderSectionLevel(done, pro);
      else rail.innerHTML = renderLessonsLevel(done, pro, true);
    }
    function wireRail() {
      if (railWired) return;
      var rail = app.querySelector('.lm-rail'); if (!rail) return;
      railWired = true;
      rail.addEventListener('click', function (e) {
        if (e.target.closest('.lm-rail-up')) {
          e.preventDefault();
          if (railLevel === 'lessons') { viewSection = curSection; railLevel = 'section'; }
          else if (railLevel === 'section') { railLevel = 'track'; }
          else { location.href = roadmapTrackUrl(curRoadmap()); return; }
          renderRail();
          return;
        }
        var sb = e.target.closest('[data-rail-section]');
        if (sb) { e.preventDefault(); viewSection = parseInt(sb.getAttribute('data-rail-section'), 10); railLevel = 'section'; renderRail(); }
      });
    }
    function buildRail() {
      if (windowed) { buildWindowRail(); return; }   // daily lessons have their own
      if (!courseId) return;
      fetch('/courses.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !data.courses) return;
        allCourses = data.courses;
        for (var k = 0; k < allCourses.length; k++) { if (allCourses[k].course_id === courseId) { railCourse = allCourses[k]; break; } }
        if (!railCourse) return;
        trackIndex = buildTrackIndex();
        curSection = (railCourse.roadmap && railCourse.roadmap.section) || null;
        viewSection = curSection;
        var s = courseState(); s.last = curSlug; courseSave(s);
        wireRail();
        renderRail();
        renderCrumbs();
        fillGateFreeLink();
        if (i === total - 1) showCompleteActions();   // refresh the card with progress if we're already on the end
      }).catch(function () {});
    }


    /* =====================================================================
       THE DAILY LESSON RAIL
       Windowed lessons only. Reached solely from buildRail()'s first line,
       and every selector it writes lives under
       body[data-lesson-access="windowed"] in lesson-mode.css.

       One loud element, used where the action is: a ring on each lesson that
       is still open, at most three, soonest first, so the first ring in the
       list is always the nearest deadline. Closed lessons carry no geometry,
       one label, and the way back in on hover.

       Data is one authenticated call to /api/me/shelf. A reader who opened the
       lesson from a signed email link on a device with no session has no
       bearer token; the call 401s, the rail stays empty and CSS hides it, and
       the lesson reads exactly as it does today. That is the intended
       degradation, not an oversight.
       ===================================================================== */
    var winShelf = null;
    var winLink = null;          // 'u=..&t=..' when the page was opened from an email
    var winUsedLink = false;     // and true only once it is what identified them
    var WIN_COLLAPSE_KEY = 'rsc-daily-rail-collapsed';
    var WIN_HAS_KEY = 'rsc-daily-rail-has';   // did this reader have one last time

    /* The signed pair the email put in the address bar. The middleware already
       trusts it to serve this lesson; the rail uses it to ask who the reader is
       when there is no session, and carries it on to the next lesson so the
       links it draws actually open. */
    function winLinkParams() {
      try {
        var p = new URLSearchParams(location.search);
        var u = p.get('u'), t = p.get('t');
        return (u && t) ? ('u=' + encodeURIComponent(u) + '&t=' + encodeURIComponent(t)) : null;
      } catch (e) { return null; }
    }
    /* The token rides along only for a reader the link actually identified.
       Without it the next lesson would 302 them to the expiry page, so the rail
       would list lessons and then refuse every one. A signed-in reader needs
       none of that, and their links stay clean. */
    function winHref(slug) {
      return '/' + slug + '.html' + (winUsedLink && winLink ? '?' + winLink : '');
    }
    /* Does this browser hold a session at all? The same probe auth-hydrate
       uses. If it does, the reader has an account and the rail must be read as
       theirs, however long the token takes to arrive: falling back to a link
       that happens to be in the address bar would answer for the wrong person
       and then drag that link through every row. */
    function winHasSession() {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf('sb-') === 0 && k.slice(-11) === '-auth-token' &&
              (localStorage.getItem(k) || '').length) return true;
        }
      } catch (e) {}
      return false;
    }
    function winIsPro() {
      return body.classList.contains('pro') || !!(winShelf && winShelf.pro);
    }

    function winHasRemembered() {
      try { return localStorage.getItem(WIN_HAS_KEY); } catch (e) { return null; }
    }
    function winRemember(has) {
      try { localStorage.setItem(WIN_HAS_KEY, has ? '1' : '0'); } catch (e) {}
    }
    function winCollapsed() {
      try { return localStorage.getItem(WIN_COLLAPSE_KEY) === '1'; } catch (e) { return false; }
    }
    function winSetCollapsed(v) {
      try { localStorage.setItem(WIN_COLLAPSE_KEY, v ? '1' : '0'); } catch (e) {}
    }

    function winLeft(sec) {              // seconds remaining -> what the row says
      if (sec < 3600) return Math.max(1, Math.round(sec / 60)) + ' min left';
      if (sec < 86400) return Math.round(sec / 3600) + 'h left';
      var d = new Date(sec * 1000 + Date.now());
      return winDayShort(d) + ', ' + winTime(d);
    }
    var WIN_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var WIN_MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                   'August', 'September', 'October', 'November', 'December'];
    function winDayShort(d) { return WIN_DOW[d.getDay()] + ' ' + d.getDate(); }
    function winTime(d) {
      var h = d.getHours(), ap = h < 12 ? 'am' : 'pm', m = d.getMinutes();
      h = h % 12 || 12;
      return h + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ap;
    }
    function winUrgency(sec) {
      if (sec < 3600) return 'is-urgent';
      if (sec < 86400) return 'is-soon';
      return '';
    }
    /* One label carrying both facts. Whether they read it and how long ago it
       shut are two answers to the same question, and the pair is the
       interesting answer. A lesson they finished needs no date, because
       nothing was lost. */
    function winLabel(r, now, pro) {
      if (r.finished) return 'finished';
      if (pro) return 'not started';
      var closed = new Date(r.closes_at * 1000), today = new Date(now * 1000);
      var sameDay = closed.getDate() === today.getDate() &&
                    closed.getMonth() === today.getMonth() &&
                    closed.getFullYear() === today.getFullYear();
      if (sameDay) return 'missed today';
      if (now - r.closes_at < 172800) return 'missed yesterday';
      return 'not opened';
    }
    /* The ring. 18px, 1.75px stroke, and an arc that never falls below a tenth
       of the circle: a window with forty minutes left is 0.9 percent of 72
       hours, and an arc that thin is an empty ring, which is the opposite of
       what it has to say. */
    function winRing(frac, cls, done) {
      var S = 18, W = 1.75, R = (S - W) / 2, C = 2 * Math.PI * R;
      if (done) {
        return '<span class="lm-dial is-done"><svg width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '" aria-hidden="true">' +
          '<circle class="trk" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke-width="' + W + '"/>' +
          '<path class="tick" d="M5.2 9.2 L7.7 11.7 L12.8 6.4"/></svg></span>';
      }
      frac = Math.max(0.1, Math.min(1, frac));
      return '<span class="lm-dial ' + (cls || '') + '"><svg width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '" aria-hidden="true">' +
        '<circle class="trk" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke-width="' + W + '"/>' +
        '<circle class="arc" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke-width="' + W + '"' +
        ' stroke-linecap="round" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + (C * (1 - frac)).toFixed(2) + '"/></svg></span>';
    }
    function winPlace(r) {
      if (!r.course_title) return '';
      return r.part ? r.course_title + ', part ' + r.part + ' of ' + r.parts : r.course_title;
    }

    function winRailHtml() {
      var d = winShelf; if (!d) return '';
      var pro = winIsPro();
      var now = Math.floor(Date.now() / 1000);
      var win = (d.window_hours || 72) * 3600;
      var open = d.open || [], closed = d.closed || [];
      var h = '';

      h += '<div class="lm-rail-head">' +
        '<button type="button" class="lm-rail-collapse" data-rail-collapse aria-expanded="true"' +
        ' title="Collapse your daily lessons" aria-label="Collapse your daily lessons">' +
        '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"' +
        ' stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="2.2" y="3.6" width="13.6" height="10.8" rx="2.4"/><path d="M7.2 3.6 V14.4"/>' +
        '<path class="fill" d="M4.6 3.6 H7.2 V14.4 H4.6 A2.4 2.4 0 0 1 2.2 12 V6 A2.4 2.4 0 0 1 4.6 3.6 Z"' +
        ' fill="currentColor" stroke="none"/>' +
        /* which way it will move, so the press is predictable */
        '<path class="dir" d="M12.7 7.1 L10.6 9 L12.7 10.9" stroke-linecap="round"/>' +
        '</svg></button>' +
        '<span class="lm-rail-h">Your daily lessons</span>' +
        '<span class="lm-rail-sub">' +
          (pro ? 'No windows on your account'
               : (d.position ? 'Day ' + d.position + ' of the series' : 'Your series so far')) +
        '</span></div>';

      h += '<div class="lm-rail-scroll">';

      if (open.length) {
        h += '<div class="lm-rail-grp">' + (pro ? 'Reading now' : 'Open') +
             ' <span>' + open.length + '</span></div><ol class="lm-rail-rows">';
        open.forEach(function (r) {
          var left = Math.max(0, r.closes_at - now);
          var u = pro ? '' : winUrgency(left);
          var cur = r.slug === curSlug;
          var inner = winRing(pro ? 1 : left / win, u, r.finished) +
            '<span class="lm-rail-tx"><span class="lm-rail-t">' + esc(r.subject) + '</span></span>' +
            (pro ? '' : '<span class="lm-rail-when">' + esc(winLeft(left)) + '</span>');
          var attr = ' title="' + esc(winPlace(r)) + '"';
          h += '<li>' + (cur
            ? '<span class="lm-rail-row is-current ' + u + '"' + attr + ' aria-current="step">' + inner + '</span>'
            : '<a class="lm-rail-row ' + u + '" href="' + esc(winHref(r.slug)) + '"' + attr + '>' + inner + '</a>') + '</li>';
        });
        h += '</ol>';
      }

      if (closed.length) {
        h += '<div class="lm-rail-grp">Earlier <span>' +
             (pro ? 'progress' : closed.length) + '</span></div><ol class="lm-rail-rows">';
        closed.forEach(function (r) {
          // For a paying member these are not shut at all, they are simply
          // earlier. Dimming them to the disabled ink says the opposite of what
          // is true: every one of them opens on a click.
          h += '<li><a class="lm-rail-row is-shut' + (pro ? ' is-available' : '') +
            (r.finished ? ' is-read' : '') + '" href="' + esc(winHref(r.slug)) + '"' +
            ' data-shut="' + esc(r.slug) + '">' +
            '<span class="lm-rail-pad"></span>' +
            '<span class="lm-rail-tx"><span class="lm-rail-t">' + esc(r.subject) + '</span></span>' +
            '<span class="lm-rail-state">' + esc(winLabel(r, now, pro)) + '</span>' +
            '</a></li>';
        });
        h += '</ol>';
      }
      h += '</div>';

      h += '<div class="lm-rail-mini"><ol>' + open.map(function (r) {
        var left = Math.max(0, r.closes_at - now);
        return '<li><a href="' + esc(winHref(r.slug)) + '" title="' + esc(r.subject) +
          (pro ? '' : ' \u00b7 ' + winLeft(left)) + '">' +
          winRing(pro ? 1 : left / win, pro ? '' : winUrgency(left), r.finished) + '</a></li>';
      }).join('') + '</ol></div>';

      if (!pro && closed.length) {
        /* The one place on this rail that mentions Pro. It used to lead with a
           running count of what had shut, which turns a sidebar into a tally
           kept against the reader. The count still gets said once, in the
           closed-shelf email, to people who were actually using the lessons. */
        h += '<div class="lm-rail-foot"><a href="#" data-win-all>Reopen with Pro</a></div>';
      } else if (pro) {
        h += '<div class="lm-rail-foot">Nothing in this list expires.</div>';
      }
      return h;
    }

    function winRender() {
      var rail = app.querySelector('.lm-rail');
      if (!rail || !winShelf) return;
      var any = (winShelf.open || []).length || (winShelf.closed || []).length;
      winRemember(!!any);
      if (!any) {
        // nothing to show: drop the held space rather than leave a bare column
        rail.classList.remove('is-reserved');
        rail.innerHTML = '';
        var w0 = app.querySelector('.lm-win');
        if (w0) { w0.hidden = true; w0.innerHTML = ''; }
        return;
      }
      rail.classList.remove('is-reserved');
      app.classList.add('lm-has-rail');
      rail.innerHTML = winRailHtml();
      if (winCollapsed()) {
        rail.classList.add('is-collapsed');
        var t = rail.querySelector('[data-rail-collapse]');
        if (t) {
          t.setAttribute('aria-expanded', 'false');
          t.setAttribute('title', 'Show your daily lessons');
          t.setAttribute('aria-label', 'Show your daily lessons');
        }
      }
      winRenderLine();
    }

    /* One line under the step dots: when THIS lesson closes, with a hairline
       that empties across its window. It sits on the row the decision is made
       on rather than floating, and it never appears for a member who has paid
       the deadline away. */
    function winRenderLine() {
      var el = app.querySelector('.lm-win');
      if (!el || !winShelf) return;
      el.classList.remove('is-reserved');
      var pro = winIsPro();
      var here = (winShelf.open || []).filter(function (r) { return r.slug === curSlug; })[0];
      if (pro || !here) { el.hidden = true; el.innerHTML = ''; return; }
      var now = Math.floor(Date.now() / 1000);
      var win = (winShelf.window_hours || 72) * 3600;
      var left = Math.max(0, here.closes_at - now);
      var closes = new Date(here.closes_at * 1000);
      var u = winUrgency(left);
      var says = left < 86400
        ? 'This lesson <em>closes in ' + (left < 3600
            ? Math.max(1, Math.round(left / 60)) + ' minutes'
            : Math.round(left / 3600) + ' hours') + '</em>'
        : 'This lesson is <em>open until ' + WIN_DOW_FULL[closes.getDay()] + ', ' + winTime(closes) + '</em>';
      el.hidden = false;
      el.className = 'lm-win ' + u;
      el.innerHTML = '<div class="lm-win-bar"><b style="width:' +
        (Math.min(1, left / win) * 100).toFixed(1) + '%"></b></div>' +
        '<div class="lm-win-row">' + says + '</div>';
    }
    var WIN_DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    /* The Pro moment. A closed lesson in the rail would otherwise navigate to
       /lesson-locked.html, which throws away the lesson the reader is in the
       middle of. The click is intercepted and answered in place. */
    function winProScreen(r, all) {
      var n = (winShelf.closed || []).length;
      var here = (winShelf.open || []).filter(function (x) { return x.slug === curSlug; })[0];
      var courseParts = (here && here.parts) || 0;
      var courseName = (here && here.course_title) || '';
      // only when it is true: three closed against an eleven part course is not
      // "more than the whole of" anything, and this is the one screen that
      // cannot afford a false sentence
      var bigger = (courseParts && n > courseParts && courseName)
        ? ' ' + winWord(n) + ' lessons is more than the whole of ' + esc(courseName) + '.' : '';
      var shut = r ? new Date(r.closes_at * 1000) : null;
      var when = shut ? winSpoken(shut) : '';
      /* Clicking one closed lesson states a fact and stops. No price, no tally
         of the others, no comparison to a course they are part way through. A
         reader who wants the way out has one link in the rail footer, and that
         is where the case gets made. */
      if (!all) {
        return '<div class="lm-pro-card is-plain">' +
          '<div class="lm-pro-top">' +
            '<h3>This one has closed</h3>' +
            '<div class="lm-pro-what"><b>' + esc(r.subject) + '</b>' +
              (winPlace(r) ? '<span>' + esc(winPlace(r)) + '</span>' : '') + '</div>' +
            '<p>It closed on ' + esc(when) + '. Daily lessons stay open for three days.</p>' +
          '</div>' +
          '<div class="lm-pro-bot">' +
            '<button type="button" class="lm-pro-skip">Back to your lesson</button>' +
          '</div></div>';
      }
      /* The single Pro link in the rail lands here, and this is the only screen
         that argues for it. It says the number once, because someone who has
         just asked how to reopen things is owed the size of what they would get
         back. */
      return '<div class="lm-pro-card">' +
        '<div class="lm-pro-top">' +
          '<h3>Reopen every one of them</h3>' +
          '<p>Daily lessons stay open for three days and then they go. ' +
          winWord(n) + ' of yours have.' + bigger + '</p>' +
          '<p>Pro takes the clock off all ' + winWord(n) + ', and off everything still to come. ' +
          'It opens the full tracks as well, though the windows are probably the part you are running into.</p>' +
        '</div>' +
        '<div class="lm-pro-bot">' +
          '<a class="lm-pro-cta" href="/pricing.html">Open every lesson with Pro</a>' +
          '<p class="lm-pro-fine">14 days to change your mind, no questions.</p>' +
          '<button type="button" class="lm-pro-skip">Back to your lesson</button>' +
        '</div></div>';
    }
    var WIN_WORDS = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
                     'Nine', 'Ten', 'Eleven', 'Twelve'];
    function winWord(n) { return WIN_WORDS[n] || String(n); }
    /* "the 21st" is how a date is said out loud; the full date once the month
       has turned over and the day alone would be ambiguous. */
    function winSpoken(d) {
      var now = new Date();
      if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) {
        return d.getDate() + ' ' + WIN_MON[d.getMonth()];
      }
      var day = d.getDate(), t = ['th', 'st', 'nd', 'rd'][(day % 100 - 20) % 10] ||
        ['th', 'st', 'nd', 'rd'][day % 100] || 'th';
      return 'the ' + day + t;
    }
    var winOverlay = null;
    function winClosePro() { if (winOverlay) { winOverlay.remove(); winOverlay = null; } }
    function winOpenPro(r, all) {
      winClosePro();
      var ov = document.createElement('div');
      ov.className = 'lm-pro';
      ov.innerHTML = winProScreen(r, all);
      app.appendChild(ov);
      winOverlay = ov;
      try { if (typeof gtag === 'function') gtag('event', 'daily_rail_pro_view', { slug: curSlug }); } catch (e) {}
      var skip = ov.querySelector('.lm-pro-skip');
      if (skip) skip.addEventListener('click', winClosePro);
      ov.addEventListener('click', function (e) { if (e.target === ov) winClosePro(); });
    }

    function winWire() {
      var rail = app.querySelector('.lm-rail'); if (!rail) return;
      rail.addEventListener('click', function (e) {
        var t = e.target.closest('[data-rail-collapse]');
        if (t) {
          e.preventDefault();
          var now = rail.classList.toggle('is-collapsed');
          winSetCollapsed(now);
          t.setAttribute('aria-expanded', String(!now));
          t.setAttribute('title', (now ? 'Show' : 'Collapse') + ' your daily lessons');
          t.setAttribute('aria-label', (now ? 'Show' : 'Collapse') + ' your daily lessons');
          return;
        }
        var all = e.target.closest('[data-win-all]');
        if (all) { e.preventDefault(); winOpenPro(null, true); return; }
        var row = e.target.closest('[data-shut]');
        if (row) {
          if (winIsPro()) return;                      // Pro follows the link
          e.preventDefault();
          var slug = row.getAttribute('data-shut');
          var r = (winShelf.closed || []).filter(function (x) { return x.slug === slug; })[0];
          if (r) winOpenPro(r, false);
        }
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') winClosePro(); });
    }

    /* The token arrives when auth-hydrate's /api/me call lands, which is
       usually after this runs. Asking once at DOM ready and giving up was the
       reason the rail stayed empty on a real session: the answer was simply
       not there yet. Ask again when auth-hydrate says so, with two timed
       fallbacks in case the event is missed, and stop at the first success.

       A reader with no session never gets a token at all, so the rail stays
       empty and CSS hides it. That path is unchanged. */
    var winAsked = false;
    /* Hold the space before the answer arrives, so the lesson never moves under
       the reader. Only for somebody who plausibly has a rail: no session and no
       link means there will never be one, and a remembered "none" means we have
       already asked and been told. */
    function winReserve() {
      var rail = app.querySelector('.lm-rail');
      if (!rail) return;
      if (!winHasSession() && !winLinkParams()) return;
      if (winHasRemembered() === '0') return;
      rail.classList.add('is-reserved');
      if (winCollapsed()) rail.classList.add('is-collapsed');
      var el = app.querySelector('.lm-win');
      if (el && !body.classList.contains('pro')) {
        el.hidden = false;
        el.className = 'lm-win is-reserved';
        // the real structure, invisible, so the height it holds is the exact
        // height the real line will need
        el.innerHTML = '<div class="lm-win-bar"><b style="width:0"></b></div>' +
          '<div class="lm-win-row">&nbsp;</div>';
      }
    }

    function buildWindowRail() {
      winLink = winLinkParams();
      function attempt(allowLink, lastChance) {
        if (winAsked) return;
        var tok = null;
        try { tok = API && API.token && API.token(); } catch (e) {}
        var url = null, opts = {};
        if (tok) {
          url = '/api/me/shelf';
          opts = { headers: { Authorization: 'Bearer ' + tok } };
        } else if (allowLink && winLink && !(winHasSession() && !lastChance)) {
          // no session, but the email named them: same pair the middleware
          // already accepted to serve this page
          url = '/api/me/shelf?' + winLink;
          winUsedLink = true;
        }
        if (!url) return;
        winAsked = true;
        fetch(url, opts)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (!d) { winAsked = false; return; }   // let a later attempt retry
            winShelf = d;
            winWire();
            winRender();
          }).catch(function () { winAsked = false; });
      }
      /* Give the session a chance first: a signed-in reader should be read as
         themselves even if an old link is still in the address bar. Only once
         auth has had its say do we fall back to the link. */
      attempt(false);
      document.addEventListener('auth-hydrated', function () { attempt(true); });
      setTimeout(function () { attempt(false); }, 1200);
      setTimeout(function () { attempt(true); }, 2500);
      // last chance: a session token that is present but expired would otherwise
      // block the link for ever, and that reader is signed out in every way that
      // matters here
      setTimeout(function () { attempt(true, true); }, 6000);
      /* If nothing ever answers, give the space back. A stale session token
         with no live bearer, or an endpoint that simply fails, would otherwise
         leave a reserved column and a blank window line sitting there for the
         rest of the visit. Late enough that it never races a slow answer. */
      setTimeout(function () {
        if (winShelf) return;
        var rail = app.querySelector('.lm-rail');
        if (rail) { rail.classList.remove('is-reserved'); }
        var w = app.querySelector('.lm-win');
        if (w && w.classList.contains('is-reserved')) { w.hidden = true; w.innerHTML = ''; }
      }, 9000);
    }

    /* ---- breadcrumb (Roadmap > Track > Section > Lesson) + exit target ----
       From courses.json's roadmap field. The Track + Section crumbs and the exit
       button deep-link into the per-track roadmap page at the exact section
       (/roadmap/<page>.html#rm-s<n>); roadmap-role.js opens + scrolls to it.
       Falls back to the course landing when there is no roadmap data. */
    var BACK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
    /* A track missing from this map sends the lesson's Back button to
       /roadmap/ instead of its own page: degraded rather than broken, and
       silent, so every new track has to be added here. */
    var ROADMAP_PAGES = { foundations: 'new-to-r', analyst: 'data-analyst', ds: 'data-scientist', ts: 'forecaster', researcher: 'researcher', developer: 'r-developer', 'product-ds': 'product-data-scientist' };
    function roadmapTrackUrl(rm) { var p = rm && ROADMAP_PAGES[rm.track]; return p ? '/roadmap/' + p + '.html' : '/roadmap/'; }
    function roadmapSectionUrl(rm) { var b = roadmapTrackUrl(rm); return (rm && rm.section && b !== '/roadmap/') ? b + '#rm-s' + rm.section : b; }
    function exitTarget() {
      return (railCourse && railCourse.roadmap && railCourse.roadmap.track) ? roadmapSectionUrl(railCourse.roadmap) : landing;
    }
    function exitLabel() {
      return (railCourse && railCourse.roadmap && railCourse.roadmap.sectionLabel) || (railCourse && railCourse.title) || 'lessons';
    }
    function renderCrumbs() {
      var exitA = app.querySelector('.lm-exit');
      if (exitA) { exitA.setAttribute('href', exitTarget()); exitA.setAttribute('aria-label', 'Back to ' + exitLabel()); exitA.innerHTML = BACK_SVG; }
      var titleEl = app.querySelector('.lm-title');
      if (titleEl && railCourse && railCourse.roadmap) {
        var rm = railCourse.roadmap, tUrl = roadmapTrackUrl(rm), sUrl = roadmapSectionUrl(rm), sep = ' <span class="lm-sep">&rsaquo;</span> ';
        titleEl.classList.add('lm-crumbs');
        titleEl.innerHTML = '<a href="/roadmap/">Roadmap</a>' + sep +
          '<a href="' + tUrl + '">' + esc(rm.trackLabel || rm.track) + '</a>' + sep +
          '<a href="' + sUrl + '">' + esc(rm.sectionLabel || '') + '</a>' + sep +
          '<span class="lm-crumb-cur">' + esc(lessonTitle) + '</span>' +
          (showCounter ? ' <span class="lm-crumb-les">&middot; Lesson ' + esc(ds.courseLesson) + ' of ' + esc(ds.courseTotal) + '</span>' : '');
      }
    }

    /* ---- windowed mini-course ceremony (Phase B) ----
       On the final step of a windowed lesson: if this is the course's last
       part and every gated check across all parts is passed, the server
       mints the badge and we run the ceremony - the dismissable Why-Pro
       screen first (owner-decided order; Pro users skip it), then the badge
       with LinkedIn + verify links. Non-final parts get the slim next-part
       nudge instead. Fail-quiet: any error leaves the normal completion
       card untouched. */
    var ceremonyRan = false;
    function nurtureCeremony(step) {
      if (!windowed || ceremonyRan) return;
      ceremonyRan = true;
      fetch('/api/nurture/catalog').then(function (r) { return r.json(); }).then(function (cat) {
        var course = null, part = null;
        (cat.courses || []).forEach(function (c) {
          c.parts.forEach(function (pp) { if (pp.slug === curSlug) { course = c; part = pp; } });
        });
        if (!course) return;
        var isLast = part.part === course.parts.length;
        if (!isLast) {
          var nxt = course.parts[part.part]; // 0-indexed access = next part
          var nudge = document.createElement('div');
          nudge.className = 'lm-nudge-next';
          nudge.innerHTML = 'Part ' + (part.part + 1) + ' of ' + course.parts.length +
            (nxt ? ', <b>' + esc(nxt.subject) + '</b>,' : '') +
            ' unlocks with an upcoming email. <a href="/pricing.html">Pro opens every part now &rarr;</a>';
          step.appendChild(nudge);
          return;
        }
        var tok = null;
        try { if (API && API.token) tok = API.token(); } catch (e) {}
        if (!tok) return;
        fetch('/api/nurture/course-status?course=' + encodeURIComponent(course.id), {
          headers: { Authorization: 'Bearer ' + tok }
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
          if (!st) return;
          if (!st.complete) {
            var note = document.createElement('div');
            note.className = 'lm-nudge-next';
            note.innerHTML = 'Pass every check in all ' + st.parts_total + ' parts to earn the <b>' +
              esc(course.title) + '</b> badge. ' + st.parts_done + ' of ' + st.parts_total + ' parts done.';
            step.appendChild(note);
            return;
          }
          if (body.classList.contains('pro')) { showBadgeScreen(course, st.badge); }
          else { showWhyPro(function () { showBadgeScreen(course, st.badge); }); }
        }).catch(function () {});
      }).catch(function () {});
    }

    function showWhyPro(onContinue) {
      var ov = document.createElement('div');
      ov.className = 'lm-whypro';
      ov.innerHTML = '<div class="lm-whypro-card">' +
        '<h3>Why invest in r-statistics.co Pro?</h3>' +
        '<p>You just finished a whole mini course, so here is the honest pitch, once.</p>' +
        '<p>Pro opens every mini-course lesson anytime, forever - no 3-day windows, no waiting ' +
        'for the schedule. Plus the full Data Analyst and Data Scientist tracks, unlimited ' +
        'graded practice, and the certificates.</p>' +
        '<p class="lm-whypro-fine">Whatever you choose, the daily emails stay free and everything ' +
        'you have finished stays yours.</p>' +
        '<a class="lm-whypro-cta" href="/pricing.html">See Pro plans</a>' +
        '<button type="button" class="lm-whypro-skip">Continue to your badge &rarr;</button>' +
        '</div>';
      document.body.appendChild(ov);
      try { if (typeof gtag === 'function') gtag('event', 'whypro_view', { course: curSlug }); } catch (e) {}
      ov.querySelector('.lm-whypro-skip').addEventListener('click', function () {
        ov.remove(); onContinue();
      });
    }

    function showBadgeScreen(course, badge) {
      if (!badge) return;
      var ov = document.createElement('div');
      ov.className = 'lm-whypro';
      var when = new Date(badge.earned_at * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      ov.innerHTML = '<div class="lm-whypro-card lm-badge-card">' +
        '<div class="lm-badge-medal">&#127942;</div>' +
        '<h3>' + esc(course.title) + '</h3>' +
        '<p>Every part finished, every check passed. This badge is yours - earned ' + esc(when) + '.</p>' +
        '<a class="lm-whypro-cta" target="_blank" rel="noopener" href="' + esc(badge.linkedin_url) + '">Add to LinkedIn</a>' +
        '<a class="lm-badge-verify" target="_blank" rel="noopener" href="' + esc(badge.verify_url) + '">View your verified badge page</a>' +
        '<button type="button" class="lm-whypro-skip">Back to the lesson &rarr;</button>' +
        '</div>';
      document.body.appendChild(ov);
      try { if (typeof gtag === 'function') gtag('event', 'badge_earned_view', { badge: badge.id }); } catch (e) {}
      ov.querySelector('.lm-whypro-skip').addEventListener('click', function () { ov.remove(); });
    }

    function computeStars() {
      var t = state.elapsed_s || 0;
      var w = state.wrong || 0;
      var h = state.hints || 0;
      if (t <= targetSeconds && w <= 1 && h <= 1) return 3;
      if ((w + h) <= 3 || (w <= 1 && h <= 1)) return 2;
      return 1;
    }

    function launchCelebration() {
      if (celebrated) return;
      celebrated = true;
      try {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      } catch (e) {}
      var cv = document.createElement('canvas');
      cv.className = 'lm-confetti';
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
      document.body.appendChild(cv);
      var ctx = cv.getContext('2d');
      if (!ctx) { cv.remove(); return; }
      var colors = ['#1f7a55', '#f59e0b', '#2563eb', '#ec4899', '#10b981', '#8b5cf6', '#ef4444'];
      var parts = [];
      function burst(ox, oy, dir) {
        for (var k = 0; k < 55; k++) {
          var ang = (dir > 0 ? -Math.PI * 0.34 : -Math.PI * 0.66) + (Math.random() - 0.5) * 0.95;
          var spd = 7 + Math.random() * 11;
          parts.push({
            x: ox, y: oy,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3,
            w: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.25,
            col: colors[k % colors.length], life: 1
          });
        }
      }
      burst(cv.width * 0.12, cv.height * 0.90, 1);
      burst(cv.width * 0.88, cv.height * 0.90, -1);
      var start = Date.now();
      function frame() {
        var elapsed = Date.now() - start;
        ctx.clearRect(0, 0, cv.width, cv.height);
        var alive = false;
        for (var k = 0; k < parts.length; k++) {
          var p = parts[k];
          p.vy += 0.24;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          if (elapsed > 2100) p.life = Math.max(0, 1 - (elapsed - 2100) / 1000);
          if (p.life > 0 && p.y < cv.height + 40) {
            alive = true;
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.col;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
          }
        }
        if (alive && elapsed < 3200) requestAnimationFrame(frame);
        else cv.remove();
      }
      requestAnimationFrame(frame);
    }

    /* ---- completion-actions card (content-adjacent, not stranded at the bottom) ---- */
    function showCompleteActions() {
      var step = steps[total - 1];
      if (!step) return;
      step.classList.add('lm-complete-only');
      if (step.querySelector('.lm-complete-actions')) return;
      nurtureCeremony(step);
      var stars = computeStars();
      state.stars = Math.max(state.stars || 0, stars);
      save();
      launchCelebration();
      lmSound.complete(stars);
      var mom = recordDailyMomentum(curSlug);
      var flameSvg = '<svg class="lm-mom-flame" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.7 2.4c.3 3.2-1.9 5.2-3.4 7-1.2 1.4-2.1 2.8-2.1 4.8a5.8 5.8 0 0 0 11.6 0c0-3.2-2-6.2-4.2-8.2-.4 1.6-1.1 2.7-2.2 3.4.5-2.3.9-4.5.3-7z"/></svg>';
      var chkCircleSvg = '<svg class="lm-mom-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="8.5 12.5 11 15 15.5 9.5"/></svg>';
      var momentumHtml = '<div class="lm-momentum">' +
        '<span class="lm-mom-item">' + flameSvg + '<b>Day ' + mom.streakDays + '</b> streak</span>' +
        '<span class="lm-mom-sep" aria-hidden="true"></span>' +
        '<span class="lm-mom-item">' + chkCircleSvg + '<b>' + mom.todayCount + '</b> lesson' + (mom.todayCount === 1 ? '' : 's') + ' finished today</span>' +
        (mom.todayCount === 1 && nextHref ? '<span class="lm-mom-pull">One more lesson makes it a 2-lesson day.</span>' : '') +
      '</div>';

      var starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.95 6.08 6.72.92-4.88 4.68 1.18 6.66L12 17.34l-5.97 3.2 1.18-6.66-4.88-4.68 6.72-.92z"/></svg>';
      var starRow =
        '<svg class="lm-svg-defs" width="0" height="0" aria-hidden="true">' +
          '<defs><linearGradient id="lmStarGold" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fde047"/>' +
            '<stop offset="52%" stop-color="#f59e0b"/>' +
            '<stop offset="100%" stop-color="#d97706"/>' +
          '</linearGradient></defs>' +
        '</svg>' +
        [1, 2, 3].map(function (n) {
          var lit = n <= stars;
          var mid = n === 2 ? ' lm-star-mid' : '';
          var delay = 140 + (n - 1) * 160;
          return '<span class="lm-star' + mid + (lit ? ' lit' : '') + '" style="--d:' + delay + 'ms">' +
            starSvg +
            (lit ? '<span class="lm-star-ring" aria-hidden="true"></span>' : '') +
          '</span>';
        }).join('');
      var headline = stars === 3 ? 'Crisp Mastery'
        : (stars === 2 ? 'Solid Run' : 'Lesson Complete');
      var sub = stars === 3
        ? '3 of 3 stars · Finished within ' + targetMinutes + ' min with sharp accuracy.'
        : stars + ' of 3 stars · Finish within ' + targetMinutes + ' min with at most 1 miss and 1 hint for all 3 stars.';

      var prog = '';
      if (railCourse && railCourse.lessons && railCourse.lessons.length) {
        var st = courseState(), done = st.completed || {};
        var dn = railCourse.lessons.filter(function (l) { return done[l.slug]; }).length;
        var pct = Math.min(100, Math.round((dn / railCourse.lessons.length) * 100));
        prog = '<div class="lm-ca-prog">' +
          '<div class="lm-ca-prog-row">' +
            '<span>' + (ds.courseLesson && ds.courseTotal ? 'Lesson ' + esc(ds.courseLesson) + ' of ' + esc(ds.courseTotal) + ' complete' : 'Lesson complete') + '</span>' +
            '<b>' + dn + ' / ' + railCourse.lessons.length + ' done</b>' +
          '</div>' +
          '<div class="lm-ca-prog-bar"><span style="--p:' + pct + '%"></span></div>' +
        '</div>';
      }
      var primary = nextHref
        ? '<a class="lm-ca-next" href="' + esc(nextHref) + '">Next lesson &rarr;</a>'
        : '<a class="lm-ca-next" href="' + esc(exitTarget()) + '">Finish &check;</a>';

      var faces = [
        { v: 1, icon: '&#128543;', label: 'Confusing' },
        { v: 2, icon: '&#128533;', label: 'Tricky' },
        { v: 3, icon: '&#128528;', label: 'Okay' },
        { v: 4, icon: '&#128578;', label: 'Clear' },
        { v: 5, icon: '&#129321;', label: 'Loved it' }
      ];
      var savedFb = state.feedback || null;
      var facesHtml = faces.map(function (f) {
        var on = savedFb && savedFb.rating === f.v ? ' on' : '';
        return '<button type="button" class="lm-fb-face' + on + '" data-rating="' + f.v + '" aria-label="' + f.label + '">' +
          '<span class="lm-fb-em">' + f.icon + '</span><span class="lm-fb-lbl">' + f.label + '</span></button>';
      }).join('');

      var finalXp = state.xp || 0;
      var card = document.createElement('div');
      card.className = 'lm-complete-actions';
      card.innerHTML =
        '<div class="lm-stars-card">' +
          '<div class="lm-stars-badge">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
            'Lesson complete' +
          '</div>' +
          '<div class="lm-stars-stage">' +
            '<div class="lm-stars-halo" aria-hidden="true"></div>' +
            '<div class="lm-stars-row" aria-label="' + stars + ' out of 3 stars">' + starRow + '</div>' +
          '</div>' +
          '<div class="lm-stars-head">' + esc(headline) + '</div>' +
          '<div class="lm-stars-sub">' + esc(sub) + '</div>' +
          '<div class="lm-stars-stats">' +
            '<span class="lm-stat lm-stat-xp" style="--sd:340ms"><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4.5 13.5h6.2L9.8 22l9.7-12h-6.4L13 2z"/></svg><span class="lm-stat-xp-n">' + (finalXp > 0 && !prefersReducedMotion() ? '0' : finalXp) + '</span></b>XP Earned</span>' +
            '<span class="lm-stat" style="--sd:410ms"><b>' + fmtTime(state.elapsed_s) + '</b>Time</span>' +
            '<span class="lm-stat" style="--sd:480ms"><b>' + (state.wrong || 0) + '</b>Misses</span>' +
            '<span class="lm-stat" style="--sd:550ms"><b>' + (state.hints || 0) + '</b>Hints</span>' +
          '</div>' +
        '</div>' +
        prog +
        momentumHtml +
        '<div class="lm-ca-btns">' + primary +
          '<div class="lm-ca-subbtns">' +
            '<button type="button" class="lm-ca-replay">' + (stars === 3 ? 'Replay lesson' : 'Replay for 3 stars') + '</button>' +
            '<button type="button" class="lm-ca-review">Review steps</button>' +
            '<a class="lm-ca-back" href="' + esc(exitTarget()) + '">&larr; ' + esc(exitLabel()) + '</a>' +
          '</div>' +
        '</div>' +
        '<div class="lm-fb-card">' +
          '<div class="lm-fb-title">How clear was this lesson?</div>' +
          '<div class="lm-fb-row">' + facesHtml + '</div>' +
          '<div class="lm-fb-note-wrap"' + (savedFb ? '' : ' hidden') + '>' +
            '<input type="text" class="lm-fb-note" maxlength="160" placeholder="Optional 1-line note (what clicked or felt unclear?)" value="' + esc((savedFb && savedFb.note) || '') + '">' +
            '<button type="button" class="lm-fb-send">' + (savedFb && savedFb.sent ? 'Saved' : 'Send feedback') + '</button>' +
          '</div>' +
          '<div class="lm-fb-thanks"' + (savedFb && savedFb.sent ? '' : ' hidden') + '>Thank you! Your feedback helps sharpen every lesson.</div>' +
        '</div>';
      step.appendChild(card);

      // Smooth count-up for total session XP earned
      var xpNumEl = card.querySelector('.lm-stat-xp-n');
      if (xpNumEl && finalXp > 0 && !prefersReducedMotion()) {
        setTimeout(function () {
          var t0 = performance.now ? performance.now() : Date.now();
          var dur = 680;
          function tick(now) {
            var elapsed = (now || Date.now()) - t0;
            var p = Math.min(1, Math.max(0, elapsed / dur));
            var eased = 1 - Math.pow(1 - p, 3);
            xpNumEl.textContent = String(Math.round(finalXp * eased));
            if (p < 1) requestAnimationFrame(tick);
            else xpNumEl.textContent = String(finalXp);
          }
          requestAnimationFrame(tick);
        }, 360);
      }

      var rv = card.querySelector('.lm-ca-review');
      if (rv) rv.addEventListener('click', function () { i = 0; render(); });
      var rp = card.querySelector('.lm-ca-replay');
      if (rp) rp.addEventListener('click', function () {
        try { localStorage.removeItem(RESUME_KEY); } catch (e) {}
        location.reload();
      });

      var pickedRating = savedFb ? savedFb.rating : 0;
      var faceBtns = Array.prototype.slice.call(card.querySelectorAll('.lm-fb-face'));
      var noteWrap = card.querySelector('.lm-fb-note-wrap');
      var noteInp = card.querySelector('.lm-fb-note');
      var sendBtn = card.querySelector('.lm-fb-send');
      var thanks = card.querySelector('.lm-fb-thanks');
      faceBtns.forEach(function (fbBtn) {
        fbBtn.addEventListener('click', function () {
          pickedRating = parseInt(fbBtn.getAttribute('data-rating'), 10);
          faceBtns.forEach(function (b) { b.classList.toggle('on', b === fbBtn); });
          if (noteWrap) noteWrap.hidden = false;
          state.feedback = { rating: pickedRating, note: (noteInp && noteInp.value) || '', sent: false };
          save();
          if (sendBtn) sendBtn.textContent = 'Send feedback';
        });
      });
      if (sendBtn) sendBtn.addEventListener('click', function () {
        if (!pickedRating) return;
        var note = (noteInp && noteInp.value || '').trim();
        state.feedback = { rating: pickedRating, note: note, sent: true };
        save();
        try { rsSignal('lesson_feedback', curSlug + ':' + pickedRating + (note ? ':' + note.slice(0, 80) : '')); } catch (e) {}
        try { if (typeof gtag === 'function') gtag('event', 'lesson_feedback', { lesson: curSlug, rating: pickedRating, stars: stars }); } catch (e) {}
        sendBtn.textContent = 'Saved';
        if (thanks) thanks.hidden = false;
      });

      completionOffer(card);
      certClaimPrompt(card);
    }

    /* Track certificates (one per roadmap track, 2026-10). When finishing a
       lesson completes the learner's track (80% of its graded checks) and
       their plan covers it, the certificate is offered right here. The server
       decides through `claimable`; this only asks once the last check landed. */
    function certClaimPrompt(card) {
      var rm = curRoadmap();
      var api = window.RSCExerciseAPI, tk = api && api.token && api.token();
      if (!rm || !rm.track || !tk || card.querySelector('.lm-ca-cert')) return;
      var hdr = { 'Authorization': 'Bearer ' + tk, 'Accept': 'application/json' };
      setTimeout(function () {
        fetch('/api/me/tracks', { headers: hdr })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (b) {
            var t = b && b.tracks && b.tracks.filter(function (x) { return x.roadmap_track === rm.track; })[0];
            if (!t || !t.claimable || card.querySelector('.lm-ca-cert')) return;
            var box = document.createElement('div');
            box.className = 'lm-ca-cert';
            box.style.cssText = 'margin-top:16px;padding:16px 18px;border:1.5px solid #C9A85E;border-radius:12px;background:#FBF8EF;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px';
            box.innerHTML = '<span style="flex:1 1 220px;line-height:1.45"><b>You have completed the track.</b> ' +
              'Your <b>' + esc(t.name) + '</b> certificate is ready.</span>' +
              '<button type="button" style="flex:none;background:#0F3F2A;color:#fff;border:0;border-radius:999px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer">Claim your certificate</button>';
            card.appendChild(box);
            var btn = box.querySelector('button');
            btn.addEventListener('click', function () {
              btn.disabled = true; btn.textContent = 'Issuing...';
              fetch('/api/cert/mint', { method: 'POST', headers: { 'Authorization': hdr.Authorization, 'Content-Type': 'application/json' },
                body: JSON.stringify({ track_id: t.id }) })
                .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
                .then(function (x) {
                  if (x.ok && x.j && x.j.verify_url) {
                    box.innerHTML = '<span style="flex:1 1 220px"><b>Your certificate is issued.</b></span>' +
                      '<a href="' + esc(x.j.verify_url) + '" style="flex:none;background:#0F3F2A;color:#fff;border-radius:999px;padding:10px 18px;font-weight:700;text-decoration:none">View your certificate &rarr;</a>';
                  } else {
                    btn.disabled = false; btn.textContent = 'Claim your certificate';
                    var m = (x.j && x.j.error && x.j.error.message) || 'Could not issue it yet. Please try again.';
                    var n = box.querySelector('.lm-ca-cert-msg') || box.appendChild(document.createElement('span'));
                    n.className = 'lm-ca-cert-msg'; n.style.cssText = 'flex:1 1 100%;font-size:14px;color:#8a2c2c'; n.textContent = m;
                  }
                })
                .catch(function () { btn.disabled = false; btn.textContent = 'Claim your certificate'; });
            });
          })
          .catch(function () {});
      }, 1500);
    }

    /* The one moment in the product where the reader has just succeeded at
       something, and until now the only moment nothing was asked of them. The
       line names what they actually just did; it does not sell. Never shown to
       anyone who already pays, and never a modal. */
    function completionOffer(card) {
      if (body.classList.contains('pro')) return;
      if (windowed && winShelf && winShelf.pro) return;
      if (card.querySelector('.lm-ca-pro')) return;

      var line = '', cta = 'See what Pro opens';
      if (windowed) {
        line = 'Daily lessons stay open for three days. Pro keeps every one of them open.';
        cta = 'Reopen with Pro';
      } else if (railCourse && railCourse.lessons) {
        var st2 = courseState(), dn2 = railCourse.lessons.filter(function (l) {
          return (st2.completed || {})[l.slug]; }).length;
        var left = railCourse.lessons.length - dn2;
        if (left > 0) {
          line = dn2 + ' of ' + railCourse.lessons.length + ' done in ' +
            (railCourse.title || 'this course') + '. ' +
            (left === 1 ? 'The last one is' : 'The remaining ' + left + ' are') + ' open with Pro.';
        } else {
          line = 'That is all of ' + (railCourse.title || 'this course') +
            '. The rest of the track is open with Pro.';
        }
      } else {
        line = 'The rest of this track is open with Pro.';
      }

      var el = document.createElement('div');
      el.className = 'lm-ca-pro';
      el.innerHTML = '<span>' + esc(line) + '</span>' +
        '<a href="/pricing.html" data-lm-ca-pro>' + esc(cta) + ' &rarr;</a>';
      card.appendChild(el);
      try { rsSignal('offer_view', 'lesson-complete:shown'); } catch (e) {}
      var a = el.querySelector('[data-lm-ca-pro]');
      if (a) a.addEventListener('click', function () {
        try { rsSignal('offer_view', 'lesson-complete:click'); } catch (e) {}
      });
    }

    function toggleFs() {
      try {
        if (!document.fullscreenElement) { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }
        else if (document.exitFullscreen) document.exitFullscreen();
      } catch (e) {}
    }
    var railToggle = app.querySelector('.lm-rail-toggle');
    if (railToggle) railToggle.addEventListener('click', function () { app.classList.toggle('rail-open'); });
    var fsBtn = app.querySelector('.lm-fs');
    if (fsBtn) fsBtn.addEventListener('click', toggleFs);
    if (windowed) winReserve();      // before anything is fetched, so nothing moves
    buildRail();
    // auth-hydrate stamps body.pro after its /api/me call returns, which can
    // land after the rail has drawn. Repaint once so a Pro member never sees a
    // countdown they have paid to be rid of. Windowed lessons only.
    if (windowed) {
      document.addEventListener('auth-hydrated', function () { if (winShelf) winRender(); });
      setTimeout(function () { if (winShelf) winRender(); }, 1200);
    }

    // Live timer: ticks once per second while lesson is active and tab is visible.
    setInterval(function () {
      if (document.hidden || locked || accountLocked || i >= total - 1) return;
      state.elapsed_s = (state.elapsed_s || 0) + 1;
      if (timerEl) timerEl.textContent = fmtTime(state.elapsed_s);
      timerTicks += 1;
      if (timerTicks % 5 === 0) save();
    }, 1000);

    // If resuming into a locked region, clamp to the preview.
    if (locked && i >= PREVIEW_STEPS) i = PREVIEW_STEPS - 1;
    render();
    document.documentElement.classList.remove('lm-boot');   // overlay built + first step shown: reveal without flashing the raw document
    if (API && API.token && API.token()) hydrateSolved();
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
})();
