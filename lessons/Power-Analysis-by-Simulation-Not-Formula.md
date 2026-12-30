---
title: "Experimental Design and A/B Testing Lesson 4: Simulation-Based Power Analysis"
description: "Estimate statistical power by simulating repeated experiments in base R, verifying null calibration, and adding ANCOVA baselines, dropout, and skewed counts."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.120.4"
course_id: "res-design"
course_title: "Experimental Design and A/B Testing"
course_lesson: "4"
course_total: "8"
course_landing: "Experimental-Design-and-A-B-Testing-Course.html"
course_prev: "Factorial-Designs-and-the-Split-Plot-Trap"
course_next: "How-Big-a-Sample-Do-You-Actually-Need"
webr: true
mathjax: false
target_minutes: "13"
catalog_blurb: "Estimate statistical power by simulation, verify calibration, and model real quirks"
keywords: "simulation-based power analysis, Monte Carlo power, power.t.test, Type I error calibration, ANCOVA power, dropout simulation, R"
---

=== step === cover
## Simulation-Based Power Analysis
<img src="www/lesson-scenes/Power-Analysis-by-Simulation-Not-Formula.webp" alt="A balanced scale holding a house with a green round thermostat on one pan and a tilted amber coin on the other, representing coin-flip odds of detecting a real energy saving" class="lesson-scene-img">

Your city energy office plans a winter trial testing weekly smart-thermostat coaching emails across 100 homes: 50 coached and 50 control. You hope the emails cut heating use by 6 kWh per week.

When you plug those numbers into a standard power calculator, it returns about a 50-50 chance of spotting that real 6 kWh cut. Half the time, random winter weather and house-size differences would make a useful program look like a dud.

A colleague pushes back: the city already has last month's kWh meter readings for every home, and roughly one in five households usually drops out mid-winter. A generic calculator knows nothing about either fact.

How can you measure a trial's real chance of detecting a true effect, even when real-world messiness enters the plan?

=== step === concept
## What One Trial Looks Like

Before simulating hundreds of trials, zoom in on one tiny winter trial with 4 control homes and 4 coached homes. Every number below is weekly heating electricity in kWh.

```r
# Run a two-sample t-test on one tiny 4-vs-4 heating trial
ctrl <- c(131, 114, 126, 109)
trt  <- c(123, 108, 118, 107)
mean(ctrl) - mean(trt)
#> [1] 6
t.test(ctrl, trt, var.equal = TRUE)$p.value
#> [1] 0.3867039
```

The coached homes averaged 6 kWh less per week, matching the exact saving the office hoped for. Yet home-to-home variation is wide, so the equal-variance `t.test()` (`var.equal = TRUE`) returns `p = 0.387`, well above the usual `0.05` cutoff.

In this single draw, the trial missed a real 6 kWh saving. A single trial cannot tell you how often the study succeeds overall.

=== step === concept
## What Power Really Counts

To judge the trial design instead of one lucky or unlucky winter, picture running the exact same study 10 times under the exact same true 6 kWh/week cut (`n = 50` homes per group (arm), standard deviation `SD = 15 kWh`).

<img src="www/lesson-diagrams/Power-Analysis-by-Simulation-Not-Formula/ten-trials-power.svg" alt="Grid of ten simulated trials under a true 6 kWh weekly saving showing four caught with p below 0.05 and six missed at or above 0.05" class="lesson-diagram">

Because every home draws fresh random weather and usage noise, the p-value bounces wildly across trials. Four of these 10 trials fall below `0.05` (caught) and six stay above `0.05` (missed), giving 40% in this small batch.

**Statistical power** is the share of repeated experiments that reject the null hypothesis (`p` below the cutoff `alpha`, usually `0.05`) when a true effect really exists. With only 10 trials, the share jumps around from batch to batch, so we need far more repeats for a steady estimate.

=== step === quiz
## Check Your Intuition

Suppose the coaching emails truly save 6 kWh per week. You simulate 20 independent winter trials using your exact analysis test, and 11 of them print `p < 0.05`.

What is your simulated statistical power?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: 11 divided by 20 equals 0.55, or 55% simulated power.", "no":"Divide the count of trials with p below 0.05 by the total number of simulated trials (20)."}
- 45% (9 missed out of 20)
- 55% (11 caught out of 20)
- 5% (the usual alpha cutoff)
::hint Power counts the fraction of simulated trials that successfully detect the true effect.

=== step === concept
## The Four-Step Simulation Loop

Every simulation-based power calculation follows the same four steps:

1. Fix the true effect, noise SD, and sample size per arm.
2. Simulate one fake dataset with random noise.
3. Run the planned test on that dataset and save its p-value.
4. Repeat many times and count the share of p-values below `alpha` (usually `0.05`).

