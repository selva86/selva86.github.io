# CLAUDE.md - r-statistics.co

Rewritten 2026-09-10. The previous version (1,290 lines, mostly historical
runbooks) is kept at `Plans/claude-md-history-2026-09.md`. This file is
TRACKED as of 2026-12-15, so it travels to every worktree and every clone.
That also means it is PUBLIC: this repo is. Keep secret values, and
anything you would not post, out of it.

**Site:** r-statistics.co, an R and statistics learning site.
**Owner:** Selva Prabhakaran. **Repo:** selva86/selva86.github.io (this folder).
**Hosting:** Cloudflare Pages serves the apex, with Pages Functions for the
app layer. GitHub Pages is a mirror only. **License:** CC BY-NC 3.0.

**Shared rules, binding on both agents, live in `AGENTS.md` beside this file.** The import below pulls them in. Two reasons the line is load
bearing: Claude Code reads an `AGENTS.md` natively only when no `CLAUDE.md`
is present, and when one is, it wins and `AGENTS.md` is never read. Both
files are TRACKED as of 2026-12-15, which is what puts them in every
worktree: while they were gitignored they existed in this one directory
only, so no worktree session ever loaded them.

@AGENTS.md

---

## 1. Read this first: the rules

1. **Report, do not change.** If something looks off outside the task, say so.
   Change nothing without the owner's yes. Prefer removing to adding.
2. **UI changes go through a branch and a Cloudflare preview.** Never push a
   visible change straight to master. Preview URL:
   `https://<branch>.r-statistics-co.pages.dev/`. Use a git worktree
   (`git worktree add ../_wt-<name> -b <branch> master`) when the main
   checkout is busy with a batch.
3. **Never `git add -A`.** Stage explicit paths. Run `git checkout -- tools/`
   before every commit (`build.py` restamps a CSS hash into `tools/`, and a
   sweep once wiped a calculator).
4. **Sequential workers.** One `claude -p` subprocess per unit of content,
   never parallel agents across topics.
5. **No em-dashes anywhere.** Not in prose, code, prompts or HTML. Never
   write the word WebR in anything public (it is the competitive moat).
6. **No root clutter.** Temp files, screenshots and scripts go in the
   session scratchpad or the right folder, never the repo root.
7. **Frozen asset versions.** Some `/www/` files ship on short cache headers
   and their `?v=` key must never be bumped again (list in section 9).
   Everything else under `/www/` and `/css/` is cached for a year, so a
   change there needs a new `?v=` and a sweep of every page that loads it.
8. **Cache probe rule.** After a deploy, request a NEW asset key first with a
   throwaway `?probe=` query. Touch the real key only once the origin serves
   the new body. Otherwise the edge caches the old file under the new key for
   a year.
9. **Commit trailer.** Current tooling ends every commit with
   `Co-Authored-By: Claude ... <noreply@anthropic.com>` and a
   `Claude-Session:` line. (The owner earlier asked for no co-author line;
   the tooling rule now applies. Say the word to drop it.)
