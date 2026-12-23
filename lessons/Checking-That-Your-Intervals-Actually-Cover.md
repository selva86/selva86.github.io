---
title: "Confidence Intervals and P-Values Lesson 4: Interval Coverage and Calibration"
description: "Check whether a nominal 95% t confidence interval actually achieves 95% empirical coverage using base R simulation, and see why small skewed samples miss mostly low."
keywords: "confidence interval coverage, nominal vs empirical coverage, t.test simulation, replicate R, skewed distribution coverage, interval calibration"
curriculum_id: "4.30.4"
post_type: "LESSON"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "4"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "Inference-by-Simulation-Instead-of-Formula.html"
course_next: "Standard-Errors-You-Can-Trust.html"
lesson_access: "pro"
webr: true
mathjax: false
catalog_blurb: "Verify whether 95% intervals actually trap the true mean"
target_minutes: "12"
---

=== step === cover
## Interval Coverage and Calibration

<img src="www/lesson-scenes/Checking-That-Your-Intervals-Actually-Cover.svg" alt="Flat illustration of a tow truck, dispatch stopwatch, and clipboard showing five interval bars against a vertical target line with one bar missing low" class="lesson-scene-img">

You manage shift staffing at Harbor Road Assist, a regional roadside-assistance tow dispatch desk. Under your service contract, if the true long-run average arrival wait time exceeds **40 minutes**, you must add an extra overnight tow truck to the schedule.

To keep audits fast, your desk pulls **5 random dispatch tickets** each week and computes a 95% confidence interval for the mean wait time with `t.test()$conf.int`. Many local jump-starts take under 30 minutes, while a few highway breakdowns stretch past 90 minutes.

With a "95%" label printed on the formula, you expect your weekly interval to miss the true mean only about 5% of the time, or roughly 1 week in 20. Yet when the true average wait is actually **42 minutes**, those 5-ticket intervals miss 42 roughly **11% to 12% of the time**, and almost always on the **low** side, sometimes looking safely under 40 minutes.

How do you test whether a "95% confidence interval" actually covers the true average 95% of the time, and why does a small skewed sample fall short?

=== step === concept
## Four Weekly Audits Against a True Mean of 42

Imagine you could peek behind the curtain at Harbor Road Assist and see the true average wait time: **42 minutes**. Here are four sample 5-ticket weekly audits drawn from that skewed wait-time world:

| Week | Five wait times (min) | Sample mean | Sample sd | 95% t interval | Traps 42? |
| --- | --- | --- | --- | --- | --- |
| Week 1 | 8, 28, 12, 2, 20 | 14.0 | 10.2 | [1.3, 26.7] | No (misses low) |
| Week 2 | 62, 13, 17, 50, 30 | 34.4 | 21.1 | [8.2, 60.6] | Yes |
| Week 3 | 13, 20, 26, 52, 16 | 25.4 | 15.6 | [6.0, 44.8] | Yes |
| Week 4 | 30, 55, 12, 10, 54 | 32.2 | 21.8 | [5.1, 59.3] | Yes |

Look at Week 1. The interval `[1.3, 26.7]` looks tight and reassuring, comfortably below your 40-minute staffing limit. Yet the true mean of 42 sits completely outside it.

=== step === concept
## What 95% Promises, and What It Does Not

A single interval like `[1.3, 26.7]` never has a "95% chance" of trapping 42: either 42 is inside that interval or it is not. The percentage only makes sense as a rate across many repeated samples, which gives us two distinct terms to compare:

| Term | What It Means |
| --- | --- |
| Nominal confidence level | The advertised label (95%) printed by the formula |
| Empirical coverage | The observed share of repeated intervals that actually trap the true mean |

When a procedure is well calibrated, empirical coverage matches the nominal level. When empirical coverage drops below 95%, the formula is **overconfident** and misses more often than its label claims.

=== step === quiz
## Nominal Label vs. Empirical Coverage

You run a simulation that draws 1,000 samples of 5 tickets from a population whose true mean is 42 minutes, and builds a 95% t interval for each sample. Exactly 887 of those intervals contain 42.

Which statement is right?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The formula advertises a 95% nominal level, while the audit measures 88.7% empirical coverage.", "no":"Keep the two terms separate: nominal is the percentage written on the formula, and empirical coverage is the fraction of repeated intervals that actually trap the known true mean."}
- The nominal confidence level is 88.7% and the empirical coverage is 95%.
- The nominal confidence level is 95% and the empirical coverage is 88.7%.
- Every single one of the 1,000 intervals has an 88.7% chance of containing 42.
- The true mean 42 moved outside 113 of the intervals.
::hint Look at which number came from the formula label and which number came from counting the 1,000 simulated intervals.

