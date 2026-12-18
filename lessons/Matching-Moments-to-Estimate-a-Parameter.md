---
title: "Estimation and the Bootstrap Lesson 3: The Method of Moments"
post_type: "LESSON"
curriculum_id: "4.20.3"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "3"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "How-Much-Information-a-Sample-Carries.html"
course_prev: "Maximum-Likelihood-from-the-Curve-Up.html"
catalog_blurb: "Fit a distribution by matching its own mean to your sample's, no optimiser needed."
description: "Learn the Method of Moments in R: match theoretical mean and variance to sample summaries for Exponential, Poisson, and Gamma models, then compare against MLE."
keywords: "method of moments R, MoM vs MLE, gamma method of moments, exponential rate estimate, poisson moment estimate, optimize dgamma"
---

=== step === cover
## The Method of Moments

<img src="www/lesson-scenes/Matching-Moments-to-Estimate-a-Parameter.svg" alt="Flat illustration of a taped kraft parcel box, a counter stopwatch, and a balanced fulcrum scale" class="lesson-scene-img">

You run a neighborhood parcel counter. Today you timed gaps between walk-in drop-offs, plus how long each box takes to pack and weigh.

You want a curve that describes those waits so you can plan staffing. What if your sample average alone gave you the curve's parameter without running an optimizer?

- Turn sample summaries directly into parameter estimates.
- Check when that shortcut hits the maximum likelihood peak.
- See when searching the curve still wins.

=== step === concept
## Matching a Single Summary

::prose-only introduces four concrete drop-off gaps and names the two sample moments before showing any curve

Four gaps between walk-in parcel drop-offs were `1.2`, `3.0`, `1.4`, and `2.4` minutes. Their sample average is `2` minutes per gap.

If a customer arrives every `2` minutes on average, the arrival rate is `1 / 2 = 0.5` per minute. You got that answer with one division, not a search.

That shortcut matches the model's theoretical summary to the sample's observed summary. Statisticians call it the **Method of Moments (MoM)**, using summaries called **moments**:

- **First moment (mean):** the balance point, estimated from data with `mean(x)`.
- **Second central moment (variance):** the spread around that mean, estimated with `var(x)`.

Run the block below to turn those four drop-off gaps into a closed-form **Exponential** rate estimate, where the theoretical mean is `1 / rate`.

```r
# Four gaps between walk-in parcel drop-offs (minutes)
gaps <- c(1.2, 3.0, 1.4, 2.4)
avg_gap <- mean(gaps)
rate_mom <- 1 / avg_gap
print(c(avg_gap = avg_gap, rate_mom = rate_mom))
#>  avg_gap rate_mom 
#>      2.0      0.5 
```

The output reads `avg_gap = 2.0` minutes between drop-offs and `rate_mom = 0.5` arrivals per minute. That works out to one walk-in customer every two minutes, found with a single division.

=== step === quiz
## Predict Before Searching

Now feed the same four gaps (`1.2, 3.0, 1.4, 2.4`) into `optimize()` to maximize the Exponential log-likelihood curve (its maximum likelihood estimate, or **MLE**). Before looking at the curve, predict where the peak lands relative to `rate_mom = 0.5`.

::predict {"correct":2, "gate":true, "code":"gaps <- c(1.2, 3.0, 1.4, 2.4)\noptimize(function(r) sum(dexp(gaps, rate = r, log = TRUE)), c(0.05, 5), maximum = TRUE)$maximum", "ok":"Exact match. Because the Exponential log-likelihood depends on the data only through their total (and therefore their mean), its peak always sits at 1 / mean(gaps) = 0.5.", "no":"Look at which summary of gaps actually enters the Exponential log-likelihood: it uses the sum of the gaps, not individual extremes."}
- Smaller than 0.5, because two gaps are below 2 minutes
- Exactly 0.5 (within rounding), matching 1 / mean(gaps)
- Larger than 0.5, because the 3.0-minute gap pulls it upward
::hint Check how `dexp(x, rate = r, log = TRUE)` combines observations: it adds `log(r) - r * x`, so individual gaps collapse into `sum(gaps)`.

=== step === widget
## One Formula Hits the Peak

For our four drop-off gaps (`1.2, 3.0, 1.4, 2.4`), matching the sample mean puts `rate_mom = 0.500`. That value sits directly on the peak of the Exponential log-likelihood curve.

The chart below plots that log-likelihood across candidate rates from `0.10` to `1.20` in steps of `0.05`. Click **Run this chart** to render the labeled curve and see the dashed line at `0.500` hit the exact peak (`-6.773`).

