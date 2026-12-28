---
title: "Mixed Effects and Longitudinal Models Lesson 3: Longitudinal and Growth-Curve Models"
description: "Track repeated measurements on the same people with nlme::lme() growth-curve models to separate baseline differences from within-person change."
catalog_blurb: "Separate baseline differences from personal growth rates with longitudinal mixed models"
post_type: "LESSON"
curriculum_id: "4.90.3"
target_minutes: "12"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "3"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Random-Intercepts-and-Random-Slopes"
course_next: "Reading-Variance-Components-and-the-ICC"
---

=== step === cover
## Longitudinal and Growth-Curve Models

<img src="www/lesson-scenes/Modeling-Change-Within-a-Person.webp" alt="Two coiled steel hand-grip strengtheners of very different heights resting side by side on a kraft block, each with a small identical upward notch above its dotted baseline" class="lesson-scene-img">

A hand-therapy clinic measures grip strength in kilograms once a week for four weeks. At intake, one patient squeezes 18 kg while another squeezes 40 kg, a 22 kg gap before therapy even starts.

Four weeks later, the average grip has climbed by about 6 kg. Yet when the clinic compares its Week 0 measurements to its Week 4 measurements as separate groups of people, that 6 kg gain looks buried in noise.

How do you measure real weekly recovery when people start more than 20 kg apart?

=== step === concept
## Why a Snapshot Hides the Gain

Start by looking at four patients from the clinic, tracked from Week 0 (intake) through Week 4:

| Patient | Week 0 | Week 1 | Week 2 | Week 3 | Week 4 | 4-week gain |
|---|---:|---:|---:|---:|---:|---:|
| P1 | 18.4 | 18.7 | 19.6 | 20.1 | 21.0 | +2.6 kg |
| P2 | 21.8 | 24.5 | 25.9 | 28.4 | 30.2 | +8.4 kg |
| P5 | 31.4 | 31.8 | 33.1 | 33.9 | 34.7 | +3.3 kg |
| P6 | 34.8 | 37.3 | 38.9 | 41.8 | 43.9 | +9.1 kg |

Every single patient grew stronger across all four weeks. Still, P1 finishes at 21.0 kg, which is nearly 14 kg weaker than P6 started at Week 0 (34.8 kg).

Comparing different people at one time point is a **cross-sectional** snapshot. Measuring the same people repeatedly over time creates **longitudinal** data.

=== step === concept
## See the Overlap Week by Week

All eight clinic patients (`P1` through `P8`) were measured at Weeks 0 through 4 (40 readings total). Switch between `point` and `boxplot` below to see what the raw readings look like when patient IDs are hidden.

::widget chart-plotter {"data":[{"x":"Wk 0","y":18.4},{"x":"Wk 1","y":18.7},{"x":"Wk 2","y":19.6},{"x":"Wk 3","y":20.1},{"x":"Wk 4","y":21.0},{"x":"Wk 0","y":21.8},{"x":"Wk 1","y":24.5},{"x":"Wk 2","y":25.9},{"x":"Wk 3","y":28.4},{"x":"Wk 4","y":30.2},{"x":"Wk 0","y":25.2},{"x":"Wk 1","y":26.1},{"x":"Wk 2","y":28.2},{"x":"Wk 3","y":29.0},{"x":"Wk 4","y":30.6},{"x":"Wk 0","y":28.6},{"x":"Wk 1","y":30.9},{"x":"Wk 2","y":32.1},{"x":"Wk 3","y":34.4},{"x":"Wk 4","y":35.9},{"x":"Wk 0","y":31.4},{"x":"Wk 1","y":31.8},{"x":"Wk 2","y":33.1},{"x":"Wk 3","y":33.9},{"x":"Wk 4","y":34.7},{"x":"Wk 0","y":34.8},{"x":"Wk 1","y":37.3},{"x":"Wk 2","y":38.9},{"x":"Wk 3","y":41.8},{"x":"Wk 4","y":43.9},{"x":"Wk 0","y":37.5},{"x":"Wk 1","y":38.6},{"x":"Wk 2","y":40.3},{"x":"Wk 3","y":41.2},{"x":"Wk 4","y":42.9},{"x":"Wk 0","y":40.2},{"x":"Wk 1","y":42.1},{"x":"Wk 2","y":43.2},{"x":"Wk 3","y":45.6},{"x":"Wk 4","y":46.8}],"geoms":["point","boxplot"],"x":"week","y":"grip"}

