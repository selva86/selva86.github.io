---
title: "Probability and Estimation Lesson 3: Chi-Squared and F Distributions"
catalog_blurb: "Check one batch variance with chi-squared and compare two machines with F."
description: "Build a chi-squared statistic to test one machine's variance against a target, build an F ratio to compare two machines' variances, and match all four inference distributions to their jobs."
keywords: "chi-squared distribution, F distribution, sample variance, degrees of freedom, variance ratio, qchisq, qf, R"
post_type: "LESSON"
curriculum_id: "4.10.2b"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "3"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Counting-Outcomes-Binomial-and-Poisson.html"
course_prev: "The-Four-Distributions-Inference-Runs-On.html"
---

=== step === cover
## Chi-Squared and F Distributions

Renu's 16 bags from Machine A averaged 200.675 grams, close to the 200 gram label. Yet an on-target mean can still hide wild bag-to-bag swings, so she now needs to check Machine A's consistency and compare it against a second roaster, Machine B.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/four-distributions-family.svg" alt="How the four inference distributions grow from the Standard Normal" class="lesson-diagram">

Just like z and t, the **chi-squared** and **F** distributions grow straight out of standard normal building blocks. One checks how scattered a single batch is against a target spread, whereas the other compares scatter across two machines at once.

=== step === concept
## Testing one batch variance with chi-squared

Is Machine A's spread today ordinary for a machine whose true standard deviation is 5 grams (true variance 25), or has the filler drifted loose? A sample variance starts by subtracting the batch mean from every bag, squaring those deviations so signs cannot cancel, and adding them together.

Dividing that sum of squares by the target variance (`5^2 = 25`) behaves like summing 15 squared independent standard normals, 15 rather than 16 because fixing the batch mean uses up one degree of freedom. Summing those squared standard normals follows the **chi-squared distribution** with `df = 15`.

Run the code below to verify that simulated sums of 15 squared standard normals match `qchisq()`, then compute Machine A's chi-squared statistic.

```r
# Build chi-squared(15) as a sum of squared standard normals, then check Machine A's variance
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)
sigma_known <- 5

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

Machine A produces a statistic of 22.426, which sits inside the middle 95% band from 6.262 to 27.488, showing nothing unusual about today's scatter. Trace the exact pipeline from raw weights to a chi-squared statistic below.

::reorder {"gate":true, "prompt":"Order the steps that turn coffee bag weights into a chi-squared statistic:", "ok":"Exact sequence: center each weight around the mean, square the deviations, sum them up, then divide by sigma squared.", "no":"Trace the variance formula from inside the parentheses outward."}
- Subtract the sample mean from each bag weight
- Square every deviation so opposite signs cannot cancel
- Sum the squared deviations across all 16 bags
- Divide the sum of squares by the target variance sigma squared
::hint Start inside the parentheses with individual deviations from the batch mean.
::hint Scaling by sigma squared comes last, turning squared grams into dimensionless standard normal squares.

=== step === widget
## Reading the skewed chi-squared curve

Because every term inside a chi-squared sum is squared, the curve hits a hard floor at zero and can never turn negative. While most batches cluster near the lower end, occasional noisy batches stretch out into a long right tail, pulling the curve's mean up to `df`.

Explore the **chi-squared** curve below at `df = 15`, then predict how its median compares with 15.

::widget dist-shapes {"dist": "chisq", "df": 15}

::predict {"correct":1, "gate":true, "code":"qchisq(0.5, df = 15) < 15", "ok":"TRUE! Because chi-squared is right-skewed, the upper tail pulls the mean to 15 while the 50th percentile sits lower at 14.34.", "no":"Look at the right-skewed shape above: a long upper tail pulls the mean above the median rather than below it."}
- TRUE, because the long right tail pulls the mean of 15 above the median
- FALSE, because chi-squared is symmetric around its mean of 15
- FALSE, because summing 15 squared standard normals always exceeds 15
::hint In a right-skewed distribution, extreme values in the upper tail lift the mean above the 50th percentile.
::hint Check the simulated 50th percentile from the R block: it landed at 14.36, just under 15.

=== step === concept
## Comparing two machines with the F ratio

Renu also runs a second roaster, Machine B, and wants to know whether its fills scatter more widely than Machine A's. Instead of comparing against a known `sigma`, she weighs 10 bags from Machine B and divides its sample variance by Machine A's sample variance.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/variance-to-f-ratio.svg" alt="Comparing Machine B and Machine A variances with the F ratio" class="lesson-diagram">

That variance ratio is an **F statistic**, following the **F distribution** with `df1 = 9` from Machine B's 10 bags and `df2 = 15` from Machine A's 16 bags.

Because each variance equals a scaled chi-squared divided by its degrees of freedom, the true shared variance cancels when both machines match, keeping the ratio near 1.

```r
# Compare Machine B (10 bags) against Machine A (16 bags) with an F ratio
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)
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

Although Machine B's observed variance (`63.492`) is nearly double Machine A's (`37.377`), the F ratio of 1.699 stays comfortably under the 95% cutoff of 2.588. With only 10 bags from Machine B, that gap can still arise from ordinary batch noise alone.

=== step === widget
## How F changes with degrees of freedom

Like chi-squared, the F distribution starts at zero and leans right, centering near 1 whenever numerator and denominator share the same true variance. In the explorer below, the denominator is fixed at `df2 = 12` so you can slide `df1` from 1 up to 15 and see larger numerator samples tighten the right tail.

::widget dist-shapes {"dist": "f", "df": 9}

