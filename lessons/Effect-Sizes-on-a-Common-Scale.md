---
title: "Meta-Analysis and Defensible Reporting Lesson 1: Standardizing Effect Sizes for Meta-Analysis"
catalog_blurb: "Turn a mean gap, a correlation and an odds ratio into one comparable number."
description: "Three studies measure the same program with a mean gap, a correlation, and an odds ratio. Convert each into one comparable effect size with its standard error."
keywords: "effect size, Cohen's d, Fisher z transformation, standardized mean difference, log odds ratio, odds ratio to effect size, converting effect sizes, meta-analysis in R, standard error of an effect size, confidence interval for an effect size, d to r conversion, correlation as an effect size"
post_type: "LESSON"
curriculum_id: "4.160.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "1"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_next: "Fixed-or-Random-Effects-Meta-Analysis.html"
course_prev: ""
---

=== step === cover
## Standardizing Effect Sizes for Meta-Analysis

Today let's understand how to put three studies, each measuring the same kind of result in a different way, onto one common scale so that you can compare them.

Three different ten-week tutoring programs for struggling readers were each tested in a separate trial. Study A reports the result as a gain in a reading-test score. Study B reports it as a correlation between hours tutored and the score gain. Study C reports it as a pass rate on a benchmark test. The table below lists the raw result from each trial.

::widget styled-table {"cols": ["study", "measure type", "raw result"], "rows": [["Study A", "mean-score gap", "6.3 points"], ["Study B", "correlation", "r = 0.34"], ["Study C", "odds ratio", "2.51"]], "title": "Three trials, three different kinds of numbers"}

Look at those three raw results. No two of them sit on the same scale, and that is the problem you are going to solve.

=== step === concept
## Why a raw effect cannot be averaged across studies
::prose-only reusing the cover table's three numbers

Each of those three numbers sits on a different scale.

Study A's 6.3 points is bounded by the range of the reading test. A test with a different number of questions or a different maximum score would turn the same improvement into a different number of points. Reading tests share no fixed zero and no fixed ceiling.

Study B's correlation of 0.34 is different. A correlation always falls between minus 1 and 1, no matter what you measure or which instrument you use. That is a real scale, but a mean-score gap does not live on it.

Study C's odds ratio of 2.51 is stranger still. An odds ratio cannot go below 0, has no upper bound, and is not symmetric around the point of no effect. The mirror image of an odds ratio of 2 is an odds ratio of 0.5, not 0.

So a mean-score gap, a correlation, and an odds ratio each have a different zero point and different bounds. If you averaged 6.3, 0.34, and 2.51, or ranked them against each other, you would be mixing units that were never meant to be mixed. Before you can compare these three studies, you have to convert all of them onto one shared scale.

You start by expressing each result as an **effect size** with its standard error: a standardized mean difference for a mean gap like Study A's, a correlation for a correlation like Study B's, and a log odds ratio for an odds ratio like Study C's.

=== step === concept
## Cohen's d, computed from Study A's two means

Start with Study A, because a mean-score gap is the easiest of the three to convert.

Study A tested 40 people on the tutoring program and 42 people as a control, who kept their usual reading instruction. The treated group averaged 78.4 on the reading test, with a standard deviation of 9.1. The control group averaged 72.1, with a standard deviation of 9.6.

The raw gap between those two means, 6.3 points, only means something once you know how spread out the scores were. A 6.3-point gap on a test where scores barely vary is a big effect. The same 6.3-point gap on a test where scores vary wildly is a small one. **Cohen's d** accounts for that spread by dividing the gap by a single, shared standard deviation, pooled from both groups.

```r
# Compute Cohen's d and its standard error from Study A's two groups
n1 <- 40; n2 <- 42
mean1 <- 78.4; mean2 <- 72.1
sd1 <- 9.1; sd2 <- 9.6

pooled_sd <- sqrt(((n1 - 1) * sd1^2 + (n2 - 1) * sd2^2) / (n1 + n2 - 2))
d_a <- (mean1 - mean2) / pooled_sd
se_d_a <- sqrt((n1 + n2) / (n1 * n2) + d_a^2 / (2 * (n1 + n2)))

round(c(pooled_sd = pooled_sd, d = d_a, se_d = se_d_a), 4)
#> pooled_sd         d      se_d 
#>    9.3596    0.6731    0.2271 
```

