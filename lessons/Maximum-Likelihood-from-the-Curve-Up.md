---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "Build likelihood and log-likelihood curves from fixed binomial data, see why taking the log preserves the peak, and find the maximum likelihood estimate in R."
post_type: "LESSON"
curriculum_id: "4.20.2"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "7"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "2"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
catalog_blurb: "See where a maximum likelihood estimate comes from, not just the formula for it."
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Kraft tomato seed packet beside a seedling tray with green sprouts and a card showing a single-peaked curve" class="lesson-scene-img">

You bought a packet of heirloom tomato seeds and planted 20 seeds in a greenhouse tray. A week later, 14 sprouted.

The packet only promises "high germination," so you want to estimate the packet's true germination rate `p` from those 14 sprouts.

- Which value of `p` makes 14 out of 20 sprouts most plausible?
- How do you score rival guesses for `p` against the 14 sprouts you already observed?
- What changes when a full spring batch holds 2,000 seeds instead of 20?

=== step === concept
## Probability vs. Likelihood

Each seed is an independent yes/no trial with the same sprout chance `p` (a **binomial** model). The same formula answers two different questions depending on which number you hold fixed.

- **Fixed parameter, varying outcome:** Assume the parameter (the unknown rate `p`) is `0.50`. Before opening the greenhouse door, you could see 7, 10, 14, or 18 sprouts. Those chances across sprout counts `k = 0` to `20` add up to exactly 1.
- **Fixed data, varying parameter:** Now the week is over and you counted `k = 14` sprouts out of `n = 20`. The outcome is locked in, and you test rival guesses like `p = 0.30`, `0.50`, `0.70`, or `0.90`.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Two side-by-side panels comparing binomial probability for fixed p equals 0.50 over outcomes k from 0 to 20 with binomial likelihood for fixed k equals 14 over candidate rates p from 0 to 1, both marking 0.037 at k equals 14 and p equals 0.50" class="lesson-diagram">

That switch gives us two distinct names: **probability** scores possible outcomes when the parameter is fixed, while **likelihood** scores candidate parameter values when the observed data is fixed.

Both panels mark `k = 14` and `p = 0.50` at `0.037` using the same formula. Only the moving axis changes.

Each candidate `p` tests a separate hypothesis about the seed packet, so those likelihood scores across `p` do not have to add up to 1. They only rank which guesses fit the 14 sprouts best.

=== step === quiz
## Flipping the Question

A neighborhood bakery tests a new oven timer and pulls out 25 loaves. Eighteen come out golden brown.

Which calculation asks for a **likelihood** rather than a probability?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Locking the observed 18-of-25 loaves in place and varying the candidate browning rate p builds a likelihood.", "no":"Not quite. A likelihood holds the observed data fixed and varies the unknown parameter p, rather than fixing p and varying future loaf counts."}
- Assuming the true golden-brown rate is 0.70, finding the chance of seeing 0, 1, 2, or up to 25 golden loaves in the next batch.
- Holding the observed 18 golden loaves out of 25 fixed, then scoring how plausible rates of 0.60, 0.70, and 0.80 make that exact batch.
- Assuming the true golden-brown rate is 0.80, finding the chance of getting fewer than 15 golden loaves tomorrow.
::hint Ask yourself which value is already known from the oven tray and which value you are trying out as a guess.

=== step === concept
## Scoring Candidate Rates in R

Back in the greenhouse, assume each of the 20 tomato seeds sprouts independently with the same chance `p`. Under that binomial model, `dbinom(x, size, prob)` computes the probability of `x` sprouts out of `size` seeds for any candidate rate `prob`.

Passing a vector of candidate rates to `prob` scores all four guesses against our fixed `14` sprouts in one line:

```r
# Score four candidate germination rates for 14 sprouts in 20 seeds
p_try <- c(0.3, 0.5, 0.7, 0.9)
scores <- dbinom(x = 14, size = 20, prob = p_try)
data.frame(p = p_try, likelihood = round(scores, 4))
#>     p likelihood
#> 1 0.3     0.0002
#> 2 0.5     0.0370
#> 3 0.7     0.1916
#> 4 0.9     0.0089
```

