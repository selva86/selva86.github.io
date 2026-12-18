#!/usr/bin/env python3
"""Convert an interactive lesson markdown file to a _lessons/ HTML fragment.

Usage: python _build/md2lesson.py lessons/<Slug>.md [--force]

Lessons are a parallel content type to posts. This converter is deliberately
separate from md2html.py so a lesson-parser bug can never break the ~1,300-page
post build. It REUSES md2html's leaf renderer (convert) for ordinary markdown
inside a step, and adds the step-splitter + `::` directive parser that emit the
DOM defined in _build/lesson-contract.md.

Pipeline: lessons/<slug>.md -> _lessons/<slug>.html -> (build.py) -> /<slug>.html
"""
import sys, os, re, json, html

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from md2html import convert as _md_convert, parse_frontmatter, escape_html, md_inline
from sanitize_dashes import sanitize_html_fragment as _sanitize_dashes

_GEN_MARKER = '<!-- md2html:generated -->'
_DIFF_DEFAULT = 'beginner'


# ---------------------------------------------------------------------------
# Prose rendering: reuse md2html.convert() and unwrap its fragment shell so we
# get identical handling of headings / paragraphs / callouts / ```r blocks /
# lists / tables / <details> with zero duplication.
# ---------------------------------------------------------------------------
def render_prose(chunk, slug='lesson'):
    chunk = (chunk or '').strip()
    if not chunk:
        return ''
    full = _md_convert(chunk, slug=slug)
    idx = full.find(_GEN_MARKER)
    body = full[idx + len(_GEN_MARKER):] if idx != -1 else full
    body = body.replace('{% endraw %}', '').strip()
    return body


# ---------------------------------------------------------------------------
# Step splitting: `=== step === <type>` fences, ignoring fences inside ``` code.
# ---------------------------------------------------------------------------
_STEP_RE = re.compile(r'^===\s*step\s*===\s*([A-Za-z]+)\s*$')

def split_steps(body):
    steps = []
    cur_type, cur = None, []
    in_fence = False
    for ln in body.split('\n'):
        s = ln.strip()
        m = _STEP_RE.match(s) if not in_fence else None
        if m:
            if cur_type is not None:
                steps.append((cur_type, '\n'.join(cur).strip()))
            cur_type, cur = m.group(1).lower(), []
            continue
        if s.startswith('```'):
            in_fence = not in_fence
        if cur_type is not None:
            cur.append(ln)
    if cur_type is not None:
        steps.append((cur_type, '\n'.join(cur).strip()))
    return steps


# ---------------------------------------------------------------------------
# Small extractors
# ---------------------------------------------------------------------------
def _pop_eyebrow(lines):
    """Remove the first ::eyebrow line; return (eyebrow_text_or_None, lines)."""
    out, eyebrow = [], None
    for ln in lines:
        if eyebrow is None and ln.strip().startswith('::eyebrow'):
            eyebrow = ln.strip()[len('::eyebrow'):].strip()
            continue
        out.append(ln)
    return eyebrow, out

def _extract_code_block(lines, start):
    """From lines[start] (a ``` fence), return (code, lang, end_index_after_close)."""
    fence = lines[start].strip()
    lang = fence[3:].strip().split()[0] if len(fence) > 3 else ''
    code, j = [], start + 1
    while j < len(lines) and not lines[j].strip().startswith('```'):
        code.append(lines[j]); j += 1
    return '\n'.join(code), lang, (j + 1 if j < len(lines) else j)

def _first_code_index(lines):
    for k, ln in enumerate(lines):
        if ln.strip().startswith('```'):
            return k
    return -1

def _parse_directive_json(line, name):
    """Parse the JSON object after `::name `. Raises on malformed JSON."""
    raw = line.strip()[len('::' + name):].strip()
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        raise ValueError(f"::{name} has invalid JSON: {raw!r} ({e})")


_HINT_BULB_SVG = (
    '<svg class="lesson-hint-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M9 18h6"/><path d="M10 22h4"/>'
    '<path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>'
)


