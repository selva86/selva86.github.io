---
title: "Probability and Estimation Lesson 2: Normal, t, Chi-Squared, and F Distributions"
catalog_blurb: "Why your t interval is wider than normal, and when a variance is unusual."
description: "Normal, t, chi-squared and F are not four shapes to memorise. Each is the distribution of one real quantity you compute: a mean, a variance, or a ratio of two."
keywords: "normal distribution, t distribution, chi-squared distribution, F distribution, degrees of freedom, standard error, sample variance, confidence interval, R"
post_type: "LESSON"
curriculum_id: "4.10.2"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "2"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Counting-Outcomes-Binomial-and-Poisson.html"
course_prev: "What-a-Random-Variable-Really-Is.html"
---

=== step === cover
## Normal, t, Chi-Squared, and F Distributions

Renu runs a small coffee roastery. One of her machines, Machine A, fills bags labelled 200 grams, and it has run long enough that she trusts its long-run bag-to-bag standard deviation: 5 grams. One morning she pulls 16 bags off the line and weighs each one.

Here is what those 16 bags weighed against the 200 gram label.

::widget chart-plotter {"data":[{"x":1,"y":204},{"x":2,"y":202.6},{"x":3,"y":208.7},{"x":4,"y":193.6},{"x":5,"y":211},{"x":6,"y":202.2},{"x":7,"y":192.1},{"x":8,"y":195.3},{"x":9,"y":200.3},{"x":10,"y":200},{"x":11,"y":188.6},{"x":12,"y":203.8},{"x":13,"y":197.3},{"x":14,"y":200.9},{"x":15,"y":202.8},{"x":16,"y":207.6}],"geoms":["bar"],"x":"bag","y":"weight","code":{"bar":"ggplot(machineA, aes(factor(bag), weight)) +\n  geom_col() +\n  geom_hline(yintercept = 200, linetype = \"dashed\")"}}

Some bags ran over the label, some under, and only one bag landed right on 200.

Nearly every statistical test leans on four distributions built to answer questions about noisy data like this: the normal, the t, the chi-squared and the F. Each one describes how a specific summary number behaves from batch to batch: a sample mean, a sample mean scaled by an estimated spread, a measure of how scattered one batch is, or a comparison of scatter across two machines. You will build all four directly from Renu's 16 bags, one question at a time.

=== step === concept
## The normal: the distribution of the sample mean

Start with the first question: does the average of these 16 bags look consistent with a machine that targets 200 grams and has a 5 gram standard deviation?

The 16 readings average to 200.675 grams. On its own, that number does not settle anything. Even on a machine calibrated right on 200, the average of 16 bags will almost never land on 200 on the nose. You need to judge whether 200.675 is an ordinary wobble or a surprising miss.

To judge that, check how much a 16-bag mean typically varies from batch to batch. Individual bags bounce around by about 5 grams, but when you average 16 of them, heavy bags and light bags tend to offset each other, so the average stays much closer to 200. Its spread is 5 divided by the square root of 16, or 1.25 grams. That spread of a sample mean is its **standard error**.

Now you can measure how far 200.675 sits from 200 in units of that standard error: take the sample mean, subtract the target, and divide by the standard error. That scaled distance is called a **z statistic**.

```r
# Recreate Renu's 16 sampled bags, then see where many simulated 16-bag means land if sigma really is 5
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

sigma_known <- 5
se_known <- sigma_known / sqrt(16)
z <- (mean(bagsA) - 200) / se_known
round(se_known, 2)
#> [1] 1.25
round(z, 2)
#> [1] 0.54

set.seed(42)
means_sim <- replicate(2000, mean(rnorm(16, 200, 5)))
round(mean(means_sim), 3)
#> [1] 200.008
round(sd(means_sim), 3)
#> [1] 1.266

library(ggplot2)
ggplot(data.frame(mean_weight = means_sim), aes(mean_weight)) +
  geom_histogram(bins = 30) +
  geom_vline(xintercept = mean(bagsA), linetype = "dashed")
```

Here z comes out to 0.54, meaning Renu's batch mean sits just over half a standard error above 200. That is well within ordinary batch-to-batch noise.

The histogram shows why. Each bar counts how many of the 2,000 simulated 16-bag means fell in that weight range, all drawn from the same 200 gram, 5 gram setup. Those means pile up into the bell curve described by the **normal distribution**, centred near 200 with a spread close to the 1.25 from the formula. The dashed line is Renu's batch mean, right in the thick of the pile.

Notice the catch behind that bell curve: the z calculation only works when you already know the machine's true sigma. Most of the time you do not have a trusted long-run sigma handed to you, so your only estimate of spread comes from the same 16 bags you just weighed.

=== step === widget
## The t distribution: estimating sigma from the sample

Suppose Renu did not have a trusted long-run sigma to lean on, and had to estimate the machine's spread from this single batch of 16 bags alone.

