---
title: "Experimental Design and A/B Testing Lesson 6: A/B Testing and Sequential Designs"
slug: "A-B-Tests-and-the-Cost-of-Peeking"
description: "See why daily peeking inflates false alarms in A/B tests, then build and verify Pocock and O'Brien-Fleming sequential stopping boundaries in base R."
catalog_blurb: "Stop peeking traps and plan safe early A/B test checks."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.6"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "6"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "How-Big-a-Sample-Do-You-Actually-Need"
course_next: "Finding-the-Best-Settings-with-Fewer-Runs"
webr: true
mathjax: false
target_minutes: "14"
---

=== step === cover
## A/B Testing and Sequential Designs

<img src="www/lesson-scenes/A-B-Tests-and-the-Cost-of-Peeking.svg" alt="Bike-share pass kiosk displaying a brief early spike above the dashed cutoff on Day 7 that settles flat by Day 20 beside a docked emerald bicycle wheel" class="lesson-scene-img">

Priya runs product experiments at Crestline Bikes, a city bike-share app. Her team tests a new quick-renew pass screen against the classic screen over a planned 20-day run.

Priya checks the results every morning. On Day 7, the new screen looks ahead with a p-value of 0.039, below 0.05, so she pushes to stop early and ship it.

Her analyst asks her to wait. By Day 20, the apparent lead vanishes completely (p = 0.822). The early celebration was pure luck.

If a single test raises a false alarm only 5% of the time, how can checking the same test every morning turn noise into a win, and how do teams safely check early?

=== step === concept
## Why Early Counts Wobble

On small counts, a handful of lucky renewals can swing a renewal rate dramatically. Look at how much 6 extra renewals move a 20% baseline renewal rate on Day 1 versus Day 20 (with 200 new riders per arm, meaning each screen, arriving each day):

| Day | Riders per arm | 6 extra renewals shift the rate by |
|---|---|---|
| Day 1 | 200 | +3.00 percentage points |
| Day 20 | 4,000 | +0.15 percentage points |

When both screens actually have the exact same true renewal rate (here, 20% each, zero true lift), analysts call it an **A/A test**. Checking a running test repeatedly and stopping the moment p drops below 0.05 is called **optional stopping**, or **peeking**.

=== step === concept
## A Fast z-Score for Simulations

Before simulating thousands of A/A tests, we write a manual pooled two-proportion z-score formula. It computes z-scores directly on vectors, which is much faster across thousands of simulated days than calling `prop.test()` repeatedly.

Here `c_hits` counts renewals on the classic screen, `t_hits` counts renewals on the new screen, and `p_pool` is the combined renewal rate assuming zero true difference.

Inside `se`, the `2 *` adds the equal variance from both equal-sized arms. We also use `sqrt()` (square root), `abs()` (drops the minus sign), `round()` (trims decimals), and `2 * pnorm(-abs(z_score))`, which doubles the lower tail to cover both sides.

```r
# Compute a manual pooled two-proportion z-score on 205/1000 vs 238/1000
c_hits <- 205
t_hits <- 238
n_arm <- 1000
p_pool <- (c_hits + t_hits) / (2 * n_arm)
se <- sqrt(2 * p_pool * (1 - p_pool) / n_arm)
z_score <- (t_hits / n_arm - c_hits / n_arm) / se
p_val <- 2 * pnorm(-abs(z_score))
c(z = round(z_score, 3), p = round(p_val, 4))
#>      z      p 
#> 1.7770 0.0756 
```

At `alpha = 0.05`, a two-sided test flags a significant difference (a big gain or a big drop) whenever `abs(z)` exceeds `1.96`. Because `1.777` sits below `1.96`, this snapshot stays inconclusive.

=== step === concept
## Checking Our Formula Against prop.test()

To be sure our manual formula matches base R, let us check the same `205/1000` vs `238/1000` snapshot with `prop.test()`. Passing `correct = FALSE` skips Yates' small-sample continuity correction so both use the same pooled z-test math.

```r
# Verify our manual pooled z-score matches prop.test() on 205/1000 vs 238/1000
c_hits <- 205
t_hits <- 238
n_arm <- 1000
pt <- prop.test(c(t_hits, c_hits), c(n_arm, n_arm), correct = FALSE)
round(c(sqrt_X2 = sqrt(unname(pt$statistic)), prop_p = pt$p.value), 4)
#> sqrt_X2  prop_p 
#>  1.7770  0.0756 
```

Because `prop.test()` returns a chi-squared statistic (`X^2 = z^2`), `sqrt()` converts it back to `abs(z)`, and `unname()` strips the label from the statistic. Both methods give the exact same result: `1.7770` and `0.0756`.

=== step === quiz
## Check: Two-Sided Cutoff Logic

Without running R, what does this expression return?

::predict {"correct":1, "gate":true, "code":"abs(-2.1) > 1.96", "ok":"Right. abs(-2.1) returns 2.1, which exceeds 1.96, so a big drop triggers a two-sided flag just like a big gain.", "no":"Remember abs() removes the minus sign before comparing the number against 1.96."}
- TRUE
- FALSE
- -2.1
- 2.1
::hint Ask what value abs(-2.1) produces before the greater-than check runs.

=== step === concept
## Watching One Ghost Win Appear

Now let us replay Priya's exact 20-day A/A test (`set.seed(79)`). Both screens truly renew at 20%, and 200 new riders enter each arm daily. We use `cumsum()` to keep each arm's running total of renewals across days 1 to 20, and `which(abs(z) > 1.96)[1]`, where `which()` lists every day that crossed 1.96 and `[1]` picks the first one.

