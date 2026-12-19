---
title: "Confidence Intervals and P-Values Lesson 1: Interpreting Confidence Intervals"
description: "Learn what a 95% confidence interval promises: the long-run capture rate of the recipe across repeated samples, not a probability for one fixed interval or a range for individual observations."
keywords: "confidence interval interpretation, 95% confidence interval, confidence interval coverage, frequentist confidence interval, t interval in R, t.test"
catalog_blurb: "Read a 95% confidence interval without the two classic traps"
mathjax: false
webr: true
curriculum_id: "4.30.1"
post_type: "LESSON"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "1"
course_total: "7"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: ""
course_next: "What-a-P-Value-Is-and-Is-Not.html"
lesson_access: "free"
target_minutes: "6"
---

=== step === cover
## Interpreting Confidence Intervals

<img src="www/lesson-scenes/What-a-Confidence-Interval-Promises.svg" alt="Kraft earbud packaging box, emerald wireless charging case holding two earbuds, and upright battery charge meter" class="lesson-scene-img">

You test **20 pairs** of wireless earbuds from a new factory batch. Your lab report prints a 95% confidence interval for the batch's average battery life: `30.21 to 34.09 hours`.

That label invites two tempting readings:

- "About 95% of individual earbuds last between `30.21` and `34.09` hours."
- "There is a 95% chance the true batch average sits inside `30.21 to 34.09`."

Neither reading is what **95%** promises. Start with the 20 test scores to see what the interval actually measures.

=== step === concept
## Meet the 20 Earbud Tests

First inspect the 20 battery-life tests (hours), then reproduce `30.21 to 34.09` with `t.test()`.

```r
# Summarize 20 earbud tests and reproduce the report's 95% interval
earbuds <- c(28.1, 30.4, 37.2, 35.8, 23.5, 36.3, 26.8, 34.2, 27.9, 35.1,
             32.4, 28.4, 32.7, 30.0, 37.0, 30.3, 35.4, 39.6, 30.3, 31.6)
length(earbuds)
#> [1] 20
mean(earbuds)
#> [1] 32.15
sd(earbuds)
#> [1] 4.140366
range(earbuds)
#> [1] 23.5 39.6
t.test(earbuds)$conf.int
#> [1] 30.21225 34.08775
#> attr(,"conf.level")
#> [1] 0.95
```

Our sample size is `n = 20` pairs, averaging `32.15` hours with sample standard deviation (`sd`) `4.14` hours. Single pairs span `23.5` to `39.6` hours (`16.1` wide).

Calling `t.test(earbuds)$conf.int` returns the **95% confidence interval** endpoints: `30.21 to 34.09` hours (`3.88` wide), estimating the unknown batch mean.

=== step === quiz
## Predict How Many Earbuds Fit Inside

Those `20` earbuds average `32.15` hours and run from `23.5` to `39.6` hours (`sd = 4.14`). The 95% interval for the batch mean is `30.21 to 34.09` hours.

Below, `&` checks both bounds for each earbud at once, returning `TRUE` or `FALSE`. Then `sum()` counts `TRUE` as `1` and `FALSE` as `0`, giving the count inside.

::predict {"correct":2, "gate":true, "code":"sum(earbuds >= 30.21 & earbuds <= 34.09)", "ok":"Right! Only 6 of 20 earbuds (30%) land inside 30.21 to 34.09. That narrow 3.88-hour band tracks the batch average, not individual pairs.", "no":"Compare the widths: individual earbuds span 23.5 to 39.6 hours (16.1 wide), while 30.21 to 34.09 is only 3.88 hours wide."}
- 19 of 20 (95%)
- 6 of 20 (30%)
- 15 of 20 (75%)
::hint Compare the interval width (3.88 hours) against the full earbud range (23.5 to 39.6 hours).
::hint Most of the 20 pairs sit below 30.21 or above 34.09 hours.

=== step === concept
## Trap 1: Batch Average vs Individual Earbuds

