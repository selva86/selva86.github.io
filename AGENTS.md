# Rules for any agent working in this workspace

This file is TRACKED, which is what puts it in every worktree and every
clone. It was gitignored until 2026-12-15, and that is why no worktree had a
copy. Both `CLAUDE.md` files import it.

Because it is tracked in a PUBLIC repo, it is public. Rules only: no secret
values, no internal keys, nothing you would not post.

The site repo is **public** and **deploys to production from master**. Read
this before touching anything. A `pre-commit` and a `pre-push` hook enforce
the items marked ENFORCED; the rest are on you.

## Where things live

Paths are relative to the workspace `D:\09_rstatisticsco\`. This table is not
a description, it is a contract: `Scripts/check_canonical.py` reads it on
every commit and fails if a file is missing, or if a copy of it turns up
somewhere the table did not put it. **Move a file and update this table in
the same commit**, or the next commit will refuse.

| thing | canonical path | other copies |
|---|---|---|
| agent rules (this file) | `selva86.github.io/AGENTS.md` | backup copy in the private repo, see below |
| repo guide | `selva86.github.io/CLAUDE.md` | backup copy in the private repo, see below |
| workspace guide | `CLAUDE.md` | backup copy in the private repo, see below |
| humanize ledger | `_build/humanize-ledger.json` | none |
| humanize skill | `.claude/skills/humanize-lesson/` | none |
| voice standards | `.claude/skills/humanize-lesson/standards/` | vendored; see that folder's README for the source and commit |
| interactive lesson skill | `.claude/skills/author-interactive-lesson/` | none |
| secrets | `.env` | none |

**The backup copies are declared, not accidental: do not delete them.**
`selva86.github.io` is public, and the workspace guide sits above every git
repo here and has nowhere in it to be committed to, so every rule file is also
tracked in the private `rsc-factory` repo under `.claude/guides/`. They are
copies kept honest by a check, not links trusted to be the same file: the
hardlink scheme that preceded them broke silently and left the private repo
three months stale. Verify with `python .claude/sync_private.py --check`.

Two habits that keep it true. **Never move a file without deleting the
original in the same commit**: every duplicate this check was built to catch
came from a move that was really a copy. **Every vendored copy carries a
provenance line** naming its source repo, tag and commit, so drift can be
proved with one `md5sum` instead of argued about.

## 1. Never

- `git clean`, `git stash`, `git stash pop`, `git gc --prune`,
  `git worktree prune`, `git reset --hard`.
  This repo has **42 linked worktrees sharing one stash stack and one object
  store**. Untracked files here are load-bearing, not junk: `.claude/`,
  `curriculum-status.json`, `lessons-status.json`, `post_queue.json`,
  `post_plans/` and several `_build/` state files are all gitignored on
  purpose. A clean destroys project memory with no recovery.
- `git add -A`, `git add .`, `git commit -a`. Stage explicit paths, always.
- Commit or push to **master**. Work on a branch, push, stop. ENFORCED.
- Change a `?v=N` key on any `/www/` asset, or request a versioned asset URL
  that has not deployed yet. Either one caches the wrong body at the edge
  **for a year**, on a live site, with no way to undo it. ENFORCED on push.
- Touch `.env`, any Paddle endpoint, the `r-stats-prod` database, production
  KV, or anything under `functions/` that decides entitlement. ENFORCED
  for `.env`.
- Read or write any other checkout of this repo, even if a path looks
  familiar. There are 42 of them and they are on different branches.

## 2. Before every commit

```
git checkout -- tools/          build.py restamps ?h= there; that churn must
                                never land. ENFORCED
git status --porcelain          read it. If a file you did not mean to touch
                                is staged, stop and ask.
