#!/usr/bin/env python3
"""Pre-release check: every cache key in every served page points at the file it claims.

WHY THIS EXISTS
---------------
Two cache keys sat wrong in production for a month each, and nothing noticed:

  css/main.min.css?h=81c26433   on all 72 tools/*.html   (fixed 2026-12-10)
  www/roadmap-fanout.css?h=4a33b37b  on all 16 roadmap/v2/*.html  (same day)

Neither 404s. A stale `?h=` is invisible from the outside: the origin serves
the current file whatever the query string says, so the page looks right to
whoever checks it. The damage is at the edge. `/css/*` and `/www/*` are
`immutable, max-age=31536000`, so the CDN and the browser pin ONE body per
key for a year. A returning visitor who cached the old key keeps the old
stylesheet until 2027, and a page on the wrong key never shares the warm
entry its 4,000 siblings use.

The tools case also has a mechanism behind it, which is why a check and not
just a fix was needed. Repo rule 3 says `git checkout -- tools/` before every
commit, because a sweep once wiped a calculator. `build.py` restamps the CSS
hash into `tools/` on every build. The rule therefore discards the restamp
every single time, and the keys refreeze the moment `css/main.css` changes
again. Nothing on disk looks wrong afterwards: `git status` is clean, the
pages render, the hash is a plausible 8 hex characters. Only a comparison
against the file's real content hash can see it.

WHAT IT CHECKS
--------------
  BROKEN     a page references a local asset that is not on disk -> a real 404
  STALE      a content-hash key != the file's hash, on an immutable asset
  MALFORMED  a `?h=` that is not 8 lowercase hex characters
  SPLIT      one asset carries more than one distinct key across served pages
  POISONED   a page references a key this repo has recorded as burned

Severity follows the CACHE CLASS, not the kind of defect, because the cache
class is what decides whether a wrong key costs a year or ten minutes:

  immutable   `/css/*`, `/www/*`         a wrong key pins an old body for a
                                         year. BLOCKING.
  short       the nav assets with a       the file is edited in place and the
              `! Cache-Control` detach    key is frozen; a split costs a
                                         duplicate edge entry on a 600s TTL.
                                         ADVISORY, and never fix it by
                                         bumping - that is the one thing the
                                         frozen list forbids.
  revalidate  everything else, e.g.       no Cache-Control rule, so Pages
              `/tools/lib/*`              serves must-revalidate and the
                                         browser re-asks every time. A stale
                                         key here is noise, not a bug.
                                         ADVISORY.

NOTHING IS HARDCODED THAT THE REPO ALREADY DECIDES
--------------------------------------------------
Three facts this check needs are already written down somewhere else, and a
second copy of any of them would drift:

  the hash rule      imported from `_build/build.py::file_content_hash`, the
                     one function that stamps keys. If it changes how it
                     hashes (it collapsed CRLF in November for exactly this
                     reason) the check follows for free.
  what is served     derived from `functions/_middleware.ts` BLOCK_DIRS and
                     BLOCK_FILES, the regexes that actually 404 source paths,
                     plus `git ls-files`: an untracked page never reaches
                     Cloudflare at all. That is why `_mocks/` and `Scripts/`
                     snapshots, which hold hundreds of ancient keys, do not
                     pollute the report, and why `mocks/` (no underscore,
                     tracked, NOT in BLOCK_DIRS) does.
  the cache class    parsed out of `_headers`, including the `! Cache-Control`
                     detach lines that move an asset onto the short list.

THE FALSE-CLEAN TRAP
--------------------
The most dangerous outcome of a check like this is a pass it did not earn. A
regex that matches nothing prints exactly what a clean repo prints. During
the November audit a verification anchored on `/www/` silently returned zero
for 2,000 root pages, which write `www/...` with no leading slash, and the
empty result read as success. So this script refuses to report clean unless
it found at least MIN_PAGES served pages and MIN_REFS references, and says so
loudly when it does not.

USAGE
-----
  python Scripts/check_asset_keys.py              # report, human readable
  python Scripts/check_asset_keys.py --json       # machine readable
  python Scripts/check_asset_keys.py --scope tools   # one directory
  python Scripts/check_asset_keys.py --fix        # repair BLOCKING hash keys

`--fix` touches only what is mechanically derivable: a `?h=` (or a hash-shaped
`?v=`) on an immutable asset, replaced with that file's real content hash. It
never invents or bumps a `?v=` version, because choosing one is policy: the
frozen keys must not move, and a higher number may be a key that is already
burned at the edge. Splits and version drift are reported for the owner.

EXIT CODES
----------
  0  clean, or advisory findings only
  1  at least one BLOCKING finding
  2  the check could not trust itself (scan too small, or a source it reads
     could not be parsed)
"""
import argparse
import json
import os
import posixpath
import re
import subprocess
import sys
from collections import defaultdict

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, os.path.join(REPO_ROOT, '_build'))

