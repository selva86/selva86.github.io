---
title: "Mixed Effects and Longitudinal Models Lesson 2: Random Intercepts and Random Slopes"
description: "Model varying group baselines and slopes with nlme::lme(), inspect group deviations and variance summaries, and see why omitting random slopes narrows the average slope interval."
catalog_blurb: "Fit random intercepts and random slopes to uncover varying group effects."
post_type: "LESSON"
curriculum_id: "4.90.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "2"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Why-Grouped-Data-Breaks-Ordinary-Regression"
course_next: "Modeling-Change-Within-a-Person"
target_minutes: "13"
---

=== step === cover
## Random Intercepts and Random Slopes
<img src="www/lesson-scenes/Random-Intercepts-and-Random-Slopes.svg" alt="Flat vector illustration of a sealed shipping box, clipboard with slanted trend lines, and stopwatch" class="lesson-scene-img">

You manage operations across 18 regional packing depots. Leadership wants to decide whether to fund a 6-hour coaching program across the entire network, and that decision depends on the average speed gain per coaching hour.

At each depot, 12 workers logged between 0 and 5.5 hours of coaching (216 workers total), and you recorded their packing speed in boxes per hour. Older depots start slower and newer depots start faster, so you account for those different starting baselines by giving each depot its own intercept while holding every depot to one shared slope.

That model reports a crisp average gain of +3.41 boxes/hr per coaching hour, with a 95% confidence interval from 3.07 to 3.75. Yet when you visit the depots in person, Depot P barely moves (about +0.5 boxes/hr per coaching hour) while Depot R climbs steeply (about +7.3 boxes/hr per coaching hour).

How do you let each depot keep its own baseline and its own slope in one model, and why does forcing a shared slope make that confidence interval falsely narrow?

=== step === concept
## Four Depots Up Close

Before fitting any model across all 18 depots, look at three individual workers (one at `0.0`, one at `2.5`, and one at `5.5` hours) from each of four depots in the network.

| Depot | 0.0 hours | 2.5 hours | 5.5 hours | Change (0.0 to 5.5 hrs) |
| --- | ---: | ---: | ---: | ---: |
| Depot C | 39.1 | 43.2 | 43.6 | +4.5 boxes/hr |
| Depot F | 44.8 | 48.8 | 65.9 | +21.1 boxes/hr |
| Depot P | 69.4 | 68.3 | 76.3 | +6.9 boxes/hr |
| Depot R | 49.9 | 65.6 | 86.2 | +36.3 boxes/hr |

Two things differ at the same time: each depot starts in a very different place at 0 hours (`39.1` up to `69.4` boxes/hr), and each responds to coaching at a very different rate (`+4.5` up to `+36.3` boxes/hr over 5.5 hours).

Each cell is a single worker with day-to-day noise, which is why Depot P dips from `69.4` to `68.3`. Its two-worker jump of `+6.9` (`+1.25`/hr over 5.5 hours) also looks steeper than its full-depot trend of `+0.5`/hr. Next, let us plot all 12 workers per depot.

=== step === concept
## Parallel Lines vs. Tilted Lines

Here are all 12 workers from each of those four depots, plotted on identical axes. The left panel fits one shared slope to every depot; the right panel lets each depot tilt its own line.

<img src="www/lesson-diagrams/Random-Intercepts-and-Random-Slopes/intercepts-vs-slopes.svg" alt="Side-by-side plots of depots C, F, P, and R showing parallel random-intercept lines on the left and varying-slope lines on the right" class="lesson-diagram">

Look at Depot R (orange) at 5.5 hours on the left: the parallel line sits well below the actual workers because it is locked to the average slope of 3.41. Look at Depot C (slate) at 5.5 hours: its parallel line overshoots the actual workers for the opposite reason.

In mixed-effects modeling, a **random intercept** gives each group its own starting level (shifting its line up or down). A **random slope** gives each group its own effect of the predictor (tilting its line steeper or flatter).

=== step === quiz
## Quick Check: Read the Two Random Effects

Match each depot pattern from the plot to the intercept and slope pair that describes it.

