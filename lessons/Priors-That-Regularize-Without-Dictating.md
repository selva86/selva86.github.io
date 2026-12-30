---
title: "Bayesian Data Analysis Lesson 7: Weakly Informative and Regularizing Priors"
description: "Learn why flat log-odds priors fail under quasi-complete separation, how weakly informative priors act as L2 Ridge and L1 Lasso penalties, and how to run a prior-sensitivity check in base R."
post_type: "LESSON"
curriculum_id: "4.110.7"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "7"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Comparing-Models-by-Predictive-Accuracy"
course_next: "A-Bayesian-Workflow-You-Can-Defend"
catalog_blurb: "Tame separation with weakly informative priors and L1 or L2 penalties"
target_minutes: "13"
---

=== step === cover
## Weakly Informative and Regularizing Priors

<img src="www/lesson-scenes/Priors-That-Regularize-Without-Dictating.webp" alt="A wooden raised bed holding two young apple saplings side by side: the left sapling is covered by an emerald fleece frost blanket with healthy green leaves peeking out, while the bare right sapling has curled amber leaves and frost on its twig tips" class="lesson-scene-img">

Before an early April freeze, an organic orchard wraps 12 young apple saplings in lightweight fleece frost blankets and leaves 12 identical saplings bare. The next morning, 5 of the 12 bare saplings show frost damage, while 0 of the 12 blanketed saplings show any damage at all.

The grower fits a standard logistic regression to estimate how much the blanket lowers frost risk. Instead of a sensible answer, the output reports a log-odds shift near -19, a standard error past 3,000, and a p-value of 0.995, implying zero evidence that the blanket helped.

Why did a clear protective pattern break a standard regression, and what gentle prior fixes it without forcing the answer?

=== step === concept
## See the Regression Break in R

First, run the 24-sapling trial in base R with `glm(..., family = binomial)`. Here `blanket` is `1` when covered and `0` when bare; `damaged` marks frost damage.

```r
# Reproduce the 24-sapling frost-blanket trial with standard logistic regression
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
m_glm <- glm(damaged ~ blanket, family = binomial)
round(summary(m_glm)$coef, 4)
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)  -0.3365     0.5855 -0.5746   0.5655
#> blanket     -19.2296  3104.4162 -0.0062   0.9951
```

The intercept `-0.3365` matches the bare group: `plogis(-0.3365)` equals `0.417` (5 of 12 damaged). Because 0 of 12 blanketed saplings were damaged, maximum likelihood pushes blanketed probability toward `0`, or minus infinity on log-odds.

So `glm()` keeps stepping until its deviance convergence check stops early (at iteration 18, below the default 25-iteration limit) at `-19.2296`, because the fitted probability for blanketed saplings has already dropped near `3e-09` where the likelihood surface is nearly flat.

Exponentiating the slope yields an odds ratio, so `exp(-19.2296)` gives an odds ratio near `4.5e-09` (about 1 in 225 million), with SE `3104.4162` and p = `0.9951`.

When one group has zero events (or all events) beside a mixed group, statisticians call it **quasi-complete separation**: maximum likelihood cannot assign a finite slope.

=== step === quiz
## Predict What Log-Odds Values Mean

A tempting Bayesian fix when `glm()` breaks is adding a wide, "flat" prior like `Normal(0, 10)` or `Normal(0, 100)` on the log-odds scale. Before trusting one, check how fast `plogis()` flattens. Here `plogis()` converts a number from the log-odds scale back into a probability between 0 and 1.

::predict {"correct":1, "gate":true, "code":"round(plogis(c(-10, -2, 0, 2, 10)), 5)", "ok":"Right! At -10 and +10 the probability is already pinned at 0.00005 and 0.99995, practically indistinguishable from 0 and 1.", "no":"Remember log-odds = 0 means 50%, and the curve bends steeply toward 0 and 1 once you pass plus or minus 5."}
- 0.00005, 0.11920, 0.50000, 0.88080, 0.99995
- 0.05000, 0.30000, 0.50000, 0.70000, 0.95000
- -0.99995, -0.11920, 0.50000, 0.88080, 0.99995
::hint Probabilities from `plogis()` can never drop below 0 or climb above 1.
::hint Even log-odds of 2 is already 88%, so 10 sits far out in the flat tail.

=== step === concept
## Flat on Log-Odds Means Extreme on Probability

Now run those five values directly. Notice how quickly the probability hugs the walls at `0` and `1`:

```r
# Convert five log-odds values into probabilities with plogis()
eta <- c(-10, -2, 0, 2, 10)
round(plogis(eta), 5)
#> [1] 0.00005 0.11920 0.50000 0.88080 0.99995
```

Read the printed values from the inside out: `-2` and `+2` already map to `11.9%` and `88.1%`, while `-10` and `+10` pin at `0.005%` and `99.995%`. Even by `-5` and `+5`, the probability reaches `0.7%` and `99.3%`.

That is why calling `Normal(0, 10)` or `Normal(0, 100)` a "flat, neutral" prior on the log-odds scale is a trap. Most of its area sits outside `-5` to `+5`, so pushing it through `plogis()` dumps probability mass straight onto `0%` and `100%`.

<img src="www/lesson-diagrams/Priors-That-Regularize-Without-Dictating/pushforward-priors.svg" alt="Two-panel comparison showing Normal(0, 10) and Normal(0, 1.5) on the log-odds scale on the left and after plogis() on the probability scale on the right, where Normal(0, 10) forms tall spikes of 38.4 percent in the 0 to 5 percent and 95 to 100 percent bins while Normal(0, 1.5) stays near 5 percent per bin across the middle" class="lesson-diagram">

On the left, `Normal(0, 10)` looks harmlessly wide. On the right, after `plogis()`, it forms a steep U-shape with `38.4%` of its mass jammed into the lowest 5% bin and another `38.4%` jammed into the highest 5% bin. By contrast, `Normal(0, 1.5)` stays near `5%` per bin across the middle.

=== step === concept
## Measure the U-Shape Trap

You can measure that pushforward distortion in a few lines of base R. This is an exact **prior predictive check** on the probability scale.

Below, `qlogis()` inverts `plogis()`, turning `0.01` into its log-odds cutoff (`-4.60`).