=== step === concept
## Designing a Coverage Audit Loop

In real life, you never see the true population mean. In R, you can play nature: pick a known `true_mean`, simulate fresh samples from a population with that mean, and check whether each interval traps it.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/coverage-audit-loop.svg" alt="Four-stage repeated-sample coverage audit loop: fix the true mean at 42, draw a fresh sample of n waits, build a 95 percent t interval, check whether 42 lies inside, repeat thousands of times with replicate, and average the TRUE and FALSE flags" class="lesson-diagram">

Before testing skewed wait times, we will test this loop on a **bell-shaped control** to verify our loop works and confirm `t.test()` hits 95% when its bell-shaped assumption holds.

=== step === concept
## Running One Bell-Shaped Control Draw

Start with a single simulated week from that bell-shaped control using `rnorm(5, mean = true_mean, sd = 12)` (keeping simulated waits mostly positive; we will verify after testing skewed waits why the exact SD value does not change bell-shaped coverage).

We store both bounds in `ci`, where `ci[1]` is the lower bound and `ci[2]` is the upper bound, so we can check whether `true_mean` sits between them:

```r
# Run one bell-shaped 5-ticket draw and test whether the 95% CI traps 42
set.seed(3)
true_mean <- 42

x <- rnorm(5, mean = true_mean, sd = 12)
ci <- t.test(x)$conf.int
round(ci, 1)
#> [1] 27.7 47.0
#> attr(,"conf.level")
#> [1] 0.95
ci[1] <= true_mean & true_mean <= ci[2]
#> [1] TRUE
```

This single interval is `[27.7, 47.0]`. Because `42` sits between `27.7` and `47.0`, the check prints `TRUE` (covered).

=== step === concept
## Repeating the Draw 10 Times

One draw only gives a single `TRUE` or `FALSE`. Wrap the exact same lines inside `replicate(10, { ... })` to repeat the 5-ticket draw 10 times and collect 10 coverage flags. Because `mean()` treats `TRUE` as 1 and `FALSE` as 0, averaging those flags immediately gives the empirical coverage proportion:

```r
# Repeat the same 5-ticket bell-shaped audit 10 times with replicate()
set.seed(14)
true_mean <- 42

covered_10 <- replicate(10, {
  x <- rnorm(5, mean = true_mean, sd = 12)
  ci <- t.test(x)$conf.int
  ci[1] <= true_mean & true_mean <= ci[2]
})
covered_10
#>  [1]  TRUE  TRUE  TRUE FALSE  TRUE  TRUE  TRUE  TRUE  TRUE  TRUE
mean(covered_10)
#> [1] 0.9
```

Nine draws trap 42 and one draw misses (the 4th draw prints `FALSE`), giving `covered_10` an average of **0.9**. Ten repetitions is far too noisy to judge a 95% claim: a single miss drops the score from `1.0` to `0.9`. To measure coverage reliably, we need thousands of repetitions.

=== step === quiz
## Order the Coverage Audit

Put the four parts of a repeated-sample coverage audit in the order R executes them.

::reorder {"gate":true, "prompt":"Arrange the audit workflow from first to last:", "ok":"Clean order. Fix the known truth first, draw fresh data, build the interval, and finally test capture and average across repetitions.", "no":"Think about what must exist before the next line can run: you cannot build an interval before drawing a sample, and you cannot check capture before the interval exists."}
- Set the known true mean and choose a population shape.
- Draw a fresh random sample of size n from that population.
- Compute the 95% t interval using `t.test(x)$conf.int`.
- Test whether the true mean sits between `ci[1]` and `ci[2]`, then take `mean()` across repetitions.
::hint Start with the value you pretend nature handed you, and end with the summary proportion across all simulated samples.

=== step === concept
## Tracking Which Side Misses Land On

Now that you have the audit workflow in order, track not only whether an interval misses 42, but also **which side** each miss lands on, since missing low is the mistake that hides a true wait above your 40-minute limit.

Check two intervals against `true_mean = 42`: Week 1's `[1.3, 26.7]` gives `26.7 < 42`, which evaluates to `TRUE` (`miss_low`), while an interval sitting entirely above 42, like `[45.0, 68.0]`, gives `45.0 > 42`, which evaluates to `TRUE` (`miss_high`).

| Flag | R condition | Meaning |
| --- | --- | --- |
| `miss_low` | `ci[2] < true_mean` | Upper bound falls below 42 (whole interval sits too low) |
| `miss_high` | `ci[1] > true_mean` | Lower bound rises above 42 (whole interval sits too high) |