```r
# Replay one 20-day A/A test (both arms truly 20%) and inspect key days
set.seed(79)
c_cum <- cumsum(rbinom(20, 200, 0.20))
t_cum <- cumsum(rbinom(20, 200, 0.20))
n_cum <- (1:20) * 200
p_pool <- (c_cum + t_cum) / (2 * n_cum)
z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * p_pool * (1 - p_pool) / n_cum)
p_daily <- 2 * pnorm(-abs(z))
first_stop <- which(abs(z) > 1.96)[1]
days_show <- c(5, first_stop, 10, 15, 20)
data.frame(day = days_show, z = round(z[days_show], 2), p = round(p_daily[days_show], 3))
#>   day     z     p
#> 1   5  1.22 0.223
#> 2   7  2.06 0.039
#> 3  10  1.32 0.186
#> 4  15  0.26 0.795
#> 5  20 -0.22 0.822
```

On Day 5, `z` starts at `1.22` (`p = 0.223`). By Day 7 (`1,400` riders per arm), random chance pushes `z` to `2.06` (`p = 0.039`), crossing into the amber cutoff zone below. By Day 10, `z` eases back to `1.32` (`p = 0.186`).

By Day 15, it falls to `0.26` (`p = 0.795`). At Day 20 (`4,000` riders per arm), `z` ends at `-0.22` (`p = 0.822`).

<img src="www/lesson-diagrams/A-B-Tests-and-the-Cost-of-Peeking/aa-random-walk.svg" alt="Line chart of one 20-day A/A test z-score path peaking at z = 2.06 above the +1.96 line on Day 7 and drifting back down to z = -0.22 on Day 20" class="lesson-diagram">

That meandering curve is a **random walk**: each day adds 200 new riders onto the existing pile, so the z-score drifts smoothly instead of resetting from zero. Stopping at Day 7 catches the lucky crest and misses the drift back toward zero.

=== step === quiz
## Check: Spot the Peeking Trap

Priya's Day 7 calculation was completely accurate (`z = 2.06`, `p = 0.039`). Both screens had the exact same true 20% renewal rate. Why did stopping on Day 7 produce a false alarm?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Giving random noise 20 daily chances to drift past 1.96 turns a 5% single-day error rate into a much larger chance of declaring a fake win.", "no":"The Day 7 math and two-sided test were valid for a single fixed check. What changed is that Priya checked every day and stopped on the first lucky crossing."}
- The pooled z-score formula cannot be used on proportions near 20%.
- Checking repeatedly gave random noise many chances to wander past 1.96, and stopping locked in the spike.
- Running 200 riders per arm per day is too noisy for a 20-day experiment to ever hold 5% error.
::hint Ask whether the mistake was inside the Day 7 formula or in the decision rule of stopping on the first small p-value.

=== step === quiz
## Check: Estimate the Day 20 False-Alarm Rate

Slide to your best estimate of the false-alarm rate when a team runs a zero-effect A/B test with 20 daily peeks, stopping at the first p-value below 0.05.

::slider-guess {"gate":true, "min":0, "max":70, "step":1, "start":5, "answer":24, "tol":5, "label":"False alarms over 20 daily peeks", "unit":"%", "ok":"Spot on. In the next step, 4,000 simulated 20-day A/A tests land at 23.6% (nearly 1 in 4) false alarms.", "no":"Not quite. A single day has a 5% false-alarm rate, and 20 daily checks push that risk well past 5% while staying below 30%."}
::hint It is more than four times the 5% target, yet below 30%.

=== step === concept
## Measuring the Cost of Daily Peeking

One ghost win could be luck. Below, we simulate 4,000 30-day A/A tests (`set.seed(101)`) where both arms truly renew at 20%, stopping when `abs(z)` first exceeds `1.96`.

We fill `first_hit` using `rep()` with `Inf` (never crossed), check `any(abs(z) > 1.96)` (`TRUE` if any day crossed), and store rates with `numeric()`. Then `mean(first_hit <= d)` gives the false-alarm share by day `d` (`mean()` counts `TRUE` as 1 and `FALSE` as 0).

```r
# Measure false-alarm rate across 4,000 simulated A/A tests with daily peeking
set.seed(101)
n_sims <- 4000
first_hit <- rep(Inf, n_sims)
n_cum <- (1:30) * 200
for (s in seq_len(n_sims)) {
  c_cum <- cumsum(rbinom(30, 200, 0.20))
  t_cum <- cumsum(rbinom(30, 200, 0.20))
  pp <- (c_cum + t_cum) / (2 * n_cum)
  z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * pp * (1 - pp) / n_cum)
  if (any(abs(z) > 1.96)) first_hit[s] <- which(abs(z) > 1.96)[1]
}
days_checked <- c(1, 2, 5, 10, 20, 30)
rates <- numeric(length(days_checked))
for (i in seq_along(days_checked)) rates[i] <- round(mean(first_hit <= days_checked[i]) * 100, 1)
data.frame(days = days_checked, false_alarm_pct = rates)
#>   days false_alarm_pct
#> 1    1             5.0
#> 2    2             7.8
#> 3    5            13.3
#> 4   10            18.4
#> 5   20            23.6
#> 6   30            26.6
```

Checking once (`days = 1`) holds at `5.0%`, as does checking once at Day 20 (`4,000` riders per arm).

