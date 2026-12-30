---
title: "Estimation and the Bootstrap Lesson 6: The Jackknife and Leave-One-Out Error"
catalog_blurb: "Measure estimate error, bias, and influence by leaving one point out."
description: "Implement the leave-one-out jackknife in base R to compute deterministic standard errors, estimate and remove bias, flag the most influential observation, and see why non-smooth statistics like the sample median break it."
post_type: "LESSON"
curriculum_id: "4.20.6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "6"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Two-Bootstrap-Intervals-and-When-They-Differ.html"
course_next: "Standard-Errors-for-Transformed-Estimates.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover
## The Jackknife and Leave-One-Out Error
<img src="www/lesson-scenes/Estimating-Error-by-Leaving-One-Out.svg" alt="A balance scale tipped down on the right by one overflowing amber rain gauge against three calm emerald rain gauges on the left" class="lesson-scene-img">

A county weather station logs weekly rainfall for nine spring weeks from one outdoor rain gauge. Most weeks bring gentle showers, leaving around twenty millimeters in the tube.

Then one fierce storm dumps 87 millimeters in a single week. The nine-week average jumps to 29 millimeters, and nobody on the flood-planning team knows how heavily that one week tilts the estimate.

Random resampling gives a slightly different answer each time it runs. Today you want a repeatable answer built straight from these nine weeks, with zero randomness.

When a single storm skews a small batch of readings, how can you measure how shaky your average is, and pinpoint how much one week moves it, without rolling random dice?

=== step === concept
## Drop One Reading at a Time

Start with a tiny four-week rainfall batch: `10`, `13`, `16`, and `25` millimeters. The full-sample average is `16` millimeters.

Drop one week at a time and average the three that remain. Leaving out `10` gives `18`, leaving out `13` gives `17`, leaving out `16` gives `16`, and leaving out `25` gives `13`.

<img src="www/lesson-diagrams/Estimating-Error-by-Leaving-One-Out/leave-one-out-grid.svg" alt="Four leave-one-out subsets of 10, 13, 16, and 25 showing the dropped week crossed out in amber and the remaining three emerald weeks averaged to 18, 17, 16, and 13" class="lesson-diagram">

This procedure is called the **jackknife**. Because it drops each observation once in turn, it always produces `n` subsets of size `n - 1` and gives the exact same result every time you run it.

Here, `numeric(n_mini)` creates a starting vector of `n_mini` zeros, and `mini[-i]` removes position `i` from `mini`.

```r
# Compute the four leave-one-out averages for a tiny batch
mini <- c(10, 13, 16, 25)
n_mini <- length(mini)
jack_mini <- numeric(n_mini)

for (i in 1:n_mini) {
  jack_mini[i] <- mean(mini[-i])
}

jack_mini
#> [1] 18 17 16 13
mean(mini)
#> [1] 16
mean(jack_mini)
#> [1] 16
```

All four leave-one-out averages are exact whole numbers: `18`, `17`, `16`, and `13`. Notice that their average (`16`) matches the full-sample average (`16`).

=== step === quiz
## Quick Check: Leaving One Out

::predict {"correct":1, "gate":true, "code":"mean(c(10, 13, 16, 25)[-4])", "ok":"Dropping 25 leaves 10, 13, and 16, whose sum is 39 and average is 13.", "no":"Remember that [-4] removes the fourth element (25), leaving the first three values to average."}
- 13
- 16
- 18
::hint Add the three values left after removing 25, then divide by 3.

=== step === concept
## Loop Through All Nine Weeks

Now apply the exact same loop to the county weather station's nine spring weeks, stored in chronological order. Week 7 holds the `87` mm storm.

In the code below, `round(jack_mean, 2)` trims each leave-one-out average to two decimal places so the vector is easy to scan.

```r
# Compute leave-one-out averages for all nine rainfall weeks
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

mean(rain)
#> [1] 29
round(jack_mean, 2)
#> [1] 30.75 29.62 30.62 29.00 29.88 30.88 21.75 28.75 29.75
```

The full nine-week average is exactly `29` mm. Every mild week you drop leaves the average clustered tightly between `28.75` and `30.88` mm, whereas dropping Week 7 plunges it down to `21.75` mm.

=== step === concept
## Why Leave-One-Out Shifts Are Tiny

Before turning those nine leave-one-out averages into a standard error, step back to the four-week batch `mini` (`10, 13, 16, 25`, average `16`) to see why their raw spread is too small.

<img src="www/lesson-diagrams/Estimating-Error-by-Leaving-One-Out/tiny-loo-shift.webp" alt="Four glass rain-gauge tubes on a wooden rack: three seated emerald tubes stepping upward, one taller amber tube lifted above its empty slot, a solid charcoal line at the third tube, and a dashed emerald line just below it at the second tube." data-caption="Lifting out one tall reading leaves three readings anchored together, so the leave-one-out average dips far less than the reading sticks out." class="lesson-intuition-img">

Because each subset still keeps `n - 1 = 3` of the original points, dropping one reading barely nudges the average away from `16`.

