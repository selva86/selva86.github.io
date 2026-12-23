---
title: "Survival and Event History Analysis Lesson 2: Kaplan-Meier Curves and the Log-Rank Test"
description: "Estimate survival curves with right-censored data using Kaplan-Meier tables and survfit, then compare two curves across risk sets with the log-rank test."
catalog_blurb: "Estimate censored survival curves and compare groups with log-rank"
keywords: "Kaplan-Meier curve, log-rank test, survival analysis R, survfit, survdiff, right-censoring, median survival"
post_type: "LESSON"
curriculum_id: "4.140.2"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "2"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "What-Censoring-Does-to-Your-Data"
course_next: "The-Cox-Model-and-What-a-Hazard-Ratio-Means"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Kaplan-Meier Curves and the Log-Rank Test

<img src="www/lesson-scenes/Kaplan-Meier-Curves-and-the-Log-Rank-Test.svg" alt="Flat illustration of a commercial rooftop HVAC condenser unit, a grease cartridge, and a steel ball bearing" class="lesson-scene-img">

You manage preventive maintenance for a commercial rooftop HVAC contractor servicing office parks and strip malls. A single failed compressor bearing triggers an emergency crane callout, lost cooling, and angry tenants. Two years ago your crew switched half of a 60-unit fleet of 15-ton rooftop units from Standard grease to pricier Synthetic grease and tracked each unit for up to 24 months until its first bearing failure.

Your maintenance log is incomplete in the usual real-world way. Several buildings sold or changed vendors before month 24, and 19 units were still running smoothly when the 24-month window closed (33 right-censored units in all across the 60-unit fleet). Those units are right-censored: you know they stayed failure-free at least that long, not when they will eventually fail.

Your junior dispatcher averaged only the units that actually failed and got 11.61 months for Standard versus 13.78 months for Synthetic. With a gap of barely two months, management asks whether Synthetic grease is worth the higher price. How do you estimate failure-free survival over time without throwing away censored units, and how do you test whether the two full curves truly differ?

=== step === concept
## Why Naive Averages Mislead

Before touching a survival formula, look at what happens when you summarize the 60-unit HVAC fleet with plain averages. Run the code in the page to count censored versus failed units and compute two tempting shortcuts.

```r
# Compare naive failure averages on the 60-unit HVAC fleet
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
table(hvac$grease, hvac$status)
round(tapply(hvac$time[hvac$status == 1], hvac$grease[hvac$status == 1], mean), 2)
round(tapply(hvac$time, hvac$grease, mean), 2)
#>            
#>              0  1
#>   Standard  12 18
#>   Synthetic 21  9
#>  Standard Synthetic 
#>     11.61     13.78 
#>  Standard Synthetic 
#>     14.33     18.23
```

Both shortcuts misread the fleet. Keeping only failed units throws away 12 Standard units and 21 Synthetic units (`status = 0`), leaving Standard looking barely behind Synthetic (`11.61` versus `13.78` months). Here `tapply()` splits the failure times by grease type and runs `mean()` on each group separately.

Treating censored units as if they failed on their last recorded month (`14.33` versus `18.23` months) also understates lifetime, because 21 Synthetic units never failed at all. You need an estimate that keeps every censored unit in the pool of units still at risk until the day it leaves.

=== step === concept
## A Six-Unit Risk-Set Table

Start with a tiny 6-unit Standard grease pilot so every fraction is easy to trace by hand. Each row records the month a unit failed (`status = 1`) or left the watch list still running (`status = 0`).

| Unit | Month | Status | What happened |
| --- | --- | --- | --- |
| U1 | 4 | 1 | Bearing failed at month 4 |
| U2 | 6 | 0 | Contract ended, still running |
| U3 | 8 | 1 | Bearing failed at month 8 |
| U4 | 8 | 1 | Bearing failed at month 8 |
| U5 | 12 | 0 | Contract ended, still running |
| U6 | 16 | 1 | Bearing failed at month 16 |

The **risk set** (`n`) is the number of units still monitored and failure-free at month `t`. Think of survival past month 8 as clearing two hurdles in a row:

- **Month 4 hurdle:** 6 units are at risk and 1 fails (U1), so `5` of `6` clear it (`5/6`).
- **Month 6 exit:** U2 leaves still running, shrinking the pool from `5` to `4` without dropping survival.
- **Month 8 hurdle:** 4 units remain at risk and 2 fail (U3 and U4), so `2` of `4` clear it (`2/4`).

Clearing both hurdles multiplies those fractions: `(5/6) times (2/4) = 5/12` (about `0.417`).

=== step === concept
## The Kaplan-Meier Product Formula

That hurdle-multiplication rule is the **Kaplan-Meier estimator**. Start at survival probability `S(0) = 1`; whenever `d` failures occur at month `t`, multiply the previous survival by `(1 - d / n)`, and at censoring-only months leave `S(t)` flat while shrinking the next risk set.

