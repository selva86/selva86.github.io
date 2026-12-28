---
title: "ML Workflow Lesson 2: The Bias-Variance Tradeoff"
description: "Diagnose underfitting and overfitting in R by comparing training and test RMSE, then simulate how bias squared, variance, and irreducible noise form the U-shaped test error curve."
catalog_blurb: "Diagnose underfitting and overfitting using bias, variance, and test error."
post_type: "LESSON"
curriculum_id: "6.10.2"
course_id: "ds-ml-workflow"
course_title: "The Machine Learning Workflow in R"
course_lesson: "2"
course_total: "4"
course_landing: "R-ML-Workflow-Course.html"
course_prev: "Framing-a-Problem-as-ML.html"
course_next: "Train-Validation-Test-and-Data-Leakage.html"
lesson_access: "free"
target_minutes: "15"
webr: true
mathjax: false
---

=== step === cover
## The Bias-Variance Tradeoff

<img src="www/lesson-scenes/The-Bias-Variance-Tradeoff.webp" alt="A greenhouse planter with a curved emerald foliage mound crossed by a flat charcoal straight line and a wildly zig-zagging amber curve chasing water droplets" class="lesson-scene-img">

A commercial tomato greenhouse logs peak afternoon temperature and daily water uptake (in liters) for 20 past days. Plants drink slowly on cool days, drink much more around 24 C, and slow down again when afternoon heat partially closes their leaves.

A straight line ignores that curve and misses by nearly 5 L on average. So an analyst bends the model into a steep degree-16 curve that weaves close to almost every past reading, dropping past-day error all the way down to 1.35 L.

When 20 fresh days arrive next month, that steep curve misses by 4.97 L on average, slightly worse than the plain straight line (4.91 L) and far worse than a simple smooth arc (3.68 L). Why did a model that looked nearly perfect on past days fail so badly on new ones?

=== step === concept
## Meet the Greenhouse Data

Before fitting any model, build the greenhouse dataset in R so you can inspect the numbers directly. In our simulation, true average uptake rises from 22 L at 16 C to a peak near 30 L around 24 C, then drops toward 17 L at 34 C.

Real greenhouse days never sit cleanly on that curve. Shifting cloud cover, humidity, and soil moisture add random day-to-day scatter with a standard deviation of 3 L. Because temperature alone cannot predict whether a cloud bank rolled past, statisticians call this unavoidable scatter **irreducible noise**.

Run the code below to create 20 past training days and 20 fresh test days across 16 C to 34 C, then inspect the first four training days. Here `set.seed(2)` locks the random draws so everyone gets the same numbers, and `22 + 8 * sin((temp - 16) / 4.8)` defines the smooth true curve.

```r
# Build 20 training days and 20 test days for greenhouse water uptake (L)
true_fn <- function(temp) 22 + 8 * sin((temp - 16) / 4.8)
xs <- seq(16, 34, length.out = 20)
set.seed(2)
train <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
test  <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
round(head(train, 4), 2)
#>    temp water
#> 1 16.00 19.31
#> 2 16.95 24.12
#> 3 17.89 29.84
#> 4 18.84 23.07
```

Notice the `10.5 L` jump between `16.00 C` (`19.31 L`) and `17.89 C` (`29.84 L`), before uptake dips to `23.07 L` at `18.84 C`.

=== step === concept
## Signal vs. Noise in That 10.5 L Jump

Split that `10.5 L` jump between Day 1 and Day 3 into the smooth true curve plus day-to-day random swings:

| Day | Temperature | Logged Uptake | True Curve | Random Swing |
|---|---:|---:|---:|---:|
| Day 1 | 16.00 C | 19.31 L | 22.00 L | -2.69 L |
| Day 3 | 17.89 C | 29.84 L | 25.08 L | +4.76 L |

Day 1 dipped `2.69 L` below the curve while Day 3 jumped `4.76 L` above it. Those opposite random swings (`7.45 L`) plus the curve's `3.08 L` rise produce the `10.53 L` (~`10.5 L`) jump.

=== step === concept
## Three Levels of Flexibility

With the 20 training days ready, compare three curves of different flexibility.

In R, `lm(water ~ poly(temp, d), data = train)` fits a polynomial curve of degree `d`. The degree controls **model flexibility**: degree 1 draws a stiff straight line, degree 2 allows one smooth bend, and degree 16 unlocks enough bends to chase almost every training dot.

Compare those three fits against the true curve on the exact same 20 training days:

<img src="www/lesson-diagrams/The-Bias-Variance-Tradeoff/three-fits.svg" alt="Three side-by-side plots of the 20 greenhouse training days comparing degree 1 underfit, degree 2 smooth arc, and degree 16 wiggly overfit" class="lesson-diagram">

The degree-1 line is too rigid to bend with the greenhouse hump, so it misses both ends and the peak. That failure is **underfitting**.

The degree-2 arc hugs the true curve without reacting to stray jumps. The degree-16 curve twists steeply to hit almost every dot, even spiking far past the chart borders between edge readings. Chasing random noise like that is **overfitting**.

=== step === quiz
## Quick Check: Read the Fit

Fill both blanks to match each curve behavior to its name.