::widget chart-plotter {"data":[{"x":0.1,"y":-10.01},{"x":0.15,"y":-8.788},{"x":0.2,"y":-8.038},{"x":0.25,"y":-7.545},{"x":0.3,"y":-7.216},{"x":0.35,"y":-6.999},{"x":0.4,"y":-6.865},{"x":0.45,"y":-6.794},{"x":0.5,"y":-6.773},{"x":0.55,"y":-6.791},{"x":0.6,"y":-6.843},{"x":0.65,"y":-6.923},{"x":0.7,"y":-7.027},{"x":0.75,"y":-7.151},{"x":0.8,"y":-7.293},{"x":0.85,"y":-7.45},{"x":0.9,"y":-7.621},{"x":0.95,"y":-7.805},{"x":1.0,"y":-8.0},{"x":1.05,"y":-8.205},{"x":1.1,"y":-8.419},{"x":1.15,"y":-8.641},{"x":1.2,"y":-8.871}],"geoms":["line"],"x":"rate","y":"log_lik","code":{"line":"ggplot(df, aes(rate, log_lik)) +\n  geom_line(linewidth = 1) +\n  geom_point(size = 2) +\n  geom_vline(xintercept = 0.5, linetype = \"dashed\") +\n  labs(x = \"Candidate rate\", y = \"Log-likelihood\")"}}

=== step === concept
## When MoM and MLE Agree

::prose-only checks two one-parameter algebraic matches directly in R without introducing a second curve

Count models can agree just as cleanly. Suppose six 10-minute windows saw `3, 5, 2, 4, 6, 4` parcel drop-offs, averaging `4` parcels per window.

Under a **Poisson** model, the theoretical mean equals `lambda`, so the Method of Moments estimate is `mean(counts)`. Searching `dpois(..., log = TRUE)` lands on that same value.

- **Exponential:** `rate = 1 / mean(x)` equals the MLE.
- **Poisson:** `lambda = mean(x)` equals the MLE.

Run this check to verify both one-parameter shortcuts against `optimize()`.

```r
# Compare Method of Moments against optimize() on Exponential and Poisson
gaps <- c(1.2, 3.0, 1.4, 2.4)
exp_mle <- optimize(function(r) sum(dexp(gaps, rate = r, log = TRUE)),
                    interval = c(0.05, 5), maximum = TRUE)$maximum

counts <- c(3, 5, 2, 4, 6, 4)
pois_mle <- optimize(function(lam) sum(dpois(counts, lambda = lam, log = TRUE)),
                     interval = c(0.1, 20), maximum = TRUE)$maximum

print(round(c(exp_mom = 1 / mean(gaps), exp_mle = exp_mle,
              pois_mom = mean(counts), pois_mle = pois_mle), 4))
#>  exp_mom  exp_mle pois_mom pois_mle 
#>      0.5      0.5      4.0      4.0 
```

Both shortcuts hit the optimizer exactly: `exp_mom = 0.5` matches `exp_mle = 0.5` arrivals per minute, and `pois_mom = 4.0` matches `pois_mle = 4.0` parcels per 10-minute window.

=== step === concept
## Two Parameters Need Two Moments

Arrivals took one clock. Now switch to a second task at the counter: packing, taping, weighing, and labeling each box.

Packing times are strictly positive and right-skewed. A **Gamma** distribution captures that shape with two parameters: `shape` and `rate`.

<img src="www/lesson-diagrams/Matching-Moments-to-Estimate-a-Parameter/gamma-moment-matching.svg" alt="Gamma density curve fitted to 12 parcel packing times showing the fulcrum at mean 4.00, spread bracket SD 2.79 (var 7.81), and 12 observed parcel dots" class="lesson-diagram">

In the diagram, the 12 black dots mark the observed parcels, the green fulcrum balances them at `mean = 4.00`, and the bracket spans `SD = 2.79` (`var = 7.81`).

For a Gamma model, the theoretical mean is `shape / rate` and the variance is `shape / rate^2`. Match them to `m <- mean(x)` and `v <- var(x)`:

- Divide mean by variance to cancel `shape`: **`rate = m / v`**.
- Multiply that rate by `m` (since `shape = m * rate`): **`shape = m^2 / v`**.

Plugging in `m = 4.00` and `v = 7.81` gives `rate = 4.00 / 7.81 = 0.51` and `shape = 16 / 7.81 = 2.05`.

R's `var()` divides by `n - 1`, the standard sample-variance plug-in, which approaches dividing by `n` as samples grow.

