---
title: "Confidence Intervals and P-Values Lesson 3: Simulation-Based Inference"
description: "Build a null distribution by shuffling group labels in base R to test medians on skewed data without bell-curve formulas."
keywords: "permutation test, randomization test, simulation-based inference, label shuffling, sample, replicate, base R, skewed data, median difference"
catalog_blurb: "Test skewed group gaps by shuffling labels instead of assuming bell curves."
post_type: "LESSON"
curriculum_id: "4.30.3"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "3"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_prev: "What-a-P-Value-Is-and-Is-Not.html"
course_next: "Checking-That-Your-Intervals-Actually-Cover.html"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Simulation-Based Inference

<img src="www/lesson-scenes/Inference-by-Simulation-Instead-of-Formula.svg" alt="A flat vector illustration of a carry-on security bin on conveyor rollers, an analog stopwatch, and a fanned deck of lane tag cards" class="lesson-scene-img">

You manage passenger flow at a regional airport security checkpoint. Operations wants to remodel all four carry-on lanes into a new **split-bin layout**, where three travelers load bins side by side instead of standing single file. Shutting down the checkpoint for a weekend remodel is expensive, so you ran a weekday trial: 12 morning travelers timed in the standard lane and 12 timed in the split lane, in minutes from joining the roller table to picking up their bag.

A typical traveler cleared the standard lane in roughly 4.9 minutes and the split-bin lane in about 3.2 minutes. Yet two travelers in the split-bin lane were pulled aside for secondary bag checks that lasted 12.6 and 15.1 minutes, pulling the averages nearly to a tie (5.03 vs. 4.92 minutes), and a classic two-sample `t.test()` returned `p = 0.93`.

Should you scrap the remodel, or did the wrong test hide a real speedup? By the end, you will see how shuffling group labels in base R builds a custom null distribution for lopsided wait times and medians, without leaning on any bell-curve formula.

=== step === concept
## Meet the 24 Checkpoint Wait Times

Start by putting the 24 morning wait times side by side. Each number is one traveler's total time in minutes, from stepping up to the roller table to lifting their carry-on bag off the belt.

```r
# Morning checkpoint wait times in minutes (12 travelers per lane)
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)

cat("Standard (min):", standard, "\n")
cat("Split    (min):", split, "\n")
#> Standard (min): 3.8 4.1 4.3 4.5 4.6 4.8 4.9 5.1 5.3 5.6 6.2 7.1
#> Split    (min): 2.2 2.4 2.6 2.8 2.9 3.1 3.3 3.6 4 4.4 12.6 15.1
```

Ten of the twelve split-bin travelers cleared the lane in 2.2 to 4.4 minutes, faster than three-quarters of the standard lane (8 of 12 split-bin travelers even beat the fastest standard time of 3.8 minutes). Only two travelers waited past 12 minutes because of secondary bag inspections.

=== step === widget
## Inspect Both Lanes Side by Side

Switch between `point`, `boxplot`, and `histogram` below to look at the same 24 waits three ways. Watch how the `point` view exposes the two lone delays, `boxplot` highlights the middle wait of each lane, and `histogram` pools all 24 times together so you can see the long right tail instead of a bell curve.

::widget chart-plotter {"data":[{"x":"standard","y":3.8},{"x":"standard","y":4.1},{"x":"standard","y":4.3},{"x":"standard","y":4.5},{"x":"standard","y":4.6},{"x":"standard","y":4.8},{"x":"standard","y":4.9},{"x":"standard","y":5.1},{"x":"standard","y":5.3},{"x":"standard","y":5.6},{"x":"standard","y":6.2},{"x":"standard","y":7.1},{"x":"split","y":2.2},{"x":"split","y":2.4},{"x":"split","y":2.6},{"x":"split","y":2.8},{"x":"split","y":2.9},{"x":"split","y":3.1},{"x":"split","y":3.3},{"x":"split","y":3.6},{"x":"split","y":4.0},{"x":"split","y":4.4},{"x":"split","y":12.6},{"x":"split","y":15.1}],"geoms":["point","boxplot","histogram"],"x":"lane","y":"minutes","code":{"point":"ggplot(df, aes(lane, minutes)) + geom_point(size = 2.8, alpha = 0.8)","boxplot":"ggplot(df, aes(lane, minutes)) + geom_boxplot()","histogram":"ggplot(df, aes(minutes)) + geom_histogram(bins = 8)"}}

=== step === quiz
## Quick Check: Pull of the Outliers

Before running a single summary function, predict how the two long bag-check waits (12.6 and 15.1 minutes) affect `mean(split)` compared to `median(split)`.

