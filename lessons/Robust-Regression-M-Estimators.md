---
title: "Advanced Regression Lesson 1: Robust Regression with M-Estimators"
description: "See how squared errors let one outlier tilt an OLS line, build Huber and Tukey M-estimator weights via IRLS, and inspect MASS::rlm() row weights without deleting data."
post_type: LESSON
catalog_blurb: "Fit outlier-resistant lines with M-estimators and audit row weights."
curriculum_id: "6.130.1"
course_id: "ds-reg-glm-expert"
course_title: "Advanced Regression and GLMs"
course_lesson: "1"
course_total: "13"
course_landing: "R-Advanced-Regression-Course.html"
course_prev: ""
course_next: "Robust-Regression-MM-and-Breakdown.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## Robust Regression with M-Estimators

<img src="www/lesson-scenes/Robust-Regression-M-Estimators.webp" alt="Two neat emerald solar panels resting level on a timber trestle frame while one oversized cracked amber panel with a spark tilts sharply upward on the right, bending the rail out of alignment" class="lesson-scene-img">

A city solar-maintenance crew tracks monthly electricity output against panel area across 15 residential roofs. Normal panels add roughly 15 kWh a month for every extra square meter.

On one roof, a faulty inverter records an output 800 kWh too high. That single bad reading drags an ordinary regression slope from 15 up to 35 kWh per square meter, inflating quotes for every homeowner.

Silently deleting bad rows breaks the crew's audit trail, yet leaving that reading untreated ruins the fit.

How do you fit an honest line that resists extreme readings while keeping every row visible in the record?

=== step === concept
## Meet the 15 Solar Roofs

Before fitting any model, look at the raw data. Toggle between `point` and `line` to see the 14 normal roofs lined up in a steady climb while Roof #15 jumps sharply upward at 24 sqm (`24m`).

::widget chart-plotter {"data":[{"x":"10m","y":165,"fill":"normal"},{"x":"11m","y":190,"fill":"normal"},{"x":"12m","y":198,"fill":"normal"},{"x":"13m","y":224,"fill":"normal"},{"x":"14m","y":229,"fill":"normal"},{"x":"15m","y":250,"fill":"normal"},{"x":"16m","y":254,"fill":"normal"},{"x":"17m","y":286,"fill":"normal"},{"x":"18m","y":288,"fill":"normal"},{"x":"19m","y":301,"fill":"normal"},{"x":"20m","y":315,"fill":"normal"},{"x":"21m","y":345,"fill":"normal"},{"x":"22m","y":349,"fill":"normal"},{"x":"23m","y":368,"fill":"normal"},{"x":"24m","y":1180,"fill":"faulty log"}],"geoms":["point","line"],"x":"sqm","y":"kwh","code":{"point":"ggplot(roofs, aes(sqm, kwh, color = status)) +\n  geom_point(size = 3)","line":"ggplot(roofs, aes(sqm, kwh)) +\n  geom_line(aes(group = 1)) +\n  geom_point()"}}

Every normal roof between 10 and 23 sqm produces between 165 and 368 kWh. Only Roof #15 breaks away from the straight pattern.

=== step === quiz
## Spot the Honest Output

Normal roofs follow roughly `20 + 15 * sqm` kWh per month, and Roof #14 (23 sqm) produced 368 kWh. Slide to what a healthy 24 sqm roof should normally produce.

::slider-guess {"gate":true, "min":300, "max":1200, "step":10, "start":600, "answer":380, "tol":40, "label":"Expected monthly output for a normal 24 sqm roof", "unit":" kWh", "ok":"Right on target. At 24 sqm, 20 + 15(24) equals 380 kWh, so the logged 1,180 kWh is an 800 kWh vertical jump.", "no":"Plug sqm = 24 into 20 + 15(sqm), or add roughly 15 kWh to Roof #14's 368 kWh."}
::hint Start from Roof #14 at 368 kWh and add one extra square meter (about 15 kWh).
::hint Calculate 20 + 15 * 24 directly.

=== step === concept
## Why Squaring Turns One Typo Into a Magnet

Knowing a healthy 24 sqm roof sits near 380 kWh shows why ordinary least squares (OLS, `lm()`) gets pulled off track: it picks the line with the smallest sum of squared residuals (**SSE**). A **residual** is a roof's vertical miss: observed `kwh` minus predicted `kwh`.

Look at what squaring does to a small miss versus Roof #15's +800 kWh miss from the healthy baseline (380 kWh) before OLS twists upward:

| Roof error | Residual (kWh) | Squared residual |
| --- | ---: | ---: |
| Typical normal roof | 10 | 100 |
| Faulty Roof #15 | 800 | 640,000 |

