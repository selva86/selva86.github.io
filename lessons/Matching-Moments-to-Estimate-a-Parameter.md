---
title: "Estimation and the Bootstrap Lesson 3: The Method of Moments"
description: "Estimate distribution parameters in closed form by matching sample moments to theoretical formulas, launch optim() reliably, and compare precision against MLE."
catalog_blurb: "Match sample moments to estimate parameters and compare against MLE."
post_type: "LESSON"
curriculum_id: "4.20.3"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "3"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Maximum-Likelihood-from-the-Curve-Up.html"
course_next: "How-Much-Information-a-Sample-Carries.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
keywords: "method of moments, MoM, Poisson, Exponential, Gamma, MLE, optim, point estimation, R"
---

=== step === cover
## The Method of Moments

<img src="www/lesson-scenes/Matching-Moments-to-Estimate-a-Parameter.webp" alt="A slightly tilted balance scale weighing three flat vertical data bars and an amber EV charging plug nozzle against a smooth emerald probability curve." class="lesson-scene-img">

Devon manages a neighborhood EV fast-charging hub with eight bays. Before winter demand peaks, Devon wants to fit smooth probability curves to how often cars arrive and how long each car stays plugged in.

Devon's hub summary sheet already reports simple numbers: about 4 arrivals an hour and 20-minute charging sessions. Yet starting a numerical search from a blind guess took over twice as many tries to settle as starting from estimates built from those summaries, and risked stalling on flat stretches of the curve.

When can simple sample summaries pin down a model's parameters directly, and when does that shortcut lose precision?

=== step === concept
## What a Moment Measures

Start with four morning hours at the charging hub. Devon records the number of cars arriving in each hour: `2`, `5`, `3`, and `6`.

The average is `(2 + 5 + 3 + 6) / 4 = 4` cars per hour. Each hour's gap from `4` is `-2`, `+1`, `-1`, and `+2`; squaring those gaps gives `4`, `1`, `1`, and `4`, whose average is `10 / 4 = 2.5`.

Those two summaries have formal names. The **first sample moment** (`x_bar`) is the sample mean, which tracks center. The **second central sample moment** (`m2`) averages each squared gap (*central* because gaps are measured from the mean) and divides by `n` (not `n - 1` like `var()`), which tracks spread.

```r
# Compute the first sample moment (x_bar) and second central moment (m2)
arrivals <- c(2, 5, 3, 6)
x_bar <- mean(arrivals)
m2 <- mean((arrivals - x_bar)^2)
c(x_bar = x_bar, m2 = m2, var_r = var(arrivals))
#>    x_bar       m2    var_r
#> 4.000000 2.500000 3.333333
```

Both `m2` (`2.5`) and `var(arrivals)` (`3.333333`) measure spread, but they disagree because `m2` divides by `n = 4` while `var()` divides by `n - 1 = 3`.

=== step === quiz
## Naming the Two Summary Knobs

Match the definitions into the sentence below.

::fill-blank {"gate":true, "prompt":"The first sample moment equals the sample ___ , while the second central sample moment divides the sum of squared deviations by ___ instead of n - 1.", "blanks":["mean","n"], "bank":["mean","median","n","n - 1"], "ok":"Spot on. The first moment is the sample mean, and m2 averages the squared gaps by dividing by n.", "no":"Remember how x_bar measures the center, and check the denominator in mean((x - x_bar)^2)."}
::hint `x_bar` uses `mean()`, and `m2` uses `mean()` on the squared differences.
::hint `var()` divides by `n - 1`, whereas `m2` divides by the full sample size.

=== step === concept
## One-Parameter Model 1: Poisson Arrivals

Devon wants to model hourly car arrivals as a Poisson distribution. A Poisson distribution has one unknown parameter, `lambda` (the true average arrivals per hour), and its theoretical mean is simply `lambda`.

Start with the four-hour log `c(2, 5, 3, 6)`. Its sample mean is `x_bar = 4`. Setting the theoretical mean `lambda` equal to `x_bar` gives `lambda_hat = 4` cars per hour (the `_hat` suffix marks an estimate computed from data).

Now compute `lambda_hat` across a full 12-hour shift in R.

```r
# Estimate Poisson arrival rate (lambda) from 12 hours of charging logs
hours <- c(2, 5, 3, 6, 4, 3, 5, 2, 7, 4, 3, 5)
lambda_hat <- mean(hours)
round(lambda_hat, 3)
#> [1] 4.083
```

