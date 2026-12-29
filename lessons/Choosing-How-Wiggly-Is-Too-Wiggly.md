---
title: "Additive and Nonparametric Models Lesson 3: Smoothing Penalties and Overfitting in GAMs"
description: "Learn how smoothing penalties balance fit error against roughness in mgcv GAMs, why REML beats GCV.Cp on noisy samples, and how k.check() verifies basis dimension k."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.100.3"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "3"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: "Generalized-Additive-Models-One-Smooth-at-a-Time"
course_next: "Estimating-a-Density-Without-Assuming-One"
webr: true
mathjax: false
target_minutes: "13"
keywords: "GAM smoothing parameter, mgcv penalty lambda, REML vs GCV, basis dimension k, k.check diagnostics, effective degrees of freedom"
catalog_blurb: "Control smooth curve wiggliness using penalties, REML selection, and basis checks."
---

=== step === cover
## Smoothing Penalties and Overfitting in GAMs

<img src="www/lesson-scenes/Choosing-How-Wiggly-Is-Too-Wiggly.webp" alt="Compact municipal water tower with a round cutaway window showing scattered pressure dots, a smooth emerald wave gliding through them, a rigid flat tan bar above the peaks, and a jagged amber zigzag line spiking across the dots" class="lesson-scene-img">

You forecast pump pressure across the day (in psi) for a small town's water tower. Real demand rises sharply during the morning rush, dips at midday, bumps again around dinner, and drops overnight, while brief valve chatter adds random noise to every reading.

When you fit a flexible curve to one day of readings, dialing its bendiness down gives a stiff straight line that misses both daily peaks. Dialing its bendiness up makes the line zigzag wildly to chase valve chatter, so it predicts the next day poorly.

How stiff is too stiff, how wiggly is too wiggly, and how do we let the data pick the balance automatically?

=== step === concept
## Three Ways to Fit One Day of Pump Pressure

To see that tension on real numbers, we log 36 pump-pressure readings across a 24-hour day (one reading every 40 minutes) and keep a second day of 36 readings aside to test predictions. Notice the two clear daily surges: a strong morning peak near hour 9 and a smaller evening bump near hour 18.

<img src="www/lesson-diagrams/Choosing-How-Wiggly-Is-Too-Wiggly/three-penalties.svg" alt="Three side-by-side plots of the same 36 water-tower pump pressure readings: too stiff straight line with edf 1.00 and test RMSE 4.13, balanced smooth wave with edf 8.14 and test RMSE 2.41, and too wiggly curve with edf 16.97 and test RMSE 2.68" class="lesson-diagram">

- **Too stiff (left):** ignores both daily surges, leaving `edf = 1.00` (a straight line) and high error on the next day (`test RMSE = 4.13` psi).
- **Balanced (middle):** tracks the morning peak, midday dip, and evening bump cleanly (`edf = 8.14`, `test RMSE = 2.41` psi).
- **Too wiggly (right):** lunges toward noisy individual dots (`edf = 16.97`), which raises next-day error back up (`test RMSE = 2.68` psi).

Remember that **edf** (effective degrees of freedom) measures how curvy the fitted line is: `1` means a straight line, and larger numbers mean more bends.

=== step === concept
## Scoring a Curve: Fit Error Plus a Bending Bill

How can a computer tell the calm middle curve apart from the stiff line and the jagged zigzag? Start with a tiny three-curve example before looking at any formula.

| Candidate curve | Fit error (`SSE`) | Bending (`roughness`) |
|---|---|---|
| Stiff straight line | `210` | `0` |
| Balanced smooth curve | `42` | `18` |
| Wild zigzag curve | `4` | `220` |

Two numbers pull against each other:

- **SSE** (sum of squared errors) measures distance to the training dots. Smaller means the curve hugs the points more tightly.
- **Roughness** adds up how sharply the curve bends across the day. A straight line never bends (`0`), while a spiky zigzag bends sharply everywhere (`220`).

A GAM chooses the curve that minimizes one combined **penalized objective**: `total score = SSE + lambda * roughness`. The number **lambda** (the smoothing parameter) is the price charged per unit of bending.

=== step === quiz
## Check: Pick the Winner When Bending Is Free

