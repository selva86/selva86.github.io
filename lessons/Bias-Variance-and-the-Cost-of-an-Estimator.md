---
title: "Estimation and the Bootstrap Lesson 1: Estimator Bias, Variance, and MSE"
post_type: "LESSON"
curriculum_id: "4.20.1"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "1"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Maximum-Likelihood-from-the-Curve-Up.html"
course_prev: ""
catalog_blurb: "Why a biased estimator can beat an unbiased one on mean squared error."
description: "Compare variance estimators with divisors n - 1, n, and n + 1 by simulating bias, variance, and MSE in R, and see why n + 1 beats unbiased n - 1 on normal data."
keywords: "estimator bias, estimator variance, mean squared error, MSE, bias-variance tradeoff, sample variance divisor, n+1 variance estimator, R simulation"
---

=== step === cover
## Estimator Bias, Variance, and MSE
<img src="www/lesson-scenes/Bias-Variance-and-the-Cost-of-an-Estimator.svg" alt="Bench scale weighing a honey jar beside two smaller sample jars with different fill levels" class="lesson-scene-img">

You bottle small-batch honey targeting 250 grams per jar. Even if the average hits 250 grams, wide spread ruins the batch when jars run too light or too full.

Every hour you weigh just 5 jars to estimate the true batch **variance**. Two questions decide which formula you should trust:

- How far does the formula miss on average?
- How wildly does it jump from sample to sample?

You will simulate three competing variance divisors in R and discover which one actually gets closest to the truth.

=== step === concept
## One Five-Jar Sample, Three Divisors

Suppose one hourly check pulls five jars: `244`, `248`, `250`, `252`, and `256` grams. Their sample mean is `250`, so the deviations are `-6, -2, 0, 2, 6`.

Square those deviations and add them up: `36 + 4 + 0 + 4 + 36 = 80`. Every estimator below divides that same sum of squares (`sse`) by a different number `d`:

- `d = n - 1` (`4`): R's `var()` divisor, unbiased for the true variance.
- `d = n` (`5`): the plug-in divisor, matching the population variance formula.
- `d = n + 1` (`6`): divides by one more than the sample size.

Run all three formulas on this single batch in interactive R:

```r
# Compare three variance divisors on one five-jar honey batch
jars <- c(244, 248, 250, 252, 256)
n <- length(jars)
sse <- sum((jars - mean(jars))^2)
c(mean = mean(jars), sse = sse, d4 = sse / (n - 1), d5 = sse / n, d6 = sse / (n + 1))
#>      mean       sse        d4        d5        d6
#> 250.00000  80.00000  20.00000  16.00000  13.33333
```

From the exact same five jars, `d = 4` estimates variance as `20`, `d = 5` gives `16`, and `d = 6` gives `13.33`.

One sample cannot pick a winner. A lucky draw can flatter any divisor, so we repeat the five-jar draw 10,000 times.

=== step === widget
## Scoring an Estimator with MSE

Before running the honey-jar simulation, picture how repeated estimates miss any fixed target (using unitless target 0 here):

- **Bias**: the average estimate minus the true value.
- **Variance**: how widely estimates scatter around their own average (of the estimates themselves, not the jar weights).
- **Mean squared error (MSE)**: `bias^2 + variance`, the average squared miss from the truth.

Each red dot below is one estimate; the dashed line is **bias**, and the dot spread is **variance**.

::widget bias-variance-target {"bias":0,"variance":0.64}

Try three slider settings (the readout measures the 12 plotted dots directly, so its numbers sit close to, not exactly on, your sliders):

- Start at `bias = 0.00, variance = 0.64`: `bias^2 0.00 + variance 0.54 = MSE 0.54`.
- Slide to `bias = 0.40, variance = 0.30`: `bias^2 0.18 + variance 0.25 = MSE 0.43`.
- Slide to `bias = 0.80, variance = 0.10`: `bias^2 0.67 + variance 0.08 = MSE 0.75`.