The estimate `4.083` tells Devon the hub averaged just over four arriving cars per hour across the 12-hour shift.

=== step === concept
## The Three-Step Recipe

Look back at what you just did with the Poisson arrivals: computed a sample moment, set it equal to the distribution's theoretical formula, and solved for the parameter. That pattern is the **Method of Moments** (MoM).

<img src="www/lesson-diagrams/Matching-Moments-to-Estimate-a-Parameter/mom-three-steps.svg" alt="Three-step Method of Moments flowchart: compute sample moments from data, equate them to theoretical moment formulas, and solve algebraically for unknown parameters without an optimizer." class="lesson-diagram">

You match one moment for each unknown parameter. A one-parameter distribution needs only the sample mean `x_bar`, while a two-parameter distribution needs both `x_bar` and `m2`.

Because you solve ordinary algebra equations instead of climbing a likelihood surface, the recipe produces an exact plug-in algebra formula (called **closed-form**) immediately.

=== step === quiz
## Predict the Poisson Estimate

What will this short R snippet print?

::predict {"correct":2, "gate":true, "code":"arrivals <- c(1, 4, 4, 7)\nmean(arrivals)", "ok":"Right. (1 + 4 + 4 + 7) / 4 = 16 / 4 = 4, which is directly lambda_hat.", "no":"Add the four counts together and divide by 4 to find the first sample moment."}
- 3.5
- 4
- 4.5
- 16
::hint For a Poisson distribution, `lambda_hat` equals the sample mean `x_bar`.
::hint `1 + 4 + 4 + 7` equals `16`, and there are `4` hours.

=== step === concept
## One-Parameter Model 2: Exponential Gaps

Next, Devon measures the **minutes between** consecutive car arrivals: `8`, `22`, `10`, and `20` minutes. The average gap is `15` minutes per car.

An Exponential curve models waiting times using a single parameter called `rate`, measured in cars per minute rather than minutes per car. Its theoretical mean wait is `1 / rate`, so flipping the sample mean gives the Method of Moments estimate.

- Step 1 (sample moment): compute `x_bar = 15` minutes per car.
- Step 2 (equate): set `1 / rate = x_bar`.
- Step 3 (solve): invert both sides to get `rate_hat = 1 / x_bar = 0.0667` cars per minute.

Let's run this on 30 simulated arrival gaps (in minutes) and convert back to cars per hour.

```r
# Estimate Exponential arrival rate from 30 waiting-time gaps (minutes)
set.seed(101)
gaps <- round(rexp(30, rate = 1 / 15), 1)
mean_wait <- mean(gaps)
rate_hat <- 1 / mean_wait
round(c(mean_min = mean_wait, rate_per_min = rate_hat, cars_per_hr = rate_hat * 60), 4)
#>     mean_min rate_per_min  cars_per_hr
#>      14.3567       0.0697       4.1792
```

Notice the unit flip: `mean_min = 14.3567` minutes between cars corresponds to `rate_per_min = 0.0697` cars arriving every minute, or `4.1792` cars per hour (unrounded `rate_hat * 60`, about `0.0697 * 60`).

=== step === quiz
## Checking the Units on Rate

Suppose a quieter morning averages `20` minutes between arriving cars. What is the Method of Moments estimate of the Exponential `rate` parameter (in cars per minute)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Since mean wait = 1 / rate, solving gives rate_hat = 1 / 20 = 0.05 cars per minute.", "no":"Careful with the unit flip: rate is cars per minute (1 / x_bar), not minutes per car or cars per hour."}
- 20
- 0.05
- 0.20
- 3
::hint The theoretical mean of an Exponential distribution is `1 / rate`.
::hint Divide `1` by `20` to switch from minutes per car to cars per minute.

=== step === concept
## When MoM Matches MLE Exactly

For both the Poisson model (`lambda_hat = x_bar`) and the Exponential model (`rate_hat = 1 / x_bar`), calculus on the log-likelihood curve produces the exact same formula as matching the first moment.

Verify that agreement numerically on Devon's 30 arrival gaps. Because `rate` is a single parameter, `method = "Brent"` tells `optim()` to search safely inside the interval between `lower` and `upper`.