Use the same three toy curves:

- Stiff straight line: `SSE = 210`, `roughness = 0`
- Balanced smooth curve: `SSE = 42`, `roughness = 18`
- Wild zigzag curve: `SSE = 4`, `roughness = 220`

Suppose `lambda = 0.01`, so each unit of bending costs almost nothing. Which curve wins with the lowest `SSE + lambda * roughness`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! With lambda at 0.01, the zigzag score is 4 + 2.2 = 6.2, easily beating Balanced (42.2) and Stiff (210).", "no":"Compute SSE + 0.01 times roughness for each curve and pick the smallest total."}
- Stiff straight line
- Balanced smooth curve
- Wild zigzag curve
::hint Multiply each curve's roughness by 0.01 before adding it to SSE.
::hint The zigzag bending bill is only 0.01 times 220 = 2.2.

=== step === concept
## Watching Lambda Tip the Balance

Now compute the same score across three prices of bending. Each column plugs a different `lambda` into `SSE + lambda * roughness`.

| Candidate curve | `lambda = 0.01` | `lambda = 1` | `lambda = 15` |
|---|---|---|---|
| Stiff (`SSE = 210`, `rough = 0`) | `210.0` | `210.0` | **210.0** |
| Balanced (`SSE = 42`, `rough = 18`) | `42.2` | **60.0** | `312.0` |
| Zigzag (`SSE = 4`, `rough = 220`) | **6.2** | `224.0` | `3304.0` |

Watch the winning curve (bold) move left to right as `lambda` grows:

- **Tiny lambda (approaching 0):** bending is free, so the curve chases every noisy dot (`edf` climbs toward the maximum flexibility the smooth allows, `k - 1`, unpacked in detail shortly).
- **Middle lambda (1):** bending is priced just right, so the balanced curve wins.
- **Huge lambda (growing toward infinity):** any bend costs too much, so `edf` collapses to `1` (a straight line).

=== step === quiz
## Check: Compute the Balanced Curve Score

Recall the balanced curve from the table: `SSE = 42` and `roughness = 18`.

Move the slider to its total score when `lambda = 2`.

::slider-guess {"gate":true, "min":0, "max":120, "step":1, "start":40, "answer":78, "tol":2, "label":"Total score for SSE = 42, roughness = 18, lambda = 2:", "unit":"", "ok":"Spot on: 42 + 2 times 18 = 78, showing how doubling lambda doubles the bending bill from 18 to 36.", "no":"Add SSE (42) to lambda times roughness (2 times 18)."}
::hint Use the formula total score = SSE + lambda times roughness.
::hint When lambda equals 2, the bending bill is 2 times 18 = 36.

=== step === concept
## Moving the Penalty Dial in gam() With sp

In `mgcv`, the mathematical symbol `lambda` is passed to `gam()` as the argument `sp` (short for smoothing parameter). Let us test three values of `sp` on our 36 training readings and score each fit on 36 fresh next-day readings (`tower_test`).

Here `summary(g)$edf` pulls out the smooth term's effective degrees of freedom, and `rmse()` computes root mean squared error in psi (`sqrt(mean((obs - pred)^2))`).

Inside the loop, `k = 18` gives the smooth generous room to bend (an `edf` ceiling of `k - 1 = 17`, examined closely later). Because `sp` sits on a different numeric scale than the toy table earlier, `0.00292` is the balanced automatic penalty we will compute a few slides ahead.

The helper `seq_along(sps)` loops through `1, 2, 3`, filling columns `2` to `4` of row `i` in `res`.

