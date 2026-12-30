---
title: "Meta-Analysis and Defensible Reporting Lesson 2: Fixed-Effect vs. Random-Effects Meta-Analysis"
catalog_blurb: "Compare fixed-effect and random-effects pooling in base R."
description: "Ten city tree-planting trials report standardized growth effects, with one huge downtown trial and nine smaller neighborhood trials. Compute inverse-variance fixed-effect and DerSimonian-Laird random-effects pooling in base R, compare study weights and intervals, and choose the right model by study design."
keywords: "meta-analysis, fixed-effect, random-effects, inverse-variance weighting, DerSimonian-Laird, tau-squared, Cochran's Q, between-study variance, base R, confidence interval"
post_type: "LESSON"
curriculum_id: "4.160.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "2"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Effect-Sizes-on-a-Common-Scale.html"
course_next: "Heterogeneity-and-What-Explains-It.html"
target_minutes: "12"
---

=== step === cover
## Fixed-Effect vs. Random-Effects Meta-Analysis

<img src="www/lesson-scenes/Fixed-or-Random-Effects-Meta-Analysis.svg" alt="One oversized concrete tree planter with a tiny sapling weighing down the left side of a balance beam while three smaller pots with lush emerald trees sit lifted high on the right" class="lesson-scene-img">

You coordinate urban tree-planting grants across ten cities. Every city tested the same compost-mulch planting ring around new street trees and measured first-year trunk growth on one standardized scale.

Nine smaller neighborhood programs planted 80 to 160 trees each across varied soils and climates, and they saw solid gains from 0.28 to 0.74 standard deviations more trunk growth than bare soil. One massive downtown boulevard project planted 4,800 trees in cramped paved medians and saw almost no extra growth (0.08).

When you combine all ten cities into one headline estimate, one standard pooling rule lands close to that tiny downtown result. Another rule gives the nine varied cities far more voice and reports a gain more than twice as high.

Which pooled estimate should guide next year's city tree budget?

=== step === concept
## One Scale Across Ten Cities

Before we test the two pooling rules, let us inspect what every city sent back. Each program reported **g**, short for Hedges' g (a small-sample-adjusted standardized mean difference, read like Cohen's d: `0.50` means half a standard deviation more trunk growth than bare soil).

Each program also reported **se**, its standard error (the sampling uncertainty around that estimate). Smaller trials have larger `se`, while the huge downtown project has a tiny `se`.

| Trial | City | Trees | g | se |
|---|---|---:|---:|---:|
| Mega | Central Mega | 4,800 | 0.08 | 0.04 |
| T2 | Harbor | 140 | 0.34 | 0.17 |
| T3 | Hillside | 110 | 0.62 | 0.19 |
| T4 | Riverflat | 95 | 0.50 | 0.21 |
| T5 | Eastside | 160 | 0.28 | 0.16 |
| T6 | Oakridge | 80 | 0.74 | 0.23 |
| T7 | Milltown | 125 | 0.44 | 0.18 |
| T8 | Southgate | 100 | 0.58 | 0.20 |
| T9 | Parkview | 90 | 0.68 | 0.22 |
| T10 | Westbrook | 130 | 0.38 | 0.18 |

Notice the split right away. Central Mega sits at `0.08`, while every one of the nine neighborhood trials sits between `0.28` and `0.74`.

=== step === concept
## Two Stories About the True Effect

To combine those ten rows honestly, we first ask what varies underneath them. Think of two plain possibilities for how the compost-mulch ring works across cities:

<img src="www/lesson-diagrams/Fixed-or-Random-Effects-Meta-Analysis/two-true-effect-stories.webp" alt="Side-by-side flat illustration of street trees: left shows three identical trees in matching pots reaching the same dashed amber line; right shows a short sapling in a cramped concrete curb, a medium potted tree, and a tall tree in an open soil bed spaced below, at, and above the dashed amber line" data-caption="Fixed-effect assumes every city shares one true height; random-effects lets different soils and medians shift each city around an average." class="lesson-intuition-img">

- **Fixed-effect model:** Assumes every city shares **one single true effect**. Any gap between Central Mega (`0.08`) and Oakridge (`0.74`) is treated purely as random sampling noise.
- **Random-effects model:** Allows each city to have **its own true effect** around an overall average. Observed gaps reflect sampling noise **plus** real differences across soils, medians, and climates.

One word matters here: "fixed" does not mean "repaired" or "better." It names a strong assumption about whether the true effect stays identical in every setting.

=== step === quiz
## Check: Which Story Fits These Ten Cities?

Central Mega planted 4,800 trees inside cramped, paved downtown medians (`g = 0.08`). Nine smaller cities planted 80 to 160 trees across varied neighborhood parks (`g = 0.28` to `0.74`).

Which model assumption matches this real-world planting setup?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Paved downtown medians and varied park soils are different growing conditions, so the true mulch-ring effect can plausibly differ by city.", "no":"Look at the growing conditions: one city used cramped paved medians while nine others used varied park soils. Ask whether one exact true effect is realistic across both."}
- Fixed-effect: every city shares one identical true effect, and the gaps are pure luck.
- Random-effects: true effects can vary across soils and planting sites around an overall average.
- Neither model uses standard errors when combining studies.
::hint Compare cramped paved medians with varied neighborhood park soils. Could the ring genuinely help more in one setting than another?