```r
# Compare raw gaps to leave-one-out shifts on mini
mini <- c(10, 13, 16, 25)
jack_mini <- c(18, 17, 16, 13)

raw_gap <- mini - mean(mini)
loo_shift <- mean(mini) - jack_mini
raw_gap
#> [1] -6 -3  0  9
loo_shift
#> [1] -2 -1  0  3
sum(raw_gap^2)
#> [1] 126
ss_mini <- sum(loo_shift^2)
ss_mini
#> [1] 14
```

Every leave-one-out shift (`-2, -1, 0, 3`) is exactly `1 / 3` (`1 / (n - 1)`) of its raw gap (`-6, -3, 0, 9`). Squaring those shrunk shifts makes `ss_mini` (`14`) exactly `9` times (`(n - 1)^2`) smaller than the raw sum of squares (`126`).

=== step === concept
## Scale Tiny Wiggles Back to an SE

Undo that shrinkage on `mini`'s printed `14` in three quick steps:

1. Multiply `14` by `(n - 1)^2` (`9`) to recover the raw sum of squares, `126`.
2. Divide `126` by `n - 1` (`3`) to get the sample variance, `42`.
3. Divide `42` by `n` (`4`) to get the variance of the mean, `10.5`.

One factor of `n - 1` cancels, leaving `(n - 1) / n * ss_mini` (`3 / 4 * 14 = 10.5`, which is `n - 1 = 3` times larger than simply averaging the sum with `1 / n * 14 = 3.5`). That is why `1.87` grows to `3.24` below.

```r
# Scale ss_mini back up to match the SE of the mean
mini <- c(10, 13, 16, 25)
n_mini <- length(mini)
jack_mini <- c(18, 17, 16, 13)
ss_mini <- sum((jack_mini - mean(jack_mini))^2)

round(sqrt(ss_mini / n_mini), 2)
#> [1] 1.87
round(sqrt((n_mini - 1) / n_mini * ss_mini), 2)
#> [1] 3.24
round(sd(mini) / sqrt(n_mini), 2)
#> [1] 3.24
```

Dividing `ss_mini` (`14`) by `n_mini` (`4`) yields `1.87`, far too small. Scaling the sum by `(n - 1) / n` yields `3.24`, identical to `sd(mini) / sqrt(n_mini)`.

This gives the **jackknife standard error**: `sqrt((n - 1) / n * sum((jack - mean(jack))^2))`, where `jack` holds the `n` leave-one-out estimates.

=== step === quiz
## Quick Check: Scaling Leave-One-Out Spread

::fill-blank {"gate":true, "prompt":"With n readings, the jackknife creates ___ subsets of size ___, and scales the sum of squared leave-one-out shifts by ___ before taking the square root.", "blanks":["n","n - 1","(n - 1) / n"], "bank":["n","n - 1","(n - 1) / n","1 / n","n / (n - 1)"], "ok":"Right! Each of the n leave-one-out subsets drops one value. Because (n - 1) / n multiplies the sum instead of the average, it sits just below 1 yet still makes the scaled value n - 1 times larger than dividing the sum by n.", "no":"Think about how many observations remain after dropping one, and why (n - 1) / n sits just below 1 when applied to the sum: it replaces dividing the sum by n, making the scaled value n - 1 times larger than simply dividing the sum by n."}
::hint For n = 4, we multiplied ss_mini = 14 by 3 / 4 before calling sqrt().

=== step === concept
## Check Against the Classic Formula

Now test that **jackknife standard error** formula on the full nine-week rainfall vector `rain`. Compare three numbers side by side: the ordinary `sd(jack_mean)`, the jackknife SE, and the classic SE `sd(rain) / sqrt(n)`.

In R, `all.equal()` checks whether two computed numbers match once tiny rounding differences are ignored.

```r
# Compare naive sd, jackknife SE, and classic SE on rain
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

naive_sd <- sd(jack_mean)
jack_se <- sqrt((n - 1) / n * sum((jack_mean - mean(jack_mean))^2))
classic_se <- sd(rain) / sqrt(n)

round(c(naive_sd = naive_sd, jack_se = jack_se, classic_se = classic_se), 4)
#>   naive_sd    jack_se classic_se 
#>     2.8187     7.5166     7.5166
all.equal(jack_se, classic_se)
#> [1] TRUE
```

Ordinary `sd(jack_mean)` reports `2.8187` mm, less than two-fifths of the sample SE (`7.5166` mm), because any two leave-one-out averages share seven identical weeks.

The jackknife SE reports `7.5166` mm, matching `sd(rain) / sqrt(n)` identically (`TRUE`). Better yet, this same loop works for estimates that shift gradually when you drop one reading, even when no simple textbook SE formula exists.

=== step === tryit
## Practice: Build the Jackknife SE Loop

Complete the two `____` blanks below to fill `jack_mean` using leave-one-out averages inside the `for` loop, and then compute `jack_se` using the jackknife standard error formula (not `sd(rain) / sqrt(n)`).

```r
# Compute the leave-one-out means and jackknife SE
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- ____
}

jack_se <- ____
round(jack_se, 2)
```

