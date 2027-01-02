/* learn-kit.js: what /dashboard.html and the practice hubs share. Sign-in and
   requests, the XP level of a track, the XP bar in the top bar, and the
   questions read back out of finished lessons. The daily goal and its dial are
   www/daily-goal.js.

   LEVELS BELONG TO A TRACK. Level n of a track holds as much XP as the graded
   checks in its nth course, so finishing the lessons always takes you up, and
   practice XP is a second way to the same place. Nothing here is stored: a
   level is worked out from courses.json and play.track_xp every time. */
(() => {
  'use strict';
  const K = (window.RSKit = {});
  const esc = (K.esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'));
  const fmt = (K.fmt = (n) => Math.round(n || 0).toLocaleString('en-US'));
  K.plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many || one + 's'}`;
  const pct = (K.pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((100 * a) / b))) : 0));
  K.href = (slug) => '/' + slug + '.html';

  /* ---------- requests ---------- */
  K.token = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!/^sb-.*-auth-token$/.test(k)) continue;
        const p = JSON.parse(localStorage.getItem(k));
        if (p && typeof p.access_token === 'string') return p.access_token;
        if (Array.isArray(p) && typeof p[0] === 'string') return p[0];
      }
    } catch (e) { /* storage blocked: treated as signed out */ }
    return null;
  };
  const stale = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 < Date.now() + 3e4; } catch (e) { return false; } };
  /* A session older than an hour carries an expired token. auth-hydrate.js
     renews it on every page, so wait for that rather than bounce a signed-in
     learner through the sign-in page. */
  K.fresh = () => {
    const t = K.token();
    if (!t || !stale(t)) return Promise.resolve(t);
    /* The first auth-hydrated can still carry the old token, so look at the
       token itself. No token after that event means they are signed out. */
    return new Promise((ok) => {
      const end = Date.now() + 6000, look = (ev) => { const n = K.token(); if (n ? stale(n) && Date.now() < end : !ev && Date.now() < end) return; clearInterval(id); document.removeEventListener('auth-hydrated', look); ok(n); };
      const id = setInterval(() => look(), 150); document.addEventListener('auth-hydrated', look);
    });
  };
  const answer = (path) => (r) => {
    if (r.status === 401) throw Object.assign(new Error('401'), { signedOut: true });
    if (!r.ok) throw new Error(path + ' ' + r.status);
    return r.json();
  };
  K.api = (path) => fetch(path, { credentials: 'same-origin', headers: { Authorization: 'Bearer ' + K.token() } }).then(answer(path));
  K.post = (path, body) => fetch(path, { method: 'POST', headers: { Authorization: 'Bearer ' + K.token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(answer(path));
  /* Six seconds at most: one paint means a stalled request would hold up the
     whole page, and nothing optional is worth that. */
  K.soft = (url, opts, ms) => fetch(url, { ...opts, signal: AbortSignal.timeout ? AbortSignal.timeout(ms || 6000) : undefined }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  K.sig = (s, m) => {
    try { fetch('/api/signal', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + K.token() }, body: JSON.stringify({ s, p: location.pathname, m: String(m || '').slice(0, 190), a: localStorage.getItem('rsc-aid') || '' }) }).catch(() => {}); } catch (e) { /* never in the way */ }
  };

  /* For the ?demo= pages: the sets played, this week so far, and nine minutes today. */
  K.sampleSets = { 'l1-1': 3, 'l1-2': 2, 'l1-3': 3, 'l1-4': 3, 'l1-5': 2, 'l1-7': 1, 'l1-8': 2, 'l1-check': 2, 'l2-1': 2, 'l2-2': 3, 'g-draw-0': 3, 'g-draw-1': 2, 'g-match-0': 3, 'g-parts-0': 3, 'g-parts-1': 1, 'g-speed-0': 2, 'mock-1': 2 };
  K.sampleDays = () => {
    const days = [], now = new Date(), k = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    [552, 1020, 900, 984, 610, 930, 960].forEach((secs, i) => { const d = new Date(now); d.setDate(now.getDate() - i); days.push({ day: k(d), secs, target: 900, met: secs >= 900 }); });
    return { goal: 15, days };
  };

  /* ---------- a track's courses and its level ---------- */
  K.courses = (cs, key) => cs.courses.filter((c) => c.roadmap && c.roadmap.track === key)
    .sort((a, b) => a.roadmap.section - b.roadmap.section || String(a.curriculum_id).localeCompare(String(b.curriculum_id), undefined, { numeric: true }));
  K.level = (xp, sizes) => {
    let n = 0, into = xp || 0;
    while (n < sizes.length && into >= sizes[n]) into -= sizes[n++];
    const top = n >= sizes.length;
    return { n: Math.min(n + 1, sizes.length), of: sizes.length, top, into: top ? sizes[n - 1] : into, need: top ? sizes[n - 1] : sizes[n], xp: xp || 0 };
  };
  K.emblem = (n, size, color, ring) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2.500 43.500 13.800v20.400L24 45.500 4.500 34.200V13.800z" fill="${color || '#1f7a55'}" stroke="${ring || 'rgba(0,0,0,.22)'}" stroke-width="2.200"/><path d="M24 8.500 38.400 16.800v14.400L24 39.500 9.600 31.200V16.800z" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.200"/><text x="24" y="30" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-size="${String(n).length > 1 ? 15 : 18}" font-weight="800" fill="#fff">${n}</text></svg>`;

  /* The bar in the top bar: which level, how far in, and where the rest is. */
  K.navBar = (el, o) => {
    const lv = o.lv, left = lv.need - lv.into;
    el.innerHTML = `<button type="button" class="xpb" data-xp aria-expanded="false" aria-label="Level ${lv.n} in ${esc(o.name)}: ${fmt(lv.into)} of ${fmt(lv.need)} XP">${K.emblem(lv.n, 34, '#1f7a55', '#e3bb5f')}<span class="xpt"><b>Level ${lv.n}</b><small>${lv.top ? 'Top level' : `${fmt(lv.into)} / ${fmt(lv.need)} XP`}</small></span><span class="xpl"><i style="width:${pct(lv.into, lv.need)}%"></i></span></button>
      <div class="pop xppop" id="kit-xp" role="dialog" aria-label="Your level" hidden><h3>${lv.top ? 'You reached the top level' : `${fmt(left)} XP to level ${lv.n + 1}`}</h3><p class="sub">Level ${lv.n} of ${lv.of} in ${esc(o.name)}</p>${o.ways.map((w) => `<a class="way" href="${esc(w.url)}">${w.pic}<span><b>${esc(w.name)}</b><small>${esc(w.line)}</small></span>${w.xp ? `<em>${esc(w.xp)}</em>` : ''}</a>`).join('')}</div>`;
  };

  /* ---------- questions from finished lessons ----------
     Spaced: right answers push the lesson out 3, 7, 16, 35, then 90 days, a
     wrong one brings it back tomorrow. The question is read from the lesson
     page itself, so there is no second question bank to maintain. */
  K.GAPS = [3, 7, 16, 35, 90];
  K.loadPage = (slug) => fetch(K.href(slug), { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => new DOMParser().parseFromString(t, 'text/html'));
  /* done and recall come from learner_state; can(slug) says it has a question. */
  K.due = (done, recall, can) => {
    const now = Date.now() / 1000, seen = recall || {};
    return Object.keys(done).filter((s) => (done[s] || seen[s]) && can(s)).map((s) => ({ s, at: seen[s] ? seen[s][1] : done[s] + 2 * 86400 })).filter((x) => x.at <= now).sort((a, b) => a.at - b.at).map((x) => x.s);
  };
  K.nextRecall = (row, ok) => {
    const b = ok ? Math.min(K.GAPS.length - 1, row[0] + (row[1] ? 1 : 0)) : 0;
    return [b, Math.floor(Date.now() / 1000 + (ok ? K.GAPS[b] : 1) * 86400), row[2] + 1];
  };
  function plain(el) {      // keep code, drop everything else
    const walk = (n) => (n.nodeType === 3 ? esc(n.nodeValue) : n.nodeName === 'CODE' ? `<code>${esc(n.textContent)}</code>` : [...n.childNodes].map(walk).join(''));
    return el ? walk(el).trim() : '';
  }
  K.readQuiz = (doc) => [...doc.querySelectorAll('.lesson-step')].map((s) => {
    const q = s.querySelector('.lesson-quiz[data-correct]');
    if (!q || s.querySelectorAll('.lesson-quiz').length > 1) return null;
    const ps = [...s.querySelectorAll('p')].filter((p) => !q.contains(p)), hasPic = [...s.querySelectorAll('svg[viewBox],img,pre,table,[data-widget-type]')].some((e) => !q.contains(e));
    const h = s.querySelector('h2'), text = ps.map(plain).join(' '), opts = [...q.querySelectorAll('.lesson-opt')].map((o) => ({ i: o.dataset.i, t: plain(o.querySelector('.lesson-opt-tx')) }));
    if (hasPic || opts.length < 2 || text.length > 520 || /\\\(|\$\$/.test(s.textContent)) return null;
    const head = plain(h).replace(/^(Quick check|Check|Your turn|Quiz)[:,]?\s*/i, ''), tidy = (e) => plain(q.querySelector(e)).replace(/^(Right|Correct|Yes|Exactly|Not quite|No)[.,!]\s*/i, '');
    return { q: text || head, opts, ok: q.dataset.correct, yes: tidy('.lesson-qfb-ok'), no: tidy('.lesson-qfb-no') };
  }).filter((x) => x && x.q.length > 24);

  /* ---------- the games' names, and a picture for each: the same hand as course-art.js ---------- */
  K.NAMES = { parts: 'Pull It Apart', odd: 'Odd Point Out', steady: 'Hold Steady', updown: 'Next Move', match: 'Echo Match', shift: 'Break Point', draw: 'Beat Last Year', gap: 'Missing Months', judge: 'Closest Call', band: 'Safe Range', shop: 'Stock the Shelves', tune: 'Trend Tuner', alpha: 'Find the Alpha', boxcox: 'Even the Swings', name: 'Name That Model', residuals: 'Leftover Clues', lag: 'Follow the Leader', leak: 'No Peeking', order: 'Step by Step', finish: 'Finish the Line', talk: 'Interview Room', speed: 'Sixty Seconds', memory: 'Flashback' };
  const P = { a: '#146b48', b: '#dc9115', c: '#b7dac7', h: '#a6cbb8', bg: '#e6f2eb', w: '#fff', p: '#f7dd9f' };
  const wave = (n, f) => Array.from({ length: n }, (_, i) => [14 + (132 * i) / (n - 1), f(i, i / (n - 1))]);
  const ln = (pts, col, w, x) => `<path d="M${pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
  const dot = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#fff" stroke-width="1.800"/>`;
  const box = (x, y, w, h, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="${on ? P.b : P.h}" stroke-width="${on ? 2.6 : 1.200}"/>`;
  const sea = (i, t) => 60 - 22 * t - 13 * Math.sin(i * 0.9);
  const slide = (y, x, on) => `<rect x="18" y="${y - 2.5}" width="124" height="5" rx="2.500" fill="${P.c}"/><rect x="18" y="${y - 2.5}" width="${x - 18}" height="5" rx="2.500" fill="${P.a}"/><circle cx="${x}" cy="${y}" r="7.500" fill="${on ? P.b : '#fff'}" stroke="${on ? '#fff' : P.a}" stroke-width="2.400"/>`;
  const cols = (x, y, a, w, c) => a.map((v, i) => `<rect x="${(x + i * w * 1.6).toFixed(1)}" y="${Math.min(y, y - v).toFixed(1)}" width="${w}" height="${Math.abs(v).toFixed(1)}" rx="1" fill="${c ? c(i) : P.a}"/>`).join('');
  const man = (x, y, c, k) => `<circle cx="${x}" cy="${y}" r="${9 * (k || 1)}" fill="#e9b98f"/><path d="M${x - 17 * (k || 1)} ${y + 32 * (k || 1)}c0-13 7-19 17-19s17 6 17 19z" fill="${c}" transform="translate(0 ${-1 * (k || 1)})"/>`;
  const PIC = {
    parts: () => ln(wave(28, (i, t) => 27 - 12 * t - 7 * Math.sin(i * 1.15)), P.a, 2.600) + box(14, 44, 62, 46) + box(84, 44, 62, 46, 1) + ln([[22, 80], [68, 54]], P.a, 3) + ln(Array.from({ length: 20 }, (_, i) => [91 + i * 2.5, 67 - 12 * Math.sin(i * 0.68)]), P.b, 3),
    gap: () => { const w = wave(30, (i, t) => 58 - 14 * t - 16 * Math.sin(i * 0.85)); return `<rect x="62" y="12" width="40" height="76" rx="4" fill="${P.p}" opacity=".75"/>` + ln(w.slice(0, 11), P.a, 2.800) + ln(w.slice(19), P.a, 2.800) + ln(w.slice(10, 20), P.b, 3, 'stroke-dasharray="1 5.500"'); },
    tune: () => wave(14, (i, t) => 44 - 18 * t - 9 * Math.sin(i * 0.9) + (i % 3 - 1) * 2.4).map((q) => dot(q[0].toFixed(1), q[1].toFixed(1), 3.400, P.a)).join('') + ln(wave(40, (i, t) => 44 - 18 * t - 9 * Math.sin(i * 0.3)), P.b, 2.800) + slide(70, 96, 1) + slide(88, 54),
    alpha: () => { const r = [30, 44, 24, 38, 20, 46, 33, 52, 41, 58, 40, 55, 36, 49, 30, 44, 26, 40]; let l = 34; return ln(r.map((v, i) => [14 + i * 7.76, v]), P.c, 2.400) + ln(r.map((v, i) => [14 + i * 7.76, (l += 0.28 * (v - l))]), P.b, 3.400) + slide(80, 62, 1); },
    updown: () => ln(wave(15, (i) => 56 - 15 * Math.sin(i * 0.8)).map((q) => [q[0] * 0.66 + 4, q[1]]), P.a, 2.800) + `<circle cx="99" cy="71" r="4.500" fill="${P.a}"/><path d="M128 14l17 20h-10v14h-14V34h-10z" fill="${P.b}"/><path d="M128 88l17-20h-10V54h-14v14h-10z" fill="${P.c}"/>`,
    judge: () => [0, 1, 2].map((k) => { const y0 = 8 + k * 29; return box(28, y0, 118, 25, k === 1) + ln(Array.from({ length: 22 }, (_, i) => [34 + i * 5, y0 + 12.5 - 7 * Math.sin(i * 0.6)]), P.a, 2.200) + ln(Array.from({ length: 22 }, (_, i) => [34 + i * 5, y0 + 12.5 - (k === 1 ? 6 : k ? 1 : 7) * Math.sin(i * 0.6 - (k === 0 ? 1.1 : 0.12))]), P.b, 2.200); }).join('') + `<path d="M8 50l6 6 9-12" fill="none" stroke="${P.b}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    residuals: () => ln([[12, 46], [148, 46]], P.h, 2) + [8, -12, 5, 17, -6, -15, 9, 2, -9, 20, -4, 11, -18, 6, -8, 13].map((v, i) => `<path d="M${17 + i * 8.4} 46V${46 - v}" stroke="${P.c}" stroke-width="2"/>` + dot((17 + i * 8.4).toFixed(1), 46 - v, 3.700, i === 9 ? P.b : P.a)).join('') + cols(44, 90, [15, 9, 5, 3, 2, 12, 3, 2], 5, (i) => (i === 5 ? P.b : P.a)),
    lag: () => { const f = (i) => 13 * Math.sin(i * 0.42) + 5 * Math.sin(i * 1.1); return ln(wave(36, (i) => 30 - f(i)), P.b, 3) + ln(wave(36, (i) => 72 - f(i - 7)), P.a, 3) + `<path d="M${14 + 4 * 3.77} 12v76M${14 + 11 * 3.77} 12v76" stroke="${P.h}" stroke-width="1.600" stroke-dasharray="4 4"/><path d="M31 51h20m-6-5 6 5-6 5" fill="none" stroke="${P.b}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; },
    name: () => box(12, 14, 64, 48) + box(84, 14, 64, 48) + ln([[18, 52], [70, 52]], P.h, 1.600) + ln([[90, 52], [142, 52]], P.h, 1.600) + cols(20, 52, [31, 24, 18, 13, 9, 6], 5.200) + cols(92, 52, [31, 3, -4, 3, 2, -3], 5.200, (i) => (i ? P.c : P.b)) + `<rect x="48" y="70" width="64" height="20" rx="4" fill="${P.a}"/><rect x="58" y="77.500" width="44" height="5" rx="2" fill="${P.p}"/>`,
    leak: () => [0, 1, 2, 3].map((r) => Array.from({ length: 9 }, (_, i) => { const e = 2 + r + 1, bad = r === 2 && i === 1, c = bad ? P.b : i < e ? P.a : i < e + 2 ? P.b : '#fff'; return `<rect x="${14 + i * 14.9}" y="${11 + r * 20.5}" width="12.500" height="16" rx="3" fill="${c}"${c === '#fff' ? ` stroke="${P.h}"` : ''}/>`; }).join('')).join('') + `<circle cx="35" cy="60" r="15" fill="none" stroke="${P.b}" stroke-width="3.400"/><path d="M46 71l11 12" stroke="${P.b}" stroke-width="5" stroke-linecap="round"/>`,
    shop: () => `<rect x="30" y="42" width="100" height="48" rx="3" fill="#fff" stroke="${P.a}" stroke-width="2.600"/>` + [0, 1, 2, 3, 4].map((k) => `<path d="M${24 + k * 22.4} 16h22.400v20a11.200 9 0 0 1-22.400 0z" fill="${k % 2 ? '#fff' : P.b}" stroke="${P.b}" stroke-width="1.400"/>`).join('') + `<rect x="41" y="56" width="32" height="34" fill="${P.a}"/><rect x="82" y="56" width="38" height="22" rx="2" fill="${P.p}"/>` + [88, 99, 110].map((x) => `<ellipse cx="${x + 2}" cy="74" rx="5.500" ry="4" fill="${P.b}"/>`).join(''),
    boxcox: () => ln(wave(40, (i, t) => 42 - 22 * t * t - (2 + 13 * t) * Math.sin(i * 0.95)).map((q) => [q[0] * 0.46 + 4, q[1] + 10]), P.a, 2.400) + `<path d="M74 50h13m-5-5 5 5-5 5" fill="none" stroke="${P.b}" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>` + ln(wave(40, (i, t) => 62 - 26 * t - 8 * Math.sin(i * 0.95)).map((q) => [q[0] * 0.43 + 88, q[1]]), P.b, 2.600),
    finish: () => `<rect x="14" y="12" width="132" height="52" rx="6" fill="#0f2b20"/>` + [[24, 24, 30, P.c], [30, 42, 18, '#57b98a']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="2" fill="${c}"/>`).join('') + `<rect x="54" y="35" width="46" height="20" rx="4" fill="none" stroke="${P.b}" stroke-width="2.400" stroke-dasharray="5 4"/><rect x="106" y="42" width="26" height="6" rx="2" fill="${P.c}"/><rect x="54" y="72" width="46" height="20" rx="4" fill="${P.b}"/><rect x="64" y="79" width="26" height="6" rx="2" fill="#fff"/><path d="M77 69V59m-4 4 4-4 4 4" fill="none" stroke="${P.b}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
    check: () => `<path d="M26 92V12" stroke="${P.a}" stroke-width="5" stroke-linecap="round"/><path d="M29 14h74l-14 19 14 19H29z" fill="${P.b}"/><path d="M44 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + ln([[14, 92], [60, 92], [86, 76], [112, 80], [146, 58]], P.a, 3.400) + dot(146, 58, 5, P.a),
    'mock-1': () => `<rect x="88" y="10" width="44" height="80" rx="7" fill="#0f2b20"/><rect x="93" y="18" width="34" height="58" rx="2" fill="${P.p}"/><circle cx="110" cy="83" r="3" fill="${P.c}"/><g transform="translate(0 2)">${man(110, 42, P.a, 0.86)}</g><path d="M18 18h50a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H42L31 63V52H18a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill="#fff" stroke="${P.b}" stroke-width="2.600"/><rect x="22" y="28" width="42" height="5" rx="2" fill="${P.c}"/><rect x="22" y="39" width="26" height="5" rx="2" fill="${P.c}"/>`,
    'mock-2': () => `<rect x="14" y="10" width="96" height="58" rx="4" fill="#fff" stroke="${P.a}" stroke-width="2.800"/>` + ln(Array.from({ length: 18 }, (_, i) => [23 + i * 3.4, 46 - i * 0.7 - 7 * Math.sin(i * 0.95)]), P.a, 2.600) + ln(Array.from({ length: 6 }, (_, i) => [81 + i * 4, 34 - i * 1.6 - 5 * Math.sin(i * 0.95 + 4)]), P.b, 2.800, 'stroke-dasharray="1 5"') + `<path d="M34 68l-7 22M90 68l7 22" stroke="${P.h}" stroke-width="3.400" stroke-linecap="round"/><path d="M112 66 96 48" stroke="#e9b98f" stroke-width="5" stroke-linecap="round"/>` + man(128, 48, P.b, 1.1),
    'mock-3': () => man(36, 30, P.a) + man(80, 24, P.b) + man(124, 30, '#57b98a') + `<path d="M8 62h144l-7 11H15z" fill="${P.a}"/><path d="M26 73v18M134 73v18" stroke="${P.a}" stroke-width="5" stroke-linecap="round"/>` + [26, 70, 114].map((x) => `<rect x="${x}" y="54" width="20" height="9" rx="1.500" fill="#fff" stroke="${P.h}"/>`).join(''),
    draw: () => { const w = wave(26, sea); return `<rect x="96" y="12" width="52" height="76" rx="4" fill="${P.p}" opacity=".7"/>` + ln(w.slice(0, 17), P.a, 2.800) + ln(w.slice(16).map((p, i) => [p[0], p[1] - i * 0.7]), P.b, 3, 'stroke-dasharray="1 5.500"') + `<g transform="translate(140 24) rotate(38)"><rect x="-4" y="-26" width="8" height="22" rx="1.500" fill="${P.b}"/><path d="M-4-4h8L0 5z" fill="#fff" stroke="${P.b}" stroke-width="1.200"/></g>`; },
    match: () => ln(wave(30, (i) => 27 - 11 * Math.sin(i * 1.05)), P.a, 2.600) + [0, 1, 2].map((k) => box(16 + k * 45, 50, 38, 38, k === 1) + [0, 1, 2, 3, 4, 5].map((j) => { const v = k === 0 ? 15 * Math.pow(0.6, j) : k === 1 ? 14 * Math.cos(j * 1.05) : 4 - (j % 2) * 7, y = 69; return `<rect x="${21 + k * 45 + j * 5}" y="${Math.min(y, y - v).toFixed(1)}" width="3" height="${Math.abs(v).toFixed(1)}" fill="${k === 1 ? P.b : P.a}"/>`; }).join('')).join(''),
    shift: () => { const j = (i) => 4 * Math.sin(i * 2.3) + 3 * Math.cos(i * 1.7); return ln(wave(34, (i) => (i < 19 ? 68 : 34) + j(i)), P.a, 2.600) + ln([[88, 12], [88, 88]], P.b, 3); },
    odd: () => { const w = wave(27, (i) => 50 - 20 * Math.sin(i * 0.95)); w[16][1] = 78; return ln(w, P.a, 2.600) + `<circle cx="${w[16][0].toFixed(1)}" cy="78" r="11" fill="${P.p}"/>` + dot(w[16][0].toFixed(1), 78, 5.500, P.b); },
    steady: () => [[(i, t) => 34 - 22 * t + 3 * Math.sin(i * 2), 0], [(i) => 22 + 7 * Math.sin(i * 2.4) * Math.cos(i * 1.3), 1], [(i, t) => 22 + 15 * t * Math.sin(i * 1.9), 0], [(i, t) => 22 + (t > 0.5 ? -10 : 10) + 2 * Math.sin(i * 2.2), 0]].map(([f, on], k) => { const x = 14 + (k % 2) * 68, y = 9 + (k > 1 ? 43 : 0); return box(x, y, 62, 38, on) + ln(Array.from({ length: 18 }, (_, i) => [x + 6 + i * 2.95, y - 3 + f(i, i / 17)]), on ? P.b : P.a, 2.200); }).join(''),
    band: () => { const w = wave(24, (i) => 50 + 9 * Math.sin(i * 2.1) * Math.cos(i * 0.7)); return `<rect x="92" y="26" width="56" height="48" fill="${P.p}"/>` + ln([[92, 26], [148, 26]], P.b, 2.400) + ln([[92, 74], [148, 74]], P.b, 2.400) + ln(w.slice(0, 15), P.a, 2.600) + [[101, 44], [109, 61], [117, 36], [125, 55], [133, 84], [141, 47]].map((p) => dot(p[0], p[1], 3.800, P.a)).join(''); },
    speed: () => `<circle cx="80" cy="53" r="33" fill="#fff" stroke="${P.a}" stroke-width="4.500"/><path d="M80 53V20a33 33 0 0 1 28.600 49.500z" fill="${P.p}"/><rect x="74" y="8" width="12" height="9" rx="2" fill="${P.a}"/>` + ln([[80, 53], [80, 31]], P.b, 4) + ln([[80, 53], [95, 61]], P.a, 4) + `<circle cx="80" cy="53" r="4" fill="${P.a}"/>`,
    order: () => [0, 1, 2, 3].map((k) => box(30, 8 + k * 22, 112, 17, k === 1) + `<circle cx="17" cy="${16.5 + k * 22}" r="7.500" fill="${k === 1 ? P.b : P.a}"/><text x="17" y="${20 + k * 22}" text-anchor="middle" font-family="Inter Tight,sans-serif" font-weight="800" font-size="10" fill="#fff">${k + 1}</text><rect x="38" y="${14 + k * 22}" width="${[70, 88, 56, 78][k]}" height="5" rx="2" fill="${k === 1 ? P.b : P.c}"/>`).join(''),
    talk: () => `<path d="M18 14h84a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H44L30 68V56H18a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#fff" stroke="${P.a}" stroke-width="2.600"/><rect x="24" y="26" width="70" height="5" rx="2" fill="${P.c}"/><rect x="24" y="38" width="46" height="5" rx="2" fill="${P.c}"/><path d="M142 46H78a6 6 0 0 0-6 6v20a6 6 0 0 0 6 6h42l12 11V78h10a6 6 0 0 0 6-6V52a6 6 0 0 0-6-6z" fill="${P.p}" stroke="${P.b}" stroke-width="2.600"/><path d="M100 62l7 7 14-14" fill="none" stroke="${P.b}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    memory: () => `<g fill="#fff" stroke-width="2"><rect x="50" y="14" width="76" height="54" rx="6" stroke="${P.h}" transform="rotate(9 88 41)"/><rect x="42" y="20" width="76" height="54" rx="6" stroke="${P.a}" transform="rotate(3 80 47)"/><rect x="34" y="28" width="78" height="56" rx="6" stroke="${P.b}" stroke-width="2.800"/></g><rect x="45" y="41" width="54" height="5.500" rx="2" fill="${P.c}"/><rect x="45" y="53" width="38" height="5.500" rx="2" fill="${P.c}"/><circle cx="96" cy="69" r="7" fill="${P.b}"/>`,
    mail: () => `<path d="M22 46 80 8l58 38v44a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5z" fill="${P.a}"/><rect x="34" y="18" width="92" height="62" rx="5" fill="#fff" stroke="${P.h}" stroke-width="1.400"/>` + ln(Array.from({ length: 22 }, (_, i) => [43 + i * 3.5, 48 - i * 0.55 - 9 * Math.sin(i * 0.72)]), P.b, 3) + `<path d="M22 47l58 31 58-31v43a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5z" fill="${P.c}"/><path d="M24 93l44-21M136 93 92 72" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>`,
    code: () => `<rect x="20" y="12" width="120" height="76" rx="6" fill="#0f2b20"/><circle cx="30" cy="21" r="2.500" fill="${P.b}"/><circle cx="38" cy="21" r="2.500" fill="${P.c}"/>` + [[30, 34, 34, P.p], [68, 34, 40, P.c], [38, 46, 52, '#57b98a'], [38, 58, 30, '#57b98a'], [72, 58, 44, P.c], [30, 70, 22, P.p]].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="5.500" rx="2" fill="${c}"/>`).join('')
  };
  K.pic = (id) => `<svg class="art" viewBox="0 0 160 100" aria-hidden="true">${PIC[id]()}</svg>`;

  /* A picture of what one lesson is about, read off its title. The first match
     wins: a name from PIC above, else a course cover. No match: its own course. */
  const ABOUT = [[/forecast distribution|prediction interval/i, 'band'], [/residual|ljung/i, 'residuals'], [/leak/i, 'leak'], [/rolling.origin/i, 'ts-toolbox'], [/accuracy|\bMASE\b|LOO and WAIC|compare bayesian/i, 'judge'], [/box.cox/i, 'boxcox'], [/stationar|unit root/i, 'steady'], [/outlier|anomal|cook.s distance|one point/i, 'odd'], [/changepoint|segmented|breakpoint/i, 'res-model-strategy'],
    [/missing values/i, 'gap'], [/smoothing|holt/i, 'alpha'], [/lagged|transfer function|arimax|external predictor/i, 'lag'], [/benchmark|naive/i, 'draw'], [/whole distribution|expected value/i, 'shop'], [/auto.?arima/i, 'tune'], [/\bACF\b/, 'ts-arima'], [/cointegration/i, 'ts-multivariate'], [/interview/i, 'talk'],
    [/p-value|test statistic/i, 't-test'], [/credible|confidence interval|coverage|actually cover/i, 'res-inference'], [/collinear/i, 'da-joins'], [/interaction/i, 'ds-reg-glm-expert'], [/assumption/i, 'res-linear-models'], [/autocorrelated errors|durbin/i, 'ts-regression'], [/heterosced|heterosked|robust/i, 'ds-regression'], [/logistic|odds ratio/i, 'res-glm'],
    [/poisson|binomial|count data/i, 'pds-trust'], [/prior|bayes. theorem|conditional prob/i, 'res-bayes'], [/posterior predictive/i, 'ds-uncertainty'], [/hierarchical|pooling|random (intercept|slope)/i, 'res-mixed'], [/central limit|law of large|averages go normal/i, 'res-probability'], [/which distribution|permutation|bayesian t-test/i, 'ds-robustness-drift'], [/bootstrap|likelihood/i, 'res-estimation'], [/power analysis|sample size/i, 'pds-design'],
    [/practical significance|effect size|equivalence/i, 'pds-heterogeneity'], [/which (statistical )?test|nonparametric|chi.square/i, 'res-test-selection'], [/anova|tukey|post.hoc|kruskal|mann.whitney|welch/i, 'res-anova'], [/fisher/i, 'res-design'], [/\bPCA\b|factor analysis/i, 'res-multivariate'], [/cluster/i, 'ds-unsupervised']];
  K.art = (title, course, o) => { const hit = ABOUT.find((x) => x[0].test(title)), id = hit ? hit[1] : course; return PIC[id] ? K.pic(id) : RSArt.svg(id, o); };

  /* ---------- what every page here opens with: one thing to do, and today ---------- */
  K.feature = (o) => `<section class="card feat${o.rail ? ' has' : ''}" aria-label="${esc(o.label)}">${o.rail || ''}<div class="pane"><div class="ft"><h2>${o.title}</h2>${o.line == null ? '' : `<p id="ft-line">${o.line}</p>`}<div class="act" id="dh-act">${o.act}</div></div><span class="fa" id="ft-art">${o.art}</span>${o.foot ? `<div class="ff">${o.foot}</div>` : ''}</div></section>`;
  K.segs = (n, cls) => `<span class="segs" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${cls(i)}"></i>`).join('')}</span>`;
  K.today = (a, b, foot) => `<section class="card status" aria-label="Today and this week"><div class="dayrow">${a}${RSDaily.dial()}${b}</div><ol id="dh-wk" aria-label="This week, day by day"></ol>${foot || ''}</section>`;

  /* ---------- the sets of a practice hub, in order, and the one to play next ---------- */
  K.sets = (levels) => levels.flatMap((L, i) => [...L.sets.filter((s) => s[2] !== 'r').map((s) => ({ id: s[0], game: s[2], name: K.NAMES[s[2]], level: i })), { id: L.check[0], game: 'check', name: `Level ${i + 1} checkpoint`, level: i }]);
  K.nextSet = (levels, got, after) => { const all = K.sets(levels), from = after ? all.findIndex((x) => x.id === after) + 1 : 0, l = all.slice(from).concat(all.slice(0, from)); return l.find((x) => !got[x.id]) || l.find((x) => got[x.id] < 3) || null; };
})();
