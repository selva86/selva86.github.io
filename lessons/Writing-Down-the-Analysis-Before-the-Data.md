---
title: "Experimental Design and A/B Testing Lesson 8: Pre-Registration and Analysis Plans"
description: "See how post-hoc choices across outcomes, outlier filters, and covariates inflate false alarms from 5% to 38%, and write a five-part pre-analysis plan."
catalog_blurb: "Quantify post-hoc false alarms and write an honest analysis plan."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.8"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "8"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "Finding-the-Best-Settings-with-Fewer-Runs"
course_next: ""
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Pre-Registration and Analysis Plans

<img src="www/lesson-scenes/Writing-Down-the-Analysis-Before-the-Data.webp" alt="Four ribbed acoustic bus floor tiles with identical sound waves above them, three lying flat in kraft tan and one in emerald green lifted slightly inside ochre corner brackets" class="lesson-scene-img">

A regional transit agency trials new acoustic floor tiles on 60 commuter buses and keeps standard rubber tiles on 60 others. In reality, the new tiles make zero difference to cabin noise or passenger comfort.

When the pilot ends, the headline score looks flat. Hoping not to miss a real effect, the analyst checks other noise readings, tries dropping extreme routes, and adjusts for baseline noise. One combination drops below p = 0.05, so the agency prepares to buy tiles for the whole fleet.

If you keep trying reasonable analysis choices after seeing the data, how often does pure luck hand you a false winner?

=== step === concept
## One Fair Test Still Misfires

With a single planned test at `alpha = 0.05`, a null trial (zero true effect) still flashes a false alarm 5% of the time. That leaves a `95%` chance (`0.95`) of staying quiet.

Now suppose the analyst checks **2 completely unrelated** noise readings on those same buses. Because they are unrelated, the chance that *both* stay quiet is `0.95 * 0.95 = 0.9025`. That means the chance *at least one* falsely clears `p < 0.05` jumps to `1 - 0.9025 = 0.0975`, nearly `10%`.

With **4 unrelated** readings, that exact jump grows even faster:

```r
# Chance of at least one false alarm across k unrelated null tests
two_tests <- 1 - 0.95^2
four_tests <- 1 - 0.95^4
round(c(two = two_tests, four = four_tests), 4)
#>    two   four
#> 0.0975 0.1855
```

`two` is `0.0975` (`9.8%`) and `four` is `0.1855` (`18.55%`), almost four times the advertised `5%` risk. Picking which outcome, filter, or model to report *after* seeing the data is called **researcher degrees of freedom** (or **post-hoc flexibility**). Even without intending to cheat, extra chances quietly multiply false alarms.

=== step === concept
## Checking Four Outcomes in R

Formulas handle clean textbook assumptions, so let's watch the same jump happen in simulated commuter-bus trials with zero true tile effect.

Each simulated trial compares 60 new-tile buses (`trt == 1`) with 60 standard-tile buses (`trt == 0`) across 4 unrelated noise readings (`rnorm(120)`). We use `t.test(y[trt == 1], y[trt == 0])$p.value` to pull just the p-value.

Before the loop, `numeric(1000)` creates two empty vectors of 1,000 zeros. Inside each trial, `min(pvals)` grabs the smallest of the 4 p-values. After the loop, `mean(p_one < 0.05)` averages `TRUE` (1) and `FALSE` (0) into the share of false alarms.

```r
# Compare 1 fixed outcome against the lowest p-value of 4 independent outcomes
set.seed(104)
trt <- rep(0:1, each = 60)
p_one <- numeric(1000)
p_best4 <- numeric(1000)
for (i in 1:1000) {
  pvals <- numeric(4)
  for (j in 1:4) {
    y <- rnorm(120)
    pvals[j] <- t.test(y[trt == 1], y[trt == 0])$p.value
  }
  p_one[i] <- pvals[1]
  p_best4[i] <- min(pvals)
}
round(c(one_fixed = mean(p_one < 0.05), best_of_4 = mean(p_best4 < 0.05)), 3)
#> one_fixed best_of_4
#>     0.047     0.182
```

Look at those two simulated rates out of 1,000 null trials:

- `one_fixed` is `0.047` (`4.7%`), right around the honest `5%` target because we stuck to the first reading.
- `best_of_4` is `0.182` (`18.2%`), matching our `1 - 0.95^4 = 18.55%` calculation within normal simulation noise.

=== step === quiz
## Predict the Jump at Six Checks

Suppose a transit analyst collects **6 completely unrelated** bus readings under zero true effect and checks all 6 at `alpha = 0.05`. What will the line below print?

