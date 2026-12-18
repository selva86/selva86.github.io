---
title: "Probability and Estimation Lesson 3: Chi-Squared and F Distributions"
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
catalog_blurb: "Build chi-squared and F distributions from standard normals, then compare group spreads."
description: "Build chi-squared and F distributions from standard normals, see how degrees of freedom shape both curves, and test bottling-line spread in interactive R."
keywords: "chi-squared distribution, F distribution, degrees of freedom, variance ratio, pchisq, qchisq, pf, qf, var.test, R"
---

=== step === cover
## Chi-Squared and F Distributions

<img src="www/lesson-scenes/Chi-Squared-and-F-Distributions.webp" alt="Three evenly filled emerald glass bottles beside three unevenly filled ochre glass bottles, with a slate-charcoal drafting caliper below" class="lesson-scene-img">

Two automated fillers on a sparkling-water line both average **500 mL** per bottle. Yet customers complain that some bottles look short while others foam over at opening.

Averages miss the problem because a `-4 mL` underfill and a `+4 mL` overfill cancel straight to zero. Two practical questions stay open:

1. On one filler, are the fills more uneven than the allowed `2.0 mL` standard deviation?
2. Between Filler A and Filler B, is one filler genuinely noisier, or did a small sample just look unlucky?

In the next 6 minutes you will build both reference curves straight from ordinary bell-curve misses and check both questions in interactive R.

=== step === concept
## Why Squaring Stops Misses From Canceling

Start with five bottles from a steady run: `498, 502, 499, 501, 500` mL. Subtract the `500 mL` target and divide by the allowed `2.0 mL` standard deviation to put each miss on a unitless scale called **z**: `-1.0, +1.0, -0.5, +0.5, 0.0`.

Squaring each `z` fixes two problems at once: negative misses turn positive, and large misses stand out sharply from tiny ones. The steady run scores `1 + 1 + 0.25 + 0.25 + 0 = 2.50`. Now contrast a wild run with the exact same `500 mL` average, `494, 506, 496, 504, 500` mL (`z = -3, +3, -2, +2, 0`). Squaring gives `9 + 9 + 4 + 4 + 0 = 26.00`, more than ten times larger.

Switch between bars and points below to compare bottles 1 to 5 (the steady run) against bottles 6 to 10 (the wild run).

::widget chart-plotter {"data":[{"x":1,"y":1},{"x":2,"y":1},{"x":3,"y":0.25},{"x":4,"y":0.25},{"x":5,"y":0},{"x":6,"y":9},{"x":7,"y":9},{"x":8,"y":4},{"x":9,"y":4},{"x":10,"y":0}],"geoms":["bar","point"],"x":"bottle","y":"sq_z"}

=== step === quiz
## Predict the Squared Total

Suppose five new bottles land at standardized misses `z = c(-2, 2, 0, 1, -1)`. Before running anything, what total does `sum(z^2)` return?

::predict {"correct":2, "gate":true, "code":"z <- c(-2, 2, 0, 1, -1)\nsum(z^2)", "ok":"Right! Squaring turns -2 and -1 positive, so 4 + 4 + 0 + 1 + 1 = 10.", "no":"Remember to square each value first so negatives become positive, then add all five results."}
- 0
- 10
- 6
::hint Negative values square to positive numbers: `(-2)^2` equals `4`, not `-4`.
::hint Add the five squared values: `4 + 4 + 0 + 1 + 1`.

=== step === concept
## Meet the Chi-Squared Distribution

Suppose each standardized miss `z` comes from a standard normal bell curve (mean `0`, standard deviation `1`). If you draw `k` independent misses, square each one, and add them up, that random sum follows a **chi-squared distribution** with **k degrees of freedom** (`df = k`).

