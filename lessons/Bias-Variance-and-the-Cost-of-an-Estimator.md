---
title: "Estimation and the Bootstrap Lesson 1: Estimator Bias, Variance, and MSE"
description: "Learn how to compare competing estimators by bias, variance, and Mean Squared Error, and verify in R why a slightly biased variance divisor beats dividing by n - 1."
slug: "Bias-Variance-and-the-Cost-of-an-Estimator"
date: "2026-12-25"
curriculum_id: "4.20.1"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "1"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: ""
course_next: "Maximum-Likelihood-from-the-Curve-Up.html"
target_minutes: "12"
catalog_blurb: "Compare competing estimators by bias, variance, and total squared error."
---

=== step === cover
## Estimator Bias, Variance, and MSE

<img src="www/lesson-scenes/Bias-Variance-and-the-Cost-of-an-Estimator.webp" alt="A concentric calibration target comparing two sets of droplets: five amber droplets scattered widely around the center bullseye, and five emerald droplets clustered tightly slightly off-center with dashed lines pointing to the bullseye." class="lesson-scene-img">

A commercial greenhouse checks drip-irrigation emitters in small batches of 5 to monitor how consistently water flows. Across the whole production line, the true spread (variance) of flow rates is 4.

Two technicians estimate that spread from the exact same 5 readings. One uses the standard textbook rule that hits 4 on average. The other uses a slightly shrunk rule that consistently underestimates the true spread.

Yet across thousands of batches, the rule that aims low cuts total estimation error by a third.

How can an estimator that misses low on average still beat one that hits the mark on average?

=== step === concept
## One Batch Gives Only One Guess

Start with a single morning batch of `n = 5` emitter flow rates (in mL/min): `37.6, 39.2, 40.4, 41.0, 41.8`. Their average is `40.0`, and their squared gaps from `40.0` add up to `10.80`.

Below, R computes that sum of squared gaps (`ss1`) and divides it by three competing divisors: `4` (`n - 1`), `5` (`n`), and `6` (`n + 1`).

```r
# Compute three variance estimates from one batch of 5 drip emitters (mL/min)
batch1 <- c(37.6, 39.2, 40.4, 41.0, 41.8)
ss1 <- sum((batch1 - mean(batch1))^2)
c(mean = mean(batch1), ss = ss1, div_4 = ss1 / 4, div_5 = ss1 / 5, div_6 = ss1 / 6)
#>  mean    ss div_4 div_5 div_6
#> 40.00 10.80  2.70  2.16  1.80
```

On this single batch, dividing by 4 gives 2.70, by 5 gives 2.16, and by 6 gives 1.80. All three missed the true variance of 4, so one batch tells you almost nothing about which rule is better.

Keep two words distinct from here on:

- An **estimator** is the *rule* or formula you choose (for example, "divide the sum of squared gaps by `6`").
- An **estimate** is the single *number* that rule produces from one batch (here, `1.80`).

=== step === concept
## Repeat the Batch to See Each Rule's Habit

To judge an **estimator**, watch where its estimates land across thousands of fresh batches of `n = 5` emitters from the same production line (true variance = `4`). The diagram below draws the exact long-run curve for each divisor on one shared horizontal axis, assuming normally distributed flow rates.

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/bias-variance-distributions.svg" alt="Three aligned density curves for estimating variance with n = 5 and true variance 4: dividing by 4 centers on 4.00 with a wide tail, dividing by 5 centers on 3.20 with a tighter spread, and dividing by 6 centers on 2.67 with the tightest spread." class="lesson-diagram">

Compare each solid mean line against the dashed line at `True = 4`. That horizontal gap is **estimator bias**:

**Bias = E[estimator] - true value**

- Dividing by `4` (`n - 1`) averages `4.00`, so its bias is `4.00 - 4 = 0`. An estimator with zero bias is called **unbiased**.
- Dividing by `5` (`n`) averages `3.20`, so its bias is `3.20 - 4 = -0.80` (negative means it aims low on average).
- Dividing by `6` (`n + 1`) averages `2.67`, so its bias is `2.67 - 4 = -1.33`.

Notice something else in those three curves, though: as the center shifts left, the right tail pulls in sharply and the estimates bunch closer together.

