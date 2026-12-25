---
title: "R Foundations Lesson 2: Reproducibility with renv and git"
description: "Prevent package version drift with renv lockfiles and track code changes cleanly with Git and .gitignore."
catalog_blurb: "Lock package versions and track code history without losing working analyses."
post_type: "LESSON"
curriculum_id: "1.8.2"
course_id: "nr-workflow"
course_title: "R Foundations: Reproducible Workflow"
course_lesson: "2"
course_total: "4"
course_landing: "R-Foundations-Workflow-Course.html"
course_prev: "RStudio-Projects-and-here.html"
course_next: "The-Modern-R-Toolchain-2026.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Reproducibility with renv and git

<img src="www/lesson-scenes/Reproducibility-with-renv-and-git.webp" alt="An archive box split between a locked emerald half with meshing gears and neat sheets and an open tan half spilling mismatched gears and loose sheets" class="lesson-scene-img">

In March, a city transit analyst builds the Q1 bus ridership report inside an RStudio Project with `here::here()`, so every file path works on any laptop. In September, she sends that folder to a colleague before the budget meeting.

Two things go wrong at once. The colleague updated R packages in July, so a calculation behaves differently, and the folder holds four nearly identical scripts (`ridership_final.R`, `ridership_final_v2.R`, `ridership_final_REAL.R`, and `ridership_sent.R`) with no note saying which one built the March deck.

Once your file paths are already portable, what stops a working R project from breaking six months later when package versions change and edits pile up?

=== step === concept
## Why shared libraries break old projects

Picture two R projects on one laptop: Project A is the March transit ridership report built with `dplyr` 1.1.4, and Project B is a new autumn route map that asks you to update `dplyr` to 1.2.0.

By default, R installs packages into one shared global library on your computer. Updating a package for Project B silently overwrites the copy Project A relied on, a failure called **package version drift**.

The fix is **renv** (reproducible environments), which gives each project its own private library folder so updating one project never alters another.

| Setup | Where packages live | Updating `dplyr` for Project B | Effect on Project A |
|---|---|---|---|
| Default global library | One folder shared by all projects | Overwrites the single copy | May warn, fail, or change results |
| `renv` project library | Separate folder inside each project | Updates only Project B | Untouched, stays on 1.1.4 |

=== step === concept
## The three-command renv cycle

Three commands handle the full lifecycle of a project library, from isolating it on day one to rebuilding it on a colleague's laptop six months later.

<img src="www/lesson-diagrams/Reproducibility-with-renv-and-git/renv-lock-cycle.svg" alt="Flow diagram showing renv::init creating a private renv/library folder, renv::snapshot writing exact versions to renv.lock, and renv::restore rebuilding the library on another machine" class="lesson-diagram">

You run these three commands in your local RStudio Console while the project is open:

```r-static
# Run locally in your RStudio Console inside the project folder
renv::init()      # 1. Start a private library for this project
renv::snapshot()  # 2. Record exact R and package versions in renv.lock
renv::restore()   # 3. Rebuild that exact library on another machine
```

Run `renv::init()` once per project, and run `renv::snapshot()` whenever you install or update a package and confirm your code still works. When a teammate opens your project later, they run `renv::restore()` once to install the exact same versions.

Because those three commands create folders and download packages on your own hard drive, they are shown as reference code here instead of running inside this page.

=== step === quiz
## Match each renv command to its job

Pair each command with the exact step in the `renv` workflow.

::match {"gate":true, "prompt":"Match each renv command to what it does.", "pairs":[["renv::init()","Starts a private library inside the project"],["renv::snapshot()","Saves exact R and package versions to renv.lock"],["renv::restore()","Rebuilds the exact saved library on another machine"]], "ok":"Exactly. init isolates the project, snapshot writes the lockfile recipe, and restore replays that recipe elsewhere.", "no":"Think about the order: first isolate the folder, then save the version list, then reinstall from that list on a second machine."}
::hint `init()` runs once when you first set up the project.
::hint `snapshot()` writes `renv.lock`, while `restore()` reads `renv.lock`.