::match {"gate":true, "prompt":"Pair each depot behavior (from the right-hand fitted lines on the previous plot) with its intercept and slope description.", "pairs":[["Depot P: starts near 70, gains ~0.5/hr","High intercept, flat slope"],["Depot C: starts near 39, gains ~0.8/hr","Low intercept, flat slope"],["Depot F: starts near 42, gains ~4.9/hr","Low intercept, steep slope"],["Depot R: starts near 49, gains ~7.3/hr","Middle intercept, steepest slope"]], "ok":"Exactly right. Intercepts control where a line starts at zero hours, and slopes control how fast it rises per hour.", "no":"Look at the starting height at 0 hours for the intercept, and the steepness from 0 to 5.5 hours for the slope."}
::hint Compare the four depots at 0 hours first: P is highest, R is near the middle, and C and F are lowest.
::hint Then compare steepness from left to right: R climbs fastest, F climbs strongly, and P and C stay almost flat.

=== step === concept
## Build the 18-Depot Dataset

Now let us move from those four example depots into R so we can model all 18 depots together.

Every runnable block below builds the exact same 216-worker simulated dataset inline with `set.seed(220)` so you can run any block on its own.

In the simulation, `54` is the true average starting speed, `3.6` is the true average slope, `u0` and `u1` add each depot's intercept shift (SD `7`) and slope shift (SD `1.8`), and `2.1` is worker noise. Then `idx <- as.integer(depot)` maps depot labels (`A` to `R`) to indices (`1` to `18`) so `u0[idx]` and `u1[idx]` pick each depot's shifts.

The first line, `library(nlme)`, loads the mixed-modeling package we will use next. Run the block below to inspect the data.

```r
# Build the 18-depot coaching dataset and inspect its size and first rows
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

dim(df)
#> [1] 216   3
head(df, 4)
#>   depot train_hrs boxes_hr
#> 1     A       0.0     49.1
#> 2     A       0.5     45.1
#> 3     A       1.0     49.7
#> 4     A       1.5     51.3
range(df$boxes_hr)
#> [1] 35.9 95.2
```

Each row is one worker: `depot` identifies which of the 18 sites (A through R) they work in, `train_hrs` records coaching hours from 0.0 to 5.5, and `boxes_hr` is packing speed. In the printed output, `dim(df)` confirms `216` worker rows across `3` columns, `head(df, 4)` shows the first four workers in Depot A, and `range(df$boxes_hr)` spans `35.9` to `95.2` boxes/hr.

=== step === concept
## Fit the Random-Intercept Model

Start with the parallel-lines model using `lme()` from `nlme`. The first formula (`boxes_hr ~ train_hrs`) sets the overall average line (the **fixed effects**). The `random` argument tells `lme()` which parts vary by depot: `~ 1 | depot` (where `|` reads as "grouped by") lets only the intercept (`1`) vary.

```r
# Fit a random-intercept model (parallel lines across depots)
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_ri <- lme(boxes_hr ~ train_hrs, random = ~ 1 | depot, data = df)
round(summary(fit_ri)$tTable, 4)
#>               Value Std.Error  DF t-value p-value
#> (Intercept) 52.2224    2.1623 197 24.1512       0
#> train_hrs    3.4110    0.1717 197 19.8624       0
round(fit_ri$sigma, 2)
#> [1] 4.36
```

Here `summary(fit_ri)$tTable` prints the fixed-effects table (with `(Intercept)` `52.2224` as average speed at 0 hours). Look at those three key numbers: the average coaching slope is `3.4110` boxes/hr per hour, its standard error is a tiny `0.1717`, and the leftover worker-level residual SD (`fit_ri$sigma`) is `4.36` boxes/hr.

=== step === quiz
## Predict the Slopes in `fit_ri`

Suppose you ask `fit_ri` for the fitted intercept and slope of depots C, P, and R with `coef(fit_ri)` (unlike `lm()`, `coef()` on an `lme` model returns one row per depot). What will appear in the `train_hrs` column?

::predict {"correct":2, "gate":true, "code":"coef(fit_ri)[c(\"C\", \"P\", \"R\"), ]", "ok":"Spot on. Because random = ~ 1 | depot allows only intercepts to vary, every depot shares the exact same slope of 3.41.", "no":"Look at the random formula: ~ 1 | depot includes 1 (the intercept) but does not include train_hrs."}
- Three different slopes matching each depot's raw data
- The exact same slope (3.41) for all three depots
- Zero for every depot because only 1 is in the random formula
::hint In R formulas, 1 stands for the intercept and a predictor name stands for its slope.
::hint The fixed-effect estimate for train_hrs is 3.41; without a random slope, every group keeps that exact number.