A little bias lowered MSE from `0.54` to `0.43` because variance dropped faster than `bias^2` grew. Past that point, squared bias took over.

=== step === quiz
## Predict the Winner at n = 5

Suppose true jar weights follow a normal curve with mean `250` and variance `16` (`sd = 4`). You draw 10,000 five-jar batches and divide `sse` by `4`, `5`, or `6`.

::predict {"correct":3, "gate":true, "code":"sse <- replicate(10000, { x <- rnorm(5, 250, 4); sum((x - mean(x))^2) })\n# Compare MSE of sse/4, sse/5, and sse/6 against true_var = 16", "ok":"Yes! Bias adds a modest squared term while the larger divisor cuts variance sharply, letting d = 6 win on MSE.", "no":"Think about the target you just moved: can a small downward bias shrink spread enough to beat zero bias on MSE?"}
- d = 4 (n - 1), because it has zero bias
- d = 5 (n), because it divides by the sample size
- d = 6 (n + 1), because it trades bias for lower variance
::hint Zero bias makes bias^2 equal to 0, yet it does not control the estimator's variance.
::hint Remember how MSE slid from 0.54 down to 0.43 when spread shrank faster than bias squared grew.

=== step === concept
## Running 10,000 Five-Jar Batches

Let's simulate 10,000 five-jar batches (`n = 5`, `true_var = 16`). We use `mean((est - mean(est))^2)` instead of `var(est)` (dividing by `10,000`, not `9,999`) so `bias^2 + var` matches `mse` identically (up to rounding).

- `set.seed(101)`: reproducible randomness so your numbers match below.
- `sapply(c(4, 5, 6), function(d) ...)`: repeats the calculation for each divisor `d`.
- `colnames()`: labels columns.
- `round(..., 2)`: keeps 2 decimals.

```r
# Simulate 10,000 five-jar batches and score d = 4, 5, and 6
set.seed(101)
n <- 5
true_var <- 16
sse <- replicate(10000, {
  x <- rnorm(n, mean = 250, sd = sqrt(true_var))
  sum((x - mean(x))^2)
})

scores <- sapply(c(4, 5, 6), function(d) {
  est <- sse / d
  bias <- mean(est) - true_var
  var_est <- mean((est - mean(est))^2)
  c(avg = mean(est), bias = bias, bias2 = bias^2, var = var_est, mse = mean((est - true_var)^2))
})
colnames(scores) <- c("d=4 (n-1)", "d=5 (n)", "d=6 (n+1)")
round(scores, 2)
#>       d=4 (n-1) d=5 (n) d=6 (n+1)
#> avg       15.93   12.75     10.62
#> bias      -0.07   -3.25     -5.38
#> bias2      0.00   10.59     28.93
#> var      124.86   79.91     55.50
#> mse      124.87   90.50     84.42
```

Unbiased `d = 4` averages `15.93`, right beside `16`, yet carries an MSE of `124.87`. Plug-in `d = 5` averages `12.75` and cuts MSE to `90.50`.

Dividing by `d = 6` undershoots by `-5.38` on average (`avg 10.62`, `bias^2 = 28.93`). Even so, its variance plunges from `124.86` to `55.50`, dropping MSE to `84.42`.

=== step === concept
## Why Unbiased Estimates Miss So Far

Why does `d = 4` lose so badly on MSE when its average lands right on `16`? Look at the exact sampling densities for both estimators:

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/sampling-distributions-d4-d6.svg" alt="Exact sampling densities comparing d=4 and d=6 variance estimators for n=5 normal data with true variance 16" class="lesson-diagram">

Variance cannot drop below `0`, yet extreme jars push estimates past `32`. Because MSE squares every miss, an estimate of `46` (`30` above `16`) hurts nine times more than an estimate of `6` (`10` below `16`).

