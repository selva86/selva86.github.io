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
catalog_blurb: "Use chi-squared and F cutoffs to judge spread in one or two groups."
description: "Build intuition for the chi-squared and F distributions from squared z-scores and variance ratios, then use qchisq() and qf() in R to compare sample spread against 95% cutoffs."
keywords: "chi-squared distribution, F distribution, qchisq, qf, sample variance, variance ratio, degrees of freedom, R tutorial"
---

=== step === cover
## Chi-Squared and F Distributions

<img src="www/lesson-scenes/Chi-Squared-and-F-Distributions.svg" alt="Minimalist still-life of a blank kraft coffee bag, a flat bench scale with an emerald platform, two ochre calibration weights, and three coffee beans" class="lesson-scene-img">

A coffee roaster's packing line fills 250-gram bags. On Monday and Tuesday, the average bag weight hits 250 grams right on the nose. Yet Tuesday's buyers complain about noticeably light and overstuffed bags.

The average stayed steady, while the spread jumped. Even a healthy machine wobbles a little from bag to bag by luck, so two questions matter right away: how wide can one sample's spread get before you suspect the machine drifted, and when you compare two lines side by side, how big does the spread ratio have to get before one line is genuinely noisier than the other?

=== step === concept
## Same Average, Very Different Spread

::prose-only the four-bag contrast is shown directly in R numbers

Before picking a cutoff rule, look at just four bags from a steady batch beside four bags from an erratic batch. Every bag aims for 250 grams.

Both samples average exactly 250 grams, so `mean()` misses the problem completely. Computing `var()` (sample variance, the sum of squared gaps from the mean divided by `n - 1`) exposes the gap immediately.

```r
# Compare the mean and variance of four steady vs four erratic coffee bags
steady <- c(249, 251, 250, 250)
erratic <- c(244, 256, 245, 255)

c(steady_mean = mean(steady), erratic_mean = mean(erratic))
round(c(steady_var = var(steady), erratic_var = var(erratic)), 2)
#>  steady_mean erratic_mean 
#>          250          250 
#>  steady_var erratic_var 
#>        0.67       40.67
```

The erratic batch has a variance over 60 times larger than the steady batch, even though both averages read 250 grams. Now we need a benchmark for how large sample spread can climb from plain luck.

=== step === quiz
## Predict What Happens When You Square z-Scores

To build that benchmark, start with the standardized building block behind variance: squaring each bag's `z`-score and adding them up.

Suppose a healthy packing line keeps bags around 250 grams with a target standard deviation of 2 grams. Each bag's `z`-score is `(weight - 250) / 2`, so typical values sit near 0 (some negative, some positive). Notice what squaring single `z`-scores does: `z = -0.5, 1, 2.5` squares to `0.25, 1, 6.25`, erasing minus signs, crowding small values near 0, and letting rare large values spike right.

If you take 9 independent bags, square each `z`-score, and add them together, what kind of number will `sum(z^2)` produce?

::predict {"correct":2, "gate":true, "code":"sum(z^2)  # 9 standard normal z-scores", "ok":"Yes. Squaring removes minus signs, so the sum stays zero or positive. Since a standard normal z has mean 0 and variance 1, z^2 averages 1, so nine of them usually total near 9, with occasional larger spikes.", "no":"Think about what squaring does to negative numbers. Every term is zero or positive, and nine of them add up instead of shrinking below 1."}
- Negative or positive numbers centered around 0
- Zero or positive numbers, usually near 9, with occasional larger spikes
- Always between 0 and 1, shrinking as more bags are added
::hint Squaring any negative z-score turns it positive, so negative totals are impossible.
::hint Since a standard normal z has mean 0 and variance 1, z^2 averages 1, and here you add 9 of them.

=== step === concept
## The Chi-Squared Distribution

That sum of squared standard normal `z`-scores is called the **chi-squared distribution**. How many squared terms you add is its **degrees of freedom (`df`)**.