::fill-blank {"gate":true, "prompt":"A degree-1 straight line misses a curved pattern because it is too stiff, which is called ___. A degree-16 curve bends wildly to chase stray training dots, which is called ___.", "blanks":["underfitting","overfitting"], "bank":["underfitting","overfitting","noise","flexibility"], "ok":"Exactly right. Too little flexibility causes underfitting, and chasing random scatter causes overfitting.", "no":"Match the stiff line missing the true curve with the term for being too simple, and the wiggly curve chasing stray dots with the term for being too flexible."}
::hint A stiff model does not fit the underlying signal well enough.
::hint A wiggly model fits the random noise too closely.

=== step === concept
## How RMSE Scores Past vs. New Days

A plot shows the shape of each mistake, so we need one number for the average error size in liters. If a model misses by `+4 L` on one day and `-4 L` on another, those misses average to `0`.

Squaring them gives `16` and `16` (average `16`), and taking `sqrt(16)` recovers `4 L`. That metric is **RMSE** (root mean squared error): subtract each prediction from actual uptake, square, average, and take the square root.

Check two scores for every model:

- **Training RMSE:** grades the model on the 20 past days it learned from.
- **Test RMSE:** grades the model on 20 fresh unseen days.

=== step === concept
## Comparing Degrees 1, 2, and 16 in R

Now compute both scores across degrees 1, 2, and 16 on our 20-day greenhouse logs (`predict(fit)` predicts on the training days, while `predict(fit, newdata = test)` predicts on fresh days). In `cat(sprintf(...))`, `%2d` prints a 2-character integer degree, `%.2f` prints 2 decimal places, and `\n` starts a new line.

```r
# Compare training RMSE and test RMSE for degrees 1, 2, and 16
true_fn <- function(temp) 22 + 8 * sin((temp - 16) / 4.8)
xs <- seq(16, 34, length.out = 20)
set.seed(2)
train <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
test  <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
rmse <- function(actual, predicted) sqrt(mean((actual - predicted)^2))

for (d in c(1, 2, 16)) {
  fit <- lm(water ~ poly(temp, d), data = train)
  tr_err <- rmse(train$water, predict(fit))
  te_err <- rmse(test$water, predict(fit, newdata = test))
  cat(sprintf("deg %2d | train: %.2f L | test: %.2f L\n", d, tr_err, te_err))
}
#> deg  1 | train: 4.77 L | test: 4.91 L
#> deg  2 | train: 3.23 L | test: 3.68 L
#> deg 16 | train: 1.35 L | test: 4.97 L
```

Look closely at degree 16. Even the true curve misses by about 3 L on average (matching our 3 L noise standard deviation), so 1.35 L means the curve bent into the noise. Its test RMSE jumps to 4.97 L, worse than degree 1 (4.91 L) and much worse than degree 2 (3.68 L).

=== step === tryit
## Your Turn: Score a Degree-5 Model

The setup below fits a degree-5 polynomial called `fit5` on the same greenhouse data. Fill in both blanks to compute `train_rmse` and `test_rmse` using `sqrt()`, `mean()`, and `predict()`.

Be sure to pass `newdata = test` inside `predict()` when scoring `test_rmse`, or R will silently reuse the training predictions.

```r
# Compute training and test RMSE for a degree-5 polynomial fit
true_fn <- function(temp) 22 + 8 * sin((temp - 16) / 4.8)
xs <- seq(16, 34, length.out = 20)
set.seed(2)
train <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
test  <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
fit5 <- lm(water ~ poly(temp, 5), data = train)

train_rmse <- ____
test_rmse  <- ____
c(train = train_rmse, test = test_rmse)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*train_rmse[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*train_rmse[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*test_rmse[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*test_rmse[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*train_rmse[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:train\\$water[ \\t]*-[ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit5(?:[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?train)?[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit5(?:[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?train)?[ \\t]*[)][ \\t]*-[ \\t]*train\\$water)[ \\t]*[)]|(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*fit5[ \\t]*[)]|fit5\\$residuals))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:train\\$water[ \\t]*-[ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit5(?:[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?train)?[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit5(?:[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?train)?[ \\t]*[)][ \\t]*-[ \\t]*train\\$water)[ \\t]*[)]|(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*fit5[ \\t]*[)]|fit5\\$residuals))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*test_rmse[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:test\\$water[ \\t]*-[ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit5[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?test[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit5[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?test[ \\t]*[)][ \\t]*-[ \\t]*test\\$water)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:test\\$water[ \\t]*-[ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*fit5[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?test[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*fit5[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?test[ \\t]*[)][ \\t]*-[ \\t]*test\\$water)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Degree 5 drops training RMSE to 2.98 L while test RMSE sits at 3.69 L, right around degree 2.", "no":"Use sqrt(mean((actual - predicted)^2)) for both lines, using train$water with predict(fit5) and test$water with predict(fit5, newdata = test)."}
::hint For training RMSE, subtract `predict(fit5)` from `train$water`, square the difference, take `mean()`, then `sqrt()`.
::hint For test RMSE, replace `train$water` with `test$water` and pass `newdata = test` into `predict(fit5, newdata = test)`.
::solution
```r
# Compute training and test RMSE for a degree-5 polynomial fit
true_fn <- function(temp) 22 + 8 * sin((temp - 16) / 4.8)
xs <- seq(16, 34, length.out = 20)
set.seed(2)
train <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
test  <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
fit5 <- lm(water ~ poly(temp, 5), data = train)

