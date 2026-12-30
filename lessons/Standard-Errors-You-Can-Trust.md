---
title: "Confidence Intervals and P-Values Lesson 5: Robust and Cluster-Robust Standard Errors"
description: "Compute ordinary, HC0/HC3 robust, and cluster-robust standard errors in base R, and verify how heteroskedasticity and clustering break 95% CI coverage."
catalog_blurb: "Compute standard errors that survive unequal spread and grouped data."
post_type: "LESSON"
curriculum_id: "4.30.5"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "5"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "Checking-That-Your-Intervals-Actually-Cover.html"
course_next: "Reporting-Uncertainty-Without-Overclaiming.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "13"
---

=== step === cover
## Robust and Cluster-Robust Standard Errors
<img src="www/lesson-scenes/Standard-Errors-You-Can-Trust.webp" alt="A double-bay cutaway glass greenhouse showing three uniform small tomato plants on a thin tan pipe in the left bay and three unevenly sized tomato plants wired to one thick emerald overhead header pipe with an amber valve in the right bay" class="lesson-scene-img">

A grower tests a new drip valve across 20 greenhouse bays, 5 tomato beds each (100 beds total). Beds under one roof share a pump and shade cloth, so they swing together, while irrigation rates run from dry to heavily watered.

A standard line reports a narrow 95% interval for the yield lift. Yet repeated tests miss the true lift far more often than 1 time in 20, and high-water beds swing wildly compared to dry ones.

Why did a textbook error bar turn out far too narrow on real greenhouse data, and how do you compute one you can trust?

=== step === concept
## Two Quiet Promises Inside Ordinary Standard Errors
<img src="www/lesson-diagrams/Standard-Errors-You-Can-Trust/two-assumptions.svg" alt="Three side-by-side scatter panels: healthy equal-spread independent points, a fan-shaped plot whose spread widens at high water, and six grouped bay columns where dots cluster around each bay mean" class="lesson-diagram">

Ordinary `lm()` standard errors give the right width only when two quiet promises hold in your data: constant spread and independent rows. Break either promise and your 95% confidence intervals can miss the true slope far more often than 5% of the time.

- Breaking constant spread is **heteroskedasticity**: the vertical spread of errors changes across the predictor, like a fan widening as water rises.
- Breaking independent rows is **clustering**: rows arrive in groups whose errors move together, like 5 tomato beds sharing one greenhouse bay roof and pump.

Those two problems break the ordinary standard error in different ways, so they need two different fixes. We will build the unequal-spread fix first, then see why grouped data demands a second step.

=== step === concept
## First: Meet Unequal Spread in Greenhouse Water
Look at 12 tomato beds watered at rates from 4 to 18 liters per plant. At low water (4 to 6 liters), dry roots cap every bed near the same low yield. At high water (14 to 18 liters), drainage and sun differences make yields flare wide.

Below, `resid(fit)` pulls each bed's vertical gap between its actual yield and the fitted straight line.

```r
# Fit a straight line and compare low-water vs high-water residual sizes
water <- c(4, 4, 5, 5, 6, 6, 10, 10, 14, 14, 18, 18)
yield <- c(5.0, 5.2, 5.5, 5.4, 6.1, 5.9, 8.0, 8.4, 9.0, 11.4, 8.8, 15.2)
fit <- lm(yield ~ water)
e <- resid(fit)
round(abs(e[water <= 6]), 2)
#>    1    2    3    4    5    6 
#> 0.05 0.15 0.06 0.16 0.04 0.16 
round(abs(e[water >= 14]), 2)
#>    9   10   11   12 
#> 1.09 1.31 3.31 3.09 
round(summary(fit)$coefficients["water", "Std. Error"], 4)
#> [1] 0.0871
```

Every dry bed (6 liters or less) misses the line by `0.04` to `0.16` kg. Every wet bed (14 liters or more) misses the line by `1.09` to `3.31` kg, roughly twenty times wider.

Yet `summary(fit)` reports one ordinary standard error of `0.0871` kg per liter. Next, let us see how ordinary regression turned those wildly different errors into one too-small number.

=== step === quiz
## Quick Check: Spotting the Broken Promise
In the 12-bed greenhouse check, residuals sit within `0.16` kg at low water and jump past `3.0` kg at high water. Which promise behind ordinary standard errors just broke?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Residuals flaring from under 0.20 kg to over 3 kg break the constant-spread promise, which is heteroskedasticity.", "no":"Look at how residual size changes as water rises from 4 to 18 liters. That changing spread is heteroskedasticity, not a grouping effect."}
- Observations are no longer independent across separate bays.
- Constant error spread broke because residuals flare wider at high water.
- The fitted slope cannot be calculated with a straight line.
- `resid(fit)` only returns positive numbers when water is high.
::hint Compare the smallest residual sizes at 4 to 6 liters against the largest ones at 14 to 18 liters.

=== step === concept
## How Ordinary SE Weights Each Bed
Not every bed pulls equally on a fitted straight line. Think of balancing a seesaw at the average water rate: a bed far from the middle (`xc = water - mean(water)` is large) sits at the long end of the lever, so any noise in its yield tilts the slope much harder than noise near the center.

<img src="www/lesson-diagrams/Standard-Errors-You-Can-Trust/lever-weight.webp" alt="A wooden kraft-tan seesaw beam resting on a charcoal triangular fulcrum with two identical fruiting tomato pots, one near the center pivot and one at the far right edge tilting the beam steeply downward" data-caption="A bed far from the mean water sits on a longer lever, so its noise tilts the slope harder." class="lesson-intuition-img">

For a straight line, the ordinary slope standard error is `sqrt(s2 / sum(xc^2))`, where `s2 = sum(e^2) / (n - 2)` is one pooled residual variance. Multiplying top and bottom by `sum(xc^2)` rewrites it to show each bed's lever weight:

