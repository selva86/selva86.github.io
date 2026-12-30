---
title: "Probability and Estimation Lesson 7: Point Estimates and Standard Errors"
description: "Compare competing estimators by bias, variance, and MSE in base R, compute plug-in standard errors from one sample, and plan sample sizes with the 1/sqrt(n) scaling law."
catalog_blurb: "Compare estimators by bias, variance, MSE, and plug-in standard error."
post_type: "LESSON"
curriculum_id: "4.10.6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "7"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "The-Sampling-Distribution-of-a-Statistic.html"
course_next: "Confidence-Intervals-by-Bootstrap.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover
## Point Estimates and Standard Errors

<img src="www/lesson-scenes/Point-Estimates-and-the-Standard-Error.webp" alt="A clear glass heirloom seed jar filled with mixed tan dormant seeds, amber dud seeds, and a few green sprouts sits behind a folded damp towel holding four freshly sprouted seeds." class="lesson-scene-img">

Nadia runs a neighborhood heirloom seed library. Before lending packets from a rare tomato jar, a volunteer tests just 4 seeds on a damp towel, and all 4 sprout.

The volunteer wants to label the jar 100% germination. Nadia hesitates: on only 4 seeds, an all-sprout lucky streak happens easily even when plenty of seeds in the jar are duds. She prefers a cautious rule that adds 1 imaginary sprout and 1 imaginary dud before dividing, reporting about 83% instead.

How could a rule that pulls extreme guesses toward the middle actually make smaller errors than the straightforward fraction?

=== step === concept
## Two Rules for One Seed Jar

Before naming any theory, compare the two rules on three possible 4-seed towel tests, where `k` counts how many seeds sprout out of `n = 4`:

| Sprouts out of 4 (`k`) | Raw fraction `k / 4` | Cautious rule `(k + 1) / 6` |
| --- | --- | --- |
| 0 sprouts | 0.00 | 0.17 |
| 3 sprouts | 0.75 | 0.67 |
| 4 sprouts | 1.00 | 0.83 |

Notice what the cautious rule does: `0` lifts to `0.17`, while `3` and `4` pull down to `0.67` and `0.83`. It is named after Pierre-Simon Laplace, and it adds 1 imaginary sprout to the top and 2 imaginary seeds (1 sprout, 1 dud) to the bottom: `(k + 1) / (n + 2)`.

A single number computed from a sample to guess an unknown quantity is a **point estimate**, and the formula that produces it is an **estimator**.

Here both rules estimate the jar's true germination rate `p`. Even when `p = 0.70`, getting 4 sprouts out of 4 happens about 24% of the time (`0.70^4 = 0.2401`).

=== step === concept
## Simulate Both Rules Across 10,000 Towel Tests

To judge these two estimators fairly, we pretend Nadia's jar has true germination rate `p = 0.70` and simulate 10,000 four-seed towel tests in R.

In `rbinom()`, `size = 4` sets the seeds per test and `prob = p_true` sets each seed's chance of sprouting. `set.seed(7)` locks the random draw so your numbers match ours, and `round(x, 4)` keeps four decimal places.

```r
# Simulate 10,000 four-seed towel tests when true germination is 0.70
set.seed(7)
p_true <- 0.70
k <- rbinom(10000, size = 4, prob = p_true)
raw <- k / 4
lap <- (k + 1) / 6

print(c(raw_avg = round(mean(raw), 4), lap_avg = round(mean(lap), 4)))
print(c(raw_var = round(var(raw), 4), lap_var = round(var(lap), 4)))
#> raw_avg lap_avg 
#>  0.6991  0.6327 
#> raw_var lap_var 
#>  0.0529  0.0235
```

Look closely at the two lines of output. `raw_avg` lands at `0.6991`, right on the true `0.70`, while `lap_avg` lands low at `0.6327`.

Yet the second line flips the story. `raw_var` is `0.0529`, more than double `lap_var` at `0.0235`. The cautious rule is slightly off-center, but its guesses jump around far less.

=== step === quiz
## Predict the Center

Suppose a different heirloom jar has a low true germination rate of `p = 0.30`. Nadia still tests `n = 4` seeds at a time and uses the Laplace rule `(k + 1) / 6` across 10,000 simulated tests.

Where will `mean((k + 1) / 6)` settle?

