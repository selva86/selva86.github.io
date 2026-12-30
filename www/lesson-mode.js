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
    var state = {
      furthest: 0, passed: {}, solvedBlocks: {}, missedBlocks: {},
      elapsed_s: 0, wrong: 0, hints: 0, stars: 0, xp: 0,
      baseXp: 0, precXp: 0, questXp: 0, flawXp: 0,
      streak: 0, shield: false, shieldUsed: false, redeemed: false,
      feedback: null
    };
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
        if (typeof saved.baseXp === 'number' && saved.baseXp >= 0) state.baseXp = saved.baseXp;
        if (typeof saved.precXp === 'number' && saved.precXp >= 0) state.precXp = saved.precXp;
        if (typeof saved.questXp === 'number' && saved.questXp >= 0) state.questXp = saved.questXp;
        if (typeof saved.flawXp === 'number' && saved.flawXp >= 0) state.flawXp = saved.flawXp;
        if (typeof saved.streak === 'number' && saved.streak >= 0) state.streak = saved.streak;
        if (typeof saved.shield === 'boolean') state.shield = saved.shield;
        if (typeof saved.shieldUsed === 'boolean') state.shieldUsed = saved.shieldUsed;
        if (typeof saved.redeemed === 'boolean') state.redeemed = saved.redeemed;
        if (saved.feedback && typeof saved.feedback === 'object') state.feedback = saved.feedback;
        if (saved.code && typeof saved.code === 'object') state.code = saved.code;   // passing try-it answers
      }
    } catch (e) {}
    if (state.xp > 0 && (state.baseXp + state.precXp + state.questXp + state.flawXp) === 0) {
      state.baseXp = state.xp;
    }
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
            '<span class="lm-xp-cluster">' +
              '<span class="lm-xp-chip' + (state.xp > 0 ? ' has-xp' : '') + '" aria-label="Session XP" aria-live="polite">' +
                '<b class="lm-xp-val">' + (state.xp || 0) + '</b><span class="lm-xp-unit"> XP</span></span>' +
              '<span class="lm-combo-badge" hidden>x1.5</span>' +
              '<span class="lm-shield-badge" hidden title="Combo Shield: absorbs 1 miss without resetting your combo">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z"/></svg>Shield</span>' +
            '</span>' +
            '<span class="lm-meta-sep" aria-hidden="true"></span>' +
            '<button class="lm-ring-btn" type="button" aria-label="Daily goal progress" title="Daily Goal Ring">' +
              '<svg class="lm-ring-svg" viewBox="0 0 24 24" aria-hidden="true">' +
                '<circle class="lm-ring-bg" cx="12" cy="12" r="9.5"/>' +
                '<circle class="lm-ring-fg" cx="12" cy="12" r="9.5" stroke-dasharray="59.69" stroke-dashoffset="59.69"/>' +
              '</svg>' +
              '<span class="lm-ring-txt"><b class="lm-ring-pct">0%</b></span>' +
            '</button>' +
            '<span class="lm-meta-sep" aria-hidden="true"></span>' +
            '<span class="lm-timer" aria-label="Lesson time">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>' +
              '<span class="lm-timer-val">' + fmtTime(state.elapsed_s) + '</span></span>' +
            '<span class="lm-meta-sep" aria-hidden="true"></span>' +
            '<span class="lm-stepn"><span class="lm-stepw">Step </span><b class="lm-cur">1</b> / ' + total + '</span>' +
          '</div>' +
          '<button class="lm-quest-btn" type="button" aria-label="Today\'s mini-quests" title="Today\'s 3 Mini-Quests">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>' +
            '<span class="lm-q-count">0/3</span>' +
            '<span class="lm-q-dot" aria-hidden="true"></span>' +
          '</button>' +
          '<button class="lm-sound" type="button" aria-label="Mute lesson sound effects" title="Toggle sound effects (M)">' +
            '<svg class="lm-snd-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>' +
            '<svg class="lm-snd-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg></button>' +
          '<button class="lm-fs" type="button" aria-label="Toggle fullscreen">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>' +
          '<a class="lm-cert" href="/pricing.html">Get certified</a>' +
        '</div>' +
        '<div class="lm-popover lm-ring-pop" aria-label="Daily momentum">' +
          '<div class="lm-pop-h"><b>Daily Momentum</b><span class="lm-rp-status">0 / 100 XP</span></div>' +
          '<div class="lm-ring-stats">' +
            '<div class="lm-rs-cell"><b class="lm-rp-xp">0 XP</b><span>Earned today</span></div>' +
            '<div class="lm-rs-cell"><b class="lm-rp-streak">Day 1</b><span>Active streak</span></div>' +
          '</div>' +
          '<div class="lm-rs-foot"><span>Streak Freeze</span><b>1 ready</b></div>' +
        '</div>' +
        '<div class="lm-popover lm-quest-pop" aria-label="Today\'s mini-quests">' +
          '<div class="lm-pop-h"><b>Today\'s 3 Mini-Quests</b><span class="lm-qp-prog">0 of 3 done</span></div>' +
          '<div class="lm-quest-item" data-q="combo">' +
            '<span class="lm-quest-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>' +
            '<span class="lm-quest-lbl">Hit a 3-check streak (unlocks Shield)</span>' +
            '<span class="lm-quest-xp">+15</span>' +
          '</div>' +
          '<div class="lm-quest-item" data-q="precision">' +
            '<span class="lm-quest-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>' +
            '<span class="lm-quest-lbl">Land an Exact Bullseye or Clean Code stamp</span>' +
            '<span class="lm-quest-xp">+15</span>' +
          '</div>' +
          '<div class="lm-quest-item" data-q="finish">' +
            '<span class="lm-quest-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>' +
            '<span class="lm-quest-lbl">Finish 1 full interactive lesson</span>' +
            '<span class="lm-quest-xp">+20</span>' +
          '</div>' +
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
          '<div class="lm-daily-strip" hidden></div>' +
          '<div class="lm-stage"></div>' +
          /* Per-slide clarity feedback. The toast is absolutely positioned
             against .lm-main (the nearest positioned ancestor) so it floats
             above the stepper without being inside it, which keeps it clear
             of the stepper's flex row. */
          '<div class="lm-clarity-wrap"><div class="lm-clarity-toast" hidden></div></div>' +
          '<div class="lm-stepper">' +
            '<button class="lm-back" disabled>&larr; <span class="lm-back-word">Back</span></button>' +
            '<span class="lm-mid"></span>' +
            '<span class="lm-split-advance">' +
              '<button class="lm-nc" type="button" hidden>' +
                '<span class="lm-nc-label">Not clear</span>' +
                '<span class="lm-nc-arr" aria-hidden="true">&rarr;</span>' +
              '</button>' +
              '<button class="lm-cont">Continue &rarr;</button>' +
            '</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stage = app.querySelector('.lm-stage');
    steps.forEach(function (s) { stage.appendChild(s); });   // move steps into the player
    body.appendChild(app);
    body.classList.add('lesson-js-ready');
    // The site navbar stays visible above the player: measure it synchronously
    // and track height changes via ResizeObserver (zero 600ms layout jump).
    var navEl = document.querySelector('body > .container > .sitenav');
    function setNavH() {
      var h = navEl ? navEl.offsetHeight : 0;
      document.documentElement.style.setProperty('--lm-nav-h', h + 'px');
    }
    setNavH();
    window.addEventListener('resize', setNavH);
    if (navEl && typeof ResizeObserver === 'function') {
      try { new ResizeObserver(setNavH).observe(navEl); } catch (e) {}
    }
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
      navDir = k > i ? 'fwd' : 'back';
      prevStepForSweep = k > i ? i : -1;
      i = k;
      render();
    });
    // Unified keyboard shortcuts: 1-4 quiz options, Enter/ArrowRight continue,
    // ArrowLeft back, Ctrl/Cmd+Enter run try-it, M toggle sound, Escape close popovers.
    document.addEventListener('keydown', function (e) {
      var a = document.activeElement;
      if (a && a.classList && a.classList.contains('lesson-tryit-input')) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          var ti = a.closest('.lesson-tryit');
          var chk = ti && ti.querySelector('.lesson-tryit-check');
          if (chk) { e.preventDefault(); chk.click(); }
        }
        return;
      }
      if (e.key === 'Escape') { closeTopPopovers(); return; }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return;
      if (a && a.closest && a.closest('.webr-container, .webr-editor, .webr-editor-input, [contenteditable="true"]')) return;
      if (e.key === 'm' || e.key === 'M') {
        if (soundBtn) { e.preventDefault(); soundBtn.click(); }
        return;
      }
      if (/^[1-4]$/.test(e.key) && !locked && !accountLocked) {
        var curStep = steps[i];
        var qBox = curStep && curStep.querySelector('.lesson-quiz:not(.answered), .lesson-predict:not(.answered)');
        if (qBox) {
          var qOpts = qBox.querySelectorAll('.lesson-opt');
          var pick = qOpts[parseInt(e.key, 10) - 1];
          if (pick) { e.preventDefault(); pick.click(); return; }
        }
      }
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
    var navDir = 'none';
    var prevStepForSweep = -1;
    var completeStepIdx = -1;
    for (var ci = steps.length - 1; ci >= 0; ci--) {
      if (steps[ci].getAttribute('data-step-type') === 'complete') { completeStepIdx = ci; break; }
    }
    if (completeStepIdx < 0) completeStepIdx = total - 1;
    var FRESH_KEY = 'rsc-lm-fresh:' + curSlug;
    var isFreshReplay = false;
    try {
      if (sessionStorage.getItem(FRESH_KEY) === '1') {
        isFreshReplay = true;
        sessionStorage.removeItem(FRESH_KEY);
      }
    } catch (e) {}
    function startFreshReplay() {
      try {
        sessionStorage.setItem(FRESH_KEY, '1');
        localStorage.removeItem(RESUME_KEY);
      } catch (e) {}
      location.reload();
    }
    var hintsAtStepStart = state.hints || 0;
    var xpChipEl = app.querySelector('.lm-xp-chip');
    var xpValEl = app.querySelector('.lm-xp-val');
    var comboBadgeEl = app.querySelector('.lm-combo-badge');
    var shieldBadgeEl = app.querySelector('.lm-shield-badge');
    var ringBtnEl = app.querySelector('.lm-ring-btn');
    var ringFgEl = app.querySelector('.lm-ring-fg');
    var ringPctEl = app.querySelector('.lm-ring-pct');
    var ringPopEl = app.querySelector('.lm-ring-pop');
    var questBtnEl = app.querySelector('.lm-quest-btn');
    var questPopEl = app.querySelector('.lm-quest-pop');
    var qCountEl = app.querySelector('.lm-q-count');
    var qDotEl = app.querySelector('.lm-q-dot');
    var lastClientXpAt = 0;
    var timerEl = app.querySelector('.lm-timer-val') || app.querySelector('.lm-timer');
    var curEl = app.querySelector('.lm-cur');
    var midEl = app.querySelector('.lm-mid');
    var backBtn = app.querySelector('.lm-back');
    var contBtn = app.querySelector('.lm-cont');
    var soundBtn = app.querySelector('.lm-sound');
    var celebrated = false;
    var timerTicks = 0;
    var toastStack = document.createElement('div');
    toastStack.className = 'lm-toast-stack';
    toastStack.setAttribute('aria-live', 'polite');
    (app.querySelector('.lm-main') || app).appendChild(toastStack);

    function closeTopPopovers() {
      if (ringPopEl) ringPopEl.classList.remove('open');
      if (questPopEl) questPopEl.classList.remove('open');
      if (ringBtnEl) ringBtnEl.classList.remove('active');
      if (questBtnEl) questBtnEl.classList.remove('active');
    }
    if (ringBtnEl && ringPopEl) {
      ringBtnEl.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var open = !ringPopEl.classList.contains('open');
        closeTopPopovers();
        if (open) { ringPopEl.classList.add('open'); ringBtnEl.classList.add('active'); }
      });
    }
    if (questBtnEl && questPopEl) {
      questBtnEl.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var open = !questPopEl.classList.contains('open');
        closeTopPopovers();
        if (open) {
          questPopEl.classList.add('open');
          questBtnEl.classList.add('active');
          if (qDotEl) qDotEl.classList.remove('on');
        }
      });
    }
    document.addEventListener('click', function (ev) {
      if (ringPopEl && ringPopEl.contains(ev.target)) return;
      if (questPopEl && questPopEl.contains(ev.target)) return;
      closeTopPopovers();
    });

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
        playTone(f, 0, 0.24, 0.11, 'sine');
        playTone(f * 1.25, 0.055, 0.28, 0.075, 'triangle');
      },
      retryOk: function () {
        playTone(392.0, 0, 0.16, 0.06, 'sine');
        playTone(493.88, 0.06, 0.2, 0.06, 'sine');
      },
      bullseye: function () {
        playTone(783.99, 0, 0.15, 0.085, 'triangle');
        playTone(1046.5, 0.055, 0.2, 0.08, 'sine');
        playTone(1318.5, 0.11, 0.28, 0.065, 'sine');
      },
      shield: function () {
        playTone(440.0, 0, 0.11, 0.065, 'triangle');
        playTone(659.25, 0.05, 0.16, 0.065, 'sine');
      },
      tick: function (idx) {
        playTone(460 + (idx || 0) * 85, 0, 0.09, 0.05, 'triangle');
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

    /* ---- single-slot bottom-right toast queue + milestones ---- */
    var milestoneShown = { half: false, almost: false };
    var toastQueue = [];
    var toastBusy = false;
    var TOAST_ICONS = {
      gold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
      cyan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      base: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
    };
    function drainToastQueue() {
      if (toastBusy || !toastQueue.length) return;
      toastBusy = true;
      var item = toastQueue.shift();
      toastStack.innerHTML = '';
      var el = document.createElement('div');
      el.className = 'lm-mile-toast' + (item.variant ? ' is-' + item.variant : '');
      el.setAttribute('role', 'status');
      var ic = TOAST_ICONS[item.variant] || TOAST_ICONS.base;
      el.innerHTML = '<span class="lm-mile-ic" aria-hidden="true">' + ic + '</span><span class="lm-mile-tx">' + esc(item.text) + '</span>';
      toastStack.appendChild(el);
      setTimeout(function () { el.classList.add('on'); }, 24);
      setTimeout(function () {
        el.classList.remove('on');
        setTimeout(function () {
          el.remove();
          toastBusy = false;
          drainToastQueue();
        }, 280);
      }, 3200);
    }
    function showMilestoneToast(text, variant) {
      if (!text) return;
      try {
        toastQueue.push({ text: text, variant: variant || '' });
        drainToastQueue();
      } catch (e) {}
    }
    function checkStepMilestone(idx, fromSolve) {
      if (locked || accountLocked || total < 6) return;
      var halfIdx = Math.floor(total / 2);
      if (!fromSolve && !milestoneShown.half && idx >= halfIdx && idx < total - 3) {
        milestoneShown.half = true;
        var stMsg = (state.streak || 0) >= 2
          ? 'Halfway through · ' + state.streak + ' clean checks in a row'
          : 'Halfway through · great momentum';
        setTimeout(function () { showMilestoneToast(stMsg); }, 260);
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

    /* ---- daily momentum, daily goal ring, mini-quests & practitioner rank ---- */
    var MOMENTUM_KEY = 'rsc-daily-momentum';
    var QUESTS_KEY = 'rsc-daily-quests';
    var TOTAL_XP_KEY = 'rsc-xp-total';
    var DAILY_GOAL_XP = 100;
    function localYmd(d) {
      var y = d.getFullYear();
      var m = d.getMonth() + 1;
      var day = d.getDate();
      return y + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
    }
    function loadMomentum() {
      var today = localYmd(new Date());
      var data = { lastDate: '', streakDays: 1, todayDate: today, todaySlugs: [], todayXp: 0, ringClosed: false };
      try {
        var raw = JSON.parse(localStorage.getItem(MOMENTUM_KEY));
        if (raw && typeof raw === 'object') data = Object.assign(data, raw);
      } catch (e) {}
      if (data.todayDate !== today) {
        data.todayDate = today;
        data.todaySlugs = [];
        data.todayXp = 0;
        data.ringClosed = false;
      }
      if (!Array.isArray(data.todaySlugs)) data.todaySlugs = [];
      if (!data.streakDays || data.streakDays < 1) data.streakDays = 1;
      return data;
    }
    function saveMomentum(data) {
      try { localStorage.setItem(MOMENTUM_KEY, JSON.stringify(data)); } catch (e) {}
    }
    function loadQuests() {
      var today = localYmd(new Date());
      var q = { date: today, combo: false, precision: false, finish: false };
      try {
        var raw = JSON.parse(localStorage.getItem(QUESTS_KEY));
        if (raw && raw.date === today) q = Object.assign(q, raw);
      } catch (e) {}
      return q;
    }
    function saveQuests(q) {
      try { localStorage.setItem(QUESTS_KEY, JSON.stringify(q)); } catch (e) {}
    }
    function getTotalXp() {
      try { return Math.max(state.xp || 0, parseInt(localStorage.getItem(TOTAL_XP_KEY) || '0', 10) || 0); } catch (e) { return state.xp || 0; }
    }
    function addXpCounters(delta) {
      if (!delta || delta <= 0) return;
      var mom = loadMomentum();
      var prevClosed = !!mom.ringClosed || (mom.todayXp >= DAILY_GOAL_XP);
      mom.todayXp = (mom.todayXp || 0) + delta;
      if (mom.todayXp >= DAILY_GOAL_XP && !prevClosed) {
        mom.ringClosed = true;
        showMilestoneToast('Daily Goal Ring closed · 100% today', 'gold');
      }
      saveMomentum(mom);
      try {
        var curTot = parseInt(localStorage.getItem(TOTAL_XP_KEY) || '0', 10) || 0;
        localStorage.setItem(TOTAL_XP_KEY, String(curTot + delta));
      } catch (e) {}
    }
    function rankForXp(xp) {
      var tiers = [
        { name: 'Apprentice', min: 0, next: 150, nextName: 'Analyst' },
        { name: 'Analyst', min: 150, next: 400, nextName: 'Modeler' },
        { name: 'Modeler', min: 400, next: 850, nextName: 'Statistician' },
        { name: 'Statistician', min: 850, next: 1500, nextName: 'Fellow' },
        { name: 'Fellow', min: 1500, next: 1500, nextName: 'Max Rank' }
      ];
      for (var k = tiers.length - 1; k >= 0; k--) {
        if (xp >= tiers[k].min) return tiers[k];
      }
      return tiers[0];
    }
    function comboMult() {
      var s = state.streak || 0;
      if (s >= 4) return 2.0;
      if (s >= 3) return 1.75;
      if (s >= 2) return 1.5;
      return 1.0;
    }
    function completeDailyQuest(key) {
      var q = loadQuests();
      if (q[key]) return 0;
      q[key] = true;
      saveQuests(q);
      var bonus = key === 'finish' ? 20 : 15;
      state.questXp = (state.questXp || 0) + bonus;
      state.xp = (state.xp || 0) + bonus;
      addXpCounters(bonus);
      save();
      if (qDotEl) qDotEl.classList.add('on');
      var labels = {
        combo: 'Quest complete: 3-check streak (+15 XP)',
        precision: 'Quest complete: Precision stamp (+15 XP)',
        finish: 'Quest complete: Finished a lesson (+20 XP)'
      };
      showMilestoneToast(labels[key] || ('Quest complete (+' + bonus + ' XP)'), 'gold');
      updateHud(true);
      return bonus;
    }
    function updateHud(bump) {
      updateXpChip(bump);
      var mult = comboMult();
      if (comboBadgeEl) {
        if ((state.streak || 0) >= 2) {
          comboBadgeEl.hidden = false;
          comboBadgeEl.textContent = 'x' + mult + ' · ' + state.streak + ' streak';
          comboBadgeEl.classList.toggle('hot', state.streak >= 3);
          if (bump && !prefersReducedMotion()) {
            comboBadgeEl.classList.remove('pop');
            void comboBadgeEl.offsetWidth;
            comboBadgeEl.classList.add('pop');
          }
        } else {
          comboBadgeEl.hidden = true;
        }
      }
      if (shieldBadgeEl) {
        shieldBadgeEl.hidden = !state.shield;
        if (state.shield) shieldBadgeEl.classList.remove('shatter');
      }
      var mom = loadMomentum();
      var pct = Math.min(100, Math.round(((mom.todayXp || 0) / DAILY_GOAL_XP) * 100));
      if (ringPctEl) ringPctEl.textContent = pct + '%';
      if (ringFgEl) ringFgEl.style.strokeDashoffset = String(59.69 * (1 - pct / 100));
      if (ringBtnEl) ringBtnEl.classList.toggle('closed', pct >= 100);
      if (ringPopEl) {
        var stEl = ringPopEl.querySelector('.lm-rp-status');
        var xpEl = ringPopEl.querySelector('.lm-rp-xp');
        var skEl = ringPopEl.querySelector('.lm-rp-streak');
        if (stEl) stEl.textContent = (mom.todayXp || 0) + ' / ' + DAILY_GOAL_XP + ' XP';
        if (xpEl) xpEl.textContent = (mom.todayXp || 0) + ' XP';
        if (skEl) skEl.textContent = 'Day ' + (mom.streakDays || 1);
      }
      var q = loadQuests();
      var doneN = (q.combo ? 1 : 0) + (q.precision ? 1 : 0) + (q.finish ? 1 : 0);
      if (qCountEl) qCountEl.textContent = doneN + '/3';
      if (questPopEl) {
        var qp = questPopEl.querySelector('.lm-qp-prog');
        if (qp) qp.textContent = doneN + ' of 3 done';
        questPopEl.querySelectorAll('.lm-quest-item').forEach(function (it) {
          it.classList.toggle('done', !!q[it.getAttribute('data-q')]);
        });
      }
    }
    function recordDailyMomentum(slug) {
      var now = new Date();
      var today = localYmd(now);
      var yest = localYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
      var data = loadMomentum();
      if (slug && data.todaySlugs.indexOf(slug) === -1) data.todaySlugs.push(slug);
      if (data.lastDate !== today) {
        data.streakDays = (data.lastDate === yest) ? ((data.streakDays || 0) + 1) : 1;
        data.lastDate = today;
      }
      if (!data.streakDays || data.streakDays < 1) data.streakDays = 1;
      saveMomentum(data);
      updateHud(false);
      return { streakDays: data.streakDays, todayCount: Math.max(1, data.todaySlugs.length), todayXp: data.todayXp || 0 };
    }
    function firePrecisionStamp(label) {
      if (!label) return;
      if (!prefersReducedMotion()) {
        app.classList.add('lm-hitstop');
        setTimeout(function () { app.classList.remove('lm-hitstop'); }, 180);
      }
      lmSound.bullseye();
      var st = document.createElement('div');
      st.className = 'lm-precision-stamp';
      st.setAttribute('role', 'status');
      st.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>' + esc(label) + '</span>';
      app.appendChild(st);
      setTimeout(function () { st.remove(); }, 1450);
      completeDailyQuest('precision');
    }

    /* ---- Pro gating ---- */
    // stripped = the server removed locked step content for this (non-Pro)
    // request; the shells remain so step counts stay honest. A stripped page
    // is always treated as locked client-side regardless of any local state.
    var stripped = body.getAttribute('data-stripped') === '1';
    /* ---- unified flagship daily-email funnel state ----
       Backend (_middleware.ts) stamps data-daily-state="open|always|expired" and
       data-daily-closes-at="<unix_sec>" on flagship Pro lessons opened via daily
       email. ?daily_preview=open|always|expired|complete|cert lets us preview
       every state live in the browser without mutating localStorage. */
    var dailyPreview = '';
    try {
      var _dp = (new URLSearchParams(location.search).get('daily_preview') || '').toLowerCase();
      if (_dp === 'open' || _dp === 'always' || _dp === 'expired' || _dp === 'complete' || _dp === 'cert') dailyPreview = _dp;
    } catch (e) {}
    var dailyState = dailyPreview
      ? (dailyPreview === 'complete' || dailyPreview === 'cert' ? 'open' : dailyPreview)
      : (body.getAttribute('data-daily-state') || '').toLowerCase();
    var dailyClosesAt = parseInt(body.getAttribute('data-daily-closes-at') || '0', 10) || 0;
    if (dailyPreview === 'open' || dailyPreview === 'complete' || dailyPreview === 'cert') {
      dailyClosesAt = Math.floor(Date.now() / 1000) + 38 * 3600;
    }
    var dailyCtx = {
      state: dailyState,           // '', 'open', 'always', 'expired'
      closesAt: dailyClosesAt,
      streakDays: dailyPreview ? (dailyPreview === 'always' ? 1 : 3) : 0,
      active: [],                  // [{ slug, title, closes_at, always_open }]
      activeMap: {},               // slug -> entry
      previewDone: null            // in-memory done map for ?daily_preview=complete|cert
    };
    var dailyStripEl = app.querySelector('.lm-daily-strip');
    if (dailyPreview) app.classList.add('lm-daily-preview-mode');
    var dailyUnlocked = (dailyCtx.state === 'open' || dailyCtx.state === 'always') && (!stripped || !!dailyPreview);
    var dailyExpiredPreview = dailyCtx.state === 'expired' && (!!dailyPreview || !body.classList.contains('pro'));

    // Windowed nurture lessons: the SERVER is the only gate (the middleware
    // 302s expired windows to the expiry page before this code ever runs),
    // so the client never account-walls or pro-walls them.
    // `windowed` is declared at the top of this closure, beside `access`.
    // Mini courses award badges, not certificates: the Get-certified button
    // is the wrong promise here, and the player has its own Pro moments.
    if (windowed) { var certBtn = app.querySelector('.lm-cert'); if (certBtn) certBtn.style.display = 'none'; }
    var locked = dailyUnlocked
      ? false
      : (dailyExpiredPreview
          ? true
          : ((!windowed && (access === 'pro') && !body.classList.contains('pro')) || stripped));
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
    function hasProHint() {
      try { return sessionStorage.getItem('rsc-pro-hint') === '1'; } catch (e) { return false; }
    }
    var gateHold = locked && (hasAuthToken() || hasProHint());
    if (gateHold) setTimeout(function () {
      if (gateHold) {
        gateHold = false;
        stage.classList.remove('lm-gate-checking');
        if (locked) render();
      }
    }, 5500);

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
    function getGlobalCompletedInfo() {
      var slugs = {};
      try {
        for (var k = 0; k < localStorage.length; k++) {
          var key = localStorage.key(k);
          if (!key || key.indexOf('rsc-course-v1:') !== 0) continue;
          var d = JSON.parse(localStorage.getItem(key) || '{}');
          if (d && d.completed) {
            Object.keys(d.completed).forEach(function (s) { if (d.completed[s]) slugs[s] = true; });
          }
        }
      } catch (e) {}
      var list = Object.keys(slugs);
      return { count: list.length, hasCurrent: !!(curSlug && slugs[curSlug]) };
    }
    var signedIn = hasAuthToken();
    /* Free-lesson #3 sign-in gate:
       Lessons 1 & 2 stay 100% open with zero wall so every cold visitor gets
       immediate interactive proof. Once an anonymous learner completes 2 free
       lessons anywhere on the site and opens a 3rd free lesson (or jumps past
       lesson 2 in a multi-free-lesson course like New to R), ask for a free
       account to save their XP/progress and unlock every remaining free lesson.
       Lessons already completed remain open. Signed-in users never see this. */
    var completedInfo = getGlobalCompletedInfo();
    var accountGated = !windowed && !dailyUnlocked && !dailyExpiredPreview && access !== 'pro' && !completedInfo.hasCurrent &&
      (completedInfo.count >= FREE_PREVIEW_LESSONS || lessonOrder > FREE_PREVIEW_LESSONS);
    var accountLocked = accountGated && !signedIn;

    /* ---- Data Analyst 30-day pass (plan s5) ---- */
    // Set from /api/me on hydration. An ACTIVE pass on a full (unstripped)
    // Pro page unlocks it: the edge already resolved the pass into scope and
    // served the full body, the client just stops second-guessing. Stripped
    // pages stay walled - the edge ruled them outside the pass. An EXPIRED
    // pass only changes the gate's copy, never its behavior.
    var passState = null;

    var meState = null;
    function reloadForFullPageOnce() {
      try {
        var rk = 'rsc-lm-reload:' + location.pathname;
        var prev = parseInt(sessionStorage.getItem(rk) || '0', 10) || 0;
        // Cooldown of 15s (instead of a permanent tab-lifetime flag) so a fresh
        // sign-in later in the same tab still reloads cleanly, while an unentitled
        // edge response can never enter a reload loop.
        if (!prev || (Date.now() - prev) > 15000) {
          sessionStorage.setItem(rk, String(Date.now()));
          location.reload();
          return true;
        }
      } catch (err) {}
      return false;
    }
    function onAuthHydrated(me) {
      meState = me || null;
      passState = (me && me.pass) || null;
      var entitled = !!(me && (me.pro || (me.pass && me.pass.active)));
      try {
        if (entitled) sessionStorage.setItem('rsc-pro-hint', '1');
        else sessionStorage.removeItem('rsc-pro-hint');
      } catch (err) {}
      if (me && me.user) {
        signedIn = true;
        var saveStrip = stage.querySelector('.lm-save-strip');
        if (saveStrip) saveStrip.hidden = true;
      }
      if (me && me.user && !me.pro && locked) upgradeGateForMember();
      if (passState && passState.active && locked && !stripped) {
        locked = false;
        gateHold = false;
        stage.classList.remove('lm-gate-checking');
        render();
      }
      if (passState && passState.claimed && !passState.active) updateGatePassCopy();
      renderPassChip();
      if (!dailyPreview && me && (me.pro || (me.pass && me.pass.active))) {
        dailyExpiredPreview = false;
        if (dailyStripEl) dailyStripEl.hidden = true;
      }
      renderDailyStrip();
      renderRail();
      if (me && me.pro && locked) {
        if (stripped) {
          // The locked steps are not in this response. /api/me has just synced
          // the httpOnly `rsc-id` cookie, so one guarded reload serves the full
          // page from the edge.
          if (reloadForFullPageOnce()) return;
        } else {
          locked = false;
          gateHold = false;
          stage.classList.remove('lm-gate-checking');
          render();
        }
      }
      if (me && me.user && accountLocked) { accountLocked = false; signedIn = true; render(); }
      if (gateHold) {
        gateHold = false;
        stage.classList.remove('lm-gate-checking');
        if (locked) render();
      }
      hydrateSolved();
      maybeResumeGateCheckout();
    }
    document.addEventListener('auth-hydrated', function (e) {
      onAuthHydrated(e && e.detail ? e.detail.me : null);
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
      if (!API || isFreshReplay) return;
      API.fetchSolved(hub).then(function (ids) {
        if (!ids || !ids.length) return;
        var changed = false;
        steps.forEach(function (step, idx) {
          var id = exerciseId(step);
          if (id && ids.indexOf(id) !== -1) {
            if (!state.passed[idx]) {
              state.passed[idx] = true;
              step.classList.add('passed');
              changed = true;
            }
            step.querySelectorAll(INTERACTIVE_SEL).forEach(function (blk) {
              var k = blockKey(step, blk);
              if (!sessionSolved[k] && !blk.classList.contains('lm-retrying')) {
                state.solvedBlocks[k] = true;
                blk.classList.add('lm-solved');
                applyPriorSolvedVisual(step, blk, idx);
              }
            });
          }
        });
        if (changed) save();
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
    function celebrateBlockSolve(el, award, streak, firstTry, mult, isReplay) {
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
          setTimeout(function () { pulseTarget.classList.remove('lm-celebrate-pulse'); }, 760);
        }
        var anchor = (el.classList.contains('lesson-quiz') || el.classList.contains('lesson-predict'))
          ? (el.querySelector('.lesson-opt.correct') || el)
          : (el.querySelector('.lesson-check-btn, .lesson-tryit-check') || el);
        var rect = anchor.getBoundingClientRect();
        var appRect = app.getBoundingClientRect();
        var cx = rect.left + Math.min(rect.width * 0.5, 240) - appRect.left;
        var cy = rect.top - appRect.top;
        cx = Math.max(110, Math.min(cx, appRect.width - 120));
        cy = Math.max(72, Math.min(cy, appRect.height - 96));

        var pill = document.createElement('div');
        pill.className = 'lm-xp-float' + (firstTry && mult > 1 ? ' is-streak' : '');
        pill.setAttribute('aria-hidden', 'true');
        pill.textContent = isReplay
          ? (firstTry ? ('Spot on!' + (streak >= 2 ? ' \u00b7 ' + streak + ' in a row' : '')) : 'Got it on retry')
          : (firstTry
              ? ('+' + award + ' XP' + (mult > 1 ? ' \u00b7 x' + mult + ' combo' : ''))
              : ('Got it on retry \u00b7 +' + award + ' XP'));
        pill.style.left = cx + 'px';
        pill.style.top = cy + 'px';
        app.appendChild(pill);
        setTimeout(function () { pill.remove(); }, 1650);

        if (firstTry && !reduced) {
          var burst = document.createElement('div');
          burst.className = 'lm-spark-burst';
          burst.setAttribute('aria-hidden', 'true');
          burst.style.left = cx + 'px';
          burst.style.top = (cy + 12) + 'px';
          var palette = ['#166b48', '#10b981', '#f59e0b', '#0891b2', '#34d399', '#fbbf24', '#2563eb', '#ec4899'];
          var count = 22;
          for (var k = 0; k < count; k++) {
            var ang = (Math.PI * 2 * k) / count + (k % 2 ? 0.14 : -0.12);
            var dist = 48 + (k % 5) * 15;
            var dot = document.createElement('i');
            var isRibbon = (k % 2 === 0);
            dot.className = 'lm-spark' + (isRibbon ? ' is-ribbon' : '');
            dot.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
            dot.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 22) + 'px');
            dot.style.setProperty('--rot', ((k % 2 ? 1 : -1) * (110 + (k % 4) * 55)) + 'deg');
            dot.style.background = palette[k % palette.length];
            if (isRibbon) {
              dot.style.width = (8 + (k % 3) * 2) + 'px';
              dot.style.height = (4 + (k % 2)) + 'px';
            } else {
              var sz = (k % 3 === 0) ? 8 : 6;
              dot.style.width = sz + 'px';
              dot.style.height = sz + 'px';
            }
            burst.appendChild(dot);
          }
          app.appendChild(burst);
          setTimeout(function () { burst.remove(); }, 920);
        }
      } catch (e) {}
    }
    var SOLVED_CHK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    function ensureSolvedBar(el, onRetry) {
      if (!el || el.querySelector('.lm-solved-bar')) return;
      var bar = document.createElement('div');
      bar.className = 'lm-solved-bar';
      bar.innerHTML =
        '<span class="lm-solved-tag">' + SOLVED_CHK_SVG + '<span>Completed earlier</span></span>' +
        '<button type="button" class="lm-solved-retry">Try again</button>';
      el.insertBefore(bar, el.firstChild);
      var btn = bar.querySelector('.lm-solved-retry');
      if (btn && onRetry) {
        btn.addEventListener('click', function () {
          bar.remove();
          onRetry();
        });
      }
    }
    function applyPriorSolvedVisual(step, el, idx) {
      if (!el || el.classList.contains('lm-retrying')) return;
      var key = blockKey(step, el);
      if (sessionSolved[key]) return;
      if (el.classList.contains('lesson-quiz') || el.classList.contains('lesson-predict')) {
        var correct = parseInt(el.getAttribute('data-correct'), 10);
        var opts = Array.prototype.slice.call(el.querySelectorAll('.lesson-opt'));
        var okFb = el.querySelector('.lesson-qfb-ok');
        var noFb = el.querySelector('.lesson-qfb-no');
        el.classList.add('answered', 'lm-prior-solved');
        opts.forEach(function (o, j) {
          o.classList.remove('wrong');
          if ((j + 1) === correct) { o.classList.add('correct'); o.classList.remove('dim'); }
          else { o.classList.add('dim'); o.classList.remove('correct'); }
        });
        if (okFb) okFb.classList.add('show');
        if (noFb) noFb.classList.remove('show');
        ensureSolvedBar(el, function () {
          el.classList.remove('answered', 'lm-prior-solved');
          el.classList.add('lm-retrying');
          delete sessionSolved[key];
          if (state.missedBlocks) delete state.missedBlocks[key];
          opts.forEach(function (o) { o.classList.remove('correct', 'wrong', 'dim'); });
          if (okFb) okFb.classList.remove('show');
          if (noFb) noFb.classList.remove('show');
        });
      } else if (el.classList.contains('lesson-multi')) {
        var expected = (el.getAttribute('data-correct') || '').split(',').filter(Boolean).map(Number);
        var mopts = Array.prototype.slice.call(el.querySelectorAll('.lesson-mopt'));
        var mbtn = el.querySelector('.lesson-check-btn');
        var mok = el.querySelector('.lesson-qfb-ok');
        var mno = el.querySelector('.lesson-qfb-no');
        el.classList.add('lm-prior-solved');
        mopts.forEach(function (o) {
          var k = parseInt(o.getAttribute('data-i'), 10);
          var isRight = expected.indexOf(k) !== -1;
          o.classList.toggle('selected', isRight);
          o.classList.toggle('correct', isRight);
          o.classList.toggle('dim', !isRight);
          o.classList.remove('wrong');
          o.setAttribute('aria-pressed', isRight ? 'true' : 'false');
        });
        if (mok) mok.classList.add('show');
        if (mno) mno.classList.remove('show');
        if (mbtn) mbtn.disabled = true;
        ensureSolvedBar(el, function () {
          el.classList.remove('lm-prior-solved');
          el.classList.add('lm-retrying');
          delete sessionSolved[key];
          mopts.forEach(function (o) { o.classList.remove('selected', 'correct', 'wrong', 'dim'); o.setAttribute('aria-pressed', 'false'); });
          if (mok) mok.classList.remove('show');
          if (mno) mno.classList.remove('show');
          if (mbtn) mbtn.disabled = false;
        });
      } else if (el.classList.contains('lesson-tryit')) {
        var inp = el.querySelector('.lesson-tryit-input');
        var tok = el.querySelector('.lesson-tryit-ok');
        var tno = el.querySelector('.lesson-tryit-no');
        el.classList.add('lm-prior-solved');
        if (inp && state.code && state.code[idx]) inp.value = state.code[idx];
        if (tok) tok.classList.add('show');
        if (tno) tno.classList.remove('show');
        ensureSolvedBar(el, function () {
          el.classList.remove('lm-prior-solved');
          el.classList.add('lm-retrying');
          delete sessionSolved[key];
          var resetBtn = el.querySelector('.lesson-tryit-reset');
          if (resetBtn) resetBtn.click();
          if (tok) tok.classList.remove('show');
          if (tno) tno.classList.remove('show');
        });
      } else {
        el.classList.add('lm-prior-solved');
        ensureSolvedBar(el, function () {
          el.classList.remove('lm-prior-solved');
          el.classList.add('lm-retrying');
          delete sessionSolved[key];
        });
      }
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
    function blockLocked(step, el) {
      return el.classList.contains('lm-solved') && !!sessionSolved[blockKey(step, el)];
    }
    var sessionSolved = {};
    var sessionStreak = 0;
    function markBlockSolved(step, el, solved, precisionLabel) {
      var idx = steps.indexOf(step);
      var key = blockKey(step, el);
      var wasSolved = !!(state.solvedBlocks[key] || el.classList.contains('lm-solved'));
      var wasSolvedThisVisit = !!sessionSolved[key];
      var wasGated = step.hasAttribute('data-gate') && !step.classList.contains('passed');
      el.classList.add('lm-solved');
      state.solvedBlocks[key] = true;
      sessionSolved[key] = true;
      var earnXp = solved !== false && !wasSolved;
      var celebrateReplay = solved !== false && wasSolved && !wasSolvedThisVisit;
      var award = 0;
      var firstTry = !(state.missedBlocks && state.missedBlocks[key]);
      var mult = 1;
      var precEarned = 0;
      if (earnXp) {
        if (firstTry) {
          state.streak = (state.streak || 0) + 1;
          sessionStreak = state.streak;
          mult = comboMult();
          var base = el.classList.contains('lesson-tryit') ? 15 : 10;
          award = Math.round(base * mult);
          state.baseXp = (state.baseXp || 0) + award;
          state.xp = (state.xp || 0) + award;
          if (precisionLabel) {
            precEarned = 10;
            state.precXp = (state.precXp || 0) + precEarned;
            state.xp = (state.xp || 0) + precEarned;
          }
        } else {
          award = 5;
          state.baseXp = (state.baseXp || 0) + award;
          state.xp = (state.xp || 0) + award;
          state.streak = 0;
          sessionStreak = 0;
        }
        addXpCounters(award + precEarned);
        lastClientXpAt = Date.now();
      } else if (celebrateReplay) {
        sessionStreak = firstTry ? (sessionStreak + 1) : 0;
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
        updateHud(true);
        celebrateBlockSolve(el, award, state.streak, firstTry, mult, false);
        if (firstTry && precisionLabel) {
          firePrecisionStamp(precisionLabel);
        } else if (firstTry) {
          lmSound.checkOk(state.streak);
        } else {
          lmSound.retryOk();
        }
        if (firstTry && state.streak === 2) {
          showMilestoneToast('2 clean checks in a row \u00b7 x1.5 XP combo active', 'gold');
        }
        if (firstTry && state.streak === 3 && !state.shield && !state.shieldUsed) {
          state.shield = true;
          save();
          showMilestoneToast('Combo Shield unlocked \u00b7 absorbs 1 miss', 'cyan');
          completeDailyQuest('combo');
          updateHud(true);
        }
      } else if (celebrateReplay) {
        el.classList.remove('lm-retrying');
        updateXpChip(true);
        celebrateBlockSolve(el, 0, sessionStreak, firstTry, 1, true);
        if (firstTry && precisionLabel) {
          firePrecisionStamp(precisionLabel.replace(/\s*\+\d+$/, ''));
        } else if (firstTry) {
          lmSound.checkOk(sessionStreak || 1);
        } else {
          lmSound.retryOk();
        }
      }
      if (allDone) {
        popSegment(idx);
        checkStepMilestone(idx, true);
      }
      if ((wasGated || celebrateReplay) && allDone) nudgeContinue();
    }
    function recordMiss(step, el) {
      /* Passive friction signal: a missed check is evidence against the slide
         that was supposed to teach it, so the miss is attributed to the
         nearest preceding teaching slide rather than to the quiz itself. One
         flag per teaching slide, so a learner who misses three times in a row
         does not look like three separate failures of the explanation. */
      try {
        if (clarityQuizMiss) {
          var mi = steps.indexOf(step);
          for (var b = mi - 1; b >= 0; b--) {
            var bt = (steps[b].getAttribute('data-step-type') || '').toLowerCase();
            if (bt === 'concept' || bt === 'widget' || bt === 'cover') { clarityQuizMiss[b] = 1; break; }
          }
        }
      } catch (e) {}
      if (state.shield) {
        state.shield = false;
        state.shieldUsed = true;
        save();
        lmSound.shield();
        if (shieldBadgeEl && !prefersReducedMotion()) {
          shieldBadgeEl.classList.add('shatter');
          setTimeout(function () { shieldBadgeEl.hidden = true; shieldBadgeEl.classList.remove('shatter'); }, 450);
        } else if (shieldBadgeEl) {
          shieldBadgeEl.hidden = true;
        }
        showMilestoneToast('Combo Shield saved your ' + (state.streak || 3) + '-check streak', 'cyan');
        return true;
      }
      state.wrong = (state.wrong || 0) + 1;
      state.streak = 0;
      lmSound.miss();
      if (step && el) {
        state.missedBlocks = state.missedBlocks || {};
        state.missedBlocks[blockKey(step, el)] = true;
      }
      save();
      updateHud(false);
      return false;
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
        applyPriorSolvedVisual(step, quiz, idx);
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
        applyPriorSolvedVisual(step, box, idx);
      }
      opts.forEach(function (opt) {
        opt.addEventListener('click', function () {
          if (blockLocked(step, box)) return;
          var on = !opt.classList.contains('selected');
          opt.classList.toggle('selected', on);
          opt.classList.remove('wrong');
          opt.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
      if (btn) btn.addEventListener('click', function () {
        if (blockLocked(step, box)) return;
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
        if (blockLocked(step, box)) { e.preventDefault(); return; }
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
        if (blockLocked(step, box)) return;
        var up = e.target.closest('.lesson-ro-up');
        var dn = e.target.closest('.lesson-ro-dn');
        var item = e.target.closest('.lesson-ro-item');
        if (!item) return;
        if (up && item.previousElementSibling) list.insertBefore(item, item.previousElementSibling);
        else if (dn && item.nextElementSibling) list.insertBefore(item.nextElementSibling, item);
      });
      if (btn) btn.addEventListener('click', function () {
        if (blockLocked(step, box)) return;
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
        applyPriorSolvedVisual(step, box, idx);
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
          if (blockLocked(step, box)) return;
          if (pairs[k]) { delete pairs[k]; activeLeft = l; paintPairs(); return; }
          activeLeft = (activeLeft === l) ? null : l;
          paintPairs();
        });
      });
      rights.forEach(function (r) {
        r.addEventListener('click', function () {
          if (blockLocked(step, box)) return;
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
        if (blockLocked(step, box)) return;
        pairs = {}; activeLeft = null; paintPairs();
        if (noFb) noFb.classList.remove('show');
      });
      if (checkBtn) checkBtn.addEventListener('click', function () {
        if (blockLocked(step, box)) return;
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
        applyPriorSolvedVisual(step, box, idx);
      }
      if (input && valEl) {
        input.addEventListener('input', function () {
          valEl.textContent = input.value + unit;
        });
      }
      if (btn && input) btn.addEventListener('click', function () {
        if (box.classList.contains('lm-solved') && sessionSolved[blockKey(step, box)]) return;
        var guess = parseFloat(input.value);
        var diff = Math.abs(guess - ans);
        var pass = diff <= tol + 1e-9;
        if (pass) {
          var key = blockKey(step, box);
          var isBullseye = !(state.missedBlocks && state.missedBlocks[key]) && diff <= Math.max(tol * 0.35, 1e-6);
          if (reveal) {
            reveal.hidden = false;
            reveal.textContent = 'Your estimate: ' + guess + unit + ' | Exact value: ' + ans + unit + (isBullseye ? ' (Exact Bullseye +10 XP)' : '');
          }
          if (okFb) okFb.classList.add('show');
          if (noFb) noFb.classList.remove('show');
          input.disabled = true;
          btn.disabled = true;
          markBlockSolved(step, box, true, isBullseye ? 'Exact Bullseye !! +10' : null);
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
      var input = tryit.querySelector('.lesson-tryit-input');
      var checkBtn = tryit.querySelector('.lesson-tryit-check');
      var actions = tryit.querySelector('.lesson-tryit-actions');
      var ok = tryit.querySelector('.lesson-tryit-ok');
      var no = tryit.querySelector('.lesson-tryit-no');
      var starterVal = input ? input.value : '';
      if (actions && input && !actions.querySelector('.lesson-tryit-reset')) {
        var resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'lesson-tryit-reset';
        resetBtn.textContent = 'Reset starter';
        resetBtn.addEventListener('click', function () {
          input.value = starterVal;
          if (no) no.classList.remove('show');
          input.focus();
        });
        actions.appendChild(resetBtn);
      }
      if (state.passed[idx] || state.solvedBlocks[blockKey(step, tryit)]) {
        tryit.classList.add('lm-solved');
        if (state.passed[idx]) step.classList.add('passed');
        applyPriorSolvedVisual(step, tryit, idx);
      }
      var re = null;
      try { re = new RegExp(tryit.getAttribute('data-check-regex')); } catch (e) {}
      if (checkBtn) checkBtn.addEventListener('click', function () {
        var pass = re ? re.test(input.value) : true;
        if (ok) ok.classList.toggle('show', pass);
        if (no) no.classList.toggle('show', !pass);
        if (pass) {
          var key = blockKey(step, tryit);
          var cleanCode = !(state.missedBlocks && state.missedBlocks[key]) && (state.hints || 0) <= hintsAtStepStart;
          // keep the passing answer: after a reload the catch-up runs it again for the later steps
          state.code = state.code || {};
          state.code[idx] = input.value;
          markBlockSolved(step, tryit, true, cleanCode ? 'Clean Code !! +10' : null);
          runTryit(tryit, input.value);
        } else {
          recordMiss(step, tryit);
        }
      });
    });

    /* ---- navigation ---- */
    // Resume: an in-progress lesson reopens where you left off; a COMPLETED lesson
    // reopens at step 1 (review mode) with a clear 1-click "Replay fresh run" option.
    var completedLesson = !isFreshReplay && (state.furthest || 0) >= completeStepIdx;
    var i = completedLesson ? 0 : Math.min(state.furthest || 0, total - 1);
    if (completedLesson && steps[0] && !steps[0].querySelector('.lm-revisit-bar')) {
      var rbar = document.createElement('div');
      rbar.className = 'lm-revisit-bar';
      rbar.innerHTML =
        '<span class="lm-revisit-tx">' + SOLVED_CHK_SVG + '<span><b>Completed earlier</b> &middot; Reviewing solved checks</span></span>' +
        '<button type="button" class="lm-revisit-replay">Replay fresh run</button>';
      steps[0].insertBefore(rbar, steps[0].firstChild);
      var rbtn = rbar.querySelector('.lm-revisit-replay');
      if (rbtn) rbtn.addEventListener('click', startFreshReplay);
    }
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

    /* ====================================================================
       PER-SLIDE CLARITY FEEDBACK
       --------------------------------------------------------------------
       "Not clear" sits in the same control as "Continue" so saying a slide
       did not land costs the learner nothing and does not stop the lesson.
       It posts to its own endpoint, never to /api/signal: intent_signals is
       purchase intent and its handler also runs the abandoned-checkout
       sweep, so teaching telemetry has no business in it.

       Two write paths, deliberately uneven. Explicit flags and the passive
       friction signals go one row per (session, slug, step) as they happen;
       plain Continue clicks are counted in memory and sent as ONE batched
       views payload per lesson, which is the difference between about 30
       D1 writes per lesson and one, while still giving an exact
       unclear/views rate.
       ==================================================================== */
    var clarityBtn = app.querySelector('.lm-nc');
    var clarityToast = app.querySelector('.lm-clarity-toast');
    var clarityMain = app.querySelector('.lm-main');
    var CLARITY_TYPES = { cover: 1, concept: 1, widget: 1 };
    /* The reader can only report what they felt, never diagnose the defect:
       'Missing step' asked them to name a step they never saw. Owner call
       2026-12-29: density reads as volume, the gap reads as thin teaching. */
    var CLARITY_REASONS = [['too_dense', 'Too much at once'], ['needs_detail', 'Needs more detail'], ['unclear_code', 'Code unclear']];
    var clarityFlags = {};         /* step idx -> true, this session */
    var clarityReason = {};        /* step idx -> reason slug */
    var clarityBacktrack = {};     /* step idx -> immediate-Back count */
    var clarityQuizMiss = {};      /* teaching step idx -> 1 */
    var clarityViews = {};         /* step idx -> times shown */
    var clarityDwell = {};         /* step idx -> ms on the slide */
    var clarityEnteredAt = 0;
    var clarityEnteredIdx = -1;
    var clarityToastTimer = null;
    var clarityFlushed = false;

    var claritySession = (function () {
      try {
        var k = 'rsc-lm-sid';
        var v = sessionStorage.getItem(k);
        if (!v) { v = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem(k, v); }
        return v;
      } catch (e) { return 'nos' + Math.random().toString(36).slice(2, 10); }
    })();
    function clarityAnon() {
      try {
        var a = localStorage.getItem('rsc-aid');
        if (!a) { a = Math.random().toString(36).slice(2, 12); localStorage.setItem('rsc-aid', a); }
        return a;
      } catch (e) { return ''; }
    }

    /* The H2, whitespace-collapsed. Stored alongside step_idx so that
       splitting a lesson later renumbers the index without orphaning the
       history: the heading still joins old rows to the new slide. */
    function clarityHeading(idx) {
      var s = steps[idx];
      var h = s && s.querySelector('h2, h3');
      if (!h) return '';
      /* Every built heading opens with a copy-link anchor whose text is a
         literal "#", so a naive textContent read yields "#Normal and t
         Distributions" and every admin row is prefixed with punctuation.
         Clone, drop the anchor, then read. */
      var c = h.cloneNode(true);
      var a = c.querySelectorAll('.lv2-anchor, .anchor, .headerlink');
      for (var k = 0; k < a.length; k++) { a[k].parentNode.removeChild(a[k]); }
      return c.textContent.replace(/^\s*#\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 180);
    }

    function clarityGateActive() {
      if (locked || accountLocked || showingPaywall || stripped) return true;
      var sp = app.querySelector('.lm-stepper');
      if (sp && sp.classList.contains('lm-gated')) return true;
      return false;
    }

    /* Eligible slides are the ones where "I did not follow that" is a
       sentence about TEACHING. A quiz or try-it already reports difficulty
       through its own answer, the complete step has nothing left to explain,
       and a References heading is a list. */
    function clarityEligible(idx) {
      if (!clarityBtn) return false;
      if (lessonKind === 'quiz') return false;
      if (clarityGateActive()) return false;
      var s = steps[idx];
      if (!s) return false;
      var t = (s.getAttribute('data-step-type') || '').toLowerCase();
      if (!CLARITY_TYPES[t]) return false;
      var h = s.querySelector('h2, h3');
      if (h && /^\s*references\s*$/i.test(h.textContent || '')) return false;
      return true;
    }

    function clarityPartialBeats(idx) {
      var s = steps[idx];
      try {
        if (s && s._lrpBeats && s._lrpBeats.length) {
          return (s._lrpShown || 0) < s._lrpBeats.length ? 1 : 0;
        }
      } catch (e) {}
      return 0;
    }

    /* Fire and forget. Never awaited, never surfaces an error to the learner:
       a dropped clarity beacon is a missing data point, not a broken lesson. */
    function clarityPost(body) {
      try {
        var hdrs = { 'Content-Type': 'application/json' };
        try {
          var tk = window.RSCExerciseAPI && window.RSCExerciseAPI.token && window.RSCExerciseAPI.token();
          if (tk) hdrs['Authorization'] = 'Bearer ' + tk;
        } catch (e) {}
        fetch('/api/slide-clarity', {
          method: 'POST', keepalive: true, headers: hdrs, body: JSON.stringify(body)
        }).catch(function () {});
      } catch (e) {}
    }

    function clarityEventBody(idx, extra) {
      var b = {
        kind: 'event',
        session_id: claritySession,
        anon_id: clarityAnon(),
        slug: curSlug,
        step_idx: idx,
        step_heading: clarityHeading(idx),
        step_count: total,
        unclear: 1,
        reason: clarityReason[idx] || null,
        undone: 0,
        backtrack_count: clarityBacktrack[idx] || 0,
        quiz_miss_next: clarityQuizMiss[idx] || 0,
        dwell_ms: Math.min(clarityDwell[idx] || 0, 3600000),
        partial_beats: clarityPartialBeats(idx)
      };
      if (extra) { for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) b[k] = extra[k]; } }
      return b;
    }

    function clarityClearToastTimer() {
      if (clarityToastTimer) { clearTimeout(clarityToastTimer); clarityToastTimer = null; }
    }
    function clarityHideToast() {
      clarityClearToastTimer();
      if (clarityToast) { clarityToast.hidden = true; clarityToast.innerHTML = ''; }
      if (clarityMain) clarityMain.classList.remove('lm-has-clarity');
    }
    function clarityAck(text, ms, muted) {
      if (!clarityToast) return;
      clarityClearToastTimer();
      clarityToast.innerHTML =
        '<span class="lm-ct-ack' + (muted ? ' muted' : '') + '">' +
          (muted ? '' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>') +
          '<span>' + esc(text) + '</span>' +
        '</span>';
      clarityToastTimer = setTimeout(clarityHideToast, ms);
    }

    function clarityShowToast(idx) {
      if (!clarityToast) return;
      clarityClearToastTimer();
      var human = idx + 1;
      clarityToast.innerHTML =
        '<span class="lm-ct-msg">Slide ' + human + ' noted as unclear</span>' +
        '<span class="lm-ct-sep" aria-hidden="true"></span>' +
        '<span class="lm-ct-tags">' +
          CLARITY_REASONS.map(function (r) {
            return '<button type="button" class="lm-ct-tag" data-reason="' + r[0] + '">' + esc(r[1]) + '</button>';
          }).join('') +
        '</span>' +
        '<button type="button" class="lm-ct-undo">Undo</button>' +
        '<button type="button" class="lm-ct-close" aria-label="Dismiss">&times;</button>' +
        '<div class="lm-ct-track"><div class="lm-ct-bar"></div></div>';
      clarityToast.hidden = false;
      if (clarityMain) clarityMain.classList.add('lm-has-clarity');

      clarityToast.querySelectorAll('.lm-ct-tag').forEach(function (tag) {
        tag.addEventListener('click', function () {
          var reason = tag.getAttribute('data-reason');
          clarityReason[idx] = reason;
          clarityPost(clarityEventBody(idx, { reason: reason }));
          clarityAck('Thank you. We will use this to tighten Slide ' + human + '.', 1700, false);
        });
      });
      var undo = clarityToast.querySelector('.lm-ct-undo');
      if (undo) undo.addEventListener('click', function () {
        delete clarityFlags[idx];
        delete clarityReason[idx];
        clarityPost(clarityEventBody(idx, { unclear: 0, undone: 1, reason: null }));
        clarityRefreshLabel();
        clarityAck('Removed: Slide ' + human + ' unmarked.', 1100, true);
      });
      var close = clarityToast.querySelector('.lm-ct-close');
      if (close) close.addEventListener('click', clarityHideToast);

      clarityToastTimer = setTimeout(clarityHideToast, 6500);
    }

    /* Returning to a slide already flagged this session says so quietly,
       rather than inviting a second identical flag. */
    function clarityRefreshLabel() {
      if (!clarityBtn) return;
      var lbl = clarityBtn.querySelector('.lm-nc-label');
      var flagged = !!clarityFlags[i];
      clarityBtn.classList.toggle('is-flagged', flagged);
      if (lbl) lbl.textContent = flagged ? 'Noted unclear' : 'Not clear';
      clarityBtn.setAttribute('aria-label', flagged
        ? 'Slide ' + (i + 1) + ' already noted as unclear'
        : 'Note slide ' + (i + 1) + ' as unclear and continue');
    }

    function clarityOnRender() {
      if (!clarityBtn) return;
      var show = clarityEligible(i);
      clarityBtn.hidden = !show;
      if (show) clarityRefreshLabel();
      /* count the view for the batched rollup */
      if (clarityEnteredIdx !== i) {
        if (clarityEnteredIdx >= 0 && clarityEnteredAt) {
          clarityDwell[clarityEnteredIdx] = (clarityDwell[clarityEnteredIdx] || 0) + (Date.now() - clarityEnteredAt);
        }
        clarityEnteredIdx = i;
        clarityEnteredAt = Date.now();
        clarityViews[i] = (clarityViews[i] || 0) + 1;
      }
    }

    if (clarityBtn) {
      clarityBtn.addEventListener('click', function () {
        var idx = i;
        /* Two guards, not one, and the second is the load-bearing half.
           Setting btn.hidden does NOT hide this button by itself: .lm-nc
           declares a display, which outranks the UA's [hidden] rule, so the
           button stayed clickable on quiz, try-it and completion slides. On
           an unanswered quiz that let a reader advance past the graded check
           a disabled Continue exists to enforce. The CSS now carries its own
           [hidden] guard; refusing the click here means a later style edit
           cannot quietly reopen that bypass. */
        if (clarityGateActive() || !clarityEligible(idx)) return;
        /* Blur FIRST. The keyboard handler routes Enter and ArrowRight to
           Continue only when the focused element is not some other button,
           so leaving focus here would make Enter on the NEXT slide re-fire
           "Not clear" through the browser's own default activation. */
        clarityBtn.blur();
        if (clarityEnteredAt) {
          clarityDwell[idx] = (clarityDwell[idx] || 0) + (Date.now() - clarityEnteredAt);
        }
        dismissContinueNudge(true);
        clarityFlags[idx] = true;
        clarityPost(clarityEventBody(idx));
        clarityShowToast(idx);
        go(1);
      });
    }

    /* ---- the batched views rollup: one payload per lesson ---- */
    function clarityFlush(reason) {
      if (clarityFlushed) return;
      if (clarityEnteredIdx >= 0 && clarityEnteredAt) {
        clarityDwell[clarityEnteredIdx] = (clarityDwell[clarityEnteredIdx] || 0) + (Date.now() - clarityEnteredAt);
        clarityEnteredAt = Date.now();
      }
      var rows = [];
      for (var k in clarityViews) {
        if (!Object.prototype.hasOwnProperty.call(clarityViews, k)) continue;
        var idx = parseInt(k, 10);
        if (!clarityEligible(idx) && !clarityFlags[idx]) continue;
        rows.push({ step_idx: idx, step_heading: clarityHeading(idx), views: clarityViews[k] });
      }
      if (!rows.length) return;
      clarityFlushed = true;
      var payload = { kind: 'views', slug: curSlug, step_count: total, at: reason || 'pagehide', rows: rows };
      try {
        var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        if (navigator.sendBeacon && navigator.sendBeacon('/api/slide-clarity', blob)) return;
      } catch (e) {}
      clarityPost(payload);
    }
    window.addEventListener('pagehide', function () { clarityFlush('pagehide'); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') clarityFlush('hidden');
    });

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
        var anchor = g.querySelector('.lm-gate-headrow') || h;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(n, anchor.nextSibling);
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
    /* ---- reusable inline Deep Forest Upgrade Modal (rail, daily strip, expired window, binge hook, certificate) ---- */
    var inlineModalEl = null;
    function closeInlineUpgradeModal() {
      if (!inlineModalEl) return;
      inlineModalEl.remove();
      inlineModalEl = null;
    }
    function openInlineUpgradeModal(opts) {
      opts = opts || {};
      closeInlineUpgradeModal();
      var mode = opts.mode || 'course-upgrade';
      var isProUser = body.classList.contains('pro');
      var isSignedIn = hasAuthToken();
      var nextSignin = encodeURIComponent(location.pathname + location.search);
      var rm = curRoadmap();
      var trkName = (rm && rm.trackLabel) || 'this track';
      var crsTitle = (railCourse && railCourse.title) || courseTitle || 'this course';
      var heading = 'Unlock Pro Access';
      var subCopy = '';
      var dismissLabel = 'Not now';
      var facts = [
        'Interactive lessons, live R code checks &amp; simulators',
        'All career tracks &amp; LinkedIn-verifiable certificates',
        '14-day full refund · Cancel anytime'
      ];
      if (mode === 'daily-expired') {
        heading = 'Your 48-hour daily window closed';
        subCopy = 'Reopen this lesson, every past daily lesson, and all 6 career tracks at your own pace. Nothing closes again.';
        dismissLabel = 'Review Steps 1–2';
        facts = [
          'Reopens this lesson &amp; every closed daily email lesson',
          'Full ' + esc(trkName) + ' track &amp; verified course certificates',
          '14-day full refund · Cancel anytime'
        ];
      } else if (mode === 'binge-next') {
        heading = 'Keep your momentum going';
        subCopy = (opts.nextTitle ? 'Unlock <b>' + esc(opts.nextTitle) + '</b> right now and ' : 'Keep going right now and ') +
          'finish <b>' + esc(crsTitle) + '</b> to earn your verified certificate.';
        dismissLabel = dailyCtx.state ? 'Wait for next email' : 'Back to summary';
      } else if (mode === 'cert-upgrade') {
        heading = 'Unlock your verified certificate';
        subCopy = 'Complete <b>' + esc(crsTitle) + '</b> and earn LinkedIn-verifiable course and track certificates with Pro.';
        dismissLabel = 'Keep browsing';
      } else if (mode === 'daily-upgrade') {
        heading = 'Go at your own pace with Pro';
        subCopy = 'No 48-hour clocks and no waiting for tomorrow\'s email. Unlock every lesson in <b>' + esc(trkName) + '</b> right now.';
        dismissLabel = 'Back to lesson';
      }
      var chkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
      var bg = document.createElement('div');
      bg.className = 'lm-upmodal-bg';
      bg.setAttribute('role', 'dialog');
      bg.setAttribute('aria-modal', 'true');
      bg.setAttribute('aria-label', heading);
      bg.innerHTML = '<div class="lm-gate-card lm-upmodal-card tex2jax_ignore">' +
        '<div class="lm-gate-body">' +
          '<div class="lm-gate-headrow">' +
            '<span class="lm-gate-ic" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>' +
            '</span>' +
            '<h3>' + esc(heading) + '</h3>' +
            '<button type="button" class="lm-upmodal-x" aria-label="Close">&times;</button>' +
          '</div>' +
          (subCopy ? '<p class="lm-upmodal-sub">' + subCopy + '</p>' : '') +
          '<ul class="lm-gate-facts">' +
            facts.map(function (f) { return '<li>' + chkSvg + '<span>' + f + '</span></li>'; }).join('') +
          '</ul>' +
          '<div class="lm-gate-plans" role="radiogroup" aria-label="Choose a Pro plan">' +
            '<button type="button" class="lm-gate-plan' + (gatePlan !== 'single' ? ' on' : '') + '" data-gate-plan="allaccess" role="radio" aria-checked="' + (gatePlan !== 'single' ? 'true' : 'false') + '">' +
              '<span class="lm-gp-radio" aria-hidden="true"></span>' +
              '<span class="lm-gp-info">' +
                '<span class="lm-gp-top"><span class="lm-gp-name">All-Access</span><span class="lm-gp-tag">Best value</span></span>' +
                '<span class="lm-gp-sub">All tracks &amp; certificates</span>' +
              '</span>' +
              '<span class="lm-gp-price" data-plan-price="allaccess"><b>$128</b><span>/yr</span></span>' +
            '</button>' +
            '<button type="button" class="lm-gate-plan' + (gatePlan === 'single' ? ' on' : '') + '" data-gate-plan="single" role="radio" aria-checked="' + (gatePlan === 'single' ? 'true' : 'false') + '">' +
              '<span class="lm-gp-radio" aria-hidden="true"></span>' +
              '<span class="lm-gp-info">' +
                '<span class="lm-gp-top"><span class="lm-gp-name">Single Track</span></span>' +
                '<span class="lm-gp-sub">' + esc(trkName) + ' &amp; its certificates</span>' +
              '</span>' +
              '<span class="lm-gp-price" data-plan-price="single"><b>$65</b><span>/yr</span></span>' +
            '</button>' +
          '</div>' +
          '<button type="button" class="lm-gate-cta" data-gate-cta data-gate-buy="' + esc(gatePlan || 'allaccess') + '">' +
            (gatePlan === 'single' ? 'Unlock Single Track &rarr;' : (isProUser ? 'Upgrade to All-Access &rarr;' : 'Unlock All-Access &rarr;')) +
          '</button>' +
          '<p class="lm-gate-price" hidden></p>' +
          '<p class="lm-gate-fine"><a href="/pricing.html">Compare monthly &amp; annual plans</a></p>' +
        '</div>' +
        '<div class="lm-gate-foot">' +
          '<span class="lm-gate-signin-row"' + (isSignedIn ? ' hidden' : '') + '>Have an account? <a class="lm-gate-signin" href="/signin.html?next=' + nextSignin + '">Sign in</a></span>' +
          '<button type="button" class="lm-upmodal-dismiss">' + esc(dismissLabel) + '</button>' +
        '</div>' +
      '</div>';
      app.appendChild(bg);
      inlineModalEl = bg;
      bg.addEventListener('click', function (ev) {
        if (ev.target === bg || ev.target.closest('.lm-upmodal-x') || ev.target.closest('.lm-upmodal-dismiss')) {
          closeInlineUpgradeModal();
          return;
        }
        var planBtn = ev.target.closest && ev.target.closest('[data-gate-plan]');
        if (planBtn) {
          gatePlan = planBtn.getAttribute('data-gate-plan') || 'allaccess';
          bg.querySelectorAll('[data-gate-plan]').forEach(function (b) {
            var on = b === planBtn;
            b.classList.toggle('on', on);
            b.setAttribute('aria-checked', on ? 'true' : 'false');
          });
          var ctaBtn = bg.querySelector('[data-gate-cta]');
          if (ctaBtn) {
            ctaBtn.setAttribute('data-gate-buy', gatePlan);
            ctaBtn.innerHTML = gatePlan === 'single'
              ? 'Unlock Single Track &rarr;'
              : (isProUser ? 'Upgrade to All-Access &rarr;' : 'Unlock All-Access &rarr;');
          }
          return;
        }
        var buyBtn = ev.target.closest && ev.target.closest('[data-gate-buy]');
        if (buyBtn) {
          ev.preventDefault();
          launchGateCheckout(buyBtn.getAttribute('data-gate-buy') || gatePlan);
        }
      });
      syncGatePrices(bg);
      try { if (typeof gtag === 'function') gtag('event', 'inline_upgrade_modal_view', { mode: mode, lesson: curSlug }); } catch (e) {}
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && inlineModalEl) closeInlineUpgradeModal();
    });

    function fmtDailyHours(closesAt) {
      var rem = Math.max(0, (closesAt || 0) - Math.floor(Date.now() / 1000));
      if (rem < 3600) return Math.max(1, Math.round(rem / 60)) + 'm';
      return Math.max(1, Math.round(rem / 3600)) + 'h';
    }
    var DS_CLOCK_SVG = '<svg class="lm-ds-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
    var DS_CHECK_SVG = '<svg class="lm-ds-ic is-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    var DS_LOCK_SVG = '<svg class="lm-ds-ic is-expired" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    var DS_MAIL_SVG = '<svg class="lm-rd-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
    function renderDailyStrip() {
      if (!dailyStripEl) return;
      var isProNow = dailyPreview ? false : (body.classList.contains('pro') || !!(passState && passState.active));
      if (windowed || isProNow || !dailyCtx.state) {
        dailyStripEl.hidden = true;
        dailyStripEl.innerHTML = '';
        return;
      }
      var doneMap = effectiveCourseDone();
      var curDone = !!doneMap[curSlug] || i === completeStepIdx;
      var crsTitle = (railCourse && railCourse.title) || courseTitle || 'this course';
      var totCount = (railCourse && railCourse.lessons && railCourse.lessons.length) || 0;
      var dnCount = totCount ? railCourse.lessons.filter(function (l) { return doneMap[l.slug]; }).length : 0;
      var remCount = Math.max(0, totCount - dnCount);
      var cls = 'lm-daily-strip';
      var leftHtml = '', rightHtml = '';
      if (curDone && dailyCtx.state !== 'expired') {
        cls += ' is-done';
        if (totCount && remCount === 0) {
          leftHtml = DS_CHECK_SVG +
            '<b>Course complete</b><span class="lm-ds-sep">&middot;</span><span>All ' + totCount + ' lessons in ' + esc(crsTitle) + ' finished</span>';
          rightHtml = '<button type="button" class="lm-ds-cta" data-daily-upgrade="cert-upgrade">Unlock certificate &rarr;</button>';
        } else {
          leftHtml = DS_CHECK_SVG +
            '<b>Unlocked forever</b><span class="lm-ds-sep">&middot;</span><span>' +
            (remCount > 0
              ? (remCount + ' ' + (remCount === 1 ? 'lesson' : 'lessons') + ' left in ' + esc(crsTitle))
              : 'Kept on your profile') +
            '</span>';
          rightHtml = '<button type="button" class="lm-ds-cta" data-daily-upgrade="daily-upgrade">Unlock remaining lessons &rarr;</button>';
        }
      } else if (dailyCtx.state === 'always') {
        cls += ' is-open';
        leftHtml = DS_MAIL_SVG +
          '<b>Daily Lesson 1</b><span class="lm-ds-time">Always open</span>' +
          '<span class="lm-ds-sep lm-ds-keep-sep">&middot;</span><span class="lm-ds-keep">Finish to start your streak</span>';
        rightHtml = '<button type="button" class="lm-ds-cta" data-daily-upgrade="daily-upgrade">Explore full track &rarr;</button>';
      } else if (dailyCtx.state === 'open') {
        var hrs = fmtDailyHours(dailyCtx.closesAt);
        var remSec = Math.max(0, (dailyCtx.closesAt || 0) - Math.floor(Date.now() / 1000));
        cls += ' is-open' + (remSec < 12 * 3600 ? ' is-soon' : '');
        leftHtml = DS_CLOCK_SVG +
          '<b>Daily access</b><span class="lm-ds-time">' + esc(hrs) + ' left</span>' +
          '<span class="lm-ds-sep lm-ds-keep-sep">&middot;</span><span class="lm-ds-keep">Finish to keep this lesson forever</span>';
        rightHtml = '<button type="button" class="lm-ds-cta" data-daily-upgrade="daily-upgrade">Unlock full track &rarr;</button>';
      } else if (dailyCtx.state === 'expired') {
        cls += ' is-expired';
        leftHtml = DS_LOCK_SVG +
          '<b>Free preview (Steps 1&ndash;' + Math.min(PREVIEW_STEPS, total) + ' of ' + total + ')</b>' +
          '<span class="lm-ds-sep lm-ds-keep-sep">&middot;</span><span class="lm-ds-keep">48-hour daily window ended</span>';
        rightHtml = '<button type="button" class="lm-ds-cta is-expired" data-daily-upgrade="daily-expired">Reopen full lesson &rarr;</button>';
      }
      dailyStripEl.className = cls;
      dailyStripEl.innerHTML = '<div class="lm-ds-left">' + leftHtml + '</div><div class="lm-ds-right">' + rightHtml + '</div>';
      dailyStripEl.hidden = false;
      var btn = dailyStripEl.querySelector('[data-daily-upgrade]');
      if (btn) btn.addEventListener('click', function () {
        openInlineUpgradeModal({ mode: btn.getAttribute('data-daily-upgrade') || 'daily-upgrade' });
      });
    }

    function hydrateDailyWindows() {
      if (windowed || (!dailyPreview && body.classList.contains('pro'))) return;
      if (dailyPreview && railCourse && railCourse.lessons) {
        var nowSec = Math.floor(Date.now() / 1000);
        var activeList = [];
        var curTitle = (document.querySelector('h1') || {}).textContent || curSlug;
        var curEntry = null;
        railCourse.lessons.forEach(function (l) {
          if (l.slug === curSlug) curEntry = l;
        });
        if (dailyPreview === 'always') {
          activeList.push({ slug: curSlug, title: (curEntry && curEntry.title) || curTitle, always_open: true, closes_at: 0 });
        } else if (dailyPreview === 'open' || dailyPreview === 'complete' || dailyPreview === 'cert') {
          activeList.push({ slug: curSlug, title: (curEntry && curEntry.title) || curTitle, always_open: false, closes_at: dailyCtx.closesAt });
          var nextSlugSkip = nextHref ? nextHref.replace(/^.*\//, '').replace(/\.html.*$/, '') : '';
          for (var k = 0; k < railCourse.lessons.length; k++) {
            var cand = railCourse.lessons[k];
            if (cand.slug !== curSlug && cand.slug !== nextSlugSkip && String(cand.access || '').toLowerCase() === 'pro') {
              activeList.push({ slug: cand.slug, title: cand.title, always_open: false, closes_at: nowSec + 14 * 3600 });
              break;
            }
          }
        }
        dailyCtx.active = activeList;
        dailyCtx.activeMap = {};
        activeList.forEach(function (a) { dailyCtx.activeMap[a.slug] = a; });
        if (dailyPreview === 'open') {
          var pDone0 = {};
          if (railCourse.lessons[0] && railCourse.lessons[0].slug !== curSlug) {
            pDone0[railCourse.lessons[0].slug] = true;
          }
          dailyCtx.previewDone = pDone0;
        } else if (dailyPreview === 'complete') {
          var pDone = {};
          var targetCount = Math.max(1, railCourse.lessons.length - 2);
          pDone[curSlug] = true;
          for (var k2 = 0; k2 < railCourse.lessons.length && Object.keys(pDone).length < targetCount; k2++) {
            pDone[railCourse.lessons[k2].slug] = true;
          }
          dailyCtx.previewDone = pDone;
        } else if (dailyPreview === 'cert') {
          var pAll = {};
          railCourse.lessons.forEach(function (l) { pAll[l.slug] = true; });
          dailyCtx.previewDone = pAll;
        }
        renderDailyStrip();
        renderRail();
        if (dailyPreview === 'complete' || dailyPreview === 'cert') {
          state.xp = Math.max(state.xp || 0, 85);
          state.baseXp = Math.max(state.baseXp || 0, 55);
          state.precXp = Math.max(state.precXp || 0, 15);
          state.questXp = Math.max(state.questXp || 0, 15);
          state.elapsed_s = Math.max(state.elapsed_s || 0, 412);
          i = completeStepIdx;
          render();
          showCompleteActions(true);
        }
        return;
      }
      var linkQs = winLinkParams();
      var tok = null;
      try { if (API && API.token) tok = API.token(); } catch (e) {}
      if (!dailyCtx.state && !linkQs && !tok) return;
      var endpoint = '/api/me/daily-windows' + (linkQs ? '?' + linkQs : '');
      var hdrs = { Accept: 'application/json' };
      if (tok) hdrs.Authorization = 'Bearer ' + tok;
      fetch(endpoint, { credentials: 'same-origin', headers: hdrs })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !Array.isArray(d.active)) return;
          dailyCtx.active = d.active;
          dailyCtx.activeMap = {};
          d.active.forEach(function (a) { if (a && a.slug) dailyCtx.activeMap[a.slug] = a; });
          if (typeof d.streak_days === 'number') dailyCtx.streakDays = d.streak_days;
          renderDailyStrip();
          renderRail();
        })
        .catch(function () {});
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
        var nextSignin = encodeURIComponent(location.pathname + location.search);
        var heading = isProUser
          ? 'This lesson is in another track'
          : (passState && passState.claimed && !passState.active
              ? 'Your 30-day Data Analyst pass ended'
              : 'Unlock Pro Access');
        var chkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
        g = document.createElement('div');
        g.className = 'lm-gate';
        // tex2jax_ignore: MathJax runs on lesson pages and would otherwise
        // treat the $ signs in the price cards as inline-math delimiters.
        g.innerHTML = '<div class="lm-gate-card tex2jax_ignore">' +
          '<div class="lm-gate-body">' +
            '<div class="lm-gate-headrow">' +
              '<span class="lm-gate-ic" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>' +
              '</span>' +
              '<h3>' + heading + '</h3>' +
            '</div>' +
            '<ul class="lm-gate-facts">' +
              '<li>' + chkSvg + '<span>Interactive lessons, live R code checks &amp; simulators</span></li>' +
              '<li>' + chkSvg + '<span>All career tracks &amp; verified certificates</span></li>' +
              '<li>' + chkSvg + '<span>14-day full refund · Cancel anytime</span></li>' +
            '</ul>' +
            '<div class="lm-gate-plans" role="radiogroup" aria-label="Choose a Pro plan">' +
              '<button type="button" class="lm-gate-plan on" data-gate-plan="allaccess" role="radio" aria-checked="true">' +
                '<span class="lm-gp-radio" aria-hidden="true"></span>' +
                '<span class="lm-gp-info">' +
                  '<span class="lm-gp-top"><span class="lm-gp-name">All-Access</span><span class="lm-gp-tag">Best value</span></span>' +
                  '<span class="lm-gp-sub">All tracks &amp; certificates</span>' +
                '</span>' +
                '<span class="lm-gp-price" data-plan-price="allaccess"><b>$128</b><span>/yr</span></span>' +
              '</button>' +
              '<button type="button" class="lm-gate-plan" data-gate-plan="single" role="radio" aria-checked="false">' +
                '<span class="lm-gp-radio" aria-hidden="true"></span>' +
                '<span class="lm-gp-info">' +
                  '<span class="lm-gp-top"><span class="lm-gp-name">Single Track</span></span>' +
                  '<span class="lm-gp-sub">One track of your choice</span>' +
                '</span>' +
                '<span class="lm-gp-price" data-plan-price="single"><b>$65</b><span>/yr</span></span>' +
              '</button>' +
            '</div>' +
            '<button type="button" class="lm-gate-cta" data-gate-cta data-gate-buy="allaccess">' +
              (isProUser ? 'Upgrade to All-Access &rarr;' : 'Unlock All-Access &rarr;') +
            '</button>' +
            '<p class="lm-gate-price" hidden></p>' +
            '<p class="lm-gate-fine"><a href="/pricing.html">Compare monthly &amp; annual plans</a></p>' +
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

    function navigateToSignin(trigger, emailVal) {
      var backNext = location.pathname + location.search;
      var srcPath = location.pathname;
      var targetWin = window;
      try {
        if (window.top && window.top !== window && window.top.location && window.top.location.origin === location.origin) {
          backNext = window.top.location.pathname + (window.top.location.hash || '');
          srcPath = window.top.location.pathname;
          targetWin = window.top;
        }
      } catch (e) {}
      var qs = '?next=' + encodeURIComponent(backNext) +
        '&src=' + encodeURIComponent(srcPath) +
        '&trig=' + encodeURIComponent(trigger || 'lesson-signin');
      if (emailVal) qs += '&email=' + encodeURIComponent(emailVal);
      targetWin.location.href = '/signin.html' + qs;
    }

    function renderSignInWall() {
      rsSignal('signin_wall_hit', courseId ? courseId + ':' + lessonOrder : curSlug);
      steps.forEach(function (s) { s.classList.remove('on'); });
      var w = stage.querySelector('.lm-signin');
      if (!w) {
        var ci = getGlobalCompletedInfo();
        var totXpNow = getTotalXp();
        var nextEnc = encodeURIComponent(location.pathname + location.search);
        var srcEnc = encodeURIComponent(location.pathname);
        var oauthHref = '/signin.html?next=' + nextEnc + '&src=' + srcEnc + '&trig=free-lesson-3-gate';
        var progressLine = ci.count > 0
          ? 'You have completed <b>' + ci.count + (ci.count === 1 ? ' lesson' : ' lessons') + '</b>' +
            (totXpNow > 0 ? ' and earned <b>' + totXpNow + ' XP</b>' : '') +
            ' on this browser. Create a free account to save your progress and keep going.'
          : 'You are entering Lesson ' + (lessonOrder || 3) + ' of <b>' + esc(courseTitle) + '</b>. Create a free account in 10 seconds to save your progress and unlock every free lesson across all tracks.';
        w = document.createElement('div');
        w.className = 'lm-signin';
        w.innerHTML =
          '<div class="lm-signin-ic" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>' +
          '</div>' +
          '<h3>Create a free account to keep going</h3>' +
          '<p>' + progressLine + '</p>' +
          '<form class="lm-signin-form" novalidate>' +
            '<input type="email" class="lm-signin-email" autocomplete="email" placeholder="you@example.com" aria-label="Email address" required>' +
            '<button type="submit" class="lm-signin-cta">Continue free &rarr;</button>' +
          '</form>' +
          '<div class="lm-signin-alt">' +
            '<a class="lm-signin-oauth" href="' + oauthHref + '">Or sign in with Google / GitHub &rarr;</a>' +
          '</div>' +
          '<p class="lm-signin-fine">Free forever &middot; No card required &middot; Syncs XP &amp; streaks across devices</p>' +
          '<a class="lm-signin-back" href="' + esc(exitTarget()) + '">&larr; Back to ' + esc(exitLabel()) + '</a>';
        var fm = w.querySelector('.lm-signin-form');
        var inp = w.querySelector('.lm-signin-email');
        if (fm) fm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var em = (inp && inp.value || '').trim();
          navigateToSignin('free-lesson-3-gate', em);
        });
        stage.appendChild(w);
      } else { w.style.display = ''; }
      segEls.forEach(function (e) { e.className = ''; });
      curEl.textContent = Math.min(lessonOrder || (i + 1), total);
      midEl.textContent = 'Free account needed';
      backBtn.disabled = true;
      contBtn.disabled = true;
      stage.scrollTop = 0;
    }

    /* ---- one-time Continue button nudge for first-time learners ---- */
    var CONT_NUDGE_KEY = 'rsc-lm-cont-nudge-v1';
    var contNudgeTimer = null;
    function dismissContinueNudge(persist) {
      if (contNudgeTimer) { clearTimeout(contNudgeTimer); contNudgeTimer = null; }
      if (contBtn) contBtn.classList.remove('lm-cont-first-pulse');
      var tip = app.querySelector('.lm-cont-tip');
      if (tip) tip.remove();
      if (persist) { try { localStorage.setItem(CONT_NUDGE_KEY, '1'); } catch (e) {} }
    }
    function maybeShowContinueNudge() {
      dismissContinueNudge(false);
      if (i !== 0 || locked || accountLocked || showingPaywall || gated(0)) return;
      try { if (localStorage.getItem(CONT_NUDGE_KEY) === '1') return; } catch (e) {}
      contNudgeTimer = setTimeout(function () {
        if (i !== 0 || locked || accountLocked || showingPaywall || !contBtn || contBtn.disabled) return;
        contBtn.classList.add('lm-cont-first-pulse');
        var bar = contBtn.parentNode;
        if (!bar || bar.querySelector('.lm-cont-tip')) return;
        var tip = document.createElement('div');
        tip.className = 'lm-cont-tip';
        tip.setAttribute('role', 'status');
        tip.innerHTML = '<span>Click <b>Continue</b> or press <kbd>&rarr;</kbd> to advance</span>';
        bar.appendChild(tip);
        requestAnimationFrame(function () { tip.classList.add('on'); });
      }, 1600);
    }

    function render() {
      if (accountLocked) { renderSignInWall(); return; }
      // While waiting on auth-hydrate for a stripped Pro page (token/hint exists),
      // keep stage quietly neutral so neither stale steps nor the Pro modal flashes.
      if (locked && gateHold && stripped) {
        teardownGate();
        stage.classList.add('lm-gate-checking');
        steps.forEach(function (s) { s.classList.remove('on'); });
        backBtn.disabled = true;
        contBtn.disabled = true;
        return;
      }
      stage.classList.remove('lm-gate-checking');
      // Gate v2: locked lessons never render content - EXCEPT expired 48h daily
      // email lessons, which let the learner play Steps 1-2 live before opening
      // the tailored inline Expired-Window Upgrade Modal at Step 3.
      if (locked && !gateHold && !dailyExpiredPreview) { renderProGate(); return; }
      if (dailyExpiredPreview && i >= PREVIEW_STEPS) {
        i = Math.max(0, PREVIEW_STEPS - 1);
      }
      teardownGate();
      /* The learner is looking at real lesson content: past the Pro gate and
         past the sign-in wall. rsSignal dedupes per session per path, so this
         fires once per lesson opened. /api/signal has always accepted
         lesson_start; nothing ever sent it, which is why activation had a
         numerator (lesson_complete) and no denominator. */
      rsSignal('lesson_start', courseId ? courseId + ':' + lessonOrder : curSlug);
      var sw = stage.querySelector('.lm-signin'); if (sw) sw.style.display = 'none';
      if (showingPaywall) { var p = stage.querySelector('.lm-paywall'); if (p) p.style.display = 'none'; showingPaywall = false; }
      var stepChanged = i !== lastRenderedStep;
      var moveDir = stepChanged ? navDir : 'none';
      var sweepPrev = stepChanged ? prevStepForSweep : -1;
      navDir = 'none';
      prevStepForSweep = -1;
      if (i > state.furthest) { state.furthest = i; save(); }
      var furthest = Math.max(state.furthest || 0, i);
      steps.forEach(function (s, k) {
        s.classList.toggle('on', k === i);
        if (stepChanged) s.classList.remove('lm-step-fwd', 'lm-step-back');
      });
      if (stepChanged && steps[i] && i !== completeStepIdx && !prefersReducedMotion()) {
        if (moveDir === 'fwd') {
          void steps[i].offsetWidth;
          steps[i].classList.add('lm-step-fwd');
        } else if (moveDir === 'back') {
          void steps[i].offsetWidth;
          steps[i].classList.add('lm-step-back');
        }
      }
      segEls.forEach(function (e, k) {
        var cls = k < i ? 'done' : (k === i ? 'cur' : (k <= furthest ? 'visited' : ''));
        if (e.hasAttribute('data-practice') && (state.passed[k] || (steps[k] && steps[k].classList.contains('passed')))) {
          cls = (cls ? cls + ' ' : '') + 'solved';
        }
        e.className = cls;
      });
      if (stepChanged && moveDir === 'fwd' && !prefersReducedMotion()) {
        if (sweepPrev >= 0 && segEls[sweepPrev]) {
          segEls[sweepPrev].classList.add('lm-seg-sweep');
          (function (el) { setTimeout(function () { el.classList.remove('lm-seg-sweep'); }, 420); })(segEls[sweepPrev]);
        }
        if (segEls[i]) {
          segEls[i].classList.add('lm-seg-enter');
          (function (el) { setTimeout(function () { el.classList.remove('lm-seg-enter'); }, 420); })(segEls[i]);
        }
      }
      curEl.textContent = i + 1;
      lastRenderedStep = i;
      if (i !== lastStepTracked) {
        lastStepTracked = i;
        try { if (typeof gtag === 'function') gtag('event', 'lesson_step_shown', { lesson: curSlug, step: i + 1, total: total }); } catch (e) {}
      }
      midEl.textContent = dailyExpiredPreview
        ? 'Free preview · Step ' + (i + 1) + ' of ' + Math.min(PREVIEW_STEPS, total)
        : (locked
          ? 'Preview · step ' + (i + 1) + ' of ' + total
          : 'Step ' + (i + 1) + ' of ' + total);
      backBtn.disabled = i === 0;
      var last = i === total - 1;
      contBtn.classList.remove('lm-nudge');
      contBtn.innerHTML = (dailyExpiredPreview && i >= PREVIEW_STEPS - 1)
        ? 'Reopen full lesson <span class="lm-cont-arrow" aria-hidden="true">&rarr;</span>'
        : (last
          ? (nextHref ? 'Next lesson <span class="lm-cont-arrow" aria-hidden="true">&rarr;</span>' : 'Finish &check;')
          : 'Continue <span class="lm-cont-arrow" aria-hidden="true">&rarr;</span>');
      contBtn.disabled = gated(i);
      clarityOnRender();
      renderDailyStrip();
      if (window.LessonWidgets) window.LessonWidgets.mountAll(steps[i]);
      if (stepChanged) {
        hintsAtStepStart = state.hints || 0;
        checkStepMilestone(i, false);
        stage.scrollTop = 0;
      }
      if (i === 0) maybeShowContinueNudge();
      else dismissContinueNudge(true);
      if (i === completeStepIdx) { if (courseId) markCourseLessonDone(curSlug); showCompleteActions(); }   // complete step = done + next-actions
    }

    function go(delta) {
      if (delta > 0) dismissContinueNudge(true);
      var target = i + delta;
      if (target < 0 || target >= total) {
        if (target >= total && i === total - 1 && nextHref) { location.href = nextHref; }
        return;
      }
      // Expired daily lesson preview: Steps 1-2 play cleanly, Step 3 opens inline Upgrade Modal.
      if (dailyExpiredPreview && target >= PREVIEW_STEPS) {
        openInlineUpgradeModal({ mode: 'daily-expired' });
        return;
      }
      // Gate v2 belt-and-suspenders: no stepping while locked, any direction.
      if (locked && !gateHold && !dailyExpiredPreview) { renderProGate(); return; }
      /* Passive friction signal: stepping BACK is attributed to the slide the
         learner returns to, not the one they left, because the thing they
         failed to absorb is on the destination. "Immediate" means they turned
         round inside 20 seconds; a Back after a long read is revision, not
         confusion, and counting it would bury the signal in normal browsing. */
      if (delta < 0 && target >= 0) {
        var leftAfter = clarityEnteredAt ? (Date.now() - clarityEnteredAt) : 0;
        if (leftAfter > 0 && leftAfter < 20000) {
          clarityBacktrack[target] = (clarityBacktrack[target] || 0) + 1;
        }
      }
      navDir = delta > 0 ? 'fwd' : (delta < 0 ? 'back' : 'none');
      prevStepForSweep = delta > 0 ? i : -1;
      if (delta > 0 && contBtn && !prefersReducedMotion()) {
        contBtn.classList.remove('lm-cont-go');
        void contBtn.offsetWidth;
        contBtn.classList.add('lm-cont-go');
        setTimeout(function () { contBtn.classList.remove('lm-cont-go'); }, 300);
      }
      i = target;
      render();
    }

    backBtn.addEventListener('click', function () {
      if (showingPaywall) { render(); return; }
      go(-1);
    });
    contBtn.addEventListener('click', function () { go(1); });

    /* ---- course rail (left playlist) + fullscreen ----
       The rail is built from /courses.json (fetched once). It lists the course's
       lessons in order with done ticks (from a per-course localStorage set that
       every lesson page shares) and Pro locks. If the fetch fails or there is no
       matching course, the rail stays empty (CSS hides it) and the player works
       exactly as before via the next/prev already in body.dataset. */
    function courseState() { try { return JSON.parse(localStorage.getItem(COURSE_KEY)) || {}; } catch (e) { return {}; } }
    function effectiveCourseDone() {
      if (dailyCtx.previewDone) return dailyCtx.previewDone;
      return (courseState().completed) || {};
    }
    function courseSave(s) { try { localStorage.setItem(COURSE_KEY, JSON.stringify(s)); } catch (e) {} }
    function markCourseLessonDone(slug) {
      if (!slug || dailyPreview) return;
      var s = courseState(); s.completed = s.completed || {};
      if (!s.completed[slug]) { s.completed[slug] = true; s.last = slug; courseSave(s); renderRail(); renderDailyStrip(); rsSignal('lesson_complete', courseId ? courseId + ':' + lessonOrder : slug); }
      /* Send the batched views rollup here as well as on pagehide: a learner
         who finishes and then clicks straight through to the next lesson can
         leave before pagehide fires reliably on some mobile browsers, and the
         flush guards itself against running twice. */
      try { clarityFlush('lesson_complete'); } catch (e) {}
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
    var CERT_SEAL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<circle cx="12" cy="9" r="5.5"/>' +
      '<path d="M9.6 9.1l1.6 1.6 3.3-3.3"/>' +
      '<path d="M8.8 13.7L7.4 21l4.6-2.3L16.6 21l-1.4-7.3"/>' +
    '</svg>';
    function hasMultiCourseSection(n) {
      return !!(trackIndex && trackIndex.sections && trackIndex.sections[n] && trackIndex.sections[n].courses && trackIndex.sections[n].courses.length > 1);
    }
    function railDailyShelf(done, pro) {
      if (pro || !dailyCtx.active || !dailyCtx.active.length) return '';
      var streakTxt = dailyCtx.streakDays > 0 ? '<span class="lm-rd-streak">Day ' + dailyCtx.streakDays + ' streak</span>' : '';
      var rows = dailyCtx.active.slice(0, 3).map(function (a) {
        var isCur = a.slug === curSlug;
        var isDone = !!done[a.slug];
        var tag = isDone
          ? '<span class="lm-rd-tag is-done" title="Completed · stays unlocked forever" aria-label="Completed"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>'
          : (a.always_open
              ? '<span class="lm-rd-tag">Open</span>'
              : '<span class="lm-rd-tag">' + esc(fmtDailyHours(a.closes_at)) + '</span>');
        var inner = '<span class="lm-rd-t">' + esc(a.title || a.slug) + '</span>' + tag;
        if (isCur) return '<div class="lm-rd-row current">' + inner + '</div>';
        return '<a class="lm-rd-row" href="/' + esc(a.slug) + '.html">' + inner + '</a>';
      }).join('');
      return '<div class="lm-rd-shelf">' +
        '<div class="lm-rd-head"><span class="lm-rd-hd">' + DS_MAIL_SVG + 'From your email</span>' + streakTxt + '</div>' +
        '<div class="lm-rd-list">' + rows + '</div>' +
      '</div>';
    }
    function railCertRow(course, done, pro) {
      if (!course || !course.lessons || !course.lessons.length) return '';
      var tot = course.lessons.length;
      var dn = course.lessons.filter(function (l) { return !!done[l.slug]; }).length;
      var allDone = dn >= tot;
      var sub = allDone
        ? (pro ? 'All ' + tot + ' done &middot; Claim certificate &rarr;' : 'All ' + tot + ' done &middot; Unlock with Pro &rarr;')
        : (dn + ' of ' + tot + ' done' + (pro ? '' : ' &middot; Included with Pro'));
      if (allDone && pro) {
        return '<a class="lm-rail-cert is-ready" href="/account-certificates.html">' +
          '<span class="lm-rc-seal">' + CERT_SEAL_SVG + '</span>' +
          '<span class="lm-rc-body"><b>Course Certificate</b><span>' + sub + '</span></span>' +
        '</a>';
      }
      return '<button type="button" class="lm-rail-cert' + (allDone ? ' is-ready' : '') + '" data-rail-cert-cta>' +
        '<span class="lm-rc-seal">' + CERT_SEAL_SVG + '</span>' +
        '<span class="lm-rc-body"><b>Course Certificate</b><span>' + sub + '</span></span>' +
      '</button>';
    }
    function railUpgradeFoot(pro) {
      if (pro) return '';
      return '<div class="lm-rail-upbar"><div class="lm-rail-upcard">' +
        '<div class="lm-rail-uptitle">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>' +
          '<span>Unlock the full track</span>' +
        '</div>' +
        '<p class="lm-rail-upsub">All lessons, graded practice &amp; certificate</p>' +
        '<a class="lm-rail-upcta" href="/pricing.html" data-rail-upgrade>Upgrade to Pro &rarr;</a>' +
      '</div></div>';
    }
    function railLessonRows(course, done, pro) {
      var h = '';
      (course.lessons || []).forEach(function (l) {
        var cur = l.slug === curSlug, isDone = !!done[l.slug];
        var dWin = !pro && dailyCtx.activeMap && dailyCtx.activeMap[l.slug];
        var lk = String(l.access || '').toLowerCase() === 'pro' && !pro && !dWin && !isDone;
        var soon = l.built === false;
        var cls = 'lm-rail-item' + (cur ? ' current' : '') + (isDone ? ' done' : '') + (dWin ? ' daily-open' : '') + (lk ? ' locked' : '') + (soon ? ' soon' : '');
        var mk = isDone ? '<span class="lm-rail-mk done">&#10003;</span>' : '<span class="lm-rail-mk">' + (l.order || '') + '</span>';
        var badge = soon
          ? '<span class="lm-rail-badge">soon</span>'
          : (dWin && !isDone
              ? '<span class="lm-rail-dtag" title="Open from daily email">' + (dWin.always_open ? 'open' : esc(fmtDailyHours(dWin.closes_at))) + '</span>'
              : (lk ? '<span class="lm-rail-lock" title="Pro lesson" aria-label="Pro lesson">' + RAIL_LOCK_SVG + '</span>' : ''));
        var inner = mk + '<span class="lm-rail-tx">' + esc(l.title) + '</span>' + badge;
        if (cur || soon) h += '<li><span class="' + cls + '"' + (cur ? ' aria-current="step"' : '') + '>' + inner + '</span></li>';
        else h += '<li><a class="' + cls + '" href="/' + esc(l.slug) + '.html">' + inner + '</a></li>';
      });
      return h;
    }
    function railUp(label) {
      return '<button type="button" class="lm-rail-up" data-rail-up>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 18 9 12 15 6"/></svg>' +
        '<span>' + esc(label) + '</span></button>';
    }
    function renderLessonsLevel(done, pro, hasUp) {
      var dn = railCourse.lessons.filter(function (l) { return done[l.slug]; }).length;
      var tot = Math.max(1, railCourse.lessons.length);
      var pct = Math.round((dn / tot) * 100);
      var rm = curRoadmap();
      var upLabel = hasMultiCourseSection(curSection)
        ? ((rm && rm.sectionLabel) || 'This section')
        : ((trackIndex && trackIndex.trackLabel) || (rm && rm.trackLabel) || 'All sections');
      var up = (hasUp && rm) ? railUp(upLabel) : '';
      return '<div class="lm-rail-scroll">' +
        railDailyShelf(done, pro) +
        '<div class="lm-rail-head">' + up +
          '<span class="lm-rail-title">' + esc(railCourse.title) + '</span>' +
          '<div class="lm-rail-meta">' +
            (rm && rm.section ? '<span>Course ' + (rm.section < 10 ? '0' : '') + esc(rm.section) + '</span>' : '<span>Course</span>') +
            '<span class="lm-rail-prog">' + dn + ' / ' + railCourse.lessons.length + ' done</span>' +
          '</div>' +
          '<div class="lm-rail-bar"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<ol class="lm-rail-list">' + railLessonRows(railCourse, done, pro) + '</ol>' +
        railCertRow(railCourse, done, pro) +
        '</div>' +
        railUpgradeFoot(pro);
    }
    function renderSectionLevel(done, pro) {
      var sec = trackIndex.sections[viewSection];
      if (!sec) return renderLessonsLevel(done, pro, true);
      var single = sec.courses.length === 1;
      var bodyHtml = '';
      if (single) {
        var c0 = sec.courses[0];
        var cdn0 = (c0.lessons || []).filter(function (l) { return done[l.slug]; }).length;
        var pct0 = Math.round((cdn0 / Math.max(1, (c0.lessons || []).length)) * 100);
        return '<div class="lm-rail-scroll">' +
          '<div class="lm-rail-head">' + railUp(trackIndex.trackLabel) +
            '<span class="lm-rail-title">' + esc(sec.label) + '</span>' +
            '<div class="lm-rail-meta"><span>Section ' + (sec.n < 10 ? '0' : '') + esc(sec.n) + '</span>' +
            '<span class="lm-rail-prog">' + cdn0 + ' / ' + (c0.lessons || []).length + ' done</span></div>' +
            '<div class="lm-rail-bar"><i style="width:' + pct0 + '%"></i></div>' +
          '</div>' +
          '<ol class="lm-rail-list">' + railLessonRows(c0, done, pro) + '</ol></div>' +
          railUpgradeFoot(pro);
      }
      var h = '<div class="lm-rail-scroll"><div class="lm-rail-head">' + railUp(trackIndex.trackLabel) +
        '<span class="lm-rail-eyebrow">Section ' + (sec.n < 10 ? '0' : '') + esc(sec.n) + '</span>' +
        '<span class="lm-rail-title">' + esc(sec.label) + '</span></div>';
      sec.courses.forEach(function (c) {
        var isCur = c.course_id === courseId;
        var cdn = (c.lessons || []).filter(function (l) { return done[l.slug]; }).length;
        bodyHtml += '<div class="lm-rail-course' + (isCur ? ' current' : '') + '">' +
          '<div class="lm-rail-csub">' + esc(c.title) + '<span>' + cdn + ' / ' + (c.lessons || []).length + '</span></div>' +
          '<ol class="lm-rail-list">' + railLessonRows(c, done, pro) + '</ol></div>';
      });
      return h + bodyHtml + '</div>' + railUpgradeFoot(pro);
    }
    function renderTrackLevel(done, pro) {
      var nums = sectionNums();
      var totalLes = nums.reduce(function (acc, n) {
        return acc + trackIndex.sections[n].courses.reduce(function (a, c) { return a + (c.lessons || []).length; }, 0);
      }, 0);
      var h = '<div class="lm-rail-scroll"><div class="lm-rail-head">' + railUp('Full track workspace') +
        '<span class="lm-rail-title">' + esc(trackIndex.trackLabel) + '</span>' +
        '<div class="lm-rail-meta"><span>' + nums.length + ' sections</span><span>' + totalLes + ' lessons</span></div>' +
        '</div><ol class="lm-rail-list">';
      nums.forEach(function (n) {
        var sec = trackIndex.sections[n], isCur = n === curSection;
        var nLes = sec.courses.reduce(function (a, c) { return a + (c.lessons || []).length; }, 0);
        h += '<li><button type="button" class="lm-rail-item lm-rail-secrow' + (isCur ? ' current' : '') + '" data-rail-section="' + esc(n) + '">' +
          '<span class="lm-rail-mk">' + (n < 10 ? '0' : '') + esc(n) + '</span>' +
          '<span class="lm-rail-tx">' + esc(sec.label) + '<span class="lm-rail-sub">' + nLes + ' lesson' + (nLes === 1 ? '' : 's') + '</span></span>' +
          '<svg class="lm-rail-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></button></li>';
      });
      return h + '</ol><a class="lm-rail-foot" href="' + roadmapTrackUrl(curRoadmap()) + '">Open ' + esc(trackIndex.trackLabel) + ' workspace &rarr;</a></div>' +
        railUpgradeFoot(pro);
    }
    function renderRail() {
      var rail = app.querySelector('.lm-rail');
      if (!rail || !railCourse || !railCourse.lessons) return;
      rail.classList.remove('is-reserved');
      app.classList.add('lm-has-rail');
      var done = effectiveCourseDone(), pro = dailyPreview ? false : (body.classList.contains('pro') || !!(passState && passState.active));
      var html;
      if (!curRoadmap() || !trackIndex) html = renderLessonsLevel(done, pro, false);
      else if (railLevel === 'track') html = renderTrackLevel(done, pro);
      else if (railLevel === 'section') html = renderSectionLevel(done, pro);
      else html = renderLessonsLevel(done, pro, true);
      if (rail.innerHTML !== html) rail.innerHTML = html;
    }
    function wireRail() {
      if (railWired) return;
      var rail = app.querySelector('.lm-rail'); if (!rail) return;
      railWired = true;
      rail.addEventListener('click', function (e) {
        if (e.target.closest('[data-rail-upgrade]')) {
          e.preventDefault();
          openInlineUpgradeModal({ mode: dailyCtx.state ? 'daily-upgrade' : 'course-upgrade' });
          return;
        }
        if (e.target.closest('[data-rail-cert-cta]')) {
          e.preventDefault();
          if (body.classList.contains('pro')) location.href = '/account-certificates.html';
          else openInlineUpgradeModal({ mode: 'cert-upgrade' });
          return;
        }
        if (e.target.closest('.lm-rail-up')) {
          e.preventDefault();
          if (railLevel === 'lessons') {
            if (hasMultiCourseSection(curSection)) { viewSection = curSection; railLevel = 'section'; }
            else { railLevel = 'track'; }
          } else if (railLevel === 'section') {
            railLevel = 'track';
          } else {
            location.href = roadmapTrackUrl(curRoadmap());
            return;
          }
          renderRail();
          return;
        }
        var sb = e.target.closest('[data-rail-section]');
        if (sb) {
          e.preventDefault();
          var targetSec = parseInt(sb.getAttribute('data-rail-section'), 10);
          viewSection = targetSec;
          if (targetSec === curSection && !hasMultiCourseSection(targetSec)) railLevel = 'lessons';
          else railLevel = 'section';
          renderRail();
        }
      });
    }
    var RAIL_CACHE_KEY = courseId ? ('rsc-rail-course:' + courseId) : '';
    function reserveCourseRail() {
      if (windowed || !courseId) return;
      var rail = app.querySelector('.lm-rail');
      if (!rail) return;
      app.classList.add('lm-has-rail');
      rail.classList.add('is-reserved');
      try {
        var raw = sessionStorage.getItem(RAIL_CACHE_KEY);
        if (raw) {
          var cached = JSON.parse(raw);
          if (cached && cached.course && cached.course.lessons) {
            railCourse = cached.course;
            if (!nextHref && railCourse.lessons) {
              for (var rci = 0; rci < railCourse.lessons.length - 1; rci++) {
                if (railCourse.lessons[rci].slug === curSlug && railCourse.lessons[rci + 1].built !== false) {
                  nextHref = '/' + railCourse.lessons[rci + 1].slug + '.html';
                  break;
                }
              }
            }
            trackIndex = cached.trackIndex || null;
            curSection = (railCourse.roadmap && railCourse.roadmap.section) || null;
            viewSection = curSection;
            wireRail();
            renderRail();
            renderCrumbs();
          }
        }
      } catch (e) {}
    }
    function buildRail() {
      if (windowed) { buildWindowRail(); return; }   // daily lessons have their own
      if (!courseId) return;
      fetch('/courses.json', { cache: 'default' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !data.courses) {
          var rail0 = app.querySelector('.lm-rail');
          if (rail0 && !railCourse) rail0.classList.remove('is-reserved');
          return;
        }
        allCourses = data.courses;
        for (var k = 0; k < allCourses.length; k++) { if (allCourses[k].course_id === courseId) { railCourse = allCourses[k]; break; } }
        if (!railCourse) {
          var rail1 = app.querySelector('.lm-rail');
          if (rail1) rail1.classList.remove('is-reserved');
          return;
        }
        trackIndex = buildTrackIndex();
        if (!nextHref && railCourse.lessons) {
          for (var rci2 = 0; rci2 < railCourse.lessons.length - 1; rci2++) {
            if (railCourse.lessons[rci2].slug === curSlug && railCourse.lessons[rci2 + 1].built !== false) {
              nextHref = '/' + railCourse.lessons[rci2 + 1].slug + '.html';
              break;
            }
          }
        }
        curSection = (railCourse.roadmap && railCourse.roadmap.section) || null;
        viewSection = curSection;
        try { sessionStorage.setItem(RAIL_CACHE_KEY, JSON.stringify({ course: railCourse, trackIndex: trackIndex })); } catch (e) {}
        var s = courseState(); s.last = curSlug; courseSave(s);
        wireRail();
        renderRail();
        renderCrumbs();
        fillGateFreeLink();
        hydrateDailyWindows();
        if (i === total - 1) showCompleteActions(true);   // refresh the card with progress if we're already on the end
      }).catch(function () {
        var railErr = app.querySelector('.lm-rail');
        if (railErr && !railCourse) railErr.classList.remove('is-reserved');
      });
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
    function roadmapTrackUrl(rm) { var p = rm && ROADMAP_PAGES[rm.track]; return p ? '/roadmap/v2/' + p + '.html' : '/roadmap/'; }
    function roadmapSectionUrl(rm) { var b = roadmapTrackUrl(rm); return (b !== '/roadmap/' && curSlug) ? b + '#' + curSlug : b; }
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
      if (state.redeemed) return 3;
      var t = state.elapsed_s || 0;
      var w = state.wrong || 0;
      var h = state.hints || 0;
      if (t <= targetSeconds && w <= 1 && h <= 1) return 3;
      if ((w + h) <= 3 || (w <= 1 && h <= 1)) return 2;
      return 1;
    }

    function findRedeemableBlock() {
      var keys = Object.keys(state.missedBlocks || {});
      for (var k = 0; k < keys.length; k++) {
        var parts = keys[k].split(':');
        var sIdx = parseInt(parts[0], 10);
        var bIdx = parseInt(parts[1], 10);
        var st = steps[sIdx];
        if (!st) continue;
        var all = Array.prototype.slice.call(st.querySelectorAll(INTERACTIVE_SEL));
        var blk = all[bIdx];
        if (blk && (blk.classList.contains('lesson-quiz') || blk.classList.contains('lesson-predict'))) {
          return { stepIdx: sIdx, block: blk, type: 'quiz' };
        }
      }
      if (keys.length) {
        var p0 = keys[0].split(':');
        return { stepIdx: parseInt(p0[0], 10) || 0, block: null, type: 'jump' };
      }
      return null;
    }

    function openRedeemModal() {
      var target = findRedeemableBlock();
      if (!target) {
        try { localStorage.removeItem(RESUME_KEY); } catch (e) {}
        location.reload();
        return;
      }
      if (target.type !== 'quiz' || !target.block) {
        i = Math.max(0, Math.min(target.stepIdx, total - 2));
        render();
        return;
      }
      var old = app.querySelector('.lm-redeem-bg');
      if (old) old.remove();
      var blk = target.block;
      var correctIdx = parseInt(blk.getAttribute('data-correct'), 10);
      var promptEl = blk.querySelector('.lesson-qprompt, .lesson-check-prompt, p');
      var promptTxt = promptEl ? promptEl.textContent.trim() : 'Answer cleanly to earn your 3rd star.';
      var optEls = Array.prototype.slice.call(blk.querySelectorAll('.lesson-opt'));
      var bg = document.createElement('div');
      bg.className = 'lm-redeem-bg';
      bg.setAttribute('role', 'dialog');
      bg.setAttribute('aria-modal', 'true');
      bg.innerHTML =
        '<div class="lm-redeem-sheet">' +
          '<h3>Retry for 3 stars</h3>' +
          '<p>Answer this missed check cleanly to upgrade your run to 3 stars and unlock the +15 XP mastery bonus.</p>' +
          '<div class="lm-redeem-q">' + esc(promptTxt) + '</div>' +
          '<div class="lm-redeem-opts">' +
            optEls.map(function (o) {
              var oi = o.getAttribute('data-i') || '';
              return '<button type="button" class="lm-redeem-opt" data-ri="' + esc(oi) + '">' + esc(o.textContent.trim()) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="lm-redeem-fb"></div>' +
          '<div class="lm-redeem-actions"><button type="button" class="lm-redeem-close">Close</button></div>' +
        '</div>';
      app.appendChild(bg);
      var fb = bg.querySelector('.lm-redeem-fb');
      bg.querySelector('.lm-redeem-close').addEventListener('click', function () { bg.remove(); });
      bg.addEventListener('click', function (ev) { if (ev.target === bg) bg.remove(); });
      bg.querySelectorAll('.lm-redeem-opt').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var chosen = parseInt(btn.getAttribute('data-ri'), 10);
          if (chosen === correctIdx) {
            btn.classList.add('correct');
            if (fb) { fb.className = 'lm-redeem-fb ok'; fb.textContent = 'Clean redemption. Upgrading to 3 stars + 15 XP...'; }
            state.redeemed = true;
            state.stars = 3;
            celebrated = false;
            save();
            lmSound.bullseye();
            setTimeout(function () {
              bg.remove();
              showCompleteActions(true);
            }, 620);
          } else {
            btn.classList.add('wrong');
            lmSound.miss();
            if (fb) { fb.className = 'lm-redeem-fb no'; fb.textContent = 'Not quite. Take another look and try again.'; }
          }
        });
      });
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

    /* ---- completion-actions studio card (zero eyebrows, dotted ledger, rank ruler, 5-smiley feedback) ---- */
    function resolveNextLessonTitle() {
      if (railCourse && railCourse.lessons && nextHref) {
        var nextSlug = nextHref.replace(/^\//, '').replace(/\.html?$/i, '').replace(/\/$/, '');
        for (var k = 0; k < railCourse.lessons.length; k++) {
          if (railCourse.lessons[k].slug === nextSlug) return railCourse.lessons[k].title || '';
        }
      }
      return '';
    }
    var SMILEY_SVGS = {
      1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M8.5 16.5c1-1.3 2.1-1.9 3.5-1.9s2.5.6 3.5 1.9"/></svg>',
      2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M9 15.8c1-.6 2-.8 3-.6s2 .4 3-.2"/></svg>',
      3: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><line x1="9" y1="15.2" x2="15" y2="15.2"/></svg>',
      4: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M8.5 14.3c.9 1.4 2.1 2.1 3.5 2.1s2.6-.7 3.5-2.1"/></svg>',
      5: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 10.2c.4-.8 1.2-.8 1.6 0"/><path d="M14.4 10.2c.4-.8 1.2-.8 1.6 0"/><path d="M7.8 13.8c.9 2.1 2.4 3.2 4.2 3.2s3.3-1.1 4.2-3.2z" fill="currentColor" fill-opacity=".16"/></svg>'
    };
    function showCompleteActions(forceRefresh) {
      var step = steps[completeStepIdx];
      if (!step) return;
      step.classList.add('lm-complete-only');
      var existing = step.querySelector('.lm-complete-wrap');
      if (existing && !forceRefresh) return;
      if (existing) existing.remove();
      nurtureCeremony(step);
      completeDailyQuest('finish');
      var stars = computeStars();
      if (stars === 3 && (state.flawXp || 0) === 0) {
        state.flawXp = 15;
        state.xp = (state.xp || 0) + 15;
        addXpCounters(15);
      }
      state.stars = Math.max(state.stars || 0, stars);
      save();
      updateHud(false);
      if (!forceRefresh || stars === 3) launchCelebration();
      lmSound.complete(stars);
      var mom = recordDailyMomentum(curSlug);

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
          var delay = 110 + (n - 1) * 150;
          return '<span class="lm-star' + mid + (lit ? ' lit' : '') + '" style="--d:' + delay + 'ms">' +
            starSvg +
            (lit ? '<span class="lm-star-ring" aria-hidden="true"></span>' : '') +
          '</span>';
        }).join('');
      var headline = stars === 3 ? 'Crisp Mastery' : (stars === 2 ? 'Solid Run' : 'Lesson Finished');
      var streakShow = Math.max(mom.streakDays || 1, dailyCtx.streakDays || 0);
      var baseXp = state.baseXp || 0;
      var precXp = state.precXp || 0;
      var questXp = state.questXp || 0;
      var flawXp = state.flawXp || 0;
      var finalXp = state.xp || (baseXp + precXp + questXp + flawXp);
      var xpBits = [];
      if (baseXp > 0) xpBits.push('+' + baseXp + ' checks');
      if (precXp > 0) xpBits.push('+' + precXp + ' precision');
      if (questXp > 0) xpBits.push('+' + questXp + ' quests');
      if (flawXp > 0) xpBits.push('+' + flawXp + ' mastery');
      var xpBreakdownHtml = xpBits.length
        ? '<div class="lm-xp-inline">' + esc(xpBits.join(' \u00b7 ')) + '</div>'
        : '';

      var subHtmlParts = [
        '<span class="is-xp"><b>+' + finalXp + ' XP</b></span>',
        '<span><b>' + esc(fmtTime(state.elapsed_s)) + '</b></span>',
        '<span class="is-streak"><b>Day ' + streakShow + '</b> streak</span>'
      ];
      if (!state.redeemed && (state.wrong || 0) > 0) {
        subHtmlParts.splice(2, 0, '<span><b>' + state.wrong + '</b> ' + (state.wrong === 1 ? 'miss' : 'misses') + '</span>');
      }
      var subHtml = subHtmlParts.join('<i class="lm-sub-sep" aria-hidden="true"></i>');

      var hasRedeem = stars < 3 && !state.redeemed && !!findRedeemableBlock();
      var redeemBtnHtml = hasRedeem
        ? '<button type="button" class="lm-redeem-inline">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
            'Retry missed check for 3 stars &rarr;</button>'
        : '';

      var totXp = getTotalXp();
      var rk = rankForXp(totXp);
      var span = Math.max(1, rk.next - rk.min);
      var rpct = rk.name === 'Fellow' ? 100 : Math.min(100, Math.round(((totXp - rk.min) / span) * 100));
      var tierNames = ['Apprentice', 'Analyst', 'Modeler', 'Statistician', 'Fellow'];
      var courseCountLabel = '', certProgHtml = '', certCompleteHtml = '', courseFinishedAll = false;
      var isProUserNow = dailyPreview ? false : (body.classList.contains('pro') || !!(passState && passState.active));
      if (railCourse && railCourse.lessons && railCourse.lessons.length) {
        var doneC = effectiveCourseDone();
        var dn = railCourse.lessons.filter(function (l) { return doneC[l.slug]; }).length;
        var totC = railCourse.lessons.length;
        var leftC = Math.max(0, totC - dn);
        courseCountLabel = dn + ' of ' + totC + ' done';
        var segsHtml = '';
        for (var si = 0; si < totC; si++) {
          segsHtml += '<i' + (si < dn ? ' class="on"' : '') + '></i>';
        }
        if (leftC === 0) {
          courseFinishedAll = true;
          certCompleteHtml =
            '<div class="lm-cert-prog is-complete">' +
              '<span class="lm-cp-seal">' + CERT_SEAL_SVG + '</span>' +
              '<div class="lm-cp-body">' +
                '<div class="lm-cp-title">' + esc(railCourse.title || courseTitle) + ' complete</div>' +
                '<div class="lm-cp-meta">All ' + totC + ' lessons finished &middot; ' +
                  (isProUserNow ? 'Your verified certificate is ready' : 'Verified LinkedIn certificate included with Pro') +
                '</div>' +
              '</div>' +
              (isProUserNow
                ? '<a class="lm-cp-btn" href="/account-certificates.html">Claim certificate &rarr;</a>'
                : '<button type="button" class="lm-cp-btn" data-comp-cert-cta>Unlock &amp; claim &rarr;</button>') +
            '</div>';
        } else {
          certProgHtml =
            '<div class="lm-cert-prog is-cell">' +
              '<div class="lm-cp-body">' +
                '<div class="lm-cp-top">' +
                  '<span class="lm-cp-title">' + CERT_SEAL_SVG + 'Course Certificate</span>' +
                  '<span class="lm-cp-frac">' + dn + ' of ' + totC + '</span>' +
                '</div>' +
                '<div class="lm-cp-segs" aria-hidden="true">' + segsHtml + '</div>' +
                '<div class="lm-cp-foot-note">' + leftC + ' ' + (leftC === 1 ? 'lesson' : 'lessons') + ' to earn certificate</div>' +
              '</div>' +
            '</div>';
        }
      }

      var nextInfo = { title: '', isPro: false };
      if (nextHref && railCourse && railCourse.lessons) {
        var nextSlug2 = nextHref.replace(/^.*\//, '').replace(/\.html.*$/, '');
        for (var k2 = 0; k2 < railCourse.lessons.length; k2++) {
          if (railCourse.lessons[k2].slug === nextSlug2) {
            nextInfo.title = railCourse.lessons[k2].title || '';
            var nextInDaily = dailyCtx.activeMap && dailyCtx.activeMap[nextSlug2];
            nextInfo.isPro = String(railCourse.lessons[k2].access || '').toLowerCase() === 'pro' && !isProUserNow && !nextInDaily;
            break;
          }
        }
      }
      var nextTitle = nextInfo.title || resolveNextLessonTitle() || (nextHref ? 'Continue ' + courseTitle : 'Return to ' + exitLabel());
      var nextTitleHtml = esc(nextTitle);
      var nextMeta = nextInfo.isPro
        ? (dailyCtx.state ? 'Up next \u00b7 Unlock now or wait for email' : 'Up next \u00b7 Unlock to continue')
        : (nextHref
          ? (mom.todayCount === 1 ? 'Up next \u00b7 Make it a 2-lesson day' : 'Up next \u00b7 ' + mom.todayCount + ' finished today')
          : (mom.todayCount + ' lesson' + (mom.todayCount === 1 ? '' : 's') + ' finished today'));
      var primary = nextHref
        ? (nextInfo.isPro
          ? '<button type="button" class="lm-ca-next is-pro-next" data-binge-unlock="' + esc(nextTitle) + '"><span class="lm-ca-lock" aria-hidden="true">' + RAIL_LOCK_SVG + '</span>Unlock next lesson &rarr;</button>'
          : '<a class="lm-ca-next" href="' + esc(nextHref) + '">Next lesson &rarr;</a>')
        : '<a class="lm-ca-next" href="' + esc(exitTarget()) + '">Finish &check;</a>';

      var ciDone = getGlobalCompletedInfo();
      var doneTotal = Math.max(1, ciDone.count);
      var saveNextEnc = encodeURIComponent(location.pathname + location.search);
      var saveSrcEnc = encodeURIComponent(location.pathname);
      var saveStripHtml = (signedIn || !!dailyCtx.state)
        ? ''
        : '<div class="lm-save-strip">' +
            '<div class="lm-save-copy">' +
              '<b>Save your ' + totXp + ' XP &amp; Day ' + mom.streakDays + ' streak</b>' +
              '<span>Your ' + doneTotal + (doneTotal === 1 ? ' completed lesson' : ' completed lessons') + ' and XP sync automatically when you sign in. Free forever.</span>' +
            '</div>' +
            '<form class="lm-save-form" novalidate>' +
              '<input type="email" class="lm-save-email" autocomplete="email" placeholder="you@example.com" aria-label="Email address" required>' +
              '<button type="submit" class="lm-save-btn">Save free &rarr;</button>' +
            '</form>' +
            '<div class="lm-save-alt"><a href="/signin.html?next=' + saveNextEnc + '&src=' + saveSrcEnc + '&trig=save-xp">Or continue with Google / GitHub</a></div>' +
          '</div>';

      var faces = [
        { v: 1, label: 'Confusing' },
        { v: 2, label: 'Tricky' },
        { v: 3, label: 'Okay' },
        { v: 4, label: 'Clear' },
        { v: 5, label: 'Loved it' }
      ];
      var savedFb = state.feedback || null;
      var facesHtml = faces.map(function (f) {
        var on = savedFb && savedFb.rating === f.v ? ' on' : '';
        return '<button type="button" class="lm-fb-face' + on + '" data-rating="' + f.v + '" aria-label="' + f.label + '">' +
          '<span class="lm-fb-em">' + SMILEY_SVGS[f.v] + '</span><span class="lm-fb-lbl">' + f.label + '</span></button>';
      }).join('');

      var wrap = document.createElement('div');
      wrap.className = 'lm-complete-wrap';
      wrap.innerHTML =
        '<div class="lm-complete-actions">' +
          '<div class="lm-comp-top">' +
            '<div class="lm-stars-stage">' +
              '<div class="lm-stars-halo" aria-hidden="true"></div>' +
              '<div class="lm-stars-row" aria-label="' + stars + ' out of 3 stars">' + starRow + '</div>' +
            '</div>' +
            '<div class="lm-stars-head">' + esc(headline) + '</div>' +
            '<div class="lm-stars-sub">' + subHtml + '</div>' +
            xpBreakdownHtml +
            redeemBtnHtml +
          '</div>' +
          certCompleteHtml +
          '<div class="lm-prog-grid' + (certProgHtml ? ' has-cert' : '') + '">' +
            '<div class="lm-rank-sec">' +
              '<div class="lm-rank-top"><b>' + esc(rk.name) + '</b><span>' +
                (rk.name === 'Fellow' ? 'Top rank' : Math.max(0, rk.next - totXp) + ' XP to ' + esc(rk.nextName)) +
              '</span></div>' +
              '<div class="lm-rank-track"><div class="lm-rank-fill"></div></div>' +
              (certProgHtml
                ? '<div class="lm-rank-tiers"><span class="cur">' + esc(rk.name) + '</span><span>' + (rk.name === 'Fellow' ? 'Master' : esc(rk.nextName)) + '</span></div>'
                : '<div class="lm-rank-tiers">' + tierNames.map(function (tn) {
                    return '<span' + (tn === rk.name ? ' class="cur"' : '') + '>' + tn + '</span>';
                  }).join('') + '</div>') +
            '</div>' +
            certProgHtml +
          '</div>' +
          saveStripHtml +
          (courseFinishedAll
            ? '<div class="lm-comp-foot is-quiet">' +
                '<span class="lm-next-quiet-lbl">Continue your track</span>' +
                (nextHref
                  ? (nextInfo.isPro
                    ? '<button type="button" class="lm-next-quiet-link" data-binge-unlock="' + esc(nextTitle) + '">' + esc(nextTitle) + ' &rarr;</button>'
                    : '<a class="lm-next-quiet-link" href="' + esc(nextHref) + '">' + esc(nextTitle) + ' &rarr;</a>')
                  : '<a class="lm-next-quiet-link" href="' + esc(exitTarget()) + '">Back to ' + esc(exitLabel()) + ' &rarr;</a>') +
              '</div>'
            : '<div class="lm-comp-foot">' +
                '<div class="lm-next-info"><div class="lm-next-t">' + nextTitleHtml + '</div><div class="lm-next-m">' + esc(nextMeta) + '</div></div>' +
                primary +
              '</div>') +
        '</div>' +
        '<div class="lm-fb-card">' +
          '<div class="lm-fb-bar">' +
            '<div class="lm-fb-title">How clear was this lesson?</div>' +
            '<div class="lm-fb-row">' + facesHtml + '</div>' +
          '</div>' +
          '<div class="lm-fb-note-wrap"' + (savedFb ? '' : ' hidden') + '>' +
            '<input type="text" class="lm-fb-note" maxlength="160" placeholder="Add a quick note (optional)" value="' + esc((savedFb && savedFb.note) || '') + '">' +
            '<button type="button" class="lm-fb-send">' + (savedFb && savedFb.sent ? 'Saved' : 'Send') + '</button>' +
          '</div>' +
          '<div class="lm-fb-thanks"' + (savedFb && savedFb.sent ? '' : ' hidden') + '>Thanks for the feedback.</div>' +
        '</div>' +
        '<div class="lm-ca-util">' +
          '<button type="button" class="lm-ca-replay">' + (stars === 3 ? 'Replay lesson' : 'Replay for 3 stars') + '</button>' +
          '<span class="lm-ca-util-dot" aria-hidden="true"></span>' +
          '<button type="button" class="lm-ca-review">Review steps</button>' +
          '<span class="lm-ca-util-dot" aria-hidden="true"></span>' +
          '<a class="lm-ca-back" href="' + esc(exitTarget()) + '">&larr; ' + esc(exitLabel()) + '</a>' +
        '</div>';
      step.appendChild(wrap);

      var card = wrap.querySelector('.lm-complete-actions');
      var rows = Array.prototype.slice.call(wrap.querySelectorAll('.lm-ledger-row'));
      if (prefersReducedMotion()) {
        rows.forEach(function (r) { r.classList.add('show'); });
        var rf0 = wrap.querySelector('.lm-rank-fill');
        if (rf0) rf0.style.width = rpct + '%';
      } else {
        rows.forEach(function (r, idx) {
          setTimeout(function () {
            r.classList.add('show');
            lmSound.tick(idx);
          }, 180 + idx * 165);
        });
        setTimeout(function () {
          var rf = wrap.querySelector('.lm-rank-fill');
          if (rf) rf.style.width = rpct + '%';
        }, 360);
      }

      var rdm = wrap.querySelector('.lm-redeem-inline');
      if (rdm) rdm.addEventListener('click', openRedeemModal);
      var bingeBtn = wrap.querySelector('[data-binge-unlock]');
      if (bingeBtn) bingeBtn.addEventListener('click', function () {
        openInlineUpgradeModal({ mode: 'binge-next', nextTitle: bingeBtn.getAttribute('data-binge-unlock') || '' });
      });
      var compCertBtn = wrap.querySelector('[data-comp-cert-cta]');
      if (compCertBtn) compCertBtn.addEventListener('click', function () {
        openInlineUpgradeModal({ mode: 'cert-upgrade' });
      });
      var saveForm = wrap.querySelector('.lm-save-form');
      if (saveForm) saveForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var emInp = saveForm.querySelector('.lm-save-email');
        navigateToSignin('save-xp', (emInp && emInp.value || '').trim());
      });
      var rv = wrap.querySelector('.lm-ca-review');
      if (rv) rv.addEventListener('click', function () { i = 0; render(); });
      var rp = wrap.querySelector('.lm-ca-replay');
      if (rp) rp.addEventListener('click', startFreshReplay);

      var pickedRating = savedFb ? savedFb.rating : 0;
      var faceBtns = Array.prototype.slice.call(wrap.querySelectorAll('.lm-fb-face'));
      var noteWrap = wrap.querySelector('.lm-fb-note-wrap');
      var noteInp = wrap.querySelector('.lm-fb-note');
      var sendBtn = wrap.querySelector('.lm-fb-send');
      var thanks = wrap.querySelector('.lm-fb-thanks');
      faceBtns.forEach(function (fbBtn) {
        fbBtn.addEventListener('click', function () {
          pickedRating = parseInt(fbBtn.getAttribute('data-rating'), 10);
          faceBtns.forEach(function (b) { b.classList.toggle('on', b === fbBtn); });
          if (noteWrap) noteWrap.hidden = false;
          state.feedback = { rating: pickedRating, note: (noteInp && noteInp.value) || '', sent: false };
          save();
          lmSound.checkOk(1);
          showMilestoneToast('Rating saved \u00b7 thank you');
          if (sendBtn) sendBtn.textContent = 'Send note';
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
              '<button type="button" style="flex:none;background:#0F3F2A;color:#fff;border:0;border-radius:8px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer">Claim your certificate</button>';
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
                      '<a href="' + esc(x.j.verify_url) + '" style="flex:none;background:#0F3F2A;color:#fff;border-radius:8px;padding:10px 18px;font-weight:700;text-decoration:none">View your certificate &rarr;</a>';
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
      if (card.querySelector('.lm-ca-pro') || card.querySelector('.lm-cert-prog')) return;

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
    else reserveCourseRail();        // synchronously reserve/hydrate course rail before removing lm-boot (zero layout shift!)
    buildRail();
    updateHud(false);
    // auth-hydrate stamps body.pro after its /api/me call returns, which can
    // land after the rail has drawn. Repaint once so a Pro member never sees a
    // countdown they have paid to be rid of. Windowed lessons only.
    if (windowed) {
      document.addEventListener('auth-hydrated', function () { if (winShelf) winRender(); });
      setTimeout(function () { if (winShelf) winRender(); }, 1200);
    }

    // Live timer: ticks once per second while lesson is active and tab is visible.
    setInterval(function () {
      if (document.hidden || locked || accountLocked || i >= completeStepIdx) return;
      state.elapsed_s = (state.elapsed_s || 0) + 1;
      if (timerEl) timerEl.textContent = fmtTime(state.elapsed_s);
      timerTicks += 1;
      if (timerTicks % 5 === 0) save();
    }, 1000);

    // If resuming into a locked region, clamp to the preview.
    if (locked && i >= PREVIEW_STEPS) i = PREVIEW_STEPS - 1;
    render();
    document.documentElement.classList.remove('lm-boot');   // overlay built + first step shown: reveal without flashing the raw document
    // Catch-up if auth-hydrate.js already finished /api/me before lesson-mode.js booted.
    if (window.__auth && window.__auth.isHydrated && window.__auth.isHydrated()) {
      onAuthHydrated(window.__auth.getLastMe());
    } else if (stripped && body.classList.contains('pro')) {
      reloadForFullPageOnce();
    }
    if (API && API.token && API.token()) hydrateSolved();
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
})();
