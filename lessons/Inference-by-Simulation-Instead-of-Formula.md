---
title: "Confidence Intervals and P-Values Lesson 3: Simulation-Based Inference"
description: "Build a null distribution by shuffling group labels in R, test outlier-resistant statistics like medians and trimmed means, and avoid the t-test outlier trap."
keywords: "permutation test R, simulation-based inference, shuffle test R, median difference test, exchangeability, resampling without replacement"
mathjax: false
webr: true
curriculum_id: "4.30.3"
post_type: "LESSON"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "3"
course_total: "7"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-P-Value-Is-and-Is-Not.html"
course_next: "Checking-That-Your-Intervals-Actually-Cover.html"
lesson_access: "pro"
catalog_blurb: "Build null distributions by shuffling group labels to test any summary statistic."
target_minutes: "6"
---

=== step === cover
## Simulation-Based Inference

<img src="www/lesson-scenes/Inference-by-Simulation-Instead-of-Formula.svg" alt="Flat vector illustration of a bicycle wheel, wrench, stopwatch, and three shuffled label cards" class="lesson-scene-img">

Your bike shop tested a new **express** repair bench against the **standard** bench on 8 flat-tire jobs each. Seven express repairs finished in 18 to 26 minutes, while one rusted axle took 118 minutes.

Now you face two practical questions:

- Why did the usual average-based test miss the speed gain?
- How can you test the **middle** repair time when no textbook formula covers it?

You can answer both by shuffling the bench labels in R.

=== step === concept
## Look at the Data First

Before running any test, inspect all 16 repair times side by side. Toggle between `point` and `boxplot` below and watch the 118-minute repair.

::widget chart-plotter {"data":[{"x":"standard","y":28},{"x":"standard","y":31},{"x":"standard","y":33},{"x":"standard","y":34},{"x":"standard","y":35},{"x":"standard","y":36},{"x":"standard","y":38},{"x":"standard","y":41},{"x":"express","y":18},{"x":"express","y":20},{"x":"express","y":21},{"x":"express","y":22},{"x":"express","y":23},{"x":"express","y":24},{"x":"express","y":26},{"x":"express","y":118}],"geoms":["point","boxplot"],"x":"bench","y":"minutes","code":{"point":"ggplot(repairs, aes(bench, minutes, color = bench)) + geom_point(size = 3)","boxplot":"ggplot(repairs, aes(bench, minutes, fill = bench)) + geom_boxplot(alpha = 0.6)"}}

In `boxplot`, the thick center bar marks each bench's middle value (median) and sits noticeably lower for **express**.

The 118-minute axle stretches the preview whisker to 118. Click **Run** to see ggplot2 plot it as a lone outlier dot (and sort **express** left of **standard**).

=== step === concept
## One Outlier Hides the Gap

Next, put numbers on what you just saw. This script compares each bench using its **mean** (average), **median** (middle sorted value), and **sd** (spread around the mean), then runs Welch's `t`-test.

```r
# Compare mean, median, spread, and Welch t-test on 16 bike repairs
standard <- c(28, 31, 33, 34, 35, 36, 38, 41)
express  <- c(18, 20, 21, 22, 23, 24, 26, 118)
cat("standard - mean:", mean(standard), "median:", median(standard), "sd:", round(sd(standard), 2), "\n")
cat("express  - mean:", mean(express),  "median:", median(express),  "sd:", round(sd(express), 2), "\n")
tt <- t.test(standard, express)
cat("Welch t:", round(tt$statistic, 2), "df:", round(tt$parameter, 2), "p:", round(tt$p.value, 3), "\n")
#> standard - mean: 34.5 median: 34.5 sd: 4.04
#> express  - mean: 34 median: 22.5 sd: 34.03
#> Welch t: 0.04 df: 7.2 p: 0.968
```

The 118-minute job pulls the **express** mean up to 34 and inflates its `sd` to 34.03. The mean gap shrinks to 0.5 minutes, giving `p = 0.968`.

Here `df = 7.2` adjusts Welch's `t` curve for the unequal spreads. Yet the **medians** still sit 12 minutes apart (34.5 minus 22.5).