Because a zero-centered normal bell is symmetric, `2 * pnorm(qlogis(0.01), 0, sds)` doubles the lower tail to count probabilities below `1%` or above `99%`. Meanwhile, `middle_pct` tracks `10%` to `90%`, leaving `1%` to `10%` and `90%` to `99%` between the two columns.

```r
# Exact share of each Normal(0, sd) prior landing in extreme vs middle probabilities
sds <- c(1.5, 2.5, 10, 100)
shares <- data.frame(
  prior_sd    = sds,
  extreme_pct = round(100 * 2 * pnorm(qlogis(0.01), 0, sds), 1),
  middle_pct  = round(100 * (pnorm(qlogis(0.90), 0, sds) - pnorm(qlogis(0.10), 0, sds)), 1)
)
print(shares, row.names = FALSE)
#>  prior_sd extreme_pct middle_pct
#>       1.5         0.2       85.7
#>       2.5         6.6       62.1
#>      10.0        64.6       17.4
#>     100.0        96.3        1.8
```

Read those four rows carefully:

- `Normal(0, 100)` puts `96.3%` of its prior belief below 1% or above 99%, leaving only `1.8%` in the sensible middle (`10%` to `90%`).
- `Normal(0, 10)` still puts `64.6%` at the two extremes.
- `Normal(0, 2.5)` keeps only `6.6%` in the extremes while placing `62.1%` in the middle.
- `Normal(0, 1.5)` leaves just `0.2%` in the extremes and spreads `85.7%` smoothly across `10%` to `90%`.

=== step === quiz
## Quick Check: How Extreme Is Normal(0, 10)?

With `sd = 1.5`, only `0.2%` falls past the 1% and 99% walls, while `sd = 100` puts `96.3%` past them. Drag the slider to estimate where `sd = 10` lands once passed through `plogis()`.

::slider-guess {"gate":true, "min":0, "max":100, "step":0.5, "start":25, "answer":64.6, "tol":4, "label":"Extreme probability share (below 1% or above 99%)", "unit":"%", "ok":"Spot on! Nearly two-thirds (64.6%) of Normal(0, 10) piles up outside 1% to 99%, far from neutral.", "no":"Between the anchors (0.2% at sd = 1.5 and 96.3% at sd = 100), sd = 10 already lands past half, close to two-thirds."}
::hint It is much larger than 20% and smaller than 96.3% (which belongs to `sd = 100`).
::hint Almost two-thirds of the bell sits beyond log-odds minus 4.6 or plus 4.6.

=== step === concept
## What a Weakly Informative Prior Rules Out

The previous checks pushed a single group's log-odds (like an intercept or 50% baseline) through `plogis()`. Now translate a binary predictor's **slope** into an odds ratio with `exp()`, which measures how many times higher or lower the odds of frost damage get when you add a blanket (`qnorm()` gives the 2.5% and 97.5% cutoffs of each normal bell).

```r
# Compute 95% prior intervals on the log-odds and odds-ratio scales
for (s in c(1.5, 2.5, 10)) {
  lo <- qnorm(0.025, 0, s)
  hi <- qnorm(0.975, 0, s)
  cat(sprintf("sd=%4.1f | 95%% log-odds=[%6.2f, %5.2f] | OR=[%.4f, %.1f]\n",
              s, lo, hi, exp(lo), exp(hi)))
}
#> sd= 1.5 | 95% log-odds=[ -2.94,  2.94] | OR=[0.0529, 18.9]
#> sd= 2.5 | 95% log-odds=[ -4.90,  4.90] | OR=[0.0074, 134.3]
#> sd=10.0 | 95% log-odds=[-19.60, 19.60] | OR=[0.0000, 325098849.2]
```

A `Normal(0, 10)` prior casually endorses odds ratios above 325 million. A **weakly informative prior** like `Normal(0, 2.5)` keeps the door wide open for huge real effects (odds ratios from `0.0074` to `134.3`, more than a hundredfold shift!) while ruling out physically absurd hundreds-of-millions-to-one claims.

In practice, `rstanarm` applies weakly informative defaults (such as `Normal(0, 2.5)` scaled to the data) automatically, whereas `brms` leaves regression slopes flat unless you set a prior explicitly (for example `prior(normal(0, 2.5), class = "b")`). Pair these defaults with standardized predictors (rescaled to comparable units like 1 SD) so one prior width applies cleanly across variables.

=== step === quiz
## Check Your Intuition on Prior Scales

Select every statement that is true about `Normal(0, 2.5)` compared with `Normal(0, 100)` on a binary logistic regression slope.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Normal(0, 2.5) covers odds ratios over 130 while ruling out absurd extremes, whereas Normal(0, 100) dumps 96.3% of its mass into the walls near 0% and 100%.", "no":"Focus on the nonlinear plogis() transform: huge log-odds SDs pile mass at the edges, while SD = 2.5 still allows very large real effects."}
- `Normal(0, 2.5)` still allows huge odds ratios above 100 in either direction.
- `Normal(0, 100)` acts like a flat uniform prior between 0% and 100% after `plogis()`.
- For a baseline log-odds intercept (pushed through `plogis()`), `Normal(0, 100)` puts the vast majority of its probability mass below 1% or above 99%.
- `Normal(0, 2.5)` prevents strong data from ever showing an odds ratio below 0.2.
::hint Check the `OR` output for `sd = 2.5` (goes down to 0.0074 and up to 134.3).
::hint Almost all draws from `Normal(0, 100)` land far outside `-4.6` to `+4.6`, which `plogis()` pushes right against `0%` and `100%`.

=== step === concept
## Adding a Log-Prior to Find the Peak

Now return to the 24-sapling frost trial (`blanket` and `damaged`) and fix the exploding slope directly. Maximum likelihood picks the parameters that maximize the log-likelihood alone, whereas **MAP (Maximum A Posteriori)** estimation adds the log-prior and maximizes their sum, landing at the peak of the posterior distribution.

Inside `neg_log_post`, `par` holds `c(intercept, slope)`. The line `dbinom(y, 1, plogis(par[1] + par[2] * x), log = TRUE)` computes the Bernoulli coin-flip log-likelihood for each sapling, and `sum(dnorm(par, 0, prior_sd, log = TRUE))` applies the same `Normal(0, prior_sd)` prior to both intercept and slope.