Below, `for (i in 1:5)` runs the first 5 trials of our 10-trial grid (`n = 50` per arm), using `rnorm()` to draw random bell-shaped kWh values around control mean `120 kWh` and coached mean `114 kWh` (`SD = 15 kWh`).

Calling `set.seed(42)` locks the random draws so everyone sees identical results. The line `p_vals <- numeric(5)` sets up storage, where `numeric(5)` creates 5 zero-filled slots to store each trial's p-value.

```r
# Run 5 simulated winter trials in a plain for loop
set.seed(42)
p_vals <- numeric(5)
for (i in 1:5) {
  ctrl <- rnorm(50, mean = 120, sd = 15)
  trt  <- rnorm(50, mean = 114, sd = 15)
  p_vals[i] <- t.test(ctrl, trt, var.equal = TRUE)$p.value
}
round(p_vals, 3)
#> [1] 0.210 0.136 0.035 0.231 0.056
mean(p_vals < 0.05)
#> [1] 0.2
```

Notice `p_vals` prints the exact first five p-values from the diagram earlier (`0.210`, `0.136`, `0.035`, `0.231`, `0.056`), where only Trial 3 crossed `0.05`. In R, `TRUE` counts as `1` and `FALSE` as `0`, so `mean(p_vals < 0.05)` gives `0.2`, meaning 1 out of 5 trials (20%) passed.

=== step === quiz
## Put the Loop in Order

Arrange the four steps of a simulation-based power analysis from first to last.

::reorder {"gate":true, "prompt":"Drag the four steps into the order your code executes them.", "ok":"Exact match: fix the true inputs first, simulate one dataset, extract its p-value, then average the pass flags across all repeats.", "no":"Start by choosing the true effect and sample size before generating any fake data, and end by summarizing the saved p-values."}
- Fix the true effect, noise SD, and sample size per arm
- Simulate one fake dataset with random noise
- Run the planned statistical test and store its p-value
- Repeat many times and compute the share below alpha
::hint Counting p-values below alpha only makes sense after the repeated tests finish storing them.

=== step === concept
## Checking 1,000 Simulated Trials

Five trials gave 20%, far too noisy to guide a city budget. Now scale up to 1,000 repeats and compare the result directly against R's built-in formula, `power.t.test()`.

The helper `replicate(1000, { ... })` runs the block inside curly braces 1,000 times and packs the 1,000 p-values into `p_vals`. This repeat-and-count method is called a **Monte Carlo simulation**. In `power.t.test()`, `delta = 6` is the true difference and `sig.level = 0.05` is the `alpha` cutoff.

```r
# Compare 1,000 Monte Carlo trials against power.t.test()
set.seed(42)
p_vals <- replicate(1000, {
  ctrl <- rnorm(50, mean = 120, sd = 15)
  trt  <- rnorm(50, mean = 114, sd = 15)
  t.test(ctrl, trt, var.equal = TRUE)$p.value
})
mean(p_vals < 0.05)
#> [1] 0.507
power.t.test(n = 50, delta = 6, sd = 15, sig.level = 0.05)$power
#> [1] 0.5081451
```

Out of 1,000 simulated winters, `50.7%` detected the 6 kWh cut. The textbook `power.t.test()` formula returns `50.8%`.

On a clean normal t-test with equal variance in both arms, simulation and formula agree to within a tenth of a percentage point.

=== step === quiz
## Predict the Zero-Effect Run

Before trusting any power estimate, run one sanity check: set both arms to the exact same true mean (`120 kWh`), so the true saving is `0 kWh`, and run 1,000 trials with `alpha = 0.05`.

::predict {"correct":2, "gate":true, "code":"ctrl <- rnorm(50, 120, 15); trt <- rnorm(50, 120, 15)", "ok":"Right: when the true effect is zero, a well-calibrated test at alpha = 0.05 should falsely reject about 5% of the time.", "no":"Remember what alpha = 0.05 controls when there is no true difference between the two groups."}
- About 0% of trials return p below 0.05
- About 5% of trials return p below 0.05
- About 50% of trials return p below 0.05
::hint With zero true effect, any rejection below 0.05 is a false alarm controlled directly by alpha.

=== step === concept
## First Check: The Zero-Effect Calibration

Run that zero-effect simulation right now to verify our code produces honest false-alarm rates before adding any real-world twists.

```r
# Null Type I calibration check: true effect is 0 kWh
set.seed(42)
p_null <- replicate(1000, {
  ctrl <- rnorm(50, mean = 120, sd = 15)
  trt  <- rnorm(50, mean = 120, sd = 15)
  t.test(ctrl, trt, var.equal = TRUE)$p.value
})
mean(p_null < 0.05)
#> [1] 0.05
```

Exactly `0.05` (5.0%) of the 1,000 zero-effect trials crossed `p < 0.05`, matching `alpha = 0.05`.

This **Type I calibration check** is your safety net. If a simulation loop prints 12% or 20% false alarms under a zero effect, either the test mismatches the data or the code has a bug, and any power number from that loop cannot be trusted.