The center of each box nudges upward by about 1.3 kg per week, yet the full week-to-week ranges overlap almost completely from Week 0 to Week 4 because each week stretches across more than 20 kg of person-to-person spread.

=== step === quiz
## Quick Check: Why Snapshots Look Blurry

Across Weeks 0 to 4 on the previous slide (patients spanning roughly 18 to 40 kg at intake vs a ~6 kg average climb), every single patient gained grip strength over four weeks. Why do the Week 0 and Week 4 boxplots still overlap so heavily?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly. A 6 kg average gain looks tiny next to a 22 kg gap in starting strength between people.", "no":"Look at the vertical height of each week's box compared to how far the center moves from Wk 0 to Wk 4."}
- The grip meter stopped recording accurately after Week 2.
- Some patients lost strength every week while others gained.
- Starting strength differences between people are much larger than the four-week gain.
::hint Compare the vertical span inside Week 0 (about 18 to 40 kg) with the average climb from Week 0 to Week 4 (about 6 kg).

=== step === concept
## Naive Snapshot Check: Independent t-Test

Let's put all eight patients into a data frame named `clinic` and compare Week 0 (`w0`) against Week 4 (`w4`) as two separate groups using `t.test()`.

Setting `var.equal = TRUE` runs the standard equal-variance two-sample test, and `unname()` strips the extra group labels so R prints a clean three-number summary.

```r
# Compare Week 0 vs Week 4 as independent groups (ignoring patient ID)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(
    18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2,
    25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
    31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9,
    37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8
  )
)
w0 <- clinic$grip[clinic$week == 0]
w4 <- clinic$grip[clinic$week == 4]
t_ind <- t.test(w4, w0, var.equal = TRUE)
round(c(diff = unname(t_ind$estimate[1] - t_ind$estimate[2]), se = t_ind$stderr, p = t_ind$p.value), 3)
#>  diff    se     p
#> 6.012 4.069 0.162
```

The snapshot `t`-test sees a `+6.01` kg average jump, but its standard error is `4.07` kg (`p = 0.162`). Even though every single patient improved, treating Week 0 and Week 4 as separate people makes the gain look like noise.

=== step === concept
## Naive Pooled Fit: Ignoring Patient ID in lm()

What if we keep all 40 rows and fit an ordinary straight line `lm(grip ~ week, data = clinic)` without telling R which readings belong to the same person?

Here `summary(m_lm)$sigma` prints the residual SD, the typical vertical gap between a reading and the single pooled line.

```r
# Fit an ordinary regression across all 40 rows (ignoring patient ID)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(
    18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2,
    25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
    31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9,
    37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8
  )
)
m_lm <- lm(grip ~ week, data = clinic)
round(summary(m_lm)$coefficients, 3)
c(resid_sd = round(summary(m_lm)$sigma, 2))
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   29.725      2.134  13.930    0.000
#> week           1.507      0.871   1.731    0.092
#> resid_sd
#>     7.79
```

Read the two rows plainly: the average starting grip is `29.73` kg at Week 0, and the pooled slope is `+1.51` kg per week with `SE = 0.871` (`p = 0.092`). Because all 22 kg of person-to-person starting spread spills into the `7.79` kg residual SD, `lm()` still fails to flag a real gain.

=== step === concept
## Between-Person Noise vs Within-Person Change

Picture the exact same 40 measurements drawn two ways:

<img src="www/lesson-diagrams/Modeling-Change-Within-a-Person/snapshot-vs-longitudinal.svg" alt="Two side-by-side charts of the same 40 grip readings across weeks 0 to 4. The left panel hides patient IDs and shows a wide blurry amber band with residual SD 7.79 kg. The right panel connects each patient into a rising line from Week 0 to Week 4, clearly highlighting P1 and P6 climbing steadily." class="lesson-diagram">

On the left, stable differences between people sit inside the error band as **between-person** noise. On the right, linking each person to themselves removes their starting level and isolates **within-person change**.

=== step === quiz
## Predict the Paired Test

Now suppose we pass `paired = TRUE` to `t.test(w4, w0, paired = TRUE)` so R subtracts each patient's own Week 0 score from their own Week 4 score. Compare that to the independent snapshot test (`diff = 6.012 kg`, `SE = 4.069 kg`).

::predict {"correct":3, "gate":true, "code":"t.test(w4, w0, paired = TRUE)", "ok":"Yes! Pairing never changes the average difference (still 6.012 kg), because every patient stays in both weeks. It strips out the 22 kg baseline gap, slashing the SE from 4.069 down to 0.813 kg.", "no":"Think about subtracting each person's own Week 0 grip from their own Week 4 grip: the mean of differences equals the difference of means, while baseline spread vanishes."}
- Both the mean difference and the SE shrink close to zero.
- The mean difference jumps above 10 kg while the SE stays near 4.069 kg.
- The mean difference stays at 6.012 kg while the SE drops sharply (near 0.81 kg).
::hint Each patient serves as their own baseline, so their starting strength cancels out when you compute Week 4 minus Week 0.

=== step === concept
## From Paired Differences to All Five Weeks

Let's run the paired `t`-test on `w4` and `w0` to confirm that prediction directly in R.

```r
# Paired t-test comparing each patient's Week 4 vs Week 0
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
w0 <- clinic$grip[clinic$week == 0]
w4 <- clinic$grip[clinic$week == 4]
t_pair <- t.test(w4, w0, paired = TRUE)
round(c(diff = unname(t_pair$estimate), se = t_pair$stderr, p = t_pair$p.value), 5)
round(as.numeric(t_pair$conf.int), 2)
#>    diff      se       p
#> 6.01250 0.81272 0.00015
#> [1] 4.09 7.93
```

The SE dropped fivefold, from `4.07` kg down to `0.81` kg, and the 95% confidence interval (`4.09` to `7.93` kg) sits cleanly above zero.

One catch: `paired = TRUE` only uses **two** visits (Week 0 and Week 4). It throws away Weeks 1, 2, and 3, and it drops any patient who misses Week 0 or Week 4. To use all 40 readings at once, we use `nlme::lme()`.

=== step === quiz
## Quick Check: Match Each Phrase to Its Term

Before we fit our first `lme()` model, lock in the four terms we have met so far.

::match {"gate":true, "prompt":"Connect each clinic example on the left to the right term on the right.", "pairs":[["22 kg gap between P1 and P8 at Week 0","Between-person difference"],["P1 climbing +2.6 kg from Week 0 to Week 4","Within-person change"],["Comparing a fresh Week 0 batch to a Week 4 batch","Cross-sectional snapshot"],["Tracking P1 through P8 across all 5 weeks","Longitudinal data"]], "ok":"Clean match! Separating between-person gaps from within-person change is the whole reason longitudinal designs are so sharp.", "no":"Ask whether each description compares different people or follows the same person over time."}
::hint Look for which phrases describe differences across separate patients versus movement inside one patient across weeks.

=== step === concept
## First Mixed Model: Random Intercepts Only

You already know `lme(y ~ x, random = ~ 1 | group)` from random-intercept models. Here `group` is `patient` and the predictor is `week`, so each patient gets their own starting level at Week 0.