Here, **degrees of freedom** counts how many independent squared standard normals went into the sum. When the target mean `500 mL` is known in advance, `n` bottles contribute `df = n` independent misses. When you estimate the mean from the sample itself instead, one miss is pinned down by the others, leaving `df = n - 1`.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/chisq-anatomy.svg" alt="Flow from k independent standard normals to squaring and summing into a chi-squared distribution, above exact density curves for df = 3, 6, and 12 with dots marking each mean" class="lesson-diagram">

Three quick rules follow directly from adding `k` squared bell-curve draws:

- **Zero is the floor:** squared numbers can never go negative.
- **Mean equals `df`:** each `z^2` averages `1`, so adding `k` of them averages `k`.
- **Standard deviation equals `sqrt(2 * df)`:** adding more terms pushes the curve right and gradually softens the right skew.

=== step === quiz
## Estimate the Average Total

If you draw `9` independent standard normal values, square each one, and add them together, where should the average total sit across many repeated batches?

::slider-guess {"gate":true, "min":0, "max":20, "step":0.5, "start":4, "answer":9, "tol":1, "label":"Expected sum of 9 squared standard normals", "unit":"", "ok":"Spot on! Each squared standard normal averages 1, so summing 9 of them centers right at 9.", "no":"Think about the average of one squared standard normal, then multiply by 9."}
::hint The variance of a standard normal is `1`, which equals the average of `z^2`.
::hint A chi-squared distribution always has mean equal to its degrees of freedom (`df`).

=== step === concept
## Watch Degrees of Freedom Reshape the Curve

Pick **Chi-squared** below and drag the **df** slider from `1` up to `20`. Notice how the crowded spike near zero turns into a smooth mound centered around `df`, while the right tail spreads out.

::widget dist-shapes {"dist":"chisq","df":4}

At low `df` (like `2` or `3`), small samples can occasionally produce a big squared sum by pure luck. As `df` climbs toward `20`, the typical range pulls cleanly away from zero and looks much closer to a bell curve.

=== step === concept
## Check One Filler in Interactive R

Let us test Filler A against the `500 mL` target and `2.0 mL` allowed standard deviation. The code below first simulates `10,000` healthy 6-bottle batches to verify that `sum(z^2)` matches `qchisq()`, then scores one real 6-bottle sample.

We use `lower.tail = FALSE` in `pchisq()` because we want the chance of seeing a total **at least as large** as our sample if the filler genuinely meets spec.

```r
# Simulate 10,000 healthy 6-bottle batches and check one real sample
set.seed(42)
draws <- replicate(10000, sum(rnorm(6)^2))
round(c(sim_mean = mean(draws), sim_sd = sd(draws),
        sim_q95 = unname(quantile(draws, 0.95)),
        theory_q95 = qchisq(0.95, df = 6)), 2)
#>   sim_mean     sim_sd    sim_q95 theory_q95
#>       6.04       3.46      12.59      12.59

# Score 6 bottles against target 500 mL and spec SD 2.0 mL
bottles <- c(497.0, 503.4, 496.5, 502.8, 501.9, 498.1)
z <- (bottles - 500) / 2.0
x2_known <- sum(z^2)
round(c(x2_known = x2_known,
        p_known = pchisq(x2_known, df = 6, lower.tail = FALSE)), 4)
#> x2_known  p_known
#>  11.9675   0.0627

# Same sample if target mean is estimated from the data (df = n - 1 = 5)
n <- length(bottles)
x2_est <- (n - 1) * var(bottles) / 2.0^2
round(c(x2_est = x2_est,
        p_est = pchisq(x2_est, df = n - 1, lower.tail = FALSE)), 4)
#>  x2_est   p_est
#> 11.9637  0.0353
```

Look closely at the bottom comparison: estimating the mean nudges the statistic down only slightly (`11.9675` to `11.9637`), yet losing one degree of freedom (`6` to `5`) lowers the upper-tail probability from `0.0627` to `0.0353`. Because the 95% cutoff shrinks when `df` drops, `df = 5` treats the same spread as sharper evidence.

