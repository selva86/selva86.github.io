---
title: "Experimental Design and A/B Testing Lesson 7: Response-Surface and Optimal Designs"
description: "Find the peak of a curved two-factor outcome with a 13-run Central Composite Design instead of a 25-run grid, and pick D-optimal subsets when constraints block a corner."
catalog_blurb: "Find curved peaks with fewer runs, even under constraints."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.7"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "7"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "A-B-Tests-and-the-Cost-of-Peeking"
course_next: "Writing-Down-the-Analysis-Before-the-Data"
webr: true
mathjax: false
target_minutes: "14"
---

=== step === cover
## Response-Surface and Optimal Designs

<img src="www/lesson-scenes/Finding-the-Best-Settings-with-Fewer-Runs.svg" alt="A stoneware kiln shelf arching upward to a glossy emerald test tile in the center while dull clay tiles sit low on the outer corners and one corner tile is cracked with amber heat damage" class="lesson-scene-img">

A small ceramics studio wants the glossiest emerald glaze for its stoneware mugs. Two kiln dials steer the finish: firing temperature and hold time at peak heat.

Testing every combo on a 5-by-5 grid takes 25 full-day kiln firings. Yet testing only the four low-and-high corner combinations missed the glossiest mugs, which sat somewhere between the low and high dial settings.

How can the studio locate the curved peak of glaze gloss in roughly half the kiln runs, and still adapt when high heat plus a long hold blisters the clay?

=== step === concept
## Coding Kiln Dials as -1, 0, and +1

Degrees Celsius and minutes live on very different scales. Before planning runs, we translate each dial to **coded factors** centered at zero: `-1` for low, `0` for the middle, and `+1` for high.

| Dial | Low (-1) | Center (0) | High (+1) | Half-step |
|---|---:|---:|---:|---:|
| Temperature (`x1`) | 1200 C | 1220 C | 1240 C | 20 C |
| Hold time (`x2`) | 20 min | 30 min | 40 min | 10 min |

Subtract the center and divide by the **half-step** (the distance from center to low or high): `x1 = (temp - 1220) / 20` and `x2 = (hold - 30) / 10`. Putting both dials on the same unitless ruler keeps distances and model formulas symmetric.

=== step === concept
## Four Corners Alone Hide a Peak

Suppose the studio fires the four corners of the coded box (`x1` and `x2` at `-1` or `+1`) plus five repeated firings right at the center `(0, 0)`.

| Run type | `x1` (Temp) | `x2` (Hold) | Gloss (0 to 100) |
|---|---:|---:|---:|
| Corner | -1 | -1 | 72.6 |
| Corner | +1 | -1 | 86.0 |
| Corner | -1 | +1 | 72.8 |
| Corner | +1 | +1 | 77.9 |
| Center (5 runs) | 0 | 0 | 90.3, 89.9, 91.2, 89.9, 91.6 |

The five **center points** average `90.58`, sitting far above the four-corner average.

Repeating `(0, 0)` five times pulls double duty: it gives a steadier estimate of natural kiln-to-kiln noise (`SD = 0.78`) and flags **curvature** whenever the center pulls far away from the flat plane joining the corners.

=== step === quiz
## Quick Check: What a Flat Plane Expects

Using only the four corner gloss scores (`72.6`, `86.0`, `72.8`, and `77.9`), a flat plane predicts the average of the four corners at `(0, 0)`. Drag the slider to that flat-plane prediction.

::slider-guess {"gate":true, "min":65, "max":95, "step":0.1, "start":84, "answer":77.3, "tol":1.5, "label":"Flat-plane gloss at (0, 0)", "unit":"", "ok":"Yes! The four corners average 77.33, whereas the actual center runs averaged 90.58, a jump of more than 13 gloss units.", "no":"Average the four corner scores: (72.6 + 86.0 + 72.8 + 77.9) / 4."}
::hint Add the four corner numbers and divide by 4.
::hint Halfway between 72.6 and 86.0 is 79.3; halfway between 72.8 and 77.9 is 75.35. Average those two halves.

=== step === concept
## Checking Curvature Against Kiln Noise

Compare the gap between the five center repeats and the four corners against run-to-run kiln noise. Here `s` is the center-point standard deviation, and `1/4 + 1/5` combines the uncertainty of the 4-run corner average and the 5-run center average under the same per-run noise SD `s`, giving `SE = s * sqrt(1/4 + 1/5)`.