Because R's `optim()` *minimizes* a function by default, we negate the sum (`-(ll + log_prior)`). Using `method = "BFGS"` invokes a smooth gradient-based optimizer to walk down to the minimum negative log-posterior.

```r
# Find the MAP peak for the 24-sapling trial with Normal(0, 2.5) priors
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
fit_peak <- function(x, y, prior_sd) {
  neg_log_post <- function(par) {
    ll <- sum(dbinom(y, 1, plogis(par[1] + par[2] * x), log = TRUE))
    -(ll + sum(dnorm(par, 0, prior_sd, log = TRUE)))
  }
  optim(c(0, 0), neg_log_post, method = "BFGS")
}
opt_25 <- fit_peak(blanket, damaged, prior_sd = 2.5)
round(c(int = opt_25$par[1], slope = opt_25$par[2], conv = opt_25$convergence), 3)
#>    int  slope   conv 
#> -0.466 -2.788  0.000
```

`conv = 0` confirms the optimizer converged cleanly. The exploding slope (`-19.23`) vanishes immediately, replaced by a finite log-odds peak at `-2.788`.

=== step === concept
## Reading Uncertainty Around the MAP Peak

A finite peak alone does not tell you how uncertain the slope is. Adding `hessian = TRUE` asks `optim()` to record the curvature of the negative log-posterior right at the peak: a sharp, narrow bowl means low uncertainty, while a wide, flat bowl means high uncertainty.

<img src="www/lesson-diagrams/Priors-That-Regularize-Without-Dictating/curvature-bowls.webp" alt="Two wooden bowls in cross-section side by side: a narrow, steep U-shaped bowl on the left holds an emerald apple snugly against both walls, while a wide, shallow bowl on the right holds an identical apple with rocking arcs indicating room to move" data-caption="Steep curvature pins the peak tightly with small standard error, while a wide flat bowl signals high uncertainty." class="lesson-intuition-img">

Inverting that curvature matrix with `solve(opt$hessian)` and taking `sqrt(diag(...))` turns it into approximate standard errors for both the intercept and the slope.

```r
# Add hessian = TRUE to extract approximate standard errors at the MAP peak
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
fit_map <- function(x, y, prior_sd) {
  neg_log_post <- function(par) {
    ll <- sum(dbinom(y, 1, plogis(par[1] + par[2] * x), log = TRUE))
    -(ll + sum(dnorm(par, 0, prior_sd, log = TRUE)))
  }
  opt <- optim(c(0, 0), neg_log_post, method = "BFGS", hessian = TRUE)
  list(par = opt$par, se = sqrt(diag(solve(opt$hessian))), conv = opt$convergence)
}
res_25 <- fit_map(blanket, damaged, prior_sd = 2.5)
round(c(int = res_25$par[1], slope = res_25$par[2],
        se_int = res_25$se[1], se_slope = res_25$se[2], conv = res_25$conv), 3)
#>      int    slope   se_int se_slope     conv 
#>   -0.466   -2.788    0.566    1.366    0.000
```

The exploding `glm()` standard error of `3104.4` is replaced by a sensible `1.366`. Notice `res_25` returns a named list with `par` (the intercept and slope estimates) and `se` (their approximate standard errors).

=== step === concept
## Watch Separation Disappear Across Priors

Now run that exact `fit_map()` helper on the 24 orchard saplings with four prior widths: `100`, `10`, `2.5`, and `1.5`. Here `lapply()` runs the fit for each width and `do.call(rbind, rows)` stacks the four rows into one table.

```r
# Compare four Normal prior SDs on the separated 24-sapling trial
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
fit_map <- function(x, y, prior_sd) {
  neg_lp <- function(p) -(sum(dbinom(y, 1, plogis(p[1] + p[2] * x), log = TRUE)) +
                          sum(dnorm(p, 0, prior_sd, log = TRUE)))
  opt <- optim(c(0, 0), neg_lp, method = "BFGS", hessian = TRUE)
  list(par = opt$par, se = sqrt(diag(solve(opt$hessian))))
}
rows <- lapply(c(100, 10, 2.5, 1.5), function(s) {
  r <- fit_map(blanket, damaged, prior_sd = s)
  data.frame(prior_sd = s, slope = round(r$par[2], 3), se = round(r$se[2], 3),
             p_bare = round(plogis(r$par[1]), 3), p_blanket = round(plogis(r$par[1] + r$par[2]), 3), odds_ratio = round(exp(r$par[2]), 3))
})
print(do.call(rbind, rows), row.names = FALSE)
#>  prior_sd  slope     se p_bare p_blanket odds_ratio
#>     100.0 -8.754 26.249  0.417     0.000      0.000
#>      10.0 -5.103  4.083  0.413     0.004      0.006
#>       2.5 -2.788  1.366  0.385     0.037      0.062
#>       1.5 -1.979  0.956  0.364     0.073      0.138
```

Look down the `slope`, `se`, and `p_blanket` columns:

- At `prior_sd = 100`, the slope still drifts to `-8.754` with a huge SE (`26.249`) and pins blanketed risk at `0.000` (false certainty from just 12 trees!).
- At `prior_sd = 2.5`, the estimate stabilizes at `-2.788` (SE `1.366`), putting bare risk at `38.5%` and blanketed risk at a realistic `3.7%` (OR `0.062`).
- At `prior_sd = 1.5`, the prior nudges further toward zero (`slope = -1.979`, `p_blanket = 7.3%`). Notice `p_bare` dips slightly from `41.7%` to `38.5%` (and `36.4%`) because shrinking the gap between groups pulls both estimates modestly toward the overall 5-of-24 (`20.8%`) damage rate.

=== step === quiz
## Match Each Prior Choice to Its Result

Pair each prior setting on the 24-sapling frost trial with what happens to the logistic fit.