=== step === concept
## Inside a renv.lock file

When you run `renv::snapshot()`, it writes a small plain-text JSON file named `renv.lock`. The file records the R version plus each package's name, exact version, and source, not the installed package code itself.

Run this code to parse a compact March transit `renv.lock` string with `jsonlite::fromJSON()` and pull out the pinned versions:

```r
# Parse a compact March transit renv.lock JSON string
library(jsonlite)
lock_mar_json <- '{
  "R": {"Version": "4.4.2"},
  "Packages": {
    "dplyr":    {"Package": "dplyr",    "Version": "1.1.4", "Source": "Repository"},
    "here":     {"Package": "here",     "Version": "1.0.1", "Source": "Repository"},
    "jsonlite": {"Package": "jsonlite", "Version": "1.8.9", "Source": "Repository"},
    "readr":    {"Package": "readr",    "Version": "2.1.5", "Source": "Repository"}
  }
}'
lock_mar <- jsonlite::fromJSON(lock_mar_json)
lock_mar$R$Version
vapply(lock_mar$Packages, function(p) p$Version, character(1))
#> [1] "4.4.2"
#>    dplyr     here jsonlite    readr
#>  "1.1.4"  "1.0.1"  "1.8.9"  "2.1.5"
```

`lock_mar$R$Version` prints `"4.4.2"`, the exact R version active in March. The `vapply()` call passes each package entry in as `p` one at a time, pulls out `p$Version`, and returns one named text string per package (`character(1)` guarantees one single string per entry). That gives `dplyr` at `1.1.4`, `here` at `1.0.1`, `jsonlite` at `1.8.9`, and `readr` at `2.1.5`.

=== step === quiz
## Predict what a lockfile lookup returns

Suppose `lock_mar` is parsed from the March JSON on the previous step, where `R$Version` is `"4.4.2"` and `readr` has `"Version": "2.1.5"` and `"Source": "Repository"`.

What does the expression below return?

::predict {"correct":2, "gate":true, "code":"lock_mar$Packages$readr$Version", "ok":"Right. Following Packages, then readr, then Version pulls out the exact version string 2.1.5.", "no":"Trace the nested JSON keys from left to right: Packages, then the package name readr, then its Version field."}
- `"Repository"`
- `"2.1.5"`
- `"4.4.2"`
::hint `"4.4.2"` lives under `lock_mar$R$Version`, not under `Packages`.
::hint `"Repository"` is stored in the `Source` field, not `Version`.

=== step === concept
## Spotting drift between two lockfiles

When a September rerun behaves differently from March, comparing the two `renv.lock` files tells you right away which versions moved. Notice this example assumes both lockfiles contain the same package names and keeps only `Version` for brevity:

```r
# Compare March and September lockfiles to spot drifted packages
library(jsonlite)
mar_json <- '{"R":{"Version":"4.4.2"},"Packages":{"dplyr":{"Version":"1.1.4"},"here":{"Version":"1.0.1"},"jsonlite":{"Version":"1.8.9"},"readr":{"Version":"2.1.5"}}}'
sep_json <- '{"R":{"Version":"4.5.0"},"Packages":{"dplyr":{"Version":"1.2.0"},"here":{"Version":"1.0.1"},"jsonlite":{"Version":"1.9.1"},"readr":{"Version":"2.1.5"}}}'
mar <- jsonlite::fromJSON(mar_json)
sep <- jsonlite::fromJSON(sep_json)
cat("R version:", mar$R$Version, "->", sep$R$Version, "\n")
mar_ver <- vapply(mar$Packages, function(p) p$Version, character(1))
sep_ver <- vapply(sep$Packages, function(p) p$Version, character(1))
changed <- mar_ver != sep_ver
data.frame(package = names(mar_ver)[changed], march = mar_ver[changed], sept = sep_ver[changed], row.names = NULL)
#> R version: 4.4.2 -> 4.5.0
#>    package march  sept
#> 1    dplyr 1.1.4 1.2.0
#> 2 jsonlite 1.8.9 1.9.1
```

