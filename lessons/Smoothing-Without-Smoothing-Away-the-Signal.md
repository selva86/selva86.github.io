---
title: "Additive and Nonparametric Models Lesson 1: Nonparametric Smoothing and Splines"
post_type: LESSON
description: "Fit and tune local regression (loess) and smoothing splines (smooth.spline) in base R to capture real curves without chasing noise."
catalog_blurb: "Capture real curved patterns while avoiding overfit noise."
curriculum_id: "4.100.1"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "1"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: ""
course_next: ""
lesson_access: "free"
target_minutes: "14"
webr: true
mathjax: false
---

=== step === cover
## Nonparametric Smoothing and Splines
<img src="www/lesson-scenes/Smoothing-Without-Smoothing-Away-the-Signal-v2.webp" alt="A twin-peaked skyline of stacked emerald and kraft-tan bicycle wheels sliced flat across the middle by a rigid charcoal ruler plank while a smooth amber curve traces over both rush-hour peaks and dips into the midday valley" class="lesson-scene-img">

A city bike-share team counts rentals across the day from early morning to late evening. Commuters surge during the morning and evening rushes, quiet down at lunch, and drop off after dark.

A straight-line model slices almost flat across the middle near 125 rentals all day. It misses the evening rush by more than 100 rides and over-predicts quiet late-evening hours by dozens more.

How do you fit a curve that follows real bends like both rush-hour peaks without chasing random spikes in the counts?

=== step === concept
## Why a Straight Line Fails on Curves

<img src="www/lesson-diagrams/Smoothing-Without-Smoothing-Away-the-Signal/straight-line-miss.svg" alt="Scatter plot of weekday bike rentals from 6 AM to 9 PM with two rush-hour peaks, a lunch dip, a flat straight lm fit, and dashed residual gaps" class="lesson-diagram">

A straight line forces one fixed slope across the entire day. Because rentals rise, dip, and rise again, that single slope balances out near zero and lands in the empty middle.

This mismatch is **underfitting** (high **bias**): the model is too rigid to bend with the real pattern. As the dashed gap marks show, the line sits far below both morning and evening rush peaks and above the lunch dip.

=== step === concept
## Simulating the Bike-Share Data and Split

::prose-only explains the simulated bike-share dataset and train/test split before running the baseline R code on the next slide

To test curves against a known daily pattern, we simulate the 61 quarter-hour weekday slots (6:00 AM to 9:00 PM) in R:

- **Daily signal:** a 45-ride baseline plus three positive bell-shaped bumps for the morning rush (`+145` near 8:12 AM), the evening rush (`+170` near 5:24 PM), and a smaller midday plateau (`+55` near 12:48 PM).
- **Noise and split:** random noise with SD 16 rides (floored at 10 rides), then 18 held-out test rows chosen while keeping 6:00 AM and 9:00 PM inside `train` so we only test predictions between 6:00 AM and 9:00 PM (we will see near the end what happens outside those edges).

=== step === concept
## Scoring the Straight-Line Baseline in R

