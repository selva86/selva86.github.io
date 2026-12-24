---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
description: "See why averages of skewed observations turn bell-shaped as sample size grows, verify the sigma over square-root of n spread rule in R, and watch infinite-variance Cauchy data break the theorem."
keywords: "central limit theorem R, sampling distribution of the mean, standard error, sigma over sqrt n, rexp, rcauchy, heavy tails, finite variance"
post_type: "LESSON"
curriculum_id: "4.10.4"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "5"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
catalog_blurb: "Verify why averages turn bell-shaped, shrink predictably, and break under heavy tails."
---

=== step === cover
## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="Flat vector illustration of a harbor tugboat, a round dispatch stopwatch, and a timber dock bollard with coiled rope" class="lesson-scene-img">

You work at the dispatch desk of a commercial harbor, planning tugboat crews for arriving cargo ships. Your shift schedule depends on knowing how long a ship typically waits after dropping anchor. If you misjudge how noisy a shift average is, you either leave crews sitting idle or miss berth windows that cost thousands of dollars an hour.

Individual wait times are badly lopsided. Most ships get a tugboat well inside an hour, yet fog, tide shifts, or congestion occasionally stretch a single ship's wait to 3, 4, or even 7 hours. A histogram of raw waits drops steeply from zero with a long tail stretching right, looking nothing like a bell curve.

Normally, you would expect the average of a skewed batch of waits to stay skewed too. Yet when you average batches of 4, 16, and 64 ships, those batch averages lose their lopsided tail and snap into a symmetric bell curve centered on the true mean, tightening at a surprisingly strict rate.

Why do averages go bell-shaped, how fast does their spread shrink as sample size grows, and when does data with far wilder extreme spikes break this rule completely?

=== step === concept
## One skewed shift looks nothing like a bell

Start with four ships from one morning shift:

| Ship | Wait (hours) | Compared with 1.0 hr average |
|---|---|---|
| Ship 1 | 0.2 | Short wait (12 min) |
| Ship 2 | 0.4 | Short wait (24 min) |
| Ship 3 | 0.6 | Short wait (36 min) |
| Ship 4 | 2.8 | Long delay (168 min) |

Three of the four ships waited well under an hour, while one congested arrival pushed the batch average to 1.0 hour. That pattern matches an **exponential distribution**, which `rexp(n, rate)` generates in R. Setting `rate = 1` (written `Exp(rate = 1)`) gives an average wait of `1 / rate = 1` hour and a standard deviation of `1` hour.

Run the code below to inspect 1,000 simulated single-ship waits (`set.seed(12)` fixes the random draws so you get the exact numbers shown). Notice how the median sits well below the mean, and how a small share of ships wait past 3 hours.

```r
# Inspect 1,000 simulated tugboat waits from Exp(rate = 1)
set.seed(12)
waits <- rexp(1000, rate = 1)
round(c(mean = mean(waits), sd = sd(waits), median = median(waits)), 2)
#>   mean     sd median
#>   1.03   1.00   0.74
round(c(over_3hr = mean(waits > 3), max_hr = max(waits)), 3)
#> over_3hr   max_hr
#>    0.055    7.090
```

Half of all ships waited 0.74 hours (44 minutes) or less, even though the mean is 1.03 hours. In the second summary line, `waits > 3` produces `TRUE`/`FALSE` values, which `mean()` counts as `1`/`0` to give the share exceeding 3 hours: about 5.5%, while the single unluckiest ship waited over 7 hours.

=== step === concept
## Why averaging cancels lopsidedness

Individual waits look sharply lopsided, so what changes when you average several ships together?

For one ship (`n = 1`), getting an extreme wait of 4.2 hours or more happens about 1.5% of the time under `Exp(rate = 1)` (roughly once every 67 arrivals).

To push the **average** of four ships up to 4.2 hours, though, their four waits must sum to 16.8 hours. Rare delays have to pile up in the same batch rather than hitting one ship.

Usually, one slow ship rides alongside two or three quick ones. The quick waits pull the batch average straight back toward 1.0 hour, while any very short wait near zero gets pulled upward by normal arrivals. That mutual cancellation is what drains the right tail and builds a peak in the center.

Here is a plain `for` loop that mimics 5 small batches of 4 tugboat waits and stores each batch average:

```r
# Average 5 small batches of 4 tugboat waits
set.seed(7)
batch_avgs <- numeric(5)  # 5 empty slots to store batch averages
for (i in 1:5) {
  four_waits <- rexp(4, rate = 1)
  batch_avgs[i] <- mean(four_waits)
}
round(batch_avgs, 2)
#> [1] 1.05 2.05 0.49 1.32 0.77
```

