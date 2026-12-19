---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
post_type: "LESSON"
curriculum_id: "4.20.2"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "2"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
catalog_blurb: "See where a maximum likelihood estimate comes from, not just the formula for it."
description: "Flip probability into likelihood, turn fragile products into log-likelihood sums, and find maximum likelihood estimates in R from a curve, a grid search, and optimize()."
keywords: "maximum likelihood estimation, MLE in R, log-likelihood, optimize R, dbinom, dpois, grid search, probability vs likelihood"
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Flat vector illustration of a terracotta seed tray with seven green tomato seedlings and three unsprouted seeds, a watering can, and a blank wooden plant tag" class="lesson-scene-img">

A community garden plants 10 heirloom tomato seeds in a test tray, and 7 sprout. You want to estimate `p`, the true chance that any single seed sprouts.

Two everyday questions turn that tray count into an estimate:

- If `p` were `0.2`, `0.5`, or `0.9`, how plausible is seeing 7 sprouts out of 10?
- Which candidate value of `p` makes those exact 7 sprouts *most* plausible?

Checking how plausible your 7-sprout tray looks under each guess, and picking the rate that makes it most likely, is **maximum likelihood estimation**.

=== step === concept
## Flipping Probability Into Likelihood

Normally, you fix the parameter and ask which outcomes might happen. If `p = 0.50` is known, `dbinom(0:10, size = 10, prob = 0.5)` lists the chance of every possible sprout count, and those probabilities sum to 1.

**Likelihood** flips the question around. Now the sprout count `k = 7` is fixed in front of you, and you vary candidate values of `p` to see which rate explains the tray best.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Side-by-side comparison showing binomial probability bars for k = 0 to 10 with p fixed at 0.50 summing to 1, next to a likelihood curve across p from 0 to 1 with k fixed at 7 peaking at p = 0.70" class="lesson-diagram">

Notice that the amber bar (`k = 7` when `p = 0.50`) and the amber dot (`p = 0.50` when `k = 7`) share the exact same number, `0.117`. The curve does **not** give probabilities of `p`, and its heights do not need to sum to 1.

Run the same `dbinom()` function in both directions to see the flip:

```r
# Compare fixed-p probabilities with fixed-k likelihoods
round(dbinom(0:10, size = 10, prob = 0.5), 4)
#>  [1] 0.0010 0.0098 0.0439 0.1172 0.2051 0.2461 0.2051 0.1172 0.0439 0.0098
#> [11] 0.0010
sum(dbinom(0:10, size = 10, prob = 0.5))
#> [1] 1

p_vals <- c(0.2, 0.5, 0.7, 0.9)
liks <- dbinom(7, size = 10, prob = p_vals)
data.frame(p = p_vals, likelihood = round(liks, 4))
#>     p likelihood
#> 1 0.2     0.0008
#> 2 0.5     0.1172
#> 3 0.7     0.2668
#> 4 0.9     0.0574
round(sum(dbinom(7, size = 10, prob = seq(0.05, 0.95, by = 0.05))), 3)
#> [1] 1.818
```

At `p = 0.5`, the likelihood (`0.1172`) matches the amber `k = 7` probability bar, and `p = 0.7` scores highest (`0.2668`). Summing 19 candidate rates already reaches `1.818`, proving likelihood heights do not sum to `1`.

=== step === quiz
## Check: Probability vs Likelihood

Fill each slot to capture how the two viewpoints differ.

::fill-blank {"gate":true, "prompt":"A ___ curve holds the parameter fixed so outcomes sum to 1. A ___ curve holds the observed data fixed and peaks at the ___.", "blanks":["probability","likelihood","best parameter"], "bank":["probability","likelihood","best parameter","zero line","sample size"], "ok":"Exactly right. Probability varies outcomes under a fixed parameter; likelihood varies the parameter against fixed data.", "no":"Think about which curve forces all outcomes to sum to 1 and which curve searches across candidate parameters."}
::hint Ask which quantity sits along the horizontal axis when you have already observed 7 sprouts.
::hint Only one of the two curves is required to sum to 1 across its horizontal axis.

