---
title: "Confidence Intervals and P-Values Lesson 4: Interval Coverage and Calibration"
description: "Check whether a 95% t confidence interval actually achieves 95% coverage using repeated-sample simulations in R, revealing when small-sample skew causes undercoverage."
catalog_blurb: "Test whether a 95% confidence interval actually achieves 95% coverage."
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
target_minutes: "11"
---

=== step === cover
## Interval Coverage and Calibration

<img src="www/lesson-scenes/Checking-That-Your-Intervals-Actually-Cover.svg" alt="Flat editorial illustration of a pharmacy prescription bottle, a stopwatch timer, and a clipboard showing interval lines against a vertical target line" class="lesson-scene-img">

You help manage staffing at a neighborhood pharmacy. Each week, the shift lead times 5 random prescriptions from drop-off to pickup and feeds those 5 waits into a standard tool that reports a "95% confidence interval" for the true average wait. The manager uses that interval to decide whether to hire an extra afternoon technician, so trusting an unreliable interval risks leaving the counter short-handed during rush hour.

Most prescriptions are quick refills finished in under 10 minutes, but every so often an insurance callback or doctor check stretches a single wait to 40 or 60 minutes. A 95% confidence interval should miss the true average only about 1 time in 20. Yet when the pharmacy checks a full quarter of logged waits against its weekly 5-order spot checks, those small intervals miss the true average far more often than 1 time in 20, and almost always on the low side.

How can you test whether a 95% confidence interval actually achieves 95% coverage on skewed wait times, and how many orders per check do you need before it becomes reliable again?

=== step === concept
## One Interval Either Covers or Misses

In real life, you never know the true long-run average wait at the pharmacy. To test a confidence interval method, you simulate data where you already know the true average wait is exactly **12 minutes**.

Here are four simulated 5-order samples drawn from that 12-minute distribution, along with the 95% confidence interval each sample produces using R's standard `t.test()`:

| Check | Five waits (minutes) | Sample mean | 95% interval | Contains 12? |
|---|---|---|---|---|
| Week 1 | 3.5, 20.8, 22.2, 12.5, 4.7 | 12.7 | 1.9 to 23.6 | Yes |
| Week 2 | 5.7, 14.9, 4.4, 7.9, 2.1 | 7.0 | 0.9 to 13.1 | Yes |
| Week 3 | 12.7, 3.6, 2.6, 7.3, 6.2 | 6.5 | 1.6 to 11.4 | No (too low) |
| Week 4 | 11.8, 5.5, 3.3, 22.3, 10.5 | 10.7 | 1.5 to 19.8 | Yes |

Look at Week 3: its 95% interval is **1.6 to 11.4 minutes**. Once you compute that single interval, there is no 95% chance that 12 happens to lie inside it. Either 12 is inside `1.6 to 11.4` or it is not, and here it is simply **outside**. The 95% describes **how often the method succeeds** across many repeated samples, not the probability for one completed interval.

=== step === quiz
## Check: Reading a Single Interval

Suppose a trustworthy 95% interval from one Tuesday morning batch of orders is **8.2 to 15.6 minutes**, and you do not know the true average wait. Which statement is accurate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Once you compute one interval from one sample, the true average is fixed and either lies inside 8.2 to 15.6 or sits outside it. The 95% describes how often the method covers the true average across repeated samples.", "no":"Think about what moves across repeated samples: the interval shifts from sample to sample, while the true average stays fixed. Also, this interval is for the mean wait, not individual orders."}
- There is a 95% chance that the true average wait is inside 8.2 to 15.6 minutes.
- The true average wait is either inside 8.2 to 15.6 minutes or outside it; 95% is how often this method contains the true average across repeated samples.
- About 95% of individual prescriptions on Tuesday took between 8.2 and 15.6 minutes.
::hint Remember that the true average is a single fixed number, not a random value changing after you collect the data.
::hint A confidence interval for the mean estimates the average wait across orders, not where individual prescription times fall.

=== step === concept
## Nominal Level vs. Empirical Coverage
::prose-only contrasts two core definitions before inspecting skewed data visually

