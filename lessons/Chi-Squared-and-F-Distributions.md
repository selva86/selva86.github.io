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

<img src="www/lesson-scenes/Chi-Squared-and-F-Distributions.webp" alt="Minimalist textbook vignette comparing two coffee-packing hoppers side by side, with uniform kraft bags on the left and uneven bags on the right" class="lesson-scene-img">

Renu weighs 16 coffee bags from Machine A and finds a batch average of 200.675 grams, right next to the 200 gram label. Still, hitting 200 on average does not prove the machine is running steadily: a machine can average 200 grams while wild swings leave half its bags noticeably light and the other half overfilled.

Today Renu needs answers to two practical consistency questions: first, are Machine A's 16 bag weights more erratic than its usual 5 gram wobble, and second, does a second roaster, Machine B, scatter its bag weights wider than Machine A? The map below shows how two spread curves sit alongside the mean curves to turn bag-to-bag scatter into exact checks.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/four-distributions-family.svg" alt="How the four inference distributions grow from the Standard Normal" class="lesson-diagram">

=== step === concept
## Building one scatter score from bag weights

Start with Machine A alone: if its true long-run bag-to-bag spread is `sigma = 5` grams (making its target variance `5^2 = 25`), how can Renu test whether today's 16 bags wandered too wide? Adding up raw gaps from the batch average (`bag - mean`) fails right away, because heavy bags (`+4` g) and light bags (`-4` g) carry opposite signs and cancel out to zero.

Squaring each gap turns every miss positive so large swings in either direction add together. Next, dividing that sum of squared grams by the target variance `25` strips out the gram units, turning each term `(miss / 5)^2` into the square of a standard normal draw (centered at `0` with spread `1`, free of grams). Because fixing the batch average locks the final bag's gap, adding across all 16 bags behaves like summing **15** independent squared standard normals (`df = 15`), which follows the **chi-squared distribution**.

Since each squared standard normal averages `1`, adding 15 of them produces numbers centered near `15`, with the middle 95% of ordinary batches falling between `6.262` (the 2.5th percentile) and `27.488` (the 97.5th percentile):

| Batch behavior | Chi-squared score (`df = 15`) | What it signals |
|---|---|---|
| Unusually tight batch | Near 6 (below `6.262`) | Bags cluster tighter than a 5 g machine |
| Ordinary 5 g morning | Centered near `15` (`6.262` to `27.488`) | Consistent with normal 5 g scatter |
| Renu's 16 bags today | `22.426` | Slightly noisy, still inside the ordinary 95% band |
| Unusually erratic batch | Above `27.488` | Machine A is scattering wider than 5 g |

=== step === concept
## Verifying chi-squared in R with simulated normals

You can verify in R that summing 15 squared standard normals matches `qchisq(..., df = 15)` directly. Notice also how R's `var()` shortcut works: because `var(bagsA)` already divides the sum of squared gaps by `n - 1`, multiplying `var(bagsA)` back by `n - 1` recovers that pure sum of squared deviations (`560.65`) before dividing by `sigma_known^2 = 25`.

```r
# Verify chi-squared(15) as 15 squared standard normals, then score Machine A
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

sum((bagsA - mean(bagsA))^2) / sigma_known^2
#> [1] 22.426
renu_chisq <- (length(bagsA) - 1) * var(bagsA) / sigma_known^2
round(renu_chisq, 3)
#> [1] 22.426
round(qchisq(c(0.025, 0.975), df = 15), 3)
#> [1]  6.262 27.488
```

Both formulas produce `22.426`, sitting comfortably inside the middle 95% band from `6.262` to `27.488`. Today's spread gives Renu no reason to adjust Machine A.

=== step === quiz
## Check: ordering the steps to a chi-squared score

Trace the exact pipeline that turns raw coffee bag weights into a chi-squared statistic from first step to last.

::reorder {"gate":true, "prompt":"Order the steps that turn coffee bag weights into a chi-squared statistic:", "ok":"Exact sequence: center each weight around the mean, square the deviations, sum them up, then divide by sigma squared.", "no":"Trace the formula from inside the parentheses outward."}
- Subtract the sample mean from each bag weight
- Square every deviation so opposite signs cannot cancel
- Sum the squared deviations across all 16 bags
- Divide the sum of squares by the target variance sigma squared
::hint Start inside the parentheses with each bag's deviation from the batch mean.
::hint Dividing by sigma squared comes last, turning squared grams into unit-free squared standard normals.

=== step === widget
## Why chi-squared stops at zero and leans right

Because every term inside a chi-squared sum is squared, the curve hits a hard floor at zero and can never turn negative. Most batches stay relatively compact near the lower end, while occasional noisy batches stretch far into a long right tail, lifting the curve's average up to `df`.

Explore the **chi-squared** curve below starting at `df = 15`. Drag the `df` slider from 1 up to 20 to watch the peak move rightward and the sharp right skew soften as more squared standard normals add together.

::widget dist-shapes {"dist": "chisq", "df": 15}

=== step === quiz
## Check: mean versus median on a right-skewed curve

At `df = 15`, the average of the chi-squared distribution sits at `15`. Before running the expression below, predict whether the 50th percentile (`qchisq(0.5, df = 15)`) sits below `15`.

::predict {"correct":1, "gate":true, "code":"qchisq(0.5, df = 15) < 15", "ok":"TRUE! Because chi-squared leans right, high draws in the upper tail lift the mean to 15 while the 50th percentile sits lower at 14.34.", "no":"Look at how a long right tail pulls an average: extreme noisy draws lift the mean above the 50th percentile rather than below it."}
- TRUE, because the long right tail pulls the mean of 15 above the median
- FALSE, because chi-squared is symmetric around its mean of 15
- FALSE, because summing 15 squared standard normals always exceeds 15
::hint In a right-skewed distribution, extreme values in the upper tail lift the average above the 50th percentile.
::hint Check the 50th percentile printed by R earlier: it landed at 14.34, just under 15.

