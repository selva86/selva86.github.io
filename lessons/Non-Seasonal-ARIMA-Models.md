---
title: "ARIMA and Seasonal ARIMA Lesson 4: Fitting a non-seasonal ARIMA model and reading its coefficients"
description: "Translate ARIMA(p, d, q) into a concrete forecasting equation, fit models with base R arima(), read every printed coefficient and AIC, and forecast ahead with drift."
keywords: "non-seasonal ARIMA, arima() in R, ARIMA(p d q), AR MA coefficients, sigma2, AIC, predict n.ahead, ARIMA drift, xreg"
mathjax: false
webr: true
curriculum_id: "5.60.4"
post_type: "LESSON"
course_id: "ts-arima"
course_title: "ARIMA and Seasonal ARIMA"
course_lesson: "4"
course_total: "7"
course_landing: "ARIMA-and-Seasonal-ARIMA-Course.html"
course_next: "Seasonal-ARIMA-SARIMA.html"
course_prev: "Reading-the-ACF-and-PACF.html"
lesson_access: "pro"
catalog_blurb: "Fit non-seasonal ARIMA models, interpret every printed coefficient, and forecast ahead."
target_minutes: "14"
---

=== step === cover
## Fitting a non-seasonal ARIMA model and reading its coefficients

<img src="www/lesson-scenes/Non-Seasonal-ARIMA-Models.svg" alt="Open insulated meal-kit shipping box beside two cold packs and a planning clipboard showing a rising forecast line" class="lesson-scene-img">

You plan packing shifts and cold-pack orders at a newly launched regional meal-kit warehouse. Every morning for the last 120 consecutive days, you logged how many boxes shipped out the dock.

Over those four months, daily volume climbed from 184 boxes to 524 boxes, with no annual holiday cycle yet. Over-ordering cold packs and extra packers wastes margin and freezer space, while coming up short leaves meal kits delayed or warm in transit.

If growth were a steady straight line of about 3 extra boxes every day, you could lay a ruler across the chart and plan next month in ten seconds. Instead, a busy Tuesday spills momentum into Wednesday, and a surprise promo day or supplier snag leaves a brief echo that fades over a day or two.

Worse, fitting a default ARIMA model on the daily box totals (with no built-in upward trend, called drift) produces forecasts that go essentially flat within ten days, ignoring the climb you just watched for four months.

How do you turn an `ARIMA(p, d, q)` order into a clear forecasting equation, fit it in base R, read every number in the printed table, and project both next week and next month honestly?

=== step === concept
## How one day's box change builds up

To practice with a known rule before fitting any model, we will simulate a 120-day stand-in warehouse log in R. Start with `180` boxes on Day 0, a `2.5` typical daily step, `0.55` momentum carry-over, and `0.40` shock echo.

Suppose yesterday jumped `+7` boxes (which is `4.5` boxes above the typical `2.5` step) and had a `+2` surprise shock (`+2` boxes higher than predicted). Here is how today's expected change builds up before today's fresh random shock arrives:

| Piece | Concrete plug-in | Contribution |
| --- | --- | ---: |
| Typical daily step | `2.5` | `+2.500` |
| Momentum (`0.55` of above-average jump) | `0.55 * (7 - 2.5)` | `+2.475` |
| Shock echo (`0.40` of yesterday's surprise) | `0.40 * 2` | `+0.800` |
| Expected change (before today's shock) | `2.5 + 2.475 + 0.80` | `+5.775` (about `+5.78`) |

=== step === concept
## Turn those four pieces into a daily rule

Writing that same pattern for any day `t` gives each day's change (`chg[t]`) from four pieces:

- `2.5`: the typical daily upward step.
- `0.55 * (chg[t - 1] - 2.5)`: `0.55` of yesterday's *above- or below-average* change (subtracting `2.5` keeps a normal day at zero extra momentum; we check why that matters later).
- `0.40 * e[t - 1]`: `0.40` of yesterday's surprise shock echoing into day `t`.
- `e[t]`: today's fresh random shock.

On Day 1 there is no Day 0 change yet, so Day 1 simply starts with `2.5 + e[1]`. Keeping a running sum of the daily changes added onto the `180`-box Day 0 baseline builds each day's box total.

=== step === concept
## Simulate and inspect 120 days of meal-kit box orders

Now run that exact rule in base R with a short `for` loop:

- `set.seed(137)`: fixes the random draw so your numbers match ours.
- `rnorm(n, mean = 0, sd = 5)`: draws 120 random normal swings centered at `0` with standard deviation `5`.
- `numeric(n)`: creates a vector of 120 zeros to fill inside the loop.
- `180 + cumsum(chg)`: adds the running total of daily changes onto the `180`-box Day 0 baseline.

```r
# Simulate 120 consecutive days of meal-kit box orders
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

head(orders)
#> [1] 184 196 204 216 227 238
tail(orders)
#> [1] 512 508 506 510 517 524
round(mean(diff(orders)), 2)
#> [1] 2.86
```

`head()` and `tail()` print the first six and last six days: orders rose from 184 boxes on Day 1 (`180 + 2.5` plus Day 1's random shock) to 524 boxes on Day 120, a climb of 340 boxes over 119 day-to-day steps (`mean(diff(orders)) = +2.86` boxes per day on average). Meanwhile, `day <- seq_along(orders)` simply counts `1, 2, ..., 120` so you can track time later.

=== step === widget
## See the 120-day climb from launch to Day 120

Before writing a forecast equation, inspect twelve checkpoints (every 11 days from Day 1 to Day 111, plus Day 120) from the same 120-day `orders` series.

Start on `line` to see the overall upward climb, then switch to `bar` to read the exact day labels and spot the two pullbacks in the second half. Note that `bar` view gives Day 111 and Day 120 equal slot width even though they are 9 days apart.

::widget chart-plotter {"data":[{"x":1,"y":184},{"x":12,"y":300},{"x":23,"y":330},{"x":34,"y":344},{"x":45,"y":369},{"x":56,"y":454},{"x":67,"y":465},{"x":78,"y":443},{"x":89,"y":467},{"x":100,"y":505},{"x":111,"y":491},{"x":120,"y":524}],"geoms":["line","bar"],"x":"day","y":"boxes"}

Volume climbs from 184 boxes on Day 1 to 524 boxes on Day 120, yet it never moves along a ruler. Look at the pullbacks between Day 67 and Day 78 (`465` down to `443`, `-22` boxes) and between Day 100 and Day 111 (`505` down to `491`, `-14` boxes) before orders push higher again.

=== step === quiz
## Quick check: what do those pullbacks tell you?

You just saw orders climb from `184` to `524` boxes overall while pulling back by `-22` boxes between Days 67 and 78 and `-14` boxes between Days 100 and 111. What do those swings tell you about forecasting next week?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. A steady straight line misses the multi-day swings and pullbacks, so a useful forecast needs both the upward trend and short-term day-to-day dynamics.", "no":"Look at both features in the chart: orders clearly climb over four months, yet they also dip by -22 and -14 boxes along the way."}
- Orders have stopped growing and should be forecast as a flat constant forever.
- A rigid straight-line ruler alone is enough, because every day climbs by the exact same amount.
- Daily counts combine an overall upward climb with short-term momentum and shocks that cause temporary pullbacks.
::hint Notice that orders still reach 524 on Day 120 even after both pullbacks.
::hint A straight-line ruler cannot produce a -22 box pullback followed by a rebound.

=== step === concept
## Meet the clues from Days 118 to 120

To predict those jagged climbs and pullbacks instead of eyeballing them, start by labeling Day 121 as `t = 121`, so yesterday (Day 120) is `t - 1 = 120`.

Let `y(t)` stand for box orders on Day `t` (using parentheses for math notation), and let `e(t - 1)` stand for yesterday's forecast error (the same surprise shock `e` from the simulation, measured in a fitted model as actual minus predicted value).

| Day | Orders `y(t)` | Daily change |
| --- | ---: | ---: |
| Day 118 | `510` | - |
| Day 119 | `517` | `+7` |
| Day 120 | `524` | `+7` |

Look at those final three days: orders jumped `+7` boxes from Day 118 to Day 119, and `+7` boxes again from Day 119 to Day 120. For an illustrative example of yesterday's error, suppose we had expected `522` boxes on Day 120 and shipped `524`, so `e(120) = +2`.

=== step === concept
## What p, d, and q stand for in ARIMA(p, d, q)

An **ARIMA(p, d, q)** model combines those clues into one forecast equation using three whole numbers:

- **d** (Integrated, differencing): how many times you subtract consecutive days (`diff()`) to stop long-run climbing. Setting `d = 1` models daily changes (`chg(t) = y(t) - y(t - 1)`) instead of raw box totals.
- **p** (AR, autoregressive): how many past changes carry momentum into today's change. With `p = 1`, yesterday's extra jump above average feeds straight into today.
- **q** (MA, moving average): how many past forecast errors echo into today's change. With `q = 1`, yesterday's surprise miss `e(t - 1)` nudges today's forecast too.

For `ARIMA(1, 1, 1)`, that gives one plain-English template: `today's expected change = average step + AR share * (yesterday's change - average step) + MA share * yesterday's error`.

=== step === quiz
## Check: Name the three ARIMA knobs and the error term

Match each piece of an `ARIMA(1, 1, 1)` model with the plain-English job it performs on daily box orders.

::match {"gate":true, "prompt":"Match each term on the left to its role:", "pairs":[["p (AR order)","Number of past changes carrying momentum into today"],["d (I order)","Number of times consecutive values are subtracted"],["q (MA order)","Number of past forecast errors echoing into today"],["e(t - 1)","Difference between yesterday's actual and predicted value"]], "ok":"Every knob has one concrete job: d creates changes, p carries past changes, and q carries past forecast misses.", "no":"Check the three letters: AR uses past values (changes here), I applies differencing, and MA uses past forecast errors."}
::hint Remember the middle letter I stands for Integrated, which is undone by subtracting consecutive days.
::hint Past forecast errors are the leftover errors when a prediction misses the actual count.

=== step === concept
## Fit ARIMA(1, 1, 1) on the daily changes first

Now that each knob has a clear job, let's fit the model in base R using `arima(x, order = c(p, d, q))`. Instead of handing raw `orders` straight to `arima()`, first compute the daily changes yourself with `diff(orders)` to turn the climbing counts into fluctuating daily changes. Because `diff(orders)` already differenced once, pass `order = c(1, 0, 1)` (`d = 0`) so `arima()` does not difference a second time.

Fitting `(1, 0, 1)` to daily changes matches `ARIMA(1, 1, 1)` with linear drift (a steady straight-line upward step each day) on `orders`, and it prints the average daily change directly. Later you will see why passing raw `orders` with `d = 1` needs an extra drift term.

```r
# Fit ARIMA(1, 0, 1) directly to the differenced daily changes
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
changes <- diff(orders)

fit_diff <- arima(changes, order = c(1, 0, 1))
fit_diff
#>
#> Call:
#> arima(x = changes, order = c(1, 0, 1))
#>
#> Coefficients:
#>          ar1     ma1  intercept
#>       0.4868  0.3847     3.0114
#> s.e.  0.1028  0.1007     1.1836
#>
#> sigma^2 estimated as 23.34:  log likelihood = -356.68,  aic = 721.36
```

Notice that `intercept = 3.0114` sits slightly above `mean(diff(orders)) = 2.86` and the simulation's `2.5`. That gap comes from random noise and because `arima()` estimates the mean together with the AR and MA terms rather than taking a plain average of daily changes. The next slide unpacks `ar1`, `ma1`, `s.e.`, `sigma^2`, `log likelihood`, and `aic`, and then you will see why base R centers the AR term around this mean.

=== step === concept
## Read every number in the printed table

Every number printed by `arima()` answers a specific planning question for the warehouse. Treat each coefficient's standard error (`s.e.`) as a fast signal check: when a coefficient sits more than about two standard errors from zero (meaning the magnitude of `coef / s.e.` is larger than about `2`), the data supports keeping that term.

Use this quick lookup against the exact `fit_diff` output (`ar1 = 0.4868`, `ma1 = 0.3847`, `intercept = 3.0114`, `sigma^2 = 23.34`, `log likelihood = -356.68`, `aic = 721.36`):

| Printed piece | Value | Ratio (`coef / s.e.`) | Plain-English meaning |
| --- | ---: | ---: | --- |
| `ar1` | `0.4868` (`s.e. 0.1028`) | `4.74` | Nearly half of yesterday's above-average change carries into today; well away from zero |
| `ma1` | `0.3847` (`s.e. 0.1007`) | `3.82` | Almost two-fifths of yesterday's surprise error echoes into today; also clearly nonzero |
| `intercept` | `3.0114` (`s.e. 1.1836`) | `2.54` | Average daily box growth of about 3.0 boxes per day (base R prints the mean daily change in the `intercept` slot) |
| `sigma^2` | `23.34` | - | Variance of one-step forecast errors; take the square root (`sqrt(23.34) = 4.83` boxes) for the typical one-day miss |
| `log likelihood` | `-356.68` | - | Raw fit score `arima()` plugs into `aic`; in practice compare `aic` |
| `aic` | `721.36` | - | Akaike Information Criterion: fit score penalizing extra parameters; lower is better when comparing models on the exact same differenced series |

Here all three coefficients clear the two-standard-error bar (`4.74`, `3.82`, and `2.54`), supporting keeping every term.

=== step === quiz
## Check: Interpret the printed output

Use the exact `fit_diff` output values (`ar1 = 0.4868`, `s.e. = 0.1028`, `intercept = 3.0114`, `sigma^2 = 23.34`) to complete the summary sentence.

::fill-blank {"gate":true, "prompt":"In base R arima() output, sigma^2 = 23.34 implies a typical one-day miss near ___ boxes, intercept = 3.01 estimates the ___ daily change, and a ratio of 4.74 tells us ar1 is ___.", "blanks":["4.8","average","clearly nonzero"], "bank":["4.8","average","clearly nonzero","23.3","raw constant","pure noise"], "ok":"Taking sqrt(23.34) gives 4.83 boxes, intercept represents the mean daily change, and 0.4868 / 0.1028 = 4.74 is well beyond two standard errors from zero.", "no":"Remember sigma^2 is squared boxes (take its square root), base R reports the mean in the intercept slot, and a ratio near 4.7 is far from zero."}
::hint Take the square root of 23.34 (try comparing against `5 * 5 = 25`).
::hint For a differenced series passed directly to arima(), the intercept slot reports the mean daily change.

=== step === concept
## Why base R centers the AR term

Before plugging `fit_diff` into a forecast equation, pause on one detail: why does base R multiply `ar1` by `(chg(t - 1) - mu)` instead of raw `chg(t - 1)`? Here `mu = 3.01` is the mean daily change (printed as `intercept` in `fit_diff`) and `ar1 = 0.4868`. Suppose yesterday was a completely normal day matching that average (`chg(t - 1) = 3.01` boxes) with zero surprise error (`e(t - 1) = 0`).

| Formula choice | Calculation on a normal day (`chg(t - 1) = 3.01`, `e = 0`) | Tomorrow's forecast |
| --- | --- | --- |
| With centering | `3.01 + 0.4868 * (3.01 - 3.01)` | `+3.01` boxes (holds steady at average) |
| Without centering | `3.01 + 0.4868 * 3.01` | `+4.48` boxes (double-counts the trend) |

With centering, a normal day adds zero extra momentum, so the forecast stays at `+3.01` boxes. Without centering, the formula adds part of the trend a second time on day one (`4.48` boxes) and climbs toward a much higher inflated plateau as that inflated forecast feeds back into itself.

=== step === concept
## Extract the five Day 121 inputs from fit_diff

Before verifying Day 121 by hand, pull the five inputs out of `fit_diff` (using `_hat` to mark estimated values). Three tiny base R helpers do the work:

- `coef(fit_diff)[["..."]]`: extracts one named coefficient without its label.
- `residuals(fit_diff)`: returns all past forecast errors (actual minus predicted).
- `tail(..., 1)`: grabs just the single last entry (Day 120's observed change and Day 120's fitted error).

```r
# Pull the five Day 121 inputs out of fit_diff
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
changes <- diff(orders)
fit_diff <- arima(changes, order = c(1, 0, 1))

mu_hat <- coef(fit_diff)[["intercept"]]
ar_hat <- coef(fit_diff)[["ar1"]]
ma_hat <- coef(fit_diff)[["ma1"]]
last_chg <- tail(changes, 1)
last_e <- tail(residuals(fit_diff), 1)
round(c(mu_hat = mu_hat, ar_hat = ar_hat, ma_hat = ma_hat,
        last_chg = last_chg, last_e = last_e), 4)
#>   mu_hat   ar_hat   ma_hat last_chg   last_e 
#>   3.0114   0.4868   0.3847   7.0000   1.2183
```

Notice `last_e = 1.2183` is the actual fitted Day 120 forecast error (instead of our illustrative `+2` example earlier), alongside `last_chg = 7`.

=== step === concept
## Compute Day 121 by hand and see the three pieces

Plug those five extracted inputs straight into the centered equation to build tomorrow's change by hand:

<img src="www/lesson-diagrams/Non-Seasonal-ARIMA-Models/arima-anatomy.svg" alt="Diagram splitting ARIMA(1, 1, 1) into d = 1 plus mean drift, p = 1 AR momentum, and q = 1 MA error echo summing to +5.42 boxes and a Day 121 forecast of 529.42 boxes" class="lesson-diagram">

| Piece | Plug-in calculation | Contribution |
| --- | --- | ---: |
| Average step (`mu_hat`) | `3.0114` | `+3.0114` (`3.01`) |
| AR momentum (`ar_hat * (last_chg - mu_hat)`) | `0.4868 * (7 - 3.0114)` | `+1.9417` (`1.94`) |
| MA shock echo (`ma_hat * last_e`) | `0.3847 * 1.2183` | `+0.4687` (`0.47`) |
| Expected Day 121 change | Sum of the three pieces | `+5.42` boxes |

Adding the displayed 4-decimal rows gives `5.4218` (using those 4-decimal inputs directly gives `5.4217`, and R's full internal precision gives `5.4219`; all round to `+5.42` boxes). Adding `+5.42` to Day 120's `524` boxes lifts the hand forecast to `529.42` boxes.

=== step === quiz
## Check: Predict tomorrow's change from a surprise

Suppose a fitted model reports `intercept = 3.0`, `ar1 = 0.5`, and `ma1 = 0.4`. Yesterday's change was right on average (`chg(t - 1) = 3.0`), yet the model had under-predicted by `e(t - 1) = +5.0` boxes because of a late rush of orders.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.5, "start":2, "answer":5, "tol":0.5, "label":"Predicted change for tomorrow (boxes):", "unit":" boxes", "ok":"Spot on: `3.0 + 0.5 * (3.0 - 3.0) + 0.4 * 5.0 = 3.0 + 0 + 2.0 = 5.0` boxes.", "no":"Plug into `mu + ar1 * (chg(t - 1) - mu) + ma1 * e(t - 1)`. Notice the momentum term cancels to zero because `chg(t - 1)` equals `mu`."}
::hint Subtract the mean first: (3.0 - 3.0) equals 0, so only the average plus the MA error echo remain.
::hint Multiply ma1 = 0.4 by the +5.0 surprise error, then add the result to 3.0.

=== step === concept
## Match the hand forecast with predict()

Instead of computing that centered equation by hand each time, call `predict(fit_diff, n.ahead = 1)`. It returns `$pred` (the point forecast for the next daily change) and `$se` (the forecast standard error around it).

```r
# Verify the hand forecast against predict(fit_diff, n.ahead = 1)
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
changes <- diff(orders)
fit_diff <- arima(changes, order = c(1, 0, 1))

fc_1 <- predict(fit_diff, n.ahead = 1)
round(c(from_predict = 524 + as.numeric(fc_1$pred),
        se_1 = as.numeric(fc_1$se)), 4)
#> from_predict         se_1 
#>     529.4219       4.8313
```

Here `as.numeric()` strips the time-series wrapper (its day index) so you get a plain number. Adding `fc_1$pred` (`+5.4219` at full precision) to Day 120's `524` lands on `529.4219` boxes (matching our `529.42` hand forecast), while `se_1 = 4.8313` matches `sqrt(23.34) = 4.83` from the printed table. For tomorrow's shift plan, round the forecast to `529` boxes.

=== step === concept
## Watch arima() drop the intercept when d = 1

In real work, you usually pass `orders` straight to `arima()` with `order = c(1, 1, 1)` instead of calling `diff()` by hand. Compare two calls below: one without `xreg` (an external regressor: an extra numeric predictor vector passed alongside the series), and one passing `xreg = day`.

```r
# Compare ARIMA(1, 1, 1) without drift vs with xreg = day
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

fit_nodrift <- arima(orders, order = c(1, 1, 1))
fit_nodrift
#>
#> Call:
#> arima(x = orders, order = c(1, 1, 1))
#>
#> Coefficients:
#>          ar1     ma1
#>       0.5669  0.3584
#> s.e.  0.0952  0.1013
#>
#> sigma^2 estimated as 24.43:  log likelihood = -359.45,  aic = 724.9

fit_drift <- arima(orders, order = c(1, 1, 1), xreg = day)
fit_drift
#>
#> Call:
#> arima(x = orders, order = c(1, 1, 1), xreg = day)
#>
#> Coefficients:
#>          ar1     ma1     day
#>       0.4868  0.3847  3.0114
#> s.e.  0.1028  0.1007  1.1836
#>
#> sigma^2 estimated as 23.34:  log likelihood = -356.68,  aic = 721.36
```

Notice that `intercept` disappeared from `fit_nodrift`, while `fit_drift` adds a `day` term (`3.0114`) and reproduces `fit_diff` (`ar1 = 0.4868`, `ma1 = 0.3847`, `intercept/day = 3.0114`, `sigma^2 = 23.34`, `aic = 721.36`) exactly. Adding that drift term cuts `sigma^2` from `24.43` to `23.34` and drops `aic` from `724.9` to `721.36`.

=== step === concept
## Why a flat constant cancels while a linear trend survives

Compare what differencing (`d = 1`, subtracting Day 119 from Day 120) does to a flat constant versus a linear trend on top of the baseline change `524 - 517 = 7`:

| Added piece | Day 120 minus Day 119 | After differencing (`d = 1`) |
| --- | --- | --- |
| Flat constant (`+10` every day) | `(524 + 10) - (517 + 10) = 7` | Same as `7`; `+10` cancels completely (`10 - 10 = 0`) |
| Linear trend (`+3.01 * day`) | `(524 + 3.01 * 120) - (517 + 3.01 * 119) = 10.01` | `7 + 3.01`; steady `+3.01` step survives |

In `arima(x, ...)`, the `intercept` slot always attaches to whichever series `x` you pass in: on `changes` (`d = 0`), it estimates the average daily change (`+3.01`), whereas on raw `orders` (`d = 1`), it would only be a flat level constant added to every day's box total.

That is why `arima()` drops `intercept` whenever `d >= 1`, and why passing `xreg = day` injects a linear **drift** of `+3.0114` boxes per day.

=== step === quiz
## Check: Spot what changes when d = 1

Read the two lines of base R below carefully before selecting your answer.

::predict {"correct":1, "gate":true, "code":"fit <- arima(orders, order = c(1, 1, 1))\nnames(coef(fit))", "ok":"Because d = 1, base R drops the intercept automatically, leaving only ar1 and ma1 unless you add xreg = day.", "no":"Look at the middle number of order = c(1, 1, 1). Whenever d is 1 or higher, arima() drops intercept automatically."}
- `c("ar1", "ma1")`
- `c("ar1", "ma1", "intercept")`
- `c("ar1", "ma1", "day")`
::hint No xreg argument was passed in this call, so day cannot appear in coef(fit).
::hint A flat constant vanishes when you subtract consecutive days (y(t) - y(t - 1)).

=== step === tryit
## Try it: Fit ARIMA(1, 1, 1) with linear drift

Complete the `arima()` call below by replacing both `____` blanks so it fits an `ARIMA(1, 1, 1)` model directly on `orders` with `day` as the linear drift term.

```r
# Build the 120-day meal-kit order series and day counter
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

# Replace both blanks to fit ARIMA(1, 1, 1) with linear drift
fit_drift <- arima(orders, order = ____, xreg = ____)
round(coef(fit_drift), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:[^\\n]*\\n)*?[ \\t]*fit_drift[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?arima[ \\t]*[(]\\s*(?:x[ \\t]*=[ \\t]*)?orders\\s*,\\s*(?:order[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?[ \\t]*[)]\\s*,\\s*xreg[ \\t]*=[ \\t]*(?:day|seq_along[ \\t]*[(][ \\t]*orders[ \\t]*[)]|seq_len[ \\t]*[(][ \\t]*(?:120L?|n|length[ \\t]*[(][ \\t]*orders[ \\t]*[)])[ \\t]*[)]|1L?[ \\t]*:[ \\t]*(?:120L?|n|length[ \\t]*[(][ \\t]*orders[ \\t]*[)])|seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?(?:120L?|n)(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)])|xreg[ \\t]*=[ \\t]*(?:day|seq_along[ \\t]*[(][ \\t]*orders[ \\t]*[)]|seq_len[ \\t]*[(][ \\t]*(?:120L?|n|length[ \\t]*[(][ \\t]*orders[ \\t]*[)])[ \\t]*[)]|1L?[ \\t]*:[ \\t]*(?:120L?|n|length[ \\t]*[(][ \\t]*orders[ \\t]*[)])|seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?(?:120L?|n)(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)])\\s*,\\s*order[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?[ \\t]*[)])\\s*[)](?=[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;)(?![\\s\\S]*?(?:\\n|;)[ \\t]*fit_drift[ \\t]*(?:<-|<<-|=(?!=)))", "gate":true, "ok":"Clean fit: you should see ar1 = 0.487, ma1 = 0.385, and day = 3.011.", "no":"Replace the first blank with c(1, 1, 1) and the second blank with day (or seq_along(orders) or 1:120). Leave no ____ placeholders, trailing overwrites, or console output."}
::hint Pass the three integers (p, d, q) using c(1, 1, 1).
::hint Naming the counter vector day keeps the printed drift label readable as day instead of seq_along(orders).
::solution
```r
# Build the 120-day meal-kit order series and day counter
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

# Fit ARIMA(1, 1, 1) with linear drift
fit_drift <- arima(orders, order = c(1, 1, 1), xreg = day)
round(coef(fit_drift), 3)
```

=== step === concept
## Compare candidate orders with AIC on the same d

How do you check whether `ARIMA(1, 1, 1)` beats simpler neighbors like `ARIMA(1, 1, 0)` or `ARIMA(0, 1, 1)`, or a bigger neighbor like `ARIMA(2, 1, 1)`? Fit every candidate on the **exact same differenced series** (`d = 1`) and compare `$loglik` (higher, meaning less negative, is a better fit) alongside `AIC()`.

```r
# Compare candidate ARIMA models on the same d = 1 series with logLik and AIC()
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

fit_110 <- arima(orders, order = c(1, 1, 0), xreg = day)
fit_011 <- arima(orders, order = c(0, 1, 1), xreg = day)
fit_111 <- arima(orders, order = c(1, 1, 1), xreg = day)
fit_211 <- arima(orders, order = c(2, 1, 1), xreg = day)
fit_nodrift <- arima(orders, order = c(1, 1, 1))

data.frame(
  model = c("ARIMA(1,1,0) + drift", "ARIMA(0,1,1) + drift",
            "ARIMA(1,1,1) + drift", "ARIMA(2,1,1) + drift",
            "ARIMA(1,1,1) no drift"),
  loglik = round(c(fit_110$loglik, fit_011$loglik, fit_111$loglik,
                   fit_211$loglik, fit_nodrift$loglik), 2),
  aic = round(c(AIC(fit_110), AIC(fit_011), AIC(fit_111),
                AIC(fit_211), AIC(fit_nodrift)), 2)
)
#>                   model  loglik    aic
#> 1  ARIMA(1,1,0) + drift -362.10 730.20
#> 2  ARIMA(0,1,1) + drift -364.90 735.80
#> 3  ARIMA(1,1,1) + drift -356.68 721.36
#> 4  ARIMA(2,1,1) + drift -356.00 721.99
#> 5 ARIMA(1,1,1) no drift -359.45 724.90
```

`ARIMA(1, 1, 1) + drift` posts the lowest score (`721.36`), beating `(1, 1, 0)` by 8.8 points, `(0, 1, 1)` by 14.4 points, and the no-drift fit by 3.5 points. Adding a second AR term in `(2, 1, 1)` nudges `loglik` slightly higher (`-356.00` vs. `-356.68`), yet pushes `aic` *up* to `721.99`.

=== step === concept
## Why AIC penalizes extra terms

In R, `AIC = -2 * logLik + 2 * k`, where higher (less negative) `logLik` improves fit and `k` counts every fitted parameter including `sigma^2`. Look at three models from the table we just printed:

| Model | `logLik` | Parameters `k` | `AIC = -2 * logLik + 2 * k` |
| --- | ---: | ---: | ---: |
| `fit_111` (`ar1`, `ma1`, `day`, `sigma^2`) | `-356.68` | `4` | `721.36` |
| `fit_211` (`ar1`, `ar2`, `ma1`, `day`, `sigma^2`) | `-356.00` | `5` | `721.99` |
| `fit_nodrift` (`ar1`, `ma1`, `sigma^2`) | `-359.45` | `3` | `724.90` |

Moving from `fit_111` to `fit_211` lifts `logLik` by `0.68` (from `-356.68` to `-356.00`, `-355.995` unrounded), lowering `-2 * logLik` by `1.37`. Adding that extra `ar2` parameter raises `k` from `4` to `5` (a `+2` penalty), which outweighs the `1.37` gain and nudges `AIC` up from `721.36` to `721.99`.

=== step === concept
## Why AIC comparisons require the same d

Even with that penalty in mind, `AIC()` only compares models scored on the exact same observations. Never compare `AIC` between `d = 0` and `d = 1` on the same raw series: differencing turns `120` raw daily totals into `119` daily changes, leaving the two models scored on different data.

That is also why `fit_diff` posted the exact same `AIC` (`721.36`) as `fit_drift` earlier: `fit_diff` passed pre-differenced `changes` of length `120 - 1 = 119`, matching `d = 1` on `orders`.

=== step === quiz
## Check: Pick valid AIC comparisons

Select every statement that is a valid use of `AIC()` when choosing a non-seasonal ARIMA model fit to the same `orders` vector.

::multi-select {"correct":[1,3], "gate":true, "ok":"AIC compares models only on the same differenced series (same d), rewards lower scores, and penalizes unnecessary extra parameters.", "no":"Look closely: AIC must stay on the same d, and lower AIC is better because it rewards fit while penalizing extra parameters."}
- Comparing `ARIMA(1, 1, 0)` and `ARIMA(1, 1, 1)` fit to the same `orders` vector with `xreg = day`
- Comparing raw `AIC()` from `ARIMA(1, 0, 1)` directly against `ARIMA(1, 1, 1)`
- Choosing `ARIMA(1, 1, 1)` (`721.36`) over `ARIMA(2, 1, 1)` (`721.99`) because the lower score also uses fewer parameters
- Picking the model with the highest `AIC()` value
::hint Differencing changes how many observations enter the likelihood, so raw AIC only compares models with the same d.
::hint In R, `AIC = -2 * logLik + 2 * k`, so better fit and fewer parameters push AIC downward.

=== step === concept
## Compute 30-day forecasts and inspect the first 5 days

Now that `ARIMA(1, 1, 1) + drift` posted the lowest AIC (`721.36`), see how much keeping or dropping drift shifts your packing forecast over the next month. Run `predict()` 30 days forward (Days 121 through 150) on both `fit_nodrift` and `fit_drift`, passing `newxreg = 121:150` whenever the fitted model used `xreg = day` so the day counter continues right after Day 120.

Because both models were fit directly to `orders` with `d = 1`, `predict()` now undoes the differencing automatically and returns forecasted box totals rather than daily changes (no need to add `524`). As before, `$pred` holds the point forecasts, `$se` holds the forecast standard errors, and `as.numeric()` gives plain numbers for `data.frame()`.

```r
# Compare 30-day forecasts with and without linear drift
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)

fit_nodrift <- arima(orders, order = c(1, 1, 1))
fit_drift <- arima(orders, order = c(1, 1, 1), xreg = day)

fc_nodrift <- predict(fit_nodrift, n.ahead = 30)
fc_drift <- predict(fit_drift, n.ahead = 30, newxreg = 121:150)

data.frame(
  day = 121:125,
  no_drift = round(as.numeric(fc_nodrift$pred[1:5]), 1),
  with_drift = round(as.numeric(fc_drift$pred[1:5]), 1),
  se_drift = round(as.numeric(fc_drift$se[1:5]), 1)
)
#>   day no_drift with_drift se_drift
#> 1 121    528.7      529.4      4.8
#> 2 122    531.3      533.6     10.3
#> 3 123    532.8      537.2     15.1
#> 4 124    533.7      540.5     19.3
#> 5 125    534.1      543.6     23.1
```

By Day 125 (five days out), omitting drift already underplans packing volume by `9.5` boxes (`543.6` vs `534.1`), after widening from about `0.7` boxes on Day 121 (`529.4` vs `528.7` in the rounded table). Notice `se_drift` climbing from `4.8` to `23.1`, which is unpacked on the next slide.

=== step === concept
## See the 30-day gap and widening band

Extending that same comparison all the way to Day 150 shows how quickly the gap widens.

<img src="www/lesson-diagrams/Non-Seasonal-ARIMA-Models/drift-vs-flat-forecast.svg" alt="30-day ARIMA(1, 1, 1) forecast chart showing the drift forecast rising to 619.0 boxes with a widening 95 percent band while the no-drift forecast flattens at 534.8 boxes, an 84.3 box gap" class="lesson-diagram">

Without drift, the mean daily change `mu` is fixed at `0`, so once the short AR and MA ripples fade after about ten days, predicted daily changes shrink to zero and the forecast flattens out at `534.8` boxes. With `xreg = day`, the forecast settles onto a steady `+3.01` boxes per day climb, reaching `619.0` boxes on Day 150, an `84.3`-box staffing gap (computed before rounding).

Meanwhile, `$se` swells from `4.8` boxes on Day 121 to `23.1` boxes on Day 125 and `69.1` boxes on Day 150 (`fc_drift$se[30]`). Each future day stacks fresh random shocks onto earlier uncertainty, expanding the shaded 95% band (`+/-1.96 * $se`, roughly two standard errors above and below the forecast), so cold-pack buffer stock must widen at longer horizons.

=== step === tryit
## Try it: Forecast 5 days ahead with newxreg

Produce a 5-day forecast for Days `121` through `125` from `fit_drift`. Replace both `____` blanks inside `predict()` with the horizon and the matching future `day` values.

```r
# Fit ARIMA(1, 1, 1) with linear drift on the 120-day series
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)
fit_drift <- arima(orders, order = c(1, 1, 1), xreg = day)

# Replace both blanks to forecast Days 121 through 125
fc <- predict(fit_drift, n.ahead = ____, newxreg = ____)
round(fc$pred, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:[^\\n]*\\n)*?[ \\t]*fc[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict[ \\t]*[(]\\s*(?:object[ \\t]*=[ \\t]*)?fit_drift\\s*,\\s*(?:n[.]ahead[ \\t]*=[ \\t]*5L?\\s*,\\s*newxreg[ \\t]*=[ \\t]*(?:121L?[ \\t]*:[ \\t]*125L?|c[ \\t]*[(][ \\t]*121L?[ \\t]*:[ \\t]*125L?[ \\t]*[)]|(?:120L?|n)[ \\t]*[+][ \\t]*(?:1L?[ \\t]*:[ \\t]*5L?|[(][ \\t]*1L?[ \\t]*:[ \\t]*5L?[ \\t]*[)])|seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?121L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?125L?(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]|c[ \\t]*[(][ \\t]*121L?[ \\t]*,[ \\t]*122L?[ \\t]*,[ \\t]*123L?[ \\t]*,[ \\t]*124L?[ \\t]*,[ \\t]*125L?[ \\t]*[)])|newxreg[ \\t]*=[ \\t]*(?:121L?[ \\t]*:[ \\t]*125L?|c[ \\t]*[(][ \\t]*121L?[ \\t]*:[ \\t]*125L?[ \\t]*[)]|(?:120L?|n)[ \\t]*[+][ \\t]*(?:1L?[ \\t]*:[ \\t]*5L?|[(][ \\t]*1L?[ \\t]*:[ \\t]*5L?[ \\t]*[)])|seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?121L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?125L?(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]|c[ \\t]*[(][ \\t]*121L?[ \\t]*,[ \\t]*122L?[ \\t]*,[ \\t]*123L?[ \\t]*,[ \\t]*124L?[ \\t]*,[ \\t]*125L?[ \\t]*[)])\\s*,\\s*n[.]ahead[ \\t]*=[ \\t]*5L?)(?:\\s*,\\s*se[.]fit[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)](?=[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;)(?![\\s\\S]*?(?:\\n|;)[ \\t]*fc[ \\t]*(?:<-|<<-|=(?!=)))", "gate":true, "ok":"Forecast locked in: Days 121 to 125 climb from 529.4 up to 543.6 boxes.", "no":"Set n.ahead = 5 and newxreg = 121:125 so the future day counter continues straight after Day 120. Remove both ____ blanks, trailing overwrites, and console output."}
::hint Five days starting right after Day 120 are 121, 122, 123, 124, and 125.
::hint In R, 121:125 creates that exact 5-element integer vector cleanly.
::solution
```r
# Fit ARIMA(1, 1, 1) with linear drift on the 120-day series
set.seed(137)
n <- 120
e <- rnorm(n, mean = 0, sd = 5)
chg <- numeric(n)
chg[1] <- 2.5 + e[1]
for (t in 2:n) {
  chg[t] <- 2.5 + 0.55 * (chg[t - 1] - 2.5) + 0.40 * e[t - 1] + e[t]
}
orders <- round(180 + cumsum(chg))
day <- seq_along(orders)
fit_drift <- arima(orders, order = c(1, 1, 1), xreg = day)

# Forecast Days 121 through 125
fc <- predict(fit_drift, n.ahead = 5, newxreg = 121:125)
round(fc$pred, 1)
```

=== step === concept
## Know when to leave drift out

Drift helps a growing launch warehouse, but forcing `xreg = day` onto a mature, flat warehouse backfires by chasing random noise. Run this quick check on a series starting near 500 boxes per day with zero true trend (so `chg2` omits the `2.5` step).

```r
# Check drift on a mature warehouse series with zero true trend
set.seed(21)
e2 <- rnorm(120, mean = 0, sd = 5)
chg2 <- numeric(120)
chg2[1] <- e2[1]
for (t in 2:120) {
  chg2[t] <- 0.50 * chg2[t - 1] + 0.35 * e2[t - 1] + e2[t]
}
flat_orders <- round(500 + cumsum(chg2))
day <- seq_along(flat_orders)

fit_flat_drift <- arima(flat_orders, order = c(1, 1, 1), xreg = day)
fit_flat_nodrift <- arima(flat_orders, order = c(1, 1, 1))
fit_flat_drift
#>
#> Call:
#> arima(x = flat_orders, order = c(1, 1, 1), xreg = day)
#>
#> Coefficients:
#>          ar1     ma1     day
#>       0.5590  0.2761  0.1433
#> s.e.  0.1046  0.1227  1.3745
#>
#> sigma^2 estimated as 27.52:  log likelihood = -366.46,  aic = 740.91

round(c(mean_diff = mean(diff(flat_orders)),
        aic_drift = AIC(fit_flat_drift),
        aic_nodrift = AIC(fit_flat_nodrift)), 2)
#>   mean_diff   aic_drift aic_nodrift 
#>        0.13      740.91      738.92
```

Here the drift estimate is buried in noise: `mean_diff = 0.13`, and the printed `day` coefficient (`0.1433`, `s.e. = 1.3745`) sits only `0.10` standard errors from zero (`0.1433 / 1.3745`). Adding `xreg = day` also triggers the AIC penalty, raising it from `aic_nodrift = 738.92` to `aic_drift = 740.91`, so when demand is flat on average, drop `xreg = day` to keep long-run forecasts level.

=== step === quiz
## Check: Spot the drift decision

A mature meal-kit hub has hovered near 500 boxes per day for four months (`mean(diff(orders)) = 0.04`), and adding `xreg = day` yields a drift estimate of `0.05` with `s.e. = 1.25`. Which modeling choice gives the most honest 30-day forecast?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"With drift buried in noise (0.05 vs s.e. 1.25), omitting xreg = day keeps long-run forecasts level near current volume without chasing a phantom slope.", "no":"Check the size of the drift against its standard error: 0.05 / 1.25 = 0.04 is pure noise, and differencing twice (d = 2) or dropping all AR/MA structure does not fit the data."}
- Always keep `xreg = day` on every `d = 1` model so forecasts stay flexible
- Drop `xreg = day` so long-run forecasts stay level near recent volume
- Switch to `d = 2` to force a flatter line
- Set `order = c(0, 0, 0)` so the standard error shrinks
::hint Compare the estimated drift (0.05) against its standard error (1.25).
::hint Adding an unneeded drift parameter also costs an AIC penalty of about 2 points.

=== step === quiz
## Check: Order the non-seasonal ARIMA workflow

Put these four modeling steps in the order you should run them for a new daily series.

::reorder {"gate":true, "prompt":"Arrange the non-seasonal ARIMA workflow from first to last:", "ok":"That sequence keeps comparisons fair on the same d, verifies every coefficient, and brings honest uncertainty into every forecast.", "no":"Check what must be decided before comparing AIC scores: fix d and the drift decision first, then compare candidates, then forecast ahead."}
- Choose how many differences (d) stabilize the series and check whether a steady average slope (drift) appears
- Fit candidate (p, d, q) models with arima(), adding xreg = day if steady drift belongs
- Compare candidates on the same d with AIC() and check coefficients against their s.e.
- Call predict(fit, n.ahead = h) (for a chosen forecast horizon h) with newxreg if drift is included, and inspect both $pred and widening $se
::hint You cannot compare AIC scores fairly until all candidate models share the same differencing order d.
::hint Forecasting ahead with predict() comes only after picking and checking the model.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats::arima() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html)
- [R stats::predict.Arima() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.arima.html)
- [Forecasting: Principles and Practice (3rd ed.), Chapter 9: ARIMA models](https://otexts.com/fpp3/arima.html)
- [R stats::AIC() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/AIC.html)

=== step === complete
## You can fit and read a non-seasonal ARIMA model

You can now translate `(p, d, q)` into daily differences, past-change momentum, and echoed forecast errors, fit `arima(x, order = c(p, d, q))` in base R, and read `ar1`, `ma1`, `intercept`, `s.e.`, `sigma^2`, `log likelihood`, and `AIC` without guessing.

You also know why `arima()` drops the intercept automatically when `d >= 1`, how to add or skip linear drift via `xreg = day`, and how to verify both `$pred` and widening `$se` with `predict()`. Once repeating weekly or yearly cycles show up in the warehouse data, seasonal ARIMA extends this exact same toolkit.
