---
title: "Probability and Estimation Lesson 6: Sampling Distributions of Statistics"
description: "Distinguish data spread from standard error, simulate sampling distributions for four statistics in base R, and test when normal cutoffs fail in the tails."
catalog_blurb: "Simulate sampling distributions and catch where normal shortcuts fail."
post_type: "LESSON"
curriculum_id: "4.10.5"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "6"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Why-Averages-Go-Normal.html"
course_next: "Point-Estimates-and-the-Standard-Error.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "11"
---

=== step === cover
## Sampling Distributions of Statistics

<img src="www/lesson-scenes/The-Sampling-Distribution-of-a-Statistic.svg" alt="Minimalist illustration of a green city bike-share bicycle in a steel repair stand with a magnifying lens highlighting an amber hairline crack on its lower frame tube" class="lesson-scene-img">

Maya manages a city bike-share repair shop. Most bikes need a quick brake or tire tweak, a few stubborn frames take over an hour, and roughly 1 in 25 carries a hairline crack.

Every Friday she checks a random batch of bikes and logs four numbers: the average repair time, the middle repair time, the repair-time variance, and the crack rate. When she inspects larger batches, individual bikes still scatter just as wildly, yet her weekly averages suddenly calm down.

Even stranger, when she builds the usual bell-curve margin around her weekly crack rate or repair-time variance, the lower end drops below zero.

Why do some batch summaries tighten into a tidy bell curve as batches grow, while individual times stay wild and other summaries break below zero?

=== step === concept
## Four Bikes, Four Very Different Batches

Before running any simulation, look at four small morning batches from Maya's shop, measured in whole minutes:

| Batch | Repair times (min) | Mean | Median | Variance |
| --- | --- | --- | --- | --- |
| 1 | 3, 8, 12, 21 | 11 | 10.0 | 58.0 |
| 2 | 6, 10, 15, 65 | 24 | 12.5 | 760.7 |
| 3 | 2, 5, 9, 16 | 8 | 7.0 | 36.7 |
| 4 | 7, 14, 19, 36 | 19 | 16.5 | 152.7 |

Every batch came from the exact same repair shop, yet the batch mean jumps from 8 to 24 minutes, the median moves from 7.0 to 16.5, and the variance explodes to 760.7 when one 65-minute repair lands in Batch 2.

That pattern of values a summary produces across repeated samples of the same size `n` is called its **sampling distribution**. Every summary statistic (mean, median, proportion, or variance) has its own sampling distribution with its own center, spread, and shape.

=== step === quiz
## Quick Check: What Varies Across Batches?

Which statement best describes the sampling distribution of a sample statistic?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A sampling distribution tracks how a summary statistic behaves across many repeated samples of the same size n.", "no":"Look back at the four-batch table: the sampling distribution is not the raw repair times inside one batch, and it is not a single fixed number."}
- The raw repair times collected inside one Friday batch of bikes.
- The distribution of values a summary statistic takes across many repeated samples of size n.
- A single average computed by pooling every bike in the city together.
::hint Ask what each column in the four-batch table records: individual bike times, or one summary number per batch?

=== step === concept
## Two Spreads People Mix Up

People often confuse two very different spreads whenever batch size `n` grows. Maya's right-skewed repair times average 20 minutes with a typical spread (SD) of 20 minutes. The chart below puts both on the exact same 0 to 80 minute axis using 2,000 simulated batches of those times (you will run that simulation in R shortly).

<img src="www/lesson-diagrams/The-Sampling-Distribution-of-a-Statistic/data-vs-sampling-spread.svg" alt="Comparison on the same 0 to 80 minute axis showing individual bike repair time spread staying near 20 minutes across n equals 5, 30, and 120 while the sampling distribution of batch means narrows sharply from SE 8.93 down to 1.87 minutes" class="lesson-diagram">

The **data distribution** tracks individual bikes, so its spread `s` stays near 20 minutes whether Maya logs 5, 30, or 120 bikes. The **standard error** (`SE`) tracks the spread of a summary statistic across repeated batches, so for the sample mean it shrinks sharply as `n` grows.

=== step === widget
## Watch Batch Size Narrow the Mean

Maya's repair times follow a right-skewed exponential curve averaging 20 minutes (with SD 20). The explorer below draws that same right-skewed shape scaled to mean 1 and SD 1: keep **Skewed** selected and drag `n` from 1 up to 100.

::widget clt-sampler {"parent":"skew","n":5}

