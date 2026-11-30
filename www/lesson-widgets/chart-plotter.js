/* chart-plotter.js - the grammar-of-graphics / chart-type chooser.
 * Same data, switchable geom (point/line/bar/histogram/boxplot); renders an instant
 * SVG preview AND a REAL runnable ggplot2 block (self-contained: builds the data frame
 * inline, then the ggplot call) so the reader can run it and see the true plot. cfg:
 *   { data:[{x,y,fill}], geoms:["point","line","bar"], x:"month", y:"sales",
 *     code:{point:"...", line:"..."} }
 * Default = a monthly sales series (point/line/bar).
 */
(function () {
  'use strict';
  var GEOML = { point: 'geom_point()', line: 'geom_line()', bar: 'geom_col()', col: 'geom_col()', histogram: 'geom_histogram(bins = 10)', boxplot: 'geom_boxplot()' };
  function mount(el, cfg) {
    var u = window.LessonWidgets.u; if (!u) return;
    cfg = cfg || {};
    var data = cfg.data || [{ x: 1, y: 12 }, { x: 2, y: 19 }, { x: 3, y: 15 }, { x: 4, y: 25 }, { x: 5, y: 22 }, { x: 6, y: 30 }];
    var geoms = cfg.geoms || ['point', 'line', 'bar'];
    var xlab = cfg.x || 'month', ylab = cfg.y || 'sales', codeMap = cfg.code || {};
    var cur = geoms[0];
    var has = data[0] || {};

    function ggline(g) {
      if (codeMap[g]) return codeMap[g];
      var xr = u.rn(xlab), yr = u.rn(ylab);
      var aesX = (g === 'bar' || g === 'col') ? 'factor(' + xr + ')' : xr;
      if (g === 'histogram') return 'ggplot(df, aes(' + xr + ')) +\n  ' + GEOML[g];
      if (g === 'boxplot') return 'ggplot(df, aes(' + xr + ', ' + yr + ')) +\n  ' + GEOML[g];
      return 'ggplot(df, aes(' + aesX + ', ' + yr + ')) +\n  ' + (GEOML[g] || 'geom_point()');
    }
    // Which columns the frame must carry, and what to call them.
    //
    // cfg.x / cfg.y are axis labels and are allowed to read as prose ("units sold",
    // "Demand (GWh)"). When the author also supplies their own ggplot via cfg.code,
    // THAT code is the authority on column names: naming the frame after the labels
    // while the author's aes() says `units` builds a frame the plot cannot read, and
    // no gate catches it because nothing runs widget-generated code.
    //
    // So: a label the author's code already references is kept (it is right, and it
    // may be referenced from facet_wrap rather than aes). Only the labels the code
    // never mentions are replaced, by the aes symbols left over, in order. A term
    // that is an expression rather than a bare column blocks replacement entirely,
    // because the frame would then have to hold values nobody can verify here. And
    // if the outcome would repeat a column name, the labels stand unchanged: a frame
    // with two columns of one name is worse than the mismatch it was meant to fix.
    function colSpec(g) {
      var keys = ['x'];
      if ('y' in has) keys.push('y');
      if ('fill' in has) keys.push('fill');
      var fb = { x: xlab, y: ylab, fill: 'group' };
      var spec = keys.map(function (k) { return { name: fb[k], key: k }; });
      var src = codeMap[g];
      if (!src) return spec;

      var refs = u.rrefs(src);
      var a = u.aesCols(src);
      var kept = {};
      keys.forEach(function (k) { if (refs[fb[k]]) kept[k] = fb[k]; });
      var named = (a && a.named) || {};
      var free = [];
      if (a) {
        a.pos.forEach(function (s) {
          var isKept = keys.some(function (k) { return kept[k] === s; });
          if (!isKept && named.x !== s && named.y !== s && named.fill !== s) free.push(s);
        });
      }
      var out = keys.map(function (k) {
        if (named[k] != null) return named[k];
        if (kept[k] != null) return kept[k];
        return free.length ? free.shift() : fb[k];
      });
      var dup = out.some(function (n, i) { return out.indexOf(n) !== i; });
      if (dup) return spec;
      return keys.map(function (k, i) { return { name: out[i], key: k }; });
    }
    // Self-contained, runnable: library + the data frame built inline + the ggplot call.
    // The frame is named to match what the ggplot code references (authors may use a
    // narrative name like `bakery`), so the block stays self-consistent and runs.
    function runnableCode(g) {
      var cols = colSpec(g);
      var line = ggline(g);
      var mm = line.match(/\bggplot\s*\(\s*([A-Za-z.][\w.]*)/);
      var frame = mm ? mm[1] : 'df';
      return u.rlibs(line, ['ggplot2']) + u.rdf(data, cols, frame) + '\n\n' + line;
    }

    var wrap = document.createElement('div'); wrap.style.cssText = 'font-family:IBM Plex Sans,system-ui,sans-serif';
    wrap.innerHTML =
      '<div style="margin-bottom:11px"><span class="cp-seg"></span></div>' +
      '<div class="cp-code"></div>';
    var segHost = wrap.querySelector('.cp-seg'); segHost.innerHTML = u.seg(geoms.map(function (g) { return { v: g, label: g }; }), cur);
    var codeEl = wrap.querySelector('.cp-code');
    // ONE chart region: the runnable block's plot area is seeded with the instant SVG
    // preview; pressing Run clears it (webr-init) and draws the real ggplot in its place.
    function render(g) {
      codeEl.innerHTML = u.runnable(runnableCode(g), { label: 'Run this chart' });
      var po = codeEl.querySelector('.webr-plot-output');
      if (po) { po.innerHTML = u.previewSeed(u.plot(data, { geom: g, x: xlab, y: ylab, corr: g === 'point' })); po.classList.add('has-content'); }
    }
    u.wireSeg(segHost, function (v) { cur = v; render(v); });
    render(cur);
    el.innerHTML = ''; el.appendChild(wrap);
  }
  if (window.LessonWidgets) window.LessonWidgets.register('chart-plotter', mount);
})();
