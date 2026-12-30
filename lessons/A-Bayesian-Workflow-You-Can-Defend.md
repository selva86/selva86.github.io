---
title: "Bayesian Data Analysis Lesson 8: A Principled Bayesian Workflow"
description: "Run a complete seven-stage Bayesian count regression workflow in base R: prior checks, four-chain Metropolis MCMC, split R-hat and ESS, posterior predictive checks, WAIC, prior sensitivity, and honest credible intervals."
post_type: "LESSON"
curriculum_id: "4.110.8"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "8"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Priors-That-Regularize-Without-Dictating"
course_next: ""
catalog_blurb: "Run a seven-step Bayesian count workflow from prior check to report."
target_minutes: "14"
---

=== step === cover
## A Principled Bayesian Workflow

<img src="www/lesson-scenes/A-Bayesian-Workflow-You-Can-Defend.webp" alt="Split bus brake-drum hub contrasting an exposed rotor with dust puffs and five amber alert arcs on the left against a green protective dust shield with two calm dots on the right" class="lesson-scene-img">

Oakridge Bus Depot fitted new dust shields onto the brake sensors of its 45 city buses to cut down on false maintenance alerts.

In the 30 days before the retrofit, mechanics logged **161 alerts** (5.4 per day). In the 30 days after, they logged **82 alerts** (2.7 per day), roughly half as many.

Before approving a rollout to four other depots, the city council wants proof the drop is real and large enough to pay back the cost, not just a lucky month or a fragile calculation.

What ordered sequence of checks turns a raw before-and-after count comparison into a Bayesian analysis you can actually defend?

=== step === concept
## Why order matters before you trust a result

Skip checking your priors and a model can quietly assume the depot logs millions of alerts a day. Skip checking the sampler or data fit and you can quote a razor-sharp interval from a broken chain or the wrong distribution.

A **principled Bayesian workflow** arranges seven checks into one gated sequence. Each gate catches one specific failure before it contaminates the next step, and the three dashed amber arrows show where you loop back when a gate fails.

<img src="www/lesson-diagrams/A-Bayesian-Workflow-You-Can-Defend/workflow-loop.svg" alt="Flow diagram of the seven-stage principled Bayesian workflow showing three dashed amber repair loops: Stage 2 back to Stage 1 for impossible priors, Stage 4 back to Stage 3 for poor chain mixing, and Stage 5 back to Stage 1 for model misfit" class="lesson-diagram">

In production, teams run these same seven stages using tools such as Stan, `brms`, `bayesplot`, and `loo`. Here you will run every stage in plain base R so nothing stays hidden behind a black box.

=== step === quiz
## Put the workflow gates in order

Arrange these five milestones in the order that prevents silent modeling errors.

::reorder {"gate":true, "prompt":"Drag the milestones into the principled workflow order from first to last.", "ok":"Exact order. You check priors before fitting, check convergence before trusting draws, and check data fit before reporting intervals.", "no":"Think about what each gate protects: priors come before fitting, chains must converge before you simulate from them, and reporting always comes last."}
- Write the generative model and initial priors
- Simulate counts from the priors before touching the data
- Fit multiple chains and verify convergence
- Compare simulated posterior counts to observed data
- Report the rate ratio, credible interval, and target probability
::hint Start by specifying the model, then stress-test your priors before using the observed alert counts.
::hint You cannot trust posterior predictions until your sampler has converged.

=== step === widget
## Look at the 60 days of depot alerts first

Before writing any model, inspect all 60 daily alert counts from Oakridge Bus Depot. Toggle between `boxplot` and `point` to see the spread, high-alert days, and zero-alert days in each 30-day window.

