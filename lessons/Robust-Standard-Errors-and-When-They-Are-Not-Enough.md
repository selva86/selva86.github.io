---
title: "Linear Regression, Properly Lesson 4: Heteroskedasticity, Clustering, and Sandwich SEs"
description: "Learn why heteroskedasticity and clustering break classical OLS standard errors, compute HC1, HC3, and CR1 sandwich SEs in base R, and spot when robust SEs are not enough."
keywords: "robust standard errors, heteroskedasticity, cluster-robust SE, sandwich estimator, HC3, HC1, CR1, linear regression, R"
post_type: "LESSON"
curriculum_id: "4.60.4"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "4"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "Diagnosing-Collinearity-Without-Panicking.html"
course_next: "Weighting-Observations-That-Deserve-Less-Say.html"
catalog_blurb: "Fix broken OLS standard errors with HC and cluster-robust formulas."
target_minutes: "14"
---

=== step === cover
## Heteroskedasticity, Clustering, and Sandwich SEs

<img src="www/lesson-scenes/Robust-Standard-Errors-and-When-They-Are-Not-Enough.webp" alt="A small house tightly framed by a short emerald bracket and a large two-story house framed by a tall amber bracket along an upward-sloping baseline" class="lesson-scene-img">

Maya works as a home-energy auditor for a regional utility. She fits a straight line predicting annual winter heating bills from heated floor area across 120 single-family homes. On small homes, actual bills hug her line closely.

On large detached houses, actual bills swing wildly above and below the same line depending on windows, insulation, and thermostat habits. Her regression software still prints a tight, confident 95% interval for the slope even though it misses the true slope far more often than 5% of the time.

Later that month, her utility also evaluates a smart-thermostat rebate rolled out to whole apartment buildings at once. Apartments under one roof share the same boiler and outer walls. Her regression software still treats every apartment as an independent home and reports an overly narrow interval.

When error spread grows with home size or apartments share a building, is the estimated slope itself broken, or only its standard error?

=== step === concept
## Slope First, Spread Second

Start with four tiny homes that sit around the exact same heating-bill line, \(\text{bill} = 300 + 500 \times \text{sqft}\), where `sqft` is measured in thousands of square feet.

| Floor area (`sqft`) | Predicted bill | Actual bill | Residual |
|---:|---:|---:|---:|
| 0.8 | \$700 | \$670 | -\$30 |
| 0.8 | \$700 | \$730 | +\$30 |
| 3.2 | \$1,900 | \$1,580 | -\$320 |
| 3.2 | \$1,900 | \$2,220 | +\$320 |

At both home sizes, the positive and negative residuals cancel out around zero. That means the average slope still points straight at \$500 per thousand square feet, even though the vertical spread jumps more than tenfold on large homes.

When error variance stays constant across all predictor values, we call it **homoskedasticity**. When error variance changes across predictor values (here, growing with home size), we call it **heteroskedasticity**.

=== step === concept
## Simulating 120 Homes With Growing Spread

Let us build Maya's 120-home dataset in R and fit an ordinary least squares (OLS) line. Here `seq(0.6, 3.6, length.out = n)` creates evenly spaced home sizes from 600 to 3,600 square feet, and `sigma` sets each home's true error standard deviation (growing from \$40 to \$713).

We then use `cut()` to split home size into three bands (`small`, `mid`, `large`) and `tapply()` to compute the average absolute residual inside each band.

```r
# Simulate 120 homes with growing residual spread and inspect the OLS fit
set.seed(42)
n <- 120
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
bill <- 300 + 500 * sqft + rnorm(n, 0, sigma)

fit <- lm(bill ~ sqft)
round(summary(fit)$coefficients, 2)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   314.64      76.66    4.10        0
#> sqft          495.13      33.71   14.69        0

grp <- cut(sqft, breaks = c(0.5, 1.6, 2.6, 3.7),
           labels = c("small", "mid", "large"))
round(tapply(abs(residuals(fit)), grp, mean), 1)
#> small   mid large
#>  56.4 143.3 375.5
```

Look at two things in the output. First, the estimated slope is **495.13**, right near the true value of 500, and classical OLS reports a standard error of **33.71**. Second, the average absolute residual grows from **56.4** dollars on small homes to **143.3** on mid-sized homes to **375.5** on large homes, more than 6.6 times wider.

=== step === quiz
## Quick Check: Does Uneven Spread Bias the Slope?

Before running a simulation, predict what happens across 1,000 fresh samples from Maya's home-heating process (true slope = 500, errors centered at zero everywhere, spread growing sharply with `sqft`).

::predict {"correct":2, "gate":true, "code":"mean(slopes_from_1000_fits)", "ok":"Right. Because errors still average zero at every home size, OLS stays unbiased and the average slope centers right on 500.", "no":"Because the positive and negative errors still cancel around zero at every home size, the average slope does not tilt above or below 500."}
- Biased well above 500 because large homes pull the line up
- Centered right around 500 (unbiased on average)
- Biased well below 500 because small homes have smaller residuals
::hint Check whether the positive and negative errors cancel at every value of sqft.
::hint Heteroskedasticity changes how noisy the slope is, not where it averages.

=== step === concept
## What Classical OLS Gets Wrong

Now let us run those 1,000 repeated samples with a `for` loop. Each pass simulates new heating bills, fits `lm()`, stores the slope and classical standard error in `numeric()` vectors, and records whether the classical 95% interval covers 500 using the `t` cutoff `qt(0.975, df = n - 2)`.

Here `logical(reps)` stores `TRUE`/`FALSE` flags, and `mean(cov_ols)` averages `TRUE = 1` and `FALSE = 0` to give the coverage proportion.

```r
# Compare OLS average slope, true sampling SD, classical SE, and 95% coverage
set.seed(101)
n <- 120; reps <- 1000
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
tcrit <- qt(0.975, df = n - 2)
b <- se_ols <- numeric(reps); cov_ols <- logical(reps)

for (r in seq_len(reps)) {
  y <- 300 + 500 * sqft + rnorm(n, 0, sigma)
  cf <- summary(lm(y ~ sqft))$coefficients["sqft", ]
  b[r] <- cf[1]; se_ols[r] <- cf[2]
  cov_ols[r] <- abs(b[r] - 500) <= tcrit * se_ols[r]
}
round(c(mean_slope = mean(b), true_sd = sd(b),
        mean_ols_se = mean(se_ols), ols_cov = mean(cov_ols)), 3)
#>  mean_slope     true_sd mean_ols_se     ols_cov
#>     501.938      41.409      33.291       0.880
```

The average slope is **501.938**, right on 500. Yet across repeated samples, the slope really bounces around with a standard deviation of **41.409**, while classical OLS reports an average SE of only **33.291**.

