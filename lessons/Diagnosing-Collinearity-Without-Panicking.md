---
title: "Linear Regression, Properly Lesson 3: Multicollinearity and Variance Inflation Factors (VIF)"
catalog_blurb: "Compute VIF in base R and decide when collinearity matters."
description: "Why overlapping predictors widen individual slope standard errors without hurting R-squared or typical predictions, how to compute VIF = 1 / (1 - R^2_j) in base R, and when to act versus leave it alone."
keywords: "multicollinearity, variance inflation factor, VIF, standard error inflation, auxiliary regression, centering, linear regression, R"
post_type: "LESSON"
curriculum_id: "4.60.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "3"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "The-Five-Assumptions-Ranked-by-What-They-Cost.html"
course_next: "Robust-Standard-Errors-and-When-They-Are-Not-Enough.html"
target_minutes: "14"
---

=== step === cover
## Multicollinearity and Variance Inflation Factors (VIF)

<img src="www/lesson-scenes/Diagnosing-Collinearity-Without-Panicking.svg" alt="Flat textbook illustration of a house cutaway with attic insulation, a rolled measuring tape, and a folded heating bill" class="lesson-scene-img">

You are a home energy auditor advising homeowners and a local utility rebate program on winter heating costs. Each rebate helps pay for extra attic insulation, and both the utility and the homeowners want an honest dollar estimate of how much a monthly heating bill drops for every point of attic insulation added.

You audit 45 single-family homes during one cold winter. For each home, you record the monthly winter heating bill, the attic insulation thickness rated as an R-value, and two overlapping size measurements: total floor area from county tax records and heated living area measured room by room indoors.

When you fit a regression using only total floor area and attic insulation, the story looks clear: bigger homes cost more to heat, better insulation lowers the bill, and the standard errors are tight.

Then a colleague suggests adding heated living area too, so the model accounts for both size numbers. Suddenly both size slopes look smaller and statistically uncertain, with total floor area's standard error more than six times wider than before and heated living area's nearly as wide. Yet overall R-squared barely moves and typical predicted bills barely change.

Why does that happen, how do you measure the damage in base R, and when should you fix it versus leave it alone?

=== step === concept
## Four Homes Where Two Sizes Move Together

Before running a regression, look at the first four audited homes. Each row lists total floor area (`total_sqft`), heated living area (`living_sqft`), attic insulation (`attic_r`), and monthly winter heating bill (`bill`).

| Home | `total_sqft` | `living_sqft` | Gap (unheated) | `attic_r` | `bill` ($) |
|---|---|---|---|---|---|
| 1 | 1980 | 1700 | 280 | R-41 | 213 |
| 2 | 1340 | 1070 | 270 | R-44 | 141 |
| 3 | 1800 | 1580 | 220 | R-33 | 252 |
| 4 | 2200 | 2000 | 200 | R-36 | 242 |

Across these four houses, `total_sqft` swings by 860 sq ft (from 1,340 to 2,200), while `living_sqft` tracks right behind it, always sitting 200 to 280 sq ft smaller. That narrow gap is unheated space such as garages, closets, and utility bays.

Now picture what a multiple regression tries to ask: "If `total_sqft` grows by 100 sq ft while `living_sqft` stays completely frozen, how much does the bill change?" These four homes give almost no evidence for that question, because the two measurements move up and down together.

=== step === quiz
## Quick Check: Why Holding One Fixed Is Hard

In the four homes you just saw, what makes it difficult to estimate the separate effect of `total_sqft` while holding `living_sqft` constant?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because total_sqft and living_sqft rise and fall almost in lockstep, the data rarely changes one while leaving the other frozen.", "no":"Check each option against the four-home numbers: heating bills vary from $141 to $252, and regression allows multiple predictors measured in square feet. Focus on how total_sqft and living_sqft move together."}
- The heating bill barely changes across those four homes.
- The two size measurements move together, leaving very little variation in one when the other is held fixed.
- A regression cannot include two variables measured in square feet at the same time.
::hint Compare the 860 sq ft swing in total floor area with the 200 to 280 sq ft gap between total and living area.

=== step === concept
## Watch the Slopes Wobble While Fit Holds Steady

Now let us build the full 45-home audit dataset in R and compare two models: `m_base` (using only `total_sqft` and `attic_r`) and `m_both` (adding `living_sqft`). The simulated monthly bill starts at `$110`, adds `$0.12` per heated sq ft and `$0.02` per unheated sq ft, subtracts `$2.80` per insulation point, and adds random noise (`sd = $20`).

```r
# Compare the baseline model against adding overlapping living_sqft
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)  # -1 rounds to nearest 10
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)      # -1 rounds to nearest 10
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_base <- lm(bill ~ total_sqft + attic_r, data = homes)
m_both <- lm(bill ~ total_sqft + living_sqft + attic_r, data = homes)
round(summary(m_base)$coefficients, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  79.2392    23.1786  3.4186   0.0014
#> total_sqft    0.1309     0.0078 16.8748   0.0000
#> attic_r      -3.1771     0.4617 -6.8818   0.0000
round(summary(m_both)$coefficients, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept) 100.9796    25.9551  3.8906   0.0004
#> total_sqft    0.0454     0.0503  0.9021   0.3723
#> living_sqft   0.0837     0.0488  1.7174   0.0935
#> attic_r      -3.1376     0.4519 -6.9431   0.0000
round(c(R2_base = summary(m_base)$r.squared, R2_both = summary(m_both)$r.squared), 3)
#> R2_base R2_both 
#>   0.893   0.900
```

Look at what happens when `living_sqft` enters alongside `total_sqft`. In `m_base`, `total_sqft` has a tiny standard error of `0.0078` (`p < 0.0001`). In `m_both`, both size standard errors blow up to `0.0503` (over 6 times wider!) and `0.0488`, pushing both p-values above `0.05` (`0.3723` and `0.0935`).