::widget chart-plotter {"data":[{"x":"before","y":8,"fill":"before"},{"x":"before","y":8,"fill":"before"},{"x":"before","y":3,"fill":"before"},{"x":"before","y":6,"fill":"before"},{"x":"before","y":5,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":6,"fill":"before"},{"x":"before","y":2,"fill":"before"},{"x":"before","y":5,"fill":"before"},{"x":"before","y":6,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":6,"fill":"before"},{"x":"before","y":8,"fill":"before"},{"x":"before","y":3,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":8,"fill":"before"},{"x":"before","y":9,"fill":"before"},{"x":"before","y":2,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":5,"fill":"before"},{"x":"before","y":7,"fill":"before"},{"x":"before","y":2,"fill":"before"},{"x":"before","y":10,"fill":"before"},{"x":"before","y":8,"fill":"before"},{"x":"before","y":2,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":7,"fill":"before"},{"x":"before","y":4,"fill":"before"},{"x":"before","y":7,"fill":"before"},{"x":"after","y":4,"fill":"after"},{"x":"after","y":4,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":3,"fill":"after"},{"x":"after","y":0,"fill":"after"},{"x":"after","y":4,"fill":"after"},{"x":"after","y":0,"fill":"after"},{"x":"after","y":1,"fill":"after"},{"x":"after","y":5,"fill":"after"},{"x":"after","y":3,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":0,"fill":"after"},{"x":"after","y":6,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":6,"fill":"after"},{"x":"after","y":5,"fill":"after"},{"x":"after","y":3,"fill":"after"},{"x":"after","y":6,"fill":"after"},{"x":"after","y":3,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":2,"fill":"after"},{"x":"after","y":4,"fill":"after"},{"x":"after","y":0,"fill":"after"},{"x":"after","y":4,"fill":"after"},{"x":"after","y":3,"fill":"after"},{"x":"after","y":1,"fill":"after"},{"x":"after","y":1,"fill":"after"},{"x":"after","y":2,"fill":"after"}],"geoms":["boxplot","point"],"x":"period","y":"alerts","code":{"boxplot":"ggplot(depot, aes(period, alerts, fill = period)) +\n  geom_boxplot()","point":"ggplot(depot, aes(period, alerts, color = period)) +\n  geom_point()"}}

Before-retrofit days range from 2 to 10 alerts (no zero days). After-retrofit days shift down to 0 through 6 alerts, with four zero-alert days. Notice every count is a non-negative integer, which points straight toward a count likelihood.

=== step === concept
## Stage 1a: Summarize the 60 days of depot alerts

Before specifying a model, load the 60 daily counts into `before` and `after` and check the center, spread, zero days, and maximum in each 30-day window.

A **Poisson distribution assumes variance equals the mean**. Comparing each window's sample variance to its mean tells us right away whether Poisson is a plausible starting likelihood.

```r
# Load the 60 daily counts and summarize both 30-day windows
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)

round(c(
  before_mean = mean(before), before_var = var(before),
  before_zeros = sum(before == 0), before_max = max(before),
  after_mean = mean(after), after_var = var(after),
  after_zeros = sum(after == 0), after_max = max(after),
  raw_drop_pct = 100 * (1 - mean(after) / mean(before))
), 2)
#>  before_mean   before_var before_zeros   before_max   after_mean    after_var
#>         5.37         5.14         0.00        10.00         2.73         3.24
#>  after_zeros    after_max raw_drop_pct
#>         4.00         6.00        49.07
```

In both windows the variance sits close to the mean (`5.14` vs `5.37` before; `3.24` vs `2.73` after), making Poisson a sensible starting point. Zero-alert days jump from `0` to `4`, the maximum falls from `10` to `6`, and the raw drop is `49.07%`, though that single number hides how uncertain a 60-day sample is.

=== step === concept
## Stage 1b: Write the generative model

Start by turning three simple log-scale numbers into daily alert rates with `exp()`:

1. Baseline `b0 = 1.5` gives `exp(1.5) = 4.48` alerts per day before the retrofit.
2. If `b1 = -0.5`, the after rate is `4.48` multiplied by `exp(-0.5) = 0.61`, giving `exp(1.5 - 0.5) = 2.72` alerts per day.
3. If `b1 = 0`, the rate stays `4.48`. If `b1 = 0.5`, it climbs to `exp(1.5 + 0.5) = 7.39`.

That structure is a **Poisson log-link regression**. Let $y_i$ be day $i$'s count, $\lambda_i$ be its expected rate, and `after` be `0` before and `1` after:

$$y_i \sim \text{Poisson}(\lambda_i), \qquad \log(\lambda_i) = b_0 + b_1 \cdot \text{after}_i$$

$$\lambda_i = \exp(b_0 + b_1 \cdot \text{after}_i)$$

Because `exp()` is positive, predictions stay above zero, and `exp(b1)` turns `b1` into a **rate ratio** multiplying the baseline rate.

```r
# Verify how log-scale slopes translate into daily rates and a rate ratio
round(c(drop_neg05 = exp(1.5 - 0.5), flat_0 = exp(1.5), rise_pos05 = exp(1.5 + 0.5), ratio_neg05 = exp(-0.5)), 2)
#>  drop_neg05      flat_0  rise_pos05 ratio_neg05
#>        2.72        4.48        7.39        0.61
```

Finally, assign initial placeholder priors of `Normal(0, 10)` to `b0` and `b1`. Stage 2 tests them before touching the data.

=== step === quiz
## Predict what a slope of -0.6 means

In a Poisson log-link model, a negative slope `b1` shrinks the daily alert rate by multiplying by `exp(b1)`.

::predict {"correct":2, "gate":true, "code":"round(exp(-0.6), 2)", "ok":"Right. exp(-0.6) is 0.55, meaning the daily alert rate after the retrofit is 55% of the baseline rate (a 45% reduction).", "no":"A slope of -0.6 sits on the log scale, so exp(-0.6) must be positive and below 1."}
- -0.60
- 0.55
- 1.82
::hint Remember exp(0) = 1. Negative inputs produce values between 0 and 1.
::hint Try recalling exp(-0.5) = 0.61 from the previous step.

=== step === concept
## Stage 2a: Why sloppy priors break a log-link model

Suppose someone copies a "harmless flat" default prior like `Normal(0, 10)` for both `b0` and `b1`. On a linear scale, two standard deviations (plus or minus 20) sounds modest. Inside `exp()`, a single draw of `b0 + b1 = 20` predicts **485 million** alerts in one day.

<img src="www/lesson-diagrams/A-Bayesian-Workflow-You-Can-Defend/prior-exp-explosion.webp" alt="Small kraft-tan brake-sensor dome erupting through a flared nozzle into oversized concentric amber alert arcs, with a tiny calm green cap beside it" data-caption="A modest-looking prior on the log scale erupts into billions of daily alerts once passed through the exponential link." class="lesson-intuition-img">

Checking what your priors imply *before* touching the data is called a **prior predictive check**. Run `rnorm()` to draw 1,000 parameter pairs from the sloppy prior and convert them to daily rates with `exp()`. In the last line, `mean(rate_bad > 1000)` averages `TRUE = 1` and `FALSE = 0` to return the fraction of draws above `1,000`.

```r
# Stage 2a: Prior predictive check for sloppy Normal(0, 10) priors
set.seed(101)
b0_bad <- rnorm(1000, mean = 0, sd = 10)
b1_bad <- rnorm(1000, mean = 0, sd = 10)
rate_bad <- exp(b0_bad + b1_bad)

quantile(rate_bad, c(0.50, 0.75, 0.90, 0.95, 1.00))
#>          50%          75%          90%          95%         100%
#> 3.929020e-01 1.794721e+04 4.187525e+07 4.089539e+09 3.967162e+17

c(share_above_1000 = mean(rate_bad > 1000), share_below_001 = mean(rate_bad < 0.01))
#> share_above_1000  share_below_001
#>            0.321            0.398
```

The median (`0.39` alerts/day) looks tame, which is how sloppy priors slip past casual checks. Yet `32.1%` of draws predict over 1,000 alerts per day, the 95th percentile reaches **4.09 billion**, and `39.8%` sit below `0.01` alerts per day. This gate fails immediately: loop back to Stage 1 and fix the priors.

=== step === concept
## Stage 2b: Fix the priors and simulate again

For a 45-bus depot, typical days produce a handful of alerts, not billions. Set **weakly informative priors** scaled to the problem:

- `b0 ~ Normal(1.5, 0.6)` centers the before-retrofit rate at `exp(1.5) = 4.48` alerts/day, covering `exp(0.3) = 1.35` to `exp(2.7) = 14.88` within two standard deviations.
- `b1 ~ Normal(0, 0.5)` centers the slope at no change (`rate ratio = 1`), covering roughly a `63%` drop to a `2.7x` jump within two standard deviations.

Next, use `rpois(n, lambda)` to simulate `n` random integer counts from each Poisson rate `lambda` and check the full distribution of plausible daily counts.

```r
# Simulate daily counts from weakly informative priors before fitting
set.seed(102)
b0_ok <- rnorm(1000, mean = 1.5, sd = 0.6)
b1_ok <- rnorm(1000, mean = 0, sd = 0.5)

sim_before <- rpois(1000, lambda = exp(b0_ok))
sim_after  <- rpois(1000, lambda = exp(b0_ok + b1_ok))

quantile(sim_before, c(0, 0.5, 0.95, 0.99, 1))
#>    0%   50%   95%   99%  100%
#>  0.00  4.00 13.00 19.01 38.00

quantile(sim_after, c(0, 0.5, 0.95, 0.99, 1))
#>   0%  50%  95%  99% 100%
#>    0    4   18   29   64

c(before_le_30 = mean(sim_before <= 30), after_le_30 = mean(sim_after <= 30))
#> before_le_30  after_le_30
#>        0.999        0.994
```

Both simulated medians sit at `4` alerts/day, 95% of days stay at or below `13` (before) and `18` (after), and `99.4%` of after-days sit at `30` or below. Extreme tail days remain possible without wasting belief on billions of alerts. Stage 2 passes.

=== step === quiz
## Estimate a weakly informative prior spread

Under `b1 ~ Normal(0, 0.5)`, a draw two standard deviations above zero is `b1 = +1.0`. Roughly what multiplicative rate ratio does that allow?

::slider-guess {"gate":true, "min":0.5, "max":5, "step":0.1, "start":1.5, "answer":2.7, "tol":0.3, "label":"Slide to the approximate value of exp(1.0)", "unit":"x", "ok":"Spot on. exp(1.0) is 2.72x, so Normal(0, 0.5) easily allows alerts to nearly triple or fall by nearly two thirds.", "no":"Remember exp(0) = 1 and exp(0.5) = 1.65. Going another 0.5 up multiplies 1.65 by 1.65 again."}
::hint exp(1.0) is Euler's number e.
::hint Since exp(0.5) is about 1.65, exp(1.0) is roughly 1.65 times 1.65.

=== step === concept
## Stage 3a: Score any parameter guess with log_post()

Before running a sampler, you need a function that scores any candidate pair `(b0, b1)`. Compare two simple guesses on the depot data: a flat guess `(0, 0)` that predicts `1` alert/day everywhere, and a realistic guess `(1.6, -0.6)` that predicts about `5.0` before and `2.7` after.

In base R, `dpois(y, lambda, log = TRUE)` returns the log-probability of each observed count under Poisson rate `lambda`, and `dnorm(x, mean, sd, log = TRUE)` does the same for a Normal prior. Adding logs instead of multiplying raw probabilities stops tiny numbers from rounding down to zero.

Here `x` is the `0/1` `after` indicator (avoiding collision with the `after` count vector) and `eta` is the linear log-rate predictor `b0 + b1 * x`. The `dnorm()` calls apply Stage 2b's priors: `Normal(1.5, 0.6)` for `b0` and `Normal(0, 0.5)` for `b1`.

```r
# Score two concrete guesses with the log-posterior function
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after)
x <- c(rep(0, 30), rep(1, 30))

log_post <- function(par, y, x, sd0 = 0.6, sd1 = 0.5) {
  eta <- par[1] + par[2] * x
  ll <- sum(dpois(y, lambda = exp(eta), log = TRUE))
  lp <- dnorm(par[1], 1.5, sd0, log = TRUE) + dnorm(par[2], 0, sd1, log = TRUE)
  ll + lp
}

round(c(flat_guess = log_post(c(0, 0), y, x), better_guess = log_post(c(1.6, -0.6), y, x)), 2)
#>   flat_guess better_guess
#>      -299.25      -127.40
```

The realistic guess beats the flat guess by **171.85 log-points** (`-127.40` vs `-299.25`). Higher (less negative) log-posterior scores mark parameter pairs that fit the data and prior much better.

=== step === tryit
## Try it: Compute one Poisson log-likelihood

The setup builds `y`, `x`, and the linear predictor `eta <- 1.6 - 0.6 * x`. Replace `____` so `ll_guess` holds the summed Poisson log-likelihood across all 60 days using `sum()`, `dpois()`, and `exp()`.

```r
# Compute the Poisson log-likelihood for eta <- 1.6 - 0.6 * x
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after)
x <- c(rep(0, 30), rep(1, 30))
eta <- 1.6 - 0.6 * x

ll_guess <- ____
round(ll_guess, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(ll_guess)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ll_guess[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:(?:(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?exp[ \\t]*[(][ \\t]*eta[ \\t]*[)]|lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?y|exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*y)[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)])[ \\t]*[)][ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:(?:(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?exp[ \\t]*[(][ \\t]*eta[ \\t]*[)]|lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?y|exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*y)[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)])[ \\t]*[)])\\s*[)]|(?:(?:stats::)?dpois[ \\t]*[(][ \\t]*(?:(?:(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?exp[ \\t]*[(][ \\t]*eta[ \\t]*[)]|lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?y|exp[ \\t]*[(][ \\t]*eta[ \\t]*[)][ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*y)[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)|(?:x[ \\t]*=[ \\t]*)?y[ \\t]*,[ \\t]*log[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*lambda[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*eta[ \\t]*[)])[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)ll_guess[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*\\2[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Clean work. That single sum gives -126.03, which is the data-fit piece of log_post() before adding the two Normal log-priors.", "no":"Wrap dpois(y, lambda = exp(eta), log = TRUE) inside sum() and assign the result to ll_guess."}
::hint Remember dpois() takes observed counts y, positive rate lambda = exp(eta), and log = TRUE.
::hint Wrap the dpois(...) vector in sum(...) so all 60 daily log-probabilities add into one score.
::solution
```r
# Compute the Poisson log-likelihood for eta <- 1.6 - 0.6 * x
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after)
x <- c(rep(0, 30), rep(1, 30))
eta <- 1.6 - 0.6 * x

ll_guess <- sum(dpois(y, lambda = exp(eta), log = TRUE))
round(ll_guess, 2)
```

=== step === concept
## Stage 3b: Write the Metropolis chain function

Before launching multiple chains, build one reusable sampler function `run_chain()`. Each iteration proposes a random jump scaled by `prop_sd = c(0.11, 0.16)`, hand-tuned near the posterior spread to keep acceptance around `35%` to `40%`, and accepts whenever `log(runif(1))` falls below `prop_lp - cur_lp`.

We run `4,500` iterations and drop the first `500` warm-up draws (**burn-in**), then run a quick one-chain smoke test from `(0.5, 0.8)` to check the acceptance rate and post-burn-in means.

```r
# --- Setup (same data and log_post) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after)
x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x, sd0 = 0.6, sd1 = 0.5) {
  eta <- par[1] + par[2] * x
  sum(dpois(y, lambda = exp(eta), log = TRUE)) +
    dnorm(par[1], 1.5, sd0, log = TRUE) + dnorm(par[2], 0, sd1, log = TRUE)
}

# --- New in this step ---
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16), sd0 = 0.6, sd1 = 0.5) {
  draws <- matrix(0, nrow = n_iter, ncol = 2)
  colnames(draws) <- c("b0", "b1")
  cur <- start
  cur_lp <- log_post(cur, y, x, sd0, sd1)
  acc <- 0
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd)
    prop_lp <- log_post(prop, y, x, sd0, sd1)
    if (log(runif(1)) < prop_lp - cur_lp) {
      cur <- prop; cur_lp <- prop_lp; acc <- acc + 1
    }
    draws[i, ] <- cur
  }
  list(draws = draws, accept = acc / n_iter)
}