::predict {"correct":1, "gate":true, "code":"mean(split) vs. median(split)", "ok":"Right. Adding every wait together and dividing by 12 lets 12.6 and 15.1 pull the mean way above the middle traveler, while the median only cares about the middle two values.", "no":"Look at the top two split-bin dots. Does an average move when two values jump to 12.6 and 15.1, or does it stay put at the middle?"}
- mean(split) is much higher than median(split)
- mean(split) and median(split) are nearly equal
- mean(split) is much lower than median(split)
::hint Compare the position of the middle two sorted split-bin waits (3.1 and 3.3) with what happens when 12.6 and 15.1 enter a sum.

=== step === concept
## Why the Classic t-Test Stalls

Now compare the mean gap, the median gap, and a Welch two-sample `t.test()` (R's default) on the exact same vectors. Here we subtract `standard` from `split`, so a **negative** gap means the split-bin lane was faster.

```r
# Compare means, medians, and Welch two-sample t-test
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)

cat("Mean gap (split - std):  ", round(mean(split) - mean(standard), 2), "min\n")
cat("Median gap (split - std):", round(median(split) - median(standard), 2), "min\n")
cat("Standard mean / median:  ", mean(standard), "/", median(standard), "\n")
cat("Split mean / median:     ", round(mean(split), 2), "/", median(split), "\n")
t.test(split, standard)
#> Mean gap (split - std):   -0.11 min
#> Median gap (split - std): -1.65 min
#> Standard mean / median:   5.025 / 4.85
#> Split mean / median:      4.92 / 3.2
#>
#> 	Welch Two Sample t-test
#>
#> data:  split and standard
#> t = -0.086173, df = 12.048, p-value = 0.9327
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -2.846249  2.629582
#> sample estimates:
#> mean of x mean of y
#>  4.916667  5.025000
```

The mean gap is just `-0.11` minutes (about 7 seconds), so `t.test()` returns `p = 0.9327` and sees no signal at all. Yet the **median gap** is `-1.65` minutes (99 seconds faster for the everyday traveler).

That leaves two separate problems. First, the mean is dragged up by two secondary bag checks, so it no longer summarizes the typical wait. Second, `t.test()` uses a bell-curve formula built for means, and it has no formula at all for a difference of **medians**.

=== step === quiz
## Check What the t-Test Actually Tests

Why did `t.test(split, standard)` return `p = 0.9327` even though ten of the twelve split-bin travelers finished faster than three-quarters of the standard lane?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Two long bag checks pull the split-bin mean up to 4.92 minutes (close to 5.025), and the Welch t-test only compares means using a bell-curve approximation, not medians.", "no":"Compare the numbers tested by t.test(): it compares means (4.92 vs. 5.025 min), not medians (3.2 vs. 4.85 min)."}
- It secretly dropped the two fastest split-bin travelers to balance the lanes.
- It compares the two means (4.92 vs. 5.025), where the split-bin mean was dragged up toward the standard lane mean by two long bag checks, and cannot test medians.
- It always returns a p-value above 0.9 whenever a sample has fewer than 30 travelers.
::hint Recall the two pairs of figures: means 4.92 vs. 5.025 min, and medians 3.2 vs. 4.85 min.

=== step === concept
## Start Small: Shuffle Six Travelers

Because `t.test()` has no formula for medians, we can build our own reference distribution by shuffling lane labels instead. To see how one shuffle works, start small with just **six** morning waits: three from standard (4.1, 4.6, 5.1) and three from split (2.4, 2.9, 3.6). Here the observed median gap (`split - standard`) is `2.9 - 4.6 = -1.7` minutes.

Suppose for a moment that lane layout truly made **zero difference**. Then each traveler's wait time would have been the exact same number no matter which lane they entered. In other words, the `"std"` (short for `standard`) and `"split"` tags would just be arbitrary stickers.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/label-shuffle.svg" alt="Six fixed traveler wait times with original lane tags above and one shuffled assignment of the same six tags below, changing the median gap from -1.7 to +1.0 minutes" class="lesson-diagram">

Notice in the diagram that shuffling those six tags flips the median gap all the way from `-1.7` minutes to `+1.0` minute, without changing a single wait time.

=== step === concept
## Naming the Label-Shuffling Method

That "lane layout changes nothing" assumption is the **null hypothesis**, and shuffling the tags across fixed wait times gives you a fake dataset from a world where the null hypothesis is true.

Repeat that shuffle many times to build a **null distribution** of chance gaps, and you have a **permutation test** (also called a **randomization test**). Notice you never had to assume a bell curve or look up a formula.

| Term | Meaning in this checkpoint trial |
|---|---|
| **Null hypothesis** | Lane layout changes nothing, so each traveler keeps the same wait time under either tag. |
| **Null distribution** | The collection of median gaps produced by shuffling lane tags across fixed waits many times. |
| **Permutation test** (randomization test) | Comparing your observed gap against that shuffled null distribution, with no bell-curve formula. |

Next, let's run one shuffle of those six travelers in R and watch the median gap jump by chance.

=== step === concept
## Try One Shuffle in R

In base R, `sample(x)` with no extra arguments reorders every element of `x`, **without replacement** (each tag is dealt once, never duplicated), keeping all six wait times and both 3-and-3 group sizes untouched. Putting `set.seed(12)` right before `sample(tiny_labels)` locks R's random number generator so you get the exact same single shuffle every time you run the block.

```r
# Shuffle lane tags once across six morning travelers
tiny_waits  <- c(4.1, 4.6, 5.1, 2.4, 2.9, 3.6)
tiny_labels <- c("standard", "standard", "standard", "split", "split", "split")
tiny_obs    <- median(tiny_waits[tiny_labels == "split"]) -
  median(tiny_waits[tiny_labels == "standard"])
set.seed(12)
shuf     <- sample(tiny_labels)
shuf_gap <- median(tiny_waits[shuf == "split"]) -
  median(tiny_waits[shuf == "standard"])
cat("Observed gap:", tiny_obs, "min | Shuffled gap:", shuf_gap, "min\n")
#> Observed gap: -1.7 min | Shuffled gap: 1.7 min
```

Here, the random shuffle from `set.seed(12)` happens to be a different ordering than the diagram's `+1.0` minute example: it flips the median gap from `-1.7` minutes to `+1.7` minutes without altering a single wait time (two slides ahead, you will see its shuffled lane tags printed as Shuffle 1).

=== step === quiz
## Check What Shuffling Holds Fixed

Complete the rule describing what one label shuffle does under the null hypothesis.

::fill-blank {"gate":true, "prompt":"Under the null hypothesis, shuffling keeps every wait time fixed while randomly reassigning the ___, building a ___ distribution with no bell-curve assumption.", "blanks":["lane labels","null"], "bank":["lane labels","null","wait times","normal","p-value"], "ok":"Spot on. The wait times never change or disappear; only the lane labels move, giving you a reference distribution generated straight from the null hypothesis.", "no":"Think about what moves in sample(tiny_labels) and what world that shuffle represents."}
::hint Check which vector went inside sample() and which hypothesis says the two lanes behave identically.

=== step === concept
## Repeat Four Shuffles in R

Now repeat that exact six-traveler shuffle four times in base R using two short helpers:
- `for (i in 1:4)` repeats the braced block four times, with `i` numbering shuffles `1` to `4`.
- `paste(shuf, collapse = ", ")` joins the six shuffled tags with commas purely for printing.

```r
# Shuffle lane tags across six morning travelers
tiny_waits  <- c(4.1, 4.6, 5.1, 2.4, 2.9, 3.6)
tiny_labels <- c("standard", "standard", "standard", "split", "split", "split")

tiny_obs <- median(tiny_waits[tiny_labels == "split"]) -
  median(tiny_waits[tiny_labels == "standard"])
cat("Observed median gap:", tiny_obs, "min\n")

set.seed(12)
for (i in 1:4) {
  shuf <- sample(tiny_labels)
  gap  <- median(tiny_waits[shuf == "split"]) -
    median(tiny_waits[shuf == "standard"])
  cat("Shuffle", i, "gap:", gap, "min | labels:", paste(shuf, collapse = ", "), "\n")
}
#> Observed median gap: -1.7 min
#> Shuffle 1 gap: 1.7 min | labels: standard, split, split, standard, standard, split
#> Shuffle 2 gap: 1.7 min | labels: split, split, split, standard, standard, standard
#> Shuffle 3 gap: 1 min | labels: standard, split, split, standard, split, standard
#> Shuffle 4 gap: -0.5 min | labels: standard, split, standard, standard, split, split
```

Shuffles 1 and 2 both hit `+1.7` minutes (Shuffle 2 swaps the two groups cleanly), Shuffle 3 hits `+1.0`, and Shuffle 4 lands at `-0.5`. Because just four random draws bounce from -0.5 to +1.7 minutes by luck, we need thousands of shuffles on all 24 travelers to see how rare an observed gap really is.

=== step === concept
## Scale Up to 4,999 Shuffles

Now run the exact same label shuffle on all 24 morning travelers, repeated **4,999 times**. Why 4,999 instead of 5,000? In a moment, we will include our real observed lane assignment alongside the 4,999 shuffles, giving `4,999 + 1 = 5,000` total arrangements and clean decimal p-values.

Two quick base R helpers do the heavy lifting below:
- `rep(x, 12)` repeats a lane label 12 times so both groups keep their original size.
- Given a repeat count `B`, `replicate(B, { ... })` runs the braced block `B` times and collects each block's last line into one numeric vector (`null_gaps`).

Notice the two long bag-check waits (`12.6` and `15.1`) stay inside `waits` on every shuffle; nothing is deleted or clipped.

```r
# Build a null distribution of median gaps with 4,999 label shuffles
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
obs_gap  <- median(waits[labels == "split"]) - median(waits[labels == "standard"])

set.seed(2026)
B <- 4999
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

cat("Observed median gap:", obs_gap, "min\n")
cat("Shuffled range:     ", min(null_gaps), "to", max(null_gaps), "min\n")
#> Observed median gap: -1.65 min
#> Shuffled range:      -2 to 1.85 min
```

Across all 4,999 random relabelings, the median gaps spanned from `-2` to `+1.85` minutes, putting `-1.65` near the low edge of the range, though min and max alone cannot show how rarely shuffles land that low.

=== step === concept
## Read the Middle 90% of Chance Gaps

The full min-to-max range only shows the two most extreme shuffles out of 4,999. To see where typical chance gaps land, call `quantile(null_gaps, c(0.05, 0.95))` to pull the 5th and 95th percentiles.

```r
# Find the middle 90% band of the 4,999 shuffled median gaps
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
obs_gap  <- median(waits[labels == "split"]) - median(waits[labels == "standard"])

set.seed(2026)
B <- 4999
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

cat("Observed median gap:", obs_gap, "min\n")
cat("Middle 90% of null: ", quantile(null_gaps, c(0.05, 0.95)), "\n")
#> Observed median gap: -1.65 min
#> Middle 90% of null:  -1 0.95
```

Look how sharply our observed `-1.65` minute gap stands out: about 90% of random shuffles landed between `-1.00` and `+0.95` minutes, putting `-1.65` well outside that middle band even with `12.6` and `15.1` sitting in the pool.

Keep in mind that shuffling is not magic if you pick the wrong summary. Swapping `median` back to `mean` still lets the two bag checks pull the observed gap near zero (-0.11 min), and shuffled mean gaps swing wider whenever 12.6 and 15.1 land in the same group, hiding the typical speedup.

=== step === quiz
## Put the Shuffle Steps in Order

Arrange the five steps of a two-group simulation test from first to last.

::reorder {"gate":true, "prompt":"Order the five steps of the shuffle workflow (next you will build the loop, then turn the final count into a p-value):", "ok":"That is the full recipe: pool values with their original lane labels, measure the real gap, shuffle labels once, repeat B times to form the null distribution, and count how often pure shuffling matches or beats the real gap.", "no":"Start by pooling all wait times and lane labels into one dataset before computing the observed gap or touching sample()."}
- Combine all wait times into one vector alongside their original lane labels
- Compute the observed group gap using your chosen statistic (here, median difference)
- Shuffle the lane labels without replacement using sample() and recompute the gap
- Repeat that shuffle B times inside replicate() to build null_gaps
- Count how many shuffled gaps are at least as extreme as the observed gap
::hint First combine the wait times and labels, then compute the observed gap before any random shuffling, and count extreme results only after all B shuffles finish.

=== step === tryit
## Try It: Build the Shuffle Loop

Complete the two blanks (`____`) below so `replicate()` shuffles `labels` without replacement and subtracts the shuffled `standard` median from the shuffled `split` median. Then run the code to inspect `summary(null_gaps)` (min, quartiles, median, mean, and max). Notice the median and mean of `summary(null_gaps)` sit right near 0.

```r
# Build the null distribution of shuffled median gaps
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
B        <- 4999

set.seed(2026)
null_gaps <- replicate(B, {
  shuf <- sample(____)
  median(waits[shuf == "split"]) - median(waits[shuf == ____])
})

summary(null_gaps)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_gaps[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*null_gaps[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shuf[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shuf[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_gaps[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:base::)?set\\.seed[ \\t]*[(][ \\t]*[0-9]+L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)[ \\t]*4999L?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_gaps[ \\t]*(?:<-|=)[ \\t]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?B\\b[ \\t]*,[ \\t]*(?:expr[ \\t]*=[ \\t]*)?[{](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*shuf[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?labels(?:[ \\t]*,[ \\t]*(?:(?:size[ \\t]*=[ \\t]*)?(?:length[ \\t]*[(][ \\t]*labels[ \\t]*[)]|24L?)(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?|replace[ \\t]*=[ \\t]*(?:FALSE|F)))?[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)](?:[ \\t]*(?:;[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)\\1)?|(?:base::)?return[ \\t]*[(][ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*(?:;[ \\t]*)?(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?[}](?:[ \\t]*,[ \\t]*(?:simplify[ \\t]*=[ \\t]*)?(?:TRUE|T|\"array\"|'array'))?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_gaps[ \\t]*(?:<-|=)[ \\t]*(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?4999L?\\b[ \\t]*,[ \\t]*(?:expr[ \\t]*=[ \\t]*)?[{](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*shuf[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?labels(?:[ \\t]*,[ \\t]*(?:(?:size[ \\t]*=[ \\t]*)?(?:length[ \\t]*[(][ \\t]*labels[ \\t]*[)]|24L?)(?:[ \\t]*,[ \\t]*(?:replace[ \\t]*=[ \\t]*)?(?:FALSE|F))?|replace[ \\t]*=[ \\t]*(?:FALSE|F)))?[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)](?:[ \\t]*(?:;[ \\t]*(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?|(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)\\2)?|(?:base::)?return[ \\t]*[(][ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*[)]|(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']split[\"']|[\"']split[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]\\s*-\\s*(?:stats::)?median[ \\t]*[(][ \\t]*waits[ \\t]*[[][ \\t]*(?:shuf[ \\t]*==[ \\t]*[\"']standard[\"']|[\"']standard[\"'][ \\t]*==[ \\t]*shuf)[ \\t]*\\](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*(?:;[ \\t]*)?(?:(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?[}](?:[ \\t]*,[ \\t]*(?:simplify[ \\t]*=[ \\t]*)?(?:TRUE|T|\"array\"|'array'))?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Nice work. You shuffled the labels vector without replacement and computed split minus standard medians across all 4,999 shuffles.","no":"Replace the first blank with the tag vector (labels), and the second blank with the quoted comparison lane name (\"standard\")."}
::hint Shuffle the tags, not waits, so shuf == "split" and shuf == "standard" still match lane names.
::hint Put quotes around the second lane name: "standard".
::solution
```r
# Build the null distribution of shuffled median gaps
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
B        <- 4999

set.seed(2026)
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

summary(null_gaps)
```

=== step === concept
## Read Both Tails of the Null

Now that you have built `null_gaps` yourself, here is a plot of all 4,999 shuffled median gaps from `set.seed(2026)`. The histogram peaks right around `0` minutes, because randomly mixed lanes usually produce nearly equal medians.

<img src="www/lesson-diagrams/Inference-by-Simulation-Instead-of-Formula/permutation-null.svg" alt="Histogram of 4,999 shuffled median gaps centered at 0, with dashed lines at -1.65 and +1.65 minutes and amber tail counts of 11 on the left and 6 on the right" class="lesson-diagram">

To turn that picture into a **two-sided simulated p-value**, we count shuffles at least `1.65` minutes away from `0` in **either** direction: `abs(null_gaps) >= abs(obs_gap)` (where `obs_gap = -1.65`). Checking both tails ensures you do not narrow the test to only the negative side after seeing the data.

In the amber regions above, 11 shuffles fall at or below -1.65 and 6 land at or above +1.65. Together that gives 11 + 6 = 17 extreme shuffles; call that total count k (k = 17).

=== step === concept
## Why 11 Left and 6 Right?

Our 4,999 shuffles are only a random sample from all possible ways to deal 12 standard and 12 split tags across the 24 travelers, so random luck makes the two tail counts slightly uneven (11 left vs. 6 right).

Across every possible 12-and-12 assignment, swapping every split and standard tag flips each gap's sign (just like Shuffle 2 earlier flipped -1.7 to +1.7), so that complete distribution is symmetric around 0 even when the wait times are skewed.

| View | Symmetry of Tail Counts |
|---|---|
| 4,999 random shuffles | Slightly uneven by chance (11 left vs. 6 right) |
| All possible 12-and-12 swaps | Symmetric around 0 (every swap flips sign) |

=== step === concept
## Why We Add One to Both Counts

Your real lane assignment is one more valid arrangement alongside the 4,999 shuffles, making `4,999 + 1 = 5,000` total. Because the observed gap (`-1.65` min) is obviously at least as extreme as itself, it also adds `1` to the extreme count: `17 + 1 = 18` out of `5,000`, giving `p = 0.0036`.

In general, we compute `(k + 1) / (B + 1)` instead of `k / B`. Adding `1` to both top and bottom counts your **actually observed** labeling as one valid arrangement out of `B + 1` total arrangements.

Even if `k = 0` out of `4,999` shuffles, your real data is still `1` arrangement out of `5,000`, so `p = 0.0002`, never `0`.

| Scenario | Extreme shuffles (`k`) | Shuffles (`B`) | Plus-one fraction | Simulated p-value |
|---|---|---|---|---|
| Observed morning trial | 17 | 4,999 | 18 / 5,000 | 0.0036 |
| Zero-extreme case | 0 | 4,999 | 1 / 5,000 | 0.0002 |

=== step === quiz
## Quick Check: Plus-One Probability

Suppose you run `B = 99` shuffles and `k = 19` of them land at least as far from zero as your observed gap. What is the two-sided simulated p-value, expressed as a percent?

::slider-guess {"gate":true, "min":0, "max":40, "step":1, "start":10, "answer":20, "tol":1, "label":"Two-sided p-value (k = 19, B = 99)", "unit":"%", "ok":"Exactly 20%. Adding 1 to both k and B gives (19 + 1) / (99 + 1) = 20 / 100 = 0.20.", "no":"Remember to include the observed labeling by adding 1 to both k and B before dividing."}
::hint Compute (k + 1) / (B + 1), then multiply by 100 to read it as a percent.

=== step === concept
## Compute the Two-Sided P-Value

In R, `abs(null_gaps) >= abs(obs_gap)` produces a vector of `TRUE` and `FALSE` values, and `sum()` counts `TRUE` as `1` and `FALSE` as `0`. Let's count the left tail, the right tail, and their total `k` for `set.seed(2026)`.

```r
# Count two-sided extreme shuffles for set.seed(2026)
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
obs_gap  <- median(waits[labels == "split"]) - median(waits[labels == "standard"])
B        <- 4999

set.seed(2026)
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

k_left  <- sum(null_gaps <= -abs(obs_gap))
k_right <- sum(null_gaps >= abs(obs_gap))
k       <- sum(abs(null_gaps) >= abs(obs_gap))
p_val   <- (k + 1) / (B + 1)

cat("Left tail (<= -1.65):", k_left, "\n")
cat("Right tail (>= 1.65):", k_right, "\n")
cat("Total extreme k:     ", k, "\n")
cat("Simulated p-value:   ", p_val, "\n")
#> Left tail (<= -1.65): 11
#> Right tail (>= 1.65): 6
#> Total extreme k:      17
#> Simulated p-value:    0.0036
```

Only `17` of `4,999` shuffles landed at least `1.65` minutes from zero (`11` at or below `-1.65`, `6` at or above `+1.65`), giving `p = (17 + 1) / (4,999 + 1) = 0.0036`. In plain terms, if lane layout truly made zero difference, a gap at least this large in either direction would appear in only about 18 out of every 5,000 random relabelings.

=== step === concept
## Check Stability Across Random Seeds

One simulation depends on one random seed, so check whether a different seed changes the conclusion. Here we rerun the same `4,999` shuffles with three extra seeds (`7`, `99`, and `314`).

```r
# Verify p-value stability across three extra random seeds
standard <- c(3.8, 4.1, 4.3, 4.5, 4.6, 4.8, 4.9, 5.1, 5.3, 5.6, 6.2, 7.1)
split    <- c(2.2, 2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.6, 4.0, 4.4, 12.6, 15.1)
waits    <- c(standard, split)
labels   <- c(rep("standard", 12), rep("split", 12))
obs_gap  <- median(waits[labels == "split"]) - median(waits[labels == "standard"])
B        <- 4999

for (s in c(7, 99, 314)) {
  set.seed(s)
  ng <- replicate(B, {
    shuf <- sample(labels)
    median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
  })
  kk <- sum(abs(ng) >= abs(obs_gap))
  cat("Seed", s, "-> k =", kk, "| p =", (kk + 1) / (B + 1), "\n")
}
#> Seed 7 -> k = 25 | p = 0.0052
#> Seed 99 -> k = 16 | p = 0.0034
#> Seed 314 -> k = 19 | p = 0.004
```

Across all three extra seeds, the p-value moves only slightly between `0.0034` and `0.0052`, so the takeaway holds: a `-1.65` minute typical speedup would be very rare under pure relabeling.

Keep `B` large and report the seed you used so someone else can reproduce the exact number. Still, before remodeling all four lanes, operations should check whether those two long bag checks were random bad luck or caused by the new bin layout itself.

=== step === tryit
## Try It: Score a Quieter Afternoon

Now practice computing the p-value yourself on a second, quieter trial where the two lanes look much closer, so you can contrast a clear signal with a noisy null result. On Tuesday afternoon, traffic was lighter and you timed 9 travelers per lane.

The loop already builds `null_gaps` from `B = 1999` shuffles. Fill in the two blanks (`____`) to count two-sided extreme shuffles `k` using `abs()`, then calculate the plus-one simulated p-value `p_val`.

```r
# Tuesday afternoon checkpoint check (9 travelers per lane)
tue_std <- c(3.4, 3.6, 3.9, 4.0, 4.3, 4.6, 4.8, 5.2, 11.4)
tue_spl <- c(3.1, 3.3, 3.7, 3.8, 4.1, 4.2, 4.7, 5.0, 10.8)
waits   <- c(tue_std, tue_spl)
labels  <- c(rep("standard", 9), rep("split", 9))
obs_gap <- median(waits[labels == "split"]) - median(waits[labels == "standard"])
B       <- 1999

set.seed(101)
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

k     <- ____
p_val <- ____
cat("Observed gap:", obs_gap, "min | k =", k, "| p =", p_val, "\n")
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*k[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*k[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_val[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_gaps[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bk\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*k[ \\t]*(?:<-|=)(?![=])|(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)[ \\t]*(?:1999L?|[(][ \\t]*(?:1999L?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*k[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*<=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)]|null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*<=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)]|null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*<=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)]|null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*<=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)]|null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*\\|[ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*>=[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)]|[(][ \\t]*null_gaps[ \\t]*<=[ \\t]*-[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*obs_gap[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_val[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*k)[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:B[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*B|1999L?[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*1999L?|(?:base::)?length[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*2000L?[ \\t]*[)]|2000L?)|[(][ \\t]*(?:[(][ \\t]*(?:k[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*k)[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:B[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*B|1999L?[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*1999L?|(?:base::)?length[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)][ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*null_gaps[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*2000L?[ \\t]*[)]|2000L?))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done. You got k = 1576 and p = 0.7885: on a quiet afternoon, a -0.2 minute median gap looks completely ordinary under random relabeling.","no":"Use sum(abs(null_gaps) >= abs(obs_gap)) for k, and (k + 1) / (B + 1) for p_val."}
::hint Count TRUE values with sum(), comparing abs(null_gaps) >= abs(obs_gap).
::hint Put parentheses around both numerator and denominator: (k + 1) / (B + 1).
::solution
```r
# Tuesday afternoon checkpoint check (9 travelers per lane)
tue_std <- c(3.4, 3.6, 3.9, 4.0, 4.3, 4.6, 4.8, 5.2, 11.4)
tue_spl <- c(3.1, 3.3, 3.7, 3.8, 4.1, 4.2, 4.7, 5.0, 10.8)
waits   <- c(tue_std, tue_spl)
labels  <- c(rep("standard", 9), rep("split", 9))
obs_gap <- median(waits[labels == "split"]) - median(waits[labels == "standard"])
B       <- 1999

set.seed(101)
null_gaps <- replicate(B, {
  shuf <- sample(labels)
  median(waits[shuf == "split"]) - median(waits[shuf == "standard"])
})

k     <- sum(abs(null_gaps) >= abs(obs_gap))
p_val <- (k + 1) / (B + 1)
cat("Observed gap:", obs_gap, "min | k =", k, "| p =", p_val, "\n")
```

=== step === concept
## What Shuffling Solves (and What Needs Judgment)

Simulation removes the bell-curve requirement, not the need for careful judgment. Notice in the Tuesday afternoon run that `p = 0.7885` tells you the `-0.2` minute gap is consistent with chance; it does **not** prove the two lanes have zero difference at all.

| What shuffling handles well | What still needs your judgment |
|---|---|
| Skewed wait times and extreme delays kept inside the pool | Checking whether a new layout actually causes more secondary delays |
| Non-standard statistics like median differences | Picking your statistic (median vs. mean) before peeking at p-values |
| Avoiding normal or t bell-curve formulas | Making sure travelers are independent, not the same person timed twice |

=== step === concept
## Check Spread and Tails, Not Just Medians

There is one more subtle limit worth knowing before you trust a label-shuffling test: what zero difference actually means when you shuffle labels.

Suppose two lanes actually share the exact same long-run median wait of 4.0 minutes, yet Lane A stays tight (3.5 to 4.5 min) while Lane B swings from 2.0 to 15.0 min.

| Lane | True Median | Wait Range |
|---|---|---|
| Lane A (tight) | 4.0 min | 3.5 to 4.5 min |
| Lane B (wide) | 4.0 min | 2.0 to 15.0 min |

Here is one small 6-per-lane draw from those two lanes:

| Lane | Six Observed Waits | Sample Median |
|---|---|---|
| Lane A (tight) | 3.7, 3.8, 3.9, 4.1, 4.2, 4.4 | 4.0 min |
| Lane B (wide) | 2.1, 2.4, 2.8, 3.2, 8.0, 14.5 | 3.0 min |

By chance, four of Lane B's six waits fell below `4.0`, giving an observed gap (`Lane B - Lane A`) of `-1.0` min.

=== step === concept
## Why Shuffling Pins Both Medians Near 4.0

In a typical 6-and-6 shuffle, each shuffled group gets three tight Lane A waits plus a mix of Lane B waits:

| Shuffled Group | Six Mixed Waits | Sample Median |
|---|---|---|
| Shuffled Group 1 | 2.1, 2.8, 3.7, 3.9, 4.2, 14.5 | 3.8 min |
| Shuffled Group 2 | 2.4, 3.2, 3.8, 4.1, 4.4, 8.0 | 3.95 min |

That leaves a shuffled gap (`Group 1 - Group 2`) of only `-0.15` min.

Pooling shares Lane A's tight `3.5 to 4.5` min waits across both shuffled groups, pinning both shuffled medians close to `4.0`. Meanwhile, the real Lane B holds none of those tight waits and can swing far above or below 4.0, making its `-1.0` min gap look unusually extreme.

=== step === quiz
## Why Did the Shuffled Medians Stay Close?

Why did both shuffled medians stay near 4.0 minutes even though the real Lane B sample had a median of 3.0?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Pooling shares the tight 3.5 to 4.5 minute waits from Lane A across both shuffled groups, which pins both shuffled medians close to 4.0 while the real Lane B drifts freely.", "no":"Nothing is dropped during a shuffle, and six values per lane can still vary widely. Look at where the tight Lane A waits go once both lanes are pooled."}
- Shuffling drops extreme waits like 14.5 before computing medians.
- Pooling mixes Lane A tight 3.5 to 4.5 waits into both shuffled groups, anchoring both medians near 4.0.
- Six travelers per lane is too few for any shuffle to differ from 4.0.
::hint Compare the six values inside each shuffled group: each group holds three tight waits between 3.5 and 4.5 minutes.

=== step === concept
## Report Spread Alongside the P-Value

As a result, shuffling can return small false-alarm p-values (such as `p < 0.05`) more often than 5% of the time even when both true medians tie at 4.0.

That reveals one key limit: shuffling tests whether both groups share the exact same **overall distribution** of waits (center, spread, and tails), not just the same median.

If one lane has wider spread or triggers more secondary bag checks, report those raw delays alongside your simulated p-value and observed median gap so operations can weigh both the typical speedup and the secondary-check risk.

| What to Report | Morning Checkpoint Example |
|---|---|
| Median gap and p-value | -1.65 min, p = 0.0036 |
| Spread and raw delays | 12.6 and 15.1 min secondary bag checks |

=== step === quiz
## Match Each Line to Its Job

Pair each piece of base R code with the exact role it plays in the permutation test.

::match {"gate":true, "prompt":"Match each line of R code to what it does:", "pairs":[["sample(labels)","Reorders lane tags without replacement"],["replicate(B, ...)","Repeats one shuffle B times into a vector"],["abs(null_gaps) >= abs(obs_gap)","Flags extreme gaps in either direction"],["(k + 1) / (B + 1)","Includes the observed labeling so p is never 0"]],"ok":"Every piece fits cleanly: sample() builds one null draw, replicate() collects B of them, abs() keeps the test two-sided, and plus-one includes your real data.", "no":"Look closely at what each function returns: a shuffled tag vector, a numeric vector of length B, a TRUE/FALSE check, or a tail probability."}
::hint Start with sample(labels): it acts on the group tags once, before replicate() repeats it.

=== step === quiz
## Check Which Claims Hold Up

Select every TRUE statement about simulation-based label-shuffling tests and how to read their p-values.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Right. Label shuffling avoids normality, works for medians (and other statistics), and keeps a large p-value honest without claiming zero true difference.", "no":"Check the two myths: shuffling never deletes extreme values, and a large p-value (like 0.7885) only means the data fits chance, not that the lanes are proven identical."}
- Shuffling labels builds a null distribution without assuming the data follow a bell curve.
- A permutation test works by deleting extreme delays before recomputing the medians.
- The exact same shuffling loop can test means, medians, or any other group gap you choose.
- Changing set.seed() shifts the simulated p-value slightly, so report the seed and check a large B.
- Tuesday's p = 0.7885 proves the two lanes are truly identical during light traffic.
::hint Three of the five statements are true; look carefully at what happens to the 12.6 and 15.1 minute waits and what a large p-value can prove.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Phipson and Smyth (2010), Permutation P-values Should Never Be Zero](https://arxiv.org/abs/1603.05766)
- [ModernDive, Chapter 9: Hypothesis Testing](https://moderndive.com/v2/09-hypothesis-testing.html)
- [R Documentation: sample](https://stat.ethz.ch/R-manual/R-devel/library/base/html/sample.html)
- [R Documentation: replicate and lapply](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html)

=== step === complete
## Well Done

You can now explain why shuffling group labels under the null hypothesis builds an honest reference distribution for skewed data and median differences without relying on bell-curve formulas. You also completed and ran reproducible two-group permutation tests in base R with `set.seed()`, `sample()`, `replicate()`, `abs()`, and the plus-one formula `(k + 1) / (B + 1)`. Using those tools, you interpreted both a clear morning gap (`-1.65` min, `p = 0.0036`) and a quiet afternoon (`-0.2` min, `p = 0.7885`).
