---
title: "Mixed Effects and Longitudinal Models Lesson 1: Why Grouped Data Needs Mixed Models"
description: "See why ordinary regression understates standard errors on grouped data, prove it by simulation in base R, and compare depot averages with fixed effects."
keywords: "grouped data regression, clustered data, mixed effects models, naive lm standard errors, false positives, aggregate group means, fixed effects, R"
mathjax: false
webr: true
curriculum_id: "4.90.1"
post_type: "LESSON"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "1"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_next: ""
course_prev: ""
lesson_access: "free"
catalog_blurb: "See why ordinary regression understates uncertainty on grouped observations."
target_minutes: "12"
---

=== step === cover
## Why Grouped Data Needs Mixed Models

<img src="www/lesson-scenes/Why-Grouped-Data-Breaks-Ordinary-Regression.webp" alt="Two offset wooden loading platforms at sharply different heights, each holding four cardboard parcels, sliced across the middle by a single flat emerald measuring bar" class="lesson-scene-img">

A regional courier network wants to know whether a new morning loading checklist speeds up van dispatch. Six depots roll out the new checklist, six keep the old one, and an analyst pulls 10 van loading logs from each of the 12 depots, giving 120 rows in total.

When the analyst runs ordinary `lm(minutes ~ checklist)` on all 120 rows, the printout looks like a decisive win: the new checklist appears 3.15 minutes faster per van, with a p-value of 0.0055.

Yet every depot has its own dock layout, so vans leaving the same depot rise and fall together. Did the checklist genuinely save time, or did ordinary regression mistake 12 depots for 120 independent observations?

=== step === concept
## Tiny Example: Three Vans, Two Depots

Start with just six van logs from two depots. Depot A has a cramped alley dock that slows every crew down; Depot B has a wide modern bay.

| Depot | Van 1 | Van 2 | Van 3 | Depot average |
|---|---|---|---|---|
| Depot A (tight alley) | 29 min | 30 min | 31 min | 30 min |
| Depot B (wide bay) | 21 min | 22 min | 23 min | 22 min |

<img src="www/lesson-diagrams/Why-Grouped-Data-Breaks-Ordinary-Regression/grouped-vs-flat.svg" alt="Left panel shows six loose grey loading times around 26 minutes as ordinary lm() sees them; right panel highlights two tight groups of three vans separated by an 8-minute baseline shift between Depot B at 22 minutes and Depot A at 30 minutes." class="lesson-diagram">

Ordinary regression sees six unrelated numbers scattered around 26 minutes. In reality, each row carries two separate pieces of information: the dock itself creates an 8-minute **baseline shift** between depots, while individual vans sit within 1 minute of each depot's average.

Data like this, where observations sit inside shared units (vans in depots, students in classrooms, measurements on the same machine), is called **grouped** (or **clustered**) data. Once you observe one van from Depot A taking 30 minutes, the next van from Depot A is not a fresh surprise.

=== step === concept
## Build One Simulated Trial With Zero Effect

To prove how easily ordinary `lm()` gets fooled, let us build a fake dataset where we know the true checklist effect is exactly zero. That way, any "significant" finding is guaranteed to be a false alarm.

In base R below, we create 12 depots with 10 vans each, assign `checklist` (`0` = old, `1` = new) to whole depots, give each depot a random shift around a 25-minute baseline average loading time (SD 5 minutes), and add small van-to-van noise (SD 2 minutes).

```r
# Simulate 12 depots of 10 vans with zero true checklist effect
set.seed(88)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
depot_shift <- rnorm(12, mean = 0, sd = 5)
minutes <- 25 + depot_shift[depot] + rnorm(120, mean = 0, sd = 2)
vans <- data.frame(depot = depot, checklist = checklist, minutes = minutes)
fit_naive <- lm(minutes ~ checklist, data = vans)
round(coef(summary(fit_naive)), 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  26.2327     0.7869 33.3377   0.0000
#> checklist    -3.1481     1.1128 -2.8290   0.0055
```

Here `depot_shift[depot]` uses the 120 repeated depot IDs (`1` to `12`) to give all 10 vans inside a depot that depot's single shift (for example, vans 1 to 10 all receive `depot_shift[1]`).