```r
# Compare closed-form MoM against numerical MLE for Exponential gaps
set.seed(101)
gaps <- round(rexp(30, rate = 1 / 15), 1)
mom_rate <- 1 / mean(gaps)
nll_exp <- function(r) -sum(dexp(gaps, rate = r, log = TRUE))
mle_fit <- optim(par = 0.1, fn = nll_exp, method = "Brent", lower = 0.001, upper = 1)
round(c(mom = mom_rate, mle = mle_fit$par, diff = abs(mom_rate - mle_fit$par)), 6)
#>      mom      mle     diff
#> 0.069654 0.069654 0.000000
```

Both `mom` and `mle` land on `0.069654`, with `diff = 0.000000` to six decimal places. When you have a Poisson or Exponential sample, the quick moment shortcut loses nothing at all compared to Maximum Likelihood.

=== step === quiz
## Matching One-Parameter Models

Pair each distribution quantity with its formula.

::match {"gate":true, "prompt":"Connect each model label to its matching theoretical mean or MoM estimate.", "pairs":[["Poisson mean","lambda"],["Exponential mean","1 / rate"],["Poisson MoM estimate","x_bar"],["Exponential MoM estimate","1 / x_bar"]], "ok":"All four match. Both families solve directly from the sample mean alone, matching MLE identically.", "no":"Keep theoretical parameters (lambda, rate) with means, and sample mean (x_bar) with MoM estimates."}
::hint Theoretical means use population parameters (`lambda` or `rate`).
::hint Method of Moments estimates solve for the parameter using `x_bar`.

=== step === concept
## Why One Moment Is Not Enough for Gamma

Charging session durations are positive and right-skewed, so Devon models them with a **Gamma** distribution. Unlike Poisson or Exponential, a Gamma curve has **two** unknown parameters: `shape` and `rate`.

One moment cannot pin down two unknowns. The two curves below both have an average session of exactly `20` minutes, yet their spreads differ sharply.

<img src="www/lesson-diagrams/Matching-Moments-to-Estimate-a-Parameter/gamma-same-mean.svg" alt="Two Gamma density curves sharing mean 20 minutes: a wide amber curve with shape 2 and rate 0.1 (variance 200) and a tighter emerald curve with shape 8 and rate 0.4 (variance 50)." class="lesson-diagram">

With `shape = 2, rate = 0.1`, the variance is `200` (wide, unpredictable session lengths). With `shape = 8, rate = 0.4`, the variance is only `50` (tight, predictable sessions). To tell them apart, Devon needs **two** sample moments: `x_bar` and `m2`.

=== step === concept
## Solving the Two-Parameter Gamma Model

A Gamma distribution has two theoretical moment formulas (using `mu` for theoretical mean and `v` for theoretical variance):

- Theoretical mean: `mu = shape / rate` (check: `2 / 0.1 = 20`)
- Theoretical variance: `v = shape / rate^2` (check: `2 / 0.1^2 = 200`)

Isolate each parameter by dividing the formulas so extra factors cancel:

- `mu^2 / v = (shape^2 / rate^2) / (shape / rate^2) = shape` (canceling both `rate^2` and one `shape`)
- `mu / v = (shape / rate) / (shape / rate^2) = rate` (canceling `shape` and one `rate`)

Substituting `x_bar` for `mu` and `m2 = mean((x - x_bar)^2)` for `v` gives the Gamma MoM formulas: `shape_hat = x_bar^2 / m2` and `rate_hat = x_bar / m2`.

=== step === quiz
## Quick Gamma MoM Calculation

Suppose a station log has sample mean `x_bar = 18` minutes and moment variance `m2 = 72`. Slide to the Method of Moments estimate of `shape`.

::slider-guess {"gate":true, "min":1, "max":9, "step":0.5, "start":2, "answer":4.5, "tol":0.25, "label":"Estimated Gamma shape_hat = x_bar^2 / m2", "unit":"", "ok":"Exact match! 18^2 / 72 = 324 / 72 = 4.5.", "no":"Square x_bar (18 times 18 = 324), then divide by m2 (72)."}
::hint Use the Gamma MoM formula `shape_hat = x_bar^2 / m2`.
::hint `18` times `18` equals `324`, and `324 / 72` sits right between `4` and `5`.

=== step === concept
## Checking Gamma MoM in Base R