```r
# Compare the center-point average against the four-corner average
corners <- c(72.6, 86.0, 72.8, 77.9)
centers <- c(90.3, 89.9, 91.2, 89.9, 91.6)
gap <- mean(centers) - mean(corners)
se_gap <- sd(centers) * sqrt(1 / length(corners) + 1 / length(centers))
t_stat <- gap / se_gap
round(c(mean_corners = mean(corners), mean_centers = mean(centers),
        center_sd = sd(centers), gap = gap, se_gap = se_gap, t_stat = t_stat), 2)
#> mean_corners mean_centers    center_sd          gap       se_gap       t_stat
#>        77.33        90.58         0.78        13.25         0.52        25.36
round(c(p_val = 2 * pt(-abs(t_stat), df = 4)), 6)
#>   p_val
#> 1.4e-05
```

The center sits `13.25` units above the corners, which is `25.36` standard errors away from a flat plane. Calling `2 * pt(-abs(t_stat), df = 4)` computes the two-sided t-distribution p-value (`0.000014`) with `df = 5 - 1 = 4`, because only the 5 repeated center runs measure kiln noise rather than all 9 runs.

=== step === concept
## Why a Flat Plane Fails Here

When the center jumps `13.25` units above the corners, a flat tilted sheet cannot bend over the middle peak. Fitting `lm(gloss ~ x1 + x2)` to all 9 runs confirms the poor fit.

```r
# Fit a flat plane to the 4 corners and 5 center runs and check R-squared
corners <- c(72.6, 86.0, 72.8, 77.9)
centers <- c(90.3, 89.9, 91.2, 89.9, 91.6)
plane <- data.frame(x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0),
                    x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0),
                    gloss = c(corners, centers))
round(summary(lm(gloss ~ x1 + x2, data = plane))$r.squared, 3)
#> [1] 0.198
```

A flat plane explains only `19.8%` of the gloss variation (`R^2 = 0.198`) because it ignores the dome rising right in the middle of the box.

=== step === concept
## Adding Star Points to Build a CCD

Corners plus center points prove *that* the surface curves, but not *which dial* bends steeper or *where* the peak leans. Adding four **axial (star) points** along the axes fills that gap without touching a full 5-by-5 grid.

<img src="www/lesson-diagrams/Finding-the-Best-Settings-with-Fewer-Runs/ccd-geometry.svg" alt="Side-by-side diagram comparing a 25-run 5x5 grid against a 13-run Central Composite Design with 4 corners, 5 center repeats, and 4 axial star points at radius 1.41" class="lesson-diagram">

Compare the left 25-run 5-by-5 grid with the right 13-run circle holding every outer run on one ring. Because each corner `(+/-1, +/-1)` sits at distance `sqrt(1^2 + 1^2) = sqrt(2)` (about `1.41`) from the center, star points at `+/-1.41` probe equally far in every direction.

In real kiln units, those star points are `1192 C` and `1248 C` (`1220 +/- 20 * 1.414 C`), and `16 min` and `44 min` (`30 +/- 10 * 1.414 min`).

Combining 4 corners, 5 center repeats, and 4 star points gives a 13-run **Central Composite Design (CCD)**, saving 12 full kiln days compared to the 25-run grid. This sequential workflow (code, test corners + centers, add star points, fit a curve) is **Response Surface Methodology (RSM)**.

=== step === quiz
## Quick Check: Why Add Star Points?

The studio already ran five center firings at `(0, 0)` and four corners at `(+/-1, +/-1)`. Why add four axial (star) points at `(+/-1.41, 0)` and `(0, +/-1.41)` instead of repeating `(0, 0)` four more times?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Star points sit along each individual axis, so they separate temperature curvature from hold-time curvature and show where the peak shifts.", "no":"Center repeats measure noise and overall bend, but they never move away from (0, 0) to isolate each dial separately."}
- To measure how steeply gloss curves along temperature and along hold time separately
- To reduce the kiln temperature range needed for testing
- To replace the center-point estimate of pure kiln noise
::hint All center repeats share the exact same coordinates (0, 0).
::hint To bend a curve along x1 independently of x2, you need measurements at different x1 values while holding x2 at 0.

=== step === concept
## Why Star Points Need Quadratic Terms

After firing the four star points, fix hold time at the center (`x2 = 0`) to see the bend immediately:

| Temperature (`x1`) | Real Temp | Gloss |
|---:|---:|---:|
| -1.41 | 1192 C | 68.9 |
| 0.00 | 1220 C | 90.6 (mean) |
| +1.41 | 1248 C | 84.0 |

