---
title: "Meta-Analysis and Defensible Reporting Lesson 1: Standardizing Effect Sizes for Meta-Analysis"
catalog_blurb: "Convert mean differences, correlations, and odds ratios onto one scale."
description: "Three warehouse pilots report the same shelf-light upgrade in different units. Compute Cohen's d, Fisher's z, and log odds ratios with standard errors, then convert them onto one common scale."
keywords: "effect size, Cohen's d, pooled standard deviation, Fisher's z, atanh, log odds ratio, Woolf standard error, meta-analysis, standardized mean difference, common scale, confidence interval"
post_type: "LESSON"
curriculum_id: "4.160.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "1"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: ""
course_next: "Fixed-or-Random-Effects-Meta-Analysis.html"
target_minutes: "12"
---

=== step === cover
## Standardizing Effect Sizes for Meta-Analysis

<img src="www/lesson-scenes/Effect-Sizes-on-a-Common-Scale-v2.webp" alt="An emerald folding carpenter ruler, a kraft-tan hanging spring weight scale, and an ochre-amber dial caliper along a tilted warehouse beam, each measuring a small shipping box in incompatible physical units" class="lesson-scene-img">

Three regional warehouses tested the same upgrade: bright-strip shelf guides meant to help workers pick orders faster. Each site sent back a one-line summary, and each used a different metric.

North Depot reported a gain of **+4.0 orders per hour**. Riverbend Hub reported a correlation of **r = 0.35** between the share of aisles upgraded and hourly orders. Cedar Park reported **2.92 times the odds** of clearing the 42-order-per-hour benchmark.

Can you tell which site saw the strongest speedup from those three numbers alone?

=== step === concept
## Why Raw Numbers Cannot Line Up

At first glance, `+4.0`, `0.35`, and `2.92` look completely disconnected. A reader who simply picks the largest number picks North Depot, while someone impressed by "almost triple the odds" picks Cedar Park.

| Pilot site | Native metric | Raw value | Why direct comparison fails |
|---|---|---|---|
| North Depot | Mean difference | +4.0 orders/hr | Ignores how widely shift speeds vary |
| Riverbend Hub | Correlation r | 0.35 | Capped between -1 and +1 (different scale from orders/hr) |
| Cedar Park | Odds ratio | 2.92 | Lopsided ratio anchored at 1.0, not 0 |

To compare all three fairly, we need two things for every study: an **effect size** on a **symmetric, unbounded scale**, and its **standard error** (so we know how precise that estimate is). Then we will translate all three onto one shared ruler.

=== step === concept
## Pilot 1: Why Raw Mean Gaps Mislead

Imagine two depots that both gain **+4 orders per hour** after adding bright-strip guides. At a steady depot where shift speed barely moves (`SD = 4`), a +4 gain shifts output by one full standard deviation. At a noisy depot where shifts bounce wildly (`SD = 16`), that same +4 gain is only a quarter of a standard deviation.

<img src="www/lesson-diagrams/Effect-Sizes-on-a-Common-Scale/same-gap-different-spread.webp" alt="Two stacked charcoal warehouse tracks: the top holds two narrow, separated emerald bell mounds spanned by a short amber spacer bar, and the bottom holds two wide, overlapping kraft-tan bell mounds with peaks aligned under the same amber spacer bar" data-caption="An identical amber gap cleanly separates steady emerald shifts, yet leaves noisy kraft-tan shifts overlapping heavily because their spread is wider." class="lesson-intuition-img">

```r
# Divide the same +4 orders/hr gap by two different spreads
gap <- 4
c(tight_depot_d = gap / 4, noisy_depot_d = gap / 16)
#> tight_depot_d noisy_depot_d 
#>          1.00          0.25
```

The steady depot scores `1.00` (one full SD faster), while the noisy depot scores only `0.25` (a quarter of an SD faster). Dividing a mean gap by its spread puts the gain in standard-deviation units. That unit-free ratio is **Cohen's d**.

=== step === quiz
## Check: Same Gap, Different Spread

Before moving to real pilot data, predict what R prints when a +6 orders/hr gap is divided by `SD = 3` versus `SD = 12`.

::predict {"correct":2, "gate":true, "code":"round(c(low_sd = (50 - 44) / 3, high_sd = (50 - 44) / 12), 2)", "ok":"Right! Dividing 6 by 3 gives 2.0 SDs, and dividing 6 by 12 gives 0.5 SDs. A smaller spread makes the same raw jump look much larger relative to normal shift-to-shift noise.", "no":"First compute 50 - 44 = 6, then divide 6 by each standard deviation separately."}
- low_sd = 0.5, high_sd = 2.0
- low_sd = 2.0, high_sd = 0.5
- low_sd = 6.0, high_sd = 6.0
::hint Smaller spread sits in the denominator, so it produces the bigger d.

=== step === concept
## Computing Pooled SD and Cohen's d

In North Depot's pilot, `n_new = 50` bright-strip shifts averaged 46 orders/hr (`SD = 9`), and `n_old = 50` standard shifts averaged 42 orders/hr (`SD = 7`).

Each group has its own spread. We average their variances (`s^2`) rather than raw SDs because squared spreads combine cleanly across groups.

