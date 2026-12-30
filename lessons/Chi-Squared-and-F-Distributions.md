---
title: "Probability and Estimation Lesson 3: Chi-Squared and F Distributions"
slug: Chi-Squared-and-F-Distributions
post_type: LESSON
curriculum_id: "4.10.2b"
course_id: res-probability
course_title: "Probability and Estimation, from the ground up"
course_lesson: "3"
course_total: "8"
course_landing: Probability-and-Estimation-Course.html
course_prev: The-Four-Distributions-Inference-Runs-On.html
course_next: Counting-Outcomes-Binomial-and-Poisson.html
webr: true
mathjax: false
lesson_access: pro
target_minutes: "12"
catalog_blurb: "Test whether spread exceeds a target or differs across two groups."
description: "Learn how squaring standard normal errors builds the chi-squared distribution and taking a ratio of sample variances builds the F distribution, then test spread in base R."
keywords: "chi-squared distribution, F distribution, variance test, qchisq, pchisq, qf, pf, R"
---

=== step === cover
## Chi-Squared and F Distributions

<img src="www/lesson-scenes/Chi-Squared-and-F-Distributions.webp" alt="Cutaway bearing sleeve block holding three steel bolts: a thick top bolt jammed halfway in amber, a snug middle bolt seated cleanly through in green, and a thin bottom bolt sitting loosely in tan" class="lesson-scene-img">

Harborline Hardware turns 10.00 mm steel axle bolts meant to slide snugly inside bearing sleeves. A morning check of ten bolts from a leased lathe, Machine A, averages right on 10.00 mm, so the line supervisor almost clears the batch.

At assembly, though, bolts keep failing: some jam halfway into the sleeve and others rattle loosely inside it. Later that week, the shop compares Machine A against its older, trusted lathe, Machine B, which hits the exact same 10.00 mm average without the jamming.

How do you tell when a batch's spread around its target is worse than normal random jitter, or when one machine truly cuts less consistently than another?

=== step === concept
## Why the Average Misses Spread

To zoom in on tiny cutting errors, Harborline measures each bolt in **microns** (thousandths of a millimeter) away from 10.000 mm. A reading of `0` is exact, `+10` is slightly wide, and `-10` is slightly narrow.

Compare four bolts from a steady cut against four bolts from a wild cut:

| Batch | Bolt errors (microns) | Average | Squared errors |
|---|---|---|---|
| Steady | -2, +2, -2, +2 | 0 | 4, 4, 4, 4 |
| Wild | -20, +20, -20, +20 | 0 | 400, 400, 400, 400 |

Both batches average `0` because positive and negative errors cancel each other out. **Squaring** each error stops that cancellation and magnifies big misses: a bolt that is 10 times farther off produces a squared error 100 times larger.

=== step === concept
## Standardizing, Then Squaring

Suppose Harborline's normal cutting jitter follows a bell curve with target standard deviation `sigma0 = 10` microns (variance `sigma0^2 = 100`). Dividing each error by `10` converts it to a standard normal `z`-score, just like in Lesson 2.

| Bolt | Error (microns) | z = Error / 10 | z squared (`z^2`) |
|---|---|---|---|
| 1 | -10 | -1 | 1 |
| 2 | +10 | +1 | 1 |
| 3 | +20 | +2 | 4 |
| 4 | -20 | -2 | 4 |

Adding those squared `z`-scores gives `1 + 1 + 4 + 4 = 10`. Notice two traits right away: the total can never be negative, and a single big `z` like `+2` drives up the sum fast, pulling extreme totals far to the right of a distribution.

When you draw `df` independent standard normal `z`-scores, square each one, and add them together, the resulting distribution is the **chi-squared distribution** with **degrees of freedom** (`df`).

Here, summing 4 independent `z^2` scores gives `df = 4` (no sample mean is estimated yet; we will see `n - 1` once we switch to a real sample). In R, `^ 2` squares every element of a vector and `sum()` adds them up.

=== step === quiz
## Quick Check: Predict the Squared Sum

Suppose a bolt check produces three independent `z`-scores: `-1`, `0`, and `+3`. What does `sum(c(-1, 0, 3)^2)` return?

::predict {"correct":3, "gate":true, "code":"sum(c(-1, 0, 3)^2)", "ok":"Right! Squaring turns -1, 0, and 3 into 1, 0, and 9, and adding them gives 10.", "no":"Square each z-score first before adding, keeping in mind that negative values become positive."}
- 2
- 4
- 10
::hint Remember that `(-1)^2` is `+1`, not `-1`.
::hint Add the three squared values: `1 + 0 + 9`.

=== step === concept
## Watch Squaring Build the Curve in R

Instead of trusting that recipe on paper, let us build a chi-squared distribution with `df = 4` right in base R. The loop below uses `set.seed(12)` so your random draws match ours, `numeric(5000)` to create a placeholder vector of 5,000 zeros, and `round()` to tidy the output.

```r
# Simulate 5,000 sums of 4 squared standard normal values
set.seed(12)
sims_chi <- numeric(5000)
for (i in 1:5000) {
  z <- rnorm(4)
  sims_chi[i] <- sum(z^2)
}
round(c(min = min(sims_chi), mean = mean(sims_chi),
        median = median(sims_chi), max = max(sims_chi)), 2)
#>    min   mean median    max
#>   0.08   4.00   3.42  19.14
```