=== step === widget
## Why the Formula Test Shrugs

The `t`-statistic divides the mean gap by its estimated noise, giving `0.04` here. Starting at `0.05` below, drag the slider right until the readout turns green (`p < 0.05`).

This slider approximates Welch's curve with a standard bell curve in steps of 0.05 (so `t = 0.04` sits at `0.05` with `p = 0.960`, and the `0.05` cutoff sits at `2.00` rather than Welch's `2.35`).

::widget null-distribution {"tails":2,"max":4,"start":0.05,"label":"observed ratio (normal curve)"}

At `0.05`, almost the whole bell curve stays shaded (`p = 0.960`). Reaching `p < 0.05` takes a ratio of `2.00` (`p = 0.046`) or larger.

To test the 12-minute **median** gap, you need a **null distribution**: the spread of chance-only gaps under the null hypothesis (`H0`), where the bench makes no difference. No simple bell-curve formula gives you that, so you shuffle.

=== step === concept
## Build the Null by Shuffling Labels

Start small with just 6 repairs: 3 **standard** (`30, 34, 38` min) and 3 **express** (`18, 22, 26` min). The real median gap is `34 - 22 = +12` minutes.

Suppose the bench had zero effect on speed. Then each label (`std` or `exp`) is just a sticker on a fixed repair time, an idea called **exchangeability**.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/shuffle-cards.svg" alt="Diagram showing six fixed repair times with three standard and three express labels shuffled across three rows" class="lesson-diagram">

Re-dealing the stickers with no duplicates (**without replacement**) is a **permutation test**. Each shuffle produces a chance-only gap you can record and compare against `+12`.

=== step === quiz
## Estimate the Mini Shuffle P-Value

For those 6 fixed repairs (`30, 34, 38, 18, 22, 26`), there are 20 ways to deal 3 `std` and 3 `exp` labels. Their median gaps (`std - exp`) land with these exact counts:

- `-12` min: 2 deals
- `-8` min: 4 deals
- `-4` min: 4 deals
- `+4` min: 4 deals
- `+8` min: 4 deals
- `+12` min: 2 deals

A **two-sided** p-value counts shuffles at least as extreme in either direction (`-12` or `+12`), divided by all 20 deals.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.5, "answer":0.2, "tol":0.03, "label":"Two-sided p-value for an observed gap of +12 min:", "unit":"", "ok":"Right: 2 deals hit -12 and 2 hit +12, so 4 of 20 (0.20) are at least as extreme.", "no":"Count both tails (-12 and +12) together, then divide by all 20 possible deals."}
::hint Two-sided means counting shuffles with gap at most -12 or at least +12.
::hint Divide 4 matching deals by 20 total deals.

=== step === concept
## Scale Up to 5,000 Shuffles in R

With 8 repairs per bench, there are 12,870 possible label deals. Instead of listing every one by hand, let R shuffle the labels 5,000 times with `sample()` and `replicate()`. `set.seed(2026)` keeps the random shuffles repeatable.

```r
# Shuffle bench labels 5,000 times for the two-sided median p-value
times <- c(28, 31, 33, 34, 35, 36, 38, 41, 18, 20, 21, 22, 23, 24, 26, 118)
bench <- rep(c("standard", "express"), each = 8)
obs_med <- median(times[bench == "standard"]) - median(times[bench == "express"])
B <- 5000
set.seed(2026)
perm_med <- replicate(B, {
  shuf <- sample(bench)
  median(times[shuf == "standard"]) - median(times[shuf == "express"])
})
hits <- sum(abs(perm_med) >= abs(obs_med))
p_med <- (hits + 1) / (B + 1)
cat("obs_med:", obs_med, " hits:", hits, " p_med:", round(p_med, 4), "\n")
#> obs_med: 12  hits: 99  p_med: 0.02
```

Out of `5000` shuffles, `99` reached a gap of 12 minutes or larger in either direction, giving `p = 0.02` (about a 2% chance if the benches were equally fast).

Adding `+1` to both numerator and denominator counts the observed deal itself, so a random simulation never reports an impossible `p = 0`.

