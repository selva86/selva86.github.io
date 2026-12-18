---
title: "Probability and Estimation Lesson 6: Sampling Distributions of Statistics"
post_type: "LESSON"
curriculum_id: "4.10.5"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "6"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Point-Estimates-and-the-Standard-Error.html"
course_prev: "Why-Averages-Go-Normal.html"
catalog_blurb: "Why a statistic's standard error isn't the data's spread, and when normal approximation fails."
description: "Distinguish a dataset's spread from a statistic's standard error, simulate sampling distributions for medians, proportions, variances, and maxima in R, and spot when normal approximation fails."
keywords: "sampling distribution, standard error, replicate in R, sample median, sample proportion, sample maximum, sample variance, normal approximation"
---

=== step === cover
## Sampling Distributions of Statistics

<img src="www/lesson-scenes/The-Sampling-Distribution-of-a-Statistic.svg" alt="Kraft delivery parcels stacked beside a route clipboard and an emerald-rimmed stopwatch" class="lesson-scene-img">

A local courier depot logs how long each express parcel takes, in hours. One drop takes `0.2` hours; another drags to `2.5` hours in traffic.

The dispatcher asks a bigger question: if the depot ran 2,000 fresh shifts of 30 drops, how much would each shift's summary number bounce around?

In this lesson, you will:

- Separate the spread of individual drops from the spread of a shift statistic.
- Simulate sampling distributions for medians, proportions, maxima, and variances with `replicate()`.
- Spot when a bell curve fits a statistic and when hard boundaries break it.

=== step === concept
## One Shift vs Many Fresh Shifts

Picture four parcel drops from one morning: `0.2`, `0.6`, `1.1`, and `2.5` hours. Their standard deviation (`sd(x) = 1.00` hr) measures the **data distribution**: how far individual drops scatter from each other.

Now boil one whole shift of 30 drops down to a single summary number, called a **statistic** (for example, its median, its failed-drop rate, or its worst drop).

Collect that one number across 2,000 fresh shifts of 30 drops. The histogram of those 2,000 numbers is the statistic's **sampling distribution**, and its standard deviation is that statistic's **standard error**.

<img src="www/lesson-diagrams/The-Sampling-Distribution-of-a-Statistic/data-vs-sampling.svg" alt="One shift of 30 drops with sd 0.88 hr compared against 2,000 shift medians with standard error 0.18 hr on the same 0 to 4 hour scale" class="lesson-diagram">

Notice the shared horizontal axis. The dashed `0.59 hr` line marks that single shift's median just left of the `0.71 hr` center, while individual drops span nearly four hours.

=== step === quiz
## Which Spread Shrinks With Bigger Shifts?

Suppose the courier depot doubles each shift from 30 drops to 60 drops, while keeping the same routes and traffic. What happens to the spread of individual drop times versus the spread of shift medians across many shifts?

::quiz {"correct":2, "gate":true, "retry":true}
- Both spreads shrink by the same factor when shifts double. ::no Bigger shifts do not calm down city traffic, so individual drops still scatter just as widely.
- Individual drop spread stays roughly the same, while the standard error of the median shrinks. ::ok Larger shifts still contain quick and slow drops, but each shift median averages out more luck across fresh shifts.
- The standard error stays fixed, while individual drop spread narrows. ::no Collecting more observations reveals the same population spread; it narrows repeated shift summaries, not individual drops.
::hint Ask yourself whether doubling a shift changes how traffic affects a single parcel drop.
::hint Think about the top row versus the bottom row in the diagram you just read.

=== step === widget
## Watch the Sample Mean as a Benchmark

Before testing other statistics, anchor the pattern on the sample mean. On the left sits the skewed waiting-time population (`rexp` with `rate = 1`, mean `1` hr, sd `1` hr).

On the right sits the sampling distribution of the sample mean on the exact same horizontal scale. Drag `n` from `1` up to `100` and notice the left panel never narrows while the right panel tightens.

Then click **Heavy tail** to see the rare case where even the sample mean refuses to settle into a bell.

::widget clt-sampler {"parent":"skew","n":10}

=== step === concept
## Beyond the Mean: The Sample Median

The same simulation works for any statistic you can compute in R. Just swap `mean()` for `median()` inside `replicate()`, which runs a fresh shift 2,000 times.

The code below compares the spread inside one shift of 30 drops against the standard error of the shift median across 2,000 fresh shifts.

::prose-only the side-by-side comparison of individual drops and shift medians appeared in the earlier diagram and appears next to three other statistics shortly

