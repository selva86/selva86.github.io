---
title: "Forecasting Toolbox Lesson 1: Fitted values, residuals and innovations"
description: "Separate one-step fitted values from true multi-step forecasts, score test error with MASE, and compare response vs innovation residuals in base R."
catalog_blurb: "Separate one-step fits from forecasts and read scale-adjusted residuals."
curriculum_id: "5.30.1"
course_id: "ts-toolbox"
course_title: "Forecasting Toolbox"
course_lesson: "1"
course_total: "6"
course_landing: "Forecasting-Toolbox-Course.html"
course_prev: ""
course_next: "Residual-Diagnostics-and-the-Ljung-Box-Test.html"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "11"
---

=== step === cover

## Fitted values, residuals and innovations

<img src="www/lesson-scenes/Fitted-Values-Residuals-and-Innovations.webp" alt="A burlap sack of roasted coffee beans beside a rising staircase of kraft shipping boxes; a green line hugs the past boxes neatly before flattening horizontally below the much taller future stack, with an amber bar marking the shortfall" class="lesson-scene-img">

Alder Creek Roasters ships 5-pound wholesale coffee bags to local cafes. Over two years, monthly orders climbed from 97 bags to 735 bags.

Their spreadsheet uses last month's order to predict this month's. Across the first 18 months, it misses by about 19 bags on average. When the team locks month 18 and plans six months ahead, the warehouse falls short by 170 bags a month.

Why can a line that hugs past months miss the next six by almost nine times as much?

=== step === concept

## Peek at four months first

Start small with just the first four months of Alder Creek orders: 97, 104, 124, and 135 bags. Suppose you predict each month with the **naive method**, which simply copies last month's actual order forward.

| Month | Actual bags | One-step fitted value | Error (actual minus fitted) |
| --- | --- | --- | --- |
| 1 | 97 | NA | NA |
| 2 | 104 | 97 | +7 |
| 3 | 124 | 104 | +20 |
| 4 | 135 | 124 | +11 |

Month 1 has `NA` because no prior month exists yet. Notice what happened at month 3: the prediction of 104 got to peek at month 2's *actual* order, even though if you were planning ahead from month 1, month 2 was still unknown.

Each trailing estimate is a **one-step fitted value**, written `y_hat[t | t-1]`, meaning the estimate for month `t` given actual data up through month `t-1`. Letting `y[t]` stand for the actual order in month `t`, the leftover gap `y[t] - y_hat[t | t-1]` is an **in-sample residual** ("in-sample" simply means inside the historical training window).

=== step === concept

## Reproducing one-step fits in base R

Recreate that four-month table in base R by placing `NA` in front of `first_four[-4]`. The negative index `-4` drops the last element (`135`), leaving `97, 104, 124` so every remaining value shifts forward by one month.

```r
# Shift the first four orders forward by one month for naive fitted values
first_four <- c(97, 104, 124, 135)
one_step <- c(NA, first_four[-4])
resid_four <- first_four - one_step
data.frame(month = 1:4, actual = first_four, fitted = one_step, resid = resid_four)
#>   month actual fitted resid
#> 1     1     97     NA    NA
#> 2     2    104     97     7
#> 3     3    124    104    20
#> 4     4    135    124    11
```

In plain terms, the `resid` column reproduces the table's misses: `NA` in month 1 (no prior order to copy), `+7` bags in month 2, `+20` bags in month 3, and `+11` bags in month 4.

=== step === quiz

## Who gets to peek?

Before moving to all 24 months, trace what R returns when subtracting naive one-step fitted values from a fresh four-month batch of orders.

::predict {"correct":1, "gate":true, "code":"bags4 <- c(80, 90, 105, 112); bags4 - c(NA, bags4[-4])", "ok":"Right. Month 1 has no prior order, so it returns NA, and months 2 to 4 equal actual minus the month before (90 - 80 = 10, 105 - 90 = 15, 112 - 105 = 7).", "no":"Check the first slot (month 1 has no prior order) and keep the order actual minus prior actual."}
- `NA 10 15  7`
- ` 0 10 15  7`
- `10 15  7 NA`
::hint Look at the first value inside `c(NA, bags4[-4])`: subtracting `NA` from 80 produces `NA`, not `0`.