=== step === quiz
## Check: Spot the Bias

Before measuring how tightly those estimates bunch up, check the sign and formula for estimator bias.

::fill-blank {"gate":true, "prompt":"An estimator whose long-run average is 2.67 when the true variance is 4 has a ___ bias, and its bias equals ___ minus 4.", "blanks":["negative","2.67"], "bank":["negative","positive","2.67","4","zero"], "ok":"Right. Bias is long-run average minus true value, so 2.67 - 4 = -1.33, a negative bias.", "no":"Remember the order: Bias = long-run average minus the true value. Since 2.67 is below 4, the difference is negative."}
::hint Subtract the true value (4) from the estimator's long-run average (2.67).

=== step === concept
## Spread Matters Too: Estimator Variance

Bias only checks where the estimates *center*. It says nothing about how wildly they bounce from one batch to the next.

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/same-center-different-spread.webp" alt="Two equal-width kraft-tan balance beams aligned on one dashed vertical centerline: the top beam holds four emerald droplets clustered tightly beside the center fulcrum, and the bottom beam holds four amber droplets paired far out at both ends." data-caption="Both sets balance on the exact same center, yet moving estimates farther outward inflates estimator variance dramatically." class="lesson-intuition-img">

Imagine two tiny toy rules estimating a true variance of `4`, each producing four equally likely outcomes:

- **Rule X:** `3, 3, 5, 5` (average `4`, so bias is `0`)
- **Rule Y:** `0, 0, 8, 8` (average `4`, so bias is `0`)

Both rules are unbiased, yet Rule Y swings four times farther from the truth on every single batch. We measure that bounce with **estimator variance**: the average squared distance of the estimates from *their own* long-run mean, written **Var(estimator) = E[(estimator - E[estimator])^2]**.

Run the code below to compare both rules. It uses `mean((x - mean(x))^2)` rather than `var(x)` because these four values stand for the entire toy population of equally likely batches, not a sample from a bigger list.

```r
# Compare bias and variance for two toy rules targeting true variance 4
true_var <- 4
rule_x <- c(3, 3, 5, 5)
rule_y <- c(0, 0, 8, 8)
c(
  x_bias = mean(rule_x) - true_var,
  x_var  = mean((rule_x - mean(rule_x))^2),
  y_bias = mean(rule_y) - true_var,
  y_var  = mean((rule_y - mean(rule_y))^2)
)
#> x_bias  x_var y_bias  y_var
#>      0      1      0     16
```

In the output, `x_var = 1` while `y_var = 16`, so Rule Y has **16 times** the estimator variance of Rule X even though both hit `4` on average.

=== step === quiz
## Check: Bias vs. Variance on Four Toy Batches

Keep true variance at `4`. Compare **Rule X** (`3, 3, 5, 5`) with a new **Rule Z** (`2.5, 2.5, 3.5, 3.5`), where all four outcomes are equally likely. Select every true statement.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exact. Rule X centers on 4 (bias 0), while Rule Z centers on 3 (bias -1) but stays much tighter around its own center (variance 0.25 vs 1).", "no":"Check center and spread separately. Rule Z averages 3, which is 1 below 4, so it is biased even though its four outcomes sit close together."}
- Rule X is unbiased because its average estimate is 4.
- Rule Z has zero bias because its four estimates sit close together.
- Rule Z has lower estimator variance because its estimates stay tighter around 3.
- Rule X has lower estimator variance than Rule Z.
::hint Bias compares the average estimate to 4. Variance measures spread around the rule's own average.

=== step === concept
## One Score for Total Error: MSE

Bias tracks drift and variance tracks bounce. Next, combine both into one score for total error.

Suppose **Rule A** targets `true_var = 4` with four equally likely outcomes (`1, 1, 5, 5`). Its misses are `-3, -3, +1, +1`; squaring gives `9, 9, 1, 1`, whose average is `5`.

Squaring each miss does two useful jobs at once:

- Misses above and below the true value cannot cancel each other out.
- Big misses cost far more than small misses (missing by `4` costs `16`, four times as much as missing by `2`).

That average squared miss gives us **Mean Squared Error (MSE)**: **MSE = E[(estimator - true)^2]**. Notice Rule A averages `3` (bias `-1`), with outcomes `2` units from `3`.