Run `lm()` on all 15 roofs in interactive R to see how much of the total squared error comes from Roof #15 alone.

```r
# Fit ordinary least squares (OLS) and inspect Roof #15's share of SSE
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)
fit_ols <- lm(kwh ~ sqm, data = roofs)
r_ols <- residuals(fit_ols)
round(coef(fit_ols), 2)
#> (Intercept)         sqm
#>     -265.90       35.02
round(100 * r_ols[15]^2 / sum(r_ols^2), 1)
#>   15
#> 75.8
```

The printed fit confirms the damage: the slope jumps to 35.02 kWh/sqm and the intercept collapses to -265.90 kWh, yet Roof #15 still drives 75.8% of total squared error.

=== step === quiz
## Predict the Squared Penalty Ratio

Before running this snippet, predict the single number it prints.

::predict {"correct":3, "gate":true, "code":"r_small <- 10; r_big <- 800; r_big^2 / r_small^2", "ok":"Exactly right. An 80x larger residual becomes 80 squared = 6,400x larger when squared, which is why OLS sacrifices the 14 normal roofs to shrink Roof #15.", "no":"Square both residuals first: 10^2 = 100 and 800^2 = 640,000, then divide."}
- 80
- 640
- 6400
::hint Remember to square 800 and square 10 before dividing.

=== step === concept
## See What One Bad Row Does to the Line

To see what a 6,400x squared penalty looks like on the data, here are all 15 roofs with three fitted lines drawn across panel area from 10 to 24 sqm: OLS (`lm()`), and two outlier-resistant lines we will build next (Huber and Tukey).

<img src="www/lesson-diagrams/Robust-Regression-M-Estimators/ols-vs-robust-lines.svg" alt="Scatterplot of 15 solar roofs comparing the tilted OLS line at slope 35.0 against Huber at 15.4 and Tukey at 15.1, with Roof 15 rising +800 kWh above 380 kWh" class="lesson-diagram">

That +800 kWh jump pulls the right end of the OLS line sharply upward, tilting the slope from 15.0 to 35.0 kWh/sqm and pushing the intercept down to -265.9 kWh. For a normal 10 sqm roof, OLS quotes just 84 kWh (really about 170 kWh); for a normal 24 sqm roof, it quotes 575 kWh (really about 380 kWh).

Deleting Roof #15 would fix the slope, but erasing rows silently hides a broken inverter from anyone auditing the spreadsheet.

=== step === concept
## Replace Equal Trust With Residual Weights

Instead of deleting rows, suppose every roof carries a **weight** between 0 and 1. A weight of 1 gives a row full voice in choosing the line; 0.5 gives half voice; 0 silences it while leaving the row right inside the table.

An **M-estimator** replaces OLS's equal weight of 1 with weights driven by each roof's residual. Normal roofs close to the line keep full or near-full weight, while an extreme miss loses weight automatically.

| Method | Weight for a huge residual | Keeps Roof #15 in table? |
| --- | --- | --- |
| OLS (`lm()`) | Always 1 | Yes, but breaks the slope |
| Delete row manually | Dropped before fitting | No, breaks the audit trail |
| M-estimator | Lowered toward 0 (or to 0) | Yes, and flags the row |

Next, we will build a residual yardstick so those weight rules work on any dataset's scale.

=== step === quiz
## Why Weight Instead of Deleting?

Your solar crew wants accurate homeowner quotes and a clean record of broken meters. Why is down-weighting Roof #15 better than deleting the row?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Keeping every row with an explicit weight gives an honest slope and leaves a transparent trail pointing straight to the faulty inverter.", "no":"Think about both goals at once: protecting the slope from the +800 kWh typo and preserving the spreadsheet record for auditing."}
- Deleting rows makes `lm()` automatically repair the faulty inverter log
- Low weight stops the bad reading from hijacking the slope while keeping Roof #15 visible for audit
- Down-weighting forces every roof to have the exact same residual
::hint Ask yourself which option protects both the fitted line and the audit trail.

=== step === concept
## Measuring Spread With Rescaled MAD

::prose-only short numerical walkthrough of rescaled MAD from five residuals

A fixed raw cutoff like "50 kWh" breaks across datasets with different noise scales or units, so we first need a typical spread `s` that ignores one extreme typo.

Take five residuals `r = c(-5, -2, 3, 6, 800)`. Squaring makes `sd()` explode to 357.6 (about 358), while taking magnitudes gives `abs(r) = (5, 2, 3, 6, 800)`, sorted to `(2, 3, 5, 6, 800)` with a middle value of 5.

