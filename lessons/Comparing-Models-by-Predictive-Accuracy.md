---
title: "Bayesian Data Analysis Lesson 6: Bayesian Model Comparison (LOO and WAIC)"
description: "Compare Bayesian models by out-of-sample predictive accuracy using lppd, WAIC, exact and importance-sampled LOO, Pareto k diagnostics, and paired elpd_diff standard errors."
slug: "Comparing-Models-by-Predictive-Accuracy"
post_type: "LESSON"
curriculum_id: "4.110.6"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "6"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Checking-a-Bayesian-Model-Before-and-After"
course_next: "Priors-That-Regularize-Without-Dictating"
catalog_blurb: "Compare Bayesian models fairly with LOO, WAIC, and paired standard errors."
target_minutes: "13"
---

=== step === cover
## Bayesian Model Comparison (LOO and WAIC)

<img src="www/lesson-scenes/Comparing-Models-by-Predictive-Accuracy.webp" alt="A slate and tan balance scale tilting down on the right, contrasting one clean emerald solar panel against a tangled bundle of four extra weather sensors" class="lesson-scene-img">

Maya manages a shared solar-battery microgrid serving 40 neighborhood homes. Each evening, she predicts tomorrow's battery charge in kilowatt-hours so residents know when to charge electric cars overnight.

She starts with a simple Bayesian model using only daily sunlight hours. Then she builds a bigger model that also adds four extra weather feeds: wind speed, air pressure, humidity, and air quality.

On her 24 recorded days, the bigger model hugs the past numbers more tightly and earns a better fit score. Yet when she tests both models on fresh future days, the bigger model makes worse forecasts than sunlight alone.

How can you measure how well a Bayesian model will predict new data, and tell a helpful predictor apart from noise, using only the data you already have?

=== step === concept
## Four Competing Microgrid Models

Maya compares four nested Bayesian linear models trained on the same `n = 24` past days. Every model predicts daily battery charge (`kwh`), and only sunlight hours (`sun`) actually drive the battery.

| Model | Predictors included | Role in Maya's comparison |
|---|---|---|
| `M0` | Intercept only | Baseline guessing the average day |
| `M1` | `sun` | True signal only |
| `M2` | `sun`, `wind` | Real signal plus 1 noise column |
| `M3` | `sun`, `wind`, `pressure`, `humidity`, `aqi` | Real signal plus 4 noise columns |

<img src="www/lesson-diagrams/Comparing-Models-by-Predictive-Accuracy/insample-vs-oos.svg" alt="Conceptual chart across M0 through M3 showing past-day fit climbing monotonically while new-day accuracy peaks at M1 and drops for M2 and M3" class="lesson-diagram">

Why does the dashed amber curve keep climbing while the solid emerald curve bends down? Extra noise columns let a model bend toward random quirks in today's 24 rows, which hurts tomorrow's forecast.

=== step === concept
## From One Prediction to a Log-Score

To draw the curves above, we need a score for how much probability density a model puts on each observed day.

Before scoring all 24 days, look at a tiny example with 2 days (Day A and Day B) and 2 posterior draws of the log-likelihood, $\log p(y_i \mid \theta^s)$, computed with `dnorm(..., log = TRUE)`.

Here $y_i$ is day $i$'s observed battery charge, and the superscript $s$ in $\theta^s$ indexes which posterior draw we are using (it is not an exponent).

| Observation | Draw 1 log-density | Draw 2 log-density |
|---|---|---|
| Day A | `-1.0` | `-3.0` |
| Day B | `-2.0` | `-2.0` |

Higher (less negative) log-density means the model assigned higher probability to what actually happened.

To score Day A across both posterior draws, average the **probabilities** first, then take the log, because the posterior predictive density averages likelihoods across parameter draws first, and only then takes the log of that mixture prediction:

1. Convert Day A's log-densities back to probabilities: $\exp(-1.0) = 0.3679$ and $\exp(-3.0) = 0.0498$.
2. Average them: $(0.3679 + 0.0498) / 2 = 0.2088$.
3. Take the log: $\log(0.2088) = -1.5662$ (unrounded).

Notice that averaging the logs directly would give $(-1.0 + -3.0) / 2 = -2.0$, which misses how much credit Draw 1 deserves. Day B has identical draws, so its score is $-2.0$.

=== step === concept
## Defining In-Sample lppd

::prose-only defines the lppd formula directly from the previous step's two-day table

Combining our 2 days gives a concrete total score of $-1.5662 + (-2.0) = -3.5662$.

In Bayesian model comparison, that sum of pointwise log predictive scores is the **log pointwise predictive density** (`lppd`). Formally, for $n$ observations and $S$ posterior draws:

$$\text{lppd} = \sum_{i=1}^{n} \log \left( \frac{1}{S} \sum_{s=1}^{S} p(y_i \mid \theta^s) \right)$$

For each day $i$, the inner fraction averages the likelihood $p(y_i \mid \theta^s)$ over all $S$ draws; the outer $\log$ turns that average probability into a log-score, and the outer sum adds all $n$ days together.

=== step === quiz
## Quick Check: Averaging Probabilities vs Logs

Suppose a single day has two posterior draw log-densities equal to `-1.0` and `-5.0`. Without using a calculator, how does the correct pointwise `lppd` contribution compare with their simple average `-3.0`?

::predict {"correct":1, "gate":true, "code":"log(mean(exp(c(-1.0, -5.0))))", "ok":"Right! Exponentiating gives much more weight to the higher-probability draw (-1.0), so the log of the average probability sits above -3.0.", "no":"Think about exp(-1.0) versus exp(-5.0). One probability is over 50 times larger than the other, so averaging probabilities pulls the result closer to -1.0."}
- Higher (less negative) than -3.0
- Exactly equal to -3.0
- Lower (more negative) than -3.0
::hint Convert each log-density to a probability before averaging: exp(-1.0) is about 0.368, while exp(-5.0) is about 0.007.
::hint Taking the log of that average probability keeps the answer above the midpoint of the logs (-3.0), closer to -1.0.