```r
# Check exact MSE = Bias^2 + Variance on a 4-batch toy rule (true = 4)
true_var <- 4
rule_a <- c(1, 1, 5, 5)
bias_a <- mean(rule_a) - true_var
var_a  <- mean((rule_a - mean(rule_a))^2)
mse_a  <- mean((rule_a - true_var)^2)
c(bias = bias_a, bias_sq = bias_a^2, variance = var_a, sum = bias_a^2 + var_a, mse = mse_a)
#>     bias  bias_sq variance      sum      mse
#>       -1        1        4        5        5
```

In the output, `bias_sq` (`1`) plus `variance` (`4`) equals `sum` (`5`), matching `mse` (`5`) exactly. That equality is not a coincidence. For *every* estimator, total squared error splits cleanly into two parts:

**MSE = Bias^2 + Variance**

Click Continue to see why that split holds for every estimator.

=== step === concept
## Why MSE Always Splits Into Bias^2 + Variance

Write `est` as shorthand for `estimator`. Start with the error `est - true`, then subtract and add `E[est]` so its value stays unchanged: `(est - E[est]) + (E[est] - true)`.

Now square that sum using `(a + b)^2 = a^2 + 2ab + b^2` and take the expectation `E[...]` across all batches. Three averaged pieces appear:

- `E[(est - E[est])^2]` is **Variance**.
- `E[2 * (est - E[est]) * (E[est] - true)]` is the averaged **middle cross-term**.
- `E[(E[est] - true)^2]` equals `(E[est] - true)^2`, which is **Bias^2** (constant across batches, so its average equals itself).

Because `E[est] - true` does not change from batch to batch, both `2` and `E[est] - true` pull outside `E[...]`. What remains inside is `est - E[est]`, which always averages to `0`, so the entire cross-term vanishes.

=== step === concept
## Checking the Vanishing Cross-Term on Rule A

Check that vanishing cross-term directly on Rule A's four equally likely outcomes (`1, 1, 5, 5`), where `E[est] = 3` and `true = 4` (so `E[est] - true = -1`):

| Outcome `est` | Deviation `est - E[est]` | Bias `E[est] - true` | Cross-term `2 * dev * bias` |
|---|---|---|---|
| `1` | `-2` | `-1` | `2 * (-2) * (-1) = +4` |
| `1` | `-2` | `-1` | `2 * (-2) * (-1) = +4` |
| `5` | `+2` | `-1` | `2 * (+2) * (-1) = -4` |
| `5` | `+2` | `-1` | `2 * (+2) * (-1) = -4` |

Those four products (`+4, +4, -4, -4`) average to `0`, leaving **MSE = Bias^2 + Variance** every single time.

=== step === quiz
## Check: Compute Total MSE

Predict what this short R snippet prints when `ests` holds four equally likely estimates and the true value is `4`.

::predict {"correct":2, "gate":true, "code":"ests <- c(2, 2, 4, 4); tv <- 4; c(bias2 = (mean(ests) - tv)^2, var = mean((ests - mean(ests))^2), mse = mean((ests - tv)^2))", "ok":"Spot on. The average estimate is 3, so bias is -1 (bias2 = 1). Each value is 1 unit from 3 (var = 1). Total MSE = 1 + 1 = 2.", "no":"First find the mean of c(2, 2, 4, 4), which is 3. Then compare each value to 3 for variance, and compare 3 to 4 for bias."}
- bias2 = 0, var = 2, mse = 2
- bias2 = 1, var = 1, mse = 2
- bias2 = 1, var = 2, mse = 3
::hint Compute mean(ests) first, then subtract tv = 4 for bias and subtract mean(ests) for variance.

=== step === concept
## How a Small Bias Can Buy a Lower MSE

Here is the mechanism behind the greenhouse puzzle. Shortly, you will see that dividing by `6` applies this exact scaling trick.

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/shrinkage-squeezes-spread.webp" alt="Two parallel kraft-tan rails attached to a left vertical anchor post, with a vertical dashed target line near the middle. Four widely spaced amber droplets centered on the target line connect via dashed charcoal arrows down to four closer-bunched emerald droplets shifted slightly left toward the post." data-caption="Pulling every estimate toward zero shifts the center only slightly left while squeezing the overall spread sharply tighter." class="lesson-intuition-img">