A rate of `0.3` makes 14 sprouts look nearly impossible (`0.0002`), while `0.9` overshoots (`0.0089`). Of the four guesses, `0.7` scores highest (`0.1916`).

The parameter value that gives the highest likelihood score is the **maximum likelihood estimate** (MLE).

=== step === widget
## Watching the Likelihood Curve Peak

Check nine evenly spaced candidate rates from `0.1` to `0.9` for the same 14 sprouts in 20 seeds. Pick `bar` or `line` and press Run to render the chart with R, comparing the discrete scores with the single-peaked shape.

::widget chart-plotter {"data":[{"x":0.1,"y":0},{"x":0.2,"y":0},{"x":0.3,"y":0.00022},{"x":0.4,"y":0.00485},{"x":0.5,"y":0.03696},{"x":0.6,"y":0.12441},{"x":0.7,"y":0.19164},{"x":0.8,"y":0.1091},{"x":0.9,"y":0.00887}],"geoms":["bar","line"],"x":"p","y":"likelihood"}

The bars rise steeply from `0.4` to `0.7`, then drop sharply past `0.8`. Notice that `0.1` and `0.2` round to `0` at five decimal places because seeing 14 sprouts out of 20 would be extraordinarily rare under such low rates.

=== step === concept
## Inside the Binomial Product

Before scaling up to larger trays, shrink to `n = 3` seeds where `k = 2` sprout (`p`) and `1` does not (`1 - p`) to see what `dbinom()` multiplies inside.

There are 3 ways to pick which 2 of the 3 seeds sprout, giving `3 * p * p * (1 - p)`. That leading `3` is the **counting factor**.

Compare `p = 0.7` against `p = 0.5` both with and without that factor:

- **With the counting factor (3):** `0.441` (`p = 0.7`) beats `0.375` (`p = 0.5`).
- **Without the counting factor:** `0.147` (`p = 0.7`) still beats `0.125` (`p = 0.5`).

Because the counting factor does not depend on `p`, dropping it leaves the raw per-seed product `p^k * (1 - p)^(n - k)` with the exact same candidate rankings in theory.

=== step === concept
## Why Raw Products Collapse on Larger Batches

Now scale up to the full spring planting: `n = 2,000` seeds went into flats, and `k = 1,400` sprouted (leaving `600` non-sprouts, still 70%).

For `p = 0.7`, the raw per-seed product multiplies `0.7^1400` (sprouts) by `0.3^600` (non-sprouts, where `1 - 0.7 = 0.3`). By contrast, `dbinom()` multiplies in the huge counting factor for all ways to pick 1,400 of 2,000 seeds.

Run this check to see both raw products collapse while `dbinom()` survives only near the peak:

```r
# Compare raw per-seed products against dbinom() on 1,400 of 2,000 seeds
raw_07 <- 0.7^1400 * 0.3^600
raw_05 <- 0.5^1400 * 0.5^600
far_p  <- dbinom(1400, size = 2000, prob = 0.2)
c(raw_07 = raw_07, raw_05 = raw_05,
  dbinom_07 = round(dbinom(1400, 2000, 0.7), 4), dbinom_02 = far_p)
#>    raw_07    raw_05 dbinom_07 dbinom_02 
#>    0.0000    0.0000    0.0195    0.0000 
```

Dropping below the smallest positive number R can store and rounding to `0` is **underflow**. Both raw products collapse (`raw_07 = 0` and `raw_05 = 0`, shown as `0.0000`), leaving no way to rank those guesses.

Keeping the counting factor keeps `dbinom_07 = 0.0195` readable near the peak, yet `dbinom()` still collapses to `0` at far-off rates (`dbinom_02 = 0` at `p = 0.2`).