=== step === concept
## Comparing two machines without knowing sigma

Now Renu faces a second question: does a newer roaster, Machine B, scatter its bag weights wider than Machine A? Instead of relying on a known `sigma` for either machine, she weighs 10 bags from Machine B (`var = 63.492`) and divides by Machine A's 16-bag sample variance (`37.377`).

Because each sample variance equals `(true variance * chi-squared) / df`, dividing Machine B's variance by Machine A's cancels the unknown true variance top and bottom whenever both machines share the same scatter, keeping ordinary ratios centered near `1`. When Machine B is genuinely noisier, the ratio climbs well above `1` and crosses the 95% upper threshold (`2.588`) used to spot wider scatter in Machine B.

That variance ratio is an **F statistic**, following the **F distribution** with **two degrees-of-freedom parameters side by side**: `df1 = 9` from Machine B's 10 bags in the numerator, and `df2 = 15` from Machine A's 16 bags in the denominator. Keeping both separate matters because numerator sample size governs top noise while denominator sample size governs bottom noise, so swapping `(9, 15)` to `(15, 9)` yields a different tail shape.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/variance-to-f-ratio.svg" alt="Comparing Machine B and Machine A variances with the F ratio" class="lesson-diagram">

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

Although Machine B's sample variance (`63.492`) is nearly double Machine A's (`37.377`), `F = 1.699` stays comfortably under the 95% cutoff of `2.588`. With only 10 bags from Machine B (`df1 = 9`), ordinary batch noise alone can push a variance ratio to `1.7` even if both machines are equally consistent.

=== step === widget
## Watching the F tail tighten as df1 grows

Like chi-squared, an F ratio starts at zero (ratios of variances cannot turn negative) and leans right around `1` whenever both machines share the same true variance. In the explorer below, the denominator stays fixed at `df2 = 12` so you can slide `df1` from 1 up to 15: watch how small numerator samples create a long right tail, whereas larger `df1` pulls the curve tightly around `1`. (Note that Renu's Machine B vs. Machine A check uses `df1 = 9` and `df2 = 15`, a slightly larger denominator than `12`.)

::widget dist-shapes {"dist": "f", "df": 9}

=== step === quiz
## Check: estimate the 95% F cutoff for df1 = 9 and df2 = 15

When two machines have identical true variances, most `F(9, 15)` ratios cluster near `1`, leaving only 5% out beyond the upper cutoff. Lock in your estimate for `qf(0.95, df1 = 9, df2 = 15)`.

::slider-guess {"gate":true, "min":1.0, "max":4.5, "step":0.05, "start":3.5, "answer":2.59, "tol":0.3, "label":"Estimate the 95% F cutoff for df1 = 9 and df2 = 15:", "ok":"Right in the zone! The exact cutoff is qf(0.95, df1 = 9, df2 = 15) = 2.588.", "no":"Look at where the F curve holds almost all its area above 1: 95% of equal-variance ratios fall below roughly 2.6."}
::hint Equal variances center near 1, leaving only 5% of F(9, 15) draws beyond a cutoff between 2 and 3.
::hint Remember that Machine B gave F = 1.699, which stayed comfortably under the 95% cutoff.

=== step === quiz
## Check: matching all four curves to their questions

Classical inference relies on four linked curves built from standard normal pieces: two score a sample **average** (`Normal (z)` when `sigma` is known, `Student t` when `s` is estimated), and two test sample **spread** (`Chi-squared` for one batch against a target, `F distribution` for comparing two batches). Match each curve below to the exact question it answers.

::match {"gate":true, "prompt":"Match each distribution to the exact question it answers:", "pairs":[["Normal (z)","Where is the mean when population sigma is known?"],["Student t","Where is the mean when spread s is estimated?"],["Chi-squared","Is one batch variance out of line with a target?"],["F distribution","Do two machines have different variances?"]], "ok":"Every distribution matched! First ask whether you are testing a mean or a spread, then check whether sigma is known or estimated.", "no":"Check the highlighted pairs: group mean questions under Normal or t, and group variance questions under Chi-squared or F."}
::hint Mean questions belong to Normal (known sigma) and Student t (estimated s).
::hint Checking one batch variance against a target uses chi-squared, whereas a ratio of two sample variances uses F.

=== step === quiz
## Quick check: picking the variance comparison tool

Renu installs a third roaster, Machine C, and wants to know whether its bag weights vary more widely than Machine A's by comparing a sample batch from Machine C against a sample batch from Machine A. Which distribution tests that comparison directly?

::quiz {"correct": 1, "gate": true, "retry": true}
- The F distribution, because it models a ratio of two independent sample variance estimates. ::ok Right. An F statistic divides Machine C variance by Machine A variance, directly testing whether the two machines differ in spread.
- The chi-squared distribution, because it compares one sample variance against another machine's sample variance. ::no Not quite. Chi-squared checks a single batch variance against a fixed target sigma squared, whereas comparing two sample variances requires their F ratio.
- The Student t distribution, because both machines have unknown population standard deviations. ::no Not quite. Chi-squared checks a single batch variance against a fixed target sigma squared, whereas comparing two sample variances requires their F ratio.
::hint Notice that Renu is comparing two sample variances against each other rather than testing one sample mean.
::hint Dividing two independent variance estimates cancels out the shared true variance when both machines match.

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
