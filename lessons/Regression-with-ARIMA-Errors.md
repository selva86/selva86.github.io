---
title: "Dynamic Regression and Complex Seasonality Lesson 1: Fitting a regression with ARIMA errors"
description: "Separate regression errors from white-noise innovations, fit a regression with AR(1) errors in base R, check innovation residuals, and forecast with future predictors."
catalog_blurb: "Separate predictors from autocorrelated errors to build honest forecasts."
post_type: "LESSON"
curriculum_id: "5.70.1"
course_id: "ts-dynamic"
course_title: "Dynamic Regression and Complex Seasonality"
course_lesson: "1"
course_total: "6"
course_landing: "Dynamic-Regression-and-Complex-Seasonality-Course.html"
course_prev: ""
course_next: "Dynamic-Harmonic-Regression.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "12"
---

=== step === cover
## Fitting a regression with ARIMA errors

<img src="www/lesson-scenes/Regression-with-ARIMA-Errors.webp" alt="A wooden shipping crate pallet and a higher pallet of emerald sparkling water bottles both lifted above a rising dashed baseline, linked by a curved amber arrow showing carryover momentum." class="lesson-scene-img">

You schedule daily sparkling water pallets at a regional bottling plant using the afternoon high temperature. Yesterday was a mild 24 C day, so your straight-line regression predicted 172 pallets, yet supermarkets ordered 187 pallets, 15 pallets over.

That miss was not a fluke. Orders ran above the temperature line on 11 of the past 12 days, yet the model reports a tiny slope standard error of just 0.32 pallets per degree.

Why does a straight-line model miss multi-day streaks and act so certain about its slope, and how do you fix both in base R?

=== step === concept
## Meet the bottling plant log

Before touching any formula, look at the first six days of the plant log alongside predictions from a plain straight-line regression of pallets on temperature (`lm line`) and each day's error (`actual - lm line`):

| Day | Temperature (C) | Pallets shipped | `lm` line | Error (pallets) |
|---|---|---|---|---|
| 1 | 25 | 174 | 177.6 | -3.6 |
| 2 | 26 | 181 | 183.4 | -2.4 |
| 3 | 28 | 188 | 195.1 | -7.1 |
| 4 | 29 | 192 | 201.0 | -9.0 |
| 5 | 30 | 198 | 206.8 | -8.8 |
| 6 | 30 | 191 | 206.8 | -15.8 |

Notice the pattern right away: all six errors are negative, and the gap widens overall from -3.6 to -15.8. Across the full 36-day log, afternoon highs span 17 C to 31 C and shipments span 130 to 216 pallets.

Even when outside temperature drives orders, a plain regression line leaves out multi-day swings like store promotions, heat-wave restocking, or rival stockouts. Those swings spill into the errors one day after the next.

=== step === concept
## Fitting a plain line first

Start by running the plain linear regression on all 36 days so you can see the exact baseline numbers you started with.

```r
# Fit a plain linear regression of daily pallets on temperature
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_lm <- lm(pallets ~ temp_c)
round(summary(fit_lm)$coef, 3)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   31.124      8.003   3.889        0
#> temp_c         5.857      0.319  18.357        0
round(c(actual = pallets[36], fitted = unname(fitted(fit_lm)[36]),
        resid = unname(residuals(fit_lm)[36])), 2)
#> actual fitted  resid 
#> 187.00 171.69  15.31
```

The model estimates 5.857 extra pallets per extra degree Celsius, with a tiny standard error of 0.319 pallets per degree (`Pr(>|t|)` rounds to 0 because the exact p-value is near zero). On Day 36 (24 C), it predicts 171.69 pallets against 187 shipped, leaving a residual of +15.31 pallets.

Here `unname()` strips the `"36"` element label from each extracted value.

=== step === concept
## The streak inside the residuals

Looking at one day hides the real problem. Plotting every residual from the 36-day `lm()` fit in calendar order exposes long runs on the same side of zero.

<img src="www/lesson-diagrams/Regression-with-ARIMA-Errors/lm-residuals-streak.svg" alt="Bar chart of plain lm() residuals across 36 bottling days. Days 1 to 9 are all negative and days 25 to 33 are all positive, ending at plus 15.3 pallets on day 36." class="lesson-diagram">

Days 1 through 9 are all below zero (from -2.4 to -15.8 pallets). Days 25 through 33 are all above zero (from +3.2 to +15.0 pallets), and Day 36 finishes at +15.3 pallets.

That is **autocorrelation**: today's error is correlated with yesterday's error instead of bouncing independently around zero.

=== step === quiz
## Quick check: spotting dependent errors

In the plain `lm()` fit, Days 1 through 9 are all negative, Days 25 through 33 are all positive, and Day 36 finishes at +15.3 pallets.