=== step === concept
## A Tiny Example: How Fixed-Effect Weights Work

Before pooling all ten cities, shrink the puzzle down to three trials so every number is easy to check by hand:

| Trial | g | se | Variance (se^2) | Weight (1 / se^2) |
|---|---:|---:|---:|---:|
| Alpha | 0.10 | 0.05 | 0.0025 | 400 |
| Beta | 0.50 | 0.20 | 0.0400 | 25 |
| Gamma | 0.60 | 0.20 | 0.0400 | 25 |

Notice the jump from `se` to weight. Alpha's standard error (`0.05`) is **4 times smaller** than Beta's (`0.20`). Squaring turns that 4-to-1 ratio into a **16-to-1** ratio in variance (`0.0400 / 0.0025 = 16`).

An **inverse-variance weight** flips each trial's sampling variance: `w = 1 / se^2`. Flipping `0.0025` gives `400`, while flipping `0.0400` gives just `25`. More precise studies receive sharply larger weights.

=== step === concept
## Fixed-Effect Pooling and Standard Error

Still on our three trials (Alpha: `g = 0.10`, `w = 400`; Beta: `g = 0.50`, `w = 25`; Gamma: `g = 0.60`, `w = 25`), add the weights first: `400 + 25 + 25 = 450`.

Alpha alone carries `400 / 450 = 88.9%` of the total weight. Compute the weighted average: `(400 * 0.10 + 25 * 0.50 + 25 * 0.60) / 450 = 67.5 / 450 = 0.15`.

- **Fixed-effect pooled estimate:** `g_fe = sum(w * g) / sum(w)` (`0.15` here, pulled almost all the way down to Alpha).
- **Fixed-effect standard error:** `se_fe = sqrt(1 / sum(w))` (`sqrt(1 / 450) = 0.047`). Because `sum(w)` is total precision (inverse pooled variance), flipping it (`1 / sum(w) = 0.0022`) gives a pooled variance smaller than Alpha's `0.0025`, and `sqrt()` returns it to standard-error units (`0.047`, tighter than Alpha's `0.05` because Beta and Gamma add precision).
- **95% confidence interval:** `g_fe +/- 1.96 * se_fe` (where `1.96` is the normal multiplier for 95% confidence).

Notice how Beta (`0.50`) and Gamma (`0.60`) barely budge the pooled estimate once Alpha dominates the weight total.

::prose-only the arithmetic builds directly from the three-row table on the previous slide into the pooling formulas

=== step === quiz
## Predict: Cutting a Standard Error in Half

Suppose Trial A has `se = 0.10` and Trial B has `se = 0.20`. Under inverse-variance weighting (`1 / se^2`), what ratio will this R code print?

::predict {"correct":2, "gate":true, "code":"se <- c(0.10, 0.20); w <- 1 / se^2; w[1] / w[2]", "ok":"Spot on! Trial A has half the standard error, so its variance is one-fourth as large and its weight is 4 times bigger (100 vs. 25).", "no":"Remember to square the standard error before flipping it: 1 / 0.10^2 = 100 and 1 / 0.20^2 = 25."}
- 2
- 4
- 8
::hint Calculate se^2 for each trial first: 0.10^2 = 0.01 and 0.20^2 = 0.04.

=== step === concept
## Fixed-Effect Pooling on All Ten Cities in R

Now let us run those exact fixed-effect formulas on all ten urban tree-planting trials in base R. We store the table in a data frame called `trials` and pull columns with `$` (for example, `trials$se`).

Base R applies math across an entire vector at once, so `1 / trials$se^2` computes all ten weights in one line, and `c(-1, 1)` multiplies the margin by both `-1` and `+1` to produce the lower (`ci_fe[1]`) and upper (`ci_fe[2]`) bounds in one line. Finally, `round(..., 3)` displays three decimal places.

```r
# Pool all 10 street-tree trials using inverse-variance fixed-effect weights
trials <- data.frame(
  id = c("Mega", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10"),
  g  = c(0.08, 0.34, 0.62, 0.50, 0.28, 0.74, 0.44, 0.58, 0.68, 0.38),
  se = c(0.04, 0.17, 0.19, 0.21, 0.16, 0.23, 0.18, 0.20, 0.22, 0.18)
)

w_fe  <- 1 / trials$se^2
g_fe  <- sum(w_fe * trials$g) / sum(w_fe)
se_fe <- sqrt(1 / sum(w_fe))
ci_fe <- g_fe + c(-1, 1) * 1.96 * se_fe
share_fe <- 100 * w_fe / sum(w_fe)

round(c(g_fe = g_fe, se_fe = se_fe, lo = ci_fe[1], hi = ci_fe[2], mega_pct = share_fe[1]), 3)
#>     g_fe    se_fe       lo       hi mega_pct 
#>    0.193    0.034    0.127    0.259   71.401 
```

