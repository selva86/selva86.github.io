---
title: "Probability and Estimation Lesson 8: Bootstrap Confidence Intervals"
description: "Build nonparametric percentile bootstrap confidence intervals in base R, interpret 95% long-run coverage, and spot when the naive bootstrap falls short."
catalog_blurb: "Build percentile bootstrap confidence intervals and spot when they fall short."
post_type: "LESSON"
curriculum_id: "4.10.7"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "8"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Point-Estimates-and-the-Standard-Error.html"
course_next: ""
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover
## Bootstrap Confidence Intervals
<img src="www/lesson-scenes/Confidence-Intervals-by-Bootstrap.svg" alt="Five paper prescription pickup bags on a clinic counter, four modest tan bags and one tall amber delay bag, with green caliper brackets framing the middle bag" class="lesson-scene-img">

Tomas manages the prescription pickup counter at Oakwood Community Clinic. Most patients pick up quickly, while a few stalled insurance checks stretch the wait much longer.

After timing one Tuesday afternoon, Tomas reports a median wait of 11 minutes. A board member stops him and asks how far off that single afternoon could be from the clinic's true typical wait.

Standard textbook formulas give Tomas an error margin for the average, not for the median, and re-timing ten more clinic afternoons is not in the budget.

How can you put an honest uncertainty range around a median when you only have one sample and no simple formula?

=== step === concept
## Why One Sample Leaves You Stuck

For a sample mean, the plug-in standard error is `sd(x) / sqrt(n)`. Here, Tomas logged 19 pickup wait times (in minutes), and a handful of long insurance delays pull the mean noticeably above the median.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/01-waits-distribution.svg" alt="Dot plot of 19 clinic wait times from 5 to 44 minutes, showing right skew with median at 11 minutes and mean at 15.3 minutes" class="lesson-diagram">

Run the block below to inspect Tomas's 19 waits. The helper `length()` counts how many values are in the vector, and `round(..., 2)` trims decimals to two places.

```r
# Summarize Tomas's 19 clinic pickup wait times (minutes)
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
length(waits)
round(mean(waits), 2)
median(waits)
#> [1] 19
#> [1] 15.26
#> [1] 11
```

There are 19 patients. The mean wait is 15.26 minutes, pulled upward by the four waits from 24 to 44 minutes. The median is 11 minutes, which better describes a typical pickup, yet it has no simple one-line standard error formula.

=== step === concept
## Pretending Your Sample Is the Population

To see how you can mimic fresh clinic afternoons without timing new days, start with a tiny 4-ticket jar of wait times: 6, 9, 12, and 30 minutes (median 10.5). Imagine drawing one ticket, writing it down, and **putting it back into the jar** before the next draw.

Repeat until you have 4 tickets again:

- Draw 1: `6, 12, 12, 30` gives median 12 minutes (`12` appeared twice, `9` was skipped).
- Draw 2: `6, 6, 9, 12` gives median 7.5 minutes (`6` appeared twice, `30` was skipped).
- Draw 3: `9, 12, 30, 30` gives median 21 minutes (`30` appeared twice, `6` was skipped).

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/02-resample-jar.svg" alt="Original sample of 4 waits (6, 9, 12, 30) resampled with replacement into three 4-ticket draws with medians 12, 7.5, and 21" class="lesson-diagram">

That trick is **resampling with replacement**, and each new 4-ticket draw is a **bootstrap sample**. Because you cannot sample fresh clinic afternoons, you treat the sample in your hand as a stand-in for the clinic's population and draw new same-size samples from it.

=== step === quiz
## Quick Check: Why Put Tickets Back?

Predict what R prints if you turn replacement off and draw 4 tickets out of 4, ten times in a row.

::predict {"correct":2, "gate":true, "code":"median(sample(c(6, 9, 12, 30), 4, replace = FALSE))", "ok":"Exact match. Without putting tickets back, every draw grabs the exact same four numbers in a shuffled order, so the median is always 10.5.", "no":"Think about what tickets remain in the jar when you draw all 4 without putting any back."}
- Ten very different medians ranging from 6 to 30
- 10.5 every single time
- Medians that slowly move closer to the mean of 14.25
::hint If you do not put tickets back, draw 4 must pick the last ticket left in the jar.
::hint Does shuffling the order of a vector change its median?