Why? Classical OLS averages all squared residuals into one pooled noise number \(\hat{\sigma}^2\), assuming every home is equally noisy. Large homes sit far from the mean of `sqft` and swing wildly, shaking the slope harder than the pooled average admits. As a result, the advertised 95% interval actually captures 500 only **88.0%** of the time.

=== step === widget
## Watch Coverage Drop While Fit Holds Still

The interactive simulation below uses its own standardized synthetic model (\(n = 60\), true slope = 1) to let you dial uneven spread up and down smoothly. Start at the far left (constant spread, coverage near 95%), then drag the slider to the right and compare the orange **coverage** curve with the blue dashed **R-squared** line.

::widget assumption-dial {"assumption":"heteroskedasticity","levels":11,"start":0,"sims":1500,"bars":24,"seed":17}

Notice that model fit (`R-squared`) barely budges while interval coverage collapses. The model still captures the trend; it is only the uncertainty bar that broke.

=== step === quiz
## Gauge the Understatement

Suppose a new regression study shows that a slope's true sampling standard deviation across simulated repeats is 60, while classical OLS reports an average standard error of 40. Estimate the ratio of true spread to reported SE.

::slider-guess {"gate":true, "min":0.8, "max":2.5, "step":0.05, "start":1.0, "answer":1.5, "tol":0.1, "label":"Ratio of true SD (60) to classical OLS SE (40)", "unit":"x", "ok":"Spot on. 60 divided by 40 is 1.5x, so classical OLS understates the real standard error by a third and makes the 95% interval far too narrow.", "no":"Divide the true sampling SD (60) by the SE that classical OLS reports (40)."}
::hint True spread goes on top and the reported OLS standard error goes on the bottom.
::hint Half of 40 is 20, and 40 plus 20 equals 60.

=== step === concept
## Inside the Variance Sandwich

To see how to fix the standard error, start with a tiny two-observation weighted sum of errors, \(a_1 e_1 + a_2 e_2\). When \(e_1\) and \(e_2\) are independent, its variance is \(a_1^2 \mathrm{Var}(e_1) + a_2^2 \mathrm{Var}(e_2)\): each fixed weight gets squared around its own error variance.

In matrix form, the estimation error of the OLS coefficients (\(\hat{\beta} - \beta\)) is \((X^T X)^{-1} X^T e\), so taking its variance wraps the error covariance matrix \(\Omega\) between \((X^T X)^{-1} X^T\) on the left and its transpose \(X (X^T X)^{-1}\) on the right.

Classical OLS replaces both \(\mathrm{Var}(e_1)\) and \(\mathrm{Var}(e_2)\) with one pooled number \(\hat{\sigma}^2\). The **sandwich estimator** keeps each row's own variance in the middle instead:

\[\widehat{\mathrm{Var}}(\hat{\beta}) = \underbrace{(X^T X)^{-1}}_{\text{bread}} \;\underbrace{\left(X^T \Omega X\right)}_{\text{meat}}\; \underbrace{(X^T X)^{-1}}_{\text{bread}}\]

Here \(X\) holds the intercept column and predictors, and \(\Omega\) is the \(n \times n\) error covariance matrix: its diagonal holds each row's error variance, and its off-diagonal entries hold the covariance between pairs of rows. The two outer \((X^T X)^{-1}\) pieces are called the **bread**; the middle \(X^T \Omega X\) piece is called the **meat**.

<img src="www/lesson-diagrams/Robust-Standard-Errors-and-When-They-Are-Not-Enough/sandwich-anatomy.svg" alt="Diagram showing the sandwich variance formula as Bread times Meat times Bread, comparing the inner Omega matrix for classical OLS, HC1/HC3, and cluster-robust CR1 estimators" class="lesson-diagram">

Classical OLS, HC1/HC3, and cluster-robust CR1 (covered later, after HC1 and HC3) all keep the exact same bread and only change the meat. For heteroskedasticity, we place each row's own squared residual along the diagonal of \(\Omega\).

=== step === concept
## Building the HC1 Bread and Meat

Five base R helpers build the sandwich cleanly:
- `model.matrix(fit)` extracts the design matrix \(X\) (intercept column plus `sqft`).
- `crossprod(X)` computes \(X^T X\), and `solve()` inverts it to make the bread.
- `%*%` performs matrix multiplication, and `diag()` pulls the variance entries off a matrix diagonal (both used on the next slide).

To build the meat \(X^T \Omega X\) without allocating a giant \(n \times n\) matrix, remember that `X * w` multiplies each row of `X` by entry `w[i]`, so `crossprod(X, X * w)` computes \(X^T \mathrm{diag}(w) X\) directly.

Let `p` be the number of columns in `X`, including the intercept (here `p = 2`). Multiplying by `n / (n - p)` adds a small-sample degrees-of-freedom adjustment, producing **HC1** (heteroskedasticity-consistent, version 1).

```r
# Build the bread and HC1 meat matrix for Maya's 120 homes
set.seed(42)
n <- 120
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
bill <- 300 + 500 * sqft + rnorm(n, 0, sigma)
fit <- lm(bill ~ sqft)

X <- model.matrix(fit)
e <- residuals(fit)
p <- ncol(X)
bread <- solve(crossprod(X))
meat_hc1 <- (n / (n - p)) * crossprod(X, X * e^2)
round(meat_hc1)
#>             (Intercept)      sqft
#> (Intercept)    12475801  39386850
#> sqft           39386850 127438888
```

These raw meat entries (`12,475,801` on the intercept diagonal and `127,438,888` on the `sqft` diagonal) sum squared-dollar residuals (weighted by `1` for the intercept and by `sqft^2` for the slope), so they are not standard errors yet. On the next slide, wrapping this 2x2 matrix in `bread` on both sides turns it into coefficient variances, and taking the square root of the diagonal converts them into standard errors in Maya's dollar units (dollars for the intercept SE, and dollars per thousand square feet for the slope SE).

=== step === concept
## Comparing Classical OLS and HC1 Standard Errors

Now sandwich `meat_hc1` between two copies of `bread`, pull the diagonal with `diag()`, and take the square root. We compare those HC1 standard errors against `vcov(fit)`, the classical variance-covariance matrix returned by `lm()`.