Now run `shape_hat = x_bar^2 / m2` and `rate_hat = x_bar / m2` on four tiny sessions (`10, 20, 30, 40` minutes), where `x_bar = 25` and `m2 = 125`.

```r
# Solve Gamma MoM estimates on 4 sessions and compare m2 against var()
s4 <- c(10, 20, 30, 40)
x_bar <- mean(s4)
m2 <- mean((s4 - x_bar)^2)
shape_hat <- x_bar^2 / m2
rate_hat <- x_bar / m2
c(x_bar = x_bar, m2 = m2, shape_hat = shape_hat, rate_hat = rate_hat, shape_if_var = x_bar^2 / var(s4))
#>        x_bar           m2    shape_hat     rate_hat shape_if_var
#>        25.00       125.00         5.00         0.20         3.75
```

Backward plug-in confirms the solution: `shape_hat / rate_hat = 5 / 0.2 = 25` (back to `x_bar`) and `5 / 0.2^2 = 125` (back to `m2`). Using `var()` instead of `m2` applies a `1 / (n - 1)` denominator (`3`) instead of `1 / n` (`4`), pulling `shape` down to `3.75`.

=== step === quiz
## Ordering the Gamma MoM Steps

Drag the steps into the order you follow to estimate a Gamma distribution by the Method of Moments.

::reorder {"gate":true, "prompt":"Order the four steps from raw charging durations to checked parameter estimates.", "ok":"Clean sequence: summarize the sample, equate to Gamma formulas, solve for shape and rate, then verify they reproduce the mean.", "no":"Start with computing sample moments from the data before setting up or solving any equations."}
- Compute the sample mean x_bar and moment variance m2 = mean((x - x_bar)^2).
- Equate x_bar = shape / rate and m2 = shape / rate^2.
- Cancel rate (and shape) to solve shape_hat = x_bar^2 / m2 and rate_hat = x_bar / m2.
- Plug shape_hat and rate_hat back into shape / rate to verify it equals x_bar.
::hint Step 1 always starts with numbers from your sample.
::hint You can only solve for `shape_hat` and `rate_hat` after equating sample moments to theoretical formulas.

=== step === tryit
## Compute Gamma MoM Estimates in R

Devon logs 10 real fast-charging sessions (in minutes) stored in `sessions`. Replace the two `____` blanks to compute the second central sample moment `m2` (dividing by `n`, not `n - 1`) and the Method of Moments estimate `shape_hat`.

The `rate_hat` line is already written below so you can inspect both estimates together once you run the code.

```r
# Compute Gamma MoM estimates for 10 charging sessions (minutes)
sessions <- c(10, 14, 18, 12, 34, 26, 16, 11, 28, 31)
x_bar <- mean(sessions)
m2 <- ____
shape_hat <- ____
rate_hat <- x_bar / m2
round(c(x_bar = x_bar, m2 = m2, shape = shape_hat, rate = rate_hat), 3)
```