::match {"gate":true, "prompt":"Match each prior to its behavior on the 24-sapling trial.", "pairs":[["No prior (glm MLE)","Slope hits -19.2 with SE past 3,000"],["Normal(0, 100)","Still unstable: slope -8.75, SE 26.25"],["Normal(0, 2.5)","Stable slope -2.79, blanketed risk 3.7%"],["Normal(0, 1.5)","Stronger nudge: slope -1.98, blanketed risk 7.3%"]], "ok":"Clean match! Every step tighter trades a little shrinkage for much better numerical stability.", "no":"Compare the rows from the comparison table: wider SDs stay closer to the exploding MLE, tighter SDs pull blanketed risk upward from 0%."}
::hint Match the most extreme slope (`-19.2`) to no prior at all.
::hint `Normal(0, 2.5)` gave `p_blanket = 0.037` (`3.7%`), and `Normal(0, 1.5)` gave `0.073` (`7.3%`).

=== step === concept
## Sample Draws Around the Posterior Peak

A single peak estimate hides uncertainty. You can draw a quick normal approximation of posterior slopes directly around the `Normal(0, 2.5)` MAP estimate using `rnorm()`, plugging in the refitted MAP slope (`opt$par[2]`) and standard error (`se[2]`) below (matching our `Normal(0, 2.5)` peak).

```r
# Draw 2,000 approximate posterior slopes around the Normal(0, 2.5) MAP peak
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))

neg_log_post <- function(par) {
  eta <- par[1] + par[2] * blanket
  -(sum(dbinom(damaged, 1, plogis(eta), log = TRUE)) +
    sum(dnorm(par, 0, 2.5, log = TRUE)))
}
opt <- optim(c(0, 0), neg_log_post, method = "BFGS", hessian = TRUE)
se  <- sqrt(diag(solve(opt$hessian)))

set.seed(101)
slope_draws <- rnorm(2000, mean = opt$par[2], sd = se[2])
round(quantile(slope_draws, c(0.05, 0.50, 0.95)), 2)
#>    5%   50%   95% 
#> -5.12 -2.83 -0.60
round(mean(slope_draws < 0), 3)
#> [1] 0.983
```

The 90% interval spans `-5.12` to `-0.60` on the log-odds scale, and `98.3%` of the draws are below zero. That points clearly to lower frost damage without claiming impossible perfection.

One honest caveat: draws from a bell around the peak are symmetric, whereas zero damaged saplings makes the exact posterior slightly left-skewed. On a fine 2D grid, the exact slope mean is `-3.27` with 90% interval `[-5.90, -1.10]` (`99.6%` below zero), and production samplers capture that skew directly.

=== step === tryit
## Try It: Estimate Blanketed Risk Under Normal(0, 1.5)

Use the supplied `fit_map()` helper to fit the 24-sapling model with `prior_sd = 1.5` and save the result to `fit_weak`. Then compute `p_blanket`, the predicted probability of frost damage when `blanket = 1`, by adding the intercept (`fit_weak$par[1]`) and slope (`fit_weak$par[2]`) inside `plogis()`.

```r
# Fit a weakly informative model with prior_sd = 1.5 and get blanketed risk
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
fit_map <- function(x, y, prior_sd) {
  neg_lp <- function(p) -(sum(dbinom(y, 1, plogis(p[1] + p[2] * x), log = TRUE)) +
                          sum(dnorm(p, 0, prior_sd, log = TRUE)))
  opt <- optim(c(0, 0), neg_lp, method = "BFGS", hessian = TRUE)
  list(par = opt$par, se = sqrt(diag(solve(opt$hessian))))
}

fit_weak  <- fit_map(blanket, damaged, ____)
p_blanket <- plogis(____)
round(p_blanket, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_weak|p_blanket|fit_map|blanket|damaged)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p_blanket[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_weak\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_weak[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)[^#\\n]*;(?![ \\t]*(?:(?:fit_weak|p_blanket|blanket|damaged|fit_map)[ \\t]*(?:<-|=)(?![=])|(?:base::)?(?:round|print)[ \\t]*[(][^()\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:fit_weak|p_blanket)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|#[^\\n]*(?:$|\\n)|\\r?\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_weak[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:fit_map[ \\t]*[(]\\s*(?:(?:x[ \\t]*=[ \\t]*)?blanket\\s*,\\s*(?:y[ \\t]*=[ \\t]*)?damaged\\s*,\\s*(?:prior_sd[ \\t]*=[ \\t]*)?1\\.50?|x[ \\t]*=[ \\t]*blanket\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*y[ \\t]*=[ \\t]*damaged|y[ \\t]*=[ \\t]*damaged\\s*,\\s*x[ \\t]*=[ \\t]*blanket\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?|y[ \\t]*=[ \\t]*damaged\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*x[ \\t]*=[ \\t]*blanket|prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*x[ \\t]*=[ \\t]*blanket\\s*,\\s*y[ \\t]*=[ \\t]*damaged|prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*y[ \\t]*=[ \\t]*damaged\\s*,\\s*x[ \\t]*=[ \\t]*blanket)\\s*[)])\\s*[)]|(?:fit_map[ \\t]*[(]\\s*(?:(?:x[ \\t]*=[ \\t]*)?blanket\\s*,\\s*(?:y[ \\t]*=[ \\t]*)?damaged\\s*,\\s*(?:prior_sd[ \\t]*=[ \\t]*)?1\\.50?|x[ \\t]*=[ \\t]*blanket\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*y[ \\t]*=[ \\t]*damaged|y[ \\t]*=[ \\t]*damaged\\s*,\\s*x[ \\t]*=[ \\t]*blanket\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?|y[ \\t]*=[ \\t]*damaged\\s*,\\s*prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*x[ \\t]*=[ \\t]*blanket|prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*x[ \\t]*=[ \\t]*blanket\\s*,\\s*y[ \\t]*=[ \\t]*damaged|prior_sd[ \\t]*=[ \\t]*1\\.50?\\s*,\\s*y[ \\t]*=[ \\t]*damaged\\s*,\\s*x[ \\t]*=[ \\t]*blanket)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_blanket[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?plogis[ \\t]*[(]\\s*(?:q[ \\t]*=[ \\t]*)?(?:(?:[(]\\s*(?:(?:fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D\\s*\\+\\s*(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)|(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)\\s*\\+\\s*fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D))\\s*[)]|(?:(?:fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D\\s*\\+\\s*(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)|(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)\\s*\\+\\s*fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D)))|(?:base::)?sum[ \\t]*[(]\\s*fit_weak\\$par(?:\\x5B[ \\t]*(?:1L?[ \\t]*:[ \\t]*2L?|c[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*2L?[ \\t]*[)])[ \\t]*\\x5D)?\\s*[)])\\s*[)])\\s*[)]|(?:(?:stats::)?plogis[ \\t]*[(]\\s*(?:q[ \\t]*=[ \\t]*)?(?:(?:[(]\\s*(?:(?:fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D\\s*\\+\\s*(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)|(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)\\s*\\+\\s*fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D))\\s*[)]|(?:(?:fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D\\s*\\+\\s*(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)|(?:fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D(?:[ \\t]*\\*[ \\t]*1L?(?:\\.0)?)?|1L?(?:\\.0)?[ \\t]*\\*[ \\t]*fit_weak\\$par\\x5B[ \\t]*2L?[ \\t]*\\x5D)\\s*\\+\\s*fit_weak\\$par\\x5B[ \\t]*1L?[ \\t]*\\x5D)))|(?:base::)?sum[ \\t]*[(]\\s*fit_weak\\$par(?:\\x5B[ \\t]*(?:1L?[ \\t]*:[ \\t]*2L?|c[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*2L?[ \\t]*[)])[ \\t]*\\x5D)?\\s*[)])\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Under Normal(0, 1.5), predicted frost-damage risk for a blanketed sapling is 0.073 (7.3%) instead of an impossible 0%.", "no":"Replace the first blank with 1.5 (the prior_sd), and the second blank with the sum of fit_weak$par[1] and fit_weak$par[2]."}
::hint Pass `1.5` as the third argument to `fit_map()`.
::hint When `blanket = 1`, the linear predictor is intercept plus slope: `fit_weak$par[1] + fit_weak$par[2]`.
::solution
```r
# Fit a weakly informative model with prior_sd = 1.5 and get blanketed risk
blanket <- c(rep(0, 12), rep(1, 12))
damaged <- c(rep(1, 5), rep(0, 7), rep(0, 12))
fit_map <- function(x, y, prior_sd) {
  neg_lp <- function(p) -(sum(dbinom(y, 1, plogis(p[1] + p[2] * x), log = TRUE)) +
                          sum(dnorm(p, 0, prior_sd, log = TRUE)))
  opt <- optim(c(0, 0), neg_lp, method = "BFGS", hessian = TRUE)
  list(par = opt$par, se = sqrt(diag(solve(opt$hessian))))
}

