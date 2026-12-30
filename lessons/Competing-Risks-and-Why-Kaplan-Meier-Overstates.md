---
title: "Survival and Event History Analysis Lesson 7: Competing Risks and Frailty Models"
description: "Why treating a competing event as censoring makes Kaplan-Meier overstate risk, how to fit Aalen-Johansen CIF, cause-specific Cox, Fine-Gray, and shared-frailty models in survival."
post_type: "LESSON"
curriculum_id: "4.140.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "7"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "Parametric-Survival-Models-and-When-to-Prefer-Them"
course_next: ""
target_minutes: "12"
catalog_blurb: "Estimate honest competing event risk and handle shared group hazards."
---

=== step === cover
## Competing Risks and Frailty Models
<img src="www/lesson-scenes/Competing-Risks-and-Why-Kaplan-Meier-Overstates.webp" alt="A single urban street tree in a sidewalk grate leaning under storm wind gusts on its green left side while shedding amber blighted leaves with a blank forestry tag on its right side" class="lesson-scene-img">

A city forestry team follows 420 street trees for 10 years to track how many topple in storms and how many are cut down for fungal blight.

An analyst fits two separate Kaplan-Meier curves and adds their 10-year risks. The total reaches 143.8% of the trees lost, even though 52 trees never fell to either cause.

Why did two standard Kaplan-Meier curves claim more than 100% of the trees were gone?

=== step === concept
## Two Ways Out, One First Exit

A street tree leaves the sidewalk in three different ways during a 10-year study, and they do not mean the same thing.

| Tree | What happened | Can it still topple in a storm later? | Role in a storm analysis |
|---|---|---|---|
| Tree 1 | Survey boundary shifted at Year 3.3, tracking stopped | Yes, just unobserved | Ordinary censoring |
| Tree 2 | Toppled during a windstorm at Year 1.9 | Already happened | Event of interest |
| Tree 3 | Removed for fungal blight at Year 0.9 | No, the tree is gone | **Competing risk** |

A **competing risk** is a second, mutually exclusive event that permanently prevents the event you are studying from ever happening.

Standard Kaplan-Meier was built for Tree 1, not Tree 3. It assumes every censored observation still has the same chance of experiencing the event later as those left standing.

=== step === concept
## Count Six Trees by Hand

Watch what happens with just 6 trees tracked through Year 5, where zero trees are lost to follow-up:

| Year | What happened | Trees still standing before year |
|---|---|---|
| Year 1 | 1 tree removed for blight | 6 |
| Year 2 | 2 trees toppled by storms | 5 |
| Year 3 | 1 tree removed for blight | 3 |
| Year 4 | 1 tree toppled by a storm | 2 |
| Year 5 | 1 tree still standing at study end | 1 |

By the end of Year 4, the true shares are obvious: 3 of 6 trees (**50.0%**) toppled in storms, 2 of 6 (**33.3%**) left due to blight, and 1 of 6 (**16.7%**) is still standing. They add up to **100.0%**.

Now pretend blight is ordinary censoring and run Kaplan-Meier for storms:

- Year 2: 2 of 5 standing trees topple, so survival drops to `3/5 = 0.600`.
- Year 4: 1 of 2 standing trees topples, so survival drops to `0.600 * (1/2) = 0.300`.
- Estimated storm risk is `1 - 0.300 = 70.0%`, far above the real **50.0%**.

Do the mirror image for blight, pretending storms are ordinary censoring:

- Year 1: 5 of 6 survive blight (`5/6 = 0.833`).
- Year 3: 2 of the remaining 3 survive blight, so survival drops to `(5/6) * (2/3) = 5/9 = 55.6%`.
- Estimated blight risk is `1 - 0.556 = 44.4%`, far above the real **33.3%**.

Add those two naive risks together: `70.0% + 44.4% = 114.4%`, even with 1 tree still standing!

=== step === concept
## Verify the Six-Tree Sum in R

Put those same 6 trees into a tiny data frame and check both naive Kaplan-Meier fits in `survival`:

```r
# Verify the 6-tree naive Kaplan-Meier sum in R
library(survival)
mini <- data.frame(
  tree = 1:6,
  year = c(1, 2, 2, 3, 4, 5),
  # put "standing" first (we use that order shortly)
  outcome = factor(c("blight", "storm", "storm", "blight", "storm", "standing"),
                   levels = c("standing", "storm", "blight"))
)
# outcome == "storm" treats storm as the event and blight as censored
km_ms <- survfit(Surv(year, outcome == "storm") ~ 1, data = mini)
km_mb <- survfit(Surv(year, outcome == "blight") ~ 1, data = mini)
storm_km  <- 100 * (1 - summary(km_ms, times = 4)$surv)
blight_km <- 100 * (1 - summary(km_mb, times = 4)$surv)
round(c(storm_km = storm_km, blight_km = blight_km, sum_km = storm_km + blight_km), 1)
#>  storm_km blight_km    sum_km
#>      70.0      44.4     114.4
```

R matches the hand math exactly: **70.0%** storm risk plus **44.4%** blight risk totals **114.4%**. Both numbers overstate reality because Kaplan-Meier shrinks the denominator when a competing event occurs, silently reassigning removed trees' risk onto the trees still standing.