Which **two** statements follow from those streaks?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Streaks mean yesterday's error helps predict today's error, and a plain line resets to zero instead of carrying that +15.3 gap forward.", "no":"Look at what multi-day runs tell you about independence and tomorrow's starting point. Select the two true statements."}
- Tomorrow's error is easier to guess when you know today's error.
- Each day gives completely fresh, unrelated information about the slope.
- A straight-line forecast that ignores today's +15.3 gap resets to zero error tomorrow.
- The slope estimate flips sign automatically once a streak lasts five days.
::hint Ask whether knowing nine days in a row ran above zero tells you anything about the next day.
::hint Plain `lm()` predicts only from `temp_c`; it never sees `residuals(fit_lm)`.

=== step === concept
## Measuring the streak with ACF and Ljung-Box

Your eyes spotted the streaks. Next, measure them formally using `acf()` for lag-by-lag correlation and `Box.test()` for an overall Ljung-Box test of independence.

```r
# Measure residual autocorrelation from plain lm() across lags
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
r_lm <- residuals(lm(pallets ~ temp_c))
round(acf(r_lm, lag.max = 5, plot = FALSE)$acf[2:6], 3)
#> [1] 0.636 0.531 0.451 0.315 0.238
Box.test(r_lm, lag = 8, type = "Ljung-Box")
#> 
#> 	Box-Ljung test
#> 
#> data:  r_lm
#> X-squared = 43.019, df = 8, p-value = 8.714e-07
```

Selecting `[2:6]` skips lag 0 (which is always 1.0) so you read lags 1 through 5. With 36 days, the rough 95% white-noise (independent random errors) bound is `+/- 1.96 / sqrt(36) = +/- 0.327`.

Lag 1 hits `0.636` (nearly double the noise bound), lag 2 is `0.531`, and lag 3 is `0.451`, while lags 4 (`0.315`) and 5 (`0.238`) fall back inside the bound.

The Ljung-Box test across the first 8 lags (`df = 8`, covering lags 1 to 8) reports `X-squared = 43.019` with `p = 8.714e-07`, far below 0.05, confirming that these residuals are not independent noise.

=== step === widget
## Watch autocorrelation break confidence intervals

To see why correlated errors wreck plain `lm()` standard errors, try a controlled 60-day simulation where the true slope is 1 and `x` is a standardized time index. The widget runs 2,000 simulated studies as you dial lag-1 correlation `phi` from 0 to 0.92.

