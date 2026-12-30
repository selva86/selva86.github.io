---
title: "Confidence Intervals and P-Values Lesson 6: Reporting Estimates and Uncertainty"
catalog_blurb: "Turn estimates, intervals, and effect sizes into honest decisions."
description: "Separate statistical significance from practical importance with estimates, 95% confidence intervals, Cohen's d, exact p-values, and honest plain-language reports in base R."
keywords: "confidence interval, p-value, statistical significance, practical importance, effect size, Cohen's d, reporting uncertainty, inconclusive, minimum practical threshold, base R"
post_type: "LESSON"
curriculum_id: "4.30.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "6"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_next: ""
course_prev: "Standard-Errors-You-Can-Trust.html"
target_minutes: "12"
---

=== step === cover
## Reporting Estimates and Uncertainty

<img src="www/lesson-scenes/Reporting-Uncertainty-Without-Overclaiming.webp" alt="A sealed kraft cardboard parcel resting on a bench bar where a tiny green progress sliver stops far short of a tall amber goal marker" class="lesson-scene-img">

A fulfillment warehouse tests a redesigned packing bench against its old layout before paying to rebuild every station. Operations sets one clear rule up front: a new bench must save at least **5 seconds per parcel** to justify the cost.

The test report arrives with one celebratory line: the new bench cut packing time significantly (p = 0.007). Management approves the rebuild, yet packers barely notice any speedup. Opening the data reveals an average saving of **1.4 seconds per parcel**, with a 95% confidence interval from **0.4 to 2.4 seconds**.

How can a statistically significant speedup still be a bad decision, and what belongs in an honest report?

=== step === concept
## Two Questions, Not One

Look at two bench redesigns side by side against the warehouse target of **5 seconds saved per parcel**:

| Bench redesign | Parcels per bench | Saved (old minus new) | 95% CI | p-value |
|---|---:|---:|---:|---:|
| Bench A: Label printer (the opening test) | 500 | 1.39 s | 0.39 to 2.40 s | 0.007 |
| Bench B: Conveyor + cutter | 120 | 8.37 s | 6.31 to 10.43 s | `< 0.001` |

Both tests reject zero, yet they call for opposite decisions. That happens because a test answers two separate questions:

- **Statistical significance** asks how unlikely a difference this large would be if the true difference were zero (measured by the p-value).
- **Practical importance** asks whether the estimated saving and its 95% confidence interval are large enough to clear a **minimum practical threshold** (here, 5 seconds per parcel), chosen *before* looking at the data.

With 500 parcels per bench, random noise shrinks enough that even a tiny 1.39-second saving stands clearly apart from zero.

=== step === quiz
## Quick Check: Zero Versus the Target

A coffee shop tests a new barcode scanner and finds it saves 0.8 seconds per order (95% CI: 0.2 to 1.4 s, p = 0.01). Management will only buy the scanner if it saves at least **3 seconds per order**. Which summary is honest?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Rejecting zero says the speedup looks real, while comparing the 95% CI against 3 seconds tells management not to buy it.", "no":"Separate zero from the 3-second target: p = 0.01 only checks the result against zero, not against 3 seconds."}
- The scanner passed the p below 0.05 test, so it clears the 3-second goal.
- The speedup looks real compared with zero, yet even its upper bound falls short of 3 seconds.
- Because p = 0.01, the true saving is probably at least 3 seconds per order.
::hint Compare both ends of the interval (0.2 and 1.4 seconds) with the 3-second rule.

=== step === concept
## The Five-Part Reporting Bundle

To stop a bare p-value from hiding the size or uncertainty of a result, report five numbers together. Here is what that looks like for Bench A:

| Report element | Bench A value | What question it answers |
|---|---|---|
| Raw difference (original units) | 1.39 s saved | How big is the effect in real-world terms? |
| 95% confidence interval | 0.39 to 2.40 s | Which effect sizes remain compatible with the data? |
| Cohen's d | 0.17 | How big is the shift relative to typical parcel variation? |
| Exact p-value | 0.007 | How surprising is this result if the true difference were zero? |
| Group sample sizes | n = 500 and n = 500 | Was this a tiny pilot or a large run? |

Always lead with **original units** (seconds per parcel) so operations can weigh costs directly. Report the exact p-value instead of vague significance stars (like `*`) or `p < 0.05`, and reserve `p < 0.001` for values smaller than 0.001.

=== step === concept
## Simulating Bench A and Running t.test()

Let's rebuild Bench A's 500 parcels per group in base R and read the full `t.test()` output before pulling individual numbers out.

Three small helpers set up the test:

- `set.seed(2)` fixes the random generator so you get the exact same simulated times every run.
- `rnorm(n, mean, sd)` draws `n` normal random values around `mean` with spread `sd`. Here both benches use `n = 500` and SD `8.0` s, with `42.0` s old mean (`old_a`) and `40.6` s new mean (`new_a`), rounded to one decimal with `round()`.
- `var.equal = TRUE` tells `t.test()` to pool the two group variances into one shared standard deviation, matching the pooled spread used for Cohen's d.