Notice both panels share a pinned horizontal axis. The left panel (individual observations) never shrinks, while the right panel (batch means) visibly tightens and tracks `sigma / sqrt(n)`.

=== step === quiz
## Match Each Quantity to Its Behavior

Pair each quantity from Maya's shop with how it behaves as batch size `n` grows from 5 to 120 bikes.

::match {"gate":true, "prompt":"Match each term on the left to its behavior on the right.", "pairs":[["Single bike repair time","Still ranges from quick tweaks to long overhauls"],["Sample SD s of one batch","Stays close to 20 minutes as n grows"],["Batch mean across weeks","Clusters tighter around 20 minutes as n grows"],["Standard error SE of the mean","Shrinks roughly like 20 divided by sqrt(n)"]], "ok":"Clean separation. Data spread reflects individual bikes, while standard error reflects how tightly a statistic repeats across batches.", "no":"Keep two worlds apart: raw bikes and their sample SD s do not calm down with bigger n, while repeated batch means and their SE do."}
::hint Ask whether each item describes one bike inside a batch or a summary measured across many batches.

=== step === concept
## Simulating Both Spreads at One Batch Size

Let us build the spread comparison from earlier in base R, starting with one batch size (`n = 30`). We draw repair times with `rexp(n, rate = 1 / 20)` (for an exponential curve, `rate = 1 / mean`, not the mean itself, so `1 / 20` gives mean 20 min and SD 20 min).

`set.seed(42)` makes the random draws reproducible, `numeric(reps)` creates a vector of `reps` zeros to fill in, and `seq_len(reps)` steps through `1` to `reps`.

```r
# Simulate one batch size (n = 30): data spread vs SE of the mean
set.seed(42)
reps <- 2000
n <- 30
sds <- numeric(reps)
means <- numeric(reps)
for (i in seq_len(reps)) {
  x <- rexp(n, rate = 1 / 20)
  sds[i] <- sd(x)
  means[i] <- mean(x)
}
round(c(avg_sd = mean(sds), se_mean = sd(means), theory = 20 / sqrt(n)), 2)
#>  avg_sd se_mean  theory 
#>   19.42    3.68    3.65 
```

Across 2,000 batches of 30 bikes, `avg_sd` stays close to 20 minutes (`19.42`), while `se_mean` is only `3.68` minutes, right beside `20 / sqrt(30) = 3.65`.

=== step === concept
## Comparing Three Batch Sizes in One Loop

Now wrap that exact loop inside `for (n in c(5, 30, 120))` so R compares small, medium, and large batches side by side. The only new function is `cat()`, which prints one tidy line per batch size.

```r
# Compare average batch SD (data spread) with SE of the mean (sampling spread)
set.seed(42)
reps <- 2000
for (n in c(5, 30, 120)) {
  sds <- numeric(reps)
  means <- numeric(reps)
  for (i in seq_len(reps)) {
    x <- rexp(n, rate = 1 / 20)
    sds[i] <- sd(x)
    means[i] <- mean(x)
  }
  cat("n =", n, "| avg_sd =", round(mean(sds), 1),
      "| se_mean =", round(sd(means), 2), "| theory =", round(20 / sqrt(n), 2), "\n")
}
#> n = 5 | avg_sd = 17.5 | se_mean = 8.93 | theory = 8.94 
#> n = 30 | avg_sd = 19.4 | se_mean = 3.62 | theory = 3.65 
#> n = 120 | avg_sd = 19.9 | se_mean = 1.87 | theory = 1.83 
```

The average batch SD stays near 20 minutes (dipping slightly to 17.5 at `n = 5` because tiny batches often miss rare long fixes).

Meanwhile, `se_mean` falls more than fourfold from 8.93 to 1.87 minutes, matching `20 / sqrt(n)` (8.94, 3.65, and 1.83). At `n = 30`, `se_mean` shifts from `3.68` to `3.62` only because the `n = 5` loop drew random numbers first.

=== step === quiz
## Predict What Happens When n Quadruples

Maya expands her Friday audit from `n = 30` bikes to `n = 120` bikes (four times as many). Predict what the final line of this R block prints.