Look at the `checklist` row: even though the true effect is zero, `lm()` reports a 3.15-minute speedup with a standard error of 1.11 and a p-value of 0.0055. By pure luck, the six depots that received the new checklist happened to have faster docks, and `lm()` treated all 120 vans as independent proof.

=== step === quiz
## Predict What More Vans Do

Suppose the analyst keeps the same 12 depots but pulls 20 vans per depot (240 rows total) instead of opening any new depots.

::predict {"correct":1, "gate":true, "code":"n_old <- 12 * 10; n_new <- 12 * 20; round(sqrt(n_old / n_new), 2)", "ok":"Right. Ordinary lm() treats every extra row as independent evidence, so doubling rows inside the same 12 depots shrinks its claimed standard error to 0.71 of its previous size, even though you still only compared 6 depots against 6.", "no":"Remember how ordinary lm() computes uncertainty: it only counts total rows, not how many separate depots they came from."}
- The naive standard error drops to about 0.71 of its old size
- The naive standard error stays flat because there are still 12 depots
- The naive standard error doubles because more vans add more spread
::hint Ordinary regression ignores depot labels and divides by the square root of total rows.

=== step === concept
## Why Naive Standard Errors Shrink Too Fast

A **standard error** measures how much your estimated checklist effect would bounce around if you ran the rollout again on a fresh batch of depots. To calculate it honestly, a model needs to know how many independent pieces of evidence it actually has, called the **effective sample size**.

<img src="www/lesson-diagrams/Why-Grouped-Data-Breaks-Ordinary-Regression/effective-sample-size.svg" alt="Two 4-by-3 grids of 12 depots with 10 vans each: when there is no dock shift, all 120 vans give mixed readings and naive SE matches the actual spread; when docks differ sharply, the 10 vans in each depot cluster tightly together, leaving closer to 12 independent readings and a naive SE far narrower than reality." class="lesson-diagram">

With zero dock shift, 120 vans behave like 120 independent draws, so naive `lm()` gets the standard error right. With a large dock shift, the 10 vans inside a depot mostly repeat their depot's own baseline.

You are not comparing 60 independent vans against 60 independent vans. You are much closer to comparing 6 depots against 6 depots, so ordinary `lm()` shrinks its standard error far below the true bounce, inflates the t-statistic, and hands out p-values below 0.05 on pure noise.

=== step === quiz
## Connect Grouping to False Alarms

Fill in the three slots to trace why ordinary regression fails on clustered logs.

::fill-blank {"gate":true, "prompt":"When vans share a depot baseline shift, ordinary regression counts ___ rows as independent, producing standard errors that are too ___ and false-alarm rates that are too ___.", "blanks":["correlated", "narrow", "high"], "bank":["correlated", "narrow", "high", "independent", "wide", "low"], "ok":"Spot on. Counting correlated vans as fresh evidence makes the standard error artificially narrow, which pushes too many zero-effect trials below 0.05.", "no":"Walk through the chain step by step: vans inside one depot move together, so lm() thinks it has more independent data than it really does."}
::hint Ask whether two vans at the same depot carry independent or correlated timing information.
::hint Overstating the sample size makes uncertainty look smaller (narrower), so false alarms become more frequent.

=== step === concept
## Run 500 Zero-Effect Trials in Base R

One bad draw like `set.seed(88)` could just be unlucky. To measure the real damage, let us repeat that exact zero-effect rollout 500 times using a base R `for` loop.

Each trial draws 12 fresh depot shifts and fits a naive `lm()`, saving the estimate, claimed SE, and p-value.

After 500 trials, we compare the average claimed SE to the actual SD of the estimates and find how often `p` drops below 0.05.

