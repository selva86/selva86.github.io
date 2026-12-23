---
title: "Choosing Statistical Tests Lesson 5: Effect Sizes Beyond P-Values"
description: "Separate statistical significance from practical magnitude using raw 95% confidence intervals, Cohen's d, Hedges' g, and correlation r squared in base R."
post_type: "LESSON"
curriculum_id: "4.40.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-test-selection"
course_title: "Choosing Statistical Tests"
course_lesson: "5"
course_total: "6"
course_landing: "Choosing-Statistical-Tests-Course.html"
course_prev: "Permutation-and-Randomization-Tests.html"
course_next: "Equivalence-Testing-with-TOST.html"
target_minutes: "12"
catalog_blurb: "Separate statistical significance from real-world magnitude using effect sizes."
---

=== step === cover
## Effect Sizes Beyond P-Values

<img src="www/lesson-scenes/Reporting-Effect-Size-Not-Just-Significance.svg" alt="Flat editorial illustration of a coffee mug, a bedside alarm clock, and two sleep-duration bars resting on a horizontal ruler" class="lesson-scene-img">

You are a clinical researcher at a sleep clinic deciding whether to ask patients to stop drinking coffee earlier than 6 PM. Changing a patient's daily caffeine habit takes real effort, so doctors agree the rule is only worth updating if it adds at least **20 minutes** of nightly sleep.

Two datasets land on your desk. The first comes from a massive `n = 2,000` sleep-tracker app rollout comparing two separate groups of sleepers (1,000 per group) on a 2 PM cutoff against 6 PM. The second is a small `n = 24` lab pilot comparing two separate groups (12 per group) on a stricter noon cutoff against 6 PM.

You might expect the stronger evidence to be whichever test prints the smaller p-value. Instead, the app rollout reports `p < 0.001` for a gain of just **4 minutes**, barely longer than brushing your teeth, while the lab pilot finds a **26-minute** gain that misses the usual 0.05 cutoff (`p = 0.075`).

How do you separate statistical significance from real-world size, pick the right effect-size metric, and report results doctors can actually act on?

=== step === concept
## Two Studies, One Flipped Verdict

A **p-value** only asks whether the data would look surprising if the true difference were exactly zero. It does not tell you whether the difference is big enough to change a patient's night.

Plot both 95% confidence intervals against two landmarks: **0 minutes** (no change) and the clinic's **20-minute** goal.

<img src="www/lesson-diagrams/Reporting-Effect-Size-Not-Just-Significance/ci-vs-threshold.svg" alt="95 percent confidence intervals for the app rollout (+4.0 minutes, 1.8 to 6.2) and lab pilot (+26.0 minutes, -2.9 to 54.9) plotted against 0 minutes and the 20-minute clinical goal" class="lesson-diagram">

The blue app rollout interval is razor-thin and sits completely above zero, so the data strongly disagree with zero gain. Yet even its upper bound (`6.2` minutes) sits far below the 20-minute clinical goal.

The amber lab pilot tells the opposite story. Its wide interval crosses zero (`-2.9` minutes), which is why `p = 0.075`, yet it stretches all the way to `+54.9` minutes. The pilot does not prove a noon cutoff fails; it is simply too small to settle the question.

=== step === quiz
## Check: Reading Both Intervals

Both 95% confidence intervals are plotted against the 20-minute clinical goal (app rollout, 2 PM cutoff: +4.0 min, 95% CI [1.8, 6.2], `p < 0.001`; lab pilot, noon cutoff: +26.0 min, 95% CI [-2.9, 54.9], `p = 0.075`). Which conclusion fits the evidence best?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. The app rollout gives a precise but tiny gain well under 20 minutes, while the pilot is compatible with both a slight loss and a huge gain.", "no":"Look at where each interval sits relative to 0 and 20 minutes. A narrow bar below 20 rules out a big gain; a wide bar crossing 0 is inconclusive, not proof of zero effect."}
- Adopt the 2 PM cutoff because p below 0.001 proves it delivers strong clinical value.
- Skip the 2 PM cutoff because its entire interval sits well below 20 minutes, and test the noon cutoff in a larger study.
- Drop the noon cutoff permanently because p = 0.075 proves it does not improve sleep.
- Conclude both cutoffs add about the same number of minutes per night.
::hint Check whether the app rollout upper bound (6.2 min) even comes close to the 20-minute clinical goal.
::hint Remember that an interval running from -2.9 to +54.9 minutes leaves huge room for a meaningful gain.

=== step === concept
## Why Huge Samples Shrink Standard Errors

Why did a tiny 4-minute gain crush `p < 0.001`? Start with two concrete studies sharing the exact same 4-minute gain and 25-minute standard deviation:

| Total sample size (n) | Per group (n / 2) | Standard error (SE) | Test statistic (t = 4 / SE) |
|---|---|---|---|
| 50 | 25 | 7.07 | 0.57 |
| 2,000 | 1,000 | 1.12 | 3.58 |

The sleep gain never budged from 4 minutes, yet the **standard error (SE)** (how much the sample mean gap wobbles from study to study) collapsed from `7.07` to `1.12`, pushing `t` from `0.57` out to `3.58`.

Here is why. Even when you subtract one group mean from another, independent noise from both groups stacks up in the difference, so their variances add:

- Each group of `n / 2` sleepers has a sample-mean variance of `SD^2 / (n / 2)`.
- Adding both groups gives `2 * SD^2 / (n / 2) = 4 * SD^2 / n` (since dividing by `n / 2` multiplies by `2`).
- Taking the square root gives `SE = SD * sqrt(4 / n)`, so here `SE = 25 * sqrt(4 / n)` and `t = mean_diff / SE`.

A shrinking denominator inflates `t` even when the true difference stays frozen at 4 minutes.

=== step === concept
## Watching t Climb and p Collapse in Base R

Now turn those rising `t` values into p-values across four sample sizes using two base R pieces (putting degrees of freedom in `df_vals`, test statistics in `t_vals`, and the resulting two-sided p-values in `p_vals` below):

- **Degrees of freedom:** `df = total_n - 2`, subtracting one estimated mean per group across the two groups.
- **Two-sided p-value:** `2 * pt(-abs(t), df = df)`. Because `pt()` returns the left-tail area of the t distribution, `-abs(t)` places any positive or negative `t` in the lower tail and `2 *` doubles it to cover both outer tails.

R applies each line below element-by-element to all four sample sizes at once. Run this block to watch the exact same 4-minute difference drop below `p = 0.05` simply by collecting more participants.

```r
# Compute SE, t, and two-sided p-values for a fixed 4-minute gain (SD = 25)
total_n <- c(50, 200, 800, 2000)
df_vals <- total_n - 2
se_vals <- 25 * sqrt(4 / total_n)
t_vals <- 4 / se_vals
p_vals <- 2 * pt(-abs(t_vals), df = df_vals)

data.frame(
  total_n = total_n,
  se = round(se_vals, 2),
  t = round(t_vals, 2),
  p_value = round(p_vals, 4)
)
#>   total_n   se    t p_value
#> 1      50 7.07 0.57  0.5742
#> 2     200 3.54 1.13  0.2593
#> 3     800 1.77 2.26  0.0239
#> 4    2000 1.12 3.58  0.0004
```

At `n = 50`, a 4-minute gain looks indistinguishable from chance (`p = 0.5742`). With `n = 2,000`, the exact same 4-minute gain looks overwhelming (`p = 0.0004`).

=== step === widget
## Watch a 4-Minute Gain Turn Significant

Switch between **bar** and **line** below to trace the two-sided p-value for a fixed 4-minute sleep gain (`SD = 25` minutes) from `n = 50` up to `n = 2,000`. Press **Run this chart** to render the dashed `p = 0.05` line in R, and watch which sample size first pushes the 4-minute gap below that line.

::widget chart-plotter {"data":[{"x":50,"y":0.5742},{"x":100,"y":0.4256},{"x":200,"y":0.2593},{"x":400,"y":0.1104},{"x":800,"y":0.0239},{"x":1200,"y":0.0057},{"x":1600,"y":0.0014},{"x":2000,"y":0.0004}],"geoms":["bar","line"],"x":"total_n","y":"p_value","code":{"bar":"ggplot(df, aes(factor(total_n), p_value)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#b5631a\") +\n  labs(x = \"Total sample size (n)\", y = \"Two-sided p-value\")","line":"ggplot(df, aes(total_n, p_value)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  geom_hline(yintercept = 0.05, linetype = \"dashed\", color = \"#b5631a\") +\n  labs(x = \"Total sample size (n)\", y = \"Two-sided p-value\")"}}

The real effect never improved by a single second. Between `n = 400` and `n = 800`, sample size alone pushed the exact same 4-minute gap under the 0.05 threshold.

=== step === quiz
## Check: Predict the P-Value

Suppose another sleep tracker reports a fixed 4-minute gain (`SD = 25`) with `total_n = 200`, getting `t = 1.13` and `p = 0.259`. Now suppose the team quadruples total enrollment to `total_n = 800` and sees the exact same 4-minute difference and 25-minute SD.

::predict {"correct":3, "gate":true, "code":"se_800 <- 25 * sqrt(4 / 800)\nt_800 <- 4 / se_800\n2 * pt(-abs(t_800), df = 798)", "ok":"Right! Quadrupling n cuts the standard error in half (3.54 to 1.77), doubling t from 1.13 to 2.26 and dropping p below 0.05 to about 0.024.", "no":"Remember how sqrt(n) scales standard error. Four times the participants cuts SE in half, so t doubles and the tail area (p-value) shrinks sharply."}
- Roughly 0.26, because the sleep gain stayed fixed at 4 minutes.
- Roughly 0.52, because four times more data adds more noise.
- Roughly 0.024, because SE halves and t doubles from 1.13 to 2.26.
::hint What is sqrt(4)? Dividing SE by that factor doubles t.
::hint A two-sided t value above 2.0 with large degrees of freedom always yields p below 0.05.

=== step === concept
## Start With Natural Units

Because p-values depend so heavily on `n`, you need a number that measures **how big** the gap is, not just how surprising it is. Whenever an outcome lives in everyday units like minutes of sleep, dollars, or blood pressure, report the **raw difference** and its **95% confidence interval** first.

No other metric replaces a plain minute count that patients and doctors already understand. The app rollout report gave us these summary stats (roughly 6 h 52 m vs 6 h 56 m of nightly sleep):

| Cutoff group | Sleepers (n) | Mean sleep (min) | SD (min) |
|---|---|---|---|
| 6 PM cutoff | 1,000 | 412 | 25 |
| 2 PM cutoff | 1,000 | 416 | 25 |

Because a two-sample `t.test()` depends only on each group's `n`, mean, and SD, any pair of vectors with those exact summaries produces the exact same t-test and 95% CI. Next, we rebuild those two vectors in R.