The **rescaled MAD** (median absolute deviation around 0) turns that middle value into a spread estimate: `s = median(abs(r)) / 0.6745 = 5 / 0.6745 = 7.41` (about 7.4), where dividing by `0.6745` matches `sd()` on clean bell-shaped residuals.

=== step === concept
## Turning Residuals Into Standardized Scores

::prose-only short division example converting residuals into standardized scores

With a stable spread `s = 7.41` in hand, divide the signed residuals `c(-5, -2, 3, 6, 800)` by `7.41` to get `(-0.67, -0.27, 0.40, 0.81)` and `800 / 7.41` (about `108`). Each rescaled value is a **standardized residual**, `u = r / s`.

Ignoring sign gives the magnitude `|u| = |r| / s` (`0.67, 0.27, 0.40, 0.81`, and about `108`), written `abs(u)` in R. All four normal misses stay below `1`, while the `800` typo jumps well past `100`.

Putting residuals on that shared yardstick cleanly separates a faulty log from normal variation on any scale.

=== step === quiz
## Why Rescaled MAD Beats sd()

For the five residuals `c(-5, -2, 3, 6, 800)`, `sd()` jumps to 358 while rescaled MAD stays at 7.4. Why does rescaled MAD give a better yardstick `s` for scaling residuals?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The median depends on the middle value rather than the squared magnitude of 800, so rescaled MAD keeps s anchored to the typical residuals.", "no":"Compare what each formula does to the single 800 miss: sd() squares it before averaging, whereas median(abs(r)) only cares about the middle distance."}
- Rescaled MAD squares the 800 miss before taking the average
- The median ignores how extreme the single 800 miss is, keeping s near typical residuals
- Dividing by 0.6745 sets the largest residual equal to zero
::hint Ask which statistic changes barely at all when you replace 6 with 800.
::hint Remember that 0.6745 only rescales the median to match sd() on bell-shaped residuals.

=== step === concept
## Why Initial Spread Starts High on Our 15 Roofs

Now apply that same yardstick to our 15 solar roofs instead of the five toy residuals.

Because the starting OLS line is already tilted by Roof #15, even normal roofs miss badly (for example, OLS predicts 84 kWh vs ~170 kWh expected at 10 sqm).

From those starting residuals `r_ols`, rescaled MAD `median(abs(r_ols)) / 0.6745` still starts high at 113.4 kWh, though well below `sd(r_ols)` at 185.9 kWh. Once we update weights in rounds ahead, the line will tilt back toward the 14 normal roofs, and `s` will shrink right alongside their residuals.

=== step === concept
## Huber and Tukey Weight Curves

Now we turn each standardized score `|u| = |r / s|` into a weight between 0 and 1. Follow the three curves from left to right as `|u|` grows larger.

<img src="www/lesson-diagrams/Robust-Regression-M-Estimators/huber-vs-tukey-weights.svg" alt="Weight curves showing OLS flat at 1.0, Huber dipping after k equals 1.345 without hitting zero (0.013 at Roof 15), and Tukey bisquare dropping to exact 0 at c equals 4.685" class="lesson-diagram">

OLS stays flat at 1 no matter how extreme a miss becomes. Huber stays at 1 near zero, then bends down and tapers smoothly toward 0 without ever touching it, while Tukey bisquare bends faster and drops all the way to exact 0.

The cutoff markers `k = 1.345` and `c = 4.685` shown above are unpacked on the next slide.

=== step === concept
## Exact Weight Rules and Default Cutoffs

