---
title: "Additive and Nonparametric Models Lesson 2: Generalized Additive Models (GAMs)"
description: "Fit and read Generalized Additive Models in R with mgcv::gam(), verify additive partial effects, interpret edf in summary(), and switch family for counts."
catalog_blurb: "Fit, interpret, and extend additive smooth models with linear terms."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.100.2"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "2"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: "Smoothing-Without-Smoothing-Away-the-Signal"
course_next: "Choosing-How-Wiggly-Is-Too-Wiggly"
target_minutes: "13"
webr: true
mathjax: false
keywords: "generalized additive models, GAM, mgcv, gam function, smooth terms, edf, REML, partial effects, Poisson GAM, additive modeling"
---

=== step === cover
## Generalized Additive Models (GAMs)

<img src="www/lesson-scenes/Generalized-Additive-Models-One-Smooth-at-a-Time.webp" alt="A tall curved glass botanical conservatory enclosing a bell-shaped emerald fern hedge sliced horizontally by a flat wooden plank bridge that misses both low sides and cuts through the peak" class="lesson-scene-img">

At Fernwood Botanical Garden, Maya plans daily gate staffing using outdoor temperature, sunshine hours, and whether a day falls on a weekend. Her standard straight-line model ignores temperature completely and predicts nearly the same crowd on a chilly morning, a mild afternoon, and a scorching heatwave.

Gate counters tell a different story. Mild days pack the paths, while freezing cold and extreme heat both push attendance sharply down.

Maya wants a model that bends cleanly to match temperature, yet still breaks every forecast into clear, one-factor-at-a-time adjustments she can share with her team.

How can a model curve where the data curve while still adding up one predictor at a time?

=== step === concept
## Why a Straight Line Goes Blind

Before fitting any model, plot the data. The interactive chart below shows 15 simulated weekday snapshots from Fernwood across temperatures from 6.7 C to 33.1 C.

Switch between **point** and **bar** views, or press **Run this chart** to draw the plot with R. Watch how attendance rises smoothly through the teens, peaks around 18 C to 22 C, and falls right back down past 30 C.

::widget chart-plotter {"data":[{"x":6.7,"y":257},{"x":8.6,"y":209},{"x":10.5,"y":327},{"x":12.4,"y":324},{"x":14.2,"y":405},{"x":16.1,"y":404},{"x":18.0,"y":440},{"x":19.9,"y":397},{"x":21.8,"y":438},{"x":23.6,"y":408},{"x":25.5,"y":346},{"x":27.4,"y":296},{"x":29.3,"y":365},{"x":31.2,"y":233},{"x":33.1,"y":156}],"geoms":["point","bar"],"x":"temp_c","y":"visitors","code":{"point":"ggplot(garden_sample, aes(temp_c, visitors)) +\n  geom_point(size = 3, color = \"#1f7a55\") +\n  labs(x = \"Temperature (C)\", y = \"Daily visitors\")","bar":"ggplot(garden_sample, aes(factor(temp_c), visitors)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Temperature (C)\", y = \"Daily visitors\")"}}

The straight-line correlation printed on the point chart is only **r = -0.12**. Because the upward left slope and downward right slope cancel each other out, a straight line goes nearly flat right across the middle.

=== step === quiz
## Quick Check: What a Straight Line Misses

Across all 120 days at Fernwood, cold days (6 C to 10 C) average **272** visitors, mild days (18 C to 22 C) average **421**, and hot days (30 C to 34 C) average **278**. Yet the correlation between temperature and visitors is only **r = -0.011**.

Why is that correlation so close to zero?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Rising attendance from cold to mild cancels falling attendance from mild to hot, so a single straight slope flattens out near zero.", "no":"Look at the three averages: 272 up to 421 and back down to 278. Correlation only measures a single straight-line tilt."}
- Temperature has no real effect on daily garden visitors.
- The upward climb on the left cancels the downward drop on the right in a straight line.
- Weekends must have erased every temperature reading in the table.
::hint Ask what happens when you fit one tilted ruler over a symmetric arch.

=== step === concept
## Splitting One Prediction Into Pieces

In Lesson 1, you smoothed one predictor at a time with `loess()` and `smooth.spline()`. Now Maya needs to handle temperature, sunshine, and weekends together in one model.

Picture Day 61 at Fernwood: **20.1 C**, **9.2 hours of sun**, and a **weekday**. Instead of hiding everything inside a black box, build the forecast from four simple pieces added together:

<img src="www/lesson-diagrams/Generalized-Additive-Models-One-Smooth-at-a-Time/additive-parts.svg" alt="Four cards adding up to Day 61 predicted visitors: 337.3 baseline plus 76.0 from curved s(temp_c) plus 45.0 from straight s(sun_hours) plus 0.0 for weekday equals 458.3 visitors" class="lesson-diagram">

Here `s(x)` marks a flexible smooth term that bends only when the data curve (so `s(sun_hours)` stays straight), and these Day 61 numbers come from the GAM we fit two slides ahead.

That structure is an **additive model**: a baseline intercept plus one separate contribution per predictor. When the model lets predictors bend using smooth curves and also supports non-normal outcomes like counts or yes/no events, it is called a **Generalized Additive Model (GAM)**.

Each curve is centered around zero, so positive values mean more visitors than average for that predictor and negative values mean fewer.

=== step === quiz
## Quick Check: Building an Additive Sum

Complete the sentence describing how a GAM builds a prediction.

::fill-blank {"gate":true, "prompt":"An ___ model sums separate ___ curves and ordinary linear terms on top of a baseline, so you can read ___ predictor on its own.", "blanks":["additive","smooth","each"], "bank":["additive","smooth","each","multiplicative","flat","every pair"], "ok":"Nice work. Adding one smooth curve or linear term per variable keeps each effect easy to inspect separately.", "no":"Think back to the four cards on the previous slide: baseline plus one curve or linear shift per variable."}
::hint Check whether the cards were added or multiplied together.

=== step === concept
## Fitting Your First GAM in R

R ships with the `mgcv` package for fitting GAMs via `gam()`. Wrap any predictor you want to allow to bend inside `s()`, and leave plain yes/no flags like `weekend` as ordinary linear terms.

Passing `method = "REML"` tells `mgcv` to choose each curve's smoothness automatically from the data, without hand-tuning. The code below simulates 120 Fernwood days in R so you can compare both models.

```r
# Compare a straight-line lm() with a GAM on 120 simulated days at Fernwood
library(mgcv)
set.seed(1)
temp_c <- round(seq(6, 34, length.out = 120), 1)
sun_hours <- round(runif(120, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = 120)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(120, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)
m_lm <- lm(visitors ~ temp_c + sun_hours + weekend, data = garden)
g <- gam(visitors ~ s(temp_c) + s(sun_hours) + weekend, data = garden, method = "REML")
check_days <- data.frame(temp_c = c(8, 20, 32), sun_hours = 6, weekend = 0)
round(predict(m_lm, check_days), 1)
#>     1     2     3
#> 342.5 342.2 341.8
round(predict(g, check_days), 1)
#>     1     2     3
#> 254.4 418.3 262.3
round(c(lm_r2 = summary(m_lm)$adj.r.squared, gam_r2 = summary(g)$r.sq), 3)
#>  lm_r2 gam_r2
#>  0.317  0.937
round(c(lm_rmse = sqrt(mean(residuals(m_lm)^2)), gam_rmse = sqrt(mean(residuals(g)^2))), 1)
#>  lm_rmse gam_rmse
#>     67.1     19.9
```

Look at those three weekday forecasts with 6 hours of sun at 8 C, 20 C, and 32 C: `lm()` predicts a flat **342.5**, **342.2**, and **341.8** visitors. The GAM tracks the arch cleanly: **254.4**, **418.3**, and **262.3**.

Model accuracy jumps accordingly. Adjusted R-squared rises from **0.317** to **0.937**, and average error (RMSE) drops from **67.1** visitors to **19.9**, less than one-third as large.

=== step === concept
## Checking the Additive Pieces Directly

How can you verify that `gam()` really adds one predictor at a time? Call `predict(g, type = "terms")` to pull out each predictor's separate contribution (its **partial effect**) for every row, then add the intercept `coef(g)[1]`.

Let's inspect three representative simulated days from Fernwood: Day 1 (cold weekday, 6.0 C, 3.4 sun hrs), Day 61 (mild weekday, 20.1 C, 9.2 sun hrs), and Day 119 (hot weekend, 33.8 C, 5.0 sun hrs).