::check {"regex": "^(?=[\\s\\S]*\\bfor\\s*[(])(?=[\\s\\S]*\\bjack_se[ \\t]*(?:<-|=))(?=[\\s\\S]*\\brain\\b)(?![\\s\\S]*(?:#>|____|<<-|->|\\bassign[ \\t]*[(]|\\bprint[(][^)\\n]*\\b(?:rain|n|jack_mean|jack_se)\\b[ \\t]*(?:<-|=(?![=]))|\\b(?:rain|n|jack_se)[ \\t]*\\x5B(?:[^\\]\\n]{0,30}|[^\\]\\n]{0,30}\\x5B[^\\]\\n]{0,15}\\][^\\]\\n]{0,30})\\][ \\t]*(?:<-|=(?![=]))|\\bjack_mean[ \\t]*\\x5B(?:\\x5B|(?![ \\t]*i[ \\t]*\\])[^\\]\\n]{0,40}\\][ \\t]*(?:<-|=(?![=])))|\\bjack_mean[ \\t]*\\x5B[ \\t]*i[ \\t]*\\][ \\t]*(?:<-|=(?![=]))[\\s\\S]*?\\bjack_mean[ \\t]*\\x5B[ \\t]*i[ \\t]*\\][ \\t]*(?:<-|=(?![=]))|(?:[(,][ \\t]*|<-[^\\n;]{0,60})\\b(?:rain|n|jack_mean|jack_se)\\b(?:[ \\t]*\\x5B[^\\]\\n]{0,30}\\])?[ \\t]*<-))(?!(?:(?:[^\\n]*\\n)*)(?:> |(?=[^#\\n]*\\b(?:rain|n|jack_mean|jack_se)\\b)(?:[^#\\n]*(?:[;{})]|\\belse\\b))?[ \\t]*(?:(rain|n|jack_mean|jack_se)[ \\t]*(?:<-|=(?![=]))(?:[^\\n#]*(?:[;{})]|\\belse\\b)[ \\t]*|[^\\n]*\\n(?:[^\\n]*\\n)*?(?=[^#\\n]*\\b\\1\\b)(?:[^#\\n]*(?:[;{})]|\\belse\\b))?[ \\t]*)\\1[ \\t]*(?:<-|=(?![=]))|rain[ \\t]*(?:<-|=(?![=]))(?![ \\t]*c[(]\\s*15\\s*,\\s*24\\s*,\\s*16\\s*,\\s*29\\s*,\\s*22\\s*,\\s*14\\s*,\\s*87\\s*,\\s*31\\s*,\\s*23\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|n[ \\t]*(?:<-|=(?![=]))(?![ \\t]*(?:base::)?length[(]\\s*rain\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))))(?!(?:(?:(?!\\bfor[ \\t]*[(])[^#\\n])*(?:#[^\\n]*)?\\n)*(?:(?!\\bfor[ \\t]*[(])[^#\\n])*\\bfor[ \\t]*[(][^)\\n]*[)](?:(?=[^\\n#]*\\b(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?:[^\\n#]*[;{})])?[ \\t]*|[^\\n]*\\n(?:[^\\n]*\\n)*?(?=[^\\n#]*\\b(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?:[^#\\n]*[;{})])?[ \\t]*)(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?=(?:[^\\n]*\\n)*(?:[^#\\n]*;)?[ \\t]*for\\s*[(]\\s*i\\s*in\\s*(?:1[ \\t]*:[ \\t]*(?:n|(?:base::)?length[(]\\s*rain\\s*[)])|(?:base::)?seq_len[(]\\s*(?:n|(?:base::)?length[(]\\s*rain\\s*[)])\\s*[)]|(?:base::)?seq_along[(]\\s*rain\\s*[)])\\s*[)]\\s*(?:\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*jack_mean\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)\\s*(?:base::)?mean[(]\\s*rain\\x5B\\s*-\\s*i\\s*\\x5D(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*;?[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?\\}|jack_mean\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)\\s*(?:base::)?mean[(]\\s*rain\\x5B\\s*-\\s*i\\s*\\x5D(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)jack_se[ \\t]*(?:<-|=)[ \\t]*(?=(?:base::)?sqrt[(](?:(?!\\b(?:sum|mean)\\s*[(])[^#;]){0,80}\\b(?:base::)?(?:sum|mean)\\s*[(]\\s*[(]\\s*(?:jack_mean\\s*-\\s*(?:base::)?mean[(]\\s*jack_mean(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]|(?:base::)?mean[(]\\s*jack_mean(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*-\\s*jack_mean)\\s*[)]\\s*(?:\\^|\\*\\*)\\s*2(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])(?:base::)?sqrt[(]\\s*(?:(?:(?:(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)])\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])|[(]\\s*(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)])\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])\\s*[)])\\s*\\*\\s*(?:(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|[(]\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*[)])|(?:(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|[(]\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*[)])\\s*(?:\\*\\s*(?:(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)])\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])|[(]\\s*(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)])\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])\\s*[)])|/\\s*n\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)]|\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)]\\s*/\\s*n)|[(]\\s*n\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|[(]\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*[)])\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)])\\s*\\*\\s*(?:(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|[(]\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*[)])\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)]|[(]\\s*(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])\\s*[)]\\s*(?:/\\s*n|\\*\\s*(?:1\\s*/\\s*n|[(]\\s*1\\s*/\\s*n\\s*[)]))|[(]\\s*n\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:base::)?mean[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|(?:base::)?mean[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*\\*\\s*[(]\\s*n\\s*-\\s*1\\s*[)])|[(]\\s*(?:(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*/\\s*n|[(]\\s*[(]\\s*n\\s*-\\s*1\\s*[)]\\s*/\\s*n\\s*[)])\\s*\\*\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]|(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*\\*\\s*(?:[(]\\s*n\\s*-\\s*1\\s*[)]\\s*/\\s*n|[(]\\s*[(]\\s*n\\s*-\\s*1\\s*[)]\\s*/\\s*n\\s*[)])|[(]\\s*n\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:base::)?sum[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)]\\s*/\\s*n|[(]\\s*n\\s*-\\s*1\\s*[)]\\s*\\*\\s*(?:base::)?mean[(]\\s*[(][^()\\n]*[(][^()\\n]*[)][^()\\n]*[)][^()\\n]*[)])\\s*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work! Your loop computes all nine leave-one-out averages and scales their spread by (n - 1) / n to recover 7.52 mm.", "no": "Fill the loop with mean(rain[-i]), and compute jack_se with sqrt() around (n - 1) / n times sum((jack_mean - mean(jack_mean))^2)."}
::hint Inside the loop, drop week i with rain[-i] and pass that subset to mean().
::hint For jack_se, put parentheses around n - 1, divide by n, multiply (times) the sum of squared differences from mean(jack_mean), and wrap the whole expression in sqrt().
::solution
```r
# Compute the leave-one-out means and jackknife SE
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

jack_se <- sqrt((n - 1) / n * sum((jack_mean - mean(jack_mean))^2))
round(jack_se, 2)
```