Because squares can never turn negative, the curve always starts at 0 and leans right, with an average equal to `df`. Drag `df` down to `1` and up to `20` on the **Chi-squared** tab below to watch the hump pull away from zero and spread out as more terms get added.

::widget dist-shapes {"dist":"chisq","df":9}

At `df = 1`, most values crowd right against zero. At `df = 9`, the curve forms a hill that peaks left of `9` (at `7`) and pulls right toward rare spikes, with an average of `9`.

=== step === concept
## Finding the 95% Cutoff with qchisq()

::prose-only comparing simulated percentiles directly against the R cutoff

Simulating 10,000 draws shows that the curve's exact shape matches real squared `z`-scores. Here `set.seed(42)` locks the random draws so everyone gets the same numbers, `rnorm(9)^2` generates 9 standard normal `z`-scores and squares all 9 values before `sum()` adds them, and `replicate()` repeats that total 10,000 times.

The **95% cutoff** is the mark only 5% of lucky draws climb past. Below, `quantile(chi_sim, 0.95)` finds the 95th percentile of the 10,000 simulated totals, while `qchisq(0.95, df = 9)` returns R's exact 95% cutoff directly (`q` stands for quantile, or cutoff) without simulating every time you weigh coffee bags.

```r
# Simulate 10,000 sums of 9 squared z-scores and compare with qchisq()
set.seed(42)
chi_sim <- replicate(10000, sum(rnorm(9)^2))

round(c(min = min(chi_sim), mean = mean(chi_sim)), 2)
round(quantile(chi_sim, 0.95), 2)
round(qchisq(0.95, df = 9), 2)
#>  min mean 
#> 0.59 9.06 
#>   95% 
#> 16.97 
#> [1] 16.92
```

Every simulated draw stayed above 0, the average landed near 9, and the 95th percentile (`16.97`) lines up closely with the exact cutoff (`16.92`). Only 5% of draws from a healthy process climb past `16.92`.

=== step === concept
## Turning var() into a Chi-Squared Statistic

::prose-only the three-bag bridge sets up the chi-squared diagram on the next step

Now put real bag weights from the roastery's main packing line (**Line A**) on that scale. The spec sheet promises a target standard deviation of 2 grams, so the target variance is `target_var = 2^2 = 4`.

In math shorthand, `s^2` means the sample variance `var()`. Picture three quick bags, `[248, 250, 252]`: their squared gaps from the mean of `250` are `[4, 0, 4]`, summing to `8`, so `var()` returns `8 / 2 = 4`. Multiplying `var()` by `n - 1 = 2` cancels the division inside `var()` to recover `8`, and dividing by `target_var = 4` gives `8 / 4 = 2`, the exact same total as turning the gaps `(-2, 0, 2)` into `z`-scores `(-1, 0, 1)` and squaring them: `1 + 0 + 1 = 2`.

For `n = 10` bags, estimating the sample mean uses up one piece of freedom, leaving `df = n - 1 = 9`. Multiplying `var(batch) / target_var` by `df` produces the **scaled variance statistic**, `(n - 1) * s^2 / target_var`, which follows a chi-squared curve with `df = 9` whenever Line A still meets its spec and weights are roughly bell-shaped.

=== step === concept
## Checking Batch 1 and Batch 2 Against 16.92

We weigh two 10-bag batches from Line A: **Batch 1** and **Batch 2**. Using `df = 9` and `target_var = 4`, only one batch crosses the `16.92` warning line.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/chisq-variance-cutoff.svg" alt="Chi-squared distribution with 9 degrees of freedom showing Batch 1 at 10.22 inside the typical range and Batch 2 at 21.00 inside the upper 5 percent tail past the 16.92 cutoff" class="lesson-diagram">

