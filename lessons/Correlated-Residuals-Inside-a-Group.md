---
title: "Mixed Effects and Longitudinal Models Lesson 6: Modeling Autocorrelation in Longitudinal Data"
description: "Learn why random-intercept models miss decaying serial correlation in repeated measures, diagnose leftover lag-1 correlation with nlme::ACF(), and fix standard errors with corAR1()."
catalog_blurb: "Diagnose decaying within-group residual correlation with ACF and fix it using corAR1."
post_type: "LESSON"
curriculum_id: "4.90.6"
webr: true
mathjax: false
target_minutes: "11"
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "6"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "GEE-or-Mixed-Model-Two-Different-Questions"
course_next: "What-to-Do-When-Your-Mixed-Model-Will-Not-Converge"
---

=== step === cover
## Modeling Autocorrelation in Longitudinal Data

<img src="www/lesson-scenes/Correlated-Residuals-Inside-a-Group.webp" alt="Raised garden bed cross-section with three seedlings, showing a rolling amber soil-moisture wave dipping below and rising above a rigid dashed baseline" class="lesson-scene-img">

Imagine you track morning soil moisture inside 16 raised garden beds every day for 14 consecutive days, logging 224 readings in total.

You already know rows from the same bed are related, so you fit a random-intercept mixed model giving each bed its own starting level. It reports a steady daily drop with a tight standard error and **p = 0.009**.

Then you look closely at the residuals for one bed and spot a pattern: a drier-than-expected morning is followed by four more dry mornings in a row, and a wet morning is followed by several more wet ones.

If every bed already has its own random intercept, why are neighboring days still drifting together, and what happens to that confident p = 0.009 conclusion once you account for it?

=== step === concept
## Build the Garden-Bed Dataset

Let's create those 16 garden beds in R so we can inspect them directly. Each bed gets its own baseline level (`b0`), loses 0.16 percentage points of moisture per day, and picks up a random weather shift (`err`) where 72% of yesterday's shift lingers into today plus a fresh daily nudge.

```r
# Simulate 16 raised beds tracked daily for 14 mornings
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0)
phi <- 0.72; sd_shock <- 3.0 * sqrt(1 - phi^2)
moisture <- numeric(224)
for (i in 1:16) {
  err <- numeric(14); err[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) err[d] <- phi * err[d - 1] + rnorm(1, 0, sd_shock)
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + err, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
head(beds, 6)
#>   bed day moisture
#> 1  B1   1     48.3
#> 2  B1   2     47.8
#> 3  B1   3     48.3
#> 4  B1   4     48.7
#> 5  B1   5     49.0
#> 6  B1   6     46.4
dim(beds)
#> [1] 224   3
```

The `beds` data frame has 224 rows and 3 columns: `bed` (names `B1` through `B16`), `day` (`1` through `14`), and `moisture` (soil moisture in percent). Note that `sd_shock` scales each new daily nudge so the overall spread of `err` stays around 3.0 percentage points instead of growing every day.

=== step === concept
## Fit the Random-Intercept Model

Suppose we did not know how the data were generated and started with a standard random-intercept mixed model, `lme(moisture ~ day, random = ~ 1 | bed, data = beds)`. Let's check the estimated daily slope, its 95% confidence interval, and how `VarCorr()` splits the variance.

```r
# Fit a random-intercept-only model to the 16 garden beds
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ri <- lme(moisture ~ day, random = ~ 1 | bed, data = beds)
round(summary(fit_ri)$tTable, 4)
#>               Value Std.Error  DF t-value p-value
#> (Intercept) 48.0996    0.7804 207 61.6326  0.0000
#> day         -0.1214    0.0460 207 -2.6402  0.0089
round(intervals(fit_ri)$fixed, 3)
#>              lower   est.  upper
#> (Intercept) 46.561 48.100 49.638
#> day         -0.212 -0.121 -0.031
#> attr(,"label")
#> [1] "Fixed effects:"
VarCorr(fit_ri)
#> bed = pdLogChol(1) 
#>             Variance StdDev  
#> (Intercept) 7.293437 2.700636
#> Residual    7.692836 2.773596
```

