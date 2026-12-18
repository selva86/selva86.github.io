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
import socket
import sys
import time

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

# Claims: who is humanizing what RIGHT NOW. The ledger records runs that
# finished, which cannot answer "is someone already on this lesson?" or "what
# did the run that never came back die doing?". Two agents and 42 worktrees
# make both questions routine, so the claim file sits beside the ledger.
CLAIMS_FILE = os.environ.get('HUMANIZE_CLAIMS') or os.path.abspath(
    os.path.join(REPO, '..', '_build', 'humanize-claims.json'))


def load_claims():
    """(live, stale) claims. Prefers the workspace skill's own liveness test,
    which asks the OS whether the pid is still running; falls back to heartbeat
    age alone when this repo is checked out somewhere the skill is not."""
    try:
        with io.open(CLAIMS_FILE, encoding='utf-8') as f:
            d = json.load(f)
    except (IOError, OSError, ValueError):
        return [], []
    if not isinstance(d, dict):
        return [], []
    is_stale = None
    skill = os.path.abspath(os.path.join(
        REPO, '..', '.claude', 'skills', 'humanize-lesson'))
    if os.path.isdir(skill):
        try:
            sys.path.insert(0, skill)
            import claims as C
            is_stale = C.is_stale
        except ImportError:
            pass
    if is_stale is None:
        def is_stale(row):
            return (time.time() - float(row.get('heartbeat') or 0)) > 5400
    live, stale = [], []
    for slug, row in sorted(d.items()):
        if slug == '_last' or not isinstance(row, dict) or 'pid' not in row:
            continue
        (stale if is_stale(row) else live).append(row)
    return live, stale


def show_claims(live, stale, header=True):
    if header and (live or stale):
        say('')
    for row in live:
        say('IN FLIGHT  %-40s %s/%s  stage=%s  pid=%s  since %s'
            % (row.get('slug', '?'), row.get('engine', '?'),
               row.get('model', '?'), row.get('stage', '?'),
               row.get('pid', '?'), row.get('started', '?')))
        say('           worktree %s' % row.get('worktree', '?'))
    for row in stale:
        say('DIED       %-40s %s/%s  died at stage=%s  pid=%s  started %s'
            % (row.get('slug', '?'), row.get('engine', '?'),
               row.get('model', '?'), row.get('stage', '?'),
               row.get('pid', '?'), row.get('started', '?')))
        say('           worktree %s' % row.get('worktree', '?'))
    if stale:
        say('')
        say('A DIED row means a run never released its claim: the process is gone.')
        say('The stage names what it did not come back from. Check that lesson in')
        say('git before re-running it, then clear with --drop-claim <slug>.')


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