=== step === quiz
## Predicting the Underflow

Now test a balanced 2,000-seed batch (1,000 sprouts and 1,000 non-sprouts) at `p = 0.6` by multiplying the raw per-seed terms directly.

::predict {"correct":1, "gate":true, "code":"0.6^1000 * 0.4^1000", "ok":"Exact. Even on a balanced split, multiplying 2,000 fractions drops below the smallest positive number R can store and returns 0.", "no":"Look at the exponents: multiplying 0.6 by itself 1,000 times and 0.4 by itself 1,000 times shrinks below the smallest positive number R can store, rounding straight to 0."}
- `0`
- `0.24`
- `0.5`
::hint Each term is less than 1, and there are 2,000 of them multiplied together without a counting factor.

=== step === concept
## Taking the Log Keeps the Peak

To stop long products from collapsing to `0`, take the natural logarithm (base `e`, written `log()` in R) of the likelihood. That curve is the **log-likelihood**.

Look at two quick checks first (because every probability strictly between `0` and `1` has a negative natural log):

- `log(0.7 * 0.3)` equals `log(0.7) + log(0.3)` (both `-1.56`).
- On our 20-seed scores, `0.1916` (`p = 0.7`) > `0.0370` (`p = 0.5`) stays ordered as `log(0.1916) = -1.65 > log(0.0370) = -3.30`.

Two general rules explain why this works:

- **Products become sums:** Since `log(a * b) = log(a) + log(b)`, multiplying 2,000 fragile fractions becomes adding 2,000 manageable negative numbers.
- **Order stays intact:** The natural log is strictly increasing, so whenever candidate A beats candidate B on the raw likelihood, `log(A)` still beats `log(B)`.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/likelihood-vs-loglik.svg" alt="Stacked curves of binomial likelihood on top and log-likelihood on the bottom for k equals 14 out of n equals 20 seeds, with a vertical dashed line proving both curves peak at p equals 0.70" class="lesson-diagram">

The vertical dashed line runs straight through `p = 0.70` on both curves, showing that taking the log reshapes the heights without moving the peak.

=== step === concept
## Computing Log-Likelihood Directly in R

Return to the 1,400-of-2,000 spring batch. Wrapping `log(dbinom(...))` around the outside computes the raw probability first, so when `dbinom()` underflows to `0` at `p = 0.2`, `log(0)` returns negative infinity (`-Inf`).

Pass `log = TRUE` directly inside `dbinom()` to compute on the log scale from the start:

```r
# Compute log-likelihoods directly with log = TRUE (1,400 of 2,000 seeds)
p_try <- c(0.2, 0.3, 0.5, 0.7, 0.9)
ll_after <- log(dbinom(1400, size = 2000, prob = p_try))
ll_direct <- dbinom(1400, size = 2000, prob = p_try, log = TRUE)
data.frame(p = p_try, log_after = round(ll_after, 2), log_TRUE = round(ll_direct, 2))
#>     p log_after log_TRUE
#> 1 0.2      -Inf -1169.31
#> 2 0.3   -681.78  -681.78
#> 3 0.5   -168.50  -168.50
#> 4 0.7     -3.94    -3.94
#> 5 0.9   -311.27  -311.27
```

At `p = 0.2`, `log(dbinom(...))` gets stuck at `-Inf`, while `log = TRUE` returns `-1169.31`. Values from `p = 0.3` through `p = 0.9` stayed finite in `dbinom()` (unlike raw products) because the counting factor lifts them above `0`, whereas `p = 0.2` is too far from `0.7` even with that factor.

Across all five candidates, `-3.94` is still the highest (least negative) score, keeping the winner at `p = 0.7`.

=== step === quiz
## Checking What the Log Changes

