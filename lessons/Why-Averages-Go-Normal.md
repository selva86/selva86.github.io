---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
description: "See why sample averages become bell shaped as sample size grows, verify the sigma over square root of n rule in R, and catch when heavy tails break it."
keywords: "central limit theorem, CLT, sampling distribution, sample mean, standard error, sigma over sqrt n, replicate in R, Cauchy distribution, finite variance, heavy tails"
mathjax: false
webr: true
curriculum_id: "4.10.4"
post_type: "LESSON"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "5"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
lesson_access: "pro"
catalog_blurb: "See why sample averages turn bell shaped as n grows, and when they fail."
target_minutes: "6"
---

=== step === cover

## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="A kraft shipping parcel, an analog stopwatch, and a card showing a symmetric bell-shaped histogram" class="lesson-scene-img">

Picture a small parcel-packing bench. Most small mailers go out in under a minute, while the occasional jammed tape gun or tangled bubble-wrap roll stretches one order to 3 or 4 minutes.

Individual pack times are sharply right-skewed, with a true long-run average of 1 minute. At shift handoff, the floor lead wants to know two things about batch averages:

- If single orders are lopsided, what shape do averages of 25 orders take?
- How tightly do those averages cluster around 1 minute as batch size grows?

Knowing how repeated averages behave lets you spot a genuinely slow shift instead of chasing ordinary packing luck.

=== step === concept

## One Order vs One Batch Average

Start with real numbers before naming any rule. In R, `rexp(4, rate = 1)` draws 4 right-skewed pack times from an **exponential** distribution (`Exp(rate = 1)`), where `rate = 1` sets both the true average and the true standard deviation to 1 minute.

Here are two small 4-order batches, followed by the average of each batch with `mean()`:

```r
# Draw two 4-order batches of right-skewed pack times (minutes)
set.seed(291)  # set.seed() makes random draws repeatable
batch_a <- round(rexp(4, rate = 1), 2)
batch_b <- round(rexp(4, rate = 1), 2)
batch_a
#> [1] 3.56 0.31 0.30 0.30
mean(batch_a)
#> [1] 1.1175
batch_b
#> [1] 2.27 1.08 0.47 0.59
mean(batch_b)
#> [1] 1.1025
```

Look at the contrast. Single orders swing more than eleven-fold, from 0.30 minutes to 3.56 minutes. Yet inside each batch, the quick mailers cancel much of the delay, pulling both averages near 1.1 minutes.

That splits the world into two distinct distributions:

- The **raw data distribution** tracks individual observations (one pack time per observation).
- The **sampling distribution of the sample mean** tracks the average from repeated batches of the same size `n` (one average per batch).

=== step === concept

## Two Very Different Pictures

Plot 2,000 raw pack times beside 2,000 averages of 25 orders. Both panels share the exact same horizontal scale from 0 to 5 minutes, so the narrowing you see is real rather than a zoom trick.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/raw-vs-means.svg" alt="Side-by-side histograms comparing skewed single parcel pack times with bell-shaped averages of 25 orders centered near 1.0 minute" class="lesson-diagram">

The left panel piles up near zero with a long right tail past 5 minutes. The right panel stacks into a symmetric bell centered at 1.0 minute, squeezed into 0.48 to 1.73 minutes.

That shift has a name: the **Central Limit Theorem** (CLT). As `n` grows, the sampling distribution of sample means turns roughly bell-shaped (normal), even for skewed or flat (uniform) data.

It relies on two guardrails: independent orders (one does not drag the next) and finite variance (no wild infinite-tail spikes). We unpack both soon.

=== step === quiz

## Predict What Bigger Batches Do

Suppose the packing bench keeps the exact same skewed order times, averaging 1 minute each. You stop tracking 5-order batches and start tracking 30-order batches instead.

