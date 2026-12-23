#!/usr/bin/env python3
"""Deterministic gate for the flagship daily funnel's DATA.

Checks the three JSON files the funnel reads, against each other and against
the catalogue, so a hand edit that breaks the series fails here instead of in
an inbox. It reads only data, runs in under a second, and needs no node.

  python Scripts/check_daily_funnel.py

The TypeScript behaviour (windows, cadence, guardrails) is covered separately
by Scripts/check_daily_funnel.mjs, which compiles and exercises the modules.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)

reg      = load('functions/_data/daily-flagship.json')
copy     = load('functions/_data/daily-emails.json')
lifecyc  = load('functions/_data/lifecycle-emails.json')
pro      = load('functions/_data/pro-lessons.json')
manifest = load('functions/_data/exercise-manifest.json')
hubs     = manifest.get('hubs', manifest)

# Built from code points so this gate does not itself contain the characters
# and the name it exists to keep out of published copy.
DASHES  = re.compile('[' + chr(8212) + chr(8211) + ']')
RUNTIME = re.compile('Web' + 'R')

fails, warns = [], []
def bad(m): fails.append(m)
def warn(m): warns.append(m)

sends = reg['sequence']
by_num = {s['send']: s for s in sends}

# ---- registry ------------------------------------------------------------
if len(sends) != 31: bad(f"registry has {len(sends)} sends, expected 31")
if sorted(by_num) != list(range(1, len(sends) + 1)): bad("send numbers are not 1..N without gaps")
if reg.get('window_hours') != 48: bad(f"window_hours is {reg.get('window_hours')}, expected 48")
if reg.get('always_open_send') != 1: bad("always_open_send should be 1")
cr = reg.get('complete_ratio')
if not (isinstance(cr, (int, float)) and 0 < cr <= 1): bad(f"complete_ratio {cr!r} out of range")
if reg.get('taper', {}).get('from_day') != 57: bad("taper should start on day 57")

seen = {}
for s in sends:
    n = s['send']
    if s['slug'] in seen: bad(f"slug {s['slug']} used by sends {seen[s['slug']]} and {n}")
    seen[s['slug']] = n
    if s['kind'] not in ('lesson', 'public'): bad(f"send {n}: unknown kind {s['kind']!r}")
    page = os.path.join(ROOT, s['slug'] + '.html')
    if not os.path.exists(page): bad(f"send {n}: {s['slug']}.html is not built")
    if s['kind'] == 'lesson':
        if s['slug'] not in pro: bad(f"send {n}: {s['slug']} is not a Pro lesson, so there is nothing to unlock")
        if not s.get('track'): bad(f"send {n}: no track")
        gated = len(hubs.get(s['slug'], {}) or {})
        if gated == 0:
            bad(f"send {n}: {s['slug']} has no gated checks, so it can never count as finished")
    else:
        if s['slug'] in pro: bad(f"send {n}: public treat {s['slug']} is gated as Pro")
    tm = s.get('target_minutes')
    if tm is not None and not (isinstance(tm, int) and 1 <= tm <= 60):
        bad(f"send {n}: target_minutes {tm!r} is not a plausible estimate")

n_lessons = sum(1 for s in sends if s['kind'] == 'lesson')
n_public  = sum(1 for s in sends if s['kind'] == 'public')
if (n_lessons, n_public) != (26, 5):
    bad(f"{n_lessons} lessons and {n_public} treats, expected 26 and 5")

# ---- copy ----------------------------------------------------------------
WINDOW = "Open for 48 hours. Finish it to keep it unlocked forever."
for n in range(1, len(sends) + 1):
    c = copy.get(str(n))
    if not c: bad(f"send {n}: no copy"); continue
    body = c['body']
    if c.get('slug') != by_num[n]['slug']:
        bad(f"send {n}: copy points at {c.get('slug')}, registry says {by_num[n]['slug']}")
    for tok, why in (('{url}', 'the lesson link'), ('{first_name}', 'the greeting')):
        if tok not in body: bad(f"send {n}: body is missing {tok} ({why})")
    if DASHES.search(body): bad(f"send {n}: body contains a dash")
    if RUNTIME.search(body): bad(f"send {n}: body names the runtime")
    if re.search(r'About \d+ minutes', body):
        bad(f"send {n}: a duration is hardcoded; use {{minutes_line}}")
    if re.search(r'Open for (?:the next )?3 days', body):
        bad(f"send {n}: the legacy 3-day window survived")
    tail = body.rstrip()
    if not (tail.endswith('Akshay') or re.search(r'\nAkshay\n\nP\.S\.', body)):
        bad(f"send {n}: does not sign off as Akshay")
    item = by_num[n]
    treat = item['kind'] == 'public'
    always = bool(item.get('always_open'))
    if not treat and not always and WINDOW not in body:
        bad(f"send {n}: a 48h lesson with no window line")
    if treat and WINDOW in body:
        bad(f"send {n}: a public treat carrying a 48h clock")
    if '{minutes_line}' in body and item.get('target_minutes') is None:
        warn(f"send {n}: uses {{minutes_line}} but the lesson records no estimate, so the line renders empty")

# ---- lifecycle templates -------------------------------------------------
REQUIRED = ["daily-mid-rescue", "daily-momentum", "daily-reopen", "daily-founder-offer",
            "daily-expense-kit", "daily-track-match", "daily-objection-check",
            "pricing-browse", "track-expansion", "free-track-grad",
            "cart-recovery-1", "cart-recovery-2", "cart-recovery-3", "daily-taper"]
for k in REQUIRED:
    if k not in lifecyc: bad(f"lifecycle-emails.json has no {k}")
for k, v in lifecyc.items():
    if k == '_meta' or not isinstance(v, dict): continue
    blob = ' '.join(str(v.get(x, '')) for x in ('subject', 'preheader', 'body'))
    if 'Guyen' in blob: bad(f"{k}: still signed Guyen")
    if DASHES.search(blob): bad(f"{k}: contains a dash")
    if re.search(r'\ball \d+ (?:career |interactive )*[Tt]racks', blob):
        bad(f"{k}: a track count is hardcoded; use {{track_count}}")
# The one zero-link email in the programme stays zero-link.
if re.search(r'-> \{', lifecyc['daily-objection-check']['body']):
    bad("daily-objection-check must carry no links at all")

# ---- guardrail lint, read off brain.ts source ----------------------------
# These three defects were all silent and all found by review rather than by a
# test, so they are pinned here. Each one shipped nothing, but each would have
# been invisible in production.
brain = open(os.path.join(ROOT, 'functions/_lib/brain.ts'), encoding='utf-8').read()

def _set_members(name):
    m = re.search('const ' + name + ' = new Set' + re.escape('([') + '(.*?)' + re.escape('])') + ';', brain, re.S)
    return set(re.findall(r'"([a-z0-9-]+)"', m.group(1))) if m else set()

cooldown = _set_members('COOLDOWN_KEYS')
conversion = _set_members('CONVERSION_KEYS')
if not cooldown or not conversion:
    bad("could not parse the guardrail sets out of brain.ts")
# 1. The pass arc must never be rate-limited: pass-30's band is ONE day, so a
#    5-day cooldown deletes it outright.
for k in ('pass-23', 'pass-27', 'pass-30', 'pass-31'):
    if k in cooldown:
        bad(f"{k} is in COOLDOWN_KEYS; the pass arc has a one-day band and the "
            f"cooldown would stop it sending at all")
    if k not in conversion:
        warn(f"{k} is not in CONVERSION_KEYS, so it would still reach a new Pro member")
# 2. A trigger that may repeat must write a DATED key, or the ledger dedupe
#    turns its cooldown into once-ever.
for key in re.findall('lastWithPrefix' + re.escape('("') + '([a-z0-9-]+)' + re.escape('")'), brain):
    if ('key: `' + key + ':$' + '{') not in brain:
        bad(f"{key} reads a cooldown by prefix but does not write a dated key")
# 3. ...and a trigger that writes a dated key must read by prefix, or it has no
#    per-trigger limit at all.
for key in re.findall('key: `([a-z0-9-]+):' + re.escape('${Math.floor(now / 86400)}') + '`', brain):
    if f'lastWithPrefix("{key}")' not in brain:
        bad(f"{key} writes a dated key but never reads its own cooldown")
# 4. ONE definition of finished. The middleware and the brain must call the same
#    function, or an email can promise what a page then strips.
if 'checksNeeded(s)' not in brain:
    bad("brain.ts does not use checksNeeded(); completion could diverge from the page gate")
if 'Math.ceil(want * COMPLETE_RATIO)' in brain:
    bad("brain.ts still computes its own completion threshold")

print("daily funnel data gate")
print(f"  registry   {len(sends)} sends, {n_lessons} lessons, {n_public} treats")
print(f"  copy       {len([k for k in copy if k != '_meta'])} bodies")
print(f"  lifecycle  {len([k for k in lifecyc if k != '_meta'])} templates")
for w in warns: print(f"  WARN  {w}")
for f in fails: print(f"  FAIL  {f}")
print(f"  {len(fails)} fail, {len(warns)} warn")
sys.exit(1 if fails else 0)
