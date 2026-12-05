#!/usr/bin/env python3
"""Answer one question before a lesson run spends anything:

    does this run have everything it needs?

The factory is five `claude -p` stages per lesson at roughly 50 minutes each,
so a missing precondition is never discovered where it was created. A widget
that was never written fails at the BUILD stage, after a plan and a plan
review have already been bought. A slug another track already owns is not
discovered at all: publish-lesson overwrites that track's live paid page and
exits 0.

Every check below is the post-mortem of a run that was already paid for, and
they are split by ONE test, which is the whole design:

  HARD  the answer cannot change while the run is in flight, so refusing to
        start costs nothing and saves the run. A widget is either written or
        it is not; a slug is either free or taken.
  WARN  the answer can change on its own, so refusing would be worse than
        proceeding. Free memory recovers, and batch_lessons.wait_for_headroom()
        already waits for it.

Never invert that. A HARD check on something self-healing turns a 15 minute
wait into a dead run, which is exactly how 2026-11-14 marked 17 lessons
plan_failed in 50 seconds.

Usage:
  python Scripts/preflight_lessons.py <slug> [<slug> ...]
  python Scripts/preflight_lessons.py --section pds-longterm
  python Scripts/preflight_lessons.py --next-section          # the next unstarted one
  python Scripts/preflight_lessons.py --selftest              # replay a known collision
Exit 0 = every HARD check passed. Exit 2 = at least one HARD check failed.

Called from batch_lessons.main() as check(targets) -> number of HARD failures.
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ARC = os.path.join(ROOT, 'Plans', 'lessons-curriculum.md')
COURSES = os.path.join(ROOT, 'courses.json')


def _git(*a):
    r = subprocess.run(['git'] + list(a), cwd=ROOT, capture_output=True, text=True)
    return r.stdout


def _read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()


# ---------------------------------------------------------------------------
# The arc is the only hand-curated source. Parse it once.
# ---------------------------------------------------------------------------
def arc_sections():
    """[(section, heading_line, [(order, slug, desc, [widgets])])] in file order."""
    out = []
    for line in _read(ARC).split('\n'):
        if line.startswith('## '):
            out.append((line[3:].split()[0].strip(), line, []))
            continue
        m = re.match(r'\s*(\d+)\.\s+(\S+)\s+-\s*(.*)$', line)
        if m and out:
            desc = m.group(3)
            w = re.search(r'widgets?:\s*([a-z0-9,\- ]+)', desc)
            widgets = [x.strip() for x in w.group(1).split(',') if x.strip()] if w else []
            out[-1][2].append((int(m.group(1)), m.group(2), desc, widgets))
    return out


def arc_landing(heading):
    m = re.search(r'landing ([A-Za-z0-9\-]+\.html)', heading)
    return m.group(1) if m else ''


def widget_registry():
    """The BUILD's own registry, never a second copy of the list.

    md2lesson._widget_registry() is the set of register('<type>') calls in
    www/lesson-widgets/*.js, which is the actual runtime contract. Importing
    it means a widget this module accepts is one md2lesson accepts, by
    construction. A gate that keeps its own copy of the enforcer's rules will
    eventually pass a run the enforcer rejects, and that is worse than no
    gate, because it is trusted.
    """
    if os.path.join(ROOT, '_build') not in sys.path:
        sys.path.insert(0, os.path.join(ROOT, '_build'))
    import md2lesson
    return md2lesson._widget_registry()


def course_owner():
    """{slug: course_id} from the generated catalog.

    "The page exists" is not "this track owns it". A root <slug>.html is one
    file, so git answers existence while only courses.json answers ownership.
    """
    if not os.path.exists(COURSES):
        return {}
    out = {}
    for co in json.loads(_read(COURSES))['courses']:
        for L in co.get('lessons', []):
            out[L['slug']] = co['course_id']
    return out


def _master_ref():
    """origin/master where it exists, else master. A missing ref would make
    every slug look free, which is the one wrong answer that matters here."""
    for ref in ('origin/master', 'master'):
        if _git('rev-parse', '--verify', '--quiet', ref).strip():
            return ref
    return ''


# ---------------------------------------------------------------------------
# The check itself.
# ---------------------------------------------------------------------------
def check(slugs, verbose=True):
    """Return the number of HARD failures. 0 means clear to launch."""
    hard, warn = [], []
    say = (lambda *a: print(*a, flush=True)) if verbose else (lambda *a: None)

    sections = arc_sections()
    where = {}
    heading_of = {}
    rows_of = {}
    for sec, head, rows in sections:
        heading_of[sec] = head
        rows_of[sec] = rows
        for order, slug, desc, widgets in rows:
            where.setdefault(slug, []).append((sec, order, desc, widgets))

    mref = _master_ref()
    if not mref:
        warn.append('no master ref to compare against; the slug-collision check '
                    'below cannot see what is already published')
        master_files = set()
    else:
        master_files = set(_git('ls-tree', '-r', '--name-only', mref).split())
    head_files = set(_git('ls-tree', '-r', '--name-only', 'HEAD').split())

    try:
        registry = widget_registry()
    except Exception as e:
        registry = set()
        warn.append('could not read the widget registry (%s); widget names '
                    'are unchecked' % str(e)[:60])
    owner = course_owner()

    say('=' * 78)
    say('PREFLIGHT  %d target(s)   does this run have everything it needs?' % len(slugs))
    say('=' * 78)

    seen_sections = []
    for slug in slugs:
        rows = where.get(slug, [])
        bits = []
        sec = None
        widgets = []

        # 1. HARD: exactly one arc entry. Zero makes the planner invent a
        #    lesson out of nothing; two means two sections fight over one page.
        if len(rows) == 1:
            sec, order, _desc, widgets = rows[0]
            if sec not in seen_sections:
                seen_sections.append(sec)
            bits.append('arc:%s#%d' % (sec, order))
        else:
            hard.append('%s: %d arc entries in Plans/lessons-curriculum.md, want '
                        'exactly 1. With none the planner invents the lesson; with '
                        'two, two sections claim one page.' % (slug, len(rows)))
            bits.append('arc:%d!!' % len(rows))

        # 2. HARD: the page must not already belong to another course.
        page = slug + '.html'
        if page in master_files:
            own = owner.get(slug, '')
            if sec and own == sec:
                bits.append('page:live(ours)')
            elif not own:
                hard.append('%s: %s is already published but no course claims it in '
                            'courses.json, so it is probably a tutorial page under the '
                            'same name. publish-lesson would overwrite it and exit 0. '
                            'Rename the slug in the arc.' % (slug, page))
                bits.append('page:TAKEN(uncatalogued)')
            else:
                hard.append('%s: %s is LIVE and owned by course %s, not %s. '
                            'publish-lesson would overwrite another track\'s paid '
                            'page and exit 0. Rename the slug in the arc.'
                            % (slug, page, own, sec or '?'))
                bits.append('page:TAKEN(%s)' % own)
        elif page in head_files:
            bits.append('page:on-branch')
        else:
            bits.append('page:new')

        # 3. WARN: a stray source with no committed page means a previous
        #    attempt died mid-flight. --resume reuses it, which is usually
        #    what you want, so this is information and not a gate.
        if os.path.exists(os.path.join(ROOT, 'lessons', slug + '.md')) \
                and page not in head_files:
            warn.append('%s: lessons/%s.md is on disk with no committed page, so a '
                        'previous attempt died mid-flight. --resume will reuse it.'
                        % (slug, slug))
            bits.append('src:stray')
        else:
            bits.append('src:clean')

        # 4. HARD: every widget the arc names must be registered.
        #    md2lesson.build_widget() raises on an unregistered type, which
        #    kills the BUILD stage roughly 40 minutes in, after the plan and
        #    the plan review are already paid for.
        if widgets and registry:
            missing = [w for w in widgets if w not in registry]
            if missing:
                hard.append('%s: unregistered widget(s) %s. The build stage raises '
                            'on these about 40 minutes in, after the plan and the '
                            'plan review are already paid for. Write '
                            'www/lesson-widgets/<name>.js or pick an existing widget.'
                            % (slug, ', '.join(missing)))
                bits.append('widgets:MISSING ' + ','.join(missing))
            else:
                bits.append('widgets:%d ok' % len(widgets))

        say('  %-56s %s' % (slug, '  '.join(bits)))

    # 5. HARD: the landing's lesson headings must agree with the arc. Four
    #    files carry a section's lesson list and a rename swept into only one
    #    of them is invisible until a reader finds the wrong heading.
    if seen_sections:
        say('')
        say('-- landing sources --')
    for sec in seen_sections:
        land = arc_landing(heading_of[sec])
        if not land:
            warn.append('%s: the arc heading names no landing page' % sec)
            continue
        post = os.path.join(ROOT, 'posts', land.replace('.html', '.md'))
        if not os.path.exists(post):
            hard.append('%s: no landing source at posts/%s, so the section has '
                        'nothing to publish its lesson list into.'
                        % (sec, os.path.basename(post)))
            say('  %-16s MISSING posts/%s' % (sec, os.path.basename(post)))
            continue
        n = len(re.findall(r'^### Lesson \d+:', _read(post), re.M))
        want = len(rows_of[sec])
        say('  %-16s posts/%-52s %d headings vs %d arc rows %s'
            % (sec, os.path.basename(post), n, want,
               'MISMATCH' if n != want else 'ok'))
        if n != want:
            hard.append('%s: the landing has %d lesson headings and the arc has %d. '
                        'A rename or an added lesson was swept into only one of the '
                        'two files.' % (sec, n, want))

    # 6. HARD: checkout freshness. A branch behind master cannot see pages
    #    that exist there, so check 2 would answer "new" for a taken slug.
    #    This is the one git check that makes another check trustworthy.
    say('')
    say('-- checkout --')
    br = _git('rev-parse', '--abbrev-ref', 'HEAD').strip()
    parts = _git('rev-list', '--left-right', '--count', '%s...HEAD' % (mref or 'HEAD')).split()
    behind, ahead = (parts + ['?', '?'])[:2]
    say('  branch %s, %s behind %s, %s ahead' % (br, behind, mref or '?', ahead))
    if br == 'master':
        warn.append('running on master: lesson runs belong on a branch, and UI '
                    'changes must never reach master without a preview')
    if behind not in ('0', '?'):
        hard.append('the branch is %s commit(s) behind %s. Pages published there '
                    'are invisible here, so the slug-collision check above cannot '
                    'be trusted. Merge %s first.' % (behind, mref, mref))

    # 7. WARN only: the machine. Self-healing, so never blocking.
    say('')
    say('-- machine --')
    b = sys.modules.get('batch_lessons')
    if b is None:
        try:
            if os.path.join(ROOT, 'Scripts') not in sys.path:
                sys.path.insert(0, os.path.join(ROOT, 'Scripts'))
            import batch_lessons as b
        except Exception as e:
            b = None
            warn.append('could not read machine health: %s' % str(e)[:60])
    if b is not None:
        try:
            mb = b.free_mb()
            say('  %d MB free, can start processes: %s' % (mb, b.can_start_processes()))
            if mb < 2200:
                warn.append('under 2200 MB free; the driver waits on its own, so '
                            'this is information rather than a gate')
        except Exception as e:
            warn.append('machine health read failed: %s' % str(e)[:60])
    if os.path.exists(os.path.join(ROOT, 'Scripts', 'batch_lessons.lock')):
        warn.append('a stale lock is present; the driver clears it, just know it '
                    'is there')
    # Count the LEAK SIGNATURE, not "node". Every MCP server on this machine is
    # a node process, so counting node reports a dozen healthy servers as a leak
    # and trains the reader to ignore the warning. The verifier's own footprint
    # is chrome-headless-shell plus a node running serve.mjs.
    shells = _ps("(Get-Process chrome-headless-shell -ErrorAction SilentlyContinue"
                 " | Measure-Object).Count")
    servers = _ps("(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\""
                  " | Where-Object { $_.CommandLine -like '*serve.mjs*' }"
                  " | Measure-Object).Count")
    say('  leaked verifier footprint: %s chrome-headless-shell, %s serve.mjs'
        % (shells, servers))
    if shells.isdigit() and int(shells) or servers.isdigit() and int(servers):
        warn.append('an orphaned verifier is holding memory (%s browsers, %s '
                    'servers). Kill the serve.mjs parents and their children, '
                    'never the claude processes.' % (shells, servers))

    say('')
    say('=' * 78)
    for w in warn:
        say('WARN  ' + w)
    for h in hard:
        say('BLOCK ' + h)
    say('=' * 78)
    say('%d blocking, %d advisory -> %s'
        % (len(hard), len(warn), 'REFUSE TO START' if hard else 'clear to launch'))
    return len(hard)


def _ps(cmd):
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-Command', cmd],
                           capture_output=True, text=True, timeout=40)
        return (r.stdout or '').strip() or '0'
    except Exception:
        return '?'


# ---------------------------------------------------------------------------
# Look ahead at the END of a run, which is where the fix is cheapest.
# ---------------------------------------------------------------------------
def next_unstarted(after=None):
    """(section, [slugs]) for the first section with an unpublished lesson.

    `after` restricts the search to sections at or later in the arc than the
    ones just run, so finishing section 8 looks at section 9 rather than
    re-reporting some other programme's backlog from the top of the file. It
    accepts section ids or lesson slugs, because the driver has slugs.
    """
    secs = arc_sections()
    start = 0
    if after:
        sec_of = {}
        for s, _h, rows in secs:
            for _o, slug, _d, _w in rows:
                sec_of.setdefault(slug, s)
        wanted = set(after) | set(sec_of[a] for a in after if a in sec_of)
        idx = [i for i, (s, _h, _r) in enumerate(secs) if s in wanted]
        if idx:
            start = min(idx)
    head_files = set(_git('ls-tree', '-r', '--name-only', 'HEAD').split())
    for sec, _head, rows in secs[start:]:
        todo = [slug for _o, slug, _d, _w in rows if slug + '.html' not in head_files]
        if todo:
            return sec, todo
    return '', []


def look_ahead(just_ran=None, verbose=True):
    """Preflight whatever comes next, while a human is still in the room.

    A missing widget found at the end of a run can be written that evening. The
    same widget found at the next launch delays a whole batch. The checks cost
    seconds and the information has a short shelf life, so this runs on the way
    out rather than only on the way in.
    """
    sec, todo = next_unstarted(just_ran)
    if not sec:
        if verbose:
            print('\nLook-ahead: nothing unpublished left in the arc.', flush=True)
        return 0
    if verbose:
        print('\n' + '-' * 78, flush=True)
        print('LOOK-AHEAD: next up is %s, %d lesson(s) unpublished.' % (sec, len(todo)),
              flush=True)
        print('Fixing a precondition now costs an evening; at the next launch it '
              'costs a batch.', flush=True)
        print('-' * 78, flush=True)
    return check(todo, verbose=verbose)


# ---------------------------------------------------------------------------
def _selftest():
    """Replay the four collisions this check was built for, on live data.

    Before 2026-12-04 the arc listed these four slugs under pds-causal while
    courses.json assigned the pages to the Data Scientist track. Nothing in
    the factory noticed: publish would have overwritten four live paid pages
    and exited 0.
    """
    owner = course_owner()
    cases = [('Regression-Discontinuity', 'pds-causal'),
             ('Synthetic-Control', 'pds-causal'),
             ('Sensitivity-Analysis-and-Placebo-Tests', 'pds-causal'),
             ('Causal-Inference-Quiz', 'pds-causal')]
    bad = 0
    for slug, sec in cases:
        own = owner.get(slug, '')
        blocked = own != sec
        print('  %-42s arc says %-11s catalog says %-22s %s'
              % (slug, sec, own or '(none)',
                 'BLOCK (correct)' if blocked else 'PASSED (WRONG)'))
        bad += 0 if blocked else 1
    print('')
    print('  selftest: %d of %d collisions caught' % (len(cases) - bad, len(cases)))
    return 2 if bad else 0


def main(argv):
    if not argv:
        print(__doc__)
        return 0
    if argv[0] == '--selftest':
        return _selftest()
    if argv[0] == '--next-section':
        # Optional section hints restrict the search to the arc from there on.
        # Without them the first unpublished section in the WHOLE file wins,
        # which is some other programme's backlog rather than this track's.
        hints = argv[1:] or None
        if not hints:
            print('note: no section given, so this scans the whole arc. Pass the '
                  'section you just finished (e.g. --next-section pds-causal) to '
                  'look ahead within one track.')
        return 2 if look_ahead(hints) else 0
    if argv[0] == '--section':
        if len(argv) < 2:
            print('--section needs a section id, e.g. pds-longterm')
            return 2
        rows = dict((s, r) for s, _h, r in arc_sections()).get(argv[1])
        if not rows:
            print('no such section in Plans/lessons-curriculum.md: %s' % argv[1])
            return 2
        return 2 if check([slug for _o, slug, _d, _w in rows]) else 0
    return 2 if check(argv) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