try:
    from build import file_content_hash
except Exception as exc:  # pragma: no cover
    print(f"FATAL: cannot import file_content_hash from _build/build.py: {exc}")
    print("       That function is the only writer of a ?h= key. Without it this")
    print("       check would need its own copy of the hash rule, which would drift.")
    sys.exit(2)

# A scan smaller than this is a broken scan, not a clean repo. Both floors are
# well under the real figures (2,300+ served pages, 26,000+ references) so a
# genuine shrink in the site would have to be catastrophic to trip them.
MIN_PAGES = 500
MIN_REFS = 5000

# Keys recorded as burned at the Cloudflare edge: the CDN holds a wrong or
# broken body under them for a year, so nothing may reference them again. This
# list is hand-maintained on purpose. A poisoned key is a fact about the edge,
# not about this repo, and nothing on disk can reveal it.
POISONED = {
    'www/dashboard.js': ['9'],    # live key is v=10 (project_dashboard_b6)
    'www/practice-nav.js': ['16'],  # live key is v=17 (project_practice_v2)
}

# Anything local, in any directory, referenced with any query key. Deliberately
# not anchored on /www/ or /css/: that anchoring is what produced a false clean
# in the November audit. The negative lookahead drops schemes, protocol-relative
# URLs, data URIs and fragments, so a GitHub avatar at ?v=4 is not mistaken for
# one of our assets.
# Matched against raw BYTES, never decoded text. 2,370 served pages are 644 MB
# and the UTF-8 decode of that costs more than everything else this script
# does put together; a bytes pattern over an ASCII-only attribute needs no
# decode at all. Cold run is about 70 seconds (all disk), warm about 5.
REF_RE = re.compile(
    rb'(?:src|href)\s*=\s*"'
    rb'(?!https?:|//|data:|mailto:|#)'
    rb'(/?[A-Za-z0-9._][A-Za-z0-9._/-]*\.(?:js|mjs|css))'
    rb'\?([A-Za-z]+)=([A-Za-z0-9._-]+)"'
)

HASH_RE = re.compile(r'^[0-9a-f]{8}$')


# ---------------------------------------------------------------------------
# What the site actually serves
# ---------------------------------------------------------------------------

def tracked_pages():
    """Every .html git knows about. An untracked page is never deployed."""
    out = subprocess.run(
        ['git', 'ls-files', '-z', '--', '*.html'],
        cwd=REPO_ROOT, capture_output=True, check=True,
    ).stdout.decode('utf-8', 'replace')
    return [p for p in out.split('\0') if p]


def middleware_blocklist():
    """Lift BLOCK_DIRS and BLOCK_FILES straight out of the middleware.

    These are the regexes that actually return 404 in production, so reading
    them is the only way to be sure the check and the edge agree on what is
    served. They are JavaScript literals, but for these two patterns the only
    thing Python needs is the escaped forward slashes unescaped.
    """
    path = os.path.join(REPO_ROOT, 'functions', '_middleware.ts')
    src = open(path, encoding='utf-8').read()
    out = []
    for name in ('BLOCK_DIRS', 'BLOCK_FILES'):
        m = re.search(rf'const\s+{name}\s*=\s*/(.+?)/i\s*;', src)
        if not m:
            raise RuntimeError(
                f"{name} not found in functions/_middleware.ts. The middleware "
                "decides what is served; guessing instead would let this check "
                "pass on pages production 404s, or fail on pages it does not."
            )
        out.append(re.compile(m.group(1).replace(r'\/', '/'), re.IGNORECASE))
    return out


