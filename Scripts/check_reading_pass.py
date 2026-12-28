#!/usr/bin/env python
"""Refuse a lesson that has silently lost its reading pass.

WHY THIS EXISTS
---------------
A Lesson Engine v2 lesson is built in three stages:

    lessons/<Slug>.md
      -> _build/md2lesson.py --force   writes _lessons/<Slug>.html (raw)
      -> preflight.py                  parses raw data-check-regex
         (.claude/skills/author-interactive-lesson/preflight.py)
      -> _build/lesson_reading_pass.py polishes _lessons/<Slug>.html in place
      -> _build/build_lesson.py        writes <Slug>.html

Stage 1 is destructive by design and the authoring pipeline runs it on purpose,
so md2lesson.py must NOT refuse to overwrite a polished fragment: preflight
has to see the raw regexes before the reading pass rewrites the markup. That
leaves a gap. If stages 3 or 4 are skipped, or a run dies between them, the
fragment loses roughly 95 KB of editorial markup and its eyebrow-suppression
rule, and NOTHING notices:

  - lesson_quality_check.py reads lessons/*.md and never opens the fragment.
  - verify_lesson_webr.mjs runs the R, not the layout.
  - check_asset_keys.py reads ?v= / ?h= keys; the reading pass ships inline.

Measured 2026-12-28: five free standalone lesson openers were live without the
pass, each serving 10 to 16 VISIBLE eyebrow elements, which AGENTS.md section 3
forbids outright. Nothing in the toolchain had flagged it.

WHAT IT CHECKS
--------------
Regression, not backlog. A flat "every non-quiz lesson must be polished" rule
would fail on the 428-lesson backlog and be switched off within a day, so this
compares against a committed baseline instead:

  FAIL  a slug the baseline records as polished is no longer polished,
        or its built root page no longer carries the marker while the
        fragment does (stages 3 and 4 out of step).
  WARN  a non-quiz lesson that has never been polished (the backlog).
        Reported, never fatal.

Section quizzes (lesson_kind: "quiz") are excluded: the reading pass has never
been applied to one (0 of 48), so that is design, not drift.

USAGE
-----
    python Scripts/check_reading_pass.py              # full report
    python Scripts/check_reading_pass.py --quiet      # only failures (hooks)
    python Scripts/check_reading_pass.py --backlog    # list the unpolished
    python Scripts/check_reading_pass.py --update-baseline

To wire it into the commit gate, add one line beside the existing
check_canonical.py call in Scripts/hooks/pre-commit. That file is shared by
every worktree, so this script does not touch it.
"""

import io
import os
import re
import sys

MARKER = "lrp:polished"
BASELINE = os.path.join("_build", "reading-pass-baseline.txt")


def repo_root():
    here = os.path.dirname(os.path.abspath(__file__))
    return os.path.normpath(os.path.join(here, ".."))


def read_text(path):
    with io.open(path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()


def frontmatter_value(text, key):
    m = re.search(r"^%s:\s*\"?([^\"\r\n]*)\"?\s*$" % re.escape(key), text[:4000], re.M)
    return (m.group(1).strip() if m else "")


def scan(root):
    """Return {slug: {...}} for every lesson fragment."""
    out = {}
    frag_dir = os.path.join(root, "_lessons")
    if not os.path.isdir(frag_dir):
        return out
    for name in sorted(os.listdir(frag_dir)):
        if not name.endswith(".html"):
            continue
        slug = name[:-5]
        frag = read_text(os.path.join(frag_dir, name))
        page_path = os.path.join(root, slug + ".html")
        page = read_text(page_path) if os.path.exists(page_path) else None
        out[slug] = {
            "polished": MARKER in frag,
            "kind": frontmatter_value(frag, "lesson_kind").lower(),
            "access": frontmatter_value(frag, "lesson_access").lower(),
            "has_page": page is not None,
            "page_polished": (page is not None and MARKER in page),
            # a visible eyebrow element, which the pass is what suppresses
            "eyebrows": len(re.findall(
                r"<(?:div|span|p|h[1-6])[^>]*class=\"[^\"]*lesson-step-eyebrow", page or "")),
        }
    return out


def load_baseline(root):
    path = os.path.join(root, BASELINE)
    if not os.path.exists(path):
        return None
    slugs = set()
    for line in read_text(path).split("\n"):
        line = line.strip()
        if line and not line.startswith("#"):
            slugs.add(line)
    return slugs


def write_baseline(root, slugs):
    path = os.path.join(root, BASELINE)
    body = [
        "# Lessons whose fragment carries the reading pass (lrp:polished).",
        "# Scripts/check_reading_pass.py FAILS if one of these loses it, which is",
        "# what happens when md2lesson.py --force runs and the pass does not follow.",
        "# Regenerate with: python Scripts/check_reading_pass.py --update-baseline",
        "",
    ]
    body += sorted(slugs)
    with io.open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(body) + "\n")
    return path


