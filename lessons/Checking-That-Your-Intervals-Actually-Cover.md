---
title: "Confidence Intervals and P-Values Lesson 4: Interval Coverage and Calibration"
description: "Audit whether a 95% confidence interval actually traps the true mean 95% of the time using repeated simulation in R."
keywords: "confidence interval coverage, calibration, simulation, t-interval, skewed data, R, replicate"
post_type: "LESSON"
curriculum_id: "4.30.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "4"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "Inference-by-Simulation-Instead-of-Formula.html"
course_next: "Standard-Errors-You-Can-Trust.html"
target_minutes: "6"
catalog_blurb: "Test whether a 95% confidence interval truly hits its target across repeated samples."
---

=== step === cover
## Interval Coverage and Calibration

<img src="www/lesson-scenes/Checking-That-Your-Intervals-Actually-Cover.svg" alt="Two kraft shipping parcels sealed with emerald tape beside an analog stopwatch" class="lesson-scene-img">

Every shift at a small fulfillment warehouse, a supervisor times 10 parcels from box pick to tape seal and reports a 95% confidence interval for the average packing time.

Most single-item orders fly off the bench in 1 to 4 minutes. A handful of fragile or custom orders stretch past 15 minutes, creating a right-skewed tail.

- If the real average packing time is 4.0 minutes, does a standard 95% t-interval on 10 skewed parcels actually trap 4.0 minutes 95% of the time?
- How can you test that label directly in R before trusting a small batch?

=== step === concept
## One Interval Versus the Recipe

Picture four shifts, each timing 10 parcels from the same right-skewed warehouse line whose true mean is 4.0 minutes:

- Shift 1 gives [1.74, 5.31] minutes (traps 4.0).
- Shift 2 gives [2.49, 7.52] minutes (traps 4.0).
- Shift 3 gives [1.62, 6.83] minutes (traps 4.0).
- Shift 4 gives [1.85, 3.97] minutes (misses below 4.0).

Looking at Shift 4 alone, nothing inside those two numbers warns you it missed. The promise behind "95%" applies to the **recipe** across many repeated samples, not to one pair of endpoints.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/packing-skew-and-coverage.svg" alt="Right-skewed parcel packing time distribution beside ten simulated 95 percent t-intervals, where eight trap 4.0 minutes and two miss below it" class="lesson-diagram">

The share of repeated intervals that trap the true value is called **empirical coverage**. When empirical coverage matches the number printed on the label (95% for a 95% interval), the recipe is **calibrated**.

=== step === quiz
## Intuition Check: Which Side Misses More Often?

Most parcels finish in 1 to 4 minutes, while rare fragile orders take 12 to 20 minutes. A small sample of 10 parcels often misses those rare fragile orders completely.

When a 95% t-interval on 10 skewed packing times misses the true mean of 4.0 minutes, which side do you expect it to miss on more often?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. A batch of 10 parcels rarely catches a long fragile order, so the sample mean and spread both look smaller than the real process, leaving the interval too far left.", "no":"Think about what happens when a small batch misses a rare 15-minute order. Both the sample average and the spread shrink, pulling the interval down."}
- Mostly above 4.0 minutes
- Equally often above and below 4.0 minutes
- Mostly below 4.0 minutes
::hint A sample of 10 usually grabs quick single-item boxes and skips the long right tail.

=== step === concept
## Simulate One Shift With a Known True Mean

To test your prediction in R, start with one shift of `n = 10` parcels whose true mean you know.

Model each parcel as 1 base minute to grab and seal a box, plus extra minutes from `rexp()`, R's right-skewed **exponential** distribution: `1 + rexp(n, rate = 1/3)`.

An exponential draw has mean and SD equal to `1 / rate`, so `rate = 1/3` gives `1 / (1/3) = 3`.

Adding the constant `1` minute shifts the mean from `3.0` to `4.0` while leaving the spread at `3.0`:

```r
# Draw one 10-parcel shift from the 1 + rexp(n, rate = 1/3) rule
set.seed(42)
n <- 10
x <- 1 + rexp(n, rate = 1/3)
round(c(mean = mean(x), sd = sd(x)), 2)
#> mean   sd 
#> 2.72 1.35
```

