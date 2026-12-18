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

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Flat vector illustration of a kraft seed packet, an ochre watering can, and a 10-cell seed tray holding 3 emerald sprouts" class="lesson-scene-img">

You plant 10 tomato seeds from a new packet, and 3 sprout. What true sprout rate `p` best explains that tray?

Guessing 0.5, 0.3, or 0.7 by gut gives you no way to compare candidates fairly. **Maximum likelihood** scores every possible `p` against the tray you saw, then picks the tallest score.

=== step === concept
## Flip what stays fixed

You already know `dbinom(k, size = 10, prob = p)`. One small shift flips that formula into a tool for estimating `p`:

- **Probability** holds the parameter `p` fixed (say `p = 0.5`) and lets the sprout count `k` vary from 0 to 10. All bars sum to 1.
- **Likelihood** holds your observed data fixed (`k = 3` sprouts) and lets the candidate parameter `p` vary from 0 to 1. The curve does not need to sum to 1.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Two panels comparing Probability (p = 0.5 fixed, bars over k = 0 to 10 summing to 1) with Likelihood (k = 3 fixed, smooth curve over p peaking at 0.30)" class="lesson-diagram">

The curve simply asks: *if the true rate were `p`, how plausible would 3 sprouts in 10 seeds be?* The rate sitting at the peak is the **maximum likelihood estimate (MLE)**.

=== step === quiz
## Probability or likelihood?

::fill-blank {"gate":true, "prompt":"When computing ___, the parameter is fixed and the data vary; when computing ___, the observed data are fixed and the parameter varies.", "blanks":["probability", "likelihood"], "bank":["likelihood", "the sample size", "probability", "the sprout count"], "ok":"Exact match. Probability predicts varying outcomes from a known p, while likelihood scores varying candidate p values against fixed data.", "no":"Look back at which quantity stays frozen: a known p produces a bar chart of outcomes, while observed data score candidate values of p."}
::hint Probability asks what outcomes k you might see if you already know p.
::hint Likelihood freezes k = 3 sprouts and sweeps across candidate values of p.

=== step === concept
## Score three candidates in R

Test `p = 0.2`, `0.3`, and `0.7` on the 3-out-of-10 seed tray. Because `dbinom()` accepts a vector of `prob` values, one call scores all three candidates together.

```r
# Score three candidate germination rates on 3 sprouts out of 10 seeds
k <- 3
n <- 10
rates <- c(0.2, 0.3, 0.7)
lik <- dbinom(k, size = n, prob = rates)
round(lik, 3)
#> [1] 0.201 0.267 0.009
```

A rate of `0.3` gives `0.267`, beating `0.2` (`0.201`) and far ahead of `0.7` (`0.009`). Those three heights sit directly on the likelihood curve you just saw.

=== step === quiz
## Scale up to 1,500 seeds

Scoring 10 seeds was easy, so what happens on a commercial batch of 1,500 seeds?

Suppose that batch produces 450 sprouts and 1,050 un-sprouted seeds. Testing candidate rate `p = 0.3` (so `1 - p = 0.7` for each un-sprouted seed), multiplying 450 copies of `0.3` and 1,050 copies of `0.7` scores that exact sequence.

That product drops the constant `choose(1500, 450)` multiplier inside `dbinom()`, which does not depend on `p` and never moves the peak.

::predict {"correct":2, "gate":true, "code":"0.3^450 * 0.7^1050", "ok":"Exactly right. Standard double-precision numbers cannot store a value near 10^-398, so R rounds the raw product straight to 0 (underflow).", "no":"Try estimating how small 0.3 multiplied by itself 450 times becomes before multiplying by 0.7 another 1,050 times."}
- About 0.267
- Exactly 0 (it underflows)
- A negative number
::hint Multiplying numbers smaller than 1 over and over shrinks the result exponentially.
::hint Computer decimals hit zero around 10^-308.

=== step === concept
## Why Log-Likelihood Saves You From Underflow

A raw product collapsing to `0` wipes out the likelihood curve `L(p)` (the score at candidate rate `p`). Taking `log()` fixes that in two ways:

- **Products become sums:** multiplying 1,500 seed probabilities turns into adding 1,500 manageable negative numbers.
- **The peak never moves:** `log()` always rises as its input rises, so the highest score stays at the same `p`.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/lik-vs-loglik.svg" alt="Raw likelihood L(p) peaking at p = 0.30 (0.267) beside log-likelihood log L(p) peaking at the exact same p = 0.30 (-1.321) for 3 sprouts in 10 seeds" class="lesson-diagram">

That sum is the **log-likelihood**. The diagram shows `log()` keeping the 10-seed peak at the exact same `p = 0.30` (`-1.321`).

=== step === concept
## Watch Log-Likelihood Rescue 1,500 Seeds
::prose-only compares raw product underflow against finite log-likelihood directly in R

Now return to the 1,500-seed batch (`450` sprouts at `p = 0.3` and `1,050` un-sprouted seeds at `0.7`). Below, `rep()` repeats each probability and `prod()` multiplies them all together:

```r
# Compare raw multiplication (underflow) with the log-likelihood sum
seeds <- c(rep(0.3, 450), rep(0.7, 1050))
raw_product <- prod(seeds)
log_sum <- sum(log(seeds))
c(raw_product = raw_product, log_sum = round(log_sum, 2))
#> raw_product     log_sum
#>         0.0      -916.3
```

Here `raw_product = 0.0` shows underflow wiping out the score, while `log_sum = -916.3` gives the clean finite sum of 1,500 negative logs.

=== step === concept
## Using log = TRUE in R

For the 10-seed tray (`3` sprouts in `10` seeds), R saves you a step. Pass `log = TRUE` to compute the log-likelihood directly in log space:

```r
# Compare log(dbinom(...)) with dbinom(..., log = TRUE) at p = 0.3
log_after <- log(dbinom(3, size = 10, prob = 0.3))
log_inside <- dbinom(3, size = 10, prob = 0.3, log = TRUE)
round(c(log_after = log_after, log_inside = log_inside), 3)
#>  log_after log_inside
#>     -1.321     -1.321
```

Both return `-1.321`, skipping fragile raw multiplication. Log-likelihoods are negative because probabilities sit between 0 and 1, so the **least negative** value (`-1.321`) is the tallest peak.

=== step === widget
## Read the peak from the curve

Your first way to find an MLE is reading the peak off the curve. Below are 19 candidate rates from `p = 0.05` to `0.95` for `3` sprouts in `10` seeds.

Click **Run this chart** to draw the curve with a dashed line at the peak. Notice the highest point sits at `p = 0.30` (`-1.32`), while `p = 0.95` drops to `-16.34`.

::widget chart-plotter {"data":[{"x":0.05,"y":-4.56},{"x":0.1,"y":-2.86},{"x":0.15,"y":-2.04},{"x":0.2,"y":-1.6},{"x":0.25,"y":-1.39},{"x":0.3,"y":-1.32},{"x":0.35,"y":-1.38},{"x":0.4,"y":-1.54},{"x":0.45,"y":-1.79},{"x":0.5,"y":-2.14},{"x":0.55,"y":-2.6},{"x":0.6,"y":-3.16},{"x":0.65,"y":-3.85},{"x":0.7,"y":-4.71},{"x":0.75,"y":-5.78},{"x":0.8,"y":-7.15},{"x":0.85,"y":-8.98},{"x":0.9,"y":-11.65},{"x":0.95,"y":-16.34}],"geoms":["line"],"x":"p","y":"log_lik","code":{"line":"ggplot(df, aes(p, log_lik)) +\n  geom_line() +\n  geom_point() +\n  geom_vline(xintercept = 0.3, linetype = \"dashed\") +\n  labs(x = \"Candidate sprout rate (p)\", y = \"Log-likelihood\")"}}

=== step === quiz
## Lock in the peak

A different tomato variety sprouts `12` times in `20` seeds (`size = 20`). Before running R, slide to the candidate sprout rate `p` that maximizes `dbinom(12, 20, p, log = TRUE)`.