```r
# Compare one shift's drop spread to the median's standard error
set.seed(101)
one_shift <- rexp(30, rate = 1)
shift_medians <- replicate(2000, median(rexp(30, rate = 1)))

round(c(data_sd = sd(one_shift), median_se = sd(shift_medians)), 2)
#>   data_sd median_se 
#>      0.88      0.18 
round(c(avg_median = mean(shift_medians), first_median = median(one_shift)), 2)
#>   avg_median first_median 
#>         0.71         0.59 
se_10 <- sd(replicate(2000, median(rexp(10, rate = 1))))
se_40 <- sd(replicate(2000, median(rexp(40, rate = 1))))
round(c(se_10 = se_10, se_40 = se_40), 2)
#> se_10 se_40 
#>  0.31  0.15 
```

One shift gives `data_sd = 0.88` hr, close to the true drop spread of `1.0` hr. Across 2,000 shifts, the median's standard error is just `0.18` hr, nearly five times narrower.

That first shift's median (`0.59` hr) dipped just left of the average median across 2,000 shifts (`0.71` hr).

Notice `se_10 = 0.31` hr dropping to `se_40 = 0.15` hr when shift size quadruples from `10` to `40`. Like the sample mean, the sample median's standard error here follows the square-root rule: multiplying `n` by 4 cuts it roughly in half.

=== step === quiz
## Estimate the Median Standard Error at n = 120

For these same waiting times, a shift of `n = 30` drops gives a median standard error of about `0.18` hours. If the depot quadruples the shift size to `n = 120` drops, slide to the new standard error.

::slider-guess {"gate":true, "min":0.02, "max":0.24, "step":0.01, "start":0.14, "answer":0.09, "tol":0.02, "label":"Median standard error at n = 120 (hours)", "unit":" hr", "ok":"Spot on. Four times the shift size divides the standard error by sqrt(4) = 2, landing at 0.09 hr.", "no":"Remember the square-root rule: multiplying n by 4 divides the standard error by 2, not by 4."}
::hint Compute sqrt(4) to see what factor divides 0.18.
::hint Half of 0.18 is close to 0.09.

=== step === concept
## Rare Events: When a Proportion Hits Zero

Not every statistic gives a smooth bell curve at `n = 25` or `30`. Suppose only `4%` of parcel drops (`p = 0.04`) miss the customer and need a redelivery.

In a shift of `n = 25` drops, the **sample proportion** `p_hats` counts failed drops divided by `25`. Let us compare a rare `4%` rate against a common `40%` rate.

Below, `table()` counts how many shifts landed on each exact value, and `mean(p_hats == 0)` turns `TRUE`/`FALSE` into `1`/`0` to give the share of zero-failure shifts.

::prose-only the printed frequency table shows each discrete jump directly, and the full visual comparison appears two steps ahead

```r
# Simulate 2,000 shifts of 25 drops with a 4% redelivery rate
set.seed(202)
p_hats <- replicate(2000, rbinom(1, 25, 0.04) / 25)
p_common <- replicate(2000, rbinom(1, 25, 0.40) / 25)

table(p_hats)
#> p_hats
#>    0 0.04 0.08 0.12 0.16  0.2 0.24 
#>  739  728  372  131   26    3    1 
round(c(rare_zero = mean(p_hats == 0), rare_se = sd(p_hats),
        common_zero = mean(p_common == 0), common_se = sd(p_common)), 3)
#>   rare_zero     rare_se common_zero   common_se 
#>       0.370       0.039       0.000       0.098 
```

The rare proportion jumps in steps of `0.04`, cannot drop below `0`, and hits zero in `739` of `2,000` shifts (`rare_zero = 0.370`, or `37%`).

It piles up at zero with `rare_se = 0.039`, while the common `40%` rate never hits zero (`common_zero = 0.000`) and has wider spread (`common_se = 0.098`).

A quick rule checks if a proportion looks roughly normal: both `n * p` and `n * (1 - p)` should be at least `10`.

Here `25 * 0.04 = 1` fails badly, while `25 * 0.40 = 10` (with `25 * 0.60 = 15`) passes.

=== step === quiz
## Check the Rare-Event Rule

Fill in the three blanks for our rare-event redelivery shifts (`n = 25`, `p = 0.04`).

::fill-blank {"gate":true, "prompt":"With n = 25 and p = 0.04, the expected count np is ___, well below ___, so the ___ distribution stays skewed against zero.", "blanks":["1","10","sampling"], "bank":["1","10","25","sampling","data"], "ok":"Exactly right. Only 1 expected failure per shift is far under 10, leaving the sampling distribution piled against zero.", "no":"Multiply n times p for the first slot, recall the rule-of-thumb threshold for the second, and name the distribution of repeated shift estimates for the third."}
::hint Compute 25 times 0.04 for the first blank.
::hint A single drop is 0 or 1; the repeated shift proportions form the sampling distribution.

