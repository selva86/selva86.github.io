---
title: "Confidence Intervals and P-Values Lesson 3: Simulation-Based Inference"
description: "Shuffle group labels in R to build a null distribution and compute a two-sided simulation p-value for a difference in medians on skewed two-group data."
post_type: "LESSON"
curriculum_id: "4.30.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "3"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-P-Value-Is-and-Is-Not.html"
course_next: "Checking-That-Your-Intervals-Actually-Cover.html"
target_minutes: "6"
catalog_blurb: "Test differences between skewed groups by shuffling labels instead of relying on formulas."
keywords: "simulation-based inference, permutation test, randomization test, sample, replicate, difference in medians, p-value, R"
---

=== step === cover
## Simulation-Based Inference
<img src="www/lesson-scenes/Inference-by-Simulation-Instead-of-Formula.svg" alt="Flat editorial illustration of a bike courier bag, bicycle wheel, stopwatch, and two dispatch tags" class="lesson-scene-img">

A local bike-courier service wants to know whether switching weekday lunch orders from **nearest** dispatch (send the closest rider right away) to **zone** dispatch (hold briefly to group nearby drops) speeds up a typical delivery.

Many orders arrive in 15 to 25 minutes, yet traffic jams and elevator waits stretch rare trips toward or past an hour. Those long tails create two practical headaches:

- The mean gets dragged upward by rare delays, so the operations lead wants to compare the **median** delivery time of each rule.
- With only 24 logged orders and no simple textbook formula for a difference in medians, how do you tell a real speedup from pure luck?

By the end, you will explain why shuffling group labels simulates a world with no real difference. You will also run a label-shuffling test (a permutation test) in R for skewed, long-tailed data to check whether a speedup or slowdown could be pure luck.

=== step === widget
## Meet the 24 skewed deliveries

Before running any test, explore the raw lunch log (12 `nearest`, 12 `zone`), or press Run to draw the chart in R:

- `boxplot`: compare the two middle lines.
- `point`: spot how much the two groups overlap.
- `histogram`: see all 24 deliveries pooled into one long right tail.

::widget chart-plotter {"geoms":["boxplot","point","histogram"],"x":"rule","y":"minutes","data":[{"x":"nearest","y":15},{"x":"nearest","y":17},{"x":"nearest","y":20},{"x":"nearest","y":22},{"x":"nearest","y":24},{"x":"nearest","y":26},{"x":"nearest","y":27},{"x":"nearest","y":30},{"x":"nearest","y":34},{"x":"nearest","y":39},{"x":"nearest","y":47},{"x":"nearest","y":63},{"x":"zone","y":11},{"x":"zone","y":13},{"x":"zone","y":14},{"x":"zone","y":16},{"x":"zone","y":18},{"x":"zone","y":19},{"x":"zone","y":21},{"x":"zone","y":22},{"x":"zone","y":25},{"x":"zone","y":31},{"x":"zone","y":42},{"x":"zone","y":55}],"code":{"boxplot":"ggplot(df, aes(rule, minutes)) +\n  geom_boxplot()","point":"ggplot(df, aes(rule, minutes)) +\n  geom_point()","histogram":"ggplot(df, aes(minutes)) +\n  geom_histogram(bins = 8)"}}

Both rules share a similar right-skewed tail reaching 55 and 63 minutes. On the `boxplot` view, `zone` looks faster at the middle (20 versus 26.5 minutes), while `point` shows plenty of overlap between the two sets of orders.

=== step === concept
## Why compare medians, not means?

To feel what a single delayed trip does to the mean, look at a smaller 6-order example: three `nearest` deliveries and three `zone` deliveries. Run this block to compare each group's median and mean.

```r
# Compare group medians and means on a 6-order mini-batch
mini_min <- c(16, 23, 49, 14, 19, 21)
mini_rule <- c("nearest", "nearest", "nearest", "zone", "zone", "zone")
nearest_vals <- mini_min[mini_rule == "nearest"]
zone_vals <- mini_min[mini_rule == "zone"]

c(nearest_med = median(nearest_vals), nearest_mean = round(mean(nearest_vals), 2))
#>  nearest_med nearest_mean 
#>        23.00        29.33
c(zone_med = median(zone_vals), zone_mean = round(mean(zone_vals), 2))
#>  zone_med zone_mean 
#>        19        18
median(zone_vals) - median(nearest_vals)
#> [1] -4
```

One 49-minute elevator wait pulls the `nearest` mean up to 29.33 minutes, more than 6 minutes above its median of 23. Meanwhile `zone` has median 19 and mean 18 with no extreme delay.

Comparing medians gives an observed mini-batch gap of `-4` minutes (`zone` 4 minutes faster than `nearest`).

=== step === quiz
## Predict one shuffled gap

Suppose the dispatch rule made zero real difference, so we peel off the labels and randomly deal `zone` onto orders `23`, `14`, and `21`, and `nearest` onto `16`, `49`, and `19`. What gap (`zone` minus `nearest`) does this R line return?

::predict {"correct":3, "gate":true, "code":"median(c(23, 14, 21)) - median(c(16, 49, 19))", "ok":"Sorted, c(14, 21, 23) has median 21 and c(16, 19, 49) has median 19, so 21 - 19 = 2.", "no":"Sort each group of three minutes from lowest to highest first, pick the middle number in each, then subtract nearest from zone."}
- -4
- 0
- 2
- 6
::hint Sort the first vector to c(14, 21, 23) and the second to c(16, 19, 49) before taking each median.
::hint Subtract the middle number of the second vector from the middle number of the first.

=== step === concept
## The core trick: shuffle the labels