=== step === quiz
## Sort the Gamma Recipe

Put the four steps for fitting a two-parameter Gamma model by the Method of Moments in the correct order.

::reorder {"gate":true, "prompt":"Arrange these steps from raw packing times to final Gamma estimates.", "ok":"Clean sequence. Sample moments come first, then the two equations, then dividing m by v eliminates shape so both parameters fall out in closed form.", "no":"Start with the sample summaries from your data before setting up or solving the moment equations."}
- Compute the sample mean m and sample variance v from the data.
- Set shape / rate = m and shape / rate^2 = v.
- Divide m by v to solve for rate = m / v.
- Compute shape = m^2 / v (or m * rate) to finish both estimates.
::hint You need both observed summaries and both theoretical equations before isolating `rate` and `shape`.

=== step === concept
## Packing Times in R

Here are `12` morning packing times at the counter, matching the dots in the earlier diagram. First we plug `m` and `v` straight into the closed-form Gamma formulas.

Next we compare against MLE using `dgamma(..., log = TRUE)`. With `shape = a` fixed, the Gamma likelihood peaks where the fitted mean `a / rate` equals the sample mean `m`, so `rate = a / m`.

Plugging `rate = a / m` into `dgamma()` yields the **profile log-likelihood** (`profile_ll`). That **profile MLE** collapses a 2-parameter search into a clean 1-parameter search, so `optimize()` runs inside a bracket built around `shape_mom`.

```r
# Fit Gamma packing times (minutes) by MoM and profile MLE
pack_min <- c(0.4, 0.9, 1.6, 2.1, 2.7, 3.4, 4.0, 4.5, 5.2, 6.0, 7.2, 10.0)
m <- mean(pack_min)
v <- var(pack_min)
shape_mom <- m^2 / v
rate_mom <- m / v

profile_ll <- function(a) sum(dgamma(pack_min, shape = a, rate = a / m, log = TRUE))
shape_mle <- optimize(profile_ll,
                      interval = c(0.2 * shape_mom, 5 * shape_mom),
                      maximum = TRUE)$maximum
rate_mle <- shape_mle / m

print(round(c(mean = m, var = v), 3))
#>  mean   var 
#> 4.000 7.811 
print(round(rbind(MoM = c(shape = shape_mom, rate = rate_mom),
                  MLE = c(shape = shape_mle, rate = rate_mle)), 3))
#>     shape  rate
#> MoM 2.048 0.512
#> MLE 1.806 0.451
```

Notice the two pairs sit close (`2.048` vs `1.806` for `shape`, and `0.512` vs `0.451` for `rate`), yet no longer match exactly.

=== step === quiz
## Match Each Parameter to Its Formula

Connect each distribution parameter to its closed-form Method of Moments formula in R.

::match {"gate":true, "prompt":"Match every parameter on the left with its sample-moment formula on the right.", "pairs":[["Exponential rate","1 / mean(x)"],["Poisson lambda","mean(x)"],["Gamma shape","mean(x)^2 / var(x)"],["Gamma rate","mean(x) / var(x)"]], "ok":"All four matched. Check the units: rate is measured per unit of x, while shape has no units because squared mean cancels variance.", "no":"Compare the units of each target: for times in minutes, mean is in minutes and variance is in minutes squared."}
::hint For data in minutes, `rate` has units `1 / minutes` (`m / v`), while `shape` is unitless (`m^2 / v`).

=== step === quiz
## Quick Mental Check

A fresh batch of afternoon packing times has sample `mean = 6` minutes and sample `var = 9` minutes squared.

Slide to the Method of Moments estimate for the Gamma **`shape`** parameter (not `rate`).

::slider-guess {"gate":true, "min":0, "max":8, "step":0.1, "start":2.0, "answer":4.0, "tol":0.2, "label":"Estimated Gamma shape", "unit":"", "ok":"Spot on: shape = m^2 / v = 6^2 / 9 = 36 / 9 = 4.0. (Meanwhile rate = m / v = 6 / 9 = 0.67.)", "no":"Square the mean before dividing by the variance. Plain m / v gives rate, not shape."}
::hint Use `shape = m^2 / v`: plug in `m = 6` and `v = 9`.

=== step === concept
## Why MLE Beats MoM on Gamma

When MoM and MLE disagree on Gamma (`2.048` vs `1.806` on our 12 packing times), which one stays closer to the truth across many fresh samples?

MoM reads only `mean(x)` and `var(x)`, missing the `(shape - 1) * log(x)` term inside `dgamma(..., log = TRUE)`. Near zero, `0.1` vs `1.0` changes `x` by `0.9`, while `log(0.1) = -2.30` vs `log(1.0) = 0` jumps by `2.30`.