Weight each variance by `n - 1` (each group's degrees of freedom, which adjusts for estimating its mean and naturally gives larger groups more weight), then divide by the total weight `(n_new - 1) + (n_old - 1)`, or `n_new + n_old - 2`.

Taking the square root gives the **pooled standard deviation** (`sp`). Finally, we divide the mean gap by `sp`.

```r
# Compute pooled SD and Cohen's d for North Depot
n_new <- 50; m_new <- 46; s_new <- 9
n_old <- 50; m_old <- 42; s_old <- 7

sp <- sqrt(((n_new - 1) * s_new^2 + (n_old - 1) * s_old^2) / (n_new + n_old - 2))
d_north <- (m_new - m_old) / sp

round(c(sp = sp, d = d_north), 3)
#>    sp     d
#> 8.062 0.496
```

North Depot's pooled SD (`sp`) is measured in orders/hr, sitting just above the 8.0 midpoint (at 8.062) because we averaged squared spreads across two equal groups of 50 shifts. Dividing the +4 orders/hr gap by `8.062` gives `d = 0.496` (about half a pooled SD faster).

=== step === concept
## Standard Error and 95% CI for Cohen's d

Next, we quantify precision around North Depot's `d = 0.496`. Its standard error blends two pieces under one square root:

- `(n_new + n_old) / (n_new * n_old)` (which equals `1 / n_new + 1 / n_old`), capturing uncertainty in the mean gap.
- `d_north^2 / (2 * (n_new + n_old))`, capturing uncertainty from estimating the pooled SD.

Multiplying by `c(-1, 1)` computes both the lower and upper 95% bounds at once.

```r
# Compute standard error and 95% CI for North Depot's Cohen's d
n_new <- 50; m_new <- 46; s_new <- 9
n_old <- 50; m_old <- 42; s_old <- 7

sp <- sqrt(((n_new - 1) * s_new^2 + (n_old - 1) * s_old^2) / (n_new + n_old - 2))
d_north <- (m_new - m_old) / sp
se_d_north <- sqrt((n_new + n_old) / (n_new * n_old) + d_north^2 / (2 * (n_new + n_old)))
ci_north <- d_north + c(-1, 1) * 1.96 * se_d_north

round(c(se = se_d_north, low = ci_north[1], high = ci_north[2]), 3)
#>    se   low  high
#> 0.203 0.098 0.894
```

North Depot's standard error is `se_d_north = 0.203`, placing the 95% confidence interval from `0.098` to `0.894` pooled SDs. (For tiny samples, analysts sometimes apply a small correction factor called Hedges' g; with 50 shifts per group, d already works cleanly.)

=== step === quiz
## Check: Reading North Depot's Result

Based on North Depot's output (`d = 0.496`, `SE = 0.203`, 95% CI `0.098` to `0.894`), which plain-English summary is accurate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes! Cohen's d measures the mean gap in pooled standard-deviation units, and the symmetric 95% interval sits strictly above zero (0.098 to 0.894).", "no":"Remember what d measures: dividing by pooled SD turns orders/hr into standard-deviation units, and the 95% CI shows plausible values for the true d."}
- Bright-strip shelves added exactly 0.50 orders per hour on average.
- Bright-strip shelves beat standard shelves by about half a pooled SD, with plausible values from 0.10 to 0.89 SDs.
- Because the standard error is 0.203, the raw spread within each group is 0.203 orders per hour.
::hint Check the units of d: we divided orders/hr by orders/hr, so the units cancel out.

=== step === tryit
## Try It: Cohen's d for Westgate

A fourth small warehouse, Westgate Annex, ran a quick pilot (`n_new = 30, m_new = 45, s_new = 8` versus `n_old = 30, m_old = 41, s_old = 6`). Replace both `____` blanks to compute `sp_west` and `d_west` using the variable names already provided.