```r
# Compute classical OLS and HC1 sandwich standard errors on Maya's 120 homes
set.seed(42)
n <- 120
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
bill <- 300 + 500 * sqft + rnorm(n, 0, sigma)
fit <- lm(bill ~ sqft)

X <- model.matrix(fit)
e <- residuals(fit)
p <- ncol(X)
bread <- solve(crossprod(X))
meat_hc1 <- (n / (n - p)) * crossprod(X, X * e^2)

se_ols <- sqrt(diag(vcov(fit)))
se_hc1 <- sqrt(diag(bread %*% meat_hc1 %*% bread))
round(rbind(OLS = se_ols, HC1 = se_hc1), 2)
#>     (Intercept)  sqft
#> OLS       76.66 33.71
#> HC1       69.22 45.10
```

Notice something important: the intercept SE actually **shrank** from **76.66** to **69.22**, because small homes near the intercept have tight residuals. Meanwhile, the slope SE jumped from **33.71** to **45.10** (up 34%) because noisy large homes dominate the slope. In production R scripts, packages like `sandwich::vcovHC()` wrap this exact matrix arithmetic.

=== step === quiz
## Quick Check: Why Did One SE Shrink While the Other Grew?

Under HC1 on Maya's 120 homes, the intercept SE dropped from 76.66 to 69.22 while the slope SE jumped from 33.71 to 45.10. Why did they move in opposite directions?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Small homes near sqft = 0 have tight residuals so the intercept actually gets more certain, while noisy large homes dominate the slope and widen its SE.", "no":"Compare where error spread is tiny (small homes near zero) versus where error spread explodes (large homes far from the mean)."}
- HC1 always lowers the first coefficient SE and raises the second
- Small homes near the intercept have tight residuals while noisy large homes dominate the slope
- The intercept ignores residuals, so only the slope uses the meat matrix
::hint Think about where the residual fan is narrowest versus widest along sqft.
::hint Classical OLS pools both ends into one average noise number; HC1 lets each home keep its own noise size.

=== step === concept
## Why HC3 Adjusts for Leverage

Fitted residuals \(e_i\) are slightly smaller than the true unobserved errors, especially for observations near the edges of `sqft`. An edge home pulls the regression line toward itself, hiding part of its own noise.

We measure that self-pull using **leverage** \(h_i\) (returned by `hatvalues(fit)`), a number between 0 and 1 that is largest at extreme values of `sqft`. Full leverage diagnostics arrive in Lesson 6; here you only need to know that **HC3** inflates each squared residual by dividing by \((1 - h_i)^2\):

\[w_i = \frac{e_i^2}{(1 - h_i)^2}\]

For example, a center home with \(h_i = 0.01\) scales \(e_i^2\) by \(1.02\times\), while an edge home with \(h_i = 0.30\) scales it by \(2.04\times\).

Because dividing by \((1 - h_i)^2\) already counteracts the downward bias in fitted residuals, HC3 drops the `n / (n - p)` multiplier. It is the preferred default for most linear regressions, especially on smaller samples.

```r
# Compute HC3 sandwich SEs using hatvalues() and compare with OLS and HC1
set.seed(42)
n <- 120
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
fit <- lm(300 + 500 * sqft + rnorm(n, 0, sigma) ~ sqft)

X <- model.matrix(fit)
e <- residuals(fit)
h <- hatvalues(fit)
p <- ncol(X)
bread <- solve(crossprod(X))
se_ols <- sqrt(diag(vcov(fit)))
meat_hc1 <- (n / (n - p)) * crossprod(X, X * e^2)
se_hc1 <- sqrt(diag(bread %*% meat_hc1 %*% bread))
meat_hc3 <- crossprod(X, X * (e^2 / (1 - h)^2))
se_hc3 <- sqrt(diag(bread %*% meat_hc3 %*% bread))

round(rbind(OLS = se_ols, HC1 = se_hc1, HC3 = se_hc3), 2)
#>     (Intercept)  sqft
#> OLS       76.66 33.71
#> HC1       69.22 45.10
#> HC3       70.62 45.99
```

With 120 evenly spaced homes, leverage values stay modest, so HC3 (**45.99**) sits just above HC1 (**45.10**). In a small sample of 24 homes with this same steep noise pattern, a 2,000-trial check lifts 95% CI coverage from 92.1% for HC1 to 94.1% for HC3.

=== step === quiz
## Check Your Sandwich Vocabulary

Fill in the three blanks describing how the HC3 sandwich estimator works.

::fill-blank {"gate":true, "prompt":"In the sandwich formula, the outer ___ comes from inverting X transpose X, the inner ___ holds each row's squared residual instead of one pooled variance, and HC3 divides by (1 - h)^2 to adjust for ___.", "blanks":["bread","meat","leverage"], "bank":["bread","meat","leverage","intercept","slope"], "ok":"Exactly right. The bread stays fixed, the meat carries each observation's variance, and leverage prevents edge residuals from looking artificially small.", "no":"Think of the two outer matrix inverses, the middle covariance matrix, and what hatvalues(fit) measures."}
::hint Match the two outer pieces and the middle piece of the sandwich first.
::hint Edge points pull the fitted line toward themselves; hatvalues(fit) tracks that self-pull.

=== step === tryit
## Your Turn: Compute HC3 Standard Errors

Maya has a smaller 12-home audit dataset below, with `fit`, `X`, `e`, `h`, and `bread` already prepared. Replace the two `____` blanks to build `meat_hc3` with `crossprod()` and the HC3 leverage-adjusted squared residual weight, then extract the standard errors into `se_hc3` using `bread`, `meat_hc3`, and `%*%`.

