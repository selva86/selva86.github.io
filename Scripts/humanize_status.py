#!/usr/bin/env python3
"""humanize_status.py - the permanent record of which lessons have had their
prose rewritten by the humanize-lesson skill, and how many times.

The ledger is `_build/humanize-ledger.json`, committed to this repo beside
`post-dates.json` and `verified.json`. It is in the repo on purpose: a branch
that is never merged drifts and eventually gets deleted, while a tracked file on
master reaches every future clone and every future session for free.

The humanize pass is the one content pass with no artifact of its own. A written
lesson leaves a plan, a review verdict and a build log. A prose rewrite leaves a
better lesson and nothing else, so without this file there is no way to tell a
rewritten lesson from one that was simply written well, and no way to tell a
lesson rewritten once from one rewritten three times under three different rule
sets. That matters because the skill's rules are still being tuned: the only way
to judge a rule change is to know which version produced which lesson.

Read it:

  python Scripts/humanize_status.py                  # the table, every lesson
  python Scripts/humanize_status.py --course pds-    # one track
  python Scripts/humanize_status.py --todo           # lessons never run
  python Scripts/humanize_status.py --slug <slug>    # one lesson, full history

Write it (what `.claude/skills/humanize-lesson/run.py` calls; a run records
itself, so nothing depends on anyone remembering to):

  python Scripts/humanize_status.py --record <entry.json>

`--words <file.md>` prints the prose word count this file uses as its length
measure, which is useful on its own when judging a rewrite.
"""
import argparse
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..'))
# ONE ledger for the whole site, kept OUTSIDE this repo at workspace level.
#
# It used to be `<repo>/_build/humanize-ledger.json`, tracked in git. This repo
# has 42 worktrees, so a tracked file is not one record but one per branch: on
# 2026-12-15 there were eight copies holding 24 to 120 lessons each, diverged,
# conflicting on every merge, and each invisible to the others. The 143 KB copy
# below is the union of all eight.
#
# `run.py` passes --ledger explicitly on every call, so writes are correct even
# from a worktree still carrying an older copy of this file. This default is
# what a human or an agent gets when they just read the status.
WORKSPACE_LEDGER = os.path.abspath(
    os.path.join(REPO, '..', '_build', 'humanize-ledger.json'))
LEDGER = (os.environ.get('HUMANIZE_LEDGER')
          or (WORKSPACE_LEDGER if os.path.exists(WORKSPACE_LEDGER)
              else os.path.join(REPO, '_build', 'humanize-ledger.json')))

DOC = ('Which lessons the humanize-lesson skill has rewritten, how many times, '
       'and under which version of its rules. Written by '
       'Scripts/humanize_status.py --record, called by '
       '.claude/skills/humanize-lesson/run.py. Read it with '
       '`python Scripts/humanize_status.py`.')


def say(s=''):
    """A Windows console is cp1252 and a lesson slug is ASCII, but a finding
    quoted out of a lesson is not always, and one stray character should not
    kill a report."""
    print(str(s).encode('ascii', 'replace').decode('ascii'), flush=True)


# ---------------------------------------------------------------- the ledger

def load(path=None):
    p = path or LEDGER
    if not os.path.exists(p):
        return {'_meta': {'doc': DOC, 'skill': '.claude/skills/humanize-lesson/SKILL.md',
                          'versions': {}}}
    d = json.load(io.open(p, encoding='utf-8'))
    d.setdefault('_meta', {}).setdefault('versions', {})
    d['_meta']['doc'] = DOC
    return d


def save(d, path=None):
    p = path or LEDGER
    # Sort so a commit diff shows the lesson that changed, not a reshuffle.
    meta = d.pop('_meta', {})
    out = {'_meta': meta}
    for k in sorted(d):
        out[k] = d[k]
    d['_meta'] = meta
    io.open(p, 'w', encoding='utf-8', newline='\n').write(
        json.dumps(out, indent=1, sort_keys=False, ensure_ascii=False) + '\n')
    return p