```r
# Score two 10-bag batches (df = 9) against target variance = 4
target_var <- 4
batch_1 <- c(249, 253, 250, 247, 251, 252, 248, 250, 247, 252)
batch_2 <- c(246, 252, 251, 246, 254, 249, 252, 247, 254, 249)

round(c(mean_1 = mean(batch_1), mean_2 = mean(batch_2)), 2)
round(c(var_1 = var(batch_1), var_2 = var(batch_2)), 2)
stat_1 <- 9 * var(batch_1) / target_var
stat_2 <- 9 * var(batch_2) / target_var
round(c(stat_1 = stat_1, stat_2 = stat_2, cutoff = qchisq(0.95, df = 9)), 2)
#> mean_1 mean_2 
#>  249.9  250.0 
#> var_1 var_2 
#>  4.54  9.33 
#> stat_1 stat_2 cutoff 
#>  10.22  21.00  16.92
```

Both batches average right around 250 grams (`249.9` and `250.0`). Batch 1 (`10.22`) sits right inside ordinary luck, even though its sample variance (`4.54`) drifted slightly above `4`, while Batch 2 (`21.00`) lands deep in the upper 5% tail past `16.92`, flagging a real jump in spread.

=== step === quiz
## Lock In the One-Line Check

You weigh 10 fresh bags from Line A and want to test whether the spread is unusually wide at a 95% cutoff compared with the target variance of 4.

::fill-blank {"gate":true, "prompt":"With 10 bags, estimating the sample mean leaves ___ degrees of freedom. If the scaled variance statistic exceeds ___, the batch spread is unusually wide against the target.", "blanks":["9","qchisq(0.95, df = 9)"], "bank":["9","10","qchisq(0.95, df = 9)","qchisq(0.95, df = 10)","var()"], "ok":"Exactly right. Estimating the mean spends 1 degree of freedom (leaving 9), so you compare the statistic against qchisq(0.95, df = 9).", "no":"Remember to subtract 1 from the 10 bags for the estimated mean, then pass that same df into qchisq()."}
::hint Subtract 1 from the sample size n = 10 because you estimate the mean from the same bags.
::hint Match the df inside qchisq(0.95, df = ...) to the degrees of freedom in the first blank.

=== step === concept
## Comparing Two Lines Without a Spec Sheet

::prose-only introducing the ratio idea before plotting the F curve

Checking one line with `qchisq()` works only when you have a known target variance. Next week, the roaster adds a second machine, **Line B**, with no spec sheet yet. Now you only want to know whether Line A is genuinely noisier than Line B.

Instead of dividing by a target spread, divide the two sample variances directly: `s1^2 / s2^2`, where `s1^2` and `s2^2` are the two sample variances (`var()` of Line A and Line B) and `n1` and `n2` are their bag counts. Each line has its own degrees of freedom: `df1 = n1 - 1` on top and `df2 = n2 - 1` on the bottom.

Recall how variance links to chi-squared: `df * s^2 / true_var = chi`. Solving for `s^2` gives `s^2 = true_var * chi / df`. Writing `chi1` and `chi2` for each line's chi-squared value, if both lines share the same true variance (say `4`), then `(4 * chi1/df1) / (4 * chi2/df2)` cancels the `4`s. Any shared unknown variance drops right out, and the ratio follows the **F distribution**.

Think of the ratio's scale: if Line A and Line B truly have the same spread, `s1^2 / s2^2` hovers near `1`. Variances are never negative, and the F curve leans right because half the spread gives `0.5`, while double gives `2` and triple gives `3`: ratios below `1` squeeze into `0` to `1` while larger ratios stretch right.

=== step === quiz
## Guess the F Cutoff Before Computing It

Suppose Line A and Line B actually have the exact same true spread. You weigh `10` bags from Line A (`df1 = 9`) and `13` bags from Line B (`df2 = 12`), then compute `var(Line A) / var(Line B)`.

Slide to your best estimate of the 95% cutoff where only the top 5% of lucky ratios land.