Gloss climbs from `68.9` up to `90.6`, then drops back down to `84.0`. A straight line cannot rise and fall, so we fit a **quadratic response surface** with six terms, where `b0` is the fitted gloss at `(0, 0)` and the `b` terms are the fitted coefficients:

`gloss = b0 + b1*x1 + b2*x2 + b11*x1^2 + b22*x2^2 + b12*x1*x2`

- `x1` and `x2` tilt the surface uphill or downhill.
- `x1^2` and `x2^2` (written `I(x1^2)` and `I(x2^2)` in R) bend it into a dome (negative coefficient) or a bowl (positive coefficient).
- `x1:x2` twists the ridge diagonally when temperature and hold time interact.

Inside an R formula, `^` normally controls interaction depth rather than arithmetic squaring: `(x1 + x2)^2` expands to `x1 + x2 + x1:x2`, so writing `x1^2` alone silently collapses to `x1`. Wrapping `x1^2` inside `I(x1^2)` ("as-is") tells `lm()` to square `x1` literally.

=== step === concept
## Fitting the Quadratic Surface in R

Here all 13 CCD firings live in one inline table, where `type` labels the three run groups (corner, center, and axial). `rep()` repeats a label a fixed number of times, and `summary(fit_q)$coefficients` prints the fitted term table.

```r
# Fit the full quadratic response surface on all 13 CCD kiln runs
a <- sqrt(2)
ccd <- data.frame(
  type = c(rep("corner", 4), rep("center", 5), rep("axial", 4)),
  x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0, -a, a, 0, 0),
  x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0, 0, 0, -a, a),
  gloss = c(72.6, 86.0, 72.8, 77.9, 90.3, 89.9, 91.2, 89.9, 91.6, 68.9, 84.0, 82.6, 74.0)
)
fit_q <- lm(gloss ~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = ccd)
round(summary(fit_q)$coefficients, 2)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)    90.58       0.40  224.01        0
#> x1              4.98       0.32   15.58        0
#> x2             -2.51       0.32   -7.84        0
#> I(x1^2)        -7.08       0.34  -20.65        0
#> I(x2^2)        -6.15       0.34  -17.95        0
#> x1:x2          -2.08       0.45   -4.59        0
round(c(R2 = summary(fit_q)$r.squared, RSE = summary(fit_q)$sigma), 3)
#>    R2   RSE
#> 0.993 0.904
```

Read each coefficient directly on the gloss scale: `(Intercept) = 90.58` is the fitted gloss at `(0, 0)`, `x1 = 4.98` tilts the surface upward toward warmer kiln runs, and `x2 = -2.51` tilts it toward slightly shorter holds.

Both squared terms are sharply negative (`-7.08` and `-6.15`), confirming a rounded hill rather than a flat slope, while `x1:x2 = -2.08` gently twists the ridge.

Each `0` in `Pr(>|t|)` is rounded to two decimals and means `< 0.005`, not literally zero. The model explains `99.3%` of the variation, and the residual standard error (`RSE = 0.904` from `summary(fit_q)$sigma`, the typical size of prediction misses) is close to the kiln noise of `0.78`.

=== step === quiz
## Predict: Sign of a Squared Term

Suppose a different glaze behaved like a **bowl** instead of a hill, shining brightest at both extremes (`92`) and dullest in the middle (`78`). What will the squared coefficient print?

::predict {"correct":1, "gate":true, "code":"bx <- c(-1, 0, 1); by <- c(92, 78, 92)\ncoef(lm(by ~ bx + I(bx^2)))[\"I(bx^2)\"]", "ok":"Spot on! At x = 0 the formula gives 78, and at x = -1 or +1 adding +14 times 1 squared lifts it up to 92.", "no":"Plug bx = 0 and bx = 1 into 78 + b times bx^2: to jump from 78 up to 92, b must be positive (+14)."}
- Positive (+14)
- Zero (0)
- Negative (-14)
::hint At bx = -1 and bx = +1, bx^2 equals +1, while at bx = 0 it equals 0.
::hint A dome peaking in the middle has a negative squared term; a bowl dipping in the middle flips the sign.

=== step === tryit
## Try It: Fit the Quadratic Surface

Complete the `lm()` formula below to fit the full quadratic surface for `gloss` using `ccd`: include both main effects (`x1`, `x2`), both literal squared terms wrapped in `I()`, and their interaction (`x1:x2`).