Yet overall R-squared does not fall at all: it ticks up slightly from `0.893` to `0.900`. And look at `attic_r`: its slope (`-3.18` vs `-3.14`) and standard error (`0.46` vs `0.45`) barely budge.

This pattern has a name: **multicollinearity**, meaning one predictor can be predicted very accurately from the other predictors in the model.

=== step === concept
## Why the Size Slopes Shifted When Both Entered

::prose-only unpacks how holding one size fixed shifts the partial slopes to $0.02 and $0.10

Notice also why the `total_sqft` estimate dropped from `0.1309` to `0.0454`: adding `living_sqft` changes what each **partial slope** (slope while holding the other predictor fixed) measures.

In our simulation rule, heated space costs `$0.12` per sq ft and unheated space costs `$0.02`. Without `living_sqft`, `total_sqft` in `m_base` tracks mostly heated space (since unheated space stays near 240 sq ft across houses), landing near `$0.12` at `0.1309`. Once `living_sqft` is held fixed, an extra square foot of `total_sqft` is purely *unheated* space, whose true slope is `$0.02`.

Now swap roles on one concrete 2,000 sq ft home (`1,760` living + `240` unheated). Holding `total_sqft` fixed at `2,000` and raising `living_sqft` by 1 sq ft (`1,761` living + `239` unheated) replaces 1 unheated sq ft with 1 heated sq ft, moving the bill by `+$0.12 - $0.02 = +$0.10` (matching our `0.0837` estimate in `m_both`).

So the shift in the point estimates is mostly a change in meaning; the real collinearity damage is the massive standard errors (`0.0503` and `0.0488`) that leave both slopes uncertain.

=== step === concept
## Why Overlapping Predictors Starve the Slope

To see why those standard errors exploded, picture all 45 homes side by side. A regression estimates each predictor's slope using only the **leftover variation** in that predictor that the other predictors cannot already account for.

<img src="www/lesson-diagrams/Diagnosing-Collinearity-Without-Panicking/collinear-overlap.svg" alt="Two scatter plots of the 45 audited homes: total_sqft versus living_sqft hugging a tight diagonal ribbon with r = 0.989, beside total_sqft versus attic_r forming a wide cloud with r = -0.070" class="lesson-diagram">

On the left, `total_sqft` and `living_sqft` share a correlation of `r = 0.989`. Once you pin down a house's `total_sqft` (say 2,200 sq ft), `living_sqft` sits 80 to 370 sq ft below it across all 45 homes (roughly 1,830 to 2,120 sq ft), leaving only a narrow 290 sq ft band of independent room.

That leaves almost no independent information to pin down which size column deserves credit for the heating bill.

On the right, `total_sqft` and `attic_r` have a correlation of only `r = -0.070`. Knowing a house's floor area tells you almost nothing about its attic insulation, so `attic_r` keeps its full spread (R-15 to R-50) and its sharp, stable standard error.

=== step === quiz
## Quick Check: Spot What Collinearity Actually Changed

When we added `living_sqft` alongside `total_sqft` in the 45-home model, which statements are true? Select every statement that holds.

