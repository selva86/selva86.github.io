---
title: "Choosing Statistical Tests Lesson 4: Permutation and Randomization Tests"
description: "Build exact, Monte Carlo, and paired sign-flip null distributions from scratch in base R without bell-curve assumptions."
keywords: "permutation test, randomization test, exact p-value, Monte Carlo permutation, combn, replicate, sample, sign-flip test, exchangeability, R"
mathjax: false
webr: true
curriculum_id: "4.40.4"
post_type: "LESSON"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "4"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: "Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis.html"
course_next: "Reporting-Effect-Size-Not-Just-Significance.html"
lesson_access: "pro"
catalog_blurb: "Build exact, shuffled, and paired null distributions in base R."
target_minutes: "14"
---

=== step === cover
## Permutation and Randomization Tests

<img src="www/lesson-scenes/Permutation-and-Randomization-Tests.svg" alt="Potted heirloom tomato plant beside two fertilizer label tags connected by curved swap arrows" class="lesson-scene-img">

You run trials at a botanical greenhouse, and switching your heirloom tomatoes from Compost Tea to a pricier Kelp Blend means committing a full season's supply budget. Before ordering barrels of Kelp Blend, you ran a quick 6-plot bench pilot: three plots randomly assigned to Kelp Blend and three to Compost Tea. Then you weighed the harvest from each plot in kilograms.

Every single Kelp plot outyielded every single Compost plot, averaging **2.0 kg more per plot** (15.2 kg versus 13.2 kg). You might expect a tiny, knockout p-value from a gap that clean. Yet when you run a permutation test on those 6 plots, the two-sided p-value refuses to drop below **0.10**.

How do you build a fair p-value directly from a study's own randomization, scale up when the number of possible shuffles explodes into the millions, and avoid breaking the test when plots are paired across different sunlight levels?

=== step === concept
## What the Null Hypothesis Claims

Start with the 6-plot bench pilot. Each plot produced a harvest in kilograms of heirloom tomatoes:

| Fertilizer | Plot yields (kg) | Mean (kg) |
|---|---|---|
| Kelp Blend | 14.5, 15.3, 15.8 | 15.2 |
| Compost Tea | 12.7, 13.1, 13.8 | 13.2 |

The observed gap between the two averages is **+2.0 kg per plot** (Kelp minus Compost).

Now suppose the **null hypothesis** is true: fertilizer makes zero difference to any plot's tomato harvest. Under that claim, every plot would have grown the exact same weight of tomatoes either way, and the tags "Kelp" and "Compost" are just stickers that could have landed on any three plots by the luck of the draw.

A **permutation test** (also called a **randomization test** when the labels came from random assignment in an experiment) measures how surprising +2.0 kg looks across all the ways those stickers could be reassigned. Here is the observed gap computed in R:

```r
# Compute the observed mean yield difference in the 6-plot bench pilot
kelp <- c(14.5, 15.3, 15.8)
compost <- c(12.7, 13.1, 13.8)
obs_diff <- mean(kelp) - mean(compost)
obs_diff
#> [1] 2
```

That 2 confirms the observed gap: Kelp Blend averaged 2.0 kg more heirloom tomatoes per plot than Compost Tea.

=== step === concept
## Reassigning the Labels on Paper

Under the null hypothesis, the 6 tomato weights stay fixed: `14.5, 15.3, 15.8, 12.7, 13.1, 13.8`. You simply deal 3 "Kelp" stickers to any 3 plots, give the remaining 3 plots "Compost" stickers, and recompute Kelp mean minus Compost mean.

Here are 4 of the possible ways to deal the stickers:

| Assignment | Kelp plots (kg) | Compost plots (kg) | Diff (kg) |
|---|---|---|---|
| Observed split | 14.5, 15.3, 15.8 | 12.7, 13.1, 13.8 | +2.00 |
| Swap 14.5 and 13.8 | 13.8, 15.3, 15.8 | 12.7, 13.1, 14.5 | +1.53 |
| Swap 15.3 and 13.1 | 14.5, 13.1, 15.8 | 12.7, 15.3, 13.8 | +0.53 |
| Full reverse | 12.7, 13.1, 13.8 | 14.5, 15.3, 15.8 | -2.00 |

Notice that swapping every label flips the sign of the difference from +2.00 to -2.00. In total, R's built-in combination counter gives `choose(6, 3) = 20` equally likely ways to pick 3 plots out of 6 (order does not matter), and no bell-curve assumption is needed anywhere.

=== step === quiz
## Quick Check: Reversing the Labels

Suppose the random draw had handed the three lowest-yielding plots to Kelp Blend and the three highest-yielding plots to Compost Tea. What does this expression print?

::predict {"correct":1, "gate":true, "code":"mean(c(12.7, 13.1, 13.8)) - mean(c(14.5, 15.3, 15.8))", "ok":"Right! Reversing every sticker flips Kelp minus Compost from +2 to -2, keeping the exact same distance from zero.", "no":"Look at the order of subtraction: the smaller mean (13.2) comes first, and the larger mean (15.2) is subtracted from it."}
- -2
- 2
- 0
- -1.53
::hint The mean of c(12.7, 13.1, 13.8) is 13.2, and the mean of c(14.5, 15.3, 15.8) is 15.2.

=== step === concept
## Previewing Assignments with combn()

With only 6 plots, R can list every single one of the 20 assignments in a millisecond. `combn(6, 3)` returns a 3-by-20 matrix where each column holds the three plot positions assigned to Kelp Blend.

Here are the first four columns:

```r
# Preview the first 4 of the 20 three-plot assignments
idx <- combn(6, 3)
idx[, 1:4]
#>      [,1] [,2] [,3] [,4]
#> [1,]    1    1    1    1
#> [2,]    2    2    2    2
#> [3,]    3    4    5    6
```

In `idx[, 1:4]`, the blank before the comma means all rows, so it pulls columns 1 to 4. Number the 6 plots in order: plots `1, 2, 3` are Kelp (`14.5, 15.3, 15.8` kg) and plots `4, 5, 6` are Compost (`12.7, 13.1, 13.8` kg).