The model reports a daily moisture drop of **-0.121** percentage points per day with a tight standard error of **0.046** and **p = 0.0089**. Its 95% confidence interval (`-0.212` to `-0.031`) sits completely below zero, making the drying trend look settled.

`VarCorr(fit_ri)` also shows the unexplained variance split: `7.29` between beds and `7.69` within beds, so bed differences make up `0.487` (about **0.49**) of the total.

=== step === quiz
## Predict the Next Morning's Residual

Before printing all 14 residuals for bed `B2`, try a quick intuition check. Day 4 in bed `B2` came in at **-5.9** percentage points below the model's prediction.

::predict {"correct":3, "gate":true, "code":"# Bed B2, Day 4 residual = -5.9 percentage points\n# Day 5 residual = ?", "ok":"Yes. When wet and dry spells linger from morning to morning, a very dry Day 4 usually carries straight into a very dry Day 5.", "no":"Think about soil moisture in real life: if a bed was 5.9 points drier than usual yesterday morning, it rarely jumps back to normal or flips soaking wet overnight."}
- Near 0 (an unrelated coin flip)
- Much wetter, around +5
- Also strongly dry, around -5.7
::hint Remember how each bed's weather shift carried from one morning to the next.
::hint A random intercept only subtracts one flat average per bed; it does not remove multi-day wet or dry spells.

=== step === concept
## One Bed's Residuals Carry Yesterday Forward

Let's pull the within-bed residuals using `resid(fit_ri, level = 1)`. Setting `level = 1` subtracts both the overall drying line and each bed's own random intercept, leaving only the morning-by-morning misses.

```r
# Inspect bed B2 residuals and measure lag-1 correlation across all beds
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ri <- lme(moisture ~ day, random = ~ 1 | bed, data = beds)
res_ri <- resid(fit_ri, level = 1)
unname(round(res_ri[beds$bed == "B2"], 1))
#>  [1]  1.8  0.8  0.2 -5.9 -5.7 -3.6 -2.8 -2.4 -0.2  0.0  1.9  2.0  2.3  5.6
round(cor(res_ri[beds$day < 14], res_ri[beds$day > 1]), 3)
#> [1] 0.594
```

Look at the streak in bed `B2`: five dry misses in a row on Days 4 to 8 (`-5.9, -5.7, -3.6, -2.8, -2.4`), followed by four wet misses in a row on Days 11 to 14 (`1.9, 2.0, 2.3, 5.6`).

Because the rows are ordered by `bed` and `day`, pairing `beds$day < 14` with `beds$day > 1` matches yesterday's residual to today's residual strictly inside the same bed. Their correlation is **0.594**. That leftover dependence between nearby time points inside a unit is called **serial autocorrelation**.

=== step === concept
## Why Random Intercepts Miss Time Decay

Earlier, `VarCorr(fit_ri)` split total unexplained variance (after removing the daily trend) into `7.29` between beds and `7.69` within beds, a share of `0.487` (**0.49**). Because one bed shift affects every morning equally, `fit_ri` implies a **flat** correlation of **0.49** between any two days in the same bed, regardless of spacing.

<img src="www/lesson-diagrams/Correlated-Residuals-Inside-a-Group/ar1-moisture-decay.webp" alt="Raised garden bed cross-section with four seedlings and an amber ribbon curving smoothly down from the left wall onto a flat dashed baseline" data-caption="Unlike a flat bed-wide shift, an amber moisture surge fades smoothly across days until it nearly joins the dashed baseline." class="lesson-intuition-img">

Real moisture forgets gradually instead. Here, **lag k** means a gap of `k` days inside the same bed, and **phi** is the 1-day correlation between adjacent days.

