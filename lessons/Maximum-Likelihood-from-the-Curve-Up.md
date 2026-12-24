---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "Flip probability into likelihood for fixed data, use log-likelihood to prevent underflow, and compute maximum likelihood estimates in R with grid search and optimize()."
catalog_blurb: "Flip probability into likelihood and compute estimates in R."
post_type: "LESSON"
curriculum_id: "4.20.2"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: 2
course_total: 7
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
lesson_access: "pro"
target_minutes: "12"
webr: true
mathjax: false
---

=== step === cover
## Maximum Likelihood Estimation

<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Bicycle helmet, quick-release chin-strap buckle, calibration pull-weight, and inspection clipboard" class="lesson-scene-img">

You work in the quality lab of a small cycling-gear maker, and a new shipment of quick-release helmet chin-strap buckles is waiting for sign-off. A faulty buckle puts riders in danger, while scrapping a sound batch stalls production for weeks and wastes thousands of dollars.

You clip 20 buckles from the batch onto a pull rig, tug each strap to test tension, and record whether the latch holds (**pass**) or pops open (**slip**). Each buckle is an independent pass-or-slip trial with some unknown true slip rate `p`.

The supplier's spec sheet promises a 10% slip rate (`p = 0.10`), so you expect about 2 slips out of 20. Instead, **6 out of 20 buckles slip open**. Which slip rate `p` best explains those 6 slips, and how do you find it reliably in R?

=== step === concept
## Start With Four Buckles

Before scoring all 20 buckles, try a tiny pilot pull of 4 buckles that produces the exact sequence **(pass, slip, pass, pass)**, or `k = 1` slip.

If each buckle slips with probability `p` and passes with probability `1 - p`, the probability of that exact sequence is `(1 - p) * p * (1 - p) * (1 - p)`, which simplifies to `p * (1 - p)^3`. Plug in four candidate values of `p` to see which one makes that pilot sequence easiest to explain:

| Candidate `p` | Exact sequence `p * (1 - p)^3` | Total `dbinom(1, 4, p)` |
| --- | --- | --- |
| 0.10 | 0.0729 | 0.2916 |
| 0.25 | 0.1055 | 0.4219 |
| 0.50 | 0.0625 | 0.2500 |
| 0.80 | 0.0064 | 0.0256 |

Both columns peak at `p = 0.25`. Calling `dbinom(1, 4, p)` simply multiplies every sequence score by `choose(4, 1) = 4`, the number of ways 1 slip can appear among 4 buckles. Because that factor does not depend on `p`, it lifts every candidate's score by the same multiple and leaves the winner unchanged.

=== step === concept
## Flipping Probability Into Likelihood

On the main batch of 20 buckles, you saw `k = 6` slips and want to weigh the supplier's claim (`p = 0.10`) against other candidate slip rates.

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/prob-vs-likelihood.svg" alt="Side-by-side charts comparing Probability with fixed p equals 0.10 and varying k against Likelihood with fixed k equals 6 and varying p, both reading 0.0089 at the pair k equals 6 and p equals 0.10" class="lesson-diagram">

The left panel asks a **probability** question: hold `p = 0.10` fixed and ask how likely each possible count `k` is before you test. The right panel flips the question into **likelihood**: hold the observed data (`k = 6` slips in 20 buckles) fixed and score every candidate `p` from `0.04` to `0.60`.

The candidate `p` sitting at the highest point of that curve is the **maximum likelihood estimate (MLE)**. Here, the curve peaks at `p = 0.30` with a score of `0.1916`, far above the supplier's `p = 0.10` score of `0.0089`.

=== step === quiz
## Check: Probability or Likelihood?

Pair each phrase with its description for the 20-buckle pull test.

::match {"gate":true, "prompt":"Pair each concept with what it holds fixed or measures.", "pairs":[["Probability question","Fixes p = 0.10, varies slip count k"],["Likelihood question","Fixes k = 6 slips, varies candidate p"],["MLE","Candidate p at the highest point of the curve"],["Supplier claim at k = 6","Scores 0.0089, well below the peak"]], "ok":"Exact match. Probability varies outcomes for one fixed parameter, whereas likelihood varies candidate parameters for your fixed observed data.", "no":"Check which quantity stays fixed in each case: probability fixes p = 0.10, while likelihood fixes the observed k = 6 slips."}
::hint Ask yourself whether you are predicting future counts k (probability) or scoring candidate values of p after seeing k = 6 (likelihood).

=== step === concept
## Same Number, Different Axis

Notice that the pair `(k = 6, p = 0.10)` returned the exact same number `0.0089` on both panels of our comparison diagram, read along a different axis.

Unlike probabilities across possible counts for one fixed `p`, likelihood scores across candidate values of `p` do not need to sum to 1. For example, scoring just six tight candidates near the peak (`0.28` to `0.33`) already adds up to `1.1329`, well above `1`:

| Candidate `p` | `0.28` | `0.29` | `0.30` | `0.31` | `0.32` | `0.33` | Sum |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Likelihood | `0.1879` | `0.1907` | `0.1916` | `0.1907` | `0.1881` | `0.1839` | **1.1329** |

Each candidate `p` is a separate scenario rather than competing outcomes of one fixed distribution, so those scores have no reason to total 1.

=== step === concept
## Check the Lab Numbers in R

Run this code to reproduce both panels from the 20-buckle test in R using `dbinom()`. The first table fixes `prob = 0.10` and varies `k`, the second fixes `k = 6` and varies `prob`, and the final line prints the ratio comparing `p = 0.30` with `p = 0.10`.

```r
# Compare fixed-p probabilities with fixed-data likelihoods for 20 buckles
k_vals <- c(0, 2, 4, 6, 8)
data.frame(k = k_vals, prob = round(dbinom(k_vals, size = 20, prob = 0.10), 4))
#>   k   prob
#> 1 0 0.1216
#> 2 2 0.2852
#> 3 4 0.0898
#> 4 6 0.0089
#> 5 8 0.0004

p_vals <- seq(0.10, 0.50, by = 0.05)
data.frame(p = p_vals, lik = round(dbinom(6, size = 20, prob = p_vals), 4))
#>      p    lik
#> 1 0.10 0.0089
#> 2 0.15 0.0454
#> 3 0.20 0.1091
#> 4 0.25 0.1686
#> 5 0.30 0.1916
#> 6 0.35 0.1712
#> 7 0.40 0.1244
#> 8 0.45 0.0746
#> 9 0.50 0.0370

round(dbinom(6, size = 20, prob = 0.30) / dbinom(6, size = 20, prob = 0.10), 1)
#> [1] 21.6
```

The first table peaks at `k = 2` (`0.2852`), while the second peaks at `p = 0.30` (`0.1916`). Under the observed data of 6 slips in 20 buckles, `p = 0.30` scores **21.6 times** higher (computed from unrounded scores) than the supplier's claimed `p = 0.10`.

=== step === widget
## Explore the Likelihood Curve

Below are the likelihood scores for `k = 6` slips out of `n = 20` tested buckles across nine candidate slip rates from `0.10` to `0.50`.

Start on **bar** to read each candidate cleanly, then switch to **line** to see the curve rise toward the peak and fall away on both sides. Press **Run** to draw the same plot with R.

::widget chart-plotter {"data":[{"x":0.1,"y":0.0089},{"x":0.15,"y":0.0454},{"x":0.2,"y":0.1091},{"x":0.25,"y":0.1686},{"x":0.3,"y":0.1916},{"x":0.35,"y":0.1712},{"x":0.4,"y":0.1244},{"x":0.45,"y":0.0746},{"x":0.5,"y":0.037}],"geoms":["bar","line"],"x":"p","y":"likelihood","code":{"bar":"ggplot(df, aes(factor(p), likelihood)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Candidate slip rate (p)\", y = \"Likelihood\")","line":"ggplot(df, aes(p, likelihood)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Candidate slip rate (p)\", y = \"Likelihood\")"}}

=== step === quiz
## Quick Check: Read the Peak

Use the slider to place the maximum likelihood estimate for our 20-buckle batch with 6 slips.

::slider-guess {"gate":true, "min":0.05, "max":0.55, "step":0.01, "start":0.10, "answer":0.30, "tol":0.02, "label":"Candidate slip rate p at the peak of the curve", "unit":"", "ok":"Right on the peak at p = 0.30, where dbinom(6, 20, p) reaches 0.1916.", "no":"Look at the tallest bar and the top of the curve for 6 slips in 20 buckles. Its exact position is 6 divided by 20."}
::hint Compare the heights at 0.25 (0.1686), 0.30 (0.1916), and 0.35 (0.1712).

=== step === quiz
## Check: What Does Likelihood Mean?

Suppose `dbinom(6, size = 20, prob = 0.30)` equals `0.1916`. What does that number actually mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Likelihood reads the same binomial probability as a score for p = 0.30: if the true slip rate really were 0.30, you would observe 6 slips in 20 buckles about 19.16% of the time.", "no":"Be careful not to flip what is conditioned on. The value 0.1916 is the probability of observing 6 slips assuming p = 0.30, not the probability that p itself equals 0.30."}
- There is a 19.16% probability that the true slip rate p equals 0.30.
- If the true slip rate were 0.30, you would observe 6 slips in 20 buckles 19.16% of the time.
- 19.16% of all buckles in future batches are guaranteed to slip open.
- The supplier's claim of 0.10 has a 19.16% chance of being right.
::hint Ask which quantity is being assumed inside `dbinom(6, size = 20, prob = 0.30)` before any number comes out.

=== step === concept
## Scoring One Row at a Time
::prose-only explains why real-world MLE multiplies individual row scores before the next slide shows underflow