=== step === quiz
## Spot the Competing Event

You are tracking street trees for **storm topple** over 10 years. Which outcomes are competing risks rather than ordinary censoring?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Both blight removal and rotting-trunk removal take the tree off the street for good, so a storm can never topple it later.", "no":"Ask one test question: after this row stops, could that same tree still be toppled by a storm? If not, it is a competing risk."}
- The tree is cut down because of fungal blight
- Follow-up ends at Year 10 while the tree is still standing
- Forestry removes the tree due to severe trunk rot
- The city stops surveying that block after a boundary change
::hint Ordinary censoring only hides a tree from view; a competing event ends the chance of a storm topple permanently.
::hint Two of these four outcomes leave a tree physically unable to fall in a future storm.

=== step === concept
## Watch the Overstatement Grow in R

Now scale that same mistake up to our 420 street trees across 12 city corridors, tracked for 10 years. Half of the trees have protective blight collars (we will use those collars and corridors shortly).

Run two naive Kaplan-Meier fits, one treating blight as censored and one treating storm as censored, and add their estimated risks at Years 2, 4, 6, 8, and 10:

```r
# Simulate 420 street trees and sum naive 1 - KM risks over 10 years
# Setup: build the 420-tree cohort (z = hidden corridor risk used later; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fit two naive Kaplan-Meier curves and sum their risks
yrs <- c(2, 4, 6, 8, 10)
s_risk <- round(100 * (1 - summary(survfit(Surv(time, outcome == "storm") ~ 1, street_trees), times = yrs)$surv), 1)
b_risk <- round(100 * (1 - summary(survfit(Surv(time, outcome == "blight") ~ 1, street_trees), times = yrs)$surv), 1)
list(km = data.frame(year = yrs, km_storm = s_risk, km_blight = b_risk, km_sum = s_risk + b_risk), never_fell = sum(street_trees$outcome == "standing"))
#> $km
#>   year km_storm km_blight km_sum
#> 1    2     23.9      25.5   49.4
#> 2    4     39.1      42.7   81.8
#> 3    6     55.7      52.1  107.8
#> 4    8     65.5      64.9  130.4
#> 5   10     72.5      71.3  143.8
#>
#> $never_fell
#> [1] 52
```

By Year 6, `km_sum` has already burst past 100% (`107.8%`). By Year 10, it claims **143.8%** of the trees were lost, even though 52 trees never fell to either cause (25 were censored early and 27 stood through Year 10).

Notice it does not cross 100% yet (49.4% at Year 2, 81.8% at Year 4), then wildly balloons as competing events pile up.

=== step === widget
## Explore When 1 - KM Crosses 100%

Toggle between `bar` and `line` to see the naive `1 - KM` sum climb from Year 2 to Year 10 across our 420 street trees. Press Run inside the chart to redraw it in R with the dashed 100% limit line.

::widget chart-plotter {"data":[{"x":"Yr 2","y":49.4},{"x":"Yr 4","y":81.8},{"x":"Yr 6","y":107.8},{"x":"Yr 8","y":130.4},{"x":"Yr 10","y":143.8}],"geoms":["bar","line"],"x":"year","y":"naive_sum_pct","code":{"bar":"ggplot(df, aes(factor(year, levels = year), naive_sum_pct)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 100, linetype = \"dashed\", color = \"#c2410c\") +\n  labs(x = \"Follow-up year\", y = \"Sum of 1 - KM risks (%)\")","line":"ggplot(df, aes(factor(year, levels = year), naive_sum_pct, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  geom_hline(yintercept = 100, linetype = \"dashed\", color = \"#c2410c\") +\n  labs(x = \"Follow-up year\", y = \"Sum of 1 - KM risks (%)\")"}}

Notice the gap past 100% widens every two years as more blight removals leave the storm denominator (and vice versa).

=== step === quiz
## Predict the Naive Storm Risk

Suppose a new 6-tree block has 4 blight removals in Year 1, 1 storm topple in Year 2, and 1 tree still standing in Year 3. What will naive `1 - KM` for storm risk report at Year 2?

::predict {"correct":3, "gate":true, "code":"1 - summary(survfit(Surv(year, outcome == \"storm\") ~ 1), times = 2)$surv", "ok":"Spot on. The 4 early blight trees vanish from the denominator, so Kaplan-Meier sees 1 storm out of only 2 remaining trees and reports 50% instead of the true 1 in 6 (16.7%).", "no":"Count who is still left when the single storm hits in Year 2. Naive Kaplan-Meier drops the 4 blight trees from the denominator."}
- 16.7% (1 divided by 6 trees)
- 33.3% (2 divided by 6 trees)
- 50.0% (1 divided by the 2 trees still standing)
::hint Only 1 tree actually toppled in a storm, so the true storm share is 1/6 = 16.7%.
::hint Treating the 4 Year 1 blight removals as censored leaves just 2 trees at risk when Year 2 arrives.

=== step === concept
## Sharing the Risk Honestly: Cumulative Incidence