Dividing by `6` scales every guess down by `4/6` (two-thirds). That lowers the average to `10.7`, while cutting estimates above `32` from `9.2%` of batches down to just `1.7%`.

=== step === quiz
## Match Each Divisor to Its Tradeoff

Link each divisor to its simulated behavior across the 10,000 five-jar batches (true variance `16`).

::match {"gate":true, "prompt":"Match each divisor to its result at n = 5:", "pairs":[["d = n - 1 (4)","Zero bias, highest variance (MSE 124.87)"],["d = n (5)","Plug-in divisor, modest bias (MSE 90.50)"],["d = n + 1 (6)","Largest downward bias, lowest MSE (84.42)"]], "ok":"Exact match! Each step up from 4 to 6 adds downward bias while shrinking variance enough to lower MSE.", "no":"Compare the simulation rows again: d = 4 centers on 16, d = 5 sits in the middle, and d = 6 wins on MSE."}
::hint Check which divisor averages right next to 16 and which gives the smallest MSE row.

=== step === concept
## Sweeping the Divisor from 3 to 9

Bigger divisors do not keep winning forever. Let's sweep `d` from `3` to `9` on the same 10,000 five-jar batches; `t()` flips rows and columns so each divisor gets its own row:

```r
# Sweep divisor d from 3 to 9 on the same 10,000 simulated batches
set.seed(101)
n <- 5
true_var <- 16
sse <- replicate(10000, {
  x <- rnorm(n, mean = 250, sd = sqrt(true_var))
  sum((x - mean(x))^2)
})

ds <- 3:9
sweep <- t(sapply(ds, function(d) {
  est <- sse / d
  b <- mean(est) - true_var
  v <- mean((est - mean(est))^2)
  c(d = d, bias2 = b^2, var = v, mse = mean((est - true_var)^2))
}))
round(sweep, 2)
#>      d bias2    var    mse
#> [1,] 3 27.49 221.98 249.47
#> [2,] 4  0.00 124.86 124.87
#> [3,] 5 10.59  79.91  90.50
#> [4,] 6 28.93  55.50  84.42
#> [5,] 7 47.55  40.77  88.33
#> [6,] 8 64.54  31.22  95.76
#> [7,] 9 79.55  24.66 104.21
```

Stacking `bias^2` (ochre) beneath `var` (slate) makes the U-shape unmistakable:

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/divisor-tradeoff-n5.svg" alt="Stacked bar chart showing Bias squared plus Variance equals MSE across divisors 3 to 9 for n equal to 5, highlighting d=6 as lowest at 84.4" class="lesson-diagram">

From `d = 4` to `d = 6`, variance falls by `69.36` while `bias^2` climbs by only `28.93`. At `d = 7`, squared bias grows faster than variance shrinks, so MSE rises to `88.33`.

At `n = 5`, switching from `d = 4` to `d = 6` lowers MSE by `32.4%`.

=== step === tryit
## Try It: Compare Divisors at n = 10

At `n = 5`, `d = 6` beat `d = 4` by `32.4%` on MSE. Now simulate 10,000 ten-jar batches (`n = 10`, `true_var = 16`).

Compute the **MSE** for `d = 9`, `10`, and `11` using `sapply()` and `mean()` (or three separate `mean()` lines), and check which divisor wins.

```r
# Compare MSE for d = 9, 10, and 11 on 10,000 ten-jar batches
set.seed(101)
n <- 10
true_var <- 16
sse <- replicate(10000, {
  x <- rnorm(n, mean = 250, sd = 4)
  sum((x - mean(x))^2)
})
ds <- c(9, 10, 11)
# Compute the MSE for each divisor in ds below
```