A 20-buckle lab test stayed easy to score with a single summary count. In most real-world datasets, though, rows are continuous measurements or come from varying test conditions that cannot collapse into one count.

In those settings, maximum likelihood scores each independent row (a probability for counts, or a density curve height for continuous measurements) and multiplies those scores together.

We can rehearse that general row-by-row recipe on our buckle counts, even though identical pass/slip trials could still use `dbinom(k, size = n, prob = p)`. Code each buckle `1 = slip` or `0 = pass`, which is one trial per row (`size = 1` inside `dbinom()`).

=== step === concept
## When Multiplication Hits Zero

Multiplying coded rows gives the probability of one specific sequence without the `choose(20, 6) = 38,760` arrangements. At `p = 0.30`, that drops the 20-buckle score from `0.1916` to `0.30^6 * 0.70^14` (about `4.9 * 10^-6`), leaving the winning `p` unchanged.

Now scale that row-by-row product from 20 buckles to a full-year warehouse audit of **1,500 buckles**, where **450 slipped** (still 30%):

| Batch | Coded rows | Product at `p = 0.30` | Approximate value |
| --- | --- | --- | --- |
| Lab test (20 buckles) | 6 ones, 14 zeros | `0.30^6 * 0.70^14` | `4.9 * 10^-6` |
| Warehouse audit (1,500 buckles) | 450 ones, 1,050 zeros | `0.30^450 * 0.70^1050` | `10^-398` |

That falls below the smallest positive number R can store (about `5 * 10^-324`, written `5e-324`). R rounds the product down to exact `0`. That failure is called **numerical underflow**, and it erases the peak completely.

=== step === concept
## Watching Underflow Happen in R

Here is that 1,500-buckle warehouse audit (`450` slips coded `1`, `1,050` passes coded `0`) in R. Three small helpers build the table:

- `rep(value, times)` repeats `1` or `0` to build the row-level data.
- `prod()` multiplies all 1,500 individual probabilities together.
- `sapply()` runs our one-line helper `row_prod` once for each candidate in `p_try` and collects the results.

```r
# Multiply 1,500 individual buckle probabilities to expose underflow
slips_1500 <- c(rep(1, 450), rep(0, 1050))
p_try <- c(0.10, 0.25, 0.30, 0.35, 0.50)
row_prod <- function(p) prod(dbinom(slips_1500, size = 1, prob = p))
prod_scores <- sapply(p_try, row_prod)
data.frame(p = p_try, raw_product = prod_scores)
#>      p raw_product
#> 1 0.10           0
#> 2 0.25           0
#> 3 0.30           0
#> 4 0.35           0
#> 5 0.50           0
```

Every candidate ties at `0`, so the raw product cannot tell `p = 0.30` apart from `p = 0.10` or `p = 0.50`.

=== step === quiz
## Check: Why Every Score Hit Zero

Why did `raw_product` print `0` for all five candidate slip rates in the 1,500-buckle audit?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Multiplying 1,500 probabilities drops near 10^-398, below R's smallest positive number (about 5e-324), so every score rounds to 0 and hides the peak.", "no":"Nothing is broken in dbinom() and p = 0.30 is not impossible. Think about how tiny the product becomes when you multiply 1,500 probabilities below 1."}
- `dbinom()` stops working whenever `size = 1` is passed with more than 1,000 rows.
- Multiplying 1,500 probabilities drops below R's smallest positive number and rounds to zero, erasing the peak.
- Every candidate slip rate between 0.10 and 0.50 is impossible when 450 out of 1,500 buckles slip.
- `sapply()` cannot return decimals smaller than 0.01 inside a `data.frame()`.
::hint Compare the size of `0.30^450 * 0.70^1050` with the smallest positive number R can store (`5e-324`).

=== step === concept
## Switch to Log-Likelihood

Before returning to rescue the 1,500-buckle audit, look at what the natural logarithm (`log()`) does to two familiar numbers:

`log(0.30 * 0.70) = log(0.30) + log(0.70)` (`-1.561 = -1.204 + (-0.357)`).

Now apply `log()` to the 20-buckle batch (6 slips) for the peak `p = 0.30` and the supplier's claim `p = 0.10`:

| Candidate `p` | Raw likelihood (`dbinom`) | Log-likelihood (`log(dbinom)`) |
| --- | --- | --- |
| `p = 0.30` | `0.191639` | `-1.652` |
| `p = 0.10` | `0.008867` | `-4.725` |

Those numbers reflect two rules at once:

1. **Products become sums:** `log(a * b) = log(a) + log(b)`. Adding 1,500 manageable negative numbers stays comfortably away from zero.
2. **The peak stays in the exact same spot:** `log()` is strictly increasing, so whenever score A is greater than score B, `log(A)` is greater than `log(B)`.

=== step === concept
## Reading the Log-Likelihood Curve

Compare the raw likelihood curve and the log-likelihood curve for our 20-buckle batch (6 slips) side by side:

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/likelihood-vs-loglik.svg" alt="Raw likelihood curve versus log-likelihood curve for 6 slips in 20 buckles, both peaking at p equals 0.30" class="lesson-diagram">