Read each printed number from left to right. The smallest total (`min`) is `0.08`, staying at or above zero because squared values are never negative.

The average (`mean`) lands right on `4.00`, matching `df = 4` because each standard normal `z^2` averages `1` (since `z` has mean 0 and variance 1, its squared values average 1).

Meanwhile, the middle value (`median`, `3.42`) sits below the mean, and the largest draw (`max`) stretches to `19.14`: that long upper tail is classic right skew.

=== step === concept
## Explore How Degrees of Freedom Reshape the Curve

Drag the **df** slider below to see what happens when you add more squared `z`-scores together. Start at `df = 4` (our simulation), then slide up toward `10` and `20`.

::widget dist-shapes {"dist":"chisq","df":4}

At low `df`, the curve hugs zero and leans hard to the right. As `df` rises, the hump slides rightward, the mean climbs step for step with `df`, and the curve turns gentler and more balanced.

You can also click **Normal** and **t** to revisit Lesson 2's curves, or preview **F** (we will meet it shortly). Focus strictly on how df reshapes the curve.

=== step === quiz
## Quick Check: Center of a Chi-Squared Curve

Imagine adding 9 independent squared standard normal `z`-scores together (`df = 9`). Slide to where the mean of that chi-squared distribution sits.

::slider-guess {"gate":true, "min":0, "max":20, "step":0.5, "start":4, "answer":9, "tol":0.5, "label":"Mean of chi-squared with df = 9", "unit":"", "ok":"Spot on! Each squared standard normal contributes an average of 1, so summing 9 of them gives a mean of 9.", "no":"Not quite. Each independent squared z-score averages 1, so add 1 for every degree of freedom."}
::hint Recall from the df = 4 simulation that the mean landed right on 4.00.
::hint The mean of a chi-squared distribution always equals its degrees of freedom.

=== step === concept
## From Squared z-Scores to a Real Sample

For a real batch of `n` bolts, we measure spread with the sample variance `s^2` (`var()` in R), which divides the sum of squared gaps from the sample mean by `n - 1` (not `n`).

To turn `s^2` into a chi-squared statistic against target variance `sigma0^2`, multiply by `(n - 1)` to undo `var()`'s division and recover the sum of squared gaps. Then divide by `sigma0^2` to switch into `z^2` units.

Quick 3-bolt check (`sigma0^2 = 100`): errors `-10`, `0`, `+10` have mean `0` and `var(c(-10, 0, 10)) = 200 / 2 = 100`. That gives `(3 - 1) * 100 / 100 = 2`, recovering `(-1)^2 + 0^2 + (+1)^2 = 2`.

```text
chi_stat = (n - 1) * s^2 / sigma0^2
```

Because estimating the sample mean uses one piece of freedom (just like `t` in Lesson 2), this statistic follows a **chi-squared distribution** with **df = n - 1** under roughly normal errors with variance `sigma0^2`.

=== step === concept
## Finding Upper-Tail Cutoffs With qchisq() and pchisq()

In Lesson 2, `qnorm()` and `pnorm()` gave cutoffs and tail areas for the normal curve. Base R offers the exact same pair for chi-squared: `qchisq()` finds a cutoff value, and `pchisq()` finds the area under the curve.

For Harborline's 10-bolt morning batch (`df = 10 - 1 = 9`), here are the two calls:

| Question you ask | Base R call |
|---|---|
| Where does the top 5% start? | `qchisq(0.95, df = 9)` |
| How much area lies past `stat`? | `pchisq(stat, df = 9, lower.tail = FALSE)` |

Harborline only wants to sound the alarm when bolt spread *exceeds* the 10-micron target (smaller spread means tighter, better bolts). That is why we look at the **right tail** only, setting `lower.tail = FALSE` (which equals `1 - pchisq(stat, df = 9)`).

=== step === concept
## Checking Machine A's Morning Batch

Now let us run Machine A's 10-bolt morning errors (in microns) against Harborline's target standard deviation `sigma0 = 10` (so target variance is `100`). Here `length()` counts how many bolts are in `lathe_a`, and `sd()` prints the sample standard deviation alongside `var()`.

```r
# Machine A morning batch: 10 bolt errors in microns
lathe_a <- c(-23, -16, -11, -5, -1, 2, 5, 11, 16, 22)
sigma0 <- 10
s2_a <- var(lathe_a)
chi_stat <- (length(lathe_a) - 1) * s2_a / sigma0^2
cut_a <- qchisq(0.95, df = length(lathe_a) - 1)
p_a <- pchisq(chi_stat, df = length(lathe_a) - 1, lower.tail = FALSE)
round(c(sd = sd(lathe_a), var = s2_a, stat = chi_stat, cutoff = cut_a, p = p_a), 4)
#>       sd      var     stat   cutoff        p
#>  14.2283 202.4444  18.2200  16.9190   0.0327
```

Each number tells a piece of the story. Machine A's sample SD is `14.23` microns (variance `202.44`), more than double the target variance of `100`. That gives a test statistic of `18.22`, which crosses the 5% cutoff of `16.92`.