To check whether a confidence interval method is accurate, compare the coverage rate it claims with the rate it actually achieves:

- **Nominal confidence level:** the claimed coverage rate, such as 95%.
- **Empirical coverage:** the actual share of repeated-sample intervals that contain the true value across many simulated samples.

When empirical coverage matches the nominal level (near 95% for a 95% interval), the method is **well-calibrated**. When empirical coverage falls noticeably below 95% (say, 86%), the method has **undercoverage**: it claims a 5% miss rate (1 in 20), yet misses far more often in practice.

=== step === concept
## Why Skewed Waits Cause Low Misses

Why would a 5-order interval miss so often, and almost always on the low side? It comes down to the shape of the wait times.

Wait times are **bell-shaped** (symmetric) when values balance evenly around the mean, and **right-skewed** when most values bunch up low with a long tail of rare high values. That shape difference changes what happens inside a small sample of 5 orders.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/skewed-waits-miss-low.svg" alt="Two-panel comparison of bell-shaped waits centered at 12 minutes versus right-skewed pharmacy waits with median 8.3 minutes and mean 12 minutes, showing Week 3's five short waits producing a narrow interval from 1.6 to 11.4 minutes that misses 12 on the low side" class="lesson-diagram">

On the left, bell-shaped waits balance symmetrically around 12 minutes, so misses split evenly between too low and too high. On the right, pharmacy waits have a median of just **8.3 minutes**, even though rare 40-to-60-minute holds pull the true mean up to **12 minutes**, so most 5-order samples consist mainly of short waits below 12.

=== step === concept
## Why Both the Center and Width Shrink Together

To see how missing the longer waits both lowers and narrows an interval at once, compare Week 1 and Week 3 side by side.

| Check | Five waits (minutes) | Mean | Spread (`sd`) | 95% interval | Width |
|---|---|---|---|---|---|
| Week 1 | 3.5, 20.8, 22.2, 12.5, 4.7 | 12.7 | 8.7 | 1.9 to 23.6 | 21.7 |
| Week 3 | 12.7, 3.6, 2.6, 7.3, 6.2 | 6.5 | 4.0 | 1.6 to 11.4 | 9.8 |

Week 3 missed the longer waits, so its sample mean dropped to **6.5 minutes** *and* its spread (`sd`) shrank to **4.0 minutes** at the same time. Together, that smaller mean and smaller spread cut the interval width from **21.7 minutes** down to **9.8 minutes**. Because the interval shifted lower and narrowed at the same time, it stayed entirely below 12.

=== step === quiz
## Predict: Skewed Coverage at n = 5

Before checking with a simulation, make a prediction. Suppose we draw thousands of samples of **n = 5** pharmacy waits from that right-skewed distribution (true mean = 12 minutes) and compute `t.test(x)$conf.int` at its default 95% level each time. Roughly what share of those intervals will actually contain 12 minutes?

::predict {"correct":2, "gate":true, "code":"t.test(x)$conf.int", "ok":"Spot on. Because small samples often miss the rare long waits, both the sample mean and spread shrink together, lowering empirical coverage to roughly 88%.", "no":"Think about Week 3: when a sample of 5 misses the rare 40-minute holds, its interval shrinks right where it sits below 12, so it misses more often than 5% of the time."}
- About 95%, because t.test adjusts for small samples
- Around 88%, noticeably below the promised 95%
- Around 99%, because rare long waits push intervals wider
::hint The t cutoff helps account for estimating spread on bell-shaped data, not for a long right tail of rare holds.
::hint Most samples of 5 contain zero extreme holds, so most intervals are too low and too narrow, not extra wide.

=== step === concept
## Check One Interval in R

Let's test that prediction in R, starting with a single 5-order sample to see how we check whether an interval contains 12.