Let's use `phi = 0.75` as a clean round example, close to the `0.72` carryover built into the weather shifts (and higher than the raw `0.594` measured earlier, because subtracting each bed's mean pulls lag 1 downward).

Each extra day multiplies the correlation by `0.75`: lag 1 is `0.75`, lag 2 is `0.56`, lag 3 is `0.42`, and lag 4 is `0.32`. That geometric fade (`phi^k`) is an **AR(1) correlation** (autoregressive of order 1).

=== step === concept
## Picture the Decay Across Six Days

Put both assumptions side by side across lags 1 to 6: flat `0.49` bars across every lag on the left vs bars dropping from `0.75` at lag 1 to `0.18` at lag 6 on the right.

<img src="www/lesson-diagrams/Correlated-Residuals-Inside-a-Group/random-intercept-vs-ar1.svg" alt="Side-by-side bar charts comparing flat random-intercept correlation of 0.49 across lags 1 to 6 against AR(1) correlation decaying from 0.75 at lag 1 to 0.18 at lag 6" class="lesson-diagram">

Because neighboring days mostly repeat the same weather story, 14 daily readings in one bed hold far less fresh information than 14 independent draws. At `phi = 0.75`, those 14 mornings carry roughly as much independent evidence about a bed's level as fewer than 3 separate snapshots (from a standard effective-sample-size calculation; we skip the formula here).

=== step === quiz
## Estimate the Lag-3 AR(1) Correlation

If adjacent days (a 1-day gap) have AR(1) residual correlation `phi = 0.75`, what correlation does the AR(1) model predict between two readings taken **3 days apart** (lag 3)?

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.75, "answer":0.42, "tol":0.05, "label":"Predicted correlation at lag 3 (0.75^3)", "unit":"", "ok":"Spot on. Each extra day multiplies the correlation by 0.75, so 0.75 cubed equals 0.42.", "no":"Remember the AR(1) rule: correlation decays as phi^k. Raise 0.75 to the 3rd power rather than subtracting 0.25 or keeping it flat."}
::hint Lag 1 is 0.75, and lag 2 is 0.75 * 0.75 = 0.56.
::hint Multiply 0.56 by 0.75 one more time to get lag 3.

=== step === concept
## Watch Coverage Collapse Under Autocorrelation

Before fixing `fit_ri`, watch what leftover autocorrelation does to confidence intervals even in a single 60-step time series. Drag the severity dial from `phi = 0.00` toward `0.92` and compare the orange line (actual 95% interval coverage) with the dashed blue line (model R-squared).

::widget assumption-dial {"assumption":"autocorrelation","levels":11,"start":0,"seed":17}

Notice the trap: as `phi` climbs, R-squared actually rises and flatters the fit, while the 95% intervals narrow too much and miss the true slope far more than 5% of the time. Leaving lag-1 correlation unmodeled in a mixed model creates that exact same overconfidence.

=== step === quiz
## Check What Autocorrelation Breaks

Suppose a longitudinal model leaves strong positive lag-1 autocorrelation unmodeled inside each unit. Which statements are true?

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. Leftover serial correlation shrinks standard errors and causes 95% intervals to miss the true slope more often than 5% of the time.", "no":"Check both effects of repeated news: standard errors shrink too small and intervals under-cover. A random intercept alone cannot remove lag-by-lag decay, and higher R-squared does not prove intervals are honest."}
- Standard errors for the time trend shrink too small
- 95% confidence intervals miss the true slope more often than 5% of the time
- Adding a random intercept automatically removes lag-1 decay
- A higher R-squared proves the standard errors are trustworthy
::hint Think about which line crashed and which line drifted up when you dragged the autocorrelation dial.
::hint Neighboring readings carry overlapping information, so a model that ignores the overlap thinks it has more evidence than it really does.

=== step === concept
## Diagnose Leftover Correlation with ACF()

Our hand calculation only checked lag 1. In `nlme`, `ACF()` (the **autocorrelation function**) computes the leftover correlation across lags 1, 2, 3, and beyond inside every group automatically.