That `6 of 20` count breaks **Trap 1**. A confidence interval for the mean never promises to hold 95% of single earbuds.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/mean-ci-vs-data-spread.svg" alt="Dot strip of 20 earbud battery tests comparing the narrow 95 percent confidence interval for the batch mean (30.21 to 34.09 hours) against the wide middle 95 percent spread of individual earbuds (23.87 to 40.43 hours)" class="lesson-diagram">

- Emerald bracket (`30.21 to 34.09` hours, width `3.88`): 95% interval for the batch mean.
- Amber bracket (`mean +/- 2 * sd`, `23.87 to 40.43` hours, width `16.56`): for bell-shaped data, roughly 95% of single values sit within 2 standard deviations of the mean.

```r
# Compare counts inside the mean CI vs the individual earbud spread
earbuds <- c(28.1, 30.4, 37.2, 35.8, 23.5, 36.3, 26.8, 34.2, 27.9, 35.1,
             32.4, 28.4, 32.7, 30.0, 37.0, 30.3, 35.4, 39.6, 30.3, 31.6)
ci <- t.test(earbuds)$conf.int
sum(earbuds >= ci[1] & earbuds <= ci[2])
#> [1] 6
round(mean(earbuds) + c(-2, 2) * sd(earbuds), 2)
#> [1] 23.87 40.43
```

Here `ci[1]` is the lower bound (`30.21`) and `ci[2]` is the upper bound (`34.09`). R confirms `6` earbuds inside the emerald bracket, while the amber spread spans `23.87 to 40.43`.

=== step === concept
## Why the Mean Interval Is Narrower

Why is the emerald bracket only `3.88` hours wide when single earbuds span `16.1` hours? Test a tiny pair first.

One earbud at `27` hours and another at `37` hours average `32` hours because highs and lows partially cancel inside an average. So a 20-pair average wobbles less than one earbud.

That smaller wobble is the **standard error** (`SE = sd / sqrt(n)`), built with our sample size `n = 20`.

- `1.96` is the bell-curve 95% cutoff when the true batch spread is known.
- To leave 95% in the middle, we put 2.5% in each tail (`1 - 0.025 = 0.975`).
- Calling `qt(0.975, df = n - 1)` returns that slightly wider **t cutoff** (`2.09` at `df = 19` degrees of freedom) to account for estimating spread from `20` earbuds, shrinking toward `1.96` as `n` grows.

```r
# Build the 95% t interval by hand from SE and the t cutoff
earbuds <- c(28.1, 30.4, 37.2, 35.8, 23.5, 36.3, 26.8, 34.2, 27.9, 35.1,
             32.4, 28.4, 32.7, 30.0, 37.0, 30.3, 35.4, 39.6, 30.3, 31.6)
n <- length(earbuds)
se <- sd(earbuds) / sqrt(n)
t_cut <- qt(0.975, df = n - 1)
c(se = se, t_cut = t_cut, half_width = t_cut * se)
#>        se      t_cut half_width
#>  0.925814   2.093024   1.937751
mean(earbuds) + c(-1, 1) * t_cut * se
#> [1] 30.21225 34.08775
```

Here `se` is `0.93` hours, `t_cut` is `2.09`, and their product (`half_width`) is `1.94`. Using `c(-1, 1)` subtracts and adds `1.94`, matching `30.21 to 34.09`.

=== step === concept
## Trap 2: The Sealed-Envelope Illusion

With **Trap 1** settled, test **Trap 2**: once `30.21 to 34.09` is printed, is there a 95% chance the true batch mean sits inside it?

Imagine a colleague seals the true batch mean inside an envelope, say `32.0` hours. Both that truth and your printed interval are fixed.

Below, `&&` checks one single pair of conditions, while `&` checks a whole vector element by element. Compare two finished intervals against `32.0`:

```r
# Check two finished intervals against one fixed true mean of 32.0 hours
true_mean <- 32.0
ci_one <- c(30.21, 34.09)
ci_two <- c(28.11, 31.44)
ci_one[1] <= true_mean && true_mean <= ci_one[2]
#> [1] TRUE
ci_two[1] <= true_mean && true_mean <= ci_two[2]
#> [1] FALSE
```