=== step === concept
## Collecting Three Flags with rowMeans()

Inside `replicate()`, return all three checks together as a named 3-vector: `c(coverage = ..., miss_low = ..., miss_high = ...)`. For three illustrative simulated weeks, stacking each run's flags side by side looks like this:

| Flag | Run 1 (hit) | Run 2 (low miss) | Run 3 (hit) | `rowMeans()` |
| --- | --- | --- | --- | --- |
| `coverage` | `TRUE` | `FALSE` | `TRUE` | 0.67 |
| `miss_low` | `FALSE` | `TRUE` | `FALSE` | 0.33 |
| `miss_high` | `FALSE` | `FALSE` | `FALSE` | 0.00 |

Because `replicate()` places every repetition side by side as a column, the output forms a 3-row matrix (one row per flag, one column per run). Calling `rowMeans()` averages across each row separately, treating `TRUE` as 1 and `FALSE` as 0.

=== step === concept
## Testing the Formula on a Bell-Shaped Baseline

Before blaming `t.test()` for Harbor Road Assist's misses, run 3,000 bell-shaped control samples (`true_mean = 42`, `sd = 12`, `n = 5`, `reps = 3000`), where every assumption behind the t formula holds:

```r
# Audit 3,000 bell-shaped samples of n = 5 and check both miss directions
set.seed(42)
true_mean <- 42
reps <- 3000

res_norm <- replicate(reps, {
  x <- rnorm(5, mean = true_mean, sd = 12)
  ci <- t.test(x)$conf.int
  c(
    coverage  = ci[1] <= true_mean & true_mean <= ci[2],
    miss_low  = ci[2] < true_mean,
    miss_high = ci[1] > true_mean
  )
})

round(rowMeans(res_norm), 3)
#>  coverage  miss_low miss_high 
#>     0.954     0.023     0.022
```

Notice the clean control result: `coverage` lands at **0.954** (right on the 0.950 target), and the misses split evenly between low (**0.023**) and high (**0.022**). When the underlying wait times really are bell-shaped, `t.test()` keeps its 95% promise even at `n = 5`, because the t cutoff widens the interval to pay for estimating `sd(x)`.

*(With 3,000 simulated weeks, the coverage rate has a small random simulation wiggle of roughly half a percentage point, so 0.954 is indistinguishable from 0.950. Also notice the three rounded numbers add to 0.999 instead of 1.000 simply from rounding each value to three decimals.)*

=== step === quiz
## Predict the Coverage Proportion

Trace this check on five intervals when the known true mean is 42. R checks each `ci_low` and `ci_high` pair side by side.

::predict {"correct":3, "gate":true, "code":"ci_low  <- c(12, 5, 22, 31, 18)\nci_high <- c(55, 36, 61, 74, 49)\nmean(ci_low <= 42 & 42 <= ci_high)", "ok":"Right. Intervals 1, 3, 4, and 5 all trap 42, while interval 2 ([5, 36]) misses low. That is 4 out of 5, or 0.8.", "no":"Check each pair (ci_low, ci_high) one at a time against 42. Count how many pairs have 42 between the lower and upper bound, then divide by 5."}
- 0.2
- 0.6
- 0.8
- 1.0
::hint Look closely at the second interval: lower bound 5, upper bound 36. Does it reach 42?

=== step === tryit
## Audit 1,000 Normal Dispatch Weeks

Complete the two blanks below to run a 1,000-sample coverage audit for 5-ticket samples from a bell-shaped population (`mean = 42`, `sd = 12`). Build each 95% t interval from `x`, and compute the empirical coverage proportion at the end.