=== step === concept
## The Four Levers That Move Power

Now that our baseline (`n = 50` per arm, true cut `delta = 6 kWh`, `sd = 15 kWh`, `sig.level = 0.05`, power `50.8%`) is verified, change one lever at a time to see how each moves power.

Notice `|>` passes the named vector straight into `round(3)` to keep the printout tidy.

```r
# Change one power lever at a time from the 50.8% baseline
c(
  base = power.t.test(n = 50, delta = 6, sd = 15, sig.level = 0.05)$power,
  eff9 = power.t.test(n = 50, delta = 9, sd = 15, sig.level = 0.05)$power,
  sd10 = power.t.test(n = 50, delta = 6, sd = 10, sig.level = 0.05)$power,
  n80  = power.t.test(n = 80, delta = 6, sd = 15, sig.level = 0.05)$power,
  a010 = power.t.test(n = 50, delta = 6, sd = 15, sig.level = 0.10)$power
) |> round(3)
#>  base  eff9  sd10   n80  a010 
#> 0.508 0.844 0.844 0.710 0.634
```

Cutting the noise `sd` from 15 to 10 kWh lifts power from `50.8%` to `84.4%`, the exact same jump as growing the true saving from 6 to 9 kWh. Both improve the signal-to-noise ratio (`delta / sd`) by the same factor (`1.5x`).

Adding homes (`50` to `80` per arm) raises power to `71.0%`, while loosening `alpha` to `0.10` reaches `63.4%` at the price of doubling your false-alarm rate.

=== step === quiz
## Match Each Lever to Its Effect

Match each single change from the city's baseline (`n = 50`, `delta = 6 kWh`, `sd = 15 kWh`, `alpha = 0.05`, power `50.8%`) to what it produces.

::match {"gate":true, "prompt":"Pair each change with its exact outcome.", "pairs":[["Cut noise SD from 15 to 10","Power jumps to 84.4% without adding homes"],["Grow true effect from 6 to 9","Power jumps to 84.4% via stronger signal"],["Raise n from 50 to 80 per arm","Power climbs to 71.0% by shrinking sampling noise"],["Raise alpha from 0.05 to 0.10","Power hits 63.4% but doubles false alarms"]], "ok":"All four matched cleanly. Signal-to-noise changes (delta or sd) move power dramatically, sample size helps steadily, and raising alpha trades away false-alarm control.", "no":"Look back at the trade-off between signal, noise, extra homes, and the false-alarm penalty of raising alpha."}
::hint Raising alpha gives more hits only because it also accepts twice as many false alarms under zero effect.

=== step === concept
## Power Across True Effect Sizes

The interactive chart below shows simulated power (1,000 repeats per bar, using a fresh random seed) for the city's 100-home trial (`n = 50` per arm, `SD = 15 kWh`, `alpha = 0.05`) across true weekly savings from `0` to `10 kWh`.

Switch between `bar` and `line` to see the curve climb: notice `0 kWh` sits near the nominal `5%` false-alarm rate (`4.1%` here), `6 kWh` sits near `51%`, and `10 kWh` crosses `90%`.

The `bar` view is the default so every saving label reads cleanly before clicking Run to draw the `ggplot2` chart. Here `ggplot2` draws this preview chart, while every power simulation in this lesson uses pure base R `stats`.

::widget chart-plotter {"data":[{"x":0,"y":4.1},{"x":2,"y":9.8},{"x":4,"y":25.1},{"x":6,"y":51.2},{"x":8,"y":77.9},{"x":10,"y":90.3}],"geoms":["bar","line"],"x":"saving_kwh","y":"power_pct","code":{"bar":"ggplot(sim_df, aes(factor(saving_kwh), power_pct)) +\n  geom_col(fill = \"#1f7a55\") +\n  ylim(0, 100) +\n  labs(x = \"True saving (kWh/week)\", y = \"Simulated power (%)\")","line":"ggplot(sim_df, aes(saving_kwh, power_pct)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.2) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  ylim(0, 100) +\n  labs(x = \"True saving (kWh/week)\", y = \"Simulated power (%)\")"}}

Notice the steep middle section: moving from `4 kWh` (`25.1%`) to `8 kWh` (`77.9%`) more than triples your chance of spotting the program on the exact same 100 homes.

=== step === tryit
## Practice: Your First Power Simulation

Suppose the energy office strengthens the coaching emails so they save **8 kWh per week** below the `120 kWh` control mean (`n = 50` homes per arm, `sd = 15 kWh`, `alpha = 0.05`).

Fill in the two `____` blanks below to simulate 500 trials and compute the power estimate. Run the code to confirm it lands close to the `8 kWh` bar (`77.9%`) on the previous chart.