```r
# Fit the full quadratic model for gloss on the 13 CCD kiln runs
a <- sqrt(2)
ccd <- data.frame(
  x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0, -a, a, 0, 0),
  x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0, 0, 0, -a, a),
  gloss = c(72.6, 86.0, 72.8, 77.9, 90.3, 89.9, 91.2, 89.9, 91.6, 68.9, 84.0, 82.6, 74.0)
)
fit_q <- lm(gloss ~ ____, data = ccd)
round(coef(fit_q), 2)
```

::check {"regex":"^(?![\\s\\S]*\\bif[ \\t]*[(][ \\t]*FALSE\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_q)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_q[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?gloss\\s*~\\s*(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]\\s*(?:\\+|,|[)]))(?:(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2\\s*(?:\\+|,|[)]))|(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)\\s*(?:\\+|,|[)]))|(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*x1\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*x2\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)\\s*(?:\\+|,|[)])))(?:I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)|(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)|x1|x2|1)(?:\\s*\\+\\s*(?:I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)|(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)|x1|x2|1))*\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?ccd|(?:data[ \\t]*=[ \\t]*)?ccd\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?gloss\\s*~\\s*(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]\\s*(?:\\+|,|[)]))(?:(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2\\s*(?:\\+|,|[)]))|(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)\\s*(?:\\+|,|[)]))|(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*x1\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*x2\\s*(?:\\+|,|[)]))(?=(?:(?:I[ \\t]*[(][^()#;]*[)]|[(][^()#;]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[A-Za-z0-9_.]+(?:[ \\t]*[:*][ \\t]*[A-Za-z0-9_.]+)?)\\s*\\+\\s*)*(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)\\s*(?:\\+|,|[)])))(?:I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)|(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)|x1|x2|1)(?:\\s*\\+\\s*(?:I[ \\t]*[(][ \\t]*x1[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|I[ \\t]*[(][ \\t]*x2[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:x1[ \\t]*\\+[ \\t]*x2|x2[ \\t]*\\+[ \\t]*x1)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:x1[ \\t]*\\*[ \\t]*x2|x2[ \\t]*\\*[ \\t]*x1)|(?:x1[ \\t]*:[ \\t]*x2|x2[ \\t]*:[ \\t]*x1)|x1|x2|1))*)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! All five predictor terms are in place, and I() keeps both squares literal.", "no":"Include x1, x2, I(x1^2), I(x2^2), and x1:x2 separated by + inside lm(gloss ~ ..., data = ccd)."}
::hint Wrap each squared term in I(...), such as I(x1^2), so R squares the values literally.
::hint Add the interaction with x1:x2 (or write x1 * x2 to expand main effects and the interaction together).
::solution
```r
# Fit the full quadratic model for gloss on the 13 CCD kiln runs
a <- sqrt(2)
ccd <- data.frame(
  x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0, -a, a, 0, 0),
  x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0, 0, 0, -a, a),
  gloss = c(72.6, 86.0, 72.8, 77.9, 90.3, 89.9, 91.2, 89.9, 91.6, 68.9, 84.0, 82.6, 74.0)
)
fit_q <- lm(gloss ~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = ccd)
round(coef(fit_q), 2)
```

=== step === concept
## Reading the Fitted Contour Map

Now that `fit_q` is built, let us see where the fitted gloss surface peaks. A contour map turns the fitted quadratic equation into elevation rings.

<img src="www/lesson-diagrams/Finding-the-Best-Settings-with-Fewer-Runs/response-contour.svg" alt="Exact contour map of the fitted quadratic glaze gloss surface showing rings from 70 to 90, the 13 CCD kiln runs, and the predicted peak at x1 = 0.40, x2 = -0.25" class="lesson-diagram">

Follow the shades inward to the tightest inner ring (`90+`): it sits slightly right and below `(0, 0)` near `(0.40, -0.25)`, slightly tilted diagonally because the interaction term `x1:x2 = -2.08` links temperature and hold time.

=== step === concept
## Finding the Peak and Uncoding in R

To pinpoint that top spot in R, we use three helpers: `expand.grid()` builds every pair of fine grid coordinates, `predict()` scores each pair using `fit_q`, and `which.max()` returns the row index of the highest score. Filtering `grid$x1^2 + grid$x2^2 <= 2` keeps points inside or on the tested radius-1.41 circle (`sqrt(2)` squared equals `2`).