```r
# Compute pooled SD and Cohen's d for Westgate Annex
n_new <- 30; m_new <- 45; s_new <- 8
n_old <- 30; m_old <- 41; s_old <- 6

sp_west <- ____
d_west <- ____
c(sp = round(sp_west, 3), d = round(d_west, 3))
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:\\bsp_west\\b[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)\\bsp_west\\b[ \\t]*(?:<-|=)(?![=])|\\bd_west\\b[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\\n]*;[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)\\bd_west\\b[ \\t]*(?:<-|=)(?![=])|[^#\\n;]*\\bsp_west\\b(?:[^#\\n]*;[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)\\bsp_west\\b[ \\t]*(?:<-|=)(?![=]))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sp_west[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sqrt\\s*[(]\\s*(?:[(]\\s*[(]\\s*(?:(?:[(]\\s*(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)]))\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]))|(?:[(]\\s*(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]))\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])))\\s*[)]\\s*/\\s*[(]\\s*(?:n_new\\s*\\+\\s*n_old\\s*-\\s*2|n_old\\s*\\+\\s*n_new\\s*-\\s*2|n_new\\s*-\\s*1\\s*\\+\\s*n_old\\s*-\\s*1|n_old\\s*-\\s*1\\s*\\+\\s*n_new\\s*-\\s*1|n_new\\s*-\\s*2\\s*\\+\\s*n_old|n_old\\s*-\\s*2\\s*\\+\\s*n_new|[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\+\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]|[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\+\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)]\\s*[)]|[(]\\s*(?:(?:[(]\\s*(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)]))\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]))|(?:[(]\\s*(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))|(?:[(]\\s*s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old)\\s*[)]|s_old\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_old))\\s*\\*\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]))\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)]|(?:[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))|(?:[(]\\s*s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new)\\s*[)]|s_new\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*s_new))\\s*\\*\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])))\\s*[)]\\s*/\\s*[(]\\s*(?:n_new\\s*\\+\\s*n_old\\s*-\\s*2|n_old\\s*\\+\\s*n_new\\s*-\\s*2|n_new\\s*-\\s*1\\s*\\+\\s*n_old\\s*-\\s*1|n_old\\s*-\\s*1\\s*\\+\\s*n_new\\s*-\\s*1|n_new\\s*-\\s*2\\s*\\+\\s*n_old|n_old\\s*-\\s*2\\s*\\+\\s*n_new|[(]\\s*n_new\\s*-\\s*1\\s*[)]\\s*\\+\\s*[(]\\s*n_old\\s*-\\s*1\\s*[)]|[(]\\s*n_old\\s*-\\s*1\\s*[)]\\s*\\+\\s*[(]\\s*n_new\\s*-\\s*1\\s*[)])\\s*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_west[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*[(][ \\t]*m_new[ \\t]*-[ \\t]*m_old[ \\t]*[)][ \\t]*/[ \\t]*sp_west[ \\t]*[)]|[(][ \\t]*m_new[ \\t]*-[ \\t]*m_old[ \\t]*[)][ \\t]*/[ \\t]*sp_west)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! Westgate's pooled SD is 7.071 and Cohen's d is 0.566 (a bit over half a pooled SD faster).","no":"Build sp_west with sqrt() around the weighted average of s_new^2 and s_old^2 (each weighted by its n - 1, divided by n_new + n_old - 2), then divide (m_new - m_old) by sp_west."}
::hint For sp_west, weight each variance (s_new^2 and s_old^2) by its group's n - 1, divide by n_new + n_old - 2, and take sqrt().
::hint Compute d_west as (m_new - m_old) / sp_west so a faster new guide gives a positive value.
::solution
```r
# Compute pooled SD and Cohen's d for Westgate Annex
n_new <- 30; m_new <- 45; s_new <- 8
n_old <- 30; m_old <- 41; s_old <- 6

sp_west <- sqrt(((n_new - 1) * s_new^2 + (n_old - 1) * s_old^2) / (n_new + n_old - 2))
d_west <- (m_new - m_old) / sp_west
c(sp = round(sp_west, 3), d = round(d_west, 3))
#>    sp     d 
#> 7.071 0.566
```

=== step === concept
## Pilot 2: Why Correlation r Breaks Near 1

Now look at Riverbend Hub, which reported `r = 0.35` across `n = 64` warehouse bays. Because a moderate `r = 0.35` hides the `+1` wall, test a stronger correlation like `r = 0.90` in a small sample of `n = 10` bays before trusting a symmetric `r +/- 1.96 * SE` interval.

The formula `(1 - r^2) / sqrt(n - 2)` is a common rough standard error for raw `r`.

```r
# Show how a naive symmetric 95% CI on r overshoots +1.0
r_hi <- 0.90
n_hi <- 10
se_r_naive <- (1 - r_hi^2) / sqrt(n_hi - 2)
round(c(low = r_hi - 1.96 * se_r_naive, high = r_hi + 1.96 * se_r_naive), 3)
#>   low  high 
#> 0.768 1.032
```

Because a Pearson correlation is trapped inside `-1` to `+1`, the true sampling distribution piles up against the `+1` wall and skews left. Adding the same distance above and below `0.90` produces `1.032`, an impossible correlation!

=== step === concept
## Stretching Away the +/-1 Walls with Fisher's z

To remove the walls at `-1` and `+1`, watch how a transformation built into base R as `atanh(r)` stretches three correlations. Below, `cbind()` stacks raw `r` and the transformed value `z` side by side as two columns:

```r
# Compare raw r and Fisher's z across small, moderate, and extreme values
r_vals <- c(0.10, 0.35, 0.90)
round(cbind(r = r_vals, z = atanh(r_vals)), 3)
#>         r     z
#> [1,] 0.10 0.100
#> [2,] 0.35 0.365
#> [3,] 0.90 1.472
```

Notice how `z` closely tracks `r` at `0.10` (`0.100`) and `0.35` (`0.365`), then surges past `+1` to `1.472` once `r` reaches `0.90`.

This is **Fisher's z**, defined as `z = 0.5 * log((1 + r) / (1 - r))`, and its inverse (turning `z` back into `r`) is `tanh(z)`.

As `r` nears `+1`, `1 - r` shrinks toward `0` so the ratio climbs toward infinity; as `r` nears `-1`, `1 + r` shrinks toward `0` so `log()` drops toward minus infinity, stretching both walls away completely.

=== step === quiz
## Check: Where Fisher's z Goes Near +1

At `r = 0.90`, `atanh(0.90)` already reached `1.472`. What happens to Fisher's `z` if `r` climbs even closer to `+1`, say `0.99`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! With no upper wall on the z scale, atanh(0.99) jumps to 2.647, and z keeps climbing without limit as r approaches +1.", "no":"Look at the last row of the table above: z already broke past +1.0 to reach 1.472 when r was 0.90. As 1 - r shrinks toward 0, the ratio climbs even higher."}
- It stops at +1.0 because correlations cannot exceed 1.
- It drops back toward 0 as the two walls cancel out.
- It keeps growing past 1.472 without any upper ceiling.
::hint Watch what happens to 1 - r in the denominator as r moves from 0.90 to 0.99.
::hint In the table above, z already broke past 1.0 when r reached 0.90.

=== step === concept
## Unsticking Extreme r = 0.90 with SE_z and tanh()

On that open `z` scale, the standard error is simply `SE_z = 1 / sqrt(n - 3)`. That depends only on sample size, so it stays steady for any value of `r`.

Now build a symmetric 95% interval around `z_hi` for `r = 0.90` (`n = 10`) and bend both endpoints back to correlations with `tanh()`.

```r
# Unstick extreme r = 0.90 (n = 10) with Fisher's z
r_hi <- 0.90
n_hi <- 10
z_hi <- atanh(r_hi)
se_z_hi <- 1 / sqrt(n_hi - 3)
ci_r_hi <- tanh(z_hi + c(-1, 1) * 1.96 * se_z_hi)