```r
# Compute the HC3 meat matrix and extract the HC3 standard errors
sqft <- c(0.6, 0.8, 1.0, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.3, 3.6)
bill <- c(580, 660, 820, 910, 1020, 1180, 1520, 1340, 1980, 1490, 2410, 1850)
fit <- lm(bill ~ sqft)
X <- model.matrix(fit)
e <- residuals(fit)
h <- hatvalues(fit)
bread <- solve(crossprod(X))

meat_hc3 <- crossprod(X, X * ____)
se_hc3 <- sqrt(diag(____))
round(se_hc3, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(meat_hc3|se_hc3)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_hc3[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmeat_hc3\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*meat_hc3[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*meat_hc3[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*(?:X[ \\t]*,[ \\t]*(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))|(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*\\*[ \\t]*X)|(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))|(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*\\*[ \\t]*X)[ \\t]*,[ \\t]*X)[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*(?:(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])\\s*[)]|(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)]))|(?:[(]\\s*(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])\\s*[)]|(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)]))[ \\t]*\\*[ \\t]*X)|X[ \\t]*\\*[ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])[ \\t]*[)]|t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*diag[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*[)][ \\t]*%\\*%[ \\t]*X))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*(?:X[ \\t]*,[ \\t]*(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))|(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*\\*[ \\t]*X)|(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))|(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*\\*[ \\t]*X)[ \\t]*,[ \\t]*X)[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*(?:(?:X[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])\\s*[)]|(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)]))|(?:[(]\\s*(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])\\s*[)]|(?:e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)]))[ \\t]*\\*[ \\t]*X)|X[ \\t]*\\*[ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)])[ \\t]*[)]|t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*diag[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2))\\s*[)]|(?:(?:e[ \\t]*\\^[ \\t]*2[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*\\^[ \\t]*2|[(][ \\t]*e[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)][ \\t]*\\^[ \\t]*2)))[ \\t]*[)][ \\t]*%\\*%[ \\t]*X)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_hc3[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:sqrt[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*bread[ \\t]*%\\*%[ \\t]*meat_hc3[ \\t]*%\\*%[ \\t]*(?:bread|t[ \\t]*[(][ \\t]*bread[ \\t]*[)])[ \\t]*[)][ \\t]*[)])\\s*[)]|(?:sqrt[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*bread[ \\t]*%\\*%[ \\t]*meat_hc3[ \\t]*%\\*%[ \\t]*(?:bread|t[ \\t]*[(][ \\t]*bread[ \\t]*[)])[ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You built the HC3 meat with leverage scaling and wrapped it in bread on both sides, lifting the slope SE from 68.90 (classical OLS) to 97.60.", "no":"Check both blanks: multiply X by (e^2 / (1 - h)^2) inside crossprod(), and place meat_hc3 between bread matrices with matrix multiplication inside diag()."}
::hint The first blank squares both the residual e and (1 - h), dividing the first by the second.
::hint The second blank spells out Bread times Meat times Bread with matrix multiplication.
::solution
```r
# Compute the HC3 meat matrix and extract the HC3 standard errors
sqft <- c(0.6, 0.8, 1.0, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.3, 3.6)
bill <- c(580, 660, 820, 910, 1020, 1180, 1520, 1340, 1980, 1490, 2410, 1850)
fit <- lm(bill ~ sqft)
X <- model.matrix(fit)
e <- residuals(fit)
h <- hatvalues(fit)
bread <- solve(crossprod(X))

meat_hc3 <- crossprod(X, X * (e^2 / (1 - h)^2))
se_hc3 <- sqrt(diag(bread %*% meat_hc3 %*% bread))
round(se_hc3, 2)
#> (Intercept)        sqft
#>      126.27       97.60
```

=== step === concept
## Checking HC1 and HC3 Coverage

Let us return to our exact 1,000-repeat simulation from earlier (`seed = 101`, `n = 120`) and check whether HC1 and HC3 repair the broken 95% confidence interval coverage.

Because leverage depends only on the predictor `X` and not on the response, `hatvalues(lm(rep(0, n) ~ sqft))` fits on all zeros as a fast shortcut to compute `h` once outside the loop.

```r
# Verify 95% CI coverage for OLS, HC1, and HC3 across 1,000 repeats
set.seed(101)
n <- 120
reps <- 1000
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
X <- cbind(1, sqft)
bread <- solve(crossprod(X))
h <- hatvalues(lm(rep(0, n) ~ sqft))
tcrit <- qt(0.975, df = n - 2)
se_hc1 <- se_hc3 <- numeric(reps)
cov_ols <- cov_hc1 <- cov_hc3 <- logical(reps)

for (r in seq_len(reps)) {
  m <- lm(300 + 500 * sqft + rnorm(n, 0, sigma) ~ sqft)
  est <- coef(m)[2]
  er <- residuals(m)
  s0 <- sqrt(vcov(m)[2, 2])
  se_hc1[r] <- sqrt((bread %*% ((n / (n - 2)) * crossprod(X, X * er^2)) %*% bread)[2, 2])
  se_hc3[r] <- sqrt((bread %*% crossprod(X, X * (er^2 / (1 - h)^2)) %*% bread)[2, 2])
  cov_ols[r] <- abs(est - 500) <= tcrit * s0
  cov_hc1[r] <- abs(est - 500) <= tcrit * se_hc1[r]
  cov_hc3[r] <- abs(est - 500) <= tcrit * se_hc3[r]
}
round(c(mean_hc1 = mean(se_hc1), mean_hc3 = mean(se_hc3),
        ols_cov = mean(cov_ols), hc1_cov = mean(cov_hc1), hc3_cov = mean(cov_hc3)), 3)
#> mean_hc1 mean_hc3  ols_cov  hc1_cov  hc3_cov
#>   41.228   41.957    0.880    0.949    0.955
```

Both sandwich estimators hit the mark. Remember the true sampling SD of the slope was **41.409**: HC1 averages **41.228** (94.9% coverage) and HC3 averages **41.957** (95.5% coverage), repairing the classical OLS shortfall (**88.0%**).

=== step === concept
## A New Problem: Whole-Building Rebates

Now switch to Maya's second project: a smart-thermostat rebate rolled out across 20 apartment buildings, with 5 apartments measured per building (`n = 100` rows total). Treatment is assigned to **whole buildings** (`10` upgraded, `10` control).

<img src="www/lesson-diagrams/Robust-Standard-Errors-and-When-They-Are-Not-Enough/shared-boiler-clusters.webp" alt="Two cutaway kraft-tan apartment buildings side by side, each with one basement boiler piped up into five matching rooms: emerald on the left and amber on the right" data-caption="One shared boiler drives all five apartments in each building, so every emerald or amber unit shifts together as one cluster." class="lesson-intuition-img">

Look at two concrete buildings (winter heating-bill savings, in standardized units):

| Building | Roof condition | Savings across its 5 apartments |
|---|---|---|
| Building A | Leaky roof | 0.18, 0.21, 0.16, 0.23, 0.19 |
| Building B | Tight roof | 1.42, 1.38, 1.45, 1.40, 1.36 |

All 5 apartments in Building A move together, and all 5 in Building B move together, because they share one boiler, roof, and exterior wall. They are 10 spreadsheet rows, **not** 10 independent draws.

This structure is **clustered data**. The **intraclass correlation (ICC)**, written \(\rho\), measures the share of total error variance shared within each group.

A quick mental rule is the **design effect**, \(1 + (m - 1)\rho\). With \(m = 5\) apartments per building and \(\rho = 0.30\), the design effect is \(1 + 4 \times 0.30 = 2.2\), so 100 apartments carry roughly \(100 / 2.2 \approx 45\) independent pieces of information.

=== step === quiz
## Spot Within-Cluster Correlation

Select every study design below where observations share a common group effect that breaks row-level independence.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Correct. Shared buildings, repeated readings on the same van, and shared classrooms all correlate residuals inside each group, whereas independent homes drawn separately across a state do not.", "no":"Ask which rows share an unmeasured environment (same building, same vehicle, or same room) that pushes all of them up or down together."}
- Five apartments evaluated inside each treated apartment building
- Three yearly fuel-cost readings recorded from the same delivery van
- One hundred unrelated single-family homes sampled individually across different towns
- Four students tested inside each coached classroom
::hint Look for multiple rows nested inside the same physical unit, vehicle, or group.
::hint One reading per unrelated home has no shared cluster.

=== step === concept
## Why HC1 and HC3 Miss Within-Building Correlation

Consider just two apartments inside the same building that both have residual \(e_1 = +100\) and \(e_2 = +100\):
- HC1 and HC3 only add diagonal squares: \(100^2 + 100^2 = 20{,}000\).
- True building variance sums **first**, then squares: \((100 + 100)^2 = 100^2 + 100^2 + 2(100)(100) = 40{,}000\), **twice as large** because it keeps the cross-product \(2 e_1 e_2\).

Let us test 1,000 simulated rebate trials (`k = 20` buildings, `m = 5` apartments per building, `rho = 0.30`, and true rebate effect `tau = 0.5`).

Here `rep(0:1, length.out = k)` alternates control and treated buildings, `u_b[bldg]` copies each building's shared shock to all 5 apartments inside that building, and `sqrt(rho)` and `sqrt(1 - rho)` act as variance-splitting weights that keep total error variance equal to 1 with within-building correlation `rho`.

```r
# Prove OLS, HC1, and HC3 all under-cover under within-building clustering
set.seed(202)
k <- 20
m <- 5
n <- k * m
rho <- 0.30
tau <- 0.5
reps <- 1000
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
X <- cbind(1, arm)
bread <- solve(crossprod(X))
h <- hatvalues(lm(rep(0, n) ~ arm))
tcrit <- qt(0.975, df = n - 2)
est <- se_ols <- se_hc1 <- se_hc3 <- numeric(reps)