::prose-only hands-on R verification follows the curves introduced in the preceding visual steps

=== step === quiz
## Spot True Chi-Squared Facts

Which statements are true for a chi-squared distribution with `df = 8`? Select every statement that holds.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! A chi-squared value cannot drop below zero, and independent chi-squared sums add their degrees of freedom.", "no":"Re-check both the curve shape and how standard deviation scales with df."}
- It can never produce a value below 0.
- Its peak sits right at 8 and the curve is symmetric.
- Adding independent chi-squared draws with df = 3 and df = 5 yields df = 8.
- Doubling df from 8 to 16 doubles the standard deviation.
::hint The mean sits at `df`, but the curve leans right so the peak sits below `df`.
::hint The variance is `2 * df`, so the standard deviation is `sqrt(2 * df)`.

=== step === concept
## Why Comparing Two Fillers Needs a Ratio

Now tackle the second question: is **Filler B** genuinely noisier than **Filler A**, even if we do not assume a fixed target standard deviation?

Each filler produces its own scaled sum of squares: `(n - 1) * s^2 / sigma^2` follows a chi-squared distribution with `n - 1` degrees of freedom. Because Filler B might have more bottles (`16`, so `df1 = 15`) than Filler A (`10`, so `df2 = 9`), we cannot compare raw sums directly. Dividing each chi-squared sum by its own `df` turns it into an average squared miss per degree of freedom.

When we divide Filler B's scaled average by Filler A's, and both fillers share the same true variance (`sigma^2`), that unknown `sigma^2` cancels straight out. What remains is simply the ratio of sample variances, `sB^2 / sA^2`, and it follows an **F distribution** with **df1** (numerator degrees of freedom) and **df2** (denominator degrees of freedom).

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/f-ratio-anatomy.svg" alt="Fraction diagram showing chi-squared divided by df1 over chi-squared divided by df2 simplifying to sB squared over sA squared, above exact F(4, 12) and F(15, 9) density curves with a dashed line at F = 1" class="lesson-diagram">

Order matters: swapping `df1` and `df2` swaps numerator and denominator, creating a different curve. A ratio near **1** means both fillers have similar true spread; a ratio far above **1** means the numerator filler is much noisier.

=== step === quiz
## Match Each Piece to Its Role

Connect each expression on the left to what it represents on the bottling line.

::match {"gate":true, "prompt":"Click a left item, then click its matching role on the right.", "pairs":[["sum(z^2)","Total squared miss from a known target"],["chi-squared / df","Average squared miss per degree of freedom"],["sB^2 / sA^2","Observed F ratio comparing two fillers"],["df1, df2","Numerator and denominator degrees of freedom"]],"ok":"Nice work! Those four pieces turn raw bottle misses into both test curves.","no":"Check which expression adds squared misses, which scales by df, and which divides two variances."}
::hint Dividing a chi-squared statistic by its own `df` puts unequal sample sizes on the same scale.
::hint In an F test of two variances, the ratio puts one sample variance over the other.

=== step === concept
## Explore the F Distribution Shape

Switch the widget to **F** (or start right there below) and drag **df1** from `1` to `15` while `df2` stays fixed at `12`. Watch how the peak pulls closer to **1** as `df1` grows, because larger samples give steadier variance estimates.

::widget dist-shapes {"dist":"f","df":3}

One neat bridge connects the whole distribution family: when `df1 = 1`, the numerator is just one squared standard normal (`z^2`). That means squaring any `t` statistic with `df` degrees of freedom gives an **F(1, df)** statistic. Check it mentally: `qt(0.975, 12)^2` equals `qf(0.95, 1, 12)` (`4.7472`).

=== step === quiz
## Complete the Building-Block Links

Fill in each blank using the word bank to lock in how normal, chi-squared, and F connect.

