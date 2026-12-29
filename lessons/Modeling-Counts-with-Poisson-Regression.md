---
title: "Generalized Linear Models Lesson 3: Poisson Regression for Count Data"
description: "Model non-negative daily counts with Poisson regression in base R, interpret multiplicative rate ratios and 95% CIs, predict expected counts, and check the dispersion ratio."
catalog_blurb: "Model non-negative counts, interpret rate ratios, and check dispersion."
keywords: "poisson regression, count data, log link, rate ratio, incidence rate ratio, dispersion ratio, overdispersion, glm poisson R"
post_type: "LESSON"
curriculum_id: "4.80.3"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "3"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Three-Link-Functions-and-Why-the-Choice-Rarely-Matters"
course_next: "When-Your-Counts-Are-Too-Variable-for-Poisson"
lesson_access: "pro"
webr: true
mathjax: true
target_minutes: "13"
---

=== step === cover
## Poisson Regression for Count Data

<img src="www/lesson-scenes/Modeling-Counts-with-Poisson-Regression.svg" alt="A commuter transit turnstile gate jammed crookedly in the rain by a bent paper ticket, with an amber warning beacon lit on top" class="lesson-scene-img">

Harborview Station logs every turnstile jam during its fixed 16-hour weekday service day. On dry mornings after a technician services the gates, crews rarely clear a single jam. On soaking wet days with overdue maintenance, jams pile up quickly and swing widely from one day to the next.

An operations analyst wants to predict daily jams from rainfall and maintenance, so she fits a straight line with ordinary linear regression. On a dry, freshly serviced morning, her formula predicts negative jams, a count that cannot exist.

Even worse, on heavy-rain days the real counts fan out far wider than her straight-line model expects.

How do you fit a model that keeps predicted counts positive, scales effects by percentage instead of fixed jumps, and warns you when counts are noisier than the model assumes?

=== step === concept
## Meet the Turnstile Data

Every row in Harborview's dataset records one 16-hour weekday service day. Because every observation shares the same fixed window, raw jam counts are directly comparable.

The code simulates 120 days with `runif()` (uniform rainfall in mm), `rep(..., length.out = n)` (alternating 0/1 maintenance flags), and `rpois()`. Here `rpois()` draws non-negative whole-number counts centered on each day's expected count (its second argument).

Inside `rpois()`, `exp(0.25 + 0.11 * rain_mm - 0.65 * serviced)` is a behind-the-scenes simulation recipe producing positive daily averages (higher with rain, lower after servicing); we unpack it shortly. Then `head()` prints the first 6 days and `summary()` summarizes each column.

```r
# Build 120 equal 16-hour service days at Harborview Station and inspect them
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)
head(turnstiles, 6)
summary(turnstiles)
#>   rain_mm serviced jams
#> 1     5.1        0    2
#> 2    12.8        1    2
#> 3    19.1        0    8
#> 4    11.1        1    3
#> 5    19.7        0    7
#> 6    10.2        1    4
#>     rain_mm          serviced        jams       
#>  Min.   : 0.200   Min.   :0.0   Min.   : 0.000  
#>  1st Qu.: 5.025   1st Qu.:0.0   1st Qu.: 1.000  
#>  Median :10.250   Median :0.5   Median : 3.000  
#>  Mean   :10.125   Mean   :0.5   Mean   : 3.775  
#>  3rd Qu.:14.325   3rd Qu.:1.0   3rd Qu.: 6.000  
#>  Max.   :19.700   Max.   :1.0   Max.   :15.000  
```

Read the three columns directly: `rain_mm` runs from `0.2` to `19.7` mm, and `serviced` flags service in the past 7 days (`Mean :0.5` across `120` days: 60 serviced, 60 routine).

`jams` holds integer counts from `0` to `15` (mean `3.775`) and can never drop below `0`.

=== step === concept
## Watch a Straight Line Break

Start with the familiar approach: fit an ordinary linear regression using `lm()`. Below, the dashed amber line shows what `lm()` predicts for freshly serviced days (`serviced = 1`), compared with the smooth emerald curve from a Poisson model you will fit shortly.

<img src="www/lesson-diagrams/Modeling-Counts-with-Poisson-Regression/lm-vs-poisson.svg" alt="Plot of freshly serviced days showing linear regression plunging into negative jam counts below 4.2 mm of rain while the Poisson curve stays above zero" class="lesson-diagram">

Run `lm()` yourself to count impossible negative predictions, find the lowest fitted value, and check a dry, serviced day (`rain_mm = 0, serviced = 1`).

Here `predict()` returns fitted counts, `pred_lm < 0` marks each negative day `TRUE` so `sum()` counts `TRUE` as `1` and `FALSE` as `0`, and `unname()` strips the row label.

```r
# Fit ordinary linear regression to count data and check for negative predictions
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_lm <- lm(jams ~ rain_mm + serviced, data = turnstiles)
pred_lm <- predict(fit_lm)
dry_serviced <- data.frame(rain_mm = 0, serviced = 1)
c(neg_days = sum(pred_lm < 0),
  lowest = round(min(pred_lm), 2),
  dry_serviced = round(unname(predict(fit_lm, newdata = dry_serviced)), 2))
#>     neg_days       lowest dry_serviced 
#>        17.00        -1.66        -1.75 
```