```r
# Verify that intercept + partial effects sum exactly to fitted(g)
library(mgcv)
set.seed(1)
temp_c <- round(seq(6, 34, length.out = 120), 1)
sun_hours <- round(runif(120, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = 120)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(120, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)
g <- gam(visitors ~ s(temp_c) + s(sun_hours) + weekend, data = garden, method = "REML")
terms <- predict(g, type = "terms")
b0 <- coef(g)[1]
round(b0, 2)
#> (Intercept)
#>      337.35
round(terms[c(1, 61, 119), ], 2)
#>     weekend s(temp_c) s(sun_hours)
#> 1      0.00   -132.94       -27.90
#> 61     0.00     75.96        45.04
#> 119   84.84   -120.65        -7.77
round(rbind(sum = b0 + rowSums(terms[c(1, 61, 119), ]), fitted = fitted(g)[c(1, 61, 119)]), 2)
#>             1     61    119
#> sum    176.52 458.34 293.76
#> fitted 176.52 458.34 293.76
max(abs((b0 + rowSums(terms)) - fitted(g)))
#> [1] 4.609433e-10
```

Read row 61 straight across: **337.35 + 0.00 + 75.96 + 45.04 = 458.34** (the hundredth-place difference is display rounding of printed values). Row 1 drops to **176.52**, and row 119 adds **84.84** for the weekend to reach **293.76**.

Across all 120 rows, the largest gap between the sum of parts and `fitted(g)` is **4.6e-10**, pure floating-point rounding. Nothing is hidden between the terms.

=== step === quiz
## Predict: Reading One Row of Terms

On Day 61, `b0` is **337.3**, `s_temp` is **76.0**, and `s_sun` is **45.0**. Suppose Day 61 had fallen on a weekend instead of a weekday, so `wknd` becomes **84.8**.

What does the additive sum print?

::predict {"correct":2, "gate":true, "code":"b0 <- 337.3; s_temp <- 76.0; s_sun <- 45.0; wknd <- 84.8; b0 + s_temp + s_sun + wknd", "ok":"Spot on. The weekend shift adds directly on top of the weekday total of 458.3, giving 543.1 visitors.", "no":"Start from the weekday forecast of 458.3 (337.3 + 76.0 + 45.0) and add the weekend shift of 84.8."}
- 458.3
- 543.1
- 373.5
::hint Add 84.8 to Day 61's weekday prediction of 458.3.

=== step === tryit
## Try It: Fit a Mixed Smooth-and-Linear GAM

Here we practice a mixed smooth-and-linear formula with `sun_hours` left linear. On the next slide, `summary(g)` will show why sunshine does not need a curve.

Replace `____` to fit `g_mix` predicting `visitors` from a smooth term on `temp_c` plus ordinary linear terms for `sun_hours` and `weekend`, keeping `data = garden` and `method = "REML"`.

The final line prints Day 61's three additive pieces so you can inspect them right away.