=== step === concept
## Rebuild the App Rollout in R

To recreate two vectors matching those exact summary stats (`n = 1,000` each, means `412` and `416`, `SD = 25`), we use a small ready-made helper `make_exact(n, m, s)` (taking group size `n`, target mean `m`, and target SD `s`). Treat this as a setup block that rebuilds the report's vectors; you do not need to memorize `rnorm()` or `scale()`.

- `set.seed(42)` locks the random draw so your numbers match ours.
- `raw <- rnorm(n)` draws `n` standard normal (bell-curve) values.
- `scale(raw)` resets their mean to `0` and SD to `1`; because `scale()` wraps its output in a matrix format, `as.numeric()` flattens it back into a plain vector `z`.
- `m + s * z` multiplies by `s` to hit exact SD `s`, then adds `m` to hit exact mean `m`.

```r
# Rebuild and verify the n = 2,000 app rollout (means 412 and 416, SD = 25)
set.seed(42)
make_exact <- function(n, m, s) {
  raw <- rnorm(n)
  z <- as.numeric(scale(raw))
  m + s * z
}
app_6pm <- make_exact(1000, 412, 25)
app_2pm <- make_exact(1000, 416, 25)

data.frame(
  group = c("6 PM", "2 PM"),
  n = c(length(app_6pm), length(app_2pm)),
  mean = c(mean(app_6pm), mean(app_2pm)),
  sd = c(sd(app_6pm), sd(app_2pm))
)
#>   group    n mean sd
#> 1  6 PM 1000  412 25
#> 2  2 PM 1000  416 25
```

Both groups match the target summaries (`n = 1,000` each, mean `412` vs `416` minutes, SD `25`). Next, run `t.test()` on these vectors to extract the raw gap and its 95% confidence interval.

=== step === concept
## Running t.test() for the Raw Gap and 95% CI

Run `t.test(app_2pm, app_6pm, var.equal = TRUE)` to pull the raw difference, its 95% CI, and the p-value in one call. Passing `app_2pm` first puts its mean in `tt_app$estimate[1]`, so subtracting `tt_app$estimate[2]` computes 2 PM minus 6 PM, and `unname()` strips R's `"mean of x"` label from the result.

```r
# Rebuild app rollout and extract the raw gap, 95% CI, and p-value
set.seed(42)
make_exact <- function(n, m, s) {
  raw <- rnorm(n)
  z <- as.numeric(scale(raw))
  m + s * z
}
app_6pm <- make_exact(1000, 412, 25)
app_2pm <- make_exact(1000, 416, 25)

tt_app <- t.test(app_2pm, app_6pm, var.equal = TRUE)
raw_diff <- unname(tt_app$estimate[1] - tt_app$estimate[2])
c(diff_min = round(raw_diff, 2),
  ci_lo = round(tt_app$conf.int[1], 2),
  ci_hi = round(tt_app$conf.int[2], 2),
  p_value = round(tt_app$p.value, 5))
#> diff_min    ci_lo    ci_hi  p_value 
#>  4.00000  1.81000  6.19000  0.00035
```

Notice `round(raw_diff, 2)` prints `4.00000` because R formats every entry of a numeric vector to match the five decimal places needed by `p_value`. In clinic terms, the 2 PM cutoff adds `+4.0 min, 95% CI [1.81, 6.19], p = 0.00035`, so even the `6.19`-minute upper bound sits far below the 20-minute clinic goal.

We pass `var.equal = TRUE` so `t.test()` uses Student's pooled degrees of freedom (`n1 + n2 - 2`) instead of Welch's default, matching the pooled standard deviation we use next. When two groups have similar spreads, the mean difference and CI barely change compared with Welch's default.

=== step === quiz
## Check: Why Natural Units Come First

The app rollout `t.test()` returned a raw gain of `+4.0` minutes (`95% CI [1.81, 6.19]`, `p = 0.00035`) against the clinic's 20-minute goal. Why does reporting the raw gap and its 95% CI matter most here?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Putting the 95% CI [1.81, 6.19] directly beside the 20-minute clinical goal immediately shows the gain is far too small to justify changing patient habits.", "no":"Look at what the clinic needs in order to decide: compare the 95% CI bounds [1.81, 6.19] directly against the 20-minute threshold."}
- It compares the plausible minute gain ([1.81, 6.19]) directly against the 20-minute clinical goal, showing the effect is too small to act on.
- It proves that p = 0.00035 was a calculation error caused by var.equal = TRUE.
- It raises the p-value above 0.05 so the clinic can safely ignore the app rollout.
::hint Compare the upper bound (6.19 minutes) against the 20-minute rule doctors agreed on.
::hint Natural units answer whether an effect is big enough in real life, without switching scales.

=== step === concept
## Standardizing a Gap: Cohen's d

Raw minutes work beautifully inside one sleep clinic. Now suppose a partner lab measures sleep using a 0-to-100 questionnaire instead of minutes, and you want to compare the two studies on a common ruler.

Look first at four sleepers from each cutoff before looking at any formula:

| Group | Sleep (minutes) | Mean | SD |
|---|---|---|---|
| 6 PM cutoff | 382, 398, 422, 438 | 410 | 24.87 |
| Noon cutoff | 394, 426, 444, 476 | 435 | 34.27 |

The mean gap is `25` minutes. To express that gap in standard-deviation units instead of minutes, combine both group spreads into one **pooled standard deviation** (`sp`):