The upper-tail p-value is `0.0327` (about 3.3%). If Machine A really were meeting its 10-micron target, a batch this scattered (or more so) would show up only 3.3% of the time, so Harborline flags Machine A for recalibration. The plot below marks that cutoff and Machine A's statistic inside the shaded upper tail.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/cnc-chisq-variance-test.svg" alt="Chi-squared density curve for df equals 9 showing the mean at 9, the shaded upper 5 percent cutoff at 16.92, and Machine A's test statistic at 18.22 inside the tail" class="lesson-diagram">

=== step === quiz
## Quick Check: Reading the One-Sample Variance Test

Fill in the three blanks to lock in the setup for testing a 10-bolt batch against an upper variance limit.

::fill-blank {"gate":true, "prompt":"With n = 10 bolts you use ___ degrees of freedom. To test whether variance exceeds the target, you read the ___ tail using lower.tail = ___.", "blanks":["9","right","FALSE"], "bank":["9","10","left","right","TRUE","FALSE"], "ok":"Exactly right! Estimating the sample mean leaves n - 1 = 9 degrees of freedom, and excess spread sits in the right tail where lower.tail = FALSE.", "no":"Check how many degrees of freedom remain after estimating the mean, and which side of the curve holds larger-than-target variance."}
::hint Subtract 1 from the batch size `n = 10` to get `df`.
::hint Larger spread gives a bigger statistic, so `pchisq()` needs the upper tail.

=== step === tryit
## Your Turn: Test a Recalibrated 12-Bolt Batch

A technician tightens Machine A's tool holder and cuts 12 fresh bolts (`recal_a`). Using the same target SD `sigma0 = 10`, compute `chi_stat` with `(n - 1) * var(recal_a) / sigma0^2` and compute the upper-tail p-value `p_val` with `pchisq(..., lower.tail = FALSE)`.

```r
# Test recalibrated 12-bolt batch from Machine A
recal_a <- c(-18, -13, -8, -5, -2, 0, 1, 3, 6, 9, 12, 15)
sigma0 <- 10
chi_stat <- ____
p_val <- ____
round(c(var = var(recal_a), chi = chi_stat, cutoff = qchisq(0.95, df = 11), p = p_val), 3)
```

::check {"regex":"^(?=[\\s\\S]*\\bchi_stat\\b)(?=[\\s\\S]*\\bp_val\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*(?:->>?[ \\t]*(?:recal_a|sigma0|chi_stat|p_val|n)\\b|<<-|\\bassign[ \\t]*[(]|\\b(?:recal_a|sigma0|chi_stat|p_val|n)[ \\t]*[[][^#\\n]{0,80}\\x5D(?:[ \\t]*[[][^#\\n]{0,40}\\x5D)?[ \\t]*(?:<<?-|=(?!=)))|(?:[^#\\n]*;)?[ \\t]*(?:[^ \\t#\\n;][^#\\n;]*\\b(?:recal_a|sigma0|chi_stat|p_val|n)[ \\t]*(?:<<?-|=(?!=))|p_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bchi_stat\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*chi_stat[ \\t]*(?:<-|=)(?![=])|chi_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\brecal_a\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*recal_a[ \\t]*(?:<-|=)(?![=])|chi_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsigma0\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sigma0[ \\t]*(?:<-|=)(?![=])|chi_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=])|p_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=)(?![=])|n[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\brecal_a\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*recal_a[ \\t]*(?:<-|=)(?![=])))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(recal_a|sigma0|chi_stat|p_val|n)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:chi_stat|p_val)[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bn\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:12|length[(]\\s*recal_a\\s*[)])\\s*[)]|(?:12|length[(]\\s*recal_a\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*chi_stat[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*\\*\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|[(]\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*[(]\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))\\s*[)]|(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*[(]\\s*sd[(]\\s*recal_a\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sigma0|10))\\s*[)]|(?:(?:sigma0|10)))\\s*[)]\\s*\\^\\s*2|[(]\\s*sd[(]\\s*recal_a\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sigma0|10))\\s*[)]|(?:(?:sigma0|10)))\\s*[)]\\s*\\^\\s*2\\s*\\*\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))))\\s*[)]|(?:(?:(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*\\*\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|[(]\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))|(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*[(]\\s*(?:var[(]\\s*recal_a\\s*[)]|sd[(]\\s*recal_a\\s*[)]\\s*\\^\\s*2)\\s*/\\s*(?:[(]\\s*(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*\\*\\s*(?:sigma0|10))\\s*[)]|(?:100|(?:[(]\\s*(?:sigma0|10)\\s*[)]|(?:sigma0|10))\\s*\\^\\s*2|(?:sigma0|10)\\s*/\\s*(?:sigma0|10)))\\s*[)]|(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*\\*\\s*[(]\\s*sd[(]\\s*recal_a\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sigma0|10))\\s*[)]|(?:(?:sigma0|10)))\\s*[)]\\s*\\^\\s*2|[(]\\s*sd[(]\\s*recal_a\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:sigma0|10))\\s*[)]|(?:(?:sigma0|10)))\\s*[)]\\s*\\^\\s*2\\s*\\*\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)[ \\t]*(?:(?=(?:[(]\\s*)?1\\s*-\\s*(?:[(]\\s*)?(?:stats::)?pchisq[ \\t]*[(](?=\\s*(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+\\s*[)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}lower\\.tail\\s*=\\s*(?:TRUE|T)\\s*[,)])))|(?=(?:[(]\\s*)?(?:stats::)?pchisq[ \\t]*[(](?=\\s*(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*[,)])\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+\\s*[)]))(?:[(]\\s*(?:1\\s*-\\s*)?(?:stats::)?pchisq[ \\t]*[(](?=\\s*(?:chi_stat\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}q\\s*=\\s*chi_stat\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}df\\s*=\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*[,)]))\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+(?:,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+)?\\s*[)]\\s*[)]|(?:1\\s*-\\s*)?(?:stats::)?pchisq[ \\t]*[(](?=\\s*(?:chi_stat\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}q\\s*=\\s*chi_stat\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,2}df\\s*=\\s*(?:[(]\\s*(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1))\\s*[)]|(?:(?:11|(?:12|length[(]\\s*recal_a\\s*[)]|n)\\s*-\\s*1)))\\s*[,)]))\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+(?:,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+)?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! With 12 bolts (df = 11), chi_stat is 10.82, far below the 19.68 cutoff (p = 0.458), so there is no evidence of excess spread after recalibration.","no":"Check both lines: use n - 1 = 11 degrees of freedom, divide by sigma0^2 (not sigma0), and pass lower.tail = FALSE to pchisq()."}
::hint For `chi_stat`, multiply `(length(recal_a) - 1)` by `var(recal_a)` and divide by `sigma0^2`.
::hint For `p_val`, call `pchisq(chi_stat, df = 11, lower.tail = FALSE)`.
::solution
```r
# Test recalibrated 12-bolt batch from Machine A
recal_a <- c(-18, -13, -8, -5, -2, 0, 1, 3, 6, 9, 12, 15)
sigma0 <- 10
chi_stat <- (length(recal_a) - 1) * var(recal_a) / sigma0^2
p_val <- pchisq(chi_stat, df = length(recal_a) - 1, lower.tail = FALSE)
round(c(var = var(recal_a), chi = chi_stat, cutoff = qchisq(0.95, df = 11), p = p_val), 3)
#>    var    chi cutoff      p
#> 98.364 10.820 19.675  0.458
```