```r
# Search a fine coded grid inside radius sqrt(2) and convert the peak to real units
a <- sqrt(2)
ccd <- data.frame(
  x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0, -a, a, 0, 0),
  x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0, 0, 0, -a, a),
  gloss = c(72.6, 86.0, 72.8, 77.9, 90.3, 89.9, 91.2, 89.9, 91.6, 68.9, 84.0, 82.6, 74.0)
)
fit_q <- lm(gloss ~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = ccd)
grid <- expand.grid(x1 = seq(-1.4, 1.4, by = 0.05), x2 = seq(-1.4, 1.4, by = 0.05))
grid <- grid[grid$x1^2 + grid$x2^2 <= 2, ]
grid$pred <- predict(fit_q, newdata = grid)
best <- grid[which.max(grid$pred), ]
c(x1 = best$x1, x2 = best$x2, pred = round(best$pred, 2),
  temp_C = 1220 + 20 * best$x1, hold_min = 30 + 10 * best$x2)
#>       x1       x2     pred   temp_C hold_min
#>     0.40    -0.25    91.89  1228.00    27.50
```

Reverse the coding formula (center `1220 C`, half-step `20 C`; center `30 min`, half-step `10 min`) to get kiln dials: `temp_C = 1220 + 20 * 0.40 = 1228 C`, and `hold_min = 30 + 10 * (-0.25) = 27.5 min`, with a predicted gloss of `91.89`.

The exact peak of the fitted equation sits at `0.39, -0.27`, within `0.2 C` and `0.2 min` of this grid pick.

=== step === concept
## Always Check with a Confirmation Run

A model peak is still a prediction, not a measurement. Before changing every mug batch, fire one **confirmation run** at `1228 C` and `27.5 min` (`x1 = 0.40, x2 = -0.25`).

Setting `interval = "prediction"` inside `predict()` gives the 95% plausible range for *one new kiln firing*, including natural run-to-run noise.

```r
# Compute a 95% prediction interval at the peak and check a fresh firing (91.3)
a <- sqrt(2)
ccd <- data.frame(
  x1 = c(-1, 1, -1, 1, 0, 0, 0, 0, 0, -a, a, 0, 0),
  x2 = c(-1, -1, 1, 1, 0, 0, 0, 0, 0, 0, 0, -a, a),
  gloss = c(72.6, 86.0, 72.8, 77.9, 90.3, 89.9, 91.2, 89.9, 91.6, 68.9, 84.0, 82.6, 74.0)
)
fit_q <- lm(gloss ~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = ccd)
peak_pt <- data.frame(x1 = 0.40, x2 = -0.25)
pi_peak <- predict(fit_q, newdata = peak_pt, interval = "prediction")
round(pi_peak, 2)
#>     fit   lwr   upr
#> 1 91.89 89.56 94.22
```

| Check | Gloss value |
|---|---:|
| Predicted peak | 91.89 |
| 95% prediction range | 89.56 to 94.22 |
| Actual confirmation run | 91.30 |

The fresh firing scored `91.30`, just `0.59` below `91.89` and squarely inside `89.56` to `94.22`. If a confirmation mug ever fell far below the lower bound, you would trust the kiln over the equation and look for a missing factor or sharper bend.

=== step === quiz
## Quick Check: Matching the RSM Workflow

Match each piece of Response Surface Methodology to the specific job it performs.

::match {"gate":true, "prompt":"Pair each RSM building block with its job.", "pairs":[["Center points","Measure noise and test for curvature"],["Axial (star) points","Measure curving along each individual dial"],["Quadratic surface","Fit hills, bowls, and tilted ridges"],["Confirmation run","Verify the predicted peak on a fresh batch"]], "ok":"All four paired cleanly! Each component earns its kiln day by doing one clear job.", "no":"Think about what each step adds: noise check at (0,0), axis reach, curved model shape, and final real-world check."}
::hint Center points stay at (0, 0) while star points step out along each axis.
::hint A confirmation run happens after you pick the predicted best settings.

=== step === concept
## When a Corner Is Off Limits

Now suppose the studio tests a second glaze line on thinner espresso cups. On thin walls, combining high heat (`x1 = +1`, `1240 C`) with a long hold (`x2 = +1`, `40 min`) blisters the clay, so that corner is off limits.

| Temp \ Hold | 20 min (`-1`) | 30 min (`0`) | 40 min (`+1`) |
|---|---|---|---|
| 1200 C (`-1`) | Safe | Safe | Safe |
| 1220 C (`0`) | Safe | Safe | Safe |
| 1240 C (`+1`) | Safe | Safe | **Blocked** |

