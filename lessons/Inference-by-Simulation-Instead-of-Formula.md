---
title: "Confidence Intervals and P-Values Lesson 3: Simulation-Based Inference"
description: "Build a null distribution by shuffling group labels in R to test skewed statistics like median differences without bell-curve formulas."
catalog_blurb: "Test skewed data by shuffling group labels instead of using formulas"
post_type: "LESSON"
curriculum_id: "4.30.3"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "10"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "3"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-P-Value-Is-and-Is-Not.html"
course_next: "Checking-That-Your-Intervals-Actually-Cover.html"
---

=== step === cover
## Simulation-Based Inference
<img src="www/lesson-scenes/Inference-by-Simulation-Instead-of-Formula.svg" alt="Flat textbook still-life of a prescription bottle, an analog stopwatch, and stacked pickup order cards" class="lesson-scene-img">

You manage a neighborhood pharmacy and are deciding whether to install a new pre-packed refill shelf across every pickup counter. The shelving costs real money and takes up scarce wall space, so you only want to commit if it genuinely cuts the wait for everyday customers.

Over two weeks, you timed 12 pickup orders from the old counter and 12 from the new pre-packed shelf. Most refills move fast, yet a couple of complicated insurance calls stall at the window for nearly an hour.

At your counter, a typical customer waits around 15 minutes. With the new shelf, the middle customer waited only 9 minutes (a 6-minute drop), yet two slow insurance holds pushed the new shelf average to 17.5 minutes, slightly slower than the old counter at 17.0 minutes.

When two rare delays throw off the average and no neat bell-curve formula exists for a gap in middle waits on 24 lopsided orders, how do you tell whether that 6-minute drop is real or pure luck?

=== step === concept
## Look at All 24 Wait Times

Before choosing a test, inspect every single pickup time side by side. Toggle between `boxplot` (where the thick line inside each box marks the middle order) and `point` below, or press **Run** to render the full R plot, and notice where most orders cluster compared with the two longest waits.

::widget chart-plotter {"data":[{"x":"new","y":6},{"x":"new","y":7},{"x":"new","y":7},{"x":"new","y":8},{"x":"new","y":8},{"x":"new","y":9},{"x":"new","y":9},{"x":"new","y":10},{"x":"new","y":12},{"x":"new","y":14},{"x":"new","y":54},{"x":"new","y":66},{"x":"old","y":10},{"x":"old","y":12},{"x":"old","y":13},{"x":"old","y":14},{"x":"old","y":14},{"x":"old","y":15},{"x":"old","y":15},{"x":"old","y":16},{"x":"old","y":18},{"x":"old","y":20},{"x":"old","y":23},{"x":"old","y":34}],"geoms":["boxplot","point"],"x":"shelf","y":"wait_min"}

In the `new` group, 10 of the 12 customers waited 14 minutes or less, while two long insurance holds at 54 and 66 minutes sit far above the rest. The `old` counter also stretches upward, with a longest wait of 34 minutes.

In the initial preview, the box's upper vertical whisker line stretches all the way to 66; pressing **Run** displays the standard R boxplot, where 54 and 66 appear as separate outlier dots.

=== step === concept
## Why the Middle Beats the Average

Seeing those two long holds explains why a plain average can point a manager the wrong way. Compute both the mean and the median in R, keeping the subtraction order `new - old` so a negative gap means the new shelf is faster.

```r
# Compare mean and median wait times across both groups
old <- c(10, 12, 13, 14, 14, 15, 15, 16, 18, 20, 23, 34)
new <- c(6, 7, 7, 8, 8, 9, 9, 10, 12, 14, 54, 66)

c(old_mean = mean(old), new_mean = mean(new), mean_gap = mean(new) - mean(old))
#> old_mean new_mean mean_gap 
#>     17.0     17.5      0.5

c(old_med = median(old), new_med = median(new), med_gap = median(new) - median(old))
#> old_med new_med med_gap 
#>      15       9      -6
```

The mean gap is `+0.5` minutes, making the new shelf look slightly slower because those 54- and 66-minute insurance holds pull the average upward. The median gap is `-6` minutes (9 minus 15), showing that a typical refill customer left 6 minutes sooner.

Because insurance holds start before pickup begins, they can hit either shelf. When a manager asks how long an everyday customer waits, the **median** answers that question far better than the mean.

=== step === concept
## Why the Usual Formula Breaks Here

