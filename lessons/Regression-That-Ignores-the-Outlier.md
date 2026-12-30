---
title: "Additive and Nonparametric Models Lesson 6: Robust Regression"
description: "Downweight vertical outliers with Huber and Tukey bisquare IRLS in MASS::rlm, and resist high-leverage x-outliers with MM-estimation."
catalog_blurb: "Fit outlier-resistant slopes with Huber, bisquare, and MM regression."
keywords: "robust regression, MASS rlm, Huber weights, Tukey bisquare, IRLS, MM-estimation, high-leverage outlier, R"
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.100.6"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "6"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: "Modeling-the-Median-and-the-Tails"
course_next: ""
difficulty: "intermediate"
target_minutes: "13"
webr: true
mathjax: false
---

=== step === cover
## Robust Regression

<img src="www/lesson-scenes/Regression-That-Ignores-the-Outlier.webp" alt="Three ceramic pots rising steadily along a wooden shelf, followed by a fourth pot launched far upward on a glowing amber electric kiln heating coil" class="lesson-scene-img">

You run a pottery studio and track electricity used by your electric kiln across 10 firings. Normal batches follow a steady rule: every extra kilogram of clay takes about 0.8 kWh of power, plus roughly 8 kWh just to warm the kiln walls.

Last Friday, a relay stuck on a 46 kg firing and kept the coils running far too long, burning 88 kWh instead of about 46 kWh. When you fit a straight line to all 10 firings with ordinary least squares, your estimated cost per kilogram jumps from 0.82 kWh to 1.38 kWh.

How can you fit a regression line that keeps learning from normal firings without letting one bad reading pull the slope off track?

=== step === concept
## Meet the 10 kiln firings

Start by looking directly at the 10 logged firings, from a 10 kg batch up to a 46 kg batch. Nine firings sit along a calm upward climb, while the final 46 kg batch shot up to 88 kWh when the relay stuck.

Toggle between `bar` and `point` below. Notice how the `46` kg bar towers over its neighbors, and how the `point` view puts that single dot far above the steady trend while dropping the printed correlation `r` to `0.82` (down from about `0.98` without the stuck relay).

::widget chart-plotter {"data":[{"x":10,"y":14.5},{"x":14,"y":21},{"x":18,"y":21.2},{"x":22,"y":27.6},{"x":26,"y":26.8},{"x":30,"y":34},{"x":34,"y":33.4},{"x":38,"y":40.2},{"x":42,"y":39.8},{"x":46,"y":88}],"geoms":["bar","point"],"x":"clay_kg","y":"kwh"}

=== step === concept
## Why squaring hands one outlier the wheel

Ordinary least squares (OLS) picks the line that minimizes the sum of squared residuals. Squaring amplifies big misses fast:

| Residual `r` (kWh) | Squared residual `r^2` |
|---|---|
| `2` | `4` |
| `10` | `100` |
| `40` | `1600` |

A miss of `40` kWh is 20 times bigger than a miss of `2` kWh, yet its squared penalty is 400 times bigger. Watch what that single stuck-relay row does to `lm()`:

```r
# Compare OLS slope on clean vs stuck-relay kiln firings
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_clean <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5)
kwh_bad <- kwh_clean
kwh_bad[10] <- 88.0

round(coef(lm(kwh_clean ~ clay)), 3)
#> (Intercept)        clay 
#>       7.625       0.817
round(coef(lm(kwh_bad ~ clay)), 3)
#> (Intercept)        clay 
#>      -4.071       1.383
```

The clean slope is `0.817` kWh per kg (with a `7.625` kWh warm-up intercept). Changing only row 10 from `46.5` to `88.0` drives the slope up to `1.383` and drags the intercept to `-4.071` kWh, absurdly claiming an empty kiln generates electricity.

=== step === quiz
## Quick check: an even longer misfire

Suppose Friday's stuck relay had stayed on even longer, burning `130` kWh instead of `88` kWh on the `46` kg batch. What happens to the OLS slope from `lm(kwh_bad ~ clay)`?

