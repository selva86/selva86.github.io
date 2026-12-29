---
title: "Regression Modeling Strategies Lesson 4: Regularization: Ridge and Lasso Regression"
slug: "Paying-a-Penalty-to-Get-a-Better-Model"
curriculum_id: "4.70.4"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "4"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "Choosing-Interactions-Before-You-Look.html"
course_next: "Measuring-How-Optimistic-Your-Model-Is.html"
post_type: "LESSON"
lesson_access: "pro"
webr: true
mathjax: true
target_minutes: "15"
catalog_blurb: "Trade slight bias for steadier test predictions using ridge and lasso."
description: "Learn why correlated predictors break ordinary least squares, how ridge (L2) and lasso (L1) penalties stabilize slopes, and how to tune lambda with K-fold cross-validation in base R."
---

=== step === cover
## Regularization: Ridge and Lasso Regression

<img src="www/lesson-scenes/Paying-a-Penalty-to-Get-a-Better-Model.webp" alt="Two identical glass thermometers tipped sharply off-level on a balance beam by unequal weights, with a green coiled spring holding the pivot" class="lesson-scene-img">

A cold-storage warehouse engineer wants to predict daily refrigeration power (in kWh) from 14 sensors logged over 42 days. Many sensors move together: roof temperature tracks shade temperature, and two twin thermometers inside the same aisle sit one meter apart.

When the engineer fits ordinary least squares, the model looks sharp on those 42 training days (average error 5.35 kWh). Yet it assigns the twin thermometers wild opposite slopes (+16.6 and -24.9 kWh per SD), and on new unseen days its error jumps to 10.03 kWh.

How do you stop a model from throwing wild, cancelling slopes at noisy data without throwing away the sensors that help?

=== step === concept
## Why Twin Sensors Make OLS Explode

To see the problem clearly, let us recreate the 42-day sensor log in R along with 200 unseen future days for honest testing. Three hidden drivers (heat, dock door traffic, and humidity) feed 12 correlated sensors, while `wind_mps` and `baro_hpa` are pure noise.

Notice we put every sensor on a common one-standard-deviation ruler using `scale()` so slopes compare side by side. Here `colMeans()` returns each column's mean, and `apply(X_tr, 2, sd)` computes each column's standard deviation (`2` means across columns).

We reuse training `mu_x` and `sd_x` to scale test days so future data never leaks into training. We also center `y` (`yc_tr <- y_tr - mean(y_tr)`) and add `- 1` in `lm()` to drop the zero intercept (we prove why shortly).

```r
# Fit ordinary least squares on 42 days with 14 correlated sensors
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
X_tr <- X[1:42, ]; y_tr <- y[1:42]; X_te <- X[43:n, ]; y_te <- y[43:n]
mu_x <- colMeans(X_tr); sd_x <- apply(X_tr, 2, sd)
Xs_tr <- scale(X_tr, center = mu_x, scale = sd_x); Xs_te <- scale(X_te, center = mu_x, scale = sd_x)
yc_tr <- y_tr - mean(y_tr); ols <- lm(yc_tr ~ Xs_tr - 1)
c(cor_twins = round(cor(X_tr[, 1], X_tr[, 2]), 3),
  train_rmse = round(sqrt(mean((yc_tr - Xs_tr %*% coef(ols))^2)), 2),
  test_rmse = round(sqrt(mean((y_te - (mean(y_tr) + Xs_te %*% coef(ols)))^2)), 2))
round(coef(ols)[c(1, 2, 3, 4, 13, 14)], 2)
#>  cor_twins train_rmse  test_rmse 
#>      0.997      5.350     10.030 
#> Xs_trzone_a_temp Xs_trzone_b_temp   Xs_trroof_temp  Xs_trshade_temp 
#>            16.62           -24.93            18.80            -9.27 
#>    Xs_trwind_mps    Xs_trbaro_hpa 
#>            -3.37             3.68 
```

Here `cor()` gives the twin sensors' Pearson correlation (`0.997`), and **RMSE (root mean squared error)** is typical prediction error in kWh.

Notice `zone_a_temp` (`+16.62`) and `zone_b_temp` (`-24.93`) cancel hard, `roof_temp` (`18.80`) and `shade_temp` (`-9.27`) offset too, and pure noise draws nonzero slopes (`wind_mps = -3.37`, `baro_hpa = 3.68`). Chasing noise nearly doubles RMSE from `5.35` to `10.03 kWh` on new days.

=== step === concept
## A Two-Number Penalty Trace

Before touching any formula, test the idea on just two twin thermometers whose slopes ($\beta$) need a combined weight near `+2`. Measure training fit using **SSE (sum of squared errors)**, and compare a wild cancelling pair against a calm pair when we charge a price of `lambda = 1` for the sum of squared slopes:

| Candidate slopes | Training SSE | Sum of squared slopes | Total cost ($\text{SSE} + \lambda \sum \beta^2$) |
|---|---|---|---|
| Wild: `(20, -18)` | `50` | `20^2 + (-18)^2 = 724` | `50 + 1 * 724 = 774` |
| Calm: `(1, 1)` | `56` | `1^2 + 1^2 = 2` | `56 + 1 * 2 = 58` |

The wild pair barely beats the calm pair on training error (`50` vs `56`). Once we charge a fee for big slopes, the calm pair wins easily (`58` vs `774`).

That fee is called **regularization**: we add a **penalty** controlled by a tuning knob called **lambda** ($\lambda \ge 0$) so the fitter prefers smaller, steadier slopes over wild cancellation.

=== step === quiz
## Check: What Zero Penalty Gives Back

