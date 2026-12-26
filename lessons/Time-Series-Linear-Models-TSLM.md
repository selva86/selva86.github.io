---
title: "Time Series Regression Lesson 1: Fitting a trend line with TSLM"
description: "Fit a straight trend line to a monthly time series with lm(y ~ t), forecast future months, and diagnose autocorrelated residuals with ACF and Durbin-Watson."
catalog_blurb: "Fit a trend line, forecast ahead, and spot correlated errors."
post_type: "LESSON"
curriculum_id: "5.40.1"
course_id: "ts-regression"
course_title: "Time Series Regression"
course_lesson: "1"
course_total: "6"
course_landing: "Time-Series-Regression-Course.html"
course_prev: ""
course_next: "Trend-and-Seasonal-Dummy-Variables.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
---

=== step === cover
## Fitting a trend line with TSLM
<img src="www/lesson-scenes/Time-Series-Linear-Models-TSLM.webp" alt="Open hardcover library book showing a straight rising trend line inside a narrow dashed amber band while an emerald wave of monthly checkouts swings outside it" class="lesson-scene-img">

Over 48 months, a municipal library branch watched monthly digital-ebook checkouts climb from 1,489 loans to 2,842 loans.

A straight trend line captures 90.5% of that movement, so the library board trusts its tight forecast range and narrow growth estimate: about 30.9 extra loans a month, give or take 3.

Yet actual checkouts stay above that ruler-straight line for nearly a year, then dip below it for another year. Why can a trend line look remarkably tight while its intervals still overstate how sure we are?

=== step === concept
## Turn calendar order into a time index

Before fitting a line to 48 months, look at just four consecutive months of ebook checkouts: `1410`, `1430`, `1480`, and `1500`.

To regress checkouts `y` on time, number the observations in order: `t = 1, 2, 3, 4`. That numeric counter is the **time index**, and fitting ordinary regression `y = b0 + b1 * t + e` (intercept `b0`, slope `b1`, error `e`) against it gives a **time-series linear model (TSLM)**.

In tidy forecasting workflows, `fable::TSLM(y ~ trend())` is a clean wrapper around base R's `lm(y ~ t)`. Both estimate the same straight line by least squares.

Run the four-month fit below. `coef()` pulls the intercept and slope, `fitted()` computes the line's height at each month, and `residuals()` gives actual minus fitted.

```r
# Fit a straight trend line to four months of library digital-ebook checkouts
toy <- data.frame(t = 1:4, checkouts = c(1410, 1430, 1480, 1500))
toy_fit <- lm(checkouts ~ t, data = toy)
coef(toy_fit)
fitted(toy_fit)
residuals(toy_fit)
#> (Intercept)           t 
#>        1375          32 
#>    1    2    3    4 
#> 1407 1439 1471 1503 
#>  1  2  3  4 
#>  3 -9  9 -3 
```

The line starts at `1375` at `t = 0` (one month before Month 1) and climbs by `32` loans each month. Month 1 sits at `1407` on the line (`1375 + 32`), so its actual count of `1410` leaves a residual of `+3`, while Month 2 sits `9` loans below the line (`-9`).

=== step === concept
## Fit the 48-month library trend in base R

Now apply the exact same `lm(checkouts ~ t, data = library_df)` call to all 48 monthly digital-ebook counts from the library branch.

The block below extracts the coefficient table from `summary(fit)`, plus R-squared and the residual standard error (`rse`, stored in `summary(fit)$sigma`, the typical vertical gap between a month and the line). It also prints the ordinary 95% confidence interval for the slope with `confint(fit)["t", ]` (selecting the slope row).

```r
# Fit a linear trend to 48 months of library digital-ebook checkouts
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
round(summary(fit)$coefficients, 3)
round(c(r_squared = summary(fit)$r.squared, rse = summary(fit)$sigma), 3)
round(confint(fit)["t", ], 2)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept) 1408.000     41.487  33.938        0
#> t             30.908      1.474  20.969        0
#> r_squared       rse 
#>     0.905   141.475 
#>  2.5 % 97.5 % 
#>  27.94  33.88 
```

The slope says checkouts rise by about **30.9 loans per month**, with an ordinary 95% interval of `27.94` to `33.88` (both p-values round to `0` at three decimals, meaning far below `0.001`). R-squared is `0.905` and `rse` is `141.5` loans.

Watch the **intercept trap**: `1408.0` is the line's height at `t = 0`, one month before recording began, not Month 1. Month 1's fitted value is `1408.0 + 30.9 = 1438.9`.

=== step === concept
## Reading the fit and residual streaks

The top panel below plots all 48 observed monthly checkouts against the straight green trend line (`1408 + 30.9 t`), and previews the amber 95% forecast range for individual months 49 to 54, which we will build next with `predict()`.

<img src="www/lesson-diagrams/Time-Series-Linear-Models-TSLM/trend-fit-and-residuals.svg" alt="Monthly digital-ebook checkouts with fitted linear trend, 95 percent forecast band for months 49 to 54, and residual lollipop chart showing long positive and negative streaks" class="lesson-diagram">

