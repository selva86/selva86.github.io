---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "Learn maximum likelihood estimation from the curve up: hold observed data fixed, score candidate parameter values, switch to log-likelihood to avoid underflow, and locate the peak in R with which.max() and optimize()."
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
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
catalog_blurb: "See where a maximum likelihood estimate comes from, not just the formula for it."
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Flat vector still life of a greenhouse seedling tray with seven sprouted emerald seedlings, three unsprouted soil cells, a kraft seed packet, and an ochre watering mister" class="lesson-scene-img">

Your nursery opens a new shipment of heirloom tomato seeds and plants a starter tray of 10. Seven sprout, and three do not.

Clearly 0.7 feels far more believable than 0.3 or 0.9. Yet intuition alone is not a general estimation rule.

- How do you score every competing guess for the true germination rate?
- Why does multiplying hundreds of probabilities break on a computer, and how do logarithms rescue it?
- How do you make R locate the winning guess automatically?

=== step === concept
## Hold the Data Fixed, Vary the Guess

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Side by side comparison of probability with p fixed at 0.7 showing 11 bars summing to 1, versus likelihood with k fixed at 7 showing a smooth curve over candidate rates p peaking at 0.7" class="lesson-diagram">

With **probability**, you fix the true rate `p` (say `p = 0.7`) and ask how often each sprout count `k` from 0 to 10 appears. All 11 bars must add up to 1.

In real data work, the tray already grew: you observed `k = 7`. Now flip the roles, hold 7 fixed, and score each candidate rate `p` by how plausible it makes that exact tray.

That flipped scoring function is the **likelihood**, written `L(p)`. Because each point plugs a different `p` into the model, likelihood scores only compare guesses against each other and do not need to sum to 1.

=== step === quiz
## What Changes in a Likelihood Curve?

On the 10-seed tray where 7 seeds sprouted, the likelihood curve scores `p = 0.1` through `p = 0.9`. Why do those scores not have to add up to 1?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Each point evaluates the probability of observing 7 sprouts under a different candidate value of p, so the scores compare competing models rather than forming one probability distribution over k.", "no":"Look at which quantity stays fixed. A probability distribution varies k for one fixed p, whereas likelihood fixes k = 7 and plugs in different values of p."}
- Because the model drops probabilities smaller than 0.01 automatically.
- Because each score uses a different candidate value of `p` while holding `k = 7` fixed.
- Because three seeds failed to sprout, leaving 0.30 unaccounted for.
::hint Ask which quantity is already recorded from the tray (k = 7 sprouts) and which quantity you are testing across guesses (p).
::hint Probabilities sum to 1 across all possible outcomes k under one fixed p. Likelihood varies p instead.

=== step === widget
## Score Nine Candidate Rates

For a count of 7 sprouts in 10 independent seeds, `dbinom(7, size = 10, prob = p)` computes the Binomial probability of seeing `7` sprouts if the true germination rate were `p`, giving the plausibility score `L(p)`.

Toggle between `bar` and `line` below, then click Run to draw the real chart in R. Watch how the heights trace a single-peaked curve cresting at `p = 0.7`, while `p = 0.1` and `0.2` sit almost flat on zero.

::widget chart-plotter {"data":[{"x":0.1,"y":0.00001},{"x":0.2,"y":0.00079},{"x":0.3,"y":0.009},{"x":0.4,"y":0.04247},{"x":0.5,"y":0.11719},{"x":0.6,"y":0.21499},{"x":0.7,"y":0.26683},{"x":0.8,"y":0.20133},{"x":0.9,"y":0.0574}],"geoms":["bar","line"],"x":"p","y":"likelihood","code":{"bar":"ggplot(lik_df, aes(factor(p), likelihood)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Candidate rate p\", y = \"L(p)\")","line":"ggplot(lik_df, aes(p, likelihood)) +\n  geom_line(linewidth = 1, color = \"#1f7a55\") +\n  geom_point(size = 2.5, color = \"#1f7a55\") +\n  labs(x = \"Candidate rate p\", y = \"L(p)\")"}}

