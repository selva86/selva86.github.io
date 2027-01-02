/* play.js: a track's practice hub (/time-series-practice.html for Forecaster).

   The page: the next set and today's goal, five levels from easy to expert
   with the one they are on open, then everything that can be played any time. The levels, the mock
   interviews and the question bank are www/play/<track>.json; the games
   themselves are www/play-games.js.

   A SET is a short run of rounds with a name and up to three stars: all right
   is three, 80% two, 60% one. Level sets are called l1-1, a game played on its
   own g-<game>-<level>, a mock interview mock-1. Nothing is locked.

   Rounds are graded here and priced on the server (functions/_lib/play.ts).
   RSGames.pay only previews that price. */
(() => {
  'use strict';
  const K = window.RSKit, G = window.RSGames, { esc, fmt, plural, href } = K, { GAMES, IDS, pay, shuffle, pick } = G, $ = (id) => document.getElementById(id);
  const HUB = document.body.dataset.track, demo = new URLSearchParams(location.search).get('demo');
  const TIER = ['Easy', 'Medium', 'Hard', 'Expert'], KIND = [['see', 'Patterns'], ['make', 'Forecasts'], ['model', 'Models'], ['know', 'Know-how']];
  let B = null, S = null, me = null, courses = [], sizes = [], lessons = {}, run = null, cur = null, state = 'off', menu = null, show = '', opened = null, lastLevel = -1;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const svg = (d, c) => `<svg class="i ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = { ok: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), down: svg('<path d="M6 9l6 6 6-6"/>'), right: svg('<path d="M9 6l6 6-6 6"/>'), fire: svg('<path d="M12.600 2c.6 3.700 5.900 6.200 5.900 11.800A6.500 6.500 0 0 1 5.500 14c0-2.600 1.300-4.300 2.700-5.800.3 1.600 1 2.600 2 3.100C9.900 8 10.500 4.400 12.600 2z"/>', 'f'), play: svg('<path d="M7 4l13 8-13 8z"/>', 'f'), x: svg('<path d="M18 6 6 18M6 6l12 12"/>'), star: svg('<path d="M12 2.600l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.500l-5.900 3.100 1.200-6.500L2.500 9.500l6.600-.900z"/>', 'f'), on: svg('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), off: svg('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'), tip: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.800 10.700c.7.600 1.100 1.400 1.200 2.300h5.200c.1-.9.500-1.700 1.200-2.300A6 6 0 0 0 12 3z"/>'), clock: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>') };

  /* ---------- what is done ---------- */
  const rec = (id) => { let g = S.play.games.find((x) => x.track === HUB && x.game === id); if (!g) S.play.games.push((g = { track: HUB, game: id, rounds: 0, right: 0, asked: 0, best: 0 })); return g; };
  const got = (set) => S.sets[set] || 0, solo = (id, d) => `g-${id}-${d}`;
  /* The level to play a game at: the first one without two stars yet. */
  const fit = (id) => { const d = [0, 1, 2, 3].find((k) => got(solo(id, k)) < 2); return d == null ? 3 : d; };
  const due = () => K.due(S.done, S.state.recall, (s) => lessons[s] && (lessons[s].steps || '').includes('q') && !S.skip.has(s));
  const level = () => K.level(S.play.track_xp[HUB], sizes);
  const starsOf = (right, n) => (right >= n ? 3 : right >= 0.8 * n ? 2 : right >= 0.6 * n ? 1 : 0), needs = (k, n) => range(n + 1, (i) => i).find((i) => starsOf(i, n) >= k);
  const stars = (k, of) => `<span class="rate" role="img" aria-label="${k} of 3 stars">${range(3, (i) => `<i class="${i < k ? 'on' : of != null && i < of ? 'can' : ''}">${I.star}</i>`).join('')}</span>`;
  const solvedIn = (hub, sec) => ((S.play.parts || {})[hub] || {})[sec] || 0;

  /* Every way to start a run, by name. */
  const CHECK_XP = (i) => 10 + 5 * i;
  function find(id) {
    for (let i = 0; i < B.levels.length; i++) {
      const L = B.levels[i], s = L.sets.find((x) => x[0] === id);
      if (s) return s[2] === 'r' ? null : { id, name: GAMES[s[2]].name, where: `Level ${i + 1}: ${s[1]}`, line: s[1], d: s[3], list: range(s[4], () => [s[2], s[3]]) };
      if (L.check[0] === id) return { id, name: `Level ${i + 1} checkpoint`, where: L.n, line: `${L.check[1].length} rounds in ${L.check[3]} minutes`, d: L.check[2], list: L.check[1].map((g) => [g, L.check[2]]), mins: L.check[3], bonus: CHECK_XP(i), level: i };
    }
    const m = B.mocks.find((x) => x[0] === id); if (m) return { id, name: m[1], where: 'Mock interview', d: Math.max(...m[4].map((x) => x[1])), list: m[4] };
    const g = /^g-([a-z]+)-([0-3])$/.exec(id); if (g && GAMES[g[1]]) return one(g[1], +g[2]);
    return null;
  }
  const one = (id, d) => ({ id: id === 'memory' ? null : solo(id, d), name: GAMES[id].name, where: id === 'memory' ? '' : TIER[d], solo: id, d, list: range(GAMES[id].self ? 1 : id === 'memory' ? Math.min(6, due().length) : 6, () => [id, d]) });
  const mix = () => { const ids = shuffle(IDS.filter((i) => i !== 'memory' && !GAMES[i].self)).sort((a, b) => rec(a).rounds - rec(b).rounds).slice(0, 6); return { id: null, mix: 1, name: 'Surprise Mix', where: 'A bit of everything', line: 'You have three stars on every set. Keep them sharp.', list: shuffle([...ids, 'talk', due().length ? 'memory' : 'finish']).map((i) => [i, i === 'memory' ? 0 : fit(i)]) }; };
  const next = (after) => { const x = K.nextSet(B.levels, S.sets, after); return x && x.id; };

  /* ---------- sound: off until they ask for it ---------- */
  let snd = false, ac = null; try { snd = localStorage.getItem('rs-play-sound') === '1'; } catch (e) { /* off */ }
  function tone(list) {
    if (!snd) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); list.forEach(([f, at, len]) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02); }); } catch (e) { /* silent */ }
  }
  const beep = (ok) => tone(ok ? [[587, 0, 0.12], [880, 0.09, 0.2]] : [[220, 0, 0.22]]), cheer = () => tone([[523, 0, 0.16], [659, 0.1, 0.16], [784, 0.2, 0.16], [1047, 0.3, 0.4]]);

  /* ---------- the stage: one set from start to stars ---------- */
  /* The bank, without repeats until every question of that level has come up. */
  function draw1(bank, d) {
    const k = `rs-play-${HUB}-${bank}-${d}`, pool = range(B[bank].length, (i) => i).filter((i) => B[bank][i].d === d); let left = [];
    try { left = (JSON.parse(localStorage.getItem(k)) || []).filter((i) => pool.includes(i)); } catch (e) { /* start over */ }
    if (!left.length) left = shuffle(pool); const i = left.pop(); try { localStorage.setItem(k, JSON.stringify(left)); } catch (e) { /* repeats are fine */ } return B[bank][i];
  }
  function open() { if (!$('stage').open) { $('stage').showModal(); document.documentElement.style.overflow = 'hidden'; } }
  function begin(r) {
    run = { ...r, at: 0, res: [], xp: 0, combo: 0, long: 0, lv: level().n, wait: [], left: r.mins ? r.mins * 60 : 0 }; menu = null; RSDaily.run(true); open(); round_();
    K.sig('dash_click', 'play:' + (r.id || r.solo || 'mix'));
  }
  const right = () => run.res.filter((x) => x.ok).length;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function top() {
    const r = run || {}, id = menu ? menu.id : r.solo || (r.at < r.list.length ? r.list[r.at][0] : r.bonus ? 'check' : B.mocks.some((m) => m[0] === r.id) ? r.id : r.list[0][0]);
    $('st-who').innerHTML = `<span class="tile">${K.pic(id)}</span><span><b>${esc(menu ? GAMES[id].name : r.name)}</b>${menu || !r.where ? '' : `<small>${esc(r.where)}</small>`}</span>`;
    $('st-segs').innerHTML = run && run.list.length > 1 ? run.list.map((_, i) => `<i class="${run.res[i] ? (run.res[i].ok ? 'd' : 'x') : i === run.at ? 'n' : ''}"></i>`).join('') : '';
    $('st-xp').innerHTML = run ? `${run.left && state !== 'end' ? `<span class="clk${run.left < 45 ? ' low' : ''}">${I.clock}<b>${mmss(run.left)}</b></span>` : ''}<b>${fmt(run.xp)} XP</b>` : '';
    $('st-snd').innerHTML = snd ? I.on : I.off; $('st-snd').setAttribute('aria-pressed', snd); $('st-snd').setAttribute('aria-label', snd ? 'Sound on' : 'Sound off');
  }
  const today = () => `<section class="tdy"><div><h3>Today</h3><small id="st-day"></small></div><span class="bar"><i id="st-bar"></i></span></section>`;
  const secs = () => (RSDaily.now ? RSDaily.now() : RSDaily.secs);
  function clock() { const s = secs(), t = RSDaily.target, e = $('st-day'); if (!e) return; e.textContent = s >= t ? 'Goal reached' : `${mmss(s)} of ${mmss(t)}`; $('st-bar').style.width = K.pct(s, t) + '%'; }
  const lesson = (slug, line) => { const l = lessons[slug]; return l ? `<a class="mis" href="${href(slug)}" target="_blank" rel="noopener">${RSArt.svg(l.cid, { sm: 1 })}<span><b>${esc(l.short || l.title)}</b><small>${line || plural(l.min || 15, 'minute')}</small></span></a>` : ''; };
  const learn = (slug) => { const l = lesson(slug); return l && `<section class="lrn"><h3>Learn this</h3>${l}</section>`; };
  /* Beside the board: the score, how it works, a hint, and where to learn it. */
  function side() {
    const [id] = run.list[run.at], g = GAMES[id], n = run.list.length, ok = right(), lost = run.res.length - ok, live = run.live;
    const aim = g.self && n === 1 ? '' : `<div class="aim">${stars(starsOf(ok, n), starsOf(n - lost, n))}<small>${starsOf(n - lost, n) ? `${needs(starsOf(n - lost, n), n)} right for ${['', 'one star', 'two stars', 'three stars'][starsOf(n - lost, n)]}` : 'No stars left in this set'}</small></div>`;
    $('st-side').innerHTML = `<section class="scr"><div class="nums"><span><b>${live ? live[0] : ok}</b>Right</span><span><b>${live ? live[1] - live[0] : lost}</b>Wrong</span><span><b>${live ? live[2] : run.combo}</b>In a row</span></div>${aim}</section>
      <section class="how"><h3>How to play</h3><ol>${g.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>${cur && cur.hint && state === 'ask' ? `<button type="button" class="btn line" id="st-hint">${I.tip}Hint</button><p class="ht" id="st-tip" role="status" hidden></p>` : ''}</section>
      ${learn((cur && cur.learn) || g.learn)}${today()}`;
    clock();
  }
  function foot(html, btn, cls) { const f = $('st-foot'); f.className = 'sfoot ' + (cls || ''); f.innerHTML = `<div class="say" role="status">${html || ''}</div>${btn || ''}`; }
  const api = {
    ready: (v) => { const b = $('st-go'); if (b && state === 'ask') b.disabled = !v; }, q: draw1, all: (k) => B[k], beep,
    mark: (i, r, row) => { if (!run) return; run.live = [r, i, row]; side(); },
    finish: (r) => settle(r),
    recall(box, opts) {
      const slug = due()[0], l = lessons[slug]; if (!slug) return Promise.reject(new Error('nothing due'));
      return K.loadPage(slug).then((doc) => {
        const qs = K.readQuiz(doc); if (!qs.length) { S.skip.add(slug); throw new Error('no question in ' + slug); }
        const row = (S.state.recall || {})[slug] || [0, 0, 0], z = qs[row[2] % qs.length], done = opts(z.opts.map((o) => `<span>${o.t}</span>`), z.opts.findIndex((o) => o.i === z.ok));
        return { h: z.q, raw: 1, sub: `From ${esc(l.short || l.title)}`, learn: slug, check() { const r = done(), nx = K.nextRecall(row, r); S.state.recall = { ...S.state.recall, [slug]: nx }; if (me && !demo) K.post('/api/me/learn', { recall: { [slug]: nx } }).catch(() => {}); return { ok: r, say: `${r ? z.yes : z.no} <span class="sub">Back ${r ? 'in ' + K.GAPS[nx[0]] + ' days' : 'tomorrow'}.</span>` }; } };
      });
    }
  };
  function round_() {
    const R = run, [id, d] = run.list[run.at], g = GAMES[id], m = $('st-main'); state = 'ask'; cur = null; run.hinted = false; run.live = null; top(); side();
    m.innerHTML = '<div class="q"><h2 id="st-h" tabindex="-1"></h2><p class="sub" id="st-sub"></p></div><div class="board" id="st-board"></div>'; $('stage').dataset.view = 'play';
    foot('', g.self ? '' : '<button type="button" class="go6" id="st-go" disabled>Check</button>');
    Promise.resolve().then(() => g.make($('st-board'), d, api)).then((c) => {
      if (run !== R || state !== 'ask') return; cur = { id, d, ...c, learn: c.learn || g.learn }; $('st-h')[c.raw ? 'innerHTML' : 'textContent'] = c.h; $('st-sub').textContent = ''; if (c.sub) $('st-sub').innerHTML = c.sub; $('st-sub').hidden = !c.sub; side();
      foot(`<span class="kb">${c.keys || ($('st-board').querySelector('.opts') ? `Press 1 to ${$('st-board').querySelectorAll('.opts .op').length} to choose, Enter to check` : '')}</span>`, g.self ? '' : '<button type="button" class="go6" id="st-go" disabled>Check</button>');
      m.scrollTop = 0; $('st-h').focus({ preventScroll: true });
    }).catch((e) => { console.error('[play]', e); if (run !== R) return; run.list = run.list.filter((_, i) => i !== run.at); return run.at < run.list.length ? round_() : finish(); });
  }
  const PRAISE = ['Right.', 'Yes.', 'That’s it.', 'Good call.'];
  function settle(r) {
    if (state !== 'ask' || !run) return; state = 'told';
    const { id, d } = cur, g = GAMES[id], n = r.right == null ? (r.ok ? 1 : 0) : r.right, eff = run.hinted ? 0 : d, xp = pay(id, eff, n), x = rec(id), l = lessons[cur.learn];
    const top1 = r.best && r.best > x.best && x.rounds > 0; x.rounds++; x.right += n; x.asked += r.asked || 1; x.best = Math.max(x.best, r.best || 0);
    run.combo = r.ok ? run.combo + 1 : 0; run.long = Math.max(run.long, run.combo); run.res.push({ id, ok: r.ok, stars: r.stars, learn: l && !r.ok ? l.slug : null }); credit(xp); if (!g.self) beep(r.ok);
    run.wait.push(send({ track: HUB, game: id, level: eff + 1, right: n, asked: r.asked || 1, best: r.best || 0 }, xp)); top(); side();
    if (g.self) { run.told = r.say; if (!r.stay) return go(); }
    if (r.key) $('st-board').insertAdjacentHTML('beforeend', `<p class="lgd in">${r.key.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('')}</p>`);
    foot(`<b>${g.self ? 'Done.' : r.ok ? pick(PRAISE) : 'Not this time.'}</b> ${top1 ? '<span class="nb">New best.</span> ' : ''}${r.say}`, `${xp ? `<span class="xpn up2">+${xp} XP</span>` : ''}<button type="button" class="go6" id="st-go">${run.at === run.list.length - 1 ? 'Finish' : 'Next'}</button>`, r.ok ? 'ok' : 'no');
    $('st-go').focus({ preventScroll: true });
  }
  function credit(xp) { if (run) run.xp += xp; S.play.track_xp[HUB] = Math.max(0, (S.play.track_xp[HUB] || 0) + xp); }
  /* The server has the last word on XP: the day has a ceiling. */
  const keep = (k, f) => { try { localStorage.setItem(k, JSON.stringify(f(JSON.parse(localStorage.getItem(k) || 'null')))); } catch (e) { /* not kept */ } };
  function send(body, guess) {
    if (demo) return Promise.resolve();
    if (!me) { if (body.set) keep('rs-play-sets', (o) => ({ ...o, [body.set]: Math.max((o || {})[body.set] || 0, body.stars) })); else keep('rs-play-wait', (w) => [...(w || []), body].slice(-10)); return Promise.resolve(); }
    const R = run; return K.post('/api/me/play', body).then((r) => { if (run === R) credit(r.xp - guess); if (r.capped) R.capped = true; S.streak = r.streak; if (run === R) top(); }).catch((e) => { console.error('[play] not saved', e); if (run === R) credit(-guess); R.lost = true; });
  }
  function go() {
    if (state === 'told') { if (RSDaily.pause()) return document.addEventListener('rsd-closed', () => run && go(), { once: true }); run.at++; return run.at < run.list.length ? round_() : finish(); }
    if (state === 'ask' && cur && cur.check) settle(cur.check());
  }
  const goBtn = (attr, text, icon) => `<button type="button" class="go6${icon ? ' ic' : ''}" ${attr}>${icon ? `<i>${icon}</i>` : ''}${text}</button>`;
  function finish(late) {
    if (cur && cur.stop) cur.stop(); const R = run, n = R.list.length, ok = right(), k = R.res.length === 1 && R.res[0].stars != null ? R.res[0].stars : R.res.length ? starsOf(ok, n) : 0, was = R.id ? got(R.id) : 0; state = 'end';
    if (R.id && k) { const bonus = R.bonus && k >= 2 && was < 2 ? R.bonus : 0; S.sets[R.id] = Math.max(was, k); credit(bonus); R.wait.push(Promise.all(R.wait).then(() => send({ track: HUB, set: R.id, stars: k }, bonus))); R.passed = bonus; }
    if (k) cheer(); foot('', ''); R.at = n; top();
    Promise.race([Promise.all(R.wait), new Promise((z) => setTimeout(z, 4000))]).then(() => {
      if (run !== R || state !== 'end') return;
      const lv = level(), up = lv.n > R.lv, miss = [...new Set(R.res.map((x) => x.learn).filter(Boolean))].slice(0, 3), harder = R.solo && R.solo !== 'memory' && k >= 2 && R.d < 3, nx = R.solo || !R.id || R.id.startsWith('mock') ? null : next(R.id), nr = nx && find(nx);
      const h = R.bonus && k >= 2 ? `Level ${R.level + 1} cleared` : late ? 'Time is up' : ['Not yet', 'One star', 'Two stars', 'Three stars'][k], self = R.res.length === 1 && GAMES[R.res[0].id].self, x = R.res[0];
      $('stage').dataset.view = 'end'; top();
      $('st-main').innerHTML = `<div class="fin"><div class="big">${stars(k)}</div><h2 id="st-h" tabindex="-1">${h}</h2><p>${self ? `${R.told || ''}${rec(x.id).best ? ` Your best is ${rec(x.id).best}.` : ''}` : `${ok} of ${n} right${R.long > 2 ? `, ${R.long} in a row` : ''}.`}${!self && k < 3 && R.id ? ` ${needs(k + 1, n)} gets you ${['one star', 'two stars', 'three stars'][k]}.` : ''}</p>${R.capped ? '<p class="sub">You have earned all the XP games pay in a day. Lessons still count.</p>' : ''}${R.lost ? '<p class="err">Some rounds did not save. Check your connection.</p>' : ''}${n > 1 ? `<ul class="rds">${R.list.map(([id], i) => `<li class="${R.res[i] ? (R.res[i].ok ? 'ok' : 'no') : ''}"><span class="tile">${K.pic(id)}</span></li>`).join('')}</ul>` : ''}${miss.length ? `<h3>To get the ones you missed</h3><div class="miss">${miss.map((s) => lesson(s)).join('')}</div>` : ''}</div>`;
      const main = !me && !demo ? `<a class="go6" href="/signin.html?next=${encodeURIComponent(location.pathname)}">Sign in to keep your XP</a>` : harder ? goBtn(`data-set="${solo(R.solo, R.d + 1)}"`, `Try ${TIER[R.d + 1]}`) : nr && k ? goBtn(`data-set="${nx}"`, `Next: ${esc(nr.name)}`) : goBtn('id="st-again"', 'Play again');
      foot('', `<button type="button" class="btn line" id="st-stop">Done</button>${/st-again/.test(main) ? '' : '<button type="button" class="btn line" id="st-again">Play again</button>'}${main}`);
      $('st-side').innerHTML = `<section class="gl">${RSDaily.dial()}</section><section class="lvl"><div><h3>${up ? `You reached level ${lv.n}` : `Level ${lv.n}`}</h3><small>${fmt(lv.into)} of ${fmt(lv.need)} XP</small></div><span class="bar"><i style="width:${K.pct(lv.into, lv.need)}%"></i></span><p>${R.xp > 0 ? `<b class="xpn">+${fmt(R.xp)} XP</b> from this set${R.passed ? `, ${R.passed} of it for passing` : ''}` : 'No XP from this set'}</p></section>${more(R.solo || R.list[0][0])}`;
      RSDaily.paint(); $('st-h').focus({ preventScroll: true }); setTimeout(RSDaily.pause, 900);
    });
  }
  const more = (id) => `<section class="oth"><h3>More games</h3><div>${shuffle(IDS.filter((i) => i !== id && i !== 'memory')).sort((a, b) => (GAMES[b].kind === GAMES[id].kind) - (GAMES[a].kind === GAMES[id].kind) || rec(a).rounds - rec(b).rounds).slice(0, 4).map((i) => `<button type="button" data-game="${i}"><span class="tile">${K.pic(i)}</span><b>${GAMES[i].name}</b></button>`).join('')}</div></section>`;
  const close = () => { if (cur && cur.stop) cur.stop(); run = null; cur = null; menu = null; state = 'off'; RSDaily.run(false); $('stage').close(); document.documentElement.style.overflow = ''; draw(); };

  /* The first screen of a game: what it is, how it goes, and how hard. */
  function ask(id, d) {
    if (run && cur && cur.stop) cur.stop(); run = null; cur = null; state = 'menu'; menu = { id, d: d == null ? fit(id) : d }; RSDaily.run(false); open(); top();
    const g = GAMES[id], x = rec(id), flat = id === 'memory'; $('stage').dataset.view = 'menu';
    $('st-main').innerHTML = `<div class="menu"><div class="hero">${K.pic(id)}</div><div class="mt"><h2 id="st-h" tabindex="-1">${g.name}</h2><p class="sub">${esc(g.line)}</p><ol class="steps">${g.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol></div>${flat ? '' : `<fieldset class="tier"><legend>How hard?</legend>${TIER.map((t, k) => `<label><input type="radio" name="tier" value="${k}"${k === menu.d ? ' checked' : ''}><b>${t}</b>${stars(got(solo(id, k)))}<small>${g.pays || `${k + 1} XP each`}</small></label>`).join('')}</fieldset>`}</div>`;
    foot(`<span class="kb">${flat ? plural(due().length, 'question') + ' waiting' : id === 'speed' ? 'One minute' : g.self ? 'Ten quick calls' : 'Six rounds, about five minutes'}</span>`, goBtn('id="st-play"', 'Play', I.play));
    $('st-side').innerHTML = `<section class="rcd"><h3>Your record</h3>${x.rounds ? `<dl><div><dt>Played</dt><dd>${fmt(x.rounds)}</dd></div><div><dt>Right</dt><dd>${K.pct(x.right, x.asked)}%</dd></div></dl>${g.best && x.best ? `<p>Best: ${esc(g.best(x.best))}</p>` : ''}` : '<p>You have not played this one yet.</p>'}</section>${learn(g.learn)}${more(id)}`;
    $('st-play').focus({ preventScroll: true });
  }

  /* ---------- the page ---------- */
  const go_ = (t, top_) => `<span class="ga">${top_ || ''}<i class="go">${t}</i></span>`;
  function row(s, nx) {
    if (s[2] === 'r') { const k = Math.min(s[5], solvedIn(s[3], s[4])); return `<a class="srow r${k >= s[5] ? ' dn' : ''}" href="${href(s[3])}?studio=1#${s[3]}-ex-${s[4]}-1"><span class="p">${K.pic('code')}</span><span class="b"><b>${esc(s[1])}</b><small>${k ? `${k} of ${s[5]} solved` : `${s[5]} exercises in R`}</small></span>${go_(k >= s[5] ? 'Review' : k ? 'Continue' : 'Start')}</a>`; }
    const k = got(s[0]); return `<button type="button" class="srow${s[0] === nx ? ' nx' : ''}${k ? ' dn' : ''}" data-set="${s[0]}"><span class="p">${K.pic(s[2])}</span><span class="b"><b>${GAMES[s[2]].name}</b><small>${esc(s[1])}</small></span>${go_(k ? 'Replay' : 'Play', k && stars(k))}</button>`;
  }
  const setDone = (s) => (s[2] === 'r' ? solvedIn(s[3], s[4]) >= s[5] : !!got(s[0])), doneIn = (L) => L.sets.filter(setDone).length + (got(L.check[0]) ? 1 : 0), sizeOf = (L) => L.sets.length + 1;
  /* The level of the set to play next is open, and any other they open. */
  const at = (nx) => { const i = B.levels.findIndex((L) => L.check[0] === nx || L.sets.some((x) => x[0] === nx)); return i < 0 ? B.levels.length - 1 : i; };
  function levelBox(L, i, nx) {
    const c = L.check, k = got(c[0]), d = doneIn(L), t = sizeOf(L), on = opened.has(i), g = [...new Set(L.sets.map((x) => (x[2] === 'r' ? 'code' : x[2])))].slice(0, 5);
    return `<section class="lev v${i + 1}${on ? ' on' : ''}" id="level-${i + 1}"><h3><button type="button" data-lev="${i}" aria-expanded="${on}"><span class="lvn">${d === t ? I.ok : i + 1}</span><span class="lt"><b>${esc(L.n)}</b><small>${esc(L.line)}</small></span><span class="lp" aria-hidden="true">${g.map((x) => `<span>${K.pic(x)}</span>`).join('')}</span><span class="pr"><small>${d} of ${t} done</small><span class="bar"><i style="width:${K.pct(d, t)}%"></i></span></span>${I.down}</button></h3>${on ? `<div class="rows">${L.sets.map((x) => row(x, nx)).join('')}<button type="button" class="srow chk${c[0] === nx ? ' nx' : ''}${k ? ' dn' : ''}" data-set="${c[0]}"><span class="p">${K.pic('check')}</span><span class="b"><b>Checkpoint</b><small>${c[1].length} rounds in ${c[3]} minutes</small></span>${go_(k ? 'Replay' : 'Start', k ? stars(k) : `<span class="xpn">+${CHECK_XP(i)} XP</span>`)}</button></div>` : ''}</section>`;
  }
  function draw() {
    const n = due().length, nx = next(), nr = nx ? find(nx) : mix(), gid = !nx ? 'draw' : /check$/.test(nx) ? 'check' : nr.list[0][0], li = at(nx), L = B.levels[li], tot = B.levels.reduce((a, x) => a + sizeOf(x), 0), dn = B.levels.reduce((a, x) => a + doneIn(x), 0);
    if (!opened || li !== lastLevel) { opened = new Set([li]); lastLevel = li; }
    const rail = `<div class="rail"><div class="crs"><b>Easy to expert</b></div><div class="rp"><span class="bar"><i style="width:${K.pct(dn, tot)}%"></i></span><small>${dn} of ${tot}</small></div><ol class="tl" aria-label="Levels">${B.levels.map((x, i) => `<li class="${doneIn(x) === sizeOf(x) ? 'd' : i === li ? 'n' : ''}"><a href="#level-${i + 1}" data-golev="${i}"><span class="k">${doneIn(x) === sizeOf(x) ? I.ok : i + 1}</span><span class="t">${esc(x.n)}</span><small>${doneIn(x)}/${sizeOf(x)}</small></a></li>`).join('')}</ol></div>`;
    const marks = [...L.sets.map((x) => (x[0] === nx ? 'n' : setDone(x) ? 'd' : '')), L.check[0] === nx ? 'n' : got(L.check[0]) ? 'd' : ''];
    const first = B.mocks.find((m) => !got(m[0])) || B.mocks[0], star = Object.values(S.sets).reduce((a, b) => a + b, 0), flank = (icon, v, t, cls) => `<span class="flk ${cls || ''}">${icon}<b>${fmt(v)}</b><small>${t}</small></span>`;
    const side_ = n ? `<button type="button" class="plan" data-game="memory"><span class="due">${n}</span><span><b>${K.NAMES.memory}</b><small>Questions from your lessons</small></span>${I.right}</button>` : `<button type="button" class="plan" data-set="${first[0]}"><span class="due">${first[3]}<small>min</small></span><span><b>${esc(first[1])}</b><small>A mock interview</small></span>${I.right}</button>`;
    $('hub-day').innerHTML = K.feature({ rail, label: 'Your next game', title: esc(nr.name), line: esc(nr.line), act: `${goBtn(nx ? `data-set="${nx}"` : 'data-mix', dn ? 'Play' : 'Play the first one', I.play)}${nx ? '<button type="button" class="lnk" data-mix>Surprise me</button>' : ''}`, art: K.pic(gid), foot: nx ? `${K.segs(marks.length, (i) => marks[i])}<p><b>Level ${li + 1}: ${esc(L.n)}</b><span>${doneIn(L)} of ${sizeOf(L)} done</span></p>` : '' })
      + K.today(flank(I.fire, S.streak || 0, 'day streak', S.streak ? 'hot' : ''), flank(I.star, star, star === 1 ? 'star' : 'stars', star ? 'hot' : ''), side_);
    RSDaily.week($('dh-wk'));
    const SOLVED = B.sets.reduce((a, x) => a + ((S.play.solved || {})[x[0]] || 0), 0), EX = B.sets.reduce((a, x) => a + x[2], 0);
    $('hub-levels').innerHTML = `<div class="sechead"><h2>Levels</h2><span>Nothing is locked. Start where you like.</span></div>${B.levels.map((x, i) => levelBox(x, i, nx)).join('')}`;
    const ids = IDS.filter((i) => (i !== 'memory' || n) && (!show || GAMES[i].kind === show));
    $('hub-games').innerHTML = `<div class="sechead"><h2>Games</h2><div class="seg" role="group" aria-label="Show">${[['', 'All'], ...KIND].map(([k, t]) => `<button type="button" data-show="${k}" aria-pressed="${k === show}">${t}</button>`).join('')}</div></div><div class="games">${ids.map((id) => `<button type="button" class="card game" data-game="${id}"><span class="p">${K.pic(id)}</span><span class="b"><b>${GAMES[id].name}</b><small>${id === 'memory' ? plural(n, 'question') + ' waiting' : GAMES[id].line}</small>${id === 'memory' ? '' : `<span class="tr" role="img" aria-label="${TIER.filter((_, d) => got(solo(id, d))).length} of 4 levels done">${TIER.map((_, d) => `<i class="s${got(solo(id, d))}"></i>`).join('')}</span>`}</span></button>`).join('')}</div>`;
    const T = {}; B.talk.forEach((q, i) => { (T[q.t] = T[q.t] || []).push([q, i]); }); const was = $('hub-mock').querySelector('details');
    $('hub-mock').innerHTML = `<div class="sechead"><h2>Mock interviews</h2></div><div class="mocks">${B.mocks.map((m) => `<button type="button" class="card mock" data-set="${m[0]}"><span class="p">${K.pic(m[0])}</span><span class="b"><b>${esc(m[1])}</b><small>${esc(m[2])}</small><span class="f"><span>${plural(m[4].length, 'question')}, ${m[3]} min</span>${stars(got(m[0]))}</span></span></button>`).join('')}</div><details class="allq"${was && was.open ? ' open' : ''}><summary>Or choose from all ${B.talk.length} questions</summary><div class="talk">${Object.entries(T).map(([t, a]) => `<div><h3>${esc(t)}</h3><ul>${a.map(([q, i]) => `<li><button type="button" data-talk="${i}">${esc(q.q)}</button></li>`).join('')}</ul></div>`).join('')}</div></details>`;
    $('hub-sets').innerHTML = `<div class="sechead"><h2>R exercises</h2><span>${SOLVED} of ${EX} solved</span></div><div class="rows">${B.sets.map(([s, t, k, p]) => { const d = (S.play.solved || {})[s] || 0; return `<a class="srow r" href="${href(s)}"><span class="p">${K.pic(p)}</span><span class="b"><b>${esc(t)}</b><small>${d ? `${d} of ${k} solved` : `${k} exercises`}</small></span>${go_(d ? 'Continue' : 'Start')}</a>`; }).join('')}<a class="srow r" href="/exercises/"><span class="p">${K.pic('code')}</span><span class="b"><b>Every other topic</b><small>All the R exercises on the site</small></span>${go_('Browse')}</a></div>`;
    const lv = level(), c = courses[Math.min(lv.n, courses.length) - 1], rest = c.lessons.filter((l) => !(l.slug in S.done)).reduce((a, l) => a + (l.xp || 0), 0);
    K.navBar($('dh-xp'), { name: B.name, lv, ways: [rest ? { url: '/' + c.landing, pic: `<span class="tile">${RSArt.svg(c.course_id, { sm: 1 })}</span>`, name: c.title, line: 'Lessons', xp: `${fmt(rest)} XP` } : null, { url: href(B.sets[0][0]), pic: `<span class="tile">${K.pic('code')}</span>`, name: 'R exercises', line: `${EX} to solve`, xp: '10 to 50 XP each' }].filter(Boolean) });
    RSDaily.paint(); spy();
  }
  let io = null;
  function spy() {
    const links = [...document.querySelectorAll('.band nav a[href^="#"]')]; if (io) io.disconnect(); if (!window.IntersectionObserver) return;
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-30% 0px -65% 0px' });
    links.forEach((a) => io.observe(document.querySelector(a.hash)));
  }
  document.addEventListener('click', (e) => {
    const on = (s) => e.target.closest && e.target.closest(s); let x;
    if ((x = on('[data-xp]'))) { const p = $('kit-xp'); p.hidden = !p.hidden; return x.setAttribute('aria-expanded', !p.hidden); }
    if (!on('.pop') && $('kit-xp')) $('kit-xp').hidden = true;
    if ((x = on('[data-set]'))) { const r = find(x.dataset.set); return r && begin(r); }
    if (on('[data-mix]')) return begin(mix());
    if ((x = on('[data-lev]'))) { const i = +x.dataset.lev; if (!opened.delete(i)) opened.add(i); draw(); return document.querySelector(`[data-lev="${i}"]`).focus({ preventScroll: true }); }
    if ((x = on('[data-golev]'))) { e.preventDefault(); return showLevel(+x.dataset.golev); }
    if ((x = on('[data-game]'))) return ask(x.dataset.game);
    if ((x = on('[data-show]'))) { show = x.dataset.show; draw(); return document.querySelector(`[data-show="${show}"]`).focus({ preventScroll: true }); }
    if ((x = on('[data-talk]'))) { const q = B.talk[+x.dataset.talk], k = `rs-play-${HUB}-talk-${q.d}`; keep(k, (w) => [...(w || []).filter((i) => i !== +x.dataset.talk), +x.dataset.talk]); return begin({ id: null, name: 'Interview question', where: q.t, solo: 'talk', d: q.d, list: [['talk', q.d]] }); }
    if (on('#st-play')) return begin(one(menu.id, menu.d));
    if (on('#st-again')) return begin(run.mix ? mix() : run.solo === 'memory' ? one('memory', 0) : { ...run });
    if (on('#st-hint')) { run.hinted = true; $('st-tip').hidden = false; $('st-tip').innerHTML = `${esc(cur.hint)}${cur.d > 0 && !GAMES[cur.id].self ? ' <small>This round now pays 1 XP.</small>' : ''}`; return $('st-hint').remove(); }
    if (on('#st-snd')) { snd = !snd; keep('rs-play-sound', () => (snd ? 1 : 0)); top(); return beep(true); }
    if (on('#st-go')) return go();
    if (on('#st-stop')) return close();
    if (on('#st-x')) return leave();
  });
  /* Closing halfway ends the set with what they have; closing again leaves. */
  const leave = () => (run && run.res.length && state !== 'end' ? finish() : close());
  $('stage').addEventListener('change', (e) => { if (e.target.name === 'tier') menu.d = +e.target.value; });
  $('stage').addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
  document.addEventListener('keydown', (e) => {
    if (!run || e.metaKey || e.ctrlKey || e.altKey) return;
    if (cur && cur.key && state === 'ask') cur.key(e);
    const k = +e.key, o = $('st-board') && $('st-board').querySelectorAll('.opts .op'); if (state === 'ask' && k && o && o[k - 1]) o[k - 1].click();
    if (e.key === 'Enter' && (!/^(BUTTON|A)$/.test(document.activeElement.tagName) || document.activeElement.classList.contains('op'))) { const b = $('st-go'); if (b && !b.disabled) { e.preventDefault(); go(); } }
  });
  /* A checkpoint's clock stops while they read an answer. */
  setInterval(() => { if (state !== 'off') clock(); if (!run || !run.left || state !== 'ask' || document.hidden) return; run.left = Math.max(0, run.left - 1); top(); if (!run.left) finish(true); }, 1000);

  function showLevel(i) { opened.add(i); draw(); document.getElementById('level-' + (i + 1)).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

  /* ---------- boot ---------- */
  function claim() {      // what was played before signing in, kept once
    let w = [], s = {}; try { w = JSON.parse(localStorage.getItem('rs-play-wait') || '[]'); s = JSON.parse(localStorage.getItem('rs-play-sets') || '{}'); } catch (e) { /* none */ }
    if (!w.length || S.play.games.length) return;
    K.post('/api/me/play', { rounds: w, sets: Object.entries(s).map(([set, n]) => ({ track: HUB, set, stars: n })) }).then((r) => { ['rs-play-wait', 'rs-play-sets'].forEach((k) => localStorage.removeItem(k)); S.play = r.play; S.sets = (r.play.sets || {})[HUB] || {}; if (!run) draw(); }).catch((e) => console.error('[play] not claimed', e));
  }
  const EMPTY = () => { const s = { play: { track_xp: {}, games: [], sets: {} }, minutes: {}, state: {}, done: [], streak: 0 }; if (!demo) { try { s.play.sets[HUB] = JSON.parse(localStorage.getItem('rs-play-sets') || '{}'); } catch (e) { /* none */ } } return s; };
  function sample() {
    const s = EMPTY(), now = Date.now() / 1000; if (demo === 'new') return s; let k = 0;
    s.minutes = K.sampleDays(); s.play = { track_xp: { [HUB]: 1180 }, solved: { [B.sets[0][0]]: 32, [B.sets[1][0]]: 11 }, parts: { [B.sets[0][0]]: { 1: 8, 2: 8 } }, games: [['draw', 9, 7, 9, 41], ['match', 6, 5, 6, 0], ['speed', 4, 41, 49, 13], ['talk', 8, 6, 8, 0], ['shift', 3, 2, 3, 0], ['parts', 10, 9, 10, 0]].map(([game, rounds, right_, asked, best]) => ({ track: HUB, game, rounds, right: right_, asked, best })), sets: { [HUB]: { ...K.sampleSets } } };
    courses.slice(0, 2).forEach((c) => c.lessons.forEach((l) => { s.done.push({ slug: l.slug, at: now - (24 - 1.5 * k++) * 86400 }); })); s.streak = 12; return s;
  }
  const signed = demo ? Promise.resolve(null) : K.fresh().then((t) => (t ? K.api('/api/me/play') : null)).catch((e) => { if (!e || !e.signedOut) console.error('[play]', e); return null; });
  function link() {      // #play the next set, #talk the next interview, #draw a game, #l2-3 a set
    const h = location.hash.slice(1), nx = next(); if (!h || /^(levels|games|mock|in-r)$/.test(h)) { if (h) document.getElementById(h).scrollIntoView(); return; }
    if (/^level-[1-9]$/.test(h)) return B.levels[+h.slice(6) - 1] && showLevel(+h.slice(6) - 1);
    if (h === 'play') return begin(nx ? find(nx) : mix());
    if (h === 'talk') return begin(find((B.mocks.find((m) => !got(m[0])) || B.mocks[0])[0]));
    if (GAMES[h] && (h !== 'memory' || due().length)) return ask(h);
    const r = find(h); if (r) begin(r);
  }
  Promise.all([K.soft('/courses.json', { cache: 'no-cache' }, 25000), K.soft('/www/play/' + HUB + '.json?v=' + document.body.dataset.bank, {}, 25000), signed]).then(([cs, bank, mine]) => {
    if (!cs || !bank) throw new Error('courses or questions did not load');
    B = bank; courses = K.courses(cs, HUB); sizes = courses.map((c) => c.lessons.reduce((a, l) => a + (l.xp || 0), 0));
    courses.forEach((c) => c.lessons.forEach((l) => { lessons[l.slug] = { ...l, cid: c.course_id }; }));
    me = mine; const d = demo ? sample() : me || EMPTY();
    S = { play: { solved: {}, parts: {}, ...d.play }, sets: { ...((d.play.sets || {})[HUB] || {}) }, state: d.state || {}, done: {}, streak: d.streak, skip: new Set() }; (d.done || []).forEach((x) => { S.done[x.slug] = x.at; });
    RSDaily.start(d, { demo: !me, guest: !me && !demo }); if (demo && new URLSearchParams(location.search).has('goal')) { RSDaily.secs = RSDaily.target + 24; RSDaily.xp = 20; }
    draw(); if (me) claim(); if (RSDaily.secs > RSDaily.target && demo) RSDaily.party(); document.body.classList.add('ready'); link();
  }).catch((e) => { $('hub-day').innerHTML = '<p class="err">Practice did not load. Refresh the page to try again.</p>'; console.error('[play]', e); });
  window.RSPlay = { get s() { return S; }, get run() { return run; }, get cur() { return cur; }, find, next, begin, starsOf };
})();