The bottom panel shows the 48 residuals (`actual minus fitted`) as lollipops around zero. Even with R-squared at `0.905`, the residuals do not scatter randomly: they camp below zero for 11 straight months, climb above for 10 months, and sink below again for 11 months.

=== step === quiz
## Check what the intercept and slope mean

For the 48-month library trend model (`checkouts ~ t`), `coef(fit)` returns `(Intercept) = 1408.0` and `t = 30.9`.

Which interpretation reads both numbers accurately in library units?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because t starts at 1, the intercept 1408.0 sits at t = 0 (one month before Month 1), and the slope adds 30.9 checkouts per additional month.", "no":"Check where t = 0 sits and which number multiplies t. Month 1 is at t = 1, so its fitted value is intercept plus one slope (1438.9)."}
- Month 1 had 1,408 fitted checkouts, and total checkouts rose by 30.9% each month.
- At t = 0 (one month before Month 1), the line sits at 1,408.0 checkouts, and it rises by 30.9 checkouts per month.
- Month 48 reached 1,408.0 checkouts, and each month adds 30.9% of the starting balance.
- Every month adds 1,408.0 checkouts on top of a baseline of 30.9 checkouts.
::hint Remember that the intercept is always the fitted value where the predictor t equals 0.
::hint Check the units of checkouts: it is a monthly loan count, not a percentage.

=== step === concept
## Forecast future months by extending t

Before investigating those long residual streaks, see how to forecast ahead first, then come back to diagnose them.

Forecasting ahead with a trend line means plugging future values of the time index into `predict()`. Build a new data frame containing a column named `t` (matching the predictor name in `checkouts ~ t`) and set it to `49:54`.

Pass `interval = "prediction"` for a 95% range around an **individual future month**, or `interval = "confidence"` for a narrower 95% range around the **average trend line** itself (`predict()` defaults to `level = 0.95`).

```r
# Forecast months 49 to 54 with both confidence and prediction intervals
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
future <- data.frame(t = 49:54)
round(predict(fit, newdata = future, interval = "prediction"), 1)
round(predict(fit, newdata = data.frame(t = c(49, 54)), interval = "confidence"), 1)
#>      fit    lwr    upr
#> 1 2922.5 2625.7 3219.3
#> 2 2953.4 2655.9 3250.9
#> 3 2984.3 2686.0 3282.6
#> 4 3015.2 2716.2 3314.3
#> 5 3046.1 2746.2 3346.0
#> 6 3077.0 2776.3 3377.8
#>      fit    lwr    upr
#> 1 2922.5 2839.0 3006.0
#> 2 3077.0 2980.3 3173.7
```

Month 49's point forecast is `2922.5` checkouts, rising by `30.9` each month to `3077.0` in Month 54.

In Month 49, the prediction band (`2625.7` to `3219.3`, about plus or minus `297`) is much wider than the confidence band for the mean line (`2839.0` to `3006.0`, about plus or minus `84`), because individual months bounce around the average trend.

Both intervals also widen slightly from Month 49 to Month 54 as `t` moves farther from the middle of the history (`24.5`).

=== step === quiz
## Predict the Month 50 trend forecast

Month 49 sits at `2922.5` on the fitted line, and the slope is `30.908` checkouts per month.

What value does the R expression below return?

::predict {"correct":2, "gate":true, "code":"round(predict(fit, newdata = data.frame(t = 50)), 1)", "ok":"Yes. Stepping one month forward from 2922.5 adds one slope (30.9), giving 2953.4 checkouts.", "no":"Start at Month 49 (2922.5) and add one month of slope (30.9), not three months ahead (3015.2 is Month 52) and not without the intercept (30.908 times 50 = 1545.4)."}
- 2891.6
- 2953.4
- 3015.2
- 1545.4
::hint Going from Month 49 to Month 50 increases t by 1.
::hint Add 30.9 to 2922.5.

=== step === tryit
## Practice: fit the trend and forecast Month 52

Complete the two `____` blanks so the code fits `checkouts` against `t` using `library_df`, then forecasts Month 52 (`future` is already built) with a **prediction interval** for that individual month.