```

The hooks will also refuse: an em-dash added to content, the literal `WebR`
added to a content source, a merge conflict marker, and a staged `.env`.
Each refusal prints the override to use when the hook is wrong. Do not reach
for `--no-verify`.

## 3. Writing and UI design

- **No em-dashes anywhere.** Comma, colon, or a new sentence. ENFORCED.
- **Never write "WebR"** in anything a reader sees. Say "interactive R" or
  "run the code in the page". ENFORCED in `lessons/*.md` and `posts/*.md`.
- **No eyebrow text ever, anywhere on the site.** Never place micro-labels,
  uppercase kickers, or category eyebrows above headings, cards, or modals.
- **No pills design ever, anywhere on the site.** Never use rounded capsule
  pills (`border-radius: 999px`) for tags, badges, statuses, or metadata
  strips. Use crisp architectural accents, clean inline typography, or sharp
  rectangular frames instead.
- No emoji, no stat-triplet marketing copy.
- Do not publish a testimonial, a price or a deadline that you cannot trace
  to a source in this repo.

## 4. Scope, and two agents sharing this repo

Claude Code and Antigravity (Gemini) both work here, concurrently or between
each other's sessions. Agreed 2026-12-15, both sides.

**One worktree per agent, no exceptions.** `_wt-agy-*` belongs to Antigravity.
Every other `_wt-*` belongs to Claude. `selva86.github.io/` is the main
checkout and neither agent commits there without being asked. Two agents
committing in one worktree has already corrupted staged files here once: one
agent's commit swallows the other's staged paths.

**Work only in the worktree you were opened in.** Never read or write another
checkout, even if a path looks familiar. There are 42 of them, on different
branches, and several hold unmerged work.

**Stay inside your brief.** Antigravity is here to humanize already-written
lesson prose and publish it to a branch. `functions/` (entitlement, gating,
the Paddle webhook), `www/` (frozen cache keys), `schema.sql`, `Scripts/` and
merging anything to master are out of scope unless the owner asks directly,
in his own words. A plan you wrote for yourself is not an owner request.

**Never edit or reinstall `Scripts/hooks/*`.** All 44 worktrees share ONE
hooks directory: `git rev-parse --git-common-dir` resolves to the main
checkout's `.git` from every one of them. So a hook you install or change
silently changes the other agent's behaviour in every branch at once, and the
other agent has no way to notice. If a hook is wrong, say so and leave it.

**Respect locks and running processes.** Do not delete `Scripts/*.lock` or
overwrite a `*-status.json` without first checking that no `python`, `node`
or `claude` batch is running. A batch can run for hours.

**Record state changes where they are durable.** `schema.sql` for any D1
`ALTER`, and the commit message for everything else. Not in this file and not
in `CLAUDE.md`: a rules file used as a change log grows unbounded and goes
stale, and nobody reads the bottom of it. Edit this file only when a RULE
changes.

Report anything that looks wrong outside your task; change nothing beyond
what was asked. Prefer removing to adding. Temporary files go in a scratch
directory, never the repo root.

## 5. The humanize job: the standard operating procedure

This is THE procedure for rewriting the prose of a published lesson, whether
one lesson or a whole track, whether you are Claude Code or Antigravity. Do not
build a second pipeline. This one already owns every part that is easy to get
wrong: the structural invariant check, the loss ceiling, the quality gate, the
browser R verifier, the page rebuild, the staging and the ledger.

**Call these scripts by absolute path; your working directory does not matter.**
Both `run.py` and `humanize_status.py` resolve the skill, the repo, the ledger
and the claim file from their own location on disk, so they behave identically
whether you call them from your worktree or anywhere else. Stay in the worktree
you were given. Nothing here asks you to work from `D:\09_rstatisticsco`
itself, which holds `.env` and all 42 worktrees.

The paths below are written in full for that reason. `<WS>` means
`D:\09_rstatisticsco` and `<REPO>` means `D:\09_rstatisticsco\selva86.github.io`.

### 5.1 Who writes the prose

**The worker is `gemini-4-hydrogen-high`, at effort high, in a fresh process
per lesson.** `run.py --engine agy` launches it. It was `gemini-4-neon-high`
until the owner moved it on 2026-12-18; Neon is still what to use for the
phase 1 audit in 5.2a, which is a read rather than a rewrite. One fresh process per lesson is
not a style preference: context from lesson 3 leaking into lesson 4 is how a
pass starts inventing consistency the lessons never had.

Either agent can start a run and the worker is the same either way, so a lesson
humanized from Claude Code and one humanized from Antigravity are the same
artifact, produced the same way, recorded the same way.

```
--engine agy      agy -p, gemini-4-hydrogen-high, effort high  THE DEFAULT
--engine claude   claude -p, claude-sonnet-5-5, effort xhigh
```

`agy` is the default in both `run.py` and `batch.py`, so a bare command gets
the standardized worker and the commands below name the flag only to be
explicit. In a batch the JUDGE stays on Claude whatever `--engine` says, so the
model that wrote a candidate is never the model that grades it.

**The voice standard is a separate axis from the engine, and it has its own
default.** `--profile` picks WHAT the prose should read like; `--engine` picks
WHICH binary writes it. Keep them apart: the same standard has to be runnable
on either engine or a comparison between them means nothing.

| profile | standard it applies | status |
|---|---|---|
| `humanizer-teach-v2` | as `humanizer-teach`, plus four more teaching rules: problem first and term second, the why and not only the what, advance rather than repeat, and a plain-words bridge into every widget and code block. The closing report must also name a wrong quiz key, a leaky `::check` regex or a misplaced widget | **THE DEFAULT** since 2026-12-18 |
| `humanizer-teach` | `standards/humanizer-5.0.0.md` plus teaching-clarity rules: prose clarification licensed, every number, code block, directive and answer frozen, a wrong claim REPORTED not reworded | superseded as the default on 2026-12-18, still supported, `--profile humanizer-teach` |
| `humanizer-plugin` | the same standard with this repo's constraints overriding it, facts LOCKED by forbidding any addition | superseded as the default, still supported, `--profile humanizer-plugin` |
| `house` | `standards/house-2026-12-01.md`, the project's own standard | superseded, still works, `--profile house` |
| `humanizer-plugin-facts` | as the plugin but the no-new-facts override lifted | REVIEW ONLY, refuses to publish |

So a bare `run.py <slug>` means: **the humanizer-teach-v2 standard, written by
gemini-4-hydrogen-high.** Both halves are deliberate. Neither is inferred from
the other, and `run.py --list-profiles` prints the current set with their
status.

**Never edit `briefs/humanizer-teach.txt` or `standards/humanizer-5.0.0.md`.**
`skill_version()` hashes the BRIEF plus the STANDARD and nothing else, so those
two files ARE the fingerprint every past ledger row is keyed on. The profile
JSON beside them is not hashed, so its description can be corrected freely. A
new standard is a new brief under a new name, which is exactly what v2 is.

**Why `humanizer-teach` replaced `humanizer-plugin` as the default.** The
plugin profile locks facts by forbidding the worker to ADD one, and that also
stops it REPAIRING a wrong claim it can see. Measured on
`What-a-Random-Variable-Really-Is`: the plugin run reported a contradiction
between two steps, returned to that exact sentence, rewrote it, and made the
contradiction more emphatic. `humanizer-teach` keeps every frozen element
frozen, licenses plain-language clarification, and requires a defect it must
not touch to be reported instead. On the same lesson it repaired four real
defects without changing a digit, by narrowing claims and renaming quantities,
and escalated the fifth. That started as one lesson and one run; as of
2026-12-18 it is 9 lessons published and live on master under
`humanizer-teach`, which is the one real course the caveat asked for.

**Why `humanizer-teach-v2` replaced `humanizer-teach` as the default.** Owner
decision 2026-12-18. v1 licenses clarification but says nothing about the
ORDER a lesson introduces things in, so its passes kept needing the same four
repairs supplied by hand: a term named before the problem it solves, a rule
stated without the why under it, a point restated either side of a widget, and
a code block dropped in with no plain-words bridge. v2 writes those four in,
and widens the closing report so a worker names a wrong quiz key, a leaky
`::check` regex or a misplaced widget rather than only a factual error.
Measured on two Applied Statistics lessons, both live on master 2026-12-18:
`The-Four-Distributions-Inference-Runs-On` 2415 to 2228 prose words (-7.7%),
frozen ok, gate 0 fail 0 warn, 7 content defects escalated to findings instead
of reworded; `Counting-Outcomes-Binomial-and-Poisson` 3030 to 2710 (-10.6%) on
`gemini-4-hydrogen-high`, frozen ok, gate 0 fail 0 warn. Two lessons is not a
track, and nothing in this pipeline weighs quality rather than conformance, so
the diff is still the only control on a pass that cut teaching.

**No profile can add a fact safely, because nothing checks for one.**
`frozen_check` compares numbers, headings, code, tables, LaTeX, directives,
quiz options and frontmatter. It reads no claims at all. Measured 2026-12-15:
a rewrite that invented an attribution, asserted a model was "guaranteed to
apply", and misstated what a limit theorem proves passed all nine checks and
exited 0. Rule 1 of every brief is therefore prose the worker must obey, not a
gate that will catch it. Treat a profile that licenses added facts as a
detector only, which is what `humanizer-plugin-facts` is for.

### 5.2 Before you start: the three things that waste a run

**One long-lived worktree per agent, reused for every lesson.** Not a fresh one
per run. `verify_lesson_webr.mjs` is the last gate before the build and needs
this repo's own `node_modules`, roughly 276 MB, so a fresh worktree costs that
much before it can publish anything. `run.py --publish` now refuses up front
when they are missing rather than after the worker has run, but the fix is
still `npm install` once in that worktree.

**The worktree must be current with origin/master.** `run.py --publish` refuses
a stale tree, because rebuilding a page from one silently reverts whatever the
missing commits changed in it and the diff would not show that.

**Check nobody else holds the lesson** (§5.5). Two agents rewriting one lesson
in two worktrees is a merge where the second silently wins.

### 5.2a The one-lesson pass, in three phases

Owner decision 2026-12-18, out of the two lessons that moved the default to
`humanizer-teach-v2`. A humanize run is the LAST of three phases now, not the
whole job. Both of those lessons needed a content fix before the prose pass,
and on `Counting-Outcomes-Binomial-and-Poisson` the structural repair took its
own commit and its own gate run before any rewriting began.

**Phase 1, pre-audit the lesson before any rewrite.** Read it for structural,
factual and regex defects: an arithmetic claim the lesson's own code
contradicts, a quiz option keyed wrong or given feedback that argues the
opposite, a `::check` regex with no boundary after a number so `120` passes a
check meant for `12`, a widget whose data disagrees with the prose beside it, a
concept used before the step that introduces it. Run the audit on
`gemini-4-neon-high`, or do it yourself as the parent agent. It is a READ: no
claim is taken, no run is recorded, and it costs a fraction of a rewrite.

**Phase 2, if the audit found anything, fix it in its own commit FIRST.** One
commit, titled `Fix structure and content defects in <slug>`, carrying only the
content repair, and it passes both gates before it lands:

```
python Scripts/lesson_quality_check.py lessons/<slug>.md
node Scripts/verify_lesson_webr.mjs lessons/<slug>.md
```

Separate from the prose commit on purpose, and not a matter of taste. A content
fix moves numbers, answers and code, which is precisely what `frozen_check`
exists to refuse, so folding it into a humanize run either fails that gate or
buries a real edit inside a prose diff nobody can review. Once it has landed and
the gates have passed, close the findings it answered:

```
python <REPO>/Scripts/humanize_status.py --resolve-findings <slug> \
    --repo-at <your worktree> --note "<what you actually fixed>"
```

**Phase 3, run `humanizer-teach-v2` once.** One pass,
`gemini-4-hydrogen-high`, strict `frozen_check`, by the mechanics in 5.3 below.
Once, not until it reads well: a second pass rewrites prose the first already
rewrote, so there is no longer a baseline to judge it against, and the ledger
ends up carrying runs where only the last one is live. If the one pass is
refused by a gate, read the diff and fix the cause, do not re-roll it.

Two things in `run.py` now refuse rather than carry on, both added 2026-12-18
after a transient 404 logged a clean-looking no-op: a worker that exits non-zero
for any reason other than quota or auth, and a pass whose diff is 0 lines. Both
put the lesson back, restore the stage the run found, record NO run, and build
nothing, with or without `--publish`. An unchanged lesson passes `frozen_check`
9 of 9 and `lesson_quality_check` at 0 fail 0 warn by definition, because
neither of them asks whether the prose changed.

### 5.3 One lesson

```
1. See the state of that lesson, including anything in flight:
       python <REPO>/Scripts/humanize_status.py --slug <slug>

2. Dry run. Nothing is committed and the lesson is put back afterwards:
       python <WS>/.claude/skills/humanize-lesson/run.py <slug> \
           --repo <absolute path to YOUR worktree> \
           --engine agy

3. READ THE DIFF. It is printed at the path the run names. This is the step
   that no gate replaces: the checks catch a wrong lesson, not a worse one.

4. Publish. Same command with --publish. It stages; it does not commit:
       python <WS>/.claude/skills/humanize-lesson/run.py <slug> \
           --repo <absolute path to YOUR worktree> \
           --engine agy --publish

5. Commit and push the branch yourself:
       cd <your worktree>
       git checkout -- tools/
       git status --porcelain          # read it before committing
       git commit -m "Humanize <slug> (gemini-4-neon)"
       git push -u origin <branch>

6. Report the preview URL and STOP:
       https://<branch>.r-statistics-co.pages.dev/<slug>.html
   Do not merge to master. That is the owner's step and the pre-push hook will
   refuse you anyway.
```

Installing a rewrite some other tool produced is the same procedure with
`--install <path> --author <model id>`. `--author` is required there and the
run refuses without it: on an install no worker ran, so `--model` would name a
model that did nothing, and a wrong attribution is worse than none because it
reads as a fact.

### 5.3a The whole lifecycle, including the parts you do not own

The six steps in 5.3 are yours. Two things happen after them that are not, and
neither was written down here until 2026-12-15, which is how `branch_pushed`
came to have 41 lessons queued behind it with nobody accountable.

**Stages are named, never numbered.** The names below are the literal values
`run.py` writes and `humanize_status.py` validates, so the file and the code
cannot drift apart. An earlier version of this section numbered them and
immediately contradicted itself, saying "nine stages" and "stage 8" above a
table numbered 0 to 5, because the steps a person performs and the states the
ledger stores are different counts of different things. Antigravity caught it.
Use the names.

| stage | who | recorded by |
|---|---|---|
| (the lesson is written and live) | `batch_lessons.py`, Sonnet 5 | `lessons-status.json`, not the humanize ledger |
| `in_progress` | `run.py`, at claim time | ledger + claim |
| `rewritten_dry` or `failed_gate` | `run.py`, dry run | ledger |
| `built_staged` | `run.py --publish` | ledger |
| `branch_pushed` | **you**, after your own `git push` | `--mark-pushed` |
| `live_on_master` | **the owner**, by merging | `--sync-master` |

After you push, record it. One command, and it is the difference between the
other agent seeing your work and not:

```
python <REPO>/Scripts/humanize_status.py --mark-pushed <slug> --repo-at <your worktree>
```

After a course batch, mark the whole branch in one call instead. It reads the
slugs out of the branch's own commit subjects, so there is nothing to type and
nothing to forget, and one forgotten slug would leave that lesson at
`built_staged` for good while the other eleven were right:

```
python <REPO>/Scripts/humanize_status.py --mark-pushed-all --repo-at <your worktree>
```

**`live_on_master` is the owner's and nobody else's.** Master IS production: the
Cloudflare deploy is immediate, per file rather than atomic, and neither agent
can verify the result for a Pro lesson, because a branch preview binds to the
dev database and strips every paid step. An agent merging would be shipping
something it cannot read. The pre-push hook refuses master and prints its own
override; treat the refusal as the rule, not the override as a door.

**One course per branch, 5 to 12 lessons.** Not a 40-lesson branch, and not two
courses on one branch either. A merge is a unit of review, and a unit nobody can
review does not get merged: that is exactly how 41 lessons ended up sitting on
`humanize-researcher`. Do not start the next course until the last one is merged
or the owner has parked it.

**After the owner merges, the branch is finished: delete it and start the next
one off `origin/master`.** A branch kept alive across courses drifts behind
master, and a humanize run on a stale tree silently reverts whatever the missing
commits changed in the page it rebuilds. `_wt-agy-oec` reached 49 commits behind
that way. So:

```
git -C <your worktree> fetch origin
git -C <your worktree> checkout -b <next course branch> origin/master
git push origin --delete <the merged branch>
```

Reusing the same long-lived worktree is still right (§5.2, `node_modules` costs
276 MB). It is the BRANCH that is per course, not the worktree.

`--sync-master` promotes every pushed lesson that has actually reached master,
and prints what has not, grouped by the branch that needs merging. It decides
by commit ancestry and a `Humanize-Run:` trailer, never by comparing text: the
prose on master legitimately differs from the archived rewrite in most cases,
because gating sweeps and later fix commits edit these files afterwards.

### 5.4 A whole track

`batch.py` rewrites each lesson in a fresh cold worker, runs the same gates and
the same ceiling as a single run, publishes, and commits one lesson per commit.

```
python <WS>/.claude/skills/humanize-lesson/batch.py \
    --repo <absolute path to YOUR worktree> \
    --course <course id prefix, e.g. ts-> \
    --dry-run                      # see the queue first, always
```

Drop `--dry-run` to run it. `--stop-after N` gives a checkpoint. A batch runs
for hours; do nothing else in that worktree while it does, because a
concurrent commit can swallow a worker's staged files.

**`--candidates 1` is the default** (owner decision, 2026-12-15): one cold
rewrite per lesson, one retry if a gate refuses it, no judge. `--candidates 2`
produces two independent rewrites and has a third session pick the winner, with
every quote in its verdict checked against the file it is attributed to.

Two is roughly three times the cost and is **the only check in this pipeline
that weighs quality rather than conformance**. Everything else asks whether the
rules were followed; the judge asks which rewrite is better. At one candidate
the reader of the diff is the only thing in that role, so for a track nobody
will read lesson by lesson, either use two or tighten `--max-loss`.

A batch stops cleanly and counts nothing against a lesson when the account runs
out of quota or is signed out. Re-run the same command when it is clear: the
ledger knows what is done and the queue resumes where it stopped.

### 5.5 Knowing the state from a cold start

Two files, both at workspace level, both outside this repo, both readable by
either agent from any worktree:

| what | where | answers |
|---|---|---|
| ledger | `_build/humanize-ledger.json` | every run that FINISHED: when, which model, which standard, words before and after, gate result, archive path, which run is live |
| claims | `_build/humanize-claims.json` | what is being rewritten RIGHT NOW, by which engine, at which stage, in which worktree, and what a dead run died doing |

```
python <REPO>/Scripts/humanize_status.py                 # the whole site, plus claims
python <REPO>/Scripts/humanize_status.py --slug <slug>   # one lesson, full history
python <REPO>/Scripts/humanize_status.py --todo          # NEEDS WORK: no live run
python <REPO>/Scripts/humanize_status.py --never-run     # no ledger entry at all
python <REPO>/Scripts/humanize_status.py --claims        # only what is in flight
python <REPO>/Scripts/humanize_status.py --verify        # ledger vs this tree
python <REPO>/Scripts/humanize_status.py --sync-master   # what has reached production
```

**`--todo` and `--never-run` are not the same question, and the difference
matters because `batch.py` queues from `--todo`.** `--todo` means no run of the
lesson is marked live, so it includes a lesson that was attempted and refused,
or attempted and only ever dry-run. `--never-run` means no ledger entry exists
at all, which is what `--todo` meant until 2026-12-15. Under the old meaning a
lesson with two failed runs counted as DONE and was silently dropped from every
track batch, never to be retried. Four lessons were in that state.

Never edit either file by hand. `run.py` writes both.

`--verify` is worth running before you believe a `published` flag. It compares
the archived text of the run marked published against the prose on disk, and
groups what differs by the branch the run was made on, so unshipped work on an
unmerged branch reads as unshipped work rather than as a bug.

### 5.6 The loss ceiling, and what to do when it fires

**A rewrite that drops more than 35% of the prose words is refused, and one
over 25% prints a warning.** Owner decision, 2026-12-15, after reading the
compressed output and judging that it reads well. Do not tighten it without
asking him.

This is the only check in the pipeline that asks whether too much went
MISSING. Every other one asks whether enough CHANGED: `batch.py` wants at least
20% of paragraphs and 50% of steps touched, because the failure it was built
for was a lazy pass that rewrote one step in twelve. Deleting text scores well
on both of those, so without a ceiling the floors actively reward the worst
failure mode.

What the ceiling does NOT do is judge quality. Measured 2026-12-15 on a rewrite
that deleted 39.7% of a lesson, `frozen_check` passed 9 of 9 and
`lesson_quality_check` passed with 0 fail and 0 warn. Both gates verify that
nothing was ALTERED; neither has any notion of content simply being absent. So
between a clean gate and a 35% cut, **the only control is a person reading the
diff**, which is why that is a numbered step in 5.3 and not advice.

That holds for one reviewed lesson. It does not hold for an unattended track,
where nobody reads 85 diffs: pass a tighter `--max-loss` for a batch that will
not be reviewed lesson by lesson.

When it fires, the run is archived and the lesson is put back. Read the diff it
names. If the cut really was padding, re-run with a higher `--max-loss` and say
why in `--note`.

### 5.7 When a run dies

A worker killed mid-pass writes no ledger entry, so the lesson would otherwise
read as never attempted. The claim is the breadcrumb: it survives the death and
names the stage the run never came back from.

```
python <REPO>/Scripts/humanize_status.py --claims    # DIED rows name the stage
git -C <worktree> status --porcelain                # is a half-rewrite sitting there?
git -C <worktree> checkout -- lessons/<slug>.md     # put it back if so
python <REPO>/Scripts/humanize_status.py --drop-claim <slug>
```

Then re-run normally. A claim older than 90 minutes whose process is gone is
treated as stale and the next run takes it over by itself, recording what it
took over from.

### 5.8 The rules that do not bend

- **Prose only.** Never a number, a heading, a code block, a `#>` output line,
  a `::` directive, a widget config or a quiz answer. Nine frozen-element
  checks compare all of them and reject the run.
- **Never put an apostrophe inside a `::` directive's JSON.** A widget config
  is rendered into a single-quoted HTML attribute, so `"Organic's rate"` in a
  label breaks the page. This cost four wasted rewrites before it was written
  down. Apostrophes in ordinary prose are fine.
- **Never write "the rest of the lesson"** or any phrase where the lesson
  describes its own structure. Say what the reader will do.
- **Never bypass a gate.** Not `--no-verify`, not a hand-edited ledger. Each
  refusal prints the override to use when the check is genuinely wrong.
  `publishable: false` now holds BOTH doors: `run.py --publish` refuses it and
  `humanize_status.py --publish-run` refuses it too. Until 2026-12-15 only the
  first door asked, and a review-only rewrite reached a branch by being dry-run,
  committed by hand, then flipped with that flag.
- **Do not publish to master.** Push the branch, report the preview URL, stop.
- **Do not humanize tutorials.** This pipeline is for `lessons/*.md` only.
  Tutorials under `posts/` have a different structure, a different builder and
  a different gate, and nothing here understands them.

## 6. Authoring a new interactive lesson

**For any brand-new interactive lesson, and for any rebuild of an existing
one, use `.claude/skills/author-interactive-lesson/`: `SKILL.md` plus
`rubric.md`.** It supersedes `write-lesson`. Three settings, all deliberate:
model `pro`, worker `gemini-helium-tiered-xhigh`, effort `xhigh`.

The shape is a **Step 0 split audit** and then three stages. Step 0 is the
orchestrator's and is never delegated: it reads the course's lesson list from
`courses.json` and frontmatter alone, decides BEFORE any authoring whether a
lesson carries more than one mental model or runs past about seven minutes,
and if so assigns the sibling slug and renumbers `course_lesson`,
`course_total`, `course_prev` and `course_next` across the whole course.
Splitting inside parallel stage 1 workers collides on numbering and on the
catalog files. Stage 1 then authors cold, stage 2 grades blind against
`rubric.md` with none of stage 1's notes, and stage 3 applies the fixes.

What it produces is a Lesson Engine v2 lesson: airy micro-steps, interactive
checks in seven formats either on their own slide or inline, progressive
hints, a live timer, a three-star rating, a confetti finish, a five-smiley
feedback step, bespoke diagrams and widgets. It also owns the
curriculum-splitting rule: a concept needing more than five to seven minutes
is split into two lessons rather than compressed into one.

**`write-lesson` is legacy, and it is still wired in.**
`Scripts/batch_lessons.py` and the `ship-lessons` skill both launch it, so an
unattended track batch does NOT use the skill this section makes binding.
Until the driver is repointed, this section governs every lesson a person or
an agent authors by hand, and a batch run keeps producing v1 lessons.
Repointing the driver is a separate owner decision; do not infer it from this
section.

Two rules the v2 engine does not relax:

- **`www/lesson-mode.js` and `www/lesson-mode.css` are content-hashed sitewide
  assets, referenced by 619 published pages.** Changing either one means a
  full `build.py` and a commit of every page that references it, not only the
  lessons being added. A partial sweep splits the site across two keys, and
  the old key is cached for a year.
- **`lesson_access` is never derived.** `Scripts/build_lessons_tracker.py`
  reads it from the markdown frontmatter and regenerates
  `functions/_data/pro-lessons.json` from it, so frontmatter that drops a
  lesson from `pro` publishes paid teaching for free. A cold rewrite that
  renumbers a course rewrites that field too. Check it against production
  before publishing a renumber.

## 7. When you are unsure

Stop and ask. A question costs a minute. The frozen cache keys, the
entitlement code and the 42 worktrees each cost considerably more.