Out of 120 real service days, `lm()` predicts negative jams on `17` days. Its lowest fitted count is `-1.66` (the minimum observed day, at `0.2` mm rain), slightly above `dry_serviced` (`-1.75`, evaluated at `0` mm rain).

With no floor at zero, the straight line goes negative on every serviced day under `4.2` mm of rain.

=== step === widget
## See Counts Curve Upward

Why does the straight line miss the low end so badly? Look only at the 60 routine, unserviced days (`serviced = 0`), grouped into four 5 mm rainfall bands. Toggle between **bar** and **line** below, and watch the line bend steeper from left to right rather than rising evenly.

::widget chart-plotter {"data":[{"x":"1: 0-5 mm","y":1.64},{"x":"2: 5-10 mm","y":2.89},{"x":"3: 10-15 mm","y":5.86},{"x":"4: 15-20 mm","y":10}],"geoms":["bar","line"],"x":"rain_bin","y":"mean_jams","code":{"bar":"ggplot(df, aes(factor(rain_bin), mean_jams)) +\n  geom_col() +\n  labs(x = \"Daily rainfall band\", y = \"Mean daily jams\")","line":"ggplot(df, aes(factor(rain_bin), mean_jams, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"Daily rainfall band\", y = \"Mean daily jams\")"}}

Look at the jumps from one 5 mm band to the next: `1.25` (from `1.64` to `2.89`), then `2.97` (to `5.86`), and then `4.14` (to `10.00`). As rainfall increases by 5 mm at a time, how do the average daily jams behave?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Each extra 5 mm of rain nearly doubles the expected count rather than adding a constant number.", "no":"Compare the three step sizes (1.25, 2.97, 4.14) and the ratios between consecutive bars (about 1.7x to 2.0x)."}
- They rise by the same fixed amount in each band.
- Each extra 5 mm nearly doubles the expected count.
- They flatten out and level off near 10 jams.
::hint Compare the jump from 1.64 to 2.89 with the jump from 5.86 to 10.00.
::hint Divide 5.86 by 2.89 and 10.00 by 5.86.

=== step === concept
## Variance Grows With the Mean

Negative predictions are only half the problem. Look at both the average and the **variance** (squared spread) of unserviced days across the same four rainfall bands.

Here `cut()` slices rainfall into 5 mm bands (`include.lowest = TRUE` keeps values near 0 inside the first band, and interval notation like `(5,10]` excludes `5` and includes `10`), and `tapply()` summarizes `jams` inside each band.

```r
# Compare the mean and variance of jam counts across rainfall bands
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

routine <- turnstiles[turnstiles$serviced == 0, ]
band <- cut(routine$rain_mm, breaks = c(0, 5, 10, 15, 20), include.lowest = TRUE)
data.frame(
  rain_band = levels(band),
  days = as.integer(tapply(routine$jams, band, length)),
  mean_jams = round(as.numeric(tapply(routine$jams, band, mean)), 2),
  var_jams = round(as.numeric(tapply(routine$jams, band, var)), 2)
)
#>   rain_band days mean_jams var_jams
#> 1     [0,5]   11      1.64     1.05
#> 2    (5,10]   18      2.89     3.16
#> 3   (10,15]   14      5.86     5.98
#> 4   (15,20]   17     10.00     7.25
```

Dry days average `1.64` jams with variance `1.05`. Heavy-rain days average `10.00` jams with variance `7.25`, nearly 7 times larger.

=== step === quiz
## Spot Why Linear Regression Fails

On Harborview's 120 service days, `lm()` produces `17` negative predictions on dry serviced days, and the variance of routine-day jams climbs from `1.05` in the driest band to `7.25` in the wettest band. Which statements explain why ordinary linear regression fails on daily turnstile jams?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! A straight line can cross below zero into impossible negative counts, and its constant-spread assumption breaks when wet-day counts fan out wider than dry-day counts.", "no":"Look back at the predicted values and the spread across rainfall bands. Two core linear-regression properties break here."}
- A straight line can predict negative counts below zero.
- Linear regression cannot include binary 0/1 predictors like serviced.
- Counts spread out more as the average rises, clashing with constant variance.
- Linear regression forces every prediction to be a whole integer.
::hint Check what happened on the 17 dry, freshly serviced days.
::hint Does daily spread look identical at 1 to 2 jams and at 10 jams?

=== step === concept
## The Poisson Mean-Equals-Variance Rule

That rising variance matches the **Poisson distribution**, a count distribution whose **variance equals its mean**: \(\text{Var}(Y) = \mu\), so its standard deviation is \(\sqrt{\mu}\).

<img src="www/lesson-diagrams/Modeling-Counts-with-Poisson-Regression/poisson-mean-variance.svg" alt="Two Poisson distributions on shared axes: mean 2 is tall and narrow with SD 1.41, while mean 8 is flatter and twice as wide with SD 2.83" class="lesson-diagram">

On identical axes, raising the mean 4 times (from `2` to `8`) raises the variance 4 times (from `2` to `8`) and doubles the standard deviation (from `1.41` to `2.83`). A Poisson model expects quiet days to stay tight and busy days to vary more.