```r
# Compare stiff, balanced, and wiggly GAM fits on pump pressure data
library(mgcv)
tower_train <- data.frame(hour = seq(0.5, 23.5, length.out = 36),
  psi = c(48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50, 65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67, 59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64, 61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76))
tower_test <- data.frame(hour = seq(0.75, 23.25, length.out = 36),
  psi = c(50.92, 49.79, 53.88, 52.20, 52.82, 56.53, 57.85, 59.69, 58.86, 58.56, 62.41, 66.32, 66.33, 64.61, 59.69, 66.69, 59.21, 56.92, 58.94, 59.25, 55.71, 56.57, 59.82, 57.44, 57.84, 57.38, 59.29, 57.14, 58.01, 57.33, 58.83, 55.90, 60.09, 55.15, 55.12, 51.94))
rmse <- function(mod, dat) sqrt(mean((dat$psi - predict(mod, newdata = dat))^2))
sps <- c(10000, 0.00292, 1e-6)
res <- data.frame(sp = sps, edf = NA, train_rmse = NA, test_rmse = NA)
for (i in seq_along(sps)) {
  g <- gam(psi ~ s(hour, k = 18), data = tower_train, sp = sps[i])
  res[i, 2:4] <- round(c(summary(g)$edf, rmse(g, tower_train), rmse(g, tower_test)), 2)
}
print(res, row.names = FALSE)
#>        sp   edf train_rmse test_rmse
#>  1.00e+04  1.00       4.42      4.13
#>  2.92e-03  8.14       1.49      2.41
#>  1.00e-06 16.97       1.07      2.68
```

Read the three rows in order (`1.00e+04` is `10000`, `2.92e-03` is `0.00292`, and `1.00e-06` is `1e-6`):

- At `sp = 10000`, `edf` drops to `1.00` (a straight line) and both errors sit above `4.1` psi.
- At `sp = 0.00292`, `edf` settles at `8.14` and test RMSE drops to `2.41` psi.
- At `sp = 1e-6`, `train_rmse` hits a low `1.07` psi, yet `test_rmse` climbs back up to `2.68` psi. That drop-then-rise proves training error alone rewards overfitting.

=== step === quiz
## Check: Predict the Wiggly Fit edf at k = 12

In `s(hour, k = 12)`, the smooth's maximum effective degrees of freedom is `k - 1 = 11`. Now imagine setting a tiny penalty, `sp = 1e-6`.

::predict {"correct":3, "gate":true, "code":"g_wiggly_k12 <- gam(psi ~ s(hour, k = 12), data = tower_train, sp = 1e-6)\nround(summary(g_wiggly_k12)$edf, 2)", "ok":"Correct! With sp = 1e-6, bending is almost free, so edf climbs right up to 11 (the full k - 1 = 11 ceiling).", "no":"Ask what happens when the price per unit of bending (sp) is nearly zero: does edf stay at 1.00, settle near 7.4, or climb to the k - 1 = 11 ceiling?"}
- About 1.00 (a straight line, zero bending)
- About 7.4 (a balanced curve)
- About 11.00 (nearly the full k - 1 = 11 ceiling)
::hint Tiny sp multiplies roughness by 0.000001 inside the total score.
::hint When bending carries almost no penalty, the curve uses almost its entire k - 1 ceiling.

=== step === concept
## The Full U-Curve Across Smoothing Penalties

Testing three `sp` values hints at a valley in the middle. Below are the exact held-out test RMSE values across eight `sp` settings (`k = 18`), ordered from free bending on the left (`1e-6`) to a rigid straight line on the right (`10000`).

The fourth bar marks `0.00292`, the penalty picked automatically by REML (a selector we unpack in two slides).

Switch between `bar` and `line` below, then click **Run this chart** to render the ggplot version. Watch test RMSE dip into a wide flat bottom in the middle and climb at both extremes (modestly on the wiggly left, steeply on the stiff right).

::widget chart-plotter {"data":[{"x":"1e-6","y":2.68},{"x":"1e-4","y":2.63},{"x":"0.001","y":2.49},{"x":"REML","y":2.41},{"x":"0.01","y":2.38},{"x":"0.1","y":2.61},{"x":"1","y":3.07},{"x":"10000","y":4.13}], "geoms":["bar","line"], "x":"sp_label", "y":"test_rmse", "code":{"bar":"ggplot(df, aes(factor(sp_label, levels = sp_label), test_rmse)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Smoothing parameter (sp)\", y = \"Test RMSE (psi)\")", "line":"ggplot(df, aes(factor(sp_label, levels = sp_label), test_rmse, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Smoothing parameter (sp)\", y = \"Test RMSE (psi)\")"}}