::check {"regex":"^(?=[\\s\\S]*x_bar)(?=[\\s\\S]*m2)(?=[\\s\\S]*shape_hat)(?=[\\s\\S]*rate_hat)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n]|\"[^\"\\\\\\n]*(?:\\\\.[^\"\\\\\\n]*)*\"|\\x27[^\\x27\\\\\\n]*(?:\\\\.[^\\x27\\\\\\n]*)*\\x27)*(?:\\b(?:stats::)?var[ \\t]*[(]|<<-|->|\\b(?:base::)?assign[ \\t]*[(]|[(][^#()\\n]*<-|<-[^\\n#;]*<-))(?![\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*(?:(sessions|x_bar|m2|shape_hat|rate_hat|n)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#\"\\x27]{0,120};|(?:[^\\n]*\\n)(?:[\\s\\S]{0,800}\\n)?(?:[^\"\\x27#\\n;]{0,80};){0,6})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])|m2[ \\t]*(?:<-|=)(?![=])[^\\n#;]{0,120}\\b(x_bar|n)\\b(?:[^\\n#\"\\x27]{0,120};|(?:[^\\n]*\\n)(?:[\\s\\S]{0,800}\\n)?(?:[^\"\\x27#\\n;]{0,80};){0,6})[ \\t]*\\2[ \\t]*(?:<-|=)(?![=])|shape_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]{0,120}\\b(x_bar|m2)\\b(?:[^\\n#\"\\x27]{0,120};|(?:[^\\n]*\\n)(?:[\\s\\S]{0,800}\\n)?(?:[^\"\\x27#\\n;]{0,80};){0,6})[ \\t]*\\3[ \\t]*(?:<-|=)(?![=])|rate_hat[ \\t]*(?:<-|=)(?![=])[^\\n#;]{0,120}\\bm2\\b(?:[^\\n#\"\\x27]{0,120};|(?:[^\\n]*\\n)(?:[\\s\\S]{0,800}\\n)?(?:[^\"\\x27#\\n;]{0,80};){0,6})[ \\t]*m2[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*x_bar[ \\t]*(?:<-|=)[ \\t]*mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*m2[ \\t]*(?:<-|=)[ \\t]*(?:mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)][ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)])[ \\t]*[)]|sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)][ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:length[ \\t]*[(][ \\t]*sessions[ \\t]*[)]|10)|[(][ \\t]*mean[ \\t]*[(][ \\t]*(?:sessions[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|sessions[ \\t]*\\*[ \\t]*sessions)[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)]))[ \\t]*[)]|mean[ \\t]*[(][ \\t]*(?:sessions[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|sessions[ \\t]*\\*[ \\t]*sessions)[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)]))|sum[ \\t]*[(][ \\t]*(?:sessions[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|sessions[ \\t]*\\*[ \\t]*sessions)[ \\t]*[)][ \\t]*/[ \\t]*(?:length[ \\t]*[(][ \\t]*sessions[ \\t]*[)]|10)[ \\t]*-[ \\t]*(?:(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:length[ \\t]*[(][ \\t]*sessions[ \\t]*[)]|10)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*m2[ \\t]*(?:<-|=)[ \\t]*(?:sum[ \\t]*[(][ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)][ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*[(][ \\t]*(?:sessions[ \\t]*-[ \\t]*(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])|(?:x_bar|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*-[ \\t]*sessions)[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*n|sum[ \\t]*[(][ \\t]*(?:sessions[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|sessions[ \\t]*\\*[ \\t]*sessions)[ \\t]*[)][ \\t]*/[ \\t]*n[ \\t]*-[ \\t]*(?:(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)|mean[ \\t]*[(][ \\t]*sessions[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*shape_hat[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar))[ \\t]*[)]|(?:(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)))[ \\t]*/[ \\t]*(?:[(][ \\t]*m2[ \\t]*[)]|m2)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^\"\\x27#\\n;]{0,80};){0,6}[ \\t]*rate_hat[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*x_bar[ \\t]*[)]|x_bar)[ \\t]*/[ \\t]*(?:[(][ \\t]*m2[ \\t]*[)]|m2)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You got m2 = 71.8 and shape_hat = 5.571 (rate_hat = 0.279), using the 1/n moment definition for m2 rather than the 1/(n - 1) denominator inside var().", "no":"Use mean((sessions - x_bar)^2) for m2 (not var()), and square x_bar divided by m2 for shape_hat."}
::hint Subtract `x_bar` from `sessions`, square the differences, and take the `mean()`.
::hint `shape_hat` divides `x_bar` squared (`x_bar` times `x_bar`, or `x_bar^2`) by `m2`.
::solution
```r
# Compute Gamma MoM estimates for 10 charging sessions (minutes)
sessions <- c(10, 14, 18, 12, 34, 26, 16, 11, 28, 31)
x_bar <- mean(sessions)
m2 <- mean((sessions - x_bar)^2)
shape_hat <- x_bar^2 / m2
rate_hat <- x_bar / m2
round(c(x_bar = x_bar, m2 = m2, shape = shape_hat, rate = rate_hat), 3)
```

=== step === concept
## MoM Gives optim() Instant Starting Values

On a two-parameter Gamma sample, MoM and MLE no longer give the exact same number. Still, the instant closed-form MoM estimate sits very close to the MLE peak, making it an ideal starting point for `optim()`.

Compare launching `optim()` from MoM against a distant guess of `c(0.01, 0.01)` on 40 simulated sessions (true `shape = 4`, `rate = 0.2`). Inside `neg_ll`, `if (any(p <= 0)) Inf else ...` safely rejects non-positive trial parameters, and `fit$counts[[1]]` reports how many times `optim()` evaluated `neg_ll`.