The first returns `TRUE` (100% inside), and the second returns `FALSE` (0% inside). In a **frequentist confidence interval**, probability belonged to the sampling recipe before the draw, never one finished interval.

=== step === quiz
## Check the Single-Interval Question

A lab tests `20` earbuds and prints a 95% confidence interval of `30.21 to 34.09 hours` for the true batch average.

Once those endpoints are printed, what is true about the fixed batch mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Both the true batch mean and the printed endpoints are fixed, so the truth is either inside (100%) or outside (0%), even though we do not know which.", "no":"Remember the sealed envelope: once both the true mean and the printed endpoints are fixed, no coin is being flipped anymore."}
- There is a 95% probability the true batch mean lies between 30.21 and 34.09.
- The true batch mean is either inside (100%) or outside (0%), and we do not know which. ::ok Exactly right. Both the true batch mean and the printed endpoints are fixed, so the truth is either inside (100%) or outside (0%), even though we do not know which.
- There is a 5% probability the true batch mean sits at exactly 32.15.
::hint Ask yourself whether the true batch mean moves after you finish computing the interval.
::hint Think of checking a fixed value against two fixed endpoints with <=.

=== step === concept
## Twenty Samples, One Fixed Truth

If one printed interval is hit or miss, what does 95% promise? It promises the **coverage rate**: how often intervals from this recipe trap the fixed true mean.

Suppose the factory averages `32.0` hours (`sd = 4.0`). Each row below draws `20` fresh earbuds and builds a new 95% t interval.

<img src="www/lesson-diagrams/What-a-Confidence-Interval-Promises/repeated-intervals.svg" alt="Twenty simulated 95 percent t confidence intervals for batch mean earbud battery life around the fixed true mean of 32.0 hours, with 19 emerald intervals crossing 32.0 and sample 7 in amber missing it" class="lesson-diagram">

The dashed `32.0` line stays fixed while the intervals shift left and right. Here **19 of 20** (`95%`) cross `32.0`, and **Sample #7** (`28.11 to 31.44`, amber) misses.

=== step === quiz
## Lock In the Exact Promise

Sort the three distinct roles - repeated intervals, fixed true mean, and individual earbuds - to complete this sentence.

::fill-blank {"gate":true, "prompt":"A 95% confidence interval promises that about 95% of repeated ___ capture the fixed true ___, not that 95% of individual ___ land inside one interval.", "blanks":["intervals","mean","earbuds"], "bank":["intervals","mean","earbuds","errors","cutoffs","tails"], "ok":"Spot on. Long-run coverage counts how often repeated intervals trap the fixed true mean, never the spread of individual earbuds.", "no":"Sort the three roles carefully: which object is drawn over and over, which single target stays fixed, and which raw items scatter widely?"}
::hint Slot 1 is the intervals computed across repeated samples.
::hint Slot 2 is the single fixed true batch average, and slot 3 is the individual battery tests.

=== step === widget
## Bigger Samples Shrink the Width

Coverage stays near 95% at any sample size. What shrinks as `n` grows is the **half-width** (`qt(0.975, df = n - 1) * 4.14 / sqrt(n)`) around the earbud mean.

These five bars use our earbud spread (`sd = 4.14` hours); our `n = 20` report sits at `1.94`. Toggle **line** for true `n` spacing, then press **Run**.

::widget chart-plotter {"data":[{"x":10,"y":2.96},{"x":20,"y":1.94},{"x":40,"y":1.32},{"x":80,"y":0.92},{"x":160,"y":0.65}],"geoms":["bar","line"],"x":"n","y":"half_width","code":{"bar":"ggplot(df, aes(factor(n), half_width)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Sample size (n)\", y = \"95% CI half-width (hours)\")","line":"ggplot(df, aes(n, half_width)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Sample size (n)\", y = \"95% CI half-width (hours)\")"}}

Quadrupling `n` from `40` to `160` roughly halves the half-width (`1.32` to `0.65` hours). Larger samples buy narrower intervals, while the 95% capture promise stays unchanged.