To keep total risk honest, stop modeling storm and blight separately. At every moment, a tree is in one of three states: **still standing**, **storm topple**, or **blight removal**.

The **cumulative incidence function (CIF)** tracks the real probability of one event by time *t*, accounting for competing events that can remove a tree first.

Watch it work on our original 6-tree block (Yr 1: 1 blight, Yr 2: 2 storms, Yr 3: 1 blight, Yr 4: 1 storm, Yr 5: 1 standing):

- Year 2 storm jump: `(5/6) * (2/5) = 2/6 = 33.3%` (5 of 6 stayed event-free past Year 1, and 2 of those 5 toppled).
- Year 4 storm jump: `(2/6) * (1/2) = 1/6 = 16.7%` (2 of 6 stayed event-free past Year 3, and 1 of those 2 toppled).

Add those jumps together: `33.3% + 16.7% = 50.0%`, matching the exact true share!

In `survival`, the **Aalen-Johansen estimator** follows that exact rule: at each event time, multiply the probability of still being event-free (neither storm nor blight yet) by the share of standing trees experiencing that specific event, and add those increments together over time.

<img src="www/lesson-diagrams/Competing-Risks-and-Why-Kaplan-Meier-Overstates/km-vs-cif.svg" alt="Two-panel comparison: naive 1 minus Kaplan-Meier bars reach 72.5 percent storm, 71.3 percent blight, and 143.8 percent total past a dashed 100 percent ceiling, while honest Aalen-Johansen stacked bands sum cleanly to 100 percent across Years 0 to 10 ending at 46.2 percent storm, 45.9 percent blight, and 7.9 percent standing" class="lesson-diagram">

Look at the Year 10 edge on the right panel: **46.2%** storm + **45.9%** blight + **7.9%** standing = **100.0%** (computed on the next slide). No tree is ever double-counted.

=== step === concept
## Fit Aalen-Johansen in One Line of survival

You need zero extra packages beyond `survival`. The only change from a Kaplan-Meier call is passing a **factor** outcome to `Surv(time, outcome)` whose **first level** is the censored state (`"standing"`).

```r
# Fit honest Aalen-Johansen cumulative incidence across all 420 trees
# Setup: build the 420-tree cohort (z = hidden corridor risk used later; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fit Aalen-Johansen CIF at Years 2, 4, 6, 8, and 10
yrs <- c(2, 4, 6, 8, 10)
aj_all <- survfit(Surv(time, outcome) ~ 1, data = street_trees)
structure(round(100 * summary(aj_all, times = yrs)$pstate, 1), dimnames = list(paste0("yr", yrs), aj_all$states))
#>      (s0) storm blight
#> yr2  56.7  20.9   22.4
#> yr4  34.9  31.0   34.2
#> yr6  21.2  39.6   39.1
#> yr8  12.1  43.9   44.0
#> yr10  7.9  46.2   45.9
```

In `$pstate`, the `(s0)` column stands for the initial state (trees still standing with no event yet). Every row sums to 100% (rounding to one decimal puts Year 4 at `100.1%` and Year 6 at `99.9%`).

Year 10's `(s0) = 7.9%` (about 33 of 420 trees) reconciles with the 52 trees that never fell: 27 actually stood through Year 10, while of the 25 censored early, only about 6 are projected to still be standing by Year 10. By Year 10, honest storm risk is **46.2%**, not the **72.5%** that naive `1 - KM` claimed!

=== step === quiz
## Estimate the Honest Storm Risk

For our 420 street trees at Year 10, honest blight CIF is **45.9%** and **7.9%** of trees are still standing. Naive `1 - KM` claimed **72.5%** toppled in storms. Drag the slider to the honest 10-year storm CIF.

::slider-guess {"gate":true, "min":20, "max":80, "step":0.5, "start":60, "answer":46.2, "tol":2.5, "label":"Honest 10-year storm CIF (%)", "unit":"%", "ok":"Exact logic! Because all three mutually exclusive states sum to 100%, 100 - 45.9 - 7.9 = 46.2%.", "no":"Remember the conservation rule for Aalen-Johansen: standing + storm + blight must add up to 100%."}
::hint Subtract blight (45.9%) and still standing (7.9%) from 100%.
::hint The honest answer is much lower than the naive 72.5% Kaplan-Meier claim.

=== step === tryit
## Try It: Compute Cumulative Incidence by Collar

Now split the Aalen-Johansen cumulative incidence curve by `collar` (`0` = no collar, `1` = protective blight collar) and print the Year 10 state probabilities.

Fill the two `____` blanks so `survfit()` uses the factor `outcome` and groups by `collar`.

