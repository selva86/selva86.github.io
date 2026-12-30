---
title: "Causal Inference from Data Lesson 7: Regression Discontinuity and Synthetic Control"
description: "Estimate causal jumps at sharp cutoffs with local linear regression and build synthetic controls from weighted donor units in base R."
catalog_blurb: "Estimate causal jumps at cutoffs and build synthetic controls in R."
post_type: "LESSON"
curriculum_id: "4.130.7"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "7"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Instrumental-Variables-When-You-Cannot-Randomize"
course_next: "Mediation-and-How-Wrong-You-Can-Afford-to-Be"
target_minutes: "16"
---

=== step === cover
## Regression Discontinuity and Synthetic Control
<img src="www/lesson-scenes/Regression-Discontinuity-and-Synthetic-Control.svg" alt="Cross-section of one house split down the center by a dashed cutoff line at score 70: the uninsulated left attic leaks wavy amber heat ribbons upward while the emerald-green insulated right attic seals heat inside." class="lesson-scene-img">

Clearwater gave free attic insulation to every house scoring 70 or higher on a winter heat-loss inspection. Homes below 70 received nothing.

The following winter, insulated homes paid an average winter heating bill of \$208.70 a month, while uninsulated homes paid \$182.46. On paper, free insulation looks like it added \$26.24 to the bill.

Only the draftiest homes qualified, so comparing everyone mixes up the insulation with how leaky those houses already were.

When nothing was assigned at random, how do you isolate the real effect of a rule that triggers at a hard cutoff?

=== step === concept
## Why Comparing All Homes Fails

Look at four real houses from Clearwater's inspection records before worrying about any formula.

| Home heat-loss score | Got insulation? | Monthly heating bill |
|---:|:---:|---:|
| 55.09 | No | \$191.18 |
| 69.00 | No | \$201.86 |
| 71.01 | Yes | \$183.18 |
| 85.00 | Yes | \$203.38 |

The first and last homes sit 30 points apart in leakiness, so the insulated home paid \$12.20 *more* despite its new attic insulation.

Now compare the two middle homes, scoring 69.00 and 71.01. They are nearly identical in leakiness, yet the insulated home paid \$18.68 *less*.

- The continuous score that decides eligibility is the **running variable**.
- The hard rule at 70 is the **cutoff**.
- When treatment switches cleanly from 0 to 1 at that cutoff, the design is a **sharp regression discontinuity** (sharp RDD).

=== step === quiz
## Predict the Naive Gap

Assuming the 600 Clearwater homes are already loaded in `homes`, the line below compares average bills across all treated and untreated homes.

::predict {"correct":3, "gate":true, "code":"mean(homes$bill[homes$treat == 1]) - mean(homes$bill[homes$treat == 0])", "ok":"Spot on. Homes at 70 to 90 are much draftier than homes at 50 to 70, so the naive gap lands around plus 26.24 dollars instead of minus 18.", "no":"Think about who lives above 70. Those houses started out much leakier than houses below 70, so their bills stay higher even after free insulation."}
- Negative, near minus \$18
- Close to \$0
- Strongly positive (far above \$0)
::hint Remember the overall averages: insulated homes averaged \$208.70 and uninsulated homes averaged \$182.46.
::hint Subtracting untreated from treated gives 208.70 minus 182.46, or plus 26.24, so the sign is positive.

=== step === concept
## Seeing the Jump at the Cutoff

Instead of comparing the whole street at once, we look only inside a narrow window around score 70 and fit a separate straight line on each side.

<img src="www/lesson-diagrams/Regression-Discontinuity-and-Synthetic-Control/rdd-cutoff-bandwidth.svg" alt="Scatter plot of Clearwater monthly winter heating bills against heat-loss score from 50 to 90. Inside the shaded bandwidth of 8 around cutoff 70, local linear fits drop by 20.6 dollars, compared with steeper dashed bandwidth 20 lines pulled away by curvature." class="lesson-diagram">

- The distance kept on each side of the cutoff is the **bandwidth**, written `h`. In the plot, `h = 8` keeps only scores from 62 to 78.
- Fitting one straight line below 70 and one above 70 inside that window is **local linear regression**.
- The vertical step between those two lines right at 70 (shown as `-20.6`) estimates the causal drop from insulation.

The faint dashed lines (`h = 20`) use every house from 50 to 90. Because the underlying curve bends sharply away from 70, those wide lines tilt too steeply and exaggerate the drop.

=== step === concept
## Why Centering at the Cutoff Matters

To make R print that vertical jump at score 70 in one coefficient, we first shift 0 to the cutoff.

In ordinary regression, the coefficient on `treat` measures the gap between the treated and untreated lines when the predictor equals **0**. Here, `score = 0` is 50 points below the lowest-scoring house in the data.

Subtracting the cutoff creates a **centered running variable**: `c_score = score - 70`.

| Original `score` | Centered `c_score` | Side of cutoff |
|---:|---:|---|
| 68 | -2 | Below (control) |
| 70 | 0 | Right on the cutoff |
| 72 | +2 | Above (treated) |

When you fit `lm(bill ~ treat * c_score)`, the interaction lets the left and right slopes differ on each side of the cutoff. Because `c_score = 0` sits right at score 70, the `treat` coefficient *is* the vertical jump at the cutoff.

=== step === concept
## Fitting the Sharp RDD Jump in R

Let us simulate the 600 Clearwater homes and fit the centered model inside `h = 8`. Here `0.004 * c_score^3` creates the bending curve from the plot, `as.integer()` turns `TRUE`/`FALSE` into `1`/`0`, and `abs()` drops minus signs so we measure distance from 0.