::predict {"correct":2, "gate":true, "code":"mean((rbinom(10000, size = 4, prob = 0.30) + 1) / 6)", "ok":"Right! Adding 1 imaginary sprout and 1 imaginary dud pulls guesses toward 0.50, so a true rate of 0.30 gets nudged up to about 0.37.", "no":"Think about what adding 1 sprout and 1 dud does when the true rate is below 0.50: it lifts every low guess slightly upward."}
- About 0.23 (pulled down toward 0)
- About 0.37 (pulled up toward 0.50)
- About 0.30 (centered on the truth)
::hint On average, k is about 4 times 0.30 = 1.2 sprouts. Add 1 and divide by 6.

=== step === concept
## Bias: Off-Center on Average

We just saw Laplace pull `0.70` down to `0.63` and `0.30` up to `0.37`. Let us give that average miss from the truth a name.

Imagine a true germination rate of `0.70`. If a rule produces `0.60`, `0.65`, and `0.65` across three tests, its average is `0.633`, which sits `0.067` below the target (`0.633 - 0.70 = -0.067`).

That gap is **bias**: the average estimate minus the true value. An estimator with zero bias in the long run is **unbiased**.

```r
# Compute simulation bias (average estimate minus true value)
set.seed(7)
p_true <- 0.70
k <- rbinom(10000, size = 4, prob = p_true)
raw <- k / 4
lap <- (k + 1) / 6

bias_raw <- mean(raw) - p_true
bias_lap <- mean(lap) - p_true
print(c(bias_raw = round(bias_raw, 4), bias_lap = round(bias_lap, 4)))
#> bias_raw bias_lap 
#>  -0.0009  -0.0673
```

`bias_raw` is `-0.0009`, practically zero (only random simulation noise separates it from exactly `0`). `bias_lap` is `-0.0673`, because Laplace pulls `0.70` inward toward `0.50` by a steady gap of roughly `-0.067` on average across repeated 4-seed tests at true `p = 0.70`.

=== step === concept
## Variance: How Much Estimates Jump Around

Now compare two imaginary estimators across three tests: Rule A reports `0.63, 0.63, 0.64`, while Rule B reports `0.25, 0.75, 1.00`. Even before checking the true target, Rule B bounces wildly from one sample to the next.

That bounce is an estimator's **variance**: the average squared scatter of its estimates around their own average across repeated samples. Here are all five possible outcomes when `n = 4` and `p = 0.70`:

| Sprouts (`k`) | Chance of `k` | Raw `k / 4` | Laplace `(k + 1) / 6` |
| --- | --- | --- | --- |
| 0 | 0.8% | 0.00 | 0.17 |
| 1 | 7.6% | 0.25 | 0.33 |
| 2 | 26.5% | 0.50 | 0.50 |
| 3 | 41.2% | 0.75 | 0.67 |
| 4 | 24.0% | 1.00 | 0.83 |

The raw rule stretches all the way from `0.00` to `1.00`. Laplace squeezes those same outcomes into `0.17` to `0.83`, and the `Chance of k` column shows that the three most common outcomes (`k = 2` at `26.5%`, `k = 3` at `41.2%`, and `k = 4` at `24.0%`) squeeze from `0.50` to `1.00` into `0.50` to `0.83`.

That cuts variance by more than half, from `0.0529` down to `0.0235` in our 10,000-test simulation.

=== step === quiz
## Bias or Variance?

Match each description to the statistical term it defines.

::match {"gate":true, "prompt":"Pair each definition with the right term.", "pairs":[["Average estimate minus the true value","Bias"],["How widely estimates scatter across repeated samples","Variance"],["Average estimate equals the true value in the long run","Unbiased"]], "ok":"Clean match! Bias tracks where the center lands relative to the truth, while variance tracks spread around that center.", "no":"Focus on center versus spread: bias compares the average to the true value, and variance measures scatter around the average."}
::hint Ask yourself whether the sentence talks about an average miss from the truth or test-to-test jumping around.

=== step === concept
## Combining Both Errors: MSE

We need one scoreboard that counts both off-center misses and wild bouncing. Take one lucky 4-for-4 test when true `p = 0.70`: raw guesses `1.00` (error `+0.30`, squared error `0.30^2 = 0.090`), while Laplace guesses `0.833` (error `+0.133`, squared error `0.133^2 = 0.018`).

Squaring each error stops positive and negative misses from canceling out and punishes big misses heavily. Averaging those squared errors gives the **mean squared error (MSE)**, which splits cleanly into two pieces:

**MSE = Bias^2 + Variance**