```r
# Fit Gamma MLE from MoM starting values vs a distant blind guess
set.seed(42)
sessions <- round(rgamma(40, shape = 4, rate = 0.2), 1)
x_bar <- mean(sessions)
m2 <- mean((sessions - x_bar)^2)
shape_hat <- x_bar^2 / m2
rate_hat <- x_bar / m2
neg_ll <- function(p) {
  if (any(p <= 0)) Inf else -sum(dgamma(sessions, shape = p[1], rate = p[2], log = TRUE))
}
fit_mom <- optim(par = c(shape_hat, rate_hat), fn = neg_ll)
fit_far <- optim(par = c(0.01, 0.01), fn = neg_ll)
round(c(mom_shape = shape_hat, mle_shape = fit_mom$par[1],
        evals_mom = fit_mom$counts[[1]], evals_far = fit_far$counts[[1]]), 3)
#> mom_shape mle_shape evals_mom evals_far
#>     4.399     4.354    49.000   111.000
```

Starting at MoM (`4.399`) reaches the exact MLE (`4.354`) in **49** evaluations, less than half the **111** evaluations needed from `c(0.01, 0.01)`. In real models, starting right near the peak also keeps solvers from stalling on flat tails.

=== step === tryit
## Launch Gamma MLE from MoM

Replace `____` inside `optim()` so the solver starts at the closed-form Gamma Method of Moments vector (`shape_hat` first, then `rate_hat`) instead of a blind guess. Remember `fit$par` returns the winning parameter pair.

```r
# Launch Gamma MLE starting from the MoM parameter pair
set.seed(42)
sessions <- round(rgamma(40, shape = 4, rate = 0.2), 1)
x_bar <- mean(sessions)
m2 <- mean((sessions - x_bar)^2)
shape_hat <- x_bar^2 / m2
rate_hat <- x_bar / m2
neg_ll <- function(p) {
  if (any(p <= 0)) return(Inf)
  -sum(dgamma(sessions, shape = p[1], rate = p[2], log = TRUE))
}
fit <- optim(par = ____, fn = neg_ll)
round(fit$par, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^\"'#\\n;]{0,80};){0,6}[ \\t]*(shape_hat|rate_hat|fit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#\"']{0,120};|(?:[^\\n]*\\n)(?:[\\s\\S]{0,800}\\n)?(?:[^\"'#\\n;]{0,80};){0,6})[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^\"'#\\n;]{0,80};){0,6}[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optim[ \\t]*[(][ \\t]*(?:(?:par[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*(?:shape[ \\t]*=[ \\t]*)?shape_hat[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?rate_hat[ \\t]*[)][ \\t]*,[ \\t]*(?:fn[ \\t]*=[ \\t]*)?neg_ll|fn[ \\t]*=[ \\t]*neg_ll[ \\t]*,[ \\t]*par[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:shape[ \\t]*=[ \\t]*)?shape_hat[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?rate_hat[ \\t]*[)])[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^\"'#\\n;]{0,80};){0,6}[ \\t]*([A-Za-z.][A-Za-z0-9_.]{0,30})[ \\t]*(?:<-|=)[ \\t]*c[ \\t]*[(][ \\t]*(?:shape[ \\t]*=[ \\t]*)?shape_hat[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?rate_hat[ \\t]*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]{0,400}\\n(?:[^\"'#\\n;]{0,80};){0,6}[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^\"'#\\n;]{0,80};){0,4}[ \\t]*|[^\\n]{0,80}\\n(?:[\\s\\S]{0,400}\\n)?(?:[^\"'#\\n;]{0,80};){0,6}[ \\t]*)fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optim[ \\t]*[(][ \\t]*(?:(?:par[ \\t]*=[ \\t]*)?\\2[ \\t]*,[ \\t]*(?:fn[ \\t]*=[ \\t]*)?neg_ll|fn[ \\t]*=[ \\t]*neg_ll[ \\t]*,[ \\t]*par[ \\t]*=[ \\t]*\\2)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Great! Passing c(shape_hat, rate_hat) puts optim() right near the MLE peak (4.354, 0.227) in just 49 evaluations.", "no":"Pass the two-element vector with shape_hat first and rate_hat second inside par = c(..., ...)."}
::hint `neg_ll` reads `shape = p[1]` and `rate = p[2]`, so keep that exact order in `c()`.
::hint Replace `____` with `c(shape_hat, rate_hat)`.
::solution
```r
# Launch Gamma MLE starting from the MoM parameter pair
set.seed(42)
sessions <- round(rgamma(40, shape = 4, rate = 0.2), 1)
x_bar <- mean(sessions)
m2 <- mean((sessions - x_bar)^2)
shape_hat <- x_bar^2 / m2
rate_hat <- x_bar / m2
neg_ll <- function(p) {
  if (any(p <= 0)) return(Inf)
  -sum(dgamma(sessions, shape = p[1], rate = p[2], log = TRUE))
}
fit <- optim(par = c(shape_hat, rate_hat), fn = neg_ll)
round(fit$par, 3)
```

=== step === concept
## Simulation: MoM vs MLE Across 400 Samples

On one sample, MoM (`4.399`) and MLE (`4.354`) looked nearly identical. To judge which estimator is more precise in general, repeat the experiment across `400` fresh samples of `n = 40` charging sessions (true `shape = 4`, `rate = 0.2`).

Here `numeric(n_runs)` creates an empty vector of `400` zeros to store each estimate, and root mean squared error (RMSE, `sqrt(mean((est - 4)^2))`) summarizes typical distance from the true `shape = 4`.

```r
# Compare MoM and MLE for Gamma shape across 400 samples (n = 40)
set.seed(7)
n_runs <- 400
mom_sh <- numeric(n_runs)
mle_sh <- numeric(n_runs)
for (i in 1:n_runs) {
  x <- rgamma(40, shape = 4, rate = 0.2)
  m2 <- mean((x - mean(x))^2)
  mom_sh[i] <- mean(x)^2 / m2
  nll <- function(p) if (any(p <= 0)) Inf else -sum(dgamma(x, shape = p[1], rate = p[2], log = TRUE))
  mle_sh[i] <- optim(c(mom_sh[i], mean(x) / m2), nll)$par[1]
}
round(c(mom_mean = mean(mom_sh), mle_mean = mean(mle_sh),
        mom_sd = sd(mom_sh), mle_sd = sd(mle_sh),
        mom_rmse = sqrt(mean((mom_sh - 4)^2)), mle_rmse = sqrt(mean((mle_sh - 4)^2))), 3)