Switching from the mean to the median solves one problem and exposes another. Most introductory formulas rely on two conditions that do not hold here:

- Standard bell-curve shortcuts target the **mean** and expect either roughly symmetric data or a sample large enough for the average to settle into a bell shape.
- Each group has only 12 orders that are heavily right-skewed (with a long tail of slow waits), and for a **median** gap of `-6` minutes there is no simple normal-curve formula ready to hand you a p-value.

Step back to what a p-value really asks: if the new shelf actually had **no effect**, how often would pure chance produce a gap at least 6 minutes in size (as extreme as `-6` minutes)? Instead of looking up a formula, you can simulate that no-effect world right on your computer.

=== step === concept
## Shrink the Problem to Six Orders

Before running code on all 24 orders, watch the core trick on just six orders: `14, 15, 22` minutes from the old counter and `8, 9, 10` minutes from the new shelf. The real median gap (`new - old`) is `9 - 15 = -6` minutes.

Suppose the **null hypothesis** is true: the new shelf has zero effect, so each customer would have waited the exact same number of minutes under either label. In that world, the `old` and `new` tags carry no real information, so reassigning which three orders are labeled `old` and which three are labeled `new` is just as likely as the split you recorded.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/label-shuffle.svg" alt="Diagram showing six fixed wait times (14, 15, 22, 8, 9, 10 minutes) with real labels producing a median gap of minus 6 minutes, compared with one shuffled round producing a median gap of minus 4 minutes" class="lesson-diagram">

Only the labels changed while every wait time stayed fixed, turning the `-6` minute gap into `-4` minutes. That single shuffle shows one outcome you could get by chance alone.

=== step === quiz
## Predict What Shuffling Keeps Fixed

Look at the six group labels from our small example: three `"old"` tags and three `"new"` tags. Before running it, predict what `table()` (which counts how many times each label appears) prints after calling `sample()` (which randomly reorders or draws items) on that vector.

::predict {"correct":1, "gate":true, "code":"table(sample(c(\"old\", \"old\", \"old\", \"new\", \"new\", \"new\")))", "ok":"Spot on. Calling sample() with no extra arguments rearranges every element without replacement, so you always get 3 old and 3 new tags.", "no":"Remember that sample() shuffles the existing labels without replacement, rather than drawing duplicates or sorting them. Count how many old and new labels start in the vector."}
- Always 3 old and 3 new (the counts stay fixed even though the labels are shuffled)
- A random count such as 4 old and 2 new, because labels can repeat
- All 6 labels sorted alphabetically, with new first and old second
::hint By default, `sample()` draws without replacement and returns a vector the same length as its input.
::hint Shuffling a deck of 3 red cards and 3 green cards never turns a red card green.

=== step === concept
## Run One Label Shuffle in R

Now watch `sample()` reproduce the exact shuffle from the diagram on those six orders (`14, 15, 22` old and `8, 9, 10` new). Calling `set.seed(1)` locks the random shuffle so you see the exact same output every time you run it.

```r
# Shuffle only the group labels on six orders and recompute the median gap
toy_w <- c(14, 15, 22, 8, 9, 10)
toy_g <- c("old", "old", "old", "new", "new", "new")

set.seed(1)
shuf <- sample(toy_g)
shuf
#> [1] "old" "new" "old" "new" "old" "new"

toy_w[shuf == "old"]
#> [1] 14 22  9
toy_w[shuf == "new"]
#> [1] 15  8 10
median(toy_w[shuf == "new"]) - median(toy_w[shuf == "old"])
#> [1] -4
```

The wait times in `toy_w` never changed, and `shuf` still holds three `"old"` and three `"new"` labels. Using `shuf` to split `toy_w` puts `9, 14, 22` into `old` (median `14`) and `8, 10, 15` into `new` (median `10`), producing a chance gap of `-4` minutes instead of `-6`.

=== step === concept
## Count All 20 Splits on Six Orders

One random shuffle gives just one simulated gap. On our six orders (`8, 9, 10` and `14, 15, 22` minutes; three `old`, three `new`), there are only 20 possible ways to choose which three orders get the `"new"` label, so we can list every single median gap pure chance can create.

| Shuffled median gap (`new - old`) | -6 | -5 | -4 | +4 | +5 | +6 |
|---|---|---|---|---|---|---|
| Number of splits (out of 20) | 2 | 4 | 4 | 4 | 4 | 2 |