Notice that `recal_a` lands at `var = 98.364`, giving `chi = 10.820` against the 5% cutoff of `19.675` (`p = 0.458`). Unlike the morning batch, this recalibrated batch shows no sign of excess spread.

=== step === concept
## Comparing Two Machines With a Ratio

Now suppose Harborline has no preset target `sigma0` and wants to compare two lathes head to head: Machine A (`10` bolts) against trusted Machine B (`13` bolts). Instead of subtracting variances, we take their **ratio**: `s1^2 / s2^2`.

| Case | Machine 1 `s1^2` | Machine 2 `s2^2` | Ratio `s1^2 / s2^2` |
|---|---|---|---|
| Same true spread (random jitter) | 120 | 80 | 1.50 |
| Machine A vs Machine B | 202.44 | 49.67 | 4.08 |

Machine B's `49.67` variance comes from its 13-bolt batch (whose readings we will inspect in R shortly).

Why does a ratio work so cleanly? Subtracting (`s1^2 - s2^2`) keeps the unknown scale of `sigma^2` in the result, whereas dividing cancels a shared `sigma^2` out of the top and bottom, leaving a ratio hovering near `1`.

=== step === concept
## Meet the F Distribution

Remember each scaled variance `(n - 1) * s^2 / sigma^2` follows a chi-squared curve. Call Machine A's and Machine B's scaled chi-squared values `X1` and `X2`, divide each by its own `df` to bring its average back to `1`, and divide the two:

```text
F = (X1 / df1) / (X2 / df2) = (s1^2 / sigma^2) / (s2^2 / sigma^2) = s1^2 / s2^2
```

Inside each group, `df1` and `df2` cancel out; then the shared `sigma^2` cancels from top and bottom. When two independent normal groups share the same true variance, that ratio follows an **F distribution**, written `F(df1, df2)`, where `df1 = n1 - 1` is the numerator's degrees of freedom and `df2 = n2 - 1` is the denominator's.

| Key trait | What it means for `s1^2 / s2^2` |
|---|---|
| Never negative | Both variances are squared quantities |
| Centered near 1 | Equal true spread pulls ratios close to 1 |
| Right-skewed | A tiny denominator variance creates a big spike |
| Order matters | `F(9, 12)` and `F(12, 9)` differ (`9 = 10 - 1`, `12 = 13 - 1`): a smaller denominator `df` lets tiny `s2^2` draws happen more often, stretching the right tail further |

=== step === quiz
## Quick Check: Properties of F(df1, df2)

Select every statement that is true about `F(df1, df2)` when two independent normal groups share the same true variance.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right! An F ratio cannot be negative, hovers near 1 under equal spread, and changes shape if you swap unequal df1 and df2, while its long upper tail makes it right-skewed rather than symmetric.", "no":"Think about dividing two positive squared spreads: can the ratio go below zero, and does a small denominator inflate the right side more than the left?"}
- Values can never fall below zero.
- Typical ratios cluster near 1 rather than 0.
- Swapping `df1` and `df2` changes the curve when sample sizes differ.
- The curve is perfectly symmetric around 1.
::hint A ratio of two positive numbers can shrink close to 0, or grow very large when the bottom number is tiny.
::hint Order matters: the first df always belongs to the numerator.

=== step === concept
## Simulate the F Ratio From Scratch in R