The fixed-effect pooled estimate is `0.193` (`se_fe = 0.034`) with a tight 95% confidence interval of `[0.127, 0.259]`. Look at `mega_pct`: Central Mega's raw weight (`1 / 0.04^2 = 625`, versus Harbor's `1 / 0.17^2 = 34.6`) captures **71.4%** of the total pooling weight, leaving all nine neighborhood cities to share the remaining 28.6%.

=== step === concept
## Who Holds the Microphone?

Look at the fixed-effect weight share (%) for every city below. Start on `bar` to see `Mega` tower at **71.4%** while the nine neighborhood trials (`T2` to `T10`) sit between **2.2%** and **4.5%** each.

Click `point` to view the same gap as dots, and press Run if you want R to redraw the chart. (The chart widget uses `ggplot2` only to plot; all pooling math in this lesson stays pure base R.)

::widget chart-plotter {"data":[{"x":"Mega","y":71.4},{"x":"T2","y":4.0},{"x":"T3","y":3.2},{"x":"T4","y":2.6},{"x":"T5","y":4.5},{"x":"T6","y":2.2},{"x":"T7","y":3.5},{"x":"T8","y":2.9},{"x":"T9","y":2.4},{"x":"T10","y":3.5}],"geoms":["bar","point"],"x":"trial","y":"fe_pct","code":{"bar":"ggplot(df, aes(factor(trial, levels = df$trial), fe_pct)) +\n  geom_col(fill = \"#2563a8\")","point":"ggplot(df, aes(factor(trial, levels = df$trial), fe_pct)) +\n  geom_point(color = \"#2563a8\", size = 3)"}}

That single bar explains why `g_fe` landed at `0.193`, far below every single neighborhood trial's own estimate (`0.28` to `0.74`).

=== step === tryit
## Try It: Compute Fixed-Effect Weights and Estimate

Here are four fresh street-tree trials with standardized effects `g` and standard errors `se`. Fill in the two `____` blanks to compute inverse-variance weights `w_fe` and the fixed-effect pooled estimate `g_fe` using `sum()`.

```r
# Compute inverse-variance weights and the fixed-effect pooled estimate
g  <- c(0.12, 0.40, 0.52, 0.48)
se <- c(0.05, 0.20, 0.16, 0.25)

w_fe <- ____
g_fe <- ____
round(g_fe, 3)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:->|<<-|\\bassign\\s*[(]))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(w_fe|g_fe|g|se)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:g_fe[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw_fe\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w_fe[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_fe[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:1\\s*/\\s*(?:[(]\\s*(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)\\s*[)]|se\\s*(?:\\^|\\*\\*)\\s*2)|se\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:-\\s*2)\\s*[)]|(?:-\\s*2))))\\s*[)]|(?:(?:1\\s*/\\s*(?:[(]\\s*(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)\\s*[)]|se\\s*(?:\\^|\\*\\*)\\s*2)|se\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:-\\s*2)\\s*[)]|(?:-\\s*2)))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_fe[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:[(]\\s*(?:(?:base::)?sum\\s*[(]\\s*(?:[(]\\s*(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe))\\s*[)]|(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe)))\\s*[)])\\s*[)]|(?:(?:base::)?sum\\s*[(]\\s*(?:[(]\\s*(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe))\\s*[)]|(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe)))\\s*[)]))\\s*/\\s*(?:[(]\\s*(?:(?:base::)?sum\\s*[(]\\s*w_fe\\s*[)])\\s*[)]|(?:(?:base::)?sum\\s*[(]\\s*w_fe\\s*[)]))|(?:stats::)?weighted\\.mean\\s*[(]\\s*(?:(?:x\\s*=\\s*)?g\\s*,\\s*(?:w\\s*=\\s*)?w_fe|w\\s*=\\s*w_fe\\s*,\\s*(?:x\\s*=\\s*)?g)\\s*[)]))\\s*[)]|(?:(?:(?:[(]\\s*(?:(?:base::)?sum\\s*[(]\\s*(?:[(]\\s*(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe))\\s*[)]|(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe)))\\s*[)])\\s*[)]|(?:(?:base::)?sum\\s*[(]\\s*(?:[(]\\s*(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe))\\s*[)]|(?:(?:w_fe\\s*\\*\\s*g|g\\s*\\*\\s*w_fe)))\\s*[)]))\\s*/\\s*(?:[(]\\s*(?:(?:base::)?sum\\s*[(]\\s*w_fe\\s*[)])\\s*[)]|(?:(?:base::)?sum\\s*[(]\\s*w_fe\\s*[)]))|(?:stats::)?weighted\\.mean\\s*[(]\\s*(?:(?:x\\s*=\\s*)?g\\s*,\\s*(?:w\\s*=\\s*)?w_fe|w\\s*=\\s*w_fe\\s*,\\s*(?:x\\s*=\\s*)?g)\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean! That prints 0.179, showing again how the first precise trial (se = 0.05, weight 400) dominates the other three trials.", "no":"Check both formulas: inverse-variance weight flips the squared standard error (se^2), and the weighted mean multiplies each trial effect by its weight, sums those products, and divides by the sum of all weights."}
::hint Start with w_fe by dividing 1 by the variance of each trial (se squared).
::hint For g_fe, multiply each trial effect g by its weight w_fe, sum those products, and divide by the sum of all weights.
::solution
```r
# Compute inverse-variance weights and the fixed-effect pooled estimate
g  <- c(0.12, 0.40, 0.52, 0.48)
se <- c(0.05, 0.20, 0.16, 0.25)

