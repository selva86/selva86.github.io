---
title: "Probability and Estimation Lesson 8: Bootstrap Confidence Intervals"
post_type: "LESSON"
curriculum_id: "4.10.7"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "8"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: ""
course_prev: "Point-Estimates-and-the-Standard-Error.html"
catalog_blurb: "A 95% interval built by resampling alone, and what that 95% really means."
description: "Build a 95% percentile bootstrap confidence interval for a median in R, explain what 95% coverage promises, and spot when resampling fails."
keywords: "bootstrap confidence interval R, percentile bootstrap, sample with replacement, replicate, coverage, median confidence interval"
---

=== step === cover
## Bootstrap Confidence Intervals

<img src="www/lesson-scenes/Confidence-Intervals-by-Bootstrap.svg" alt="Flat vector illustration of a bicycle wheel, a stopwatch, hanging kraft repair tags, and an emerald-handled wrench" class="lesson-scene-img">

A neighborhood bike shop tracks how long each quick repair takes. Most finish fast, while a rusted bolt or snapped chain occasionally drags one past an hour.

Because rare slow jobs distort the average, you want the typical wait (the **median**) rather than the mean.

You only have one week of 20 repair tickets. How wide a range should you report around that single median?

=== step === concept
## No Easy Formula for the Median

Look at four repair tickets in minutes: `18, 22, 24, 65`. One jammed bolt pulls the mean to `32.25`, while the median stays at `23`.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/median-vs-mean.svg" alt="Number line of four bike-shop repair tickets at 18, 22, 24, and 65 minutes showing median 23 minutes versus mean 32.25 minutes pulled right by the 65-minute outlier" class="lesson-diagram">

- For a sample **mean**, you already know a tidy standard error: `sd(x) / sqrt(n)`.
- For a sample **median**, there is no simple plug-in formula like that, and you only got **one** sample.

What if you could mimic collecting many fresh 20-ticket samples using only the 20 tickets on your desk?

=== step === quiz
## Imagine Reusing Your 20 Tickets

Suppose you want to draw a fake fresh batch of 20 tickets from your 20 observed tickets. What happens if you pick each ticket **without** putting it back?

::quiz {"correct":2, "gate":true, "retry":true}
- You get different medians each time, revealing uncertainty. ::no Without replacement, every single ticket ends up in the batch once.
- You just reorder the exact same 20 tickets, so the median never changes. ::ok Putting tickets in a new order changes nothing about the middle value.
- Half the tickets disappear on every draw. ::no Drawing all 20 without replacement leaves zero tickets behind.
::hint Think about the exact set of numbers you hold after picking 20 items from 20 without putting any back.

=== step === widget
## Resample With Replacement

To create fresh variation, treat your sample as a stand-in for the whole shop. A **bootstrap sample** draws `n` tickets **with replacement**: pick one, record it, put it back, and repeat `n` times.

::widget bootstrap-sample {"n":10,"seed":3,"tail":"Each draw keeps duplicates and leaves some original tickets out."}

This simulator draws from `10` sample tickets (shown as rows). Gray **`OOB`** ("out-of-bag") tiles mark skipped tickets: roughly `35%` drop out on average at `n = 10` (`37%` for large `n`), and this starting draw leaves out `4` of `10` (`40%`).

Click **Draw again** five times and watch how the blue duplicate counts (`x2`, `x3`) and gray `OOB` count shift on every draw.

=== step === concept
## Repeat 1,000 Times

One resample gives one bootstrap median. Repeat that draw 1,000 times to build a sampling distribution and a **95% percentile bootstrap confidence interval (CI)** straight from your data.

This diagram previews the `20`-ticket bike-shop numbers (`25.5`, `21.5`, and `35.0` minutes) you will compute in R on the next step.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/bootstrap-pipeline.svg" alt="Three-step percentile bootstrap diagram on 20 bike-shop repair tickets showing 1,000 resampled medians with 2.5% cutoff at 21.5 minutes, observed median 25.5 minutes, and 97.5% cutoff at 35.0 minutes" class="lesson-diagram">

To find the interval, cut off the lowest `2.5%` and highest `2.5%` of those 1,000 medians. The middle `95%` spans from the `2.5%` quantile to the `97.5%` quantile.

=== step === concept
## Building the Interval in R

Let us run those three steps on `20` bike-shop repair tickets (in minutes). Here `set.seed(42)` locks the random draws so everyone sees the same numbers.

Then `replicate()` repeats our resample-and-median draw `1,000` times, and `quantile()` reads the two cutoffs.

```r
# Compute a 95% percentile bootstrap CI for the median repair time
tickets <- c(14, 17, 18, 19, 20, 21, 22, 23, 24, 25,
             26, 28, 30, 32, 35, 40, 46, 54, 65, 78)
set.seed(42)
boot_meds <- replicate(1000, median(sample(tickets, length(tickets), replace = TRUE)))
median(tickets)
#> [1] 25.5
quantile(boot_meds, c(0.025, 0.975))
#>  2.5% 97.5%
#>  21.5  35.0
```