round(c(hi_z = z_hi, hi_se = se_z_hi, hi_low = ci_r_hi[1], hi_high = ci_r_hi[2]), 3)
#>    hi_z   hi_se  hi_low hi_high 
#>   1.472   0.378   0.624   0.976
```

On the unbounded `z` scale, `r = 0.90` stretches past `+1` to `hi_z = 1.472` with `hi_se = 0.378`. Converting the symmetric `z` interval back via `tanh()` pulls the bounds to `[0.624, 0.976]`, staying strictly inside `+1` and naturally asymmetric (`0.276` below `0.90` vs `0.076` above).

=== step === concept
## Riverbend Hub's Fisher z and 95% CI

Now apply the exact same Fisher's `z` calculation to Riverbend Hub (`r = 0.35`, `n = 64`), and verify that `0.5 * log((1 + r) / (1 - r))` matches base R's built-in `atanh()`.

```r
# Transform Riverbend Hub's correlation with Fisher's z and build a 95% CI
r_riv <- 0.35
n_riv <- 64
z_riv <- 0.5 * log((1 + r_riv) / (1 - r_riv))
se_z_riv <- 1 / sqrt(n_riv - 3)
ci_r_riv <- tanh(z_riv + c(-1, 1) * 1.96 * se_z_riv)

round(c(z_riv = z_riv, atanh_riv = atanh(r_riv), se_z_riv = se_z_riv,
        riv_low = ci_r_riv[1], riv_high = ci_r_riv[2]), 3)
#>     z_riv atanh_riv  se_z_riv   riv_low  riv_high
#>     0.365     0.365     0.128     0.114     0.549
```

Both `z_riv = 0.365` and `atanh_riv = 0.365` match, confirming the formula and `atanh()` are identical. With `se_z_riv = 0.128`, converting back through `tanh()` gives Riverbend Hub a 95% correlation interval from `riv_low = 0.114` to `riv_high = 0.549`.

=== step === quiz
## Check: Why Use Fisher's z?

Select **every** true statement about Fisher's `z` transformation for a correlation `r`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on! Fisher's z stretches r onto an unbounded scale where SE_z = 1 / sqrt(n - 3) depends only on n, and tanh() bends intervals back inside -1 and +1.", "no":"Recall that SE_z = 1 / sqrt(n - 3) uses only sample size n, and calling tanh() on the z interval pulled the upper bound of r = 0.90 down to 0.976, strictly inside +1."}
- Its standard error depends only on sample size n, not on the value of r.
- Like r, Fisher's z is capped between -1 and +1.
- Converting a symmetric z interval back with tanh() keeps correlation bounds strictly inside -1 and +1.
- You should always add 1.96 times SE_z directly to raw r instead of to z.
::hint Notice that atanh(0.90) is 1.472, which is already larger than 1.

=== step === concept
## Pilot 3: Why Raw Odds Ratios Tilt

Next, look at the third pilot, Cedar Park, which tracked 100 shifts in total (50 per shelf guide) against the **42 orders/hr benchmark**:

| Shelf guide | Cleared benchmark (yes) | Missed benchmark (no) | Odds (yes / no) |
|---|---|---|---|
| Bright-strip (new) | 38 | 12 | 38 / 12 = 3.17 |
| Standard (old) | 26 | 24 | 26 / 24 = 1.08 |

Dividing the two odds gives the **odds ratio**: `OR = (38 / 12) / (26 / 24) = 2.92`. Notice the trap when using raw odds ratios in intervals: no effect sits at `1.0`, not `0`.

A halving (`OR = 0.5`) sits only `0.5` below `1`, while its exact opposite, doubling (`OR = 2.0`), sits `1.0` above `1` (twice as far!). Below, `rbind()` stacks both vectors into two rows to line up both scales.

```r
# Compare mirror odds ratios on the raw scale vs the natural log scale
odds_ratios <- c(0.5, 1.0, 2.0)
rbind(raw_or = odds_ratios, log_or = round(log(odds_ratios), 3))
#>          [,1] [,2]  [,3]
#> raw_or  0.500    1 2.000
#> log_or -0.693    0 0.693
```

Taking the natural logarithm puts no effect at `0` and makes `0.5` and `2.0` exact mirrors (`-0.693` and `+0.693`).

=== step === quiz
## Check: The Mirror of OR = 4.0

If `log(4.0)` is `1.39`, slide to the value of `log(0.25)` (one quarter of the odds, the exact opposite of four times the odds).

::slider-guess {"gate":true, "min":-2.0, "max":2.0, "step":0.01, "start":0, "answer":-1.39, "tol":0.1, "label":"log(0.25) equals:", "unit":"", "ok":"Exact match! Because 0.25 is 1 / 4, its natural log flips the sign to -1.39, placing it the exact same distance below 0.", "no":"Remember how logs treat opposites: 0.25 is the reciprocal of 4.0, so its distance from 0 matches log(4.0) with the opposite sign."}
::hint No effect is at 0, so a drop in odds is negative.

=== step === concept
## Computing Log Odds Ratio and Its Standard Error

Using the **log odds ratio** (`log(OR)`), Cedar Park's effect sits on a symmetric scale centered at `0`. Its standard error comes from **Woolf's formula**: add the reciprocal of all four cell counts, then take the square root.

We name the four table cells `new_pass`, `new_fail`, `old_pass`, and `old_fail`, and `(new_pass * old_fail) / (new_fail * old_pass)` is the exact algebra simplification of `(38 / 12) / (26 / 24)`.

```r
# Compute log(OR), Woolf SE, and back-transformed 95% CI for Cedar Park
new_pass <- 38; new_fail <- 12
old_pass <- 26; old_fail <- 24