| Term | `m_base` Estimate (Std. Error) | `m_base` <code>Pr(&gt;&#124;t&#124;)</code> | `m_both` Estimate (Std. Error) | `m_both` <code>Pr(&gt;&#124;t&#124;)</code> |
|---|---|---|---|---|
| `total_sqft` | 0.1309 (0.0078) | 0.0000 | 0.0454 (0.0503) | 0.3723 |
| `living_sqft` | not in model | n/a | 0.0837 (0.0488) | 0.0935 |
| `attic_r` | -3.1771 (0.4617) | 0.0000 | -3.1376 (0.4519) | 0.0000 |
| R-squared | 0.893 | n/a | 0.900 | n/a |

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Spot on. The overlap widened the size standard errors and hid their individual p-values, while R-squared and attic_r stayed practically unchanged.", "no":"Compare in the table above: check R-squared (0.893 to 0.900), attic_r (-3.1771 to -3.1376), and the p-values for total_sqft and living_sqft."}
- The standard error on `total_sqft` jumped by more than six times.
- Overall R-squared collapsed below 0.50 once the duplicate size variable entered.
- Neither `total_sqft` nor `living_sqft` had a p-value below 0.05 in `m_both`.
- The estimated insulation effect (`attic_r`) barely changed.
::hint Compare in the table above: check the `Std. Error` and `Pr(>|t|)` values for `m_base` and `m_both`, plus the R-squared row.

=== step === concept
## Same True Rule, Flipping Signs in Another Sample

A wide standard error does not just push a p-value above 0.05. It also makes the split of credit between two overlapping predictors wobble wildly from one sample to the next.

Here is a second random sample of 45 homes drawn from the exact same physical rule (`set.seed(3)` instead of `set.seed(43)`), where adding 1 heated sq ft (with unheated space held fixed) genuinely raises winter heating bills by `$0.12`.

```r
# Draw a second 45-home sample from the exact same true rule
set.seed(3)
total_2 <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated_2 <- round(rnorm(45, mean = 240, sd = 75), -1)
living_2 <- total_2 - unheated_2
attic_2 <- round(rnorm(45, mean = 32, sd = 7))
bill_2 <- round(110 + 0.12 * living_2 + 0.02 * unheated_2 - 2.8 * attic_2 + rnorm(45, 0, 20), 0)

m_both_2 <- lm(bill_2 ~ total_2 + living_2 + attic_2)
round(summary(m_both_2)$coefficients, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  76.5383    31.0353  2.4662   0.0179
#> total_2       0.1435     0.0554  2.5906   0.0132
#> living_2     -0.0218     0.0568 -0.3842   0.7028
#> attic_2      -2.7497     0.6630 -4.1476   0.0002
```

In our first audit (`set.seed(43)`), `living_sqft` got most of the credit (`+0.084`) and `total_sqft` shrank (`+0.045`). In this second sample, `living_2` flips negative (`-0.0218`) while `total_2` grabs everything (`+0.1435`).

Notice the physics never reversed. Heated rooms still cost real money to warm, and adding 1 heated sq ft increases both `total_2` and `living_2` by 1, so raising both adds their two slopes together.

That is why their sum still tracks the `$0.12` heated-area cost (`0.1435 - 0.0218 = 0.1217`), almost identical to our first audit (`0.0454 + 0.0837 = 0.1291`). The model knows how much house size matters overall; it just struggles to split that credit between two near-duplicate columns.

=== step === concept
## Wide, Honest 95% Confidence Intervals

Before checking predicted bills, inspect the 95% confidence intervals from `m_both` in our first audit (`set.seed(43)`). They translate those wide standard errors directly into plausible slope ranges:

```r
# Inspect 95% confidence intervals for all slopes in m_both
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_both <- lm(bill ~ total_sqft + living_sqft + attic_r, data = homes)
round(confint(m_both), 3)
#>              2.5 %  97.5 %
#> (Intercept) 48.562 153.397
#> total_sqft  -0.056   0.147
#> living_sqft -0.015   0.182
#> attic_r     -4.050  -2.225
```

Both size intervals are wide and cross zero (`-0.056` to `0.147` and `-0.015` to `0.182`), honestly signaling how little the data can separate them. Meanwhile, `attic_r` stays tight (`-4.050` to `-2.225`), comfortably catching the true `-$2.80` savings per insulation point.

=== step === concept
## Typical Homes Stay Accurate; Unusual Homes Drift

As sample 2 showed, the sum of the two size slopes stays near `$0.12`, so predictions for ordinary homes stay right on target. Compare `m_base` and `m_both` on two test homes:

- **Typical home:** `2,000` total, `1,760` living, R-32 (`240` sq ft gap, inside our 80 to 370 sq ft audit data).
- **Unusual home:** `2,000` total, `1,200` living, R-32 (`800` sq ft gap, far outside our audit data).

In the code below, `unname()` simply strips `predict()`'s default row label `'1'` so the printed names stay clean:

```r
# Compare predictions for a typical home vs an unusual out-of-strip home
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_base <- lm(bill ~ total_sqft + attic_r, data = homes)
m_both <- lm(bill ~ total_sqft + living_sqft + attic_r, data = homes)
typical <- data.frame(total_sqft = 2000, living_sqft = 1760, attic_r = 32)
unusual <- data.frame(total_sqft = 2000, living_sqft = 1200, attic_r = 32)
round(c(base_typ = unname(predict(m_base, typical)), both_typ = unname(predict(m_both, typical)),
        base_odd = unname(predict(m_base, unusual)), both_odd = unname(predict(m_both, unusual))), 2)
#> base_typ both_typ base_odd both_odd 
#>   239.28   238.74   239.28   191.86
```

- **Typical home:** `m_base` (`$239.28`) and `m_both` (`$238.74`) agree within `$0.54`.
- **Unusual home:** Our rule puts its true expected bill at `$180.40` (`110 + 0.12 * 1200 + 0.02 * 800 - 2.8 * 32`). `m_base` stays flat at `$239.28` because it ignores the 560 sq ft drop in heated area.
- **Unstable extrapolation:** `m_both` drops to `$191.86` in *this* sample, yet rides on hugely uncertain slopes. Plugging that same unusual home into sample 2 (`set.seed(3)`, where `living_2` flipped negative) shoots the prediction up to `$249.43`, nearly `$70` above `$180.40`!

Collinearity keeps **in-distribution predictions** reliable, while extrapolating into combinations your data never observed blows up prediction uncertainty (even though individual slope estimates and p-values already suffered inside the data).

=== step === quiz
## Predict the Prediction Gap

Suppose a new neighborhood home fits the usual pattern: 2,400 total sq ft, 2,160 living sq ft (a typical 240 sq ft unheated gap), and R-35 attic insulation. Roughly how far apart will `predict(m_both, new_home)` and `predict(m_base, new_home)` be?

::predict {"correct":1, "gate":true, "code":"round(predict(m_both, new_home) - predict(m_base, new_home), 2)", "ok":"Right! The exact difference is -$1.11. Because this home keeps the usual 240 sq ft gap between total and living area, the two models cancel out their slope wobble and agree closely.", "no":"Check whether this new home matches the typical 80 to 370 sq ft unheated gap seen in our 45 audited homes. Only unusual combinations outside that strip diverge sharply."}
- Within about $1 to $2 of each other
- Off by roughly $45
- Off by more than $120
::hint Subtract 2,160 from 2,400 to see if this house sits inside our observed 80 to 370 sq ft unheated gap.

=== step === widget
## Slide the Overlap From Zero to Near-Duplicate

Our 45-home audit showed one snapshot at `r = 0.989`. To see the full pattern across every level of overlap, drag the slider below.

This interactive lab runs 2,000 fresh synthetic studies (`n = 60` rows each, separate from our home audit) and displays 30 sample interval bars in the lower panel.

Slide slowly from `r = 0.000` to `r = 0.995` and compare the two flat lines on top against the bold width multiplier readout beneath the chart. Because the bar plot auto-rescales its horizontal axis at each step to keep all 30 sample interval bars on screen, watch that reported multiplier climb up to `14.1x` rather than pixel bar length.

::widget assumption-dial {"assumption":"multicollinearity","levels":11,"start":0,"seed":17}

Notice what stays flat across the whole slider: **R-squared** holds near `0.68`, and **interval coverage** (the share of those 2,000 intervals that catch the true slope) stays steady near 95%. Collinearity creates wide, honest intervals, not biased or broken ones.

One quick note on that `14.1x` readout: to hold `R-squared` steady near `0.68`, this sandbox also widens random noise slightly as `r` rises (by up to `1.4x`). Next, we will compute VIF in base R to isolate the exact inflation from predictor overlap alone.

=== step === quiz
## Quick Check: Summarize What Moves and What Holds

Fill in the three blanks based on the simulation lab you just dragged across.

::fill-blank {"gate":true, "prompt":"Severe collinearity leaves overall ___ and 95% interval ___ intact, while individual slope ___ become much wider.", "blanks":["R-squared","coverage","standard errors"], "bank":["R-squared","coverage","standard errors","bias","sample size"], "ok":"Exactly right. Collinearity inflates slope uncertainty without lowering R-squared or breaking the 95% promise of the confidence intervals.", "no":"Look at the two top lines in the lab (which stay flat) versus the bold width multiplier readout beneath the chart (which climbs to 14.1x as the bars rescale)."}
::hint Two of the three blanks describe quantities that stayed flat across the entire slider from none to severe.

=== step === concept
## Step 1: Fit an Auxiliary Regression in Base R

The simulation showed overlap widens standard errors while leaving R-squared intact; now let us measure that overlap directly from the predictors in two base-R steps that give us the **Variance Inflation Factor (VIF)**.

Checking a correlation pair with `cor()` only catches overlap between **two** columns at a time. A stronger check asks: how well can **all the other predictors together** predict predictor `j` (whichever column you are checking)?

To measure that, you fit an **auxiliary regression**: put one predictor on the left side of `~`, put all the remaining predictors on the right side, and leave the outcome (`bill`) out completely. Then read `summary(aux)$r.squared`, which we call `R^2_j`.

```r
# Fit auxiliary regressions for each predictor (leaving bill out)
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
homes <- data.frame(total_sqft, living_sqft, attic_r)

r2_total <- summary(lm(total_sqft ~ living_sqft + attic_r, data = homes))$r.squared
r2_living <- summary(lm(living_sqft ~ total_sqft + attic_r, data = homes))$r.squared
r2_attic <- summary(lm(attic_r ~ total_sqft + living_sqft, data = homes))$r.squared

round(c(total = r2_total, living = r2_living, attic_r = r2_attic), 4)
#>   total  living attic_r 
#>  0.9774  0.9774  0.0075
```

Look how sharply this separates our predictors: `living_sqft` and `attic_r` together explain **97.74%** of the variation in `total_sqft` (leaving only 2.26% independent), whereas `total_sqft` and `living_sqft` explain less than **1%** (`0.0075`) of `attic_r`.

Unlike pairwise `cor()`, auxiliary regression also catches three-way overlap, such as including `total_sqft`, `living_sqft`, and `unheated_sqft` at once, where two columns reconstruct the third completely even when no single pair hits 1.0.

=== step === concept
## Step 2: Turn Auxiliary R-Squared Into VIF and sqrt(VIF)

Start with the leftover fraction we just measured. For `total_sqft`, the other predictors explain `R^2_j = 0.9774`, leaving only `1 - 0.9774 = 0.0226` (just 2.26%) of independent variation. Having only 2.26% usable variation acts like roughly 1/44th as much independent information, swelling the slope's variance (its standard error squared) by roughly `1 / 0.0226 = 44.2x` (`44.30x` using unrounded `R^2_j = 0.977427`).

By contrast, `attic_r` has `R^2_j = 0.0075`, leaving `0.9925` independent variation and swelling variance by only `1.01x`.

That ratio is the **Variance Inflation Factor (VIF)**, computed with one base-R formula (zero external packages needed):

`VIF_j = 1 / (1 - R^2_j)`

Because `VIF` multiplies the **variance** of a slope estimate, take **sqrt(VIF)** to read how many times wider the **standard error** becomes compared with an uncorrelated predictor.

```r
# Compute VIF and sqrt(VIF) in base R
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
homes <- data.frame(total_sqft, living_sqft, attic_r)

r2_total <- summary(lm(total_sqft ~ living_sqft + attic_r, data = homes))$r.squared
r2_attic <- summary(lm(attic_r ~ total_sqft + living_sqft, data = homes))$r.squared
vif_total <- 1 / (1 - r2_total)
vif_attic <- 1 / (1 - r2_attic)
round(c(vif_total = vif_total, sqrt_total = sqrt(vif_total),
        vif_attic = vif_attic, sqrt_attic = sqrt(vif_attic)), 2)
#>  vif_total sqrt_total  vif_attic sqrt_attic 
#>      44.30       6.66       1.01       1.00
```

`VIF = 44.30` looks terrifying until you take the square root: `sqrt(44.30) = 6.66`. Meanwhile, `attic_r` sits at `VIF = 1.01` and `sqrt(VIF) = 1.00`: zero meaningful inflation.

=== step === concept
## Check sqrt(VIF) Against the Actual Standard Error Jump

Let us compare that `6.66x` forecast directly against the actual standard error jump for `total_sqft` when `living_sqft` enters the model, alongside each model's residual standard error (`summary(...)$sigma`, the typical leftover prediction error in dollars).

```r
# Compare sqrt(VIF) against the actual SE ratio and residual standard errors
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_base <- lm(bill ~ total_sqft + attic_r, data = homes)
m_both <- lm(bill ~ total_sqft + living_sqft + attic_r, data = homes)
se_ratio <- summary(m_both)$coefficients["total_sqft", "Std. Error"] /
            summary(m_base)$coefficients["total_sqft", "Std. Error"]
round(c(se_ratio = se_ratio,
        sigma_base = summary(m_base)$sigma,
        sigma_both = summary(m_both)$sigma), 2)
#>   se_ratio sigma_base sigma_both 
#>       6.49      21.79      21.30
```

The actual SE jumped `6.49x`, just below `sqrt(VIF) = 6.66`. Two small effects explain why:

- Leftover prediction error is slightly lower (`$21.30` in `m_both` vs `$21.79` in `m_base`), which slightly trims `m_both`'s SE and nudges the ratio down.
- `total_sqft` has a tiny `-0.070` correlation with `attic_r` in `m_base`, which makes `m_base`'s starting SE slightly wider than it would be with zero overlap, trimming the ratio just below `6.66x`.

=== step === quiz
## Estimate the Standard Error Multiplier

Suppose a predictor in another regression has an auxiliary `R^2_j = 0.9375`, which gives `VIF = 1 / (1 - 0.9375) = 16`. Roughly how many times **wider** is its slope standard error compared with zero overlap?

::slider-guess {"gate":true, "min":1, "max":16, "step":0.5, "start":8, "answer":4, "tol":0.5, "label":"Standard error multiplier for VIF = 16:", "unit":"x", "ok":"Nice catch! VIF inflates variance by 16x, so the standard error grows by sqrt(16) = 4x, not 16x.", "no":"Remember that VIF measures variance inflation (standard error squared). Take the square root of VIF to translate it into standard error width."}
::hint Variance is the standard error squared, so reverse the square with `sqrt(16)`.

=== step === tryit
## Try It: Compute VIF and sqrt(VIF) for Heated Living Area

Complete the two `____` blanks below to fit the auxiliary regression for `living_sqft` against the other two predictors (`total_sqft` and `attic_r`, leaving `bill` out), calculate `vif_living`, and print `sqrt(vif_living)`.

```r
# Compute VIF and sqrt(VIF) for living_sqft using only base R
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

aux_living <- lm(____, data = homes)
r2_living <- summary(aux_living)$r.squared
vif_living <- ____
round(c(vif = vif_living, se_mult = sqrt(vif_living)), 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*aux_living[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*lm[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft)|living_sqft[ \\t]*~[ \\t]*[.][ \\t]*-[ \\t]*bill)|(?:(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft)|living_sqft[ \\t]*~[ \\t]*[.][ \\t]*-[ \\t]*bill)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?homes|(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft))[ \\t]*[)][ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*r2_living[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*(?:[(][ \\t]*summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared[ \\t]*[)]|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*vif_living[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?:(?![\\s\\S]*(?:^|\\n)[ \\t]*vif_living[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))|(?=[\\s\\S]*(?:^|\\n)[ \\t]*r2_living[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared[ \\t]*[)]|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?=[\\s\\S]*(?:^|\\n)[ \\t]*aux_living[ \\t]*(?:<-|=)[ \\t]*lm[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft)|living_sqft[ \\t]*~[ \\t]*[.][ \\t]*-[ \\t]*bill)|(?:(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft)|living_sqft[ \\t]*~[ \\t]*[.][ \\t]*-[ \\t]*bill)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?homes|(?:homes[ \\t]*[$][ \\t]*)?living_sqft[ \\t]*~[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft))[ \\t]*[)][ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*vif_living[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_living|summary[ \\t]*[(][ \\t]*aux_living[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\\"\\x27\\\\\\r\\n]|\\\"(?:\\\\.|[^\\\"\\\\\\r\\n])*\\\"|\\x27(?:\\\\.|[^\\x27\\\\\\r\\n])*\\x27)*\\bsqrt[ \\t]*[(][ \\t]*vif_living[ \\t]*[)])[\\s\\S]+$", "gate": true, "ok": "Clean base-R calculation! You get VIF = 44.35 and sqrt(VIF) = 6.66, matching the wide SE on living_sqft. It sits 0.05 above total_sqft (44.30) because their auxiliary R-squared values differ slightly past the fourth decimal place (0.97745 vs 0.97743).", "no": "Check both blanks: put living_sqft on the left side of ~ with the other two predictors (not bill) on the right, then plug r2_living into the VIF formula from the previous section."}
::hint Put `living_sqft` on the left side of `~` and the other two predictors (`total_sqft + attic_r`) on the right side, leaving `bill` out.
::hint For `vif_living`, plug `r2_living` into `1 / (1 - r2_living)`.
::solution
```r
# Compute VIF and sqrt(VIF) for living_sqft using only base R
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

aux_living <- lm(living_sqft ~ total_sqft + attic_r, data = homes)
r2_living <- summary(aux_living)$r.squared
vif_living <- 1 / (1 - r2_living)
round(c(vif = vif_living, se_mult = sqrt(vif_living)), 2)
```

=== step === concept
## Reading the VIF Scale Without Panicking

You just calculated `VIF = 44.35` (`6.66x` wider SE) for `living_sqft`. Now comes the judgment call: when does a high VIF call for action, and when can you leave it alone?

Textbooks often quote `VIF = 5` or `VIF = 10` as warning flags. Treat them as calm warning lamps, never as cliff edges where a regression suddenly turns invalid.

<img src="www/lesson-diagrams/Diagnosing-Collinearity-Without-Panicking/vif-scale-and-actions.svg" alt="Top band mapping VIF values 1, 4, 5, 10, 25, and 44.3 onto a linear sqrt(VIF) axis, with attic_r at 1.0x and the two size variables at 6.7x; bottom band showing a three-path decision guide" class="lesson-diagram">

Why does context beat any fixed cutoff? A `VIF` of `10` widens standard errors by `3.2x`. On a small 25-home sample, that can wash out a real signal entirely. On a 20,000-home utility dataset, or on a control variable whose slope you never report, a `3.2x` wider SE may leave your actual decision completely untouched.

Notice the top band of the diagram pins `attic_r` right at `1.0x` while both size columns sit far right at `6.7x`. Once you spot a high VIF, move straight to the bottom branch: **are you interpreting that slope directly?** If yes, decide whether it is a **redundant pair** or a **squared/interaction term** (coming up after Fix 1).

=== step === quiz
## Match Each VIF to Its Standard Error Multiplier

Pair each VIF value on the left with how much wider it makes the predictor's standard error (`sqrt(VIF)`).

::match {"gate":true, "prompt":"Match each VIF to the matching standard error multiplier:", "pairs":[["VIF = 1","1.0x (no overlap)"],["VIF = 4","2.0x wider SE"],["VIF = 9","3.0x wider SE"],["VIF = 25","5.0x wider SE"]], "ok":"All four matched! Taking the square root turns big-looking VIF numbers into readable standard error multipliers.", "no":"Take the square root of each VIF value to find the factor by which the standard error grows."}
::hint Ask which number times itself equals 1, 4, 9, and 25.

=== step === concept
## Fix 1A: Split Overlapping Space Into Separate Pieces

When two columns measure nearly the same physical quantity and you need to interpret their slopes, one clean repair is to **re-express the pair as non-overlapping parts**: `living_sqft` plus `unheated_sqft = total_sqft - living_sqft`.

```r
# Split total_sqft into non-overlapping living and unheated area
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)
homes$unheated_sqft <- homes$total_sqft - homes$living_sqft