::check {"regex":"(?:\\b(?:sapply|vapply|lapply|for|map_dbl)\\s*[(](?=[\\s\\S]*\\bsse\\s*/\\s*[A-Za-z.][\\w.]*)(?=[\\s\\S]*(?:\\bmean\\s*[(]\\s*[(]|\\bmean\\s*[(]\\s*[A-Za-z.][\\w.]*\\s*(?:\\^|\\*\\*)\\s*2))(?=[\\s\\S]*(?:-\\s*(?:true_var|16\\b)|(?:\\btrue_var\\b|\\b16\\b)\\s*-))(?=[\\s\\S]*(?:\\^|\\*\\*)\\s*2)|(?=[\\s\\S]*\\bmean\\s*[(]\\s*[(]\\s*(?:sse\\s*/\\s*9\\b\\s*-\\s*(?:true_var|16\\b)|(?:true_var|16\\b)\\s*-\\s*sse\\s*/\\s*9\\b)\\s*[)]\\s*(?:\\^|\\*\\*)\\s*2)(?=[\\s\\S]*\\bmean\\s*[(]\\s*[(]\\s*(?:sse\\s*/\\s*10\\b\\s*-\\s*(?:true_var|16\\b)|(?:true_var|16\\b)\\s*-\\s*sse\\s*/\\s*10\\b)\\s*[)]\\s*(?:\\^|\\*\\*)\\s*2)(?=[\\s\\S]*\\bmean\\s*[(]\\s*[(]\\s*(?:sse\\s*/\\s*11\\b\\s*-\\s*(?:true_var|16\\b)|(?:true_var|16\\b)\\s*-\\s*sse\\s*/\\s*11\\b)\\s*[)]\\s*(?:\\^|\\*\\*)\\s*2))", "gate":true, "ok":"Nice work! At n = 10, d = 11 (n + 1) wins again: MSE drops from 55.16 at d = 9 to 46.06 at d = 11.", "no":"Divide sse by each divisor in ds, subtract true_var, square the errors, and take the mean() across all 10,000 batches."}
::hint Inside sapply(ds, function(d) ...), each estimate vector is sse / d.
::hint Subtract true_var from sse / d, square the result, and wrap it in mean().
::solution
```r
# Compare variance divisors d = 9, 10, and 11 at n = 10
set.seed(101)
n <- 10
true_var <- 16
sse <- replicate(10000, {
  x <- rnorm(n, mean = 250, sd = 4)
  sum((x - mean(x))^2)
})
ds <- c(9, 10, 11)
mses <- sapply(ds, function(d) mean((sse / d - true_var)^2))
names(mses) <- c("d=9", "d=10", "d=11")
round(mses, 2)
#>   d=9  d=10  d=11
#> 55.16 47.65 46.06
```

=== step === quiz
## Estimate the Gain at n = 25

At `n = 5`, `d = n + 1` trimmed MSE by `32.4%`, and at `n = 10`, by `16.5%`. Now suppose you weigh `25` jars per batch instead.

::slider-guess {"gate":true, "min":0, "max":40, "step":1, "start":25, "answer":7, "tol":4, "label":"Roughly what percent lower is MSE at d = 26 than at d = 24?", "unit":"%", "ok":"Spot on! At n = 25, the theoretical gap shrinks to 2 / (n + 1) = 7.7%, and our simulation lands near 6.6%.", "no":"Look at how close 24 and 26 are relative to 4 and 6: the MSE advantage shrinks sharply as n grows."}
::hint At n = 5, 4 and 6 sit far apart proportionally. At n = 25, 24 and 26 differ by less than 10%.
::hint The exact normal-data MSE reduction from n - 1 to n + 1 is 2 / (n + 1).

=== step === concept
## Check the Gap at n = 25

Run the same 10,000-batch simulation at `n = 25` (`names()` labels each MSE) to verify that MSE drop in R:

```r
# Compare d = 24, 25, and 26 when each batch has 25 honey jars
set.seed(101)
n <- 25
true_var <- 16
sse25 <- replicate(10000, {
  x <- rnorm(n, mean = 250, sd = sqrt(true_var))
  sum((x - mean(x))^2)
})

ds25 <- c(24, 25, 26)
mse25 <- sapply(ds25, function(d) mean((sse25 / d - true_var)^2))
pct_drop <- round(100 * (mse25[1] - mse25[3]) / mse25[1], 1)
names(mse25) <- c("d=24", "d=25", "d=26")
round(mse25, 2)
#>  d=24  d=25  d=26
#> 20.77 19.65 19.39
pct_drop
#> [1] 6.6
```

At `n = 25`, MSE drops from `20.77` at `d = 24` to `19.65` at `d = 25` and `19.39` at `d = 26`, a `6.6%` reduction.

For normal data, `d = n + 1` always beats `d = n - 1` on MSE, shrinking it by exactly `2 / (n + 1)` in theory.

- At `n = 5`, `2 / 6` is `33.3%` (simulation: `32.4%`).
- At `n = 10`, `2 / 11` is `18.2%` (simulation: `16.5%`).
- At `n = 25`, `2 / 26` is `7.7%` (simulation: `6.6%`).

As samples grow large, the three divisors nearly agree. When samples are tiny, the divisor choice shifts error substantially.

=== step === quiz
## Lock In the Bias-Variance Rule

Fill the three blanks to capture the exact normal-data result.

::fill-blank {"gate":true, "prompt":"On normal data, dividing by ___ gives zero bias, while dividing by ___ minimizes MSE because it cuts ___ faster than squared bias grows.", "blanks":["n - 1","n + 1","variance"], "bank":["n - 1","n + 1","variance","n","sample size"], "ok":"Locked in! Zero bias comes from n - 1, while n + 1 shrinks variance enough to achieve the lowest MSE.", "no":"Check the sweep table: n - 1 zeros out bias, and n + 1 minimizes MSE by trimming variance."}
::hint Remember which divisor matches R's built-in var() function, and which has the shortest bar in the stacked bar chart.

=== step === quiz
## Check Your Reasoning

A teammate rejects `d = n + 1`, saying: "It underestimates variance on average, so it must be worse than `var()`." Which reply holds up?

::quiz {"correct":2, "gate":true, "retry":true, "no":"Look back at the sampling density and MSE bars: unbiasedness fixes only the average, not the size of extreme squared misses."}
- d = n + 1 is worse because zero bias guarantees the lowest MSE.
- d = n + 1 trims extreme high estimates enough that average squared error drops below var(). ::ok Right! Lower variance outweighs the downward bias, so d = n + 1 beats var() on MSE for normal data at every sample size.
- d = n + 1 only beats var() once the sample size exceeds 25.
::hint Remember our n = 5 and n = 10 results: did the gain from n + 1 get bigger or smaller when n grew?

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R stats::var() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html) - How R computes sample variance with divisor `n - 1`.
- [Penn State STAT 415: Introduction to Mathematical Statistics](https://online.stat.psu.edu/stat415/) - Point estimator bias, variance, and the MSE decomposition.
- [Mean squared error (Wikipedia)](https://en.wikipedia.org/wiki/Mean_squared_error) - Derivation showing why divisor `n + 1` minimizes variance MSE for normal data.
- [Bessel's correction (Wikipedia)](https://en.wikipedia.org/wiki/Bessel%27s_correction) - Why dividing by `n - 1` makes sample variance unbiased.

=== step === complete
## You Can Weigh Bias Against Variance

You simulated competing variance estimators (`d = n - 1`, `n`, and `n + 1`) across thousands of honey-jar batches and decomposed their error into `bias^2 + variance`.

You saw why unbiased `n - 1` can lose sharply on small normal samples, why `n + 1` minimizes MSE, and why that relative MSE reduction equals `2 / (n + 1)`, shrinking toward zero as `n` grows.

Next up in this course, you will derive where classic plug-in estimators come from by climbing a likelihood curve.