```r
# Audit 1,000 bell-shaped 5-ticket samples for 95% t-interval coverage
set.seed(7)
true_mean <- 42
covered <- replicate(1000, {
  x <- rnorm(5, mean = true_mean, sd = 12)
  ci <- t.test(____)$conf.int
  ci[1] <= true_mean & true_mean <= ci[2]
})
mean(____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*true_mean[ \\t]*(?:<-|=)(?![=])(?![ \\t]*42(?:\\.0+)?(?![0-9A-Za-z_.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\btrue_mean\\b)|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*true_mean[ \\t]*(?:<-|=)[ \\t]*42(?:\\.0+)?(?![0-9A-Za-z_.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*\\x7b)|[\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*\\x7b[^\\x7d]*\\x7d[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b5(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?\\b12(?:\\.0+)?(?![0-9.])[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?x(?:[ \\t]*,[ \\t]*(?:conf\\.level[ \\t]*=[ \\t]*0?\\.95(?![0-9.])|mu[ \\t]*=[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|alternative[ \\t]*=[ \\t]*(?:\"|\\x27)two\\.sided(?:\"|\\x27))){0,3}[ \\t]*[)][ \\t]*(?:\\$[ \\t]*conf\\.int(?![A-Za-z0-9_.]|[ \\t]*\\x5b)|\\x5b[ \\t]*\\x5b[ \\t]*(?:\"|\\x27)conf\\.int(?:\"|\\x27)[ \\t]*\\x5d[ \\t]*\\x5d(?![A-Za-z0-9_.]|[ \\t]*\\x5b)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*|return[ \\t]*[(][ \\t]*)?(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d)[ \\t]*[)]|(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.]))[ \\t]*[)]|(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])))|(?:[(][ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.]))[ \\t]*[)]|(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d)[ \\t]*[)]|(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d)))[ \\t]*[)]|(?:(?:[(][ \\t]*(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d)[ \\t]*[)]|(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.]))[ \\t]*[)]|(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])))|(?:[(][ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.]))[ \\t]*[)]|(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*<=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d|ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d)[ \\t]*[)]|(?:ci\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*1[ \\t]*\\x5d))))[ \\t]*(?:[});]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?covered(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?covered(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$)[\\s\\S]*$", "gate":true, "ok":"Nice work. Running that in R gives 0.94, sitting right around the 0.95 nominal mark across 1,000 draws.", "no":"Pass x into t.test(x)$conf.int, and pass covered into mean(covered) to average the TRUE and FALSE flags."}
::hint The first blank is the name of the sample vector created on the line just above it.
::hint The second blank is the logical vector of 1,000 TRUE/FALSE values returned by replicate().
::solution
```r
# Audit 1,000 bell-shaped 5-ticket samples for 95% t-interval coverage
set.seed(7)
true_mean <- 42
covered <- replicate(1000, {
  x <- rnorm(5, mean = true_mean, sd = 12)
  ci <- t.test(x)$conf.int
  ci[1] <= true_mean & true_mean <= ci[2]
})
mean(covered)
```

=== step === concept
## Testing Skewed Wait Times

Now replace the bell-shaped population with a right-skewed model of Harbor Road Assist's waits from `rexp(5, rate = 1 / true_mean)`.

For an exponential distribution, both the true mean and true SD equal `1 / rate`. Setting `rate = 1 / 42` keeps the true mean at **42 minutes** and the true SD at **42 minutes**, giving mostly short jobs and occasional long tows.

Everything else in the audit stays identical: same `n = 5`, same `true_mean = 42`, same `3,000` repetitions, and the exact same `t.test(x)$conf.int` call (we will see shortly why right skew, not the larger SD, breaks coverage).

```r
# Audit 3,000 right-skewed samples of n = 5 against the same true mean 42
set.seed(42)
true_mean <- 42
reps <- 3000

res_skew <- replicate(reps, {
  x <- rexp(5, rate = 1 / true_mean)
  ci <- t.test(x)$conf.int
  c(
    coverage  = ci[1] <= true_mean & true_mean <= ci[2],
    miss_low  = ci[2] < true_mean,
    miss_high = ci[1] > true_mean
  )
})