The bar at `p = 0.7` towers over the rest at `0.26683` (`p = 0.1` scores just `0.00001`, too tiny to show on this scale). The candidate value sitting at the peak of the curve is the **maximum likelihood estimate**, or **MLE**.

=== step === quiz
## Locate the Peak on a Fresh Tray

A second tray of 10 chili seeds produces **4 sprouts** and 6 misses. Without computing a single formula, slide to the germination rate `p` where the likelihood curve peaks.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.7, "answer":0.4, "tol":0.05, "label":"Estimated peak p for 4 sprouts out of 10:", "unit":"", "ok":"Spot on. At p = 0.4, dbinom(4, 10, 0.4) reaches 0.2508, higher than 0.3 (0.2001) or 0.5 (0.2051).", "no":"Think about the observed sprout fraction on this tray: 4 out of 10. Move the slider right onto that proportion."}
::hint Compare the candidate rate directly against 4 sprouts out of 10 seeds.
::hint On a simple binomial tray, the most plausible rate matches the fraction that actually sprouted.

=== step === concept
## Search a Fine Grid with R

Eyeballing nine bars only checks tenths. On real data, you evaluate a fine grid of candidate rates and ask R which slot holds the biggest score. Passing the vector `prob = p_grid` evaluates all 99 candidate rates in one call.

```r
# Score 99 candidate rates for 7 sprouts out of 10 seeds
p_grid <- seq(0.01, 0.99, by = 0.01)
lik <- dbinom(7, size = 10, prob = p_grid)
best_idx <- which.max(lik)
c(best_p = p_grid[best_idx], peak_lik = lik[best_idx])
#>    best_p  peak_lik
#> 0.7000000 0.2668279
```

`which.max(lik)` returns the **position** (`70`, the 70th entry in `p_grid`), not the rate itself. Indexing `p_grid[best_idx]` pulls out `0.7` (matching `7 / 10`), and `peak_lik` prints `0.2668279`, the exact same peak height shown on the nine-bar chart.

Checking the curve even when `7 / 10` gives `0.7` directly confirms the method works on a simple case, preparing you for models with no direct formula shortcut.

=== step === concept
## Multiply Row by Row on Real Data

So far we worked with the summary count (`7` sprouts in `10` seeds). Most real spreadsheets store one row per seed: `1` for sprouted, `0` for bare.

When seeds are independent (one seed does not affect another), you multiply each row's probability together: `p` for a sprout and `1 - p` for a miss. For three seeds (`1, 1, 0`) at `p = 0.7`, that gives `0.7 * 0.7 * 0.3 = 0.147`.

Setting `size = 1` scores each single row on its own, and `prod()` multiplies all 10 scores together:

```r
# Score 10 individual seed rows and multiply them together
tray <- c(1, 1, 0, 1, 1, 0, 1, 1, 0, 1)
row_scores <- dbinom(tray, size = 1, prob = 0.7)
row_scores
#>  [1] 0.7 0.7 0.3 0.7 0.7 0.3 0.7 0.7 0.3 0.7
prod(row_scores)
#> [1] 0.002223566
```

Multiplying those 10 row probabilities gives `0.002223566`, the chance of seeing this exact ordered sequence of 7 sprouts and 3 misses at `p = 0.7`. It looks much smaller than the summary score `0.2668279` because order matters here; next, check how the two compare across candidate rates.

=== step === concept
## Why Row Products Match Summary Counts

Compare the summary count score against multiplying all 10 rows at `p = 0.7`:

```r
# Compare summary count likelihood with the 10-row product
tray <- c(1, 1, 0, 1, 1, 0, 1, 1, 0, 1)
summary_lik <- dbinom(7, size = 10, prob = 0.7)
row_lik <- prod(dbinom(tray, size = 1, prob = 0.7))
c(summary = summary_lik, row_prod = row_lik, ratio = summary_lik / row_lik)
#>      summary     row_prod        ratio
#> 2.668279e-01 2.223566e-03 1.200000e+02
```