or_cedar <- (new_pass * old_fail) / (new_fail * old_pass)
log_or <- log(or_cedar)
se_log_or <- sqrt(1 / new_pass + 1 / new_fail + 1 / old_pass + 1 / old_fail)
ci_log_or <- log_or + c(-1, 1) * 1.96 * se_log_or

round(c(or = or_cedar, log_or = log_or, se = se_log_or), 3)
#>     or log_or     se
#>  2.923  1.073  0.436
round(c(log_low = ci_log_or[1], log_high = ci_log_or[2]), 3)
#>  log_low log_high
#>    0.219    1.926
round(c(or_low = exp(ci_log_or[1]), or_high = exp(ci_log_or[2])), 3)
#>  or_low or_high
#>   1.245   6.865
```

On the log scale, `1.073` (with Woolf `se = 0.436`) sits cleanly in the exact center of `0.219` to `1.926`. Exponentiating back (`exp()` reverses `log()`) gives an asymmetric raw OR interval of `1.245` to `6.865` (never dropping below `0`).

(If a real 2x2 table ever has a `0` cell, you cannot divide by zero or take `log(0)`, so analysts add a small adjustment like `0.5` to each cell first.)

=== step === concept
## Both Fixes Side by Side

Step back and notice that Fisher's `z` and `log(OR)` solve the exact same geometry problem. Each moves a trapped, tilted statistic onto an open, symmetric scale where `estimate +/- 1.96 * SE` behaves honestly.

<img src="www/lesson-diagrams/Effect-Sizes-on-a-Common-Scale/scale-symmetry.svg" alt="Two-panel comparison showing raw correlation r = 0.90 spilling past +1.0 while Fisher z stays symmetric and its back-transformed interval stays inside +1.0, and showing raw odds ratios 0.5 and 2.0 at unequal gaps around 1.0 while log(OR) places -0.693 and +0.693 equally around 0" class="lesson-diagram">

Only after computing symmetric intervals on `z` or `log(OR)` do we convert the endpoints back for human readers.

=== step === quiz
## Check: Match Each Summary to Its SE Ingredient

Pair each study summary on the left with the main ingredient needed to compute its symmetric standard error.

::match {"gate":true, "prompt":"Match each raw summary type to what its standard error uses.", "pairs":[["Mean difference (Cohen's d)","Group sizes and d (via pooled SD)"],["Correlation (Fisher's z)","Sample size minus 3"],["2x2 table (log odds ratio)","Sum of 1 / count across all 4 cells"]], "ok":"Clean match! Notice all three formulas shrink as the data grow larger, and each is built for a symmetric scale.", "no":"Look at the three R formulas: which one uses n - 3, which uses four cell counts, and which uses n_new, n_old, and d?"}
::hint Woolf's formula takes the square root of four reciprocals (one per table cell).

=== step === concept
## One Common Scale: Converting r to d

All three pilots now live on symmetric scales (`d = 0.496`, `z = 0.365`, `log_or = 1.073`), yet those three numbers still use three different rulers. To compare them head-to-head, we convert Riverbend Hub and Cedar Park onto **Cohen's d**.

Look at three quick pairs first: `r = 0.10` maps to `d = 0.20`, `r = 0.35` maps to `d = 0.75`, and `r = 0.80` jumps to `d = 2.67`. For small correlations, `d` starts near `2 * r`, then bends sharply upward as `r` approaches `1`.

The exact conversion is `d = 2 * r / sqrt(1 - r^2)`.

```r
# Convert Riverbend Hub's correlation to Cohen's d
r_riv <- 0.35
d_riv <- 2 * r_riv / sqrt(1 - r_riv^2)
round(c(r = r_riv, d = d_riv), 3)
#>     r     d
#> 0.350 0.747
```

That seemingly small `r = 0.35` turns into **d = 0.747**. (This bridge treats `r` as a **point-biserial correlation**, meaning a correlation between an equal-sized two-group split and a numeric outcome, so applying it to Riverbend's continuous aisle-upgrade share is an approximation; always verify studies measure the same outcome before comparing them.)

=== step === concept
## Watching a Tiny Nudge in z Move d

We have Riverbend's point estimate (`d = 0.747`), and next we need its standard error (`SE_z = 0.128`) on the `d` scale too.

Before using a shortcut formula to rescale `SE_z`, watch how a small `+0.01` nudge on Fisher's `z` scale travels through `tanh()` and `d = 2 * r / sqrt(1 - r^2)` onto Cohen's `d`:

```r
# Watch how a +0.01 nudge in Fisher's z moves Riverbend's d
z0 <- atanh(0.35); z1 <- z0 + 0.01
r0 <- tanh(z0);    r1 <- tanh(z1)
d0 <- 2 * r0 / sqrt(1 - r0^2); d1 <- 2 * r1 / sqrt(1 - r1^2)
round(c(z0 = z0, z1 = z1, d0 = d0, d1 = d1, jump = d1 - d0, ratio = (d1 - d0) / 0.01), 4)
#>     z0     z1     d0     d1   jump  ratio 
#> 0.3654 0.3754 0.7473 0.7687 0.0214 2.1388
```

Nudging `z` up by `+0.01` (from `0.3654` to `0.3754`) lifts `d` from `0.7473` to `0.7687`, a jump of `+0.0214`. That change on the `d` scale is `2.1388` (about `2.14`) times as big as the step in `z`.

=== step === quiz
## Quick Check: Scaling Uncertainty From z to d

Because a `+0.01` step in Fisher's `z` stretches into a `2.14x` larger step on the `d` scale, what happens to Riverbend's standard error (`SE_z = 0.128`) when you carry it over to Cohen's `d`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A tiny shift in z stretches by about 2.14x on the d scale, so SE_z = 0.128 stretches to about 0.27.", "no":"If every small step in z stretches by roughly 2.14x on the d scale, multiply SE_z = 0.128 by roughly 2.14."}
- It shrinks to about 0.06
- It stretches by roughly 2.14x to about 0.27
- It stays unchanged at 0.128
::hint Compare the jump in d (0.0214) to the nudge in z (0.01): d moved more than twice as far.
::hint Multiply SE_z = 0.128 by about 2.14 to estimate the standard error on the d scale.

=== step === concept
## Propagating Riverbend's Standard Error With stretch

Because `SE_z` is the reliable, symmetric standard error on the `z` scale, we measure how fast `d` changes against `z` rather than against raw `r`.

That exact slope simplifies to `stretch = 2 / sqrt(1 - r^2)` (`2.135` at `r = 0.35`, matching our `2.14x` nudge). Multiplying `SE_z` by `stretch` carries (**propagates**) Riverbend's uncertainty onto the `d` scale.

```r
# Carry Riverbend Hub's Fisher z standard error onto the Cohen's d scale
r_riv <- 0.35; n_riv <- 64
d_riv <- 2 * r_riv / sqrt(1 - r_riv^2)
se_z_riv <- 1 / sqrt(n_riv - 3)
stretch <- 2 / sqrt(1 - r_riv^2)
se_d_riv <- stretch * se_z_riv
ci_d_riv <- d_riv + c(-1, 1) * 1.96 * se_d_riv