- Weight each group's variance by its degrees of freedom (`n1 - 1 = 3` and `n2 - 1 = 3`, so larger groups count more when sizes differ), divide by their sum (`3 + 3 = 6`), and take the square root so units return to minutes.
- Divide the raw mean difference by `sp` to get **Cohen's d**: `d = mean_diff / sp`.

```r
# Compute pooled SD and Cohen's d on a 4-per-group example
mini_6pm <- c(382, 398, 422, 438)
mini_noon <- c(394, 426, 444, 476)

sp_mini <- sqrt((3 * var(mini_6pm) + 3 * var(mini_noon)) / 6)
d_mini <- (mean(mini_noon) - mean(mini_6pm)) / sp_mini
c(diff_min = mean(mini_noon) - mean(mini_6pm),
  sp = round(sp_mini, 2),
  cohens_d = round(d_mini, 2))
#> diff_min       sp cohens_d 
#>    25.00    29.94     0.83
```

Notice `sp = 29.94` sits right between the two group SDs (`24.87` and `34.27`). Because `d` divides minutes by minutes, the units cancel out: a `d` of `0.83` means the noon group slept 0.83 standard deviations longer than the 6 PM group, a number you can compare directly against a questionnaire-based study.

=== step === quiz
## Check: Estimate Cohen's d

Slide to estimate Cohen's d using the rule `d = mean difference / pooled SD`.

::slider-guess {"gate":true, "min":0, "max":1.5, "step":0.05, "start":1.0, "answer":0.5, "tol":0.05, "label":"A bedtime-light rule adds 15 minutes of sleep with a pooled SD of 30 minutes. What is Cohen's d?", "unit":"", "ok":"Spot on! Dividing 15 minutes by 30 minutes gives d = 0.50, half a standard deviation.", "no":"Divide the raw difference (15 minutes) by the pooled standard deviation (30 minutes)."}
::hint Use the formula d = diff / sp with diff = 15 and sp = 30.
::hint Fifteen is exactly half of thirty.

=== step === concept
## Compute d and t on Both Sleep Studies

Now apply the exact same formula to both clinic datasets before reading them side by side. In the `n = 2,000` app rollout, both groups share `SD = 25` with means `416` and `412` minutes, so `sp = 25` and `d_app = 4 / 25`.

Run this block to compute `d_app` alongside the `n = 24` lab pilot's `t.test()` (pulling `df` from `$parameter` and `t` from `$statistic`), pooled SD (`sp`), and `d_pilot`.

```r
# Compute app rollout Cohen's d and lab pilot t-test and Cohen's d
d_app <- 4 / 25

pilot_6pm <- c(425, 396, 417, 446, 346, 388, 442, 384, 472, 388, 394, 422)
pilot_noon <- c(440, 441, 460, 464, 395, 475, 487, 426, 393, 400, 393, 458)

tt_pilot <- t.test(pilot_noon, pilot_6pm, var.equal = TRUE)
df_p <- length(pilot_6pm) + length(pilot_noon) - 2
sp_p <- sqrt(((length(pilot_6pm) - 1) * var(pilot_6pm) + (length(pilot_noon) - 1) * var(pilot_noon)) / df_p)
d_pilot <- (mean(pilot_noon) - mean(pilot_6pm)) / sp_p

c(d_app = round(d_app, 2),
  diff_p = round(unname(tt_pilot$estimate[1] - tt_pilot$estimate[2]), 1),
  ci_lo = round(tt_pilot$conf.int[1], 2),
  ci_hi = round(tt_pilot$conf.int[2], 2),
  df = unname(tt_pilot$parameter),
  t_stat = round(unname(tt_pilot$statistic), 2),
  p_value = round(tt_pilot$p.value, 3),
  sp = round(sp_p, 2),
  d_pilot = round(d_pilot, 2))
#>   d_app  diff_p   ci_lo   ci_hi      df  t_stat p_value      sp d_pilot 
#>   0.160  26.000  -2.860  54.860  22.000   1.870   0.075  34.080   0.760
```

Now the numbers are all on the table: the app rollout gives a tiny `d = 0.16` despite `p = 0.00035`, while the lab pilot yields a `+26.0`-minute gain with `t(22) = 1.87` (`t = 1.87` with `df = 22`), `p = 0.075`, a wide `95% CI [-2.86, 54.86]`, and a much larger `d = 0.76` (using `sp = 34.08`).

=== step === concept
## Reading Cohen's d Visually

What do the two values you just computed (`d = 0.16` and `d = 0.76`) look like across actual sleepers? Draw both group distributions side by side on the exact same sleep-minute axis.

<img src="www/lesson-diagrams/Reporting-Effect-Size-Not-Just-Significance/cohens-d-overlap.svg" alt="Side-by-side normal distributions showing 93.6 percent overlap at d = 0.16 for the app rollout and 70.3 percent overlap at d = 0.76 for the lab pilot" class="lesson-diagram">

On the left, the app rollout curves (`d = 0.16`) sit almost right on top of each other, sharing **93.6%** of their area. On the right, the noon pilot curves (`d = 0.76`) pull noticeably apart, dropping shared area to **70.3%**.

| Cohen's d | Cohen's rule of thumb | Typical use |
|---|---|---|
| 0.2 | Small | Subtle shift; hard to notice night to night |
| 0.5 | Medium | Noticeable shift across typical group spread |
| 0.8 | Large | Clear shift visible across the distributions |

Treat these labels strictly as rough fallbacks when no clinical goal exists. In our sleep clinic, the **20-minute** practical goal always outranks a generic label like "medium" or "large."