In scientific notation, `e-01` shifts the decimal one place left (`summary = 0.2668`), `e-03` shifts three places left (`row_prod = 0.00222`), and `1.200000e+02` is `120`.

That `120` is the number of ways to arrange 7 sprouts in 10 slots. Multiplying every candidate score by the same constant `120` stretches the curve upward without moving its peak, so both versions peak at `0.7`.

Now picture a full-season greenhouse batch: 1,500 individual seed rows, with 1,020 sprouts (`0.68`).

=== step === quiz
## Predict What R Prints for 1,500 Seeds

Suppose you store the full-season batch in `lot` (`1,020` ones and `480` zeros) and run `prod()` directly on the true proportion `0.68`.

::predict {"correct":3, "gate":true, "code":"lot <- rep(c(1, 0), times = c(1020, 480))\nprod(dbinom(lot, size = 1, prob = 0.68))", "ok":"Exactly right. Multiplying 1,500 numbers below 1 shrinks past the smallest positive number R can store, rounding the product straight to 0. That failure is floating-point underflow.", "no":"Remember what happens when you multiply 1,500 fractions smaller than 1. Even at the true rate 0.68, the raw product becomes unimaginably tiny for standard computer arithmetic."}
- `0.68`
- `0.0225`
- `0`
- `-940.3`
::hint Each seed contributes either 0.68 or 0.32 to the product, repeated 1,500 times.
::hint Standard floating-point numbers cannot store positive values smaller than roughly 2e-308.

=== step === concept
## Log Turns Multiplication into Addition

Start with the three-seed example (`1, 1, 0`) at `p = 0.7`. Check the natural logarithm directly: `log(0.7 * 0.7 * 0.3)` gives `-1.917`, and `log(0.7) + log(0.7) + log(0.3)` gives the exact same `-1.917`.

That works because of the rule `log(a * b) = log(a) + log(b)`: multiplication becomes addition, which sidesteps **floating-point underflow**.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/lik-vs-loglik.svg" alt="Stacked charts showing raw likelihood and log-likelihood for 7 sprouts out of 10 seeds sharing a vertical dashed line through both peaks at p = 0.7" class="lesson-diagram">

Because `log(x)` strictly rises as its input `x` grows, bigger scores stay bigger (`0.2668 > 0.2150` stays `-1.32 > -1.54`), keeping the **log-likelihood** peak at the exact same `p = 0.7`. Every score here is negative because each probability lies below `1` (and `log(1) = 0`).

=== step === concept
## Run Log-Likelihood on 1,500 Seeds

Pass `log = TRUE` *inside* `dbinom()` rather than calling `log(prod(...))` afterward. Inside `dbinom()`, R computes each row's log-probability directly before tiny products can round down to `0` and trigger `log(0)`.

```r
# Compare raw products and log-likelihood sums on 1,500 seed rows
lot <- rep(c(1, 0), times = c(1020, 480))
c(
  raw_50 = prod(dbinom(lot, size = 1, prob = 0.50)),
  raw_68 = prod(dbinom(lot, size = 1, prob = 0.68)),
  raw_85 = prod(dbinom(lot, size = 1, prob = 0.85))
)
#> raw_50 raw_68 raw_85
#>      0      0      0
c(
  log_50 = sum(dbinom(lot, size = 1, prob = 0.50, log = TRUE)),
  log_68 = sum(dbinom(lot, size = 1, prob = 0.68, log = TRUE)),
  log_85 = sum(dbinom(lot, size = 1, prob = 0.85, log = TRUE))
)
#>     log_50     log_68     log_85
#> -1039.7208  -940.3042 -1076.3869
```

Every raw product collapses to `0`, giving no way to tell the three guesses apart.

On the log scale, `p = 0.68` sits highest at `-940.3042` (least negative). Both `p = 0.50` (`-1039.7208`) and `p = 0.85` (`-1076.3869`) fall much lower, marking them as far weaker explanations of 1,020 sprouts in 1,500 seeds.