Only 8 safe spots remain on the 3-by-3 grid, and this batch budget allows just **6 kiln runs** to fit the 6-term quadratic surface. Six runs for six terms is the bare minimum, leaving zero spare runs to check noise, which makes smart placement crucial (add repeats whenever budget allows).

A standard CCD cannot run here because it depends on the blocked corner and extreme outer star points.

We need a rule that scores *any* feasible subset of 6 runs and tells us which set captures the most information about the surface.

=== step === concept
## Spread Out Means Tighter Estimates

Before touching two-factor surfaces, compare two tiny 4-run designs for fitting a straight line `y = b0 + b1*x`. One design clusters runs tightly near zero (`-0.2, -0.1, 0.1, 0.2`); the other pushes them out to `-1` and `+1`.

Four matrix helpers let R score any design: `model.matrix()` builds `X` (the regression predictor columns, including intercept and squared terms when included), `t(X)` flips rows and columns, `%*%` multiplies matrices, and `det()` computes the **determinant**.

For the spread-out line, `model.matrix(~ x, ...)` builds a 2-column matrix:

| Run | `(Intercept)` | `x` |
|---:|---:|---:|
| 1 | 1 | -1 |
| 2 | 1 | -1 |
| 3 | 1 | +1 |
| 4 | 1 | +1 |

Multiplying `t(X) %*% X` turns tall matrix `X` into a small square matrix, and `det(t(X) %*% X)` turns it into one score. Higher values mean wider design coverage; for centered `x` (`mean(x) = 0`), `det(t(X) %*% X)` simplifies to `n * sum(x^2)`:

- Tight cluster: `4 * (0.04 + 0.01 + 0.01 + 0.04) = 0.40`
- Spread out: `4 * (1 + 1 + 1 + 1) = 16.00`

When runs cannot separate model terms (such as putting every run at one `x`, or omitting every `x1 = +1` run when fitting `x1` and `x1^2`, leaving only `-1` and `0`), `det(t(X) %*% X)` drops to `0`.

=== step === concept
## Measuring Precision Gain in R

Next, verify both determinants in R and inspect `solve(t(X) %*% X)[2, 2]`: `solve()` inverts the matrix, and entry `[2, 2]` (row 2, column 2, matching the second column `x`) gives the squared slope standard error when noise SD equals `1`.

```r
# Compare determinant and slope SE (when noise SD = 1) for tight vs spread runs
tight_df <- data.frame(x = c(-0.2, -0.1, 0.1, 0.2))
spread_df <- data.frame(x = c(-1, -1, 1, 1))
X_tight <- model.matrix(~ x, data = tight_df)
X_spread <- model.matrix(~ x, data = spread_df)
round(c(det_tight = det(t(X_tight) %*% X_tight),
        det_spread = det(t(X_spread) %*% X_spread),
        se_tight = sqrt(solve(t(X_tight) %*% X_tight)[2, 2]),
        se_spread = sqrt(solve(t(X_spread) %*% X_spread)[2, 2])), 2)
#>  det_tight det_spread   se_tight  se_spread
#>       0.40      16.00       3.16       0.50
```

Pushing the same 4 runs apart boosts `det(t(X) %*% X)` from `0.40` to `16.00` and shrinks the slope standard error from `3.16` down to `0.50` (more than `6` times tighter). Choosing the feasible subset that maximizes `det(t(X) %*% X)` produces a **D-optimal design** ("D" stands for determinant).

=== step === quiz
## Quick Check: Intuition for Spread

Which statements are true about choosing a subset of runs by maximizing `det(t(X) %*% X)`? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct! Bigger determinants reward wide, balanced coverage across feasible runs and drop to 0 whenever a model term cannot be separated.", "no":"Focus on the core rule: D-optimal designs search strictly inside feasible runs and do not need all 25 grid points."}
- It favors spreading feasible runs across wide combinations rather than clustering them together.
- It gives a score of 0 when runs cannot separate the model terms (such as omitting every high-temperature run).
- It requires running all 25 points of a 5-by-5 grid.
- It overrides physical safety limits and forces runs into the blocked corner.
::hint Remember the tight vs spread line check: clustering runs crushed the determinant down to 0.40.
::hint If you never test x1 = +1, can you fit both x1 and x1^2?

=== step === concept
## Scoring Candidate 6-Run Designs