```r
# Estimate sigma from the sample's own standard deviation, and compute Renu's t statistic
s <- sd(bagsA)
se_est <- s / sqrt(16)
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

The sample standard deviation, s, comes out to 6.114, a bit above the 5 grams assumed earlier. Dividing by the square root of 16 gives an estimated standard error of 1.528 instead of 1.25. Running the same calculation as before, sample mean minus target divided by standard error, gives 0.442 instead of 0.54.

That ratio, a sample mean measured against an estimated standard error, is a **t statistic**, and it follows the **t distribution**. Every t distribution is indexed by its **degrees of freedom**, written df. Here df is 16 minus 1, or 15, because computing s uses the sample mean from these same 16 bags; once that average is fixed, only 15 of the bags can vary freely before the last weight is forced.

You cannot just reuse the normal distribution for this ratio because s itself changes from batch to batch. On another morning, 16 bags from the same machine would give a different s. In batches where s happens to come out small by chance, dividing by a smaller standard error stretches the ratio far out from zero, which makes the distribution noisier and gives it heavier tails than a z statistic built from a known sigma.

::widget dist-shapes {"dist": "t", "df": 15}

At df = 15, Renu's degrees of freedom, the solid t curve sits slightly lower in the centre and fuller in the tails than the dashed standard normal behind it. Check the cutoff reported for a 95% interval: it is wider than the normal's 1.960. That extra width accounts for the uncertainty added when sigma is estimated from the same small batch as the mean.

Drag the df slider upward. As df passes 30 and keeps climbing, the solid t curve pulls in toward the dashed normal and the cutoff moves closer to 1.960. With a larger sample, s varies much less from batch to batch and behaves close to a known sigma, so the gap between t and normal mainly matters when your sample is small.

[KEY INSIGHT]
The normal distribution describes a sample mean scaled by a sigma you already know. The t distribution describes the same sample mean scaled by a sigma estimated from the same data, and that extra uncertainty is why a t interval is wider than a normal one.

=== step === quiz
## Quick check: why is the t cutoff wider than the normal's

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Because any sample of only 16 bags is too small for inference, no matter what you compute from it. ::no
- Because sigma itself had to be estimated from the same small sample that produced the mean, and that estimate varies from sample to sample. ::ok Right. Sigma came from the same 16 bags that gave you the mean, and that estimate of sigma moves around every time you draw a new sample. The wider cutoff reflects exactly that extra uncertainty.
- Because the t distribution stays noticeably wider than the normal even at huge sample sizes, no matter how large df gets. ::no Not quite. Drag the widget's df slider past 30 and climb higher: the t cutoff pulls down toward the normal's 1.960 and the two curves nearly merge. The widening matters because sigma was estimated from a small sample; as the sample grows, the estimated spread behaves more like a known one.

=== step === concept
## The chi-squared distribution: a sum of squared normals

Now ask a different question about Renu's 16 bags: is their spread ordinary for a machine with sigma = 5, or is the machine running unusually loose or unusually tight today?

A sample variance starts by squaring each bag's distance from the batch mean and adding those squares together. When you divide that sum of squares by the true variance (5 squared, or 25), the result behaves like adding up 15 squared independent standard normal values, 15 instead of 16 because the batch mean uses up 1 degree of freedom. Repeat that sum of 15 squared standard normals many times, and the values follow the **chi-squared distribution** with 15 degrees of freedom.

```r
# Build chi-squared(15) directly as a sum of squared standard normals, then place Renu's own variance statistic inside it
set.seed(1)
chisq_proof <- replicate(20000, sum(rnorm(15)^2))
round(quantile(chisq_proof, c(0.05, 0.5, 0.95)), 2)
#>    5%   50%   95%
#>  7.29 14.36 24.97
round(qchisq(c(0.05, 0.5, 0.95), df = 15), 2)
#> [1]  7.26 14.34 25.00