=== step === concept
## Watch One Resample Up Close

Now scale that ticket jar up to Tomas's 19 clinic patients. Each colored square below stands for one patient wait time from Tuesday afternoon.

Click **Draw again** two or three times. Watch how some patients get picked once (green), some get picked twice or more (blue), and roughly a third are left out of any single draw (gray, labeled OOB for "out-of-bag", meaning left out of that draw, around 6 to 7 of the 19 patients).

::widget bootstrap-sample {"n":19, "seed":7, "tail":"Notice how some patients appear twice or more while others are left out."}

Each click mimics what a slightly different afternoon at the clinic might have looked like, using only the 19 patients Tomas already observed.

=== step === concept
## One Bootstrap Draw in R

Drop back to the 4-ticket jar (`mini`, median 10.5) for a moment so every line of R is clear before scaling up to 19 patients.

In base R, one bootstrap draw takes a single line with `sample()`. Setting the size to `length(mini)` keeps the resample the exact same size as your real sample (a bigger draw would fake extra precision).

```r
# Draw one bootstrap sample from the 4-ticket jar
set.seed(7)
mini <- c(6, 9, 12, 30)
draw <- sample(mini, length(mini), replace = TRUE)
draw
median(draw)
#> [1]  9 12 12 30
#> [1] 12
```

This draw picked `9`, `12`, `12`, and `30` (skipping `6` and repeating `12`), and its median jumped from `10.5` to `12` minutes because `12` was drawn twice and `6` was left out.

=== step === concept
## Repeat 2,000 Times with a Loop

One resampled median tells you little on its own, just as one sample tells you little about spread. To map out how much the median bounces around, repeat the draw 2,000 times inside a `for` loop.

The line `numeric(B)` creates a placeholder vector of `B` zeros before the loop starts (`B` stands for the number of bootstrap resamples), and `head(boot_medians, 6)` prints just the first six results.

```r
# Generate 2,000 bootstrap medians from Tomas's 19 wait times
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
head(boot_medians, 6)
min(boot_medians)
max(boot_medians)
#> [1] 11  8  9 10 12 16
#> [1] 7
#> [1] 29
```

The first six bootstrap medians came out as 11, 8, 9, 10, 12, and 16 minutes. Across all 2,000 resamples, the lowest median was 7 minutes and the highest was 29 minutes.

=== step === tryit
## Try It: Build Your Bootstrap Loop

Replace the two `____` blanks so the loop draws 1,000 same-size bootstrap samples from `waits` **with replacement** and stores each resample's **median** inside `boot_medians`.