Which statements hold true when you switch from raw likelihood to log-likelihood using `dbinom(..., log = TRUE)`?

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Spot on. The log turns fragile products into stable sums, preserves the peak location, and avoids rounding tiny probabilities to 0 before taking the log.", "no":"Remember: the log of any probability between 0 and 1 is negative (not positive), and it reshapes heights without shifting where the peak sits."}
- Products of probabilities turn into sums of log-probabilities, avoiding underflow on large batches.
- Every log-likelihood value for these rates turns positive because logarithms remove decimals.
- The peak lands at the exact same value of `p` because the natural log is strictly increasing.
- Setting `log = TRUE` inside `dbinom()` avoids returning `-Inf` for tiny off-peak probabilities that round to `0` first.
::hint Think about the sign of `log(0.5)`, and recall that taking the log reshapes curve heights without shifting where the peak lands (`p = 0.70` on both curves).

=== step === concept
## Finding the Peak by Grid Search

Once you can score any candidate rate cleanly with `log = TRUE`, one direct way to locate the peak is a **grid search**: evaluate the log-likelihood across a dense sequence of candidate values, then pick the highest score.

Here is a grid spaced by `0.001` for our 1,400-of-2,000 tomato batch. The grid runs from `0.001` to `0.999` rather than `0` to `1` to stay away from `log(0)` at the boundaries (where `p = 0` or `1 - p = 0`):

```r
# Grid search for the germination rate MLE (1,400 sprouts in 2,000 seeds)
p_grid <- seq(0.001, 0.999, by = 0.001)
ll_grid <- dbinom(1400, size = 2000, prob = p_grid, log = TRUE)
best_idx <- which.max(ll_grid)
c(index = best_idx, p_hat = p_grid[best_idx], max_ll = round(ll_grid[best_idx], 3))
#>   index   p_hat  max_ll 
#> 700.000   0.700  -3.939 
```

Watch one common slip: `which.max(ll_grid)` returns the **position** (`700`), not the rate itself. Index back into `p_grid[best_idx]` to read off `p_hat = 0.700` (our estimate of `p`), which reaches `max_ll = -3.939`.

Also notice the trade-off of any grid: a spacing of `0.001` can only land on multiples of `0.001`, so an exact peak between grid points gets rounded to the nearest step.

=== step === concept
## Finding an Off-Grid Peak with optimise()

To see a peak that falls between grid points, suppose 7 of 23 cherry tomato seeds sprouted. For a binomial model, the exact MLE is always the observed proportion `k / n` (`7 / 23`, just like `14 / 20 = 0.70` and `1,400 / 2,000 = 0.70`), giving us a sanity check.

For a single parameter on an interval, R provides `optimise()` (also spelled `optimize()`), which works even when no neat formula exists. It needs three things:

- A one-argument function returning the log-likelihood.
- An interior interval like `c(0.001, 0.999)` to avoid `log(0)` at `p = 0` and `p = 1`.
- `maximum = TRUE` to search for the highest point.

```r
# Compare a coarse grid against optimise() for 7 sprouts in 23 seeds
ll_fn <- function(p) dbinom(7, size = 23, prob = p, log = TRUE)
coarse <- seq(0.01, 0.99, by = 0.01)
res <- optimise(ll_fn, interval = c(0.001, 0.999), maximum = TRUE)
c(grid_01 = coarse[which.max(ll_fn(coarse))],
  optimise = round(res$maximum, 5),
  exact = round(7 / 23, 5))
#>  grid_01 optimise    exact 
#>  0.30000  0.30434  0.30435 
```

The `0.01` grid stops at `0.30000`, while `optimise()` narrows directly onto `0.30434` (stopping once successive guesses sit close together, which accounts for the tiny fifth-decimal gap from `0.30435`).

The returned list holds two fields: `$maximum` (the winning rate `p`) and `$objective` (the peak log-likelihood score).

One trap to remember: `optimise()` **minimizes** by default. If you omit `maximum = TRUE`, it returns `$minimum` near the worst edge (`0.999`) instead of the peak.

=== step === quiz
## Matching Each Tool to Its Job

Match each R expression to what it gives you on the germination data.