The top lines build that exact 43-row `train` and 18-row `test` split so every code block runs standalone. The three `exp()` terms create the bumps (with `1.15`, `1.35`, and `1.9` controlling each bump's width), `pmax(10, ...)` applies the 10-ride floor, and `sample(2:60, 18)` keeps rows 1 and 61 in `train`.

Next comes an `rmse()` helper, followed by `lm_fit` scored on both splits:

```r
# Build the bike-share split and score a straight-line baseline
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

lm_fit <- lm(rides ~ hour, data = train)
c(train_rmse = round(rmse(train$rides, fitted(lm_fit)), 1),
  test_rmse  = round(rmse(test$rides, predict(lm_fit, newdata = test)), 1))
#> train_rmse  test_rmse 
#>         49         55 
```

Both training RMSE (49 rides) and held-out test RMSE (55 rides) are more than triple the 16-ride noise SD, showing the straight line misses the curved pattern on both training and held-out rows.

=== step === quiz
## Predict the Straight-Line Pattern

Suppose `lm_fit <- lm(rides ~ hour, data = train)` is fit to the two-peak bike rental data. What shape do the three predictions below follow?

::predict {"correct":2, "gate":true, "code":"predict(lm_fit, newdata = data.frame(hour = c(8, 13, 17)))", "ok":"Yes. A single straight line cannot bend up for both rushes and down for lunch, so it outputs three nearly flat numbers around 122 to 129.", "no":"Remember how many bends a straight line can make: it has only one slope across the whole day."}
- High at 8 AM, low at 1 PM, high again at 5 PM
- Nearly flat around 122 to 129 across all three hours
- Zero at 8 AM and sharply rising toward midnight
::hint Count the peaks in the weekday rental curve (two), then ask whether one slope can rise, fall, and rise again.

=== step === concept
## Thinking Locally: One Neighborhood at a Time

<img src="www/lesson-diagrams/Smoothing-Without-Smoothing-Away-the-Signal/loess-local-window.svg" alt="Local regression window centered at 8 AM highlighting the 12 nearest training points weighted by distance, with a short local curve and distant points greyed out" class="lesson-diagram">

To predict 8:00 AM rentals accurately, evening rides at 8:00 PM should not pull the estimate downward. What actually helps are the readings close to 8:00 AM.

With 43 training rows, a 30% neighborhood holds 12 training points (rounded down). Here are five of the 12 nearest to 8:00 AM, showing how weights fade smoothly to 0.00 at the window edge:

| Time (`hour`) | Rentals | Distance from 8 AM | Local weight |
| --- | --- | --- | --- |
| 7:45 AM (7.75) | 179 | 0.25 hr | 0.99 |
| 7:30 AM (7.50) | 179 | 0.50 hr | 0.93 |
| 8:30 AM (8.50) | 195 | 0.50 hr | 0.93 |
| 7:00 AM (7.00) | 114 | 1.00 hr | 0.54 |
| 6:15 AM (6.25) | 60 | 1.75 hr | 0.00 |

Points right next to 8:00 AM dominate the fit, while points farther away fade smoothly down to zero. Fitting a short local curve (not just a flat average) across all 12 neighbors, including higher counts not shown above, predicts **195.5 rides** at 8:00 AM (the orange dot in the diagram).

=== step === concept
## Local Regression with `loess()`
::prose-only names the method and describes the sliding window before the first R code slide

This neighborhood-weighted method is called **local regression** (in R, `loess()`). Rather than forcing one straight line across the entire day, it focuses on a small slice of nearby times around each target hour.

To build the full curve, R slides this neighborhood window across `hour`, fits a small local curve inside each window (a gentle parabola by default), and joins those local predictions smoothly.

=== step === concept
## Fitting Your First Local Curve with `loess()`

In R, `loess()` uses the same formula syntax as `lm()`. The new argument is `span`, the fraction of training points placed inside each local neighborhood window.

With 43 training points, `span = 0.30` includes the 12 closest neighbors (`floor(0.30 * 43) = 12`). Run the block below to see predictions at 8 AM, 1 PM, and 5 PM, plus training and held-out RMSE.

```r
# Fit local regression (span = 0.30) and score it on train and test
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

fit_loess <- loess(rides ~ hour, data = train, span = 0.30)
round(predict(fit_loess, newdata = data.frame(hour = c(8, 13, 17))), 1)
#>     1     2     3 
#> 193.0 100.1 211.0 
c(train_rmse = round(rmse(train$rides, fitted(fit_loess)), 1),
  test_rmse  = round(rmse(test$rides, predict(fit_loess, newdata = test)), 1))
#> train_rmse  test_rmse 
#>       12.6       16.4 
```

Training RMSE drops from 49 down to 12.6 rides, and held-out test RMSE drops from 55 down to 16.4 rides (right near the 16-ride noise SD). The curve cleanly separates 8 AM (193.0), 1 PM (100.1), and 5 PM (211.0).

Notice the 8:00 AM prediction prints 193.0 instead of the exact 195.5 local fit shown in the local-window diagram two slides back: to save work by default, `loess()` computes fits at a set of spaced-out hours and connects them smoothly rather than refitting directly at every single hour.

=== step === quiz
## Predict What `span` Controls

Fill in the two blanks describing how `loess()` tunes flexibility.

::fill-blank {"gate":true, "prompt":"In loess(), the ___ argument sets the fraction of training points inside each local neighborhood; shrinking it makes the fitted curve more ___.", "blanks":["span","wiggly"], "bank":["span","wiggly","formula","flat"], "ok":"Right. A smaller span pulls in fewer neighbors per local fit, so the curve bends more sharply and becomes more wiggly.", "no":"Think about the window size argument in loess() and what happens when fewer points average together inside each window."}
::hint Remember which argument we set to 0.30, and picture averaging a handful of nearby points instead of most of the day.

=== step === concept
## The Smoothness Trap: Underfit vs Overfit

<img src="www/lesson-diagrams/Smoothing-Without-Smoothing-Away-the-Signal/smoothness-three-fits.svg" alt="Three side-by-side loess curves comparing span 0.75 underfit, span 0.30 balanced fit, and span 0.15 overfit on bike rental counts" class="lesson-diagram">

Choosing `span` means balancing two opposite mistakes. Make `span` too large (left panel, `span = 0.75`) and each window averages peaks and valleys together, **underfitting** (smoothing away the real signal).

A moderate setting (middle panel, `span = 0.30`) follows both rush peaks and the lunch dip without hugging random spikes. Make `span` too small (right panel, `span = 0.15`) and each window listens to just a few points, **overfitting** (high **variance**: chasing random slot-to-slot noise).

=== step === concept
## Comparing Four `span` Settings in R

Run the loop below to compare four `span` values on both training and held-out test RMSE.

```r
# Compare train and held-out RMSE across four loess span settings
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

spans <- c(0.15, 0.30, 0.75, 1.00)
res <- data.frame(span = spans, train_rmse = NA, test_rmse = NA)
for (i in seq_along(spans)) {
  fit <- loess(rides ~ hour, data = train, span = spans[i])
  res$train_rmse[i] <- round(rmse(train$rides, fitted(fit)), 1)
  res$test_rmse[i]  <- round(rmse(test$rides, predict(fit, newdata = test)), 1)
}
res
#>   span train_rmse test_rmse
#> 1 0.15        7.6      18.4
#> 2 0.30       12.6      16.4
#> 3 0.75       33.5      38.7
#> 4 1.00       43.5      50.0
```

Watch the surprise in row 3: R's default is `span = 0.75` (32 of 43 training points per window), which more than doubles held-out error compared with `span = 0.30` (16.4 to 38.7 rides). Widening to `span = 1.00` climbs to 50.0, nearly as bad as `lm()`'s 55.0.

Meanwhile `span = 0.15` (only 6 neighbors) pushes training RMSE down to 7.6, yet held-out RMSE climbs back up to 18.4 because it memorizes noise.

=== step === quiz
## Diagnose a Small `span`

Which statements accurately describe a `loess()` curve whose `span` is too small (such as `span = 0.15` on these 43 training points)? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. A tiny window chases local noise, pulling training RMSE way down (7.6) while pushing held-out test RMSE back up (18.4).", "no":"Compare row 1 (span = 0.15) with row 2 (span = 0.30): training error shrinks sharply, while test error rises."}
- Its training RMSE drops very low because it hugs individual noisy points.
- It averages nearly the entire dataset inside each local window.
- Its held-out test RMSE climbs back up relative to a moderate span.
- It behaves just like a single straight line from lm().
::hint Look at `train_rmse` (7.6) and `test_rmse` (18.4) for `span = 0.15`, and recall it uses only 6 neighbors per window.

=== step === tryit
## Hands-On: Fit and Score a `loess()` Model

Fit a local regression named `fit_loess` predicting `rides` from `hour` on `train` with `span = 0.30`. Then compute its held-out RMSE on `test` using `predict()` and store it in `test_rmse`.

```r
# Fit a local regression with span = 0.30 and score it on test
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

fit_loess <- ____
test_rmse <- rmse(test$rides, ____)
round(test_rmse, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_loess[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_loess[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*test_rmse[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*test_rmse[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*test_rmse[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_loess\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_loess[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_loess[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?loess\\s*[(](?=[^()]*\\b(?:formula\\s*=\\s*)?rides\\s*~\\s*hour\\b)(?=[^()]*\\b(?:data\\s*=\\s*)?train\\b)(?=[^()]*\\bspan\\s*=\\s*0?\\.30*(?![0-9.]))(?![^()]*\\brides\\s*~[^()]*\\brides\\s*~)(?![^()]*\\btrain\\b[^()]*\\btrain\\b)(?![^()]*\\bspan\\b[^()]*\\bspan\\b)(?![^()]*\\bdegree\\b[^()]*\\bdegree\\b)(?!\\s*(?:(?:span|degree)\\s*=\\s*[0-9.]+\\s*,\\s*){0,2}train\\s*,\\s*(?:[^()]*,\\s*)?rides\\s*~)\\s*(?:(?:formula\\s*=\\s*)?rides\\s*~\\s*hour|(?:data\\s*=\\s*)?train|span\\s*=\\s*0?\\.30*(?![0-9.])|degree\\s*=\\s*2(?:\\.0+)?(?![0-9.]))(?:\\s*,\\s*(?:(?:formula\\s*=\\s*)?rides\\s*~\\s*hour|(?:data\\s*=\\s*)?train|span\\s*=\\s*0?\\.30*(?![0-9.])|degree\\s*=\\s*2(?:\\.0+)?(?![0-9.]))){2,3}\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*test_rmse[ \\t]*(?:<-|=)[ \\t]*(?:rmse\\s*[(]\\s*(?:(?:obs\\s*=\\s*)?test\\$rides\\s*,\\s*(?:pred\\s*=\\s*)?(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_loess\\s*,\\s*(?:newdata\\s*=\\s*)?(?:test|data\\.frame\\s*[(]\\s*hour\\s*=\\s*test\\$hour\\s*[)])|newdata\\s*=\\s*(?:test|data\\.frame\\s*[(]\\s*hour\\s*=\\s*test\\$hour\\s*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_loess)\\s*[)]|(?:pred\\s*=\\s*)?(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_loess\\s*,\\s*(?:newdata\\s*=\\s*)?(?:test|data\\.frame\\s*[(]\\s*hour\\s*=\\s*test\\$hour\\s*[)])|newdata\\s*=\\s*(?:test|data\\.frame\\s*[(]\\s*hour\\s*=\\s*test\\$hour\\s*[)])\\s*,\\s*(?:object\\s*=\\s*)?fit_loess)\\s*[)]\\s*,\\s*(?:obs\\s*=\\s*)?test\\$rides)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You fit loess() on train with span = 0.30 and scored it on test, reproducing the 16.4-ride held-out RMSE.", "no":"Fit loess(rides ~ hour, data = train, span = 0.30) into fit_loess, then pass predict(fit_loess, newdata = test) as the second argument of rmse()."}
::hint First blank uses `loess(rides ~ hour, data = train, span = ____)`.
::hint Second blank uses `predict(fit_loess, newdata = ____)` to evaluate on the held-out rows.
::solution
```r
# Fit a local regression with span = 0.30 and score it on test
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

fit_loess <- loess(rides ~ hour, data = train, span = 0.30)
test_rmse <- rmse(test$rides, predict(fit_loess, newdata = test))
round(test_rmse, 1)
#> [1] 16.4
```

=== step === concept
## A Second Smoother: Smoothing Splines

Local regression slides a window and fits a fresh model at each location. A **smoothing spline** (`smooth.spline()`) takes a second route: it builds one continuous flexible curve across the whole range of `hour`.

<img src="www/lesson-diagrams/Smoothing-Without-Smoothing-Away-the-Signal/spline-df-flexibility.webp" alt="Five alternating emerald and kraft-tan bicycle wheels in a twin-peak wave crossed by a straight charcoal rod, a smooth amber curve, and a dashed emerald curve hugging every wheel rim" data-caption="Low df stays straight (charcoal), moderate df curves smoothly (amber), and high df bends tightly around every wheel (emerald dashes)." class="lesson-intuition-img">

Its flexibility knob is `df` (**degrees of freedom**). Think of `df` as a flexibility budget ranging from `df = 2` (a straight line: an intercept and a slope) up toward the 43 unique training hours, where the curve bends tightly enough to nearly connect every point.

Note three key differences from `loess()` before you run it:

| Feature | `loess()` | `smooth.spline()` |
| --- | --- | --- |
| Inputs | Formula `rides ~ hour, data = train` | Vectors `train$hour, train$rides` |
| Flexibility knob | `span` (smaller = more wiggly) | `df` (larger = more wiggly) |
| Prediction call | `predict(fit, newdata = test)` | `predict(fit, x = test$hour)$y` |

Calling `predict()` on a `smooth.spline()` fit returns a list with `$x` and `$y`, so you append `$y` to grab the numeric predictions.

=== step === concept
## Seeing `df = 2, 14, 34` in Action

Run the code below to compare `df = 2`, `df = 14`, and `df = 34` on both training and held-out test RMSE.

```r
# Compare smoothing splines at df = 2, 14, and 34
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

for (d in c(2, 14, 34)) {
  sp <- smooth.spline(train$hour, train$rides, df = d)
  tr <- round(rmse(train$rides, predict(sp, x = train$hour)$y), 1)
  te <- round(rmse(test$rides, predict(sp, x = test$hour)$y), 1)
  cat("df =", d, " train =", tr, " test =", te, "\n")
}
#> df = 2  train = 49  test = 55 
#> df = 14  train = 11.5  test = 16.1 
#> df = 34  train = 3.5  test = 21 
```

At `df = 2`, the spline matches `lm()` to one decimal (49.0 train, 55.0 test). At `df = 14`, it hits the best balance of these three at 11.5 train and 16.1 test, whereas `df = 34` chases training noise down to 3.5 while held-out error climbs to 21.0.

=== step === quiz
## Match Each Smooth Setting to Its Behavior

Pair each model call with the behavior it produces on the bike-share data.

::match {"gate":true, "prompt":"Match each smoother setting to its effect:", "pairs":[["loess(span = 0.75)","Wide window; flattens both rush peaks"],["loess(span = 0.15)","Tiny window; chases single-slot noise"],["smooth.spline(df = 2)","Matches a rigid straight line"],["smooth.spline(df = 34)","Over-flexible; low train error, higher test error"]], "ok":"All four matched. Notice span and df move flexibility in opposite directions: smaller span and larger df both add wiggle.", "no":"Check which knob shrinks vs grows to add wiggle: smaller span is more flexible, while larger df is more flexible."}
::hint Start with the two extremes: `df = 2` is a straight line, and `span = 0.75` covers 32 of 43 training points.

=== step === concept
## Tuning `df` with Held-Out RMSE

Instead of guessing `df`, sweep a small grid of candidate values and judge every curve on the held-out `test` rows.

Run the loop below to trace the full curve from a straight line (`df = 2`) to a very wiggly fit (`df = 34`).

```r
# Sweep df values for smooth.spline() and judge by held-out RMSE
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

df_vals <- c(2, 4, 6, 8, 10, 14, 22, 34)
sp_res <- data.frame(df = df_vals, train_rmse = NA, test_rmse = NA)
for (i in seq_along(df_vals)) {
  sp <- smooth.spline(train$hour, train$rides, df = df_vals[i])
  sp_res$train_rmse[i] <- round(rmse(train$rides, predict(sp, x = train$hour)$y), 1)
  sp_res$test_rmse[i]  <- round(rmse(test$rides, predict(sp, x = test$hour)$y), 1)
}
sp_res
#>   df train_rmse test_rmse
#> 1  2       49.0      55.0
#> 2  4       38.5      43.8
#> 3  6       24.6      28.2
#> 4  8       18.5      21.3
#> 5 10       15.0      17.9
#> 6 14       11.5      16.1
#> 7 22        8.1      17.6
#> 8 34        3.5      21.0
```

Training RMSE drops strictly at every step down to 3.5, so training error would wrongly pick `df = 34`. Held-out test RMSE forms a clean U-shape and bottoms out at `df = 14` (16.1 rides), virtually matching tuned `loess(span = 0.30)` (16.4 rides).

=== step === widget
## Explore the Held-Out RMSE U-Curve

That U-shape from the `df` sweep shows the balance between underfitting (left) and overfitting (right): held-out error falls from 55.0 rides at `df = 2` to 16.1 at `df = 14`, then rises back to 21.0 at `df = 34`.

Switch between **line** (which keeps `df` on its true numeric scale, showing the steep drop from 2 to 14 and gentler rise to 34) and **bar** (which treats each tested `df` as an evenly spaced category, written `factor(df)` in the plot code, so bar heights are easy to compare).

Notice the bar view hides the wider gaps between 14, 22, and 34. Read the exact held-out RMSE values in the R data frame below (where `spline_u` holds a copy of the 8-row `sp_res` table from the previous slide), then click **Run** to render the chart.

::widget chart-plotter {"data":[{"x":2,"y":55.0},{"x":4,"y":43.8},{"x":6,"y":28.2},{"x":8,"y":21.3},{"x":10,"y":17.9},{"x":14,"y":16.1},{"x":22,"y":17.6},{"x":34,"y":21.0}],"x":"df","y":"test_rmse","geoms":["line","bar"],"code":{"line":"ggplot(spline_u, aes(df, test_rmse)) + geom_line()","bar":"ggplot(spline_u, aes(factor(df), test_rmse)) + geom_col()"}}

=== step === tryit
## Hands-On: Fit and Predict with `smooth.spline()`

Fit a smoothing spline named `fit_sp` on `train$hour` and `train$rides` with `df = 14`. Then extract the numeric vector of predictions for `test$hour` into `preds` (remember `predict()` returns a list, not a bare vector).

```r
# Fit a smoothing spline with df = 14 and compute held-out RMSE
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

fit_sp <- ____
preds  <- ____
round(rmse(test$rides, preds), 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_sp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*preds[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_sp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_sp[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_sp[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?smooth\\.spline\\s*[(](?=[^()]*\\b(?:x\\s*=\\s*)?train\\$hour\\b)(?=[^()]*\\b(?:y\\s*=\\s*)?train\\$rides\\b)(?=[^()]*\\bdf\\s*=\\s*14(?:\\.0+)?(?![0-9.]))(?![^()]*\\btrain\\$hour\\b[^()]*\\btrain\\$hour\\b)(?![^()]*\\btrain\\$rides\\b[^()]*\\btrain\\$rides\\b)(?![^()]*\\bdf\\b[^()]*\\bdf\\b)(?!\\s*(?:df\\s*=\\s*[0-9.]+\\s*,\\s*)?train\\$rides\\s*,\\s*(?:[^()]*,\\s*)?train\\$hour\\b)\\s*(?:(?:x\\s*=\\s*)?train\\$hour|(?:y\\s*=\\s*)?train\\$rides|df\\s*=\\s*14(?:\\.0+)?(?![0-9.]))(?:\\s*,\\s*(?:(?:x\\s*=\\s*)?train\\$hour|(?:y\\s*=\\s*)?train\\$rides|df\\s*=\\s*14(?:\\.0+)?(?![0-9.]))){2}\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?predict\\s*[(]\\s*(?:(?:object\\s*=\\s*)?fit_sp\\s*,\\s*(?:x\\s*=\\s*)?test\\$hour|x\\s*=\\s*test\\$hour\\s*,\\s*(?:object\\s*=\\s*)?fit_sp)\\s*[)]\\s*(?:\\$y|\\x5B\\s*\\x5B\\s*(?:\"y\"|'y')\\s*\\x5D\\s*\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on. Calling predict(fit_sp, x = test$hour)$y extracts the numeric predictions cleanly and gives a held-out RMSE of 16.1 rides.", "no":"Pass train$hour, train$rides, and df = 14 to smooth.spline(), then use predict(fit_sp, x = test$hour)$y to extract the predicted vector."}
::hint First blank: `smooth.spline(train$hour, train$rides, df = ____)`.
::hint Second blank: `predict(fit_sp, x = test$hour)$y` (do not forget `$y`).
::solution
```r
# Fit a smoothing spline with df = 14 and compute held-out RMSE
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]
test  <- bikes[test_idx, ]
rmse  <- function(obs, pred) sqrt(mean((obs - pred)^2))

fit_sp <- smooth.spline(train$hour, train$rides, df = 14)
preds  <- predict(fit_sp, x = test$hour)$y
round(rmse(test$rides, preds), 1)
#> [1] 16.1
```

=== step === concept
## What Happens Outside the Training Hours?

Earlier we kept 6:00 AM and 9:00 PM inside `train` so every test row stayed inside the training range. Compare what `loess()` and `smooth.spline()` return at both boundary anchors (6:00 AM, 9:00 PM) and one hour past each edge (5:00 AM, 10:00 PM):

<img src="www/lesson-diagrams/Smoothing-Without-Smoothing-Away-the-Signal/boundary-extrapolation.webp" alt="Twin-bump arch of emerald and kraft-tan bicycle wheels between two dashed charcoal boundary posts above a ground line, with an emerald curve stopping at the posts and an amber curve shooting straight outside and below the right ground line" data-caption="Past the dashed boundary posts, loess stops (emerald dots), while smooth.spline runs straight along each slope and plunges below zero (amber)." class="lesson-intuition-img">

```r
# Compare loess() and smooth.spline() at boundary and out-of-range hours
set.seed(7)
hour <- seq(6, 21, by = 0.25)
true_rides <- 45 + 145 * exp(-((hour - 8.2)^2) / (2 * 1.15^2)) +
  170 * exp(-((hour - 17.4)^2) / (2 * 1.35^2)) +
  55 * exp(-((hour - 12.8)^2) / (2 * 1.9^2))
bikes <- data.frame(hour = hour, rides = round(pmax(10, true_rides + rnorm(61, 0, 16))))
test_idx <- sort(sample(2:60, 18))
train <- bikes[-test_idx, ]

fit_loess <- loess(rides ~ hour, data = train, span = 0.30)
fit_sp    <- smooth.spline(train$hour, train$rides, df = 14)
hrs <- c(5, 6, 21, 22)
data.frame(
  hour   = hrs,
  loess  = round(predict(fit_loess, newdata = data.frame(hour = hrs)), 1),
  spline = round(predict(fit_sp, x = hrs)$y, 1)
)
#>   hour loess spline
#> 1    5    NA   71.6
#> 2    6  76.5   80.1
#> 3   21  40.9   41.7
#> 4   22    NA   13.3
```

`loess()` refuses to guess outside `6` to `21` and returns `NA` at 5:00 AM and 10:00 PM.

By contrast, `smooth.spline()` extends a straight line from each boundary. Stepping back one hour along the rising 6:00 AM slope (about `+8.5` rides/hr) moves from **80.1** down to **71.6** at 5:00 AM.

Stepping forward one hour along the falling 9:00 PM slope (about `-28.3` rides/hr before rounding) plunges from **41.7** to **13.3** at 10:00 PM, turning negative by 10:30 PM.

=== step === concept
## Three Traps to Avoid When Smoothing

Before applying smoothers on your own dataset, check these three everyday pitfalls:

| Trap | Why it hurts | Safe habit |
| --- | --- | --- |
| Tuning on training RMSE | More wiggle always lowers training error, even when fitting pure noise | Always score candidate `span` or `df` values on held-out data |
| Trusting default `span = 0.75` | Wide windows erase sharp curves like two daily rush peaks | Try several `span` values and compare held-out RMSE |
| Predicting outside the training range | `loess()` returns `NA`; `smooth.spline()` extends straight from 6 AM or 9 PM, drifting sharply (13.3 at 10 PM, negative by 10:30 PM) | Keep predictions inside observed `x` limits (like 6 AM to 9 PM) |

Keep in mind that on a single curved predictor, tuned `loess()` and tuned `smooth.spline()` usually land within a hair of each other (here 16.4 vs 16.1 rides). Always compare them against a simple `lm()` baseline first so you know a curve is actually worth the extra flexibility.

=== step === quiz
## Put the Smoothing Workflow in Order

Arrange these four steps into the right order for fitting a nonparametric smoother safely.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last:", "ok":"Exactly right. Hold out test rows, benchmark a straight line, sweep smoothness settings, and pick by held-out RMSE.", "no":"Start by protecting your evaluation data before fitting anything, and save choosing the best smoothness setting for last."}
- Split the data into training rows and held-out test rows (keeping endpoints in train).
- Fit a simple straight-line lm() baseline to measure the starting held-out RMSE.
- Fit loess() or smooth.spline() across several span or df values on the training rows.
- Pick the smoothness setting with the lowest held-out test RMSE and verify predictions stay in range.
::hint Step 1 creates your honest scoreboard before any model sees the data.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: Local Polynomial Regression Fitting (loess)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/loess.html)
- [R Documentation: Fit a Smoothing Spline (smooth.spline)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/smooth.spline.html)
- [R Documentation: Predict from Smoothing Spline Fit (predict.smooth.spline)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.smooth.spline.html)
- [James, Witten, Hastie, and Tibshirani: An Introduction to Statistical Learning](https://www.statlearning.com/)

=== step === complete
## You Can Smooth Curves Without Chasing Noise

You replaced a rigid straight line (`lm()` test RMSE 55.0 rides) with two base R smoothers: local regression (`loess()`, down to 16.4) and smoothing splines (`smooth.spline()`, down to 16.1).

You also saw why R's default `span = 0.75` flattens sharp peaks, why `predict(fit, x = ...)$y` matters for splines, and why held-out RMSE guards against both underfitting the signal and overfitting noise.