In any 3-vs-3 split, one group takes at least two waits from `8, 9, 10` (so its median is `10` or lower) and the other takes at least two from `14, 15, 22` (so its median is `14` or higher). That 4-minute gap prevents any median gap between `-4` and `+4`, so `0` never appears.

=== step === concept
## Meet the Permutation Null Distribution
::prose-only explains the two-sided tail count and defines the permutation null distribution

Look at the two ends of that 20-split table: `2` splits give `-6` and `2` give `+6`. We count both sides because before checking the data, pure chance could swing the gap either way, making the new shelf look faster or slower.

Together, **4 out of 20** splits (`20%`) produce a gap at least 6 minutes away from zero in either direction, even when the shelf does nothing.

That full collection of no-effect gaps is your **permutation null distribution**, and comparing your real result against it is called a **permutation test**. Notice that with only 6 orders, even the most extreme gap possible still occurs `20%` of the time by luck alone.

=== step === concept
## Scaling Up to 24 Orders With a Loop

Returning to the full pharmacy study of 24 orders (12 `old`, 12 `new`), checking every possible split is no longer practical. There are `2,704,156` ways to choose which 12 orders get the `"new"` label.

Instead of listing all 2.7 million splits, we randomly shuffle the labels `2,000` times inside a plain `for` loop to approximate the null distribution:

1. Pool all 24 wait times into one vector (`waits`) and all 24 group labels into another (`grp`).
2. Save the real observed median gap (`new - old`, which is `-6` minutes).
3. Create an empty numeric vector of length `2,000` to hold one shuffled gap per pass.
4. Loop `2,000` times: shuffle `grp` with `sample()`, split `waits` using the shuffled labels, and store the new median gap.
5. Count how many simulated gaps are at least as extreme as the real gap in either direction, then compute the p-value.

=== step === quiz
## Put the Permutation Steps in Order

Arrange these five steps into the exact order you run them to test a difference in medians by shuffling.

::reorder {"gate":true, "prompt":"Drag the five steps from first to last.", "ok":"Exact match. Pool the values and labels, record the real gap first, prepare storage, run the shuffling loop, and only then compare all simulated gaps against your observed gap.", "no":"Think about what you must have in hand before the loop starts, and what you can only compute after all 2,000 shuffles finish."}
- Pool all 24 wait times and all 24 group labels into two matching vectors
- Compute and save the real observed median gap (new minus old)
- Create an empty numeric vector of length 2,000 to store the simulated gaps
- Repeat 2,000 times: shuffle only the labels with sample() and save each median gap
- Count how many simulated gaps are at least as far from zero as the real gap
::hint Your loop cannot compute a p-value until you have both the real gap and the 2,000 simulated gaps.
::hint Creating the empty storage vector belongs right before the loop starts filling it.

=== step === concept
## Run 2,000 Shuffles in R

Now translate that five-step plan into a plain `for` loop on all 24 pharmacy orders. Two small helpers set up the vectors before the loop: `rep("old", 12)` repeats `"old"` 12 times, and `numeric(n_perm)` creates 2,000 zero slots that `gaps[i]` fills one pass at a time.

```r
# Simulate 2,000 shuffled median gaps on the 24 pharmacy orders
old <- c(10, 12, 13, 14, 14, 15, 15, 16, 18, 20, 23, 34)
new <- c(6, 7, 7, 8, 8, 9, 9, 10, 12, 14, 54, 66)
waits <- c(old, new)
grp <- c(rep("old", 12), rep("new", 12))
obs_gap <- median(new) - median(old)

n_perm <- 2000
gaps <- numeric(n_perm)
set.seed(101)
for (i in 1:n_perm) {
  shuf <- sample(grp)
  gaps[i] <- median(waits[shuf == "new"]) - median(waits[shuf == "old"])
}
obs_gap
#> [1] -6
head(gaps, 6)
#> [1]  1.5  1.5  3.5 -0.5  0.5  0.0
range(gaps)
#> [1] -7.5  7.5
```

Your real gap is `-6` minutes. `head(gaps, 6)` shows the first six shuffled gaps are mostly small, from `-0.5` to `3.5` minutes (`1.5, 1.5, 3.5, -0.5, 0.5, 0.0`). `range(gaps)` spans `-7.5` to `7.5` minutes across all 2,000 shuffles, putting `-6` near the far edge.

