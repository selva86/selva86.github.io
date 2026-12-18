---
title: "Probability and Estimation Lesson 2: Normal and t Distributions"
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
catalog_blurb: "Standardize values on a normal curve and size small-sample t intervals honestly."
description: "Learn when to use the standard normal curve versus Student's t distribution, why estimating spread thickens tails, and how to compute 95% intervals in R."
keywords: "normal distribution, t distribution, Student t, z-score, degrees of freedom, pnorm, qnorm, qt, confidence interval, R"
---

=== step === cover
## Normal and t Distributions

<img src="www/lesson-scenes/The-Four-Distributions-Inference-Runs-On.webp" alt="Minimalist illustration of an emerald-green battery pack, three spare cells, a muted ochre analog stopwatch, and a kraft-tan coiled test lead on white" class="lesson-scene-img">

A greenhouse team runs overnight temperature sensors on rechargeable battery packs. Years of bench logs for the current supplier show an average runtime of 40 hours, with packs typically staying within about 2 hours of that mark.

Now a new supplier drops off just five prototype packs. Draining each pack completely takes nearly two days, so five readings are all the team gets before signing a contract.

Can you judge how surprising a battery runtime is on the same yardstick when you only have five packs? In the next few minutes, you will measure surprise on a bell curve, see why small samples demand wider safety margins, and compute both intervals in interactive R.

=== step === concept
## How far is far from average?

Suppose one battery pack dies at 36 hours, which is 4 hours below the 40-hour average. Whether that signals trouble depends entirely on how consistent the supplier usually is.

On the stable line, where the typical spread is 2 hours, 36 hours sits **2 spreads below average**, which is unusually short. On a looser line whose typical spread is 8 hours, 36 hours sits only **half a spread below average**, which happens all the time.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/normal-z-yardstick.svg" alt="Two bell curves on a shared 24 to 56 hour axis showing a 36 hour reading at z equals minus 2.0 for a tight supplier with sigma 2 hours and z equals minus 0.5 for a loose supplier with sigma 8 hours" class="lesson-diagram">

Dividing the gap from the population mean (`mu`) by the population standard deviation (`sigma`) removes the units and gives you a **z-score**: `z = (x - mu) / sigma`. Placing z-scores on a symmetric bell curve centered at 0 with spread 1 gives the **standard normal distribution**.

=== step === quiz
## Match each reading to its z-score

For the stable battery line (`mu = 40` hours, `sigma = 2` hours), connect each runtime on the left to its z-score and plain-English meaning on the right.

::match {"gate":true, "prompt":"Click a battery runtime, then click its matching z-score.", "pairs":[["40 hours","z = 0 (right at average)"],["44 hours","z = +2.0 (two spreads above)"],["36 hours","z = -2.0 (two spreads below)"],["39 hours","z = -0.5 (half a spread below)"]], "ok":"Every reading reduces to a count of standard deviations from 40 hours.", "no":"Compute (reading - 40) / 2 and re-link the pairs that do not match."}
::hint Subtract 40 first, then divide the result by the spread of 2 hours.
::hint A reading below 40 gets a negative z-score; a reading above 40 gets a positive one.

=== step === concept
## Turn a z-score into a probability

::prose-only this step pairs two R functions with the yardstick already drawn above

Once a reading is on the standard normal scale, R translates back and forth between cutoffs and areas with two opposite functions.

`pnorm()` takes a cutoff and returns the area to its left (the probability of landing at or below that value). `qnorm()` runs in reverse: give it a left-tail probability, and it hands back the cutoff.

To capture the middle 95% of a bell curve, you leave 2.5% in the lower tail and 2.5% in the upper tail, so the upper cutoff sits at left-tail probability `0.975`. Run the block to compute both numbers for our 36-hour pack.

```r
# Compute tail probability and 95% cutoff for the 40-hour battery line
mu <- 40
sigma <- 2
z <- (36 - mu) / sigma
prob_below_36 <- pnorm(z)
cutoff_95 <- qnorm(0.975)
round(c(z = z, prob_below_36 = prob_below_36, cutoff_95 = cutoff_95), 3)
#>             z prob_below_36     cutoff_95 
#>        -2.000         0.023         1.960
```