fit_weak  <- fit_map(blanket, damaged, 1.5)
p_blanket <- plogis(fit_weak$par[1] + fit_weak$par[2])
round(p_blanket, 3)
#> [1] 0.073
```

=== step === concept
## Every Normal Prior Is an L2 (Ridge) Penalty

Adding a log-prior did more than rescue separation. It revealed a famous bridge between Bayesian inference and penalized regression.

Compare the negative log-density of a `Normal(0, 1)` prior at four coefficient values against `0.5 * beta^2`:

```r
# Compare -log(Normal(0, 1)) above zero against the quadratic L2 penalty
betas <- c(0, 1, 2, 4)
neg_lp <- -dnorm(betas, mean = 0, sd = 1, log = TRUE)
print(data.frame(
  beta       = betas,
  neg_lp     = round(neg_lp, 3),
  above_zero = round(neg_lp - neg_lp[1], 3),
  l2_half_b2 = 0.5 * betas^2
), row.names = FALSE)
#>  beta neg_lp above_zero l2_half_b2
#>     0  0.919        0.0        0.0
#>     1  1.419        0.5        0.5
#>     2  2.919        2.0        2.0
#>     4  8.919        8.0        8.0
```

The `above_zero` and `l2_half_b2` columns are identical! Subtracting `0.919` (a constant that never depends on `beta`) leaves the exact same optimization problem.

In general, minimizing the negative log-posterior with a `Normal(0, s)` prior minimizes:

$$\text{neg log-lik} + \frac{\beta^2}{2s^2}$$

That squared term is literally an **L2 (Ridge) penalty** $\lambda \beta^2$ with $\lambda = 1 / (2s^2)$. Because $\beta$ is squared, big coefficients pay steeply: doubling $\beta$ from `2` to `4` quadruples the penalty from `2.0` to `8.0`.

=== step === concept
## Swap the Bell for a Sharp Peak: Laplace = L1 (Lasso)

Now swap the smooth Normal bell for a **Laplace (double-exponential) prior** centered at zero with scale `1` (density `(1 / 2) * exp(-abs(beta))`, since base R has no `dlaplace()`), and check its negative log-density at the same four coefficient values:

```r
# Verify -log(Laplace(0, 1)) above zero equals the absolute-value L1 penalty
betas <- c(0, 1, 2, 4)
neg_lap <- -log((1 / 2) * exp(-abs(betas)))
print(data.frame(
  beta       = betas,
  neg_lap    = round(neg_lap, 3),
  above_zero = round(neg_lap - neg_lap[1], 3),
  l1_abs_b   = abs(betas)
), row.names = FALSE)
#>  beta neg_lap above_zero l1_abs_b
#>     0   0.693          0        0
#>     1   1.693          1        1
#>     2   2.693          2        2
#>     4   4.693          4        4
```

Subtracting the constant `0.693` (which is `log(2)`) from `neg_lap` leaves `0, 1, 2, 4`, identical to `abs(beta)`.

In general, a Laplace prior has density $\frac{1}{2b}\exp(-|\beta|/b)$ with scale `b`. Taking its negative log drops the constant $\log(2b)$ and adds the **L1 (Lasso) penalty** $|\beta|/b$ (so $\lambda = 1/b$):

$$\text{neg log-lik} + \frac{|\beta|}{b}$$

Unlike the Normal parabola, whose slope flattens to zero near `beta = 0` so its pull weakens on tiny effects, the absolute-value curve meets zero at a sharp V kink. That kink keeps a constant pull right up to `0`, snapping weak noisy estimates to **exact zero**.

=== step === quiz
## Lock In the Prior-to-Penalty Equivalence

Fill in the four blanks connecting each Bayesian prior to its MAP regularization penalty.

::fill-blank {"gate":true, "prompt":"At the MAP estimate, a Normal prior adds a ___ penalty (also called ___), which shrinks coefficients smoothly without hitting zero. A Laplace prior adds an ___ penalty (also called ___), whose sharp V kink at zero can snap weak effects to exact zero.", "blanks":["squared","Ridge","absolute-value","Lasso"], "bank":["squared","Ridge","absolute-value","Lasso","uniform","flat"], "ok":"Exact match! Normal equals L2 (Ridge) via beta squared, and Laplace equals L1 (Lasso) via |beta|.", "no":"Match Normal with the smooth quadratic penalty (Ridge) and Laplace with the sharp V-shaped penalty (Lasso)."}
::hint A Normal density has `beta^2` inside the exponent, which gives a squared penalty.
::hint Lasso uses an absolute-value penalty that creates a dead zone at exact zero.

=== step === concept
## See L2 Shrink While L1 Zeros Out

To see both penalties in action without the logistic curve getting in the way, step aside to a single Normal estimate `y_hat` with standard error `se_obs = 0.5` (its negative log-likelihood is `(beta - yh)^2 / (2 * se_obs^2)`, constants dropped).

We test four observed estimates (`0.25`, `0.40`, `0.80`, and `1.50`) under matching prior scales `s = 0.5` for `Normal(0, 0.5)` and `b = 0.5` for `Laplace(0, 0.5)`. Here `optimize()` is the one-dimensional version of `optim()`, and we name the coefficient argument `beta` so it never collides with the Laplace scale `b`.

```r
# Compare Normal (L2) vs Laplace (L1) MAP estimates across four effect sizes
y_hats <- c(0.25, 0.40, 0.80, 1.50)
se_obs <- 0.5

