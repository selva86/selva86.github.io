---
title: "Probability and Estimation Lesson 2: Normal and t Distributions"
catalog_blurb: "Compute z and t for a sample mean, and why estimating spread widens tails."
description: "Compute a z statistic with known sigma and a t statistic with estimated sample spread from 16 coffee bags, understand why df equals n - 1, and see why estimating spread widens the tails."
keywords: "normal distribution, z statistic, t distribution, Student t, degrees of freedom, standard error, sample standard deviation, confidence interval, R"
post_type: "LESSON"
curriculum_id: "4.10.2"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "2"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Chi-Squared-and-F-Distributions.html"
course_prev: "What-a-Random-Variable-Really-Is.html"
---

=== step === cover
## Normal and t Distributions

Renu runs a small coffee roastery where Machine A fills bags labelled 200 grams. After months of production, she trusts its long-run bag-to-bag standard deviation of 5 grams. One morning she pulls 16 bags off the line and weighs each one below.

::widget chart-plotter {"data":[{"x":1,"y":204},{"x":2,"y":202.6},{"x":3,"y":208.7},{"x":4,"y":193.6},{"x":5,"y":211},{"x":6,"y":202.2},{"x":7,"y":192.1},{"x":8,"y":195.3},{"x":9,"y":200.3},{"x":10,"y":200},{"x":11,"y":188.6},{"x":12,"y":203.8},{"x":13,"y":197.3},{"x":14,"y":200.9},{"x":15,"y":202.8},{"x":16,"y":207.6}],"geoms":["bar"],"x":"bag","y":"weight","code":{"bar":"ggplot(machineA, aes(factor(bag), weight)) +\n  geom_col() +\n  geom_hline(yintercept = 200, linetype = \"dashed\")"}}

Some bags landed above 200 grams while others fell below, leaving a batch average of 200.675 grams. First you will score that average with a z statistic using Machine A's known spread, then see why estimating spread from the sample widens the cutoff into the t distribution.

=== step === concept
## Scoring a sample mean with a known spread

Does a 16-bag average of 200.675 grams point to a miscalibrated machine, or just ordinary morning wobble? Because individual bags bounce around by about 5 grams, even a machine aimed straight at 200 grams rarely produces a batch mean of exactly 200.

Because light and heavy fills offset inside an average, a 16-bag mean wobbles only 5 divided by the square root of 16, or 1.25 grams. That batch-to-batch spread is its **standard error**, and dividing the distance from 200 by it gives a **z statistic**.

Run the code below to recreate Renu's 16 bag weights and compute her standard error and z statistic.

```r
# Compute the standard error and z statistic for Renu's 16 coffee bags
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

sigma_known <- 5
se_known <- sigma_known / sqrt(length(bagsA))
z <- (mean(bagsA) - 200) / se_known

round(mean(bagsA), 3)
#> [1] 200.675
round(se_known, 2)
#> [1] 1.25
round(z, 2)
#> [1] 0.54
```

At `z = 0.54`, Renu's batch average sits barely half a standard error above 200, well inside everyday variation. Next, predict how the standard error behaves if Renu weighs four times as many bags.

::predict {"correct":1, "gate":true, "code":"se_16 <- 5 / sqrt(16); se_64 <- 5 / sqrt(64); round(se_64, 3)", "ok":"Right! Quadrupling sample size from 16 to 64 doubles sqrt(n) from 4 to 8, cutting the standard error in half from 1.25 to 0.625.", "no":"Look at the denominator sqrt(64): doubling sqrt(n) divides the standard error by 2 rather than 4."}
- 0.625, because quadrupling the sample size doubles sqrt(n) and halves the standard error
- 0.312, because quadrupling the sample size divides the standard error by 4
- 2.5, because weighing more bags doubles the spread of the mean
::hint Compute sqrt(64) first, then divide sigma = 5 by that square root.
::hint Moving from 16 bags to 64 bags makes n four times larger, so sqrt(n) only doubles from 4 to 8.

=== step === widget
## Why sample means form a bell curve

If Renu repeated her 16-bag check across 200 mornings with the machine still aimed at 200 grams, each morning would yield a slightly different batch mean. Simulate those 200 sample means below, switch between the histogram and boxplot views, or press Run to draw the plot in R.

