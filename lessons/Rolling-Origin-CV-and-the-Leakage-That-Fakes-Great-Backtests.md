---
title: "The Expert Edge in Forecasting Like a Pro: Rolling-origin backtests without leakage"
description: "Build a leakage-free expanding-window rolling-origin backtest in base R and diagnose the four classic backtest bugs that silently fake better RMSE."
catalog_blurb: "Build leak-free rolling-origin backtests and spot four hidden evaluation bugs."
post_type: "LESSON"
curriculum_id: "5.150.1"
course_id: "ts-expert"
course_title: "The Expert Edge in Forecasting Like a Pro"
course_lesson: 1
course_total: 7
course_landing: "The-Expert-Edge-Forecasting-Like-a-Pro-Course.html"
course_prev: ""
course_next: "Conformal-Prediction-Intervals-for-Time-Series.html"
lesson_access: "free"
target_minutes: "16"
mathjax: false
webr: true
---

=== step === cover
## Rolling-origin backtests without leakage

<img src="www/lesson-scenes/Rolling-Origin-CV-and-the-Leakage-That-Fakes-Great-Backtests.webp" alt="A slate barrier separating a short emerald stack of past shoe boxes from a taller ochre stack of future shoe boxes, with a curved periscope peeking over the wall into the future" class="lesson-scene-img">

RidgeRun, a regional outdoor-sports brand, places weekly factory orders for trail-running shoes with a four-week delivery lead time. Before rolling out a new forecasting model, the team tested it on two years (104 weeks) of order history and celebrated an average error near 10 to 14 pairs a week.

Once live orders began arriving, actual weekly misses climbed closer to 30 pairs. Best-selling sizes sold out during a demand jump, and unsold stock piled up the month before.

What let the backtest look more than twice as accurate as live ordering turned out to be?

=== step === concept
## Meet RidgeRun's 104-week order history

Before blaming the model, look closely at the series you are trying to forecast. The code below builds 104 weeks of RidgeRun trail-shoe orders: a steady upward drift, a yearly seasonal wave, a sudden demand jump starting at week 80, and week-to-week carryover noise.

```r
# Build RidgeRun's 104-week trail-running-shoe order history
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
y[1:6]
#> [1] 155 177 170 178 187 193
c(yr1_mean = round(mean(y[1:52]), 1), yr2_mean = round(mean(y[53:104]), 1))
#> yr1_mean yr2_mean 
#>    177.9    267.0
y[78:83]
#> [1] 245 244 282 267 287 285
```

In that setup loop, `set.seed(42)` locks the random draws so everyone gets identical 104-week orders, `numeric(n)` creates a length-104 vector of zeros, and `rnorm(1, 0, 12)` adds one normal shock with standard deviation 12.

Three facts matter for every test ahead:

- Over the first six weeks (`y[1:6]`), orders climb from 155 to 193 pairs.
- Year 1 averaged 177.9 pairs per week, while Year 2 jumped to 267.0 pairs.
- Orders leaped from 244 to 282 pairs (week 79 to week 80).

When you forecast live, you only know orders up to today. Any test that quietly reaches past today's cutoff hands the model clues it will never have on ordering day (Friday).

=== step === concept
## One honest step ahead at origin t = 52

Start with one week ahead before tackling RidgeRun's four-week lead time. Look at one concrete week instead of a loop: imagine standing at the end of week 52 with orders `y[1:52]` on your desk, predicting week 53 using last week's order count (`lag1`).

```r
# Fit on weeks 2 to 52 only, then predict week 53
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(wk = wk, y = y, lag1 = c(NA, y[-n]))
fit52 <- lm(y ~ lag1, data = df[2:52, ])
pred53 <- predict(fit52, newdata = df[53, ])
round(c(pred = unname(pred53), actual = df$y[53], err = df$y[53] - unname(pred53)), 1)
#>   pred actual    err 
#>  211.6  209.0   -2.6
```

That week 53 error of -2.6 means the forecast came in 2.6 pairs too high.

Week 1 has no prior week (`lag1` is `NA`), so a `1:t` training window drops row 1 and fits on `2:t`. For clean printing, `unname(pred53)` strips the row-number label. Now repeat that exact cut one week later, then one week after that:

| Origin (`t`) | Training rows | Target week | Predicted | Actual | Error (`actual - pred`) |
|---|---|---|---|---|---|
| 52 | `2:52` | 53 | 211.6 | 209 | -2.6 |
| 53 | `2:53` | 54 | 205.5 | 234 | 28.5 |
| 54 | `2:54` | 55 | 228.5 | 241 | 12.5 |

That gives three crisp names for the pieces of an honest test: week `t` is the **forecast origin**, weeks `1:t` are the **training window**, and week `t + 1` is the **holdout target**. Notice that `df[53, ]` only supplies `lag1`, which equals `y[52]` (already known at origin 52).

=== step === quiz
## Quick check: read one origin slice

Look at the three lines below from a single iteration of a backtest. Which weeks fit the model, and which week does it predict?

::predict {"correct":2, "gate":true, "code":"t <- 60\nfit <- lm(y ~ lag1, data = df[2:t, ])\npredict(fit, newdata = df[t + 1, ])", "ok":"Exact match. Rows 2:60 fit the model using only history known at week 60, and row 61 predicts week 61 from lag1 = y[60].", "no":"Check the value of t and t + 1. The slice 2:t stops at week 60, and t + 1 points one row forward."}
- Fits on weeks 2 to 59 and predicts week 60
- Fits on weeks 2 to 60 and predicts week 61
- Fits on weeks 2 to 104 and predicts week 61
::hint Replace `t` with `60` in both `df[2:t, ]` and `df[t + 1, ]`.
::hint Row 1 is skipped for `NA`, while row 60 is the last week included in training.

