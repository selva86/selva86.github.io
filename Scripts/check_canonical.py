#!/usr/bin/env python3
"""Check that every canonical file is where AGENTS.md says it is, and nowhere else.

Why this exists
---------------
Three logical things in this workspace existed in more than one place on
2026-12-15: the humanize ledger (the real one plus a dead tracked copy plus
eight worktree forks), both CLAUDE.md files, and four SKILL.md copies across
the skill and plugin caches. Every one was created the same way: a move that
left the original behind, or a vendoring that did not record its source.
Nothing on disk distinguished the canonical copy from the corpse, so the
location had to be remembered, and remembering is what fails across sessions,
across agents, and across a single day.

The fix is to make the documentation the test fixture. This script reads the
`## Where things live` table at the top of AGENTS.md and checks reality
against it. Move a file and the check fails until the table is updated, so the
table cannot quietly go stale.

It scans a fixed handful of directories, never the 42 worktrees: a tracked
file appearing in a worktree is git doing its job, not a duplicate.

    python Scripts/check_canonical.py          report, exit 1 on a problem
    python Scripts/check_canonical.py --quiet  only print problems
"""
import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CHECKOUT = os.path.abspath(os.path.join(HERE, '..'))


def main_checkout(start):
    """The MAIN checkout, even when this file is running from a linked worktree.

    `git rev-parse --git-common-dir` resolves to <main checkout>/.git from any
    worktree, so its parent is the main checkout. Falls back to the current
    one if git cannot be reached.

    Getting this wrong is not academic. The first version resolved everything
    against the checkout it happened to be running in. Inside a worktree that
    had merged master, the worktree's own tracked AGENTS.md and CLAUDE.md were
    then compared against a table that names them under selva86.github.io/,
    did not match, and were reported as stale duplicates. Result: the hook
    refused EVERY commit in every worktree that was up to date, which is
    exactly backwards. The files being there is git working correctly.
    """
    try:
        import subprocess
        common = subprocess.check_output(
            ['git', 'rev-parse', '--git-common-dir'], cwd=start,
            stderr=subprocess.STDOUT).decode('utf-8', 'replace').strip()
        if not os.path.isabs(common):
            common = os.path.join(start, common)
        return os.path.abspath(os.path.dirname(common))
    except Exception:
        return start


REPO = main_checkout(CHECKOUT)
WORKSPACE = os.path.abspath(os.path.join(REPO, '..'))
# Read the table from the checkout we are standing in, so a branch that has
# not merged master yet is judged by the table it actually carries.
TABLE_FILE = os.path.join(CHECKOUT, 'AGENTS.md')
if not os.path.exists(TABLE_FILE):
    TABLE_FILE = os.path.join(REPO, 'AGENTS.md')

# The places a person or an agent would plausibly look for one of these files.
# Deliberately not recursive, and deliberately the MAIN checkout rather than
# whichever worktree we are in: a tracked file appearing in a worktree is git
# doing its job, not a duplicate.
SEARCH_DIRS = [
    WORKSPACE,
    REPO,
    os.path.join(WORKSPACE, '.claude'),
    os.path.join(WORKSPACE, '_build'),
    os.path.join(REPO, '_build'),
    os.path.join(WORKSPACE, '.claude', 'skills', 'humanize-lesson'),
]


def say(s=''):
    try:
        print(s)
    except UnicodeEncodeError:
        print(s.encode('ascii', 'replace').decode('ascii'))


def parse_table(path):
    """Rows of `| thing | canonical path | other copies |` under the heading.

    Returns [(thing, canonical, others_note)]. A canonical ending in `/` is a
    directory: it is checked for existence and skipped by the duplicate scan.
    """
    if not os.path.exists(path):
        return None
    rows, inside = [], False
    for line in io.open(path, encoding='utf-8', errors='replace'):
        if line.startswith('## '):
            inside = line.strip().lower().startswith('## where things live')
            continue
        if not inside or not line.lstrip().startswith('|'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if len(cells) < 3:
            continue
        if cells[0].lower() in ('thing', '---') or set(cells[0]) <= set('- :'):
            continue
        rows.append((cells[0], cells[1].strip('`'), cells[2]))
    return rows


def main():
    quiet = '--quiet' in sys.argv
    rows = parse_table(TABLE_FILE)
    if rows is None:
        say('check_canonical: no AGENTS.md at %s; nothing to check.' % TABLE_FILE)
        return 0
    if not rows:
        say('check_canonical: AGENTS.md has no "## Where things live" table.')
        say('  Add one, or this check protects nothing.')
        return 1

    problems = []
    canonical_paths, canonical_names = set(), {}
    for thing, rel, note in rows:
        full = os.path.normpath(os.path.join(WORKSPACE, rel))
        if rel.endswith('/'):
            if not os.path.isdir(full):
                problems.append('%s: the table says %s, which is not a directory'
                                % (thing, rel))
            continue
        canonical_paths.add(os.path.normcase(full))
        canonical_names.setdefault(os.path.basename(full).lower(), []).append(thing)
        if not os.path.isfile(full):
            problems.append('%s: the table says %s, which does not exist' % (thing, rel))

    # Any file whose basename matches a canonical one, sitting somewhere the
    # table did not put it, in a directory someone would actually look in.
    allow = {t.lower() for _, _, n in rows for t in re.findall(r'`([^`]+)`', n)}
    for d in SEARCH_DIRS:
        if not os.path.isdir(d):
            continue
        for name in os.listdir(d):
            full = os.path.join(d, name)
            if not os.path.isfile(full):
                continue
            if name.lower() not in canonical_names:
                continue
            if os.path.normcase(os.path.abspath(full)) in canonical_paths:
                continue
            if os.path.relpath(full, WORKSPACE).replace('\\', '/').lower() in allow:
                continue
            owner = ', '.join(canonical_names[name.lower()])
            problems.append(
                'duplicate %s at %s\n      the table makes %s canonical; this one is '
                'either stale or undocumented'
                % (name, os.path.relpath(full, WORKSPACE).replace('\\', '/'), owner))

    # Every @import must resolve, or a rules file silently loads nothing.
    for guide in (os.path.join(REPO, 'CLAUDE.md'), os.path.join(WORKSPACE, 'CLAUDE.md')):
        if not os.path.exists(guide):
            continue
        base = os.path.dirname(guide)
        for n, line in enumerate(io.open(guide, encoding='utf-8', errors='replace'), 1):
            m = re.match(r'^@(\S+)\s*$', line)
            if not m:
                continue
            target = os.path.normpath(os.path.join(base, m.group(1)))
            if not os.path.exists(target):
                problems.append(
                    '%s line %d: @%s does not resolve (looked for %s)'
                    % (os.path.relpath(guide, WORKSPACE).replace('\\', '/'),
                       n, m.group(1), target))

    if problems:
        say('')
        say('check_canonical: %d problem(s)' % len(problems))
        for p in problems:
            say('    %s' % p)
        say('')
        say('  Fix the file, or update the "## Where things live" table in')
        say('  AGENTS.md if the move was deliberate. The table is the contract.')
        say('')
        return 1
    if not quiet:
        say('check_canonical: %d canonical path(s), all correct, no duplicates.'
            % len(canonical_paths))
    return 0


if __name__ == '__main__':
    sys.exit(main())