Let us simulate 5,000 pairs of bolt batches from two *identical* machines (`n1 = 10`, `n2 = 13`, both with true SD `10`) and divide `var(x1) / var(x2)`.

Two helper functions tidy the simulation output: `quantile()` finds the cutoff holding 95% of simulated ratios below it, and `unname()` drops its `"95%"` label. Alongside them, `qf()` gives the exact theoretical F cutoff.

```r
# Simulate 5,000 variance ratios when both machines share sd = 10
set.seed(12)
sims_f <- numeric(5000)
for (i in 1:5000) {
  x1 <- rnorm(10, mean = 0, sd = 10)
  x2 <- rnorm(13, mean = 0, sd = 10)
  sims_f[i] <- var(x1) / var(x2)
}
round(c(median = median(sims_f), mean = mean(sims_f),
        sim_95 = unname(quantile(sims_f, 0.95)),
        exact_95 = qf(0.95, df1 = 9, df2 = 12)), 2)
#>   median     mean   sim_95 exact_95
#>     0.99     1.20     2.76     2.80
```

Look how closely the simulation matches theory. Half of all ratios (`median`) fall near `0.99`, right beside `1`, while the long right tail pulls the average (`mean`) slightly higher to `1.20`.

And the simulated 95th percentile (`sim_95 = 2.76`) lands right next to `qf(0.95, df1 = 9, df2 = 12)` (`exact_95 = 2.80`). We never need to guess a cutoff: `qf()` gives it directly.

=== step === concept
## Testing Machine A Against Machine B

Now let us plug in Harborline's actual bolts from Machine A (`10` bolts, `df1 = 9`) and trusted Machine B (`13` bolts, `df2 = 12`). We put the suspected noisier lathe on top and use `pf()` with `lower.tail = FALSE` to read the upper-tail p-value.

```r
# Compare variance of Machine A (10 bolts) to Machine B (13 bolts)
lathe_a <- c(-23, -16, -11, -5, -1, 2, 5, 11, 16, 22)
lathe_b <- c(-13, -10, -7, -4, -2, 0, 0, 2, 4, 5, 7, 8, 10)
s2_a <- var(lathe_a)
s2_b <- var(lathe_b)
f_stat <- s2_a / s2_b
f_cut <- qf(0.95, df1 = 9, df2 = 12)
p_f <- pf(f_stat, df1 = 9, df2 = 12, lower.tail = FALSE)
round(c(var_a = s2_a, var_b = s2_b, f = f_stat, cutoff = f_cut, p = p_f), 4)
#>    var_a    var_b        f   cutoff        p
#> 202.4444  49.6667   4.0761   2.7964   0.0133
```

Machine A's variance (`202.44`) is just over four times Machine B's (`49.67`), giving `f = 4.08`, well past the 5% cutoff of `2.80`. The right-tail p-value is `0.0133` (1.3%): if both lathes truly shared the same spread, a ratio this large (or larger) would happen only 1.3% of the time.

If you wanted a *two-sided* test ("different spread in either direction"), you would check both outer 2.5% tails using `qf(0.025, 9, 12) = 0.26` and `qf(0.975, 9, 12) = 3.44` (notice they are not mirror images around `1`).

The plot below marks that cutoff and Machine A's statistic inside the shaded upper tail.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/cnc-f-variance-ratio.svg" alt="F(9, 12) density curve marking equal spread at ratio 1, the shaded upper 5 percent cutoff at 2.80, and Machine A over Machine B at 4.08 inside the tail" class="lesson-diagram">

=== step === quiz
## Quick Check: Order the F-Test Steps

Drag these four steps into the order you run them to test whether Machine A has greater spread than Machine B.

::reorder {"gate":true, "prompt":"Order the steps for a one-sided two-sample F test.", "ok":"That is the exact workflow: compute both variances, form the ratio, match df1 and df2 to numerator and denominator, then read the upper tail with pf().", "no":"Start by measuring each sample's spread before dividing, and make sure the degrees of freedom are assigned before calling pf()."}
- Compute each machine's sample variance with `var()`.
- Divide the suspected noisier machine's variance by the comparison machine's variance.
- Match `df1 = n1 - 1` to the numerator and `df2 = n2 - 1` to the denominator.
- Call `pf(f_stat, df1, df2, lower.tail = FALSE)` for the upper-tail p-value.
::hint You cannot form the variance ratio until both individual variances exist.
::hint The final step turns your ratio and degrees of freedom into a p-value.

=== step === tryit
## Your Turn: Compare Machine C to Machine B

Harborline brings in a third lathe, Machine C (`lathe_c`, `8` bolts), and compares it to trusted Machine B (`lathe_b`, `13` bolts). Compute `f_stat` with Machine C's variance on top, then compute the upper-tail p-value `p_val` with `pf()` and `lower.tail = FALSE`.

```r
# Compare Machine C (8 bolts) to Machine B (13 bolts)
lathe_c <- c(-21, -14, -7, -1, 3, 7, 13, 20)
lathe_b <- c(-13, -10, -7, -4, -2, 0, 0, 2, 4, 5, 7, 8, 10)
f_stat <- ____
p_val <- ____
round(c(var_c = var(lathe_c), var_b = var(lathe_b), f = f_stat,
        cutoff = qf(0.95, df1 = 7, df2 = 12), p = p_val), 3)
```