m_parts <- lm(bill ~ living_sqft + unheated_sqft + attic_r, data = homes)
round(summary(m_parts)$coefficients, 4)
#>               Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   100.9796    25.9551  3.8906   0.0004
#> living_sqft     0.1291     0.0076 16.8873   0.0000
#> unheated_sqft   0.0454     0.0503  0.9021   0.3723
#> attic_r        -3.1376     0.4519 -6.9431   0.0000
vif_liv <- 1 / (1 - summary(lm(living_sqft ~ unheated_sqft + attic_r, data = homes))$r.squared)
vif_unh <- 1 / (1 - summary(lm(unheated_sqft ~ living_sqft + attic_r, data = homes))$r.squared)
round(c(R2 = summary(m_parts)$r.squared, vif_liv = vif_liv, vif_unh = vif_unh), 3)
#>      R2 vif_liv vif_unh 
#>   0.900   1.091   1.088
```

`VIF` for `living_sqft` drops from `44.35` to `1.091` (and `unheated_sqft` sits at `1.088`), revealing a crisp heated-area slope of `0.1291` per sq ft (SE `0.0076`, `p < 0.0001`).

The predictions from `m_parts` match `m_both` identically (same `R2 = 0.900`), because `living_sqft` and `total_sqft - living_sqft` carry the exact same house information as `total_sqft` and `living_sqft`.

Notice the honest detail on `unheated_sqft`: its slope (`0.0454`) and SE (`0.0503`) still match `total_sqft` in `m_both` (also `0.0454` and `0.0503`), because raising `total_sqft` while holding `living_sqft` fixed literally means adding unheated space.

Why does that SE stay `0.0503` even after `VIF` drops to `1.088`? Simply because unheated space has a much smaller natural spread across our 45 homes (generating SD `75` sq ft versus `420` sq ft for `total_sqft`), reflecting narrow variation rather than overlap with `living_sqft`.

=== step === concept
## Fix 1B: Or Drop One Redundant Measure

If you only need one size measure in your model, you can instead drop the redundant column (`total_sqft`) and keep the cleaner one (`living_sqft`).

```r
# Drop the redundant total_sqft column and keep living_sqft
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_drop <- lm(bill ~ living_sqft + attic_r, data = homes)
round(c(R2_drop = summary(m_drop)$r.squared,
        living_est = summary(m_drop)$coefficients["living_sqft", "Estimate"],
        living_se = summary(m_drop)$coefficients["living_sqft", "Std. Error"]), 4)