w_fe <- 1 / se^2
g_fe <- sum(w_fe * g) / sum(w_fe)
round(g_fe, 3)
#> [1] 0.179
```

=== step === concept
## Why One Giant Trial Cannot Speak for Every City

You just saw a single precise trial take over the pooled estimate. When is that smart, and when does it mislead?

If all ten cities truly shared **one exact effect** under identical conditions, giving Central Mega 71.4% of the pooling weight would minimize random noise and give the sharpest possible answer.

Here, Central Mega reflects 4,800 trees in cramped paved medians, not neighborhood park soils. The fixed-effect formula acts as if sampling error (`se^2`) is the **only** reason cities differ, so it treats one narrow setting as the truth for everyone.

::prose-only this slide pauses to frame the substantive design problem before introducing between-study scatter math

=== step === concept
## Measuring Total Scatter With Q

To see whether the trials scatter beyond sampling noise, return to our tiny three-trial example: Alpha (`g = 0.10`, `w = 400`), Beta (`g = 0.50`, `w = 25`), and Gamma (`g = 0.60`, `w = 25`). Their fixed-effect mean is `g_fe = 0.15`.

For each trial, square its gap from `0.15` and multiply by its fixed-effect weight:

- Alpha: `400 * (0.10 - 0.15)^2 = 400 * 0.0025 = 1.00`
- Beta: `25 * (0.50 - 0.15)^2 = 25 * 0.1225 = 3.0625`
- Gamma: `25 * (0.60 - 0.15)^2 = 25 * 0.2025 = 5.0625`

Adding those three numbers gives **9.125**. This total is **Cochran's Q**: `Q = sum(w_fe * (g - g_fe)^2)`. Notice that `w_fe * (g - g_fe)^2` equals `((g - g_fe) / se)^2`, a squared distance in standard-error units.

Under sampling noise alone, each trial's squared distance from the true effect averages about 1. With `k` = number of trials, summing all `k` terms around the estimated mean `g_fe` uses up 1 degree of freedom in total, so `Q` hovers near **df = k - 1** (here `3 - 1 = 2`).

Getting `9.125` instead of `2` flags far more scatter than chance usually creates.

::prose-only the weighted squared-deviation arithmetic flows step by step from the three-trial numbers

=== step === concept
## Checking Q on All Ten Cities in R

Now let us compute `Q` across all ten city trials (`k = 10`, so `df = 9`). We use `nrow(trials)` to count rows in the data frame.

We also call `pchisq(Q, df = df, lower.tail = FALSE)` (a chi-square upper-tail test), which returns the probability of seeing a `Q` at least this large if all cities shared one true effect and differed only by random sampling noise.

```r
# Measure total precision-weighted scatter across the 10 city trials with Q
trials <- data.frame(
  id = c("Mega", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10"),
  g  = c(0.08, 0.34, 0.62, 0.50, 0.28, 0.74, 0.44, 0.58, 0.68, 0.38),
  se = c(0.04, 0.17, 0.19, 0.21, 0.16, 0.23, 0.18, 0.20, 0.22, 0.18)
)

w_fe <- 1 / trials$se^2
g_fe <- sum(w_fe * trials$g) / sum(w_fe)
k    <- nrow(trials)
df   <- k - 1
Q    <- sum(w_fe * (trials$g - g_fe)^2)
p_Q  <- pchisq(Q, df = df, lower.tail = FALSE)

round(c(Q = Q, df = df, p_Q = p_Q), 4)
#>       Q      df     p_Q 
#> 33.4746  9.0000  0.0001 
```

`Q` comes out to `33.4746`, nearly four times the noise-only baseline of `df = 9`. The chance of seeing scatter that large by random sampling alone is `0.0001` (about 1 in 10,000).

=== step === quiz
## Check: Reading Q on the Ten Cities

Across our ten street-tree trials (`k = 10`, `df = 9`), we found `Q = 33.4746` and `p_Q = 0.0001`.

Select **every** statement that accurately describes this result.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Q sits far above the expected noise baseline of df = 9, so the spread across cities is unlikely to be pure sampling noise.", "no":"Focus on what Q compares: observed weighted scatter (33.47) against the noise-only baseline (df = 9). Q is not itself on the variance scale of g."}
- Q (33.47) is far larger than the baseline of 9 expected under sampling noise alone.
- Q = 33.47 directly equals the between-city variance on the same scale as se^2.
- Random sampling noise alone is very unlikely to explain all the spread across these ten cities.
- A large Q value proves the compost-mulch ring harms street trees.
::hint Remember that Q is multiplied by large weights like Central Mega's 625 and Harbor's 34.6, so it is not on the same scale as se^2.

=== step === concept
## Rescaling Excess Scatter With C

To let random-effects weights account for real city-to-city differences, we want a between-city variance on the same scale as `se^2` so we can add it to each trial's sampling variance. Because `Q` was built with large weights like Central Mega's `625`, we cannot add `Q - df` straight onto `se^2`.

We divide the excess scatter by a scaling factor `C = sum(w_fe) - sum(w_fe^2) / sum(w_fe)` that converts `Q - df` back to the variance scale of `g`. Look closely: `sum(w_fe^2)` squares each weight **before** summing them.

Plug in our three Alpha, Beta, and Gamma trials (`w_fe = 400, 25, 25`):

- `sum(w_fe) = 400 + 25 + 25 = 450`
- `sum(w_fe^2) = 160,000 + 625 + 625 = 161,250`
- `C = 450 - 161,250 / 450 = 450 - 358.33 = 91.67`

Unequal weights shrink `C` far below `sum(w_fe) = 450` because a dominant study lowers the effective weight scale.

::prose-only each algebraic piece of C is worked out concretely on the three-trial example before introducing tau2 on the next slide

=== step === concept
## Naming Between-Study Variance (tau2)

Now divide our three trials' excess scatter (`Q - df = 9.125 - 2 = 7.125`) by `C = 91.67`:

- `(9.125 - 2) / 91.67 = 0.0777`

That estimate is **DerSimonian-Laird between-study variance**, written `tau2 = max(0, (Q - df) / C)`, clamped at 0 so variance is never negative.

Because `tau2` sits on the variance scale (matching `se^2`), its square root `tau = sqrt(tau2)` (`0.28` here) puts the spread back on the `g` scale.

::prose-only this slide pairs the computed ratio directly with the tau2 definition and tau square-root scale conversion

=== step === concept
## Computing `tau2` for the Ten Cities in R

Now let us compute `C`, `tau2`, and `tau` on our ten urban tree-planting trials in base R. Notice `max(0, ...)` is in place to prevent negative variance whenever `Q` falls below `df` (we will see it clamp to zero shortly).

```r
# Convert excess scatter (Q - df) into DerSimonian-Laird between-study variance tau2
trials <- data.frame(
  id = c("Mega", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10"),
  g  = c(0.08, 0.34, 0.62, 0.50, 0.28, 0.74, 0.44, 0.58, 0.68, 0.38),
  se = c(0.04, 0.17, 0.19, 0.21, 0.16, 0.23, 0.18, 0.20, 0.22, 0.18)
)

w_fe <- 1 / trials$se^2
g_fe <- sum(w_fe * trials$g) / sum(w_fe)
df   <- nrow(trials) - 1
Q    <- sum(w_fe * (trials$g - g_fe)^2)
C    <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)
tau2 <- max(0, (Q - df) / C)
tau  <- sqrt(tau2)

round(c(C = C, tau2 = tau2, tau = tau), 4)
#>        C     tau2      tau 
#> 420.7147   0.0582   0.2412 
```

The scaling factor is `C = 420.7147`, giving **tau2 = 0.0582** and **tau = 0.2412**. That between-study variance (`tau2 = 0.0582`) is **36 times larger** than Central Mega's tiny sampling variance (`0.04^2 = 0.0016`), and its square root (`tau = 0.2412`) means true city-to-city effects spread out by roughly a quarter of a standard deviation on the `g` scale.

=== step === quiz
## Check: Which Trial Loses More Weight?

Central Mega has sampling variance `se^2 = 0.0016` (`se = 0.04`), while Oakridge has `se^2 = 0.0529` (`se = 0.23`).

When we add `tau2 = 0.0582` to every trial's variance, whose total variance jumps far more sharply?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Adding 0.0582 multiplies Central Mega total variance by over 37 times, whereas it roughly doubles Oakridge from 0.0529 to 0.1111.", "no":"Compare how big 0.0582 is relative to each trial: it dwarfs 0.0016 but only roughly doubles 0.0529."}
- Central Mega, because 0.0582 dwarfs 0.0016 while only doubling 0.0529.
- Oakridge, because it already has the larger sampling variance.
- Both trials lose the exact same fraction of their weight.
::hint Divide (se^2 + 0.0582) by se^2 for each trial to compare the jump.

=== step === concept
## Why Adding `tau2` Equalizes the Weights

Now watch what happens when every city's total variance becomes **within-trial noise plus between-city variance**: `se^2 + tau2`, with `tau2 = 0.0582`.

Compare our largest trial (`Central Mega`) against our smallest trial (`Oakridge`):

| Trial | se | se^2 alone | Fixed weight (1 / se^2) | se^2 + 0.0582 | Random weight |
|---|---:|---:|---:|---:|---:|
| Central Mega | 0.04 | 0.0016 | 625.0 | 0.0598 | 16.7 |
| Oakridge | 0.23 | 0.0529 | 18.9 | 0.1111 | 9.0 |

Adding `0.0582` crushes Central Mega's weight from `625.0` down to **16.7**, because `0.0582` completely swamps `0.0016`. It only trims Oakridge from `18.9` to **9.0**, because `0.0529` and `0.0582` are similar in size.

Before adding `tau2`, Central Mega outweighed Oakridge by **33 to 1**. After adding `tau2`, Central Mega outweighs Oakridge by less than **2 to 1**. The **random-effects weight** is `w_re = 1 / (se^2 + tau2)`.

=== step === quiz
## Estimate: Central Mega's New Weight Share

Under fixed-effect pooling, Central Mega held `71.4%` of the total weight (`625.0` out of `875.3`).

After adding `tau2 = 0.0582`, Central Mega's weight drops to `16.7` out of a new total weight of `111.2`. Slide to Central Mega's approximate random-effects weight share (`%`).

::slider-guess {"gate":true, "min":0, "max":80, "step":1, "start":45, "answer":15, "tol":3, "label":"Central Mega random-effects weight share", "unit":"%", "ok":"Nice estimate! 16.7 divided by 111.2 is 15.0%, far below its 71.4% fixed-effect share.", "no":"Estimate 16.7 / 111.2: 11 is 10% of 111, and 22 is 20%, so 16.7 sits right between them."}
::hint Compare 16.7 to 111.2: one-tenth of 111 is about 11, and one-fifth is about 22.

=== step === concept
## Fixed-Effect vs. Random-Effects Weight Shares

See that shift across all ten cities below. Blue bars show each city's share of total fixed-effect weight (`1 / se^2`), and green bars show each city's share after adding `tau2 = 0.0582`.

<img src="www/lesson-diagrams/Fixed-or-Random-Effects-Meta-Analysis/weight-shares.svg" alt="Paired horizontal bar chart comparing fixed-effect weight shares in blue and random-effects weight shares in green across all ten urban street-tree trials; Central Mega drops from 71.4 percent to 15.0 percent while the nine regional trials rise from 2.2 to 4.5 percent up to 8.1 to 10.7 percent" class="lesson-diagram">

Adding `tau2` pulls `Central Mega` down from **71.4%** to **15.0%**, while lifting every neighborhood city from **2.2%-4.5%** up to **8.1%-10.7%**. *(Displayed shares sum to 100.2% and 99.8% due to rounding.)*

=== step === concept
## When Trials Agree: `tau2` Drops to Zero

What happens when studies genuinely line up within sampling noise? Look at three agreeing neighborhood sites:

| Site | g | se |
|---|---:|---:|
| Site 1 | 0.32 | 0.10 |
| Site 2 | 0.40 | 0.12 |
| Site 3 | 0.45 | 0.15 |

Here `g_fe = 0.373`, `Q = 0.595`, `df = 2`, and `C = 135.35`. Because `Q` (`0.595`) is **smaller** than `df` (`2`), the raw ratio `(0.595 - 2) / 135.35` is negative (`-0.0104`).

A variance can never be negative, so `max(0, -0.0104)` clamps **tau2 = 0**. When `tau2 = 0`, the random-effects weight `1 / (se^2 + 0)` equals `1 / se^2`, so **random-effects reduces identically to fixed-effect**.

=== step === quiz
## Check: Clamping `tau2` When Scatter Is Small

Complete the sentence about how random-effects weights behave when `Q` is less than `df`.

::fill-blank {"gate":true, "prompt":"When Q is smaller than df, max(0, (Q - df) / C) clamps tau2 to ___, so random-effects weights become ___ to fixed-effect weights.", "blanks":["zero","identical"], "bank":["zero","identical","negative","opposite"], "ok":"Exactly right! A variance cannot be negative, so tau2 = 0 turns 1 / (se^2 + tau2) straight back into 1 / se^2.", "no":"Remember what max(0, x) does when x is negative, and plug tau2 = 0 into 1 / (se^2 + tau2)."}
::hint Because a variance cannot be negative, max(0, -0.0104) outputs 0.

=== step === concept
## Random-Effects Pooling on All Ten Cities in R

Now let us plug `w_re = 1 / (trials$se^2 + tau2)` into the exact same weighted-average and standard-error formulas, then put both models side by side.

```r
# Compute random-effects pooling and 95% CI from the 10 city trials
trials <- data.frame(
  g  = c(0.08, 0.34, 0.62, 0.50, 0.28, 0.74, 0.44, 0.58, 0.68, 0.38),
  se = c(0.04, 0.17, 0.19, 0.21, 0.16, 0.23, 0.18, 0.20, 0.22, 0.18)
)
w_fe  <- 1 / trials$se^2
g_fe  <- sum(w_fe * trials$g) / sum(w_fe)
Q     <- sum(w_fe * (trials$g - g_fe)^2)
C     <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)
tau2  <- max(0, (Q - (nrow(trials) - 1)) / C)