| Month | At risk (n) | Failed (d) | Censored | Survival factor | Updated S(t) |
| --- | --- | --- | --- | --- | --- |
| 0 | 6 | 0 | 0 | start | 1.000 |
| 4 | 6 | 1 | 0 | (6 - 1) / 6 = 5/6 | 0.833 |
| 6 | 5 | 0 | 1 | none (flat) | 0.833 |
| 8 | 4 | 2 | 0 | (4 - 2) / 4 = 2/4 | 0.417 |
| 12 | 2 | 0 | 1 | none (flat) | 0.417 |
| 16 | 1 | 1 | 0 | (1 - 1) / 1 = 0 | 0.000 |

When a unit is censored in the same month as a failure, standard convention keeps it at risk for that failure (since it was still running entering that month) and removes it right afterward.

In the 60-unit HVAC study, Standard grease has failure-and-censoring ties at months `4` and `8`, plus a pair of tied failures at month `10` and another pair at month `12`.

=== step === quiz
## Check: Compute Survival at Month 8

Suppose in the 6-unit pilot, month 4 gave `S(4) = 5/6` (about `0.833`). U2 left at month 6 without failing, and then U3 and U4 both failed at month 8 out of the 4 remaining units at risk.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.70, "answer":0.42, "tol":0.03, "label":"Slide to the Kaplan-Meier survival probability right after month 8:", "unit":"", "ok":"Spot on. Multiplying 5/6 by (4 - 2)/4 gives 5/12, or about 0.417 (0.42 rounded to two decimals).", "no":"Start from 0.833 at month 4 and multiply by the share of the 4 at-risk units that survived month 8."}
::hint U2 left at month 6 without dropping survival, so enter month 8 with S = 0.833 and n = 4.
::hint Two of the four at-risk units failed at month 8, so half survived: multiply 0.833 by 0.50.

=== step === concept
## Matching Hand Math to survfit()

Now let `survfit()` from the `survival` package repeat that exact 6-unit table. Pass `Surv(time, status) ~ 1` because all six pilot units sit in one group.

```r
# Verify the 6-unit Standard pilot table with survfit()
library(survival)
pilot <- data.frame(
  unit = c("U1", "U2", "U3", "U4", "U5", "U6"),
  time = c(4, 6, 8, 8, 12, 16),
  status = c(1, 0, 1, 1, 0, 1)
)
fit_pilot <- survfit(Surv(time, status) ~ 1, data = pilot)
summary(fit_pilot)
#> Call: survfit(formula = Surv(time, status) ~ 1, data = pilot)
#>
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     4      6       1    0.833   0.152        0.583            1
#>     8      4       2    0.417   0.222        0.147            1
#>    16      1       1    0.000     NaN           NA           NA
```

Every `survival` value (`0.833`, `0.417`, `0.000`) matches your hand table. By default `summary()` prints only months with at least one failure, so censoring-only months 6 and 12 are hidden unless you pass `censored = TRUE`. U2 and U5 still reduced `n.risk` by one each (from `5` to `4` after U1 failed, and from `2` to `1`).

=== step === concept
## Reading Standard Errors and Confidence Bounds

Look at the uncertainty columns from that 6-unit `summary(fit_pilot)` output:

| Month | `survival` | `std.err` | `lower 95% CI` | `upper 95% CI` |
|---:|---:|---:|---:|---:|
| 4 | 0.833 | 0.152 | 0.583 | 1 |
| 8 | 0.417 | 0.222 | 0.147 | 1 |
| 16 | 0.000 | NaN | NA | NA |

Here `std.err` is the standard error measuring sampling uncertainty around each survival estimate, and `lower 95% CI` / `upper 95% CI` give its plausible range (capped at `1`).

At month `16`, the last unit at risk fails (`n.risk = 1`, `n.event = 1`). Survival hits `0`, while the standard-error formula divides by `n.risk - n.event = 0`, producing `NaN` for `std.err` and `NA` for both confidence bounds.

=== step === concept
## Median Survival and Confidence Bounds

Now run `print(fit_pilot)` to pull a compact one-line summary of the pilot, including its median survival time.

```r
# Print pilot sample size, event count, and median survival
library(survival)
pilot <- data.frame(
  unit = c("U1", "U2", "U3", "U4", "U5", "U6"),
  time = c(4, 6, 8, 8, 12, 16),
  status = c(1, 0, 1, 1, 0, 1)
)
fit_pilot <- survfit(Surv(time, status) ~ 1, data = pilot)
print(fit_pilot)
#> Call: survfit(formula = Surv(time, status) ~ 1, data = pilot)
#>
#>      n events median 0.95LCL 0.95UCL
#> [1,] 6      4      8       8      NA
```