class LedgerLock(object):
    """Serialize read-modify-write on the ledger across processes.

    The atomic write added earlier stops a CRASH from truncating the file. It
    does nothing about two writers: load() then save() is read-modify-write,
    so if Claude and Antigravity both do it in the same window the second
    silently discards the first's entry. With two agents running batches over
    100+ lessons that is a matter of time, not luck.

    O_CREAT|O_EXCL rather than msvcrt or fcntl so one implementation covers
    every platform this runs on. The lock records its pid, and a lock whose
    process is gone, or that is simply older than TTL, is broken rather than
    waited on: a stuck lock must never be able to stop the ledger being
    written, because losing the record is worse than racing for it.
    """
    TTL = 120.0          # no legitimate holder keeps it for two minutes
    WAIT = 30.0          # how long to wait before breaking a live-looking lock

    def __init__(self, ledger):
        self.path = ledger + '.lock'
        self.fd = None

    def _holder(self):
        try:
            with io.open(self.path, encoding='utf-8') as f:
                return json.loads(f.read() or '{}')
        except (IOError, OSError, ValueError):
            return {}

    def _dead(self, info):
        if not info:
            return True
        if (time.time() - float(info.get('at') or 0)) > self.TTL:
            return True
        if info.get('host') != socket.gethostname():
            return False        # another machine: age is all we can judge by
        pid = info.get('pid')
        if not pid:
            return True
        if os.name == 'nt':
            import ctypes
            h = ctypes.windll.kernel32.OpenProcess(0x1000, False, int(pid))
            if not h:
                return True
            code = ctypes.c_ulong()
            ctypes.windll.kernel32.GetExitCodeProcess(h, ctypes.byref(code))
            ctypes.windll.kernel32.CloseHandle(h)
            return code.value != 259
        try:
            os.kill(int(pid), 0)
        except OSError:
            return True
        return False

    def __enter__(self):
        deadline = time.time() + self.WAIT
        while True:
            try:
                self.fd = os.open(self.path,
                                  os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                os.write(self.fd, json.dumps({
                    'pid': os.getpid(), 'host': socket.gethostname(),
                    'at': time.time()}).encode('utf-8'))
                return self
            except OSError:
                info = self._holder()
                if self._dead(info) or time.time() > deadline:
                    try:
                        os.remove(self.path)
                    except OSError:
                        pass
                    continue
                time.sleep(0.2)

    def __exit__(self, *exc):
        if self.fd is not None:
            try:
                os.close(self.fd)
            except OSError:
                pass
        try:
            os.remove(self.path)
        except OSError:
            pass
        return False


def snapshot(p):
    """Keep one dated copy of the ledger per day, and prune to a fortnight.

    This file is the ONLY record of every humanize run on the site, it lives
    outside every git repo here by design (42 worktrees made a tracked copy
    into eight conflicting ones), and until 2026-12-15 it had no backup of any
    kind. One bad write and 250 runs across 121 lessons are gone, with the
    archives they index left as 2,160 orphaned files.

    One a day, not one per write: a snapshot per run would be 250 copies of a
    140 KB file, and the loss this protects against is a bad day, not a bad
    second. Fourteen days of 140 KB is 2 MB, which is nothing against what it
    buys."""
    if not os.path.exists(p):
        return
    d = os.path.join(os.path.dirname(p), 'ledger-backups')
    try:
        if not os.path.isdir(d):
            os.makedirs(d)
        stamp = time.strftime('%Y%m%d')
        dest = os.path.join(d, '%s.%s.json' % (
            os.path.basename(p)[:-5] if p.endswith('.json')
            else os.path.basename(p), stamp))
        if not os.path.exists(dest):
            import shutil
            shutil.copyfile(p, dest)
        keep = sorted(f for f in os.listdir(d) if f.endswith('.json'))
        for f in keep[:-14]:
            os.remove(os.path.join(d, f))
    except (IOError, OSError):
        # A backup that cannot be written must never stop the real write. Say
        # nothing: this runs inside every record() call and a warning here
        # would print on every single run.
        pass


def save(d, path=None):
    p = path or LEDGER
    snapshot(p)
    # Sort so a commit diff shows the lesson that changed, not a reshuffle.
    meta = d.pop('_meta', {})
    out = {'_meta': meta}
    for k in sorted(d):
        out[k] = d[k]
    d['_meta'] = meta
    body = json.dumps(out, indent=1, sort_keys=False, ensure_ascii=False) + '\n'
    # Write through a temp file and rename. The previous version opened the
    # real path with 'w', which truncates it before a single byte is written,
    # so a process killed mid-write left a half JSON file and no way back.
    tmp = p + '.tmp.%d' % os.getpid()
    io.open(tmp, 'w', encoding='utf-8', newline='\n').write(body)
    os.replace(tmp, p)
    return p


def ledger_row(d, slug):
    """Get or create one lesson's row, with every key the rest of this script
    assumes is present.

    setdefault alone is NOT enough, and that was a real bug. It supplies the
    default only when the SLUG is absent, so a row written before `findings`
    existed kept its old shape forever and `row['findings']` raised KeyError on
    it. Measured 2026-12-18: 118 of the 129 rows in the merged ledger had no
    `findings` key, so --add-findings crashed on every already-known lesson,
    which is every lesson a humanize run has ever touched. run.py calls it
    after each pass, so each crash silently dropped the content defects a
    worker had just reported. Normalise here, in one place, rather than at
    four call sites that each have to remember."""
    row = d.setdefault(slug, {'runs': 0, 'history': [], 'findings': []})
    row.setdefault('history', [])
    row.setdefault('findings', [])
    row.setdefault('findings_resolved', [])
    row.setdefault('runs', len(row['history']))
    return row


def record(entry, path=None):
    """Append one run to one lesson's history. `entry` carries `slug` plus any of
    date, skill_md5, skill_label, model, effort, worker_s, gate, words_before,
    words_after, published, commit, findings, note."""
    # The whole read-modify-write under one lock. Without it a second writer
    # that loaded before this save() will write back a copy of the ledger that
    # never had this run in it.
    with LedgerLock(path or LEDGER):
        d = load(path)
        slug = entry.pop('slug')
        findings = entry.pop('findings', None)
        label = entry.pop('skill_label', None)
        if label and entry.get('skill_md5'):
            d['_meta']['versions'][entry['skill_md5']] = label
        row = ledger_row(d, slug)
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
    return sum(len(ln.split()) for ln in prose_lines(md_path))


STAGES = ('unstarted', 'in_progress', 'rewritten_dry', 'failed_gate',
          'built_staged', 'branch_pushed', 'live_on_master')

STAGE_DOC = {
    'unstarted': 'never run, or no run of it is the live one',
    'in_progress': 'a run holds it right now, or died holding it',
    'rewritten_dry': 'a candidate passed the checks; not published',
    'failed_gate': 'the last attempt was refused by a gate',
    'built_staged': 'verified and built, staged but not committed',
    'branch_pushed': 'committed and pushed to a branch, awaiting a merge',
    'live_on_master': 'merged to master and therefore in production',
}


def set_stage(slug, stage, path=None, **extra):
    """Record a lesson's coarse stage in the ledger.

    The ledger records OUTCOMES: every run is written at a terminal point, so
    a run killed mid-pass writes nothing and the lesson reads as never
    attempted. The claim file carries the fine-grained live stage but is
    deleted on release, so nothing durable said where a lesson had got to.

    The division is deliberate. This field is coarse and durable; the claim is
    fine and ephemeral. A lesson left at in_progress with no live claim is a
    run that died, and --claims names the exact step it died on.
    """
    if stage not in STAGES:
        raise ValueError('unknown stage %r, expected one of %s'
                         % (stage, ', '.join(STAGES)))
    with LedgerLock(path or LEDGER):
        d = load(path)
        row = d.setdefault(slug, {'runs': 0, 'history': [], 'findings': []})
        row['stage'] = stage
        for k, v in extra.items():
            if v is not None:
                row[k] = v
        save(d, path)
    return stage


def derive_stage(row):
    """The stage of a lesson that predates the field, read off its history.

    120 lessons and 257 runs exist from before this field, so without this
    every one of them would read as `unstarted` and a track batch would queue
    the lot.
    """
    if not row:
        return 'unstarted'
    if row.get('stage'):
        return row['stage']
    hist = row.get('history') or []
    if not hist:
        return 'unstarted'
    if any(h.get('published') for h in hist):
        # Published meant "some branch has this text", which is exactly what
        # branch_pushed means now. It does NOT mean live: see --sync-master.
        return 'branch_pushed'
    last = hist[-1]
    if 'FAIL' in str(last.get('gate', '')):
        return 'failed_gate'
    return 'rewritten_dry'


def profile_publishable(standard):
    """Is a run made under this profile allowed to be the live one?

    `publishable: false` governed exactly one door until 2026-12-15:
    `run.py --publish` refused it, and `--publish-run` here never looked at the
    profile at all. So a review-only rewrite reached a branch by being dry-run,
    committed by hand, and flipped with this flag. Both doors now ask.

    Unknown or missing profile means yes. A ledger carries 250 runs made before
    profiles existed, and refusing those would break every historic correction.
    The check is for the profiles that are on disk and marked, not a whitelist.
    """
    if not standard:
        return True
    skill = os.path.abspath(os.path.join(
        REPO, '..', '.claude', 'skills', 'humanize-lesson'))
    f = os.path.join(skill, 'profiles', standard + '.json')
    if not os.path.isfile(f):
        return True
    try:
        with io.open(f, encoding='utf-8') as fh:
            return bool(json.load(fh).get('publishable', True))
    except (ValueError, OSError):
        return True


def prose_lines(md_path):
    """The reader-visible sentence lines of a lesson, in order.

    Factored out of prose_words so that --verify can compare the PROSE of a
    published run with the prose on disk. Comparing whole files was the first
    attempt and it was useless: 63 of 116 lessons came back as mismatched, and
    the entire difference on the one checked by hand was a later gating sweep
    flipping `lesson_access: "pro"` to `"free"`. A humanize pass may not touch
    frontmatter, so frontmatter must not decide whether its rewrite shipped."""
    md = io.open(md_path, encoding='utf-8', errors='replace').read()
    md = md.replace('\r\n', '\n')
    if md.startswith('---'):
        parts = md.split('\n---', 1)
        md = parts[1].split('\n', 1)[1] if len(parts) > 1 and '\n' in parts[1] else md
    out, fence = [], False
    for ln in md.split('\n'):
        t = ln.strip()
        if t.startswith('```'):
            fence = not fence
            continue
        if fence or not t:
            continue
        if t[0] in '#|' or t.startswith('::') or t.startswith('==='):
            continue
        out.append(t)
    return out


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


def verify(d):
    """Does the ledger agree with this tree?

    `published: true` is a claim, not evidence. It has been wrong at least
    once: a run marked false was live on master and a run marked true was not.
    The archive makes the claim checkable, because every run keeps the exact
    text it produced, so the published run's .after.md either matches the
    lesson on disk or it does not.

    This checks THIS tree, which is the honest scope. A mismatch on a worktree
    that is simply on another branch is expected and is reported as such, not
    as an error."""
    skill = os.path.abspath(os.path.join(
        REPO, '..', '.claude', 'skills', 'humanize-lesson'))
    agree = differ = missing = norun = 0
    bad = []
    for slug in sorted(k for k in d if k != '_meta'):
        hist = d[slug].get('history', [])
        pub = [h for h in hist if h.get('published')]
        if not pub:
            norun += 1
            continue
        h = pub[-1]
        arc = h.get('archive')
        after = os.path.join(skill, (arc or '').replace('/', os.sep) + '.after.md')
        live = os.path.join(REPO, 'lessons', slug + '.md')
        if not arc or not os.path.exists(after) or not os.path.exists(live):
            missing += 1
            continue
        # Prose only. Frontmatter is swept by other jobs (the gating rule
        # alone has moved lesson_access on dozens of these files since), and a
        # humanize pass may not touch it, so it cannot be evidence either way.
        if prose_lines(after) == prose_lines(live):
            agree += 1
        else:
            differ += 1
            bad.append((slug, h))
    say('ledger vs %s' % REPO)
    say('  %4d lessons: the published run matches the lesson on disk' % agree)
    say('  %4d lessons: marked published but the text on disk is different' % differ)
    say('  %4d lessons: archive or lesson file not on this branch' % missing)
    say('  %4d lessons: no run marked published' % norun)
    if bad:
        # Group by the branch the run was made on. Nearly every mismatch has
        # the same cause (a branch that was never merged here), and a list of
        # 52 slugs hides that while one line per branch shows it.
        by_branch = {}
        for slug, h in bad:
            by_branch.setdefault(h.get('branch') or '(unrecorded)', []).append(slug)
        here = _branch_here()
        say('')
        say('Marked published, but this tree (%s) holds different prose:' % here)
        for br in sorted(by_branch, key=lambda b: -len(by_branch[b])):
            merged = _is_merged(br) if br != '(unrecorded)' else None
            note = {True: 'merged here', False: 'NOT MERGED HERE',
                    None: 'cannot tell'}[merged]
            say('  %4d lesson(s) humanized on %-24s %s'
                % (len(by_branch[br]), br, note))
        # For a MERGED branch the mismatch needs a second question, because
        # "merged but different" has an innocent cause that looks identical to
        # a wrong flag: a later commit edited the prose on purpose. The first
        # one checked by hand was "Fix nine content defects found during the
        # humanize review", landing after the humanize commit. Asking git for
        # the last commit on the file separates the two in one call.
        edited, unexplained = [], []
        for br in by_branch:
            if _is_merged(br) is not True:
                continue
            for slug in by_branch[br]:
                subj = _last_commit_subject(slug)
                if subj and not subj.lower().startswith('humanize'):
                    edited.append((slug, subj))
                else:
                    unexplained.append((slug, br, subj))
        if edited:
            say('')
            say('Edited after the humanize landed, so the difference is expected:')
            for slug, subj in sorted(edited)[:12]:
                say('    %-46s last commit: %s' % (slug, subj[:44]))
            if len(edited) > 12:
                say('    ... and %d more' % (len(edited) - 12))
        if unexplained:
            say('')
            say('UNEXPLAINED: merged, not edited since, and still different.')
            say('These are the only rows worth your time:')
            for slug, br, subj in sorted(unexplained):
                say('    %-46s %s (last: %s)' % (slug, br, (subj or '?')[:34]))
            say('')
            say('Find what actually shipped with `git log -- lessons/<slug>.md`')
            say('and point the flag at the right run with --publish-run <slug> <N>.')
        unmerged = sum(len(v) for b, v in by_branch.items()
                       if _is_merged(b) is not True)
        if unmerged:
            say('')
            say('The other %d are on a branch this tree has never merged. That is'
                % unmerged)
            say('not a ledger error, it is unshipped work: the rewrite exists and')
            say('production has not seen it.')
    return 0


_SUBJ_CACHE = {}


def _last_commit_subject(slug):
    """Subject of the most recent commit touching this lesson source."""
    if slug in _SUBJ_CACHE:
        return _SUBJ_CACHE[slug]
    import subprocess
    try:
        out = subprocess.check_output(
            ['git', 'log', '-1', '--format=%s', '--',
             'lessons/' + slug + '.md'], cwd=REPO,
            stderr=subprocess.STDOUT).decode('utf-8', 'replace').strip()
    except Exception:
        out = ''
    _SUBJ_CACHE[slug] = out
    return out


def git(args, repo=None):
    import subprocess
    try:
        return subprocess.check_output(
            ['git'] + args, cwd=repo or REPO,
            stderr=subprocess.STDOUT).decode('utf-8', 'replace').strip()
    except Exception:
        return None


def is_live(slug, row):
    """Has this lesson's pushed work actually reached origin/master?

    TWO tests, because neither alone is enough.

    1. Commit ancestry. `git merge-base --is-ancestor <branch_commit>
       origin/master` is exact, costs one call, and is immune to every later
       edit of the file. This is why the check is NOT a content hash: measured
       2026-12-15, the shipped prose legitimately differs from the archived
       rewrite in most cases, through gating sweeps that moved lesson_access,
       a follow-up defect-fix commit, and in one lesson a single comma added
       to dodge a gate false positive. Hashing reported 63 mismatches where
       there was one real problem.

    2. The Humanize-Run trailer, grepped on origin/master. Ancestry breaks
       permanently under GitHub's "Squash and merge" and "Rebase and merge",
       because the branch commit is then never an ancestor of anything. This
       repo merges with --no-ff from the command line today, so ancestry works,
       but the day someone presses the squash button every humanized lesson
       would stick at branch_pushed forever with no error. Antigravity caught
       this one; the trailer is the cheap insurance.
    """
    c = row.get('branch_commit')
    if c and git(['merge-base', '--is-ancestor', c, 'origin/master']) is not None:
        return 'ancestry'
    n = row.get('live_run') or len(row.get('history') or [])
    if n:
        hit = git(['log', 'origin/master', '--format=%H', '-1',
                   '--grep=Humanize-Run: %s#%d' % (slug, n)])
        if hit:
            return 'trailer %s' % hit[:10]
    # 3. A humanize commit on origin/master that touched this lesson.
    #    Needed for history, not for new work: not one of the 120 lessons
    #    already in the ledger carries a branch_commit, and none of their
    #    commits carries the trailer, so tests 1 and 2 would report every
    #    single one as stuck and the tool would be useless on the day it
    #    shipped. Weaker evidence than the other two, so it says so.
    hit = git(['log', 'origin/master', '--format=%H', '-1',
               '--grep=^Humanize', '--', 'lessons/%s.md' % slug])
    if hit:
        return 'commit %s' % hit[:10]
    return None


def sync_master(d, path):
    """Promote every branch_pushed lesson that has actually reached master."""
    if git(['fetch', 'origin', '--quiet']) is None:
        say('could not git fetch origin; working from the refs already here.')
    moved, stuck = [], []
    for slug in sorted(k for k in d if k != '_meta'):
        row = d[slug]
        if derive_stage(row) != 'branch_pushed':
            continue
        how = is_live(slug, row)
        if how:
            moved.append((slug, how))
        else:
            stuck.append(slug)
    if moved:
        with LedgerLock(path or LEDGER):
            fresh = load(path)
            for slug, _how in moved:
                r = fresh.setdefault(slug, {'runs': 0, 'history': [],
                                            'findings': []})
                r['stage'] = 'live_on_master'
            save(fresh, path)
    say('%d lesson(s) promoted to live_on_master' % len(moved))
    for slug, how in moved:
        say('  LIVE   %-50s by %s' % (slug, how))
    # Group by branch and name it. A list of 41 slugs hides the one fact that
    # matters, which is that they are nearly all one unmerged branch, and the
    # branch is the thing you merge. Historic entries carry it per RUN rather
    # than per lesson, so fall back to the published run's branch.
    by_branch = {}
    for slug in stuck:
        row = d[slug]
        br = row.get('branch')
        if not br:
            pub = [h for h in row.get('history') or [] if h.get('published')]
            hist = pub or (row.get('history') or [])
            br = (hist[-1].get('branch') if hist else None) or '(unrecorded)'
        by_branch.setdefault(br, []).append(slug)
    say('%d lesson(s) still waiting on a merge, on %d branch(es):'
        % (len(stuck), len(by_branch)))
    for br in sorted(by_branch, key=lambda b: -len(by_branch[b])):
        say('  %4d lesson(s)  %s' % (len(by_branch[br]), br))
        for slug in sorted(by_branch[br])[:4]:
            say('                 %s' % slug)
        if len(by_branch[br]) > 4:
            say('                 ... and %d more' % (len(by_branch[br]) - 4))
    if stuck:
        say('')
        say('Those are written, pushed and NOT in production. That queue is the')
        say('bottleneck, not the rewriting: merging is the owner\'s step and')
        say('neither agent may do it.')
    return 0


def _branch_here():
    try:
        import subprocess
        return subprocess.check_output(
            ['git', 'rev-parse', '--abbrev-ref', 'HEAD'], cwd=REPO,
            stderr=subprocess.STDOUT).decode('utf-8', 'replace').strip()
    except Exception:
        return '?'


_MERGED_CACHE = {}


def _is_merged(branch):
    """Is that branch's tip an ancestor of HEAD here? None when unknown."""
    if branch in _MERGED_CACHE:
        return _MERGED_CACHE[branch]
    import subprocess
    out = None
    for ref in (branch, 'origin/' + branch):
        try:
            subprocess.check_output(['git', 'rev-parse', '--verify', ref],
                                    cwd=REPO, stderr=subprocess.STDOUT)
        except Exception:
            continue
        try:
            subprocess.check_output(
                ['git', 'merge-base', '--is-ancestor', ref, 'HEAD'],
                cwd=REPO, stderr=subprocess.STDOUT)
            out = True
        except subprocess.CalledProcessError:
            out = False
        except Exception:
            out = None
        break
    _MERGED_CACHE[branch] = out
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ledger', default=LEDGER)
    ap.add_argument('--course', help='prefix, e.g. pds- or res-')
    ap.add_argument('--slug', help='one lesson, full history')
    ap.add_argument('--todo', action='store_true',
                    help='only lessons that still NEED work: no run of them is '
                         'marked as the live one. This is what batch.py queues.')
    ap.add_argument('--never-run', dest='never_run', action='store_true',
                    help='only lessons with no ledger entry at all, which is '
                         'what --todo used to mean')
    ap.add_argument('--record', help='path to a JSON entry to append')
    ap.add_argument('--add-findings', dest='add_findings',
                    help='path to {"slug": ..., "findings": [...]}: appends content '
                         'findings to a lesson without counting another run')
    ap.add_argument('--resolve-findings', dest='resolve_findings',
                    metavar='SLUG',
                    help='close this lesson\'s open content findings, moving '
                         'them to findings_resolved against the HEAD commit of '
                         '--repo-at. Run it only after a content-fix commit has '
                         'landed and lesson_quality_check.py plus '
                         'verify_lesson_webr.mjs have passed on it.')
    ap.add_argument('--note', default='',
                    help='free text stored with --resolve-findings: what was '
                         'actually fixed, in your words')
    ap.add_argument('--publish-run', dest='publish_run', nargs=2,
                    metavar=('SLUG', 'N'),
                    help='mark run N (1-based) as the one whose text is live, and '
                         'every other run of that lesson as not published. Use when '
                         'a lesson is run more than once and the better rewrite is '
                         'the one that ships.')
    ap.add_argument('--set-stage', dest='set_stage', nargs=2,
                    metavar=('SLUG', 'STAGE'),
                    help='record a lesson stage: ' + ', '.join(STAGES))
    ap.add_argument('--mark-pushed', dest='mark_pushed', metavar='SLUG',
                    help='record that this lesson is committed and pushed, '
                         'reading the branch and HEAD commit from --repo-at')
    ap.add_argument('--mark-pushed-all', dest='mark_pushed_all',
                    action='store_true',
                    help='mark EVERY lesson this branch humanized, reading the '
                         'slugs out of the branch\'s own commit subjects. Use '
                         'after a course batch: marking 12 lessons by hand is '
                         'not tedious so much as unreliable, and one forgotten '
                         'slug leaves that lesson at built_staged forever while '
                         'the other eleven are right.')
    ap.add_argument('--repo-at', dest='repo_at', default=None, metavar='PATH',
                    help='the worktree to read branch and commit from')
    ap.add_argument('--sync-master', dest='sync_master', action='store_true',
                    help='promote every branch_pushed lesson whose work has '
                         'actually reached origin/master')
    ap.add_argument('--claims', action='store_true',
                    help='only the in-flight and died-mid-run claims')
    ap.add_argument('--drop-claim', dest='drop_claim', metavar='SLUG',
                    help='clear a claim left behind by a run that died')
    ap.add_argument('--verify', action='store_true',
                    help='check the ledger against this tree: for every lesson '
                         'whose published run is archived, compare the archived '
                         'rewrite with the lesson on disk. Catches a published '
                         'flag that is not what actually shipped.')
    ap.add_argument('--words', help='print the prose word count of a lesson .md')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    if a.words:
        say(prose_words(a.words))
        return 0

    if a.set_stage:
        slug, stage = a.set_stage
        if stage not in STAGES:
            say('unknown stage %r' % stage)
            say('expected one of: %s' % ', '.join(STAGES))
            return 2
        set_stage(slug, stage, a.ledger)
        say('%s: stage = %s  (%s)' % (slug, stage, STAGE_DOC[stage]))
        return 0

    if a.mark_pushed:
        repo = a.repo_at or REPO
        br = git(['rev-parse', '--abbrev-ref', 'HEAD'], repo)
        sha = git(['rev-parse', 'HEAD'], repo)
        if not br or not sha:
            say('cannot read branch and commit from %s' % repo)
            return 2
        if br == 'master':
            say('%s is on master, so this is not a pushed BRANCH.' % repo)
            say('If it really is live, use --sync-master instead.')
            return 2
        set_stage(a.mark_pushed, 'branch_pushed', a.ledger,
                  branch=br, branch_commit=sha,
                  worktree=repo.replace('\\', '/'))
        say('%s: stage = branch_pushed on %s at %s' % (a.mark_pushed, br, sha[:10]))
        say('preview: https://%s.r-statistics-co.pages.dev/%s.html'
            % (br[:28], a.mark_pushed))
        return 0

    if a.mark_pushed_all:
        repo = a.repo_at or REPO
        br = git(['rev-parse', '--abbrev-ref', 'HEAD'], repo)
        sha = git(['rev-parse', 'HEAD'], repo)
        if not br or not sha:
            say('cannot read branch and commit from %s' % repo)
            return 2
        if br == 'master':
            say('%s is on master, so this is not a pushed BRANCH.' % repo)
            return 2
        # Read the slugs from the branch's own history rather than asking for
        # them. Every commit this pipeline makes is titled "Humanize <slug>",
        # so the branch already holds the exact list, with nothing to type and
        # nothing to forget.
        log = git(['log', 'origin/master..HEAD', '--format=%s'], repo) or ''
        slugs, seen = [], set()
        for line in log.splitlines():
            m = re.match(r'^Humanize(?: prose:)?\s+([A-Za-z0-9][\w.-]*)', line.strip())
            if m and m.group(1) not in seen:
                seen.add(m.group(1))
                slugs.append(m.group(1))
        if not slugs:
            say('no "Humanize <slug>" commits on %s above origin/master.' % br)
            say('Nothing to mark. If the commits are titled differently, use')
            say('--mark-pushed <slug> once per lesson.')
            return 1
        # HEAD for all of them is correct, not a shortcut: if HEAD is an
        # ancestor of master then so is every commit behind it, which is the
        # only question --sync-master asks of this field.
        for slug in slugs:
            if not os.path.exists(os.path.join(repo, 'lessons', slug + '.md')):
                say('  skipping %s (no lessons/%s.md in this worktree)'
                    % (slug, slug))
                continue
            set_stage(slug, 'branch_pushed', a.ledger, branch=br,
                      branch_commit=sha, worktree=repo.replace('\\', '/'))
            say('  branch_pushed  %s' % slug)
        say('')
        say('%d lesson(s) marked on %s at %s' % (len(slugs), br, sha[:10]))
        say('preview: https://%s.r-statistics-co.pages.dev/<slug>.html' % br[:28])
        return 0

    if a.sync_master:
        return sync_master(load(a.ledger), a.ledger)

    if a.claims:
        live, stale = load_claims()
        if not live and not stale:
            say('no claims: nothing is being humanized right now.')
            say('(claims file: %s)' % CLAIMS_FILE)
            return 0
        show_claims(live, stale, header=False)
        return 0

    if a.drop_claim:
        try:
            with io.open(CLAIMS_FILE, encoding='utf-8') as f:
                cd = json.load(f)
        except (IOError, OSError, ValueError):
            say('no claims file at %s' % CLAIMS_FILE)
            return 1
        if a.drop_claim not in cd:
            say('%s holds no claim' % a.drop_claim)
            return 1
        row = cd.pop(a.drop_claim)
        tmp = CLAIMS_FILE + '.tmp'
        with io.open(tmp, 'w', encoding='utf-8', newline='\n') as f:
            f.write(json.dumps(cd, indent=1, ensure_ascii=False, sort_keys=True))
        os.replace(tmp, CLAIMS_FILE)
        say('dropped the claim on %s (was %s/%s at stage %s, pid %s)'
            % (a.drop_claim, row.get('engine'), row.get('model'),
               row.get('stage'), row.get('pid')))
        return 0

    if a.verify:
        return verify(load(a.ledger))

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
        with LedgerLock(a.ledger):
            d = load(a.ledger)
            row = d.get(slug)
            if not row:
                say('%s: never run' % slug)
                return 1
            if not 1 <= n <= len(row['history']):
                say('%s has %d run(s); %d is out of range'
                    % (slug, len(row['history']), n))
                return 1
            std = (row['history'][n - 1].get('standard') or '').strip()
            if not profile_publishable(std):
                say('%s run %d was made under profile %r, which is marked'
                    % (slug, n, std))
                say('publishable: false. That profile exists to SURFACE content')
                say('problems, not to ship prose. run.py --publish already')
                say('refuses it; this flag refused to be the second door.')
                say('')
                say('Read the findings, fix the lesson deliberately, then run a')
                say('publishable profile. If the rewrite itself is genuinely')
                say('fine, re-run it under one and publish that.')
                return 2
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
        with LedgerLock(a.ledger):
            d = load(a.ledger)
            row = ledger_row(d, spec['slug'])
            added, reopened = 0, 0
            for f in spec.get('findings', []):
                if f in row['findings']:
                    continue
                # A finding that matches one already marked resolved is not
                # noise, it is the fix failing review. Say so loudly rather
                # than filing it as new.
                if any(f in grp.get('findings', [])
                       for grp in row['findings_resolved']):
                    reopened += 1
                row['findings'].append(f)
                added += 1
            save(d, a.ledger)
        say('%s: %d finding(s) added, %d on record'
            % (spec['slug'], added, len(row['findings'])))
        if reopened:
            say('  %d of them was already marked RESOLVED. The content fix did '
                'not hold.' % reopened)
        return 0

    if a.resolve_findings:
        # The other half of --add-findings. Until now a finding could be
        # recorded and never closed, so the ledger only ever grew: 47 open
        # findings across 10 lessons on 2026-12-18 with no way to retire one
        # that a content-fix commit had already dealt with. They are moved,
        # not deleted, because the defect and the commit that answered it are
        # the evidence that the pass which reported it was worth running.
        slug = a.resolve_findings
        repo = a.repo_at or REPO
        sha = git(['rev-parse', 'HEAD'], repo)
        subject = git(['log', '-1', '--format=%s'], repo)
        with LedgerLock(a.ledger):
            d = load(a.ledger)
            if slug not in d:
                say('%s is not in the ledger.' % slug)
                return 2
            row = ledger_row(d, slug)
            open_now = list(row['findings'])
            if not open_now:
                say('%s: no open findings to resolve.' % slug)
                say('  %d already resolved in %d batch(es).'
                    % (sum(len(g.get('findings', []))
                           for g in row['findings_resolved']),
                       len(row['findings_resolved'])))
                return 0
            row['findings_resolved'].append({
                'date': time.strftime('%Y-%m-%d'),
                'commit': sha, 'subject': subject,
                'note': a.note or '', 'findings': open_now})
            row['findings'] = []
            save(d, a.ledger)
        say('%s: %d finding(s) resolved by %s'
            % (slug, len(open_now), (sha or '?')[:10]))
        if subject:
            say('  %s' % subject[:100])
        for f in open_now:
            say('  closed: %s' % str(f)[:110])
        say('')
        say('Nothing is verified by this command: it records that YOU verified')
        say('the fix. lesson_quality_check.py and verify_lesson_webr.mjs are')
        say('what prove it, and they have to have passed before you run this.')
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
            who = [h.get('model') or '?']
            if h.get('engine'):
                who.append('via %s' % h['engine'])
            if h.get('initiated_by'):
                who.append('started from %s' % h['initiated_by'])
            if h.get('loss_pct') is not None:
                who.append('%+.1f%% prose' % -float(h['loss_pct']))
            say('     %s' % ', '.join(who))
        for f in r.get('findings', []):
            say('  finding: %s' % f)
        for grp in r.get('findings_resolved', []):
            say('  %d finding(s) resolved %s by %s  %s'
                % (len(grp.get('findings', [])), grp.get('date', '?'),
                   str(grp.get('commit') or '?')[:10],
                   (grp.get('subject') or '')[:70]))
        live, stale = load_claims()
        show_claims([x for x in live if x.get('slug') == a.slug],
                    [x for x in stale if x.get('slug') == a.slug])
        return 0

    rows = all_slugs(a.course)
    if a.never_run:
        rows = [(c, s) for c, s in rows if s not in d]
    elif a.todo:
        # "Needs work" means no run of this lesson is marked as the live one.
        # It used to mean "absent from the ledger", which counted a lesson with
        # two failed or dry-only runs as DONE. batch.py builds its queue from
        # this very flag, so those lessons were not merely mis-reported, they
        # were silently dropped from every track run. Four lessons were in that
        # state on 2026-12-15, two of them known gaps.
        rows = [(c, s) for c, s in rows
                if not any(h.get('published')
                           for h in d.get(s, {}).get('history', []))]
    if a.json:
        say(json.dumps({s: d.get(s, {'runs': 0}) for _, s in rows}, indent=1))
        return 0
    table(d, rows)
    show_claims(*load_claims())
    return 0


if __name__ == '__main__':
    sys.exit(main())