#>    R2_drop living_est  living_se 
#>     0.8981     0.1272     0.0073
```

Dropping `total_sqft` gives nearly the same `R2` (`0.8981` vs `0.900`) and a tight `living_sqft` slope (`0.1272`, SE `0.0073`). Choose `m_drop` when you only want one straightforward size predictor and do not need to report unheated space separately; choose `m_parts` when you want to keep unheated space in the model without letting it overlap heated area.

=== step === quiz
## Why Did Splitting Into Living and Unheated Drop VIF From 44.3 to 1.09?

Why did `VIF` for `living_sqft` plunge from `44.35` in `m_both` to `1.091` in `m_parts` while `R-squared` stayed at `0.900`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Subtracting living_sqft from total_sqft removes the shared heated overlap without throwing away any house information, so R-squared stays 0.900 while VIF drops sharply.", "no":"Compare R-squared in m_parts (0.900) and m_both (0.900): no information was lost, and renaming alone never changes VIF. Ask what subtracting living_sqft from total_sqft removes."}
- Replacing `total_sqft` with `unheated_sqft` threw away the unheated space data, shrinking the model.
- Replacing `total_sqft` with `unheated_sqft = total_sqft - living_sqft` removed the double-counted heated area without throwing away any house information.
- Giving a column a new name always lowers VIF even if the numbers stay identical.
::hint Look at the formula `unheated_sqft = total_sqft - living_sqft` and compare `R2` in `m_parts` (`0.900`) with `m_both` (`0.900`).

=== step === concept
## Why Squaring Far From Zero Creates Structural Collinearity

::prose-only concrete 3-value example before centering code

Sometimes high VIF does not come from two duplicate columns at all. It comes from adding a **squared term** or an **interaction term** (multiplying two predictors, like `x1 * x2`, so one slope depends on the other) on a variable whose values sit far from zero.

Look at three numbers far from zero: `1500, 2000, 2500`. Their squares are `2.25M, 4.00M, 6.25M`, which climb almost in a straight line (`r = 0.997`). Now subtract the mean (`2000`) first to get `-500, 0, +500`. Squaring gives `250k, 0, 250k`, a symmetric U-shape with zero straight-line correlation (`r = 0.000`).

In our 45-home audit, `total_sqft` ranges from 1,200 to 2,870 sq ft (all positive, centered around 2,024.4), so `total_sqft` and `total_sqft^2` correlate at `r = 0.993`. That overlap created by squaring or multiplying a column is called **structural collinearity** (measured by its **structural VIF**).

In R formulas, wrap powers in `I()`, like `I(total_sqft^2)`, so `lm()` computes the square as arithmetic rather than formula syntax.

=== step === concept
## Fix 2: Center Squared Terms (and Know What Centering Cannot Fix)

Let us test mean-centering (`total_sqft - mean(total_sqft)`) on our 45 homes and check that both the fit (`R2`) and every single fitted heating bill stay identical.

```r
# Subtract the mean before squaring to remove structural collinearity
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
bill <- round(110 + 0.12 * living_sqft + 0.02 * unheated - 2.8 * attic_r + rnorm(45, 0, 20), 0)
homes <- data.frame(total_sqft, living_sqft, attic_r, bill)