```r
# Simulate Bench A (500 parcels per bench) and run t.test()
set.seed(2)
old_a <- round(rnorm(500, 42.0, 8.0), 1)
new_a <- round(rnorm(500, 40.6, 8.0), 1)
tt_a <- t.test(old_a, new_a, var.equal = TRUE)
tt_a
#> 
#> 	Two Sample t-test
#> 
#> data:  old_a and new_a
#> t = 2.7145, df = 998, p-value = 0.006753
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  0.3864723 2.4031277
#> sample estimates:
#> mean of x mean of y 
#>   42.4924   41.0976 
```

Reading from top to bottom: the test compares `mean of x` (`42.4924` s) against `mean of y` (`41.0976` s), a saving of `1.39` s. It returns `t = 2.7145`, `df = 998`, `p-value = 0.006753`, and a 95% confidence interval from `0.39` to `2.40` s (`0.3864723` to `2.4031277`).

=== step === concept
## Pulling the Bundle Parts with $

Storing the result in `tt_a` lets you pull each named field with `$` so you can build a clean one-row summary:

- `tt_a$estimate` holds the two group means, `tt_a$conf.int` holds the 95% CI ends, `tt_a$statistic` holds the t-statistic, `tt_a$parameter` holds the degrees of freedom, and `tt_a$p.value` holds the exact p-value.
- `unname()` strips text labels like `"mean of x"` so R prints clean numbers, and `length()` counts items in a vector.

```r
# Pull Bench A's raw difference, 95% CI, t-statistic, p-value, and group sizes
set.seed(2)
old_a <- round(rnorm(500, 42.0, 8.0), 1)
new_a <- round(rnorm(500, 40.6, 8.0), 1)
tt_a <- t.test(old_a, new_a, var.equal = TRUE)
diff_a <- unname(tt_a$estimate[1] - tt_a$estimate[2])
ci_a <- tt_a$conf.int
c(diff = round(diff_a, 2), ci_lo = round(ci_a[1], 2), ci_hi = round(ci_a[2], 2),
  t_stat = round(unname(tt_a$statistic), 2), df = unname(tt_a$parameter),
  p = round(tt_a$p.value, 4), n_old = length(old_a), n_new = length(new_a))
#>     diff    ci_lo    ci_hi   t_stat       df        p    n_old    n_new 
#>   1.3900   0.3900   2.4000   2.7100 998.0000   0.0068 500.0000 500.0000 
```

Subtracting `new_a` from `old_a` makes positive numbers mean seconds saved; `1.3900` prints four trailing decimals because `p` is rounded to 4 decimals in the same numeric vector.

Reports often tuck `t(998) = 2.71` (`t(df) = t_stat`) right beside the exact `p`-value so readers can check the test statistic and degrees of freedom together. Rounded for the opening story, those are `1.4` s, `0.4` to `2.4` s, and `p = 0.007`.

=== step === quiz
## Quick Check: Reading the t.test() Bundle

You saved `tt_a <- t.test(old_a, new_a, var.equal = TRUE)` and want to extract the two-endpoint 95% confidence interval (`0.39` to `2.40` s). Which `$` field stores it?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. tt_a$conf.int holds the two 95% CI endpoints, while tt_a$parameter holds 998 (the df inside t(998) = 2.71) and tt_a$p.value holds the exact p-value.", "no":"Match each field name to its role: $parameter is df, $p.value is the exact p-value, and $conf.int holds the two confidence interval bounds."}
- `tt_a$parameter`
- `tt_a$conf.int`
- `tt_a$p.value`
::hint One field name refers to the confidence interval and returns two bounds instead of one number.
::hint `tt_a$parameter` returns `998`, the degrees of freedom inside `t(998) = 2.71`.

=== step === concept
## Adding Cohen's d in Base R

Bench A's raw saving is `1.39` seconds, but is that small or large compared with how much packing times normally bounce around? That is what **Cohen's d** answers: the mean difference divided by the **pooled standard deviation** (`sp`).

<img src="www/lesson-diagrams/Reporting-Uncertainty-Without-Overclaiming/cohens-d-signal-vs-spread.webp" alt="Two wide stacked kraft boxes with slightly offset charcoal center tape stripes joined by a tiny green block beneath a wide amber arrow" data-caption="A tiny shift between bench averages (green) is dwarfed by wide parcel-to-parcel variation (amber), leaving a small Cohen's d." class="lesson-intuition-img">

For Bench A, the old bench has `sd = 8.26` s, the new bench has `sd = 7.99` s, and both have `n = 500`. Their pooled spread is `sp = 8.12` s, so `1.39 / 8.12` equals `0.17`: less than one-fifth of one standard deviation.

To compute `sp_a`, the code below takes a sample-size-weighted average of the two group variances using `var()` (standard deviation squared) before taking the square root with `sqrt()`:

```r
# Compute Bench A's pooled SD and Cohen's d in base R
set.seed(2)
old_a <- round(rnorm(500, 42.0, 8.0), 1)
new_a <- round(rnorm(500, 40.6, 8.0), 1)
n1 <- length(old_a)
n2 <- length(new_a)
sp_a <- sqrt(((n1 - 1) * var(old_a) + (n2 - 1) * var(new_a)) / (n1 + n2 - 2))
diff_a <- mean(old_a) - mean(new_a)
d_a <- diff_a / sp_a
round(c(sd_old = sd(old_a), sd_new = sd(new_a), sp = sp_a, diff = diff_a, d = d_a), 2)
#> sd_old sd_new     sp   diff      d 
#>   8.26   7.99   8.12   1.39   0.17 
```

Normal parcel-to-parcel variation (`8.12` s) dwarfs the `1.39` s saving, leaving a tiny standardized effect (`d = 0.17`).

=== step === quiz
## Predict: Seconds Versus Minutes

Suppose the analyst converts every Bench A packing time from seconds to minutes by dividing by 60. Predict what happens to Cohen's d and the p-value.

::predict {"correct":2, "gate":true, "code":"d_min <- (diff_a / 60) / (sp_a / 60)", "ok":"Right. Both the numerator and denominator shrink by 60, so the factor cancels out: d stays 0.17 and p stays 0.0068, while the raw saving becomes 0.023 minutes.", "no":"Watch how the factor of 60 appears in both the difference and the spread (and cancels inside both t and d)."}
- Both d and p shrink by a factor of 60.
- Both d and p stay identical, while the raw difference shrinks to 0.023 minutes.
- p stays identical, while d grows 60 times larger.
::hint Divide top and bottom of a fraction by the same number: does the ratio change?

=== step === concept
## Running the Full Bundle on Bench B

To reuse the same five-part calculation across every bench without rewriting formulas, we can wrap it in a short base R function using `function(old, new)`.

```r
# Define a reusable bundle helper and run it on Bench B (conveyor + cutter)
set.seed(2)
old_b <- round(rnorm(120, 42.0, 7.5), 1)
new_b <- round(rnorm(120, 33.8, 7.5), 1)
report_bundle <- function(old, new) {
  tt <- t.test(old, new, var.equal = TRUE)
  n1 <- length(old)
  n2 <- length(new)
  sp <- sqrt(((n1 - 1) * var(old) + (n2 - 1) * var(new)) / (n1 + n2 - 2))
  diff_val <- unname(tt$estimate[1] - tt$estimate[2])
  round(c(diff = diff_val, ci_lo = tt$conf.int[1], ci_hi = tt$conf.int[2],
          t_stat = unname(tt$statistic), df = unname(tt$parameter),
          p = tt$p.value, d = diff_val / sp, n1 = n1, n2 = n2), 3)
}
report_bundle(old_b, new_b)
#>    diff   ci_lo   ci_hi  t_stat      df       p       d      n1      n2 
#>   8.372   6.312  10.431   8.007 238.000   0.000   1.034 120.000 120.000 
```

Bench B saved `8.37` s per parcel (95% CI: `6.31` to `10.43` s), `t(238) = 8.01`, `d = 1.03`, with `120` parcels per bench. Notice `p` prints `0.000` only because `round(..., 3)` clipped a tiny positive number; always write `p < 0.001`, never `p = 0.000`. Even the lowest plausible value (`6.31` s) clears our `5`-second target.

=== step === concept
## Four Regimes Against a Practical Threshold

So far both benches rejected zero; adding two non-significant tests completes all four possible patterns. Adding Bench C (a small foot-pedal pilot) and Bench D (a large colored-tape test) reveals all four reporting regimes on one scale:

<img src="www/lesson-diagrams/Reporting-Uncertainty-Without-Overclaiming/four-regimes.svg" alt="Horizontal forest plot of four warehouse packing-bench 95 percent confidence intervals against zero and a plus 5 second target line" class="lesson-diagram">

Read every 95% CI against **0** (no change) and the **-5 to +5 s** negligible zone (within 5 seconds faster or slower, too small to matter either way):

- **Practically important (Bench B):** the whole CI sits above `+5` s (`6.31` to `10.43` s; average `8.37` s saved). Approve the rebuild.
- **Statistically significant, yet trivial (Bench A):** the whole CI sits above `0` yet below `+5` s (`0.39` to `2.40` s; average `1.39` s saved). Real effect, not worth the rebuild cost.
- **Inconclusive (Bench C):** average `3.65` s saved, yet the CI crosses `0` and stretches past `+5` s (`-2.58` to `9.88` s). Too uncertain to approve or reject; gather more parcels.
- **Practically negligible (Bench D):** average `0.61` s saved, and the whole CI sits tightly inside `-5` to `+5` s (`-0.41` to `1.63` s). Even the optimistic end fails the `5`-second target; skip it.

What if an interval clears `0` but straddles `+5` s (say `3.2` to `7.8` s)? Report it honestly as a real speedup whose practical payoff is still undecided.