for (r in seq_len(reps)) {
  u_b <- rnorm(k)
  y <- tau * arm + sqrt(rho) * u_b[bldg] + sqrt(1 - rho) * rnorm(n)
  fit <- lm(y ~ arm)
  e <- residuals(fit)
  est[r] <- coef(fit)[2]
  se_ols[r] <- sqrt(vcov(fit)[2, 2])
  se_hc1[r] <- sqrt((bread %*% ((n / (n - 2)) * crossprod(X, X * e^2)) %*% bread)[2, 2])
  se_hc3[r] <- sqrt((bread %*% crossprod(X, X * (e^2 / (1 - h)^2)) %*% bread)[2, 2])
}
round(c(mean_est = mean(est), true_sd = sd(est),
        ols_se = mean(se_ols), hc1_se = mean(se_hc1), hc3_se = mean(se_hc3)), 3)
#> mean_est  true_sd   ols_se   hc1_se   hc3_se
#>    0.497    0.306    0.197    0.197    0.199

round(c(ols_cov = mean(abs(est - tau) <= tcrit * se_ols),
        hc1_cov = mean(abs(est - tau) <= tcrit * se_hc1),
        hc3_cov = mean(abs(est - tau) <= tcrit * se_hc3)), 3)
#> ols_cov hc1_cov hc3_cov
#>   0.789   0.789   0.790
```

The average estimate is **0.497** (unbiased near 0.500), yet OLS (**0.197**), HC1 (**0.197**), and HC3 (**0.199**) all sit far below the true sampling SD (**0.306**), covering 0.500 only **79%** of the time.

HC1 and HC3 fix **nothing** here because their \(\Omega\) matrix sets every off-diagonal cross-product to zero. To repair coverage, we need to sum residuals inside each building before squaring.

=== step === widget
## Watch HC1 Stand Still as Clustering Grows

This simulation matches Maya's 20-building design (`k = 20`, `m = 5`, true effect `0.5`) and starts at `rho = 0.30`. Drag the intraclass correlation slider from `0.00` to `0.50` and watch which bars keep pace with the dashed line showing how much the estimate really varies.

::widget cluster-icc-sim {"k":20,"m":5,"tau":0.5,"iccMax":0.5,"levels":11,"start":6,"sims":1500,"seed":23}

At `0.00` all four methods agree. As `rho` rises, **Ordinary OLS** and **Robust (HC1)** stay pinned far too low while **Cluster-robust** and **Cluster means / mixed model** (covered in a later course) widen to match reality.

=== step === quiz
## Predict the Effect of More Apartments per Building

Suppose Maya keeps the same `k = 20` buildings with `rho = 0.30`, and doubles the number of apartments measured inside each building from `m = 5` to `m = 10`. What happens to the design effect \(1 + (m - 1)\rho\) (which equals 2.2 when `m = 5`)?

::predict {"correct":3, "gate":true, "code":"1 + (10 - 1) * 0.30", "ok":"Correct. Plugging m = 10 into 1 + (m - 1) times 0.30 gives 3.7 instead of 2.2, because extra apartments in the same 20 buildings add less independent information.", "no":"Plug m = 10 and rho = 0.30 directly into 1 + (m - 1) times rho and compare against 2.2."}
- Shrinks below 2.2 because the total row count doubled
- Stays fixed at 2.2 because rho did not change
- Rises from 2.2 to 3.7 because extra rows share the same building
::hint Replace 5 with 10 inside (m - 1) * 0.30.
::hint Multiply 9 by 0.30, then add 1.

=== step === concept
## Computing Cluster-Robust SEs (CR1) in Base R

Each row's **score** is \(X_i e_i\) (its row of `X` multiplied by its residual `e_i`). The recipe for **CR1** (cluster-robust, version 1) takes one twist: **sum those scores inside each building first** using `S <- rowsum(X * e, bldg)`, then take `crossprod(S)`. Summing within a building before squaring automatically captures every off-diagonal cross-product (like \(2 e_1 e_2\)).

Let `G = k` be the number of clusters (buildings, here `G = 20`). We apply the finite-sample scaling `(G / (G - 1)) * ((n - 1) / (n - p))`, and read `t` critical values with `df = G - 1` (19, not 98). Here `unname()` strips old labels for tidy printing; in production R code, `sandwich::vcovCL()` wraps this same calculation.

```r
# Compute OLS, HC1, and CR1 standard errors on one 20-building rebate trial
set.seed(7)
k <- 20
m <- 5
n <- k * m
rho <- 0.30
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
savings <- 0.5 * arm + sqrt(rho) * rnorm(k)[bldg] + sqrt(1 - rho) * rnorm(n)