```r
# Verify MSE = Bias^2 + Variance across 10,000 simulated tests
set.seed(7)
p_true <- 0.70
k <- rbinom(10000, size = 4, prob = p_true)
raw <- k / 4
lap <- (k + 1) / 6

raw_parts <- c(bias2 = (mean(raw) - p_true)^2, var = mean((raw - mean(raw))^2))
lap_parts <- c(bias2 = (mean(lap) - p_true)^2, var = mean((lap - mean(lap))^2))
print(round(raw_parts, 4))
print(round(lap_parts, 4))
print(round(c(raw_mse = mean((raw - p_true)^2), raw_sum = sum(raw_parts)), 4))
print(round(c(lap_mse = mean((lap - p_true)^2), lap_sum = sum(lap_parts)), 4))
#>  bias2    var 
#> 0.0000 0.0529 
#>  bias2    var 
#> 0.0045 0.0235 
#> raw_mse raw_sum 
#>  0.0529  0.0529 
#> lap_mse lap_sum 
#>   0.028   0.028
```

Both pairs match exactly: `raw` gives `bias2 = 0.0000` plus `var = 0.0529` for `0.0529`, and `lap` gives `bias2 = 0.0045` plus `var = 0.0235` for `0.028`. Laplace pays a tiny `0.0045` squared-bias penalty, but saves about `0.0294` in variance!

For the variance piece, we divide by 10,000 rather than 9,999 (which `var()` uses), so the two pieces add up identically for `raw` and `lap`; at 10,000 runs, both match to four decimals.

=== step === widget
## Compare Every Piece: Raw vs Laplace

This chart plots Nadia's simulated `n = 4, p = 0.70` MSE breakdown from the 10,000 tests above: squared bias, variance, and total MSE for both rules.

Compare the `Raw Var` bar against `Lap Var`, then compare `Raw MSE` against `Lap MSE`. Toggle between `bar` and `point` views to see how the tiny `Lap Bias2` (`0.0045`) sits near zero while `Lap Var` (`0.0235`) drops far below `Raw Var` (`0.0529`). Press Run to redraw the same six values as an R plot.

::widget chart-plotter {"data":[{"x":"Raw Bias2","y":0,"fill":"Raw"},{"x":"Raw Var","y":0.0529,"fill":"Raw"},{"x":"Raw MSE","y":0.0529,"fill":"Raw"},{"x":"Lap Bias2","y":0.0045,"fill":"Laplace"},{"x":"Lap Var","y":0.0235,"fill":"Laplace"},{"x":"Lap MSE","y":0.028,"fill":"Laplace"}],"geoms":["bar","point"],"x":"metric","y":"value","code":{"bar":"ggplot(df, aes(factor(metric, levels = c(\"Raw Bias2\", \"Raw Var\", \"Raw MSE\", \"Lap Bias2\", \"Lap Var\", \"Lap MSE\")), value, fill = group)) +\n  geom_col() +\n  labs(x = \"Component\", y = \"Squared error\")","point":"ggplot(df, aes(factor(metric, levels = c(\"Raw Bias2\", \"Raw Var\", \"Raw MSE\", \"Lap Bias2\", \"Lap Var\", \"Lap MSE\")), value, color = group)) +\n  geom_point(size = 3) +\n  labs(x = \"Component\", y = \"Squared error\")"}}

=== step === tryit
## Compute Bias and MSE in R

Now run your own check on the Laplace estimator `(k + 1) / 6` with a fresh random seed (`set.seed(12)`). Fill in the two `____` blanks using `mean()`, `lap`, and `p_true`:

1. Set `bias_lap` to the average Laplace estimate minus `p_true`.
2. Set `mse_lap` to the average squared error `(lap - p_true)^2`.

```r
# Compute bias and MSE for the Laplace estimator
set.seed(12)
p_true <- 0.70
k <- rbinom(10000, size = 4, prob = p_true)
lap <- (k + 1) / 6

bias_lap <- ____
mse_lap <- ____
print(c(bias = round(bias_lap, 4), mse = round(mse_lap, 4)))
```