=== step === concept
## Numerical Stability with the Max-Shift Trick

Now that we need `log(mean(exp(x)))`, watch out for one coding trap on real data: single log-densities below roughly `-745` underflow to `0`. Because `exp(-800)` rounds to `0` in floating-point arithmetic, `log(0)` returns `-Inf`.

The fix shifts every entry by the largest value $m = \max(x)$ before exponentiating, then adds $m$ back:

$$\text{log\_sum\_exp}(x) = m + \log \left( \sum_{s=1}^{S} \exp(x_s - m) \right)$$

Factoring $\exp(m)$ out of the sum explains why: $\log\!\bigl(\exp(m) \sum_{s=1}^{S} \exp(x_s - m)\bigr) = m + \log\!\bigl(\sum_{s=1}^{S} \exp(x_s - m)\bigr)$, so at least one shifted term is $\exp(0) = 1$ and never underflows to zero. Dividing that sum by $S$ becomes subtracting $\log(S)$ on the log scale, which turns the sum into a mean (`log_mean_exp`).

On Day A (`c(-1.0, -3.0)`), $m = -1.0$, so the shifted inputs are `c(0, -2.0)`.

```r
# Compare naive log-mean-exp against the max-shifted version
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}
day_a <- c(-1.0, -3.0)
huge_neg <- c(-800, -802)
c(day_a_naive = log(mean(exp(day_a))),
  day_a_safe  = log_mean_exp(day_a),
  huge_naive  = log(mean(exp(huge_neg))),
  huge_safe   = log_mean_exp(huge_neg))
#> day_a_naive  day_a_safe  huge_naive   huge_safe 
#>   -1.566219   -1.566219        -Inf -800.566219
```

Both versions agree on Day A (`-1.5662`). On `c(-800, -802)`, the naive call collapses to `-Inf`, while `log_mean_exp()` preserves the exact value `-800.5662`.

=== step === concept
## Maya's 24-Day Microgrid Dataset

Before fitting any model, we simulate Maya's `n = 24` recorded days. Only daily sunlight hours (`sun`) actually generate battery charge (`kwh`), using an intercept of `8`, a slope of `3.1`, and random noise with standard deviation `2.6`. The other four weather feeds (`wind`, `pressure`, `humidity`, and `aqi`, the air quality index) are pure noise.

```r
# Simulate Maya's 24 microgrid days and preview 3 rows
set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)
head(data.frame(sun, wind, kwh), 3)
#>   sun wind  kwh
#> 1 9.4 21.8 40.0
#> 2 5.0  5.2 19.5
#> 3 2.9 15.3 15.9
```

In those first three rows, battery charge rises sharply with sunlight (`40.0` kWh on the `9.4`-hour day versus `15.9` kWh on the `2.9`-hour day), even as `wind` swings widely.

When we pass a design matrix such as `cbind(1, sun)` for `M1`, that leading `1` is the intercept column, letting the model estimate a baseline charge even when `sun` is zero.

=== step === concept
## Our Pre-Built Log-Likelihood Helper: fit_ll()

Every metric ahead starts from one `S` by `n` matrix `ll`, where row `s` is one posterior draw and column `i` is one observation.

Treat `fit_ll()` as a reusable helper that draws `S = 1000` posterior parameters under a vague prior on intercept and slopes (with a weakly informative Inverse-Gamma prior on $\sigma^2$) and returns the `S`-by-`n` matrix `ll`; you do not need to memorize its conjugate algebra.

Here are the base R matrix helpers `fit_ll()` uses:

| Function | What it does |
|---|---|
| `crossprod(X)` / `crossprod(X, y)` | Computes $X^\top X$ or $X^\top y$ efficiently |
| `solve(A)` | Inverts matrix `A` to get posterior covariance `Vn` |
| `chol(Vn)` | Cholesky factor used to draw correlated slope vectors |
| `rgamma(S, shape, rate)` | Draws precision $\frac{1}{\sigma^2}$ from the Gamma posterior |
| `tcrossprod(beta, X)` | Computes predicted means $\mu_{s,i} = \beta_s^\top x_i$ for all draws and rows |

Two base R recycling details explain the last lines of `fit_ll()`:

- In `(Z %*% R) * sigma` (where `p = ncol(X)`, `R = chol(Vn)`, and `Z` holds `S` by `p` standard normal draws), the length-`S` vector `sigma` broadcasts down each column of the `S`-by-`p` matrix, scaling every draw by its own noise level.
- Inside `dnorm(...)`, `as.vector(mu)` flattens the matrix column by column (all `S` draws for day 1, then all `S` draws for day 2, and so on). That is why `rep(y_test, each = S)` pairs with `as.vector(mu)` and `rep(sigma, times = length(y_test))`.

```r
# Simulate Maya's 24 microgrid days and build M1's log-likelihood matrix
set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

fit_ll <- function(X, y, S = 1000, seed = 101, X_test = X, y_test = y) {
  set.seed(seed)
  n_fit <- nrow(X)
  p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X_test)
  matrix(
    dnorm(rep(y_test, each = S),
          mean = as.vector(mu),
          sd = rep(sigma, times = length(y_test)),
          log = TRUE),
    nrow = S
  )
}

ll_m1 <- fit_ll(cbind(1, sun), kwh, S = 1000, seed = 200)
dim(ll_m1)
#> [1] 1000   24
```

`dim(ll_m1)` confirms `1000` posterior draws across `24` days. Every column is one day's posterior distribution of log-likelihood values, ready for `apply(ll_m1, 2, ...)` (where `2` applies a function column by column).

=== step === quiz
## Quick Check: Reading the ll_m1 Matrix

