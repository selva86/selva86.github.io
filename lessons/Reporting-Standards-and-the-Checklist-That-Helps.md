---
title: "Meta-Analysis and Defensible Reporting Lesson 9: Reporting Standards: CONSORT, STROBE, and PRISMA"
description: "Match CONSORT, STROBE, and PRISMA to study designs and compute participant flow, attrition, ITT vs per-protocol contrasts, 95% CIs, and effect sizes in base R."
catalog_blurb: "Match reporting checklists and compute transparent trial results."
post_type: "LESSON"
curriculum_id: "4.160.9"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "9"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "A-Manuscript-That-Rebuilds-Itself.html"
course_next: "Specification-Curve-Analysis.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "11"
---

=== step === cover
## Reporting Standards: CONSORT, STROBE, and PRISMA

<img src="www/lesson-scenes/Reporting-Standards-and-the-Checklist-That-Helps.svg" alt="Pill blister tray comparing a full morning column with an evening column missing tablets behind a folded paper flap labeled p = 0.03" class="lesson-scene-img">

At Harborview Community Clinic, a draft report on a blood-pressure tablet trial claims, "Evening dosing lowered blood pressure more than morning dosing (p = 0.03)." The clinic director reads that line and asks how many millimeters of mercury patients actually dropped, and how many quit before week eight.

The draft never says. Out of 160 adults enrolled, patients dropped out unevenly between the two schedules, and the headline reports only those who stayed on schedule until the end, with no drop size and no interval.

Why does a bare p-value hide the exact numbers a clinic needs before changing how patients take their medicine?

=== step === concept
## What a Bare P-Value Hides

Before switching patients from morning to evening dosing, the clinic director needs three plain facts that a bare `p = 0.03` leaves out.

| Draft claim (`p = 0.03`) | What a skeptical reader still needs |
|---|---|
| Does not say who finished | Counts screened, excluded, randomized, and lost in each arm, or dosing group (evening or morning) |
| Does not give effect magnitude | Mean difference in mmHg (millimeters of mercury) plus a standardized effect size |
| Does not show uncertainty | Standard error (SE) and 95% confidence interval (95% CI) |

A **reporting checklist** is not paperwork red tape. It forces an author to put every missing number on the page so readers can judge bias and effect size for themselves.

A checklist does not grade whether a study is flawless. It makes hidden problems, like uneven dropouts or tiny effects, impossible to bury inside one headline.

=== step === concept
## Three Study Designs, Three Checklists

At Harborview, three different projects ask questions about the same blood-pressure tablet:

- A **randomized trial** assigns 160 adults by chance to evening or morning dosing.
- An **observational chart study** compares existing patients who already chose evening versus morning dosing.
- A **systematic review** searches medical databases and pools 14 published tablet trials into one summary.

Each design carries different blind spots, so each uses its own reporting checklist: **CONSORT 2025** (30 items for randomized controlled trials), **STROBE** (22 items for observational designs where patients are not randomized: cohort, case-control, and cross-sectional studies), and **PRISMA 2020** (27 items for systematic reviews and meta-analyses).

<img src="www/lesson-diagrams/Reporting-Standards-and-the-Checklist-That-Helps/checklist-triage.svg" alt="Decision diagram matching randomized trials to CONSORT 2025, observational studies to STROBE, and systematic reviews and meta-analyses to PRISMA 2020, listing what each checklist forces into the open" class="lesson-diagram">

All three checklists share the same habit: report the funnel of who entered and left, and pair every effect estimate with its uncertainty.

=== step === quiz
## Check: Match Design to Checklist

::match {"gate":true, "prompt":"Match each Harborview clinic project to the reporting checklist that governs it.", "pairs":[["Randomly assign 160 adults to evening or morning dosing","CONSORT"],["Compare existing records of patients who chose morning vs evening","STROBE"],["Search databases and pool 14 published tablet trials","PRISMA"]], "ok":"Exact match. CONSORT governs randomized trials, STROBE governs observational studies, and PRISMA governs systematic reviews and meta-analyses.", "no":"Look at how the data were produced: random assignment maps to CONSORT, existing records map to STROBE, and pooling published studies maps to PRISMA."}
::hint Ask one question per row: did investigators randomize people, observe existing groups, or combine prior papers?

=== step === concept
## Same Result, Four Write-Ups

::prose-only introduces the clinical threshold before the interactive comparison widget

Once you match a randomized trial to CONSORT, the next step is seeing what a bare p-value hides: effect size and uncertainty.

When Harborview evaluates a blood-pressure tablet, the outcome is **systolic BP drop** measured in **mmHg** (positive numbers mean lower blood pressure, so bigger is better). Doctors there treat **4 mmHg** as the smallest drop worth changing a routine for, often called the **minimal clinically important difference (MCID)**.