::widget chart-plotter {"data":[{"x":"16-bag mean","y":202.47},{"x":"16-bag mean","y":198.54},{"x":"16-bag mean","y":198.37},{"x":"16-bag mean","y":200.69},{"x":"16-bag mean","y":200.44},{"x":"16-bag mean","y":201.09},{"x":"16-bag mean","y":200.16},{"x":"16-bag mean","y":197.20},{"x":"16-bag mean","y":199.88},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":200.71},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":199.78},{"x":"16-bag mean","y":199.64},{"x":"16-bag mean","y":200.03},{"x":"16-bag mean","y":200.74},{"x":"16-bag mean","y":199.34},{"x":"16-bag mean","y":201.43},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":199.02},{"x":"16-bag mean","y":200.51},{"x":"16-bag mean","y":199.00},{"x":"16-bag mean","y":198.94},{"x":"16-bag mean","y":201.80},{"x":"16-bag mean","y":201.28},{"x":"16-bag mean","y":198.21},{"x":"16-bag mean","y":200.02},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":201.53},{"x":"16-bag mean","y":198.32},{"x":"16-bag mean","y":198.47},{"x":"16-bag mean","y":199.78},{"x":"16-bag mean","y":202.16},{"x":"16-bag mean","y":199.18},{"x":"16-bag mean","y":201.04},{"x":"16-bag mean","y":198.38},{"x":"16-bag mean","y":199.37},{"x":"16-bag mean","y":200.78},{"x":"16-bag mean","y":200.87},{"x":"16-bag mean","y":200.29},{"x":"16-bag mean","y":198.31},{"x":"16-bag mean","y":200.87},{"x":"16-bag mean","y":198.77},{"x":"16-bag mean","y":197.30},{"x":"16-bag mean","y":198.98},{"x":"16-bag mean","y":200.57},{"x":"16-bag mean","y":197.48},{"x":"16-bag mean","y":199.84},{"x":"16-bag mean","y":198.97},{"x":"16-bag mean","y":199.07},{"x":"16-bag mean","y":200.12},{"x":"16-bag mean","y":199.13},{"x":"16-bag mean","y":197.80},{"x":"16-bag mean","y":200.76},{"x":"16-bag mean","y":200.69},{"x":"16-bag mean","y":201.83},{"x":"16-bag mean","y":201.21},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":198.79},{"x":"16-bag mean","y":200.77},{"x":"16-bag mean","y":201.27},{"x":"16-bag mean","y":201.27},{"x":"16-bag mean","y":200.33},{"x":"16-bag mean","y":200.18},{"x":"16-bag mean","y":199.12},{"x":"16-bag mean","y":198.85},{"x":"16-bag mean","y":199.67},{"x":"16-bag mean","y":197.76},{"x":"16-bag mean","y":199.71},{"x":"16-bag mean","y":201.51},{"x":"16-bag mean","y":199.76},{"x":"16-bag mean","y":200.59},{"x":"16-bag mean","y":200.43},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":199.16},{"x":"16-bag mean","y":200.59},{"x":"16-bag mean","y":199.75},{"x":"16-bag mean","y":201.48},{"x":"16-bag mean","y":200.12},{"x":"16-bag mean","y":199.14},{"x":"16-bag mean","y":200.80},{"x":"16-bag mean","y":200.91},{"x":"16-bag mean","y":199.74},{"x":"16-bag mean","y":198.54},{"x":"16-bag mean","y":199.06},{"x":"16-bag mean","y":198.51},{"x":"16-bag mean","y":199.38},{"x":"16-bag mean","y":199.22},{"x":"16-bag mean","y":200.47},{"x":"16-bag mean","y":199.64},{"x":"16-bag mean","y":200.83},{"x":"16-bag mean","y":197.75},{"x":"16-bag mean","y":199.14},{"x":"16-bag mean","y":200.96},{"x":"16-bag mean","y":200.15},{"x":"16-bag mean","y":200.96},{"x":"16-bag mean","y":198.31},{"x":"16-bag mean","y":200.52},{"x":"16-bag mean","y":201.24},{"x":"16-bag mean","y":199.31},{"x":"16-bag mean","y":202.80},{"x":"16-bag mean","y":198.80},{"x":"16-bag mean","y":202.92},{"x":"16-bag mean","y":201.02},{"x":"16-bag mean","y":200.26},{"x":"16-bag mean","y":201.97},{"x":"16-bag mean","y":201.69},{"x":"16-bag mean","y":199.63},{"x":"16-bag mean","y":197.66},{"x":"16-bag mean","y":198.49},{"x":"16-bag mean","y":201.00},{"x":"16-bag mean","y":200.15},{"x":"16-bag mean","y":197.57},{"x":"16-bag mean","y":201.75},{"x":"16-bag mean","y":200.11},{"x":"16-bag mean","y":201.83},{"x":"16-bag mean","y":201.48},{"x":"16-bag mean","y":200.89},{"x":"16-bag mean","y":200.97},{"x":"16-bag mean","y":198.35},{"x":"16-bag mean","y":198.07},{"x":"16-bag mean","y":197.10},{"x":"16-bag mean","y":200.38},{"x":"16-bag mean","y":200.28},{"x":"16-bag mean","y":199.43},{"x":"16-bag mean","y":198.03},{"x":"16-bag mean","y":202.62},{"x":"16-bag mean","y":199.20},{"x":"16-bag mean","y":201.97},{"x":"16-bag mean","y":199.45},{"x":"16-bag mean","y":198.72},{"x":"16-bag mean","y":198.18},{"x":"16-bag mean","y":199.16},{"x":"16-bag mean","y":197.56},{"x":"16-bag mean","y":203.77},{"x":"16-bag mean","y":200.38},{"x":"16-bag mean","y":199.20},{"x":"16-bag mean","y":200.06},{"x":"16-bag mean","y":199.88},{"x":"16-bag mean","y":199.34},{"x":"16-bag mean","y":199.57},{"x":"16-bag mean","y":200.11},{"x":"16-bag mean","y":200.61},{"x":"16-bag mean","y":201.96},{"x":"16-bag mean","y":199.52},{"x":"16-bag mean","y":202.12},{"x":"16-bag mean","y":199.82},{"x":"16-bag mean","y":200.71},{"x":"16-bag mean","y":199.99},{"x":"16-bag mean","y":199.54},{"x":"16-bag mean","y":199.54},{"x":"16-bag mean","y":202.54},{"x":"16-bag mean","y":201.09},{"x":"16-bag mean","y":198.44},{"x":"16-bag mean","y":200.17},{"x":"16-bag mean","y":198.90},{"x":"16-bag mean","y":200.99},{"x":"16-bag mean","y":202.44},{"x":"16-bag mean","y":198.55},{"x":"16-bag mean","y":199.60},{"x":"16-bag mean","y":199.36},{"x":"16-bag mean","y":201.66},{"x":"16-bag mean","y":201.19},{"x":"16-bag mean","y":201.36},{"x":"16-bag mean","y":200.29},{"x":"16-bag mean","y":199.95},{"x":"16-bag mean","y":197.36},{"x":"16-bag mean","y":200.39},{"x":"16-bag mean","y":201.84},{"x":"16-bag mean","y":199.19},{"x":"16-bag mean","y":200.00},{"x":"16-bag mean","y":201.10},{"x":"16-bag mean","y":199.77},{"x":"16-bag mean","y":199.41},{"x":"16-bag mean","y":199.05},{"x":"16-bag mean","y":201.42},{"x":"16-bag mean","y":199.58},{"x":"16-bag mean","y":198.20},{"x":"16-bag mean","y":199.99},{"x":"16-bag mean","y":199.66},{"x":"16-bag mean","y":201.81},{"x":"16-bag mean","y":199.75},{"x":"16-bag mean","y":196.50},{"x":"16-bag mean","y":198.00},{"x":"16-bag mean","y":198.72},{"x":"16-bag mean","y":200.94},{"x":"16-bag mean","y":199.65},{"x":"16-bag mean","y":198.19},{"x":"16-bag mean","y":199.85},{"x":"16-bag mean","y":200.35},{"x":"16-bag mean","y":201.39},{"x":"16-bag mean","y":200.67},{"x":"16-bag mean","y":200.53},{"x":"16-bag mean","y":199.01},{"x":"16-bag mean","y":200.30},{"x":"16-bag mean","y":196.12},{"x":"16-bag mean","y":200.68},{"x":"16-bag mean","y":199.93},{"x":"16-bag mean","y":197.57},{"x":"16-bag mean","y":199.22}],"geoms":["histogram","boxplot"],"x":"batch","y":"mean_weight","code":{"histogram":"ggplot(means_df, aes(mean_weight)) +\n  geom_histogram(bins = 20)","boxplot":"ggplot(means_df, aes(batch, mean_weight)) +\n  geom_boxplot()"}}