renu_chisq <- (length(bagsA) - 1) * var(bagsA) / sigma_known^2
round(renu_chisq, 3)
#> [1] 22.426
round(qchisq(c(0.025, 0.975), df = 15), 3)
#> [1]  6.262 27.488
```

Across 20,000 simulated sums, the 5th, 50th and 95th percentiles are 7.29, 14.36 and 24.97, matching the theoretical values from `qchisq()`: 7.26, 14.34 and 25.00. The function `qchisq()` computes those same percentiles directly without running a simulation.

Apply that scaling to Renu's 16 bags: multiply her sample variance by (16 minus 1) and divide by sigma squared (25). If Machine A's true sigma is 5, that number comes from a chi-squared distribution with 15 degrees of freedom. Her batch gives 22.426. The middle 95% band from `qchisq()` runs from 6.262 to 27.488, and 22.426 sits inside it, so Machine A's spread today does not look out of line.

=== step === widget
## The chi-squared shape, and where Renu's variance falls

::widget chart-plotter {"data":[{"x":"chisq(15)","y":9.22},{"x":"chisq(15)","y":11.46},{"x":"chisq(15)","y":10.87},{"x":"chisq(15)","y":18.31},{"x":"chisq(15)","y":7.15},{"x":"chisq(15)","y":10.74},{"x":"chisq(15)","y":7.87},{"x":"chisq(15)","y":8.61},{"x":"chisq(15)","y":14.22},{"x":"chisq(15)","y":24.25},{"x":"chisq(15)","y":27.74},{"x":"chisq(15)","y":18.57},{"x":"chisq(15)","y":19.13},{"x":"chisq(15)","y":20.89},{"x":"chisq(15)","y":13.08},{"x":"chisq(15)","y":14.66},{"x":"chisq(15)","y":18.26},{"x":"chisq(15)","y":15.57},{"x":"chisq(15)","y":12.43},{"x":"chisq(15)","y":12.7},{"x":"chisq(15)","y":26.4},{"x":"chisq(15)","y":9.19},{"x":"chisq(15)","y":18.72},{"x":"chisq(15)","y":15.43},{"x":"chisq(15)","y":18.95},{"x":"chisq(15)","y":16.09},{"x":"chisq(15)","y":9.84},{"x":"chisq(15)","y":15.55},{"x":"chisq(15)","y":13.73},{"x":"chisq(15)","y":20.9},{"x":"chisq(15)","y":22.67},{"x":"chisq(15)","y":20.2},{"x":"chisq(15)","y":23.74},{"x":"chisq(15)","y":13.57},{"x":"chisq(15)","y":12.67},{"x":"chisq(15)","y":5.28},{"x":"chisq(15)","y":10.19},{"x":"chisq(15)","y":17.77},{"x":"chisq(15)","y":10.27},{"x":"chisq(15)","y":12.01},{"x":"chisq(15)","y":18.52},{"x":"chisq(15)","y":9.38},{"x":"chisq(15)","y":15.52},{"x":"chisq(15)","y":11.71},{"x":"chisq(15)","y":18.47},{"x":"chisq(15)","y":6.97},{"x":"chisq(15)","y":7.78},{"x":"chisq(15)","y":14.29},{"x":"chisq(15)","y":20.23},{"x":"chisq(15)","y":21.31},{"x":"chisq(15)","y":9.19},{"x":"chisq(15)","y":7.68},{"x":"chisq(15)","y":13.24},{"x":"chisq(15)","y":19.47},{"x":"chisq(15)","y":10.74},{"x":"chisq(15)","y":21.52},{"x":"chisq(15)","y":16.41},{"x":"chisq(15)","y":18.01},{"x":"chisq(15)","y":10.94},{"x":"chisq(15)","y":9.12},{"x":"chisq(15)","y":11.44},{"x":"chisq(15)","y":14.22},{"x":"chisq(15)","y":12.41},{"x":"chisq(15)","y":16.66},{"x":"chisq(15)","y":9.77},{"x":"chisq(15)","y":20.5},{"x":"chisq(15)","y":28.53},{"x":"chisq(15)","y":17.02},{"x":"chisq(15)","y":15.75},{"x":"chisq(15)","y":17.81},{"x":"chisq(15)","y":17.2},{"x":"chisq(15)","y":23.71},{"x":"chisq(15)","y":29.18},{"x":"chisq(15)","y":17.24},{"x":"chisq(15)","y":6.54},{"x":"chisq(15)","y":12.46},{"x":"chisq(15)","y":12.18},{"x":"chisq(15)","y":8.99},{"x":"chisq(15)","y":17.98},{"x":"chisq(15)","y":12.34},{"x":"chisq(15)","y":6.66},{"x":"chisq(15)","y":7.96},{"x":"chisq(15)","y":9.14},{"x":"chisq(15)","y":14.36},{"x":"chisq(15)","y":5.47},{"x":"chisq(15)","y":21.08},{"x":"chisq(15)","y":11.21},{"x":"chisq(15)","y":10.44},{"x":"chisq(15)","y":12.14},{"x":"chisq(15)","y":13.12},{"x":"chisq(15)","y":12.44},{"x":"chisq(15)","y":18.65},{"x":"chisq(15)","y":20.42},{"x":"chisq(15)","y":8.64},{"x":"chisq(15)","y":18.53},{"x":"chisq(15)","y":16.61},{"x":"chisq(15)","y":8.22},{"x":"chisq(15)","y":17.89},{"x":"chisq(15)","y":20.84},{"x":"chisq(15)","y":22.97},{"x":"chisq(15)","y":10.93},{"x":"chisq(15)","y":16.9},{"x":"chisq(15)","y":13.24},{"x":"chisq(15)","y":19.12},{"x":"chisq(15)","y":10.3},{"x":"chisq(15)","y":14},{"x":"chisq(15)","y":16.99},{"x":"chisq(15)","y":11.64},{"x":"chisq(15)","y":13.3},{"x":"chisq(15)","y":19.91},{"x":"chisq(15)","y":18.18},{"x":"chisq(15)","y":9.67},{"x":"chisq(15)","y":14.04},{"x":"chisq(15)","y":8.73},{"x":"chisq(15)","y":25.7},{"x":"chisq(15)","y":12.9},{"x":"chisq(15)","y":8.22},{"x":"chisq(15)","y":13.41},{"x":"chisq(15)","y":20.54},{"x":"chisq(15)","y":31.12},{"x":"chisq(15)","y":12.6},{"x":"chisq(15)","y":14.54},{"x":"chisq(15)","y":21.36},{"x":"chisq(15)","y":12.38},{"x":"chisq(15)","y":13.18},{"x":"chisq(15)","y":12.14},{"x":"chisq(15)","y":17.98},{"x":"chisq(15)","y":11.83},{"x":"chisq(15)","y":8.52},{"x":"chisq(15)","y":18.81},{"x":"chisq(15)","y":21.65},{"x":"chisq(15)","y":5.02},{"x":"chisq(15)","y":10.3},{"x":"chisq(15)","y":16.45},{"x":"chisq(15)","y":21.2},{"x":"chisq(15)","y":22.3},{"x":"chisq(15)","y":11.17},{"x":"chisq(15)","y":27.66},{"x":"chisq(15)","y":16.09},{"x":"chisq(15)","y":6.94},{"x":"chisq(15)","y":12.35},{"x":"chisq(15)","y":18.3},{"x":"chisq(15)","y":14.88},{"x":"chisq(15)","y":8.51},{"x":"chisq(15)","y":9.68},{"x":"chisq(15)","y":13.91},{"x":"chisq(15)","y":17.03},{"x":"chisq(15)","y":4.2},{"x":"chisq(15)","y":9.62},{"x":"chisq(15)","y":25.02},{"x":"chisq(15)","y":16.7},{"x":"chisq(15)","y":6.92},{"x":"chisq(15)","y":13.16},{"x":"chisq(15)","y":19.16},{"x":"chisq(15)","y":25.05},{"x":"chisq(15)","y":9.4},{"x":"chisq(15)","y":17.56},{"x":"chisq(15)","y":9.29},{"x":"chisq(15)","y":20.43},{"x":"chisq(15)","y":17.41},{"x":"chisq(15)","y":13.74},{"x":"chisq(15)","y":21.27},{"x":"chisq(15)","y":9.96},{"x":"chisq(15)","y":16.76},{"x":"chisq(15)","y":18.96},{"x":"chisq(15)","y":14.31},{"x":"chisq(15)","y":14.99},{"x":"chisq(15)","y":19.55},{"x":"chisq(15)","y":14.35},{"x":"chisq(15)","y":24.31},{"x":"chisq(15)","y":11.71},{"x":"chisq(15)","y":12.91},{"x":"chisq(15)","y":13.53},{"x":"chisq(15)","y":15.25},{"x":"chisq(15)","y":13.28},{"x":"chisq(15)","y":13.84},{"x":"chisq(15)","y":20.41},{"x":"chisq(15)","y":11.94},{"x":"chisq(15)","y":15.48},{"x":"chisq(15)","y":13.46},{"x":"chisq(15)","y":7.23},{"x":"chisq(15)","y":19.14},{"x":"chisq(15)","y":14.55},{"x":"chisq(15)","y":12.26},{"x":"chisq(15)","y":15.43},{"x":"chisq(15)","y":14.77},{"x":"chisq(15)","y":10.46},{"x":"chisq(15)","y":21.77},{"x":"chisq(15)","y":17.16},{"x":"chisq(15)","y":18.35},{"x":"chisq(15)","y":18.08},{"x":"chisq(15)","y":6.88},{"x":"chisq(15)","y":12.8},{"x":"chisq(15)","y":11.37},{"x":"chisq(15)","y":13.99},{"x":"chisq(15)","y":26.05},{"x":"chisq(15)","y":15.97},{"x":"chisq(15)","y":19.7},{"x":"chisq(15)","y":15.94},{"x":"chisq(15)","y":15.52},{"x":"chisq(15)","y":11.87},{"x":"chisq(15)","y":9.61},{"x":"chisq(15)","y":19.13},{"x":"chisq(15)","y":18.54},{"x":"chisq(15)","y":16.66},{"x":"chisq(15)","y":11.46},{"x":"chisq(15)","y":7.68},{"x":"chisq(15)","y":12.74},{"x":"chisq(15)","y":20.3},{"x":"chisq(15)","y":16.72},{"x":"chisq(15)","y":19.93},{"x":"chisq(15)","y":10.44},{"x":"chisq(15)","y":12.83},{"x":"chisq(15)","y":24.08},{"x":"chisq(15)","y":14.09},{"x":"chisq(15)","y":15.41},{"x":"chisq(15)","y":11.03},{"x":"chisq(15)","y":21.06},{"x":"chisq(15)","y":18.81},{"x":"chisq(15)","y":16.33},{"x":"chisq(15)","y":22.8},{"x":"chisq(15)","y":19.36},{"x":"chisq(15)","y":20.23},{"x":"chisq(15)","y":13.93},{"x":"chisq(15)","y":10.04},{"x":"chisq(15)","y":22.34},{"x":"chisq(15)","y":15.65},{"x":"chisq(15)","y":17.24},{"x":"chisq(15)","y":6.56},{"x":"chisq(15)","y":17.76},{"x":"chisq(15)","y":16.36},{"x":"chisq(15)","y":14.23},{"x":"chisq(15)","y":23.82},{"x":"chisq(15)","y":20.72},{"x":"chisq(15)","y":15.33},{"x":"chisq(15)","y":14.92},{"x":"chisq(15)","y":9.88},{"x":"chisq(15)","y":15.38},{"x":"chisq(15)","y":14.02},{"x":"chisq(15)","y":11.48},{"x":"chisq(15)","y":15.67},{"x":"chisq(15)","y":17.32},{"x":"chisq(15)","y":10.39},{"x":"chisq(15)","y":11.31},{"x":"chisq(15)","y":26.11},{"x":"chisq(15)","y":21.53},{"x":"chisq(15)","y":7.85},{"x":"chisq(15)","y":17.63},{"x":"chisq(15)","y":7.01},{"x":"chisq(15)","y":14.78},{"x":"chisq(15)","y":10.7},{"x":"chisq(15)","y":16.22},{"x":"chisq(15)","y":7.1},{"x":"chisq(15)","y":16.92},{"x":"chisq(15)","y":8.76},{"x":"chisq(15)","y":15.86},{"x":"chisq(15)","y":23.53},{"x":"chisq(15)","y":14.89},{"x":"chisq(15)","y":17.18},{"x":"chisq(15)","y":12.67},{"x":"chisq(15)","y":14.09},{"x":"chisq(15)","y":14.57},{"x":"chisq(15)","y":6.58},{"x":"chisq(15)","y":9.78},{"x":"chisq(15)","y":14.73},{"x":"chisq(15)","y":26.44},{"x":"chisq(15)","y":23.97},{"x":"chisq(15)","y":16.38},{"x":"chisq(15)","y":15.63},{"x":"chisq(15)","y":20.79},{"x":"chisq(15)","y":25.5},{"x":"chisq(15)","y":12.86},{"x":"chisq(15)","y":11.9},{"x":"chisq(15)","y":6.28},{"x":"chisq(15)","y":7.04},{"x":"chisq(15)","y":20.63},{"x":"chisq(15)","y":20.48},{"x":"chisq(15)","y":27.13},{"x":"chisq(15)","y":7.89},{"x":"chisq(15)","y":13.7},{"x":"chisq(15)","y":15.35},{"x":"chisq(15)","y":16.54},{"x":"chisq(15)","y":9.81},{"x":"chisq(15)","y":18.6},{"x":"chisq(15)","y":14.64},{"x":"chisq(15)","y":19.8},{"x":"chisq(15)","y":12.53},{"x":"chisq(15)","y":18.25},{"x":"chisq(15)","y":13.15},{"x":"chisq(15)","y":9.41},{"x":"chisq(15)","y":14.48},{"x":"chisq(15)","y":20.61},{"x":"chisq(15)","y":7.78},{"x":"chisq(15)","y":14.26},{"x":"chisq(15)","y":10.81},{"x":"chisq(15)","y":8.01},{"x":"chisq(15)","y":14.23},{"x":"chisq(15)","y":8.2},{"x":"chisq(15)","y":22.62},{"x":"chisq(15)","y":20.07},{"x":"chisq(15)","y":11.87},{"x":"chisq(15)","y":16.41},{"x":"chisq(15)","y":14.36},{"x":"chisq(15)","y":21.53},{"x":"chisq(15)","y":18.54},{"x":"chisq(15)","y":9.88},{"x":"chisq(15)","y":21.04},{"x":"chisq(15)","y":6.07},{"x":"chisq(15)","y":22.62},{"x":"chisq(15)","y":27.37},{"x":"chisq(15)","y":18.78},{"x":"chisq(15)","y":11.8},{"x":"chisq(15)","y":12.74},{"x":"chisq(15)","y":13.88},{"x":"chisq(15)","y":9.41},{"x":"chisq(15)","y":27.21},{"x":"chisq(15)","y":13.75},{"x":"chisq(15)","y":9.55},{"x":"chisq(15)","y":19.71},{"x":"chisq(15)","y":4.92},{"x":"chisq(15)","y":15.22},{"x":"chisq(15)","y":12.49},{"x":"chisq(15)","y":17.63},{"x":"chisq(15)","y":12.75},{"x":"chisq(15)","y":8.83},{"x":"chisq(15)","y":15.11},{"x":"chisq(15)","y":13.44},{"x":"chisq(15)","y":26.48},{"x":"chisq(15)","y":14.18},{"x":"chisq(15)","y":21.48},{"x":"chisq(15)","y":15.43},{"x":"chisq(15)","y":17.02},{"x":"chisq(15)","y":21.74},{"x":"chisq(15)","y":25.09},{"x":"chisq(15)","y":10.94},{"x":"chisq(15)","y":7.97},{"x":"chisq(15)","y":19},{"x":"chisq(15)","y":5.09},{"x":"chisq(15)","y":11.15},{"x":"chisq(15)","y":15.72},{"x":"chisq(15)","y":18.34},{"x":"chisq(15)","y":12.62},{"x":"chisq(15)","y":8.03},{"x":"chisq(15)","y":15.2},{"x":"chisq(15)","y":14.21},{"x":"chisq(15)","y":8.35},{"x":"chisq(15)","y":11.18},{"x":"chisq(15)","y":9.65},{"x":"chisq(15)","y":13.72},{"x":"chisq(15)","y":16.94},{"x":"chisq(15)","y":22.88},{"x":"chisq(15)","y":20.75},{"x":"chisq(15)","y":11.51},{"x":"chisq(15)","y":14.19},{"x":"chisq(15)","y":15.73},{"x":"chisq(15)","y":18.95},{"x":"chisq(15)","y":12.83},{"x":"chisq(15)","y":14.34},{"x":"chisq(15)","y":18.06},{"x":"chisq(15)","y":16.95},{"x":"chisq(15)","y":13.85},{"x":"chisq(15)","y":27.06},{"x":"chisq(15)","y":19.26},{"x":"chisq(15)","y":17.03},{"x":"chisq(15)","y":12.43},{"x":"chisq(15)","y":8.29},{"x":"chisq(15)","y":14.55},{"x":"chisq(15)","y":14.75},{"x":"chisq(15)","y":10.97},{"x":"chisq(15)","y":34.75},{"x":"chisq(15)","y":10.05},{"x":"chisq(15)","y":22.07},{"x":"chisq(15)","y":8.77},{"x":"chisq(15)","y":15.87},{"x":"chisq(15)","y":18.63},{"x":"chisq(15)","y":18.21},{"x":"chisq(15)","y":6.32},{"x":"chisq(15)","y":13.13},{"x":"chisq(15)","y":13.21},{"x":"chisq(15)","y":16.39},{"x":"chisq(15)","y":25.99},{"x":"chisq(15)","y":17.62},{"x":"chisq(15)","y":18.17},{"x":"chisq(15)","y":11.95},{"x":"chisq(15)","y":15.42},{"x":"chisq(15)","y":17.47},{"x":"chisq(15)","y":4.92},{"x":"chisq(15)","y":11.51},{"x":"chisq(15)","y":14.35},{"x":"chisq(15)","y":12.22},{"x":"chisq(15)","y":17.84},{"x":"chisq(15)","y":16.19},{"x":"chisq(15)","y":6.56},{"x":"chisq(15)","y":13.53},{"x":"chisq(15)","y":8.46},{"x":"chisq(15)","y":19.55},{"x":"chisq(15)","y":8.59},{"x":"chisq(15)","y":12.43},{"x":"chisq(15)","y":17.12},{"x":"chisq(15)","y":13.74},{"x":"chisq(15)","y":16.8},{"x":"chisq(15)","y":9.21},{"x":"chisq(15)","y":12.82},{"x":"chisq(15)","y":19.71},{"x":"chisq(15)","y":12.56},{"x":"chisq(15)","y":20.33},{"x":"chisq(15)","y":7.68},{"x":"chisq(15)","y":15.24},{"x":"chisq(15)","y":32.57},{"x":"chisq(15)","y":5.1},{"x":"chisq(15)","y":9.41},{"x":"chisq(15)","y":15.36},{"x":"chisq(15)","y":22.37},{"x":"chisq(15)","y":11.99},{"x":"chisq(15)","y":20.38},{"x":"chisq(15)","y":15.48},{"x":"chisq(15)","y":6.95},{"x":"chisq(15)","y":15.7},{"x":"chisq(15)","y":14.75},{"x":"chisq(15)","y":15.49},{"x":"chisq(15)","y":16.49},{"x":"chisq(15)","y":27.88},{"x":"chisq(15)","y":11.74},{"x":"chisq(15)","y":9.99},{"x":"chisq(15)","y":20.13},{"x":"chisq(15)","y":10.71},{"x":"chisq(15)","y":15.63},{"x":"chisq(15)","y":14.55},{"x":"chisq(15)","y":18.03},{"x":"chisq(15)","y":10.25},{"x":"chisq(15)","y":15.71},{"x":"chisq(15)","y":20.98},{"x":"chisq(15)","y":12.92},{"x":"chisq(15)","y":23.22},{"x":"chisq(15)","y":14.11},{"x":"chisq(15)","y":19.84},{"x":"chisq(15)","y":8.48},{"x":"chisq(15)","y":11},{"x":"chisq(15)","y":24.12},{"x":"chisq(15)","y":23.63},{"x":"chisq(15)","y":16.25},{"x":"chisq(15)","y":10.18},{"x":"chisq(15)","y":11.59},{"x":"chisq(15)","y":12.15},{"x":"chisq(15)","y":13.94},{"x":"chisq(15)","y":14.28},{"x":"chisq(15)","y":13.67},{"x":"chisq(15)","y":18.74},{"x":"chisq(15)","y":13.49},{"x":"chisq(15)","y":13.46},{"x":"chisq(15)","y":13.34},{"x":"chisq(15)","y":19.91},{"x":"chisq(15)","y":18},{"x":"chisq(15)","y":26.67},{"x":"chisq(15)","y":15.3},{"x":"chisq(15)","y":19.9},{"x":"chisq(15)","y":23.66},{"x":"chisq(15)","y":24.86},{"x":"chisq(15)","y":9.48},{"x":"chisq(15)","y":3.09},{"x":"chisq(15)","y":9.78},{"x":"chisq(15)","y":13.04},{"x":"chisq(15)","y":11.84},{"x":"chisq(15)","y":17.05},{"x":"chisq(15)","y":18.96},{"x":"chisq(15)","y":19.9},{"x":"chisq(15)","y":17.66},{"x":"chisq(15)","y":12.4},{"x":"chisq(15)","y":20.14},{"x":"chisq(15)","y":13.66},{"x":"chisq(15)","y":23.55},{"x":"chisq(15)","y":10.23},{"x":"chisq(15)","y":25.45},{"x":"chisq(15)","y":23.64},{"x":"chisq(15)","y":10.85},{"x":"chisq(15)","y":7.49},{"x":"chisq(15)","y":13.23},{"x":"chisq(15)","y":13.08},{"x":"chisq(15)","y":11.8},{"x":"chisq(15)","y":15.81},{"x":"chisq(15)","y":7.48},{"x":"chisq(15)","y":23.07},{"x":"chisq(15)","y":17.93},{"x":"chisq(15)","y":20.69},{"x":"chisq(15)","y":10.69},{"x":"chisq(15)","y":15.23},{"x":"chisq(15)","y":9.24},{"x":"chisq(15)","y":21.05},{"x":"chisq(15)","y":14.37},{"x":"chisq(15)","y":16.04},{"x":"chisq(15)","y":12.58},{"x":"chisq(15)","y":10.04},{"x":"chisq(15)","y":8.96},{"x":"chisq(15)","y":8.87},{"x":"chisq(15)","y":11.55},{"x":"chisq(15)","y":7.59},{"x":"chisq(15)","y":31.33},{"x":"chisq(15)","y":5.53},{"x":"chisq(15)","y":18.27},{"x":"chisq(15)","y":6.46}],"geoms":["histogram","boxplot"],"x":"distribution","y":"chisq_15","code":{"histogram":"ggplot(df, aes(chisq_15)) +\n  geom_histogram(bins = 30)"}}

These 500 draws come from the same chi-squared(15) sum of 15 squared standard normals, run 500 times instead of 20,000. Unlike the symmetric bell curve of the normal, this histogram leans right: a sum of squares can never drop below zero, so the left side hits a hard floor while occasional large sums stretch out into a long right tail. Its mean sits near 15 (its degrees of freedom), and its standard deviation (the square root of 2 times 15) is close to 5.48.

Switch to the boxplot to see the same right skew from another angle: the box sits in the lower part of the range, and the longer whisker reaches up rather than down.

Renu's statistic of 22.426 sits past the middle of this pile, well short of the 27.488 upper cutoff where a genuinely unusual variance would begin. That lines up with the 95% band from before: nothing unusual about Machine A's spread.

=== step === concept
## The F distribution: a ratio of two variance estimates

Renu also runs a newer machine, Machine B, and wants to know whether its bag weights vary more widely than Machine A's.

She weighs 10 bags from Machine B so she can compare its sample variance directly against Machine A's.

```r
# Sample Machine B and form an F ratio from the two machines' variance estimates
set.seed(22)
bagsB <- round(rnorm(10, 200, 8), 1)