```r
# Complete the loop to draw 1,000 bootstrap medians
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 1000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = ____)
  boot_medians[i] <- ____(boot_draw)
}
mean(boot_medians)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_medians[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*boot_medians[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_medians[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*boot_medians(?:[ \\t]*\\x5B{1,2}[^\\x5D]{0,80}\\x5D{1,2})?[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_medians[ \\t]*(?:<-|=)[ \\t]*(?:base::)?numeric[ \\t]*[(][ \\t]*(?:B|1000)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:for[ \\t]*[(][ \\t]*i[ \\t]+in[ \\t]+(?:1[ \\t]*:[ \\t]*(?:B|1000)|seq_len[ \\t]*[(][ \\t]*(?:B|1000)[ \\t]*[)])[ \\t]*[)][ \\t]*\\{(?:[ \\t]*\\n(?:[ \\t]*#[^\\n]*\\n)*[ \\t]*)([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?waits[ \\t]*,(?:[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:(?:base::)?length[ \\t]*[(][ \\t]*waits[ \\t]*[)]|19)[ \\t]*,)?[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))(?:[ \\t]*#[^\\n]*\\n)*[ \\t]*boot_medians[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*\\1[ \\t]*[)][ \\t]*(?:#[^\\n]*)?\\n[ \\t]*\\}|for[ \\t]*[(][ \\t]*i[ \\t]+in[ \\t]+(?:1[ \\t]*:[ \\t]*(?:B|1000)|seq_len[ \\t]*[(][ \\t]*(?:B|1000)[ \\t]*[)])[ \\t]*[)][ \\t]*\\{(?:[ \\t]*\\n(?:[ \\t]*#[^\\n]*\\n)*[ \\t]*)boot_medians[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?waits[ \\t]*,(?:[ \\t]*(?:size[ \\t]*=[ \\t]*)?(?:(?:base::)?length[ \\t]*[(][ \\t]*waits[ \\t]*[)]|19)[ \\t]*,)?[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:TRUE|T)[ \\t]*[)][ \\t]*[)][ \\t]*(?:#[^\\n]*)?\\n[ \\t]*\\}))[\\s\\S]*$", "gate":true, "ok":"Nice work. Resampling waits with replacement and recording median(boot_draw) gives a fresh bootstrap distribution of 1,000 medians.", "no":"Check both blanks: turn replacement on inside sample(), and compute the median (not the mean) of boot_draw."}
::hint A bootstrap sample must put each picked value back before the next draw, so set replace to TRUE.
::hint Tomas wants to quantify uncertainty around the median wait, so replace the second blank with median.
::solution
```r
# Complete the loop to draw 1,000 bootstrap medians
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 1000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
mean(boot_medians)
#> [1] 11.495
```

=== step === concept
## Bootstrap Standard Error

Earlier, Tomas had no simple plug-in **standard error (SE)** formula for the median (`sd(x) / sqrt(n)` only covers the sample mean). With 2,000 resampled medians in hand, the **bootstrap SE** is simply their standard deviation: `sd(boot_medians)`.

```r
# Compute the bootstrap standard error for the median
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
round(sd(boot_medians), 2)
#> [1] 1.91
```

The bootstrap SE is **1.91 minutes**. In clinic terms, if Tomas timed fresh 19-patient afternoons, his typical pickup median would bounce around by roughly 2 minutes from afternoon to afternoon.

=== step === concept
## 95% Percentile Confidence Interval

A 95% **confidence interval (CI)** leaves `100% - 95% = 5%` outside. Splitting that 5% evenly leaves **2.5% in each tail**, which is 50 draws on each side out of 2,000 when values do not pile up in large ties.

`quantile(boot_medians, c(0.025, 0.975))` finds those two cutoffs and keeps the middle 95%.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/03-percentile-ci.svg" alt="Bar chart of 2,000 bootstrap medians peaking at 11 minutes, with vertical cutoffs at 9 and 16 minutes marking the 95% percentile confidence interval" class="lesson-diagram">

```r
# Compute the 95% percentile bootstrap CI for the median
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
quantile(boot_medians, c(0.025, 0.975))
#>  2.5% 97.5% 
#>     9    16
```

The 95% percentile bootstrap CI runs from **9 minutes to 16 minutes**. Measured from the sample median of 11 minutes, it leans further above (up 5 minutes to 16) than below (down 2 minutes to 9), reflecting the skewed clinic delays.

=== step === quiz
## Quick Check: Which Two Percentiles?

Fill in the three blanks for building a 95% percentile bootstrap interval with `quantile()`.

::fill-blank {"gate":true, "prompt":"A 95% confidence interval leaves 5% total outside, split into ___ in each tail. That puts the lower cutoff at quantile ___ and the upper cutoff at quantile ___.", "blanks":["2.5%","0.025","0.975"], "bank":["2.5%","5%","0.025","0.05","0.95","0.975"], "ok":"Spot on. Half of 5% is 2.5% per tail, which corresponds to probabilities 0.025 and 0.975 inside quantile().", "no":"Split the missing 5% evenly between the bottom and top tails, then write those two cutoffs as decimals from 0 to 1."}
::hint Five percent divided evenly between two tails leaves 2.5% on each side.
::hint In R, 2.5% is written as 0.025, and 1 minus 0.025 gives the upper cutoff.

=== step === tryit
## Try It: Compute the Bootstrap SE and 95% CI

The loop already created 2,000 `boot_medians`. Replace the two `____` blanks to compute the **bootstrap standard error** (`boot_se`) with `sd()` and the **95% percentile interval** (`boot_ci`) with `quantile()`.

```r
# Compute the bootstrap standard error and 95% percentile CI
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
boot_se <- ____
boot_ci <- ____
round(boot_se, 2)
boot_ci
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(boot_se|boot_ci)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_se[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*boot_se(?:[ \\t]*\\x5B{1,2}[^\\x5D]{0,80}\\x5D{1,2})?[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_ci[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*boot_ci(?:[ \\t]*\\x5B{1,2}[^\\x5D]{0,80}\\x5D{1,2})?[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_se[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?sd[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*boot_ci[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0?\\.025|2\\.5[ \\t]*/[ \\t]*100)[ \\t]*,[ \\t]*(?:0?\\.975|97\\.5[ \\t]*/[ \\t]*100)[ \\t]*[)]|c[ \\t]*[(][ \\t]*2\\.5[ \\t]*,[ \\t]*97\\.5[ \\t]*[)][ \\t]*/[ \\t]*100)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0?\\.025|2\\.5[ \\t]*/[ \\t]*100)[ \\t]*,[ \\t]*(?:0?\\.975|97\\.5[ \\t]*/[ \\t]*100)[ \\t]*[)]|c[ \\t]*[(][ \\t]*2\\.5[ \\t]*,[ \\t]*97\\.5[ \\t]*[)][ \\t]*/[ \\t]*100)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0?\\.025|2\\.5[ \\t]*/[ \\t]*100)[ \\t]*,[ \\t]*(?:0?\\.975|97\\.5[ \\t]*/[ \\t]*100)[ \\t]*[)]|c[ \\t]*[(][ \\t]*2\\.5[ \\t]*,[ \\t]*97\\.5[ \\t]*[)][ \\t]*/[ \\t]*100)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_medians[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:c[ \\t]*[(][ \\t]*(?:0?\\.025|2\\.5[ \\t]*/[ \\t]*100)[ \\t]*,[ \\t]*(?:0?\\.975|97\\.5[ \\t]*/[ \\t]*100)[ \\t]*[)]|c[ \\t]*[(][ \\t]*2\\.5[ \\t]*,[ \\t]*97\\.5[ \\t]*[)][ \\t]*/[ \\t]*100)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. sd(boot_medians) gives the bootstrap SE of 1.91 minutes, and quantile(boot_medians, c(0.025, 0.975)) gives the 95% interval from 9 to 16 minutes.", "no":"Make sure both sd() and quantile() run on boot_medians (not waits), and pass c(0.025, 0.975) with the lower cutoff first."}
::hint Use sd(boot_medians) for boot_se, measuring the spread of the 2,000 resampled medians.
::hint Use quantile(boot_medians, c(0.025, 0.975)) for boot_ci to grab the middle 95%.
::solution
```r
# Compute the bootstrap standard error and 95% percentile CI
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_medians <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_medians[i] <- median(boot_draw)
}
boot_se <- sd(boot_medians)
boot_ci <- quantile(boot_medians, c(0.025, 0.975))
round(boot_se, 2)
boot_ci
#> [1] 1.91
#>  2.5% 97.5% 
#>     9    16
```

