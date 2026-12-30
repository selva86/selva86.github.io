---
title: "Generalized Linear Models Lesson 4: Overdispersion and Negative Binomial Regression"
description: "See why overdispersed counts collapse Poisson 95% CI coverage, diagnose excess variance, and fit quasi-Poisson and Negative Binomial models in R to compare estimates, intervals, and variance scaling."
catalog_blurb: "Fix overdispersed count intervals with quasi-Poisson and negative binomial regression."
keywords: "overdispersion, negative binomial regression, quasipoisson, glm.nb, MASS, dispersion ratio, count data, confidence interval coverage, variance mean relationship, R"
post_type: "LESSON"
curriculum_id: "4.80.4"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "4"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Modeling-Counts-with-Poisson-Regression"
course_next: "Rates-Offsets-and-Unequal-Exposure"
lesson_access: "pro"
webr: true
mathjax: true
target_minutes: "14"
---

=== step === cover
## Overdispersion and Negative Binomial Regression

<img src="www/lesson-scenes/When-Your-Counts-Are-Too-Variable-for-Poisson.webp" alt="Two identical diamond-shaped orchard sticky traps hanging side by side from a forked apple twig: the left trap holds only two dark beetles while the right trap is heavily crowded with dark and amber beetles" class="lesson-scene-img">

Alderbrook Orchard hangs identical sticky beetle traps across 120 plots, checking every trap on the same fixed 7-day schedule. Yet plots with matching tree warmth and spray records catch wildly uneven bursts of beetles: one trap holds 2 beetles while a twin plot a few rows away holds 24.

When the orchard manager fits a Poisson model to test an organic oil spray, the model assumes variance equals the mean. It returns a narrow 95% interval declaring that the spray clearly works, even though the counts bounce far too wildly to trust that certainty.

What happens to your confidence intervals when counts are far more variable than Poisson allows, and how do you repair them?

=== step === concept
## Meet the Alderbrook Orchard Plots

Here are four sample plots from the 120-plot Alderbrook Orchard dataset. Every count covers the same 7-day trap window. `warmth` measures how warm a plot is relative to the orchard average (0 is average, negative is cooler, positive is warmer, in standard-deviation units), and `spray` equals 1 for plots receiving organic oil spray or 0 for unsprayed plots.

| Plot | `warmth` | `spray` | `beetles` (7 days) |
|---|---:|---:|---:|
| 1 | -1.40 | 0 | 3 |
| 2 | -1.38 | 1 | 1 |
| 119 | 1.38 | 0 | 24 |
| 120 | 1.40 | 1 | 9 |

Notice that `seq(-1.4, 1.4, length.out = n)` sorts `orchard` from coolest (row 1) to warmest (row 120), so `beetles[1:30]` holds the 30 coolest plots and `beetles[91:120]` holds the 30 warmest. Run the code below to generate those clustered counts with `rnbinom()` (a random count generator where smaller `size` produces noisier bursts; we unpack its exact formula shortly) and compare the mean and variance (`var()`) of each quarter.

```r
# Build the 120-plot orchard dataset and compare cool vs warm quarters
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

c(cool_mean = round(mean(beetles[1:30]), 1), cool_var = round(var(beetles[1:30]), 1))
#> cool_mean  cool_var
#>       3.4       7.1
c(warm_mean = round(mean(beetles[91:120]), 1), warm_var = round(var(beetles[91:120]), 1))
#> warm_mean  warm_var
#>        12        85
```

=== step === concept
## Why Plot Counts Swing So Widely

::prose-only interprets the printed cool-vs-warm variance output before defining overdispersion

In the cool quarter, the variance (`7.1`) is roughly double the mean (`3.4`). In the warm quarter, the variance (`85`) explodes to more than 7 times the mean (`12`). A plain Poisson model forces variance to equal the mean everywhere, so both quarters break that assumption.

Why does real field data swing this hard? Hidden habitat differences, such as a damp hedgerow or a sunny windbreak we never recorded, multiply a plot's true arrival rate up or down. When the spread of counts exceeds the mean, the data are **overdispersed**.

=== step === quiz
## Spotting Excess Variance

Look back at the cool and warm quarters of Alderbrook Orchard (mean `3.4` with variance `7.1`, and mean `12` with variance `85`). Which conclusion follows immediately?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Both quarters have variance well above the mean, and the gap widens dramatically in warmer plots.", "no":"Remember what Poisson assumes: variance equals the mean across all predictor values. Compare cool_var to cool_mean and warm_var to warm_mean."}
- The counts follow a plain Poisson distribution because warm plots have a higher mean.
- The counts are overdispersed, and the variance grows faster than the mean.
- The variance is smaller than the mean, so the counts are underdispersed.
- You should drop the warm plots before fitting any count model.
::hint Compare the ratio of variance to mean in each quarter: 7.1 / 3.4 versus 85 / 12.
::hint Overdispersion means the variance exceeds the mean; dropping warm plots throws away real orchard data.

=== step === concept
## Measuring the Problem with the Dispersion Ratio

Quarter checks show excess variance, so next we summarize the whole 120-plot model with one number.

From Lesson 3, the **Pearson dispersion ratio** ($\hat{\phi}$, "phi-hat") checks how many times larger the observed squared residuals are than Poisson expects:

$$\hat{\phi} = \frac{\sum r_i^2}{\text{df}_{\text{residual}}}$$

where $r_i$ is each plot's Pearson residual. Values near `1.0` support Poisson; values well above `1.0` warn that the data are overdispersed.

Fit the plain Poisson model to `orchard`, compute $\hat{\phi}$, and print the rate ratios (`exp(coef())`) with their Wald 95% confidence intervals (`exp(confint.default())`).

```r
# Fit plain Poisson, compute Pearson dispersion ratio, and inspect rate ratios
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
chi2 <- sum(residuals(m_pois, type = "pearson")^2)
df_res <- df.residual(m_pois)
c(chi2 = round(chi2, 2), df = df_res, phi = round(chi2 / df_res, 2))
#>   chi2     df    phi
#> 496.26 117.00   4.24

round(cbind(RR = exp(coef(m_pois)), exp(confint.default(m_pois))), 3)
#>                RR 2.5 % 97.5 %
#> (Intercept) 7.212 6.559  7.930
#> warmth      1.873 1.716  2.045
#> spray       0.777 0.680  0.889
```

`chi2` is `496.26` across `117` residual degrees of freedom, giving `phi = 4.24`. That says the counts have over 4 times the variance Poisson assumes. Yet Poisson still prints a tight 95% interval for `spray`: rate ratio `0.777`, from `0.680` to `0.889`, comfortably below `1.0`.

=== step === quiz
## Quick Dispersion Ratio Estimate

Suppose another 120-plot survey gives a Pearson chi-square sum of `348` across `116` residual degrees of freedom. Slide to estimate the Pearson dispersion ratio ($\hat{\phi}$).

::slider-guess {"gate":true, "min":0.5, "max":6, "step":0.1, "start":1.5, "answer":3.0, "tol":0.2, "label":"Estimated Pearson dispersion ratio", "unit":"", "ok":"Spot on. 348 divided by 116 is exactly 3.0, three times the 1.0 a Poisson model expects.", "no":"Divide the Pearson chi-square sum (348) by the residual degrees of freedom (116). Values near 1.0 match Poisson; check how many times 116 fits into 348."}
::hint 100 times 3 is 300, and 16 times 3 is 48.
::hint Add those two pieces together: 348 divided by 116 lands on a clean whole number.

=== step === concept
## What Ignoring Overdispersion Breaks: 95% CI Coverage

On a single orchard dataset, we never know the true slope. To see the damage caused by `phi` well above `1.0`, let us run `300` simulated studies where we know the true log-rate slope `b_true` is `0.60`. Because `glm()` fits on the log-rate scale, `b_true = 0.60` is a raw log-rate slope before `exp()` converts it to a rate ratio.