=== step === concept
## Multiplying Independent Observations

Real datasets usually record one row per observation instead of one total count, so let's see how each seed contributes.

Suppose the garden logs each seed individually on a 4-seed row: `c(1, 0, 1, 1)`, where `1` means sprouted and `0` means bare soil.

Assuming independent seeds, the chance of that exact row is `p * (1 - p) * p * p`. Treating that product as a function of `p` defines the **likelihood function**.

Read the three pieces in the code below:

- `size = 1` gives each seed `p` (for `1`) or `1 - p` (for `0`), and `prod()` multiplies those 4 chances together.
- `sapply()` runs a small `function(p)` once for each candidate rate, building the row-by-row likelihood (`joint`).
- `grouped` computes the total-count likelihood (`3` of `4`) right alongside `joint`.

```r
# Score candidate germination rates on a 4-seed row and compare grouped counts
seeds <- c(1, 0, 1, 1)
cand <- c(0.25, 0.50, 0.75, 0.90)
joint <- sapply(cand, function(p) {
  prod(dbinom(seeds, size = 1, prob = p))
})
grouped <- dbinom(3, size = 4, prob = cand)
data.frame(p = cand, joint = round(joint, 4), grouped = round(grouped, 4))
#>      p  joint grouped
#> 1 0.25 0.0117  0.0469
#> 2 0.50 0.0625  0.2500
#> 3 0.75 0.1055  0.4219
#> 4 0.90 0.0729  0.2916
```

Three sprouts in 4 slots can happen in `4` ways, so `grouped` equals `4 * joint` before rounding and `p = 0.75` still wins.

For our 10-seed tray, `choose(10, 7) = 120` counts the ways to arrange 7 sprouts in 10 slots, stretching the curve vertically without moving the peak.

=== step === quiz
## Predict What Happens at 1,500 Seeds

Next season, the garden scales up to 1,500 seeds: 1,050 sprout and 450 do not. Even at the best value `p = 0.7`, predict what `prod()` returns.

::predict {"correct":3, "gate":true, "code":"big_tray <- c(rep(1, 1050), rep(0, 450))\nprod(dbinom(big_tray, size = 1, prob = 0.7))", "ok":"Spot on. Multiplying 1,500 numbers below 1 produces a value far smaller than R can store, so it collapses to 0.", "no":"Remember that prod() multiplies 1,500 numbers that are each either 0.7 or 0.3."}
- About 0.70, matching the fraction of sprouted seeds
- About 0.02, a small positive probability
- Exactly 0, because R rounds the tiny product to zero
::hint Every seed multiplies the running product by either 0.7 or 0.3.
::hint A computer rounds any positive number smaller than about 5e-324 down to zero.

=== step === concept
## Why We Take the Log-Likelihood

That collapse to zero is **underflow**, and it ruins any search for a peak because every candidate rate looks tied at 0. Taking the natural logarithm (`log()`) solves it completely:

- Logarithms turn fragile products into stable sums: `log(a * b) = log(a) + log(b)`.
- Because `log()` climbs steadily from left to right, it never changes which candidate wins. The **log-likelihood** peaks at the exact same `p` as the raw likelihood.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/likelihood-vs-loglik.svg" alt="Two curves for 10 individual seeds with 7 sprouted: raw likelihood peaks at 0.70 with tiny height 0.0022, while log-likelihood peaks at the same 0.70 with value -6.11 and stays finite at -916.3 for 1,500 seeds" class="lesson-diagram">

The diagram shows 10 individual seeds: one ordering of 7 sprouts and 3 duds has raw likelihood `0.7^7 * 0.3^3 = 0.0022` (times `120` orderings gives `0.2668`) and log-likelihood `-6.11`.

Notice both curves peak at the exact same `p = 0.70`. On the next slide, you will verify in R that the same log-likelihood sum stays safely finite even for the 1,500-seed tray (1,050 sprouts and 450 duds), landing at `-916.3` when `p = 0.70`.

