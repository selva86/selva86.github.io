/* course-art.js: one cover per course, and it is always the plot that course
   teaches you to make or read. A decomposition is three panels, survival is a
   step curve, meta-analysis is a forest plot. Drawn from a function, not
   exported from a design tool, so a new course needs one line here and the
   image is sharp at any size.

     window.RSArt.svg(courseId, trackKey)               the cover
     window.RSArt.svg(courseId, trackKey, { sm: 1 })    a thumbnail under 90px

   The plot sits in the middle 160 x 100 and the background runs far past it,
   so give the svg a box with overflow hidden and any shape works: a wide card
   header, a tall panel, a small tile. Each track has its own light: colours
   are a deep ground, a lit side, and one warm accent that marks the point of
   the plot. */
(function () {
  'use strict';
  /* ground (dark to lit), light, plot line (bright to tint), accent (light to deep) */
  var PAL = {
    foundations: ['#131c27', '#24384d', '#48678a', '#a9d0f5', '#ffffff', '#a9c8e6', '#ffe08a', '#f2a93b'],
    analyst: ['#04252a', '#08494f', '#12807f', '#79ecd8', '#ffffff', '#7fe6d6', '#ffe08a', '#f5a53a'],
    ds: ['#04231a', '#0a4a35', '#158260', '#8af0b4', '#ffffff', '#84e8b3', '#ffe08a', '#f3a72f'],
    researcher: ['#260c14', '#5a1c29', '#a13d3f', '#ffab7d', '#ffffff', '#ffbfa3', '#ffe39a', '#f7ad45'],
    ts: ['#0a132c', '#152b5a', '#28508f', '#8dbbf2', '#ffffff', '#a9caff', '#ffd98a', '#ff9447'],
    'product-ds': ['#0a1a2e', '#0f3f66', '#1a7aa8', '#7fe0ff', '#ffffff', '#93dcf7', '#ffc59a', '#ff7f50']
  };
  var A, B, C, D, BG, SM = 0, uid = 0;
  function rng(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function n(v) { return Math.round(v * 10) / 10; }
  function seq(k, f) { var o = []; for (var i = 0; i < k; i++) o.push(f(i, k > 1 ? i / (k - 1) : 0)); return o; }
  function wide(w) { return SM ? w * 1.55 : w; }
  function lit(col) { return !SM && (col === A || col === B); }

  /* Every mark goes through these five, which is where the depth comes from:
     a lit line has a soft bloom under it, a solid shape has a shadow and a
     bright top edge, a filled area fades to nothing at its base. */
  function path(pts, col, w, extra) {
    var d = 'M' + pts.map(function (p) { return n(p[0]) + ' ' + n(p[1]); }).join('L'); col = col || A; w = wide(w || 2.6);
    var base = '" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="' + col + '"', bloom = lit(col) && !extra;
    return (bloom ? '<path d="' + d + base + ' stroke-width="' + n(w * 4.6) + '" opacity=".09"/><path d="' + d + base + ' stroke-width="' + n(w * 2.4) + '" opacity=".16"/>' : '') +
      '<path d="' + d + base + ' stroke-width="' + n(w) + '"' + (extra || '') + '/>';
  }
  function area(pts, col, op) {
    var c = !col || col === C ? A : col;
    return '<path d="M' + pts.map(function (p) { return n(p[0]) + ' ' + n(p[1]); }).join('L') + 'Z" fill="' + c.replace(')', 'f)') + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
  }
  function line(x1, y1, x2, y2, col, w, dash) { return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + (col || D) + '" stroke-width="' + n(wide(w || 1.6) * (col === D || !col ? .72 : 1)) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function rect(x, y, w, h, col, r, stroke) {
    r = r == null ? 2 : r; w = Math.max(0, w); h = Math.max(0, h); col = col || C;
    var at = function (dy) { return 'x="' + n(x) + '" y="' + n(y + dy) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + r + '"'; };
    var solid = col === A || col === B, glass = col === C;
    return (solid && !SM ? '<rect ' + at(1.8) + ' fill="#000" opacity=".2"/>' : '') + (glass && stroke ? '<rect ' + at(0) + ' fill="' + BG + '"/>' : '') + '<rect ' + at(0) + ' fill="' + (solid ? col.replace(')', 'v)') : col) + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + n(wide(1.5)) + '"' : glass && !SM ? ' stroke="#fff" stroke-opacity=".2" stroke-width=".6"' : '') + '/>' +
      (solid && !SM && w > 5 && h > 5 ? '<rect x="' + n(x + 1) + '" y="' + n(y + .5) + '" width="' + n(w - 2) + '" height=".8" rx=".4" fill="#fff" opacity=".55"/>' : '');
  }
  function dot(x, y, r, col, ring) {
    r = (r || 3) * (SM ? 1.25 : 1); col = col || A;
    var solid = col === A || col === B;
    return (solid && !SM && r > 2.4 ? '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 2.7) + '" fill="' + col.replace(')', 'h)') + '"/>' : '') +
      '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + (solid ? col.replace(')', 'r)') : col) + '"' + (ring ? ' stroke="' + ring + '" stroke-width="' + n(wide(1.9)) + '"' : '') + '/>' +
      (solid && !SM && r > 3.8 ? '<circle cx="' + n(x - r * .32) + '" cy="' + n(y - r * .36) + '" r="' + n(r * .24) + '" fill="#fff" opacity=".75"/>' : '');
  }
  function curve(f, x0, x1, k) { return seq(k || 70, function (i, t) { var x = x0 + t * (x1 - x0); return [x, f(t, x)]; }); }
  function bell(mu, sd, h, base) { return curve(function (t, x) { return base - h * Math.exp(-Math.pow((x - mu) / sd, 2) / 2); }, mu - 3.2 * sd, mu + 3.2 * sd, 80); }
  function closed(pts, base) { return pts.concat([[pts[pts.length - 1][0], base], [pts[0][0], base]]); }
  function axis(y) { y = y || 86; return line(14, y, 146, y, D, 1.6) + (SM ? '' : seq(12, function (i) { return line(20 + i * 11, y, 20 + i * 11, y + 2, D, 1); }).join('')); }
  function band(up, lo) { return up.concat(lo.slice().reverse()); }
  function bars(vals, x, w, gap, base, col, hot) { return vals.map(function (v, i) { return rect(x + i * (w + gap), base - v, w, v, i === hot ? B : (col || A), 1.8); }).join(''); }
  function node(x, y, r, col) { return dot(x, y, r || 7, BG, col || A); }
  function arrow(x1, y1, x2, y2, col, w) {
    var a = Math.atan2(y2 - y1, x2 - x1), s = 6;
    return line(x1, y1, x2, y2, col || A, w || 2.2) + path([[x2 - s * Math.cos(a - .55), y2 - s * Math.sin(a - .55)], [x2, y2], [x2 - s * Math.cos(a + .55), y2 - s * Math.sin(a + .55)]], col || A, w || 2.2, ' data-h="1"');
  }
  function season(t, k, amp) { return amp * Math.sin(t * Math.PI * 2 * k); }

  /* ---- the plots ---- */
  var M = {
    /* language */
    vector: function () { return seq(5, function (i) { return rect(16 + i * 26, 38, 23, 24, i === 2 ? B : C, 3, i === 2 ? B : A); }).join('') + seq(5, function (i) { return line(22 + i * 26, 72, 33 + i * 26, 72, i === 2 ? B : D, 2.4); }).join('') + path([[18, 22], [24, 26], [18, 30]], A, 2.6) + line(30, 30, 44, 30, A, 2.6); },
    frame: function () { return rect(22, 16, 116, 68, C, 4) + rect(22, 16, 116, 15, A, 4) + seq(3, function (i) { return line(51 + i * 29, 16, 51 + i * 29, 84, BG, 2); }).join('') + seq(3, function (i) { return line(22, 44 + i * 13.5, 138, 44 + i * 13.5, BG, 2); }).join('') + rect(82, 31, 27, 53, B, 0) + line(82, 44, 109, 44, BG, 2) + line(82, 57.5, 109, 57.5, BG, 2) + line(82, 71, 109, 71, BG, 2); },
    fnbox: function () { return dot(20, 34, 5, D) + dot(20, 50, 5, D) + dot(20, 66, 5, D) + arrow(28, 50, 48, 50) + rect(54, 26, 52, 48, C, 7, A) + path([[72, 64], [76, 42], [84, 38]], A, 2.8) + line(70, 50, 84, 50, A, 2.8) + arrow(112, 50, 132, 50, B) + dot(142, 50, 6, B); },
    importf: function () { return path([[24, 16], [50, 16], [62, 28], [62, 84], [24, 84], [24, 16]], A, 2.4) + path([[50, 16], [50, 28], [62, 28]], A, 2.4) + seq(4, function (i) { return line(31, 42 + i * 10, i % 2 ? 48 : 54, 42 + i * 10, D, 2.4); }).join('') + arrow(72, 50, 92, 50, B, 2.8) + rect(100, 28, 44, 44, C, 3) + rect(100, 28, 44, 11, A, 3) + line(114.7, 28, 114.7, 72, BG, 2) + line(129.3, 28, 129.3, 72, BG, 2) + line(100, 55, 144, 55, BG, 2); },
    strings: function () { return seq(4, function (i) { var y = 20 + i * 18, w = [30, 46, 22, 38][i]; return rect(18, y, w, 9, C, 2) + rect(22 + w, y, 26, 9, B, 2) + rect(52 + w, y, 128 - w - 36, 9, C, 2); }).join(''); },
    iterate: function () { return seq(5, function (i) { var x = 26 + i * 27; return rect(x - 9, 18, 18, 18, C, 3, A) + arrow(x, 42, x, 60, D, 2) + dot(x, 74, 9, i === 4 ? B : A); }).join(''); },
    debug: function () { return seq(5, function (i) { return line(22 + (i % 3) * 12, 22 + i * 14, [96, 118, 88, 110, 74][i], 22 + i * 14, i === 2 ? B : D, i === 2 ? 4 : 3); }).join('') + dot(126, 50, 13, 'none', B) + line(135, 60, 144, 70, B, 3.2); },
    git: function () { return path([[18, 66], [142, 66]], A, 3) + path([[44, 66], [62, 34], [98, 34], [116, 66]], B, 3) + [[22, 66], [44, 66], [80, 66], [116, 66], [138, 66]].map(function (p) { return node(p[0], p[1], 6); }).join('') + node(66, 34, 6, B) + node(94, 34, 6, B); },

    /* analysis */
    filter: function () { return seq(5, function (i) { var hot = i === 1 || i === 3; return rect(18, 16 + i * 14.4, 58, 10.5, hot ? A : C, 2); }).join('') + arrow(84, 50, 100, 50, D, 2.4) + rect(108, 36, 38, 11, A, 2) + rect(108, 52, 38, 11, B, 2); },
    joins: function () { return '<circle cx="64" cy="50" r="31" fill="' + C + '"/><circle cx="98" cy="50" r="31" fill="' + C + '"/><path d="M81 24a31 31 0 0 1 0 52 31 31 0 0 1 0-52z" fill="' + B + '"/><circle cx="64" cy="50" r="31" fill="none" stroke="' + A + '" stroke-width="2.6"/><circle cx="98" cy="50" r="31" fill="none" stroke="' + A + '" stroke-width="2.6"/>'; },
    histbox: function () { return axis(70) + bars([6, 12, 22, 36, 44, 38, 26, 16, 9, 5], 22, 10, 1.8, 70, A, 4) + line(30, 84, 122, 84, D, 2) + rect(52, 78, 32, 12, C, 2, A) + line(66, 78, 66, 90, B, 3); },
    scatter: function (r) { return line(18, 14, 18, 86, D) + axis() + seq(26, function (i) { var g = i % 2, t = r(); return dot(26 + t * 112, 78 - t * 50 - (g ? 12 : 0) + (r() - .5) * 20, 3.3, g ? B : A); }).join(''); },
    facets: function (r) { return seq(6, function (i) { var x = 18 + (i % 3) * 43, y = 16 + Math.floor(i / 3) * 36; return rect(x, y, 38, 31, C, 3) + path(curve(function (t) { return y + 24 - 16 * Math.pow(t, .5 + i * .3) + (r() - .5) * 2.4; }, x + 5, x + 33, 12), i === 4 ? B : A, 2.2); }).join(''); },
    dtable: function () { return [[A, 30], [C, 30], [B, 30]].map(function (c, i) { return rect(20 + i * 42, 30, 36, 40, c[0], 5); }).join('') + path([[14, 24], [10, 24], [10, 76], [14, 76]], A, 2.8) + path([[146, 24], [150, 24], [150, 76], [146, 76]], A, 2.8); },
    report: function () { return line(24, 18, 136, 18, A, 3) + line(24, 32, 136, 32, A, 1.8) + line(24, 84, 136, 84, A, 3) + seq(4, function (i) { var y = 42 + i * 11; return line(26, y, 54 - (i % 2) * 8, y, D, 3) + line(76, y, 90, y, D, 3) + line(114, y, 130, y, i === 2 ? B : D, 3); }).join(''); },
    panes: function (r) { return rect(18, 14, 124, 72, C, 5) + rect(24, 20, 30, 60, BG, 3) + rect(60, 20, 76, 34, BG, 3) + rect(60, 60, 35, 20, BG, 3) + rect(101, 60, 35, 20, BG, 3) + path(curve(function (t) { return 46 - 16 * t + (r() - .5) * 8; }, 66, 130, 14), A, 2.4) + bars([6, 11, 8, 13], 66, 4, 2.5, 77, A, 3) + dot(118, 70, 7, B) + seq(4, function (i) { return line(30, 30 + i * 11, 48 - i % 2 * 5, 30 + i * 11, D, 2.6); }).join(''); },
    doc: function () { return rect(58, 12, 62, 76, C, 4) + rect(42, 16, 62, 72, BG, 4, A) + line(51, 28, 82, 28, A, 3.4) + line(51, 38, 95, 38, D, 2.2) + bars([8, 15, 11, 20], 52, 7, 4, 68, A, 3) + line(51, 78, 90, 78, D, 2.2); },

    /* models */
    split: function () { return rect(18, 24, 88, 16, A, 3) + rect(110, 24, 32, 16, B, 3) + seq(3, function (i) { return seq(5, function (j) { return rect(18 + j * 25, 52 + i * 12, 22, 8, i === j ? B : C, 2); }).join(''); }).join(''); },
    fit: function (r) { var o = line(18, 14, 18, 86, D) + axis(); seq(13, function (i, t) { var x = 26 + t * 112, l = 76 - t * 52, y = l + (r() - .5) * 34; o += line(x, l, x, y, B, 1.8) + dot(x, y, 3.2, A); }); return o + line(22, 78, 142, 22, A, 2.8); },
    boundary: function (r) { var b = function (t) { return 62 - 30 * Math.sin(t * 3 - .4) + 14 * t; }, p = curve(b, 16, 144, 40); return area(closed(p, 90)) + path(p, A, 2.8) + seq(24, function () { var x = 20 + r() * 120, t = (x - 16) / 128, e = b(t), up = r() > .5, y = up ? e - 7 - r() * (e - 18) * .8 : e + 7 + r() * (78 - e) * .9; return y > 12 && y < 88 ? dot(x, y, 3.2, up ? B : A) : ''; }).join(''); },
    tree: function () { var o = '', L = [[80, 18]], l2 = [[48, 48], [112, 48]], l3 = [[32, 78], [64, 78], [96, 78], [128, 78]]; l2.forEach(function (p) { o += line(80, 18, p[0], p[1], A, 2.4); }); l3.forEach(function (p, i) { o += line(l2[i >> 1][0], 48, p[0], p[1], A, 2.4); }); L.concat(l2).forEach(function (p) { o += node(p[0], p[1], 7.5); }); return o + l3.map(function (p, i) { return rect(p[0] - 8, 70, 16, 16, i === 2 ? B : C, 3, i === 2 ? B : A); }).join(''); },
    boost: function () { var p = [[18, 24]], h = [24, 44, 57, 66, 72, 76, 79, 81]; h.forEach(function (y, i) { p.push([18 + i * 15.6, y], [18 + (i + 1) * 15.6, y]); }); return axis() + area(closed(p, 86)) + path(p, A, 2.8) + dot(142, 81, 4.5, B); },
    pipe: function () { var x = [26, 62, 98, 134]; return line(26, 50, 134, 50, A, 2.8) + x.map(function (v, i) { return i === 3 ? dot(v, 50, 12, B) : rect(v - 11, 39, 22, 22, BG, 5, A); }).join('') + path([[128, 50], [133, 55], [141, 45]], BG, 2.8); },
    engineer: function (r) { return seq(14, function () { return dot(20 + r() * 44, 20 + r() * 60, 3, D); }).join('') + arrow(72, 50, 88, 50, B, 2.8) + axis() + seq(3, function (i) { return seq(5, function (j) { return dot(104 + i * 18, 76 - j * 11, 3.6, j === i + 1 ? B : A); }).join(''); }).join(''); },
    roc: function () { var p = curve(function (t) { return 86 - 70 * Math.pow(t, .28); }, 30, 130, 50); return line(30, 14, 30, 86, D) + line(30, 86, 134, 86, D) + area(closed(p, 86)) + line(30, 86, 130, 16, D, 1.8, '4 5') + path(p, A, 3) + dot(48.5, 86 - 70 * Math.pow(.185, .28), 5, B); },
    rare: function () { return seq(60, function (i) { var x = 23 + (i % 10) * 12.7, y = 20 + Math.floor(i / 10) * 12.4; return dot(x, y, 4, i === 27 || i === 44 ? B : C); }).join(''); },
    clusters: function (r) { return [[46, 36, A], [112, 34, B], [82, 68, D]].map(function (c) { return '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="26" ry="17" fill="' + C + '"/>' + seq(10, function () { var a = r() * 6.28, q = Math.sqrt(r()); return dot(c[0] + Math.cos(a) * q * 20, c[1] + Math.sin(a) * q * 12, 3, c[2]); }).join(''); }).join(''); },
    shap: function () { return line(80, 12, 80, 88, D, 1.8) + [[34, 1], [-26, 1], [20, 0], [-14, 0], [9, 0]].map(function (v, i) { return rect(v[0] > 0 ? 81 : 79 + v[0] * 1.5, 16 + i * 14.4, Math.abs(v[0]) * 1.5, 9.5, v[0] > 0 ? A : B, 2); }).join(''); },
    monitor: function (r) { return seq(6, function (i) { var x = 18 + (i % 3) * 43, y = 18 + Math.floor(i / 3) * 34; return line(x, y + 26, x + 36, y + 26, D, 1.4) + path(curve(function (t) { return y + 14 - (i === 4 && t > .6 ? 14 * (t - .6) * 2.5 : 0) + (r() - .5) * 8; }, x, x + 36, 11), i === 4 ? B : A, 2.2); }).join(''); },
    quantiles: function (r) { var o = axis(); seq(24, function (i, t) { o += dot(24 + t * 114, 74 - t * 28 + (r() - .5) * (8 + t * 54), 2.6, D); }); return o + [[-.34, A], [0, B], [.34, A]].map(function (q) { return path([[20, 76 - q[0] * 14], [142, 46 + q[0] * 90 - 0]], q[1], 2.6); }).join(''); },
    margin: function (r) { var o = area([[52, 86], [92, 14], [120, 14], [80, 86]]) + line(66, 86, 106, 14, A, 2.8) + line(52, 86, 92, 14, A, 1.6, '4 5') + line(80, 86, 120, 14, A, 1.6, '4 5'); seq(9, function () { o += dot(20 + r() * 34, 18 + r() * 46, 3.4, A) + dot(112 + r() * 30, 38 + r() * 44, 3.4, B); }); return o; },
    km: function () { function s(h) { var p = [[20, 16]], y = 16; h.forEach(function (d, i) { p.push([20 + (i + 1) * 15, y]); y += d; p.push([20 + (i + 1) * 15, y]); }); return p; } return line(20, 14, 20, 86, D) + line(20, 86, 146, 86, D) + path(s([6, 8, 5, 10, 7, 6, 8, 4]), A, 3) + path(s([2, 4, 3, 5, 3, 4, 3, 3]), B, 3) + line(80, 45, 80, 55, A, 2.2) + line(110, 37, 110, 45, B, 2.2); },
    bayes: function () { var p = bell(56, 20, 30, 84), q = bell(92, 12, 64, 84); return axis(84) + area(closed(q, 84)) + path(p, D, 2.6, ' stroke-dasharray="5 5"') + path(q, A, 3) + line(92, 20, 92, 84, B, 2.6); },
    agent: function () { var p = [[34, 26], [126, 26], [34, 76], [126, 76]]; return p.map(function (q) { return line(80, 50, q[0], q[1], A, 2.4); }).join('') + p.map(function (q) { return rect(q[0] - 11, q[1] - 9, 22, 18, C, 4, A); }).join('') + dot(80, 50, 15, B) + path([[74, 50], [79, 55], [87, 45]], BG, 3); },
    bandit: function () { return axis() + [[34, 34], [66, 46], [98, 62], [130, 30]].map(function (b, i) { return rect(b[0] - 11, 86 - b[1], 22, b[1], i === 2 ? B : A, 2) + line(b[0], 86 - b[1] - 9, b[0], 86 - b[1] + 9, i === 2 ? A : D, 2.2); }).join(''); },
    did: function () { return axis() + line(82, 14, 82, 86, D, 1.8, '4 5') + path([[20, 72], [82, 60], [142, 48]], A, 2.8) + path([[20, 54], [82, 42]], B, 2.8) + path([[82, 42], [142, 30]], B, 2, ' stroke-dasharray="4 5"') + path([[82, 42], [142, 14]], B, 2.8) + line(146, 16, 146, 29, B, 2.4); },
    drift: function () { var p = bell(58, 15, 58, 84), q = bell(100, 17, 50, 84); return axis(84) + area(closed(p, 84)) + path(p, A, 2.8) + path(q, B, 2.8) + arrow(64, 16, 92, 16, D, 2.2); },
    anomaly: function (r) { var p = curve(function (t) { return 62 + season(t, 4, 7) + (r() - .5) * 6; }, 16, 144, 44); p[29][1] = 20; return axis() + path(p, A, 2.4) + dot(p[29][0], 20, 9, 'none', B) + dot(p[29][0], 20, 3.6, B); },
    interval: function (r) { var f = function (t) { return 60 - 30 * t + 10 * Math.sin(t * 7); }; return area(band(curve(function (t) { return f(t) - 13; }, 18, 142, 30), curve(function (t) { return f(t) + 13; }, 18, 142, 30))) + path(curve(f, 18, 142, 40), A, 2.8) + seq(15, function (i, t) { return dot(20 + t * 120, f(t) + (r() - .62) * 14, 3, i === 9 ? B : A); }).join(''); },

    /* product */
    drop: function (r) { var p = curve(function (t) { return (t < .62 ? 34 : 62) + (r() - .5) * 8; }, 16, 144, 30); return axis() + path(p, A, 2.8) + line(100, 34, 100, 62, B, 2.6) + line(95, 34, 105, 34, B, 2.6) + line(95, 62, 105, 62, B, 2.6); },
    funnel: function () { return [[120, A], [88, A], [56, A], [30, B]].map(function (f, i) { return rect(80 - f[0] / 2, 16 + i * 18, f[0], 14, f[1], 3); }).join(''); },
    power: function () { var p = curve(function (t) { return 84 - 66 / (1 + Math.exp(-(t - .42) * 11)); }, 24, 142, 60); return line(24, 14, 24, 84, D) + line(24, 84, 144, 84, D) + line(24, 31, 88, 31, B, 1.8, '4 5') + line(88, 31, 88, 84, B, 1.8, '4 5') + path(p, A, 3) + dot(88, 31, 5, B); },
    uniform: function (r) { return axis() + seq(10, function (i) { var v = 30 + (r() - .5) * 11; return rect(22 + i * 12, 86 - v, 10, v, i === 0 ? B : A, 1.5); }).join('') + line(18, 56, 146, 56, D, 1.8, '4 5'); },
    narrow: function () { return line(80, 12, 80, 88, D, 1.8, '4 5') + [48, 36, 25, 15].map(function (w, i) { var y = 22 + i * 18.5, c = 94 - i; return line(c - w, y, c + w, y, i === 3 ? B : A, 3) + dot(c, y, 4.6, i === 3 ? B : A); }).join(''); },
    network: function () { var p = [[38, 30], [66, 20], [58, 50], [32, 64], [98, 32], [124, 24], [128, 56], [100, 66], [72, 78]], e = [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3], [4, 5], [5, 6], [6, 7], [4, 7], [2, 4], [7, 8], [3, 8]]; return e.map(function (q) { return line(p[q[0]][0], p[q[0]][1], p[q[1]][0], p[q[1]][1], D, 2); }).join('') + p.map(function (q, i) { return dot(q[0], q[1], 6.5, i > 3 && i < 8 ? B : A); }).join(''); },
    segments: function () { return line(66, 12, 66, 88, D, 1.8, '4 5') + [[66, 14, D], [84, 12, A], [112, 15, B], [58, 13, D], [96, 11, A]].map(function (v, i) { var y = 19 + i * 15.5; return line(v[0] - v[1], y, v[0] + v[1], y, v[2], 3) + rect(v[0] - 4, y - 4, 8, 8, v[2], 1.5); }).join(''); },
    rdd: function (r) { return axis() + line(80, 14, 80, 86, D, 1.8, '4 5') + seq(11, function (i, t) { return dot(22 + t * 54, 74 - t * 14 + (r() - .5) * 12, 2.8, D) + dot(84 + t * 54, 40 - t * 14 + (r() - .5) * 12, 2.8, D); }).join('') + path([[20, 75], [80, 60]], A, 3) + path([[80, 40], [142, 25]], B, 3); },
    novelty: function () { return axis() + line(18, 60, 144, 60, D, 1.8, '4 5') + path(curve(function (t) { return 60 - 42 * Math.exp(-t * 4.2); }, 18, 144), A, 3) + path(curve(function (t) { return 60 - 20 * (1 - Math.exp(-t * 4)); }, 18, 144), B, 3); },
    decision: function () { return node(24, 50, 7) + line(31, 47, 68, 28, A, 2.6) + line(31, 53, 68, 72, A, 2.6) + rect(68, 20, 16, 16, C, 3, A) + rect(68, 64, 16, 16, C, 3, A) + line(84, 28, 116, 18, D, 2.2) + line(84, 28, 116, 40, D, 2.2) + line(84, 72, 116, 62, D, 2.2) + line(84, 72, 116, 84, D, 2.2) + rect(118, 12, 26, 10, B, 2) + rect(118, 35, 14, 10, C, 2) + rect(118, 57, 18, 10, C, 2) + rect(118, 79, 8, 10, C, 2); },

    /* statistics */
    binom: function () { var v = [2, 6, 14, 27, 42, 54, 57, 50, 36, 22, 11, 5]; return axis() + bars(v, 20, 8.6, 1.6, 86, C) + path(bell(80, 21, 62, 86), A, 3) + line(80, 24, 80, 86, B, 2.4, '4 5'); },
    boot: function () { var v = [3, 8, 18, 32, 48, 58, 50, 33, 19, 9, 4]; return axis(74) + bars(v, 22, 9, 1.7, 74, A) + line(44, 84, 118, 84, B, 3) + line(44, 80, 44, 88, B, 3) + line(118, 80, 118, 88, B, 3); },
    cis: function (r) { return line(80, 10, 80, 90, D, 1.8, '4 5') + seq(9, function (i) { var c = i === 5 ? 108 : 80 + (r() - .5) * 24, y = 15 + i * 8.8, k = i === 5 ? B : A; return line(c - 17, y, c + 17, y, k, 2.6) + dot(c, y, 2.8, k); }).join(''); },
    tail: function () { var p = bell(80, 20, 64, 84), t = p.filter(function (q) { return q[0] >= 108; }); return axis(84) + area(closed(p, 84)) + path([[t[0][0], 84]].concat(t, [[t[t.length - 1][0], 84]]), B, .6, ' style="fill:' + B + '"') + path(p, A, 3) + line(108, 52, 108, 84, B, 2.4); },
    flow: function () { return rect(62, 12, 36, 18, C, 4, A) + path([[80, 30], [80, 40], [40, 40], [40, 50]], A, 2.4) + path([[80, 40], [120, 40], [120, 50]], A, 2.4) + rect(22, 50, 36, 16, C, 4, A) + rect(102, 50, 36, 16, B, 4) + line(40, 66, 40, 76, A, 2.4) + line(120, 66, 120, 76, B, 2.4) + dot(40, 82, 5, A) + dot(120, 82, 5, B); },
    boxes: function () { return axis() + [[34, 56, 20], [66, 48, 24], [98, 30, 18], [130, 44, 22]].map(function (b, i) { return line(b[0], b[1] - b[2], b[0], b[1] + b[2], D, 2.2) + rect(b[0] - 10, b[1] - b[2] * .55, 20, b[2] * 1.1, i === 2 ? B : C, 2, i === 2 ? B : A) + line(b[0] - 10, b[1], b[0] + 10, b[1], i === 2 ? BG : A, 2.6); }).join(''); },
    qq: function (r) { return line(22, 82, 140, 18, D, 2, '4 5') + seq(20, function (i, t) { var z = (t - .5) * 2, y = 50 - z * 32 - (Math.abs(z) > .78 ? z * 12 : 0); return dot(81 + z * 57, y + (r() - .5) * 2, 3.2, Math.abs(z) > .78 ? B : A); }).join(''); },
    spline: function (r) { var f = function (t) { return t < .35 ? 74 - 70 * t : t < .7 ? 49.5 - 10 * Math.sin((t - .35) * 9) : 50 - 80 * (t - .7); }; return axis() + seq(18, function (i, t) { return dot(20 + t * 122, f(t) + (r() - .5) * 18, 2.6, D); }).join('') + path(curve(f, 20, 142, 50), A, 3) + [.35, .7].map(function (k) { return dot(20 + k * 122, f(k), 5, B); }).join(''); },
    logistic: function (r) { return line(18, 22, 144, 22, D, 1.6) + line(18, 78, 144, 78, D, 1.6) + seq(12, function (i, t) { var one = t + (r() - .5) * .5 > .5; return dot(24 + t * 114, one ? 22 : 78, 3.4, one ? B : D); }).join('') + path(curve(function (t) { return 78 - 56 / (1 + Math.exp(-(t - .5) * 11)); }, 20, 142), A, 3); },
    slopes: function () { return axis() + [[70, 40], [62, 24], [78, 58], [54, 34], [72, 26]].map(function (s) { return line(22, s[0], 140, s[1], D, 2); }).join('') + line(22, 67, 140, 36, B, 3.4); },
    smooth: function () { var f = function (t) { return 52 + 22 * Math.sin(t * 6.4 + .4) * (1 - t * .3); }; return axis() + area(band(curve(function (t) { return f(t) - 6 - 9 * Math.abs(t - .5); }, 18, 142, 34), curve(function (t) { return f(t) + 6 + 9 * Math.abs(t - .5); }, 18, 142, 34))) + path(curve(f, 18, 142), A, 3) + seq(22, function (i, t) { return line(22 + t * 116, 86, 22 + t * 116, 81, i % 6 ? D : B, 1.8); }).join(''); },
    hdi: function () { var p = curve(function (t) { return 80 - 5700 * Math.pow(t, 2) * Math.exp(-t * 7.2); }, 18, 144, 70), i = p.filter(function (q) { return q[0] > 30 && q[0] < 96; }); return axis(80) + area([[i[0][0], 80]].concat(i, [[i[i.length - 1][0], 80]])) + path(p, A, 3) + line(30, 88, 96, 88, B, 3.4) + dot(54, 88, 4.4, B); },
    latin: function () { return seq(16, function (i) { var x = i % 4, y = i >> 2, k = (x + y) % 4; return rect(38 + x * 21.5, 9 + y * 21, 18.5, 18, k === 0 ? B : k === 1 ? A : k === 2 ? D : C, 3); }).join(''); },
    dag: function () { return arrow(74, 27, 40, 64, A, 2.6) + arrow(86, 27, 120, 64, A, 2.6) + arrow(46, 74, 111, 74, B, 3) + node(80, 20, 9) + node(34, 74, 9) + dot(124, 74, 10, B); },
    biplot: function (r) { return line(20, 54, 140, 54, D) + line(80, 12, 80, 88, D) + seq(18, function () { return dot(34 + r() * 92, 24 + r() * 56, 2.6, D); }).join('') + arrow(80, 54, 128, 26, A, 2.8) + arrow(80, 54, 120, 74, A, 2.8) + arrow(80, 54, 44, 22, B, 2.8); },
    forest: function () { return line(80, 10, 80, 82, D, 1.8, '4 5') + [[92, 26, 6], [70, 18, 8], [100, 14, 10], [88, 22, 7]].map(function (v, i) { var y = 17 + i * 15; return line(v[0] - v[1], y, v[0] + v[1], y, A, 2.4) + rect(v[0] - v[2] / 2, y - v[2] / 2, v[2], v[2], A, 1); }).join('') + path([[76, 82], [92, 75], [108, 82], [92, 89], [76, 82]], B, 1.4, ' style="fill:' + B + '"'); },

    /* time series */
    series: function (r) { return axis() + path(curve(function (t) { return 72 - 36 * t + season(t, 5, 9) + (r() - .5) * 4; }, 16, 144, 60), A, 2.8) + seq(5, function (i) { return line(29 + i * 25.6, 84, 29 + i * 25.6, 88, D, 2); }).join('') + dot(143, 34, 4.6, B); },
    decompose: function (r) { return path(curve(function (t) { return 28 - 14 * t + 5 * Math.sin(t * 3); }, 18, 142), A, 3) + line(18, 38, 142, 38, D, 1.4) + path(curve(function (t) { return 52 + season(t, 6, 7); }, 18, 142, 80), B, 2.6) + line(18, 66, 142, 66, D, 1.4) + seq(32, function (i, t) { var v = (r() - .5) * 14; return line(18 + t * 124, 79, 18 + t * 124, 79 + v, A, 2); }).join(''); },
    folds: function () { return seq(5, function (i) { var y = 18 + i * 15.4, w = 40 + i * 15; return rect(18, y, w, 9, A, 2) + rect(21 + w, y, 16, 9, B, 2) + rect(40 + w, y, Math.max(0, 142 - 40 - w), 9, C, 2); }).join(''); },
    trendreg: function (r) { return axis() + path(curve(function (t) { return 72 - 40 * t + (r() - .5) * 15; }, 18, 142, 34), D, 2.2) + line(18, 72, 142, 32, A, 3) + [4, 9].map(function (i) { return rect(18 + i * 10, 14, 9, 72, B, 1) ; }).join('').replace(/\/>/g, ' opacity=".35"/>'); },
    decay: function () { return axis() + seq(11, function (i) { var v = 64 * Math.pow(.74, 10 - i); return rect(20 + i * 11.4, 86 - v, 8.6, v, i === 10 ? B : A, 1.5); }).join(''); },
    acf: function () { var v = [40, 27, 16, 6, -5, 4, 15, 24, 14, 5, -4]; return line(16, 58, 146, 58, D, 2) + line(16, 46, 146, 46, D, 1.6, '4 5') + line(16, 70, 146, 70, D, 1.6, '4 5') + v.map(function (h, i) { var x = 24 + i * 11.4; return line(x, 58, x, 58 - h, i === 7 ? B : A, 3.4) + dot(x, 58 - h, 3.4, i === 7 ? B : A); }).join(''); },
    holidays: function (r) { var p = curve(function (t) { return 64 + season(t, 7, 5) + (r() - .5) * 3; }, 16, 144, 60); [14, 34, 54].forEach(function (i) { p[i][1] -= 34; p[i - 1][1] -= 13; p[i + 1][1] -= 13; }); return axis() + path(p, A, 2.6) + [14, 34, 54].map(function (i) { return dot(p[i][0], p[i][1], 4.4, B); }).join(''); },
    filterline: function (r) { var f = function (t) { return 60 - 24 * Math.sin(t * 4) + 6 * t; }; return axis() + area(band(curve(function (t) { return f(t) - 9; }, 18, 142, 30), curve(function (t) { return f(t) + 9; }, 18, 142, 30))) + seq(24, function (i, t) { return dot(20 + t * 120, f(t) + (r() - .5) * 28, 2.7, D); }).join('') + path(curve(f, 18, 142), A, 3) + dot(142, f(1), 4.8, B); },
    spectrum: function (r) { return axis() + path(curve(function (t) { return 82 - 62 * Math.exp(-Math.pow((t - .24) / .022, 2)) - 34 * Math.exp(-Math.pow((t - .5) / .02, 2)) - 16 * Math.exp(-Math.pow((t - .75) / .02, 2)) - r() * 5; }, 16, 144, 130), A, 2.4) + dot(46.7, 18, 4.6, B); },
    volatility: function (r) { return line(16, 50, 144, 50, D, 1.4) + seq(58, function (i, t) { var s = 5 + 30 * Math.exp(-Math.pow((t - .36) / .08, 2)) + 20 * Math.exp(-Math.pow((t - .78) / .06, 2)), v = (r() - .5) * 2 * s; return line(18 + t * 124, 50, 18 + t * 124, 50 + v, Math.abs(t - .36) < .1 ? B : A, 2); }).join(''); },
    multi: function (r) { return axis() + [[30, A, 0], [48, B, 1.1], [66, D, 2.2]].map(function (s) { return path(curve(function (t) { return s[0] + 9 * Math.sin(t * 9 + s[2]) + (r() - .5) * 3; }, 18, 142, 44), s[1], 2.8); }).join(''); },
    hier: function () { var o = '', c = [[40, 50], [80, 50], [120, 50]], l = [28, 52, 80, 108, 132], q = [0, 0, 1, 2, 2]; c.forEach(function (p) { o += line(80, 22, p[0], p[1], A, 2.4); }); l.forEach(function (x, i) { o += line(c[q[i]][0], 50, x, 78, A, 2.4); }); return o + rect(68, 14, 24, 16, B, 4) + c.map(function (p) { return rect(p[0] - 10, 43, 20, 14, BG, 3, A); }).join('') + l.map(function (x) { return dot(x, 79, 6, A); }).join(''); },
    neural: function () { var a = [30, 50, 70].map(function (y) { return [30, y]; }), b = [20, 40, 60, 80].map(function (y) { return [76, y]; }), o = ''; a.forEach(function (p) { b.forEach(function (q) { o += line(p[0], p[1], q[0], q[1], D, 1.3); }); }); b.forEach(function (q) { o += line(q[0], q[1], 118, 50, D, 1.6); }); return o + a.map(function (p) { return dot(p[0], p[1], 6, A); }).join('') + b.map(function (p) { return dot(p[0], p[1], 6, A); }).join('') + dot(120, 50, 9, B); },
    shift: function (r) { var p = curve(function (t) { return (t < .52 ? 66 : 38) + (r() - .5) * 9; }, 16, 144, 46); return axis() + line(82, 12, 82, 86, B, 2.2, '4 5') + path(p, A, 2.6) + line(82, 66, 144, 66, D, 2.2, '4 5'); },
    fan: function (r) { var h = curve(function (t) { return 60 - 8 * t + (r() - .5) * 14; }, 16, 84, 22), e = h[21][1]; return axis() + area([[84, e], [144, e - 34], [144, e + 22]]) + area([[84, e], [144, e - 22], [144, e + 9]], B, '.55') + path(h, A, 2.8) + path([[84, e], [144, e - 7]], B, 2.8); }
  };

  var MAP = {
    'nr-basics': 'vector', 'nr-structures': 'frame', 'nr-programming': 'fnbox', 'nr-import': 'importf', 'nr-strings': 'strings', 'nr-iteration': 'iterate', 'nr-debugging': 'debug', 'nr-workflow': 'git',
    'da-dplyr': 'filter', 'da-joins': 'joins', 'da-eda': 'histbox', 'da-ggplot': 'scatter', 'da-ggplot2-adv': 'facets', 'da-datatable': 'dtable', 'da-tables': 'report', 'da-dashboards': 'panes', 'da-communicate': 'doc',
    'ds-ml-workflow': 'split', 'ds-regression': 'fit', 'ds-classification': 'boundary', 'random-forest': 'tree', 'ds-boosting': 'boost', 'ds-tidymodels': 'pipe', 'ds-feature-engineering': 'engineer', 'ds-evaluation-tuning': 'roc', 'ds-imbalanced-classification': 'rare', 'ds-unsupervised': 'clusters', 'ds-causal': 'dag', 'ds-interpretability': 'shap', 'ds-production': 'monitor', 'ds-reg-glm-expert': 'quantiles', 'ds-advanced-supervised': 'margin', 'ds-survival': 'km', 'ds-bayesian': 'bayes', 'llm-agents': 'agent', 'ds-experimentation': 'bandit', 'ds-causal-decisions': 'did', 'ds-robustness-drift': 'drift', 'ds-anomaly': 'anomaly', 'ds-uncertainty': 'interval',
    'pds-sense': 'drop', 'pds-metrics': 'funnel', 'pds-design': 'power', 'pds-trust': 'uniform', 'pds-sensitivity': 'narrow', 'pds-interference': 'network', 'pds-heterogeneity': 'segments', 'pds-causal': 'rdd', 'pds-longterm': 'novelty', 'pds-decision': 'decision',
    'res-probability': 'binom', 'res-estimation': 'boot', 'res-inference': 'cis', 't-test': 'tail', 'res-test-selection': 'flow', 'res-anova': 'boxes', 'res-linear-models': 'qq', 'res-model-strategy': 'spline', 'res-glm': 'logistic', 'res-mixed': 'slopes', 'res-additive': 'smooth', 'res-bayes': 'hdi', 'res-design': 'latin', 'res-causal': 'dag', 'res-survival': 'km', 'res-multivariate': 'biplot', 'res-reporting': 'forest',
    'ts-foundations': 'series', 'ts-decomposition': 'decompose', 'ts-toolbox': 'folds', 'ts-regression': 'trendreg', 'ts-ets': 'decay', 'ts-arima': 'acf', 'ts-dynamic': 'holidays', 'ts-statespace': 'filterline', 'ts-spectral': 'spectrum', 'ts-volatility': 'volatility', 'ts-multivariate': 'multi', 'ts-hierarchical': 'hier', 'ts-ml': 'neural', 'ts-intervention': 'shift', 'ts-expert': 'fan', 'ts-production': 'monitor',
    'handbook-assumptions': 'qq', 'handbook-multiplicity': 'uniform'
  };

  function drift(hex, deg) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }), a = deg * Math.PI / 180, k = Math.cos(a), q = Math.sin(a), w = 1 / 3, z = Math.sqrt(w) * q, o = 1 - k;
    var m = [[k + o * w, w * o - z, w * o + z], [w * o + z, k + o * w, w * o - z], [w * o - z, w * o + z, k + o * w]];
    return '#' + m.map(function (r) { return ('0' + Math.round(Math.max(0, Math.min(1, r[0] * c[0] + r[1] * c[1] + r[2] * c[2])) * 255).toString(16)).slice(-2); }).join('');
  }
  function grad(id, stops, box) {
    return '<linearGradient id="' + id + '" ' + (box || 'gradientUnits="userSpaceOnUse" x1="12" y1="10" x2="148" y2="92"') + '>' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>'; }).join('') + '</linearGradient>';
  }
  function orb(id, col, op) { return '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + col + '" stop-opacity="' + op + '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient>'; }
  function cover(id, key, sm) {
    var r = rng(id + key), turn = (r() - .62) * 14, P = (PAL[key] || PAL.ds).map(function (c, i) { return i < 4 ? drift(c, turn) : c; }), u = 'ca' + (++uid), V = 'x1="0" y1="0" x2="0" y2="1"', down = 'gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="88"';
    SM = sm ? 1 : 0; A = 'url(#' + u + 'a)'; B = 'url(#' + u + 'b)'; C = 'url(#' + u + 'c)'; D = 'rgba(255,255,255,.42)'; BG = P[1];
    var ang = r() * .9 + .35, cx = 80 + Math.cos(ang) * 105, cy = 50 - Math.sin(ang) * 80;          // where the light comes from
    var defs = grad(u + 'g', [[0, P[0]], [.52, P[1]], [1, P[2]]], 'gradientUnits="userSpaceOnUse" x1="' + n(160 - cx) + '" y1="' + n(100 - cy) + '" x2="' + n(cx) + '" y2="' + n(cy) + '"') +
      orb(u + 'o', P[3], sm ? .34 : .42) + orb(u + 'p', '#000', .45) + orb(u + 'ah', P[5], .5) + orb(u + 'bh', P[7], .6) +
      grad(u + 'a', [[0, P[4]], [1, P[5]]]) + grad(u + 'b', [[0, P[6]], [1, P[7]]]) +
      grad(u + 'av', [[0, P[4]], [1, P[5]]], V) + grad(u + 'bv', [[0, P[6]], [1, P[7]]], V) +
      grad(u + 'af', [[0, P[5], .5], [1, P[5], .02]], down) + grad(u + 'bf', [[0, P[6], .85], [1, P[7], .35]], down) +
      '<radialGradient id="' + u + 'ar" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + P[4] + '"/><stop offset="1" stop-color="' + P[5] + '"/></radialGradient>' +
      '<radialGradient id="' + u + 'br" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + P[6] + '"/><stop offset="1" stop-color="' + P[7] + '"/></radialGradient>' +
      grad(u + 'c', [[0, '#fff', .27], [1, '#fff', .1]], V) +
      (sm ? '' : '<radialGradient id="' + u + 'm" gradientUnits="userSpaceOnUse" cx="80" cy="50" r="150"><stop offset=".1" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="' + u + 'k"><rect x="-240" y="-200" width="640" height="500" fill="url(#' + u + 'm)"/></mask>');
    var grid = '';
    if (!sm) { for (var x = -160; x <= 320; x += 10) grid += 'M' + x + ' -140V240'; for (var y = -140; y <= 240; y += 10) grid += 'M-160 ' + y + 'H320'; }
    var f = M[MAP[id]] || M.scatter, big = 'x="-240" y="-200" width="640" height="500"';
    return '<svg class="art" viewBox="0 0 160 100" aria-hidden="true" focusable="false"><defs>' + defs + '</defs><rect ' + big + ' fill="url(#' + u + 'g)"/>' +
      '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="120" fill="url(#' + u + 'o)"/><circle cx="' + n(160 - cx) + '" cy="' + n(108 - cy) + '" r="110" fill="url(#' + u + 'p)"/>' +
      (sm ? '' : '<path d="' + grid + '" stroke="#fff" stroke-width=".35" opacity=".17" mask="url(#' + u + 'k)"/>') +
      '<g' + (sm ? ' transform="translate(80 50) scale(1.1) translate(-80 -50)"' : '') + '>' + f(rng(id)) + '</g></svg>';
  }
  window.RSArt = { has: function (id) { return !!MAP[id]; }, svg: function (id, key, o) { return cover(id, key, o && o.sm); } };
})();