```r
# Fit a random-intercept longitudinal model in nlme
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_int <- lme(grip ~ week, random = ~ 1 | patient, data = clinic)
round(summary(m_int)$tTable, 3)
round(m_int$sigma, 2)
#>              Value Std.Error DF t-value p-value
#> (Intercept) 29.725     2.862 31  10.385       0
#> week         1.507     0.098 31  15.400       0
#> [1] 0.88
```

Pulling out each patient's starting level drops the residual SD from `7.79` kg (in `lm()`) all the way to `0.88` kg, and drops the slope SE from `0.871` down to `0.098` (`DF = 31` is how `nlme` counts degrees of freedom for a time-varying predictor across 40 rows and 8 patients).

=== step === concept
## The Catch With Parallel Lines

The random-intercept model lets every patient start at a different height, **but forces every line to be strictly parallel**, climbing at the same `+1.51` kg/week. Look at the actual 4-week gains for four patients:

| Patient | Week 0 | Week 4 | Actual 4-week gain |
|---|---:|---:|---:|
| P1 | 18.4 | 21.0 | +2.6 kg |
| P5 | 31.4 | 34.7 | +3.3 kg |
| P2 | 21.8 | 30.2 | +8.4 kg |
| P6 | 34.8 | 43.9 | +9.1 kg |

P6 recovered more than **three times faster** than P1. Compare parallel lines (left) against lines that can tilt at each patient's own speed (right):

<img src="www/lesson-diagrams/Modeling-Change-Within-a-Person/parallel-vs-growth-curves.svg" alt="Two side-by-side plots of fitted lines for eight patients. Left panel fits parallel random-intercept lines, visibly too steep for P1 and too flat for P6 with residual SD 0.88 kg. Right panel fits personal growth-curve slopes around a bold dashed average line of +1.51 kg per week, cutting residual SD to 0.28 kg." class="lesson-diagram">

On the left, the forced parallel lines overshoot `P1` and undershoot `P6`, leaving visible red vertical miss bars and a `0.88` kg residual SD. On the right, giving each patient their own slope hugs the dots and cuts the residual SD down to `0.28` kg.

=== step === quiz
## Quick Check: What Parallel Lines Ignore

When patients truly recover at very different speeds, which two problems happen if you fit only `random = ~ 1 | patient`?

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Parallel lines cannot estimate personal recovery speeds, and forcing one shared slope leaves much larger residuals (0.88 kg vs 0.28 kg) where lines miss fast and slow patients.", "no":"Parallel lines still use all five weeks and keep a realistic Week 0 baseline. Focus on what breaks when individual slopes differ."}
- The model cannot give each patient their own recovery speed.
- The model automatically drops Weeks 1 through 3 from the fit.
- Mismatched patient slopes leave much larger residuals (0.88 kg) than personal growth lines (0.28 kg).
- The average starting strength at Week 0 becomes negative.
::hint Compare P1 (+2.6 kg) and P6 (+9.1 kg) against the parallel-lines panel on the previous slide, and notice how big the red vertical miss bars and residual SD get when every line shares one slope.

=== step === concept
## Fitting a Growth-Curve Model in R

A **growth-curve model** is a linear mixed model with time (`week`) as a fixed effect, plus both a random intercept and a random slope for time inside each person: `random = ~ 1 + week | patient`.

```r
# Fit a linear growth-curve model with personal intercepts and slopes
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
round(summary(m_slp)$tTable, 3)
round(m_slp$sigma, 2)
#>              Value Std.Error DF t-value p-value
#> (Intercept) 29.725     2.711 31  10.964       0
#> week         1.507     0.198 31   7.628       0
#> [1] 0.28
```

Two key readings come right out of that table:
- `(Intercept) = 29.725` kg is the population average grip strength at **Week 0** (our starting visit).
- `week = 1.507` kg/week (`SE = 0.198`, `p` less than `0.0001`) is the average weekly recovery rate.

Notice the apparent paradox: the residual SD plunged from `0.88` kg to `0.28` kg, while the average slope SE widened honestly from `0.098` to `0.198`.