```r
# Compute the residual autocorrelation function up to lag 6
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ri <- lme(moisture ~ day, random = ~ 1 | bed, data = beds)
ACF(fit_ri, maxLag = 6)
#>   lag         ACF
#> 1   0  1.00000000
#> 2   1  0.59569147
#> 3   2  0.29776772
#> 4   3  0.01733518
#> 5   4 -0.17292237
#> 6   5 -0.31116631
#> 7   6 -0.39058627
```

Lag 0 is always `1.000` (every residual correlates perfectly with itself). Look at lag 1: **0.596**, matching our hand calculation of `0.594`, followed by **0.298** at lag 2. With 208 adjacent day pairs across 16 beds, pure noise stays roughly inside plus or minus `0.14` (`1.96 / sqrt(208)`), so lag 1 sits more than four times past the noise limit.

Why do lags 4 to 6 turn negative (`-0.17` to `-0.39`)? Because subtracting each bed's fitted average forces high runs and low runs inside a 14-day window to balance out around zero. You can also run `plot(ACF(fit_ri), alpha = 0.05)` in your own session to see those dashed noise bounds directly.

=== step === concept
## Add corAR1() Inside lme()

To let residuals correlate more strongly on neighboring days and fade with time gap, pass `correlation = corAR1(form = ~ day | bed)` to `lme()`.

```r
# Refit the garden-bed model with an AR(1) residual correlation structure
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ar1 <- lme(moisture ~ day, random = ~ 1 | bed, correlation = corAR1(form = ~ day | bed), data = beds)
round(summary(fit_ar1)$tTable, 4)
#>               Value Std.Error  DF t-value p-value
#> (Intercept) 48.1599    0.9293 207 51.8262  0.0000
#> day         -0.1234    0.0889 207 -1.3883  0.1665
round(coef(fit_ar1$modelStruct$corStruct, unconstrained = FALSE), 3)
#>   Phi 
#> 0.749
```

In `summary(fit_ar1)$tTable`, the `day` slope barely moves (`-0.1234`), yet `Std.Error` nearly doubles from `0.0460` to **0.0889** and `p` jumps from `0.0089` to **0.1665** (full 95% intervals follow soon).

In the last line, `fit_ar1$modelStruct$corStruct` stores the fitted correlation object, and `unconstrained = FALSE` returns **Phi = 0.749** on its natural `-1` to `1` scale, near the true `0.72` carryover.

In `form = ~ day | bed`, `day` orders readings inside each bed (values must be unique per bed), and `bed` keeps beds separate. Because readings are evenly spaced by 1 day, `corAR1()` is exact; for unequal gaps, `corCAR1()` handles non-integer or continuous spacing.

=== step === quiz
## Complete the corAR1() Formula

Fill in the two column names so `corAR1()` orders readings by time and keeps autocorrelation strictly inside each garden bed.

::fill-blank {"gate":true, "prompt":"To model day-to-day correlation separately inside each garden bed, write correlation = corAR1(form = ~ ___ | ___).", "blanks":["day","bed"], "bank":["day","bed","moisture","1"], "ok":"Exactly right. The time column (day) sits left of the bar, and the grouping unit (bed) sits right of the bar.", "no":"Put the time-order column before the vertical bar and the grouping ID after it, just like reading time within unit."}
::hint Read the formula ~ time | id aloud: time goes on the left, group ID goes on the right.
::hint Avoid putting 1 on the left if rows could ever be shuffled; name the explicit time column instead.

=== step === concept
## Compare Standard Errors and Intervals

Now let's print the 95% confidence intervals for `fit_ar1` with `intervals(fit_ar1)` and compare the two models side by side.