::slider-guess {"gate":true, "min":0.10, "max":0.90, "step":0.05, "start":0.30, "answer":0.60, "tol":0.05, "label":"MLE sprout rate p for 12 sprouts in 20 seeds:", "unit":"", "ok":"Spot on. Just as 3 sprouts in 10 seeds peaked at p = 0.30, 12 sprouts in 20 seeds puts the peak at p = 0.60.", "no":"Compare the observed sprout fraction (12 divided by 20) to the 10-seed tray, where 3 out of 10 peaked at 0.30."}
::hint What fraction of the 20 planted seeds actually sprouted?
::hint Divide 12 sprouts by 20 total seeds to locate the peak candidate rate p.

=== step === concept
## Find the peak by grid search

Reading a chart gives a visual answer. Your second way to find an MLE in R is **grid search**: evaluate the log-likelihood across a dense list of candidate rates and pick the winner with `which.max()`.

```r
# Grid search for the MLE germination rate of 3 sprouts in 10 seeds
ll_binom <- function(p) dbinom(3, size = 10, prob = p, log = TRUE)
p_grid <- seq(0.01, 0.99, by = 0.01)
scores <- ll_binom(p_grid)
best_idx <- which.max(scores)
c(mle_p = p_grid[best_idx], max_ll = round(scores[best_idx], 3))
#>  mle_p max_ll
#>  0.300 -1.321
```

Remember: `which.max(scores)` returns the *position* of the tallest score inside `scores`, not the rate itself. Indexing `p_grid[best_idx]` pulls out `0.300`, with peak log-likelihood `-1.321`.

A grid only inspects points you typed in `seq(...)`. To reach four decimal places you would need 10,000 guesses, which is why numeric search helps next.

=== step === concept
## Find the peak with optimize()

Your third way skips the manual grid altogether. Base R provides `optimize()` to search a one-parameter curve smoothly until it pins down the peak.

```r
# Find the exact peak on (0.001, 0.999) without building a grid
ll_binom <- function(p) dbinom(3, size = 10, prob = p, log = TRUE)
fit <- optimize(ll_binom, interval = c(0.001, 0.999), maximum = TRUE)
c(mle_p = round(fit$maximum, 4), max_ll = round(fit$objective, 3))
#>  mle_p max_ll
#>  0.300 -1.321
```

The output prints `0.300` (the winning sprout-rate MLE) and `-1.321` (its peak log-likelihood, matching grid search). Three arguments matter every time:

- `interval = c(0.001, 0.999)` keeps `p` strictly inside `(0, 1)` so `dbinom(..., log = TRUE)` stays finite instead of hitting `-Inf` at `p = 0` or `p = 1`.
- `maximum = TRUE` flips the search upward because `optimize()` looks for a **minimum** by default.
- `fit$maximum` returns the winning parameter (the MLE), and `fit$objective` returns the peak log-likelihood height.

=== step === quiz
## Put the optimization workflow in order

::reorder {"gate":true, "prompt":"Arrange these four actions from first to last to find a one-parameter MLE with optimize():", "ok":"Clean workflow. Freeze the data in a log-likelihood function, bound the search safely, maximize upward, and pull out $maximum.", "no":"Think about what optimize() needs before it can run, and which field holds the estimate after it finishes."}
- Keep the observed data fixed inside a log-likelihood function
- Choose a safe search interval where the log-likelihood stays finite
- Call optimize(..., maximum = TRUE) to climb to the peak
- Extract the winning parameter from the $maximum field
::hint You cannot call optimize() before writing the function it will climb.
::hint Reading $maximum only makes sense after optimize() finishes.

=== step === concept
## Same recipe for Poisson counts

The exact same three-line workflow handles count data too. At the weekend greenhouse stand, you log herb-pot orders across 5 independent hours: `2, 4, 3, 5, 1`.

Because the 5 hours are independent, the total log-likelihood is the `sum()` of each hour's `dpois(..., log = TRUE)`. Here the candidate rate `lambda` must stay positive, so the search starts at `0.01`.

```r
# Find the Poisson rate MLE for 5 hourly herb-pot order counts
orders <- c(2, 4, 3, 5, 1)
ll_pois <- function(rate) sum(dpois(orders, lambda = rate, log = TRUE))
pois_fit <- optimize(ll_pois, interval = c(0.01, 20), maximum = TRUE)
c(mle_rate = round(pois_fit$maximum, 4), sample_mean = mean(orders))
#>    mle_rate sample_mean
#>           3           3
```