This single shift gives `mean = 2.72` and `sd = 1.35`, far below the true mean of `4.0` and true spread of `3.0`.

=== step === concept
## Build the 95% Interval and Test Both Ends

Next, build a two-sided 95% t-interval from that shift and check whether it traps `4.0`.

Here `se` is the standard error of the sample mean, and `0.975` leaves 2.5% in each tail for a two-sided 95% interval:

```r
# Build the 95% t-interval for this shift and test both ends
se <- sd(x) / sqrt(n)
t_cut <- qt(0.975, df = n - 1)
lo <- mean(x) - t_cut * se
hi <- mean(x) + t_cut * se
round(c(lo = lo, hi = hi), 2)
#>   lo   hi 
#> 1.76 3.69
lo <= 4 & 4 <= hi
#> [1] FALSE
```

Checking both ends with `&` matters: `lo <= 4` alone returns `TRUE` because `1.76 <= 4`, while `&` catches the upper-bound miss at `3.69` in `[1.76, 3.69]`.

Running `t.test(x)$conf.int` returns the exact same `[1.76, 3.69]` interval.

=== step === quiz
## Put the Coverage Audit in Order

Before scaling up to thousands of shifts, put the four steps of a coverage audit in the order you run them.

::reorder {"gate":true, "prompt":"Drag or move each step from first to last:", "ok":"Exactly right. You fix a known truth, draw fresh data, test whether the interval traps it, then repeat and average the hits.", "no":"Start by setting up a world where the true value is known, then move through one sample before repeating thousands of times."}
- Fix a known population rule and its true mean.
- Draw one fresh sample of size n from that population.
- Build the 95% interval and check whether both ends trap the true mean.
- Repeat thousands of times and take the share of TRUE hits.
::hint You cannot check whether an interval traps the true mean until you have both a known true mean and a sample interval.

=== step === concept
## Repeat Thousands of Times

One `FALSE` tells you nothing about calibration, just as one tails flip cannot prove a coin is bent. Wrapping the shift check in `replicate(3000, ...)` simulates 3,000 independent shifts and stores 3,000 `TRUE` or `FALSE` outcomes.

In R, `TRUE` counts as `1` and `FALSE` counts as `0`, so `mean(hits)` gives the empirical coverage directly:

```r
# Measure empirical coverage of a 95% t-interval across 3,000 shifts of n = 10
set.seed(2026)
true_mean <- 4
n <- 10
hits <- replicate(3000, {
  x <- 1 + rexp(n, rate = 1/3)
  se <- sd(x) / sqrt(n)
  t_cut <- qt(0.975, df = n - 1)
  lo <- mean(x) - t_cut * se
  hi <- mean(x) + t_cut * se
  lo <= true_mean & true_mean <= hi
})
round(mean(hits), 3)
#> [1] 0.897
```

That is **89.7%**, about 5.3 percentage points below the 95% label. Roughly 10% of shifts miss the true mean instead of 5%, double the promised error rate.

=== step === concept
## More Replicates Sharpen the Audit, Not the Interval

How steady is that `89.7%` estimate, and why run 3,000 shifts instead of 100?

Run with only 100 repetitions and two seeds (`2026` and `2027`) bounce from **93.0%** to **88.0%**.

With 3,000 repetitions, those same two seeds (`2026` and `2027`) both land at **89.7%**. Matching to the tenth is luck here, though across many seeds 3,000 runs typically wobble by only about half a percentage point.

More repetitions sharpen our *measurement* of coverage, leaving the `n = 10` t-interval's actual ~90% calibration completely unchanged.

=== step === concept
## Count Low Versus High Misses

Back on our `n = 10` right-skewed shifts, that shortfall from 95% (`89.7%` coverage, or roughly 10% misses) is not spread evenly on both sides.

Label each of the 3,000 shifts as `"low"` (entirely below 4.0), `"high"` (entirely above 4.0), or `"hit"`, then count with `table(outcome)` and divide by `length(outcome)`:

```r
# Count whether misses fall below or above the true mean of 4.0
set.seed(2026)
true_mean <- 4
n <- 10
outcome <- replicate(3000, {
  x <- 1 + rexp(n, rate = 1/3)
  se <- sd(x) / sqrt(n)
  t_cut <- qt(0.975, df = n - 1)
  lo <- mean(x) - t_cut * se
  hi <- mean(x) + t_cut * se
  if (hi < true_mean) "low" else if (lo > true_mean) "high" else "hit"
})
counts <- table(outcome)
counts
#> outcome
#> high  hit  low 
#>   13 2691  296
round(counts / length(outcome), 3)
#> outcome
#>  high   hit   low 
#> 0.004 0.897 0.099
```

Out of 3,000 shifts, **296** missed below 4.0 (`9.9%`) and only **13** missed above 4.0 (`0.4%`), more than 22 times as many low misses.

=== step === concept
## Why Missing a Fragile Order Hurts Twice

Look at two real 10-parcel shifts side by side to see why small skewed batches miss low so often:

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/why-skew-misses-low.svg" alt="Comparison of two ten-parcel samples showing that skipping a rare fragile order lowers the sample mean and shrinks the interval width so it stops short of 4.0 minutes" class="lesson-diagram">

When a small batch skips the fragile tail, it suffers twice: the sample mean lands low, and `sd(x)` shrinks so the interval turns artificially narrow around that low mean.

=== step === widget
## Explore Sixty Intervals Side by Side

Next, watch 60 simulated intervals at once. This view draws **Strongly skewed** samples from `rexp(n, rate = 1)` (mean `1`, sd `1`).

Subtracting 1 and dividing by 3 rescales our warehouse rule (`1 + rexp(n, rate = 1/3)`) to that scale. Our earlier single-shift interval `[1.76, 3.69]` and true mean `4.0` move together to `[0.25, 0.90]` and `1.0`, so coverage stays identical.

It opens on `t interval`, `Strongly skewed`, `n = 10`, hitting **55 of 60** (**92%**; 5 red low misses).

::widget ci-coverage {"method":"t","parent":"skew","n":10}

Try three quick checks:

- Switch to **Bell-shaped** (mean `0`, sd `1`) at `n = 10`: coverage jumps to **58 of 60** (**97%**).
- Back on **Strongly skewed**, drag **Sample size** from `5` (**53/60**, **88%**) to `40` (**56/60**, **93%**).
- Drag to `80`: this 60-draw batch still ties `n = 40` at **56/60** (**93%**), yet the bars turn far more even in width as larger batches dilute rare long orders.

Note: the widget's R code uses `&&`, which acts like `&` on one interval.

=== step === quiz
## Complete the Calibration Pattern

Fill in the three blanks summarizing what you just saw on right-skewed data.

::fill-blank {"gate":true, "prompt":"On a small right-skewed sample, empirical coverage of a 95% t-interval drops ___ the label, misses sit mostly on the ___ side, and coverage recovers as ___ grows.", "blanks":["below","low","sample size"], "bank":["below","above","low","high","sample size","number of replicates"], "ok":"Clean summary. Only a larger sample size fixes under-coverage; adding replicates only makes your simulation estimate more precise.", "no":"Remember the difference between simulating more shifts and collecting more parcels per shift, and recall whether most misses sat low or high."}
::hint Raising the number of replicates sharpens the measurement of coverage, not the interval itself.

=== step === concept
## Watch Coverage Recover as n Grows

Back on the warehouse rule (true mean 4 minutes), thousands of repetitions lock in a steadier curve than 60 samples can.

Below, `function(n, reps = 3000)` wraps the simulation (defaulting to 3,000 repeats) so we can swap in any sample size `n`, while `ci[1]` and `ci[2]` pull the lower and upper endpoints from `t.test(x)$conf.int`:

```r
# Compare 95% t-interval coverage across n = 10, 30, and 60 skewed parcels
t_coverage <- function(n, reps = 3000) {
  mean(replicate(reps, {
    x <- 1 + rexp(n, rate = 1/3)
    ci <- t.test(x)$conf.int
    ci[1] <= 4 & 4 <= ci[2]
  }))
}
set.seed(2026)
round(c(n10 = t_coverage(10), n30 = t_coverage(30), n60 = t_coverage(60)), 3)
#>   n10   n30   n60 
#> 0.897 0.920 0.942
```

Coverage climbs steadily as each shift catches more fragile orders: **89.7%** at `n = 10`, **92.0%** at `n = 30`, and **94.2%** at `n = 60`, approaching the 95% label.

=== step === concept
## Check a Bell-Shaped Control at n = 10

To confirm the shortfall at `n = 10` comes from skewness rather than sample size alone, run the same 3,000-shift check on a symmetric bell curve where the t-interval's assumption holds.

Here, `rnorm(10, mean = 4, sd = 3)` draws 10 values from a bell curve with mean `4` and `sd = 3`, matching the exponential packing line's true spread:

```r
# Control: bell-shaped data at n = 10 where the t assumption already holds
set.seed(2026)
round(mean(replicate(3000, {
  x <- rnorm(10, mean = 4, sd = 3)
  ci <- t.test(x)$conf.int
  ci[1] <= 4 & 4 <= ci[2]
})), 3)
#> [1] 0.944
```

Even with only 10 observations, the bell-shaped control hits **94.4%** (within 0.6 percentage points of 95%, ordinary noise across 3,000 draws). Skewness, not small `n` by itself, drove coverage down.

=== step === quiz
## What a Coverage Audit Actually Tells You

Select every statement that holds true about auditing confidence interval coverage.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right on both counts. Bigger samples improve actual coverage on skewed data, and simulation lets you check coverage because you control the true mean.", "no":"Carefully separate what changes the interval recipe (sample size) from what only reduces simulation noise (replicates), and remember one interval hides whether it hit or missed."}
- Increasing sample size n improves a 95% t-interval's actual coverage on right-skewed data.
- Increasing the number of replicates fixes an under-covering 95% t-interval at n = 10.
- Auditing empirical coverage requires knowing the true mean, which is why we simulate from a known rule.
- Looking at a single real interval like [1.85, 3.97] tells you whether its recipe is well calibrated.
::hint Re-read the difference between raising `n` and raising `reps`, and remember a single interval like `[1.85, 3.97]` looks completely ordinary on its own.

=== step === tryit
## Audit a Larger Batch Yourself

Write a coverage simulation checking a **95% t-interval** on `n = 60` right-skewed packing times drawn from `1 + rexp(n, rate = 1/3)` (true mean `4`).

Use `replicate()` with at least 1,000 repetitions (for example `2000`), and build each interval with `t.test(x)$conf.int` (or `mean()`, `sd()`, and `qt()`). Check with `<=` and `&` that `true_mean` sits inside both bounds, then average the hits with `mean()`.