```r
# Repeat the zero-effect trial 500 times and check naive lm()
set.seed(202)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
# pre-allocate 500 empty slots
est <- numeric(500)
se_claimed <- numeric(500)
pvals <- numeric(500)
for (i in 1:500) {
  shift <- rnorm(12, mean = 0, sd = 5)
  y <- 25 + shift[depot] + rnorm(120, mean = 0, sd = 2)
  # Row 2 is checklist: [1] Estimate, [2] Std. Error, [4] p-value
  cf <- coef(summary(lm(y ~ checklist)))[2, ]
  est[i] <- cf[1]
  se_claimed[i] <- cf[2]
  pvals[i] <- cf[4]
}
round(c(avg_se = mean(se_claimed), actual_sd = sd(est), fp_pct = 100 * mean(pvals < 0.05)), 2)
#>    avg_se actual_sd    fp_pct
#>      0.90      2.87     51.60
```

Inside `100 * mean(pvals < 0.05)`, the test `pvals < 0.05` returns `TRUE`/`FALSE` values (treated as `1`/`0`), so `mean(pvals < 0.05)` gives the fraction below `0.05`.

Those three numbers expose the whole failure. Naive `lm()` promises a standard error of 0.90 minutes on average, yet the real estimate bounces with an SD of 2.87 minutes (more than three times wider), producing a **false-positive rate** of 51.6% instead of the expected 5%.

=== step === widget
## Watch False Positives Climb as Depots Diverge

What happens when depot differences are smaller than 5 minutes? Across four depot-shift SD levels, None (0 min), Small (1 min), Moderate (2.5 min), and Large (5 min), we kept 12 depots, 10 vans per depot, and van noise SD 2 minutes.

Each level ran a fresh batch of 500 zero-effect trials, so exact rates wobble by a couple of percentage points from run to run (explaining 3.8% near 5% for None and 53.6% vs 51.6% for Large).

Toggle between `bar` and `line` below to inspect how quickly the false-positive rate of naive `lm()` climbs past 5%, then press Run to render the ggplot2 chart in R.

::widget chart-plotter {"data":[{"x":"None","y":3.8},{"x":"Small","y":24.0},{"x":"Moderate","y":48.6},{"x":"Large","y":53.6}],"geoms":["bar","line"],"x":"shift_level","y":"false_pos_pct","code":{"bar":"ggplot(fp_rates, aes(factor(shift_level, levels = c(\"None\", \"Small\", \"Moderate\", \"Large\")), false_pos_pct)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Depot shift level\", y = \"False-positive rate (%)\")","line":"ggplot(fp_rates, aes(factor(shift_level, levels = c(\"None\", \"Small\", \"Moderate\", \"Large\")), false_pos_pct, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  labs(x = \"Depot shift level\", y = \"False-positive rate (%)\")"}}

Even a small 1-minute depot shift drives the false-positive rate from near 5% all the way to 24.0%. You do not need extreme groups to break ordinary regression.

=== step === quiz
## Check the Honest Baseline

Drag the slider to answer what an honest test should do when the true effect is zero.

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":30, "answer":5, "tol":2, "label":"Target false-positive rate at alpha = 0.05 (true effect = 0)", "unit":"%", "ok":"Yes. Setting alpha to 0.05 promises roughly 5% false positives under zero true effect. Seeing 51.6% proves the test is badly miscalibrated.", "no":"Look at the significance cutoff itself: alpha = 0.05 is the fraction of zero-effect trials allowed to trigger a false alarm."}
::hint When the true effect is zero, the p-value threshold alpha equals the expected false-positive rate expressed as a percent.

=== step === tryit
## Try It: Expose a Naive False-Positive Rate

Run your own simulation with 10 depots of 8 vans (80 rows) and zero true effect. Complete the two `____` blanks so the loop fits a naive `lm()` predicting `minutes` from `checklist` and then computes the fraction of trials with `pvals` below 0.05.