def served_pages(scope=None):
    block_dirs, block_files = middleware_blocklist()
    pages = []
    for rel in tracked_pages():
        url = '/' + rel
        if block_dirs.search(url) or block_files.search(url):
            continue
        if scope and not rel.replace('\\', '/').startswith(scope.rstrip('/') + '/'):
            continue
        pages.append(rel)
    return pages


# ---------------------------------------------------------------------------
# What the edge does with each asset
# ---------------------------------------------------------------------------

def cache_classes():
    """Parse _headers into {path_pattern: class} where class is one of
    immutable / short / revalidate.

    Pages applies every matching rule and MERGES them, which is why the nav
    assets each carry a `! Cache-Control` detach line: without it their 600s
    rule would be merged with /www/*'s immutable header rather than replace
    it. So an exact-path rule that detaches wins over the glob it sits under.
    """
    path = os.path.join(REPO_ROOT, '_headers')
    rules = []           # [(pattern, cls, detached)]
    current = None
    detached = False
    cc = None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        if not raw[:1].isspace():           # a path pattern, column 0
            if current is not None:
                rules.append((current, classify_cc(cc), detached))
            current, detached, cc = line.strip(), False, None
            continue
        body = line.strip()
        if body == '! Cache-Control':
            detached = True
        elif body.lower().startswith('cache-control:'):
            cc = body.split(':', 1)[1].strip().lower()
    if current is not None:
        rules.append((current, classify_cc(cc), detached))
    if not any(r[0] == '/www/*' for r in rules):
        raise RuntimeError(
            "_headers has no /www/* rule. Either the file moved or the parse "
            "broke; either way every asset would be misclassified as "
            "revalidate and every real finding downgraded to advisory."
        )
    return rules


def classify_cc(cc):
    if not cc:
        return None
    if 'immutable' in cc:
        return 'immutable'
    m = re.search(r'max-age=(\d+)', cc)
    if m and int(m.group(1)) >= 86400:
        return 'immutable'
    if m:
        return 'short'
    return 'revalidate'


def class_for(asset, rules):
    """asset is repo-relative, e.g. 'www/site-nav.css'."""
    url = '/' + asset.replace('\\', '/')
    glob_cls = None
    for pattern, cls, detached in rules:
        if cls is None:
            continue
        if pattern == url and detached:
            return cls                      # the detach line wins outright
        if pattern.endswith('/*') and url.startswith(pattern[:-1]):
            glob_cls = cls
        elif pattern == url and glob_cls is None:
            glob_cls = cls
    return glob_cls or 'revalidate'


# ---------------------------------------------------------------------------
# The scan
# ---------------------------------------------------------------------------

def resolve(ref, page_rel):
    """Turn a reference as written into one repo-relative asset path.

    Three forms are live, and collapsing them is the whole point: a root page
    writes `www/toc.min.js`, a tools page writes `/www/toc.min.js`, and
    about/index.html writes `../css/main.css`. All three name the same file.
    Keyed on the literal text instead, one asset would look like three and no
    split between them would ever be reported - and about/index.html's
    perfectly correct `../` would read as a 404.
    """
    if ref.startswith('/'):
        rel = ref[1:]
    else:
        # git ls-files always reports forward slashes, so page_rel is posix.
        rel = posixpath.join(posixpath.dirname(page_rel), ref)
    return posixpath.normpath(rel)


def scan(pages, progress=False):
    """-> refs[(asset, param, key)] = [(page, literal_ref), ...], and a count."""
    refs = defaultdict(list)
    total = 0
    for i, rel in enumerate(pages):
        if progress and i and i % 500 == 0:
            print(f"  ... {i:,}/{len(pages):,} pages", flush=True)
        try:
            with open(os.path.join(REPO_ROOT, rel), 'rb') as fh:
                blob = fh.read()
        except OSError:
            continue
        for m in REF_RE.finditer(blob):
            literal = m.group(1).decode('ascii')
            key = (resolve(literal, rel), m.group(2).decode('ascii'),
                   m.group(3).decode('ascii'))
            refs[key].append((rel, literal))
            total += 1
    return refs, total