fit <- lm(savings ~ arm)
X <- model.matrix(fit)
e <- residuals(fit)
p <- ncol(X)
G <- k
bread <- solve(crossprod(X))
S <- rowsum(X * e, bldg)
meat_cr1 <- (G / (G - 1)) * ((n - 1) / (n - p)) * crossprod(S)
se_ols <- sqrt(diag(vcov(fit)))[2]
se_hc1 <- sqrt(diag(bread %*% ((n / (n - p)) * crossprod(X, X * e^2)) %*% bread))[2]
se_cr1 <- sqrt(diag(bread %*% meat_cr1 %*% bread))[2]
est <- coef(fit)["arm"]

round(c(est = unname(est), ols_se = unname(se_ols),
        hc1_se = unname(se_hc1), cr1_se = unname(se_cr1)), 3)
#>    est ols_se hc1_se cr1_se
#>  0.451  0.212  0.212  0.387

round(est + c(-1, 1) * qt(0.975, df = n - 2) * se_ols, 3)
#> [1] 0.030 0.873
round(est + c(-1, 1) * qt(0.975, df = G - 1) * se_cr1, 3)
#> [1] -0.359  1.261
```

Look how much one mistake changes Maya's decision. Classical OLS (and HC1) print a 95% interval of **[0.030, 0.873]**, declaring the rebate clearly positive. CR1 jumps the SE from **0.212** to **0.387** and widens the interval to **[-0.359, 1.261]**, revealing that with only 20 buildings this pilot cannot yet rule out zero.

=== step === concept
## Checking CR1 Coverage Under Clustering

Now let us rerun the same 1,000 clustered rebate trials (`k = 20`, `m = 5`, `rho = 0.30`, `tau = 0.5`) to verify how much **CR1** improves 95% confidence interval coverage when we sum scores with `rowsum()` and use `df = G - 1`.

```r
# Check 95% CI coverage for OLS versus CR1 across 1,000 clustered trials
set.seed(202)
k <- 20
m <- 5
n <- k * m
G <- k
rho <- 0.30
tau <- 0.5
reps <- 1000
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
X <- cbind(1, arm)
bread <- solve(crossprod(X))
scale_cr1 <- (G / (G - 1)) * ((n - 1) / (n - 2))
t_ols <- qt(0.975, df = n - 2)
t_cr1 <- qt(0.975, df = G - 1)
est <- se_ols <- se_cr1 <- numeric(reps)

for (r in seq_len(reps)) {
  u_b <- rnorm(k)
  y <- tau * arm + sqrt(rho) * u_b[bldg] + sqrt(1 - rho) * rnorm(n)
  fit <- lm(y ~ arm)
  e <- residuals(fit)
  est[r] <- coef(fit)[2]
  se_ols[r] <- sqrt(vcov(fit)[2, 2])
  S <- rowsum(X * e, bldg)
  se_cr1[r] <- sqrt((bread %*% (scale_cr1 * crossprod(S)) %*% bread)[2, 2])
}
round(c(true_sd = sd(est), ols_se = mean(se_ols), cr1_se = mean(se_cr1),
        ols_cov = mean(abs(est - tau) <= t_ols * se_ols),
        cr1_cov = mean(abs(est - tau) <= t_cr1 * se_cr1)), 3)
#> true_sd  ols_se  cr1_se ols_cov cr1_cov
#>   0.306   0.197   0.287   0.789   0.924
```

CR1 closes almost the entire gap: average SE climbs from **0.197** to **0.287** (near the true sampling SD of **0.306**), lifting 95% interval coverage from **78.9%** up to **92.4%**. Still, 92.4% falls slightly short of 95% because 20 buildings is a modest cluster count.

=== step === tryit
## Your Turn: Compute Cluster-Robust SEs

Here is a 10-building rebate dataset (`G = 10`, `m = 4`, `n = 40`). Replace the two `____` blanks to sum each row's score `X * e` by building cluster using `rowsum()`, and then build `meat_cr1` from `scale_cr1` and the summed cluster-score matrix via `crossprod()`.

```r
# Sum scores by building and compute the CR1 standard errors
set.seed(15)
k <- 10; m <- 4; n <- k * m
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
savings <- round(0.5 * arm + sqrt(0.3) * rnorm(k)[bldg] + sqrt(0.7) * rnorm(n), 2)
fit <- lm(savings ~ arm)
X <- model.matrix(fit)
e <- residuals(fit)
bread <- solve(crossprod(X))
G <- length(unique(bldg))
p <- ncol(X)

S <- rowsum(X * e, ____)
scale_cr1 <- (G / (G - 1)) * ((n - 1) / (n - p))
meat_cr1 <- scale_cr1 * crossprod(____)
se_cr1 <- sqrt(diag(bread %*% meat_cr1 %*% bread))
round(se_cr1, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(S|meat_cr1)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:meat_cr1[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bS\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*S[ \\t]*(?:<-|=)(?![=])|se_cr1[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmeat_cr1\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*meat_cr1[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*S[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:rowsum[ \\t]*[(][ \\t]*(?:X[ \\t]*\\*[ \\t]*e|e[ \\t]*\\*[ \\t]*X)[ \\t]*,[ \\t]*(?:group[ \\t]*=[ \\t]*)?bldg[ \\t]*[)])\\s*[)]|(?:rowsum[ \\t]*[(][ \\t]*(?:X[ \\t]*\\*[ \\t]*e|e[ \\t]*\\*[ \\t]*X)[ \\t]*,[ \\t]*(?:group[ \\t]*=[ \\t]*)?bldg[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*meat_cr1[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:(?:scale_cr1\\s*\\*\\s*(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))|(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))\\s*\\*\\s*scale_cr1))\\s*[)]|(?:(?:scale_cr1\\s*\\*\\s*(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))|(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))\\s*\\*\\s*scale_cr1))))\\s*[)]|(?:(?:[(]\\s*(?:(?:scale_cr1\\s*\\*\\s*(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))|(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))\\s*\\*\\s*scale_cr1))\\s*[)]|(?:(?:scale_cr1\\s*\\*\\s*(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))|(?:[(]\\s*(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S))\\s*[)]|(?:(?:crossprod[ \\t]*[(][ \\t]*S[ \\t]*[)]|crossprod[ \\t]*[(][ \\t]*S[ \\t]*,[ \\t]*S[ \\t]*[)]|t[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*%\\*%[ \\t]*S)))\\s*\\*\\s*scale_cr1)))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Summing scores inside bldg first puts every within-building cross-product back into the meat, giving a CR1 treatment SE of 0.298.", "no":"Pass the building vector bldg as the second argument to rowsum(), and pass the summed matrix S into crossprod()."}
::hint Group the score rows by building ID (bldg), not by treatment arm.
::hint Once S holds one row per building, crossprod(S) multiplies S transpose by S.
::solution
```r
# Sum scores by building and compute the CR1 standard errors
set.seed(15)
k <- 10; m <- 4; n <- k * m
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
savings <- round(0.5 * arm + sqrt(0.3) * rnorm(k)[bldg] + sqrt(0.7) * rnorm(n), 2)
fit <- lm(savings ~ arm); X <- model.matrix(fit); e <- residuals(fit)
bread <- solve(crossprod(X)); G <- length(unique(bldg)); p <- ncol(X)

S <- rowsum(X * e, bldg)
scale_cr1 <- (G / (G - 1)) * ((n - 1) / (n - p))
meat_cr1 <- scale_cr1 * crossprod(S)
se_cr1 <- sqrt(diag(bread %*% meat_cr1 %*% bread))
round(se_cr1, 3)
#> (Intercept)         arm
#>       0.107       0.298
```