=== step === concept
## Why Some Formulas Carry Bias

The jackknife also detects **bias**: whether a formula tends to land systematically too low or too high. Consider the plug-in variance `m2`, which averages squared deviations using `n` instead of `n - 1`.

Here `function(v)` defines a short reusable rule for any numeric vector `v`. Run it on `mini` beside `var(mini)`.

```r
# Compare plug-in variance m2 against unbiased sample variance
mini <- c(10, 13, 16, 25)
m2 <- function(v) mean((v - mean(v))^2)
c(m2_mini = m2(mini), var_mini = var(mini))
#>  m2_mini var_mini 
#>     31.5     42.0
```

At `n = 4`, `m2(mini)` lands at `31.5`, which is `10.5` below `var(mini)` (`42.0`), exactly one quarter too small. Now compute leave-one-out `m2` values on `mini`.

```r
# Compute leave-one-out plug-in variance values on mini
mini <- c(10, 13, 16, 25)
n_mini <- length(mini)
m2 <- function(v) mean((v - mean(v))^2)
jack_m2_mini <- numeric(n_mini)

for (i in 1:n_mini) {
  jack_m2_mini[i] <- m2(mini[-i])
}

jack_m2_mini
#> [1] 26 38 42  6
mean(jack_m2_mini)
#> [1] 28
```

The four leave-one-out values (`26`, `38`, `42`, and `6`) average to `28`. Dropping from `n = 4` to `n - 1 = 3` pulls `m2` down an extra `3.5` below `31.5`.

=== step === concept
## Scaling That Extra Dip Into a Bias Estimate

That extra `-3.5` dip is exactly `1 / 3` (`1 / (n - 1)`) of the full `-10.5` bias. Moving from `1 / 4` short to `1 / 3` short drops `m2` by an extra `1 / 3 - 1 / 4 = 1 / 12`, which is `1 / 3` of `1 / 4`.

Multiplying `-3.5` by `n - 1 = 3` recovers the full `-10.5` bias and lifts `31.5` straight back to `42.0`.

```r
# Scale the extra dip on mini back up to recover var(mini)
mini <- c(10, 13, 16, 25)
n_mini <- length(mini)
m2 <- function(v) mean((v - mean(v))^2)
m2_mini <- m2(mini)
jack_m2_mini <- c(26, 38, 42, 6)

jack_bias_mini <- (n_mini - 1) * (mean(jack_m2_mini) - m2_mini)
c(jack_bias = jack_bias_mini, m2_corr = m2_mini - jack_bias_mini)
#> jack_bias   m2_corr 
#>     -10.5      42.0
```

`jack_bias_mini` prints `-10.5`, and subtracting it from `31.5` gives `m2_corr = 42.0`, matching `var(mini)` exactly.

In general, call the full-sample statistic `theta_hat`. Multiplying `mean(jack) - theta_hat` by `(n - 1)` gives the **jackknife bias**: `(n - 1) * (mean(jack) - theta_hat)`. Subtracting that bias gives the **bias-corrected estimate**: `theta_hat - jack_bias`.

=== step === concept
## Test Bias Correction on Variance

Run the leave-one-out loop on `rain` using `m2` instead of `mean`, then compute `jack_bias` and `m2_corr`.

```r
# Estimate and remove bias from m2 on the nine rainfall weeks
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
m2 <- function(v) mean((v - mean(v))^2)
m2_hat <- m2(rain)
jack_m2 <- numeric(n)

for (i in 1:n) {
  jack_m2[i] <- m2(rain[-i])
}

round(mean(jack_m2), 2)
#> [1] 444.94
jack_bias <- (n - 1) * (mean(jack_m2) - m2_hat)
m2_corr <- m2_hat - jack_bias
round(c(m2_hat = m2_hat, jack_bias = jack_bias, m2_corr = m2_corr, sample_var = var(rain)), 2)
#>     m2_hat  jack_bias    m2_corr sample_var 
#>      452.0      -56.5      508.5      508.5
all.equal(m2_corr, var(rain))
#> [1] TRUE
```