To compare sampling spread across repeated samples of `n = 25`, draw `2,000` datasets from `Gamma(shape = 1.5, rate = 0.5)`. Here `t(replicate(...))` stacks each draw as a row, and `apply(..., 2, sd)` computes each column's spread.

```r
# Simulate 2,000 Gamma(1.5, 0.5) samples of n = 25 (MoM vs profile MLE)
set.seed(42)
fit_one <- function(x) {
  mx <- mean(x); vx <- var(x); sm <- mx^2 / vx
  ml <- optimize(function(a) sum(dgamma(x, a, a / mx, log = TRUE)),
                 c(0.1 * sm, 5 * sm), maximum = TRUE)$maximum
  c(mom_sh = sm, mle_sh = ml, mom_rt = mx / vx, mle_rt = ml / mx)
}
res <- t(replicate(2000, fit_one(rgamma(25, shape = 1.5, rate = 0.5))))
print(round(rbind(mean = colMeans(res), sd = apply(res, 2, sd), var = apply(res, 2, var)), 3))
print(round(100 * c(shape_drop_pct = 1 - var(res[, "mle_sh"]) / var(res[, "mom_sh"]),
                    rate_drop_pct  = 1 - var(res[, "mle_rt"]) / var(res[, "mom_rt"])), 1))
#>      mom_sh mle_sh mom_rt mle_rt
#> mean  1.691  1.658  0.577  0.566
#> sd    0.588  0.495  0.228  0.200
#> var   0.346  0.245  0.052  0.040
#> shape_drop_pct  rate_drop_pct 
#>           29.0           23.2 
```

Both methods average slightly above the true `1.5` (`1.691` vs `1.658`) and `0.5` (`0.577` vs `0.566`). MLE also cuts variance by **29.0%** on `shape` (`0.245` vs `0.346`) and **23.2%** on `rate` (`0.040` vs `0.052`).

=== step === concept
## Seeing the Variance Gap

Across `2,000` simulated samples of `n = 25` from `Gamma(shape = 1.5, rate = 0.5)`, the curves below compare how tightly each method estimates `shape`.

<img src="www/lesson-diagrams/Matching-Moments-to-Estimate-a-Parameter/mom-vs-mle-spread.svg" alt="Sampling densities of 2000 Gamma shape estimates showing MLE is narrower with 29 percent lower variance than Method of Moments" class="lesson-diagram">

The taller green MLE curve clusters closer to `true shape = 1.5` (`SD = 0.495`, `var = 0.245`), while the dashed amber MoM curve spreads wider (`SD = 0.588`, `var = 0.346`).

That gap means MLE cuts variance by **29.0%** on `shape` and **23.2%** on `rate`. Both average slightly above the truth at `n = 25`, while MoM stays valuable as an instant starting guess.

=== step === quiz
## When Should You Reach for MoM?

Select every statement that accurately reflects when the Method of Moments shines compared to MLE.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. MoM gives exact MLE answers for Exponential and Poisson, and instant starting guesses on Gamma, while MLE achieves tighter variance on skewed Gamma samples.", "no":"Re-check both sides: MLE achieved lower variance on Gamma because the log-likelihood uses extra information beyond mean and variance."}
- You want a fast, closed-form parameter guess to pass into optimize().
- You want the lowest-variance estimate of Gamma shape and rate from a skewed sample.
- Your model is Exponential or Poisson, where matching the mean already hits the MLE peak.
- Matching mean(x) and var(x) always uses the exact same information as dgamma(..., log = TRUE).
::hint Separate one-parameter models where MoM equals MLE from the two-parameter Gamma simulation you just ran.

=== step === tryit
## Practice: Fit Afternoon Packing Times

Now fit a fresh sample of `10` afternoon parcel packing times (`aft_min`) using both methods.

Replace the four `NA` placeholders:
- Compute `shape_mom` and `rate_mom` from `m` and `v`.
- Use `optimize()` with `dgamma(..., log = TRUE)` and `rate = a / m` inside a bracket built from `shape_mom` to store `shape_mle`, then compute `rate_mle`.

```r
# Afternoon packing times (minutes)
aft_min <- c(0.6, 1.2, 1.9, 2.5, 3.1, 3.9, 4.8, 5.9, 7.6, 10.5)
m <- mean(aft_min)
v <- var(aft_min)
# Replace the NA placeholders below:
shape_mom <- NA
rate_mom  <- NA
shape_mle <- NA
rate_mle  <- NA
```