Inside `replicate()`, `sample(bench)` deals the 16 stickers with no repeats, and `abs(perm_med) >= abs(obs_med)` turns each shuffle into `TRUE` (`1`) or `FALSE` (`0`) so `sum()` counts both tails.

=== step === quiz
## Put the Permutation Steps in Order

Arrange these 4 steps of a permutation test from first to last:

::reorder {"gate":true, "prompt":"Order the steps from start to finish:", "ok":"Exact order: measure first, shuffle without replacement, repeat B times, then score both tails with (+1) / (B + 1).", "no":"Start with the real data before shuffling any labels, and finish by computing the p-value."}
- Compute the observed statistic using the real group labels (12 min).
- Shuffle the group labels randomly without replacement using sample().
- Recompute the same statistic on the shuffled groups, repeating B times.
- Count shuffles at least as extreme in either direction using (hits + 1) / (B + 1).
::hint You need the real observed gap before you can compare shuffles against it.
::hint Dividing (hits + 1) by (B + 1) always comes last.

=== step === concept
## See the Real Null Distribution

For 16 repairs, a computer can also check all 12,870 exact label deals. Here is every single one plotted together, with the observed 12-minute tails highlighted in amber.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/exact-perm-null.svg" alt="Exact permutation null distribution of all 12,870 shuffled median differences showing three humps and 260 extreme deals in amber tails" class="lesson-diagram">

Our 5,000 random shuffles returned `p = 0.020`, right beside the exact `260 / 12,870 = 0.0202`. Notice the three distinct humps caused by the gap between fast and slow repairs - a bell-curve formula would miss that shape.

=== step === concept
## Swap In Any Statistic You Want

Shuffling works for any summary statistic, not just medians. Below, we test the **mean** and a **12.5% trimmed mean**, which drops the lowest and highest repair per bench (`18` and `118` from **express**, `28` and `41` from **standard**).

Calling `set.seed(2026)` before each loop guarantees both statistics face the exact same 5,000 shuffles. `function(g, trim = 0)` takes a bench vector and optional trim fraction, and `sprintf("%.3f", ...)` prints three decimal places.

```r
# Compare mean and 12.5% trimmed mean on the same 5,000 shuffles
times <- c(28, 31, 33, 34, 35, 36, 38, 41, 18, 20, 21, 22, 23, 24, 26, 118)
bench <- rep(c("standard", "express"), each = 8)
mean_gap <- function(g, trim = 0) {
  mean(times[g == "standard"], trim = trim) -
    mean(times[g == "express"], trim = trim)
}
set.seed(2026); perm_mean <- replicate(5000, mean_gap(sample(bench)))
set.seed(2026); perm_trim <- replicate(5000, mean_gap(sample(bench), 0.125))
g_m <- mean_gap(bench); g_t <- mean_gap(bench, 0.125)
h <- c(sum(abs(perm_mean) >= abs(g_m)), sum(abs(perm_trim) >= abs(g_t)))
data.frame(stat = c("mean", "trim"), gap = round(c(g_m, g_t), 2),
           hits = h, p = sprintf("%.3f", (h + 1) / 5001))
#>   stat   gap hits     p
#> 1 mean  0.50 4998 1.000
#> 2 trim 11.83   24 0.005
```

Shuffling the **mean** still gives `p = 1.000` (`4,998` of `5,000` shuffles reach at least `0.5` min), because the 118-minute axle swings whichever group it lands in by about 11 minutes.

The **12.5% trimmed mean** drops that outlier first, recovering an `11.83`-minute gap with just `24` of `5,000` shuffles matching (`p = 0.005`).

=== step === quiz
## Check Your Intuition

Based on the bike-shop test (`n = 8` per bench, one 118-minute outlier), pick every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct: shuffling without replacement keeps both group sizes fixed, and (+1) / (B + 1) keeps p strictly above zero.", "no":"Check how the mean behaved when shuffled, and whether the exact null distribution looked like a bell curve."}
- Shuffling labels without replacement keeps 8 standard and 8 express repairs in every run.
- Shuffling the mean difference automatically ignores the 118-minute outlier.
- Using (hits + 1) / (B + 1) stops a random simulation from reporting p = 0.
- The repair times must follow a bell curve before you are allowed to shuffle labels.
::hint Remember what perm_mean returned (p = 1) when the 118-minute job stayed inside the mean.
::hint Look back at the three-humped exact null distribution.