::check {"regex":"^(?=[\\s\\S]*\\bf_stat\\b)(?=[\\s\\S]*\\bp_val\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*(?:->>?[ \\t]*(?:lathe_c|lathe_b|f_stat|p_val)\\b|<<-|\\bassign[ \\t]*[(]|\\b(?:lathe_c|lathe_b|f_stat|p_val)[ \\t]*[[][^#\\n]{0,80}\\x5D(?:[ \\t]*[[][^#\\n]{0,40}\\x5D)?[ \\t]*(?:<<?-|=(?!=)))|(?:[^#\\n]*;)?[ \\t]*(?:[^ \\t#\\n;][^#\\n;]*\\b(?:lathe_c|lathe_b|f_stat|p_val)[ \\t]*(?:<<?-|=(?!=))|p_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bf_stat\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*f_stat[ \\t]*(?:<-|=)(?![=])|f_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blathe_c\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lathe_c[ \\t]*(?:<-|=)(?![=])|f_stat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blathe_b\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lathe_b[ \\t]*(?:<-|=)(?![=])))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(lathe_c|lathe_b|f_stat|p_val)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*f_stat[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:var[(]\\s*lathe_c\\s*[)]|sd[(]\\s*lathe_c\\s*[)]\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_c\\s*[)]|sd[(]\\s*lathe_c\\s*[)]\\s*\\^\\s*2))\\s*/\\s*(?:[(]\\s*(?:var[(]\\s*lathe_b\\s*[)]|sd[(]\\s*lathe_b\\s*[)]\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_b\\s*[)]|sd[(]\\s*lathe_b\\s*[)]\\s*\\^\\s*2))|[(]\\s*sd[(]\\s*lathe_c\\s*[)]\\s*/\\s*sd[(]\\s*lathe_b\\s*[)]\\s*[)]\\s*\\^\\s*2)\\s*[)]|(?:(?:[(]\\s*(?:var[(]\\s*lathe_c\\s*[)]|sd[(]\\s*lathe_c\\s*[)]\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_c\\s*[)]|sd[(]\\s*lathe_c\\s*[)]\\s*\\^\\s*2))\\s*/\\s*(?:[(]\\s*(?:var[(]\\s*lathe_b\\s*[)]|sd[(]\\s*lathe_b\\s*[)]\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_b\\s*[)]|sd[(]\\s*lathe_b\\s*[)]\\s*\\^\\s*2))|[(]\\s*sd[(]\\s*lathe_c\\s*[)]\\s*/\\s*sd[(]\\s*lathe_b\\s*[)]\\s*[)]\\s*\\^\\s*2))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*f_stat[ \\t]*(?:<-|=)[ \\t]*(?=(?:[(]\\s*[A-Za-z.][A-Za-z0-9_.]*\\s*/\\s*[A-Za-z.][A-Za-z0-9_.]*\\s*[)]|(?:[(]\\s*[A-Za-z.][A-Za-z0-9_.]*\\s*[)]|[A-Za-z.][A-Za-z0-9_.]*)\\s*/\\s*(?:[(]\\s*[A-Za-z.][A-Za-z0-9_.]*\\s*[)]|[A-Za-z.][A-Za-z0-9_.]*))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[(]\\s*){0,2}([A-Za-z.][A-Za-z0-9_.]*)(?:\\s*[)])?\\s*/\\s*(?:[(]\\s*)?([A-Za-z.][A-Za-z0-9_.]*)(?:\\s*[)]){0,2}[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*(?:->>?[ \\t]*(?:\\2|\\3)\\b|\\b(?:\\2|\\3)[ \\t]*[[][^#\\n]{0,80}\\x5D(?:[ \\t]*[[][^#\\n]{0,40}\\x5D)?[ \\t]*(?:<<?-|=(?!=)))|(?:[^#\\n]*;)?[ \\t]*(?:[^ \\t#\\n;][^#\\n;]*\\b(?:\\2|\\3)[ \\t]*<<?-|(?:\\2)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:\\2|lathe_c)[ \\t]*(?:<-|=)(?![=])|(?:\\3)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:\\3|lathe_b)[ \\t]*(?:<-|=)(?![=]))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:var[(]\\s*lathe_c\\s*[)]|(?:[(]\\s*sd[(]\\s*lathe_c\\s*[)]\\s*[)]|sd[(]\\s*lathe_c\\s*[)])\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_c\\s*[)]|(?:[(]\\s*sd[(]\\s*lathe_c\\s*[)]\\s*[)]|sd[(]\\s*lathe_c\\s*[)])\\s*\\^\\s*2))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)f_stat[ \\t]*(?:<-|=))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*\\3[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:var[(]\\s*lathe_b\\s*[)]|(?:[(]\\s*sd[(]\\s*lathe_b\\s*[)]\\s*[)]|sd[(]\\s*lathe_b\\s*[)])\\s*\\^\\s*2)\\s*[)]|(?:var[(]\\s*lathe_b\\s*[)]|(?:[(]\\s*sd[(]\\s*lathe_b\\s*[)]\\s*[)]|sd[(]\\s*lathe_b\\s*[)])\\s*\\^\\s*2))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)f_stat[ \\t]*(?:<-|=)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)[ \\t]*(?:(?=(?:[(]\\s*)?1\\s*-\\s*(?:[(]\\s*)?(?:stats::)?pf[ \\t]*[(](?=\\s*(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+\\s*[)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}lower\\.tail\\s*=\\s*(?:TRUE|T)\\s*[,)])))|(?=(?:[(]\\s*)?(?:stats::)?pf[ \\t]*[(](?=\\s*(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}lower\\.tail\\s*=\\s*(?:FALSE|F)\\s*[,)])\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+\\s*[)]))(?:[(]\\s*(?:1\\s*-\\s*)?(?:stats::)?pf[ \\t]*[(](?=\\s*(?:f_stat\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}q\\s*=\\s*f_stat\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1)\\s*[)]|(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}df1\\s*=\\s*(?:[(]\\s*(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1)\\s*[)]|(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1))\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1)\\s*[)]|(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}df2\\s*=\\s*(?:[(]\\s*(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1)\\s*[)]|(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1))\\s*[,)]))\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+(?:,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+)?\\s*[)]\\s*[)]|(?:1\\s*-\\s*)?(?:stats::)?pf[ \\t]*[(](?=\\s*(?:f_stat\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}q\\s*=\\s*f_stat\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1)\\s*[)]|(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}df1\\s*=\\s*(?:[(]\\s*(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1)\\s*[)]|(?:7|(?:8|length[(]\\s*lathe_c\\s*[)])\\s*-\\s*1))\\s*[,)]))(?=\\s*(?:(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,=()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[(]\\s*(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1)\\s*[)]|(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1))\\s*[,)]|(?:(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*){0,3}df2\\s*=\\s*(?:[(]\\s*(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1)\\s*[)]|(?:12|(?:13|length[(]\\s*lathe_b\\s*[)])\\s*-\\s*1))\\s*[,)]))\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+(?:,\\s*(?:[^,()#\\n;]|[(](?:[^,()#\\n;]|[(][^,()#\\n;]*[)])*[)])+)?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done! Machine C's variance is 3.78 times Machine B's, clearing the 2.91 cutoff (p = 0.021) with df1 = 7 and df2 = 12.","no":"Put var(lathe_c) over var(lathe_b), pass df1 = 7 first and df2 = 12 second, and set lower.tail = FALSE in pf()."}
::hint For `f_stat`, divide `var(lathe_c)` by `var(lathe_b)`.
::hint For `p_val`, call `pf(f_stat, df1 = 7, df2 = 12, lower.tail = FALSE)`.
::solution
```r
# Compare Machine C (8 bolts) to Machine B (13 bolts)
lathe_c <- c(-21, -14, -7, -1, 3, 7, 13, 20)
lathe_b <- c(-13, -10, -7, -4, -2, 0, 0, 2, 4, 5, 7, 8, 10)
f_stat <- var(lathe_c) / var(lathe_b)
p_val <- pf(f_stat, df1 = length(lathe_c) - 1, df2 = length(lathe_b) - 1, lower.tail = FALSE)
round(c(var_c = var(lathe_c), var_b = var(lathe_b), f = f_stat,
        cutoff = qf(0.95, df1 = 7, df2 = 12), p = p_val), 3)
#>   var_c   var_b       f  cutoff       p
#> 187.714  49.667   3.779   2.913   0.021
```