```r
# Run 200 zero-effect trials across 10 depots of 8 vans
set.seed(77)
depot <- rep(1:10, each = 8)
checklist <- rep(c(0, 1), each = 40)
n_sim <- 200
pvals <- numeric(n_sim)

for (i in 1:n_sim) {
  shift <- rnorm(10, mean = 0, sd = 4)
  minutes <- 25 + shift[depot] + rnorm(80, mean = 0, sd = 2)
  fit <- ____
  pvals[i] <- coef(summary(fit))[2, 4]
}

fp_rate <- ____
fp_rate
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:\\x3c-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:\\x3c-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fp_rate[ \\t]*(?:\\x3c-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fp_rate[ \\t]*(?:\\x3c-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*fit[ \\t]*(?:\\x3c-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*checklist[ \\t]*[)][ \\t]*(?:[;}]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fp_rate[ \\t]*(?:\\x3c-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:(?:base::)?length[ \\t]*[(][ \\t]*pvals[ \\t]*[)]|n_sim|200))|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)|[(][ \\t]*(?:pvals[ \\t]*\\x3c[ \\t]*0?\\.05|0?\\.05[ \\t]*\\x3e[ \\t]*pvals)[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:(?:base::)?length[ \\t]*[(][ \\t]*pvals[ \\t]*[)]|n_sim|200)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Even with 10 depots of 8 vans, naive lm() flags half of all zero-effect trials (0.50) instead of 0.05.", "no":"Fit lm(minutes ~ checklist) inside the loop, then average the logical test pvals below 0.05 using mean()."}
::hint Inside the loop, fit `minutes ~ checklist` with `lm()`.
::hint After the loop, `mean()` applied to a TRUE/FALSE comparison returns the proportion that are TRUE.
::solution
```r
# Run 200 zero-effect trials across 10 depots of 8 vans
set.seed(77)
depot <- rep(1:10, each = 8)
checklist <- rep(c(0, 1), each = 40)
n_sim <- 200
pvals <- numeric(n_sim)

for (i in 1:n_sim) {
  shift <- rnorm(10, mean = 0, sd = 4)
  minutes <- 25 + shift[depot] + rnorm(80, mean = 0, sd = 2)
  fit <- lm(minutes ~ checklist)
  pvals[i] <- coef(summary(fit))[2, 4]
}

