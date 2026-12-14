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
| agent rules (this file) | `selva86.github.io/AGENTS.md` | none |
| repo guide | `selva86.github.io/CLAUDE.md` | none |
| workspace guide | `CLAUDE.md` | none |
| humanize ledger | `_build/humanize-ledger.json` | none |
| humanize skill | `.claude/skills/humanize-lesson/` | none |
| voice standards | `.claude/skills/humanize-lesson/standards/` | vendored; see that folder's README for the source and commit |
| secrets | `.env` | none |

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

## 3. Writing

- **No em-dashes anywhere.** Comma, colon, or a new sentence. ENFORCED.
- **Never write "WebR"** in anything a reader sees. Say "interactive R" or
  "run the code in the page". ENFORCED in `lessons/*.md` and `posts/*.md`.
- No emoji, no eyebrow labels, no stat-triplet marketing copy.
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

## 5. The humanize job

If you were opened to rewrite the prose of already-published lessons, use the
existing pipeline rather than building a second one. It already owns the
parts that are easy to get wrong: the structural invariant check, the quality
gate, the browser R verifier, the page rebuild, the commit and the ledger.

```
1. Read the voice standard you were told to follow, in full, first.
2. Read the lesson end to end before changing a word:
       lessons/<slug>.md
3. Rewrite PROSE ONLY. Never change a number, a heading, a code block, a
   `#>` output line, a `::` directive, a widget config or a quiz answer.
   A structural check compares all nine of those and will reject the run.
4. Write your rewrite to a file OUTSIDE the skill's runs/ folder. A scratch
   directory is right. Do not edit lessons/<slug>.md directly.
5. Dry run first. No --publish, so nothing is committed:

   python D:/09_rstatisticsco/.claude/skills/humanize-lesson/run.py <slug> \
       --repo <absolute path to this worktree> \
       --install <your-rewrite>.md \
       --author <your model id, e.g. gemini-3-pro>

   That runs the structural invariant check, the quality gate and the
   browser R verifier, writes a diff beside the lesson, puts the lesson
   back as it was, and records the attempt in the ledger.
6. Read the diff. If the rewrite is good, run the same command again with
   --publish added. That keeps the rewrite, rebuilds the page, and commits
   to the current branch.
7. If the invariant check fails, it names the element that changed. Fix that
   and re-run. Never bypass it.
```

**`--author` is required with `--install` and the run will refuse without it.**
Give the real model id. The ledger records it as the author of the prose, and
a wrong value there is worse than no value, because it reads as a fact.

The ledger is ONE file for the whole site, at workspace level, outside this
repo: `D:\09_rstatisticsco\_build\humanize-ledger.json`. Do not create a
per-branch copy, and do not edit it by hand. `run.py` writes it for you.
Read it with `python Scripts/humanize_status.py` from any worktree.

**Do not publish to master.** Push the branch, report the preview URL, stop.

**Do not humanize tutorials yet.** The pipeline above is written for
`lessons/*.md` only. Tutorials under `posts/` have a different structure, a
different builder and a different gate, and nothing in this pipeline
understands them.

## 6. When you are unsure

Stop and ask. A question costs a minute. The frozen cache keys, the
entitlement code and the 42 worktrees each cost considerably more.