w_re  <- 1 / (trials$se^2 + tau2)
g_re  <- sum(w_re * trials$g) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))
ci_re <- g_re + c(-1, 1) * 1.96 * se_re
round(c(g_re = g_re, se_re = se_re, lo = ci_re[1], hi = ci_re[2], mega_pct = 100 * w_re[1] / sum(w_re)), 3)
#>     g_re    se_re       lo       hi mega_pct 
#>    0.432    0.095    0.246    0.618   15.046 
```

Put both models side by side:

| Model | Pooled g | se | 95% CI | Central Mega share |
|---|---:|---:|---|---:|
| Fixed-effect | 0.193 | 0.034 | [0.127, 0.259] | 71.4% |
| Random-effects | 0.432 | 0.095 | [0.246, 0.618] | 15.0% |

The random-effects estimate is **0.432**, more than twice the fixed-effect estimate (`0.193`). Its standard error rises from `0.034` to **0.095**, widening the 95% CI from `[0.127, 0.259]` (width `0.132`) to **[0.246, 0.618]** (width `0.372`, almost three times wider). That wider band reflects both sampling noise and real city-to-city variation.

=== step === concept
## Two Pooled Intervals Next to the Ten Cities

Plot each city's own estimate and 95% CI above the two summary bands to see the disagreement in one glance.

<img src="www/lesson-diagrams/Fixed-or-Random-Effects-Meta-Analysis/pooled-intervals.svg" alt="Ten individual street-tree trial estimates with 95 percent confidence intervals plotted above a narrow blue fixed-effect pooled interval from 0.127 to 0.259 and a wider green random-effects pooled interval from 0.246 to 0.618" class="lesson-diagram">

The blue fixed-effect band stops at `0.259`, **below all nine neighborhood trial estimates**. The green random-effects band (`0.432`, `[0.246, 0.618]`) reflects the varied neighborhood cities while honestly reporting much wider uncertainty.

=== step === tryit
## Try It: Compute `tau2` and Random-Effects Weights

Return to the four street-tree trials. The setup lines already compute `w_fe`, `g_fe`, `df`, `Q`, and `C` (using `length(g) - 1` for `df`).

Fill in the two `____` blanks to compute `tau2` with `max()` (clamped at `0`) and the random-effects weights `w_re`.

```r
# Compute tau2 (clamped at 0) and random-effects weights w_re
g  <- c(0.12, 0.40, 0.52, 0.48)
se <- c(0.05, 0.20, 0.16, 0.25)

