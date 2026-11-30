/* table-transform.js - a dplyr/data.table verb shown as a before -> after table diff.
 * The workhorse for the wrangling track: filter, select, mutate, arrange, distinct,
 * summarise, separate/unite, recode, missing-value treatment are all before->after
 * table transforms. cfg:
 *   { code:"df %>% filter(...)", caption:"...",
 *     before:{cols:[], rows:[[]]}, after:{cols:[], rows:[[]]} }
 * Renders the before table + the code; "Run" reveals the result, with NEW columns in
 * green and removed rows struck through, plus a delta line. Default = a filter() example.
 */
(function () {
  'use strict';
  function mount(el, cfg) {
    var u = window.LessonWidgets.u; if (!u) return;
    cfg = cfg || {};
    var before = cfg.before || { cols: ['name', 'dept', 'salary'], rows: [['Aarti', 'Sales', 48], ['Biju', 'Sales', 61], ['Chen', 'Eng', 77], ['Devi', 'Eng', 52]] };
    var after = cfg.after || { cols: ['name', 'dept', 'salary'], rows: [['Biju', 'Sales', 61], ['Chen', 'Eng', 77], ['Devi', 'Eng', 52]] };
    var code = cfg.code || 'df %>% filter(salary > 50)';
    var caption = cfg.caption || 'filter() keeps only the rows where the condition is TRUE.';

    var addCols = {}, dropCols = {};
    after.cols.forEach(function (c) { if (before.cols.indexOf(c) < 0) addCols[c] = 1; });
    before.cols.forEach(function (c) { if (after.cols.indexOf(c) < 0) dropCols[c] = 1; });
    var afterKeys = {}; after.rows.forEach(function (r) { afterKeys[JSON.stringify(r)] = 1; });
    var delRows = {}; before.rows.forEach(function (r, i) { if (!afterKeys[JSON.stringify(r)]) delRows[i] = 1; });
    var nDel = Object.keys(delRows).length, nAddCol = Object.keys(addCols).length, nDropCol = Object.keys(dropCols).length, nAddRow = Math.max(0, after.rows.length - (before.rows.length - nDel));

    // The frame has to be named what the author's code calls it. This widget used to
    // hardcode `df` while the code said `sales %>% ...`, so it built a frame nobody
    // referenced and died on "object 'sales' not found" the first time anyone pressed
    // Run. Neither publish gate catches that: both read the lesson's literal ```r
    // fences, and widget code does not exist until a browser mounts the widget.
    //
    // Only unambiguous shapes count, in this order: a `data =` argument, a symbol at
    // the head of a pipe, a symbol being subset, $-access, and a data-first verb's
    // first argument. For the two shapes a mere COLUMN could also occupy (pipe head
    // and subset head) a name that is one of this table's own columns is rejected:
    // there the code is working on a column, not the frame, and naming the frame
    // after it would turn a clear error into a plausible wrong answer. `$` and a
    // data-first verb's first argument can only ever be the frame, so they stand.
    var COL_AMBIGUOUS = { 1: 1, 2: 1 };
    function frameName() {
      var pats = [
        /\bdata\s*=\s*([A-Za-z.][\w.]*)/,
        /(?:^|\n)\s*([A-Za-z.][\w.]*)\s*(?:%>%|\|>)/,
        /(?:^|\n)\s*([A-Za-z.][\w.]*)\s*\[/,
        /([A-Za-z.][\w.]*)\$/,
        /\b(?:filter|select|mutate|transmute|arrange|summarise|summarize|count|tally|distinct|group_by|ungroup|slice|rename|relocate|pull|drop_na|pivot_longer|pivot_wider|separate|unite|left_join|inner_join|right_join|full_join|semi_join|anti_join)\s*\(\s*([A-Za-z.][\w.]*)\s*[,)]/
      ];
      for (var i = 0; i < pats.length; i++) {
        var m = pats[i].exec(code);
        if (!m || m[1] === 'library') continue;
        if (COL_AMBIGUOUS[i] && before.cols.indexOf(m[1]) >= 0) continue;
        return m[1];
      }
      return 'df';
    }
    // A single-argument `[` holding a comparison is data.table syntax, not base R:
    // on a plain data.frame `sales[shop == "Austin"]` is a column selection and dies
    // on "object 'shop' not found". Same for the `.(...)` j-expression. These lessons
    // teach data.table, so the frame has to BE one.
    function isDataTable(frame) {
      if (/:=|setDT|\.SD|\.N\b|as\.data\.table|data\.table/.test(code)) return true;
      if (/(?:DT|_dt)$/.test(frame)) return true;
      var m = /(?:^|\n)\s*[A-Za-z.][\w.]*\s*\[([^\]]*)\]/.exec(code);
      if (m && /==|%in%|<=|>=|<|>|\.\s*\(/.test(m[1])) return true;
      return /\[\s*,\s*\.\s*\(/.test(code);
    }
    // Self-contained, runnable: library + the data frame built inline + the verb.
    function ttCode() {
      var frame = frameName();
      var dt = isDataTable(frame);
      var base = dt ? ['data.table'] : ['dplyr'];
      if (dt && (/%>%|\|>/.test(code) || /\b(?:filter|select|mutate|arrange|summarise|count)\s*\(/.test(code))) base.push('dplyr');
      var head = u.rlibs(code, base);
      if (dt) head += 'setDTthreads(1)\n';
      return head + u.rdfCR(frame, before.cols, before.rows) +
        (dt ? '\nsetDT(' + frame + ')' : '') + '\n\n' + code;
    }
    var wrap = document.createElement('div');
    wrap.style.cssText = 'font-family:IBM Plex Sans,system-ui,sans-serif';
    wrap.innerHTML =
      u.runnable(ttCode(), { label: 'Run this transform' }) +
      '<div style="display:flex;gap:9px;align-items:center;margin:12px 0 0;flex-wrap:wrap">' +
        '<span style="font-size:12.5px;color:' + u.P.mut + '">See exactly what changed:</span>' +
        '<button class="tt-run" style="flex:none;font:inherit;font-size:13px;font-weight:600;color:#fff;background:' + u.P.acc + ';border:0;border-radius:8px;padding:8px 14px;cursor:pointer">Show what changed</button>' +
        '<button class="tt-reset" style="flex:none;font:inherit;font-size:13px;font-weight:600;color:' + u.P.mut + ';background:none;border:1px solid ' + u.P.line + ';border-radius:8px;padding:8px 13px;cursor:pointer;display:none">Reset</button>' +
      '</div><div class="tt-stage" style="overflow-x:auto;margin-top:10px"></div>' +
      '<div class="tt-cap" style="margin-top:10px;font-size:12.5px;color:' + u.P.mut + '"></div>';
    var stage = wrap.querySelector('.tt-stage'), cap = wrap.querySelector('.tt-cap'),
        runB = wrap.querySelector('.tt-run'), resetB = wrap.querySelector('.tt-reset');

    function showBefore() { stage.innerHTML = u.tbl(before.cols, before.rows); cap.innerHTML = '<b>Before.</b> ' + before.rows.length + ' rows &times; ' + before.cols.length + ' columns.'; }
    function showAfter() {
      // diff view first: original columns (plus any new), removed rows struck, new cols green
      var cols = before.cols.concat(after.cols.filter(function (c) { return before.cols.indexOf(c) < 0; }));
      var rows = before.rows.map(function (r, i) { var row = before.cols.map(function (c, ci) { return r[ci]; }); after.cols.forEach(function (c) { if (before.cols.indexOf(c) < 0) { var ai = after.cols.indexOf(c); var match = after.rows.find(function (ar) { return before.cols.every(function (bc, bi) { return ar[after.cols.indexOf(bc)] === r[bi]; }); }); row.push(match ? match[ai] : null); } }); return row; });
      stage.innerHTML = u.tbl(cols, rows, { addCols: addCols, dropCols: dropCols, delRows: delRows });
      var d = [];
      if (nDel) d.push('&minus;' + nDel + ' row' + (nDel > 1 ? 's' : ''));
      if (nAddRow) d.push('+' + nAddRow + ' row' + (nAddRow > 1 ? 's' : ''));
      if (nAddCol) d.push('+' + nAddCol + ' column' + (nAddCol > 1 ? 's' : ''));
      if (nDropCol) d.push('&minus;' + nDropCol + ' column' + (nDropCol > 1 ? 's' : ''));
      cap.innerHTML = '<b>After.</b> ' + caption + (d.length ? ' <span style="color:' + u.P.acc + ';font-weight:600">' + d.join(', ') + '</span>' : '');
    }
    showBefore();
    runB.addEventListener('click', function () { showAfter(); runB.style.display = 'none'; resetB.style.display = ''; });
    resetB.addEventListener('click', function () { showBefore(); resetB.style.display = 'none'; runB.style.display = ''; });
    el.innerHTML = ''; el.appendChild(wrap);
  }
  if (window.LessonWidgets) window.LessonWidgets.register('table-transform', mount);
})();