def record(entry, path=None):
    """Append one run to one lesson's history. `entry` carries `slug` plus any of
    date, skill_md5, skill_label, model, effort, worker_s, gate, words_before,
    words_after, published, commit, findings, note."""
    d = load(path)
    slug = entry.pop('slug')
    findings = entry.pop('findings', None)
    label = entry.pop('skill_label', None)
    if label and entry.get('skill_md5'):
        d['_meta']['versions'][entry['skill_md5']] = label
    row = d.setdefault(slug, {'runs': 0, 'history': [], 'findings': []})
    row['history'].append(entry)
    row['runs'] = len(row['history'])
    if findings:
        for f in findings:
            if f not in row['findings']:
                row['findings'].append(f)
    save(d, path)
    return row


# ------------------------------------------------------------ prose measuring

def prose_words(md_path):
    """Count only what a reader reads as sentences.

    Bytes are a poor length measure for a lesson: a numbered list adds markers
    and newlines without adding prose, so a rewrite can grow in bytes while the
    reader actually reads fewer words. Frontmatter, headings, step markers, code
    fences, `#>` output, tables and `::` directive lines are all excluded, since
    the humanize pass may not touch any of them.
    """
    md = io.open(md_path, encoding='utf-8', errors='replace').read()
    md = md.replace('\r\n', '\n')
    if md.startswith('---'):
        parts = md.split('\n---', 1)
        md = parts[1].split('\n', 1)[1] if len(parts) > 1 and '\n' in parts[1] else md
    n, fence = 0, False
    for ln in md.split('\n'):
        s = ln.strip()
        if s.startswith('```'):
            fence = not fence
            continue
        if fence or not s:
            continue
        if s[0] in '#|' or s.startswith('::') or s.startswith('==='):
            continue
        n += len(s.split())
    return n


# ------------------------------------------------------------------ reporting

def course_of(slug):
    p = os.path.join(REPO, 'lessons', slug + '.md')
    if not os.path.exists(p):
        return '?'
    for ln in io.open(p, encoding='utf-8', errors='replace').read().split('\n')[:40]:
        m = re.match(r'^course_id:\s*"?([^"\s]+)"?', ln)
        if m:
            return m.group(1)
    return '?'


def all_slugs(course=None):
    out = []
    d = os.path.join(REPO, 'lessons')
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if not f.endswith('.md'):
            continue
        s = f[:-3]
        c = course_of(s)
        if course and not c.startswith(course):
            continue
        out.append((c, s))
    return out


