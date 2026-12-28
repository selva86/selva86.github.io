---
title: "Exponential Smoothing ETS Lesson 1: Simple exponential smoothing"
slug: Simple-Exponential-Smoothing
post_type: "LESSON"
description: "Learn Simple Exponential Smoothing in base R: update one level with decaying weights, tune alpha via SSE with HoltWinters(), and check flat forecasts."
keywords: "simple exponential smoothing, SES in R, HoltWinters beta FALSE gamma FALSE, smoothing parameter alpha, exponential decay weights, flat forecast"
catalog_blurb: "Forecast level-only series with decaying weights and check flat predictions."
curriculum_id: "5.50.1"
course_id: "ts-ets"
course_title: "Exponential Smoothing ETS"
course_lesson: "1"
course_total: "6"
course_landing: "Exponential-Smoothing-ETS-Course.html"
course_prev: ""
course_next: "Holt-Linear-Trend-and-Damped-Trend.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "12"
---

=== step === cover
## Simple exponential smoothing

<img src="www/lesson-scenes/Simple-Exponential-Smoothing.webp" alt="Cutaway concrete water reservoir basin contrasting a high flat historical waterline, a sudden low dry-spell trough, and an emerald buoy perched at the drop between them" class="lesson-scene-img">

A regional water utility needs a budget forecast for next year's reservoir inflow, measured in million cubic meters (MCM). Across 25 years (2001 to 2025), inflow drifted around 50.3 MCM with no steady climb or seasonal cycle.

One analyst copies last year's dry spell (41 MCM) as next year's plan, slashing pumping contracts too deeply. Another averages all 25 years (50.3 MCM), ignoring a drier eight-year stretch that followed a wetter decade.

How do you build a forecast that listens to recent shifts without overreacting to one unusual year?

=== step === concept
## Two extremes, one missing middle

<img src="www/lesson-diagrams/Simple-Exponential-Smoothing/inflow-two-extremes.svg" alt="Annual reservoir inflow from 2001 to 2025 comparing the naive 2026 forecast (41.0 MCM), the 25-year historical mean (50.3 MCM), and Simple Exponential Smoothing (45.2 MCM)" class="lesson-diagram">

Annual reservoir inflow is a **level-only series**: it wanders around a slowly shifting typical value with no lasting trend or repeating seasonal cycle. The wetter decade (2008 to 2017) averaged 55.5 MCM, and the drier eight years (2018 to 2025) averaged 46.5 MCM.

The **naive forecast** puts 100% of its trust on last year and predicts 41.0 MCM for 2026. The **historical mean** gives all 25 years equal weight and predicts 50.3 MCM, pulling the forecast back toward the wetter decade.

What we want sits in between, which we will tune shortly to about 45.2 MCM. We get there with a single dial called `alpha` (between 0 and 1) that controls how strongly the forecast reacts to the newest year.

=== step === concept
## The one-line level update

Start with just the first four years of inflow: `48, 42, 54, 46` MCM (2001 to 2004). Pick `alpha = 0.4`, meaning each new year gets 40% weight and the previous estimate keeps the remaining 60%:

- 2001: set the starting level `l_1 = 48.00` (the first observation).
- 2002: `0.4 * 42 + 0.6 * 48.00 = 45.60`.
- 2003: `0.4 * 54 + 0.6 * 45.60 = 48.96`.
- 2004: `0.4 * 46 + 0.6 * 48.96 = 47.78`.

At each year `t`, the previous smoothed level `l_{t-1}` serves as the one-step forecast for year `t` (for example, `48.00` is the forecast for 2002 before seeing `42`).

This rule is **Simple Exponential Smoothing (SES)**. Writing `y_t` for the inflow in year `t` and `l_t` for the smoothed level, the **level equation** is `l_t = alpha * y_t + (1 - alpha) * l_{t-1}`.

```r
# Update the reservoir level across four years with alpha = 0.4
y4 <- c(48, 42, 54, 46)
alpha <- 0.4

l1 <- y4[1]
l2 <- alpha * y4[2] + (1 - alpha) * l1
l3 <- alpha * y4[3] + (1 - alpha) * l2
l4 <- alpha * y4[4] + (1 - alpha) * l3

round(c(l1 = l1, l2 = l2, l3 = l3, l4 = l4), 2)
#>    l1    l2    l3    l4 
#> 48.00 45.60 48.96 47.78 
```

`round(..., 2)` trims the four levels to two decimals, matching our hand arithmetic (`45.60`, `48.96`, `47.78`).
=== step === concept
## The error-correction view

You can read that exact same update as correcting this year's forecast error. In 2002, the forecast was `48` MCM and actual inflow came in at `42` MCM, a gap of `42 - 48 = -6` MCM. Nudge the old level by 40% of that gap: `48 + 0.4 * (42 - 48) = 45.6` MCM.

Writing that same update in **error-correction form** gives `l_t = l_{t-1} + alpha * (y_t - l_{t-1})`. That reads directly: start from the previous level and nudge it by `alpha` times this year's forecast error (`y_t - l_{t-1}`).

```r
# Confirm the weighted-average and error-correction forms agree
l1 <- 48; y2 <- 42; alpha <- 0.4
c(weighted = alpha * y2 + (1 - alpha) * l1, error_corr = l1 + alpha * (y2 - l1))
#>   weighted error_corr 
#>       45.6       45.6 
```