set.seed(2026)
ch1 <- run_chain(c(0.5, 0.8), y, x)
round(c(accept = ch1$accept, colMeans(ch1$draws[501:4500, ])), 3)
#> accept     b0     b1
#>  0.379  1.653 -0.615
```

The smoke-test chain accepts `37.9%` of proposals, right in our target window, and lands near `b0 = 1.653` and `b1 = -0.615`. Next we start four chains from opposite corners to confirm this was not a lucky single run.

=== step === concept
## Stage 3b: Launch four scattered chains

One lone chain can linger in a bad corner and look calm. Starting **four independent chains** from opposite corners `(0.5, 0.8)`, `(2.5, -0.8)`, `(1.0, -1.2)`, and `(2.0, 0.5)` lets you verify they all travel to the same posterior region.

<img src="www/lesson-diagrams/A-Bayesian-Workflow-You-Can-Defend/four-chains-converge.webp" alt="Four colored winding paths starting from outer corner pins and converging inward into one central emerald and tan bus brake-drum hub" data-caption="Launching four independent chains from opposite corners confirms they all travel to the same shared posterior target." class="lesson-intuition-img">

Each chain runs `4,500` iterations and keeps rows `501:4500` (`4,000` draws after burn-in). `do.call(rbind, kept)` stacks those four `4,000 x 2` matrices into one pooled `16,000`-row matrix `post`.

```r
# --- Setup (same data, log_post, and run_chain) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after)
x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x, sd0 = 0.6, sd1 = 0.5) {
  eta <- par[1] + par[2] * x
  sum(dpois(y, lambda = exp(eta), log = TRUE)) +
    dnorm(par[1], 1.5, sd0, log = TRUE) + dnorm(par[2], 0, sd1, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16), sd0 = 0.6, sd1 = 0.5) {
  draws <- matrix(0, nrow = n_iter, ncol = 2)
  colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x, sd0, sd1); acc <- 0
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x, sd0, sd1)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp; acc <- acc + 1 }
    draws[i, ] <- cur
  }
  list(draws = draws, accept = acc / n_iter)
}