=== step === concept
## See the Whole Null Distribution

Printing six gaps only gives a peek. Plotting all 2,000 shuffled median gaps from `set.seed(101)` reveals the entire no-effect world at once.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/permutation-null.svg" alt="Histogram of 2,000 shuffled median gaps from minus 7.5 to plus 7.5 minutes, peaking near zero, with 15 left-tail shuffles at minus 6.0 or lower and 13 right-tail shuffles at plus 6.0 or higher highlighted in ochre" class="lesson-diagram">

Before collecting data, a new shelf could speed up pickups (negative gap) or accidentally slow them down (positive gap). Counting both outer tails (`-6.0` or lower **and** `+6.0` or higher) gives a **two-sided** p-value: it checks how often chance produces a gap at least `6.0` minutes away from zero in either direction.

Notice the spikes at half-minute steps. For 12 whole-minute waits, the median averages the 6th and 7th sorted values: an odd sum averages to a half-minute like `(8 + 9) / 2 = 8.5`, while an even sum stays whole like `(8 + 10) / 2 = 9`.

Whenever one group's median ends in `.5` and the other is a whole number, their difference lands on a half-minute. Your simulation captures those stepped spikes automatically, with no bell-curve assumption.

=== step === quiz
## Estimate the Two-Sided P-Value

Across 2,000 pure-chance shuffles of the 24 pharmacy orders, `15` gaps landed at `-6.0` minutes or lower and `13` gaps landed at `+6.0` minutes or higher. As a percentage, roughly what is the two-sided p-value?

::slider-guess {"gate":true, "min":0, "max":10, "step":0.1, "start":5.0, "answer":1.4, "tol":0.5, "label":"Two-sided p-value (%)", "unit":"%", "ok":"Nice estimate. Adding both tails gives 15 + 13 = 28 out of 2,000 shuffles, which is 0.014 (1.4%).", "no":"Make sure you add BOTH tails together (15 + 13) before dividing by 2,000, then convert the decimal to a percentage."}
::hint Combine both extreme tails: 15 on the left plus 13 on the right equals 28 shuffles.
::hint Divide 28 by 2,000 and multiply by 100 to turn it into a percentage.

=== step === concept
## Count Both Tails With abs()

To combine `-6.0` or lower and `+6.0` or higher in one line, wrap both sides in `abs()` to drop the minus sign. That turns `-6.0` and `+6.0` into the same distance `6` from zero, so `abs(gaps) >= abs(obs_gap)` returns `TRUE` for every shuffle at least `6` minutes away in either direction.

Passing those `TRUE` and `FALSE` values to `sum()` treats `TRUE` as `1` and `FALSE` as `0`, giving the total count across both tails.

```r
# Count simulated gaps at least as extreme as obs_gap in either direction
old <- c(10, 12, 13, 14, 14, 15, 15, 16, 18, 20, 23, 34)
new <- c(6, 7, 7, 8, 8, 9, 9, 10, 12, 14, 54, 66)
waits <- c(old, new)
grp <- c(rep("old", 12), rep("new", 12))
obs_gap <- median(new) - median(old)

n_perm <- 2000
gaps <- numeric(n_perm)
set.seed(101)
for (i in 1:n_perm) {
  shuf <- sample(grp)
  gaps[i] <- median(waits[shuf == "new"]) - median(waits[shuf == "old"])
}
hits <- sum(abs(gaps) >= abs(obs_gap))
hits
#> [1] 28
```

That gives `28` shuffles out of `2,000` (`15` on the left tail plus `13` on the right tail).

=== step === concept
## Compute the P-Value Without Getting Zero

Even if `0` random shuffles match or beat your real gap, a simulation p-value should never read `0`, because the **real arrangement you observed** is itself one possible outcome under no effect. Adding `+ 1` to the numerator and `+ 1` to the denominator counts that real arrangement (`28 + 1` out of `2,000 + 1`).

```r
# Compute the two-sided simulation p-value with the +1 safeguard
hits <- 28
n_perm <- 2000
p_val <- (hits + 1) / (n_perm + 1)
round(p_val, 4)
#> [1] 0.0145
```

Including the real arrangement gives `29 / 2,001 = 0.0145` (about `1.45%`, or roughly 1 in 69 shuffles). In a world where the new shelf does nothing at all, a 6-minute median gap rarely happens just from luck alone.