train_rmse <- sqrt(mean((train$water - predict(fit5))^2))
test_rmse  <- sqrt(mean((test$water - predict(fit5, newdata = test))^2))
c(train = train_rmse, test = test_rmse)
```

=== step === concept
## Sweeping Seven Flexibility Levels

Checking one degree at a time makes trends hard to see. Use a `for` loop across degrees 1, 2, 3, 5, 8, 12, and 16 to print the full comparison table side by side. Here `numeric(length(degs))` pre-allocates empty result slots, and `seq_along(degs)` loops over positions 1 through 7.

```r
# Sweep polynomial degrees 1 to 16 on one train/test split
true_fn <- function(temp) 22 + 8 * sin((temp - 16) / 4.8)
xs <- seq(16, 34, length.out = 20)
set.seed(2)
train <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))
test  <- data.frame(temp = xs, water = true_fn(xs) + rnorm(20, 0, 3))

degs <- c(1, 2, 3, 5, 8, 12, 16)
train_err <- numeric(length(degs))
test_err  <- numeric(length(degs))
for (i in seq_along(degs)) {
  fit <- lm(water ~ poly(temp, degs[i]), data = train)
  train_err[i] <- sqrt(mean((train$water - predict(fit))^2))
  test_err[i]  <- sqrt(mean((test$water - predict(fit, newdata = test))^2))
}
data.frame(deg = degs, train_rmse = round(train_err, 2), test_rmse = round(test_err, 2))
#>   deg train_rmse test_rmse
#> 1   1       4.77      4.91
#> 2   2       3.23      3.68
#> 3   3       3.03      3.86
#> 4   5       2.98      3.69
#> 5   8       2.75      3.99
#> 6  12       2.60      3.98
#> 7  16       1.35      4.97
```

Look at the two columns side by side. Training RMSE falls on every single row, from 4.77 L down to 1.35 L, because extra bends never make a fit worse on data it already sees. **Training error lies** when you use it to pick flexibility.

Test RMSE drops sharply from degree 1 (4.91 L) to degree 2 (3.68 L), wobbles slightly on this single 20-day test sample (degree 3 is 3.86 L, degree 5 is 3.69 L), and then climbs up to 4.97 L at degree 16.

=== step === quiz
## Predict What Degree 18 Scores on Training Data

With only 20 training days, a degree-18 polynomial has 19 adjustable parameters (an intercept plus 18 curve terms). Predict what R prints for its training RMSE.

::predict {"correct":1, "gate":true, "code":"fit18 <- lm(water ~ poly(temp, 18), data = train)\nround(sqrt(mean((train$water - predict(fit18))^2)), 2)", "ok":"Right! With 19 parameters chasing 20 points, the curve passes almost right through every training day, yielding 0.70 L.", "no":"Remember training RMSE keeps falling as you add parameters close to the number of training rows (20)."}
- About 0.70 L, well below the 3 L noise level
- About 3.00 L, matching the true noise level
- About 5.00 L, because extra flexibility hurts training error
::hint Degree 16 already pushed training RMSE down to 1.35 L.
::hint A model with 19 parameters on 20 rows has almost no room left for leftover errors.

=== step === quiz
## Quick Check: Diagnose a New Model Run

Suppose another greenhouse team fits a polynomial model to 20 days of data where real day-to-day noise is about 3.0 L. Their model reports training RMSE = 1.1 L and test RMSE = 5.4 L. Select all statements that are true.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! A huge train-test gap plus training RMSE below the noise floor points straight to overfitting, so reducing flexibility is the right move.", "no":"Check the gap between 1.1 L (training) and 5.4 L (test). Training error below the 3.0 L noise floor means the model memorized scatter rather than missing the curve."}
- The model is overfitting the training days.
- The model is underfitting because it cannot bend enough.
- Training RMSE below the 3.0 L noise floor warns that the model memorized random scatter.
- Trying a lower-flexibility model (a smaller degree) is a sensible next check.
::hint Underfitting makes both training and test error high together.
::hint Overfitting drives training error down while pushing test error up.

=== step === concept
## What Happens When We Repeat the Study?

One 20-day sample is noisy, so the single-sample test RMSE wobbled between degree 3 and degree 5 (3.86 L vs. 3.69 L). To uncover the real pattern behind the curve, imagine running the greenhouse study **many times**: collect a fresh 20-day log, refit the same model recipe, and draw the new curve on top of the old ones.

Here are 10 simulated 20-day fits side by side for degree 1 and degree 16:

<img src="www/lesson-diagrams/The-Bias-Variance-Tradeoff/repeated-fits.svg" alt="Two plots showing 10 repeated polynomial fits from fresh 20-day logs: degree 1 lines cluster tightly away from the true curve, while degree 16 curves scatter wildly" class="lesson-diagram">

Look at the two completely different ways a model fails:

- **Bias** is how far the *average* fitted curve sits from the true curve. Every degree-1 line misses the hump in the exact same way, so its bias is high.
- **Variance** is how much the fitted curve jumps around when you swap in a fresh training sample. Degree 16 twists violently from one 20-day log to the next, so its variance is high.

=== step === quiz
## Check: Match Each Term to Its Failure Mode

Match each plain-English description to the exact concept it describes.

::match {"gate":true, "prompt":"Connect each description to its matching term.", "pairs":[["Average prediction stays far from the true curve","Bias"],["Predictions jump sharply across fresh training logs","Variance"],["Random day-to-day scatter temperature cannot explain","Irreducible noise"],["Chasing training noise until test error climbs","Overfitting"]], "ok":"All four matched cleanly. Keeping bias, variance, and irreducible noise distinct makes the tradeoff easy to reason about.", "no":"Focus on the difference between systematic error on average (bias), sensitivity to which sample you drew (variance), and unavoidable scatter (noise)."}
::hint Which term measures how much the fit moves when you replace the training data?
::hint Which term measures the miss that remains even after averaging many samples together?

=== step === concept
## Switching to Squared Error at 24 C

Before simulating hundreds of logs, focus on one temperature: 24 C, where true average uptake is about 30 L (rounded from 29.96 L).

To make the error pieces add up cleanly, switch from RMSE (liters, L) to **MSE** (mean squared error, in squared liters, L^2). RMSE is simply the square root of MSE.

Compare predictions from 4 simulated training logs at 24 C for two models against `true_val = 30 L`:

| Model | 4 simulated predictions (L) | Mean (L) | Miss from 30 L |
|---|---|---|---|
| `stiff` | `c(25, 27, 25, 27)` | 26 | -4 L (tight cluster) |
| `wiggly` | `c(25, 35, 25, 35)` | 30 | 0 L (wide swings) |

=== step === concept
## Measuring Squared Bias and Variance at 24 C

For those same 4 simulated predictions against `true_val = 30 L`, squared bias measures the squared miss between a model's mean and 30 L. Variance (`stiff_var`, `wiggly_var`) averages the squared distance of each prediction from that model's own mean.

```r
# Compare squared bias and spread on 4 predictions at 24 C
true_val <- 30
stiff  <- c(25, 27, 25, 27)   # averages 26 L (off by -4), tight spread
wiggly <- c(25, 35, 25, 35)   # averages 30 L (off by  0), wide spread