compare <- function(yh) {
  obj_l2 <- function(beta) (beta - yh)^2 / (2 * se_obs^2) + beta^2 / (2 * 0.5^2)
  obj_l1 <- function(beta) (beta - yh)^2 / (2 * se_obs^2) + abs(beta) / 0.5
  data.frame(
    y_hat      = yh,
    l2_normal  = round(optimize(obj_l2, c(-3, 3))$minimum, 3),
    l1_laplace = round(optimize(obj_l1, c(-3, 3))$minimum, 3)
  )
}
print(do.call(rbind, lapply(y_hats, compare)), row.names = FALSE)
#>  y_hat l2_normal l1_laplace
#>   0.25     0.125        0.0
#>   0.40     0.200        0.0
#>   0.80     0.400        0.3
#>   1.50     0.750        1.0
```

<img src="www/lesson-diagrams/Priors-That-Regularize-Without-Dictating/l2-vs-l1-penalty.svg" alt="Two-panel comparison: on the left, negative log-prior above zero at scale = 1 draws a smooth parabola for Normal(0, 1) and a sharp V shape with a kink at zero for Laplace(0, 1); on the right, for SE = 0.5 and prior scale = 0.5, the Normal L2 MAP estimate follows a straight halved line while the Laplace L1 MAP estimate sits flat at exact zero between -0.5 and +0.5 before rising parallel to the diagonal" class="lesson-diagram">

The left panel compares the smooth parabola against the sharp V kink at `scale = 1`. The right panel plots our exact `SE = 0.5`, `prior scale = 0.5` shrinkage curves: notice the flat L1 dead zone stretching across `[-0.5, +0.5]`.

Read both extremes carefully:

- For small noisy estimates (`0.25` and `0.40`), `Normal(0, 0.5)` halves them (`0.125` and `0.200`), never reaching zero. `Laplace(0, 0.5)` drops both all the way to `0.0` (within `optimize()` numerical tolerance).
- For a strong effect (`1.50`), `Normal(0, 0.5)` still cuts it in half (`0.750`) because squaring penalizes large numbers hard. `Laplace(0, 0.5)` only subtracts a constant `0.50`, keeping `1.000`!

=== step === quiz
## Predict L2 vs L1 on a Weak Signal

Using the exact same setup (`se_obs = 0.5`, `Normal(0, 0.5)` vs `Laplace(0, 0.5)`), suppose a noisy estimate lands at `y_hat = 0.30`. What do L2 and L1 return?

::predict {"correct":1, "gate":true, "code":"# y_hat = 0.30, se_obs = 0.5, prior scale = 0.5\nc(l2 = round(map_l2, 2), l1 = round(map_l1, 2))", "ok":"Exactly right! L2 cuts 0.30 in half to 0.15, while L1 zeros out anything inside plus or minus 0.50.", "no":"Look at the pattern from 0.25 and 0.40 above: L2 gives half of y_hat, and L1 sits flat at 0.0 until |y_hat| passes 0.50."}
- l2 = 0.15, l1 = 0.00
- l2 = 0.00, l1 = 0.15
- l2 = 0.30, l1 = 0.00
::hint With `se_obs = 0.5` and `s = 0.5`, the L2 estimate is always exactly half of `y_hat`.
::hint Does `0.30` exceed the L1 dead-zone threshold of `0.50`?

=== step === tryit
## Try It: Code the Laplace (L1) Penalty in R

Complete `obj_l1` by adding the negative log of a `Laplace(0, 0.5)` prior (using `abs()` and `beta`), then pass `obj_l1` to `optimize()` over `c(-3, 3)` to find `l1_map` when `y_hat = 0.40` and `se_obs = 0.5`.

```r
# Find the MAP estimate under a Laplace(0, 0.5) prior for y_hat = 0.40
y_hat <- 0.40
se_obs <- 0.5