The log-likelihood peaks right at `3` orders per hour, matching the sample mean `mean(orders)`. One curve-climbing recipe found the MLE for both Binomial proportions and Poisson rates.

=== step === quiz
## Spot the default trap

A teammate runs `optimize(ll_pois, interval = c(0.01, 20))` on `orders <- c(2, 4, 3, 5, 1)` and gets `19.9999` (the upper edge) instead of `3`. What went wrong?

::quiz {"correct":2, "gate":true, "retry":true}
- `dpois()` returns probabilities, so it cannot score candidate rates. ::no When `orders` is fixed and `rate` varies, `dpois(orders, lambda = rate, log = TRUE)` is the exact per-hour log-likelihood.
- `optimize()` minimizes by default when `maximum = TRUE` is left out. ::ok Right. Without `maximum = TRUE`, `optimize()` walks downhill away from the peak at 3 until it slams into the edge at `19.9999`.
- `sum()` should be replaced by `prod()` inside `ll_pois()`. ::no Log-likelihoods add with `sum()`. Only raw likelihoods multiply with `prod()`.
::hint Check the default direction of optimize() when you omit maximum = TRUE.
::hint Remember that the peak at 3 is the highest point, not the lowest.

=== step === tryit
## Your turn: estimate Saturday's order rate

On a busy Saturday, the greenhouse stand records 5 new hourly seed-packet orders: `counts <- c(4, 6, 5, 3, 7)`.

Build the Poisson log-likelihood function using `sum()` and `dpois(..., log = TRUE)` on `counts`. Then call `optimize(..., interval = c(0.1, 15), maximum = TRUE)` and inspect `$maximum`.

```r
# Estimate the Poisson order rate MLE for Saturday's 5 hourly counts
counts <- c(4, 6, 5, 3, 7)
# Add your log-likelihood function and optimizer call below

```

::check {"regex":"^(?=[\\s\\S]*\\bsum\\s*[(])(?=[\\s\\S]*\\bdpois\\s*[(]\\s*(?:(?:x\\s*=\\s*)?counts\\b|lambda\\s*=\\s*[^,)]+,\\s*x\\s*=\\s*counts\\b))(?=[\\s\\S]*(?:\\blog\\s*=\\s*(?:TRUE|T)\\b|\\blog\\s*[(]\\s*dpois\\b))(?=[\\s\\S]*\\boptimi[zs]e\\s*[(])(?=[\\s\\S]*\\bmaximum\\s*=\\s*(?:TRUE|T)\\b)", "gate":true, "ok":"Nice work. You built the Poisson log-likelihood sum on counts and climbed to the MLE peak (5 orders per hour) with optimize().", "no":"Make sure your code calls sum() around dpois(counts, ..., log = TRUE) and uses optimize(..., maximum = TRUE)."}
::hint Wrap sum(dpois(counts, lambda = ..., log = TRUE)) inside function(rate) and save it to a variable.
::hint Pass that function name to optimize(..., interval = c(0.1, 15), maximum = TRUE) and read $maximum.
::solution
```r
# Estimate the Poisson order rate MLE for Saturday's 5 hourly counts
counts <- c(4, 6, 5, 3, 7)
ll_sat <- function(rate) sum(dpois(counts, lambda = rate, log = TRUE))
sat_fit <- optimize(ll_sat, interval = c(0.1, 15), maximum = TRUE)
c(mle_rate = round(sat_fit$maximum, 4), sample_mean = mean(counts))
#>    mle_rate sample_mean
#>           5           5
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: One-Dimensional Optimization (`optimize`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html)
- [R Documentation: The Binomial Distribution (`dbinom`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R Documentation: The Poisson Distribution (`dpois`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html)
- [Penn State STAT 415: Maximum Likelihood Estimation](https://online.stat.psu.edu/stat415/lesson/1/1.2)

=== step === complete
## You can read and find an MLE

You now know how likelihood flips probability around: hold the observed data fixed, score every candidate parameter, and sum log-likelihoods so large datasets never collapse to zero.

And you can find the peak three ways in R: read it straight off the log-likelihood curve, sweep candidates with `which.max()`, or climb straight to it with `optimize(..., maximum = TRUE)`.