The pooled standard deviation weights each group's variance by its sample size, so a bigger group counts for more. Here the pooled standard deviation comes out to 9.3596, close to either group's standard deviation because the two groups are nearly the same size.

Dividing the 6.3-point gap by that pooled standard deviation gives d = 0.6731. Read that as: the treated group's average sits about two thirds of a pooled standard deviation above the control group's average. Because d is measured in standard deviations rather than test points, it carries no trace of the reading test's scale.

Every effect size also needs a **standard error**, the typical amount it would move around if you ran the same study again on a different sample of the same size. For d, that standard error is 0.2271. In every later lesson of this course, you will weight an effect size by how precisely it was measured, and the standard error measures that precision.

=== step === concept
## A correlation as an effect size, computed from Study B

Study B already reports its result as a correlation, so you need no conversion to get an effect size from it. But r cannot carry a standard error of its own, and you have to fix that before Study B can sit next to the other two.

Study B measured hours tutored and the score gain on 50 students, and found a correlation of r = 0.34 between them.

The sampling distribution of r is not symmetric, so r cannot carry a standard error of its own. A correlation is squeezed into the range from minus 1 to 1, so as r gets close to either edge, its possible values bunch up and skew. A value pushed up against a wall has less room to vary on one side than the other, and r behaves the same way. Ronald Fisher fixed this with the **Fisher z transformation**, a function that stretches the squeezed scale back out so that the result behaves like a normal distribution.

```r
# Compute the Fisher z transform of Study B's correlation and its standard error
r_b <- 0.34
n_b <- 50

z_b <- 0.5 * log((1 + r_b) / (1 - r_b))
se_z_b <- 1 / sqrt(n_b - 3)

round(c(z = z_b, se_z = se_z_b), 4)
#>      z   se_z 
#> 0.3541 0.1459 
```

z comes out to 0.3541, close to r = 0.34 because 0.34 is nowhere near minus 1 or 1. The standard error of z, 0.1459, depends only on the sample size, 50, not on r. That is why you work on the z scale instead of the r scale: on z, the standard error is a fixed, known quantity, and you need that to build a confidence interval or to combine several studies.

=== step === concept
## A log odds ratio, computed from Study C's pass rates

Study C reports a pass/fail rate rather than a score, so it needs a different kind of effect size.

Study C tested 50 people on the tutoring program and 48 as a control. Of the 50 treated, 34 passed the benchmark and 16 did not. Of the 48 control, 22 passed and 26 did not. Lay those four counts out as a 2x2 table.

```r
# Build the 2x2 table of pass/fail counts for Study C
pass_fail_c <- matrix(c(34, 16, 22, 26), nrow = 2, byrow = TRUE)
rownames(pass_fail_c) <- c("treated", "control")
colnames(pass_fail_c) <- c("pass", "fail")
pass_fail_c
#>         pass fail
#> treated   34   16
#> control   22   26
```

The **odds** of passing in a group is the count who passed divided by the count who did not. For the treated group that is 34 divided by 16, and for the control group it is 22 divided by 26.

The **odds ratio** is one group's odds divided by the other group's odds. The logarithm of that ratio, the **log odds ratio**, is the effect size. You take the log because it turns a ratio that is bounded at 0 and skewed into a number that spreads out evenly around 0.

```r
# Compute the odds ratio, its log, and its standard error from the four counts
odds_t <- 34 / 16
odds_c <- 22 / 26
or_c <- odds_t / odds_c
logor_c <- log(or_c)
se_logor_c <- sqrt(1/34 + 1/16 + 1/22 + 1/26)

round(c(odds_t = odds_t, odds_c = odds_c, OR = or_c, logOR = logor_c, se_logOR = se_logor_c), 4)
#>   odds_t   odds_c       OR    logOR se_logOR 
#>   2.1250   0.8462   2.5114   0.9208   0.4193 
```

The treated group's odds of passing, 2.125, are about two and a half times the control group's odds, 0.8462, which gives the odds ratio of 2.5114. The log of that ratio, 0.9208, is the effect size you use from here on. The standard error of the log odds ratio, built from nothing but the four raw counts, is 0.4193, by far the largest of the three studies' standard errors. You will see why that matters when you build the confidence intervals.