Next, you will read four write-ups of one blood-pressure tablet trial and pick the sentence that sounds strongest. After clicking, toggle between a large trial and a small trial to see how two very different studies can share the exact same rounded p-value.

=== step === widget
## Explore: Four Ways to Write One Trial

Pick the card that reads like the strongest evidence, inspect what each write-up hides, then switch between **Large Trial A** and **Small Trial B**.

::widget report-four-ways {"studies":[{"label":"Large Trial A","outcome":"systolic BP drop","unit":"mmHg","n1":450,"n2":450,"m1":0,"m2":1.4,"sd":9.0,"mcid":4},{"label":"Small Trial B","outcome":"systolic BP drop","unit":"mmHg","n1":24,"n2":24,"m1":0,"m2":6.1,"sd":8.8,"mcid":4}],"start":0,"alpha":0.05}

Notice that pressing **Run** reproduces the difference, 95% CI, t-statistic, p-value, and Cohen's d right on screen using pure base R `t.test()` and pooled standard deviation.

=== step === quiz
## Check: What Full Reporting Reveals

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right. Both trials round to p = 0.02, yet their 95% CIs tell opposite stories: Trial A is precise and below 4 mmHg, while Trial B is too wide to settle anything.", "no":"Check the comparison table in the widget once more: compare the two 95% CIs against the 4 mmHg threshold, and remember a p-value never measures effect size."}
- Both Large Trial A and Small Trial B round to p = 0.02.
- Large Trial A rules out a 4 mmHg drop because its entire 95% CI (0.22 to 2.58 mmHg) sits below 4.
- Small Trial B is compatible with both almost no benefit (0.99 mmHg) and a huge drop (11.21 mmHg).
- A statistically significant p-value proves the blood-pressure drop is large enough to matter clinically.
::hint Compare the upper end of Trial A's interval (2.58 mmHg) with the 4 mmHg threshold.
::hint Look at whether p = 0.02 tells you how big the drop was without seeing the mean difference and interval.

=== step === concept
## Tracking Every Person Who Entered

A full interval still misleads if the paper hides who vanished before the final measurement. **CONSORT** requires a **participant flow diagram** that accounts for every person from screening through final analysis.

<img src="www/lesson-diagrams/Reporting-Standards-and-the-Checklist-That-Helps/consort-flow.svg" alt="CONSORT participant flow diagram for Harborview blood-pressure tablet trial showing 212 assessed, 52 excluded, 160 randomized into 80 evening and 80 morning, 18 evening lost versus 6 morning lost, leaving 62 and 74 completed" class="lesson-diagram">

Of 212 adults assessed, 52 were excluded before randomization (34 did not meet blood-pressure criteria and 18 declined). Once randomized, 18 of 80 quit in the evening arm versus 6 of 80 in the morning arm.

STROBE demands the same funnel for eligible records, and PRISMA demands it for screened and excluded papers.

=== step === quiz
## Check: Order the Participant Flow

::reorder {"gate":true, "prompt":"Put Harborview's participant flow stages in order from earliest to latest.", "ok":"Exact order. A reader walks from everyone screened, through pre-randomization exclusions, into randomized arms, and finally to completers and dropouts.", "no":"Start with everyone screened before randomization, then subtract exclusions, then split the 160 randomized adults, and finish with week-8 completers."}
- 212 adults assessed for eligibility at the clinic
- 52 excluded before randomization (34 criteria, 18 declined)
- 160 randomized (80 evening, 80 morning)
- 136 completed week 8 (62 evening, 74 morning; 24 lost)
::hint Exclusions for eligibility happen before anyone is assigned to an arm, and dropouts happen after assignment.

=== step === concept
## Building Harborview's 160-Adult Trial Data

To verify those dropout counts and trace where `p = 0.03` came from in R, we recreate Harborview's 160 randomized adults as a simulated data frame, splitting the 62 evening and 74 morning completers into on-schedule and low-adherence patients.

Each arm holds three patient subgroups:

- **Evening (80 adults):** 18 dropped out (rows `1:18`, left as `NA_real_`), 50 adhered on schedule (`19:68`), and 12 completed with low adherence (`69:80`).
- **Morning (80 adults):** 6 dropped out (rows `81:86`, left as `NA_real_`), 68 adhered on schedule (`87:154`), and 6 completed with low adherence (`155:160`).

Here `set.seed(42)` makes the simulation reproducible, `rep()` repeats labels, `NA_real_` marks missing numeric readings, and `rnorm()` simulates each subgroup's week-8 drop with smaller simulated drops for low-adherers (`1.0` vs `6.8 mmHg` evening; `3.2` vs `4.2 mmHg` morning).