def table(d, rows):
    say('%-13s %-52s %4s  %-10s  %-7s  %s'
        % ('course', 'lesson', 'runs', 'last run', 'words', 'skill version'))
    say('-' * 118)
    for c, s in rows:
        r = d.get(s)
        if not r:
            say('%-13s %-52s %4d  %-10s  %-7s  %s' % (c, s[:52], 0, '-', '-', '-'))
            continue
        # Show the run whose text is LIVE, not simply the most recent one. Once
        # a lesson is run twice and the better rewrite ships, the newest run is
        # often the one that was discarded, and reporting its numbers beside
        # "not published" describes the lesson backwards.
        live = [x for x in r['history'] if x.get('published')]
        h = live[-1] if live else r['history'][-1]
        w = ('%+d' % (h['words_after'] - h['words_before'])
             if h.get('words_after') is not None and h.get('words_before') is not None
             else '-')
        ver = d['_meta']['versions'].get(h.get('skill_md5', ''), h.get('skill_md5', '-')[:8])
        flag = '' if h.get('published') else '  (not published)'
        say('%-13s %-52s %4d  %-10s  %-7s  %s%s'
            % (c, s[:52], r['runs'], h.get('date', '?'), w, ver, flag))
    done = [s for _, s in rows if s in d]
    say('-' * 118)
    say('%d of %d lessons rewritten; %d total runs'
        % (len(done), len(rows), sum(d[s]['runs'] for s in done)))
    nf = [(s, d[s]['findings']) for s in done if d[s].get('findings')]
    if nf:
        say('\n%d lesson(s) carry content findings a prose pass could not fix:' % len(nf))
        for s, fs in nf:
            say('  %s' % s)
            for f in fs:
                say('      - %s' % f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ledger', default=LEDGER)
    ap.add_argument('--course', help='prefix, e.g. pds- or res-')
    ap.add_argument('--slug', help='one lesson, full history')
    ap.add_argument('--todo', action='store_true', help='only lessons never run')
    ap.add_argument('--record', help='path to a JSON entry to append')
    ap.add_argument('--add-findings', dest='add_findings',
                    help='path to {"slug": ..., "findings": [...]}: appends content '
                         'findings to a lesson without counting another run')
    ap.add_argument('--publish-run', dest='publish_run', nargs=2,
                    metavar=('SLUG', 'N'),
                    help='mark run N (1-based) as the one whose text is live, and '
                         'every other run of that lesson as not published. Use when '
                         'a lesson is run more than once and the better rewrite is '
                         'the one that ships.')
    ap.add_argument('--words', help='print the prose word count of a lesson .md')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    if a.words:
        say(prose_words(a.words))
        return 0

    if a.record:
        entry = json.load(io.open(a.record, encoding='utf-8'))
        slug = entry.get('slug', '?')   # record() consumes it, so read it first
        row = record(entry, a.ledger)
        say('ledger: %s now has %d run(s)' % (slug, row['runs']))
        return 0

    if a.publish_run:
        # Running a lesson twice and shipping the better rewrite is the normal
        # case, not an exception: the model does not produce the same quality
        # twice from the same instructions. Exactly one run of a lesson can be
        # the live one, so setting it has to clear the others.
        slug, n = a.publish_run[0], int(a.publish_run[1])
        d = load(a.ledger)
        row = d.get(slug)
        if not row:
            say('%s: never run' % slug)
            return 1
        if not 1 <= n <= len(row['history']):
            say('%s has %d run(s); %d is out of range' % (slug, len(row['history']), n))
            return 1
        for i, h in enumerate(row['history'], 1):
            h['published'] = (i == n)
        save(d, a.ledger)
        h = row['history'][n - 1]
        say('%s: run %d of %d is now the live one (%s, %s->%s words, archive %s)'
            % (slug, n, len(row['history']), h.get('date', '?'),
               h.get('words_before', '?'), h.get('words_after', '?'),
               h.get('archive', '?')))
        return 0

    if a.add_findings:
        # A worker's report is the only place the content bugs a prose pass
        # cannot fix are written down, and worker.log is gitignored output. They
        # belong here, where check-lesson will find them, and adding one is not
        # another run.
        spec = json.load(io.open(a.add_findings, encoding='utf-8'))
        d = load(a.ledger)
        row = d.setdefault(spec['slug'], {'runs': 0, 'history': [], 'findings': []})
        added = 0
        for f in spec.get('findings', []):
            if f not in row['findings']:
                row['findings'].append(f)
                added += 1
        save(d, a.ledger)
        say('%s: %d finding(s) added, %d on record'
            % (spec['slug'], added, len(row['findings'])))
        return 0

    d = load(a.ledger)

    if a.slug:
        r = d.get(a.slug)
        if not r:
            say('%s: never run' % a.slug)
            return 0
        say('%s   %d run(s)' % (a.slug, r['runs']))
        for i, h in enumerate(r['history'], 1):
            ver = d['_meta']['versions'].get(h.get('skill_md5', ''), '?')
            say('  %d. %s  %s  gate=%s  %s->%s words  %ds  %s'
                % (i, h.get('date', '?'), ver, h.get('gate', '?'),
                   h.get('words_before', '?'), h.get('words_after', '?'),
                   h.get('worker_s', 0),
                   ('published ' + str(h.get('commit') or '')) if h.get('published')
                   else 'dry run'))
        for f in r.get('findings', []):
            say('  finding: %s' % f)
        return 0

    rows = all_slugs(a.course)
    if a.todo:
        rows = [(c, s) for c, s in rows if s not in d]
    if a.json:
        say(json.dumps({s: d.get(s, {'runs': 0}) for _, s in rows}, indent=1))
        return 0
    table(d, rows)
    return 0


if __name__ == '__main__':
    sys.exit(main())