10. **Skills live at the project root**, one level above this repo:
    `D:\09_rstatisticsco\.claude\skills\`. Batch scripts run from
    `D:\09_rstatisticsco` and address repo paths as `selva86.github.io/...`.
11. **Git hooks enforce rules 2, 3 and 5** since 2026-12-15, because a second
    agent (Antigravity / Gemini) now works here and reads `AGENTS.md`, not
    this file. `Scripts/hooks/install.sh` installs them; all 42 worktrees
    share one hooks directory, so one install covers every branch. Overrides:
    `ALLOW_TOOLS=1`, `ALLOW_WEBR=1`, `ALLOW_MASTER_PUSH=1`. `AGENTS.md` sits
    beside this file and both are tracked, so both are PUBLIC. Keep the two in
    step, and keep secret values out of either.

---

## 2. The site in plain words

A visitor gets, for free: about 1,900 tutorial pages with runnable R code in
the browser, a few hundred one-topic search pages (PSEO), exercise hubs with
grading and XP, calculator tools, a publishing handbook, and the first section
of every learning track as interactive step-by-step lessons.

A signed-in free member also gets saved posts, reading progress, a dashboard,
a daily practice set, email mini courses (a daily email unlocks a short lesson
for three days), and badges.

Pro unlocks the rest of the interactive lessons in a track, unlimited graded
exercises and the track certificate. Plans, read off `pricing.html` itself on
2026-12-23, where the `PRICES` object and the Lifetime block are the source:

| Plan | Price | What it opens |
|---|---|---|
| Free | $0 | Section 1 of every track, 25 graded exercises a month |
| Single Track | $65 a year or $14 a month | One track in full |
| All-Access Pro | $128 a year or $27 a month | Every track, tool and certificate |
| Lifetime | $278 once | All-Access forever |
| Teams | $115 a seat a year, minimum 5 | All-Access for a group, one invoice |

Three of those five rows were wrong until 2026-12-23: Single Track monthly
read $9, All-Access read $129 a year and $14 a month, and Lifetime read $449
once, "first 200 members". The page makes no first-200 claim and has not for
some time. **Do not quote any of these in an email or a page.** Paddle
previews the real figure per country at runtime and overwrites the markup, so
a number copied from here into copy is one checkout may not charge. Link to
`pricing.html` instead, and if a number is unavoidable, read it from Paddle.
The free tier's 25 is real and lives in `functions/_lib/meter.ts` as
`METER_LIMIT`, behind `flag:exercise-meter`.

Regional prices apply automatically at checkout (Paddle geolocates).

The seven tracks and their roadmap pages: New to R (`foundations`), Data
Analyst (`analyst`), Data Scientist (`ds`), Forecaster (`ts`), Researcher
(`researcher`), R Developer (`developer`), ML Engineer (`mleng`, designed, not
built). The Forecaster track is complete (finished 2026-10-04).

**Per-track build counts are deliberately not recorded here**, because a number
in a static doc drifts and then misleads. Where the truth lives instead:
`Plans/lessons-curriculum.md` is the source of truth for every track's arc,
each track's design rationale and standing rules sit in
`Plans/<track>-lessons-plan.md`, and what is actually built is whatever
`Scripts/build_lessons_tracker.py` derives into `courses.json` from lesson
frontmatter on the branch you are standing on. Ask the disk, not a paragraph.

Before concluding that a track is empty, run `git worktree list`. Track work
lives on unmerged branches whose names do not reliably contain the track name
(a branch is often named after its first course, not its track), and each
worktree keeps its own gitignored `lessons-status.json`, so a check against
master shows nothing and "not merged" reads exactly like "not started".

---

## 3. Where things live

```
selva86.github.io/            this repo = the deployed site
  *.html                      every published page, flat at the root
  posts/  _posts/             tutorial markdown -> HTML fragments
  lessons/  _lessons/         lesson markdown -> HTML fragments (step player)
  post_plans/                 plan files written before each post or lesson
  _build/                     build toolchain + contracts (SSOT documents)
  www/                        frontend JS/CSS, fonts, sidebar.json, links.json
  css/main.css                main stylesheet
  functions/                  Cloudflare Pages Functions (the app layer)
    _middleware.ts            runs on every request: .html rewrite, source
                              denylist, JWT/cookie identity, Pro lesson gating
    api/                      74 endpoints (section 7)
    _lib/                     30 shared modules (auth, entitlement, paddle, brain...)
    _data/                    JSON the edge reads (pro-lessons, mini-courses...)
  Scripts/                    batch orchestrators, gates, trackers (section 5)
  Plans/                      plans and design docs; email plans in
                              Plans/01_email_and_nurture/
  tools/                      calculators (protected, see rule 3)
  roadmap/                    the seven roadmap pages
  _mocks/                     design mockups (commit them when created)
  schema.sql  wrangler.toml   D1 schema, Cloudflare config
D:\09_rstatisticsco\
  .claude/skills/             the skills (rule 10)
  .env                        secrets, outside the repo
  Plan/                       master curriculum for tutorials
  _wt-*/                      git worktrees for branches
```

Single sources of truth you will be pointed to:

| Topic | File |
|---|---|
| Lesson authoring grammar + DOM | `_build/lesson-contract.md` |
| Lesson quality rules (plan, build, verify) | `_build/lesson-pedagogy.md` |
| Lesson metadata derivation, free/Pro rule | `_build/lessons-derive.md` |
| How to add a lesson to a track | `_build/HOW-TO-ADD-A-LESSON.md` |
| Which courses and lessons to build | `Plans/lessons-curriculum.md` |
| Tutorial frontmatter fields | `_build/frontmatter-spec.md` |
| PSEO derivation and formatting | `_build/pseo-derive.md`, `_build/pseo-formatting.md` |
| Prose voice | `_build/prose-voice.md`, `Plans/01_email_and_nurture/owner-voice-pack.md` |
| Email program design | `Plans/01_email_and_nurture/email-program-v2.md` |
| Email copy | `Plans/01_email_and_nurture/email-copy-book.md` |
| Windowed lessons | `Plans/01_email_and_nurture/windowed-lessons-implementation-plan.md` |

---

## 4. How content gets made

Every kind of content follows the same shape: a markdown source, a skill that
writes it, a deterministic gate that checks it, a fresh-eyes reviewer skill, a
publish skill, and a tracker JSON that makes batches resumable. A Python
script in `Scripts/` runs that chain, one fresh `claude -p` subprocess per
unit, so context never leaks between items.

### 4.1 Tutorials (Core / Further Reading / Exercise posts)

```
posts/<slug>.md -> _build/md2html.py -> _posts/<slug>.html -> build.py -> /<slug>.html
```

- Writer: `/write-post-interactive-v4`. Publisher: `/publish-post` or
  `/publish-tut`. Reviewer: `/verify-tut`. End to end: `/write-and-publish-v2`.
- Gate: `Scripts/tutorial_quality_check.py` (runs every R block for real and
  compares every `#>` line with real R output; R 4.6.0 is at
  `C:\Program Files\R`, not on PATH).
