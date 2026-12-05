/* lesson-widgets/index.js - registry + mounter for interactive lesson widgets.
 *
 * Each widget module calls LessonWidgets.register('<type>', mount). The player
 * (lesson-mode.js) calls mountAll(stepEl) when a step becomes visible, because
 * canvases must size themselves while shown, not while display:none.
 *
 * mount(el, cfg) contract: build controls + canvas inside el; idempotent
 * (guarded by el.dataset.mounted); self-contained; deterministic (seeded).
 */
(function () {
  'use strict';
  var registry = {};

  window.LessonWidgets = {
    register: function (type, mountFn) { registry[type] = mountFn; },

    mount: function (el) {
      if (!el || el.dataset.mounted) return;
      var type = el.getAttribute('data-widget-type');
      var fn = registry[type];
      if (!fn) return;                       // unknown type: leave the noscript fallback
      var cfg = {};
      try { cfg = JSON.parse(el.getAttribute('data-widget-config') || '{}'); } catch (e) {}
      el.dataset.mounted = '1';
      try { fn(el, cfg); }
      catch (e) { if (window.console) console.error('[lesson-widget] ' + type + ' failed', e); }
    },

    mountAll: function (root) {
      var scope = root || document;
      var els = scope.querySelectorAll ? scope.querySelectorAll('.lesson-widget') : [];
      for (var i = 0; i < els.length; i++) this.mount(els[i]);
    }
  };

  /* Shared helpers for the data-analyst widget family (tables, controls, charts).
     Self-contained, deterministic, no deps. New widgets use these; the older
     stats/ML widgets predate them and are untouched. */
  var P = {
    ink: '#131720', body: '#434b59', mut: '#677084', faint: '#97a0b2',
    line: '#d8dee9', line2: '#eef1f6', bg: '#f3f6f4', acc: '#1f7a55',
    c0: '#2563a8', c1: '#b5631a', bad: '#c2410c', add: '#e7f3ec', del: '#fbeae5',
    codeBg: '#0d1117', codeFg: '#e6edf3'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function num(v) { if (v == null || v === '' || isNaN(v)) return v; var n = +v; return (Math.round(n * 100) / 100).toString(); }

  /* ---- emitting R that actually runs -------------------------------------
     A widget's cfg carries DISPLAY labels ("units sold", "Demand (GWh)"), and
     those labels become data.frame column names. R accepts a name unquoted only
     if it starts with a letter (or a dot not followed by a digit) and holds only
     letters, digits, dot and underscore. Anything else must be backtick-quoted
     AND the frame needs check.names = FALSE, or data.frame() silently renames
     "day t-1 cups" to day.t.1.cups and the aes() reference beside it then points
     at a column that no longer exists. Nothing downstream catches that: the
     publish gates run the lesson's literal ```r blocks, and widget code does not
     exist until the page renders. So the emitters below are the only guard. */
  var R_RESERVED = {
    'if': 1, 'else': 1, 'repeat': 1, 'while': 1, 'function': 1, 'for': 1,
    'next': 1, 'break': 1, 'in': 1, 'TRUE': 1, 'FALSE': 1, 'NULL': 1,
    'Inf': 1, 'NaN': 1, 'NA': 1, 'NA_integer_': 1, 'NA_real_': 1, 'NA_character_': 1
  };
  // Functions that may wrap a column inside aes() without changing which column it is.
  var R_WRAP = {
    'factor': 1, 'as.factor': 1, 'as.numeric': 1, 'as.integer': 1,
    'as.character': 1, 'rev': 1, 'sort': 1, 'fct_rev': 1, 'fct_infreq': 1
  };
  var AES_X = { 'x': 1, 'y': 1 };
  var AES_FILL = { 'fill': 1, 'color': 1, 'colour': 1, 'group': 1, 'shape': 1, 'linetype': 1 };

  // Which package a function belongs to. A widget's emitted block loads only its own
  // base package, so an author's snippet that reaches for str_detect, fct_infreq or
  // read_csv fails at the first call unless the library comes with it.
  var R_LIBFN = [
    [/\bstr_[a-z_]+\s*\(|\bfixed\s*\(/, 'stringr'],
    [/\bread_csv\b|\bwrite_csv\b|\bread_tsv\b|\bwrite_tsv\b/, 'readr'],
    [/\bdrop_na\b|\bpivot_longer\b|\bpivot_wider\b|\bseparate\b|\bunite\b|\bunnest\b|\breplace_na\b|\bnest\s*\(/, 'tidyr'],
    [/\bfct_[a-z_]+\s*\(/, 'forcats'],
    [/\bmap[_2a-z]*\s*\(|\bwalk[_2a-z]*\s*\(/, 'purrr'],
    [/\bymd\b|\bmdy\b|\bdmy\b|\bymd_hms\b|\bhour\s*\(|\bwday\s*\(|\bmonth\s*\(|\byear\s*\(|\bminute\s*\(|\bas_date\b|\bfloor_date\b/, 'lubridate'],
    [/\bfromJSON\b|\btoJSON\b/, 'jsonlite'],
    [/\blabel_(?:comma|percent|dollar|number)\b|\bcomma\s*\(|\bpercent\s*\(/, 'scales']
  ];

  function rvalid(n) {
    n = String(n);
    return /^(?:[A-Za-z][A-Za-z0-9._]*|\.(?![0-9])[A-Za-z0-9._]*)$/.test(n) && !R_RESERVED[n];
  }
  function rname(n) { return rvalid(n) ? String(n) : '`' + String(n).replace(/`/g, '') + '`'; }
  function rvalue(v) {
    return (v == null || v === '' || isNaN(v))
      ? '"' + String(v == null ? '' : v).replace(/"/g, '') + '"'
      : (+v);
  }
  // Split an R argument list on commas at depth 0, respecting strings and backticks.
  function splitArgs(s) {
    var out = [], buf = '', depth = 0, inStr = false, esc = false, inBt = false, i, c;
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (inStr) { buf += c; if (esc) { esc = false; } else if (c === '\\') { esc = true; } else if (c === '"' || c === "'") { inStr = false; } continue; }
      if (inBt) { buf += c; if (c === '`') inBt = false; continue; }
      if (c === '"' || c === "'") { inStr = true; buf += c; }
      else if (c === '`') { inBt = true; buf += c; }
      else if (c === '(' || c === '[') { depth++; buf += c; }
      else if (c === ')' || c === ']') { depth--; buf += c; }
      else if (c === ',' && depth === 0) { out.push(buf); buf = ''; }
      else { buf += c; }
    }
    if (buf.trim()) out.push(buf);
    return out;
  }
  // A bare column reference, or null when the term is an expression we must not guess at.
  function bareName(t) {
    t = String(t).trim();
    if (/^`[^`]+`$/.test(t)) return t.slice(1, -1);
    if (/^[A-Za-z.][\w.]*$/.test(t)) return t;
    var m = /^([A-Za-z_.][\w.]*)\s*\(\s*([\s\S]*?)\s*\)$/.exec(t);
    if (m && R_WRAP[m[1]]) {
      var inner = m[2].trim();
      if (/^`[^`]+`$/.test(inner)) return inner.slice(1, -1);
      if (/^[A-Za-z.][\w.]*$/.test(inner)) return inner;
    }
    return null;
  }

  var u = {
    P: P, esc: esc, num: num,
    // Static, illustrative code panel. Wraps (no horizontal scroll) so the whole
    // snippet is visible in narrow widget columns; min-height keeps it from looking cramped.
    code: function (t) { return '<code style="display:block;font-family:IBM Plex Mono,monospace;font-size:13px;line-height:1.55;background:' + P.codeBg + ';color:' + P.codeFg + ';padding:11px 14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere">' + esc(t) + '</code>'; },
    // Is this usable as an unquoted R name? / the same name, backticked if it is not.
    rvalid: rvalid, rn: rname, rval: rvalue,
    // Read the column references out of a ggplot call's first aes(). Returns
    // { pos: [...], named: {x, y, fill} }, or null if ANY term is an expression
    // rather than a bare column, because then the names cannot be trusted.
    aesCols: function (code) {
      var src = String(code || '');
      var m = /\baes\s*\(/.exec(src);
      if (!m) return null;
      var open = m.index + m[0].length - 1, depth = 0, end = -1, j;
      for (j = open; j < src.length; j++) {
        if (src[j] === '(') depth++;
        else if (src[j] === ')') { depth--; if (!depth) { end = j; break; } }
      }
      if (end < 0) return null;
      var terms = splitArgs(src.slice(open + 1, end)), res = { pos: [], named: {} }, k, t, p, pm, nm;
      for (k = 0; k < terms.length; k++) {
        t = terms[k].trim(); p = null;
        pm = /^([A-Za-z_.][\w.]*)\s*=\s*([\s\S]*)$/.exec(t);
        if (pm && (AES_X[pm[1]] || AES_FILL[pm[1]])) { p = pm[1]; t = pm[2].trim(); }
        nm = bareName(t);
        if (nm == null) return null;
        if (AES_X[p]) res.named[p] = nm;
        else if (p) res.named.fill = nm;
        else res.pos.push(nm);
      }
      return res;
    },
    // The library() header a snippet needs: the widget's own base packages plus any
    // package the snippet's function calls give away, minus anything it already loads.
    rlibs: function (code, base) {
      var src = String(code || ''), libs = (base || []).slice();
      R_LIBFN.forEach(function (p) {
        if (p[0].test(src) && libs.indexOf(p[1]) < 0) libs.push(p[1]);
      });
      return libs.filter(function (l) { return src.indexOf('library(' + l + ')') < 0; })
        .map(function (l) { return 'library(' + l + ')\n'; }).join('');
    },
    // Every column name an R snippet REFERENCES: bare identifiers that are not
    // immediately followed by '(' (so function names drop out), plus backticked names.
    // Used to decide whether a cfg label is already the name the author's code uses.
    rrefs: function (code) {
      var src = String(code || '').replace(/"[^"]*"|'[^']*'/g, '""'), out = {}, m;
      var re = /`([^`]+)`|([A-Za-z.][A-Za-z0-9._]*)\s*(\()?/g;
      while ((m = re.exec(src))) {
        if (m[1]) out[m[1]] = 1;
        else if (m[2] && !m[3]) out[m[2]] = 1;
      }
      return out;
    },
    // Build a self-contained R data.frame literal from a widget's JS data.
    // cols: [{name, key}] -> df <- data.frame(name = c(<d[key] values>)). Strings are
    // quoted; a name R cannot take unquoted is backticked and pins check.names = FALSE.
    rdf: function (data, cols, varName) {
      var quoted = false;
      var lines = cols.map(function (c) {
        var vals = (data || []).map(function (d) { return rvalue(d[c.key]); }).join(', ');
        if (!rvalid(c.name)) quoted = true;
        return '  ' + rname(c.name) + ' = c(' + vals + ')';
      });
      return (varName || 'df') + ' <- data.frame(\n' + lines.join(',\n') +
        (quoted ? ',\n  check.names = FALSE' : '') + '\n)';
    },
    // Like rdf but from the cols + rows-of-arrays shape the table widgets use. Keys are
    // positional, so a repeated or odd column name cannot collide in the lookup object.
    rdfCR: function (name, cols, rows) {
      var data = (rows || []).map(function (r) {
        var o = {}, i;
        for (i = 0; i < cols.length; i++) o['k' + i] = r[i];
        return o;
      });
      return u.rdf(data, cols.map(function (c, i) { return { name: c, key: 'k' + i }; }), name);
    },
    // A REAL runnable interactive-R block (same DOM contract as the build emits, so
    // webr-init.js wires Run via the inline onclick + reads code from textContent).
    // Self-contained code runs in the lesson's shared WebR session (packages auto-install).
    runnable: function (code, opts) {
      opts = opts || {}; var ec = esc(code), label = esc(opts.label || 'Interactive R');
      return '<div class="webr-container">' +
        '<div class="webr-code-block">' +
          '<div class="webr-header"><div class="webr-header-left">' +
            '<span class="webr-header-badge">R</span><span class="webr-header-label">' + label + '</span>' +
          '</div><div class="webr-header-right">' +
            '<button class="btn btn-sm btn-primary webr-run-btn" onclick="runWebR(this)">&#9654; Run <span class="webr-run-shortcut">Ctrl+Enter</span></button>' +
          '</div></div>' +
          '<div class="webr-editor" data-language="r">' + ec + '</div>' +
          '<div class="webr-buttons">' +
            '<button class="btn btn-sm btn-primary webr-run-btn" onclick="runWebR(this)">&#9654; Run</button>' +
            '<button class="btn btn-sm btn-default webr-reset-btn" onclick="resetWebR(this)">&#8634; Reset</button>' +
          '</div>' +
          '<pre class="webr-output"></pre>' +
        '</div>' +
        '<div class="webr-plot-output"></div>' +
      '</div>';
    },
    // Seed a runnable block's plot area with an instant SVG preview. webr-init clears
    // this area on Run and draws the real plot in its place, so there is ONE chart, not
    // a static copy plus a live copy. The caption sets expectation and clears on Run.
    previewSeed: function (innerSVG) {
      return '<div style="font:600 10px/1.4 IBM Plex Mono,monospace;letter-spacing:.04em;' +
        'text-transform:uppercase;color:' + P.faint + ';margin:0 0 7px">Preview - press Run to render with R</div>' + innerSVG;
    },
    btn: function (label, kind) { var pri = kind === 'primary'; return '<button type="button" style="font:inherit;font-size:13px;font-weight:600;border-radius:8px;padding:9px 16px;cursor:pointer;' + (pri ? 'color:#fff;background:' + P.acc + ';border:0' : 'color:' + P.mut + ';background:none;border:1px solid ' + P.line) + '">' + esc(label) + '</button>'; },
    // data table; opts: addCols{}, dropCols{}, delRows{}, hi{"r,c":color}, headBg
    tbl: function (cols, rows, opts) {
      opts = opts || {}; var addC = opts.addCols || {}, dropC = opts.dropCols || {}, delR = opts.delRows || {}, hi = opts.hi || {}, head = opts.headBg || P.bg;
      var h = '<table style="border-collapse:collapse;font-family:IBM Plex Mono,monospace;font-size:12.5px;width:100%">';
      h += '<thead><tr>';
      cols.forEach(function (c) { var bg = addC[c] ? P.add : (dropC[c] ? P.del : head); h += '<th style="text-align:left;padding:6px 9px;border:1px solid ' + P.line + ';background:' + bg + ';color:' + P.ink + ';font-weight:700;white-space:nowrap">' + esc(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      rows.forEach(function (r, ri) { var del = delR[ri]; h += '<tr style="' + (del ? 'opacity:.4;text-decoration:line-through;' : '') + '">';
        cols.forEach(function (c, ci) { var k = ri + ',' + ci, bg = hi[k] || (addC[c] ? P.add : (dropC[c] ? P.del : '#fff')), v = r[ci];
          h += '<td style="padding:6px 9px;border:1px solid ' + P.line + ';background:' + bg + ';color:' + P.ink + ';white-space:nowrap">' + (v == null ? '<span style="color:' + P.bad + '">NA</span>' : esc(v)) + '</td>'; });
        h += '</tr>'; });
      return h + '</tbody></table>';
    },
    // segmented control; items: [{v,label}] or [v]; returns HTML. Wire with wireSeg.
    seg: function (items, cur) {
      var h = '<div class="lwseg" style="display:inline-flex;flex-wrap:wrap;gap:4px;border:1px solid ' + P.line + ';border-radius:9px;padding:3px;background:#fff">';
      items.forEach(function (it) { var v = (it && it.v != null) ? it.v : it, lab = (it && it.label != null) ? it.label : v, on = (String(v) === String(cur));
        h += '<button type="button" data-val="' + esc(v) + '" style="font:inherit;font-size:12.5px;font-weight:600;border:0;border-radius:6px;padding:6px 11px;cursor:pointer;background:' + (on ? P.acc : 'transparent') + ';color:' + (on ? '#fff' : P.mut) + '">' + esc(lab) + '</button>'; });
      return h + '</div>';
    },
    wireSeg: function (root, onPick) {
      root.addEventListener('click', function (e) { var b = e.target.closest('[data-val]'); if (!b || !root.contains(b)) return;
        var seg = b.parentNode; Array.prototype.forEach.call(seg.children, function (c) { var on = c === b; c.style.background = on ? P.acc : 'transparent'; c.style.color = on ? '#fff' : P.mut; });
        onPick(b.getAttribute('data-val'), b); });
    },
    // compact multi-geom SVG chart. spec: {geom:point|line|bar|col|histogram|boxplot, x, y, w, h, palette, corr, bins}
    plot: function (data, spec) {
      spec = spec || {}; var W = spec.w || 460, H = spec.h || 268, m = { t: 16, r: 16, b: 38, l: 46 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
      var geom = spec.geom || 'point', pal = spec.palette || [P.acc, P.c0, P.c1, '#7a5ea3', '#2f8f86', '#b04a52'];
      function lin(d0, d1, r0, r1) { if (d0 === d1) d1 = d0 + 1; return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); }; }
      function ext(a) { return [Math.min.apply(null, a), Math.max.apply(null, a)]; }
      function frame() { return '<line x1="' + m.l + '" y1="' + (m.t + ih) + '" x2="' + (m.l + iw) + '" y2="' + (m.t + ih) + '" stroke="' + P.line + '" stroke-width="1.5"/><line x1="' + m.l + '" y1="' + m.t + '" x2="' + m.l + '" y2="' + (m.t + ih) + '" stroke="' + P.line + '" stroke-width="1.5"/>'; }
      function yax(sy, ticks) { var a = ''; ticks.forEach(function (t) { var y = sy(t); a += '<line x1="' + m.l + '" y1="' + y.toFixed(1) + '" x2="' + (m.l + iw) + '" y2="' + y.toFixed(1) + '" stroke="' + P.line2 + '"/><text x="' + (m.l - 7) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="9" fill="' + P.mut + '">' + num(t) + '</text>'; }); return a; }
      function xlab(x, txt) { return '<text x="' + x + '" y="' + (m.t + ih + 16) + '" text-anchor="middle" font-family="IBM Plex Sans,sans-serif" font-size="10.5" fill="' + P.body + '">' + esc(txt) + '</text>'; }
      // xt/yt override the axis titles. Only the histogram's fall-back path uses
      // them: when it has to bin the y column, spec.x names the grouping and not
      // the quantity on the axis, so printing it there would mislabel the chart.
      function axtitle(xt, yt) { return '<text x="' + (m.l + iw / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-family="IBM Plex Sans,sans-serif" font-size="11" fill="' + P.mut + '">' + esc(xt != null ? xt : (spec.x || '')) + '</text><text transform="translate(12,' + (m.t + ih / 2) + ') rotate(-90)" text-anchor="middle" font-family="IBM Plex Sans,sans-serif" font-size="11" fill="' + P.mut + '">' + esc(yt != null ? yt : (spec.y || '')) + '</text>'; }
      // Is every value in this column a finite number? Numeric STRINGS count:
      // "1982" has always plotted at 1982 and must keep doing so. A label like
      // "2026-06-01", "old" or "chisq(15)" does not, and that was the whole bug:
      // +"old" is NaN, so every coordinate derived from it came out NaN, the SVG
      // parser rejected the attribute, and the mark was never drawn.
      function allNum(vals) {
        for (var i = 0; i < vals.length; i++) { var v = vals[i]; if (v == null || v === '' || !isFinite(+v)) return false; }
        return true;
      }
      // Ordinal (band) scale for a categorical column: distinct values in
      // first-appearance order, one slot each, the mark at the slot centre. The
      // placement is deliberately boxplot's own formula (m.l + gw * i + gw / 2),
      // because point and boxplot are the commonest pair on a single chart and
      // the groups must not shift when the reader toggles between them. ggplot2
      // treats a discrete x the same way, so the preview matches what Run draws.
      // .ticks caps the labels at 8: 80 quarters across a 460px chart is a smear.
      function band(vals, r0, r1) {
        // Object.create(null): a category literally named 'constructor' or
        // 'toString' would otherwise test true for `k in at`, never get a slot,
        // and silently reintroduce NaN. No lesson does that today; nothing
        // should have to check that it never will.
        var keys = [], at = Object.create(null);
        vals.forEach(function (v) { var k = String(v); if (!(k in at)) { at[k] = keys.length; keys.push(k); } });
        var gw = (r1 - r0) / (keys.length || 1);
        var f = function (v) { return r0 + gw * (at[String(v)] + 0.5); };
        f.keys = keys;
        f.at = function (i) { return r0 + gw * (i + 0.5); };
        f.ticks = function () { var step = Math.ceil(keys.length / 8) || 1, out = [], i; for (i = 0; i < keys.length; i += step) out.push(i); return out; };
        return f;
      }
      var body = '', extra = '', xtitle = null, ytitle = null;
      if (geom === 'point') {
        var xraw = data.map(function (d) { return d.x; }), ys = data.map(function (d) { return +d.y; }), ye = ext(ys);
        var xcat = !allNum(xraw), xs, xe, px, sx, bx = null;
        if (xcat) { bx = band(xraw, m.l, m.l + iw); sx = bx; }
        else { xs = xraw.map(Number); xe = ext(xs); px = (xe[1] - xe[0]) * 0.08 || 1; sx = lin(xe[0] - px, xe[1] + px, m.l, m.l + iw); }
        var py = (ye[1] - ye[0]) * 0.08 || 1, sy = lin(ye[0] - py, ye[1] + py, m.t + ih, m.t);
        var gmap = {}, gi = 0; data.forEach(function (d) { var g = d.fill == null ? '_' : d.fill; if (!(g in gmap)) gmap[g] = gi++; });
        body += yax(sy, [ye[0], (ye[0] + ye[1]) / 2, ye[1]]);
        data.forEach(function (d) { body += '<circle cx="' + (xcat ? sx(d.x) : sx(+d.x)).toFixed(1) + '" cy="' + sy(+d.y).toFixed(1) + '" r="5" fill="' + pal[gmap[d.fill == null ? '_' : d.fill] % pal.length] + '" fill-opacity="0.78"/>'; });
        if (xcat) bx.ticks().forEach(function (i) { body += xlab(bx.at(i), bx.keys[i]); });
        // r is a Pearson correlation. Computed against category SLOTS it would be
        // a real-looking number that only reflects an arbitrary ordering, which on
        // a statistics site is worse than the 'r = NaN' this used to print. So the
        // annotation is withheld entirely when x is not numeric.
        if (spec.corr && !xcat) { var n = xs.length, mx = xs.reduce(function (a, b) { return a + b; }, 0) / n, my = ys.reduce(function (a, b) { return a + b; }, 0) / n, sxy = 0, sxx = 0, syy = 0, i; for (i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); syy += (ys[i] - my) * (ys[i] - my); } extra = '<text x="' + (m.l + iw - 4) + '" y="' + (m.t + 13) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="12" fill="' + P.ink + '">r = ' + num(sxy / Math.sqrt(sxx * syy)) + '</text>'; }
      } else if (geom === 'line') {
        var lraw = data.map(function (d) { return d.x; }), ly = data.map(function (d) { return +d.y; }), lye = ext(ly);
        var lcat = !allNum(lraw), lx, lxe, sxl, bl = null;
        if (lcat) { bl = band(lraw, m.l, m.l + iw); sxl = bl; }
        else { lx = lraw.map(Number); lxe = ext(lx); sxl = lin(lxe[0], lxe[1], m.l, m.l + iw); }
        var syl = lin(Math.min(0, lye[0]), lye[1], m.t + ih, m.t);
        var lpos = function (d) { return lcat ? sxl(d.x) : sxl(+d.x); };
        body += yax(syl, [Math.min(0, lye[0]), lye[1]]) + '<polyline points="' + data.map(function (d) { return lpos(d).toFixed(1) + ',' + syl(+d.y).toFixed(1); }).join(' ') + '" fill="none" stroke="' + pal[0] + '" stroke-width="2.5"/>';
        data.forEach(function (d) { body += '<circle cx="' + lpos(d).toFixed(1) + '" cy="' + syl(+d.y).toFixed(1) + '" r="3.5" fill="' + pal[0] + '"/>'; });
        if (lcat) bl.ticks().forEach(function (i) { body += xlab(bl.at(i), bl.keys[i]); });
      } else if (geom === 'bar' || geom === 'col') {
        var bv = data.map(function (d) { return +d.y; }), ymax = (Math.max.apply(null, bv) || 1) * 1.12, syb = lin(0, ymax, m.t + ih, m.t), gap = iw / data.length, bw = gap * 0.62;
        body += yax(syb, [0, ymax / 2, ymax]);
        data.forEach(function (d, i) { var x = m.l + gap * i + (gap - bw) / 2, y = syb(+d.y); body += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (m.t + ih - y).toFixed(1) + '" rx="3" fill="' + pal[i % pal.length] + '"/>' + xlab(x + bw / 2, d.x); });
      } else if (geom === 'histogram') {
        // Which column holds the numbers. The old row-wise test picked x whenever
        // x was merely present, so a mount whose x is a GROUP LABEL ('statistic',
        // 'arm', 'company') and whose y holds the measurements binned +'statistic'
        // = NaN and drew nothing. Decide per COLUMN and fall back to y, which is
        // what the author's own ggplot does in every such lesson: aes(<y>) with
        // facet_wrap(~<x>). A mount with x null on every row still lands on y,
        // exactly as before.
        var hcx = allNum(data.map(function (d) { return d.x; }));
        // Retitle ONLY when x actually carries category labels. A mount with no
        // x at all (x null on every row) has always binned y, and there spec.x is
        // the label FOR those values ('median ($)'), so it is already right and
        // must be left alone.
        var hasx = data.some(function (d) { return d.x != null && d.x !== ''; });
        if (!hcx && hasx) { xtitle = spec.y || ''; ytitle = 'count'; }
        var hv = data.map(function (d) { return +(hcx ? d.x : d.y); }), he = ext(hv), bins = spec.bins || 8, bw2 = (he[1] - he[0]) / bins || 1, cts = [], b;
        for (b = 0; b < bins; b++) cts.push(0); hv.forEach(function (v) { cts[Math.min(bins - 1, Math.floor((v - he[0]) / bw2))]++; });
        var cmax = (Math.max.apply(null, cts) || 1) * 1.12, syh = lin(0, cmax, m.t + ih, m.t), sxh = lin(he[0], he[1], m.l, m.l + iw);
        body += yax(syh, [0, cmax / 2, cmax]); cts.forEach(function (c, i) { var x0 = sxh(he[0] + i * bw2), x1 = sxh(he[0] + (i + 1) * bw2), y = syh(c); body += '<rect x="' + x0.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, x1 - x0 - 1).toFixed(1) + '" height="' + (m.t + ih - y).toFixed(1) + '" fill="' + pal[0] + '" fill-opacity="0.85"/>'; });
      } else if (geom === 'boxplot') {
        var grp = {}; data.forEach(function (d) { var g = d.fill == null ? (d.x == null ? 'all' : d.x) : d.fill; (grp[g] = grp[g] || []).push(+d.y); });
        var keys = Object.keys(grp), all = data.map(function (d) { return +d.y; }), ye4 = ext(all), sy4 = lin(ye4[0], ye4[1], m.t + ih, m.t), gw = iw / keys.length;
        body += yax(sy4, [ye4[0], (ye4[0] + ye4[1]) / 2, ye4[1]]);
        keys.forEach(function (k, i) { var vv = grp[k].slice().sort(function (a, b) { return a - b; }), q = function (p) { var idx = (vv.length - 1) * p, lo = Math.floor(idx); return vv[lo] + (vv[Math.ceil(idx)] - vv[lo]) * (idx - lo); };
          var cx = m.l + gw * i + gw / 2, bw3 = gw * 0.4, q1 = sy4(q(0.25)), q2 = sy4(q(0.5)), q3 = sy4(q(0.75)), lo = sy4(vv[0]), hi = sy4(vv[vv.length - 1]);
          body += '<line x1="' + cx + '" y1="' + hi + '" x2="' + cx + '" y2="' + lo + '" stroke="' + P.mut + '"/><rect x="' + (cx - bw3 / 2) + '" y="' + q3 + '" width="' + bw3 + '" height="' + (q1 - q3) + '" fill="' + pal[i % pal.length] + '" fill-opacity="0.5" stroke="' + pal[i % pal.length] + '"/><line x1="' + (cx - bw3 / 2) + '" y1="' + q2 + '" x2="' + (cx + bw3 / 2) + '" y2="' + q2 + '" stroke="' + P.ink + '" stroke-width="2"/>' + xlab(cx, k); });
      }
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + W + 'px;display:block" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(geom) + ' chart">' + frame() + body + axtitle(xtitle, ytitle) + extra + '</svg>';
    }
  };
  window.LessonWidgets.u = u;
})();