=== step === concept

## Fitted values stop at the forecast origin

Now view all 24 months at once. Months 1 to 18 form the **training set**, and months 19 to 24 form the held-out **test set** simulating the unknown future.

<img src="www/lesson-diagrams/Fitted-Values-Residuals-and-Innovations/one-step-vs-multistep.svg" alt="Line chart of 24 monthly coffee bag orders showing the naive one-step fitted curve hugging months 2 to 18 closely, then freezing flat at 412 bags after the month 18 forecast origin while actual test orders climb to 735" class="lesson-diagram">

Month 18 is the **forecast origin**, the last month you are allowed to see. Inside training, the green one-step curve resets to actual orders every single month, so it only trails one month of growth.

Past month 18, actual orders are locked away. A true **multi-step forecast** (horizon `h = 1` to `h = 6` months ahead) predicts future months using only data through the origin.

Because we are still using the naive method, that forecast freezes flat at month 18's actual order (412 bags), so the amber gap grows wider every single month: +49 at month 19 (461 actual bags) and +323 at month 24 (735 actual bags).

=== step === concept

## Measuring the gap in R

To summarize errors with one number, compute **MAE** (Mean Absolute Error), the average size of misses ignoring sign. Run the full 24-month comparison below (`diff(train)` gives consecutive month-to-month jumps, and `rep()` repeats month 18's value six times).

```r
# Compare naive in-sample MAE against six-month out-of-sample test MAE
bags <- c(
  97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261,
  275, 300, 325, 374, 367, 412, 461, 510, 563, 589, 636, 735
)
train <- bags[1:18]
test <- bags[19:24]
naive_train_mae <- mean(abs(diff(train)))
naive_fc <- rep(train[18], length(test))
naive_test_err <- test - naive_fc
naive_test_mae <- mean(abs(naive_test_err))
round(c(train_mae = naive_train_mae, test_mae = naive_test_mae, ratio = naive_test_mae / naive_train_mae), 2)
#> train_mae  test_mae     ratio 
#>     19.35    170.33      8.80
naive_test_err
#> [1]  49  98 151 177 224 323
```

Because `diff(train)` produces `train[t] - train[t-1]`, it drops month 1 (leaving 17 residuals for months 2 to 18) and equals those naive in-sample residuals directly. The `naive_test_err` vector lists each monthly shortfall from month 19 (+49 bags) to month 24 (+323 bags).

The summary confirms the warehouse crunch: training MAE is 19.35 bags, yet six-month test MAE jumps to 170.33 bags, about 8.80 times worse.

Small in-sample residuals only tell you how closely a model chased last month's actuals. They do not prove multi-step forecasting skill.

=== step === quiz

## Spotting the difference

Lock in the boundary separating past-data fits from real forecasts.

::fill-blank {"gate":true, "prompt":"A ___ value uses the prior actual outcome inside the training window, while a ___ forecast stops updating with actuals after the forecast origin and projects forward.", "blanks":["one-step fitted","multi-step"], "bank":["one-step fitted","multi-step","training residual","forecast origin"], "ok":"Exactly right. One-step fitted values reset to actuals each month; multi-step forecasts only see data up to the origin.", "no":"Think about which phrase describes trailing inside training and which describes predicting several horizons ahead without peeking."}
::hint The first blank describes the green curve inside months 2 to 18; the second describes the flat amber line over months 19 to 24.

=== step === concept

## Putting MAE on a yardstick with MASE

Start from the two MAE numbers you just saw. On months 19 to 24, the flat naive forecast missed by 170.33 bags while the naive one-step training MAE was 19.35 bags (`naive_train_mae`): `170.33 / 19.35 = 8.80`.

Now compare a hypothetical better model that misses by 13 bags on those same test months: `13 / 19.35 = 0.67`.

Raw MAE depends on units (bags, dollars, or calls), so dividing test MAE by the naive benchmark's in-sample one-step MAE puts any model on a unit-free yardstick called **MASE (Mean Absolute Scaled Error)**.

Locking that denominator to the naive one-step training MAE keeps the yardstick tied strictly to historical data without peeking at test errors, so any model and forecast horizon share one scale:

- **Below 1**: beats the naive method's typical one-month jump.
- **Equal to 1**: ties that benchmark.
- **Above 1**: larger average error than the naive method's in-sample one-step MAE (the typical one-month jump inside training).

=== step === concept

## Why log() straightens percentage growth

The flat naive forecast scored MASE 8.80 on months 19 to 24. To build a model that beats it, first check how fast Alder Creek grows from month to month.

Dividing consecutive orders gives `104 / 97 = 1.07` (months 1 to 2), `163 / 150 = 1.09` (months 6 to 7), and `412 / 367 = 1.12` (months 17 to 18). Across all 18 training months, average monthly growth sits around 8.8%, close to those three spot checks of 7%, 9%, and 12%.

Run this short check to compare expanding raw bag jumps against their `log()` differences at those exact three points:

```r
# Compare raw bag jumps with log() differences at three points in training
from_bags <- c(97, 150, 367)
to_bags <- c(104, 163, 412)
raw_jump <- to_bags - from_bags
log_jump <- round(log(to_bags) - log(from_bags), 3)
data.frame(from = from_bags, to = to_bags, raw_jump = raw_jump, log_jump = log_jump)
#>   from  to raw_jump log_jump
#> 1   97 104        7    0.070
#> 2  150 163       13    0.083
#> 3  367 412       45    0.116
```

Raw monthly jumps swelled more than sixfold from 7 bags to 45 bags, yet `log_jump` stayed in a narrow band from `0.070` to `0.116`. Taking `log()` turns steady percentage growth into nearly constant jumps, straightening the curve so a linear model can fit it.

=== step === quiz

## Why transform before fitting?

Alder Creek orders grow by roughly 8.8% per month. Why does fitting `lm()` to `log(train)` work better than fitting a straight line directly to raw `train` bags?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Taking log() converts steady percentage growth into roughly constant jumps, straightening the curve so lm() can fit it cleanly.", "no":"Look back at raw_jump (7, 13, 45) beside log_jump (0.070, 0.083, 0.116): compare which scale stays nearly constant as volume climbs."}
- It forces every forecast to stay flat at the month 18 order count.
- It turns steady percentage growth into roughly constant jumps, straightening the curve for `lm()`.
- It removes the test set so `lm()` can estimate training and test error together.
::hint Check how `log_jump` changed from `0.070` to `0.116` while `raw_jump` jumped from `7` to `45`.

=== step === concept

## Fitting a log-linear trend in base R

Now fit a straight line on the log scale over months 1 to 18 with `lm(log(train) ~ t_train)`.

Pass the future month numbers into `predict()` via `newdata = data.frame(t_train = t_test)` so R matches the model formula's predictor name. Wrap that result in `exp()` to convert the log-scale forecasts back into bags.

```r
# Fit a log-linear trend on months 1 to 18 and forecast months 19 to 24
bags <- c(
  97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261,
  275, 300, 325, 374, 367, 412, 461, 510, 563, 589, 636, 735
)
train <- bags[1:18]
t_train <- 1:18
t_test <- 19:24
fit_log <- lm(log(train) ~ t_train)
trend_fc <- exp(predict(fit_log, newdata = data.frame(t_train = t_test)))
round(trend_fc, 1)
#>     1     2     3     4     5     6 
#> 457.7 498.1 542.0 589.9 641.9 698.5
```

Headers `1 2 3 4 5 6` mark forecast horizons 1 to 6 (months 19 to 24). Those six predictions climb from 457.7 to 698.5 bags, tracking the held-out actuals (461 to 735 bags) far more closely than a flat line stuck at 412.

=== step === concept

## Scoring naive versus log-linear with MASE

Now compare the flat naive forecast against the log-linear trend on the same unit-free MASE yardstick. Refit `fit_log` and `trend_fc` below so the block runs on its own, and store the naive one-step training MAE in `scale_mae` as the shared denominator.

```r
# Score naive and log-linear trend forecasts with MASE on months 19 to 24
bags <- c(
  97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261,
  275, 300, 325, 374, 367, 412, 461, 510, 563, 589, 636, 735
)
train <- bags[1:18]
test <- bags[19:24]
t_train <- 1:18
t_test <- 19:24
fit_log <- lm(log(train) ~ t_train)
trend_fc <- exp(predict(fit_log, newdata = data.frame(t_train = t_test)))
scale_mae <- mean(abs(diff(train)))
naive_mase <- mean(abs(test - rep(train[18], 6))) / scale_mae
trend_mae <- mean(abs(test - trend_fc))
trend_mase <- trend_mae / scale_mae
round(c(scale_mae = scale_mae, naive_mase = naive_mase, trend_mae = trend_mae, trend_mase = trend_mase), 2)
#>  scale_mae naive_mase  trend_mae trend_mase 
#>      19.35       8.80      13.24       0.68
```

Read from left to right: `scale_mae` is 19.35 bags (the naive benchmark's in-sample one-step MAE), and `naive_mase` of 8.80 shows the flat six-month forecast misses by nearly nine times that typical jump. The log-linear trend trims `trend_mae` to 13.24 bags a month and brings `trend_mase` down to 0.68, beating the benchmark on unseen future months.

=== step === tryit

## Your turn: compute test MAE and MASE

The training orders, held-out test orders, and six log-linear forecasts (`trend_fc`, rounded to 0.1 bag) are loaded below. Fill in the two `____` blanks to compute `scale_mae` with `mean()`, `abs()`, and `diff()`, then compute `trend_mase` by dividing the test MAE by `scale_mae`.

```r
# Compute the naive scaling MAE and test MASE for trend_fc
train <- c(97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261, 275, 300, 325, 374, 367, 412)
test <- c(461, 510, 563, 589, 636, 735)
trend_fc <- c(457.7, 498.1, 542.0, 589.9, 641.9, 698.5)
scale_mae <- ____
trend_mase <- ____
round(c(scale_mae = scale_mae, trend_mase = trend_mase), 2)
```

::check {"regex": "^(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*scale_mae[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*train(?:[ \\t]*,[ \\t]*lag[ \\t]*=[ \\t]*1)?[ \\t]*[)][ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*train(?:[ \\t]*,[ \\t]*lag[ \\t]*=[ \\t]*1)?[ \\t]*[)][ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*scale_mae|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*scale_mae[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mae[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)[ \\t]*(?:trend_mae[ \\t]*/[ \\t]*scale_mae|[(][ \\t]*trend_mae[ \\t]*/[ \\t]*scale_mae[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btrend_mae\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)trend_mae[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mae[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)trend_mae[ \\t]*(?:<-|=)(?![=]))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*err[ \\t]*(?:<-|=)[ \\t]*(?:(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)|[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*err[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*scale_mae|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*err[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*scale_mae[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\berr\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)err[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*err[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)err[ \\t]*(?:<-|=)(?![=]))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*err[ \\t]*(?:<-|=)[ \\t]*(?:(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)|[(][ \\t]*(?:test[ \\t]*-[ \\t]*trend_fc|trend_fc[ \\t]*-[ \\t]*test)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mae[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*err[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*err[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)[ \\t]*(?:trend_mae[ \\t]*/[ \\t]*scale_mae|[(][ \\t]*trend_mae[ \\t]*/[ \\t]*scale_mae[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mae[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\berr\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)err[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btrend_mae\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)trend_mae[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*err[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)err[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mae[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)trend_mae[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*scale_mae[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)scale_mae[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)trend_mase[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_mase[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bscale_mae\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)scale_mae[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate": true, "ok": "Nice work. Dividing test MAE (13.25 on rounded forecasts) by the naive 19.35 scale yields MASE 0.68.", "no": "Use mean(abs(diff(train))) for scale_mae, then divide mean(abs(test - trend_fc)) by scale_mae."}
::hint Remember to wrap both `diff(train)` and `test - trend_fc` inside `abs()` before calling `mean()`.
::hint `scale_mae` uses `train`; `trend_mase` divides the test MAE by `scale_mae`.
::solution
```r
# Compute the naive scaling MAE and test MASE for trend_fc
train <- c(97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261, 275, 300, 325, 374, 367, 412)
test <- c(461, 510, 563, 589, 636, 735)
trend_fc <- c(457.7, 498.1, 542.0, 589.9, 641.9, 698.5)
scale_mae <- mean(abs(diff(train)))
trend_mase <- mean(abs(test - trend_fc)) / scale_mae
round(c(scale_mae = scale_mae, trend_mase = trend_mase), 2)
#>  scale_mae trend_mase 
#>      19.35       0.68
```

=== step === quiz

## Estimate the benchmark ratio

Alder Creek's naive in-sample MAE is 19.35 bags. Suppose a rival model posts a test MAE of 29.0 bags on months 19 to 24. Slide to estimate its MASE.

::slider-guess {"gate":true, "min":0, "max":3, "step":0.05, "start":0.8, "answer":1.5, "tol":0.1, "label":"Estimated MASE (29.0 / 19.35)", "unit":"", "ok":"Spot on. 29.0 divided by 19.35 is 1.50, so that rival model is 50 percent worse than the naive one-month benchmark.", "no":"Divide 29.0 by 19.35: since 29 is roughly one and a half times 19.35, MASE sits well above 1."}
::hint Ask yourself: how many times does ~19.3 fit into 29?

=== step === concept

## Why raw bag misses grow with volume

The log-linear model beat the naive benchmark on test data (`MASE = 0.68`). Unlike the trailing naive rule, `fit_log` draws one straight line across all 18 training months (still never touching test months 19 to 24), producing log-scale fitted values (`log_hat`) that `exp()` converts into `Fitted bags` (`y_hat`).

Check whether those training errors hid any trouble by comparing month 3 and month 16 side by side:

| Month | Actual bags | Fitted bags | Bag miss (`y - y_hat`) | Log miss (`log(y) - log_hat`) | Percent miss |
| --- | --- | --- | --- | --- | --- |
| 3 | 124 | 118.3 | +5.7 | +0.047 | +4.8% |
| 16 | 374 | 355.1 | +18.9 | +0.052 | +5.3% |

For small misses, a natural-log difference closely matches the percentage miss (`5.7 / 118.3 = +4.8%`, `log(124) - log(118.3) = +0.047`). Month 16 looks more than three times worse in bags (+18.9 vs +5.7) only because shipments tripled while the percentage miss barely moved (+4.8% vs +5.3%).

=== step === concept

## Response residuals versus innovation residuals

That gap between bag misses and log misses defines two distinct residual types:

- **Response residual** (`y - y_hat`): measured on the original bag scale. Its job is reporting real-world error size so managers know how many bags a typical miss represents.
- **Innovation residual** (`log(y) - log_hat`): the unexplained shock measured on the model's transformed working scale. Its job is checking diagnostics: verifying that error spread stays steady (instead of flaring out purely from rising volume) and free of hidden patterns.

If you later use the `fable` package, its `augment()` function prints these side by side as `.resid` (response) and `.innov` (innovation).

=== step === concept

## Computing both residuals in base R

Extract both residual scales from `fit_log`, refit below so the block runs on its own. Here `fitted(fit_log)` returns predicted values on the log scale, and `sd()` computes the standard deviation (spread).

Slices `[1:9]` and `[10:18]` split the 18 training months into their first and second halves.

```r
# Compare spread of response vs innovation residuals in early vs late months
train <- c(97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261, 275, 300, 325, 374, 367, 412)
months <- 1:18
fit_log <- lm(log(train) ~ months)
inn_res <- log(train) - fitted(fit_log)
resp_res <- train - exp(fitted(fit_log))
round(c(
  resp_sd_early = sd(resp_res[1:9]),
  resp_sd_late = sd(resp_res[10:18]),
  inn_sd_early = sd(inn_res[1:9]),
  inn_sd_late = sd(inn_res[10:18])
), 3)
#> resp_sd_early  resp_sd_late  inn_sd_early   inn_sd_late 
#>         4.095        10.833         0.032         0.031
```

Response residual spread more than doubled from 4.095 bags to 10.833 bags (2.65 times wider). Innovation residual spread stayed completely steady at 0.032 vs 0.031 (about 3 percent throughout).

Shortcut tip: `resid(fit_log)` returns the same innovation residuals directly without writing `log(train) - fitted(fit_log)`.

=== step === quiz

## Match each quantity to its job

Pair each definition with the practical question it answers.

::match {"gate":true, "prompt":"Match each forecasting term to its proper job:", "pairs":[["Response residual (y - y_hat)","Reporting real-world error size in bags"],["Innovation residual (log(y) - log_hat)","Checking model diagnostics on a transformed model"],["One-step fitted value (y_hat[t | t-1])","Tracking in-sample fit using prior actuals"]],"ok":"Every pair matches. Use response residuals to talk about bags, innovation residuals to diagnose the model, and keep one-step fits separate from multi-step forecasts.", "no":"Look at the scale: original bags describe business error size, log scale handles diagnostics, and t-1 signals an in-sample one-step fit."}
::hint Ask which residual stays fair when order volume triples from 124 to 374 bags.

=== step === concept

## Side by side: funnel versus flat band

Plot both residual vectors from `fit_log` across all 18 training months to see why checking the wrong scale misleads you.

<img src="www/lesson-diagrams/Fitted-Values-Residuals-and-Innovations/response-vs-innovation.svg" alt="Two-panel plot of training residuals from the log-linear trend model: response residuals in bags flare from 4.1 SD to 10.8 SD like a funnel, while innovation residuals on the log scale stay inside a flat band around 0.031 SD" class="lesson-diagram">

Looking at the amber panel alone makes the model look unstable after month 10, swinging from +18.9 to -19.5 bags. Switching to the emerald innovation panel exposes the truth: month 3 (+0.047) and month 16 (+0.052) sit at virtually the same height inside a flat horizontal band.

=== step === widget

## Practice reading residual patterns

Use this interactive sandbox to train your eye on three classic residuals-vs-fitted shapes:

- Start on **Funnel (non-constant variance)** and watch the right edge fan wider than the left, like Alder Creek's raw bag residuals (for a steady upward trend, fitted values rise right alongside months).
- Click **Healthy fit** to see an even, flat band around zero, like Alder Creek's log-scale innovation residuals.
- Click **Curve (missed nonlinearity)** to spot a U-shaped bend, with dots above zero at both ends and dipping below zero in the middle, showing a curve that a straight line misses.

::widget residual-plot {"start":"funnel"}

Pressing **Run** executes a separate healthy linear-fit example in base R, showing `plot(fit, which = 1)` (residuals vs fitted: look for an even band around 0) beside `plot(fit, which = 2)` (a normal Q-Q plot: points near the diagonal line suggest roughly normal errors; not covered in this lesson).

=== step === tryit

## Your turn: extract both residual scales

The fitted log-linear model `fit_log` is already built below. Replace both `____` blanks to compute `inn_res` on the log scale (using `log()` and `fitted()`, or `resid()`) and `resp_res` on the original bag scale (using `exp()` and `fitted()`).

```r
# Extract innovation residuals and response residuals from fit_log
train <- c(97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261, 275, 300, 325, 374, 367, 412)
months <- 1:18
fit_log <- lm(log(train) ~ months)
inn_res <- ____
resp_res <- ____
round(c(inn_sd = sd(inn_res), resp_sd = sd(resp_res)), 3)
```

::check {"regex": "^(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*inn_res[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?log[ \\t]*[(][ \\t]*train[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)|(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$residuals))|[(][ \\t]*(?:(?:base::)?log[ \\t]*[(][ \\t]*train[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)|(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$residuals))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)|[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_hat[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)log_hat[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*inn_res[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?log[ \\t]*[(][ \\t]*train[ \\t]*[)][ \\t]*-[ \\t]*log_hat|[(][ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*train[ \\t]*[)][ \\t]*-[ \\t]*log_hat[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*inn_res[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blog_hat\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)log_hat[ \\t]*(?:<-|=)(?![=])))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)[ \\t]*(?:train[ \\t]*-[ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)]|[(][ \\t]*train[ \\t]*-[ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)|[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_hat[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)log_hat[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)[ \\t]*(?:train[ \\t]*-[ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*log_hat[ \\t]*[)]|[(][ \\t]*train[ \\t]*-[ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*log_hat[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blog_hat\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)log_hat[ \\t]*(?:<-|=)(?![=]))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)]|[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit_log[ \\t]*[)]|fit_log\\$fitted(?:\\.values)?)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_hat[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)y_hat[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)[ \\t]*(?:train[ \\t]*-[ \\t]*y_hat|[(][ \\t]*train[ \\t]*-[ \\t]*y_hat[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\by_hat\\b(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)y_hat[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*inn_res[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)inn_res[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*resp_res[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)resp_res[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate": true, "ok": "Correct. Innovation residuals stay on the log scale (SD 0.031) while response residuals translate misses back into bags (SD 7.963).", "no": "Compute inn_res on the log scale with log(train) - fitted(fit_log) or resid(fit_log), and resp_res in bags with train - exp(fitted(fit_log))."}
::hint Remember that `fit_log` was trained on `log(train)`, so `fitted(fit_log)` is already on the log scale.
::hint Wrap `fitted(fit_log)` in `exp()` before subtracting from `train` to get bag-scale response residuals.
::solution
```r
# Extract innovation residuals and response residuals from fit_log
train <- c(97, 104, 124, 135, 140, 150, 163, 181, 192, 213, 241, 261, 275, 300, 325, 374, 367, 412)
months <- 1:18
fit_log <- lm(log(train) ~ months)
inn_res <- log(train) - fitted(fit_log)
resp_res <- train - exp(fitted(fit_log))
round(c(inn_sd = sd(inn_res), resp_sd = sd(resp_res)), 3)
#>  inn_sd resp_sd 
#>   0.031   7.963
```

=== step === quiz

## Which claims hold up?

Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right on both counts. Small one-step training residuals never guarantee multi-step accuracy, and a test MASE below 1 beats the naive one-step benchmark.", "no":"Recheck which scale belongs in model diagnostics (innovation residuals) and whether a log transform keeps response and innovation residuals equal."}
- A model with tiny one-step training residuals can still fail badly on a six-month test horizon.
- A log-scale model should be diagnosed using response residuals on the original bag scale.
- A test MASE of 0.68 means the model beats the naive benchmark's in-sample one-step MAE.
- Response residuals equal innovation residuals whenever a log transform is applied.
::hint Think back to month 3 vs month 16: the two scales diverged sharply as order volume grew.

=== step === concept

## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. *Forecasting: Principles and Practice (3rd ed.)*, Section 5.3, Fitted values and residuals: [otexts.com/fpp3/residuals.html](https://otexts.com/fpp3/residuals.html)
- Hyndman, R. J., and Athanasopoulos, G. *Forecasting: Principles and Practice (3rd ed.)*, Section 5.8, Evaluating point forecast accuracy: [otexts.com/fpp3/accuracy.html](https://otexts.com/fpp3/accuracy.html)
- R Core Team, `stats::fitted` documentation: [stat.ethz.ch R manual for fitted.values](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/fitted.values.html)
- Hyndman, R. J., and Koehler, A. B. (2006), *Another look at measures of forecast accuracy*, International Journal of Forecasting: [doi.org/10.1016/j.ijforecast.2006.03.001](https://doi.org/10.1016/j.ijforecast.2006.03.001)

=== step === complete

## You can read past fits and residuals honestly

You separated one-step fitted values (`y_hat[t | t-1]`) from true multi-step forecasts, measured held-out error with MAE and naive-scaled MASE, and split response residuals (original units) from innovation residuals (transformed scale) in base R. Next, you can put innovation residuals through formal autocorrelation checks such as the Ljung-Box test to verify whether any predictable signal remains.