`se_ols = sqrt(sum(s2 * xc^2) / sum(xc^2)^2)`

To see that formula in action, strip the problem down to 6 simple beds: `water = c(4, 4, 6, 6, 14, 14)` (mean `8`, so `sum(xc^2) = 112`) and `yield = c(5, 5, 6, 6, 8, 12)`.

The fitted line is `yield = 3 + 0.5 * water`, leaving residual `0` on all 4 dry beds and `-2` and `+2` on the 2 wet beds. So the pooled variance is `s2 = 8 / 4 = 2`.

=== step === concept
## Why Ordinary SE Misreads a Fan
Now compare what ordinary SE assigns each of the 6 beds (`s2 * xc^2`, using pooled `s2 = 2`) against each bed's own weighted squared residual `(xc * e)^2`:

| Water | `xc` | Residual `e` | Pooled `s2 * xc^2` | Own `(xc * e)^2` |
|---:|---:|---:|---:|---:|
| 4 | -4 | 0 | 32 | 0 |
| 4 | -4 | 0 | 32 | 0 |
| 6 | -2 | 0 | 8 | 0 |
| 6 | -2 | 0 | 8 | 0 |
| 14 | 6 | -2 | 72 | 144 |
| 14 | 6 | +2 | 72 | 144 |
| **Sum** | | | **224** | **288** |

Ordinary SE pools every residual into `s2 = 2` first, spreading noise from the erratic wet beds onto the quiet dry beds and shrinking each wet bed's term from `144` down to `72`.

Both formulas share the exact same denominator `sum(xc^2) = 112` outside the square root, so ordinary SE gives `sqrt(224) / 112` while using each bed's own `(xc * e)^2` gives `sqrt(288) / 112`.

Because the wet beds sit far from the mean (`xc = 6`), pooling hides part of their tilt and makes ordinary SE too narrow. (If the widest errors sat near the center where `xc` is near `0`, pooling would push ordinary SE too wide instead.)

=== step === concept
## Keeping Each Bed's Own Squared Residual: HC0
Replacing the pooled `s2 * xc^2` sum with each row's own `(xc * e)^2` produces the **HC0 robust standard error** (short for heteroskedasticity-consistent, version 0, also called the White standard error). It keeps the exact same denominator `sum(xc^2)^2`, then takes the square root:

`se_hc0 = sqrt(sum((xc * e)^2) / sum(xc^2)^2)`

Notice why this works on a straight line: the ordinary formula `sqrt(s2 / sum(xc^2))` is identical to `sqrt(sum(s2 * xc^2) / sum(xc^2)^2)`. Here we simply refuse to pull a constant `s2` outside the sum. Run both side by side on our 12 tomato beds:

```r
# Compare ordinary SE and HC0 robust SE on the 12-bed water dataset
water <- c(4, 4, 5, 5, 6, 6, 10, 10, 14, 14, 18, 18)
yield <- c(5.0, 5.2, 5.5, 5.4, 6.1, 5.9, 8.0, 8.4, 9.0, 11.4, 8.8, 15.2)
fit <- lm(yield ~ water)
xc <- water - mean(water)
e <- resid(fit)
n <- length(water)
se_ols <- sqrt((sum(e^2) / (n - 2)) / sum(xc^2))
se_hc0 <- sqrt(sum((xc * e)^2) / sum(xc^2)^2)
round(c(ols = se_ols, hc0 = se_hc0), 4)
#>    ols    hc0 
#> 0.0871 0.1263
```

`se_ols` is `0.0871` kg per liter, matching `summary(fit)` from before. `se_hc0` jumps to `0.1263` kg per liter, about 45% wider, because it weights each bed's own large high-water residual directly instead of averaging it down with the quiet dry beds.

=== step === quiz
## Predict: When Spread Peaks in the Middle
What happens if the wide errors sit right at the average `x` (`xc = 0`) while the outer ends (`x = 2` and `x = 10`) lie almost straight on the line?

::predict {"correct":1, "gate":true, "code":"x <- c(2, 2, 6, 6, 10, 10)\ny <- c(4.0, 4.2, 3.0, 9.0, 7.8, 8.0)\nfit <- lm(y ~ x)\nxc <- x - mean(x); e <- resid(fit)\nse_ols <- summary(fit)$coefficients[\"x\", \"Std. Error\"]\nse_hc0 <- sqrt(sum((xc * e)^2) / sum(xc^2)^2)\nround(c(ols = se_ols, hc0 = se_hc0), 4)", "ok":"Exact. At x = 6, xc is 0, so those huge middle residuals add zero slope uncertainty. Ordinary SE smears them out to the ends and prints 0.2655, while HC0 drops to 0.0125.", "no":"Look at xc = x - mean(x) where the big gap occurs (x = 6). Multiplying a big residual by xc = 0 leaves almost nothing in the HC0 numerator."}
- `hc0` is much smaller than `ols`.
- `hc0` and `ols` are almost equal.
- `hc0` is much larger than `ols`.
::hint When `x = 6` equals `mean(x)`, `xc` is `0`, so the noisy middle rows contribute `0` to `sum((xc * e)^2)`.

=== step === concept
## Correcting Small Samples With HC3
`HC0` works cleanly on large datasets, yet on small samples it tends to run slightly too narrow. Here is why: the fitted regression line bends slightly *toward* points far from the mean water, shrinking their observed residuals `e` below their true vertical errors.

In base R, `hatvalues(fit)` returns each bed's **leverage** (`h`), a number between `0` and `1` measuring how strongly that bed pulls the fitted line toward itself.

Think of one concrete edge bed with `h = 0.4`. The line absorbs 40% of its error, leaving only `1 - 0.4 = 0.6` of the error visible in `e`. Dividing `e` by `1 - h` before squaring lifts that shrunken residual back up to honest size.

