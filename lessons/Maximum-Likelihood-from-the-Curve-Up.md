---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "See where a maximum likelihood estimate comes from by scoring candidate parameter values, moving to log-likelihood, and finding the peak in R."
keywords: "maximum likelihood estimation, MLE in R, likelihood curve, log-likelihood, optimize maximum TRUE, dbinom log TRUE, underflow"
mathjax: false
webr: true
curriculum_id: "4.20.2"
post_type: "LESSON"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "2"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
lesson_access: "pro"
catalog_blurb: "See where a maximum likelihood estimate comes from, not just the formula for it."
target_minutes: "6"
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Cardboard shipping parcel box, flat stopwatch, and route manifest showing five parcel outcomes" class="lesson-scene-img">

A local courier just launched a new evening delivery route. On Monday, only 5 parcels went out on that route, and 2 arrived late.

Before promising next-day reliability to customers, the dispatcher wants an estimate of the true late rate `p` for future evenings.

- If you test candidate rates like 0.20, 0.40, and 0.70, how do you score which one fits Monday's data best?
- How do you find that winning rate in R when a full month brings 1,500 parcels instead of 5?

=== step === concept
## Flip the Question: From Outcomes to Rates

Usually, probability questions start with a **known** rate and ask what outcomes might happen next. If the route truly runs late 40% of the time (`p = 0.40`), you can calculate the chance of seeing 0, 1, 2, 3, 4, or 5 late parcels out of 5.

Estimation works in reverse. You already hold the observed data in your hand (`k = 2` late out of 5), and `p` is the unknown knob (**parameter**) you want to score.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Two side-by-side panels comparing probability with fixed p = 0.40 summing to 1.000 and likelihood with fixed k = 2 of 5 peaking at p = 0.40 with area 0.167" class="lesson-diagram">

That reversal separates two ideas that are easy to tangle:

- **Probability** holds `p` fixed and varies the possible outcomes `k`. Every outcome bar must add up to 1.000.
- **Likelihood** holds the observed data fixed and varies the candidate rate `p`. Because each candidate `p` defines its own distribution over outcomes, the curve only ranks candidates and its area does not need to equal 1.

The candidate value at the very top of the likelihood curve is the **maximum likelihood estimate (MLE)**. For 2 late parcels out of 5, the peak lands at `p = 0.40`.

=== step === quiz
## Check: Probability or Likelihood?

Which statements describe a **likelihood** curve rather than a probability distribution?

::multi-select {"correct":[2,4], "gate":true, "ok":"Right. Likelihood freezes the data you actually observed and varies candidate values of the parameter, so it only needs to rank candidates rather than have area 1.", "no":"Check what stays fixed and what varies. A probability distribution fixes p and sums to 1 across possible outcomes, while likelihood fixes the observed data and compares candidate values of p."}
- It fixes the late rate p at 0.40 and varies the count of late parcels k from 0 to 5.
- It holds the observed count (2 late out of 5) fixed and scores different candidate values of p.
- The scores across every possible value must add up to 1.
- The area under the curve does not need to equal 1 because you only compare relative heights.
::hint Ask yourself which side is already sitting in your spreadsheet: the data or the parameter.
::hint Only probabilities over all possible outcomes are required to sum to 1.

=== step === concept
## Score Every Candidate Rate

Now that you know what a likelihood curve holds fixed, let us compute those likelihood scores directly for Monday's delivery log.

Suppose Monday's 5 parcels arrived late, on time, late, on time, on time (`1, 0, 1, 0, 0`). Treating each drop-off as independent with late rate `p`, we multiply the five pieces: `p * (1 - p) * p * (1 - p) * (1 - p)`, or `p^2 * (1 - p)^3`.

In R, `dbinom(2, size = 5, prob = p)` computes the likelihood score for a binomial count (`k = 2` late out of `n = 5` independent parcels) in any order. Because there are 10 ways to arrange 2 late parcels among 5, `dbinom()` multiplies every sequence score by the exact same constant `10`.

Run this comparison across three candidate rates (`0.2`, `0.4`, and `0.7`) to see that constant ratio in action:

```r
# Compare exact sequence probability and dbinom() across three candidate rates
cand_p <- c(0.2, 0.4, 0.7)
exact_seq <- cand_p^2 * (1 - cand_p)^3
binom_prob <- dbinom(2, size = 5, prob = cand_p)
data.frame(p = cand_p, exact_seq = round(exact_seq, 5), dbinom = round(binom_prob, 5), ratio = binom_prob / exact_seq)
#>     p exact_seq dbinom ratio
#> 1 0.2   0.02048 0.2048    10
#> 2 0.4   0.03456 0.3456    10
#> 3 0.7   0.01323 0.1323    10
```

Because `10` does not change when `p` changes, both columns peak at the exact same winner: `p = 0.4` (`0.03456` for the exact sequence, `0.3456` for `dbinom()`).

=== step === widget
## Watch the Curve Peak

Here are the likelihood scores `dbinom(2, size = 5, prob = p)` for Monday's 2 late parcels out of 5 across eight candidate rates (`0.1` to `0.8`).

Start on `bar` to compare each candidate's height (`0.2` scores `0.2048`, `0.4` scores `0.3456`, `0.7` scores `0.1323`), then switch to `line` to see the curve peak at `0.4` and fall away on both sides.

Press Run whenever you want R to draw the same chart with `ggplot2`.

::widget chart-plotter {"data":[{"x":0.1,"y":0.0729},{"x":0.2,"y":0.2048},{"x":0.3,"y":0.3087},{"x":0.4,"y":0.3456},{"x":0.5,"y":0.3125},{"x":0.6,"y":0.2304},{"x":0.7,"y":0.1323},{"x":0.8,"y":0.0512}],"geoms":["bar","line"],"x":"p","y":"likelihood"}

=== step === quiz
## Estimate the Peak for a New Route

On Tuesday afternoon, a second route sends out 10 parcels: 7 arrive on time and 3 arrive late.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.65, "answer":0.3, "tol":0.05, "label":"Slide to the late rate p that maximizes the likelihood curve:", "unit":"", "ok":"Spot on. For binomial counts k late out of n, the exact peak (MLE) always lands at the sample fraction k / n, giving us a simple sanity check here: 3 / 10 = 0.30.", "no":"Double-check which outcome p measures. The route had 3 late parcels out of 10 total, not 7 late."}
::hint Compute the fraction of Tuesday parcels that arrived late: late divided by total.
::hint Watch the wording: p is the late rate, so 7 on-time parcels belong to 1 - p.

=== step === concept
## Why Multiplying Breaks at Real Scale

With 5 parcels, multiplying probabilities works fine. Now jump to a full month on Monday's route: 1,500 parcels delivered, with 427 arriving late.

Below, `rep()` builds the 1,500-parcel vector (`427` ones and `1,073 = 1,500 - 427` zeros), and `size = 1` scores each single parcel (`p` for `1`, `1 - p` for `0`).

Because `parcels` already has length 1,500, `sapply(cand, function(p) ...)` multiplies all 1,500 parcel probabilities separately for each candidate rate `p`:

```r
# Multiply 1,500 parcel probabilities for three candidate late rates (427 late)
parcels <- c(rep(1, 427), rep(0, 1073))
cand <- c(0.15, 0.28, 0.45)
raw_prod <- sapply(cand, function(p) prod(dbinom(parcels, size = 1, prob = p)))
data.frame(p = cand, raw_prod = raw_prod)
#>      p raw_prod
#> 1 0.15        0
#> 2 0.28        0
#> 3 0.45        0
```

Every single raw product collapses to `0`, even at `p = 0.28`, right next to the sample rate (`427 / 1500`, about `0.285`).

Computers store decimals with limited precision, so a product of 1,500 small numbers rounds straight down to zero. That failure is called **underflow**.

=== step === concept
## Fix Underflow with Log-Likelihood

To stop 1,500 small decimals from rounding to zero, take natural logs and add instead of multiplying.