Because extreme fills cancel inside an average, most batch means cluster near 200 grams, whereas big misses require many bags to err together. That symmetric bell curve is the **normal distribution**, centered near 200 with an empirical spread of 1.32 grams close to 1.25.

::fill-blank {"gate":true, "prompt":"When individual bags vary with known sigma, 16-bag averages cluster into a symmetric ___ centered on the true mean, and their batch-to-batch spread is the ___.", "blanks":["normal distribution","standard error"], "bank":["normal distribution","standard error","skewed curve","sample variance"], "ok":"Exactly right: sample means follow a normal distribution whose spread is the standard error.", "no":"Check the highlighted blank. One names the symmetric bell curve; the other names the spread of a sample mean."}
::hint The symmetric bell shape around 200 grams is the foundational curve in statistics.
::hint Dividing sigma by sqrt(n) gives the spread of sample averages, not the variance of single bags.

=== step === concept
## Estimating spread from the sample itself

Now suppose Renu did not have a trusted long-run sigma of 5 grams handed to her, so her only estimate of machine scatter had to come from these same 16 bags.

Measuring the **sample standard deviation** (`s`) requires subtracting the batch mean from every bag first, so once that mean is fixed, only `n - 1` bags remain free to vary before the final weight is locked. That count of free deviations (`df = 15`) is the **degrees of freedom**.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/why-df-n-minus-1.svg" alt="Why degrees of freedom equals n minus 1" class="lesson-diagram">