=== step === quiz
## What Changes on the Log Scale?

When you switch from raw row-by-row likelihood `prod(dbinom(lot, 1, p))` to log-likelihood `sum(dbinom(lot, 1, p, log = TRUE))`, which statements are true?

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Nailed it. Taking logs turns products into sums, keeps large-batch scores finite, and leaves the peak at the exact same p. Because probabilities are at most 1, their logs are negative or zero.", "no":"Check each option against the stacked diagram and the 1,500-seed output: did the peak move, and were the log-likelihood numbers positive or negative?"}
- Multiplying row probabilities turns into adding log probabilities.
- The peak stays at the exact same candidate rate `p`.
- Scores stay non-zero and usable (instead of collapsing to 0) even across 1,500 seed rows.
- The peak shifts slightly toward `0.50`.
- Every log-likelihood score becomes positive.
::hint Think about the order of scores: since log() strictly rises as its input rises, does it move which candidate p scores highest?
::hint Remember that `log(p)` for any probability between 0 and 1 is negative.

=== step === concept
## Let R Climb Straight to the Peak

A `0.01` grid rounds your answer to two decimal places. To zoom straight onto the peak without building a giant vector, hand your log-likelihood function to `optimize()`.

```r
# Maximize the 1,500-seed log-likelihood with optimize()
lot <- rep(c(1, 0), times = c(1020, 480))
log_lik <- function(p) {
  sum(dbinom(lot, size = 1, prob = p, log = TRUE))
}
optimize(log_lik, interval = c(0.001, 0.999), maximum = TRUE)
#> $maximum
#> [1] 0.6800075
#>
#> $objective
#> [1] -940.3042
```

Three details matter here:

- `interval = c(0.001, 0.999)` keeps `p` strictly inside `(0, 1)`, avoiding `log(0)` at `p = 0` on the `1,020` sprouts and at `p = 1` (where `1 - p = 0`) on the `480` non-sprouts.
- `maximum = TRUE` is mandatory because `optimize()` searches for a **minimum** by default.
- `$maximum` gives the MLE (`0.6800075`), matching `1020 / 1500 = 0.68` within default stopping tolerance; `$objective` is the peak log-likelihood (`-940.3042`).

=== step === quiz
## Put the MLE Workflow in Order

Arrange these four actions from first to last to find a maximum likelihood estimate in R.

::reorder {"gate":true, "prompt":"Drag each card into the right order (first to last):", "ok":"Clean workflow. Start with the observed data, wrap the log-likelihood as a function of p, search or maximize over valid candidates, then read the winning parameter at the peak.", "no":"Think about dependencies: you need the observed data before scoring any candidate p, and you need the log-likelihood function before calling optimize()."}
- Hold the observed data vector fixed (for example, `lot`).
- Define a log-likelihood function that takes a candidate `p` and returns a summed log score.
- Pass that function to `optimize(..., maximum = TRUE)` over a valid interval.
- Read `$maximum` as your estimated parameter value at the peak.
::hint Which item has to exist before you can score a single candidate value of `p`?
::hint `$maximum` only exists after the search finishes running.

=== step === concept
## Grid Search vs. optimize()

In practice, you often use both tools together: sketch a coarse grid first to confirm the curve has one clean peak, then run `optimize()` to pinpoint it.

| Trait | Grid search + `which.max()` | `optimize(..., maximum = TRUE)` |
|---|---|---|
| Best for | Plotting the whole curve and spotting weird shapes | Getting a sharp peak fast in one parameter |
| Precision | Limited to your grid spacing (for example, `0.01`) | High precision inside your search interval |
| Watch-out | Large, dense grids do extra wasted evaluations | Minimizes by default if you omit `maximum = TRUE` |

=== step === tryit
## Estimate the Basil Germination Rate

A greenhouse test tray of **200 basil seeds** produces **154 sprouts** and 46 misses, stored in `basil`.