```r
# Extract 95% confidence intervals for the slope and Phi
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ar1 <- lme(moisture ~ day, random = ~ 1 | bed, correlation = corAR1(form = ~ day | bed), data = beds)
iv <- intervals(fit_ar1)
round(iv$fixed, 3)
#>              lower   est.  upper
#> (Intercept) 46.328 48.160 49.992
#> day         -0.299 -0.123  0.052
#> attr(,"label")
#> [1] "Fixed effects:"
round(iv$corStruct, 3)
#>     lower  est. upper
#> Phi 0.582 0.749 0.855
#> attr(,"label")
#> [1] "Correlation structure:"
```

| Quantity for `day` | Random intercept only | Random intercept + AR(1) |
|---|---|---|
| Slope estimate | `-0.121` | `-0.123` |
| Standard error | `0.046` | `0.089` (1.93x wider) |
| p-value | `0.0089` | `0.1665` |
| 95% confidence interval | `[-0.212, -0.031]` | `[-0.299, 0.052]` |

The estimated drying slope barely budged (`-0.121` vs `-0.123`). What changed is honesty about uncertainty: the standard error nearly doubled, the 95% interval now crosses zero, and the earlier confident p-value (`0.0089`) turns into `0.1665`. Meanwhile, the 95% interval for `Phi` (`0.582` to `0.855`) cleanly captures the true `0.72` carryover.

=== step === concept
## Verify Leftover Correlation Is Gone

After adding `corAR1()`, watch out for a common `nlme` surprise. Calling `ACF(fit_ar1)` checks plain Pearson residuals, which still reflect the fitted `0.749` carryover instead of dividing it out, so lag 1 (`0.737`) looks even larger than `fit_ri`'s `0.596`.

Pass `resType = "normalized"` to inspect the **normalized residuals**, which remove the fitted correlation structure first so you can see what is left over.

```r
# Compare default Pearson ACF vs normalized ACF after fitting AR(1)
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ar1 <- lme(moisture ~ day, random = ~ 1 | bed, correlation = corAR1(form = ~ day | bed), data = beds)
ACF(fit_ar1, maxLag = 6)
#>   lag        ACF
#> 1   0 1.00000000
#> 2   1 0.73679791
#> 3   2 0.54784558
#> 4   3 0.37580245
#> 5   4 0.24552541
#> 6   5 0.12936578
#> 7   6 0.04511295
ACF(fit_ar1, maxLag = 6, resType = "normalized")
#>   lag         ACF
#> 1   0  1.00000000
#> 2   1 -0.01909918
#> 3   2  0.03095242
#> 4   3 -0.05394158
#> 5   4 -0.02080464
#> 6   5 -0.07048171
#> 7   6 -0.11267057
```

<img src="www/lesson-diagrams/Correlated-Residuals-Inside-a-Group/acf-before-after.svg" alt="Side-by-side residual ACF lollipop plots before and after adding corAR1. Before shows lag 1 at +0.60 and lag 2 at +0.30 well outside the 95% noise band. After normalized residuals all stay inside the band between -0.11 and +0.03" class="lesson-diagram">

Once we ask for `resType = "normalized"`, lag 1 collapses from `+0.60` in `fit_ri` down to **-0.02**, and all six lags stay comfortably inside the dashed 95% noise band.

=== step === quiz
## Match Each Diagnostic Piece

Connect each R tool or parameter to the exact job it performs in this workflow.

::match {"gate":true, "prompt":"Match each term on the left to what it tells or does on the right.", "pairs":[["ACF(fit_ri)","Spots the leftover lag-1 spike before the fix"],["Phi = 0.749","Estimates correlation between adjacent days"],["resType = \"normalized\"","Removes fitted AR(1) correlation when checking residuals"],["corAR1(form = ~ day | bed)","Models decaying within-bed residual correlation"]],"ok":"Every piece is paired correctly.","no":"Separate diagnosis (ACF before), the correlation structure (corAR1), its estimated lag-1 parameter (Phi), and post-fit checking (normalized residuals)."}
::hint Phi is a single number describing how strongly Day t correlates with Day t - 1.
::hint Remember which argument removes the fitted AR(1) correlation before ACF() measures leftover spikes.

=== step === concept
## Confirm the Upgrade with anova()