=== step === widget
## Putting all three studies on one scale

You now have three effect sizes: Study A's d = 0.6731, Study B's r = 0.34, and Study C's logOR = 0.9208. You still cannot compare them, because they sit on three different scales. You need to convert d and logOR onto the correlation scale, where Study B already is.

To convert d to r, you divide d by the square root of d squared plus a correction term, a. The term a is (n1 plus n2) squared, divided by n1 times n2. When the two groups in a study are the same size, a is exactly 4, and it only grows larger as the two group sizes pull apart.

Converting a log odds ratio to r takes one extra step. You first turn the log odds ratio into a d by multiplying it by the square root of 3 and dividing by pi.

That odd-looking constant comes from assuming the unobserved variable behind the pass/fail split follows a logistic distribution. The logistic distribution is a close cousin of the normal distribution, and its standard deviation happens to be pi divided by the square root of 3. Once the logOR is a d, you convert it to r the same way as Study A's d.

```r
# Convert Study A's d and Study C's log odds ratio onto the correlation scale
a_a <- (n1 + n2)^2 / (n1 * n2)
r_from_d_a <- d_a / sqrt(d_a^2 + a_a)

n1c <- 50; n2c <- 48
a_c <- (n1c + n2c)^2 / (n1c * n2c)
d_from_logor_c <- logor_c * sqrt(3) / pi
r_from_logor_c <- d_from_logor_c / sqrt(d_from_logor_c^2 + a_c)

round(c(r_study_a = r_from_d_a, r_study_b = r_b, r_study_c = r_from_logor_c), 4)
#> r_study_a r_study_b r_study_c 
#>    0.3189    0.3400    0.2460 
```

::widget chart-plotter {"data": [{"x": "Study A", "y": 0.3189}, {"x": "Study B", "y": 0.34}, {"x": "Study C", "y": 0.246}], "geoms": ["bar"], "x": "study", "y": "r_equivalent"}

Look at the three bars now. Study A sits at r = 0.319, Study B stays at its native r = 0.34, and Study C comes in at r = 0.246. All three sit between roughly 0.25 and 0.34, close enough to compare directly. You started with 6.3 points, 0.34, and 2.51, which looked nothing alike.

[KEY INSIGHT]
A mean-score gap, a correlation, and an odds ratio were never directly comparable. Converting all three onto one common scale, here the correlation scale, is what makes a meta-analysis possible.

=== step === quiz
## Quick check: why can't a fourth study sit beside Study B's 0.34?

A fourth study of the same kind of program reports a mean difference of 5.8 points between its treated and control groups. Can you compare that 5.8-point gap directly with Study B's correlation of 0.34?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- No, because the two studies' sample sizes are too different to compare. ::no
- No, because a correlation only applies to continuous variables, so a mean difference has nothing to line up against. ::no
- No, because the 5.8-point gap sits on the test's own point scale while 0.34 sits on the correlation scale, so the mean difference has to be converted onto one common scale first, the same two steps used on Study A and Study C. ::ok Right. A mean difference and a correlation are never on the same scale by default. To compare the two studies, convert the 5.8-point gap to d and then to r, the same conversion you just used.
- No, because only p-values, never effect sizes, can be compared across different studies. ::no Not quite. Comparing effect sizes across studies is the whole reason effect sizes exist. The obstacle here is scale: a mean difference and a correlation live on different numeric scales, so you have to convert the mean difference onto the correlation scale first, as you did for Study A and Study C.

=== step === concept
## The assumption every conversion quietly makes
::prose-only worked against Study C's own counts

Both conversions you just used, d to r and logOR to d to r, make the same quiet assumption. They assume that, however a study measured its groups, one continuous variable sits behind the measurement. They also assume that this variable is roughly normally distributed, with about the same spread in both groups.

For Study A that assumption is easy to believe, because the reading test already is a continuous score. For Study C it is a bigger leap. The pass/fail outcome stands in for an underlying, unobserved reading-skill variable, and the logOR-to-d conversion assumes that this hidden variable has the same spread in the treated group as in the control group.