That one swap just flipped our gap from `-4` minutes to `+2` minutes with the exact same six delivery times. Picture the mechanism before repeating this in R.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/label-shuffle.svg" alt="Diagram showing six fixed courier delivery times before and after shuffling their nearest and zone group labels without replacement" class="lesson-diagram">

Under the **null hypothesis** of no group difference, each order would take just as long under either dispatch rule. That means the labels are empty name tags carrying no signal.

Shuffling those tags **without replacement** deals every existing tag once without duplicating or dropping one. That creates a synthetic "no real difference" outcome while keeping all 6 times and both group sizes (3 `nearest`, 3 `zone`) fixed.

Repeating that shuffle many times to judge the observed gap is a **permutation test** (also called a randomization test).

=== step === quiz
## Check why we shuffle without replacement

In a permutation test comparing two dispatch rules, why do we shuffle the existing group labels **without replacement** instead of picking random values or dropping the slowest orders?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right: redealing the existing tags breaks any link to the dispatch rule while keeping all observed times and both group sizes untouched.", "no":"Focus on what happens when you peel the name tags off the real orders and redeal the exact same pile of tags."}
- It invents fresh delivery times that never appeared in the dispatch log.
- It keeps every observed time and both group sizes fixed while breaking any link between label and time.
- It deletes the slowest order so the remaining gap looks smaller.
- It forces every random shuffle to land on a median difference of exactly zero.
::hint Think about which two things stay locked when you only rearrange the name tags on the same 6 orders.

=== step === concept
## One shuffle in R

Now move from the 6-order example to the full 24-order weekday lunch log (12 `nearest` and 12 `zone`), where `rep("nearest", 12)` repeats `"nearest"` 12 times. Base R shuffles a vector without replacement using `sample()`, because `replace = FALSE` is already its default.

```r
# Compute the observed gap and one shuffled gap on all 24 orders
minutes <- c(15, 17, 20, 22, 24, 26, 27, 30, 34, 39, 47, 63,
             11, 13, 14, 16, 18, 19, 21, 22, 25, 31, 42, 55)
rule <- c(rep("nearest", 12), rep("zone", 12))

obs_diff <- median(minutes[rule == "zone"]) - median(minutes[rule == "nearest"])
obs_diff
#> [1] -6.5

set.seed(2026)
shuffled <- sample(rule)
table(shuffled)
#> shuffled
#> nearest    zone 
#>      12      12
median(minutes[shuffled == "zone"]) - median(minutes[shuffled == "nearest"])
#> [1] -3
```

Read the three printed outputs in order:

- `obs_diff` is the real 24-order gap of `-6.5` minutes (`zone` faster).
- `table(shuffled)` confirms we still have 12 `nearest` and 12 `zone` orders.
- This single shuffle still gave a `-3`-minute gap by chance alone.

Calling `set.seed(2026)` locks the random shuffle so anyone running the script gets the same numbers.

=== step === concept
## Repeat 5,000 times with replicate()

One shuffle only shows one possible luck-driven gap. To map out what "no real difference" typically produces, wrap the shuffle and median subtraction inside `replicate()` and run it 5,000 times.

```r
# Build a 5,000-shuffle null distribution for the difference in medians
minutes <- c(15, 17, 20, 22, 24, 26, 27, 30, 34, 39, 47, 63,
             11, 13, 14, 16, 18, 19, 21, 22, 25, 31, 42, 55)
rule <- c(rep("nearest", 12), rep("zone", 12))

set.seed(2026)
sim_diffs <- replicate(5000, {
  shuffled <- sample(rule)
  median(minutes[shuffled == "zone"]) - median(minutes[shuffled == "nearest"])
})
head(sim_diffs)
#> [1] -3.0  8.5  1.0  3.5 -9.0  4.0
c(mean = round(mean(sim_diffs), 3), min = min(sim_diffs), max = max(sim_diffs))
#>    mean     min     max 
#>  -0.106 -15.000  14.500
```

The curly braces `{ ... }` bundle those two lines together so R runs both on each repeat and stores the last line's subtraction in `sim_diffs`.

Each entry in `sim_diffs` is the median gap from one shuffled lunch log, because `sample(rule)` draws a fresh order on every repeat. `head(sim_diffs)` prints the first six gaps.

Together those 5,000 gaps form our **simulation null distribution**, centered right near zero (mean `-0.106`) and spanning `-15` to `14.5` minutes without a single textbook formula.

=== step === quiz
## Put the permutation test in order

Arrange these four actions from first to last to run a permutation test on two groups.

::reorder {"gate":true, "prompt":"Drag the cards into the correct execution order.", "ok":"That sequence gives a complete permutation test from raw data to p-value calculation.", "no":"Start with the real data before shuffling, build the collection of fake gaps next, and compare at the end."}
- Compute the observed gap between the two real groups.
- Shuffle the group labels without replacement across the fixed outcomes.
- Repeat the shuffle and gap calculation thousands of times to build the null distribution.
- Compare the observed gap against the simulated gaps to compute the p-value.
::hint Before any simulation starts, you need the single benchmark number from the actual dispatch log.

=== step === concept
## Two tails on the null histogram

Compare our real gap (`-6.5` minutes) against all 5,000 shuffled gaps. Because `zone` dispatch could either speed up or slow down deliveries, we check big gaps in either direction.

Checking both tails makes this a **two-sided** test:

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/permutation-null.svg" alt="Exact histogram of 5,000 shuffled median differences showing 483 draws at or below minus 6.5 and 417 draws at or above plus 6.5" class="lesson-diagram">

Across the 5,000 shuffles, `483` draws fall at or below `-6.5` and `417` fall at or above `+6.5`, totaling `900` out of `5,000` draws.

=== step === concept
## Count both tails in R

