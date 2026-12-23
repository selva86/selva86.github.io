---
title: "Choosing Statistical Tests Lesson 3: Wilcoxon and Kruskal-Wallis Rank Tests"
description: "Learn how converting skewed or outlier-heavy data into ranks powers Wilcoxon rank-sum, Wilcoxon signed-rank, and Kruskal-Wallis tests in base R stats."
post_type: "LESSON"
curriculum_id: "4.40.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "3"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: "Checking-Assumptions-and-What-Breaks-Them.html"
course_next: "Permutation-and-Randomization-Tests.html"
catalog_blurb: "Compare skewed groups with rank tests when means mislead."
target_minutes: "12"
---

=== step === cover
## Wilcoxon and Kruskal-Wallis Rank Tests

<img src="www/lesson-scenes/Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis.svg" alt="Flat editorial illustration of a striped traffic cone, ascending rank blocks, and a public-works clipboard" class="lesson-scene-img">

You are a city public-works operations analyst reviewing pothole-repair wait times across three districts: North, East, and South. You also tracked before-and-after waits on 12 arterial corridors after launching a rapid-dispatch crew, and your director wants to know which crews actually need more budget and whether the rapid-dispatch crew sped up repairs.

Most potholes get patched in 10 to 30 hours, but a few severe sinkhole closures take 120 to 180 hours. When you run a standard t-test comparing North to East, North looks slower (mean 31.5 hours versus 26.8 hours, p = 0.78), even though 9 of North's 10 repairs finished faster than every single East repair.

One 180-hour sinkhole dragged the mean past East's mean. How do you compare skewed, outlier-heavy groups reliably in base R without letting one extreme closure hijack the verdict?

=== step === concept
## First Look at the Three Districts

Before running any test, inspect all 30 pothole-repair wait times (10 per district). Toggle between `boxplot`, `point`, and `histogram` below. In the boxplot and point views, the two sinkhole closures in North (180 h) and South (145 h) squash the typical 10 to 42 hour repairs against the bottom of the chart. In the histogram, those two extreme bars sit stranded far to the right.

::widget chart-plotter {"data":[{"x":"North","y":10},{"x":"North","y":12},{"x":"North","y":13},{"x":"North","y":14},{"x":"North","y":15},{"x":"North","y":16},{"x":"North","y":17},{"x":"North","y":18},{"x":"North","y":20},{"x":"North","y":180},{"x":"East","y":21},{"x":"East","y":22},{"x":"East","y":24},{"x":"East","y":25},{"x":"East","y":26},{"x":"East","y":27},{"x":"East","y":29},{"x":"East","y":30},{"x":"East","y":31},{"x":"East","y":33},{"x":"South","y":18},{"x":"South","y":22},{"x":"South","y":24},{"x":"South","y":24},{"x":"South","y":28},{"x":"South","y":30},{"x":"South","y":34},{"x":"South","y":38},{"x":"South","y":42},{"x":"South","y":145}],"geoms":["boxplot","point","histogram"],"x":"district","y":"hours","code":{"boxplot":"ggplot(waits, aes(factor(district, levels = c(\"North\", \"East\", \"South\")), hours)) +\n  geom_boxplot() +\n  labs(x = \"district\")","point":"ggplot(waits, aes(factor(district, levels = c(\"North\", \"East\", \"South\")), hours)) +\n  geom_point() +\n  labs(x = \"district\")","histogram":"ggplot(waits, aes(hours)) +\n  geom_histogram(bins = 8)"}}

The boxes tell the real story at a glance: typical waits climb from North to East to South, while two rare sinkholes stretch the vertical scale up to 180 hours.

=== step === concept
## Why One Sinkhole Blinds the t-Test

Now compare the mean, median, and standard deviation of North and East alongside a Welch two-sample `t.test()`. Run the block to see the numbers side by side.

```r
# Compare mean, median, SD, and Welch t-test for North vs East repairs
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
round(c(north_mean = mean(north), north_med = median(north), north_sd = sd(north)), 2)
round(c(east_mean = mean(east), east_med = median(east), east_sd = sd(east)), 2)
t.test(north, east)
#> north_mean  north_med   north_sd 
#>      31.50      15.50      52.26 
#> east_mean  east_med   east_sd 
#>     26.80     26.50      3.94 
#> 
#> 	Welch Two Sample t-test
#> 
#> data:  north and east
#> t = 0.28359, df = 9.1022, p-value = 0.7831
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -32.72688  42.12688
#> sample estimates:
#> mean of x mean of y 
#>      31.5      26.8 
```

| District | Mean (h) | Median (h) | SD (h) |
|---|---|---|---|
| North | 31.50 | 15.50 | 52.26 |
| East | 26.80 | 26.50 | 3.94 |

North's single 180-hour sinkhole inflates its standard deviation to 52.26 hours and flips the mean difference the wrong way (+4.7 hours slower), burying the real 11-hour median advantage in noise (`p = 0.783`).

=== step === quiz
## Predict the Outlier's Effect

Suppose the North sinkhole closure dragged on for 240 hours instead of 180 hours. What will this R snippet print?