=== step === concept
## Three Ways Sandwich SEs Fall Short

Robust and cluster-robust standard errors are powerful repairs, but they are not magic armor. Three everyday limits trip practitioners up:

<img src="www/lesson-diagrams/Robust-Standard-Errors-and-When-They-Are-Not-Enough/when-sandwich-fails.svg" alt="Three-panel diagram showing too few clusters causing unstable CR1 intervals, steep heteroskedasticity causing efficiency loss, and a curved true mean leaving a straight line biased even with sandwich SEs" class="lesson-diagram">

1. **Too few clusters:** CR1 relies on having enough independent clusters, not just enough rows.
2. **Efficiency loss:** sandwich SEs make OLS intervals honest, not narrow when noisy observations shake the slope.
3. **Wrong mean shape:** a sandwich SE wraps an honest error bar around whatever line you fit, even a biased one.

=== step === concept
## Limit 1: Too Few Clusters

Suppose Maya ran an early rebate pilot in only **6 buildings** with 10 apartments each (`n = 60`, `rho = 0.30`). Sixty rows feels comfortable, yet `S` only has 6 building totals feeding the meat matrix.

```r
# Simulate a 6-building pilot (60 rows total) and check CR1 coverage
set.seed(303)
k <- 6
m <- 10
n <- k * m
rho <- 0.30
tau <- 0.5
reps <- 1000
bldg <- rep(seq_len(k), each = m)
arm <- rep(rep(0:1, length.out = k), each = m)
X <- cbind(1, arm)
bread <- solve(crossprod(X))
sc <- (k / (k - 1)) * ((n - 1) / (n - 2))
t_n <- qt(0.975, df = n - 2)
t_g <- qt(0.975, df = k - 1)
c_ols <- c_cr1_z <- c_cr1_t5 <- logical(reps)

for (r in seq_len(reps)) {
  fit <- lm(tau * arm + sqrt(rho) * rnorm(k)[bldg] + sqrt(1 - rho) * rnorm(n) ~ arm)
  est <- coef(fit)[2]
  se0 <- sqrt(vcov(fit)[2, 2])
  scr <- sqrt((bread %*% (sc * crossprod(rowsum(X * residuals(fit), bldg))) %*% bread)[2, 2])
  c_ols[r] <- abs(est - tau) <= t_n * se0
  c_cr1_z[r] <- abs(est - tau) <= 1.96 * scr
  c_cr1_t5[r] <- abs(est - tau) <= t_g * scr
}
round(c(ols_cov = mean(c_ols), cr1_z_cov = mean(c_cr1_z), cr1_t5_cov = mean(c_cr1_t5)), 3)
#>    ols_cov  cr1_z_cov cr1_t5_cov
#>      0.659      0.829      0.904
```

OLS covers the true effect only **65.9%** of the time. Switching to CR1 with a normal cutoff (1.96) still only reaches **82.9%**, and even using `df = 5` (`k - 1`) tops out at **90.4%** instead of 95%. Even earlier, at `k = 20`, CR1 reached 92.4%.

As a practical rule of thumb, practitioners treat CR1 cautiously below roughly 30 to 50 clusters, and avoid trusting it blindly below about 15 to 20 clusters (where alternatives such as small-cluster bias adjustments like CR2, resampling whole buildings with a wild cluster bootstrap, or a mixed-effects model perform better).

=== step === quiz
## Quick Check: Why Did CR1 Still Under-Cover?

In the 6-building pilot above, `n = 60` apartments were analyzed with CR1 and `df = 5`, yet the 95% confidence interval only covered the truth 90.4% of the time. What is the main reason?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Cluster-robust SEs lean on the number of clusters (G = 6), so with only 6 building totals the estimated meat is noisy and biased slightly low.", "no":"Remember how CR1 aggregates scores: it collapses all 60 rows into just 6 building totals before estimating the meat."}
- 60 rows is too small for any linear regression
- Only 6 independent cluster totals feed the variance meat
- The true slope itself became biased when k fell to 6
::hint Count the rows of the summed matrix S in the 6-building pilot.
::hint OLS remains unbiased for the mean even when k is small; the damage is in estimating the variance.

=== step === concept
## Limit 2: Efficiency Loss (Honest but Wide)

Return to Maya's 120 homes where noise grows steeply from \$40 to \$713. OLS plus HC3 fixes interval **honesty** (coverage stays near 95%), yet it still lets noisy large homes push the fitted slope around just as hard as quiet small homes.

To preview how much precision OLS leaves on the table, compare OLS + HC3 with an oracle regression (an idealized benchmark that uses the true `sigma` real data hides) running weighted least squares (WLS) with `weights = 1 / sigma^2`, giving quieter homes more say. (Lesson 5 teaches how to estimate those weights properly from data.)

```r
# Compare OLS+HC3 slope variability against precision-weighted regression
set.seed(404)
n <- 120
reps <- 1000
sqft <- seq(0.6, 3.6, length.out = n)
sigma <- 40 + 60 * (sqft - 0.6)^2.2
w_true <- 1 / sigma^2
X <- cbind(1, sqft)
bread <- solve(crossprod(X))
h <- hatvalues(lm(rep(0, n) ~ sqft))
tcrit <- qt(0.975, df = n - 2)
b_ols <- b_wls <- numeric(reps)
c_hc3 <- c_wls <- logical(reps)

for (r in seq_len(reps)) {
  y <- 300 + 500 * sqft + rnorm(n, 0, sigma)
  m_o <- lm(y ~ sqft)
  m_w <- lm(y ~ sqft, weights = w_true)
  b_ols[r] <- coef(m_o)[2]
  b_wls[r] <- coef(m_w)[2]
  er <- residuals(m_o)
  s3 <- sqrt((bread %*% crossprod(X, X * (er^2 / (1 - h)^2)) %*% bread)[2, 2])
  c_hc3[r] <- abs(b_ols[r] - 500) <= tcrit * s3
  c_wls[r] <- abs(b_wls[r] - 500) <= tcrit * sqrt(vcov(m_w)[2, 2])
}
round(c(ols_sd = sd(b_ols), wls_sd = sd(b_wls),
        sd_ratio = sd(b_ols) / sd(b_wls),
        hc3_cov = mean(c_hc3), wls_cov = mean(c_wls)), 3)
#>   ols_sd   wls_sd sd_ratio  hc3_cov  wls_cov
#>   42.739   17.700    2.415    0.936    0.945
```