=== step === concept
## Same Loop, Any Statistic You Want

Here is the real payoff of simulating instead of memorizing formulas: when your practical question changes, you just swap the summary statistic inside the loop. Suppose you ask: **"How many fewer customers had to wait longer than 12 minutes?"**

In our 24 orders, `10` of the `12` old-counter customers waited over 12 minutes, versus only `3` of the `12` new-shelf customers (a gap of `-7` orders). Replace `median()` with `sum(... > 12)` inside the exact same loop.

```r
# Swap median() for count waiting over 12 minutes inside the same loop
old <- c(10, 12, 13, 14, 14, 15, 15, 16, 18, 20, 23, 34)
new <- c(6, 7, 7, 8, 8, 9, 9, 10, 12, 14, 54, 66)
waits <- c(old, new)
grp <- c(rep("old", 12), rep("new", 12))
obs_over12 <- sum(new > 12) - sum(old > 12)

n_perm <- 2000
over12_gaps <- numeric(n_perm)
set.seed(101)
for (i in 1:n_perm) {
  shuf <- sample(grp)
  over12_gaps[i] <- sum(waits[shuf == "new"] > 12) - sum(waits[shuf == "old"] > 12)
}
hits_over12 <- sum(abs(over12_gaps) >= abs(obs_over12))
c(obs_gap = obs_over12, hits = hits_over12, p_val = round((hits_over12 + 1) / (n_perm + 1), 4))
#> obs_gap    hits   p_val 
#>  -7.000  21.000   0.011
```

Only `21` of `2,000` shuffles produce a gap of `7` or more long-wait customers in either direction, giving `p_val = 0.011` (`22 / 2,001`). Both the median (`0.0145`) and the over-12-minute count (`0.011`) tell the same clear story, using zero extra formulas.

=== step === concept
## Why the Mean Missed the Story

Run the exact same 2,000-shuffle loop one more time using `mean()` to see what happens when those two insurance holds (`54` and `66` minutes) stay in a summary that adds every minute of an extreme delay into the total.

```r
# Run the same permutation loop using mean() for comparison
old <- c(10, 12, 13, 14, 14, 15, 15, 16, 18, 20, 23, 34)
new <- c(6, 7, 7, 8, 8, 9, 9, 10, 12, 14, 54, 66)
waits <- c(old, new)
grp <- c(rep("old", 12), rep("new", 12))
obs_mean_gap <- mean(new) - mean(old)

n_perm <- 2000
mean_gaps <- numeric(n_perm)
set.seed(101)
for (i in 1:n_perm) {
  shuf <- sample(grp)
  mean_gaps[i] <- mean(waits[shuf == "new"]) - mean(waits[shuf == "old"])
}
hits_mean <- sum(abs(mean_gaps) >= abs(obs_mean_gap))
c(obs_gap = obs_mean_gap, hits = hits_mean, p_val = round((hits_mean + 1) / (n_perm + 1), 4))
#>  obs_gap     hits    p_val 
#>    0.500 1884.000    0.942
```

| Statistic (`new - old`) | Observed gap | Shuffles at least as extreme (of 2,000) | Two-sided p-value (+1 rule) |
|---|---|---|---|
| Mean wait time | +0.5 min | 1,884 | 0.9420 |
| Median wait time | -6.0 min | 28 | 0.0145 |
| Orders waiting over 12 min | -7 orders | 21 | 0.0110 |

The shuffling test did not fail on the mean: it faithfully reported that a `+0.5` minute average gap happens about `94.2%` of the time when two 54- and 66-minute delays switch randomly between groups. Picking a summary statistic that matches your real decision matters just as much as the test itself.

=== step === quiz
## What Does p = 0.0145 Actually Mean?

For the 24 pharmacy orders (`old` median `15` min, `new` median `9` min, real gap `-6` min), running 2,000 shuffles plus the real data gave a two-sided p-value of `0.0145`. Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. A p-value describes how surprising the data are under no effect, and shuffling keeps all 24 original times (including the 54- and 66-minute holds) in the pool.", "no":"Watch out for two traps: a p-value is not the probability that the shelf has no effect, and the same shuffling loop works for many summaries beyond medians."}
- If the new shelf truly had no effect, only about 1.45% of random label splits would produce a median gap of 6 minutes or larger in either direction
- There is only a 1.45% chance that the new shelf has no real effect
- Shuffling labels keeps the 54- and 66-minute insurance holds in the pool, so they still take part in every chance split
- Testing a different summary such as the mean requires throwing out this shuffling loop and switching to a bell-curve formula
::hint Check whether statement 2 confuses the probability of the data under no effect with the probability that no effect is true.
::hint Remember that shuffling only rearranges the labels vector, leaving every wait time unchanged.