=== step === concept
## March the origin forward across all 52 weeks

One week is mostly luck: week 53 came in 2.6 pairs too high (error -2.6), while week 54 was 28.5 pairs too low (error +28.5). To get a dependable score, move the origin forward one week at a time from week 52 through week 103, refitting inside the loop at each step.

| Step | Origin `t` | Training rows | Scored target |
|---|---|---|---|
| 1 | 52 | `2:52` (51 rows) | 53 |
| 2 | 53 | `2:53` (52 rows) | 54 |
| ... | ... | ... | ... |
| 52 | 103 | `2:103` (102 rows) | 104 |

```r
# Run an expanding-window 1-step-ahead rolling-origin backtest (weeks 52 to 103)
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(wk = wk, y = y, lag1 = c(NA, y[-n]))
origins <- 52:103
preds <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ lag1, data = df[2:t, ])
  preds[i] <- predict(fit, newdata = df[t + 1, ])
}
errs <- df$y[origins + 1] - preds
round(c(rmse = sqrt(mean(errs^2))), 2)
#>  rmse 
#> 14.26
```

Inside the loop, `seq_along(origins)` steps through positions 1 to 52. This procedure is an **expanding-window rolling-origin backtest**: the start stays anchored at the beginning of history, the cutoff `t` marches forward, and every forecast is scored on data strictly ahead of its cutoff.

Over 52 genuine out-of-sample weeks, `lm(y ~ lag1)` achieves an RMSE of 14.26 pairs for 1-week-ahead orders. (In day-to-day R packages, `forecast::tsCV()` wraps this same rolling-origin loop for standard forecasting models.)

=== step === tryit
## Build the expanding-window backtest yourself

Fill the two `____` blanks inside the `for` loop so each origin `t` trains only on weeks available through week `t`, then predicts the next week (`t + 1`). Run the code to confirm you get `14.26`.