# --- New in this step ---
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
chains <- lapply(starts, function(s) run_chain(s, y, x))
kept <- lapply(chains, function(ch) ch$draws[501:4500, ])
post <- do.call(rbind, kept)

round(sapply(chains, function(ch) ch$accept), 3)
#> [1] 0.379 0.394 0.384 0.387

round(colMeans(post), 3)
#>     b0     b1
#>  1.659 -0.627
```

All four acceptance rates land right between `0.379` and `0.394`, squarely in the healthy `25%` to `45%` zone for a two-parameter random walk. Pooled posterior means are `b0 = 1.659` and `b1 = -0.627`, though we do not trust them until Stage 4 confirms convergence.

=== step === widget
## Feel how proposal step size moves acceptance and mixing

Before computing convergence numbers on our depot chains, toggle the three proposal widths below on a simple normal-mean target to feel how step size trades acceptance rate for mixing.

::widget mcmc-walk {}

Notice the trap at both ends: tiny proposals push acceptance near 90% while the trace barely crawls, and huge proposals drop acceptance so low that the trace freezes in flat steps. Our depot sampler's `38%` to `39%` sits near the sweet spot.

=== step === quiz
## Fix a chain stuck at 5% acceptance

In the sampler widget above, huge proposal steps freeze the trace in long flat plateaus because almost every jump overshoots into low-probability territory.

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Shrinking prop_sd brings proposed jumps back near the posterior spread, raising acceptance from 5% into the healthy 25% to 45% zone.", "no":"Think about why a huge proposal is rejected: the jump lands too far into the low-probability tails. Making jumps even wider freezes the chain more."}
- Shrink prop_sd so proposed jumps stay closer to the posterior peak
- Double prop_sd to force the chain to jump even farther each step
- Keep prop_sd fixed and set burn-in to zero
::hint A chain stuck at 5% acceptance is proposing jumps far too wide for the posterior peak.
::hint Moving away from the huge-step trap means making the proposal step size smaller.

=== step === concept
## Stage 4a: Verify chain agreement with split R-hat

Imagine chain 1 hovered around `b1 = -0.6` while chain 2 stalled near `-0.1`. Pooling them would hide a broken fit.

**Split R-hat** splits every chain into its first and second halves (`8` half-chains of `2,000` draws each) and compares **W** (the average variance *within* each half-chain) to **B** (the variance *between* the `8` half-chain means, scaled by `n`). Values below `1.01` show every chain settled into the same target.

```r
# --- Setup (same 4-chain kept draws) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
kept <- lapply(starts, function(s) run_chain(s, y, x))

# --- New in this step ---
split_rhat <- function(chain_list, col) {
  halves <- list(); k <- 1
  for (m in chain_list) {
    h <- floor(nrow(m) / 2)
    halves[[k]] <- m[1:h, col]; halves[[k + 1]] <- m[(h + 1):(2 * h), col]; k <- k + 2
  }
  n <- length(halves[[1]])
  W <- mean(sapply(halves, var))       # average within-half variance
  B <- n * var(sapply(halves, mean))   # between-half variance across all 8 halves
  sqrt((((n - 1) / n) * W + B / n) / W)
}