=== step === concept
## Checking 95% Coverage Across 1,000 Samples

In our earlier 19-of-20 picture, 20 repeated samples still jump around by pure luck. Repeat that 20-earbud test **1,000 times** against `true_mean <- 32` to watch the long-run capture rate settle:

- `rnorm(20, mean = true_mean, sd = 4)` draws 20 bell-shaped lifetimes averaging `32` hours (`sd = 4`).
- `replicate(1000, { ... })` runs that block 1,000 times and collects `TRUE` or `FALSE`.
- `mean(hits)` treats `TRUE` as `1` and `FALSE` as `0`, giving the hit fraction.

```r
# Simulate 1,000 earbud samples of size 20 and measure 95% t-interval coverage
set.seed(42)
true_mean <- 32
hits <- replicate(1000, {
  sample_hrs <- rnorm(20, mean = true_mean, sd = 4)
  ci_s <- t.test(sample_hrs)$conf.int
  ci_s[1] <= true_mean && true_mean <= ci_s[2]
})
sum(hits)
#> [1] 951
mean(hits)
#> [1] 0.951
```

Here `set.seed(42)` only locks the random draw for reproducibility. Out of 1,000 samples, `951` intervals captured `32.0` (`95.1%`) and `49` missed. That is the entire 95% promise.

=== step === quiz
## Estimate the Misses Out of 200

Apply that same **95% recipe** to **200 fresh samples** from a bell-shaped batch. Slide to estimate how many intervals miss the truth:

::slider-guess {"gate":true, "min":0, "max":50, "step":1, "start":25, "answer":10, "tol":2, "label":"Expected misses out of 200 intervals:", "unit":" misses", "ok":"Right on target. Five percent of 200 is 10 misses, so roughly 190 intervals capture the true mean and 10 miss.", "no":"If 95% of intervals capture the truth, then 5% miss. Compute 5% of 200."}
::hint A 95% capture rate leaves a 5% miss rate.
::hint Multiply 0.05 by 200.

=== step === concept
## Writing a Clear Interval Sentence

When reporting `30.21 to 34.09 hours` to a teammate, match your wording to what the recipe actually promises:

| Avoid saying | Say instead |
|---|---|
| Trap 1: "95% of earbuds last 30.21 to 34.09 hours." | "Our 95% CI for the batch mean is 30.21 to 34.09 hours." |
| Trap 2: "There is a 95% chance the true mean is in 30.21 to 34.09." | "This 95% recipe captures the true mean in about 95% of repeated samples." |

Clear wording separates product spread from mean uncertainty and ties **95%** strictly to repeated sampling.

=== step === quiz
## Spot Every True Reading

A team tests `20` earbuds and obtains a 95% confidence interval of `30.21 to 34.09 hours` for the batch mean. Select every accurate reading.

::multi-select {"correct":[2,4], "gate":true, "ok":"Well done. You spotted both classic traps and kept the 95% claim anchored to the repeated-sampling recipe.", "no":"Watch for both traps: a mean interval does not hold 95% of individual earbuds (Trap 1), and one finished interval does not carry a 95% probability (Trap 2)."}
- About 95% of individual earbuds in the batch last between 30.21 and 34.09 hours.
- This single interval either contains the true batch mean or misses it, and we cannot tell which.
- There is a 95% probability that the true batch mean sits between 30.21 and 34.09.
- Repeating this 20-earbud recipe across many fresh samples produces intervals that trap the true mean about 95% of the time.
::hint One option states Trap 1 (individual earbuds), and another states Trap 2 (a 95% chance on one finished interval).
::hint Look for the two statements that treat the truth as fixed and tie 95% to repeated samples.

=== step === tryit
## Your Turn: Compute and Check a Batch Interval

A second lab line tests **12** earbuds (`batch_b`, in hours). Your target benchmark is `31.0` hours.

Save the 95% confidence interval vector in `ci_b` using `t.test()` and `$conf.int`. On the next line, check whether `31.0` sits between `ci_b[1]` and `ci_b[2]`.