```r
# Fit Aalen-Johansen cumulative incidence split by collar
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z); t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fill the two blanks: pass the factor outcome and group by collar
aj_collar <- survfit(Surv(time, ____) ~ ____, data = street_trees)
round(100 * summary(aj_collar, times = 10)$pstate, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(aj_collar)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*aj_collar[ \\t]*(?:<-|=)(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:survival::)?survfit\\s*[(](?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*(?:factor\\s*[(]\\s*(?:street_trees\\$)?collar\\s*[)]|(?:street_trees\\$)?collar)\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:data\\s*=\\s*)?street_trees|data\\s*=\\s*street_trees\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*(?:factor\\s*[(]\\s*(?:street_trees\\$)?collar\\s*[)]|(?:street_trees\\$)?collar))(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*(?:100\\s*\\*\\s*summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate\\s*\\*\\s*100|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate)(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:100\\s*\\*\\s*summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate\\s*\\*\\s*100|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate))\\s*[)]|(?:(?:base::)?round\\s*[(]\\s*(?:100\\s*\\*\\s*summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate\\s*\\*\\s*100|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate)(?:\\s*,\\s*(?:digits\\s*=\\s*)?[0-9]+)?\\s*[)]|(?:100\\s*\\*\\s*summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate\\s*\\*\\s*100|summary\\s*[(]\\s*aj_collar\\s*,\\s*times\\s*=\\s*10\\s*[)]\\$pstate)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean fit! Compare Row 1 (no collar) and Row 2 (collar) closely on the next slide.", "no":"Pass the factor column outcome inside Surv() and group by collar after the tilde."}
::hint Use the factor column `outcome` (not `outcome == "storm"` or `ev`) as the second argument of `Surv()`.
::hint Replace the `____` after `~` with the grouping column `collar`, and keep the `round(100 * summary(...)$pstate, 1)` line.
::solution
```r
# Fit Aalen-Johansen cumulative incidence split by collar
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z); t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fill the two blanks: pass the factor outcome and group by collar
aj_collar <- survfit(Surv(time, outcome) ~ collar, data = street_trees)
round(100 * summary(aj_collar, times = 10)$pstate, 1)
#>      (s0) storm blight
#> [1,]  1.6  33.9   64.5
#> [2,] 14.1  58.4   27.5
```

=== step === concept
## Wait: Why Did Storm Loss Rise With Collars?

Read the two rows you just produced (Row 1 is `collar = 0`, Row 2 is `collar = 1`):

| Group | Still standing `(s0)` | Storm topple | Blight removal | Row total |
|---|---|---|---|---|
| No collar (`collar = 0`) | 1.6% | 33.9% | 64.5% | 100.0% |
| With collar (`collar = 1`) | 14.1% | **58.4%** | 27.5% | 100.0% |

The blight collar clearly worked against blight: blight losses dropped from **64.5%** down to **27.5%**, and nearly nine times as many trees stayed standing (**14.1%** vs **1.6%**).

Yet storm losses *jumped* from **33.9%** to **58.4%**! Did a plastic root collar somehow make trees weaker against wind? No. Because the collar saved trees from being cut down for blight early on, far more collared trees remained standing on the street when storms arrived.

<img src="www/lesson-diagrams/Competing-Risks-and-Why-Kaplan-Meier-Overstates/collar-survival-exposure.webp" alt="A healthy emerald street tree wearing an amber protective collar band bends in wind gusts beside a low cut tree stump with fallen amber leaves" data-caption="Saving a tree from blight removal leaves it standing upright when storms arrive, explaining why collared trees face more storm topples." class="lesson-intuition-img">

That split creates **two completely different regression questions** in competing risks.

=== step === concept
## Question 1: Cause-Specific Cox (Rate Among Standing Trees)

First question: **among trees still standing right now**, does a collar directly change the instantaneous rate of toppling in a storm or developing blight?

To answer that rate question, you *do* treat the competing event as censored inside `coxph()`. That estimates the **cause-specific hazard ratio**, which compares the direct instantaneous event rate between groups among trees still event-free.

```r
# Fit cause-specific Cox models for storm and blight
# Setup: build the 420-tree cohort (z = hidden corridor risk used later; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fit one cause-specific Cox model per event and stack the results
cs_storm  <- coxph(Surv(time, outcome == "storm") ~ collar, data = street_trees)
cs_blight <- coxph(Surv(time, outcome == "blight") ~ collar, data = street_trees)
cs_row <- function(m) setNames(c(summary(m)$conf.int[c(1, 3, 4)], summary(m)$coefficients[1, 5]), c("HR", "lo95", "hi95", "p"))
signif(rbind(storm = cs_row(cs_storm), blight = cs_row(cs_blight)), 3)
#>           HR  lo95  hi95        p
#> storm  0.952 0.699 1.290 7.52e-01
#> blight 0.221 0.159 0.307 1.65e-19
```

Look how cleanly those numbers match the story:

- **Storm cause-specific HR = 0.95** (95% CI: 0.70 to 1.29, `p = 0.752`): collars have no real direct effect on wind resistance.
- **Blight cause-specific HR = 0.22** (95% CI: 0.16 to 0.31, `p = 1.65e-19`): collars slash the blight removal rate by 78%.

Why does censoring blight work here when `1 - KM` broke earlier? At any single instant *t*, only trees still standing can topple in a storm, so censoring blight leaves the exact right instantaneous risk set for comparing rates in `coxph()`.

Passing that same `Surv()` call into `survfit()` for `1 - KM` breaks because it accumulates those rates over time as if blighted trees could still topple later.

=== step === quiz
## Pin Down What Each Method Estimates

Fill in the two blanks to separate cumulative risk from instantaneous cause-specific rates.

::fill-blank {"gate":true, "prompt":"Passing a factor outcome to survfit() estimates ___ without exceeding 100%, while censoring competing events inside coxph() estimates the ___ hazard ratio.", "blanks":["cumulative incidence","cause-specific"], "bank":["cumulative incidence","cause-specific","ordinary censoring","naive Kaplan-Meier"], "ok":"Exactly right. Factor survfit() delivers honest cumulative incidence, and standard Cox censoring competing events estimates the cause-specific rate ratio.", "no":"Match each function call to what it computes: factor survfit() tracks total probability, and coxph() on standing trees tracks the instantaneous rate."}
::hint The first blank is the probability of experiencing an event by time t while respecting competing events.
::hint The second blank names the hazard ratio for trees still standing right now.

=== step === concept
## Question 2: Who Stays in the Risk Set?

Now ask the second question: **by Year 10, are collared trees more likely to end up lost to a storm?** We already saw the answer in the Aalen-Johansen table: **58.4%** vs **33.9%**.

To model that cumulative probability directly, we need a model whose risk set does not pretend blighted trees vanished into thin air. Look at the very first three trees in `street_trees`: Tree 1 (survey ended at Year 3.33, unobserved), Tree 2 (storm at Year 1.92), and Tree 3 (blight at Year 0.93).

<img src="www/lesson-diagrams/Competing-Risks-and-Why-Kaplan-Meier-Overstates/risk-set-comparison.svg" alt="Timeline comparing Trees 1, 2, and 3 in a storm model: in cause-specific Cox, Tree 3 leaves the risk set at Year 0.93 after blight; in Fine-Gray subdistribution hazard, Tree 3 stays in the storm risk set across 21 weighted intervals to Year 10 with weights shrinking from 1.00 to 0.82" class="lesson-diagram">

That bottom row defines the **subdistribution hazard** (the **Fine-Gray** model).

Because Tree 3 already exited via blight, it can never topple in a storm, so keeping it in the denominator counts it as a tree that permanently avoided a storm, just like the 6-tree block where all 6 stayed in the denominator (trimming its weight slightly at each censoring time as other trees leave the survey).

=== step === concept
## Build Weighted Intervals With finegray()

The `survival` package builds those weighted start-stop intervals for you in one call to `finegray()`. The `~ .` formula carries all other columns through unchanged, and `etype` names the **event of interest** (`"storm"`).

```r
# Expand data into weighted start-stop rows with finegray()
# Setup: build the 420-tree cohort (z = hidden corridor risk used later; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Expand for storm as the event of interest and inspect Tree 3
fg_storm <- finegray(Surv(time, outcome) ~ ., data = street_trees, etype = "storm")
c(rows_in = nrow(street_trees), rows_out = nrow(fg_storm))
t3 <- fg_storm[fg_storm$id == 3, c("id", "fgstart", "fgstop", "fgstatus", "fgwt")]
rbind(head(t3, 2), tail(t3, 2))
#>  rows_in rows_out
#>      420     2926
#>    id fgstart fgstop fgstatus      fgwt
#> 3   3    0.00   1.05        0 1.0000000
#> 4   3    1.05   1.26        0 0.9966667
#> 22  3    8.81   9.46        0 0.8498721
#> 23  3    9.46  10.00        0 0.8233136
```

`street_trees` grew from **420** rows to **2,926** start-stop rows. Tree 3's row names (`3` through `23`) span 21 rows reaching Year 10. Here is what each new column stores:

- `fgstart` and `fgstop`: the start and end time of each interval.
- `fgstatus`: whether a storm toppled that tree at `fgstop` (`0` = no storm).
- `fgwt`: the decaying weight (`1.00` down to `0.82`) as ordinary-censored trees leave the survey.

=== step === concept
## Fit the Fine-Gray Storm Model

Now hand `fg_storm` straight to `coxph()`. Pass `fgwt` as the weights and `cluster = id` so standard errors account for one tree appearing in multiple rows:

```r
# Fit the Fine-Gray storm model on the expanded rows
# Setup: build the 420-tree cohort (z = hidden corridor risk used later; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Build Fine-Gray rows and fit weighted, clustered coxph()
fg_storm <- finegray(Surv(time, outcome) ~ ., data = street_trees, etype = "storm")
fg_fit <- coxph(Surv(fgstart, fgstop, fgstatus) ~ collar,
                weights = fgwt, cluster = id, data = fg_storm)