Each study generates `100` overdispersed counts (50 plots with `x_sim = 0`, 50 with `x_sim = 1`), fits a plain Poisson model, and checks whether its Wald 95% interval captures `0.60`. Here `logical(reps)` creates `300` `FALSE` slots, `confint.default(fp)[2, ]` pulls row 2 (the `x_sim` slope's `[lower, upper]` CI, skipping row 1 the intercept), and `mean(hit_pois)` counts `TRUE` as `1` and `FALSE` as `0`.

```r
# Check how often plain Poisson 95% Wald CIs capture the true slope of 0.60
set.seed(2026)
reps <- 300
b_true <- 0.60
x_sim <- rep(c(0, 1), each = 50)
hit_pois <- logical(reps)

for (i in 1:reps) {
  y_sim <- rnbinom(100, mu = exp(1.6 + b_true * x_sim), size = 2.0)
  fp <- glm(y_sim ~ x_sim, family = poisson)
  ci <- confint.default(fp)[2, ]
  hit_pois[i] <- (ci[1] <= b_true) && (b_true <= ci[2])
}

round(mean(hit_pois), 3)
#> [1] 0.667
```

Instead of capturing the true slope `95%` of the time, the Poisson 95% interval hits only **66.7%** of the time. It misses the truth in a third of all studies, over 6 times the advertised 5% miss rate.

=== step === concept
## Seeing 24 Intervals Miss the Truth

<img src="www/lesson-diagrams/When-Your-Counts-Are-Too-Variable-for-Poisson/coverage-collapse.svg" alt="Two side-by-side panels of 24 horizontal 95 percent confidence intervals relative to a dashed true slope of 0.60: on the left, naive Poisson intervals are narrow and 9 miss in coral orange; on the right, Negative Binomial intervals are wider and all 24 capture 0.60" class="lesson-diagram">

The chart shows the first `24` studies from that simulation (previewing the Negative Binomial repair we build shortly). On the left, `15` naive Poisson bars hit the dashed `0.60` line while `9` miss in coral orange; on the right, all `24` of `24` wider Negative Binomial bars capture `0.60`. Notice the naive Poisson bars are centered near `0.60`, so the point estimates are not broken, only far too narrow.

=== step === quiz
## Why Did Poisson Intervals Miss So Often?

In the 300-study simulation, plain Poisson's 95% intervals captured the true slope `0.60` only `66.7%` of the time. What went wrong?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly. Poisson trusts its variance = mean rule, so it underestimates the true standard error and prints intervals that are far too narrow.", "no":"In those 24 simulated studies, the dots are scattered on both sides of 0.60, not shifted to one side. What is wrong with the bars themselves?"}
- Poisson always biases the slope estimate downward toward zero.
- 300 studies is too small a sample to measure coverage reliably.
- Poisson underestimates standard errors because it ignores excess variance, making intervals too narrow.
- `confint.default()` can only compute 68% intervals for count models.
::hint Notice that Poisson misses appear on both the left and the right of the dashed true line.
::hint Standard error shrinks when a model assumes smaller variance than the data actually have.

=== step === concept
## Repair 1: Quasi-Poisson Scales the Standard Errors

::prose-only the formula and arithmetic introduce quasi-Poisson before R runs it

Since the point estimates sit near the truth and only the intervals are too narrow, the first fix widens the standard errors directly.

Suppose a model gives a slope standard error of `0.068`, and the Pearson dispersion ratio tells us variance is `4.24` times larger than Poisson allows. Because a standard error is a square root of variance, we scale the standard error by $\sqrt{4.24} \approx 2.06$:

$$\text{SE}_{\text{QP}} = 0.068 \times 2.06 = 0.140$$

That simple scaling is the entire idea behind **quasi-Poisson** regression. It keeps Poisson's mean model and linear variance shape, multiplying the variance by one constant dispersion factor $\phi$, where $\mu$ is the expected mean count:

$$\text{Var}(Y \mid x) = \phi \mu$$

Because multiplying every plot's variance by the same constant $\phi$ leaves the relative weights unchanged, **the best-fitting slopes stay identical to Poisson**. Every standard error simply grows by $\sqrt{\hat{\phi}}$.

The trade-off: $\phi \mu$ is only a variance adjustment, not a full probability distribution over integers `0, 1, 2, ...`. Without a full likelihood, R cannot compute a log-likelihood or AIC (a score for comparing model fits) for a quasi-Poisson fit.

=== step === concept
## Fitting Quasi-Poisson in R

Switch `family = poisson` to `family = quasipoisson` inside `glm()`, then compare the coefficients, standard errors, rate-ratio intervals, and `AIC()` against the Poisson fit. `summary(fit)$coefficients[, 1:2]` extracts just the estimate and standard-error columns.

```r
# Compare Poisson and quasi-Poisson estimates, SEs, CIs, and AIC
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
m_qp <- glm(beetles ~ warmth + spray, family = quasipoisson, data = orchard)

round(summary(m_pois)$coefficients[, 1:2], 3)
#>             Estimate Std. Error
#> (Intercept)    1.976      0.048
#> warmth         0.628      0.045
#> spray         -0.252      0.068
round(summary(m_qp)$coefficients[, 1:2], 3)
#>             Estimate Std. Error
#> (Intercept)    1.976      0.100
#> warmth         0.628      0.092
#> spray         -0.252      0.140
round(cbind(RR = exp(coef(m_qp)), exp(confint.default(m_qp))), 3)
#>                RR 2.5 % 97.5 %
#> (Intercept) 7.212 5.931  8.769
#> warmth      1.873 1.563  2.244
#> spray       0.777 0.590  1.024
AIC(m_qp)
#> [1] NA
```

Every `Estimate` column matches Poisson to the last digit (`1.976`, `0.628`, `-0.252`). Every `Std. Error` is multiplied by $\sqrt{4.24} \approx 2.06$: `spray`'s SE jumps from `0.068` to `0.140`, widening its rate-ratio 95% CI from `[0.680, 0.889]` to **[0.590, 1.024]**, which now crosses `1.0`, so the data no longer rule out zero spray effect. And `AIC(m_qp)` prints `NA`, confirming there is no full likelihood behind it.

=== step === quiz
## Predict the Quasi-Poisson Standard Error

In another count model, a predictor has a Poisson standard error of `0.050` and the Pearson dispersion ratio is `9.0`. What will the quasi-Poisson standard error be?

::predict {"correct":2, "gate":true, "code":"round(0.050 * sqrt(9.0), 3)", "ok":"Right! Standard errors scale by sqrt(9.0) = 3, so 0.050 times 3 equals 0.150.", "no":"Careful: multiply the Poisson SE by sqrt(phi), not by phi itself and not by dividing. Here sqrt(9.0) is 3."}
- 0.017
- 0.150
- 0.450
- 0.050
::hint Compute sqrt(9.0) first, then scale the Poisson standard error by that factor.
::hint 0.450 multiplies by 9.0 directly, and 0.017 divides instead of multiplying.

=== step === tryit
## Practice: Fit Quasi-Poisson and Rate-Ratio Intervals

Replace the two `____` blanks below so that `m_qp` fits a quasi-Poisson GLM predicting `beetles` from `warmth + spray` on `orchard`, and prints the exponentiated Wald 95% confidence intervals using `confint.default()`.

```r
# Fit a quasi-Poisson model and compute rate-ratio 95% CIs
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_qp <- glm(beetles ~ warmth + spray, family = ____, data = orchard)
exp(____(m_qp))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_qp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_qp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_qp[ \\t]*<<-)(?![\\s\\S]*;[ \\t]*[)\\]},;])(?![\\s\\S]*;[ \\t]*[^(#\\n;]*[)])(?![\\s\\S]*;[^#\\n;]*[(][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?![\\s\\S]*;[ \\t]*[(][^)\\n;#]*(?:#[^\\n]*)?(?:$|\\n))(?![\\s\\S]*;[^(#\\n;]*[(][^()#\\n;]*[)][^(#\\n;]*[)])(?![\\s\\S]*;[^#\\n;]*[+\\-*/~^&|=<>][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?![\\s\\S]*(?:^|\\n)[^#\\n]*confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp\\s*,(?!\\s*(?:level\\s*=\\s*)?0?\\.95\\s*[)]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_qp[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:stats::)?glm\\s*[(]\\s*(?=(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)|(?:[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*){1,2}formula\\s*=\\s*beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*(?:,|[)]))(?=(?:[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*(?:family\\s*=\\s*)?(?:(?:stats::)?quasipoisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"quasipoisson\"|\\x27quasipoisson\\x27))|family\\s*=\\s*(?:(?:stats::)?quasipoisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"quasipoisson\"|\\x27quasipoisson\\x27))|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*family\\s*=\\s*(?:(?:stats::)?quasipoisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"quasipoisson\"|\\x27quasipoisson\\x27)))\\s*(?:,|[)]))(?=(?:data\\s*=\\s*orchard|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*data\\s*=\\s*orchard|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*(?:data\\s*=\\s*)?orchard)\\s*(?:,|[)])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_qp[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:stats::)?glm\\s*[(]\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*[)]\\s*[)]|(?:stats::)?glm\\s*[(]\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*[)])(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])(?:(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*(?:(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:RR\\s*=\\s*)?(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*m_qp\\s*[)]\\s*[)]\\s*,\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]\\s*[)])(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:RR\\s*=\\s*)?(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*m_qp\\s*[)]\\s*[)]\\s*,\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]\\s*[)]))\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round\\s*[(]\\s*(?:(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:RR\\s*=\\s*)?(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*m_qp\\s*[)]\\s*[)]\\s*,\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]\\s*[)])(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:RR\\s*=\\s*)?(?:base::)?exp\\s*[(]\\s*(?:stats::)?coef\\s*[(]\\s*m_qp\\s*[)]\\s*[)]\\s*,\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]\\s*[)])))(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)]\\s*[)]|(?:stats::)?confint\\.default\\s*[(]\\s*(?:object\\s*=\\s*)?m_qp(?:\\s*,[^)#\\n]+)?\\s*[)])(?=(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*\\1[ \\t]*<<-)(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*\\1\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*\\1\\s*[)])\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*\\1\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:base::)?exp\\s*[(]\\s*\\1\\s*[)]))(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work! Switching to quasipoisson widens every Wald interval using sqrt(phi) while keeping the Poisson point estimates intact.", "no":"Use family = quasipoisson inside glm() and wrap confint.default(m_qp) inside exp()."}
::hint The family name for quasi-Poisson in base R is all lowercase with no hyphen.
::hint Use confint.default(m_qp) inside exp() for Wald 95% intervals on the rate-ratio scale.
::solution
```r
# Fit a quasi-Poisson model and compute rate-ratio 95% CIs
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_qp <- glm(beetles ~ warmth + spray, family = quasipoisson, data = orchard)
exp(confint.default(m_qp))
```

=== step === concept
## Why One Multiplier Can Miss the Shape of the Noise

Quasi-Poisson assumes a single constant multiplier $\phi = 4.24$ fits both cool and warm plots. Look back at what Alderbrook Orchard actually did:

- Cool quarter (mean `3.4`): variance was `7.1`, roughly `2.1` times the mean.
- Warm quarter (mean `12`): variance was `85`, roughly `7.1` times the mean.

Why does hidden habitat variation grow faster than a straight line? Imagine an unrecorded windbreak doubles a plot's true beetle rate.

On a cool plot ($\mu = 2$), doubling moves the rate from `2` to `4`, a gap of `2`. On a warm plot ($\mu = 20$), doubling moves the rate from `20` to `40`, a gap of `20`, and squaring that gap (`4` vs `400`) makes the variance explode quadratically.

The **Negative Binomial** model builds that quadratic variance law directly into a full count distribution:

$$\text{Var}(Y \mid x) = \mu + \frac{\mu^2}{\theta}$$

Here $\theta$ (theta) is a positive **dispersion parameter** (`size` inside `rnbinom()`). Smaller $\theta$ means stronger overdispersion; as $\theta$ grows very large, $\mu^2 / \theta$ shrinks toward zero and variance collapses back to Poisson's $\mu$. Because Negative Binomial is a full probability distribution over counts `0, 1, 2, ...`, it gives a true likelihood and a finite `AIC` for comparing model fits.

=== step === widget
## Explore the Observed Variance Pattern

To check whether variance grows linearly or curves upward, we sort the `120` orchard plots into four equal groups (`Q1` through `Q4`, 30 plots each) by their predicted Poisson mean count, and compute the average raw squared error `(observed count minus predicted mean)^2` in each group (not Pearson residuals).

Toggle between **bar** and **line** below. Watch the jump from `Q1` (`mean 3.3`) to `Q4` (`mean 12.7`): the mean roughly quadruples, yet the observed variance shoots up more than eleven-fold, from `7.2` to `81.2`. Because the `Q1` to `Q4` group means are unevenly spaced (`+1.8`, `+2.9`, `+4.7`), compare the numerical ratios rather than reading visual bend on the categorical line chart alone.

::widget chart-plotter {"data":[{"x":"Q1 (3.3)","y":7.2},{"x":"Q2 (5.1)","y":21.4},{"x":"Q3 (8.0)","y":30.9},{"x":"Q4 (12.7)","y":81.2}],"geoms":["bar","line"],"x":"bin","y":"obs_var","code":{"bar":"ggplot(df, aes(bin, obs_var)) +\n  geom_col()","line":"ggplot(df, aes(bin, obs_var, group = 1)) +\n  geom_line() +\n  geom_point()"}}

=== step === concept
## Repair 2: Fitting Negative Binomial with `MASS::glm.nb()`

`MASS` is a recommended package bundled with every standard R installation (no extra install required), and `MASS::glm.nb()` fits Negative Binomial regression using maximum likelihood. It estimates the regression slopes and $\theta$ together, so `AIC()` works normally.

Run the fit below and inspect the coefficients, estimated `theta`, rate-ratio 95% intervals, new Pearson dispersion ratio, and `AIC()` against Poisson.

```r
# Fit Negative Binomial with MASS::glm.nb() and inspect diagnostics
library(MASS)
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
m_nb <- MASS::glm.nb(beetles ~ warmth + spray, data = orchard)

round(summary(m_nb)$coefficients, 4)
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)   2.0068     0.1005 19.9599   0.0000
#> warmth        0.6297     0.0900  6.9976   0.0000
#> spray        -0.3182     0.1447 -2.1996   0.0278
round(c(theta = m_nb$theta, se_theta = m_nb$SE.theta), 3)
#>    theta se_theta
#>    2.183    0.391
round(cbind(RR = exp(coef(m_nb)), exp(confint.default(m_nb))), 3)
#>                RR 2.5 % 97.5 %
#> (Intercept) 7.439 6.109  9.060
#> warmth      1.877 1.574  2.239
#> spray       0.727 0.548  0.966
round(sum(residuals(m_nb, type = "pearson")^2) / df.residual(m_nb), 2)
#> [1] 0.98
AIC(m_pois, m_nb)
#>        df      AIC
#> m_pois  3 893.4912
#> m_nb    4 691.9674
```

`theta` lands at `2.183` (standard error `0.391`), right near the `2.0` we simulated. The Pearson dispersion ratio drops from `4.24` to **0.98**, where Negative Binomial Pearson residuals divide each error by NB's expected standard deviation ($\sqrt{\mu + \mu^2/\theta}$), matching the variance the data actually show. `AIC` drops by over `200` points (from `893.5` to `692.0`, counting `theta` as the fourth parameter).

Notice one subtle surprise: `spray` shifted from `-0.252` (`RR = 0.777`, QP CI `[0.590, 1.024]`) to **-0.318** (`RR = 0.727`, NB CI `[0.548, 0.966]`), sitting below `1.0` again. We will see why the point estimate itself shifted right after a quick check.

=== step === quiz
## Lock In the Two Variance Laws

First, lock in the two variance laws before we explain why the spray estimate shifted.

Fill in the four blanks to contrast quasi-Poisson with Negative Binomial regression.

::fill-blank {"gate":true, "prompt":"Quasi-Poisson scales variance ___ with the mean using phi, while Negative Binomial adds a ___ term controlled by ___ and yields a finite ___ for model comparison.", "blanks":["linearly","quadratic","theta","AIC"], "bank":["linearly","quadratic","theta","AIC","exponentially","constant"], "ok":"Exactly right. Quasi-Poisson scales variance linearly (phi times mu) with no AIC, while Negative Binomial adds mu squared over theta and gives a full likelihood and AIC.", "no":"Think about the two formulas: phi times mu is a straight line, whereas mu + mu^2 / theta adds a squared term controlled by theta and comes from a full probability distribution."}
::hint The first blank names a straight-line relationship; the second names a squared term.
::hint The third blank is the dispersion parameter inside Negative Binomial; the fourth is the likelihood-based comparison metric that returns NA for quasi-Poisson.

=== step === concept
## Why Negative Binomial Shifts Point Estimates

To see why `spray` moved from `-0.252` to `-0.318` under Negative Binomial, compare how much fitting weight each plot gets.

For a log-link count model, each plot's fitting weight equals $\mu^2 / \text{Var}(Y \mid x) = \mu / (\text{Var}(Y \mid x)/\mu)$:

- Under Poisson, weight equals $\mu$. Under quasi-Poisson, weight equals $\mu / \phi$, and because constant $\phi$ cancels across plots, the slopes stay identical to Poisson. Either way, a warm plot with $\mu = 15$ carries **5.0 times** the weight of a cool plot with $\mu = 3$ (15 / 3 = 5).
- Under Negative Binomial, weight equals $\frac{\mu}{1 + \mu / \theta}$, which down-weights noisier high-mean plots relative to Poisson.

Check those two exact weights at Alderbrook Orchard's $\hat{\theta} = 2.18$:

```r
# Compare relative observation weight at mu = 3 vs mu = 15
mu_ex <- c(3, 15)
theta_hat <- 2.18
w_pois <- mu_ex
w_nb <- mu_ex / (1 + mu_ex / theta_hat)