=== step === concept
## When Label Shuffling Is Fair

::prose-only short conceptual guardrail on when label shuffling is valid

Even without a bell-curve assumption, shuffling labels relies on one real-world requirement: if the new shelf had no effect, any customer's wait time could equally well have come from either group (**exchangeability**).

Check two practical questions before trusting a shuffle:

- **Are the orders independent?** If the same regular customer returned twice with a tangled insurance issue, those two waits are linked and are not independent observations.
- **Were both groups measured under comparable conditions?** If all `new` orders came from a calm 9 AM hour and all `old` orders came from the 5 PM rush, shuffling labels cannot tell whether the shelf or the clock made the line faster.

When orders are independent and collected under fair, comparable conditions, shuffling labels reproduces the exact no-effect world your p-value needs.

=== step === tryit
## Your Turn: Test Saturday's Refill Line

On Saturday, you timed a fresh batch of 16 orders: 8 from the old counter (median `15.5` min) and 8 from the new shelf (median `10.5` min), giving a median gap of `-5.0` minutes.

Replace the two `____` blanks below to complete the permutation test:
1. Assign `shuf` by shuffling the label vector `sat_grp` without replacement using `sample()`.
2. Assign `p_val` to the two-sided simulation p-value across `gaps` compared with `obs_gap`, using `abs()` and the `+ 1` safeguard (counting the real arrangement in both numerator and denominator).

```r
# Shuffle Saturday labels 1,000 times and compute the two-sided p-value
sat_old <- c(11, 12, 14, 15, 16, 18, 21, 35)
sat_new <- c(7, 8, 9, 10, 11, 13, 15, 49)
sat_waits <- c(sat_old, sat_new)
sat_grp <- c(rep("old", 8), rep("new", 8))
obs_gap <- median(sat_new) - median(sat_old)
n_perm <- 1000
gaps <- numeric(n_perm)

set.seed(12)
for (i in 1:n_perm) {
  shuf <- ____
  gaps[i] <- median(sat_waits[shuf == "new"]) - median(sat_waits[shuf == "old"])
}
p_val <- ____
p_val
```

::check {"regex":"^(?![\\s\\S]*____)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)[ \\t]*shuf[ \\t]*(?:<-|=)[ \\t]*sample[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?sat_grp(?:[ \\t]*,[ \\t]*(?:(?:size[ \\t]*=[ \\t]*)?(?:16|length[(][ \\t]*sat_grp[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?|replace[ \\t]*=[ \\t]*(?:FALSE|F)))?[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:\\n|$))(?=[\\s\\S]*(?:^|\\n)[ \\t]*(?:p_val[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)][ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)|[(][ \\t]*[(][ \\t]*(?:sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)][ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)[ \\t]*[)]|round[(][ \\t]*[(][ \\t]*(?:sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)][ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+)?[ \\t]*[)])|hits[ \\t]*(?:<-|=)[ \\t]*sum[(][ \\t]*(?:abs[(][ \\t]*gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)|(?:abs[(][ \\t]*(?:obs_gap|-?5(?:\\.0)?)[ \\t]*[)]|5(?:\\.0)?)[ \\t]*<=[ \\t]*abs[(][ \\t]*gaps[ \\t]*[)]|gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)]|gaps[ \\t]*>=[ \\t]*abs[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*gaps[ \\t]*<=[ \\t]*-abs[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)](?:[ \\t]*(?:#[^\\n]*)?\\n)+[ \\t]*p_val[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:hits[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*hits)[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)|[(][ \\t]*[(][ \\t]*(?:hits[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*hits)[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)[ \\t]*[)]|round[(][ \\t]*[(][ \\t]*(?:hits[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*hits)[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n_perm|1000)[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*(?:n_perm|1000))[ \\t]*[)]|1001)(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+)?[ \\t]*[)]))[ \\t]*(?:#[^\\n]*)?(?:\\n|$))[\\s\\S]+$", "gate":true, "ok":"Well done. Running 1,000 shuffles gives 53 hits at 5.0 minutes or farther from zero, so (53 + 1) / (1000 + 1) equals 0.0539.", "no":"Check two things: shuf should pass sat_grp (not sat_waits) to sample() with default no-replacement shuffling, and p_val should count abs(gaps) >= abs(obs_gap), add 1, and divide by (n_perm + 1)."}
::hint Inside the loop, call `sample()` on the label vector `sat_grp` without `replace = TRUE`.
::hint Use `sum(abs(gaps) >= abs(obs_gap))` to count both tails, then wrap the numerator and denominator in parentheses, like `(hits + 1) / (n_perm + 1)`.
::solution
```r
# Shuffle Saturday labels 1,000 times and compute the two-sided p-value
sat_old <- c(11, 12, 14, 15, 16, 18, 21, 35)
sat_new <- c(7, 8, 9, 10, 11, 13, 15, 49)
sat_waits <- c(sat_old, sat_new)
sat_grp <- c(rep("old", 8), rep("new", 8))
obs_gap <- median(sat_new) - median(sat_old)
n_perm <- 1000
gaps <- numeric(n_perm)

set.seed(12)
for (i in 1:n_perm) {
  shuf <- sample(sat_grp)
  gaps[i] <- median(sat_waits[shuf == "new"]) - median(sat_waits[shuf == "old"])
}
p_val <- (sum(abs(gaps) >= abs(obs_gap)) + 1) / (n_perm + 1)
p_val
#> [1] 0.05394605
```