::match {"gate":true, "prompt":"Pair each expression on the left with its output on the right:", "pairs":[["dbinom(14, 20, prob = 0.7)","Probability of 14 sprouts when p is fixed at 0.7"],["dbinom(14, 20, prob = p_grid, log = TRUE)","Log-likelihood scores across candidate values of p"],["p_grid[which.max(ll_grid)]","Candidate rate at the grid index with the highest score"],["optimise(ll_fn, c(0.001, 0.999), maximum = TRUE)","List containing the peak rate and its score"]],"ok":"Clean match across all four pieces of the workflow.","no":"Check which input varies, which call takes log = TRUE, and which call returns a list with maximum and objective."}
::hint Remember that `which.max()` returns an index, while `optimise()` returns a named list.

=== step === tryit
## Estimate a Fresh Seed Packet

On the next greenhouse shelf, you planted 25 basil seeds and 8 sprouted.

Compute the binomial log-likelihood with `dbinom(..., log = TRUE)` and find the maximum likelihood estimate `p_hat` using **either** a grid search with `which.max()` **or** `optimise(..., maximum = TRUE)`. Print `p_hat` when you are done.

```r
# Starter setup for 8 basil sprouts in 25 seeds
n <- 25
k <- 8
# Write your log-likelihood using dbinom(..., log = TRUE)
# Find p_hat with which.max() or optimise(..., maximum = TRUE)

```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?=[\\s\\S]{0,4000}?(?:^|\\n)[^#\\n]*\\bdbinom\\s*[(](?:[^#;()]|[(][^#;()]*[)]){0,160}\\blog\\s*=\\s*(?:TRUE|T)\\b)(?=(?:[\\s\\S]{0,4000}?(?:^|\\n)[^#\\n]*\\bwhich\\.max\\s*[(])|(?:[\\s\\S]{0,4000}?(?:^|\\n)[^#\\n]*\\boptimi[sz]e\\s*[(](?:[^#;()]|[(][^#;()]*[)]){0,240}\\bmaximum\\s*=\\s*(?:TRUE|T)\\b))", "gate":true, "ok":"Nice work. Both grid search and optimise() find the peak at 0.32 (matching 8 / 25).", "no":"Make sure your code calls dbinom(..., log = TRUE) directly (not log(dbinom(...))) and locates the peak with either which.max() or optimise(..., maximum = TRUE). Avoid pasting console prompts or #> output."}
::hint Define `ll_basil <- function(p) dbinom(k, size = n, prob = p, log = TRUE)` or assign `ll_vals <- dbinom(k, size = n, prob = p_grid, log = TRUE)` across a dense grid.
::hint For `optimise()`, pass `interval = c(0.001, 0.999)` and `maximum = TRUE`, then read `$maximum`. For a grid search, read `p_grid[which.max(ll_vals)]`.
::solution
```r
# Find the germination rate MLE for 8 basil sprouts in 25 seeds
n <- 25
k <- 8
ll_basil <- function(p) dbinom(k, size = n, prob = p, log = TRUE)
res <- optimise(ll_basil, interval = c(0.001, 0.999), maximum = TRUE)
p_hat <- round(res$maximum, 4)
p_hat
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: Binomial Distribution (dbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - official manual for `dbinom()`, including the `log = TRUE` argument.
- [R Documentation: One Dimensional Optimization (optimise)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html) - official manual for `optimise()` / `optimize()` and `maximum = TRUE`.
- [Penn State STAT 415: Introduction to Mathematical Statistics](https://online.stat.psu.edu/stat415/) - open-access course notes covering likelihood and log-likelihood functions.

=== step === complete
## Peak Found

You can now flip a probability model into a likelihood function by holding the observed data fixed and scoring candidate values of a parameter. Using `dbinom(..., log = TRUE)` turns fragile products into stable sums without moving the peak, letting both `which.max()` grid search and `optimise(..., maximum = TRUE)` locate the maximum likelihood estimate cleanly in R.