Daily peeking jumps to `13.3%` in just 5 days, nearly triple the target. By Day 20, `23.6%` of zero-effect tests raise a false alarm, and Day 30 hits `26.6%`: over 1 in 4 fake wins.

=== step === concept
## Explore the Peeking Curve

Toggle between the bar and line views below to inspect the exact simulated false-alarm rates from those 4,000 A/A tests. Notice how steeply the risk jumps during the first 10 daily peeks, then keeps climbing more gently out to Day 30.

::widget chart-plotter {"data":[{"x":1,"y":5.0},{"x":2,"y":7.8},{"x":5,"y":13.3},{"x":10,"y":18.4},{"x":20,"y":23.6},{"x":30,"y":26.6}],"geoms":["bar","line"],"x":"days_checked","y":"false_alarm_pct"}

At `days_checked = 1` (a single fixed check with zero peeking), the false-alarm rate sits cleanly at `5.0%`. Adding daily peeks turns a 5% guarantee into a `23.6%` hazard by Day 20 and `26.6%` by Day 30.

=== step === tryit
## Try It: Count False Alarms at Day 10

Complete the two blanks to simulate 1,000 ten-day A/A tests (`set.seed(12)`), starting with `logical(n_sims)` (which creates a vector filled with `FALSE`). Record `TRUE` in `false_alarm[s]` whenever any day crosses `1.96` in either direction using `any()` and `abs()`, then compute the percentage of runs with a false alarm using `mean()`.