round(c(sHR = summary(fg_fit)$conf.int[1], lo95 = summary(fg_fit)$conf.int[3], hi95 = summary(fg_fit)$conf.int[4], p = summary(fg_fit)$coefficients[1, "Pr(>|z|)"]), 5)
#>     sHR    lo95    hi95       p
#> 1.89201 1.39698 2.56246 0.00004
```

**Fine-Gray storm subdistribution HR (sHR) = 1.89** (95% CI: 1.40 to 2.56, `p = 0.00004`): collared trees have nearly double the storm subdistribution hazard of uncollared trees.

Both numbers are true at once: collars have no direct wind effect (`HR = 0.95`), yet collared trees have a much higher cumulative chance of ending up as storm losses (`sHR = 1.89`) because they stopped dying of blight first.

=== step === quiz
## Match the Question to the Right Tool

Pair each real forestry question with the method designed to answer it.

::match {"gate":true, "prompt":"Match each question on the left to the right competing-risks tool or diagnosis.", "pairs":[["What share of trees topple in storms by Year 10?","Aalen-Johansen CIF (factor status)"],["Does a collar weaken trunks against wind?","Cause-specific Cox (censor blight)"],["Are collared trees more likely to end as storm losses?","Fine-Gray (finegray + coxph)"],["Why do naive 1 - KM risks exceed 100%?","Competing event treated as censorable"]], "ok":"Clean sweep! Every question now maps directly to the matching estimator.", "no":"Separate direct event rate (cause-specific) from cumulative probability (CIF or Fine-Gray), and check what broke naive 1 - KM."}
::hint Probability by Year 10 without covariates uses `survfit()` with a factor; covariate effects on cumulative risk use `finegray()`.
::hint Instantaneous wind resistance among standing trees uses standard `coxph()` treating blight as censored.

=== step === tryit
## Try It: Fit a Fine-Gray Model for Blight

Now fit the companion Fine-Gray subdistribution hazard model for **blight removal** and print the exponentiated collar coefficient (the sHR).

Fill the two `____` blanks with the event-of-interest name `"blight"` and the weight column created by `finegray()`.

```r
# Fit a Fine-Gray subdistribution hazard model for blight removal
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z); t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fill the two blanks: set etype to "blight" and pass fgwt as weights
fg_blight <- finegray(Surv(time, outcome) ~ ., data = street_trees, etype = ____)
fg_bfit <- coxph(Surv(fgstart, fgstop, fgstatus) ~ collar,
                 weights = ____, cluster = id, data = fg_blight)