=== step === concept
## Shuffle vs Bootstrap: One Flag Apart

You already used `sample()` to shuffle labels with no duplicates. Adding one argument - `replace = TRUE` - switches to a different resampling job.

```r
# Contrast shuffling without replacement vs resampling with replacement
bench_mini <- c("standard", "standard", "standard", "express", "express", "express")
express <- c(18, 20, 21, 22, 23, 24, 26, 118)
set.seed(12)
print(sample(bench_mini))
print(sample(express, replace = TRUE))
#> [1] "standard" "express"  "express"  "standard" "standard" "express"
#> [1]  23  23  22  20 118  21  20  23
```

The first line rearranges all 6 stickers with zero duplicates. The second line picks `23` three times and `20` twice while leaving out `18`, `24`, and `26`.

| Method | R call | Sampling | Job |
|---|---|---|---|
| **Permutation** | `sample(bench)` | **Without** replacement | Builds the null distribution for a **p-value** |
| **Bootstrap** | `sample(express, replace = TRUE)` | **With** replacement | Measures spread inside each group for a **confidence interval** |

=== step === quiz
## Match Each Tool to Its Job

Link each piece of R code or math on the left to what it does.

::match {"gate":true, "prompt":"Match each item on the left with its role:", "pairs":[["sample(bench)","Shuffles labels without replacement"],["sample(express, replace = TRUE)","Resamples values with replacement"],["(hits + 1) / (B + 1)","Prevents an impossible zero p-value"],["median() difference","Resists the 118-minute outlier"]], "ok":"All four matched. Keep sampling without replacement (permutation) separate from sampling with replacement (bootstrap).", "no":"Double-check which call uses replace = TRUE and which line protects against p = 0."}
::hint Bootstrap uses replace = TRUE to draw values with repeats.
::hint The +1 adjustment adds the observed label deal to both numerator and denominator.

=== step === tryit
## Try It: Chain-Replacement Shuffle Test

The bike shop also timed 6 **standard** and 6 **express** chain replacements (minutes), with one stuck link taking 94 minutes.

Complete the two placeholder lines below to run `B = 2000` shuffles of `chain_grp` without replacement. Save the shuffled **median** gaps (`std - exp`) in `perm_diffs` and the two-sided `(+1) / (B + 1)` p-value in `p_val`.

```r
# Run 2,000 shuffles of chain_grp and compute the two-sided median p-value
chain_t <- c(15, 17, 18, 19, 20, 22, 10, 11, 12, 13, 14, 94)
chain_grp <- rep(c("std", "exp"), each = 6)
obs_gap <- median(chain_t[chain_grp == "std"]) - median(chain_t[chain_grp == "exp"])
B <- 2000
set.seed(7)
# Replace the two lines below using replicate(), sample(), median(), sum(), and abs()
perm_diffs <- numeric(0)
p_val <- NA
```