Notice the valley bottom sits between `0.00292` (`REML`, `2.41` psi) and `0.01` (`2.38` psi), practically tied on 36 noisy test points. Either extreme hurts: `1e-6` overfits (`2.68` psi) and `10000` underfits (`4.13` psi).

=== step === tryit
## Practice: Fit a Stiff and a Wiggly GAM

Now feel both extremes directly on `tower_train`. Replace the two `____` blanks so `g_stiff` uses a huge penalty (such as `10000`) and `g_wiggly` uses a tiny penalty near zero (such as `1e-6`), using `gam()` and `sp`, then run the code to compare their `edf` values.

```r
# Replace both blanks with extreme sp values and compare edf
library(mgcv)
tower_train <- data.frame(
  hour = seq(0.5, 23.5, length.out = 36),
  psi = c(
    48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50,
    65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67,
    59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64,
    61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76
  )
)
g_stiff  <- gam(psi ~ s(hour, k = 18), data = tower_train, sp = ____)
g_wiggly <- gam(psi ~ s(hour, k = 18), data = tower_train, sp = ____)
round(c(stiff_edf = summary(g_stiff)$edf, wiggly_edf = summary(g_wiggly)$edf), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(g_stiff|g_wiggly)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_stiff[ \\t]*(?:<-|=)[ \\t]*(?:mgcv::)?gam\\s*[(](?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*,\\s*[)])(?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bpsi\\s*~\\s*(?:mgcv::)?s\\s*[(]\\s*hour\\s*,\\s*k\\s*=\\s*18\\s*[)])(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bdata\\s*=\\s*tower_train\\b)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=\\s*(?:[1-9][0-9]{3,}(?:\\.[0-9]+)?|[1-9](?:\\.[0-9]+)?[eE]\\+?0*(?:[3-9]|[1-9][0-9]+)|10\\^\\+?0*(?:[3-9]|[1-9][0-9]+))(?![0-9.eE^]))(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_wiggly[ \\t]*(?:<-|=)[ \\t]*(?:mgcv::)?gam\\s*[(](?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*,\\s*[)])(?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bpsi\\s*~\\s*(?:mgcv::)?s\\s*[(]\\s*hour\\s*,\\s*k\\s*=\\s*18\\s*[)])(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bdata\\s*=\\s*tower_train\\b)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=\\s*(?:0+(?:\\.0+)?|1(?:\\.0+)?[eE]-0*5|[1-9](?:\\.[0-9]+)?[eE]-0*(?:[6-9]|[1-9][0-9]+)|10\\^-(?:0*[5-9]|0*[1-9][0-9]+)|10\\^[(]-(?:0*[5-9]|0*[1-9][0-9]+)[)]|0\\.0{5,}[1-9][0-9]*|0\\.000010*)(?![0-9.eE^]))(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Huge sp collapses g_stiff to edf = 1.00 while tiny sp lets g_wiggly reach nearly the full k - 1 = 17 ceiling (edf = 16.97).", "no":"Give g_stiff a large sp (1000 or bigger, like 10000) and g_wiggly a tiny sp (0 or 1e-5 or smaller, like 1e-6), keeping both model calls unchanged."}
::hint Larger sp makes bending expensive, pulling edf down toward 1.00.
::hint Try sp = 10000 for g_stiff and sp = 1e-6 for g_wiggly.
::solution
```r
# Fit a stiff GAM (sp = 10000) and a wiggly GAM (sp = 1e-6)
library(mgcv)
tower_train <- data.frame(
  hour = seq(0.5, 23.5, length.out = 36),
  psi = c(
    48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50,
    65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67,
    59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64,
    61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76
  )
)
g_stiff  <- gam(psi ~ s(hour, k = 18), data = tower_train, sp = 10000)
g_wiggly <- gam(psi ~ s(hour, k = 18), data = tower_train, sp = 1e-6)
round(c(stiff_edf = summary(g_stiff)$edf, wiggly_edf = summary(g_wiggly)$edf), 2)
```

=== step === concept
## Letting the Data Pick Lambda: REML vs GCV.Cp

Hand-tuning `sp` breaks down the moment a new tower or noisier season arrives, because the best penalty shifts with sample size and noise. Instead, leave `sp` out of `gam()` and pick a `method` so R estimates `sp` for you automatically.

| Method | Plain-English goal | Practical behavior |
|---|---|---|
| `method = "REML"` | Restricted Maximum Likelihood: balances fit and smoothness using the data's noise level | Steady, reliable default; rarely undersmooths (leaves the curve too wiggly and overfit) |
| `method = "GCV.Cp"` | Generalized Cross-Validation (`gam()`'s older default): estimates leave-one-out error (error from predicting each dropped point) | Faster on some problems, but can undersmooth noisy small samples |

Because `gam()` still defaults to `"GCV.Cp"` for backward compatibility, explicitly write `method = "REML"` in your own GAM calls.

=== step === concept
## Comparing REML and GCV.Cp on Our Water Tower

Let us run both automatic methods side by side on the exact same 36 training readings (`k = 18`) and check how each predicts the 36 held-out readings (`tower_test`). Below, `$sp` reads back the penalty each method picked, and `signif(..., 3)` keeps three significant digits.

```r
# Compare automatic penalty selection: REML vs GCV.Cp
library(mgcv)
tower_train <- data.frame(hour = seq(0.5, 23.5, length.out = 36),
  psi = c(48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50, 65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67, 59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64, 61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76))