```r
# Simulate 500 trials for an 8 kWh/week coaching saving (n = 50/arm, sd = 15)
set.seed(42)
p_vals <- replicate(500, {
  ctrl <- rnorm(50, mean = 120, sd = 15)
  trt  <- rnorm(50, mean = ____, sd = 15)
  t.test(ctrl, trt, var.equal = TRUE)$p.value
})
mean(p_vals < ____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(ctrl|trt|p_vals)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*\\{[^#{}\\n]*(?:#[^\\n]*)?(?:\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*)?[^#{}\\n]*\\}[ \\t]*[)][^#{}\\n]*(?:#[^\\n]*)?(?:\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*(?:#[^\\n]*)?)?$)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_vals[ \\t]*(?:<-|=)[ \\t]*(?:base::)?replicate[ \\t]*[(][ \\t]*500(?:L)?[ \\t]*,[ \\t]*\\{(?:[^#\\n]*(?:#[^\\n]*)?\\n)*(?:[^#\\n]*;)?[ \\t]*(?:return[ \\t]*[(][ \\t]*(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?ctrl[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?trt|(?:x[ \\t]*=[ \\t]*)?trt[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?ctrl)(?:[ \\t]*,[ \\t]*var\\.equal[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]\\$p\\.value[ \\t]*[)]|(?:stats::)?t\\.test[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?ctrl[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?trt|(?:x[ \\t]*=[ \\t]*)?trt[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?ctrl)(?:[ \\t]*,[ \\t]*var\\.equal[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]\\$p\\.value)[ \\t]*(?:(?:;|(?:#[^\\n]*)?\\n)(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*\\}[ \\t]*[)]|\\}[ \\t]*[)])[ \\t]*(?:(?:;|(?:#[^\\n]*)?\\n)(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*|;[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*(?:<=|<)[ \\t]*(?:0?\\.050*)(?![0-9])|(?:0?\\.050*)(?![0-9])[ \\t]*(?:>=|>)[ \\t]*p_vals)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_vals[ \\t]*(?:<=|<)[ \\t]*(?:0?\\.050*)(?![0-9])|(?:0?\\.050*)(?![0-9])[ \\t]*(?:>=|>)[ \\t]*p_vals)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*ctrl[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?50(?:L)?[ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?120(?:\\.0+)?[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?15(?:\\.0+)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*trt[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?50(?:L)?[ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?(?:112(?:\\.0+)?|120(?:\\.0+)?[ \\t]*-[ \\t]*8(?:\\.0+)?)[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?15(?:\\.0+)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! With an 8 kWh saving, 74.4% of the 500 simulated trials fall below alpha = 0.05, close to the 77.9% bar from 1,000 fresh draws.", "no":"Subtract the 8 kWh saving from the 120 kWh control mean for the coached group, and check against the 0.05 alpha cutoff."}
::hint Coaching lowers heating kWh, so subtract 8 from 120.
::hint Use the standard 5% significance level written as a decimal.
::solution
```r
# Simulate 500 trials for an 8 kWh/week coaching saving (n = 50/arm, sd = 15)
set.seed(42)
p_vals <- replicate(500, {
  ctrl <- rnorm(50, mean = 120, sd = 15)
  trt  <- rnorm(50, mean = 112, sd = 15)
  t.test(ctrl, trt, var.equal = TRUE)$p.value
})
mean(p_vals < 0.05)
#> [1] 0.744
```

=== step === concept
## Why Formulas Struggle in Real Trials

::prose-only short three-point bridge introducing the second half of the lesson

You now have the full simulation loop working and matching `power.t.test()`. Now return to the opening trial: the two issues your colleague raised, plus a third city metric that breaks the simple formula:

- Every home already has a prior-month baseline kWh reading (`pre`).
- Roughly 20% of homes stop reporting mid-winter (dropout).
- A second city metric, peak-hour alert counts, has mostly zeros and occasional big spikes.

The four-step simulation loop does not change at all. You only swap in a more realistic data-generation block and the matching analysis test.

=== step === concept
## Twist 1: Using Last Month as a Baseline

Picture two pairs of homes: a drafty house that used `140 kWh` last month and a snug apartment that used `95 kWh` last month. In both pairs, coaching cuts heating by exactly `6 kWh`.

<img src="www/lesson-diagrams/Power-Analysis-by-Simulation-Not-Formula/ancova-noise-shrink.svg" alt="Side-by-side dot comparison showing raw post kWh buried in a 45 kWh house-size gap versus baseline-adjusted change revealing the 6 kWh coaching cut clearly" class="lesson-diagram">

On raw `post` kWh (left), the `45 kWh` gap between drafty and snug homes buries the `6 kWh` cut. Once you compare each home against its own `pre` reading (right), the house-size spread vanishes and the `6 kWh` cut sits cleanly in the open.

In regression, fitting `lm(post ~ trt + pre)` is called **ANCOVA** (analysis of covariance). Here `post` is post-trial kWh and `trt` is now a `0`/`1` group flag (`0` = control, `1` = coached), rather than the coached kWh vector from earlier code blocks. Adjusting for `pre` removes predictable home-to-home variation, shrinking unexplained noise just like the `sd` lever did earlier.

=== step === quiz
## Why ANCOVA Boosts Power

Fill in the two blanks to capture why baseline adjustment helps detect the same 6 kWh cut on the same 100 homes.

::fill-blank {"gate":true, "prompt":"ANCOVA adjusts each home using its ___ usage, shrinking unexplained ___ so the same true effect stands out clearly.", "blanks":["baseline","noise"], "bank":["baseline","noise","future","alpha"], "ok":"Spot on! Controlling for prior-month baseline usage strips out house-size differences and cuts residual noise.", "no":"Think about what prior-month reading you already know before the trial starts, and what shrinks on the right panel of the diagram."}
::hint You can only adjust for a reading measured before coaching begins.

=== step === concept
## Setting Up Correlated Baseline Data

To build a realistic baseline, simulate prior-month usage `pre` (`SD = 12 kWh`) plus independent weekly weather noise (`SD = 9 kWh`).

Independent SDs combine via square-root-of-sum-of-squares (`sqrt(12^2 + 9^2) = 15 kWh`), giving the same `15 kWh` **within-arm** post-trial spread and **within-arm** `pre`-to-`post` baseline correlation `r = 12 / 15 = 0.80` (about `0.78` pooled across both arms because of the `6 kWh` treatment shift).

Here `rep(c(0, 1), each = 50)` repeats `0` fifty times for control homes and `1` fifty times for coached homes. The term `- 6 * trt` subtracts `6 kWh` only for coached homes where `trt == 1`, and `0` for control homes where `trt == 0`. Run one single simulated trial first to inspect the correlation and single-trial `lm()` p-value.

```r
# Run one simulated baseline-adjusted trial and inspect its outputs
set.seed(101)
trt  <- rep(c(0, 1), each = 50)
pre  <- rnorm(100, mean = 120, sd = 12)
post <- pre - 6 * trt + rnorm(100, mean = 0, sd = 9)
round(cor(pre, post), 2)
#> [1] 0.78
round(summary(lm(post ~ trt + pre))$coefficients["trt", "Pr(>|t|)"], 4)
#> [1] 0.0028
```

In this single draw, pooled `cor(pre, post)` is `0.78`, and `summary(...)$coefficients["trt", "Pr(>|t|)"]` extracts the p-value on the coaching row (`0.0028`). Next, repeat that exact trial 600 times.

=== step === concept
## Simulating Raw t-Test vs ANCOVA

Now run that exact baseline-adjusted trial 600 times in a loop and compare raw `t.test(post ~ trt, var.equal = TRUE)` against ANCOVA (`lm(post ~ trt + pre)`) on the exact same 600 random winters.

```r
# Compare raw t-test vs ANCOVA on the exact same 600 simulated trials
set.seed(101)
p_raw <- numeric(600)
p_anc <- numeric(600)
for (i in 1:600) {
  trt  <- rep(c(0, 1), each = 50)
  pre  <- rnorm(100, mean = 120, sd = 12)
  post <- pre - 6 * trt + rnorm(100, mean = 0, sd = 9)
  p_raw[i] <- t.test(post ~ trt, var.equal = TRUE)$p.value
  p_anc[i] <- summary(lm(post ~ trt + pre))$coefficients["trt", "Pr(>|t|)"]
}
c(raw = mean(p_raw < 0.05), ancova = mean(p_anc < 0.05)) |> round(3)
#>    raw ancova 
#>  0.535  0.915
```

Raw `t.test()` catches the 6 kWh cut `53.5%` of the time, matching our `~50.8%` baseline within normal 600-trial sampling wobble. On the exact same 100 homes and 600 winters, ANCOVA jumps to `91.5%`, a 38-point gain purely from including the free baseline meter reading.

=== step === concept
## Checking ANCOVA Calibration

Whenever a simulation jumps by nearly 40 percentage points, check its false-alarm rate under zero effect first. Drop `- 6 * trt` from the formula for `post` and re-run the exact same loop.

```r
# Verify ANCOVA stays calibrated near 5% when true effect is zero
set.seed(101)
p_anc_null <- numeric(600)
for (i in 1:600) {
  trt  <- rep(c(0, 1), each = 50)
  pre  <- rnorm(100, mean = 120, sd = 12)
  post <- pre + rnorm(100, mean = 0, sd = 9)
  p_anc_null[i] <- summary(lm(post ~ trt + pre))$coefficients["trt", "Pr(>|t|)"]
}
round(mean(p_anc_null < 0.05), 3)
#> [1] 0.043
```

With zero true saving, `4.3%` of the 600 trials falsely crossed `0.05` (right around `5%`, within normal sampling wobble for 600 repeats). That confirms the jump to `91.5%` is real precision from removing baseline noise, not a broken test.

=== step === quiz
## Guess Power After 20% Dropout

Your ANCOVA plan currently hits `91.5%` power with all 100 homes reporting (`50` per arm). Now imagine `20%` of homes randomly stop reporting mid-winter, leaving about `80` homes total.

Slide to estimate where ANCOVA power lands.

::slider-guess {"gate":true, "min":40, "max":95, "step":1, "start":65, "answer":84, "tol":6, "label":"Estimated ANCOVA power (%) with 20% dropout", "unit":"%", "ok":"Good eye! With 20% random dropout, power slips from 91.5% into the mid-80s, still strong thanks to baseline adjustment.", "no":"Losing 20% of homes drops you from 100 to roughly 80 homes, which causes a noticeable dip but does not wipe out the ANCOVA advantage."}
::hint Start from 91.5% and expect a drop of roughly 5 to 12 percentage points.

=== step === concept
## Twist 2: Random Mid-Trial Dropout

Simulating random dropout takes one new line: `keep <- rbinom(100, 1, 0.80) == 1`. The function `rbinom(100, 1, 0.80)` flips 100 biased coins that return `1` (stays) with 80% probability and `0` (drops out) with 20% probability.

Adding `== 1` converts the `1`s and `0`s into `TRUE` and `FALSE` so `[keep]` filters homes (indexing with raw `1`/`0` in R repeats element 1 instead of keeping or dropping homes).

Subsetting with `[keep]` keeps only reporting homes, and automatically reflects uneven arm sizes (for example, `37` control homes vs `43` coached homes) in every simulated trial. Note the coefficient row name becomes `"trt[keep]"` when the formula uses `trt[keep]`.

```r
# Add 20% random mid-trial dropout to the ANCOVA simulation
set.seed(101)
p_drop <- numeric(600)
for (i in 1:600) {
  trt  <- rep(c(0, 1), each = 50)
  pre  <- rnorm(100, mean = 120, sd = 12)
  post <- pre - 6 * trt + rnorm(100, mean = 0, sd = 9)
  keep <- rbinom(100, 1, 0.80) == 1
  p_drop[i] <- summary(lm(post[keep] ~ trt[keep] + pre[keep]))$coefficients["trt[keep]", "Pr(>|t|)"]
}
round(mean(p_drop < 0.05), 3)
#> [1] 0.842
```

Random 20% dropout pulls ANCOVA power down from `91.5%` to `84.2%`, a 7.3-point drop. Even with a fifth of homes missing, baseline adjustment keeps power comfortably above 80%.

=== step === concept
## Twist 3: Zero-Heavy Skewed Alert Counts

Finally, add the third twist: the city office also tracks monthly peak-hour alert messages per home. Many homes stay quiet (`0` alerts), while active homes trigger random whole-number bursts drawn with `rpois()`, which generates Poisson counts around an average rate (`2.5` for control, `1.25` for coached).

<img src="www/lesson-diagrams/Power-Analysis-by-Simulation-Not-Formula/zero-heavy-alerts.webp" alt="Six kraft-tan houses in two rows: three have dark slate dials with no alerts, one has a green dial with no alerts, and two with green dials emit stacks of two and four amber dots" data-caption="Muted slate homes always stay silent; active green homes can still stay at zero or fire amber bursts, creating skewed counts." class="lesson-intuition-img">

Multiplying `rbinom(10, 1, 0.4)` (`0` = muted, `1` = active) by `rpois(10, 2.5)` pair-by-pair builds a 10-home batch. Because `rbinom(..., 1, 0.4)` sets roughly `60%` muted (structural) zeros and `rpois()` can also draw `0`, total zeros sit near `63%` for control and `71%` for coached (here 7 of 10 homes are zero).

Overall means are `0.4 * 2.5 = 1.0` alerts for control and `0.4 * 1.25 = 0.5` for coached, a `0.5`-alert cut.

```r
# Preview 10 control homes with structural zeros plus Poisson bursts
set.seed(19)
alerts <- rbinom(10, 1, 0.4) * rpois(10, 2.5)
alerts
#>  [1] 0 0 4 0 0 0 0 0 2 4
```

Look at those 10 homes: 7 of 10 zeros alongside bursts of `2` and `4`. This mix of extra zeros and occasional spikes looks nothing like a smooth bell curve.

=== step === quiz
## Why Are More Than 60% Zero?

In the coached group, `rbinom(10, 1, 0.4)` already mutes about 60% of homes to `0`, and active homes draw from `rpois(10, 1.25)`. Why do roughly 71% of coached homes end up with `0` alerts overall?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! An active home can still draw 0 from rpois(10, 1.25), adding extra zeros on top of the 60% muted homes.", "no":"Think about both factors in the product: the 0/1 mute switch and the Poisson count draw for active homes."}
- Because power.t.test() adds extra zeros when alpha equals 0.05
- Because active homes can also draw 0 from rpois(), adding to the 60% muted zeros
- Because multiplying by 0.4 always rounds active counts down to 0
::hint Ask yourself whether a Poisson count with mean 1.25 can produce the value 0.
::hint Remember total zeros come from muted homes plus any active home whose random count happens to be 0.

=== step === concept
## The Naive Poisson Formula Promise

Suppose an analyst ignores the extra zeros and plugs our alert-count setup (`n = 50` per arm, control mean `1.0`, coached mean `0.5`, so `delta = 0.5`) straight into `power.t.test()`.

For a plain Poisson count with no extra zeros, variance equals the mean, so `SD = sqrt(mean) = sqrt(1.0) = 1.0`. Run the textbook formula to see what power it promises.

```r
# Run a naive Poisson-shortcut power formula assuming SD = 1.0
round(power.t.test(n = 50, delta = 0.5, sd = 1.0, sig.level = 0.05)$power, 3)
#> [1] 0.697
```

The naive formula promises `69.7%` power. Next, test whether that promise survives when we simulate the actual zero-heavy alert counts.

=== step === concept
## Naive Formula vs Skewed Reality

Simulate 1,000 trials of those exact zero-heavy alert counts using default Welch `t.test()` (which allows unequal spreads in the two arms), plus a zero-effect calibration check (`null_fp`, the null false-positive rate).

```r
# Simulate zero-heavy skewed alert counts plus null check
set.seed(42)
p_alerts <- replicate(1000, {
  ctrl <- rbinom(50, 1, 0.4) * rpois(50, 2.5)
  trt  <- rbinom(50, 1, 0.4) * rpois(50, 1.25)
  t.test(ctrl, trt)$p.value
})
set.seed(42)
p_null <- replicate(1000, {
  ctrl <- rbinom(50, 1, 0.4) * rpois(50, 2.5)
  trt  <- rbinom(50, 1, 0.4) * rpois(50, 2.5)
  t.test(ctrl, trt)$p.value
})
c(power = mean(p_alerts < 0.05), null_fp = mean(p_null < 0.05)) |> round(3)
#>   power null_fp 
#>   0.494   0.049
```

Actual power collapses to `49.4%`, over `20 percentage points` below the `69.7%` the naive formula promised, while the null check stays calibrated at `4.9%`.

To see why, check each arm's true SD across `10,000` simulated homes:

```r
# Estimate each arm's true SD from 10,000 simulated homes
set.seed(42)
c(sd_ctrl = sd(rbinom(10000, 1, 0.4) * rpois(10000, 2.5)),
  sd_trt  = sd(rbinom(10000, 1, 0.4) * rpois(10000, 1.25))) |> round(2)
