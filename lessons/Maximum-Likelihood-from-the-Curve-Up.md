---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
description: "Estimate an unknown probability by holding the data fixed, scoring candidates with log-likelihood, and finding the peak in R with grid search and optimise()."
keywords: "maximum likelihood estimation, MLE, log-likelihood, dbinom, optimise, grid search, binomial likelihood, R"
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
catalog_blurb: "Score candidate parameters against fixed data and locate the peak with log-likelihood."
target_minutes: "7"
---

=== step === cover
## Maximum Likelihood Estimation
<img src="www/lesson-scenes/Maximum-Likelihood-from-the-Curve-Up.svg" alt="Three cold-brew bottles in a wooden tray beside an analog pressure gauge" class="lesson-scene-img">

Nadia runs a small cold-brew bottling line and just swapped in a new capping head. She pulls **20 bottles** off the belt and tests each seal under a pressure gauge: **14 pass** cleanly, and 6 leak.

She needs a defensible estimate of the new capper's true seal rate, plus a method that still works on a full week of bottles:

- Which candidate seal rate makes 14 passes out of 20 most plausible?
- How do you locate that rate in R when multiplying hundreds or thousands of tiny probabilities collapses to zero?

=== step === concept
## Flipping What Stays Fixed

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/probability-vs-likelihood.svg" alt="Side-by-side chart contrasting probability bars summing to 1 with p fixed at 0.50 against a likelihood curve over p with k fixed at 14 of 20" class="lesson-diagram">

The orange highlight marks the exact same calculation (`k = 14` passes out of `20` bottles when `p = 0.50`, giving `0.037`), read in two opposite directions:

- **Probability** holds the seal rate fixed (here `p = 0.50`) and varies the outcome (`0` to `20` passing bottles). The 21 bars cover every possible result, so they sum to `1`.
- **Likelihood** flips the roles: it holds the observed data fixed (`14` of `20`) and varies the candidate seal rate `p` from `0` to `1`. Those scores rank how plausible each candidate makes your data, and they do **not** sum to `1`.

When you see `p = 0.70` sitting higher than `p = 0.50` on the right curve, that simply says a 70% seal rate makes 14 passes in 20 far more plausible than a 50% rate does.

=== step === concept
## Scoring Four Bottles by Hand

Zoom in on a tiny batch first: suppose Nadia's first **4 bottles** come off the belt as pass, pass, pass, leak (`1, 1, 1, 0`).

If each bottle seals independently with rate `p`, the probability of that exact sequence is `p * p * p * (1 - p)`, or `p^3 * (1 - p)`.

In R, `dbinom(x, size, prob)` computes the binomial probability of `x` passes out of `size` bottles at seal rate `prob`, and passing a vector of candidate rates scores them all at once. Run this block to score three rates both by hand and with `dbinom()`:

```r
# Score three candidate seal rates on 3 passing bottles and 1 leak
candidates <- c(0.50, 0.75, 0.90)
product <- candidates^3 * (1 - candidates)
binomial <- dbinom(3, size = 4, prob = candidates)
data.frame(p = candidates, product = product, dbinom = binomial)
#>      p   product   dbinom
#> 1 0.50 0.0625000 0.250000
#> 2 0.75 0.1054688 0.421875
#> 3 0.90 0.0729000 0.291600
```

Both columns crown **p = 0.75** (`0.105` for `product` and `0.422` for `dbinom`, rounded to three decimal places). Notice `dbinom()` is simply `4` times each sequence product, because there are 4 possible orderings for 3 passes in 4 bottles. That factor does not depend on `p`, so it scales the whole curve evenly and never shifts the peak.

=== step === quiz
## Predict the Sum

Back on Nadia's 20-bottle batch (**14 passes out of 20**), test whether likelihood scores sum to 1 the way probabilities do. Predict what R returns when you add up `dbinom()` across 99 evenly spaced candidate rates from `0.01` to `0.99`:

::predict {"correct":2, "gate":true, "code":"sum(dbinom(14, size = 20, prob = seq(0.01, 0.99, by = 0.01)))", "ok":"Right: R returns 4.761905. Because the data stay fixed while prob varies, these are likelihood scores rather than a probability distribution over p, so they do not sum to 1.", "no":"Look closely at which argument moves inside dbinom(): x and size stay locked at 14 and 20 while prob sweeps from 0.01 to 0.99."}
- Exactly 1, because probabilities always sum to 1
- About 4.76, because candidate rates vary while the data stay fixed
- About 0.19, matching the single peak score at p = 0.70
::hint Remember that only the probabilities across all outcomes (0 to 20) for one fixed p must sum to 1.
::hint Every candidate near 0.70 contributes a sizable positive score to this sum, pushing the total well above 1.