::check {"regex":"^(?=[\\s\\S]*\\bbias_lap\\b)(?=[\\s\\S]*\\bmse_lap\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->>?|\\bassign[ \\t]*[(]|\\b(?:bias_lap|mse_lap|lap|p_true|k)[ \\t]*\\x5B{1,2}[^\\n#;]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=)(?![=])|[(,][^\\n#;]{0,80}\\b(?:bias_lap|mse_lap|lap|p_true|k)[ \\t]*<-|\\bprint[ \\t]*[(][ \\t]*(?:bias_lap|mse_lap|lap|p_true|k)[ \\t]*=(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(bias_lap|mse_lap|lap|p_true|k)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:mse_lap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bbias_lap\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bias_lap[ \\t]*(?:<-|=)(?![=])|mse_lap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blap\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lap[ \\t]*(?:<-|=)(?![=])|bias_lap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blap\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lap[ \\t]*(?:<-|=)(?![=])|lap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bk\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*k[ \\t]*(?:<-|=)(?![=])|k[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_true\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_true[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_true[ \\t]*(?:<-|=)[ \\t]*0?\\.70?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*k[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?10000[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?4[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?(?:p_true|0?\\.70?)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lap[ \\t]*(?:<-|=)[ \\t]*[(][ \\t]*(?:k[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*k)[ \\t]*[)][ \\t]*/[ \\t]*(?:6|[(][ \\t]*(?:4[ \\t]*\\+[ \\t]*2|2[ \\t]*\\+[ \\t]*4)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bias_lap[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:base::)?mean[ \\t]*[(][ \\t]*lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:base::)?mean[ \\t]*[(][ \\t]*lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mse_lap[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:p_true|0?\\.70?)[ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)\\s*[)]|(?:[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:p_true|0?\\.70?)[ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:(?:[(][ \\t]*bias_lap[ \\t]*[)]|bias_lap|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*\\+[ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:(?:stats::)?var[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:[(][ \\t]*bias_lap[ \\t]*[)]|bias_lap|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:[(]\\s*(?:[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:p_true|0?\\.70?)[ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)\\s*[)]|(?:[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:p_true|0?\\.70?)|(?:p_true|0?\\.70?)[ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:(?:[(][ \\t]*bias_lap[ \\t]*[)]|bias_lap|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t]*\\+[ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])|(?:(?:stats::)?var[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*[(][ \\t]*(?:lap[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*lap)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:[(][ \\t]*bias_lap[ \\t]*[)]|bias_lap|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*lap(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:p_true|0?\\.70?)[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on! With seed 12, bias_lap is -0.0684 and mse_lap is 0.0286 - still far lower than raw's MSE near 0.053.", "no":"Check the sign of bias_lap (estimate average minus p_true) and make sure mse_lap squares every individual error (lap - p_true) before calling mean()."}
::hint Remember the order: mean(lap) - p_true gives a negative bias when estimates sit below the truth.
::hint Square the whole vector difference inside mean() using (lap - p_true)^2.
::solution
```r
# Compute bias and MSE for the Laplace estimator
set.seed(12)
p_true <- 0.70
k <- rbinom(10000, size = 4, prob = p_true)
lap <- (k + 1) / 6

bias_lap <- mean(lap) - p_true
mse_lap <- mean((lap - p_true)^2)
print(c(bias = round(bias_lap, 4), mse = round(mse_lap, 4)))
#>    bias     mse 
#> -0.0684  0.0286
```

=== step === concept
## When the Unbiased Rule Wins Back

Laplace is not always better. Below, a short `for` loop tests three jars: a typical heirloom jar (`p = 0.70, n = 4`), a very fresh commercial jar (`p = 0.95, n = 4`), and a large test (`p = 0.70, n = 100`).

`numeric(3)` reserves three slots to fill, `1:3` steps through 1, 2, and 3, `ns[i]` grabs the `i`-th entry, and `data.frame()` lines the results up in a table.

```r
# Compare MSE of raw vs Laplace across three jar scenarios
set.seed(21)
ps <- c(0.70, 0.95, 0.70)
ns <- c(4, 4, 100)
raw_mse <- numeric(3)
lap_mse <- numeric(3)
for (i in 1:3) {
  k <- rbinom(10000, size = ns[i], prob = ps[i])
  raw_mse[i] <- round(mean((k / ns[i] - ps[i])^2), 4)
  lap_mse[i] <- round(mean(((k + 1) / (ns[i] + 2) - ps[i])^2), 4)
}
print(data.frame(p = ps, n = ns, raw_mse = raw_mse, lap_mse = lap_mse))
#>      p   n raw_mse lap_mse
#> 1 0.70   4  0.0521  0.0277
#> 2 0.95   4  0.0123  0.0282
#> 3 0.70 100  0.0021  0.0021
```

Row 1 repeats our win for Laplace (`0.0277` beats `0.0521`). Row 2 flips: when true `p = 0.95`, pulling guesses down toward `0.50` creates a huge bias penalty, so raw wins (`0.0123` beats `0.0282`). Row 3 shows that by `n = 100`, adding 2 imaginary seeds barely nudges the fraction, so both tie at `0.0021`.

=== step === concept
## Exact Crossover at n = 4

The three-row table checked only a few jars. Now look at the exact MSE for every true germination rate `p` from `0` to `1` when `n = 4`.