Look at the two-thermometer cost formula $\text{SSE} + \lambda \sum \beta^2$ from the previous step. What happens when you dial $\lambda$ all the way down to `0`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"With lambda equal to 0, the penalty term vanishes completely, leaving ordinary least squares minimizing SSE alone.", "no":"Plug lambda = 0 into SSE + lambda times sum of squared slopes to see what stays behind."}
- Every slope is forced straight to zero.
- The penalty disappears, giving ordinary least squares back.
- Only the largest slope gets shrunk toward zero.
::hint Try multiplying the sum of squared slopes by 0 in the cost table from the last step.

=== step === concept
## Trading a Little Bias for Less Variance

Compare ordinary least squares against a squared-slope penalty called **ridge** ($\lambda = 5$, which we will compute in code shortly) on our cold-storage days:

| Model on cold-storage days | Train RMSE (kWh) | Test RMSE (kWh) | Sum of squared slopes |
|---|---|---|---|
| OLS ($\lambda = 0$) | `5.35` | `10.03` | `1814.4` |
| Ridge ($\lambda = 5$) | `5.85` | `8.09` | `92.8` |

Training error rose by just `0.50 kWh`, while error on 200 unseen days fell by `1.94 kWh`. Shrinking the total squared slope size from `1814.4` down to `92.8` stopped the model from memorizing noise.

Why does paying a penalty help on *future* days? Ordinary least squares is unbiased on average, yet with 14 correlated sensors and only 42 days its slopes swing wildly from sample to sample. That instability is **high variance**.

<img src="www/lesson-diagrams/Paying-a-Penalty-to-Get-a-Better-Model/bias-variance-damping.webp" alt="Two hanging glass thermometers on a tan frame: left swings freely along a wide dashed arc, right stays steadied between two green coiled springs" data-caption="Unpenalized slopes swing wildly across samples; a spring-like ridge penalty damps those swings, trading slight bias for lower test error." class="lesson-intuition-img">

Adding a small penalty pulls every slope gently toward zero, introducing a little **bias**, while variance drops dramatically so total error on unseen days falls.

=== step === quiz
## Check: Reading the Train-Test Tradeoff

::fill-blank {"gate":true, "prompt":"Adding a gentle penalty slightly raises ___ on past data and adds a small amount of ___, in exchange for a much larger drop in ___ and lower error on ___ days.", "blanks":["training error","bias","variance","new"], "bank":["training error","bias","variance","new","correlation","intercept"], "ok":"Exactly right: regularization accepts a tiny rise in training error and bias to cut variance sharply on new data.", "no":"Think about what rose from 5.35 to 5.85 kWh, what small systematic pull shrinkage adds, and what instability drops sharply."}
::hint Check the table comparing OLS and Ridge: train RMSE went up slightly, while test RMSE on unseen days fell by nearly 2 kWh.

=== step === concept
## Why You Must Standardize First

Before computing ridge in code, remember Slide 2 scaled every sensor first: here is why. Suppose we skip `scale()` and penalize raw slopes directly. Look at the exact same door-open sensor measured in two different units when a typical busy day (one standard deviation) adds `10 kWh`:

| Door sensor unit | One-SD spread | Slope needed for `+10 kWh` | Squared penalty ($\beta^2$) |
|---|---|---|---|
| Seconds (`door_open_sec`) | `143.93 sec` | `0.0695 kWh/sec` | `0.0048` |
| Hours (`door_open_hrs`) | `0.0400 hrs` | `250.1 kWh/hr` | `62,557` |

Relabeling seconds as hours makes the squared penalty **12.96 million times larger** (3,600 squared), even though nothing physical changed in the warehouse.

That is why you must **standardize** every predictor to mean `0` and standard deviation `1` using `scale()` before applying a penalty. Compute column means and SDs on the **training set only**, then reuse them to transform test days so future data never leaks into training.

You also center `y` (`y - mean(y_tr)`): when both `X` and `y` have mean `0`, the intercept drops out at `0`, so baseline power `mean(y_tr)` is left unpenalized and simply added back when predicting.

=== step === concept
## Seeing Standardization in R

The block below confirms that `scale()` gives both unit versions of the door sensor the exact same standardized slope.

```r
# Prove standardization makes the penalty blind to measurement units
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
door_sec <- 420 + 110 * door + rnorm(n, 0, 14)
y_tr <- (310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5))[1:42]
d_sec_tr <- door_sec[1:42]
d_hrs_tr <- d_sec_tr / 3600
yc_tr <- y_tr - mean(y_tr)
z_sec <- scale(d_sec_tr, center = mean(d_sec_tr), scale = sd(d_sec_tr))
z_hrs <- scale(d_hrs_tr, center = mean(d_hrs_tr), scale = sd(d_hrs_tr))
c(mean_z = round(mean(z_sec), 4), sd_z = round(sd(z_sec), 4),
  slope_sec = round(unname(coef(lm(yc_tr ~ z_sec - 1))), 3),
  slope_hrs = round(unname(coef(lm(yc_tr ~ z_hrs - 1))), 3))
#>    mean_z      sd_z slope_sec slope_hrs 
#>     0.000     1.000    12.241    12.241 
```

Both `door_sec` and `door_hrs` now sit at mean `0`, SD `1`, and carry the exact same single-sensor slope (`12.241 kWh` per SD). The penalty now treats every sensor fairly regardless of its units.

=== step === quiz
## Check: The Unit-Scale Trap

Predict what R prints for the ratio of squared penalties if someone converts a sensor from seconds to minutes without calling `scale()`.

