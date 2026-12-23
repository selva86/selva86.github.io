#!/usr/bin/env python3
"""
Fast single-lesson HTML builder (~1 second, zero side effects).

Calls _build/build.py's exact build_post() pipeline for one or more lessons
(_lessons/<Slug>.html -> <Slug>.html) without triggering full-site OG image
regeneration, sitemap/feed rewrites, or tools/ churn.

Usage:
  C:\\Python314\\python.exe _build\\build_lesson.py <Slug1> [Slug2 ...]
"""
import os
import sys

BUILD_DIR = os.path.dirname(os.path.abspath(__file__))
if BUILD_DIR not in sys.path:
    sys.path.insert(0, BUILD_DIR)

import build  # noqa: E402


def main():
    slugs = sys.argv[1:]
    if not slugs:
        print("Usage: build_lesson.py <Slug1> [Slug2 ...]")
        sys.exit(2)

    final_paths = build.minify_assets(force=False)
    asset_hrefs, _ = build.compute_asset_hrefs(final_paths)
    with open(build.TEMPLATE_PATH, "r", encoding="utf-8") as f:
        template = f.read()

    sidebar_sections = build.load_sidebar_sections()
    sidebar_map = build.load_sidebar_map()
    prev_next_map = build.load_prev_next_map()
    slug_to_subpath, subpath_to_slugs = build.load_curriculum_siblings()
    post_titles = build.load_post_titles()

    for raw in slugs:
        lf = os.path.basename(raw)
        if not lf.endswith(".html"):
            lf += ".html"
        lpath = os.path.join(build.LESSONS_DIR, lf)
        if not os.path.exists(lpath):
            print(f"ERROR: fragment not found: {lpath}")
            sys.exit(1)
        opath = os.path.join(build.REPO_ROOT, lf)
        page_html = build.build_post(
            template, lpath, sidebar_map, prev_next_map,
            slug_to_subpath, subpath_to_slugs, post_titles, {},
            asset_hrefs, sidebar_sections,
        )
        with open(opath, "w", encoding="utf-8", newline="\n") as f:
            f.write(page_html)
        print(f"Built lesson: {lf} ({len(page_html):,} chars)")


if __name__ == "__main__":
    main()