=== step === concept
## Why Small Samples Inflate Cohen's d

Cohen's `d` puts both studies on one ruler, yet small samples introduce a subtle twist: when `sp` lands below the true SD, `d` jumps up more than an equally large rise in `sp` pulls `d` down.

Suppose the true gap is `26` min and true SD is `30` min (`d = 0.87`):

- If a small sample dips by 10 to `sp = 20`, `d` jumps to `26 / 20 = 1.30` (`+0.43`).
- If it rises by the same 10 to `sp = 40`, `d` drops to `26 / 40 = 0.65` (`-0.22`).

Their average is `0.98`, above `0.87`, so small-sample `d` runs slightly too large in magnitude on average. **Hedges' g** corrects that upward bias by multiplying `d` by Hedges' standard approximation `J = 1 - 3 / (4 * df - 1)`, where `df = n1 + n2 - 2`, giving `g = d * J`:

| Study | Total n | df | Correction factor J | Adjustment |
|---|---|---|---|---|
| 4-per-group check | 8 | 6 | 0.8696 | Shrinks d by 13.0% |
| Lab pilot | 24 | 22 | 0.9655 | Shrinks d by 3.4% |
| App rollout | 2,000 | 1,998 | 0.9996 | Shrinks d by 0.04% |

=== step === quiz
## Check: Where Hedges' J Matters Most

Compare the two sleep studies using `J = 1 - 3 / (4 * df - 1)`. Does Hedges' `J` shrink Cohen's `d` more in the `n = 24` lab pilot (`df = 22`) or the `n = 2,000` app rollout (`df = 1,998`)?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! With df = 22, J is 0.9655 (shrinking d by 3.4%), while at df = 1,998, J is 0.9996 (barely moving d at all).", "no":"Look at the denominator 4 × df - 1: a smaller df makes the subtracted fraction larger, so J drops further below 1."}
- The n = 24 lab pilot (df = 22), because a smaller denominator makes 3 / (4 × df - 1) larger.
- The n = 2,000 app rollout (df = 1,998), because larger studies need a bigger bias correction.
- Both studies shrink by the exact same percentage, because J depends only on the true mean gap.
::hint Plug df = 22 and df = 1,998 into 3 / (4 × df - 1) and compare which fraction is larger.
::hint Smaller J means a stronger downward nudge on Cohen's d.

=== step === concept
## Computing Hedges' g on Both Sleep Studies

Now apply `J = 1 - 3 / (4 * df - 1)` in base R to compute `g = d * J` for both the `n = 2,000` app rollout and the `n = 24` lab pilot side by side.

```r
# Compare Cohen's d and Hedges' g on both sleep studies
d_app <- 4 / 25
J_app <- 1 - 3 / (4 * 1998 - 1)
g_app <- d_app * J_app

pilot_6pm <- c(425, 396, 417, 446, 346, 388, 442, 384, 472, 388, 394, 422)
pilot_noon <- c(440, 441, 460, 464, 395, 475, 487, 426, 393, 400, 393, 458)

df_p <- length(pilot_6pm) + length(pilot_noon) - 2
sp_p <- sqrt(((length(pilot_6pm) - 1) * var(pilot_6pm) + (length(pilot_noon) - 1) * var(pilot_noon)) / df_p)
d_p <- (mean(pilot_noon) - mean(pilot_6pm)) / sp_p
J_p <- 1 - 3 / (4 * df_p - 1)
g_p <- d_p * J_p

data.frame(
  study = c("App rollout", "Lab pilot"),
  df = c(1998, df_p),
  d = c(round(d_app, 2), round(d_p, 2)),
  J = c(round(J_app, 4), round(J_p, 4)),
  g = c(round(g_app, 2), round(g_p, 2))
)
#>         study   df    d      J    g
#> 1 App rollout 1998 0.16 0.9996 0.16
#> 2   Lab pilot   22 0.76 0.9655 0.74
```

In the `n = 2,000` app rollout, `d` and `g` both round to `0.16`. At `n = 24`, Hedges' `g` nudges the pilot effect gently downward from `0.76` to `0.74`. Whenever a group comparison is small (roughly under 30 to 40 participants per group), reporting `g` is the cleaner habit.

=== step === tryit
## Try It: Compute Cohen's d and Hedges' g

Complete the two `____` blanks below to compute `d_pilot` (noon minus 6 PM divided by `sp`) and `g_pilot` (bias-corrected using `J`) on the 24-person lab pilot. Keep the variable names `d_pilot` and `g_pilot`.