round(c(rhat_b0 = split_rhat(kept, "b0"), rhat_b1 = split_rhat(kept, "b1")), 4)
#> rhat_b0 rhat_b1
#>  1.0015  1.0033
```

Split R-hat is `1.0015` for `b0` and `1.0033` for `b1`, both well below `1.01`. The four chains agree on the same posterior region; next we check how fast each chain moves through it.

=== step === concept
## Stage 4b: Measure autocorrelation and effective sample size

Four chains can agree on the same center and still crawl, leaving `16,000` raw draws with only a couple hundred independent guesses worth of information. **Effective sample size (ESS)** discounts the raw count for serial correlation using `acf(..., lag.max = 100)`.

Three details explain the formula below:

- `acf(...)$acf[-1]` drops lag `0`, which is always `1.0` (every draw equals itself).
- We stop summing at the first negative autocorrelation because later wiggles past zero are random sampling noise.
- `1 + 2 * sum(...)` measures how positive autocorrelation inflates variance and shrinks `ESS` below the raw `16,000` rows.

```r
# --- Setup (same 4-chain kept draws) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
kept <- lapply(starts, function(s) run_chain(s, y, x))

# --- New in this step ---
ess_info <- function(chain_list, col, lag_max = 100) {
  n_tot <- sum(sapply(chain_list, nrow))
  acf_sum <- numeric(lag_max)
  for (m in chain_list) {
    acf_sum <- acf_sum + as.numeric(acf(m[, col], lag.max = lag_max, plot = FALSE)$acf)[-1]
  }
  mean_acf <- acf_sum / length(chain_list)
  neg <- which(mean_acf < 0)
  first_neg <- if (length(neg) > 0) neg[1] else NA_integer_
  cut <- if (length(neg) > 0) neg[1] - 1 else lag_max
  ess_val <- n_tot / (1 + 2 * if (cut >= 1) sum(mean_acf[1:cut]) else 0)
  c(ess = round(ess_val, 0), neg_lag = first_neg)
}

rbind(b0 = ess_info(kept, "b0"), b1 = ess_info(kept, "b1"))
#>     ess neg_lag
#> b0 1633      33
#> b1 1501      25
```

Across the four-chain average ACF, autocorrelation first drops below zero at lags `33` and `25` (far inside `lag.max = 100`), giving effective sample sizes of `1,633` and `1,501`. Both clear the `400` threshold comfortably, so Stage 4 passes; if either check had failed, we would return to Stage 3 to re-tune `prop_sd` or run longer.

=== step === quiz
## Which sampler checks pass the gate?

Select every diagnostic result that signals healthy Metropolis MCMC convergence.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Low split R-hat (below 1.01) confirms the four chains agree, and an ESS of 1,500 gives plenty of independent information.", "no":"Watch out for the two crawling-chain traps: 96% acceptance and stubborn autocorrelation above 0.80 both mean the chain is barely moving."}
- Split R-hat is 1.003 across four scattered chains
- Acceptance rate is 96% with tiny proposal steps
- Effective sample size is 1,500 after removing burn-in
- Autocorrelation stays above 0.80 past lag 100
::hint Ask which two numbers show chains both agree with each other and move freely.
::hint Remember why the tiny-step option in the sampler widget looked misleadingly high on acceptance.

=== step === concept
## Stage 5a: Run a posterior predictive check (PPC)

A passing R-hat only proves the sampler solved the math of *your* model. It does not prove a Poisson distribution actually matches real depot alerts.

In a **posterior predictive check (PPC)**, we draw `1,000` parameter pairs from the posterior, simulate a fresh 60-day alert dataset for each pair with `rpois()`, and compare four summaries to Oakridge's real data: **before mean**, **after mean**, **total zero-alert days**, and **maximum single-day count**.

```r
# --- Setup (same 4-chain posterior matrix post) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))

# --- New in this step ---
set.seed(303)
idx <- sample(1:nrow(post), 1000)
rep_mb <- rep_ma <- rep_z <- rep_mx <- numeric(1000)
for (k in 1:1000) {
  yr <- rpois(length(y), exp(post[idx[k], "b0"] + post[idx[k], "b1"] * x))
  rep_mb[k] <- mean(yr[x == 0]); rep_ma[k] <- mean(yr[x == 1])
  rep_z[k]  <- sum(yr == 0);     rep_mx[k] <- max(yr)
}