Personal lines hug each patient's dots, shrinking leftover error. The average slope SE now reflects how much the 8 patients' own slopes vary instead of pretending all 40 readings share one speed.

=== step === quiz
## Slider Check: How Much Sharper Is the Growth Curve?

Naive `lm()` ignoring patient ID gave a weekly slope SE of `0.871`. The growth-curve model `m_slp` gave an honest weekly slope SE of `0.198`. Roughly how many times smaller is the growth-curve SE?

::slider-guess {"gate":true, "min":1, "max":8, "step":0.1, "start":2, "answer":4.4, "tol":0.4, "label":"Times smaller (0.871 / 0.198)", "unit":"x", "ok":"Right on! 0.871 / 0.198 = 4.40x smaller, even after honestly allowing every patient their own recovery speed.", "no":"Divide the naive lm() standard error (0.871) by the growth-curve standard error (0.198)."}
::hint Try 0.87 divided by 0.20 in your head for a fast estimate.

=== step === concept
## Separating Average Change From Personal Change

The same three helper functions you used earlier separate the growth curve into two clean layers:
- `fixef(m_slp)`: the **population average** Week 0 intercept and weekly slope.
- `ranef(m_slp)`: each patient's **offsets** (shifts) away from that average.
- `coef(m_slp)`: each patient's **actual** starting grip and weekly slope (`fixef + ranef`).

```r
# Extract population average, offsets, and personal growth lines
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
round(fixef(m_slp), 3)
round(ranef(m_slp), 3)
round(coef(m_slp), 3)
#> (Intercept)        week
#>      29.725       1.507
#>    (Intercept)   week
#> P1     -11.511 -0.833
#> P2      -7.656  0.539
#> P3      -4.643 -0.138
#> P4      -0.945  0.293
#> P5       1.474 -0.618
#> P6       5.109  0.745
#> P7       7.669 -0.156
#> P8      10.502  0.167
#>    (Intercept)  week
#> P1      18.214 0.674
#> P2      22.069 2.047
#> P3      25.082 1.370
#> P4      28.780 1.800
#> P5      31.199 0.890
#> P6      34.834 2.253
#> P7      37.394 1.352
#> P8      40.227 1.675
```

Read the three blocks in order: `fixef()` prints the average line first (`29.725`, `1.507`), `ranef()` prints each patient's offsets second, and `coef()` prints their personal lines third. Compare the two extremes: `P1` has a slope offset of `-0.833` (personal slope `0.674` kg/week), while `P6` has `+0.745` (`2.253` kg/week).

=== step === concept
## Checking Two Patients by Hand

Add `fixef(m_slp)` and `ranef(m_slp)` for the slowest patient (`P1`) and the fastest patient (`P6`):

| Patient | Quantity | `fixef` (average) | `ranef` (offset) | `coef` (personal) |
|---|---|---:|---:|---:|
| P1 | Week 0 grip (kg) | 29.725 | -11.511 | 18.214 |
| P1 | Slope (kg/week) | 1.507 | -0.833 | 0.674 |
| P6 | Week 0 grip (kg) | 29.725 | +5.109 | 34.834 |
| P6 | Slope (kg/week) | 1.507 | +0.745 | 2.253 |