::predict {"correct":2, "gate":true, "code":"set.seed(42)\nreps <- 2000\nmeans30 <- numeric(reps)\nmeans120 <- numeric(reps)\nsds120 <- numeric(reps)\nfor (i in seq_len(reps)) {\n  means30[i] <- mean(rexp(30, rate = 1 / 20))\n  x120 <- rexp(120, rate = 1 / 20)\n  means120[i] <- mean(x120)\n  sds120[i] <- sd(x120)\n}\nround(c(se_30 = sd(means30), se_120 = sd(means120), avg_sd_120 = mean(sds120)), 2)", "ok":"Spot on. Quadrupling n multiplies sqrt(n) by 2, which cuts se_120 to roughly half of se_30 (1.84 vs 3.62) while avg_sd_120 stays near 20 (19.88).", "no":"Remember the square root: 4 times as many bikes cuts the standard error in half, not to a quarter, while the average individual SD stays near 20."}
- `se_30 = 3.62, se_120 = 0.91, avg_sd_120 = 19.88`
- `se_30 = 3.62, se_120 = 1.84, avg_sd_120 = 19.88`
- `se_30 = 3.62, se_120 = 1.84, avg_sd_120 = 9.94`
::hint Square root of 4 is 2, so SE shrinks by a factor of 2, not 4. Individual bike spread never shrinks.

=== step === concept
## Mean vs Median: Two Centers, Two Spreads

Every summary statistic gets its own sampling distribution, not just the mean. Rare long fixes pull the mean right while leaving the middle bike lower, and for an exponential curve, the exact population median is mean times natural log(2), here `20 * log(2) = 13.86` minutes.

```r
# Compare sampling distributions of the mean and median at n = 30
set.seed(42)
reps <- 2000
means <- numeric(reps)
meds <- numeric(reps)
for (i in seq_len(reps)) {
  x <- rexp(30, rate = 1 / 20)
  means[i] <- mean(x)
  meds[i] <- median(x)
}
round(c(mean_ctr = mean(means), mean_se = sd(means),
        med_ctr = mean(meds), med_se = sd(meds)), 2)
#> mean_ctr  mean_se  med_ctr   med_se 
#>    19.96     3.68    14.13     3.64 
```

The batch mean centers at 19.96 minutes (`SE = 3.68`, slightly shifted from `3.62` in the three-size loop by a fresh random draw position), while the batch median centers near 14.13 minutes (`SE = 3.64`).

Like the mean's SE, a median's SE also shrinks at a `1 / sqrt(n)` rate as batch size grows. On these strongly skewed repair times its SE happens to match the mean's (whereas on bell-shaped data it is about 25% larger).

=== step === concept
## Proportions: Counting Rare Frame Cracks

Now switch to Maya's second Friday log: rare hairline frame cracks affecting 4% of bikes (`p = 0.04`).

Here `rbinom(n, size = 1, prob = 0.04)` flips `n` biased coins, returning `1` for a cracked frame and `0` for an intact bike. Taking `mean()` gives the batch crack proportion, whose theoretical SE follows the binomial formula `sqrt(p * (1 - p) / n)` (with `1 - 0.04 = 0.96`).

```r
# Simulate weekly (n = 25) vs quarterly (n = 250) crack-rate audits
set.seed(42)
reps <- 2000
for (n in c(25, 250)) {
  props <- numeric(reps)
  for (i in seq_len(reps)) {
    props[i] <- mean(rbinom(n, size = 1, prob = 0.04))
  }
  cat("n =", n,
      "| avg_p =", round(mean(props), 3),
      "| se_p =", round(sd(props), 3),
      "| theory =", round(sqrt(0.04 * 0.96 / n), 3),
      "| zero_share =", round(mean(props == 0), 3), "\n")
}
#> n = 25 | avg_p = 0.041 | se_p = 0.039 | theory = 0.039 | zero_share = 0.344 
#> n = 250 | avg_p = 0.04 | se_p = 0.013 | theory = 0.012 | zero_share = 0 
```

The expression `props == 0` marks each zero-crack batch as `TRUE`, and because R counts `TRUE` as 1 and `FALSE` as 0, `mean(props == 0)` reports their share.

In weekly 25-bike checks, 34.4% of batches find zero cracks (`avg_p = 0.041`, `se_p = 0.039`, matching theory `0.039`). In quarterly 250-bike checks, the center stays at `avg_p = 0.04`, zero-crack batches drop to 0, and `se_p` shrinks to 0.013 (theory 0.012).

=== step === quiz
## Fill the Pattern for Sampling Distributions

Complete the sentence using the exact terms from this lesson.

::fill-blank {"gate":true, "prompt":"Across repeated batches of size n, individual repair times follow the ___ distribution, while a batch summary follows its own ___ distribution whose spread is called the ___.", "blanks":["data","sampling","standard error"], "bank":["data","sampling","standard error","normal","variance","skewed"], "ok":"You nailed the distinction: raw values form the data distribution, repeated summaries form the sampling distribution, and the spread of that summary is its standard error.", "no":"Check which label names the raw bikes, which names the repeated summary statistic, and which names the summary's spread."}
::hint Start with the raw bike values, move to the repeated batch summary, and end with the name for a summary's spread.