=== step === widget
## What a Bar Chart of Averages Hides

Compare the four benches below as simple mean seconds saved. Toggle between `bar` and `point`: it swaps filled bars for dots at the same four averages, and neither view shows the confidence intervals.

Notice how Bench C (`3.65` s) looks more than twice as promising as Bench A (`1.39` s), yet only the intervals on the previous slide reveal Bench C still spans `-2.58` to `9.88` s.

::widget chart-plotter {"data": [{"x": "Bench B", "y": 8.37}, {"x": "Bench C", "y": 3.65}, {"x": "Bench A", "y": 1.39}, {"x": "Bench D", "y": 0.61}], "geoms": ["bar", "point"], "x": "bench", "y": "saved", "code": {"bar": "ggplot(df, aes(factor(bench, levels = c(\"Bench B\", \"Bench C\", \"Bench A\", \"Bench D\")), saved)) + geom_col(fill = \"#1f7a55\") + labs(x = \"Bench redesign\", y = \"Mean seconds saved\")", "point": "ggplot(df, aes(factor(bench, levels = c(\"Bench B\", \"Bench C\", \"Bench A\", \"Bench D\")), saved)) + geom_point(size = 4, color = \"#1f7a55\") + labs(x = \"Bench redesign\", y = \"Mean seconds saved\")"}}

=== step === quiz
## Match Each Interval to Its Regime

With a minimum practical threshold of **5 seconds saved per parcel**, match each 95% CI to the honest classification.

::match {"gate":true, "prompt":"Match each test result to its decision regime (threshold = 5 s saved).", "pairs":[["CI [5.4, 8.2], p below 0.001","Practically important"],["CI [0.4, 1.8], p = 0.002","Significant yet trivial"],["CI [-1.8, 7.6], p = 0.22","Inconclusive"],["CI [-0.7, 1.3], p = 0.55","Practically negligible"]], "ok":"Spot on. Checking both ends against 0 and against -5 to +5 separates all four cases cleanly.", "no":"First check whether 0 sits inside the interval; then check whether the entire interval sits above +5, wholly inside -5 to +5, or stretches across +5."}
::hint Two intervals avoid zero and two include zero. Split each pair by checking whether either end passes 5 seconds.

=== step === concept
## Same p = 0.240, Opposite Conclusions

The most expensive non-significant mistake is treating every large p-value as proof that an idea does nothing. Compare Bench C and Bench D directly:

<img src="www/lesson-diagrams/Reporting-Uncertainty-Without-Overclaiming/same-p-opposite-cis.svg" alt="Two benches both showing p equals 0.240 where Bench C has a wide inconclusive interval from minus 2.58 to 9.88 seconds and Bench D has a narrow negligible interval from minus 0.41 to 1.63 seconds" class="lesson-diagram">

Both benches return **p = 0.240** because neither rules out zero. Yet **Bench C** (`n = 15` each) is still compatible with nearly a `10`-second speedup, while **Bench D** (`n = 300` each) rules out anything past `1.63` seconds.

Absence of significance is not proof of zero. Only the **width and position** of the interval relative to the threshold separate "we barely tested this" from "we ruled out every gain worth paying for."

=== step === concept
## Verifying Bench C and Bench D in R

Let's run our same bundle helper on Bench C (`set.seed(114)`, `15` parcels per bench) and Bench D (`set.seed(233)`, `300` parcels per bench). We stack the two result rows one above the other with `rbind()` so their columns line up.

```r
# Compare Bench C (small pilot) and Bench D (large test) with identical p-values
report_bundle <- function(old, new) {
  tt <- t.test(old, new, var.equal = TRUE)
  sp <- sqrt(((length(old) - 1) * var(old) + (length(new) - 1) * var(new)) / unname(tt$parameter))
  diff_val <- unname(tt$estimate[1] - tt$estimate[2])
  round(c(diff = diff_val, ci_lo = tt$conf.int[1], ci_hi = tt$conf.int[2], t_stat = unname(tt$statistic),
          df = unname(tt$parameter), p = tt$p.value, d = diff_val / sp, n1 = length(old), n2 = length(new)), 3)
}
set.seed(114)
old_c <- round(rnorm(15, 42.0, 7.5), 1)
new_c <- round(rnorm(15, 38.8, 7.5), 1)
set.seed(233)
old_d <- round(rnorm(300, 42.0, 6.5), 1)
new_d <- round(rnorm(300, 41.4, 6.5), 1)
rbind(bench_c = report_bundle(old_c, new_c), bench_d = report_bundle(old_d, new_d))
#>          diff  ci_lo ci_hi t_stat  df    p     d  n1  n2
#> bench_c 3.653 -2.577 9.884  1.201  28 0.24 0.439  15  15
#> bench_d 0.612 -0.409 1.633  1.176 598 0.24 0.096 300 300
```

Both print `p = 0.24` (rounded to three decimals, `0.240`). Bench C's `t = 1.20` and Bench D's `t = 1.18` are almost identical, yet Bench C's interval (`9.88 - (-2.58) = 12.46` s wide) is roughly **six times wider** than Bench D's (`1.63 - (-0.41) = 2.04` s wide).