::predict {"correct":1, "gate":true, "code":"coef(lm(kwh_bad ~ clay))[2]  # with row 10 = 130", "ok":"Exactly. Squaring turns a bigger vertical miss into an even larger penalty, so OLS tilts the slope sharply higher than 1.383.", "no":"Think about how OLS reacts to a larger vertical residual: squaring multiplies the penalty fast, pulling the line closer to the high point."}
- Jumps sharply higher than 1.383 kWh per kg
- Stays near 1.383 kWh per kg
- Falls back toward 0.817 kWh per kg
::hint At 88 kWh the residual was already large enough to lift the slope from 0.817 to 1.383.
::hint Raising row 10 to 130 kWh doubles the vertical gap, and OLS squares that gap.

=== step === concept
## Downweight instead of deleting

One fix is to delete row 10 by hand and refit. That works on a single 10-row log, yet it turns into guesswork on borderline readings and fails to scale when a script fits dozens of models automatically.

<img src="www/lesson-diagrams/Regression-That-Ignores-the-Outlier/downweight-not-delete.webp" alt="Three emerald ceramic pots on thick dark blocks clamped to a straight angled wooden bar, with a fourth amber pot high on a stand tied by a slack thread" data-caption="Emerald firings hold full weight and anchor the line, while the amber misfire stays in place with almost no pull." class="lesson-intuition-img">

Instead, we can keep all 10 rows and pass a weight vector to weighted least squares, `lm(y ~ x, weights = w)`. Normal firings keep a weight near `1`, while a giant misfire's weight gets shrunk toward `0`.

Fitting a line that automatically reduces the weight on large residuals is **robust regression**, and doing so through a weight function of each residual is called **M-estimation**. Next, we need a fair ruler for deciding which residuals count as large.

=== step === concept
## Measure typical error with a sturdy ruler

Row 10's residual against that tilted OLS line is still huge (about `28.5` kWh, even after the tilted line chased part of the `41.5` kWh jump).

To judge whether a residual that size is surprising, we divide each residual by a typical error size `s`. Standard deviation (`sd()`) makes a terrible ruler here because squaring blows it up right alongside the outlier.

Take four simple residuals: `-0.5`, `1.0`, `2.0`, and one misfire at `40.0`. Using `mad(r, center = 0)` finds the median of `abs(r)` around zero (since regression residuals are centered near zero, not their own median) and scales it by `1.4826` to match a bell-curve standard deviation.

```r
# Compare sd() vs mad(r, center = 0) on a tiny residual vector
r_demo <- c(-0.5, 1.0, 2.0, 40.0)
round(sd(r_demo), 2)
#> [1] 19.61
round(mad(r_demo, center = 0), 2)
#> [1] 2.22
```

One `40.0` misfire inflates `sd()` to `19.61` kWh, nearly 9 times bigger than `mad(r_demo, center = 0)` at `2.22` kWh. Dividing each residual by this sturdy spread `s` gives the **scaled residual**: `u = r / s`.

=== step === concept
## Huber weights: shrinking big errors

Once every residual is scaled as `u = r / s`, how much weight `w` should it keep? Suppose a kiln fit has typical spread `s = 3.0` kWh and four firings with residuals `1.5`, `3.0`, `9.0`, and `18.0` kWh (so `u = 0.5, 1.0, 3.0, 6.0`).

**Huber** (`k = 1.345`) sets `w = min(1, 1.345 / |u|)`. Small misses within `1.345` keep full weight `1`, while bigger misses shrink inversely with `|u|`: at `u = 3.0`, `w = 1.345 / 3.0 = 0.448`.

In weighted least squares, each row's weighted residual `w * r` (in kWh) measures its effective pull on the fitted line: shrinking `w` pulls back how hard a big miss tugs the slope.

| `r` (kWh) | `u = r / 3` | Huber `w` | Huber pull (`w * r`) |
|---|---|---|---|
| `1.5` | `0.5` | `1.000` | `1.50` |
| `3.0` | `1.0` | `1.000` | `3.00` |
| `9.0` | `3.0` | `0.448` | `4.04` |
| `18.0` | `6.0` | `0.224` | `4.04` |

Notice the bottom two rows: once `|u|` passes `1.345`, Huber trims `w` just enough to cap every big miss at the same `4.04` kWh pull.

=== step === quiz
## Quick check: compute a Huber weight