Our observed median is `25.5` minutes, and the 95% percentile bootstrap interval runs from `21.5` to `35.0` minutes.

Notice the asymmetry: `4.0` minutes below `25.5` and `9.5` minutes above. Resampling captures the right skew of repair times automatically.

=== step === quiz
## Put the Bootstrap Steps in Order

Arrange the four steps of building a 95% percentile bootstrap interval for a sample median.

::reorder {"gate":true, "prompt":"Drag the steps from first to last.", "ok":"Right! Collect all 1,000 resampled medians first, then read off the 2.5% and 97.5% quantiles.", "no":"Check the order: resampling and computing the median must happen repeatedly before taking quantiles."}
- Compute the median of your original sample of size n.
- Draw n values from the original sample with replacement and compute their median.
- Repeat that resample-and-median draw 1,000 times.
- Take the 2.5% and 97.5% quantiles of the 1,000 bootstrap medians.
::hint Quantiles only make sense once you have the full vector of 1,000 bootstrap medians.

=== step === tryit
## Build a 95% Interval for Delivery Delays

A local courier logs 16 drop-off delays (in minutes). Replace the last line so you build a **95% percentile bootstrap confidence interval** for the **median** delay using `replicate()`, `sample()` with `replace = TRUE`, and `quantile()`.

Keep `set.seed(7)` (it locks repeatable random draws) and run `1000` resamples so your interval matches the check.

```r
# 16 courier drop-off delays in minutes
delays <- c(11, 12, 14, 15, 16, 17, 18, 19, 21, 22, 24, 28, 34, 41, 52, 68)
set.seed(7)

# Replace the line below with a 1,000-resample percentile bootstrap CI for the median
median(delays)
```

::check {"regex":"(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(]\\s*(?:n\\s*=\\s*)?(?:[1-9][0-9]{3,}|[1-9][eE]\\+?0*[3-9]|[a-zA-Z.][\\w.]*)\\s*,\\s*(?:expr\\s*=\\s*)?(?:#[^\\n]*\\n\\s*)*(?:(?:stats::)?median\\s*[(]|\\{(?:[^#}]|#[^\\n]*\\n)*?\\b(?:stats::)?median\\s*[(]|\\bsample\\s*[(](?:[^#();]|[(][^()#;]*[)]|#[^\\n]*\\n)*[)]\\s*\\|>\\s*(?:stats::)?median\\s*[(]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bsample\\s*[(](?:(?:[^#();]|[(][^()#;]*[)]|#[^\\n]*\\n)*\\bdelays\\b(?:[^#();]|[(][^()#;]*[)]|#[^\\n]*\\n)*\\breplace\\s*=\\s*(?:TRUE|T)\\b|(?:[^#();]|[(][^()#;]*[)]|#[^\\n]*\\n)*\\breplace\\s*=\\s*(?:TRUE|T)\\b(?:[^#();]|[(][^()#;]*[)]|#[^\\n]*\\n)*\\bdelays\\b))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bquantile\\s*[(](?:[^#;]|#[^\\n]*\\n)*?(?<![0-9.])0?\\.025(?![0-9]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bquantile\\s*[(](?:[^#;]|#[^\\n]*\\n)*?(?<![0-9.])0?\\.975(?![0-9]))", "gate":true, "ok":"Nice work! You resampled delays with replacement 1,000 times and took the 2.5% and 97.5% quantiles (16 to 28 minutes).", "no":"Use replicate(1000, ...) around median(sample(delays, length(delays), replace = TRUE)), then pass the result to quantile(..., c(0.025, 0.975))."}
::hint Inside replicate(1000, ...), call median() on sample(delays, length(delays), replace = TRUE).
::hint Save the 1,000 medians to a vector, then call quantile(vector, c(0.025, 0.975)).
::solution
```r
# 16 courier drop-off delays in minutes
delays <- c(11, 12, 14, 15, 16, 17, 18, 19, 21, 22, 24, 28, 34, 41, 52, 68)
set.seed(7)

boot_delays <- replicate(1000, median(sample(delays, length(delays), replace = TRUE)))
quantile(boot_delays, c(0.025, 0.975))
```

=== step === concept
## What 95% Confidence Really Promises

Now step back from those courier delays to the bike shop's `20`-ticket median interval `[21.5, 35.0]`. Does that mean a `95%` chance the true median jumped inside those numbers?

**No.** The fixed true value (**parameter**) never moves, so one finished interval either contains it or misses it.

It also does **not** mean `95%` of individual repair tickets fall inside `[21.5, 35.0]`.