Setting `row.names = NULL` stops R from repeating `dplyr` and `jsonlite` as extra row labels. In one glance, you see that `here` (`1.0.1`) and `readr` (`2.1.5`) never moved, while `dplyr` jumped from `1.1.4` to `1.2.0` and `jsonlite` moved from `1.8.9` to `1.9.1`.

R itself also moved from `4.4.2` to `4.5.0`. Keep in mind that `renv::restore()` reinstalls **packages**, not R itself, so changing R versions requires a separate R installer.

=== step === tryit
## Try it: extract versions from a Q2 lockfile

A teammate sends a tiny Q2 transit lockfile stored in `q2_lock_json`. Complete the two `____` blanks so that `q2_lock` parses the JSON string with `jsonlite::fromJSON()` and `pkg_ver` extracts each package's `Version` string inside `vapply()`.

```r
# Parse the Q2 lockfile and extract the R and package versions
q2_lock_json <- '{"R":{"Version":"4.4.2"},"Packages":{"dplyr":{"Version":"1.1.4"},"here":{"Version":"1.0.1"},"readr":{"Version":"2.1.5"}}}'
q2_lock <- ____(q2_lock_json)
r_ver <- q2_lock$R$Version
pkg_ver <- vapply(q2_lock$Packages, function(p) ____, character(1))
r_ver
pkg_ver
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*q2_lock[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*q2_lock[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pkg_ver[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pkg_ver[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_ver[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bq2_lock\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*q2_lock[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pkg_ver[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bq2_lock\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*q2_lock[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*q2_lock[ \\t]*(?:<-|=)[ \\t]*(?:(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:txt[ \\t]*=[ \\t]*)?q2_lock_json[ \\t]*[)]|[(][ \\t]*(?:(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:txt[ \\t]*=[ \\t]*)?q2_lock_json[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_ver[ \\t]*(?:<-|=)[ \\t]*(?:q2_lock\\$R\\$Version|q2_lock\\x5B\\x5B[\"']R[\"']\\x5D\\x5D\\x5B\\x5B[\"']Version[\"']\\x5D\\x5D|[(][ \\t]*(?:q2_lock\\$R\\$Version|q2_lock\\x5B\\x5B[\"']R[\"']\\x5D\\x5D\\x5B\\x5B[\"']Version[\"']\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pkg_ver[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?vapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?q2_lock\\$Packages[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:function|\\\\)[ \\t]*[(][ \\t]*([A-Za-z.][\\w.]*)[ \\t]*[)][ \\t]*(?:[{][ \\t]*\\1(?:\\$Version|\\x5B\\x5B[ \\t]*([\"'])Version\\2[ \\t]*\\x5D\\x5D)[ \\t]*[}]|\\1(?:\\$Version|\\x5B\\x5B[ \\t]*([\"'])Version\\3[ \\t]*\\x5D\\x5D))[ \\t]*,[ \\t]*(?:FUN\\.VALUE[ \\t]*=[ \\t]*)?character[ \\t]*[(][ \\t]*1L?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Running this prints 4.4.2 for R and a named character vector for dplyr, here, and readr.", "no":"Replace the first blank with jsonlite::fromJSON and the second blank with p$Version."}
::hint The package `jsonlite` provides `fromJSON()` to turn JSON text into an R list.
::hint Inside `vapply()`, each package entry is passed in as `p`, and its version sits at `p$Version`.
::solution
```r
# Parse the Q2 lockfile and extract the R and package versions
q2_lock_json <- '{"R":{"Version":"4.4.2"},"Packages":{"dplyr":{"Version":"1.1.4"},"here":{"Version":"1.0.1"},"readr":{"Version":"2.1.5"}}}'
q2_lock <- jsonlite::fromJSON(q2_lock_json)
r_ver <- q2_lock$R$Version
pkg_ver <- vapply(q2_lock$Packages, function(p) p$Version, character(1))
r_ver
pkg_ver
```

=== step === concept
## Why renaming script copies loses history

With `renv` pinning packages, the second silent killer from March still remains: **code and history drift**. Think of the four files sitting inside the transit folder:

- `ridership_final.R`
- `ridership_final_v2.R`
- `ridership_final_REAL.R`
- `ridership_sent.R`

Saving renamed copies makes it hard to tell which lines changed, when a bug appeared, or which exact file generated the quarterly deck. **Git** solves this by keeping one clean filename (`R/ridership.R`) and storing dated, labeled snapshots called **commits** inside a hidden `.git/` folder.

| Habit | Filename you edit | Seeing what changed | Undoing a mistake |
|---|---|---|---|
| Copying files | Many `_final_v2` copies | Scan files side by side by eye | Guess which copy was safe |
| Using Git | One file (`R/ridership.R`) | Exact line-by-line comparison (diff) | Restore any earlier commit |

=== step === concept
## Three areas inside a Git project

Suppose you edited `R/ridership.R` and a messy `scratch.R` file, and only want `R/ridership.R` saved in your next snapshot. Instead of saving everything blindly every time you press Ctrl+S, Git splits your project into three distinct areas so you decide what goes into each permanent snapshot.

<img src="www/lesson-diagrams/Reproducibility-with-renv-and-git/git-three-areas.svg" alt="Diagram showing the three Git areas: Working folder to Staging area via git add, Staging area to Commit history via git commit, with git diff inspecting line edits, git status checking state, and git log --oneline listing past commits" class="lesson-diagram">

The diagram names the five Git commands on its arrows; the next steps show where to run Git and walk through each command.

- **Working folder:** the regular files on disk that you edit every day.
- **Staging area:** a short checklist of changes you deliberately pick for your next snapshot.
- **Commit history:** the permanent shelf of named, dated snapshots stored inside `.git/`.

=== step === concept
## Turn Git on in RStudio's Terminal

A **Git repository** is a project folder with Git turned on once, creating the hidden `.git/` folder that stores your history. You turn it on with `git init` in the Terminal or by checking RStudio's "Create a git repository" box when starting a project.

Git is a separate command-line tool, not an R package. Run Git commands locally in RStudio's **Terminal** tab (next to the R Console), not in the R Console and not inside this page.

| RStudio tab | What you run there | Example command |
|---|---|---|
| R Console | R code and `renv` functions | `renv::snapshot()` |
| Terminal tab | Git command-line commands | `git status` |

=== step === quiz
## Quick check: Console or Terminal?

Where do you run Git commands like `git status` inside RStudio?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Git is a separate command-line tool, so you run it in the Terminal tab next to the R Console.", "no":"Not quite. Git is a separate command-line tool outside R and is not saved in renv.lock. Run it in the Terminal tab next to the Console."}
- In the R Console alongside R code
- In the Terminal tab next to the Console
- Inside the renv.lock text file
::hint R code runs in the Console, while command-line tools like Git have their own tab beside it.

=== step === concept
## The five everyday Git commands

These five reference commands are run locally in RStudio's **Terminal** tab inside the project folder, not in this page:

```bash
# Run locally in RStudio Terminal tab (reference commands)
git status
git diff
git add R/ridership.R renv.lock
git commit -m "Pin March Q1 packages and clean ridership script"
git log --oneline
```

- `git status` lists edited, staged, or new files.
- `git diff` prints unstaged line-by-line edits.
- `git add` stages only the files you choose, listing multiple filenames separated by spaces rather than commas as in R.
- `git commit -m` saves a named snapshot (`-m` attaches your short commit message on the command line).
- `git log --oneline` browses saved snapshots (`--oneline` prints each saved commit on one compact line).

Why are `git add` and `git commit` separate steps? Staging lets you bundle only the files for one logical change, such as your cleaned script plus `renv.lock`, without sweeping in a half-finished scratch file.

=== step === quiz
## Order the everyday Git save cycle

Drag or reorder these four steps into the sequence you follow when saving one clean change.

::reorder {"gate":true, "prompt":"Arrange these steps from editing a file to saving a named snapshot.", "ok":"Clean cycle. Inspecting changes before staging ensures every commit holds only what you meant to save.", "no":"Start by editing the file, check what changed before staging, stage specific files with git add, and finish with git commit."}
- Edit R/ridership.R in your working folder
- Check changes with git status and git diff
- Stage chosen files with git add R/ridership.R
- Save a named snapshot with git commit -m "Filter out closed routes"
::hint `git add` always comes before `git commit`.
::hint Checking `git status` and `git diff` helps you inspect edits before picking files to stage.

=== step === concept
## What Git output looks like

Suppose you update one fare line in `R/ridership.R` inside the March transit repository. Below is trimmed sample output from the Terminal (the leading `$ ` is the Terminal prompt, not typed and not R's `$` operator):

```text
$ git status
modified:   R/ridership.R