Only about 2.3% of packs on the stable line die at or before 36 hours, and the middle 95% stretches from `-1.960` to `+1.960` standard deviations.

=== step === quiz
## Predict what pnorm() returns

Before revealing the output, trace what the difference of these two left-tail probabilities equals.

::predict {"correct":3, "gate":true, "code":"round(pnorm(1.96) - pnorm(-1.96), 2)", "ok":"Right: subtracting the area below -1.96 from the area below +1.96 leaves the middle 95% of the curve.", "no":"Think about what fraction lies below -1.96 and what fraction lies above +1.96."}
- 0.50
- 0.68
- 0.95
- 0.98
::hint Each tail outside -1.96 and +1.96 holds about 0.025 of the total area.
::hint Subtract both tails (0.025 + 0.025) from 1.00 to find the area between them.

=== step === concept
## What breaks when sigma is unknown?

Back to the new supplier with only five prototype packs and no historical logs. Now you do not know the true spread `sigma`, so you have to estimate it using the sample standard deviation `s` from those same five batteries.

That substitution adds hidden wobble. Whenever a tiny sample happens to cluster closely by luck, `s` comes out too small, inflating the ratio `(x_bar - mu) / (s / sqrt(n))` into a dramatic spike even when the supplier truly averages 40 hours.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/t-vs-normal-tails.svg" alt="Overlay comparing the Student t curve with 4 degrees of freedom to the dashed standard normal curve, highlighting the lower peak at 0.375 versus 0.399, extra tail mass of 6.1% versus 2.5% past 1.96, and wider 95% cutoff of 2.776" class="lesson-diagram">

To account for those extra extreme ratios, the curve trades a slightly lower peak for heavier tails. This adjusted curve is **Student's t distribution**, controlled by one knob called **degrees of freedom** (`df = n - 1` for a single sample mean, because one piece of information is spent estimating the average before measuring spread around it).

With `n = 5` (`df = 4`), `6.1%` of ratios fall above `1.96` instead of `2.5%`. To keep 95% in the middle, the cutoff widens from `1.960` to `2.776`.

=== step === widget
## Watch the t curve settle onto the normal

Use the interactive widget below to compare the solid `t` curve against the dashed standard normal. Drag the **df** slider from `1` up to `30` and watch both the tails and the 95% cutoff tighten toward `1.960`.

Keep the switch on `t` and `Normal` while exploring. The `Chi-squared` and `F` tabs handle variances and ratios of variances separately.

::widget dist-shapes {"dist": "t", "df": 4}

At `df = 4`, the cutoff `2.776` makes a 95% interval **42% wider** than the normal version. By `df = 30`, the estimated spread is much steadier, so the cutoff drops to `2.042`, only about 4% wider than `1.960`.

=== step === quiz
## Estimate the t cutoff for 11 batteries

Suppose a second batch gives you `n = 11` packs, so `df = 10`. Without running R, slide to your best estimate of the two-sided 95% `t` cutoff (`qt(0.975, df = 10)`).

::slider-guess {"gate":true, "min":1.8, "max":3.2, "step":0.05, "start":2.8, "answer":2.23, "tol":0.15, "label":"Two-sided 95% t cutoff at df = 10", "unit":"", "ok":"Close to the exact value 2.228. Most of the gap between 2.776 (df = 4) and 1.960 (normal) disappears once you reach 10 degrees of freedom.", "no":"Recall the cutoff is 2.776 at df = 4, 2.042 at df = 30, and 1.960 for the normal."}
::hint The cutoff shrinks rapidly as df rises from 4 toward 10, so it sits much closer to 2.042 than to 2.776.
::hint Aim between 2.10 and 2.35 for df = 10.

=== step === concept
## Build a 95% interval from 5 packs

::prose-only this step prints the numeric interval width comparison using the curves drawn above

Now plug in the five prototype runtimes from the new supplier: `41.2, 38.4, 37.9, 43.1, 39.4` hours.

Because a five-pack average wobbles less than a single pack, divide the sample spread `s` by `sqrt(n)` to get the **standard error** (`se`). Then compare the naive `z` interval (using `1.960`) against the honest `t` interval (using `qt(0.975, df = n - 1)`), and check the result against R's built-in `t.test()`.