With 8 safe spots left on the thin-cup grid and budget for 6 runs, there are only `28` possible 6-run subsets (`choose(8, 6) = 28`). `combn(nrow(cands), 6)` lists all 28 choices as columns, and `apply(..., 2, d_score)` runs our scorer down each column.

```r
# Score all 28 feasible 6-run designs for the 6-term quadratic surface
cands <- expand.grid(x1 = c(-1, 0, 1), x2 = c(-1, 0, 1))
# Drop the blocked (1, 1) corner
cands <- cands[!(cands$x1 == 1 & cands$x2 == 1), ]
d_score <- function(idx) {
  X <- model.matrix(~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = cands[idx, ])
  det(t(X) %*% X)
}
combos <- combn(nrow(cands), 6)
scores <- apply(combos, 2, d_score)
best_idx <- combos[, which.max(scores)]
c(best_det = max(scores), runner_up = sort(scores, decreasing = TRUE)[2])
#>  best_det runner_up
#>       144        64
cands[best_idx, ]
#>   x1 x2
#> 1 -1 -1
#> 3  1 -1
#> 5  0  0
#> 6  1  0
#> 7 -1  1
#> 8  0  1
```

One unique subset wins by a wide margin (`144` vs `64` for the runner-up). Notice its smart layout: it keeps all 3 remaining corners `(-1, -1)`, `(1, -1)`, and `(-1, 1)`, keeps *both* edge midpoints hugging the blocked corner `(1, 0)` and `(0, 1)`, and places one run at the center `(0, 0)`.

=== step === widget
## Comparing Feasible 6-Run Designs

Toggle between bar and point views to compare `det(t(X) %*% X)` for four 6-run choices picked from the 8 safe spots (the 3-by-3 grid minus `(1, 1)`):

- **1. Optimal** (`144`): keeps all 3 safe corners, `(1, 0)`, `(0, 1)`, and `(0, 0)`.
- **2. Runner-up** (`64`): drops `(0, 0)` and `(0, -1)`.
- **3. Lopsided** (`16`): drops `(-1, -1)` and `(-1, 0)`.
- **4. Det-0** (`0`): drops every `x1 = +1` run.

::widget chart-plotter {"data":[{"x":"1. Optimal","y":144},{"x":"2. Runner-up","y":64},{"x":"3. Lopsided","y":16},{"x":"4. Det-0","y":0}],"geoms":["bar","point"],"x":"design","y":"det_score","code":{"bar":"ggplot(df, aes(design, det_score)) +\n  geom_col()","point":"ggplot(df, aes(design, det_score)) +\n  geom_point()"}}

Picking the optimal 6-run set yields more than twice the determinant of the runner-up (`144` vs `64`) and nine times that of the lopsided choice (`16`). Dropping every `x1 = +1` run collapses the determinant to `0`, making the quadratic surface impossible to fit.

=== step === tryit
## Try It: Score a Candidate Design

The winning 6-run feasible design is already stored in `sub`, and its model matrix `X` is ready. Fill in the blank by combining `det()`, `t()`, `%*%`, and `X` to compute the D-optimal score and store it in `d_val`.

```r
# Compute the D-criterion determinant for the winning 6-run feasible design
sub <- data.frame(
  x1 = c(-1, 1, 0, 1, -1, 0),
  x2 = c(-1, -1, 0, 0, 1, 1)
)
X <- model.matrix(~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = sub)
d_val <- ____
d_val
```

::check {"regex":"^(?![\\s\\S]*\\bif[ \\t]*[(][ \\t]*FALSE\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(d_val|X|sub)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:d_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bX\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*X[ \\t]*(?:<-|=)(?![=])))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_val[ \\t]*(?:<-|=)[ \\t]*(?:base::)?det[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:(?:base::)?t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|(?:base::)?crossprod[ \\t]*[(][ \\t]*X(?:[ \\t]*,[ \\t]*X)?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|(?:base::)?crossprod[ \\t]*[(][ \\t]*X(?:[ \\t]*,[ \\t]*X)?[ \\t]*[)])))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|(?:base::)?crossprod[ \\t]*[(][ \\t]*X(?:[ \\t]*,[ \\t]*X)?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?t[ \\t]*[(][ \\t]*X[ \\t]*[)][ \\t]*%\\*%[ \\t]*X|(?:base::)?crossprod[ \\t]*[(][ \\t]*X(?:[ \\t]*,[ \\t]*X)?[ \\t]*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)d_val[ \\t]*(?:<-|=)[ \\t]*(?:base::)?det[ \\t]*[(]\\s*(?:[(]\\s*(?:\\2)\\s*[)]|(?:\\2))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Exact match! That returns 144, confirming this 6-run set achieves the highest joint parameter precision across all 28 safe subsets.", "no":"Build the information matrix with transpose X matrix-multiplied by X and wrap it in det(), rather than calling det(X) directly."}
::hint Remember to use matrix multiplication (`%*%`), not element-wise multiplication (`*`).
::hint Write det(t(X) %*% X) (or det(crossprod(X))).
::solution
```r
# Compute the D-criterion determinant for the winning 6-run feasible design
sub <- data.frame(
  x1 = c(-1, 1, 0, 1, -1, 0),
  x2 = c(-1, -1, 0, 0, 1, 1)
)
X <- model.matrix(~ x1 + x2 + I(x1^2) + I(x2^2) + x1:x2, data = sub)
d_val <- det(t(X) %*% X)
d_val
```