```r
# Fit a linear trend model and forecast Month 52 with a prediction interval
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(____, data = library_df)
future <- data.frame(t = 52)
predict(fit, newdata = future, interval = ____)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?=[\\s\\S]*\\bfit\\b)(?=[\\s\\S]*\\bfuture\\b)(?=[\\s\\S]*\\bpredict\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*future[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*future[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?checkouts[ \\t]*~[ \\t]*t[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?library_df|data[ \\t]*=[ \\t]*library_df[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?checkouts[ \\t]*~[ \\t]*t)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*future[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?data\\.frame[ \\t]*[(][ \\t]*t[ \\t]*=[ \\t]*52L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?future[ \\t]*,[ \\t]*(?:(?:interval[ \\t]*=[ \\t]*)?(?:\"prediction\"|'prediction'|\"pred\"|'pred')(?:[ \\t]*,[ \\t]*level[ \\t]*=[ \\t]*0?\\.950*)?|level[ \\t]*=[ \\t]*0?\\.950*[ \\t]*,[ \\t]*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'|\"pred\"|'pred'))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+L?)?[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?future[ \\t]*,[ \\t]*(?:(?:interval[ \\t]*=[ \\t]*)?(?:\"prediction\"|'prediction'|\"pred\"|'pred')(?:[ \\t]*,[ \\t]*level[ \\t]*=[ \\t]*0?\\.950*)?|level[ \\t]*=[ \\t]*0?\\.950*[ \\t]*,[ \\t]*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'|\"pred\"|'pred'))[ \\t]*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?future[ \\t]*,[ \\t]*(?:(?:interval[ \\t]*=[ \\t]*)?(?:\"prediction\"|'prediction'|\"pred\"|'pred')(?:[ \\t]*,[ \\t]*level[ \\t]*=[ \\t]*0?\\.950*)?|level[ \\t]*=[ \\t]*0?\\.950*[ \\t]*,[ \\t]*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'|\"pred\"|'pred'))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+L?)?[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?future[ \\t]*,[ \\t]*(?:(?:interval[ \\t]*=[ \\t]*)?(?:\"prediction\"|'prediction'|\"pred\"|'pred')(?:[ \\t]*,[ \\t]*level[ \\t]*=[ \\t]*0?\\.950*)?|level[ \\t]*=[ \\t]*0?\\.950*[ \\t]*,[ \\t]*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'|\"pred\"|'pred'))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Month 52 forecasts 3015.2 checkouts, with an ordinary 95% prediction interval from 2716.2 to 3314.3.", "no":"Use the formula checkouts ~ t inside lm(..., data = library_df) and pass interval = \"prediction\" (in quotes) to predict()."}
::hint Put the outcome on the left of the tilde (~) and the time index t on the right.
::hint Use "prediction" rather than "confidence" when forecasting a single future month.
::solution
```r
# Fit a linear trend model and forecast Month 52 with a prediction interval
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
future <- data.frame(t = 52)
predict(fit, newdata = future, interval = "prediction")
#>        fit      lwr      upr
#> 1 3015.224 2716.153 3314.296
```

=== step === concept
## Inspect residual signs over time

Now test the assumption behind those tidy intervals: are the 48 residuals acting like independent coin flips above and below zero?

Start by looking at the signs alone. In the code below, `ifelse()` marks each residual `"+"` or `"-"`, and `paste(signs, collapse = "")` joins all 48 signs into one compact strip so you can scan for streaks by eye.

```r
# Turn the 48 residuals into a single strip of + and - signs
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
e <- residuals(lm(checkouts ~ t, data = library_df))
signs <- ifelse(e >= 0, "+", "-")
paste(signs, collapse = "")
#> [1] "++-++++-----------+++++----++++++++++-----------"
```

Instead of flipping rapidly back and forth between `+` and `-`, the strip settles into long solid blocks of minus signs and plus signs.

=== step === quiz
## Spot the pattern in the residual sign strip

Look at the 48-month sign strip from the library fit:

`++-++++-----------+++++----++++++++++-----------`

Why does this strip cast doubt on independent errors?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Independent errors flip sign roughly every other month, so long unbroken blocks of pluses and minuses signal persistence.", "no":"Focus on the order of the signs, not their exact total count: independent coin flips switch back and forth often instead of clustering into long solid stretches."}
- It contains at least one minus sign, whereas independent errors stay positive.
- It clusters into long unbroken blocks of the same sign instead of flipping back and forth frequently.
- It does not alternate strictly on every single month without exception.
- It starts with two plus signs in a row instead of one plus and one minus.
::hint Random coin flips can occasionally show two matching signs in a row, so look at the longest stretches.
::hint Compare how often the sign switches here with tossing a fair coin 48 times.

=== step === concept
## Count residual runs with rle() and cumsum()

Now turn that visual impression into exact counts. Base R's `rle()` (run-length encoding) groups consecutive identical signs into `runs$values` (each streak's sign) and `runs$lengths` (how many months it lasts).

Passing `runs$lengths` to `cumsum()` builds the running total so each row shows its `end_month`, and `rownames(tbl) <- NULL` resets the table row labels to a clean `1` through `8`.

```r
# Count consecutive positive and negative residual runs
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
e <- residuals(lm(checkouts ~ t, data = library_df))
runs <- rle(ifelse(e >= 0, "+", "-"))
tbl <- data.frame(sign = runs$values, length = runs$lengths, end_month = cumsum(runs$lengths))
rownames(tbl) <- NULL
c(run_count = length(runs$values), longest_run = max(runs$lengths))
tbl
#>   run_count longest_run 
#>           8          11 
#>   sign length end_month
#> 1    +      2         2
#> 2    -      1         3
#> 3    +      4         7
#> 4    -     11        18
#> 5    +      5        23
#> 6    -      4        27
#> 7    +     10        37
#> 8    -     11        48
```

Random independent errors across 48 months switch sign roughly every other month (about 25 runs). Here there are only **8 runs**, with three stretches ending at Months 18, 37, and 48 lasting `11`, `10`, and `11` straight months.

That happens often in real borrowing data: a popular series, summer reading push, or library app promotion lingers across several months, so a high month tends to be followed by another high month.

=== step === concept
## Measure lag-1 autocorrelation with acf()

Counting streaks measures persistence using signs alone. To put a number on it, pair every residual with the residual immediately before it and measure how tightly they move together. That correlation is **lag-1 residual autocorrelation** (`r1`), and it runs from `-1` to `+1`.

Base R's `acf(e, plot = FALSE)` returns those correlations inside `$acf`. Because R indexes vectors starting at `1`, position `[1]` is lag 0 (a series correlated with itself, always `1.000`), and position `[2]` is **lag 1**.

```r
# Compute residual autocorrelations from lag 0 to lag 6
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
e <- residuals(fit)
acf_res <- acf(e, plot = FALSE)
round(acf_res$acf[1:7], 3)
#> [1]  1.000  0.721  0.449  0.222  0.088  0.015 -0.132
```

Lag 1 is `r1 = 0.721` and lag 2 is `r2 = 0.449`: in library terms, a month sitting above the trend line tends to be followed by another busy month right after it, and an echo of that swing still lingers two months later before fading across lags 3 to 6.

=== step === concept
## Testing autocorrelation against white-noise bounds

Now check whether 0.721 and 0.449 are larger than pure chance. Compare them against **white noise**: independent random errors with no memory from month to month.

For white noise of length `n`, sample autocorrelations fluctuate around `0` with spread about `1 / sqrt(n)`, so `+/- 1.96 / sqrt(n)` forms the approximate 95% dashed bounds. With `n = 48` months, those bounds sit at `+/- 1.96 / sqrt(48) = +/- 0.283`.

<img src="www/lesson-diagrams/Time-Series-Linear-Models-TSLM/residual-acf.svg" alt="Side-by-side residual autocorrelation plot showing lags 1 and 2 well above the 95 percent noise bound, and a lag-1 scatter plot of current versus previous monthly residuals showing a positive slope" class="lesson-diagram">

On the left panel, lag 0 always hits `1.00`, while lags 1 (`0.72`) and 2 (`0.45`) shoot well past the dashed `+0.28` bound before lags 3 to 6 fade back inside.

On the right panel, plotting each residual against the previous month's residual (47 pairs) forms a clear upward-sloping cloud instead of a shapeless circle around zero, confirming why `r1 = 0.721`.

=== step === quiz
## Match each residual pattern to its lag-1 ACF

Match each visual pattern in a residual time plot to the lag-1 autocorrelation (`r1`) you expect from `acf(e, plot = FALSE)$acf[2]`.

::match {"gate":true, "prompt":"Match each residual behavior to its lag-1 autocorrelation.", "pairs":[["Residuals stay positive for 10 months, then negative for 10 months","Large positive r1 (well above 0)"],["Residuals bounce unpredictably around zero every month","r1 near 0, inside the dashed noise bounds"],["Residuals flip between high and low on almost every single month","Negative r1 (well below 0)"]], "ok":"Exactly right. Long same-sign streaks create positive lag-1 correlation, random bounces sit near 0, and month-to-month zigzags turn negative.", "no":"Think about pairing e[t] with e[t-1]: matching signs push r1 positive, opposite signs push r1 negative, and unrelated signs average near 0."}
::hint When two neighboring months usually have the same sign, their products are mostly positive.
::hint When a positive month is almost always followed by a negative month, r1 drops below zero.

=== step === concept
## Score residual stickiness with Durbin-Watson

Another classic check condenses lag-1 stickiness into one single summary number alongside `acf()`, looking directly at month-to-month jumps between consecutive residuals. For a vector `e`, `diff(e)` computes each adjacent jump (also called a first difference) `e[t] - e[t-1]`, giving 5 jumps for a 6-month vector.

Compare three tiny six-month residual vectors that all share the **exact same error size** (`sum(e^2) = 600`), differing only in order:

- Smooth: `c(10, 10, 10, -10, -10, -10)` has only one nonzero jump (`-20`), so `(-20)^2 = 400`.
- Mixed: `c(10, 10, -10, 10, -10, -10)` jumps three times by `20`, giving `3 * 400 = 1200`.
- Alternating: `c(10, -10, 10, -10, 10, -10)` jumps every single month (five times), giving `5 * 400 = 2000`.

Dividing those squared jumps (`sum(diff(e)^2)`) by the total squared residuals defines the **Durbin-Watson statistic**: `DW = sum(diff(e)^2) / sum(e^2)`. In the code below, `function(x)` defines a small reusable helper for that ratio.

```r
# Compare Durbin-Watson on three six-month residual patterns
dw_calc <- function(x) sum(diff(x)^2) / sum(x^2)
e_smooth <- c(10, 10, 10, -10, -10, -10)
e_mixed  <- c(10, 10, -10, 10, -10, -10)
e_alt    <- c(10, -10, 10, -10, 10, -10)
round(c(smooth = dw_calc(e_smooth), mixed = dw_calc(e_mixed), alternating = dw_calc(e_alt)), 2)
#>      smooth       mixed alternating 
#>        0.67        2.00        3.33 
```

The three six-month vectors score `400 / 600 = 0.67`, `1200 / 600 = 2.00`, and `2000 / 600 = 3.33` solely from ordering.

=== step === concept
## Reading the 0-to-4 Durbin-Watson scale

::prose-only mapping the 0-to-4 Durbin-Watson scale to lag-1 autocorrelation before computing it on the 48-month library fit

Those three six-month scores (`0.67` near `0`, `2.00` at `2`, and `3.33` near `4`) sit right across the full Durbin-Watson scale.

The statistic always runs from `0` to `4` and tracks roughly `2 * (1 - r1)`:

- Near `2`: zero lag-1 correlation (`r1` near `0`, random bounces).
- Near `0`: strong positive persistence (`r1` near `+1`, long smooth streaks).
- Near `4`: strong negative persistence (`r1` near `-1`, sharp alternating zigzags).

Next, compute exact `DW` on the 48-month library residuals and compare it against `2 * (1 - r1)`. Right after a quick estimate, you will see why `2 * (1 - r1)` works.

=== step === concept
## Durbin-Watson on the 48-month library fit

Now apply the exact same `sum(diff(e)^2) / sum(e^2)` ratio to the 48-month library residuals and compare it with the `2 * (1 - r1)` shortcut.

```r
# Compute exact Durbin-Watson and 2 * (1 - r1) for the 48-month library fit
dw_calc <- function(x) sum(diff(x)^2) / sum(x^2)
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
e <- residuals(lm(checkouts ~ t, data = library_df))
r1 <- acf(e, plot = FALSE)$acf[2]
round(c(dw = dw_calc(e), approx_2_1_minus_r1 = 2 * (1 - r1)), 3)
#>                  dw approx_2_1_minus_r1 
#>               0.553               0.558 
```

For the 48-month library fit, `DW = 0.553` sits far below `2`, confirming strong positive month-to-month persistence: busy months above the trend line cluster together, and quiet months below it cluster together.

That exact value (`0.553`) is nearly identical to `2 * (1 - 0.721) = 0.558`, leaving a gap of only `0.005`.

=== step === quiz
## Estimate Durbin-Watson from lag-1 correlation

Another library branch fits `lm(checkouts ~ t)` and finds lag-1 residual autocorrelation `r1 = 0.65`.

Using the approximation `DW` is about `2 * (1 - r1)`, drag the slider to estimate its Durbin-Watson statistic.

::slider-guess {"gate":true, "min":0, "max":4, "step":0.05, "start":2.0, "answer":0.70, "tol":0.15, "label":"Estimated Durbin-Watson statistic (DW)", "unit":"", "ok":"Spot on. 2 times (1 - 0.65) equals 2 times 0.35, which is 0.70, far below 2 and confirming strong positive residual correlation.", "no":"Plug r1 = 0.65 into 2 times (1 - r1): first subtract 0.65 from 1, then double the result."}
::hint Subtract r1 from 1 first: 1 - 0.65 = 0.35.
::hint Multiply that difference by 2.

=== step === concept
## Why DW tracks 2 * (1 - r1)

::prose-only short algebraic intuition showing why squared adjacent jumps approximate 2 * (1 - r1)

Here is why that `2 * (1 - r1)` shortcut worked. Start with just three residuals, `e = c(a, b, c)`. Summing the two squared adjacent jumps gives:

`(b - a)^2 + (c - b)^2 = a^2 + 2 * b^2 + c^2 - 2 * (a * b + b * c)`

Notice that the endpoints `a` and `c` appear once, while the middle residual `b` appears twice. Across all 48 months, Months 2 to 47 are squared twice while Months 1 and 48 appear only once, so dividing the squared terms by `sum(e^2)` lands just slightly under `2`.

Because `lm()` residuals average to zero, lag-1 correlation `r1` (covariance divided by variance, with `1/n` canceling) equals roughly `sum(e[t] * e[t-1]) / sum(e^2)`. Dividing the cross-product term `-2 * sum(e[t] * e[t-1])` by `sum(e^2)` therefore gives roughly `-2 * r1`.

Combining the two pieces yields `2 * (1 - r1)`, and missing one copy of the two endpoints leaves exact `DW` (`0.553`) slightly below `2 * (1 - r1)` (`0.558`).

=== step === tryit
## Practice: compute lag-1 ACF and Durbin-Watson

Fill the two `____` blanks to compute `r1` using `acf()` on `e` (without drawing a plot) and `dw` using the exact Durbin-Watson ratio of squared adjacent jumps (`diff(e)`) to squared residuals.

```r
# Compute lag-1 residual autocorrelation and the Durbin-Watson statistic
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
e <- residuals(fit)
r1 <- ____
dw <- ____
round(c(r1 = r1, dw = dw), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(e|r1|dw)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\br1\\b)(?=[\\s\\S]*\\bdw\\b)(?=[\\s\\S]*\\bacf\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*e[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?(?:residuals|resid)[ \\t]*[(][ \\t]*fit[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?(?:residuals|resid)[ \\t]*[(][ \\t]*fit[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r1[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?e[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)(?:[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?)?|lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F))[ \\t]*[)](?:\\$acf|\\x5B\\x5B[ \\t]*(?:\\x22acf\\x22|\\x27acf\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D)[ \\t]*[)]|(?:stats::)?acf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?e[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)(?:[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?)?|lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F))[ \\t]*[)](?:\\$acf|\\x5B\\x5B[ \\t]*(?:\\x22acf\\x22|\\x27acf\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D))|[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?e[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)(?:[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?)?|lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F))[ \\t]*[)](?:\\$acf|\\x5B\\x5B[ \\t]*(?:\\x22acf\\x22|\\x27acf\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D)[ \\t]*[)]|(?:stats::)?acf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?e[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)(?:[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?)?|lag\\.max[ \\t]*=[ \\t]*[1-9]\\d*L?[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F))[ \\t]*[)](?:\\$acf|\\x5B\\x5B[ \\t]*(?:\\x22acf\\x22|\\x27acf\\x27)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dw[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*e[ \\t]*[)]|e)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*e[ \\t]*[)]|e)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*e[ \\t]*[)]|e)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*e[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:[(][ \\t]*e[ \\t]*[)]|e)[ \\t]*(?:\\^|\\*\\*)[ \\t]*2L?[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. Lag-1 ACF is 0.721 and the exact Durbin-Watson statistic is 0.553, confirming strong positive residual correlation.", "no":"For r1, index $acf[2] from acf(e, plot = FALSE). For dw, use the exact ratio sum(diff(e)^2) / sum(e^2) rather than the 2 times (1 - r1) shortcut."}
::hint Remember that index [1] of $acf is lag 0, so lag 1 sits at index [2].
::hint Square diff(e) and e separately before passing each to sum().
::solution
```r
# Compute lag-1 residual autocorrelation and the Durbin-Watson statistic
checkouts <- c(
  1489, 1510, 1426, 1709, 1840, 1867, 1723, 1556, 1538, 1618, 1552, 1645,
  1500, 1495, 1756, 1844, 1850, 1924, 2047, 2075, 2257, 2109, 2139, 2078,
  2015, 2184, 2205, 2450, 2476, 2525, 2508, 2508, 2548, 2530, 2636, 2717,
  2704, 2511, 2558, 2571, 2636, 2573, 2586, 2738, 2797, 2759, 2808, 2842
)
library_df <- data.frame(t = 1:48, checkouts = checkouts)
fit <- lm(checkouts ~ t, data = library_df)
e <- residuals(fit)
r1 <- acf(e, plot = FALSE)$acf[2]
dw <- sum(diff(e)^2) / sum(e^2)
round(c(r1 = r1, dw = dw), 3)
#>    r1    dw 
#> 0.721 0.553 
```

=== step === concept
## Why sticky errors carry fewer clues

Now begin answering the opening puzzle. Ordinary `lm()` treats 48 monthly rows as 48 separate, independent draws. When residuals echo the previous month (`r1 = 0.721`), neighboring months carry overlapping information, so 48 rows contain far fewer than 48 independent clues.

Imagine a simple echo rule: if last month sat `+100` loans above the trend and we carry forward a share `phi = 0.72` (matching the library's `r1 = 0.721`), this month starts at `+72` before adding a fresh shock. Without any new shocks, that single `+100` bump still lingers over the next several months.

That echo model is an **AR(1)** error series (an order-1 autoregressive process): `e[t] = phi * e[t-1] + shock`.

```r
# Trace how a +100 checkout bump decays when phi = 0.72 carries it forward
carry <- round(100 * 0.72^(0:3), 1)
names(carry) <- paste0("lag_", 0:3)
carry
#> lag_0 lag_1 lag_2 lag_3 
#> 100.0  72.0  51.8  37.3 
```

Even three months later (`lag_3`), more than a third of the original `+100` departure (`37.3` loans) is still baked into the series. That overlap is why 48 sticky months do not give `lm()` 48 fresh measurements.

=== step === concept
## Balancing variance for a fair 54-month simulation

::prose-only concrete variance-balance arithmetic setting the fresh-shock SD before simulating in R

To measure how much damage sticky errors do to `lm()` intervals, we will simulate synthetic **54-month** series: 48 months to fit the trend line, plus 6 future months to test Month 54's prediction interval.

We match the library's overall (marginal) SD `sd_marg = 140` (`140^2 = 19,600` variance, matching `rse = 141.5`) and `phi = 0.72` (matching `r1 = 0.721`). Passing `sd = 140` directly as the fresh shock would pile new noise on top of last month's echo and inflate total spread past `140`, breaking the fair comparison.

Because last month also has overall variance `140^2 = 19,600` and each fresh shock is independent of last month, their variances add cleanly:

- Carried share (`0.72 * e[t-1]`): variance is `(0.72 * 140)^2 = 100.8^2 = 10,160.6` (`51.84%` of `19,600`).
- Remaining share for the fresh shock: `19,600 - 10,160.6 = 9,439.4` (`48.16%`), giving fresh-shock SD `sqrt(9,439.4) = 97.2`.

In general, keeping overall variance steady at `sd_marg^2` requires fresh-shock SD `sd_marg * sqrt(1 - phi^2)`.

=== step === concept
## Simulate one independent vs sticky error pair

Now generate one independent draw (`rnorm()`) beside one sticky AR(1) draw using `arima.sim()`, base R's built-in AR(1) simulator (`ar` stands for autoregressive). Passing `list(ar = phi)` sets the carryover share, and `as.numeric()` turns `arima.sim()`'s time-series object into a plain numeric vector.

```r
# Generate one independent vs one sticky (AR(1)) 54-month error vector
set.seed(11)
n_total <- 54
sd_marg <- 140
phi <- 0.72
err_indep <- rnorm(n_total, mean = 0, sd = sd_marg)
err_sticky <- as.numeric(
  arima.sim(list(ar = phi), n = n_total, sd = sd_marg * sqrt(1 - phi^2))
)
round(c(sd_indep = sd(err_indep), sd_sticky = sd(err_sticky)), 1)
round(c(r1_indep = acf(err_indep, plot = FALSE)$acf[2],
        r1_sticky = acf(err_sticky, plot = FALSE)$acf[2]), 3)
#>  sd_indep sd_sticky 
#>     116.6     121.2 
#>  r1_indep r1_sticky 
#>    -0.096     0.571 
```

A single 54-month draw fluctuates around both targets (`sd = 140` and `r1 = 0.72`). Here, finite-sample randomness in 54 draws puts both sample spreads near `120` (`116.6` and `121.2`), and separately pulls the sticky sample correlation down to `r1_sticky = 0.571` (versus `r1_indep = -0.096`).

=== step === quiz
## Check the AR(1) fresh-shock SD

With `phi = 0.72` and overall (marginal) error SD set to `140`, why does `arima.sim()` pass a fresh-shock SD of `140 * sqrt(1 - 0.72^2)` (about `97.2`) instead of `140`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Carrying phi times last month already contributes phi^2 of the variance, so the fresh shock supplies the remaining 1 - phi^2 share to keep overall SD at 140.", "no":"Think in variances: squaring the carried share phi keeps phi^2 of the variance, leaving 1 - phi^2 for the fresh shock."}
- Because `arima.sim()` automatically divides any supplied SD by `sqrt(1 - phi^2)`.
- Because carrying `phi` times last month already contributes `phi^2` of the variance, so the fresh shock supplies the remaining `1 - phi^2` share.
- Because a 54-month series needs a smaller spread in months 49 to 54 than in months 1 to 48.
- Because converting with `as.numeric()` increases the sample standard deviation.
::hint Total variance equals carried variance plus fresh-shock variance.
::hint Squaring phi gives the carried variance share (0.72 squared = 0.5184), leaving 0.4816 for the fresh shock.

=== step === concept
## Check ordinary 95% intervals on one sticky draw

Now add one simulated sticky error vector to the library's true trend (`1408 + 31 * t`), fit `lm()` on the first 48 months, and check two targets: does the true slope (`31`) land inside `confint(m)["t_sim", ]`, and does `y[54]` land inside Month 54's 95% prediction interval `pi54`?

When `c()` combines `TRUE`/`FALSE` test results with a number like `r2`, R converts `TRUE` to `1` and `FALSE` to `0`.

```r
# Test ordinary 95% intervals on one simulated sticky (AR(1)) series
set.seed(11)
n <- 48; t_sim <- 1:n; sd_marg <- 140; phi <- 0.72
err <- as.numeric(arima.sim(list(ar = phi), n = n + 6, sd = sd_marg * sqrt(1 - phi^2)))
y <- 1408 + 31 * (1:(n + 6)) + err
m <- lm(y[1:n] ~ t_sim)
ci <- confint(m)["t_sim", ]
pi54 <- predict(m, data.frame(t_sim = 54), interval = "prediction")
round(c(slope_hit = ci[1] < 31 && 31 < ci[2],
  pi54_hit = pi54[1, "lwr"] < y[54] && y[54] < pi54[1, "upr"], r2 = summary(m)$r.squared), 3)
round(c(slope_lwr = unname(ci[1]), slope_upr = unname(ci[2]),
  y54 = y[54], pi_lwr = pi54[1, "lwr"], pi_upr = pi54[1, "upr"]), 1)
#> slope_hit  pi54_hit        r2 
#>     0.000     1.000     0.968 
#> slope_lwr slope_upr       y54    pi_lwr    pi_upr 
#>      34.4      38.3    3059.0    3005.0    3400.8 
```

On this single draw, `r2` looks impressive at `0.968`, yet the ordinary 95% slope interval (`34.4` to `38.3`) misses the true slope `31` completely (`slope_hit = 0`). Month 54 (`3059.0`) stays inside its wide prediction band (`3005.0` to `3400.8`).

=== step === concept
## Repeat the check across 600 synthetic series

One draw could just be bad luck. Now wrap that exact check inside `run_check()` and repeat it across `sims <- 600` draws for independent errors (`phi = 0`) versus sticky errors (`phi = 0.72`).

The vector `hits` holds three running totals: the first two tally 0/1 interval hits (`ci` catching `31` and `pi54` catching `y[54]`), while the third slot accumulates continuous `summary(m)$r.squared`. Dividing `hits` by `sims` returns both coverage rates alongside the mean R-squared.

```r
# Compare ordinary 95% interval coverage across 600 synthetic series
set.seed(11)
sims <- 600
run_check <- function(phi, n = 48, sd_marg = 140) {
  t_sim <- 1:n
  hits <- c(slope_cov = 0, pi54_cov = 0, mean_r2 = 0)
  for (i in 1:sims) {
    err <- if (phi == 0) rnorm(n + 6, 0, sd_marg) else
      as.numeric(arima.sim(list(ar = phi), n = n + 6, sd = sd_marg * sqrt(1 - phi^2)))
    y <- 1408 + 31 * (1:(n + 6)) + err
    m <- lm(y[1:n] ~ t_sim)
    ci <- confint(m)["t_sim", ]
    pi54 <- predict(m, data.frame(t_sim = 54), interval = "prediction")
    hits <- hits + c(ci[1] < 31 && 31 < ci[2],
      pi54[1, "lwr"] < y[54] && y[54] < pi54[1, "upr"], summary(m)$r.squared)
  }
  hits / sims
}
round(rbind(independent = run_check(0), ar1_0.72 = run_check(0.72)), 3)
#>             slope_cov pi54_cov mean_r2
#> independent     0.943    0.952   0.908
#> ar1_0.72        0.563    0.875   0.922
```

Look at what happened when `phi` jumped from `0` to `0.72`. Mean **R-squared rose** from `0.908` to `0.922`: slow waves drift with the fitted slope, aligning part of the wave with the straight line, which shrinks apparent noise around it.

Yet the 95% interval for the slope dropped from **94.3% down to 56.3%**, catching the true slope barely half the time instead of 95%, because ordinary `lm()` assumes independent rows and understates its standard errors whenever errors stick together.

Month 54's 95% prediction interval also slipped from `95.2%` to **87.5%**. It falls less sharply than the slope interval because it still includes one full month's noise spread, though misses cluster in consecutive months whenever a wave drifts outside the band.

=== step === widget
## Feel interval coverage collapse as autocorrelation grows

Drag the slider to raise `phi` (the correlation between neighboring monthly errors) from `0.00` to `0.92`. Each point on the chart summarizes 2,000 simulated 60-month trend fits.

Watch the dashed blue **R-squared** curve and the solid orange **interval coverage** curve for the trend slope's 95% confidence interval. Forecast prediction intervals suffer from the same overconfidence when errors move together.

::widget assumption-dial {"assumption":"autocorrelation","start":0,"levels":11,"seed":17}

=== step === quiz
## Diagnose a tight trend line with sticky residuals

A colleague fits `lm(y ~ t)` to 48 monthly newsletter signups and reports `R-squared = 0.91`, lag-1 residual ACF `r1 = 0.74`, and `DW = 0.51`.

Which statements are true? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Smooth positive correlation flatters R-squared while shrinking effective independent sample size, making ordinary lm() standard errors too small.", "no":"Look at both diagnostics together: r1 = 0.74 and DW = 0.51 signal strong positive persistence, regardless of how high R-squared looks."}
- Ordinary lm() standard errors for the trend slope are too small.
- An R-squared of 0.91 guarantees that the residuals are independent over time.
- Adjacent residuals echo each other, so 48 months hold fewer than 48 independent clues.
- A Durbin-Watson value of 0.51 indicates strong negative autocorrelation (sign flips every month).
::hint Recall what happened to mean R-squared when phi jumped from 0 to 0.72 in the simulation.
::hint On the Durbin-Watson scale from 0 to 4, values near 0 indicate positive persistence, not negative alternation.

=== step === quiz
## Put the trend-modeling workflow in order

Arrange these five actions in the order followed in this lesson when modeling a monthly trend series in base R.

::reorder {"gate":true, "prompt":"Order these five actions in the order followed in this lesson, from raw monthly counts to checking whether intervals can be trusted.", "ok":"Right. Index time, fit the trend and interpret units, forecast ahead, inspect residual streaks, then verify independence with ACF and Durbin-Watson.", "no":"Start by building the predictor t before fitting, and inspect residuals only after the model has been fitted."}
- Build a numeric time index t from 1 to n in chronological order.
- Fit lm(y ~ t) and read the intercept at t = 0 and slope in units per month.
- Forecast future months by passing future t values into predict().
- Check the residuals over time for long positive or negative streaks.
- Compute lag-1 acf() and Durbin-Watson to check whether ordinary standard errors can be trusted.
::hint You cannot run lm(y ~ t) until t exists as a column, and you cannot compute residuals until the model is fitted.
::hint Formal autocorrelation numbers confirm what the residual plot shows after fitting.

=== step === concept
## References
::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Chapter 7: Time series regression models](https://otexts.com/fpp3/regression.html).
- R Core Team. [stats::lm documentation: Fitting Linear Models](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html).
- R Core Team. [stats::acf documentation: Auto- and Cross-Covariance and -Correlation Function Estimation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html).
- O'Hara-Wild, M., Hyndman, R. J., and Wang, E. [fable::TSLM reference: Linear models with time series components](https://fable.tidyverts.org/reference/TSLM.html).

=== step === complete
## You can now fit and diagnose a trend line

You turned calendar order into a numeric time index `t`, fitted `lm(checkouts ~ t, data = library_df)` to 48 months of library digital-ebook checkouts, read the intercept at `t = 0` and slope in loans per month, and projected ahead with `predict()`.

You also checked whether the residuals behaved like independent noise using run counts, lag-1 `acf()`, and the Durbin-Watson ratio `sum(diff(e)^2) / sum(e^2)`, seeing firsthand why high R-squared can hide overly narrow intervals. Seasonal indicators come next in this course, and models built for correlated errors come in a later course.