Column 1 assigns plots `1, 2, 3` to Kelp (the observed split). Column 2 assigns plots `1, 2, 4` to Kelp, and the remaining columns step through every other trio of plots.

=== step === concept
## Computing All 20 Differences in a Loop

To score all 20 columns one by one, R uses three building blocks:

- **Storage vector:** `numeric(ncol(idx))` creates 20 zero placeholders, where `ncol(idx)` is the number of columns (20).
- **Loop counter:** a `for` loop repeats the same block of code once for each `j`, and `seq_len(ncol(idx))` counts `1` to `20`.
- **One concrete split:** for column 1, `kelp_idx <- idx[, 1]` holds positions `1, 2, 3`, and `yields[-kelp_idx]` drops those positions to return the yields of plots `4, 5, 6`.

Run the loop to compute all 20 mean differences:

```r
# Enumerate all 20 ways to assign 3 of the 6 plots to Kelp Blend
yields <- c(14.5, 15.3, 15.8, 12.7, 13.1, 13.8)
idx <- combn(6, 3)
perm_diffs <- numeric(ncol(idx))
for (j in seq_len(ncol(idx))) {
  kelp_idx <- idx[, j]
  perm_diffs[j] <- mean(yields[kelp_idx]) - mean(yields[-kelp_idx])
}
length(perm_diffs)
#> [1] 20
round(sort(perm_diffs), 2)
#>  [1] -2.00 -1.53 -1.07 -1.00 -0.80 -0.67 -0.53 -0.27 -0.20 -0.07  0.07  0.20
#> [13]  0.27  0.53  0.67  0.80  1.00  1.07  1.53  2.00
```

All **20** differences span from **-2.00** (the full reverse) to **+2.00** (the observed split), and our paper swaps (15.3/13.1 giving **0.53** and 14.5/13.8 giving **1.53**) sit right in the upper half of that sorted vector. That is your **exact null distribution**, built purely from the 6 observed tomato yields.

=== step === concept
## Reading the Exact Null Distribution

Plotting all 20 differences makes the bench-pilot surprise jump off the page:

<img src="www/lesson-diagrams/Permutation-and-Randomization-Tests/exact-pilot-null.svg" alt="Exact dot plot of all 20 permutation mean differences for the 6-plot tomato pilot, ranging from minus 2.00 to plus 2.00 kg per plot, with the 2 extreme assignments highlighted in ochre" class="lesson-diagram">

Because fertilizer does nothing under the null, every dot carries probability `1/20 = 0.05`. Only **1** assignment lands at +2.00 (the observed split), and **1** mirror-image assignment lands at -2.00 (the two ochre dots at the outer ends).

Even when Kelp beats Compost on every single plot, **2 / 20 = 0.10** is the smallest two-sided p-value (counting both +2.00 and -2.00) a 3-versus-3 randomization test can ever produce. That hard **resolution floor** means a tiny pilot alone can never drop below 0.10, so it can never hit the usual 0.05 cutoff.

=== step === quiz
## Check: Why the Pilot Hit 0.10

In the 6-plot bench pilot, all three Kelp Blend plots beat all three Compost Tea plots (14.5, 15.3, 15.8 kg versus 12.7, 13.1, 13.8 kg), yet the two-sided exact p-value was 0.10. Why could it not go lower?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly! With only 20 possible assignments and both +2.00 and -2.00 counting in a two-sided test, 2 / 20 = 0.10 is the mathematical floor.", "no":"Remember the p-value counts exact sticker assignments out of 20. Even the most extreme possible split has itself and its mirror image."}
- The tomato yields were too skewed for a permutation test to work.
- Only 20 label assignments exist, and 2 of them (+2.00 and -2.00) match or exceed the observed distance from zero.
- Subtracting Compost from Kelp doubled the observed gap from 1.0 kg to 2.0 kg.
- A permutation test always adds 0.05 to small-sample p-values as a safety margin.
::hint In a 3-versus-3 split, how many ways can the three highest plots end up in the same group (either Kelp or Compost)?

=== step === concept
## Computing One-Sided and Two-Sided Exact p-Values

To turn those 20 differences into a p-value, decide which directions count as extreme. A **one-sided** test (`perm_diffs >= obs_diff`) checks only the Kelp-higher direction (at least as high as `obs_diff`), while a **two-sided** test (`abs(perm_diffs) >= abs(obs_diff)`) checks both sides, catching `+2.00` and `-2.00` alike.

In R, `TRUE` counts as `1` and `FALSE` counts as `0`, so `mean()` computes the extreme count divided by `20`:

```r
# Compute exact one-sided and two-sided p-values from the 20 pilot differences
yields <- c(14.5, 15.3, 15.8, 12.7, 13.1, 13.8)
obs_diff <- mean(yields[1:3]) - mean(yields[4:6])
idx <- combn(6, 3)
perm_diffs <- numeric(ncol(idx))
for (j in seq_len(ncol(idx))) {
  kelp_idx <- idx[, j]
  perm_diffs[j] <- mean(yields[kelp_idx]) - mean(yields[-kelp_idx])
}
p_one <- mean(perm_diffs >= obs_diff)
p_two <- mean(abs(perm_diffs) >= abs(obs_diff))
c(one_sided = p_one, two_sided = p_two)
#> one_sided two_sided 
#>      0.05      0.10
```

Here, `one_sided = 0.05` counts just **1 / 20** (only the observed `+2.00` split, which you only use when the direction was chosen before seeing the data). In contrast, `two_sided = 0.10` counts **2 / 20**, catching both `+2.00` and its `-2.00` mirror image.

=== step === tryit
## Try It: Exact Test on Cherry Tomatoes

You also ran a tiny 6-plot cherry-tomato bench test: Kelp plots yielded `10.4, 11.2, 11.4` kg and Compost plots yielded `9.0, 9.5, 9.7` kg (observed gap `+1.6` kg).