The five batch averages ranged from 0.49 to 2.05 hours, a quick 5-batch preview (none hit the 3-to-7-hour extremes seen earlier) before we scale up to 2,000 batches.

=== step === quiz
## Predict a batch average with one long wait

Suppose three ships clear quickly (0.2, 0.4, and 0.6 hours) and a fourth ship gets stuck for 4.4 hours. Predict what R prints for their average.

::predict {"correct":2, "gate":true, "code":"mean(c(0.2, 0.4, 0.6, 4.4))", "ok":"Exact: the four waits sum to 5.6 hours, and 5.6 / 4 = 1.4 hours. Three ordinary waits pulled one 4.4-hour outlier nearly all the way back to the center.", "no":"Add all four waits first (0.2 + 0.4 + 0.6 + 4.4 = 5.6), then divide by 4 ships."}
- 3.1 hours (still close to the 4.4-hour delay)
- 1.4 hours (pulled sharply back toward 1 hour)
- 0.5 hours (the median ignores the delay)
::hint Add the three short waits together first: 0.2 + 0.4 + 0.6 = 1.2.
::hint Now add 4.4 to get 5.6, and divide by 4.

=== step === concept
## Watch the shape transform as n grows

When you repeat that averaging process thousands of times, each sample size `n` produces its own distribution of batch averages. Look at the exact theoretical curves for `Exp(rate = 1)` waits across `n = 1`, `4`, `16`, and `64` on a fixed 0 to 3.6 hour axis:

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/raw-vs-batch-means.svg" alt="Four panels showing exact density curves of average tugboat waits for sample sizes 1, 4, 16, and 64 on a fixed 0 to 3.6 hour axis, shifting from right-skewed exponential to a tight symmetric normal bell curve centered at 1.0 hour" class="lesson-diagram">

At `n = 1`, the solid curve hits a wall at zero and disagrees completely with the dashed normal bell. By `n = 4`, the peak lifts off zero and starts leaning toward 1.0 hour. By `n = 16` and `n = 64`, the curve hugs the dashed bell tightly and narrows around the true mean of 1.0 hour.