c(stiff_bias2  = (mean(stiff) - true_val)^2,
  stiff_var    = mean((stiff - mean(stiff))^2),
  wiggly_bias2 = (mean(wiggly) - true_val)^2,
  wiggly_var   = mean((wiggly - mean(wiggly))^2))
#>  stiff_bias2    stiff_var wiggly_bias2   wiggly_var
#>           16            1            0           25
```

The stiff model stays tightly clustered yet misses low, giving squared bias 16 L^2 and variance 1 L^2. The wiggly model centers on 30 L (bias^2 = 0), yet swings so wildly that variance hits 25 L^2.

=== step === concept
## Why We Divide by n Instead of n - 1

For `stiff = c(25, 27, 25, 27)`, the mean is 26 L, so `bias^2 = (26 - 30)^2 = 16` and variance = 1. Before adding random test-day noise, `bias^2 + variance` must equal the average squared miss from the noise-free true value 30 L (`mean((stiff - true_val)^2)`).

Notice that `mean((stiff - mean(stiff))^2)` divides squared deviations by `n` (4) instead of `n - 1` (3), which R's `var()` uses; dividing by `n` is what makes it **population variance**. Run the check below to compare the direct squared error against `16 + var(stiff)`:

```r
# Compare direct MSE against 16 + var(stiff) on the 4 stiff predictions
true_val <- 30
stiff <- c(25, 27, 25, 27)
c(direct_stiff = mean((stiff - true_val)^2), stiff_var_sum = round(16 + var(stiff), 2))
#>  direct_stiff stiff_var_sum
#>         17.00         17.33
```

`mean((stiff - 30)^2)` equals `17.00` L^2, matching `16 + 1 = 17` with zero gap. Using `var()` instead gives `16 + var(stiff) = 17.33`, overshooting by `0.33`.

=== step === quiz
## Quick Check: Why Divide by n Here?

In the bias-and-variance breakdown at 24 C, why do we divide squared spread by `n` (4) instead of `n - 1` (`var()`)?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. Dividing by n makes bias^2 + variance equal mean((preds - true_val)^2) exactly (16 + 1 = 17) with zero gap.", "no":"Think about how bias^2 and variance add up to mean((preds - true_val)^2): dividing by n - 1 gave 17.33 instead of 17.00."}
- Because R cannot compute var() on a vector that contains only four predictions.
- To make the variance term larger so it cancels out the squared bias term.
- So bias^2 + variance adds cleanly to mean((preds - true_val)^2) (16 + 1 = 17) with zero gap.
::hint `var(stiff)` divides by `n - 1` (3) and gave `16 + var(stiff) = 17.33`.
::hint `mean((stiff - 30)^2)` divides by `n` (4), so both sides must use the same divisor to leave zero gap.

=== step === concept
## Why Zero-Mean Noise Still Adds + 9 L^2

Our greenhouse noise has a standard deviation of 3 L. Because squared errors use squared units, **variance = SD^2**, so that irreducible noise variance is `3^2 = 9 L^2`.

Why does zero-mean noise add `+ 9 L^2` instead of canceling out? Picture a model predicting `26 L` when the true curve is `30 L` (noise-free squared miss `16 L^2`) facing equally likely `+3 L` or `-3 L` test-day noise:

| Test-day noise | Actual uptake | Error vs. 26 L | Squared error |
|---|---:|---:|---:|
| +3 L | 33 L | +7 L | 49 L^2 |
| -3 L | 27 L | +1 L | 1 L^2 |

Averaging `(49 + 1) / 2` gives `25 L^2`, which equals `16 + 9`. Squaring makes the bigger miss (`49`) outweigh the smaller one (`1`), so independent test-day noise adds its variance (`+ 9 L^2`) straight on top of model error.

=== step === concept
## Adding Reducible Error and Irreducible Noise

Together, squared bias and variance form **reducible error** (`bias^2 + variance`), the part a better model choice can shrink.

Adding irreducible noise variance (`+ 9 L^2`) gives **expected test MSE**, the average squared error across repeated training logs and fresh test draws:

```r
# Add reducible error and irreducible noise variance at 24 C
true_val <- 30
stiff  <- c(25, 27, 25, 27)
wiggly <- c(25, 35, 25, 35)
noise_var <- 3^2
stiff_red  <- (mean(stiff) - true_val)^2 + mean((stiff - mean(stiff))^2)
wiggly_red <- (mean(wiggly) - true_val)^2 + mean((wiggly - mean(wiggly))^2)