::fill-blank {"gate":true, "prompt":"Squaring a standard normal produces a ___ distribution, dividing two independent ones by their own ___ and taking their ratio gives an F statistic, and equal true spreads pull that ratio near ___.", "blanks":["chi-squared","df","1"], "bank":["chi-squared","df","1","normal","0","sample size"], "ok":"Exactly right! Chi-squared sums squares, dividing by df levels sample sizes, and F = 1 marks equal spread.", "no":"Look at the highlighted blank: think about what cancels when both true variances are equal."}
::hint Every term inside an F ratio is scaled by its own degrees of freedom.
::hint If the numerator variance equals the denominator variance, what is their ratio?

=== step === concept
## Compare Filler B Against Filler A in Interactive R

Let us compare `10` bottles from Filler A (`df = 9`) and `16` bottles from Filler B (`df = 15`). Both samples average exactly `500.0 mL`, so a mean comparison sees nothing wrong.

Putting the larger variance (`filler_b`) in the numerator gives a clean upper-tail ratio `f_obs`. Because we want to detect a difference in spread in **either** direction (two-sided), we double the upper-tail area from `pf()` and verify it directly against `var.test()`.

```r
# Compare Filler B vs Filler A variances manually and with var.test()
filler_a <- c(498.6, 501.2, 499.4, 500.8, 498.1,
              501.9, 499.7, 500.5, 499.0, 500.8)
filler_b <- c(494.2, 505.8, 497.1, 503.4, 496.5, 502.9, 504.6, 495.8,
              501.2, 498.0, 503.1, 496.0, 499.5, 502.4, 495.1, 504.4)

c(mean_a = mean(filler_a), var_a = round(var(filler_a), 3),
  mean_b = mean(filler_b), var_b = round(var(filler_b), 3))
#>  mean_a   var_a  mean_b   var_b
#> 500.000   1.511 500.000  15.143

f_obs <- var(filler_b) / var(filler_a)
p_two <- 2 * pf(f_obs, df1 = 15, df2 = 9, lower.tail = FALSE)
round(c(F_stat = f_obs, p_two = p_two), 5)
#>   F_stat    p_two
#> 10.02088  0.00145

var.test(filler_b, filler_a)$p.value
#> [1] 0.001452769
```

Both methods agree to the last digit: Filler B has roughly **10 times** the variance of Filler A (`F = 10.021`, two-sided `p = 0.00145`), far too extreme to blame on a lucky draw.

**Watch one real-world catch:** the classical F test for comparing two variances assumes both samples come from roughly normal bell curves. Heavy tails or extreme outliers inflate false alarms quickly, so always plot your data first (and switch to a robust test like Levene or Brown-Forsythe if the shapes skew).

::prose-only worked two-sample F test code follows the diagram and widget from earlier steps

=== step === quiz
## Order the Steps of an F Variance Check

Arrange these four actions into the right order for comparing spread between two fillers.

::reorder {"gate":true, "prompt":"Put the four steps in sequence from first check to final p-value.", "ok":"Clean sequence! Check normality first, compute variances and df, form the ratio, then read the tail probability.", "no":"Start with checking whether the classical F assumption holds before calculating statistics."}
- Confirm each sample looks roughly bell-shaped without wild outliers.
- Compute each filler variance and its degrees of freedom (n - 1).
- Divide the larger variance by the smaller one to get the F statistic.
- Find the upper-tail probability with pf() using (df1, df2) and double it for a two-sided test.
::hint What assumption can break an F variance test before you even compute `var()`?
::hint You need both variances and degrees of freedom before you can call `pf()`.

=== step === quiz
## Choose the Right Upper-Tail Call

You inspect Filler C with `n = 8` bottles, estimate its sample mean (`df = 7`), and compute a scaled variance statistic of `14.5`. Which R call gives the probability of seeing `14.5` or higher if Filler C actually meets spec?