Because `mean(jack_m2)` (`444.94`) dips below `m2_hat` (`452.0`), multiplying that drop by `8` produces a negative bias of `-56.5`. Subtracting `-56.5` lifts `452.0` straight to `508.5`, recovering `var(rain)` identically (`TRUE`).

=== step === quiz
## Quick Check: Reading Bias Direction

Suppose a statistic underestimates the truth, so the average of its leave-one-out values `mean(jack)` falls below the full-sample estimate `theta_hat`. What happens when you compute `jack_bias` and `theta_hat - jack_bias`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. When mean(jack) sits below theta_hat, jack_bias is negative, so subtracting it adds a positive adjustment that lifts theta_hat upward.", "no":"Check the subtraction order: (n - 1) times (mean(jack) minus theta_hat) is negative when mean(jack) is smaller, and subtracting a negative number increases the result."}
- jack_bias is positive, so subtracting it pulls theta_hat down.
- jack_bias is negative, so subtracting it lifts theta_hat up.
- jack_bias equals zero, so theta_hat stays unchanged.
::hint Plug in 445 for mean(jack) and 452 for theta_hat, then subtract the resulting bias from 452.

=== step === concept
## Find Which Week Drives the Average

Now switch from bias to influence: you already computed `jack_mean` for all nine weeks. Comparing each one to `theta_hat <- mean(rain)` reveals how strongly each single week moves the average.

The **leave-one-out shift** is `shift <- theta_hat - jack_mean`. A positive shift means removing that week makes the average drop, so that week was pulling the average upward.

In the code below, `data.frame()` builds a tidy table (`row.names = FALSE` hides extra row numbers). Then `abs()` removes minus signs to keep only the shift size, and `which.max()` returns the position of the largest value.

```r
# Compute leave-one-out shifts and find the largest magnitude
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
theta_hat <- mean(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

shift <- theta_hat - jack_mean
influence_tbl <- data.frame(week = 1:n, rain_mm = rain, jack_mean = round(jack_mean, 2), shift_mm = round(shift, 2))
print(influence_tbl, row.names = FALSE)
#>  week rain_mm jack_mean shift_mm
#>     1      15     30.75    -1.75
#>     2      24     29.62    -0.62
#>     3      16     30.62    -1.62
#>     4      29     29.00     0.00
#>     5      22     29.88    -0.88
#>     6      14     30.88    -1.88
#>     7      87     21.75     7.25
#>     8      31     28.75     0.25
#>     9      23     29.75    -0.75
top_week <- which.max(abs(shift))
c(top_week = top_week, top_shift = round(shift[top_week], 2))
#>  top_week top_shift 
#>      7.00      7.25
```

Week 4 (`29` mm) equals the overall average, so its shift is `0.00` mm. Week 7 (`87` mm) stands alone with a `+7.25` mm shift, nearly four times larger than the next-biggest pull (`-1.88` mm in Week 6).

=== step === widget
## Inspect Each Week's Influence

The chart below plots the absolute value (size without the sign, rounded to two decimal places) of each week's leave-one-out shift in millimeters, so every week rises upward from zero. Toggle between `bar` and `point` to compare the single storm against the other eight weeks.

::widget chart-plotter {"data":[{"x":"W1","y":1.75},{"x":"W2","y":0.62},{"x":"W3","y":1.62},{"x":"W4","y":0.00},{"x":"W5","y":0.88},{"x":"W6","y":1.88},{"x":"W7","y":7.25},{"x":"W8","y":0.25},{"x":"W9","y":0.75}],"geoms":["bar","point"],"x":"week","y":"abs_shift","code":{"bar":"ggplot(df, aes(factor(week, levels = c(\"W1\", \"W2\", \"W3\", \"W4\", \"W5\", \"W6\", \"W7\", \"W8\", \"W9\")), abs_shift)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"week\", y = \"absolute shift (mm)\")","point":"ggplot(df, aes(factor(week, levels = c(\"W1\", \"W2\", \"W3\", \"W4\", \"W5\", \"W6\", \"W7\", \"W8\", \"W9\")), abs_shift)) +\n  geom_point(size = 3, color = \"#1f7a55\") +\n  labs(x = \"week\", y = \"absolute shift (mm)\")"}}

That single `7.25` mm spike at `W7` dominates the picture, making it obvious why reporting `29` mm alone hides how fragile the average is.

=== step === quiz
## Quick Check: Match Each Jackknife Quantity

::match {"gate":true, "prompt":"Match each jackknife expression to the job it performs.", "pairs":[["jack[i]","Estimate with reading i dropped"],["theta_hat - jack[i]","Signed influence of reading i"],["sqrt((n - 1) / n * sum((jack - mean(jack))^2))","Deterministic standard error"],["(n - 1) * (mean(jack) - theta_hat)","Estimated systematic bias"]], "ok":"All four pieces click together: one leave-one-out loop gives you individual subsets, shifts, standard error, and bias.", "no":"Look at the building blocks: subtracting jack[i] measures shift, multiplying the mean gap by (n - 1) measures bias, and taking the scaled square root measures standard error."}
::hint Start with the simplest expression (jack[i]) and notice which formula uses sqrt() to return units matching the estimate.