=== step === quiz
## Check the Mean-Equals-Variance Rule

Suppose a Poisson model predicts an expected count of `9` jams for a rainy weekday. Under the Poisson variance rule, what is the expected **standard deviation** of the daily jam count?

::slider-guess {"gate":true, "min":0, "max":10, "step":0.5, "start":6, "answer":3, "tol":0.5, "label":"Expected standard deviation when mean = 9", "unit":" jams", "ok":"Spot on! For a Poisson count, variance equals the mean (9), so the standard deviation is the square root of 9, which is 3 jams.", "no":"Remember the difference between variance and standard deviation: variance equals 9, and standard deviation is its square root."}
::hint Under a Poisson distribution, variance equals the mean.
::hint Standard deviation equals the square root of the variance.

=== step === concept
## Why the Log Link Guarantees Positive Counts

To prevent negative predictions and capture the upward bend, test what `exp()` does to any real number. Below, `eta_vals` holds sample values of `eta` (the linear predictor): passing `-5`, `-0.5`, `0`, and `0.5` into `exp()` returns `0.0067`, `0.6065`, `1.0000`, and `1.6487`, so even a strongly negative input produces a strictly positive number.

Even better, watch what happens when you take equal additive steps on the input scale (`0.2`, `0.8`, `1.4`, adding `0.6` each time):

```r
# Verify that exp() stays positive and turns equal additions into equal multipliers
eta_vals <- c(-5, -0.5, 0, 0.5)
round(exp(eta_vals), 4)

log_steps <- c(0.2, 0.8, 1.4)
counts <- exp(log_steps)
round(counts, 2)
round(c(step1 = counts[2] / counts[1],
        step2 = counts[3] / counts[2],
        exp_06 = exp(0.6)), 2)
#> [1] 0.0067 0.6065 1.0000 1.6487
#> [1] 1.22 2.23 4.06
#>  step1  step2 exp_06 
#>   1.82   1.82   1.82 
```

The counts jump from `1.22` to `2.23` to `4.06`, so using the unrounded values both consecutive ratios (`2.23 / 1.22` and `4.06 / 2.23`) equal `1.82`, matching `exp(0.6)` exactly. That is why **Poisson regression** pairs a Poisson outcome with a **log link**: it models the natural log of the expected count \(\mu\) as a straight line:

\[\log(\mu) = \eta = \beta_0 + \beta_1 x_1 + \beta_2 x_2\]

Inverting the log with `exp()` turns the linear predictor \(\eta\) into a strictly positive, multiplicative expected count:

\[\mu = \exp(\eta) = e^{\beta_0} \cdot e^{\beta_1 x_1} \cdot e^{\beta_2 x_2}\]

=== step === quiz
## Predict What the Exponential Does

Before running this one-liner, predict what R prints when it exponentiates a negative, zero, and positive log-scale value.

::predict {"correct":2, "gate":true, "code":"round(exp(c(-2, 0, 2)), 2)", "ok":"Correct! exp(-2) stays positive at 0.14, exp(0) equals 1, and exp(2) climbs to 7.39.", "no":"exp(x) is never zero or negative, and exp(0) is always 1. Think of e raised to -2, 0, and 2."}
- -2, 0, 2
- 0.14, 1, 7.39
- 0, 1, 4
::hint Recall that e is about 2.72, and any positive number raised to 0 equals 1.
::hint A negative exponent produces a small positive fraction, never zero or a negative number.

=== step === concept
## Fit a Poisson GLM in Base R

Fitting the model in base R takes one familiar call: `glm()` with `family = poisson`. Just as `binomial` automatically uses the logit link, `poisson` automatically uses the **log link** (`link = "log"`), so you do not need to spell it out unless you want to be explicit.

```r
# Fit a log-link Poisson GLM to the 120 Harborview service days
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
summary(fit_p)
#> 
#> Call:
#> glm(formula = jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
#> 
#> Coefficients:
#>              Estimate Std. Error z value Pr(>|z|)    
#> (Intercept)  0.173175   0.150273   1.152    0.249    
#> rain_mm      0.119793   0.009835  12.180  < 2e-16 ***
#> serviced    -0.715806   0.104942  -6.821 9.04e-12 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#> 
#> (Dispersion parameter for poisson family taken to be 1)
#> 
#>     Null deviance: 383.73  on 119  degrees of freedom
#> Residual deviance: 130.62  on 117  degrees of freedom
#> AIC: 455.85
#> 
#> Number of Fisher Scoring iterations: 5
#> 
```

Every coefficient sits on the **log scale**: `(Intercept)` is `0.173`, `rain_mm` is `0.120` (SE `0.010`, z `12.18`, p near 0), and `serviced` is `-0.716` (SE `0.105`, z `-6.82`, p near 0).

Residual deviance drops sharply from `383.73` (intercept only) to `130.62` on `117` degrees of freedom, with `AIC: 455.85`. Notice the printed line `(Dispersion parameter for poisson family taken to be 1)`: R assumes variance equals mean automatically, so we will check that assumption shortly.