=== step === concept
## Works for Almost Any Statistic

The payoff of this loop is flexibility. Swap `median(boot_draw)` for almost any other summary, such as the **90th percentile** (`quantile(x, 0.90)`), which marks the wait time that 90% of clinic patients finish within.

Clinic leaders watch the 90th percentile to catch worsening bottlenecks, and no simple textbook SE formula covers it. The exact same loop handles it immediately:

```r
# Bootstrap SE and 95% CI for the 90th percentile wait time
waits <- c(5, 6, 7, 7, 8, 9, 9, 10, 11, 11, 12, 13, 14, 16, 19, 24, 29, 36, 44)
set.seed(42)
B <- 2000
boot_p90 <- numeric(B)
for (i in 1:B) {
  boot_draw <- sample(waits, length(waits), replace = TRUE)
  boot_p90[i] <- quantile(boot_draw, 0.90)
}
round(quantile(waits, 0.90), 1)
round(sd(boot_p90), 2)
round(quantile(boot_p90, c(0.025, 0.975)), 1)
#>  90% 
#> 30.4 
#> [1] 7.62
#>  2.5% 97.5% 
#>    16    44
```

Tomas's observed 90th percentile is 30.4 minutes, with a huge bootstrap SE of 7.62 minutes and a 95% interval stretching from 16 to 44 minutes. With only 19 patients, the tail is very uncertain, and the bootstrap makes that wide tail uncertainty visible (with the upper end capped at the sample maximum of 44).