=== step === concept
## Why Logs Keep the Same Peak

<img src="www/lesson-diagrams/Maximum-Likelihood-from-the-Curve-Up/likelihood-vs-loglik.svg" alt="Two-panel plot for 140 passing bottles out of 200 showing raw likelihood collapsing flat near zero away from 0.70 while log-likelihood keeps a clear curved arch peaking at the exact same p = 0.70" class="lesson-diagram">

As Nadia collects more bottles, multiplying one probability per bottle shrinks the raw likelihood toward zero. Look at `200` bottles (`140` passes) above: away from the peak, raw `dbinom(140, 200, p)` flattens to `4.4e-9` at `p = 0.50` and disappears against the horizontal axis.

Taking the natural logarithm (in R, `log()` is the natural log) fixes that collapse. Try two concrete probabilities first: `log(0.50) = -0.693` and `log(0.70) = -0.357` (higher, closer to zero), while multiplying two `0.50` probabilities becomes simple addition: `log(0.50 * 0.50) = -0.693 + (-0.693) = -1.386`.

Those numbers capture the two rules behind **log-likelihood**:

- `log()` always increases as its input increases, so whichever candidate wins on raw likelihood still wins on log-likelihood.
- `log()` turns multiplication into addition (`log(a * b) = log(a) + log(b)`), keeping scores on a calm, readable scale.

Because every probability lies between `0` and `1`, every binomial log-likelihood score is zero or negative, and a **less negative** value (closer to zero) always means a higher likelihood.

=== step === concept
## Watch Raw Products Collapse to Zero

Now scale up to a full week of **2,000 bottles** (`1,400` pass, `600` leak). Instead of the single summary count on the previous slide, score one bottle at a time to watch multiplying 2,000 raw probabilities collapse directly.

Store each bottle as `1` (pass) or `0` (leak) using `rep(1, 1400)` and `rep(0, 600)`. At `p = 0.70`, calling `dbinom()` with `size = 1` scores `0.70` for each pass and `0.30` for each leak.

Run this block to compare multiplying those 2,000 raw probabilities (`prod()`) against adding their 2,000 log-probabilities (`sum()` over `dbinom(..., log = TRUE)`):

```r
# Compare raw product vs summed log-likelihood at p = 0.70 on 2,000 bottles
bottles <- c(rep(1, 1400), rep(0, 600))
raw_at_70 <- prod(dbinom(bottles, size = 1, prob = 0.70))
log_at_70 <- sum(dbinom(bottles, size = 1, prob = 0.70, log = TRUE))
c(raw_at_70 = raw_at_70, log_at_70 = round(log_at_70, 1))
#> raw_at_70 log_at_70 
#>       0.0   -1221.7
```

Even right at the curve's peak (`p = 0.70`), multiplying 2,000 raw probabilities rounds down to exact `0` (**numerical underflow**). Replacing `prod()` with `sum()` over `dbinom(..., log = TRUE)` adds 2,000 log-probabilities instead of multiplying tiny numbers, keeping the peak finite and readable at `-1221.7`.

=== step === concept
## Summary Counts Shift Height, Not the Peak

On the previous slide, summing 2,000 individual `size = 1` calls gave `-1221.7` (`-1221.73` to two decimal places). Instead of scoring one bottle at a time, you can pass the summary count `dbinom(1400, size = 2000, prob = 0.70, log = TRUE)` in a single call. Run this short check at `p = 0.70` to see how the two heights compare:

```r
# Compare summary-count log-likelihood vs per-bottle sum at p = 0.70
per_bottle <- sum(dbinom(c(rep(1, 1400), rep(0, 600)), size = 1, prob = 0.70, log = TRUE))
summary_ll <- dbinom(1400, size = 2000, prob = 0.70, log = TRUE)
round(c(per_bottle = per_bottle, summary_ll = summary_ll, shift = summary_ll - per_bottle), 2)
#> per_bottle summary_ll      shift 
#>   -1221.73      -3.94    1217.79
```

There are astronomically many ways to arrange `1,400` passes inside `2,000` bottles, and the natural log of that ordering count supplies the exact `+1217.79` vertical lift from `-1221.73` to `-3.94`. Just like the factor of `4` in our 4-bottle check, that shift does not depend on `p`, so both forms peak at the exact same **p = 0.70**.

=== step === concept
## Why Underflow Breaks Peak Search