- `rexp(5, rate = 1 / true_mean)` (R's exponential wait-time generator) draws 5 right-skewed waits averaging `12` minutes (`1/12` of an order per minute averages 12 minutes per wait).
- `t.test(x)$conf.int` returns the default 95% interval as `ci[1]` (lower bound) and `ci[2]` (upper bound).
- `&` returns `TRUE` only when both bounds bracket `true_mean` at once.

```r
# Draw one skewed sample of 5 waits and check whether its 95% CI contains 12
set.seed(12)
true_mean <- 12
x <- rexp(5, rate = 1 / true_mean)
ci <- t.test(x)$conf.int

round(x, 1)
#> [1] 26.3  7.6  1.4 34.3 21.8
round(c(ci[1], ci[2]), 2)
#> [1]  1.50 35.06
ci[1] <= true_mean & true_mean <= ci[2]
#> [1] TRUE
```

This sample included three waits over 20 minutes (`21.8`, `26.3`, and `34.3` minutes), so its interval (`1.50` to `35.06`) was wide and easily contained `12`. One sample alone cannot tell you whether the method is calibrated.

=== step === concept
## Map the Coverage Audit Loop

Now wrap those three inner steps (draw `x`, compute `ci`, and test whether `true_mean` sits between `ci[1]` and `ci[2]`) inside a `for` loop so R repeats the check `reps` times, such as 2,000 times, and records every hit or miss.

<img src="www/lesson-diagrams/Checking-That-Your-Intervals-Actually-Cover/coverage-audit-loop.svg" alt="Flowchart of the four-step R coverage audit loop: draw sample with rexp, build 95 percent CI with t.test, check whether ci[1] <= 12 and 12 <= ci[2], repeat inside a for loop, and average the TRUE or FALSE vector with mean(covered) to get empirical coverage" class="lesson-diagram">

Before the loop starts, `covered <- logical(reps)` creates a blank storage vector of `reps` slots (the number of simulated checks, such as 2,000, starting as `FALSE`). Inside the loop, `covered[i]` saves `TRUE` or `FALSE` for check `i`.

When the loop finishes, `mean(covered)` gives the empirical coverage directly because R treats `TRUE` as `1` and `FALSE` as `0`: for example, `mean(c(TRUE, TRUE, FALSE, TRUE))` equals `0.75`. The average of ones and zeros is the exact fraction of intervals that contained `true_mean`.

=== step === quiz
## Check: Order the Coverage Audit

Put these four actions in the order R executes them to run a coverage audit.

::reorder {"gate":true, "prompt":"Arrange the steps from first to last.", "ok":"Exact order. First draw a sample with a known true mean, next compute the interval, then record whether it contains the true mean, and finally average those TRUE/FALSE results after the loop finishes.", "no":"Think about dependencies: you cannot compute an interval without a sample, cannot test coverage without an interval, and cannot average results until the loop finishes."}
- Pick a known true mean and draw one simulated sample of size n.
- Build the 95% interval from that sample using t.test(x)$conf.int.
- Test ci[1] <= true_mean & true_mean <= ci[2] and store TRUE or FALSE.
- Take mean(covered) to get empirical coverage once all loop results are stored.
::hint Every pass through the loop needs a fresh sample before anything else can happen.
::hint Averaging happens once, after all repeated checks have been recorded.

=== step === concept
## Audit the Baseline: Bell-Shaped Data

Good practice is to verify your audit loop on a case where `t.test()` is known to work well: bell-shaped data. If our code works, empirical coverage should land right near **0.95** (95%).

Here `rnorm(n, mean = true_mean, sd = 3)` draws symmetric waits centered at `12` minutes. Using `sd = 3` keeps almost every wait positive, between roughly 5 and 19 minutes.

```r
# Audit 2,000 simulated 95% t-intervals on bell-shaped waits (n = 5)
set.seed(101)
true_mean <- 12
reps <- 2000
n <- 5
covered <- logical(reps)

for (i in 1:reps) {
  x <- rnorm(n, mean = true_mean, sd = 3)
  ci <- t.test(x)$conf.int
  covered[i] <- (ci[1] <= true_mean & true_mean <= ci[2])
}

mean(covered)
#> [1] 0.9525
```

Empirical coverage lands at **0.9525** (95.3%), matching the 95% nominal level. Our audit loop works, and on bell-shaped waits, `t.test()` stays well-calibrated even at `n = 5`.

=== step === concept
## Audit the Pharmacy Waits at n = 5

Swap `rnorm(...)` for `rexp(...)` and add two extra trackers to see which side misses land on. Here `miss_low` records when the **upper** bound `ci[2]` stops below `12`, and `miss_high` records when the **lower** bound `ci[1]` sits above `12`.

```r
# Audit 2,000 simulated 95% t-intervals on skewed waits (n = 5)
set.seed(202)
true_mean <- 12
reps <- 2000
n <- 5
covered <- logical(reps)
miss_low <- logical(reps)
miss_high <- logical(reps)

for (i in 1:reps) {
  x <- rexp(n, rate = 1 / true_mean)
  ci <- t.test(x)$conf.int
  covered[i] <- (ci[1] <= true_mean & true_mean <= ci[2])
  miss_low[i] <- (ci[2] < true_mean)
  miss_high[i] <- (ci[1] > true_mean)
}

c(covered = mean(covered), miss_low = mean(miss_low), miss_high = mean(miss_high))
#>   covered  miss_low miss_high
#>    0.8795    0.1140    0.0065
```

At `n = 5`, empirical coverage drops to **0.8795** (88.0%), more than 7 percentage points below the 95% target. Just as the pharmacy suspected, **11.4%** of intervals sit entirely below 12 minutes, while only **0.7%** sit entirely above it.

=== step === quiz
## Check: Fill in the Coverage Test

Complete the sentence about checking misses and summarizing the results of a coverage loop.

::fill-blank {"gate":true, "prompt":"A 95% interval stored in ci misses low when ___ is below true_mean, and taking ___ of the TRUE/FALSE vector covered gives empirical coverage.", "blanks":["ci[2]","mean(covered)"], "bank":["ci[2]","mean(covered)","ci[1]","sd(covered)","sum(covered)"], "ok":"Correct. If even the upper bound ci[2] sits below true_mean, the whole interval fell short; mean(covered) turns the TRUE/FALSE results into a coverage proportion between 0 and 1.", "no":"Check which endpoint of ci is the upper bound, and remember that empirical coverage is a fraction, not a total count or spread."}
::hint For an entire interval to sit below 12, even its higher end has to be less than 12.
::hint R treats TRUE as 1 and FALSE as 0, so the average of a logical vector is the proportion of TRUE entries.

=== step === concept
## How Larger Samples Restore Calibration

Skew hurts `t.test()` most when `n` is tiny. Repeat the pharmacy audit across five sample sizes (`5, 10, 20, 40, 80`) to see how fast larger sample sizes restore coverage.

Here `numeric(length(n_values))` creates a 5-slot numeric vector to store each coverage result, and `seq_along(n_values)` produces positions `1, 2, 3, 4, 5` so the outer loop saves each sample size's coverage cleanly in `coverage[k]`.

```r
# Compare empirical coverage across n = 5, 10, 20, 40, 80 on skewed waits
set.seed(303)
true_mean <- 12
reps <- 2000
n_values <- c(5, 10, 20, 40, 80)
coverage <- numeric(length(n_values))

for (k in seq_along(n_values)) {
  n <- n_values[k]
  covered <- logical(reps)
  for (i in 1:reps) {
    x <- rexp(n, rate = 1 / true_mean)
    ci <- t.test(x)$conf.int
    covered[i] <- (ci[1] <= true_mean & true_mean <= ci[2])
  }
  coverage[k] <- mean(covered)
}

data.frame(n = n_values, coverage = round(coverage, 3))
#>    n coverage
#> 1  5    0.876
#> 2 10    0.886
#> 3 20    0.919
#> 4 40    0.925
#> 5 80    0.936
```

Empirical coverage climbs steadily from **0.876** at `n = 5` (slightly different from the earlier `0.8795` only because this run uses a fresh random seed) to **0.886** (`n = 10`), **0.919** (`n = 20`), **0.925** (`n = 40`), and **0.936** (`n = 80`). Larger samples include more of the long tail and make sample means more symmetric, bringing coverage back toward 0.95.

Back to the pharmacy staffing question: taking 5 orders misses 12 about **12%** of the time (more than double the intended 5%). Moving to **20 to 40 orders** per check closes most of that gap (though even at `n = 80`, coverage is `93.6%`, still slightly shy of 95%).

=== step === widget
## Explore the Coverage Curve

Switch between `bar` and `line` below to inspect those exact five coverage results (`coverage_pct` is `coverage * 100`).

::widget chart-plotter {"data":[{"x":5,"y":87.6},{"x":10,"y":88.6},{"x":20,"y":91.9},{"x":40,"y":92.5},{"x":80,"y":93.6}], "geoms":["bar","line"], "x":"sample_size", "y":"coverage_pct"}

Compare how each view frames the climb toward 95%:

- Start on `bar` to place the five sample sizes as evenly spaced categories side by side, making it easy to compare bar heights from **87.6%** (`n = 5`) to **93.6%** (`n = 80`) even though the sample size doubles each step.
- Switch to `line` to see true numeric sample-size spacing from `5` to `80`: the climb is steep from `n = 5` (**87.6%**) to `n = 20` (**91.9%**), then flattens toward 95% as you go from `n = 40` (**92.5%**) to `n = 80` (**93.6%**). Press **Run** to draw the full R plot zoomed into the **87%** to **94%** range.

=== step === concept
## Sample Size n vs. Loop Runs reps
::prose-only clarifies sample size versus simulation count before the final check

It is easy to confuse the two numbers inside our sample-size simulation, because both sound like "more data." They do completely different jobs:

- **Orders per sample** (`n`) changes the **procedure's true coverage**. Going from `n = 5` to `n = 80` gives each `t.test()` interval more information about the skewed tail, bringing the true coverage rate toward 95%.
- **Simulated runs** (`reps`) only reduces **simulation wobble** around that same true coverage rate. Notice that `n = 5` at `reps = 2,000` gave **0.880** on the pharmacy audit and **0.876** on the scaling table: only a **0.4-point** wobble from random draws.

With a tiny loop like `reps = 50`, every single miss shifts the result by 2 percentage points, so repeated runs bounce noticeably around 88%. Raising `reps` makes your estimate more precise, yet it never turns 88% actual coverage into 95%.

=== step === quiz
## Check: What Fixes Undercoverage?

Your pharmacy audit shows that a 95% `t.test()` interval covers the true average only about **88%** of the time when `n = 5` on right-skewed waits. Which **two** changes actually move the procedure's true coverage closer to 95%?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Raising sample size n or working with bell-shaped data fixes the underlying interval calibration. Raising reps only sharpens your measurement of that 88%, and changing the seed just draws a fresh batch of random samples.", "no":"Separate changes to the data-generating sample (which alter how well t.test performs) from simulation settings like reps or set.seed() (which only alter how precisely you measure that performance)."}
- Increasing each sample's size n from 5 prescriptions to 80 prescriptions.
- Raising reps in the simulation loop from 2,000 to 10,000.
- Running t.test() on bell-shaped measurements instead of strongly skewed waits.
- Changing set.seed() to a new number before running the loop.
::hint Running more simulations makes your estimate of 88% steadier, without fixing the 88% itself.
::hint Remember why the baseline test at n = 5 landed on 95.3% while the skewed test at n = 5 fell to 88.0%.

=== step === tryit
## Practice: Audit After-Hours Callback Waits

The pharmacy also tracks after-hours refill callbacks. Those waits are strongly right-skewed with a known average of **20 minutes**, and staff want to audit just **8 callbacks** per check (`n <- 8`) across 1,000 simulated checks.

Replace the two `____` blanks below: store the 95% interval from `t.test(x)` in `ci`, and store `TRUE` or `FALSE` in `covered[i]` based on whether `ci` contains `true_mean`. Run the code to see whether `n = 8` reaches 95% coverage.

```r
# Audit 95% t-intervals on 1,000 skewed callback samples (n = 8)
set.seed(404)
true_mean <- 20
reps <- 1000
n <- 8
covered <- logical(reps)

for (i in 1:reps) {
  x <- rexp(n, rate = 1 / true_mean)
  ci <- ____
  covered[i] <- ____
}

mean(covered)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[ \\t]*true_mean[ \\t]*(?:<-|=)[ \\t]*20(?![\\d.])[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*8(?![\\d.])[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\brexp\\s*[(]\\s*n\\s*,\\s*rate\\s*=\\s*1\\s*/\\s*true_mean\\s*[)])(?=[\\s\\S]*(?:^|\\n)[ \\t]*for\\s*[(]\\s*i\\s+in\\s+(?:1\\s*:\\s*reps|seq_len\\s*[(]\\s*reps\\s*[)]|seq_along\\s*[(]\\s*covered\\s*[)])\\s*[)])(?=[\\s\\S]*(?:^|\\n)[ \\t]*ci[ \\t]*(?:<-|=)[ \\t]*t[.]test[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*conf[.]level[ \\t]*=[ \\t]*0?[.]95)?[ \\t]*[)][ \\t]*[$][ \\t]*conf[.]int(?:[ \\t]*[[][ \\t]*1[ \\t]*:[ \\t]*2[ \\t]*])?[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*covered[ \\t]*[[][ \\t]*i[ \\t]*][ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*])[ \\t]*[)]|(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*]))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean)[ \\t]*[)]|(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean))|(?:[(][ \\t]*(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean)[ \\t]*[)]|(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*])[ \\t]*[)]|(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*])))[ \\t]*[)]|(?:(?:[(][ \\t]*(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*])[ \\t]*[)]|(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*]))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean)[ \\t]*[)]|(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean))|(?:[(][ \\t]*(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean)[ \\t]*[)]|(?:true_mean[ \\t]*<=?[ \\t]*ci[ \\t]*[[][ \\t]*2[ \\t]*]|ci[ \\t]*[[][ \\t]*2[ \\t]*][ \\t]*>=?[ \\t]*true_mean))[ \\t]*&&?[ \\t]*(?:[(][ \\t]*(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*])[ \\t]*[)]|(?:ci[ \\t]*[[][ \\t]*1[ \\t]*][ \\t]*<=?[ \\t]*true_mean|true_mean[ \\t]*>=?[ \\t]*ci[ \\t]*[[][ \\t]*1[ \\t]*]))))[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\r?\\n|$))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(]\\s*covered\\s*[)])[\\s\\S]*$", "gate":true, "ok":"Well done. At n = 8, empirical coverage is 0.892 (89.2%), still nearly 6 percentage points below the 95% target, so 8 callbacks per check is not enough for a calibrated t interval.", "no":"Check both blanks: extract the interval vector from t.test(x) using $conf.int, and verify both bounds around true_mean with ci[1] <= true_mean & true_mean <= ci[2]."}
::hint Use t.test(x)$conf.int for the first blank so ci holds the lower bound in ci[1] and the upper bound in ci[2].
::hint For the second blank, join both comparisons with & so covered[i] is TRUE only when true_mean sits between ci[1] and ci[2].
::solution
```r
# Audit 95% t-intervals on 1,000 skewed callback samples (n = 8)
set.seed(404)
true_mean <- 20
reps <- 1000
n <- 8
covered <- logical(reps)

for (i in 1:reps) {
  x <- rexp(n, rate = 1 / true_mean)
  ci <- t.test(x)$conf.int
  covered[i] <- (ci[1] <= true_mean & true_mean <= ci[2])
}

mean(covered)
#> [1] 0.892
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Core Team: t.test documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)
- [R Core Team: Probability distributions (rexp and rnorm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Distributions.html)
- [OpenIntro Statistics: Foundations for Inference](https://www.openintro.org/book/os/)
- [NIST Engineering Statistics Handbook: Confidence Limits for the Mean](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm)

=== step === complete
## Well Done

You can now separate a **nominal confidence level** (the claimed 95%) from **empirical coverage** (the observed share of repeated-sample intervals that contain the true value), and explain why any single interval either covers or misses. Using a plain `for` loop with `t.test(x)$conf.int`, you verified that bell-shaped waits hit about 95% even at `n = 5`, while skewed waits suffer undercoverage (~88% at `n = 5`, mostly missing low) until larger samples bring coverage back toward 95%.

Next, you will examine standard errors that stay trustworthy when data break simple assumptions.