- Batch: `Scripts/batch_tutorials_v2.py` (writer + fact-check + publish).
- Tracker: `curriculum-status.json` (gitignored). Sidebar: `www/sidebar.json`
  is hand-curated; the sync is append-only. Internal links: `www/links.json`
  plus `_build/auto_link.py`; Further Reading card grids via
  `_build/fr_cards.py` and `/refresh-fr-cards`.
- Post types: C (in the sidebar), FR (not in sidebar, has `fr_parent`), EX
  (Practice Exercises section), PSEO, LESSON.

### 4.2 PSEO pages

- Tracker `pseo-status.json` (1,915 planned slugs, 200+ live). Writer
  `/write-pseo-v2`, gate `Scripts/pseo_quality_check.py`, batch
  `Scripts/batch_pseo.py` (Opus 5). Never `AskUserQuestion` inside a skill:
  the runtime is non-interactive.

### 4.3 Interactive track lessons (the step player)

```
lessons/<slug>.md -> _build/md2lesson.py -> _lessons/<slug>.html -> build.py -> /<slug>.html
```

- What to build: `Plans/lessons-curriculum.md`. One `## <course_id>` block
  per course with `(track: X; curriculum_id L.S0; landing X.html; access:
  free)  [roadmap §N]`, then numbered lessons with slug, focus and widget ids.
  Add a course, run `python Scripts/build_lessons_tracker.py`, then batch.
- Batch: `python Scripts/batch_lessons.py [--slug <lesson-slug> ...]
  [--course <course_id>] [--max N] [--plan-only] [--regenerate] [--dry-run]`.
  `--slug` repeats, one per lesson, and is the only form that works for a
  lesson that does not exist yet: `--course` resolves its lesson list out of
  `courses.json`, which is derived from the frontmatter of lessons already
  built, so it returns nothing for a new course. With neither flag it reads
  `lessons-status.json` and queues `pending` + `planned`, plus the failed
  states under `--regenerate`, which is the resume path. Per lesson:
  `/write-lesson
  --plan-only` -> `/check-lesson-plan` -> `/write-lesson --build` ->
  `/check-lesson` -> `/publish-lesson --skip-sync`. An already approved plan
  is honored, so `--plan-only` first lets the owner review plans before any
  prose exists. Model: **Sonnet 5** (`BATCH_MODEL`), effort xhigh.
- Gates: `Scripts/lesson_quality_check.py` (the no-blank-slide rule: teaching
  steps carry a visual) and `Scripts/verify_lesson_webr.mjs` (runs every R
  block in a real browser R session). `Scripts/voice_lint.py` catches AI
  tells; `Scripts/prose_flow_check.py` measures prose flow (exemplar: mean
  sentence 14.6 words, 53% short sentences).
- Widgets are picked from the library in `www/lesson-widgets/` (bundled by
  build.py into `lesson-widgets.bundle.js`); a lesson never hand-writes a
  simulation. Every widget must also show runnable R beside its visual.
- **Catch, fix, then advance.** `batch_lessons.py` wraps the build and publish
  stages in `run_stage()`: it verifies the artifact (the exit code of
  `claude -p` proves nothing), and on a miss runs the deterministic fixers in
  `Scripts/lesson_autofix.py`, re-runs the gate, and retries the stage once
  (double budget after a timeout) before marking the lesson failed. Add a
  mechanical fix to the fixer registry; judgment fixes stay in the skills.
  The converter (`_build/md2html.py`) folds stray `#>` output lines into
  their fence and can no longer hang on an unparsed line.
- `--regenerate` without `--slug` retries EVERY failed entry in the tracker,
  including old ones; always pair it with `--slug`.
- `/publish-lesson` pushes to the CURRENT branch, never master unless told.
  Track builds run on a branch like `lesson-ts-foundations-2-8`, then merge.
- Track keys and roadmap pages: `foundations`, `analyst`, `ds`, `ts`,
  `researcher`, `developer` (see `_build/HOW-TO-ADD-A-LESSON.md`). The lesson
  player's left rail shows the section and the whole track (`www/lesson-mode.js`).
- Owner hand edits: edit `lessons/<slug>.md` directly, then say the word and
  `python Scripts/publish_edits.py` rebuilds, publishes, and harvests the
  before/after pairs into the skill's `owner-edits.md` so the writer learns.
  It refuses to run while a batch is running.

### 4.4 Windowed lessons (the email mini courses)

- A daily nurture email is the key to a short private lesson, open for three
  days (Pro bypasses the window). Mini courses award badges, never
  certificates. Registry: `functions/_data/mini-courses.json` (87-entry
  calendar; an entry with a `slug` is built and gated by the middleware).
  Email copy: `functions/_data/nurture-emails.json` ("copy is the promise";
  the driver refuses a seq without copy).