```r
# Compare naive z and honest t 95% intervals for five prototype battery packs
packs <- c(41.2, 38.4, 37.9, 43.1, 39.4)
n <- length(packs)
avg <- mean(packs)
se <- sd(packs) / sqrt(n)
ci_z <- avg + c(-1, 1) * qnorm(0.975) * se
ci_t <- avg + c(-1, 1) * qt(0.975, df = n - 1) * se
round(rbind(z_interval = ci_z, t_interval = ci_t), 2)
#>             [,1]  [,2]
#> z_interval 38.12 41.88
#> t_interval 37.34 42.66
round(t.test(packs)[["conf.int"]][1:2], 2)
#> [1] 37.34 42.66
```

Both intervals center at `40.0` hours (with `s = 2.14` and `se = 0.96`), yet the honest `t` interval spans `5.32` hours instead of `3.76` hours. That extra `1.56` hours of width is the exact price of estimating `sigma` from only five batteries.

=== step === quiz
## What happens as sample size grows?

Select every statement that is **true** when your sample grows from `n = 5` to `n = 100` battery packs.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct: larger samples stabilize s, which increases df and pulls the symmetric t curve onto the standard normal.", "no":"Re-check which statements confuse sample size growth with skew or a fixed df."}
- The two-sided 95% t cutoff shrinks closer to 1.960.
- The t distribution becomes skewed to the right.
- Estimating s becomes more reliable, so the tails thin out.
- Degrees of freedom stay fixed at 4 because you still estimate one mean.
::hint Every extra observation adds 1 to df = n - 1, making the sample standard deviation less noisy.
::hint Both the normal and t distributions are always symmetric around zero.

=== step === widget
## Why t is not a cure-all

The `t` cutoff fixes one problem: estimating `sigma` from a small sample drawn from a bell-shaped population. It cannot fix a strongly skewed population where rare, extreme values shape the true mean.

Explore 60 repeated samples of `n = 5` from a strongly skewed population below. First inspect the **z interval** (50 of 60 hit the true value), then switch to **t interval** (53 of 60) and **Bootstrap** (48 of 60) on those exact same 60 samples.

::widget ci-coverage {"method": "z", "parent": "skew", "n": 5}

Next, switch the population to **Bell-shaped** at `n = 5`: the `t` interval reaches 55 of 60 (right in line with 95% across 60 draws), beating `z` (53 of 60). Finally, drag sample size up to `40` on the skewed population and watch all three methods climb to 56 of 60.

=== step === quiz
## Complete the rule for choosing z vs t

Fill in the blanks using the word bank to lock in when each distribution belongs in your analysis.

::fill-blank {"gate":true, "prompt":"When the true spread is known on a bell-shaped population, use the ___ distribution; when you estimate spread from a sample, use the ___ distribution with ___ degrees of freedom, and inspect the data first if the population looks strongly ___.", "blanks":["normal","t","n - 1","skewed"], "bank":["normal","t","n - 1","n + 1","skewed","uniform"], "ok":"Spot on: estimate spread means use t with n - 1 degrees of freedom, and still check for skew when n is small.", "no":"Check the highlighted blanks: which curve assumes known spread, and what is df for one sample mean?"}
::hint One piece of information goes into estimating the sample mean, leaving one fewer degree of freedom than n.
::hint Small samples struggle most when the population has a long tail on one side.

=== step === quiz
## Order the steps for a small-sample t interval

Drag the steps (or use Up and Down) into the order you should follow when building a 95% confidence interval for one sample mean.

::reorder {"gate":true, "prompt":"Arrange these four steps from first to last.", "ok":"Clean workflow: check shape first, compute the center and standard error, pick the t cutoff for df = n - 1, then build the interval.", "no":"Check whether the data look roughly symmetric before calculating, and finish by multiplying the cutoff by the standard error."}
- Check whether the sample looks roughly symmetric with no extreme outlier.
- Compute the sample mean, sample standard deviation, and standard error.
- Look up the two-sided cutoff with qt(0.975, df = n - 1).
- Add and subtract cutoff times standard error from the sample mean.
::hint Before running any formula, verify the assumption behind the t interval.
::hint You need the cutoff and the standard error before you can combine them around the mean.