=== step === concept
## Add a Random Slope in `nlme`

Now add `train_hrs` to the left side of the bar in `random`. Writing `random = ~ 1 + train_hrs | depot` lets each depot keep both its own intercept (`1`) and its own slope (`train_hrs`). In R, `~ train_hrs | depot` means the exact same thing because intercepts are included automatically, and writing `1 +` makes it explicit.

```r
# Fit a random-intercept + random-slope model (tilted lines across depots)
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
round(summary(fit_rs)$tTable, 4)
#>               Value Std.Error  DF t-value p-value
#> (Intercept) 52.2224    2.0397 197 25.6025       0
#> train_hrs    3.4110    0.5276 197  6.4651       0
round(fit_rs$sigma, 2)
#> [1] 1.96
```

Wait a second. The point estimate for `train_hrs` stayed at `3.4110` (because every depot has the exact same coaching hours from 0 to 5.5, so the design is perfectly balanced). Yet the residual SD fell from `4.36` down to `1.96` (right near the true `2.1` worker noise we simulated earlier), and the slope standard error jumped from `0.1717` to `0.5276`!

=== step === quiz
## Quick Check: Build the Random-Slope Formula

Complete the `lme()` call so that each depot gets both its own baseline speed and its own coaching slope.

::fill-blank {"gate":true, "prompt":"lme(boxes_hr ~ ___, random = ~ ___ | depot, data = df)", "blanks":["train_hrs","1 + train_hrs"], "bank":["train_hrs","1 + train_hrs","1","depot"], "ok":"You nailed it. train_hrs on the fixed side estimates the network average slope, and 1 + train_hrs on the random side lets both intercepts and slopes vary by depot.", "no":"Put the predictor alone on the fixed side, and include both 1 (intercept) and the predictor (slope) before the bar in random."}
::hint The fixed-effect formula models boxes_hr as a function of coaching hours.
::hint To let both intercept and slope vary by depot, both 1 and train_hrs belong to the left of the | symbol.

=== step === concept
## Why the Slope SE Triples

Earlier, adding random slopes jumped the `train_hrs` SE from `0.1717` to `0.5276`. Put the 95% confidence interval for the average `train_hrs` slope from three models on the same scale: naive OLS (`lm()`), random intercept only (`fit_ri`), and random intercept plus random slope (`fit_rs`).

<img src="www/lesson-diagrams/Random-Intercepts-and-Random-Slopes/se-ci-comparison.svg" alt="Comparison of 95 percent confidence intervals for the average coaching slope: naive OLS 2.66 to 4.16, random intercept 3.07 to 3.75, and random intercept plus slope 2.37 to 4.45" class="lesson-diagram">

That pattern surprises almost everyone the first time they see it: `fit_ri` has an even narrower SE (`0.172`) than naive OLS (`0.382`). Because `train_hrs` varies inside every depot, subtracting depot baselines strips out the large baseline spread. That drops residual SD to `4.36`, compared to ordinary regression's residual SD of `9.69` (which you are about to verify in R).

With every depot forced to share one slope, `fit_ri` treats all 216 worker residuals as direct evidence about a single universal number. Once you add the random slope (`fit_rs`), uncertainty in the average slope reflects how widely the **18 depot slopes** disagree with one another, widening the SE to `0.528`.

=== step === concept
## Verify the OLS Baseline and Compare All Three

You have already fitted `fit_ri` and `fit_rs`. Run ordinary regression (`lm()`) below to check the naive OLS baseline:

- `coef(summary(fit_ols))[2, 1:2]` pulls row 2's slope and SE.
- `confint(fit_ols)[2, ]` pulls its 95% CI.
- `summary(fit_ols)$sigma` gives its residual SD.

```r
# Fit naive OLS to check its slope SE, 95% CI, and residual SD
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_ols <- lm(boxes_hr ~ train_hrs, data = df)
round(coef(summary(fit_ols))[2, 1:2], 3)
#>   Estimate Std. Error 
#>      3.411      0.382 
round(confint(fit_ols)[2, ], 3)
#>  2.5 % 97.5 % 
#>  2.658  4.164 
round(summary(fit_ols)$sigma, 3)
#> [1] 9.689
```