=== step === tryit
## Practice: Flag the Most Influential Week

Complete the two `____` blanks below to compute the signed leave-one-out shifts `shift` (subtracting `jack_mean` from `theta_hat` so a week pulling the average up has a positive shift) and store the index of the largest shift magnitude in `top_week`.

```r
# Compute each week's shift and find the most influential week
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
theta_hat <- mean(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

shift <- ____
top_week <- ____
c(top_week = top_week, top_shift = round(shift[top_week], 2))
```

::check {"regex": "^(?=[\\s\\S]*\\bfor\\s*[(])(?=[\\s\\S]*\\bshift[ \\t]*(?:<-|=))(?=[\\s\\S]*\\btop_week[ \\t]*(?:<-|=))(?![\\s\\S]*(?:#>|____|<<-|->|\\bassign[ \\t]*[(]|\\bprint[(][^)\\n]*\\b(?:rain|n|theta_hat|jack_mean|shift|top_week)\\b[ \\t]*(?:<-|=(?![=]))|\\b(?:rain|n|theta_hat|shift|top_week)[ \\t]*\\x5B(?:[^\\]\\n]{0,30}|[^\\]\\n]{0,30}\\x5B[^\\]\\n]{0,15}\\][^\\]\\n]{0,30})\\][ \\t]*(?:<-|=(?![=]))|\\bjack_mean[ \\t]*\\x5B(?:\\x5B|(?![ \\t]*i[ \\t]*\\])[^\\]\\n]{0,40}\\][ \\t]*(?:<-|=(?![=])))|\\bjack_mean[ \\t]*\\x5B[ \\t]*i[ \\t]*\\][ \\t]*(?:<-|=(?![=]))[\\s\\S]*?\\bjack_mean[ \\t]*\\x5B[ \\t]*i[ \\t]*\\][ \\t]*(?:<-|=(?![=]))|(?:[(,][ \\t]*|<-[^\\n;]{0,60})\\b(?:rain|n|theta_hat|jack_mean|shift|top_week)\\b(?:[ \\t]*\\x5B[^\\]\\n]{0,30}\\])?[ \\t]*<-))(?!(?:(?:[^\\n]*\\n)*)(?:> |(?=[^#\\n]*\\b(?:rain|n|theta_hat|jack_mean|shift|top_week)\\b)(?:[^#\\n]*(?:[;{})]|\\belse\\b))?[ \\t]*(?:(rain|n|theta_hat|jack_mean|shift|top_week)[ \\t]*(?:<-|=(?![=]))(?:[^\\n#]*(?:[;{})]|\\belse\\b)[ \\t]*|[^\\n]*\\n(?:[^\\n]*\\n)*?(?=[^#\\n]*\\b\\1\\b)(?:[^#\\n]*(?:[;{})]|\\belse\\b))?[ \\t]*)\\1[ \\t]*(?:<-|=(?![=]))|rain[ \\t]*(?:<-|=(?![=]))(?![ \\t]*c[(]\\s*15\\s*,\\s*24\\s*,\\s*16\\s*,\\s*29\\s*,\\s*22\\s*,\\s*14\\s*,\\s*87\\s*,\\s*31\\s*,\\s*23\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|n[ \\t]*(?:<-|=(?![=]))(?![ \\t]*(?:base::)?length[(]\\s*rain\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|theta_hat[ \\t]*(?:<-|=(?![=]))(?![ \\t]*(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))))(?!(?:(?:(?!\\bfor[ \\t]*[(])[^#\\n])*(?:#[^\\n]*)?\\n)*(?:(?!\\bfor[ \\t]*[(])[^#\\n])*\\bfor[ \\t]*[(][^)\\n]*[)](?:(?=[^\\n#]*\\b(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?:[^\\n#]*[;{})])?[ \\t]*|[^\\n]*\\n(?:[^\\n]*\\n)*?(?=[^\\n#]*\\b(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?:[^#\\n]*[;{})])?[ \\t]*)(?:rain|n|jack_mean)[ \\t]*(?:<-|=(?![=])))(?=(?:[^\\n]*\\n)*(?:[^#\\n]*;)?[ \\t]*for\\s*[(]\\s*i\\s*in\\s*(?:1[ \\t]*:[ \\t]*(?:n|(?:base::)?length[(]\\s*rain\\s*[)])|(?:base::)?seq_len[(]\\s*(?:n|(?:base::)?length[(]\\s*rain\\s*[)])\\s*[)]|(?:base::)?seq_along[(]\\s*rain\\s*[)])\\s*[)]\\s*(?:\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*jack_mean\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)\\s*(?:base::)?mean[(]\\s*rain\\x5B\\s*-\\s*i\\s*\\x5D(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)][ \\t]*;?[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?\\}|jack_mean\\x5B\\s*i\\s*\\x5D\\s*(?:<-|=)\\s*(?:base::)?mean[(]\\s*rain\\x5B\\s*-\\s*i\\s*\\x5D(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)shift[ \\t]*(?:<-|=)[ \\t]*(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|[(][ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean[ \\t]*[)])(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)top_week[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?which\\.max[(][ \\t]*(?:(?:base::)?abs[(][ \\t]*(?:shift|(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))|[(][ \\t]*(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:base::)?abs[(][ \\t]*(?:shift|(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))|[(][ \\t]*(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*[)])[ \\t]*[)][ \\t]*[)]|(?:shift|[(][ \\t]*shift[ \\t]*[)]|[(][ \\t]*(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:shift|[(][ \\t]*shift[ \\t]*[)]|[(][ \\t]*(?:(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*-[ \\t]*jack_mean|jack_mean[ \\t]*-[ \\t]*(?:theta_hat|(?:base::)?mean[(]\\s*rain(?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]))[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)])[ \\t]*[)]|(?:base::)?which[(][ \\t]*(?:(?:base::)?abs[(][ \\t]*shift[ \\t]*[)][ \\t]*==[ \\t]*(?:base::)?max[(][ \\t]*(?:base::)?abs[(][ \\t]*shift[ \\t]*[)](?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?max[(][ \\t]*(?:base::)?abs[(][ \\t]*shift[ \\t]*[)](?:,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?[ \\t]*[)][ \\t]*==[ \\t]*(?:base::)?abs[(][ \\t]*shift[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Spot on! Subtracting jack_mean from theta_hat keeps the positive sign on Week 7, and which.max(abs(shift)) finds the biggest pull in either direction.", "no": "Set shift to theta_hat - jack_mean, and find the largest shift size with which.max(abs(shift))."}
::hint Remember to wrap shift in abs() inside which.max() so large negative shifts are not ignored.
::solution
```r
# Compute each week's shift and find the most influential week
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
theta_hat <- mean(rain)
jack_mean <- numeric(n)

for (i in 1:n) {
  jack_mean[i] <- mean(rain[-i])
}

shift <- theta_hat - jack_mean
top_week <- which.max(abs(shift))
c(top_week = top_week, top_shift = round(shift[top_week], 2))
```