For example, `0.4 * 0.6 = 0.24`, while `log(0.4) + log(0.6) = -0.92 + (-0.51) = -1.43 = log(0.24)`. Because probabilities lie between 0 and 1, their logs are negative, and logs turn fragile products into stable sums.

In R, passing `log = TRUE` inside `dbinom()` and switching `prod()` to `sum()` computes the **log-likelihood** directly:

```r
# Sum 1,500 log-probabilities for three candidate late rates (427 late)
parcels <- c(rep(1, 427), rep(0, 1073))
cand <- c(0.15, 0.28, 0.45)
log_sum <- sapply(cand, function(p) sum(dbinom(parcels, size = 1, prob = p, log = TRUE)))
data.frame(p = cand, log_sum = round(log_sum, 2))
#>      p log_sum
#> 1 0.15 -984.45
#> 2 0.28 -896.04
#> 3 0.45 -982.44
```

Adding logs keeps every candidate cleanly separated as a finite negative number, with `p = 0.28` clearly highest (closest to zero) at `-896.04`.

=== step === quiz
## Predict How log = TRUE Ranks Two Rates

Suppose `parcels` holds the same monthly record (427 late out of 1,500 parcels). Predict what this comparison prints before running it:

::predict {"correct":2, "gate":true, "code":"sum(dbinom(parcels, size = 1, prob = 0.30, log = TRUE)) >\n  sum(dbinom(parcels, size = 1, prob = 0.50, log = TRUE))", "ok":"Yes, it prints TRUE. The log-likelihood is -896.81 at p = 0.30 versus -1039.72 at p = 0.50, and -896.81 is greater because it sits closer to zero.", "no":"Remember how negative numbers are ordered: a number closer to zero is larger, and log = TRUE prevents underflow so the comparison gives a clean TRUE or FALSE."}
- FALSE, because log-likelihood values are negative and flip the ranking.
- TRUE, because 0.30 is closer to 427 / 1500 (about 0.285), so its log-likelihood is less negative.
- NA, because multiplying 1,500 probabilities underflows to zero.
::hint Higher plausibility always means a larger log-likelihood, even when both numbers are negative.
::hint For p = 0.30 and p = 0.50, compare roughly -897 and -1040 on a number line: which one lies further to the right?

=== step === concept
## Same Peak, Safer Arithmetic

Working on the log scale solves underflow without changing the answer. Using two scores from Monday's batch, `0.2048` (at `p = 0.2`) `< 0.3456` (at `p = 0.4`) becomes `log(0.2048) = -1.59 < log(0.3456) = -1.06`. The natural logarithm is strictly increasing: whenever score A beats score B, `log(A)` beats `log(B)` too.

Compare both curves for Monday's 5-parcel batch (`k = 2` late out of `5`). Every point on the curve shifts onto a negative scale, and the tails bend steeply downward, yet the peak stays locked at `p = 0.40`.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/log-preserves-peak.svg" alt="Two vertically aligned plots for k = 2 of 5 showing likelihood peaking at 0.346 at p = 0.40 and log-likelihood peaking at -1.06 at the exact same p = 0.40" class="lesson-diagram">

Let R check both scales: `which.max()` returns the *position* (index) of the largest score, and `p_vals[...]` pulls out the matching rate `0.4`:

```r
# Confirm raw likelihood and log-likelihood peak at the same candidate rate
p_vals <- seq(0.05, 0.95, by = 0.01)
raw_scores <- dbinom(2, size = 5, prob = p_vals)
log_scores <- dbinom(2, size = 5, prob = p_vals, log = TRUE)
c(raw_peak = p_vals[which.max(raw_scores)], log_peak = p_vals[which.max(log_scores)])
#> raw_peak log_peak 
#>      0.4      0.4 
```

Both `raw_peak` and `log_peak` return `0.4`, confirming that the log transform leaves Monday's MLE unchanged.

=== step === concept
## Find the Peak with a Grid Search

Back on the full month (427 late out of 1,500 parcels), you do not need to store a 1,500-element vector. Calling `dbinom(427, size = 1500, prob = p, log = TRUE)` uses just the two counts.