=== step === quiz
## Estimate the Width After Four Times More Parcels

Bench C ran `n = 15` parcels per bench and produced a 95% CI width of `12.5` seconds. Holding variation fixed, roughly how wide (in seconds) would that CI be if the warehouse ran `n = 60` parcels per bench?

::slider-guess {"gate":true, "min":2, "max":14, "step":0.2, "start":10, "answer":6.0, "tol":0.8, "label":"Predicted 95% CI width at n = 60 per bench", "unit":" s", "ok":"Nice intuition. Four times more data cuts standard error in half, and a slightly smaller t critical value trims the width from 12.5 s down to about 6.0 s.", "no":"Remember standard error scales with 1 divided by the square root of n. Quadrupling n cuts the width roughly in half."}
::hint The square root of 4 is 2, so divide 12.5 seconds roughly in half.

=== step === concept
## What "95% Confident" Actually Means

Even once you report the full interval beside your threshold, one wording trap remains: what '95% confident' actually promises.

<img src="www/lesson-diagrams/Reporting-Uncertainty-Without-Overclaiming/repeated-ci-coverage.webp" alt="A kraft parcel balanced atop a vertical charcoal line crossing nine green horizontal bars while one amber bar misses completely to the right" data-caption="Repeated runs produce intervals where most (green) catch the fixed true saving (line) and a small share (amber) miss it." class="lesson-intuition-img">

Picture repeating the Bench B test 100 times with fresh batches of 120 parcels per bench, building a new 95% CI each time. Roughly **95 of those 100 intervals** would capture the true long-run saving, and roughly **5 would miss**.

Once a single interval is printed (`6.31` to `10.43` s), the true saving is a fixed number: either it sits inside that interval or it does not. The 95% describes the **long-run reliability of the procedure**, not a probability attached to one finished interval.

| Misleading phrasing | Honest phrasing |
|---|---|
| "There is a 95% chance the true saving lies between 6.31 and 10.43 seconds." | "Our best estimate is 8.37 s saved (95% CI: 6.31 to 10.43 s), meaning values in this range stay compatible with the data under this model." |

If you want a direct probability statement about a parameter's value, that belongs to a different statistical framework covered later in the curriculum, not to a confidence interval.

=== step === quiz
## Spot the Misleading Write-Ups

Remember the warehouse's 5-second target and Bench A's 1.39 s saving (95% CI: 0.39 to 2.40 s). Which of these write-ups overclaim or misstate what the warehouse data show? Select **all** that apply.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"You caught all three classic traps. Bench D is the only write-up that pairs the estimate, CI, Cohen's d, exact p-value, sample size, and threshold honestly.", "no":"Check each option for three traps: a bare p-value hiding tiny size, a probability claim attached to one fixed CI, or a wide pilot treated as proof of zero."}
- Bench A significantly improved packing speed (p = 0.007), so it is worth rebuilding every station.
- There is a 95% probability that Bench A's true saving sits between 0.39 and 2.40 seconds.
- Because p = 0.24 on our pilot (n = 15 per bench), the foot-pedal bench (Bench C) has no effect.
- Bench D saved 0.61 s (95% CI: -0.41 to 1.63 s, d = 0.10, p = 0.240, n = 300 per bench), ruling out our 5-second target.
::hint Three of the four sentences commit a reporting error; only Bench D gives the complete honest picture.

=== step === concept
## Rewriting All Three Bad Reports

Here is how to turn each misleading sentence into an honest, decision-ready report using the five-part bundle and the `5`-second target:

| Trap | Bad write-up | Honest rewrite |
|---|---|---|
| Bare p hiding tiny effect | "Significantly faster (p = 0.007)." | "Bench A saved 1.39 s (95% CI: 0.39 to 2.40 s, d = 0.17, t(998) = 2.71, p = 0.007, n = 500 per bench). Real vs. zero, yet well below our 5-second target: do not rebuild." |
| CI probability fallacy | "95% chance the true saving is 6.31 to 10.43 s." | "Bench B saved 8.37 s (95% CI: 6.31 to 10.43 s, d = 1.03, t(238) = 8.01, `p < 0.001`, n = 120 per bench). Every compatible value exceeds 5 s; the interval method covers the true saving in 95% of repeated runs." |
| Non-significant equals zero | "p = 0.24 proves no effect." | "Bench C saved 3.65 s (95% CI: -2.58 to 9.88 s, d = 0.44, t(28) = 1.20, p = 0.240, n = 15 per bench). Inconclusive: the interval still spans savings up to nearly 10 s. Collect more parcels." |

Separating statistical significance from practical importance stops wasted rebuilds on Bench A, while separating 'not significant' from 'practically negligible' rules out Bench D without prematurely killing Bench C.

=== step === quiz
## Complete the Honest Decision Rule

Fill in the two blanks so the classification matches the 5-second minimum practical threshold.