=== step === concept
## Try the Same Loop on the Median

The jackknife handled the sample mean and `m2` cleanly. Because Week 7 skews the mean so hard, the weather team asks for the **sample median** (`23` mm) and its standard error instead.

In the code below, `sort(rain)` orders the nine weeks from smallest to largest so each row clearly pairs the dropped week with its leave-one-out median.

```r
# Run the jackknife SE loop for the sample median
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
sorted_rain <- sort(rain)
n <- length(sorted_rain)
jack_med <- numeric(n)

for (i in 1:n) {
  jack_med[i] <- median(sorted_rain[-i])
}

print(data.frame(dropped = sorted_rain, jack_med = jack_med), row.names = FALSE)
#>  dropped jack_med
#>       14     23.5
#>       15     23.5
#>       16     23.5
#>       22     23.5
#>       23     23.0
#>       24     22.5
#>       29     22.5
#>       31     22.5
#>       87     22.5
jack_se_med <- sqrt((n - 1) / n * sum((jack_med - mean(jack_med))^2))
round(jack_se_med, 2)
#> [1] 1.33
```

Every single leave-one-out median lands on `22.5`, `23.0`, or `23.5` mm, producing a tiny jackknife SE of just `1.33` mm.

=== step === quiz
## Predict: Jackknife vs Bootstrap on the Median

Now suppose you draw 5,000 bootstrap samples (with replacement) from `rain`, compute the median of each draw, and take the standard deviation of those 5,000 medians. How will that bootstrap SE compare to the jackknife's `1.33` mm?

::predict {"correct":3, "gate":true, "code":"sd(boot_med)  # vs jack_se_med = 1.33", "ok":"Good instinct! Bootstrap draws can duplicate readings and pull 16 or 29 into the middle slot, so the bootstrap SE is much larger than 1.33 mm.", "no":"Think about what happens when you sample with replacement: can values like 16 or 29 land in the middle position more often than leaving one point out allows?"}
- Much smaller than 1.33 mm
- Nearly identical to 1.33 mm
- Much larger than 1.33 mm
::hint Leaving one value out only shifts the middle slot by half a position, while sampling with replacement can jump across several positions at once.

=== step === concept
## Compare With Bootstrap Medians

Run a fixed-seed bootstrap loop with `5000` draws of `sample(rain, n, replace = TRUE)`. Here `table(boot_med)` counts how often each value landed as the bootstrap median.

```r
# Compare jackknife median SE against a 5,000-draw bootstrap SE
rain <- c(15, 24, 16, 29, 22, 14, 87, 31, 23)
n <- length(rain)
set.seed(42)
boot_med <- numeric(5000)

for (b in 1:5000) {
  boot_med[b] <- median(sample(rain, n, replace = TRUE))
}

boot_se_med <- sd(boot_med)
round(boot_se_med, 2)
#> [1] 4.3
round(table(boot_med) / 5000 * 100, 1)
#> boot_med
#>   14   15   16   22   23   24   29   31   87 
#>  0.2  2.8 11.7 23.0 26.4 20.8 11.9  3.1  0.1
```