`dim(ll_m1)` returned `1000 24`. What do the `1000` rows and `24` columns represent?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Each row is one posterior parameter draw (s = 1 to 1000), and each column is one observed day (i = 1 to 24), so apply(ll_m1, 2, ...) summarizes each day across draws.", "no":"Look at how fit_ll() sets nrow = S when returning the matrix: S = 1000 posterior draws become rows, and the n = 24 observed days become columns."}
- 24 posterior parameter draws across 1,000 observed days
- 1,000 posterior parameter draws across 24 observed days
- 1,000 predictors fitted across 24 simulated weather feeds
::hint R reports matrix dimensions as rows first, then columns.
::hint In fit_ll(), we passed S = 1000 draws and kwh with length n = 24 days, and set nrow = S on the output matrix.

=== step === concept
## Scoring Maya's Four Models In-Sample vs Future Days

Now we compute in-sample `lppd` on the 24 past days and compare it against predictive log-density on `200` brand-new future days, where `24 * mean(...)` scales the 200-day average back to a 24-day total so both columns share one scale.

```r
# Compare in-sample lppd (24 days) with future accuracy (200 new days scaled to 24)
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101, X_test = X, y_test = y) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X_test)
  matrix(dnorm(rep(y_test, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = length(y_test)), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
n_new <- 200
sun_new <- runif(n_new, 2.0, 9.5)
wind_new <- runif(n_new, 4, 22)
pressure_new <- rnorm(n_new, 1013, 6)
humidity_new <- rnorm(n_new, 55, 12)
aqi_new <- rnorm(n_new, 42, 10)
kwh_new <- 8 + 3.1 * sun_new + rnorm(n_new, 0, 2.6)

train_X <- list(
  M0 = matrix(1, n, 1),
  M1 = cbind(1, sun),
  M2 = cbind(1, sun, wind),
  M3 = cbind(1, sun, wind, pressure, humidity, aqi)
)
test_X <- list(
  M0 = matrix(1, n_new, 1),
  M1 = cbind(1, sun_new),
  M2 = cbind(1, sun_new, wind_new),
  M3 = cbind(1, sun_new, wind_new, pressure_new, humidity_new, aqi_new)
)
seeds <- c(M0 = 100, M1 = 200, M2 = 300, M3 = 400)

out <- data.frame(model = names(train_X), lppd_in = NA, future_24d = NA)
for (k in seq_along(train_X)) {
  nm <- names(train_X)[k]
  ll_in <- fit_ll(train_X[[nm]], kwh, seed = seeds[[nm]])
  ll_te <- fit_ll(train_X[[nm]], kwh, seed = seeds[[nm]],
                  X_test = test_X[[nm]], y_test = kwh_new)
  out$lppd_in[k] <- round(sum(apply(ll_in, 2, log_mean_exp)), 2)
  out$future_24d[k] <- round(24 * mean(apply(ll_te, 2, log_mean_exp)), 2)
}
out
#>   model lppd_in future_24d
#> 1    M0  -83.55     -81.90
#> 2    M1  -54.20     -57.50
#> 3    M2  -53.93     -57.51
#> 4    M3  -53.35     -58.66
```

Look closely at the two columns:

- **In-sample** `lppd_in` **climbs every single time:** `-83.55` to `-54.20` to `-53.93` to `-53.35`. Adding pure noise columns makes `M3` look like the winner on the 24 past days.
- **Future score** `future_24d` **peaks at** `M1`: `-57.50` beats `M0` (`-81.90`) hugely, edges `M2` (`-57.51`), and beats `M3` (`-58.66`) by over a full log-unit.

Notice that `M0`'s `future_24d` (`-81.90`) edged slightly above `lppd_in` (`-83.55`) simply due to finite-sample luck: the 200 simulated future days happened to be slightly easier for `M0`, unlike `M1` through `M3`.

Evaluating a model on the same data that trained it creates an optimistic bias that grows with every extra parameter.

=== step === quiz
## Quick Check: Why In-Sample Scores Mislead

In Maya's table, `M3` scored higher on `lppd_in` (`-53.35`) than `M1` (`-54.20`), yet worse on fresh future days (`-58.66` vs `-57.50`). Why?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The extra weather columns give the model extra freedom to chase random noise in the 24 recorded days, raising in-sample lppd while hurting out-of-sample forecasts.", "no":"Look at which columns M3 added: wind, pressure, humidity, and air quality were pure noise. Extra parameters always help absorb quirks in the training sample, not improve future predictions."}
- `M3` has fewer posterior draws than `M1`, so its noise cancels out
- Extra noise columns let `M3` fit random quirks in the 24 training days, inflating `lppd_in` without helping new days
- `log_mean_exp()` only works correctly for single-predictor models
::hint All four models used the exact same `S = 1000` draws and the exact same `log_mean_exp()` helper.
::hint Ask what extra slopes can always do on the very rows used to estimate them.

=== step === concept
## True Out-of-Sample Accuracy: Exact LOO

In real work, Maya does not have 200 extra days waiting in a drawer. To estimate out-of-sample accuracy using only her 24 recorded days, she uses **exact leave-one-out cross-validation** (`elpd_loo`):

For each day $i = 1, \dots, 24$, drop day $i$, refit the model on the remaining 23 days, and compute `log_mean_exp` on the held-out day $i$. Summing those 24 honest out-of-sample scores gives the **expected log pointwise predictive density** (`elpd_loo`), where "expected" means the expected score on unseen future data.

```r
# Exact leave-one-out cross-validation (refit n = 24 times per model)
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101, X_test = X, y_test = y) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X_test)
  matrix(dnorm(rep(y_test, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = length(y_test)), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
models <- list(
  M0 = matrix(1, n, 1),
  M1 = cbind(1, sun),
  M2 = cbind(1, sun, wind),
  M3 = cbind(1, sun, wind, pressure, humidity, aqi)
)
seeds <- c(M0 = 100, M1 = 200, M2 = 300, M3 = 400)

exact_loo <- numeric(length(models))
names(exact_loo) <- names(models)
for (k in seq_along(models)) {
  X <- models[[k]]
  sb <- seeds[[k]]
  elpd_i <- numeric(n)
  for (i in seq_len(n)) {
    ll_i <- fit_ll(X[-i, , drop = FALSE], kwh[-i], seed = sb + i,
                   X_test = X[i, , drop = FALSE], y_test = kwh[i])
    elpd_i[i] <- log_mean_exp(ll_i[, 1])
  }
  exact_loo[k] <- round(sum(elpd_i), 2)
}
exact_loo
#>     M0     M1     M2     M3 
#> -85.18 -56.74 -58.03 -60.94
```