```r
# Fit sharp RDD at cutoff 70 with bandwidth h = 8
set.seed(107)
n <- 600
score <- round(runif(n, 50, 90), 2)
c_score <- score - 70
treat <- as.integer(score >= 70)
bill <- round(204 + 1.4 * c_score + 0.004 * c_score^3 - 18 * treat + rnorm(n, 0, 8), 2)
homes <- data.frame(score = score, c_score = c_score, treat = treat, bill = bill)

band <- homes[abs(homes$c_score) <= 8, ]
fit <- lm(bill ~ treat * c_score, data = band)
round(coef(summary(fit))["treat", ], 2)
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>     -20.64       2.02     -10.23       0.00 
```

- `Estimate` is `-20.64`: insulated homes save about \$20.64 a month at score 70, close to the true \$18 savings.
- `Std. Error` is `2.02`, giving a `t value` of `-10.23` and a `Pr(>|t|)` rounded to `0.00`.

=== step === quiz
## Read the Jump Yourself

Suppose the uninsulated line inside `h = 8` reaches **\$204.29** at score 70, and the insulated line starts at **\$183.66** at score 70.

::slider-guess {"gate":true, "min":-35, "max":5, "step":0.5, "start":-5, "answer":-20.6, "tol":1.0, "label":"Estimated sharp RDD jump (dollars per month):", "unit":"$", "ok":"Exactly right. Treated minus control at the cutoff is 183.66 minus 204.29, about minus 20.6 dollars a month.", "no":"Subtract the uninsulated height (204.29) from the insulated height (183.66). Because insulated bills dropped, the jump is negative."}
::hint Always compute treated minus control at the cutoff, not control minus treated.
::hint 183.66 minus 204.29 is a little below minus 20.

=== step === concept
## Cross-Checking With Two Separate Lines

You just computed that jump by hand. Let us verify both endpoints in R with separate `lm()` fits below and above 70, and compare with an uncentered fit. Here `unname()` removes an extra label from a printed number.

```r
# Verify the left/right intercepts at score 70 and see the uncentered trap
set.seed(107)
n <- 600
score <- round(runif(n, 50, 90), 2)
c_score <- score - 70
treat <- as.integer(score >= 70)
bill <- round(204 + 1.4 * c_score + 0.004 * c_score^3 - 18 * treat + rnorm(n, 0, 8), 2)
homes <- data.frame(score = score, c_score = c_score, treat = treat, bill = bill)

left <- lm(bill ~ c_score, data = homes[homes$c_score < 0 & homes$c_score >= -8, ])
right <- lm(bill ~ c_score, data = homes[homes$c_score >= 0 & homes$c_score <= 8, ])
round(c(left_70 = unname(coef(left)[1]), right_70 = unname(coef(right)[1])), 2)
#>  left_70 right_70 
#>   204.29   183.66 
fit_uncentered <- lm(bill ~ treat * score, data = homes[abs(homes$c_score) <= 8, ])
round(unname(coef(fit_uncentered)["treat"]), 2)
#> [1] -74.72
```

- `coef(left)[1]` is the line's height where `c_score = 0` (score 70): `204.29` uninsulated versus `183.66` insulated. Their difference is `183.66 - 204.29 = -20.63` (one penny off from rounding).
- That sharp RDD jump reverses the sign of the naive `+\$26.24` gap (`\$208.70 - \$182.46`).
- Skipping centering prints a nonsensical `treat` coefficient of `-74.72` because it measures the gap all the way back at `score = 0`.

=== step === concept
## The Bandwidth Trade-Off

Choosing `h` is the central balancing act in sharp RDD. Too narrow leaves few homes and noisy estimates; too wide pulls in curved parts of the data and biases the jump.

The loop below fits the same centered model across four bandwidths. Here `NA_integer_` and `NA_real_` reserve empty whole-number and decimal columns before the loop fills them, `seq_along(hs)` counts `1, 2, 3, 4`, and `nrow()` counts homes inside each window.

```r
# Compare sharp RDD estimates across four bandwidths
set.seed(107); n <- 600
score <- round(runif(n, 50, 90), 2); c_score <- score - 70; treat <- as.integer(score >= 70)
bill <- round(204 + 1.4 * c_score + 0.004 * c_score^3 - 18 * treat + rnorm(n, 0, 8), 2)
homes <- data.frame(score = score, c_score = c_score, treat = treat, bill = bill)
hs <- c(4, 8, 14, 20)
out <- data.frame(h = hs, n = NA_integer_, jump = NA_real_, se = NA_real_)
for (i in seq_along(hs)) {
  sub <- homes[abs(homes$c_score) <= hs[i], ]
  row_s <- coef(summary(lm(bill ~ treat * c_score, data = sub)))["treat", ]
  out[i, 2:4] <- c(nrow(sub), round(row_s[1:2], 2))
}
print(out, row.names = FALSE)
#>   h   n   jump   se
#>   4 108 -23.12 2.97
#>   8 239 -20.64 2.02
#>  14 413 -24.62 1.54
#>  20 600 -33.50 1.44
```

- At `h = 4`, only `108` homes stay inside the band, so the estimate (`-23.12`) wobbles with a large `se` of `2.97`.
- At `h = 8`, `239` homes tighten `se` to `2.02` while staying close to the true `-18` drop (`-20.64`).
- At `h = 14` (`413` homes) and `h = 20` (all `600` homes), `se` shrinks to `1.44`, yet the estimate plunges to `-33.50`, nearly double the true effect because the true curve bends away from the straight lines.

In applied work, packages such as `rdrobust` pick data-driven bandwidths and compute bias-corrected intervals automatically, while every step we ran here uses pure base R.

=== step === widget
## Explore Bandwidth Sensitivity Live

This interactive sandbox runs a **separate built-in simulation** (running variable from -1 to 1, cutoff at 0, true jump of 4) so you can watch the local lines rotate as you change the bandwidth.