round(exp(coef(fg_bfit)), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fg_blight|fg_bfit)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fg_blight[ \\t]*(?:<-|=)(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:survival::)?finegray\\s*[(](?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*\\.\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:(?:data\\s*=\\s*)?street_trees\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*etype\\s*=\\s*(?:\"blight\"|'blight')|etype\\s*=\\s*(?:\"blight\"|'blight')\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*data\\s*=\\s*street_trees)|data\\s*=\\s*street_trees\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*\\.\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*etype\\s*=\\s*(?:\"blight\"|'blight')|etype\\s*=\\s*(?:\"blight\"|'blight')\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*\\.)|etype\\s*=\\s*(?:\"blight\"|'blight')\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*\\.\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*data\\s*=\\s*street_trees|data\\s*=\\s*street_trees\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:(?:time\\s*=\\s*)?(?:street_trees\\$)?time\\s*,\\s*(?:event\\s*=\\s*)?(?:street_trees\\$)?outcome|event\\s*=\\s*(?:street_trees\\$)?outcome\\s*,\\s*time\\s*=\\s*(?:street_trees\\$)?time)\\s*[)]\\s*~\\s*\\.))(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^#\\n]*;|[\\s\\S]*?\\n(?:[^#\\n]*;)?)?[ \\t]*fg_bfit[ \\t]*(?:<-|=)(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:survival::)?coxph\\s*[(](?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:time\\s*=\\s*)?(?:fg_blight\\$)?fgstart\\s*,\\s*(?:time2\\s*=\\s*)?(?:fg_blight\\$)?fgstop\\s*,\\s*(?:event\\s*=\\s*)?(?:fg_blight\\$)?fgstatus\\s*[)]\\s*~\\s*collar\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:weights?\\s*=\\s*(?:fg_blight\\$)?fgwt\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:cluster\\s*=\\s*(?:fg_blight\\$)?id\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*data\\s*=\\s*fg_blight|data\\s*=\\s*fg_blight\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*cluster\\s*=\\s*(?:fg_blight\\$)?id)|cluster\\s*=\\s*(?:fg_blight\\$)?id\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:weights?\\s*=\\s*(?:fg_blight\\$)?fgwt\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*data\\s*=\\s*fg_blight|data\\s*=\\s*fg_blight\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*weights?\\s*=\\s*(?:fg_blight\\$)?fgwt)|data\\s*=\\s*fg_blight\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*(?:weights?\\s*=\\s*(?:fg_blight\\$)?fgwt\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*cluster\\s*=\\s*(?:fg_blight\\$)?id|cluster\\s*=\\s*(?:fg_blight\\$)?id\\s*,(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*weights?\\s*=\\s*(?:fg_blight\\$)?fgwt))(?:[ \\t\\r\\n]|#[^\\n]*(?:\\r?\\n|$))*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Blight sHR is 0.28, slightly closer to 1 than the cause-specific HR of 0.22 because storm topples compete with blight in both arms.", "no":"Set etype to \"blight\" inside finegray() and pass fgwt to weights inside coxph()."}
::hint Quote `"blight"` as a character string matching the factor level name in `outcome`.
::hint `finegray()` creates three interval columns (`fgstart`, `fgstop`, `fgstatus`) plus a weight column named `fgwt`.
::solution
```r
# Fit a Fine-Gray subdistribution hazard model for blight removal
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z); t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

# Fill the two blanks: set etype to "blight" and pass fgwt as weights
fg_blight <- finegray(Surv(time, outcome) ~ ., data = street_trees, etype = "blight")
fg_bfit <- coxph(Surv(fgstart, fgstop, fgstatus) ~ collar,
                 weights = fgwt, cluster = id, data = fg_blight)
round(exp(coef(fg_bfit)), 2)
#> collar 
#>   0.28 
```

=== step === concept
## Cause-Specific vs Fine-Gray Side by Side

Here is the whole decision rule in one compact table, using our exact storm results from `street_trees`:

| Model | Competing event in risk set? | Best for | Storm collar result |
|---|---|---|---|
| Naive `1 - KM` | Dropped (assumed censorable) | Nothing when events compete | Inflated (`72.5%` vs `46.2%`) |
| Cause-specific `coxph()` | Dropped at event time | Direct rate / mechanism | `HR = 0.95` (no direct wind effect) |
| Fine-Gray `finegray()` | Retained with decaying `fgwt` | Cumulative risk / forecasting | `sHR = 1.89` (higher 10-year storm share) |

Report both `coxph()` and `finegray()` together in serious applied work: one explains how a feature acts on the rate, and the other tells you what happens to final headcounts by Year 10.

=== step === quiz
## Put the Competing-Risks Workflow in Order

Arrange the four steps in the right order when analyzing a dataset with two mutually exclusive events in `survival`.

::reorder {"gate":true, "prompt":"Drag the steps into the order you run them.", "ok":"Solid workflow. Honest event coding and CIF always come before deciding between rate and cumulative-risk regression.", "no":"Start by coding the outcome factor, check the honest probabilities with survfit(), then move to the two Cox regression questions."}
- Code status as a factor with the censored state as its first level
- Estimate honest cumulative incidence using survfit(Surv(time, outcome) ~ group)
- Fit cause-specific coxph() to test direct instantaneous event rates
- Expand with finegray() and fit weighted coxph() for cumulative-risk effects
::hint Data coding always precedes estimation, and descriptive CIF precedes regression modeling.
::hint `finegray()` builds the expanded dataset used for the cumulative-risk regression last.

=== step === concept
## Hidden Risk Shared Across a Corridor

One piece of reality is still sitting in our 420-tree data: those trees are not planted on independent islands. They grow in groups of 35 along **12 city corridors** (`C01` through `C12`).

Even when two trees have identical collars, one corridor may sit on a windy, salt-heavy arterial road while another enjoys sheltered soil and drainage. When unmeasured group traits make trees inside the same corridor fail sooner (or survive longer) together, the usual independence assumption bends.

A **shared frailty** term adds an unobserved multiplier (one random number per corridor) onto the baseline hazard inside `coxph()`:

| Corridor | Estimated multiplier (from the model we fit next) | Plain meaning vs average corridor |
|---|---|---|
| `C11` | `0.42` | Sheltered: less than half the average loss hazard |
| Average corridor | `1.00` | Baseline reference hazard |
| `C05` | `1.68` | Exposed: 68% higher hazard (4 times `C11`!) |

=== step === concept
## Fit a Shared-Frailty Term in coxph()

In `survival`, add `+ frailty(corridor)` right inside the `coxph()` formula. Below we combine storm and blight into `any_loss` so one standard Cox model can test whether hidden corridor-to-corridor risk differences matter:

```r
# Compare plain Cox against shared-frailty Cox across 12 corridors
# Setup: build the 420-tree cohort (z = hidden corridor risk; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

any_loss <- as.integer(street_trees$outcome != "standing")
cox_plain <- coxph(Surv(time, any_loss) ~ collar, data = street_trees)
cox_frail <- coxph(Surv(time, any_loss) ~ collar + frailty(corridor), data = street_trees)
f <- function(m) round(c(HR = exp(coef(m)[[1]]), SE_logHR = sqrt(vcov(m)[1])), 3); list(plain = f(cox_plain), frail = f(cox_frail), fit = cox_frail)
#> $plain
#>       HR SE_logHR
#>    0.468    0.108
#>
#> $frail
#>       HR SE_logHR
#>    0.408    0.112
#>
#> $fit
#> Call:
#> coxph(formula = Surv(time, any_loss) ~ collar + frailty(corridor),
#>     data = street_trees)
#>
#>                     coef se(coef)    se2  Chisq   DF       p
#> collar            -0.898    0.112  0.112 63.828  1.0 1.4e-15
#> frailty(corridor)                        59.886 10.3 5.1e-09
#>
#> Iterations: 10 outer, 30 Newton-Raphson
#>      Variance of random effect= 0.216   I-likelihood = -1886.4
#> Degrees of freedom for terms=  1.0 10.3
#> Likelihood ratio test=118  on 11.3 df, p=<2e-16
#> n= 420, number of events= 368
```

Two key takeaways from that fit:

- The `frailty(corridor)` test (`Chisq = 59.886`, `DF = 10.3`, `p = 5.1e-09`) confirms strong unmeasured corridor-to-corridor risk differences. The **random-effect variance** (`0.216`) measures how widely baseline risk spreads across corridors (`0` would mean every corridor shared the exact same baseline risk).
- Accounting for hidden corridor risk shifts the collar hazard ratio from `0.468` to `0.408` and widens the standard error of the log hazard ratio (`se(coef)`) from `0.108` to `0.112`.

=== step === concept
## Read Each Corridor's Risk Multiplier

The model stores one estimated offset per corridor in `cox_frail$frail` on the **log-hazard scale** (`0` means average risk). Wrapping it in `exp()` converts each offset into a hazard multiplier vs an average corridor:

```r
# Extract and sort corridor hazard multipliers from cox_frail
# Setup: build the 420-tree cohort (z = hidden corridor risk; collar cuts blight rate to 0.25x)
library(survival); set.seed(24)
corridor <- factor(rep(sprintf("C%02d", 1:12), each = 35))
z <- exp(rnorm(12, 0, 0.55))[as.integer(corridor)]
collar <- rep(c(0, 1), length.out = 420)
t_storm <- rexp(420, 0.14 * z)
t_blight <- rexp(420, 0.28 * z * exp(log(0.25) * collar))
t_cens <- pmin(10, rexp(420, 0.02))
time <- pmax(0.01, round(pmin(t_storm, t_blight, t_cens), 2))
ev <- ifelse(pmin(t_storm, t_blight) <= t_cens, ifelse(t_storm <= t_blight, 1, 2), 0)
street_trees <- data.frame(id = 1:420, time, outcome = factor(ev, 0:2, c("standing", "storm", "blight")), collar, corridor)

any_loss <- as.integer(street_trees$outcome != "standing")
cox_frail <- coxph(Surv(time, any_loss) ~ collar + frailty(corridor), data = street_trees)
sort(setNames(round(exp(cox_frail$frail), 2), levels(corridor)))
#>  C11  C01  C10  C09  C04  C08  C07  C03  C12  C02  C06  C05
#> 0.42 0.60 0.68 0.70 0.72 0.95 1.02 1.15 1.19 1.36 1.52 1.68
```

Corridor multipliers span from `0.42` (`C11`) to `1.68` (`C05`), roughly a fourfold gap in baseline loss hazard, matching the preview table earlier.

One honest scope note: `frailty()` works cleanly in standard single-event Cox models inside `survival`; combining competing risks and cluster random effects at the same time uses cluster-robust standard errors or multi-state random-effect methods covered beyond this course.

=== step === quiz
## Check Your Read on Shared Frailty

In the shared-frailty output, `exp(cox_frail$frail)` equals **1.68** for corridor `C05` and **0.42** for corridor `C11`. How do you interpret that gap?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Dividing 1.68 by 0.42 equals 4.0, so after holding collar status constant, trees in C05 face about four times the baseline hazard of trees in C11.", "no":"Remember what frailty multiplies: the shared baseline hazard rate for every tree in that corridor, not how many trees sit in that corridor or how well the blight collar works."}
- Corridor C05 has four times as many trees as corridor C11
- Holding collar status constant, trees in C05 face roughly four times the loss hazard of trees in C11
- Blight collars work four times better in corridor C05 than in corridor C11
::hint Frailty acts as a hazard multiplier per cluster (`1.68 / 0.42 = 4.0`).
::hint Compare what `frailty(corridor)` shifts: the shared baseline risk level, not the collar slope or sample size.

=== step === concept
## References
::prose-only the sources are text, not a visual

- Therneau, T. M., Crowson, C., and Atkinson, E. [Multi-state models and competing risks](https://cran.r-project.org/web/packages/survival/vignettes/compete.pdf), vignette for the R `survival` package (covers Aalen-Johansen `survfit()` and `finegray()`).
- Austin, P. C., Lee, D. S., and Fine, J. P. (2016). [Introduction to the Analysis of Survival Data in the Presence of Competing Risks](https://www.ahajournals.org/doi/10.1161/CIRCULATIONAHA.115.017719), *Circulation*, 133(6), 601-609.
- Fine, J. P., and Gray, R. J. (1999). [A Proportional Hazards Model for the Subdistribution of a Competing Risk](https://www.tandfonline.com/doi/abs/10.1080/01621459.1999.10474144), *Journal of the American Statistical Association*, 94(446), 496-509.
- Therneau, T. M. [Package survival reference manual](https://cran.r-project.org/web/packages/survival/survival.pdf) (documents `survfit()`, `coxph()`, `finegray()`, and `frailty()`).

=== step === complete
## You Can Now Model Competing Risks Honestly

You saw why treating a competing event as ordinary censoring inflates `1 - KM` past 100% and estimated honest cumulative incidence in `survival` using a factor outcome inside `survfit()`. You also separated direct instantaneous rates (cause-specific `coxph()`) from cumulative-risk effects (Fine-Gray `finegray()` + weighted `coxph()`), and saw how `frailty(corridor)` accounts for unobserved risk shared across groups.