```r
# Simulate 1,000 ten-day A/A tests and count false alarms at |z| > 1.96
set.seed(12)
n_sims <- 1000
n_cum <- (1:10) * 200
false_alarm <- logical(n_sims)
for (s in seq_len(n_sims)) {
  c_cum <- cumsum(rbinom(10, 200, 0.20))
  t_cum <- cumsum(rbinom(10, 200, 0.20))
  pp <- (c_cum + t_cum) / (2 * n_cum)
  z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * pp * (1 - pp) / n_cum)
  false_alarm[s] <- ____
}
round(____ * 100, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*false_alarm[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*false_alarm[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*false_alarm[ \\t]*\\x5B[^\\]\\n]*\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*false_alarm[ \\t]*\\x5B[^\\]\\n]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*false_alarm[ \\t]*\\x5B[^\\]\\n]*\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*false_alarm[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*s[ \\t]*in[ \\t]*(?:(?:base::)?seq_len[ \\t]*[(][ \\t]*n_sims[ \\t]*[)]|1[ \\t]*:[ \\t]*n_sims)[ \\t]*[)][ \\t]*\\{[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*(?:[^#{}\\n]*;)?[ \\t]*|(?:[^#{}\\n]*;[ \\t]*)?)false_alarm[ \\t]*\\x5B[ \\t]*s[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:base::)?any[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:abs[(][ \\t]*z[ \\t]*[)][ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])|(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*<=?[ \\t]*abs[(][ \\t]*z[ \\t]*[)])[ \\t]*[)]|(?:abs[(][ \\t]*z[ \\t]*[)][ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])|(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*<=?[ \\t]*abs[(][ \\t]*z[ \\t]*[)])|(?:[(][ \\t]*z[ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*[)]|z[ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)]))[ \\t]*\\|[ \\t]*(?:[(][ \\t]*z[ \\t]*<=?[ \\t]*-(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*[)]|z[ \\t]*<=?[ \\t]*-(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)]))|(?:[(][ \\t]*z[ \\t]*<=?[ \\t]*-(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*[)]|z[ \\t]*<=?[ \\t]*-(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)]))[ \\t]*\\|[ \\t]*(?:[(][ \\t]*z[ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])[ \\t]*[)]|z[ \\t]*>=?[ \\t]*(?:1\\.960*|(?:stats::)?qnorm[(][ \\t]*(?:0?\\.975|1[ \\t]*-[ \\t]*0?\\.0(?:25|5[ \\t]*/[ \\t]*2)|0?\\.0(?:25|5[ \\t]*/[ \\t]*2)[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*F(?:ALSE)?)[ \\t]*[)])))[ \\t]*[)][ \\t]*(?:(?:;[^#{}\\n]*)?(?:#[^\\n]*)?\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*|(?:;[^#{}\\n]*)?)[}])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?round[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)])[ \\t]*\\*[ \\t]*100|100[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)]))[ \\t]*[)]|(?:(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)])[ \\t]*\\*[ \\t]*100|100[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*false_alarm[ \\t]*[)])))[ \\t]*,[ \\t]*1[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Running that gives 19.2% false alarms in just 10 days of peeking, almost four times the 5% target.", "no":"Use any() with abs(z) above 1.96 for the first blank so both directions count, and mean(false_alarm) for the second blank to get the proportion of TRUE runs."}
::hint Wrap the two-sided comparison inside any() because z holds 10 daily values per run.
::hint In R, mean() on a logical TRUE/FALSE vector returns the fraction of TRUE entries.
::solution
```r
# Simulate 1,000 ten-day A/A tests and count false alarms at |z| > 1.96
set.seed(12)
n_sims <- 1000
n_cum <- (1:10) * 200
false_alarm <- logical(n_sims)
for (s in seq_len(n_sims)) {
  c_cum <- cumsum(rbinom(10, 200, 0.20))
  t_cum <- cumsum(rbinom(10, 200, 0.20))
  pp <- (c_cum + t_cum) / (2 * n_cum)
  z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * pp * (1 - pp) / n_cum)
  false_alarm[s] <- any(abs(z) > 1.96)
}
round(mean(false_alarm) * 100, 1)
```

=== step === concept
## Why Peeking Is Not Coin Flips

The middle column below repeats our 4,000-run simulation from earlier (your 1,000-run Day 10 exercise landed right beside it at `19.2%`).

<img src="www/lesson-diagrams/A-B-Tests-and-the-Cost-of-Peeking/cumulative-pass-stack.webp" alt="Thick stack of tan and emerald commuter bike-share pass cards bound by a dark charcoal strap inside a dock cradle, with one thin amber card hovering slightly above" data-caption="Daily checks reuse yesterday's locked pass cards (tan and emerald) plus a thin fresh slice (amber), linking consecutive results." class="lesson-intuition-img">

If 20 checks used completely fresh riders, each stays calm 95% of the time, so all 20 stay quiet with chance `0.95^20`, leaving a `1 - 0.95^20 = 64.2%` chance of at least one false alarm (where `d` is the number of checks).

| Daily peeks | Simulated A/A peeking | Independent formula (1 - 0.95^d) |
|---|---|---|
| 5 days | 13.3% | 22.6% |
| 10 days | 18.4% | 40.1% |
| 20 days | 23.6% | 64.2% |
| 30 days | 26.6% | 78.5% |

Day 10 uses all 1,800 riders per arm from Day 9 plus only 200 fresh ones, so 90% of its data is identical to yesterday. Because consecutive days are heavily correlated, the z-score moves in small linked steps rather than making fresh random jumps.

Even so, `23.6%` is far above `5%`. Knowing the exact number from simulation prevents a costly mistake in both directions: never assume peeking stays near 5%, and never assume naive coin-flip math matches a running test.

=== step === quiz
## Check: Correlated vs Independent Peeks

Why does checking a running A/B test every day for 20 days produce about 24% false alarms instead of 64.2%?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly. Each new day shares most of its riders with the day before, so successive z-scores are strongly linked rather than independent draws.", "no":"Look at how cumulative counts work: Day 20 contains every rider from Days 1 through 19, so the daily checks are tightly correlated rather than independent."}
- Each day keeps all previous riders, so consecutive z-scores are strongly correlated instead of independent.
- The 5% threshold automatically adjusts upward as the sample size grows from 200 to 4,000.
- The binomial distribution guarantees fewer than 25% false alarms regardless of how many days you test.
::hint Ask how much of Day 10's data was already sitting inside Day 9's test.

=== step === concept
## How Planned Looks Fix the Error Rate

Teams do not want to fly blind for 20 days when a new feature might be a runaway hit (or badly broken). A **group sequential design** solves this cleanly: commit before launch to a small number of **planned interim looks** (`K`) and raise the z-cutoff so combined false alarms across all `K` looks stay at `5%`.

For `K = 4` equally spaced looks (Days 5, 10, 15, and 20, adding 1,000 riders per arm each time), two classic rules from standard tables supply the cutoffs `2.361` and `2.024` (which we will verify in base R shortly):

- **Pocock boundary**: use the exact same stricter cutoff at every look (`abs(z)` above `2.361`, single-look `p = 0.018`).
- **O'Brien-Fleming boundary**: demand extreme evidence early and relax toward the end using `c_OBF / sqrt(k / K)`, where `k = 1, ..., K` is the current look number (so `k / K` is the fraction of planned data collected so far) and `c_OBF = 2.024` is tuned for `K = 4` looks.

| Look | Day | Calculation | O'Brien-Fleming cutoff | Single-look p-value |
|---|---|---|---|---|
| 1 of 4 | Day 5 | `2.024 / sqrt(1 / 4)` | 4.05 | 0.00005 |
| 2 of 4 | Day 10 | `2.024 / sqrt(2 / 4)` | 2.86 | 0.0042 |
| 3 of 4 | Day 15 | `2.024 / sqrt(3 / 4)` | 2.34 | 0.019 |
| 4 of 4 | Day 20 | `2.024 / sqrt(4 / 4)` | 2.02 | 0.043 |

Notice the single-look p-values sum past `0.05` (`0.066` for O'Brien-Fleming; `0.072` for Pocock at `0.018` per look): because consecutive looks share overlapping riders, the combined chance of crossing at any look still holds at `5%`.

=== step === concept
## Seeing All Three Boundaries Together

Below, compare the flat Naive `1.96` cutoff, flat Pocock `2.36`, and descending O'Brien-Fleming curve side by side across all four planned looks.

<img src="www/lesson-diagrams/A-B-Tests-and-the-Cost-of-Peeking/sequential-boundaries.svg" alt="Chart of stopping cutoffs across four planned looks comparing flat Naive 1.96, flat Pocock 2.36, and descending O'Brien-Fleming 4.05 to 2.02, with Priya's A/A run staying safely below both sequential lines" class="lesson-diagram">

Priya's Day 7 noise spike (`z = 2.06`) is not even checked under this 4-look schedule. At Days 5, 10, 15, and 20, her A/A test (`abs(z) = 1.22, 1.32, 0.26, 0.22`) stays well inside both boundaries.

=== step === quiz
## Check: Match Each Look Rule

Pair each testing plan with the rule that describes it.

::match {"gate":true, "prompt":"Match each testing plan to its cutoff behavior across a 20-day experiment.", "pairs":[["Fixed horizon (one look)","Tests once at Day 20 using 1.96; holds 5% error with no early stops"],["Pocock (4 looks)","Uses 2.36 at every planned look; easier early stop, stiffer Day 20 cutoff"],["O'Brien-Fleming (4 looks)","Starts at 4.05 on Day 5 and relaxes to 2.02 at Day 20, closest to a fixed test"]], "ok":"Clean match. The difference between Pocock and O'Brien-Fleming comes down to whether you spend your 5% error budget evenly or save it for the final look.", "no":"Compare the Day 5 and Day 20 cutoffs: Pocock stays flat at 2.36, O'Brien-Fleming starts very strict at 4.05 and ends near 2.02, and fixed horizon only looks once."}
::hint Remember which rule drops sharply from Look 1 to Look 4, and which one stays flat across all four looks.

=== step === concept
## Feel Why Stricter Cutoffs Protect Alpha

Drag the cutoff slider below to see how fast the single-look two-sided p-value shrinks as you tighten the z-boundary. Because the slider moves in `0.05` increments, test these nearby stops:

- `2.00` (right beside Naive `1.96` and O'Brien-Fleming Look 4 `2.02`): `p = 0.046`
- `2.35` (right beside Pocock `2.361` and O'Brien-Fleming Look 3 `2.34`): `p = 0.019`
- `2.85` (right beside O'Brien-Fleming Look 2 `2.86`): `p = 0.004`
- `4.05` (O'Brien-Fleming Look 1): `p = 0.000` (rounded from `0.00005`)

::widget null-distribution {"tails":2,"max":4.5,"start":2.0,"label":"Interim z-cutoff"}

That shrinking tail area is how sequential designs limit early error: O'Brien-Fleming leaves almost all false-alarm risk for later looks, so the final Day 20 door stays almost as wide open (`2.02`) as a fixed test (`1.96`).

=== step === concept
## Why Standardized Sums Mimic Sequential z-Scores

Earlier we took `2.361` and `2.024` from standard tables. Next we will verify both constants in base R.

Four equal 5-day batches add four independent standard-normal steps (`rnorm(4)` draws four bell-curve numbers). Summing the first `k` steps adds their variances up to `k`, so dividing by `sqrt(1:4)` puts every look back on the `z`-scale (variance 1 at every look):

```r
# Trace one 4-look standardized sum under zero true effect
set.seed(7)
steps <- rnorm(4)
z_walk <- cumsum(steps) / sqrt(1:4)
round(z_walk, 3)
#> [1]  2.287  0.771  0.229 -0.008
```

In this single four-look draw, `z_walk` peaks at `2.287` on Look 1 (above a naive `1.96` cutoff, yet below Pocock's `2.361` and O'Brien-Fleming's `4.05`), then settles through `0.771` and `0.229` to `-0.008` on Look 4. Its largest magnitude across all four looks is `max(abs(z_walk)) = 2.287`.

To lock overall error at `5%`, we track `max(abs(z))` across simulated runs: keeping that max below a constant `c` means zero false stops at any look, so its 95th percentile gives the cutoff.

For O'Brien-Fleming, define `info <- (1:4) / 4` as the fraction of data collected so far. Multiplying both sides of `abs(z_k) > c / sqrt(k / 4)` by `sqrt(k / 4)` gives `abs(z_k) * sqrt(k / 4) > c`, isolating `c` on the right so we can take its 95th percentile directly on the next slide.

=== step === concept
## Verifying Pocock and O'Brien-Fleming in R

Now we repeat that four-look walk `10,000` times (`set.seed(7)`) and take the 95th percentile with `quantile(..., 0.95)`. The exact published constants (`2.361` and `2.024`) come from standard tables (Jennison and Turnbull, 2000).

```r
# Verify K = 4 Pocock (2.361) and O'Brien-Fleming (2.024) constants in base R
set.seed(7)
m_runs <- 10000
max_poc <- numeric(m_runs)
max_obf <- numeric(m_runs)
info <- (1:4) / 4
for (i in seq_len(m_runs)) {
  z <- cumsum(rnorm(4)) / sqrt(1:4)
  max_poc[i] <- max(abs(z))
  max_obf[i] <- max(abs(z) * sqrt(info))
}
poc_c <- unname(quantile(max_poc, 0.95))
obf_c <- unname(quantile(max_obf, 0.95))
round(c(pocock_c = poc_c, obf_c = obf_c), 3)
#> pocock_c    obf_c 
#>    2.360    2.023 
```

From 10,000 simulated four-look walks, base R reproduces `2.360` (against the published `2.361`) and `2.023` (against `2.024`). Only 5% of zero-effect runs ever exceed those numbers across all four looks combined.

=== step === quiz
## Check: Predict an O'Brien-Fleming Cutoff

Without running R, what will this one-line expression print?

::predict {"correct":1, "gate":true, "code":"round(2.024 / sqrt(c(1, 4) / 4), 2)", "ok":"Correct. At look 1 of 4, sqrt(0.25) is 0.5, so dividing doubles 2.024 to 4.05. At look 4 of 4, sqrt(1) is 1, leaving 2.02.", "no":"Plug in the two values one at a time: c(1, 4) / 4 gives 0.25 and 1.00, whose square roots are 0.5 and 1.0."}
- 4.05 and 2.02
- 2.02 and 4.05
- 2.36 and 2.36
- 1.01 and 2.02
::hint Dividing a number by 0.5 makes it twice as large.

=== step === concept
## Testing Both Rules Under Zero Effect

Now let us check all three rules, Fixed (one look at Day 20), Pocock (4 looks at `2.361`), and O'Brien-Fleming (4 looks at `2.024 / sqrt(k / 4)`), on 3,000 simulated 20-day A/A tests (`p1 = 0.20`, the treatment arm's true renewal rate matching control).

We wrap the simulation in `run_plan(p1, look_days, bounds)`. Calling `set.seed(55)` inside tests all three rules on the exact same 3,000 rider streams.

Inside the loop, `abs(z[look_days]) > bounds` checks only the scheduled look days against their cutoffs, `length(hits) > 0` checks whether any look crossed, and `look_days[hits[1]]` turns the first matching look index back into its calendar day. Finally, `logical(n_sims)` starts at `FALSE` and `rbind()` stacks the three summaries.

```r
# Compare Fixed, Pocock, and O'Brien-Fleming when true lift is zero (p1 = 0.20)
run_plan <- function(p1, look_days, bounds) {
  set.seed(55)
  n_sims <- 3000
  n_cum <- (1:20) * 200
  stopped <- logical(n_sims)
  stop_day <- rep(20, n_sims)
  for (s in seq_len(n_sims)) {
    c_cum <- cumsum(rbinom(20, 200, 0.20))
    t_cum <- cumsum(rbinom(20, 200, p1))
    pp <- (c_cum + t_cum) / (2 * n_cum)
    z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * pp * (1 - pp) / n_cum)
    hits <- which(abs(z[look_days]) > bounds)
    if (length(hits) > 0) {
      stopped[s] <- TRUE
      stop_day[s] <- look_days[hits[1]]
    }
  }
  c(reject = round(mean(stopped) * 100, 1),
    avg_day = round(mean(stop_day), 1),
    early = round(mean(stop_day < 20) * 100, 1))
}
looks4 <- c(5, 10, 15, 20)
rbind(
  Fixed  = run_plan(0.20, 20, 1.96),
  Pocock = run_plan(0.20, looks4, rep(2.361, 4)),
  OBF    = run_plan(0.20, looks4, 2.024 / sqrt((1:4) / 4))
)
#>        reject avg_day early
#> Fixed     5.1    20.0   0.0
#> Pocock    4.8    19.5   4.1
#> OBF       5.0    19.9   1.9
```

All three plans restore the overall false-alarm rate right back to 5%: Fixed `5.1%`, Pocock `4.8%`, and O'Brien-Fleming `5.0%` (tiny wobble around `5.0%` comes from 3,000 finite simulations). Compare that to `23.6%` when peeking every day! Also note O'Brien-Fleming falsely stops early only `1.9%` of the time, less than half of Pocock's `4.1%`.

=== step === concept
## Simulating Power and Early Stopping

Controlling false alarms is only half the job. A good test also needs **power** (the chance of catching a real lift) and the ability to stop early when an effect is massive. Below we run the same `run_plan()` simulation on a moderate lift (`p1 = 0.225`, +2.5 percentage points) and a massive lift (`p1 = 0.250`, +5.0 percentage points).

```r
# Compare power and early stopping on moderate (+2.5 pp) and massive (+5.0 pp) lifts
run_plan <- function(p1, look_days, bounds) {
  set.seed(55)
  n_sims <- 3000
  n_cum <- (1:20) * 200
  stopped <- logical(n_sims)
  stop_day <- rep(20, n_sims)
  for (s in seq_len(n_sims)) {
    c_cum <- cumsum(rbinom(20, 200, 0.20))
    t_cum <- cumsum(rbinom(20, 200, p1))
    pp <- (c_cum + t_cum) / (2 * n_cum)
    z <- (t_cum / n_cum - c_cum / n_cum) / sqrt(2 * pp * (1 - pp) / n_cum)
    hits <- which(abs(z[look_days]) > bounds)
    if (length(hits) > 0) {
      stopped[s] <- TRUE
      stop_day[s] <- look_days[hits[1]]
    }
  }
  c(reject = round(mean(stopped) * 100, 1),
    avg_day = round(mean(stop_day), 1),
    early = round(mean(stop_day < 20) * 100, 1))
}
looks4 <- c(5, 10, 15, 20)
poc <- rep(2.361, 4)
obf <- 2.024 / sqrt((1:4) / 4)
rbind(
  Mod_Fixed  = run_plan(0.225, 20, 1.96),
  Mod_Pocock = run_plan(0.225, looks4, poc),
  Mod_OBF    = run_plan(0.225, looks4, obf),
  Big_Fixed  = run_plan(0.250, 20, 1.96),
  Big_Pocock = run_plan(0.250, looks4, poc),
  Big_OBF    = run_plan(0.250, looks4, obf)
)
#>            reject avg_day early
#> Mod_Fixed    78.0    20.0   0.0
#> Mod_Pocock   69.5    14.5  55.6
#> Mod_OBF      77.0    16.5  52.4
#> Big_Fixed   100.0    20.0   0.0
#> Big_Pocock   99.9     7.2  99.3
#> Big_OBF     100.0    10.5  99.3
```

At `+2.5 pp`, Pocock drops to `69.5%` power while O'Brien-Fleming holds at `77.0%`; at `+5.0 pp`, O'Brien-Fleming still stops at an average of `10.5` days. Next, let us line up all nine rows together so the full trade-off between power, speed, and final cutoffs jumps right out.

=== step === concept
## Comparing Power, Speed, and Final Cutoffs

Here is the full picture across all three true renewal rates (control `p0 = 0.20`):

| True lift | Plan | Reject rate | Avg stop day | Stopped early |
|---|---|---|---|---|
| 0.0 pp (p1 = 0.20) | Fixed | 5.1% | 20.0 | 0.0% |
| 0.0 pp (p1 = 0.20) | Pocock | 4.8% | 19.5 | 4.1% |
| 0.0 pp (p1 = 0.20) | O'Brien-Fleming | 5.0% | 19.9 | 1.9% |
| +2.5 pp (p1 = 0.225) | Fixed | 78.0% | 20.0 | 0.0% |
| +2.5 pp (p1 = 0.225) | Pocock | 69.5% | 14.5 | 55.6% |
| +2.5 pp (p1 = 0.225) | O'Brien-Fleming | 77.0% | 16.5 | 52.4% |
| +5.0 pp (p1 = 0.25) | Fixed | 100.0% | 20.0 | 0.0% |
| +5.0 pp (p1 = 0.25) | Pocock | 99.9% | 7.2 | 99.3% |
| +5.0 pp (p1 = 0.25) | O'Brien-Fleming | 100.0% | 10.5 | 99.3% |

Look closely at the three **+2.5 pp** rows. Pocock drops power by **8.5 percentage points** (`69.5%` vs `78.0%`) because its final Day 20 cutoff (`2.361`) stays stiff (vs `2.024` for O'Brien-Fleming and `1.96` for Fixed).

O'Brien-Fleming loses only **1.0 percentage point** (`77.0%` vs `78.0%`). On the massive **+5.0 pp** win, it still cuts the average run nearly in half (**10.5 days vs 20.0 days**, stopping early `99.3%` of the time).

=== step === quiz
## Check: Order the Sequential Workflow

Arrange the four steps of a safe group sequential A/B test in chronological order, from planning before launch to making the call.

::reorder {"gate":true, "prompt":"Drag or move the steps into the order a team must follow.", "ok":"Right. Setting the look schedule and boundaries before launch is what keeps the overall false-alarm rate locked at 5%.", "no":"Think chronologically: you must fix the sample size and overall alpha first, then plan K, then compute boundaries, and only then check data."}
- Fix the baseline rate, sample size per arm, and overall alpha = 0.05 before launch
- Pick the fixed number of planned interim looks K (for example, Days 5, 10, 15, and 20)
- Choose boundaries (Pocock or O'Brien-Fleming) that hold combined false alarms at 5%
- Stop early only when abs(z) crosses the scheduled boundary at a planned look
::hint Boundaries can only be chosen after you decide how many planned looks K you will take.

=== step === quiz
## Check: Which Statements Hold?

Select every statement that is true based on our simulations of `K = 4` looks.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. O'Brien-Fleming makes early false stops very rare with a 4.05 cutoff on Day 5 while preserving nearly all of a fixed test's power at Day 20.", "no":"Check each claim against the table: daily peeking at 1.96 inflates error to 23.6%, and Pocock (2.36) is less conservative at Look 1 than O'Brien-Fleming (4.05)."}
- With K = 4 looks, O'Brien-Fleming demands abs(z) above 4.05 at Look 1, making early false alarms very rare.
- Peeking every day at 1.96 holds overall false alarms at 5% as long as each individual p-value is computed accurately.
- Both Pocock and O'Brien-Fleming hold false alarms near 5%, and O'Brien-Fleming preserves more power at Day 20.
- Pocock sets a stricter cutoff at Look 1 than O'Brien-Fleming does.
::hint Compare Look 1 values (2.36 vs 4.05) and final power on the +2.5 pp lift (69.5% vs 77.0%).

=== step === concept
## Choosing Between Fixed, Pocock, and O'Brien-Fleming

Use this quick decision table before your next launch at Crestline Bikes (or any A/B test):

| Design | Best when | Early stopping | Power cost at Day 20 |
|---|---|---|---|
| Fixed horizon | Traffic is cheap, timeline is short, no urgent early stop | None | Baseline (0.0 pp loss) |
| Pocock | Catching a big effect at the very first look matters most | Fastest (avg 7.2 d on +5 pp) | Noticeable (~8.5 pp loss at K = 4) |
| O'Brien-Fleming | Default for most product tests: want early wins without hurting power | Strong (avg 10.5 d on +5 pp) | Tiny (~1.0 pp loss at K = 4) |

One strict rule keeps the 5% guarantee intact: **stick to the planned look schedule**. Checking unscheduled days adds extra opportunities to cross and breaks the math again. Lock your look schedule and boundaries in before launch.

=== step === tryit
## Try It: Compute O'Brien-Fleming Cutoffs

Suppose a strong launch at Crestline Bikes shows `z = 2.65` (`p = 0.008`) at Look 1 (Day 5) of a planned `K = 4` O'Brien-Fleming test (`c_obf = 2.024`). Compute all four cutoffs in `obf_bounds` using `sqrt()`, then write a two-sided check `stop_now` using `abs()` and `obf_bounds[1]` to test whether Priya can stop on Day 5.

```r
# Compute K = 4 O'Brien-Fleming cutoffs and test Priya's Day 5 z = 2.65
c_obf <- 2.024
looks <- 1:4
z_day5 <- 2.65
obf_bounds <- ____
stop_now <- ____
round(obf_bounds, 2)
stop_now
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*obf_bounds[ \\t]*\\x5B[^\\]\\n]*\\x5D\\x5D?[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*(c_obf|looks|z_day5|obf_bounds|stop_now)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*stop_now[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bobf_bounds\\b(?:[^\\n#]*[;}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*obf_bounds[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*obf_bounds[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:c_obf|2\\.0240*)[ \\t]*(?:/[ \\t]*(?:sqrt[(][ \\t]*(?:(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*/[ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])|0?\\.25[ \\t]*\\*[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])|(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*\\*[ \\t]*0?\\.25)[ \\t]*[)]|[(][ \\t]*(?:(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*/[ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])|0?\\.25[ \\t]*\\*[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])|(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*\\*[ \\t]*0?\\.25)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|\\*[ \\t]*(?:sqrt[(][ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])[ \\t]*/[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])[ \\t]*/[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)]|(?:c_obf|2\\.0240*)[ \\t]*(?:/[ \\t]*(?:sqrt[(][ \\t]*(?:(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*/[ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])|0?\\.25[ \\t]*\\*[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])|(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*\\*[ \\t]*0?\\.25)[ \\t]*[)]|[(][ \\t]*(?:(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*/[ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])|0?\\.25[ \\t]*\\*[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])|(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*\\*[ \\t]*0?\\.25)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|\\*[ \\t]*(?:sqrt[(][ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])[ \\t]*/[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:4(?:\\.0*)?|(?:max|length)[(][ \\t]*looks[ \\t]*[)])[ \\t]*/[ \\t]*(?:looks|[(]?1[ \\t]*:[ \\t]*4[)]?|c[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*,[ \\t]*4[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*stop_now[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:abs[(][ \\t]*(?:z_day5|2\\.650*)[ \\t]*[)][ \\t]*>=?[ \\t]*obf_bounds[ \\t]*(?:\\x5B\\x5B[ \\t]*1L?[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*1L?[ \\t]*\\x5D)|obf_bounds[ \\t]*(?:\\x5B\\x5B[ \\t]*1L?[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*1L?[ \\t]*\\x5D)[ \\t]*<=?[ \\t]*abs[(][ \\t]*(?:z_day5|2\\.650*)[ \\t]*[)])[ \\t]*[)]|(?:abs[(][ \\t]*(?:z_day5|2\\.650*)[ \\t]*[)][ \\t]*>=?[ \\t]*obf_bounds[ \\t]*(?:\\x5B\\x5B[ \\t]*1L?[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*1L?[ \\t]*\\x5D)|obf_bounds[ \\t]*(?:\\x5B\\x5B[ \\t]*1L?[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*1L?[ \\t]*\\x5D)[ \\t]*<=?[ \\t]*abs[(][ \\t]*(?:z_day5|2\\.650*)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Right. obf_bounds prints 4.05, 2.86, 2.34, 2.02, and stop_now returns FALSE. Even with p = 0.008 on Day 5, the test keeps running until Look 2 on Day 10.", "no":"Divide c_obf by sqrt(looks / 4) to build obf_bounds, then compare abs(z_day5) against obf_bounds[1] using the greater-than operator."}
::hint Remember the O'Brien-Fleming formula divides c_obf by the square root of the fraction of data seen so far (looks / 4).
::hint Compare the absolute value of z_day5 to the first entry of obf_bounds using obf_bounds[1].
::solution
```r
# Compute K = 4 O'Brien-Fleming cutoffs and test Priya's Day 5 z = 2.65
c_obf <- 2.024
looks <- 1:4
z_day5 <- 2.65
obf_bounds <- c_obf / sqrt(looks / 4)
stop_now <- abs(z_day5) > obf_bounds[1]
round(obf_bounds, 2)
stop_now
```

=== step === quiz
## Check: Pick the Right Boundary Rule

Fill in the two boundary names to summarize how planned looks protect `alpha = 0.05`.

::fill-blank {"gate":true, "prompt":"With four planned looks, ___ sets an equal stricter cutoff at every look, while ___ sets a very strict early cutoff so the final look stays close to 1.96.", "blanks":["Pocock","O'Brien-Fleming"], "bank":["Pocock","O'Brien-Fleming","Daily peeking","Fixed horizon"], "ok":"Exactly. Pocock keeps every cutoff equal at 2.361, while O'Brien-Fleming starts at 4.05 and ends at 2.02.", "no":"One rule uses the exact same cutoff at every look (2.361), and the other drops steeply from 4.05 to 2.02."}
::hint The hyphenated rule is the one whose cutoff gets easier as more riders arrive.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Jennison, C. and Turnbull, B. W. (2000). [Group Sequential Methods with Applications to Clinical Trials](https://www.routledge.com/Group-Sequential-Methods-with-Applications-to-Clinical-Trials/Jennison-Turnbull/p/book/9780849303166). Chapman and Hall/CRC.
- Pocock, S. J. (1977). [Group sequential methods in the design and analysis of clinical trials](https://doi.org/10.1093/biomet/64.2.191). Biometrika, 64(2), 191-199.
- O'Brien, P. C. and Fleming, T. R. (1979). [A multiple testing procedure for clinical trials](https://doi.org/10.2307/2530245). Biometrics, 35(3), 549-556.
- Miller, E. (2010). [How Not To Run an A/B Test](https://www.evanmiller.org/how-not-to-run-an-ab-test.html).
- R Core Team. [stats::prop.test manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html).

=== step === complete
## You Can Design a Peek-Safe A/B Test

You saw how daily peeking pushes a 5% false-alarm promise up to 23.6% over 20 days because cumulative counts wander like a correlated random walk.

You then built and verified Pocock and O'Brien-Fleming boundaries in base R for four planned looks, confirming both hold false alarms near 5% while O'Brien-Fleming keeps fixed-sample power high and stops massive wins nearly twice as fast.