=== step === quiz
## Quick Check: Order the Bootstrap Recipe

Put the five steps of the nonparametric percentile bootstrap in the order you run them.

::reorder {"gate":true, "prompt":"Drag the five steps from first to last.", "ok":"Right order. Compute on the real sample first, then resample with replacement, recompute, repeat B times, and finish with the 2.5% and 97.5% quantiles.", "no":"Think about what you have before any resampling starts, what happens inside one pass of the loop, and what happens after the loop ends."}
- Compute the statistic on your original sample
- Draw a same-size sample with replacement using sample()
- Recompute the statistic on that single resample
- Repeat the draw-and-recompute step many times (like 2,000)
- Take the 2.5% and 97.5% quantiles of the resampled statistics
::hint Before looping, start with the original observed sample.
::hint Quantiles come last, once all 2,000 resampled statistics are stored.

=== step === quiz
## Quick Check: Counting the Lower Tail

Imagine 2,000 bootstrap statistics spread smoothly with no repeated ties. Drag the slider to how many fall **below** the 2.5% cutoff of a 95% percentile interval.

::slider-guess {"gate":true, "min":0, "max":200, "step":5, "start":100, "answer":50, "tol":10, "label":"Resamples below the 2.5% cutoff (out of 2,000)", "unit":" draws", "ok":"Correct. 0.025 times 2,000 equals 50 draws in the lower tail, leaving 50 in the upper tail and 1,900 inside.", "no":"Compute 2.5% (that is 0.025) of 2,000 total resamples."}
::hint Five percent of 2,000 is 100 draws across both tails combined.
::hint Split those 100 outer draws in half for just the lower tail.

=== step === concept
## What "95% Confident" Actually Promises

Back at the board meeting, Tomas shares the 9-to-16-minute interval. A board member nods and says, "So there is a 95% chance the clinic's true median wait sits between 9 and 16 minutes."

Pause right there. Once Tomas collects Tuesday's 19 waits and writes down 9 to 16, there is no randomness left in that interval. The clinic's true median wait is one fixed number: this finished interval either traps it or misses it.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/04-coverage-promise.svg" alt="Two-panel diagram comparing one fixed interval against ten repeated intervals, where nine catch the fixed true line and one misses it" class="lesson-diagram">

**Long-run coverage** is what 95% actually promises. It grades the **procedure**, not one interval: if you ran this sampling and bootstrap recipe on 100 fresh afternoons of clinic waits, roughly 95 of those 100 intervals would contain the truth, and roughly 5 would miss.

=== step === concept
## Watch 60 Intervals Against the Truth

The interactive chart below draws 60 fresh samples from a chosen population and plots one 95% interval per row against the fixed vertical truth line (`0` for bell-shaped, `1` for strongly skewed).

It tracks the **sample mean** across those 60 samples. Leave the method on **Bootstrap** (the other two tabs, **z** and **t**, are textbook formula-based intervals shown only for comparison). Start with `Strongly skewed` at `n = 40`, then drag **Sample size** down to `5`.

::widget ci-coverage {"method":"boot", "parent":"skew", "n":40}