round(rbind(
  mean_before = c(obs = mean(before), quantile(rep_mb, c(0.025, 0.975)), p = mean(rep_mb >= mean(before))),
  mean_after  = c(obs = mean(after),  quantile(rep_ma, c(0.025, 0.975)), p = mean(rep_ma >= mean(after))),
  zeros_total = c(obs = sum(y == 0),  quantile(rep_z,  c(0.025, 0.975)), p = mean(rep_z >= sum(y == 0))),
  max_count   = c(obs = max(y),       quantile(rep_mx, c(0.025, 0.975)), p = mean(rep_mx >= max(y)))
), 3)
#>                obs  2.5%  97.5%     p
#> mean_before  5.367 4.199  6.433 0.435
#> mean_after   2.733 2.067  3.733 0.575
#> zeros_total  4.000 0.000  5.000 0.141
#> max_count   10.000 8.000 14.000 0.704
```

Every observed summary sits comfortably inside its 95% simulated range, and every tail check `p` (`mean(sim >= obs)`) stays well away from `0` and `1` (values near 0 or 1 mean the real data lie in the extreme tail of what the model simulates).

The four checks are: before mean `5.37` (`p = 0.435`), after mean `2.73` (`p = 0.575`), zero-alert days `4` (`p = 0.141`), and max count `10` (`p = 0.704`).

=== step === concept
## Stage 5b: What a failing PPC actually catches

Why check zeros and maximum counts when the model already matches the group means? Because a Poisson forces variance to equal the mean. Real count data sometimes have far wider swings (**overdispersion**) or far more empty days (**excess zeros**).

<img src="www/lesson-diagrams/A-Bayesian-Workflow-You-Can-Defend/ppc-pass-vs-fail.svg" alt="Two side-by-side histograms comparing 1,000 simulated maximum daily alert counts: Oakridge depot observed max of 10 sits near the peak on the left (pass), while an illustrative overdispersed observed max of 18 sits past every simulated bar on the right (fail)" class="lesson-diagram">

On the left, Oakridge's observed maximum (`10`) sits right on top of the tallest simulated bar (`258` of `1,000` runs). On the right, an illustrative observed maximum of `18` sits completely outside all `1,000` simulations, which is a red flag that a Poisson is too narrow.

If a PPC ever flags overdispersion or excess zeros (for example, `15` zero-alert days when simulations expect `0` to `5`), stop and return to Stage 1 to replace the Poisson with a Negative Binomial or zero-inflated model (typically fitted in Stan or `brms`). For Oakridge, Stage 5 passes cleanly.

=== step === quiz
## Match each symptom to the workflow gate that catches it

Connect each failure mode on the left to the specific workflow gate designed to stop it.

::match {"gate":true, "prompt":"Match each warning sign to the gate that catches it.", "pairs":[["Prior predicts 4 billion alerts per day","Stage 2: Prior predictive check"],["Proposal step barely moves and accepts 95%","Stage 3: Sampler tuning (MCMC)"],["Chains disagree with R-hat = 1.24","Stage 4: Convergence diagnostics"],["Observed max is 18 when sims peak at 10","Stage 5: Posterior predictive check"]], "ok":"All four matched. Each gate owns one distinct class of silent modeling error.", "no":"Look at what each symptom tests: impossible pre-data scales, proposal step size in the sampler, chain disagreement, or simulated-vs-observed data misfit."}
::hint Match pre-data absurdity to Stage 2 and chain disagreement to Stage 4.
::hint Tiny steps that barely move point to Stage 3 tuning, while Stage 5 checks simulated data against observed counts.

=== step === concept
## Stage 6a: Fit the null model for comparison

A passing PPC shows the Poisson model fits, yet a skeptical reviewer can still ask: *does including the retrofit indicator predict better than one flat average across all 60 days?*

To answer that, we fit a **null model** (intercept `b0` only, ignoring `after`). One chain mixes easily for a single intercept parameter, keeping `4,000` post-burn-in draws. To compare both models on equal footing, `sub_idx <- seq(1, nrow(post), by = 4)` thins the `16,000` full-model draws down to `4,000` before `sapply()` builds one `4,000 x 60` log-likelihood matrix per model.

```r
# --- Setup (same data and 4-chain posterior post) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))

# --- New in this step ---
log_post_null <- function(b0, y) sum(dpois(y, exp(b0), log = TRUE)) + dnorm(b0, 1.5, 0.6, log = TRUE)
set.seed(404)
b0_null <- numeric(4500); cur <- 1.2; cur_lp <- log_post_null(cur, y); acc_null <- 0
for (i in 1:4500) {
  prop <- cur + rnorm(1, 0, 0.15); prop_lp <- log_post_null(prop, y)
  if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp; acc_null <- acc_null + 1 }
  b0_null[i] <- cur
}
post_null <- b0_null[501:4500]

sub_idx <- seq(1, nrow(post), by = 4)
ll_full <- sapply(seq_along(y), function(i) dpois(y[i], exp(post[sub_idx, "b0"] + post[sub_idx, "b1"] * x[i]), log = TRUE))
ll_null <- sapply(seq_along(y), function(i) dpois(y[i], exp(post_null), log = TRUE))

round(c(accept_null = acc_null / 4500, mean_b0_null = mean(post_null)), 3)
#>  accept_null mean_b0_null
#>        0.460        1.397

rbind(ll_full = dim(ll_full), ll_null = dim(ll_null))
#>         [,1] [,2]
#> ll_full 4000   60
#> ll_null 4000   60
```

The null chain accepts `46.0%` of proposals around `b0 = 1.397`, and both log-likelihood matrices line up at `4,000` draws by `60` days.

=== step === concept
## Stage 6b: Compare full vs null with WAIC

With both `4,000 x 60` log-likelihood matrices ready, score each model using **WAIC** (`-2 * (lppd - p_waic)`), where **lower is better**. Here **lppd** is the log pointwise predictive density (how well the posterior predicts each observed day), and `p_waic` penalizes effective complexity using each day's log-likelihood variance `apply(ll_mat, 2, var)`.

Notice `log(colMeans(exp(ll_mat)))` averages each day's likelihood on the raw probability scale before taking `log()`. And `se_diff = sqrt(length(y) * var(wn$waic_i - wf$waic_i))` computes the paired standard error of the sum of all `60` daily WAIC differences.

```r
# --- Setup (same data, full and null log-likelihood matrices) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))
log_post_null <- function(b0, y) sum(dpois(y, exp(b0), log = TRUE)) + dnorm(b0, 1.5, 0.6, log = TRUE)
set.seed(404)
b0_null <- numeric(4500); cur <- 1.2; cur_lp <- log_post_null(cur, y)
for (i in 1:4500) {
  prop <- cur + rnorm(1, 0, 0.15); prop_lp <- log_post_null(prop, y)
  if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
  b0_null[i] <- cur
}
post_null <- b0_null[501:4500]
sub_idx <- seq(1, nrow(post), by = 4)
ll_full <- sapply(seq_along(y), function(i) dpois(y[i], exp(post[sub_idx, "b0"] + post[sub_idx, "b1"] * x[i]), log = TRUE))
ll_null <- sapply(seq_along(y), function(i) dpois(y[i], exp(post_null), log = TRUE))

# --- New in this step ---
calc_waic <- function(ll_mat) {
  lppd_i <- log(colMeans(exp(ll_mat)))
  p_i    <- apply(ll_mat, 2, var)
  waic_i <- -2 * (lppd_i - p_i)
  list(waic = sum(waic_i), p_waic = sum(p_i), waic_i = waic_i)
}
wf <- calc_waic(ll_full); wn <- calc_waic(ll_null)

round(c(waic_full = wf$waic, p_full = wf$p_waic, waic_null = wn$waic, p_null = wn$p_waic,
        delta_waic = wn$waic - wf$waic, se_diff = sqrt(length(y) * var(wn$waic_i - wf$waic_i))), 2)
