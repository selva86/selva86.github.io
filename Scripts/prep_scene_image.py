#!/usr/bin/env python3
"""Prepare a flat white-background textbook scene illustration for Slide 1.

Flood-fills the connected outer near-white background from the image borders to
true alpha transparency (preserving interior whites inside drawn objects),
trims excess outer transparent margin, resizes to <=680px, and saves a
lightweight RGBA WebP asset that sits seamlessly flat on any page background.

Usage:
  python Scripts/prep_scene_image.py <input_image> www/lesson-scenes/<Slug>.webp
"""
from collections import deque
import os
import sys
from PIL import Image


def prep_scene(src, dst, pad=12, thresh=238, max_dim=680):
    im = Image.open(src).convert("RGBA")
    w, h = im.size
    px = im.load()

    def is_bg(r, g, b):
        return r >= thresh and g >= thresh and b >= thresh

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (255, 255, 255, 0)
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Soften 1-pixel fringe adjacent to transparent background (remove light halo)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if r >= 210 and g >= 210 and b >= 210:
                if (px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or
                        px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0):
                    # Fade light edge pixel smoothly proportional to lightness
                    lum = (r + g + b) / 3.0
                    na = max(0, min(255, int((242 - lum) / 32.0 * 255)))
                    px[x, y] = (r, g, b, na)

    bbox = im.getbbox()
    if bbox:
        im = im.crop((
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(w, bbox[2] + pad),
            min(h, bbox[3] + pad),
        ))
    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    im.save(dst, "WEBP", quality=88, method=6)
    kb = os.path.getsize(dst) / 1024
    print(f"Saved transparent RGBA {dst}: {im.size[0]}x{im.size[1]}, {kb:.1f} KB")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python Scripts/prep_scene_image.py <input_image> <output.webp>")
        sys.exit(1)
    prep_scene(sys.argv[1], sys.argv[2])