round(c(se_z = se_z_riv, stretch = stretch, se_d = se_d_riv,
        low = ci_d_riv[1], high = ci_d_riv[2]), 3)
#>    se_z stretch    se_d     low    high
#>   0.128   2.135   0.273   0.211   1.283
```

Multiplying `se_z = 0.128` by `stretch = 2.135` gives `se_d = 0.273` and a 95% CI from `0.211` to `1.283` around `d = 0.747`.

=== step === concept
## Converting log(OR) to d

Riverbend Hub is now on the `d` scale with its SE; next, let's convert Cedar Park's `log(OR)`. As a quick anchor, doubling the odds (`log(2) = 0.69`) translates to roughly `d = 0.38`.

This conversion treats Cedar Park's 42 orders/hr pass-fail cutoff as slicing a smooth bell-shaped distribution (the logistic curve behind odds ratios) whose standard deviation is `pi / sqrt(3)` (about `1.814`).

Dividing `log(OR)` by `pi / sqrt(3)` puts the effect in standard-deviation units, which is the exact same arithmetic as multiplying by its reciprocal `sqrt(3) / pi` (about `0.551`).

Because you are multiplying every estimate by a **fixed constant**, its standard error scales by that exact same constant.

```r
# Convert log(OR) to Cohen's d using sqrt(3) / pi
new_pass <- 38; new_fail <- 12; old_pass <- 26; old_fail <- 24
log_or <- log((new_pass * old_fail) / (new_fail * old_pass))
se_log_or <- sqrt(1 / new_pass + 1 / new_fail + 1 / old_pass + 1 / old_fail)

factor <- sqrt(3) / pi
d_cedar <- log_or * factor
se_d_cedar <- se_log_or * factor
ci_d_cedar <- d_cedar + c(-1, 1) * 1.96 * se_d_cedar

round(c(factor = factor, se_log_or = se_log_or, d = d_cedar, se_d = se_d_cedar,
        low = ci_d_cedar[1], high = ci_d_cedar[2]), 3)