=== step === concept
## Turn Coefficients Into Rate Ratios

Log-scale slopes are hard to quote to a station manager, so exponentiate them first. On Harborview's fit, `exp(0.120) = 1.127` (`12.7%` more jams per extra 1 mm of rain), and `exp(-0.716) = 0.489` (`51.1%` fewer jams when freshly serviced, roughly half as many).

That exponentiated slope is a **rate ratio** (also called a **count ratio** or **incidence rate ratio**, IRR, on one fixed window). It multiplies the expected count for a 1-unit predictor increase, holding the other predictor fixed.

Below, `confint.default()` builds fast Wald 95% confidence intervals (normal-based, estimate +/- 1.96 SE) on the log scale, and `exp()` maps estimates and interval ends onto the ratio scale.

```r
# Convert log-scale slopes and Wald 95% CIs into multiplicative rate ratios
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
ratios <- exp(coef(fit_p))
ci <- exp(confint.default(fit_p))
round(cbind(ratio = ratios, ci), 3)
#>             ratio 2.5 % 97.5 %
#> (Intercept) 1.189 0.886  1.596
#> rain_mm     1.127 1.106  1.149
#> serviced    0.489 0.398  0.600
```

Read every row as a plain operational statement:

- `(Intercept) = 1.189` (`0.886` to `1.596`): the baseline expected count (not a multiplier) on a day with `0` mm rain and overdue maintenance (`serviced = 0`).
- `rain_mm = 1.127` (`1.106` to `1.149`): each extra 1 mm of rain multiplies expected jams by `1.127` (`10.6%` to `14.9%` more jams).
- `serviced = 0.489` (`0.398` to `0.600`): fresh servicing multiplies expected jams by `0.489`, cutting them by `40.0%` to `60.2%`.

=== step === concept
## Compounding Over Multi-Unit Jumps

What does a `5` mm rainier day do to expected turnstile jams? Because percentage increases compound rather than add, you cannot simply multiply `12.7%` by `5`.

Instead, select the single log-scale slope with `coef(fit_p)["rain_mm"]` (using `unname()` to strip the row label) and multiply it by `5` inside `exp()` before exponentiating. Compare that exact multiplier with naive linear scaling below.

```r
# Compare exact compounding over a 5 mm rain jump with naive additive scaling
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
rain_slope <- unname(coef(fit_p)["rain_mm"])
c(exact_ratio = round(exp(5 * rain_slope), 3),
  exact_pct = round((exp(5 * rain_slope) - 1) * 100, 1),
  naive_pct = round(5 * (exp(rain_slope) - 1) * 100, 1))
#> exact_ratio   exact_pct   naive_pct 
#>        1.82       82.00       63.60 
```

From the rounded slope, `exp(5 * 0.120) = 1.82` (`82%` more jams), compared with naive `5 * 12.7% = 63.5%` (`63.6%` from the unrounded slope). That `1.82` multiplier matches the near-doubling across the four 5 mm rainfall bands you plotted earlier (`1.64` to `2.89` to `5.86` to `10.00`).

=== step === quiz
## Match Log Slopes to Rate Ratios

Match each log-scale coefficient from a Poisson GLM to its multiplicative effect on the expected daily count.

::match {"gate":true, "prompt":"Pair each log slope with its rate ratio meaning.", "pairs":[["0","No change (ratio 1.00)"],["+0.223","About 25% higher (ratio 1.25)"],["-0.693","Cut in half (ratio 0.50)"],["+0.693","Doubled (ratio 2.00)"]], "ok":"Nice work! Zero maps to 1 (no change), negative slopes shrink counts below 1, and equal-sized opposite slopes (+0.693 and -0.693) double and halve the count.", "no":"Think of exp(beta): exp(0) is 1, exp(0.693) is 2, and flipping the sign flips the ratio into its reciprocal."}
::hint Start with 0: what is exp(0)?
::hint Because log(2) is about 0.693, +0.693 doubles and -0.693 halves.

=== step === quiz
## Read a Rate Ratio Correctly

In a Poisson model of daily counts over equal 16-hour days, a binary predictor has an exponentiated coefficient (`exp(beta)`) of `0.75`. Holding all other predictors fixed, what does `0.75` mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! A rate ratio of 0.75 multiplies the expected count by 0.75, which is 25% fewer jams per day.", "no":"Exponentiated Poisson coefficients are multipliers, not subtractions or fixed expected counts. Compare 0.75 against 1.00."}
- The expected count drops by 0.75 jams per day.
- The expected count is multiplied by 0.75 (25% fewer jams).
- The expected count increases by 75%.
- The expected count equals 0.75 jams on average.
::hint A rate ratio of 1.00 means no change.
::hint How far below 1.00 is 0.75?

=== step === concept
## Predict Expected Counts on the Right Scale

Next, use that fitted model to predict expected daily jams for concrete upcoming days. When you call `predict(fit_p, newdata = new_days)`, R defaults to `type = "link"`, which returns the linear predictor \(\eta\) on the **log scale** (and can be negative). To get expected counts on the original jam scale, pass `type = "response"`.

The block below predicts four concrete days using both `type = "link"` and `type = "response"`, then places the linear regression predictions beside them for comparison.