Compare all three weight rules at `abs(u)` = 2, 5, and ~101 (a typical value for Roof #15 once the line settles near the 14 normal roofs, where `|u|` passes 100 in the updating rounds ahead):

| Standardized miss `abs(u)` | OLS | Huber (`k = 1.345`) | Tukey (`c = 4.685`) |
| ---: | ---: | ---: | ---: |
| 2 | 1.000 | 0.672 | 0.669 |
| 5 | 1.000 | 0.269 | 0.000 |
| ~101 (Roof #15) | 1.000 | 0.013 | 0.000 |

- **OLS**: weight is always 1, regardless of how large `|u|` becomes.
- **Huber** (default cutoff `k = 1.345`): weight stays 1 when `|u| <= 1.345`, then falls smoothly as `k / |u|`, assigning `0.013` at `|u| = 101` without ever hitting 0.
- **Tukey bisquare** (default cutoff `c = 4.685`): when `|u| < 4.685`, weight follows `(1 - (u / c)^2)^2` (squaring already drops the minus sign on negative residuals); once `|u| >= 4.685`, weight is set to exact 0.

Those defaults (`1.345` and `4.685`) keep both methods nearly as efficient as OLS, meaning their estimates stay nearly as tight as OLS when no outliers exist.

=== step === quiz
## Match Each Rule to Its Weight Behavior

Match each estimation rule to how it treats a huge vertical outlier.

::match {"gate":true, "prompt":"Match each rule to its weight behavior:", "pairs":[["OLS","Always gives weight 1, even to extreme residuals"],["Huber","Shrinks weights for large residuals smoothly toward 0, never hitting 0"],["Tukey bisquare","Drops extreme residuals all the way to weight 0"]], "ok":"Spot on. OLS never down-weights, Huber tapers toward zero without touching it, and Tukey bisquare silences extreme misses at exact zero.", "no":"Look back at the Roof #15 row (|u| = 101) in the table on the previous slide: which rule stayed at 1.000, which fell to 0.013, and which landed on exact 0?"}
::hint Remember which rule drops all the way to 0 past |u| = 4.685.

=== step === concept
## Compute the Weight Update in Base R

Both weight rules translate directly into one line of base R. For Huber, `pmin()` (which takes the element-by-element minimum, unlike `min()`) caps the ratio `k / abs(u)` at 1 so small residuals keep full weight.

For Tukey bisquare, `ifelse(condition, value_if_true, value_if_false)` checks each element, applies the smooth curve inside `c_val` (named `c_val` so it does not clash with R's `c()` function), and sets anything at or beyond `c_val` to exact 0.

Run both formulas on five test values of `u` (remembering `abs(u)` so negative residuals behave identically to positive ones).

```r
# Test Huber and Tukey bisquare weight formulas on five standardized residuals
u <- c(0.5, 1.345, 2.5, 4.685, 10)
k <- 1.345
c_val <- 4.685
w_huber <- pmin(1, k / abs(u))
w_tukey <- ifelse(abs(u) < c_val, (1 - (u / c_val)^2)^2, 0)
data.frame(u = u, w_huber = round(w_huber, 3), w_tukey = round(w_tukey, 3))
#>        u w_huber w_tukey
#> 1  0.500   1.000   0.977
#> 2  1.345   1.000   0.842
#> 3  2.500   0.538   0.512
#> 4  4.685   0.287   0.000
#> 5 10.000   0.134   0.000
```

At `u = 1.345`, Huber is right at its edge and still assigns 1.000. At `u = 4.685`, Tukey hits exact 0.000, while Huber stays positive even out at `u = 10` (0.134).

=== step === tryit
## Try It: Compute Huber and Tukey Weights

Fill in the two `____` blanks to compute Huber weights (`w_huber`) with `pmin()` and `abs()`, and Tukey bisquare weights (`w_tukey`) with `ifelse()` and `abs()`.

```r
# Compute Huber (k = 1.345) and Tukey bisquare (c = 4.685) weights
u <- c(0.8, 2.0, 5.0)
k <- 1.345
c_val <- 4.685

w_huber <- ____
w_tukey <- ____

data.frame(u = u, w_huber = round(w_huber, 3), w_tukey = round(w_tukey, 3))
```

::check {"regex":"^(?=[\\s\\S]*\\bw_huber\\b)(?=[\\s\\S]*\\bw_tukey\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:k[ \\t]*(?:<-|=)(?![=])(?![ \\t]*1\\.3450*(?![0-9.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|c_val[ \\t]*(?:<-|=)(?![=])(?![ \\t]*4\\.6850*(?![0-9.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:w_huber[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w_huber[ \\t]*(?:<-|=)(?![=])|w_tukey[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*w_tukey[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_huber[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?pmin\\s*[(]\\s*(?:1(?:\\.0+)?\\s*,\\s*(?:k|1\\.3450*)[ \\t]*/[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|(?:k|1\\.3450*)[ \\t]*/[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]\\s*,\\s*1(?:\\.0+)?)\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)][ \\t]*<=?[ \\t]*(?:k|1\\.3450*)|(?:k|1\\.3450*)[ \\t]*>=?[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)])\\s*,\\s*1(?:\\.0+)?\\s*,\\s*(?:k|1\\.3450*)[ \\t]*/[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)][ \\t]*>=?[ \\t]*(?:k|1\\.3450*)|(?:k|1\\.3450*)[ \\t]*<=?[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)])\\s*,\\s*(?:k|1\\.3450*)[ \\t]*/[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]\\s*,\\s*1(?:\\.0+)?)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_tukey[ \\t]*(?:<-|=)[ \\t]*(?:base::)?ifelse\\s*[(]\\s*(?:(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)][ \\t]*<=?[ \\t]*(?:c_val|4\\.6850*)|(?:c_val|4\\.6850*)[ \\t]*>=?[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)])\\s*,\\s*(?:[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)][ \\t]*\\*[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)])\\s*,\\s*0(?:\\.0+)?|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)][ \\t]*>=?[ \\t]*(?:c_val|4\\.6850*)|(?:c_val|4\\.6850*)[ \\t]*<=?[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)])\\s*,\\s*0(?:\\.0+)?\\s*,\\s*(?:[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)][ \\t]*\\*[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)[ \\t]*[)](?:\\^[ \\t]*2|\\*\\*[ \\t]*2)|(?:(?:base::)?abs[ \\t]*[(][ \\t]*u[ \\t]*[)]|u)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2)[ \\t]*/[ \\t]*(?:c_val|4\\.6850*)(?:\\^[ \\t]*2|\\*\\*[ \\t]*2))[ \\t]*[)]))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Exact match. Huber uses pmin(1, k / abs(u)) so weights stay positive above 1.345, while Tukey uses ifelse() to drop weights to exact 0 at and beyond 4.685.","no":"Check both formulas: Huber needs pmin(1, k / abs(u)) with k = 1.345, and Tukey needs ifelse(abs(u) < c_val, (1 - (u / c_val)^2)^2, 0) with c_val = 4.685."}
::hint For Huber, cap k divided by abs(u) at 1 using pmin().
::hint For Tukey, return (1 - (u / c_val)^2)^2 when abs(u) < c_val, and 0 otherwise.
::solution
```r
# Compute Huber (k = 1.345) and Tukey bisquare (c = 4.685) weights
u <- c(0.8, 2.0, 5.0)
k <- 1.345
c_val <- 4.685

w_huber <- pmin(1, k / abs(u))
w_tukey <- ifelse(abs(u) < c_val, (1 - (u / c_val)^2)^2, 0)

data.frame(u = u, w_huber = round(w_huber, 3), w_tukey = round(w_tukey, 3))
```

=== step === concept
## Why Weights Must Update in a Loop (IRLS)

There is a chicken-and-egg catch: to compute honest weights, you need residuals from the honest line; to fit the honest line, you need the weights.

**Iteratively reweighted least squares (IRLS)** solves that by looping. Start with equal weights of 1, fit a weighted line with `lm(..., weights = w)`, measure the residuals and rescaled MAD `s`, update the weights, and repeat until the slope settles. The `if` check with `cat(sprintf(...))` only prints progress rows for selected rounds.

```r
# Run 10 rounds of Huber IRLS by hand on the 15 solar roofs
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)
w <- rep(1, nrow(roofs))
for (iter in 1:10) {
  fit_w <- lm(kwh ~ sqm, data = roofs, weights = w)
  r <- residuals(fit_w)
  s <- median(abs(r)) / 0.6745
  w <- pmin(1, 1.345 / abs(r / s))
  if (iter %in% c(1, 2, 3, 5, 10)) {
    cat(sprintf("iter %2d | slope = %5.2f | s = %6.2f | w_roof15 = %.3f\n",
                iter, coef(fit_w)[2], s, w[15]))
  }
}
#> iter  1 | slope = 35.02 | s = 113.40 | w_roof15 = 0.252
#> iter  2 | slope = 21.38 | s =  37.24 | w_roof15 = 0.068
#> iter  3 | slope = 16.85 | s =  14.92 | w_roof15 = 0.026
#> iter  5 | slope = 15.48 | s =   8.45 | w_roof15 = 0.014
#> iter 10 | slope = 15.41 | s =   7.85 | w_roof15 = 0.013
```

Round 1 starts at OLS (slope 35.02), where an inflated `s` of 113.40 keeps Roof #15's weight at 0.252 (its initial tilted OLS residual is about 605 kWh, not 800 kWh, since the line already bent partway up toward it).

Each later round pulls the line closer to normal roofs, shrinks `s` down to 7.85 kWh, and pushes `|u|` past 100 until round 10 settles at slope 15.41 and weight 0.013.

=== step === quiz
## Put One IRLS Round in Order

Arrange the four steps inside a single round of IRLS from first to last.

::reorder {"gate":true, "prompt":"Drag the four steps into the order one IRLS round executes them:", "ok":"Correct. You always fit with current weights first, inspect residuals, rescale them with MAD, and then compute new weights for the next pass.", "no":"Follow the data flow: you need a fitted line before you have residuals, and residuals before you have s and new weights."}
- Fit a weighted line using the current row weights
- Compute each row residual from that fitted line
- Estimate the typical spread s with rescaled MAD
- Update each row weight from its standardized residual r / s
::hint Start with the step that consumes the current weights vector w.

=== step === concept
## Fit Huber and Tukey With MASS::rlm()

You just coded IRLS yourself. In day-to-day R work, `rlm()` from the `MASS` package runs that exact loop for you: pass `psi` (the argument that chooses the weight function, passed without parentheses) as `psi.huber` (default `k = 1.345`) or `psi.bisquare` (default `c = 4.685`).

Because `rlm()` stores each row's final weight in `$w`, you can read Roof #15's weight straight from `fit_huber$w[15]` and `fit_tukey$w[15]`.

```r
# Compare OLS, Huber, and Tukey bisquare using MASS::rlm()
library(MASS)
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)
fit_ols <- lm(kwh ~ sqm, data = roofs)
fit_huber <- rlm(kwh ~ sqm, data = roofs, psi = psi.huber)
fit_tukey <- rlm(kwh ~ sqm, data = roofs, psi = psi.bisquare)
data.frame(
  method = c("OLS", "Huber", "Tukey"),
  intercept = round(c(coef(fit_ols)[1], coef(fit_huber)[1], coef(fit_tukey)[1]), 1),
  slope = round(c(coef(fit_ols)[2], coef(fit_huber)[2], coef(fit_tukey)[2]), 2),
  w_roof15 = round(c(1, fit_huber$w[15], fit_tukey$w[15]), 3)
)
#>   method intercept slope w_roof15
#> 1    OLS    -265.9 35.02    1.000
#> 2  Huber      15.2 15.41    0.013
#> 3  Tukey      20.2 15.06    0.000
```

Notice Huber lands at slope 15.41 (matching our hand-built loop!) and intercept 15.2, while Tukey lands right on slope 15.06 and intercept 20.2 near the healthy ~20 kWh baseline, unlike OLS's collapsed -265.9 kWh intercept. In the `w_roof15` column, OLS leaves Roof #15 at `1.000`, Huber drops it to `0.013`, and Tukey sets it to `0.000`.

=== step === concept
## Why a 1-kWh Nudge Scales With `2 * r`, Not `r^2`

Huber left Roof #15 at weight `0.013` instead of Tukey's `0.000`, so could an even bigger typo still drag Huber off course?

A row's pull depends on how much total error drops when you nudge the line 1 kWh closer to it.

| Starting residual `r` | After 1-kWh nudge | Drop in `r^2` | Approximate `2 * r` |
| ---: | ---: | --- | ---: |
| `10` | `9` | `100` to `81` (down `19`) | `20` |
| `800` | `799` | `640,000` to `638,401` (down `1,599`) | `1,600` |

Notice the contrast with the squared-penalty table earlier. Total squared error (`r^2`) is 6,400x bigger for `800` than for `10`, while the drop from nudging the line 1 kWh closer to a positive miss grows like `2 * r` (about 80x bigger).

=== step === concept
## Why Weighted Least Squares Pull Scales With `w * r`

::prose-only short step scaling the 1-kWh drop by row weight w

Multiply each row's squared error by its weight `w`, so a 1-kWh shift drops `w * r^2` by about `2 * w * r`.

Because every row shares that same factor of `2`, each row's pull scales with `w * r`, not `w * r^2`. Vertical shifting stops once upward and downward `w * r` pulls cancel, just as plain OLS (`w = 1`) settles when signed residuals `r` balance.

=== step === quiz
## Spot What Scales a Row's Pull

In weighted least squares, each row carries weight `w` and residual `r`. What quantity does a row's pull from a tiny vertical shift scale with?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A 1-kWh shift drops w times r^2 by about 2 times w times r, and since every row shares the 2, pull scales with w times r.", "no":"Compare the total penalty (w times r^2) against the drop from shifting the line 1 kWh: only the drop drives how hard a row pulls."}
- `w * r^2`
- `w * r`
- `r^2`
::hint Think about the drop in `w * r^2` from a 1-kWh shift, not the total squared error.
::hint Drop the shared factor of `2` from `2 * w * r`.

=== step === concept
## Roof #15's Effective Pull Under Huber

::prose-only weighted residual calculation comparing Roof #15 with a normal roof

Now apply `w * r` to Roof #15 using Huber's fitted line (`15.2 + 15.41 * sqm`). At `sqm = 24`, its miss is `1180 - (15.2 + 15.41 * 24)`, about `+795 kWh`.

Multiplying by its unrounded Huber weight (`0.0133`) gives a weighted residual (`w * r`) of about `10.6 kWh` (`0.0133 * 795`), leaving a modest steady pull instead of erasing it like Tukey's `0.000`.

Compare that with a typical normal roof (`w = 1`, `r` around `10 kWh`), pulling at about `10 kWh`. Under Huber, Roof #15's pull is barely larger than one normal roof's miss.

=== step === concept
## Why Huber's Cap Never Grows

::prose-only one-step algebra showing why Huber's pull stays capped

That roughly 10.6 kWh pull acts as a cap that never depends on how huge the outlier grows. When `|r / s| > k`, Huber assigns weight `w = k / |r / s|`, so multiplying by `r` cancels out the outlier's size for a positive miss (where `r / |r| = 1`):

`w * r = (k / |r / s|) * r = (k * s / |r|) * r = k * s`

Using the final spread estimate that `rlm()` stores in `fit_huber$s` (`7.86` kWh, `0.01` kWh above the `7.85` kWh printed in the 10-round loop earlier), `k * s = 1.345 * 7.86` gives about `10.6 kWh`, matching `0.0133 * 795`.

Even if Roof #15 read `10,000 kWh` instead of `1,180`, for that same stable `s` the pull still stays capped at `k * s`, about `10.6 kWh`.

=== step === quiz
## Check Which Statements Hold True

Select every statement that accurately describes the fits you just saw on the 15 solar roofs.

::multi-select {"correct":[1,3], "gate":true, "ok":"Well spotted. Both M-estimators keep all 15 rows in the dataset; Huber retains Roof #15 at weight 0.013, while Tukey drops it to exact 0.", "no":"Remember what separates M-estimators from manual deletion and from OLS: no row is deleted, and OLS keeps every weight fixed at 1."}
- Huber keeps Roof #15 in the fit with a small non-zero weight near 0.013
- MASS::rlm() deletes rows whose weight drops below 0.5
- Tukey bisquare gives Roof #15 weight 0, removing its pull on the slope
- OLS automatically reduces Roof #15's weight when its residual is huge
::hint Two statements are true: one about Huber and one about Tukey bisquare.

=== step === concept
## Audit Flagged Rows Using fit$w

Every object returned by `rlm()` stores its final row weights in `$w` in the same row order as your data frame. That turns the model itself into an automated data-quality audit.

Instead of deleting suspicious readings by hand, attach `fit_huber$w` and `fit_tukey$w` to the roof table and filter for low weights to hand the crew a concrete inspection list.

```r
# Attach M-estimator weights and surface flagged roofs without deleting data
library(MASS)
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)
fit_huber <- rlm(kwh ~ sqm, data = roofs, psi = psi.huber)
fit_tukey <- rlm(kwh ~ sqm, data = roofs, psi = psi.bisquare)
audit <- data.frame(
  roof = roofs$roof,
  sqm = roofs$sqm,
  kwh = roofs$kwh,
  w_huber = round(fit_huber$w, 3),
  w_tukey = round(fit_tukey$w, 3)
)
audit[audit$w_tukey < 0.5, ]
#>    roof sqm  kwh w_huber w_tukey
#> 15   15  24 1180   0.013       0
```

Rows 1 to 14 are hidden by the `< 0.5` filter (a practical audit threshold, not a fixed rule), and the trailing comma in `audit[audit$w_tukey < 0.5, ]` keeps all columns; print `audit` to inspect all 15 rows.

All 14 normal roofs keep Huber weights of 1.000 and Tukey weights between 0.859 and 0.996, so only Roof #15 trips the filter for inverter inspection while every row stays intact in the log.

=== step === tryit
## Try It: Fit Tukey and Flag Low-Weight Roofs

Complete the two `____` blanks to fit a Tukey bisquare M-estimator with `rlm()` and `psi.bisquare`, then flag every row whose weight in `fit_tukey$w` is below `0.5`.

```r
# Fit a Tukey bisquare M-estimator and flag roofs with weight below 0.5
library(MASS)
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)

fit_tukey <- rlm(kwh ~ sqm, data = roofs, psi = ____)
flagged <- roofs[____ < 0.5, ]
flagged
```

::check {"regex":"^(?=[\\s\\S]*\\bfit_tukey\\b)(?=[\\s\\S]*\\bflagged\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_tukey[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_tukey[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*flagged[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*flagged[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*flagged[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_tukey\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_tukey[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_tukey[ \\t]*(?:<-|=)[ \\t]*(?:MASS::)?rlm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*sqm[ \\t]*,[ \\t]*(?:(?:data[ \\t]*=[ \\t]*)?roofs[ \\t]*,[ \\t]*psi[ \\t]*=[ \\t]*(?:(?:MASS::)?psi\\.bisquare|[\"']psi\\.bisquare[\"'])|psi[ \\t]*=[ \\t]*(?:(?:MASS::)?psi\\.bisquare|[\"']psi\\.bisquare[\"'])[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*roofs)(?:[ \\t]*,[ \\t]*c[ \\t]*=[ \\t]*4\\.6850*)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*flagged[ \\t]*(?:<-|=)[ \\t]*(?:roofs[ \\t]*\\x5B[ \\t]*(?:(?:fit_tukey\\$w|fit_tukey\\x5B\\x5B[ \\t]*[\"']w[\"'][ \\t]*\\x5D\\x5D)[ \\t]*<=?[ \\t]*0?\\.50*(?![0-9.])|0?\\.50*(?![0-9.])[ \\t]*>=?[ \\t]*(?:fit_tukey\\$w|fit_tukey\\x5B\\x5B[ \\t]*[\"']w[\"'][ \\t]*\\x5D\\x5D))[ \\t]*,[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*roofs[ \\t]*,[ \\t]*(?:(?:fit_tukey\\$w|fit_tukey\\x5B\\x5B[ \\t]*[\"']w[\"'][ \\t]*\\x5D\\x5D)[ \\t]*<=?[ \\t]*0?\\.50*(?![0-9.])|0?\\.50*(?![0-9.])[ \\t]*>=?[ \\t]*(?:fit_tukey\\$w|fit_tukey\\x5B\\x5B[ \\t]*[\"']w[\"'][ \\t]*\\x5D\\x5D))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. rlm() fitted the Tukey bisquare model with every row still present, and fit_tukey$w < 0.5 surfaced Roof #15 (weight 0) for inspection.","no":"Pass psi = psi.bisquare to rlm(), then subset roofs using fit_tukey$w < 0.5 to flag low-weight observations."}
::hint Pass the Tukey weight function name psi.bisquare without parentheses.
::hint Read the final weights directly from the fitted object using fit_tukey$w.
::solution
```r
# Fit a Tukey bisquare M-estimator and flag roofs with weight below 0.5
library(MASS)
roofs <- data.frame(
  roof = 1:15,
  sqm = 10:24,
  kwh = c(165, 190, 198, 224, 229, 250, 254, 286, 288, 301, 315, 345, 349, 368, 1180)
)

fit_tukey <- rlm(kwh ~ sqm, data = roofs, psi = psi.bisquare)
flagged <- roofs[fit_tukey$w < 0.5, ]
flagged
```

=== step === quiz
## Lock In the M-Estimator Rule

Complete the summary with the two missing terms.

::fill-blank {"gate":true, "prompt":"An M-estimator keeps every row in the data and runs ___ to assign weights: Huber shrinks weights for extreme residuals toward zero without hitting it, while ___ drops extreme residuals all the way to weight zero.", "blanks":["IRLS","Tukey bisquare"], "bank":["IRLS","Tukey bisquare","OLS","deleting rows"], "ok":"Nailed it. IRLS updates residual weights across passes, and Tukey bisquare drops extreme residuals all the way to weight zero while leaving every row visible for audit.", "no":"First blank: the looping algorithm that updates row weights each pass. Second blank: the rule that reaches weight 0 at |u| = 4.685."}
::hint Think of the 4-letter name for iteratively reweighted least squares.
::hint Match the weight rule that hit exact 0 at c = 4.685.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R MASS package documentation: rlm()](https://stat.ethz.ch/R-manual/R-devel/library/MASS/html/rlm.html) - official reference for `rlm()`, `psi.huber`, `psi.bisquare`, and default tuning constants.
- [UCLA OARC Stats: Robust Regression in R](https://stats.oarc.ucla.edu/r/dae/robust-regression/) - practical walkthrough comparing `lm()` and `MASS::rlm()` with weight inspection.
- [Fox and Weisberg: Robust Regression in R (PDF appendix)](https://www.john-fox.ca/Companion/appendices/Appendix-Robust-Regression.pdf) - clear explanation of M-estimation, Huber and bisquare weights, and IRLS.
- [Huber (1964): Robust Estimation of a Location Parameter](https://projecteuclid.org/euclid.aoms/1177703732) - the foundational paper introducing Huber M-estimators.

=== step === complete
## Lesson Complete

You saw why OLS's squared residual penalty lets one +800 kWh typo on Roof #15 tilt the slope from 15.0 to 35.0 kWh/sqm, and contrasted equal weights (OLS) with Huber (smoothly approaching zero) and Tukey bisquare (exact zero at and past 4.685).

You verified both weight formulas in base R, traced an IRLS loop settling onto 15.41 kWh/sqm, fitted both models with `MASS::rlm()`, and used `fit$w` to flag Roof #15 without silently deleting any row.