A firing misses the line by `r = 6.0` kWh when the typical error spread is `s = 3.0` kWh, giving scaled residual `u = 2.0`. Using Huber's rule with `k = 1.345`, what weight does this firing receive?

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.3, "answer":0.67, "tol":0.05, "label":"Huber weight w at u = 2.0", "unit":"", "ok":"Spot on. Since 2.0 is larger than 1.345, Huber sets w = 1.345 / 2.0 = 0.6725, trimming this firing to roughly two thirds influence.", "no":"Remember Huber uses min(1, 1.345 / |u|). Divide 1.345 by 2.0."}
::hint Compare |u| = 2.0 to the threshold k = 1.345 to see whether the weight stays at 1 or shrinks.
::hint Compute 1.345 divided by 2.0.

=== step === concept
## Tukey bisquare: zeroing out extreme errors

Huber shrinks a huge miss yet still lets it tug at `4.04` kWh. **Tukey bisquare** (`c = 4.685`) goes further, setting `w = (1 - (u / 4.685)^2)^2` when `|u|` is less than `4.685`, and `w = 0` once `|u|` reaches or passes `4.685`.

Plug in the top two residuals from the same `s = 3.0` trace: at `u = 3.0`, `w = (1 - (3.0 / 4.685)^2)^2 = 0.348`; at `u = 6.0`, `|u|` exceeds `4.685`, so `w = 0.000`.

| `u` | Huber `w` | Bisquare `w` | Huber pull (kWh) | Bisquare pull (kWh) |
|---|---|---|---|---|
| `0.5` | `1.000` | `0.977` | `1.50` | `1.47` |
| `1.0` | `1.000` | `0.911` | `3.00` | `2.73` |
| `3.0` | `0.448` | `0.348` | `4.04` | `3.13` |
| `6.0` | `0.224` | `0.000` | `4.04` | `0.00` |

Both constants (`1.345` for Huber and `4.685` for bisquare) are calibrated so the model stays about 95% as precise as OLS when data truly have normal errors and no outliers. Look at the bottom row (`u = 6.0`): Huber leaves a `4.04` kWh pull, whereas bisquare drops both weight and pull straight to `0.00` kWh.

=== step === concept
## Seeing weight and effective pull side by side

Comparing the formulas across every `|u|` from `0` to `7` makes the contrast unmistakable. The dots on the left mark the four residuals from our table (`|u| = 0.5, 1, 3, 6`).

<img src="www/lesson-diagrams/Regression-That-Ignores-the-Outlier/weight-curves.svg" alt="Two-panel plot comparing OLS, Huber, and Tukey bisquare weights and effective pull across scaled residuals from 0 to 7" class="lesson-diagram">

On the **left panel**, OLS stays flat at weight `1`, Huber decays gently, and Tukey bisquare drops to `0` at `|u| = 4.685`.

Instead of kWh pull (`w` times `r`, which capped Huber at `4.04` kWh when `s = 3.0`), the **right panel** divides out `s` to plot scaled pull (`w` times `|u|`), putting Huber's permanent ceiling right at `k = 1.345` for any spread. OLS keeps rising without limit, while Tukey bisquare curves right back down to `0` once `|u|` reaches `4.685`.

=== step === quiz
## Match each rule to a huge miss

Suppose one firing lands at `|u| = 6.0` (well past `4.685`). Match each method to what happens to that firing's effective pull on the slope.

::match {"gate":true, "prompt":"Pair each regression rule with its behavior at |u| = 6.0.", "pairs":[["OLS","Pull grows with no limit (w stays 1)"],["Huber (k = 1.345)","Weight shrinks, pull stays capped above zero"],["Tukey bisquare (c = 4.685)","Weight and pull both drop to exact zero"]], "ok":"Clean match. Only Tukey bisquare completely silences a firing past 4.685, while Huber keeps a small capped pull and OLS keeps growing.", "no":"Check the right panel of the curve diagram: one line shoots up forever, one flattens above zero, and one drops straight back to the horizontal axis."}
::hint Look for the method that keeps w = 1 no matter how large |u| gets.
::hint At |u| = 6.0, Huber's weight is 1.345 / 6.0 = 0.224 (not zero), whereas bisquare crosses zero at 4.685.

=== step === concept
## Break the circle with IRLS

There is one practical catch: computing residuals `r` requires a fitted line, yet computing weights `w` requires residuals `r`. R breaks this circle using **iteratively reweighted least squares (IRLS)**:

1. Start with a plain OLS line from `lm()`.
2. Compute residuals `r` and robust spread `s = mad(r, center = 0)`.
3. Compute weights `w` from the scaled residuals `u = r / s`.
4. Refit `lm(..., weights = w)` and repeat until the slope barely moves.

Run six iterations of Huber IRLS in base R on our stuck-relay kiln data (`kwh_bad[10] = 88.0`):

```r
# Run 6 iterations of Huber IRLS in base R
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_bad <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 88.0)

fit_loop <- lm(kwh_bad ~ clay)
for (step in 1:6) {
  r <- resid(fit_loop)
  s <- mad(r, center = 0)
  w <- pmin(1, 1.345 / abs(r / s))
  fit_loop <- lm(kwh_bad ~ clay, weights = w)
  cat(sprintf("step %d: slope=%.3f  s=%.3f  w10=%.3f\n",
      step, coef(fit_loop)[2], s, w[10]))
}
#> step 1: slope=1.103  s=8.002  w10=0.378
#> step 2: slope=0.965  s=5.273  w10=0.200
#> step 3: slope=0.899  s=3.455  w10=0.119
#> step 4: slope=0.882  s=3.229  w10=0.107
#> step 5: slope=0.879  s=3.175  w10=0.104
#> step 6: slope=0.879  s=3.166  w10=0.103
```

Watch the chain reaction unfold. As `w[10]` drops from `0.378` to `0.103`, the line swings away from the stuck relay, the spread `s` shrinks from `8.002` down to `3.166` kWh, and the slope settles at `0.879` kWh per kg (down from `1.383`). Note: `pmin(1, ...)` caps every weight at `1`, element by element.

=== step === quiz
## Put the IRLS loop in order

Arrange the four IRLS steps into the sequence that runs from the initial fit through each update.

::reorder {"gate":true, "prompt":"Drag the four IRLS steps into execution order.", "ok":"Right order. Fit OLS once to get initial residuals, measure robust spread s, compute weights w, and refit with weighted least squares.", "no":"Start with the line that gives your very first set of residuals, then measure typical miss size before turning residuals into weights."}
- Fit an initial OLS line to the data
- Compute residuals r and sturdy spread s with mad(r, center = 0)
- Turn scaled residuals u = r / s into weights w
- Refit weighted least squares using weights = w and repeat
::hint You cannot compute a residual without first having a line.
::hint Weights come from scaled residuals, and weighted least squares uses those weights last.

=== step === concept
## Run Huber and bisquare with MASS::rlm()

You never need to write that loop by hand in daily work. Load `MASS` and call `rlm()`, choosing `psi = psi.huber` (the default) or `psi = psi.bisquare`.

In M-estimation, `psi` normally names the pull curve `w * u`, so watch out for one `MASS` quirk: `psi.huber(u)` and `psi.bisquare(u)` return the weight `w` directly, and `rlm()` saves the final row weights in `$w`.

```r
# Compare MASS::rlm Huber and bisquare fits on the stuck-relay data
library(MASS)
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_bad <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 88.0)

fit_hub <- rlm(kwh_bad ~ clay, psi = psi.huber)
fit_bisq <- rlm(kwh_bad ~ clay, psi = psi.bisquare)

round(c(huber_slope = coef(fit_hub)[2], huber_w10 = fit_hub$w[10]), 3)
#> huber_slope.clay        huber_w10 
#>            0.879            0.103
round(c(bisq_slope = coef(fit_bisq)[2], bisq_w10 = fit_bisq$w[10]), 3)
#> bisq_slope.clay        bisq_w10 
#>            0.79            0.00
round(coef(lm(kwh_bad[-10] ~ clay[-10]))[2], 3)
#> clay[-10] 
#>      0.79
```

Huber matches your manual IRLS loop to three decimals (`0.879` kWh per kg, `w[10] = 0.103`). Tukey bisquare drives `fit_bisq$w[10]` all the way to `0.000` and lands on `0.790` kWh per kg, matching an OLS fit with row 10 removed (`0.790`).

=== step === concept
## Why Huber keeps a small pull

Huber settled at `0.879` instead of `0.790` because row 10 never hit weight `0`. What if Friday's relay had burned `130` kWh instead of `88` kWh? Watch how all three methods respond:

```r
# Compare OLS, Huber, and bisquare when row 10 jumps to 130 kWh
library(MASS)
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_130 <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 130.0)

hub_130 <- rlm(kwh_130 ~ clay, psi = psi.huber)
bisq_130 <- rlm(kwh_130 ~ clay, psi = psi.bisquare)

round(coef(lm(kwh_130 ~ clay))[2], 3)
#>  clay 
#> 1.956
round(c(huber = coef(hub_130)[2], s = hub_130$s,
        w10 = hub_130$w[10], pull = hub_130$w[10] * resid(hub_130)[10]), 3)
#> huber.clay          s        w10    pull.10 
#>      0.879      3.165      0.051      4.257
round(c(bisq = coef(bisq_130)[2], w10 = bisq_130$w[10]), 3)
#> bisq.clay       w10 
#>      0.79      0.00
```

At `130` kWh, OLS rockets up to `1.956`. Huber cuts `w[10]` roughly in half (from `0.103` down to `0.051`), leaving the pull in kWh (`w * r`) pinned at `4.257` kWh (`1.345` times `s = 3.165`), so Huber stops at the exact same `0.879` slope as before. Bisquare sets `w[10] = 0` and stays at `0.79`.

=== step === quiz
## Lock in Huber vs bisquare

Fill in the two blanks describing how the two weight rules handle an extreme vertical misfire (well past `|u| = 4.685`).

::fill-blank {"gate":true, "prompt":"Huber ___ the pull of a huge vertical residual above zero, while Tukey bisquare drops its weight to ___.", "blanks":["caps","zero"], "bank":["caps","zero","doubles","one"], "ok":"Exactly right. Huber keeps a bounded nonzero pull (giving 0.879 at both 88 and 130 kWh), while bisquare zeros the outlier out (recovering the clean 9-firing slope, 0.790).", "no":"Remember the 130 kWh test: Huber kept pull pinned at 4.257 kWh, while bisquare gave row 10 a weight of 0."}
::hint Ask whether Huber ignores the bad row completely or bounds its pull at a constant ceiling.
::hint Look at bisq_w10 in the code output right above.

=== step === tryit
## Practice: fit Tukey bisquare in R

The 10-firing kiln vectors `clay` and `kwh_bad` (with row 10 at `88.0` kWh) are loaded in the editor below.

Use `MASS` (loaded below) to fit a Tukey bisquare robust regression of `kwh_bad` on `clay` saved as `fit_bisq` using `rlm()` and `psi.bisquare`, then index row 10 inside `fit_bisq$w`.

```r
# Fit Tukey bisquare robust regression and check row 10's weight
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_bad <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 88.0)

library(MASS)
fit_bisq <- rlm(kwh_bad ~ clay, psi = ____)
fit_bisq$w[____]
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_bisq)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:library|require)[ \\t]*[(][ \\t]*(?:\"MASS\"|\\x27MASS\\x27|MASS)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_bisq[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:MASS::)?rlm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kwh_bad\\s*~\\s*clay\\s*,\\s*psi[ \\t]*=[ \\t]*(?:MASS::)?psi\\.bisquare|psi[ \\t]*=[ \\t]*(?:MASS::)?psi\\.bisquare\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?kwh_bad\\s*~\\s*clay)(?:,\\s*[A-Za-z.][\\w.]*[ \\t]*=[ \\t]*[^,()]+)*\\s*[)])\\s*[)]|(?:(?:MASS::)?rlm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kwh_bad\\s*~\\s*clay\\s*,\\s*psi[ \\t]*=[ \\t]*(?:MASS::)?psi\\.bisquare|psi[ \\t]*=[ \\t]*(?:MASS::)?psi\\.bisquare\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?kwh_bad\\s*~\\s*clay)(?:,\\s*[A-Za-z.][\\w.]*[ \\t]*=[ \\t]*[^,()]+)*\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(]\\s*(?:(?:base::)?round[ \\t]*[(]\\s*fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?(?:\\s*,\\s*\\d+)?\\s*[)]|(?:utils::)?tail[ \\t]*[(]\\s*fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?(?:\\s*,\\s*1)?\\s*[)]|fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?)\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(]\\s*fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?(?:\\s*,\\s*\\d+)?\\s*[)]|(?:utils::)?tail[ \\t]*[(]\\s*fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?(?:\\s*,\\s*1)?\\s*[)]|fit_bisq\\$w(?:\\x5B[ \\t]*10[ \\t]*\\x5D)?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. fit_bisq assigns weight 0 to the stuck-relay firing in row 10, recovering the clean 9-firing slope (0.790).", "no":"Make sure you load MASS, pass psi = psi.bisquare into rlm(kwh_bad ~ clay, ...), assign the fit to fit_bisq, and index row 10 of fit_bisq$w."}
::hint Use the Tukey bisquare psi function from MASS for the first blank.
::hint Replace the final blank with 10 to inspect the stuck-relay firing's weight.
::solution
```r
# Fit Tukey bisquare robust regression and check row 10's weight
clay <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46)
kwh_bad <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 88.0)