Now compute that 900-draw total in R using `abs()`, which drops the minus sign so `-6.5` and `+6.5` both read as `6.5`:

```r
# Count how many shuffled gaps land at or beyond -6.5 or +6.5
minutes <- c(15, 17, 20, 22, 24, 26, 27, 30, 34, 39, 47, 63,
             11, 13, 14, 16, 18, 19, 21, 22, 25, 31, 42, 55)
rule <- c(rep("nearest", 12), rep("zone", 12))
obs_diff <- median(minutes[rule == "zone"]) - median(minutes[rule == "nearest"])

set.seed(2026)
sim_diffs <- replicate(5000, {
  shuffled <- sample(rule)
  median(minutes[shuffled == "zone"]) - median(minutes[shuffled == "nearest"])
})
left_tail <- sum(sim_diffs <= obs_diff)
right_tail <- sum(sim_diffs >= -obs_diff) # -obs_diff flips -6.5 to +6.5
n_extreme <- sum(abs(sim_diffs) >= abs(obs_diff))
c(left = left_tail, right = right_tail, total = n_extreme)
#>  left right total 
#>   483   417   900
```

Each comparison returns `TRUE` or `FALSE`, and `sum()` counts each `TRUE` as `1`. Calling `abs(sim_diffs) >= abs(obs_diff)` combines both tails in one line.

Here `483` land at or below `-6.5` and `417` at or above `+6.5`, totaling `900` out of `5,000` shuffles.

=== step === concept
## Turn the tail count into a simulation p-value

You might expect to divide `900 / 5000`. Yet if zero shuffles ever beat your gap, `0 / 5000` would falsely claim zero chance.

Counting the real observed labeling as one extra arrangement fixes that. Because the real gap always equals its own cutoff, it counts as a hit too, so add 1 to both counts: zero shuffled hits give `1 / 5001`, and our 900 hits become `(900 + 1) / (5000 + 1)`.

```r
# Compute the two-sided simulation p-value with the + 1 rule
minutes <- c(15, 17, 20, 22, 24, 26, 27, 30, 34, 39, 47, 63,
             11, 13, 14, 16, 18, 19, 21, 22, 25, 31, 42, 55)
rule <- c(rep("nearest", 12), rep("zone", 12))
obs_diff <- median(minutes[rule == "zone"]) - median(minutes[rule == "nearest"])

set.seed(2026)
sim_diffs <- replicate(5000, {
  shuffled <- sample(rule)
  median(minutes[shuffled == "zone"]) - median(minutes[shuffled == "nearest"])
})
n_extreme <- sum(abs(sim_diffs) >= abs(obs_diff))
p_val <- (n_extreme + 1) / (length(sim_diffs) + 1)
round(p_val, 4)
#> [1] 0.1802
```

Here `length(sim_diffs)` returns `5000`, so `(900 + 1) / 5001` gives **p = 0.1802** (roughly 1 in 5 shuffles).

=== step === quiz
## Fill in the simulation toolkit

Complete the sentence with the three base R functions that power a two-sided permutation test.

::fill-blank {"gate":true, "prompt":"Shuffle the group labels without replacement using ___, repeat the statistic thousands of times with ___, and check both tails together with ___ so the p-value is two-sided.", "blanks":["sample()","replicate()","abs()"], "bank":["sample()","replicate()","abs()","median()","mean()","table()"], "ok":"Nice work: sample() breaks the label link, replicate() builds the null distribution, and abs() pools both extreme tails.", "no":"Match each slot to its job: one shuffles a vector, one repeats an expression many times, and one ignores plus/minus sign."}
::hint The third slot treats -6.5 and +6.5 as equally far from zero.

=== step === concept
## What p = 0.1802 tells us (and what it does not)
::prose-only interprets the p-value from the preceding null histogram

A simulation p-value of `0.1802` is **not** strong enough evidence to switch the whole courier fleet yet. It also does **not** prove the two rules have identical true medians.

Instead, it shows compatibility with chance: with only 24 noisy orders, a `6.5`-minute gap (either way) turns up about 1 in 5 times from pure noise. Log more deliveries before deciding.

=== step === concept
## Swap in any statistic you need
::prose-only explains how the same shuffle extends to any two-group statistic

Even when 24 orders cannot settle the median gap, you are not locked into medians: if the lead asks about slow-tail delays instead, you do not need a new test.

Suppose you switch to **90th percentiles** (the cutoff for the slowest 10% of trips).

Shuffling the tags still sends the rare 55- and 63-minute delays into `nearest` and `zone` equally often, keeping the null distribution centered near zero.

Because `sample(rule)` only breaks the link between labels and times, swapping `median(...)` inside `replicate()` makes the same **permutation test** work for any two-group summary.

=== step === quiz
## Transfer the idea to a new statistic

Next week, the courier lead asks to compare slow-tail delays using the difference in **90th percentiles** (the cutoff for the slowest 10% of trips) instead of medians, still on two groups of skewed delivery times. Which statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct: the same replicate() call works for any two-group statistic, and broken labels always center the null distribution near zero.", "no":"Check which choices use the shuffling idea honestly and which repeat a common myth about outliers or p-values."}
- You can keep the same replicate() call and only swap the statistic inside it.
- You must delete every delivery over 45 minutes before running sample().
- The simulated null distribution stays centered near zero because shuffled labels erase any real group difference.
- A p-value of 0.18 proves the two dispatch rules have identical true medians.
::hint Remember how sample() handles skewness: all original times remain in the pool.
::hint A large p-value means the observed gap is compatible with chance, not proof of zero difference.

=== step === tryit
## Try it: test the rainy-day dispatch log

Switch back from 90th percentiles to **medians** on a fresh rainy-day batch: 12 new deliveries (6 `nearest`, 6 `zone`). The median gap (`zone` minus `nearest`) looks huge at `-11.5` minutes, yet there are only 12 orders.