#> mom_mean mle_mean   mom_sd   mle_sd mom_rmse mle_rmse
#>    4.404    4.316    1.182    1.001    1.247    1.049
```

Both estimators average slightly above `4` at `n = 40` (`4.404` vs `4.316`), yet MLE is noticeably tighter: its SD drops from `1.182` to `1.001`, cutting RMSE from `1.247` to `1.049` (about `16%` lower error).

=== step === widget
## Compare Error Across Sample Sizes

Running the same `400`-sample simulation (true `shape = 4`, `rate = 0.2`) at `n = 20` and `n = 80` shows how both estimators behave as data grows. Toggle between `bar` (anchored at zero, showing the big drop from `n = 20` to `n = 80`) and `point` (zoomed dot view highlighting the gap between MoM and MLE).

::widget chart-plotter {"data":[{"x":"MoM n=20","y":2.085},{"x":"MLE n=20","y":1.807},{"x":"MoM n=80","y":0.776},{"x":"MLE n=80","y":0.675}],"geoms":["bar","point"],"x":"setting","y":"rmse","code":{"bar":"ggplot(df, aes(factor(setting, levels = c(\"MoM n=20\", \"MLE n=20\", \"MoM n=80\", \"MLE n=80\")), rmse)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = NULL, y = \"RMSE of shape estimate\")","point":"ggplot(df, aes(factor(setting, levels = c(\"MoM n=20\", \"MLE n=20\", \"MoM n=80\", \"MLE n=80\")), rmse)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  labs(x = NULL, y = \"RMSE of shape estimate\")"}}

Inside the chart code, `factor(setting, levels = ...)` keeps the bars in simulation order rather than sorting alphabetically. At both sample sizes, MLE edges out MoM (`1.807` vs `2.085` at `n = 20`; `0.675` vs `0.776` at `n = 80`), while quadrupling `n` slashes error by over 60% for both methods.

=== step === concept
## A Classic Pitfall: Out-of-Range Estimates

Higher variance is not the only limitation of matching moments. Because MoM only matches summary averages and ignores individual data boundaries, it can occasionally produce an **impossible** estimate.

<img src="www/lesson-diagrams/Matching-Moments-to-Estimate-a-Parameter/mom-out-of-range.webp" alt="Four kraft tan energy bars (three short, one tall) with a dashed amber horizontal ceiling line cutting across the tall bar below a solid emerald cap resting flush on its top." data-caption="Schematic view: the MoM ceiling (amber) cuts below the tallest session, while the MLE cap (emerald) sits flush at the maximum." class="lesson-intuition-img">

Suppose a prototype battery buffer caps added energy between `0` and an unknown ceiling `theta` kWh, modeled as `Uniform(0, theta)`. Its theoretical mean is `theta / 2`, so MoM solves `theta_hat = 2 * x_bar`. Check what happens on a skewed sample of four charging sessions: `10`, `12`, `15`, and `39` kWh.

```r
# Compare Uniform(0, theta) MoM estimate against the observed maximum
kwh <- c(10, 12, 15, 39)
x_bar <- mean(kwh)
c(x_bar = x_bar, theta_mom = 2 * x_bar, max_observed = max(kwh))
#>        x_bar    theta_mom max_observed
#>           19           38           39
```

MoM claims the hard ceiling is `theta_mom = 38` kWh, even though a car already received **39 kWh**! By contrast, the MLE for `Uniform(0, theta)` is `max(kwh) = 39` (any ceiling below `39` gives `39` zero likelihood, while any ceiling above `39` spreads density `1 / theta` thinner), so it never contradicts an observation.

Separately, on skewed samples, a single large value also inflates `m2` (because gaps are squared), making Gamma's MoM estimate noisier than MLE.

=== step === quiz
## When MoM Shines vs Stumbles

Select every statement that is TRUE about the Method of Moments.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"You nailed all three: exact match on Poisson and Exponential, instant optim() starts, and possible out-of-range bounds.", "no":"Check the statements about var() vs m2 and whether MoM ever beats MLE variance on two-parameter models."}
- For Poisson and Exponential models, MoM gives the exact same formula as MLE.
- For any Gamma sample, var(x) and mean((x - mean(x))^2) always return the exact same value.
- Closed-form MoM estimates make fast, reliable starting values for optim() when fitting MLE.
- Matching moments alone can occasionally yield an impossible bound smaller than the largest observed value.
- On two-parameter Gamma models, MoM always has lower variance than MLE.
::hint `var()` divides by `n - 1`, whereas `m2` divides by `n`.
::hint Remember our 400-sample Gamma simulation comparing `mom_sd` and `mle_sd`.

=== step === concept
## Putting It Together: MoM vs MLE

Here is the full comparison across every distribution Devon tracked at the charging hub:

| Model | Unknowns | MoM Formula | Matches MLE? | Watch Out For |
|---|---|---|---|---|
| Poisson | `lambda` | `x_bar` | Yes (exact) | Count data (whole numbers, 0 and up) |
| Exponential | `rate` | `1 / x_bar` | Yes (exact) | Unit flip: rate is per unit time |
| Gamma | `shape`, `rate` | `x_bar^2 / m2`, `x_bar / m2` | No (slightly higher variance) | Divide `m2` by `n`; great start for `optim()` |
| Uniform(0, `theta`) | `theta` | `2 * x_bar` | No (MLE is `max(x)`) | Can return a ceiling below `max(x)` |

When a model's MoM formula matches MLE, or when numerical optimization needs a reliable starting guess, MoM gives you the fastest path from raw data to parameter estimates.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH e-Handbook of Statistical Methods, Section 1.3.6.5.1: Method of Moments](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3651.htm)
- [R Documentation: The Gamma Distribution (stats)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/GammaDist.html)
- [R Documentation: The Exponential Distribution (stats)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [R Documentation: General-purpose Optimization, optim() (stats)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optim.html)

=== step === complete
## You Can Now Match Moments

You can now apply the three-step Method of Moments recipe in base R: compute `x_bar` and `m2 = mean((x - x_bar)^2)`, equate them to theoretical moment formulas, and solve algebraically for Poisson (`lambda_hat = x_bar`), Exponential (`rate_hat = 1 / x_bar`), and Gamma (`shape_hat = x_bar^2 / m2`, `rate_hat = x_bar / m2`).

You also saw by formula and numerical check where MoM matches MLE identically, and through simulation where it trails slightly in variance while giving `optim()` fast starting values, plus how ignoring data boundaries can produce impossible estimates like `theta_hat = 38` below an observed `39`.