How does the sampling distribution of the batch averages change?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Larger independent batches dilute each rare slow order across more typical mailers, so the distribution of batch averages turns more bell-shaped and squeezes tighter around 1 minute.", "no":"Focus on what happens to one 4-minute delay inside a batch. Individual orders remain skewed, yet averaging 30 of them pulls extreme delays closer to the true average of 1 minute."}
- It stays sharply right-skewed with the same spread as individual orders.
- It flattens out because there are more orders in every batch.
- It turns more bell-shaped and clusters more tightly around 1 minute.
- Its center drifts upward because bigger batches catch more slow orders.
::hint Imagine averaging one 4-minute jammed parcel with 29 fast mailers instead of with 4.

=== step === widget

## Watch Averages Turn Bell-Shaped

Test that prediction directly. The widget below opens on the **Skewed** population at `n = 1`, where the right panel simply echoes the raw orders.

Drag the sample size slider upward. Each tab keeps a locked horizontal axis, so you can watch the right panel narrow and match the green normal curve.

::widget clt-sampler {"parent":"skew","n":1}

Try all four population shapes:

- On **Skewed**, slide `n` from 1 up to 30 and 100 to watch the long tail melt into a tight bell.
- Switch to **Flat** and **Two humps**: neither raw shape looks remotely normal, yet their sample means still turn bell-shaped once `n` reaches 10 to 30.
- Click **Heavy tail** last and push `n` to 100: the green curve disappears and the middle-half (50%) spread refuses to shrink. We unpack why in a few moments.

=== step === concept

## Simulating Repeated Averages in R

One real shift gives you a single batch average, not the whole sampling distribution. To see how averages behave in R, you repeat the sampling thousands of times.

The `replicate(reps, expr)` function runs an expression `reps` times and collects every result into a vector. Below, with seed `123`, `replicate()` builds 2,000 averages of 25 pack times each, and `sd()` measures how widely those 2,000 averages spread out:

```r
# Simulate 2,000 batch averages of 25 pack times each
set.seed(123)
means_25 <- replicate(2000, mean(rexp(25, rate = 1)))
round(c(mean = mean(means_25), sd = sd(means_25), min = min(means_25), max = max(means_25)), 3)
#>  mean    sd   min   max 
#> 1.003 0.198 0.481 1.731
```

The average of the batch means lands at 1.003 minutes, right on the true population mean of 1.0.

The spread drops from 1.0 minute for single orders down to 0.198 minutes for 25-order averages. The range (`min = 0.481`, `max = 1.731`) matches the earlier 25-order histogram, which stayed between 0.48 and 1.73.

=== step === concept

## Why the Square Root Appears
::prose-only short numerical derivation bridging the n equals 25 simulation to the 4-size R check next

Averaging 25 orders shrank the spread from 1.0 to roughly 0.2, which is 1 divided by 5 (`sqrt(25) = 5`). Why does the spread shrink by `sqrt(n)` instead of `n`?

Take 4 independent orders, each with variance 1 (standard deviation squared, so `1^2 = 1`). Because variances add for independent orders, the sum of all 4 orders has variance 4.

To average those 4 orders, divide that sum by 4. Because variance is measured in squared units, dividing by 4 shrinks variance by `4^2 = 16`, down to `4 / 16 = 1/4`.

Taking the square root gives a standard deviation of `sqrt(1/4) = 1/2`, half of one order's spread (matching `1 / sqrt(4)`).

=== step === concept

## Testing 1 / sqrt(n) in R

For our pack times (`rexp(n, rate = 1)`, where population standard deviation `sigma = 1` minute), test `1 / sqrt(n)` across four batch sizes that quadruple each step (`n = 1, 4, 16, 64`).

Below, `sapply(ns, function(n) { ... })` uses a small placeholder `function(n)` to run the simulation once for each batch size `n` in `ns`:

```r
# Compare simulated spread of sample means with 1 / sqrt(n)
set.seed(2026)
ns <- c(1, 4, 16, 64)
sim_sd <- sapply(ns, function(n) {
  means <- replicate(4000, mean(rexp(n, rate = 1)))
  sd(means)
})
data.frame(n = ns, sim_sd = round(sim_sd, 3), formula = round(1 / sqrt(ns), 3))
#>    n sim_sd formula
#> 1  1  1.029   1.000
#> 2  4  0.504   0.500
#> 3 16  0.252   0.250
#> 4 64  0.126   0.125
```