#>  waic_full     p_full  waic_null     p_null delta_waic    se_diff
#>     255.15       2.00     279.61       1.40      24.46       9.78
```

The retrofit model scores **255.15** (`p_waic = 2.00`, matching its two parameters) versus **279.61** for the null model (`p_waic = 1.40`, slightly above `1` because mild underfit across the two windows inflates daily log-likelihood variance). That `24.46`-point gap is `2.5` times its standard error (`9.78`), showing clear out-of-sample predictive value for including the retrofit indicator.

=== step === concept
## Stage 6c: Stress-test the priors (sensitivity check)

Another reviewer asks: *did your weakly informative prior manufacture that drop?* To answer directly, widen both prior standard deviations dramatically, from `(0.6, 0.5)` to `(2.0, 2.0)` (four times wider on the slope `b1`), re-run all four chains, and compare the posterior medians and 95% intervals side by side.

<img src="www/lesson-diagrams/A-Bayesian-Workflow-You-Can-Defend/prior-sensitivity-calipers.webp" alt="Centered green brake-hub dial with a locked dark needle framed by a snug kraft-tan inner bracket and a much wider amber outer caliper arch" data-caption="Whether the outer prior bracket is snug tan or wide amber, the data hold the posterior estimate in nearly the same spot." class="lesson-intuition-img">

```r
# --- Setup (same data and helper) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x, sd0, sd1) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, sd0, log = TRUE) + dnorm(par[2], 0, sd1, log = TRUE)
}
run_chain <- function(start, y, x, sd0, sd1, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x, sd0, sd1)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x, sd0, sd1)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))

# --- New in this step ---
set.seed(2026); post_weak <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x, 0.6, 0.5)))
set.seed(505);  post_wide <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x, 2.0, 2.0)))

rr_weak <- exp(post_weak[, "b1"])
rr_wide <- exp(post_wide[, "b1"])
round(rbind(
  weak_rr = quantile(rr_weak, c(0.5, 0.025, 0.975)),
  wide_rr = quantile(rr_wide, c(0.5, 0.025, 0.975))
), 3)
#>           50%  2.5% 97.5%
#> weak_rr 0.533 0.416 0.687
#> wide_rr 0.511 0.391 0.667
```

Multiplying the slope prior SD by 4 moves the median rate ratio only from **0.533** (`46.7%` drop) to **0.511** (`48.9%` drop), right near the raw ratio `0.509` (`82 / 161`).

Both 95% credible intervals sit completely below `1.00` (no change) and even below `0.70` (a 30% drop), showing the weak prior adds gentle shrinkage without driving the conclusion. Stage 6 passes.

=== step === quiz
## Check what WAIC and sensitivity each verify

Fill in both blanks to summarize the two checks in Stage 6.

::fill-blank {"gate":true, "prompt":"In Stage 6, a ___ WAIC favors the retrofit model when the gap is large relative to its standard error, while a ___ check verifies the estimate barely shifts when the prior is widened.", "blanks":["lower","sensitivity"], "bank":["lower","higher","sensitivity","convergence"], "ok":"Exactly right. Lower WAIC signals stronger out-of-sample prediction, and a prior sensitivity check confirms the data drive the conclusion.", "no":"Recall that WAIC acts like a prediction error score (smaller is better), and Stage 6c tests how sensitive the posterior is to wider priors."}
::hint Remember WAIC penalizes complexity with a minus sign inside -2 times (lppd - p_waic).
::hint Widening the prior tests prior sensitivity, not MCMC convergence.

=== step === concept
## Stage 7: Turn posterior draws into a decision memo

City council does not budget on `b1 = -0.627`. It needs plain-English answers on three numbers: the **multiplicative rate ratio** `exp(b1)` (and percent drop `100 * (1 - rr)`), its **95% credible interval**, and the posterior probability of clearing the depot's **30% break-even target** (`rr <= 0.70`, compared with stricter `40%` and `50%` targets).

```r
# --- Setup (same 4-chain posterior post) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))

# --- New in this step ---
rr <- exp(post[, "b1"])
drop_pct <- 100 * (1 - rr)
rate_before <- exp(post[, "b0"])
rate_after  <- exp(post[, "b0"] + post[, "b1"])

round(rbind(
  rate_before = quantile(rate_before, c(0.5, 0.025, 0.975)),
  rate_after  = quantile(rate_after,  c(0.5, 0.025, 0.975)),
  rate_ratio  = quantile(rr,          c(0.5, 0.025, 0.975)),
  drop_pct    = quantile(drop_pct,    c(0.5, 0.025, 0.975))
), 3)
#>                50%   2.5%  97.5%
#> rate_before  5.256  4.487  6.097
#> rate_after   2.808  2.274  3.455
#> rate_ratio   0.533  0.416  0.687
#> drop_pct    46.676 31.310 58.418

round(c(p_drop_30 = mean(rr <= 0.70), p_drop_40 = mean(rr <= 0.60), p_drop_50 = mean(rr <= 0.50)), 3)
#> p_drop_30 p_drop_40 p_drop_50
#>     0.983     0.820     0.301
```

**Stakeholder memo:** Daily brake-sensor alerts fell from a median of **5.3** (`95% CI: 4.5 to 6.1`) to **2.8** (`2.3 to 3.5`), a **46.7% reduction** (`95% CI: 31.3% to 58.4%`; `rate ratio 0.533`, `95% CI: 0.416 to 0.687`). There is a **98.3%** probability the retrofit clears the 30% break-even bar, an **82.0%** chance it reaches 40%, and only a **30.1%** chance it hits 50%, so recommend approval while budgeting conservatively around 31% to 58%.

One honest caveat belongs in every memo: a before-and-after count model alone cannot rule out other depot changes during the same 60 days. Formal causal identification is covered in the Causal Inference course.

=== step === tryit
## Try it: Compute the probability of hitting a 30% drop

Using the pooled posterior matrix `post`, replace both `____` blanks to compute the vector of multiplicative rate ratios `rr` and the posterior probability `prob_30` that alerts dropped by at least 30% (`rr` at or below `0.70`).

```r
# --- Setup (same 4-chain posterior draws) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))