::slider-guess {"gate":true, "min":0.5, "max":6.0, "step":0.1, "start":1.5, "answer":2.8, "tol":0.6, "label":"Roughly how large must var(Line A) / var(Line B) be to pass the 95% cutoff with 10 and 13 bags?", "unit":"x", "ok":"Good eye. With df1 = 9 and df2 = 12, the exact 95% cutoff is 2.80. Small samples wiggle easily, so Line A needs nearly triple Line B variance to stand out.", "no":"Equal lines center near 1, yet small samples often hit 1.5 or 1.8 by luck alone. Slide higher toward 3."}
::hint Two identical lines hover near 1, so the top 5% cutoff has to sit well above 1 to absorb small-sample luck.
::hint With only 10 and 13 bags, a ratio around 1.8 still happens fairly often by chance. Try a value close to 3.

=== step === concept
## Judging Two Lines with qf()

R returns the exact 95% cutoff for a ratio of two variance estimates with `qf(0.95, df1, df2)`. Put the line you suspect is wider (Line A, `n1 = 10`, `df1 = 9`) in the numerator and the calmer baseline (Line B, `n2 = 13`, `df2 = 12`) in the denominator.

<img src="www/lesson-diagrams/Chi-Squared-and-F-Distributions/f-ratio-cutoff.svg" alt="F distribution with df1 equals 9 and df2 equals 12 showing Batch 1 over Line B at 1.82 inside the typical range and Batch 2 over Line B at 3.73 inside the upper 5 percent tail past the 2.80 cutoff" class="lesson-diagram">

Reusing the same Batch 1 and Batch 2 samples from Line A against 13 steady bags from Line B (`var = 2.50`) gives a crisp verdict without any spec sheet.

```r
# Compare Batch 1 and Batch 2 (df1 = 9) against Line B (df2 = 12)
batch_1 <- c(249, 253, 250, 247, 251, 252, 248, 250, 247, 252)
batch_2 <- c(246, 252, 251, 246, 254, 249, 252, 247, 254, 249)
line_b <- c(251, 249, 250, 248, 252, 250, 249, 253, 248, 250, 251, 248, 251)

round(c(var_1 = var(batch_1), var_2 = var(batch_2), var_line_b = var(line_b)), 2)
round(c(
  ratio_1 = var(batch_1) / var(line_b),
  ratio_2 = var(batch_2) / var(line_b),
  cutoff = qf(0.95, df1 = 9, df2 = 12)
), 2)
#>      var_1      var_2 var_line_b 
#>       4.54       9.33       2.50 
#> ratio_1 ratio_2  cutoff 
#>    1.82    3.73    2.80
```

Batch 1 over Line B (`1.82`) stays below `2.80`, so nearly double the variance could still be small-sample luck. Batch 2 over Line B (`3.73`) pushes past `2.80`, pointing to a genuinely noisier line.

=== step === quiz
## Match Each Piece to Its Job

Match each description or R call to its matching concept.

::match {"gate":true, "prompt":"Match each description or R call to its matching concept.", "pairs":[["Sum of df squared z-scores","Chi-squared distribution"],["Ratio of two sample variances","F distribution"],["qchisq(0.95, df = 9)","Upper cutoff for one line vs target spread"],["qf(0.95, df1 = 9, df2 = 12)","Upper cutoff for Line A vs Line B spread"]], "ok":"Clean match across the board. Sums of squares build chi-squared; ratios of two variance estimates build F.", "no":"Keep the two jobs separate: chi-squared checks one line against a known target, while F divides two sample variances."}
::hint One function takes a single df; the other takes df1 for the numerator and df2 for the denominator.
::hint A variance ratio compares two groups, while summing squared z-scores measures one group against a fixed scale.

=== step === concept
## Three Guardrails: Order, Sample Size, and Shape

::prose-only comparing three numeric F cutoffs directly in R

Three quick habits keep these cutoffs honest in real work. First, **order matters**: `df1` always belongs to the top variance and `df2` to the bottom variance, so swapping them changes the cutoff. Second, **larger samples shrink the cutoff toward 1**, because big samples leave less room for lucky spikes.