Both methods produce honest intervals (`93.6%` vs `94.5%`). Yet the OLS slope bounces around with SD **42.739**, which is **2.415 times noisier** than the weighted slope (**17.700**). That means you would need almost six times as many homes under OLS to match the weighted precision (\(2.415^2 \approx 5.8\), because standard error shrinks with \(1 / \sqrt{n}\)).

=== step === concept
## Limit 3: A Biased Mean Specification

Finally, suppose the true heating bill curves upward on very large homes (`400 + 200 * sqft + 140 * sqft^2`) with constant error spread (`SD = $120`, so heteroskedasticity is not causing the failure), yet Maya fits a straight line `lm(y ~ sqft)` and adds HC3 standard errors.

Let us compute her straight-line prediction and HC3 95% interval at `sqft = 3.5` across 1,000 samples, where the true average heating bill is **\$2,815**. Here `t(x0)` transposes `x0 = c(1, 3.5)` into a row, and `as.numeric()` turns the 1-by-1 matrix variance `t(x0) %*% Vb %*% x0` into a plain number.

```r
# Fit a straight line with HC3 SEs to genuinely curved heating bills
set.seed(505)
n <- 120
reps <- 1000
sqft <- seq(0.6, 3.6, length.out = n)
X <- cbind(1, sqft)
bread <- solve(crossprod(X))
h <- hatvalues(lm(rep(0, n) ~ sqft))
tcrit <- qt(0.975, df = n - 2)
x0 <- c(1, 3.5)
true_top <- 400 + 200 * 3.5 + 140 * 3.5^2
preds <- numeric(reps)
cov_top <- logical(reps)

for (r in seq_len(reps)) {
  m <- lm(400 + 200 * sqft + 140 * sqft^2 + rnorm(n, 0, 120) ~ sqft)
  er <- residuals(m)
  Vb <- bread %*% crossprod(X, X * (er^2 / (1 - h)^2)) %*% bread
  preds[r] <- sum(x0 * coef(m))
  se_pred <- sqrt(as.numeric(t(x0) %*% Vb %*% x0))
  cov_top[r] <- abs(preds[r] - true_top) <= tcrit * se_pred
}
round(c(true_mean = true_top, avg_pred = mean(preds),
        bias = mean(preds) - true_top, hc3_cov = mean(cov_top)), 3)
#> true_mean  avg_pred      bias   hc3_cov
#>  2815.000  2646.261  -168.739     0.000
```

Look at that last number: **0.000**. Zero out of 1,000 HC3 confidence intervals contain the true mean of **\$2,815**, because the straight line consistently underpredicts by **\$168.74**. No sandwich standard error can rescue a misspecified mean, a curved relationship, or a missing confounder.

=== step === quiz
## Match the Diagnostic to the Right Action

Match each pattern you spot in a regression analysis to the most honest next move.

::match {"gate":true, "prompt":"Pair each diagnostic finding with the appropriate response.", "pairs":[["Growing residual fan, 150 homes, straight mean","Use OLS with HC3 SEs (or WLS for tighter CIs)"],["Treatment assigned to 40 apartment buildings","Use cluster-robust SEs with df = 39"],["Treatment assigned to 6 pilot buildings","Treat CR1 cautiously; consider bootstrap or mixed model"],["Curved residual pattern under a straight line","Fix the mean specification before trusting any SE"]], "ok":"Clean sweep. You matched every symptom to whether it calls for HC3, CR1, a small-cluster remedy, or a better mean model.", "no":"Separate valid-mean SE repairs (HC3 for uneven spread, CR1 for many clusters) from small-cluster warnings and mean misspecification."}
::hint Ask first whether the straight-line mean itself is wrong.
::hint Remember CR1 needs plenty of clusters, not just plenty of rows.

=== step === quiz
## Put the Robust-Inference Workflow in Order

Arrange these four steps in the order a careful practitioner checks them before publishing a regression confidence interval.

::reorder {"gate":true, "prompt":"Drag the steps from first check to final check.", "ok":"That is the exact workflow: verify the mean shape first, diagnose spread and clustering second, pick the matching SE third, and check cluster count and efficiency before reporting.", "no":"Start by checking whether the fitted mean shape is even right before choosing a standard-error formula."}
- Check residuals for curvature or missing variables (is the mean right?)
- Check whether error spread changes or rows share clusters
- Choose HC3 for independent uneven spread, or CR1 when rows cluster
- Check cluster count and efficiency before reporting the 95% interval
::hint A wrong mean breaks every standard error, so that check always comes first.
::hint You cannot pick between HC3 and CR1 until you know whether observations share clusters.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Long and Ervin (2000), Using Heteroscedasticity Consistent Standard Errors in the Linear Regression Model](https://doi.org/10.1080/00031305.2000.10474549) - The American Statistician paper recommending HC3 as the default heteroskedasticity-consistent estimator.
- [Cameron and Miller (2015), A Practitioner's Guide to Cluster-Robust Inference](https://doi.org/10.3368/jhr.50.2.317) - Comprehensive field guide covering cluster-robust standard errors, design effects, and few-cluster pitfalls.
- [Zeileis, Köll, and Graham (2020), Various Versatile Variances](https://doi.org/10.18637/jss.v095.i01) - Journal of Statistical Software guide to the sandwich package implementations (`vcovHC` and `vcovCL`).
- [R Documentation: stats::lm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html) - Base R reference for linear models, residuals, and optional observation weights.

=== step === complete
## What You Can Now Do

You can now tell why heteroskedasticity and within-building clustering leave OLS point estimates centered on the truth while distorting classical standard errors (understating the slope SE when variance rises in the tails or rows cluster) and breaking 95% interval coverage. You built **HC1**, **HC3**, and cluster-robust **CR1** sandwich estimators directly in base R using `model.matrix()`, `crossprod()`, `hatvalues()`, and `rowsum()`.

You can also spot the three situations where a sandwich SE is not enough: too few clusters (where even CR1 with `df = G - 1` under-covers), severe efficiency loss (addressed next by weighted least squares in Lesson 5), and a misspecified mean shape that must be fixed before trusting any error bar.