<img src="www/lesson-diagrams/Point-Estimates-and-the-Standard-Error/mse-crossover.svg" alt="Line chart of exact MSE at n = 4 from true germination rate p = 0 to 1. Raw k/4 arches up to 0.0625 at p = 0.50 while Laplace (k+1)/6 is flat at 0.028, beating raw for p between 0.13 and 0.87 and losing near 0 and 1." class="lesson-diagram">

Laplace's squared bias and variance offset each other so cleanly at `n = 4` that its MSE stays flat at `0.028` (`1/36`) across the entire range.

Inside the green shaded crossover window from `p = 0.13` to `p = 0.87`, Laplace beats the raw rule. Near the edges (`p < 0.13` or `p > 0.87`), heavy bias pushes Laplace above raw, so the unbiased rule wins back.

=== step === quiz
## Which Rule Should Nadia Pick?

Based on these results (`p = 0.70, n = 4`: raw `0.0521` vs Laplace `0.0277`; `p = 0.95, n = 4`: raw `0.0123` vs Laplace `0.0282`; `p = 0.70, n = 100`: both `0.0021`; and at `n = 4`, Laplace wins across `0.13` to `0.87`), select every statement that is true.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Every one of those checks out! Zero bias does not guarantee lowest MSE, extreme rates punish pulling guesses toward 0.50, and large samples erase the tiny +1/+2 nudge.", "no":"Re-check the three pairs above: raw beat Laplace at p = 0.95, and the two rules tied at n = 100."}
- At n = 4 and p = 0.70, Laplace beats raw on MSE even though Laplace is biased.
- An unbiased estimator always has the lowest possible MSE.
- At n = 4 and p = 0.95, raw beats Laplace because pulling toward 0.50 adds heavy bias.
- By n = 100, adding 1 sprout and 1 dud barely changes the estimate.
::hint Compare the three restated pairs above: Laplace wins at p = 0.70, n = 4 (inside 0.13 to 0.87), loses at p = 0.95, n = 4, and ties at n = 100.

=== step === concept
## Now You Only Get One Sample

Simulations work when you pretend to know true `p`, but in the real seed library Nadia gets only **one** sample. Suppose she scales up and tests `n = 40` tomato seeds, and `28` sprout, giving `p_hat = 28 / 40 = 0.70`.

She already knows the standard error of a sample proportion is `sqrt(p * (1 - p) / n)`, where `sqrt()` takes the square root. Because true `p` is unknown, she substitutes her own estimate `p_hat` in its place to get the **plug-in standard error**: `sqrt(p_hat * (1 - p_hat) / n)`.

```r
# Plug-in SE from one 40-seed germination test (28 sprouted)
n <- 40
k <- 28
p_hat <- k / n
se_plugin <- sqrt(p_hat * (1 - p_hat) / n)
se_if_60 <- sqrt(0.60 * 0.40 / n)
se_if_80 <- sqrt(0.80 * 0.20 / n)
print(round(c(p_hat = p_hat, plugin = se_plugin, if_60 = se_if_60, if_80 = se_if_80), 4))
#>  p_hat plugin  if_60  if_80 
#> 0.7000 0.0725 0.0775 0.0632
```

Her plug-in SE is `0.0725` (about 7.25 percentage points). Even if the jar's true rate were actually `0.60` (`0.0775`) or `0.80` (`0.0632`), the plug-in value lands within a single percentage point of the true SE.

=== step === quiz
## Plug In the Sample Proportion

Nadia tests `n = 100` radish seeds and `50` sprout, so `p_hat = 0.50`. Use the plug-in formula `sqrt(p_hat * (1 - p_hat) / n)` to estimate her standard error.

::slider-guess {"gate":true, "min":0, "max":0.15, "step":0.005, "start":0.09, "answer":0.05, "tol":0.005, "label":"Plug-in SE for 50 sprouts out of 100 seeds", "unit":"", "ok":"Nice mental math! 0.50 times 0.50 is 0.25, divided by 100 is 0.0025, and the square root of 0.0025 is 0.05.", "no":"Multiply 0.50 by 0.50 first (0.25), divide by 100 (0.0025), then take the square root."}
::hint What number multiplied by itself gives 0.0025? (Try 0.05.)

=== step === concept
## A Small-Sample Warning for Plug-In SE

What happens if Nadia blindly uses the plug-in formula on the opening 4-for-4 test, where `p_hat = 1.0`?

```r
# What plug-in SE reports when 4 out of 4 seeds sprout
se_raw_4 <- sqrt(1.0 * (1 - 1.0) / 4)
p_lap <- (4 + 1) / (4 + 2)
se_lap_4 <- sqrt(p_lap * (1 - p_lap) / 4)
se_true_70 <- sqrt(0.70 * (1 - 0.70) / 4)
print(round(c(raw_zero = se_raw_4, using_lap = se_lap_4, true_70 = se_true_70), 3))
#>  raw_zero using_lap   true_70 
#>     0.000     0.186     0.229
```