tower_test <- data.frame(hour = seq(0.75, 23.25, length.out = 36),
  psi = c(50.92, 49.79, 53.88, 52.20, 52.82, 56.53, 57.85, 59.69, 58.86, 58.56, 62.41, 66.32, 66.33, 64.61, 59.69, 66.69, 59.21, 56.92, 58.94, 59.25, 55.71, 56.57, 59.82, 57.44, 57.84, 57.38, 59.29, 57.14, 58.01, 57.33, 58.83, 55.90, 60.09, 55.15, 55.12, 51.94))
rmse <- function(mod, dat) sqrt(mean((dat$psi - predict(mod, newdata = dat))^2))
g_reml <- gam(psi ~ s(hour, k = 18), data = tower_train, method = "REML")
g_gcv  <- gam(psi ~ s(hour, k = 18), data = tower_train, method = "GCV.Cp")
comp <- data.frame(method = c("REML", "GCV.Cp"),
  sp = signif(c(g_reml$sp, g_gcv$sp), 3),
  edf = round(c(summary(g_reml)$edf, summary(g_gcv)$edf), 2),
  train_rmse = round(c(rmse(g_reml, tower_train), rmse(g_gcv, tower_train)), 2),
  test_rmse = round(c(rmse(g_reml, tower_test), rmse(g_gcv, tower_test)), 2))
print(comp, row.names = FALSE)
#>  method       sp   edf train_rmse test_rmse
#>    REML 0.002920  8.14       1.49      2.41
#>  GCV.Cp 0.000425 12.17       1.22      2.55
```

`REML` chooses `sp = 0.00292` (the exact middle `sp` we tested earlier, and about seven times larger than `GCV.Cp`'s `0.000425`), yielding a calmer curve (`edf = 8.14` vs `12.17`) and lower next-day error (`test_rmse = 2.41` vs `2.55` psi). `GCV.Cp` does not fail on every dataset, yet on modest noisy samples like these 36 readings it occasionally undersmooths.

=== step === quiz
## Check: Match Each Setting to Its Behavior

Pair each `gam()` argument setting with what it does on the pump-pressure data.

::match {"gate":true, "prompt":"Match each setting on the left to its effect on the right.", "pairs":[["sp = 10000","Stiff straight line (edf near 1)"],["sp = 1e-6","Overfit wiggle chasing noise"],["method = \"REML\"","Steady automatic penalty choice"],["method = \"GCV.Cp\"","Older default that can undersmooth"]], "ok":"All four matched! Manual sp pins the curve at an extreme, while REML tunes sp more steadily than GCV.Cp.", "no":"Separate fixed extreme penalties (sp) from automatic penalty selectors (method)."}
::hint Large sp charges a steep price for bending; tiny sp makes bending almost free.
::hint Between the two automatic methods, REML is steadier on noisy small samples.

=== step === concept
## Two Separate Jobs: Basis Ceiling k vs Penalty Lambda

If `REML` chooses `lambda` automatically, what is `k` inside `s(hour, k = 18)` actually doing? A common mistake is shrinking `k` to stop a curve from overfitting.

<img src="www/lesson-diagrams/Choosing-How-Wiggly-Is-Too-Wiggly/basis-vs-penalty.svg" alt="Two-panel comparison: on the left k = 5 under REML gives edf 3.72 crowding the ceiling 4 with k-index 0.64, p = 0.015, and test RMSE 2.67; on the right k = 25 under REML gives edf 8.20 well below the ceiling 24 with k-index 1.23, p = 0.90, and test RMSE 2.41" class="lesson-diagram">

(Ignore k-index and p on the diagram for a moment; we unpack those two diagnostic checks on the next concept slide.)

The two dials do completely different jobs:

- **Basis dimension (k)** (the number of curve building blocks): sets the **ceiling** on how wiggly the smooth is allowed to be. Because the intercept uses 1 degree of freedom for overall height, the curve's real upper limit for shape is `k - 1` (written `k'` in `mgcv`).
- **Smoothing parameter (lambda / sp):** acts as the **brake** that pulls actual `edf` down below that ceiling.