c(stiff_reducible = stiff_red, stiff_total = stiff_red + noise_var,
  wiggly_reducible = wiggly_red, wiggly_total = wiggly_red + noise_var)
#>  stiff_reducible      stiff_total wiggly_reducible     wiggly_total
#>               17               26               25               34
```

The stiff model totals 26 L^2 (16 + 1 + 9), mostly from bias. The wiggly model cuts bias to 0, yet its variance pushes the total even higher to 34 L^2 (0 + 25 + 9).

=== step === concept
## The Full MSE Decomposition

Across repeated training samples, expected squared error (MSE) on a fresh test day breaks cleanly into three non-negative pieces:

**Expected Test MSE = Bias^2 + Variance + Irreducible Noise**

Here is how all three pieces stack up when averaged across all 20 temperatures (16 C to 34 C) over 250 simulated 20-day greenhouse logs (you will simulate these exact numbers in R next):

<img src="www/lesson-diagrams/The-Bias-Variance-Tradeoff/mse-decomposition.svg" alt="Stacked bar chart of expected test MSE split into irreducible noise (9.00), variance, and squared bias for degrees 1 through 16, compared against falling train MSE" class="lesson-diagram">

That single picture explains the entire U-shape:

- **Bias^2** (blue) plunges from 11.21 at degree 1 to 0.23 at degree 2, then sits essentially at zero.
- **Variance** (amber) starts tiny at 0.88 and climbs steadily to 7.45 at degree 16 as the curve chases noise.
- **Irreducible noise** (gray) stays pinned at 3^2 = 9.00 L^2. Even an oracle that knows the true curve cannot drop expected test MSE below 9.00 L^2 (RMSE 3.00 L).

Meanwhile, the green dashed training MSE keeps plunging straight below that 9.00 noise floor down to 1.44. Anytime average training error drops well under the noise floor, the model is memorizing luck, not learning signal.

=== step === quiz
## Quick Check: Add Up the Three Pieces

At one temperature, a model has bias = 2 L, variance = 3 L^2, and irreducible noise variance = 9 L^2. Remember to square bias before adding the three squared-unit terms.

::slider-guess {"gate":true, "min":8, "max":24, "step":1, "start":12, "answer":16, "tol":0.5, "label":"Expected Test MSE (L^2)", "unit":"L^2", "ok":"Spot on! Bias squared is 2^2 = 4, plus variance 3, plus noise 9 gives 16 L^2.", "no":"Remember to square the bias first: 2 L becomes 4 L^2 before you add variance (3) and noise (9)."}
::hint Convert bias from liters (L) to squared liters (L^2) by squaring it.
::hint Add bias^2 + variance + irreducible noise.

=== step === concept
## Simulate 250 Degree-1 Fits

So far you calculated bias and variance at one temperature (24 C). Now average both across all 20 fixed temperatures (`xs`), holding that grid fixed while drawing fresh 3 L noise on each of 250 simulated runs (`n_runs <- 250`).

Store the true curve values (`22 + 8 * sin((xs - 16) / 4.8)`) in `f_true`, and set up `matrix(0, nrow = n_runs, ncol = 20)`. Inside the loop, `preds[r, ]` stores run `r`'s 20 degree-1 predictions in row `r`.

```r
# Simulate 250 degree-1 fits across the 20 fixed temperatures
xs <- seq(16, 34, length.out = 20)
f_true <- 22 + 8 * sin((xs - 16) / 4.8)
n_runs <- 250
preds <- matrix(0, nrow = n_runs, ncol = 20)
set.seed(2026)
for (r in 1:n_runs) {
  y_sim <- f_true + rnorm(20, 0, 3)
  preds[r, ] <- predict(lm(y_sim ~ poly(xs, 1)))
}
dim(preds)
round(preds[1:3, 1:4], 2)
#> [1] 250  20
#>       [,1]  [,2]  [,3]  [,4]
#> [1,] 26.39 26.18 25.97 25.76
#> [2,] 29.88 29.52 29.17 28.81
#> [3,] 28.77 28.35 27.94 27.52
```

`dim(preds)` confirms 250 rows (simulated runs) by 20 columns (temperatures). The slice shows the first 3 runs across the first 4 temperatures (16.00 C to 18.84 C), where each noisy 20-day log tilts the straight line slightly downward on the cool end.

=== step === concept
## Compute Curve-Wide Bias^2 and Variance

Now turn that 250-by-20 `preds` matrix into two numbers. First, `colMeans(preds)` averages each column to give the average prediction at every temperature.

Plain `preds - avg_preds` silently computes the wrong numbers here because R subtracts vectors **column-by-column** (wrapping down column 1, then column 2), not row-by-row across temperatures. Calling `matrix(avg_preds, n_runs, 20, byrow = TRUE)` fills each row left-to-right with `avg_preds` across all 250 rows, aligning every column with its own average.

The code also sets `sigma <- 3`, the 3 L noise standard deviation.

```r
# Compute curve-wide bias^2 and variance from 250 degree-1 fits
xs <- seq(16, 34, length.out = 20)
f_true <- 22 + 8 * sin((xs - 16) / 4.8)
sigma <- 3
n_runs <- 250
preds <- matrix(0, nrow = n_runs, ncol = 20)
set.seed(2026)
for (r in 1:n_runs) {
  y_sim <- f_true + rnorm(20, 0, sigma)
  preds[r, ] <- predict(lm(y_sim ~ poly(xs, 1)))
}
avg_preds <- colMeans(preds)
bias2 <- mean((avg_preds - f_true)^2)
variance <- mean((preds - matrix(avg_preds, n_runs, 20, byrow = TRUE))^2)
round(c(bias2 = bias2, variance = variance), 2)
#>    bias2 variance
#>    11.21     0.88
```

Those two numbers match the degree-1 bar in the MSE decomposition chart: `bias2 = 11.21` and `variance = 0.88` (in L^2).

=== step === quiz
## Quick Check: Matching Matrix Shapes

Why do we wrap `avg_preds` in `matrix(avg_preds, n_runs, 20, byrow = TRUE)` before subtracting it from `preds`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Wrapping avg_preds with byrow = TRUE fills each row left-to-right so every temperature column subtracts its own average across all 250 runs.", "no":"Plain preds - avg_preds fails because R walks down each column first instead of across each row. Think about how byrow = TRUE lines up the 20 temperature averages."}
- Because R automatically transposes matrices whenever you subtract a vector.
- So each of the 20 temperature averages fills left-to-right across all 250 rows and aligns with its own column, instead of subtracting column-by-column.
- So the 250 rows collapse into a single 20-value vector before squaring.
::hint Without `matrix(..., byrow = TRUE)`, R recycles a 20-value vector down columns instead of across rows.
::hint Each column of `preds` represents one temperature, so every row needs the same 20 column averages in left-to-right order.

=== step === concept
## Verify the Formula Against Fresh Test Days

Now check whether `Bias^2 + Variance + Noise` matches empirical error on unseen days (`emp_test_mse`). The first 13 code lines repeat the degree-1 simulation and bias/variance calculation so this block runs on its own. The final 4 lines switch to `set.seed(2027)` to start a fresh reproducible random draw for unseen test days independent of the training runs.

Next, `matrix(f_true, n_runs, 20, byrow = TRUE)` lays out the 20 true values across all 250 rows. Adding `rnorm(n_runs * 20, 0, sigma)` draws fresh noise for every cell, and `mean((y_new - preds)^2)` averages squared misses across all 5,000 cells.

```r
# Compare Bias^2 + Variance + Noise to fresh test MSE for degree 1
xs <- seq(16, 34, length.out = 20)
f_true <- 22 + 8 * sin((xs - 16) / 4.8)
sigma <- 3
n_runs <- 250
preds <- matrix(0, nrow = n_runs, ncol = 20)
set.seed(2026)
for (r in 1:n_runs) {
  y_sim <- f_true + rnorm(20, 0, sigma)
  preds[r, ] <- predict(lm(y_sim ~ poly(xs, 1)))
}
avg_preds <- colMeans(preds)
bias2 <- mean((avg_preds - f_true)^2)
variance <- mean((preds - matrix(avg_preds, n_runs, 20, byrow = TRUE))^2)
set.seed(2027)
y_new <- matrix(f_true, n_runs, 20, byrow = TRUE) + rnorm(n_runs * 20, 0, sigma)
bvn_sum <- bias2 + variance + sigma^2
round(c(bvn_sum = bvn_sum, emp_test_mse = mean((y_new - preds)^2)), 2)
#>      bvn_sum emp_test_mse
#>        21.09        21.12
```

Look how close those two totals are: 21.09 L^2 (11.21 + 0.88 + 9.00) from the decomposition versus 21.12 L^2 from fresh unseen test days, a tiny 0.03 gap from finite simulation runs.

And if you wondered about using `var()` instead (from our 4-run check earlier): at `n_runs = 250`, dividing by `n_runs` versus `n_runs - 1` differs by less than half a percent.

=== step === concept
## Wrap One Degree Into a Small Helper

To run all seven polynomial degrees without copying the loop seven times, wrap the 250-run simulation into a small helper function, `sim_degree(d)`. It builds `preds` and `train_mses` for any degree `d`, then returns squared bias, variance, and average training MSE.

Test the helper on degrees 1 and 2 together with `rbind()` (which stacks the two results as rows) so you can confirm degree 1 still matches your earlier numbers before reading degree 2.

```r
# Define a helper for one degree and check degrees 1 and 2
xs <- seq(16, 34, length.out = 20)
f_true <- 22 + 8 * sin((xs - 16) / 4.8)
sim_degree <- function(d) {
  preds <- matrix(0, nrow = 250, ncol = 20)
  train_mses <- numeric(250)
  for (r in 1:250) {
    y_sim <- f_true + rnorm(20, 0, 3)
    preds[r, ] <- predict(lm(y_sim ~ poly(xs, d)))
    train_mses[r] <- mean((y_sim - preds[r, ])^2)
  }
  avg <- colMeans(preds)
  c(bias2 = mean((avg - f_true)^2),
    variance = mean((preds - matrix(avg, 250, 20, byrow = TRUE))^2),
    train_mse = mean(train_mses))
}
set.seed(2026)
round(rbind(deg1 = sim_degree(1), deg2 = sim_degree(2)), 2)
#>      bias2 variance train_mse
#> deg1 11.21     0.88     19.40
#> deg2  0.23     1.46      7.95
```

Row `deg1` reproduces `bias2 = 11.21` and `variance = 0.88`, plus `train_mse = 19.40`. Row `deg2` drops squared bias to `0.23`, raises variance slightly to `1.46`, and lowers `train_mse` to `7.95`, matching the degree-2 bar (`0.23 + 1.46 + 9.00 = 10.69`) in the MSE decomposition chart verbatim.

Dipping slightly below the `9.00` noise floor is normal even for the winning degree-2 model because 3 parameters bend slightly toward 20 noisy points. What flags overfitting is training MSE plunging far below `9.00` while test MSE climbs, as at degree 16 (`1.44` vs. `16.48`, computed next).

=== step === concept
## Run All Seven Degrees for the Full U-Curve

Now run `sim_degree(d)` across all seven polynomial degrees (`1, 2, 3, 5, 8, 12, 16`) with noise variance fixed at 9 L^2 (the first 13 code lines repeat `xs`, `f_true`, and `sim_degree()` unchanged). Inside the code, `transform()` updates `out`'s columns by bare name without writing `out$`, filling in `test_mse` and `test_rmse` before rounding.

```r
# Simulate Bias^2, Variance, Noise, Test MSE, Train MSE, and Test RMSE
xs <- seq(16, 34, length.out = 20)
f_true <- 22 + 8 * sin((xs - 16) / 4.8)
sim_degree <- function(d) {
  preds <- matrix(0, nrow = 250, ncol = 20)
  train_mses <- numeric(250)
  for (r in 1:250) {
    y_sim <- f_true + rnorm(20, 0, 3)
    preds[r, ] <- predict(lm(y_sim ~ poly(xs, d)))
    train_mses[r] <- mean((y_sim - preds[r, ])^2)
  }
  avg <- colMeans(preds)
  c(bias2 = mean((avg - f_true)^2), variance = mean((preds - matrix(avg, 250, 20, byrow = TRUE))^2), train_mse = mean(train_mses))
}
degs <- c(1, 2, 3, 5, 8, 12, 16)
out <- data.frame(deg = degs, bias2 = 0, variance = 0, noise = 9, test_mse = 0, train_mse = 0, test_rmse = 0)
set.seed(2026)
for (i in seq_along(degs)) out[i, c("bias2", "variance", "train_mse")] <- sim_degree(degs[i])
round(transform(out, test_mse = bias2 + variance + 9, test_rmse = sqrt(bias2 + variance + 9)), 2)
#>   deg bias2 variance noise test_mse train_mse test_rmse
#> 1   1 11.21     0.88     9    21.09     19.40      4.59
#> 2   2  0.23     1.46     9    10.69      7.95      3.27
#> 3   3  0.09     1.85     9    10.94      7.21      3.31
#> 4   5  0.02     2.66     9    11.68      6.51      3.42
#> 5   8  0.02     4.00     9    13.02      5.10      3.61
#> 6  12  0.04     5.76     9    14.79      3.14      3.85
#> 7  16  0.02     7.45     9    16.48      1.44      4.06
```

Averaging over 250 studies removes the single-sample wobble and exposes both ends of the U-curve: degree 1 starts high at 21.09 L^2 (4.59 L), degree 2 hits the bottom at 10.69 L^2 (3.27 L), and degree 16 climbs back to 16.48 L^2 (4.06 L).

Because `test_mse` sums unrounded terms before display, a row like degree 12 or 16 can differ from the rounded sum by 0.01.

=== step === quiz
## Quick Check: Why Does Train MSE Drop Below 9.00?

In the 250-run table, irreducible noise variance is 9.00 L^2. Why can degree 16 reach an average training MSE of 1.44 L^2 while its expected test MSE climbs to 16.48 L^2?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The flexible curve bends to fit random noise inside the training days, which drops training error below 9.00 L^2 while hurting predictions on fresh days.", "no":"Remember both training and test days are generated from the exact same curve and noise level (sigma = 3 L). What changes is whether the model already saw those random errors during fitting."}
- Training days are generated with less random noise than test days.
- The flexible curve absorbs random noise in the training days, which hurts fresh test days.
- Higher-degree polynomials stop measuring squared errors on test days.
::hint Both training and test days have the exact same noise standard deviation (3 L).
::hint A curve fitted on 20 days can chase those specific 20 random bumps, leaving new days worse off.

=== step === widget
## Explore the U-Shaped Test Curve

To visualize the `test_rmse` column from the 250-run table, toggle between `bar` and `line` to inspect expected test RMSE (in liters) across all seven polynomial degrees. Notice the steep drop from `d1` (4.59 L) to `d2` (3.27 L), followed by the steady climb up to `d16` (4.06 L). Press Run to redraw it in R with `ggplot2`.

::widget chart-plotter {"data":[{"x":"d1","y":4.59},{"x":"d2","y":3.27},{"x":"d3","y":3.31},{"x":"d5","y":3.42},{"x":"d8","y":3.61},{"x":"d12","y":3.85},{"x":"d16","y":4.06}], "geoms":["bar","line"], "x":"degree", "y":"test_rmse", "code":{"bar":"ggplot(df, aes(x = factor(degree, levels = degree), y = test_rmse)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"polynomial degree\", y = \"test RMSE (L)\")", "line":"ggplot(df, aes(x = factor(degree, levels = degree), y = test_rmse, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"polynomial degree\", y = \"test RMSE (L)\")"}}

=== step === tryit
## Your Turn: Compute Bias^2, Variance, and Test MSE

Suppose 5 simulated training logs produce the predictions `preds <- c(23, 25, 26, 27, 29)` at a temperature where `true_val <- 30` and `noise_var <- 9`.

Fill in both blanks using `mean()`. First compute squared bias: the squared gap between the average prediction and `true_val`. Then compute population variance by averaging squared distances from that mean, dividing by the number of runs so the three parts sum exactly to expected test MSE.

```r
# Compute squared bias, variance, and expected test MSE from 5 model runs
preds <- c(23, 25, 26, 27, 29)
true_val <- 30
noise_var <- 9