round(rowMeans(res_skew), 3)
#>  coverage  miss_low miss_high 
#>     0.887     0.109     0.004
```

Compare those two audits side by side:

| Population (n = 5) | Coverage | Miss low (below 42) | Miss high (above 42) |
| --- | --- | --- | --- |
| Bell-shaped (`rnorm`) | 0.954 | 0.023 | 0.022 |
| Right-skewed (`rexp`) | 0.887 | 0.109 | 0.004 |

Coverage drops from **95.4%** to **88.7%**: more than double the advertised 5% miss rate (11.3% vs. 5%). Even more striking, the misses stop being symmetric: **10.9%** miss low while only **0.4%** miss high, roughly 27 times as many low misses as high misses.

=== step === quiz
## Complete the Calibration Finding

Fill in the three blanks to summarize what changed when we switched from bell-shaped waits to skewed 5-ticket waits.

::fill-blank {"gate":true, "prompt":"At n = 5 on skewed wait times, the ___ confidence level is still 95%, but the ___ coverage drops to 88.7%, and nearly all misses fall on the ___ side.", "blanks":["nominal","empirical","low"], "bank":["nominal","empirical","low","high","random"], "ok":"Spot on. The label stays 95%, actual coverage falls to 88.7%, and misses pile up on the low side.", "no":"Match each slot: the advertised level is nominal, the measured rate is empirical, and 10.9% versus 0.4% sits on the low side."}
::hint The first word names what the formula advertises; the second names what the simulation measures.
::hint Compare miss_low (0.109) with miss_high (0.004) for the third blank.

=== step === concept
## Why Small Skewed Samples Miss Low

Why did Week 1 (`c(8, 28, 12, 2, 20)`) miss 42 by such a wide margin?

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/skewed-waits-miss-low.svg" alt="Two-panel diagram showing a right-skewed exponential wait-time distribution with true mean 42 minutes on the left, and Week 1 five-ticket sample 2, 8, 12, 20, 28 with a narrow 95 percent t interval from 1.3 to 26.7 minutes missing low by 15.3 minutes on the right" class="lesson-diagram">

Let R verify those exact Week 1 numbers directly:

```r
# Inspect Week 1 to see the two effects behind a low miss
waits_wk1 <- c(8, 28, 12, 2, 20)
mean(waits_wk1)
#> [1] 14
round(sd(waits_wk1), 1)
#> [1] 10.2
round(t.test(waits_wk1)$conf.int, 1)
#> [1]  1.3 26.7
#> attr(,"conf.level")
#> [1] 0.95
```

Week 1 gives a mean of **14** minutes, a sample SD of **10.2** minutes, and a 95% t interval of **[1.3, 26.7]**, far below 42.

=== step === concept
## Two Effects Behind the Low Miss

In a small right-skewed sample like Week 1, two things go wrong at the exact same moment:

1. **The center sits too low:** Because rare long highway tows pull the mean up to 42, 5 tickets often catch only short calls. Week 1 averages **14.0 minutes**.
2. **The spread shrinks too small:** Recall `SD = mean = 42` for exponential waits. Five clustered short calls yield a sample SD of **10.2 minutes**, making the interval narrower than it should be.

| Effect | Week 1 (skewed n = 5) | Impact on 95% CI |
| --- | --- | --- |
| Low center | Sample mean 14.0 vs. true mean 42 | Pulls the interval left |
| Tiny spread | Sample SD 10.2 vs. true SD 42 | Shrinks the interval too narrow |

=== step === concept
## The Double Squeeze vs. Rare Long Tows

Those two errors hit together in what we call a **double squeeze**: the low sample mean pulls the interval left while the tiny sample SD shrinks its width. Compare Week 1 with Week 2 (which caught a 62-minute call and a 50-minute call) from our opening audit table:

| Sample | Wait times (min) | Mean | Sample SD | 95% t interval | Width | Traps 42? |
| --- | --- | --- | --- | --- | --- | --- |
| Week 1 | 8, 28, 12, 2, 20 | 14.0 | 10.2 | [1.3, 26.7] | 25.3 | No (misses low by 15.3) |
| Week 2 | 62, 13, 17, 50, 30 | 34.4 | 21.1 | [8.2, 60.6] | 52.5 | Yes |

In Week 1, the double squeeze stops the interval at **26.7 minutes**, missing 42 by **15.3 minutes** (widths in the table come from unrounded bounds).

In Week 2, catching the 62- and 50-minute tows raises the mean to 34.4 and doubles the interval width from 25.3 to 52.5 minutes, easily spanning 42. Even when an extreme breakdown pushes the sample mean above 42, the sample SD jumps sharply upward with it, so the wide interval easily reaches back down to cover 42 (`miss_high = 0.004`).

=== step === quiz
## Diagnose the Double Squeeze

Which two statements correctly explain why 5-ticket 95% t intervals from right-skewed wait times miss mostly on the low side?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Small samples of mostly short jobs pull the sample mean down and shrink the sample SD at the same time.", "no":"Look back at Week 1: t.test() still uses the t cutoff, and nothing drops long tows automatically. The issue is what happens when 5 tickets happen to contain only short waits."}
- Small samples often miss the rare long tows, pulling the sample mean well below the true mean.
- The `t.test()` function forgets to widen its t cutoff when `n = 5`, ignoring that `sd(x)` is estimated.
- Five clustered short waits produce a tiny sample SD, making the interval too narrow to reach up to the true mean.
- The `t.test()` function automatically trims values above 90 minutes before computing the interval.
::hint Remember the two things that happen inside `c(8, 28, 12, 2, 20)`: one moves the center, the other shrinks the width.

=== step === concept
## Why Larger SD Alone Does Not Break Coverage

Our exponential wait times had `SD = 42`, which is 3.5 times larger than our bell-shaped control's `sd = 12`. Could that wider spread alone explain the drop in coverage?

Suppose a bell-shaped sample with `sd = 12` lands 10 minutes below 42 and builds a 15-minute margin (covering 42).

Now stretch every ticket's distance from 42 by 3.5x (turning sd = 12 into sd = 42): that stretched draw now lands 35 minutes below 42 (3.5 x 10) with a 52.5-minute margin (3.5 x 15), still covering 42.

| Bell-Shaped SD | Sample Gap Below 42 | Margin (Half-Width) | Covers 42? |
| --- | --- | --- | --- |
| `sd = 12` | 10.0 min | 15.0 min | Yes |
| `sd = 42` (3.5x) | 35.0 min | 52.5 min | Yes |

Both the sample mean's spread and the interval width scale by 3.5 in lockstep. The 3.5x factor cancels out, leaving normal 95% coverage completely unchanged at 95%: it is the right skew, not the larger SD, that breaks coverage.

=== step === widget
## Explore the Skewed Coverage Curve

Now ask the practical question: if Harbor Road Assist pulls more tickets each week, does coverage recover? Here are the results from repeating the same 3,000-sample exponential audit (`mean = 42`) from `n = 5` up to `n = 80` (we will run the R loop right after a quick estimate).

Click **Run** on `line` to see the zoomed 80% to 100% curve with the dashed **95% nominal line**, then toggle to `bar` to see the full 0% to 100% scale. (The quick preview starts at 0 without the dashed target line.)

::widget chart-plotter {"data":[{"x":5,"y":88.7},{"x":10,"y":89.7},{"x":20,"y":91.5},{"x":40,"y":93.1},{"x":80,"y":94.1}],"geoms":["line","bar"],"x":"tickets","y":"coverage_pct","code":{"line":"ggplot(df, aes(tickets, coverage_pct)) +\n  geom_line() +\n  geom_point() +\n  geom_hline(yintercept = 95, linetype = \"dashed\") +\n  coord_cartesian(ylim = c(80, 100))","bar":"ggplot(df, aes(factor(tickets), coverage_pct)) +\n  geom_col() +\n  geom_hline(yintercept = 95, linetype = \"dashed\") +\n  coord_cartesian(ylim = c(0, 100))"}}

On the `line` plot, watch coverage climb fastest at small `n` (**88.7%** at 5 tickets to **91.5%** at 20), then flatten out below 95% as ticket count reaches 80 (**94.1%**).

=== step === quiz
## Estimate Low Misses at 20 Tickets

At `n = 5` on exponential skewed waits, our 3,000-sample audit missed **low** **10.9%** of the time. By `n = 80`, the low-miss rate falls to **4.9%**.

Based on that recovery pattern, estimate the low-miss percentage (`miss_low`) of a nominal 95% t interval at **n = 20** on exponential skewed waits. Remember the curved climb you just saw: recovery is steepest at small n and flattens out later.

::slider-guess {"gate":true, "min":2, "max":14, "step":0.2, "start":4, "answer":7.8, "tol":1.5, "label":"Estimated low-miss rate at n = 20 (%):", "unit":"%", "ok":"Good eye. Across 3,000 simulated weeks at n = 20, miss_low is 7.8%: better than 10.9%, yet still well above the balanced 2.5% you would see on bell-shaped waits.", "no":"Look between the two anchors: n = 5 misses low 10.9% of the time and n = 80 misses low 4.9% of the time. At n = 20, low misses have dropped roughly halfway down."}
::hint It must be lower than 10.9% and higher than 4.9%, sitting near the middle of that drop.

=== step === concept
## Set Up the Sample-Size Audit Table

Now run the R loop that generated the curve and your 20-ticket estimate.

Store the five sample sizes in `sizes <- c(5, 10, 20, 40, 80)`, and build `out <- data.frame(n = sizes, coverage = NA, miss_low = NA, miss_high = NA)` as a 5-row results skeleton filled with `NA` placeholders. Call `print(out, row.names = FALSE)` to display the table without the extra 1 to 5 row numbers:

```r
# Set up a 5-row results skeleton for sample sizes 5 through 80
sizes <- c(5, 10, 20, 40, 80)
out <- data.frame(n = sizes, coverage = NA, miss_low = NA, miss_high = NA)
print(out, row.names = FALSE)
#>   n coverage miss_low miss_high
#>   5       NA       NA        NA
#>  10       NA       NA        NA
#>  20       NA       NA        NA
#>  40       NA       NA        NA
#>  80       NA       NA        NA
```

That 5-row skeleton is now ready to fill row by row.

=== step === concept
## Run the Sample-Size Audit in Base R

Next, `for (k in 1:5)` loops `k` from 1 to 5 (one pass per `sizes[k]`), runs 3,000 `rexp()` draws, and writes `round(rowMeans(res), 3)` into row `k`, columns 2 to 4 of `out`. We drop flag names inside `c(...)` since `out` already names those columns, keeping `sizes` and `out` inside so this block runs standalone:

```r
# Sweep sample size n from 5 to 80 on skewed waits (mean = 42 min)
set.seed(42)
true_mean <- 42
sizes <- c(5, 10, 20, 40, 80)
out <- data.frame(n = sizes, coverage = NA, miss_low = NA, miss_high = NA)
for (k in 1:5) {
  res <- replicate(3000, {
    x <- rexp(sizes[k], rate = 1 / true_mean)
    ci <- t.test(x)$conf.int
    c(
      ci[1] <= true_mean & true_mean <= ci[2],
      ci[2] < true_mean,
      ci[1] > true_mean
    )
  })
  out[k, 2:4] <- round(rowMeans(res), 3)
}
print(out, row.names = FALSE)
#>   n coverage miss_low miss_high
#>   5    0.887    0.109     0.004
#>  10    0.897    0.102     0.001
#>  20    0.915    0.078     0.007
#>  40    0.931    0.061     0.008
#>  80    0.941    0.049     0.010
```

As `n` grows from 5 to 80, `coverage` climbs from **0.887** to **0.941** while `miss_low` drops from **0.109** to **0.049**. Meanwhile, `miss_high` stays around **0.010** or below throughout this run.

=== step === concept
## Why Calibration Recovers Slowly

Comparing the two ends of that audit shows how slowly a skewed 95% t interval recovers:

| Weekly Tickets (n) | Empirical Coverage | Low Misses | High Misses |
| --- | --- | --- | --- |
| 5 | 88.7% | 10.9% | 0.4% |
| 80 | 94.1% | 4.9% | 1.0% |

Larger samples catch the rare long highway tows regularly, which breaks the double squeeze: across repeated weeks, the distribution of sample means becomes less skewed and the sample SD collapses to tiny values far less often.

For Harbor Road Assist, pulling **5** tickets a week is not enough to trust a 95% label. Even at `n = 80`, misses still lean low (**4.9%** vs. **1.0%**), so the common textbook "n = 30" rule of thumb (that 30 rows is always enough) is unreliable on heavily skewed data.

=== step === tryit
## Audit Skewed Waits and Low Misses

Now complete the skewed audit yourself. Complete the two blanks so R draws 5-ticket samples from an exponential distribution with true mean 42 using `rexp()`, then checks whether each 95% t interval misses completely **below** 42.

```r
# Measure how often 5-ticket skewed intervals miss completely below 42
set.seed(11)
true_mean <- 42
miss_low <- replicate(1000, {
  x <- rexp(5, rate = ____)
  ci <- t.test(x)$conf.int
  ____
})
mean(miss_low)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*true_mean[ \\t]*(?:<-|=)(?![=])(?![ \\t]*42(?:\\.0+)?(?![0-9A-Za-z_.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\btrue_mean\\b)|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*true_mean[ \\t]*(?:<-|=)[ \\t]*42(?:\\.0+)?(?![0-9A-Za-z_.])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*\\x7b)|[\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*\\x7b[^\\x7d]*\\x7d[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b1000(?:\\.0+)?(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:stats::)?rexp[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?\\b5(?:\\.0+)?(?![0-9.])[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?(?:[(][ \\t]*\\b1(?:\\.0+)?(?![0-9.])[ \\t]*/[ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|[(][ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*[)])[ \\t]*[)]|\\b1(?:\\.0+)?(?![0-9.])[ \\t]*/[ \\t]*(?:(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|[(][ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*[)]))[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?x(?:[ \\t]*,[ \\t]*(?:conf\\.level[ \\t]*=[ \\t]*0?\\.95(?![0-9.])|mu[ \\t]*=[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|alternative[ \\t]*=[ \\t]*(?:\"|\\x27)two\\.sided(?:\"|\\x27))){0,3}[ \\t]*[)][ \\t]*(?:\\$[ \\t]*conf\\.int(?![A-Za-z0-9_.]|[ \\t]*\\x5b)|\\x5b[ \\t]*\\x5b[ \\t]*(?:\"|\\x27)conf\\.int(?:\"|\\x27)[ \\t]*\\x5d[ \\t]*\\x5d(?![A-Za-z0-9_.]|[ \\t]*\\x5b)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*|return[ \\t]*[(][ \\t]*)?(?:[(][ \\t]*(?:ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d)[ \\t]*[)]|(?:ci\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*<=?[ \\t]*(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])|(?:\\btrue_mean|\\b42(?:\\.0+)?)(?![0-9A-Za-z_.])[ \\t]*>=?[ \\t]*ci\\x5b[ \\t]*2[ \\t]*\\x5d))[ \\t]*(?:[});]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?miss_low(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?miss_low(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$)[\\s\\S]*$", "gate":true, "ok":"Well done. At seed 11, that prints 0.106, more than 10% of 5-ticket skewed intervals miss completely below the true mean of 42.", "no":"Set rate = 1 / true_mean (or 1 / 42) so the exponential mean is 42, and test ci[2] below true_mean."}
::hint For `rexp()`, the population mean is `1 / rate`, so divide 1 by `true_mean`.
::hint An interval sits completely below 42 when its upper endpoint `ci[2]` is less than `true_mean`.
::solution
```r
# Measure how often 5-ticket skewed intervals miss completely below 42
set.seed(11)
true_mean <- 42
miss_low <- replicate(1000, {
  x <- rexp(5, rate = 1 / true_mean)
  ci <- t.test(x)$conf.int
  ci[2] < true_mean
})
mean(miss_low)
```

=== step === concept
## Reading Any Coverage Table

Any time you audit a confidence interval procedure in R, read three numbers together: **total coverage**, **miss low**, and **miss high**. That trio tells you both *whether* calibration holds and *how* it fails.

| Audit pattern (nominal 95%) | What it tells you | Practical response |
| --- | --- | --- |
| ~95% coverage, ~2.5% low, ~2.5% high | Well calibrated and symmetric | Trust the interval width and error rate |
| Below 95% coverage, misses piled on one side | Small-sample skew causing a double squeeze | Collect a larger sample before trusting the t interval |
| Near 94% coverage, misses still leaning to one side (low for right-skewed waits) | Mostly recovered, slight skew leftover | Acceptable for rough work; gather more data for tight cutoffs |

When you only have one real dataset in front of you, run a quick simulation matching its rough shape and sample size before acting on a narrow interval near a hard contract limit like 40 minutes. A five-line audit with `replicate()` and `t.test()$conf.int` catches overconfidence before it costs you a staffing mistake.

=== step === quiz
## Match Each Audit Result to Its Diagnosis

Match each simulated output or interval result with the conclusion it supports.

::match {"gate":true, "prompt":"Pair each result on the left with its correct diagnosis on the right:", "pairs":[["95.4% coverage (2.3% low, 2.2% high)","Calibrated procedure with balanced tail misses"],["88.7% coverage (10.9% low, 0.4% high)","Small skewed sample undercovers due to double squeeze"],["94.1% coverage (4.9% low, 1.0% high)","Larger n restores most coverage, slight skew remains"],["Single Week 1 interval [1.3, 26.7]","Either traps 42 or misses; one interval cannot reveal coverage"]], "ok":"All four matched cleanly. You can read total coverage, miss asymmetry, sample-size recovery, and single-interval limits at a glance.", "no":"Look at both the total percentage and the balance between low and high misses. Also remember a single interval gives no coverage rate by itself."}
::hint Compare the gap from 95% and whether low misses roughly match high misses.
::hint One item describes just a single observed interval rather than repeated samples.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH e-Handbook of Statistical Methods, Section 7.1.4: What are confidence intervals?](https://www.itl.nist.gov/div898/handbook/prc/section1/prc14.htm)
- [Penn State STAT 500, Lesson 5: Confidence Intervals](https://online.stat.psu.edu/stat500/lesson/5)
- [R Documentation: Student's t-Test (t.test)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)
- [OpenIntro: Introduction to Modern Statistics](https://www.openintro.org/book/ims/)

=== step === complete
## Coverage Checked, Decision Secured

You separated the **nominal confidence level** advertised on a formula from the **empirical coverage** measured across repeated samples, and verified that a single interval alone cannot tell you whether the method keeps its promise.

Using base R (`replicate()`, `t.test()$conf.int`, and `mean()` on `TRUE`/`FALSE`), you audited both a bell-shaped baseline (95.4%, balanced misses) and right-skewed tow waits at Harbor Road Assist (88.7% at `n = 5`, with 10.9% low vs. 0.4% high misses). You traced that one-sided shortfall to the double squeeze of a low mean and a narrow sample SD, and watched coverage climb back to 94.1% by `n = 80`.