Every batch size tracks `1 / sqrt(n)` tightly: `n = 1` gives 1.029 vs 1.000 (small simulation noise), `n = 4` drops to 0.504 vs 0.500, `n = 16` hits 0.252 vs 0.250, and `n = 64` hits 0.126 vs 0.125.

The standard deviation of the sampling distribution of the sample mean is called the **standard error** (SE).

For independent observations from any population with finite standard deviation `sigma`, it equals `sigma / sqrt(n)`. Above it simplified to `1 / sqrt(n)` because `sigma = 1`, and it scales up linearly when individual spread is larger.

=== step === concept

## The 4x Tradeoff

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/se-shrinking.svg" alt="Curve showing standard error dropping from 1.00 at n equals 1 to 0.50 at n equals 4, 0.25 at n equals 16, and 0.125 at n equals 64" class="lesson-diagram">

That square root brings a steep tradeoff in practice. **Cutting standard error in half requires 4 times as many observations.**

Jumping from 4 to 16 orders adds 12 orders and trims 0.250 minutes of spread. Trimming another 0.125 minutes requires 48 extra orders, jumping from 16 to 64.

=== step === quiz

## Estimate the Standard Error

A second packing line handles larger fragile boxes, so its individual pack times have population standard deviation `sigma = 12` minutes (still right-skewed).

If the floor lead averages batches of `n = 16` independent boxes, what is the standard error of the batch mean?

::slider-guess {"gate":true, "min":0, "max":12, "step":0.5, "start":6, "answer":3, "tol":0.5, "label":"Standard error for sigma = 12 and n = 16:", "unit":" min", "ok":"Spot on. The square root of 16 is 4, so sigma / sqrt(n) = 12 / 4 = 3 minutes.", "no":"Divide sigma by the square root of n, not by n itself. Here sqrt(16) = 4."}
::hint Take the square root of 16 first, then divide 12 by that number.

=== step === quiz

## Predict the 4x Rule in R

Now apply the shrinking rule to simulated R output before running it. Remember that `rexp(n, rate = 1)` has `sigma = 1`, and the second simulation uses 4 times as many orders per batch as the first (`n = 40` vs `n = 10`).

::predict {"correct":2, "gate":true, "code":"set.seed(42)\nm10 <- replicate(5000, mean(rexp(10, rate = 1)))\nm40 <- replicate(5000, mean(rexp(40, rate = 1)))\nround(c(sd(m10), sd(m40)), 2)", "ok":"Exact match. Because 1 / sqrt(10) is about 0.316 and 40 is four times 10, the second spread is half as wide: 0.32 and 0.16.", "no":"Quadrupling n cuts standard error in half, not to one quarter. Compute 1 / sqrt(10) first, then halve it for n = 40."}
- `0.10  0.02`
- `0.32  0.16`
- `0.32  0.08`
- `0.50  0.25`
::hint Estimate sqrt(10) first (just above 3), so 1 / sqrt(10) sits near 0.32.

=== step === concept

## When the Theorem Breaks: Heavy Tails
::prose-only short conceptual bridge right before the Cauchy simulation on the next slide

Remember the **Heavy tail** tab that broke earlier? Every statistical rule has conditions, and the Central Limit Theorem needs **finite variance**.

Flat (uniform) and two-hump data stay bounded, and even exponential (our right-skewed pack times) data produce extremes rarely enough for typical draws to drown them out.

A **Cauchy distribution** (generated in R with `rcauchy(n)`) is different: its tails drop off so slowly that a single massive spike can overwhelm 999 typical draws.

It has infinite variance, so a finite `sigma` does not exist. There is no defined mean to center on either, because the running average never settles on a fixed number.

=== step === concept

## Watching Cauchy Averages Refuse to Shrink

Now test Cauchy batch means from `n = 1` to `n = 1,000` in R using `replicate()`.

Because `sd()` is meaningless when variance is infinite, we report `IQR()` (the interquartile range, or middle-50% spread) and `max(abs(...))` (the single biggest swing, where `abs()` drops minus signs so huge positive and negative spikes both register):