- Driver: `python Scripts/batch_windowed.py --seqs N,M --max K` (always pass
  `--max`; it defaults to 1). Stages: plan -> plan review -> build -> voice
  pass -> review -> cover-vs-email gate -> gates -> publish. Model Sonnet 5
  (`BW_MODEL` overrides). `--rebuild --no-independence` archives the old
  version to `Scripts/briefs/rebuild-archive/<slug>/` and rewrites fresh.
  `--resume` is same-run only (stale briefs poison a later resume).
- State (2026-09-10): 48 built; 32 of them rewritten by Sonnet in the
  September rebuild program; seq 2 is the owner's handwritten lesson and is
  never rebuilt.

### 4.5 Exercise hubs, handbook, assessments, tools

| Content | Writer | Reviewer / gate | Publisher | Batch |
|---|---|---|---|---|
| Exercise hub (50/25/20 problems) | `/write-exercise-hub` | `Scripts/exercise_quality_check.py` | inside batch | `Scripts/batch_exercise_hubs.py` |
| Publishing Handbook chapter | `/write-handbook-chapter` | `Scripts/handbook_quality_check.py` + `/check-handbook-chapter` | `/publish-handbook-chapter` | `Scripts/batch_handbook.py` |
| Assessment bank (30 questions) | `/write-assessment` | inside the skill | branch `assessments` | manual |
| Calculator tool | `/write-tool` | `page_audit.mjs` design gate | branch `tools-v2` | manual |

---

## 5. Skills and scripts, which one when