::check {"regex": "^(?![\\s\\S]*(?:^|\\n)[^\\n#]*\\breplace\\s*=\\s*T(?:RUE)?\\b)(?![\\s\\S]*(?:^|\\n)[^\\n#]*\\bsample[(][^\\n#)]*,[^\\n#)]*,\\s*T(?:RUE)?\\s*[)])(?=(?:[^\\n#;]*(?:;|(?:#[^\\n]*)?\\n))*[ \\t]*\\bperm_diffs\\s*(?:<-|=)\\s*\\breplicate[(]\\s*(?:n\\s*=\\s*)?(?:B\\b|2000\\b)\\s*,\\s*(?:expr\\s*=\\s*)?(?:\\{(?!(?:[^}#]|#[^\\n]*\\n)*\\bmean\\s*[(])(?!(?:[^}#]|#[^\\n]*\\n)*\\bsample\\s*[(](?:[^}#]|#[^\\n]*\\n)*\\bsample\\s*[(])(?:(?:[^}#]|#[^\\n]*\\n)*\\b([A-Za-z.][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*\\bsample[(]\\s*(?:x\\s*=\\s*)?chain_grp\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)])(?:\\s*,\\s*(?:replace\\s*=\\s*)?F(?:ALSE)?\\b)?|\\s*,\\s*replace\\s*=\\s*F(?:ALSE)?\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)]))?)?\\s*[)](?:(?:[^}#]|#[^\\n]*\\n)*(?:\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]|\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]|\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*!=\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]|\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*!=\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]std[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]|\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*!=\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]|\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*!=\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)]\\s*-\\s*\\bmedian[(]\\s*(?:x\\s*=\\s*)?chain_t\\s*[[]\\s*\\1\\s*==\\s*[\"\\x27]exp[\"\\x27]\\s*\\](?:\\s*,\\s*na[.]rm\\s*=\\s*(?:T(?:RUE)?|F(?:ALSE)?))?\\s*[)])|(?:[^}#]|#[^\\n]*\\n)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?\\bdiff[(]\\s*(?:(?:rev|unname|as[.]numeric)[(]\\s*)*\\btapply[(]\\s*(?:X\\s*=\\s*)?chain_t\\b\\s*,\\s*(?:INDEX\\s*=\\s*)?\\1(?![A-Za-z0-9_.])\\s*,\\s*(?:FUN\\s*=\\s*)?median\\b\\s*[)](?:\\s*[)])+|(?:[^}#]|#[^\\n]*\\n)*\\b([A-Za-z.][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*\\btapply[(]\\s*(?:X\\s*=\\s*)?chain_t\\b\\s*,\\s*(?:INDEX\\s*=\\s*)?\\1(?![A-Za-z0-9_.])\\s*,\\s*(?:FUN\\s*=\\s*)?median\\b\\s*[)](?:[^}#]|#[^\\n]*\\n)*(?:(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?\\bdiff[(]\\s*(?:(?:rev|unname|as[.]numeric)[(]\\s*)*\\2(?![A-Za-z0-9_.])(?:\\s*[)])+|(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]std[\"\\x27]\\s*\\]{1,2}\\s*-\\s*\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]exp[\"\\x27]\\s*\\]{1,2}|\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]exp[\"\\x27]\\s*\\]{1,2}\\s*-\\s*\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]std[\"\\x27]\\s*\\]{1,2}|\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*2L?\\s*\\]{1,2}\\s*-\\s*\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*1L?\\s*\\]{1,2}|\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*1L?\\s*\\]{1,2}\\s*-\\s*\\2(?![A-Za-z0-9_.])[[]{1,2}\\s*2L?\\s*\\]{1,2})(?:\\s*[)])*))|(?:[^}#]|#[^\\n]*\\n)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?\\bdiff[(]\\s*(?:(?:rev|unname|as[.]numeric)[(]\\s*)*\\btapply[(]\\s*(?:X\\s*=\\s*)?chain_t\\b\\s*,\\s*(?:INDEX\\s*=\\s*)?\\bsample[(]\\s*(?:x\\s*=\\s*)?chain_grp\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)])(?:\\s*,\\s*(?:replace\\s*=\\s*)?F(?:ALSE)?\\b)?|\\s*,\\s*replace\\s*=\\s*F(?:ALSE)?\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)]))?)?\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?median\\b\\s*[)](?:\\s*[)])+|(?:[^}#]|#[^\\n]*\\n)*\\b([A-Za-z.][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*\\btapply[(]\\s*(?:X\\s*=\\s*)?chain_t\\b\\s*,\\s*(?:INDEX\\s*=\\s*)?\\bsample[(]\\s*(?:x\\s*=\\s*)?chain_grp\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)])(?:\\s*,\\s*(?:replace\\s*=\\s*)?F(?:ALSE)?\\b)?|\\s*,\\s*replace\\s*=\\s*F(?:ALSE)?\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)]))?)?\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?median\\b\\s*[)](?:[^}#]|#[^\\n]*\\n)*(?:(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?\\bdiff[(]\\s*(?:(?:rev|unname|as[.]numeric)[(]\\s*)*\\3(?![A-Za-z0-9_.])(?:\\s*[)])+|(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]std[\"\\x27]\\s*\\]{1,2}\\s*-\\s*\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]exp[\"\\x27]\\s*\\]{1,2}|\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]exp[\"\\x27]\\s*\\]{1,2}\\s*-\\s*\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*[\"\\x27]std[\"\\x27]\\s*\\]{1,2}|\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*2L?\\s*\\]{1,2}\\s*-\\s*\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*1L?\\s*\\]{1,2}|\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*1L?\\s*\\]{1,2}\\s*-\\s*\\3(?![A-Za-z0-9_.])[[]{1,2}\\s*2L?\\s*\\]{1,2})(?:\\s*[)])*))(?:[^}#]|#[^\\n]*\\n)*\\}|(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?(?:(?:unname|as[.]numeric)[(]\\s*)*(?:-\\s*(?:1(?:[.]0+)?\\s*\\*\\s*)?)?\\bdiff[(]\\s*(?:(?:rev|unname|as[.]numeric)[(]\\s*)*\\btapply[(]\\s*(?:X\\s*=\\s*)?chain_t\\b\\s*,\\s*(?:INDEX\\s*=\\s*)?\\bsample[(]\\s*(?:x\\s*=\\s*)?chain_grp\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)])(?:\\s*,\\s*(?:replace\\s*=\\s*)?F(?:ALSE)?\\b)?|\\s*,\\s*replace\\s*=\\s*F(?:ALSE)?\\b(?:\\s*,\\s*(?:size\\s*=\\s*)?(?:12L?\\b|length[(]\\s*chain_(?:grp|t)\\s*[)]))?)?\\s*[)]\\s*,\\s*(?:FUN\\s*=\\s*)?median\\b\\s*[)](?:\\s*[)])+)\\s*(?:\\s*,\\s*(?:simplify\\s*=\\s*)?T(?:RUE)?)?\\s*[)](?![ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;{]*(?:;|\\{|(?:#[^\\n]*)?\\n))*(?:[ \\t]*\\bperm_diffs\\s*(?:<-|=)(?!=)|[^\\n#;{]*\\bperm_diffs\\s*<-))(?:[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;]*(?:;|(?:#[^\\n]*)?\\n))*[ \\t]*(?:(?:print|round)[(]\\s*)?\\bp_val\\s*(?:<-|=)\\s*(?:round[(]\\s*(?:print[(]\\s*)?|print[(]\\s*(?:round[(]\\s*)?)?(?:[(]\\s*[(]\\s*(?:\\bsum[(]\\s*(?:abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*abs[(]\\s*perm_diffs\\s*[)]|[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?|[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?)\\s*[)]\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*\\bsum[(]\\s*(?:abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*abs[(]\\s*perm_diffs\\s*[)]|[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?|[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?)\\s*[)])\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])|2001\\b)\\s*[)]|2001\\b)(?![A-Za-z0-9_.])\\s*[)]|[(]\\s*(?:\\bsum[(]\\s*(?:abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*abs[(]\\s*perm_diffs\\s*[)]|[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?|[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?)\\s*[)]\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*\\bsum[(]\\s*(?:abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*abs[(]\\s*perm_diffs\\s*[)]|[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?|[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?)\\s*[)])\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])|2001\\b)\\s*[)]|2001\\b)(?![A-Za-z0-9_.]))(?:\\s*(?:,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]){0,2}(?=[ \\t]*(?:$|[\\n;#]))(?![ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;{]*(?:;|\\{|(?:#[^\\n]*)?\\n))*(?:[ \\t]*\\bp_val\\s*(?:<-|=)(?!=)|[^\\n#;{]*\\bp_val\\s*<-))|[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;]*(?:;|(?:#[^\\n]*)?\\n))*[ \\t]*\\b((?!(?:B|obs_gap|perm_diffs|chain_t|chain_grp|p_val)\\b)[A-Za-z.][A-Za-z0-9._]*)\\s*(?:<-|=)\\s*\\bsum[(]\\s*(?:abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*abs[(]\\s*perm_diffs\\s*[)]|[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?|[(]?\\s*(?:perm_diffs\\s*>=\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*<=\\s*perm_diffs)\\s*[)]?\\s*[|]\\s*[(]?\\s*(?:perm_diffs\\s*<=\\s*-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)|-\\s*(?:abs[(]\\s*obs_gap\\s*[)]|obs_gap\\b)\\s*>=\\s*perm_diffs)\\s*[)]?)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;]*(?:;|(?:#[^\\n]*)?\\n))*[ \\t]*(?:(?:print|round)[(]\\s*)?\\bp_val\\s*(?:<-|=)\\s*(?:round[(]\\s*(?:print[(]\\s*)?|print[(]\\s*(?:round[(]\\s*)?)?(?:[(]\\s*[(]\\s*(?:\\4(?![A-Za-z0-9_.])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*\\4(?![A-Za-z0-9_.]))\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])|2001\\b)\\s*[)]|2001\\b)(?![A-Za-z0-9_.])\\s*[)]|[(]\\s*(?:\\4(?![A-Za-z0-9_.])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*\\4(?![A-Za-z0-9_.]))\\s*[)]\\s*/\\s*(?:[(]\\s*(?:(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])\\s*\\+\\s*1\\b|1\\b\\s*\\+\\s*(?:B\\b|2000\\b|length[(]\\s*perm_diffs\\s*[)])|2001\\b)\\s*[)]|2001\\b)(?![A-Za-z0-9_.]))(?:\\s*(?:,\\s*(?:digits\\s*=\\s*)?\\d+)?\\s*[)]){0,2}(?=[ \\t]*(?:$|[\\n;#]))(?![ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[^\\n#;{]*(?:;|\\{|(?:#[^\\n]*)?\\n))*(?:[ \\t]*\\bp_val\\s*(?:<-|=)(?!=)|[^\\n#;{]*\\bp_val\\s*<-))))[\\s\\S]*$", "gate": true, "ok": "Nice work. With set.seed(7), 127 of 2,000 shuffles reach |gap| >= 6 min, giving p = 0.064.", "no": "Store replicate(B, ...) in perm_diffs using sample(chain_grp) without replace = TRUE and median(chain_t[...]), then set p_val to (sum(abs(perm_diffs) >= abs(obs_gap)) + 1) / (B + 1)."}
::hint Inside replicate(B, { ... }), save shuf <- sample(chain_grp) and return median(chain_t[shuf == "std"]) - median(chain_t[shuf == "exp"]).
::hint Compute p_val as (sum(abs(perm_diffs) >= abs(obs_gap)) + 1) / (B + 1).
::solution
```r
# Run 2,000 shuffles of chain_grp and compute the two-sided median p-value
chain_t <- c(15, 17, 18, 19, 20, 22, 10, 11, 12, 13, 14, 94)
chain_grp <- rep(c("std", "exp"), each = 6)
obs_gap <- median(chain_t[chain_grp == "std"]) - median(chain_t[chain_grp == "exp"])
B <- 2000
set.seed(7)
perm_diffs <- replicate(B, {
  shuf <- sample(chain_grp)
  median(chain_t[shuf == "std"]) - median(chain_t[shuf == "exp"])
})
p_val <- (sum(abs(perm_diffs) >= abs(obs_gap)) + 1) / (B + 1)
cat("obs_gap:", obs_gap, " hits:", sum(abs(perm_diffs) >= abs(obs_gap)), " p_val:", round(p_val, 4), "\n")
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Introduction to Modern Statistics - Randomization Tests (Cetinkaya-Rundel and Hardin)](https://www.openintro.org/book/ims/)
- [Phipson and Smyth (2010), Permutation P-values Should Never Be Zero (arXiv preprint)](https://arxiv.org/abs/1603.05766)
- [R Documentation: sample()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)
- [infer package: Tidy Statistical Inference by Simulation](https://infer.tidymodels.org/)

=== step === complete
## You Can Test Any Statistic by Shuffling

You turned a stuck-axle outlier puzzle into a repeatable R workflow. Inspect the raw values, pick an outlier-resistant statistic like the median or trimmed mean, shuffle labels **without** replacement, and score both tails with `(+1) / (B + 1)`.

You also know when to switch flags to `replace = TRUE` for bootstrap confidence intervals.