```r
# Estimate 95% t-interval coverage for n = 60 skewed packing times
set.seed(123)
true_mean <- 4
n <- 60

```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)(?:[ \\t]*>[ \\t]|[^#\\n]*(?:\\brnorm\\s*[(]|\\bconf[.]level\\s*=\\s*(?!0?[.]950*(?![0-9]))[0-9.]|\\balt(?:er(?:n(?:at(?:i(?:ve?)?)?)?)?)?\\s*=\\s*[\"\\x27](?:g(?:reater)?|l(?:ess)?)[\"\\x27]|\\bqt\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,3}(?:p[ \\t]*=[ \\t]*)?(?!(?:0?[.]9750*|1[ \\t]*-[ \\t]*(?:0?[.]0250*|0?[.]050*[ \\t]*/[ \\t]*2))(?![0-9.eE])(?![ \\t]*[+\\-*/])(?![^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,3}\\blower[.]tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._])))(?!(?:0?[.]0250*|0?[.]050*[ \\t]*/[ \\t]*2)(?![0-9.eE])(?![ \\t]*[+\\-*/])[ \\t]*,[^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,3}\\blower[.]tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9._]))[0-9.]|\\bqt\\s*[(][^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,3}\\bdf[ \\t]*=[ \\t]*(?!59(?:[.]0+|L)?(?![0-9.eE])(?![ \\t]*[+\\-*/^%])|60L?[ \\t]*-[ \\t]*1(?![0-9.eE])(?![ \\t]*[+\\-*/^%]))[0-9.]|\\bqt\\s*[(][^)#\\n,]+,[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,2}(?!df[ \\t]*=)(?!lower[.]tail[ \\t]*=)(?!59(?:[.]0+|L)?(?![0-9.eE])(?![ \\t]*[+\\-*/^%])|60L?[ \\t]*-[ \\t]*1(?![0-9.eE])(?![ \\t]*[+\\-*/^%]))[0-9.]|\\brexp\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,2}(?:[^)#\\n,]*,[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,2}n[ \\t]*=[ \\t]*|(?:n[ \\t]*=[ \\t]*)?)(?!60L?(?![0-9.eE])(?![ \\t]*[+\\-*/^%]))[0-9.-])))(?![\\s\\S]*(?:^|\\n|;|\\{)[^#\\n(;]*(?:\\bn\\s*(?:<-|=)\\s*(?!60L?(?![0-9.eE])(?![ \\t]*[+\\-*/^%]))[0-9.-]|\\b(?!60L?(?![0-9.eE])(?![ \\t]*(?:[+*/^%]|-(?!>))))[0-9]+L?[ \\t]*(?:(?:[+*/^%]|-(?!>))[ \\t]*[0-9.]+)?[ \\t]*->\\s*n(?![A-Za-z0-9._])|\\btrue_mean\\s*(?:<-|=)\\s*(?!4(?:[.]0+|L)?(?![0-9.eE])(?![ \\t]*[+\\-*/^%]))[0-9.-]|\\b(?!4(?:[.]0+|L)?(?![0-9.eE])(?![ \\t]*(?:[+*/^%]|-(?!>))))[0-9]+(?:[.][0-9]+|L)?[ \\t]*(?:(?:[+*/^%]|-(?!>))[ \\t]*[0-9.]+)?[ \\t]*->\\s*true_mean(?![A-Za-z0-9._])))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(])(?:(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\bn\\s*(?:<-|=)\\s*60L?(?![0-9.eE])(?![ \\t]*[+\\-*/^%])|\\b60L?(?![0-9.eE])(?![ \\t]*(?:[+*/^%]|-(?!>)))[ \\t]*->\\s*n(?![A-Za-z0-9._])|\\brexp\\s*[(][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,2}(?:n[ \\t]*=[ \\t]*)?60L?(?![0-9.eE])(?![ \\t]*[+\\-*/^%])))|(?=[\\s\\S]*(?:^|\\n|;|\\{)[^#\\n(;]*\\b([A-Za-z][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*function\\s*[(][^)#\\n]*\\bn\\b[^)#\\n]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b\\1\\s*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?60L?(?![0-9.eE])(?![ \\t]*[+\\-*/^%])(?![ \\t]*,[ \\t]*(?:[A-Za-z][A-Za-z0-9._]*[ \\t]*=[ \\t]*)?(?:[0-9]{1,3}L?|[1-9](?:[.][0-9]+)?[eE]\\+?0*[0-2]L?)(?![0-9.eE]))))(?:(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:[1-9][0-9]{3,}(?:\\.[0-9]+|L)?|[1-9](?:\\.[0-9]+)?[eE]\\+?0*[3-9]L?|[1-9](?:\\.[0-9]+)?[eE]\\+?[1-9][0-9]+L?)(?![0-9eE.])[ \\t]*,)|(?=[\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])([A-Za-z][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*(?:[1-9][0-9]{3,}(?:\\.[0-9]+|L)?|[1-9](?:\\.[0-9]+)?[eE]\\+?0*[3-9]L?|[1-9](?:\\.[0-9]+)?[eE]\\+?[1-9][0-9]+L?)(?![0-9eE.])(?:[ \\t]*[,;)\\n#]|$))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\2(?![A-Za-z0-9._])[ \\t]*,)(?![\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])\\2(?![A-Za-z0-9._])\\s*(?:<-|=)\\s*(?:[0-9]{1,3}L?|[1-9](?:[.][0-9]+)?[eE]\\+?0*[0-2]L?)(?![0-9.eE]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:[0-9]{1,3}L?|[1-9](?:[.][0-9]+)?[eE]\\+?0*[0-2]L?)(?![0-9.eE])[ \\t]*->[ \\t]*\\2(?![A-Za-z0-9._]))|(?=[\\s\\S]*(?:^|\\n|;|\\{)[^#\\n(;]*\\b(?:[1-9][0-9]{3,}(?:\\.[0-9]+|L)?|[1-9](?:\\.[0-9]+)?[eE]\\+?0*[3-9]L?|[1-9](?:\\.[0-9]+)?[eE]\\+?[1-9][0-9]+L?)(?![0-9eE.])[ \\t]*->[ \\t]*([A-Za-z][A-Za-z0-9._]*)(?![A-Za-z0-9._]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\3(?![A-Za-z0-9._])[ \\t]*,)(?![\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])\\3(?![A-Za-z0-9._])\\s*(?:<-|=)\\s*(?:[0-9]{1,3}L?|[1-9](?:[.][0-9]+)?[eE]\\+?0*[0-2]L?)(?![0-9.eE]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:[0-9]{1,3}L?|[1-9](?:[.][0-9]+)?[eE]\\+?0*[0-2]L?)(?![0-9.eE])[ \\t]*->[ \\t]*\\3(?![A-Za-z0-9._])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*(?:[;{,=(]|<-))?[ \\t]*(?:1[ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?\\brexp[ \\t]*[(][^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,4}(?:1[ \\t]*/[ \\t]*3(?![0-9.])|0?[.]333+(?![0-9]))[^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,4}[)](?![ \\t]*(?:[+*/]|-(?!>)))|\\brexp[ \\t]*[(][^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,4}(?:1[ \\t]*/[ \\t]*3(?![0-9.])|0?[.]333+(?![0-9]))[^)#\\n]*(?:(?:#[^\\n]*)?\\n[^)#\\n]*){0,4}[)][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?[+][ \\t]*1(?![0-9.eE])(?![ \\t]*(?:[+*/]|-(?!>)))))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:t[.]test|qt)\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:^|[\\n;{,( \\t])(?:[(]?[ \\t]*(?:(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|min[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|hi|high|upper|upr|ub)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*-[ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*-[ \\t]*[^#&<>=;\\n)]+)[ \\t]*(?:<=|<(?![=-]))[ \\t]*(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])|(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])[ \\t]*(?:>=|>(?!=))[ \\t]*(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|min[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|hi|high|upper|upr|ub)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*-[ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*-[ \\t]*[^#&<>=;\\n)]+))[ \\t]*[)]?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,5}[(]?[ \\t]*(?:(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|max[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|lo|low|lower|lwr|lb)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)[ \\t]*(?:>=|>(?!=))[ \\t]*(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])|(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])[ \\t]*(?:<=|<(?![=-]))[ \\t]*(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|max[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|lo|low|lower|lwr|lb)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*[+][ \\t]*[^#&<>=;\\n)]+))[ \\t]*[)]?|[(]?[ \\t]*(?:(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|max[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|lo|low|lower|lwr|lb)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)[ \\t]*(?:>=|>(?!=))[ \\t]*(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])|(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])[ \\t]*(?:<=|<(?![=-]))[ \\t]*(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*2L?[ \\t]*\\x5d\\x5d?|max[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|lo|low|lower|lwr|lb)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*[+][ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*[+][ \\t]*[^#&<>=;\\n)]+))[ \\t]*[)]?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*){0,5}[(]?[ \\t]*(?:(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|min[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|hi|high|upper|upr|ub)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*-[ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*-[ \\t]*[^#&<>=;\\n)]+)[ \\t]*(?:<=|<(?![=-]))[ \\t]*(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])|(?:4(?:[.]0+|L)?|true_mean)(?![A-Za-z0-9._\\x5b$])[ \\t]*(?:>=|>(?!=))[ \\t]*(?:[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][$][A-Za-z][A-Za-z0-9._]*\\x5b\\x5b?[ \\t]*1L?[ \\t]*\\x5d\\x5d?|min[ \\t]*[(][^)#\\n]+[)]|(?!(?:true_mean|hi|high|upper|upr|ub)(?![A-Za-z0-9._$]))[A-Za-z][A-Za-z0-9._]*(?:[$][A-Za-z][A-Za-z0-9._]*)*(?![A-Za-z0-9._\\x5b$])(?:[ \\t]*-[ \\t]*[^#&<>=;\\n)]+)?|[A-Za-z][A-Za-z0-9._]*[(][^)#\\n]*[)][ \\t]*-[ \\t]*[^#&<>=;\\n)]+))[ \\t]*[)]?))(?:(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?replicate\\s*[(])|(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?([A-Za-z][A-Za-z0-9._]*)(?![A-Za-z0-9._])(?![ \\t]*[><=]))(?:(?=[\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])\\4(?![A-Za-z0-9._])\\s*(?:<-|=)\\s*replicate\\s*[(])|(?=[\\s\\S]*(?:^|\\n)[^#\\n]*[)][ \\t]*->[ \\t]*\\4(?![A-Za-z0-9._])))|(?=[\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])([A-Za-z][A-Za-z0-9._]*)[ \\t]*(?:\\n[ \\t]*)?\\|>[ \\t]*(?:\\n[ \\t]*)?mean[ \\t]*[(][ \\t]*[)])(?:(?=[\\s\\S]*(?:(?:^|\\n)[ \\t]*|(?:^|\\n)[^#\\n]*[ \\t;{,(])\\5(?![A-Za-z0-9._])\\s*(?:<-|=)\\s*replicate\\s*[(])|(?=[\\s\\S]*(?:^|\\n)[^#\\n]*[)][ \\t]*->[ \\t]*\\5(?![A-Za-z0-9._])))|(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:\\}[ \\t]*(?:\\n[ \\t]*)?\\)|\\breplicate[ \\t]*[(][^\\n]*\\))[ \\t]*(?:\\n[ \\t]*)?\\|>[ \\t]*(?:\\n[ \\t]*)?mean[ \\t]*[(][ \\t]*[)]))[\\s\\S]+$","gate":true,"ok":"Nice work. With set.seed(123) and 2,000 draws of n = 60, coverage lands around 93.3%, much closer to 95% than the 89.7% we saw at n = 10.","no":"Set n to 60, run at least 1,000 replicates of 1 + rexp(n, rate = 1/3) with a 95% t-interval, test both bounds around 4, average with mean(), and submit R code rather than console output."}
::hint Inside `replicate(2000, { ... })`, draw `x <- 1 + rexp(n, rate = 1/3)` and extract `ci <- t.test(x)$conf.int`.
::hint Check `ci[1] <= true_mean & true_mean <= ci[2]` as the last line inside `replicate()`, then pass the result to `mean()`.
::solution
```r
# Estimate 95% t-interval coverage for n = 60 skewed packing times
set.seed(123)
true_mean <- 4
n <- 60
hits <- replicate(2000, {
  x <- 1 + rexp(n, rate = 1/3)
  ci <- t.test(x)$conf.int
  ci[1] <= true_mean & true_mean <= ci[2]
})
round(mean(hits), 3)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: Student's t-Test (t.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)
- [R documentation: Exponential Distribution (rexp)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [R documentation: replicate and lapply](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html)
- [NIST/SEMATECH e-Handbook: Confidence Limits for the Mean](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm)

=== step === complete
## Key Takeaway

- A "95%" confidence interval is a calibration claim about the recipe that builds it, never a guarantee about one pair of numbers.
- Simulating thousands of samples from a known truth with `replicate()` and averaging `lo <= true_mean & true_mean <= hi` measures empirical coverage directly.
- On right-skewed data, a standard t-interval under-covers at `n = 10` (mostly missing low) and recovers steadily toward 95% by `n = 60`.

Next, you can look at how to build standard errors that stay trustworthy when spread changes across values or observations come in groups.