```r
# Check how df order and larger sample sizes shift the 95% F cutoff
round(c(
  df_9_12 = qf(0.95, df1 = 9, df2 = 12),
  df_12_9 = qf(0.95, df1 = 12, df2 = 9),
  df_49_49 = qf(0.95, df1 = 49, df2 = 49)
), 2)
#>  df_9_12  df_12_9 df_49_49 
#>     2.80     3.07     1.61
```

Swapping `df1 = 9` and `df2 = 12` to `df1 = 12` and `df2 = 9` raises the cutoff from `2.80` to `3.07`, so numerator and denominator order matters. With 50 bags per line (`df1 = 49`, `df2 = 49`), a ratio of just `1.61` clears the bar instead of `2.80`. Third, both `qchisq()` and `qf()` assume the underlying bag weights follow a roughly bell-shaped (normal) pattern, so inspect your measurements before trusting a sharp cutoff.

=== step === quiz
## Check What Holds for Both Curves

Select every statement that is true about the chi-squared and F curves and their 95% cutoffs.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Both curves stay at or above zero, and larger samples pull the 95% F cutoff closer to 1. Swapping df1 and df2 changes the cutoff, and a ratio near 1 means similar spread.", "no":"Check each claim against the two curves: can squared values turn negative, does swapping df1 and df2 leave qf() unchanged, and what happens to luck as samples grow?"}
- Neither the chi-squared curve nor the F curve can go below zero.
- Swapping df1 and df2 in qf(0.95, df1, df2) always gives the same cutoff.
- With larger samples, the 95% F cutoff moves closer to 1.
- An F ratio near 1 means one packing line is dramatically noisier than the other.
::hint Remember how variances are computed: squaring prevents negative values.
::hint Recall the output comparing df_9_12 (2.80), df_12_9 (3.07), and df_49_49 (1.61).

=== step === tryit
## Your Turn: Compare Line C Against Line D

Two new samples arrive from the roastery: **Line C** has 8 bags (suspected to be noisier) and **Line D** has 11 bags (steady baseline).

Compute the ratio of Line C's sample variance to Line D's sample variance using `var()`, find the 95% F cutoff with `qf()` using `n - 1` degrees of freedom for each line, and compare the two values to see if Line C is genuinely noisier.

```r
# Line C (8 bags, df1 = 7) and Line D (11 bags, df2 = 10)
line_c <- c(247, 254, 246, 252, 254, 248, 253, 247)
line_d <- c(250, 248, 251, 249, 252, 250, 249, 253, 248, 251, 249)

# Compute the variance ratio, the 95% F cutoff, and compare them

```