Replace the first `NULL` to run **2,000 label shuffles** with `sample()` and `replicate()`, computing the simulated difference in medians (`zone` minus `nearest`) on every draw. On the second line, calculate the two-sided simulation p-value using `abs()` and the `+ 1` formula.

```r
# Rainy-day dispatch log (6 nearest, 6 zone)
rain_min <- c(22, 25, 29, 34, 43, 61,
              15, 17, 19, 21, 28, 48)
rain_rule <- c(rep("nearest", 6), rep("zone", 6))
obs_rain <- median(rain_min[rain_rule == "zone"]) - median(rain_min[rain_rule == "nearest"])

# Run 2,000 shuffles and compute the two-sided p-value
set.seed(7)
sim_rain <- NULL # replace with your replicate() call
p_val <- NULL # replace with your two-sided p-value
p_val
```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*>)(?![\\s\\S]*\\n[ \\t]*>)(?!(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)(?:\\brain_min\\s*(?:(?:<<?-|=(?!=))(?!(?:\\s|#[^\\n]*\\n)*c[(]\\s*22(?:[.]0+)?L?\\s*,\\s*25(?:[.]0+)?L?\\s*,\\s*29(?:[.]0+)?L?\\s*,\\s*34(?:[.]0+)?L?\\s*,\\s*43(?:[.]0+)?L?\\s*,\\s*61(?:[.]0+)?L?\\s*,\\s*15(?:[.]0+)?L?\\s*,\\s*17(?:[.]0+)?L?\\s*,\\s*19(?:[.]0+)?L?\\s*,\\s*21(?:[.]0+)?L?\\s*,\\s*28(?:[.]0+)?L?\\s*,\\s*48(?:[.]0+)?L?\\s*[)](?![ \\t]*(?:[+*/^%[]|-(?!>))))|[[]\\s*[^\\]#]*\\]\\s*(?:<<?-|=(?!=)))|->\\s*rain_min(?![\\w.])|assign[(]\\s*[\"\\x27]rain_min[\"\\x27]|\\brain_rule\\s*(?:(?:<<?-|=(?!=))(?!(?:\\s|#[^\\n]*\\n)*c[(]\\s*rep[(]\\s*(?:x\\s*=\\s*)?[\"\\x27]nearest[\"\\x27]\\s*,\\s*(?:times\\s*=\\s*)?6(?:[.]0+)?L?[)]\\s*,\\s*rep[(]\\s*(?:x\\s*=\\s*)?[\"\\x27]zone[\"\\x27]\\s*,\\s*(?:times\\s*=\\s*)?6(?:[.]0+)?L?[)]\\s*[)](?![ \\t]*(?:[+*/^%[]|-(?!>))))|[[]\\s*[^\\]#]*\\]\\s*(?:<<?-|=(?!=)))|->\\s*rain_rule(?![\\w.])|assign[(]\\s*[\"\\x27]rain_rule[\"\\x27]|\\bobs_rain\\s*(?:(?:<<?-|=(?!=))(?!(?:\\s|#[^\\n]*\\n)*(?:median[(]\\s*rain_min\\s*[[]\\s*(?:rain_rule\\s*(?:==\\s*[\"\\x27]zone[\"\\x27]|!=\\s*[\"\\x27]nearest[\"\\x27])|(?:[\"\\x27]zone[\"\\x27]\\s*==|[\"\\x27]nearest[\"\\x27]\\s*!=)\\s*rain_rule)\\s*\\]\\s*[)]\\s*-(?:\\s|#[^\\n]*\\n)*median[(]\\s*rain_min\\s*[[]\\s*(?:rain_rule\\s*(?:==\\s*[\"\\x27]nearest[\"\\x27]|!=\\s*[\"\\x27]zone[\"\\x27])|(?:[\"\\x27]nearest[\"\\x27]\\s*==|[\"\\x27]zone[\"\\x27]\\s*!=)\\s*rain_rule)\\s*\\]\\s*[)]|median[(]\\s*rain_min\\s*[[]\\s*(?:rain_rule\\s*(?:==\\s*[\"\\x27]nearest[\"\\x27]|!=\\s*[\"\\x27]zone[\"\\x27])|(?:[\"\\x27]nearest[\"\\x27]\\s*==|[\"\\x27]zone[\"\\x27]\\s*!=)\\s*rain_rule)\\s*\\]\\s*[)]\\s*-(?:\\s|#[^\\n]*\\n)*median[(]\\s*rain_min\\s*[[]\\s*(?:rain_rule\\s*(?:==\\s*[\"\\x27]zone[\"\\x27]|!=\\s*[\"\\x27]nearest[\"\\x27])|(?:[\"\\x27]zone[\"\\x27]\\s*==|[\"\\x27]nearest[\"\\x27]\\s*!=)\\s*rain_rule)\\s*\\]\\s*[)])(?![ \\t]*[)]*[ \\t]*(?:[+*/^%]|-(?!>))))|[[]\\s*[^\\]#]*\\]\\s*(?:<<?-|=(?!=)))|->\\s*obs_rain(?![\\w.])|assign[(]\\s*[\"\\x27]obs_rain[\"\\x27]))(?=(?!(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)\\breplicate[(]\\s*(?:(?:n\\s*=\\s*)?(?!(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w]))[A-Za-z.][\\w.]*\\s*,|expr\\s*=\\s*(?:[{](?:[^#{}]|#[^\\n]*\\n)*[}]|[^#;\\n{},]+(?:,\\s*(?:size\\s*=|rep\\w*\\s*=|12\\b|length[(]|F\\b)[^#;\\n{},]*){0,2})\\s*,\\s*(?:n\\s*=\\s*)?(?!(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w]))[A-Za-z.][\\w.]*\\s*[)]))|(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)(?:(?<a>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])(?!(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)(?:\\b\\k<a>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<a>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<a>[\"\\x27]))(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)\\breplicate[(]\\s*(?:(?:n\\s*=\\s*)?\\k<a>(?![\\w.])\\s*,|expr\\s*=\\s*(?:[{](?:[^#{}]|#[^\\n]*\\n)*[}]|[^#;\\n{},]+(?:,\\s*(?:size\\s*=|rep\\w*\\s*=|12\\b|length[(]|F\\b)[^#;\\n{},]*){0,2})\\s*,\\s*(?:n\\s*=\\s*)?\\k<a>(?![\\w.])\\s*[)])|(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])\\s*->\\s*(?<b>[A-Za-z.][\\w.]*)(?![\\w.])(?!(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)(?:\\b\\k<b>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<b>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<b>[\"\\x27]))(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)\\breplicate[(]\\s*(?:(?:n\\s*=\\s*)?\\k<b>(?![\\w.])\\s*,|expr\\s*=\\s*(?:[{](?:[^#{}]|#[^\\n]*\\n)*[}]|[^#;\\n{},]+(?:,\\s*(?:size\\s*=|rep\\w*\\s*=|12\\b|length[(]|F\\b)[^#;\\n{},]*){0,2})\\s*,\\s*(?:n\\s*=\\s*)?\\k<b>(?![\\w.])\\s*[)])))(?:[\\s;]|[^\\s#;][^#;\\n]*(?:#[^\\n]*)?[;\\n]|#[^\\n]*\\n)*(?<z>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*(?=\\breplicate[(]\\s*(?:(?:n\\s*=\\s*)?(?:(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|[A-Za-z.][\\w.]*)\\s*,\\s*(?:expr\\s*=\\s*)?|expr\\s*=\\s*)(?:(?=[{](?:[ \\t]*|(?:[^#{}]|#[^\\n]*\\n)*(?:[;\\n]|#[^\\n]*\\n)[ \\t]*)(?:(?:return\\s*[(]\\s*|[(]\\s*)?(?:median[(][^#;{}\\n]*[)]\\s*-\\s*median[(][^#;{}\\n]*[)]|[A-Za-z.][\\w.]*[ \\t]*-(?!=|>)[ \\t]*[A-Za-z.][\\w.]*)(?![\\w.])(?:[ \\t]*->[ \\t]*(?<r>[A-Za-z.][\\w.]*)(?![\\w.])(?:[;\\n]|#[^\\n]*\\n)(?:[\\s;]|#[^\\n]*\\n)*(?:return\\s*[(]\\s*|[(]\\s*)?(?<![\\w.])\\k<r>(?![\\w.]))?|(?<f>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*(?:median[(][^#;{}\\n]*[)]\\s*-\\s*median[(][^#;{}\\n]*[)]|[A-Za-z.][\\w.]*[ \\t]*-(?!=|>)[ \\t]*[A-Za-z.][\\w.]*)(?![\\w.])(?:[;\\n]|#[^\\n]*\\n)(?:[\\s;]|#[^\\n]*\\n)*(?:return\\s*[(]\\s*|[(]\\s*)?(?<![\\w.])\\k<f>(?![\\w.]))(?:[ \\t]*[)])?(?:[\\s;]|#[^\\n]*\\n)*[}])[{](?=(?:[^#{}]|#[^\\n]*\\n)*[}])(?!(?:(?:[^#{}]|#[^\\n]*\\n))*(?:\\bmean[(]|\\bsample[(](?:[^#{}]|#[^\\n]*\\n)*\\bsample[(]|\\brain_rule\\s*(?:==|!=|%in%|->)|(?:==|!=|%in%|<-|\\b(?!x\\s*=)[A-Za-z.][\\w.]*\\s*=(?!=))\\s*\\brain_rule(?![\\w.])|[[]\\s*\\brain_rule(?![\\w.])|,\\s*\\brain_rule\\s*[),]|(?:==\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*==|!=\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*!=)(?:[^#{}]|#[^\\n]*\\n)*(?:==\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*==|!=\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*!=)|(?:==\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*==|!=\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*!=)(?:[^#{}]|#[^\\n]*\\n)*(?:==\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*==|!=\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*!=)|median[(]\\s*(?<C>[A-Za-z.][\\w.]*)(?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*\\k<C>(?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]|(?<![\\w.])(?<D>[A-Za-z.][\\w.]*)[ \\t]*-[ \\t]*\\k<D>(?![\\w.])|[[]\\s*(?<E>[A-Za-z.][\\w.]*)\\s*\\](?:[^#{}]|#[^\\n]*\\n)*[[]\\s*\\k<E>\\s*\\]|[[]!\\s*(?<G>[A-Za-z.][\\w.]*)\\s*\\](?:[^#{}]|#[^\\n]*\\n)*[[]!\\s*\\k<G>\\s*\\]|median[(][^#()]*[)]\\s*[+]\\s*median[(]))(?=(?:[^#{}]|#[^\\n]*\\n)*\\bsample[(]\\s*(?:x\\s*=\\s*)?rain_rule(?:\\s*,\\s*(?:(?:size\\s*=\\s*)?(?:12(?:[.]0+)?L?(?![.\\w])|length[(]\\s*(?:rain_rule|rain_min)\\s*[)])(?:\\s*,\\s*(?:rep(?:l(?:a(?:ce?)?)?)?\\s*=\\s*)?F(?:ALSE)?(?![.\\w]))?|rep(?:l(?:a(?:ce?)?)?)?\\s*=\\s*F(?:ALSE)?(?![.\\w])(?:\\s*,\\s*size\\s*=\\s*(?:12(?:[.]0+)?L?(?![.\\w])|length[(]\\s*(?:rain_rule|rain_min)\\s*[)]))?))?\\s*[)])(?=(?:[^#{}]|#[^\\n]*\\n)*(?:(?<h>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*\\bsample[(](?:[^#()]|[(][^#()]*[)])*[)](?:[^#{}]|#[^\\n]*\\n)*(?:(?:(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]zone[\"\\x27])(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]nearest[\"\\x27])|(?=(?:[^#{}]|#[^\\n]*\\n)*==\\s*[\"\\x27]zone[\"\\x27])(?=(?:[^#{}]|#[^\\n]*\\n)*!=\\s*[\"\\x27]zone[\"\\x27])|(?=(?:[^#{}]|#[^\\n]*\\n)*==\\s*[\"\\x27]nearest[\"\\x27])(?=(?:[^#{}]|#[^\\n]*\\n)*!=\\s*[\"\\x27]nearest[\"\\x27]))(?:median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]|(?<g>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:[^#{}]|#[^\\n]*\\n)*(?<j>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:[^#{}]|#[^\\n]*\\n)*median[(]\\s*(?:\\k<g>|\\k<j>)(?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*(?:\\k<g>|\\k<j>)(?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]|(?<v>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)](?:[^#{}]|#[^\\n]*\\n)*(?<k>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)](?:[^#{}]|#[^\\n]*\\n)*(?:\\k<v>|\\k<k>)[ \\t]*-(?!=|>)[ \\t]*(?:\\k<v>|\\k<k>)(?![\\w.]))|(?<l>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*[(]?\\s*(?:\\k<h>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<h>)\\s*[)]?(?:[^#{}]|#[^\\n]*\\n)*(?:median[(]\\s*rain_min\\s*[[]\\s*\\k<l>(?![\\w.])\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*!\\s*\\k<l>(?![\\w.])\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]|median[(]\\s*rain_min\\s*[[]\\s*!\\s*\\k<l>(?![\\w.])\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*\\k<l>(?![\\w.])\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]))|\\bsample[(](?:[^#()]|[(][^#()]*[)])*[)]\\s*->\\s*(?<m>[A-Za-z.][\\w.]*)(?![\\w.])(?:[^#{}]|#[^\\n]*\\n)*(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]zone[\"\\x27])(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]nearest[\"\\x27])median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<m>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<m>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<m>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<m>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]|(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]zone[\"\\x27])(?=(?:[^#{}]|#[^\\n]*\\n)*[\"\\x27]nearest[\"\\x27])median[(]\\s*rain_min\\s*[[]\\s*[(]\\s*(?<n>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*\\bsample[(](?:[^#()]|[(][^#()]*[)])*[)]\\s*[)]\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<n>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<n>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]))|(?!\\s*[{])(?=[^#;\\n{}]*[)])(?!(?:[^#;\\n{}])*(?:\\bmean[(]|\\bsample[(][^#;\\n{}]*\\bsample[(]|\\brain_rule\\s*(?:==|!=|%in%)|(?:==|!=|%in%)\\s*\\brain_rule(?![\\w.])|(?:==\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*==|!=\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*!=)[^#;\\n{}]*(?:==\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*==|!=\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*!=)|(?:==\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*==|!=\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*!=)[^#;\\n{}]*(?:==\\s*[\"\\x27]nearest[\"\\x27]|[\"\\x27]nearest[\"\\x27]\\s*==|!=\\s*[\"\\x27]zone[\"\\x27]|[\"\\x27]zone[\"\\x27]\\s*!=)))(?=[^#;\\n{}]*\\bsample[(]\\s*(?:x\\s*=\\s*)?rain_rule(?:\\s*,\\s*(?:(?:size\\s*=\\s*)?(?:12(?:[.]0+)?L?(?![.\\w])|length[(]\\s*(?:rain_rule|rain_min)\\s*[)])(?:\\s*,\\s*(?:rep(?:l(?:a(?:ce?)?)?)?\\s*=\\s*)?F(?:ALSE)?(?![.\\w]))?|rep(?:l(?:a(?:ce?)?)?)?\\s*=\\s*F(?:ALSE)?(?![.\\w])(?:\\s*,\\s*size\\s*=\\s*(?:12(?:[.]0+)?L?(?![.\\w])|length[(]\\s*(?:rain_rule|rain_min)\\s*[)]))?))?\\s*[)])(?=[^#;\\n{}]*[\"\\x27]zone[\"\\x27])(?=[^#;\\n{}]*[\"\\x27]nearest[\"\\x27])(?=median[(]\\s*rain_min\\s*[[]\\s*[(]\\s*(?<o>[A-Za-z.][\\w.]*)\\s*(?:<-|=(?!=))\\s*\\bsample[(](?:[^#()]|[(][^#()]*[)])*[)]\\s*[)]\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)]\\s*-\\s*median[(]\\s*rain_min\\s*[[]\\s*(?:\\k<o>\\s*[=!]=\\s*[\"\\x27](?:zone|nearest)[\"\\x27]|[\"\\x27](?:zone|nearest)[\"\\x27]\\s*[=!]=\\s*\\k<o>)\\s*\\](?:,\\s*(?:na\\.rm\\s*=\\s*)?[TF](?:RUE|ALSE)?)?\\s*[)])))\\breplicate[(]\\s*(?:(?:n\\s*=\\s*)?(?:(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|[A-Za-z.][\\w.]*)\\s*,\\s*(?:expr\\s*=\\s*)?(?:[{](?:[^#{}]|#[^\\n]*\\n)*[}]|[^#;\\n{}]+)|expr\\s*=\\s*(?:[{](?:[^#{}]|#[^\\n]*\\n)*[}]|[^#;\\n{},]+(?:,\\s*(?:size\\s*=|rep\\w*\\s*=|12\\b|length[(]|F\\b)[^#;\\n{},]*){0,2})\\s*,\\s*(?:n\\s*=\\s*)?(?:(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|[A-Za-z.][\\w.]*))\\s*[)][ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?!(?:(?:[^#]|#[^\\n]*(?:\\n|$))*)(?:\\b\\k<z>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<z>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<z>[\"\\x27]))(?:[\\s;]|[^\\s#;][^#;\\n]*(?:#[^\\n]*)?[;\\n]|#[^\\n]*\\n)*(?:(?:[(]\\s*)?(?:(?<p>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*)?(?:(?:print|cat|message)[(]\\s*)?(?=(?!round[(])|round[(][^#;\\n]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])(?:round[(]\\s*)?(?:[(]\\s*){0,2}[(]\\s*[(]?\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1(?:[.]0+)?L?(?![.\\w]))(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?\\bsum[(]\\s*[(]?\\s*(?:(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?)\\s*>=\\s*(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)|(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)\\s*<=\\s*(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?))\\s*[)]?(?:,\\s*(?:na\\.rm\\s*=\\s*)?T(?:RUE)?)?\\s*[)](?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]?\\s*[)]\\s*/\\s*[(]?\\s*(?:[(]\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1)(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1)(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?(?:length[(]\\s*\\k<z>(?![\\w.])\\s*[)]|(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|(?<![\\w.])(?=[A-Za-z.])(?:\\k<a>|\\k<b>)(?![\\w.]))(?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]|2001(?:[.]0+)?L?(?![.\\w]))(?:[ \\t]*[)]){0,2}(?:[ \\t]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])?(?:[ \\t]*[)]){0,2}(?![ \\t]*[)]*[ \\t]*(?:[+*/^%]|-(?!>)))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)|(?<e>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*\\bsum[(]\\s*[(]?\\s*(?:(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?)\\s*>=\\s*(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)|(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)\\s*<=\\s*(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?))\\s*[)]?(?:,\\s*(?:na\\.rm\\s*=\\s*)?T(?:RUE)?)?\\s*[)][ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?:[\\s;]|(?![^#;\\n]*(?:(?:\\b\\k<e>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<e>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<e>[\"\\x27])))[^\\s#;][^#;\\n]*(?:#[^\\n]*)?[;\\n]|#[^\\n]*\\n)*(?:[(]\\s*)?(?:(?<q>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*)?(?:(?:print|cat|message)[(]\\s*)?(?=(?!round[(])|round[(][^#;\\n]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])(?:round[(]\\s*)?(?:[(]\\s*){0,2}[(]\\s*[(]?\\s*(?:\\b\\k<e>(?![\\w.])\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w])|1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*\\b\\k<e>(?![\\w.]))\\s*[)]?\\s*[)]\\s*/\\s*[(]?\\s*(?:[(]\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1)(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1)(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?(?:length[(]\\s*\\k<z>(?![\\w.])\\s*[)]|(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|(?<![\\w.])(?=[A-Za-z.])(?:\\k<a>|\\k<b>)(?![\\w.]))(?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]|2001(?:[.]0+)?L?(?![.\\w]))(?:[ \\t]*[)]){0,2}(?:[ \\t]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])?(?:[ \\t]*[)]){0,2}(?![ \\t]*[)]*[ \\t]*(?:[+*/^%]|-(?!>)))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)|(?<u>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*[(]?\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1(?:[.]0+)?L?(?![.\\w]))(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?\\bsum[(]\\s*[(]?\\s*(?:(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?)\\s*>=\\s*(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)|(?:[(]?\\s*(?:abs[(]\\s*(?:obs_rain|-?11[.]50*)\\s*[)]|-\\s*obs_rain(?![\\w.])|11[.]50*(?![.\\w]))\\s*[)]?)\\s*<=\\s*(?:[(]?\\s*abs[(]\\s*\\k<z>(?![\\w.])\\s*[)]\\s*[)]?))\\s*[)]?(?:,\\s*(?:na\\.rm\\s*=\\s*)?T(?:RUE)?)?\\s*[)](?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]?[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?:[\\s;]|(?![^#;\\n]*(?:(?:\\b\\k<u>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<u>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<u>[\"\\x27])))[^\\s#;][^#;\\n]*(?:#[^\\n]*)?[;\\n]|#[^\\n]*\\n)*(?:(?<d>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*(?:[(]?\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1)(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1)(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?(?:length[(]\\s*\\k<z>(?![\\w.])\\s*[)]|(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|(?<![\\w.])(?=[A-Za-z.])(?:\\k<a>|\\k<b>)(?![\\w.]))(?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]?|2001(?:[.]0+)?L?(?![.\\w]))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?:[\\s;]|(?![^#;\\n]*(?:(?:\\b\\k<u>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<u>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<u>[\"\\x27])|(?:\\b\\k<d>(?![\\w.])\\s*(?:[[]\\s*[^\\]#]*\\]\\s*)?(?:<<?-|=(?!=))|->\\s*\\k<d>(?![\\w.])|assign[(]\\s*[\"\\x27]\\k<d>[\"\\x27])))[^\\s#;][^#;\\n]*(?:#[^\\n]*)?[;\\n]|#[^\\n]*\\n)*(?:[(]\\s*)?(?:(?<s>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*)?(?:(?:print|cat|message)[(]\\s*)?(?=(?!round[(])|round[(][^#;\\n]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])(?:round[(]\\s*)?(?:[(]\\s*){0,2}[(]?\\s*\\b\\k<u>(?![\\w.])\\s*[)]?\\s*/\\s*[(]?\\s*[(]?\\s*\\b\\k<d>(?![\\w.])\\s*[)]?(?:[ \\t]*[)]){0,2}(?:[ \\t]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])?(?:[ \\t]*[)]){0,2}(?![ \\t]*[)]*[ \\t]*(?:[+*/^%]|-(?!>)))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)|(?:[(]\\s*)?(?:(?<t>[A-Za-z.][\\w.]*)[ \\t]*(?:<<?-|=(?!=))\\s*)?(?:(?:print|cat|message)[(]\\s*)?(?=(?!round[(])|round[(][^#;\\n]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])(?:round[(]\\s*)?(?:[(]\\s*){0,2}[(]?\\s*\\b\\k<u>(?![\\w.])\\s*[)]?\\s*/\\s*[(]?\\s*(?:[(]\\s*(?=1(?:[.]0+)?L?(?![.\\w])\\s*[+]|[^#;\\n+/]+[+]\\s*1)(?!1(?:[.]0+)?L?(?![.\\w])\\s*[+][^#;\\n+/]*[+]\\s*1)(?:1(?:[.]0+)?L?(?![.\\w])\\s*[+]\\s*)?(?:length[(]\\s*\\k<z>(?![\\w.])\\s*[)]|(?:2000|2(?:[.]0+)?[eE][+]?3)L?(?![.\\w])|(?<![\\w.])(?=[A-Za-z.])(?:\\k<a>|\\k<b>)(?![\\w.]))(?:\\s*[+]\\s*1(?:[.]0+)?L?(?![.\\w]))?\\s*[)]|2001(?:[.]0+)?L?(?![.\\w]))(?:[ \\t]*[)]){0,2}(?:[ \\t]*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*[)])?(?:[ \\t]*[)]){0,2}(?![ \\t]*[)]*[ \\t]*(?:[+*/^%]|-(?!>)))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)))(?=(?<w>[\\s;]*(?:#[^\\n]*(?:\\n|$)[\\s;]*)*))\\k<w>(?:(?:[(]\\s*)?(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.])[ \\t]*(?:<<?-|=(?!=))\\s*round[(]\\s*(?:(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])|digits\\s*=\\s*(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*,\\s*(?:x\\s*=\\s*)?(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.]))\\s*[)](?:\\s*[)])?[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?=(?<y>[\\s;]*(?:#[^\\n]*(?:\\n|$)[\\s;]*)*))\\k<y>)?(?:(?:(?:print|cat|message|)[(]\\s*(?:round[(]\\s*(?:(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])|digits\\s*=\\s*(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*,\\s*(?:x\\s*=\\s*)?(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.]))\\s*[)]|(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.]))\\s*[)]|(?:round[(]\\s*(?:(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.])\\s*,\\s*(?:digits\\s*=\\s*)?(?:[2-9]|[1-9]\\d+)L?(?![.\\w])|digits\\s*=\\s*(?:[2-9]|[1-9]\\d+)L?(?![.\\w])\\s*,\\s*(?:x\\s*=\\s*)?(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.]))\\s*[)]|(?<![\\w.])(?=[A-Za-z.])(?:\\k<p>|\\k<q>|\\k<s>|\\k<t>)(?![\\w.])))[ \\t\\r]*(?:#[^\\n]*)?(?:[;\\n]|$)(?=(?<x>[\\s;]*(?:#[^\\n]*(?:\\n|$)[\\s;]*)*))\\k<x>)*$","gate":true,"ok":"Spot on! Even an 11.5-minute median gap on 12 rainy orders happens about 14% of the time (p = 0.1434 with seed 7 and the + 1 rule).","no":"Shuffle rain_rule inside replicate(2000, { ... }) without replacement, subtract the two group medians, and compute the two-sided p-value with sum(abs(...) >= abs(...)) and the + 1 formula."}
::hint Call sample(rain_rule) inside replicate(2000, { ... }) so every draw gets a fresh shuffle, then index rain_min with the shuffled labels for both median() calls.
::hint Compute the two-sided p-value with (sum(abs(sim_rain) >= abs(obs_rain)) + 1) / (length(sim_rain) + 1).
::solution
```r
# Run a 2,000-shuffle permutation test for the rainy-day median gap
rain_min <- c(22, 25, 29, 34, 43, 61,
              15, 17, 19, 21, 28, 48)
rain_rule <- c(rep("nearest", 6), rep("zone", 6))
obs_rain <- median(rain_min[rain_rule == "zone"]) - median(rain_min[rain_rule == "nearest"])

set.seed(7)
sim_rain <- replicate(2000, {
  shuffled <- sample(rain_rule)
  median(rain_min[shuffled == "zone"]) - median(rain_min[shuffled == "nearest"])
})
p_val <- (sum(abs(sim_rain) >= abs(obs_rain)) + 1) / (length(sim_rain) + 1)
round(p_val, 4)
#> [1] 0.1434
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Manual: sample()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)
- [R Manual: replicate() and lapply family](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html)
- [Statistical Inference via Data Science (ModernDive)](https://moderndive.com/)
- [Phipson and Smyth (2010): Permutation P-values Should Never Be Zero (arXiv preprint)](https://arxiv.org/abs/1603.05766)

=== step === complete
## You can test without a formula

You can now turn a "no group difference" hypothesis into a concrete simulation: shuffle group labels without replacement using `sample()`, repeat any test statistic thousands of times with `replicate()`, and read a two-sided p-value straight from both tails of the simulated null distribution.

When outcomes are skewed or samples are small, swapping medians or 90th percentiles inside that same `replicate()` call gives you an honest check against luck without waiting for a textbook formula to apply.