Think about what would happen if that were not true. Suppose the underlying reading-skill variable were far more spread out in the control group than in the treated group. Perhaps the control group mixed strong and struggling readers who were never going to improve on their own, while the tutoring program had already narrowed that spread in the treated group. The pass/fail counts could still look identical to Study C's real 34/16 and 22/26 split, yet the converted d, and the r built from it, would no longer describe what a continuous measure of reading skill would have shown.

The raw counts alone cannot tell you whether that assumption holds. That is the honest limit of converting an odds ratio into an effect size on the correlation scale: the conversion gives you a number you can compare, but the number is only as good as an assumption the data cannot check for you.

=== step === widget
## The interval around each study's own effect size

An effect size on its own is one number. But each study measured only a sample of struggling readers, not the entire population, so each estimate carries uncertainty. To get a 95% confidence interval on each study's scale, add and subtract 1.96 times the standard error you already computed for that study.

```r
# Build each study's own 95% confidence interval, on its own scale
ci_d_a <- d_a + c(-1, 1) * 1.96 * se_d_a
ci_z_b <- z_b + c(-1, 1) * 1.96 * se_z_b
ci_logor_c <- logor_c + c(-1, 1) * 1.96 * se_logor_c

round(ci_d_a, 3)
#> [1] 0.228 1.118
round(ci_z_b, 3)
#> [1] 0.068 0.640
round(ci_logor_c, 3)
#> [1] 0.099 1.743
```

Study B's interval is easier to read on the correlation scale than on z, and Study C's is easier to read as an odds ratio than as a log. Each back-transformation is one line.

```r
# Back-transform Study B's z interval to r, and Study C's logOR interval to OR
ci_r_b <- tanh(ci_z_b)
ci_or_c <- exp(ci_logor_c)

round(ci_r_b, 3)
#> [1] 0.068 0.565
round(ci_or_c, 3)
#> [1] 1.104 5.713
```

::widget styled-table {"cols": ["study", "estimate", "standard error", "95% CI (own scale)"], "rows": [["Study A", "d = 0.673", "0.227", "0.228 to 1.118"], ["Study B", "z = 0.354", "0.146", "0.068 to 0.640"], ["Study C", "logOR = 0.921", "0.419", "0.099 to 1.743"]], "title": "Effect size, standard error, and 95 percent interval by study", "note": "Study C has the largest standard error of the three, 0.419, so its interval is the widest relative to its estimate."}

Look at how wide Study C's interval is next to the other two. On the odds ratio scale, Study C's interval runs from 1.104 to 5.713, more than a fivefold range. Study A's d interval runs from 0.228 to 1.118, under a fivefold range on a scale that already starts much closer to zero.

Study C's standard error, 0.419, is the largest of the three, and a larger standard error always widens the interval around it. A wide interval here is not a flaw in the study. It is an honest report of how little two groups of around 50 people can pin down an effect, especially when you have only pass/fail counts rather than a full continuous score.

=== step === quiz
## Quick check: the interval's width, and what the conversion assumed

Study C has the largest standard error of the three studies, 0.419, and the widest 95% interval relative to its estimate. Which statement correctly explains both that width and what the conversion from log odds ratio to r assumed about the pass/fail split?

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- A wide interval means Study C's result is not statistically significant. ::no
- An odds ratio is inherently noisier than a mean difference, so its interval is always wider. ::no
- A larger sample in Study C would have satisfied the conversion's assumption regardless of the pass/fail variable's actual shape. ::no
- The interval is wide because Study C's standard error is the largest of the three, and the conversion assumed the pass/fail split stands in for a roughly normal, equal-spread continuous variable, something the raw counts alone cannot confirm. ::ok Right. The width traces straight back to the standard error, 0.419, the biggest of the three. The conversion that put Study C on the correlation scale holds only if the hidden continuous variable behind the pass/fail split is roughly normally distributed and equally spread in both groups. The four raw counts can never confirm that condition.

=== step === tryit
## Your turn: size up a fourth study

A fourth trial of the same kind of tutoring program reports two groups: 35 people treated, averaging 81.2 on the reading test with a standard deviation of 8.4, against 33 control, averaging 75.0 with a standard deviation of 8.9.

Compute its pooled standard deviation, its Cohen's d, the standard error of that d, and finally its r-equivalent. Reuse the formulas from Study A and from the d-to-r conversion.