```r
# Complete the expanding-window 1-step-ahead rolling-origin backtest
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(wk = wk, y = y, lag1 = c(NA, y[-n]))
origins <- 52:103
preds <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ lag1, data = df[2:____, ])
  preds[i] <- predict(fit, newdata = df[____, ])
}
rmse <- sqrt(mean((df$y[origins + 1] - preds)^2))
round(rmse, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*lm[ \\t]*[(][ \\t]*y[ \\t]*~[ \\t]*lag1[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?df\\x5B[ \\t]*[12][ \\t]*:[ \\t]*(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*,[ \\t]*\\x5D[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?df\\x5B[ \\t]*(?:(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D))[ \\t]*,[ \\t]*\\x5D[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rmse[ \\t]*(?:<-|=)[ \\t]*sqrt[ \\t]*[(][ \\t]*mean[ \\t]*[(])[\\s\\S]*$", "gate":true, "ok":"Clean backtest! Training stops at t and scoring looks one week ahead at t + 1, giving an honest RMSE of 14.26 pairs.", "no":"Check both blanks: the training slice must stop at t (never n or 104), and newdata must point one step ahead at df[t + 1, ]."}
::hint Replace the first blank with the current origin variable so training grows from 2 up to `t`.
::hint Replace the second blank with `t + 1` so each fit predicts the single holdout week immediately after the cutoff.
::solution
```r
# Complete the expanding-window 1-step-ahead rolling-origin backtest
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(wk = wk, y = y, lag1 = c(NA, y[-n]))
origins <- 52:103
preds <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ lag1, data = df[2:t, ])
  preds[i] <- predict(fit, newdata = df[t + 1, ])
}
rmse <- sqrt(mean((df$y[origins + 1] - preds)^2))
round(rmse, 2)
```

=== step === concept
## Leak 1: shuffling weeks breaks the clock

Now that you have a clean baseline loop, break it on purpose to see the four classic **data leakage** bugs (any backtest trick that slips future information into training or scoring).

When someone treats weekly orders like shuffled spreadsheet rows, they run **random 5-fold cross-validation** (also called k-fold CV, with k = 5): split the weeks into 5 random groups, hold out 1 group at a time, and fit the model on the other 4.

Remember that week 80 is where RidgeRun's orders jumped from 244 to 282 pairs. In the random 5-fold split ahead, 17 of the 24 future weeks from 81 to 104 end up inside training while week 80 is held out.

<img src="www/lesson-diagrams/Rolling-Origin-CV-and-the-Leakage-That-Fakes-Great-Backtests/expanding-window-vs-random-kfold.svg" alt="Top rows show expanding-window rolling-origin splits marching forward from origin 52 to 91 with training strictly left of the cutoff. Bottom row shows random 5-fold cross-validation with future training weeks leaking backward into a past held-out week." class="lesson-diagram">

Look at the dashed terracotta arrow in the bottom row pointing backward from future training weeks into a past held-out week. That backward arrow lets the model peek at later weeks' jump before predicting an earlier week.

=== step === concept
## Fit the trend-plus-season baseline cleanly

For Leak 1, we switch from `lag1` to a global trend-plus-season model. Because it fits one curve across all weeks rather than leaning on last week's count, the week-80 shuffling leak becomes unmistakable.

Here `s1` and `c1` are a `sin`/`cos` pair that captures a yearly wave starting at any season. The model `y ~ wk + s1 + c1` starts at `df[1:t, ]` with no `NA` lag row to drop. Its honest baseline sits higher than the `lag1` model's (14.26 pairs) because a global curve cannot react quickly to a sudden, lasting jump like week 80's.

```r
# Honest expanding-window baseline for the trend-plus-season model
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(
  wk = wk,
  y = y,
  s1 = sin(2 * pi * wk / 52),
  c1 = cos(2 * pi * wk / 52)
)
origins <- 52:103
p_honest <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ wk + s1 + c1, data = df[1:t, ])
  p_honest[i] <- predict(fit, newdata = df[t + 1, ])
}
rmse_hon <- sqrt(mean((df$y[53:n] - p_honest)^2))
round(c(honest = rmse_hon), 2)
#> honest 
#>  29.41
```

That gives a clean 52-week benchmark of 29.41 pairs for this model before we break the split.

=== step === concept
## Run random 5-fold CV and expose the leak

Now score the exact same model and weeks 53 to 104 with random 5-fold cross-validation. `rep(1:5, length.out = n)` assigns balanced fold IDs 1 to 5 across all 104 weeks before `sample()` shuffles them.

```r
# Random 5-fold CV on the exact same model and weeks 53 to 104
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(
  wk = wk,
  y = y,
  s1 = sin(2 * pi * wk / 52),
  c1 = cos(2 * pi * wk / 52)
)
set.seed(7)
folds <- sample(rep(1:5, length.out = n))
p_rand <- numeric(n)
for (f in 1:5) {
  fit <- lm(y ~ wk + s1 + c1, data = df[folds != f, ])
  p_rand[folds == f] <- predict(fit, newdata = df[folds == f, ])
}
rmse_rnd <- sqrt(mean((df$y[53:n] - p_rand[53:n])^2))
round(c(random_5fold = rmse_rnd, fake_drop = 29.41 - rmse_rnd), 2)
#> random_5fold    fake_drop 
#>        23.66         5.75
c(future_in_train = sum(folds[81:104] != folds[80]))
#> future_in_train 
#>              17
```

The final check confirms that 17 of the 24 future weeks after week 80 landed inside training while week 80 was held out (`folds[81:104] != folds[80]` marks every week outside week 80's fold as `TRUE`, and `sum()` counts each `TRUE` as 1).

Same model, same 52 scored weeks, yet random 5-fold CV reports 23.66 pairs instead of 29.41, shaving 5.75 pairs (nearly 20%) off the error. Random CV turns forecasting ahead into filling in a gap between past and future.

=== step === quiz
## Quick check: why random k-fold cheated

A teammate evaluates RidgeRun's trend-and-seasonality model with `sample()` and 5 random folds on all 104 weeks, reporting an RMSE 5.75 pairs lower than your rolling-origin test. What actually caused that gap?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Random folds mix later weeks (including the week-80 jump) into training while scoring earlier weeks, letting the model interpolate instead of forecast.", "no":"Look at which rows land inside folds != f. Random shuffling does not change the model formula or add extra historical weeks."}
- Five folds always give a lower RMSE than 52 expanding splits, even on shuffled noise
- Future weeks land inside the training folds and let the model fit the week-80 surge ahead of time
- Random k-fold silently drops the seasonal terms from `lm()`
::hint Ask whether a training fold contains later weeks while scoring an earlier held-out week.
::hint Check `folds[81:104]`: 17 of those 24 weeks after week 80 stay in training while week 80 is held out.

=== step === concept
## Leak 2: standardizing before splitting

Suppose you keep the expanding-window loop intact and never shuffle rows. Instead, you **standardize** the series using `(x - mean) / sd` on all 104 weeks **before** the loop starts. Analysts standardize to put inputs on a common scale before comparing them, or before pulling extreme forecasts toward the average (called **shrinkage**).

Run the code below to compare what is honestly known at origin `t = 52` against the full two-year file:

```r
# Compare Year 1 stats (known at week 52) with full 104-week stats
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
round(c(yr1_mean = mean(y[1:52]), yr1_sd = sd(y[1:52]), full_mean = mean(y), full_sd = sd(y)), 1)
#>  yr1_mean    yr1_sd full_mean   full_sd 
#>     177.9      27.7     222.4      52.1
```

Standardizing on all 104 weeks means the mean jumps from 177.9 to 222.4 pairs and the spread nearly doubles from 27.7 to 52.1, leaking Year 2's higher level and wider spread back into every Year 1 week.

=== step === concept
## Why plain lm() hides the scaling leak

Before blaming every model for that leak, check plain `lm()` first. Plain `lm()` adjusts its slope and intercept automatically, so standardizing the lagged predictor `lag1` (nearly the same values as `y`) before splitting produces the exact same predictions:

```r
# Check whether full-series scaling changes plain lm() predictions
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
lag1 <- c(NA, y[-n])
z_all <- (lag1 - mean(lag1, na.rm = TRUE)) / sd(lag1, na.rm = TRUE)
df_lm <- data.frame(y = y, lag1 = lag1, z_all = z_all)
origins <- 52:103
diffs <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  p_raw <- predict(lm(y ~ lag1, data = df_lm[2:t, ]), newdata = df_lm[t + 1, ])
  p_z <- predict(lm(y ~ z_all, data = df_lm[2:t, ]), newdata = df_lm[t + 1, ])
  diffs[i] <- abs(p_raw - p_z)
}
round(max(diffs), 10)
#> [1] 0
```

A `max(diffs)` of `0` proves that full-series scaling produces zero change in RMSE for plain `lm()` (ordinary least squares with no penalty shrinking slopes or pulling forecasts toward the mean; we test a shrinkage rule next).

=== step === quiz
## Quick check: what zero diff actually proves

You just saw `max(diffs)` equal `0` when comparing `lm(y ~ lag1)` against `lm(y ~ z_all)` across all 52 origins. What does that result actually tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Plain lm() absorbs linear rescaling into its slope and intercept, so the leak stays hidden there; it still biases methods that pull estimates toward the mean.", "no":"Remember what plain lm() just did: it adjusted its slope and intercept to cancel the rescaling, not because full-series stats were leak-free."}
- Standardizing on all 104 weeks is safe for every forecasting model
- Plain `lm()` hides the scaling leak, while models that pull estimates toward the mean can still be biased
- `z_all` cancels out the week-80 jump in every regression model
::hint Compare what plain `lm()` allows (free slope and intercept) with a model that penalizes or pulls estimates toward the mean.
::hint `max(diffs) = 0` only tested ordinary least squares (`lm()`), not every model family.

=== step === concept
## Why full-series scaling biases shrinkage forecasts

Full-series scaling strikes once you use methods that shrink predictions toward the average. Consider a simple 70% standardized shrinkage rule: `mu + sd * (0.7 * (y[t] - mu) / sd)`. It converts week `t` to a standardized value (z-score), keeps 70% of its distance from the mean, and transforms back to pairs.

Plug week 52 (`y[52] = 216`, actual week 53 = `209`) directly into that rule using the Year 1 stats (`177.9`, `27.7`) versus the leaked full-series stats (`222.4`, `52.1`):

| Stats used (`mu`, `sd`) | Formula at `y[52] = 216` | Forecast for week 53 |
|---|---|---|
| Honest Year 1 (`177.9`, `27.7`) | `177.9 + 27.7 * (0.7 * (216 - 177.9) / 27.7)` | **204.6** pairs |
| Leaked full series (`222.4`, `52.1`) | `222.4 + 52.1 * (0.7 * (216 - 222.4) / 52.1)` | **217.9** pairs |

Those leaked full-series stats raise week 52's shrunk forecast by **+13.4 pairs** (using unrounded means: `13.36`). The next slide shows why only the leaked mean actually drove that shift.

=== step === concept
## Why sd cancels in single-series shrinkage

Even though both `mu` and `sd` appeared in the shrinkage table, only the mean actually moved the forecast for week 52. Start with `mu + sd * (0.7 * (y[t] - mu) / sd)` and follow the two steps below:

| Step | Simplified expression | What happened |
|---|---|---|
| 1. Cancel `sd` | `mu + 0.7 * (y[t] - mu)` | Multiplying by `sd` and dividing by `sd` cancel out |
| 2. Combine `mu` terms | `0.3 * mu + 0.7 * y[t]` | Only `mu` and `y[t]` remain (`1 - 0.7 = 0.3`) |

Models combining multiple features on different units still depend on `sd` too.

=== step === quiz
## Quick check: what shifts the single-series forecast?

Once `sd` cancels out in the single-series shrinkage rule `0.3 * mu + 0.7 * y[t]`, which leaked full-series summary actually shifts week 52's forecast from `204.6` to `217.9`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! In 0.3(mu) + 0.7(y[t]), only the leaked full-series mean mu remains to pull week 52's forecast up from 204.6 to 217.9.", "no":"Look at the simplified single-series rule 0.3(mu) + 0.7(y[t]) and check whether sd still appears in it."}
- Only the full-series mean (`mu`)
- Only the full-series standard deviation (`sd`)
- Both `mu` and `sd` equally
::hint Scan `0.3 * mu + 0.7 * y[t]` for every summary statistic left after cancellation.
::hint Remember that multiplying by `sd` and dividing by `sd` cancel out in a single-series rule.

=== step === concept
## Why upward pull still lowers RMSE

At week 52 (actual week 53 = 209), the leaked forecast (217.9, miss 8.9) actually lost to the honest forecast (204.6, miss 4.4), so check one week later at `t = 53` to see why full-series scaling still lowers RMSE overall.

Let `mu_t` be the train-only mean of weeks `1:t`, and let `mu_all` be the leaked mean of all 104 weeks (`222.44`). At `t = 53` (`y[53] = 209`), honest `mu_t = 178.49` gives `0.3 * 178.49 + 0.7 * 209 = 199.85`, while leaked `mu_all = 222.44` gives `0.3 * 222.44 + 0.7 * 209 = 213.03`.

| Origin and target | Actual | Honest forecast (`mu_t`) | Leaked forecast (`mu_all`) | Closer to actual |
|---|---|---|---|---|
| `t = 52`, week 53 | 209 | `204.6` (miss `4.4`) | `217.9` (miss `8.9`) | Honest (`204.6`) |
| `t = 53`, week 54 | 234 | `199.85` (miss `34.15`) | `213.03` (miss `20.97`) | Leaked (`213.03`) |

Across origins 52 to 103, the train-only mean `mu_t` stays below `222.44`. Because `mu_all` is higher than `mu_t` at every origin, full-series scaling shifts every shrunk forecast higher than the honest shrunk forecast, cutting downward lag on rising weeks and the week-80 jump.

=== step === concept
## Measure the full-series scaling leak in R

Run both shrinkage rules across all 52 weeks (`52:103`), comparing honest train-only `mu_t`/`sd_t` against full-series `mu_all`/`sd_all`:

```r
# Compare honest train-only scaling vs full-series scaling in a shrunk rule
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
mu_all <- mean(y)
sd_all <- sd(y)
origins <- 52:103
p_hon <- numeric(length(origins))
p_lk <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  mu_t <- mean(y[1:t])
  sd_t <- sd(y[1:t])
  p_hon[i] <- mu_t + sd_t * (0.7 * (y[t] - mu_t) / sd_t)
  p_lk[i] <- mu_all + sd_all * (0.7 * (y[t] - mu_all) / sd_all)
}
r_hon <- sqrt(mean((y[origins + 1] - p_hon)^2))
r_lk <- sqrt(mean((y[origins + 1] - p_lk)^2))
round(c(honest = r_hon, full_scale_leak = r_lk, fake_drop = r_hon - r_lk), 2)
#>          honest full_scale_leak       fake_drop 
#>           24.69           20.16            4.53
```

Because `mu_all` already pulled in Year 2's higher demand ahead of time, shrunk forecasts shifted higher, pulling toward 222.4 pairs instead of 177.9 (at week 52; the train-only mean climbs gradually as `t` grows).

That **full-series preprocessing** leak dropped RMSE from 24.69 to 20.16 pairs (4.53 pairs too optimistic), even though the loop itself looked spotless. Compute every `mean()`, `sd()`, and scaling step **inside** the loop on `1:t` only.

=== step === quiz
## Quick check: estimate the leaked mean

Year 1 (52 weeks) averaged 178 pairs per week, and Year 2 (52 weeks) averaged 267 pairs per week. Estimate the full-series mean that leaks back into Year 1 if someone standardizes all 104 weeks before splitting.

::slider-guess {"gate":true, "min":170, "max":270, "step":1, "start":200, "answer":222, "tol":5, "label":"Full-series mean leaked across all 104 weeks", "unit":" pairs", "ok":"Spot on! Halfway between 178 and 267 is about 222.5 pairs (222.4 exact), shifting the shrinkage target 44.5 pairs higher (pulling week 52's shrunk forecast up by 13.4 pairs).", "no":"Both years have the exact same length (52 weeks each), so the full-series mean sits halfway between 178 and 267."}
::hint Year 1 and Year 2 each contain 52 weeks, so average the two means equally.
::hint Add 178 and 267, then divide by 2.

=== step === concept
## Leak 3: centered rolling averages sneak in tomorrow

Even if you keep scaling strictly inside `1:t`, a rolling feature built before the loop can still sneak tomorrow into today's row.

To smooth noisy weekly orders, analysts often build a 3-week moving average. A **trailing** average (call it `tma`) looks backward only, while a **centered** average (call it `cma`) takes one week behind, the current week, and one week ahead.

Check week 52 directly on RidgeRun's actual numbers (`w50 = 196`, `w51 = 209`, `w52 = 216`, `w53 = 209`):

| Feature at week 52 | Weeks averaged | Value | Uses target `w53` (209)? |
|---|---|---|---|
| Trailing 3-week average | `50, 51, 52` | `(196 + 209 + 216) / 3 = 207.0` | No (all known at week 52) |
| Centered 3-week average | `51, 52, 53` | `(209 + 216 + 209) / 3 = 211.3` | **Yes (peeks at week 53!)** |

Even if someone lags the smoothed column by 1 row (`cma_l1`) thinking that makes it safe, the leak survives. At `t = 52`, row 53's `cma_l1` holds `cma[52]`, which already averaged in `y[53]` (and in general, row `t + 1` holds `cma[t]`, baking in `y[t + 1]`).

In live ordering on Friday of week 52, week 53 has not happened yet, so `cma[52]` cannot even be computed.

=== step === concept
## Build trailing and centered averages in R

To build both columns cleanly in base R, `(y[1:(n - 2)] + y[2:(n - 1)] + y[3:n]) / 3` computes every 3-week average at once. Padding with two leading `NA`s versus one `NA` on each end changes alignment (placing weeks 1-3's average at week 3 for trailing `tma` and at week 2 for centered `cma`).

```r
# Build trailing (tma) and centered (cma) 3-week averages and inspect week 52
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
tma <- c(NA, NA, (y[1:(n - 2)] + y[2:(n - 1)] + y[3:n]) / 3)
cma <- c(NA, (y[1:(n - 2)] + y[2:(n - 1)] + y[3:n]) / 3, NA)
round(c(trail_w52 = tma[52], center_w52 = cma[52], actual_w53 = y[53]), 1)
#>  trail_w52 center_w52 actual_w53 
#>      207.0      211.3      209.0
```

Those three values match our hand-check table exactly: `cma[52] = 211.3` already mixes in `y[53] = 209.0`, whereas `tma[52] = 207.0` stops at week 52.

=== step === concept
## Compare trailing vs centered backtest RMSE

Now lag both smoothed columns by 1 row and run the exact same 52-week expanding-window test. `tma_l1` starts training at row 4 (skipping 3 leading `NA`s after lagging), while `cma_l1` starts at row 3 (skipping 2 leading `NA`s).

```r
# Compare lagged trailing vs lagged centered 3-week averages across weeks 52 to 103
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
tma <- c(NA, NA, (y[1:(n - 2)] + y[2:(n - 1)] + y[3:n]) / 3)
cma <- c(NA, (y[1:(n - 2)] + y[2:(n - 1)] + y[3:n]) / 3, NA)
df <- data.frame(
  y = y,
  tma_l1 = c(NA, tma[-n]),
  cma_l1 = c(NA, cma[-n])
)
origins <- 52:103
p_tma <- numeric(length(origins))
p_cma <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  p_tma[i] <- predict(lm(y ~ tma_l1, data = df[4:t, ]), newdata = df[t + 1, ])
  p_cma[i] <- predict(lm(y ~ cma_l1, data = df[3:t, ]), newdata = df[t + 1, ])
}
r_tma <- sqrt(mean((df$y[origins + 1] - p_tma)^2))
r_cma <- sqrt(mean((df$y[origins + 1] - p_cma)^2))
round(c(trailing = r_tma, centered_leak = r_cma, fake_drop = r_tma - r_cma), 2)
#>      trailing centered_leak     fake_drop 
#>         16.85          9.85          6.99
```

Lagging a centered average does not remove the leak: RMSE plunges from 16.85 pairs down to 9.85 pairs (a 6.99-pair drop before rounding the two scores, over 41% fake improvement).

=== step === quiz
## Quick check: name the safe window

Complete this rule so rolling features never leak future orders into a forecast made at origin `t`.

::fill-blank {"gate":true, "prompt":"To avoid peeking ahead at origin t, smooth past orders with a ___ rolling average rather than a ___ one, and compute scaling statistics using only weeks ___.", "blanks":["trailing","centered","1 to t"], "bank":["trailing","centered","1 to t","1 to 104","forward"], "ok":"Exactly right! Trailing windows and 1:t statistics respect the cutoff at week t, keeping future orders completely out of sight.", "no":"Look at which window stops at week t without stepping into t + 1, and which range matches the training history known at origin t."}
::hint The safe average only looks backward through week `t`; the leaky one straddles `t - 1`, `t`, and `t + 1`.
::hint Scaling stats can only use the weeks already observed by the end of origin `t`.

=== step === concept
## Why longer lead times are harder to forecast

So far we tested 1-week-ahead forecasts (`h = 1`), where honest RMSE was 14.26 pairs. Remember RidgeRun's real constraint from the opening problem: factory orders need a **four-week lead time** (`h = 4`). Each extra week ahead adds another round of unpredictable shocks and demand shifts, so week `t`'s orders carry less signal about week `t + h`.

Toggle between `bar` and `line` below to see how honest rolling-origin RMSE grows as we push the forecast horizon from 1 week out to 4 weeks ahead (each model predicts `y[t + h]` using only `lag_h`, which is week `t`'s order count stored `h` weeks later):

::widget chart-plotter {"data":[{"x":"1 wk","y":14.26},{"x":"2 wk","y":20.21},{"x":"3 wk","y":25.72},{"x":"4 wk","y":30.41}],"geoms":["bar","line"],"x":"horizon","y":"rmse","code":{"bar":"ggplot(df, aes(factor(horizon, levels = horizon), rmse)) +\n  geom_col()","line":"ggplot(df, aes(factor(horizon, levels = horizon), rmse, group = 1)) +\n  geom_line() +\n  geom_point()"}}

By 4 weeks ahead, honest error more than doubles from 14.26 to 30.41 pairs. Knowing that shape gives you an instant smell test: if a 4-week-ahead backtest reports an error near 14 pairs, suspect a horizon leak before celebrating.

=== step === concept
## Leak 4: ignoring the h = 4 horizon gap

Look closely at what exists on your desk at the end of week 52 when you must order stock arriving for week 56 (`h = 4`). Weeks 53, 54, and 55 have not happened yet.

<img src="www/lesson-diagrams/Rolling-Origin-CV-and-the-Leakage-That-Fakes-Great-Backtests/h4-horizon-gap-and-embargo.svg" alt="Timeline at origin week 52 predicting target week 56, showing safe training rows 5 to 52, allowed lag4 arrow from week 52 to 56, hatched unknown gap weeks 53 to 55, and leaking lag1 arrow jumping from week 55 to 56." class="lesson-diagram">

Compare the safe green arrow from week 52 to 56 against the leaking red `lag1` arrow jumping out of the hatched unknown gap (weeks 53 to 55). Training starts at row 5 because row 5 is the first row with a non-missing `lag4`.

At origin 52 predicting week 56, that gap creates two ways a multi-step backtest silently leaks:

- **Leak 4a (training overlap):** fitting on `df[5:55, ]` (for example, by training on every row before target week 56) mixes future rows through week 55 into training targets, violating the **embargo gap** of unknown weeks 53 to 55.
- **Leak 4b (horizon feature leak):** predicting week 56 with `lag1` silently feeds actual `y[55]` when only `y[52]` is known at origin 52, turning a 4-week task into a 1-week task.

In general, for any horizon `h`, the last unknown week before target `t + h` is `t + h - 1` (which is `t + 3` when `h = 4`).

=== step === concept
## Measure both h = 4 leaks in R

Run the honest 4-week forecast alongside both horizon leaks inside the exact same loop. `origins` stops at 100 instead of 103 so target week `t + 4` stays inside our 104-week series, and `df[5:t, ]` skips rows 1 to 4 because `lag4` has four leading `NA`s:

```r
# Compare honest h = 4 forecast vs overlap leak and missing-horizon leak
set.seed(42)
n <- 104
wk <- 1:n
e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(
  y = y,
  lag1 = c(NA, y[-n]),
  lag4 = c(rep(NA, 4), y[1:(n - 4)])
)
origins <- 52:100
p_ok <- numeric(length(origins))
p_ov <- numeric(length(origins))
p_l1 <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  p_ok[i] <- predict(lm(y ~ lag4, data = df[5:t, ]), newdata = df[t + 4, ])
  p_ov[i] <- predict(lm(y ~ lag4, data = df[5:(t + 3), ]), newdata = df[t + 4, ])
  p_l1[i] <- predict(lm(y ~ lag1, data = df[2:t, ]), newdata = df[t + 4, ])
}
act <- df$y[origins + 4]
round(c(honest_h4 = sqrt(mean((act - p_ok)^2)), overlap_leak = sqrt(mean((act - p_ov)^2)), horizon_leak = sqrt(mean((act - p_l1)^2))), 2)
#>    honest_h4 overlap_leak horizon_leak 
#>        30.41        28.34        14.17
```

Read all three numbers against the previous chart:

- `honest_h4 = 30.41`: the true 4-week-ahead error when training and features both stop at week `t`.
- `overlap_leak = 28.34`: about 2 pairs too rosy from leaking weeks `t + 1` to `t + 3` (weeks 53 to 55 at origin 52) into training targets.
- `horizon_leak = 14.17`: less than half the real error (and nearly identical to the honest 1-week bar at `14.26`) from feeding `lag1 = y[t + 3]`.

=== step === quiz
## Quick check: order the honest h = 4 step

Arrange these four actions in the exact order that keeps one iteration at origin `t` free of leakage for a 4-week-ahead (`h = 4`) backtest.

::reorder {"gate":true, "prompt":"Put the steps for one origin-t iteration in order from first to last:", "ok":"Clean order! Slice strictly up to t, compute preprocessing and trailing features inside that window, fit the model, and only then score week t + 4.", "no":"Think about the clock: you must restrict the data to weeks 1:t before computing stats or fitting, and scoring t + 4 always comes last."}
- Slice training rows so every target finishes at or before week t
- Compute scaling stats and trailing features using only weeks 1:t
- Fit the forecasting model on that origin's training slice
- Predict week t + 4 from inputs known at week t, then score against actual y[t + 4]
::hint Before fitting any model, decide which rows are legally visible at week `t`.
::hint Scaling and smoothing must happen after slicing, never on the full 104-week vector.

=== step === tryit
## Repair the leaked h = 4 backtest

The starter loop below predicts week `t + 4` across origins `52:100`, with two `____` blanks where the leaked feature (`lag1`) and overlapping slice (`t + 3`) used to sit. Fill both blanks so the backtest respects the 4-week horizon gap and prints `30.41`.

```r
# Fix the two leaks in this 4-week-ahead (h = 4) backtest
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(
  y = y,
  lag1 = c(NA, y[-n]),
  lag4 = c(rep(NA, 4), y[1:(n - 4)])
)
origins <- 52:100
preds <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ ____, data = df[5:____, ])
  preds[i] <- predict(fit, newdata = df[t + 4, ])
}
rmse_h4 <- sqrt(mean((df$y[origins + 4] - preds)^2))
round(rmse_h4, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*lm[ \\t]*[(][ \\t]*y[ \\t]*~[ \\t]*lag4[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?df\\x5B[ \\t]*[1-5][ \\t]*:[ \\t]*(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*,[ \\t]*\\x5D[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*predict[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?df\\x5B[ \\t]*(?:(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*\\+[ \\t]*4|4[ \\t]*\\+[ \\t]*(?:t|origins\\x5B[ \\t]*i[ \\t]*\\x5D))[ \\t]*,[ \\t]*\\x5D[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rmse_h4[ \\t]*(?:<-|=)[ \\t]*sqrt[ \\t]*[(][ \\t]*mean[ \\t]*[(])[\\s\\S]*$", "gate":true, "ok":"Fixed! Using lag4 and stopping training at row t removes both leaks and restores the honest 4-week RMSE of 30.41 pairs.", "no":"At origin t predicting week t + 4, only lag4 (y[t]) is known and training rows must stop at t (never t + 3 or n)."}
::hint Which lag column in `df` equals `y[t]` when `predict()` reads row `t + 4`?
::hint Set the end of `df[5:____, ]` to `t` so no targets from weeks `t + 1` to `t + 3` enter training.
::solution
```r
# Fix the two leaks in this 4-week-ahead (h = 4) backtest
set.seed(42)
n <- 104; wk <- 1:n; e <- numeric(n)
for (t in 2:n) e[t] <- 0.65 * e[t - 1] + rnorm(1, 0, 12)
y <- round(150 + 1.1 * wk + 35 * sin(2 * pi * wk / 52) + ifelse(wk >= 80, 55, 0) + e)
df <- data.frame(
  y = y,
  lag1 = c(NA, y[-n]),
  lag4 = c(rep(NA, 4), y[1:(n - 4)])
)
origins <- 52:100
preds <- numeric(length(origins))
for (i in seq_along(origins)) {
  t <- origins[i]
  fit <- lm(y ~ lag4, data = df[5:t, ])
  preds[i] <- predict(fit, newdata = df[t + 4, ])
}
rmse_h4 <- sqrt(mean((df$y[origins + 4] - preds)^2))
round(rmse_h4, 2)
```

=== step === concept
## All four leaks side by side

Put every matched comparison on one table so you can see the size of each illusion. The model family and scored target weeks match within each row, and **live ordering error did not improve by a single pair**.

```r
# Print matched honest vs leaked RMSE across all four bugs
board <- data.frame(
  bug = c("Random 5-fold CV", "Full-series scaling", "Centered 3-wk avg", "Missing h=4 gap"),
  honest = c(29.41, 24.69, 16.85, 30.41),
  leaked = c(23.66, 20.16, 9.85, 14.17)
)
board$fake_drop <- round(board$honest - board$leaked, 2)
board$pct_lower <- round(100 * board$fake_drop / board$honest, 1)
board
#>                   bug honest leaked fake_drop pct_lower
#> 1    Random 5-fold CV  29.41  23.66      5.75      19.6
#> 2 Full-series scaling  24.69  20.16      4.53      18.3
#> 3   Centered 3-wk avg  16.85   9.85      7.00      41.5
#> 4     Missing h=4 gap  30.41  14.17     16.24      53.4
```

(Note: subtracting the unrounded centered-average values gave 6.99 pairs; rounding each column first prints 7.00. And training-target overlap `5:(t + 3)` alone shaved `h = 4` RMSE from 30.41 to 28.34 pairs.)

That solves RidgeRun's opening mystery completely: the largest drop in the table is 53.4% from the missing `h = 4` gap, turning a true 30.41-pair error into 14.17 pairs. Backtest numbers near 10 to 14 pairs were artifacts of peeking at the future.

=== step === quiz
## Quick check: diagnose each symptom

Match each suspicious backtest symptom on the left to the exact leakage bug behind it on the right.

::match {"gate":true, "prompt":"Match each symptom to the leakage bug that causes it:", "pairs":[["Error is cut nearly in half vs a trailing average","Centered rolling average peeking ahead"],["4-week forecast scores like a 1-week forecast","Feeding actual t + h - 1 into horizon h"],["Model fits smoothly across a sudden demand jump","Random k-fold shuffling across time"],["Shrunk Year 1 forecasts drift toward Year 2","Full-series scaling before splitting"]], "ok":"Nailed all four! Each symptom leaves a distinctive fingerprint you can spot before ever trusting a backtest score.", "no":"Look at the specific clue in each symptom: halving a smoothing error, matching h = 1 accuracy at h = 4, bridging a jump, or drifting toward Year 2."}
::hint Compare the 4-week score (14.17) against the 1-week score (14.26) from our chart.
::hint Shrinking Year 1 toward 222.4 instead of 177.9 happens when `mean(y)` uses the entire file.

=== step === quiz
## Quick check: which safeguards hold up?

Select every practice below that genuinely protects a rolling-origin backtest from data leakage.

::multi-select {"correct":[1,3,5], "gate":true, "ok":"All three safeguards selected! Fitting and scaling inside 1:t, checking origin-t feature availability, and preventing target overlap keep every test honest.", "no":"Three of the five practices respect the cutoff at origin t. Reject anything that shuffles time or averages across future weeks."}
- Fit `lm()` and compute `mean()` and `sd()` strictly inside each origin's `1:t` window
- Smooth the full 104-week demand vector with a centered average before entering the loop
- Confirm every feature predicting `t + h` was already observed by the end of week `t`
- Shuffle rows with `sample()` first so every fold mixes Year 1 and Year 2 demand
- Keep an embargo gap so no training row's target falls after origin `t`
::hint Two options explicitly violate the clock by peeking past week `t`.
::hint Keep every rule that forces origin `t` to see only data available on Friday of week `t`.

=== step === concept
## A quick leakage audit before trusting any score

Whenever someone brings you a backtest error that drops sharply after a "simple" feature or split change, run these four checks before celebrating:

- **Clock test:** Did the split preserve time order, fitting strictly on past rows before scoring future rows?
- **Scaling test:** Were `mean()`, `sd()`, and every preprocessing step recomputed inside each origin's `1:t` slice?
- **Window test:** Do all rolling averages and feature transforms stop at week `t` (trailing, never centered)?
- **Lead-time test:** For a horizon `h` decision, are training targets at or before `t` and are all test inputs available at week `t` (never `t + h - 1`)?

If a single answer is "no" or "not sure," assume the reported RMSE is optimistic until you re-run it inside a clean expanding-window loop.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Section 5.10: Time series cross-validation](https://otexts.com/fpp3/tscv.html). OTexts.
- Hyndman, R. J. (forecast package). [tsCV: Time series cross-validation reference](https://pkg.robjhyndman.com/forecast/reference/tsCV.html).
- Tashman, L. J. (2000). [Out-of-sample tests of forecasting accuracy: An analysis and review](https://doi.org/10.1016/S0169-2070%2800%2900065-0). International Journal of Forecasting, 16(4), 437-450.
- Kaufman, S., Rosset, S., Perlich, C., and Stitelman, O. (2012). [Leakage in data mining: Formulation, detection, and avoidance](https://doi.org/10.1145/2382577.2382579). ACM Transactions on Knowledge Discovery from Data, 6(4), Article 15.

=== step === complete
## Backtests you can actually trust

You just built a leakage-free expanding-window rolling-origin backtest in pure base R for both 1-week and 4-week-ahead orders. You also planted and diagnosed the four classic leaks: random k-fold shuffling, full-series scaling, centered rolling averages, and missing horizon or embargo gaps.

Keep those four audit checks handy whenever a backtest score looks too good to be true, because live accuracy never changes when a leak flatters the error. Next up: building prediction intervals that measure forecast uncertainty honestly.