Fill in the two blanks so R generates all 20 three-plot combinations with `combn()` and computes the **two-sided exact p-value** using `abs()` on both sides of the comparison.

```r
# Compute the two-sided exact permutation p-value for 6 cherry-tomato plots
yields <- c(10.4, 11.2, 11.4, 9.0, 9.5, 9.7)
obs_diff <- mean(yields[1:3]) - mean(yields[4:6])
idx <- ____(6, 3)
perm_diffs <- numeric(ncol(idx))
for (j in seq_len(ncol(idx))) {
  kelp_idx <- idx[, j]
  perm_diffs[j] <- mean(yields[kelp_idx]) - mean(yields[-kelp_idx])
}
p_exact <- mean(____(perm_diffs) >= abs(obs_diff))
p_exact
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*idx[ \\t]*(?:<-|<<-|=(?!=))[\\s\\S]*(?:\\n|;)[ \\t]*idx[ \\t]*(?:<-|<<-|=(?!=)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*p_exact[ \\t]*(?:<-|<<-|=(?!=))[\\s\\S]*(?:\\n|;)[ \\t]*p_exact[ \\t]*(?:<-|<<-|=(?!=)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*idx[ \\t]*(?:<-|=(?!=))[ \\t]*(?:utils::)?combn[(]\\s*(?:(?:x\\s*=\\s*)?(?:6L?|length[(]\\s*yields\\s*[)]|seq_along[(]\\s*yields\\s*[)]|1:6L?)\\s*,\\s*(?:m\\s*=\\s*)?3L?|m\\s*=\\s*3L?\\s*,\\s*x\\s*=\\s*(?:6L?|length[(]\\s*yields\\s*[)]|seq_along[(]\\s*yields\\s*[)]|1:6L?))\\s*[)][ \\t]*(?:#[^\\n]*)?(?=\\n|;|$))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*p_exact[ \\t]*(?:<-|=(?!=))[ \\t]*(?:(?:base::)?mean[(]\\s*(?:(?:base::)?abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:base::)?abs[(]\\s*obs_diff\\s*[)]|(?:base::)?abs[(]\\s*obs_diff\\s*[)]\\s*<=\\s*(?:base::)?abs[(]\\s*perm_diffs\\s*[)])\\s*[)]|(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_diffs\\s*[)]\\s*>=\\s*(?:base::)?abs[(]\\s*obs_diff\\s*[)]|(?:base::)?abs[(]\\s*obs_diff\\s*[)]\\s*<=\\s*(?:base::)?abs[(]\\s*perm_diffs\\s*[)])\\s*[)]\\s*/\\s*(?:length[(]\\s*perm_diffs\\s*[)]|ncol[(]\\s*idx\\s*[)]|20L?))[ \\t]*(?:#[^\\n]*)?(?=\\n|;|$))[\\s\\S]*$", "gate":true, "ok":"Nice work! combn(6, 3) lists all 20 assignments, and wrapping both sides in abs() catches both +1.6 and -1.6 for an exact p-value of 0.10.", "no":"Replace the first blank with combn and the second blank with abs so both sides measure distance from zero."}
::hint The first blank names the utils function that creates a matrix of all 3-plot combinations from 6 plots.
::hint The second blank takes the absolute value of every entry in perm_diffs before comparing it to abs(obs_diff).
::solution
```r
# Compute the two-sided exact permutation p-value for 6 cherry-tomato plots
yields <- c(10.4, 11.2, 11.4, 9.0, 9.5, 9.7)
obs_diff <- mean(yields[1:3]) - mean(yields[4:6])
idx <- combn(6, 3)
perm_diffs <- numeric(ncol(idx))
for (j in seq_len(ncol(idx))) {
  kelp_idx <- idx[, j]
  perm_diffs[j] <- mean(yields[kelp_idx]) - mean(yields[-kelp_idx])
}
p_exact <- mean(abs(perm_diffs) >= abs(obs_diff))
p_exact
```

=== step === concept
## Scaling Up to 24 Plots

To beat the 0.10 floor of a 6-plot pilot, you scale up to a full **24-plot greenhouse trial** on a uniform bench: 12 plots randomly assigned to Compost Tea and 12 to Kelp Blend.

Use the widget below to compare the two groups as boxplots or individual plot dots; in point view, only the lowest Kelp plots overlap the upper Compost dots around 14.2 to 15.1 kg. Compost averages **13.60 kg** (standard deviation 0.91), Kelp averages **15.83 kg** (standard deviation 0.99), and the observed gap is **+2.23 kg per plot**.

::widget chart-plotter {"data":[{"x":"Compost","y":11.9},{"x":"Compost","y":12.6},{"x":"Compost","y":12.9},{"x":"Compost","y":13.1},{"x":"Compost","y":13.4},{"x":"Compost","y":13.5},{"x":"Compost","y":13.7},{"x":"Compost","y":13.9},{"x":"Compost","y":14.0},{"x":"Compost","y":14.4},{"x":"Compost","y":14.7},{"x":"Compost","y":15.1},{"x":"Kelp","y":14.2},{"x":"Kelp","y":14.8},{"x":"Kelp","y":15.1},{"x":"Kelp","y":15.3},{"x":"Kelp","y":15.5},{"x":"Kelp","y":15.6},{"x":"Kelp","y":15.9},{"x":"Kelp","y":16.0},{"x":"Kelp","y":16.2},{"x":"Kelp","y":16.5},{"x":"Kelp","y":17.1},{"x":"Kelp","y":17.8}],"geoms":["boxplot","point"],"x":"fertilizer","y":"yield_kg"}

=== step === concept
## When Exact Counts Explode

Calling `combn(24, 12)` would try to build a giant table with millions of columns because the number of assignments grows explosively with sample size:

| Trial size | Assignments | Exact `combn()` feasible? |
|---|---|---|
| 6 plots (3 vs. 3) | 20 | Instant |
| 12 plots (6 vs. 6) | 924 | Still fast |
| 24 plots (12 vs. 12) | 2,704,156 | Too slow to list all |

Verify those three counts with R's `choose()` function:

```r
# Compare exact assignment counts as trial size grows
c(n6 = choose(6, 3), n12 = choose(12, 6), n24 = choose(24, 12))
#>      n6     n12     n24 
#>      20     924 2704156
```

With 2,704,156 splits, listing every single assignment is impractical. Instead of checking all of them, we can draw a large random sample of shuffles.

=== step === concept
## Drawing 2,000 Random Shuffles

A **Monte Carlo permutation test** draws a large random sample of shuffles (`B` is standard shorthand for the number of simulated shuffles; here `B = 2000`). In R, `replicate(B, { ... })` runs the code inside the curly braces `B` times and collects the last line's value from each run into one vector of 2,000 differences.

Inside each run, `sample(all_yields)` reorders the 24 yields **without replacement** so every plot appears once, putting the first 12 into Kelp and the last 12 into Compost. Run this block (`set.seed(104)` locks the random draw so your numbers match ours):

```r
# Run 2,000 random shuffles for the 24-plot greenhouse trial
kelp_24 <- c(14.2, 14.8, 15.1, 15.3, 15.5, 15.6, 15.9, 16.0, 16.2, 16.5, 17.1, 17.8)
compost_24 <- c(11.9, 12.6, 12.9, 13.1, 13.4, 13.5, 13.7, 13.9, 14.0, 14.4, 14.7, 15.1)
obs_24 <- mean(kelp_24) - mean(compost_24)
all_yields <- c(kelp_24, compost_24)
set.seed(104)
B <- 2000
perm_24 <- replicate(B, {
  shuffled <- sample(all_yields)
  mean(shuffled[1:12]) - mean(shuffled[13:24])
})
c(obs = round(obs_24, 2), min_perm = round(min(perm_24), 2), max_perm = round(max(perm_24), 2))
#>      obs min_perm max_perm 
#>     2.23    -1.67     1.72
```

Even across 2,000 random shuffles, the gaps stayed between -1.67 kg and +1.72 kg, never reaching the observed +2.23 kg trial advantage.

=== step === quiz
## Quick Check: Order the Monte Carlo Steps

Arrange these five steps to build a Monte Carlo permutation test for the 24-plot greenhouse trial from start to finish:

::reorder {"gate":true, "prompt":"Put the workflow steps in order from first to last:", "ok":"Spot on! Measure the real gap first, pool the yields under the null, shuffle and rescore B times, then turn the tail count into a p-value.", "no":"Think about the order inside R: you need obs_24 and the pooled vector before shuffling, and you must repeat shuffling B times before counting extremes."}
- Compute the observed difference between the Kelp and Compost means.
- Pool all 24 tomato yields into one vector.
- Shuffle the pooled yields without replacement and recompute the group difference.
- Repeat the shuffle-and-score step B = 2000 times with replicate().
- Count how many shuffled differences meet or beat the observed gap in magnitude.
::hint Step one records the real trial result you are testing against chance.

=== step === concept
## Viewing the 2,000-Shuffle Null Distribution

Here are those exact 2,000 shuffled differences grouped into 0.5 kg bins (from `-2.0` to `+2.0`, labeled by each bin's midpoint). Switch between `bar` and `line` to inspect how tightly the shuffles cluster around 0 kg:

::widget chart-plotter {"data":[{"x":-1.75,"y":5},{"x":-1.25,"y":88},{"x":-0.75,"y":343},{"x":-0.25,"y":579},{"x":0.25,"y":586},{"x":0.75,"y":296},{"x":1.25,"y":94},{"x":1.75,"y":9}],"geoms":["bar","line"],"x":"bin_mid","y":"shuffles"}

Across all 2,000 shuffles, the smallest difference was **-1.67 kg** and the largest was **+1.72 kg**. Not a single random shuffle reached the observed trial gap of **+2.23 kg**.

=== step === concept
## Why a Shuffle p-Value Is Never Zero

Zero of the 2,000 shuffles reached 2.23 kg. Calling that extreme count `k`, the naive fraction `k / B` prints `0 / 2000 = 0`.

Claiming `p = 0` says the observed split had zero chance under the null, even though your observed split is itself one of the 2,704,156 valid ways to assign the labels.

To keep the p-value honest, treat the **observed assignment** as one extra **equally likely** outcome alongside the `B` random draws (unlike exact `combn()` enumeration, where the observed split is already in the list). Because the observed split always matches itself (`abs(obs) >= abs(obs)`), it adds **1** to the numerator as well as **1** to the denominator:

`p = (sum(abs(perm) >= abs(obs)) + 1) / (B + 1)`

| Formula | Result (`k = 0, B = 2000`) | Valid? |
|---|---|---|
| `k / B` | `0 / 2000 = 0` | No (claims zero probability) |
| `(k + 1) / (B + 1)` | `1 / 2001 = 0.0005` | Yes (at least `1 / (B + 1)`) |

=== step === concept
## Comparing Naive and +1 p-Values in R

Run the 24-plot shuffle simulation to compare the extreme count `k`, the naive fraction `k / B`, and the honest `(k + 1) / (B + 1)` p-value side by side:

```r
# Compare naive k / B against the honest (k + 1) / (B + 1) formula
kelp_24 <- c(14.2, 14.8, 15.1, 15.3, 15.5, 15.6, 15.9, 16.0, 16.2, 16.5, 17.1, 17.8)
compost_24 <- c(11.9, 12.6, 12.9, 13.1, 13.4, 13.5, 13.7, 13.9, 14.0, 14.4, 14.7, 15.1)
obs_24 <- mean(kelp_24) - mean(compost_24)
all_yields <- c(kelp_24, compost_24)
set.seed(104)
B <- 2000
perm_24 <- replicate(B, {
  shuffled <- sample(all_yields)
  mean(shuffled[1:12]) - mean(shuffled[13:24])
})
k <- sum(abs(perm_24) >= abs(obs_24))
k
#> [1] 0
k / B
#> [1] 0
(k + 1) / (B + 1)
#> [1] 0.0004997501
```

Here `k = 0` gives `k / B = 0`, whereas `(k + 1) / (B + 1)` gives `0.0004997501` (`p = 0.0005`), strong evidence against luck without claiming zero probability.

=== step === quiz
## Quick Check: Adding the Observed Assignment

You run `B = 199` random shuffles on a greenhouse trial, and `k = 9` shuffled differences satisfy `abs(perm) >= abs(obs)`. Slide to the p-value produced by `(k + 1) / (B + 1)`.

::slider-guess {"gate":true, "min":0, "max":0.2, "step":0.005, "start":0.1, "answer":0.05, "tol":0.002, "label":"Monte Carlo p-value for k = 9 and B = 199:", "unit":"", "ok":"Exact! Adding the observed assignment gives (9 + 1) / (199 + 1) = 10 / 200 = 0.05.", "no":"Remember to add 1 to both the numerator (9 + 1) and the denominator (199 + 1) before dividing."}
::hint Numerator is k + 1 = 10; denominator is B + 1 = 200.

=== step === concept
## Two Sampling Levels and Choosing B

Before running this yourself, two quick details finish the Monte Carlo `+ 1` rule: how replacement works at two levels and how large to pick `B`.

| Level | R code | Replacement? | What it means |
|---|---|---|---|
| Inside one shuffle | `sample(all_yields)` | Without replacement | Every plot appears once per shuffle |
| Across `B` shuffles | `replicate(B, ...)` | With replacement | Two independent runs can draw the same split |

Even if a random run happens to repeat the observed split, do not skip the `+ 1`. We are not removing duplicate shuffles; we are pooling the `1` observed split together with `B` independent draws so all `B + 1` outcomes carry equal weight.

As Phipson and Smyth (2010) proved, always computing `(k + 1) / (B + 1)` keeps the long-run false-positive rate honest at or below cutoffs like `0.05`. Just as `B = 199` gave a clean `200` denominator above, many analysts pick `B = 1999` or `B = 9999` so `B + 1` lands on `2000` or `10000`.

=== step === tryit
## Try It: Monte Carlo Test with + 1

Complete the two blanks in the 24-plot greenhouse trial: shuffle `all_yields` without replacement inside `replicate()` using `sample()`, and compute `p_val` using `sum()`, `abs()`, and the `+ 1` adjustment in both the numerator and denominator from `perm_24`, `obs_diff`, and `B`.

```r
# Run 2,000 random shuffles and compute the +1 Monte Carlo p-value
kelp_24 <- c(14.2, 14.8, 15.1, 15.3, 15.5, 15.6, 15.9, 16.0, 16.2, 16.5, 17.1, 17.8)
compost_24 <- c(11.9, 12.6, 12.9, 13.1, 13.4, 13.5, 13.7, 13.9, 14.0, 14.4, 14.7, 15.1)
obs_diff <- mean(kelp_24) - mean(compost_24)
all_yields <- c(kelp_24, compost_24)
set.seed(104)
B <- 2000
perm_24 <- replicate(B, {
  shuffled <- ____(all_yields)
  mean(shuffled[1:12]) - mean(shuffled[13:24])
})
p_val <- ____
p_val
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*shuffled[ \\t]*(?:<-|<<-|=(?!=))[\\s\\S]*(?:\\n|;)[ \\t]*shuffled[ \\t]*(?:<-|<<-|=(?!=)))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*p_val[ \\t]*(?:<-|<<-|=(?!=))[\\s\\S]*(?:\\n|;)[ \\t]*p_val[ \\t]*(?:<-|<<-|=(?!=)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*shuffled[ \\t]*(?:<-|=(?!=))[ \\t]*(?:base::)?sample[(]\\s*(?:x\\s*=\\s*)?all_yields(?:\\s*,\\s*(?:(?:size\\s*=\\s*)?(?:24L?|length[(]\\s*all_yields\\s*[)])(?:\\s*,\\s*(?:replace\\s*=\\s*)?(?:FALSE|F))?|replace\\s*=\\s*(?:FALSE|F)(?:\\s*,\\s*size\\s*=\\s*(?:24L?|length[(]\\s*all_yields\\s*[)]))?))?\\s*[)][ \\t]*(?:#[^\\n]*)?(?=\\n|;|$))(?:(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*p_val[ \\t]*(?:<-|=(?!=))[ \\t]*[(]\\s*(?:(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_24\\s*[)]\\s*>=\\s*(?:base::)?abs[(]\\s*obs_diff\\s*[)]|(?:base::)?abs[(]\\s*obs_diff\\s*[)]\\s*<=\\s*(?:base::)?abs[(]\\s*perm_24\\s*[)])\\s*[)]\\s*\\+\\s*1L?|1L?\\s*\\+\\s*(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_24\\s*[)]\\s*>=\\s*(?:base::)?abs[(]\\s*obs_diff\\s*[)]|(?:base::)?abs[(]\\s*obs_diff\\s*[)]\\s*<=\\s*(?:base::)?abs[(]\\s*perm_24\\s*[)])\\s*[)])\\s*[)]\\s*/\\s*(?:[(]\\s*(?:B|2000L?|length[(]\\s*perm_24\\s*[)])\\s*\\+\\s*1L?\\s*[)]|[(]\\s*1L?\\s*\\+\\s*(?:B|2000L?|length[(]\\s*perm_24\\s*[)])\\s*[)]|2001L?)[ \\t]*(?:#[^\\n]*)?(?=\\n|;|$))|(?![\\s\\S]*(?:^|\\n|;)[ \\t]*k[ \\t]*(?:<-|<<-|=(?!=))[\\s\\S]*(?:\\n|;)[ \\t]*k[ \\t]*(?:<-|<<-|=(?!=)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*k[ \\t]*(?:<-|=(?!=))[ \\t]*(?:base::)?sum[(]\\s*(?:(?:base::)?abs[(]\\s*perm_24\\s*[)]\\s*>=\\s*(?:base::)?abs[(]\\s*obs_diff\\s*[)]|(?:base::)?abs[(]\\s*obs_diff\\s*[)]\\s*<=\\s*(?:base::)?abs[(]\\s*perm_24\\s*[)])\\s*[)][ \\t]*(?:#[^\\n]*)?(?=\\n|;|$)[\\s\\S]*(?:^|\\n|;)[ \\t]*p_val[ \\t]*(?:<-|=(?!=))[ \\t]*[(]\\s*(?:k\\s*\\+\\s*1L?|1L?\\s*\\+\\s*k)\\s*[)]\\s*/\\s*(?:[(]\\s*(?:B|2000L?|length[(]\\s*perm_24\\s*[)])\\s*\\+\\s*1L?\\s*[)]|[(]\\s*1L?\\s*\\+\\s*(?:B|2000L?|length[(]\\s*perm_24\\s*[)])\\s*[)]|2001L?)[ \\t]*(?:#[^\\n]*)?(?=\\n|;|$)))[\\s\\S]*$", "gate":true, "ok":"Well done! sample(all_yields) shuffles the 24 plots without replacement, and adding 1 to both numerator and denominator yields 0.0005 instead of an impossible zero.", "no":"Use sample(all_yields) in the first blank, and in the second blank count how many entries of abs(perm_24) are at least as large as abs(obs_diff), add 1, and divide by B + 1."}
::hint For the first blank, call the base R function that returns a random permutation of a vector without replacement.
::hint Wrap the numerator sum(...) + 1 and denominator B + 1 in parentheses so division happens last.
::solution
```r
# Run 2,000 random shuffles and compute the +1 Monte Carlo p-value
kelp_24 <- c(14.2, 14.8, 15.1, 15.3, 15.5, 15.6, 15.9, 16.0, 16.2, 16.5, 17.1, 17.8)
compost_24 <- c(11.9, 12.6, 12.9, 13.1, 13.4, 13.5, 13.7, 13.9, 14.0, 14.4, 14.7, 15.1)
obs_diff <- mean(kelp_24) - mean(compost_24)
all_yields <- c(kelp_24, compost_24)
set.seed(104)
B <- 2000
perm_24 <- replicate(B, {
  shuffled <- sample(all_yields)
  mean(shuffled[1:12]) - mean(shuffled[13:24])
})
p_val <- (sum(abs(perm_24) >= abs(obs_diff)) + 1) / (B + 1)
p_val
```

=== step === concept
## A New Greenhouse: Eight Bays, Uneven Sun

Next season, moving off the uniform bench, you run a **paired greenhouse-bay design** across 8 bays running from a shaded north end (Bay 1) to a sunny south end (Bay 8). Inside **each bay**, you flip one coin to assign Kelp Blend to one plot and Compost Tea to the other plot.

| Bay | Compost (kg) | Kelp (kg) | Diff (K - C) |
|---|---|---|---|
| 1 (shade) | 9.5 | 10.8 | +1.3 |
| 2 | 11.1 | 12.1 | +1.0 |
| 3 | 12.5 | 13.4 | +0.9 |
| 4 | 13.3 | 14.5 | +1.2 |
| 5 | 15.6 | 15.3 | -0.3 |
| 6 | 15.3 | 16.4 | +1.1 |
| 7 | 16.2 | 17.6 | +1.4 |
| 8 (sun) | 17.3 | 18.7 | +1.4 |

Kelp Blend beat Compost Tea in **7 of 8 bays**, averaging **+1.00 kg more per plot**. Notice the huge sunlight gradient: yields climb by roughly **8 kg** from Bay 1 to Bay 8!

Two observations are **exchangeable** under the null hypothesis only if swapping their labels matches how the study actually randomized them. Here, a coin was flipped *inside each bay*, never between Bay 1 and Bay 8.

=== step === concept
## What Breaks When You Shuffle Across Bays

Look what happens if you ignore the bay pairing, pool all 16 plots together, and shuffle them freely with `sample()`:

```r
# Naive unpaired shuffle across all 8 greenhouse bays (breaks pairing)
kelp_bay <- c(10.8, 12.1, 13.4, 14.5, 15.3, 16.4, 17.6, 18.7)
compost_bay <- c(9.5, 11.1, 12.5, 13.3, 15.6, 15.3, 16.2, 17.3)
all_bay <- c(kelp_bay, compost_bay)
obs_bay <- mean(kelp_bay) - mean(compost_bay)
set.seed(104)
B <- 2000
naive_null <- replicate(B, {
  shuffled <- sample(all_bay)
  mean(shuffled[1:8]) - mean(shuffled[9:16])
})
c(obs = obs_bay, min_null = round(min(naive_null), 3), max_null = round(max(naive_null), 3))
#>      obs min_null max_null 
#>    1.000   -3.700    4.125
round((sum(abs(naive_null) >= abs(obs_bay)) + 1) / (B + 1), 3)
#> [1] 0.47
```

That naive null stretches from **-3.700** to **+4.125 kg**, giving **p = 0.470** and making a clear 7-out-of-8 win look like pure noise. Shuffling across bays swaps sunny south plots (around 18 kg) with shaded north plots (around 10 kg), stuffing huge sunlight differences into the null distribution and drowning out the fertilizer gap.

=== step === quiz
## Quick Check: Spotting Broken Shuffles

Which of these shuffling plans break the exchangeability structure of the study?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Always shuffle the exact unit that was randomized: whole pairs in a paired trial, and whole clinics in a cluster-randomized trial.", "no":"Check what the study actually randomized. A shuffle is valid only when it moves labels within the same randomization unit."}
- Pooling all 16 plots from the 8-bay trial and shuffling labels across shaded and sunny bays.
- Flipping Kelp and Compost labels only inside each bay in the 8-bay trial.
- Shuffling individual patients across two hospitals when hospitals were randomized as whole clinics.
- Shuffling all 24 plots freely in a completely randomized single-bench trial.
::hint Ask yourself: could the original coin flip have actually produced this shuffled assignment?

=== step === concept
## Flipping Labels Within Each Pair

Inside any single bay, both plots get the same sunlight, so subtracting `kelp_bay - compost_bay` cancels sunlight completely. Under the null hypothesis of no fertilizer effect, swapping the two stickers inside Bay 1 simply flips its difference from `+1.3` to `-1.3`.

<img src="www/lesson-diagrams/Permutation-and-Randomization-Tests/exchangeability-shuffles.svg" alt="Comparison across all 8 greenhouse bays showing why naive cross-bay shuffling mixes sunlight into the null distribution and yields p equals 0.470, while valid within-bay sign flips cancel sunlight and yield p equals 0.0156" class="lesson-diagram">

As the diagram previews, stripping out the sunlight gradient shrinks the null dramatically and drops the p-value from `0.470` to `0.0156`. Next, let us count how many within-bay flip patterns exist and generate them in base R.

=== step === concept
## Previewing Sign Flips with expand.grid()

With 8 bays, each bay has 2 possible sign choices (`-1` or `+1`), giving `2^8 = 256` exact assignments. Here is what `expand.grid()` produces for just 2 bays (`2^2 = 4` rows of sign flips):

```r
# Preview all 4 sign-flip rows for a 2-bay paired example
expand.grid(c(-1, 1), c(-1, 1))
#>   Var1 Var2
#> 1   -1   -1
#> 2    1   -1
#> 3   -1    1
#> 4    1    1
```

Each row holds one `-1` or `+1` flip per bay, ready to multiply against the observed pair differences. Over the next few slides, we build all 256 rows and compute that 0.0156 exact p-value.

=== step === concept
## Building All 256 Sign-Flip Rows

To scale the 2-bay preview up to all 8 bays, you need 8 separate `c(-1, 1)` inputs for `expand.grid()`:

- **Why use a list:** a flat `rep(c(-1, 1), 8)` makes one 16-item vector, so `expand.grid()` gives 16 rows and 1 column. Wrapping `c(-1, 1)` inside `list()` creates 8 separate vectors (one per bay).
- **Generate all combinations:** `expand.grid(bay_choices)` pairs every bay's `-1` and `+1` choice into 256 rows and 8 columns, and `nrow()` counts those rows.

```r
# Build all 256 within-bay sign-flip combinations for 8 bays
bay_choices <- rep(list(c(-1, 1)), 8)
signs_df <- expand.grid(bay_choices)
nrow(signs_df)
#> [1] 256
```

That gives all **256** complete flip patterns across Bays 1 through 8, stored in the data frame `signs_df`.

=== step === quiz
## Quick Check: Counting Sign-Flip Rows

With 8 independent bays and 2 choices (`-1` or `+1`) per bay, how many sign-flip rows does `expand.grid()` build?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! Each bay doubles the combinations, so 2^8 = 256 sign-flip rows.", "no":"Each of the 8 bays multiplies the total count by 2 (not adds 2). Compute 2 multiplied by itself 8 times."}
- 16
- 64
- 256
- 40320
::hint Start with 2 bays (4 rows), 3 bays (8 rows), and double once for each extra bay up to 8.

=== step === concept
## Converting the Grid to a Matrix

One quick R detail sits between `signs_df` and our loop: `expand.grid()` returns a data frame, so grabbing a single row gives a 1-row data frame that `mean()` cannot average (it returns `NA`).

Converting `signs_df` with `as.matrix()` turns it into a numeric matrix so any row like `signs[1, ]` is a plain numeric vector (the blank after the comma means all 8 columns):

```r
# Convert the 256-row grid to a numeric matrix and inspect the first 3 rows
bay_choices <- rep(list(c(-1, 1)), 8)
signs_df <- expand.grid(bay_choices)
signs <- as.matrix(signs_df)
signs[1:3, ]
#>      Var1 Var2 Var3 Var4 Var5 Var6 Var7 Var8
#> [1,]   -1   -1   -1   -1   -1   -1   -1   -1
#> [2,]    1   -1   -1   -1   -1   -1   -1   -1
#> [3,]   -1    1   -1   -1   -1   -1   -1   -1
```

Row 1 is all `-1` (every bay flipped), row 2 switches only Bay 1 to `+1` (leaving Bay 1 unflipped and Bays 2 to 8 flipped), row 3 switches only Bay 2 to `+1` (leaving Bay 2 unflipped), and every row is now ready to multiply against our 8 bay differences.

=== step === concept
## Running All 256 Paired Sign Flips

Now loop over all 256 rows of `signs`, multiply row `r` by the 8 observed bay differences `diffs` bay by bay, and take the mean. `range(exact_null)` prints both the minimum and maximum of the null distribution.

No `+ 1` is needed in `k_exact / nrow(signs)` because exact enumeration already includes the observed all-`+1` flip among those 256 rows:

```r
# Enumerate all 256 exact within-bay sign flips for the 8 greenhouse bays
kelp_bay <- c(10.8, 12.1, 13.4, 14.5, 15.3, 16.4, 17.6, 18.7)
compost_bay <- c(9.5, 11.1, 12.5, 13.3, 15.6, 15.3, 16.2, 17.3)
diffs <- kelp_bay - compost_bay
obs_bay <- mean(diffs)
bay_choices <- rep(list(c(-1, 1)), 8)
signs <- as.matrix(expand.grid(bay_choices))
exact_null <- numeric(nrow(signs))
for (r in seq_len(nrow(signs))) {
  exact_null[r] <- mean(signs[r, ] * diffs)
}
k_exact <- sum(abs(exact_null) >= abs(obs_bay))
c(total = nrow(signs), extreme = k_exact)
#>   total extreme 
#>     256       4
round(k_exact / nrow(signs), 4)
#> [1] 0.0156
range(exact_null)
#> [1] -1.075  1.075
```

Only **4 of 256** flips reach at least 1.00 kg:

- All `+1` signs (no bays flipped, keeping Bay 5 at `-0.3`): **+1.00** kg.
- Flipping only Bay 5 from `-0.3` to `+0.3` (adds `0.6 / 8 = 0.075` kg): **+1.075** kg.
- Their two mirror flips (opposite signs on every bay): **-1.00** and **-1.075** kg.

The null shrinks from `[-3.70, +4.125]` down to `[-1.075, +1.075]`, and the p-value drops from **0.470** to **0.0156**.

=== step === concept
## Scaling Paired Flips with Monte Carlo

If you expanded that trial to **30 bays**, checking every sign flip would take `2^30` assignments (more than one billion). You solve that the exact same way as before: draw `B = 2000` random vectors of `-1` and `+1` flips with `sample(c(-1, 1), length(diffs), replace = TRUE)` inside `replicate()`.

Let us test that shortcut on our 8-bay trial first (where `length(diffs)` draws `8` flips, one per bay) so we can compare it directly against the exact answer. Use `replace = TRUE` because every bay flips its own independent coin, so `-1` and `+1` must both stay available for all 8 bays:

```r
# Approximate the paired sign-flip null with 2,000 random sign vectors
diffs <- c(1.3, 1.0, 0.9, 1.2, -0.3, 1.1, 1.4, 1.4)
obs_bay <- mean(diffs)
set.seed(104)
B <- 2000
mc_paired <- replicate(B, {
  flips <- sample(c(-1, 1), length(diffs), replace = TRUE)
  mean(flips * diffs)
})
k_mc <- sum(abs(mc_paired) >= abs(obs_bay))
k_mc
#> [1] 26
round((k_mc + 1) / (B + 1), 4)
#> [1] 0.0135
```

That found **26** extreme flips out of **2,000**, giving **p = 0.0135**, right beside the exact paired p-value of **0.0156** (and worlds away from the broken naive result of **0.470**).

=== step === quiz
## Check: Fill in the Randomization Rules

Fill in the three blanks to lock in the paired and Monte Carlo rules:

::fill-blank {"gate":true, "prompt":"To test a paired study, keep each pair together and flip the ___ of the within-pair difference using ___ sampling of -1 and 1, then divide (k + 1) by ___ so the p-value is never zero.", "blanks":["sign","with-replacement","B + 1"], "bank":["sign","size","with-replacement","without-replacement","B + 1","B"], "ok":"Exactly right! Independent -1 and +1 sign flips respect pairing, and dividing by B + 1 includes the observed assignment.", "no":"Check each slot: within pairs we flip signs (not sizes), each bay gets an independent coin flip (with replacement), and the denominator counts the observed data too."}
::hint In R, sample(c(-1, 1), length(diffs), replace = TRUE) uses replacement so every bay can independently pick -1 or +1.

=== step === quiz
## Check: Match Each Design to Its Shuffle

Match each greenhouse design or mistake on the left with its matching randomization strategy or consequence on the right:

::match {"gate":true, "prompt":"Pair each scenario with the right approach or outcome:", "pairs":[["6 independent bench plots (20 splits)","Exact combn() enumeration"],["24 independent plots (2.7M splits)","Monte Carlo sample() without replacement"],["8 paired greenhouse bays (256 flips)","Within-bay sign flips of -1 and 1"],["Shuffling across bays in a paired trial","Breaks exchangeability and hides the effect"]], "ok":"All four matched! Every randomization test mirrors the exact way treatments were assigned.", "no":"Match tiny counts to combn(), huge independent counts to Monte Carlo shuffling, paired bays to sign flips, and cross-bay pooling to broken exchangeability."}
::hint Notice which two scenarios involve independent plots (shuffling labels freely) versus paired bays (keeping pairs intact).

=== step === concept
## Picking the Right Randomization Test

One rule covers every design: **shuffle the exact unit that the study randomized**, then compare your observed statistic against the resulting null distribution.

| Study design | Total assignments | Base R tool | Two-sided p-value |
|---|---|---|---|
| Independent, tiny sample | Small (e.g., 20) | `combn()` + `for` loop | `mean(abs(perm) >= abs(obs))` |
| Independent, larger sample | Huge (e.g., 2.7M) | `replicate()` + `sample()` | `(k + 1) / (B + 1)` |
| Paired (2 plots per bay or block) | `2^n` (for `n` pairs, exact or MC) | `expand.grid()` or `sample(c(-1, 1), length(diffs), replace = TRUE)` | Exact count / `2^n`, or `(k + 1) / (B + 1)` |

For larger blocks (more than 2 plots per block), permute treatment labels within each block rather than using `2^n` sign flips.

Two quick guardrails to keep in mind:
- **Exchangeability still matters:** permutation tests drop the bell-curve assumption, yet they still fail if you shuffle across pairs, blocks, or clusters.
- **Test the right null:** these tests judge a "zero difference for every single plot" claim under random assignment; they cannot rescue a biased, non-random sample.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: combn (utils)](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/combn.html) for generating all combinations of a fixed size.
- [R documentation: sample (base)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html) for random permutations with and without replacement.
- [R documentation: lapply and replicate (base)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html) for repeating Monte Carlo simulations cleanly.
- [Phipson and Smyth (2010), Permutation P-values Should Never Be Zero (arXiv)](https://arxiv.org/abs/1603.05766) for the exact foundation behind `(k + 1) / (B + 1)`.
- [Ernst (2004), Permutation Methods: A Basis for Exact Inference (Statistical Science)](https://projecteuclid.org/journals/statistical-science/volume-19/issue-4/Permutation-Methods-A-Basis-for-Exact-Inference/10.1214/088342304000000396.full) for randomization designs and exchangeability.

=== step === complete
## You Built Null Distributions from Scratch

You turned real tomato-plot randomization directly into p-values without leaning on a bell-curve formula: enumerating all 20 exact splits with `combn()`, scaling to 2,000 Monte Carlo shuffles with `replicate()` and `sample()`, and keeping zero out of your p-values with `(sum(abs(perm) >= abs(obs)) + 1) / (B + 1)`.

You also saw why design dictates the shuffle: pooling across sunlit and shaded bays pushed the p-value to 0.470, while flipping labels strictly inside each bay revealed the paired signal (exact p = 0.0156, Monte Carlo p = 0.0135).