::predict {"correct":2, "gate":true, "code":"round(1 - 0.95^6, 3)", "ok":"Right. All 6 tests stay quiet 0.95^6 = 0.735 of the time, so at least one flashes a false alarm 1 - 0.735 = 0.265 (26.5%) of the time.", "no":"Remember: 0.95^6 is the chance all 6 tests stay quiet. Subtract it from 1 to get the chance of at least one false alarm, which is slightly below 6 times 0.05."}
- 0.050
- 0.265
- 0.300
- 0.735
::hint Compute the chance that all 6 tests stay quiet first: multiply 0.95 by itself 6 times.
::hint `0.95^6` is about `0.735`. Subtract that from `1` to get the false-alarm probability.

=== step === concept
## Why Correlated Outcomes Inflate Less

Real bus readings rarely move independently. An older, rattling bus tends to be louder in rush hour, louder while idling, and less comfortable in both morning and evening surveys.

Statisticians measure how tightly two readings move together with **correlation**, written as `r`.

If all 4 readings were identical copies (`r = 1`), checking all 4 would be just 1 unique test, keeping false alarms at `5%`. Completely unrelated readings (`r = 0`) hit the `18.55%` ceiling. **Correlated outcomes** sit in between because shared noise reduces the number of fresh chances to misfire.

The diagram below compares our earlier 4-outcome independent simulation (`r = 0`, `18.2%`), a middle case we will simulate next (`r = 0.7`, `12.7%`), and identical copies (`r = 1`, `5.0%`):

<img src="www/lesson-diagrams/Writing-Down-the-Analysis-Before-the-Data/correlated-outcomes.svg" alt="Three panels showing four separate circles for unrelated readings with 18.2 percent false alarms in simulation, four overlapping circles for correlation 0.7 with 12.7 percent, and four concentric rings for identical copies with 5.0 percent exact" class="lesson-diagram">

=== step === concept
## Simulating Correlated Bus Readings in R

Let's test `r = 0.7` across 1,000 null bus trials. Before the loop, `logical(1000)` creates 1,000 `FALSE` placeholders to track whether each trial flashed at least one false alarm.

Inside each trial, we build each reading with `sqrt(0.7) * shared + sqrt(0.3) * rnorm(120)`: taking square roots means two noisy readings each draw `70%` of their variance from `shared` and `30%` from independent noise, keeping total variance at `0.7 + 0.3 = 1` and giving pairwise correlation `r = 0.7`.

Here `any(p_cor < 0.05)` checks whether at least one p-value falls below `0.05`, giving the exact same `TRUE`/`FALSE` flag as `min(p_cor) < 0.05`.

```r
# Simulate 4 correlated outcomes (r = 0.7) under zero true effect
set.seed(208)
trt <- rep(0:1, each = 60)
hit_corr <- logical(1000)
for (i in 1:1000) {
  shared <- rnorm(120)
  p_cor <- numeric(4)
  for (j in 1:4) {
    yc <- sqrt(0.7) * shared + sqrt(0.3) * rnorm(120)
    p_cor[j] <- t.test(yc[trt == 1], yc[trt == 0])$p.value
  }
  hit_corr[i] <- any(p_cor < 0.05)
}
round(c(corr_0.7 = mean(hit_corr), indep_ceiling = 1 - 0.95^4), 3)
#>      corr_0.7 indep_ceiling
#>         0.127         0.185
```

- `corr_0.7` drops to `0.127` (`12.7%`), clearly lower than the independent result (`0.182` from our 4-outcome independent simulation earlier), yet still more than double the honest `5%` rate.
- `indep_ceiling` is `0.185` (exact `0.1855`, rounded to 3 decimals).

=== step === tryit
## Run the Best-of-Four Check Yourself

Before adding two more analyst choices, lock in the independent best-of-four simulation yourself.

Fill in the two `____` blanks below to run 500 null bus trials with 4 independent readings:

1. Store the smallest p-value from `pvals` inside `p_min[i]` using `min()`.
2. Store the share of trials where `p_min` falls below `0.05` inside `fp_rate` using `mean()`.