Now the ranking flips to match reality. `M1` (`-56.74`) clearly beats `M0` (`-85.18`), beats `M2` (`-58.03`), and beats `M3` (`-60.94`). (Notice `drop = FALSE` keeps single rows and single columns as matrices inside the loop.)

=== step === quiz
## Order the Exact LOO Steps

Put the four steps of exact leave-one-out cross-validation in the order they run.

::reorder {"gate":true, "prompt":"Arrange the exact LOO workflow from start to finish.", "ok":"Clean sequence! Hold out one row, refit on the rest, score that held-out row, and sum across all n rows.", "no":"Start by removing observation i so it cannot leak into the fit, then refit, score observation i, and finally sum all n scores."}
- Drop observation i from the dataset to create a training set of n - 1 rows
- Fit the Bayesian model on the n - 1 remaining rows to get posterior draws
- Compute log_mean_exp of observation i's log-likelihood under those draws
- Repeat for every row i = 1..n and sum the n held-out scores
::hint You cannot score the held-out row honestly until the model has been fit without it.
::hint Summing across all n observations comes last, after every row has served once as the holdout.

=== step === concept
## Estimating the Overfitting Penalty with p_waic

Exact LOO is honest, but refitting a slow Bayesian model `n` times (say, 1,000 full model fits) takes far too long. Can we estimate the overfitting gap (`lppd - elpd_loo`) from a **single** fit?

Look at how much each observation's log-likelihood bounces around across posterior draws:

- **Stable point:** `c(-2.0, -2.1, -1.9)` has variance `0.01`. Moving the posterior parameters barely changes how well the model fits this day, so it contributes almost zero overfitting.
- **Sensitive point:** `c(-0.5, -2.5, -4.5)` has variance `4.00`. This day pulls the fit strongly toward itself, so removing it shifts the posterior noticeably.

Summing the posterior variance across all `n` columns defines the **effective number of parameters** (`p_waic`):

$$p_{\text{waic}} = \sum_{i=1}^{n} \operatorname{Var}_{s}\!\bigl(\log p(y_i \mid \theta^s)\bigr)$$

Compare Maya's actual overfitting gaps (`lppd - exact_loo`) against `p_waic` (computed next): `M0 = 1.63` vs `1.68`, `M1 = 2.54` vs `2.45`, `M2 = 4.10` vs `4.19`, and `M3 = 7.59` vs `6.71`. Subtracting 1 times that posterior variance closely matches the gap and tracks each model's parameter count.

Subtracting that penalty from in-sample `lppd` gives **WAIC** (the Widely Applicable / Watanabe-Akaike Information Criterion) on the `elpd` scale:

$$\text{elpd}_{\text{waic}} = \text{lppd} - p_{\text{waic}}$$

You will sometimes see $\text{WAIC} = -2 \times \text{elpd}_{\text{waic}}$ on the deviance scale (`-2 * elpd_waic`, which flips signs so lower is better, matching AIC). Staying on the `elpd` scale keeps WAIC directly comparable to `elpd_loo` (higher is better).

=== step === concept
## Computing WAIC in One Fit

Here we compute `lppd`, `p_waic`, and `elpd_waic` in one pass from the existing `S` by `n` matrix `ll`, and compare them against exact LOO from earlier (`-85.18`, `-56.74`, `-58.03`, `-60.94`).

```r
# Compute lppd, p_waic, and elpd_waic for M0 through M3 in a single fit each
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X)
  matrix(dnorm(rep(y, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = n_fit), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
models <- list(
  M0 = matrix(1, n, 1),
  M1 = cbind(1, sun),
  M2 = cbind(1, sun, wind),
  M3 = cbind(1, sun, wind, pressure, humidity, aqi)
)
seeds <- c(M0 = 100, M1 = 200, M2 = 300, M3 = 400)

waic_tbl <- data.frame(model = names(models), lppd = NA, p_waic = NA, elpd_waic = NA)
for (k in seq_along(models)) {
  ll <- fit_ll(models[[k]], kwh, seed = seeds[[k]])
  lppd_val <- sum(apply(ll, 2, log_mean_exp))
  pw_val <- sum(apply(ll, 2, var))
  waic_tbl$lppd[k] <- round(lppd_val, 2)
  waic_tbl$p_waic[k] <- round(pw_val, 2)
  waic_tbl$elpd_waic[k] <- round(lppd_val - pw_val, 2)
}
waic_tbl
#>   model   lppd p_waic elpd_waic
#> 1    M0 -83.55   1.68    -85.23
#> 2    M1 -54.20   2.45    -56.66
#> 3    M2 -53.93   4.19    -58.13
#> 4    M3 -53.35   6.71    -60.06
```

Read those numbers line by line:

- `p_waic` **tracks the actual parameter counts** (intercept + slopes + $\sigma$: `2`, `3`, `4`, `7`): `1.68`, `2.45`, `4.19`, `6.71`.
- `elpd_waic` **closely matches exact LOO** on `M0` (`-85.23` vs `-85.18`), `M1` (`-56.66` vs `-56.74`), and `M2` (`-58.13` vs `-58.03`).
- On `M3`, `elpd_waic` (`-60.06`) is `0.88` less negative (smaller penalty) than exact LOO (`-60.94`) because `p_waic` uses the full-data posterior variance rather than refitting without each row, which can under-penalize when a model has many predictors relative to `n`.

=== step === tryit
## Practice: Compute WAIC from a Matrix of Draws