=== step === tryit
## Your Turn: Simulate Median and Variance

Complete the two `____` blanks inside the `for` loop to build the sampling distributions of the **median** and **variance** for batches of `n = 20` bike repairs to measure both standard errors.

```r
# Simulate sampling distributions of median and variance (n = 20)
set.seed(42)
reps <- 2000
meds <- numeric(reps)
vars <- numeric(reps)
for (i in seq_len(reps)) {
  x <- rexp(20, rate = 1 / 20)
  meds[i] <- ____
  vars[i] <- ____
}
round(c(se_med = sd(meds), se_var = sd(vars)), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*(?:seq_len[ \\t]*[(][ \\t]*(?:reps|2000)[ \\t]*[)]|1[ \\t]*:[ \\t]*(?:reps|2000))[ \\t]*[)][ \\t]*\\{)(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:<<-|->|\\bassign[ \\t]*[(]|(?:[(]|,|\\+|\\*|-|/)[ \\t]*(?:meds|vars|reps|x)(?:[ \\t]*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?[ \\t]*<-|\\b(?:meds|vars)[ \\t]*\\x5B(?![ \\t]*i[ \\t]*\\x5D)[^\\x5D\\n]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*(meds|vars|reps)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;{}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*(meds|vars)[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;{}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*\\2[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#}\\n]*\\}(?:[^#}\\n]*\\b(?:meds|vars)(?:[ \\t]*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?[ \\t]*(?:<-|=)(?![=])|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?[ \\t]*(?:meds|vars)(?:[ \\t]*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*(?:seq_len[ \\t]*[(][ \\t]*(?:reps|2000)[ \\t]*[)]|1[ \\t]*:[ \\t]*(?:reps|2000))[ \\t]*[)][ \\t]*\\{[^}]*(?:^|\\n|\\{|;)[ \\t]*meds[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?median[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*x[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?0?\\.50?(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?|names[ \\t]*=[ \\t]*F(?:ALSE)?)){0,2}[ \\t]*[)]))[ \\t]*[)]|(?:(?:stats::)?median[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*x[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?0?\\.50?(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?|names[ \\t]*=[ \\t]*F(?:ALSE)?)){0,2}[ \\t]*[)]))(?:[ \\t]*\\}|[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))[^}]*\\}))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*(?:seq_len[ \\t]*[(][ \\t]*(?:reps|2000)[ \\t]*[)]|1[ \\t]*:[ \\t]*(?:reps|2000))[ \\t]*[)][ \\t]*\\{[^}]*(?:^|\\n|\\{|;)[ \\t]*vars[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?var[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))[ \\t]*[)]|(?:(?:stats::)?var[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))(?:[ \\t]*\\}|[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))[^}]*\\}))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*meds[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?median[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*x[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?0?\\.50?(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?|names[ \\t]*=[ \\t]*F(?:ALSE)?)){0,2}[ \\t]*[)]))[ \\t]*[)]|(?:(?:stats::)?median[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*x[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?0?\\.50?(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?|names[ \\t]*=[ \\t]*F(?:ALSE)?)){0,2}[ \\t]*[)]))(?:[ \\t]*\\}|[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*vars[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:(?:stats::)?var[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))[ \\t]*[)]|(?:(?:stats::)?var[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*x(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2))(?:[ \\t]*\\}|[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:stats::)?sd[ \\t]*[(][ \\t]*meds(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:stats::)?sd[ \\t]*[(][ \\t]*vars(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)])[\\s\\S]*$","gate":true,"ok":"Nice work! You simulated two distinct sampling distributions in one loop and measured both standard errors (se_med = 4.51, se_var = 257.33).","no":"Fill meds[i] using the median function on x, and fill vars[i] using the variance function on x. Keep the loop and final sd() summary intact."}
::hint Call the base R function for the middle value on x inside meds[i], and the function for sample variance on x inside vars[i].
::hint Those two base R functions are median(x) and var(x).
::solution
```r
# Simulate sampling distributions of median and variance (n = 20)
set.seed(42)
reps <- 2000
meds <- numeric(reps)
vars <- numeric(reps)
for (i in seq_len(reps)) {
  x <- rexp(20, rate = 1 / 20)
  meds[i] <- median(x)
  vars[i] <- var(x)
}
round(c(se_med = sd(meds), se_var = sd(vars)), 2)
#> se_med se_var 
#>   4.51 257.33 
```

=== step === concept
## Testing the Bell-Curve Shortcut

Knowing a statistic's `SE` tempts people to apply the quick 95% **normal shortcut**: `center - 1.96 * SE` to `center + 1.96 * SE` (where `1.96` comes from `qnorm(0.975)`, leaving 2.5% in each tail of a bell curve).

We can test that shortcut directly by comparing it with `quantile(v, c(0.025, 0.975))`, the real 2.5% and 97.5% cutoffs from our 2,000 simulated draws. Below, `unname()` strips the percent labels and `c(-1, 1)` subtracts and adds the margin in one line.

```r
# Compare simulated 95% quantiles against the normal shortcut (mean, n = 30)
set.seed(42)
reps <- 2000
means30 <- numeric(reps)
for (i in seq_len(reps)) {
  means30[i] <- mean(rexp(30, rate = 1 / 20))
}
sim_q <- unname(quantile(means30, c(0.025, 0.975)))
norm_q <- mean(means30) + c(-1, 1) * 1.96 * sd(means30)
round(c(sim_lo = sim_q[1], sim_hi = sim_q[2],
        norm_lo = norm_q[1], norm_hi = norm_q[2]), 1)