Suppose you start with an unbiased estimator `U` of `true_var = 4` whose variance is `8.00`, giving `MSE = 0 + 8.00 = 8.00`. (You will confirm in R shortly that `var()` on `n = 5` normally distributed batches has variance about `8.00`.)

Multiply every estimate from `U` by a constant factor `c` below `1`, such as `c = 0.80`. Its average drops from `4.00` to `3.20`, adding a bias of `-0.80`.

- **Bias penalty (added):** squaring the bias `(-0.80)^2` adds only `+0.64` to `Bias^2`.
- **Variance drop (multiplied):** because variance averages squared distances, scaling estimates by `c = 0.80` multiplies variance by `c^2 = 0.64` (coincidentally the same number here), cutting it from `8.00` to `5.12`, a drop of `2.88`.

When `c` is just below `1`, the bias is tiny, so squaring it adds little penalty while multiplying a large variance by `c^2` cuts MSE fast. Shrink too far, though (like `c = 0.00`, always guessing `0`), and `Bias^2` explodes to `(0 - 4)^2 = 16.00`:

| Factor `c` | `Bias^2` | Variance | Total MSE |
|---|---|---|---|
| `1.00` | `0.00` | `8.00` | `8.00` |
| `0.80` | `0.64` | `5.12` | `5.76` |
| `0.00` | `16.00` | `0.00` | `16.00` |

=== step === concept
## Comparing Four Shrinkage Factors Side by Side

Now compare four factors at once: `c = 1.00`, `0.80`, `2/3` (which we will soon tie to dividing by `6`), and `0.00`.

In the chart below, compare the amber (`Bias^2`) and blue (`Variance`) bar segments for each factor and spot the shortest total bar at `c = 2/3`.

<img src="www/lesson-diagrams/Bias-Variance-and-the-Cost-of-an-Estimator/mse-decomposition-stack.svg" alt="Stacked horizontal bars showing squared bias in amber and variance in blue when multiplying an unbiased estimator of true variance 4 and variance 8 by factor c: c = 1.00 gives MSE 8.00, c = 0.80 gives 5.76, c = 2/3 gives the lowest MSE at 5.33, and c = 0.00 jumps to MSE 16.00." class="lesson-diagram">

Multiplying an unbiased estimator by `c` gives mean `c * true_var`, so its bias is `c * true_var - true_var = (c - 1) * true_var`.

```r
# Compute exact Bias^2, Variance, and MSE after multiplying unbiased U by c
true_var <- 4
var_u <- 8
c_vals <- c(1, 0.8, 2/3, 0)
bias_sq <- ((c_vals - 1) * true_var)^2
new_var <- (c_vals^2) * var_u
round(data.frame(c = c_vals, bias_sq = bias_sq, variance = new_var, mse = bias_sq + new_var), 2)
#>      c bias_sq variance   mse
#> 1 1.00    0.00     8.00  8.00
#> 2 0.80    0.64     5.12  5.76
#> 3 0.67    1.78     3.56  5.33
#> 4 0.00   16.00     0.00 16.00
```

At `c = 2/3` (`0.67` rounded), exact fractions give `16/9 + 32/9 = 48/9 = 5.33`: one-third lower MSE than leaving `U` unbiased at `8.00` (while `c = 0.80` lands at `5.76`).

=== step === quiz
## Check: Match Each Term to Its Role

Pair each concept on the left with its matching definition on the right.

::match {"gate":true, "prompt":"Match each estimator term to what it measures or does.", "pairs":[["Estimator bias","Average estimate minus the true value"],["Estimator variance","Spread of estimates around their own average"],["Mean Squared Error","Squared bias plus estimator variance"],["Shrinking slightly below 1","Adds some bias while cutting variance faster"]], "ok":"All four matched cleanly. Keeping center, spread, total error, and shrinkage separate makes estimator comparisons effortless.", "no":"Look closely at what each phrase compares against: bias compares to the true value, while variance compares to the average of the estimator itself."}
::hint Remember MSE combines the squared version of bias with variance.

=== step === concept
## Connect Scaling to the Variance Divisor