w_fe <- 1 / se^2
g_fe <- sum(w_fe * g) / sum(w_fe)
df   <- length(g) - 1
Q    <- sum(w_fe * (g - g_fe)^2)
C    <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)

tau2 <- ____
w_re <- ____
round(c(tau2 = tau2, g_re = sum(w_re * g) / sum(w_re)), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:->|<<-|\\bassign\\s*[(]))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(tau2|w_re|Q|df|C|se)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:w_re[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btau2\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tau2[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tau2[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?p?max\\s*[(]\\s*(?:0(?:\\.0*)?\\s*,\\s*(?:[(]\\s*(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C))\\s*[)]|(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C)))|(?:[(]\\s*(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C))\\s*[)]|(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C)))\\s*,\\s*0(?:\\.0*)?)\\s*[)]|(?:base::)?p?max\\s*[(]\\s*(?:0(?:\\.0*)?\\s*,\\s*(?:[(]\\s*(?:Q\\s*-\\s*df)\\s*[)]|(?:Q\\s*-\\s*df))|(?:[(]\\s*(?:Q\\s*-\\s*df)\\s*[)]|(?:Q\\s*-\\s*df))\\s*,\\s*0(?:\\.0*)?)\\s*[)]\\s*/\\s*C))\\s*[)]|(?:(?:(?:base::)?p?max\\s*[(]\\s*(?:0(?:\\.0*)?\\s*,\\s*(?:[(]\\s*(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C))\\s*[)]|(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C)))|(?:[(]\\s*(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C))\\s*[)]|(?:(?:[(]\\s*Q\\s*-\\s*df\\s*[)]\\s*/\\s*C|Q\\s*/\\s*C\\s*-\\s*df\\s*/\\s*C)))\\s*,\\s*0(?:\\.0*)?)\\s*[)]|(?:base::)?p?max\\s*[(]\\s*(?:0(?:\\.0*)?\\s*,\\s*(?:[(]\\s*(?:Q\\s*-\\s*df)\\s*[)]|(?:Q\\s*-\\s*df))|(?:[(]\\s*(?:Q\\s*-\\s*df)\\s*[)]|(?:Q\\s*-\\s*df))\\s*,\\s*0(?:\\.0*)?)\\s*[)]\\s*/\\s*C)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_re[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:1\\s*/\\s*[(]\\s*(?:(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)))\\s*\\+\\s*tau2|tau2\\s*\\+\\s*(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))))\\s*[)]|[(]\\s*(?:(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)))\\s*\\+\\s*tau2|tau2\\s*\\+\\s*(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))))\\s*[)]\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:-\\s*1)\\s*[)]|(?:-\\s*1))))\\s*[)]|(?:(?:1\\s*/\\s*[(]\\s*(?:(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)))\\s*\\+\\s*tau2|tau2\\s*\\+\\s*(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))))\\s*[)]|[(]\\s*(?:(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se)))\\s*\\+\\s*tau2|tau2\\s*\\+\\s*(?:[(]\\s*(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))\\s*[)]|(?:(?:se\\s*(?:\\^|\\*\\*)\\s*2|se\\s*\\*\\s*se))))\\s*[)]\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:-\\s*1)\\s*[)]|(?:-\\s*1)))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Adding tau2 = 0.040 pulls the pooled estimate nearly double, from 0.179 up to 0.334.", "no":"Check your parentheses carefully: divide (Q - df) by C inside max(0, ...), and add tau2 to se^2 inside the denominator of 1 / (se^2 + tau2)."}
::hint Wrap Q - df in parentheses before dividing by C, then clamp at 0 with max().
::hint Put both se^2 and tau2 inside parentheses in the denominator of w_re so R divides 1 by their sum.
::solution
```r
# Compute tau2 (clamped at 0) and random-effects weights w_re
g  <- c(0.12, 0.40, 0.52, 0.48)
se <- c(0.05, 0.20, 0.16, 0.25)

w_fe <- 1 / se^2
g_fe <- sum(w_fe * g) / sum(w_fe)
df   <- length(g) - 1
Q    <- sum(w_fe * (g - g_fe)^2)
C    <- sum(w_fe) - sum(w_fe^2) / sum(w_fe)

tau2 <- max(0, (Q - df) / C)
w_re <- 1 / (se^2 + tau2)
round(c(tau2 = tau2, g_re = sum(w_re * g) / sum(w_re)), 3)
#>  tau2  g_re 
#> 0.040 0.334 
```