library(MASS)
fit_bisq <- rlm(kwh_bad ~ clay, psi = psi.bisquare)
fit_bisq$w[10]
```

=== step === concept
## A new twist: when the typo sits on x

So far the stuck relay produced a **vertical outlier** (in `y`) inside the usual `10` to `46` kg range. Now reset to the 10 clean firings, and add an 11th row where someone typed an extra zero on a small `10` kg test batch (`15.0` kWh), logging it as `100` kg.

That creates a **high-leverage outlier** (in `x`) sitting far to the right of every real batch. Check `hatvalues()` (leverage) and `cooks.distance()` (overall pull) on OLS:

```r
# Add an extra-zero typo (100 kg, 15.0 kWh) to the 10 clean firings
clay_lev <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 100)
kwh_lev <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5, 15.0)

lev_ols <- lm(kwh_lev ~ clay_lev)
round(coef(lev_ols), 3)
#> (Intercept)    clay_lev 
#>      28.725       0.011
round(c(h11 = hatvalues(lev_ols)[11],
        max_clean_h = max(hatvalues(lev_ols)[1:10]),
        cook11 = cooks.distance(lev_ols)[11]), 3)
#>      h11.11 max_clean_h   cook11.11 
#>       0.801       0.191      17.625
```

One extra zero flattens the OLS slope from `0.817` (the clean 10-firing slope) all the way down to `0.011` kWh per kg. Row 11 carries `0.801` leverage, over 4 times the highest real firing (`0.191`), and a Cook's distance of `17.625` (far above the usual `1` rule of thumb).

=== step === concept
## The high-leverage trap

You might expect `rlm()` with Huber or Tukey bisquare to rescue the slope just like before. Run both default M-estimators on `kwh_lev ~ clay_lev`:

```r
# Test default Huber and bisquare rlm() on the (100 kg, 15 kWh) typo
library(MASS)
clay_lev <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 100)
kwh_lev <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5, 15.0)

lev_hub <- rlm(kwh_lev ~ clay_lev, psi = psi.huber)
lev_bisq <- rlm(kwh_lev ~ clay_lev, psi = psi.bisquare)