::predict {"correct":2, "gate":true, "code":"north_240 <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 240)\nc(mean = mean(north_240), median = median(north_240))", "ok":"Exact. Adding 60 hours to the largest value adds 60 / 10 = 6 hours to the mean (31.5 to 37.5), while the middle two values (15 and 16) do not move, so the median stays 15.5.", "no":"Look at how each summary uses the largest value. The mean divides the total by 10, while the median only reads the two middle positions (15 and 16)."}
- mean = 37.5, median = 21.5
- mean = 37.5, median = 15.5
- mean = 31.5, median = 15.5
::hint Only one value changed, and it sits at the far right end of the sorted vector.
::hint A mean adds up every hour; a median only cares about sorted order.

=== step === concept
## Turning Hours Into Ranks

To see how rank tests tame that sinkhole, shrink the problem to three North repairs (`12, 15, 180`) and three East repairs (`21, 24, 27`). Pool all six waits together, sort them from shortest to longest, and replace each hour count with its position from 1 to 6.

<img src="www/lesson-diagrams/Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis/hours-to-ranks.svg" alt="Diagram mapping raw pothole repair wait times in hours from 0 to 250 onto evenly spaced ranks 1 through 6, showing that moving 180 hours to 240 hours leaves rank 6 unchanged" class="lesson-diagram">

```r
# Rank a tiny 3-vs-3 slice of North and East repair waits
tn <- c(12, 15, 180)
te <- c(21, 24, 27)
r_all <- rank(c(tn, te))
r_all
sum(r_all[1:3])
#> [1] 1 2 6 3 4 5
#> [1] 9
```

**Nonparametric rank tests** (meaning they avoid assuming a bell-curve shape) discard the raw gaps between numbers and keep only their sorted order. `rank()` keeps each value in its original position inside `c(tn, te)` (`[1] 1 2 6 3 4 5`), then `sum()` adds North's first three ranks (`1 + 2 + 6 = 9`). Whether the worst sinkhole lasts 180 hours or 240 hours, it caps out at rank 6 and cannot pull the result any farther.

=== step === quiz
## Compute a Rank Sum

Using the same 3-vs-3 slice, North holds `c(12, 15, 180)` and East holds `c(21, 24, 27)`. Suppose the 180-hour sinkhole drags on to 500 hours. Slide to North's new sum of ranks.

::slider-guess {"gate":true, "min":6, "max":15, "step":1, "start":12, "answer":9, "tol":0, "label":"North's sum of ranks when 180 h becomes 500 h:", "unit":"", "ok":"Right at 9. The ranks stay 1, 2, and 6 (sum = 9) whether the largest wait is 180 hours, 240 hours, or 500 hours.", "no":"Check the sorted order of all six values: 12, 15, 21, 24, 27, 500. Add the positions of North's three values."}
::hint 500 hours is still simply the largest of the six values, so it takes position 6.
::hint Add the ranks of 12, 15, and 500: 1 + 2 + 6.

=== step === concept
## Two Independent Groups: Wilcoxon Rank-Sum

Now apply the same ranking idea to all 10 North repairs and all 10 East repairs using the **Wilcoxon rank-sum test** (also called the **Mann-Whitney U test**).

In base R `stats`, `wilcox.test()` returns a result object holding `$statistic` (labeled `"W"`) and `$p.value`, so `unname()` strips that `"W"` label when printing both together. Run it on `north` and again after stretching the 180-hour sinkhole to 240 hours.

```r
# Compare wilcox.test() before and after changing 180h to 240h
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
north_240 <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 240)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
res_180 <- wilcox.test(north, east)
res_240 <- wilcox.test(north_240, east)
c(W_180 = unname(res_180$statistic), p_180 = round(res_180$p.value, 6))
c(W_240 = unname(res_240$statistic), p_240 = round(res_240$p.value, 6))
#>     W_180     p_180 
#> 10.000000  0.001505 
#>     W_240     p_240 
#> 10.000000  0.001505 
```

Contrast that directly with the earlier Welch t-test (`p = 0.783`): here `wilcox.test()` returns `p = 0.001505` for both versions. Moving the worst sinkhole from 180 hours to 240 hours leaves both `W = 10` and `p = 0.001505` completely unchanged.

=== step === concept
## What W Actually Counts

Where does `W = 10` come from? Base R takes North's rank sum across all 20 pooled repairs and subtracts the lowest possible rank sum for 10 repairs (`1 + 2 + ... + 10 = 55`). Run the code to compute North's rank sum directly and cross-check the result with pairwise comparisons.

```r
# Verify W = 10 via pooled rank sum and pairwise comparisons
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
north_rank_sum <- sum(rank(c(north, east))[1:10])
c(rank_sum = north_rank_sum, W_from_ranks = north_rank_sum - 55)
sum(outer(north, east, ">"))
#>     rank_sum W_from_ranks 
#>           65           10 
#> [1] 10
```

North's pooled rank sum is `65`, so subtracting the minimum possible rank sum of `55` leaves `65 - 55 = 10`. That shifted rank sum (also called the Mann-Whitney `U` statistic) starts at `W = 0` when all 10 North waits take ranks 1 to 10, and rises by 1 for each pair where a North wait is longer than an East wait (each time a North wait moves past an East wait, its rank bumps up by 1).

On the last line (producing the second output `[1] 10`), `outer()` builds a 10x10 grid of `TRUE`/`FALSE` comparisons and `sum()` counts every `TRUE` as 1. Only the 180-hour sinkhole is longer than all 10 East repairs (`1 x 10 = 10`), while the other 9 North repairs are shorter than every East repair.