::fill-blank {"gate":true, "prompt":"When a 95% confidence interval crosses zero and reaches past your 5-second target, call the result ___. When it crosses zero and sits wholly between -5 and +5 seconds, call it ___.", "blanks":["inconclusive","practically negligible"], "bank":["inconclusive","practically negligible","statistically significant","proven zero"], "ok":"Exactly right. Crossing zero with meaningful values still inside is inconclusive; fitting wholly inside the negligible band rules out worthwhile gains.", "no":"Think about whether a 5-second saving is still compatible with the data inside each interval."}
::hint If the interval still reaches past 5 seconds, you cannot rule out a useful redesign yet.

=== step === concept
## Meet Bench E: The Overhead Barcode Scanner

One final station upgrade is waiting for your verdict against the same **5-second** minimum practical threshold:

| Test detail | Value |
|---|---|
| Redesign | Overhead barcode scanner (`new_e`) vs. handheld (`old_e`) |
| Sample size | 80 parcels per bench |
| Decision rule | Entire 95% CI above +5 s to approve |

In the next two quick coding steps, you will pull the raw difference and 95% CI from `t.test()`, then add the pooled SD and Cohen's d.

=== step === tryit
## Your Turn: Pull Bench E's Estimate and CI

Evaluate **Bench E** (`old_e` minus `new_e`, `n = 80` parcels per bench) against the 5-second target.

Fill in the two blanks to compute:
- `diff_e`: the average seconds saved (`old_e` minus `new_e`), pulled from `tt$estimate` (use `unname()` so no text label attaches).
- `ci_e`: the 95% confidence interval vector stored inside `tt`.