=== step === concept
## Read Saturday's Result With Care

::prose-only short practical interpretation contrasting first batch and Saturday p-values

On Saturday's smaller batch of 16 orders (`old` median `15.5` min, `new` median `10.5` min, gap `-5.0` min), `53` out of `1,000` shuffles landed at `-5.0` or `+5.0` or farther from zero. Adding the real arrangement gives `54 / 1,001 = 0.0539` (about `5.4%`, or roughly 1 in 19 shuffles).

That borderline number reflects both the smaller sample and the slightly smaller gap (`-5.0` vs. `-6.0` minutes). On only 16 orders, a 5-minute drop still shows up fairly often by pure luck, whereas the first batch of 24 orders with a 6-minute drop gave `0.0145`. Rather than treating `0.0539` as proof either way, a careful manager gathers more Saturday pickups before making a permanent shelving call.

=== step === quiz
## Lock In the Two Core Mechanics

Fill both blanks to confirm the exact rules behind a two-sided permutation test.

::fill-blank {"gate":true, "prompt":"A permutation test mimics a no-effect world by shuffling group ___ without replacement, then takes the ___ value of every gap to count both tails at once.", "blanks":["labels","absolute"], "bank":["labels","absolute","wait times","negative","averages","squared"], "ok":"Locked in. Shuffling group labels leaves every measurement intact while preserving group sizes, and abs() turns both negative and positive tails into one distance from zero.", "no":"Look back at what stayed fixed in the loop: the wait times never moved, only the tags did. And remember which function drops the minus sign to check both directions."}
::hint Ask yourself which vector went inside `sample()` inside the `for` loop.
::hint Remember which function lets `-6` and `+6` both pass the `>= 6` check.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Phipson, B. & Smyth, G. K. (2010). [Permutation P-values should never be zero: calculating exact P-values when permutations are randomly drawn](https://pubmed.ncbi.nlm.nih.gov/21044043/). *Statistical Applications in Genetics and Molecular Biology*, 9(1), Article 39.
- Ismay, C. & Kim, A. Y. [Statistical Inference via Data Science: A ModernDive into R and the Tidyverse, Chapter 9: Hypothesis Testing](https://moderndive.com/v2/09-hypothesis-testing.html).
- Cetinkaya-Rundel, M. & Hardin, J. [Introduction to Modern Statistics, Chapter 11: Hypothesis Testing with Randomization](https://openintro-ims.netlify.app/foundations-randomization.html).
- R Core Team. [Random Samples and Permutations (base R sample documentation)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html).

=== step === complete
## What You Can Now Do

You can explain why shuffling group labels without replacement builds a no-effect null distribution directly from your data, letting you test skewed statistics like median differences or threshold counts without needing a bell-curve formula.

You also completed and interpreted a plain `for`-loop permutation test in R using `sample()`, `abs()`, and the `+ 1` safeguard to compute an honest two-sided simulation p-value, and checked when exchangeability and sample size support the conclusion.