At `n = 40`, **56 of 60** intervals (93%, close to 95%) catch the true mean. Drag down to `n = 5` and coverage drops to **48 of 60** (80%), missing far more often than the 5% miss rate a 95% interval aims for.

=== step === quiz
## Quick Check: Reading a 95% Interval

Suppose Tomas builds a 95% percentile bootstrap interval of 9 to 16 minutes for the clinic's median wait. Select every statement that is **TRUE**.

::multi-select {"correct":[2,4], "gate":true, "ok":"Exactly right. The 95% figure describes the procedure across many repeated samples, while any single finished interval either contains the truth or misses it.", "no":"Remember two common traps: a 95% CI is about repeated samples of the procedure (not individual patients, and not a probability assigned to one already-computed interval)."}
- There is a 95% probability the true clinic median sits inside this one fixed interval.
- Repeating this sampling and bootstrap recipe on many fresh afternoons would catch the true median about 95% of the time.
- 95% of individual clinic patients wait between 9 and 16 minutes.
- This single finished interval either contains the true median or misses it.
::hint A confidence interval estimates a population summary (the median), not individual patient wait times.
::hint Recall the two-panel contrast from earlier: one finished interval versus many repeated samples.

=== step === concept
## Checking One Simulated Afternoon

Because coverage is a promise about a **procedure**, you can test it by simulation whenever you know the true value. Below, `rexp(30, rate = 1 / 10)` generates 30 right-skewed wait times from a similar right-skewed setup to the chart above, now scaled to clinic minutes with true mean **10** at `n = 30`.

We lower `B` from `2,000` to `200` resamples so the upcoming 200-afternoon coverage loop runs fast in the browser. After computing `ci`, `ci[1] <= 10 & 10 <= ci[2]` tests whether `10` sits between the lower 2.5% bound (`ci[1]`) and the upper 97.5% bound (`ci[2]`), with `&` requiring both checks to hold.

```r
# Check whether one simulated bootstrap CI catches the true mean of 10
set.seed(7)
samp <- rexp(30, rate = 1 / 10)
B <- 200
bm <- numeric(B)
for (i in 1:B) {
  bm[i] <- mean(sample(samp, 30, replace = TRUE))
}
ci <- quantile(bm, c(0.025, 0.975))
round(ci, 2)
ci[1] <= 10 & 10 <= ci[2]
#>  2.5% 97.5% 
#>  7.95 14.44 
#> 2.5% 
#> TRUE 
```

This single afternoon produced a 95% interval from 7.95 to 14.44 minutes, which catches 10 (`TRUE`; R keeps the `2.5%` label from `ci[1]` when printing).

=== step === concept
## Repeating Across 200 Afternoons

One afternoon only tells you whether a single draw hit or missed. To measure coverage, set `sims <- 200` (200 simulated clinic afternoons) and prepare `hits <- logical(sims)` to store one `TRUE` or `FALSE` flag per afternoon.