=== step === concept
## Reading the Shift: conf.int = TRUE

A p-value alone does not say *how many hours* faster North runs. Add `conf.int = TRUE` to `wilcox.test()` to get a confidence interval and a shift estimate (`as.vector()` flattens the 10x10 table of differences into one vector so `median()` can summarize all 100 values).

```r
# Compute Hodges-Lehmann shift and confidence interval for North vs East
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
wilcox.test(north, east, conf.int = TRUE)
median(as.vector(outer(north, east, "-")))
#> 
#> 	Wilcoxon rank sum exact test
#> 
#> data:  north and east
#> W = 10, p-value = 0.001505
#> alternative hypothesis: true location shift is not equal to 0
#> 95.7 percent confidence interval:
#>  -15  -7
#> sample estimates:
#> difference in location 
#>                    -11 
#> 
#> [1] -11
```

In plain terms, North runs 11 hours faster than East overall, 95.7% CI: 7 to 15 hours faster (the negative signs simply mean `north - east` falls below zero). That `-11` hour **Hodges-Lehmann shift estimate** is *not* computed by subtracting the two group medians, even though `North 15.5 - East 26.5` happens to match here.

Instead, it is the median of all 100 pairwise differences `north[i] - east[j]`. Also notice the label `95.7 percent confidence interval`: because exact rank probabilities jump in discrete steps, R chooses the closest achievable confidence level at or above 95%.

=== step === quiz
## Check What W Really Counts

Complete this summary of the two-sample `wilcox.test()` output in base R.

::fill-blank {"gate":true, "prompt":"In base R, the two-sample ___ statistic counts how many pairs have a value in the first group larger than one in the second (when there are no ties), while the ___ shift is the median of all pairwise differences rather than a difference of two ___.", "blanks":["W","Hodges-Lehmann","medians"], "bank":["W","Hodges-Lehmann","medians","t","means"], "ok":"Spot on. W tracks pairwise orderings (rank sum minus the minimum possible), and Hodges-Lehmann summarizes all n1 x n2 pairwise differences rather than subtracting the two sample medians.", "no":"Think back to sum(outer(north, east, \">\")) and median(as.vector(outer(north, east, \"-\"))). Those compute the test statistic and the shift estimate directly."}
::hint The first blank is the single letter printed right before p-value in wilcox.test() output.
::hint The shift estimate is named after two statisticians, and it differs in general from subtracting group medians.

=== step === concept
## When Values Tie: Midranks

Real dispatch logs round repair times to whole hours, so districts share identical values. On a tiny vector `c(12, 18, 18, 24)`, `rank()` gives both `18` values their **average rank** (also called a midrank): `(2 + 3) / 2 = 2.5`, keeping the total rank sum at 10.

Now compare North and South, which share the value `18` across groups (South also has an internal tie at `24, 24`), and print `median(south)` alongside the exact test.

```r
# Show average ranks on a tiny tie and run the exact test with ties
rank(c(12, 18, 18, 24))
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
median(south)
wilcox.test(north, south, conf.int = TRUE)
#> [1] 1.0 2.5 2.5 4.0
#> [1] 29
#> 
#> 	Wilcoxon rank sum exact test
#> 
#> data:  north and south
#> W = 11.5, p-value = 0.002241
#> alternative hypothesis: true location shift is not equal to 0
#> 95.5 percent confidence interval:
#>  -22  -6
#> sample estimates:
#> difference in location 
#>                  -12.5 
```

Here `W = 11.5` (`p = 0.002241`): North runs about `12.5` hours faster than South (`95.5% CI: 6 to 22` hours faster), and the Hodges-Lehmann shift (`-12.5`) visibly differs from subtracting the two medians (`North 15.5 - South 29.0 = -13.5`). Next, see exactly where that `.5` in `W = 11.5` comes from.

=== step === concept
## Counting W With a Tie

Here are the two sorted districts side by side:

- **North (10 waits):** `10, 12, 13, 14, 15, 16, 17, 18, 20, 180`
- **South (10 waits):** `18, 22, 24, 24, 28, 30, 34, 38, 42, 145`

In pairwise counting, a longer North wait adds `+1`, a shorter wait adds `0`, and a cross-group tie splits the difference at `+0.5`:

| North repair | Comparison against all 10 South waits | Contribution to `W` |
|---|---|---|
| `180` h | Longer than all 10 South waits | `+10` |
| `20` h | Longer than South's `18` h | `+1` |
| `18` h | Ties South's `18` h | `+0.5` |
| `10` to `17` h | Shorter than every South wait | `0` |

Summing those contributions gives `W = 10 + 1 + 0.5 = 11.5`.

The pooled ranks give the exact same number. North's `10` to `17` take ranks `1` through `7`, the two tied `18`s share positions `8` and `9` at average rank `8.5`, North's `20` takes rank `10`, and `180` takes rank `20` (South's internal `24, 24` share ranks `12.5` without affecting North's ranks).

Summing North's ranks gives `1 + 2 + 3 + 4 + 5 + 6 + 7 + 8.5 + 10 + 20 = 66.5`, and subtracting the minimum possible rank sum of `55` (`1 + 2 + ... + 10`) leaves `W = 66.5 - 55 = 11.5`.