bias2 <- ____
variance <- ____
test_mse <- bias2 + variance + noise_var
c(bias2 = bias2, variance = variance, test_mse = test_mse)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias2[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bias2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*variance[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*variance[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias2[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)][ \\t]*-[ \\t]*(?:true_val|30)|(?:true_val|30)[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)][ \\t]*-[ \\t]*(?:true_val|30)|(?:true_val|30)[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*variance[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:preds[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)][ \\t]*-[ \\t]*preds)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:preds[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*preds[ \\t]*[)][ \\t]*-[ \\t]*preds)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match! Squared bias is 16, population variance is 4, and adding noise variance 9 gives expected test MSE = 29 L^2.", "no":"Use (mean(preds) - true_val)^2 for bias2 and mean((preds - mean(preds))^2) for variance (use mean(), not var(), so the decomposition sums cleanly)."}
::hint `bias2` compares `mean(preds)` against `true_val`, then squares the gap.
::hint `variance` takes the `mean()` of `(preds - mean(preds))^2`.
::solution
```r
# Compute squared bias, variance, and expected test MSE from 5 model runs
preds <- c(23, 25, 26, 27, 29)
true_val <- 30
noise_var <- 9

bias2 <- (mean(preds) - true_val)^2
variance <- mean((preds - mean(preds))^2)
test_mse <- bias2 + variance + noise_var
c(bias2 = bias2, variance = variance, test_mse = test_mse)
```