#>  sim_lo  sim_hi norm_lo norm_hi 
#>    13.4    27.8    12.7    27.2 
```

For the batch mean at `n = 30`, the simulated range (13.4 to 27.8 minutes) and the normal shortcut (12.7 to 27.2 minutes) agree closely, sitting within about 0.6 to 0.7 minutes at both tails.

=== step === concept
## When Sample Variance Breaks the Bell Curve

Now run the exact same test on **sample variance** for one mechanic's small morning batch (`n = 8`) versus a large haul (`n = 120`).

```r
# Test normal cutoffs on sample variance at n = 8 vs n = 120
set.seed(42)
reps <- 2000
for (n in c(8, 120)) {
  vars <- numeric(reps)
  for (i in seq_len(reps)) {
    vars[i] <- var(rexp(n, rate = 1 / 20))
  }
  sim_q <- unname(quantile(vars, c(0.025, 0.975)))
  norm_q <- mean(vars) + c(-1, 1) * 1.96 * sd(vars)
  cat("n =", n, "| mean =", round(mean(vars)), "| SE =", round(sd(vars)),
      "| sim =", round(sim_q[1]), "to", round(sim_q[2]),
      "| norm =", round(norm_q[1]), "to", round(norm_q[2]), "\n")
}
#> n = 8 | mean = 405 | SE = 411 | sim = 47 to 1457 | norm = -401 to 1211 
#> n = 120 | mean = 401 | SE = 107 | sim = 236 to 652 | norm = 192 to 610 
```

At `n = 8` (`mean = 405`, true variance = `20^2 = 400`), the normal lower cutoff drops to `-401` (impossible, because squared deviations cannot be negative!), while the simulated upper tail stretches to `1457`, well past `1211`.

Even on bell-shaped raw data, small-sample variance leans right because it follows a scaled chi-squared curve; on skewed repair times, the right tail is even longer. By `n = 120` (`mean = 401`, true variance = `20^2 = 400`, `SE = 107`), both bounds stay positive (236 to 652 vs 192 to 610), though mild skew still shows.

=== step === quiz
## Estimate the Broken Lower Cutoff

Suppose another small morning batch from Maya's shop has a variance center of `380` and a standard error of `350`. Slide to the normal shortcut's lower cutoff (`mean - 1.96 * SE`).

::slider-guess {"gate":true, "min":-550, "max":100, "step":1, "start":0, "answer":-306, "tol":35, "label":"Estimated lower cutoff (380 - 1.96 * 350):", "unit":"", "ok":"Right on target. 380 - 1.96 times 350 is -306, another negative variance that cannot exist.", "no":"Try approximating 1.96 as 2: start at 380 and subtract roughly 2 times 350."}
::hint Approximate 1.96 as 2, so the drop is just under 700.
::hint Subtract 686 from 380 to see how far below zero it falls.

=== step === concept
## When Rare Proportions Hit the Zero Wall

Rare binary events break the normal shortcut in a similar way when they pile up against zero. Compare Maya's weekly crack audit (`n = 25`, `p = 0.04`) with a quarterly audit (`n = 250`, `p = 0.04`).

```r
# Test normal cutoffs on rare frame-crack proportions (p = 0.04)
set.seed(42)
reps <- 2000
for (n in c(25, 250)) {
  props <- numeric(reps)
  for (i in seq_len(reps)) {
    props[i] <- mean(rbinom(n, size = 1, prob = 0.04))
  }
  sim_q <- unname(quantile(props, c(0.025, 0.975)))
  norm_q <- mean(props) + c(-1, 1) * 1.96 * sd(props)
  cat("n =", n,
      "| sim =", sprintf("%.3f", sim_q[1]), "to", sprintf("%.3f", sim_q[2]),
      "| norm =", sprintf("%.3f", norm_q[1]), "to", sprintf("%.3f", norm_q[2]), "\n")
}
#> n = 25 | sim = 0.000 to 0.120 | norm = -0.036 to 0.119 
#> n = 250 | sim = 0.016 to 0.064 | norm = 0.015 to 0.064 
```

`sprintf("%.3f", ...)` keeps three decimal places neatly. At `n = 25`, the expected crack count is just `25 * 0.04 = 1`, so real batches slam into the zero wall (`0.000 to 0.120`) while the normal shortcut spills negative (`-0.036 to 0.119`).

A standard rule of thumb checks for at least **10 expected events and 10 expected non-events**: at `n = 250`, `250 * 0.04 = 10` cracks, and the two ranges match tightly (`0.016 to 0.064` vs `0.015 to 0.064`).

=== step === quiz
## Spot Every Broken Normal Shortcut

Select every summary below where the symmetric shortcut (`center +/- 1.96 * SE`) breaks in the tails.

::multi-select {"correct":[2,3], "gate":true, "ok":"Correct! Small-sample variance at n = 8 is heavily right-skewed with a negative lower bound, and a 4% rate in 25 bikes expects only 1 crack, hitting the zero wall.", "no":"Check which two summaries have skewed tails or hit zero: mean at n = 30 and a 4% rate at n = 250 (10 expected cracks) both line up closely."}
- Batch mean repair time from `n = 30` bikes.
- Repair-time variance from `n = 8` bikes.
- Frame-crack rate from `n = 25` bikes when the true rate is 4%.
- Frame-crack rate from `n = 250` bikes when the true rate is 4%.
::hint Check expected crack count (`n * p >= 10`) for proportions, and recall what happened to variance at `n = 8`.

=== step === concept
## All Three Cutoff Tests Side by Side

Putting all three tests onto one picture with zero aligned vertically makes the pattern unmistakable.

<img src="www/lesson-diagrams/The-Sampling-Distribution-of-a-Statistic/normal-cutoff-vs-tails.svg" alt="Three aligned cutoff checks comparing simulated 2.5% to 97.5% intervals against center plus or minus 1.96 SE, showing batch mean n equals 30 matching closely while the normal shortcuts for variance at n equals 8 and crack rate at n equals 25 both spill left past zero" class="lesson-diagram">

The batch mean at `n = 30` sits comfortably right of zero and matches the dashed bell-curve bracket. The normal shortcuts for variance at `n = 8` and crack rate at `n = 25` both spill left past zero into impossible negative territory, and the shortcut for variance also misses its long upper tail on the right.

=== step === tryit
## Your Turn: Test the Normal Cutoff in R

`props25` already holds 2,000 simulated weekly crack rates (`n = 25`, `p = 0.04`). Fill the two `____` blanks to compute the simulated 2.5% and 97.5% bounds with `quantile()` and the normal shortcut using `mean()`, `sd()`, and `1.96`.

```r
# Compare simulated 95% bounds against the normal shortcut (n = 25, p = 0.04)
set.seed(42)
reps <- 2000
props25 <- numeric(reps)
for (i in seq_len(reps)) {
  props25[i] <- mean(rbinom(25, size = 1, prob = 0.04))
}
sim_bounds <- ____
norm_bounds <- ____
round(sim_bounds, 3)
round(norm_bounds, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for\\s*[(]\\s*i\\s*in\\s*(?:seq_len[(]\\s*(?:reps|2000)\\s*[)]|1\\s*:\\s*(?:reps|2000))\\s*[)]\\s*\\{)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*(sim_bounds|norm_bounds|props25|reps)\\s*(?:<-|=)(?![=])(?:[^\\n#]*[;{}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*\\1\\s*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*props25\\s*\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)(?![=])(?:[^\\n#]*[;{}]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?)[ \\t]*props25\\s*\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[^#\\n]*(?:<<-|->|\\bassign\\s*[(]|(?:[(]|,|\\+|\\*|-|/)\\s*(?:sim_bounds|norm_bounds|props25|reps)(?:\\s*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?\\s*<-|\\b(?:sim_bounds|norm_bounds)\\s*\\x5B[^\\x5D\\n]{0,80}\\x5D{1,2}\\s*(?:<-|=)(?![=])|\\bprops25\\s*\\x5B(?![ \\t]*i[ \\t]*\\x5D)[^\\x5D\\n]{0,80}\\x5D{1,2}\\s*(?:<-|=)(?![=])|\\b(?:sim_bounds|norm_bounds)\\s*(?:<-|=)(?![=])[^}]*\\}))(?![\\s\\S]*(?:^|\\n)[^#}\\n]*\\}(?:[^#}\\n]*\\bprops25(?:\\s*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?\\s*(?:<-|=)(?![=])|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{}])?[ \\t]*props25(?:\\s*\\x5B{1,2}[^\\x5D\\n]{0,80}\\x5D{1,2})?\\s*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*sim_bounds\\s*(?:<-|=)\\s*(?:[(]\\s*)?(?:(?:base::)?(?:unname|as\\.numeric)[(]\\s*(?:stats::)?quantile[(]\\s*props25\\s*,\\s*(?:probs\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)](?:\\s*,\\s*(?:na\\.rm\\s*=\\s*T(?:RUE)?|names\\s*=\\s*F(?:ALSE)?)){0,2}\\s*[)]\\s*[)]|(?:stats::)?quantile[(]\\s*props25\\s*,\\s*(?:probs\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)](?:\\s*,\\s*(?:na\\.rm\\s*=\\s*T(?:RUE)?|names\\s*=\\s*F(?:ALSE)?)){0,2}\\s*[)])(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*norm_bounds\\s*(?:<-|=)\\s*(?:[(]\\s*)?(?:(?:base::)?mean[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*[+-]\\s*(?:[(]\\s*)?(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)])(?:\\s*\\*\\s*(?:[(]\\s*)?(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)])(?:\\s*[)])?){1,2}(?:\\s*[)])?|(?:[(]\\s*)?(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)])(?:\\s*\\*\\s*(?:[(]\\s*)?(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)])(?:\\s*[)])?){1,2}(?:\\s*[)])?\\s*\\+\\s*(?:base::)?mean[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]|c[(]\\s*(?:base::)?mean[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*-\\s*(?:[(]\\s*)?(?:(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])\\s*\\*\\s*(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*\\*\\s*(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)]))(?:\\s*[)])?\\s*,\\s*(?:base::)?mean[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*\\+\\s*(?:[(]\\s*)?(?:(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])\\s*\\*\\s*(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]|(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*\\*\\s*(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)]))(?:\\s*[)])?\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*,\\s*(?:mean\\s*=\\s*)?(?:base::)?mean[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*,\\s*(?:sd\\s*=\\s*)?(?:stats::)?sd[(]\\s*props25(?:\\s*,\\s*na\\.rm\\s*=\\s*T(?:RUE)?)?\\s*[)]\\s*[)])(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*norm_bounds\\s*(?:<-|=)(?![=])\\s*(?=\\S)[^#\\n;]*\\b(?:stats::)?sd[(])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*norm_bounds\\s*(?:<-|=)(?![=])\\s*(?=\\S)[^#\\n;]*(?:1\\.96|(?:stats::)?qnorm[(]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{}])?[ \\t]*norm_bounds\\s*(?:<-|=)(?![=])\\s*(?=\\S)(?:[^#\\n;]*\\bmean[(][^#\\n;]*[)]\\s*-[^#\\n;]*c[(]\\s*-1\\s*,\\s*1\\s*[)]|[^#\\n;]*\\bmean[(][^#\\n;]*[)]\\s*\\+[^#\\n;]*c[(]\\s*1\\s*,\\s*-1\\s*[)]|[^#\\n;]*c[(]\\s*1\\s*,\\s*-1\\s*[)][^#\\n;]*\\+\\s*(?:base::)?mean[(]|[^#\\n;]*\\bmean[(][^#\\n;]*[)]\\s*-[^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|[^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)][^#\\n;]*(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])|[^#\\n;]*(?:1\\.96|(?:stats::)?qnorm[(]\\s*0?\\.975\\s*[)])[^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|[^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)][^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|(?!\\s*(?:[(]\\s*)?c[(]\\s*(?:base::)?mean)[^#\\n;]*\\bsd[(][^#\\n;]*\\bsd[(]|(?!\\s*(?:[(]\\s*)?c[(]\\s*(?:base::)?mean)[^#\\n;]*(?:1\\.96|qnorm[(]\\s*0?\\.975)[^#\\n;]*(?:1\\.96|qnorm[(]\\s*0?\\.975)|[^#\\n;]*(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)])[^#\\n;]*(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)])|[^#\\n;]*(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)][^#\\n;]*(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)])|(?![^#\\n;]*(?:c[(]\\s*-1\\s*,\\s*1\\s*[)]|c[(]\\s*1\\s*,\\s*-1\\s*[)]|(?:stats::)?qnorm[(]\\s*(?:p\\s*=\\s*)?c[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]\\s*[)]|c[(]\\s*(?:base::)?mean))[^#\\n;]*[+-]))[\\s\\S]*$","gate":true,"ok":"Well done. Simulated bounds stop at 0.00 to 0.12, while the normal shortcut prints -0.036 to 0.119, exposing the impossible negative rate.","no":"Use quantile() at c(0.025, 0.975) for sim_bounds, and center plus or minus 1.96 times sd(props25) for norm_bounds."}
::hint For sim_bounds, call quantile(props25, c(0.025, 0.975)) (optionally wrapped in unname()).
::hint For norm_bounds, write mean(props25) + c(-1, 1) times 1.96 times sd(props25).
::solution
```r
# Compare simulated 95% bounds against the normal shortcut (n = 25, p = 0.04)
set.seed(42)
reps <- 2000
props25 <- numeric(reps)
for (i in seq_len(reps)) {
  props25[i] <- mean(rbinom(25, size = 1, prob = 0.04))
}
sim_bounds <- unname(quantile(props25, c(0.025, 0.975)))
norm_bounds <- mean(props25) + c(-1, 1) * 1.96 * sd(props25)
round(sim_bounds, 3)
round(norm_bounds, 3)
#> [1] 0.00 0.12
#> [1] -0.036  0.119
```

=== step === quiz
## Order the Cutoff Check Workflow

Put these four steps in order to check whether `center +/- 1.96 * SE` holds for any statistic.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"That workflow works for every statistic: simulate repeated batches, compare simulated quantiles to the normal shortcut, and inspect both tails.", "no":"Start by generating one batch and computing its statistic before looping, computing bounds, and comparing the endpoints."}
- Draw a realistic batch of size n from the population model and compute the statistic.
- Repeat that draw many times in a loop to build the statistic's sampling distribution.
- Compute the simulated 2.5% and 97.5% quantiles alongside center +/- 1.96 * SE.
- Compare both endpoints, watching for impossible bounds or skewed tails that miss.
::hint You need a single-batch recipe before you can repeat it inside a loop, and you need the simulated vector before taking quantiles.

=== step === concept
## Quick Map of the Four Statistics

Here is the whole picture across Maya's four bike-share summaries:

| Statistic | Center in Maya's shop | Spread (SE) as n grows | When +/- 1.96 * SE breaks |
| --- | --- | --- | --- |
| Sample mean | 20.0 min | Shrinks like sigma / sqrt(n) | Very small n on strongly skewed data |
| Sample median | 13.9 min (true) | Shrinks at a 1 / sqrt(n) rate (proportional to 1 / sqrt(n)) | Small n or strongly skewed shapes |
| Sample proportion | 0.04 crack rate | Shrinks like sqrt(p * (1 - p) / n) | Rare events (`n * p` or `n * (1 - p)` under 10) |
| Sample variance | 400 min squared | Shrinks at a 1 / sqrt(n) rate (larger when skewed) | Small n (always right-skewed; worse on skewed data) |

One practical question remains: in real work, you rarely have the true shop model to rerun 2,000 times, so you need a way to estimate a statistic's standard error from a single observed sample.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation: The Exponential Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [R stats documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [R stats documentation: Sample Quantiles](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html)
- [R stats documentation: The Normal Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html)
- [OpenIntro Introduction to Modern Statistics: Foundations for Inference with Mathematical Models](https://openintro-ims.netlify.app/foundations-mathematical)

=== step === complete
## Lesson Complete

You can now separate raw data spread (`s`) from a statistic's sampling spread (`SE`), and simulate sampling distributions for means, medians, proportions, and variances in base R.

By comparing simulated 2.5% and 97.5% quantiles against `center +/- 1.96 * SE`, you can catch where small-sample variance and rare-event proportions break normal cutoffs in the tails. Next lesson covers estimating standard errors from a single sample.