That adjustment defines **HC3**, the standard small-sample robust SE:

```r
# Compare ordinary SE, HC0, and HC3 using hatvalues(fit) for leverage
water <- c(4, 4, 5, 5, 6, 6, 10, 10, 14, 14, 18, 18)
yield <- c(5.0, 5.2, 5.5, 5.4, 6.1, 5.9, 8.0, 8.4, 9.0, 11.4, 8.8, 15.2)
fit <- lm(yield ~ water)
xc <- water - mean(water)
e <- resid(fit)
h <- hatvalues(fit)
se_ols <- sqrt((sum(e^2) / (length(water) - 2)) / sum(xc^2))
se_hc0 <- sqrt(sum((xc * e)^2) / sum(xc^2)^2)
se_hc3 <- sqrt(sum((xc * e / (1 - h))^2) / sum(xc^2)^2)
round(c(ols = se_ols, hc0 = se_hc0, hc3 = se_hc3), 4)
#>    ols    hc0    hc3 
#> 0.0871 0.1263 0.1832
round(c(h_low = h[1], h_mid = h[7], h_high = h[12]), 3)
#>   h_low.1   h_mid.7 h_high.12 
#>     0.181     0.084     0.316 
```

Look at the leverage numbers: the wettest bed at 18 liters has `h = 0.316`, nearly four times the middle bed (`0.084`), while the driest bed sits in between (`h_low = 0.181`).

Dividing by `1 - 0.316 = 0.684` before squaring more than doubles that wettest bed's squared weight, pushing `se_hc3` from `0.1263` up to `0.1832` kg per liter.

Because it guards small samples against pulled residuals, `HC3` is the safer default whenever you suspect unequal spread.

=== step === tryit
## Your Turn: Compute HC3 on 10 New Beds
A second greenhouse aisle tests 10 tomato beds from 4 to 16 liters of water. Fill in the two blanks to pull each bed's leverage into `h` and compute `se_hc3` in base R.

Use `hatvalues()` on `fit`, then divide `xc * e` by `1 - h` before squaring inside `sqrt(sum(...) / sum(xc^2)^2)`.