Replacing known `sigma` with sample `s` turns the z ratio into a **t statistic**. Compute `s`, the estimated standard error, and Renu's `t_stat` directly below.

```r
# Estimate spread from Renu's 16 bags and compute her t statistic
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

s <- sd(bagsA)
se_est <- s / sqrt(length(bagsA))
t_stat <- (mean(bagsA) - 200) / se_est
df_A <- length(bagsA) - 1

round(s, 3)
#> [1] 6.114
round(se_est, 3)
#> [1] 1.528
round(t_stat, 3)
#> [1] 0.442
df_A
#> [1] 15
```

Because this particular batch was slightly noisier than 5 grams (`s = 6.114`), the estimated standard error rises to 1.528 and `t_stat` drops from 0.54 to 0.442 on 15 degrees of freedom.

=== step === widget
## Why t has heavier tails than the normal

If Renu repeated this 16-bag check every morning, `s` itself would bounce up and down from batch to batch. Whenever a small batch happens to produce an unusually small `s`, dividing by that smaller standard error stretches the ratio outward, which pushes extra probability into the tails of the **Student t distribution**.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/z-vs-t-flow.svg" alt="Known sigma gives Normal z while estimated sample s gives Student t with heavier tails" class="lesson-diagram">

Drag the `df` slider below to watch the solid t curve settle toward the dashed standard normal curve, then lock in your estimate for the 97.5% cutoff at `df = 15`.

::widget dist-shapes {"dist": "t", "df": 15}

::slider-guess {"gate":true, "min":1.5, "max":3.5, "step":0.05, "start":2.8, "answer":2.13, "tol":0.2, "label":"Estimate the 97.5% cutoff for t with df = 15:", "ok":"Right in the zone! The exact cutoff is qt(0.975, df = 15) = 2.131, versus 1.960 for the standard normal.", "no":"Remember that the standard normal cutoff is 1.96, so estimating s at df = 15 nudges the cutoff slightly higher without exceeding 2.5."}
::hint Compare the widget readout at df = 15 against the normal benchmark of 1.960.
::hint At df = 15, the 97.5% t cutoff sits roughly 9% wider than 1.960, just above 2.1.

=== step === concept
## How t behaves as sample size grows

With only 6 bags (`df = 5`), sample `s` swings widely from morning to morning, forcing the 97.5% t cutoff all the way out to 2.571. Once you weigh 101 bags (`df = 100`), `s` barely wavers around the true population spread, so the cutoff shrinks back to 1.984, nearly matching the standard normal's 1.960.

Select every statement that holds true for the Student t distribution.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on! Small samples widen the tails because s is noisy, and that gap vanishes as df climbs.", "no":"Re-check each choice carefully: t stays symmetric around zero, and its tails pull back toward the normal as df rises."}
- Has heavier tails than the standard normal when n is small
- Is always skewed to the right because sample spread is positive
- Approaches the standard normal bell curve as degrees of freedom grow large
- Can never take negative values
::hint Think about whether sample means below 200 produce negative t values just as often as positive ones.
::hint Watch the solid t curve in the widget above as df increases from 5 toward 30.

=== step === quiz
## Quick check: why the t cutoff is wider

Renu weighs 16 bags, computes `s = 6.114`, and builds a 95% interval using `qt(0.975, df = 15) = 2.131` instead of `1.960`. Why does the t interval require that extra width?