That shrinking trick is *exactly* what changing the variance divisor does. Let `ss` stand for the sum of squared gaps from the batch mean, `sum((x - mean(x))^2)`.

R's built-in `var(x)` computes `ss / (n - 1)`, which is unbiased for the true variance. Dividing `ss` by any other divisor `d` is the exact same thing as multiplying `var(x)` by `c = (n - 1) / d`:

| Divisor `d` (for `n = 5`) | Factor `c = (n - 1) / d` | What it does to `var(x)` |
|---|---|---|
| `n - 1 = 4` | `4 / 4 = 1.00` | Leaves `var(x)` unchanged (unbiased) |
| `n = 5` | `4 / 5 = 0.80` | Shrinks every estimate to 80% |
| `n + 1 = 6` | `4 / 6 = 2/3` | Shrinks every estimate to two-thirds |

Verify that equivalence on our original batch of 5 emitters:

```r
# Confirm dividing by 5 or 6 rescales R's var() by (n - 1) / d
batch1 <- c(37.6, 39.2, 40.4, 41.0, 41.8)
n1 <- length(batch1)
ss1 <- sum((batch1 - mean(batch1))^2)
c(
  direct_5 = ss1 / 5,
  scaled_5 = ((n1 - 1) / 5) * var(batch1),
  direct_6 = ss1 / 6,
  scaled_6 = ((n1 - 1) / 6) * var(batch1)
)
#> direct_5 scaled_5 direct_6 scaled_6
#>     2.16     2.16     1.80     1.80
```

In the output, both formulas give `2.16` when dividing by `5` and `1.80` when dividing by `6`. Because `ss / 6` equals `(2/3) * var(batch1)`, the greenhouse's second technician was secretly applying the `c = 2/3` shrinkage factor from the R output two slides back, which cut MSE by a third (from `8.00` to `5.33`)!

=== step === concept
## Simulate 20,000 Batches in R

Let's test all three divisors on fresh simulated batches in R. This **Monte Carlo simulation** draws `20,000` independent batches of `n = 5` emitters from a normal population with mean `40` mL/min and variance `4` (`sd = 2`), and records each rule's estimate on every batch.

Three quick R helpers keep the simulation tidy:

- `set.seed(2026)` locks the random draws so your results match ours digit for digit.
- `numeric(reps)` pre-allocates a numeric vector of `20,000` zeros ready to fill inside the loop.
- `rnorm(n, mean = 40, sd = sqrt(true_var))` draws `n` random values from a normal curve with that mean and standard deviation.

```r
# Simulate 20,000 batches of n = 5 emitters (true mean 40, true variance 4)
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
est_nm1 <- numeric(reps)
est_n   <- numeric(reps)
est_np1 <- numeric(reps)

for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  ss <- sum((batch - mean(batch))^2)
  est_nm1[i] <- ss / (n - 1)
  est_n[i]   <- ss / n
  est_np1[i] <- ss / (n + 1)
}
round(c(nm1 = mean(est_nm1), n = mean(est_n), np1 = mean(est_np1)), 3)
#>   nm1     n   np1
#> 4.010 3.208 2.673
```