Both formulas return `45.6`, pulling `l_2` down from `48` by `0.4 * 6 = 2.4` MCM.
=== step === quiz
## Quick check: one update step

Suppose last year's smoothed level was `50` MCM, actual inflow this year came in at `60` MCM, and `alpha = 0.3`. Estimate the updated level `l_t`.

::slider-guess {"gate":true, "min":45, "max":65, "step":0.5, "start":55, "answer":53, "tol":0.5, "label":"New smoothed level", "unit":" MCM", "ok":"Right on. The forecast error is +10 MCM, so the level moves up by 0.3 times 10 = 3 MCM, from 50 to 53 MCM.", "no":"Remember: 0.3 goes on the new observation (60) and 0.7 stays on the old level (50), or add 0.3 times (60 - 50) to 50."}
::hint Compute the gap between the new value (60) and the old level (50), then take 30% of it.
::hint `50 + 0.3 * (60 - 50)` gives the exact same result as `0.3 * 60 + 0.7 * 50`.

=== step === concept
## Running SES with a base R loop

Doing 24 updates by hand is tedious, so let a base R `for` loop handle all 25 years. Here `numeric(n)` reserves a vector of `n` zeros to fill, and `l[1] <- inflow[1]` sets the starting level before the loop begins at year 2.

```r
# Run Simple Exponential Smoothing on 25 years of reservoir inflow
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)
alpha <- 0.4
n <- length(inflow)
l <- numeric(n)
l[1] <- inflow[1]

for (t in 2:n) {
  l[t] <- alpha * inflow[t] + (1 - alpha) * l[t - 1]
}

tail(data.frame(year = 2001:2025, actual = inflow, level = round(l, 2)), 5)
#>    year actual level
#> 21 2021     48 47.86
#> 22 2022     47 47.52
#> 23 2023     52 49.31
#> 24 2024     47 48.39
#> 25 2025     41 45.43
```