::quiz {"correct": 2, "gate": true, "retry": true}
- Because any sample smaller than 30 bags has a skewed distribution rather than a symmetric bell curve. ::no Not quite. Both z and t stay symmetric around zero; the extra width comes from estimating sigma with a noisy s on a small sample, and it shrinks away as df grows.
- Because s had to be estimated from the same 16 bags as the mean, and batch-to-batch noise in s adds uncertainty to the ratio. ::ok Exactly right. Because s varies from one batch to the next, dividing by an estimated standard error puts extra probability into the tails.
- Because the t cutoff stays substantially wider than 1.960 even when sample size reaches several thousand bags. ::no Not quite. Both z and t stay symmetric around zero; the extra width comes from estimating sigma with a noisy s on a small sample, and it shrinks away as df grows.
::hint Contrast what is known in a z statistic against what must be estimated from the sample in a t statistic.
::hint Recall what happens to the gap between qt(0.975, df) and 1.960 once df reaches 100 or higher.

=== step === tryit
## Your turn: compute degrees of freedom and a t cutoff

Renu tests a smaller batch of 9 coffee bags. Fill in `df_small` and complete `qt(0.975, df = ...)` below, then run the code to check the batch t statistic and the 97.5% t cutoff.

```r
# Weigh a small batch of 9 coffee bags, compute its t statistic, and find the 97.5% cutoff
bags_small <- c(197.2, 203.1, 198.4, 206.0, 201.5, 195.8, 204.2, 199.0, 202.9)

df_small <- ____
t_small <- (mean(bags_small) - 200) / (sd(bags_small) / sqrt(length(bags_small)))
t_cutoff <- qt(0.975, df = ____)

round(t_small, 3)
round(t_cutoff, 3)
```
::check {"regex": "df_small\\s*<-\\s*(?:8(?![0-9.])|length[(]\\s*bags_small\\s*[)]\\s*-\\s*1(?![0-9.]))[\\s\\S]*qt[(]\\s*0\\.975\\s*,\\s*(?:df\\s*=\\s*)?(?:df_small|8(?![0-9.])|length[(]\\s*bags_small\\s*[)]\\s*-\\s*1(?![0-9.]))\\s*[)]", "gate": true, "ok": "Exact! With 9 bags, df_small is 8 and qt(0.975, df = 8) = 2.306, comfortably above t_small = 0.781.", "no": "Set df_small to length(bags_small) - 1 (or 8) and pass that degrees of freedom into qt(0.975, df = ...)."}
::hint Degrees of freedom for one sample mean equals n minus 1, where length(bags_small) is 9.
::hint Pass df_small (or 8) as the second argument inside qt(0.975, df = ...).
::solution
```r
# Degrees of freedom and 97.5% t cutoff for the 9-bag batch
bags_small <- c(197.2, 203.1, 198.4, 206.0, 201.5, 195.8, 204.2, 199.0, 202.9)

df_small <- length(bags_small) - 1
t_small <- (mean(bags_small) - 200) / (sd(bags_small) / sqrt(length(bags_small)))
t_cutoff <- qt(0.975, df = df_small)

round(t_small, 3)
#> [1] 0.781
round(t_cutoff, 3)
#> [1] 2.306
```

With 9 bags, `df_small` drops to 8 and the 97.5% cutoff widens to 2.306, compared with 2.131 for 16 bags and 1.960 for the standard normal. Because `t_small = 0.781` stays well inside that threshold, the small batch mean remains in line with 200 grams.

=== step === concept
::prose-only the sources are text, not a visual
## References

Four sources to explore the normal and Student t distributions further:

- [Student (1908), *The Probable Error of a Mean*, Biometrika](https://doi.org/10.2307/2331554) - the original paper deriving the t distribution for small-sample means.
- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 5](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - formal properties of sample means and the normal and t families.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6, Gallery of Distributions](https://www.itl.nist.gov/div898/handbook/eda/section3/eda36.htm) - reference formulas and shapes for standard distributions, free to read.
- [R documentation: the Student t distribution (`TDist`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html) - R Core Team reference for `dt()`, `pt()`, and `qt()`.

=== step === complete
## Two ways to score a sample mean

From Renu's 16 bags, you computed `z = 0.54` with known `sigma = 5`, then switched to `t = 0.442` on `df = 15` using sample `s = 6.114`. Estimating spread from the sample pushes mass into the tails, widening the 95% cutoff from 1.960 to 2.131.

Next, in *Chi-Squared and F Distributions*, you will keep Renu's coffee bags on the scale and shift from checking the mean to testing whether one machine's variance is too high or differs from another machine.