```r
# Compute the 95% confidence interval for batch_b and test if 31.0 is inside
batch_b <- c(28.4, 31.2, 33.8, 27.9, 30.5, 34.1, 29.3, 32.0, 26.8, 35.4, 30.1, 31.7)

```

::check {"regex":"^(?:[^\\n]*\\n){0,12}?(?:(?:[^#\\n]*;)?[ \\t]*(?:(?:ci_b[ \\t]*(?:<-|=)[ \\t]*t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)](?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)](?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.]))|([A-Za-z_.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:ci_b[ \\t]*(?:<-|=)[ \\t]*\\1(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|\\1(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.]))|t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)][ \\t]*->[ \\t]*([A-Za-z_.][\\w.]*)[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:ci_b[ \\t]*(?:<-|=)[ \\t]*\\2(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|\\2(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.])))[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,8}?(?:[^#\\n]*;)?[ \\t]*(?:(?:(?:[A-Za-z_.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)|(?:print|cat)[(][ \\t]*)?(?:[(][ \\t]*)?(?:(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*31(?:[.]0+)?(?![0-9.])|31(?:[.]0+)?(?![0-9.])[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:31(?:[.]0+)?(?![0-9.])[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*31(?:[.]0+)?(?![0-9.]))(?:[ \\t]*[)])?|(?:[(][ \\t]*)?(?:31(?:[.]0+)?(?![0-9.])[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*31(?:[.]0+)?(?![0-9.]))(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*31(?:[.]0+)?(?![0-9.])|31(?:[.]0+)?(?![0-9.])[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?)(?:[ \\t]*[)])?[ \\t]*(?:,[^)\\n]*[)]|[)])?[ \\t]*(?:->[ \\t]*[A-Za-z_.][\\w.]*)?[ \\t]*(?=[;#\\r\\n]|$)|([A-Za-z_.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*31(?:[.]0+)?(?![0-9.])[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:(?:[A-Za-z_.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)|(?:print|cat)[(][ \\t]*)?(?:[(][ \\t]*)?(?:(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*\\b\\3\\b|\\b\\3\\b[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:\\b\\3\\b[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*\\b\\3\\b)(?:[ \\t]*[)])?|(?:[(][ \\t]*)?(?:\\b\\3\\b[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*\\b\\3\\b)(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*\\b\\3\\b|\\b\\3\\b[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?)(?:[ \\t]*[)])?[ \\t]*(?:,[^)\\n]*[)]|[)])?[ \\t]*(?:->[ \\t]*[A-Za-z_.][\\w.]*)?[ \\t]*(?=[;#\\r\\n]|$))|(?:[^#\\n]*;)?[ \\t]*([A-Za-z_.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*31(?:[.]0+)?(?![0-9.])[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:(?:ci_b[ \\t]*(?:<-|=)[ \\t]*t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)](?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)](?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.]))|([A-Za-z_.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:ci_b[ \\t]*(?:<-|=)[ \\t]*\\5(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|\\5(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.]))|t[.]test[(](?=(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$)))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:c|co|con|conf[.]?|conf[.]l(?:e|ev|eve|evel)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!0?[.]950*[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*\\b(?:a|al|alt(?:e|er|ern|erna|ernat|ernati|ernativ|ernative)?)[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:c[(][ \\t\\r\\n]*)?[\\\"\\x27](?:l|g))(?!(?:[^)#]|#[^\\n]*\\n)*\\by[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!NULL(?![\\w.])))(?!(?:[^)#]|#[^\\n]*\\n)*\\bx[ \\t\\r\\n]*=[ \\t\\r\\n]*(?![ \\t\\r\\n])(?!batch_b(?![\\w.])[ \\t\\r\\n]*[,)#]))(?!(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?![ \\t\\r\\n#])(?!(?:[A-Za-z_.][\\w.]*[ \\t\\r\\n]*=|batch_b(?![\\w.])[ \\t\\r\\n]*(?:[,)#]|$))))(?!(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*,(?:[ \\t\\r\\n]|#[^\\n]*\\n)*(?:x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?batch_b(?![\\w.]))(?:[^)#]|#[^\\n]*\\n)*\\bbatch_b(?![\\w.])(?:[^)#]|#[^\\n]*\\n)*[)][ \\t]*->[ \\t]*([A-Za-z_.][\\w.]*)[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,6}?(?:[^#\\n]*;)?[ \\t]*(?:ci_b[ \\t]*(?:<-|=)[ \\t]*\\6(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])|\\6(?:[$]conf[.]int|\\x5b\\x5b[ \\t]*(?:\"conf[.]int\"|\\x27conf[.]int\\x27)[ \\t]*\\x5d\\x5d)(?![\\w.])[ \\t]*->[ \\t]*ci_b(?![\\w.])))[ \\t]*(?:;|(?:#[^\\n]*)?\\r?\\n)(?:[^\\n]*\\n){0,8}?(?:[^#\\n]*;)?[ \\t]*(?:(?:[A-Za-z_.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)|(?:print|cat)[(][ \\t]*)?(?:[(][ \\t]*)?(?:(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*\\b\\4\\b|\\b\\4\\b[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:\\b\\4\\b[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*\\b\\4\\b)(?:[ \\t]*[)])?|(?:[(][ \\t]*)?(?:\\b\\4\\b[ \\t]*<=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d|ci_b[ \\t]*\\x5b[ \\t]*2[ \\t]*\\x5d[ \\t]*>=?[ \\t]*\\b\\4\\b)(?:[ \\t]*[)])?[ \\t]*&&?[ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)?(?:[(][ \\t]*)?(?:ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d[ \\t]*<=?[ \\t]*\\b\\4\\b|\\b\\4\\b[ \\t]*>=?[ \\t]*ci_b[ \\t]*\\x5b[ \\t]*1[ \\t]*\\x5d)(?:[ \\t]*[)])?)(?:[ \\t]*[)])?[ \\t]*(?:,[^)\\n]*[)]|[)])?[ \\t]*(?:->[ \\t]*[A-Za-z_.][\\w.]*)?[ \\t]*(?=[;#\\r\\n]|$))","gate":true,"ok":"Nice work! ci_b is [29.26, 32.61], and the check returns TRUE. In real life we never see the true batch mean, so we rely on the recipe capturing it about 95% of the time.","no":"Assign the 95% $conf.int of batch_b to ci_b, then join two comparisons with && (or &) to check that 31.0 sits between ci_b[1] and ci_b[2]."}
::hint Call t.test() on batch_b, pull out the $conf.int element, and assign it to ci_b.
::hint Write two comparisons joined by && (or &) to test that 31.0 is at least ci_b[1] and at most ci_b[2].
::solution
```r
# Compute the 95% confidence interval for batch_b and test if 31.0 is inside
batch_b <- c(28.4, 31.2, 33.8, 27.9, 30.5, 34.1, 29.3, 32.0, 26.8, 35.4, 30.1, 31.7)
ci_b <- t.test(batch_b)$conf.int
ci_b[1] <= 31.0 && 31.0 <= ci_b[2]
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [OpenIntro Statistics](https://www.openintro.org/book/os/) - Foundations of inference and confidence intervals for a mean.
- [R Documentation: t.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html) - Computing Student t confidence intervals in base R.
- [R Documentation: Student t Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html) - Critical values via `qt()` and degrees of freedom.
- [NIST/SEMATECH e-Handbook: Confidence Limits for the Mean](https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm) - Worked definition of frequentist confidence limits.

=== step === complete
## You Know What 95% Promises

You can now build a 95% t confidence interval in R with both `mean +/- t * SE` and `t.test()`.

You can separate that narrow batch-mean interval from the wide spread of individual earbuds (Trap 1).

Best of all, you can avoid the sealed-envelope illusion (Trap 2): **95%** describes the recipe's long-run capture rate across repeated samples, not a probability for one finished interval. Next, turn that same repeated-sampling lens onto p-values.