```r
# Build the 160-adult clinic trial and inspect its subgroups
set.seed(42)
arm <- rep(c("evening", "morning"), each = 80)
adhered <- c(rep(FALSE, 18), rep(TRUE, 50), rep(FALSE, 12),
             rep(FALSE, 6), rep(TRUE, 68), rep(FALSE, 6))
bp_drop <- rep(NA_real_, 160)
bp_drop[19:68] <- round(rnorm(50, 6.8, 6.2), 1)
bp_drop[69:80] <- round(rnorm(12, 1.0, 5.5), 1)
bp_drop[87:154] <- round(rnorm(68, 4.2, 6.0), 1)
bp_drop[155:160] <- round(rnorm(6, 3.2, 5.5), 1)
trial <- data.frame(arm = arm, adhered = adhered, bp_drop = bp_drop)
head(trial, 3)
#>       arm adhered bp_drop
#> 1 evening   FALSE      NA
#> 2 evening   FALSE      NA
#> 3 evening   FALSE      NA
table(trial$arm, trial$adhered)
#>          
#>           FALSE TRUE
#>   evening    30   50
#>   morning    12   68
```

The first three rows are evening dropouts marked `NA`. In the table, `FALSE` combines dropouts with low-adherence completers (`18 + 12 = 30` evening; `6 + 6 = 12` morning).

=== step === concept
## Counting Dropouts by Arm in R

Now count how many adults dropped out in each arm and convert each count to a percentage. Here `&` checks both conditions at once, and `sum()` treats `TRUE` as `1` and `FALSE` as `0` to count matching rows.

```r
# Count dropouts in each arm from Harborview's trial data
set.seed(42)
arm <- rep(c("evening", "morning"), each = 80)
adhered <- c(rep(FALSE, 18), rep(TRUE, 50), rep(FALSE, 12), rep(FALSE, 6), rep(TRUE, 68), rep(FALSE, 6))
bp_drop <- rep(NA_real_, 160)
bp_drop[19:68] <- round(rnorm(50, 6.8, 6.2), 1)
bp_drop[69:80] <- round(rnorm(12, 1.0, 5.5), 1)
bp_drop[87:154] <- round(rnorm(68, 4.2, 6.0), 1)
bp_drop[155:160] <- round(rnorm(6, 3.2, 5.5), 1)
trial <- data.frame(arm = arm, adhered = adhered, bp_drop = bp_drop)
eve_lost <- sum(trial$arm == "evening" & is.na(trial$bp_drop))
morn_lost <- sum(trial$arm == "morning" & is.na(trial$bp_drop))
eve_pct <- 100 * eve_lost / sum(trial$arm == "evening")
morn_pct <- 100 * morn_lost / sum(trial$arm == "morning")
c(eve_lost = eve_lost, eve_pct = eve_pct, morn_lost = morn_lost, morn_pct = morn_pct)
#>  eve_lost   eve_pct morn_lost  morn_pct 
#>      18.0      22.5       6.0       7.5 
```

The evening arm lost `18` of `80` adults (`22.5%`), while the morning arm lost `6` of `80` (`7.5%`). Notice that `eve_lost` is three times `morn_lost`, a sharp imbalance called **differential attrition**.

When patients quit one arm far more often than the other, perhaps from side effects, the survivors are no longer balanced by randomization.

=== step === quiz
## Check: Estimate the Attrition Gap

::slider-guess {"gate":true, "min":0, "max":40, "step":1, "start":5, "answer":15, "tol":2, "label":"What is the dropout gap between the evening arm (22.5%) and the morning arm (7.5%), in percentage points?", "unit":" pp", "ok":"Right on target: 22.5% minus 7.5% is a 15 percentage-point gap, triple the dropout rate in the evening arm.", "no":"Subtract the morning dropout percentage (7.5%) from the evening dropout percentage (22.5%)."}
::hint Compute 18/80 = 22.5% and 6/80 = 7.5%, then take the difference.

=== step === concept
## Why Differential Attrition Matters

Uneven dropout raises an immediate question: who should stay in the final test? Harborview's 160 randomized patients can be sliced three ways:

<img src="www/lesson-diagrams/Reporting-Standards-and-the-Checklist-That-Helps/pp-filter.webp" alt="Tilted clinic pill-sorting tray keeping four round emerald tablets inside its upper compartment while two empty dashed amber pockets sit below and two smaller kraft-tan tablets roll out through a lower notch" data-caption="Excluding amber dropout slots and tan low-adherence tablets leaves only on-schedule emerald tablets, which can exaggerate apparent benefit." class="lesson-intuition-img">

| Analysis rule | Evening n | Morning n | Who stays in the comparison |
|---|---|---|---|
| **Per-protocol (PP)** | 50 | 68 | Only completers who followed the dosing schedule (non-ITT) |
| **Available-case by arm** | 62 | 74 | All completers, analyzed in their randomized arm (complete-outcome ITT) |
| **All-randomized zero check** | 80 | 80 | Everyone randomized; missing drops set to 0 mmHg (conservative full-ITT sensitivity check) |

In **intention-to-treat (ITT)** analysis, every patient stays in the arm they were randomized to, regardless of low adherence. That preserves the fair starting comparison created by random assignment.