=== step === quiz
## Spot the hidden mistake

A technician tests `n = 6` prototype battery packs with no prior supplier logs and writes:

`ci <- mean(x) + c(-1, 1) * 1.96 * sd(x) / sqrt(6)`

What is the main flaw in that line of R code?

::quiz {"correct":2, "gate":true, "retry":true}
- Dividing by `sqrt(6)` shrinks the standard error too far and should be removed. ::no Dividing by `sqrt(n)` is right because sample averages vary less than single packs.
- Using `1.96` ignores the uncertainty from estimating `sd(x)` on only 6 packs; it should use `qt(0.975, df = 5)`. ::ok Exactly right: with unknown sigma and n = 6, df is 5 and the wider t cutoff prevents an overconfident interval.
- `mean(x)` cannot be used as the center of an interval whenever `n` is smaller than 30. ::no The sample mean is still the center; what changes is the critical value multiplying the standard error.
::hint Check whether the code accounts for estimating the standard deviation from just six readings.

=== step === tryit
## Compute the 95% t interval for 8 packs

A second supplier sends eight battery packs for bench testing. Finish the code below to compute the honest 95% `t` confidence interval `ci` using `qt()`, then print `round(ci, 2)`.

```r
# Compute the 95% t confidence interval for eight battery packs
packs <- c(39.1, 41.5, 42.0, 38.6, 40.4, 39.8, 43.2, 40.2)
n <- length(packs)
se <- sd(packs) / sqrt(n)

# Replace NA with qt(0.975, df = n - 1) and build ci
t_cut <- NA
ci <- NA
round(ci, 2)
```

::check {"regex":"qt\\s*[(]\\s*0\\.975\\s*,\\s*(?:df\\s*=\\s*)?(?:n\\s*-\\s*1|length\\s*[(]\\s*packs\\s*[)]\\s*-\\s*1|7(?![0-9.]))\\s*[)][\\s\\S]*mean\\s*[(]\\s*packs\\s*[)]", "gate":true, "ok":"Nice work: with df = 7, qt(0.975, df = 7) is 2.365, giving an honest 95% interval of 39.31 to 41.89 hours.", "no":"Not quite. Make sure you use df = n - 1 (7, not 8) inside qt(0.975, df = n - 1), then multiply by se around mean(packs)."}
::hint Set `t_cut <- qt(0.975, df = n - 1)` so R accounts for all 7 degrees of freedom.
::hint Build `ci <- mean(packs) + c(-1, 1) * t_cut * se` and keep `round(ci, 2)` as the last line.

::solution
```r
# Compute the 95% t confidence interval for eight battery packs
packs <- c(39.1, 41.5, 42.0, 38.6, 40.4, 39.8, 43.2, 40.2)
n <- length(packs)
se <- sd(packs) / sqrt(n)
t_cut <- qt(0.975, df = n - 1)
ci <- mean(packs) + c(-1, 1) * t_cut * se
round(ci, 2)
#> [1] 39.31 41.89
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- R Core Team: [The Normal Distribution (`dnorm`, `pnorm`, `qnorm`, `rnorm`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html)
- R Core Team: [The Student t Distribution (`dt`, `pt`, `qt`, `rt`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html)
- NIST/SEMATECH: [e-Handbook of Statistical Methods, Section 1.3.6.6.1: Normal Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3661.htm)
- NIST/SEMATECH: [e-Handbook of Statistical Methods, Section 1.3.6.6.4: t Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3664.htm)
- Student (W. S. Gosset, 1908): [The Probable Error of a Mean, Biometrika 6(1): 1-25](https://doi.org/10.1093/biomet/6.1.1)

=== step === complete
## Lesson complete

You can now standardize raw measurements into z-scores with `pnorm()` and `qnorm()`, explain why estimating spread from a small sample creates the heavier-tailed `t` distribution with `df = n - 1`, and compute honest 95% confidence intervals with `qt()` in R. You also saw when small-sample skew breaks both `z` and `t` intervals, so you know to check data shape before trusting a single cutoff.

Next in this course, you will meet the chi-squared and F distributions, which handle variances and ratios of variances.