Every number matches directly (for `P6`'s slope, the exact unrounded sum `1.5075 + 0.74502 = 2.25252` sits strictly above `2.2525` and therefore rounds to `2.253`, so printed decimals differ by `0.001`).

That gives the clinic both answers at once: the typical patient gains `1.51` kg/week, while `P6` (`+2.25` kg/week) is progressing rapidly and `P1` (`+0.67` kg/week) may need an adjusted rehab plan.

=== step === quiz
## Quick Check: Match the Helper Functions

Fill in the three blanks to complete this summary of longitudinal growth-curve syntax.

::fill-blank {"gate":true, "prompt":"A growth-curve model extracts the population average with fixef(), each person's offset with ___, and each person's personal line with ___, using random = ~ 1 + ___ | patient.", "blanks":["ranef()","coef()","week"], "bank":["ranef()","coef()","week","lm()","grip","residuals()"], "ok":"You nailed all three! ranef() gives offsets, coef() gives personal intercepts and slopes, and putting week before the bar lets each patient have a personal slope.", "no":"Think about which function returns offsets from the average, which adds them back to the average, and which column measures time."}
::hint Recall that the variable placed after 1 + and before | patient is the predictor whose slope varies by person.

=== step === tryit
## Try It: Fit the Growth-Curve Model

Complete the two lines below to fit a growth-curve model named `m_curve` predicting `grip` from `week` with both a random intercept and a random slope for `week` by `patient` (using `clinic`), then extract each patient's personal intercept and slope into `patient_lines`.

```r
# Fit a growth-curve model and extract personal patient lines
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_curve <- lme(____, random = ____, data = clinic)
patient_lines <- coef(____)
round(patient_lines, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_curve|patient_lines)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:patient_lines[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm_curve\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_curve[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_curve\\s*(?:<-|=)\\s*(?:[(]\\s*(?:(?:nlme::)?lme[ \\t]*[(]\\s*(?:(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic|(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic\\s*,\\s*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic|data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|data[ \\t]*=[ \\t]*clinic\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week|random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week)\\s*[)])\\s*[)]|(?:(?:nlme::)?lme[ \\t]*[(]\\s*(?:(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic|(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic\\s*,\\s*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?clinic|data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week\\s*,\\s*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient|data[ \\t]*=[ \\t]*clinic\\s*,\\s*random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week|random[ \\t]*=[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*week|week[ \\t]*\\+[ \\t]*1|week)[ \\t]*\\|[ \\t]*patient\\s*,\\s*data[ \\t]*=[ \\t]*clinic\\s*,\\s*(?:fixed[ \\t]*=[ \\t]*)?grip[ \\t]*~[ \\t]*week)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*patient_lines\\s*(?:<-|=)\\s*(?:[(]\\s*(?:(?:stats::)?coef[ \\t]*[(]\\s*(?:object[ \\t]*=[ \\t]*)?m_curve\\s*[)])\\s*[)]|(?:(?:stats::)?coef[ \\t]*[(]\\s*(?:object[ \\t]*=[ \\t]*)?m_curve\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You fitted a full growth-curve model in nlme and pulled out every patient's own starting grip and weekly recovery slope.", "no":"Check both blanks: the fixed formula is grip ~ week, random must allow both intercept and slope for week inside patient, and coef() takes m_curve."}
::hint For the first call, use grip ~ week with random = ~ 1 + week | patient.
::hint Pass your fitted model m_curve into coef().
::solution
```r
# Fit a growth-curve model and extract personal patient lines
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_curve <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
patient_lines <- coef(m_curve)
round(patient_lines, 2)
```

=== step === concept
## Testing Whether Slopes Actually Differ

You should check whether personal slopes genuinely improve the fit instead of assuming they do. When two `lme()` models share the exact same fixed-effect formula (`grip ~ week`) and the default `REML` (restricted maximum likelihood) fitting method, `anova()` compares their random-effect structures directly.

```r
# Compare random-intercept model against random-slope growth curve
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_int <- lme(grip ~ week, random = ~ 1 | patient, data = clinic)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
anova(m_int, m_slp)
#>       Model df      AIC      BIC    logLik   Test L.Ratio p-value
#> m_int     1  4 156.1812 162.7316 -74.09062
#> m_slp     2  6 114.0048 123.8303 -51.00242 1 vs 2 46.1764  <.0001
```

Read the two key clues side by side.

- `df` rises from `4` to `6` because adding a random slope estimates **two** extra numbers: the spread of personal slopes and how strongly slopes correlate with starting baselines.
- `AIC` plunges by `42.2` points (lower is better), with likelihood ratio `46.18` and `p` less than `0.0001`.

Because a variance cannot go below zero, the printed p-value is actually slightly larger than the true one, making the evidence for differing recovery speeds even stronger.

=== step === concept
## Comparing 95% Confidence Intervals

Before reporting the growth curve, compare its 95% confidence interval for `week` against naive `lm()`. Here `intervals(m_slp, which = "fixed")$fixed` pulls just the fixed-effect intervals (the `attr(,"label")` line printed below it is harmless metadata), and `confint()` extracts the matching intervals from `lm()`.

```r
# Compare 95% confidence intervals from m_slp vs naive lm()
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(
    18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2,
    25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
    31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9,
    37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8
  )
)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
round(intervals(m_slp, which = "fixed")$fixed, 2)
round(confint(lm(grip ~ week, data = clinic)), 2)
#>             lower  est. upper
#> (Intercept)  24.2 29.73 35.25
#> week          1.1  1.51  1.91
#> attr(,"label")
#> [1] "Fixed effects:"
#>             2.5 % 97.5 %
#> (Intercept) 25.41  34.04
#> week        -0.26   3.27
```

The growth-curve 95% CI puts average weekly recovery cleanly between **1.10 and 1.91 kg/week**. Naive `lm()` spans `-0.26` to `3.27` kg/week, crossing zero and leaving the direction of change unclear.

=== step === concept
## Reading Person-to-Person Spread With VarCorr()

Use `VarCorr(m_slp)` to inspect how much starting levels and recovery speeds vary across patients alongside the leftover measurement error.

```r
# Inspect random-effect SDs and residual SD from the growth curve
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(
    18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2,
    25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
    31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9,
    37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8
  )
)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
VarCorr(m_slp)
#> patient = pdLogChol(1 + week)
#>             Variance    StdDev    Corr
#> (Intercept) 58.75393607 7.6651116 (Intr)
#> week         0.30460331 0.5519088 0.31
#> Residual     0.07875004 0.2806244
```

- `(Intercept)` SD `7.67` kg: spread in patients' starting grip at Week 0.
- `week` SD `0.55` kg/week: spread in patients' personal weekly recovery speeds.
- `Residual` SD `0.28` kg: leftover reading-to-reading wiggle around each personal line.
- `pdLogChol(1 + week)` names `nlme`'s default correlated intercept-and-slope structure.
- `Corr = 0.31` hints at slightly faster gains for stronger starters, though 8 patients is small for estimating a correlation.

=== step === quiz
## Put the Workflow in Order

Drag these four steps of a longitudinal growth-curve workflow into the right order, from first to last.

::reorder {"gate":true, "prompt":"Order the steps from exploring the data to interpreting the winning growth curve.", "ok":"Great sequence! Seeing individual trajectories first explains why you test random slopes on top of random intercepts before reading off personal curves.", "no":"Start with looking at the raw trajectories over time, then build from simpler random intercepts up to personal slopes before comparing them."}
- Trace individual patient trajectories over time instead of pooling snapshots.
- Fit a random-intercept model (~ 1 | patient) to separate starting baselines.
- Fit a growth-curve model (~ 1 + week | patient) to allow personal slopes.
- Compare both models with anova() and inspect fixef() and coef().
::hint Simpler models come before more complex ones, and comparison happens after both models are fitted.

=== step === tryit
## Try It: Compare Intercept-Only vs Growth Curve

Both `m_int` and `m_slp` are fitted below. Store their `anova()` comparison in `cmp`, then store the population-average intercept and weekly slope from `m_slp` in `avg_curve`.

```r
# Compare random intercepts vs random slopes and pull the average curve
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_int <- lme(grip ~ week, random = ~ 1 | patient, data = clinic)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
cmp <- anova(____, ____)
avg_curve <- fixef(____)
print(cmp)
round(avg_curve, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(cmp|avg_curve)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp\\s*(?:<-|=)\\s*(?:[(]\\s*)?(?:stats::)?anova[ \\t]*[(][^#\\n;]*(?:;[ \\t]*|(?:#[^\\n]*)?\\n[ \\t]*)(?:[ \\t]*(?!avg_curve\\s*(?:<-|=)\\s*(?:[(]\\s*)?(?:nlme::)?fixef[ \\t]*[(])(?:[^ \\t#\\n;][^#\\n;]*)?(?:;|(?:#[^\\n]*)?\\n))*[ \\t]*m_slp[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cmp\\s*(?:<-|=)\\s*(?:[(]\\s*(?:(?:stats::)?anova[ \\t]*[(]\\s*(?:m_int\\s*,\\s*m_slp|m_slp\\s*,\\s*m_int)\\s*[)])\\s*[)]|(?:(?:stats::)?anova[ \\t]*[(]\\s*(?:m_int\\s*,\\s*m_slp|m_slp\\s*,\\s*m_int)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_curve\\s*(?:<-|=)\\s*(?:[(]\\s*(?:(?:nlme::)?fixef[ \\t]*[(]\\s*(?:object[ \\t]*=[ \\t]*)?m_slp\\s*[)])\\s*[)]|(?:(?:nlme::)?fixef[ \\t]*[(]\\s*(?:object[ \\t]*=[ \\t]*)?m_slp\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! You verified that personal slopes strongly beat parallel lines and pulled the average growth rate from m_slp.", "no":"Pass both m_int and m_slp to anova(), and pass m_slp (the winning growth-curve model) to fixef()."}
::hint Remember to put both fitted models inside anova(m_int, m_slp).
::hint Extract the population-average curve from m_slp using fixef().
::solution
```r
# Compare random intercepts vs random slopes and pull the average curve
library(nlme)
clinic <- data.frame(
  patient = rep(paste0("P", 1:8), each = 5), week = rep(0:4, times = 8),
  grip = c(18.4, 18.7, 19.6, 20.1, 21.0, 21.8, 24.5, 25.9, 28.4, 30.2, 25.2, 26.1, 28.2, 29.0, 30.6, 28.6, 30.9, 32.1, 34.4, 35.9,
           31.4, 31.8, 33.1, 33.9, 34.7, 34.8, 37.3, 38.9, 41.8, 43.9, 37.5, 38.6, 40.3, 41.2, 42.9, 40.2, 42.1, 43.2, 45.6, 46.8)
)
m_int <- lme(grip ~ week, random = ~ 1 | patient, data = clinic)
m_slp <- lme(grip ~ week, random = ~ 1 + week | patient, data = clinic)
cmp <- anova(m_int, m_slp)
avg_curve <- fixef(m_slp)
print(cmp)
round(avg_curve, 2)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Pinheiro, J., Bates, D., & R Core Team. [nlme Reference Manual (CRAN)](https://cran.r-project.org/web/packages/nlme/nlme.pdf) - complete documentation for fitting linear mixed-effects models with `lme()`.
- R Core Team. [lme: Linear Mixed-Effects Models](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/lme.html) - official function manual covering `fixed`, `random`, `method`, and `anova.lme()`.
- Singer, J. D. & Willett, J. B. (2003). [Applied Longitudinal Data Analysis, Chapter 3 (UCLA OARC R Examples)](https://stats.oarc.ucla.edu/r/examples/alda/r-applied-longitudinal-data-analysis-ch-3/) - worked examples of the multilevel model for change in R.
- CRAN. [nlme Package Overview](https://cran.r-project.org/web/packages/nlme/index.html) - package version, citations, and vignette links.

=== step === complete
## You Can Model Change Within a Person

Tracking the same people over time separates stable baseline differences from real within-person change, cutting the weekly slope SE here from `0.871` down to `0.198`.

You fitted `lme(grip ~ week, random = ~ 1 + week | patient)`, extracted `fixef()`, `ranef()`, and `coef()`, and checked with `anova()` that personal slopes outperform parallel lines.

Next up in Lesson 4, you will unpack the variance numbers inside `VarCorr()` to quantify how much variation sits between people versus within a person using the intraclass correlation (ICC).