m_qraw <- lm(bill ~ total_sqft + I(total_sqft^2) + attic_r, data = homes)
homes$sqft_c <- homes$total_sqft - mean(homes$total_sqft)
m_qcen <- lm(bill ~ sqft_c + I(sqft_c^2) + attic_r, data = homes)

vif_raw <- 1 / (1 - summary(lm(total_sqft ~ I(total_sqft^2) + attic_r, data = homes))$r.squared)
vif_cen <- 1 / (1 - summary(lm(sqft_c ~ I(sqft_c^2) + attic_r, data = homes))$r.squared)
round(c(vif_raw = vif_raw, vif_cen = vif_cen,
        R2_raw = summary(m_qraw)$r.squared, R2_cen = summary(m_qcen)$r.squared), 4)
#> vif_raw vif_cen  R2_raw  R2_cen 
#> 77.8706  1.0516  0.8964  0.8964
signif(max(abs(fitted(m_qraw) - fitted(m_qcen))), 3)  # fitted values, 3 sig. digits
#> [1] 8.53e-14
```

Centering drops the quadratic VIF from **77.9 down to 1.05** while keeping R-squared (`0.8964`) and every fitted bill identical to more than 12 decimal places (largest gap: `8.53e-14`). The same centering habit fixes structural VIF in interaction terms like `sqft_c * attic_c`, where `attic_c` is mean-centered `attic_r`.

Know the boundary too: centering does **not** fix two redundant measures like `total_sqft` and `living_sqft`. Subtracting the mean from each column leaves their correlation (`0.989`) and their VIF (`44.3`) completely unchanged.

=== step === tryit
## Try It: Center Floor Area and Check the New VIF

Complete the two `____` blanks below to mean-center `total_sqft` into `homes$sqft_c`, fit the auxiliary regression of `sqft_c` on `I(sqft_c^2) + attic_r`, and print the centered VIF.

```r
# Mean-center total_sqft and verify that structural VIF drops near 1
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
homes <- data.frame(total_sqft, living_sqft, attic_r)