#>    factor se_log_or         d      se_d       low      high 
#>     0.551     0.436     0.591     0.240     0.121     1.062
```

Cedar Park's impressive-sounding `OR = 2.92` becomes **d = 0.591** (`SE_d = 0.240`, 95% CI `0.121` to `1.062`). Notice the SE shrank from `0.436` down to `0.240` by multiplying by `0.551`.

=== step === quiz
## Check: How Uncertainty Transfers

Fill in the two blanks summarizing what happens when you convert `log(OR)` onto the Cohen's `d` scale.

::fill-blank {"gate":true, "prompt":"Converting log(OR) to d multiplies the estimate by a fixed ___ of about 0.551, so the standard error ___ when multiplied by that factor.", "blanks":["constant","shrinks"], "bank":["constant","shrinks","doubles","stays"], "ok":"Exactly right! Because 0.551 is smaller than 1, multiplying both the estimate and its standard error by 0.551 shrinks both together and keeps their ratio identical.", "no":"Check Cedar Park's output: se_log_or was 0.436, and multiplying by factor = 0.551 moved se_d_cedar to 0.240."}
::hint Neither the sample size nor the variance replaces the scaling multiplier when you rescale a variable.

=== step === tryit
## Try It: Convert a Correlation to d

Harbor Yard, a fifth warehouse, reported a correlation of `r_h = 0.40` across `n_h = 52` aisles. Fill both `____` blanks to convert `r_h` to `d_h` and propagate `se_z_h` into `se_d_h`.

```r
# Convert Harbor Yard's correlation to Cohen's d and its standard error
r_h <- 0.40
n_h <- 52
se_z_h <- 1 / sqrt(n_h - 3)