The outer `s` loop draws a fresh 30-patient afternoon each time, while the inner `i` loop runs the `B = 200` bootstrap on that afternoon. Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean(hits)` gives the fraction of intervals that caught 10.

```r
# Simulate 95% bootstrap CI coverage for the mean at n = 30
set.seed(7)
sims <- 200
B <- 200
hits <- logical(sims)
for (s in 1:sims) {
  samp <- rexp(30, rate = 1 / 10)
  bm <- numeric(B)
  for (i in 1:B) {
    bm[i] <- mean(sample(samp, 30, replace = TRUE))
  }
  ci <- quantile(bm, c(0.025, 0.975))
  hits[s] <- ci[1] <= 10 & 10 <= ci[2]
}
mean(hits)
#> [1] 0.93
```

At `n = 30`, **93%** (186 of 200) of the simulated bootstrap intervals caught the true mean of 10 minutes. Across only 200 runs, a couple of percentage points of simulation wobble is normal, so the recipe is working nearly as advertised.

=== step === concept
## Failure Mode 1: Tiny Samples

Now let us test three ways this naive bootstrap can fail. First, shrink the sample size from `30` down to `5` patients per clinic afternoon. Everything else in the simulation stays identical.

```r
# Same skewed coverage check, now shrunk to n = 5
set.seed(7)
sims <- 200
B <- 200
hits <- logical(sims)
for (s in 1:sims) {
  samp <- rexp(5, rate = 1 / 10)
  bm <- numeric(B)
  for (i in 1:B) {
    bm[i] <- mean(sample(samp, 5, replace = TRUE))
  }
  ci <- quantile(bm, c(0.025, 0.975))
  hits[s] <- ci[1] <= 10 & 10 <= ci[2]
}
mean(hits)
#> [1] 0.725
```

Coverage plunges to **72.5%**, missing the true mean more than one time in four instead of one in twenty (just like the 80% drop in the interactive chart earlier, both show severe undercoverage despite simulation wobble).

Why? Five picks from a skewed queue almost never capture the rare long delays, and resampling those five values cannot invent tail delays the sample never saw.

=== step === quiz
## Quick Check: What About the Maximum?

Suppose Tomas logs four clinic waits (`12, 24, 38, 54` minutes) and wants to estimate the **worst possible wait** using `max()`. Predict what `max()` can produce across 10,000 bootstrap resamples.

::predict {"correct":1, "gate":true, "code":"max(sample(c(12, 24, 38, 54), 4, replace = TRUE))", "ok":"Exactly right. Resampling only draws numbers already in the sample, so the largest possible resample maximum is 54, never higher.", "no":"Remember what values sample() is allowed to pick from when given c(12, 24, 38, 54)."}
- Always 54 or smaller, never 55 or higher
- Often between 55 and 70 once you run 10,000 resamples
- Centered evenly above and below 54
::hint Can sample() ever return a number that is not already inside c(12, 24, 38, 54)?
::hint If every single ticket in the jar is 54 or less, what is the biggest ticket you can possibly draw?

=== step === concept
## Failure Mode 2: Boundary Statistics Like max()

Confirm that prediction with a quick simulation. Here `runif(20, min = 0, max = 60)` draws 20 equally likely wait times anywhere between 0 and 60 minutes, so the true population maximum is exactly **60**.

```r
# Check 95% bootstrap CI coverage for the maximum on runif(20, 0, 60)
set.seed(7)
sims <- 200
B <- 200
hits <- logical(sims)
for (s in 1:sims) {
  samp <- runif(20, min = 0, max = 60)
  bm <- numeric(B)
  for (i in 1:B) bm[i] <- max(sample(samp, 20, replace = TRUE))
  ci <- quantile(bm, c(0.025, 0.975))
  hits[s] <- ci[1] <= 60 & 60 <= ci[2]
}
mean(hits)
#> [1] 0
```

Coverage is literally **0%**. Every single sample of 20 continuous values lands slightly below 60, and no bootstrap resample can ever step past that sample's largest observed value. The exact same boundary trap hits `min()` at the bottom end.

=== step === concept
## Failure Mode 3: Dependent or Clustered Data

There is a third trap that has nothing to do with sample size or `max()`. Suppose Tomas logs 20 pickup waits from 4 clinic van arrivals (5 riders per van), or during a single afternoon when an insurance-portal outage stalled everyone at once.

Resampling **individual wait times** assumes every observation is an independent draw from the same jar. All 5 riders on the same van share that van's delay, so you really observed closer to 4 independent arrival times, not 20. Treating 20 linked wait times as 20 independent clues makes the bootstrap interval **too narrow** and overconfident.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/05-three-failures.svg" alt="Three-panel summary showing why naive bootstrap fails: tiny sample misses the tail, boundary max cannot pass the largest observed value, and clustered rows act like fewer independent points" class="lesson-diagram">

All three failures share one root cause: resampling only knows what is inside your sample and assumes every observation was drawn independently.

=== step === quiz
## Quick Check: Match Each Failure Mode

Match each real clinic scenario to the reason the naive percentile bootstrap undercovers.

::match {"gate":true, "prompt":"Pair each scenario on the left with its root cause on the right.", "pairs":[["Estimating the single longest pickup wait with max()","Resamples can never exceed your largest observed value"],["Only 5 waits logged from a skewed afternoon queue","Too few points to represent the long right tail"],["20 waits collected from 4 busloads during shared delays","Observations are clustered rather than independent draws"]], "ok":"Clean sweep. Spotting which assumption broke tells you right away whether the naive bootstrap interval can be trusted.", "no":"Look closely at what each scenario breaks: a hard boundary, missing tail information, or independence between observations."}
::hint Match max() to the hard ceiling imposed by the observed sample.
::hint Linked busloads break independence, while n = 5 leaves the long tail unrepresented.

=== step === quiz
## Quick Check: Can More Resamples Save max()?

Tomas asks whether raising `B` from 2,000 to 100,000 bootstrap resamples will fix the 0% coverage for `max()` on the 20 simulated waits. What should you tell him?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right call. Raising B only shrinks simulation noise within the same observed sample; it can never create values above your sample maximum.", "no":"Think about what raising B changes (how smoothly you estimate the resampling distribution) versus what it cannot change (the data values inside the jar)."}
- Yes, 100,000 resamples gives the bootstrap enough draws to project past the observed maximum.
- No, raising B only smooths out resampling noise from the same 20 values, and no resample can exceed the sample maximum.
- Yes, as long as you switch replace to FALSE.
::hint Does drawing more tickets from a jar whose largest ticket is 54 ever reveal a 60?
::hint Switching replace to FALSE stops resampling altogether and gives the same max every single time.

=== step === concept
## When to Trust the Percentile Bootstrap

Use this quick checklist before trusting a plain percentile bootstrap interval:

| Situation | Naive percentile bootstrap | Why |
| --- | --- | --- |
| Moderate or large sample (n at least 30), independent observations, non-extreme statistic (like mean or median; tail quantiles like the 90th percentile need larger n on skewed data) | Works well | Resamples reflect the center and spread honestly; far tails need more data |
| Tiny sample (like n = 5 to 10) on skewed data | Undercovers | Few points rarely capture the long tail |
| Boundary statistic (`min()`, `max()`) | Fails on continuous data (0% coverage); undercovers rare discrete extremes | Resamples cannot step outside observed extremes |
| Dependent or clustered observations (time series, shared outages, grouped vans) | Undercovers (too narrow) | Individual draws fake more independent data than you have |

For Tomas's own `n = 19` afternoon, his median CI of 9 to 16 minutes is a practical starting range on a moderate-small skewed sample, while his 90th-percentile CI of 16 to 44 minutes flags thin tail data and hits the sample maximum.

When a real project runs into tiny skewed samples or clustered data, more specialized resampling adjustments in a later course address what the plain percentile bootstrap cannot.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: Random Samples and Permutations](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html) covers `sample()` and `replace = TRUE`.
- [R Documentation: Sample Quantiles](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html) documents how `quantile()` computes percentile cutoffs.
- [Hesterberg (2015), What Teachers Should Know About the Bootstrap](https://doi.org/10.1080/00031305.2015.1089789) explains why bootstrap works, how to interpret intervals, and where naive percentile intervals fall short.
- [Efron and Tibshirani (1993), An Introduction to the Bootstrap](https://doi.org/10.1201/9780429246593) is the classic reference on resampling methods and standard errors.
- [OpenIntro Statistics](https://www.openintro.org/book/os/) offers clear background on confidence intervals and long-run coverage.

=== step === complete
## Lesson Complete

You built a nonparametric percentile bootstrap in base R using `sample(..., length(x), replace = TRUE)` inside a `for` loop, then pulled the bootstrap SE (`sd()`) and 95% interval (`quantile(..., c(0.025, 0.975))`).

You also tested 95% confidence as long-run coverage of the procedure and learned to spot its three classic failure modes: tiny skewed samples, boundary statistics like `max()`, and clustered observations.