=== step === concept
## CCD or D-Optimal: A Quick Rule

Use the table below whenever you need to tune two continuous settings without wasting runs.

| Situation | Best Choice | Why |
|---|---|---|
| Unsure if outcome curves | Corners + center repeats | Measures pure noise and tests curvature before spending axial runs |
| Whole symmetric space is safe | 13-run CCD | Balanced, equal reach in every direction, nearly half a 5-by-5 grid |
| Corner blocked or tight run budget | D-optimal subset | Picks the most informative feasible runs by maximizing `det(t(X) %*% X)` |
| Predicted optimal setting found | Confirmation run | Proves the model peak actually holds up in the real process |

Both workflows share the same mindset: spend runs where they teach you the shape of the surface, never on an automatic brute-force grid.

=== step === quiz
## Reorder: Full Optimization Workflow

Drag these five stages into the order a studio runs them when tuning a curved process from scratch.

::reorder {"gate":true, "prompt":"Order the five stages from start to finish.", "ok":"Clean sequence! Code first, check curvature, add star points (or adapt safely), fit and locate the peak, then verify with a fresh run.", "no":"Start by coding the dials, check curvature before adding star points, and finish by confirming the predicted peak."}
- Code both dials to -1, 0, and +1.
- Run the 4 corners plus replicated center points to check noise and curvature.
- Add axial (star) points along each axis (or swap the whole design for a D-optimal subset if a corner is blocked).
- Fit the quadratic surface and search inside the tested region for the peak.
- Run a confirmation firing at the predicted peak before locking in production settings.
::hint You cannot know whether curvature exists until you compare center points against the four corners.
::hint A confirmation run always comes last, after fitting the quadratic surface and finding the peak.

=== step === quiz
## Quick Check: Putting Both Designs Together

Fill in the three blanks from the word bank below.

::fill-blank {"gate":true, "prompt":"Use a ___ design when the whole symmetric box is safe to run, and switch to a ___ design that maximizes ___ when physical limits block part of the space.", "blanks":["CCD","D-optimal","det(t(X) %*% X)"], "bank":["CCD","D-optimal","det(t(X) %*% X)","5x5 grid","R-squared"], "ok":"All three right! A CCD handles open symmetric spaces cleanly, while D-optimal designs maximize the matrix determinant across whatever safe runs remain.", "no":"Pair the open symmetric space with the 13-run star design, the blocked corner with the constraint-aware design, and score spread with the determinant."}
::hint The 13-run design with corners, center repeats, and star points is the CCD.
::hint When a corner is blocked, D-optimal designs pick feasible runs using the matrix determinant criterion.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH e-Handbook of Statistical Methods, Section 5.3.3.6.1: Central Composite Designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3361.htm)
- [NIST/SEMATECH e-Handbook of Statistical Methods, Section 5.5.2.1: D-Optimal Designs](https://www.itl.nist.gov/div898/handbook/pri/section5/pri521.htm)
- [R Documentation: Fitting Linear Models with lm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- [R Documentation: Construct Design Matrices with model.matrix](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/model.matrix.html)

=== step === complete
## Lesson Complete

You just cut a 25-run brute-force search down to a 13-run **Central Composite Design**: coding kiln dials to `-1 / 0 / +1`, using replicated center points to detect noise and curvature, fitting the quadratic surface with `I()` and `x1:x2`, locating the uncoded peak, and checking it with a confirmation run.

When real-world constraints blocked a corner of the design space, you switched to a **D-optimal design** and scored every safe candidate subset in base R using `det(t(X) %*% X)` to keep the tightest possible parameter estimates.