By contrast, **per-protocol (PP)** keeps only patients who stuck to the schedule. Excluding `12` low-adherence evening and `6` low-adherence morning patients (on top of `18` and `6` dropouts) can make a routine look better than it really is: if patients who skip doses or struggle with side effects see smaller drops, excluding them leaves only the strongest responders.

When final visits are missing, full ITT also needs a strategy for those missing outcomes. Replacing missing drops with `0` is a simple conservative check here; more complex methods for filling in missing visits sit outside this lesson.

=== step === quiz
## Check: Bias, ITT, and Per-Protocol

::fill-blank {"gate":true, "prompt":"Keeping every patient in their originally randomized arm is called ___ analysis. Filtering to only patients who followed the schedule is ___ analysis, which can exaggerate benefits when ___ is uneven between arms.", "blanks":["intention-to-treat","per-protocol","attrition"], "bank":["intention-to-treat","per-protocol","attrition","randomization","screening"], "ok":"Spot on. Intention-to-treat preserves the randomized comparison, while per-protocol analysis can bias results whenever attrition differs between arms.", "no":"Match each blank to its role: the all-assigned rule comes first, the schedule-followers rule comes second, and uneven dropout comes last."}
::hint Uneven dropout is the problem we measured in R as 22.5% versus 7.5%.

=== step === concept
## Checking Where p = 0.03 Came From

First run the **per-protocol (PP)** test. The two lines under `set.seed(42)` rebuild the exact same `62` evening and `74` morning completers from Harborview's trial; the first `50` evening and `68` morning entries are the patients who stayed on schedule.