```r
# Compare log-scale, Poisson count-scale, and linear predictions on four days
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_lm <- lm(jams ~ rain_mm + serviced, data = turnstiles)
fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)

new_days <- data.frame(rain_mm = c(0, 5, 10, 18), serviced = c(1, 1, 0, 0))
new_days$eta <- round(predict(fit_p, newdata = new_days, type = "link"), 3)
new_days$poisson_jams <- round(predict(fit_p, newdata = new_days, type = "response"), 2)
new_days$lm_jams <- round(predict(fit_lm, newdata = new_days), 2)
new_days
#>   rain_mm serviced    eta poisson_jams lm_jams
#> 1       0        1 -0.543         0.58   -1.75
#> 2       5        1  0.056         1.06    0.33
#> 3      10        0  1.371         3.94    5.04
#> 4      18        0  2.329        10.27    8.36
```

Look closely at Row 1 (`rain_mm = 0, serviced = 1`): `eta` is `-0.543` on the log scale, which `exp(-0.543)` turns into `0.58` expected jams. Ordinary `lm()` predicts an impossible `-1.75`.

Compare Row 2 (`5` mm, serviced) to Row 1 (`0` mm, serviced): using the unrounded means (`1.058 / 0.581`), the ratio is `1.82`, matching the 5 mm multiplier you computed earlier. On the heaviest rain day (`18` mm, unserviced), the Poisson curve climbs to `10.27` jams while `lm()` lags at `8.36`.

=== step === quiz
## Complete the Poisson Workflow

Fill in the three keywords that complete the base R Poisson regression workflow.

::fill-blank {"gate":true, "prompt":"To fit a Poisson model use family = ___, convert log slopes to ratios with ___, and get expected counts on the original scale with type = ___.", "blanks":["poisson","exp","response"], "bank":["poisson","exp","response","log","link","binomial"], "ok":"All three right! Use family = poisson to fit, exp() to turn log slopes into rate ratios, and type = response for expected counts.", "no":"Check the three steps: which family models counts, which function inverts a natural log, and which predict() type returns expected counts instead of log-scale values?"}
::hint The distribution family shares its name with the regression model.
::hint predict() defaults to link (log scale), so pick the other type for counts.

=== step === tryit
## Practice: Fit and Interpret South Gate

Now apply the same workflow to a second station, `south_gate` (80 fixed 16-hour weekday days). Fill in the three blanks below to:

1. Fit a Poisson GLM `fit_s` predicting `jams_s` from `rain_s` and `serv_s` using `glm()` with `family = poisson`.
2. Store the multiplicative rate ratios in `rr_s` using `exp()` and `coef()`.
3. Predict the expected jam count `pred_12` for `new_day` (`rain_s = 12, serv_s = 0`) on the original count scale using `predict()`.

```r
# Fit a Poisson GLM on South Gate and predict expected jams at 12 mm rain
set.seed(51)
n <- 80
rain_s <- round(runif(n, 0, 18), 1)
serv_s <- rep(c(0, 1), length.out = n)
jams_s <- rpois(n, exp(0.20 + 0.10 * rain_s - 0.65 * serv_s))
south_gate <- data.frame(rain_s = rain_s, serv_s = serv_s, jams_s = jams_s)
new_day <- data.frame(rain_s = 12, serv_s = 0)

fit_s <- ____
rr_s <- ____
pred_12 <- ____

round(rr_s, 3)
round(pred_12, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_s|rr_s|pred_12)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:rr_s[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_s\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_s[ \\t]*(?:<-|=)(?![=])|pred_12[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_s\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_s[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_s[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?jams_s\\s*~\\s*(?:rain_s\\s*\\+\\s*serv_s|serv_s\\s*\\+\\s*rain_s)\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*)?[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*(?:data\\s*=\\s*)?south_gate|data\\s*=\\s*south_gate\\s*,\\s*(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*)?[)])?|(?:\"poisson\"|'poisson')))\\s*[)])\\s*[)]|(?:(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?jams_s\\s*~\\s*(?:rain_s\\s*\\+\\s*serv_s|serv_s\\s*\\+\\s*rain_s)\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*)?[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*(?:data\\s*=\\s*)?south_gate|data\\s*=\\s*south_gate\\s*,\\s*(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*)?[)])?|(?:\"poisson\"|'poisson')))\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rr_s[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*[)]|fit_s\\$coefficients)[ \\t]*[)][ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*[)]|fit_s\\$coefficients)[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*[)]|fit_s\\$coefficients)[ \\t]*[)][ \\t]*[)]|(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*[)]|fit_s\\$coefficients)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_12[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*,[ \\t]*(?:(?:newdata\\s*=\\s*)?new_day[ \\t]*,[ \\t]*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')[ \\t]*,[ \\t]*(?:newdata\\s*=\\s*)?new_day)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*,[ \\t]*(?:(?:newdata\\s*=\\s*)?new_day[ \\t]*,[ \\t]*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')[ \\t]*,[ \\t]*(?:newdata\\s*=\\s*)?new_day)[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*,[ \\t]*(?:(?:newdata\\s*=\\s*)?new_day[ \\t]*,[ \\t]*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')[ \\t]*,[ \\t]*(?:newdata\\s*=\\s*)?new_day)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_s[ \\t]*,[ \\t]*(?:(?:newdata\\s*=\\s*)?new_day[ \\t]*,[ \\t]*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')[ \\t]*,[ \\t]*(?:newdata\\s*=\\s*)?new_day)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! At South Gate, each extra mm of rain multiplies expected jams by 1.114 (11.4% more), servicing multiplies them by 0.577 (42.3% fewer), and an unserviced 12 mm day expects 3.33 jams.", "no":"Check all three lines: fit_s needs glm() with family = poisson and data = south_gate, rr_s needs exp(coef(fit_s)), and pred_12 needs predict() with newdata = new_day and type = \"response\"."}
::hint Start with glm(jams_s ~ rain_s + serv_s, family = poisson, data = south_gate) for fit_s.
::hint Wrap coef(fit_s) in exp() for rr_s, and pass type = "response" into predict() for pred_12.
::solution
```r
# Fit a Poisson GLM on South Gate and predict expected jams at 12 mm rain
set.seed(51)
n <- 80
rain_s <- round(runif(n, 0, 18), 1)
serv_s <- rep(c(0, 1), length.out = n)
jams_s <- rpois(n, exp(0.20 + 0.10 * rain_s - 0.65 * serv_s))
south_gate <- data.frame(rain_s = rain_s, serv_s = serv_s, jams_s = jams_s)
new_day <- data.frame(rain_s = 12, serv_s = 0)