=== step === quiz
## Final Check: Put the Tradeoff in Order

Arrange these four greenhouse models from highest bias (underfitting) to highest variance (overfitting).

::reorder {"gate":true, "prompt":"Order from highest bias to highest variance.", "ok":"Clean sweep! You walked straight along the flexibility axis from stiff straight line through the sweet spot into severe overfitting.", "no":"Start with the simplest straight line that misses the curve, then move toward models with more bends and higher variance."}
- Degree 1: stiff straight line misses the curved arch
- Degree 2: smooth arc tracks the curve with low test error
- Degree 5: extra bends begin chasing noise slightly
- Degree 16: wiggly curve drops train error below the noise floor
::hint Degree 1 has the highest bias and lowest variance.
::hint Degree 16 has the lowest bias and highest variance.

=== step === concept
## References

::prose-only the sources are text, not a visual

- James, Witten, Hastie, and Tibshirani, [An Introduction to Statistical Learning (ISLR2)](https://www.statlearning.com/), Section 2.2.2 (The Bias-Variance Trade-Off).
- Hastie, Tibshirani, and Friedman, [The Elements of Statistical Learning](https://hastie.su.domains/ElemStatLearn/), Chapter 7 (Model Assessment and Selection).
- R Core Team, [poly: Compute Orthogonal Polynomials](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/poly.html).
- R Core Team, [lm: Fitting Linear Models](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html).

=== step === complete
## You Can Read the U-Curve

You can now diagnose underfitting (high bias) and overfitting (high variance) by comparing training and test RMSE across model flexibility levels in base R, and simulate how `Bias^2 + Variance + Irreducible Noise` explains why training error falls while test error traces a U.

In practice, you never know the true curve in advance, so the next lesson shows how to split data honestly into train, validation, and test sets without leaking future information.