Define a log-likelihood function `log_lik(p)` using `dbinom()` with `log = TRUE`, then call `optimize()` over `c(0.001, 0.999)` with `maximum = TRUE` to find the MLE.

```r
# Basil germination test: 154 sprouts out of 200 seeds
basil <- rep(c(1, 0), times = c(154, 46))

# Define log_lik(p) and pass it to optimize() with maximum = TRUE

```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*>[ \\t])(?![\\s\\S]*\\n[ \\t]*>[ \\t])(?=[\\s\\S]*(?<!#[^\\n]*)(?:\\bfunction\\s*[(]|\\\\\\s*[(]))(?=(?=[\\s\\S]*(?<!#[^\\n]*)\\bsum\\s*[(])[\\s\\S]*(?<!#[^\\n]*)\\bdbinom\\s*[(](?![^)#]*\\bsize\\s*=\\s*(?!1(?![.\\d]))\\d)(?![^)#]*\\bbasil\\s*,\\s*(?!1(?![.\\d]))\\d)(?=[^)#]*\\bbasil\\b)[^)#]*\\blog\\s*=\\s*T(?:RUE)?\\b|[\\s\\S]*(?<!#[^\\n]*)\\bdbinom\\s*[(](?:(?=[^)#]*\\b154\\b)(?=[^)#]*\\b200\\b)[^)#]*\\blog\\s*=\\s*T(?:RUE)?\\b|(?=(?:[^()#]*[(][^()#]*[)])*[^()#]*\\bsum\\s*[(]\\s*basil\\s*[)])(?=(?:[^()#]*[(][^()#]*[)])*[^()#]*\\b(?:200|length\\s*[(]\\s*basil\\s*[)]))(?:[^()#]*[(][^()#]*[)])*[^()#]*\\blog\\s*=\\s*T(?:RUE)?\\b))(?=[\\s\\S]*(?<!#[^\\n]*)\\boptimi[sz]e\\s*[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*(?:[(][^()#]*[)][^()#]*)*[)][^()#]*)*[)][^()#]*)*\\bmaximum\\s*=\\s*T(?:RUE)?\\b)", "gate":true, "ok":"Well done. optimize() returns $maximum around 0.7700074, matching 154 / 200 = 0.77.", "no":"Make sure your code defines a function(p) using sum(dbinom(basil, size = 1, prob = p, log = TRUE)) (or the summary count dbinom(154, 200, p, log = TRUE)) and calls optimize() with maximum = TRUE."}
::hint Wrap `sum(dbinom(basil, size = 1, prob = p, log = TRUE))` inside `log_lik <- function(p) { ... }`.
::hint Remember to pass `interval = c(0.001, 0.999)` and `maximum = TRUE` to `optimize()`.
::solution
```r
# Complete MLE solution for 154 sprouts out of 200 basil seeds
basil <- rep(c(1, 0), times = c(154, 46))
log_lik <- function(p) {
  sum(dbinom(basil, size = 1, prob = p, log = TRUE))
}
optimize(log_lik, interval = c(0.001, 0.999), maximum = TRUE)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats::Binomial documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - usage of `dbinom()` and the `log = TRUE` argument.
- [R stats::optimize documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html) - one-dimensional optimization and `maximum = TRUE`.
- [R base::which.max documentation](https://stat.ethz.ch/R-manual/R-devel/library/base/html/which.min.html) - locating the index of a maximum on a candidate grid.
- [Wikipedia: Maximum likelihood estimation](https://en.wikipedia.org/wiki/Maximum_likelihood_estimation) - overview of likelihood, log-likelihood, and parameter estimation.

=== step === complete
## You Can Read and Locate an MLE

You can now flip from probability to likelihood by holding observed data fixed and scoring competing parameter values against it. You also know why real datasets move to log-likelihood so products become sums without floating-point underflow or a shifted peak.

Finally, you can locate that peak in R on a grid with `which.max()` and pinpoint it directly with `optimize(..., maximum = TRUE)`.