Pilot survival drops from `0.833` at month `4` to `0.417` at month `8`, crossing `0.50` at month `8`. That first failure time where survival reaches `0.50` or lower is **median survival** (`8` months).

The `0.95LCL` and `0.95UCL` columns are the 95% confidence bounds for the median itself. Here `0.95UCL` prints `NA` because the pilot's `upper 95% CI` stays at `1` across months `4` and `8`, never dropping to `0.50`.

=== step === quiz
## Check: Put the KM Steps in Order

Arrange the four steps for computing a Kaplan-Meier survival estimate from first to last.

::reorder {"gate":true, "prompt":"Drag or use arrows to order the Kaplan-Meier workflow:", "ok":"Exact order. Sort the records, step to each failure time, count at-risk units before removing same-time censorings, then multiply.", "no":"Think about what must be known before multiplying by (1 - d / n): start at 1, locate the next event, count n and d, then update."}
- Sort units by recorded time and start at S(0) = 1.
- Move forward to the next observed failure time t.
- Count units still at risk n (keeping units censored at t) and failures d.
- Multiply the previous survival by (1 - d / n), then remove units censored at t.
::hint Every Kaplan-Meier curve begins with 100% failure-free at time zero.
::hint Censored units leave the risk set after the failures at time t are scored.

=== step === concept
## Reading a Kaplan-Meier Step Curve

Plotting the survival table produces a staircase rather than a diagonal line. Here are both full 30-unit grease groups from the 60-unit rooftop HVAC fleet, drawn straight from the exact `survfit()` output.

<img src="www/lesson-diagrams/Kaplan-Meier-Curves-and-the-Log-Rank-Test/km-curve-anatomy.svg" alt="Kaplan-Meier step curves comparing Synthetic and Standard grease across 60 commercial rooftop HVAC units over 24 months, showing vertical right-censoring ticks and the 50 percent median line crossing Standard at 16 months while Synthetic ends at 64.2 percent" class="lesson-diagram">

Read three visual cues on any Kaplan-Meier plot:

- **Vertical drops** happen strictly at failure months. Between failures, the line runs flat because estimated survival has not changed.
- **Short vertical ticks** mark right-censored units leaving the log without dropping the curve. Notice how Synthetic keeps more units running right to the month-24 tick.
- **The dashed 50% line** gives median survival where a curve first hits or drops below `0.50`. Standard crosses at month `16`, while Synthetic ends at `64.2%`, so its median is `NA` (not yet reached).

=== step === widget
## Explore Survival Milestones by Grease

Toggle between `Raw print` and `Report table` below to read off how the survival gap between Synthetic and Standard grease widens across months 6, 12, 18, and 24.

::widget styled-table {"cols":["Month","Standard","Synthetic","Gap"],"rows":[[6,0.864,0.967,0.102],[12,0.610,0.859,0.249],[18,0.444,0.737,0.294],[24,0.311,0.642,0.331]],"formats":{"Standard":"pct","Synthetic":"pct","Gap":"pct"},"title":"HVAC survival milestones by grease type","note":"Kaplan-Meier survival estimates across 60 rooftop units (n = 30 per grease). Gaps computed from unrounded values."}

=== step === quiz
## Check: Reading Censoring and Medians

Based on the Kaplan-Meier curve anatomy and Standard grease milestones, which statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Ticks mark censored units with no drop, and median is NA whenever survival stays above 0.50 through the end of follow-up.", "no":"Re-check what causes a downward step versus a flat tick, and remember that dropping censored units biases average lifetime downward."}
- A short vertical tick mark shows a right-censored unit leaving without dropping survival.
- A downward drop at month 12 means a unit ended its contract early at month 12.
- When survival stays above 0.50 through month 24, `survfit()` reports `median = NA`.
- Averaging only the failed units gives an unbiased estimate of fleet lifetime.
::hint Downward drops come only from observed failures (status = 1), never from early contract exits.
::hint Remember why Synthetic had a small naive failure mean even though most Synthetic units never failed.

=== step === concept
## Fitting Both Greases in R

Now fit separate Kaplan-Meier curves for `Standard` and `Synthetic` grease in one `survfit()` call by putting `grease` on the right side of the tilde (`~`). Run the block to inspect the medians, 4-month survival table, and live base-R curve plot.