Click `Narrow (0.3)`, `Medium (0.6)`, and `Wide (1.0)` to watch how the two fitted lines tilt and how the estimated jump shifts relative to the true jump of 4; pressing Run evaluates a fixed R draw at bandwidth `0.5` (`rdd = 3.79`, `naive = 6.09`).

::widget rdd-cutoff {}

=== step === quiz
## Pick the Better Bandwidth

In Clearwater's bandwidth table, `h = 8` gave `-20.64` (standard error `2.02`) and `h = 20` gave `-33.50` (smallest standard error `1.44`), while true savings were -\$18. Why should you still trust `h = 8` over `h = 20`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Low variance does not help if the line is aimed at the wrong spot; curvature far from 70 pushed the h = 20 jump all the way to minus 33.50.", "no":"Standard error only measures random noise around the fitted line, not whether the straight line itself is bent away from the true curve."}
- Because `h = 20` has too few homes to estimate a slope
- Because a smaller standard error cannot protect against curvature bias far from 70
- Because `h = 8` always produces a statistically significant p-value
::hint Compare both jumps against the true insulation savings of minus \$18 a month.
::hint Look at what happens when you fit a straight line across a bending curve spanning 20 points on each side.

=== step === tryit
## Your Turn: Estimate the Jump at h = 10

Check bandwidth sensitivity at `h = 10` on the Clearwater homes. Filter `homes` into `band` keeping only rows where `abs(homes$c_score) <= 10`, fit `lm(bill ~ treat * c_score, data = band)`, and extract the `"treat"` coefficient into `jump_10` using `coef(fit)`.

```r
# Keep homes within 10 points of score 70, fit the local model, and extract the jump
set.seed(107)
n <- 600
score <- round(runif(n, 50, 90), 2)
c_score <- score - 70
treat <- as.integer(score >= 70)
bill <- round(204 + 1.4 * c_score + 0.004 * c_score^3 - 18 * treat + rnorm(n, 0, 8), 2)
homes <- data.frame(score = score, c_score = c_score, treat = treat, bill = bill)

band <- ____
fit <- lm(bill ~ treat * c_score, data = band)
jump_10 <- ____
round(jump_10, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(band|fit|jump_10)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:fit[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bband\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*band[ \\t]*(?:<-|=)(?![=])|jump_10[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*band[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:homes\\x5B[ \\t]*(?:abs[ \\t]*[(][ \\t]*(?:homes\\$c_score|homes\\$score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)][ \\t]*<=[ \\t]*10(?:\\.0+)?|10(?:\\.0+)?[ \\t]*>=[ \\t]*abs[ \\t]*[(][ \\t]*(?:homes\\$c_score|homes\\$score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)]|homes\\$c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?[ \\t]*&[ \\t]*homes\\$c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?|homes\\$c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?[ \\t]*&[ \\t]*homes\\$c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?)[ \\t]*,[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*homes[ \\t]*,[ \\t]*(?:abs[ \\t]*[(][ \\t]*(?:(?:homes\\$)?c_score|(?:homes\\$)?score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)][ \\t]*<=[ \\t]*10(?:\\.0+)?|10(?:\\.0+)?[ \\t]*>=[ \\t]*abs[ \\t]*[(][ \\t]*(?:(?:homes\\$)?c_score|(?:homes\\$)?score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)]|(?:homes\\$)?c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?[ \\t]*&[ \\t]*(?:homes\\$)?c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?|(?:homes\\$)?c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?[ \\t]*&[ \\t]*(?:homes\\$)?c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?)[ \\t]*[)]))\\s*[)]|(?:(?:homes\\x5B[ \\t]*(?:abs[ \\t]*[(][ \\t]*(?:homes\\$c_score|homes\\$score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)][ \\t]*<=[ \\t]*10(?:\\.0+)?|10(?:\\.0+)?[ \\t]*>=[ \\t]*abs[ \\t]*[(][ \\t]*(?:homes\\$c_score|homes\\$score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)]|homes\\$c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?[ \\t]*&[ \\t]*homes\\$c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?|homes\\$c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?[ \\t]*&[ \\t]*homes\\$c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?)[ \\t]*,[ \\t]*\\x5D|(?:base::)?subset[ \\t]*[(][ \\t]*homes[ \\t]*,[ \\t]*(?:abs[ \\t]*[(][ \\t]*(?:(?:homes\\$)?c_score|(?:homes\\$)?score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)][ \\t]*<=[ \\t]*10(?:\\.0+)?|10(?:\\.0+)?[ \\t]*>=[ \\t]*abs[ \\t]*[(][ \\t]*(?:(?:homes\\$)?c_score|(?:homes\\$)?score[ \\t]*-[ \\t]*70(?:\\.0+)?)[ \\t]*[)]|(?:homes\\$)?c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?[ \\t]*&[ \\t]*(?:homes\\$)?c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?|(?:homes\\$)?c_score[ \\t]*<=[ \\t]*10(?:\\.0+)?[ \\t]*&[ \\t]*(?:homes\\$)?c_score[ \\t]*>=[ \\t]*-10(?:\\.0+)?)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*bill[ \\t]*~[ \\t]*(?:treat[ \\t]*\\*[ \\t]*c_score|c_score[ \\t]*\\*[ \\t]*treat)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*band[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*bill[ \\t]*~[ \\t]*(?:treat[ \\t]*\\*[ \\t]*c_score|c_score[ \\t]*\\*[ \\t]*treat)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*band[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jump_10[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit[ \\t]*[)]|fit\\$coefficients)[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D)|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)]|(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\$coefficients)[ \\t]*\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*,[ \\t]*(?:\"Estimate\"|'Estimate')[ \\t]*\\x5D)[ \\t]*[)]|(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit[ \\t]*[)]|fit\\$coefficients)[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D)|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)]|(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\$coefficients)[ \\t]*\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*,[ \\t]*(?:\"Estimate\"|'Estimate')[ \\t]*\\x5D)))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit[ \\t]*[)]|fit\\$coefficients)[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D)|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)]|(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\$coefficients)[ \\t]*\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*,[ \\t]*(?:\"Estimate\"|'Estimate')[ \\t]*\\x5D)[ \\t]*[)]|(?:(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*fit[ \\t]*[)]|fit\\$coefficients)[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*\\x5D)|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*[)]|(?:base::)?summary[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\$coefficients)[ \\t]*\\x5B[ \\t]*(?:\"treat\"|'treat')[ \\t]*,[ \\t]*(?:\"Estimate\"|'Estimate')[ \\t]*\\x5D))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Inside h = 10 (291 homes), the sharp RDD jump is minus 21.94 dollars a month, sitting right between minus 20.64 at h = 8 and minus 24.62 at h = 14.", "no":"Make sure band keeps rows with abs(homes$c_score) within 10 (both sides of zero), leave the fit line unchanged, and pull the element named treat out of coef(fit)."}
::hint Filter both sides around 0 with abs(homes$c_score) less than or equal to 10, keeping the comma before the closing bracket.
::hint Pull a named coefficient out of a fitted lm object with coef(fit) indexed by "treat" using paired brackets.
::solution
```r
# Keep homes within 10 points of score 70, fit the local model, and extract the jump
set.seed(107)
n <- 600
score <- round(runif(n, 50, 90), 2)
c_score <- score - 70
treat <- as.integer(score >= 70)
bill <- round(204 + 1.4 * c_score + 0.004 * c_score^3 - 18 * treat + rnorm(n, 0, 8), 2)
homes <- data.frame(score = score, c_score = c_score, treat = treat, bill = bill)