fit_s <- glm(jams_s ~ rain_s + serv_s, family = poisson, data = south_gate)
rr_s <- exp(coef(fit_s))
pred_12 <- predict(fit_s, newdata = new_day, type = "response")

round(rr_s, 3)
round(pred_12, 2)
#> (Intercept)      rain_s      serv_s 
#>       0.911       1.114       0.577 
#>    1 
#> 3.33 
```

=== step === concept
## Measure One Day's Scaled Error

Remember the line `summary(fit_p)` printed: R assumes the Poisson variance equals the mean. You should always test that assumption against the real data.

Look at two actual Harborview days first. On row 99 (`rain_mm = 10.0, serviced = 0`), crews logged `7` jams while the model expected `3.94`. Because expected variance equals `3.94`, the expected SD is \(\sqrt{3.94} = 1.985\), so that day sits \((7 - 3.94) / 1.985 = +1.54\) SDs above the mean.

On row 9 (`rain_mm = 9.7, serviced = 0`), crews logged `2` jams vs. `3.80` expected, giving \((2 - 3.80) / \sqrt{3.80} = -0.92\) SDs. That standardized error is the **Pearson residual**:

\[r_i = \frac{y_i - \hat{\mu}_i}{\sqrt{\hat{\mu}_i}}\]

```r
# Verify Pearson residuals on two single Harborview days
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
pearson_r <- residuals(fit_p, type = "pearson")

round(c(r99_obs = unname(jams[99]), r99_exp = unname(fitted(fit_p)[99]), r99_r = unname(pearson_r[99])), 2)
round(c(r9_obs = unname(jams[9]), r9_exp = unname(fitted(fit_p)[9]), r9_r = unname(pearson_r[9])), 2)
#> r99_obs r99_exp   r99_r 
#>    7.00    3.94    1.54 
#> r9_obs r9_exp   r9_r 
#>   2.00   3.80  -0.92 
```

Here `residuals(fit_p, type = "pearson")` computes every \(r_i\), and `fitted(fit_p)` returns the expected counts \(\hat{\mu}_i\). Both rows match our hand arithmetic exactly (`1.54` and `-0.92`).

=== step === concept
## Compute the Dispersion Ratio

Start by squaring the two residuals you just computed: row 99 gives `1.54^2 = 2.37`, and row 9 gives `(-0.92)^2 = 0.85`. Because \(r_i^2 = (y_i - \hat{\mu}_i)^2 / \hat{\mu}_i\) divides each day's observed squared error by its expected Poisson variance \(\hat{\mu}_i\), the squared Pearson residuals average close to `1.0` whenever the Poisson variance-equals-mean rule holds.

Summing them and dividing by `df.residual(fit_p)` (120 observations minus 3 fitted parameters = 117) gives the **Pearson dispersion ratio**:

\[\text{Dispersion} = \frac{\sum r_i^2}{\text{df}_{\text{residual}}}\]

```r
# Compute the Pearson dispersion ratio for Harborview Station
set.seed(14)
n <- 120
rain_mm <- round(runif(n, 0, 20), 1)
serviced <- rep(c(0, 1), length.out = n)
jams <- rpois(n, exp(0.25 + 0.11 * rain_mm - 0.65 * serviced))
turnstiles <- data.frame(rain_mm = rain_mm, serviced = serviced, jams = jams)