Now sweep 99 candidate seal rates from `0.01` to `0.99` (`p_grid`) on the same 2,000-bottle week (`1,400` passes, `600` leaks). Compare searching the raw sequence product (`p^1400 * (1 - p)^600`, the same pattern from our 4-bottle check) against the summary log-likelihood `dbinom(1400, size = 2000, prob = p_grid, log = TRUE)`:

```r
# Compare peak search on underflowed raw products vs summary log-likelihood
p_grid <- seq(0.01, 0.99, by = 0.01)
raw_lik <- p_grid^1400 * (1 - p_grid)^600
log_lik <- dbinom(1400, size = 2000, prob = p_grid, log = TRUE)
c(
  raw_zeros = sum(raw_lik == 0),
  raw_best_p = p_grid[which.max(raw_lik)],
  log_best_p = p_grid[which.max(log_lik)]
)
#>  raw_zeros raw_best_p log_best_p 
#>      99.00       0.01       0.70
```

Here `sum(raw_lik == 0)` counts how many candidates collapsed to exact zero (`TRUE` counts as `1`, `FALSE` as `0`): all 99 raw products underflowed to `0`. Because `which.max()` returns the **position** of the first maximum in a vector, that all-zero tie returns position `1`, so `p_grid[1]` blindly hands back `0.01`.

Taking `log(raw_lik)` afterward would not rescue it either, because `log(0)` turns into `-Inf`. Setting `log = TRUE` computes the log directly inside `dbinom()` before any tiny raw product exists and lands cleanly on **0.70**.

=== step === quiz
## Reading Negative Log-Likelihoods

Before plotting the full curve, practice ranking two negative scores on Nadia's 20-bottle check (`14` passed). Candidate rate A gives a log-likelihood of `-1.65` and candidate rate B gives `-4.73`. Which candidate fits the observed batch better?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact match. -1.65 is greater than -4.73 on the number line, so rate A (0.70) makes 14 passes out of 20 far more plausible than rate B (0.90).", "no":"Watch the minus signs. Log-likelihoods of probabilities are negative, so the highest score is the least negative one, closer to zero."}
- Rate B (-4.73), because 4.73 is larger than 1.65
- Rate A (-1.65), because it sits higher on the number line (closer to zero)
- Neither can be ranked until you exponentiate back to raw likelihoods
::hint Imagine a thermometer: is -1.65 warmer (higher) or colder (lower) than -4.73?

=== step === widget
## Exploring the Log-Likelihood Curve

Return to Nadia's 20-bottle test (`14` passes, `6` leaks). Compare `p = 0.50` (`-3.298`) against `p = 0.90` (`-4.725`) on the curve below, both `0.20` away from the peak at `0.70`, and press **Run this chart** to inspect the full ggplot curve in R:

::widget chart-plotter {"data":[{"x":0.1,"y":-22.303},{"x":0.15,"y":-16.97},{"x":0.2,"y":-13.306},{"x":0.25,"y":-10.569},{"x":0.3,"y":-8.431},{"x":0.35,"y":-6.717},{"x":0.4,"y":-5.328},{"x":0.45,"y":-4.201},{"x":0.5,"y":-3.298},{"x":0.55,"y":-2.596},{"x":0.6,"y":-2.084},{"x":0.65,"y":-1.765},{"x":0.7,"y":-1.652},{"x":0.75,"y":-1.78},{"x":0.8,"y":-2.215},{"x":0.85,"y":-3.093},{"x":0.9,"y":-4.725}],"geoms":["line"],"x":"p","y":"log_lik","code":{"line":"ggplot(df, aes(p, log_lik)) +\n  geom_line()"}}

Notice two things at once. The curve climbs to a single peak at **p = 0.70** (`-1.652`), and it drops off more steeply toward `1.0`: `p = 0.90` falls `3.073` units below the peak, nearly twice the `1.646`-unit drop to `p = 0.50`. Every batch so far peaked right at its observed pass fraction: `3 / 4 = 0.75`, `14 / 20 = 0.70`, and `1400 / 2000 = 0.70`.

=== step === quiz
## Estimate the Peak for a Fresh Batch

Suppose Nadia tests a fresh afternoon batch of **12 bottles**, and **9 pass** the seal check. Slide to where that batch's log-likelihood curve should peak:

::slider-guess {"gate":true, "min":0.1, "max":0.9, "step":0.01, "start":0.45, "answer":0.75, "tol":0.03, "label":"Estimated peak seal rate (p) for 9 passes out of 12:", "unit":"", "ok":"Spot on. The binomial log-likelihood peaks right at the observed pass fraction, 9 / 12 = 0.75.", "no":"Check the fraction of passing bottles in this 12-bottle batch (9 divided by 12) and slide closer to that value."}
::hint Compare 9 passes out of 12 against the earlier peaks: 3 of 4 landed at 0.75, and 14 of 20 landed at 0.70.

=== step === concept
## Finding the Peak by Grid Search

For a pass/leak batch you can check the answer with `passes / total`, which makes it easy to test the general R peak-finding tools that work even when a likelihood curve has no simple fraction formula.

The simplest tool for locating the **maximum likelihood estimate (MLE)** is a **grid search**: evaluate the log-likelihood across a vector of candidate values and reuse `which.max()` to pull out the winner's position:

```r
# Grid search for the MLE seal rate on 14 passes out of 20
p_grid <- seq(0.01, 0.99, by = 0.01)
ll <- dbinom(14, size = 20, prob = p_grid, log = TRUE)
best_i <- which.max(ll)
c(index = best_i, mle_p = p_grid[best_i], peak_ll = round(ll[best_i], 4))
#>   index   mle_p peak_ll 
#> 70.0000  0.7000 -1.6521
```

Just like before, `which.max(ll)` returns the **position** (`70`), not the rate itself, so indexing `p_grid[best_i]` (`p_grid[70]`) pulls out the MLE (`0.70`) at peak log-likelihood `-1.6521`. Grid search is easy to read and debug, though its precision stops at your grid spacing (`by = 0.01` can only return two decimal places).

=== step === concept
## Refining the Peak with optimise()

What if the sample fraction falls between grid points, like **11 passing bottles out of 17** (`0.64706`)? Instead of building a huge fine grid, wrap the log-likelihood in a one-argument function and let `optimise()` search continuously between two bounds:

```r
# Refine the MLE between grid points for 11 passes out of 17
log_lik_17 <- function(p) {
  dbinom(11, size = 17, prob = p, log = TRUE)
}
fit <- optimise(log_lik_17, interval = c(0.001, 0.999), maximum = TRUE)
c(mle_p = round(fit$maximum, 5), peak_ll = round(fit$objective, 4), fraction = round(11 / 17, 5))
#>    mle_p  peak_ll fraction 
#>  0.64707 -1.61370  0.64706
```

Two arguments do the heavy lifting here:

- `interval = c(0.001, 0.999)` keeps the search away from `0` and `1`, where `log(0)` turns into `-Inf` (for a leak if `p = 1`, or a pass if `p = 0`).
- `maximum = TRUE` is required because `optimise()` **minimizes** by default. Leave it off and R searches for the worst seal rate instead of the peak.