band <- homes[abs(homes$c_score) <= 10, ]
fit <- lm(bill ~ treat * c_score, data = band)
jump_10 <- coef(fit)["treat"]
round(jump_10, 2)
#>  treat 
#> -21.94 
```

=== step === concept
## Checking for Sorting Around the Cutoff

Even a well-chosen bandwidth breaks if people **game the cutoff**. Suppose kind inspectors nudge borderline 68.5 homes up to 70.6 so neighbors qualify for free insulation. Suddenly, homes just above 70 differ in who owns them or how proactive they are.

<img src="www/lesson-diagrams/Regression-Discontinuity-and-Synthetic-Control/rdd-sorting-bins.svg" alt="Grouped bar chart of home counts in 2-point heat-loss score bins around cutoff 70. Honest scores read 26, 34, 24, and 23 homes across 66 to 74. Gamed scores read 26, 16, 42, and 23, showing a dip below 70 and a pile-up right above 70." class="lesson-diagram">

To check for **bunching**, we slice `score` into 2-point bins with `cut()` (`right = FALSE` means `[68,70)` includes 68 and stops just below 70) and count each bin with `table()`. With 600 homes spread evenly across 20 two-point bins from 50 to 90, the random baseline is about **30 homes per bin**.

```r
# Count homes in 2-point bins near 70: honest vs gamed scores
set.seed(107)
n <- 600
score <- round(runif(n, 50, 90), 2)
breaks <- seq(62, 78, by = 2)
print(table(cut(score, breaks = breaks, right = FALSE)))
#> 
#> [62,64) [64,66) [66,68) [68,70) [70,72) [72,74) [74,76) [76,78) 
#>      29      35      26      34      24      23      27      41 