::predict {"correct":3, "gate":true, "code":"beta_sec <- 0.0695; beta_min <- beta_sec * 60; round(beta_min^2 / beta_sec^2)", "ok":"Right: multiplying a slope by 60 multiplies its squared L2 penalty by 60 squared, or 3600.", "no":"Remember the L2 penalty squares the slope, so a factor of 60 gets multiplied by itself."}
- 60
- 120
- 3600
::hint Square the unit conversion factor (60) to find the squared-penalty ratio.

=== step === concept
## Ridge Regression: The L2 Penalty

You already computed **ridge regression** (also called **L2 regularization**) on the two-thermometer table. Across `n = 42` training days and `p = 14` standardized predictors (with centered `y`), ridge minimizes:

$$\min_{\beta} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2 + \lambda \sum_{j=1}^{p} \beta_j^2$$

Taking the derivative and setting it to zero turns that minimization into the ridge normal equations: $(X^{\top} X + \lambda I)\beta = X^{\top} y$.

To solve that system directly in base R, we use three matrix helpers:

- `crossprod(X)` computes $X^T X$, and `crossprod(X, y)` computes $X^T y$.
- `diag(p)` builds the $p \times p$ identity matrix (`1` on the diagonal, `0` elsewhere).
- `solve(A, b)` solves the linear system $A \beta = b$.

=== step === concept
## Trace Ridge on One Sensor

Before running all 14 sensors together, watch what $\lambda$ does on just one standardized sensor over 42 days. Because the sample SD uses `n - 1` in the denominator, `crossprod(x)` equals `41` (`42 - 1`).

When `crossprod(x, y) = 410`, OLS gives `410 / 41 = 10`, while ridge with `lambda = 41` adds `41` to the denominator, giving `410 / (41 + 41) = 5` (exactly half):

```r
# One standardized sensor: lambda = 41 cuts the slope exactly in half
x1 <- scale(1:42); y1 <- 10 * as.numeric(x1)
c(xtx = round(as.numeric(crossprod(x1)), 1),
  xty = round(as.numeric(crossprod(x1, y1)), 1),
  ols = round(as.numeric(solve(crossprod(x1), crossprod(x1, y1))), 1),
  ridge = round(as.numeric(solve(crossprod(x1) + 41 * diag(1), crossprod(x1, y1))), 1))
#>   xtx   xty   ols ridge 
#>    41   410    10     5 
```

For all `p` sensors together, adding `lambda * diag(p)` cushions the diagonal in the exact closed-form ridge solution: `solve(crossprod(X) + lambda * diag(p), crossprod(X, y))`.

=== step === concept
## Fitting Ridge on the Cold-Storage Sensors

Let us define and run `ridge_fit()` on our 42-day sensor log at `lambda = 0` (OLS) versus `lambda = 5` and compare the twin thermometers and the two pure-noise weather gauges.

```r
# Compare OLS (lambda = 0) and Ridge (lambda = 5) on standardized sensors
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
X_tr <- X[1:42, ]; y_tr <- y[1:42]; X_te <- X[43:n, ]; y_te <- y[43:n]
mu_x <- colMeans(X_tr); sd_x <- apply(X_tr, 2, sd)
Xs_tr <- scale(X_tr, center = mu_x, scale = sd_x); Xs_te <- scale(X_te, center = mu_x, scale = sd_x)
yc_tr <- y_tr - mean(y_tr)
ridge_fit <- function(Xm, ym, lam) {
  b <- solve(crossprod(Xm) + lam * diag(ncol(Xm)), crossprod(Xm, ym))
  setNames(as.numeric(b), colnames(Xm))
}
b_ols <- ridge_fit(Xs_tr, yc_tr, 0); b_r5 <- ridge_fit(Xs_tr, yc_tr, 5)
round(rbind(OLS = b_ols, Ridge5 = b_r5)[, c(1, 2, 3, 13, 14)], 2)
c(ols_test = round(sqrt(mean((y_te - (mean(y_tr) + Xs_te %*% b_ols))^2)), 2),
  ridge_test = round(sqrt(mean((y_te - (mean(y_tr) + Xs_te %*% b_r5))^2)), 2))
#>        zone_a_temp zone_b_temp roof_temp wind_mps baro_hpa
#> OLS          16.62      -24.93     18.80    -3.37     3.68
#> Ridge5        2.24        1.84      2.63    -2.59     2.34
#>   ols_test ridge_test
#>      10.03       8.09
```

Look at those twin thermometers: `zone_a_temp` (`+16.62`) and `zone_b_temp` (`-24.93`) collapse smoothly into matching gentle slopes (`+2.24` and `+1.84`), and test RMSE drops from `10.03` to `8.09 kWh`. Meanwhile `wind_mps` (`-2.59`) and `baro_hpa` (`2.34`) shrink closer to zero, yet **ridge never sets them exactly to zero**.

=== step === tryit
## Practice: Write the Ridge Solver

Complete `ridge_coef` below for `lam <- 10` using `solve()`, `crossprod()`, and `diag()`. Leave the data setup untouched, and compare your shrunk twin slopes against the `lambda = 5` values from the previous step (`+2.24` and `+1.84`).