On the left, `k = 5` caps `edf` at `4`, jamming the curve at `3.72` and flattening both surges (`test RMSE = 2.67`). On the right, `k = 25` raises the ceiling to `24`, yet `REML` calmly brakes the curve at `edf = 8.20` (`test RMSE = 2.41`).

=== step === quiz
## Check: Fill in the Two Roles

Place the right term in each slot to separate ceiling from brake.

::fill-blank {"gate":true, "prompt":"The basis dimension ___ sets the upper ceiling for wiggliness, while ___ acts as the brake that pulls edf down so the curve avoids overfitting.", "blanks":["k","lambda"], "bank":["k","lambda","RMSE","hour"], "ok":"Exactly right: k sets the upper flexibility ceiling (k - 1), and lambda applies the penalty brake.", "no":"Think about which symbol lives inside s(hour, k = ...) and which symbol prices bending in SSE + lambda times roughness."}
::hint One symbol limits how flexible the basis can possibly get.
::hint The other symbol is the smoothing parameter estimated by REML.

=== step === concept
## Spotting a Too-Small Ceiling With k.check()

When `k` is too tight, even `REML` cannot add bends that the basis cannot represent. `mgcv` provides `k.check()` to diagnose whether a smooth term hit its ceiling. We call `set.seed(14)` before `k.check()` so its random permutation `p-value` is reproducible.

```r
# Check whether k = 5 gives the smooth curve enough room
library(mgcv)
tower_train <- data.frame(
  hour = seq(0.5, 23.5, length.out = 36),
  psi = c(
    48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50,
    65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67,
    59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64,
    61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76
  )
)
g_k5 <- gam(psi ~ s(hour, k = 5), data = tower_train, method = "REML")
set.seed(14)
k.check(g_k5)
#>         k'     edf   k-index p-value
#> s(hour)  4 3.72149 0.6350892   0.015
```

Read all four columns together:

- **k' = 4:** the ceiling (`k - 1` = `5 - 1`).
- **edf = 3.72:** pressed right against `4`, so the smooth is running out of room.
- **k-index = 0.64:** well below `1`, showing leftover structure in neighboring residuals instead of pure noise.
- **p-value = 0.015:** small, reinforcing the warning that `k = 5` is too tight.

Treat `k.check()` as a warning light: a tight `edf` near `k'` together with a low `k-index` and small `p-value` means "raise `k` and refit."

=== step === quiz
## Check: Which Clues Say k Is Too Small?

Suppose `s(hour, k = 5)` reports `k' = 4`, `edf = 3.72`, `k-index = 0.64`, and `p-value = 0.015`. Select every clue that points to an undersized basis.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Both signs matter: edf crowding k' and a low k-index with a small p-value tell you the curve ran out of basis room.", "no":"Look at the two diagnostic warnings inside k.check(): edf near k', and k-index well below 1 with a small p-value."}
- edf (3.72) is crowding close to the ceiling k' (4)
- method = "REML" was chosen instead of "GCV.Cp"
- k-index (0.64) is well below 1 with a low p-value (0.015)
- k is larger than 3, which automatically causes overfitting
::hint Check whether the curve is pressed right up against its upper limit k'.
::hint A healthy k-index sits near or above 1, not down at 0.64.