def _build_check_head(prompt_html='', hints=None, extra_right=''):
    """Render the top header bar of an interactive block with an unobtrusive
    top-right Hint toggle and progressive hint drawer directly beneath it.
    """
    hints = hints or []
    if not hints:
        if not prompt_html and not extra_right:
            return ''
        if extra_right:
            return (
                f'<div class="lesson-check-top">'
                f'<div class="lesson-check-prompt">{prompt_html}</div>'
                f'<div class="lesson-check-top-r">{extra_right}</div></div>'
            )
        return f'<div class="lesson-check-prompt">{prompt_html}</div>'

    items = []
    for idx, text in enumerate(hints, start=1):
        items.append(
            f'<div class="lesson-hint-item" data-hint-i="{idx}" hidden>'
            f'<span class="lesson-hint-n">Hint {idx}</span> {md_inline(text)}</div>'
        )
    total = len(hints)
    btn = (
        f'<button type="button" class="lesson-hint-btn" aria-expanded="false">'
        f'{_HINT_BULB_SVG}<span class="lesson-hint-lbl">Hint</span></button>'
    )
    left = f'<div class="lesson-check-prompt">{prompt_html}</div>' if prompt_html else ''
    top_cls = 'lesson-check-top' + ('' if prompt_html else ' lesson-check-top-right')
    return (
        f'<div class="lesson-hints" data-total="{total}">'
        f'<div class="{top_cls}">{left}<div class="lesson-check-top-r">{extra_right}{btn}</div></div>'
        f'<div class="lesson-hint-list" hidden>' + '\n'.join(items) + '</div></div>'
    )


def _json_attr(obj, name):
    """Serialize JSON for a single-quoted HTML attribute (forbidding single quotes)."""
    s = json.dumps(obj, separators=(',', ':'))
    if "'" in s:
        raise ValueError(f"::{name} config contains a single quote; not allowed (attribute is single-quoted)")
    return s


# ---------------------------------------------------------------------------
# Interactive block builders
# ---------------------------------------------------------------------------
def _difficulty(cfg):
    d = str(cfg.get('difficulty', _DIFF_DEFAULT)).strip().lower()
    return d if d in ('beginner', 'intermediate', 'advanced') else _DIFF_DEFAULT

def _exercise_open(slug, n, diff):
    return (f'<section class="exercise" data-exercise-id="{slug}-step{n}" '
            f'data-grade-mode="self-check" data-difficulty="{diff}">')

# ---------------------------------------------------------------------------
# Widget name validation.
#
# Until 2026-11-26 nothing anywhere checked that a ::widget type existed. A
# lesson naming a widget that was never written BUILT, passed the python hard
# gate, passed the node verifier, published, and verified HTTP 200, because
# www/lesson-widgets/index.js does `if (!fn) return;` on an unknown type and
# leaves the <noscript> fallback. With JavaScript on, that is a blank gap in
# the middle of the lesson. The reader is the only party that ever finds out.
#
# The curriculum had four such names queued (forest-plot, funnel-plot,
# spec-curve, missingness-pattern) across nine unwritten lessons.
#
# The registry is the set of register('<type>') calls in the widget sources,
# not the filenames: that is the actual runtime contract. They happen to agree
# for all 104 files today, and keying on the call means they need not.
# ---------------------------------------------------------------------------
_WIDGET_TYPES = None

def _widget_registry():
    """Every widget type registered under www/lesson-widgets/. Cached."""
    global _WIDGET_TYPES
    if _WIDGET_TYPES is None:
        repo = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
        found = set()
        wdir = os.path.join(repo, 'www', 'lesson-widgets')
        if os.path.isdir(wdir):
            for name in os.listdir(wdir):
                if not name.endswith('.js'):
                    continue
                try:
                    with open(os.path.join(wdir, name), encoding='utf-8', errors='replace') as f:
                        src = f.read()
                except OSError:
                    continue
                found.update(re.findall(r"register\(\s*['\"]([^'\"]+)['\"]", src))
        _WIDGET_TYPES = found
    return _WIDGET_TYPES