F_stat <- var(bagsB) / var(bagsA)
round(var(bagsA), 3)
#> [1] 37.377
round(var(bagsB), 3)
#> [1] 63.492
round(F_stat, 3)
#> [1] 1.699
round(qf(0.95, df1 = length(bagsB) - 1, df2 = length(bagsA) - 1), 3)
#> [1] 2.588
```

Machine A's sample variance is 37.377, while Machine B's is 63.492, nearly twice as large. Dividing Machine B's variance by Machine A's gives a ratio of 1.699. That ratio of one variance estimate to another is an **F statistic**, and it follows the **F distribution**.

This builds straight on the chi-squared idea. A chi-squared sum divided by its degrees of freedom is called a mean square, and each sample variance is a mean square multiplied by the machine's true variance. When two machines share the same true variance, that shared value cancels out of the top and bottom of the ratio, leaving the ratio of two independent mean squares. Because two separate samples go into that ratio, an F distribution takes two degrees of freedom: 9 for the numerator from Machine B's 10 bags, and 15 for the denominator from Machine A's 16.

If both machines are equally consistent, this ratio hovers near 1 and drifts only from batch-to-batch noise. From `qf()`, the 95% upper cutoff for an F with 9 and 15 degrees of freedom is 2.588. Renu's ratio of 1.699 falls well below it.

Even though Machine B's observed variance is nearly double Machine A's, 10 bags is a small sample, so a ratio of 1.699 is still easy to get by chance. Weighing more bags from Machine B would sharpen that comparison and could still pull the ratio either way.

=== step === quiz
## Closing quiz: which distribution answers which question

Renu brings in a third machine, Machine C, and wants to know whether it is more variable than Machine A. Which distribution answers that question directly?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The F distribution, because it is built as a ratio of two independent variance estimates, one from each machine. ::ok Right. The F distribution models the ratio of two variance estimates, so it compares one machine's spread directly against another's.
- The chi-squared distribution, because it already described how one machine's own sample variance behaves. ::no
- The t distribution, because it is the one built for comparing a number against a target. ::no Not this one. The t distribution tests a sample mean using an estimated standard error, not a difference in spread. Chi-squared gets closer because it describes a single sample variance against a known target, whereas comparing two sample variances against each other calls for the F distribution.

=== step === tryit
## Your turn: build and read a chi-squared and an F statistic

Renu samples n = 12 bags from Machine C and gets a sample variance of 50. Fill in both numbers below, then run the code to compute Machine C's chi-squared statistic against Machine A's known sigma and its F ratio against Machine A's sample variance.

```r
# Machine C: fill in its sample size and sample variance, then run both checks
n_C <- ____
var_C <- ____