```r
# Compute ridge slopes for lambda = 10 on the standardized training sensors
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
Xs_tr <- scale(X[1:42, ]); yc_tr <- y[1:42] - mean(y[1:42])
p <- ncol(Xs_tr); lam <- 10

ridge_coef <- ____
round(ridge_coef[1:2], 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(ridge_coef)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ridge_coef[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*)?(?:(?:base::)?(?:as\\.numeric|drop|unname)\\s*[(]\\s*)?(?:solve\\s*[(]\\s*(?:a\\s*=\\s*)?(?:(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr)\\s*\\+\\s*(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])|(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])\\s*\\+\\s*(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr))\\s*,\\s*(?:b\\s*=\\s*)?(?:crossprod\\s*[(]\\s*Xs_tr\\s*,\\s*yc_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*yc_tr)\\s*[)]|solve\\s*[(]\\s*b\\s*=\\s*(?:crossprod\\s*[(]\\s*Xs_tr\\s*,\\s*yc_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*yc_tr)\\s*,\\s*a\\s*=\\s*(?:(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr)\\s*\\+\\s*(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])|(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])\\s*\\+\\s*(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr))\\s*[)]|solve\\s*[(]\\s*(?:a\\s*=\\s*)?(?:(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr)\\s*\\+\\s*(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])|(?:(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))|[(]\\s*(?:diag\\s*[(]\\s*(?:lam|10(?:\\.0+)?)\\s*,\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|(?:lam|10(?:\\.0+)?)\\s*\\*\\s*diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]|diag\\s*[(]\\s*(?:p|ncol\\s*[(]\\s*Xs_tr\\s*[)]|14L?)\\s*[)]\\s*\\*\\s*(?:lam|10(?:\\.0+)?))\\s*[)])\\s*\\+\\s*(?:crossprod\\s*[(]\\s*Xs_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*Xs_tr))\\s*[)]\\s*%\\*%\\s*(?:(?:crossprod\\s*[(]\\s*Xs_tr\\s*,\\s*yc_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*yc_tr)|[(]\\s*(?:crossprod\\s*[(]\\s*Xs_tr\\s*,\\s*yc_tr\\s*[)]|t\\s*[(]\\s*Xs_tr\\s*[)]\\s*%\\*%\\s*yc_tr)\\s*[)]))(?:\\s*[)]){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ridge_coef[ \\t]*(?:<-|=)[ \\t]*[^()#;]*(?:[(][^()#;]*(?:[(][^()#;]*(?:[(][^()#;]*(?:[(][^()#;]*(?:[(][^()#;]*[)][^()#;]*)*[)][^()#;]*)*[)][^()#;]*)*[)][^()#;]*)*[)][^()#;]*)*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Spot on: adding lam times diag(p) to crossprod(Xs_tr) stabilizes the matrix and shrinks the twin sensors to matching positive weights.", "no": "Call solve(A, b) where A is crossprod(Xs_tr) plus lam times diag(p), and b is crossprod(Xs_tr, yc_tr)."}
::hint Build the padded matrix first inside solve(): crossprod(Xs_tr) + lam * diag(p).
::hint Pass crossprod(Xs_tr, yc_tr) as the second argument to solve().
::solution
```r
# Compute ridge slopes for lambda = 10 on the standardized training sensors
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
Xs_tr <- scale(X[1:42, ]); yc_tr <- y[1:42] - mean(y[1:42])
p <- ncol(Xs_tr); lam <- 10