`raw_zero` prints `0.000`, absurdly claiming zero uncertainty just because four seeds happened to sprout! If true `p` is `0.70`, the real wobble is `true_70 = 0.229`, and plugging in Laplace's `5/6` (`0.833`) gives a much saner `0.186`. Plug-in SE only works well when the sample is large enough not to collapse onto `0` or `1`.

=== step === concept
## Plug-In SE for a Sample Mean

Nadia also tracks how many days heirloom seeds take to sprout. Suppose her first mini-batch of 4 seeds sprouts in `6, 7, 8, 11` days (average `8.00` days, sample SD `2.16` days).

Because she does not know the jar's true population SD, she replaces it with the sample SD `s` to get the **plug-in standard error of the mean**: `s / sqrt(n)`. In R, `length()` counts how many values are in a vector.

```r
# Plug-in SE of mean days to sprout for 4 heirloom seeds
days <- c(6, 7, 8, 11)
avg_days <- mean(days)
s_days <- sd(days)
se_days <- s_days / sqrt(length(days))
print(round(c(mean = avg_days, sd = s_days, se = se_days), 2))
#> mean   sd   se 
#> 8.00 2.16 1.08
```

`mean` is `8.00` days, `sd` is `2.16` days (how far individual seeds scatter around the batch mean), and `se` is `1.08` days (how much the 4-seed average itself tends to wobble, because `2.16 / sqrt(4) = 2.16 / 2 = 1.08`).

=== step === quiz
## Spot the Difference: SD vs SE

Nadia measures sprout times for `64` seeds from a tomato jar. The sample standard deviation is `2.0` days, and the plug-in standard error is `0.25` days.

::fill-blank {"gate":true, "prompt":"The ___ measures how far individual seeds scatter around the batch average, while the ___ measures how much the sample mean would wobble across repeated 64-seed tests.", "blanks":["standard deviation","standard error"], "bank":["standard deviation","standard error","bias","sample size"], "ok":"Exactly right! SD describes individual seeds, while SE describes the wobble of their sample mean.", "no":"Remember the division by sqrt(n): SD describes single seeds, and SE divides SD by sqrt(n) to describe the mean."}
::hint Which number stays around 2.0 days no matter how many seeds you test?

=== step === concept
## Larger Samples Keep SD Flat but Shrink SE

To see that split directly, draw `16` seeds and `64` seeds from the exact same seed jar (true mean `7.5` days, true SD `2.0` days) and compare both numbers:

```r
# Draw 16 vs 64 sprout times from the same seed jar (mean 7.5, SD 2.0)
set.seed(42)
sample_16 <- rnorm(16, mean = 7.5, sd = 2.0)
sample_64 <- rnorm(64, mean = 7.5, sd = 2.0)
se_16 <- sd(sample_16) / sqrt(16)
se_64 <- sd(sample_64) / sqrt(64)
print(round(c(sd_16 = sd(sample_16), se_16 = se_16), 3))
print(round(c(sd_64 = sd(sample_64), se_64 = se_64), 3))
#> sd_16 se_16 
#> 1.982 0.496 
#> sd_64 se_64 
#> 2.139 0.267
```

Look at the first column: individual seed variation does **not** shrink (`sd_16 = 1.982` and `sd_64 = 2.139`, both hovering near `2.0` days). Look at the second column: jumping from `16` to `64` seeds cuts `se` nearly in half, from `0.496` down to `0.267` (slightly above exact half because this 64-seed draw happened to have a slightly higher sample SD).

=== step === concept
## The One-Over-Square-Root-of-n Law

Using the exact true SD of `2.0` days makes the pattern unmistakable:

| Sample size (`n`) | `sqrt(n)` | SE = `2.0 / sqrt(n)` |
| --- | --- | --- |
| 16 | 4.00 | 0.500 |
| 32 | 5.66 | 0.354 |
| 64 | 8.00 | 0.250 |
| 144 | 12.00 | 0.167 |
| 1600 | 40.00 | 0.050 |

This is the **1 / sqrt(n) scaling law**: doubling `n` from `16` to `32` does not halve SE (it drops from `0.500` to `0.354`). To divide SE by `f`, you must multiply `n` by **f squared**: cutting SE in half takes **4x** the seeds, and cutting it to one-tenth takes **100x**.