set.seed(108)
nudge <- score >= 68 & score < 70 & runif(n) < 0.55
score_gamed <- score
score_gamed[nudge] <- round(score_gamed[nudge] + 2.1, 2)
print(table(cut(score_gamed, breaks = breaks, right = FALSE)))
#> 
#> [62,64) [64,66) [66,68) [68,70) [70,72) [72,74) [74,76) [76,78) 
#>      29      35      26      16      42      23      27      41 
```

- In the honest scores, counts near 70 fluctuate around the ~30 baseline (`34` in `[68,70)` and `24` in `[70,72)`). Even `[76,78) = 41` is ordinary random noise away from the cutoff.
- In the gamed scores, 18 nudged homes leave a sharp hole below 70 (`16` in `[68,70)`) and an immediate pile-up above 70 (`42` in `[70,72)`).

In production analyses, formal density tests in packages such as `rddensity` assign a test statistic to that pile-up, so you never have to eyeball bin counts alone.

=== step === quiz
## Spot a Broken RDD Design

Select every warning sign that undermines a sharp RDD estimate.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Correct. Bunching past the cutoff, wide-band curvature bias, and forgetting to center all distort the jump, while smooth bin counts are what you want to see.", "no":"Look closely at which items break comparability near the cutoff or pull the jump away from 70. Smooth counts across bins are reassuring, not a warning sign."}
- Bin counts plunge just below 70 and spike right above 70
- A wide bandwidth forces straight lines over a visibly bending curve
- Bin counts stay roughly even across both sides of 70
- You read the `treat` coefficient from `lm(bill ~ treat * score)` without centering at 70
::hint Three choices break the sharp RDD estimate; one choice is the healthy sign you hope to find.
::hint Remember what happened to the `treat` coefficient before we subtracted 70 from `score`.

=== step === concept
## Enter Synthetic Control: When Only One Unit Is Treated

One year later, Clearwater rolls out a citywide off-peak smart-meter rate in 2022. Now there is **no cutoff across homes**: the entire city switched at once, and five neighboring cities (`Alder`, `Birch`, `Cedar`, `Elm`, `Fern`) kept the old flat rate.

Look at the average winter monthly electricity bills during the pre-policy years (2010 to 2021):

| City | Role | 2010-2021 average bill |
|---|---|---:|
| Clearwater | Treated in 2022 | \$182.2 |
| Alder | Untreated donor | \$177.2 |
| Birch | Untreated donor | \$184.5 |
| Cedar | Untreated donor | \$190.6 |

No single neighbor matches Clearwater's bill level, and each grows at a slightly different pace (`Elm` sits way up at \$212.6, while `Fern` sits way down at \$150.2).

Instead of picking one flawed comparison city, a **synthetic control** builds a custom twin as a **weighted blend of untreated donor units** whose weights are non-negative and sum to 1. Keeping weights between 0 and 1 stops the model from inventing extreme blends like three times Alder minus two times Fern.

=== step === concept
## Scoring a 2-Donor Blend

Look at just the first three pre-policy years (2010 to 2012) using two neighbors, `Alder` and `Birch`:

| Year | Clearwater | Alder | Birch | 50/50 blend | 70/30 blend |
|---:|---:|---:|---:|---:|---:|
| 2010 | 168.5 | 161.3 | 175.9 | 168.60 | 165.68 |
| 2011 | 172.4 | 164.4 | 180.3 | 172.35 | 169.17 |
| 2012 | 168.4 | 164.4 | 173.0 | 168.70 | 166.98 |

Each cell multiplies donor bills by their weights and adds them up. For 2010, the `70/30` blend is `0.70 * 161.3 + 0.30 * 175.9 = 165.68`.

Now square each year's miss and sum across all three years. The `50/50` blend has a total squared error of **0.10**, while the `70/30` blend has a total squared error of **20.40**. Clearly, `50/50` makes the far closer twin.

=== step === concept
## Keeping Weights Valid With Softmax

When R's optimizer searches for the lowest squared error, we do not want it crashing into hard walls at `0` and `1`. Instead, `optim()` searches over unconstrained numbers called `theta`, and the **softmax formula** turns them into valid donor weights: `exp(theta) / sum(exp(theta))`.

Because `exp(theta)` is always strictly positive, every weight stays above zero (approaching `0` arbitrarily closely without equaling exact `0`). Dividing by `sum(exp(theta))` forces the weights to sum to `1`.

Here is a **3-donor illustration** (rounded to 3 decimal places; exact weights always sum to `1`):

- `theta = c(0, 0, 0)` gives `0.333, 0.333, 0.333` (equal weights; `0.999` after rounding).
- `theta = c(2, 0, 0)` gives `0.787, 0.107, 0.107` (mostly donor 1; `1.001` after rounding).
- `theta = c(2, -1, 0)` gives `0.844, 0.042, 0.114` (sums to `1.000`).

=== step === quiz
## Complete the Blend Rules

Fill in the blanks to lock in the three rules that keep a synthetic control honest.

::fill-blank {"gate":true, "prompt":"Every donor weight must be ___, the weights must sum to ___, and we choose them using only ___ years.", "blanks":["non-negative","one","pre-policy"], "bank":["non-negative","negative","one","zero","pre-policy","post-policy"], "ok":"Spot on. Non-negative weights summing to one stay inside the range of real donors, and fitting only on pre-policy years prevents the policy effect from leaking into the weights.", "no":"Think about preventing wild extrapolation and keeping post-policy outcomes out of the weight search."}
::hint What sign stops a blend from subtracting one city to extrapolate outside the data?
::hint Can we peek at 2022 to 2025 when choosing Clearwater's twin?

=== step === concept
## Setting Up the Cities and Loss Function

Matrix multiplication (`%*%`) multiplies each donor column by its weight and sums across columns. For two quick years `Alder = c(160, 170)` and `Birch = c(180, 190)`, `cbind(Alder, Birch) %*% c(0.6, 0.4)` returns `c(168, 178)`.

Below we build the 16-year city matrix with `cbind()` (stacking columns side by side). Clearwater's simulated recipe is **50% Alder + 30% Birch + 20% Cedar**, followed by a `-14` dollar drop in 2022 to 2025. Here `as.numeric()` turns the 1-column matrix from `%*%` into a plain vector.

```r
# Simulate Clearwater and 5 donor cities, then define the pre-policy loss
set.seed(204)
years <- 2010:2025
pre <- 1:12
post <- 13:16
t_idx <- seq_along(years)
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(
  Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8),
  Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8),
  Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8)
)
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9)
clearwater[post] <- clearwater[post] - 14
loss_fn <- function(th) {
  w <- exp(th) / sum(exp(th))
  sum((clearwater[pre] - donors[pre, ] %*% w)^2)
}
round(loss_fn(rep(0, 5)), 2)
#> [1] 21.01
```

- Notice `loss_fn` slices `[pre]` only (`2010` to `2021`), so the post-policy drop (`-14` in `2022` to `2025`) never touches the weights.
- Starting at five equal weights (`theta = rep(0, 5)`), the total pre-policy squared error is `21.01`.

=== step === concept
## Solving for Donor Weights in Base R

Now we hand `loss_fn` to `optim()` starting from `rep(0, 5)`. Here `method = "BFGS"` selects a smooth gradient-based optimizer, `control = list(maxit = 2000)` gives it up to 2,000 steps to converge, and `setNames()` attaches the city names to the resulting weights.

After `optim()` finishes, we take the winning unconstrained `theta` values from `opt$par`, which softmax converts into valid donor weights.

```r
# Minimize pre-policy squared error with optim() and recover donor weights
set.seed(204)
years <- 2010:2025
pre <- 1:12
post <- 13:16
t_idx <- seq_along(years)
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(
  Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8),
  Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8),
  Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8)
)
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9)
clearwater[post] <- clearwater[post] - 14
loss_fn <- function(th) {
  w <- exp(th) / sum(exp(th))
  sum((clearwater[pre] - donors[pre, ] %*% w)^2)
}
opt <- optim(rep(0, 5), loss_fn, method = "BFGS", control = list(maxit = 2000))
w_hat <- setNames(exp(opt$par) / sum(exp(opt$par)), colnames(donors))
round(w_hat, 3)
#> Alder Birch Cedar   Elm  Fern 
#> 0.413 0.193 0.216 0.088 0.090 
```

- Optimization cuts the total pre-policy squared error from `21.01` down to `7.04`.
- Compared with Clearwater's true `50/30/20` recipe, `Alder` (`0.413`), `Birch` (`0.193`), and `Cedar` (`0.216`) capture `0.822` of the rounded weight.
- `Elm` (`0.088`) and `Fern` (`0.090`) pick up small offsetting noise weights because they sit above and below Clearwater. All five weights stay positive and sum to `1.000`.

For full studies that also match city demographics alongside past outcomes, practitioners often reach for the `Synth` package; here we stay in pure base R so every line is visible.

=== step === concept
## Measuring the Pre-Fit and Post-Policy Gap

Now apply `w_hat` across all 16 years to trace **synthetic Clearwater**, then check two numbers: the **pre-policy RMSE** (root mean squared error: square the pre-policy gaps, average them, take the square root) and the **post-policy average gap**.

<img src="www/lesson-diagrams/Regression-Discontinuity-and-Synthetic-Control/synth-control-trajectory.svg" alt="Clearwater monthly winter electricity bills from 2010 to 2025 plotted against its dashed synthetic twin and five pale donor cities. Pre-policy lines overlap closely through 2021, then Clearwater drops 14.90 dollars below the synthetic twin after the 2022 policy." class="lesson-diagram">

```r
# Compute synthetic Clearwater, pre-policy RMSE, and post-policy gaps
set.seed(204); years <- 2010:2025; pre <- 1:12; post <- 13:16; t_idx <- seq_along(years)
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8),
  Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8),
  Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8))
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9); clearwater[post] <- clearwater[post] - 14
loss_fn <- function(th) { w <- exp(th) / sum(exp(th)); sum((clearwater[pre] - donors[pre, ] %*% w)^2) }
opt <- optim(rep(0, 5), loss_fn, method = "BFGS", control = list(maxit = 2000))
w_hat <- exp(opt$par) / sum(exp(opt$par))
synth <- as.numeric(donors %*% w_hat); gap <- clearwater - synth
round(c(pre_rmse = sqrt(mean(gap[pre]^2)), post_avg = mean(gap[post])), 2)
#> pre_rmse post_avg 
#>     0.77   -14.90 
round(setNames(gap[post], years[post]), 2)
#>   2022   2023   2024   2025 
#> -14.92 -15.63 -14.34 -14.72 
```

- `pre_rmse` is `0.77`: across 12 pre-policy years, the synthetic twin tracks Clearwater to less than a dollar per month on average.
- `post_avg` is `-14.90`: once the smart-meter rate starts in 2022, Clearwater drops nearly \$15 a month below its twin (very close to the true `-14` effect).
- Each individual post-policy year (`2022`: `-14.92`, `2023`: `-15.63`, `2024`: `-14.34`, `2025`: `-14.72`) stays consistently negative instead of bouncing around zero.

=== step === quiz
## Order the Synthetic Control Workflow

Put these four synthetic control steps in the order you should run them.

::reorder {"gate":true, "prompt":"Arrange from first step to last step:", "ok":"Exactly right. Pick untreated donors first, fit weights on pre-policy years only, confirm a tight pre-policy fit, and only then read the post-policy gap.", "no":"Remember: never peek at post-policy years when fitting weights, and always verify the pre-policy fit before trusting the post-policy gap."}
- Collect untreated donor units that never adopted the policy
- Fit non-negative weights summing to one on pre-policy years only
- Check that the synthetic twin tracks the treated unit closely before the policy
- Read the post-policy gap across the post-policy years
::hint Fitting weights comes before checking whether the fit actually looks close.
::hint Reading the post-policy gap comes last, only after confirming the pre-policy match.

=== step === widget
## Toggle Trajectories vs. the Gap

This interactive sandbox runs a **separate built-in 5-donor simulation** (20 pre-policy periods, 10 post-policy periods, true effect `+3`). Toggle between `Trajectories` and `Gap (effect)` to feel how a flat near-zero pre-policy gap shows why you can trust the post-policy jump.

::widget synth-control {}

=== step === concept
## Why Run a Placebo Donor Check?

A -\$14.90 drop sounds big, but could ordinary donor noise produce a gap that large? To check, run a **placebo donor check**: pretend each untreated city adopted the policy in 2022 and build its synthetic twin from the **other four untreated donors only** (never including treated Clearwater, whose -\$14 drop would contaminate a donor placebo).

<img src="www/lesson-diagrams/Regression-Discontinuity-and-Synthetic-Control/synth-placebo-ratios.svg" alt="Horizontal bar chart of post-to-pre RMSPE ratios from the untreated-donor placebo check. Clearwater reaches 19.46, while the five untreated donor cities built from the other four donors sit between 1.10 and 2.68: Cedar 2.68, Birch 2.14, Fern 1.55, Elm 1.11, and Alder 1.10." class="lesson-diagram">

Because an extreme city outside the donor range fits poorly even *before* 2022, raw post-policy gaps can mislead. Instead, we divide post-policy error by pre-policy error to get the **RMSPE ratio** (**Root Mean Squared Prediction Error**, the same RMSE formula applied to prediction errors): `post_rmse / pre_rmse` (squaring inside `post_rmse` keeps positive and negative years from canceling out).

=== step === concept
## Running the Placebo Loop in Base R

We wrap the optimization in one helper `fit_placebo(y, pool)` so Clearwater and every untreated donor run the exact same math. Inside the loop, `donors[, -j]` drops column `j` and `seq_len(ncol(donors))` counts `1` through `5`.

```r
# Run untreated-donor placebo check (excluding treated Clearwater from donor pools)
set.seed(204)
pre <- 1:12
post <- 13:16
t_idx <- 1:16
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(
  Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8),
  Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8),
  Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8)
)
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9)
clearwater[post] <- clearwater[post] - 14