def check(refs, rules):
    findings = []
    real = {}
    keys_per_asset = defaultdict(set)

    for (asset, param, key) in refs:
        keys_per_asset[asset].add((param, key))

    for (asset, param, key), hits in sorted(refs.items()):
        pages = sorted({pg for pg, _ in hits})
        full = os.path.join(REPO_ROOT, asset)
        cls = class_for(asset, rules)
        blocking = (cls == 'immutable')

        if not os.path.exists(full):
            findings.append(dict(
                kind='BROKEN', asset=asset, key=f'{param}={key}', expected=None,
                cls=cls, blocking=True, pages=pages,
                note='the asset is not on disk, so this reference 404s',
            ))
            continue

        if asset not in real:
            real[asset] = file_content_hash(full)

        if key in POISONED.get(asset, []):
            findings.append(dict(
                kind='POISONED', asset=asset, key=f'{param}={key}',
                expected=None, cls=cls, blocking=True, pages=pages,
                note='this key is recorded as burned at the edge',
            ))
            continue

        if param == 'h':
            if not HASH_RE.match(key):
                findings.append(dict(
                    kind='MALFORMED', asset=asset, key=f'h={key}',
                    expected=real[asset], cls=cls, blocking=blocking, pages=pages,
                    fixable=True, hits=hits,
                    note='a ?h= key must be 8 lowercase hex characters',
                ))
            elif key != real[asset]:
                findings.append(dict(
                    kind='STALE', asset=asset, key=f'h={key}',
                    expected=real[asset], cls=cls, blocking=blocking, pages=pages,
                    fixable=True, hits=hits,
                    note='the key does not match the file it points at',
                ))
        elif param == 'v' and HASH_RE.match(key) and key != real[asset]:
            # /tools/lib/*.js stamps a content hash under a ?v= label. Treat it
            # as a hash only when it LOOKS like one, and only report the
            # mismatch: minting a hash into a ?v= slot the owner uses as a
            # version is not this script's call.
            findings.append(dict(
                kind='STALE', asset=asset, key=f'v={key}',
                expected=real[asset], cls=cls, blocking=blocking, pages=pages,
                fixable=blocking, hits=hits,
                note='hash-shaped ?v= key does not match the file',
            ))

    for asset, keys in sorted(keys_per_asset.items()):
        if len(keys) < 2:
            continue
        cls = class_for(asset, rules)
        counts = sorted(
            ((f'{p}={k}', len(refs[(asset, p, k)])) for p, k in keys),
            key=lambda kv: -kv[1],
        )
        findings.append(dict(
            kind='SPLIT', asset=asset,
            key=', '.join(f'{k} ({n})' for k, n in counts),
            expected=counts[0][0], cls=cls,
            blocking=(cls == 'immutable'),
            pages=sorted({pg for pp, kk in keys
                          for pg, _ in refs[(asset, pp, kk)]}),
            note=('pages are split across keys, so the edge holds one body per '
                  'key and the minority never shares the warm entry'),
        ))

    order = {'BROKEN': 0, 'POISONED': 1, 'STALE': 2, 'MALFORMED': 3, 'SPLIT': 4}
    findings.sort(key=lambda f: (not f['blocking'], order[f['kind']], f['asset']))
    return findings


# ---------------------------------------------------------------------------
# Repair (only what is mechanically derivable)
# ---------------------------------------------------------------------------

def fix(findings):
    """Replace a wrong hash key with the file's real hash, byte for byte.

    Scoped to the exact `<asset>?<param>=<oldkey>` string, so nothing else in
    the page can move. Each page's size delta is reported: when old and new
    keys are the same length it must be zero, and that invariant is a stronger
    proof the edit was key-only than reading the diff.
    """
    targets = [f for f in findings
               if f['blocking'] and f.get('fixable') and f.get('expected')]
    if not targets:
        return []
    changed = []
    for f in targets:
        param, old = f['key'].split('=', 1)
        for rel, literal in f['hits']:
            needle = f"{literal}?{param}={old}".encode('utf-8')
            repl = f"{literal}?h={f['expected']}".encode('utf-8')
            full = os.path.join(REPO_ROOT, rel)
            before = open(full, 'rb').read()
            n = before.count(needle)
            if not n:
                continue
            out = before.replace(needle, repl)
            open(full, 'wb').write(out)
            changed.append(dict(page=rel, asset=f['asset'], old=old,
                                new=f['expected'], refs=n,
                                delta=len(out) - len(before)))
    return changed