$ git diff
-fare <- base_fare * 1.02
+fare <- base_fare * 1.05

# After staging and committing R/ridership.R with git add and git commit:
$ git log --oneline
f4e5d6c Update Q1 fare adjustment
a1b2c3d Pin March Q1 packages
```

Reading the `-` removed line and `+` added line lets you audit your exact edit before you stage or commit it. `git log --oneline` prints the newest commit on top, and each commit gets a 7-character ID code (called a short hash, such as `a1b2c3d`) so you can jump back to March's exact saved state anytime.

Write commit messages that explain what changed and why, not `"updated script"`.

=== step === quiz
## Pick the right command to inspect line edits

You just edited three lines inside `R/ridership.R` and have not run `git add` yet. Which command prints the exact lines you added or removed?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. git diff prints the exact unstaged line-by-line edits.", "no":"Not quite. git status lists which files changed, and git log lists past commits, whereas git diff shows the exact edited lines."}
- `git status`
- `git diff`
- `git commit -m "check"`
- `git log --oneline`
::hint Think of the word for the difference between two versions of a file.
::hint `git status` shows filenames only, not the edited lines inside them.

=== step === concept
## What stays out of Git: .gitignore

Now that you know how to inspect edits, remember that not every file in a project folder belongs in Git history. Personal RStudio settings, `.env` (files holding passwords or API keys), huge raw CSVs, and installed package files make history bloated or expose private data.

A plain-text file named `.gitignore` at the project root lists patterns that Git should skip:

```text
# Personal RStudio clutter and secrets
.Rhistory
.RData
.Rproj.user/
.env