```r
# Compute the HC3 robust standard error for the water slope
water <- c(4, 5, 6, 8, 9, 11, 13, 14, 15, 16)
yield <- c(5.2, 5.5, 6.1, 6.8, 7.7, 7.9, 10.2, 8.9, 12.1, 9.6)
fit <- lm(yield ~ water)
xc <- water - mean(water)
e <- resid(fit)
h <- ____
se_hc3 <- ____
round(se_hc3, 4)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(h|se_hc3|sxx)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_hc3[ \\t]*(?:<-|=)(?![=])(?:(?!\\bh\\b)[^\\n#;])*\\bh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h[ \\t]*(?:<-|=)(?![=])|se_hc3[ \\t]*(?:<-|=)(?![=])(?:(?!\\bsxx\\b)[^\\n#;])*\\bsxx\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sxx[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*h[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?hatvalues\\s*[(]\\s*(?:(?:model\\s*=\\s*)?fit)\\s*[)])\\s*[)]|(?:stats::)?hatvalues\\s*[(]\\s*(?:(?:model\\s*=\\s*)?fit)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_hc3[ \\t]*(?:<-|=)[ \\t]*sqrt\\s*[(]\\s*sum\\s*[(]\\s*(?:[(]\\s*(?:(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]|xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]\\^2|(?:[(]\\s*(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2)\\s*[)]|[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2)\\s*/\\s*(?:[(]\\s*(?:[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^2)\\s*[)]|[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^2)|[(]\\s*(?:xc\\s*\\*\\s*(?:[(]\\s*(?:e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]|e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])|(?:[(]\\s*(?:e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]|e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*\\*\\s*xc|(?:[(]\\s*(?:xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]|xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*\\*\\s*e|e\\s*\\*\\s*(?:[(]\\s*(?:xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]|xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)]))\\s*[)]\\^2|xc\\^2\\s*\\*\\s*[(]\\s*(?:e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]\\^2|[(]\\s*(?:e\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]\\^2\\s*\\*\\s*xc\\^2|e\\^2\\s*\\*\\s*[(]\\s*(?:xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]\\^2|[(]\\s*(?:xc\\s*/\\s*[(]\\s*(?:1\\s*-\\s*h)\\s*[)])\\s*[)]\\^2\\s*\\*\\s*e\\^2|(?:[(]\\s*(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2)\\s*[)]|[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2)\\s*\\*\\s*(?:[(]\\s*(?:[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^(?:[(]\\s*(?:-\\s*2)\\s*[)]|-\\s*2))\\s*[)]|[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^(?:[(]\\s*(?:-\\s*2)\\s*[)]|-\\s*2))|(?:[(]\\s*(?:[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^(?:[(]\\s*(?:-\\s*2)\\s*[)]|-\\s*2))\\s*[)]|[(]\\s*(?:1\\s*-\\s*h)\\s*[)]\\^(?:[(]\\s*(?:-\\s*2)\\s*[)]|-\\s*2))\\s*\\*\\s*(?:[(]\\s*(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2)\\s*[)]|[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]\\^2|xc\\^2\\s*\\*\\s*e\\^2|e\\^2\\s*\\*\\s*xc\\^2))\\s*[)]\\s*(?:/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2\\s*[)]|(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2)\\s*[)]|[)]\\s*/\\s*(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_hc3[ \\t]*(?:<-|=)(?![=])(?:(?!\\bsxx\\b)[^\\n#;])*\\bsxx\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sxx[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)])\\s*[)]|sum\\s*[(]\\s*(?:xc\\^2)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate": true, "ok": "Spot on. Dividing each weighted residual by 1 minus its leverage before squaring gives HC3, protecting small samples when extreme beds pull the line toward themselves.", "no": "Check both lines: pull leverage with hatvalues(fit), then compute sqrt of sum((xc times e / (1 - h))^2) divided by sum(xc^2)^2."}
::hint First grab leverage with `hatvalues(fit)` so every bed has a value between 0 and 1.
::hint Divide `(xc times e)` by `(1 - h)` inside the square, sum those squared pieces, divide by `sum(xc^2)^2`, and wrap in `sqrt()`.
::solution
```r
# Compute the HC3 robust standard error for the water slope
water <- c(4, 5, 6, 8, 9, 11, 13, 14, 15, 16)
yield <- c(5.2, 5.5, 6.1, 6.8, 7.7, 7.9, 10.2, 8.9, 12.1, 9.6)
fit <- lm(yield ~ water)
xc <- water - mean(water)
e <- resid(fit)
h <- hatvalues(fit)
se_hc3 <- sqrt(sum((xc * e / (1 - h))^2) / sum(xc^2)^2)
round(se_hc3, 4)
#> [1] 0.0964
```

=== step === concept
## Simulating Unequal Spread: Does HC3 Restore 95% Coverage?
One 12-bed sample shows that `HC3` runs wider than ordinary SE, not whether it hits the promised 95% coverage across repeated trials. Let us simulate 1,000 samples of `n = 60` beds where error spread grows steeply with water (`sd = 0.08 * (water - 2)^2`, running from `0.32` kg at 4 L up to `20.5` kg at 18 L).

Here `rep()` repeats each water level by its bed count, `set.seed(102)` makes the random draws repeatable, and `qt(0.975, df = n - 2)` returns the two-sided 95% t cutoff for the slope interval.

`replicate(1000, { ... })` runs the block 1,000 times with fresh `rnorm()` noise each run and stacks each run's three `TRUE`/`FALSE` interval checks as a column; `rowMeans(hits)` averages `TRUE` as `1` and `FALSE` as `0` across each row to get the coverage rate.

```r
# Simulate 1000 fan-shaped datasets (sd grows with water) and check 95% CI coverage
set.seed(102)
water <- rep(c(4, 6, 10, 14, 18), c(15, 15, 10, 10, 10))
xc <- water - mean(water)
sxx <- sum(xc^2)
tcrit <- qt(0.975, df = 58)
hits <- replicate(1000, {
  y <- 3 + 0.5 * water + rnorm(60, sd = 0.08 * (water - 2)^2)
  fit <- lm(y ~ water)
  e <- resid(fit)
  h <- hatvalues(fit)
  se_all <- c(ols = summary(fit)$coefficients[2, 2], hc0 = sqrt(sum((xc * e)^2) / sxx^2), hc3 = sqrt(sum((xc * e / (1 - h))^2) / sxx^2))
  abs(coef(fit)[["water"]] - 0.5) <= tcrit * se_all
})
round(rowMeans(hits), 3)
#>   ols   hc0   hc3 
#> 0.784 0.917 0.939
```

Look at those three coverage rates against the 95% label on the box:

- Ordinary SE covers the true slope only `78.4%` of the time, missing more than 1 trial in 5.
- `HC0` jumps to `91.7%`, recovering most of the lost width yet staying slightly narrow.
- `HC3` reaches `93.9%`, nearly hitting the 95% target even with severe fan-shaped noise.

`HC3` solves unequal spread cleanly. Before moving to grouped greenhouse bays, lock in why `HC3` outperforms `HC0` on small samples.

=== step === quiz
## Quick Check: Why HC3 Beats HC0 on Small Samples
Fill in the missing words to lock in how `HC0`, leverage, and `HC3` fit together.

::fill-blank {"gate":true, "prompt":"High-___ beds pull the regression line toward themselves, shrinking their observed ___ until HC3 divides by ___ before squaring.", "blanks":["leverage","residual","1 - h"], "bank":["leverage","residual","1 - h","slope","cluster"], "ok":"Exactly right. High-leverage beds pull the line closer and shrink their residual; dividing by 1 - h restores that residual before HC3 squares it.", "no":"Think about what hatvalues(fit) measures, what gets shrunk when the line tilts toward a point, and what denominator HC3 adds."}
::hint One word is what `hatvalues(fit)` returns; another is the gap `e` from `resid(fit)`.

=== step === concept
## Second: When Beds Share a Greenhouse Bay
Now turn to the second problem in our greenhouse: beds that share a bay roof and irrigation pipe. In the grower's valve trial, there are `G = 20` greenhouse bays with `m = 5` tomato beds inside every bay (`100` beds total). Ten whole bays get the new drip valve (`upgraded = 1`), and ten bays keep the old valve (`upgraded = 0`).

<img src="www/lesson-diagrams/Standard-Errors-You-Can-Trust/bay-clustering-icc.webp" alt="A cutaway double-bay glass greenhouse showing five varied-height tomato pots each on its own separate kraft-tan drip stub in the left bay and five identical fruiting tomato pots linked to one thick emerald overhead header pipe with an amber valve in the right bay" data-caption="Separate beds act like five independent readings, whereas beds linked to one shared bay pipe swing together as a single reading." class="lesson-intuition-img">

Because 5 beds in one bay share shade cloth, vents, and water pressure, their errors move together instead of independently:

- At one extreme, beds inside a bay are totally unrelated, so `5` beds give `5` independent readings (`100` total). That corresponds to `ICC = 0`.
- At the other extreme, all `5` beds in a bay behave identically, so `5` beds give only `1` independent reading (`20` total). That corresponds to `ICC = 1`.

That share of total error variance coming from bay-to-bay differences rather than individual bed noise is called the **intraclass correlation** (`ICC`).

=== step === concept
## Design Effect and Effective Sample Size
Now put a realistic number on that bay sharing. Suppose `ICC = 0.50` across our 20 bays of 5 beds each, so half the error variance comes from the shared bay.

Together, those 100 beds carry `3` times more variance than 100 independent beds, leaving just `100 / 3 = 33.3` independent readings total (each 5-bed bay acts like `5 / 3 = 1.67` independent beds).

When a treatment is assigned to whole, equal-sized clusters, two formulas summarize that loss:

- The **design effect** (`DEFF = 1 + (m - 1) * ICC`) measures the variance inflation factor (here `1 + (5 - 1) * 0.50 = 3`).
- The **effective sample size** (`n_eff = (G * m) / DEFF`) converts raw rows into independent-equivalent rows (here `100 / 3 = 33.3`).

Because standard error is the square root of variance, tripling variance multiplies the true standard error by `sqrt(3) = 1.73` compared to ordinary SE. (If the predictor varied *inside* each bay instead of being assigned to whole bays, the inflation would be smaller.)

=== step === quiz
## Estimate the Effective Sample Size
Suppose those 20 greenhouse bays (5 beds each, 100 beds total) have `ICC = 0.25`. Use `DEFF = 1 + (m - 1) * ICC` to slide to the effective sample size `n_eff`.

::slider-guess {"gate":true, "min":20, "max":100, "step":1, "start":75, "answer":50, "tol":4, "label":"Effective independent beds (n_eff)", "unit":" beds", "ok":"Yes! DEFF = 1 + (5 - 1) times 0.25 = 2.0, so 100 beds act like only 100 / 2 = 50 independent beds.", "no":"Plug m = 5 and ICC = 0.25 into DEFF = 1 + (m - 1) times ICC, then divide 100 by DEFF."}
::hint First compute `(5 - 1) times 0.25`, then add `1` to get the design effect `DEFF`.
::hint Divide total beds (`100`) by `DEFF` to get `n_eff`.

=== step === concept
## Why HC0 and HC3 Cannot Fix Clustering
<img src="www/lesson-diagrams/Standard-Errors-You-Can-Trust/square-first-vs-sum-first.svg" alt="Geometric diagram comparing two beds in one bay each with score +1: HC0 squares each separately for area 1 plus 1 equals 2, while cluster-robust sums first for a 2 by 2 square of area 4 containing two extra amber cross-term squares" class="lesson-diagram">

You might hope `HC3` fixes clustering too. It does not, because `HC0` and `HC3` square each bed's `xc * e` term (called its **score**) separately before adding them up, assuming unrelated rows.

Picture one sunny bay holding just two beds that both score `a = +1` and `b = +1`:

- **Square each bed first (HC0):** `(+1)^2 + (+1)^2 = 2`.
- **Add inside the bay first:** `((+1) + (+1))^2 = 1 + 1 + 2 = 4`.

Expanding `(a + b)^2 = a^2 + b^2 + 2ab` reveals the missing amber squares in the picture: the cross-term `2ab`. When beds are independent, `a` and `b` have opposite signs as often as matching signs, so `2ab` averages to zero. Inside a shared bay, beds lean the same way together, so `2ab` stays positive and doubles the variance here.

=== step === concept
## Summing Within Each Cluster First: Cluster-Robust SE
To keep those `2ab` cross-terms automatically, add each cluster's scores `xc * e` together *before* squaring. That gives the **cluster-robust standard error** (also known as the Liang-Zeger standard error).

Below, `rho` is the `ICC` (`0.40`). Using `sd = sqrt(rho)` for the bay shocks and `sd = sqrt(1 - rho)` for individual bed noise splits the total error variance into 40% bay variance plus 60% bed variance (`0.40 + 0.60 = 1`). Indexing with `[bay]` copies each bay's one random shock onto all 5 beds inside that bay.

After fitting the line, `tapply(xc * e, bay, sum)` sums the 5 bed scores inside each bay into one bay total.

We square those `G = 20` bay sums, multiply by `G / (G - 1)` (just like sample variance adjusts for an estimated mean with `n / (n - 1)`), divide by `sum(xc^2)^2`, and take the square root.

```r
# Compare ordinary SE, HC3, and cluster-robust SE on 20 bays of 5 beds
set.seed(202)
G <- 20
rho <- 0.40
bay <- rep(1:G, each = 5)
upgraded <- rep(0:1, each = 50)
yield <- 8 + 0.5 * upgraded + rnorm(G, sd = sqrt(rho))[bay] + rnorm(100, sd = sqrt(1 - rho))
fit <- lm(yield ~ upgraded)
xc <- upgraded - mean(upgraded)
e <- resid(fit)
bay_scores <- tapply(xc * e, bay, sum)
se_ols <- summary(fit)$coefficients["upgraded", "Std. Error"]
se_hc3 <- sqrt(sum((xc * e / (1 - hatvalues(fit)))^2) / sum(xc^2)^2)
se_cr <- sqrt((G / (G - 1)) * sum(bay_scores^2) / sum(xc^2)^2)
round(c(est = coef(fit)[["upgraded"]], ols = se_ols, hc3 = se_hc3, cr = se_cr), 4)
#>    est    ols    hc3     cr 
#> 0.9061 0.1752 0.1770 0.2404
```

Look at those four numbers for the exact same valve estimate (`0.9061` kg per bed):

- Ordinary SE reports `0.1752`.
- `HC3` barely budges at `0.1770`, because it never sums inside each bay.
- Cluster-robust SE jumps to `0.2404`, about 37% wider, capturing the shared bay movement.

=== step === quiz
## Match Each Standard Error to What It Does
Pair each standard error method with the assumption it relaxes or the formula trick that defines it.

::match {"gate":true, "prompt":"Match each method to its exact role.", "pairs":[["Ordinary OLS","Pools one variance across rows and assumes independence"],["HC0","Uses each row's own squared residual without leverage scaling"],["HC3","Scales each residual by 1 / (1 - h) before squaring"],["Cluster-robust","Sums score pieces inside each group before squaring"]],"ok":"Clean sweep. You have the exact difference between pooling, row-wise squaring, leverage scaling, and summing within clusters.", "no":"Look at what happens to residuals inside each method: pooling, keeping row squares, dividing by 1 - h, or summing by cluster first."}
::hint Only one method changes the order of summing and squaring across grouped rows.

=== step === widget
## How Fast Effective Sample Size Shrinks With ICC
Here is our 20-bay greenhouse (`m = 5` beds per bay, `100` raw beds) plotted by effective sample size (`n_eff = 100 / (1 + 4 * ICC)`) across `ICC` values from `0.0` to `0.5`.

::widget chart-plotter {"data":[{"x":"ICC 0.0","y":100.0},{"x":"ICC 0.1","y":71.4},{"x":"ICC 0.2","y":55.6},{"x":"ICC 0.3","y":45.5},{"x":"ICC 0.4","y":38.5},{"x":"ICC 0.5","y":33.3}],"geoms":["bar","point"],"x":"icc","y":"n_eff","code":{"bar":"ggplot(neff_df, aes(factor(icc, levels = c(\"ICC 0.0\", \"ICC 0.1\", \"ICC 0.2\", \"ICC 0.3\", \"ICC 0.4\", \"ICC 0.5\")), n_eff)) + geom_col(fill = \"#1f7a55\") + ylim(0, 100) + labs(x = \"Intraclass correlation (ICC)\", y = \"Effective sample size (beds)\")","point":"ggplot(neff_df, aes(factor(icc, levels = c(\"ICC 0.0\", \"ICC 0.1\", \"ICC 0.2\", \"ICC 0.3\", \"ICC 0.4\", \"ICC 0.5\")), n_eff)) + geom_point(size = 4, color = \"#1f7a55\") + ylim(0, 100) + labs(x = \"Intraclass correlation (ICC)\", y = \"Effective sample size (beds)\")"}}

Toggle between `bar` and `point` to see how quickly 100 greenhouse beds shrink to `38.5` effective beds at `ICC = 0.40` and `33.3` at `ICC = 0.50`, showing why ordinary and `HC3` SEs stay too narrow.

=== step === tryit
## Your Turn: Compute Cluster-Robust SE Across 12 Bays
Now test a smaller valve trial with `G = 12` greenhouse bays and `m = 4` beds per bay (`48` beds total). Fill in the two blanks so `bay_scores` sums `xc * e` inside each bay before squaring, and `se_cr` includes the `G / (G - 1)` small-cluster multiplier.

Use `tapply()` with `sum` for `bay_scores`, then compute `se_cr` with `sqrt()`, `sum()`, `G`, `bay_scores`, and `xc`.

```r
# Compute the cluster-robust SE with the G / (G - 1) multiplier
set.seed(303)
G <- 12
m <- 4
bay <- rep(1:G, each = m)
valve <- rep(0:1, each = G * m / 2)
yield <- 7 + 0.6 * valve + rnorm(G, sd = 0.7)[bay] + rnorm(G * m, sd = 0.6)
fit <- lm(yield ~ valve)
xc <- valve - mean(valve)
e <- resid(fit)
bay_scores <- ____
se_cr <- ____
round(se_cr, 4)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(bay_scores|se_cr|sxx)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_cr[ \\t]*(?:<-|=)(?![=])(?:(?!\\bbay_scores\\b)[^\\n#;])*\\bbay_scores\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bay_scores[ \\t]*(?:<-|=)(?![=])|se_cr[ \\t]*(?:<-|=)(?![=])(?:(?!\\bsxx\\b)[^\\n#;])*\\bsxx\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sxx[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bay_scores[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]|xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*,\\s*(?:INDEX\\s*=\\s*)?bay\\s*,\\s*(?:FUN\\s*=\\s*)?(?:\"sum\"|\\x27sum\\x27|sum)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])\\s*[)]|(?:base::)?tapply\\s*[(]\\s*(?:X\\s*=\\s*)?(?:[(]\\s*(?:xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*[)]|xc\\s*\\*\\s*e|e\\s*\\*\\s*xc)\\s*,\\s*(?:INDEX\\s*=\\s*)?bay\\s*,\\s*(?:FUN\\s*=\\s*)?(?:\"sum\"|\\x27sum\\x27|sum)(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_cr[ \\t]*(?:<-|=)[ \\t]*(?:sqrt\\s*[(]\\s*(?:(?:[(]\\s*(?:(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]|sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)]))\\s*[)]|(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]|sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)]))\\s*/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2\\s*[)]|(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2)|(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*\\*\\s*[(]\\s*(?:sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2)\\s*[)]|(?:[(]\\s*(?:sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2)\\s*[)]|sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2)\\s*\\*\\s*(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])|(?:sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*G|G\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)])\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2|(?:[(]\\s*(?:sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*G|G\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)])\\s*[)]|(?:sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*G|G\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]))\\s*/\\s*[(]\\s*(?:[(]\\s*(?:G\\s*-\\s*1)\\s*[)]\\s*\\*\\s*(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2|(?:[(]\\s*(?:(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\s*[)]|(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))\\^2\\s*\\*\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)])\\s*[)]|sqrt\\s*[(]\\s*(?:(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*\\*\\s*sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]|sum\\s*[(]\\s*(?:(?:[(]\\s*(?:bay_scores)\\s*[)]|bay_scores)\\^2|bay_scores\\s*\\*\\s*bay_scores)\\s*[)]\\s*\\*\\s*(?:[(]\\s*(?:G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)])\\s*[)]|G\\s*/\\s*[(]\\s*(?:G\\s*-\\s*1)\\s*[)]))\\s*[)]\\s*/\\s*(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)]|sxx))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_cr[ \\t]*(?:<-|=)(?![=])(?:(?!\\bsxx\\b)[^\\n#;])*\\bsxx\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sxx[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:sum\\s*[(]\\s*(?:xc\\^2)\\s*[)])\\s*[)]|sum\\s*[(]\\s*(?:xc\\^2)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate": true, "ok": "Nice work. Summing xc times e inside each bay with tapply before squaring keeps the shared bay movement, and G / (G - 1) adjusts for the finite number of bays.", "no": "Check both lines: use tapply(xc times e, bay, sum) so you sum before squaring, then multiply sum(bay_scores^2) by G / (G - 1), divide by sum(xc^2)^2, and take sqrt."}
::hint Use `tapply(xc times e, bay, sum)` so residuals inside each bay combine before squaring.
::hint Multiply `sum(bay_scores^2)` by `G / (G - 1)`, divide by `sum(xc^2)^2`, and wrap the whole expression in `sqrt()`.
::solution
```r
# Compute the cluster-robust SE with the G / (G - 1) multiplier
set.seed(303)
G <- 12
m <- 4
bay <- rep(1:G, each = m)
valve <- rep(0:1, each = G * m / 2)
yield <- 7 + 0.6 * valve + rnorm(G, sd = 0.7)[bay] + rnorm(G * m, sd = 0.6)
fit <- lm(yield ~ valve)
xc <- valve - mean(valve)
e <- resid(fit)
bay_scores <- tapply(xc * e, bay, sum)
se_cr <- sqrt((G / (G - 1)) * sum(bay_scores^2) / sum(xc^2)^2)
round(se_cr, 4)
#> [1] 0.2799
```

=== step === concept
## Simulating Clustered Data: Coverage Side by Side
Now run 1,000 simulated greenhouse trials (`G = 20` bays, `m = 5` beds, `ICC = 0.40`, true valve lift `0.5` kg) to verify 95% confidence interval coverage.

Notice the degrees of freedom difference: ordinary OLS and `HC3` pretend there are `n = 100` independent beds (`df = n - 2 = 98`), while cluster-robust inference treats the `G = 20` bays as the independent units (`df = G - 1 = 19`).

```r
# Simulate 1000 clustered trials (G = 20 bays, 5 beds each, ICC = 0.40)
set.seed(404)
G <- 20
bay <- rep(1:G, each = 5)
upgraded <- rep(0:1, each = 50)
xc <- upgraded - mean(upgraded)
sxx <- sum(xc^2)
hits <- replicate(1000, {
  y <- 8 + 0.5 * upgraded + rnorm(G, sd = sqrt(0.4))[bay] + rnorm(100, sd = sqrt(0.6))
  fit <- lm(y ~ upgraded)
  e <- resid(fit)
  se_all <- c(ols = summary(fit)$coefficients[2, 2], hc3 = sqrt(sum((xc * e / (1 - hatvalues(fit)))^2) / sxx^2), cr = sqrt((G / (G - 1)) * sum(tapply(xc * e, bay, sum)^2) / sxx^2))
  abs(coef(fit)[["upgraded"]] - 0.5) <= c(qt(0.975, 98), qt(0.975, 98), qt(0.975, G - 1)) * se_all
})
round(rowMeans(hits), 3)
#>   ols   hc3    cr 
#> 0.776 0.780 0.943
```

Those three percentages tell the whole story:

- Ordinary SE covers the true effect only `77.6%` of the time.
- `HC3` sits at `78.0%`, basically no better than ordinary SE on clustered data.
- Cluster-robust SE with `df = G - 1` jumps straight back to `94.3%`, matching the 95% promise.

=== step === quiz
## Put the Cluster-Robust Steps in Order
Arrange the four operations in the exact order R runs them to compute a cluster-robust standard error for a slope.

::reorder {"gate":true, "prompt":"Order these four steps from first to last.", "ok":"You nailed the sequence: fit first, form row scores, sum inside each cluster before squaring, then scale by G / (G - 1) and take the square root.", "no":"Remember you need residuals before row scores, and you must sum inside each cluster before you square them."}
- Fit `lm()` and pull `e <- resid(fit)` and `xc <- x - mean(x)`.
- Multiply each row's centered predictor by its residual (`xc * e`).
- Sum those row scores inside each cluster with `tapply(xc * e, cluster, sum)`.
- Square the cluster sums, add them, multiply by `G / (G - 1)`, divide by `sum(xc^2)^2`, and take `sqrt()`.
::hint Start from fitting the model; finish with `sqrt()`.

=== step === concept
## Watch Out When You Only Have a Few Clusters
Do not assume `tapply()` by bay solves every sample size. Cluster-robust SEs rely on having enough **independent clusters** (`G`), not just lots of rows (`n`).

Suppose a grower tests the valve in only `G = 8` bays (4 upgraded, 4 standard) with 5 beds each (`40` beds total). Even with `40` rows, you still have only `8` independent bays.

Using `1.96` (a large-sample normal cutoff) makes intervals too narrow, while `qt(0.975, df = G - 1)` gives `2.365` instead.

```r
# Compare 1.96 vs qt(0.975, df = G - 1) for G = 8 bays, 5 beds each, ICC = 0.40
set.seed(505)
G <- 8
bay <- rep(1:G, each = 5)
upgraded <- rep(0:1, each = 20)
xc <- upgraded - mean(upgraded)
sxx <- sum(xc^2)
t_small <- qt(0.975, df = G - 1)
hits <- replicate(1000, {
  y <- 8 + 0.5 * upgraded + rnorm(G, sd = sqrt(0.4))[bay] + rnorm(40, sd = sqrt(0.6))
  fit <- lm(y ~ upgraded)
  se_cr <- sqrt((G / (G - 1)) * sum(tapply(xc * resid(fit), bay, sum)^2) / sxx^2)
  abs(coef(fit)[["upgraded"]] - 0.5) <= c(z_196 = 1.96, t_G_minus_1 = t_small) * se_cr
})
round(c(t_cutoff = t_small, rowMeans(hits)), 3)
#>    t_cutoff       z_196 t_G_minus_1 
#>       2.365       0.865       0.920
```

At `G = 8` bays, using `1.96` covers the truth only `86.5%` of the time. Switching to `qt(0.975, df = 7) = 2.365` lifts coverage to `92.0%`.

It still sits under `95%` because with only 8 bays, `se_cr` itself fluctuates widely and runs slightly narrow. When `G` is small (roughly under 30 to 40 clusters), treat cluster-robust intervals as a rough lower bound on uncertainty and avoid overconfident claims.

=== step === quiz
## Quick Check: Pick Every True Statement
Check every statement below that holds true for standard errors on grouped or fan-shaped data.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"All three right. HC3 handles unequal spread, cluster-robust handles grouped correlation using G - 1 degrees of freedom, and adding more beds inside the same 8 bays cannot replace adding more bays.", "no":"Careful: HC3 still assumes independent rows, and more beds inside the same 8 bays still share the same 8 bay effects."}
- `HC3` fixes heteroskedasticity on independent rows, yet fails on clustered beds.
- Cluster-robust SE works by summing row scores inside each cluster before squaring.
- With 8 bays of 20 beds each (160 rows), adding more beds per bay gives the same safety as testing 30 separate bays.
- With modest cluster count `G`, use `qt(0.975, df = G - 1)` rather than `1.96`.
::hint Ask which count actually limits information when beds inside one bay share a roof and pump: `G` or `n`.

=== step === widget
## Clustered Coverage Side by Side
Here are the exact 95% confidence interval coverage percentages from our 1,000-trial clustered greenhouse simulation (`G = 20` bays, `m = 5` beds, `ICC = 0.40`). Toggle between `bar` and `point` to inspect the gap, and run the chart snippet to draw it with `ggplot2`.

::widget chart-plotter {"data":[{"x":"Ordinary OLS","y":77.6},{"x":"HC3 robust","y":78.0},{"x":"Cluster-robust","y":94.3}],"geoms":["bar","point"],"x":"method","y":"coverage","code":{"bar":"ggplot(cov_df, aes(factor(method, levels = c(\"Ordinary OLS\", \"HC3 robust\", \"Cluster-robust\")), coverage)) + geom_col(fill = \"#1f7a55\") + geom_hline(yintercept = 95, linetype = \"dashed\") + ylim(0, 100) + labs(x = \"Standard error method\", y = \"95% CI coverage (%)\")","point":"ggplot(cov_df, aes(factor(method, levels = c(\"Ordinary OLS\", \"HC3 robust\", \"Cluster-robust\")), coverage)) + geom_point(size = 4, color = \"#1f7a55\") + geom_hline(yintercept = 95, linetype = \"dashed\") + ylim(0, 100) + labs(x = \"Standard error method\", y = \"95% CI coverage (%)\")"}}

Press Run to draw the `ggplot2` chart with a dashed target line at `95%`: only cluster-robust inference closes the gap from roughly `78%` up to `94.3%`.

=== step === concept
## Which Standard Error Should You Reach For?
Returning to our greenhouse grower: the 100 tomato beds came from 20 shared bays, so ordinary SE and `HC3` both gave false confidence. Grouping the score sums by bay and using `df = G - 1` delivers intervals that hold up across new bays, and bonus: cluster-robust SE also allows unequal spread across bays at the same time, because each bay sum is squared separately instead of pooled.

| Method | Allows unequal spread? | Allows within-cluster correlation? | Degrees of freedom |
|---|---|---|---|
| **Ordinary OLS** | No | No | `n - 2` |
| **HC3 robust** | Yes | No | `n - 2` |
| **Cluster-robust** | Yes | Yes | `G - 1` |

When data are truly independent with steady spread, ordinary SE is fine. When spread fans out across independent rows, reach for `HC3`. Whenever observations share a group (bays, classrooms, clinics, stations), sum scores by cluster and watch your cluster count `G`.

=== step === concept
## References
::prose-only the sources are text, not a visual
- White, H. (1980). [A Heteroskedasticity-Consistent Covariance Matrix Estimator and a Direct Test for Heteroskedasticity](https://doi.org/10.2307/1912934), *Econometrica*, 48(4), 817-838.
- MacKinnon, J. G., and White, H. (1985). [Some Heteroskedasticity-Consistent Covariance Matrix Estimators with Improved Finite Sample Properties](https://doi.org/10.1016/0304-4076%2885%2990158-7), *Journal of Econometrics*, 29(3), 305-325.
- Liang, K.-Y., and Zeger, S. L. (1986). [Longitudinal Data Analysis Using Generalized Linear Models](https://doi.org/10.1093/biomet/73.1.13), *Biometrika*, 73(1), 13-22.
- Cameron, A. C., and Miller, D. L. (2015). [A Practitioner's Guide to Cluster-Robust Inference](https://doi.org/10.3368/jhr.50.2.317), *Journal of Human Resources*, 50(2), 317-372.

=== step === complete
## You Can Pick Standard Errors That Hold Up
You can now diagnose why ordinary standard errors break under unequal spread and under grouped observations, and compute `HC0`, `HC3`, and Liang-Zeger cluster-robust standard errors in pure base R. You also checked via simulation why `HC3` rescues fan-shaped data yet misses clustered correlation, and why modest cluster counts call for `df = G - 1` instead of `1.96`.