homes$sqft_c <- ____
aux_c <- lm(____, data = homes)
vif_c <- 1 / (1 - summary(aux_c)$r.squared)
round(vif_c, 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|with[ \\t]*[(][ \\t]*homes[ \\t]*,[ \\t]*(?:total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|scale[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*,[ \\t]*(?:(?:center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*)?scale[ \\t]*=[ \\t]*(?:FALSE|F)|scale[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*[)](?:[ \\t]*\\x5b[ \\t]*,[ \\t]*1[ \\t]*\\x5d)?|(?:as[.]numeric|c)[ \\t]*[(][ \\t]*scale[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*,[ \\t]*(?:(?:center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*)?scale[ \\t]*=[ \\t]*(?:FALSE|F)|scale[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*[)][ \\t]*[)])[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*aux_c[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*lm[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)])|(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)])[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?homes|homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*r2_c[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*(?:[(][ \\t]*summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared[ \\t]*[)]|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*vif_c[ \\t]*(?:<<?-|=)(?!=)(?![ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?:(?![\\s\\S]*(?:^|\\n)[ \\t]*vif_c[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))|(?=[\\s\\S]*(?:^|\\n)[ \\t]*r2_c[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared[ \\t]*[)]|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$)))(?=[\\s\\S]*(?:^|\\n)[ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*(?:<-|=)[ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|with[ \\t]*[(][ \\t]*homes[ \\t]*,[ \\t]*(?:total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*total_sqft[ \\t]*-[ \\t]*mean[ \\t]*[(][ \\t]*total_sqft(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|scale[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*,[ \\t]*(?:(?:center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*)?scale[ \\t]*=[ \\t]*(?:FALSE|F)|scale[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*[)](?:[ \\t]*\\x5b[ \\t]*,[ \\t]*1[ \\t]*\\x5d)?|(?:as[.]numeric|c)[ \\t]*[(][ \\t]*scale[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?total_sqft[ \\t]*,[ \\t]*(?:(?:center[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*)?scale[ \\t]*=[ \\t]*(?:FALSE|F)|scale[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T))[ \\t]*[)][ \\t]*[)])[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*aux_c[ \\t]*(?:<-|=)[ \\t]*lm[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)])|(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:(?:homes[ \\t]*[$][ \\t]*)?sqft_c|[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?sqft_c[ \\t]*[)]))[ \\t]*[)])[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?homes|homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*~[ \\t]*(?:I[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)]))[ \\t]*[)][ \\t]*[+][ \\t]*(?:homes[ \\t]*[$][ \\t]*)?attic_r|(?:homes[ \\t]*[$][ \\t]*)?attic_r[ \\t]*[+][ \\t]*I[ \\t]*[(][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)])[ \\t]*(?:(?:\\^|[*][*])[ \\t]*2|[*][ \\t]*(?:homes[ \\t]*[$][ \\t]*sqft_c|[(][ \\t]*homes[ \\t]*[$][ \\t]*sqft_c[ \\t]*[)]))[ \\t]*[)]))[ \\t]*[)][ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*vif_c[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)]))[ \\t]*[)]|(?:1[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:r2_c|summary[ \\t]*[(][ \\t]*aux_c[ \\t]*[)][ \\t]*[$][ \\t]*r[.]squared)[ \\t]*[)][ \\t]*(?:\\^|[*][*])[ \\t]*(?:-1|[(][ \\t]*-1[ \\t]*[)])))[ \\t]*;?[ \\t]*(?:#[^\\r\\n]*)?(?=\\r?\\n|$))[\\s\\S]+$", "gate": true, "ok": "Well done! Mean-centering drops the quadratic VIF from 77.9 right down to 1.05 without altering R-squared or predictions.", "no": "Subtract mean(homes$total_sqft) from homes$total_sqft in the first blank, then regress sqft_c ~ I(sqft_c^2) + attic_r in the second blank."}
::hint Centering means subtracting the average: `homes$total_sqft - mean(homes$total_sqft)`.
::hint Wrap the squared centered variable inside `I(sqft_c^2)` inside `lm(sqft_c ~ I(sqft_c^2) + attic_r, data = homes)`.
::solution
```r
# Mean-center total_sqft and verify that structural VIF drops near 1
set.seed(43)
total_sqft <- round(rnorm(45, mean = 2000, sd = 420), -1)
unheated <- round(rnorm(45, mean = 240, sd = 75), -1)
living_sqft <- total_sqft - unheated
attic_r <- round(rnorm(45, mean = 32, sd = 7))
homes <- data.frame(total_sqft, living_sqft, attic_r)

homes$sqft_c <- homes$total_sqft - mean(homes$total_sqft)
aux_c <- lm(sqft_c ~ I(sqft_c^2) + attic_r, data = homes)
vif_c <- 1 / (1 - summary(aux_c)$r.squared)
round(vif_c, 2)
```

=== step === concept
## Two Cases Where High VIF Needs Zero Action

Before you touch any predictor, remember our utility rebate decision. If the rebate manager only wants to know how much extra attic insulation lowers monthly bills, `total_sqft` and `living_sqft` are simply **control variables** adjusting for house size.

Their `VIF = 44.3` never touched `attic_r`: its VIF stayed at `1.01`, its slope stayed at `-$3.14` (vs `-$3.18`), and its standard error stayed at `$0.45` (vs `$0.46`).

Here is the complete decision table for the four main high-VIF situations you will encounter in practice:

| Situation | Example from our home audit | What to do |
|---|---|---|
| Redundant measures you need to interpret | `total_sqft` and `living_sqft` (`VIF = 44.3`) | Drop one column, or re-express into `living_sqft` + `unheated_sqft` (`VIF = 1.09`). |
| Squared or interaction term with high structural VIF | `total_sqft` and `I(total_sqft^2)` (`VIF = 77.9`) | Mean-center before squaring or multiplying (`sqft_c`, `VIF = 1.05`). |
| Pure prediction on typical new homes | Predicting bill for a 2,400 total / 2,160 living home | Leave it alone (`$1.11` difference); just avoid unusual out-of-range pairs. |
| Correlated control variables you do not interpret | Estimating `attic_r` rebate while controlling for both sizes | Leave it alone (`attic_r` `VIF = 1.01`, slope and SE barely move). |

Notice how calm this makes collinearity diagnostics: high VIF is only a problem when it blurs a specific slope you actually care about reporting.

=== step === quiz
## Put the Diagnosis Workflow in Order

Arrange these four steps into the calm, logical order for handling suspected collinearity.

::reorder {"gate":true, "prompt":"Drag the steps into order from first observation to final decision:", "ok":"Exactly right: spot the symptoms, measure VIF and sqrt(VIF), check whether you are interpreting that slope, and act only if needed.", "no":"Start with the warning signs in lm() output, then measure VIF in base R before deciding whether to change the model."}
- Notice wide slope standard errors, unstable signs, or nonsignificant slopes despite high R-squared.
- Compute each predictor's VIF via auxiliary regression and convert it with sqrt(VIF).
- Ask whether the high-VIF column is a slope you interpret, a control, or only used for prediction.
- Leave controls and prediction alone; otherwise center squared/interaction terms or drop/combine redundant measures.
::hint Measure before reacting, and check your goal before dropping any predictor.

=== step === concept
## References

::prose-only the sources are text, not a visual

- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021). *An Introduction to Statistical Learning with Applications in R* (2nd ed., Chapter 3: Collinearity). [statlearning.com](https://www.statlearning.com/)
- Hanck, C., Arnold, M., Gerber, A., & Schmelzer, M. *Introduction to Econometrics with R* (Section 6.4: OLS Assumptions in Multiple Regression). [econometrics-with-r.org](https://www.econometrics-with-r.org/6.4-ols-assumptions-in-multiple-regression.html)
- R Core Team. *Fitting Linear Models* (`lm` manual). [stat.ethz.ch](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- R Core Team. *Summarizing Linear Model Fits* (`summary.lm` manual). [stat.ethz.ch](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/summary.lm.html)

=== step === complete
## Lesson Complete

You saw why overlapping predictors widen individual slope standard errors and wobble signs without hurting overall R-squared, 95% confidence interval coverage, or in-distribution predictions. You can now compute `VIF = 1 / (1 - R^2_j)` in pure base R using an auxiliary regression, translate `sqrt(VIF)` into the standard error multiplier (relative to an uncorrelated predictor at the same residual spread), and decide calmly whether to drop or re-express redundant columns, mean-center a squared or interaction term, or leave high VIF alone for pure prediction and correlated controls.