#> sd_ctrl  sd_trt 
#>    1.58    0.94
```

Mixing extra zeros with bursts of alerts pushes the control SD up to `1.58` (well above the naive `1.0`) and leaves the coached SD smaller at `0.94` (which is why default Welch `t.test()` handles unequal spreads). Simulating the real count process caught the shortfall before the city committed to 100 homes.

=== step === quiz
## What Breaks Textbook Power Formulas?

Select every situation where simulating the real trial beats plugging rough numbers into `power.t.test()`.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Correct! All three real-world twists change noise, arm sizes, or variance shape in ways standard power.t.test() misses.", "no":"Look for every case that adds a baseline covariate, loses observations mid-trial, or bends away from equal-variance normal data."}
- Adjusting for a strong prior-month baseline using ANCOVA
- Losing 20% of homes to random mid-trial dropout
- Tracking zero-heavy alert counts with unequal spread per arm
- Running a clean equal-variance normal two-sample t-test with no missing data
::hint One option describes the exact ideal case where power.t.test() and simulation match almost identically.

=== step === tryit
## Practice: Add 30% Dropout

Your office worries winter storm outages could push dropout from `20%` up to `30%`.

Fill in the two `____` blanks below to simulate `400` ANCOVA trials under `30%` dropout and compute power at `alpha = 0.05`.

```r
# Simulate 400 ANCOVA trials with 30% random mid-trial dropout
set.seed(101)
p_drop <- numeric(400)
for (i in 1:400) {
  trt  <- rep(c(0, 1), each = 50)
  pre  <- rnorm(100, mean = 120, sd = 12)
  post <- pre - 6 * trt + rnorm(100, mean = 0, sd = 9)
  keep <- rbinom(100, 1, ____) == 1
  p_drop[i] <- summary(lm(post[keep] ~ trt[keep] + pre[keep]))$coefficients["trt[keep]", "Pr(>|t|)"]
}
mean(p_drop < ____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(keep|p_drop)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*\\{[^#{}\\n]*(?:#[^\\n]*)?(?:\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*)?[^#{}\\n]*\\}[^#{}\\n]*(?:#[^\\n]*)?(?:\\n(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*(?:#[^\\n]*)?)?$)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_drop[ \\t]*(?:<-|=)[ \\t]*(?:base::)?numeric[ \\t]*[(][ \\t]*400(?:L)?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*(?:1(?:L)?:400(?:L)?|(?:base::)?seq_len[ \\t]*[(][ \\t]*400(?:L)?[ \\t]*[)])[ \\t]*[)][ \\t]*\\{(?:[^#\\n]*(?:#[^\\n]*)?\\n)*(?:[^#\\n]*;)?[ \\t]*p_drop\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*post\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*~[ \\t]*(?:trt\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\+[ \\t]*pre\\x5B[ \\t]*keep[ \\t]*\\x5D|pre\\x5B[ \\t]*keep[ \\t]*\\x5D[ \\t]*\\+[ \\t]*trt\\x5B[ \\t]*keep[ \\t]*\\x5D)[ \\t]*[)][ \\t]*[)][ \\t]*\\$coefficients\\x5B[ \\t]*[\"']trt\\x5Bkeep\\x5D[\"'][ \\t]*,[ \\t]*[\"']Pr[(]>\\|t\\|[)][\"'][ \\t]*\\x5D[ \\t]*(?:(?:;|(?:#[^\\n]*)?\\n)(?:[^#{}\\n]*(?:#[^\\n]*)?\\n)*[^#{}\\n]*\\}|\\})[ \\t]*(?:(?:;|(?:#[^\\n]*)?\\n)(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*|;[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_drop[ \\t]*(?:<=|<)[ \\t]*(?:0?\\.050*)(?![0-9])|(?:0?\\.050*)(?![0-9])[ \\t]*(?:>=|>)[ \\t]*p_drop)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*(?:p_drop[ \\t]*(?:<=|<)[ \\t]*(?:0?\\.050*)(?![0-9])|(?:0?\\.050*)(?![0-9])[ \\t]*(?:>=|>)[ \\t]*p_drop)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*keep[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?100(?:L)?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?1(?:L)?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?(?:0?\\.70*|1[ \\t]*-[ \\t]*0?\\.30*)(?![0-9])[ \\t]*[)][ \\t]*==[ \\t]*(?:1(?:L)?|TRUE|T)|(?:1(?:L)?|TRUE|T)[ \\t]*==[ \\t]*(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?100(?:L)?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?1(?:L)?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?(?:0?\\.70*|1[ \\t]*-[ \\t]*0?\\.30*)(?![0-9])[ \\t]*[)]|(?:base::)?as\\.logical[ \\t]*[(][ \\t]*(?:stats::)?rbinom[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?100(?:L)?[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?1(?:L)?[ \\t]*,[ \\t]*(?:prob[ \\t]*=[ \\t]*)?(?:0?\\.70*|1[ \\t]*-[ \\t]*0?\\.30*)(?![0-9])[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Even at 30% random dropout, ANCOVA power holds near 79.5% (about 5 points below the 20% dropout case).", "no":"Remember keep is the probability of staying (1 minus 0.30 dropout), and compare p_drop against the 0.05 alpha cutoff."}
::hint If 30% of homes drop out, 70% stay in the study.
::hint Pass 0.05 as the significance threshold inside mean().
::solution
```r
# Simulate 400 ANCOVA trials with 30% random mid-trial dropout
set.seed(101)
p_drop <- numeric(400)
for (i in 1:400) {
  trt  <- rep(c(0, 1), each = 50)
  pre  <- rnorm(100, mean = 120, sd = 12)
  post <- pre - 6 * trt + rnorm(100, mean = 0, sd = 9)
  keep <- rbinom(100, 1, 0.70) == 1
  p_drop[i] <- summary(lm(post[keep] ~ trt[keep] + pre[keep]))$coefficients["trt[keep]", "Pr(>|t|)"]
}
mean(p_drop < 0.05)
#> [1] 0.795
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: power.t.test](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/power.t.test.html)
- [R Documentation: t.test](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/t.test.html)
- [R Documentation: lm (Fitting Linear Models)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/lm.html)
- [Daniel Lakens: Improving Your Statistical Inferences, Chapter 8 (Sample Size Justification)](https://lakens.github.io/statistical_inferences/08-samplesizejustification.html)

=== step === complete
## What You Can Now Do

You can build a reusable base R Monte Carlo power simulation (`simulate -> test -> mean(p < 0.05)`), confirm it matches `power.t.test()` on clean normal data, verify its false-alarm rate under zero effect, and explain how effect size, noise SD, sample size, and alpha shift power.

You also extended that exact same loop to three real-world trial twists that standard formulas miss: ANCOVA baseline covariate adjustment (`lm(post ~ trt + pre)`), random mid-trial dropout (`rbinom()`), and zero-heavy skewed count outcomes (`rbinom()` paired with `rpois()`).