Active skills (`D:\09_rstatisticsco\.claude\skills\`):

| Skill | Use it to |
|---|---|
| `write-post-interactive-v4` | Write one tutorial |
| `write-and-publish-v2` | Write and publish one tutorial |
| `publish-post`, `publish-tut` | Publish a tutorial (tut = factory version with gates) |
| `verify-tut` | Fresh-eyes review of a tutorial |
| `write-pseo-v2` | Write one PSEO page |
| `write-lesson` | Plan (`--plan-only`) or build (`--build`) one lesson |
| `check-lesson-plan`, `check-lesson` | Review a lesson plan, review a written lesson |
| `publish-lesson` | Publish a lesson to the current branch |
| `humanize-lesson` | Rewrite the prose of one published lesson. **The SOP is `AGENTS.md` section 5; follow it rather than inventing a sequence.** Two defaults, set separately: the voice standard is `--profile humanizer-teach` (since 2026-12-15, prose clarification licensed, every number, code block, directive and answer frozen, a wrong claim reported not reworded) and the worker is `--engine agy` (gemini-4-neon-high) since 2026-12-15; `--engine claude` is the old Sonnet path. A rewrite that drops more than 35% of the prose words is REFUSED and one over 25% warns (`--max-loss`, owner-set 2026-12-15); it is the only check here that looks for deleted teaching rather than altered teaching, and it is a bound, not a quality judgement, so the diff still has to be read. Every run, dry or published, is counted in the ONE site ledger at `D:\09_rstatisticsco\_build\humanize-ledger.json`, and what is in flight is in `_build/humanize-claims.json` beside it (both outside this repo since 2026-12-15; the old in-repo `_build/humanize-ledger.json` is a dead per-branch copy). `--install` requires `--author`, the model that wrote the prose |
| `write-exercise-hub` | Write one exercise hub |
| `write-handbook-chapter`, `check-handbook-chapter`, `publish-handbook-chapter` | Handbook chapters |
| `write-assessment` | One 30-question section assessment |
| `write-tool` | Build or rebuild one calculator |
| `refresh-fr-cards` | Re-render Further Reading card grids |

Deprecated versions sit in `.claude/skills/Archive/`. Since Claude Code CLI
2.1.207, `claude -p "/skill"` no longer resolves; the batch scripts inline
the SKILL.md instruction as the prompt.

Scripts you will actually run:

| Script | Does |
|---|---|
| `Scripts/batch_lessons.py` | Track lesson factory |
| `Scripts/batch_windowed.py` | Windowed lesson factory |
| `Scripts/batch_tutorials_v2.py`, `batch_pseo.py`, `batch_exercise_hubs.py`, `batch_handbook.py` | The other factories |
| `Scripts/publish_edits.py` | Publish the owner's hand edits to lessons |
| `Scripts/build_lessons_tracker.py` | Rebuild `courses.json` + `functions/_data/pro-lessons.json` from lesson frontmatter (it does NOT touch `lessons-status.json`) |
| `Scripts/batch_lessons.py`, `Scripts/verify_state.py` | Own `lessons-status.json`, the per-worktree run state (gitignored) |
| `Scripts/update_mini_registry.py` | Mark windowed lessons built in the registry |
| `Scripts/verify_state.py` | Reconcile every tracker with disk and git |
| `Scripts/prose_flow_check.py`, `voice_lint.py` | Prose quality measurements |
| `Scripts/humanize_status.py` | Which lessons `humanize-lesson` has rewritten and how many times, under which version of its rules, and what is being rewritten right now. Reads the workspace ledger and claim files. `--todo` lists the lessons never run, `--claims` what is in flight or died mid-run, `--verify` compares the archived text of each published run against the prose on disk and groups what differs by the branch it was made on |
| `_build/build.py` | Build every page (5 to 10 minutes) |
| `_build/build_with_pagefind.py` | What Cloudflare runs on every push |

---

## 6. Access and Pro (how gating works)

**The rule.** A lesson is free when its track level is 1 or its course sits
in section 1 of the roadmap (the `[roadmap §N]` tag in the curriculum file;
the middle digits of a curriculum id encode the section as N0, so 5.10.x is
section 1). Everything from section 2 on is Pro. No tasters. The writer sets
`lesson_access` explicitly in the frontmatter. Free lessons still need a
signed-in account after the first two of a course.

**Where it is enforced.** `functions/_middleware.ts` looks up the page in
`functions/_data/pro-lessons.json` (slug -> track). For a Pro page it works
out who is asking and their scope ("0", "all", or one track key), and if the
scope does not cover the track it strips every step after the second before
the HTML leaves the edge (`data-stripped="1"` on the body). The paid text
never reaches a non-entitled browser. Scope is cached in KV
`prolesson:<uid>` for five minutes; the Paddle webhook deletes it on any
change.

**Who is asking (since 2026-09-10).** `/api/me` sets `rsc-id`, an httpOnly
cookie signed with `EDGE_ID_SECRET` that holds only the user id and an expiry,
30 days, refreshed on every call. The middleware trusts it first and falls
back to a bearer token. `/api/auth/signout` clears it and auth-hydrate calls
that on sign-out. The old client-set one-hour token mirror (`rsc-at`) is
retired; it caused paying members to see the Pro wall flash.

**Entitlement.** `functions/_lib/entitlement.ts` is the one place that says
whether a user is Pro and why: `users.pro_until` (unix time, -1 = lifetime)
or an active team seat. Single Track buyers get their track in KV
`tracks:<uid>`; no key means all tracks. `functions/_lib/plan.ts` turns that
into the `plan` block `/api/me` returns for the pricing page.

**In the browser.** `www/auth-hydrate.js` fetches `/api/me` and sets
`body.state-anon` or `body.state-pro` (signed in) plus `body.pro` (paying)
and `body.lifetime` (Lifetime member; the navbar's pricing button hides only
for them, since everyone else can still upgrade).
The lesson player holds the wall for any signed-in visitor until hydration
answers, then either reloads once for the full page or shows the wall. Pro
viewers of a roadmap see "Soon" on unbuilt items instead of a pricing link
(`www/roadmap-role.js`).

**Pricing page for members** (`www/pricing-pro.js`, wording in
`_mocks/pricing-pro-state.html`): "Your plan." headline, a banner with the
plan and renewal date, Manage billing (Paddle portal), "Included in your
plan" on lower tiers, Upgrade to All-Access (same subscription, prorated,
`POST /api/billing/upgrade`, preview then confirm), Go Lifetime with the
unused months taken off at checkout (`POST /api/billing/lifetime-credit`
mints a one-use flat discount; the webhook cancels the old subscription when
Lifetime lands). No track switching.

**Data Analyst 30-day pass** (live 2026-09-17, `flag:da-pass` on). Sections
2 to 9 of the DA track are Pro; every account gets them free for 30 days.
The clock is claim-to-start: it begins the first time the member opens a
lesson past section 1 (`pass_claimed_at`), not at signup. `functions/_lib/
pass.ts` resolves the state, `/api/me` returns it under `pass`. On day 27 the
brain mints a personal 23% code (72 hours, `passcode:<uid>` in KV, a real
Paddle discount on the four individual prices) and the wall and the pricing
page both show it, so the email and the site tell the same story.

**The Pro wall sells in place** (since 2026-09-17). A signed-in free member
who hits a Pro lesson sees the localized price, "Unlock with All-Access"
straight into Paddle (`www/checkout.js`, one-click checkout any page can
use), an "All plans" link, the refund line, and their coupon if one is live.
The player also writes a `pro_wall_hit` intent signal; the brain follows up
by email 30 minutes to 24 hours later (template `wall`, `flag:wall-email`,
once per lesson, 14 days apart, three lifetime).

---

## 7. The app layer

**Stack.** Supabase Auth (magic link, Google, GitHub; JWT verified at the
edge via JWKS, ES256), Cloudflare D1 (`DB`, database `r-stats-prod`; preview
uses `r-stats-dev`), KV (`KV`, flags, caches, scopes), R2 (`CERTS`,
`AVATARS`, `EXPORTS`, `COURSE_MEDIA`), Paddle (payments), ZeptoMail
(transactional email), Cloudflare Email Routing (inbound mail, forwards to
Gmail; the owner replies from Gmail send-as), GA4 with Consent Mode plus
Cloudflare Web Analytics.

**Flags.** KV key `flag:<name>` = `on`. Inventory in `functions/_lib/flags.ts`.
The ones that matter: `email-live` (on since 2026-08-22), `email-engine`
(master kill), `price-alerts`, `exercise-meter` and `da-pass` (dormant until
the flip), `paywall`, `certs`. Flip with
`npx wrangler kv key put --binding KV flag:x on --remote` (`--remote` is
required; the default is a silent local store).

**Secrets.** `npx wrangler pages secret put NAME --project-name
r-statistics-co [--env preview]`. Values are in `D:\09_rstatisticsco\.env`.
Never commit them. `.dev.vars.example` lists every name.

**Endpoints** (`functions/api/`), grouped:

| Area | Routes |
|---|---|
| Session | `/api/me`, `/api/auth/signout`, `/api/_auth-config`, `/api/me/sessions*` |
| User data | `/api/me/{profile,avatar,saved,reading,stats,daily,shelf,tracks,verify-work,signup-context}`, `/api/save/<slug>`, `/api/read/<slug>`, `/api/feedback`, `/api/contact`, `/u/<handle>` |
| Exercises | `/api/exercise/<hub>/<id>/attempt`, `/api/exercise/backfill`, `/api/me/exercises`, `/api/me/meter` |
| Billing | `/api/billing/{portal,upgrade,lifetime-credit}`, `/api/price-alert[/stop]`, `/api/signal`, `/api/notify/checkout`, `/api/waitlist` |
| Teams | `/api/teams/me`, `/api/teams/<id>/{invites,members,seats,transfer,portal,progress}`, `/api/teams/invites/accept` |
| Certificates | `/api/cert/mint`, `/api/cert/<id>/{badge.json,revoke,unrevoke,regenerate-name}`, `/cert/<id>`, `/badge/<id>`, `/api/certifications/alumni`, `/.well-known/did.json` |
| Email | `/api/email/{open,click,unsubscribe,join-series,pause,vote,intent}`, `/api/me/{email-optin,email-prefs}`, `/api/nurture/{catalog,course-status}`, `/api/recap/unsub` |
| Admin | `/api/admin/{stats,email-stats,email-plan,seq-plan,email-copy,user-stats,recovery-test}` behind `/admin/*.html`, gated by `ADMIN_EMAIL` |
| Webhooks, cron | `/api/webhooks/{paddle,supabase,zeptomail}`, `/api/cron/email-brain` |

Every API response is `Cache-Control: private, no-store`. State-changing
endpoints take a Bearer token, not a cookie. Webhook handlers are idempotent
and verify signatures. D1 does not enforce foreign keys.

**Pages.** `dashboard.html` (two rooms: Today and What you're building),
`account.html`, `account-billing.html`, `account-certificates.html`,
`team.html`, `signin.html` (plus the sitewide sign-in modal), `pricing.html`,
`certifications.html`, `verify/`, `admin/analytics.html`, `admin/email.html`.

**Certificates.** Track certificates are minted server side, verifiable at
`/cert/<id>`, exportable as Open Badges 3.0. Windowed mini courses award
badges at `/badge/<id>`. Certificate names on the Courses dropdown mirror
the track pages; Forecaster and ML Engineer have no mintable cert track yet.

---

## 8. Money and email

**Paddle** is the merchant of record (approved 2026-07-21). Checkout opens
from `pricing.html` with `customData` naming the user, plan, term and, for
Single Track, the chosen track. `functions/api/webhooks/paddle.ts` turns
events into `users.pro_until`, the `subscriptions` mirror table, the
`tracks:<uid>` scope, and Teams orgs. Lifetime is a one-time transaction.
Parity prices live on the Paddle price entities themselves. Rollback tags
exist (`checkpoint-pre-paddle`). Sandbox keys contain `_sdbx`; always check
Paddle docs before writing Paddle code.

**Offers.** Price alerts: the "Email me if there is ever a discount" band
writes a `price_alerts` row and asks when they hoped to start (today, this
week, this month, someday). It is on exactly two pages, `pricing.html` (an
inline band plus the `wbar` whisper bar) and `lesson-locked.html` (the daily
lesson expiry page). It is NOT on the Pro lesson wall: `www/lesson-mode.js`
has no `data-palert`. An answer of "today" mints and sends from the click
itself; every other answer waits for the hourly sweep. Either way the sweep
creates a single-use 23% Paddle code, sends it, reminds at T-24h, and closes.
To send one early:
`UPDATE price_alerts SET offer_due_at=strftime('%s','now') WHERE id=N AND offer_sent_at IS NULL`
via `npx wrangler d1 execute r-stats-prod --remote --json --command "..."`.
Cart recovery sends a 15% code 2 to 48 hours after an abandoned checkout.

**Email engine.** User actions never send email directly. Once an hour the
brain (`functions/_lib/brain.ts`, triggered by the tiny Worker in
`workers/email-brain/`) derives every user's state from the database, picks
at most one non-account email per user per day, sends it through ZeptoMail,
and writes a ledger row. Lifecycle emails are plain personal notes from
"Akshay from r-statistics.co" (akshay@). Receipts come from noreply@. Cart
recovery and support from support@. Tracking is first party (open pixel,
click redirect, signed unsubscribe). Dashboard: `/admin/email.html`. All
email plans and copy live in `Plans/01_email_and_nurture/`.

**The flip** happened 2026-09-17: 39 DA lessons regated, `flag:da-pass`,
`flag:exercise-meter` and `flag:wall-email` on. The announcement email
(template `flip`) is a one-time broadcast: set KV `flip:at` to the go-live
unix time and `flag:flip-broadcast` on; the brain mails every account
created before that time, 150 per hourly run, once each (ledger key `flip`).
Turning the flag off pauses it; the ledger means nobody is mailed twice.

**Pricing page for a free member** (`www/pricing-pro.js`): a personal line
under the headline naming the lesson they finished and the next Pro lesson
(read from the browser's course progress plus `/courses.json`), the pass
coupon banner when one is live, and "14-day full refund. Or $9 a month." under
each plan button. There is no pricing deadline: the 2026-10 pricing redesign
(8d6170e0d2, 2026-10-05) removed the founding rate and its `FOUNDING_ENDS`
date on purpose, and the page makes no founding or deadline claims. Emails
must not invent one either.

---

## 9. Frontend assets, caching, build, deploy

**Design system.** Body Inter, titles Inter Tight (700, with a 900 italic
accent), IBM Plex only inside tutorial pages, monospace only for R code.
Green `#1f7a55`, deep green `#0d3826`, ink `#0f1a2b`. Sharp corners on the
pricing family. Never emoji, eyebrows, stat-triplet copy or em-dashes.
Never publish a testimonial without provenance.

**Sitewide scripts** (loaded by nearly every page): `auth-hydrate.js`,
`site-nav.js` + `site-nav.css`, `roadmap-nav.js` (the Courses dropdown),
`practice-nav.js`, `tutorials-nav.js`, `signin-modal.js`, `signin-nudge.js`,
`persona-menu.js`, `google-onetap.js`, `xp-chip.js`, `consent-banner.js`,
`toc.js`, `webr-init.js`, `engagement.js`. Lesson pages add
`lesson-mode.js`, `lesson-widgets.bundle.js`, `exercise-api.js`. Exercise
hubs add `exercise-hub.js`. Page specific: `dashboard.js`, `account.js`,
`pricing-pro.js`, `price-alert.js`, `team.js`, `roadmap-role.js`,
`roadmap-f2.js`, `roadmap-curriculum.js`. Dead files still on disk:
`dashboard-page.js`, `lesson-shelf.js`, `roadmap-page.js`, `exercises-page.js`.
`_build/build_roadmap_f2.js` is stale: never regenerate roadmap pages with it.

**Frozen keys on short cache (edit the file, push, done; never bump):**
`roadmap-nav.js?v=9`, `roadmap-nav.css`, `roadmap-role.js?v=15`,
`google-onetap.js?v=2`, `site-nav.css?v=17`, `site-nav.js?v=9`,
`signin-modal.js?v=1`, `persona-menu.js?v=6`, `auth-hydrate.js?v=17`,
`pricing-pro.js?v=1`. The `_headers` rule needs the `! Cache-Control` detach
line. Propagation is up to four hours (zone browser TTL floor).

**Everything else under `/www/` is immutable for a year.** `build.py`
content-hashes `lesson-mode`, `engagement`, `exercise-hub`, `toc`, `webr-init`
and the bundles (`?h=`), so a change to those means a full rebuild and a
commit of every page that references them. `dashboard.js?v=9` is poisoned at
the edge; the live key is v=10.

**Build.** `python _build/build.py` regenerates every page from
`_build/template.html` (5 to 10 minutes), minifies JS/CSS (needs `rjsmin` and
`csscompressor` in `requirements.txt`, otherwise production silently serves
raw files), writes sitemap and feed, and restamps hashes. Cloudflare runs
`_build/build_with_pagefind.py` on every push.

**Deploy.** Push to master = production. Push any branch = preview at
`https://<branch>.r-statistics-co.pages.dev/` (dev database, magic link only;
Google sign-in on a preview lands on the live site). Deploy propagation is
per file, not atomic. Verify with probe keys (rule 8), then touch real keys.
Safe revert: `git revert <sha>` and push, never reset.

**The `.html` URLs are preserved** by the middleware (Cloudflare would
otherwise redirect to extensionless). Source paths (`_build/`, `_posts/`,
`Scripts/`, `Plans/`, `_mocks/`, `wrangler.toml`, `schema.sql`) return 404
through the same middleware denylist.

---

## 10. Recent changes (September 2026)

- **Sonnet 5 is the lesson writer** for both factories (owner preference on
  three blind comparisons, 2026-09-09). 32 windowed lessons were rewritten
  fresh with Sonnet, old versions archived. Sonnet satisfices: the read-before-
  write adjacency instruction is honored probabilistically; the planner
  sometimes omits References; accepted.
- **Access policy unified**: section 1 of every track free for signed-in
  users, sections 2+ Pro, no tasters. DS regated to match (40 lessons moved
  to Pro). `roadmap-f2.js` hybrid map now covers `ts`.
- **Forecaster track** (`ts`, 16 sections, 99 items): section 1 (8 lessons)
  built on branch `lesson-ts-foundations-2-8`; lesson 1 live on master.
  Plans are created and reviewed before building (`--plan-only`).
- **Owner edits loop**: `Scripts/publish_edits.py` + `owner-edits.md`
  harvesting (37 pairs so far).
- **Pro-aware access** (live 2026-09-10, commit 4fc47b4436): signed identity
  cookie, member pricing page, in-place upgrade, Lifetime credit, Soon rows,
  no-flash player, `auth-hydrate.js` v17 swept across 2,000 pages and moved
  to the short-cache list. Verified by an 83-check local harness
  (`wrangler pages dev` + seeded local D1 + Paddle sandbox + Playwright).
- **Support**: guyenmai@r-statistics.co routes through Cloudflare Email
  Routing to Gmail; replies go out via Gmail send-as (smtp.gmail.com app
  password). DMARC is still `p=none`. Since 2026-10-18 Guyen also SENDS the
  buying mail: every `offers` email, cart recovery and the contact centre
  (`senderFor()` in `_lib/email-templates.ts`); Akshay keeps the lessons and
  knowledge. The zone catch-all drops unknown addresses, so a new sender
  address needs its routing rule before it sends.
- **Offers**: a "today" answer now sends from the click (the intent link runs
  the sweep against that one row through waitUntil); the rest still go at the
  next hourly run. Expedite lever documented in section 8.
- **Conversion stack** (live 2026-09-17, commit 5b70bbfff7): the flip (DA
  sections 2 to 9 Pro, claim-to-start pass, day-27 coupon, announcement
  broadcast), the pricing page for free members (personal next-lesson line,
  real founding date, refund and monthly price under the buttons), and the
  wall that sells in place (one-click checkout, wall follow-up email). The
  pass emails moved: 23-25 nudge, 26-28 coupon, day 29 last day, 30-32
  landed (the old "day 30 and still active" condition could never fire).
  Verified by a 22-check local harness; copy in
  `Plans/01_email_and_nurture/email-copy-book.md` (2c, 3e, 4 marked BUILT).

Older milestones (dates): DNS cutover to Cloudflare 2026-06-11; interactive
lessons live 2026-06-26; Paddle approved 2026-07-21; Teams 2026-07-19;
email engine live 2026-08-22; dashboard B6 2026-08-26; pricing "C + D" style,
parity pricing and price alerts 2026-08-29; homepage v2 2026-08-30.

---

## 11. Known gaps and open decisions

- Researcher sections 1 to 4 are mid-build on an unmerged branch, so the live
  roadmap advertises them with nothing behind them; see
  `Plans/researcher-lessons-plan.md` for the branch, the arc and the open
  decisions. Later researcher sections, and the whole R Developer roadmap,
  advertise Pro items with no lessons at all (Pro viewers see "Soon").
  Researcher cert name mismatch stands ("Applied Statistics with R" vs
  mintable "Statistics for Data Science").
- The flip announcement broadcast waits for the owner's go (`flip:at` +
  `flag:flip-broadcast`). Next on the list: daily-series sales spine,
  certificate progress line on the dashboard, verified testimonials,
  employer letter, weekly cohort table.
- ML Engineer track: designed, not built.
- Standalone free courses inside the DS roadmap (random forest, LLM agents):
  left free pending the owner's call.
- Windowed lessons: copy exists through seq 57; seq 58+ needs copy before
  batching. ARIMA-Mini-6 five-quiz trim and the Inference-Mini-2 reviewer
  pass are open.
- Lifetime credit is issued in the subscription's currency; a checkout that
  localises to another currency will refuse the code (handle by hand).
- Six windowed lessons hand-edited by the owner are uncommitted in the main
  checkout; publish only on the owner's word with `publish_edits.py`.
- Comments (Giscus, GitHub-only), upvotes and the leaderboard are not built.
- Backlog: retention crons for `audit_log`, `webhook_events`,
  `exercise_attempts`; rate limits on `/api/me`; request ids in errors.

---

## 12. Tutorial code style (unchanged)

Use `<-`, show output as `#>` comments, `library()` in the first block,
built-in datasets, one concept per block (5 to 25 lines), blocks share state
across a page. Prefer deterministic packages (rpart, lm) so `#>` output is
exact in the browser. Never name WebR in public copy.