We pass `var.equal = TRUE` to match the pooled-SD formulas used shortly for effect sizes (R defaults to Welch's test when arm spreads differ).

```r
# Per-protocol (PP) contrast: 50 evening vs 68 morning schedule-followers
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
eve_pp <- eve_ac[1:50]
morn_pp <- morn_ac[1:68]
pp_test <- t.test(eve_pp, morn_pp, var.equal = TRUE)
round(c(
  eve = mean(eve_pp), morn = mean(morn_pp),
  diff = unname(pp_test$estimate[1] - pp_test$estimate[2]),
  se = pp_test$stderr, lo = pp_test$conf.int[1], hi = pp_test$conf.int[2],
  t = unname(pp_test$statistic), df = unname(pp_test$parameter),
  p = pp_test$p.value
), 3)
#>     eve    morn    diff      se      lo      hi       t      df       p 
#>   6.580   3.962   2.618   1.186   0.270   4.967   2.208 116.000   0.029 
```

There is the draft's `p = 0.03` (`p = 0.029` rounded to two decimals): mean drops of `6.58` versus `3.96 mmHg`, a difference of `2.62 mmHg` (`SE = 1.19`, `95% CI 0.27 to 4.97`, `t(116) = 2.21`). That CI straddles Harborview's `4 mmHg` MCID, while the available-case interval next will not.

Note `unname()` simply removes the group label attached to `pp_test$estimate`, `pp_test$statistic`, and `pp_test$parameter` (which holds `df`).

=== step === concept
## Keeping Low-Adherence Completers in Their Arm

Now stop dropping the `12` evening and `6` morning completers who had low adherence. Everyone with a week-8 reading stays in the arm they were randomized to (`62` versus `74`).

```r
# Available-case contrast by randomized arm: all 62 vs 74 completers
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
ac_test <- t.test(eve_ac, morn_ac, var.equal = TRUE)
round(c(
  eve = mean(eve_ac), morn = mean(morn_ac),
  diff = unname(ac_test$estimate[1] - ac_test$estimate[2]),
  se = ac_test$stderr, lo = ac_test$conf.int[1], hi = ac_test$conf.int[2],
  t = unname(ac_test$statistic), df = unname(ac_test$parameter),
  p = ac_test$p.value
), 3)
#>     eve    morn    diff      se      lo      hi       t      df       p 
#>   5.500   4.015   1.485   1.108  -0.706   3.677   1.340 134.000   0.182 
```

Keeping all completers drops the difference from `2.62` to `1.49 mmHg` (`5.50` minus `4.01 mmHg`, `SE = 1.11`, `t(134) = 1.34`). The 95% CI (`-0.71` to `3.68 mmHg`) now crosses zero, sits entirely below the `4 mmHg` threshold, and gives `p = 0.182`.

=== step === quiz
## Check: Zero-Change Sensitivity Direction

Suppose we also keep the `24` patients who missed week 8 (`18` evening, `6` morning) by replacing each missing `bp_drop` with `0` mmHg. How will the evening-minus-morning difference change compared with `1.49 mmHg`?

::predict {"correct":2, "gate":true, "code":"bp_zero <- trial$bp_drop\nbp_zero[is.na(bp_zero)] <- 0\nmean(bp_zero[trial$arm == \"evening\"]) - mean(bp_zero[trial$arm == \"morning\"])", "ok":"Right. Replacing 18 missing evening drops with 0 pulls the evening mean down far more than 6 zeros pull down the morning mean.", "no":"Count how many zeros each arm receives: 18 zeros go into the evening arm, while only 6 zeros go into the morning arm."}
- Larger than 1.49 mmHg (above 2.5 mmHg)
- Smaller than 1.49 mmHg (closer to 0.5 mmHg)
- Identical to 1.49 mmHg
::hint Both arm means started positive (5.50 mmHg and 4.01 mmHg), so adding zeros lowers an arm's average.
::hint The evening arm gets three times as many zeros as the morning arm.

=== step === concept
## Zero-Change Sensitivity Check in R

Verify that prediction by restoring all `80` randomized adults per arm: equivalently, appending `18` zeros to the evening arm and `6` zeros to the morning arm matches `bp_zero[is.na(bp_zero)] <- 0` from the prediction check.

```r
# All-randomized conservative zero-change check (80 evening vs 80 morning)
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
eve_z <- c(eve_ac, rep(0, 18))
morn_z <- c(morn_ac, rep(0, 6))
z_test <- t.test(eve_z, morn_z, var.equal = TRUE)
round(c(
  diff = unname(z_test$estimate[1] - z_test$estimate[2]),
  se = z_test$stderr, lo = z_test$conf.int[1], hi = z_test$conf.int[2],
  t = unname(z_test$statistic), df = unname(z_test$parameter),
  p = z_test$p.value
), 3)
#>    diff      se      lo      hi       t      df       p 
#>   0.549   0.979  -1.386   2.483   0.560 158.000   0.576 
```

The conservative estimate shrinks to `0.55 mmHg` (`SE = 0.98`, `95% CI -1.39 to 2.48`, `t(158) = 0.56`, `p = 0.576`). Because the `18` missing evening patients could have quit without improving, Harborview's headline claim does not survive a basic dropout check.

=== step === tryit
## Practice: Count Dropouts and Compare Arms

Using the `trial` data frame below, count missing week-8 readings in the evening arm as `eve_lost`, and filter all available (non-missing) evening drops into `eve_ac`. The final line runs the pooled two-sample `t.test()` automatically.

```r
# Setup: Harborview 160-adult clinic trial (morn_ac already filtered)
set.seed(42)
arm <- rep(c("evening", "morning"), each = 80)
adhered <- c(rep(FALSE, 18), rep(TRUE, 50), rep(FALSE, 12), rep(FALSE, 6), rep(TRUE, 68), rep(FALSE, 6))
bp_drop <- rep(NA_real_, 160)
bp_drop[19:68] <- round(rnorm(50, 6.8, 6.2), 1)
bp_drop[69:80] <- round(rnorm(12, 1.0, 5.5), 1)
bp_drop[87:154] <- round(rnorm(68, 4.2, 6.0), 1)
bp_drop[155:160] <- round(rnorm(6, 3.2, 5.5), 1)
trial <- data.frame(arm = arm, adhered = adhered, bp_drop = bp_drop)
morn_ac <- trial$bp_drop[trial$arm == "morning" & !is.na(trial$bp_drop)]
eve_lost <- ____
eve_ac <- ____
t.test(eve_ac, morn_ac, var.equal = TRUE)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:<<-|->>|->\\s*(?:eve_lost|eve_ac|trial|morn_ac)\\b|\\bassign\\s*[(]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*(eve_lost|eve_ac|trial|morn_ac)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\\n\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;|[\\s\\S]*?(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*eve_lost[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum\\s*[(]\\s*(?:(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))|is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*\\x5B\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*\\x5D\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|(?:base::)?length\\s*[(]\\s*which\\s*[(]\\s*(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*eve_ac[ \\t]*(?:<-|=)[ \\t]*(?:trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*\\x5B\\s*(?:(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))|which\\s*[(]\\s*(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))\\s*[)])\\s*\\x5D|trial\\s*\\x5B\\s*(?:(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))|which\\s*[(]\\s*(?:(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*&\\s*!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]|!\\s*is\\.na\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*[)]\\s*&\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)))\\s*[)])\\s*,\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D|(?:stats::)?na\\.omit\\s*[(]\\s*trial(?:\\$bp_drop|\\x5B\\x5B\\s*(?:\"bp_drop\"|\\x27bp_drop\\x27)\\s*\\x5D\\x5D)\\s*\\x5B\\s*(?:trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D)\\s*==\\s*(?:\"evening\"|\\x27evening\\x27)|(?:\"evening\"|\\x27evening\\x27)\\s*==\\s*trial(?:\\$arm|\\x5B\\x5B\\s*(?:\"arm\"|\\x27arm\\x27)\\s*\\x5D\\x5D))\\s*\\x5D\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Great work. You counted 18 evening dropouts and kept all 62 evening completers in their randomized arm, matching the available-case test (p = 0.182).","no":"Use sum() with is.na() to count missing evening rows in eve_lost, and subset trial$bp_drop with !is.na() and trial$arm == \"evening\" for eve_ac."}
::hint Combine trial$arm == "evening" and is.na(trial$bp_drop) inside sum() using &.
::hint Copy the morn_ac filter line right above and swap "morning" for "evening".
::solution
```r
# Count evening dropouts and compare all available evening vs morning drops
set.seed(42)
arm <- rep(c("evening", "morning"), each = 80)
adhered <- c(rep(FALSE, 18), rep(TRUE, 50), rep(FALSE, 12), rep(FALSE, 6), rep(TRUE, 68), rep(FALSE, 6))
bp_drop <- rep(NA_real_, 160)
bp_drop[19:68] <- round(rnorm(50, 6.8, 6.2), 1)
bp_drop[69:80] <- round(rnorm(12, 1.0, 5.5), 1)
bp_drop[87:154] <- round(rnorm(68, 4.2, 6.0), 1)
bp_drop[155:160] <- round(rnorm(6, 3.2, 5.5), 1)
trial <- data.frame(arm = arm, adhered = adhered, bp_drop = bp_drop)
morn_ac <- trial$bp_drop[trial$arm == "morning" & !is.na(trial$bp_drop)]
eve_lost <- sum(trial$arm == "evening" & is.na(trial$bp_drop))
eve_ac <- trial$bp_drop[trial$arm == "evening" & !is.na(trial$bp_drop)]
t.test(eve_ac, morn_ac, var.equal = TRUE)
```

=== step === concept
## Every Quantity Behind the 95% CI

A checklist-ready results paragraph reports the raw difference alongside its **standard error (SE)** and **95% CI**. Building them step by step shows why `t.test()` returned `-0.706` to `3.677`: `qt(0.975, df = df_ac)` returns the two-sided 95% t multiplier (leaving 2.5% in each tail) for `df_ac = n1 + n2 - 2 = 134`.

```r
# Compute pooled SD, SE, and 95% CI manually and verify against t.test()
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
n1 <- length(eve_ac)
n2 <- length(morn_ac)
df_ac <- n1 + n2 - 2
diff_ac <- mean(eve_ac) - mean(morn_ac)
sp_ac <- sqrt(((n1 - 1) * var(eve_ac) + (n2 - 1) * var(morn_ac)) / df_ac)
se_ac <- sp_ac * sqrt(1 / n1 + 1 / n2)
t_crit <- qt(0.975, df = df_ac)
round(c(diff = diff_ac, sp = sp_ac, se = se_ac, lo = diff_ac - t_crit * se_ac, hi = diff_ac + t_crit * se_ac), 3)
#>   diff     sp     se     lo     hi 
#>  1.485  6.436  1.108 -0.706  3.677 
```

The raw difference is `1.485 mmHg`, the pooled SD (`sp`) is `6.436 mmHg`, and the SE is `1.108 mmHg`. Adding and subtracting `t_crit * se_ac` gives `-0.706` to `3.677 mmHg`, matching `t.test(..., var.equal = TRUE)` to the last digit. You will also reuse `sp_ac` (labeled `sp` inside the helper on the next slide) for standardized effect sizes.

=== step === concept
## Adding Standardized Effect Sizes

Raw units (`mmHg`) let a clinician compare a result against the `4 mmHg` threshold. Dividing the difference by pooled SD (`sp`) puts it in SD units so a later **PRISMA** meta-analysis can pool studies measured on different scales.

**Cohen's d** equals `diff / sp`. **Hedges' g** multiplies `d` by the small-sample correction `1 - 3 / (4 * df - 1)`, which barely nudges large trials and shrinks upward bias in small pilots (at `df = 10` the factor is `0.923`, nearly an 8% shrink).

```r
# Compute Cohen's d and Hedges' g across all three analysis slices
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
std_fx <- function(x, y) {
  df <- length(x) + length(y) - 2
  sp <- sqrt(((length(x) - 1) * var(x) + (length(y) - 1) * var(y)) / df)
  d <- (mean(x) - mean(y)) / sp
  round(c(d = d, g = d * (1 - 3 / (4 * df - 1))), 3)
}
rbind(PP = std_fx(eve_ac[1:50], morn_ac[1:68]),
      AC = std_fx(eve_ac, morn_ac),
      Zero = std_fx(c(eve_ac, rep(0, 18)), c(morn_ac, rep(0, 6))))
#>          d     g
#> PP   0.411 0.409
#> AC   0.231 0.229
#> Zero 0.089 0.088
```

For Harborview's `62` versus `74` completers (`df = 134`), `d = 0.231` and `g = 0.229`, a gap of just `0.002`. Across the three slices, `d` drops from `0.411` (PP) to `0.231` (available-case) to `0.089` (zero-change check).

=== step === quiz
## Check: Why Report Both Raw and Standardized Effects?

Why does a checklist-ready report pair `1.49 mmHg (95% CI -0.71 to 3.68)` with `d = 0.23` (`g = 0.23`) instead of picking only one?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Raw mmHg tells clinicians whether the drop beats the 4 mmHg threshold, and standardized d or g lets later meta-analyses combine trials using different scales.", "no":"Think about two different readers: a doctor deciding on a patient's medicine in mmHg, and a meta-analyst combining trials that measured pressure on different scales."}
- Standardized effect sizes replace the need for a 95% confidence interval.
- Raw units judge clinical size against a real threshold, while standardized units let reviews pool different scales.
- Reporting both automatically lowers the p-value below 0.05.
::hint Ask which number makes sense against 4 mmHg, and which number has no units at all.

=== step === tryit
## Practice: Build the Full Results Numbers

Given the available-case quantities already computed (`n1`, `n2`, `df_ac`, `diff_ac`, `sp_ac`), calculate the standard error `se_ac`, Cohen's `d` as `d_ac`, and Hedges' `g` as `g_ac`.

```r
# Setup: available-case evening (n1 = 62) vs morning (n2 = 74) summaries
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
n1 <- length(eve_ac)
n2 <- length(morn_ac)
df_ac <- n1 + n2 - 2
diff_ac <- mean(eve_ac) - mean(morn_ac)
sp_ac <- sqrt(((n1 - 1) * var(eve_ac) + (n2 - 1) * var(morn_ac)) / df_ac)
se_ac <- ____
d_ac <- ____
g_ac <- ____
round(c(se = se_ac, d = d_ac, g = g_ac), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:<<-|->>|->\\s*(?:se_ac|d_ac|g_ac|sp_ac|n1|n2|df_ac|diff_ac)\\b|\\bassign\\s*[(]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*(se_ac|d_ac|g_ac|sp_ac|n1|n2|df_ac|diff_ac)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\\n\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;|[\\s\\S]*?(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*g_ac[ \\t]*(?:<-|=)(?![=])(?:[^\\n#;\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*\\bd_ac\\b(?:(?:[^#\\n\"\\x27]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;|[\\s\\S]*?(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3})[ \\t]*d_ac[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*se_ac[ \\t]*(?:<-|=)[ \\t]*(?:sp_ac\\s*\\*\\s*(?:(?:base::)?sqrt\\s*[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]|[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]\\s*\\^\\s*(?:0\\.5|\\.5|[(]\\s*1\\s*/\\s*2\\s*[)]))|(?:(?:base::)?sqrt\\s*[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]|[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]\\s*\\^\\s*(?:0\\.5|\\.5|[(]\\s*1\\s*/\\s*2\\s*[)]))\\s*\\*\\s*sp_ac|(?:base::)?sqrt\\s*[(]\\s*(?:sp_ac\\s*\\^\\s*2\\s*/\\s*n1\\s*\\+\\s*sp_ac\\s*\\^\\s*2\\s*/\\s*n2|sp_ac\\s*\\^\\s*2\\s*/\\s*n2\\s*\\+\\s*sp_ac\\s*\\^\\s*2\\s*/\\s*n1)\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*(?:sp_ac\\s*\\^\\s*2\\s*\\*\\s*[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]|[(]\\s*(?:(?:1\\s*/\\s*n1\\s*\\+\\s*1\\s*/\\s*n2|1\\s*/\\s*n2\\s*\\+\\s*1\\s*/\\s*n1)|[(]\\s*(?:n1\\s*\\+\\s*n2|n2\\s*\\+\\s*n1)\\s*[)]\\s*/\\s*[(]\\s*(?:n1\\s*\\*\\s*n2|n2\\s*\\*\\s*n1)\\s*[)])\\s*[)]\\s*\\*\\s*sp_ac\\s*\\^\\s*2)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*d_ac[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:[(]\\s*diff_ac\\s*[)]|diff_ac)\\s*/\\s*(?:[(]\\s*sp_ac\\s*[)]|sp_ac)\\s*[)]|(?:[(]\\s*diff_ac\\s*[)]|diff_ac)\\s*/\\s*(?:[(]\\s*sp_ac\\s*[)]|sp_ac))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:(?:[^#\\n\"\\x27;]|\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)*;){0,3}[ \\t]*g_ac[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*d_ac\\s*[)]|d_ac)\\s*\\*\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)]\\s*[)]|3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)])\\s*[)]|[(]\\s*1\\s*-\\s*(?:[(]\\s*3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)]\\s*[)]|3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)])\\s*[)]\\s*\\*\\s*(?:[(]\\s*d_ac\\s*[)]|d_ac))\\s*[)]|(?:(?:[(]\\s*d_ac\\s*[)]|d_ac)\\s*\\*\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)]\\s*[)]|3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)])\\s*[)]|[(]\\s*1\\s*-\\s*(?:[(]\\s*3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)]\\s*[)]|3\\s*/\\s*[(]\\s*(?:[(]\\s*(?:4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*[)]|4\\s*\\*\\s*df_ac|df_ac\\s*\\*\\s*4)\\s*-\\s*1\\s*[)])\\s*[)]\\s*\\*\\s*(?:[(]\\s*d_ac\\s*[)]|d_ac)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"All three verified: SE = 1.108 mmHg, Cohen's d = 0.231, and Hedges' g = 0.229, giving you every quantity needed for a checklist-ready results paragraph.","no":"Check the three formulas: SE scales sp_ac by sqrt(1/n1 + 1/n2), Cohen's d divides diff_ac by sp_ac, and Hedges' g multiplies d_ac by (1 - 3 / (4 times df_ac minus 1))."}
::hint Use sp_ac and sqrt(1 / n1 + 1 / n2) for se_ac, and divide diff_ac by sp_ac for d_ac.
::hint Wrap the denominator (4 * df_ac - 1) in parentheses inside the Hedges' g correction factor.
::solution
```r
# Compute available-case SE, Cohen's d, and Hedges' g
set.seed(42)
eve_ac <- c(round(rnorm(50, 6.8, 6.2), 1), round(rnorm(12, 1.0, 5.5), 1))
morn_ac <- c(round(rnorm(68, 4.2, 6.0), 1), round(rnorm(6, 3.2, 5.5), 1))
n1 <- length(eve_ac)
n2 <- length(morn_ac)
df_ac <- n1 + n2 - 2
diff_ac <- mean(eve_ac) - mean(morn_ac)
sp_ac <- sqrt(((n1 - 1) * var(eve_ac) + (n2 - 1) * var(morn_ac)) / df_ac)
se_ac <- sp_ac * sqrt(1 / n1 + 1 / n2)
d_ac <- diff_ac / sp_ac
g_ac <- d_ac * (1 - 3 / (4 * df_ac - 1))
round(c(se = se_ac, d = d_ac, g = g_ac), 3)
```

=== step === concept
## Putting It Together: Checklist-Ready Results

Compare Harborview's original draft against the full CONSORT-ready summary built from our verified R numbers:

| Version | Results paragraph |
|---|---|
| **Before (draft)** | Evening dosing lowered blood pressure more than morning dosing (`p = 0.03`). |
| **After (checklist-ready)** | Of 212 screened adults, 52 were excluded (34 criteria, 18 declined) and 160 were randomized (80 evening, 80 morning). Loss to follow-up was 18 (22.5%) vs 6 (7.5%). Analyzing all completers in their assigned arm (62 vs 74), mean systolic BP drop was 5.50 vs 4.01 mmHg: difference 1.49 mmHg (SE 1.11, 95% CI -0.71 to 3.68), t(134) = 1.34, p = 0.182, Cohen's d = 0.23 (Hedges' g = 0.23). Setting missing drops to 0 (80 vs 80) gave 0.55 mmHg (SE 0.98, 95% CI -1.39 to 2.48, p = 0.576, d = 0.09). A per-protocol slice (50 vs 68) gave 2.62 mmHg (SE 1.19, 95% CI 0.27 to 4.97, p = 0.029, d = 0.41). Evidence does not support switching schedules. |

The same transparency habit applies to the other two checklists:

- **STROBE** pairs unadjusted and confounder-adjusted estimates (adjusting for baseline differences between patients) with 95% CIs and missing-data counts per variable.
- **PRISMA** reports databases, search dates, screened and excluded study counts with reasons, risk of bias, and the pooled estimate with its 95% CI and between-study spread.

=== step === concept
## References

::prose-only the sources are text, not a visual

1. [CONSORT 2025 Statement: updated guideline for reporting randomised trials (BMJ)](https://www.bmj.com/content/389/bmj-2024-081123.long)
2. [STROBE Statement Checklists for Observational Studies](https://www.strobe-statement.org/checklists/)
3. [PRISMA 2020 Statement: updated guideline for reporting systematic reviews (BMJ)](https://www.bmj.com/content/372/bmj.n71)
4. [EQUATOR Network: CONSORT Reporting Guideline](https://www.equator-network.org/reporting-guidelines/consort/)

=== step === complete
## Summary

You can now match randomized trials to **CONSORT**, observational studies to **STROBE**, and systematic reviews or meta-analyses to **PRISMA**, naming the flow counts and core reporting checks each checklist puts in the open.

In pure base R, you also turned a bare `p = 0.03` draft claim into a complete results paragraph: arm dropouts and differential attrition, per-protocol versus randomized-arm and zero-change sensitivity contrasts, raw difference with SE and 95% CI, and standardized Cohen's `d` and Hedges' `g`.