Finally, compare `fit_ri` and `fit_ar1` formally with `anova(fit_ri, fit_ar1)`. Under REML (restricted maximum likelihood, `lme()`'s default fitting method), comparing two models is valid as long as their fixed-effects formula stays identical (`moisture ~ day`), and here only the residual correlation structure changes.

```r
# Compare the random-intercept model against the AR(1) model with anova()
library(nlme); set.seed(17)
b0 <- rnorm(16, 0, 2.0); moisture <- numeric(224)
for (i in 1:16) {
  e <- numeric(14); e[1] <- rnorm(1, 0, 3.0)
  for (d in 2:14) e[d] <- 0.72 * e[d - 1] + rnorm(1, 0, 3.0 * sqrt(1 - 0.72^2))
  moisture[((i - 1) * 14 + 1):(i * 14)] <- round(48 - 0.16 * (1:14) + b0[i] + e, 1)
}
beds <- data.frame(bed = factor(rep(paste0("B", 1:16), each = 14)), day = rep(1:14, 16), moisture)
fit_ri <- lme(moisture ~ day, random = ~ 1 | bed, data = beds)
fit_ar1 <- lme(moisture ~ day, random = ~ 1 | bed, correlation = corAR1(form = ~ day | bed), data = beds)
anova(fit_ri, fit_ar1)
#>         Model df      AIC      BIC    logLik   Test  L.Ratio p-value
#> fit_ri      1  4 1144.440 1158.051 -568.2200                        
#> fit_ar1     2  5 1030.008 1047.022 -510.0042 1 vs 2 116.4317  <.0001
```

Adding just 1 extra parameter (`Phi`, moving `df` from `4` to `5`) slashes AIC (lower is better) by **114.4** points (from `1144.44` to `1030.01`). The likelihood-ratio statistic is `116.43` with `p < .0001`, confirming that the data carry overwhelming evidence of decaying day-to-day correlation inside the beds.

=== step === quiz
## Put the Autocorrelation Workflow in Order

Arrange the four steps in the order you should follow when analyzing repeated measures taken closely together in time.

::reorder {"gate":true, "prompt":"Drag or move the steps from first (top) to last (bottom).", "ok":"Clean workflow: fit the baseline model, diagnose leftover correlation, add corAR1 and compare with anova, then verify normalized residuals and read the honest standard errors.", "no":"Start with the random-intercept baseline and diagnose its residuals before adding corAR1(). Verify the normalized residuals only after fitting the AR(1) model."}
- Fit a random-intercept model with lme()
- Inspect residuals with ACF(fit_ri) to look for a lag-1 spike
- Refit with correlation = corAR1(form = ~ time | id) and compare via anova()
- Re-check ACF(fit_ar1, resType = "normalized") and read the updated standard errors
::hint You need a baseline fit before you can inspect residuals or run anova().
::hint Normalized residuals only exist after fitting the AR(1) correlation structure.

=== step === tryit
## Try It: Add AR(1) to Greenhouse Trays

A grower logged morning humidity (%) across 12 greenhouse trays for 12 consecutive days (`trays`, columns `tray`, `day`, `humidity`). The starter code already fits `g1`, a random-intercept model where `ACF(g1, maxLag = 5)` shows a lag-1 spike of `0.37` and `day` has `SE = 0.055` (`p = 0.0028`).

Fill in the two `____` blanks so `g2` models day-to-day AR(1) correlation inside each tray (using `day` as the explicit time covariate inside `corAR1()`), and `ACF()` checks the **normalized** residuals of `g2`.

```r
# Fit g2 with AR(1) inside each tray and check normalized residuals
library(nlme); set.seed(125)
b0 <- rnorm(12, 0, 2.0); humidity <- numeric(144)
for (i in 1:12) {
  e <- numeric(12); e[1] <- rnorm(1, 0, 2.8)
  for (d in 2:12) e[d] <- 0.68 * e[d - 1] + rnorm(1, 0, 2.8 * sqrt(1 - 0.68^2))
  humidity[((i - 1) * 12 + 1):(i * 12)] <- round(66 - 0.22 * (1:12) + b0[i] + e, 1)
}
trays <- data.frame(tray = factor(rep(paste0("T", 1:12), each = 12)), day = rep(1:12, 12), humidity)
g1 <- lme(humidity ~ day, random = ~ 1 | tray, data = trays)
g2 <- lme(humidity ~ day, random = ~ 1 | tray, correlation = ____, data = trays)
ACF(g2, maxLag = 5, resType = ____)
anova(g1, g2)
round(summary(g2)$tTable["day", ], 4)
round(coef(g2$modelStruct$corStruct, unconstrained = FALSE), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g2[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*g2[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g2[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme[ \\t]*[(]\\s*(?!(?:[^();]|[(][^();]*[)])*\\b(fixed|random|data|correlation|method|na\\.action|control|weights)\\s*=(?:[^();]|[(][^();]*[)])*,\\s*\\1\\s*=)(?:(?:(?:fixed\\s*=\\s*)?humidity\\s*~\\s*day|(?:random\\s*=\\s*)?~\\s*1\\s*\\|\\s*tray|(?:data\\s*=\\s*)?trays|(?:method|na\\.action|control|weights)\\s*=\\s*(?:(?:\"(?:REML|ML)\"|'(?:REML|ML)')|[A-Za-z.][\\w.]*(?:[(][^();]*[)])?))\\s*,\\s*)*correlation\\s*=\\s*(?:nlme::)?corAR1[ \\t]*[(]\\s*(?![^();]*\\b(value|form|fixed)\\s*=[^();]*,\\s*\\2\\s*=)(?:(?:value\\s*=\\s*)?-?(?:0(?:\\.\\d+)?|\\.\\d+)\\s*,\\s*)?(?:form\\s*=\\s*)?~\\s*day\\s*\\|\\s*tray(?:\\s*,\\s*(?:value\\s*=\\s*-?(?:0(?:\\.\\d+)?|\\.\\d+)|fixed\\s*=\\s*(?:FALSE|F)))*\\s*[)](?:\\s*,\\s*(?:(?:fixed\\s*=\\s*)?humidity\\s*~\\s*day|(?:random\\s*=\\s*)?~\\s*1\\s*\\|\\s*tray|(?:data\\s*=\\s*)?trays|(?:method|na\\.action|control|weights)\\s*=\\s*(?:(?:\"(?:REML|ML)\"|'(?:REML|ML)')|[A-Za-z.][\\w.]*(?:[(][^();]*[)])?)))*\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g2[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme[ \\t]*[(](?:[^();]|[(][^();]*[)])*humidity\\s*~\\s*day(?:[^();]|[(][^();]*[)])*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g2[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme[ \\t]*[(](?:[^();]|[(][^();]*[)])*~\\s*1\\s*\\|\\s*tray(?:[^();]|[(][^();]*[)])*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g2[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme[ \\t]*[(](?:[^();]|[(][^();]*[)])*data\\s*=\\s*trays(?:[^();]|[(][^();]*[)])*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(]\\s*(?:nlme::)?ACF[ \\t]*[(]\\s*(?![^();]*\\b(maxLag|resType|alpha)\\s*=[^();]*,\\s*\\3\\s*=)g2\\s*,\\s*(?:(?:maxLag\\s*=\\s*)?[1-9]\\d*L?\\s*,\\s*)?(?:resType\\s*=\\s*)?(?:\"normalized\"|'normalized')(?:\\s*,\\s*(?:maxLag\\s*=\\s*[1-9]\\d*L?|alpha\\s*=\\s*-?(?:0(?:\\.\\d+)?|\\.\\d+)))*\\s*[)]\\s*[)]|(?:graphics::)?plot[ \\t]*[(]\\s*(?:nlme::)?ACF[ \\t]*[(]\\s*(?![^();]*\\b(maxLag|resType|alpha)\\s*=[^();]*,\\s*\\4\\s*=)g2\\s*,\\s*(?:(?:maxLag\\s*=\\s*)?[1-9]\\d*L?\\s*,\\s*)?(?:resType\\s*=\\s*)?(?:\"normalized\"|'normalized')(?:\\s*,\\s*(?:maxLag\\s*=\\s*[1-9]\\d*L?|alpha\\s*=\\s*-?(?:0(?:\\.\\d+)?|\\.\\d+)))*\\s*[)](?:\\s*,\\s*alpha\\s*=\\s*(?:0(?:\\.\\d+)?|\\.\\d+|1(?:\\.0+)?))?\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:nlme::)?ACF[ \\t]*[(]\\s*(?![^();]*\\b(maxLag|resType|alpha)\\s*=[^();]*,\\s*\\5\\s*=)g2\\s*,\\s*(?:(?:maxLag\\s*=\\s*)?[1-9]\\d*L?\\s*,\\s*)?(?:resType\\s*=\\s*)?(?:\"normalized\"|'normalized')(?:\\s*,\\s*(?:maxLag\\s*=\\s*[1-9]\\d*L?|alpha\\s*=\\s*-?(?:0(?:\\.\\d+)?|\\.\\d+)))*\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Phi is estimated at 0.585, the standard error for day widens from 0.055 to 0.090, anova improves AIC by 32.5 points (p below 0.0001), and the normalized lag-1 ACF drops inside the noise band.", "no":"Check both blanks: pass corAR1(form = ~ day | tray) with time on the left and group on the right, and pass the quoted string \"normalized\" to resType inside ACF(g2, ...)."}
::hint For the first blank, pass the AR(1) constructor with form = ~ day | tray.
::hint For the second blank, pass the string "normalized" (including quotes) so ACF() removes the fitted AR(1) correlation.
::solution
```r
# Fit g2 with AR(1) inside each tray and check normalized residuals
library(nlme); set.seed(125)
b0 <- rnorm(12, 0, 2.0); humidity <- numeric(144)
for (i in 1:12) {
  e <- numeric(12); e[1] <- rnorm(1, 0, 2.8)
  for (d in 2:12) e[d] <- 0.68 * e[d - 1] + rnorm(1, 0, 2.8 * sqrt(1 - 0.68^2))
  humidity[((i - 1) * 12 + 1):(i * 12)] <- round(66 - 0.22 * (1:12) + b0[i] + e, 1)
}
trays <- data.frame(tray = factor(rep(paste0("T", 1:12), each = 12)), day = rep(1:12, 12), humidity)
g1 <- lme(humidity ~ day, random = ~ 1 | tray, data = trays)
g2 <- lme(humidity ~ day, random = ~ 1 | tray, correlation = corAR1(form = ~ day | tray), data = trays)
ACF(g2, maxLag = 5, resType = "normalized")
anova(g1, g2)
round(summary(g2)$tTable["day", ], 4)
round(coef(g2$modelStruct$corStruct, unconstrained = FALSE), 3)
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- Pinheiro, J., & Bates, D. (2000). *Mixed-Effects Models in S and S-PLUS*. Springer (package home: [CRAN nlme](https://cran.r-project.org/web/packages/nlme/index.html)).
- R `nlme` manual: [corAR1() specification](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/corAR1.html).
- R `nlme` manual: [ACF.lme() residual diagnostics](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/ACF.lme.html).
- R `nlme` manual: [lme() model fitting](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/lme.html).

=== step === complete
## Autocorrelation Modeled

You can now spot when a random-intercept model leaves decaying serial autocorrelation behind, diagnose it with `ACF()`, and fix it using `correlation = corAR1(form = ~ time | id)` inside `nlme::lme()`. You also saw why reading `Phi`, comparing fits with `anova()`, and checking `ACF(..., resType = "normalized")` restores honest standard errors before trusting a p-value.