```r
# Fit and plot Kaplan-Meier curves for all 60 rooftop HVAC units
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
fit_hvac <- survfit(Surv(time, status) ~ grease, data = hvac)
print(fit_hvac)
summary(fit_hvac, times = c(0, 4, 8, 12, 16, 20, 24))
plot(fit_hvac, col = c("#b5631a", "#1f7a55"), lwd = 2, xlab = "Months", ylab = "Survival probability")
legend("bottomleft", legend = c("Standard", "Synthetic"), col = c("#b5631a", "#1f7a55"), lwd = 2, bty = "n")
#> Call: survfit(formula = Surv(time, status) ~ grease, data = hvac)
#>
#>                   n events median 0.95LCL 0.95UCL
#> grease=Standard  30     18     16      12      NA
#> grease=Synthetic 30      9     NA      22      NA
#> Call: survfit(formula = Surv(time, status) ~ grease, data = hvac)
#>
#>                 grease=Standard 
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     0     30       0    1.000  0.0000        1.000        1.000
#>     4     29       2    0.933  0.0455        0.848        1.000
#>     8     24       4    0.795  0.0747        0.661        0.956
#>    12     18       5    0.610  0.0925        0.454        0.821
#>    16     13       3    0.488  0.0972        0.331        0.721
#>    20      9       3    0.355  0.0964        0.209        0.605
#>    24      7       1    0.311  0.0940        0.172        0.562
#>
#>                 grease=Synthetic 
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     0     30       0    1.000  0.0000        1.000        1.000
#>     4     30       0    1.000  0.0000        1.000        1.000
#>     8     28       2    0.932  0.0463        0.846        1.000
#>    12     24       2    0.859  0.0655        0.740        0.998
#>    16     20       2    0.781  0.0795        0.640        0.953
#>    20     16       2    0.691  0.0922        0.532        0.898
#>    24     12       1    0.642  0.0980        0.476        0.866
```

In `print(fit_hvac)`, Standard reaches median survival at month `16` (`0.95LCL = 12`), while Synthetic's median is `NA` because its survival stays above `50%`. Both groups show `0.95UCL = NA` because their `upper 95% CI` values at month `24` (`0.562` and `0.866`) never drop to `0.50`.

When you pass `times = c(0, 4, 8, 12, 16, 20, 24)`, `n.event` reports total failures inside each interval (for Standard: `2 + 4 + 5 + 3 + 3 + 1 = 18`).

At month `24`, `64.2%` of Synthetic units remain failure-free compared with only `31.1%` of Standard units, which is why the naive `13.78` versus `11.61` mean hid such a large gap.

=== step === quiz
## Check: Predict the Median on a Boundary Case

Now test the median rule on an unseen pilot of 4 rooftop units. Two units fail at months `3` and `6` (dropping survival to `0.75`, then exactly `0.50`), and the other two are censored at months `9` and `12`. What does `print()` put in the `median` column?

::predict {"correct":1, "gate":true, "code":"toy <- data.frame(time = c(3, 6, 9, 12), status = c(1, 1, 0, 0))\n# Month 3: S = 0.75; month 6: S = 0.50; months 9 and 12 censored\nprint(survfit(Surv(time, status) ~ 1, data = toy))", "ok":"Spot on. Because survival hits exactly 0.50 at month 6, survfit() treats the 50 percent mark as reached and prints median = 6.", "no":"Check whether survfit() requires survival to drop strictly below 0.50 or only reach 0.50 or lower."}
- `6` (month 6 reaches exactly `0.50`)
- `NA` (survival never drops strictly below `0.50`)
- `7.5` (midpoint between month 6 and month 9)
::hint Recall the rule from the 6-unit pilot: median survival is the first failure time where survival reaches 0.50 or lower.
::hint R does not interpolate between a failure at month 6 and a censoring at month 9.

=== step === tryit
## Your Turn: Fit the Fleet Survival Curve

Complete the two `____` blanks below to fit Kaplan-Meier curves by `grease` on `hvac` (using `survfit()` and `Surv()`) and print the summary specifically at months 12 and 24.

