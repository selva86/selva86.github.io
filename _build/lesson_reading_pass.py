#!/usr/bin/env python3
"""Deterministic final reading-experience polish pass for Lesson Engine v2 HTML.

Zero AI, zero prose rewrites, 100% deterministic HTML + CSS + runtime pass.
Designed to run directly after `_build/md2lesson.py` and before `_build/build.py`:

    python _build/md2lesson.py lessons/<Slug>.md --force
    python _build/lesson_reading_pass.py _lessons/<Slug>.html
    python _build/build.py --only <Slug>.html

What it transforms deterministically (without altering a single word of prose,
R code, quiz key, regex check, or widget config):
  1. Cover slide magazine opener: 2-col hero + auto-lifted serif Driving Question
  2. Sentence-boundary micro-paragraph splitter (caps dense paragraphs at ~2 sentences)
  3. 3-way smart inline <code> classification (numeric figures / math / R tokens)
  4. Typeset mathematical equation & multi-line derivation plates
  5. Editorial hairline tables with automatic spark-bars & paired comparison bars
  6. Structured lists -> 2-col contrast cards, 3-col spec strips, bibliography rows
  7. Role-differentiated paragraphs (lead, action cue, takeaway band, quiet side-note)
  8. Framed diagram gallery with clean light-backdrop click-to-zoom lightbox
  9. Interactive R code blocks: separates #> expected output out of the editor into
     a collapsible Output Shelf + auto-parsed KPI readout strip & formatted mini-table
     (applied to BOTH expected preview and live R execution output)
 10. Active checkpoint card styling + automatic 2x2 grid for short 4-option checks
 11. Quiet Reading Comfort Bar (Focus Pace beat-by-beat reveal, A-/A+ text size,
     and wide-screen Side-by-Side Code Workbench)
"""

import html as html_mod
import os
import re
import sys
import warnings
from bs4 import BeautifulSoup, MarkupResemblesLocatorWarning, NavigableString, Tag

warnings.filterwarnings("ignore", category=MarkupResemblesLocatorWarning)

LRP_MARKER = "<!-- lrp:polished:v1 -->"