obj_l1 <- function(beta) (beta - y_hat)^2 / (2 * se_obs^2) + ____
l1_map <- optimize(____, c(-3, 3))$minimum
round(l1_map, 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(obj_l1|l1_map|y_hat|se_obs)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:l1_map[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bobj_l1\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*obj_l1[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)[^#\\n]*;(?![ \\t]*(?:(?:obj_l1|l1_map|y_hat|se_obs)[ \\t]*(?:<-|=)(?![=])|(?:base::)?(?:round|print)[ \\t]*[(][^()\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:obj_l1|l1_map)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|#[^\\n]*(?:$|\\n)|\\r?\\n|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*obj_l1[ \\t]*(?:<-|=)[ \\t]*(?:function[ \\t]*[(][ \\t]*beta[ \\t]*[)]\\s*(?:\\{\\s*(?:[(]\\s*beta\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)]\\s*\\+\\s*(?:(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)]|(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)])|(?:(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)]|(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)])\\s*\\+\\s*[(]\\s*beta\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)])\\s*\\}|(?:[(]\\s*beta\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)]\\s*\\+\\s*(?:(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)]|(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)])|(?:(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)]|(?:base::)?abs\\s*[(]\\s*beta\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*beta\\s*[)])\\s*\\+\\s*[(]\\s*beta\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)]))|function[ \\t]*[(][ \\t]*b[ \\t]*[)]\\s*(?:\\{\\s*(?:[(]\\s*b\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)]\\s*\\+\\s*(?:(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)]|(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)])|(?:(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)]|(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)])\\s*\\+\\s*[(]\\s*b\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)])\\s*\\}|(?:[(]\\s*b\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)]\\s*\\+\\s*(?:(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)]|(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)])|(?:(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*/\\s*0?\\.50?|2L?(?:\\.0)?\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)]|(?:base::)?abs\\s*[(]\\s*b\\s*[)]\\s*\\*\\s*2L?(?:\\.0)?|(?:1L?\\s*/\\s*0?\\.50?|[(]\\s*1L?\\s*/\\s*0?\\.50?\\s*[)])\\s*\\*\\s*(?:base::)?abs\\s*[(]\\s*b\\s*[)])\\s*\\+\\s*[(]\\s*b\\s*-\\s*(?:y_hat|0?\\.40?)\\s*[)]\\s*\\^\\s*2L?\\s*/\\s*[(]\\s*2L?\\s*\\*\\s*(?:se_obs|0?\\.50?)\\s*\\^\\s*2L?\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*l1_map[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optimi[zs]e[ \\t]*[(]\\s*(?:(?:f[ \\t]*=[ \\t]*)?obj_l1\\s*,\\s*(?:(?:interval[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*-3L?(?:\\.0)?[ \\t]*,[ \\t]*3L?(?:\\.0)?[ \\t]*[)]|(?:lower[ \\t]*=[ \\t]*-3L?(?:\\.0)?[ \\t]*,\\s*upper[ \\t]*=[ \\t]*3L?(?:\\.0)?|upper[ \\t]*=[ \\t]*3L?(?:\\.0)?[ \\t]*,\\s*lower[ \\t]*=[ \\t]*-3L?(?:\\.0)?))|(?:(?:interval[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t]*-3L?(?:\\.0)?[ \\t]*,[ \\t]*3L?(?:\\.0)?[ \\t]*[)]|(?:lower[ \\t]*=[ \\t]*-3L?(?:\\.0)?[ \\t]*,\\s*upper[ \\t]*=[ \\t]*3L?(?:\\.0)?|upper[ \\t]*=[ \\t]*3L?(?:\\.0)?[ \\t]*,\\s*lower[ \\t]*=[ \\t]*-3L?(?:\\.0)?))\\s*,\\s*f[ \\t]*=[ \\t]*obj_l1)\\s*[)]\\$minimum[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! The sharp Laplace penalty pulls the noisy 0.40 estimate right down to 0 (within optimize() precision).", "no":"Add abs(beta) / 0.5 (or 2 times abs(beta)) in the first blank, and pass obj_l1 as the first argument to optimize()."}
::hint The negative log of `Laplace(0, b)` is `abs(beta) / b`, and here `b = 0.5`.
::hint Pass the objective function name `obj_l1` into `optimize(obj_l1, c(-3, 3))$minimum`.
::solution
```r
# Find the MAP estimate under a Laplace(0, 0.5) prior for y_hat = 0.40
y_hat <- 0.40
se_obs <- 0.5

obj_l1 <- function(beta) (beta - y_hat)^2 / (2 * se_obs^2) + abs(beta) / 0.5
l1_map <- optimize(obj_l1, c(-3, 3))$minimum
round(l1_map, 4)
#> [1] 0
```

=== step === concept
## Prior Sensitivity Check on a Bigger Season

Return to the orchard next spring with 240 saplings: 52 of 120 bare saplings damaged (`43.3%`) versus 14 of 120 blanketed saplings damaged (`11.7%`). Run a **prior-sensitivity check** comparing vague (`100`), weakly informative (`2.5`, `1.5`), and overly tight (`0.3`) priors.

<img src="www/lesson-diagrams/Priors-That-Regularize-Without-Dictating/regularize-vs-dictate.webp" alt="Two young apple saplings side by side on small soil mounds: the left sapling grows with a full emerald canopy beside a slim stake connected by one loose tan twine loop, while the right sapling is bound tightly against a thick stake by four amber rope coils" data-caption="A gentle prior steadies the model while letting data lead, whereas an overly tight prior forces the conclusion toward zero." class="lesson-intuition-img">

```r
# Prior-sensitivity check on a 240-sapling follow-up season (events in both groups)
blanket_big <- c(rep(0, 120), rep(1, 120))
damaged_big <- c(rep(1, 52), rep(0, 68), rep(1, 14), rep(0, 106))
fit_map <- function(x, y, prior_sd) {
  neg_lp <- function(p) -(sum(dbinom(y, 1, plogis(p[1] + p[2] * x), log = TRUE)) +
                          sum(dnorm(p, 0, prior_sd, log = TRUE)))
  opt <- optim(c(0, 0), neg_lp, method = "BFGS", hessian = TRUE)
  list(par = opt$par, se = sqrt(diag(solve(opt$hessian))))
}
big_rows <- lapply(c(100, 2.5, 1.5, 0.3), function(s) {
  r <- fit_map(blanket_big, damaged_big, prior_sd = s)
  data.frame(prior_sd = s, slope = round(r$par[2], 3), se = round(r$se[2], 3),
             p_bare = round(plogis(r$par[1]), 3), p_blanket = round(plogis(r$par[1] + r$par[2]), 3), odds_ratio = round(exp(r$par[2]), 3))
})
print(do.call(rbind, big_rows), row.names = FALSE)
#>  prior_sd  slope    se p_bare p_blanket odds_ratio
#>     100.0 -1.756 0.339  0.433     0.117      0.173
#>       2.5 -1.726 0.334  0.431     0.119      0.178
#>       1.5 -1.676 0.325  0.428     0.123      0.187
#>       0.3 -0.923 0.204  0.389     0.202      0.397
```

Look how cleanly **regularizing** separates from **dictating**:

- Under `100`, `2.5`, and `1.5`, the slope barely moves (`-1.756` to `-1.676`) and blanketed frost risk sits right at `11.7%` to `12.3%`. The data speak freely.
- Under an overly tight `Normal(0, 0.3)` prior, the slope gets dragged almost halfway to zero (`-0.923`), inflating blanketed risk to `20.2%` and more than doubling (2.3x) the odds ratio from `0.173` to `0.397`. That prior dictates the conclusion.

=== step === widget
## Compare Regularizing vs Dictating Visually

Toggle between `bar` and `point` below (and click Run to render the `ggplot2` chart) to compare the exact 240-sapling odds ratios from the table you just computed. Watch the wide (`SD = 100`) and weakly informative (`SD = 2.5`, `SD = 1.5`) priors sit flat together while overly tight `SD = 0.3` spikes upward.

::widget chart-plotter {"data":[{"x":"SD = 100","y":0.173},{"x":"SD = 2.5","y":0.178},{"x":"SD = 1.5","y":0.187},{"x":"SD = 0.3","y":0.397}],"geoms":["bar","point"],"x":"prior","y":"odds_ratio","code":{"bar":"ggplot(sens, aes(prior, odds_ratio)) +\n  geom_col(fill = \"#1f7a55\") +\n  scale_x_discrete(limits = sens$prior) +\n  labs(x = \"Prior on log-odds\", y = \"Odds ratio (240 saplings)\")","point":"ggplot(sens, aes(prior, odds_ratio)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  scale_x_discrete(limits = sens$prior) +\n  expand_limits(y = 0) +\n  labs(x = \"Prior on log-odds\", y = \"Odds ratio (240 saplings)\")"}}

=== step === quiz
## Order the Prior-Sensitivity Workflow

Drag these four steps into the order you should run them when choosing a prior for a logistic model.

::reorder {"gate":true, "prompt":"Put the four prior-checking steps in order from first to last.", "ok":"That sequence keeps you honest: check what the prior implies before seeing the fit, then verify whether conclusions stay stable across widths.", "no":"Start by inspecting the prior on the probability scale before fitting, and finish by comparing how sensitive the fitted conclusion is across prior widths."}
- Push candidate prior values through `plogis()` to check for U-shape extremes.
- Fit the model with a weakly informative default like `Normal(0, 2.5)`.
- Refit with a much wider prior and a tighter prior on the same data.
- Confirm whether the estimate stays stable (strong data) or shifts heavily (thin data or dictating prior).
::hint Before looking at the fitted slope, check what the prior implies on the outcome scale.
::hint You cannot compare wide and tight refits until you have fit your initial baseline model.

=== step === concept
## Practical Guide: Logistic Regression Prior Choices

One habit makes defaults portable across predictors: **standardize continuous predictors** (so a 1-unit jump is comparable, for example 1 SD or 2 SD) before applying a single prior width like `2.5`. Earlier steps shared one prior SD on both intercept and slope for simplicity; in practice, models often pair `Normal(0, 1.5)` on the intercept with `Normal(0, 2.5)` on standardized slopes.

| Prior on log-odds | Negative log penalty | Best role | Watch out for |
|---|---|---|---|
| `Normal(0, 100)` | Tiny L2 (`beta^2 / 20000`) | Avoid on log-odds | 96.3% mass at extremes; breaks under separation |
| `Normal(0, 2.5)` | Mild L2 (`beta^2 / 12.5`) | Weakly informative slope default | Standardize continuous predictors first |
| `Normal(0, 1.5)` | Moderate L2 (`beta^2 / 4.5`) | Weakly informative intercept default | Slightly stronger shrinkage if true effects are huge |
| `Laplace(0, b)` | L1 / Lasso (`abs(beta) / b`) | Sparse models expecting exact zeros | Shrinks big effects less than L2 at same scale |
| `Normal(0, 0.3)` | Strong L2 (`beta^2 / 0.18`) | Only with strong domain evidence | Can dictate results even with 240 rows |

=== step === quiz
## Handle a Skeptical Colleague

A colleague fits a logistic regression on 300 patients (plenty of events in both groups) and worries that your `Normal(0, 2.5)` prior is biasing the estimate away from the truth. What is the best next step?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! Showing that SD = 10, 2.5, and 1.5 give nearly identical odds ratios turns an argument into a quick, checkable sensitivity result.", "no":"Do not guess or blindly switch to an extreme prior: compare wide and weakly informative priors side by side on the actual data."}
- Switch immediately to `Normal(0, 100)` because wider priors are always unbiased.
- Refit with `Normal(0, 10)`, `Normal(0, 2.5)`, and `Normal(0, 1.5)` side by side and show whether the estimates agree.
- Drop the prior completely and hide standard errors when reporting.
::hint Remember what happened on the 240-sapling follow-up season when `prior_sd` moved from `100` to `2.5` to `1.5`.
::hint The strongest reply to a worry about prior bias is a quick empirical check on the same dataset.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., Jakulin, A., Pittau, M. G., & Su, Y.-S. (2008). [A weakly informative default prior distribution for logistic and other regression models](https://doi.org/10.1214/08-AOAS191). *The Annals of Applied Statistics*, 2(4), 1360-1383.
- Stan Development Team. [Prior Choice Recommendations](https://github.com/stan-dev/stan/wiki/Prior-Choice-Recommendations). Stan GitHub Wiki.
- Park, T., & Casella, G. (2008). [The Bayesian Lasso](https://doi.org/10.1198/016214508000000337). *Journal of the American Statistical Association*, 103(482), 681-686.
- R Core Team. [General-purpose Optimization (optim)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/optim.html) and [The Logistic Distribution (plogis and qlogis)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Logistic.html). R `stats` Reference Manual.

=== step === complete
## You Can Regularize Without Dictating

You diagnosed why "flat" priors like `Normal(0, 10)` and `Normal(0, 100)` pile mass at 0% and 100% after `plogis()`, and you tamed quasi-complete separation in base R using `optim()` with a weakly informative `Normal(0, 2.5)` prior.

You also connected Normal and Laplace priors to L2 (Ridge) and L1 (Lasso) penalties at the MAP peak, and ran a prior-sensitivity check showing gentle priors stabilize small samples without overpowering strong data. Next up: putting all these pieces into a full Bayesian workflow you can defend.