Machine C logs `var = 187.714`, producing `f = 3.779`, above the `2.913` cutoff (`p = 0.021`). Like Machine A, Machine C shows clear evidence of larger spread than Machine B.

=== step === concept
## Chi-Squared False Alarms Under Heavy Tails

Both variance tests assume roughly **normal** errors, because squaring magnifies rare spikes. Most bolts fall within +/- 10 microns, yet an occasional chip causes a +/- 50 micron outlier whose squared gap is 25 times larger.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/heavy-tail-outlier-square.webp" alt="Four matching steel axle bolts on tiny emerald square tiles beside one thicker bolt with a curled tan metal chip on a giant amber square tile" data-caption="One rare chip-damaged outlier bolt creates an oversized squared error (amber) that dwarfs four normal bolts (green), driving false alarms." class="lesson-intuition-img">

We simulate 5,000 healthy batches (`n1 = 10`, `df = 9`, `sigma0^2 = 100`, true SD `10`) under normal and heavy-tailed `t(df = 3)` errors. A `t(df = 3)` curve has SD `sqrt(3)`, so dividing by `sqrt(3)` rescales its SD to `1` before multiplying by `10`.

Each `if (...)` adds `1` to a counter whenever a batch clears the 5% cutoff; dividing by `5000` turns counts into rates.

```r
# Chi-squared false alarms at a 5% cutoff (df = 9, true SD = 10)
set.seed(42)
cut_chi <- qchisq(0.95, df = 9)
chi_n <- 0
chi_h <- 0
for (i in 1:5000) {
  xn <- rnorm(10, mean = 0, sd = 10)
  if (9 * var(xn) / 100 > cut_chi) chi_n <- chi_n + 1
  xh <- rt(10, df = 3) * (10 / sqrt(3))
  if (9 * var(xh) / 100 > cut_chi) chi_h <- chi_h + 1
}
round(c(chi_normal = chi_n, chi_heavy = chi_h) / 5000, 3)
#> chi_normal  chi_heavy
#>      0.043      0.088
```