=== step === concept
## Exact vs Normal Approximation With Ties

With larger samples (or when you pass `exact = FALSE` explicitly), `wilcox.test()` uses a normal approximation instead of enumerating exact ranks. Run that version on North and South to compare it with the exact run.

```r
# Run the normal approximation with continuity correction on North vs South
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
wilcox.test(north, south, exact = FALSE, conf.int = TRUE)
#> 
#> 	Wilcoxon rank sum test with continuity correction
#> 
#> data:  north and south
#> W = 11.5, p-value = 0.004044
#> alternative hypothesis: true location shift is not equal to 0
#> 95 percent confidence interval:
#>  -22.000016  -5.999995
#> sample estimates:
#> difference in location 
#>               -12.9488 
```

A **continuity correction** is a small adjustment applied when a smooth normal curve approximates discrete rank jumps. Starting in R 4.6.0, `wilcox.test()` keeps exact p-values for small tied samples by default, whereas R 4.5 and earlier print a warning and fall back to the normal approximation (`exact = FALSE`) automatically.

| Output | Exact (default in R 4.6.0) | Normal approx (`exact = FALSE`) |
|---|---|---|
| `W` | `11.5` | `11.5` |
| `p-value` | `0.002241` | `0.004044` |
| HL shift | `-12.5` hours | `-12.95` hours |
| Interval | 95.5% CI: `-22` to `-6` | 95% CI: `-22.00` to `-6.00` |

Both versions give `W = 11.5`, reject the null of no difference well below `0.005` (`p = 0.0022` exact and `p = 0.0040` normal approximation), and place North roughly 12.5 to 13 hours faster than South (CI about `-22` to `-6` h).

=== step === tryit
## Practice: Two-Sample Rank Test

Replace `____` with a single `wilcox.test()` call comparing `north` and `south` (independent groups) that also computes the confidence interval and Hodges-Lehmann shift estimate.

```r
# Run a two-sample Wilcoxon rank-sum test with confidence interval
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)[\\s\\S]*?(?:^|\\n)[ \\t]*(?:print\\s*[(]\\s*(?:stats::)?wilcox\\.test\\s*[(](?=(?:[^)#]*[(,\\s=])?north(?=[),\\s]))(?=(?:[^)#]*[(,\\s=])?south(?=[),\\s]))(?=(?:[^)#]*[(,\\s])?conf\\.int\\s*=\\s*(?:TRUE|T)(?=[),\\s]))(?![^)#]*~)(?!(?:[^)#]*[(,\\s])?paired\\s*=\\s*(?:TRUE|T)(?=[),\\s]))[^)#]*[)]\\s*[)]|(?:[A-Za-z.][\\w.]*\\s*(?:<-|=)\\s*)?(?:stats::)?wilcox\\.test\\s*[(](?=(?:[^)#]*[(,\\s=])?north(?=[),\\s]))(?=(?:[^)#]*[(,\\s=])?south(?=[),\\s]))(?=(?:[^)#]*[(,\\s])?conf\\.int\\s*=\\s*(?:TRUE|T)(?=[),\\s]))(?![^)#]*~)(?!(?:[^)#]*[(,\\s])?paired\\s*=\\s*(?:TRUE|T)(?=[),\\s]))[^)#]*[)])(?:\\s*#[^\\n]*|(?:[ \\t]*;[ \\t]*|\\s+)print\\s*[(][^)#]*[)]|(?:[ \\t]*;[ \\t]*|\\s+)[A-Za-z.][\\w.]*(?:\\$[A-Za-z.][\\w.]*)?)*(?:[ \\t]*;)?\\s*$", "gate":true, "ok":"Clean call. You ran the independent two-sample Wilcoxon rank-sum test on north and south with conf.int = TRUE.", "no":"Call wilcox.test() with north, south, and conf.int = TRUE (leave paired as FALSE or omit it, and remove the ____ placeholder)."}
::hint Pass north and south as the first two arguments to wilcox.test() for an independent two-sample test (paired = TRUE comes next).
::hint Add conf.int = TRUE inside the parentheses so R prints the confidence interval and Hodges-Lehmann shift.
::solution
```r
# Run a two-sample Wilcoxon rank-sum test with confidence interval
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
wilcox.test(north, south, conf.int = TRUE)
```

=== step === concept
## Paired Repairs: Signed Ranks

Now switch to the 12 arterial corridors measured *before* and *after* launching the rapid-dispatch crew. Because each corridor appears twice, do not pool all 24 numbers together: start with the paired difference `before - after` for each corridor (positive means faster after the change).

Here is a 5-corridor slice to trace the **Wilcoxon signed-rank test** by hand.

```r
# Inspect signed ranks on 5 arterial corridors (before minus after)
tb <- c(24, 18, 27, 21, 23)
ta <- c(18, 14, 19, 24, 135)
td <- tb - ta
data.frame(diff = td, abs_diff = abs(td), rank = rank(abs(td)),
           signed = sign(td) * rank(abs(td)))