# ---------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--scope', help='only pages under this directory, e.g. tools')
    ap.add_argument('--fix', action='store_true',
                    help='repair blocking hash keys (never a ?v= version)')
    ap.add_argument('--advisory', action='store_true',
                    help='list advisory findings too (default: summary only)')
    args = ap.parse_args()

    try:
        rules = cache_classes()
        pages = served_pages(args.scope)
    except Exception as exc:
        print(f"FATAL: {exc}")
        return 2

    refs, total = scan(pages, progress=not args.json)
    findings = check(refs, rules)

    trustworthy = True
    if not args.scope and (len(pages) < MIN_PAGES or total < MIN_REFS):
        trustworthy = False
    if args.scope and (not pages or not total):
        trustworthy = False

    changed = fix(findings) if args.fix and trustworthy else []
    if changed:
        refs, total = scan(pages)
        findings = check(refs, rules)

    blocking = [f for f in findings if f['blocking']]
    advisory = [f for f in findings if not f['blocking']]

    if args.json:
        print(json.dumps(dict(
            pages=len(pages), refs=total, assets=len({a for a, _, _ in refs}),
            trustworthy=trustworthy, fixed=changed,
            blocking=blocking, advisory=advisory,
        ), indent=2))
    else:
        print(f"served pages scanned : {len(pages):,}")
        print(f"asset references     : {total:,} across "
              f"{len({a for a, _, _ in refs}):,} distinct assets")
        if not trustworthy:
            print()
            print("NOT TRUSTWORTHY. The scan found too little to be believed: "
                  f"{len(pages)} pages, {total} references.")
            print("A regex that matches nothing prints exactly what a clean "
                  "repo prints, so this is reported as a failure, not a pass.")
            return 2
        if changed:
            print()
            print(f"FIXED {len(changed)} page(s):")
            for c in changed[:10]:
                print(f"  {c['page']}: {c['asset']} {c['old']} -> {c['new']} "
                      f"({c['refs']} ref, {c['delta']:+d} bytes)")
            if len(changed) > 10:
                print(f"  ... and {len(changed) - 10} more")
            deltas = {c['delta'] for c in changed}
            print(f"  byte-size deltas: {sorted(deltas)}  "
                  f"(0 proves the edit was key-only)")
        print()
        if blocking:
            print(f"BLOCKING ({len(blocking)}) - immutable assets, a wrong key "
                  "pins an old body for a year")
            for f in blocking:
                print(f"  {f['kind']:9} {f['asset']}")
                print(f"            key {f['key']}"
                      + (f"   should be {f['expected']}" if f['expected'] else ''))
                print(f"            {len(f['pages'])} page(s), e.g. "
                      f"{', '.join(f['pages'][:3])}")
                print(f"            {f['note']}")
        else:
            print("BLOCKING (0) - every immutable key matches its file")
        print()
        print(f"ADVISORY ({len(advisory)})"
              + ('' if args.advisory else '  (pass --advisory to list)'))
        if args.advisory:
            for f in advisory:
                print(f"  {f['kind']:9} [{f['cls']}] {f['asset']}")
                print(f"            key {f['key']}"
                      + (f"   file is {f['expected']}" if f['expected'] else ''))
                print(f"            {len(f['pages'])} page(s), e.g. "
                      f"{', '.join(f['pages'][:3])}")
        else:
            for kind in ('BROKEN', 'POISONED', 'STALE', 'MALFORMED', 'SPLIT'):
                n = sum(1 for f in advisory if f['kind'] == kind)
                if n:
                    print(f"  {kind:9} {n}")

    if not trustworthy:
        return 2
    return 1 if blocking else 0


if __name__ == '__main__':
    sys.exit(main())