Putting OLS right next to `fit_ri` and `fit_rs` (from Slides 6, 8, and 10) shows the full progression:

| Model | Slope SE | 95% CI for Average Slope | Residual SD |
| --- | ---: | ---: | ---: |
| Naive OLS (`lm`) | `0.382` | `[2.658, 4.164]` | `9.689` |
| Random intercept (`fit_ri`) | `0.172` | `[3.072, 3.750]` | `4.356` |
| Random intercept + slope (`fit_rs`) | `0.528` | `[2.371, 4.452]` | `1.963` |

Leadership initially thought the network average sat tightly inside `[3.072, 3.750]` (even narrower than naive OLS `[2.658, 4.164]`), because `fit_ri` dropped residual SD from `9.69` to `4.36` while hiding slope spread. Once `fit_rs` lets slopes vary across depots, residual SD falls to `1.96` and the honest 95% CI widens to `[2.371, 4.452]` boxes/hr per coaching hour.

=== step === quiz
## Quick Check: Estimate the CI Width Jump

The 95% CI width for `train_hrs` is `0.68` boxes/hr per coaching hour in `fit_ri` (from 3.07 to 3.75) and `2.08` boxes/hr per coaching hour in `fit_rs` (from 2.37 to 4.45). Slide to estimate how many times wider the interval becomes when random slopes are added.

::slider-guess {"gate":true, "min":1, "max":5, "step":0.1, "start":1.5, "answer":3.1, "tol":0.3, "label":"CI width ratio (fit_rs divided by fit_ri)", "unit":"x", "ok":"Right on target. 2.08 divided by 0.68 is 3.06 (3.07 using unrounded widths 2.081 / 0.677), so ignoring varying slopes shrank the interval to less than one third of its proper width.", "no":"Divide 2.08 by 0.68 to get the width multiplier."}
::hint Round 0.68 to 0.7 and 2.08 to 2.1, then divide.
::hint The SE ratio (0.528 / 0.172) equals the CI width ratio because both intervals use the same t critical value (DF = 197).

=== step === concept
## Averages, Deviations, and Depot Lines

Now that you have the overall average slope and its widened confidence interval, look inside `fit_rs` to inspect each individual depot's line.

Three helper functions unpack any `lme()` model cleanly:

- `fixef()` returns the **overall average** intercept and slope across all depots.
- `ranef()` returns each depot's **deviation** from that average.
- `coef()` adds them together to give each depot's **own fitted line** (`fixef + ranef`).

Run this block to inspect all three pieces for Depot R.

```r
# Inspect the network average, Depot R deviation, and Depot R total line
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
round(fixef(fit_rs), 2)
#> (Intercept)   train_hrs 
#>       52.22        3.41
round(ranef(fit_rs)["R", ], 2)
#>   (Intercept) train_hrs
#> R        -3.6      3.84
round(coef(fit_rs)["R", ], 2)
#>   (Intercept) train_hrs
#> R       48.62      7.25
```

Check the arithmetic for Depot R: its intercept is `52.22 + (-3.60) = 48.62` boxes/hr, and its slope is `3.41 + 3.84 = 7.25` boxes/hr per coaching hour.

=== step === tryit
## Hands-On: Fit `fit_rs` and Extract Depot Lines

Complete the two blanks below to fit the random-intercept plus random-slope model in `fit_rs` and store every depot's combined intercept and slope in `depot_coefs` using `coef()`.