```r
# Simulate sample means from a heavy-tailed Cauchy distribution
set.seed(7)
m1    <- replicate(4000, mean(rcauchy(1)))
m10   <- replicate(4000, mean(rcauchy(10)))
m100  <- replicate(4000, mean(rcauchy(100)))
m1000 <- replicate(4000, mean(rcauchy(1000)))
data.frame(
  n = c(1, 10, 100, 1000),
  IQR = round(c(IQR(m1), IQR(m10), IQR(m100), IQR(m1000)), 2),
  max_abs = round(c(max(abs(m1)), max(abs(m10)), max(abs(m100)), max(abs(m1000))), 1)
)
#>      n  IQR max_abs
#> 1    1 2.00 11115.1
#> 2   10 1.96  1264.0
#> 3  100 2.03  2184.3
#> 4 1000 1.99  1825.2
```

Even at `n = 1,000`, the middle half stays stuck right around 2.00, and `max_abs` jumps erratically (11,115 at `n = 1`, 1,264 at `n = 10`, back up to 2,184 at `n = 100`, still 1,825 at `n = 1,000`) instead of shrinking smoothly.

In fact, an average of `n` independent Cauchy draws keeps the exact same Cauchy distribution as one single draw. Averaging buys you zero stability here.

=== step === concept

## When the Theorem Breaks: Dependent Orders

Finite variance is only half the contract. The other requirement is **independence**.

Why did averaging cut the spread by `sqrt(n)` at the packing bench? Because a slow parcel on order 12 had nothing to do with order 13, so highs and lows cancelled across the batch.

Now imagine the tape dispenser jams or the loading dock backs up for an hour. Every parcel packed during that hour runs slow together, so knowing order 12 was delayed tells you order 13 is probably delayed too.

Say you average 30 back-to-back orders from that hour: they behave like a small handful of shared events instead of 30 separate chances to cancel out.

One 30-order batch catches an all-slow hour while another catches an all-smooth hour, so the true spread stays much wider than `sigma / sqrt(n)` promises.

Before leaning on the Central Limit Theorem in practice, check both guardrails:

- **Independence:** observations should not move together in streaks, clusters, or shared slowdowns.
- **Finite variance:** the tail should not produce wild extremes that regularly hijack the entire average (as with Cauchy).

=== step === quiz

## Match Each Case to What Happens

Sort four situations based on whether the Central Limit Theorem holds and what happens to the repeated sample means.

::match {"gate":true, "prompt":"Match each data situation with what happens to its sample means:", "pairs":[["Uniform times between 0 and 1, independent draws","Flat shape turns bell-shaped, with standard error shrinking as sigma / sqrt(n)"],["Right-skewed parcel times, independent batches of 40","Skew fades away and averages cluster tightly near the true mean"],["Cauchy distribution draws with infinite variance","Wild extremes keep swamping the average and spread never shrinks"],["Consecutive orders packed during a dock slowdown","Dependent streaks fail to cancel, so spread stays wider than predicted"]], "ok":"All four matched. Shape alone rarely defeats the CLT; infinite-variance heavy tails and dependent streaks are the two conditions that break it.", "no":"Check both guardrails for each case: are the draws independent, and does the population have finite variance?"}
::hint Flat or right-skewed populations still yield bell-shaped means when draws are independent and variance is finite.

=== step === tryit

## Hands-On: Verify sigma / sqrt(n) in R

Now run your own simulation for batches of size `n = 36` from the right-skewed parcel population `rexp(n, rate = 1)`, where `sigma = 1`.

Replace `c(0, 0)` with a `replicate()` call that generates 2,000 sample means of size `n` from `rexp(n, rate = 1)`. Keep `sd(means)` at the bottom to print the simulated standard error, and check how closely it lands next to `1 / sqrt(36) = 0.167`.