=== step === concept
## Choose the Model by Study Design, Not p-Values

With both numbers on your desk (`0.193` vs. `0.432`), how do you pick the model you defend in a budget report? Choose **by study design** before looking at `p_Q`.

- **Why not rely on the Q-test p-value alone?** With only a handful of small trials, `Q` has low power and can miss real differences. With massive trials, a tiny, harmless gap can trigger a small `p_Q` (because huge sample sizes shrink `se` and inflate `w_fe`).

| Study setup | Model to choose | Why |
|---|---|---|
| Near-identical replications of one protocol, setting, and population | Fixed-effect | One shared true effect is genuinely plausible. |
| Independent trials across varied cities, soils, protocols, or groups | Random-effects | True effects can plausibly differ; weights balance better and the CI reflects both variance sources. |

For our urban tree budget, **random-effects** (`0.432`, 95% CI `[0.246, 0.618]`) fits the varied city designs. Just as important, a defensible report calls out the concrete context: the mulch ring gave smaller gains inside paved downtown medians (`0.08`) than in neighborhood parks (`0.28` to `0.74`).

=== step === quiz
## Match: Connect Each Piece to Its Role

Match each formula or study design on the left with its correct role in meta-analysis.

::match {"gate":true, "prompt":"Match each term or design to what it does or implies.", "pairs":[["1 / se^2","Fixed-effect inverse-variance weight"],["max(0, (Q - df) / C)","DerSimonian-Laird between-study variance (tau2)"],["Varied cities, soils, and protocols","Choose random-effects pooling"],["Identical replications of one exact protocol","Choose fixed-effect pooling"]], "ok":"All four paired cleanly! You now have both the base R mechanics and the design-based decision rule.", "no":"Check the variance term: fixed-effect uses only 1 / se^2, tau2 clamps excess scatter at 0, and model choice follows how alike the studies are by design."}
::hint Remember which expression clamps negative values at zero, and match varied settings to random-effects.