#>   diff abs_diff rank signed
#> 1    6        6    3      3
#> 2    4        4    2      2
#> 3    8        8    4      4
#> 4   -3        3    1     -1
#> 5 -112      112    5     -5
```

| Direction | Differences (h) | Signed ranks | Sum |
|---|---|---|---|
| Faster after (positive) | +6, +4, +8 | +3, +2, +4 | +9 |
| Slower after (negative) | -3, -112 | -1, -5 | -6 |

First rank the *absolute* differences (ignoring sign), then put each sign back. The test statistic **V** is the sum of the *positive* signed ranks (`+9` in this tiny slice), so even a `-112` hour sinkhole only earns rank `-5`.

=== step === concept
## Running the Paired Test on 12 Corridors

Now run both a paired `t.test()` and `wilcox.test(..., paired = TRUE, conf.int = TRUE)` on all 12 arterial corridors, where 10 improved by 4 to 8 hours, one slipped by 3 hours, and one suffered a freak 135-hour sinkhole *after* the rollout (`diff = -112`).

```r
# Compare paired t-test vs Wilcoxon signed-rank on 12 arterial corridors
before <- c(24, 18, 27, 22, 31, 19, 25, 28, 21, 26, 20, 23)
after <- c(18, 14, 19, 17, 24, 15, 20, 22, 24, 19, 15, 135)
diff <- before - after
round(c(mean_diff = mean(diff), median_diff = median(diff)), 2)
t.test(before, after, paired = TRUE)
wilcox.test(before, after, paired = TRUE, conf.int = TRUE)
#>   mean_diff median_diff 
#>       -4.83        5.00 
#> 
#> 	Paired t-test
#> 
#> data:  before and after
#> t = -0.49444, df = 11, p-value = 0.6307
#> alternative hypothesis: true mean difference is not equal to 0
#> 95 percent confidence interval:
#>  -26.34880  16.68214
#> sample estimates:
#> mean difference 
#>       -4.833333 
#> 
#> 
#> 	Wilcoxon signed rank exact test
#> 
#> data:  before and after
#> V = 65, p-value = 0.03906
#> alternative hypothesis: true location shift is not equal to 0
#> 96.4 percent confidence interval:
#>  0.5 6.5
#> sample estimates:
#> (pseudo)median 
#>              5 
```

The paired t-test sees a `-4.83` hour setback (`p = 0.631`), whereas the median improvement is `+5.0` hours faster.

Even with midrank ties among the 10 positive differences, the 12 ranks still sum to `1 + 2 + ... + 12 = 78`. The two negative gaps take rank `1` (`-3` h, smallest magnitude) and rank `12` (`-112` h, largest magnitude), leaving `V = 78 - (1 + 12) = 65`.

That yields **V = 65, p = 0.039**, with a 96.4% confidence interval of `0.5` to `6.5` hours faster.

=== step === concept
## Reading the Pseudomedian

Look back at the paired output (`V = 65`, `(pseudo)median = 5`). Where does that `(pseudo)median` come from?

Take a tiny example with just two paired differences: `4` and `6`. Form every pair of differences (including pairing each value with itself, so the original values stay in the list) and average each pair:

| Pair | Average `(a + b) / 2` |
|---|---|
| `(4, 4)` | `(4 + 4) / 2 = 4` |
| `(4, 6)` | `(4 + 6) / 2 = 5` |
| `(6, 6)` | `(6 + 6) / 2 = 6` |

Those pairwise midpoints (`4, 5, 6`) are called **Walsh averages**. Whereas the two-sample Hodges-Lehmann shift takes the median of all cross-group *differences*, the paired Hodges-Lehmann **(pseudo)median** takes the median of all Walsh *averages* across your corridors (`5` here).

=== step === quiz
## Check: Finding a Walsh Average

Suppose two corridors improved by `2` hours and `8` hours. What are the three Walsh averages you form from `2` and `8`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact. Pairing each difference with itself gives (2 + 2) / 2 = 2 and (8 + 8) / 2 = 8, and averaging the cross-pair gives (2 + 8) / 2 = 5, so the pseudomedian is 5.", "no":"Form all three pairs: (2, 2), (2, 8), and (8, 8), then average each pair."}
- 2, 4, and 8
- 2, 5, and 8
- 4, 5, and 6
- 2 and 8 only
::hint Average (2 + 2) / 2, (2 + 8) / 2, and (8 + 8) / 2.

=== step === concept
## Symmetry and the Pseudomedian

Before treating the signed-rank `(pseudo)median` as a plain median, check what strong skew does on a tiny 3-corridor example (`2, 4, 18` hours):

| Summary on `2, 4, 18` | Calculation | Value |
|---|---|---|
| Raw median | Middle of `2, 4, 18` | `4` |
| `(pseudo)median` | Median of the 6 Walsh averages (`2, 3, 4, 10, 11, 18`) | `7` |

The `(pseudo)median` matches the raw median difference when paired differences are roughly symmetric around their center. On our 12 arterial corridors earlier, 10 differences clustered tightly in `4` to `8`, so the middle Walsh averages stayed near `5` despite one `-112` outlier. When differences are strongly skewed, the signed-rank test checks whether positive signed ranks outweigh negative ones rather than testing the raw median alone.

=== step === concept
## Exact Zero Differences

What if a corridor finishes with the exact same wait time before and after (`before == after`, giving `diff = 0`)? Because zero has neither a positive nor a negative sign, R handles exact zeros in two ways depending on the path (`6, 0, -3` hours):

| Path in R | How `6, 0, -3` is ranked | Resulting `V` |
|---|---|---|
| Classic (`exact = FALSE`, and R 4.5 and earlier) | Drops `0` before ranking (`-3` gets rank `1`, `6` gets rank `2`) | `V = 2` |
| R 4.6.0 default exact test | Ranks `abs(diff)` with `0` at rank `1` (`-3` shifts to `2`, `6` shifts to `3`), then drops zero's rank when calculating the p-value | `V = 3` |

Keeping `0` at rank `1` shifts every non-zero rank up by 1, which is why R 4.6.0 exact prints `V = 3` while `exact = FALSE` prints `V = 2`.

Because `+` and `-` signs are equally likely under "no difference," R computes the exact p-value by checking every way the non-zero ranks can carry a `+` or `-` sign (here, ranks `2` and `3` give positive-rank sums of `0`, `2`, `3`, or `5`, each equally likely). Zero gets no sign of its own, even though holding rank `1` bumped the other two ranks up to `2` and `3`.

=== step === quiz
## Order the Signed-Rank Steps

Arrange the four steps of the classic paired Wilcoxon signed-rank procedure (`wilcox.test(before, after, paired = TRUE, exact = FALSE)`) from first to last.

::reorder {"gate":true, "prompt":"Drag (or use arrows) to put the classic signed-rank steps in order from first to last:", "ok":"Exact order. Differences come first, classic exact = FALSE drops exact zeros before ranking absolute magnitudes, and signs return only when summing positive ranks into V.", "no":"Start with pairing each corridor into a single difference, then strip the sign before ranking, and finish by summing positive signed ranks."}
- Compute the paired difference (before minus after) for each corridor.
- Drop any exact zero differences and take absolute values with abs().
- Rank the absolute differences from smallest to largest (averaging ties).
- Re-attach each original sign and sum the positive ranks to get V.
::hint You cannot rank absolute differences until you subtract after from before.
::hint Re-attaching the signs is what lets you sum only the positive ranks at the very end.

=== step === concept
## Three or More Districts: Kruskal-Wallis

Now return to all three districts together: North, East, and South. Running three separate t-tests inflates false positives, and one-way ANOVA (`aov()`) gets blinded by the North (180 h) and South (145 h) sinkholes.

The **Kruskal-Wallis test** (`kruskal.test()`) generalizes the rank-sum idea to three or more independent groups. It ranks all 30 repairs together from 1 to 30 and measures how far each district's mean rank sits from the overall average rank (`(30 + 1) / 2 = 15.5`).

Below, `hours ~ district` tells R to group `hours` by `district`, and `tapply()` prints each district's mean rank.

```r
# Compare one-way ANOVA vs Kruskal-Wallis across all three districts
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
waits <- data.frame(
  district = factor(rep(c("North", "East", "South"), each = 10),
                    levels = c("North", "East", "South")),
  hours = c(north, east, south)
)
summary(aov(hours ~ district, data = waits))
kruskal.test(hours ~ district, data = waits)
tapply(rank(waits$hours), waits$district, mean)
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> district     2    969   484.6    0.35  0.708
#> Residuals   27  37351  1383.4               
#> 
#> 	Kruskal-Wallis rank sum test
#> 
#> data:  hours by district
#> Kruskal-Wallis chi-squared = 12.167, df = 2, p-value = 0.002281
#> 
#> North  East South 
#>  7.65 18.50 20.35 
```

ANOVA finds no clear difference (`F = 0.35, p = 0.708`), whereas Kruskal-Wallis spots a clear gap across districts (`chi-squared = 12.167, df = 2, p = 0.002281`, with each district's mean rank unpacked next).

=== step === concept
## Reading the Mean Ranks and Omnibus Limit

Compare each district's mean rank against the pooled average of `15.5` across all 30 repairs:

| District | Mean rank | Gap from 15.5 |
|---|---|---|
| North | `7.65` | `-7.85` (much faster) |
| East | `18.50` | `+3.00` (slower) |
| South | `20.35` | `+4.85` (slowest) |

Larger `chi-squared` values mean the group mean ranks sit farther from `15.5`, producing a smaller p-value. R adjusts that statistic slightly for ties and compares it to a chi-squared distribution with `k - 1` degrees of freedom (`k` is the number of groups, so `3 - 1 = 2`).

Note that `kruskal.test()` is an **omnibus test**: it tells you *at least one* district differs in rank ordering, not which exact pair differs.

=== step === tryit
## Practice: Three-District Kruskal-Wallis Test

Replace `____` with a `kruskal.test()` call using the formula interface for `hours` grouped by `district` in the `waits` data frame.

```r
# Run a Kruskal-Wallis rank sum test across the three districts
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
waits <- data.frame(
  district = factor(rep(c("North", "East", "South"), each = 10),
                    levels = c("North", "East", "South")),
  hours = c(north, east, south)
)
____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)[\\s\\S]*?(?:^|\\n)[ \\t]*(?:print\\s*[(]\\s*(?:stats::)?kruskal\\.test\\s*[(](?=(?:[^)#]*[(,\\s]|[^)#]*\\bformula\\s*=\\s*)?hours\\s*~\\s*district\\s*(?=[),]))(?=(?:[^)#]*[(,\\s])?data\\s*=\\s*waits(?=[),\\s])|[^)#]*hours\\s*~\\s*district\\s*,\\s*waits(?=[),\\s]))(?![^)#]*\\bx\\s*=\\s*hours\\s*~)[^)#]*[)]\\s*[)]|(?:[A-Za-z.][\\w.]*\\s*(?:<-|=)\\s*)?(?:stats::)?kruskal\\.test\\s*[(](?=(?:[^)#]*[(,\\s]|[^)#]*\\bformula\\s*=\\s*)?hours\\s*~\\s*district\\s*(?=[),]))(?=(?:[^)#]*[(,\\s])?data\\s*=\\s*waits(?=[),\\s])|[^)#]*hours\\s*~\\s*district\\s*,\\s*waits(?=[),\\s]))(?![^)#]*\\bx\\s*=\\s*hours\\s*~)[^)#]*[)])(?:\\s*#[^\\n]*|(?:[ \\t]*;[ \\t]*|\\s+)print\\s*[(][^)#]*[)]|(?:[ \\t]*;[ \\t]*|\\s+)[A-Za-z.][\\w.]*(?:\\$[A-Za-z.][\\w.]*)?)*(?:[ \\t]*;)?\\s*$", "gate":true, "ok":"Well done. You ran the omnibus Kruskal-Wallis test across all three districts with the formula interface.", "no":"Use kruskal.test() with the formula hours ~ district and data = waits, and replace the ____ placeholder."}
::hint Put the outcome on the left of the tilde and the grouping column on the right: hours ~ district.
::hint Pass data = waits as the second argument inside kruskal.test(...).
::solution
```r
# Run a Kruskal-Wallis rank sum test across the three districts
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
waits <- data.frame(
  district = factor(rep(c("North", "East", "South"), each = 10),
                    levels = c("North", "East", "South")),
  hours = c(north, east, south)
)
kruskal.test(hours ~ district, data = waits)
```

=== step === concept
## Wait: Rank Tests Are Not Always Median Tests

Before describing significant rank differences as different medians, check a common shortcut. Rank tests are often called "tests of medians," but that label breaks when two groups have very different shapes.

In the diagram below, Zone A and Zone B (15 repairs each, 225 cross-zone pairs) share an **exact median of 20 hours**, yet Zone A is skewed left while Zone B is skewed right.

<img src="www/lesson-diagrams/Nonparametric-Tests-Wilcoxon-and-Kruskal-Wallis/same-median-different-shape.svg" alt="Dot plot comparing Zone A and Zone B pothole repair hours where both groups share an exact median of 20 hours but opposite skew makes Zone A tend to be faster" class="lesson-diagram">

Notice the 7 values on each side of `20 h`: Zone A clusters its upper 7 tightly in `21 to 27 h` while stretching its lower 7 down to `4 h`, whereas Zone B clusters its lower 7 in `13 to 19 h` while stretching its upper 7 up to `85 h`.

=== step === concept
## Testing Identical Medians With Opposite Skew

Run `wilcox.test()` on `zone_a` and `zone_b` to see what happens when medians are identical (`20` h) but shapes pull opposite ways. In the code, `mean()` on `TRUE`/`FALSE` values from `outer(zone_a, zone_b, "<")` gives the proportion of pairs where Zone A is strictly faster.

```r
# Two zones with identical medians (20 h) but opposite skew
zone_a <- c(4, 5, 6, 7, 8, 9, 10, 20, 21, 22, 23, 24, 25, 26, 27)
zone_b <- c(13, 14, 15, 16, 17, 18, 19, 20, 35, 42, 48, 55, 63, 72, 85)
c(med_a = median(zone_a), med_b = median(zone_b))
round(c(mean_a = mean(zone_a), mean_b = mean(zone_b)), 1)
round(mean(outer(zone_a, zone_b, "<")), 3)
wilcox.test(zone_a, zone_b)
#> med_a med_b 
#>    20    20 
#> mean_a mean_b 
#>   15.8   35.5 
#> [1] 0.716
#> 
#> 	Wilcoxon rank sum exact test
#> 
#> data:  zone_a and zone_b
#> W = 63.5, p-value = 0.04196
#> alternative hypothesis: true location shift is not equal to 0
```

Even though both medians equal 20 hours, opposite skew pulls their means far apart (`15.8` h vs `35.5` h).

Out of `225` cross-zone pairs, Zone A is strictly faster in `161` (`161 / 225 = 0.716`, matching `0.716` above, or `71.6%`), tied once at `20` hours, and slower in `63` (`225 - 161 - 1 = 63`).

Because `W` counts pairs where Zone A is slower plus `0.5` per tie, R gets `W = 63 + 0.5 = 63.5` (`p = 0.042`).

**Rank tests compare overall orderings (stochastic shift)**; they become pure tests of medians only when the groups have roughly the same distribution shape.

=== step === quiz
## Check Your Interpretation

Which statements are true about Wilcoxon and Kruskal-Wallis rank tests?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Ranks cap extreme outliers and align with medians only when group shapes match; Kruskal-Wallis stays an omnibus test across all groups.", "no":"Re-check both shape assumptions and what an omnibus test outputs. One outlier cannot change its rank cap, and kruskal.test() never names a winning pair."}
- Turning raw waits into ranks stops stretching North's 180-hour sinkhole to 240 hours from moving W or the p-value.
- A significant wilcox.test() p-value always proves the two group medians differ, even when shapes are opposite.
- When groups share roughly the same distribution shape, rank tests align closely with shifting medians.
- kruskal.test() automatically identifies which specific pair of districts differs.
::hint Remember Zone A and Zone B: identical medians of 20 h still produced p = 0.042.
::hint Check the output of kruskal.test(): it prints one chi-squared statistic and one p-value for all groups together.

=== step === concept
## Picking the Right Rank Test

Now that you have seen all three base R rank tests and their shape caveats, use this table to pick the right call for your study design:

| Design | Base R call | Statistic | Tests (general / same shape) |
|---|---|---|---|
| 2 independent groups | `wilcox.test(x, y, conf.int = TRUE)` | `W` (shifted rank-sum / U) | Rank shift / medians |
| Paired differences | `wilcox.test(x, y, paired = TRUE, conf.int = TRUE)` | `V` (positive signed ranks) | Signed-rank shift / median diff (if symmetric) |
| 3+ independent groups | `kruskal.test(y ~ group, data = df)` | `chi-squared` (`df = k - 1`) | At least one rank shift / median |

Next, pair those p-values with honest summaries for skewed wait times so you can deliver a clear verdict to your director.

=== step === concept
## Reporting Skewed Results and the Final Verdict

For skewed repairs, pair the Hodges-Lehmann shift and confidence interval with each district's **median and interquartile range (IQR)** (the spread of the middle 50% of values).

Below, `list()` groups the three vectors, and `sapply()` runs the short helper `function(v)` on each district's vector `v` in turn:

```r
# Compute median and IQR per district for reporting
north <- c(10, 12, 13, 14, 15, 16, 17, 18, 20, 180)
east <- c(21, 22, 24, 25, 26, 27, 29, 30, 31, 33)
south <- c(18, 22, 24, 24, 28, 30, 34, 38, 42, 145)
sapply(list(North = north, East = east, South = south),
       function(v) c(median = median(v), IQR = IQR(v)))
#>        North East South
#> median  15.5 26.5    29
#> IQR      4.5  5.5    13
```

Because the North sinkhole no longer dominates the summary, you can give your director a clear verdict:

- **North:** fastest at a median of `15.5` hours (`IQR 4.5`), running about `11` to `12.5` hours faster than East and South by Hodges-Lehmann shift.
- **East:** middle of the pack at a median of `26.5` hours (`IQR 5.5`).
- **South:** slowest at a median of `29.0` hours (`IQR 13.0`), pointing to the strongest case for extra crew budget (though a direct East-vs-South follow-up test would confirm whether South truly trails East).
- **Rapid-dispatch corridors:** cut waits by a `(pseudo)median` of `5` hours (`96.4% CI: 0.5 to 6.5` hours, `p = 0.039`).

=== step === quiz
## Match Each Question to Its Base R Call

Match each public-works question on the left to the right base R rank test on the right.

::match {"gate":true, "prompt":"Link each comparison design to the matching R function call:", "pairs":[["North vs East repairs (independent)","wilcox.test(north, east)"],["12 corridors before vs after rapid dispatch","wilcox.test(before, after, paired = TRUE)"],["North, East, and South all at once","kruskal.test(hours ~ district, data = waits)"]], "ok":"All three matched. Two independent groups use rank-sum, paired measurements add paired = TRUE for signed-rank, and three or more groups use kruskal.test().", "no":"Check whether you have 2 groups or 3 groups, and whether the same 12 corridors appear in both vectors."}
::hint Three or more groups require Kruskal-Wallis rather than a single wilcox.test() call.
::hint Re-measuring the same 12 corridors requires paired = TRUE.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats documentation for wilcox.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/wilcox.test.html) - official usage for two-sample rank-sum, paired signed-rank, ties, exact p-values, and Hodges-Lehmann confidence intervals.
- [R stats documentation for kruskal.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/kruskal.test.html) - formula, vector, and list interfaces for the Kruskal-Wallis rank sum test.
- [R base documentation for rank](https://stat.ethz.ch/R-manual/R-devel/library/base/html/rank.html) - default average-rank tie handling and missing-value rules.
- [NIST/SEMATECH e-Handbook: Two-Process Rank Comparison](https://www.itl.nist.gov/div898/handbook/prc/section3/prc35.htm) - overview of the Mann-Whitney / Wilcoxon rank-sum test and its assumptions.
- [UVA Library StatLab: The Wilcoxon Rank-Sum Test](https://library.virginia.edu/data/articles/the-wilcoxon-rank-sum-test) - practical guidance on running and interpreting rank-sum tests in R.

=== step === complete
## Lesson Complete

You can now explain why converting skewed measurements into ranks stops extreme outliers from hijacking group comparisons, and you can distinguish the Wilcoxon rank-sum (`W`), Wilcoxon signed-rank (`V`), and Kruskal-Wallis (`chi-squared`) tests in base R `stats`.

You also ran `wilcox.test()` with `conf.int = TRUE` (reading Hodges-Lehmann shifts and tie handling) and `kruskal.test()`, and verified why rank tests compare overall orderings and match medians only when group shapes look similar.