fit_p <- glm(jams ~ rain_mm + serviced, family = poisson, data = turnstiles)
pearson_r <- residuals(fit_p, type = "pearson")
sum_r2 <- sum(pearson_r^2)
df_res <- df.residual(fit_p)
round(c(sum_r2 = sum_r2, df = df_res, dispersion = sum_r2 / df_res), 3)
#>     sum_r2         df dispersion 
#>    115.521    117.000      0.987 
```

The squared Pearson residuals sum to `115.521` across `117` residual degrees of freedom, giving a dispersion ratio of `0.987`. Sitting right beside `1.0`, Harborview's observed spread matches what the Poisson model expects.

=== step === quiz
## Order the Dispersion Check Steps

Put these four actions in order to compute the Pearson dispersion ratio for a fitted Poisson GLM.

::reorder {"gate":true, "prompt":"Order the steps from first to last.", "ok":"Exact order! Fit the model, pull the Pearson residuals, sum their squares, then divide by the residual degrees of freedom.", "no":"Think from the inside out of sum(residuals(fit, type = \"pearson\")^2) / df.residual(fit)."}
- Fit the Poisson GLM to the equal-window count data.
- Extract Pearson residuals by dividing each error by the square root of its predicted mean.
- Square those Pearson residuals and sum them up.
- Divide the sum by the residual degrees of freedom.
::hint You cannot extract residuals until the model exists.
::hint Dividing by df.residual() is the final step that centers the healthy target at 1.0.

=== step === concept
## Catch Excess Variance at West Gate

What happens when a station has extra, unmeasured swings (like faulty card readers or unlogged stadium surges) on top of rainfall and servicing? Below, `west_gate` adds a random daily shock via `rnorm(n, 0, 0.60)` (mean 0, SD 0.60 on the log scale) inside the expected rate, across 120 identical 16-hour days.

<img src="www/lesson-diagrams/Modeling-Counts-with-Poisson-Regression/overdispersion-shock.webp" alt="A Harborview emerald transit turnstile cabinet with a narrow green bracket above it while amber shockwave arcs and flying tan commuter tickets burst far wider outside both sides" data-caption="Unmeasured shocks push real swings far outside the narrow green bracket a Poisson model assumes, making its intervals too narrow." class="lesson-intuition-img">

```r
# Compute the Pearson dispersion ratio when unmeasured shocks inflate variance
set.seed(21)
n <- 120
rain_w <- round(runif(n, 0, 20), 1)
serv_w <- rep(c(0, 1), length.out = n)
shock <- rnorm(n, 0, 0.60)
jams_w <- rpois(n, exp(0.25 + 0.11 * rain_w - 0.65 * serv_w + shock))
west_gate <- data.frame(rain_w = rain_w, serv_w = serv_w, jams_w = jams_w)

fit_w <- glm(jams_w ~ rain_w + serv_w, family = poisson, data = west_gate)
r_w <- residuals(fit_w, type = "pearson")
disp_w <- sum(r_w^2) / df.residual(fit_w)

round(c(sum_r2 = sum(r_w^2), df = df.residual(fit_w), dispersion = disp_w), 3)
round(summary(fit_w)$coefficients[, c("Estimate", "Std. Error")], 3)
#>     sum_r2         df dispersion 
#>    344.187    117.000      2.942 
#>             Estimate Std. Error
#> (Intercept)    0.656      0.128
#> rain_w         0.081      0.009
#> serv_w        -0.545      0.092
```

West Gate's squared Pearson residuals sum to `344.187` on `117` degrees of freedom, giving a dispersion ratio of `2.942` (nearly 3 times the variance a Poisson model allows). Excess variance above the Poisson mean is called **overdispersion**.

Here is the danger: `glm()` prints tiny standard errors (`0.009` for `rain_w`, `0.092` for `serv_w`) by assuming variance equals mean. Because standard errors scale with the square root of variance, they are understated by roughly \(\sqrt{2.942} \approx 1.72\) times, making intervals too narrow.

On ~100 observations, a dispersion ratio near `1.0` (`0.8` to `1.2`) looks healthy. Values well above `1.5` warn that standard Poisson intervals need a variance-adjusted repair.

=== step === quiz
## Diagnose a High Dispersion Ratio

You fit a Poisson GLM to 120 daily counts (all over identical 16-hour days) and get a Pearson dispersion ratio of `2.8`. What does that result tell you?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct! A ratio of 2.8 signals serious overdispersion: variance is almost 3 times the mean, so the Poisson standard errors are too narrow and a variance repair is needed.", "no":"A Poisson dispersion ratio should sit close to 1.0. A value of 2.8 means variance is much larger than the model assumes."}
- The fitted counts are guaranteed to drop below zero.
- Variance is smaller than the mean, so confidence intervals are too wide.
- Variance is nearly 3 times the mean, so Poisson standard errors are too narrow and a variance repair is needed.
- The model fits well because any ratio between 1 and 5 is healthy.
::hint Remember the log link already prevents negative fitted counts.
::hint When real noise exceeds what Poisson assumes, the reported standard errors underestimate uncertainty.

=== step === tryit
## Practice: Check Dispersion on North Gate

Now run the dispersion check yourself on `north_gate` (80 identical 16-hour days with an unmeasured daily shock). The model `fit_n` is already fitted for you. Fill in the two blanks to:

1. Store the Pearson residuals of `fit_n` in `r_n` using `residuals()` with `type = "pearson"`.
2. Compute the Pearson dispersion ratio `disp_n` using `sum()`, `^2`, and `df.residual()`.

```r
# Check the Poisson dispersion ratio on North Gate (80 equal 16-hour days)
set.seed(51)
n <- 80
rain_n <- round(runif(n, 0, 18), 1)
serv_n <- rep(c(0, 1), length.out = n)
shock <- rnorm(n, 0, 0.55)
jams_n <- rpois(n, exp(0.20 + 0.10 * rain_n - 0.65 * serv_n + shock))
north_gate <- data.frame(rain_n = rain_n, serv_n = serv_n, jams_n = jams_n)
fit_n <- glm(jams_n ~ rain_n + serv_n, family = poisson, data = north_gate)