Because probabilities sit between `0` and `1`, log-likelihood values are **0 or negative**, so negative values closer to zero win: on the right panel, `p = 0.30` at `-1.652` still beats `p = 0.10` at `-4.725`.

=== step === concept
## Rescue the 1,500-Buckle Audit in R

Now bring log-likelihood back from the 20-buckle curve to the 1,500-buckle audit (`450` slips).

Passing `log = TRUE` inside `dbinom()` computes log-probabilities directly (without first forming tiny raw probabilities), so the score never underflows to zero. Using `sapply()`, sum those 1,500 log-probabilities for each candidate in `p_try`:

```r
# Add individual log-probabilities instead of multiplying raw values
slips_1500 <- c(rep(1, 450), rep(0, 1050))
p_try <- c(0.10, 0.25, 0.30, 0.35, 0.50)
log_scores <- sapply(p_try, function(p) sum(dbinom(slips_1500, size = 1, prob = p, log = TRUE)))
data.frame(p = p_try, log_lik = round(log_scores, 2))
#>      p  log_lik
#> 1 0.10 -1146.79
#> 2 0.25  -925.90
#> 3 0.30  -916.30
#> 4 0.35  -924.74
#> 5 0.50 -1039.72
```

Every candidate now has a sharp, distinct score, and `p = 0.30` at `-916.30` beats `p = 0.10` at `-1146.79` because `-916.30` sits much closer to zero.

=== step === quiz
## Check: Reading Log-Likelihood Scores

Select every statement that is true when you switch from raw likelihood to log-likelihood.

::multi-select {"correct":[1,2], "gate":true, "ok":"Spot on. Taking the log turns fragile products into stable sums and preserves the exact ordering of every candidate, so the peak stays put.", "no":"Remember two facts: log() is strictly increasing (so the peak never moves), and negative numbers closer to zero are larger (-916.30 is higher than -1146.79)."}
- Turning multiplication into addition keeps large-sample scores from underflowing to zero.
- The candidate parameter value at the peak stays the exact same.
- The best candidate is the most negative number, such as -1146.79 instead of -916.30.
- Because `log()` rescales the vertical axis, the curve always peaks at 0.50.
::hint Check whether `-916.30` is greater than or less than `-1146.79` on a number line.

=== step === concept
## From Row Sums Back to Summary Counts
::prose-only bridges row-level log-likelihood sums back to summary-count dbinom() before running a grid search

Now that log-likelihood keeps scores stable, how do you search across an entire range of candidate `p` values instead of checking five guesses by hand?

Return to the 20-buckle batch (`k = 6, n = 20`), where you already know the total count. Instead of summing 20 individual `size = 1` rows, you can call `dbinom(6, size = 20, prob = p, log = TRUE)` directly.

Because `log()` turns the `choose(20, 6)` multiplier into an added constant, that summary call simply shifts every score up by `log(choose(20, 6))`, about `10.565`. That shift does not depend on `p`, so the peak stays in the exact same spot.

=== step === concept
## Search a Grid of Candidates in R

To scan a full range of candidate slip rates at once, build a vector of evenly spaced values called a **grid** (`p_grid`) and pass it to `dbinom(..., log = TRUE)`.

Notice that `which.max()` returns the **position** (index) of the largest score rather than the parameter value itself, so you pass that index back inside `p_grid[...]`. Below, `p_hat` is shorthand for "estimated `p`":

```r
# Score a grid of candidate slip rates for 6 slips in 20 buckles
p_grid <- seq(0.05, 0.95, by = 0.05)
scores <- dbinom(6, size = 20, prob = p_grid, log = TRUE)
best_idx <- which.max(scores)
c(index = best_idx, p_hat = p_grid[best_idx], log_lik = round(scores[best_idx], 3))
#>   index   p_hat log_lik 
#>   6.000   0.300  -1.652
```

Index `6` (printed `6.000` to match the decimals of the other entries in `c()`) points straight to `p_hat = 0.300` with `log_lik = -1.652`, matching the peak of our curve.

=== step === quiz
## Predict: What which.max() Returns

What does this short R snippet print?

::predict {"correct":2, "gate":true, "code":"p_grid <- seq(0.10, 0.50, by = 0.10)\nscores <- dbinom(6, size = 20, prob = p_grid, log = TRUE)\nwhich.max(scores)", "ok":"Right! The highest score is at p = 0.30, which sits at position 3 of p_grid. To retrieve 0.30 itself, you index p_grid[which.max(scores)].", "no":"Watch what which.max() actually returns: the integer position inside scores, not the parameter value in p_grid and not the log-likelihood height."}
- 0.30
- 3
- -1.652
- 5
::hint Write out the five elements of `p_grid`: `0.10`, `0.20`, `0.30`, `0.40`, `0.50`, and count which slot holds `0.30`.