::check {"regex":"^(?=(?:[\\s\\S]*(?:^|[^A-Za-z0-9._])var\\s*[(]\\s*line_c\\s*[)]\\s*\\/\\s*var\\s*[(]\\s*line_d\\s*[)]|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*([A-Za-z.][A-Za-z0-9._]*)[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*var\\s*[(]\\s*line_c\\s*[)])(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*(?!\\1(?![A-Za-z0-9._]))([A-Za-z.][A-Za-z0-9._]*)[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*var\\s*[(]\\s*line_d\\s*[)])[\\s\\S]*(?:^|[^A-Za-z0-9._])\\1\\s*\\/\\s*\\2(?![A-Za-z0-9._])|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*([A-Za-z.][A-Za-z0-9._]*)[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*var\\s*[(]\\s*line_c\\s*[)])[\\s\\S]*(?:^|[^A-Za-z0-9._])\\3\\s*\\/\\s*var\\s*[(]\\s*line_d\\s*[)]|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*([A-Za-z.][A-Za-z0-9._]*)[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*var\\s*[(]\\s*line_d\\s*[)])[\\s\\S]*(?:^|[^A-Za-z0-9._])var\\s*[(]\\s*line_c\\s*[)]\\s*\\/\\s*\\4(?![A-Za-z0-9._])))(?=(?:[\\s\\S]*(?:^|[^A-Za-z0-9._])qf\\s*[(]\\s*(?:(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*(?:df1\\s*=\\s*)?(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:df2\\s*=\\s*)?(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])|(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])|df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])|df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.])|df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])|df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.]))\\s*[)]|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*df1[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.]))[\\s\\S]*(?:^|[^A-Za-z0-9._])qf\\s*[(]\\s*(?:(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*(?:df1\\s*=\\s*)?df1(?![A-Za-z0-9._])\\s*,\\s*(?:df2\\s*=\\s*)?(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])|(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])|df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])|df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.])|df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])|df2\\s*=\\s*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.]))\\s*[)]|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*df2[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.]))[\\s\\S]*(?:^|[^A-Za-z0-9._])qf\\s*[(]\\s*(?:(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*(?:df1\\s*=\\s*)?(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:df2\\s*=\\s*)?df2(?![A-Za-z0-9._])|(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])|df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])|df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.])|df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])|df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*df1\\s*=\\s*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.]))\\s*[)]|(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*df1[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*(?:7|8\\s*-\\s*1|length\\s*[(]\\s*line_c\\s*[)]\\s*-\\s*1)(?![0-9.]))(?=[\\s\\S]*(?:^|[;\\n])[ \\t]*df2[ \\t]*(?:\\x3c-|=(?!=))[ \\t]*(?:10|11\\s*-\\s*1|length\\s*[(]\\s*line_d\\s*[)]\\s*-\\s*1)(?![0-9.]))[\\s\\S]*(?:^|[^A-Za-z0-9._])qf\\s*[(]\\s*(?:(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*(?:df1\\s*=\\s*)?df1(?![A-Za-z0-9._])\\s*,\\s*(?:df2\\s*=\\s*)?df2(?![A-Za-z0-9._])|(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])|df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])|df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.])|df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*(?:p\\s*=\\s*)?0?\\.95(?![0-9.])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])|df2\\s*=\\s*df2(?![A-Za-z0-9._])\\s*,\\s*df1\\s*=\\s*df1(?![A-Za-z0-9._])\\s*,\\s*p\\s*=\\s*0?\\.95(?![0-9.]))\\s*[)]))[\\s\\S]*$", "gate":true, "ok":"Nice work. Line C has a variance ratio of 4.55 against a 95% cutoff of 3.14 (4.55 is above 3.14), so Line C is genuinely more erratic than Line D.", "no":"Put Line C on top in var(line_c) / var(line_d), and call qf(0.95, df1 = 7, df2 = 10) using n - 1 for each line."}
::hint Line C goes in the numerator (var(line_c) / var(line_d)), so its degrees of freedom (8 - 1 = 7) go into df1.
::hint Call qf(0.95, df1 = 7, df2 = 10) and check whether the observed ratio exceeds that cutoff.
::solution
```r
# Line C (8 bags, df1 = 7) and Line D (11 bags, df2 = 10)
line_c <- c(247, 254, 246, 252, 254, 248, 253, 247)
line_d <- c(250, 248, 251, 249, 252, 250, 249, 253, 248, 251, 249)

f_obs <- var(line_c) / var(line_d)
f_cut <- qf(0.95, df1 = 7, df2 = 10)
round(c(f_obs = f_obs, f_cut = f_cut), 2)
f_obs > f_cut
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Chi-Squared Distribution (`qchisq`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Chisquare.html)
- [R Documentation: The F Distribution (`qf`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Fdist.html)
- [NIST/SEMATECH e-Handbook: Chi-Square Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3666.htm)
- [NIST/SEMATECH e-Handbook: F Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3665.htm)

=== step === complete
## You Can Now Judge Spread with Confidence

You now know how the chi-squared distribution tracks sums of squared `z`-scores and how to compare one sample's scaled variance against `qchisq(0.95, df)` when a target spread is known. You can also divide two sample variances with `var()` and compare the ratio against `qf(0.95, df1, df2)` to spot when one group is genuinely more variable than another, keeping `df1` on top and checking sample size.