Across `20,000` batches, dividing by `n - 1` lands right on `4.010` (within sampling noise of `4.000`), dividing by `n` averages `3.208` (near Slide 3's exact `3.20`), and dividing by `n + 1` averages `2.673` (near `2.67`).

=== step === tryit
## Your Turn: Measure Bias and MSE for Dividing by n

The starter code below simulates `20,000` estimates using the divisor `n` (`5`) and stores them in `est_n`. Replace the two `____` blanks using `mean()`, `est_n`, and `true_var`:

- Set `bias_n` to the simulated bias (average estimate minus the true variance).
- Set `mse_n` to the simulated MSE (average squared distance from each estimate in `est_n` to the true variance).

```r
# Compute simulated bias and MSE for dividing by n (5)
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
est_n <- numeric(reps)
for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  est_n[i] <- sum((batch - mean(batch))^2) / n
}
bias_n <- ____
mse_n  <- ____
c(bias = round(bias_n, 3), mse = round(mse_n, 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias_n[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bias_n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mse_n[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mse_n[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias_n[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*est_n[ \\t]*[)][ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:base::)?mean[ \\t]*[(][ \\t]*est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_n[ \\t]*[)]|20000))|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*est_n[ \\t]*[)][ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:base::)?mean[ \\t]*[(][ \\t]*est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_n[ \\t]*[)]|20000))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mse_n[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:true_var|4(?:\\.0*)?)[ \\t]*-[ \\t]*est_n)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:true_var|4(?:\\.0*)?)[ \\t]*-[ \\t]*est_n)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_n[ \\t]*[)]|20000))|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:true_var|4(?:\\.0*)?)[ \\t]*-[ \\t]*est_n)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_n[ \\t]*-[ \\t]*(?:true_var|4(?:\\.0*)?)|(?:true_var|4(?:\\.0*)?)[ \\t]*-[ \\t]*est_n)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_n[ \\t]*[)]|20000))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Dividing by n gave a bias of -0.792 and an MSE of 5.750, right next to the exact values -0.80 and 5.76.", "no":"Check both lines: bias_n subtracts true_var from the mean of est_n, and mse_n squares (est_n - true_var) inside mean()."}
::hint For bias_n, take mean() of est_n and subtract true_var.
::hint For mse_n, put parentheses around (est_n - true_var)^2 inside mean() so each error is squared before averaging.
::solution
```r
# Compute simulated bias and MSE for dividing by n (5)
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
est_n <- numeric(reps)
for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  est_n[i] <- sum((batch - mean(batch))^2) / n
}
bias_n <- mean(est_n) - true_var
mse_n  <- mean((est_n - true_var)^2)
c(bias = round(bias_n, 3), mse = round(mse_n, 3))
#>   bias    mse
#> -0.792  5.750
```

=== step === concept
## Verify MSE = Bias^2 + Variance in R

Now compute the full decomposition side by side for `n - 1` (`4`), `n` (`5`), and `n + 1` (`6`) in one clean loop. Here `seq_along(divs)` counts `1, 2, 3`, giving the row index for each divisor, and `sim_summary[k, 2:6]` fills row `k`, columns `2` through `6`.

```r
# Verify MSE = Bias^2 + Variance across divisors n - 1, n, and n + 1
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
ss_all <- numeric(reps)
for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  ss_all[i] <- sum((batch - mean(batch))^2)
}
divs <- c(4, 5, 6)
sim_summary <- data.frame(divisor = c("n - 1 (4)", "n (5)", "n + 1 (6)"),
                          bias = 0, bias_sq = 0, variance = 0, sum_check = 0, mse = 0)