`tail(..., 5)` shows only the last five rows of the data frame. Notice how each year's smoothed level is the one-step forecast for the *next* year: before seeing 2025's `41`, the forecast was `48.39` (2024's level).

After seeing `41`, the level settles at `45.43` MCM for 2026 with our starter guess `alpha = 0.4` (before tuning nudges it to about 45.2), instead of plunging all the way to `41`.

=== step === quiz
## Check: what extreme values of alpha do

Match each setting of `alpha` to how the forecast behaves when a surprise year arrives.

::match {"gate":true, "prompt":"Match each alpha value to its forecasting behavior.", "pairs":[["alpha = 1","Copies only the newest year (naive forecast)"],["alpha = 0.4","Blends recent shifts with earlier years"],["alpha near 0","Barely moves off the starting level"]], "ok":"Exactly right. alpha sits on a dial between copying only last year (1) and barely nudging the starting level (near 0).", "no":"Plug each alpha into alpha times y_t + (1 - alpha) times l_{t-1} to see how much weight stays on the newest year versus the past."}
::hint When `alpha = 1`, the `(1 - alpha)` term becomes zero, erasing the old level.
::hint When `alpha` is tiny, `y_t` barely nudges the old level `l_{t-1}`.

=== step === concept
## Unfolding one update into past weights

To see why `alpha` works like a dial between last year and the distant past, expand `l_{t-1}` to reveal the weight on each earlier year.

For `alpha = 0.4`, plug `l_{t-1} = 0.4 * y_{t-1} + 0.6 * l_{t-2}` into `l_t = 0.4 * y_t + 0.6 * l_{t-1}`:

`l_t = 0.4 * y_t + 0.6 * (0.4 * y_{t-1} + 0.6 * l_{t-2}) = 0.40 * y_t + 0.24 * y_{t-1} + 0.36 * l_{t-2}`

Unfolding one more step splits `0.36` on `l_{t-2}` into `0.4 * 0.36 = 0.144` on `y_{t-2}` and `0.6 * 0.36 = 0.216` on `l_{t-3}`. Every split preserves 100% of the total weight, stopping at year 1 (`l_1 = y_1`) in a finite sample:

| Unfold | Assigned weights | Remainder | Total |
|---|---|---|---|
| 1 | `0.40` (`y_t`) | `0.60` (`l_{t-1}`) | `0.40 + 0.60 = 1` |
| 2 | `0.40` (`y_t`), `0.24` (`y_{t-1}`) | `0.36` (`l_{t-2}`) | `0.40 + 0.24 + 0.36 = 1` |
| 3 | `0.40` (`y_t`), `0.24` (`y_{t-1}`), `0.144` (`y_{t-2}`) | `0.216` (`l_{t-3}`) | `0.40 + 0.24 + 0.144 + 0.216 = 1` |

=== step === quiz
## Quick check: conservation of weight

Now try `alpha = 0.3` and unfold one step to reveal `y_t`, `y_{t-1}`, and `l_{t-2}`. What weights sit on those three terms?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. 0.30 goes on y_t, 0.7 times 0.3 = 0.21 goes on y_{t-1}, and 0.7 times 0.7 = 0.49 remains on l_{t-2}, summing to 1.00.", "no":"Multiply the remaining 0.70 weight by 0.30 for y_{t-1} and by 0.70 for l_{t-2}, and check that all three weights add up to 1.00."}
- `0.30`, `0.30`, and `0.40` (each observation keeps `alpha`).
- `0.30`, `0.21`, and `0.70` (the remainder stays `1 - alpha`).
- `0.30`, `0.21`, and `0.49` (all three weights sum to `1.00`).
::hint Expand `0.3 * y_t + 0.7 * (0.3 * y_{t-1} + 0.7 * l_{t-2})`.
::hint Check which option gives `0.7 * 0.3` on `y_{t-1}` AND sums to `1.00`.

=== step === concept
## Why the weights decay geometrically

Generalizing that repeated multiplication by `(1 - alpha)`, every step one year further into the past multiplies the weight by `(1 - alpha)`:

- 0 years back (`y_t`): weight is `alpha`.
- 1 year back (`y_{t-1}`): weight is `alpha * (1 - alpha)`.
- 2 years back (`y_{t-2}`): weight is `alpha * (1 - alpha)^2`.
- `k` years back (`y_{t-k}`): weight is `alpha * (1 - alpha)^k`.

Why does the infinite sum equal `1`? After `k` splits, the leftover weight on older history is `(1 - alpha)^k`. Whenever `0 < alpha < 1`, each step multiplies that remaining weight by a number smaller than `1`, so the leftover shrinks toward `0` as history stretches back, leaving 100% of the weight on past observations.

Next, compare three decay speeds side by side in the diagram, then inspect the 8-year decay curve for `alpha = 0.4` in the interactive chart and check its sum in base R.

=== step === concept
## Comparing slow, medium, and fast weight decay

<img src="www/lesson-diagrams/Simple-Exponential-Smoothing/weight-decay.svg" alt="Comparison of exponentially decaying weights across lags 0 to 7 for alpha equal to 0.2, 0.4, and 0.8 on a shared y-axis from 0 to 0.85" class="lesson-diagram">

Read the three panels left to right on the shared vertical axis. At `alpha = 0.2`, weight spreads far back (83.2% across the latest 8 years). At `alpha = 0.4`, those 8 years carry 98.3%. At `alpha = 0.8`, the newest year takes 80% by itself and lags 3 to 7 (3 to 7 years back) barely register.
=== step === concept
## Inspect the decaying weights

Toggle between bars and line below to see how fast the weight on each past year drops when `alpha = 0.4`. `Lag 0` is the newest observed year (`2025`), `Lag 1` is one year earlier (`2024`), and so on back eight years.

::widget chart-plotter {"data": [{"x": "Lag 0", "y": 0.4}, {"x": "Lag 1", "y": 0.24}, {"x": "Lag 2", "y": 0.144}, {"x": "Lag 3", "y": 0.086}, {"x": "Lag 4", "y": 0.052}, {"x": "Lag 5", "y": 0.031}, {"x": "Lag 6", "y": 0.019}, {"x": "Lag 7", "y": 0.011}], "geoms": ["bar", "line"], "x": "lag", "y": "weight", "code": {"bar": "ggplot(w, aes(lag, weight)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Years back (k)\", y = \"Weight share\")", "line": "ggplot(w, aes(lag, weight, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Years back (k)\", y = \"Weight share\")"}}

Run this base R check to confirm those exact weights and see how close their eight-year total comes to `1`.

```r
# Compute the first 8 geometric weights for alpha = 0.4
alpha <- 0.4
k <- 0:7
weights <- alpha * (1 - alpha)^k
round(weights, 3)
#> [1] 0.400 0.240 0.144 0.086 0.052 0.031 0.019 0.011
round(sum(weights), 4)
#> [1] 0.9832
```

Here `0:7` creates the integer lags zero through seven, and `^` raises `(1 - alpha)` to each lag at once. Just eight years hold `98.32%` of the total weight; all earlier years combined share the remaining `1.68%` so the full series still sums to `1`.

=== step === quiz
## Predict the weight two years back

Before running it, predict what this R expression prints for `Lag 2` (`y_{t-2}`).

::predict {"correct":2, "gate":true, "code":"a <- 0.5; round(a * (1 - a)^2, 3)", "ok":"Correct. Lag 0 is 0.500, Lag 1 is 0.5 times 0.5 = 0.250, and Lag 2 is 0.5 times 0.25 = 0.125.", "no":"Remember (1 - 0.5) is 0.5, and squaring 0.5 gives 0.25 before multiplying by 0.5."}
- `0.250`
- `0.125`
- `0.062`
::hint First compute `1 - 0.5 = 0.5`, then square it (`0.5 * 0.5`).
::hint Multiply that squared value by `0.5` (note that `0.250` is Lag 1, not Lag 2).
=== step === tryit
## Try it: write the SES update loop

Complete the single update line inside the `for` loop to compute the smoothed level `l[t]` for a six-year inflow slice with `alpha = 0.4`. Use `alpha`, `y[t]`, and `l[t - 1]` (either the weighted-average form or the error-correction form works), then run it to check that it prints `48.00 45.60 48.96 47.78 46.27 46.56`.

```r
# Update the smoothed level across 6 years using alpha = 0.4
y <- c(48, 42, 54, 46, 44, 47)
alpha <- 0.4
l <- numeric(length(y))
l[1] <- y[1]

for (t in 2:length(y)) {
  l[t] <- ____
}

round(l, 2)
```

::check {"regex": "^(?![\\s\\S]*?(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*?[;{])?[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:(?:(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))|[(][ \\t]*(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))[ \\t]*[)])|(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))|[(][ \\t]*(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)]))|(?:l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D)|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|(?:(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])))|[(][ \\t]*(?:(?:(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))|[(][ \\t]*(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))[ \\t]*[)])|(?:(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))|[(][ \\t]*(?:(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:[(][ \\t]*1[ \\t]*-[ \\t]*(?:alpha|0?\\.4(?:0*)?)[ \\t]*[)]|0?\\.6(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)]))|(?:l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*-[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D)|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*[)][ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|(?:(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*-[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D|l[ \\t]*\\x5B[ \\t]*t[ \\t]*-[ \\t]*1[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))|[(][ \\t]*(?:(?:alpha|0?\\.4(?:0*)?)[ \\t]*\\*[ \\t]*y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D|y[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*\\*[ \\t]*(?:alpha|0?\\.4(?:0*)?))[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:[;}]|(?:#[^\\n]*)?(?:$|\\n))(?![^#\\n]*?\\bl[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?\\n[^#\\n]*?\\bl[ \\t]*\\x5B[ \\t]*t[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])))[\\s\\S]*$", "gate": true, "ok": "Clean update. Each year blends alpha times the new inflow with (1 - alpha) times the previous level, and the weights add to 1.", "no": "Update l[t] using both y[t] and l[t - 1] with weights alpha and (1 - alpha), or add alpha times (y[t] - l[t - 1]) to l[t - 1]."}
::hint Weight the newest value `y[t]` by `alpha`, and the previous level `l[t - 1]` by `(1 - alpha)`.
::hint Add the two pieces together inside `l[t] <- alpha * y[t] + (1 - alpha) * l[t - 1]`.
::solution
```r
# Update the smoothed level across 6 years using alpha = 0.4
y <- c(48, 42, 54, 46, 44, 47)
alpha <- 0.4
l <- numeric(length(y))
l[1] <- y[1]

for (t in 2:length(y)) {
  l[t] <- alpha * y[t] + (1 - alpha) * l[t - 1]
}

round(l, 2)
```

=== step === concept
## Measuring forecast error with SSE

Guessing `alpha = 0.4` worked nicely, but the data should pick the value. Start with two years from our `alpha = 0.4` run:

- 2002: actual `42` minus prior level `48` gives `(42 - 48)^2 = 36.00`.
- 2003: actual `54` minus prior level `45.6` (from 2002: `0.4 * 42 + 0.6 * 48 = 45.6`) gives `(54 - 45.6)^2 = 70.56`.
- Running 2-year total: `36.00 + 70.56 = 106.56`.

Repeating that across all 24 one-step forecasts (2002 to 2025) gives the **SSE** (sum of squared one-step forecast errors).

In R, `y[-1]` drops the first observation (2001) and `l[-length(y)]` drops the last level (2025). Dropping opposite ends aligns each prediction `l_{t-1}` with the actual value `y_t` it tried to forecast.

```r
# Compute 24 aligned one-step SSE errors for alpha = 0.4
y <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)
alpha <- 0.4
l <- numeric(length(y))
l[1] <- y[1]

for (t in 2:length(y)) {
  l[t] <- alpha * y[t] + (1 - alpha) * l[t - 1]
}

err <- y[-1] - l[-length(y)]
round(c(sse = sum(err^2)), 1)
#>   sse 
#> 563.5 
```

Across all 24 years from 2002 to 2025, our starter guess `alpha = 0.4` scores `SSE = 563.5`.

=== step === quiz
## Check: why align y[-1] with l[-length(y)]?

When computing one-step forecast errors across 2001 to 2025, why do we subtract `l[-length(y)]` from `y[-1]` instead of `y - l`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Each level predicts the next year, so the 2001 level forecasts 2002 inflow, which means dropping 2001 from y and dropping 2025 from l.", "no":"Match each year with the forecast made before seeing it: the level saved in year t - 1 predicts the inflow observed in year t."}
- It drops the first and last years because both observations are unreliable endpoints when fitting SES.
- Because `l[t - 1]` predicts `y[t]`, dropping 2001 from `y` and 2025 from `l` pairs 2001 level with 2002 inflow.
- Because the `for` loop starts at `t = 2`, `l` only has 24 values while `y` has 25 values.
::hint Remember that `l[1]` is just `y[1]` (`48`), which is used to predict year 2 (`42`), not year 1.
::hint The final level `l[25]` forecasts 2026, which has not happened yet in our 25-year vector.

=== step === concept
## Sweeping six candidate alpha values

To compare several candidates without copying the loop, wrap it in a reusable helper function `ses_sse(alpha, y)` taking inputs `alpha` and `y` (R automatically returns its last expression), then use `sapply()` to run that helper once for every value in `grid`.

```r
# Score candidate values of alpha by one-step SSE
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)

ses_sse <- function(alpha, y) {
  l <- numeric(length(y))
  l[1] <- y[1]
  for (t in 2:length(y)) {
    l[t] <- alpha * y[t] + (1 - alpha) * l[t - 1]
  }
  sum((y[-1] - l[-length(y)])^2)
}

grid <- c(0.1, 0.2, 0.4, 0.6, 0.8, 1.0)
data.frame(alpha = grid, sse = round(sapply(grid, ses_sse, y = inflow), 1))
#>   alpha   sse
#> 1   0.1 704.6
#> 2   0.2 631.7
#> 3   0.4 563.5
#> 4   0.6 584.2
#> 5   0.8 658.7
#> 6   1.0 791.0
```

Passing `y = inflow` to `sapply()` forwards the same series to every call. The SSE forms a clean U-shaped bowl: it drops from `704.6` at `alpha = 0.1` (too sluggish) down to `563.5` at `alpha = 0.4`, then climbs back to `791.0` at `alpha = 1.0` (naive, chasing every noisy bump).
=== step === concept
## Finding the exact best alpha with optimize()

The six-point grid shows the minimum sits near `0.4`. Rather than guessing finer grid points by hand, pass `ses_sse()` to `optimize()` to search continuously across `(0.01, 0.99)`.

```r
# Find the SSE-minimizing alpha continuously
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)

ses_sse <- function(alpha, y) {
  l <- numeric(length(y))
  l[1] <- y[1]
  for (t in 2:length(y)) {
    l[t] <- alpha * y[t] + (1 - alpha) * l[t - 1]
  }
  sum((y[-1] - l[-length(y)])^2)
}

opt <- optimize(ses_sse, interval = c(0.01, 0.99), y = inflow)
round(c(best_alpha = opt$minimum, best_sse = opt$objective), 3)
#> best_alpha   best_sse 
#>      0.435    562.260 
```

`optimize()` returns two key values: `opt$minimum` is the best smoothing parameter (`alpha = 0.435`), and `opt$objective` is its minimum error (`SSE = 562.260`).
=== step === concept
## Fit SES directly with HoltWinters()

Base R ships `HoltWinters()` in `stats` to fit this exact model in one call. First wrap the vector in `ts(..., start = 2001)` so R knows it is an annual time series starting in 2001.

Pass `beta = FALSE` to turn off trend smoothing and `gamma = FALSE` to turn off seasonal smoothing. Leaving `alpha` unset tells `HoltWinters()` to search for the SSE-minimizing value using the same `l_1 = y_1` starting rule we coded by hand.

```r
# Fit Simple Exponential Smoothing in base R
inflow <- ts(c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41), start = 2001)
hw <- HoltWinters(inflow, beta = FALSE, gamma = FALSE)
hw
#> Holt-Winters exponential smoothing without trend and without seasonal component.
#> 
#> Call:
#> HoltWinters(x = inflow, beta = FALSE, gamma = FALSE)
#> 
#> Smoothing parameters:
#>  alpha: 0.4352082
#>  beta : FALSE
#>  gamma: FALSE
#> 
#> Coefficients:
#>       [,1]
#> a 45.15021
round(c(sse = hw$SSE), 1)
#>   sse 
#> 562.3 
```

Read the output top to bottom: `alpha: 0.4352082` matches our `optimize()` result (`0.435`), `a` (`45.15021`, matching the 45.2 MCM previewed at the start) is the final smoothed level `l_25`, and `hw$SSE` (`562.3`) matches `562.260` rounded to one decimal.

=== step === quiz
## Check: turning off trend and seasonality

Fill in the three parameter names that tell `HoltWinters()` to fit Simple Exponential Smoothing.

::fill-blank {"gate":true, "prompt":"In HoltWinters(), setting ___ = FALSE removes the trend, setting ___ = FALSE removes seasonality, and leaving ___ unset lets R minimize SSE.", "blanks":["beta","gamma","alpha"], "bank":["alpha","beta","gamma","delta","SSE"], "ok":"Spot on. beta controls trend, gamma controls seasonality, and leaving alpha unset lets HoltWinters() optimize the level smoothing parameter.", "no":"Match each letter to its component: alpha is level, beta is trend, and gamma is seasonality."}
::hint `HoltWinters()` uses the first three Greek letters in order: level, trend, seasonality.
::hint Setting the trend and seasonal letters to `FALSE` leaves only the level letter active.

=== step === concept
## Why every future forecast is flat

Simple Exponential Smoothing tracks only one number: the final level `l_T`, where `T` is the last observed year (here `T = 25`). It has no slope term to tilt upward or downward and no seasonal offsets to repeat, so `predict(hw, n.ahead = 4)` outputs that same level for every future year.

```r
# Forecast 4 years ahead and check a flat horizon
inflow <- ts(c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41), start = 2001)
hw <- HoltWinters(inflow, beta = FALSE, gamma = FALSE)
round(predict(hw, n.ahead = 4), 2)
#> Time Series:
#> Start = 2026 
#> End = 2029 
#> Frequency = 1 
#>        fit
#> [1,] 45.15
#> [2,] 45.15
#> [3,] 45.15
#> [4,] 45.15
```

All four years (2026 through 2029) predict `45.15` MCM. From one year ahead onward, every forecast year is a flat horizontal line at `l_T`.
=== step === tryit
## Try it: fit and forecast the reservoir

Fit Simple Exponential Smoothing to the `inflow` time series using `HoltWinters()` (letting R estimate `alpha`), and save a four-year forecast (2026 to 2029) in `fc` with `predict()`. Run it to confirm all four future years share the same flat level.

```r
# Fit Simple Exponential Smoothing and forecast 2026 to 2029
inflow <- ts(c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41), start = 2001)

hw <- ____
fc <- ____

round(fc, 2)
```

::check {"regex": "^(?![\\s\\S]*?(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hw[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:stats::)?HoltWinters[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|(?:x[ \\t]*=[ \\t]*)?inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)|alpha[ \\t]*=[ \\t]*NULL\\b[ \\t]*,[ \\t]*gamma[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*beta[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*inflow)[ \\t]*[)][ \\t]*(?![^#\\n]*?\\bhw[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?\\n[^#\\n]*?\\bhw[ \\t]*(?:<-|=)(?![=]))(?:;[^#\\n]*?;[ \\t]*|;[ \\t]*|(?:;[^#\\n]*)?(?:#[^\\n]*)?\\n(?:[\\s\\S]*?\\n)?)[ \\t]*fc[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?hw[ \\t]*,[ \\t]*(?:n\\.ahead[ \\t]*=[ \\t]*)?4(?:\\.0*|L)?\\b|n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*hw|(?:object[ \\t]*=[ \\t]*)?hw[ \\t]*,[ \\t]*(?:n\\.ahead[ \\t]*=[ \\t]*)?4(?:\\.0*|L)?\\b[ \\t]*,[ \\t]*prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)|(?:object[ \\t]*=[ \\t]*)?hw[ \\t]*,[ \\t]*prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b|n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*hw[ \\t]*,[ \\t]*prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)|n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b[ \\t]*,[ \\t]*prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*hw|prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*hw[ \\t]*,[ \\t]*n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b|prediction\\.interval[ \\t]*=[ \\t]*(?:FALSE|F\\b)[ \\t]*,[ \\t]*n\\.ahead[ \\t]*=[ \\t]*4(?:\\.0*|L)?\\b[ \\t]*,[ \\t]*object[ \\t]*=[ \\t]*hw)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))(?![^#\\n]*?\\bfc[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?\\n[^#\\n]*?\\bfc[ \\t]*(?:<-|=)(?![=])))[\\s\\S]*$", "gate": true, "ok": "Both lines are exact. Leaving alpha unset lets HoltWinters() pick the value that minimizes SSE, and predict(hw, n.ahead = 4) repeats the final level across 2026 to 2029.", "no": "Fit hw with HoltWinters(inflow, beta = FALSE, gamma = FALSE) without hardcoding alpha, then save predict(hw, n.ahead = 4) into fc on the next line."}
::hint Pass `inflow`, `beta = FALSE`, and `gamma = FALSE` to `HoltWinters()`, with no `alpha` argument.
::hint Call `predict(hw, n.ahead = 4)` on the next line to forecast four years ahead.
::solution
```r
# Fit Simple Exponential Smoothing and forecast 2026 to 2029
inflow <- ts(c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41), start = 2001)

hw <- HoltWinters(inflow, beta = FALSE, gamma = FALSE)
fc <- predict(hw, n.ahead = 4)

round(fc, 2)
```

=== step === concept
## Avoiding future peek with an expanding mean

Your `HoltWinters()` fit produced `45.15` MCM for 2026 to 2029. To test whether SES truly beats simpler baselines, score it against naive and the expanding mean on the 24 one-step-ahead errors across 2002 to 2025 (each forecast uses only past inflows at that step).

The full 25-year average (`50.3` MCM) cheats by peeking at future years. A fair average baseline is the **expanding mean**: each year's forecast is the average of every year strictly before it.

| Forecast year | Past inflows available | Expanding-mean forecast |
|---|---|---|
| 2002 | `48` | `48.0` |
| 2003 | `48, 42` | `(48 + 42) / 2 = 45.0` |
| 2004 | `48, 42, 54` | `(48 + 42 + 54) / 3 = 48.0` |

Alongside SSE, we will also report **MAE** (mean absolute error): the average gap size in MCM, using `abs()` to drop signs.

=== step === concept
## Benchmarking SES against naive and expanding mean

In the code below, `inflow[-1]` holds the 24 actual values (2002 to 2025) across all three lines. For SES, `hw$fitted[, "xhat"]` already holds those 24 one-step predictions (no `[-25]` slice needed), and `as.numeric()` converts that time series column to a plain vector for subtraction. For the two baselines, `inflow[-25]` drops 2025 so each forecast uses only 2001 to 2024.

For the expanding mean, `cumsum(inflow[-25])` sums past inflows through 2024 and `/ 1:24` divides each running total by the count of years summed so far.

```r
# Compare one-step-ahead errors across 2002 to 2025 (alpha tuned in-sample)
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)
hw <- HoltWinters(ts(inflow, start = 2001), beta = FALSE, gamma = FALSE)
ses_err <- inflow[-1] - as.numeric(hw$fitted[, "xhat"])
exp_err <- inflow[-1] - cumsum(inflow[-25]) / 1:24
naive_err <- inflow[-1] - inflow[-25]

data.frame(
  method = c("SES (tuned)", "Expanding mean", "Naive"),
  sse = round(c(sum(ses_err^2), sum(exp_err^2), sum(naive_err^2)), 1),
  mae = round(c(mean(abs(ses_err)), mean(abs(exp_err)), mean(abs(naive_err))), 2)
)
#>           method   sse  mae
#> 1    SES (tuned) 562.3 3.62
#> 2 Expanding mean 772.3 4.90
#> 3          Naive 791.0 4.79
```

Tuned SES (`alpha = 0.435`) beats both baselines decisively on SSE (`562.3`, down from `772.3` and `791.0`) and on MAE (`3.62` MCM, down from `4.90` and `4.79`).

=== step === concept
## In-sample tuning and checking an untuned guess

Although each SES level update uses only prior years, `hw$fitted` measures **in-sample** one-step-ahead error because the single number `alpha = 0.435` was tuned across all 25 years (unlike the parameter-free naive and expanding-mean baselines).

Run the same 24-year check with our untuned starter guess `alpha = 0.4` fixed up front:

```r
# Score an untuned alpha = 0.4 guess on the same 24 one-step errors
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)
hw04 <- HoltWinters(ts(inflow, start = 2001), alpha = 0.4, beta = FALSE, gamma = FALSE)
err04 <- inflow[-1] - as.numeric(hw04$fitted[, "xhat"])
data.frame(alpha = 0.4, sse = round(sum(err04^2), 1), mae = round(mean(abs(err04)), 2))
#>   alpha   sse  mae
#> 1   0.4 563.5 3.61
```

Untuned `alpha = 0.4` still beats both baselines decisively (`SSE = 563.5`, `MAE = 3.61` vs `772.3 / 4.90` and `791.0 / 4.79`), and its MAE is slightly lower than tuned `alpha = 0.435` (`3.62`) because tuning minimizes SSE, not MAE.

=== step === quiz
## Quick check: why use an expanding mean?

Why is the expanding mean (`cumsum(inflow[-25]) / 1:24`) a fairer benchmark than the full 25-year mean (`50.3` MCM) when scoring 2002 to 2025?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. At each forecast year, the expanding mean averages only past observations available on that date, matching how real forecasts work with zero future lookahead.", "no":"Think about what an analyst actually knows in 2002: the full 25-year mean uses 2003 through 2025 before they have happened."}
- It always produces a lower SSE than Simple Exponential Smoothing.
- It uses only past years available at each forecast date, with zero future lookahead.
- It automatically ignores the first observation (`48` MCM) as an outlier.
::hint Ask which future years are already baked into the full 25-year average when predicting 2002.
::hint A fair benchmark can only see data available before the year it is predicting.

=== step === concept
## Why alpha near 0 stays stuck at 48.0

You might expect `alpha` near `0` to match that expanding mean. Under `l_1 = y_1` initialization, it instead stays frozen on the first observation (`48.0` MCM). Check its 2002 to 2025 score in R:

```r
# Check the error when alpha approaches 0 under l1 = y1
inflow <- c(48, 42, 54, 46, 44, 47, 50, 57, 51, 58, 56, 57, 54, 57, 54, 55, 56, 43, 50, 44, 48, 47, 52, 47, 41)
stuck_err <- inflow[-1] - inflow[1]
round(c(sse = sum(stuck_err^2), mae = mean(abs(stuck_err))), 2)
#> sse mae 
#> 810   5 
```

That frozen forecast scores `SSE = 810.0` and `MAE = 5.00` MCM, worse than both the expanding mean (`772.3 / 4.90`) and naive (`791.0 / 4.79`).

With `alpha` near `0`, SES approaches the long-run average only over a very long history or when started near the mean, because as long as `alpha > 0`, even tiny updates slowly fade out `l_1` and spread weight nearly evenly across thousands of earlier years.

=== step === concept
## Where SES breaks down: steady trend

SES won on reservoir inflow because inflow is level-only. Now watch what breaks when a series has a **strong trend**, using a steadily rising 12-year series (`30, 34, 37, ..., 74`):

```r
# Fit SES to a series with a steady upward trend
rising <- ts(c(30, 34, 37, 41, 46, 49, 53, 58, 61, 65, 69, 74), start = 2014)
hw_rise <- HoltWinters(rising, beta = FALSE, gamma = FALSE)
round(c(alpha = unname(hw_rise$alpha), level = unname(hw_rise$coefficients[1])), 3)
#> alpha level 
#>     1    74 
round(mean(as.numeric(rising)[-1] - as.numeric(hw_rise$fitted[, "xhat"])), 2)
#> [1] 4
round(predict(hw_rise, n.ahead = 3), 1)
#> Time Series:
#> Start = 2026 
#> End = 2028 
#> Frequency = 1 
#>      fit
#> [1,]  74
#> [2,]  74
#> [3,]  74
```

Here `unname()` strips extra label names and `hw_rise$coefficients[1]` reads the final level `a`. The optimizer pushes `alpha` up to `1` (copying the previous year), yet actuals exceed forecasts by an average of `4` units per year (`actual - xhat = +4`), and 2026 to 2028 stay stuck flat at `74`.

=== step === quiz
## Quick check: why SES lags behind a trend

On the rising series (`30, 34, 37, ..., 74`), `HoltWinters(..., beta = FALSE, gamma = FALSE)` pushes `alpha` all the way to `1`, yet still under-predicts by an average of `4` units per year. Why?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Even at alpha = 1, SES only copies last year's level without adding a slope, so every forecast trails a steady climb by one year's rise.", "no":"Remember what SES tracks: even when alpha = 1 copies the latest value, SES has no slope term to project the upward climb forward."}
- Setting alpha = 1 freezes the forecast on the first observation (30).
- SES has no slope term, so even at alpha = 1 it only copies last year's value and trails the climb.
- HoltWinters() automatically subtracts 4 units whenever beta = FALSE.
::hint What does `l_t = alpha * y_t + (1 - alpha) * l_{t-1}` equal when `alpha = 1`?
::hint Does SES include any slope parameter to step upward from `74` into 2026?

=== step === concept
## Where SES breaks down: repeating seasonality

**Repeating seasonality** breaks SES the same way. Take four identical years of quarterly demand (`21, 33, 46, 28`), where `rep(..., 4)` repeats the cycle four times and `frequency = 4` marks quarterly data:

```r
# Fit SES to a repeating quarterly seasonal pattern
qtr <- ts(rep(c(21, 33, 46, 28), 4), frequency = 4)
hw_qtr <- HoltWinters(qtr, beta = FALSE, gamma = FALSE)
round(c(plain_mean = mean(qtr), alpha = unname(hw_qtr$alpha), level = unname(hw_qtr$coefficients[1])), 3)
#> plain_mean      alpha      level 
#>     32.000      0.207     32.480 
round(predict(hw_qtr, n.ahead = 4), 2)
#>    Qtr1  Qtr2  Qtr3  Qtr4
#> 5 32.48 32.48 32.48 32.48
```

SES predicts a flat `32.48` for all four quarters of year 5, missing both the Q1 dip (`21`) and the Q3 peak (`46`). Because SES tracks no seasonal offsets, it flattens the repeating cycle into one horizontal line.

=== step === concept
## Why seasonal SES sits at 32.48 instead of 32.0

Why does that flat forecast sit slightly above the plain average (`32.0`)? Starting 11 units low at `l_1 = 21` creates big early errors, so minimizing SSE pulls `alpha` up to `0.207` to move off `21` quickly.

In SES, the `"level"` column of `hw_qtr$fitted` equals `"xhat"`: each row holds the smoothed level entering that quarter. Using `tail(..., 1)` grabs the final row (entering Q4, right after Q3's `46` peak):

```r
# Trace the level entering Q4 versus the final level after Q4
qtr <- ts(rep(c(21, 33, 46, 28), 4), frequency = 4)
hw_qtr <- HoltWinters(qtr, beta = FALSE, gamma = FALSE)
round(c(q3_level = unname(tail(hw_qtr$fitted[, "level"], 1)), q4_level = unname(hw_qtr$coefficients[1])), 2)
#> q3_level q4_level 
#>    33.65    32.48 
```

With `alpha = 0.207`, recent quarters carry extra weight. Q3's sharp peak (`46`) pushes the level heading into Q4 up to `33.65`. Q4's milder drop (`28`) then pulls the final level `hw_qtr$coefficients[1]` only partly back down to `32.48`, leaving it just above `32.0`.

=== step === quiz
## Check: spotting where SES fits

Select every statement that accurately describes Simple Exponential Smoothing.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Larger alpha raises the weight on recent observations, and a level-only model always outputs a flat multi-step forecast.", "no":"Check both parts: SES has no slope term to tilt future forecasts upward, and HoltWinters() needs beta = FALSE and gamma = FALSE for SES."}
- Raising `alpha` puts more weight on the most recent observations.
- A 5-year SES forecast tilts upward whenever the last two years rose.
- Because SES tracks only a single level, all multi-step forecasts equal that final level.
- Setting `beta = TRUE` fits Simple Exponential Smoothing in `HoltWinters()`.
::hint Ask whether SES has any slope parameter to carry a rise into future years.
::hint Turning `beta` on activates trend smoothing, which is a different model.

=== step === quiz
## Check: ordering the SES workflow

Arrange these four actions in the order you run them on a new time series.

::reorder {"gate":true, "prompt":"Put the SES workflow in logical order from first to last.", "ok":"Great sequence. Check for trend or seasonality first, fit SES with beta and gamma off, verify SSE against simple baselines, and read the flat forecast honestly.", "no":"Start by inspecting the series before fitting anything, and check accuracy against naive and mean baselines before relying on the forecast."}
- Inspect the series to confirm there is no strong trend or seasonal cycle.
- Fit HoltWinters() with beta = FALSE and gamma = FALSE to estimate alpha and the final level.
- Compare one-step SSE against simple benchmarks such as naive and expanding mean.
- Generate multi-step forecasts, remembering every horizon shares the same flat level.
::hint Decide whether a level-only model even belongs on this data before calling `HoltWinters()`.
::hint Verify that the fitted model beats simple baselines before producing the final horizon forecast.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Section 8.1: Simple exponential smoothing](https://otexts.com/fpp3/ses.html).
- R Core Team. [R stats package manual: HoltWinters](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/HoltWinters.html).
- NIST/SEMATECH. [e-Handbook of Statistical Methods: Single Exponential Smoothing](https://www.itl.nist.gov/div898/handbook/pmc/section4/pmc431.htm).

=== step === complete
## You built Simple Exponential Smoothing

You started from two extreme forecasts for reservoir inflow, built the level equation `l_t = alpha * y_t + (1 - alpha) * l_{t-1}` in a plain base R `for` loop, and verified how its weights decay geometrically and sum to 1.

You also tuned `alpha` by minimizing SSE, fit the same model with `HoltWinters(inflow, beta = FALSE, gamma = FALSE)`, beat both naive and expanding-mean baselines, and saw why every future horizon stays flat. When a series climbs or falls, the next lesson extends this level equation with Holt's linear trend and damped trend, and Lesson 3 adds seasonality.