=== step === tryit
## Try It: Grid Search on a Cold-Weather Batch

A cold-weather test of **25 buckles** produces **7 slips**. Complete the two blanks below to compute the binomial log-likelihood for every candidate in `p_grid` and pull out the winning estimate `p_hat`.

Use `dbinom()` with `log = TRUE` for `ll_scores`, then index `p_grid` with `which.max()` for `p_hat`.

```r
# Search a grid of candidate slip rates for 7 slips in 25 buckles
p_grid <- seq(0.01, 0.99, by = 0.01)
ll_scores <- ____
p_hat <- ____
p_hat
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_grid[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_grid[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_scores[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ll_scores[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_hat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_hat[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bll_scores\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ll_scores[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_scores[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_grid\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_grid[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_grid[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?seq[ \\t]*[(][^\\n)]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_scores[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?dbinom\\s*[(]\\s*(?=\\S)(?:(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)(?:size\\s*=\\s*(?=\\S))?25\\s*,\\s*(?=\\S)(?:prob\\s*=\\s*(?=\\S))?p_grid\\s*,\\s*(?=\\S)(?:log\\s*=\\s*(?=\\S))?(?:TRUE|T)|(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)(?:size\\s*=\\s*(?=\\S))?25\\s*,\\s*(?=\\S)log\\s*=\\s*(?=\\S)(?:TRUE|T)\\s*,\\s*(?=\\S)(?:prob\\s*=\\s*(?=\\S))?p_grid|(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)log\\s*=\\s*(?=\\S)(?:TRUE|T)\\s*,\\s*(?=\\S)(?:size\\s*=\\s*(?=\\S))?25\\s*,\\s*(?=\\S)(?:prob\\s*=\\s*(?=\\S))?p_grid|log\\s*=\\s*(?=\\S)(?:TRUE|T)\\s*,\\s*(?=\\S)(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)(?:size\\s*=\\s*(?=\\S))?25\\s*,\\s*(?=\\S)(?:prob\\s*=\\s*(?=\\S))?p_grid|(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)(?=(?:[^(),]*,){0,2}\\s*size\\s*=\\s*(?=\\S)25\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*prob\\s*=\\s*(?=\\S)p_grid\\s*[,)])(?=(?:[^(),]*,){0,2}\\s*log\\s*=\\s*(?=\\S)(?:TRUE|T)\\s*[,)])(?:[^(),]+,){2}[^(),]+|(?=(?:[^(),]*,){0,3}\\s*x\\s*=\\s*(?=\\S)7\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*size\\s*=\\s*(?=\\S)25\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*prob\\s*=\\s*(?=\\S)p_grid\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*log\\s*=\\s*(?=\\S)(?:TRUE|T)\\s*[,)])(?:[^(),]+,){3}[^(),]+)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?=\\S)(?:stats::)?dbinom\\s*[(]\\s*(?=\\S)(?:(?:x\\s*=\\s*(?=\\S))?7\\s*,\\s*(?=\\S)(?:size\\s*=\\s*(?=\\S))?25\\s*,\\s*(?=\\S)(?:prob\\s*=\\s*(?=\\S))?p_grid(?:\\s*,\\s*(?=\\S)(?:log\\s*=\\s*(?=\\S))?(?:FALSE|F))?|(?=(?:[^(),]*,){0,3}\\s*x\\s*=\\s*(?=\\S)7\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*size\\s*=\\s*(?=\\S)25\\s*[,)])(?=(?:[^(),]*,){0,3}\\s*prob\\s*=\\s*(?=\\S)p_grid\\s*[,)])(?:(?:[^(),]+,){2}[^(),]+|(?=(?:[^(),]*,){0,3}\\s*log\\s*=\\s*(?=\\S)(?:FALSE|F)\\s*[,)])(?:[^(),]+,){3}[^(),]+))\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_hat[ \\t]*(?:<-|=)[ \\t]*(?:p_grid[ \\t]*\\x5B[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*ll_scores[ \\t]*[)][ \\t]*\\x5D)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate": true,"ok": "Nice work! The cold-weather batch peaks cleanly at p_hat = 0.28, matching 7 slips out of 25 buckles.","no": "Check both lines: score all candidates with dbinom(7, size = 25, prob = p_grid, log = TRUE), then assign p_hat <- p_grid[which.max(ll_scores)]."}
::hint Pass `7`, `size = 25`, `prob = p_grid`, and `log = TRUE` to `dbinom()` to store the log-likelihood scores in `ll_scores`.
::hint Use `which.max(ll_scores)` inside square brackets on `p_grid` so `p_hat` receives the parameter value rather than its index.
::solution
```r
# Search a grid of candidate slip rates for 7 slips in 25 buckles
p_grid <- seq(0.01, 0.99, by = 0.01)
ll_scores <- dbinom(7, size = 25, prob = p_grid, log = TRUE)
p_hat <- p_grid[which.max(ll_scores)]
p_hat
#> [1] 0.28
```

=== step === concept
## When a Coarse Grid Misses the Peak

Grid search is only as sharp as its spacing. Our first batch hit `0.30` dead-on only because `6 / 20` landed on a multiple of `0.05`.

Now test a follow-up batch of **32 buckles with 7 slips**.

For a binomial count, the true peak always lands at the sample proportion `k / n` (matching `1 / 4 = 0.25`, `6 / 20 = 0.30`, and `7 / 25 = 0.28` earlier), giving a target of `7 / 32 = 0.21875` to check our search against.

Compare a coarse grid spaced by `0.05` against a fine grid spaced by `0.001`:

```r
# Compare coarse and fine grids on 7 slips out of 32 buckles
ll_32 <- function(p) dbinom(7, size = 32, prob = p, log = TRUE)
coarse_grid <- seq(0.05, 0.95, by = 0.05)
fine_grid <- seq(0.001, 0.999, by = 0.001)
c(
  coarse = coarse_grid[which.max(ll_32(coarse_grid))],
  fine = fine_grid[which.max(ll_32(fine_grid))],
  exact = 7 / 32
)
#>  coarse    fine   exact 
#> 0.20000 0.21900 0.21875
```

The coarse grid misses by nearly two percentage points (`0.20` vs `0.21875`), and the fine grid evaluates 999 points just to reach three decimals. Next, let R zoom straight into the peak automatically.

=== step === concept
## Find the Peak With optimize()

R's built-in `optimize()` searches a continuous 1-parameter function over a chosen interval and narrows in on the peak in just a handful of evaluations.

Two details prevent the most common bugs:

- Keep the interval strictly inside `(0, 1)`, such as `c(0.001, 0.999)`, so `log(p)` and `log(1 - p)` stay finite instead of hitting `log(0) = -Inf` at `0` or `1`.
- Always pass `maximum = TRUE`. By default, `optimize()` searches for a **minimum**, which on this curve slides down to the worst boundary instead of climbing to the peak.

```r
# Find the log-likelihood peak for 7 slips in 32 buckles with optimize()
ll_32 <- function(p) dbinom(7, size = 32, prob = p, log = TRUE)
fit_32 <- optimize(ll_32, interval = c(0.001, 0.999), maximum = TRUE)
fit_32
# Forgetting maximum = TRUE searches for the worst fit instead
wrong_32 <- optimize(ll_32, interval = c(0.001, 0.999))
round(wrong_32$minimum, 4)
#> $maximum
#> [1] 0.218736
#> 
#> $objective
#> [1] -1.781089
#> 
#> [1] 0.9989
```

Read the estimate from `$maximum` (`0.218736`) and the log-likelihood height at that peak from `$objective` (`-1.781089`). Without `maximum = TRUE`, R names the returned slot `$minimum` and returns `0.9989`, at the upper boundary (`99.9%` slips instead of `~22%`).

=== step === quiz
## Check: Spot the optimize() Requirements

Complete the sentence with the three choices that keep `optimize()` working properly.

::fill-blank {"gate":true, "prompt":"To maximize a binomial log-likelihood with optimize(), keep the interval inside (0, 1) so ___ stays finite, pass ___ to climb to the peak instead of the valley, and read your estimate from ___.", "blanks":["log(p)","maximum = TRUE","$maximum"], "bank":["log(p)","maximum = TRUE","$maximum","$objective","maximum = FALSE","dbinom"], "ok":"All three locked in: stay away from 0 and 1 so log(p) stays finite, set maximum = TRUE, and pull the estimate from $maximum.", "no":"Think about what breaks at p = 0, what optimize() does by default, and which list slot holds the parameter value rather than the score."}
::hint Remember that `$objective` holds the log-likelihood height, not the parameter estimate `p`.

=== step === tryit
## Try It: Estimate With optimize()

In a freezing-rain test, **11 out of 38 buckles slipped**. The 1-argument log-likelihood function `ll_rain` is already defined below. Use `optimize()` with a safe interior interval and `maximum = TRUE` to store the result in `fit`, so `fit$maximum` prints the MLE.

```r
# Maximize the binomial log-likelihood for 11 slips in 38 buckles
ll_rain <- function(p) dbinom(11, size = 38, prob = p, log = TRUE)
fit <- ____
fit$maximum
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_rain[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ll_rain[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:(?!\\bll_rain\\b)[^\\n#;])*\\bll_rain\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ll_rain[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_rain[ \\t]*(?:<-|=)[ \\t]*(?:function\\s*[(]\\s*(?=\\S)[A-Za-z.][\\w.]*\\s*[)]\\s*(?:\\{\\s*(?=\\S))?(?:stats::)?dbinom\\s*[(][^()]*\\blog\\s*=\\s*(?=\\S)(?:TRUE|T)(?![\\w.])[^()]*[)](?:\\s*\\})?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?optimi[sz]e\\s*[(]\\s*(?:(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*,\\s*(?:(?:[^(),]|[(][^()]*[)])+,){0,2}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*[,)])(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*(?:interval\\s*=\\s*)?c\\s*[(][^()]+[)]\\s*,\\s*(?:(?:[^(),]|[(][^()]*[)])+,){0,2}\\s*(?:interval\\s*=\\s*)?c\\s*[(][^()]+[)]\\s*[,)])(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*maximum\\s*=(?:[^(),])*,(?:(?:[^(),]|[(][^()]*[)])+,){0,2}\\s*maximum\\s*=)(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*tol\\s*=(?:[^(),])*,(?:(?:[^(),]|[(][^()]*[)])+,){0,2}\\s*tol\\s*=)(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*[,)])(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])\\s*[,)])(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*(?:interval\\s*=\\s*)?c\\s*[(]\\s*(?:(?:0?\\.(?:0+[1-9]\\d*|1\\d*|2(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:1(?:\\.\\d+)?|2(?:\\.(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*))\\s*,\\s*(?:0?\\.(?:289[5-9]\\d*|29\\d*|[3-9]\\d*)|(?:2\\.(?:89[5-9]\\d*|9\\d*)|[3-9](?:\\.\\d+)?)[eE]-0*1|1\\s*-\\s*(?:0?\\.(?:0+[1-9]\\d*|[1-6]\\d*|7(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:[1-6](?:\\.\\d+)?|7(?:\\.(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*)))|(?:0?\\.(?:289[5-9]\\d*|29\\d*|[3-9]\\d*)|(?:2\\.(?:89[5-9]\\d*|9\\d*)|[3-9](?:\\.\\d+)?)[eE]-0*1|1\\s*-\\s*(?:0?\\.(?:0+[1-9]\\d*|[1-6]\\d*|7(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:[1-6](?:\\.\\d+)?|7(?:\\.(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*)))\\s*,\\s*(?:0?\\.(?:0+[1-9]\\d*|1\\d*|2(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:1(?:\\.\\d+)?|2(?:\\.(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*)))\\s*[)]\\s*[,)])(?:(?:f\\s*=\\s*)?ll_rain(?![\\w.])|(?:interval\\s*=\\s*)?c\\s*[(][^()]+[)]|maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])|tol\\s*=\\s*(?:0?\\.0*[1-9]\\d*|[1-9]\\d*(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?(?![\\w.]))(?:\\s*,\\s*(?:(?:f\\s*=\\s*)?ll_rain(?![\\w.])|(?:interval\\s*=\\s*)?c\\s*[(][^()]+[)]|maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])|tol\\s*=\\s*(?:0?\\.0*[1-9]\\d*|[1-9]\\d*(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?(?![\\w.]))){2,3}|(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*,\\s*(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*[,)])(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*lower\\s*=[^(),]*,(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*lower\\s*=)(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*upper\\s*=[^(),]*,(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*upper\\s*=)(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*maximum\\s*=[^(),]*,(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*maximum\\s*=)(?!(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*tol\\s*=[^(),]*,(?:(?:[^(),]|[(][^()]*[)])+,){0,3}\\s*tol\\s*=)(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*(?:f\\s*=\\s*)?ll_rain(?![\\w.])\\s*[,)])(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])\\s*[,)])(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*lower\\s*=\\s*(?:0?\\.(?:0+[1-9]\\d*|1\\d*|2(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:1(?:\\.\\d+)?|2(?:\\.(?:[0-7]\\d*|8(?:[0-8]\\d*|9(?:[0-3]\\d*|40*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*))\\s*[,)])(?=(?:(?:[^(),]|[(][^()]*[)])+,){0,4}\\s*upper\\s*=\\s*(?:0?\\.(?:289[5-9]\\d*|29\\d*|[3-9]\\d*)|(?:2\\.(?:89[5-9]\\d*|9\\d*)|[3-9](?:\\.\\d+)?)[eE]-0*1|1\\s*-\\s*(?:0?\\.(?:0+[1-9]\\d*|[1-6]\\d*|7(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)|(?:[1-9](?:\\.\\d+)?[eE]-0*(?:[2-9]|[1-9]\\d+)|(?:[1-6](?:\\.\\d+)?|7(?:\\.(?:0\\d*|1(?:0(?:[0-4]\\d*|50*)?)?)?)?)[eE]-0*1|0\\.0*[1-9]\\d*[eE]-0*[1-9]\\d*)))\\s*[,)])(?:(?:f\\s*=\\s*)?ll_rain(?![\\w.])|lower\\s*=\\s*[^,()]+|upper\\s*=\\s*[^,()]+|maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])|tol\\s*=\\s*(?:0?\\.0*[1-9]\\d*|[1-9]\\d*(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?(?![\\w.]))(?:\\s*,\\s*(?:(?:f\\s*=\\s*)?ll_rain(?![\\w.])|lower\\s*=\\s*[^,()]+|upper\\s*=\\s*[^,()]+|maximum\\s*=\\s*(?:TRUE|T)(?![\\w.])|tol\\s*=\\s*(?:0?\\.0*[1-9]\\d*|[1-9]\\d*(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?(?![\\w.]))){3,4})\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate": true,"ok": "Nailed it! optimize() returns 0.2894722, right on top of the exact ratio 11 / 38 = 0.2894737.","no": "Call optimize(ll_rain, interval = c(0.001, 0.999), maximum = TRUE) and assign the result to fit."}
::hint Pass three arguments to `optimize()`: `ll_rain`, `interval = c(0.001, 0.999)`, and `maximum = TRUE`.
::hint Make sure you include `maximum = TRUE` so `optimize()` searches for the peak rather than the minimum.
::solution
```r
# Maximize the binomial log-likelihood for 11 slips in 38 buckles
ll_rain <- function(p) dbinom(11, size = 38, prob = p, log = TRUE)
fit <- optimize(ll_rain, interval = c(0.001, 0.999), maximum = TRUE)
fit$maximum
#> [1] 0.2894722
```

=== step === concept
## Check Your Estimate Against k / n

For a binomial model, the peak of the log-likelihood always matches the observed sample proportion `k / n`. Below, `seq_len(nrow(batches))` creates row indices `1, 2, 3` so `sapply()` runs `optimize()` once per batch and checks these three tested batches side by side:

```r
# Build a 3-row summary table comparing optimize() against k / n
batches <- data.frame(batch = c("Initial", "Follow-up", "Freezing rain"),
                      slips = c(6, 7, 11),
                      tested = c(20, 32, 38))
mle <- sapply(seq_len(nrow(batches)), function(i) {
  ll <- function(p) dbinom(batches$slips[i], size = batches$tested[i], prob = p, log = TRUE)
  optimize(ll, interval = c(0.001, 0.999), maximum = TRUE)$maximum
})
batches$mle <- round(mle, 4)
batches$k_over_n <- round(batches$slips / batches$tested, 4)
batches
#>           batch slips tested    mle k_over_n
#> 1       Initial     6     20 0.3000   0.3000
#> 2     Follow-up     7     32 0.2187   0.2188
#> 3 Freezing rain    11     38 0.2895   0.2895
```

Notice the tiny fourth-decimal gap on the follow-up batch: `optimize()` stops once it gets within its default tolerance of about `0.0001`, so `0.218736` rounds to `0.2187` while exact `7 / 32 = 0.21875` rounds to `0.2188`.

You might wonder why we built a grid and called `optimize()` when `k / n` is so simple. The binomial model is your checkable warm-up: whenever a future model has no tidy one-line formula, the exact same recipe (write the log-likelihood, maximize it) still works without changing a habit.

Back in the cycling-gear lab, all three batches' best-fitting slip rates land between `21.9%` and `30.0%`, well above the supplier's `10%` spec. That gives the team clear evidence to hold the shipment and inspect the latch mold.

=== step === quiz
## Check: Order the MLE Workflow

Drag these four actions into the order you run them when estimating a parameter by maximum likelihood in R.

::reorder {"gate":true, "prompt":"Arrange the four steps from start to finish.", "ok":"Clean workflow! Writing the log-likelihood first, checking a rough grid, running optimize() with maximum = TRUE, and verifying $maximum keeps your estimates reliable on any 1-parameter model.", "no":"Start by writing the log-likelihood from the fixed data, then inspect a rough grid before asking optimize() to polish the peak and checking $maximum."}
- Fix the observed data and write the log-likelihood as a function of the candidate parameter.
- Score a rough grid of candidates to see where the peak sits before refining.
- Call optimize() with maximum = TRUE over an interior interval where log(p) stays finite.
- Read the estimate from $maximum and confirm it makes sense against the observed data.
::hint You need a log-likelihood function before you can score a grid, and you want `optimize()` to refine the peak before reading `$maximum`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution (dbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - official reference for binomial probabilities and the `log = TRUE` argument.
- [R Documentation: One-Dimensional Optimization (optimize)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html) - details on `interval`, `maximum = TRUE`, `$maximum`, `$objective`, and stopping tolerance.
- [NIST/SEMATECH e-Handbook of Statistical Methods: Maximum Likelihood](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3652.htm) - concise overview of likelihood functions and practical estimation trade-offs.
- [Penn State STAT 415: Introduction to Mathematical Statistics](https://online.stat.psu.edu/stat415/) - open-access course notes covering maximum likelihood estimation conceptually and in R.

=== step === complete
## You Found the Peak

You flipped fixed-parameter probability into fixed-data likelihood, watched raw products underflow to zero on a 1,500-buckle audit, and switched to log-likelihood so sums stay stable without moving the peak. In R, you scored grids with `dbinom(..., log = TRUE)` and `which.max()`, then sharpened estimates with `optimize()` and `maximum = TRUE`, verifying every buckle batch against `k / n`.