=== step === concept
## Avoiding Underflow in R With log = TRUE

Now test that fix on the 1,500-seed tray. Always pass `log = TRUE` straight into `dbinom()` so R computes the log directly instead of rounding a tiny probability to `0` first:

```r
# Grouped count: raw underflows, log = TRUE stays finite on the grouped scale
log(dbinom(1050, size = 1500, prob = 0.2))
#> [1] -Inf
round(dbinom(1050, size = 1500, prob = 0.2, log = TRUE), 1)
#> [1] -877.8
round(dbinom(1050, size = 1500, prob = 0.7, log = TRUE), 1)
#> [1] -3.8

# Individual rows: prod() underflows, sum(..., log = TRUE) stays finite
big_tray <- c(rep(1, 1050), rep(0, 450))
prod(dbinom(big_tray, size = 1, prob = 0.7))
#> [1] 0
sum(dbinom(big_tray, size = 1, prob = 0.7, log = TRUE))
#> [1] -916.2965
sum(dbinom(big_tray, size = 1, prob = 0.5, log = TRUE))
#> [1] -1039.721
```

Wrapping `log()` around `dbinom(1050, 1500, 0.2)` returns `-Inf` because `dbinom()` underflows to `0` first, while `log = TRUE` stays finite (`-877.8` versus `-3.8` at `p = 0.7`).

Log-likelihoods are negative because the log of any probability below `1` is negative, so higher (less negative) values win: `-3.8` beats `-877.8` on the grouped scale, and `-916.3` beats `-1039.7` on the individual scale.

Why is `-3.8` higher than `-916.3`? Multiplying raw likelihood by the arrangement count `choose(1500, 1050)` becomes adding a constant `log(choose(1500, 1050)) = +912.5` after taking `log()`, lifting every grouped score together without moving the peak.

=== step === quiz
## Check: What Taking the Log Changes

Which statements hold when you switch from raw likelihood to log-likelihood?

::multi-select {"correct":[1,2], "gate":true, "ok":"Yes. Taking the log keeps the peak in the exact same spot and replaces products with stable sums.", "no":"Check whether log-probabilities stay positive, and remember why log = TRUE beats wrapping log() around dbinom()."}
- The parameter value where the peak lands stays the same.
- Multiplying individual probabilities becomes summing log-probabilities.
- The curve values stay positive and sum to 1.
- Calling `log(dbinom(1050, 1500, p))` is just as safe as `dbinom(1050, 1500, p, log = TRUE)`.
::hint Remember what `log()` of a number between 0 and 1 looks like.
::hint If `dbinom()` rounds down to 0 first, what does `log(0)` return?

=== step === widget
## Inspect the Log-Likelihood Curve Interactively

Now that log-likelihood stays finite, plot the curve across candidate sprout rates for our 7-of-10 tomato tray to inspect its shape interactively.

These heights come from grouped `dbinom(7, 10, p, log = TRUE)`, which shifts the 10-seed individual curve (peaking at `-6.11`) up by `log(120) = 4.787` (for the `choose(10, 7) = 120` ways to arrange 7 sprouts in 10 slots) without moving its peak.

Toggle between `line` and `point`, then click **Run** to compare `p = 0.7` (`-1.321`) against its neighbors `p = 0.6` (`-1.537`) and `p = 0.8` (`-1.603`).

::widget chart-plotter {"data":[{"x":0.1,"y":-11.647},{"x":0.2,"y":-7.148},{"x":0.3,"y":-4.71},{"x":0.4,"y":-3.159},{"x":0.5,"y":-2.144},{"x":0.6,"y":-1.537},{"x":0.7,"y":-1.321},{"x":0.8,"y":-1.603},{"x":0.9,"y":-2.858}],"geoms":["line","point"],"x":"p","y":"log_lik"}

Notice the gentle curve near `p = 0.7` and the steeper drop on the left tail (`-11.647` at `p = 0.1` versus `-2.858` at `p = 0.9`): very low sprout rates explain 7 sprouts far worse than very high ones.