# Huge or private raw data
data/raw/

# Installed package files and temporary downloads (keep renv.lock!)
renv/library/
renv/staging/
```

In that list, `.Rhistory` stores saved Console command history, `.RData` stores saved workspace objects, and `.Rproj.user/` holds RStudio's per-user temporary session folder.

The golden pairing with `renv` is simple:

- **Commit** `renv.lock`: a tiny text recipe listing exact package versions.
- **Ignore** `renv/library/` (hundreds of megabytes of installed packages that `renv::restore()` rebuilds cleanly) and `renv/staging/` (`renv`'s temporary download folder, unrelated to Git's staging area).

Note that `.gitignore` only skips untracked (not yet committed) files; if a file was already committed earlier, adding it to `.gitignore` does not remove it from past history.

=== step === concept
## Checking files against .gitignore rules

You can test the same ignore logic right in R before committing (`ignore_rx` checks the subset of `.gitignore` patterns that appear in these 8 sample files). Here `grepl()` returns `TRUE` when a filename matches a pattern to skip, and `ifelse()` labels each file `"ignore"` or `"commit"`:

```r
# Check which project files should be committed vs ignored by Git
files <- c(
  "R/ridership.R", "renv.lock", ".gitignore", "renv/library/dplyr/DESCRIPTION",
  ".Rhistory", "data/raw/fares_2025.csv", ".RData", "ridership.Rproj"
)
ignore_rx <- "^(\\.Rhistory|\\.RData|data/raw/|renv/library/)"
ignored <- grepl(ignore_rx, files)
data.frame(file = files, action = ifelse(ignored, "ignore", "commit"))
#>                             file action
#> 1                  R/ridership.R commit
#> 2                      renv.lock commit
#> 3                     .gitignore commit
#> 4 renv/library/dplyr/DESCRIPTION ignore
#> 5                      .Rhistory ignore
#> 6        data/raw/fares_2025.csv ignore
#> 7                         .RData ignore
#> 8                ridership.Rproj commit
```

In this regular expression, `^` anchors the match to the start of the path, `|` means "or" between options inside `(...)`, and `\\.` matches a literal leading dot (written with two backslashes inside an R string because a bare dot matches any character).

From the printed table, only the four small text files (`R/ridership.R`, `renv.lock`, `.gitignore`, and `ridership.Rproj`) get committed, including `.gitignore` and `ridership.Rproj` so teammates share the same rules and project settings. Personal files, raw data, and installed packages inside `renv/library/` stay out.

=== step === quiz
## Select every file that belongs in Git

Which files in the transit ridership project should you **commit** to Git? Select all that apply.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Spot on. Scripts, renv.lock, and .gitignore are small text files that rebuild the whole project cleanly.", "no":"Keep small text recipes and code (renv.lock, R/ridership.R, .gitignore), and skip installed libraries, console history, and huge raw data."}
- `renv.lock`
- `renv/library/dplyr/DESCRIPTION`
- `R/ridership.R`
- `.gitignore`
- `.Rhistory`
- `data/raw/fares_2025.csv`
::hint Ask: is this file tiny, shared, and needed to rebuild the project?
::hint Installed packages under `renv/library/` are rebuilt by `renv::restore()` using `renv.lock`.

=== step === tryit
## Try it: keep only files safe to commit

Complete the two `____` blanks so `skip` flags every file matching `ignore_pattern` using `grepl()`, and `to_commit` keeps only the entries of `project_files` where `skip` is `FALSE`.

```r
# Flag ignored files and keep only the files safe to commit
project_files <- c("R/clean.R", "renv.lock", "renv/library/readr/INDEX", ".Rhistory", "data/raw/routes.csv")
ignore_pattern <- "^(\\.Rhistory|data/raw/|renv/library/)"
skip <- ____(ignore_pattern, project_files)
to_commit <- project_files[____]
to_commit
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*skip[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*skip[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*to_commit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*to_commit[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*skip[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bignore_pattern\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ignore_pattern[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*skip[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bproject_files\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*project_files[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*to_commit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bskip\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*skip[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*skip[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?grepl[ \\t]*[(][ \\t]*(?:(?:pattern[ \\t]*=[ \\t]*)?ignore_pattern[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?project_files|x[ \\t]*=[ \\t]*project_files[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?ignore_pattern|project_files[ \\t]*,[ \\t]*pattern[ \\t]*=[ \\t]*ignore_pattern)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?grepl[ \\t]*[(][ \\t]*(?:(?:pattern[ \\t]*=[ \\t]*)?ignore_pattern[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?project_files|x[ \\t]*=[ \\t]*project_files[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?ignore_pattern|project_files[ \\t]*,[ \\t]*pattern[ \\t]*=[ \\t]*ignore_pattern)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*to_commit[ \\t]*(?:<-|=)[ \\t]*(?:project_files[ \\t]*\\x5B[ \\t]*(?:![ \\t]*(?:skip|[(][ \\t]*skip[ \\t]*[)])|skip[ \\t]*==[ \\t]*(?:FALSE|F)|(?:FALSE|F)[ \\t]*==[ \\t]*skip|skip[ \\t]*!=[ \\t]*(?:TRUE|T)|(?:TRUE|T)[ \\t]*!=[ \\t]*skip|which[ \\t]*[(][ \\t]*![ \\t]*(?:skip|[(][ \\t]*skip[ \\t]*[)])[ \\t]*[)])[ \\t]*\\x5D|[(][ \\t]*(?:project_files[ \\t]*\\x5B[ \\t]*(?:![ \\t]*(?:skip|[(][ \\t]*skip[ \\t]*[)])|skip[ \\t]*==[ \\t]*(?:FALSE|F)|(?:FALSE|F)[ \\t]*==[ \\t]*skip|skip[ \\t]*!=[ \\t]*(?:TRUE|T)|(?:TRUE|T)[ \\t]*!=[ \\t]*skip|which[ \\t]*[(][ \\t]*![ \\t]*(?:skip|[(][ \\t]*skip[ \\t]*[)])[ \\t]*[)])[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Only R/clean.R and renv.lock survive the filter and are safe to stage and commit.", "no":"Use grepl() for the first blank to return TRUE/FALSE, and negate skip with !skip inside the brackets for the second blank."}
::hint `grepl()` returns a logical `TRUE`/`FALSE` vector the same length as `project_files`.
::hint Use `!skip` (or `skip == FALSE`) to flip `TRUE` entries to `FALSE` so ignored files are dropped while the rest are kept.
::solution
```r
# Flag ignored files and keep only the files safe to commit
project_files <- c("R/clean.R", "renv.lock", "renv/library/readr/INDEX", ".Rhistory", "data/raw/routes.csv")
ignore_pattern <- "^(\\.Rhistory|data/raw/|renv/library/)"
skip <- grepl(ignore_pattern, project_files)
to_commit <- project_files[!skip]
to_commit
```

=== step === concept
## Four script traps even renv and Git miss

Even with `here::here()`, `renv.lock`, and `.gitignore` in place, four common traps inside a script can still break a rerun for a teammate:

- **Hardcoded paths:** A desktop path like `C:/Users/...` fails immediately on any other computer.
- **Leftover Console variables:** An object you created by hand in the Console (never created inside the script itself) vanishes in a fresh R session.
- **Missing random seed:** Steps that use random numbers (such as drawing a random sample) change on every run unless you call `set.seed()` with a fixed whole number so every run picks the exact same values.
- **Package load order:** When two packages share a function name like `select()`, whichever package is loaded later hides the earlier one, so loading the `MASS` package after `dplyr` masks `dplyr`'s `select()`.

=== step === widget
## Repair a broken script before locking

Practice catching all four traps on this short `analysis.R` trial script (where `%>%` is an older pipe similar to `|>`).

Click each flagged line to repair it, then press **Run twice from a clean session** to check whether both runs produce the exact same result.

::widget repro-repair {"faults":["state","path","seed","order"],"seed":12345}

Notice why the missing seed is sneakier than the other three faults: the script finishes with zero errors on run 1 and only reveals the mismatch when you run it a second time from scratch. Once a clean script repeats identically twice, you snapshot its versions with `renv::snapshot()` and commit it with Git.

=== step === quiz
## Put the whole reproducibility workflow together

Tap chips below to complete the summary rule combining `renv` and Git.

::fill-blank {"gate":true, "prompt":"Start an isolated project library with ___, save exact versions into ___, and track script changes cleanly with ___ while ignoring the installed package folder ___.", "blanks":["renv::init()","renv.lock","git commit","renv/library/"], "bank":["renv::init()","renv.lock","git commit","renv/library/","renv::restore()","ridership.Rproj"], "ok":"You have the full loop: isolate with renv::init(), record versions in renv.lock, commit scripts with git commit, and keep renv/library/ ignored.", "no":"Match each slot to its role: starting a library, the small text recipe file, the Git snapshot command, and the large folder rebuilt locally."}
::hint The first blank sets up a new private library, whereas `renv::restore()` rebuilds an existing one.
::hint Commit the small text file (`renv.lock`) and ignore the large installed package folder (`renv/library/`).

=== step === concept
## References

::prose-only the sources are text, not a visual

- [renv: Introduction to renv (Posit)](https://rstudio.github.io/renv/articles/renv.html)
- [What They Forgot to Teach You About R](https://rstats.wtf/)
- [Happy Git and GitHub for the useR](https://happygitwithr.com/)
- [Pro Git Book: Recording Changes to the Repository](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository)

=== step === complete
## Reproducibility locked in

You can now stop both silent reproducibility killers that survive after file paths are fixed.

You know how the `renv` cycle isolates project packages, how to parse and compare `renv.lock` files to spot version drift, and how to verify a script re-runs twice cleanly before snapshotting and committing. You also know how the core Git loop (`status`, `diff`, `add`, `commit`, `log`) plus `.gitignore` track your code while keeping `renv.lock` and ignoring `renv/library/`.