```r
# Fit the random-slope model and extract depot-level lines
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ____, data = df)
depot_coefs <- ____(fit_rs)
round(head(depot_coefs, 4), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depot_coefs[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*depot_coefs[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depot_coefs[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_rs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_rs[ \\t]*(?:<-|=)[ \\t]*(?:(?:nlme::)?lme[ \\t]*[(][ \\t]*(?:(?:fixed[ \\t]*=[ \\t]*)?boxes_hr[ \\t]*~[ \\t]*train_hrs[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?train_hrs[ \\t]*\\|[ \\t]*depot[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?df|(?:data[ \\t]*=[ \\t]*)?df[ \\t]*,[ \\t]*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?train_hrs[ \\t]*\\|[ \\t]*depot))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*depot_coefs[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::|nlme::)?coef[ \\t]*[(][ \\t]*fit_rs[ \\t]*[)]|[(][ \\t]*(?:(?:stats::|nlme::)?coef[ \\t]*[(][ \\t]*fit_rs[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean fit. Look at the first four depots: B climbs at 6.60 boxes/hr per hour while C and D barely move (0.78 and 0.46).", "no":"Use random = ~ 1 + train_hrs | depot inside lme(), and extract each depot's total intercept and slope with coef(fit_rs)."}
::hint Replace the first blank with a random-effects formula containing both the intercept and train_hrs grouped by depot.
::hint Use coef(fit_rs) rather than ranef(fit_rs) or fixef(fit_rs) to get the combined lines for every depot.
::solution
```r
# Fit the random-slope model and extract depot-level lines
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
depot_coefs <- coef(fit_rs)
round(head(depot_coefs, 4), 2)
#>   (Intercept) train_hrs
#> A       46.35      4.07
#> B       59.64      6.60
#> C       39.04      0.78
#> D       61.17      0.46
```

=== step === widget
## All 18 Depot Slopes Across the Network

Each bar below plots one depot's estimated slope from `coef(fit_rs)`, ordered alphabetically from Depot A to Depot R. Click `histogram` to inspect how widely those 18 slopes scatter around the network average of `3.41`, or press Run to generate the ggplot2 version live in interactive R.

::widget chart-plotter {"data":[{"x":"A","y":4.07},{"x":"B","y":6.60},{"x":"C","y":0.78},{"x":"D","y":0.46},{"x":"E","y":2.13},{"x":"F","y":4.85},{"x":"G","y":3.70},{"x":"H","y":4.97},{"x":"I","y":5.99},{"x":"J","y":4.19},{"x":"K","y":3.44},{"x":"L","y":0.46},{"x":"M","y":3.88},{"x":"N","y":0.77},{"x":"O","y":4.82},{"x":"P","y":0.53},{"x":"Q","y":2.52},{"x":"R","y":7.25}],"geoms":["bar","histogram"],"x":"depot","y":"slope","code":{"bar":"ggplot(df, aes(depot, slope)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 3.41, linetype = \"dashed\") +\n  labs(x = \"Depot\", y = \"Boxes/hr gained per coaching hour\")","histogram":"ggplot(df, aes(slope)) +\n  geom_histogram(bins = 8, fill = \"#1f7a55\", color = \"white\") +\n  geom_vline(xintercept = 3.41, linetype = \"dashed\") +\n  labs(x = \"Depot slope (boxes/hr per hour)\", y = \"Number of depots\")"}}

Five depots (C, D, L, N, and P) gain less than `0.8` boxes/hr per coaching hour, while three depots (B, I, and R) climb past `5.9` boxes/hr per coaching hour. Reporting only the average of `3.41` hides nearly a 16-fold gap from `0.46` (Depots D and L) up to `7.25` (Depot R).

=== step === concept
## Variance Summaries with `VarCorr()`

Rather than scanning all 18 depots by eye, call `VarCorr(fit_rs)` to summarize how widely depot intercepts and slopes vary across the network.

```r
# Summarize the random-effect standard deviations, correlation, and residual SD
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
VarCorr(fit_rs)
#> depot = pdLogChol(1 + train_hrs) 
#>             Variance  StdDev   Corr  
#> (Intercept) 73.753287 8.587973 (Intr)
#> train_hrs    4.902844 2.214237 -0.296
#> Residual     3.852976 1.962900       
```

You can ignore the `pdLogChol(1 + train_hrs)` header label in `VarCorr()`. Read the `StdDev` column in the original units of the data:

- `(Intercept)` SD = `8.59` boxes/hr: typical spread in starting baselines around `52.22`.
- `train_hrs` SD = `2.21` boxes/hr per coaching hour: typical spread in depot slopes around `3.41`. That is huge relative to the average slope!
- `Corr` = `-0.296` (where `(Intr)` stands for `(Intercept)`): in this sample, depots with higher starting baselines tend to have slightly flatter coaching slopes.
- `Residual` SD = `1.96` boxes/hr: leftover worker-to-worker scatter around each depot's own tilted line (down from `4.36` in `fit_ri`).

=== step === concept
## Uncertainty on Every Piece with `intervals()`

Point estimates of standard deviations and correlations can look sharper than they really are when you only have 18 groups. Call `intervals(fit_rs)` to get approximate 95% confidence intervals for the fixed effects, the random-effect standard deviations and correlation, and the residual standard error (labeled `Within-group standard error` below, matching the `Residual` SD from `VarCorr()`).

```r
# Compute approximate 95% confidence intervals for fixed and random parameters
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
intervals(fit_rs)
#> Approximate 95% confidence intervals
#> 
#>  Fixed effects:
#>                 lower      est.     upper
#> (Intercept) 48.199915 52.222436 56.244957
#> train_hrs    2.370553  3.411033  4.451514
#> 
#>  Random Effects:
#>   Level: depot 
#>                                 lower       est.     upper
#> sd((Intercept))             6.1045789  8.5879734 12.081634
#> sd(train_hrs)               1.5705032  2.2142368  3.121830
#> cor((Intercept),train_hrs) -0.6575051 -0.2964611  0.175306
#> 
#>  Within-group standard error:
#>    lower     est.    upper 
#> 1.770250 1.962900 2.176515 
```

Notice three crucial takeaways here:

- `sd(train_hrs)` runs from `1.57` to `3.12` (well above zero), so real slope variation is firmly supported.
- `cor((Intercept),train_hrs)` spans `-0.66` to `0.18`, which crosses zero, so you should not claim that faster-starting depots are guaranteed to gain less.
- `[2.37, 4.45]` is the 95% CI for the **average** depot slope, not a range containing every individual depot.

=== step === quiz
## Quick Check: Interpret `VarCorr()` and `intervals()`

Which statements are supported by the `VarCorr(fit_rs)` and `intervals(fit_rs)` output you just saw? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Great reading. Both the slope SD interval [1.57, 3.12] and the residual SD drop from 4.36 to 1.96 are directly backed by the output, while the correlation CI crosses 0 and [2.37, 4.45] covers only the average slope.", "no":"Check the confidence interval for cor((Intercept),train_hrs), and keep the uncertainty of the average slope separate from the spread of individual depot slopes."}
- Depot coaching slopes vary substantially around 3.41 (slope SD = 2.21, 95% CI [1.57, 3.12]).
- Allowing random slopes reduced the leftover worker-level residual SD from 4.36 to 1.96.
- The 95% CI [-0.66, 0.18] for cor((Intercept),train_hrs) proves higher-baseline depots always have flatter coaching slopes.
- Every single depot gains between 2.37 and 4.45 boxes/hr per coaching hour.
::hint Look closely at whether the 95% CI for cor((Intercept),train_hrs) stays completely below zero.
::hint Remember Depot D (0.46) and Depot R (7.25): both fall well outside [2.37, 4.45].

=== step === concept
## Test Whether Random Slopes Improve the Model

Now run a formal likelihood-ratio comparison between the two nested models (meaning one model is a simpler special case of the other) using `anova(fit_ri, fit_rs)`.

```r
# Compare the random-intercept model against the random-slope model
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_ri <- lme(boxes_hr ~ train_hrs, random = ~ 1 | depot, data = df)
fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
anova(fit_ri, fit_rs)
#>        Model df      AIC      BIC    logLik   Test  L.Ratio p-value
#> fit_ri     1  4 1323.747 1337.211 -657.8735                        
#> fit_rs     2  6 1076.079 1096.274 -532.0393 1 vs 2 251.6683  <.0001
```

`logLik` is a fit score measuring how well the model matches the data, where higher (less negative) is better. Moving from `fit_ri` to `fit_rs` improves `logLik` by `-532.04 - (-657.87) = 125.83`, and the test statistic `L.Ratio` is twice that gain by definition (`251.67` using unrounded values).

Here `df` counts estimated model parameters, separate from the dataset `df` and t-test `DF = 197`. The simpler model `fit_ri` uses `4` parameters (2 fixed effects, intercept variance, and residual variance), and `fit_rs` adds 2 more to reach `6` (slope variance and the intercept-slope correlation).

`AIC` rewards better fit while penalizing extra parameters, so lower is better (`BIC` is a stricter cousin of `AIC` that you can skip here).

Because `AIC` drops by nearly 248 points (`1323.7` to `1076.1`) and `p < .0001`, coaching gains genuinely vary across depots, so keep `fit_rs`.

=== step === concept
## When to Use REML vs. ML

Both `lme()` calls in the previous step used the default **REML** (*Restricted Maximum Likelihood*) method. It estimates the random-effect and residual spreads after setting aside the fixed effects.

`anova(fit_ri, fit_rs)` is valid under default REML here because both models share the exact same fixed-effect formula (`boxes_hr ~ train_hrs`).

| What changed between models | Method to use | Why |
| --- | --- | --- |
| Random effects only (same fixed effects) | Default `REML` | Both models set aside the same fixed effects |
| Fixed effects differ (for example, adding `depot_age`) | `method = "ML"` | Keeps both fit scores on the same scale |

If you ever compare models with *different* fixed effects, such as `boxes_hr ~ train_hrs` versus `boxes_hr ~ train_hrs + depot_age`, REML removes different fixed effects from each model so their scores no longer measure the same remainder. Refitting both with `method = "ML"` (*Maximum Likelihood*) puts both models back on the same scale before calling `anova()`.

=== step === tryit
## Hands-On: Compare Both Models with `anova()`

Complete the three blanks below to fit `fit_ri` (random intercept only), fit `fit_rs` (random intercept plus random slope), and store their likelihood-ratio comparison in `cmp`.

```r
# Fit both nested models and compare them with anova()
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_ri <- lme(boxes_hr ~ train_hrs, random = ____, data = df)
fit_rs <- lme(boxes_hr ~ train_hrs, random = ____, data = df)
cmp <- ____(fit_ri, fit_rs)
print(cmp)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ri[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_ri[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cmp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_ri\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_ri[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_rs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_rs[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ri[ \\t]*(?:<-|=)[ \\t]*(?:(?:nlme::)?lme[ \\t]*[(][ \\t]*(?:(?:fixed[ \\t]*=[ \\t]*)?boxes_hr[ \\t]*~[ \\t]*train_hrs[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*~[ \\t]*1[ \\t]*\\|[ \\t]*depot[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?df|(?:data[ \\t]*=[ \\t]*)?df[ \\t]*,[ \\t]*random[ \\t]*=[ \\t]*~[ \\t]*1[ \\t]*\\|[ \\t]*depot))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_rs[ \\t]*(?:<-|=)[ \\t]*(?:(?:nlme::)?lme[ \\t]*[(][ \\t]*(?:(?:fixed[ \\t]*=[ \\t]*)?boxes_hr[ \\t]*~[ \\t]*train_hrs[ \\t]*,[ \\t]*(?:random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?train_hrs[ \\t]*\\|[ \\t]*depot[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?df|(?:data[ \\t]*=[ \\t]*)?df[ \\t]*,[ \\t]*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*)?train_hrs[ \\t]*\\|[ \\t]*depot))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?anova[ \\t]*[(][ \\t]*(?:fit_ri[ \\t]*,[ \\t]*fit_rs|fit_rs[ \\t]*,[ \\t]*fit_ri)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. AIC drops from 1323.7 to 1076.1 with L.Ratio = 251.67 (p below .0001), confirming strong depot-to-depot slope variation.", "no":"Fit fit_ri with random = ~ 1 | depot, fit_rs with random = ~ 1 + train_hrs | depot, and pass both models to anova(fit_ri, fit_rs)."}
::hint The first model allows only intercepts (1) to vary by depot; the second adds train_hrs.
::hint Pass both fitted model objects to anova() to get the likelihood-ratio test table.
::solution
```r
# Fit both nested models and compare them with anova()
library(nlme)
set.seed(220)
depots <- LETTERS[1:18]
u0 <- rnorm(18, 0, 7); u1 <- rnorm(18, 0, 1.8)
depot <- factor(rep(depots, each = 12), levels = depots)
train_hrs <- rep(seq(0, 5.5, by = 0.5), times = 18)
idx <- as.integer(depot)
boxes_hr <- round(54 + u0[idx] + (3.6 + u1[idx]) * train_hrs + rnorm(216, 0, 2.1), 1)
df <- data.frame(depot = depot, train_hrs = train_hrs, boxes_hr = boxes_hr)

fit_ri <- lme(boxes_hr ~ train_hrs, random = ~ 1 | depot, data = df)
fit_rs <- lme(boxes_hr ~ train_hrs, random = ~ 1 + train_hrs | depot, data = df)
cmp <- anova(fit_ri, fit_rs)
print(cmp)
#>        Model df      AIC      BIC    logLik   Test  L.Ratio p-value
#> fit_ri     1  4 1323.747 1337.211 -657.8735                        
#> fit_rs     2  6 1076.079 1096.274 -532.0393 1 vs 2 251.6683  <.0001
```

=== step === concept
## Recognizing the Same Model in `lme4`

Many R papers and tutorials fit these exact same two models with `lmer()` from the `lme4` package instead of `lme()` from `nlme`. Rather than running `lme4` in the browser, read the two lines below to see how the syntax maps directly.

```r-static
# Illustrative lme4::lmer() equivalent (shown for reading, not run in the page)
library(lme4)
fit_ri_lme4 <- lmer(boxes_hr ~ train_hrs + (1 | depot), data = df)
fit_rs_lme4 <- lmer(boxes_hr ~ train_hrs + (1 + train_hrs | depot), data = df)
```

| Model | `nlme::lme()` | `lme4::lmer()` |
| --- | --- | --- |
| Random intercept only | <code>random = ~ 1 &#124; depot</code> | <code>... + (1 &#124; depot)</code> |
| Random intercept + slope | <code>random = ~ 1 + train_hrs &#124; depot</code> | <code>... + (1 + train_hrs &#124; depot)</code> |

The random-effects syntax around the bar stays identical (`1 | group` vs `1 + x | group`). Only the placement changes: `nlme::lme()` puts it in a separate `random =` argument, while `lme4::lmer()` wraps it in parentheses inside the main formula. Helper functions such as `fixef()`, `ranef()`, `coef()`, `VarCorr()`, and `anova()` keep the same names across both packages.

=== step === quiz
## Quick Check: Order the Modeling Workflow

Put these four analysis actions in the natural order for checking whether coaching slopes vary across depots and reporting honest uncertainty.

::reorder {"gate":true, "prompt":"Drag the four actions into order from first to last.", "ok":"Clean workflow. Start with the simpler random-intercept baseline, relax it with random slopes, compare nested models, and then inspect and report the slope spread and widened fixed-effect CI.", "no":"Fit both candidate models first, then run the formal model comparison, and finish by summarizing variances and intervals from the chosen model."}
- Fit fit_ri with random = ~ 1 | depot so baselines vary while slopes stay shared.
- Fit fit_rs with random = ~ 1 + train_hrs | depot so both baselines and slopes vary.
- Compare the two nested models with anova(fit_ri, fit_rs) under REML because the fixed effects match.
- Inspect VarCorr(fit_rs) and intervals(fit_rs) to report the slope SD and the widened CI for the average slope.
::hint You need both fitted model objects before you can call anova().
::hint Read the variance summary and final confidence intervals after checking whether random slopes are supported.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [nlme package on CRAN](https://cran.r-project.org/web/packages/nlme/index.html): official documentation for `lme()`, `VarCorr()`, `intervals()`, and REML/ML estimation in R.
- [Bates et al. (2015), Fitting Linear Mixed-Effects Models Using lme4, Journal of Statistical Software](https://www.jstatsoft.org/article/view/v067i01): foundational overview of `(1 | group)` and `(1 + x | group)` formula syntax and partial pooling.
- [Ben Bolker, GLMM FAQ](https://bbolker.github.io/mixedmodels-misc/glmmFAQ.html): practical guidance on comparing random-effects structures, REML versus ML, and interpreting random-slope correlations.
- [lme4 package on CRAN](https://cran.r-project.org/web/packages/lme4/index.html): reference manual for `lmer()` and its helper extractors.

=== step === complete
## What You Can Do Now

You can now tell a parallel random-intercept model apart from a varying random-slope model, fit and compare both with `nlme::lme()`, and explain why leaving out random slopes shrinks the fixed-slope SE. You can also unpack `fixef()`, `ranef()`, `coef()`, `VarCorr()`, and `intervals()`, and read the equivalent `lme4::lmer()` syntax.

For the 18 packing depots, the average gain of `+3.41` boxes/hr per coaching hour (95% CI `[2.37, 4.45]`) hides slopes running from `0.46` to `7.25`. Leadership should investigate why coaching stalls at low-slope depots before rolling it out everywhere.

Next up in the course, Modeling Change Within a Person applies these same random intercepts and slopes to repeated measurements tracked over time.