=== step === concept
## Proof: Raising k Under REML Does Not Overfit

If `k = 5` is too small, what happens when we raise `k` to `12`, `18`, and all the way up to `25` while keeping `method = "REML"`? Does the extra freedom trigger overfitting?

```r
# Raise k under REML and track edf, test RMSE, and k.check()
library(mgcv)
tower_train <- data.frame(hour = seq(0.5, 23.5, length.out = 36), psi = c(48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50, 65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67, 59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64, 61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76))
tower_test <- data.frame(hour = seq(0.75, 23.25, length.out = 36), psi = c(50.92, 49.79, 53.88, 52.20, 52.82, 56.53, 57.85, 59.69, 58.86, 58.56, 62.41, 66.32, 66.33, 64.61, 59.69, 66.69, 59.21, 56.92, 58.94, 59.25, 55.71, 56.57, 59.82, 57.44, 57.84, 57.38, 59.29, 57.14, 58.01, 57.33, 58.83, 55.90, 60.09, 55.15, 55.12, 51.94))
rmse <- function(mod, dat) sqrt(mean((dat$psi - predict(mod, newdata = dat))^2))
ks <- c(5, 12, 18, 25)
out <- data.frame(k = ks, ceiling = ks - 1, edf = NA, test_rmse = NA)
for (i in seq_along(ks)) {
  g <- gam(psi ~ s(hour, k = ks[i]), data = tower_train, method = "REML")
  out[i, 3:4] <- round(c(summary(g)$edf, rmse(g, tower_test)), 2)
}
print(out, row.names = FALSE)
# Check the final k = 25 fit
set.seed(14)
k.check(g)
#>   k ceiling  edf test_rmse
#>   5       4 3.72      2.67
#>  12      11 7.41      2.41
#>  18      17 8.14      2.41
#>  25      24 8.20      2.41
#>         k'      edf  k-index p-value
#> s(hour) 24 8.196128 1.228883  0.9025
```

Once `k` reaches `12`, `REML` keeps the curve steady. Jumping from `k = 18` to `k = 25` moves `edf` by just `0.06` (`8.14` to `8.20`), keeps `test_rmse` flat at `2.41` psi, and clears the `k.check()` warning for the final `k = 25` fit (`k-index = 1.23`, `p-value = 0.90`).

The only practical caps on `k` are that it can be at most the number of unique `x` values (`36` here, keeping `k'` below `36`) and larger `k` takes longer to compute.

=== step === tryit
## Practice: Fix an Undersized Basis and Verify It

The `k = 5` model was cramped against its ceiling (`k' = 4`). Replace both `____` blanks below to fit `g_fixed` on `tower_train` using `gam()` with a generous integer `k` (between `12` and `35`) and automatic penalty selection via `REML`, then let `k.check()` confirm the headroom.