fit_placebo <- function(y, pool) {
  loss_fn <- function(th) {
    w <- exp(th) / sum(exp(th))
    sum((y[pre] - pool[pre, ] %*% w)^2)
  }
  opt <- optim(rep(0, ncol(pool)), loss_fn, method = "BFGS", control = list(maxit = 2000))
  w <- exp(opt$par) / sum(exp(opt$par))
  g <- y - as.numeric(pool %*% w)
  pre_r <- sqrt(mean(g[pre]^2))
  post_r <- sqrt(mean(g[post]^2))
  round(c(pre_r, mean(g[post]), post_r / pre_r), 2)
}

res <- data.frame(unit = c("Clearwater", colnames(donors)), pre_rmse = NA_real_, post_gap = NA_real_, rmspe_ratio = NA_real_)
res[1, 2:4] <- fit_placebo(clearwater, donors)
for (j in seq_len(ncol(donors))) res[j + 1, 2:4] <- fit_placebo(donors[, j], donors[, -j])
print(res, row.names = FALSE)
#>        unit pre_rmse post_gap rmspe_ratio
#>  Clearwater     0.77   -14.90       19.46
#>       Alder     2.24     0.67        1.10
#>       Birch     2.72    -5.42        2.14
#>       Cedar     1.57     3.03        2.68
#>         Elm    22.05    24.29        1.11
#>        Fern    28.18   -43.53        1.55
```

- `Clearwater` pairs a tiny `pre_rmse` (`0.77`) with a huge post drop (`-14.90`), giving an `rmspe_ratio` of **19.46**.
- The three well-matched untreated donors (`Alder`: `1.10`, `Birch`: `2.14`, `Cedar`: `2.68`) all stay below `2.7`.
- `Elm` (`pre_rmse = 22.05`, `post_gap = 24.29`) and `Fern` (`pre_rmse = 28.18`, `post_gap = -43.53`) sit *outside* the other cities' range, so their raw post gaps look huge, yet their ratios are tiny (`1.11` and `1.55`).
- With 6 total cities (1 treated + 5 donors), the **rank fraction** cannot beat `1 / 6 = 0.17`: if the policy did nothing, each of the 6 cities is equally likely to rank first, so `1 / 6` is the smallest possible fraction. Treat a placebo check as honest evidence of standing out, not as a tiny `p < 0.01` guarantee.

=== step === quiz
## Why Did Fern Have a Bigger Raw Gap?

In the placebo table, untreated `Fern` had a raw `post_gap` of -\$43.53, almost three times larger in magnitude than Clearwater's -\$14.90. Why does that *not* weaken Clearwater's result?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Fern sat far below all other cities even before 2022 (pre_rmse = 28.18), so its post-policy miss was just more of the same bad fit (ratio 1.55 vs Clearwater 19.46).", "no":"Always check pre_rmse before trusting a raw post-policy gap. A donor outside everyone else's range never had a valid synthetic twin to begin with."}
- Because no weighted blend (non-negative weights summing to 1) of other cities could match Fern pre-policy (`pre_rmse = 28.18`), leaving a tiny ratio of `1.55`
- Because `Fern` was excluded from the dataset before computing `optim()`
- Because negative gaps are ignored for untreated donor units
::hint Compare Fern's `pre_rmse` (28.18) with Clearwater's `pre_rmse` (0.77).
::hint Look at the `rmspe_ratio` column right next to `post_gap`.

=== step === tryit
## Your Turn: Compute the Pre-Fit and Post-Policy Gap

Now put the core synthetic control calculation into your own hands: using Clearwater's winning weights from earlier, compute the synthetic twin and post-policy gap yourself.

The starter code below already solves for the donor weights `w_hat`. Complete `synth` using matrix multiplication (`donors %*% w_hat`) and complete `post_effect` as the mean of `gap[post]`.

```r
# Build synthetic Clearwater from donors and w_hat, then compute the mean post-policy gap
set.seed(204); pre <- 1:12; post <- 13:16; t_idx <- 1:16
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8), Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8), Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8))
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9); clearwater[post] <- clearwater[post] - 14
loss_fn <- function(th) { w <- exp(th) / sum(exp(th)); sum((clearwater[pre] - donors[pre, ] %*% w)^2) }
opt <- optim(rep(0, 5), loss_fn, method = "BFGS", control = list(maxit = 2000))
w_hat <- exp(opt$par) / sum(exp(opt$par))
synth <- ____
gap <- clearwater - synth
post_effect <- ____
round(c(pre_rmse = sqrt(mean(gap[pre]^2)), post_effect = post_effect), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(synth|gap|post_effect)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsynth\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*synth[ \\t]*(?:<-|=)(?![=])|post_effect[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bgap\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*gap[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*synth[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*donors[ \\t]*%\\*%[ \\t]*w_hat[ \\t]*[)]|donors[ \\t]*%\\*%[ \\t]*w_hat|[(][ \\t]*donors[ \\t]*%\\*%[ \\t]*w_hat[ \\t]*[)][ \\t]*\\x5B[ \\t]*,[ \\t]*1[ \\t]*\\x5D))\\s*[)]|(?:(?:(?:base::)?(?:as\\.numeric|as\\.vector|drop)[ \\t]*[(][ \\t]*donors[ \\t]*%\\*%[ \\t]*w_hat[ \\t]*[)]|donors[ \\t]*%\\*%[ \\t]*w_hat|[(][ \\t]*donors[ \\t]*%\\*%[ \\t]*w_hat[ \\t]*[)][ \\t]*\\x5B[ \\t]*,[ \\t]*1[ \\t]*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:clearwater[ \\t]*-[ \\t]*synth)\\s*[)]|(?:clearwater[ \\t]*-[ \\t]*synth))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_effect[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:gap[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D|clearwater[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D[ \\t]*-[ \\t]*synth[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D|[(][ \\t]*clearwater[ \\t]*-[ \\t]*synth[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])\\s*[)]|(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:gap[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D|clearwater[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D[ \\t]*-[ \\t]*synth[ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D|[(][ \\t]*clearwater[ \\t]*-[ \\t]*synth[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:post|13[ \\t]*:[ \\t]*16|-pre)[ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Your synthetic twin tracks Clearwater within 0.77 dollars pre-policy and measures a post-policy drop of minus 14.90 dollars a month.", "no":"Use matrix multiplication (percent-star-percent) between donors and w_hat for synth, keep the gap line unchanged, and average only the post slice of gap for post_effect."}
::hint Wrap donors times w_hat (using matrix multiplication, not elementwise star) in as.numeric().
::hint Subset gap with post inside mean().
::solution
```r
# Build synthetic Clearwater from donors and w_hat, then compute the mean post-policy gap
set.seed(204); pre <- 1:12; post <- 13:16; t_idx <- 1:16
common <- 165 + 2.2 * t_idx + c(0, 6, -4, 3, -2, 8, -3, 2, 7, -5, 4, -1, 5, -2, 6, 1)
donors <- cbind(Alder = common - 6 + 0.5 * t_idx + rnorm(16, 0, 1.8),
  Birch = common + 8 - 0.6 * t_idx + rnorm(16, 0, 1.8), Cedar = common + 2 + 1.2 * t_idx + rnorm(16, 0, 1.8),
  Elm = common + 22 + 1.6 * t_idx + rnorm(16, 0, 1.8), Fern = common - 20 - 1.5 * t_idx + rnorm(16, 0, 1.8))
clearwater <- as.numeric(donors %*% c(0.50, 0.30, 0.20, 0, 0)) + rnorm(16, 0, 0.9); clearwater[post] <- clearwater[post] - 14
loss_fn <- function(th) { w <- exp(th) / sum(exp(th)); sum((clearwater[pre] - donors[pre, ] %*% w)^2) }
opt <- optim(rep(0, 5), loss_fn, method = "BFGS", control = list(maxit = 2000))
w_hat <- exp(opt$par) / sum(exp(opt$par))
synth <- as.numeric(donors %*% w_hat)
gap <- clearwater - synth
post_effect <- mean(gap[post])
round(c(pre_rmse = sqrt(mean(gap[pre]^2)), post_effect = post_effect), 2)
#>    pre_rmse post_effect 
#>        0.77      -14.90 
```

=== step === concept
## Choosing Between Sharp RDD and Synthetic Control

Both tools replace missing randomization with a clear, checkable comparison. Look at how treatment was assigned to pick the right tool.

| Question | Sharp RDD | Synthetic Control |
|---|---|---|
| When to use | A hard cutoff assigns many units | Only one unit (or region) adopts a policy |
| What you compare | Local lines meeting just below and above the cutoff | Treated unit vs. weighted blend of untreated donors |
| Base R tool | Centered `lm(bill ~ treat * c_score)` inside `h` | `optim()` on softmax weights over pre-policy years |
| Main sanity checks | Bandwidth sensitivity and bin-count sorting check | Pre-policy RMSE and placebo RMSPE ratio |

=== step === quiz
## Match Each Piece to Its Job

Match each design concept with the role it plays.

::match {"gate":true, "prompt":"Pair each term with its matching job or rule:", "pairs":[["Sharp RDD jump","Needs no sorting around the cutoff"],["RDD bandwidth","Trades curve bias for smaller error"],["Synthetic control weights","Non-negative and sum to one"],["Placebo RMSPE ratio","Controls for poor pre-policy donor fit"]],"ok":"All four matched. You can diagnose both sharp RDD and synthetic control analyses with clear rules.", "no":"Recheck which item prevents extrapolation, which adjusts for poorly matched donors, and which governs the local window around 70."}
::hint The RMSPE ratio divides post-policy miss by pre-policy miss.
::hint Remember why we refused negative donor weights.

=== step === concept
## References
::prose-only the sources are text, not a visual

- Imbens, G. W., and Lemieux, T. (2008). [Regression discontinuity designs: A guide to practice](https://www.sciencedirect.com/science/article/pii/S0304407607001091). *Journal of Econometrics*, 142(2), 615-635.
- Cunningham, S. *Causal Inference: The Mixtape*, [Regression Discontinuity](https://mixtape.scunning.com/06-regression_discontinuity).
- Huntington-Klein, N. *The Effect*, [Chapter 20: Regression Discontinuity](https://theeffectbook.net/ch-RegressionDiscontinuity.html).
- Abadie, A. (2021). [Using Synthetic Controls: Feasibility, Data Requirements, and Methodological Aspects](https://www.aeaweb.org/articles?id=10.1257/jel.20191450). *Journal of Economic Literature*, 59(2), 391-425.

=== step === complete
## Lesson Complete

You estimated a sharp regression discontinuity jump with centered local linear regression in base R, weighed the bandwidth bias-variance trade-off, and checked for sorting around the cutoff.

You then built a synthetic control via `optim()` on non-negative weights summing to one, measured the post-policy gap, and benchmarked it against placebo donor RMSPE ratios. Next up: mediation analysis and checking how wrong your assumptions can afford to be.