ridge_coef <- as.numeric(solve(crossprod(Xs_tr) + lam * diag(p), crossprod(Xs_tr, yc_tr)))
round(ridge_coef[1:2], 2)
#> [1] 2.10 1.93
```

=== step === concept
## Lasso Regression: The L1 Penalty

Ridge stabilizes every slope, yet keeps all 14 sensors active. If the engineer wants to unplug redundant or weak sensors, compare how much penalty you save by trimming a slope by `0.10` when it is large versus when it is already near zero:

| Penalty type | Drop from `1.00` to `0.90` | Drop from `0.10` to `0.00` | Behavior near zero |
|---|---|---|---|
| Squared penalty: $\beta^2$ | `1.00 - 0.81 = 0.19` | `0.01 - 0.00 = 0.01` | Tiny, fades near zero |
| Absolute penalty: $\lvert \beta \rvert$ | `1.00 - 0.90 = 0.10` | `0.10 - 0.00 = 0.10` | Stays constant (10x stronger) |

Because the absolute-value pull never fades near zero, weak slopes snap **exactly to zero**, selecting a smaller set of sensors automatically.

**Lasso regression** (**L1 regularization**) swaps squared slopes $\beta_j^2$ for **absolute values** $\lvert \beta_j \rvert$ (and writes a $\frac{1}{2}$ in front of the squared error so each update step stays neat):

$$\min_{\beta} \frac{1}{2} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2 + \lambda \sum_{j=1}^{p} \lvert \beta_j \rvert$$

=== step === concept
## Circle vs Diamond: Why Lasso Hits Zero

<img src="www/lesson-diagrams/Paying-a-Penalty-to-Get-a-Better-Model/ridge-vs-lasso-geometry.svg" alt="Side-by-side comparison of ridge L2 circular budget touched away from the axes and lasso L1 diamond budget touched at its top corner where b1 equals zero" class="lesson-diagram">

Charging a penalty fee $\lambda$ is mathematically equivalent to capping total slope size inside a green budget shape. Each amber ellipse is a contour of equal training error (SSE) growing outward from the unpenalized OLS estimate until it first touches that budget.

In the diagram, `b1` and `b2` denote the two slopes $\beta_1$ and $\beta_2$. On the left, the ridge **circle** ($\beta_1^2 + \beta_2^2 \le \text{budget}$) is round and smooth everywhere, so the ellipse almost always meets it between the axes, leaving both slopes nonzero.

On the right, the lasso **diamond** ($\lvert \beta_1 \rvert + \lvert \beta_2 \rvert \le \text{budget}$) has sharp corners sitting directly on the axes, so the ellipse frequently touches a corner first, setting $\beta_1 = 0$ (`b1 = 0`).

=== step === quiz
## Check: Match Ridge and Lasso Concepts

::match {"gate":true, "prompt":"Match each description on the left to its regularization concept on the right.", "pairs":[["Shrinks twin slopes smoothly together","Ridge (L2)"],["Snaps weak slopes exactly to zero","Lasso (L1)"],["Sums squared slope sizes","L2 penalty"],["Sums absolute slope sizes","L1 penalty"]], "ok":"Clean match: L2 squares slopes for smooth sharing, while L1 uses absolute values to force exact zeros.", "no":"Look at which shape has sharp corners on the axes (L1 / lasso) versus a smooth circle (L2 / ridge)."}
::hint Both names match their penalty formulas: L2 uses squared slopes and L1 uses absolute values.

=== step === concept
## Soft-Thresholding: The One-Slope Lasso Move

Because the L1 diamond has sharp corners, lasso has no one-line matrix solver like `solve(...)`. Instead, we update one slope at a time using a tiny function called **soft-thresholding**.

Think of soft-thresholding with threshold `lam = 15` as pulling a raw score `z` (measuring how strongly one sensor aligns with the leftover error) straight toward zero by `15`, and stopping hard at `0`:

- `z = 40` shrinks to `25`.
- `z = -40` shrinks to `-25`.
- `z = 10` (smaller than `15`) lands cleanly at `0`.

In R, `sign(z)` gives `-1`, `0`, or `+1`, `abs(z)` removes the sign, and `pmax(..., 0)` clamps negative results up to `0`:

```r
# Soft-thresholding pulls scores toward zero and zeroes anything inside lam
soft_thresh <- function(z, lam) sign(z) * pmax(abs(z) - lam, 0)
soft_thresh(c(40, -40, 10, -12), lam = 15)
#> [1]  25 -25   0   0
```

Here `40` drops by `15` to `25`, `-40` moves toward zero to `-25`, `10` snaps to `0`, and `-12` also snaps to `0` because `|-12| <= 15`.

=== step === quiz
## Check: Soft-Thresholding Output

Predict what R prints when `-22` passes through soft-thresholding with `lam = 10`.

::predict {"correct":2, "gate":true, "code":"z <- -22; sign(z) * pmax(abs(z) - 10, 0)", "ok":"Correct: abs(-22) - 10 is 12, and sign(-22) restores the negative sign to give -12.", "no":"Compute abs(-22) - 10 first, clamp at 0 if negative, and then multiply by sign(-22)."}
- -32
- -12
- 0
::hint Pull -22 ten steps closer to zero along the number line.

=== step === concept
## Coordinate Descent: Lasso One Slope at a Time

**Coordinate descent** starts with every slope at zero (`b = 0`) and the residual equal to the centered outcome (`r = ym`), then cycles through one slope `j` at a time while holding the other 13 slopes fixed. Inside each turn, four short lines do the whole job:

1. Add `j`'s old effect back into `r` (so `r` holds what the other 13 sensors missed).
2. Score `j`'s alignment with `r` (`z <- sum(X[, j] * r)`).
3. Soft-threshold `z` with `lam` and divide by `ss[j]` (one-sensor OLS slope, shrunk first).
4. Subtract `j`'s updated effect from `r`.

For example, when `z = 40`, `lam = 15`, and `ss[j] = 41` (standardized `n - 1`), soft-thresholding turns `40` into `25`, giving a new slope of `25 / 41 = 0.61`.

```r
# Fit lasso via coordinate descent at lambda = 15 on the cold-storage data
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
X_tr <- X[1:42, ]; y_tr <- y[1:42]; X_te <- X[43:n, ]; y_te <- y[43:n]
mu_x <- colMeans(X_tr); sd_x <- apply(X_tr, 2, sd)
Xs_tr <- scale(X_tr, center = mu_x, scale = sd_x); Xs_te <- scale(X_te, center = mu_x, scale = sd_x)
yc_tr <- y_tr - mean(y_tr)
soft_thresh <- function(z, lam) sign(z) * pmax(abs(z) - lam, 0)
lasso_fit <- function(Xm, ym, lam, max_iter = 400) {
  pj <- ncol(Xm); b <- rep(0, pj); r <- ym; ss <- colSums(Xm^2)
  for (it in seq_len(max_iter)) {
    for (j in seq_len(pj)) {
      r <- r + Xm[, j] * b[j]; z <- sum(Xm[, j] * r)
      b[j] <- soft_thresh(z, lam) / ss[j]; r <- r - Xm[, j] * b[j]
    }
  }
  setNames(b, colnames(Xm))
}
b_l15 <- lasso_fit(Xs_tr, yc_tr, 15)
data.frame(active = sum(b_l15 != 0),
           test_rmse = round(sqrt(mean((y_te - (mean(y_tr) + Xs_te %*% b_l15))^2)), 2))
round(b_l15[c(1, 2, 3, 7, 13, 14)], 2)
#>   active test_rmse
#> 1      8      8.13
#>  zone_a_temp  zone_b_temp    roof_temp bay_air_temp     wind_mps     baro_hpa 
#>         0.00         0.00         8.95         7.95        -2.52         2.45 
```

In `sum(b_l15 != 0)`, R counts `TRUE` as `1` and `FALSE` as `0`, leaving `8` active sensors. Lasso zeroed 6 (including both twins) and kept `roof_temp` (`8.95`) for aisle heat, hitting `8.13 kWh` test RMSE.

Two pure-noise sensors (`wind_mps`, `baro_hpa`) still snuck through on 42 noisy days at `lambda = 15`: always pick `lambda` with cross-validation instead of guessing by eye.

=== step === tryit
## Practice: Code Soft-Thresholding

Now rebuild the `soft_thresh()` helper that runs inside `lasso_fit()` on every coordinate update. Complete it so it pulls every element of `z` toward zero by `lam` and sets values within `lam` of zero exactly to `0`.

```r
# Complete the soft-thresholding helper and apply it to z_vals
z_vals <- c(-25, -8, 0, 6, 30)
lam <- 10