```r
# Fit g_fixed with a generous k (12 to 35) and REML, then check k
library(mgcv)
tower_train <- data.frame(
  hour = seq(0.5, 23.5, length.out = 36),
  psi = c(
    48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50,
    65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67,
    59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64,
    61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76
  )
)
g_fixed <- gam(psi ~ s(hour, k = ____), data = tower_train, method = "____")
set.seed(14)
k.check(g_fixed)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(g_fixed)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_fixed[ \\t]*(?:<-|=)[ \\t]*(?:mgcv::)?gam\\s*[(](?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*,\\s*[)])(?!(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bsp\\s*=)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bpsi\\s*~\\s*(?:mgcv::)?s\\s*[(]\\s*hour\\s*,\\s*k\\s*=\\s*(?:1[2-9]|2[0-9]|3[0-5])L?(?![0-9.A-Za-z_])\\s*[)])(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bdata\\s*=\\s*tower_train\\b)(?=(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*\\bmethod\\s*=\\s*(?:\"REML\"|\\x27REML\\x27))(?:(?:[^()#;\"\\x27]|[(][^()#;\"\\x27]*[)]|\"[^\"\\n#;()]*\"|\\x27[^\\x27\\n#;()]*\\x27))*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:mgcv::)?k\\.check[ \\t]*[(][ \\t]*g_fixed[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:mgcv::)?k\\.check[ \\t]*[(][ \\t]*g_fixed[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! With generous k and REML, edf stays calmly around 7 to 8 with plenty of room below k' and a high k-index.", "no":"Set k to an integer from 12 to 35 inside s(hour, k = ...), set method = \"REML\", and keep the k.check(g_fixed) line."}
::hint Pick a ceiling like k = 18 or k = 25 (both sit comfortably below 36 unique hours).
::hint Use method = "REML" so the penalty picks sp automatically.
::solution
```r
# Fix the undersized basis using a generous k and REML
library(mgcv)
tower_train <- data.frame(
  hour = seq(0.5, 23.5, length.out = 36),
  psi = c(
    48.92, 54.04, 55.39, 55.03, 53.17, 57.84, 57.08, 61.71, 60.50,
    65.29, 63.38, 65.58, 66.55, 64.04, 64.94, 64.68, 65.53, 63.67,
    59.26, 60.44, 54.69, 56.83, 57.71, 57.19, 59.94, 57.29, 62.64,
    61.58, 58.78, 56.06, 55.24, 56.47, 56.40, 55.84, 53.74, 50.76
  )
)
g_fixed <- gam(psi ~ s(hour, k = 18), data = tower_train, method = "REML")
set.seed(14)
k.check(g_fixed)
```

=== step === quiz
## Check: Order Your GAM Workflow

Arrange the four steps below into the recommended workflow for choosing smoothness in `mgcv`.

::reorder {"gate":true, "prompt":"Drag or move the steps into order from first to last.", "ok":"Clean workflow: start with a generous ceiling, let REML set the penalty, verify with k.check(), and raise k only if needed.", "no":"Remember you cannot check k until after fitting with REML, and you raise k only if the check warns you."}
- Pick a generous basis ceiling k (at most the unique x count)
- Fit the GAM with method = "REML" so sp is chosen automatically
- Run k.check() to see if edf crowds k' with a low p-value
- Increase k and refit if k.check() flags a tight ceiling
::hint Start by setting up the model's upper flexibility ceiling before fitting.
::hint Refitting happens last, only if the diagnostic warns you.

=== step === concept
## Your Practical Smoothness Checklist

Putting every piece side by side gives you one quick rule of thumb for any GAM you fit:

| Setting | What happens | What to do |
|---|---|---|
| Very large `sp` | `edf` drops near `1`, misses real curves (underfit) | Let `REML` choose `sp` |
| Very small `sp` | `edf` crowds `k - 1`, chases noise (overfit) | Let `REML` choose `sp` |
| Too-small `k` | `edf` crowds `k'`, low `k-index` and `p-value` | Raise `k` and refit |
| Generous `k` + `method = "REML"` | `edf` settles with headroom, low test error | Keep the model |

On the town's water tower, that habit turns a guessing game into one repeatable call: pick generous `k`, fit with `method = "REML"`, and verify headroom with `k.check()`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Wood, S. N. (2011). Fast stable restricted maximum likelihood and marginal likelihood estimation of semiparametric generalized linear models. JRSS B, 73(1), 3-36](https://doi.org/10.1111/j.1467-9868.2010.00749.x)
- [mgcv package reference manual (CRAN)](https://cran.r-project.org/web/packages/mgcv/mgcv.pdf)
- [mgcv choose.k documentation: Basis dimension choice for smooths](https://stat.ethz.ch/R-manual/R-devel/library/mgcv/html/choose.k.html)
- [Noam Ross, Generalized Additive Models in R](https://noamross.github.io/gams-in-r-course/)

=== step === complete
## You Can Control Smoothness Without Guessing

You saw how penalized spline fitting balances `SSE + lambda * roughness`, why extreme `sp` values hurt held-out test RMSE at both ends, and why `method = "REML"` selects a steadier penalty than `GCV.Cp` on noisy small samples.

You also separated the two controls people mix up: `k` sets the flexibility ceiling verified with `k.check()`, while `REML` tunes `sp` automatically so a generous `k` avoids overfitting.