::slider-guess {"gate":true, "min":1.0, "max":4.5, "step":0.05, "start":3.5, "answer":2.59, "tol":0.3, "label":"Estimate the 95% F cutoff for df1 = 9 and df2 = 15:", "ok":"Right in the zone! The exact cutoff is qf(0.95, df1 = 9, df2 = 15) = 2.588.", "no":"Watch where the F density flattens toward zero on the right: 95% of equal-variance ratios fall below roughly 2.6."}
::hint Equal variances cluster near 1, leaving only 5% of F(9, 15) draws beyond the right-tail cutoff.
::hint Inspect the curve between 2.3 and 2.8: almost all the area under the F curve already lies to the left.

=== step === concept
## Four inference distributions, one shared family

Every classical test statistic maps directly onto one of these four curves, depending on whether you are scoring a sample mean or a sample spread. Pair each distribution below with the exact question it answers.

::match {"gate":true, "prompt":"Match each inference distribution to the exact question it answers:", "pairs":[["Normal (z)","Where is the mean when population sigma is known?"],["Student t","Where is the mean when spread s is estimated?"],["Chi-squared","Is one batch variance out of line with a target?"],["F distribution","Do two machines have different variances?"]], "ok":"Every distribution matched! First ask whether you are scoring a mean or a spread, then check whether sigma is known.", "no":"Check the highlighted pairs: group mean questions under Normal or t, and group variance questions under Chi-squared or F."}
::hint Means belong to Normal (known sigma) and Student t (estimated s).
::hint One batch variance against a target uses chi-squared, whereas a ratio of two sample variances uses F.

=== step === quiz
## Quick check: picking the variance comparison tool

Renu installs a third roaster, Machine C, and wants to know whether its bag weights vary more widely than Machine A's by comparing sample batches from both machines. Which distribution answers that question directly?

::quiz {"correct": 1, "gate": true, "retry": true}
- The F distribution, because it models a ratio of two independent sample variance estimates. ::ok Right. An F statistic divides Machine C variance by Machine A variance, directly testing whether the two machines differ in spread.
- The chi-squared distribution, because it describes how one machine's sample variance varies around a fixed target. ::no Not quite. Chi-squared checks a single batch variance against a known sigma squared, whereas comparing two sample variances requires their F ratio.
- The Student t distribution, because both machines have unknown population standard deviations. ::no Not quite. Chi-squared checks a single batch variance against a known sigma squared, whereas comparing two sample variances requires their F ratio.
::hint Notice that Renu is comparing two sample variances against each other rather than testing one sample mean.
::hint Taking the ratio of two variance estimates cancels out the shared true variance when both machines match.

=== step === tryit
## Your turn: test Machine C both ways

Renu pulls `n_C = 12` bags from Machine C and measures a sample variance of `var_C = 50`. Fill in `n_C` and `var_C` below, then run the code to test Machine C against Machine A's known `sigma = 5` with chi-squared and against Machine A's sample variance with F.

```r
# Fill in Machine C sample size and variance, then run both chi-squared and F checks
n_C <- ____
var_C <- ____

sigma_known <- 5
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

chisq_C <- (n_C - 1) * var_C / sigma_known^2
round(chisq_C, 3)
round(qchisq(c(0.025, 0.975), df = n_C - 1), 3)

F_C <- var_C / var(bagsA)
round(F_C, 3)
round(qf(0.95, df1 = n_C - 1, df2 = length(bagsA) - 1), 3)
```
::check {"regex": "n_C\\s*<-\\s*12(?![0-9.])[\\s\\S]*var_C\\s*<-\\s*50(?![0-9.])", "gate": true, "ok": "Exact! Machine C clears the chi-squared upper cutoff (22 > 21.920) against a fixed sigma = 5, yet its F ratio against Machine A is only 1.338, well under 2.507.", "no": "Set n_C to 12 and var_C to 50, then run the check again."}
::hint Assign n_C <- 12 for the 12 sampled bags and var_C <- 50 for the observed variance.
::hint Leave sigma_known and bagsA unchanged so both tests compare against Machine A cleanly.
::solution
```r
# Machine C chi-squared test and F ratio with n_C = 12 and var_C = 50
n_C <- 12
var_C <- 50

sigma_known <- 5
set.seed(21)
bagsA <- round(rnorm(16, 200, 5), 1)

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

Notice why the two checks diverge: `chisq_C = 22` edges past 21.920 because it tests 50 against a fixed `sigma = 5`, whereas `F_C = 1.338` stays well below 2.507 because comparing 50 against Machine A's noisy sample variance (`37.377`) demands a much wider gap to rule out chance.

=== step === concept
::prose-only the sources are text, not a visual
## References

Four places to dig deeper into how chi-squared and F connect to the normal family:

- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 5](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036) - derivations of the chi-squared and F distributions from normal samples.
- [Wasserman, L., *All of Statistics* (Springer), Chapter 5](https://doi.org/10.1007/978-0-387-21736-9) - concise reference on the normal and its derived distributions.
- [NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.6, Gallery of Distributions](https://www.itl.nist.gov/div898/handbook/eda/section3/eda36.htm) - shapes, formulas, and critical values for chi-squared and F, free to read.
- [R documentation: the F distribution (`Fdist`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Fdist.html) - R Core Team reference for `df()`, `pf()`, and `qf()`.

=== step === complete
## Checking spread for one batch or two

You scaled Machine A's variance into a chi-squared statistic (`22.426`, inside `[6.262, 27.488]`) to check one target, then divided Machine B's variance by Machine A's into an F ratio (`1.699`, below `2.588`). Together with normal and t, these four distributions cover classical inference.

Next, you will leave continuous bag weights behind and move to counting whole-number outcomes with the binomial and Poisson distributions.