```r
# Pull the raw difference and 95% CI from Bench E's t.test()
set.seed(7)
old_e <- round(rnorm(80, 42.0, 7.0), 1)
new_e <- round(rnorm(80, 35.5, 7.0), 1)
tt <- t.test(old_e, new_e, var.equal = TRUE)
n1 <- length(old_e)
n2 <- length(new_e)
diff_e <- ____
ci_e <- ____
round(c(diff = diff_e, ci_lo = ci_e[1], ci_hi = ci_e[2], p = tt$p.value, n1 = n1, n2 = n2), 3)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n) *> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *diff_e *(?:<-|=) *(?:(?:(?:base::)?(?:unname|as\\.numeric) *[(] *(?:tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *- *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2}|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *[)] *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2} *[)]|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *1 *\\x5D{1,2} *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *2 *\\x5D{1,2}|mean[(] *old_e *[)] *- *mean[(] *new_e *[)]|mean[(] *old_e *- *new_e *[)]|- *diff[(] *tt\\$estimate *[)]|diff[(] *rev[(] *tt\\$estimate *[)] *[)]) *[)]|[(] *(?:tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *- *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2}|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *[)] *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2} *[)]|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *1 *\\x5D{1,2} *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *2 *\\x5D{1,2}|mean[(] *old_e *[)] *- *mean[(] *new_e *[)]|mean[(] *old_e *- *new_e *[)]|- *diff[(] *tt\\$estimate *[)]|diff[(] *rev[(] *tt\\$estimate *[)] *[)]) *[)]|(?:tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *- *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2}|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *1 *\\x5D{1,2} *[)] *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *\\x5B{1,2} *2 *\\x5D{1,2} *[)]|(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *1 *\\x5D{1,2} *- *(?:base::)?(?:unname|as\\.numeric)[(] *tt\\$estimate *[)] *\\x5B{1,2} *2 *\\x5D{1,2}|mean[(] *old_e *[)] *- *mean[(] *new_e *[)]|mean[(] *old_e *- *new_e *[)]|- *diff[(] *tt\\$estimate *[)]|diff[(] *rev[(] *tt\\$estimate *[)] *[)]))) *(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *ci_e *(?:<-|=) *(?:(?:(?:base::)?(?:unname|as\\.numeric|as\\.vector) *[(] *(?:tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D)(?: *\\x5B *(?:1 *: *2|c[(] *1 *, *2 *[)]) *\\x5D)?|c[(] *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *1 *\\x5D{1,2} *, *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *2 *\\x5D{1,2} *[)]) *[)]|[(] *(?:tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D)(?: *\\x5B *(?:1 *: *2|c[(] *1 *, *2 *[)]) *\\x5D)?|c[(] *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *1 *\\x5D{1,2} *, *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *2 *\\x5D{1,2} *[)]) *[)]|(?:tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D)(?: *\\x5B *(?:1 *: *2|c[(] *1 *, *2 *[)]) *\\x5D)?|c[(] *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *1 *\\x5D{1,2} *, *tt(?:\\$conf\\.int|\\x5B\\x5B *[\\x27\"]conf\\.int[\\x27\"] *\\x5D\\x5D) *\\x5B{1,2} *2 *\\x5D{1,2} *[)]))) *(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *(old_e|new_e|tt|diff_e|ci_e|n1|n2) *(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *\\1 *(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *(?:diff_e *(?:<-|=)(?![=])[^\\n#;]*\\btt\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *tt *(?:<-|=)(?![=])|ci_e *(?:<-|=)(?![=])[^\\n#;]*\\btt\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *tt *(?:<-|=)(?![=])|diff_e *(?:<-|=)(?![=])[^\\n#;]*\\bold_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *old_e *(?:<-|=)(?![=])|diff_e *(?:<-|=)(?![=])[^\\n#;]*\\bnew_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *new_e *(?:<-|=)(?![=])))[\\s\\S]*$", "gate": true, "ok": "Cleanly extracted. Bench E saved 7.20 s (95% CI: 5.17 to 9.24 s, p below 0.001, n = 80 per bench). Next, add Cohen's d to complete the bundle.", "no": "Check both blanks: diff_e should be old mean minus new mean using tt$estimate (or mean()), and ci_e should store tt$conf.int. Keep all starter variables unchanged."}
::hint Use `tt$estimate[1]` minus `tt$estimate[2]` wrapped in `unname()` for `diff_e`.
::hint The confidence interval endpoints live in `tt$conf.int`.
::solution
```r
# Pull the raw difference and 95% CI from Bench E's t.test()
set.seed(7)
old_e <- round(rnorm(80, 42.0, 7.0), 1)
new_e <- round(rnorm(80, 35.5, 7.0), 1)
tt <- t.test(old_e, new_e, var.equal = TRUE)
n1 <- length(old_e)
n2 <- length(new_e)
diff_e <- unname(tt$estimate[1] - tt$estimate[2])
ci_e <- tt$conf.int
round(c(diff = diff_e, ci_lo = ci_e[1], ci_hi = ci_e[2], p = tt$p.value, n1 = n1, n2 = n2), 3)
```

=== step === tryit
## Your Turn: Add Cohen's d for Bench E

Now complete the five-part bundle for Bench E by computing the pooled standard deviation `sp_e` and Cohen's d `d_e`.

Fill in the two blanks:
- `sp_e`: the pooled standard deviation from `n1`, `n2`, `var(old_e)`, and `var(new_e)`, using `sqrt()` and keeping the denominator `(n1 + n2 - 2)` in parentheses.
- `d_e`: `diff_e` divided by `sp_e`.

```r
# Compute pooled SD and Cohen's d for Bench E
set.seed(7)
old_e <- round(rnorm(80, 42.0, 7.0), 1)
new_e <- round(rnorm(80, 35.5, 7.0), 1)
tt <- t.test(old_e, new_e, var.equal = TRUE)
n1 <- length(old_e)
n2 <- length(new_e)
diff_e <- unname(tt$estimate[1] - tt$estimate[2])
sp_e <- ____
d_e <- ____
round(c(diff = diff_e, ci_lo = tt$conf.int[1], ci_hi = tt$conf.int[2],
        t_stat = unname(tt$statistic), df = unname(tt$parameter),
        sp = sp_e, d = d_e, p = tt$p.value), 3)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n) *> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *d_e *(?:<-|=) *(?:(?:(?:base::)?(?:unname|as\\.numeric) *[(] *diff_e */ *sp_e *[)]|[(] *diff_e */ *sp_e *[)]|diff_e */ *sp_e)) *(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *sp_e *(?:<-|=) *(?:(?:sqrt[(] *(?:(?:[(] *(?:[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\+ *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2)|[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\+ *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2)|[(] *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *[)] *\\+ *[(] *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *[)]|[(] *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *[)] *\\+ *[(] *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *[)]|(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\* *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\+ *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\* *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)]|(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\* *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\+ *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\* *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)]) *[)] */ *(?:[(] *(?:(?:n1|length[(] *old_e *[)]) *\\+ *(?:n2|length[(] *new_e *[)])|(?:n2|length[(] *new_e *[)]) *\\+ *(?:n1|length[(] *old_e *[)])) *- *2 *[)]|unname[(] *tt\\$parameter *[)]|tt\\$parameter)|[(] *(?:(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\+ *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2)|(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\+ *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2)) *[)] */ *2)) *[)]|[(] *(?:(?:[(] *(?:[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\+ *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2)|[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\+ *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2)|[(] *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *[)] *\\+ *[(] *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *[)]|[(] *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\* *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *[)] *\\+ *[(] *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\* *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *[)]|(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\* *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)] *\\+ *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\* *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)]|(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\* *[(] *(?:n2|length[(] *new_e *[)]) *- *1 *[)] *\\+ *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\* *[(] *(?:n1|length[(] *old_e *[)]) *- *1 *[)]) *[)] */ *(?:[(] *(?:(?:n1|length[(] *old_e *[)]) *\\+ *(?:n2|length[(] *new_e *[)])|(?:n2|length[(] *new_e *[)]) *\\+ *(?:n1|length[(] *old_e *[)])) *- *2 *[)]|unname[(] *tt\\$parameter *[)]|tt\\$parameter)|[(] *(?:(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2) *\\+ *(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2)|(?:var[(] *new_e *[)]|sd[(] *new_e *[)] *\\^ *2) *\\+ *(?:var[(] *old_e *[)]|sd[(] *old_e *[)] *\\^ *2)) *[)] */ *2)) *[)] *\\^ *0?\\.5)) *(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *(old_e|new_e|tt|n1|n2|diff_e|sp_e|d_e) *(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *\\1 *(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)? *(?:d_e *(?:<-|=)(?![=])[^\\n#;]*\\bsp_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *sp_e *(?:<-|=)(?![=])|d_e *(?:<-|=)(?![=])[^\\n#;]*\\bdiff_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *diff_e *(?:<-|=)(?![=])|sp_e *(?:<-|=)(?![=])[^\\n#;]*\\bold_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *old_e *(?:<-|=)(?![=])|sp_e *(?:<-|=)(?![=])[^\\n#;]*\\bnew_e\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *new_e *(?:<-|=)(?![=])|sp_e *(?:<-|=)(?![=])[^\\n#;]*\\btt\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *tt *(?:<-|=)(?![=])))[\\s\\S]*$", "gate": true, "ok": "Complete bundle. Bench E saved 7.20 s (95% CI: 5.17 to 9.24 s, sp = 6.51 s, d = 1.11, p below 0.001). Even the lower bound clears 5 s, so this upgrade is practically important.", "no": "Double-check the pooled SD formula inside sqrt(): sum (n - 1) times var() for both groups, divide by (n1 + n2 - 2) in parentheses, then set d_e to diff_e divided by sp_e."}
::hint Weight each group variance by `(n - 1)`, add the two terms together, divide by `(n1 + n2 - 2)`, and wrap the whole expression in `sqrt()`.
::hint Once `sp_e` is ready, Cohen's d is simply `diff_e` divided by `sp_e`.
::solution
```r
# Compute pooled SD and Cohen's d for Bench E
set.seed(7)
old_e <- round(rnorm(80, 42.0, 7.0), 1)
new_e <- round(rnorm(80, 35.5, 7.0), 1)
tt <- t.test(old_e, new_e, var.equal = TRUE)
n1 <- length(old_e)
n2 <- length(new_e)
diff_e <- unname(tt$estimate[1] - tt$estimate[2])
sp_e <- sqrt(((n1 - 1) * var(old_e) + (n2 - 1) * var(new_e)) / (n1 + n2 - 2))
d_e <- diff_e / sp_e
round(c(diff = diff_e, ci_lo = tt$conf.int[1], ci_hi = tt$conf.int[2],
        t_stat = unname(tt$statistic), df = unname(tt$parameter),
        sp = sp_e, d = d_e, p = tt$p.value), 3)
```

=== step === concept
## Writing the Verdict for Bench E

::prose-only turns the learner's Bench E output into a finished plain-language report

Putting your Bench E numbers together gives the finished decision report:

> "The overhead barcode scanner saved **7.20 seconds per parcel** (95% CI: **5.17 to 9.24 s**, `d = 1.11`, `t(158) = 7.00`, `p < 0.001`, `n = 80` per bench). Because every plausible saving in the interval exceeds our pre-set 5-second target, the upgrade is both statistically significant and practically important."

Every reader gets magnitude, precision, standardized size, p-value against zero, sample size, and the plain business decision in two sentences.

=== step === quiz
## Put the Reporting Workflow in Order

Arrange the four steps in the right order when turning a test into an honest report.

::reorder {"gate":true, "prompt":"Order these four steps from first to last.", "ok":"Clean workflow. Setting the threshold first prevents moving the goalposts after seeing the data.", "no":"Think about what must be decided before you open the data, what you calculate next, how you read the interval, and what you write last."}
- Set the minimum practical threshold before reading the test results.
- Compute the raw difference, 95% CI, Cohen's d, exact p-value, and sample sizes.
- Compare the full 95% CI against both zero and the practical threshold.
- Write a plain-language verdict matching the regime without probability fallacies.
::hint Decide what size of saving matters before computing any statistics.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Wasserstein and Lazar (2016), The ASA Statement on p-Values: Context, Process, and Purpose, The American Statistician](https://www.tandfonline.com/doi/full/10.1080/00031305.2016.1154108)
- [Greenland et al. (2016), Statistical tests, P values, confidence intervals, and power: a guide to misinterpretations, European Journal of Epidemiology](https://link.springer.com/article/10.1007/s10654-016-0149-3)
- [Lakens (2013), Calculating and reporting effect sizes to facilitate cumulative science, Frontiers in Psychology](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2013.00863/full)
- [R Documentation: t.test in the stats package](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)

=== step === complete
## You Can Report Estimates Honestly

You have completed Confidence Intervals and P-Values by building the full five-part reporting bundle in pure base R `stats`, classifying intervals into all four practical regimes, and rewriting bare-p, probability-fallacy, and "proved no effect" claims. Carry this habit into every test you share: lead with original units, show the 95% interval beside your threshold, and keep uncertainty honest.