Complete the three blanks below to compute `lppd_demo`, `p_waic_demo`, and `elpd_waic_demo` for a `4`-draw by `3`-observation matrix `ll_demo`. Use `apply(..., 2, ...)` with `log_mean_exp` and `var`, then `sum()` each vector.

```r
# Compute lppd, p_waic, and elpd_waic for a 4-draw by 3-observation matrix
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

ll_demo <- matrix(
  c(-1.2, -1.5, -1.1, -1.4,
    -2.0, -2.4, -1.8, -2.2,
    -0.8, -2.8, -1.6, -2.4),
  nrow = 4, ncol = 3
)

lppd_demo <- ____
p_waic_demo <- ____
elpd_waic_demo <- ____
c(lppd = lppd_demo, p_waic = p_waic_demo, elpd_waic = elpd_waic_demo)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(lppd_demo|p_waic_demo|elpd_waic_demo)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:elpd_waic_demo[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blppd_demo\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lppd_demo[ \\t]*(?:<-|=)(?![=])|elpd_waic_demo[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_waic_demo\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_waic_demo[ \\t]*(?:<-|=)(?![=])))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lppd_demo[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(]\\s*(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?log_mean_exp\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?log_mean_exp\\s*[)])\\s*[)]|(?:(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?log_mean_exp\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)lppd_demo[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(]\\s*\\2\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_waic_demo[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(]\\s*(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?(?:stats::)?var\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?(?:stats::)?var\\s*[)])\\s*[)]|(?:(?:base::)?apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?ll_demo[ \\t]*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?2(?:L)?[ \\t]*,\\s*(?:FUN[ \\t]*=[ \\t]*)?(?:stats::)?var\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)p_waic_demo[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(]\\s*\\3\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*elpd_waic_demo[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:lppd_demo\\s*-\\s*p_waic_demo)\\s*[)]|(?:lppd_demo\\s*-\\s*p_waic_demo))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on! You computed lppd (-4.969), p_waic (0.887), and elpd_waic (-5.855) directly from the log-likelihood matrix.", "no":"Check three things: apply over columns with MARGIN = 2, use log_mean_exp for lppd_demo and var for p_waic_demo, then subtract p_waic_demo from lppd_demo."}
::hint Remember margin 2 runs a function down each column (one observation per column), whereas margin 1 runs across rows.
::hint Wrap each apply() call in sum(), then compute lppd_demo minus p_waic_demo.
::solution
```r
# Compute lppd, p_waic, and elpd_waic for a 4-draw by 3-observation matrix
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

ll_demo <- matrix(
  c(-1.2, -1.5, -1.1, -1.4,
    -2.0, -2.4, -1.8, -2.2,
    -0.8, -2.8, -1.6, -2.4),
  nrow = 4, ncol = 3
)