round(c(huber_slope = coef(lev_hub)[2], huber_w11 = lev_hub$w[11]), 3)
#> huber_slope.clay_lev            huber_w11 
#>                0.007                1.000
round(c(bisq_slope = coef(lev_bisq)[2], bisq_w11 = lev_bisq$w[11]), 3)
#> bisq_slope.clay_lev            bisq_w11 
#>               0.019               0.841
```

Both failed completely. Huber gives the typo **full weight** `1.000` and a flat `0.007` slope. Even Tukey bisquare keeps row 11 at weight `0.841` and stops at `0.019`. Why did neither rule catch an error that sits 74 kWh below the real kiln pattern?

=== step === concept
## Why the starting line fooled both rules

By default, `rlm()` begins its IRLS loop from **OLS**. Because row 11 sits so far out on `x`, OLS bends right down toward it, making row 11's residual look tiny while inflating the spread `s` across the other 10 points.

<img src="www/lesson-diagrams/Regression-That-Ignores-the-Outlier/leverage-trap.svg" alt="Scatterplot of 10 normal kiln firings and the typo at 100 kg and 15 kWh, comparing the flat OLS, Huber, and bisquare line (-14.8 kWh gap) against a resistant rising line (-74.4 kWh gap)" class="lesson-diagram">

The diagram contrasts row 11's `-14.8` kWh gap from the flat OLS, Huber, and bisquare line against its true `-74.4` kWh gap from a resistant rising line (labeled MM in the legend, which we build next with MM-estimation).

From the flattened OLS start, that `-14.8` kWh miss sits against a bloated spread `MAD = 11.67` kWh, so `|u| = 1.27`. That sits below Huber's `1.345` cutoff (so Huber leaves `w = 1.000`) and nowhere near bisquare's `4.685` cutoff.

=== step === quiz
## Why did default rlm() miss the typo?

Select the two reasons default `rlm()` (using `psi.huber` or `psi.bisquare`) got fooled by the `(100 kg, 15 kWh)` typo.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right. Because OLS bends toward the high-leverage x point, row 11 hides behind a small scaled residual (|u| = 1.27) and inflated MAD spread.", "no":"Look at the leverage-trap diagram: compare the -14.8 kWh gap from the OLS start against the -74.4 kWh gap from the true trend."}
- Default rlm() starts IRLS from OLS, which already bent down toward the typo
- Tukey bisquare only checks positive residuals, not negative ones
- The bent starting line shrinks row 11's residual and inflates MAD, keeping |u| small
- MASS::rlm() cannot fit data frames with more than 10 rows
::hint Think about which line produces the very first residuals on step 1 of IRLS.
::hint Remember |u| for row 11 was only 1.27 from OLS, even though the typo sits 74.4 kWh below the real pattern.

=== step === concept
## Escape the leverage trap with MM-estimation

To catch a high-leverage `x`-outlier, we need a starting line that ignores far-out `x` points before bisquare reweighting begins. In `MASS::rlm()`, setting `method = "MM"` (**MM-estimation**) swaps the fragile OLS start for a resistant initial fit built by searching random small subsets of the data so outlier-free subsets can anchor the line, then finishes with bisquare weights.

<img src="www/lesson-diagrams/Regression-That-Ignores-the-Outlier/mm-subset-anchor.webp" alt="Five rising ceramic vases on a wooden shelf with open charcoal corner brackets framing three emerald vases under a straight green bar, while a small low amber vase sits far outside on the right" data-caption="A clean emerald subset inside the brackets anchors the starting line, leaving the lone low amber typo outside and ignored." class="lesson-intuition-img">

```r
# Fit MM-estimation on the (100 kg, 15 kWh) typo dataset
library(MASS)
clay_lev <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 100)
kwh_lev <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5, 15.0)

set.seed(42)
lev_mm <- rlm(kwh_lev ~ clay_lev, method = "MM")

round(coef(lev_mm), 3)
#> (Intercept)    clay_lev 
#>       7.589       0.818
round(c(w11 = lev_mm$w[11], r11 = resid(lev_mm)[11]), 2)
#>    w11 r11.11 
#>   0.00 -74.43
```

Calling `set.seed(42)` makes the random subset search reproducible. `method = "MM"` recovers the true slope `0.818` kWh per kg (the clean 10-firing slope was `0.817`), sees row 11 sitting `-74.43` kWh below the real line, and sets `w[11] = 0.00`. (For production inference, `robustbase::lmrob` offers another implementation of MM-estimation with updated standard-error defaults.)

=== step === tryit
## Practice: resist the leverage typo with MM

The typo vectors `clay_lev` and `kwh_lev` (with row 11 at `100` kg, `15.0` kWh) are ready below, along with `set.seed(42)`.

Use `MASS` and `set.seed(42)` (both included below) to fit an MM-estimation model saved as `fit_mm` with `rlm()`, then index row 11 inside `fit_mm$w`.

```r
# Fit MM-estimation to catch the (100 kg, 15 kWh) typo
clay_lev <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 100)
kwh_lev <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5, 15.0)