Taking the log turns the constant ordering count (like Monday's multiplier of `10`) into a constant upward shift: `log(10 * score) = log(10) + log(score)`. Because that shift does not depend on `p`, the peak stays in the exact same spot.

For binomial counts (`k` late out of `n`), the exact MLE always equals `k / n`, giving us an easy sanity check.

Real-world models often lack a neat formula like `k / n`, so we practice a **grid search** here: wrap the scoring rule in `loglik <- function(p) ...`, evaluate a grid of candidates, and pick the winner with `which.max()`.

```r
# Search a 0.01-step grid for the monthly route late-rate MLE
loglik <- function(p) dbinom(427, size = 1500, prob = p, log = TRUE)
p_grid <- seq(0.01, 0.99, by = 0.01)
scores <- loglik(p_grid)
best_p <- p_grid[which.max(scores)]
c(grid_mle = best_p, exact_ratio = round(427 / 1500, 4))
#>    grid_mle exact_ratio 
#>      0.2800      0.2847 
```

A grid search only tests the points you put in `p_grid`. With steps of `0.01`, the search lands on `0.2800` instead of `0.2847` because `0.2847` sits between `0.28` and `0.29`.

=== step === quiz
## Put the Grid-Search Workflow in Order

Arrange these four steps in the order you run them to estimate a rate with a grid search:

::reorder {"gate":true, "prompt":"Drag (or use arrows) to order the grid-search MLE steps from first to last:", "ok":"Clean sequence. You fix the data first, wrap the log-likelihood with log = TRUE, score a grid of candidates, and pick the peak with which.max().", "no":"Start with what you already observed, then build the scoring function, generate candidate values, and pick the highest score last."}
- Fix the observed counts from the delivery log (k late out of n parcels).
- Write a log-likelihood function using dbinom() with log = TRUE.
- Score a sequence of candidate values built with seq().
- Extract the winning parameter value with which.max().
::hint You cannot score candidates until the data and log-likelihood function exist.
::hint Calling which.max() always comes after computing the vector of scores.

=== step === concept
## Find the Exact Peak with optimize()

To find the peak between grid points for the monthly batch (`427` late out of `1,500` parcels), pass your log-likelihood function to R's built-in 1D solver `optimize()`.

```r
# Find the exact peak numerically and inspect the default minimize trap
loglik <- function(p) dbinom(427, size = 1500, prob = p, log = TRUE)
opt_max <- optimize(loglik, interval = c(1e-6, 1 - 1e-6), maximum = TRUE)
opt_min <- optimize(loglik, interval = c(1e-6, 1 - 1e-6))
c(with_max_true = round(opt_max$maximum, 6),
  without_max_true = round(opt_min$minimum, 6),
  at_zero = loglik(0),
  at_one = loglik(1))
#>    with_max_true without_max_true          at_zero           at_one 
#>         0.284667         0.999933             -Inf             -Inf 
```

With `maximum = TRUE`, `optimize()` stores the winning rate in `$maximum` (`0.284667`), agreeing with `427 / 1500` (`0.2846667`) to within its default stopping tolerance. Watch out for two classic traps:

- **Default minimization:** Leaving out `maximum = TRUE` tells `optimize()` to **minimize** instead, storing the worst edge (`0.999933`) in `$minimum` where the log-likelihood collapses.
- **Boundary values:** Evaluating `loglik(0)` or `loglik(1)` yields `-Inf` because `p = 0` or `1 - p = 0` puts `log(0)` (minus infinity) into the sum. Keep your search strictly inside `(0, 1)` with an interval such as `c(1e-6, 1 - 1e-6)` (`1e-6` is `0.000001`).

=== step === quiz
## Lock In Both R Safeguards

Fill in the two arguments that prevent underflow and keep `optimize()` climbing toward the peak:

::fill-blank {"gate":true, "prompt":"Pass ___ to dbinom() to turn products into stable sums, and pass ___ to optimize() so it climbs to the peak instead of the valley.", "blanks":["log = TRUE","maximum = TRUE"], "bank":["log = TRUE","maximum = TRUE","log = FALSE","maximum = FALSE","prod()"], "ok":"Both safeguards locked in. Use log = TRUE to sum logs without underflow, and maximum = TRUE so optimize() searches for the peak.", "no":"Check each function separately: dbinom() needs log = TRUE for log-likelihoods, and optimize() minimizes by default unless you pass maximum = TRUE."}
::hint One argument belongs inside dbinom() to change the scale from products to sums.
::hint The other overrides the default behavior of optimize(), which searches for a minimum.

=== step === tryit
## Your Turn: Weekend Express Route

A weekend express route delivered `n <- 240` parcels, and `k <- 54` arrived late.

Define a log-likelihood function using `dbinom()` with `log = TRUE`, then call `optimize()` with `maximum = TRUE` over an interior interval strictly inside `0` and `1` (such as `c(1e-6, 1 - 1e-6)`) to find the MLE (`0.225`).

```r
# Weekend express route: 54 late parcels out of 240
k <- 54
n <- 240

```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bc\\s*[(]\\s*0(?:\\.0+)?\\s*,)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bc\\s*[(][^,()]+,\\s*1(?:\\.0+)?\\s*[)])(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\blower\\s*=\\s*0(?:\\.0+)?\\s*(?:[,)\\n#]|$))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bupper\\s*=\\s*1(?:\\.0+)?\\s*(?:[,)\\n#]|$))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bfunction\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bdbinom\\s*[(](?:[^()#]|#[^\\n]*(?:\\n|$)|[(](?:[^()#]|#[^\\n]*(?:\\n|$)|[(](?:[^()#]|#[^\\n]*(?:\\n|$))*[)])*[)])*\\blog\\s*=\\s*(?:TRUE|T)\\b)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\boptimi[sz]e\\s*[(](?:[^()#]|#[^\\n]*(?:\\n|$)|[(](?:[^()#]|#[^\\n]*(?:\\n|$)|[(](?:[^()#]|#[^\\n]*(?:\\n|$))*[)])*[)])*\\bmaximum\\s*=\\s*(?:TRUE|T)\\b)[\\s\\S]+$", "gate":true, "ok":"Nailed it. Your log-likelihood function uses log = TRUE, stays strictly inside (0, 1), and tells optimize() to maximize, finding about 0.225 (0.2249889 with c(1e-6, 1 - 1e-6)).", "no":"Make sure your R code defines a function(p) using dbinom(..., log = TRUE), calls optimize(..., maximum = TRUE) on an interior interval inside 0 and 1 (not c(0, 1)), and contains only R code (no #> or > console output)."}
::hint Start with loglik <- function(p) dbinom(k, size = n, prob = p, log = TRUE).
::hint Pass loglik, interval = c(1e-6, 1 - 1e-6), and maximum = TRUE to optimize(), then add $maximum to print just the estimate.
::solution
```r
# Find the weekend route MLE with dbinom(log = TRUE) and optimize()
k <- 54
n <- 240
loglik <- function(p) dbinom(k, size = n, prob = p, log = TRUE)
optimize(loglik, interval = c(1e-6, 1 - 1e-6), maximum = TRUE)$maximum
#> [1] 0.2249889
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: One Dimensional Optimization (optimize)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html)
- [R Documentation: The Binomial Distribution (dbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [Penn State STAT 415: Maximum Likelihood Estimation](https://online.stat.psu.edu/stat415/lesson/4/)
- [Penn State STAT 415: Numerical MLE Methods in R](https://online.stat.psu.edu/stat415/lesson/5/)

=== step === complete
## You Found the Peak from the Curve Up

You can now flip a model from predicting outcomes to scoring candidate parameter values, keep calculations safe from underflow with `log = TRUE`, and locate the MLE in R using either a grid search (`which.max()`) or `optimize(..., maximum = TRUE)`.

Every peak came straight from holding the observed parcel data fixed and climbing to the highest point on the curve. Up next, you will estimate parameters a different way by matching summaries of your data directly to a model's equations.