# --- New in this step ---
rr <- ____
prob_30 <- ____
round(c(median_rr = median(rr), prob_30 = prob_30), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(rr|prob_30)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:prob_30[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\brr\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rr[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rr[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?exp[ \\t]*[(][ \\t]*post[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"b1\"|'b1'|2)[ \\t]*\\x5D[ \\t]*[)])\\s*[)]|(?:(?:base::)?exp[ \\t]*[(][ \\t]*post[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"b1\"|'b1'|2)[ \\t]*\\x5D[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_30[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:[(]\\s*(?:(?:rr\\s*<=?\\s*(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)|(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)\\s*>=?\\s*rr))\\s*[)]|(?:(?:rr\\s*<=?\\s*(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)|(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)\\s*>=?\\s*rr)))|(?:[(]\\s*(?:(?:(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))\\s*>=?\\s*0?\\.30?|0?\\.30?\\s*<=?\\s*(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))))\\s*[)]|(?:(?:(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))\\s*>=?\\s*0?\\.30?|0?\\.30?\\s*<=?\\s*(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr)))))|(?:[(]\\s*(?:(?:(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))\\s*>=?\\s*30(?:\\.0)?|30(?:\\.0)?\\s*<=?\\s*(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))))\\s*[)]|(?:(?:(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))\\s*>=?\\s*30(?:\\.0)?|30(?:\\.0)?\\s*<=?\\s*(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))))))[ \\t]*[)])\\s*[)]|(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:[(]\\s*(?:(?:rr\\s*<=?\\s*(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)|(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)\\s*>=?\\s*rr))\\s*[)]|(?:(?:rr\\s*<=?\\s*(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)|(?:0?\\.70?|1[ \\t]*-[ \\t]*0?\\.30?)\\s*>=?\\s*rr)))|(?:[(]\\s*(?:(?:(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))\\s*>=?\\s*0?\\.30?|0?\\.30?\\s*<=?\\s*(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))))\\s*[)]|(?:(?:(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr))\\s*>=?\\s*0?\\.30?|0?\\.30?\\s*<=?\\s*(?:[(]\\s*(?:1[ \\t]*-[ \\t]*rr)\\s*[)]|(?:1[ \\t]*-[ \\t]*rr)))))|(?:[(]\\s*(?:(?:(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))\\s*>=?\\s*30(?:\\.0)?|30(?:\\.0)?\\s*<=?\\s*(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))))\\s*[)]|(?:(?:(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))\\s*>=?\\s*30(?:\\.0)?|30(?:\\.0)?\\s*<=?\\s*(?:[(]\\s*(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)])\\s*[)]|(?:100[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*rr[ \\t]*[)]))))))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nailed it. You get median_rr = 0.533 and prob_30 = 0.983 directly from the posterior draws.", "no":"Convert column \"b1\" with exp(post[, \"b1\"]), then average the logical check rr at or below 0.70 with mean()."}
::hint A 30% drop means the new rate is 0.70 times the old rate, or smaller.
::hint Use exp() on post[, "b1"], then wrap the comparison in mean() to get the fraction of posterior draws.
::solution
```r
# --- Setup (same 4-chain posterior draws) ---
before <- c(8,8,3,6,5,4,6,2,5,6,4,6,8,3,4,8,9,2,4,5,7,2,10,8,2,4,4,7,4,7)
after  <- c(4,4,2,3,0,4,0,1,5,3,2,2,0,6,2,6,5,3,6,3,2,2,2,4,0,4,3,1,1,2)
y <- c(before, after); x <- c(rep(0, 30), rep(1, 30))
log_post <- function(par, y, x) {
  sum(dpois(y, exp(par[1] + par[2] * x), log = TRUE)) +
    dnorm(par[1], 1.5, 0.6, log = TRUE) + dnorm(par[2], 0, 0.5, log = TRUE)
}
run_chain <- function(start, y, x, n_iter = 4500, prop_sd = c(0.11, 0.16)) {
  draws <- matrix(0, n_iter, 2); colnames(draws) <- c("b0", "b1")
  cur <- start; cur_lp <- log_post(cur, y, x)
  for (i in 1:n_iter) {
    prop <- cur + rnorm(2, 0, prop_sd); prop_lp <- log_post(prop, y, x)
    if (log(runif(1)) < prop_lp - cur_lp) { cur <- prop; cur_lp <- prop_lp }
    draws[i, ] <- cur
  }
  draws[501:n_iter, ]
}
set.seed(2026)
starts <- list(c(0.5, 0.8), c(2.5, -0.8), c(1.0, -1.2), c(2.0, 0.5))
post <- do.call(rbind, lapply(starts, function(s) run_chain(s, y, x)))

# --- New in this step ---
rr <- exp(post[, "b1"])
prob_30 <- mean(rr <= 0.70)
round(c(median_rr = median(rr), prob_30 = prob_30), 3)
```

=== step === quiz
## One last check: what makes a workflow defensible?

Why does skipping straight from Stage 3 (fitting chains) to Stage 7 (reporting intervals) put your entire recommendation at risk?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Skipping convergence, posterior checks, and sensitivity checks lets you report a clean-looking interval from a broken chain, an impossible prior, or a misfit count model.", "no":"Look at which option explains the hidden risk of reporting Stage 7 without passing the diagnostic gates in between."}
- R refuses to compute exp(b1) until WAIC has been printed
- You could publish a sharp-looking interval built on a broken chain, an absurd prior, or a misfit count distribution
- Stage 7 always gives the same numbers regardless of which prior or sampler settings you used
::hint Remember R happily returns numbers even when chains disagree or the Poisson misses extreme spikes.
::hint Stage 7 assumes Stages 2, 4, 5, and 6 already passed.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A. et al. (2020). [Bayesian Workflow](https://arxiv.org/abs/2011.01808). The canonical blueprint for iterative prior checking, diagnostics, posterior checks, and model comparison.
- Gabry, J. et al. (2019). [Visualization in Bayesian workflow](https://arxiv.org/abs/1709.01449). Prior predictive checks, MCMC diagnostics, and graphical posterior predictive checks.
- Vehtari, A. et al. (2021). [Rank-normalization, folding, and localization: an improved R-hat for assessing convergence of MCMC](https://arxiv.org/abs/1903.08008). Modern split R-hat and effective sample size thresholds.
- McElreath, R. (2020). [Statistical Rethinking](https://xcelab.net/rm/statistical-rethinking/). Plain-language motivation for prior predictive simulation and weakly informative priors.

=== step === complete
## Workflow complete

You ran a complete seven-stage Bayesian count regression in base R on Oakridge Bus Depot's 60 days of brake-sensor alerts: model setup, prior predictive checks, four Metropolis chains, split R-hat, and ESS.

You then verified means, zeros, and max counts with a posterior predictive check, compared WAIC against a null model alongside a 4x wider prior sensitivity test, and reported a rate ratio, credible interval, and target-clearance probability. Every gate answered the exact reviewer objection it prevents.
