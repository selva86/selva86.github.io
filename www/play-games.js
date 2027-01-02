/* play-games.js: the games of a practice hub. www/play.js runs them.

   Most draw a new series every time, so there is nothing to memorise and no
   last question. The rest come from www/play/<track>.json, and "From your
   lessons" from the reader's own finished lessons. One game is one object:

     make(board, d, api)   d is 0 easy, 1 medium, 2 hard, 3 expert. Draws into
                           the board and returns { h, sub, hint, check() }.
                           check() returns { ok, say } and marks the answer.
     api.ready(true)       call when there is something to check
     api.q(bank, d)        the next question of that level from the bank
     api.finish(r)         a game that runs by itself ends here

   Each round is drawn again until the right answer is really there to be seen
   (until()), so a wrong answer is never the fault of the noise. */
(() => {
  'use strict';
  const K = window.RSKit, { esc, fmt } = K;

  /* ---------- making series ---------- */
  const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), between = (a, b) => a + rnd() * (b - a);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = int(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
  const mae = (a, b) => mean(a.map((x, i) => Math.abs(x - b[i]))), rmse = (a, b) => Math.sqrt(mean(a.map((x, i) => (x - b[i]) ** 2)));
  const scale01 = (a) => { const lo = Math.min(...a), hi = Math.max(...a); return a.map((v) => (v - lo) / (hi - lo || 1)); };
  const wave = (i, p, n) => Math.cos(((i - p) * 6.283185) / (n || 12));
  function ar(n, phi, s) { let x = gauss() * s, o = []; for (let i = 0; i < n + 20; i++) { x = phi * x + gauss() * s; if (i >= 20) o.push(x); } return o; }
  function walk(n, drift) { let x = 0; return range(n, () => (x += (drift || 0) + gauss())); }
  function acf(y, k) { const m = mean(y), v = y.reduce((a, x) => a + (x - m) ** 2, 0); return range(k, (h) => { let c = 0; for (let i = h + 1; i < y.length; i++) c += (y[i] - m) * (y[i - h - 1] - m); return c / v; }); }
  /* Partial autocorrelations from the plain ones (Durbin and Levinson). */
  function pacf(r) { let ph = []; return r.map((v, k) => { let a = v, b = 1; for (let j = 0; j < k; j++) { a -= ph[j] * r[k - 1 - j]; b -= ph[j] * r[j]; } a /= b; ph = [...ph.map((p, j) => p - a * ph[k - 1 - j]), a]; return a; }); }
  const cdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  function until(f, test) { let x; for (let i = 0; i < 500; i++) { x = f(); if (test(x)) return x; } until.missed = (until.missed || 0) + 1; return x; }
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---------- drawing ---------- */
  const round = (v) => Math.round(v * 10) / 10;
  /* As tall as the window allows, so the board never needs a scroll bar. */
  const room = (used) => clamp(innerHeight - (used || 380), 220, 420);
  function chart(box, y, o) {
    const W = clamp(box.clientWidth || 600, 300, 940), H = o.h || (W < 560 ? 236 : room()), L = o.noy ? 14 : 42, R = 14, T = 12, D = 30, n = o.n || y.length, real = y.filter((v) => v != null);
    const step = o.step || 12, skip = ((W - L - R) * step) / n < (o.lab ? 50 : 30) ? 2 : 1;
    const lo = o.lo == null ? Math.min(...real) : o.lo, hi = o.hi == null ? Math.max(...real) : o.hi, pad = (hi - lo) * 0.08 || 1, y0 = lo - pad, y1 = hi + pad;
    const X = (i) => L + ((W - L - R) * (i + 0.5)) / n, Y = (v) => T + ((H - T - D) * (y1 - v)) / (y1 - y0), iy = (p) => y1 - ((p - T) / (H - T - D)) * (y1 - y0), ix = (p) => Math.round(((p - L) / (W - L - R)) * n - 0.5);
    const raw = (y1 - y0) / 4, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw), ticks = []; for (let v = Math.ceil(y0 / st) * st; v <= y1; v += st) ticks.push(v);
    const line = (a, from) => { let pen = false; return a.map((v, i) => { if (v == null) { pen = false; return ''; } const c = pen ? 'L' : 'M'; pen = true; return c + round(X(i + (from || 0))) + ' ' + round(Y(v)); }).join(''); };
    box.insertAdjacentHTML('beforeend', `<svg class="ch" viewBox="0 0 ${W} ${H}" ${o.act ? `tabindex="0" role="application" aria-label="${esc(o.act)}"` : 'role="img" aria-label="' + esc(o.alt || 'Line chart') + '"'}>${ticks.map((v) => `<line class="gr" x1="${L}" x2="${W - R}" y1="${round(Y(v))}" y2="${round(Y(v))}"/>${o.noy ? '' : `<text x="${L - 8}" y="${round(Y(v)) + 4}" text-anchor="end">${fmt(v)}</text>`}`).join('')}${range(Math.floor((n - 1) / step) + 1, (i) => (i % skip ? '' : `<text x="${i || !o.noy ? round(X(i * step)) : 8}" y="${H - 8}" text-anchor="${i || !o.noy ? 'middle' : 'start'}">${o.lab ? o.lab(i) : i * step + 1}</text>`)).join('')}<g class="un"></g><path class="ln" d="${line(y)}"/>${o.dots ? y.map((v, i) => `<circle class="pt" cx="${round(X(i))}" cy="${round(Y(v))}" r="3"/>`).join('') : ''}<g class="ov"></g></svg>`);
    const el = box.lastElementChild;
    const at = (e) => { const r = el.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    return { el, W, H, X, Y, ix, iy, line, T, base: H - D, right: W - R, ln: el.querySelector('.ln'), ov: el.querySelector('.ov'), un: el.querySelector('.un'), at };
  }
  const drag = (c, f) => {
    let on = false;
    c.el.addEventListener('pointerdown', (e) => { if (c.off) return; on = true; try { c.el.setPointerCapture(e.pointerId); } catch (x) { /* a synthetic pointer */ } e.preventDefault(); c.el.focus({ preventScroll: true }); f(c.at(e), true); });
    c.el.addEventListener('pointermove', (e) => { if (on && !c.off) f(c.at(e), false); });
    ['pointerup', 'pointercancel'].forEach((k) => c.el.addEventListener(k, () => { on = false; }));
  };
  const keys = (c, f) => c.el.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k && !c.off) { e.preventDefault(); f(k[0], k[1]); } });
  const path = (y, x0, x1, y0, y1, lo, hi) => { lo = lo == null ? Math.min(...y) : lo; hi = hi == null ? Math.max(...y) : hi; return 'M' + y.map((v, i) => round(x0 + ((x1 - x0) * i) / (y.length - 1)) + ' ' + round(y1 - ((y1 - y0) * (v - lo)) / (hi - lo || 1))).join('L'); };
  const spark = (y, w, h) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="ln" d="${path(y, 6, w - 6, 8, h - 8)}"/></svg>`;
  /* Bars at lags 1, 2, 3. Pass the same lo and hi to compare two plots. */
  const bars = (a, n, lo, hi) => { const ci = 1.96 / Math.sqrt(n || 120); lo = Math.min(-ci * 1.5, lo == null ? Math.min(...a) : lo); hi = Math.max(ci * 1.5, 0.5, hi == null ? Math.max(...a) : hi); const Y = (v) => round(6 + (80 * (hi - v)) / (hi - lo)), o = Y(0); return `<svg viewBox="0 0 190 92" aria-hidden="true"><line class="gr" x1="6" x2="184" y1="${o}" y2="${o}"/><path class="ci" d="M6 ${Y(ci)}H184M6 ${Y(-ci)}H184"/>${a.map((v, i) => `<rect x="${round(9 + i * (172 / a.length))}" y="${Math.min(o, Y(v))}" width="${round(100 / a.length)}" height="${round(Math.max(1, Math.abs(Y(v) - o)))}"/>`).join('')}</svg>`; };
  const at2 = (c, i) => `x1="${round(c.X(i))}" x2="${round(c.X(i))}" y1="${c.T}" y2="${c.base}"`;
  /* A set of answers to pick from: pictures, text or code. */
  function options(box, list, ok, cls, api, seen) {
    box.insertAdjacentHTML('beforeend', `<div class="opts ${cls || ''} k${list.length}">${list.map((h, i) => `<button type="button" class="op" data-i="${i}" aria-pressed="false"><i>${i + 1}</i>${h}</button>`).join('')}</div>`);
    const el = [...box.lastElementChild.children]; let sel = -1;
    el.forEach((b, i) => b.addEventListener('click', () => { if (b.disabled) return; sel = i; el.forEach((x, j) => x.setAttribute('aria-pressed', j === i)); if (seen) seen(i); api.ready(true); }));
    return () => { el.forEach((b, i) => { b.disabled = true; b.classList.toggle('ok', i === ok); b.classList.toggle('no', i === sel && i !== ok); }); return sel === ok; };
  }
  const named = (box, names) => box.querySelectorAll('.nm').forEach((e, i) => { e.textContent = names[i]; });
  /* Sliders under a chart: [{ t, lo, hi, min, max, step, v, out }] */
  function sliders(box, defs, api, f) {
    box.insertAdjacentHTML('beforeend', `<div class="slds">${defs.map((s) => `<label class="sld"><b>${s.t}</b>${s.lo ? `<span>${s.lo}</span>` : ''}<input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.v}" aria-label="${esc(s.t)}">${s.hi ? `<span>${s.hi}</span>` : ''}${s.out ? '<output></output>' : ''}</label>`).join('')}</div>`);
    const el = [...box.lastElementChild.querySelectorAll('input')], v = () => el.map((e) => +e.value);
    const say = () => { const a = v(); defs.forEach((s, i) => { if (s.out) el[i].parentNode.querySelector('output').textContent = s.out(a[i]); }); f(a); };
    el.forEach((e) => e.addEventListener('input', () => { say(); api.ready(true); })); say();
    return { v, off: () => el.forEach((e) => { e.disabled = true; }) };
  }
  /* Draw n values by hand from index i0, starting at value a. */
  function sketch(c, i0, n, a, b, step, api) {
    const g = range(n, () => null); let last = null, cur = -1;
    c.un.innerHTML = `<rect class="zone" x="${round(c.X(i0 - 0.5))}" y="${c.T}" width="${round(c.X(i0 + n - 0.5) - c.X(i0 - 0.5))}" height="${c.base - c.T}"/>`;
    const full = () => g.every((v) => v != null);
    const paint = () => { const p = g.map((v, i) => (v == null ? '' : round(c.X(i0 + i)) + ' ' + round(c.Y(v)))).filter(Boolean); c.ov.innerHTML = `<path class="me" d="M${round(c.X(i0 - 1))} ${round(c.Y(a))}L${p.join('L')}${b != null && full() ? `L${round(c.X(i0 + n))} ${round(c.Y(b))}` : ''}"/>${g.map((v, i) => (v == null ? '' : `<circle class="mp${i === cur ? ' cur' : ''}" cx="${round(c.X(i0 + i))}" cy="${round(c.Y(v))}" r="4.500"/>`)).join('')}`; api.ready(full()); };
    const set = (i, v) => { i = clamp(i, 0, n - 1); if (last != null && last !== i) { const s = Math.sign(i - last), z = g[last]; for (let j = last + s; j !== i; j += s) g[j] = z + ((v - z) * (j - last)) / (i - last); } g[i] = v; last = i; };
    drag(c, ([x, yy], first) => { const i = c.ix(x) - i0, v = c.iy(clamp(yy, c.T, c.base)); if (first && (i < -2 || i > n + 1)) return; if (first) { last = null; for (let j = 0; j < Math.min(i, n); j++) if (g[j] == null) g[j] = a + ((v - a) * (j + 1)) / (i + 1); } cur = -1; set(i, v); paint(); });
    keys(c, (dx, dy) => { cur = cur < 0 ? 0 : clamp(cur + dx, 0, n - 1); if (g[cur] == null) g[cur] = cur ? g[cur - 1] : a; g[cur] += dy * step; last = cur; paint(); });
    return g;
  }

  /* ---------- the series behind more than one game ---------- */
  const PLACES = [['Ice cream sales', 6], ['Coat sales', 11], ['Hotel bookings', 7], ['Bike hires', 6], ['Gas use', 0], ['Airport passengers', 7], ['Gym sign-ups', 0], ['Umbrella sales', 10]];
  /* Monthly data with a trend and a season. Harder: a weaker trend, more noise,
     and swings that grow with the level. */
  function monthly(n, d) {
    const [what, peak] = pick(PLACES), base = int(2, 9) * 100, k2 = between(-0.3, 0.3), a = between(0.14, 0.26), s = [0.013, 0.02, 0.028, 0.034][d];
    const up = (d > 1 ? pick([1, 1, -1]) : pick([1, 1, 1, -1])) * [between(0.12, 0.17), between(0.09, 0.14), between(0.08, 0.12), between(0.07, 0.11)][d] * base, grow = d > 1;
    const mid = range(n, (i) => { const l = base + (up * i) / 12, z = a * (wave(i, peak) + k2 * Math.cos(((i - peak) * 12.566) / 12)); return grow ? l * (1 + z) : l + base * z; });
    return { what, up, mid, y: mid.map((v) => v + gauss() * s * base) };
  }
  const MADE = [
    ['a trend that climbs', (t) => t], ['a trend that falls', (t) => 1 - t], ['no trend', () => 0.5], ['a rise, then a fall', (t) => 1 - Math.abs(t - 0.5) * 2], ['a jump in the middle', (t) => (t < 0.5 ? 0.1 : 0.9)]
  ], SHAPE = [
    ['one smooth wave a year', (i) => (wave(i, 6) + 1) / 2], ['one sharp peak a year', (i) => (i % 12 === 11 ? 1 : i % 12 === 10 ? 0.45 : 0.08)], ['two peaks a year', (i) => (wave(i, 3, 6) + 1) / 2], ['a slow climb, then a drop', (i) => (i % 12) / 11], ['one dip a year', (i) => (i % 12 === 7 ? 0 : i % 12 === 6 || i % 12 === 8 ? 0.5 : 0.95)]
  ];
  const ACF_KIND = {
    noise: [(n) => range(n, gauss), 'No memory at all, so every bar stays inside the lines.', (a) => a.every((v) => Math.abs(v) < 0.2)],
    slow: [(n) => ar(n, 0.88, 1), 'Each value leans on the last one, so the bars fade away slowly.', (a) => a[0] > 0.72 && a[11] < 0.4 && a[5] < 0.55],
    flip: [(n) => ar(n, -0.75, 1), 'High is followed by low, so the bars switch sides at every lag.', (a) => a[0] < -0.6 && a[1] > 0.35],
    season: [(n) => { const p = rnd() * 12; return range(n, (i) => 2.2 * wave(i, p) + gauss()); }, 'It repeats every 12 steps, so the bars rise again at lag 12.', (a) => a[11] > 0.5 && a[5] < -0.45],
    trend: [(n) => { const s = pick([-1, 1]); return range(n, (i) => s * i * 0.11 + gauss() * 0.9); }, 'A trend keeps neighbors alike for a long time, so the bars stay high.', (a) => a[11] > 0.6 && a[17] > 0.45],
    once: [(n) => { let e = gauss(); return range(n, () => { const z = gauss(), v = z + 0.95 * e; e = z; return v; }); }, 'Only the value right before it matters, so there is one tall bar and nothing after it.', (a) => a[0] > 0.4 && a.slice(1).every((v) => Math.abs(v) < 0.2)],
    quarter: [(n) => { const p = rnd() * 4; return range(n, (i) => 1.9 * wave(i, p, 4) + gauss()); }, 'It repeats every 4 steps, so the bars rise at lags 4, 8 and 12.', (a) => a[3] > 0.45 && a[7] > 0.4 && a[1] < -0.4],
    both: [(n) => { const p = rnd() * 12; return range(n, (i) => i * 0.06 + 2 * wave(i, p) + gauss() * 0.7); }, 'The trend keeps the bars up, and the season makes them swell at lag 12.', (a) => a[11] > 0.62 && a[5] < a[11] - 0.35 && a[5] > -0.25]
  };
  const third = (y) => { const k = Math.floor(y.length / 3), s = sd(y); return Math.max(...[y.slice(0, k), y.slice(k, 2 * k), y.slice(2 * k)].map((a, i, z) => Math.abs(mean(a) - mean(z[(i + 1) % 3])))) / s; };
  const MOVING = {      // k shrinks as it gets harder
    'A trend': (n, k) => { const s = pick([-1, 1]); return range(n, (i) => s * i * 0.11 * k + gauss()); },
    'A jump in level': (n, k) => { const c = int(Math.floor(n * 0.35), Math.floor(n * 0.65)), s = pick([-3.4, 3.4]) * k; return range(n, (i) => (i < c ? 0 : s) + gauss()); },
    'A season': (n, k) => range(n, (i) => 2.4 * k * wave(i, 3) + gauss() * 0.7),
    'Growing swings': (n, k) => range(n, (i) => gauss() * (0.3 + (i / n) * 2.4 * k)),
    'A random walk': (n) => until(() => walk(n), (y) => third(y) > 1.5)
  };
  const MODEL = {
    'AR(1)': [(n, s) => ar(n, s * 0.78, 1), 'The ACF fades. The PACF stops after lag 1.', (a, p, l) => Math.abs(a[0]) > 0.62 && Math.abs(a[1]) > 0.36 && Math.abs(p[1]) < l && Math.abs(p[2]) < l],
    'MA(1)': [(n, s) => { let e = gauss(); return range(n, () => { const z = gauss(), v = z + s * 0.9 * e; e = z; return v; }); }, 'The ACF stops after lag 1. The PACF fades.', (a, p, l) => Math.abs(a[0]) > 0.4 && Math.abs(a[1]) < l && Math.abs(a[2]) < l && Math.abs(p[1]) > l * 1.1],
    'White noise': [(n) => range(n, gauss), 'Nothing sticks out of the lines in either plot.', (a, p, l) => a.every((v) => Math.abs(v) < l)],
    'AR(2)': [(n) => { const y = [0, 0]; for (let i = 0; i < n + 30; i++) y.push(0.45 * y[y.length - 1] + 0.42 * y[y.length - 2] + gauss()); return y.slice(-n); }, 'The ACF fades. The PACF stops after lag 2.', (a, p, l) => p[0] > 0.55 && p[1] > Math.max(0.3, l * 1.3) && Math.abs(p[2]) < l],
    'MA(2)': [(n) => { const e = range(n + 2, gauss); return range(n, (i) => e[i + 2] + 0.7 * e[i + 1] + 0.9 * e[i]); }, 'The ACF stops after lag 2. The PACF fades.', (a, p, l) => a[0] > 0.3 && a[1] > Math.max(0.28, l * 1.3) && Math.abs(a[2]) < l && Math.abs(a[3]) < l],
    'A random walk': [(n) => walk(n), 'The ACF hardly falls, and the PACF has one bar close to 1. Take a difference first.', (a) => a[0] > 0.93 && a[9] > 0.55],
    'A seasonal AR(1)': [(n) => { const y = range(12, gauss); for (let i = 0; i < n + 60; i++) y.push(0.8 * y[y.length - 12] + gauss()); return y.slice(-n); }, 'All the action is at lag 12, in both plots.', (a, p, l) => a[11] > 0.5 && p[11] > 0.45 && a.slice(0, 8).every((v) => Math.abs(v) < Math.max(l * 1.2, 0.16))]
  };

  /* Which months each of four tests learns from (1) and is scored on (2). */
  const SPLIT = {
    rolling: ['Each test follows its training months.', (r) => range(12, (i) => (i < 5 + r * 2 ? 1 : i < 7 + r * 2 ? 2 : 0))],
    sliding: ['A moving window, and every test comes after it.', (r) => range(12, (i) => (i >= r * 2 && i < 4 + r * 2 ? 1 : i >= 4 + r * 2 && i < 6 + r * 2 ? 2 : 0))],
    gap: ['It waits a month, then tests.', (r) => range(12, (i) => (i < 3 + r * 2 ? 1 : i === 4 + r * 2 || i === 5 + r * 2 ? 2 : 0))],
    random: ['Test months are picked at random, so later months help predict earlier ones.', () => { const t = shuffle(range(12, (i) => i)).slice(0, 3); return range(12, (i) => (t.includes(i) ? 2 : 1)); }],
    kfold: ['Most folds learn from months after the test.', (r) => range(12, (i) => (Math.floor(i / 3) === r ? 2 : 1))],
    first: ['It tests on the past and learns from the future.', (r) => range(12, (i) => (i < 2 + r ? 2 : 1))],
    overlap: ['The first test month is also a training month.', (r) => range(12, (i) => (i < 4 + r * 2 ? 1 : i === 4 + r * 2 ? 3 : i < 7 + r * 2 ? 2 : 0))]
  };
  const split = (k) => `<svg class="spl" viewBox="0 0 250 112" aria-hidden="true">${range(4, (r) => SPLIT[k][1](r).map((v, i) => { const x = 8 + i * 19.8, y = 8 + r * 25; return `<rect class="c${v === 3 ? 1 : v}" x="${round(x)}" y="${y}" width="17" height="20" rx="3"/>${v === 3 ? `<path class="c2" d="M${round(x + 17)} ${y}v17a3 3 0 0 1-3 3H${round(x)}z"/>` : ''}`; }).join('')).join('')}</svg>`;
  const SPLITKEY = '<p class="lgd in"><span><i class="bx a"></i>Learns from</span><span><i class="bx b"></i>Tested on</span><span><i class="bx"></i>Not used</span></p>';

  const LEFT = {      // what a model left behind, weaker as s falls
    clean: ['Nothing: only noise is left', (n) => range(n, gauss), 'No pattern in time and no bar outside the lines. This model is done.', (y, a) => a.every((v) => Math.abs(v) < 0.2) && Math.abs(mean(y)) < 0.15 && third(y) < 0.4],
    season: ['A season', (n, s) => range(n, (i) => 1.5 * s * wave(i, 4) + gauss()), 'The bar at lag 12 stands out, so the same months are missed every year.', (y, a) => a[11] > 0.3 && a[5] < -0.22],
    trend: ['A trend', (n, s) => { const k = pick([-1, 1]); return range(n, (i) => k * (i / n - 0.5) * 4.2 * s + gauss()); }, 'The misses drift from one side of zero to the other.', (y, a) => third(y) > 0.85 && a[0] > 0.2],
    growing: ['Swings that grow', (n, s) => range(n, (i) => gauss() * (0.35 + (i / n) * 2 * s)), 'The misses fan out over time. Try a log, or a model of the variance.', (y, a) => sd(y.slice(-32)) / sd(y.slice(0, 32)) > 2 && a.every((v) => Math.abs(v) < 0.26)],
    carry: ['Each miss carries into the next', (n, s) => ar(n, 0.45 + 0.3 * s, 1), 'The first bars stand out and then fade: the last miss helps predict the next one.', (y, a) => a[0] > 0.45 && a[1] > 0.18 && Math.abs(a[11]) < 0.2 && third(y) < 0.8],
    bias: ['It forecasts too low on average', (n, s) => range(n, () => 1.15 * s + gauss()), 'Actual minus fitted is above zero most of the time, so the forecasts run low.', (y, a) => mean(y) > 0.6 && a.every((v) => Math.abs(v) < 0.22)]
  };

  const STEP = {      // next value, without its noise, for a series of n values
    trend: () => { const k = pick([-1, 1]); return [(i) => k * i * 0.9, 'The trend carries on.']; },
    season: () => { const p = rnd() * 12; return [(i) => 5 * wave(i, p), 'The season was due to turn.']; },
    both: () => { const p = rnd() * 12, k = pick([-0.3, 0.3]); return [(i) => 5 * wave(i, p) + k * i, 'Read the season first, then the trend.']; },
    week: () => { const w = shuffle([-4, -2.5, -1, 0, 1, 2.5, 4]); return [(i) => w[i % 7], 'Look seven steps back: the same day last week.']; },
    flip: () => [null, 'This one swings back after every move.', -0.85],
    revert: () => [null, 'After an extreme value it falls back toward its average.', 0.15]
  };

  const SHOPS = [['loaves', 'bake', 'A bakery'], ['bunches of tulips', 'buy', 'A flower stall'], ['sushi boxes', 'make', 'A lunch counter'], ['newspapers', 'order', 'A kiosk']];
  const PAIRS = [['Ad spend', 'Sales'], ['Web searches', 'Hotel bookings'], ['Building permits', 'Timber orders'], ['Job adverts', 'New hires']];
  const ses = (y, a) => { let l = mean(y.slice(0, 4)); return y.map((v) => { const f = l; l = a * v + (1 - a) * l; return f; }); };
  const bc = (v, l) => (Math.abs(l) < 0.01 ? Math.log(v) : (v ** l - 1) / l), unbc = (w, l) => (Math.abs(l) < 0.01 ? Math.exp(w) : (l * w + 1) ** (1 / l));
  const TF = '<div class="tf"><button type="button" class="op" data-t="1">@1</button><button type="button" class="op" data-t="0">@0</button></div>';

  const GAMES = {
    parts: { name: 'Trend and season', kind: 'see', line: 'Take a series apart by eye', learn: 'Moving-Averages-and-Classical-Decomposition', how: ['Look at the whole series', 'Find its long-run direction and its yearly shape', 'Pick the pair that makes it'], make(box, d, api) {
      const combos = MADE.flatMap((_, t) => SHAPE.map((__, s) => [t, s])), ok = pick(combos), near = (c) => (c[0] === ok[0] ? 1 : 0) + (c[1] === ok[1] ? 1 : 0), n = 60, size = [0.35, 0.35, 0.3, 0.25][d];
      const others = shuffle(combos.filter((c) => near(c) < 2)), want = [0, 0, 1, 1][d], wrong = []; others.sort((a, b) => Math.abs(near(a) - want) - Math.abs(near(b) - want));
      for (const c of others) { if (wrong.length === (d ? 3 : 2)) break; if (d || !wrong.some((w) => w[0] === c[0] || w[1] === c[1])) wrong.push(c); }
      const list = shuffle([ok, ...wrong]), y = range(n, (i) => 100 * (MADE[ok[0]][1](i / (n - 1)) * 0.62 + SHAPE[ok[1]][1](i) * size + gauss() * [0.014, 0.022, 0.03, 0.04][d]) + 20);
      chart(box, y, { h: box.clientWidth < 560 ? 190 : room(530), lab: (i) => 'Year ' + (i + 1), noy: 1, alt: 'Five years of monthly data' });
      const part = ([t, s]) => `<svg viewBox="0 0 190 112" aria-hidden="true"><path class="ln" d="${path(range(40, (i) => MADE[t][1](i / 39)), 10, 180, 12, 48, 0, 1)}"/><path class="me" d="${path(range(73, (i) => SHAPE[s][1]((i / 3) % 24 | 0)), 10, 180, 70, 102, 0, 1)}"/></svg>`;
      const done = options(box, list.map(part), list.indexOf(ok), 'pics', api);
      return { h: 'Which trend and season make this series?', sub: 'Green is the trend, gold is two years of the season.', hint: `Compare the start of the series with its end. Then look at one year: ${ok[1] === 2 ? 'count the peaks' : 'is the peak smooth or sharp'}?`, check: () => ({ ok: done(), say: `It is ${MADE[ok[0]][0]}, with ${SHAPE[ok[1]][0]}.` }) };
    } },
    odd: { name: 'Spot the odd one', kind: 'see', line: 'One value does not belong', learn: 'Anomaly-and-Outlier-Detection', how: ['Get a feel for the yearly pattern', 'Find the value that breaks it', 'Tap that point'], make(box, d, api) {
      const n = 48, s = [0.8, 1.15, 1.5, 1.9][d] * 1.6, off = [0.95, 0.75, 0.62, 0.5][d]; let k;
      const y = until(() => { const z = range(n, (i) => 100 + i * 0.25 + 14 * Math.sin((i * 6.283) / 12) + gauss() * s); k = int(8, n - 6); const far = 14 * Math.sin((k * 6.283) / 12); z[k] = 100 + k * 0.25 - far * off + gauss(); return z; }, () => Math.abs(14 * Math.sin((k * 6.283) / 12)) > [9, 8, 9, 10][d]);
      const c = chart(box, y, { dots: 1, lab: (i) => 'Year ' + (i + 1), act: 'Pick the value that does not belong. Use left and right.' }); let x = -1;
      const paint = () => { c.ov.innerHTML = `<circle class="hit" cx="${round(c.X(x))}" cy="${round(c.Y(y[x]))}" r="10"/>`; api.ready(true); };
      drag(c, ([px, py]) => { let b = 1e9; y.forEach((v, i) => { const q = (c.X(i) - px) ** 2 + (c.Y(v) - py) ** 2; if (q < b) { b = q; x = i; } }); paint(); }); keys(c, (dx) => { x = x < 0 ? 0 : clamp(x + dx, 0, n - 1); paint(); });
      const M = MONTH[k % 12], yr = Math.floor(k / 12) + 1;
      return { h: 'Which value does not belong?', sub: 'Tap a point.', keys: 'Tap a point, or move with the arrow keys', hint: `Look at year ${yr}.`, check() {
        c.off = true; c.ov.innerHTML += `<circle class="tru" cx="${round(c.X(k))}" cy="${round(c.Y(y[k]))}" r="10"/>`;
        return { ok: x === k, say: `${M} of year ${yr}. ${fmt(y[k])} is an ordinary value here, but not for ${M}.` };
      } };
    } },
    steady: { name: 'Find the stationary one', kind: 'see', line: 'The others keep changing', learn: 'Stationarity-and-Unit-Root-Tests-KPSS', how: ['Compare the start and the end of each series', 'Look for a moving average or changing swings', 'Pick the one that behaves the same throughout'], make(box, d, api) {
      const n = 90, k = [1.5, 1, 0.8, 0.62][d], all = Object.keys(MOVING), bad = shuffle(d ? all : all.slice(0, 3)).slice(0, d ? 3 : 2), ok = int(0, bad.length);
      const list = bad.map((m) => [m, until(() => MOVING[m](n, k), (y) => (m === 'Growing swings' ? sd(y.slice(60)) / sd(y.slice(0, 30)) > 1.7 : m === 'A season' ? acf(y, 12)[11] > 0.35 : third(y) > 0.9))]);
      list.splice(ok, 0, ['Stationary', until(() => (rnd() < 0.5 ? ar(n, 0.45, 1) : range(n, gauss)), (y) => third(y) < 0.4 && acf(y, 12)[11] < 0.2 && Math.abs(sd(y.slice(0, 30)) / sd(y.slice(60)) - 1) < 0.25)]);
      const done = options(box, list.map((x) => spark(x[1], box.clientWidth < 560 ? 200 : 380, box.clientWidth < 560 ? 110 : clamp(room(520) / 2 + 40, 118, 170)) + '<b class="nm"></b>'), ok, 'four', api);
      return { h: 'Which series is stationary?', sub: '', hint: 'Cover the right half of each one. Could you still tell where the average and the swings will be?', check() { const r = done(); named(box, list.map((x) => x[0])); return { ok: r, say: 'Same average, same swings, all the way along. The others change as time passes.' }; } };
    } },
    updown: { name: 'Up or down?', kind: 'see', line: 'Ten quick calls on the next value', learn: 'EDA-for-Time-Series', self: 1, pays: 'up to 3 XP', how: ['You see 26 values', 'Call the next one: up or down', 'Ten calls, no time limit'], make(box, d, api) {
      const kinds = [['trend', 'season'], ['season', 'both', 'week'], ['week', 'flip', 'revert', 'both'], ['week', 'flip', 'revert', 'both']][d], noise = [0.3, 0.6, 0.9, 1.2][d], n = 26, N = 10; let i = 0, right = 0, run = 0, best = 0, wait = false, over = false, cur;
      box.innerHTML = '<div class="udc"></div>' + TF.replace('@1', 'Up').replace('@0', 'Down') + '<p class="ct" aria-live="polite"></p>';
      const pad = box.firstElementChild, ct = box.querySelector('.ct'), bt = [...box.querySelectorAll('.op')];
      const deal = () => until(() => {
        const k = pick(kinds), [f, why, phi] = STEP[k](); let y, e;
        if (f) { y = range(n + 1, (j) => f(j) + gauss() * noise); e = f(n); } else { y = ar(n + 1, phi, k === 'flip' ? 1.6 : 2); e = phi * y[n - 1]; }
        return { y, e, why, k };
      }, ({ y, e, k }) => { const s = y[n - 1], r = y[n]; return Math.sign(r - s) === Math.sign(e - s) && Math.abs(e - s) > [1, 1.2, 1.5, 1.2][d] * (k === 'trend' ? 0.5 : 1) && Math.abs(r - s) > 0.5 && (k !== 'revert' || Math.abs(s) > 3.4); });
      const show = () => { cur = deal(); pad.innerHTML = ''; cur.c = chart(pad, cur.y.slice(0, n), { n: n + 2, h: box.clientWidth < 560 ? 210 : room(470), dots: 1, noy: 1, step: 50, lab: () => '', lo: Math.min(...cur.y), hi: Math.max(...cur.y), alt: 'The last 26 values' }); cur.c.un.innerHTML = `<rect class="zone" x="${round(cur.c.X(n - 0.5))}" y="${cur.c.T}" width="${round(cur.c.right - cur.c.X(n - 0.5))}" height="${cur.c.base - cur.c.T}"/>`; bt.forEach((b) => { b.disabled = false; b.classList.remove('ok', 'no'); }); ct.textContent = `Call ${i + 1} of ${N}`; wait = false; };
      const say = (v) => {
        if (wait || over) return; wait = true; const up = cur.y[n] > cur.y[n - 1], ok = v === up, c = cur.c; if (ok) { right++; run++; best = Math.max(best, run); } else run = 0; api.beep(ok);
        bt.forEach((b) => { b.disabled = true; if ((b.dataset.t === '1') === up) b.classList.add('ok'); else if (!ok) b.classList.add('no'); });
        c.ov.innerHTML = `<path class="me" d="${c.line([cur.y[n - 1], cur.y[n]], n - 1)}"/><circle class="mp cur" cx="${round(c.X(n))}" cy="${round(c.Y(cur.y[n]))}" r="5"/>`; ct.textContent = ok ? 'Right.' : cur.why; i++; api.mark(i, right, run);
        setTimeout(() => { if (over) return; if (i >= N) { over = true; api.finish({ ok: right >= 6, right, asked: N, best: right, stars: right >= 9 ? 3 : right >= 8 ? 2 : right >= 6 ? 1 : 0, say: `${right} of ${N} called right. Your longest run was ${best}.` }); } else show(); }, ok ? 750 : 2300);
      };
      bt.forEach((b) => b.addEventListener('click', () => say(b.dataset.t === '1'))); show();
      return { h: 'Is the next value higher or lower?', sub: '', keys: 'Arrow up or arrow down', hint: 'Look one season back: what happened after the same point then?', stop: () => { over = true; }, key: (e) => { if (e.key === 'ArrowUp') { e.preventDefault(); say(true); } if (e.key === 'ArrowDown') { e.preventDefault(); say(false); } } };
    } },
    match: { name: 'Match the ACF', kind: 'see', line: 'Which one belongs to this series?', learn: 'Autocorrelation-and-the-ACF', how: ['Look at how the series moves', 'Ask how much each value is like the ones before it', 'Pick the ACF that says the same'], make(box, d, api) {
      const sets = [[['noise', 'season', 'trend']], [['noise', 'slow', 'flip', 'season'], ['flip', 'season', 'trend', 'slow']], [['noise', 'slow', 'season', 'quarter'], ['once', 'flip', 'trend', 'season'], ['quarter', 'flip', 'slow', 'both']], [['once', 'noise', 'slow', 'flip'], ['season', 'both', 'trend', 'quarter'], ['slow', 'trend', 'both', 'once']]][d];
      const ks = shuffle(pick(sets)), right = pick(ks), ys = {}; ks.forEach((k) => { ys[k] = until(() => ACF_KIND[k][0](120), (y) => ACF_KIND[k][2](acf(y, 18))); });
      chart(box, ys[right], { h: box.clientWidth < 560 ? 180 : room(500), step: 20, noy: 1, alt: 'A series of 120 values' });
      const as = ks.map((k) => acf(ys[k], 18)), lo = Math.min(...as.flat()), hi = Math.max(...as.flat());
      const done = options(box, as.map((a) => bars(a, 120, lo, hi)), ks.indexOf(right), 'pics', api);
      return { h: 'Which ACF belongs to this series?', sub: 'Each bar is one lag, from 1 to 18.', hint: 'Follow the line for a few steps. Does a high value usually come after a high one, a low one, or neither?', check: () => ({ ok: done(), say: ACF_KIND[right][1] }) };
    } },
    shift: { name: 'Find the shift', kind: 'see', line: 'Tap where the level changed', learn: 'Changepoint-Detection', how: ['The series moves to a new level once', 'Look past the noise for the day it happened', 'Tap that day'], make(box, d, api) {
      const n = 80, size = [3.2, 2.4, 1.9, 1.55][d], tol = [4, 4, 3, 3][d], best = (y) => { let b = 1e9, at = 0; for (let k = 6; k < n - 6; k++) { const p = y.slice(0, k), q = y.slice(k), s = p.length * sd(p) ** 2 + q.length * sd(q) ** 2; if (s < b) { b = s; at = k; } } return at; };
      let k; const y = until(() => { k = int(16, 64); const s = pick([-1, 1]) * size; return range(n, (i) => 50 + 6 * ((i < k ? 0 : s) + gauss())); }, (z) => Math.abs(best(z) - k) <= 1);
      const c = chart(box, y, { step: 10, act: 'Pick the day the level changed. Use left and right.' }); let x = -1;
      const paint = () => { c.ov.innerHTML = `<line class="cut" ${at2(c, x)}/>`; api.ready(true); };
      drag(c, ([px]) => { x = clamp(c.ix(px), 1, n - 1); paint(); }); keys(c, (dx) => { x = x < 0 ? 40 : clamp(x + dx, 1, n - 1); paint(); });
      return { h: 'On which day did the level change?', sub: `Tap the chart. ${tol === 4 ? 'Four' : 'Three'} days either side counts.`, keys: 'Tap the chart, or move with the arrow keys', hint: `It is in the ${k < 40 ? 'first' : 'second'} half.`, check() {
        c.off = true; const a = mean(y.slice(0, k)), b = mean(y.slice(k));
        c.ov.innerHTML += `<path class="lv2" d="M${round(c.X(0))} ${round(c.Y(a))}H${round(c.X(k - 0.5))}V${round(c.Y(b))}H${round(c.X(n - 1))}"/>`;
        return { ok: Math.abs(x - k) <= tol, say: `It changed on day ${k + 1}, from about ${fmt(a)} to ${fmt(b)}. You said day ${x + 1}.` };
      } };
    } },
    draw: { name: 'Draw the forecast', kind: 'make', line: 'Beat last year’s copy by hand', learn: 'Benchmark-Forecasts-Naive-Seasonal-Naive-and-Drift', best: (b) => `${b}% better than last year’s copy`, how: ['You see four years of monthly data', 'Drag across the gold area to draw the next one', 'Land closer than a copy of last year'], make(box, d, api) {
      const m = until(() => monthly(60, d), (z) => { const [last, next] = [z.y.slice(36, 48), z.y.slice(48)], b = mae(last, next); return mae(z.mid.slice(48), next) < 0.62 * b && [z.y[47], mean(last), mean(last) + z.up].every((c) => mae(next.map(() => c), next) > 1.08 * b); }), y = m.y.slice(0, 48), real = m.y.slice(48), naive = y.slice(36), r = Math.max(...y) - Math.min(...y);
      const c = chart(box, y, { n: 60, lo: Math.min(Math.min(...y) - r * 0.18, ...real), hi: Math.max(Math.max(...y) + r * 0.22, ...real), lab: (i) => (i < 4 ? 'Year ' + (i + 1) : 'Next year'), act: 'Draw the next 12 months. Left and right pick a month, up and down move it.' }), g = sketch(c, 48, 12, y[47], null, r * 0.025, api);
      return { h: `${m.what}: draw the next 12 months`, sub: 'Drag across the gold area.', keys: 'Drag to draw, or use the arrow keys', hint: `Take the shape of last year and move it ${m.up > 0 ? 'up' : 'down'} by about ${fmt(Math.abs(m.up))}${d > 1 ? '. Its swings grow with the level' : ''}.`, check() {
        c.off = true; const a = mae(g, real), b = mae(naive, real), ok = a < b, best = Math.max(0, Math.round((1 - a / b) * 100));
        c.ov.innerHTML = `<path class="nv" d="${c.line(naive, 48)}"/><path class="me" d="${c.line(g, 48)}"/><path class="ln grow" pathLength="1" d="${c.line([y[47], ...real], 47)}"/>`;
        return { ok, best, key: [['ln', 'What happened'], ['me', 'You'], ['nv', 'Last year again']], say: `You missed by ${fmt(a)} on average, last year’s copy by ${fmt(b)}.${ok ? ` That is ${best}% better.` : ` Last year’s shape, moved ${m.up > 0 ? 'up' : 'down'} by ${fmt(Math.abs(m.up))}, would have won.`}` };
      } };
    } },
    gap: { name: 'Fill the gap', kind: 'make', line: 'Draw the months that went missing', learn: 'Handling-Outliers-in-Time-Series', how: ['Some months were never recorded', 'Use the other years to guess them', 'Draw them in'], make(box, d, api) {
      const len = [5, 6, 9, 12][d], need = [0.8, 0.7, 0.62, 0.55][d]; let at;
      const straight = (y) => range(len, (i) => y[at - 1] + ((y[at + len] - y[at - 1]) * (i + 1)) / (len + 1));
      const m = until(() => { at = int(13, 46 - len); return monthly(48, d); }, (z) => mae(straight(z.y), z.y.slice(at, at + len)) > 0.28 * sd(z.y) && mae(range(len, () => mean(z.y)), z.y.slice(at, at + len)) > need * mae(straight(z.y), z.y.slice(at, at + len)) && mae(z.mid.slice(at, at + len), z.y.slice(at, at + len)) < 0.3 * mae(straight(z.y), z.y.slice(at, at + len)));
      const real = m.y.slice(at, at + len), y = m.y.map((v, i) => (i >= at && i < at + len ? null : v)), known = y.filter((v) => v != null), r = Math.max(...known) - Math.min(...known);
      const c = chart(box, y, { lo: Math.min(...m.y) - r * 0.06, hi: Math.max(...m.y) + r * 0.06, lab: (i) => 'Year ' + (i + 1), act: 'Draw the missing months. Left and right pick a month, up and down move it.' }), g = sketch(c, at, len, y[at - 1], y[at + len], r * 0.025, api);
      return { h: `${m.what}: fill in the ${len} missing months`, sub: `Your miss has to be under ${Math.round(need * 100)}% of what a straight line would miss by.`, keys: 'Drag to draw, or use the arrow keys', hint: `Look at the same months in the years around it. The level ${m.up > 0 ? 'rises' : 'falls'} by about ${fmt(Math.abs(m.up))} a year.`, check() {
        c.off = true; const s = straight(m.y), a = mae(g, real), b = mae(s, real);
        c.ov.innerHTML = `<path class="nv" d="${c.line([m.y[at - 1], ...s, m.y[at + len]], at - 1)}"/><path class="me" d="${c.line(g, at)}"/><path class="ln grow" pathLength="1" d="${c.line(m.y.slice(at - 1, at + len + 1), at - 1)}"/>`;
        return { ok: a < b * need, best: Math.max(0, Math.round((1 - a / b) * 100)), key: [['ln', 'What happened'], ['me', 'You'], ['nv', 'A straight line']], say: `You missed by ${fmt(a)} on average, a straight line by ${fmt(b)}.` };
      } };
    } },
    judge: { name: 'Whose forecast won?', kind: 'make', line: 'Judge three or four by eye', learn: 'Accuracy-Metrics-MASE-RMSSE-and-Pinball-Loss', how: ['Green is what happened, gold is the forecast', 'Compare the gaps between the two lines', 'Pick the forecast with the smallest miss'], make(box, d, api) {
      const n = 18, k = d > 1 ? 4 : 3, ratio = [0.5, 0.66, 0.78, 0.8][d], sq = d === 3 || (d === 2 && rnd() < 0.5), y = until(() => range(n, (i) => 50 + 9 * wave(i, 4) + gauss() * 2.5), (z) => sd(z) > 5), wide = box.clientWidth > 560;
      const KIND = { 'Too high': () => range(n, () => 1), 'Too low': () => range(n, () => -1), 'A step late': () => y.map((v, i) => ((i ? y[i - 1] : v) - v)), 'Too jumpy': () => range(n, (i) => (i % 2 ? 1 : -1) * between(0.5, 1.5)), 'Too flat': () => y.map((v) => mean(y) - v), 'One huge miss': () => { const at = int(4, 13); return range(n, (i) => (i === at ? 11 : between(-1, 1) * 0.9)); } };
      const score = sq ? rmse : mae, names = shuffle(Object.keys(KIND).filter((x) => x !== 'One huge miss')).slice(0, k - (sq ? 1 : 0)); if (sq) names.push('One huge miss');
      /* With squared error, the one that is nearly perfect apart from a single huge miss has to lose. */
      const win = sq ? int(0, k - 2) : int(0, k - 1), one = names.map((x) => { const e = KIND[x](), z = score(e, e.map(() => 0)); return e.map((v) => v / z); }), size = names.map((_, i) => (i === win ? 2.6 : (2.6 / ratio) * between(1, d > 1 ? 1.12 : 1.3)));
      const list = names.map((x, i) => [x, y.map((v, j) => v + one[i][j] * size[i])]), order = shuffle(range(k, (i) => i)), lo = Math.min(...y, ...list.flatMap((x) => x[1])), hi = Math.max(...y, ...list.flatMap((x) => x[1])), H = wide ? clamp(room(520) / (k > 3 ? 2 : 1), 130, 220) : k > 3 ? 92 : 120, W = k > 3 || !wide ? 380 : 260;
      const pic = (f) => { const p = (v, i) => [12 + ((W - 24) * i) / (n - 1), H - 10 - ((H - 20) * (v - lo)) / (hi - lo)]; return `<svg viewBox="0 0 ${W} ${round(H)}" aria-hidden="true">${y.map((v, i) => `<path class="mis2" d="M${p(v, i).map(round).join(' ')}L${p(f[i], i).map(round).join(' ')}"/>`).join('')}<path class="ln" d="${path(y, 12, W - 12, 10, H - 10, lo, hi)}"/><path class="me" d="${path(f, 12, W - 12, 10, H - 10, lo, hi)}"/></svg><b class="nm"></b>`; };
      const done = options(box, order.map((i) => pic(list[i][1])), order.indexOf(win), k > 3 && wide ? 'four' : 'three', api);
      return { h: sq ? 'Which forecast has the lowest RMSE?' : 'Which forecast missed by the least on average?', sub: 'Green is what happened, gold is the forecast.', hint: sq ? 'RMSE squares every miss, so one huge miss costs more than many small ones.' : 'The thin lines are the misses. Picture their average length.', check() { const r = done(); named(box, order.map((i) => `${list[i][0]}: ${score(list[i][1], y).toFixed(1)}`)); return { ok: r, say: sq ? 'RMSE punishes one big miss harder than a steady run of small ones.' : 'The number is the average distance between the two lines.' }; } };
    } },
    band: { name: 'Set the band', kind: 'make', line: 'Hold just enough of the future', learn: 'Forecast-Distributions-and-Prediction-Intervals', how: ['You see past values around a steady average', 'Widen or narrow the gold band', 'Make it hold the share you are asked for'], make(box, d, api) {
      const want = pick([[80], [80, 50], [80, 50, 95], [50, 90, 95, 70]][d]), tol = [13, 9, 6, 4.5][d], lo = want - tol, hi = Math.min(99, want + tol), s = between(6, 12), m = 60 + int(0, 60), n = [60, 60, 45, 30][d], y = until(() => range(n, () => m + gauss() * s), (z) => Math.abs(sd(z) / s - 1) < 0.07 && Math.abs(mean(z) - m) < s * 0.15), next = range(20, () => m + gauss() * s);
      const c = chart(box, y, { n: n + 20, lo: m - 4 * s, hi: m + 4 * s, h: box.clientWidth < 560 ? 230 : room(440), step: 10, dots: 1, alt: `${n} past values around a steady average` }); let w;
      const sl = sliders(box, [{ t: 'Width', lo: 'Narrow', hi: 'Wide', min: 2, max: 38, step: 0.5, v: pick([3.5, 34]) }], api, ([v]) => { w = (v / 10) * s; c.un.innerHTML = `<rect class="bnd" x="${round(c.X(n - 0.5))}" y="${round(c.Y(m + w))}" width="${round(c.right - c.X(n - 0.5))}" height="${round(c.Y(m - w) - c.Y(m + w))}"/>`; });
      return { h: `Make the band hold ${want}% of the next values`, sub: 'Use how much the past values spread.', keys: 'Move the slider, or use the arrow keys', hint: `Picture the band over the past: about ${Math.round((n * (100 - want)) / 100)} of those ${n} values should fall outside.`, check() {
        sl.off(); const p = 100 * (2 * cdf(w / s) - 1), ok = p >= lo && p <= hi, inn = next.filter((v) => Math.abs(v - m) <= w).length;
        c.ov.innerHTML = next.map((v, i) => `<circle class="${Math.abs(v - m) <= w ? 'in2' : 'out'} pop2" style="animation-delay:${i * 35}ms" cx="${round(c.X(n + i))}" cy="${round(c.Y(v))}" r="4.500"/>`).join('');
        return { ok, say: `Your band holds ${Math.round(p)}% in the long run${ok ? '' : p < want ? ', so it is too narrow' : ', so it is too wide'}. This time ${inn} of 20 landed inside.` };
      } };
    } },
    shop: { name: 'Run the shop', kind: 'make', line: 'Order too many or run out', learn: 'Point-Forecasts-vs-the-Whole-Distribution', how: ['You see what sold on the last 60 days', 'Check what each item costs and earns', 'Choose how many to stock for tomorrow'], make(box, d, api) {
      const [item, verb, who] = pick(SHOPS), [p, c0, v] = pick([[[4, 2, 0], [6, 3, 0]], [[5, 1, 0], [5, 4, 0], [10, 2, 0]], [[10, 1, 0], [8, 7, 0], [6, 1, 0], [7, 6, 0]], [[9, 5, 4], [8, 6, 1], [10, 4, 3], [12, 9, 6], [10, 8, 5]]][d]), r = (p - c0) / (p - v), tol = [0.2, 0.15, 0.11, 0.085][d];
      const mu = int(34, 70), one = d > 1 ? () => Math.max(1, mu * Math.exp(gauss() * 0.34 - 0.06)) : () => Math.max(1, mu + gauss() * mu * 0.24), all = range(5000, () => Math.round(one())).sort((a, b) => a - b), past = until(() => range(60, () => Math.round(one())), (z) => Math.abs(mean(z) - mean(all)) < mu * 0.03), F = (q) => all.filter((x) => x <= q).length / all.length, best = all[Math.floor(r * all.length)];
      const earn = (q) => 30 * mean(all.map((x) => p * Math.min(x, q) + v * Math.max(0, q - x) - c0 * q)), lo = Math.max(0, Math.floor(all[25] / 5) * 5), hi = Math.ceil(all[4985] / 5) * 5, nb = Math.ceil((hi - lo) / 5), count = range(nb, (i) => past.filter((x) => x >= lo + i * 5 && x < lo + i * 5 + 5).length);
      const W = clamp(box.clientWidth, 300, 940), H = box.clientWidth < 560 ? 200 : room(480), X = (q) => 20 + ((W - 40) * (q - lo)) / (nb * 5), top = Math.max(...count);
      box.innerHTML = `<div class="deal"><span>Sells for <b>$${p}</b></span><span>Costs <b>$${c0}</b></span><span>A leftover is worth <b>$${v}</b></span></div><svg class="ch hist" viewBox="0 0 ${W} ${H}" role="img" aria-label="How many sold on the last 60 days">${count.map((k, i) => `<rect x="${round(X(lo + i * 5) + 2)}" y="${round(H - 30 - ((H - 52) * k) / top)}" width="${round((W - 40) / nb - 4)}" height="${round(((H - 52) * k) / top)}" rx="3"/>${i % (nb > 14 || W < 560 ? 4 : 2) ? '' : `<text x="${round(X(lo + i * 5))}" y="${H - 9}" text-anchor="middle">${lo + i * 5}</text>`}`).join('')}<g class="ov"></g></svg>`;
      const ov = box.querySelector('.ov'); let q;
      const sl = sliders(box, [{ t: 'Stock', min: lo, max: hi, step: 1, v: pick([0.12, 0.3, 0.5, 0.7, 0.9].map((k) => Math.round(lo + (hi - lo) * k)).filter((x) => Math.abs(F(x) - r) > tol + 0.05)), out: (x) => x }], api, ([x]) => { q = x; ov.innerHTML = `<line class="cut" x1="${round(X(q))}" x2="${round(X(q))}" y1="10" y2="${H - 30}"/>`; });
      return { h: `${who}: how many ${item} do you ${verb} for tomorrow?`, sub: 'The bars show what people wanted on the last 60 days.', keys: 'Move the slider, or use the arrow keys', hint: `Running out loses $${p - c0} on each customer. A leftover loses $${c0 - v}. Which one hurts more?`, check() {
        sl.off(); const f = F(q), ok = Math.abs(f - r) <= tol; ov.innerHTML += `<line class="tru" x1="${round(X(best))}" x2="${round(X(best))}" y1="10" y2="${H - 30}"/>`;
        return { ok, key: [['me', `You: ${q}`], ['ln', `Best: ${best}`]], say: `One more sale earns $${p - c0}, one leftover loses $${c0 - v}, so cover ${Math.round(r * 100)}% of days. You covered ${Math.round(f * 100)}%. In an average month that ${earn(q) < 0 ? 'loses' : 'earns'} $${fmt(Math.abs(earn(q)))}, and the best choice earns $${fmt(earn(best))}.` };
      } };
    } },
    tune: { name: 'Tune the fit', kind: 'model', line: 'Fit a trend and a season by hand', learn: 'Time-Series-Linear-Models-TSLM', how: ['The gold line is your model', 'Move the sliders until it follows the data', 'Get close to the best possible fit'], make(box, d, api) {
      const n = 48, L = int(40, 60) * 10, s = pick([-1, 1]) * int(4, 11) * 10, A = int(7, 15) * 10, P = int(0, 11), noise = [14, 19, 26, 34][d], tol = [1.6, 1.42, 1.32, 1.26][d], f = (v) => range(n, (i) => v.L + (v.s * (i - 23.5)) / 12 + v.A * wave(i, v.P)), y = f({ L, s, A, P }).map((v) => v + gauss() * noise), floor = mae(f({ L, s, A, P }), y);
      const pad = 1.1 * (Math.abs(s) * 2 + 190), c = chart(box, y, { h: box.clientWidth < 560 ? 210 : room(440 + [40, 80, 120, 120][d]), lo: L - pad, hi: L + pad, dots: 1, lab: (i) => 'Year ' + (i + 1), alt: 'Four years of monthly data' }); let fit;
      const defs = [['s', { t: 'Trend', min: -140, max: 140, step: 5, v: 0, out: (v) => `${v > 0 ? '+' : ''}${v} a year` }], ['A', { t: 'Swing', min: 0, max: 200, step: 5, v: 20, out: (v) => '±' + v }], ['P', { t: 'Peak', min: 0, max: 11, step: 1, v: (P + 5) % 12, out: (v) => MONTH[v].slice(0, 3) }], ['L', { t: 'Level', min: 300, max: 700, step: 10, v: L > 500 ? 380 : 620, out: (v) => v }]].slice(0, [2, 3, 4, 4][d]);
      if (d < 2) box.insertAdjacentHTML('beforeend', '<p class="live"></p>'); const live = box.querySelector('.live');
      const sl = sliders(box, defs.map((x) => x[1]), api, (v) => { const at = { L, s, A, P }; defs.forEach((x, i) => { at[x[0]] = v[i]; }); fit = f(at); c.ov.innerHTML = `<path class="me" d="${c.line(fit)}"/>`; if (live) live.innerHTML = `Average miss <b>${fmt(mae(fit, y))}</b>`; });
      return { h: 'Move your line onto the data', sub: '', keys: 'Tab to a slider, then use the arrow keys', hint: `Set the trend first. Then the swing: the data peaks in ${MONTH[P]}.`, check() { sl.off(); const m = mae(fit, y), ok = m <= floor * tol; c.un.innerHTML = `<path class="nv" d="${c.line(f({ L, s, A, P }))}"/>`; return { ok, best: Math.max(0, Math.min(100, Math.round((100 * floor) / m))), key: [['me', 'You'], ['nv', 'The best fit']], say: `You miss by ${fmt(m)} on average. The best fit misses by ${fmt(floor)}: ${s > 0 ? '+' : ''}${s} a year, a swing of ${A}, and a peak in ${MONTH[P]}.` }; } };
    } },
    alpha: { name: 'Set the smoothing', kind: 'model', line: 'Calm or quick? Choose alpha', learn: 'Simple-Exponential-Smoothing', how: ['Gold is the forecast for each next value', 'Low alpha is calm, high alpha is quick', 'Find the alpha that forecasts best'], make(box, d, api) {
      const n = 60, grid = range(49, (i) => 0.02 + i * 0.02), tol = [0.05, 0.035, 0.025, 0.018][d]; let loss, ok;
      const y = until(() => {
        const q = pick([[0, 2.5], [0, 2.5], [0, 0.45, 1, 2.5], [0.35, 0.6, 1, 1.6]][d]); let l = 50, z = range(n, () => { l += gauss() * q * 2; return l + gauss() * (q === 2.5 ? 0.5 : 2.2); }); if (q === 0 && d < 2) z = z.map((v, i) => v + (i > 30 ? 2 : 0));
        loss = grid.map((a) => rmse(ses(z, a).slice(4), z.slice(4))); const lo = Math.min(...loss); ok = loss.map((v) => v <= lo * (1 + tol)); return z;
      }, () => { const w = ok.filter(Boolean).length / 50; return w >= 0.08 && w <= [0.5, 0.42, 0.34, 0.28][d] && Math.max(...loss) / Math.min(...loss) > 1.12; });
      const bi = loss.indexOf(Math.min(...loss)), c = chart(box, y, { h: box.clientWidth < 560 ? 220 : room(440), step: 10, dots: 1, alt: 'Sixty values' }), start = ok[24] ? (ok[44] ? 0.06 : 0.9) : 0.5; let a;
      const sl = sliders(box, [{ t: 'Alpha', lo: 'Calm', hi: 'Quick', min: 0.02, max: 0.98, step: 0.02, v: start, out: (v) => v.toFixed(2) }], api, ([v]) => { a = v; c.ov.innerHTML = `<path class="me" d="${c.line(ses(y, a))}"/>`; });
      return { h: 'Which alpha forecasts the next value best?', sub: 'The gold line is the forecast, made one step before.', keys: 'Move the slider, or use the arrow keys', hint: grid[bi] > 0.55 ? 'The level really moves here. A calm line would lag behind it.' : grid[bi] < 0.3 ? 'The level hardly moves. A quick line would chase noise.' : 'The level moves, but there is noise on top. Look for something in between.', check() {
        sl.off(); const r = ok[Math.round((a - 0.02) / 0.02)], b = grid[bi]; c.un.innerHTML = r ? '' : `<path class="nv" d="${c.line(ses(y, b))}"/>`;
        return { ok: r, key: r ? null : [['me', 'You'], ['nv', `Alpha ${b.toFixed(2)}`]], say: `The best alpha is about ${b.toFixed(2)}. ${r ? 'Yours forecasts nearly as well.' : a > b ? 'Yours is higher, so it chases the noise.' : 'Yours is lower, so it lags behind.'}` };
      } };
    } },
    boxcox: { name: 'Even out the swings', kind: 'model', line: 'Find the transformation', learn: 'Box-Cox-and-Variance-Stabilizing-Transforms', how: ['The swings change size as the level grows', 'Lambda bends the scale: 1 leaves it alone, 0 is a log', 'Make the swings the same size all the way'], make(box, d, api) {
      const l0 = pick([[0], [0, 0.5], [0, 0.3, 0.5, -0.4], [-0.5, 0, 0.3, 0.6, 1]][d]), tol = [0.4, 0.3, 0.25, 0.2][d], n = 72, w0 = bc(120, l0), w1 = bc(900, l0), p = rnd() * 12, A = between(0.075, 0.1), y = range(n, (i) => unbc(w0 + (w1 - w0) * ((i / (n - 1)) * 0.9 + 0.06 + A * wave(i, p) + gauss() * A * 0.12), l0));
      const c = chart(box, scale01(y), { h: box.clientWidth < 560 ? 220 : room(440), noy: 1, lab: (i) => 'Year ' + (i + 1), alt: 'Six years of monthly data' }); let l;
      const sl = sliders(box, [{ t: 'Lambda', min: -1, max: 2, step: 0.1, v: l0 === 1 ? 0 : d > 2 ? 2 : 1, out: (v) => v.toFixed(1) }], api, ([v]) => { l = v; c.ln.setAttribute('d', c.line(scale01(y.map((x) => bc(x, l))))); });
      return { h: 'Make the swings the same size throughout', sub: '', keys: 'Move the slider, or use the arrow keys', hint: 'Compare the first year with the last. If the last one swings more, go lower.', check() {
        sl.off(); const ok = Math.abs(l - l0) <= tol + 0.001; if (!ok) c.ov.innerHTML = `<path class="me" d="${c.line(scale01(y.map((x) => bc(x, l0))))}"/>`;
        return { ok, key: ok ? null : [['ln', 'You'], ['me', `Lambda ${l0}`]], say: `Lambda is ${l0}${l0 === 0 ? ', which is a log' : l0 === 0.5 ? ', which is a square root' : l0 === 1 ? ': this series needed no change' : ''}. ${ok ? 'A model can now treat every year alike.' : l > l0 ? 'At yours the later swings are still larger.' : 'At yours the early swings are now the larger ones.'}` };
      } };
    } },
    name: { name: 'Name the model', kind: 'model', line: 'Read the ACF and the PACF', learn: 'Reading-the-ACF-and-PACF', how: ['You get both plots of one series', 'See which one fades and which one stops', 'Name the model that leaves those marks'], make(box, d, api) {
      const n = [1500, 600, 260, 140][d], all = Object.keys(MODEL), pool = [all.slice(0, 3), all.slice(0, 5), all, all][d], ok = pick(pool), list = shuffle([ok, ...shuffle(pool.filter((k) => k !== ok)).slice(0, d ? 3 : 2)]), lim = Math.max(1.96 / Math.sqrt(n), 0.06) * 1.15; let a, p;
      until(() => { const y = MODEL[ok][0](n, pick([1, 1, -1])); a = acf(y, 16); p = pacf(a); return 1; }, () => MODEL[ok][2](a, p, lim));
      const lo = Math.min(...a, ...p), hi = Math.max(...a, ...p);
      box.innerHTML = `<div class="twin"><figure><figcaption>ACF</figcaption>${bars(a, n, lo, hi)}</figure><figure><figcaption>PACF</figcaption>${bars(p, n, lo, hi)}</figure></div>`;
      const done = options(box, list.map((k) => `<span>${k}</span>`), list.indexOf(ok), 'text two', api);
      return { h: 'Which model made this series?', sub: 'Bars outside the gold lines are larger than chance would give.', hint: 'AR: the PACF stops and the ACF fades. MA: the other way round. The last bar outside the lines gives the order.', check: () => ({ ok: done(), say: `${ok}. ${MODEL[ok][1]}` }) };
    } },
    residuals: { name: 'Read the leftovers', kind: 'model', line: 'What did the model miss?', learn: 'Residual-Diagnostics-and-the-Ljung-Box-Test', how: ['A model was fitted, and this is what it left behind', 'Look for a pattern in time and in the ACF', 'Say what the model missed, if anything'], make(box, d, api) {
      const n = 96, s = [1.35, 1, 0.85, 0.72][d], all = Object.keys(LEFT), pool = d ? (d === 1 ? ['clean', 'season', 'trend', 'growing', 'bias'] : all) : ['clean', 'season', 'trend'], ok = pick(pool), list = shuffle([ok, ...shuffle(pool.filter((k) => k !== ok)).slice(0, [2, 3, 3, 4][d])]), y = until(() => LEFT[ok][1](n, s), (z) => LEFT[ok][3](z, acf(z, 18))), m = Math.max(...y.map(Math.abs));
      box.innerHTML = '<div class="twin wide"><div></div><figure><figcaption>Their ACF</figcaption></figure></div>'; const two = box.firstElementChild;
      const c = chart(two.firstElementChild, y, { h: box.clientWidth < 560 ? 180 : room(500), lo: -m, hi: m, lab: (i) => 'Year ' + (i + 1), dots: 1, noy: 1, alt: 'Residuals over eight years' }); c.un.innerHTML = `<line class="zer" x1="14" x2="${c.right}" y1="${round(c.Y(0))}" y2="${round(c.Y(0))}"/>`;
      two.lastElementChild.insertAdjacentHTML('beforeend', bars(acf(y, 18), n));
      const done = options(box, list.map((k) => `<span>${LEFT[k][0]}</span>`), list.indexOf(ok), 'text two', api);
      return { h: 'What did this model miss?', sub: 'Each point is the actual value minus the fitted one.', hint: 'Check four things: the average, the direction, the spread, and the bars at lags 1 and 12.', check: () => ({ ok: done(), say: LEFT[ok][2] }) };
    } },
    lag: { name: 'Line them up', kind: 'model', line: 'How many weeks does one lead the other?', learn: 'Lagged-Predictors-and-Transfer-Functions', how: ['The gold series moves first', 'Slide it to the right until the bends line up', 'That shift is the lag'], make(box, d, api) {
      const top = [8, 10, 13, 16][d], flip = d === 3 ? -1 : 1, n = 70, noise = [0.18, 0.3, 0.42, 0.45][d], [A, Bn] = pick(PAIRS); let L;
      const [x, y] = until(() => { L = int(2, top); let v = 0; const raw = ar(n + 24, 0.72, 1), sm = raw.map((_, i) => mean(raw.slice(Math.max(0, i - 1), i + 2))), z = sd(sm), a = sm.map((w) => w / z), b = range(n, (i) => flip * a[i + 20 - L] + gauss() * noise); v = b; return [a.slice(20, 20 + n), v]; }, ([a, b]) => { const cc = range(top + 3, (k) => { const u = a.slice(0, n - k), w = b.slice(k), mu = mean(u), mw = mean(w); return (flip * mean(u.map((q, i) => (q - mu) * (w[i] - mw)))) / (sd(u) * sd(w)); }); return cc.indexOf(Math.max(...cc)) === L && cc[L] > 0.7; });
      const all = [...x, ...y], c = chart(box, y, { h: box.clientWidth < 560 ? 220 : room(450), lo: Math.min(...all), hi: Math.max(...all), step: 10, noy: 1, alt: `${Bn} by week, with ${A.toLowerCase()} drawn over it` }); let k;
      const draw = (v) => { c.ov.innerHTML = `<path class="me" d="${c.line(x.slice(0, n - v), v)}"/>`; };
      const sl = sliders(box, [{ t: 'Shift', min: 0, max: top + 2, step: 1, v: 0, out: (v) => K.plural(v, 'week') }], api, ([v]) => { k = v; draw(v); });
      box.insertAdjacentHTML('beforeend', `<p class="lgd in"><span><i class="me"></i>${A}</span><span><i></i>${Bn}</span></p>`);
      return { h: `How many weeks does ${A.toLowerCase()} lead ${Bn.toLowerCase()}?`, sub: flip < 0 ? 'When one goes up, the other goes down.' : 'Slide the gold line until the bends match.', keys: 'Move the slider, or use the arrow keys', hint: flip < 0 ? 'Match each gold peak with a green dip.' : 'Pick one sharp peak in gold and find it again in green.', check() { sl.off(); const ok = Math.abs(k - L) <= (d < 2 ? 1 : 0); if (!ok) draw(L); return { ok, say: `${K.plural(L, 'week')}.${k === L ? '' : ` You said ${k}.`} That makes ${A.toLowerCase()} a useful predictor up to ${K.plural(L, 'week')} ahead.` }; } };
    } },
    leak: { name: 'Spot the leak', kind: 'know', line: 'Find where the future slips in', learn: 'Rolling-Origin-CV-and-the-Leakage-That-Fakes-Great-Backtests', how: ['A test is only honest if it hides the future', 'Ask what was known on the day of the forecast', 'Pick the honest test, or the one that leaks'], make(box, d, api) {
      if (d === 3 || (d > 0 && rnd() < 0.55)) {
        const q = api.q('leak', d), o = shuffle([0, 1, 2]), done = options(box, o.map((i) => `<span>${esc(q.o[i])}</span>`), o.indexOf(0), 'text', api);
        return { h: q.q, sub: '', learn: q.learn, hint: 'Put yourself on the day the forecast is made. What could you not have known yet?', check: () => ({ ok: done(), say: esc(q.why) }) };
      }
      const bad = d === 2, ok = bad ? 'overlap' : pick(d ? ['rolling', 'sliding', 'gap'] : ['rolling']), list = shuffle([ok, ...(bad ? ['rolling', 'sliding', 'gap'] : shuffle(['random', 'kfold', 'first']).slice(0, d ? 3 : 2))]);
      const done = options(box, list.map((k) => split(k) + '<b class="nm two"></b>'), list.indexOf(ok), d ? 'four' : 'three', api); box.insertAdjacentHTML('beforeend', SPLITKEY);
      return { h: bad ? 'Which of these tests leaks?' : 'Which of these tests is honest?', sub: 'Each row is one test. Time runs from left to right.', hint: bad ? 'In one of them, a month is used for both jobs.' : 'In every row, the gold has to come after all of the green.', check() { const r = done(); named(box, list.map((k) => SPLIT[k][0])); return { ok: r, say: bad ? 'One shared month is enough to flatter the model.' : 'The model may only learn from months that come before the test.' }; } };
    } },
    order: { name: 'Put it in order', kind: 'know', line: 'Steps and code, out of order', how: ['The steps are shuffled', 'Tap them in the order they happen', 'Tap one again to take it back'], make(box, d, api) {
      const q = api.q('order', d), n = q.s.length, mix = until(() => shuffle(range(n, (i) => i)), (a) => a.some((v, i) => v !== i)), seq = [];
      box.innerHTML = `<div class="ord${q.code ? ' code' : ''}">${mix.map((v) => `<button type="button" class="op" data-v="${v}"><i></i><span>${esc(q.s[v].trim())}</span></button>`).join('')}</div>`;
      const el = [...box.querySelectorAll('.op')], paint = () => { el.forEach((b) => { const k = seq.indexOf(+b.dataset.v); b.querySelector('i').textContent = k < 0 ? '' : k + 1; b.setAttribute('aria-pressed', k >= 0); }); api.ready(seq.length === n); };
      el.forEach((b) => b.addEventListener('click', () => { const v = +b.dataset.v, k = seq.indexOf(v); if (k >= 0) seq.splice(k); else seq.push(v); paint(); }));
      return { h: q.t, sub: q.code ? 'Tap the lines in the order they run.' : 'Tap the steps in order.', learn: q.learn, hint: `It starts with: ${q.s[0].trim()}`, check() {
        const ok = seq.every((v, i) => v === i), par = box.firstElementChild;
        el.sort((a, b) => a.dataset.v - b.dataset.v).forEach((b, i) => { b.disabled = true; b.querySelector('i').textContent = i + 1; b.classList.add(seq[i] === i ? 'ok' : 'no'); if (q.code) b.querySelector('span').textContent = q.s[i]; par.append(b); });
        return { ok, say: esc(q.why) };
      } };
    } },
    finish: { name: 'Finish the code', kind: 'know', line: 'One word is missing', learn: 'Forecasting-with-ETS-in-fable', how: ['Read what the code should do', 'Find the missing word', 'Pick it to fill the blank'], make(box, d, api) {
      const q = api.q('finish', d), o = shuffle([0, 1, 2]), [a, b] = q.c.split('___');
      box.innerHTML = `<pre class="cod"><code>${esc(a)}<em id="st-gap">&nbsp;</em>${esc(b)}</code></pre>`; const gap = box.querySelector('em'), done = options(box, o.map((i) => `<code>${esc(q.o[i])}</code>`), o.indexOf(0), 'text three', api, (i) => { gap.textContent = q.o[o[i]]; gap.className = 'on'; });
      return { h: q.t, sub: '', learn: q.learn, hint: `It is not ${q.o[pick([1, 2])]}.`, check() { const ok = done(); gap.textContent = q.o[0]; gap.className = ok ? 'ok' : 'no'; return { ok, say: esc(q.why) }; } };
    } },
    talk: { name: 'Interview room', kind: 'know', line: 'Pick the answer that gets you hired', how: ['Read the question and answer it out loud', 'Pick the strongest of three answers', 'See why, and what they may ask next'], make(box, d, api) {
      const q = api.q('talk', d), o = shuffle([0, 1, 2]), done = options(box, o.map((i) => `<span>${esc(q.o[i])}</span>`), o.indexOf(0), 'text', api);
      return { h: `“${q.q}”`, sub: 'Say your own answer out loud first, then pick the strongest one.', learn: q.learn, hint: 'Strong answers name a trade-off or a check. Weak ones are absolute.', check: () => ({ ok: done(), say: `${esc(q.why)}<br><b>They may ask next:</b> ${esc(q.next)}` }) };
    } },
    speed: { name: 'One minute', kind: 'know', line: 'True or false, as many as you can', learn: 'Benchmark-Forecasts-Naive-Seasonal-Naive-and-Drift', self: 1, pays: 'up to 6 XP', best: (b) => `${b} right in a minute`, how: ['True or false?', 'You have 60 seconds', 'The clock stops while you read a correction'], make(box, d, api) {
      const q = api.all('speed').filter((x) => x[3] === d || x[3] === d - 1), list = shuffle(q), miss = []; let i = 0, right = 0, run = 0, t = 60, wait = false, tm = null, over = false;
      box.innerHTML = `<div class="spd"><div class="tb"><i></i></div><p class="st" aria-live="polite"></p><p class="wy"></p>${TF.replace('@1', 'True').replace('@0', 'False')}</div>`;
      const st = box.querySelector('.st'), wy = box.querySelector('.wy'), tb = box.querySelector('.tb i'), bt = [...box.querySelectorAll('.op')];
      const show = () => { st.textContent = list[i][0]; wy.textContent = ''; bt.forEach((b) => { b.disabled = false; b.classList.remove('ok', 'no'); }); wait = false; };
      const end = () => { if (over) return; over = true; clearInterval(tm); if (miss.length) { document.getElementById('st-h').textContent = 'Worth another look'; box.innerHTML = `<div class="spd end"><ul>${miss.slice(0, 4).map((m) => `<li><b>${esc(m[0])}</b> ${m[1] ? 'True.' : 'False.'} ${esc(m[2])}</li>`).join('')}</ul></div>`; } const net = right - miss.length; api.finish({ stay: miss.length > 0, ok: net >= 6, right: Math.min(24, right), asked: Math.max(1, right + miss.length), best: right, stars: net >= 14 ? 3 : net >= 10 ? 2 : net >= 6 ? 1 : 0, say: `${right} right in a minute${miss.length ? `, ${miss.length} wrong` : ''}.` }); };
      const say = (v) => { if (wait || over) return; const z = list[i], ok = v === z[1]; wait = true; bt.forEach((b) => { b.disabled = true; if ((b.dataset.t === '1') === z[1]) b.classList.add('ok'); else if (!ok) b.classList.add('no'); }); if (ok) { right++; run++; } else { run = 0; miss.push(z); wy.textContent = z[2]; } api.beep(ok); i++; api.mark(i, right, run); setTimeout(() => { if (over) return; if (i >= list.length) end(); else show(); }, ok ? 280 : 2600); };
      bt.forEach((b) => b.addEventListener('click', () => say(b.dataset.t === '1')));
      show(); tm = setInterval(() => { if (!document.body.contains(tb)) return clearInterval(tm); if (wait && wy.textContent) return; t -= 0.1; tb.style.width = Math.max(0, (t / 60) * 100) + '%'; if (t <= 0) end(); }, 100);
      return { h: 'True or false?', sub: '', keys: 'Press T or F', stop: () => { over = true; clearInterval(tm); }, key: (e) => { if (e.key === 't' || e.key === 'ArrowLeft') say(true); if (e.key === 'f' || e.key === 'ArrowRight') say(false); } };
    } },
    memory: { name: 'From your lessons', kind: 'know', line: 'Questions you have seen before', flat: 2, pays: '2 XP each', how: ['A question from a lesson you finished', 'Right answers come back later and later', 'Wrong ones come back tomorrow'], make(box, d, api) { return api.recall(box, (list, ok) => options(box, list, ok, 'text', api)); } }
  };
  const IDS = ['parts', 'odd', 'steady', 'updown', 'match', 'shift', 'draw', 'gap', 'judge', 'band', 'shop', 'tune', 'alpha', 'boxcox', 'name', 'residuals', 'lag', 'leak', 'order', 'finish', 'talk', 'speed', 'memory'];
  /* What a round pays. functions/_lib/play.ts has the last word. */
  const pay = (id, d, n) => (id === 'speed' ? Math.floor(n / 4) : id === 'updown' ? Math.floor(n / 3) : id === 'memory' ? n * 2 : n * (d + 1));
  window.RSGames = { GAMES, IDS, pay, shuffle, pick, until, tools: { acf, pacf, third, ACF_KIND, MODEL, LEFT, MOVING, monthly, cdf, mae, sd, ses } };
})();