=== step === concept
## Hard Boundaries: The Sample Maximum

Now switch to automated parcel lockers with a hard 60-minute pickup limit. For a shift of 30 pickups scattered evenly between `0` and `60` minutes (`runif(30, 0, 60)`), the shift's **sample maximum** tracks the longest wait.

To measure whether a sampling distribution leans lopsided, compare two distances from the middle (50th percentile):

- **Left gap:** `q50 - q05` (middle down to the 5th percentile).
- **Right gap:** `q95 - q50` (middle up to the 95th percentile).

On a symmetric bell, those two gaps match. Below, `quantile()` pulls those three percentiles, and `names = FALSE` strips their `%` labels so subtraction prints cleanly.

::prose-only the gap comparison is computed directly in R here, and its histogram against the bell curve sits two steps ahead

```r
# Simulate the worst locker pickup time under a hard 60-minute cap
set.seed(303)
max_30 <- replicate(2000, max(runif(30, 0, 60)))
qs <- quantile(max_30, c(0.05, 0.5, 0.95), names = FALSE)

round(c(mean = mean(max_30), median = median(max_30), se = sd(max_30)), 2)
#>   mean median     se 
#>  58.06  58.61   1.91 
round(c(left_gap = qs[2] - qs[1], right_gap = qs[3] - qs[2]), 2)
#>  left_gap right_gap 
#>      4.32      1.30 
```

Across 2,000 shifts, the longest wait averages `58.06` min (`mean`), with `median = 58.61` min sitting higher and `se = 1.91` min.

Because the left gap (`4.32` min) is more than triple the right gap (`1.30` min), this distribution is **left-skewed**: a bell curve cannot honor the brick wall at `60`.

=== step === quiz
## Predict What Bigger Samples Do to max()

What changes when the shift size grows from `n = 30` to `n = 200` pickups?

::predict {"correct":2, "gate":true, "code":"max_200 <- replicate(2000, max(runif(200, 0, 60)))", "ok":"Yes. More draws push the maximum even closer to 60, cutting the standard error to 0.30 min while keeping the left gap (0.69) more than triple the right gap (0.20).", "no":"With a hard wall at 60, taking more draws never produces values above 60 to balance the tail."}
- It turns into a symmetric bell curve centered near 30 minutes.
- It packs tighter against 60 minutes, still strongly left-skewed.
- It spreads wider across 0 to 60 minutes because more draws mean bigger surprises.
::hint With 200 random numbers between 0 and 60, how close to 60 is the largest one?
::hint Can any sample maximum ever cross above 60 to create a matching right tail?

=== step === concept
## Four Statistics Against the Bell Curve

Put all four non-mean statistics side by side, each plotted from 2,000 simulated shifts against a dashed normal curve with the same mean and standard error.

Notice the top-right panel, **sample variance** (`var(x)`): it is built from squared gaps from the mean, so it cannot go below `0` and leans right at `n = 30`.

<img src="www/lesson-diagrams/The-Sampling-Distribution-of-a-Statistic/normal-fit-vs-skew.svg" alt="2 by 2 grid comparing sampling distributions of sample median, sample variance, rare proportion, and sample maximum against dashed normal curves" class="lesson-diagram">

Only the sample median sits cleanly inside its dashed bell curve. The other three crash into a hard boundary (`0` or `60`), shaded in pale red where a normal curve invents impossible values.

=== step === concept
## Diagnose Skew Before Trusting a Bell Curve

You can measure that impossible spillover directly with `pnorm()`, which returns how much area a normal curve puts below a cutoff (and `1 - pnorm()` above a cutoff).

The snippet below checks all four statistics from the grid using their own simulated means and standard errors.

::prose-only the pale-red spillover regions shown in the previous diagram are measured here as exact probabilities

```r
# Check how much normal probability spills past an impossible wall
set.seed(101); med_30 <- replicate(2000, median(rexp(30, rate = 1)))
set.seed(202); p_rare <- replicate(2000, rbinom(1, 25, 0.04) / 25)
set.seed(303); max_30 <- replicate(2000, max(runif(30, 0, 60)))
set.seed(42);  var_30 <- replicate(2000, var(rexp(30, rate = 1)))

round(c(
  median_below_0 = pnorm(0, mean(med_30), sd(med_30)),
  rare_below_0   = pnorm(0, mean(p_rare), sd(p_rare)),
  var_below_0    = pnorm(0, mean(var_30), sd(var_30)),
  max_above_60   = 1 - pnorm(60, mean(max_30), sd(max_30))
), 3)
#> median_below_0   rare_below_0    var_below_0   max_above_60 
#>          0.000          0.156          0.028          0.155 
```