That pattern is the **Central Limit Theorem (CLT)**. Average `n` draws that are independent (one ship's wait does not drive the next) from a population with mean `mu` and a positive, finite standard deviation `sigma` (we test what breaks when `sigma` is infinite shortly). As `n` grows, those averages approach a normal bell curve centered at `mu`.

=== step === concept
## How fast the spread shrinks: standard error

The four panels also show a clear pattern in how tightly batch averages cluster around the mean. With single-ship spread `sigma = 1` hour, look at the standard deviation of batch averages as `n` grows (where `sqrt(n)` is the square root of `n`):

| Batch size (`n`) | Standard deviation of batch averages | Formula (`1 / sqrt(n)`) |
|---|---|---|
| `n = 1` | `1.00` hour | `1 / sqrt(1) = 1.00` |
| `n = 4` | `0.50` hour | `1 / sqrt(4) = 0.50` |
| `n = 16` | `0.25` hour | `1 / sqrt(16) = 0.25` |
| `n = 64` | `0.125` hour | `1 / sqrt(64) = 0.125` |

Why a square root? For `n = 4` independent ships (`sigma = 1`, variance `1`), variances add to `4`. Because variance is in squared units, dividing by `4` divides variance by `4^2 = 16` to give `4 / 16 = 1/4`, whose square root is `0.50` hour.

In general, `n` independent variances add to `n * sigma^2`, dividing by `n^2` leaves `sigma^2 / n`, and taking the square root gives `sigma / sqrt(n)`. That standard deviation of sample averages is called the **standard error (SE)**.

=== step === concept
## Verify the bell shape and spread in R

Now scale the same `for` loop from 5 shifts to 2,000 shifts at each sample size (`n = 1, 4, 16, 64`). To check both symmetry and spread without extra formulas, print the median alongside the mean and compare the simulated SD of averages against `1 / sqrt(n)` (because single-ship `sigma = 1` hour).

In the code below, `data.frame(..., mean = 0, ...)` builds a 4-row results table filled with placeholder zeros in each summary column, and `out$mean[k]` writes the result for the `k`-th batch size (`sizes[k]`) into row `k` of the `mean` column.

```r
# Check center, median, and spread of 2,000 batch averages across n
set.seed(42)
sizes <- c(1, 4, 16, 64)
# Results table; 1 / sqrt(sizes) computes theoretical SE for all 4 sizes at once
out <- data.frame(n = sizes, mean = 0, median = 0, sd = 0, theory = round(1 / sqrt(sizes), 3))
for (k in seq_along(sizes)) {  # loop indices 1 to 4
  avgs <- numeric(2000)
  for (i in 1:2000) {
    avgs[i] <- mean(rexp(sizes[k], rate = 1))
  }
  out$mean[k] <- round(mean(avgs), 3)
  out$median[k] <- round(median(avgs), 3)
  out$sd[k] <- round(sd(avgs), 3)
}
out
#>    n  mean median    sd theory
#> 1  1 1.041  0.718 1.021  1.000
#> 2  4 0.998  0.920 0.500  0.500
#> 3 16 0.997  0.972 0.254  0.250
#> 4 64 0.999  0.993 0.126  0.125
```

Read two facts straight out of that table. First, the median climbs from `0.718` to `0.993` until it practically equals the mean of `1.00`, confirming the right skew has nearly vanished. Second, `sd` tracks `1 / sqrt(n)` tightly at every step: `1.021`, `0.500`, `0.254`, and `0.126` against theoretical values `1.000`, `0.500`, `0.250`, and `0.125`.

=== step === quiz
## Match each sample size to its spread

For single-ship waits with standard deviation `sigma = 1` hour, match each batch size `n` to its theoretical standard error `sigma / sqrt(n)`.

::match {"gate":true, "prompt":"Match each sample size n to its standard error (in hours).", "pairs":[["n = 1 ship","1.00 hour"],["n = 4 ships","0.50 hour"],["n = 16 ships","0.25 hour"],["n = 64 ships","0.125 hour"]], "ok":"Clean match! Taking square roots turns 1, 4, 16, and 64 into 1, 2, 4, and 8, so dividing 1 hour by each gives 1.00, 0.50, 0.25, and 0.125 hours.", "no":"Take the square root of each sample size first, then divide sigma = 1 hour by that result."}
::hint Remember sqrt(4) = 2 and sqrt(16) = 4.
::hint Compute 1 / sqrt(64) = 1 / 8 for the largest batch.

=== step === widget
## Slide sample size and watch the bell appear

Does this bell-shape effect only work on skewed waits? Test other starting shapes interactively below.

Move the slider below from `n = 1` up to `n = 100`. Both panels share the exact same horizontal axis, so you can see the right panel both change shape and physically narrow relative to individual observations.

Start on **Skewed** (which matches our `rexp(n, rate = 1)` tugboat waits in hours), then switch to **Flat** and **Two humps** and slide `n` up again. Even when the population has no center peak at all, averages still pile into one bell curve under the green normal curve.

::widget clt-sampler {"parent":"skew","n":1}

=== step === concept
## The 4x rule for shrinking spread

Now that you have seen averages turn bell-shaped across starting shapes, return to the spread formula for harbor planning. Knowing `SE = sigma / sqrt(n)` prevents a classic mistake: many teams assume that logging twice as many ships cuts their average's uncertainty in half.

Because `n` sits inside a square root, halving the spread takes **4 times** as many observations, not 2 times. Trace the step brackets below, with hours converted to minutes (`1 hr = 60 min`):

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/four-times-rule.svg" alt="Curve showing standard error equal to 1 divided by square root of n across sample sizes 1 to 64, highlighting that quadrupling n from 1 to 4, 4 to 16, and 16 to 64 cuts the standard error in half each time" class="lesson-diagram">

At `n = 16`, `60 / sqrt(16) = 15.0` minutes; at `n = 64`, `60 / sqrt(64) = 7.5` minutes. What happens if you only double your sample from 16 to 32 ships instead of quadrupling to 64?

```r
# Standard error (in minutes) when sigma = 60 min and n = 32 ships
c(sigma1_n32_min = round(60 / sqrt(32), 1))
#> sigma1_n32_min
#>           10.6
```

Doubling your log from 16 to 32 ships doubles your data cost, yet only trims the standard error from 15.0 to 10.6 minutes. To cut 15.0 minutes in half to 7.5 minutes, you must budget for 64 logged ships.

=== step === concept
## Do not forget sigma in the numerator

Earlier, writing `1 / sqrt(n)` only worked because our tugboat waits had a single-ship standard deviation of `sigma = 1` hour. When a terminal has a different spread, that `sigma` stays right in the numerator of `SE = sigma / sqrt(n)`.

For a terminal where single-ship waits have `sigma = 10` minutes and you average batches of `n = 25` ships:

```r
# Standard error when sigma = 10 min and n = 25 ships
c(sigma10_n25 = 10 / sqrt(25))
#> sigma10_n25
#>           2
```

With a 10-minute single-ship spread and 25 ships per batch, the standard error of a batch average is 2.0 minutes. Because `sigma` scales the formula directly, a terminal twice as noisy would double the batch average spread at the exact same sample size.

=== step === quiz
## Estimate the spread for a new terminal

A second harbor terminal logs skewed single-ship waits with mean 18 minutes and standard deviation `sigma = 12` minutes. Slide to the standard error (in minutes) for averages of `n = 9` ships.

::slider-guess {"gate":true, "min":0, "max":12, "step":0.5, "start":6, "answer":4, "tol":0.5, "label":"Standard error for sigma = 12 min and n = 9 ships", "unit":" min", "ok":"Spot on: 12 / sqrt(9) = 12 / 3 = 4 minutes. Always keep sigma in the numerator and the square root of n in the denominator.", "no":"Divide sigma = 12 by sqrt(9), not by 9 and not by 1."}
::hint What is the square root of 9?
::hint Divide 12 minutes by 3.

=== step === tryit
## Simulate averages of 16 tugboat waits

Now run your own check for `n = 16` ships from `Exp(rate = 1)`. Replace the two `____` blanks so the loop stores the mean of `n` exponential draws on each pass, and `se_theory` computes the theoretical standard error `sigma / sqrt(n)` using `sigma = 1`.

```r
# Simulate 2,000 averages of 16 tugboat waits and compare to theory
set.seed(2026)
n <- 16
avg_waits <- numeric(2000)
for (i in 1:2000) {
  avg_waits[i] <- ____
}
se_sim <- sd(avg_waits)
se_theory <- ____
c(sim = round(se_sim, 3), theory = se_theory)
```

::check {"regex":"^(?=[\\s\\S]*\\bn[ \\t]*(?:<-|=))(?=[\\s\\S]*\\bavg_waits\\x5Bi\\x5D)(?=[\\s\\S]*\\bse_sim\\b)(?=[\\s\\S]*\\bse_theory\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_theory[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*se_theory[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_sim[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*se_sim[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_sim[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bavg_waits\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_waits[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*avg_waits\\x5Bi\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}][ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;}])?[ \\t]*)avg_waits[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*avg_waits\\x5Bi\\x5D[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\brexp[ \\t]*[(](?![ \\t]*(?:(?:(?:n[ \\t]*=[ \\t]*)?(?:n|16)(?:[ \\t]*,[ \\t]*(?:rate[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|rate[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|16)))[ \\t]*[)]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:16|[(][ \\t]*(?:16)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|\\{|;)[ \\t]*avg_waits\\x5Bi\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)][ \\t]*\\|>[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n|16)|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)][ \\t]*\\|>[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rexp[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n|16))[ \\t]*[)])[ \\t]*(?:;|\\}|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_sim[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?avg_waits(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?avg_waits(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_theory[ \\t]*(?:<-|=)[ \\t]*(?:1(?:\\.0+)?[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:n|16)[ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:n|16)[ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)]))[ \\t]*[)])|(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?1(?:\\.0+)?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?1(?:\\.0+)?[ \\t]*/[ \\t]*(?:n|16)[ \\t]*[)]|[(][ \\t]*1(?:\\.0+)?[ \\t]*/[ \\t]*(?:n|16)[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)])|(?:n|16)[ \\t]*\\^[ \\t]*(?:-(?:0?\\.5|[(][ \\t]*1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?[ \\t]*[)]|[(][ \\t]*0?\\.5[ \\t]*[)])|[(][ \\t]*-(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)])|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*/[ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:n|16)[ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:n|16)[ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)]))[ \\t]*[)])|(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?1(?:\\.0+)?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:n|16)[ \\t]*[)]|(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?1(?:\\.0+)?[ \\t]*/[ \\t]*(?:n|16)[ \\t]*[)]|[(][ \\t]*1(?:\\.0+)?[ \\t]*/[ \\t]*(?:n|16)[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)])|(?:n|16)[ \\t]*\\^[ \\t]*(?:-(?:0?\\.5|[(][ \\t]*1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?[ \\t]*[)]|[(][ \\t]*0?\\.5[ \\t]*[)])|[(][ \\t]*-(?:0?\\.5|1(?:\\.0+)?[ \\t]*/[ \\t]*2(?:\\.0+)?)[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Verified! With seed 2026, your simulated SD of 0.255 sits right next to the theoretical 1 / sqrt(16) = 0.250.", "no":"Inside the loop, call mean() around rexp(n, rate = 1). For se_theory, divide 1 by sqrt(n) instead of hardcoding 0.25 or dividing by n."}
::hint First blank: generate n waits with rexp(n, rate = 1) and wrap it in mean().
::hint Second blank: write 1 / sqrt(n) so R computes the standard error formula directly.
::solution
```r
# Simulate 2,000 averages of 16 tugboat waits and compare to theory
set.seed(2026)
n <- 16
avg_waits <- numeric(2000)
for (i in 1:2000) {
  avg_waits[i] <- mean(rexp(n, rate = 1))
}
se_sim <- sd(avg_waits)
se_theory <- 1 / sqrt(n)
c(sim = round(se_sim, 3), theory = se_theory)
#>    sim theory
#>  0.255  0.250
```

=== step === concept
## When averaging meets a different kind of data
::prose-only introduces the Cauchy sensor-ratio example before the next slide runs the SD comparison in R

It is easy to walk away thinking averaging turns *every* data stream bell-shaped. Let us test whether a different kind of noisy measurement behaves like our harbor waits.

Exponential tugboat waits are skewed, yet extreme delays drop off rapidly enough that their spread stays locked at `sigma = 1.0` hour.

Outside tugboat waits, picture dividing one bell-shaped (normal) sensor error by another independent one, both centered at 0. When the bottom reading lands near 0 (say `0.5 / 0.001 = 500`), the ratio explodes.

That ratio follows a **Cauchy distribution** (`rcauchy(n)` in R), where extreme spikes keep showing up no matter how much data you collect.

=== step === concept
## Watching sample SD fail on Cauchy data

Run three fresh samples of 1,000 draws from `Exp(rate = 1)` and `rcauchy()` and watch what happens to `sd()`:

```r
# Compare sample SD across 3 fresh draws of 1,000 observations
set.seed(19)
exp_sds <- c(sd(rexp(1000, rate = 1)), sd(rexp(1000, rate = 1)), sd(rexp(1000, rate = 1)))
cauchy_sds <- c(sd(rcauchy(1000)), sd(rcauchy(1000)), sd(rcauchy(1000)))
round(exp_sds, 2)
#> [1] 0.95 1.01 1.02
round(cauchy_sds, 1)
#> [1] 22.2 25.0 61.8
```

The exponential SDs stay steady near 1.0, while the Cauchy SDs jump from 22.2 to 25.0 to 61.8.

Because extreme spikes happen far too often for the spread to stay bounded, a Cauchy distribution has **heavy tails** and **no finite variance**. Its true spread has no upper ceiling, so sample SDs never settle down even though any single sample prints a finite number. That breaks the theorem's second condition (finite `sigma`).

=== step === concept
## Measuring spread without tail distortion: IQR

Because `sd()` jumps wildly on Cauchy data, we need a spread measure that extreme tail spikes cannot hijack. Compare two 5-value samples where only the largest value changes from `1` to a `500` spike:

| Sample | Middle half (25th to 75th percentile, `Q1` to `Q3`) | Width of middle half | Sample `sd()` |
|---|---|---|---|
| `-1, -0.5, 0, 0.5, 1` | `-0.5` to `0.5` | `1.0` | `0.79` |
| `-1, -0.5, 0, 0.5, 500` | `-0.5` to `0.5` | `1.0` | `223.72` |

The sample standard deviation explodes from `0.79` to `223.72`, while the width of the middle 50% stays locked at `1.0`. That middle-half width is the **interquartile range** (`IQR()` in R), which always exists even when `sd()` fails.

=== step === quiz
## Fill in the condition the theorem requires

Complete the sentence using the word bank.

::fill-blank {"gate":true, "prompt":"With independent draws, the Central Limit Theorem turns averages bell-shaped only when the population has a ___ ___, so we switch from SD to ___ on Cauchy data.", "blanks":["finite","variance","IQR"], "bank":["finite","variance","IQR","normal","skew","mean"], "ok":"Exactly right. Ordinary skewness is harmless at larger n, whereas infinite variance breaks the theorem and leaves sd() meaningless, so IQR gives an honest spread.", "no":"Look for the two-word condition that exponential data satisfies and Cauchy data violates, then the middle-50% spread measure."}
::hint The population does NOT have to be normal; what must stay bounded?
::hint In R, the width of the middle half of values is computed with IQR().

=== step === concept
## How one spike dominates a 64-point Cauchy average

We just saw that `IQR()` ignores a single extreme spike. For standard `rcauchy()` draws, the middle 50% runs from `-1` to `+1`, so the true IQR is `2.0`. What happens when you average 64 Cauchy draws together?

Even if 63 readings sit near 0, one spike of 640 drags the 64-point average to 10 (and one spike of 64 drags it to 1). Compare how often a single draw exceeds those sizes:

| Distribution | Exceeds `10` in size (`+10` or `-10`) | Exceeds `640` in size |
|---|---|---|
| `Exp(rate = 1)` | `0.0045%` | Effectively `0%` (`~10^-278`) |
| `Cauchy` | `6.35%` | `0.10%` (`0.0995%`, ~`1/64` as likely) |

=== step === concept
## Why 64 chances cancel dividing by 64
::prose-only explains the 64-draw probability cancellation before bridging to the middle half on the next slide

For Cauchy data, tail probabilities shrink only like `1 / threshold`: a threshold 64 times higher (640 vs. 10) is roughly `1/64` as likely (`0.0995%` vs. `6.35%`).

Across 64 independent draws, the chance that at least one draw exceeds 640 in size (`+640` or `-640`) is 1 minus the chance that none of the 64 draws exceed 640 in size: `1 - (1 - 0.000995)^64 = 6.17%`.

Using that formula avoids double-counting batches that hold more than one spike, which is why `6.17%` sits just under `64 * 0.10% = 6.4%`, and it nearly matches the `6.35%` single-draw chance of exceeding 10 in size.

=== step === concept
## From rare spikes to the middle half
::prose-only bridges the 640-vs-10 tail intuition to the middle-half IQR before the check on the next slide

That same `1 / threshold` tail rule applies at threshold `64`, which is 10 times lower than `640`. A single Cauchy draw exceeds `64` in size `0.995%` of the time (10 times the `0.0995%` chance of exceeding `640`).

Across 64 draws, the chance of catching at least one spike exceeding `64` in size (which averages to `1`) is `1 - (1 - 0.00995)^64 = 47.3%`.

On a single draw, `50.0%` of Cauchy values exceed `1` in size. Because `47.3%` nearly matches `50.0%`, the middle half of 64-point averages stays just as wide as a single draw (`IQR = 2.0`).

=== step === quiz
## Quick check: Why Cauchy averages stay wide

When you average 64 independent standard Cauchy draws (`IQR = 2.0` for a single draw), why does the middle 50% of those averages stay near `2.0` instead of shrinking by `1 / sqrt(64)`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because Cauchy tail odds drop only like 1 / threshold, taking 64 draws gives you 64 chances to catch a spike 64 times larger, canceling out dividing by 64.", "no":"Think about the two opposing forces in a 64-draw Cauchy batch: dividing by 64 pulls averages inward, while 64 draws give 64 chances to hit a 64x larger spike."}
- Because `rcauchy()` only returns positive values, so negative errors can never cancel positive ones.
- Because 64 draws give roughly the same chance of catching a spike 64 times larger, canceling dividing by 64.
- Because `IQR()` always equals `2.0` for any sample size `n`, even for exponential waits.
::hint Remember our table: a spike of 640 is about 1/64 as likely as a spike of 10, and `640 / 64 = 10`.

=== step === concept
## Compare exponential and Cauchy averages in R

Test that prediction directly in R by comparing the middle-half spread (`IQR()`) of 2,000 averages for both distributions at `n = 1`, `16`, and `64`:

```r
# Compare middle-half spread (IQR) of 2,000 averages: exponential vs Cauchy
set.seed(99)
sizes <- c(1, 16, 64)
tbl <- data.frame(n = sizes, exp_iqr = 0, cauchy_iqr = 0)  # results table with 3 rows
for (k in seq_along(sizes)) {  # loop indices 1 to 3
  exp_m <- numeric(2000)
  cau_m <- numeric(2000)
  for (i in 1:2000) {
    exp_m[i] <- mean(rexp(sizes[k], rate = 1))
    cau_m[i] <- mean(rcauchy(sizes[k]))
  }
  tbl$exp_iqr[k] <- round(IQR(exp_m), 3)
  tbl$cauchy_iqr[k] <- round(IQR(cau_m), 2)
}
tbl
#>    n exp_iqr cauchy_iqr
#> 1  1   1.094       2.02
#> 2 16   0.325       2.07
#> 3 64   0.166       1.94
```

Look at the two columns side by side. Exponential averages tighten smoothly: from 16 to 64 ships, `exp_iqr` drops cleanly in half from `0.325` to `0.166` (from 1 to 16 it drops by 3.4x rather than 4x while the skewed shape finishes turning into a bell).

Cauchy averages never shrink at all, hovering near `2.0` whether you average 1, 16, or 64 observations.

=== step === widget
## Watch heavy tails refuse to settle

The sampler below starts on **Heavy tail** (Cauchy) at `n = 30`. At that setting, the middle half of averages spans `1.81` and `116` of the `1,200` averages escape the `-6` to `6` window completely.

Drag the slider from `n = 1` up to `n = 100`. Watch the bars refuse to narrow, watch the middle-half readout stay stuck near `2.0` (reaching `2.07` at `n = 100`), and notice `117` of `1,200` averages still fall off the chart.

::widget clt-sampler {"parent":"heavy","n":30}

=== step === quiz
## Separate skewed data from heavy tails

Select every statement that is true about comparing exponential waits (`rexp`) with Cauchy readings (`rcauchy`).

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Every single distinction is locked in: skewness with finite variance still converges to a tight normal bell as n grows, whereas infinite-variance Cauchy averages keep the same wide spread and cannot rely on sd().", "no":"Check two things: exponential waits have finite variance (so larger n works), while Cauchy has no finite variance (so averaging and sd() both break down)."}
- Averaging 64 exponential waits shrinks the spread of averages and removes most of the skew.
- Taking a larger sample size of 100 or 1,000 Cauchy draws finally makes the sample average follow a tight normal bell curve.
- The Cauchy distribution violates the finite-variance condition required by the Central Limit Theorem.
- The IQR is well defined for Cauchy averages and stays around 2.0 even as n grows from 1 to 64.
::hint Remember our table: exp_iqr dropped from 0.325 to 0.166, while cauchy_iqr stayed near 2.0.
::hint Only one of the four choices claims large n fixes Cauchy. Is that true?

=== step === concept
## Two shapes, two verdicts

Before trusting any sample average or quoting `sigma / sqrt(n)`, check which world your measurements live in:

| Feature | Skewed, finite variance (e.g. `Exp(1)`) | Heavy tail, infinite variance (e.g. `Cauchy`) |
|---|---|---|
| Raw observations | Strongly lopsided, rare moderate highs | Symmetric around 0, wild extreme spikes |
| Shape of averages as `n` grows | Converges to a normal bell curve | Never settles into a normal bell curve |
| Spread of averages as `n` grows | Shrinks by `sigma / sqrt(n)` (4x rule) | Stays stuck near single-draw width (`IQR` near 2) |
| Safe spread summary in R | `sd()` of batch averages (tracks `sigma / sqrt(n)`) | `IQR()` (`sd()` lurches wildly across runs) |

Larger sample sizes rescue ordinary skewness, flat distributions, and double-humped populations. They cannot rescue infinite variance.

=== step === tryit
## Verify Cauchy averages refuse to shrink in R

Run your own test at `n = 64` for Cauchy draws. Replace the two `____` blanks so the loop averages `n` Cauchy observations using `rcauchy(n)` per pass, and `cauchy_iqr` measures the interquartile range of `cauchy_avgs` (not `sd()`).

```r
# Simulate 2,000 averages of 64 Cauchy draws and measure IQR
set.seed(2027)
n <- 64
cauchy_avgs <- numeric(2000)
for (i in 1:2000) {
  cauchy_avgs[i] <- ____
}
cauchy_iqr <- ____
round(cauchy_iqr, 2)
```

::check {"regex":"^(?=[\\s\\S]*\\bn[ \\t]*(?:<-|=))(?=[\\s\\S]*\\bcauchy_avgs\\x5Bi\\x5D)(?=[\\s\\S]*\\bcauchy_iqr\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cauchy_iqr[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cauchy_iqr[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cauchy_iqr[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcauchy_avgs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cauchy_avgs[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*cauchy_avgs\\x5Bi\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;}][ \\t]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;}])?[ \\t]*)cauchy_avgs[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*cauchy_avgs\\x5Bi\\x5D[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\brcauchy[ \\t]*[(](?![ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n|64)(?:[ \\t]*,[ \\t]*(?:(?:location[ \\t]*=[ \\t]*)?0(?:\\.0+)?(?:[ \\t]*,[ \\t]*(?:scale[ \\t]*=[ \\t]*)?1(?:\\.0+)?)?|scale[ \\t]*=[ \\t]*1(?:\\.0+)?(?:[ \\t]*,[ \\t]*(?:location[ \\t]*=[ \\t]*)?0(?:\\.0+)?)?))?|location[ \\t]*=[ \\t]*0(?:\\.0+)?[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*(?:n|64)(?:[ \\t]*,[ \\t]*scale[ \\t]*=[ \\t]*1(?:\\.0+)?)?|scale[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|64))|scale[ \\t]*=[ \\t]*1(?:\\.0+)?[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*(?:n|64)(?:[ \\t]*,[ \\t]*(?:location[ \\t]*=[ \\t]*)?0(?:\\.0+)?)?|location[ \\t]*=[ \\t]*0(?:\\.0+)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n|64)))[ \\t]*[)]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:64|[(][ \\t]*(?:64)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|\\{|;)[ \\t]*cauchy_avgs\\x5Bi\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)][ \\t]*\\|>[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n|64)|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)][ \\t]*\\|>[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?rcauchy[ \\t]*[(][^)\\n]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n|64))[ \\t]*[)])[ \\t]*(?:;|\\}|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cauchy_iqr[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?cauchy_avgs(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F)(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*7)?|type[ \\t]*=[ \\t]*7(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?))?[ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?cauchy_avgs[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:base::)?c[ \\t]*[(][ \\t]*0?\\.250*[ \\t]*,[ \\t]*0?\\.750*[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F)(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*7)?|type[ \\t]*=[ \\t]*7(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?))?[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?cauchy_avgs(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F)(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*7)?|type[ \\t]*=[ \\t]*7(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?))?[ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?cauchy_avgs[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:base::)?c[ \\t]*[(][ \\t]*0?\\.250*[ \\t]*,[ \\t]*0?\\.750*[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F)(?:[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*7)?|type[ \\t]*=[ \\t]*7(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Confirmed! Even with 64 observations inside each average, the IQR is 2.15, no narrower than single Cauchy draws.", "no":"Inside the loop, wrap rcauchy(n) in mean(). For cauchy_iqr, call IQR(cauchy_avgs) rather than sd() or typing a number."}
::hint First blank: draw n standard Cauchy values with rcauchy(n) and take their mean().
::hint Second blank: compute the middle-half spread using IQR(cauchy_avgs).
::solution
```r
# Simulate 2,000 averages of 64 Cauchy draws and measure IQR
set.seed(2027)
n <- 64
cauchy_avgs <- numeric(2000)
for (i in 1:2000) {
  cauchy_avgs[i] <- mean(rcauchy(n))
}
cauchy_iqr <- IQR(cauchy_avgs)
round(cauchy_iqr, 2)
#> [1] 2.15
```

=== step === quiz
## Spot the mistake in a harbor dispatch memo

A junior analyst writes: "Our single-ship waits are skewed with a standard deviation of 60 minutes, so averaging 40 ships instead of 10 gives us 4 times as much data and shrinks our standard error by 4 times, from 19.0 minutes down to 4.7 minutes." What is wrong with that memo?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Quadrupling n from 10 to 40 halves the standard error (19.0 / 2 = 9.5 minutes), because sample size sits under a square root in sigma / sqrt(n).", "no":"Check the denominator of SE = sigma / sqrt(n). Quadrupling n divides the standard error by sqrt(4), not by 4."}
- Skewed wait times cannot follow the Central Limit Theorem at n = 40.
- Quadrupling n from 10 to 40 cuts the standard error in half (to 9.5 minutes), not by a factor of 4.
- You should replace the standard error with IQR because 40 ships is too small.
::hint Remember: sqrt(4) = 2, not 4.
::hint Compute 60 / sqrt(10) and 60 / sqrt(40) to compare the two spreads.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Stats Package: Exponential Distribution (rexp)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [R Stats Package: Cauchy Distribution (rcauchy)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html)
- [Diez, Cetinkaya-Rundel, and Barr: OpenIntro Statistics](https://www.openintro.org/book/os/)
- [Wikipedia: Central Limit Theorem (classical conditions and heavy-tail exceptions)](https://en.wikipedia.org/wiki/Central_limit_theorem)

=== step === complete
## What you can do now

You can now simulate repeated sample averages from a skewed population in R and verify both the bell shape and the `sigma / sqrt(n)` spread rule (including why halving uncertainty costs 4 times the data).

You can also test heavy-tailed data with no finite variance, like the Cauchy distribution, see its averages refuse to settle even at `n = 64`, and switch to `IQR()` instead of a meaningless `sd()`.