=== step === concept
## References

- [Borenstein, M., Hedges, L. V., Higgins, J. P. T., and Rothstein, H. R. (2010). A basic introduction to fixed-effect and random-effects models for meta-analysis. Research Synthesis Methods, 1(2), 97-111.](https://doi.org/10.1002/jrsm.12)
- [DerSimonian, R., and Laird, N. (1986). Meta-analysis in clinical trials. Controlled Clinical Trials, 7(3), 177-188.](https://pubmed.ncbi.nlm.nih.gov/3802833/)
- [Hedges, L. V., and Vevea, J. L. (1998). Fixed- and random-effects models in meta-analysis. Psychological Methods, 3(4), 486-504.](https://doi.org/10.1037/1082-989X.3.4.486)
- [Deeks, J. J., Higgins, J. P. T., and Altman, D. G. Cochrane Handbook for Systematic Reviews of Interventions, Chapter 10: Analysing data and undertaking meta-analyses.](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10)

::prose-only the sources are text, not a visual

=== step === complete
You built both inverse-variance fixed-effect pooling and DerSimonian-Laird random-effects pooling from scratch in base R on ten urban street-tree trials.

You saw how one huge trial can dominate fixed-effect weights (`71.4%` vs. `15.0%`), how adding `tau2` equalizes study weights and widens the 95% confidence interval (and collapses back to fixed-effect when `tau2 = 0`), and why choosing between the two models belongs to study design rather than a `Q`-test p-value alone.