The dial opens at `phi = 0.64` (matching the bottling plant's lag-1 ACF of `0.636`); drag it between `none` (`phi = 0.00`) and `severe` (`phi = 0.92`).

In the top chart, watch interval coverage (orange line: share of 95% intervals catching slope 1) and R-squared (dashed blue line). Below it, watch individual 95% interval bars turn orange when they miss the green truth line.

::widget assumption-dial {"assumption":"autocorrelation","start":7,"seed":21}

You can also click Run in the widget's built-in base-R block below (where `sev <- 1` sets `phi = 0.92`) to reproduce the far-right end of the dial in pure base R.

=== step === quiz
## Check: what breaks under correlated errors?

When neighboring errors move together (`phi` rises from `0.00` to `0.92`), you want to know whether plain `lm()`'s 95% slope interval and R-squared warn you about the trouble.

What happens as `phi` climbs toward `0.92`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Plain lm() counts correlated days as if they were fresh observations, so coverage collapses far below 95% while R-squared stays steady or climbs.", "no":"Watch both lines in the simulation above: the orange coverage line falls steeply, while the dashed blue R-squared line does not fall."}
- Both 95% interval coverage and R-squared collapse toward zero.
- 95% interval coverage drops far below 95%, while R-squared stays steady or climbs.
- R-squared collapses immediately, while 95% interval coverage holds at 95%.
::hint An error streak makes day-to-day misses drift smoothly instead of scattering randomly, so the fit looks quieter rather than noisier.
::hint Recall what happened in the simulation when `phi` rose toward `0.92`: correlated error streaks made `lm()` confidence intervals too tight, so many missed the true slope even while R-squared climbed.

=== step === concept
## Two errors, not one

::prose-only concrete Day 35 to Day 36 arithmetic breakdown before the diagram and formal model

To fix plain `lm()`, split each day's gap from the line into yesterday's carryover plus today's fresh surprise, and estimate the line and that AR(1) error process together.

Back at the bottling plant, preview how that split works on Day 35 and Day 36 using the joint fit we are about to run (`intercept = 39.8407`, `slope = 5.5346`, carryover fraction `phi = 0.7210`):

- Day 35 (`23 C`): temperature line gives `39.8407 + 5.5346 * 23 = 167.14`, actual is `168`, so the **gap from the line** is **+0.86** pallets.
- Day 36 (`24 C`): temperature line gives `39.8407 + 5.5346 * 24 = 172.67`, actual is `187`, so the **gap from the line** is **+14.33** pallets.
- Carryover from Day 35: `0.7210 * (+0.86) = +0.62` pallets.
- Fresh surprise on Day 36: `14.33 - 0.62 = +13.71` pallets.

=== step === concept
## Writing the two-error model

That Day 35 to Day 36 split generalizes to every day `t` in two short equations:

- `y_t = b0 + b1 * x_t + eta_t`, where `b0` is the intercept, `b1` is the slope, `y_t` is daily pallets, and `x_t` is temperature (`temp_c`).
- `eta_t = phi * eta_{t-1} + e_t`, where `phi` is the fraction of yesterday's error carried into day `t`.

The first error, `eta_t`, is the **regression error**: the gap between actual orders and the straight line, allowed to streak across days. The second error, `e_t`, is the **innovation**: today's fresh white-noise surprise left after subtracting yesterday's carryover `phi * eta_{t-1}`.

<img src="www/lesson-diagrams/Regression-with-ARIMA-Errors/two-error-anatomy.svg" alt="Flow diagram splitting Day 36 orders of 187 pallets into the regression part (172.67) and regression error eta (plus 14.33), then splitting eta into Day 35 carryover (plus 0.62) and fresh white-noise innovation e (plus 13.71)." class="lesson-diagram">

=== step === quiz
## Quick check: naming the two errors

Fill in the two terms that separate the error that can streak from the fresh noise.

::fill-blank {"gate":true, "prompt":"In a regression with AR(1) errors, the ___ error eta_t can streak from day to day, while the ___ e_t is fresh white noise left after subtracting phi times yesterday's error.", "blanks":["regression","innovation"], "bank":["regression","innovation","slope","intercept"], "ok":"Spot on. The regression error eta_t holds the day-to-day streak; subtracting phi times eta_{t-1} leaves the white-noise innovation e_t.", "no":"Match each slot to the two equations: pallets minus the line is eta_t, and eta_t minus carryover is e_t."}
::hint One blank names the gap from the straight line (`b0 + b1 * temp_c_t`).
::hint The other blank names the brand-new surprise left each day after removing carryover.

=== step === quiz
## Estimate tomorrow's carryover

Suppose Day 36 finishes with a regression error of `eta_36 = +14.33` pallets, and the fitted AR(1) carryover is `phi = 0.721`.

Slide to estimate how many pallets of **error momentum** (`phi * eta_36`) carry into Day 37.

::slider-guess {"gate":true, "min":0, "max":16, "step":0.1, "start":5, "answer":10.3, "tol":0.6, "label":"Day 37 error momentum (pallets)", "unit":" pallets", "ok":"Yes: 0.721 times 14.33 is 10.33 pallets. Tomorrow starts roughly 10 pallets above the temperature line before any fresh surprise arrives.", "no":"Multiply 0.721 by 14.33 (just under three quarters of 14.33)."}
::hint `0.75 * 14` is `10.5`, and `0.721` is slightly smaller than `0.75`.
::hint Aim right around `10.3` pallets.

=== step === concept
## Fitting both parts together in base R

Instead of fitting `lm()` first and guessing `phi` separately, let `stats::arima()` estimate `b0`, `b1`, and `phi` jointly using maximum likelihood (choosing parameter values that make the observed data most likely).

```r
# Fit regression with AR(1) errors jointly in base R
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
fit_ar
#> 
#> Call:
#> arima(x = pallets, order = c(1, 0, 0), xreg = temp_c)
#> 
#> Coefficients:
#>          ar1  intercept  temp_c
#>       0.7210    39.8407  5.5346
#> s.e.  0.1246    13.2620  0.5186
#> 
#> sigma^2 estimated as 27.87:  log likelihood = -111.34,  aic = 230.69
```

Two arguments do the work: `order = c(1, 0, 0)` gives `eta_t` an AR(1) error process with zero differencing and zero moving-average terms, and `xreg = temp_c` passes the predictor column.

Read the key numbers straight off the output: `ar1` (`phi`) is `0.7210` (s.e. `0.1246`), `intercept` is `39.8407`, `temp_c` is `5.5346` pallets per degree (s.e. `0.5186`), and the innovation variance `sigma^2` is `27.87` (so a typical fresh surprise is `sqrt(27.87) = 5.28` pallets).

=== step === quiz
## Quick check: reading the arima() output

In the `arima(pallets, order = c(1, 0, 0), xreg = temp_c)` output (`ar1 = 0.7210`, `intercept = 39.8407`, `temp_c = 5.5346`, `sigma^2 = 27.87`), which number estimates the day-to-day error carryover fraction `phi`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. ar1 = 0.7210 is the estimated AR(1) carryover fraction phi, while temp_c is the temperature slope and sigma^2 is the innovation variance.", "no":"Match each label in the output: ar1 is the lag-1 error carryover, temp_c is pallets per degree C, and sigma^2 is the innovation variance."}
- `ar1` (`0.7210`)
- `temp_c` (`5.5346`)
- `sigma^2` (`27.87`)
::hint Look for the autoregressive error term in the `Coefficients:` table.
::hint `temp_c` is the regression slope (`b1`), not the error carryover.

=== step === concept
## Why joint phi differs from plain lm()'s ACF

::prose-only reconciling joint MLE phi against plain lm sample ACF and noting the tidy fable wrapper

In a stationary AR(1) error series, `phi` is the theoretical lag-1 correlation. Here `0.7210` sits slightly above the earlier `0.636` sample lag-1 ACF because `0.636` came from plain `lm()` residuals in 36 days, whereas `arima()` estimates `phi` jointly with the regression line by maximum likelihood.

The output's `log likelihood` (`-111.34`) and `aic` (`230.69`) are model-fit scores used when comparing candidate `(p, d, q)` error orders, which we set aside here.

In the tidy `fable` package, `fable::ARIMA(pallets ~ temp_c + pdq(1, 0, 0) + PDQ(0, 0, 0))` wraps the same joint model.

=== step === concept
## Extracting slope SEs and 95% intervals

Before comparing the two models side by side, pull the AR(1) slope, its standard error, and both 95% confidence intervals directly from the fitted objects.

```r
# Extract the AR(1) slope SE and both 95% confidence intervals
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_lm <- lm(pallets ~ temp_c)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
b1_ar <- unname(fit_ar$coef["temp_c"])
se_ar <- unname(sqrt(diag(fit_ar$var.coef))["temp_c"])
round(c(lo95 = b1_ar - 1.96 * se_ar, hi95 = b1_ar + 1.96 * se_ar), 2)
#> lo95 hi95 
#> 4.52 6.55 
round(confint(fit_lm)["temp_c", ], 2)
#>  2.5 % 97.5 % 
#>   5.21   6.51 
```

The AR(1) 95% confidence interval for the temperature slope runs from `4.52` to `6.55` pallets per degree C, compared with `[5.21, 6.51]` from plain `lm()`. Accounting for error streaks noticeably widens the plausible slope range, especially on the lower end.

`fit_ar$var.coef` stores the variance-covariance matrix for the fitted parameters, with each parameter's variance on the diagonal. Calling `diag()` pulls those diagonal variances, and `sqrt()` turns them into standard errors before `["temp_c"]` selects the slope.

`unname()` strips the `"temp_c"` label so `b1_ar` and `se_ar` stay plain numbers. On the last line, the trailing comma in `["temp_c", ]` keeps the `"temp_c"` row and selects both its lower and upper columns.

Notice that the two intervals use different reference distributions. `confint(fit_lm)` uses the exact `t` distribution (`36 - 2 = 34` degrees of freedom), whereas `b1_ar +/- 1.96 * se_ar` uses the large-sample normal interval around the maximum-likelihood estimate.

=== step === concept
## Comparing plain lm() and AR(1) slope intervals

Put both fits side by side to see what accounting for carryover does to the temperature slope and its uncertainty:

| Model | Slope (pallets per C) | Slope SE | 95% CI |
|---|---|---|---|
| Plain `lm()` | `5.857` | `0.319` | `[5.21, 6.51]` |
| AR(1) errors | `5.535` | `0.519` | `[4.52, 6.55]` |

Modeling carryover shifts the slope modestly from `5.857` to `5.535` pallets per degree (and pivots the intercept up from `31.124` to `39.841`) because neighboring days are reweighted instead of treated as independent.

The bigger change is uncertainty: the slope SE jumps **63%** from `0.319` to `0.519`, stretching the 95% confidence interval from `[5.21, 6.51]` (width `1.30`) to `[4.52, 6.55]` (width `2.03`). Plain `lm()` only looked sharper because it counted days in a streak as 36 fresh, independent draws.

=== step === quiz
## Quick check: why did the slope SE jump?

When you switched from plain `lm()` to AR(1) errors, the slope standard error jumped from `0.319` to `0.519` pallets per degree.

Why did accounting for carryover make that slope standard error larger?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because neighboring errors move together, 36 correlated days carry less independent evidence about the slope than 36 truly independent days.", "no":"Think back to the autocorrelation streaks: when consecutive days move together, do you get as much fresh information per day as when errors are independent?"}
- Fitting an AR(1) error model always leaves larger one-day prediction misses.
- Thirty-six correlated days carry less independent evidence about the slope than 36 independent days.
- Switching from a t interval to a normal interval forces the standard error up.
::hint Ask how much brand-new information Day 2 gives you if its error mostly repeats Day 1.
::hint Consecutive days that drift together partially repeat the same swing, giving less fresh evidence about the slope.

=== step === concept
## Why one-day error SD shrinks while slope SE grows

Wait: if modeling carryover made the slope SE go up (`0.319` to `0.519`), what happens to the one-day error SD? Compare plain `lm()`'s residual SD (`summary(fit_lm)$sigma`) against `fit_ar`'s innovation SD (`sqrt(fit_ar$sigma2)`) directly:

```r
# Compare one-day error SD from plain lm() and AR(1) errors
temp_c <- c(25,26,28,29,30,30,30,30,31,26,26,26,24,22,22,22,21,18,18,18,17,18,21,23,23,25,26,26,27,29,30,27,26,25,23,24)
pallets <- c(174,181,188,192,198,191,198,199,209,187,187,180,173,160,163,159,154,134,130,133,131,133,149,156,169,182,188,196,194,216,216,202,192,176,168,187)
fit_lm <- lm(pallets ~ temp_c)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
round(c(lm_resid_sd = summary(fit_lm)$sigma,
        ar1_innov_sd = sqrt(fit_ar$sigma2)), 2)
#>  lm_resid_sd ar1_innov_sd 
#>         7.47         5.28 
```

Plain `lm()` hides day-to-day carryover inside its leftover error, producing `lm_resid_sd = 7.47` pallets. Once `fit_ar` explains carryover with `0.721 * eta_{t-1}`, only the smaller fresh daily innovation remains (`ar1_innov_sd = 5.28` pallets).

Those two numbers answer different questions: `5.28` measures tomorrow's unpredictable shock once you know today's miss, while the slope SE of `0.519` measures how uncertain the long-run temperature slope is across correlated streaks.

=== step === quiz
## Match each piece to its role

Pair each argument or symbol with the exact job it does in a regression with AR(1) errors.

::match {"gate":true, "prompt":"Match each term on the left to its role on the right.", "pairs":[["xreg","Passes the external predictor column into arima()"],["order = c(1, 0, 0)","Specifies an AR(1) process for the errors"],["eta_t","Regression error that can stay correlated across days"],["e_t","White-noise innovation after removing carryover"]], "ok":"All four matched cleanly. Keeping xreg, order, eta_t, and e_t distinct prevents most dynamic-regression mistakes.", "no":"Check whether each item controls the predictor side, the AR(1) specification, the raw gap from the line, or the leftover white noise."}
::hint `xreg` stands for external regressors.
::hint `eta_t` is the gap from the regression line; `e_t` is what remains after subtracting `phi * eta_{t-1}`.

=== step === tryit
## Try it: fit the AR(1) regression yourself

Fit a regression of `pallets` on `temp_c` with AR(1) errors using `arima()`, store the fitted object in `fit_ar`, and print it to inspect `ar1`, `temp_c`, and their standard errors.

```r
# Fit a regression of pallets on temp_c with AR(1) errors
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)

fit_ar <- arima(____, order = ____, xreg = ____)
fit_ar
```

::check {"regex":"^(?=[\\s\\S]*\\bfit_ar\\b)(?=[\\s\\S]*\\barima\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?arima\\s*[(]\\s*(?:(?:x\\s*=\\s*)?pallets\\s*,\\s*(?:order\\s*=\\s*)?c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]\\s*,\\s*xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])|(?:x\\s*=\\s*)?pallets\\s*,\\s*xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])\\s*,\\s*(?:order\\s*=\\s*)?c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]|order\\s*=\\s*c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]\\s*,\\s*(?:x\\s*=\\s*)?pallets\\s*,\\s*xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])|order\\s*=\\s*c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]\\s*,\\s*xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])\\s*,\\s*(?:x\\s*=\\s*)?pallets|xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])\\s*,\\s*(?:x\\s*=\\s*)?pallets\\s*,\\s*(?:order\\s*=\\s*)?c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]|xreg\\s*=\\s*(?:temp_c|(?:base::)?as\\.matrix\\s*[(]\\s*temp_c\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|(?:base::)?matrix\\s*[(]\\s*temp_c\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*36L?)?|nrow\\s*=\\s*36L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|36L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*(?:temp_c[ \\t]*=[ \\t]*)?temp_c[ \\t]*[)])\\s*,\\s*order\\s*=\\s*c\\s*[(]\\s*1L?\\s*,\\s*0L?\\s*,\\s*0L?\\s*[)]\\s*,\\s*(?:x\\s*=\\s*)?pallets)(?:\\s*,\\s*include\\.mean[ \\t]*=[ \\t]*(?:TRUE|T)\\b(?:\\s*,\\s*method\\s*=\\s*(?:\"CSS-ML\"|\\x27CSS-ML\\x27|\"ML\"|\\x27ML\\x27))?|\\s*,\\s*method\\s*=\\s*(?:\"CSS-ML\"|\\x27CSS-ML\\x27|\"ML\"|\\x27ML\\x27)(?:\\s*,\\s*include\\.mean[ \\t]*=[ \\t]*(?:TRUE|T)\\b)?)?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! You fitted the AR(1) error model jointly with ar1 = 0.7210 and temp_c = 5.5346 (s.e. 0.5186).","no":"Pass pallets as the first argument, c(1, 0, 0) as order, and temp_c as xreg, and assign the result once to fit_ar."}
::hint The outcome series `pallets` comes first, and the predictor `temp_c` goes into `xreg`.
::hint An AR(1) error process with no differencing and no moving-average term uses `c(1, 0, 0)`.
::solution
```r
# Fit a regression of pallets on temp_c with AR(1) errors
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)

fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
fit_ar
```

=== step === concept
## Checking the right residuals: innovations, not eta

Fitting an AR(1) error model only helps if the leftover noise really looks like white noise. Crucially, `residuals(fit_ar)` returns the **innovations** `e_t` (already cleaned of `phi * eta_{t-1}`), not the raw regression errors `eta_t`.

On Day 36, `eta_36 - 0.721 * eta_35 = 14.33 - 0.721 * 0.86 = 14.33 - 0.62 = +13.71`, and `residuals(fit_ar)[36]` equals that exact `+13.71`. Now check lags 1 to 5 and run Ljung-Box on `e_ar`:

```r
# Check innovations e_t for leftover autocorrelation
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
e_ar <- as.numeric(residuals(fit_ar))
round(acf(e_ar, lag.max = 5, plot = FALSE)$acf[2:6], 3)
#> [1] -0.091  0.105  0.030 -0.046  0.197
Box.test(e_ar, lag = 8, type = "Ljung-Box", fitdf = 1)
#> 
#> 	Box-Ljung test
#> 
#> data:  e_ar
#> X-squared = 2.865, df = 7, p-value = 0.8972
```

Lag 1 drops from `0.636` down to `-0.091`, and every autocorrelation from lag 1 through lag 5 sits comfortably inside the 95% noise bound (`+/- 0.327`). Above, `as.numeric()` converts `residuals(fit_ar)` from a time-series object into a plain numeric vector before passing it to `acf()` and `Box.test()`.

Passing `fitdf = 1` subtracts 1 degree of freedom for the estimated `ar1` parameter, leaving `df = 8 - 1 = 7` and `p = 0.8972`, completely consistent with white noise. Only AR and MA error terms count toward `fitdf`, not regression coefficients like `intercept` and `temp_c`.

=== step === concept
## Before and after adding AR(1) errors

Every diagnostic shifts toward a more honest fit once the error carryover is modeled directly:

| Diagnostic | Plain `lm()` | AR(1) errors (`fit_ar`) |
|---|---|---|
| Lag-1 ACF of checked residuals | `0.636` | `-0.091` |
| Lag-2 ACF of checked residuals | `0.531` | `0.105` |
| Ljung-Box `X-squared` (lag 8) | `43.019` (`df = 8`) | `2.865` (`df = 7`) |
| Ljung-Box `p-value` | `8.714e-07` | `0.8972` |
| Temperature slope `SE` | `0.319` | `0.519` |
| One-day error SD (pallets) | `7.47` | `5.28` |

You should never expect `eta_t` itself to look like white noise; its job is to hold the persistent swings. It is the **innovations** `e_t` returned by `residuals(fit_ar)` that must pass the white-noise check.

=== step === quiz
## Predict what this diagnostic checks

Read the call below before checking its output. What is it actually testing?

::predict {"correct":2, "gate":true, "code":"Box.test(residuals(fit_ar), lag = 8, type = \"Ljung-Box\", fitdf = 1)", "ok":"Right. residuals(fit_ar) extracts the cleaned innovations e_t, and fitdf = 1 adjusts degrees of freedom for the estimated ar1 parameter.", "no":"Remember what residuals(fit_ar) returns in base R: it returns the white-noise innovations e_t, not temp_c or raw eta_t."}
- Whether temperature itself is uncorrelated from day to day.
- Whether the innovations e_t still have leftover autocorrelation after fitting AR(1) errors.
- Whether the regression error eta_t equals zero on every historical day.
::hint `Box.test()` checks autocorrelation in whatever vector you pass inside it.
::hint For an `arima()` object, `residuals()` already strips out `phi * eta_{t-1}`.

=== step === concept
## Building Day 37's forecast by hand

::prose-only worked Day 37 hand calculation introducing forecast momentum before calling predict()

With white-noise innovations confirmed, the model is ready to forecast Days 37, 38, and 39. Note that forecasting requires future values of `temp_c`, such as a 3-day weather forecast (`28, 29, 27 C`); forecasting unknown future predictors themselves is a separate step.

On Day 37 (`28 C`), the forecast adds two pieces:

- Regression part: `39.8407 + 5.5346 * 28 = 194.81` pallets.
- Error momentum (`phi * eta_36`, 1 day ahead, where `eta_36` is Day 36's gap above the line): `0.7210 * 14.33 = +10.33` pallets.
- Total Day 37 forecast: `194.81 + 10.33 = 205.14` pallets (and the expected fresh surprise `e_37` is `0`).

=== step === concept
## Forecasting Days 37 to 39 with predict()

Run `predict()` with `newxreg = future_temp` and `n.ahead = 3` to compute all three days and their 95% prediction intervals at once (`as.numeric()` strips the time-series class for a plain table).

```r
# Forecast 3 days ahead using future temperatures and AR(1) momentum
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
future_temp <- c(28, 29, 27)
fc <- predict(fit_ar, n.ahead = 3, newxreg = future_temp)
data.frame(
  day = 37:39, temp_c = future_temp,
  pred = round(as.numeric(fc$pred), 2), se = round(as.numeric(fc$se), 2),
  lo95 = round(as.numeric(fc$pred - 1.96 * fc$se), 2),
  hi95 = round(as.numeric(fc$pred + 1.96 * fc$se), 2)
)
#>   day temp_c   pred   se   lo95   hi95
#> 1  37     28 205.14 5.28 194.79 215.49
#> 2  38     29 207.79 6.51 195.04 220.55
#> 3  39     27 194.65 7.06 180.80 208.49
```

Day 37 forecasts `205.14` pallets (95% prediction interval `[194.79, 215.49]`), matching the hand calculation. Day 38 rises to `207.79` on warmer `29 C` heat, and Day 39 eases to `194.65` on cooler `27 C` while `se` widens from `5.28` to `6.51` to `7.06`.

Always pass `n.ahead` equal to the number of future periods (here, `n.ahead = 3`). Even when `newxreg` holds 3 future values (vector or matrix), `predict()` (the `predict.Arima()` method) defaults to `n.ahead = 1` and silently recycles Day 37's 1-step momentum onto Days 38 and 39 while returning only a single `se`.

=== step === concept
## How momentum fades over Days 37 to 39

Now step back to see how Day 36's carryover momentum decays across the 3-day horizon while fresh forecast uncertainty stacks up:

| Future day | Carryover momentum (`phi = 0.721`) | Forecast `se` (pallets) |
|---|---|---|
| Day 37 | `+10.33` | `5.28` |
| Day 38 | `0.721 * 10.33 = +7.45` | `6.51` |
| Day 39 | `0.721 * 7.45 = +5.37` | `7.06` |

Each extra day multiplies the leftover momentum by `0.721`, pulling the error forecast steadily back toward zero. Meanwhile, each extra day adds another unknown white-noise surprise `e_t`, so `se` widens from `5.28` to `6.51` to `7.06` pallets.

=== step === quiz
## Quick check: how momentum and uncertainty change

As `fit_ar` forecasts farther ahead from Day 37 to Day 39, what happens to yesterday's error momentum and the forecast standard error (`se`)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Each day multiplies carryover by phi = 0.721 so momentum fades toward zero, while fresh unknown surprises stack up and widen se.", "no":"Look at the 3-day pattern: multiplying by 0.721 shrinks carryover each step, while adding new unknown daily surprises widens forecast se."}
- Carryover momentum grows larger each day while forecast se shrinks.
- Carryover momentum fades toward zero while forecast se widens.
- Both carryover momentum and forecast se stay constant across all three days.
::hint Multiplying `+10.33` by `0.721` each day makes the number smaller or larger?
::hint Does forecasting three days ahead have more or less uncertainty than forecasting tomorrow?

=== step === concept
## Day 37 forecast: plain lm() vs AR(1) errors

Now compare `fit_ar` against plain `lm()` on Day 37 (`28 C`) to see both the point forecast and the 95% prediction interval side by side:

```r
# Compare Day 37 forecast and 95% prediction interval from plain lm()
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_lm <- lm(pallets ~ temp_c)
round(predict(fit_lm, newdata = data.frame(temp_c = 28), interval = "prediction"), 2)
#>      fit    lwr    upr
#> 1 195.12 179.59 210.66
```

Plain `lm()` forecasts `195.12` pallets (10 pallets below `fit_ar`'s `205.14` forecast, risking a shortage!) with a wider 95% prediction interval `[179.59, 210.66]` (width `31.1`) than `fit_ar`'s `[194.79, 215.49]` (width `20.7`).

The *slope* confidence interval widened under `fit_ar` (from `[5.21, 6.51]` to `[4.52, 6.55]`, with SE `0.319` to `0.519`) because accounting for correlated errors removes fake certainty about the long-run slope.

Meanwhile, Day 37's 1-step *prediction* interval narrowed because using Day 36's known regression error (`eta_36 = +14.33`, carrying `+10.33` pallets of momentum into Day 37) cuts tomorrow's typical surprise from plain `lm()`'s residual SD of `7.47` to `fit_ar`'s innovation SD of `5.28`.

=== step === tryit
## Try it: forecast the next 3 days

Forecast 3 days ahead from `fit_ar` using `future_temp` with `predict()`, store the result in `fc`, and print `round(fc$pred, 2)`.

```r
# Forecast pallets for Days 37 to 39 (28, 29, and 27 C)
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
future_temp <- c(28, 29, 27)

fc <- predict(____, n.ahead = ____, newxreg = ____)
round(fc$pred, 2)
```

::check {"regex":"^(?=[\\s\\S]*\\bfc\\b)(?=[\\s\\S]*\\bpredict\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fc[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fc[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fc[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_ar\\s*,\\s*(?:n\\.ahead\\s*=\\s*)?(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])\\s*,\\s*(?:newxreg\\s*=\\s*)?(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])|(?:object\\s*=\\s*)?fit_ar\\s*,\\s*newxreg\\s*=\\s*(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])\\s*,\\s*(?:n\\.ahead\\s*=\\s*)?(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])|n\\.ahead\\s*=\\s*(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_ar\\s*,\\s*(?:newxreg\\s*=\\s*)?(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])|n\\.ahead\\s*=\\s*(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])\\s*,\\s*newxreg\\s*=\\s*(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_ar|newxreg\\s*=\\s*(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_ar\\s*,\\s*(?:n\\.ahead\\s*=\\s*)?(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])|newxreg\\s*=\\s*(?:(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])|(?:base::)?as\\.matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*[)]|(?:base::)?matrix\\s*[(]\\s*(?:future_temp|c\\s*[(]\\s*28\\s*,\\s*29\\s*,\\s*27\\s*[)])\\s*,\\s*(?:ncol\\s*=\\s*1L?(?:\\s*,\\s*nrow\\s*=\\s*3L?)?|nrow\\s*=\\s*3L?(?:\\s*,\\s*ncol\\s*=\\s*1L?)?|3L?\\s*,\\s*1L?)\\s*[)]|(?:base::)?cbind[ \\t]*[(][ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)]|(?:base::)?data\\.frame[ \\t]*[(][ \\t]*temp_c[ \\t]*=[ \\t]*(?:future_temp|c[ \\t]*[(][ \\t]*28[ \\t]*,[ \\t]*29[ \\t]*,[ \\t]*27[ \\t]*[)])[ \\t]*[)])\\s*,\\s*(?:n\\.ahead\\s*=\\s*)?(?:3L?|3\\.0+|(?:base::)?length[ \\t]*[(][ \\t]*future_temp[ \\t]*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_ar)(?:\\s*,\\s*se\\.fit\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Great job! Your 3-day forecasts are 205.14, 207.79, and 194.65 pallets, carrying Day 36 error momentum forward while decaying toward the temperature line.","no":"Call predict() on fit_ar with n.ahead = 3 and newxreg = future_temp, and assign the result once to fc."}
::hint `predict.Arima` uses `newxreg`, not `newdata`.
::hint Set `n.ahead = 3` so R advances the error momentum across Days 37, 38, and 39.
::solution
```r
# Forecast pallets for Days 37 to 39 (28, 29, and 27 C)
temp_c <- c(25, 26, 28, 29, 30, 30, 30, 30, 31, 26, 26, 26,
            24, 22, 22, 22, 21, 18, 18, 18, 17, 18, 21, 23,
            23, 25, 26, 26, 27, 29, 30, 27, 26, 25, 23, 24)
pallets <- c(174, 181, 188, 192, 198, 191, 198, 199, 209, 187, 187, 180,
             173, 160, 163, 159, 154, 134, 130, 133, 131, 133, 149, 156,
             169, 182, 188, 196, 194, 216, 216, 202, 192, 176, 168, 187)
fit_ar <- arima(pallets, order = c(1, 0, 0), xreg = temp_c)
future_temp <- c(28, 29, 27)

fc <- predict(fit_ar, n.ahead = 3, newxreg = future_temp)
round(fc$pred, 2)
```

=== step === quiz
## Put the full workflow in order

Drag the four stages into the order you run them on a new time-series regression problem.

::reorder {"gate":true, "prompt":"Order the workflow from initial baseline check to final forecast.", "ok":"Exact sequence: diagnose plain lm(), fit the joint AR(1) error model, verify white-noise innovations with fitdf = 1, and then forecast with future x.", "no":"Start by proving the baseline residuals are autocorrelated, and save forecasting until after you verify the innovations are white noise."}
- Fit plain lm() and check residuals with acf() and Box.test()
- Fit the joint model with arima(y, order = c(1, 0, 0), xreg = x)
- Verify residuals(fit_ar) look like white noise using fitdf = 1
- Forecast h future periods with predict(fit_ar, n.ahead = h, newxreg = future_x)
::hint Never forecast before verifying the model's innovations pass the Ljung-Box check.
::hint You only need `arima()` after the baseline `lm()` check shows leftover streaks.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Chapter 10: Dynamic regression models](https://otexts.com/fpp3/dynamic.html)
- R Core Team. [stats::arima: ARIMA Modelling of Time Series](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html)
- R Core Team. [stats::predict.Arima: Forecast from ARIMA Fits](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.arima.html)
- R Core Team. [stats::Box.test: Box-Pierce and Ljung-Box Tests](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/box.test.html)

=== step === complete
## What you can do now

You can separate a regression error (`eta_t`, which can streak across days) from a white-noise innovation (`e_t`). You also know why plain `lm()` understates slope standard errors and drops yesterday's momentum when errors are positively autocorrelated.

In base R, you can fit the joint model with `arima(y, order = c(1, 0, 0), xreg = x)`, check `residuals(fit_ar)` with `acf()` and `Box.test(..., fitdf = 1)`, and forecast `h` future periods with `predict(..., n.ahead = h, newxreg = future_x)`, building 95% prediction intervals with `pred +/- 1.96 * se`.