The sample median puts `0.0%` below zero (`median_below_0 = 0.000`). Yet a normal curve puts `15.6%` on negative redeliveries, `15.5%` on waits past `60` minutes, and `2.8%` below zero for variance.

Before trusting a bell curve for any statistic, simulate it with `replicate()` and check both its boundary spillover and its left-vs-right percentile gaps.

=== step === quiz
## Match Each Quantity to Its Role

Pair each R expression with what it actually describes.

::match {"gate":true, "prompt":"Match each expression to its distribution or failure mode.", "pairs":[["sd(one_shift)","Spread of individual drops (data distribution)"],["sd(shift_medians)","Standard error of the sample median"],["replicate(2000, rbinom(1, 25, 0.04) / 25)","Discrete spikes piled against zero"],["replicate(2000, max(runif(30, 0, 60)))","Left-skewed tail trapped under a ceiling"]], "ok":"Clean match. Keeping data spread, standard error, and boundary traps separate prevents misuse of the bell curve.", "no":"Look at whether each expression measures one raw shift, repeated shift summaries, a rare count, or a bounded extreme."}
::hint Compare one_shift (30 raw drops) with shift_medians (2,000 summary numbers).
::hint Only one expression divides a small binomial count by 25; only one caps at 60.

=== step === tryit
## Try It: Simulate the Sample Variance

Now measure the sampling distribution of the **sample variance** (`var()`) yourself for our skewed courier drop times (`rexp(30, rate = 1)`).

Use `replicate()` to draw `2000` fresh shifts of `30` drops, compute `var()` inside each shift, store the result in `shift_vars`, and print its standard error with `sd()`.

```r
# Simulate 2,000 shifts of 30 drop times and measure the sample variance
set.seed(42)

```

::check {"regex":"^(?=[\\s\\S]*\\breplicate\\s*[(]\\s*(?:n\\s*=\\s*)?2000(?![.\\d])\\s*,(?:\\s*expr\\s*=)?\\s*(?:var\\s*[(]\\s*rexp\\s*[(]|\\{[^}]*(?:\\bvar\\s*[(]\\s*rexp\\s*[(]|\\brexp\\s*[(][^}]*\\bvar\\s*[(])))(?=[\\s\\S]*\\brexp\\s*[(]\\s*(?:rate\\s*=\\s*[\\d.]+\\s*,\\s*)?(?:n\\s*=\\s*)?30(?![.\\d]))(?:[\\s\\S]*?(?:([A-Za-z.][\\w.]*)\\s*(?:<-|=)\\s*replicate\\s*[(][\\s\\S]*?\\bsd\\s*[(]\\s*(?:x\\s*=\\s*)?\\1\\s*[),]|\\bsd\\s*[(]\\s*(?:x\\s*=\\s*)?replicate\\s*[(]))[\\s\\S]*$", "gate":true, "ok":"Great work. With set.seed(42), the sample variance has a standard error of 0.53 and a median (0.88) noticeably below its mean (1.00).", "no":"Use replicate(2000, var(rexp(30, rate = 1))) to draw fresh shifts inside replicate(), save that vector, and pass it to sd()."}
::hint Draw fresh drops inside replicate(2000, var(rexp(30, rate = 1))) instead of reusing one saved shift.
::hint Store the 2,000 variances in shift_vars, then call sd(shift_vars) to print the standard error.
::solution
```r
# Simulate 2,000 shifts of 30 drop times and measure the sample variance
set.seed(42)
shift_vars <- replicate(2000, var(rexp(30, rate = 1)))

round(c(mean = mean(shift_vars), median = median(shift_vars), se = sd(shift_vars)), 2)
round(quantile(shift_vars, c(0.05, 0.5, 0.95)), 2)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: replicate() and apply family](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html)
- [R Documentation: The Exponential Distribution (rexp)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [ModernDive: Chapter 7, Sampling](https://moderndive.com/7-sampling.html)
- [OpenIntro Statistics: Foundations for Inference](https://www.openintro.org/book/os/)

=== step === complete
## You Can Read Any Statistic's Sampling Distribution

You can now separate the spread of individual observations (`sd(x)`) from the standard error of any shift statistic across repeated fresh samples. You also know how to simulate medians, proportions, maxima, and variances with `replicate()`.

Most importantly, you check hard boundaries, `np`, and left-versus-right percentile gaps before trusting a bell curve.