Instead, **95% confidence** promises long-run **coverage**: repeat the procedure on many fresh samples, and roughly `95%` of intervals catch that fixed true median.

<img src="www/lesson-diagrams/Confidence-Intervals-by-Bootstrap/bootstrap-coverage.svg" alt="Coverage diagram showing 20 fresh 20-ticket samples from a skewed bike-shop population with true median 25.5 minutes, where 19 of 20 (95%) percentile bootstrap intervals hit the fixed vertical dashed line and sample 12 misses it at 27.5 to 37.0 minutes" class="lesson-diagram">

Suppose the shop's true population median happens to be `25.5` minutes, and we draw `20` fresh `20`-ticket samples from that shop. The dashed line stays fixed at `25.5` while each interval jumps: `19 of 20` (`95%`) hit it, and `#12` misses (`[27.5, 37.0]`).

=== step === quiz
## Check the Meaning of 95% Confidence

Which statements accurately describe a 95% bootstrap confidence interval? Select all that apply.

::multi-select {"correct":[1,4], "gate":true, "ok":"Spot on! Coverage belongs to the repeated procedure, not to a single finished interval or individual data points.", "no":"Remember: the true parameter is fixed, and the interval targets that parameter rather than 95% of raw tickets."}
- Across many fresh samples, about 95% of intervals built this way contain the fixed true parameter.
- There is a 95% chance the true parameter moved inside your one computed interval.
- About 95% of individual bike-shop repair tickets fall inside the interval.
- Once one interval is computed, it either contains the true parameter or misses it.
::hint The fixed truth does not move after you collect a sample.
::hint Think about whether the 95% applies to repeated intervals or to individual tickets.

=== step === concept
## Two Cases Where Percentile Bootstrap Fails

Resampling only works when your sample reflects the population and the statistic is not pinned at an extreme edge. Two common traps break that promise:

- **Tiny skewed samples:** Five skewed tickets rarely catch the long right tail. Even for a sample **mean**, simulations of skewed distributions show that at `n = 5` coverage can fall to roughly `78%` instead of `95%`.
- **Boundary statistics like `max()`:** Resampling can only pick values you already saw, so it can never exceed your sample maximum.

```r
# Demonstrate why percentile bootstrap fails for max()
tickets <- c(14, 17, 18, 19, 20, 21, 22, 23, 24, 25,
             26, 28, 30, 32, 35, 40, 46, 54, 65, 78)
set.seed(42)
boot_max <- replicate(1000, max(sample(tickets, length(tickets), replace = TRUE)))
quantile(boot_max, c(0.025, 0.975))
#>  2.5% 97.5%
#>    46    78
sum(boot_max > max(tickets))
#> [1] 0
sum(boot_max == max(tickets))
#> [1] 645
```

R turns `TRUE`/`FALSE` comparisons inside `sum()` into `1`/`0`, so those two calls count how many resamples beat or equal `78`.

The printed interval `[46, 78]` pins its upper end right at `78` minutes, leaving zero room above our longest observed ticket. Over `64%` (`645` of `1,000`) pile straight onto `78`, while `0` rise above it.

Fixing tiny-sample skewness needs corrected bootstrap methods taught in a later course.

=== step === quiz
## Put the Pieces Together

Fill in the three blanks to lock in the percentile bootstrap recipe and its limit.

::fill-blank {"gate":true, "prompt":"A 95% percentile bootstrap interval resamples with ___, keeps the middle 95% between the 2.5% and ___ quantiles, and fails for boundary statistics like ___.", "blanks":["replacement","97.5%","max()"], "bank":["replacement","97.5%","max()","95%","median()","averaging"], "ok":"Exactly right! You resample with replacement, take the 2.5% and 97.5% quantiles, and watch out for boundary statistics like max().", "no":"Check each slot: draw tickets back into the pool, trim 2.5% off the top of 100%, and recall which statistic gets stuck at the largest observed ticket."}
::hint Subtract 2.5% from 100% for the upper quantile cutoff.
::hint A statistic that cannot exceed your largest observed value fails when resampled.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Tim C. Hesterberg (2015), [What Teachers Should Know About the Bootstrap](https://arxiv.org/abs/1411.5279) (*The American Statistician*, 69(4), 371-386).
- OpenIntro, [Introduction to Modern Statistics (2e): Confidence intervals with bootstrapping](https://openintro-ims.netlify.app/foundations-bootstrapping.html).
- R Documentation, [sample(): Random Samples and Permutations](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html).
- R Documentation, [quantile(): Sample Quantiles](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html).

=== step === complete
## You Finished Probability and Estimation

You can now build a 95% percentile bootstrap confidence interval in R by resampling with replacement and taking the `2.5%` and `97.5%` quantiles, even without a standard-error formula.

You also know what 95% confidence promises across repeated fresh samples and when tiny skewed samples or boundary statistics like `max()` break the plain percentile recipe.