r_n <- ____
disp_n <- ____

round(disp_n, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r_n|disp_n)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:disp_n[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\br_n\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r_n[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_n[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?resid(?:uals)?(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*,[ \\t]*(?:type\\s*=\\s*)?(?:\"pearson\"|'pearson')[ \\t]*[)])\\s*[)]|(?:(?:stats::)?resid(?:uals)?(?:\\.glm)?[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*,[ \\t]*(?:type\\s*=\\s*)?(?:\"pearson\"|'pearson')[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*disp_n[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual))[ \\t]*[)]|(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual)))[ \\t]*[)]|(?:[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual))[ \\t]*[)]|(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual)))))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual))[ \\t]*[)]|(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual)))[ \\t]*[)]|(?:[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n))[ \\t]*[)]|(?:(?:(?:[(][ \\t]*r_n[ \\t]*[)]|r_n)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|r_n[ \\t]*\\*[ \\t]*r_n)))[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual))[ \\t]*[)]|(?:(?:(?:stats::)?df\\.residual[ \\t]*[(][ \\t]*(?:object\\s*=\\s*)?fit_n[ \\t]*[)]|fit_n\\$df\\.residual))))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice catch! North Gate returns a dispersion ratio of 1.842, well above 1.0, showing clear overdispersion that standard Poisson intervals would understate.", "no":"Check both lines: extract residuals(fit_n, type = \"pearson\") into r_n, then divide sum(r_n^2) by df.residual(fit_n) (not mean())."}
::hint Use type = "pearson" inside residuals(fit_n, ...).
::hint Divide sum(r_n^2) by df.residual(fit_n) so you divide by residual degrees of freedom (77), not total rows (80).
::solution
```r
# Check the Poisson dispersion ratio on North Gate (80 equal 16-hour days)
set.seed(51)
n <- 80
rain_n <- round(runif(n, 0, 18), 1)
serv_n <- rep(c(0, 1), length.out = n)
shock <- rnorm(n, 0, 0.55)
jams_n <- rpois(n, exp(0.20 + 0.10 * rain_n - 0.65 * serv_n + shock))
north_gate <- data.frame(rain_n = rain_n, serv_n = serv_n, jams_n = jams_n)
fit_n <- glm(jams_n ~ rain_n + serv_n, family = poisson, data = north_gate)

r_n <- residuals(fit_n, type = "pearson")
disp_n <- sum(r_n^2) / df.residual(fit_n)

round(disp_n, 3)
#> [1] 1.842
```

=== step === concept
## What to Carry Forward

Keep this compact workflow at hand whenever you model non-negative integer counts recorded over equal-length windows:

| Task | Base R call |
| --- | --- |
| Fit log-link Poisson GLM | `glm(y ~ x1 + x2, family = poisson, data = d)` |
| Get rate ratios and 95% Wald CIs | `exp(coef(fit))` and `exp(confint.default(fit))` |
| Predict expected counts (always above 0) | `predict(fit, newdata = nd, type = "response")` |
| Check variance equals mean | `sum(residuals(fit, type = "pearson")^2) / df.residual(fit)` |

Two habits protect you from silent errors: make sure every observation covers the exact same time window before comparing raw counts, and check the Pearson dispersion ratio before trusting any Poisson standard error or confidence interval.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Core Documentation: stats::glm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html) covers the `glm()` formula interface, `family = poisson`, and default log link in base R.
- [UCLA OARC: Poisson Regression in R](https://stats.oarc.ucla.edu/r/dae/poisson-regression/) walks through fitting count models, interpreting incidence rate ratios, and checking model fit.
- [Penn State STAT 504: Poisson Regression](https://online.stat.psu.edu/stat504/lesson/9) explains the mean-equals-variance property, log-linear interpretation, and dispersion diagnostics.
- [Roback and Legler: Beyond Multiple Linear Regression, Chapter 4](https://bookdown.org/roback/bookdown-BeyondMLR/ch-poissonreg.html) provides applied count-data examples and residual checks for Poisson regression.

=== step === complete
## Well Done!

You can now fit a log-link Poisson GLM in base R for equal-window count data, turn log-scale slopes into multiplicative rate ratios with 95% Wald confidence intervals, and predict positive expected counts on the response scale.

You can also test the variance-equals-mean assumption using the Pearson dispersion ratio and spot when excess spread makes naive standard errors too narrow. Next, you will handle counts like West Gate and North Gate where dispersion climbs well above 1.0 and standard Poisson intervals need a variance repair.
