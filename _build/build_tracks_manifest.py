#!/usr/bin/env python3
"""
Build the runtime certificate manifest (functions/_data/tracks.json).

Two tiers of credential, both from the same inputs:

  tracks[]   one flagship Track Certification per roadmap track
             (owner decision 2026-10-05). UNCHANGED shape, so every existing
             caller of getAllTracks() keeps seeing exactly 7 rows.
  courses[]  one Course Certificate per published course that has graded
             checks, keyed "course:<course_id>" so it can never collide with
             a track id. Derived entirely from courses.json, which already
             carries roadmap.track, roadmap.section, roadmap.sectionLabel and
             roadmap.trackLabel, so no display name is hand-copied here.

Inputs:
  - _build/tracks-source.json              hand-authored: names, codes, open/free
  - courses.json                           the lesson catalog (roadmap.track per course)
  - functions/_data/exercise-manifest.json graded checks per lesson slug (build-time)

For each track, every published lesson (built != false) of its roadmap track
becomes a "hub" whose total is the number of graded checks in that lesson.
Eligibility at runtime = solved checks / total checks >= threshold.

Runs in the Cloudflare build right after build_exercise_manifest.py
(_build/build_with_pagefind.py), so a newly published lesson raises its
track's total on the next deploy with no manual step.

Fails the build (non-zero exit) on an unknown roadmap track, or an open
track with no graded checks, so a broken certificate never ships.

  python _build/build_tracks_manifest.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_PATH = REPO_ROOT / "_build" / "tracks-source.json"
CATALOG_PATH = REPO_ROOT / "courses.json"
EX_MANIFEST_PATH = REPO_ROOT / "functions" / "_data" / "exercise-manifest.json"
OUT_PATH = REPO_ROOT / "functions" / "_data" / "tracks.json"

# Certificate palette (2026-10 design): deep green + brand green.
COLOR_PRIMARY = "#0F3F2A"
COLOR_ACCENT = "#1F6B4A"


def lessons_by_track(catalog: dict) -> dict[str, list[dict]]:
    """Published lessons per roadmap track, in roadmap order (section, course, lesson)."""
    courses = catalog.get("courses", catalog) if isinstance(catalog, dict) else catalog
    rows: dict[str, list[tuple]] = {}
    for ci, c in enumerate(courses):
        rm = c.get("roadmap") or {}
        track = rm.get("track")
        if not track:
            continue
        for li, lesson in enumerate(c.get("lessons", [])):
            if lesson.get("built") is False or not lesson.get("slug"):
                continue
            key = (int(rm.get("section") or 0), ci, int(lesson.get("order") or li))
            rows.setdefault(track, []).append((key, int(rm.get("section") or 0), lesson))
    return {t: [{"section": s, **l} for _, s, l in sorted(v, key=lambda r: r[0])] for t, v in rows.items()}


# Course Certificate tuning. Deliberately distinct from the flagship track:
# the same 80% bar on a much smaller body of work, worth a quarter of the XP.
COURSE_XP_AWARD = 50
COURSE_THRESHOLD = 0.8


def _mastery_phrase(title: str, fallback: str) -> str:
    """The phrase that fills "Demonstrated mastery of ___ in code-graded R exercises."

    Built from the course TITLE, not its roadmap section label. Titles are noun
    phrases ("Data Wrangling with dplyr", "Estimation and the Bootstrap");
    several section labels are imperative ("Wrangle and tidy with dplyr"), and
    "mastery of Wrangle and tidy with dplyr" does not read as English.

    Used verbatim, with a trailing "in R" removed so the sentence does not say
    R twice. No case folding: an earlier version lower-cased the first word and
    turned "Probability, Distributions, and Sampling" into "probability,
    Distributions, and Sampling", because only the first word was touched while
    the rest kept its title case.
    """
    phrase = (title or "").strip() or (fallback or "").strip()
    if not phrase:
        return "this course's curriculum"
    if phrase.lower().endswith(" in r"):
        phrase = phrase[:-5].rstrip()
    return phrase


def courses_from_catalog(
    catalog: dict, ex_hubs: dict, src_tracks: list[dict],
) -> tuple[list[dict], list[str]]:
    """One Course Certificate per published course carrying graded checks.

    `open` is the course's own, NOT inherited: a course whose lessons are
    published and graded is claimable even while its parent track is still
    being written. That is the whole point of the tier, and it is why the
    Applied Statistician course certificates can open while that track's
    flagship certification is still closed.

    `free` IS inherited, because paywall scope is a property of the track the
    learner bought, not of the course. claimBlock() then reads `free`, `open`
    and `roadmap_track` off this row exactly as it does off a track row, so
    entitlement needs no new code path.
    """
    by_rt = {t.get("roadmap_track"): t for t in src_tracks if t.get("roadmap_track")}
    courses = catalog.get("courses", catalog) if isinstance(catalog, dict) else catalog
    out: list[dict] = []
    errors: list[str] = []
    for c in courses:
        rm = c.get("roadmap") or {}
        rt = rm.get("track")
        cid = c.get("course_id")
        if not rt or not cid:
            continue
        parent = by_rt.get(rt)
        if not parent:
            # A roadmap track with no certificate track would otherwise yield a
            # certificate with no seal code and no paywall scope to check.
            errors.append(
                f"course '{cid}': roadmap track '{rt}' has no certificate track in tracks-source.json"
            )
            continue
        published = [
            l for l in c.get("lessons", [])
            if l.get("built") is not False and l.get("slug")
        ]
        hubs, total = [], 0
        for lesson in published:
            n = len(ex_hubs.get(lesson["slug"], {}))
            if not n:
                continue
            hubs.append({"slug": lesson["slug"], "url": "/" + lesson["slug"] + ".html", "total": n})
            total += n
        if not total:
            continue  # nothing graded to measure, so no certificate to earn
        name = rm.get("sectionLabel") or c.get("title") or cid
        out.append({
            "id": "course:" + cid,
            "course_id": cid,
            "kind": "course",
            "roadmap_track": rt,
            "roadmap_url": parent.get("roadmap_url", "/roadmap/"),
            "section": int(rm.get("section") or 0),
            "parent_track_id": parent["id"],
            # Straight from courses.json, which is what /roadmap/v2/*-overview.html
            # prints, so the certificate names the track the learner actually saw.
            "parent_track_name": rm.get("trackLabel") or parent["name"],
            "name": name,
            "code": parent["code"],
            "mastery": _mastery_phrase(c.get("title"), name),
            "free": bool(parent.get("free", False)),
            "open": True,
            "tagline": "",
            "description": "",
            "color_primary": COLOR_PRIMARY,
            "color_accent": COLOR_ACCENT,
            "icon": parent["code"],
            "skills": [],
            "threshold": COURSE_THRESHOLD,
            "xp_award": COURSE_XP_AWARD,
            "lessons": len(published),
            "total_exercises": total,
            "hubs": hubs,
        })
    out.sort(key=lambda r: (r["roadmap_track"], r["section"], r["course_id"]))
    return out, errors


def main() -> int:
    for p in (SRC_PATH, CATALOG_PATH, EX_MANIFEST_PATH):
        if not p.is_file():
            print(f"[tracks-manifest] missing input: {p}", file=sys.stderr)
            return 1

    src = json.loads(SRC_PATH.read_text(encoding="utf-8"))
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    ex_hubs = json.loads(EX_MANIFEST_PATH.read_text(encoding="utf-8")).get("hubs", {})
    by_track = lessons_by_track(catalog)

    threshold_default = float(src.get("threshold_default", 0.8))
    xp_award = int(src.get("xp_award", 200))

    errors: list[str] = []
    out_tracks = []
    for t in src.get("tracks", []):
        tid, rt = t["id"], t.get("roadmap_track")
        if rt not in by_track and t.get("open"):
            errors.append(f"track '{tid}': open, but roadmap track '{rt}' has no published lessons")
            continue
        lessons = by_track.get(rt, [])
        hubs, total = [], 0
        for lesson in lessons:
            n = len(ex_hubs.get(lesson["slug"], {}))
            if not n:
                continue  # a lesson with no graded checks adds nothing to the bar
            hubs.append({"slug": lesson["slug"], "url": "/" + lesson["slug"] + ".html", "total": n})
            total += n
        if t.get("open") and not total:
            errors.append(f"track '{tid}': open, but its lessons carry no graded checks")
            continue
        out_tracks.append({
            "id": tid,
            "roadmap_track": rt,
            "roadmap_url": t.get("roadmap_url", "/roadmap/"),
            "name": t["name"],
            "code": t["code"],
            "mastery": t["mastery"],
            "free": bool(t.get("free", False)),
            "open": bool(t.get("open", False)),
            "tagline": t.get("tagline", ""),
            "description": t.get("description", ""),
            "color_primary": COLOR_PRIMARY,
            "color_accent": COLOR_ACCENT,
            "icon": t["code"],
            "skills": t.get("skills", []),
            "threshold": float(t.get("threshold", threshold_default)),
            "xp_award": int(t.get("xp_award", xp_award)),
            "lessons": len(lessons),
            "sections": len({l["section"] for l in lessons}),
            "total_exercises": total,
            "hubs": hubs,
        })

    out_courses, course_errors = courses_from_catalog(catalog, ex_hubs, src.get("tracks", []))
    errors.extend(course_errors)

    if errors:
        for e in errors:
            print(f"[tracks-manifest] ERROR {e}", file=sys.stderr)
        return 2

    out = {
        "version": 2,
        "issuer": src.get("issuer", {}),
        "threshold_default": threshold_default,
        "xp_award": xp_award,
        "tracks": out_tracks,
        # Sibling array on purpose. Folding these into tracks[] would hand ~83
        # extra rows to every existing getAllTracks() caller.
        "courses": out_courses,
        "course_xp_award": COURSE_XP_AWARD,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    summary = ", ".join(f"{t['id']} {t['lessons']}L/{t['total_exercises']}c{'' if t['open'] else ' closed'}" for t in out_tracks)
    print(f"[tracks-manifest] {len(out_tracks)} certificates: {summary} -> {OUT_PATH.relative_to(REPO_ROOT)}")
    by_rt: dict[str, int] = {}
    for c in out_courses:
        by_rt[c["roadmap_track"]] = by_rt.get(c["roadmap_track"], 0) + 1
    print(f"[tracks-manifest] {len(out_courses)} course certificates: "
          + ", ".join(f"{k} x{v}" for k, v in sorted(by_rt.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