The returned list stores the MLE in `$maximum` (`0.64707`, matching `11 / 17` within the optimizer's stopping tolerance) and the peak log-likelihood height in `$objective` (`-1.6137`).

=== step === quiz
## Match Each Tool to Its Job

Link each R piece on the left with the exact role it plays when finding a one-parameter MLE:

::match {"gate":true, "prompt":"Match each R expression to its job:", "pairs":[["dbinom(..., log = TRUE)","Scores the log-likelihood directly without tiny products"],["which.max(ll)","Returns the index of the highest score on a grid"],["optimise(..., maximum = TRUE)","Searches continuously for the peak instead of the minimum"],["interval = c(0.001, 0.999)","Avoids exact 0 and 1 where log(0) is -Inf"]],"ok":"All four matched cleanly. Those four pieces cover both grid search and continuous one-parameter optimization.", "no":"Recheck which tool avoids -Inf, which one returns a vector position, and which flag stops optimise() from minimizing."}
::hint Start with the bound that keeps R away from log(0).
::hint Remember which function takes a vector of grid scores and returns an integer position.

=== step === tryit
## Find the MLE for a New Gasket Supplier

Nadia tests a new gasket supplier on **25 bottles**, and **19 pass**. Complete the starter code so `log_lik()` computes the binomial log-likelihood using `dbinom()` with `log = TRUE`, then find the MLE with `optimise()` and `maximum = TRUE`.

Run your code in the page to inspect the estimate (it should land right around `0.76`), then press Check.

```r
# Find the MLE seal rate for 19 passing bottles out of 25
log_lik <- function(p) {
  # compute the binomial log-likelihood for p using dbinom(..., log = TRUE)
}

# Call optimise(log_lik, interval = ..., maximum = TRUE)$maximum below:
```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bdbinom[(](?:\\s|#[^\\n]*\\n)*(?![\\s#])(?=(?:x\\s*=\\s*)?19(?:\\s|#[^\\n]*\\n)*[,)]|(?:[^()#]|#[^\\n]*\\n){0,200},(?:\\s|#[^\\n]*\\n)*(?![\\s#])x\\s*=\\s*19(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:x\\s*=\\s*)?19(?:\\s|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?![\\s#])(?:size\\s*=\\s*)?25(?:\\s|#[^\\n]*\\n)*[,)]|size\\s*=\\s*25(?:\\s|#[^\\n]*\\n)*[,)]|(?:[^()#]|#[^\\n]*\\n){0,200},(?:\\s|#[^\\n]*\\n)*(?![\\s#])size\\s*=\\s*25(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:x\\s*=\\s*)?19(?:\\s|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?![\\s#])(?:size\\s*=\\s*)?25(?:\\s|#[^\\n]*\\n)*,(?:\\s|#[^\\n]*\\n)*(?![\\s#])(?:prob\\s*=\\s*)?(?:(?!(?:TRUE|FALSE|T|F|NA|NULL|NaN|Inf)(?![A-Za-z0-9._]))[A-Za-z][A-Za-z0-9._]*|\\.[A-Za-z_][A-Za-z0-9._]*)(?:\\s|#[^\\n]*\\n)*[,)]|prob\\s*=\\s*(?:(?!(?:TRUE|FALSE|T|F|NA|NULL|NaN|Inf)(?![A-Za-z0-9._]))[A-Za-z][A-Za-z0-9._]*|\\.[A-Za-z_][A-Za-z0-9._]*)(?:\\s|#[^\\n]*\\n)*[,)]|(?:[^()#]|#[^\\n]*\\n){0,200},(?:\\s|#[^\\n]*\\n)*(?![\\s#])prob\\s*=\\s*(?:(?!(?:TRUE|FALSE|T|F|NA|NULL|NaN|Inf)(?![A-Za-z0-9._]))[A-Za-z][A-Za-z0-9._]*|\\.[A-Za-z_][A-Za-z0-9._]*)(?:\\s|#[^\\n]*\\n)*[,)])(?=(?:(?:[^()#]|#[^\\n]*\\n){0,200},(?:\\s|#[^\\n]*\\n)*(?![\\s#]))??log\\s*=\\s*(?:TRUE|T)(?:\\s|#[^\\n]*\\n)*[,)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\boptimi[sz]e[(](?:\\s|#[^\\n]*\\n)*(?![\\s#])(?:(?:[^()#]|#[^\\n]*\\n|[(](?:[^()#]|#[^\\n]*\\n){0,80}[)]){0,160},(?:\\s|#[^\\n]*\\n)*(?![\\s#]))??maximum\\s*=\\s*(?:TRUE|T)(?:\\s|#[^\\n]*\\n)*[,)])[\\s\\S]+$", "gate":true, "ok":"Nice work. optimise() finds the peak at roughly 0.76002, matching 19 / 25 = 0.76 within its default stopping tolerance.", "no":"Make sure your code uses dbinom(19, size = 25, prob = p, log = TRUE) inside the function and calls optimise(..., maximum = TRUE) with a safe interval like c(0.001, 0.999). Paste only R code, not console output."}
::hint Inside log_lik, return dbinom(19, size = 25, prob = p, log = TRUE).
::hint Pass log_lik, interval = c(0.001, 0.999), and maximum = TRUE to optimise().
::solution
```r
# Find the MLE seal rate for 19 passing bottles out of 25
log_lik <- function(p) {
  dbinom(19, size = 25, prob = p, log = TRUE)
}

optimise(log_lik, interval = c(0.001, 0.999), maximum = TRUE)$maximum
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R documentation: The Binomial Distribution (dbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R documentation: One-Dimensional Optimization (optimise)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html)
- [Penn State STAT 415: Introduction to Mathematical Statistics](https://online.stat.psu.edu/stat415/)
- [Wikipedia: Maximum likelihood estimation](https://en.wikipedia.org/wiki/Maximum_likelihood_estimation)

=== step === complete
## You Can Find a One-Parameter MLE in R

You can now flip the usual probability question on its head: hold the observed data fixed, vary the candidate parameter, and pick the value that maximizes the log-likelihood. You know why logs keep the exact same peak while preventing tiny products from collapsing to zero, and you can locate that peak in R using `dbinom(..., log = TRUE)` with either a grid search (`which.max()`) or `optimise(..., maximum = TRUE)`.