chisq_C <- (n_C - 1) * var_C / sigma_known^2
round(chisq_C, 3)
round(qchisq(c(0.025, 0.975), df = n_C - 1), 3)

F_C <- var_C / var(bagsA)
round(F_C, 3)
round(qf(0.95, df1 = n_C - 1, df2 = length(bagsA) - 1), 3)
```
::check {"regex": "n_C\\s*<-\\s*12(?![0-9.])[\\s\\S]*var_C\\s*<-\\s*50(?![0-9.])", "gate": true, "difficulty": "advanced", "ok": "Right: the chi-squared statistic for Machine C is 22, which clears the upper cutoff of 21.920, so a sample variance this large would be unusual under a true sigma of 5. Its F ratio against Machine A is 1.338, well below 2.507, so comparing the two samples alone would not flag it.", "no": "Set n_C to 12 and var_C to 50, the values for Machine C, then run the code again."}
::solution
```r
# Machine C's chi-squared statistic and F ratio, with its real numbers filled in
n_C <- 12
var_C <- 50

chisq_C <- (n_C - 1) * var_C / sigma_known^2
round(chisq_C, 3)
#> [1] 22
round(qchisq(c(0.025, 0.975), df = n_C - 1), 3)
#> [1]  3.816 21.920

F_C <- var_C / var(bagsA)
round(F_C, 3)
#> [1] 1.338
round(qf(0.95, df1 = n_C - 1, df2 = length(bagsA) - 1), 3)
#> [1] 2.507
```

The two checks reach opposite verdicts. Tested against Machine A's known sigma of 5, Machine C's chi-squared statistic of 22 edges past the upper cutoff of 21.920 and flags the variance as unusual. Tested as an F ratio, Machine C's variance of 50 divided by Machine A's observed 37.377 is only 1.338, far below the 2.507 cutoff.

Both answers can hold at once because they answer different questions. The chi-squared check compares 50 against a fixed, known sigma of 5. The F ratio compares 50 against Machine A's observed sample variance, which carries its own sampling noise, so you need a bigger gap before you can call one machine more variable than the other.

=== step === concept
::prose-only the sources are text, not a visual
## References

A few places to go deeper on where these four distributions come from and how they connect:

- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 5, Properties of a Random Sample, including the derivations of the t, chi-squared and F distributions from the normal](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036)
- [Wasserman, L., *All of Statistics* (Springer), Chapter 5, The Normal and Related Distributions](https://doi.org/10.1007/978-0-387-21736-9)
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6, Gallery of Distributions](https://www.itl.nist.gov/div898/handbook/eda/section3/eda36.htm) - the Gaussian, t, chi-square and F entries, free to read.

=== step === complete
## Four distributions, one shared machinery

Every check started from Renu's 16 bags. A z of 0.54 weighed her sample mean against a known sigma, while a t of 0.442 weighed the same mean against an estimated sigma on 15 degrees of freedom. Her chi-squared of 22.426 checked whether the batch's variance fit that known sigma, and the F of 1.699 compared her variance against Machine B's.

Each of the last three builds directly on the normal: squaring and summing standard normals gives chi-squared, taking the ratio of two of those sums after dividing each by its degrees of freedom gives F, and scaling a sample mean by an estimated standard error gives t. Each curve simply tracks how one of those four computed quantities behaves from sample to sample.

Next, you will move from measuring weights to counting outcomes with the binomial and Poisson distributions.