soft_thresh <- function(z, lam) {
  ____
}
soft_thresh(z_vals, lam)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(soft_thresh)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*soft_thresh[ \\t]*(?:<-|=)[ \\t]*function\\s*[(]\\s*z\\s*,\\s*lam(?:\\s*=\\s*(?:[0-9]+(?:\\.[0-9]+)?|lam))?\\s*[)]\\s*(?:\\{[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?(?:return\\s*[(]\\s*(?:(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]|pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*<=?\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*[)]|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*>=?\\s*lam\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*,\\s*0(?:\\.0+)?\\s*[)]|ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)]|ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)])\\s*[)]|(?:(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]|pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*<=?\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*[)]|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*>=?\\s*lam\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*,\\s*0(?:\\.0+)?\\s*[)]|ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)]|ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)]))[ \\t]*(?:;[ \\t]*)?(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?\\}|(?:return\\s*[(]\\s*(?:(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]|pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*<=?\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*[)]|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*>=?\\s*lam\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*,\\s*0(?:\\.0+)?\\s*[)]|ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)]|ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)])\\s*[)]|(?:(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]|pmax\\s*[(]\\s*(?:abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?|0(?:\\.0+)?\\s*,\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam)\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*<=?\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*[)]|ifelse\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*>=?\\s*lam\\s*,\\s*(?:sign\\s*[(]\\s*z\\s*[)]\\s*\\*\\s*[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]|[(]\\s*abs\\s*[(]\\s*z\\s*[)]\\s*-\\s*lam\\s*[)]\\s*\\*\\s*sign\\s*[(]\\s*z\\s*[)])\\s*,\\s*0(?:\\.0+)?\\s*[)]|ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)]|ifelse\\s*[(]\\s*z\\s*<=?\\s*-\\s*lam\\s*,\\s*z\\s*\\+\\s*lam\\s*,\\s*ifelse\\s*[(]\\s*z\\s*>=?\\s*lam\\s*,\\s*z\\s*-\\s*lam\\s*,\\s*0(?:\\.0+)?\\s*[)]\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Great work: sign(z) preserves direction while pmax(abs(z) - lam, 0) pulls small entries to exactly zero.", "no": "Combine sign(z) for direction with pmax(abs(z) - lam, 0) to shrink magnitude and clamp at zero."}
::hint Start with the shrunk size: pmax(abs(z) - lam, 0).
::hint Multiply that clamped size by sign(z) so negative values stay negative.
::solution
```r
# Complete the soft-thresholding helper and apply it to z_vals
z_vals <- c(-25, -8, 0, 6, 30)
lam <- 10

soft_thresh <- function(z, lam) {
  sign(z) * pmax(abs(z) - lam, 0)
}
soft_thresh(z_vals, lam)
#> [1] -15   0   0   0  20
```

=== step === concept
## Watching the Whole Shrinkage Path

Plotting every slope across increasing values of $\lambda$ makes the difference between ridge and lasso unmistakable on our cold-storage sensors.

<img src="www/lesson-diagrams/Paying-a-Penalty-to-Get-a-Better-Model/ridge-vs-lasso-paths.svg" alt="Two-panel plot of exact ridge and lasso coefficient paths across increasing penalty lambda for all 14 cold-storage sensors" class="lesson-diagram">

On the left (ridge), `zone_a_temp` (green) and `zone_b_temp` (amber) stop fighting almost immediately, meet near `+2`, and glide smoothly toward zero without ever touching it. On the right (lasso), slopes hit the zero line one by one and stay **flat at zero**.

Notice the two horizontal axes use different scales: ridge penalizes squared slopes while lasso penalizes absolute slopes beside a `1/2` factor on SSE, so `lambda = 10` in ridge is not the same penalty strength as `lambda = 10` in lasso.

=== step === quiz
## Check: Reading the Shrinkage Paths

Select every statement that is **true** about the ridge and lasso paths from the previous step.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Correct: both shrink slopes as lambda rises, ridge shares credit smoothly without zeroing, and lasso snaps weak slopes to exact zero on its own penalty scale.", "no":"Check the horizontal axes of both panels: ridge and lasso use different penalty formulas, so identical lambda values mean different strengths."}
- As lambda rises, both ridge and lasso reduce slope sizes overall.
- In ridge, twin sensors split credit smoothly and stay nonzero.
- In lasso, a weak sensor reaches exact zero and stays flat at zero.
- A ridge lambda of 10 applies the exact same penalty strength as a lasso lambda of 10.
::hint Remember ridge sums squared slopes while lasso sums absolute slopes with a 1/2 factor on SSE.

=== step === widget
## How K-Fold Cross-Validation Picks Lambda

We never pick $\lambda$ using training error, because training error always prefers $\lambda = 0$ (ordinary least squares). And we must not peek at our final test set to tune $\lambda$, either.

Instead, **K-fold cross-validation** splits only the training days into `K` slices and lets each slice take one turn as the validation fold. Switch between 4, 5, and 10 folds below and step through them to watch how every observation (every warehouse day) is scored out-of-sample once.

::widget cv-folds {"k":5}

=== step === concept
## Standardize Inside Every Fold

There is one subtle leakage trap in penalized cross-validation. If you call `scale(X_tr)` *once* before splitting into folds, every validation fold leaks its own mean and SD into the training step.

Do the scaling inside the fold loop instead:

1. Split the 42 training days into 5 folds (`tr` holds 4 folds, `va` holds 1 fold).
2. Compute `mx <- colMeans(X_tr[tr, ])`, `sx <- apply(X_tr[tr, ], 2, sd)`, and `yb <- mean(y_tr[tr])` using **training rows only**.
3. Apply `mx`, `sx`, and `yb` to scale and score the held-out validation fold `va`.

=== step === quiz
## Check: Preventing Fold Leakage

Why do we compute column means and standard deviations inside each cross-validation fold instead of calling `scale(X_tr)` once before splitting?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes: scaling before splitting lets each validation fold influence the training mean and SD, leaking held-out information.", "no":"Think about what summary numbers scale(X_tr) reads when it runs on all 42 rows before the loop begins."}
- Calling scale(X_tr) once causes an R syntax error inside a for loop.
- Scaling once before splitting lets validation folds leak their mean and SD into training.
- Ridge regression requires negative predictor values in every validation fold.
::hint Ask yourself which rows contribute to the mean and SD if you standardize before holding out fold f.

=== step === concept
## Picking Ridge Lambda with 5-Fold CV in R

The loop below runs leak-free 5-fold cross-validation across 10 ridge penalties, picks the lowest CV error (`lambda = 5`), refits on all 42 training days, and checks the 200 unseen test days.

Here `sample(rep(1:k, length.out = nrow(X_tr)))` deals balanced fold labels `1` to `5` across 42 rows and shuffles them; each `mse_f[f]` stores one fold's **MSE (mean squared error)**.

```r
# Run leak-free 5-fold CV to choose ridge lambda on the 42 training days
set.seed(29); n <- 242
heat <- rnorm(n); door <- rnorm(n); humid <- rnorm(n)
X <- cbind(
  zone_a_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), zone_b_temp = 18 + 2.2 * heat + rnorm(n, 0, 0.14), roof_temp = 28 + 5.0 * heat + rnorm(n, 0, 0.5), shade_temp = 22 + 3.5 * heat + rnorm(n, 0, 0.4), evap_in_temp = -12 + 1.8 * heat + rnorm(n, 0, 0.35),
  door_open_sec = 420 + 110 * door + rnorm(n, 0, 14), bay_air_temp = 11 + 2.0 * door + 0.5 * heat + rnorm(n, 0, 0.3), pallet_moves = 95 + 22 * door + rnorm(n, 0, 5),
  rel_humidity = 64 + 9.0 * humid + rnorm(n, 0, 1.4), dew_point = 14 + 2.8 * humid + 0.6 * heat + rnorm(n, 0, 0.3), coil_frost_mm = 3.2 + 0.8 * humid + rnorm(n, 0, 0.2),
  fan_rpm = 1450 + 40 * heat + rnorm(n, 0, 16), wind_mps = 4.5 + rnorm(n, 0, 1.5), baro_hpa = 1013 + rnorm(n, 0, 6)
)
y <- 310 + 14 * heat + 10 * door + 6 * humid + rnorm(n, 0, 6.5)
X_tr <- X[1:42, ]; y_tr <- y[1:42]; X_te <- X[43:n, ]; y_te <- y[43:n]
ridge_fit <- function(Xm, ym, lam) as.numeric(solve(crossprod(Xm) + lam * diag(ncol(Xm)), crossprod(Xm, ym)))
set.seed(12); k <- 5; fold <- sample(rep(1:k, length.out = nrow(X_tr)))
r_grid <- c(0, 0.5, 1, 2, 5, 10, 20, 40, 80, 160)
cv_rmse <- sapply(r_grid, function(lam) {
  mse_f <- numeric(k)
  for (f in 1:k) {
    tr <- fold != f; va <- fold == f
    mx <- colMeans(X_tr[tr, ]); sx <- apply(X_tr[tr, ], 2, sd)
    Xt <- scale(X_tr[tr, ], center = mx, scale = sx); Xv <- scale(X_tr[va, ], center = mx, scale = sx)
    yb <- mean(y_tr[tr]); bf <- ridge_fit(Xt, y_tr[tr] - yb, lam)
    mse_f[f] <- mean((y_tr[va] - (yb + Xv %*% bf))^2)
  }
  sqrt(mean(mse_f))
})
data.frame(lambda = r_grid, cv_rmse = round(cv_rmse, 2))
best_lam <- r_grid[which.min(cv_rmse)]
mx_all <- colMeans(X_tr); sx_all <- apply(X_tr, 2, sd)
b_best <- ridge_fit(scale(X_tr, mx_all, sx_all), y_tr - mean(y_tr), best_lam)
c(best_lam = best_lam, test_rmse = round(sqrt(mean((y_te - (mean(y_tr) + scale(X_te, mx_all, sx_all) %*% b_best))^2)), 2))
#>    lambda cv_rmse
#> 1     0.0    8.86
#> 2     0.5    7.81
#> 3     1.0    7.55
#> 4     2.0    7.34
#> 5     5.0    7.16
#> 6    10.0    7.18
#> 7    20.0    7.49
#> 8    40.0    8.33
#> 9    80.0    9.93
#> 10  160.0   12.15
#>  best_lam test_rmse 
#>      5.00      8.09 
```

Validation error starts at `8.86 kWh` with no penalty (`lambda = 0`), drops to a minimum of `7.16 kWh` at `lambda = 5`, then climbs to `12.15 kWh` at `lambda = 160` as heavy shrinkage washes out real signal. Refitting on all 42 training days at `best_lam = 5` gives `8.09 kWh` test RMSE.

We take `sqrt(mean(mse_f))` because squared errors combine additively across folds before taking the square root, whereas square roots do not. Running the same loop with `lasso_fit()` over `0, 5, 15, 30, 50, 80, 120, 180, 260, 380` picks `lambda = 15` (`CV RMSE = 7.69 kWh`), which kept `8` active sensors and reached `8.13 kWh` test RMSE.

=== step === concept
## Reading the CV Error Curve

Plotting those 10 ridge CV scores reveals the classic U-shaped bias-variance curve.

<img src="www/lesson-diagrams/Paying-a-Penalty-to-Get-a-Better-Model/cv-lambda-curve.svg" alt="U-shaped 5-fold cross-validation RMSE curve for ridge regression falling from 8.86 at OLS to 7.16 at lambda equal to 5, then climbing to 12.15 at lambda equal to 160" class="lesson-diagram">

- Far left (`lambda = 0`): unpenalized OLS chases noise (`8.86 kWh`, high variance).
- Bottom (`lambda = 5`): the sweet spot balances stability and signal (`7.16 kWh`).
- Far right (`lambda = 160`): over-shrunk slopes ignore real heat, door load, and humidity (`12.15 kWh`, high bias).

In everyday production projects, `glmnet::cv.glmnet()` wraps this same standardization, coordinate-descent path, and K-fold cross-validation into one fast call.

=== step === quiz
## Check: Order the Leak-Free CV Workflow

::reorder {"gate":true, "prompt":"Drag the five steps into the right order for leak-free penalized cross-validation.", "ok":"Exact order: standardize inside each fold loop, score every lambda, and refit once on all training days using the winner.", "no":"Remember to split into folds before scaling, and only refit on all training days after CV picks the winning lambda."}
- Split the training days into K folds.
- Standardize predictors using only the K minus 1 training folds.
- Fit ridge or lasso at each candidate lambda on those training folds.
- Predict the held-out fold and average validation error across folds.
- Refit on all training days using the lambda with the lowest CV error.
::hint Standardizing happens inside each fold, strictly after splitting and strictly before fitting.

=== step === quiz
## Check: Read the Ridge CV Sweet Spot

Our 5-fold ridge CV scores gave `8.86 kWh` at `lambda = 0`, `7.16 kWh` at `lambda = 5`, `7.18 kWh` at `lambda = 10`, and `7.49 kWh` at `lambda = 20`.

::slider-guess {"gate":true, "min":6, "max":10, "step":0.01, "start":8.5, "answer":7.16, "tol":0.25, "label":"Slide to the lowest 5-fold CV RMSE achieved by ridge:", "unit":" kWh", "ok":"Yes: lambda = 5 sits at the bottom of the U-curve with a 5-fold CV RMSE of 7.16 kWh.", "no":"Look at the lowest number among the four candidate scores listed above."}
::hint Compare 8.86, 7.16, 7.18, and 7.49 kWh to find the bottom of the U-curve.

=== step === concept
## Ridge vs Lasso in Practice

Both methods beat OLS (`10.03 kWh` test error) on the 42-day cold-storage dataset by nearly `2 kWh`:

| Method | Penalty | Twin sensors | Weak sensors | Active sensors | Test RMSE (kWh) |
|---|---|---|---|---|---|
| OLS ($\lambda = 0$) | None | Wild (`+16.6`, `-24.9`) | Kept noisy | 14 of 14 | `10.03` |
| Ridge ($\lambda = 5$) | $\lambda \sum \beta_j^2$ (L2) | Shared (`+2.24`, `+1.84`) | Shrunk, nonzero | 14 of 14 | `8.09` |
| Lasso ($\lambda = 15$) | $\lambda \sum \lvert \beta_j \rvert$ (L1) | Zeroed both, kept `roof_temp` | Often zeroed (some noise can survive at a moderate lambda, like wind/baro at 15) | 8 of 14 | `8.13` |

Pick **ridge** when correlated predictors share real signal and you want the steadiest predictions. Pick **lasso** when you expect only a subset of predictors to matter and want a leaner, simpler model. Next in Lesson 5, you will measure optimism across your full modeling workflow using the bootstrap.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hoerl, A. E., and Kennard, R. W. (1970). [Ridge Regression: Biased Estimation for Nonorthogonal Problems](https://doi.org/10.1080/00401706.1970.10488634). *Technometrics*, 12(1), 55-67.
- Tibshirani, R. (1996). [Regression Shrinkage and Selection via the Lasso](https://doi.org/10.1111/j.2517-6161.1996.tb02080.x). *Journal of the Royal Statistical Society: Series B*, 58(1), 267-288.
- James, G., Witten, D., Hastie, T., and Tibshirani, R. (2021). [An Introduction to Statistical Learning (2nd ed.), Chapter 6](https://www.statlearning.com/). Springer.
- Friedman, J., Hastie, T., and Tibshirani, R. (2010). [Regularization Paths for Generalized Linear Models via Coordinate Descent](https://doi.org/10.18637/jss.v033.i01). *Journal of Statistical Software*, 33(1), 1-22.

=== step === complete
## Lesson Complete

You saw why correlated sensors make ordinary least squares throw wild, cancelling slopes that fail on unseen days, and why standardizing with `scale()` inside each fold keeps the penalty fair and leak-free. You also built closed-form ridge regression and soft-thresholding coordinate descent for lasso in base R, using 5-fold cross-validation to pick `lambda` along the bias-variance U-curve.

Ridge keeps correlated sensors sharing credit smoothly; lasso uses sharp L1 corners to snap weak slopes straight to zero.