::quiz {"correct":1, "gate":true, "retry":true}
- pchisq(14.5, df = 7, lower.tail = FALSE) ::ok Right! pchisq() with lower.tail = FALSE returns the probability above 14.5 on chi-squared(7).
- qchisq(14.5, df = 7) ::no qchisq() expects a probability between 0 and 1 and returns a cutoff value, not a probability.
- dchisq(14.5, df = 7) ::no dchisq() gives the height of the density curve at 14.5, not the area in the upper tail.
- pchisq(14.5, df = 8, lower.tail = TRUE) ::no lower.tail = TRUE gives the area below 14.5, and estimating the mean uses df = 7, not 8.
::hint Functions starting with `p` return probabilities; functions starting with `q` return cutoffs.
::hint Asking for "14.5 or higher" calls for the upper tail.

=== step === tryit
## Your Turn: Compute an F Cutoff and p-Value

A maintenance crew replaces a worn valve and logs two new sample variance estimates: `var_new = 7.8` (`df1 = 11`) and `var_old = 2.5` (`df2 = 9`). Finish the three lines to compute:

1. `f_stat` as `var_new / var_old`
2. `f_crit`, the 95% upper-tail critical value from `qf(0.95, df1, df2)`
3. `p_val`, the one-sided upper-tail probability from `pf(f_stat, df1, df2, lower.tail = FALSE)`

```r
# Compare two variance estimates with an upper-tail F test
var_new <- 7.8
var_old <- 2.5
df1 <- 11
df2 <- 9

# 1. Compute the variance ratio
f_stat <- NA

# 2. Find the 95% upper-tail critical value with qf()
f_crit <- NA

# 3. Find the one-sided upper-tail p-value with pf()
p_val <- NA

round(c(f_stat = f_stat, f_crit = f_crit, p_val = p_val), 4)
```

::check {"regex":"(?=[\\s\\S]*var_new\\s*/\\s*var_old)(?=[\\s\\S]*qf[(][^)]*0[.]95[^)]*[)])(?=[\\s\\S]*pf[(][^)]*lower[.]tail\\s*=\\s*FALSE)","gate":true,"ok":"Nice job! F = 3.12 edges past the 95% cutoff of 3.1025 (one-sided p = 0.0492).","no":"Make sure you compute var_new / var_old, call qf(0.95, df1, df2), and pass lower.tail = FALSE to pf()."}
::hint Remember the argument order for `qf()` and `pf()`: probability or statistic first, then `df1`, then `df2`.
::hint Use `lower.tail = FALSE` in `pf()` so R returns the probability above `f_stat`.
::solution
```r
# Compare two variance estimates with an upper-tail F test
var_new <- 7.8
var_old <- 2.5
df1 <- 11
df2 <- 9

f_stat <- var_new / var_old
f_crit <- qf(0.95, df1, df2)
p_val <- pf(f_stat, df1, df2, lower.tail = FALSE)

round(c(f_stat = f_stat, f_crit = f_crit, p_val = p_val), 4)
```

=== step === concept
## References

- [R Stats Package: The Chi-Squared Distribution (`dchisq`, `pchisq`, `qchisq`, `rchisq`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Chisquare.html)
- [R Stats Package: The F Distribution (`df`, `pf`, `qf`, `rf`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/FDist.html)
- [NIST/SEMATECH e-Handbook: Chi-Square Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3666.htm)
- [NIST/SEMATECH e-Handbook: F-Test for Equality of Two Variances](https://www.itl.nist.gov/div898/handbook/eda/section3/eda359.htm)

::prose-only the sources are text, not a visual

=== step === complete
## Lesson Complete

You can now trace both curves back to ordinary standard normal misses: summing `k` squared `z` values produces a chi-squared distribution with mean `k`, and dividing two independent chi-squared values by their own degrees of freedom produces an F ratio centered near `1` when true spreads match. In R, you verified both shapes with simulation and used `pchisq()`, `qchisq()`, `pf()`, `qf()`, and `var.test()` to decide when uneven fills exceed chance.