def main(argv):
    quiet = "--quiet" in argv
    show_backlog = "--backlog" in argv
    update = "--update-baseline" in argv

    root = repo_root()
    cwd = os.getcwd()
    os.chdir(root)
    try:
        data = scan(root)
        if not data:
            if not quiet:
                print("check_reading_pass: no _lessons/ fragments found.")
            return 0

        polished = {s for s, d in data.items() if d["polished"]}

        if update:
            path = write_baseline(root, polished)
            print("check_reading_pass: baseline written with %d slug(s) -> %s"
                  % (len(polished), os.path.relpath(path, root)))
            return 0

        baseline = load_baseline(root)
        if baseline is None:
            if not quiet:
                print("check_reading_pass: no baseline at %s." % BASELINE)
                print("  Create it once with --update-baseline, then this becomes a gate.")
            return 0

        failures = []

        # 1. a baselined lesson that lost the pass
        for slug in sorted(baseline):
            d = data.get(slug)
            if d is None:
                continue                      # fragment deleted; not this check's business
            if not d["polished"]:
                extra = (", now serving %d eyebrow element(s)" % d["eyebrows"]) if d["eyebrows"] else ""
                failures.append(
                    "REGRESSION  %s lost the reading pass%s" % (slug, extra))

        # 2. fragment polished but the built page is not: stages out of step
        for slug in sorted(data):
            d = data[slug]
            if d["polished"] and d["has_page"] and not d["page_polished"]:
                failures.append(
                    "STALE PAGE  %s fragment is polished but %s.html is not "
                    "(run _build/build_lesson.py %s)" % (slug, slug, slug))

        backlog = sorted(
            s for s, d in data.items()
            if not d["polished"] and d["kind"] != "quiz" and s not in baseline
        )
        backlog_free = [s for s in backlog if data[s]["access"] == "free"]
        backlog_eyeb = [s for s in backlog if data[s]["eyebrows"]]

        if not quiet:
            quizzes = sum(1 for d in data.values() if d["kind"] == "quiz")
            print("check_reading_pass: %d fragment(s), %d polished, %d quiz (excluded)."
                  % (len(data), len(polished), quizzes))
            print("  baseline: %d slug(s)" % len(baseline))
            print("  backlog : %d never polished (%d free, %d serving eyebrow elements)"
                  % (len(backlog), len(backlog_free), len(backlog_eyeb)))
            if backlog_free:
                print("  FREE and unpolished, so publicly visible:")
                for s in backlog_free:
                    print("    - %s (%d eyebrow element(s))" % (s, data[s]["eyebrows"]))

        if show_backlog:
            for s in backlog:
                print("%s\taccess=%s\teyebrows=%d"
                      % (s, data[s]["access"], data[s]["eyebrows"]))

        if failures:
            print("check_reading_pass: %d FAILURE(S)" % len(failures))
            for f in failures:
                print("  " + f)
            print("  The reading pass is stage 3 of 4. Re-run it and rebuild:")
            print("    python _build/lesson_reading_pass.py _lessons/<Slug>.html")
            print("    python _build/build_lesson.py <Slug>")
            return 1

        if not quiet:
            print("check_reading_pass: OK, no lesson lost its reading pass.")
        return 0
    finally:
        os.chdir(cwd)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