lppd_demo <- sum(apply(ll_demo, 2, log_mean_exp))
p_waic_demo <- sum(apply(ll_demo, 2, var))
elpd_waic_demo <- lppd_demo - p_waic_demo
c(lppd = lppd_demo, p_waic = p_waic_demo, elpd_waic = elpd_waic_demo)
#>       lppd     p_waic  elpd_waic 
#> -4.9686846  0.8866667 -5.8553513 
```

=== step === concept
## Skipping Refits with Importance Sampling

Can we approximate exact LOO itself from a single fit? Yes, by **reweighting** the existing posterior draws instead of refitting `n` times.

Suppose observation `i` has likelihood $p(y_i \mid \theta^s)$ equal to `0.50`, `0.25`, and `0.10` across three draws. By Bayes' rule, dividing the full posterior by $p(y_i \mid \theta^s)$ removes day `i`'s factor, so draws that gave it a lower likelihood become *more* plausible in the leave-one-out posterior:

| Draw | $p(y_i \mid \theta^s)$ | Raw weight $\frac{1}{p(y_i \mid \theta^s)}$ | Normalized weight $w_s$ |
|---|---|---|---|
| 1 | `0.50` | `2` | `0.125` |
| 2 | `0.25` | `4` | `0.250` |
| 3 | `0.10` | `10` | `0.625` |

Normalized weights divide by `2 + 4 + 10 = 16`, so the weighted average likelihood is `0.125 * 0.50 + 0.250 * 0.25 + 0.625 * 0.10 = 3 / 16 = 0.1875` (because each $(1 / p) \cdot p = 1$, leaving the reciprocal of the average raw weight `(2 + 4 + 10) / 3 = 16 / 3`).

Taking the **log** of that weighted average gives `log(3 / 16) = -log(16 / 3) = -1.674`.

Working on the log scale, each draw's raw log weight is `-ll[, i]`, so the log of that weighted average simplifies to `-log_mean_exp(-ll[, i])`, known as raw **importance-sampled LOO** (`IS-LOO`).

```r
# Compute raw importance-sampled LOO from a single fit per model
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X)
  matrix(dnorm(rep(y, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = n_fit), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
models <- list(
  M0 = matrix(1, n, 1),
  M1 = cbind(1, sun),
  M2 = cbind(1, sun, wind),
  M3 = cbind(1, sun, wind, pressure, humidity, aqi)
)
seeds <- c(M0 = 100, M1 = 200, M2 = 300, M3 = 400)

is_loo <- sapply(seq_along(models), function(k) {
  ll <- fit_ll(models[[k]], kwh, seed = seeds[[k]])
  round(sum(apply(ll, 2, function(col) -log_mean_exp(-col))), 2)
})
names(is_loo) <- names(models)
is_loo
#>     M0     M1     M2     M3 
#> -85.25 -56.69 -58.35 -60.35
```

Compare against exact LOO (`-85.18`, `-56.74`, `-58.03`, `-60.94`): raw IS-LOO lands within `0.05` to `0.59` log-units across all four models without running a single leave-one-out refit.

=== step === quiz
## Match Each Quantity to Its Job

Connect each Bayesian model-comparison quantity to what it measures.

::match {"gate":true, "prompt":"Match each term to its plain-language role.", "pairs":[["lppd","In-sample predictive log-score before any penalty"],["p_waic","Effective flexibility estimated from posterior log-likelihood variance"],["elpd_waic","One-fit predictive estimate equal to lppd minus p_waic"],["1 / p(y_i | theta_s)","Importance weight for leave-one-out reweighting"]],"ok":"All four match! Together they turn a single S by n matrix into an honest out-of-sample estimate.","no":"Separate the three WAIC pieces (raw score, penalty, difference) from the draw weight used to imitate dropping row i."}
::hint Start with the raw in-sample score and the variance penalty, then match the difference between them.
::hint Reweighting boosts draws that predicted observation i poorly, using the reciprocal of its likelihood.

=== step === concept
## When One Day Breaks the Weights

Raw importance sampling works quietly until one unusual observation surprises the model. Imagine Maya's brightest sunny day (Day 23, `sun = 9.5` hours) suffers a partial inverter outage, dropping battery charge from `40.0` down to `22.0` kWh.

Leaving Day 23 out shifts the fit hard, so a handful of extreme draws grab almost all the weight. We measure that collapse with the **effective sample size**, $\text{ESS} = 1 / \sum_{s=1}^{S} w_s^2$ (out of `S = 1000` draws).

If all `S = 1000` draws share equal weight `1/1000`, `ESS = 1000`; if one draw grabs weight `1`, `ESS = 1`.

```r
# Compare typical Day 1 vs outage Day 23 under M1
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101, X_test = X, y_test = y) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X_test)
  matrix(dnorm(rep(y_test, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = length(y_test)), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
kwh_haze <- kwh
kwh_haze[23] <- kwh[23] - 18

X1 <- cbind(1, sun)
ll_h <- fit_ll(X1, kwh_haze, seed = 200)

check_day <- function(i, seed_ex) {
  col <- ll_h[, i]
  lw <- -col - max(-col)
  w <- exp(lw) / sum(exp(lw))
  ex <- log_mean_exp(fit_ll(X1[-i, , drop = FALSE], kwh_haze[-i], seed = seed_ex,
                            X_test = X1[i, , drop = FALSE], y_test = kwh_haze[i])[, 1])
  c(is_loo = -log_mean_exp(-col), exact = ex,
    ess = 1 / sum(w^2), max_w = max(w), p_waic_i = var(col))
}

round(rbind(day_1 = check_day(1, 201), day_23 = check_day(23, 223)), 3)
#>         is_loo   exact     ess max_w p_waic_i
#> day_1   -3.781  -3.832 522.081 0.009    0.419
#> day_23 -12.637 -13.518   8.783 0.264    4.752
```

On typical Day 1, `ESS = 522.1` draws share the work, the largest weight is `0.009`, and `is_loo` (`-3.781`) matches `exact` (`-3.832`) within `0.05`.

On outage Day 23, `ESS` collapses to `8.8`, one draw grabs `26.4%` of all the weight, `is_loo` misses `exact` by `0.88`, and `p_waic_i` spikes to `4.752`. Notice that `p_waic_i = 4.752` on Day 23 alone exceeds the entire clean `M1` model's `p_waic = 2.45`, showing WAIC struggles on Day 23 too.

=== step === concept
## How PSIS-LOO Flags Trouble: Pareto k

Compare the top ten sorted importance weights on typical Day 1 versus outage Day 23 on the exact same vertical scale.

<img src="www/lesson-diagrams/Comparing-Models-by-Predictive-Accuracy/pareto-k-weights.svg" alt="Two bar charts on a shared 0% to 30% scale comparing typical Day 1 flat weights against outage Day 23 spiked weights, followed by Pareto k bands below 0.5, 0.5 to 0.7, and above 0.7" class="lesson-diagram">

In production R workflows, the `loo` package computes **PSIS-LOO** (Pareto-smoothed importance sampling LOO) and WAIC automatically. It smooths the largest upper-tail weights and reports a tail-shape diagnostic (measuring how steeply the largest weights spike) called **Pareto** `k`:

- **Below 0.5:** Good. The importance weights behave smoothly, so trust PSIS-LOO.
- **0.5 to 0.7:** Acceptable. Estimates are slightly noisy; inspect if many rows land here.
- **Above 0.7:** Unreliable. Refit exact LOO for that specific observation instead of relying on the approximation.

=== step === quiz
## Quick Check: Reading a High Pareto k Warning

Maya runs PSIS-LOO on a microgrid dataset containing the inverter-outage day and sees one observation flagged with Pareto `k` above `0.7`. Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! A Pareto k above 0.7 means a few extreme importance weights dominate that row, so you should refit exact LOO for that observation rather than silently trusting the approximation.", "no":"Focus on what high Pareto k warns about: unstable importance weights on a high-leverage row, fixed by exact refitting or inspecting the surprising data point."}
- A tiny handful of posterior draws are dominating the importance weights for that day
- You should immediately drop that day from every dataset before fitting any model
- Refitting the model without that day (exact LOO) gives a trustworthy score for that row
- Raising S = 1000 alone guarantees the warning always disappears permanently
::hint High Pareto k signals an unstable weight tail, not an automatic reason to delete real data.
::hint Even with more draws, a truly extreme leverage point can keep a few extreme weights dominating the average until you refit without it.

=== step === concept
## Judging Differences with elpd_diff and se_diff

Back on Maya's clean 24-day dataset, `M1` had the highest exact LOO (`-56.74`), ahead of `M2` (`-58.03`), `M3` (`-60.94`), and `M0` (`-85.18`). Is a `1.29` gap real evidence against `wind`, or ordinary sampling noise?

Compare two days first: on an easy day `M2` scores `-1.1` versus `M1`'s `-1.0` (`d_1 = M2 - M1 = -0.1`), and on a hard day `M2` scores `-4.1` versus `M1`'s `-4.0` (`d_2 = -0.1`). Pairing cancels out the shared `-3.0` swing in day difficulty.

Because every model predicts the **same 24 days**, we subtract pointwise scores **day by day**:

$$d_i = \text{elpd}_{i,\text{model}} - \text{elpd}_{i,\text{best}}$$

The total gap is $\text{elpd\_diff} = \sum_{i=1}^{n} d_i$, and its paired standard error is $\text{se\_diff} = \sqrt{n} \cdot \operatorname{sd}(d_i)$ (equivalently $\sqrt{n \cdot \operatorname{Var}(d_i)}$). Because `elpd_diff` is a sum of `n` daily differences rather than a mean, its standard error multiplies `sd(d_i)` by `sqrt(n)` instead of dividing by `sqrt(n)`.

```r
# Compare M0, M2, and M3 against M1 using paired pointwise differences
# --- Setup (same helper and 24-day data as earlier) ---
log_mean_exp <- function(x) {
  m <- max(x)
  m + log(sum(exp(x - m))) - log(length(x))
}

fit_ll <- function(X, y, S = 1000, seed = 101, X_test = X, y_test = y) {
  set.seed(seed)
  n_fit <- nrow(X); p <- ncol(X)
  invV0 <- diag(1e-4, p)
  XtX <- crossprod(X)
  Vn <- solve(invV0 + XtX)
  bn <- as.vector(Vn %*% crossprod(X, y))
  an <- 1 + n_fit / 2
  sse <- sum(y^2) - sum(bn * as.vector((invV0 + XtX) %*% bn))
  sigma <- sqrt(1 / rgamma(S, shape = an, rate = 4 + 0.5 * sse))
  R <- chol(Vn)
  Z <- matrix(rnorm(S * p), nrow = S, ncol = p)
  beta <- matrix(bn, nrow = S, ncol = p, byrow = TRUE) + (Z %*% R) * sigma
  mu <- tcrossprod(beta, X_test)
  matrix(dnorm(rep(y_test, each = S), mean = as.vector(mu),
               sd = rep(sigma, times = length(y_test)), log = TRUE), nrow = S)
}

set.seed(7)
n <- 24
sun <- round(runif(n, 2.0, 9.5), 1)
wind <- round(runif(n, 4, 22), 1)
pressure <- round(rnorm(n, 1013, 6), 1)
humidity <- round(rnorm(n, 55, 12), 1)
aqi <- round(rnorm(n, 42, 10), 1)
kwh <- round(8 + 3.1 * sun + rnorm(n, 0, 2.6), 1)

# --- New in this step ---
models <- list(
  M0 = matrix(1, n, 1),
  M1 = cbind(1, sun),
  M2 = cbind(1, sun, wind),
  M3 = cbind(1, sun, wind, pressure, humidity, aqi)
)
seeds <- c(M0 = 100, M1 = 200, M2 = 300, M3 = 400)

pts <- lapply(seq_along(models), function(k) {
  X <- models[[k]]
  sapply(seq_len(n), function(i) {
    log_mean_exp(fit_ll(X[-i, , drop = FALSE], kwh[-i], seed = seeds[[k]] + i,
                        X_test = X[i, , drop = FALSE], y_test = kwh[i])[, 1])
  })
})
names(pts) <- names(models)

cmp <- data.frame(vs_M1 = c("M0", "M2", "M3"), elpd_diff = NA, se_diff = NA)
for (j in seq_len(nrow(cmp))) {
  d_i <- pts[[cmp$vs_M1[j]]] - pts$M1
  cmp$elpd_diff[j] <- round(sum(d_i), 2)
  cmp$se_diff[j] <- round(sqrt(n) * sd(d_i), 2)
}
cmp
#>   vs_M1 elpd_diff se_diff
#> 1    M0    -28.44    4.23
#> 2    M2     -1.29    0.89
#> 3    M3     -4.20    1.83
```

Read every gap alongside its paired `se_diff` (rule of thumb: below about `2 * se_diff` means the models are hard to separate reliably, so favor the simpler model):

- `M0` **vs** `M1`: `-28.44` with `se_diff = 4.23` (`sun` is unmistakably helpful).
- `M2` **vs** `M1`: `-1.29` with `se_diff = 0.89` (roughly `1.4` standard errors: indistinguishable from noise, so skip `wind`).
- `M3` **vs** `M1`: `-4.20` with `se_diff = 1.83` (roughly `2.3` standard errors: piling on 4 noise columns measurably hurts).

=== step === quiz
## Estimate the Signal-to-Noise Ratio

Comparing `M0` against `M1` gave `elpd_diff = -28.44` and `se_diff = 4.23`. Slide to the ratio `|elpd_diff| / se_diff`.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.1, "start":3.0, "answer":6.7, "tol":0.4, "label":"Ratio |elpd_diff| / se_diff for M0 vs M1", "unit":" SE", "ok":"Yes! 28.44 / 4.23 is about 6.7 standard errors, far past the 2-SE rule of thumb.", "no":"Divide 28.44 by 4.23: 4.23 times 6 is 25.38, and 4.23 times 7 is 29.61."}
::hint Try multiplying 4.23 by 6 and by 7 to bracket 28.44.
::hint Since 28.44 is closer to 29.61 than to 25.38, the ratio sits above 6.5.

=== step === widget
## Explore Out-of-Sample Gains Over M0

Here are Maya's four exact LOO gains relative to the intercept baseline `M0` (`elpd_loo(model) - elpd_loo(M0)`): `M0` sits at `0`, `M1` jumps to `28.44`, `M2` dips to `27.15`, and `M3` falls to `24.24`. Toggle between `bar` and `point` to inspect the peak at sunlight alone, then click Run to render the chart in R.

::widget chart-plotter {"data":[{"x":"M0 Base","y":0},{"x":"M1 Sun","y":28.44},{"x":"M2 +Wind","y":27.15},{"x":"M3 +4 noise","y":24.24}],"geoms":["bar","point"],"x":"model","y":"elpd_gain","code":{"bar":"ggplot(df, aes(factor(model), elpd_gain)) +\n  geom_col()","point":"ggplot(df, aes(factor(model), elpd_gain)) +\n  geom_point(size = 4)"}}

=== step === quiz
## Fill in the Model Comparison Summary

Complete the sentence using the exact terms from this lesson.

::fill-blank {"gate":true, "prompt":"In-sample ___ rises when noise predictors are added, so we subtract the variance penalty ___ to get WAIC, estimate out-of-sample accuracy with ___, and judge any model gap against its paired ___.", "blanks":["lppd","p_waic","elpd_loo","se_diff"], "bank":["lppd","p_waic","elpd_loo","se_diff","R-squared","BIC"], "ok":"Every slot fits! Together those four quantities prevent overfitting traps when comparing Bayesian models.", "no":"Match each slot to its role: raw in-sample score first, variance penalty second, leave-one-out score third, and uncertainty on the paired difference last."}
::hint R-squared and BIC are distractors we did not use for Bayesian pointwise scoring.
::hint The paired standard error always carries the _diff suffix.

=== step === tryit
## Practice: Compute Paired elpd_diff and se_diff

Below are exact LOO pointwise scores for `M1` and `M2` on the first 6 days of Maya's dataset. Fill in the three blanks to compute `d_i` (`M2 - M1`), `elpd_diff`, and the paired `se_diff`.

```r
# Compare M2 against M1 on 6 held-out days
elpd_m1 <- c(-2.8, -3.88, -2.13, -1.93, -1.85, -2)
elpd_m2 <- c(-2.68, -3.73, -2.18, -1.93, -1.85, -2.08)

d_i <- ____
elpd_diff <- ____
se_diff <- ____
c(elpd_diff = elpd_diff, se_diff = se_diff)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(d_i|elpd_diff|se_diff)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:elpd_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_i\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_i[ \\t]*(?:<-|=)(?![=])|se_diff[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_i\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_i[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_i[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:elpd_m2\\s*-\\s*elpd_m1)\\s*[)]|(?:elpd_m2\\s*-\\s*elpd_m1))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*elpd_diff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?sum[ \\t]*[(]\\s*d_i\\s*[)])\\s*[)]|(?:(?:base::)?sum[ \\t]*[(]\\s*d_i\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_diff[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*[)]\\s*\\*\\s*(?:stats::)?sd[ \\t]*[(]\\s*d_i\\s*[)]|(?:stats::)?sd[ \\t]*[(]\\s*d_i\\s*[)]\\s*\\*\\s*(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*[)])|(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*\\*\\s*(?:stats::)?var[ \\t]*[(]\\s*d_i\\s*[)]|(?:stats::)?var[ \\t]*[(]\\s*d_i\\s*[)]\\s*\\*\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?))\\s*[)]))\\s*[)]|(?:(?:(?:(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*[)]\\s*\\*\\s*(?:stats::)?sd[ \\t]*[(]\\s*d_i\\s*[)]|(?:stats::)?sd[ \\t]*[(]\\s*d_i\\s*[)]\\s*\\*\\s*(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*[)])|(?:base::)?sqrt[ \\t]*[(]\\s*(?:(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?)\\s*\\*\\s*(?:stats::)?var[ \\t]*[(]\\s*d_i\\s*[)]|(?:stats::)?var[ \\t]*[(]\\s*d_i\\s*[)]\\s*\\*\\s*(?:(?:base::)?length[ \\t]*[(]\\s*(?:d_i|elpd_m1|elpd_m2)\\s*[)]|6(?:L)?))\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Even on this 6-day slice where M2 edges ahead by +0.14, se_diff is 0.23, so the gap is smaller than one standard error.", "no":"Subtract elpd_m1 from elpd_m2 for d_i, sum d_i for elpd_diff, and multiply sd(d_i) by sqrt(length(d_i)) for se_diff (do not divide)."}
::hint Because elpd_diff is a sum of n terms rather than a mean, its standard error grows with sqrt(n), not shrinks by 1 / sqrt(n).
::hint Use sqrt(length(d_i)) times sd(d_i), or equivalently sqrt(length(d_i) times var(d_i)).
::solution
```r
# Compare M2 against M1 on 6 held-out days
elpd_m1 <- c(-2.8, -3.88, -2.13, -1.93, -1.85, -2)
elpd_m2 <- c(-2.68, -3.73, -2.18, -1.93, -1.85, -2.08)

d_i <- elpd_m2 - elpd_m1
elpd_diff <- sum(d_i)
se_diff <- sqrt(length(d_i)) * sd(d_i)
c(elpd_diff = elpd_diff, se_diff = se_diff)
#> elpd_diff   se_diff 
#> 0.1400000 0.2259203 
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Vehtari, A., Gelman, A., and Gabry, J. (2017). [Practical Bayesian model evaluation using leave-one-out cross-validation and WAIC](https://arxiv.org/abs/1507.04544). *Statistics and Computing*, 27(5), 1413-1432.
- Gelman, A., Hwang, J., and Vehtari, A. (2014). [Understanding predictive information criteria for Bayesian models](https://arxiv.org/abs/1307.5928). *Statistics and Computing*, 24(6), 997-1016.
- Stan Development Team. [loo: Efficient Leave-One-Out Cross-Validation and WAIC for Bayesian Models](https://mc-stan.org/loo/). Package documentation and vignettes.
- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., and Rubin, D. B. (2013). [Bayesian Data Analysis](https://sites.stat.columbia.edu/gelman/book/), 3rd edition, Chapter 7.

=== step === complete
## Well Done

You can now turn an `S` by `n` matrix of pointwise log-likelihood draws into in-sample `lppd`, effective complexity `p_waic`, `elpd_waic`, exact `elpd_loo`, and importance-sampled LOO in base R, and you know how extreme importance weights (flagged by Pareto `k` above `0.7` in the `loo` package) warn when to refit.

Best of all, by judging `elpd_diff` against its paired standard error `se_diff`, you can tell a genuinely helpful predictor like sunlight apart from extra weather noise, choosing the simpler model when the difference sits inside sampling error.