def build_widget(line):
    rest = line.strip()[len('::widget'):].strip()
    parts = rest.split(None, 1)
    if not parts:
        raise ValueError("::widget needs a type")
    wtype = parts[0]
    known = _widget_registry()
    # An EMPTY registry means the widget sources could not be read at all,
    # which is a broken checkout rather than a bad lesson. Warn, do not block:
    # failing every lesson over a harness problem is the worse outcome.
    if not known:
        sys.stderr.write('WARN: no widgets found under www/lesson-widgets/; '
                         'cannot validate ::widget %s\n' % wtype)
    elif wtype not in known:
        near = sorted(w for w in known if w.split('-')[-1] == wtype.split('-')[-1]
                      or w.split('-')[0] == wtype.split('-')[0])
        raise ValueError(
            "::widget %s is not a registered widget. Nothing downstream catches "
            "this: the page would build, pass both gates, publish, verify 200, "
            "and show the reader a blank gap. Write "
            "www/lesson-widgets/%s.js (it must call "
            "LessonWidgets.register('%s', mount)) or pick an existing widget.%s"
            % (wtype, wtype, wtype,
               (' Closest existing: ' + ', '.join(near[:6])) if near else ''))
    cfg_raw = parts[1].strip() if len(parts) > 1 else '{}'
    try:
        cfg = json.loads(cfg_raw)
    except json.JSONDecodeError as e:
        raise ValueError(f"::widget {wtype} has invalid JSON config: {cfg_raw!r} ({e})")
    cfg_json = json.dumps(cfg, separators=(',', ':'))
    if "'" in cfg_json:
        raise ValueError(f"::widget {wtype} config contains a single quote; not allowed (attribute is single-quoted)")
    return (
        f'<div class="lesson-widget" data-widget-type="{html.escape(wtype)}" '
        f"data-widget-config='{cfg_json}'>"
        f'<noscript><p class="lesson-widget-fallback">Interactive widget. '
        f'Enable JavaScript to explore it.</p></noscript>'
        f'</div>'
    )

def build_quiz(slug, n, quiz_line, option_lines, hints=None):
    cfg = _parse_directive_json(quiz_line, 'quiz')
    correct = int(cfg.get('correct', 1))
    diff = _difficulty(cfg)
    opts, ok_fb, no_fb = [], str(cfg.get('ok', '')), str(cfg.get('no', ''))
    for ln in option_lines:
        mo = re.match(r'^-\s+(.*)$', ln.strip())
        if not mo:
            continue
        text = mo.group(1)
        m2 = re.search(r'\s::(ok|no)\b\s*(.*)$', text)
        if m2:
            kind, fb = m2.group(1), m2.group(2).strip()
            text = text[:m2.start()].strip()
            if kind == 'ok':
                ok_fb = fb
            else:
                no_fb = fb
        opts.append(text)
    btns = []
    for i, text in enumerate(opts, start=1):
        letter = chr(64 + i)
        btns.append(
            f'<button type="button" class="lesson-opt" data-i="{i}">'
            f'<span class="lesson-opt-mk">{letter}</span>'
            f'<span class="lesson-opt-tx">{md_inline(text)}</span></button>'
        )
    fb = (f'<div class="lesson-qfb lesson-qfb-ok">{md_inline(ok_fb)}</div>'
          f'<div class="lesson-qfb lesson-qfb-no">{md_inline(no_fb)}</div>')
    retry = bool(cfg.get('retry', bool(hints)))
    retry_attr = ' data-retry="1"' if retry else ''
    head_html = _build_check_head('', hints or [])
    inner = (f'<div class="lesson-quiz" data-correct="{correct}"{retry_attr}>'
             + head_html + '\n'.join(btns) + '\n' + fb + '</div>')
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate'))