```r
# Simulate 500 null bus trials with 4 independent noise readings
set.seed(305)
trt <- rep(0:1, each = 60)
sims <- 500
p_min <- numeric(sims)
for (i in 1:sims) {
  pvals <- numeric(4)
  for (j in 1:4) {
    y <- rnorm(120)
    pvals[j] <- t.test(y[trt == 1], y[trt == 0])$p.value
  }
  p_min[i] <- ____
}
fp_rate <- ____
round(fp_rate, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_min|fp_rate)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_min[ \\t]*[[][^\\]\\n]+[\\]][ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_min[ \\t]*[[][^\\]\\n]+[\\]][ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:fp_rate[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_min\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_min[ \\t]*(?:<-|=)(?![=])))(?=(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[{](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[{](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[}](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*p_min[ \\t]*[[][ \\t]*i[ \\t]*[\\]][ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?min[ \\t]*[(][ \\t]*pvals(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])\\s*[)]|(?:(?:base::)?min[ \\t]*[(][ \\t]*pvals(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[}](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*fp_rate[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min))\\s*[)]|(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min))\\s*[)]|(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:sims|500|length[ \\t]*[(][ \\t]*p_min[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min))\\s*[)]|(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min))\\s*[)]|(?:(?:p_min\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_min)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:sims|500|length[ \\t]*[(][ \\t]*p_min[ \\t]*[)]))))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*(?:#[^\\n]*)?$)[\\s\\S]*$", "gate":true, "ok":"Nice work. Running your code prints 0.18 (18.0%), right beside the 18.55% theoretical rate for 4 independent null tests.", "no":"Check both blanks: assign min(pvals) to p_min[i], then assign mean of the logical check comparing p_min below 0.05 to fp_rate."}
::hint Use `min(pvals)` for the first blank so `p_min[i]` keeps only the lowest p-value from that trial.
::hint In R, `mean(x < 0.05)` averages `TRUE` (1) and `FALSE` (0) values into a proportion.
::solution
```r
# Simulate 500 null bus trials with 4 independent noise readings
set.seed(305)
trt <- rep(0:1, each = 60)
sims <- 500
p_min <- numeric(sims)
for (i in 1:sims) {
  pvals <- numeric(4)
  for (j in 1:4) {
    y <- rnorm(120)
    pvals[j] <- t.test(y[trt == 1], y[trt == 0])$p.value
  }
  p_min[i] <- min(pvals)
}
fp_rate <- mean(p_min < 0.05)
round(fp_rate, 3)
```

=== step === quiz
## Estimate the Five-Outcome Ceiling

Suppose an agency tracks **5 completely unrelated** noise and comfort metrics on the same null bus trial (`alpha = 0.05`). Move the slider to estimate the percent of trials with at least one false alarm.

::slider-guess {"gate":true, "min":5, "max":35, "step":0.5, "start":10, "answer":22.6, "tol":1.5, "label":"Estimated false-alarm rate for 5 unrelated tests (%)", "unit":"%", "ok":"Spot on. The exact ceiling is 1 - 0.95^5 = 0.2262, or 22.6%, slightly below the naive guess of 25%.", "no":"Use the same pattern from 2 tests (9.8%) and 4 tests (18.55%): compute 1 minus 0.95 raised to the 5th power, then convert to a percent."}
::hint Each extra unrelated test adds roughly 4 percentage points here, though a bit less each time because two tests can both fire on the same trial.
::hint `0.95^5` is about `0.774`. Subtract that from `1` and multiply by `100`.

=== step === concept
## Second Choice: Toggling an Outlier Filter

Multiple outcomes were our first source of flexibility. A second common choice is toggling an outlier filter after seeing the numbers, such as deciding whether to drop an unusually loud or quiet bus.

Look at 6 sample rush-hour readings in decibels: `68, 69, 70, 70, 71, 86`. The rule `abs(rush_db - mean(rush_db)) <= 2 * sd(rush_db)` uses `abs()` (distance from zero, dropping any minus sign) to return `TRUE` for typical buses and `FALSE` for readings more than 2 standard deviations from the mean:

```r
# Check which of 6 bus readings stay within 2 standard deviations of the mean
rush_db <- c(68, 69, 70, 70, 71, 86)
keep <- abs(rush_db - mean(rush_db)) <= 2 * sd(rush_db)
round(c(mean = mean(rush_db), sd = sd(rush_db), z_86 = (86 - mean(rush_db)) / sd(rush_db)), 2)
#>  mean    sd  z_86
#> 72.33  6.77  2.02
keep
#> [1]  TRUE  TRUE  TRUE  TRUE  TRUE FALSE
```

`86` dB sits `2.02` standard deviations above the mean (`72.33`), so `keep` marks it `FALSE`.

=== step === concept
## Simulating the Outlier Toggle in R

Even in plain normal noise, roughly `5%` of buses naturally fall past 2 standard deviations from the mean. Let's simulate 1,000 null bus trials to compare three habits: always keeping all buses, always trimming past 2 SD, or toggling between them.

Inside the loop, `keep & trt == 1` picks buses that both pass the 2-SD filter and received new tiles. After the loop, `pmin(p_all, p_trim)` compares both p-values in each trial and keeps the smaller one.

```r
# Always keep all vs always trim 2 SD vs pick whichever p-value is smaller
set.seed(404)
trt <- rep(0:1, each = 60)
sims <- 1000
p_all <- numeric(sims)
p_trim <- numeric(sims)
for (i in 1:sims) {
  y <- rnorm(120)
  keep <- abs(y - mean(y)) <= 2 * sd(y)
  p_all[i] <- t.test(y[trt == 1], y[trt == 0])$p.value
  p_trim[i] <- t.test(y[keep & trt == 1], y[keep & trt == 0])$p.value
}
p_pick <- pmin(p_all, p_trim)
round(c(all = mean(p_all < 0.05), trim = mean(p_trim < 0.05), toggle = mean(p_pick < 0.05)), 3)
#>    all   trim toggle
#>  0.053  0.055  0.078
```

- `all` (`0.053`) and `trim` (`0.055`) both stay right near `5%` within normal simulation noise.
- `toggle` jumps to `0.078` (`7.8%`). It stays below two unrelated tests (`9.75%`) because `all` and `trim` analyze almost the same buses.
- **The 2-SD rule itself is not the problem.** What breaks the `5%` guarantee is trying both and picking the smaller p-value.

=== step === concept
## Third Choice: Toggling a Baseline Covariate

A third everyday choice is whether to adjust for a baseline covariate (last month's pre-trial noise score, `pre`). Both models are completely valid statistics tools: `lm(y ~ trt)` (unadjusted) and `lm(y ~ trt + pre)` (adjusted for baseline noise).

To pull the p-value for the tile effect out of `lm()`, we fit the model and index `summary(fit)$coefficients[2, 4]`. `coefficients` is the summary table, row `2` is the `trt` slope (row `1` is the intercept), and column `4` is its p-value.

Let's simulate 800 null trials where `pre` correlates strongly with post-trial noise (`r = 0.75`), again with zero true effect from the tiles.

Notice we write `0.75 * pre + sqrt(1 - 0.75^2) * rnorm(120)` without a square root on `0.75`: here we correlate `y` directly with `pre` itself at `r = 0.75`, leaving `1 - 0.75^2` of independent variance, unlike earlier when two noisy readings each took `sqrt(0.7)` of a shared factor.

```r
# Always unadjusted vs always adjusted vs pick whichever p-value is smaller
set.seed(522)
trt <- rep(0:1, each = 60)
sims <- 800
p_unadj <- numeric(sims)
p_adj <- numeric(sims)
for (i in 1:sims) {
  pre <- rnorm(120)
  y <- 0.75 * pre + sqrt(1 - 0.75^2) * rnorm(120)
  p_unadj[i] <- summary(lm(y ~ trt))$coefficients[2, 4]
  p_adj[i] <- summary(lm(y ~ trt + pre))$coefficients[2, 4]
}
p_pick <- pmin(p_unadj, p_adj)
round(c(unadj = mean(p_unadj < 0.05), adj = mean(p_adj < 0.05), toggle = mean(p_pick < 0.05)), 3)
#>  unadj    adj toggle
#>  0.049  0.041  0.081
```

- `unadj` (`0.049`) and `adj` (`0.041`) stay within normal simulation noise of `5%` (`800` trials has roughly `0.8` percentage points of random wobble).
- `toggle` climbs to `0.081` (`8.1%`). Adjusting for baseline noise is great practice for sharpening precision, as long as you commit to it *before* looking at the outcome p-values.

=== step === quiz
## What Actually Broke the 5% Guarantee?

Look back at the two simulations you just ran:

- Outlier check: `all = 5.3%`, `trim = 5.5%`, `toggle = 7.8%`.
- Covariate check: `unadj = 4.9%`, `adj = 4.1%`, `toggle = 8.1%`.

Which statement explains why the false-alarm rate jumped from about `5%` to `8%`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. Both single rules stayed near 5% on their own; picking whichever rule produced the lower p-value after the data arrived is what pushed the rate up to 8%.", "no":"Look at the printed rates for all, trim, unadj, and adj. Each single pre-committed rule stayed near 5% on its own."}
- Trimming buses beyond 2 standard deviations always inflates false alarms, even when chosen before the trial.
- Adjusting for a baseline score in `lm(y ~ trt + pre)` always inflates false alarms, even when chosen before the trial.
- Running both options and keeping whichever p-value comes out smaller inflates false alarms.
- Running 800 simulations instead of 1,000 causes false alarms to double automatically.
::hint Compare `all` vs `trim` alone in the outlier block, and `unadj` vs `adj` alone in the covariate block.
::hint Ask which column in each simulation actually jumped well above `0.05`.

=== step === concept
## Stacking All Three Choices: 16 Paths

The two toggles alone looked modest, and four outcomes already pushed near `18%`. What happens when an analyst can adjust all three choices together on one bus trial: `4` independent noise readings (each with its own `pre` baseline, `r = 0.70`), `2` outlier rules (keep all vs 2-SD trim), and `2` model formulas (unadjusted vs `+ pre`)?

Multiply those choices together: `4 * 2 * 2 = 16` reasonable paths on one dataset. The diagram below previews the two extremes from our 500-trial simulation on the next slide: `5.4%` for 1 locked path vs `37.6%` across all 16 paths.

<img src="www/lesson-diagrams/Writing-Down-the-Analysis-Before-the-Data/forking-paths.svg" alt="Top green lane showing one locked path with 5.4 percent false alarms in simulation, compared against a bottom amber branching tree of 4 outcomes times 2 trim rules times 2 formulas producing 37.6 percent false alarms" class="lesson-diagram">

Next, we will compare 5 strategies across 500 null trials (`out4_trim` and `out4_cov` are two separate 8-path alternatives, while `all_16` combines both):

- `locked_1`: 1 pre-committed adjusted outcome (1 path).
- `out_4`: best of 4 adjusted outcomes (4 paths).
- `out4_trim`: 4 adjusted outcomes with or without the 2-SD trim (8 paths).
- `out4_cov`: 4 untrimmed outcomes with or without `+ pre` (8 paths).
- `all_16`: all 4 outcomes x both trim rules x both formulas (16 paths).

=== step === concept
## Simulating All 16 Paths in R

Before the loop, `pf(f)` is a short helper for `summary(lm(f))$coefficients[2, 4]`, and `matrix(FALSE, 500, 5, dimnames = list(NULL, ...))` builds a table with 500 trial rows, 5 named strategy columns, and unnamed rows.

Inside each trial, `replicate(4, ...)` puts each outcome in a column, so `t()` transposes outcomes into rows of the 4-by-4 matrix `m` (columns = `unadj`, `adj`, `unadj_trim`, `adj_trim`).

Leaving the row slot blank in `m[, 2]` slices all 4 outcome rows of column 2, and `hit[i, ] <- c(...) < 0.05` stores a vectorized 5-value `TRUE`/`FALSE` check in row `i`. After the loop, `colMeans(hit)` turns each column into a false-alarm rate.

```r
# Stack 4 independent outcomes x 2 outlier rules x 2 formulas (16 paths)
set.seed(620)
trt <- rep(0:1, each = 60)
pf <- function(f) summary(lm(f))$coefficients[2, 4]
hit <- matrix(FALSE, 500, 5, dimnames = list(NULL, c("locked_1", "out_4", "out4_trim", "out4_cov", "all_16")))
for (i in 1:500) {
  m <- t(replicate(4, {
    pre <- rnorm(120)
    y <- 0.7 * pre + sqrt(1 - 0.7^2) * rnorm(120)
    k <- abs(y - mean(y)) <= 2 * sd(y)
    c(pf(y ~ trt), pf(y ~ trt + pre), pf(y[k] ~ trt[k]), pf(y[k] ~ trt[k] + pre[k]))
  }))
  hit[i, ] <- c(m[1, 2], min(m[, 2]), min(m[, c(2, 4)]), min(m[, 1:2]), min(m)) < 0.05
}
round(colMeans(hit), 3)
#>  locked_1     out_4 out4_trim  out4_cov    all_16
#>     0.054     0.184     0.238     0.288     0.376
```

Every extra choice compounds the damage on zero real effect:

- `locked_1` (`0.054`, `5.4%`): `m[1, 2]` locks one adjusted outcome and stays honest near `5%`.
- `out_4` (`0.184`, `18.4%`): `min(m[, 2])` peeks across 4 adjusted outcomes, which nearly quadruples the rate (matching `1 - 0.95^4 = 18.55%`).
- `out4_trim` (`0.238`, `23.8%`): `min(m[, c(2, 4)])` adds the 2-SD toggle to the 4 adjusted outcomes, nearly reaching 1 in 4 trials.
- `out4_cov` (`0.288`, `28.8%`): `min(m[, 1:2])` toggles the covariate across 4 untrimmed outcomes, nearing `29%`.
- `all_16` (`0.376`, `37.6%`): `min(m)` combines all three choices and hits nearly **38%**, more than 7 times the advertised `5%` risk.

=== step === widget
## Compare Every Strategy Side by Side

The chart below plots the exact simulated false-positive percentages from our 500 null bus trials (`locked_1` through `all_16`). Switch between `bar` and `line` to see how each step up in post-hoc flexibility climbs above `5%` (`4 + trim` and `4 + cov` are separate 8-path options; `All 16` combines both), or press Run to inspect the plotted code.

::widget chart-plotter {"data":[{"x":"1 locked","y":5.4},{"x":"4 outcomes","y":18.4},{"x":"4 + trim","y":23.8},{"x":"4 + cov","y":28.8},{"x":"All 16","y":37.6}],"geoms":["bar","line"],"x":"strategy","y":"fpr","code":{"bar":"ggplot(df, aes(factor(strategy, levels = strategy), fpr)) +\n  geom_col(fill = \"#1f7a55\") +\n  ylim(0, 42) +\n  labs(x = \"Analysis strategy\", y = \"False-positive rate (%)\")","line":"ggplot(df, aes(factor(strategy, levels = strategy), fpr, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.2) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  ylim(0, 42) +\n  labs(x = \"Analysis strategy\", y = \"False-positive rate (%)\")"}}

Notice how far `All 16` (`37.6%`) pulls away from `1 locked` (`5.4%`) without a single altered data point or deliberate lie.

=== step === quiz
## Spot the Hidden Flexibility

Select **all** practices that can inflate a `5%` test above its advertised false-positive rate when decided *after* peeking at the data.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Correct. Picking among extra outcomes, toggling an outlier rule, and swapping covariates after seeing results all add hidden chances to chase noise. Locking one model beforehand keeps the rate at 5%.", "no":"Look for choices left flexible until after the data arrive. One option locks a single decision before data collection starts."}
- Checking four noise or comfort scores and highlighting whichever one cleared `p < 0.05`.
- Running the test both with and without a 2-SD outlier filter, then reporting the smaller p-value.
- Committing to `lm(rush_db ~ trt + pre)` before collecting data and reporting only that model.
- Checking both `y ~ trt` and `y ~ trt + pre`, then picking whichever formula makes `trt` look stronger.
::hint Ask which choices give you extra chances to pick a lucky p-value after the numbers are on your screen.
::hint Three options involve deciding *after* peeking; one commits *before* collecting data.

=== step === concept
## Why Pre-Registration Fixes the Math

You do not need to guess perfectly in advance, and you do not have to throw away covariates or outlier rules. What restores honest math is a **pre-registered analysis plan** (also called a **pre-analysis plan**): writing down the single decision path *before* opening the outcome data.

<img src="www/lesson-diagrams/Writing-Down-the-Analysis-Before-the-Data/locked-vs-exploratory.webp" alt="One ribbed emerald floor tile locked inside a solid charcoal collar frame on the left, separated by a vertical dashed line from three unframed kraft tan tiles with ochre wave arcs on the right" data-caption="One emerald tile locked inside its frame marks the confirmatory test; separate tan tiles stay open exploratory clues for a later trial." class="lesson-intuition-img">

Locking that path collapses the 16-branch tree back to 1 draw, bringing your false-alarm rate back to `5%`. That single pre-committed test is called **confirmatory**.

Pre-registration does **not** ban curiosity. You are still free to inspect idle noise, passenger surveys, or alternate outlier filters afterward. You simply label those unplanned discoveries **exploratory**, telling readers they are clues for a fresh follow-up trial rather than settled proof.

=== step === tryit
## Verify Your Locked Plan Restores 5%

Prove the fix in the same 500-trial bus simulation world where flexible analysts hit `37.6%` false alarms. Complete the two `____` blanks below:

1. Fit the one pre-committed model `lm()` predicting `y` from `trt` and `pre`, keeping `trt` listed before `pre` so row `2` of `coefficients` stays the tile effect.
2. Compute `locked_fp`, the share of trials where `p_locked` falls below `0.05`.

```r
# Verify 1 pre-committed model restores about 5% false alarms
set.seed(718)
trt <- rep(0:1, each = 60)
sims <- 500
p_locked <- numeric(sims)
for (i in 1:sims) {
  pre <- rnorm(120)
  y <- 0.7 * pre + sqrt(1 - 0.7^2) * rnorm(120)
  fit <- ____
  p_locked[i] <- summary(fit)$coefficients[2, 4]
}
locked_fp <- ____
round(locked_fp, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit|p_locked|locked_fp)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_locked[ \\t]*[[][^\\]\\n]+[\\]][ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_locked[ \\t]*[[][^\\]\\n]+[\\]][ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:locked_fp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_locked\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_locked[ \\t]*(?:<-|=)(?![=])|p_locked[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*y\\s*~\\s*(?:1\\s*\\+\\s*)?pre\\s*\\+\\s*trt[\\s\\S]*coefficients[ \\t]*[[][ \\t]*2[ \\t]*,)(?![\\s\\S]*y\\s*~\\s*(?:1\\s*\\+\\s*)?trt\\s*\\+\\s*pre[\\s\\S]*coefficients[ \\t]*[[][ \\t]*3[ \\t]*,)(?=(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[{](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?y\\s*~\\s*(?:1\\s*\\+\\s*)?(?:trt\\s*\\+\\s*pre|pre\\s*\\+\\s*trt)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?y\\s*~\\s*(?:1\\s*\\+\\s*)?(?:trt\\s*\\+\\s*pre|pre\\s*\\+\\s*trt)[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*p_locked[ \\t]*[[][ \\t]*i[ \\t]*[\\]][ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*\\$[ \\t]*coefficients[ \\t]*[[][ \\t]*(?:2|3|\"trt\"|'trt')[ \\t]*,[ \\t]*4[ \\t]*[\\]])\\s*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*\\$[ \\t]*coefficients[ \\t]*[[][ \\t]*(?:2|3|\"trt\"|'trt')[ \\t]*,[ \\t]*4[ \\t]*[\\]]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*[}](?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*locked_fp[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked))\\s*[)]|(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked))\\s*[)]|(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:sims|500|length[ \\t]*[(][ \\t]*p_locked[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked))\\s*[)]|(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked))\\s*[)]|(?:(?:p_locked\\s*<=?\\s*(?:0?\\.050*|5e-0*2)|(?:0?\\.050*|5e-0*2)\\s*>=?\\s*p_locked)))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:sims|500|length[ \\t]*[(][ \\t]*p_locked[ \\t]*[)]))))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*(?:#[^\\n]*)?$)[\\s\\S]*$", "gate":true, "ok":"Verified. Running your code prints 0.044 (4.4%), right within normal simulation noise of the honest 5% false-alarm rate.", "no":"Check both blanks: fit lm with y predicted by trt plus pre (trt first so row 2 stays the tile effect), then assign locked_fp to the mean of p_locked below 0.05."}
::hint Use `lm(y ~ trt + pre)` for `fit` so baseline noise is included with `trt` as the first predictor.
::hint For `locked_fp`, take the `mean()` of the logical check testing whether `p_locked` is below `0.05`.
::solution
```r
# Verify 1 pre-committed model restores about 5% false alarms
set.seed(718)
trt <- rep(0:1, each = 60)
sims <- 500
p_locked <- numeric(sims)
for (i in 1:sims) {
  pre <- rnorm(120)
  y <- 0.7 * pre + sqrt(1 - 0.7^2) * rnorm(120)
  fit <- lm(y ~ trt + pre)
  p_locked[i] <- summary(fit)$coefficients[2, 4]
}
locked_fp <- mean(p_locked < 0.05)
round(locked_fp, 3)
```

=== step === concept
## The Five-Part Pre-Analysis Plan

A strong pre-analysis plan does not need to be long. One dated page covering five concrete items closes the main post-hoc loopholes for the commuter-bus trial:

| Plan item | What you lock before data arrive | Bus acoustic tile example |
|---|---|---|
| 1. Primary outcome | Exact metric, unit, and test cutoff | Rush-hour cabin noise in dB (`rush_db`), two-sided `alpha = 0.05` |
| 2. Sample and stopping rule | Exact sample size, zero peeking to stop early | 60 buses per arm (120 total); stop at end of week 4 |
| 3. Inclusion and outlier rule | Which observations stay or leave, fixed up front | Keep buses with 80%+ assigned shifts; drop only verified sensor failures |
| 4. Exact model formula | Test function, predictors, and covariates | `lm(rush_db ~ trt + pre_rush_db)`, read the `trt` p-value |
| 5. Labels and changes | Confirmatory vs exploratory split plus a log of any forced changes | The single test defined by items 1 to 4 is confirmatory; surveys and extra trims are exploratory |

Notice item 2 blocks peeking midway through week 2 and ending the pilot early the moment `p < 0.05`, a habit called **optional stopping** that acts like running extra tests all over again.

=== step === quiz
## Match Each Rule to What It Blocks

Match each part of the five-part pre-analysis plan to the post-hoc flexibility loophole it closes.

::match {"gate":true, "prompt":"Match each plan rule to the loophole it closes.", "pairs":[["Primary outcome","Switching from rush-hour dB to evening survey scores after seeing results"],["Sample and stopping rule","Ending the bus pilot early in week 2 as soon as p dips below 0.05"],["Inclusion and outlier rule","Deciding whether to drop noisy detour routes after checking both p-values"],["Exact model formula","Trying unadjusted and covariate models, then keeping the smaller p-value"]],"ok":"Every match is right. Each line of the plan closes one concrete branch of the forking-paths tree before any outcome data are seen.", "no":"Look at the verb in each loophole: switching metrics, ending early, dropping routes, or trying formulas. Match each to the plan part that fixes it ahead of time."}
::hint Match stopping early to the rule that fixes sample size and end date.
::hint Match dropping noisy routes to the inclusion and outlier rule.

=== step === concept
## Handling Surprises Without Cheating

Real-world pilots never run perfectly. Suppose 3 commuter buses lose their cabin microphones during week 2, so their noise readings vanish. You do not hide those missing buses or silently rewrite your plan.

<img src="www/lesson-diagrams/Writing-Down-the-Analysis-Before-the-Data/missing-tile-gap.webp" alt="Three ribbed bus floor tiles, two kraft tan and one emerald green, laid flush in an L-shape with charcoal sound waves, leaving the fourth slot empty inside a dashed ochre outline" data-caption="When sensors fail mid-trial, keep the missing slot visibly marked and log the change instead of quietly closing the gap." class="lesson-intuition-img">

Instead, you record every forced change in a **deviation log** containing three brief lines: what the original plan said, what changed and why (decided without peeking at treatment p-values whenever possible), and both results (original and updated) side by side if feasible.

That same honesty carries into your memo to transit leadership. Report the planned test as **confirmatory** ("Rush-hour cabin noise showed no reliable difference, `p = 0.41`"). Put surprises under **exploratory** ("An unplanned look at evening survey scores gave `p = 0.03`, worth testing in a fresh pilot before buying tiles for the whole fleet").

=== step === quiz
## Complete the Plan Distinction

Fill in the three blanks below to summarize how a transparent trial memo separates planned tests from unplanned checks.

::fill-blank {"gate":true, "prompt":"Report the one pre-committed test as ___, label unplanned follow-up checks as ___, and record any forced change in a ___ log.", "blanks":["confirmatory","exploratory","deviation"], "bank":["confirmatory","exploratory","deviation","random","retroactive","stopping"], "ok":"Exactly right. Confirmatory results test the locked plan honestly, exploratory results flag promising clues for a new trial, and the deviation log keeps forced changes transparent.", "no":"Check which label matches the pre-committed test, which matches unplanned follow-up checks, and which names the record of forced changes."}
::hint The pre-committed primary test confirms or rejects the original hypothesis.
::hint Unplanned checks explore new clues, and forced changes get logged as deviations.

=== step === concept
## Closing the Loop on the Bus Trial

::prose-only summarizes the answer to the opening question and recaps the honest trial workflow

Back to the transit agency's question from the opening slide: if you keep trying reasonable choices after seeing flat data, pure luck can hand you a false winner roughly **18% to 38%** of the time on a test advertised at `5%`, even when the acoustic tiles do nothing at all.

Writing down a five-part pre-analysis plan before the buses leave the depot fixes that trap. You freeze one primary outcome, one sample and stopping rule, one inclusion rule, and one model formula, keep extra checks clearly labeled as exploratory, and log any forced changes.

When the pilot actually fails to beat chance, a pre-committed plan saves the agency from wasting its retrofit budget on noise.

=== step === quiz
## Put the Trial Workflow in Order

Arrange the four steps of an honest bus acoustic-tile trial from first to last.

::reorder {"gate":true, "prompt":"Order the four steps from before the trial begins to the final memo.", "ok":"Clean order. Writing the plan before collecting data locks the math to 5%; collecting without early peeking prevents optional stopping; running the planned test once gives the confirmatory result; extra checks follow as exploratory.", "no":"Start with what must happen before buses are assigned, then data collection, then the single confirmatory test, and finally exploratory follow-ups."}
- Write down the 5-part analysis plan (primary outcome, n, inclusion rule, formula, labels).
- Assign 120 buses and collect the full 4-week dataset without peeking to stop early.
- Run the exact pre-committed model once and report it as the confirmatory result.
- Run extra metric or subgroup checks separately, label them exploratory, and include the deviation log in the report.
::hint The plan must exist before outcomes are observed or buses begin the pilot.
::hint Exploratory checks and deviation notes always come after running the locked confirmatory model.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Simmons, J. P., Nelson, L. D., and Simonsohn, U. (2011). [False-Positive Psychology: Undisclosed Flexibility in Data Collection and Analysis Allows Presenting Anything as Significant](https://doi.org/10.1177/0956797611417632). Psychological Science, 22(11), 1359 to 1366.
- Gelman, A., and Loken, E. (2013). [The Garden of Forking Paths: Why Multiple Comparisons Can Be a Problem](https://stat.columbia.edu/~gelman/research/unpublished/forking.pdf). Columbia University manuscript.
- Wicherts, J. M., et al. (2016). [Degrees of Freedom in Planning, Running, Analyzing, and Reporting Psychological Studies: A Checklist to Avoid p-Hacking](https://doi.org/10.3389/fpsyg.2016.01832). Frontiers in Psychology, 7, 1832.
- Nosek, B. A., Ebersole, C. R., DeHaven, A. C., and Mellor, D. T. (2018). [The Preregistration Revolution](https://doi.org/10.1073/pnas.1708274114). Proceedings of the National Academy of Sciences, 115(11), 2600 to 2606.

=== step === complete
## Lesson Complete

You quantified how post-hoc flexibility across four outcomes, an outlier filter, and a baseline covariate pushes a `5%` test up to `37.6%` false alarms under zero real effect, and saw why correlated readings inflate less than independent ones (`12.7%` vs `18.2%`).

You also walked through and applied a five-part pre-analysis plan for the commuter-bus trial, verified by simulation that committing to one path restores the honest `5%` rate, and separated confirmatory tests from exploratory findings with a transparent deviation log.