```r
# Compute Cohen's d and Hedges' g for the 24-person lab pilot
pilot_6pm <- c(425, 396, 417, 446, 346, 388, 442, 384, 472, 388, 394, 422)
pilot_noon <- c(440, 441, 460, 464, 395, 475, 487, 426, 393, 400, 393, 458)

df_p <- length(pilot_6pm) + length(pilot_noon) - 2
sp <- sqrt((11 * var(pilot_6pm) + 11 * var(pilot_noon)) / df_p)

d_pilot <- ____
J <- 1 - 3 / (4 * df_p - 1)
g_pilot <- ____
c(d = round(d_pilot, 2), g = round(g_pilot, 2))
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_pilot[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_pilot[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_pilot[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*g_pilot[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_pilot[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd_pilot\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d_pilot[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_pilot[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?abs[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp[ \\t]*[)]|[(][ \\t]*(?:[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?abs[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_noon[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*pilot_6pm[ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*sp[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*g_pilot[ \\t]*(?:<-|=)[ \\t]*(?:(?:d_pilot|[(][ \\t]*d_pilot[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:J|[(][ \\t]*J[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*3[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*\\*[ \\t]*df_p[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*[)])|(?:J|[(][ \\t]*J[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*3[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*\\*[ \\t]*df_p[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*(?:d_pilot|[(][ \\t]*d_pilot[ \\t]*[)])|[(][ \\t]*(?:(?:d_pilot|[(][ \\t]*d_pilot[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:J|[(][ \\t]*J[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*3[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*\\*[ \\t]*df_p[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*[)])|(?:J|[(][ \\t]*J[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*3[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*\\*[ \\t]*df_p[ \\t]*-[ \\t]*1[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*(?:d_pilot|[(][ \\t]*d_pilot[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Clean work! You got d = 0.76 and bias-corrected Hedges' g = 0.74 for the 24-person lab pilot.", "no": "Check both assignments: d_pilot should be (mean(pilot_noon) - mean(pilot_6pm)) / sp, and g_pilot should multiply d_pilot by J."}
::hint Put parentheses around the mean difference before dividing by sp so R subtracts first, then divides.
::hint Multiply d_pilot by J for the Hedges' g correction.
::solution
```r
# Compute Cohen's d and Hedges' g for the 24-person lab pilot
pilot_6pm <- c(425, 396, 417, 446, 346, 388, 442, 384, 472, 388, 394, 422)
pilot_noon <- c(440, 441, 460, 464, 395, 475, 487, 426, 393, 400, 393, 458)

df_p <- length(pilot_6pm) + length(pilot_noon) - 2
sp <- sqrt((11 * var(pilot_6pm) + 11 * var(pilot_noon)) / df_p)

d_pilot <- (mean(pilot_noon) - mean(pilot_6pm)) / sp
J <- 1 - 3 / (4 * df_p - 1)
g_pilot <- d_pilot * J
c(d = round(d_pilot, 2), g = round(g_pilot, 2))
```

=== step === concept
## Associations: Correlation r and Variance Shared

Not every sleep study compares two groups. Suppose you track 16 patients across caffeine cutoffs ranging from 2 to 12 hours before bed (`hrs_before_bed`), paired with **total nightly sleep** (`sleep_min`). Here are 4 patients from that group:

| Hours caffeine-free before bed | Nightly sleep (minutes) |
|---|---|
| 2.5 | 382 |
| 5.0 | 397 |
| 8.0 | 467 |
| 11.0 | 476 |

Patients who stop caffeine earlier tend to sleep longer. For two numeric variables, **Pearson's r** scores that straight-line trend from `-1` to `+1`, and base R's `cor.test()` returns `r`, its 95% CI, and the p-value in one call.

Squaring `r` gives **r squared** (`r^2`), the fraction of total sleep variance that moves in step with caffeine timing (so weak correlations shrink sharply once squared; for example, `r = 0.10` squares to `0.01`).

```r
# Compute Pearson r, its 95% CI, and r squared for 16 clinic patients
hrs_before_bed <- c(2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7, 8, 8.5, 9, 10, 10.5, 11, 12)
sleep_min <- c(442, 382, 393, 403, 395, 397, 432, 419, 426, 467, 437, 481, 478, 445, 476, 454)

ct <- cor.test(hrs_before_bed, sleep_min)
r_val <- unname(ct$estimate)
c(r = round(r_val, 3),
  r_sq = round(r_val^2, 3),
  ci_lo = round(ct$conf.int[1], 3),
  ci_hi = round(ct$conf.int[2], 3),
  p_value = round(ct$p.value, 5))
#>       r    r_sq   ci_lo   ci_hi p_value 
#> 0.76900 0.59200 0.44300 0.91600 0.00049
```

Across all 16 patients, `r = 0.769` (`95% CI [0.443, 0.916]`) and `r^2 = 0.592`, meaning about **59%** of the variance in nightly sleep lines up with caffeine timing.

=== step === concept
## The Same Large-Sample Trap in Correlations

Because `cor.test()` turns `r` and `n` into a `t`-test under the hood, large samples create the exact same trap here as in a two-group comparison:

| Dataset | Sample size (n) | Correlation (r) | Variance shared (`r^2`) | Two-sided p-value |
|---|---|---|---|---|
| 16-patient clinic study | 16 | 0.77 | 59.2% (`0.592`) | 0.00049 |
| Large app dataset | 2,000 | 0.08 | 0.64% (`0.0064`) | 0.00034 |

At `n = 2,000`, a weak correlation of `r = 0.08` reaches an even smaller p-value (`p = 0.00034`) than our strong `16`-patient link, yet shares only `r^2 = 0.0064` (under **1%**) of the variance in sleep. Always check `r` and `r^2` beside the p-value.

=== step === quiz
## Check: Match Question to Effect Size

::match {"gate":true, "prompt":"Match each sleep-clinic question with the effect-size metric that fits it best:", "pairs":[["How many extra minutes of sleep does the clinic expect, directly compared with the 20-minute goal?","Raw mean difference with 95% CI"],["How does our minute-based study compare with a partner lab using a 0 to 100 sleep-quality score?","Cohen's d"],["How should we report a standardized two-group gap from a small n = 24 pilot with upward bias reduced?","Hedges' g"],["How strongly does hours caffeine-free before bed track with nightly sleep minutes?","Pearson r and r squared"]], "ok":"All four matched cleanly! Lead with natural units for decisions, use d or g to compare across scales or small groups, and use r / r squared for continuous pairs.", "no":"Look at the units and sample size in each question: natural units need raw differences, cross-scale gaps use d, tiny groups adjust to g, and two numeric variables use r and r squared."}
::hint When a metric shares the exact decision threshold (minutes), keep it in natural units.
::hint Remember which standardized difference includes the small-sample correction factor J.

=== step === tryit
## Try It: Correlation and Variance Explained

Fill both `____` blanks to extract Pearson's `r` from `ct` (or compute it directly with `cor()`, which takes the two vectors and returns `r` without running the hypothesis test) and calculate `r_sq` (variance explained). Keep the variable names `r_val` and `r_sq`.

```r
# Extract Pearson r and compute r squared for caffeine timing and sleep
hrs_before_bed <- c(2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7, 8, 8.5, 9, 10, 10.5, 11, 12)
sleep_min <- c(442, 382, 393, 403, 395, 397, 432, 419, 426, 467, 437, 481, 478, 445, 476, 454)