<img src="www/lesson-diagrams/Point-Estimates-and-the-Standard-Error/se-scaling-curve.svg" alt="Curve of SE = 2.0 / sqrt(n) for sprout times as sample size n grows from 0 to 270. Highlighted steps show n = 16 gives SE = 0.50, n = 64 (48 extra seeds) halves SE to 0.25, and n = 256 (192 extra seeds) halves SE again to 0.125." class="lesson-diagram">

Going from `16` to `64` seeds costs 48 extra seeds to shave off `0.25` days of SE. Shaving off just half that much again (`0.25` down to `0.125`) costs 192 extra seeds (going from 64 to 256 seeds)!

=== step === tryit
## Plug-In SE and Sample Size in R

Nadia measures days to sprout for 12 heirloom radish seeds in `sprout_days`. Fill in the two `____` blanks using `sd()`, `sqrt()`, and `length(sprout_days)`:

1. Set `se_mean` to the plug-in standard error of the mean.
2. Set `n_half` to the sample size needed to cut that SE in half (computed from `length(sprout_days)`).

```r
# Compute the plug-in SE of the mean and the sample size to halve it
sprout_days <- c(5.2, 6.8, 4.9, 7.5, 6.1, 8.4, 5.7, 6.3, 9.0, 5.4, 7.1, 6.6)

se_mean <- ____
n_half <- ____
print(c(se = round(se_mean, 3), n_half = n_half))
```

::check {"regex":"^(?=[\\s\\S]*\\bse_mean\\b)(?=[\\s\\S]*\\bn_half\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|<<-|->>?|\\bassign[ \\t]*[(]|\\b(?:se_mean|n_half|sprout_days)[ \\t]*\\x5B{1,2}[^\\n#;]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=)(?![=])|[(,][^\\n#;]{0,80}\\b(?:se_mean|n_half|sprout_days)[ \\t]*<-|\\bprint[ \\t]*[(][ \\t]*(?:se_mean|n_half|sprout_days)[ \\t]*=(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(se_mean|n_half|sprout_days)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_mean[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsprout_days\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sprout_days[ \\t]*(?:<-|=)(?![=])|n_half[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsprout_days\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sprout_days[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sprout_days[ \\t]*(?:<-|=)[ \\t]*c[ \\t]*[(][ \\t]*5\\.2[ \\t]*,[ \\t]*6\\.8[ \\t]*,[ \\t]*4\\.9[ \\t]*,[ \\t]*7\\.5[ \\t]*,[ \\t]*6\\.1[ \\t]*,[ \\t]*8\\.4[ \\t]*,[ \\t]*5\\.7[ \\t]*,[ \\t]*6\\.3[ \\t]*,[ \\t]*9\\.0?[ \\t]*,[ \\t]*5\\.4[ \\t]*,[ \\t]*7\\.1[ \\t]*,[ \\t]*6\\.6[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_mean[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*sprout_days(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])\\s*[)]|(?:(?:stats::)?sd[ \\t]*[(][ \\t]*sprout_days(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))))\\s*[)]|(?:(?:[(]\\s*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*sprout_days(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])\\s*[)]|(?:(?:stats::)?sd[ \\t]*[(][ \\t]*sprout_days(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*/[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_half[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:4|[(][ \\t]*2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*2[ \\t]*\\*[ \\t]*2[ \\t]*[)]|2[ \\t]*\\*[ \\t]*2)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:4|[(][ \\t]*2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*2[ \\t]*\\*[ \\t]*2[ \\t]*[)]|2[ \\t]*\\*[ \\t]*2)|2[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*\\*[ \\t]*2))\\s*[)]|(?:(?:(?:4|[(][ \\t]*2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*2[ \\t]*\\*[ \\t]*2[ \\t]*[)]|2[ \\t]*\\*[ \\t]*2)[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])|(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:4|[(][ \\t]*2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*2[ \\t]*\\*[ \\t]*2[ \\t]*[)]|2[ \\t]*\\*[ \\t]*2)|2[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)][ \\t]*[)]|(?:base::)?length[ \\t]*[(][ \\t]*sprout_days[ \\t]*[)])[ \\t]*\\*[ \\t]*2)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! The plug-in SE is 0.364 days, and cutting it in half requires 4 times 12 = 48 seeds.", "no":"Divide sd(sprout_days) by sqrt(length(sprout_days)), and multiply length(sprout_days) by 4 (not 2) to halve the SE."}
::hint Use sd(sprout_days) / sqrt(length(sprout_days)) for the first blank.
::hint Remember the square-root law: halving SE requires 4 times length(sprout_days).
::solution
```r
# Compute the plug-in SE of the mean and the sample size to halve it
sprout_days <- c(5.2, 6.8, 4.9, 7.5, 6.1, 8.4, 5.7, 6.3, 9.0, 5.4, 7.1, 6.6)

se_mean <- sd(sprout_days) / sqrt(length(sprout_days))
n_half <- 4 * length(sprout_days)
print(c(se = round(se_mean, 3), n_half = n_half))
#>     se n_half 
#>  0.364 48.000
```