=== step === concept
## Finding the Peak With a Grid Search

To compute a **maximum likelihood estimate** (MLE) in R, start with the simplest method, a **grid search**:

- Write a function that returns the log-likelihood for any candidate parameter.
- Build an evenly spaced vector of candidate values with `seq()`.
- Score every candidate with `sapply()`, then call `which.max(scores)` to get the **position** of the tallest score so `p_grid[which.max(scores)]` looks up the winning candidate `p`.

Try it on a new raised bed where 7 out of 11 seeds sprout. For binomial counts of `k` sprouts out of `n` seeds, the exact peak always lands at the sample fraction `k / n`, here `7 / 11 = 0.6364`:

```r
# Grid search for the MLE when 7 of 11 seeds sprout
ll <- function(p) dbinom(7, size = 11, prob = p, log = TRUE)
p_grid <- seq(0.05, 0.95, by = 0.05)
scores <- sapply(p_grid, ll)
p_hat <- p_grid[which.max(scores)]
c(grid_best = p_hat, exact_ratio = round(7 / 11, 4))
#>   grid_best exact_ratio 
#>      0.6500      0.6364 
```

The coarse grid stops at `0.65`, because `0.6364` sits between two grid points. A finer grid gets closer, at the cost of checking more values.

=== step === quiz
## Estimate the Peak by Eye

A neighbor plants 12 bell pepper seeds and 3 sprout. Before running any R code, slide to the candidate rate `p` where the log-likelihood curve peaks.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.5, "answer":0.25, "tol":0.03, "label":"Best estimate of p when 3 of 12 seeds sprout:", "ok":"Right on the peak. 3 / 12 = 0.25 maximizes the chance of seeing 3 sprouts in 12 seeds.", "no":"Look at the fraction of seeds that sprouted out of 12, then slide closer."}
::hint What simple fraction matches 3 sprouts out of 12 planted seeds?

=== step === concept
## Zooming Straight to the Peak With optimize()

Rather than evaluating a huge grid, R's built-in `optimize()` searches automatically inside a one-parameter interval and returns the peak in `$maximum` (along with its height in `$objective`).

Keep two habits in mind whenever you call `optimize()`:

- Always pass `maximum = TRUE`, because `optimize()` searches for a *minimum* by default.
- Stay just inside valid parameter boundaries, like `c(0.001, 0.999)` for a probability, so `log(0)` never appears.

```r
# Find the continuous MLE with optimize()
ll <- function(p) dbinom(7, size = 11, prob = p, log = TRUE)
fit <- optimize(ll, interval = c(0.001, 0.999), maximum = TRUE)
c(mle = round(fit$maximum, 5), log_lik = round(fit$objective, 5))
#>      mle  log_lik 
#>  0.63637 -1.41121 
```

Without building a grid, `optimize()` hits `0.63637` (matching `7 / 11` cleanly), with a peak log-likelihood of `log_lik = -1.41121`.

=== step === quiz
## Spot the optimize() Trap

For the same 7-of-11 raised bed, a teammate runs `optimize(ll, interval = c(0.001, 0.999))` and gets `$minimum` equal to `0.00107` instead of `0.63637`. What went wrong?

::quiz {"correct":2, "gate":true, "retry":true, "no":"Look at the returned field name ($minimum) and recall what optimize() searches for by default."}
- The interval `c(0.001, 0.999)` is too wide for a binomial probability.
- `optimize()` minimizes by default because `maximum = TRUE` was omitted. ::ok Spot on. As p approaches 0, the log-likelihood plunges downward toward negative infinity, so minimizing sends the search straight to the left edge.
- `dbinom()` must use `log = FALSE` inside `optimize()`.
- `optimize()` only works on Poisson counts, not binomial counts.
::hint Look closely at the name of the returned field: `$minimum` instead of `$maximum`.

=== step === tryit
## Your Turn: Estimate the Bee-Visit Rate