```r
# Fit survival curves by grease and print 12- and 24-month survival
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
fit_hvac <- ____
summary(____, times = c(12, 24))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=])[^#\\n]*;[ \\t]*(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=])[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*)?(?:base::)?summary[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?fit_hvac\\b[^#\\n]*;[ \\t]*(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*)?(?:base::)?summary[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?fit_hvac\\b[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?fit_hvac[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t\\r\\n]*fit_hvac[ \\t\\r\\n]*(?:<-|=)[ \\t\\r\\n]*(?:survival::)?survfit[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|fit_hvac[ \\t\\r\\n]*(?:<-|=)[ \\t\\r\\n]*(?:(?:survival::)?survfit[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac[ \\t\\r\\n]*[)]|[(][ \\t\\r\\n]*(?:survival::)?survfit[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:base::)?summary[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?fit_hvac[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:(?:times[ \\t]*=[ \\t]*)?c[ \\t\\r\\n]*[(][ \\t\\r\\n]*12L?[ \\t\\r\\n]*,[ \\t\\r\\n]*24L?[ \\t\\r\\n]*[)](?:[ \\t\\r\\n]*,[ \\t\\r\\n]*censored[ \\t]*=[ \\t]*(?:TRUE|T))?|censored[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:times[ \\t]*=[ \\t]*)?c[ \\t\\r\\n]*[(][ \\t\\r\\n]*12L?[ \\t\\r\\n]*,[ \\t\\r\\n]*24L?[ \\t\\r\\n]*[)])[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:base::)?summary[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?fit_hvac[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:(?:times[ \\t]*=[ \\t]*)?c[ \\t\\r\\n]*[(][ \\t\\r\\n]*12L?[ \\t\\r\\n]*,[ \\t\\r\\n]*24L?[ \\t\\r\\n]*[)](?:[ \\t\\r\\n]*,[ \\t\\r\\n]*censored[ \\t]*=[ \\t]*(?:TRUE|T))?|censored[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:times[ \\t]*=[ \\t]*)?c[ \\t\\r\\n]*[(][ \\t\\r\\n]*12L?[ \\t\\r\\n]*,[ \\t\\r\\n]*24L?[ \\t\\r\\n]*[)])[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Both Kaplan-Meier curves are fitted and evaluated cleanly at months 12 and 24.", "no":"Use survfit(Surv(time, status) ~ grease, data = hvac) for fit_hvac, then pass fit_hvac into summary() with times = c(12, 24)."}
::hint Build the survival outcome with Surv(time, status) and group by grease using ~ grease.
::hint Pass fit_hvac as the first argument to summary(fit_hvac, times = c(12, 24)).
::solution
```r
# Fit survival curves by grease and print 12- and 24-month survival
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
fit_hvac <- survfit(Surv(time, status) ~ grease, data = hvac)
summary(fit_hvac, times = c(12, 24))
```

=== step === concept
## From Two Curves to One Hypothesis Test

Synthetic looks clearly higher than Standard (`64.2%` versus `31.1%` at month 24), yet management wants to know whether a gap that size could still happen by luck with 30 units per group. The **log-rank test** answers that question directly across the entire timeline.

Start with the **null hypothesis**: both greases share the same failure risk at every month. If that were true, any failure at month `t` should split across groups purely in proportion to how many units are still at risk in each group.

Imagine a tiny 8-unit comparison: 4 Standard units and 4 Synthetic units at month 4, when 1 failure happens.

| Group | Units at risk | Share of risk set | Observed (O) | Expected (E) |
| --- | --- | --- | --- | --- |
| Standard | 4 | 4 / 8 = 0.50 | 1 | 0.50 |
| Synthetic | 4 | 4 / 8 = 0.50 | 0 | 0.50 |

At month 4, Standard experienced 1 failure when half of 1 (`0.50`) was expected, giving `O - E = +0.50`. Next, repeat that slice at every failure month and sum the gaps.

=== step === concept
## Summing Observed Minus Expected

Take the full 8-unit example: Standard has outcomes `4*, 6*, 9c, 12*` and Synthetic has `5*, 8c, 12*, 16*` (where `*` means failed and `c` means censored). There are five distinct failure months: `4, 5, 6, 12, 16`.

<img src="www/lesson-diagrams/Kaplan-Meier-Curves-and-the-Log-Rank-Test/logrank-risk-sets.svg" alt="Risk-set breakdown across five failure months for an eight-unit comparison showing Standard and Synthetic units at risk as colored squares, black failure dots, expected counts, and signed observed minus expected bars summing to +0.905" class="lesson-diagram">

Read each row as a snapshot right when failures occur. Expected Standard failures equal `(n_Std / n_Total) times total_failures_at_t`.

| Month | n_Std | n_Syn | Total failures (d) | O_Std | E_Std | O - E |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | 4 | 4 | 1 | 1 | 0.500 | +0.500 |
| 5 | 3 | 4 | 1 | 0 | 0.429 | -0.429 |
| 6 | 3 | 3 | 1 | 1 | 0.500 | +0.500 |
| 12 | 1 | 2 | 2 | 1 | 0.667 | +0.333 |
| 16 | 0 | 1 | 1 | 0 | 0.000 | 0.000 |

Adding exact fractions across all five rows gives `O = 3` and `E = 2.095` (rounded to `2.1` in R), so `O - E = +0.905` (the rounded `E_Std` column sums to `2.096` due to rounding).

That summed `O - E` gap is the engine behind the log-rank test; next we check the rule and let R turn `+0.905` into a chi-squared test.

=== step === quiz
## Check: Fill in the Log-Rank Rule

Complete the rule describing how the log-rank test builds its comparison across event times.

::fill-blank {"gate":true, "prompt":"Under the null hypothesis, expected failures at each event time depend on each group's share of units ___. The log-rank test then sums ___ minus ___ across every event time.", "blanks":["at risk","observed","expected"], "bank":["at risk","observed","expected","censored","median"], "ok":"Exactly right. Each risk set sets the expected count, and summing observed minus expected accumulates evidence across the whole curve.", "no":"Look at the 8-unit table: expected counts come from the group share still at risk, and each row contributes O minus E."}
::hint Expected failures are computed from how many units are still monitored and failure-free at month t.
::hint In the diagram, the right-hand bars plot O minus E at each failure month.

=== step === concept
## Checking Our Hand Math in R

Run `survdiff()` on the exact 8-unit example from the table. Note that `survdiff()` uses the same `Surv(time, status) ~ group` formula as `survfit()`.

```r
# Verify the 8-unit log-rank hand calculation with survdiff()
library(survival)
pilot8 <- data.frame(
  time = c(4, 6, 9, 12, 5, 8, 12, 16),
  status = c(1, 1, 0, 1, 1, 0, 1, 1),
  grease = factor(rep(c("Standard", "Synthetic"), each = 4), levels = c("Standard", "Synthetic"))
)
survdiff(Surv(time, status) ~ grease, data = pilot8)
#> Call:
#> survdiff(formula = Surv(time, status) ~ grease, data = pilot8)
#>
#>                  N Observed Expected (O-E)^2/E (O-E)^2/V
#> grease=Standard  4        3      2.1     0.391     0.846
#> grease=Synthetic 4        3      3.9     0.210     0.846
#>
#>  Chisq= 0.8  on 1 degrees of freedom, p= 0.4
```

`Observed = 3` and `Expected = 2.1` match your hand sum (`3` and `2.095`). To turn that `+0.905` gap into a `1`-degree-of-freedom chi-squared test, R squares `O - E` and divides by `V`, the combined risk-set variance across all failure months.

Here `(O - E)^2 / V = 0.846` gives `p = 0.4`, far from convincing evidence with only 8 units. Notice that `Chisq` uses `(O - E)^2 / V` rather than the simpler `(O - E)^2 / E` reference column printed beside it, because both groups share the same pool of failures each month.

=== step === concept
## Testing the Full 60-Unit HVAC Fleet

Now run `survdiff()` on all 60 rooftop units to answer the contractor's purchasing decision. The last line extracts the unrounded p-value from the chi-squared distribution with `df = 1`.

```r
# Run the log-rank test on the 60-unit HVAC fleet
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
lr_hvac <- survdiff(Surv(time, status) ~ grease, data = hvac)
print(lr_hvac)
round(pchisq(lr_hvac$chisq, df = 1, lower.tail = FALSE), 4)
#> Call:
#> survdiff(formula = Surv(time, status) ~ grease, data = hvac)
#>
#>                   N Observed Expected (O-E)^2/E (O-E)^2/V
#> grease=Standard  30       18     11.5      3.73      6.71
#> grease=Synthetic 30        9     15.5      2.75      6.71
#>
#>  Chisq= 6.7  on 1 degrees of freedom, p= 0.01 
#> [1] 0.0096
```

Look at those gaps: Standard suffered `18` bearing failures when only `11.5` were expected under equal risk, while Synthetic suffered only `9` when `15.5` were expected. That gives `Chisq = 6.7` on `1` degree of freedom (`p = 0.0096`, displayed as `p = 0.01`), strong evidence that Synthetic beats Standard across the 24-month window.

=== step === quiz
## Check: Match Each Output Column

Pair each column from `survfit()` and `survdiff()` output with what it measures.

::match {"gate":true, "prompt":"Link each output term to its plain-English meaning:", "pairs":[["`n.risk`","Units still monitored and failure-free at time t"],["`Observed`","Actual failures counted in that group"],["`Expected`","Failures predicted under equal risk in every risk set"],["`Chisq`","Squared total gap between O and E scaled by variance"]],"ok":"All four matched cleanly. Notice how Expected and Observed share the exact same risk-set sequence as n.risk.","no":"Re-check which columns come from the Kaplan-Meier summary versus the log-rank hypothesis test."}
::hint `n.risk` appears in `summary(fit_hvac)`, while `Observed`, `Expected`, and `Chisq` appear in `survdiff()`.
::hint `Expected` is what the null hypothesis predicts if both greases failed at the same rate.

=== step === tryit
## Your Turn: Run the Log-Rank Test

Use `survdiff()` to compare bearing failure curves by `grease` on the 60-unit `hvac` data frame, assign the result to `lr_test`, and print `lr_test`.

```r
# Run the log-rank test comparing Standard and Synthetic grease
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
lr_test <- ____
print(lr_test)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=])[^#\\n]*;[ \\t]*(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=])[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*)?lr_test\\b|lr_test\\b)[^#\\n]*;[ \\t]*(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*)?lr_test\\b|lr_test\\b)[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t]*)?lr_test[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:[(][ \\t\\r\\n]*lr_test[ \\t\\r\\n]*(?:<-|=)[ \\t\\r\\n]*(?:survival::)?survdiff[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*rho[ \\t]*=[ \\t]*0(?:\\.0*)?L?)?[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|lr_test[ \\t\\r\\n]*(?:<-|=)[ \\t\\r\\n]*(?:(?:survival::)?survdiff[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*rho[ \\t]*=[ \\t]*0(?:\\.0*)?L?)?[ \\t\\r\\n]*[)]|[(][ \\t\\r\\n]*(?:survival::)?survdiff[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*rho[ \\t]*=[ \\t]*0(?:\\.0*)?L?)?[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)[(][ \\t\\r\\n]*lr_test[ \\t\\r\\n]*(?:<-|=)[ \\t\\r\\n]*(?:survival::)?survdiff[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:time[ \\t]*=[ \\t]*)?time[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:event[ \\t]*=[ \\t]*)?status[ \\t\\r\\n]*[)][ \\t\\r\\n]*~[ \\t\\r\\n]*grease[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:data[ \\t]*=[ \\t]*)?hvac(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*rho[ \\t]*=[ \\t]*0(?:\\.0*)?L?)?[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;[ \\t]*|[ \\t]*)(?:(?:base::)?print[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*)?lr_test(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*digits[ \\t]*=[ \\t]*[1-9][0-9]*L?)?[ \\t\\r\\n]*[)]|lr_test)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Well done. You ran the log-rank test and stored the result in lr_test.", "no":"Use survdiff(Surv(time, status) ~ grease, data = hvac) and assign it to lr_test before print(lr_test)."}
::hint `survdiff()` takes the exact same formula and `data = hvac` argument as `survfit()`.
::hint Replace `____` with `survdiff(Surv(time, status) ~ grease, data = hvac)`.
::solution
```r
# Run the log-rank test comparing Standard and Synthetic grease
library(survival)
std_t <- c(2, 4, 4, 5, 6, 7, 8, 8, 9, 10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 24, 24, 24, 24, 24, 24)
std_s <- c(1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0)
syn_t <- c(5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24)
syn_s <- c(1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
hvac <- data.frame(
  time = c(std_t, syn_t),
  status = c(std_s, syn_s),
  grease = factor(rep(c("Standard", "Synthetic"), each = 30), levels = c("Standard", "Synthetic"))
)
lr_test <- survdiff(Surv(time, status) ~ grease, data = hvac)
print(lr_test)
```

=== step === concept
## When Crossing Curves Fool Log-Rank

Never trust a large log-rank p-value without looking at the Kaplan-Meier plot first. Because the test adds signed `O - E` across all months, early excess failures hurting one group can cancel late excess failures hurting the other.

Suppose you test 24 replacement bearings from two suppliers: Batch A suffers early defects (months 2 to 7) before stabilizing, while Batch B holds up perfectly early then wears out rapidly (months 10 to 18). Run the block to print both the summary and live crossing plot.

```r
# Demonstrate crossing survival curves fooling the log-rank test
library(survival)
cross <- data.frame(
  time = c(2, 3, 4, 5, 6, 7, 15, 18, 21, 23, 24, 24, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 24, 24),
  status = c(1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0),
  batch = factor(rep(c("Batch A", "Batch B"), each = 12))
)
fit_cross <- survfit(Surv(time, status) ~ batch, data = cross)
summary(fit_cross, times = c(0, 6, 12, 18, 24))
survdiff(Surv(time, status) ~ batch, data = cross)
plot(fit_cross, col = c("#b5631a", "#1f7a55"), lwd = 2,
     xlab = "Months", ylab = "Survival probability")
legend("bottomleft", legend = c("Batch A", "Batch B"),
       col = c("#b5631a", "#1f7a55"), lwd = 2, bty = "n")
#> Call: survfit(formula = Surv(time, status) ~ batch, data = cross)
#>
#>                 batch=Batch A 
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     0     12       0    1.000   0.000        1.000        1.000
#>     6      8       5    0.583   0.142        0.362        0.941
#>    12      6       1    0.500   0.144        0.284        0.880
#>    18      5       0    0.500   0.144        0.284        0.880
#>    24      2       0    0.500   0.144        0.284        0.880
#>
#>                 batch=Batch B 
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     0     12       0     1.00   0.000       1.0000        1.000
#>     6     12       0     1.00   0.000       1.0000        1.000
#>    12     10       3     0.75   0.125       0.5410        1.000
#>    18      4       6     0.25   0.125       0.0938        0.666
#>    24      2       0     0.25   0.125       0.0938        0.666
#>
#> Call:
#> survdiff(formula = Surv(time, status) ~ batch, data = cross)
#>
#>                N Observed Expected (O-E)^2/E (O-E)^2/V
#> batch=Batch A 12        6     6.49    0.0372    0.0665
#> batch=Batch B 12        9     8.51    0.0284    0.0665
#>
#>  Chisq= 0.1  on 1 degrees of freedom, p= 0.8
```

The curves behave completely differently (`58.3%` versus `100%` at month `6`, then `50.0%` versus `25.0%` at month `24`), yet `survdiff()` produces a tiny `Chisq = 0.1` and a huge `p = 0.8`.

=== step === concept
## Watching Early and Late Gaps Cancel

Run a quick loop to compute Batch A's `O - E` at every failure month, then sum the early window (months 1 to 9) against the late window (months 10 to 24).

```r
# Split Batch A's observed minus expected gaps into early vs late windows
cross <- data.frame(
  time = c(2, 3, 4, 5, 6, 7, 15, 18, 21, 23, 24, 24, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 24, 24),
  status = c(1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0),
  batch = factor(rep(c("Batch A", "Batch B"), each = 12))
)
ev_t <- sort(unique(cross$time[cross$status == 1]))
oe_a <- numeric(length(ev_t))
for (i in seq_along(ev_t)) {
  t <- ev_t[i]
  n_a <- sum(cross$batch == "Batch A" & cross$time >= t)
  n_tot <- sum(cross$time >= t)
  d_a <- sum(cross$batch == "Batch A" & cross$time == t & cross$status == 1)
  d_tot <- sum(cross$time == t & cross$status == 1)
  oe_a[i] <- d_a - d_tot * (n_a / n_tot)
}
round(c(early = sum(oe_a[ev_t <= 9]), late = sum(oe_a[ev_t >= 10]), total = sum(oe_a)), 2)
#> early  late total 
#>  3.37 -3.86 -0.49
```

In this loop, `sum()` on a `TRUE`/`FALSE` condition counts how many units meet it, while `numeric(length(ev_t))` pre-allocates one slot per failure month and `seq_along(ev_t)` loops over those positions. Then `oe_a[ev_t <= 9]` and `oe_a[ev_t >= 10]` select the early and late months to sum.

| Window | Batch A (O - E) | Effect on total sum |
| --- | --- | --- |
| Early (months 1 to 9) | +3.37 | Worse than expected early |
| Late (months 10 to 24) | -3.86 | Better than expected late |
| Full 24-month total | -0.49 | Opposite signs cancel out |

Because early `+3.37` and late `-3.86` nearly erase each other, log-rank has very little power when two survival curves cross.

=== step === quiz
## Check: Interpreting a Large Log-Rank p-Value

A colleague runs `survdiff()` on two replacement bearing suppliers for your rooftop units and gets `p = 0.8` without making a chart. What is the right move before signing the cheaper contract?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Always inspect the Kaplan-Meier curves first: crossing curves can hide huge early versus late differences behind a large p-value.", "no":"A large log-rank p-value does not prove two curves match if early and late gaps cancel, and dropping censored units breaks the comparison."}
- Sign the cheaper supplier immediately because `p = 0.8` proves both failure patterns are identical.
- Plot both Kaplan-Meier curves first to check whether they cross and cancel early versus late differences.
- Drop every right-censored unit and run a two-sample t-test on the remaining failure months.
::hint Remember what happened to Batch A's +3.37 early gap and -3.86 late gap when summed together.
::hint Never drop right-censored records to simplify a group comparison.

=== step === concept
## Answering the Contractor Question

Putting all three tools side by side gives management a clear recommendation on the 60-unit HVAC fleet instead of the junior dispatcher's misleading failure-only mean.

| Tool | What it answers | HVAC fleet result |
| --- | --- | --- |
| `survfit()` + plot | Survival curve with censoring kept | `64.2%` vs `31.1%` still running at month 24 |
| Median survival | Month where curve crosses `0.50` | Standard: `16 mo`, Synthetic: `NA` |
| `survdiff()` | Whether whole curves differ beyond luck | `Chisq = 6.7`, `p = 0.0096` (curves never cross) |

Your curves never cross, 24-month survival more than doubles with Synthetic grease, and the log-rank test gives strong evidence against equal risk. Note that both tools compare unadjusted groups: when you also need to control for unit age, roof heat, or run hours simultaneously, multivariable survival models take over from curve comparisons.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R survival package reference manual (CRAN)](https://cran.r-project.org/web/packages/survival/survival.pdf)
- [A Package for Survival Analysis in R (Therneau vignette)](https://cran.r-project.org/web/packages/survival/vignettes/survival.pdf)
- [Kaplan and Meier (1958), Nonparametric Estimation from Incomplete Observations](https://www.tandfonline.com/doi/abs/10.1080/01621459.1958.10501452)
- [UCLA OARC: Survival Analysis with R](https://stats.oarc.ucla.edu/r/seminars/survival-analysis-with-r/)

=== step === complete
## You Can Now Compare Survival Curves

You computed a Kaplan-Meier survival curve by hand from a risk-set table, keeping right-censored units in the pool of units still at risk until they leave, and verified the exact values, medians, and the `median = NA` rule when survival stays above `0.50`.

You also traced how the log-rank test sums observed minus expected failures across every event time, ran `survdiff()` on the full 60-unit HVAC dataset, and caught why crossing curves can weaken a log-rank p-value.