```r
# Study D's six summary numbers
n1d <- 35; n2d <- 33
mean1d <- 81.2; mean2d <- 75.0
sd1d <- 8.4; sd2d <- 8.9

# Compute pooled_sd_d the same way pooled_sd was computed earlier
# Then d_d <- (mean1d - mean2d) / pooled_sd_d
# Then se_d_d using the same SE(d) formula used earlier
# Then a_d <- (n1d + n2d)^2 / (n1d * n2d)
# Then r_d <- d_d / sqrt(d_d^2 + a_d)
# Print round(c(pooled_sd_d, d_d, se_d_d, r_d), 4)
# Press Check when you have it.
```
::check {"regex": "r_d\\s*<-\\s*d_d\\s*/\\s*sqrt[(]\\s*d_d\\^2\\s*[+]\\s*a_d[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: pooled SD = 8.646, d = 0.717, its standard error = 0.250, and the r-equivalent rounds to 0.337, close enough to call it 0.34. The same two formulas from Study A carry straight over to a new study.", "no": "Reuse the pooled-SD formula from Study A for pooled_sd_d, then d_d <- (mean1d - mean2d) / pooled_sd_d, then se_d_d with the same SE(d) formula, then a_d <- (n1d + n2d)^2 / (n1d * n2d), and finally r_d <- d_d / sqrt(d_d^2 + a_d)."}
::solution
```r
# Study D, computed the same way as Study A
pooled_sd_d <- sqrt(((n1d - 1) * sd1d^2 + (n2d - 1) * sd2d^2) / (n1d + n2d - 2))
d_d <- (mean1d - mean2d) / pooled_sd_d
se_d_d <- sqrt((n1d + n2d) / (n1d * n2d) + d_d^2 / (2 * (n1d + n2d)))
a_d <- (n1d + n2d)^2 / (n1d * n2d)
r_d <- d_d / sqrt(d_d^2 + a_d)

round(c(pooled_sd = pooled_sd_d, d = d_d, se_d = se_d_d, r = r_d), 4)
#> pooled_sd         d      se_d         r 
#>    8.6460    0.7171    0.2503    0.3374 
```

The pooled SD of 8.646, the d of 0.717, and its standard error of 0.250 all come from the same lines you used on Study A. The r-equivalent, 0.337, rounds to 0.34, which puts this fourth study right beside Study B's native 0.34 and the other two converted values.

=== step === concept
## References

- Borenstein, M., Hedges, L.V., Higgins, J.P.T. and Rothstein, H.R. (2009). "Introduction to Meta-Analysis." Wiley. The standard reference for the standardized mean difference, the Fisher z transform, the log odds ratio, and their standard errors, all of which you used here. [Link](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470743386)
- Cochrane Handbook for Systematic Reviews of Interventions, Chapter 10: "Analysing data and undertaking meta-analyses." The chapter on effect measures and the conversions between them that you worked through by hand. [Link](https://training.cochrane.org/handbook/current/chapter-10)
- Chinn, S. (2000). "A simple method for converting an odds ratio to effect size for use in meta-analysis." Statistics in Medicine, 19(22), 3127-3131. The source of the log-odds-ratio-to-d conversion applied to Study C. [Link](https://doi.org/10.1002/1097-0258(20001130)19:22%3C3127::AID-SIM784%3E3.0.CO;2-M)
- Cohen, J. (1988). "Statistical Power Analysis for the Behavioral Sciences." 2nd ed. The book that defined Cohen's d, used here for Study A. [Link](https://www.utstat.toronto.edu/~brunner/oldclass/378f16/readings/CohenPower.pdf)

=== step === complete
## What these numbers do, and do not, tell you yet

You started with three studies that looked nothing alike, and now they stand on one scale. You converted Study A's 6.3-point gap to d = 0.673, and then to r = 0.319. Study B's correlation needed no conversion, so it stays at r = 0.34. You turned Study C's pass rates into a log odds ratio of 0.921, and then into r = 0.246. Each study has a standard error and a 95% interval, and Study C's interval is the widest because its standard error, 0.419, is the largest.

That is real progress. But you still have three separate numbers, not one combined answer about how well this tutoring program works. Next, you will learn to turn several comparable effect sizes into one pooled estimate.