With normal errors, false alarms land at `4.3%` (`chi_normal = 0.043`), near the 5% target. Under heavy tails at the same true SD, they jump to `8.8%` (`chi_heavy = 0.088`), more than double the normal baseline.

=== step === concept
## F-Test False Alarms Under Heavy Tails

Now run the same stress test on the F test comparing healthy batches of size `n1 = 10` (`df1 = 9`) and `n2 = 13` (`df2 = 12`), both with true SD `10`.

Again, each `if (...)` counts pairs clearing `qf(0.95, df1 = 9, df2 = 12)`, and dividing by `5000` gives the rate.

```r
# F-test false alarms at a 5% cutoff (df1 = 9, df2 = 12, true SD = 10)
set.seed(42)
cut_f <- qf(0.95, df1 = 9, df2 = 12)
f_n <- 0
f_h <- 0
for (i in 1:5000) {
  xn <- rnorm(10, mean = 0, sd = 10)
  yn <- rnorm(13, mean = 0, sd = 10)
  if (var(xn) / var(yn) > cut_f) f_n <- f_n + 1
  xh <- rt(10, df = 3) * (10 / sqrt(3))
  yh <- rt(13, df = 3) * (10 / sqrt(3))
  if (var(xh) / var(yh) > cut_f) f_h <- f_h + 1
}
round(c(f_normal = f_n, f_heavy = f_h) / 5000, 3)
#> f_normal  f_heavy
#>    0.048    0.148
```

With normal errors, the F test stays right near 5% (`f_normal = 0.048`, or `4.8%`). With heavy-tailed errors at the exact same true SD, false alarms leap to `14.8%` (`f_heavy = 0.148`), more than tripling the normal rate.

| Test | Normal errors (target 5%) | Heavy-tailed errors (same true SD = 10) |
|---|---|---|
| Chi-squared variance test | 4.3% | 8.8% |
| F variance-ratio test | 4.8% | 14.8% |

On normal data, both tests behave honestly (`4.3%` and `4.8%`). On heavy-tailed data with identical true spread, the chi-squared test more than doubles its false alarms (`8.8%`), and the F test more than triples them (`14.8%`). Always inspect your data for strong skew or extreme outliers before trusting either test.

=== step === quiz
## Quick Check: Match Each Tool to Its Job

Match each expression on the left with what it computes on the right.

::match {"gate":true, "prompt":"Match each variance-testing tool to its role.", "pairs":[["(n - 1) * s^2 / sigma0^2","One-sample statistic against a target variance"],["s1^2 / s2^2","Two-sample ratio comparing two spreads"],["qchisq(0.95, df = 9)","Upper 5% cutoff for df = 9"],["pf(f_stat, 9, 12, lower.tail = FALSE)","Upper-tail p-value for a variance ratio"]], "ok":"All four matched cleanly! You can tell the statistic from the cutoff and the p-value for both tests.", "no":"Look at which expressions take data variances (test statistics), which starts with q (a cutoff), and which starts with p (a probability)."}
::hint R functions starting with `q` return a cutoff value; functions starting with `p` return a tail area.
::hint A single variance compared to `sigma0^2` is the chi-squared statistic; a ratio of two sample variances is the F statistic.

=== step === concept
## Quick Guide: Choosing Between Chi-Squared and F

Now that you have built, simulated, and tested both curves, keep this side-by-side map handy:

| Feature | Chi-squared | F |
|---|---|---|
| Built from | Sum of `df` squared standard normals | Ratio of two scaled chi-squared variables |
| Parameters | One (`df = n - 1` for a sample) | Two (`df1 = n1 - 1`, `df2 = n2 - 1`, order matters) |
| Shape and center | Non-negative, right-skewed, mean equals `df` | Non-negative, right-skewed, centered near `1` |
| Test statistic | `(n - 1) * s^2 / sigma0^2` | `s1^2 / s2^2` |
| Cutoff and tail in R | `qchisq()` and `pchisq()` | `qf()` and `pf()` |
| Question answered | Does one sample exceed a target variance? | Does one group have larger spread than another? |
| Shared caution | Sensitive to heavy tails and strong skew | Sensitive to heavy tails and strong skew |

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The (Non-Central) Chi-Squared Distribution](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Chisquare.html) for `dchisq()`, `pchisq()`, `qchisq()`, and `rchisq()`.
- [R Documentation: The F Distribution](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Fdist.html) for `df()`, `pf()`, `qf()`, and `rf()`.
- [NIST Engineering Statistics Handbook: 1.3.5.8 Chi-Square Test for the Variance](https://www.itl.nist.gov/div898/handbook/eda/section3/eda358.htm) covering the one-sample variance statistic and critical regions.
- [NIST Engineering Statistics Handbook: 1.3.5.9 F-Test for Equality of Two Variances](https://www.itl.nist.gov/div898/handbook/eda/section3/eda359.htm) covering the two-sample variance ratio and normality sensitivity.

=== step === complete
## You Can Now Judge Spread With Chi-Squared and F

You saw how squaring independent standard normal errors produces the non-negative, right-skewed chi-squared curve centered at `df`, and you used `qchisq()` and `pchisq()` to test one machine's spread against a target variance.

You also saw how dividing two independent sample variances builds `F(df1, df2)` near `1`, used `qf()` and `pf()` to compare two machines directly, and measured how strongly heavy tails inflate false alarms on both tests.