fp_rate <- mean(pvals < 0.05)
fp_rate
```

=== step === concept
## Option 1: Average Each Depot Down to One Row

Now that we know why naive `lm()` fails, let us try the simplest base R repair: **group-mean aggregation** with `aggregate()`. Instead of passing 10 correlated vans per depot into `lm()`, collapse each depot into its single average loading time.

Below we rebuild the exact same `set.seed(88)` dataset from earlier, collapse `vans` to 12 depot rows, and refit `lm(minutes ~ checklist)`. We also attach `dock_age` (years since each dock was built) so we can test a second depot-level attribute shortly.

Putting `+ checklist + dock_age` on the right side of `aggregate(minutes ~ depot + checklist + dock_age, ...)` keeps those columns without splitting any depot, because every van inside a depot shares the same values.

```r
# Collapse 120 vans down to 12 depot means and refit lm()
set.seed(88)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
depot_shift <- rnorm(12, mean = 0, sd = 5)
minutes <- 25 + depot_shift[depot] + rnorm(120, mean = 0, sd = 2)
dock_age <- rep(c(18, 4, 15, 22, 9, 12, 6, 20, 14, 3, 17, 10), each = 10)
vans <- data.frame(depot = depot, checklist = checklist, dock_age = dock_age, minutes = minutes)
depot_means <- aggregate(minutes ~ depot + checklist + dock_age, data = vans, FUN = mean)
fit_agg <- lm(minutes ~ checklist, data = depot_means)
nrow(depot_means)
#> [1] 12
round(coef(summary(fit_agg)), 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  26.2327     2.5845 10.1501   0.0000
#> checklist    -3.1481     3.6550 -0.8613   0.4092
```

Notice what changed and what stayed identical. The estimated `checklist` difference is still -3.1481 minutes, because every depot had 10 vans, yet the standard error jumped from 1.1128 to 3.6550 and the p-value rose from 0.0055 to 0.4092: the false alarm disappears.

=== step === concept
## What Aggregation Keeps and What It Loses

::prose-only concise trade-off table summarizing depot-mean aggregation

Collapsing to one row per depot works cleanly for a quick check on balanced data, yet throwing away 108 rows comes with real costs.

| Dimension | With `aggregate()` depot means | Why it matters in practice |
|---|---|---|
| Effective sample size | Preserved (12 independent rows) | Standard errors and p-values stay honest when every depot has 10 vans |
| Depot-level predictors | Preserved (`checklist`, `dock_age`) | Predictors that stay constant inside a depot can still be estimated |
| Van-level predictors | Lost | You cannot model individual van features like parcel count or driver shift |
| Unequal depot sizes | Ignored by unweighted `lm()` | A noisy depot with 3 vans gets the same weight as a steady depot with 30 vans |

If your study has equal group sizes and only asks about a group-level change, `aggregate()` is often enough. The moment you also care about individual vans or uneven counts per depot, aggregation leaves too much behind.

=== step === quiz
## Check Unequal Depot Sizes

Depot 1 logged 3 vans and Depot 2 logged 30 vans. You run `aggregate()` to get one average per depot, then fit an unweighted `lm()` on those depot averages. What goes wrong?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. Once each depot becomes a single row, unweighted lm() has no way to tell that Depot 2 summarizes ten times as many vans as Depot 1.", "no":"Think about what the aggregated table looks like: every depot is reduced to a single row, hiding how many vans formed that average."}
- Both depots get equal weight even though Depot 2 carries far more data
- The standard error collapses back to the naive 33-van value
- R automatically drops Depot 1 because it has fewer than 5 vans
::hint After `aggregate()`, nothing in `minutes ~ checklist` tracks how many vans went into each depot average.

=== step === concept
## Option 2A: Fixed Effects on a Depot-Level Predictor

A second base R strategy keeps all 120 van rows and gives every depot its own baseline intercept, an approach called **fixed effects**. Because `depot` is stored as integers `1` to `12`, we wrap it in `factor(depot)` so R treats the IDs as 12 separate categories instead of fitting a numeric slope.

<img src="www/lesson-diagrams/Why-Grouped-Data-Breaks-Ordinary-Regression/fixed-effects-absorbs-shift.webp" alt="Two four-legged wooden loading platforms holding identical stacks of four cardboard parcels; a solid ochre amber riser block lifts the shorter right platform so both tabletops sit level under a flat emerald bar" data-caption="An amber riser absorbs the height shift between docks, leveling both platforms under the emerald bar with zero gap left for checklist." class="lesson-intuition-img">

First, try pairing `factor(depot)` with `checklist`, which never changes inside a depot. Inside Depot 1 every van has `checklist = 0`, so knowing the depot already determines `checklist`.

```r
# Fit fixed effects with a depot-level predictor (checklist)
set.seed(88)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
depot_shift <- rnorm(12, mean = 0, sd = 5)
dock_age <- rep(c(18, 4, 15, 22, 9, 12, 6, 20, 14, 3, 17, 10), each = 10)
minutes <- 25 + depot_shift[depot] + rnorm(120, mean = 0, sd = 2)
vans <- data.frame(depot = depot, checklist = checklist, dock_age = dock_age, minutes = minutes)
fit_fe_chk <- lm(minutes ~ factor(depot) + checklist, data = vans)
coef(fit_fe_chk)["checklist"]
#> checklist
#>        NA
```

Because `factor(depot)` already absorbs every depot's baseline average, there is zero depot-to-depot difference left for `checklist` to explain, so R prints `NA`. Fixed effects protect you from false alarms, yet they cannot estimate any predictor that stays constant inside a depot.

=== step === concept
## Option 2B: Fixed Effects on a Within-Depot Predictor

Now watch fixed effects shine on a **within-depot predictor**: `van_load`, the number of parcels loaded onto each individual van (true effect: 0.25 extra minutes per parcel). Unlike `checklist`, `van_load` changes from van to van inside every depot.

In the simulation below, writing `(van_load - 40)` centers parcel count around the 40-parcel average so a typical van keeps the 25-minute baseline.

```r
# Fit fixed effects with a within-depot predictor (van_load)
set.seed(88)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
depot_shift <- rnorm(12, mean = 0, sd = 5)
van_load <- round(rnorm(120, mean = 40, sd = 8))
minutes <- 25 + depot_shift[depot] + 0.25 * (van_load - 40) + rnorm(120, mean = 0, sd = 2)
vans_load <- data.frame(depot = depot, checklist = checklist, van_load = van_load, minutes = minutes)
fit_fe_load <- lm(minutes ~ factor(depot) + van_load, data = vans_load)
round(coef(summary(fit_fe_load))["van_load", ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|)
#>     0.2437     0.0245     9.9285     0.0000
```

Fixed effects removes all dock baseline shifts and recovers 0.2437 minutes per parcel (right on top of the true 0.25) with a tight standard error of 0.0245. You get clean van-level precision because `van_load` varies inside each depot rather than only between depots.

=== step === quiz
## Predict Fixed Effects on Dock Age

In `vans`, `dock_age` is fixed at one constant age per depot. Predict what R returns for the `dock_age` coefficient below.

::predict {"correct":3, "gate":true, "code":"coef(lm(minutes ~ factor(depot) + dock_age, data = vans))[\"dock_age\"]", "ok":"Exactly right. Because dock_age never changes inside a depot, factor(depot) already explains 100% of its variation, leaving dock_age dropped as NA.", "no":"Ask whether dock_age changes from one van to another inside the same depot."}
- The same slope and standard error as `aggregate()`
- A positive slope with a p-value below 0.05
- `NA`, because `factor(depot)` absorbs every depot-level predictor
::hint Compare `dock_age` to `checklist`: both are constant for all 10 vans inside a given depot.

=== step === tryit
## Try It: Compare Aggregation and Fixed Effects

Below are 8 depots with 10 vans each (`vans`). Complete both `____` blanks:
1. Collapse `vans` to one mean row per depot (keeping `depot` and `checklist`) using `aggregate()`.
2. Fit a fixed-effects model for the van-level predictor `van_load` controlling for `factor(depot)` on `vans`.

```r
# Compare depot-mean aggregation and depot fixed effects
set.seed(55)
depot <- rep(1:8, each = 10)
checklist <- rep(c(0, 1), each = 40)
van_load <- round(rnorm(80, mean = 40, sd = 8))
shift <- rnorm(8, mean = 0, sd = 5)
minutes <- 24 + shift[depot] + 0.30 * (van_load - 40) + rnorm(80, mean = 0, sd = 2)
vans <- data.frame(depot = depot, checklist = checklist, van_load = van_load, minutes = minutes)

depot_means <- ____
fit_fe <- ____
nrow(depot_means)
round(coef(summary(fit_fe))["van_load", ], 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depot_means[ \\t]*(?:\\x3c-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*depot_means[ \\t]*(?:\\x3c-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_fe[ \\t]*(?:\\x3c-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_fe[ \\t]*(?:\\x3c-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depot_means[ \\t]*(?:\\x3c-|=)[ \\t]*(?:(?:stats::)?aggregate[ \\t]*[(][ \\t]*(?:(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)|(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*vans|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)|FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans|FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot))[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?aggregate[ \\t]*[(][ \\t]*(?:(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)|(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*vans|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)|FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans|FUN[ \\t]*=[ \\t]*(?:(?:base::)?mean|\\x22mean\\x22|\\x27mean\\x27)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:(?:x|formula)[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:depot[ \\t]*\\+[ \\t]*checklist|checklist[ \\t]*\\+[ \\t]*depot))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_fe[ \\t]*(?:\\x3c-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*)?(?:(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)](?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*van_load|van_load(?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)])(?:[ \\t]*(?:-[ \\t]*1|\\+[ \\t]*0))?[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*)?(?:(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)](?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*van_load|van_load(?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)])(?:[ \\t]*(?:-[ \\t]*1|\\+[ \\t]*0))?)[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*)?(?:(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)](?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*van_load|van_load(?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)])(?:[ \\t]*(?:-[ \\t]*1|\\+[ \\t]*0))?[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?vans|data[ \\t]*=[ \\t]*vans[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?minutes[ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*)?(?:(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)](?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*van_load|van_load(?:[ \\t]*-[ \\t]*1)?[ \\t]*\\+[ \\t]*(?:as\\.)?factor[ \\t]*[(][ \\t]*depot[ \\t]*[)])(?:[ \\t]*(?:-[ \\t]*1|\\+[ \\t]*0))?)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! You collapsed vans to 8 independent depot rows and estimated van_load (0.2662, true 0.30) after controlling for depot baselines.", "no":"Use aggregate(minutes ~ depot + checklist, data = vans, FUN = mean) for depot_means, and lm(minutes ~ factor(depot) + van_load, data = vans) for fit_fe."}
::hint For `depot_means`, pass `minutes ~ depot + checklist`, `data = vans`, and `FUN = mean` to `aggregate()`.
::hint Wrap `depot` inside `factor(depot)` alongside `van_load` inside `lm(..., data = vans)`.
::solution
```r
# Compare depot-mean aggregation and depot fixed effects
set.seed(55)
depot <- rep(1:8, each = 10)
checklist <- rep(c(0, 1), each = 40)
van_load <- round(rnorm(80, mean = 40, sd = 8))
shift <- rnorm(8, mean = 0, sd = 5)
minutes <- 24 + shift[depot] + 0.30 * (van_load - 40) + rnorm(80, mean = 0, sd = 2)
vans <- data.frame(depot = depot, checklist = checklist, van_load = van_load, minutes = minutes)

depot_means <- aggregate(minutes ~ depot + checklist, data = vans, FUN = mean)
fit_fe <- lm(minutes ~ factor(depot) + van_load, data = vans)
nrow(depot_means)
round(coef(summary(fit_fe))["van_load", ], 4)
```

=== step === concept
## Three Base R Approaches Side by Side

Run all three approaches on the same dataset (`checklist` true effect = 0, `van_load` true slope = 0.25): a naive **pooled** `lm()` (stacking all 120 vans into one regression ignoring depot labels), `aggregate()` depot means, and fixed effects.

Rebuilding `minutes` with `van_load` generates a slightly different simulated column of loading times, which is why `aggregate()` shifts slightly from -3.1481 to -3.1601.

```r
# Compare naive lm(), aggregate(), and fixed effects on identical data
set.seed(88)
depot <- rep(1:12, each = 10)
checklist <- rep(c(0, 1), each = 60)
depot_shift <- rnorm(12, mean = 0, sd = 5)
van_load <- round(rnorm(120, mean = 40, sd = 8))
minutes <- 25 + depot_shift[depot] + 0.25 * (van_load - 40) + rnorm(120, mean = 0, sd = 2)
vans_cmp <- data.frame(depot = depot, checklist = checklist, van_load = van_load, minutes = minutes)
dm_cmp <- aggregate(minutes ~ depot + checklist, data = vans_cmp, FUN = mean)
round(coef(summary(lm(minutes ~ checklist + van_load, data = vans_cmp)))[c("checklist", "van_load"), ], 4)
#>           Estimate Std. Error t value Pr(>|t|)
#> checklist  -3.1901     1.0776 -2.9603   0.0037
#> van_load    0.2254     0.0715  3.1541   0.0020
round(coef(summary(lm(minutes ~ checklist, data = dm_cmp)))["checklist", ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|)
#>    -3.1601     3.5001    -0.9029     0.3878
round(coef(summary(lm(minutes ~ factor(depot) + van_load, data = vans_cmp)))["van_load", ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|)
#>     0.2437     0.0245     9.9285     0.0000
```

| Approach | Rows used | `checklist` (true 0) | `van_load` (true 0.25) | Main trade-off |
|---|---|---|---|---|
| Naive pooled `lm()` | 120 vans | -3.19 (SE 1.08, p = 0.0037) | 0.23 (SE 0.0715) | False positives on depot effects; noisy van slope |
| `aggregate()` means | 12 depots | -3.16 (SE 3.50, p = 0.3878) | Lost | Loses van-level rows and unequal group weights |
| Fixed effects `factor(depot)` | 120 vans | `NA` (dropped) | 0.24 (SE 0.0245) | Cannot estimate depot-level predictors |

Compare the `checklist` and `van_load` columns across all three rows: naive pooled `lm()` gets the standard error wrong in opposite directions on the two predictors.

=== step === concept
## Same Naive Model, Opposite SE Mistakes

::prose-only concise explanation of why naive pooled lm() makes depot-level SEs too narrow and within-depot SEs too wide

Look closely at why naive pooled `lm()` misses in opposite directions depending on which predictor you care about:

- **Depot-level predictor** (`checklist`): Because `checklist` only changes across the 12 depots, naive pooled `lm()` overcounts 12 depots as 120 independent rows, making its standard error far too **narrow** (`1.0776` vs `3.5001` under `aggregate()`).
- **Within-depot predictor** (`van_load`): Because `van_load` changes from van to van inside every depot, ignoring dock shifts dumps large between-depot baseline differences into leftover noise, making the naive standard error nearly 3x too **wide** (`0.0715` vs `0.0245` under fixed effects).

=== step === concept
## When You Need a Mixed-Effects Model

::prose-only conceptual bridge explaining when mixed-effects models are needed

Each base R tool handles one side well and breaks on the other. When you need individual van rows (with unequal depot sizes and `van_load`) alongside depot-level predictors (`checklist` or `dock_age`) and honest standard errors, use a **mixed-effects model**.

Instead of spending a separate fixed baseline parameter for each of the 12 depots (which swallows `checklist`), a mixed-effects model treats depot shifts as random draws from one shared distribution across depots.

That single change keeps all 120 rows in one model while still letting you estimate both `checklist` and `van_load`.

=== step === quiz
## True or False Across the Three Approaches

Select every statement that is true on our clustered parcel depot dataset.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Depot averages protect balanced group-level inference, while fixed effects excel at within-depot slopes like van_load at the cost of dropping depot-level predictors.", "no":"Remember that 120 van rows still come from only 12 independent depots, and factor(depot) absorbs every predictor that stays constant inside a depot."}
- `aggregate()` yields honest standard errors for a balanced depot-level comparison like `checklist`
- Naive pooled `lm()` fixes clustered standard errors automatically once you have at least 100 rows
- Fixed effects with `factor(depot)` recovers `van_load` precisely but drops depot-level predictors as `NA`
- Fixed effects with `factor(depot)` estimates both `checklist` and every separate depot intercept cleanly
::hint Adding more vans inside the same depots never creates new independent depots.
::hint Remember which predictor stays constant inside every depot and which one varies from van to van.

=== step === quiz
## Pick the Right Tool for Each Goal

Match each analysis need to the approach that fits it cleanly.

::match {"gate":true, "prompt":"Match each parcel-depot goal to the right modeling approach.", "pairs":[["Balanced depot-level checklist check only","aggregate() depot means"],["Estimate van_load while removing dock shifts","Fixed effects (factor(depot))"],["Keep all vans and still test depot checklist","Mixed-effects model"],["120 unrelated vans with zero shared baseline","Ordinary pooled lm()"]], "ok":"All four matched! Knowing what each simple tool keeps and loses tells you immediately when a mixed-effects model is required.", "no":"Think about two questions: do observations share a group baseline, and do you need both group-level and row-level predictors?"}
::hint Ordinary pooled `lm()` is only safe when rows share no group baseline shift.
::hint Fixed effects handle predictors that change inside a depot, whereas mixed-effects models handle both levels together.

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team, [lm() - Fitting Linear Models](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html), R `stats` package documentation.
- R Core Team, [aggregate() - Compute Summary Statistics of Data Subsets](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aggregate.html), R `stats` package documentation.
- Hurlbert, S. H. (1984), [Pseudoreplication and the design of ecological field experiments](https://doi.org/10.2307/1942661), *Ecological Monographs*, 54(2), 187-211.
- Gelman, A., and Hill, J. (2007), [Data Analysis Using Regression and Multilevel/Hierarchical Models](https://stat.columbia.edu/~gelman/arm/), Cambridge University Press.
- Bolker, B., [GLMM FAQ](https://bbolker.github.io/mixedmodels-misc/glmmFAQ.html), community reference on mixed-effects modeling pitfalls.

=== step === complete
## Lesson Complete

You saw how shared group baselines shrink the effective sample size and proved by base R simulation why ordinary `lm()` turns zero-effect data into artificially narrow standard errors and inflated false positives. You also compared `aggregate()` depot means with `factor(depot)` fixed effects, saw exactly what each preserves or drops, and learned to spot when a mixed-effects model is required.