=== step === concept
## Planning a Target Sample Size

When Nadia wants a specific target SE before starting an audit, she solves `s / sqrt(n) = target` for `n`, which gives the **sample size formula** `n = (s / target)^2`. Suppose her pilot batch gave `s = 2.0` days and she wants to hit four possible precision goals:

```r
# Solve for sample size n needed to hit a target SE (assuming s = 2.0 days)
s_guess <- 2.0
targets <- c(0.50, 0.25, 0.20, 0.10)
n_needed <- (s_guess / targets)^2
print(data.frame(target_se = targets, n_seeds = n_needed))
#>   target_se n_seeds
#> 1      0.50      16
#> 2      0.25      64
#> 3      0.20     100
#> 4      0.10     400
```

Row 1 needs `16` seeds for `SE = 0.50`. Row 2 jumps to `64` seeds to halve that to `0.25`. Row 3 needs `100` seeds for `0.20`, and Row 4 explodes to `400` seeds to hit `0.10` (one-fifth of `0.50`, so `5^2 = 25` times `16` equals `400` seeds).

=== step === quiz
## Plan a Seed Audit

Nadia wants to shrink the standard error of her sprout-time mean from `0.50` days down to `0.125` days (one-fourth as wide). Assuming individual seed SD stays fixed, how many times as many seeds must she test?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct! Shrinking SE by a factor of 4 requires 4^2 = 16 times as many seeds.", "no":"Remember the square in the scaling law: to divide SE by f, multiply n by f squared (not f and not 2f)."}
- 4 times as many
- 8 times as many
- 16 times as many
::hint 0.50 / 0.125 = 4. Now square that factor.

=== step === quiz
## Put the Audit Workflow in Order

Arrange these four steps for estimating and auditing precision from a single seed sample.

::reorder {"gate":true, "prompt":"Drag the steps into logical order from start to finish.", "ok":"Great sequence! Gather a sample big enough to behave, compute the point estimate, plug it into SE, and then scale n by f^2 if SE is still too wide.", "no":"Think chronologically: you cannot compute an estimate before collecting data, and you cannot judge whether n is too small before checking SE."}
- Collect one sample and check that n is large enough to avoid all-0 or all-1 counts (for proportions).
- Compute the point estimate (such as p_hat or the sample mean).
- Plug the sample estimate or sample SD into the SE formula to gauge wobble.
- If the SE is too wide for your decision, multiply n by f^2 to shrink SE by a factor of f.
::hint Start with gathering the sample and finish with planning a larger follow-up test.

=== step === concept
## Quick Summary: Estimating and Checking Precision

Here are the four tools you now have in one place:

| Concept | Formula | What it measures | Key watch-out |
| --- | --- | --- | --- |
| Bias | `average estimate - truth` | Systematic miss off target | Zero bias alone does not win |
| Variance | spread of estimates | Test-to-test bouncing | Shrinks with larger `n` |
| MSE | `Bias^2 + Variance` | Combined squared error | Slight bias can beat zero bias at small `n` |
| Plug-in SE | `s / sqrt(n)` or `sqrt(p_hat * (1 - p_hat) / n)` | Wobble from one sample | Breaks at `p_hat = 0` or `1`; 4x `n` to halve SE |

You can now judge competing point estimators fairly and turn one sample into an honest estimate of its own standard error. Next, you will move beyond a single standard error number and build full confidence intervals by resampling directly from your sample.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Wikipedia: Standard error](https://en.wikipedia.org/wiki/Standard_error)
- [Wikipedia: Mean squared error](https://en.wikipedia.org/wiki/Mean_squared_error)
- [Wikipedia: Bias of an estimator](https://en.wikipedia.org/wiki/Bias_of_an_estimator)
- [Wikipedia: Rule of succession](https://en.wikipedia.org/wiki/Rule_of_succession)

=== step === complete
## Lesson Complete

You compared competing estimators via simulation, split total error into `MSE = Bias^2 + Variance`, and saw when Laplace beats an unbiased rule at small `n`. You also computed plug-in standard errors for proportions and means, kept SD distinct from SE, and planned sample sizes with the `1 / sqrt(n)` law.