def build_multi_select(slug, n, directive_line, option_lines, hints=None):
    cfg = _parse_directive_json(directive_line, 'multi-select')
    diff = _difficulty(cfg)
    correct = [int(x) for x in cfg.get('correct', [])]
    if not correct:
        raise ValueError("::multi-select requires a non-empty 'correct' list of 1-based indices")
    opts = []
    for ln in option_lines:
        mo = re.match(r'^-\s+(.*)$', ln.strip())
        if mo:
            opts.append(mo.group(1).strip())
    if len(opts) < 2:
        raise ValueError("::multi-select needs at least 2 options")
    btns = []
    for i, text in enumerate(opts, start=1):
        btns.append(
            f'<button type="button" class="lesson-mopt" data-i="{i}" aria-pressed="false">'
            f'<span class="lesson-mopt-box" aria-hidden="true"></span>'
            f'<span class="lesson-opt-tx">{md_inline(text)}</span></button>'
        )
    ok_fb = md_inline(str(cfg.get('ok', 'Correct.')))
    no_fb = md_inline(str(cfg.get('no', 'Not quite. Check which statements really hold and try again.')))
    head_html = _build_check_head('Select all that apply:', hints or [])
    inner = (
        f'<div class="lesson-multi" data-correct="{",".join(str(x) for x in sorted(set(correct)))}">'
        + head_html
        + '\n'.join(btns) +
        f'<div class="lesson-check-actions">'
        f'<button type="button" class="lesson-check-btn">Check answer</button>'
        f'</div>'
        f'<div class="lesson-qfb lesson-qfb-ok">{ok_fb}</div>'
        f'<div class="lesson-qfb lesson-qfb-no">{no_fb}</div>'
        '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_reorder(slug, n, directive_line, option_lines, hints=None):
    cfg = _parse_directive_json(directive_line, 'reorder')
    diff = _difficulty(cfg)
    items = []
    for ln in option_lines:
        mo = re.match(r'^-\s+(.*)$', ln.strip())
        if mo:
            items.append(mo.group(1).strip())
    if len(items) < 2:
        raise ValueError("::reorder needs at least 2 items")
    rows = []
    for i, text in enumerate(items, start=1):
        rows.append(
            f'<div class="lesson-ro-item" data-order="{i}" draggable="true">'
            f'<span class="lesson-ro-grip" aria-hidden="true">&#8942;&#8942;</span>'
            f'<span class="lesson-ro-tx">{md_inline(text)}</span>'
            f'<span class="lesson-ro-ctrls">'
            f'<button type="button" class="lesson-ro-up" aria-label="Move up">&#8593;</button>'
            f'<button type="button" class="lesson-ro-dn" aria-label="Move down">&#8595;</button>'
            f'</span></div>'
        )
    ok_fb = md_inline(str(cfg.get('ok', 'Exact order.')))
    no_fb = md_inline(str(cfg.get('no', 'Not in order yet. Rearrange the cards and check again.')))
    prompt = md_inline(str(cfg.get('prompt', 'Arrange these steps from first to last:')))
    head_html = _build_check_head(prompt, hints or [])
    inner = (
        f'<div class="lesson-reorder">'
        + head_html +
        f'<div class="lesson-ro-list">' + '\n'.join(rows) + '</div>'
        f'<div class="lesson-check-actions">'
        f'<button type="button" class="lesson-check-btn">Check order</button>'
        f'</div>'
        f'<div class="lesson-qfb lesson-qfb-ok">{ok_fb}</div>'
        f'<div class="lesson-qfb lesson-qfb-no">{no_fb}</div>'
        '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_fill_blank(slug, n, directive_line, hints=None):
    cfg = _parse_directive_json(directive_line, 'fill-blank')
    diff = _difficulty(cfg)
    prompt_raw = str(cfg.get('prompt', ''))
    blanks = [str(b) for b in cfg.get('blanks', [])]
    bank = [str(b) for b in cfg.get('bank', blanks)]
    if not blanks or '___' not in prompt_raw:
        raise ValueError("::fill-blank requires 'prompt' containing '___' and non-empty 'blanks'")
    parts = prompt_raw.split('___')
    if len(parts) - 1 != len(blanks):
        raise ValueError(f"::fill-blank has {len(parts) - 1} '___' slots but {len(blanks)} answers in 'blanks'")
    sent_html = []
    for idx, piece in enumerate(parts):
        sent_html.append(md_inline(piece))
        if idx < len(blanks):
            ans = html.escape(blanks[idx], quote=True)
            sent_html.append(
                f'<button type="button" class="lesson-blank-slot" data-slot="{idx}" data-answer="{ans}">___</button>'
            )
    chips = []
    for idx, word in enumerate(bank):
        chips.append(
            f'<button type="button" class="lesson-chip" data-chip="{idx}" data-val="{html.escape(word, quote=True)}">'
            f'{escape_html(word)}</button>'
        )
    ok_fb = md_inline(str(cfg.get('ok', 'Spot on.')))
    no_fb = md_inline(str(cfg.get('no', 'Check the highlighted blanks and try again.')))
    head_html = _build_check_head('Tap chips below to fill the blanks:', hints or [])
    inner = (
        f'<div class="lesson-fill">'
        + head_html +
        f'<div class="lesson-fill-sent">{"".join(sent_html)}</div>'
        f'<div class="lesson-chip-bank">' + ''.join(chips) + '</div>'
        f'<div class="lesson-check-actions">'
        f'<button type="button" class="lesson-check-btn">Check answer</button>'
        f'<button type="button" class="lesson-reset-btn">Clear</button>'
        f'</div>'
        f'<div class="lesson-qfb lesson-qfb-ok">{ok_fb}</div>'
        f'<div class="lesson-qfb lesson-qfb-no">{no_fb}</div>'
        '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_predict(slug, n, directive_line, option_lines, hints=None):
    cfg = _parse_directive_json(directive_line, 'predict')
    diff = _difficulty(cfg)
    correct = int(cfg.get('correct', 1))
    code = str(cfg.get('code', ''))
    opts, ok_fb, no_fb = [], str(cfg.get('ok', 'Right prediction.')), str(cfg.get('no', 'Not quite. Trace the expression once more and try again.'))
    for ln in option_lines:
        mo = re.match(r'^-\s+(.*)$', ln.strip())
        if not mo:
            continue
        text = mo.group(1)
        m2 = re.search(r'\s::(ok|no)\b\s*(.*)$', text)
        if m2:
            kind, fb = m2.group(1), m2.group(2).strip()
            text = text[:m2.start()].strip()
            if kind == 'ok':
                ok_fb = fb
            else:
                no_fb = fb
        opts.append(text)
    if len(opts) < 2:
        raise ValueError("::predict needs at least 2 options")
    btns = []
    for i, text in enumerate(opts, start=1):
        letter = chr(64 + i)
        btns.append(
            f'<button type="button" class="lesson-opt" data-i="{i}">'
            f'<span class="lesson-opt-mk">{letter}</span>'
            f'<span class="lesson-opt-tx">{md_inline(text)}</span></button>'
        )
    code_html = (f'<pre class="lesson-predict-code"><code>{escape_html(code)}</code></pre>' if code else '')
    fb = (f'<div class="lesson-qfb lesson-qfb-ok">{md_inline(ok_fb)}</div>'
          f'<div class="lesson-qfb lesson-qfb-no">{md_inline(no_fb)}</div>')
    head_html = _build_check_head('Predict the result before running:', hints or [])
    inner = (
        f'<div class="lesson-predict" data-correct="{correct}" data-retry="1">'
        + head_html + code_html + '\n'.join(btns) + '\n' + fb + '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_match(slug, n, directive_line, hints=None):
    cfg = _parse_directive_json(directive_line, 'match')
    diff = _difficulty(cfg)
    pairs = cfg.get('pairs', [])
    if len(pairs) < 2:
        raise ValueError("::match requires at least 2 [left, right] pairs")
    left_btns, right_btns = [], []
    for idx, pair in enumerate(pairs, start=1):
        left_btns.append(
            f'<button type="button" class="lesson-match-item lesson-match-l" data-pair="{idx}">'
            f'<span class="lesson-match-tag"></span><span>{md_inline(str(pair[0]))}</span></button>'
        )
        right_btns.append(
            f'<button type="button" class="lesson-match-item lesson-match-r" data-pair="{idx}">'
            f'<span class="lesson-match-tag"></span><span>{md_inline(str(pair[1]))}</span></button>'
        )
    ok_fb = md_inline(str(cfg.get('ok', 'All pairs matched.')))
    no_fb = md_inline(str(cfg.get('no', 'Some pairs do not match. Click any wrong pair to re-link and check again.')))
    prompt = md_inline(str(cfg.get('prompt', 'Match each item on the left with its partner on the right:')))
    head_html = _build_check_head(prompt, hints or [])
    inner = (
        f'<div class="lesson-match">'
        + head_html +
        f'<div class="lesson-match-grid">'
        f'<div class="lesson-match-col lesson-match-left">' + '\n'.join(left_btns) + '</div>'
        f'<div class="lesson-match-col lesson-match-right">' + '\n'.join(right_btns) + '</div>'
        f'</div>'
        f'<div class="lesson-check-actions">'
        f'<button type="button" class="lesson-check-btn">Check matches</button>'
        f'<button type="button" class="lesson-reset-btn">Reset</button>'
        f'</div>'
        f'<div class="lesson-qfb lesson-qfb-ok">{ok_fb}</div>'
        f'<div class="lesson-qfb lesson-qfb-no">{no_fb}</div>'
        '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_slider_guess(slug, n, directive_line, hints=None):
    cfg = _parse_directive_json(directive_line, 'slider-guess')
    diff = _difficulty(cfg)
    vmin = cfg.get('min', 0)
    vmax = cfg.get('max', 10)
    step = cfg.get('step', 0.1)
    start = cfg.get('start', round((float(vmin) + float(vmax)) / 2, 4))
    answer = cfg.get('answer')
    if answer is None:
        raise ValueError("::slider-guess requires 'answer'")
    tol = cfg.get('tol', abs(float(vmax) - float(vmin)) * 0.1)
    unit = str(cfg.get('unit', ''))
    label = md_inline(str(cfg.get('label', 'Slide to your best estimate:')))
    ok_fb = md_inline(str(cfg.get('ok', f'Right in the target zone (exact value: {answer}{unit}).')))
    no_fb = md_inline(str(cfg.get('no', 'Not quite close enough yet. Adjust the slider and lock in again.')))
    val_html = f'<strong class="lesson-slider-val">{start}{escape_html(unit)}</strong>'
    head_html = _build_check_head(label, hints or [], extra_right=val_html)
    inner = (
        f'<div class="lesson-slider" data-min="{vmin}" data-max="{vmax}" data-step="{step}" '
        f'data-answer="{answer}" data-tol="{tol}" data-unit="{html.escape(unit, quote=True)}">'
        + head_html +
        f'<div class="lesson-slider-wrap">'
        f'<input type="range" class="lesson-slider-input" min="{vmin}" max="{vmax}" step="{step}" value="{start}">'
        f'<div class="lesson-slider-ticks"><span>{vmin}{escape_html(unit)}</span><span>{vmax}{escape_html(unit)}</span></div>'
        f'<div class="lesson-slider-reveal" hidden></div>'
        f'</div>'
        f'<div class="lesson-check-actions">'
        f'<button type="button" class="lesson-check-btn">Lock in estimate</button>'
        f'</div>'
        f'<div class="lesson-qfb lesson-qfb-ok">{ok_fb}</div>'
        f'<div class="lesson-qfb lesson-qfb-no">{no_fb}</div>'
        '</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate', True))


def build_tryit(slug, n, starter_code, check_line, solution_code, hints=None):
    cfg = _parse_directive_json(check_line, 'check')
    diff = _difficulty(cfg)
    regex = html.escape(str(cfg.get('regex', '')), quote=True)
    ok = md_inline(str(cfg.get('ok', 'Correct.')))
    no = md_inline(str(cfg.get('no', 'Not yet, try again.')))
    sol = ''
    if solution_code is not None:
        sol = ('<details class="lesson-tryit-sol"><summary>Show answer</summary>'
               f'<pre><code class="language-r">{escape_html(solution_code)}</code></pre></details>')
    head_html = _build_check_head('', hints or [])
    inner = (
        f'<div class="lesson-tryit" data-check-regex="{regex}">'
        + head_html +
        f'<textarea class="lesson-tryit-input" spellcheck="false">{escape_html(starter_code)}</textarea>'
        f'<div class="lesson-tryit-actions">'
        f'<button type="button" class="lesson-tryit-check">Check</button>'
        f'<span class="lesson-tryit-fb lesson-tryit-ok">{ok}</span>'
        f'<span class="lesson-tryit-fb lesson-tryit-no">{no}</span>'
        f'</div>{sol}</div>'
    )
    return _exercise_open(slug, n, diff) + '\n' + inner + '\n</section>', bool(cfg.get('gate'))


_INLINE_CHECK_PREFIXES = (
    '::quiz', '::multi-select', '::reorder', '::fill-blank',
    '::predict', '::match', '::slider-guess',
)


def _consume_inline_check(lines, k, slug, n):
    """Parse one interactive check directive starting at lines[k].
    Returns (html_str, is_gated, next_k).
    """
    head = lines[k].strip()
    opt_lines, hints = [], []
    j = k + 1
    needs_opts = head.startswith(('::quiz', '::multi-select', '::reorder', '::predict'))
    while j < len(lines):
        s = lines[j].strip()
        if not s:
            # Allow a single blank line between options and ::hint, stop if prose follows
            if j + 1 < len(lines) and (lines[j + 1].strip().startswith('::hint') or (needs_opts and lines[j + 1].strip().startswith('- '))):
                j += 1
                continue
            break
        if needs_opts and s.startswith('- '):
            opt_lines.append(lines[j])
            j += 1
            continue
        if s.startswith('::hint'):
            hints.append(s[len('::hint'):].strip())
            j += 1
            continue
        break
    if head.startswith('::quiz'):
        h, g = build_quiz(slug, n, head, opt_lines, hints)
    elif head.startswith('::multi-select'):
        h, g = build_multi_select(slug, n, head, opt_lines, hints)
    elif head.startswith('::reorder'):
        h, g = build_reorder(slug, n, head, opt_lines, hints)
    elif head.startswith('::fill-blank'):
        h, g = build_fill_blank(slug, n, head, hints)
    elif head.startswith('::predict'):
        h, g = build_predict(slug, n, head, opt_lines, hints)
    elif head.startswith('::match'):
        h, g = build_match(slug, n, head, hints)
    elif head.startswith('::slider-guess'):
        h, g = build_slider_guess(slug, n, head, hints)
    else:
        raise ValueError(f"Unknown inline check directive: {head}")
    return h, g, j


def _parse_mixed_lines(lines, slug, n):
    """Render prose with ::widget and inline interactive checks IN PLACE."""
    parts, buf = [], []
    any_gated = False
    in_fence = False
    k = 0
    while k < len(lines):
        ln = lines[k]
        s = ln.strip()
        if s.startswith('```'):
            in_fence = not in_fence
            buf.append(ln)
            k += 1
            continue
        if not in_fence and s.startswith('::widget'):
            if buf:
                parts.append(('prose', '\n'.join(buf)))
                buf = []
            parts.append(('widget', build_widget(ln)))
            k += 1
            continue
        if not in_fence and s.startswith(_INLINE_CHECK_PREFIXES):
            if buf:
                parts.append(('prose', '\n'.join(buf)))
                buf = []
            h, g, k = _consume_inline_check(lines, k, slug, n)
            any_gated = any_gated or g
            parts.append(('interactive', h))
            continue
        buf.append(ln)
        k += 1
    if buf:
        parts.append(('prose', '\n'.join(buf)))
    return parts, any_gated


# ---------------------------------------------------------------------------
# Per-step assembly
# ---------------------------------------------------------------------------
def parse_step(stype, smd, slug, n):
    eyebrow, lines = _pop_eyebrow(smd.split('\n'))
    # ::prose-only <reason> is an authoring/quality-gate marker (a deliberate,
    # justified exemption from R6); it is metadata, never rendered.
    lines = [ln for ln in lines if not ln.strip().lower().startswith('::prose-only')]
    interactive, gated = '', False

    if stype == 'quiz':
        parts, gated = _parse_mixed_lines(lines, slug, n)
        prose_md = None

    elif stype == 'tryit':
        # The textarea starter is the LAST code block before ::check / ::solution; an earlier block
        # is a setup cell the learner runs first, rendered with the prose as a normal cell. (It was
        # the FIRST block, which turned a setup cell into the textarea, so nothing defined it, and
        # left the real starter as a dead cell. Found on the ML+ port, 2026-11-09.)
        stop = next((k for k, ln in enumerate(lines) if ln.strip().startswith(('::check', '::solution'))), len(lines))
        ci, k = -1, _first_code_index(lines[:stop])
        while k != -1:
            ci = k
            _c, _l, e = _extract_code_block(lines, k)
            nxt = _first_code_index(lines[e:stop]) if e < stop else -1
            k = e + nxt if nxt != -1 else -1
        if ci == -1:
            ci = _first_code_index(lines)   # no block before the check: unchanged behaviour
        starter, after = '', lines
        if ci != -1:
            starter, _lang, end = _extract_code_block(lines, ci)
            prose_md = '\n'.join(lines[:ci])
            after = lines[end:]
        else:
            prose_md = '\n'.join(lines)
        check_line = next((ln for ln in after if ln.strip().startswith('::check')), '::check {}')
        tryit_hints = [ln.strip()[len('::hint'):].strip() for ln in after if ln.strip().startswith('::hint')]
        sol_code = None
        si = next((k for k, ln in enumerate(after) if ln.strip().startswith('::solution')), -1)
        if si != -1:
            sci = _first_code_index(after[si + 1:])
            if sci != -1:
                sol_code, _l, _e = _extract_code_block(after[si + 1:], sci)
        interactive, gated = build_tryit(slug, n, starter, check_line, sol_code, tryit_hints)
        # Prose the author wrote AFTER the try-it (a hint, a "what to notice")
        # used to be silently dropped. Keep it, rendered after the try-it box.
        trailing, k = [], 0
        while k < len(after):
            ln = after[k]
            if ln.strip().startswith(('::check', '::hint')):
                k += 1
                continue
            if ln.strip().startswith('::solution'):
                sci = _first_code_index(after[k + 1:])
                if sci != -1:
                    _c, _l, e2 = _extract_code_block(after[k + 1:], sci)
                    k = k + 1 + e2
                else:
                    k += 1
                continue
            trailing.append(ln)
            k += 1
        if any(t.strip() for t in trailing):
            interactive = interactive + '\n' + render_prose('\n'.join(trailing), slug)

    else:  # cover | concept | widget | complete: prose with ::widget and inline checks IN PLACE
        parts, gated = _parse_mixed_lines(lines, slug, n)
        prose_md = None  # assembled from parts below

    eyebrow_html = (f'<div class="lesson-step-eyebrow">{md_inline(eyebrow)}</div>'
                    if eyebrow else '')
    gate_attr = ' data-gate="1"' if gated else ''
    if prose_md is None:
        rendered = [eyebrow_html] + [render_prose(txt, slug) if kind == 'prose' else txt
                                     for kind, txt in parts]
        body = '\n'.join(p for p in rendered if p)
    else:
        prose_html = render_prose(prose_md, slug)
        body = '\n'.join(p for p in (eyebrow_html, prose_html, interactive) if p)
    return (f'<section class="lesson-step" data-step="{n}" data-step-type="{stype}"{gate_attr}>\n'
            f'{body}\n</section>')


# ---------------------------------------------------------------------------
# Whole-file conversion
# ---------------------------------------------------------------------------
_FM_KEYS = ['title', 'description', 'keywords', 'mathjax', 'webr', 'curriculum_id',
            'post_type', 'course_id', 'course_title', 'course_lesson', 'course_total',
            'course_landing', 'course_next', 'course_prev', 'lesson_access',
            'catalog_blurb', 'lesson_kind', 'target_minutes']

def convert_lesson(md_text, slug):
    fm, body = parse_frontmatter(md_text)
    steps = split_steps(body)
    if not steps:
        raise ValueError("No steps found. A lesson body needs at least one '=== step === <type>' fence.")
    blocks = [parse_step(st, sm, slug, i) for i, (st, sm) in enumerate(steps, start=1)]
    meta_html = ''
    if fm.get('target_minutes'):
        tm = html.escape(str(fm.get('target_minutes')).strip(), quote=True)
        meta_html = f'<div class="lm-meta" data-target-minutes="{tm}" hidden></div>\n\n'

    fm_out = ['---']
    for key in _FM_KEYS:
        if key in fm:
            val = fm[key]
            if isinstance(val, bool):
                fm_out.append(f'{key}: {"true" if val else "false"}')
            else:
                fm_out.append(f'{key}: "{val}"')
    fm_out.append('---')
    fm_out.append('{% raw %}')
    fm_out.append('<!-- md2lesson:generated -->')

    rendered = '\n'.join(fm_out) + '\n\n' + meta_html + '\n\n'.join(blocks) + '\n\n{% endraw %}'
    return _sanitize_dashes(rendered)


def main():
    if len(sys.argv) < 2:
        print("Usage: python _build/md2lesson.py lessons/<Slug>.md [--force]")
        return 1
    src = sys.argv[1]
    force = '--force' in sys.argv
    with open(src, 'r', encoding='utf-8') as f:
        md = f.read()

    basename = os.path.splitext(os.path.basename(src))[0]
    repo_root = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(src)), '..'))

    # Cross-dir slug collision guard: lessons share the root + grading-hub
    # namespace with posts, so a duplicate stem would clobber a page and merge
    # grading hubs. Abort loudly.
    out_dir = os.path.join(repo_root, '_lessons')
    outpath = os.path.join(out_dir, basename + '.html')
    clashes = []
    if os.path.exists(os.path.join(repo_root, 'posts', basename + '.md')):
        clashes.append(f'posts/{basename}.md')
    if os.path.exists(os.path.join(repo_root, '_posts', basename + '.html')):
        clashes.append(f'_posts/{basename}.html')
    root_html = os.path.join(repo_root, basename + '.html')
    if os.path.exists(root_html) and not os.path.exists(outpath):
        clashes.append(f'{basename}.html (existing root page)')
    if clashes:
        print(f"ERROR: lesson slug '{basename}' collides with: {', '.join(clashes)}")
        print("  Rename the lesson (use a course prefix, e.g. RF-Course-Lesson-1).")
        return 1

    # Direct-edit guard.
    if os.path.exists(outpath) and not force:
        with open(outpath, 'r', encoding='utf-8') as fp:
            head = fp.read(2000)
        if '<!-- md2lesson:generated -->' not in head:
            print(f"ERROR: _lessons/{basename}.html lacks the md2lesson marker - direct edits would be lost.")
            print("  Pass --force to overwrite.")
            return 1

    result = convert_lesson(md, basename)
    os.makedirs(out_dir, exist_ok=True)
    with open(outpath, 'w', encoding='utf-8') as f:
        f.write(result)
    print(f"Converted: {os.path.relpath(outpath, repo_root)}  ({len(split_steps(parse_frontmatter(md)[1]))} steps)")
    return 0


if __name__ == '__main__':
    sys.exit(main())
