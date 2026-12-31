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

  /* For the ?demo= pages: this week so far, and nine minutes today. */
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

  /* ---------- a picture for each game: the same hand as course-art.js ---------- */
  const P = { a: '#146b48', b: '#dc9115', c: '#b7dac7', h: '#a6cbb8', bg: '#e6f2eb', w: '#fff', p: '#f7dd9f' };
  const wave = (n, f) => Array.from({ length: n }, (_, i) => [14 + (132 * i) / (n - 1), f(i, i / (n - 1))]);
  const ln = (pts, col, w, x) => `<path d="M${pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x || ''}/>`;
  const dot = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#fff" stroke-width="1.800"/>`;
  const box = (x, y, w, h, on) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="${on ? P.b : P.h}" stroke-width="${on ? 2.6 : 1.200}"/>`;
  const sea = (i, t) => 60 - 22 * t - 13 * Math.sin(i * 0.9);
  const PIC = {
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
    code: () => `<rect x="20" y="12" width="120" height="76" rx="6" fill="#0f2b20"/><circle cx="30" cy="21" r="2.500" fill="${P.b}"/><circle cx="38" cy="21" r="2.500" fill="${P.c}"/>` + [[30, 34, 34, P.p], [68, 34, 40, P.c], [38, 46, 52, '#57b98a'], [38, 58, 30, '#57b98a'], [72, 58, 44, P.c], [30, 70, 22, P.p]].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="5.500" rx="2" fill="${c}"/>`).join('')
  };
  K.pic = (id) => `<svg class="art" viewBox="0 0 160 100" aria-hidden="true">${PIC[id]()}</svg>`;
})();