```r
# Simulate 2000 sample means of size 36 from Exp(rate = 1)
set.seed(42)
n <- 36
means <- c(0, 0)
sd(means)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*>[ \\t])(?![\\s\\S]*\\n[ \\t]*>[ \\t])(?![\\s\\S]*(?:^|[\\n;])[ \\t]*n[ \\t]*(?:<-|=)(?![ \\t]*36L?[ \\t]*(?=\\r?\\n|;|#|$)))(?![\\s\\S]*(?:^|[\\n;])[ \\t]*means[ \\t]*(?:<-|=)(?![ \\t]*replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:2000L?|2[eE]\\+?3)[ \\t]*,[ \\t]*(?:expr[ \\t]*=[ \\t]*)?(?:[{]\\s*(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)])\\s*[}]|(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)]))[ \\t]*[)][ \\t]*(?=\\r?\\n|;|#|$)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*(?:(?:[a-zA-Z_.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|round[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)])|print[ \\t]*[(][ \\t]*(?:sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|round[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)])[ \\t]*[)]|cat[ \\t]*[(][ \\t]*(?:[\"\\x27][^\"\\x27\\n]*[\"\\x27][ \\t]*,[ \\t]*)?(?:sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|round[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?means(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)])(?:[ \\t]*,[ \\t]*[\"\\x27]\\\\n[\"\\x27])?[ \\t]*[)])[ \\t]*(?=\\r?\\n|;|#|$))(?=[\\s\\S]*(?:(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*36L?[ \\t]*(?=\\r?\\n|;|#|$)(?:;(?:[^#\\n\"\\x27]*;)?|[\\s\\S]*?(?:^|\\n)(?:[^#\\n\"\\x27]*;)?)[ \\t]*means[ \\t]*(?:<-|=)[ \\t]*replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:2000L?|2[eE]\\+?3)[ \\t]*,[ \\t]*(?:expr[ \\t]*=[ \\t]*)?(?:[{]\\s*(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)])\\s*[}]|(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|36L?)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|36L?))[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)]))[ \\t]*[)][ \\t]*(?=\\r?\\n|;|#|$)|(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*means[ \\t]*(?:<-|=)[ \\t]*replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:2000L?|2[eE]\\+?3)[ \\t]*,[ \\t]*(?:expr[ \\t]*=[ \\t]*)?(?:[{]\\s*(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?36L?(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*36L?)[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?36L?(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*36L?)[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)])\\s*[}]|(?:mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?36L?(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*36L?)[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|rexp[ \\t]*[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?36L?(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*36L?)[ \\t]*[)][ \\t]*[|]>[ \\t]*mean[ \\t]*[(][ \\t]*[)]))[ \\t]*[)][ \\t]*(?=\\r?\\n|;|#|$)))[\\s\\S]*$", "gate":true, "ok":"Nailed it. With seed 42, sd(means) lands at 0.1670, right on top of the theoretical 1 / sqrt(36) = 0.167.", "no":"Use replicate() with 2000 repetitions and mean() around rexp() for n = 36 (rate = 1), assign the result to means, then call sd(means)."}
::hint Pass 2000 as the first argument to replicate(), and compute the mean of one exponential sample of size n (rate = 1) as the second.
::hint Keep set.seed(42) and n <- 36, then finish with sd(means) so you can compare the output to 0.167.
::solution
```r
# Simulate 2000 sample means of size 36 from Exp(rate = 1)
set.seed(42)
n <- 36
means <- replicate(2000, mean(rexp(n, rate = 1)))
sd(means)
```

=== step === concept

## References

::prose-only the sources are text, not a visual

- [OpenIntro: Introduction to Modern Statistics](https://openintro-ims.netlify.app/)
- [Seeing Theory: Visual Probability and Distributions](https://seeing-theory.brown.edu/)
- [R Documentation: replicate Function](https://stat.ethz.ch/R-manual/R-patched/library/base/html/replicate.html)
- [R Documentation: Cauchy Distribution](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Cauchy.html)
- [NIST Engineering Statistics Handbook: Normal Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3661.htm)

=== step === complete

## You Can Now Read Averages Honestly

You can now separate raw observations from the sampling distribution of the sample mean, simulate repeated averages in R with `replicate()`, and compute how fast spread shrinks with `sigma / sqrt(n)`.

You also know the two conditions that make that bell shape hold: independent observations and finite variance. Whenever you meet heavy tails like Cauchy or streaked, dependent data, you know to check the assumptions before trusting an average.
