/* play.js: a track's practice hub (/time-series-practice.html for Forecaster).

   Ten short games. Six draw a new series every time, so there is nothing to
   memorise and no last question; the rest come from www/play/<track>.json and
   from the reader's own finished lessons. Every game is one object in GAMES:

     make(board, d)   d is 0 to 5 and rises as they win. Draws into the board
                      and returns { h, sub, learn, check() }. check() returns
                      { ok, say } and marks the board up with the answer.
     ready(true)      a game calls this when there is something to check.

   Grading is done here and priced on the server (functions/_lib/play.ts), as
   it is for the quizzes in a lesson. GAMES[].xp only previews that price. */
(() => {
  'use strict';
  const K = window.RSKit, { esc, fmt, plural, href } = K, $ = (id) => document.getElementById(id);
  const HUB = document.body.dataset.track, demo = new URLSearchParams(location.search).get('demo');
  let B = null, S = null, me = null, courses = [], sizes = [], lessons = {}, run = null, api = {};
  const GREEN = '#146b48', GOLD = '#dc9115', SOFT = '#b7dac7';

  /* ---------- making series ---------- */
  const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = int(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
  const mae = (a, b) => mean(a.map((x, i) => Math.abs(x - b[i])));
  function ar(n, phi, s) { let x = gauss() * s, o = []; for (let i = 0; i < n + 20; i++) { x = phi * x + gauss() * s; if (i >= 20) o.push(x); } return o; }
  function walk(n, drift) { let x = 0; return range(n, () => (x += (drift || 0) + gauss())); }
  function acf(y, k) { const m = mean(y), v = y.reduce((a, x) => a + (x - m) ** 2, 0); return range(k, (h) => { let c = 0; for (let i = h + 1; i < y.length; i++) c += (y[i] - m) * (y[i - h - 1] - m); return c / v; }); }
  const cdf = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  /* Keep drawing until the picture really shows what the question asks. */
  function until(f, test) { let x; for (let i = 0; i < 400; i++) { x = f(); if (test(x)) return x; } return x; }

  /* ---------- drawing ---------- */
  const round = (v) => Math.round(v * 10) / 10;
  function chart(box, y, o) {
    const W = Math.max(300, Math.min(880, box.clientWidth || 600)), H = o.h || (W < 560 ? 250 : 330), L = 42, R = 14, T = 12, D = 30, n = o.n || y.length;
    const lo = o.lo == null ? Math.min(...y) : o.lo, hi = o.hi == null ? Math.max(...y) : o.hi, pad = (hi - lo) * 0.08 || 1, y0 = lo - pad, y1 = hi + pad;
    const X = (i) => L + ((W - L - R) * (i + 0.5)) / n, Y = (v) => T + ((H - T - D) * (y1 - v)) / (y1 - y0), iy = (p) => y1 - ((p - T) / (H - T - D)) * (y1 - y0), ix = (p) => Math.round(((p - L) / (W - L - R)) * n - 0.5);
    const raw = (y1 - y0) / 4, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw), ticks = []; for (let v = Math.ceil(y0 / st) * st; v <= y1; v += st) ticks.push(v);
    const line = (a, from) => 'M' + a.map((v, i) => round(X(i + (from || 0))) + ' ' + round(Y(v))).join('L');
    const svg = `<svg class="ch" viewBox="0 0 ${W} ${H}" ${o.act ? `tabindex="0" role="application" aria-label="${esc(o.act)}"` : 'role="img" aria-label="' + esc(o.alt || 'Line chart') + '"'}>${ticks.map((v) => `<line class="gr" x1="${L}" x2="${W - R}" y1="${round(Y(v))}" y2="${round(Y(v))}"/><text x="${L - 8}" y="${round(Y(v)) + 4}" text-anchor="end">${fmt(v)}</text>`).join('')}${range(Math.floor((n - 1) / (o.step || 12)) + 1, (i) => `<text x="${round(X(i * (o.step || 12)))}" y="${H - 8}" text-anchor="middle">${o.lab ? o.lab(i) : i * (o.step || 12) + 1}</text>`).join('')}<g class="un"></g><path class="ln" d="${line(y)}"/>${o.dots ? y.map((v, i) => `<circle class="pt" cx="${round(X(i))}" cy="${round(Y(v))}" r="3"/>`).join('') : ''}<g class="ov"></g></svg>`;
    box.innerHTML = svg; const el = box.querySelector('svg');
    const at = (e) => { const r = el.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    return { el, W, H, X, Y, ix, iy, line, T, base: H - D, right: W - R, ov: el.querySelector('.ov'), un: el.querySelector('.un'), at };
  }
  const drag = (c, f) => {
    let on = false;
    c.el.addEventListener('pointerdown', (e) => { if (c.off) return; on = true; try { c.el.setPointerCapture(e.pointerId); } catch (x) { /* a synthetic pointer */ } e.preventDefault(); c.el.focus({ preventScroll: true }); f(c.at(e), true); });
    c.el.addEventListener('pointermove', (e) => { if (on && !c.off) f(c.at(e), false); });
    ['pointerup', 'pointercancel'].forEach((k) => c.el.addEventListener(k, () => { on = false; }));
  };
  const keys = (c, f) => c.el.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (k && !c.off) { e.preventDefault(); f(k[0], k[1]); } });
  const spark = (y, w, h) => { const lo = Math.min(...y), hi = Math.max(...y); return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="ln" d="M${y.map((v, i) => round(6 + ((w - 12) * i) / (y.length - 1)) + ' ' + round(8 + ((h - 16) * (hi - v)) / (hi - lo || 1))).join('L')}"/></svg>`; };
  const bars = (a) => `<svg viewBox="0 0 190 92" aria-hidden="true"><line class="gr" x1="6" x2="184" y1="46" y2="46"/><path class="ci" d="M6 38.500H184M6 53.500H184"/>${a.map((v, i) => `<rect x="${round(9 + i * (172 / a.length))}" y="${round(Math.min(46, 46 - v * 40))}" width="${round(100 / a.length)}" height="${round(Math.max(1, Math.abs(v * 40)))}"/>`).join('')}</svg>`;
  /* A set of answers to pick from: pictures or text. */
  function options(box, list, ok, cls) {
    box.insertAdjacentHTML('beforeend', `<div class="opts ${cls || ''}">${list.map((h, i) => `<button type="button" class="op" data-i="${i}" aria-pressed="false"><i>${i + 1}</i>${h}</button>`).join('')}</div>`);
    const el = [...box.querySelectorAll('.op')]; let sel = -1;
    el.forEach((b, i) => b.addEventListener('click', () => { if (b.disabled) return; sel = i; el.forEach((x, j) => x.setAttribute('aria-pressed', j === i)); api.ready(true); }));
    return () => { el.forEach((b, i) => { b.disabled = true; b.classList.toggle('ok', i === ok); b.classList.toggle('no', i === sel && i !== ok); }); return sel === ok; };
  }
  const label = (c, i, v, t, cls, dy) => `<text class="${cls || ''}" x="${round(c.X(i))}" y="${round(c.Y(v)) + (dy || -10)}" text-anchor="end">${t}</text>`;

  /* ---------- the games ---------- */
  const PLACES = [['Ice cream sales', 6], ['Coat sales', 11], ['Hotel bookings', 7], ['Bike hires', 6], ['Gas use', 0], ['Airport passengers', 7], ['Gym sign-ups', 0], ['Umbrella sales', 10]];
  const ACF_KIND = {
    noise: [(n) => range(n, gauss), 'No memory at all, so every bar stays inside the lines.'],
    slow: [(n) => ar(n, 0.88, 1), 'Each value leans on the last one, so the bars fade away slowly.'],
    flip: [(n) => ar(n, -0.75, 1), 'High is followed by low, so the bars switch sides at every lag.'],
    season: [(n) => { const p = rnd() * 6; return range(n, (i) => 2.2 * Math.sin((i * 6.283) / 12 + p) + gauss()); }, 'It repeats every 12 steps, so the bars rise again at lag 12.'],
    trend: [(n) => { const s = pick([-1, 1]); return range(n, (i) => s * i * 0.11 + gauss() * 0.9); }, 'A trend keeps neighbors alike for a long time, so the bars stay high.']
  };
  const third = (y) => { const k = Math.floor(y.length / 3), s = sd(y); return Math.max(...[y.slice(0, k), y.slice(k, 2 * k), y.slice(2 * k)].map((a, i, z) => Math.abs(mean(a) - mean(z[(i + 1) % 3])))) / s; };
  const MOVING = {
    'A trend': (n) => { const s = pick([-1, 1]); return range(n, (i) => s * i * 0.11 + gauss()); },
    'A random walk': (n) => until(() => walk(n), (y) => third(y) > 1.5),
    'A season': (n) => range(n, (i) => 2.4 * Math.sin((i * 6.283) / 12) + gauss() * 0.6),
    'Growing swings': (n) => range(n, (i) => gauss() * (0.25 + (i / n) * 2.4)),
    'A jump in level': (n) => { const k = int(Math.floor(n * 0.35), Math.floor(n * 0.65)), s = pick([-3.4, 3.4]); return range(n, (i) => (i < k ? 0 : s) + gauss()); }
  };

  const GAMES = {
    draw: { name: 'Draw the forecast', line: 'Beat the seasonal naive by hand', xp: 15, learn: 'Benchmark-Forecasts-Naive-Seasonal-Naive-and-Drift', make(box, d) {
      const [what, peak] = pick(PLACES), base = int(2, 9) * 100, amp = base * (0.14 + rnd() * 0.14), noise = base * (0.018 + d * 0.007), k2 = (rnd() - 0.5) * 0.6;
      const up = pick([1, 1, 1, -1]) * (0.07 + rnd() * 0.07) * base;
      const all = range(60, (i) => base + (up * i) / 12 + amp * (Math.cos(((i - peak) * 6.283) / 12) + k2 * Math.cos(((i - peak) * 12.566) / 12)) + gauss() * noise), y = all.slice(0, 48), real = all.slice(48), naive = y.slice(36);
      const r = Math.max(...y) - Math.min(...y), c = chart(box, y, { n: 60, lo: Math.min(Math.min(...y) - r * 0.18, ...real), hi: Math.max(Math.max(...y) + r * 0.22, ...real), lab: (i) => (i < 4 ? 'Year ' + (i + 1) : 'Next year'), act: 'Draw the next 12 months. Left and right pick a month, up and down move it.' });
      c.un.innerHTML = `<rect class="zone" x="${round(c.X(47.5))}" y="${c.T}" width="${round(c.right - c.X(47.5))}" height="${c.base - c.T}"/>`;
      const g = range(12, () => null); let last = null, cur = -1;
      const paint = () => { const p = g.map((v, i) => (v == null ? '' : round(c.X(48 + i)) + ' ' + round(c.Y(v)))).filter(Boolean); c.ov.innerHTML = `<path class="me" d="M${round(c.X(47))} ${round(c.Y(y[47]))}L${p.join('L')}"/>${g.map((v, i) => (v == null ? '' : `<circle class="mp${i === cur ? ' cur' : ''}" cx="${round(c.X(48 + i))}" cy="${round(c.Y(v))}" r="4.500"/>`)).join('')}`; api.ready(g.every((v) => v != null)); };
      const set = (i, v) => { i = Math.max(0, Math.min(11, i)); if (last != null && last !== i) { const s = Math.sign(i - last), a = g[last]; for (let j = last + s; j !== i; j += s) g[j] = a + ((v - a) * (j - last)) / (i - last); } g[i] = v; last = i; };
      drag(c, ([x, yy], first) => { const i = c.ix(x) - 48; if (first && i < -2) return; if (first) { last = null; for (let j = 0; j < i; j++) if (g[j] == null) g[j] = y[47] + ((c.iy(yy) - y[47]) * (j + 1)) / (i + 1); } cur = -1; set(i, c.iy(Math.max(c.T, Math.min(c.base, yy)))); paint(); });
      keys(c, (dx, dy) => { cur = cur < 0 ? 0 : Math.max(0, Math.min(11, cur + dx)); if (g[cur] == null) g[cur] = cur ? g[cur - 1] : y[47]; g[cur] += dy * r * 0.025; last = cur; paint(); });
      return { h: `${what}: draw the next 12 months`, sub: 'Drag across the gold area. Your line has to land closer than a copy of last year.', check() {
        c.off = true; const a = mae(g, real), b = mae(naive, real), ok = a < b, best = Math.max(0, Math.round((1 - a / b) * 100));
        c.ov.innerHTML = `<path class="nv" d="${c.line(naive, 48)}"/><path class="me" d="${c.line(g, 48)}"/><path class="ln grow" pathLength="1" d="M${round(c.X(47))} ${round(c.Y(y[47]))}L${c.line(real, 48).slice(1)}"/>`;
        return { ok, best, key: [['ln', 'What happened'], ['me', 'You'], ['nv', 'Last year again']], say: `You missed by ${fmt(a)} on average, last year’s copy by ${fmt(b)}.${ok ? ` That is ${best}% better.` : ` Look at the ${up > 0 ? 'rise' : 'fall'} from year to year: last year’s shape, moved ${up > 0 ? 'up' : 'down'}, would have won.`}` };
      } };
    } },
    match: { name: 'Match the ACF', line: 'Which one belongs to this series?', xp: 10, learn: 'Autocorrelation-and-the-ACF', make(box, d) {
      const ks = shuffle(Object.keys(ACF_KIND)).slice(0, 4), right = pick(ks), test = { noise: (a) => a.every((v) => Math.abs(v) < 0.2), slow: (a) => a[0] > 0.72 && a[11] < 0.4 && a[5] < 0.55, flip: (a) => a[0] < -0.6 && a[1] > 0.35, season: (a) => a[11] > 0.5 && a[5] < -0.45, trend: (a) => a[11] > 0.6 };
      const ys = {}; ks.forEach((k) => { ys[k] = until(() => ACF_KIND[k][0](120), (y) => test[k](acf(y, 18))); });
      chart(box, ys[right], { h: 210, step: 20, lo: Math.min(...ys[right]), alt: 'A series of 120 values' });
      box.querySelectorAll('.ch text').forEach((t) => { if (t.getAttribute('text-anchor') === 'end') t.remove(); });
      const done = options(box, ks.map((k) => bars(acf(ys[k], 18))), ks.indexOf(right), 'pics');
      return { h: 'Which ACF belongs to this series?', sub: '', check: () => { const ok = done(); return { ok, say: ACF_KIND[right][1] }; } };
    } },
    shift: { name: 'Find the shift', line: 'Tap where the level changed', xp: 15, learn: 'Changepoint-Detection', make(box, d) {
      const n = 80, size = 2.7 - d * 0.22, best = (y) => { let b = 1e9, at = 0; for (let k = 6; k < n - 6; k++) { const p = y.slice(0, k), q = y.slice(k), s = p.length * sd(p) ** 2 + q.length * sd(q) ** 2; if (s < b) { b = s; at = k; } } return at; };
      let k; const y = until(() => { k = int(18, 62); const s = pick([-1, 1]) * size; return range(n, (i) => 50 + 6 * ((i < k ? 0 : s) + gauss())); }, (z) => Math.abs(best(z) - k) <= 1);
      const c = chart(box, y, { step: 10, act: 'Pick the day the level changed. Use left and right.' }); let x = -1;
      const paint = () => { c.ov.innerHTML = `<line class="cut" x1="${round(c.X(x))}" x2="${round(c.X(x))}" y1="${c.T}" y2="${c.base}"/>`; api.ready(true); };
      drag(c, ([px]) => { x = Math.max(1, Math.min(n - 1, c.ix(px))); paint(); }); keys(c, (dx) => { x = x < 0 ? 40 : Math.max(1, Math.min(n - 1, x + dx)); paint(); });
      return { h: 'On which day did the level change?', sub: 'Tap the chart. Four days either side counts.', check() {
        c.off = true; const ok = Math.abs(x - k) <= 4, a = mean(y.slice(0, k)), b = mean(y.slice(k));
        c.ov.innerHTML += `<path class="lv2" d="M${round(c.X(0))} ${round(c.Y(a))}H${round(c.X(k - 0.5))}V${round(c.Y(b))}H${round(c.X(n - 1))}"/>`;
        return { ok, best: Math.max(0, 100 - 5 * Math.abs(x - k)), say: `It changed on day ${k + 1}, from about ${fmt(a)} to ${fmt(b)}. You said day ${x + 1}.` };
      } };
    } },
    odd: { name: 'Spot the odd one', line: 'One value does not belong', xp: 10, learn: 'Anomaly-and-Outlier-Detection', make(box, d) {
      const n = 48, s = 0.9 + d * 0.14; let k;
      const y = until(() => { const z = range(n, (i) => 100 + i * 0.25 + 14 * Math.sin((i * 6.283) / 12) + gauss() * s * 1.6); k = int(8, n - 6); const far = 14 * Math.sin((k * 6.283) / 12); z[k] = 100 + k * 0.25 - far * 0.75 + gauss() * 2; return z; }, (z) => Math.abs(14 * Math.sin((k * 6.283) / 12)) > 8.5 - d * 0.5);
      const c = chart(box, y, { dots: 1, lab: (i) => 'Year ' + (i + 1), act: 'Pick the value that does not belong. Use left and right.' }); let x = -1;
      const paint = () => { c.ov.innerHTML = `<circle class="hit" cx="${round(c.X(x))}" cy="${round(c.Y(y[x]))}" r="10"/>`; api.ready(true); };
      drag(c, ([px, py]) => { let b = 1e9; y.forEach((v, i) => { const q = (c.X(i) - px) ** 2 + (c.Y(v) - py) ** 2; if (q < b) { b = q; x = i; } }); paint(); }); keys(c, (dx) => { x = x < 0 ? 0 : Math.max(0, Math.min(n - 1, x + dx)); paint(); });
      return { h: 'Which value does not belong?', sub: 'Tap a point.', check() {
        c.off = true; const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][k % 12], ok = x === k;
        c.ov.innerHTML += `<circle class="tru" cx="${round(c.X(k))}" cy="${round(c.Y(y[k]))}" r="10"/>`;
        return { ok, say: `${M} of year ${Math.floor(k / 12) + 1}. ${fmt(y[k])} is an ordinary value here, but not for ${M}.` };
      } };
    } },
    steady: { name: 'Find the stationary one', line: 'Three of these keep changing', xp: 10, learn: 'Stationarity-and-Unit-Root-Tests-KPSS', make(box) {
      const n = 90, bad = shuffle(Object.keys(MOVING)).slice(0, 3), ok = int(0, 3), list = bad.map((k) => [k, MOVING[k](n)]);
      list.splice(ok, 0, ['Stationary', until(() => (rnd() < 0.5 ? ar(n, 0.45, 1) : range(n, gauss)), (y) => third(y) < 0.45 && Math.abs(sd(y.slice(0, 30)) / sd(y.slice(60)) - 1) < 0.25)]);
      const done = options(box, list.map((x) => spark(x[1], box.clientWidth < 560 ? 200 : 380, 122) + '<b class="nm"></b>'), ok, 'four');
      return { h: 'Which series is stationary?', sub: '', check() { const r = done(); box.querySelectorAll('.nm').forEach((e, i) => { e.textContent = list[i][0]; }); return { ok: r, say: 'Same average, same swings, all the way along. The other three change as time passes.' }; } };
    } },
    band: { name: 'Set the band', line: 'Hold just enough of the future', xp: 10, learn: 'Forecast-Distributions-and-Prediction-Intervals', make(box, d) {
      const [want, lo, hi] = pick([[80, 70, 88], [80, 70, 88], [50, 38, 62], [95, 90, 98.5]]), s = 6 + rnd() * 6, m = 60 + int(0, 60), n = 60, y = range(n, () => m + gauss() * s), next = range(20, () => m + gauss() * s);
      const c = chart(box, y, { n: 80, lo: m - 4 * s, hi: m + 4 * s, step: 10, dots: 1, alt: 'Sixty past values around a steady average' }); let w = pick([0.35, 3.4]) * s, moved = false;
      box.insertAdjacentHTML('beforeend', `<label class="sld"><span>Narrow</span><input type="range" min="2" max="38" step="0.500" value="${round((w / s) * 10)}" aria-label="Width of the band"><span>Wide</span></label>`);
      const paint = () => { c.un.innerHTML = `<rect class="bnd" x="${round(c.X(59.5))}" y="${round(c.Y(m + w))}" width="${round(c.right - c.X(59.5))}" height="${round(c.Y(m - w) - c.Y(m + w))}"/>`; }, sl = box.querySelector('input'); paint();
      sl.addEventListener('input', () => { w = (sl.value / 10) * s; moved = true; paint(); api.ready(moved); });
      return { h: `Make the band hold ${want}% of the next values`, sub: 'Use how much the past values spread.', check() {
        sl.disabled = true; const p = 100 * (2 * cdf(w / s) - 1), ok = p >= lo && p <= hi, inn = next.filter((v) => Math.abs(v - m) <= w).length;
        c.ov.innerHTML = next.map((v, i) => `<circle class="${Math.abs(v - m) <= w ? 'in2' : 'out'} pop2" style="animation-delay:${i * 35}ms" cx="${round(c.X(60 + i))}" cy="${round(c.Y(v))}" r="4.500"/>`).join('');
        return { ok, best: Math.max(0, Math.round(100 - Math.abs(p - want))), say: `Your band holds ${Math.round(p)}% in the long run${ok ? '' : p < want ? ', so it is too narrow' : ', so it is too wide'}. This time ${inn} of 20 landed inside.` };
      } };
    } },
    order: { name: 'Put it in order', line: 'Steps and code, out of order', xp: 10, bank: 'order', make(box, d, q) {
      const n = q.s.length, mix = until(() => shuffle(range(n, (i) => i)), (a) => a.some((v, i) => v !== i)), seq = [];
      box.innerHTML = `<div class="ord${q.code ? ' code' : ''}">${mix.map((v) => `<button type="button" class="op" data-v="${v}"><i></i><span>${esc(q.s[v].trim())}</span></button>`).join('')}</div>`;
      const el = [...box.querySelectorAll('.op')], paint = () => { el.forEach((b) => { const k = seq.indexOf(+b.dataset.v); b.querySelector('i').textContent = k < 0 ? '' : k + 1; b.setAttribute('aria-pressed', k >= 0); }); api.ready(seq.length === n); };
      el.forEach((b) => b.addEventListener('click', () => { const v = +b.dataset.v, k = seq.indexOf(v); if (k >= 0) seq.splice(k); else seq.push(v); paint(); }));
      return { h: q.t, sub: q.code ? 'Tap the lines in the order they run.' : 'Tap the steps in order.', learn: q.learn, check() {
        const ok = seq.every((v, i) => v === i), par = box.firstElementChild;
        el.sort((a, b) => a.dataset.v - b.dataset.v).forEach((b, i) => { b.disabled = true; b.querySelector('i').textContent = i + 1; b.classList.add(seq[i] === i ? 'ok' : 'no'); if (q.code) b.querySelector('span').textContent = q.s[i]; par.append(b); });
        return { ok, say: q.why };
      } };
    } },
    talk: { name: 'Interview room', line: 'Pick the answer that gets you hired', xp: 10, bank: 'talk', make(box, d, q) {
      const o = shuffle([0, 1, 2]), done = options(box, o.map((i) => `<span>${esc(q.o[i])}</span>`), o.indexOf(0), 'text');
      return { h: `“${q.q}”`, sub: 'Say your own answer out loud first, then pick the strongest one.', learn: q.learn, check: () => { const ok = done(); return { ok, say: `${q.why}<br><b>They may ask next:</b> ${esc(q.next)}`, html: 1 }; } };
    } },
    speed: { name: 'One minute', line: 'True or false, as many as you can', xp: 2, max: 15, learn: 'Benchmark-Forecasts-Naive-Seasonal-Naive-and-Drift', self: 1, make(box) {
      const q = shuffle(B.speed), miss = []; let i = 0, right = 0, t = 60, wait = false, tm = null, over = false;
      box.innerHTML = '<div class="spd"><div class="tb"><i></i></div><p class="st" aria-live="polite"></p><p class="wy"></p><div class="tf"><button type="button" class="op" data-t="1">True</button><button type="button" class="op" data-t="0">False</button></div><p class="ct"></p></div>';
      const st = box.querySelector('.st'), wy = box.querySelector('.wy'), tb = box.querySelector('.tb i'), ct = box.querySelector('.ct'), bt = [...box.querySelectorAll('.op')];
      const show = () => { st.textContent = q[i][0]; wy.textContent = ''; bt.forEach((b) => { b.disabled = false; b.classList.remove('ok', 'no'); }); wait = false; };
      const end = () => { if (over) return; over = true; clearInterval(tm); box.innerHTML = `<div class="spd end">${miss.length ? `<h3>Worth another look</h3><ul>${miss.slice(0, 5).map((m) => `<li><b>${esc(m[0])}</b> ${m[1] ? 'True.' : 'False.'} ${esc(m[2])}</li>`).join('')}</ul>` : '<h3>Not one wrong.</h3>'}</div>`; api.finish({ ok: right >= 8, right: Math.min(15, right), asked: Math.max(1, right + miss.length), best: right, say: `${right} right in a minute${miss.length ? `, ${miss.length} wrong` : ''}.` }); };
      const say = (v) => { if (wait || over) return; const z = q[i], ok = v === z[1]; wait = true; bt.forEach((b) => { b.disabled = true; if ((b.dataset.t === '1') === z[1]) b.classList.add('ok'); else if (!ok) b.classList.add('no'); }); if (ok) right++; else { miss.push(z); wy.textContent = z[2]; } ct.textContent = `${right} right`; i++; setTimeout(() => { if (over) return; if (i >= q.length) end(); else show(); }, ok ? 280 : 2600); };
      bt.forEach((b) => b.addEventListener('click', () => say(b.dataset.t === '1')));
      show(); tm = setInterval(() => { if (!document.body.contains(tb)) return clearInterval(tm); if (wait && wy.textContent) return; t -= 0.1; tb.style.width = Math.max(0, (t / 60) * 100) + '%'; if (t <= 0) end(); }, 100);
      return { h: 'True or false?', sub: 'You have a minute. The clock stops when you read a correction.', stop: () => { over = true; clearInterval(tm); }, key: (e) => { if (e.key === 't' || e.key === 'ArrowLeft') say(true); if (e.key === 'f' || e.key === 'ArrowRight') say(false); } };
    } },
    memory: { name: 'From your lessons', line: 'Questions you have seen before', xp: 5, make(box) {
      const slug = due()[0], l = lessons[slug];
      return K.loadPage(slug).then((doc) => {
        const qs = K.readQuiz(doc); if (!qs.length) { S.skip.add(slug); throw new Error('no question in ' + slug); }
        const row = (S.state.recall || {})[slug] || [0, 0, 0], z = qs[row[2] % qs.length], ok = z.opts.findIndex((o) => o.i === z.ok), done = options(box, z.opts.map((o) => `<span>${o.t}</span>`), ok, 'text');
        return { h: z.q, raw: 1, sub: `From ${esc(l.short || l.title)}`, learn: slug, check() { const r = done(), next = K.nextRecall(row, r); S.state.recall = { ...S.state.recall, [slug]: next }; if (me && !demo) K.post('/api/me/learn', { recall: { [slug]: next } }).catch(() => {}); return { ok: r, html: 1, say: `${r ? z.yes : z.no} <span class="sub">Back ${r ? 'in ' + K.GAPS[next[0]] + ' days' : 'tomorrow'}.</span>` }; } };
      });
    } }
  };
  const IDS = ['draw', 'talk', 'match', 'shift', 'speed', 'band', 'odd', 'steady', 'order', 'memory'];
  const worth = (id) => GAMES[id].xp * (GAMES[id].max || 1);

  /* ---------- a round, a run of rounds ---------- */
  const rec = (id) => { let g = S.play.games.find((x) => x.track === HUB && x.game === id); if (!g) S.play.games.push((g = { track: HUB, game: id, rounds: 0, right: 0, asked: 0, best: 0 })); return g; };
  const hard = (id) => Math.min(5, Math.floor(rec(id).right / 3));
  const due = () => K.due(S.done, S.state.recall, (s) => lessons[s] && (lessons[s].steps || '').includes('q') && !S.skip.has(s));
  /* The bank, without repeats until every item has come up. */
  function next(bank) { const k = 'rs-play-' + HUB + '-' + bank, n = B[bank].length; let left = []; try { left = JSON.parse(localStorage.getItem(k)) || []; } catch (e) { /* start over */ } left = left.filter((i) => i < n); if (!left.length) left = shuffle(range(n, (i) => i)); const i = left.pop(); try { localStorage.setItem(k, JSON.stringify(left)); } catch (e) { /* repeats are fine */ } return B[bank][i]; }
  /* Eight rounds: one drawing, one interview question, the games they have
     played least, and the minute at the end. */
  function mix() {
    const rest = shuffle(IDS.filter((i) => !['draw', 'talk', 'speed', 'memory'].includes(i))).sort((a, b) => rec(a).rounds - rec(b).rounds);
    const mid = shuffle([...rest.slice(0, due().length ? 4 : 5), 'talk', ...(due().length ? ['memory'] : [])]);
    return ['draw', ...mid, 'speed'];
  }
  function begin(list, endless, first) { run = { list, at: 0, endless, first, res: [], xp: 0, combo: 0, lv: level().n, wait: [] }; RSDaily.run(true); $('stage').showModal(); document.documentElement.style.overflow = 'hidden'; round_(); K.sig('dash_click', 'play:' + (endless ? list[0] : 'mix')); }
  const segs = () => (run.endless ? '' : run.list.map((_, i) => `<i class="${run.res[i] ? (run.res[i].ok ? 'd' : 'x') : i === run.at ? 'n' : ''}"></i>`).join(''));
  function top() { $('st-segs').innerHTML = segs(); $('st-xp').innerHTML = `${run.combo > 1 ? `<span class="cmb">${run.combo} in a row</span>` : ''}<b>${fmt(run.xp)} XP</b>`; }
  function foot(html, btn, cls) { const f = $('st-foot'); f.className = 'sfoot ' + (cls || ''); f.innerHTML = `<div class="say" role="status">${html || ''}</div>${btn || ''}`; }
  let cur = null, state = 'ask';
  function round_() {
    const id = run.endless ? run.list[0] : run.list[run.at], g = GAMES[id], m = $('st-main'); state = 'ask'; cur = null; top();
    m.innerHTML = '<div class="q"><h2 id="st-h" tabindex="-1"></h2><p class="sub" id="st-sub"></p></div><div class="board" id="st-board"></div>';
    const box = $('st-board'); foot('', g.self ? '' : '<button type="button" class="go6" id="st-go" disabled>Check</button>');
    api = { ready: (v) => { const b = $('st-go'); if (b && state === 'ask') b.disabled = !v; }, finish: (r) => settle(id, r) };
    const q = run.first || (g.bank ? next(g.bank) : null); run.first = null;
    Promise.resolve().then(() => g.make(box, hard(id), q)).then((c) => { cur = { id, ...c, learn: c.learn || g.learn }; if (!cur.key) cur.key = null; $('st-h')[c.raw ? 'innerHTML' : 'textContent'] = c.h; $('st-sub').innerHTML = c.sub || ''; $('st-sub').hidden = !c.sub; m.scrollTop = 0; $('st-h').focus({ preventScroll: true }); })
      .catch((e) => { console.error('[play]', e); if (run.endless) return finish(); run.list.splice(run.at, 1); return run.at < run.list.length ? round_() : finish(); });
  }
  function settle(id, r) {
    if (state !== 'ask') return; state = 'told';
    const g = GAMES[id], n = r.right == null ? (r.ok ? 1 : 0) : r.right, xp = n * g.xp, x = rec(id), l = lessons[(cur && cur.learn) || g.learn];
    const newBest = r.best && r.best > x.best && x.rounds > 0; x.rounds++; x.right += n; x.asked += r.asked || 1; x.best = Math.max(x.best, r.best || 0);
    run.combo = r.ok ? run.combo + 1 : 0; run.res.push({ id, ok: r.ok, learn: l && !r.ok ? l.slug : null }); credit(xp);
    const body = { track: HUB, game: id, right: n, asked: r.asked || 1, best: r.best || 0 };
    run.wait.push(send(body, xp)); top();
    if (r.key) $('st-board').insertAdjacentHTML('beforeend', `<p class="lgd">${r.key.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('')}</p>`);
    foot(`<b>${r.ok ? pick(['Right.', 'Yes.', 'That’s it.', /talk|memory|order/.test(id) ? 'Correct.' : 'Good eye.']) : id === 'speed' ? 'Time.' : 'Not this time.'}</b> ${newBest ? '<span class="nb">New best.</span> ' : ''}${r.say}${!r.ok && l ? ` <a class="lnk" href="${href(l.slug)}" target="_blank" rel="noopener">Learn it: ${esc(l.short || l.title)}</a>` : ''}`, `${xp ? `<span class="xpn up2">+${xp} XP</span>` : ''}${run.endless ? '<button type="button" class="btn line" id="st-stop">Stop</button>' : ''}<button type="button" class="go6" id="st-go">${!run.endless && run.at === run.list.length - 1 ? 'Finish' : 'Next'}</button>`, r.ok ? 'ok' : 'no');
    $('st-go').focus({ preventScroll: true });
  }
  function credit(xp) { run.xp += xp; S.play.track_xp[HUB] = (S.play.track_xp[HUB] || 0) + xp; }
  /* The server has the last word on XP: the day has a ceiling. */
  function send(body, guess) {
    if (demo) return Promise.resolve();
    if (!me) { try { const w = JSON.parse(localStorage.getItem('rs-play-wait') || '[]'); w.push(body); localStorage.setItem('rs-play-wait', JSON.stringify(w.slice(-10))); } catch (e) { /* not kept */ } return Promise.resolve(); }
    return K.post('/api/me/play', body).then((r) => { credit(r.xp - guess); if (r.capped) run.capped = true; S.streak = r.streak; if (run) top(); }).catch((e) => { console.error('[play] not saved', e); credit(-guess); run.lost = true; top(); });
  }
  function go() {
    if (state === 'told') { if (RSDaily.pause()) return document.addEventListener('rsd-closed', () => run && go(), { once: true }); run.at++; return run.endless || run.at < run.list.length ? round_() : finish(); }
    if (state === 'ask' && cur && cur.check) { const r = cur.check(); settle(cur.id, r); }
  }
  function finish() {
    state = 'end'; if (cur && cur.stop) cur.stop(); const R = run;
    Promise.race([Promise.all(R.wait), new Promise((k) => setTimeout(k, 4000))]).then(() => {
      if (run !== R) return; const n = R.res.length, ok = R.res.filter((x) => x.ok).length, left = RSDaily.left(), lv = level(), up = lv.n > R.lv, miss = [...new Set(R.res.map((x) => x.learn).filter(Boolean))].slice(0, 3);
      top(); $('st-main').innerHTML = `<div class="fin">${RSDaily.dial()}<div><h2 id="st-h" tabindex="-1">${up ? `Level ${lv.n}` : `${fmt(R.xp)} XP earned`}</h2><p>${ok} of ${n} right.${left ? ` ${plural(left, 'minute')} to today’s goal.` : ''}</p>${R.capped ? '<p class="sub">You reached the most XP practice pays in a day. Keep playing if you like.</p>' : ''}${R.lost ? '<p class="err">Some rounds did not save. Check your connection.</p>' : ''}${miss.length ? `<h3>To get the ones you missed</h3>${miss.map((s) => `<a class="mis" href="${href(s)}">${RSArt.svg(lessons[s].cid, { sm: 1 })}<span><b>${esc(lessons[s].short || lessons[s].title)}</b><small>${plural(lessons[s].min || 15, 'minute')}</small></span></a>`).join('')}` : ''}</div></div>`;
      foot('', me || demo ? `<button type="button" class="btn line" id="st-stop">Done</button><button type="button" class="go6" id="st-again">Play again</button>` : '<button type="button" class="btn line" id="st-stop">Done</button><a class="go6" href="/signin.html?next=' + encodeURIComponent(location.pathname) + '">Sign in to keep your XP</a>');
      RSDaily.paint(); $('st-h').focus({ preventScroll: true }); setTimeout(RSDaily.pause, 900);
    });
  }
  function close() { if (cur && cur.stop) cur.stop(); run = null; cur = null; state = 'off'; RSDaily.run(false); $('stage').close(); document.documentElement.style.overflow = ''; draw(); }

  /* ---------- the page ---------- */
  const level = () => K.level(S.play.track_xp[HUB], sizes);
  function draw() {
    const p = S.play, n = due().length, best = (id) => { const g = rec(id); return !g.rounds ? '' : id === 'speed' ? `Best: ${g.best}` : id === 'draw' && g.best ? `Best: ${g.best}% better` : `${g.right} of ${g.asked} right`; }, left = RSDaily.left(), list = mix();
    $('hub-day').innerHTML = `${RSDaily.dial()}<div class="dt"><h2>${!left ? 'Today is done. Keep going?' : RSDaily.secs ? `${plural(left, 'minute')} to go today` : `Practice ${RSDaily.goal} minutes a day`}</h2><p>Eight short rounds, up to ${list.reduce((a, i) => a + worth(i), 0)} XP.</p><button type="button" class="go6" data-mix><i><svg class="i f" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></i>Play</button></div>${list.slice(0, 4).map((i) => `<span class="pv">${K.pic(i)}</span>`).join('')}`;
    $('hub-games').innerHTML = IDS.filter((id) => id !== 'memory' || n).map((id) => `<button type="button" class="card game" data-game="${id}"><span class="p">${K.pic(id)}</span><span class="b"><b>${GAMES[id].name}</b><small>${id === 'memory' ? plural(n, 'question') + ' waiting' : GAMES[id].line}</small><span class="f"><span class="xpn">+${id === 'speed' ? 'up to 30' : GAMES[id].xp} XP</span><span>${best(id)}</span></span></span></button>`).join('').replace('+up to', 'up to');
    const T = {}; B.talk.forEach((q, i) => { (T[q.t] = T[q.t] || []).push([q, i]); });
    $('hub-talk').innerHTML = Object.entries(T).map(([t, a]) => `<div><h3>${esc(t)}</h3><ul>${a.map(([q, i]) => `<li><button type="button" data-talk="${i}">${esc(q.q)}</button></li>`).join('')}</ul></div>`).join('');
    $('hub-sets').innerHTML = B.sets.map(([s, t, k]) => { const dn = (S.play.solved || {})[s] || 0; return `<a class="card rset" href="${href(s)}"><span class="p">${K.pic('code')}</span><span><b>${esc(t)}</b><small>${dn ? `${dn} of ${k} solved` : plural(k, 'exercise')}</small></span></a>`; }).join('');
    const lv = level(), c = courses[Math.min(lv.n, courses.length) - 1], rest = c.lessons.filter((l) => !(l.slug in S.done)).reduce((a, l) => a + (l.xp || 0), 0);
    K.navBar($('dh-xp'), { name: B.name, lv, ways: [rest ? { url: '/' + c.landing, pic: `<span class="tile">${RSArt.svg(c.course_id, { sm: 1 })}</span>`, name: c.title, line: 'Lessons', xp: `${fmt(rest)} XP` } : null, { url: href(B.sets[0][0]), pic: `<span class="tile">${K.pic('code')}</span>`, name: 'R exercises', line: `${B.sets.reduce((a, x) => a + x[2], 0)} to solve`, xp: '10 to 50 XP each' }].filter(Boolean) });
    RSDaily.paint();
  }
  document.addEventListener('click', (e) => {
    const on = (s) => e.target.closest && e.target.closest(s); let x;
    if ((x = on('[data-xp]'))) { const p = $('kit-xp'); p.hidden = !p.hidden; return x.setAttribute('aria-expanded', !p.hidden); }
    if (!on('.pop') && $('kit-xp')) $('kit-xp').hidden = true;
    if (on('[data-mix]') || on('#st-again')) { if (run && !run.endless) return begin2(mix()); if (run) return begin2(run.list, true); return begin(mix()); }
    if ((x = on('[data-game]'))) return begin([x.dataset.game], true);
    if ((x = on('[data-talk]'))) return begin(['talk'], true, B.talk[+x.dataset.talk]);
    if (on('#st-go')) return go();
    if (on('#st-stop')) return state === 'end' ? close() : finish();
    if (on('#st-x')) return run && run.res.length && state !== 'end' ? finish() : close();
  });
  function begin2(list, endless) { const keep = $('stage'); keep.close(); begin(list, endless); }
  $('stage').addEventListener('cancel', (e) => { e.preventDefault(); if (run && run.res.length && state !== 'end') finish(); else close(); });
  document.addEventListener('keydown', (e) => {
    if (!run || e.metaKey || e.ctrlKey || e.altKey) return;
    if (cur && cur.key && state === 'ask') cur.key(e);
    const k = +e.key, o = $('st-board') && $('st-board').querySelectorAll('.opts .op'); if (state === 'ask' && k && o && o[k - 1]) o[k - 1].click();
    if (e.key === 'Enter' && !/^(BUTTON|A)$/.test(document.activeElement.tagName)) { const b = $('st-go'); if (b && !b.disabled) { e.preventDefault(); go(); } }
  });

  /* ---------- boot ---------- */
  function claim() {      // rounds played before signing in, kept once
    let w = []; try { w = JSON.parse(localStorage.getItem('rs-play-wait') || '[]'); localStorage.removeItem('rs-play-wait'); } catch (e) { /* none */ }
    return w.length && !S.play.games.length ? K.post('/api/me/play', { rounds: w }).then((r) => { S.play = r.play; draw(); }).catch(() => { try { localStorage.setItem('rs-play-wait', JSON.stringify(w)); } catch (e) { /* not kept */ } }) : null;
  }
  const EMPTY = () => ({ play: { track_xp: {}, games: [] }, minutes: {}, state: {}, done: [], streak: 0 });
  function sample() {
    const s = EMPTY(), now = Date.now() / 1000; if (demo === 'new') return s; let k = 0;
    s.minutes = K.sampleDays(); s.play = { track_xp: { [HUB]: 1180 }, solved: { [B.sets[0][0]]: 32, [B.sets[1][0]]: 11 }, games: [['draw', 9, 7, 9, 41], ['match', 6, 5, 6, 0], ['speed', 4, 41, 49, 13], ['talk', 8, 6, 8, 0], ['shift', 3, 2, 3, 95]].map(([game, rounds, right, asked, best]) => ({ track: HUB, game, rounds, right, asked, best })) };
    courses.slice(0, 2).forEach((c) => c.lessons.forEach((l) => { s.done.push({ slug: l.slug, at: now - (24 - 1.5 * k++) * 86400 }); })); s.streak = 12; return s;
  }
  const signed = demo ? Promise.resolve(null) : K.fresh().then((t) => (t ? K.api('/api/me/play') : null)).catch((e) => { if (!e || !e.signedOut) console.error('[play]', e); return null; });
  Promise.all([K.soft('/courses.json', { cache: 'no-cache' }, 25000), K.soft('/www/play/' + HUB + '.json?v=' + document.body.dataset.bank, {}, 25000), signed]).then(([cs, bank, mine]) => {
    if (!cs || !bank) throw new Error('courses or questions did not load');
    B = bank; courses = K.courses(cs, HUB); sizes = courses.map((c) => c.lessons.reduce((a, l) => a + (l.xp || 0), 0));
    courses.forEach((c) => c.lessons.forEach((l) => { lessons[l.slug] = { ...l, cid: c.course_id }; }));
    me = mine; const d = demo ? sample() : me || EMPTY();
    S = { play: { solved: {}, ...d.play }, state: d.state || {}, done: {}, streak: d.streak, skip: new Set() }; (d.done || []).forEach((x) => { S.done[x.slug] = x.at; });
    RSDaily.start(d, { demo: !me, guest: !me && !demo }); if (demo && new URLSearchParams(location.search).has('goal')) { RSDaily.secs = RSDaily.target + 24; RSDaily.xp = 20; }
    draw(); if (me) claim(); if (RSDaily.secs > RSDaily.target && demo) RSDaily.party(); document.body.classList.add('ready');
    if (/^#(play|[a-z]+)$/.test(location.hash)) { const id = location.hash.slice(1); if (id === 'play') begin(mix()); else if (GAMES[id] && (id !== 'memory' || due().length)) begin([id], true); }
  }).catch((e) => { $('hub-day').innerHTML = '<p class="err">Practice did not load. Refresh the page to try again.</p>'; console.error('[play]', e); });
  window.RSPlay = { games: GAMES, ids: IDS, get s() { return S; }, tools: { until, acf, third, ACF_KIND, MOVING, cdf } };
})();