::check {"regex":"(?=[\\s\\S]*\\bshape_mom\\s*(?:<-|=)\\s*(?:[(]?m\\s*(?:\\^|\\*\\*)\\s*2[)]?\\s*/\\s*v|m\\s*\\*\\s*m\\s*/\\s*v|[(]?mean\\s*[(]\\s*aft_min\\s*[)]\\s*(?:\\^|\\*\\*)\\s*2[)]?\\s*/\\s*var\\s*[(]\\s*aft_min\\s*[)]|m\\s*\\*\\s*rate_mom|rate_mom\\s*\\*\\s*m)(?![\\w./]))(?=[\\s\\S]*\\brate_mom\\s*(?:<-|=)\\s*(?:m\\s*/\\s*v|mean\\s*[(]\\s*aft_min\\s*[)]\\s*/\\s*var\\s*[(]\\s*aft_min\\s*[)]|shape_mom\\s*/\\s*m)(?![\\w./]))(?=[\\s\\S]*\\bdgamma\\s*[(](?:[(](?:[(][^()]*[)]|[^()])*[)]|[^)])*\\blog\\s*=\\s*(?:TRUE|T)\\b)(?=[\\s\\S]*\\boptimi[sz]e\\s*[(])(?=[\\s\\S]*\\bshape_mle\\s*(?:<-|=)\\s*(?!NA\\b)[^\\n]+)(?=[\\s\\S]*\\brate_mle\\s*(?:<-|=)\\s*(?:shape_mle|[A-Za-z.][\\w.]*\\$maximum)\\s*/\\s*(?:m|mean\\s*[(]\\s*aft_min\\s*[)])(?![\\w./]))", "gate":true, "ok":"Nice work! MoM gives shape = 1.847 and rate = 0.440 instantaneously, and optimize() refines them to MLE shape = 1.870 and rate = 0.445.", "no":"Check all four assignments: shape_mom = m^2 / v, rate_mom = m / v, optimize() over dgamma(..., log = TRUE) for shape_mle, and rate_mle = shape_mle / m."}
::hint Start with the closed-form pair: `shape_mom <- m^2 / v` and `rate_mom <- m / v`.
::hint Define `profile_ll <- function(a) sum(dgamma(aft_min, shape = a, rate = a / m, log = TRUE))`, then call `optimize(profile_ll, interval = c(0.2 * shape_mom, 5 * shape_mom), maximum = TRUE)$maximum` and divide by `m` for `rate_mle`.
::solution
```r
# Afternoon packing times (minutes): MoM followed by profile MLE
aft_min <- c(0.6, 1.2, 1.9, 2.5, 3.1, 3.9, 4.8, 5.9, 7.6, 10.5)
m <- mean(aft_min)
v <- var(aft_min)
shape_mom <- m^2 / v
rate_mom  <- m / v

profile_ll <- function(a) sum(dgamma(aft_min, shape = a, rate = a / m, log = TRUE))
shape_mle <- optimize(profile_ll,
                      interval = c(0.2 * shape_mom, 5 * shape_mom),
                      maximum = TRUE)$maximum
rate_mle <- shape_mle / m

print(round(rbind(MoM = c(shape = shape_mom, rate = rate_mom),
                  MLE = c(shape = shape_mle, rate = rate_mle)), 3))
#>     shape  rate
#> MoM 1.847 0.440
#> MLE 1.870 0.445
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Gamma Distribution (`dgamma`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/GammaDist.html) - Parameterization using `shape` and `rate`, plus log-density evaluation.
- [R Documentation: One-Dimensional Optimization (`optimize`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html) - Bracketed search syntax used for profile log-likelihood maximization.
- [NIST Engineering Statistics Handbook: Method of Moments](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3651.htm) - Concise reference comparing moment equations across common distributions.
- [Wasserman, *All of Statistics* (Chapter 9)](https://link.springer.com/book/10.1007/978-0-387-21736-9) - Parametric inference covering Method of Moments alongside Maximum Likelihood.

=== step === complete
## Lesson Complete

You can now turn a model's theoretical mean and variance directly into closed-form estimates using `mean()` and `var()` in R.

That shortcut hits the exact maximum likelihood peak for **Exponential** and **Poisson**. On **Gamma**, MLE squeezes out tighter variance, making Method of Moments an ideal starting guess for `optimize()`.

Up next: how tight *can* any unbiased estimate possibly get? Lesson 4 measures that speed limit with Fisher Information and the Cramer-Rao bound.