# Abbreviations that should never terminate a sentence split
_ABBREV_RE = re.compile(
    r"(?:\b(?:e\.g|i\.e|vs|Dr|Mr|Mrs|Ms|Prof|Fig|Eq|St|No|al|etc|min|sec|approx|est)\.$)",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# 1. Deterministic sentence splitter (HTML-safe, zero text loss)
# ---------------------------------------------------------------------------
def _plain_word_count(text):
    return len(re.findall(r"\S+", text or ""))


def _split_p_html_into_sentences(p_inner_html):
    """Split an inline HTML paragraph string into sentences at top-level
    sentence boundaries (never inside HTML tags, <code>, <strong>, <a>,
    parentheses, quotes, or decimal numbers).
    """
    n = len(p_inner_html)
    out = []
    start = 0
    tag_depth = 0
    paren_depth = 0
    math_inline = False
    math_display = False
    in_quote = False
    i = 0

    # Never split pure display-math paragraphs \[ ... \]
    plain_trim = re.sub(r"<[^>]+>", "", p_inner_html).strip()
    if plain_trim.startswith(r"\[") and plain_trim.endswith(r"\]"):
        return [p_inner_html]

    while i < n:
        ch = p_inner_html[i]
        # Track MathJax inline \( ... \) and display \[ ... \] delimiters
        if ch == "\\" and i + 1 < n:
            nxt2 = p_inner_html[i + 1]
            if nxt2 == "(":
                math_inline = True
                i += 2
                continue
            elif nxt2 == ")":
                math_inline = False
                i += 2
                continue
            elif nxt2 == "[":
                math_display = True
                i += 2
                continue
            elif nxt2 == "]":
                math_display = False
                i += 2
                continue
        if ch == "<":
            # Track HTML tags; also track inline tag nesting depth for <code>, <a>
            end = p_inner_html.find(">", i)
            if end == -1:
                break
            tag_raw = p_inner_html[i + 1 : end].strip()
            tname = re.split(r"[\s/>]", tag_raw.lstrip("/"))[0].lower()
            if tname in ("code", "a", "strong", "em", "span"):
                if tag_raw.startswith("/"):
                    tag_depth = max(0, tag_depth - 1)
                elif not tag_raw.endswith("/"):
                    tag_depth += 1
            i = end + 1
            continue

        if tag_depth == 0 and not math_inline and not math_display:
            if ch == "(":
                paren_depth += 1
            elif ch == ")":
                paren_depth = max(0, paren_depth - 1)
            elif ch == '"':
                in_quote = not in_quote

            if paren_depth == 0 and not in_quote and ch in ".?!":
                # Avoid decimals like 10.4 or ellipses
                nxt = p_inner_html[i + 1] if i + 1 < n else ""
                prev = p_inner_html[i - 1] if i > 0 else ""
                if ch == "." and prev.isdigit() and nxt.isdigit():
                    i += 1
                    continue
                # Include optional closing quote right after punctuation
                j = i + 1
                while j < n and p_inner_html[j] in '"\')':
                    j += 1
                # Must be followed by whitespace + sentence start (capital letter, digit, quote, or tag)
                if j < n and p_inner_html[j].isspace():
                    k = j
                    while k < n and p_inner_html[k].isspace():
                        k += 1
                    # Check abbreviation on plain prefix
                    chunk_plain = re.sub(r"<[^>]+>", "", p_inner_html[start : i + 1]).strip()
                    if ch == "." and _ABBREV_RE.search(chunk_plain):
                        i = j
                        continue
                    if k < n:
                        rest_first = p_inner_html[k]
                        # Peek past opening tag if sentence starts with <strong> / <code> / <em>
                        peek = rest_first
                        if rest_first == "<":
                            m_peek = re.match(r"^(?:<[^>]+>)+(\S)", p_inner_html[k:])
                            peek = m_peek.group(1) if m_peek else ""
                        if peek and (peek.isupper() or peek.isdigit() or peek in '"\''):
                            seg = p_inner_html[start:j].strip()
                            if seg:
                                out.append(seg)
                            start = k
                            i = k
                            continue
        i += 1

    tail = p_inner_html[start:].strip()
    if tail:
        out.append(tail)
    return out


def _group_sentences_to_beats(sentences, max_words=38):
    """Group sentences into compact 1-2 sentence visual beats without losing
    a single character."""
    if len(sentences) <= 1:
        return sentences
    plain_lens = [_plain_word_count(re.sub(r"<[^>]+>", "", s)) for s in sentences]
    total_words = sum(plain_lens)
    if len(sentences) == 2 and total_words <= 42:
        return [" ".join(sentences)]

    beats = []
    cur = []
    cur_w = 0
    for s, w in zip(sentences, plain_lens):
        if cur and (len(cur) >= 2 or cur_w + w > max_words):
            beats.append(" ".join(cur))
            cur = [s]
            cur_w = w
        else:
            cur.append(s)
            cur_w += w
    if cur:
        beats.append(" ".join(cur))
    return beats


def split_dense_paragraph(soup, p_tag, max_words=38):
    """Replace a dense <p> with 2+ compact <p> beats if warranted.
    Returns list of resulting <p> tags."""
    inner = p_tag.decode_contents().strip()
    if not inner:
        return [p_tag]
    sents = _split_p_html_into_sentences(inner)
    beats = _group_sentences_to_beats(sents, max_words=max_words)
    if len(beats) <= 1:
        return [p_tag]
    created = []
    for idx, b in enumerate(beats):
        np = soup.new_tag("p")
        if p_tag.get("class"):
            np["class"] = list(p_tag.get("class"))
        if idx > 0:
            np["data-lrp-split"] = "1"
        frag = BeautifulSoup(b, "html.parser")
        for child in list(frag.contents):
            np.append(child)
        created.append(np)
    for np in created:
        p_tag.insert_before(np)
    p_tag.decompose()
    return created


# ---------------------------------------------------------------------------
# 2. Smart 3-way inline <code> classifier (numeric / math / R code)
# ---------------------------------------------------------------------------
_PURE_NUM_RE = re.compile(
    r"^[+-]?\d[\d,]*(?:\.\d+)?%?$|"
    r"^\[[+-]?\d[\d.]*,\s*[+-]?\d[\d.]*\]$|"
    r"^[A-Za-z][A-Za-z0-9_ ]{0,14}\s*=\s*[+-]?\d[\d,]*(?:\.\d+)?%?$"
)
_R_SYNTAX_RE = re.compile(
    r"<-|\$|::|\[\s*|\b(?:lm|rnorm|quantile|mean|round|sum|seq_len|numeric|data\.frame|"
    r"print|cat|c|ggplot|geom_\w+|factor|for|if|else|TRUE|FALSE|NA|NULL)\b|____|\b[a-z]+_[a-z0-9_]+\("
)
_MATH_TOKEN_RE = re.compile(
    r"(?:\^|\bsqrt\(|\+/-|[=/*+]|(?<![A-Za-z])-(?![A-Za-z]))"
)


def _typeset_math_html(raw_text):
    """Deterministic typographic polish for plain-text math expressions while
    keeping variable names exact so they match R code 1-to-1."""
    s = html_mod.escape(raw_text)
    s = re.sub(r"\^([0-9]+|[a-zA-Z])", r"<sup>\1</sup>", s)
    s = s.replace("+/-", "&plusmn;")
    s = s.replace("-&gt;", "&rarr;")
    s = re.sub(r"\bsqrt\(", "&radic;(", s)
    s = re.sub(r"\s\*\s", " &middot; ", s)
    s = re.sub(r"\s-\s", " &minus; ", s)
    return s


def classify_inline_codes(soup, step):
    """Classify every inline <code> inside prose/list/table cells of a step."""
    for code in list(step.find_all("code")):
        if code.find_parent(["pre", "textarea", "h1", "h2", "h3", "h4"]) is not None:
            continue
        if code.find_parent(class_=["webr-container", "lesson-tryit", "lesson-predict-code", "lesson-widget"]):
            continue
        txt = code.get_text()
        t = txt.strip()
        if not t:
            continue
        # Remove any previous lrp-* classes
        cls = [c for c in (code.get("class") or []) if not c.startswith("lrp-")]

        if "://" in t or _R_SYNTAX_RE.search(t) or (t.endswith(")") and re.match(r"^[A-Za-z_.][A-Za-z0-9_.]*\(", t) and not t.startswith("sqrt(")):
            cls.append("lrp-r")
            code["class"] = cls
        elif _PURE_NUM_RE.match(t) or ("," in t and all(_PURE_NUM_RE.match(p.strip()) for p in t.split(","))):
            cls.append("lrp-num")
            code["class"] = cls
        elif _MATH_TOKEN_RE.search(t) and len(t) <= 80:
            cls.append("lrp-math")
            code["class"] = cls
            math_frag = BeautifulSoup(_typeset_math_html(t), "html.parser")
            code.clear()
            for ch in list(math_frag.contents):
                code.append(ch)
        elif re.match(r"^(?:n|B|SE|SD|df|p|r|t|z|F|X|Y|mu|sigma|tau|kappa|alpha|beta|theta|lambda)$", t):
            cls.append("lrp-sym")
            code["class"] = cls
        else:
            cls.append("lrp-r")
            code["class"] = cls


# ---------------------------------------------------------------------------
# 3. Typeset Equation & Multi-Line Derivation Plates
# ---------------------------------------------------------------------------
def _split_top_level_fraction(expr):
    """If expr is a clean `LHS = (A) / (B)` or `(A) / (B)` with a single
    top-level `/` outside parentheses, return (lhs_or_none, num, den)."""
    s = expr.strip()
    lhs = None
    rhs = s
    # Split on first top-level '='
    depth = 0
    eq_idx = -1
    for idx, ch in enumerate(s):
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif ch == "=" and depth == 0:
            eq_idx = idx
            break
    if eq_idx != -1:
        lhs = s[:eq_idx].strip()
        rhs = s[eq_idx + 1 :].strip()

    # Check if rhs has a single top-level '/' and no top-level '+' or '-'
    depth = 0
    slash_positions = []
    has_top_add = False
    for idx, ch in enumerate(rhs):
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif depth == 0:
            if ch == "/":
                slash_positions.append(idx)
            elif ch in "+-" and idx > 0:
                has_top_add = True
    if len(slash_positions) != 1 or has_top_add:
        return None
    sp = slash_positions[0]
    num = rhs[:sp].strip()
    den = rhs[sp + 1 :].strip()
    if not num or not den:
        return None
    # Strip balanced outer parens from num and den for cleaner fraction rendering
    def _unparen(x):
        while x.startswith("(") and x.endswith(")"):
            d = 0
            ok = True
            for k, c in enumerate(x):
                if c == "(":
                    d += 1
                elif c == ")":
                    d -= 1
                if d == 0 and k < len(x) - 1:
                    ok = False
                    break
            if ok:
                x = x[1:-1].strip()
            else:
                break
        return x

    return lhs, _unparen(num), _unparen(den)


def _render_math_expr_html(expr, allow_frac=True):
    """Render an equation expression with optional stacked horizontal fraction."""
    if allow_frac:
        frac = _split_top_level_fraction(expr)
        if frac:
            lhs, num, den = frac
            lhs_html = (
                f'<span class="lrp-eq-lhs">{_typeset_math_html(lhs)}</span>'
                f'<span class="lrp-eq-op">=</span>'
                if lhs
                else ""
            )
            return (
                f'<span class="lrp-eq-fracline">{lhs_html}'
                f'<span class="lrp-frac">'
                f'<span class="lrp-frac-num">{_typeset_math_html(num)}</span>'
                f'<span class="lrp-frac-den">{_typeset_math_html(den)}</span>'
                f"</span></span>"
            )
    return f'<span class="lrp-eq-line">{_typeset_math_html(expr)}</span>'


def transform_equation_plates(soup, step):
    """Convert non-R <pre><code> blocks into crisp mathematical derivation plates."""
    for pre in list(step.find_all("pre")):
        if pre.find_parent(class_=["webr-container", "lesson-tryit", "lesson-predict", "lesson-widget"]):
            continue
        if "webr-output" in (pre.get("class") or []) or "lesson-predict-code" in (pre.get("class") or []):
            continue
        code = pre.find("code")
        if not code:
            continue
        cls = code.get("class") or []
        if any(c.startswith("language-r") for c in cls):
            continue

        raw = code.get_text().strip("\n")
        if not raw.strip():
            continue
        lines = raw.splitlines()
        non_empty = [ln for ln in lines if ln.strip()]

        fig = soup.new_tag("figure")
        if len(non_empty) == 1:
            fig["class"] = ["lrp-eq-plate", "lrp-eq-single"]
            body_html = _render_math_expr_html(non_empty[0].strip(), allow_frac=True)
            frag = BeautifulSoup(f'<div class="lrp-eq-center">{body_html}</div>', "html.parser")
            for ch in list(frag.contents):
                fig.append(ch)
        else:
            fig["class"] = ["lrp-eq-plate", "lrp-eq-deriv"]
            rows_html = []
            # Detect pure continuation chain like `B = ...` / `  = ...` / `  = ...`
            is_eq_chain = all(
                re.match(r"^\s*=", ln) or idx == 0
                for idx, ln in enumerate(non_empty)
            )
            step_num = 0
            last_non_empty_idx = max(i for i, l in enumerate(lines) if l.strip())

            for idx, ln in enumerate(lines):
                s = ln.strip()
                if not s:
                    rows_html.append('<div class="lrp-eq-gap" aria-hidden="true"></div>')
                    continue
                is_last = idx == last_non_empty_idx
                # Annotation line (plain English ending in ':' or starting with verb)
                if re.match(r"^(?:multiply|divide|add|subtract|substitute|rewrite|where|since|factor)\b", s, re.IGNORECASE):
                    rows_html.append(f'<div class="lrp-eq-note">{_typeset_math_html(s)}</div>')
                elif "->" in s:
                    parts = s.split("->", 1)
                    rows_html.append(
                        f'<div class="lrp-eq-arrow-row">'
                        f'<span class="lrp-eq-ar-l">{_typeset_math_html(parts[0].strip())}</span>'
                        f'<span class="lrp-eq-ar-sym">&rarr;</span>'
                        f'<span class="lrp-eq-ar-r">{_typeset_math_html(parts[1].strip())}</span>'
                        f"</div>"
                    )
                elif is_eq_chain:
                    row_cls = "lrp-eq-row lrp-eq-result" if is_last else "lrp-eq-row"
                    if s.startswith("="):
                        rhs = s[1:].strip()
                        expr_html = (
                            f'<span class="lrp-eq-cont-op">=</span>'
                            f'{_render_math_expr_html(rhs, allow_frac=True)}'
                        )
                    else:
                        expr_html = _render_math_expr_html(s, allow_frac=True)
                    rows_html.append(
                        f'<div class="{row_cls}">'
                        f'<div class="lrp-eq-expr">{expr_html}</div>'
                        f"</div>"
                    )
                else:
                    row_cls = "lrp-eq-row lrp-eq-result" if (is_last and "=" in s) else "lrp-eq-row lrp-eq-plain"
                    if s.startswith("="):
                        rhs = s[1:].strip()
                        expr_html = (
                            f'<span class="lrp-eq-cont-op">=</span>'
                            f'{_render_math_expr_html(rhs, allow_frac=False)}'
                        )
                    else:
                        expr_html = _render_math_expr_html(s, allow_frac=is_last)
                    rows_html.append(
                        f'<div class="{row_cls}"><div class="lrp-eq-expr">{expr_html}</div></div>'
                    )
            frag = BeautifulSoup('<div class="lrp-eq-stack">' + "".join(rows_html) + "</div>", "html.parser")
            for ch in list(frag.contents):
                fig.append(ch)
        pre.replace_with(fig)


# ---------------------------------------------------------------------------
# 4. Editorial Data Tables with Automatic Spark-Bars & Paired Scale Bars
# ---------------------------------------------------------------------------
def _extract_unit_fraction(text):
    """If cell text represents a percentage (0-100%) or ends with / is a [0,1]
    weight/probability decimal (e.g. `0.750` or `108 / (108 + 36) = 0.750`),
    return a float in [0.0, 1.0]. Otherwise return None."""
    t = text.strip()
    m_pct = re.search(r"(?:^|=\s*|\()(\d+(?:\.\d+)?)%", t)
    if m_pct:
        v = float(m_pct.group(1))
        if 0.0 <= v <= 100.0:
            return v / 100.0
    m_dec = re.search(r"(?:^|=\s*)(0\.\d+|1\.0+)(?:\s|$)", t)
    if m_dec:
        v = float(m_dec.group(1))
        if 0.0 <= v <= 1.0:
            return v
    return None


def _extract_plain_float(text):
    t = text.strip().replace(",", "")
    if re.match(r"^[+-]?\d+(?:\.\d+)?$", t):
        return float(t)
    return None


def transform_tables(soup, step):
    """Upgrade Bootstrap tables into editorial hairline tables with deterministic
    spark-bars, paired scale bars, summary row emphasis, and status ink."""
    for tbl in list(step.find_all("table")):
        if tbl.find_parent(class_="lrp-table-wrap"):
            continue
        tbl["class"] = ["lrp-table"]
        thead = tbl.find("thead")
        tbody = tbl.find("tbody")
        if not tbody:
            continue
        rows = tbody.find_all("tr")
        if not rows:
            continue
        ncols = max(len(r.find_all(["td", "th"])) for r in rows)
        headers = [th.get_text(" ", strip=True) for th in (thead.find_all("th") if thead else [])]

        # Inspect each column deterministically
        col_texts = [[] for _ in range(ncols)]
        for r in rows:
            cells = r.find_all(["td", "th"])
            for ci in range(ncols):
                col_texts[ci].append(cells[ci].get_text(" ", strip=True) if ci < len(cells) else "")

        col_is_num = []
        col_unit_vals = []
        col_plain_vals = []
        for ci in range(ncols):
            vals_u = [_extract_unit_fraction(x) for x in col_texts[ci]]
            vals_f = [_extract_plain_float(x) for x in col_texts[ci]]
            col_unit_vals.append(vals_u)
            col_plain_vals.append(vals_f)
            is_num = all(v is not None for v in vals_f) and len(vals_f) > 0
            col_is_num.append(is_num)

        # Detect stage-index col 0 (1, 2, 3...)
        col0_stage = (
            ncols >= 2
            and len(rows) >= 2
            and headers
            and headers[0].lower() in ("stage", "step", "#", "order")
            and all(re.match(r"^\d+$", x) for x in col_texts[0])
        )

        # Detect paired positive numeric comparison columns (e.g. Raw SE vs Posterior SD)
        paired_scale_cols = set()
        paired_max = {}
        for ci in range(1, ncols - 1):
            if col_is_num[ci] and col_is_num[ci + 1]:
                h1 = (headers[ci] if ci < len(headers) else "").lower()
                h2 = (headers[ci + 1] if ci + 1 < len(headers) else "").lower()
                if any(k in h1 for k in ("raw", "before", "se", "no pool", "prior")) and any(
                    k in h2 for k in ("post", "after", "sd", "pool", "shrunk")
                ):
                    all_v = [v for v in col_plain_vals[ci] + col_plain_vals[ci + 1] if v is not None and v >= 0]
                    if all_v and max(all_v) > 0:
                        mx = max(all_v)
                        paired_scale_cols.add(ci)
                        paired_scale_cols.add(ci + 1)
                        paired_max[ci] = mx
                        paired_max[ci + 1] = mx

        # Style header alignment
        if thead:
            for ci, th in enumerate(thead.find_all("th")):
                th_cls = list(th.get("class") or [])
                if col_is_num[ci] and not (ci == 0 and col0_stage):
                    th_cls.append("lrp-num-col")
                if th_cls:
                    th["class"] = th_cls

        # Style each cell
        for ri, r in enumerate(rows):
            cells = r.find_all(["td", "th"])
            if not cells:
                continue
            # Summary row: first cell starts with <strong>
            if cells[0].find("strong") is not None and len(rows) >= 2 and ri == len(rows) - 1:
                r["class"] = list(r.get("class") or []) + ["lrp-row-summary"]

            for ci, td in enumerate(cells):
                txt = col_texts[ci][ri]
                td_cls = list(td.get("class") or [])

                if ci == 0 and col0_stage:
                    td_cls.append("lrp-stage-col")
                elif ci == 0 and not col_is_num[0]:
                    td_cls.append("lrp-key-col")

                # Unit-fraction spark-bar (only when >= 2 rows in col match [0,1] or %)
                u_matches = [v for v in col_unit_vals[ci] if v is not None]
                if len(u_matches) >= 2 and col_unit_vals[ci][ri] is not None and len(u_matches) == len(rows):
                    frac = col_unit_vals[ci][ri]
                    td_cls.append("lrp-bar-cell")
                    if col_is_num[ci]:
                        td_cls.append("lrp-num-col")
                    bar = soup.new_tag("div", **{"class": "lrp-cell-bar", "aria-hidden": "true"})
                    fill = soup.new_tag("span", **{"class": "lrp-cell-bar-fill", "style": f"width:{max(2.0, min(100.0, frac * 100.0)):.1f}%"})
                    bar.append(fill)
                    td.append(bar)
                elif ci in paired_scale_cols and col_plain_vals[ci][ri] is not None:
                    val = col_plain_vals[ci][ri]
                    mx = paired_max[ci]
                    pct = max(3.0, min(100.0, (val / mx) * 100.0))
                    is_after = ci > 0 and (ci - 1) in paired_scale_cols
                    td_cls.extend(["lrp-bar-cell", "lrp-num-col"])
                    bar = soup.new_tag("div", **{"class": "lrp-cell-bar", "aria-hidden": "true"})
                    fill_cls = "lrp-cell-bar-fill" + (" is-after" if is_after else " is-before")
                    fill = soup.new_tag("span", **{"class": fill_cls, "style": f"width:{pct:.1f}%"})
                    bar.append(fill)
                    td.append(bar)
                elif col_is_num[ci]:
                    td_cls.append("lrp-num-col")
                else:
                    # Semantic Yes / No status ink
                    if re.match(r"^(?:Yes|TRUE)\b", txt):
                        td_cls.append("lrp-status-ok")
                    elif re.match(r"^(?:No|FALSE)\b", txt):
                        td_cls.append("lrp-status-bad")

                if td_cls:
                    td["class"] = list(dict.fromkeys(td_cls))

        wrap = soup.new_tag("div", **{"class": "lrp-table-wrap"})
        tbl.insert_before(wrap)
        wrap.append(tbl)


# ---------------------------------------------------------------------------
# 5. Structured Lists -> Comparison Cards / Spec Strip / Bibliography
# ---------------------------------------------------------------------------
def _extract_label_body(li):
    """Check if an <li> follows `<strong>Label:</strong> body` or `Label: body`."""
    # Pattern A: starts with <strong>Label:</strong>
    first_el = None
    for ch in li.contents:
        if isinstance(ch, NavigableString) and not str(ch).strip():
            continue
        first_el = ch
        break
    if isinstance(first_el, Tag) and first_el.name == "strong":
        lbl = first_el.get_text(" ", strip=True)
        if lbl.endswith(":"):
            lbl_clean = lbl[:-1].strip()
            # Collect remaining HTML
            clone = BeautifulSoup(li.decode_contents(), "html.parser")
            st = clone.find("strong")
            if st:
                st.decompose()
            rest = clone.decode_contents().strip()
            if rest.startswith(":"):
                rest = rest[1:].strip()
            if lbl_clean and rest:
                return lbl_clean, rest

    # Pattern B: plain text `Label: <code/value>` (for 3-item metric strips)
    raw_html = li.decode_contents().strip()
    m = re.match(r"^([^<>:]{2,36}):\s+(.+)$", raw_html, re.DOTALL)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return None


def transform_lists(soup, step):
    h2 = step.find("h2")
    h2_text = h2.get_text(" ", strip=True).lower() if h2 else ""

    for ul in list(step.find_all("ul", recursive=False)):
        items = ul.find_all("li", recursive=False)
        if not items:
            continue
        # References bibliography slide
        if h2_text == "references":
            ul["class"] = ["lrp-refs"]
            for li in items:
                li["class"] = ["lrp-ref-item"]
            continue

        # Structured Label: Body list (2 or 3 items)
        if len(items) in (2, 3):
            parsed = [_extract_label_body(li) for li in items]
            if all(p is not None for p in parsed):
                grid = soup.new_tag("div")
                grid["class"] = ["lrp-compare-grid"] if len(items) == 2 else ["lrp-spec-grid"]
                for lbl, body_html in parsed:
                    card = soup.new_tag("div", **{"class": "lrp-card"})
                    head = soup.new_tag("div", **{"class": "lrp-card-head"})
                    ttl = soup.new_tag("span", **{"class": "lrp-card-title"})
                    ttl.string = lbl
                    head.append(ttl)
                    body = soup.new_tag("div", **{"class": "lrp-card-body"})
                    frag = BeautifulSoup(body_html, "html.parser")
                    for ch in list(frag.contents):
                        body.append(ch)
                    card.append(head)
                    card.append(body)
                    grid.append(card)
                ul.replace_with(grid)
                continue

        # Default clean editorial bullet list
        ul["class"] = list(ul.get("class") or []) + ["lrp-list"]

    for ol in list(step.find_all("ol", recursive=False)):
        ol["class"] = list(ol.get("class") or []) + ["lrp-ol"]


# ---------------------------------------------------------------------------
# 6. Diagram Gallery Frame (click-to-zoom lightbox)
# ---------------------------------------------------------------------------
def transform_diagrams(soup, step):
    for img in list(step.find_all("img", class_="lesson-diagram")):
        if img.find_parent(class_="lrp-diagram-frame"):
            continue
        fig = soup.new_tag("figure", **{"class": "lrp-diagram-frame"})
        btn = soup.new_tag(
            "button",
            **{
                "type": "button",
                "class": "lrp-zoom-btn",
                "aria-label": "Expand diagram",
                "title": "Expand diagram",
            },
        )
        btn.append(
            BeautifulSoup(
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" '
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
                '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>'
                '<line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>'
                "<span>Expand</span>",
                "html.parser",
            )
        )
        img["class"] = list(img.get("class") or []) + ["lrp-zoomable"]
        img.insert_before(fig)
        bar = soup.new_tag("div", **{"class": "lrp-diagram-bar"})
        bar.append(btn)
        fig.append(bar)
        fig.append(img)


# ---------------------------------------------------------------------------
# 7. Interactive R Code Blocks: split #> expected output out of .webr-editor
# ---------------------------------------------------------------------------
def _summarize_expected_output(exp_lines):
    """Produce a concise 1-phrase preview label like '8 rows · 6 columns' or
    '3 summary metrics' so the collapsed shelf feels informative, not generic."""
    clean = [ln for ln in exp_lines if ln.strip()]
    if not clean:
        return "Preview expected output"
    # Count table-like lines (excluding Grand mean / scalar headers)
    if len(clean) >= 4:
        # Check if header + data rows exist
        for i, ln in enumerate(clean[:-1]):
            cols = ln.split()
            nxt = clean[i + 1].split()
            if len(cols) >= 3 and len(nxt) == len(cols) and all(re.match(r"^[A-Za-z_][A-Za-z0-9_.]*$", c) for c in cols):
                # Count consecutive rows with same column count
                rc = 0
                for r in clean[i + 1 :]:
                    if len(r.split()) == len(cols):
                        rc += 1
                    else:
                        break
                if rc >= 2:
                    return f"Expected output ({rc} rows, {len(cols)} columns)"
    if len(clean) == 2 and len(clean[0].split()) == len(clean[1].split()) and 2 <= len(clean[0].split()) <= 5:
        return f"Expected output ({len(clean[0].split())} summary values)"
    return f"Expected output ({len(clean)} lines)"


def transform_webr_blocks(soup, step):
    """Move trailing #> comment lines out of .webr-editor into a collapsible
    Expected Output Shelf inside .webr-code-block (zero change to runnable R)."""
    for container in list(step.find_all("div", class_="webr-container")):
        code_block = container.find("div", class_="webr-code-block")
        editor = container.find("div", class_="webr-editor")
        if not code_block or not editor:
            continue
        if code_block.find("div", class_="lrp-exp-wrap"):
            continue

        raw_code = editor.get_text()
        lines = raw_code.splitlines()

        # Extract trailing #> lines (or all #> lines at the tail of the block)
        split_idx = len(lines)
        while split_idx > 0 and (lines[split_idx - 1].lstrip().startswith("#>") or not lines[split_idx - 1].strip()):
            split_idx -= 1
        code_lines = lines[:split_idx]
        tail_lines = [ln for ln in lines[split_idx:] if ln.lstrip().startswith("#>")]

        if not tail_lines:
            continue

        # Strip leading "#> " or "#>" cleanly (preserving table alignment)
        exp_lines = []
        for ln in tail_lines:
            s = ln.lstrip()
            if s.startswith("#> "):
                exp_lines.append(s[3:])
            elif s.startswith("#>"):
                exp_lines.append(s[2:])
            else:
                exp_lines.append(s)

        clean_code = "\n".join(code_lines).rstrip()
        editor.clear()
        editor.append(NavigableString(clean_code))

        # Put a subtle Workbench body wrapper around editor + output pane so
        # desktop Wide Code mode can place them side-by-side without moving
        # .webr-editor or .webr-output outside .webr-code-block!
        exp_text = "\n".join(exp_lines)
        summary_lbl = _summarize_expected_output(exp_lines)

        exp_wrap = soup.new_tag("div", **{"class": "lrp-exp-wrap", "data-exp-raw": exp_text})
        toggle = soup.new_tag("button", **{"type": "button", "class": "lrp-exp-toggle", "aria-expanded": "false"})
        toggle.append(
            BeautifulSoup(
                f'<span class="lrp-exp-dot" aria-hidden="true"></span>'
                f'<span class="lrp-exp-lbl">{html_mod.escape(summary_lbl)}</span>'
                f'<span class="lrp-exp-cta">Preview</span>',
                "html.parser",
            )
        )
        body = soup.new_tag("div", **{"class": "lrp-exp-body", "hidden": ""})
        raw_pre = soup.new_tag("pre", **{"class": "lrp-exp-raw"})
        raw_pre.string = exp_text
        body.append(raw_pre)
        exp_wrap.append(toggle)
        exp_wrap.append(body)

        out_pre = code_block.find("pre", class_="webr-output")
        if out_pre:
            out_pre.insert_before(exp_wrap)
        else:
            code_block.append(exp_wrap)


# ---------------------------------------------------------------------------
# 8. Cover Slide Feature-Opener Decomposition
# ---------------------------------------------------------------------------
def transform_cover_step(soup, step):
    """Turn cover step into a unified editorial white sheet where prose wraps
    seamlessly around the floated spot illustration. Preserves exact DOM order
    on both v2 covers (prose + scene art) and older v1 covers that interleave
    lists or widgets between paragraphs."""
    h2 = step.find("h2", recursive=False)
    if not h2:
        return

    # Collect only contiguous opening prose (<p>) and scene artwork right after <h2>
    # before any non-prose child (<ul>, <ol>, .lesson-widget, .webr-container, etc.)
    scene_img = None
    leading_ps = []
    trailing_block = False
    sib = h2.find_next_sibling()
    while sib is not None:
        if isinstance(sib, Tag):
            if sib.name == "img" and "lesson-scene-img" in (sib.get("class") or []):
                scene_img = sib
            elif sib.name == "p" and not trailing_block:
                leading_ps.append(sib)
            else:
                trailing_block = True
                break
        sib = sib.find_next_sibling()

    if not leading_ps:
        return

    # Lift final question sentence only when the cover genuinely ends with '?'
    # AND no trailing list/widget follows the opening prose.
    # Supports both a standalone 1-sentence question paragraph AND a question
    # appended at the end of a multi-sentence final paragraph.
    driving_q_html = None
    if not trailing_block:
        last_p = leading_ps[-1]
        last_html = last_p.decode_contents().strip()
        last_sents = _split_p_html_into_sentences(last_html)
        if len(leading_ps) >= 2 and len(last_sents) == 1 and re.sub(r"<[^>]+>", "", last_sents[0]).strip().endswith("?"):
            driving_q_html = last_html
            leading_ps.pop().extract()
        elif len(last_sents) >= 2 and re.sub(r"<[^>]+>", "", last_sents[-1]).strip().endswith("?"):
            driving_q_html = last_sents.pop()
            rem_html = " ".join(last_sents).strip()
            last_p.clear()
            frag = BeautifulSoup(rem_html, "html.parser")
            for ch in list(frag.contents):
                last_p.append(ch)

    # Split dense cover paragraphs into compact 1-2 sentence beats
    all_ps = []
    for p in leading_ps:
        all_ps.extend(split_dense_paragraph(soup, p, max_words=46))
    if all_ps:
        all_ps[0]["class"] = list(all_ps[0].get("class") or []) + ["lrp-cover-lead"]
        # Deterministically anchor numeric figures in Slide 1 body paragraphs with
        # subtle tabular semibold ink (zero boxes/pills, MathJax-safe)
        num_re = re.compile(r"(?<![A-Za-z0-9_])([+-]?\d+(?:,\d{3})*(?:\.\d+)?%?)(?![A-Za-z0-9_])")
        for bp in all_ps[1:]:
            for node in list(bp.contents):
                if isinstance(node, NavigableString):
                    txt = str(node)
                    if "\\(" in txt or "\\[" in txt or "$$" in txt or not num_re.search(txt):
                        continue
                    parts = num_re.split(txt)
                    repl = []
                    for idx, part in enumerate(parts):
                        if not part:
                            continue
                        if idx % 2 == 1:
                            sp = soup.new_tag("span", **{"class": "lrp-cover-num"})
                            sp.string = part
                            repl.append(sp)
                        else:
                            repl.append(NavigableString(part))
                    if repl:
                        first = repl[0]
                        node.replace_with(first)
                        cur = first
                        for nxt in repl[1:]:
                            cur.insert_after(nxt)
                            cur = nxt

    # Unified white sheet with floated artwork so text wraps organically around & beneath it
    sheet = soup.new_tag("div", **{"class": "lrp-cover-sheet"})
    body = soup.new_tag("div", **{"class": "lrp-cover-body"})

    if scene_img:
        art = soup.new_tag("figure", **{"class": "lrp-cover-art"})
        art.append(scene_img.extract())
        body.append(art)

    for p in all_ps:
        body.append(p.extract())

    if driving_q_html:
        dq = soup.new_tag("p", **{"class": "lrp-drive-q"})
        frag = BeautifulSoup(driving_q_html, "html.parser")
        for ch in list(frag.contents):
            dq.append(ch)
        body.append(dq)

    sheet.append(body)
    step["class"] = list(step.get("class") or []) + ["lrp-step-cover"]
    h2.insert_after(sheet)


# ---------------------------------------------------------------------------
# 9. Role-Differentiated Paragraphs & Slide Archetype Tagging
# ---------------------------------------------------------------------------
_CUE_START_RE = re.compile(
    r"^(?:Run|Switch|Compare|Drag|Toggle|Inspect|Click|Press|Watch|Try|Explore|Look at|Now compute|Now test)\b",
    re.IGNORECASE,
)
_NOTE_START_RE = re.compile(
    r"^(?:Note:|Notice we keep|In larger analyses|For comparison,|With \d|Later you will|\()",
    re.IGNORECASE,
)
_VISUAL_CLASSES = {"webr-container", "lrp-table-wrap", "lrp-diagram-frame", "lesson-widget", "lrp-eq-plate"}


def _is_visual_el(el):
    if not isinstance(el, Tag):
        return False
    cls = set(el.get("class") or [])
    return bool(cls & _VISUAL_CLASSES)


def _is_paren_italics(p):
    children = [c for c in p.contents if not (isinstance(c, NavigableString) and not str(c).strip())]
    if len(children) == 1 and isinstance(children[0], Tag) and children[0].name == "em":
        t = children[0].get_text(strip=True)
        return t.startswith("(") and t.endswith(")")
    return False


def tag_paragraphs_and_archetype(soup, step, stype):
    """Apply deterministic paragraph roles (lead, cue, takeaway, note) and
    tag the step archetype for layout variety."""
    direct_els = [c for c in step.children if isinstance(c, Tag)]

    # Split dense paragraphs on concept & widget steps
    if stype in ("concept", "widget"):
        for el in list(direct_els):
            if el.name == "p":
                split_dense_paragraph(soup, el, max_words=38)

    direct_els = [c for c in step.children if isinstance(c, Tag)]

    # Tag lead paragraph right after h2
    for idx, el in enumerate(direct_els):
        if el.name == "h2" and idx + 1 < len(direct_els) and direct_els[idx + 1].name == "p":
            nxt = direct_els[idx + 1]
            nxt["class"] = list(nxt.get("class") or []) + ["lrp-lead"]
            break

    # Tag action cues right before a visual/interactive block
    for idx, el in enumerate(direct_els):
        if el.name == "p" and idx + 1 < len(direct_els) and _is_visual_el(direct_els[idx + 1]):
            txt = el.get_text(" ", strip=True)
            wc = _plain_word_count(txt)
            next_cls = set(direct_els[idx + 1].get("class") or [])
            if wc <= 34 and (
                _CUE_START_RE.match(txt)
                or (txt.endswith(":") and next_cls & {"webr-container", "lesson-widget", "lrp-diagram-frame"})
            ):
                el["class"] = [c for c in (el.get("class") or []) if c != "lrp-lead"] + ["lrp-cue"]

    # Tag quiet side-notes and post-visual takeaways on concept/widget steps
    if stype in ("concept", "widget"):
        last_vis_idx = -1
        for idx, el in enumerate(direct_els):
            if _is_visual_el(el):
                last_vis_idx = idx
        if last_vis_idx != -1 and last_vis_idx < len(direct_els) - 1:
            trailing_ps = [el for el in direct_els[last_vis_idx + 1 :] if el.name == "p"]
            if trailing_ps and len(trailing_ps) == len(direct_els[last_vis_idx + 1 :]):
                takeaway_ps = []
                note_ps = []
                for p in trailing_ps:
                    ptxt = p.get_text(" ", strip=True)
                    if _is_paren_italics(p) or _NOTE_START_RE.match(ptxt):
                        note_ps.append(p)
                    else:
                        takeaway_ps.append(p)
                if takeaway_ps:
                    band = soup.new_tag("div", **{"class": "lrp-takeaway"})
                    takeaway_ps[0].insert_before(band)
                    for tp in takeaway_ps:
                        band.append(tp.extract())
                for np in note_ps:
                    np["class"] = list(np.get("class") or []) + ["lrp-note"]

    # Short 4-option 2x2 grid on quiz / predict checks
    if stype == "quiz":
        for box in step.find_all("div", class_=["lesson-quiz", "lesson-predict"]):
            opts = box.find_all("button", class_="lesson-opt", recursive=False)
            if len(opts) == 4:
                txts = [
                    (o.find("span", class_="lesson-opt-tx").get_text(" ", strip=True) if o.find("span", class_="lesson-opt-tx") else "")
                    for o in opts
                ]
                if all(0 < len(t) <= 22 for t in txts):
                    grid = soup.new_tag("div", **{"class": "lrp-opt-grid2"})
                    opts[0].insert_before(grid)
                    for o in opts:
                        grid.append(o.extract())

    # Archetype classes on section.lesson-step
    scls = list(step.get("class") or [])
    if stype in ("quiz", "tryit"):
        scls.append("lrp-step-check")
    elif step.find("div", class_="webr-container"):
        scls.append("lrp-step-code")
    elif step.find("div", class_="lesson-widget"):
        scls.append("lrp-step-widget")
    elif step.find("figure", class_="lrp-diagram-frame"):
        scls.append("lrp-step-diagram")
    elif step.find("figure", class_="lrp-eq-plate"):
        scls.append("lrp-step-math")
    elif step.find("div", class_="lrp-table-wrap"):
        scls.append("lrp-step-data")
    step["class"] = list(dict.fromkeys(scls))


# ---------------------------------------------------------------------------
# 10. Scoped Editorial Stylesheet & Lightweight Runtime Enhancer
# ---------------------------------------------------------------------------
LRP_STYLE_CSS = r"""
<style data-lrp="1">
/* =========================================================================
   Lesson Reading Pass v1 (deterministic editorial typography & layout layer)
   No em-dashes, no eyebrows, no 999px pills, no thick AI left stripes.
   ========================================================================= */
:root {
  --lrp-ink: #0f172a;
  --lrp-body: #273244;
  --lrp-mut: #556377;
  --lrp-faint: #7b889c;
  --lrp-line: #dce4ee;
  --lrp-line-soft: #e8eef5;
  --lrp-surface: #ffffff;
  --lrp-tint: #f5f9f7;
  --lrp-tint-line: #d4e4dc;
  --lrp-accent: #166b48;
  --lrp-accent-soft: #e6f3ec;
  --lrp-bad: #b43c2f;
  --lrp-code-bg: #f1f5f9;
  --lrp-code-line: #d8e2ec;
  --lrp-prose-size: 16.5px;
  /* Mechanical keycap tokens (pressed-out vs pressed-in) */
  --lrp-key-top: #ffffff;
  --lrp-key-bot: #f3f6fa;
  --lrp-key-hover-bot: #eaeff5;
  --lrp-key-border: #c9d4e2;
  --lrp-key-lip: #b4c1d2;
  --lrp-key-bezel: #e6ecf3;
  --lrp-key-on-top: #deefe7;
  --lrp-key-on-bot: #eaf7f0;
  --lrp-key-on-border: #1b7350;
  --lrp-key-on-ink: #0d281f;
  --lrp-rail-bg: #f6f8fb;
}
html.dark {
  --lrp-ink: #f1f5f9;
  --lrp-body: #cfd8e3;
  --lrp-mut: #94a3b8;
  --lrp-faint: #74849a;
  --lrp-line: #283344;
  --lrp-line-soft: #1f2937;
  --lrp-surface: #141b26;
  --lrp-tint: #13221c;
  --lrp-tint-line: #214335;
  --lrp-accent: #4ade80;
  --lrp-accent-soft: rgba(52, 211, 153, .14);
  --lrp-bad: #f87171;
  --lrp-code-bg: #1c2635;
  --lrp-code-line: #2e3b4e;
  --lrp-key-top: #1d2636;
  --lrp-key-bot: #161e2b;
  --lrp-key-hover-bot: #1b2535;
  --lrp-key-border: #334155;
  --lrp-key-lip: #0b1018;
  --lrp-key-bezel: #0f1622;
  --lrp-key-on-top: #102a20;
  --lrp-key-on-bot: #153529;
  --lrp-key-on-border: #34d399;
  --lrp-key-on-ink: #bbf7d0;
  --lrp-rail-bg: #0f1520;
}

/* Text size scale driven by Comfort Bar */
.lm-app[data-lrp-size="sm"] { --lrp-prose-size: 15.5px; }
.lm-app[data-lrp-size="md"] { --lrp-prose-size: 16.5px; }
.lm-app[data-lrp-size="lg"] { --lrp-prose-size: 18px; }

/* ---- 0. Architectural Top Chrome (Deduplicated Breadcrumb + Unified Telemetry Rail + Mechanical Keys) ---- */
.lm-app .lm-top {
  height: 50px;
  padding: 0 20px;
  gap: 10px;
  background: var(--lrp-surface);
  border-bottom: 1px solid var(--lrp-line);
}
.lm-app .lm-popover { top: 48px; }

/* Back key: matte slate mechanical keycap so it anchors left edge cleanly */
.lm-app .lm-exit {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 29px;
  padding: 0 7px;
  border-radius: 6px;
  background: linear-gradient(180deg, #f4f7fa 0%, #e7edf4 100%);
  border: 1px solid #c5d1df;
  border-bottom-color: #aebcce;
  color: #334155;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 2px 0 #aebcce, 0 3px 5px -2px rgba(15, 23, 42, .12);
  transform: translateY(-1px);
  transition: transform 70ms cubic-bezier(.2, .8, .2, 1), box-shadow 70ms cubic-bezier(.2, .8, .2, 1), border-color .12s, color .12s;
}
html.dark .lm-app .lm-exit {
  background: linear-gradient(180deg, #1f2a3c 0%, #17202e 100%);
  border-color: #334155;
  border-bottom-color: #0b1018;
  color: #cbd5e1;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07), 0 2px 0 #0b1018;
}
.lm-app .lm-exit svg { width: 15px; height: 15px; flex: none; }
.lm-app .lm-exit:hover {
  color: #0d281f;
  border-color: #94a3b8;
  background: linear-gradient(180deg, #f8fafc 0%, #dfe7f0 100%);
}
html.dark .lm-app .lm-exit:hover { color: #f8fafc; }
.lm-app .lm-exit:active {
  transform: translateY(1px);
  box-shadow: inset 0 2px 3px rgba(15, 23, 42, .16), 0 0 0 #aebcce;
}

/* Breadcrumb: priority-truncating flex trail so current lesson title stays visible */
.lm-app .lm-title {
  flex: 1 1 180px;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 13px;
  font-weight: 500;
  color: var(--lrp-ink);
  overflow: hidden;
  white-space: nowrap;
}
.lm-app .lm-title.lm-crumbs a {
  flex: 0 2 auto;
  min-width: 0;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--lrp-mut);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: color .12s, border-color .12s;
}
.lm-app .lm-title.lm-crumbs a:hover,
.lm-app .lm-title.lm-crumbs a:focus {
  color: var(--lrp-ink);
  border-bottom-color: var(--lrp-mut);
}
.lm-app .lm-title.lm-crumbs a.lrp-crumb-root {
  flex: none;
  max-width: none;
}
.lm-app .lm-title.lm-crumbs a.lrp-crumb-track {
  max-width: 150px;
  flex: 0 3 auto;
}
.lm-app .lm-title .lm-sep {
  flex: none;
  color: #cbd5e1;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  font-weight: 400;
  user-select: none;
}
html.dark .lm-app .lm-title .lm-sep { color: #3d4d63; }
.lm-app .lm-title .lm-crumb-cur {
  flex: 0 1 auto;
  min-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--lrp-ink);
  font-weight: 650;
  letter-spacing: -.01em;
}
.lm-app .lm-title .lm-crumb-les.lrp-les-idx {
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid var(--lrp-line);
  background: var(--lrp-rail-bg);
  color: var(--lrp-mut);
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
  margin-left: 2px;
}

/* Right cluster: single unified Swiss-instrument telemetry bar + unboxed quiet utility icons */
.lm-app .lm-top-right {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.lm-app .lm-meta-bar {
  display: inline-flex;
  align-items: stretch;
  height: 32px;
  gap: 0;
  padding: 0;
  background: var(--lrp-surface);
  border: 1px solid #cdd7e3;
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, .04);
  overflow: hidden;
}
html.dark .lm-app .lm-meta-bar {
  border-color: #2f3d52;
  box-shadow: none;
}
.lm-app .lm-meta-bar > .lm-meta-sep { display: none; }

/* Order: Timer (single Deep Forest anchor) -> Progress -> XP -> Daily Goal (one uniform crisp white surface) */
.lm-app .lm-meta-bar > .lm-timer {
  order: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  background: #0d281f;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 13px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
  color: #ffffff;
  border-right: 1px solid #163d2f;
}
html.dark .lm-app .lm-meta-bar > .lm-timer {
  background: #0b231b;
  border-right-color: #1f4c3c;
}
.lm-app .lm-timer svg {
  width: 14.5px;
  height: 14.5px;
  color: #6ee7b7;
  stroke-width: 2.1;
  flex: none;
}

.lm-app .lm-meta-bar > .lm-stepn {
  order: 2;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0;
  padding: 0 11px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  background: transparent;
  color: var(--lrp-mut);
  border-right: 1px solid var(--lrp-line-soft);
}
.lm-app .lm-meta-bar > .lm-stepn::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2.5px;
  width: var(--lrp-comp-w, 0%);
  background: var(--lrp-accent);
  transition: width .28s cubic-bezier(.22, 1, .36, 1);
}
.lm-app .lm-stepn .lm-stepw { display: none; }
.lm-app .lm-stepn .lrp-comp-pct {
  color: var(--lrp-accent);
  font-weight: 700;
}
.lm-app .lm-stepn .lrp-comp-dot {
  color: #cbd5e1;
  font-weight: 400;
  margin: 0 5px;
}
html.dark .lm-app .lm-stepn .lrp-comp-dot { color: #475569; }
.lm-app .lm-stepn b.lm-cur { color: var(--lrp-ink); font-weight: 650; margin-right: 1px; }

/* Cell 3: Clean neutral XP readout (same surface, no pastel shading, no AI tell) */
.lm-app .lm-meta-bar > .lm-xp-cluster {
  order: 3;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 11px;
  background: transparent;
  border-right: 1px solid var(--lrp-line-soft);
}
.lm-app .lm-xp-chip {
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--lrp-mut);
}
.lm-app .lm-xp-chip b { color: var(--lrp-ink); font-weight: 650; }
.lm-app .lm-xp-chip .lm-xp-unit { font-size: 11px; font-weight: 500; color: var(--lrp-faint); letter-spacing: .02em; margin-left: 3px; }
.lm-app .lm-xp-chip.has-xp,
.lm-app .lm-xp-chip.has-xp b { color: var(--lrp-accent); }
.lm-app .lm-xp-chip.has-xp .lm-xp-unit { color: color-mix(in srgb, var(--lrp-accent) 76%, var(--lrp-mut)); }

/* Cell 4: Clean unified Daily XP goal ring */
.lm-app .lm-meta-bar > .lm-ring-btn {
  order: 4;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 11px 0 10px;
  border: 0;
  border-radius: 0 5px 5px 0;
  background: transparent;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  color: var(--lrp-mut);
  transition: background-color .12s, color .12s;
}
.lm-app .lm-meta-bar > .lm-ring-btn:hover,
.lm-app .lm-meta-bar > .lm-ring-btn.active {
  background: #f3f6fa;
  border-color: transparent;
  color: var(--lrp-ink);
}
html.dark .lm-app .lm-meta-bar > .lm-ring-btn:hover,
html.dark .lm-app .lm-meta-bar > .lm-ring-btn.active {
  background: rgba(255, 255, 255, .07);
  color: #f8fafc;
}
.lm-app .lm-ring-svg { width: 17px; height: 17px; }
.lm-app .lm-ring-svg circle:first-child { stroke: #d3dce6; }
html.dark .lm-app .lm-ring-svg circle:first-child { stroke: #334155; }
.lm-app .lm-ring-txt { display: inline-flex; align-items: baseline; gap: 4px; font-variant-numeric: tabular-nums; }
.lm-app .lrp-ring-lbl { font-size: 11.5px; color: var(--lrp-faint); font-weight: 500; }
.lm-app .lm-ring-txt b { font-family: "IBM Plex Sans", system-ui, sans-serif; font-size: 12.5px; font-weight: 650; color: var(--lrp-ink); }

/* Remove Today's 3 Mini-Quests button & popover (not needed in lesson top bar) */
.lm-app .lm-quest-btn,
.lm-app .lm-quest-pop { display: none !important; }

/* Unboxed quiet utility toggles (Sound + Fullscreen): zero white-box clutter at rest, Deep Forest press when active */
.lm-app .lrp-util-grp {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}
.lm-app .lrp-util-grp > .lm-sound,
.lm-app .lrp-util-grp > .lm-fs {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid transparent;
  color: #475569;
  box-shadow: none;
  transform: none;
  transition: background-color .12s, color .12s, border-color .12s, transform 70ms ease;
}
html.dark .lm-app .lrp-util-grp > .lm-sound,
html.dark .lm-app .lrp-util-grp > .lm-fs { color: #94a3b8; }
.lm-app .lrp-util-grp > .lm-sound:hover,
.lm-app .lrp-util-grp > .lm-fs:hover {
  background: #eef2f6;
  border-color: #d5dee8;
  color: #0d281f;
}
html.dark .lm-app .lrp-util-grp > .lm-sound:hover,
html.dark .lm-app .lrp-util-grp > .lm-fs:hover {
  background: #1d2738;
  border-color: #334155;
  color: #f8fafc;
}
.lm-app .lrp-util-grp > .lm-sound:active,
.lm-app .lrp-util-grp > .lm-fs:active,
.lm-app .lrp-util-grp > .lm-sound.is-muted,
.lm-app .lrp-util-grp > .lm-fs.is-fs {
  transform: translateY(1px);
  background: #0d281f;
  border-color: #0d281f;
  color: #ffffff;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, .28);
}
html.dark .lm-app .lrp-util-grp > .lm-sound.is-muted,
html.dark .lm-app .lrp-util-grp > .lm-fs.is-fs {
  background: #166b48;
  border-color: #34d399;
  color: #ffffff;
}
.lm-app .lrp-util-grp svg { width: 15px; height: 15px; }

/* Remove redundant Get certified CTA in lesson top bar (Upgrade lives directly above in site navbar & rail) */
.lm-app .lm-top .lm-cert { display: none !important; }

/* Left-rail Course Certificate framed diploma icon */
.lm-app .lm-rail-cert {
  gap: 11px;
  padding: 13px 2px 6px;
}
.lm-app .lm-rc-seal {
  width: 34px;
  height: 28px;
  flex: none;
}
.lm-app .lm-rc-seal svg {
  width: 34px;
  height: 28px;
  display: block;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, .32));
  transition: transform .16s ease, filter .16s ease;
}
.lm-app .lm-rail-cert:hover .lm-rc-seal svg {
  transform: translateY(-1px);
  filter: drop-shadow(0 3px 6px rgba(201, 168, 94, .28));
}
.lm-app .lm-rc-body b { font-size: 13px; letter-spacing: -.005em; }
.lm-app .lm-rc-body span { font-size: 11.5px; color: #9ec0b2; }

/* Responsive top-chrome shedding (never clips telemetry or overflows right edge) */
@media (max-width: 1260px) {
  .lm-app .lrp-ring-lbl { display: none; }
  .lm-app .lm-title.lm-crumbs a.lrp-crumb-root,
  .lm-app .lm-title.lm-crumbs a.lrp-crumb-root + .lm-sep { display: none; }
}
@media (max-width: 1080px) {
  .lm-app .lm-title.lm-crumbs a.lrp-crumb-track,
  .lm-app .lm-title.lm-crumbs a.lrp-crumb-track + .lm-sep { display: none; }
}
@media (max-width: 940px) {
  .lm-app .lm-top { padding: 0 14px; gap: 8px; }
  .lm-app .lm-ring-txt { display: none; }
}
@media (max-width: 860px) {
  .lm-app .lm-title.lm-crumbs a,
  .lm-app .lm-title.lm-crumbs .lm-sep { display: none; }
}
@media (max-width: 680px) {
  .lm-app .lm-meta-bar > .lm-timer { display: none; }
  .lm-app .lm-meta-bar > .lm-stepn,
  .lm-app .lm-meta-bar > .lm-xp-cluster { padding: 0 8px; }
  .lm-app .lm-quest-btn .lm-q-count { display: none; }
  .lm-app .lm-fs { display: none; }
}
@media (max-width: 480px) {
  .lm-app .lm-top { padding: 0 10px; gap: 6px; }
  .lm-app .lm-title { display: none; }
  .lm-app .lm-meta-bar > .lm-ring-btn { padding: 0 6px; }
}

/* ---- 1. Unified Reading Column: prose, code, tables, and cards share one crisp 780px rail ---- */
.lm-stage .lesson-step {
  max-width: 780px;
  padding: 16px 32px 72px;
}
.lm-stage .lesson-step > h2 {
  max-width: none;
  font-size: clamp(24px, 3vw, 31px);
  line-height: 1.18;
  letter-spacing: -.018em;
  margin: 0 0 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--lrp-line);
}
.lm-stage .lesson-step[data-step-type="complete"] > h2 {
  max-width: none;
  border-bottom: 0;
  padding-bottom: 0;
}
.lm-stage .lesson-step > p,
.lm-stage .lesson-step > ul.lrp-list,
.lm-stage .lesson-step > ol.lrp-ol {
  max-width: none;
  font-size: var(--lrp-prose-size);
  line-height: 1.68;
  color: var(--lrp-body);
}
.lm-stage .lesson-step > p { margin: 13px 0 0; }
.lm-stage .lesson-step > p.lrp-lead {
  font-size: calc(var(--lrp-prose-size) + 0.6px);
  color: var(--lrp-ink);
  margin-top: 2px;
}

/* Action cue paired directly above code/widget/diagram (block flow so inline <code> never splits into flex columns) */
.lm-stage .lesson-step > p.lrp-cue {
  position: relative;
  max-width: none;
  margin: 18px 0 -8px;
  padding: 6px 0 6px 20px;
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--lrp-mut);
}
.lm-stage .lesson-step > p.lrp-cue::before {
  content: "\2192";
  position: absolute;
  left: 0;
  top: 6px;
  color: var(--lrp-accent);
  font-weight: 700;
}

/* Editorial takeaway band right after visual/code/table (aligned to exact same full column width) */
.lrp-takeaway {
  max-width: none;
  margin: 20px 0 0;
  padding: 15px 18px;
  background: var(--lrp-tint);
  border-top: 1px solid var(--lrp-tint-line);
  border-bottom: 1px solid var(--lrp-tint-line);
  border-radius: 4px;
}
.lrp-takeaway p {
  margin: 0;
  font-size: calc(var(--lrp-prose-size) - 0.5px);
  line-height: 1.62;
  color: var(--lrp-ink);
}
.lrp-takeaway p + p { margin-top: 10px; }
.lrp-takeaway strong { color: var(--lrp-accent); font-weight: 650; }

/* Quiet editorial footnote / side-note */
.lm-stage .lesson-step > p.lrp-note {
  max-width: none;
  margin: 14px 0 0;
  padding-top: 10px;
  border-top: 1px dashed var(--lrp-line);
  font-size: 13.8px;
  line-height: 1.58;
  color: var(--lrp-mut);
}

/* ---- 2. Grouped Chapter + Check Milestone Progress Bar (replaces 27-40 dash clutter) ---- */
.lm-main.lrp-has-journey > .lm-segs { display: none !important; }
.lrp-journey {
  flex: none;
  background: var(--lrp-surface);
  border-bottom: 1px solid var(--lrp-line);
}
.lrp-journey.lm-gated { visibility: hidden; }
.lrp-journey-inner {
  max-width: 780px;
  margin: 0 auto;
  padding: 11px 32px;
  display: flex;
  align-items: center;
  gap: 7px;
}
.lrp-j-track {
  position: relative;
  display: flex;
  align-items: stretch;
  height: 6px;
  border-radius: 3px;
  background: #e2e8f0;
  overflow: hidden;
  min-width: 24px;
}
html.dark .lrp-j-track { background: #263244; }
.lrp-j-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0;
  background: var(--lrp-accent);
  border-radius: 3px;
  transition: width .28s cubic-bezier(.22, 1, .36, 1);
  pointer-events: none;
}
.lrp-j-seg {
  position: relative;
  z-index: 1;
  flex: 1;
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: default;
}
.lrp-j-seg + .lrp-j-seg::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, .55);
  pointer-events: none;
}
html.dark .lrp-j-seg + .lrp-j-seg::before { background: rgba(15, 23, 42, .5); }
.lrp-j-seg.is-jumpable { cursor: pointer; }
.lrp-j-seg.is-jumpable:hover { background: rgba(15, 23, 42, .08); }
.lrp-j-track.is-active {
  box-shadow: 0 0 0 2px var(--lrp-accent-soft);
}

.lrp-j-check {
  flex: none;
  width: 15px;
  height: 15px;
  border-radius: 4px;
  border: 1.5px solid #cbd5e1;
  background: var(--lrp-surface);
  color: transparent;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: default;
  transition: border-color .16s, background-color .16s, box-shadow .16s, color .16s;
}
html.dark .lrp-j-check { border-color: #3b4b63; }
.lrp-j-check svg { width: 10px; height: 10px; display: block; }
.lrp-j-check.is-jumpable { cursor: pointer; }
.lrp-j-check.is-cur {
  border-color: var(--lrp-accent);
  background: var(--lrp-accent-soft);
  box-shadow: 0 0 0 3px var(--lrp-accent-soft);
}
.lrp-j-check.is-solved,
.lrp-j-check.is-done {
  border-color: var(--lrp-accent);
  background: var(--lrp-accent);
  color: #ffffff;
}
.lrp-j-check.is-cur.is-solved {
  box-shadow: 0 0 0 3px var(--lrp-accent-soft);
}
.lrp-j-tip {
  position: fixed;
  z-index: 120;
  display: none;
  pointer-events: none;
  padding: 5px 10px;
  border-radius: 5px;
  background: #0f172a;
  color: #f8fafc;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  box-shadow: 0 8px 20px -8px rgba(15, 23, 42, .45);
}

/* Hide legacy v1 eyebrows (replaced by clean grouped progress indicator) */
.lm-stage .lesson-step > .lesson-step-eyebrow { display: none; }

/* Hide Comfort Bar on paywall/account gates and completion celebration screen */
.lm-stage.lm-gatelock > .lrp-comfort-bar,
.lm-stage.lm-gate-checking > .lrp-comfort-bar,
.lrp-comfort-bar[hidden] { display: none !important; }

/* ---- 2b. Fixed-Position Reading Comfort Bar (3D Mechanical Keycap Controls, exact 780px alignment) ---- */
.lrp-comfort-bar {
  max-width: 780px;
  margin: 14px auto 0;
  padding: 0 32px 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  overflow: visible;
}
.lrp-cb-left {
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--lrp-faint);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.lrp-cb-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* Recessed matte switch tray housing Focus pace & Split code (matches A-/A/A+ & utility bezel) */
.lrp-cb-tray {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  border: 1px solid var(--lrp-key-border);
  border-radius: 7px;
  background: var(--lrp-key-bezel);
  box-shadow: inset 0 1.5px 3px rgba(15, 23, 42, .11);
}
html.dark .lrp-cb-tray { box-shadow: inset 0 1.5px 3px rgba(0, 0, 0, .45); }

/* Tactile mechanical keycap: proud & raised when off, sunk flush into the bezel when latched on */
.lrp-cb-btn {
  position: relative;
  appearance: none;
  background: linear-gradient(180deg, var(--lrp-key-top) 0%, var(--lrp-key-bot) 100%);
  color: #334155;
  border: 1px solid var(--lrp-key-border);
  border-bottom-color: var(--lrp-key-lip);
  border-radius: 5px;
  padding: 4px 10px 4px 8px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .95),
    0 2px 0 var(--lrp-key-lip),
    0 3px 5px -2px rgba(15, 23, 42, .14);
  transform: translateY(-0.5px);
  transition:
    transform 70ms cubic-bezier(.2, .8, .2, 1),
    box-shadow 70ms cubic-bezier(.2, .8, .2, 1),
    background-color 110ms ease,
    border-color 110ms ease,
    color 110ms ease;
}
html.dark .lrp-cb-btn {
  color: var(--lrp-body);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .07),
    0 2px 0 var(--lrp-key-lip),
    0 3px 6px -2px rgba(0, 0, 0, .45);
}
.lrp-cb-btn svg {
  width: 13px;
  height: 13px;
  flex: none;
  color: #64748b;
  transition: color 110ms ease;
}
html.dark .lrp-cb-btn svg { color: var(--lrp-faint); }

.lrp-cb-btn:hover {
  border-color: #94a3b8;
  border-bottom-color: #7c8b9e;
  color: var(--lrp-ink);
  background: linear-gradient(180deg, var(--lrp-key-top) 0%, var(--lrp-key-hover-bot) 100%);
}
.lrp-cb-btn:hover svg { color: var(--lrp-ink); }
.lrp-cb-btn:active {
  transform: translateY(1px);
  box-shadow:
    inset 0 2px 4px rgba(15, 23, 42, .18),
    0 0 0 var(--lrp-key-lip);
}
.lrp-cb-btn:focus:not(:focus-visible),
.lrp-cb-grp button:focus:not(:focus-visible) { outline: none; }

/* Latched pressed-in mechanical state: deep physical recess, zero colored LED dots */
.lrp-cb-btn.is-on {
  background: linear-gradient(180deg, var(--lrp-key-on-top) 0%, var(--lrp-key-on-bot) 100%);
  border-color: var(--lrp-key-on-border);
  border-top-color: color-mix(in srgb, var(--lrp-key-on-border) 82%, #000);
  color: var(--lrp-key-on-ink);
  transform: translateY(1px);
  box-shadow:
    inset 0 2px 4px rgba(13, 40, 31, .24),
    inset 0 1px 1.5px rgba(13, 40, 31, .16),
    0 0 0 var(--lrp-key-lip);
}
html.dark .lrp-cb-btn.is-on {
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, .58),
    0 0 0 var(--lrp-key-lip);
}
.lrp-cb-btn.is-on svg { color: var(--lrp-key-on-border); }

/* Segmented 3-key tactile rocker inside recessed aluminum bezel (A- | A | A+) */
.lrp-cb-grp {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--lrp-key-border);
  border-radius: 7px;
  background: var(--lrp-key-bezel);
  box-shadow: inset 0 1.5px 3px rgba(15, 23, 42, .11);
}
html.dark .lrp-cb-grp { box-shadow: inset 0 1.5px 3px rgba(0, 0, 0, .45); }
.lrp-cb-grp button {
  appearance: none;
  background: linear-gradient(180deg, var(--lrp-key-top) 0%, var(--lrp-key-bot) 100%);
  border: 1px solid var(--lrp-key-border);
  border-bottom-color: var(--lrp-key-lip);
  border-radius: 5px;
  color: var(--lrp-mut);
  padding: 3.5px 8px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
  min-width: 29px;
  text-align: center;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .9),
    0 1.5px 0 var(--lrp-key-lip),
    0 2px 3px rgba(15, 23, 42, .09);
  transform: translateY(-0.5px);
  transition:
    transform 70ms cubic-bezier(.2, .8, .2, 1),
    box-shadow 70ms cubic-bezier(.2, .8, .2, 1),
    color 100ms ease,
    border-color 100ms ease;
}
html.dark .lrp-cb-grp button {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06), 0 1.5px 0 var(--lrp-key-lip);
}
.lrp-cb-grp button:hover {
  color: var(--lrp-ink);
  border-color: #94a3b8;
  background: linear-gradient(180deg, var(--lrp-key-top) 0%, var(--lrp-key-hover-bot) 100%);
}
.lrp-cb-grp button:active,
.lrp-cb-grp button.is-on {
  transform: translateY(1px);
  background: linear-gradient(180deg, var(--lrp-key-on-top) 0%, var(--lrp-key-on-bot) 100%);
  border-color: var(--lrp-key-on-border);
  color: var(--lrp-key-on-ink);
  box-shadow:
    inset 0 2px 4px rgba(13, 40, 31, .22),
    inset 0 1px 1px rgba(13, 40, 31, .14),
    0 0 0 var(--lrp-key-lip);
}
html.dark .lrp-cb-grp button.is-on {
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, .55);
}
.lrp-cb-wide { display: none; }
@media (min-width: 1180px) { .lrp-cb-wide { display: inline-flex; } }
@media (max-width: 680px) {
  .lrp-journey-inner { padding: 9px 18px; gap: 4px; }
  .lrp-j-track { min-width: 10px; height: 5px; }
  .lrp-j-check { width: 11px; height: 11px; border-radius: 3px; border-width: 1.3px; }
  .lrp-j-check svg { width: 7px; height: 7px; }
  .lrp-comfort-bar { padding: 0 18px 4px; justify-content: flex-end; }
  .lrp-cb-left { display: none; }
}

/* ---- 3. Smart 3-Way Inline Code Tokens (zero grey ransom note) ---- */
.lm-stage .lesson-step code.lrp-num {
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: .96em;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: transparent !important;
  border: 0 !important;
  color: var(--lrp-ink);
  padding: 0 1px !important;
  border-radius: 0;
}
.lm-stage .lesson-step code.lrp-sym {
  font-family: "IBM Plex Serif", Georgia, serif;
  font-style: italic;
  font-size: 1.03em;
  font-weight: 600;
  background: transparent !important;
  border: 0 !important;
  color: var(--lrp-ink);
  padding: 0 2px !important;
  border-radius: 0;
}
.lm-stage .lesson-step code.lrp-math {
  font-family: "IBM Plex Serif", Georgia, serif;
  font-size: .98em;
  font-variant-numeric: tabular-nums;
  background: transparent !important;
  color: var(--lrp-ink);
  border: 0 !important;
  padding: 0 2px !important;
  border-radius: 0;
}
.lm-stage .lesson-step code.lrp-math sup { font-size: .72em; line-height: 0; vertical-align: super; }
.lm-stage .lesson-step code.lrp-r {
  font-family: "IBM Plex Mono", monospace;
  font-size: .83em;
  background: var(--lrp-code-bg) !important;
  color: var(--lrp-ink);
  border: 1px solid var(--lrp-code-line);
  padding: 1px 5px !important;
  border-radius: 4px;
}

/* ---- 4. Cover Slide Unified Editorial Sheet (seamless text wrap around illustration) ---- */
.lm-stage .lesson-step.lrp-step-cover > h2 {
  max-width: 24ch;
  font-size: clamp(28px, 3.6vw, 37px);
  border-bottom: 0;
  padding-bottom: 0;
  margin-bottom: 18px;
}
.lrp-cover-sheet {
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 10px;
  padding: 26px 30px 28px;
  box-shadow: 0 8px 24px -20px rgba(15, 23, 42, .18);
}
.lrp-cover-body {
  display: flow-root;
}
.lrp-cover-art {
  float: right;
  width: 224px;
  margin: 0 0 14px 28px;
  padding: 0;
  background: transparent;
  border: 0;
}
.lrp-cover-art img.lesson-scene-img {
  float: none !important;
  margin: 0 !important;
  width: 224px !important;
  max-width: 100% !important;
  height: auto !important;
  display: block;
}
.lrp-cover-body p {
  margin: 12px 0 0;
  font-size: var(--lrp-prose-size);
  line-height: 1.66;
  color: var(--lrp-body);
}
.lrp-cover-body p.lrp-cover-lead {
  margin-top: 0;
  margin-bottom: 16px;
  font-size: calc(var(--lrp-prose-size) + 2px);
  line-height: 1.56;
  color: var(--lrp-ink);
  font-weight: 500;
}
.lrp-cover-body .lrp-cover-num {
  font-weight: 600;
  color: var(--lrp-ink);
  font-variant-numeric: tabular-nums;
}
/* Quiet inline typographic closing question directly on the white sheet (zero colored box) */
.lrp-cover-body p.lrp-drive-q {
  clear: both;
  position: relative;
  margin: 22px 0 0;
  padding-top: 18px;
  font-family: "IBM Plex Serif", Georgia, serif;
  font-size: 18.5px;
  line-height: 1.48;
  font-weight: 600;
  color: var(--lrp-ink);
  max-width: 58ch;
}
.lrp-cover-body p.lrp-drive-q::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  width: 44px;
  height: 1.5px;
  background: var(--lrp-accent);
  opacity: .55;
}
@media (max-width: 640px) {
  .lrp-cover-sheet { padding: 20px 20px 22px; }
  .lrp-cover-art {
    float: none;
    width: 156px;
    margin: 0 auto 16px;
  }
  .lrp-cover-body p.lrp-drive-q { font-size: 16.5px; margin-top: 18px; padding-top: 14px; }
}

/* ---- 5. Mathematical Equation & Derivation Plates ---- */
.lrp-eq-plate {
  margin: 18px 0;
  padding: 20px 24px;
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 8px;
  overflow-x: auto;
}
.lrp-eq-center {
  display: flex;
  justify-content: center;
  align-items: center;
  font-family: "IBM Plex Serif", Georgia, serif;
  font-size: 18px;
  color: var(--lrp-ink);
  font-variant-numeric: tabular-nums;
}
.lrp-eq-line { display: inline; white-space: nowrap; }
.lrp-eq-fracline { display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; }
.lrp-eq-lhs { font-style: italic; font-weight: 600; }
.lrp-eq-op, .lrp-eq-cont-op { color: var(--lrp-mut); font-style: normal; padding: 0 2px; }
.lrp-frac {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  vertical-align: middle;
  line-height: 1.3;
}
.lrp-frac-num {
  padding: 0 8px 4px;
  border-bottom: 1.5px solid var(--lrp-ink);
}
.lrp-frac-den { padding: 4px 8px 0; }
.lrp-eq-plate sup { font-size: .72em; line-height: 0; vertical-align: super; }

.lrp-eq-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-family: "IBM Plex Serif", Georgia, serif;
  font-size: 16.5px;
  color: var(--lrp-ink);
  font-variant-numeric: tabular-nums;
}
.lrp-eq-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 4px 8px;
  border-radius: 5px;
}
.lrp-eq-idx {
  flex: none;
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
  font-weight: 600;
  color: var(--lrp-faint);
  width: 20px;
}
.lrp-eq-expr { display: inline-flex; align-items: center; gap: 6px; }
.lrp-eq-row.lrp-eq-result {
  background: var(--lrp-tint);
  border: 1px solid var(--lrp-tint-line);
  padding: 8px 12px;
  margin-top: 2px;
  font-weight: 600;
}
.lrp-eq-row.lrp-eq-result .lrp-eq-idx { color: var(--lrp-accent); }
.lrp-eq-gap { height: 1px; background: var(--lrp-line-soft); margin: 4px 0; }
.lrp-eq-note {
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 13px;
  font-style: italic;
  color: var(--lrp-mut);
  padding: 2px 8px;
}
.lrp-eq-arrow-row {
  display: grid;
  grid-template-columns: 78px 20px 1fr;
  align-items: baseline;
  gap: 8px;
  padding: 2px 8px 2px 24px;
  font-size: 15px;
}
.lrp-eq-ar-l { font-family: "IBM Plex Sans", sans-serif; font-size: 13px; font-weight: 600; color: var(--lrp-mut); text-align: right; }
.lrp-eq-ar-sym { color: var(--lrp-accent); text-align: center; }

/* ---- 6. Editorial Data Tables + Spark-Bars ---- */
.lrp-table-wrap {
  margin: 18px 0;
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 8px;
  overflow-x: auto;
}
.lrp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14.5px;
  line-height: 1.48;
  color: var(--lrp-body);
}
.lrp-table thead th {
  text-align: left;
  padding: 11px 14px;
  font-size: 12px;
  font-weight: 650;
  color: var(--lrp-mut);
  border-bottom: 1.5px solid var(--lrp-line);
  background: #f8fafc;
  white-space: nowrap;
}
html.dark .lrp-table thead th { background: #101722; }
.lrp-table tbody td {
  padding: 11px 14px;
  border-top: 1px solid var(--lrp-line-soft);
  vertical-align: top;
}
.lrp-table tbody tr:first-child td { border-top: 0; }
.lrp-table tbody tr:hover td { background: rgba(22, 107, 72, .03); }
.lrp-table .lrp-num-col {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.lrp-table .lrp-key-col { font-weight: 600; color: var(--lrp-ink); white-space: nowrap; }
.lrp-table .lrp-stage-col {
  font-family: "IBM Plex Mono", monospace;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--lrp-accent);
  width: 44px;
}
.lrp-table tr.lrp-row-summary td {
  border-top: 1.5px solid var(--lrp-tint-line);
  background: var(--lrp-tint);
  font-weight: 600;
  color: var(--lrp-ink);
}
.lrp-table .lrp-status-ok { color: var(--lrp-accent); font-weight: 600; }
.lrp-table .lrp-status-bad { color: var(--lrp-bad); font-weight: 600; }

.lrp-bar-cell { min-width: 118px; }
.lrp-cell-bar {
  margin-top: 5px;
  height: 4px;
  width: 100%;
  background: var(--lrp-line-soft);
  border-radius: 2px;
  overflow: hidden;
}
.lrp-num-col .lrp-cell-bar {
  max-width: 132px;
  margin-left: auto;
}
.lrp-cell-bar-fill {
  display: block;
  height: 100%;
  background: var(--lrp-accent);
  border-radius: 2px;
}
.lrp-cell-bar-fill.is-before { background: #94a3b8; }
.lrp-cell-bar-fill.is-after { background: var(--lrp-accent); }

/* ---- 7. Structured Lists -> Comparison Cards / Spec Strip / Refs ---- */
.lrp-compare-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin: 18px 0;
}
.lrp-spec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 18px 0;
}
@media (max-width: 680px) {
  .lrp-compare-grid, .lrp-spec-grid { grid-template-columns: 1fr; }
}
.lrp-card {
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 8px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.lrp-card-head {
  display: flex;
  align-items: baseline;
  gap: 9px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--lrp-line-soft);
}
.lrp-card-num {
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--lrp-accent);
}
.lrp-card-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--lrp-ink);
  letter-spacing: -.01em;
}
.lrp-card-body {
  font-size: 14.8px;
  line-height: 1.58;
  color: var(--lrp-body);
}
.lrp-card-body::first-letter { text-transform: uppercase; }

/* Numbered editorial rail (plain 1. 2. 3., zero 01/02 AI tells) */
.lesson-step ol.lrp-ol {
  list-style: none;
  padding-left: 0;
  counter-reset: lrp-ol-c;
  margin: 16px 0;
}
.lesson-step ol.lrp-ol > li {
  counter-increment: lrp-ol-c;
  position: relative;
  padding: 10px 0 10px 28px;
  border-top: 1px solid var(--lrp-line-soft);
  margin: 0;
}
.lesson-step ol.lrp-ol > li:first-child { border-top: 0; }
.lesson-step ol.lrp-ol > li::before {
  content: counter(lrp-ol-c) ".";
  position: absolute;
  left: 0;
  top: 10px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--lrp-accent);
}

/* Bibliography references */
.lesson-step ul.lrp-refs {
  list-style: none;
  padding-left: 0;
  margin: 18px 0 0;
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 8px;
  overflow: hidden;
  max-width: 78ch;
}
.lesson-step ul.lrp-refs > li {
  margin: 0;
  padding: 13px 18px;
  border-top: 1px solid var(--lrp-line-soft);
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--lrp-body);
}
.lesson-step ul.lrp-refs > li:first-child { border-top: 0; }
.lesson-step ul.lrp-refs a {
  color: var(--lrp-accent);
  font-weight: 600;
  text-decoration: none;
}
.lesson-step ul.lrp-refs a:hover { text-decoration: underline; }

/* ---- 8. Framed Diagram Gallery + Lightbox ---- */
.lrp-diagram-frame {
  position: relative;
  margin: 20px 0;
  padding: 10px 18px 18px;
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 10px;
  box-shadow: 0 8px 24px -20px rgba(15, 23, 42, .22);
}
.lrp-diagram-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 6px;
}
.lrp-diagram-frame img.lesson-diagram {
  display: block;
  width: 100%;
  height: auto;
  margin: 0 auto !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  cursor: zoom-in;
}
.lrp-zoom-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  background: var(--lrp-surface);
  color: var(--lrp-mut);
  border: 1px solid var(--lrp-line);
  border-radius: 5px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color .13s, color .13s, background-color .13s;
}
.lrp-zoom-btn svg { width: 13px; height: 13px; display: block; }
.lrp-zoom-btn:hover { border-color: var(--lrp-accent); color: var(--lrp-ink); }

.lrp-lightbox {
  position: fixed;
  inset: 0;
  z-index: 10050;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(15, 23, 42, .78);
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  cursor: zoom-out;
}
.lrp-lightbox.open { display: flex; }
.lrp-lightbox-inner {
  max-width: 94vw;
  max-height: 90vh;
  background: #ffffff;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, .42);
  overflow: auto;
  cursor: default;
}
.lrp-lightbox-inner img { display: block; max-width: 100%; max-height: 82vh; width: auto; height: auto; }

/* ---- 9. Deep Forest Code Boxes (harmonized with #0d281f rail, zero AI tells) ---- */
.lm-stage .lesson-step .webr-container {
  margin: 18px 0;
  border-radius: 9px;
  border: 1px solid #17382d;
  background: #0a1d17;
  box-shadow: 0 10px 26px -22px rgba(7, 25, 19, .55);
  animation: none !important;
}
.lm-stage .lesson-step .webr-container:hover,
.lm-stage .lesson-step .webr-container:focus-within {
  border-color: #214e3f;
  box-shadow: 0 12px 28px -20px rgba(7, 25, 19, .62);
}
.lm-stage .lesson-step .webr-header,
.lrp-tryit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 12px;
  min-height: 38px;
  background: #0f2820;
  border-bottom: 1px solid rgba(167, 243, 208, .12);
  font-family: "IBM Plex Sans", system-ui, sans-serif;
}
.lm-stage .lesson-step .webr-header-badge,
.lrp-r-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 4px;
  background: rgba(52, 211, 153, .12);
  border: 1px solid rgba(110, 231, 183, .28);
  color: #6ee7b7;
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .02em;
  line-height: 1;
}
.lm-stage .lesson-step .webr-header-label,
.lrp-tryit-lbl {
  font-size: 12px;
  font-weight: 500;
  color: #cce3d8;
  letter-spacing: .01em;
}
.lm-stage .lesson-step .webr-copy-btn {
  color: #8ab0a0;
  border-radius: 5px;
}
.lm-stage .lesson-step .webr-copy-btn:hover {
  background: rgba(167, 243, 208, .10);
  color: #ffffff;
}
.lm-stage .lesson-step .webr-copy-btn.copied { color: #6ee7b7; }
.lm-stage .lesson-step .webr-run-btn {
  background: #166b48 !important;
  border-color: #1c7c54 !important;
  color: #ffffff !important;
  font-weight: 600;
  border-radius: 6px;
  padding: 4px 11px;
  transition: background-color .13s, border-color .13s;
}
.lm-stage .lesson-step .webr-run-btn:hover:not(:disabled) {
  background: #1d8057 !important;
  border-color: #259668 !important;
}
.lm-stage .lesson-step .webr-run-shortcut {
  color: #b7ebd3;
  opacity: .78;
}

/* Deep Forest Obsidian code surface & line-number gutter (pre-click AND live edit) */
.lm-stage .lesson-step .webr-editor,
.lm-stage .lesson-step .webr-editor-input,
.lrp-tryit-code,
.lm-stage .lesson-step .lesson-predict-code,
.lm-stage .lesson-step .lesson-tryit-sol pre {
  background: #0a1d17 !important;
  color: #d7e7e0 !important;
  font-family: "IBM Plex Mono", "Fira Code", Consolas, ui-monospace, monospace;
  font-size: 13.5px;
  line-height: 1.52;
  caret-color: #6ee7b7;
}
.lm-stage .lesson-step .webr-editor { padding: 11px 14px; }
.lm-stage .lesson-step .webr-editor.webr-editor-hydrated { padding: 0; }
.lm-stage .lesson-step .webr-editor-input { padding: 11px 14px; }
.lm-stage .lesson-step .webr-editor::after {
  background: linear-gradient(to right, rgba(10, 29, 23, 0), rgba(10, 29, 23, 1));
}
.lm-stage .lesson-step .webr-editor-input::selection,
.lrp-tryit-code::selection { background: rgba(52, 211, 153, .24); }

/* Line numbers with subtle vertical gutter hairline across ALL R code blocks */
.lm-stage .lesson-step .webr-editor .cl::before,
.lrp-code-ln .cl::before {
  content: counter(ln);
  display: inline-block;
  box-sizing: content-box;
  width: 2.2ch;
  padding-right: 10px;
  margin-right: 12px;
  text-align: right;
  white-space: nowrap;
  color: #55786a;
  border-right: 1px solid rgba(167, 243, 208, .09);
  user-select: none;
  -webkit-user-select: none;
}
.lrp-code-ln { counter-reset: ln; }
.lrp-code-ln .cl { counter-increment: ln; display: inline; }

/* Forest-calibrated R syntax palette (Pygments AND Prism identical, warm amber strings) */
.lm-stage .lesson-step .webr-editor .c,
.lm-stage .lesson-step .webr-editor .c1,
.lm-stage .lesson-step .webr-editor .cm,
.lm-stage .lesson-step .webr-editor .cp,
.lm-stage .lesson-step .webr-editor .cs,
.lm-stage .lesson-step .webr-editor .token.comment,
.lrp-code-ln .token.comment { color: #729888; font-style: italic; }

.lm-stage .lesson-step .webr-editor .s,
.lm-stage .lesson-step .webr-editor .s1,
.lm-stage .lesson-step .webr-editor .s2,
.lm-stage .lesson-step .webr-editor .sa,
.lm-stage .lesson-step .webr-editor .sb,
.lm-stage .lesson-step .webr-editor .sc,
.lm-stage .lesson-step .webr-editor .sd,
.lm-stage .lesson-step .webr-editor .token.string,
.lm-stage .lesson-step .webr-editor .token.regex,
.lm-stage .lesson-step .webr-editor .token.char,
.lrp-code-ln .token.string,
.lrp-code-ln .token.regex { color: #f5cf86; }

.lm-stage .lesson-step .webr-editor .m,
.lm-stage .lesson-step .webr-editor .mf,
.lm-stage .lesson-step .webr-editor .mh,
.lm-stage .lesson-step .webr-editor .mi,
.lm-stage .lesson-step .webr-editor .mo,
.lm-stage .lesson-step .webr-editor .il,
.lm-stage .lesson-step .webr-editor .token.number,
.lrp-code-ln .token.number { color: #7dd3fc; }

.lm-stage .lesson-step .webr-editor .k,
.lm-stage .lesson-step .webr-editor .kc,
.lm-stage .lesson-step .webr-editor .kd,
.lm-stage .lesson-step .webr-editor .kn,
.lm-stage .lesson-step .webr-editor .kp,
.lm-stage .lesson-step .webr-editor .kr,
.lm-stage .lesson-step .webr-editor .o,
.lm-stage .lesson-step .webr-editor .ow,
.lm-stage .lesson-step .webr-editor .token.keyword,
.lm-stage .lesson-step .webr-editor .token.operator,
.lm-stage .lesson-step .webr-editor .token.percent-operator,
.lrp-code-ln .token.keyword,
.lrp-code-ln .token.operator,
.lrp-code-ln .token.percent-operator { color: #fca5a5; font-weight: 500; }

.lm-stage .lesson-step .webr-editor .kt,
.lm-stage .lesson-step .webr-editor .nb,
.lm-stage .lesson-step .webr-editor .bp,
.lm-stage .lesson-step .webr-editor .token.boolean,
.lm-stage .lesson-step .webr-editor .token.constant,
.lm-stage .lesson-step .webr-editor .token.null,
.lrp-code-ln .token.boolean,
.lrp-code-ln .token.constant { color: #c4b5fd; font-weight: 500; }

.lm-stage .lesson-step .webr-editor .nf,
.lm-stage .lesson-step .webr-editor .fm,
.lm-stage .lesson-step .webr-editor .token.function,
.lrp-code-ln .token.function { color: #f3f7f5; font-weight: 500; }

.lm-stage .lesson-step .webr-editor .token.punctuation,
.lrp-code-ln .token.punctuation { color: #9db7ac; }

/* Highlight unfilled ____ blanks inside tryit editors */
.lrp-blank-tok {
  background: rgba(245, 207, 134, .18);
  color: #fde68a;
  border-bottom: 1.5px dashed #f5cf86;
  border-radius: 2px;
  padding: 0 2px;
}

/* Predict & Try-it Solution & Live Try-it Editor shells */
.lm-stage .lesson-step .lesson-predict-code {
  border: 1px solid #17382d;
  border-radius: 8px;
  padding: 12px 14px;
  margin: 0 0 14px;
  white-space: pre;
  overflow-x: auto;
}
.lm-stage .lesson-step .lesson-tryit-sol pre {
  border: 1px solid #17382d;
  border-radius: 8px;
  padding: 12px 14px;
  white-space: pre;
  overflow-x: auto;
}
.lrp-tryit-shell {
  border: 1px solid #17382d;
  border-radius: 9px;
  overflow: hidden;
  background: #0a1d17;
}
.lrp-tryit-shell:focus-within {
  border-color: #25805d;
  box-shadow: 0 0 0 2px rgba(22, 107, 72, .22);
}
.lrp-tryit-head-l { display: inline-flex; align-items: center; gap: 8px; }
.lrp-tryit-kbd {
  font-size: 11px;
  color: #7ca393;
  font-family: "IBM Plex Mono", monospace;
}
.lrp-tryit-code {
  display: block;
  width: 100%;
  min-height: 92px;
  max-height: 460px;
  margin: 0;
  padding: 11px 14px;
  white-space: pre;
  overflow: auto;
  outline: none;
  tab-size: 2;
}
.lesson-tryit-input.lrp-ta-hidden { display: none !important; }

/* Bottom Expected Output Shelf (matching Deep Forest header) */
.lrp-exp-wrap {
  border-top: 1px solid rgba(167, 243, 208, .12);
  background: #0f2820;
}
.lrp-exp-wrap.is-superseded { display: none; }
.lrp-exp-toggle {
  width: 100%;
  appearance: none;
  background: transparent;
  border: 0;
  padding: 9px 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c2dbd0;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: background-color .13s, color .13s;
}
.lrp-exp-toggle:hover { background: rgba(167, 243, 208, .06); color: #ffffff; }
.lrp-exp-dot {
  width: 6px;
  height: 6px;
  border-radius: 2px;
  background: #34d399;
  flex: none;
}
.lrp-exp-lbl { flex: 1; min-width: 0; }
.lrp-exp-cta {
  font-size: 11.5px;
  font-weight: 600;
  color: #86efac;
  padding: 2px 8px;
  border: 1px solid rgba(134, 239, 172, .28);
  border-radius: 4px;
}
.lrp-exp-body {
  padding: 12px 14px 14px;
  background: var(--lrp-surface);
  border-top: 1px solid var(--lrp-line);
  color: var(--lrp-body);
}
.lrp-exp-raw {
  margin: 0;
  padding: 10px 12px;
  background: #0a1d17;
  color: #d7e7e0;
  border-radius: 6px;
  font-family: "IBM Plex Mono", monospace;
  font-size: 12.5px;
  line-height: 1.5;
  overflow-x: auto;
}

/* Parsed KPI readout strip & formatted mini-table (for BOTH expected & live R output) */
.lrp-parsed-out {
  background: var(--lrp-surface);
  color: var(--lrp-body);
  padding: 12px 14px 14px;
  border-top: 1px solid var(--lrp-line);
}
.lrp-parsed-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.lrp-parsed-title {
  font-size: 11.5px;
  font-weight: 650;
  color: var(--lrp-accent);
  font-family: "IBM Plex Sans", system-ui, sans-serif;
}
.lrp-raw-btn {
  appearance: none;
  background: transparent;
  border: 1px solid var(--lrp-line);
  color: var(--lrp-mut);
  border-radius: 4px;
  padding: 2px 7px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.lrp-raw-btn:hover { border-color: var(--lrp-accent); color: var(--lrp-ink); }
.lrp-kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}
.lrp-kpi-strip:last-child { margin-bottom: 0; }
.lrp-kpi-cell {
  background: #f8fafc;
  border: 1px solid var(--lrp-line);
  border-radius: 6px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
html.dark .lrp-kpi-cell { background: #101722; }
.lrp-kpi-cell.is-best {
  background: var(--lrp-tint);
  border-color: var(--lrp-tint-line);
}
.lrp-kpi-k {
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
  color: var(--lrp-mut);
}
.lrp-kpi-v {
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--lrp-ink);
  line-height: 1.2;
}
.lrp-kpi-cell.is-best .lrp-kpi-v { color: var(--lrp-accent); }

.lrp-out-tbl-wrap {
  overflow-x: auto;
  border: 1px solid var(--lrp-line);
  border-radius: 6px;
  margin-bottom: 10px;
}
.lrp-out-tbl-wrap:last-child { margin-bottom: 0; }
.lrp-out-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.lrp-out-tbl th {
  text-align: left;
  padding: 7px 10px;
  font-family: "IBM Plex Mono", monospace;
  font-size: 11px;
  font-weight: 600;
  color: var(--lrp-mut);
  background: #f8fafc;
  border-bottom: 1px solid var(--lrp-line);
}
html.dark .lrp-out-tbl th { background: #101722; }
.lrp-out-tbl td {
  padding: 6px 10px;
  border-top: 1px solid var(--lrp-line-soft);
  color: var(--lrp-body);
}
.lrp-out-tbl tr:first-child td { border-top: 0; }
.lrp-out-tbl .is-num { text-align: right; }
.lrp-out-tbl .is-key { font-weight: 600; color: var(--lrp-ink); }
.lrp-out-tbl .is-pos { color: var(--lrp-accent); font-weight: 600; }
.lrp-out-tbl .is-neg { color: var(--lrp-bad); font-weight: 600; }
.lrp-out-bar {
  margin-top: 3px;
  height: 3px;
  background: var(--lrp-line-soft);
  border-radius: 2px;
  overflow: hidden;
  min-width: 52px;
}
.lrp-out-bar span { display: block; height: 100%; background: var(--lrp-accent); }

/* Hide raw .webr-output when formatted view is active */
.webr-code-block.lrp-fmt-active > pre.webr-output.has-content { display: none; }

/* ---- 10. Wide Desktop Split Code Workbench (breaks out ONLY code container so top buttons never move) ---- */
@media (min-width: 1180px) {
  .lm-app.lrp-wide-code .lesson-step.lrp-step-code .webr-container {
    width: min(1040px, calc(100vw - 340px));
    margin-left: 50%;
    transform: translateX(-50%);
  }
  .lm-app.lrp-wide-code .webr-code-block {
    display: grid;
    grid-template-columns: minmax(0, 1.28fr) minmax(320px, 0.88fr);
    align-items: start;
  }
  .lm-app.lrp-wide-code .webr-header { grid-column: 1 / -1; }
  .lm-app.lrp-wide-code .webr-editor {
    grid-column: 1;
    overflow-x: auto;
    border-right: 1px solid rgba(148, 163, 184, .18);
  }
  .lm-app.lrp-wide-code .webr-buttons { grid-column: 1; }
  .lm-app.lrp-wide-code .lrp-exp-wrap,
  .lm-app.lrp-wide-code .lrp-parsed-out,
  .lm-app.lrp-wide-code > .webr-output {
    grid-column: 2;
    grid-row: 2 / span 3;
    border-top: 0;
  }
}

/* ---- 11. Active Checkpoint Card + 2x2 Short Option Grid ---- */
.lesson-step.lrp-step-check > section.exercise {
  margin-top: 18px;
  background: var(--lrp-surface);
  border: 1px solid var(--lrp-line);
  border-radius: 12px;
  padding: 20px 22px;
  box-shadow: 0 10px 26px -22px rgba(15, 23, 42, .22);
}
.lesson-step.lrp-step-check > section.exercise > .lesson-quiz,
.lesson-step.lrp-step-check > section.exercise > .lesson-predict,
.lesson-step.lrp-step-check > section.exercise > .lesson-multi,
.lesson-step.lrp-step-check > section.exercise > .lesson-match,
.lesson-step.lrp-step-check > section.exercise > .lesson-fill,
.lesson-step.lrp-step-check > section.exercise > .lesson-reorder,
.lesson-step.lrp-step-check > section.exercise > .lesson-slider,
.lesson-step.lrp-step-check > section.exercise > .lesson-tryit {
  margin-top: 0;
  border: 0;
  box-shadow: none;
  padding: 0;
  background: transparent;
}
.lrp-opt-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;
}
.lrp-opt-grid2 .lesson-opt { margin-top: 0; }
@media (max-width: 520px) { .lrp-opt-grid2 { grid-template-columns: 1fr; } }

/* Match check: force equal row heights across left and right columns so pairs align cleanly */
.lesson-match-grid {
  align-items: stretch !important;
}
.lesson-match-col {
  grid-auto-rows: 1fr !important;
  align-content: stretch !important;
}
.lesson-match-item {
  height: 100%;
  box-sizing: border-box;
}
@media (max-width: 560px) {
  .lesson-match-col { grid-auto-rows: auto !important; }
  .lesson-match-item { height: auto; }
}

/* ---- 12. Focus Pace (Beat-by-Beat Progressive Reveal) ---- */
.lrp-beat-hidden { display: none !important; }
.lrp-beat-reveal {
  animation: lrp-fade-up .22s ease both;
}
@keyframes lrp-fade-up {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.lrp-next-beat-wrap {
  margin: 18px 0 0;
  display: flex;
  align-items: center;
  gap: 12px;
}
.lrp-next-beat-btn {
  appearance: none;
  background: linear-gradient(180deg, var(--lrp-key-top) 0%, var(--lrp-key-bot) 100%);
  color: var(--lrp-accent);
  border: 1px solid var(--lrp-accent);
  border-bottom-color: color-mix(in srgb, var(--lrp-accent) 80%, #000);
  border-radius: 7px;
  padding: 8px 16px;
  font-family: "IBM Plex Sans", system-ui, sans-serif;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 2.5px 0 rgba(22, 107, 72, .28), 0 4px 8px -3px rgba(15, 23, 42, .14);
  transform: translateY(-1px);
  transition: transform 75ms cubic-bezier(.2, .8, .2, 1), box-shadow 75ms cubic-bezier(.2, .8, .2, 1), background-color .13s, color .13s;
}
.lrp-next-beat-btn:hover { background: var(--lrp-accent); color: #ffffff; }
.lrp-next-beat-btn:active {
  transform: translateY(1.5px);
  box-shadow: inset 0 2px 4px rgba(13, 40, 31, .28), 0 0 0 transparent;
}
.lrp-next-beat-hint {
  font-size: 12px;
  color: var(--lrp-faint);
}

@media (max-width: 680px) {
  .lm-stage .lesson-step { padding: 18px 18px 64px; }
  .lrp-comfort-bar { padding: 0 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .lrp-beat-reveal { animation: none; }
}
</style>
"""

LRP_RUNTIME_JS = r"""
<script data-lrp="1">
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else setTimeout(fn, 0);
  }

  /* ---- Deterministic parser for R console output (KPI strip + styled table) ---- */
  function isNumToken(s) { return /^[+-]?\d+(?:\.\d+)?%?$/.test(s); }
  function isIdentToken(s) { return /^[A-Za-z0-9_.%]+$/.test(s) && !isNumToken(s); }

  function parseROutputToHTML(rawText, titleLabel) {
    var lines = (rawText || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return null;

    var blocks = [];
    var i = 0;
    while (i < lines.length) {
      var ln = lines[i].trim();

      /* Pattern 1: "Grand mean: 60 minutes | kappa: 9" */
      if (/^[A-Za-z][^:]{1,28}:\s+\S+/.test(ln) && (ln.indexOf('|') !== -1 || ln.length < 50)) {
        var pairs = ln.split('|').map(function (seg) {
          var idx = seg.indexOf(':');
          if (idx === -1) return null;
          return { k: seg.slice(0, idx).trim(), v: seg.slice(idx + 1).trim() };
        }).filter(Boolean);
        if (pairs.length) {
          blocks.push({ kind: 'kpi', items: pairs });
          i++;
          continue;
        }
      }

      /* Pattern 2: Header row + 1..N aligned rows (either 1-row named vector or multi-row data.frame) */
      var hCols = ln.split(/\s+/);
      if (i + 1 < lines.length && hCols.length >= 2 && hCols.every(isIdentToken)) {
        var nextCols = lines[i + 1].trim().split(/\s+/);
        if (nextCols.length === hCols.length) {
          var rows = [];
          var j = i + 1;
          while (j < lines.length) {
            var rc = lines[j].trim().split(/\s+/);
            if (rc.length === hCols.length) { rows.push(rc); j++; }
            else break;
          }
          if (rows.length === 1 && rows[0].every(isNumToken) && hCols.length <= 5) {
            var kpis = hCols.map(function (k, ci) { return { k: k, v: rows[0][ci] }; });
            /* Highlight minimum when comparing pooling MSEs (no_pool / complete / partial) */
            var joined = hCols.join(' ').toLowerCase();
            if (joined.indexOf('partial') !== -1 && (joined.indexOf('no_pool') !== -1 || joined.indexOf('complete') !== -1)) {
              var minIdx = 0;
              for (var m = 1; m < kpis.length; m++) {
                if (parseFloat(kpis[m].v) < parseFloat(kpis[minIdx].v)) minIdx = m;
              }
              kpis[minIdx].best = true;
            }
            blocks.push({ kind: 'kpi', items: kpis });
            i = j;
            continue;
          }
          if (rows.length >= 2) {
            blocks.push({ kind: 'table', headers: hCols, rows: rows });
            i = j;
            continue;
          }
        }
      }
      i++;
    }

    if (!blocks.length) return null;

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    var out = '<div class="lrp-parsed-head">' +
      '<span class="lrp-parsed-title">' + esc(titleLabel) + '</span>' +
      '<button type="button" class="lrp-raw-btn" data-mode="fmt">Raw console</button>' +
      '</div><div class="lrp-parsed-vis">';

    blocks.forEach(function (b) {
      if (b.kind === 'kpi') {
        out += '<div class="lrp-kpi-strip">';
        b.items.forEach(function (it) {
          out += '<div class="lrp-kpi-cell' + (it.best ? ' is-best' : '') + '">' +
            '<span class="lrp-kpi-k">' + esc(it.k) + '</span>' +
            '<span class="lrp-kpi-v">' + esc(it.v) + '</span></div>';
        });
        out += '</div>';
      } else if (b.kind === 'table') {
        var nc = b.headers.length;
        var colNum = [];
        var colUnit = [];
        for (var c = 0; c < nc; c++) {
          var allN = b.rows.every(function (r) { return isNumToken(r[c]); });
          colNum.push(allN);
          var allU = allN && /^(?:B|B_\w+|weight|share|prob\w*)$/.test(b.headers[c]) &&
            b.rows.every(function (r) { var v = parseFloat(r[c]); return v >= 0 && v <= 1; });
          colUnit.push(allU);
        }
        out += '<div class="lrp-out-tbl-wrap"><table class="lrp-out-tbl"><thead><tr>';
        b.headers.forEach(function (h, c) {
          out += '<th' + (colNum[c] ? ' class="is-num"' : '') + '>' + esc(h) + '</th>';
        });
        out += '</tr></thead><tbody>';
        b.rows.forEach(function (r) {
          out += '<tr>';
          r.forEach(function (val, c) {
            var cls = [];
            if (c === 0 && !colNum[0]) cls.push('is-key');
            if (colNum[c]) cls.push('is-num');
            if (b.headers[c].toLowerCase() === 'shift' && colNum[c]) {
              var nv = parseFloat(val);
              if (nv > 0) cls.push('is-pos');
              else if (nv < 0) cls.push('is-neg');
            }
            var cellHtml = esc(val);
            if (colUnit[c]) {
              var pct = Math.max(2, Math.min(100, parseFloat(val) * 100)).toFixed(1);
              cellHtml += '<div class="lrp-out-bar"><span style="width:' + pct + '%"></span></div>';
            }
            out += '<td' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + '>' + cellHtml + '</td>';
          });
          out += '</tr>';
        });
        out += '</tbody></table></div>';
      }
    });

    out += '</div><pre class="lrp-exp-raw" hidden>' + esc(rawText) + '</pre>';
    return out;
  }

  function wireRawToggle(root) {
    var btn = root.querySelector('.lrp-raw-btn');
    var vis = root.querySelector('.lrp-parsed-vis');
    var raw = root.querySelector('.lrp-exp-raw');
    if (!btn || !vis || !raw) return;
    btn.addEventListener('click', function () {
      var showRaw = btn.getAttribute('data-mode') === 'fmt';
      btn.setAttribute('data-mode', showRaw ? 'raw' : 'fmt');
      btn.textContent = showRaw ? 'Formatted view' : 'Raw console';
      vis.hidden = showRaw;
      raw.hidden = !showRaw;
    });
  }

  function bootWhenMounted() {
    var app = document.querySelector('.lm-app');
    var stage = app && app.querySelector('.lm-stage');
    if (app && stage) { initLRP(app, stage); return; }
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var a = document.querySelector('.lm-app');
      var s = a && a.querySelector('.lm-stage');
      if (a && s) {
        clearInterval(timer);
        initLRP(a, s);
      } else if (tries > 120) {
        clearInterval(timer);
      }
    }, 30);
  }

  ready(bootWhenMounted);

  function initLRP(app, stage) {
    if (app.dataset.lrpInit === '1') return;
    app.dataset.lrpInit = '1';

    /* ---- 0. Architectural Top Chrome (Deduplicated Breadcrumb + Completion % + Daily Label + Utility Tray) ---- */
    var compPctEl = null;
    var stepnEl = null;
    (function upgradeTopChrome() {
      var topBar = app.querySelector('.lm-top');
      if (!topBar) return;

      /* A. Deduplicate breadcrumb text cleanly whenever lesson-mode.js renders or updates .lm-title */
      var titleEl = topBar.querySelector('.lm-title');
      function polishCrumbs() {
        if (!titleEl) return;
        var rawSig = titleEl.textContent || '';
        if (titleEl.dataset.lrpCrumbSig === rawSig) return;

        if (titleEl.classList.contains('lm-crumbs')) {
          var links = Array.prototype.slice.call(titleEl.querySelectorAll('a'));
          /* Rename "Roadmap" root crumb to "All Tracks" while keeping its /roadmap/ link */
          if (links.length >= 1 && /^roadmap$/i.test((links[0].textContent || '').trim())) {
            links[0].textContent = 'All Tracks';
            links[0].setAttribute('title', 'All Tracks');
            links[0].classList.add('lrp-crumb-root');
            if (links.length >= 3) links[1].classList.add('lrp-crumb-track');
          } else if (links.length >= 2) {
            links[0].classList.add('lrp-crumb-track');
          }
          links.forEach(function (a) {
            if (!a.getAttribute('title')) a.setAttribute('title', (a.textContent || '').trim());
          });

          /* Replace noisy chevron separators with crisp architectural slashes */
          Array.prototype.forEach.call(titleEl.querySelectorAll('.lm-sep'), function (s) {
            s.textContent = '/';
          });

          /* Strip duplicated "<Course Title> Lesson N: " prefix from current lesson crumb */
          var cur = titleEl.querySelector('.lm-crumb-cur');
          if (cur) {
            var fullT = (cur.getAttribute('data-full-title') || cur.textContent || '').trim();
            cur.setAttribute('data-full-title', fullT);
            cur.setAttribute('title', fullT);
            var cleanT = fullT.replace(/^.+?\bLesson\s+\d+\s*:\s*/i, '').trim();
            if (!cleanT || cleanT === fullT) {
              var courseLink = links.length ? links[links.length - 1] : null;
              var cName = courseLink ? (courseLink.textContent || '').trim() : '';
              if (cName && fullT.toLowerCase().indexOf(cName.toLowerCase()) === 0) {
                var rest = fullT.slice(cName.length).replace(/^\s*[:\-]\s*/, '').trim();
                if (rest) cleanT = rest;
              }
            }
            if (cleanT) cur.textContent = cleanT;
          }

          /* Convert "· Lesson 2 of 7" into compact tabular index frame "2/7" */
          var les = titleEl.querySelector('.lm-crumb-les');
          if (les) {
            var lTxt = (les.textContent || '').trim();
            var m = lTxt.match(/Lesson\s+(\d+)\s+of\s+(\d+)/i);
            if (m) {
              les.textContent = m[1] + '/' + m[2];
              les.setAttribute('title', 'Lesson ' + m[1] + ' of ' + m[2]);
              les.classList.add('lrp-les-idx');
            }
          }
        } else {
          /* Fallback before/without courses.json roadmap: strip duplicated "<Course> Lesson N: " prefix */
          var firstNode = titleEl.firstChild;
          if (firstNode && firstNode.nodeType === 3) {
            var txt = firstNode.nodeValue || '';
            var cleaned = txt.replace(/^.+?\bLesson\s+\d+\s*:\s*/i, '');
            if (cleaned !== txt) {
              titleEl.setAttribute('title', txt.trim());
              firstNode.nodeValue = cleaned;
            }
          }
        }
        titleEl.dataset.lrpCrumbSig = titleEl.textContent || '';
      }

      polishCrumbs();
      if (titleEl) {
        var cObs = new MutationObserver(polishCrumbs);
        cObs.observe(titleEl, { childList: true, attributes: true, attributeFilter: ['class'] });
      }

      /* B. Add live Lesson Completion % prefix inside .lm-stepn */
      stepnEl = topBar.querySelector('.lm-stepn');
      if (stepnEl && !stepnEl.querySelector('.lrp-comp-pct')) {
        compPctEl = document.createElement('span');
        compPctEl.className = 'lrp-comp-pct';
        compPctEl.textContent = '0%';
        var dot = document.createElement('span');
        dot.className = 'lrp-comp-dot';
        dot.setAttribute('aria-hidden', 'true');
        dot.textContent = '\u00b7';
        stepnEl.insertBefore(dot, stepnEl.firstChild);
        stepnEl.insertBefore(compPctEl, dot);
        Array.prototype.forEach.call(stepnEl.childNodes, function (nd) {
          if (nd.nodeType === 3 && /\s*\/\s*/.test(nd.nodeValue || '')) {
            nd.nodeValue = (nd.nodeValue || '').replace(/\s*\/\s*/g, '/');
          }
        });
        stepnEl.setAttribute('title', 'Lesson completion and current step');
      }

      /* C. Clarify Daily XP Goal ring so it is never confused with lesson completion % */
      var ringBtn = topBar.querySelector('.lm-ring-btn');
      var ringTxt = ringBtn && ringBtn.querySelector('.lm-ring-txt');
      if (ringTxt && !ringTxt.querySelector('.lrp-ring-lbl')) {
        var rLbl = document.createElement('span');
        rLbl.className = 'lrp-ring-lbl';
        rLbl.textContent = 'Daily';
        ringTxt.insertBefore(rLbl, ringTxt.firstChild);
        ringBtn.setAttribute('title', 'Daily XP goal (click for streak details)');
      }

      /* D. Add estimated target duration tooltip on timer */
      var timerEl = topBar.querySelector('.lm-timer');
      var metaEl = document.querySelector('.lm-meta[data-target-minutes]');
      if (timerEl) {
        var tMin = metaEl && metaEl.getAttribute('data-target-minutes');
        timerEl.setAttribute('title', tMin ? ('Elapsed time (~' + tMin + ' min lesson)') : 'Elapsed lesson time');
      }

      /* E. Join Sound + Fullscreen into a crisp 2-keycap mechanical switch tray */
      var soundBtn = topBar.querySelector('.lm-sound');
      var fsBtn = topBar.querySelector('.lm-fs');
      if (soundBtn && fsBtn && !soundBtn.closest('.lrp-util-grp')) {
        var tray = document.createElement('span');
        tray.className = 'lrp-util-grp';
        tray.setAttribute('role', 'group');
        tray.setAttribute('aria-label', 'Audio and display controls');
        soundBtn.parentNode.insertBefore(tray, soundBtn);
        tray.appendChild(soundBtn);
        tray.appendChild(fsBtn);
        document.addEventListener('fullscreenchange', function () {
          fsBtn.classList.toggle('is-fs', !!document.fullscreenElement);
        });
      }

      /* F. Upgrade left-rail Course Certificate icon to unmistakable miniature framed certificate with gold seal */
      var railEl = app.querySelector('.lm-rail');
      var LRP_CERT_SEAL =
        '<svg viewBox="0 0 38 30" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
          '<rect x="1.5" y="2" width="33" height="23" rx="2.5" fill="#133D2C" stroke="#D5B56A" stroke-width="1.4"/>' +
          '<rect x="4" y="4.5" width="28" height="18" rx="1" fill="none" stroke="#D5B56A" stroke-width="0.65" opacity="0.55"/>' +
          '<line x1="8" y1="9.2" x2="22" y2="9.2" stroke="#F0DDA7" stroke-width="1.6" stroke-linecap="round"/>' +
          '<line x1="8" y1="13.2" x2="20" y2="13.2" stroke="#A7CBB9" stroke-width="1.2" stroke-linecap="round"/>' +
          '<line x1="8" y1="16.8" x2="17" y2="16.8" stroke="#A7CBB9" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>' +
          '<path d="M26 21.5L24.7 28.5L28 26.7L31.3 28.5L30 21.5" fill="#C9A85E" stroke="#0D281F" stroke-width="0.7" stroke-linejoin="round"/>' +
          '<circle cx="28" cy="18.5" r="5" fill="#0F3F2A" stroke="#E9D49A" stroke-width="1.4"/>' +
          '<path d="M26 18.6L27.4 20L30.2 17.2" stroke="#F5E5B8" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';
      function upgradeRailCertSeal() {
        if (!railEl) return;
        var seals = railEl.querySelectorAll('.lm-rc-seal');
        Array.prototype.forEach.call(seals, function (el) {
          if (el.dataset.lrpSeal === '1') return;
          el.dataset.lrpSeal = '1';
          el.innerHTML = LRP_CERT_SEAL;
        });
      }
      upgradeRailCertSeal();
      if (railEl) {
        var rObs = new MutationObserver(upgradeRailCertSeal);
        rObs.observe(railEl, { childList: true, subtree: true });
      }
    })();

    /* ---- 1. Light-backdrop SVG Lightbox ---- */
    var lb = document.createElement('div');
    lb.className = 'lrp-lightbox';
    lb.innerHTML = '<div class="lrp-lightbox-inner"><img alt=""></div>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('img');
    function openLb(img) {
      if (!img) return;
      lbImg.src = img.src;
      lbImg.alt = img.alt || '';
      lb.classList.add('open');
    }
    lb.addEventListener('click', function (e) {
      if (e.target === lb) lb.classList.remove('open');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lb.classList.contains('open')) lb.classList.remove('open');
    });
    stage.addEventListener('click', function (e) {
      var btn = e.target.closest('.lrp-zoom-btn');
      if (btn) {
        var frame = btn.closest('.lrp-diagram-frame');
        openLb(frame && frame.querySelector('img.lesson-diagram'));
        return;
      }
      var img = e.target.closest('img.lrp-zoomable');
      if (img) openLb(img);
    });

    /* ---- 1b. Pre-Click Syntax Highlighting + Line Numbers on ALL R Code Surfaces ---- */
    (function enhanceAllCodeSurfaces() {
      function highlightRToLines(raw, markBlanks) {
        var code = (raw || '').replace(/\r\n/g, '\n').replace(/\n+$/, '');
        var hl;
        if (window.Prism && window.Prism.languages && window.Prism.languages.r) {
          hl = window.Prism.highlight(code, window.Prism.languages.r, 'r');
        } else {
          hl = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
        if (markBlanks) {
          hl = hl.replace(/____/g, '<span class="lrp-blank-tok">____</span>');
        }
        return hl.split('\n').map(function (ln) {
          return '<span class="cl">' + ln + '</span>';
        }).join('\n');
      }

      /* A. Any un-pygmentized .webr-editor gets instant Prism colors + line numbers before click */
      Array.prototype.forEach.call(stage.querySelectorAll('.webr-editor'), function (ed) {
        if (ed.dataset.webrHydrated || ed.querySelector('.cl')) return;
        ed.innerHTML = highlightRToLines(ed.textContent || '', false);
      });

      /* B. ::predict code snippets and ::solution blocks get instant syntax coloring + line numbers */
      Array.prototype.forEach.call(stage.querySelectorAll('.lesson-predict-code, .lesson-tryit-sol pre'), function (pre) {
        if (pre.dataset.lrpHl === '1') return;
        var codeEl = pre.querySelector('code') || pre;
        codeEl.innerHTML = highlightRToLines(codeEl.textContent || '', false);
        pre.classList.add('lrp-code-ln');
        pre.dataset.lrpHl = '1';
      });

      /* C. Hands-on try-it <textarea> upgraded to live Prism + CodeJar editor with line numbers
            while keeping the native <textarea> synced for lesson-mode.js grading & resume */
      if (window.CodeJar && window.Prism && window.Prism.languages && window.Prism.languages.r) {
        Array.prototype.forEach.call(stage.querySelectorAll('.lesson-tryit'), function (ti) {
          var ta = ti.querySelector('textarea.lesson-tryit-input');
          if (!ta || ta.dataset.lrpUpgraded === '1') return;
          ta.dataset.lrpUpgraded = '1';

          var shell = document.createElement('div');
          shell.className = 'lrp-tryit-shell';
          shell.innerHTML =
            '<div class="lrp-tryit-head">' +
              '<span class="lrp-tryit-head-l"><span class="lrp-r-mark">R</span><span class="lrp-tryit-lbl">Complete the R code</span></span>' +
              '<span class="lrp-tryit-kbd">Ctrl+Enter to check</span>' +
            '</div>';
          var ed = document.createElement('div');
          ed.className = 'lrp-tryit-code lrp-code-ln';
          ed.setAttribute('role', 'textbox');
          ed.setAttribute('aria-multiline', 'true');
          ed.setAttribute('aria-label', 'Editable R exercise code');
          ed.setAttribute('spellcheck', 'false');
          shell.appendChild(ed);

          ta.insertAdjacentElement('beforebegin', shell);
          ta.classList.add('lrp-ta-hidden');

          var jar = window.CodeJar(ed, function (el) {
            el.innerHTML = highlightRToLines(el.textContent || '', true);
          }, { tab: '  ', indentOn: /[({\[]$/, catchTab: true, preserveIdent: true, addClosing: false, history: true });

          jar.updateCode(ta.value || '');
          jar.onUpdate(function (val) { ta.value = val; });

          /* Keep CodeJar in sync if lesson-mode.js Reset starter / Retry writes ta.value */
          ti.addEventListener('click', function (e) {
            if (e.target && e.target.closest('button') && !e.target.closest('.lrp-tryit-shell')) {
              setTimeout(function () {
                if (jar.toString() !== ta.value) jar.updateCode(ta.value || '');
              }, 25);
            }
          });

          ed.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              ta.value = jar.toString();
              var chk = ti.querySelector('.lesson-tryit-check');
              if (chk) chk.click();
            }
          });
        });
      }
    })();

    /* ---- 2. Expected Output Shelf + Live WebR Output Formatter ---- */
    Array.prototype.forEach.call(stage.querySelectorAll('.webr-code-block'), function (block) {
      var expWrap = block.querySelector('.lrp-exp-wrap');
      if (expWrap) {
        var toggle = expWrap.querySelector('.lrp-exp-toggle');
        var body = expWrap.querySelector('.lrp-exp-body');
        var cta = expWrap.querySelector('.lrp-exp-cta');
        var rawText = expWrap.getAttribute('data-exp-raw') || '';
        var parsedHtml = parseROutputToHTML(rawText, 'Expected output');
        if (parsedHtml && body) {
          body.innerHTML = parsedHtml;
          wireRawToggle(body);
        }
        if (toggle && body) {
          toggle.addEventListener('click', function () {
            var open = body.hasAttribute('hidden');
            if (open) body.removeAttribute('hidden');
            else body.setAttribute('hidden', '');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (cta) cta.textContent = open ? 'Hide' : 'Preview';
          });
        }
      }

      var outPre = block.querySelector('pre.webr-output');
      if (!outPre) return;
      var obs = new MutationObserver(function () {
        if (outPre.classList.contains('has-content') && !outPre.classList.contains('has-error')) {
          if (expWrap) expWrap.classList.add('is-superseded');
          var liveTxt = outPre.textContent || '';
          var fmt = parseROutputToHTML(liveTxt, 'Live R output');
          var existing = block.querySelector('.lrp-parsed-out');
          if (existing) existing.remove();
          if (fmt) {
            var holder = document.createElement('div');
            holder.className = 'lrp-parsed-out';
            holder.innerHTML = fmt;
            wireRawToggle(holder);
            outPre.insertAdjacentElement('afterend', holder);
            block.classList.add('lrp-fmt-active');
          } else {
            block.classList.remove('lrp-fmt-active');
          }
          /* In Focus Pace mode, clicking Run smoothly reveals the post-code takeaway! */
          var step = block.closest('.lesson-step');
          if (step && focusOn) revealNextBeat(step, true);
        } else if (!outPre.classList.contains('has-content')) {
          var ex2 = block.querySelector('.lrp-parsed-out');
          if (ex2) ex2.remove();
          block.classList.remove('lrp-fmt-active');
        }
      });
      obs.observe(outPre, { attributes: true, attributeFilter: ['class'], childList: true });
    });

    /* ---- 3. Focus Pace (Progressive Beat Reveal) ---- */
    var FOCUS_KEY = 'rsc-lrp-focus';
    var SIZE_KEY = 'rsc-lrp-size';
    var WIDE_KEY = 'rsc-lrp-wide';
    var qs = new URLSearchParams(location.search);
    var focusOn = qs.get('focus') === '1' || localStorage.getItem(FOCUS_KEY) === '1';
    var curSize = localStorage.getItem(SIZE_KEY) || 'md';
    var wideOn = localStorage.getItem(WIDE_KEY) === '1';
    app.setAttribute('data-lrp-size', curSize);
    if (wideOn) app.classList.add('lrp-wide-code');

    function getStepBeats(step) {
      if (step.getAttribute('data-step-type') !== 'concept') return [];
      var h2 = step.querySelector(':scope > h2');
      if (h2 && h2.textContent.trim().toLowerCase() === 'references') return [];
      var kids = Array.prototype.slice.call(step.children).filter(function (el) {
        return el.tagName !== 'H2' && !el.classList.contains('lrp-next-beat-wrap');
      });
      if (kids.length < 3) return [];
      /* Group lead + cue with their attached visual into natural pedagogical beats */
      var beats = [];
      var cur = [];
      kids.forEach(function (el) {
        cur.push(el);
        var isVisual = el.classList.contains('webr-container') ||
          el.classList.contains('lrp-table-wrap') ||
          el.classList.contains('lrp-diagram-frame') ||
          el.classList.contains('lrp-eq-plate') ||
          el.classList.contains('lrp-compare-grid') ||
          el.classList.contains('lrp-spec-grid') ||
          el.classList.contains('lrp-takeaway');
        if (isVisual || cur.length >= 2) {
          beats.push(cur);
          cur = [];
        }
      });
      if (cur.length) beats.push(cur);
      return beats.length >= 2 ? beats : [];
    }

    function applyFocusToStep(step) {
      var oldBtn = step.querySelector('.lrp-next-beat-wrap');
      if (oldBtn) oldBtn.remove();
      Array.prototype.forEach.call(step.children, function (el) {
        el.classList.remove('lrp-beat-hidden', 'lrp-beat-reveal');
      });
      if (!focusOn) return;
      var beats = getStepBeats(step);
      if (!beats.length) return;
      step._lrpBeats = beats;
      step._lrpShown = 1;
      for (var b = 1; b < beats.length; b++) {
        beats[b].forEach(function (el) { el.classList.add('lrp-beat-hidden'); });
      }
      var wrap = document.createElement('div');
      wrap.className = 'lrp-next-beat-wrap';
      wrap.innerHTML =
        '<button type="button" class="lrp-next-beat-btn">Continue reading &darr;</button>' +
        '<span class="lrp-next-beat-hint">1 of ' + beats.length + ' parts</span>';
      wrap.querySelector('.lrp-next-beat-btn').addEventListener('click', function () {
        revealNextBeat(step, false);
      });
      step.appendChild(wrap);
    }

    function revealNextBeat(step, onlyTakeaway) {
      if (!step || !step._lrpBeats) return;
      var beats = step._lrpBeats;
      if (step._lrpShown >= beats.length) return;
      if (onlyTakeaway) {
        var nextEls = beats[step._lrpShown];
        if (!nextEls.some(function (el) { return el.classList.contains('lrp-takeaway'); })) return;
      }
      beats[step._lrpShown].forEach(function (el) {
        el.classList.remove('lrp-beat-hidden');
        el.classList.add('lrp-beat-reveal');
      });
      step._lrpShown++;
      var wrap = step.querySelector('.lrp-next-beat-wrap');
      if (wrap) {
        if (step._lrpShown >= beats.length) wrap.remove();
        else {
          var hint = wrap.querySelector('.lrp-next-beat-hint');
          if (hint) hint.textContent = step._lrpShown + ' of ' + beats.length + ' parts';
        }
      }
    }

    function applyFocusAll() {
      Array.prototype.forEach.call(stage.querySelectorAll('.lesson-step'), applyFocusToStep);
    }

    /* ---- 4. Quiet Fixed-Position Reading Comfort Bar ---- */
    var bar = document.createElement('div');
    bar.className = 'lrp-comfort-bar';
    bar.setAttribute('aria-label', 'Reading view controls');
    bar.innerHTML =
      '<span class="lrp-cb-left"></span>' +
      '<div class="lrp-cb-right">' +
        '<span class="lrp-cb-tray" role="group" aria-label="Reading mode">' +
          '<button type="button" class="lrp-cb-btn lrp-cb-focus' + (focusOn ? ' is-on' : '') + '" aria-pressed="' + (focusOn ? 'true' : 'false') + '" title="Reveal multi-part concept slides step by step">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="15" y2="12"/><line x1="4" y1="18" x2="10" y2="18"/></svg>' +
            '<span>Focus pace</span></button>' +
          '<button type="button" class="lrp-cb-btn lrp-cb-wide' + (wideOn ? ' is-on' : '') + '" aria-pressed="' + (wideOn ? 'true' : 'false') + '" title="Show R code and output side by side on wide screens">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/></svg>' +
            '<span>Split code</span></button>' +
        '</span>' +
        '<span class="lrp-cb-grp" role="group" aria-label="Text size">' +
          '<button type="button" data-sz="sm"' + (curSize === 'sm' ? ' class="is-on"' : '') + '>A-</button>' +
          '<button type="button" data-sz="md"' + (curSize === 'md' ? ' class="is-on"' : '') + '>A</button>' +
          '<button type="button" data-sz="lg"' + (curSize === 'lg' ? ' class="is-on"' : '') + '>A+</button>' +
        '</span>' +
      '</div>';
    stage.insertBefore(bar, stage.firstChild);
    var partLabelEl = bar.querySelector('.lrp-cb-left');

    /* ---- 5. Grouped Chapter + Check Milestone Progress Bar ---- */
    (function buildGroupedJourney() {
      var main = app.querySelector('.lm-main');
      var nativeSegsWrap = main && main.querySelector('.lm-segs');
      if (!main || !nativeSegsWrap) return;
      var nativeSegs = Array.prototype.slice.call(nativeSegsWrap.querySelectorAll('i'));
      if (nativeSegs.length < 4) return;

      /* Partition contiguous non-practice steps into blocks, interspaced by check milestones */
      var groups = [];
      var curBlock = null;
      var partCount = 0;
      var checkCount = 0;
      nativeSegs.forEach(function (el, idx) {
        var isCheck = el.hasAttribute('data-practice');
        if (isCheck) {
          curBlock = null;
          checkCount++;
          groups.push({ kind: 'check', idx: idx, checkNum: checkCount });
        } else {
          if (!curBlock) {
            partCount++;
            curBlock = { kind: 'block', partNum: partCount, indices: [] };
            groups.push(curBlock);
          }
          curBlock.indices.push(idx);
        }
      });

      var journey = document.createElement('div');
      journey.className = 'lrp-journey';
      journey.setAttribute('aria-label', 'Lesson section progress');
      var inner = document.createElement('div');
      inner.className = 'lrp-journey-inner';
      journey.appendChild(inner);

      var tip = document.createElement('div');
      tip.className = 'lrp-j-tip';
      document.body.appendChild(tip);

      function showTip(anchor, text) {
        if (!text) return;
        tip.textContent = text;
        tip.style.display = 'block';
        var r = anchor.getBoundingClientRect();
        var x = r.left + r.width / 2 - tip.offsetWidth / 2;
        tip.style.left = Math.max(10, Math.min(x, window.innerWidth - tip.offsetWidth - 10)) + 'px';
        tip.style.top = (r.bottom + 8) + 'px';
      }
      function hideTip() { tip.style.display = 'none'; }

      var checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

      var renderedGroups = [];
      groups.forEach(function (g) {
        if (g.kind === 'block') {
          var track = document.createElement('div');
          track.className = 'lrp-j-track';
          /* Gentle proportional width: scales smoothly with step count without letting 1 block dominate */
          track.style.flex = String(Math.min(4.2, 0.7 + g.indices.length * 0.65)) + ' 1 0';
          var fill = document.createElement('span');
          fill.className = 'lrp-j-fill';
          track.appendChild(fill);
          var segBtns = g.indices.map(function (idx, localPos) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'lrp-j-seg';
            b.setAttribute('data-step-idx', String(idx));
            var rawTip = nativeSegs[idx].getAttribute('data-tip') || ('Step ' + (idx + 1));
            var lbl = 'Part ' + g.partNum + ' (' + (localPos + 1) + '/' + g.indices.length + '): ' + rawTip;
            b.setAttribute('aria-label', lbl);
            b.addEventListener('mouseenter', function () { showTip(b, lbl); });
            b.addEventListener('mouseleave', hideTip);
            b.addEventListener('click', function () { nativeSegs[idx].click(); });
            track.appendChild(b);
            return { idx: idx, el: b };
          });
          inner.appendChild(track);
          renderedGroups.push({ kind: 'block', partNum: g.partNum, indices: g.indices, track: track, fill: fill, segBtns: segBtns });
        } else {
          var cb = document.createElement('button');
          cb.type = 'button';
          cb.className = 'lrp-j-check';
          cb.innerHTML = checkSvg;
          var rawTip2 = nativeSegs[g.idx].getAttribute('data-tip') || ('Check ' + g.checkNum);
          var lbl2 = 'Check ' + g.checkNum + ': ' + rawTip2;
          cb.setAttribute('aria-label', lbl2);
          cb.addEventListener('mouseenter', function () { showTip(cb, lbl2); });
          cb.addEventListener('mouseleave', hideTip);
          cb.addEventListener('click', function () { nativeSegs[g.idx].click(); });
          inner.appendChild(cb);
          renderedGroups.push({ kind: 'check', checkNum: g.checkNum, idx: g.idx, el: cb });
        }
      });

      nativeSegsWrap.insertAdjacentElement('afterend', journey);
      main.classList.add('lrp-has-journey');

      function syncJourney() {
        journey.classList.toggle('lm-gated', nativeSegsWrap.classList.contains('lm-gated'));
        var curIdx = -1;
        nativeSegs.forEach(function (el, idx) {
          if (el.classList.contains('cur')) curIdx = idx;
        });
        /* Fallback when preview script sets .lm-on directly */
        if (curIdx === -1) {
          var activeStep = stage.querySelector('.lesson-step.lm-on, .lesson-step.on');
          if (activeStep) {
            var n = parseInt(activeStep.getAttribute('data-step') || '1', 10) - 1;
            if (n >= 0 && n < nativeSegs.length) curIdx = n;
          }
        }

        var statusText = '';
        renderedGroups.forEach(function (rg) {
          if (rg.kind === 'block') {
            var doneCount = 0;
            var hasCur = false;
            rg.segBtns.forEach(function (sb) {
              var nEl = nativeSegs[sb.idx];
              var isDone = nEl.classList.contains('done') || (curIdx >= 0 && sb.idx < curIdx);
              var isCur = nEl.classList.contains('cur') || sb.idx === curIdx;
              var isVis = isDone || isCur || nEl.classList.contains('visited');
              sb.el.classList.toggle('is-jumpable', isVis && !isCur);
              if (isDone) doneCount += 1;
              else if (isCur) { doneCount += 0.6; hasCur = true; }
            });
            var pct = Math.max(0, Math.min(100, (doneCount / rg.indices.length) * 100));
            rg.fill.style.width = pct.toFixed(1) + '%';
            rg.track.classList.toggle('is-active', hasCur);
            if (hasCur) {
              var posInBlock = rg.indices.indexOf(curIdx) + 1;
              statusText = 'Part ' + rg.partNum + ' of ' + partCount +
                (rg.indices.length > 1 ? '  \u00b7  ' + posInBlock + ' of ' + rg.indices.length : '');
            }
          } else {
            var nEl2 = nativeSegs[rg.idx];
            var isCur2 = nEl2.classList.contains('cur') || rg.idx === curIdx;
            var isDone2 = nEl2.classList.contains('done') || (curIdx >= 0 && rg.idx < curIdx);
            var isSolved2 = nEl2.classList.contains('solved');
            var isVis2 = isDone2 || isCur2 || nEl2.classList.contains('visited');
            rg.el.classList.toggle('is-cur', isCur2);
            rg.el.classList.toggle('is-done', isDone2);
            rg.el.classList.toggle('is-solved', isSolved2);
            rg.el.classList.toggle('is-jumpable', isVis2 && !isCur2);
            if (isCur2) {
              statusText = 'Check ' + rg.checkNum + ' of ' + checkCount;
            }
          }
        });
        if (partLabelEl && statusText) partLabelEl.textContent = statusText;
        /* Sync live lesson completion percentage in top telemetry bar */
        if (compPctEl && stepnEl && curIdx >= 0 && nativeSegs.length > 0) {
          var compPct = nativeSegs.length > 1
            ? Math.round((curIdx / (nativeSegs.length - 1)) * 100)
            : 100;
          compPct = Math.max(0, Math.min(100, compPct));
          compPctEl.textContent = compPct + '%';
          stepnEl.style.setProperty('--lrp-comp-w', compPct + '%');
        }
        /* Hide Comfort Bar on completion celebration screen so the card centers cleanly */
        var curStepEl = (curIdx >= 0 && stage.querySelectorAll('.lesson-step')[curIdx]) ||
          stage.querySelector('.lesson-step.on, .lesson-step.lm-on');
        var isComplete = !!(curStepEl && curStepEl.getAttribute('data-step-type') === 'complete');
        bar.hidden = isComplete;
      }

      syncJourney();
      var jObs = new MutationObserver(syncJourney);
      jObs.observe(nativeSegsWrap, { attributes: true, subtree: true, attributeFilter: ['class'] });
      var sObs = new MutationObserver(syncJourney);
      sObs.observe(stage, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });
    })();

    var focusBtn = bar.querySelector('.lrp-cb-focus');
    focusBtn.addEventListener('click', function () {
      focusOn = !focusOn;
      focusBtn.classList.toggle('is-on', focusOn);
      focusBtn.setAttribute('aria-pressed', focusOn ? 'true' : 'false');
      try { localStorage.setItem(FOCUS_KEY, focusOn ? '1' : '0'); } catch (e) {}
      applyFocusAll();
    });

    var wideBtn = bar.querySelector('.lrp-cb-wide');
    wideBtn.addEventListener('click', function () {
      wideOn = !wideOn;
      wideBtn.classList.toggle('is-on', wideOn);
      wideBtn.setAttribute('aria-pressed', wideOn ? 'true' : 'false');
      app.classList.toggle('lrp-wide-code', wideOn);
      try { localStorage.setItem(WIDE_KEY, wideOn ? '1' : '0'); } catch (e) {}
    });

    Array.prototype.forEach.call(bar.querySelectorAll('[data-sz]'), function (b) {
      b.addEventListener('click', function () {
        curSize = b.getAttribute('data-sz');
        app.setAttribute('data-lrp-size', curSize);
        Array.prototype.forEach.call(bar.querySelectorAll('[data-sz]'), function (x) {
          x.classList.toggle('is-on', x === b);
        });
        try { localStorage.setItem(SIZE_KEY, curSize); } catch (e) {}
      });
    });

    if (focusOn) applyFocusAll();
  }
})();
</script>
"""


# ---------------------------------------------------------------------------
# Main fragment pipeline
# ---------------------------------------------------------------------------
def polish_fragment(html_text):
    """Apply deterministic reading-experience formatting to a `_lessons/<slug>.html`
    fragment. Preserves YAML frontmatter, {% raw %} / {% endraw %}, and all text."""
    if LRP_MARKER in html_text:
        return html_text

    # Split frontmatter + {% raw %} shell from inner body
    raw_open = "{% raw %}"
    raw_close = "{% endraw %}"
    i_open = html_text.find(raw_open)
    i_close = html_text.rfind(raw_close)
    if i_open == -1 or i_close == -1:
        raise ValueError("Expected {% raw %} ... {% endraw %} wrapper in lesson fragment")

    prefix = html_text[: i_open + len(raw_open)]
    body = html_text[i_open + len(raw_open) : i_close]
    suffix = html_text[i_close:]

    soup = BeautifulSoup(body, "html.parser")

    for step in soup.find_all("section", class_="lesson-step"):
        stype = (step.get("data-step-type") or "").lower()
        if stype == "cover":
            transform_cover_step(soup, step)
            classify_inline_codes(soup, step)
            continue

        transform_equation_plates(soup, step)
        transform_tables(soup, step)
        transform_lists(soup, step)
        transform_diagrams(soup, step)
        transform_webr_blocks(soup, step)
        tag_paragraphs_and_archetype(soup, step, stype)
        classify_inline_codes(soup, step)

    polished_body = str(soup).strip()
    out = (
        prefix
        + "\n"
        + LRP_MARKER
        + "\n"
        + LRP_STYLE_CSS.strip()
        + "\n"
        + polished_body
        + "\n"
        + LRP_RUNTIME_JS.strip()
        + "\n"
        + suffix
    )
    # Hard guard: never introduce an em-dash
    if "\u2014" in out:
        raise RuntimeError("Em-dash detected in polished output")
    return out


def main():
    if len(sys.argv) < 2:
        print("Usage: python _build/lesson_reading_pass.py _lessons/<Slug>.html")
        return 1
    path = sys.argv[1]
    if not os.path.exists(path):
        print(f"ERROR: file not found: {path}")
        return 1
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    if LRP_MARKER in src:
        print(f"Already polished: {path} (re-run md2lesson.py first to regenerate clean input)")
        return 0
    polished = polish_fragment(src)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(polished)
    print(f"Polished: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