for (k in seq_along(divs)) {
  est <- ss_all / divs[k]
  b <- mean(est) - true_var; v <- mean((est - mean(est))^2)
  sim_summary[k, 2:6] <- round(c(b, b^2, v, b^2 + v, mean((est - true_var)^2)), 3)
}
sim_summary
#>     divisor   bias bias_sq variance sum_check   mse
#> 1 n - 1 (4)  0.010   0.000    8.003     8.004 8.004
#> 2     n (5) -0.792   0.628    5.122     5.750 5.750
#> 3 n + 1 (6) -1.327   1.760    3.557     5.318 5.318
```

`sum_check` matches `mse` on every single row. (On rows 1 and 3, the printed `bias_sq` and `variance` look `0.001` shy of `sum_check` only because each column was rounded to three decimals after adding.) Using `mean((est - mean(est))^2)` instead of `var(est)` divides by `20,000` rather than `19,999`, so the decomposition holds *exactly* in your simulation.

Row 1's `variance = 8.003` also confirms the `8.00` baseline from earlier. Dividing by **n + 1 (6)** beats dividing by `n - 1` (`4`) easily: `5.318` vs `8.004`, cutting total squared error by one-third.

=== step === widget
## Explore the MSE Curve Across Divisors

The chart below plots the simulated MSE from those same `20,000` batches across six neighboring divisors, from `n - 2` (`3`) up to `n + 3` (`8`). Switch from `bar` to `line` or `point` to see the U-shape clearly, and click **Run** to render the live ggplot2 chart in R.

::widget chart-plotter {"data":[{"x":"n - 2","y":16.041},{"x":"n - 1","y":8.004},{"x":"n","y":5.75},{"x":"n + 1","y":5.318},{"x":"n + 2","y":5.533},{"x":"n + 3","y":5.981}],"geoms":["bar","line","point"],"x":"divisor","y":"mse","code":{"bar":"ggplot(divisor_mse_df, aes(factor(divisor, levels = divisor), mse)) + geom_col(fill = \"#1f7a55\") + labs(x = \"Divisor\", y = \"Simulated MSE\")","line":"ggplot(divisor_mse_df, aes(factor(divisor, levels = divisor), mse, group = 1)) + geom_line(color = \"#1f7a55\", linewidth = 1.1) + geom_point(color = \"#1f7a55\", size = 3) + labs(x = \"Divisor\", y = \"Simulated MSE\")","point":"ggplot(divisor_mse_df, aes(factor(divisor, levels = divisor), mse)) + geom_point(color = \"#1f7a55\", size = 3.5) + labs(x = \"Divisor\", y = \"Simulated MSE\")"}}

Going smaller than `n - 1` blows up variance and adds positive bias (`16.041` at `n - 2`). Going larger than `n + 1` shrinks variance only a tiny bit more while squared bias climbs back up (`5.533` at `n + 2`, then `5.981` at `n + 3`).

=== step === quiz
## Check: Pick the MSE-Minimizing Divisor

Based on the curve you just explored, pin down the winning divisor for our `n = 5` greenhouse batches.

::slider-guess {"gate":true, "min":2, "max":10, "step":1, "start":4, "answer":6, "tol":0, "label":"Which divisor d in sum((x - mean(x))^2) / d minimizes MSE when n = 5 (normal data)?", "unit":"", "ok":"Correct: d = 6 (which is n + 1). It hits the exact bottom of the MSE U-curve for normal samples.", "no":"Look at the bottom of the MSE curve on the previous slide: d = 4 is n - 1, d = 5 is n, and one step higher is the minimum."}
::hint Check the divisor labeled n + 1 when n = 5.

=== step === concept
## When n - 1 and n + 1 Nearly Match

You just saw `n + 1` beat `n - 1` by a third at `n = 5`. Does that gap stay large as batches grow, and why does R's `var()` still divide by `n - 1`?

For normal samples of *any* size `n >= 2`, exact calculus proves `n + 1` minimizes MSE, and its MSE equals `(2 / (n + 1)) * true_var^2` (compared to `(2 / (n - 1)) * true_var^2` for `n - 1`).

Plugging in `n = 5` and `true_var = 4` gives `(2 / 4) * 16 = 8.000` and `(2 / 6) * 16 = 5.333`, matching our earlier simulated `8.004` and `5.318`.

Watch what happens to that gap as the batch size `n` grows from `5` to `20` to `100`:

```r
# Compare exact MSE for n - 1 vs n + 1 as sample size n grows (true variance = 4)
true_var <- 4
n_sizes <- c(5, 20, 100)
mse_nm1 <- (2 / (n_sizes - 1)) * true_var^2
mse_np1 <- (2 / (n_sizes + 1)) * true_var^2
round(data.frame(
  n = n_sizes,
  mse_nm1 = mse_nm1,
  mse_np1 = mse_np1,
  pct_saved = (1 - mse_np1 / mse_nm1) * 100
), 3)
#>     n mse_nm1 mse_np1 pct_saved
#> 1   5   8.000   5.333    33.333
#> 2  20   1.684   1.524     9.524
#> 3 100   0.323   0.317     1.980
```

At `n = 5`, `n + 1` cuts MSE by a full third. By `n = 100`, the saving shrinks to about `2%` because `99` and `101` are nearly the same number.

Two practical reminders explain why R's `var()` still defaults to `n - 1`:

- The exact `n + 1` winner relies on normally distributed data; skewed or heavy-tailed readings shift the best divisor.
- Being unbiased makes variance estimates easy to average and combine fairly across studies of different sizes.

=== step === tryit
## Your Turn: Verify MSE = Bias^2 + Variance for n + 1

Now close the loop on the winning `n + 1` (`6`) estimator yourself. Fill the two `____` blanks below:

- Set `var_np1` to the simulated estimator variance of `est_np1` using `mean()` (not `var()`), measuring squared gaps from `mean(est_np1)`.
- Set `sum_np1` to the sum of squared `bias_np1` and `var_np1`.

```r
# Verify MSE = Bias^2 + Variance for dividing by n + 1 (6)
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
est_np1 <- numeric(reps)
for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  est_np1[i] <- sum((batch - mean(batch))^2) / (n + 1)
}
bias_np1 <- mean(est_np1) - true_var
var_np1  <- ____
sum_np1  <- ____
c(sum = round(sum_np1, 4), direct_mse = round(mean((est_np1 - true_var)^2), 4))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*var_np1[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*var_np1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sum_np1[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sum_np1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sum_np1[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bvar_np1\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*var_np1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*var_np1[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_np1[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)][ \\t]*-[ \\t]*est_np1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_np1[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)][ \\t]*-[ \\t]*est_np1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|20000))|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_np1[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)][ \\t]*-[ \\t]*est_np1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:est_np1[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*est_np1[ \\t]*[)][ \\t]*-[ \\t]*est_np1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*/[ \\t]*(?:reps|length[ \\t]*[(][ \\t]*est_np1[ \\t]*[)]|20000))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sum_np1[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:bias_np1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*bias_np1[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*\\+[ \\t]*var_np1|var_np1[ \\t]*\\+[ \\t]*(?:bias_np1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*bias_np1[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:bias_np1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*bias_np1[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*\\+[ \\t]*var_np1|var_np1[ \\t]*\\+[ \\t]*(?:bias_np1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*bias_np1[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match: both sum_np1 and direct_mse equal 5.3176 to four decimal places.", "no":"Measure each value in est_np1 against the average of est_np1 using mean() (not var()), and square bias_np1 before adding var_np1."}
::hint Remember var_np1 measures squared gaps around mean(est_np1), not around true_var.
::hint For sum_np1, square bias_np1 with ^2 and add var_np1.
::solution
```r
# Verify MSE = Bias^2 + Variance for dividing by n + 1 (6)
set.seed(2026)
n <- 5; true_var <- 4; reps <- 20000
est_np1 <- numeric(reps)
for (i in 1:reps) {
  batch <- rnorm(n, mean = 40, sd = sqrt(true_var))
  est_np1[i] <- sum((batch - mean(batch))^2) / (n + 1)
}
bias_np1 <- mean(est_np1) - true_var
var_np1  <- mean((est_np1 - mean(est_np1))^2)
sum_np1  <- bias_np1^2 + var_np1
c(sum = round(sum_np1, 4), direct_mse = round(mean((est_np1 - true_var)^2), 4))
#>        sum direct_mse
#>     5.3176     5.3176
```

=== step === quiz
## Check: Order the Estimator Comparison Workflow

Put these five steps in the order you run them when comparing competing estimators in a simulation.

::reorder {"gate":true, "prompt":"Drag the steps into order from start to finish.", "ok":"You have the whole simulation workflow down cold.", "no":"Start by setting up the known true value, then simulate estimates, measure bias and variance, and combine them into MSE."}
- Choose the true parameter and sample size for your simulation.
- Draw many repeated batches and compute each estimator on every batch.
- Compute each estimator's bias as its average estimate minus the true value.
- Compute each estimator's variance around its own average estimate.
- Add squared bias and variance to verify total MSE and pick the lowest.
::hint You cannot measure bias or variance until after you generate the simulated estimates.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Mean squared error (Wikipedia)](https://en.wikipedia.org/wiki/Mean_squared_error) covers the definition and bias-variance decomposition of point-estimator MSE.
- [Bias of an estimator (Wikipedia)](https://en.wikipedia.org/wiki/Bias_of_an_estimator) explains unbiasedness, including the classic comparison of variance divisors for normal samples.
- [Bessel's correction (Wikipedia)](https://en.wikipedia.org/wiki/Bessel%27s_correction) details why dividing by n - 1 makes sample variance unbiased.
- [R stats documentation for cor and var](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html) notes that R's `var()` uses denominator `n - 1`.

=== step === complete
## You Finished

You can now judge any estimator by its **bias**, **variance**, and **Mean Squared Error** (`MSE = Bias^2 + Variance`), and explain why shrinking variance can more than pay for a small bias.

In R, you simulated 20,000 normal batches of `n = 5`, verified the exact decomposition, and saw why dividing by `n + 1` beats `n` and `n - 1` on MSE for small normal samples.