Now apply that exact `sum(..., log = TRUE)` and `optimize()` recipe to a new count model. Volunteers watch the tomato patch for five 10-minute blocks and count bee visits: `c(2, 5, 3, 6, 4)`. Model the counts with a Poisson distribution (`dpois()`), which uses a single average rate parameter `lambda`.

Complete the starter code to:

- Fill in `ll_bees(lambda)` so it returns the `sum()` of `dpois()` values for `visits` using `log = TRUE`.
- Call `optimize()` on `ll_bees` over `interval = c(0.1, 15)` with `maximum = TRUE` and print `$maximum`.

```r
# Estimate the average bee visits per 10-minute watch
visits <- c(2, 5, 3, 6, 4)

ll_bees <- function(lambda) {
  # Sum the Poisson log-probabilities for visits
}

# Call optimize() with maximum = TRUE and print the peak
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*>[ \\t]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?<![\\w.])dbinom(?![\\w.]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?<![\\w.])dpois\\s*[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?<![\\w.])dpois\\s*[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?<![\\w.])ll_bees\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}function\\s*[(]\\s*lambda\\s*[)](?:\\s|#[^\\n]*\\n){0,40}(?:\\{(?:[^}#]|#[^\\n]*\\n){0,350}(?:(?:sum\\s*[(](?:\\s|[(]|#[^\\n]*\\n){0,30}dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)]|dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)](?:\\s|[)]|#[^\\n]*\\n){0,30}\\|>(?:\\s|#[^\\n]*\\n){0,40}sum\\s*[(])|(?<pv>[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)](?:[^}#]|#[^\\n]*\\n){0,350}(?:sum\\s*[(](?:[^()#]|#[^\\n]*\\n){0,40}(?<![\\w.])\\k<pv>(?![\\w.])|(?<![\\w.])\\k<pv>(?![\\w.])(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}sum\\s*[(]))|(?:(?:sum\\s*[(](?:\\s|[(]|#[^\\n]*\\n){0,30}dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)]|dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)](?:\\s|[)]|#[^\\n]*\\n){0,30}\\|>(?:\\s|#[^\\n]*\\n){0,40}sum\\s*[(])|(?<pv2>[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}dpois\\s*[(](?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])visits(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?!\\s*[(]*\\s*lambda(?![\\w.])\\s*[)])[^()#]{0,40}[)]){0,160}(?<![\\w.])(?:[(]\\s*){0,2}(?<![\\w.])lambda(?![\\w.])(?!\\s*=(?!=)))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])log\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}(?<![\\w.])size\\s*=(?!=))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,180}[)](?:[^}#]|#[^\\n]*\\n){0,350}(?:sum\\s*[(](?:[^()#]|#[^\\n]*\\n){0,40}(?<![\\w.])\\k<pv2>(?![\\w.])|(?<![\\w.])\\k<pv2>(?![\\w.])(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}sum\\s*[(]))))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:(?:(?:ll_bees(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}optimi[sz]e\\s*[(]|optimi[sz]e\\s*[(](?=(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])|(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])f\\s*=\\s*ll_bees(?![\\w.])|(?:(?:\\s|#[^\\n]*\\n){0,40}(?:interval|lower|upper|maximum|tol)\\s*=(?:[^,()]|[(][^()]*[)]){1,60},){1,2}(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])))(?:(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?:c\\s*[(]\\s*(?<![-\\d.])(?:(?:(?:\\d+(?:\\.\\d*)?|\\.\\d+)e-\\d+|[0-3](?:\\.\\d*)?|\\.\\d+)|min\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*,\\s*(?<![-\\d.])(?:(?:4\\.\\d*[1-9]\\d*|[5-9](?:\\.\\d*)?|[1-9]\\d+(?:\\.\\d*)?|[1-9]\\d*(?:\\.\\d*)?e\\+?[1-9]\\d*)|max\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*[)]|range\\s*[(]\\s*visits\\s*[)]))|(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])lower\\s*=\\s*(?<![-\\d.])(?:(?:(?:\\d+(?:\\.\\d*)?|\\.\\d+)e-\\d+|[0-3](?:\\.\\d*)?|\\.\\d+)|min\\s*[(]\\s*visits\\s*[)])(?![\\d.eE]))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])upper\\s*=\\s*(?<![-\\d.])(?:(?:4\\.\\d*[1-9]\\d*|[5-9](?:\\.\\d*)?|[1-9]\\d+(?:\\.\\d*)?|[1-9]\\d*(?:\\.\\d*)?e\\+?[1-9]\\d*)|max\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}[)](?:\\s|[)]|#[^\\n]*\\n){0,20}(?:\\|>(?:\\s|#[^\\n]*\\n){0,40}_(?:\\s|#[^\\n]*\\n){0,40})?(?:\\$\\s*maximum(?![\\w.])|\\x5b\\x5b\\s*(?:\"maximum\"|\\x27maximum\\x27)\\s*\\x5d\\x5d)|(?<![\\w.])(?<fv1>[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}[(]?(?:\\s|#[^\\n]*\\n){0,40}(?:ll_bees(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}optimi[sz]e\\s*[(]|optimi[sz]e\\s*[(](?=(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])|(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])f\\s*=\\s*ll_bees(?![\\w.])|(?:(?:\\s|#[^\\n]*\\n){0,40}(?:interval|lower|upper|maximum|tol)\\s*=(?:[^,()]|[(][^()]*[)]){1,60},){1,2}(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])))(?:(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?:c\\s*[(]\\s*(?<![-\\d.])(?:(?:(?:\\d+(?:\\.\\d*)?|\\.\\d+)e-\\d+|[0-3](?:\\.\\d*)?|\\.\\d+)|min\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*,\\s*(?<![-\\d.])(?:(?:4\\.\\d*[1-9]\\d*|[5-9](?:\\.\\d*)?|[1-9]\\d+(?:\\.\\d*)?|[1-9]\\d*(?:\\.\\d*)?e\\+?[1-9]\\d*)|max\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*[)]|range\\s*[(]\\s*visits\\s*[)]))|(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])lower\\s*=\\s*(?<![-\\d.])(?:(?:(?:\\d+(?:\\.\\d*)?|\\.\\d+)e-\\d+|[0-3](?:\\.\\d*)?|\\.\\d+)|min\\s*[(]\\s*visits\\s*[)])(?![\\d.eE]))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])upper\\s*=\\s*(?<![-\\d.])(?:(?:4\\.\\d*[1-9]\\d*|[5-9](?:\\.\\d*)?|[1-9]\\d+(?:\\.\\d*)?|[1-9]\\d*(?:\\.\\d*)?e\\+?[1-9]\\d*)|max\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}[)][)]?(?:[^#]|#[^\\n]*\\n){0,300}(?<![\\w.])\\k<fv1>(?:\\s|#[^\\n]*\\n){0,40}(?:\\$\\s*maximum(?![\\w.])|\\x5b\\x5b\\s*(?:\"maximum\"|\\x27maximum\\x27)\\s*\\x5d\\x5d))|(?<![\\w.])(?<iv>[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}(?:c\\s*[(]\\s*(?<![-\\d.])(?:(?:(?:\\d+(?:\\.\\d*)?|\\.\\d+)e-\\d+|[0-3](?:\\.\\d*)?|\\.\\d+)|min\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*,\\s*(?<![-\\d.])(?:(?:4\\.\\d*[1-9]\\d*|[5-9](?:\\.\\d*)?|[1-9]\\d+(?:\\.\\d*)?|[1-9]\\d*(?:\\.\\d*)?e\\+?[1-9]\\d*)|max\\s*[(]\\s*visits\\s*[)])(?![\\d.eE])\\s*[)]|range\\s*[(]\\s*visits\\s*[)])(?:[^#]|#[^\\n]*\\n){0,300}(?:(?:ll_bees(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}optimi[sz]e\\s*[(]|optimi[sz]e\\s*[(](?=(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])|(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])f\\s*=\\s*ll_bees(?![\\w.])|(?:(?:\\s|#[^\\n]*\\n){0,40}(?:interval|lower|upper|maximum|tol)\\s*=(?:[^,()]|[(][^()]*[)]){1,60},){1,2}(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?:(?<![\\w.])interval\\s*=\\s*)?(?<![\\w.])\\k<iv>(?![\\w.]))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}[)](?:\\s|[)]|#[^\\n]*\\n){0,20}(?:\\|>(?:\\s|#[^\\n]*\\n){0,40}_(?:\\s|#[^\\n]*\\n){0,40})?(?:\\$\\s*maximum(?![\\w.])|\\x5b\\x5b\\s*(?:\"maximum\"|\\x27maximum\\x27)\\s*\\x5d\\x5d)|(?<![\\w.])(?<fv2>[A-Za-z.][\\w.]*)\\s*(?:<-|=)(?!=)(?:\\s|#[^\\n]*\\n){0,40}[(]?(?:\\s|#[^\\n]*\\n){0,40}(?:ll_bees(?:\\s|#[^\\n]*\\n){0,40}\\|>(?:\\s|#[^\\n]*\\n){0,40}optimi[sz]e\\s*[(]|optimi[sz]e\\s*[(](?=(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])|(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])f\\s*=\\s*ll_bees(?![\\w.])|(?:(?:\\s|#[^\\n]*\\n){0,40}(?:interval|lower|upper|maximum|tol)\\s*=(?:[^,()]|[(][^()]*[)]){1,60},){1,2}(?:\\s|#[^\\n]*\\n){0,40}(?:f\\s*=\\s*)?ll_bees(?![\\w.])))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?:(?<![\\w.])interval\\s*=\\s*)?(?<![\\w.])\\k<iv>(?![\\w.]))(?=(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*T(?:RUE)?(?![\\w.]))(?!(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}(?<![\\w.])maximum\\s*=\\s*F(?:ALSE)?(?![\\w.]))(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,30}[)]){0,40}[)]){0,220}[)][)]?(?:[^#]|#[^\\n]*\\n){0,300}(?<![\\w.])\\k<fv2>(?:\\s|#[^\\n]*\\n){0,40}(?:\\$\\s*maximum(?![\\w.])|\\x5b\\x5b\\s*(?:\"maximum\"|\\x27maximum\\x27)\\s*\\x5d\\x5d))))","gate":true,"ok":"Nice work. optimize() returns about 4.000, matching the sample mean of c(2, 5, 3, 6, 4).","no":"Check that ll_bees sums the Poisson log-probabilities with log = TRUE, and that optimize() receives both an interval and maximum = TRUE."}
::hint Inside `ll_bees`, wrap `dpois()` around `visits` and `lambda`, pass `log = TRUE`, and sum the vector.
::hint Pass your function, `interval = c(0.1, 15)`, and `maximum = TRUE` to `optimize()`, then read `$maximum`.
::solution
```r
# Estimate the average bee visits per 10-minute watch
visits <- c(2, 5, 3, 6, 4)

ll_bees <- function(lambda) {
  sum(dpois(visits, lambda, log = TRUE))
}

optimize(ll_bees, interval = c(0.1, 15), maximum = TRUE)$maximum
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: Binomial distribution (dbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R documentation: Poisson distribution (dpois)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html)
- [R documentation: One-dimensional optimization (optimize)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html)
- [PennState STAT 415: Maximum Likelihood Estimation](https://online.stat.psu.edu/stat415/lesson/4/4.1)

=== step === complete
## You Can Now Find an MLE From the Curve Up

You can now separate probability (fixed parameter, varying outcomes) from likelihood (fixed data, varying parameter) and explain why `log = TRUE` keeps the exact same peak without underflow.

You can also compute maximum likelihood estimates directly in R using either a grid search or `optimize(..., maximum = TRUE)` for binomial and Poisson data. Next in the course, you will estimate parameters a second way by matching sample moments directly.