ct <- cor.test(hrs_before_bed, sleep_min)
r_val <- ____
r_sq <- ____
c(r = round(r_val, 3), r_sq = round(r_sq, 3))
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_val[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r_val[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_sq[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r_sq[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_sq[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\br_val\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r_val[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_val[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:base::)?unname|(?:base::)?as\\.numeric)[ \\t]*[(][ \\t]*ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)[ \\t]*[)]|ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)|(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?unname|(?:base::)?as\\.numeric)[ \\t]*[(][ \\t]*ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)[ \\t]*[)]|ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)|(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_sq[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:r_val|[(][ \\t]*r_val[ \\t]*[)])|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)][ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:r_val|[(][ \\t]*r_val[ \\t]*[)])|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*(?:(?:r_val|[(][ \\t]*r_val[ \\t]*[)])|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*[)][ \\t]*[)])|(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)])[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*(?:r_val|[(][ \\t]*r_val[ \\t]*[)]))[ \\t]*[)]|(?:(?:(?:base::)?unname|(?:base::)?as\\.numeric)[ \\t]*[(][ \\t]*ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)[ \\t]*[)]|ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)|(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:(?:(?:base::)?unname|(?:base::)?as\\.numeric)[ \\t]*[(][ \\t]*ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)[ \\t]*[)]|ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)|(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)])[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:(?:base::)?unname|(?:base::)?as\\.numeric)[ \\t]*[(][ \\t]*(?:ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)|[(][ \\t]*ct(?:\\$estimate(?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?|[[][ \\t]*[[][ \\t]*[\"']estimate[\"'][ \\t]*\\][ \\t]*\\](?:[[][ \\t]*1[ \\t]*\\]|[[][ \\t]*[[][ \\t]*1[ \\t]*\\][ \\t]*\\])?)[ \\t]*[)]|(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)]|[(][ \\t]*(?:stats::)?cor[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?sleep_min|(?:y[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hrs_before_bed|(?:x[ \\t]*=[ \\t]*)?sleep_min[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?hrs_before_bed|(?:y[ \\t]*=[ \\t]*)?hrs_before_bed[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?sleep_min)(?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'](?:,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'])?|,[ \\t]*use[ \\t]*=[ \\t]*[\"']complete\\.obs[\"'](?:,[ \\t]*method[ \\t]*=[ \\t]*[\"']pearson[\"'])?)?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice! You extracted r = 0.769 and computed r squared = 0.592 (about 59% variance shared).", "no": "Assign r_val using unname(ct$estimate) or cor(hrs_before_bed, sleep_min), then square it for r_sq with ^2 or by multiplying r_val by itself."}
::hint Use ct$estimate wrapped in unname() or call cor() on the two vectors.
::hint Square r_val using ^2 or multiply r_val by itself.
::solution
```r
# Extract Pearson r and compute r squared for caffeine timing and sleep
hrs_before_bed <- c(2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7, 8, 8.5, 9, 10, 10.5, 11, 12)
sleep_min <- c(442, 382, 393, 403, 395, 397, 432, 419, 426, 467, 437, 481, 478, 445, 476, 454)

ct <- cor.test(hrs_before_bed, sleep_min)
r_val <- unname(ct$estimate)
r_sq <- r_val^2
c(r = round(r_val, 3), r_sq = round(r_sq, 3))
```

=== step === concept
## Writing a Decision-Ready Reporting Sentence

You have computed every piece in R; now put all four into one compact summary so a busy clinician never has to guess what the test means:

| Piece | What to include | Why it matters |
|---|---|---|
| 1. Raw estimate | Difference in natural units | Grounds the result in real life |
| 2. 95% CI | Lower and upper bounds | Shows precision and rules values in or out |
| 3. Effect size + test | `d` or `g` with `t(df)` and p-value (exact when at least 0.001, or `p < 0.001`), or `r` and `r^2` for correlations | Lets readers compare studies and verify math |
| 4. Practical verdict | Compare CI to the domain goal | Turns statistics into a clear next step |

Here is how both caffeine studies read with that structure:

- **App rollout (n = 2,000):** Moving the caffeine cutoff from 6 PM to 2 PM increased nightly sleep by **4.0 minutes** (95% CI [1.8, 6.2], d = 0.16, g = 0.16, t(1998) = 3.58, exact p = 0.00035; typically published as `p < 0.001`). Although statistically detectable, even the upper bound falls far below our 20-minute clinical goal, so this shift does not justify changing patient advice.
- **Lab pilot (n = 24):** Moving the cutoff from 6 PM to noon increased nightly sleep by **26.0 minutes** (95% CI [-2.9, 54.9], d = 0.76, g = 0.74, t(22) = 1.87, p = 0.075). The result misses `p < 0.05` yet leaves large gains plausible, so a larger confirmatory trial is warranted.
- **Timing correlation (n = 16):** Earlier caffeine cutoffs tracked strongly with longer nightly sleep (`r = 0.769`, `95% CI [0.443, 0.916]`, `r^2 = 0.592`, `p = 0.00049`), explaining about 59% of sleep variance and supporting a larger trial.

=== step === quiz
## Check: Build the Summary Rule

::fill-blank {"gate":true, "prompt":"Huge samples shrink standard error and can push ___ effects below p = 0.05, while small samples can leave ___ effects statistically inconclusive. Always pair the p-value with an effect size (plus a ___ when reporting differences or correlations).", "blanks":["tiny","large","95% confidence interval"], "bank":["tiny","large","95% confidence interval","sample size","higher cutoff"], "ok":"Exactly right. Effect sizes measure magnitude and 95% confidence intervals show what remains plausible.", "no":"Think about the two traps from the app rollout and lab pilot, and what interval tells you the range of plausible true effects."}
::hint Recall the 4-minute app rollout vs the 26-minute lab pilot.
::hint The missing phrase is the range of plausible effect values around the point estimate.

=== step === concept
## Three Reporting Mistakes to Avoid

Even with `d`, `g`, and `r^2` in hand, three wording slips routinely mislead readers:

| Common mistake | Plain fix |
|---|---|
| Calling `p < 0.001` a "highly important" or "large" effect | State the raw size and standardized effect right beside `p` |
| Writing `p = 0.075` means "no effect" or "the intervention failed" | Report the 95% CI to show how wide the remaining uncertainty is |
| Using Cohen's 0.2 / 0.5 / 0.8 labels while ignoring a real threshold | Compare the raw CI directly against the clinic's 20-minute goal |

Spotting these three traps takes five seconds during review and saves teams from abandoning promising ideas or rolling out useless changes.

=== step === quiz
## Check: Which Claims Hold Up?

Based on both caffeine-cutoff studies and the effect-size calculations above, select every statement that is accurate.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Every valid point selected! Large n collapses p without enlarging d, the pilot stays inconclusive, and Hedges' g nudges small-sample d downward.", "no":"Recheck the two intervals and Hedges' correction factor J. Remember that a wide CI crossing zero never proves an effect is zero, and J shrinks d rather than enlarging it."}
- In the app rollout (n = 2,000), a statistically significant p below 0.001 still represents a tiny, clinically negligible 4-minute gain.
- Because the lab pilot returned p = 0.075, it proves a noon caffeine cutoff has zero effect on sleep.
- Hedges' g adjusts d downward noticeably more in the n = 24 pilot (df = 22, J = 0.9655, shrinking d by 3.4%) than in the n = 2,000 rollout (df = 1,998, J = 0.9996, shrinking d by 0.04%).
- A weak correlation such as r = 0.08 (at n = 2,000, p = 0.00034) can hit p below 0.001 while sharing less than 1% of the variance (r squared = 0.0064).
::hint Compare the pilot interval [-2.9, 54.9] to zero and to +20 minutes.
::hint Recall J = 1 - 3 / (4 × df - 1): is J smaller or larger when df = 22 versus df = 1,998?

=== step === quiz
## Check: Order a Complete Reporting Sentence

::reorder {"gate":true, "prompt":"Arrange the four parts of a decision-ready sleep-clinic result from first to last:", "ok":"Exact order! Readers see how big the effect is in minutes, how precise that estimate is, how it compares on standardized and test scales, and what action follows.", "no":"Start with the natural-unit estimate and its precision, add the standardized effect and test details, and finish with the plain-language decision."}
- Raw estimate in natural units: moving the cutoff to noon added 26.0 minutes of nightly sleep.
- Precision range: 95% CI [-2.9, 54.9] minutes.
- Standardized effect and test details: d = 0.76, g = 0.74, t(22) = 1.87, p = 0.075.
- Practical verdict: inconclusive at n = 24, yet large gains past the 20-minute goal remain plausible, so run a larger trial.
::hint Lead with the number a doctor or patient understands without any statistical jargon.
::hint End with what the clinic should actually do next.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats::t.test documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html)
- [R stats::cor.test documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.test.html)
- [R stats::cor and var documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html)
- [Lakens (2013), Calculating and reporting effect sizes to facilitate cumulative science](https://doi.org/10.3389/fpsyg.2013.00863)
- [Wasserstein and Lazar (2016), The ASA Statement on p-Values](https://www.tandfonline.com/doi/full/10.1080/00031305.2016.1154108)

=== step === complete

You can now separate statistical significance from real-world magnitude, explain why huge samples push tiny effects under `p = 0.05`, and choose between raw differences, Cohen's `d`, Hedges' `g`, and correlation `r` / `r^2`. You also computed each metric in base R and assembled complete reporting sentences that pair point estimates, 95% confidence intervals, effect sizes, exact p-values, and domain thresholds.

Next, you can take the `n = 2,000` app rollout one step further with equivalence testing (TOST) to formally test whether a narrow interval like `[1.8, 6.2]` minutes sits completely inside a `[-20, +20]` minute practical-zero band.