library(MASS)
set.seed(42)
fit_mm <- rlm(kwh_lev ~ clay_lev, method = "____")
fit_mm$w[____]
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_mm)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:library|require)[ \\t]*[(][ \\t]*(?:\"MASS\"|\\x27MASS\\x27|MASS)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_mm[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:MASS::)?rlm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kwh_lev\\s*~\\s*clay_lev\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"MM\"|\\x27MM\\x27)|method[ \\t]*=[ \\t]*(?:\"MM\"|\\x27MM\\x27)\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?kwh_lev\\s*~\\s*clay_lev)(?:,\\s*[A-Za-z.][\\w.]*[ \\t]*=[ \\t]*[^,()]+)*\\s*[)])\\s*[)]|(?:(?:MASS::)?rlm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?kwh_lev\\s*~\\s*clay_lev\\s*,\\s*method[ \\t]*=[ \\t]*(?:\"MM\"|\\x27MM\\x27)|method[ \\t]*=[ \\t]*(?:\"MM\"|\\x27MM\\x27)\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?kwh_lev\\s*~\\s*clay_lev)(?:,\\s*[A-Za-z.][\\w.]*[ \\t]*=[ \\t]*[^,()]+)*\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(]\\s*(?:(?:base::)?round[ \\t]*[(]\\s*fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?(?:\\s*,\\s*\\d+)?\\s*[)]|(?:utils::)?tail[ \\t]*[(]\\s*fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?(?:\\s*,\\s*1)?\\s*[)]|fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?)\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(]\\s*fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?(?:\\s*,\\s*\\d+)?\\s*[)]|(?:utils::)?tail[ \\t]*[(]\\s*fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?(?:\\s*,\\s*1)?\\s*[)]|fit_mm\\$w(?:\\x5B[ \\t]*11[ \\t]*\\x5D)?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. method = \"MM\" catches the extra-zero typo in row 11, gives it weight 0, and recovers the 0.818 slope.", "no":"Load MASS, pass method = \"MM\" into rlm(kwh_lev ~ clay_lev, ...), save the result as fit_mm, and inspect row 11 of fit_mm$w."}
::hint The method string for MM-estimation is MM (in uppercase quotes).
::hint Row 11 holds the (100 kg, 15.0 kWh) typo.
::solution
```r
# Fit MM-estimation to catch the (100 kg, 15 kWh) typo
clay_lev <- c(10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 100)
kwh_lev <- c(14.5, 21.0, 21.2, 27.6, 26.8, 34.0, 33.4, 40.2, 39.8, 46.5, 15.0)

library(MASS)
set.seed(42)
fit_mm <- rlm(kwh_lev ~ clay_lev, method = "MM")
fit_mm$w[11]
```

=== step === concept
## Picking a fit and checking low weights

Match the regression estimator to the kind of bad point your data could hold:

| Situation | Method | What happens to the bad row |
|---|---|---|
| Clean data, no odd points | `lm()` (OLS) | Normal weights (`1`) on all rows |
| Vertical `y`-outlier, gentle cap wanted | `rlm(..., psi = psi.huber)` | Weight shrinks, small pull remains (`0.879` slope, `88` kWh case) |
| Vertical `y`-outlier, reject fully | `rlm(..., psi = psi.bisquare)` | Weight hits `0` once `abs(u) >= 4.685` in scaled units (`0.790` slope, `88` kWh case) |
| Possible high-leverage `x`-outlier | `rlm(..., method = "MM")` | Resistant start catches far-out `x` (`0.818` slope, `100` kg case) |

Robust regression does more than steady your slope. Always run a quick flag like `which(fit$w < 0.2)` afterward and read those rows in your kiln logbook: finding row 10 uncovers a stuck relay that needs repair, and finding row 11 catches a data-entry typo.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Venables, W. N., and Ripley, B. D. [MASS Package Index on CRAN](https://cran.r-project.org/package=MASS). Official package listing and reference manual for `rlm()` and built-in psi functions.
- [MASS rlm() Function Reference on rdrr.io](https://rdrr.io/cran/MASS/man/rlm.html). Arguments, default `psi.huber` and `psi.bisquare` definitions, and `method = "MM"` usage.
- UCLA OARC Statistical Methods and Data Analytics. [Robust Regression: R Data Analysis Examples](https://stats.oarc.ucla.edu/r/dae/robust-regression/). Worked walkthrough of IRLS, Huber weights, and bisquare weights in `MASS::rlm()`.
- Fox, J., and Weisberg, S. [An R Companion to Applied Regression: Online Appendices](https://www.john-fox.ca/Companion/). Background notes including the Robust Regression appendix.

=== step === complete
## Kiln slope recovered

You traced why squared error lets one vertical outlier hijack an OLS slope, computed Huber (`k = 1.345`) and Tukey bisquare (`c = 4.685`) weights from scaled residuals `u = r / s`, and verified base-R IRLS right alongside `MASS::rlm()`.

You also exposed the high-leverage `x`-outlier trap where default M-estimation bends with the typo, and escaped it with `method = "MM"` while inspecting low `$w` rows to spot real faults.