c(pois_ratio = round(w_pois[2] / w_pois[1], 2),
  nb_w3 = round(w_nb[1], 2),
  nb_w15 = round(w_nb[2], 2),
  nb_ratio = round(w_nb[2] / w_nb[1], 2))
#> pois_ratio      nb_w3     nb_w15   nb_ratio
#>       5.00       1.26       1.90       1.51
```

Under Negative Binomial, the warm plot drops from `5.00` times the cool plot's weight down to just **1.51 times** (`1.90` vs `1.26`). Stopping noisier high-mean plots from dominating the fit is why `spray`'s estimate moved from `-0.252` to `-0.318`, while quasi-Poisson kept Poisson's exact weights and exact slope.

=== step === concept
## Checking Linear vs Quadratic Variance in R

Now that we have fitted both `m_qp` and `m_nb`, we can check which variance curve actually matches the orchard data. We use `fitted(m_pois)` for predicted means, `quantile()` and `cut()` with `include.lowest = TRUE` (keeps the minimum inside bin 1), and `tapply()` to average within each bin. Below, `summary(m_qp)$dispersion` extracts $\hat{\phi}$ and `m_nb$theta` extracts $\hat{\theta}$.

```r
# Bin plots into 4 quartiles of fitted mean and compare variance curves
library(MASS)
set.seed(404)
warmth <- round(seq(-1.4, 1.4, length.out = 120), 2)
spray <- rep(c(0, 1), times = 60)
beetles <- rnbinom(120, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
m_qp <- glm(beetles ~ warmth + spray, family = quasipoisson, data = orchard)
m_nb <- MASS::glm.nb(beetles ~ warmth + spray, data = orchard)

mu_hat <- fitted(m_pois)
bins <- cut(mu_hat, quantile(mu_hat, seq(0, 1, 0.25)), include.lowest = TRUE)
mu_b <- tapply(mu_hat, bins, mean)
obs_var <- tapply((beetles - mu_hat)^2, bins, mean)
qp_var <- summary(m_qp)$dispersion * mu_b
nb_var <- tapply(mu_hat + mu_hat^2 / m_nb$theta, bins, mean)
data.frame(mean_mu = round(mu_b, 1), obs_var = round(obs_var, 1),
           qp_var = round(qp_var, 1), nb_var = round(nb_var, 1))
#>             mean_mu obs_var qp_var nb_var
#> [2.36,4.12]     3.3     7.2   13.8    8.2
#> (4.12,6.36]     5.1    21.4   21.8   17.4
#> (6.36,9.82]     8.0    30.9   33.9   37.8
#> (9.82,17.1]    12.7    81.2   53.9   88.5
```

Look at the two ends. At `mean_mu = 3.3`, quasi-Poisson overshoots the observed variance (`13.8` vs `7.2`) while Negative Binomial lands close (`8.2`). At `mean_mu = 12.7`, quasi-Poisson undershoots (`53.9` vs `81.2`) while Negative Binomial tracks upward (`88.5`).

=== step === concept
## Comparing Variance Curves Visually

<img src="www/lesson-diagrams/When-Your-Counts-Are-Too-Variable-for-Poisson/variance-mean-curves.svg" alt="Variance versus predicted mean count plot showing a dashed gray Poisson line, a straight amber quasi-Poisson line at 4.24 times mean, and an upward-curving emerald Negative Binomial curve passing close to the four dark observed bin dots at 7.2, 21.4, 30.9, and 81.2" class="lesson-diagram">

Read the chart from left to right against the four dark observed dots (`7.2`, `21.4`, `30.9`, `81.2`). The dashed gray Poisson line sits far below every dot. The straight amber quasi-Poisson line starts too high above `7.2` and ends too low below `81.2`, while the upward-curving emerald Negative Binomial curve bends past both ends cleanly.

=== step === quiz
## Quasi-Poisson vs Negative Binomial Mechanics

Select **all** statements that accurately describe `quasipoisson` and `MASS::glm.nb()`.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! Quasi-Poisson preserves Poisson slopes with NA AIC, while Negative Binomial re-weights high-mean plots and gives a finite AIC.", "no":"Check each claim carefully: quasi-Poisson keeps Poisson slopes unchanged (no AIC), while Negative Binomial adds quadratic variance using theta and down-weights high-mean plots."}
- Quasi-Poisson returns the exact same point estimates as plain Poisson.
- Quasi-Poisson gives a lower AIC than Poisson whenever phi is above 1.0.
- Negative Binomial uses theta to add quadratic variance and down-weights high-mean observations relative to Poisson.
- Negative Binomial has a full likelihood, so AIC() compares it directly against Poisson.
- Larger values of theta mean more severe overdispersion.
::hint Remember what AIC(m_qp) printed in R, and check what happens to mu^2 / theta as theta gets very large.
::hint Three of the five statements are true.

=== step === tryit
## Practice: Fit Negative Binomial and Compare AIC

Fill the two `____` blanks below so `m_nb` fits a Negative Binomial model predicting `beetles` from `warmth + spray` on `orchard` using `MASS::glm.nb()`, and compares it to `m_pois` with `AIC()`.

```r
# Fit a Negative Binomial model and compare AIC with Poisson
library(MASS)
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
m_nb <- MASS::____(beetles ~ warmth + spray, data = orchard)
____(m_pois, m_nb)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_nb[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_nb[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_nb[ \\t]*<<-)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_pois[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_pois[ \\t]*(?:<<-|<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_pois[ \\t]*<<-)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_nb[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm_pois\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_pois[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*;[ \\t]*[)\\]},;])(?![\\s\\S]*;[ \\t]*[^(#\\n;]*[)])(?![\\s\\S]*;[^#\\n;]*[(][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?![\\s\\S]*;[ \\t]*[(][^)\\n;#]*(?:#[^\\n]*)?(?:$|\\n))(?![\\s\\S]*;[^(#\\n;]*[(][^()#\\n;]*[)][^(#\\n;]*[)])(?![\\s\\S]*;[^#\\n;]*[+\\-*/~^&|=<>][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_pois[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:stats::)?glm\\s*[(]\\s*(?=(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)|(?:[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*){1,2}formula\\s*=\\s*beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*(?:,|[)]))(?=(?:[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"poisson\"|\\x27poisson\\x27))|family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"poisson\"|\\x27poisson\\x27))|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|\\x27log\\x27))?\\s*[)])?|(?:\"poisson\"|\\x27poisson\\x27)))\\s*(?:,|[)]))(?=(?:data\\s*=\\s*orchard|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*data\\s*=\\s*orchard|[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*(?:data\\s*=\\s*)?orchard)\\s*(?:,|[)])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_pois[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:stats::)?glm\\s*[(]\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*[)]\\s*[)]|(?:stats::)?glm\\s*[(]\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*,\\s*[^,()#\\s][^,()#]*(?:[(][^()#]*[)][^,()#]*)*[)])(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?(?:print|round)\\s*[(]\\s*)*(?:stats::)?AIC\\s*[(]\\s*(?:m_pois\\s*,\\s*m_nb|m_nb\\s*,\\s*m_pois)\\s*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:m_nb[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*MASS::glm\\.nb\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)\\s*,\\s*(?:data\\s*=\\s*)?orchard|data\\s*=\\s*orchard\\s*,\\s*(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*[)]\\s*[)]|MASS::glm\\.nb\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)\\s*,\\s*(?:data\\s*=\\s*)?orchard|data\\s*=\\s*orchard\\s*,\\s*(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*[)])|(?:base::)?(?:library|require)\\s*[(]\\s*(?:\"MASS\"|\\x27MASS\\x27|MASS)\\s*[)](?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)m_nb[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*glm\\.nb\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)\\s*,\\s*(?:data\\s*=\\s*)?orchard|data\\s*=\\s*orchard\\s*,\\s*(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*[)]\\s*[)]|glm\\.nb\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth)\\s*,\\s*(?:data\\s*=\\s*)?orchard|data\\s*=\\s*orchard\\s*,\\s*(?:formula\\s*=\\s*)?beetles\\s*~\\s*(?:warmth\\s*\\+\\s*spray|spray\\s*\\+\\s*warmth))\\s*[)]))(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[ \\t]*(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*(?:stats::)?AIC\\s*[(]\\s*(?:m_pois\\s*,\\s*m_nb|m_nb\\s*,\\s*m_pois)\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:stats::)?AIC\\s*[(]\\s*(?:m_pois\\s*,\\s*m_nb|m_nb\\s*,\\s*m_pois)\\s*[)])\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round\\s*[(]\\s*(?:stats::)?AIC\\s*[(]\\s*(?:m_pois\\s*,\\s*m_nb|m_nb\\s*,\\s*m_pois)\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:stats::)?AIC\\s*[(]\\s*(?:m_pois\\s*,\\s*m_nb|m_nb\\s*,\\s*m_pois)\\s*[)]))(?![ \\t]*(?:;[^\\n(]*)?(?:#[^\\n]*)?\\n(?:[^\\n(]*\\n)*[ \\t]*[)\\]}])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! MASS::glm.nb() fits the full Negative Binomial likelihood so AIC() can directly measure the improvement over Poisson.", "no":"Call MASS::glm.nb(beetles ~ warmth + spray, data = orchard) and then AIC(m_pois, m_nb)."}
::hint The Negative Binomial function inside MASS is named glm.nb.
::hint Pass both fitted models to AIC() (all capitals) to compare them.
::solution
```r
# Fit a Negative Binomial model and compare AIC with Poisson
library(MASS)
set.seed(404)
n <- 120
warmth <- round(seq(-1.4, 1.4, length.out = n), 2)
spray <- rep(c(0, 1), times = n / 2)
beetles <- rnbinom(n, mu = exp(1.9 + 0.85 * warmth - 0.30 * spray), size = 2.0)
orchard <- data.frame(warmth = warmth, spray = spray, beetles = beetles)

m_pois <- glm(beetles ~ warmth + spray, family = poisson, data = orchard)
m_nb <- MASS::glm.nb(beetles ~ warmth + spray, data = orchard)
AIC(m_pois, m_nb)
```

=== step === concept
## Payoff: Do Both Repairs Restore 95% Coverage?

Now repeat our exact `300`-study simulation (`b_true = 0.60`), tracking Poisson, quasi-Poisson, and Negative Binomial Wald 95% intervals side by side on the same simulated datasets.

```r
# Compare 95% Wald CI coverage across all three count models
library(MASS)
set.seed(2026)
reps <- 300
b_true <- 0.60
x_sim <- rep(c(0, 1), each = 50)
hit_p <- hit_q <- hit_n <- logical(reps)

for (i in 1:reps) {
  y_sim <- rnbinom(100, mu = exp(1.6 + b_true * x_sim), size = 2.0)
  cp <- confint.default(glm(y_sim ~ x_sim, family = poisson))[2, ]
  cq <- confint.default(glm(y_sim ~ x_sim, family = quasipoisson))[2, ]
  cn <- confint.default(MASS::glm.nb(y_sim ~ x_sim))[2, ]
  hit_p[i] <- (cp[1] <= b_true) && (b_true <= cp[2])
  hit_q[i] <- (cq[1] <= b_true) && (b_true <= cq[2])
  hit_n[i] <- (cn[1] <= b_true) && (b_true <= cn[2])
}

round(c(poisson = mean(hit_p), quasipoisson = mean(hit_q), neg_binom = mean(hit_n)), 3)
#>      poisson quasipoisson    neg_binom
#>        0.667        0.960        0.950
```

Plain Poisson still collapses to **66.7%**. Both repairs restore honest coverage right around the `95%` target: quasi-Poisson reaches **96.0%** and Negative Binomial hits **95.0%**.

=== step === quiz
## Match Each Tool to Its Exact Role

Match each modeling tool or diagnostic to what it does.

::match {"gate":true, "prompt":"Pair each item with its matching description.", "pairs":[["Poisson","Forces variance equal to mean"],["Quasi-Poisson","Scales SEs by sqrt(phi); AIC is NA"],["Negative Binomial","Models quadratic variance with theta"],["Pearson dispersion ratio","Diagnoses excess spread above 1.0"]], "ok":"All four paired cleanly. You know what diagnoses overdispersion and how each count model behaves.", "no":"Look at which tool is a diagnostic check, which forces variance = mean, which returns NA for AIC, and which adds theta."}
::hint Start with the diagnostic ratio first, then match the two repair models by theta versus sqrt(phi).

=== step === concept
## Choosing Between Quasi-Poisson and Negative Binomial

When the dispersion ratio stays near `1.0`, plain Poisson already works. When it sits well above `1.0`, compare the binned variance pattern and your modeling goal:

| Feature | `quasipoisson` | `MASS::glm.nb()` |
|---|---|---|
| Variance law | $\phi \mu$ (linear) | $\mu + \mu^2 / \theta$ (quadratic) |
| Point estimates | Identical to Poisson | Can shift |
| High-mean weights | Proportional to $\mu$ | Down-weights large $\mu$ relative to Poisson |
| Likelihood and AIC | None (`NA`) | Full likelihood and AIC |
| Best fit | Binned variance rises linearly with $\mu$, or you want Poisson slopes with minimal extra assumptions | Binned variance curves sharply upward, or you need AIC and count probabilities |

Two boundary reminders before you apply this in practice: every Alderbrook Orchard plot used the exact same 7-day window (unequal windows need offsets, covered next in Lesson 5), and if excess spread comes from extra zeros from plots where beetles never arrive rather than clustering, zero-inflated models (Lesson 7) handle that shape directly.

=== step === quiz
## Put the Count-Modeling Workflow in Order

Arrange these four steps in the order a practitioner follows when modeling fixed-window count data.

::reorder {"gate":true, "prompt":"Drag the steps from first to last.", "ok":"Clean workflow: start simple, diagnose dispersion, check whether binned variance rises straight or curves upward, then choose and compare the repair.", "no":"You need the initial Poisson fit before computing residuals, and you should check whether binned variance rises straight or curves upward before picking between quasi-Poisson and Negative Binomial."}
- Fit a plain Poisson GLM on the fixed-window counts.
- Compute the Pearson dispersion ratio to check whether spread exceeds 1.0.
- Check whether binned observed variance rises straight or curves upward across predicted means.
- Fit quasi-Poisson or Negative Binomial and inspect the widened 95% confidence intervals.
::hint Step 1 gives you the baseline residuals needed for Step 2.
::hint Pick the repair model only after checking whether binned variance rises straight or curves upward.

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team, [stats::family documentation (poisson and quasipoisson)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/family.html).
- Venables, W. N., and Ripley, B. D., [MASS package reference manual on CRAN (glm.nb)](https://cran.r-project.org/web/packages/MASS/MASS.pdf).
- Ver Hoef, J. M., and Boveng, P. L. (2007), [Quasi-Poisson vs. negative binomial regression: how should we model overdispersed count data?](https://doi.org/10.1890/07-0043.1), Ecology.
- UCLA Office of Advanced Research Computing, [Negative Binomial Regression in R](https://stats.oarc.ucla.edu/r/dae/negative-binomial-regression/).

=== step === complete
## You Can Tame Overdispersed Counts

You saw by simulation how ignoring overdispersion collapses Poisson 95% CI coverage far below target, and how to catch excess spread using the Pearson dispersion ratio.

You also fitted both `quasipoisson` and `MASS::glm.nb()` in R, saw why quadratic variance re-weights high-mean counts and gives a full AIC, and learned how to inspect binned variance versus mean to pick the model that fits your data.