The bootstrap SE is `4.3` mm, more than three times larger than the jackknife's `1.33` mm! Look at the table: `16` mm became the median `11.7%` of the time and `29` mm became the median `11.9%` of the time, yet the jackknife never reached either one.

=== step === concept
## Why Non-Smooth Estimates Break It

Look at the nine sorted rainfall values plotted along a number line. The three middle weeks (`22`, `23`, `24`) happen to sit right next to each other, separated from `16` and `29` by wide empty gaps.

<img src="www/lesson-diagrams/Estimating-Error-by-Leaving-One-Out/median-step-trap.svg" alt="Sorted weekly rainfall totals on a number line with an axis break to 87, showing jackknife medians trapped between 22.5 and 23.5 mm while wide 6 mm and 5 mm gaps to 16 and 29 mm are missed" class="lesson-diagram">

A **smooth statistic** (like the mean or variance) shifts gradually whenever you nudge one reading.

By contrast, the sample median, percentiles, and quantiles are **non-smooth statistics**: nudging a non-middle value leaves the median unchanged until rankings flip, and then it jumps in discrete steps. Dropping one reading can only shift the sorted midpoint by half a position, so the jackknife only ever sees the tight spacing between `22`, `23`, and `24`.

Worse still, if three middle readings tied at the exact same value (e.g., `23, 23, 23`), dropping any single reading would leave the median unchanged and make the jackknife SE collapse to `0`.

=== step === quiz
## Quick Check: Where Does the Jackknife Fit?

Select every statement where the standard leave-one-out jackknife is a trustworthy tool.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! The jackknife excels at smooth summaries with zero randomness and at pinpointing high-influence observations, but it fails on non-smooth medians and does not fix tied middle ranks.", "no":"Remember the two rules: the jackknife is deterministic and shines for smooth estimates and influence checks, while non-smooth medians and ties break it."}
- Computing a repeatable SE for a sample mean with zero randomness.
- Computing a reliable SE for the sample median when middle values sit near big gaps.
- Spotting which single observation pulls a smooth estimate the furthest.
- Getting a trustworthy SE for the median when three middle readings tie at the same number.
::hint Ask whether the statistic moves smoothly or jumps in rank steps when one observation is removed.

=== step === quiz
## Quick Check: Order the Jackknife Workflow

::reorder {"gate":true, "prompt":"Put the five steps of a jackknife check in the order you run them.", "ok":"Clean workflow! Always compute the full-sample estimate first, loop through all n deletions, inspect shifts, scale the spread, and check smoothness before trusting the SE.", "no":"Start from the full dataset, drop one observation at a time inside the loop, then summarize shifts and scaled spread before interpreting the final SE."}
- Compute the full-sample estimate theta_hat.
- Loop i from 1 to n, leaving out observation x[-i] each time.
- Collect all n leave-one-out estimates in jack.
- Inspect shifts theta_hat - jack[i] and scale spread with sqrt((n - 1) / n * sum(...)).
- Confirm the statistic is smooth (not a median or quantile) before trusting the SE.
::hint You need theta_hat and jack[i] before you can compute shifts, and checking smoothness protects you from misreading a broken median SE.

=== step === concept
## Jackknife vs Bootstrap at a Glance

You now have both resampling tools in your kit. Each one trades off repeatability, speed, and which statistics it handles safely.

| Feature | Jackknife (leave-one-out) | Bootstrap (with replacement) |
| --- | --- | --- |
| Randomness | Zero (exact same output every run) | Random (needs a seed to repeat) |
| Work for `n = 9` | `9` deterministic subsets | Typically `1,000` to `10,000` draws |
| Bias and influence | Built in (`jack_bias` and `shift`) | Needs extra bookkeeping for influence |
| Median and quantiles | Breaks (misses gaps and ties) | Works by duplicating values across gaps |

Use the jackknife when you want fast, repeatable standard errors, bias checks, or single-point influence for smooth statistics. Switch to the bootstrap whenever an estimate jumps in steps, like a median or percentile.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Efron, B., & Tibshirani, R. J. (1993). An Introduction to the Bootstrap, Chapter 11: The Jackknife](https://doi.org/10.1007/978-1-4899-4541-9)
- [Efron, B., & Stein, C. (1981). The Jackknife Estimate of Variance. The Annals of Statistics, 9(3), 586-596](https://doi.org/10.1214/AOS/1176345462)
- [Quenouille, M. H. (1956). Notes on Bias in Estimation. Biometrika, 43(3-4), 353-360](https://doi.org/10.1093/biomet/43.3-4.353)
- [Wikipedia: Jackknife resampling](https://en.wikipedia.org/wiki/Jackknife_resampling)

=== step === complete
## Lesson Complete

You built the deterministic leave-one-out jackknife in base R, scaled the sum of squared leave-one-out deviations by `(n - 1) / n` before taking the square root to match `sd(rain) / sqrt(n)` identically, and removed bias from plug-in variance `m2` to recover `var(rain)`.

You also used leave-one-out shifts to expose the single storm week pulling the rainfall average up by `7.25` mm, and saw firsthand why the jackknife misses wide gaps and understates uncertainty on a non-smooth median (`1.33` mm vs the bootstrap's `4.3` mm).