d_h <- ____
se_d_h <- ____
c(d = round(d_h, 3), se_d = round(se_d_h, 3))
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:\\bd_h\\b[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)\\bd_h\\b[ \\t]*(?:<-|=)(?![=])|\\bse_d_h\\b[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)\\bse_d_h\\b[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_h[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:2\\s*\\*\\s*r_h|r_h\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*r_h|r_h\\s*\\*\\s*2)\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])|2\\s*\\*\\s*[(]\\s*r_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|[(]\\s*r_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]\\s*\\*\\s*2)\\s*[)]|(?:(?:[(]\\s*(?:2\\s*\\*\\s*r_h|r_h\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*r_h|r_h\\s*\\*\\s*2)\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])|2\\s*\\*\\s*[(]\\s*r_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|[(]\\s*r_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]\\s*\\*\\s*2))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_d_h[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*(?:[(]\\s*2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))|(?:[(]\\s*(?:2\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*2)\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])|2\\s*\\*\\s*[(]\\s*se_z_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|[(]\\s*se_z_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]\\s*\\*\\s*2|2\\s*\\*\\s*(?:[(]\\s*1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*(?:[(]\\s*1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*2)\\s*[)]|(?:(?:[(]\\s*2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*(?:[(]\\s*2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|2\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))|(?:[(]\\s*(?:2\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*2)\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])|2\\s*\\*\\s*[(]\\s*se_z_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|[(]\\s*se_z_h\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]\\s*\\*\\s*2|2\\s*\\*\\s*(?:[(]\\s*1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*se_z_h|se_z_h\\s*\\*\\s*(?:[(]\\s*1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)])\\s*[)]|1\\s*/\\s*(?:[(]\\s*(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h)\\s*[)]|r_h\\s*(?:(?:\\^|\\*\\*)\\s*2|\\*\\s*r_h))\\s*[)]))\\s*\\*\\s*2))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done! Harbor Yard's r = 0.40 maps to d = 0.873 with propagated SE_d = 0.312.","no":"For d_h, double r_h and divide by sqrt(1 - r_h^2). For se_d_h, multiply se_z_h by 2 divided by sqrt(1 - r_h^2)."}
::hint Don't forget the sqrt() around 1 - r_h^2 in both formulas.
::hint Multiply se_z_h by the conversion slope 2 / sqrt(1 - r_h^2) so the uncertainty lives on the d scale too.
::solution
```r
# Convert Harbor Yard's correlation to Cohen's d and its standard error
r_h <- 0.40
n_h <- 52
se_z_h <- 1 / sqrt(n_h - 3)

d_h <- 2 * r_h / sqrt(1 - r_h^2)
se_d_h <- (2 / sqrt(1 - r_h^2)) * se_z_h
c(d = round(d_h, 3), se_d = round(se_d_h, 3))
#>     d  se_d 
#> 0.873 0.312
```

=== step === concept
## Putting All Three Pilots Into One Table

Now collect the three standardized `(d, SE_d)` pairs we just computed (kept to four decimals so rounding stays exact) into one clean base R table, ordered from highest to lowest.

```r
# Combine the three standardized (d, SE_d) results from highest to lowest
d <- c(0.7473, 0.5914, 0.4961)
se <- c(0.2734, 0.2402, 0.2031)
pilots <- data.frame(site = c("Riverbend Hub", "Cedar Park", "North Depot"),
  raw = c("r = 0.35", "OR = 2.92", "+4.0/hr"), d = round(d, 2),
  se_d = round(se, 2), low = round(d - 1.96 * se, 2), high = round(d + 1.96 * se, 2))
print(pilots, row.names = FALSE) # omit 1, 2, 3 row numbers
#>           site       raw    d se_d  low high
#>  Riverbend Hub  r = 0.35 0.75 0.27 0.21 1.28
#>     Cedar Park OR = 2.92 0.59 0.24 0.12 1.06
#>    North Depot   +4.0/hr 0.50 0.20 0.10 0.89
```

With every pilot translated to Cohen's `d`, Riverbend Hub sits at `0.75` (`0.21` to `1.28`), Cedar Park at `0.59` (`0.12` to `1.06`), and North Depot at `0.50` (`0.10` to `0.89`).

=== step === concept
## Comparing the 95% Intervals Side by Side

Here are those exact three 95% intervals laid out on a single Cohen's `d` axis so you can see both the point ranking and the overlap at a glance.

<img src="www/lesson-diagrams/Effect-Sizes-on-a-Common-Scale/common-scale-ci.svg" alt="Horizontal 95 percent confidence intervals for Riverbend Hub (0.75, 0.21 to 1.28), Cedar Park (0.59, 0.12 to 1.06), and North Depot (0.50, 0.10 to 0.89) plotted on a single Cohen d axis from 0.0 to 1.4, highlighting the overlap zone from 0.21 to 0.89" class="lesson-diagram">

That changes the headline completely! **Riverbend Hub** looked smallest as `r = 0.35`, yet it sits highest at `d = 0.75`, ahead of Cedar Park (`0.59`) and North Depot (`0.50`).

Just as important, the shaded band from `0.21` to `0.89` shows all three 95% intervals overlap widely, so the point ranking alone does not prove one depot truly beat another.

=== step === widget
## Explore the Standardized Estimates

Toggle between **bar** and **line** below to compare the three pilots' point estimates in their original order, and run the code to draw the chart in R. Notice how Riverbend Hub peaks highest in the middle at `0.75` while North Depot and Cedar Park sit lower on either side.

The `line` option simply helps compare heights across three separate sites, not a trend over time. Keep the interval diagram from the previous slide in mind: bar heights show the center of each estimate, not its uncertainty. (This optional chart uses `ggplot2` outside the base R calculation workflow.)

::widget chart-plotter {"data":[{"x":"North Depot","y":0.50},{"x":"Riverbend Hub","y":0.75},{"x":"Cedar Park","y":0.59}],"geoms":["bar","line"],"x":"site","y":"d_est","code":{"bar":"ggplot(site_d, aes(factor(site, levels = c(\"North Depot\", \"Riverbend Hub\", \"Cedar Park\")), d_est)) +\n  geom_col(fill = \"#1f7a55\", width = 0.55) +\n  labs(x = \"Pilot site\", y = \"Cohen d\", title = \"All three pilots on one scale\") +\n  theme_minimal()","line":"ggplot(site_d, aes(factor(site, levels = c(\"North Depot\", \"Riverbend Hub\", \"Cedar Park\")), d_est, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  ylim(0, 1) +\n  labs(x = \"Pilot site\", y = \"Cohen d\", title = \"All three pilots on one scale\") +\n  theme_minimal()"}}

=== step === quiz
## Check: Order the Standardization Pipeline

Drag the four steps into the order you follow whenever studies report incompatible metrics.

::reorder {"gate":true, "prompt":"Put the workflow in order from raw study reports to a fair comparison.", "ok":"You nailed the full sequence: extract inputs, put each study on a symmetric scale with its SE, convert to one shared ruler with propagated SEs, then read point estimates alongside their 95% intervals.", "no":"Start with the raw numbers each study reports, and finish with comparing the converted intervals together."}
- Extract each study's raw summary stats and sample sizes (means and SDs, r and n, or 2x2 counts).
- Compute each study's own symmetric effect size (d, Fisher's z, or log(OR)) and standard error.
- Convert differing metrics onto one common scale (such as Cohen's d) and propagate their standard errors.
- Compare the standardized point estimates side by side with their 95% confidence intervals.
::hint You cannot propagate a standard error until you have computed each study's own SE first.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Borenstein, M., Hedges, L. V., Higgins, J. P. T., and Rothstein, H. R. (2009). [Introduction to Meta-Analysis](https://doi.org/10.1002/9780470743386). John Wiley and Sons. (Chapters 4, 5, 6, and 7 cover d, log odds ratios, Fisher's z, and conversions.)
- Higgins, J. P. T., Li, T., and Deeks, J. J. (eds.). [Cochrane Handbook for Systematic Reviews of Interventions, Chapter 6: Choosing effect measures and computing estimates of effect](https://training.cochrane.org/handbook/current/chapter-06).
- Lakens, D. (2013). [Calculating and reporting effect sizes to facilitate cumulative science: A practical primer for t-tests and ANOVAs](https://doi.org/10.3389/fpsyg.2013.00863). *Frontiers in Psychology*, 4, 863.
- Chinn, S. (2000). [A simple method for converting an odds ratio to effect size for use in meta-analysis](https://pubmed.ncbi.nlm.nih.gov/11113947/). *Statistics in Medicine*, 19(22), 3127-3131.

=== step === complete
## Ready to Compare Studies Fairly

You can now turn a mean difference, a correlation, and a 2x2 pass/fail table into Cohen's `d`, Fisher's `z`, and `log(OR)`, each paired with its own symmetric standard error in pure base R.

You also converted `r` and `log(OR)` onto the common Cohen's `d` scale while carrying uncertainty across, revealing that `r = 0.35` actually outranked `OR = 2.92` and `+4.0 orders/hr` even though all three 95% intervals overlap. Next, you will see how to combine those standardized estimates with weights in a fixed- or random-effects meta-analysis.