```r
# Fit a GAM with a smooth temp_c and linear sun_hours and weekend
library(mgcv)
set.seed(1)
n <- 120
temp_c <- round(seq(6, 34, length.out = n), 1)
sun_hours <- round(runif(n, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = n)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(n, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)

g_mix <- gam(____, data = garden, method = "REML")
round(predict(g_mix, type = "terms")[61, ], 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(g_mix)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_mix[ \\t]*(?:<-|=)[ \\t]*(?:mgcv::)?gam\\s*[(]\\s*(?:formula\\s*=\\s*)?visitors\\s*~\\s*(?:(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]\\s*\\+\\s*sun_hours\\s*\\+\\s*weekend|(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]\\s*\\+\\s*weekend\\s*\\+\\s*sun_hours|sun_hours\\s*\\+\\s*(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]\\s*\\+\\s*weekend|weekend\\s*\\+\\s*(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]\\s*\\+\\s*sun_hours|sun_hours\\s*\\+\\s*weekend\\s*\\+\\s*(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]|weekend\\s*\\+\\s*sun_hours\\s*\\+\\s*(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)])\\s*,\\s*(?:data[ \\t]*=[ \\t]*garden\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)|method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)\\s*,\\s*data[ \\t]*=[ \\t]*garden)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Only temp_c is wrapped in s(), while sun_hours and weekend stay linear inside the same gam() call. Notice the sun_hours term differs from 45.04 earlier because a linear term is uncentered (explained a few slides ahead).", "no":"Put visitors on the left of the tilde, wrap only temp_c inside s(), and keep sun_hours and weekend bare on the right with data = garden and method = \"REML\"."}
::hint Use the formula pattern visitors ~ s(temp_c) + linear1 + linear2.
::hint Keep sun_hours and weekend outside s() so they are estimated as plain linear terms.
::solution
```r
# Fit a GAM with a smooth temp_c and linear sun_hours and weekend
library(mgcv)
set.seed(1)
n <- 120
temp_c <- round(seq(6, 34, length.out = n), 1)
sun_hours <- round(runif(n, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = n)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(n, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)

g_mix <- gam(visitors ~ s(temp_c) + sun_hours + weekend, data = garden, method = "REML")
round(predict(g_mix, type = "terms")[61, ], 2)
```

=== step === concept
## Reading summary(g): Two Tables

Why did we keep `sun_hours` linear in that exercise? To find out from the data itself, run `summary(g)` on the model where both `temp_c` and `sun_hours` had smooth terms.

```r
# Print the full summary for the two-smooth GAM
library(mgcv)
set.seed(1)
n <- 120
temp_c <- round(seq(6, 34, length.out = n), 1)
sun_hours <- round(runif(n, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = n)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(n, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)
g <- gam(visitors ~ s(temp_c) + s(sun_hours) + weekend, data = garden, method = "REML")

summary(g)
#>
#> Family: gaussian
#> Link function: identity
#>
#> Formula:
#> visitors ~ s(temp_c) + s(sun_hours) + weekend
#>
#> Parametric coefficients:
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  337.347      2.178  154.90   <2e-16 ***
#> weekend       84.845      4.357   19.47   <2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#>
#> Approximate significance of smooth terms:
#>                edf Ref.df     F p-value
#> s(temp_c)    6.158  7.311 157.2  <2e-16 ***
#> s(sun_hours) 1.001  1.001 256.8  <2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#>
#> R-sq.(adj) =  0.937   Deviance explained = 94.2%
#> -REML = 532.08  Scale est. = 426.78    n = 120
```

`summary(g)` prints two tables because linear terms and smooth curves need different summaries:

- **Parametric coefficients** read just like `lm()`: the weekday average baseline is **337.35** visitors (SE **2.18**), and weekends add **84.845** visitors (SE **4.36**, `t = 19.47`, `p < 2e-16`).
- **Smooth terms** report `edf` (effective degrees of freedom, measuring curve complexity), `Ref.df` (reference degrees of freedom for the test), `F` (test statistic), and an approximate `p-value` testing whether the whole curve is flat at zero.

In that smooth table, `s(temp_c)` lands at `edf = 6.158` (`F = 157.2`), showing a strong bend, whereas `s(sun_hours)` collapses to `edf = 1.001` (`F = 256.8`). That is why we kept `sun_hours` linear in the previous exercise: sunshine has a strong effect, just a straight one.

=== step === concept
## Reading summary(g): Overall Fit Metrics

Below the two tables, `summary(g)` prints `Family: gaussian` and `Link function: identity` (meaning errors are modeled on the raw visitor scale), followed by five fit numbers on the bottom footer:

- **R-sq.(adj) = 0.937:** proportion of variance explained, adjusted for model complexity.
- **Deviance explained = 94.2%:** the GAM equivalent of raw R-squared across Gaussian, count, and binary models.
- **Scale est. = 426.78:** estimated residual variance (`sqrt(426.78) = 20.7`, right near the **19.9** RMSE from our first GAM fit).
- **-REML = 532.08:** the internal smoothness-selection score `mgcv` minimized when tuning the curves.
- **n = 120:** total Fernwood days included in the fit.

=== step === concept
## What edf Tells You About Curvature

Focus on that first column in the smooth table: **effective degrees of freedom** (`edf`). It tells you how bendy each smooth curve turned out to be after `gam()` adjusted it to the data.

- An `edf` near **1.0** means the smooth collapsed to a straight line.
- An `edf` meaningfully above **1.0** means the predictor genuinely curves.

<img src="www/lesson-diagrams/Generalized-Additive-Models-One-Smooth-at-a-Time/edf-spectrum.svg" alt="Three side-by-side curves comparing edf values: edf 1.0 is a straight diagonal line for s(sun_hours), edf 3.9 is a moderate bend, and edf 6.2 is a strong inverted-U arch for s(temp_c)" class="lesson-diagram">

Look back at Fernwood's summary: `s(sun_hours)` landed at **edf = 1.001** (`F = 256.8`, `p < 2e-16`). It strongly affects attendance, yet its curve straightened out completely. Meanwhile, `s(temp_c)` used **edf = 6.158** (`F = 157.2`, `p < 2e-16`), confirming a real inverted-U bend.

Notice the subtle trap: a tiny `p-value` on a smooth term only proves the curve is *not flat*. It does not prove the curve *bends*: `edf` is what tells you linear versus curved.

=== step === quiz
## Check: Match Each Output Piece to Its Meaning

Match each item from `summary(g)` to what it tells Maya about Fernwood's visitors.

::match {"gate":true, "prompt":"Match each term on the left to the correct meaning on the right.", "pairs":[["edf near 1.0","Smooth collapsed to a straight line"],["edf around 6.2","Strong curved pattern across the range"],["Parametric coefficient","Single constant shift or slope, like weekend"],["Small smooth p-value","Evidence the term is not flat at zero"]], "ok":"All four matched cleanly. Remember that p-value tests flatness, while edf tells you whether the effect bends.", "no":"Keep edf tied to curve shape (1 means straight, larger means bendy), and keep p-value tied to whether the effect differs from zero."}
::hint Recall that s(sun_hours) had edf = 1.001 and a tiny p-value at the same time.

=== step === quiz
## Slider Check: Estimate a Linear Smooth's edf

Suppose a new predictor, `parking_passes`, increases daily visitors by a perfectly steady straight-line amount with no bending at all. You still wrap it in `s(parking_passes)` inside `gam(..., method = "REML")`.

Slide to the `edf` you expect `summary(g)` to print for `s(parking_passes)`.

::slider-guess {"gate":true, "min":1.0, "max":8.0, "step":0.1, "start":4.0, "answer":1.0, "tol":0.3, "label":"Expected edf for a straight-line effect", "unit":"", "ok":"Right on target. When the relationship is strictly linear, REML shrinks the smooth down to edf near 1.0.", "no":"Think back to s(sun_hours): it had a huge linear effect, yet its edf landed right at 1.001."}
::hint Recall s(sun_hours) had a strong straight-line effect and landed at edf = 1.001.

=== step === concept
## Keeping Only What Needs a Curve

Once `summary(g)` showed `s(sun_hours)` at **edf = 1.001**, we can swap it for plain linear `sun_hours` and get a single plain-English slope for Maya's report without losing accuracy.

```r
# Replace the straight smooth s(sun_hours) with a plain linear term
library(mgcv)
set.seed(1)
n <- 120
temp_c <- round(seq(6, 34, length.out = n), 1)
sun_hours <- round(runif(n, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = n)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(n, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)

g_mix <- gam(visitors ~ s(temp_c) + sun_hours + weekend, data = garden, method = "REML")
summary(g_mix)
#>
#> Family: gaussian
#> Link function: identity
#>
#> Formula:
#> visitors ~ s(temp_c) + sun_hours + weekend
#>
#> Parametric coefficients:
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept) 266.6976     4.9397   53.99   <2e-16 ***
#> sun_hours    12.5748     0.7841   16.04   <2e-16 ***
#> weekend      84.8446     4.3574   19.47   <2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#>
#> Approximate significance of smooth terms:
#>             edf Ref.df     F p-value
#> s(temp_c) 6.158  7.311 157.2  <2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#>
#> R-sq.(adj) =  0.937   Deviance explained = 94.2%
#> -REML = 532.96  Scale est. = 426.78    n = 120
round(mean(garden$sun_hours), 2)
#> [1] 5.62
```

Every fit metric is unchanged: `s(temp_c)` stays at **edf = 6.158**, `weekend` stays at **84.84**, `R-sq.(adj)` stays at **0.937**, and `Deviance explained` stays at **94.2%** (`Scale est. = 426.78`).

Now Maya gets a crisp number for sunshine: each extra hour adds **12.57** visitors (SE **0.78**, `t = 16.04`, `p < 2e-16`).

The intercept moved from **337.35** down to **266.70** only because a linear term sets `sun_hours = 0` as the reference instead of centering around the mean of **5.62** hours (`337.35 - 12.57 * 5.62` is roughly **266.7**).

=== step === concept
## Seeing Partial Effects With plot(g)

Numbers are great, and `mgcv` also plots every smooth curve directly with one line. Press Run to draw both partial effects from the two-smooth model `g` so you can see the curved arch and straight diagonal side by side.

```r
# Plot each smooth partial effect with shaded uncertainty bands
library(mgcv)
set.seed(1)
n <- 120
temp_c <- round(seq(6, 34, length.out = n), 1)
sun_hours <- round(runif(n, 1, 10), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = n)
visitors <- round(340 - 1.15 * (temp_c - 20)^2 + 13 * sun_hours + 85 * weekend + rnorm(n, 0, 22))
garden <- data.frame(temp_c, sun_hours, weekend, visitors)
g <- gam(visitors ~ s(temp_c) + s(sun_hours) + weekend, data = garden, method = "REML")

plot(g, pages = 1, shade = TRUE)
```

Setting `pages = 1` puts both panels on one screen, and `shade = TRUE` fills the uncertainty band (roughly 95% pointwise confidence interval) around each curve. The tiny ticks along the bottom edge (called a rug) mark where real days occurred.

Notice two details on the y-axis labels: each curve is centered around zero, and the parenthetical number matches `edf` (about **6.16** for `s(temp_c)` and **1** for `s(sun_hours)`). One glance confirms `s(temp_c)` arches sharply while `s(sun_hours)` draws a straight diagonal.

=== step === quiz
## Multi-Select: Choosing Parametric vs Smooth

Select every statement that is **true** when modeling Fernwood's visitors with `gam()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. A smooth with edf near 1 simplifies cleanly to a linear term, and lm() can miss a strong symmetric arch.", "no":"Remember: 0/1 flags only have two values so they cannot curve, and mixing s() with linear terms keeps each term flexible on its own."}
- A smooth predictor with edf = 1.001 can usually be simplified to an ordinary linear term.
- You should wrap a 0/1 indicator like weekend inside s(weekend) so it can bend smoothly.
- A straight-line lm() with temp_c can miss a strong inverted-U relationship in the data.
- Adding a linear weekend term beside s(temp_c) forces temperature to become a straight line.
::hint Ask which predictor actually has enough distinct values to curve, and whether additive terms force each other to be straight.

=== step === concept
## Beyond Normal Outcomes: Sparse Tour Counts

So far, daily visitors sat safely between **156** and **528**, far from zero, so the default Gaussian family worked cleanly. Now Maya faces a second question at the same garden: predicting daily **private orchid-house tours** (`tours`), a small count ranging from **0** to **11** with **40** zero-tour days.

<img src="www/lesson-diagrams/Generalized-Additive-Models-One-Smooth-at-a-Time/poisson-zero-floor.webp" alt="A flat wooden garden deck with a symmetrical bed of white and emerald orchids on top; an amber curve plunges through the deck at both ends while an emerald curve levels out strictly above it" data-caption="For sparse counts, a Gaussian curve (amber) dips below zero, while a Poisson curve (emerald) stays strictly above zero." class="lesson-intuition-img">

Watch what happens when you fit a default Gaussian GAM versus switching to `family = poisson`, using `sum(tours == 0)` and `sum(fitted(g_gau) < 0)` (where `TRUE` counts as 1) to count zeros and negatives.

```r
# Compare Gaussian vs Poisson GAMs on sparse tour counts
library(mgcv)
set.seed(1)
temp_c <- round(seq(6, 34, length.out = 120), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = 120)
tours <- rpois(120, lambda = exp(1.6 - 0.025 * (temp_c - 20)^2 + 0.7 * weekend))
garden <- data.frame(temp_c, weekend, tours)

c(min = min(tours), max = max(tours), zeros = sum(tours == 0))
#>   min   max zeros
#>     0    11    40
g_gau <- gam(tours ~ s(temp_c) + weekend, data = garden, method = "REML")
g_poi <- gam(tours ~ s(temp_c) + weekend, data = garden, family = poisson, method = "REML")

round(c(gau_min = min(fitted(g_gau)), poi_min = min(fitted(g_poi)), poi_wknd = unname(coef(g_poi)["weekend"])), 2)
#>  gau_min  poi_min poi_wknd
#>    -0.56     0.07     0.60
c(gau_neg = sum(fitted(g_gau) < 0), poi_neg = sum(fitted(g_poi) < 0))
#> gau_neg poi_neg
#>      20       0
```

A Gaussian GAM dips to **-0.56** tours on the hottest day (and **-0.53** on the coldest), producing **20** impossible negative forecasts out of 120 days (10 on cold days, 10 on hot days).

Adding `family = poisson` fixes the scale immediately: the lowest predicted count is **0.07**, with **0** negative forecasts and a fitted weekend log-scale coefficient (`poi_wknd`) of **0.60**.

=== step === concept
## What family = Changes Under the Hood

That `family =` argument is the **Generalized** part of Generalized Additive Models. Just like `glm()`, it keeps the additive sum intact while matching the prediction scale to your outcome:

| Outcome type | `family =` | Where terms add up | Guarantee |
|---|---|---|---|
| Continuous (well away from 0, like daily visitors) | `gaussian` (default) | Directly on the response scale | Real-valued predictions |
| Small counts (`0, 1, 2, ...`, like orchid tours) | `poisson` | On the log scale | Strictly positive expected counts |
| Binary yes/no (`0` or `1`, like timed entry sold out) | `binomial` | On the log-odds scale | Probabilities between `0` and `1` |

When you use `family = poisson` or `family = binomial`, remember the scale shift: the intercept plus `predict(g, type = "terms")` add up on the **log** (or **log-odds**) scale, whereas `fitted(g)` and `predict(g, type = "response")` automatically convert back to counts or probabilities.

For example, in our Poisson tour model, the `weekend` parametric estimate is **0.60** on the log scale (the fitted estimate of the simulated **0.7** shift), so `exp(0.60) = 1.82`: weekends draw about **82% more** expected tour bookings than weekdays at the same temperature.

=== step === quiz
## Quick Check: Matching Outcome to Family

Maya also tracks a daily yes/no flag called `sold_out` (`1` if timed-entry tickets sold out, `0` otherwise). Which argument should she pass to `gam(sold_out ~ s(temp_c) + weekend, ...)` so predictions stay valid probabilities between 0 and 1?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"That is right. family = binomial uses the log-odds scale so fitted probabilities always stay strictly between 0 and 1.", "no":"Think about the table on the previous slide: gaussian allows negatives and numbers above 1, and poisson handles unbounded counts."}
- Leave the default gaussian family in place.
- family = poisson
- family = binomial
- method = "REML"
::hint Binary 0/1 outcomes use the same family as logistic regression in glm().

=== step === tryit
## Try It: Fit a Poisson GAM for Tour Counts

Fill in both `____` blanks so `g_poi` uses the right distribution family for sparse `tours` counts and the last line prints the smallest fitted tour count on the count scale.

```r
# Fit a Poisson GAM for tours and check the smallest fitted count
library(mgcv)
set.seed(1)
temp_c <- round(seq(6, 34, length.out = 120), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = 120)
tours <- rpois(120, lambda = exp(1.6 - 0.025 * (temp_c - 20)^2 + 0.7 * weekend))
garden <- data.frame(temp_c, weekend, tours)

g_poi <- gam(tours ~ s(temp_c) + weekend, data = garden, ____, method = "REML")
round(min(____), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(g_poi)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_poi[ \\t]*(?:<-|=)[ \\t]*(?:mgcv::)?gam\\s*[(]\\s*(?:formula\\s*=\\s*)?tours\\s*~\\s*(?:(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)]\\s*\\+\\s*weekend|weekend\\s*\\+\\s*(?:mgcv::)?s[ \\t]*[(][ \\t]*temp_c[ \\t]*[)])\\s*,\\s*(?:data[ \\t]*=[ \\t]*garden\\s*,\\s*family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)|data[ \\t]*=[ \\t]*garden\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)\\s*,\\s*family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))|family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))\\s*,\\s*data[ \\t]*=[ \\t]*garden\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)|family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)\\s*,\\s*data[ \\t]*=[ \\t]*garden|method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)\\s*,\\s*data[ \\t]*=[ \\t]*garden\\s*,\\s*family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))|method[ \\t]*=[ \\t]*(?:\"REML\"|\\x27REML\\x27)\\s*,\\s*family[ \\t]*=[ \\t]*(?:(?:stats::)?poisson(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*)?(?:\"log\"|\\x27log\\x27)[ \\t]*[)]|[ \\t]*[(][ \\t]*[)])?|(?:\"poisson\"|\\x27poisson\\x27))\\s*,\\s*data[ \\t]*=[ \\t]*garden)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?min[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*g_poi[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?g_poi[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"response\"|\\x27response\\x27)[ \\t]*[)]|g_poi\\$fitted(?:\\.values)?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*[ \\t]*[)]|(?:base::)?min[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*g_poi[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?g_poi[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"response\"|\\x27response\\x27)[ \\t]*[)]|g_poi\\$fitted(?:\\.values)?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?min[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*g_poi[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?g_poi[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"response\"|\\x27response\\x27)[ \\t]*[)]|g_poi\\$fitted(?:\\.values)?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*[ \\t]*[)]|(?:base::)?min[ \\t]*[(][ \\t]*(?:(?:stats::)?fitted(?:\\.values)?[ \\t]*[(][ \\t]*g_poi[ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?g_poi[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"response\"|\\x27response\\x27)[ \\t]*[)]|g_poi\\$fitted(?:\\.values)?)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice. family = poisson keeps every fitted tour count positive, and fitted(g_poi) returns predictions on the count scale (0.07).","no":"Pass family = poisson in gam(), and inside min() extract expected counts with fitted(g_poi) or predict(g_poi, type = \"response\")."}
::hint Use family = poisson for the first blank so predictions stay positive.
::hint Remember that bare predict(g_poi) stays on the log scale; use fitted(g_poi) or add type = "response".
::solution
```r
# Fit a Poisson GAM for tours and check the smallest fitted count
library(mgcv)
set.seed(1)
temp_c <- round(seq(6, 34, length.out = 120), 1)
weekend <- rep(c(0, 0, 1, 0), length.out = 120)
tours <- rpois(120, lambda = exp(1.6 - 0.025 * (temp_c - 20)^2 + 0.7 * weekend))
garden <- data.frame(temp_c, weekend, tours)

g_poi <- gam(tours ~ s(temp_c) + weekend, data = garden, family = poisson, method = "REML")
round(min(fitted(g_poi)), 2)
```

=== step === concept
## Limits of Simple Additive Smooths

A basic additive GAM (`s(x1) + s(x2)`) gives you curves without sacrificing clarity, yet it helps to know three clear boundaries before relying on it:

<img src="www/lesson-diagrams/Generalized-Additive-Models-One-Smooth-at-a-Time/additive-parallel-shift.webp" alt="A curved emerald conservatory arch with small corner ferns, an identical amber arch lifted straight above it, and five vertical wooden posts linking them" data-caption="An additive shift lifts the whole curve (emerald to amber) by a constant height everywhere without changing its shape." class="lesson-intuition-img">

- **Shared curve shape:** Adding `s(temp_c) + weekend` shifts the whole temperature arch up on weekends without changing its shape. If two predictors genuinely bend differently together, you need an interaction smooth (beyond a single-smooth-per-variable model).
- **Extrapolation stays risky:** Outside the observed range (such as below 6 C or above 34 C at Fernwood), smooth curves have little data anchoring them and uncertainty bands widen fast.
- **Smoothness checks come next:** Today you trusted `method = "REML"` with default settings. Checking how wiggly a smooth can get and diagnosing whether it had enough flexibility come next.

=== step === quiz
## Reorder: The GAM Modeling Workflow

Drag these four steps into the order you follow when building a GAM from raw data to final takeaways.

::reorder {"gate":true, "prompt":"Arrange the GAM workflow from first step to last step.", "ok":"Clean workflow. Plot first, fit with matching family and smooths, check edf and p-values in summary(), then simplify and interpret.", "no":"Start by inspecting the raw data visually before calling gam(), and save simplification and interpretation for after reading summary(g)."}
- Plot each numeric predictor against the outcome to look for curves.
- Fit gam() with s() on continuous predictors, linear flags, and the matching family.
- Read summary(g) to compare edf near 1 against edf well above 1.
- Simplify straight smooths if helpful, then inspect partial effects and predictions.
::hint Always visualize the pattern before fitting a model, and inspect summary(g) before simplifying terms.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Wood, S. N., [mgcv: Mixed GAM Computation Vehicle with Automatic Smoothness Estimation (CRAN reference manual)](https://cran.r-project.org/web/packages/mgcv/mgcv.pdf)
- R documentation, [mgcv::gam function documentation](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/gam.html)
- R documentation, [mgcv::summary.gam function documentation](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/summary.gam.html)
- Ross, N., [Generalized Additive Models in R interactive course](https://noamross.github.io/gams-in-r-course/)

=== step === complete
## Lesson Complete

You can now fit a Generalized Additive Model with `library(mgcv)` and `gam(..., method = "REML")`, combining flexible smooth terms `s(x)` with plain linear predictors in one joint model.

You also verified directly that the intercept plus `predict(g, type = "terms")` add straight up to every fitted value (on the response scale for Gaussian, and the log or log-odds scale for Poisson or binomial).

From `summary(g)` and `plot(g, pages = 1, shade = TRUE)`, you can separate parametric shifts from smooth curves, read `edf` to distinguish a straight line (`edf` near `1`) from real curvature, and switch `family = poisson` or `family = binomial` whenever counts or binary outcomes require it.
