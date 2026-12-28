---
title: "Intervention Analysis and Interrupted Time Series: Intervention analysis for a known event"
description: "Learn how to code step, pulse, and ramp intervention regressors in base R and estimate event shifts honestly with autocorrelated errors using stats::arima()."
catalog_blurb: "Test whether a known event shifted a time series honestly."
post_type: "LESSON"
curriculum_id: "5.140.1"
course_id: "ts-intervention"
course_title: "Intervention, Causal Impact, and Anomaly Detection"
course_lesson: 1
course_total: 5
course_landing: "Intervention-Causal-Impact-and-Anomaly-Detection-Course.html"
course_prev: ""
course_next: "Causal-Impact-of-an-Event.html"
lesson_access: "free"
target_minutes: "15"
mathjax: false
webr: true
---

=== step === cover
## Intervention analysis for a known event

<img src="www/lesson-scenes/Intervention-Analysis-and-Interrupted-Time-Series.webp" alt="A compact charcoal smartphone displaying an emerald SMS message bubble perched on a vertical dashed dividing gate while a rolling wave of kraft-tan and amber clinic appointment cards rises and dips smoothly across the boundary" class="lesson-scene-img">

A neighborhood outpatient clinic turns on automated SMS appointment reminders on Day 61. Across 120 weekdays, completed visits average 76.5 per day before the switch and 80.9 per day after.

A standard `lm()` comparison reports a +4.4 visit jump with `t = 4.6`, and the manager wants to roll the reminders out to five more clinics. One catch: daily visits drift up and down in multi-week waves, so yesterday's high day pulls today's count up too.

How do you code a known launch date into R, and test whether the jump is real once that day-to-day drift is accounted for?

=== step === concept
## See the 120 days before modeling

Before writing a model, look at the timeline. Here are the clinic's 120 weekdays grouped into twelve 10-day windows, with the Day 61 launch sitting right between window 6 and window 7.

::widget chart-plotter {"geoms":["bar","line"],"x":"window","y":"avg_visits","data":[{"x":1,"y":78.4},{"x":2,"y":79.7},{"x":3,"y":74.1},{"x":4,"y":72.8},{"x":5,"y":72.1},{"x":6,"y":81.8},{"x":7,"y":80.5},{"x":8,"y":76.4},{"x":9,"y":79.8},{"x":10,"y":80.8},{"x":11,"y":82.1},{"x":12,"y":85.9}],"code":{"bar":"ggplot(visits_df, aes(factor(window), avg_visits)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_vline(xintercept = 6.5, linetype = \"dashed\")","line":"ggplot(visits_df, aes(window, avg_visits)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_vline(xintercept = 6.5, linetype = \"dashed\")"}}

Toggle between `bar` and `line` to inspect the twelve windows. Switching to line makes the dip across windows 3 to 5 and climb into window 6 stand out right before Day 61; click **Run this chart** to add the dashed launch line.

Windows 1 to 6 average 76.5 visits and windows 7 to 12 average 80.9, yet visits already climbed from window 5 (72.1) to window 6 (81.8) right before Day 61.

=== step === quiz
## Spot the pattern in the timeline

Based on the twelve 10-day windows around Day 61, why should you hesitate before crediting SMS reminders for the +4.4 visit jump?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Window 6 climbed to 81.8 before Day 61, and the whole series moves in multi-week waves, so a raw before-and-after gap mixes any real effect with natural drift.", "no":"Look closely at windows 3 to 6 right before Day 61: the counts dip low and then rise back up before the reminders ever switched on."}
- Two 60-day halves cannot be averaged when counts are whole numbers.
- Visits were already climbing in window 6 (81.8) and wandering in multi-week waves.
- You need at least 1,000 weekdays before R can compute a group difference.
::hint Compare window 5 (72.1) with window 6 (81.8) right before Day 61 (between windows 6 and 7).
::hint Ask whether window 7 (80.5) actually looks higher than window 6 (81.8).

=== step === concept
## Turn a known date into 0s and 1s

To test an event in R, you first translate its known date `t0` into a numeric column called an **intervention regressor**. Start small with 8 days and an event starting on Day 5 (`t0 <- 5`).

```r
# Build a step regressor that flips from 0 to 1 on Day 5
d <- 1:8
t0 <- 5
step <- ifelse(d >= t0, 1, 0)
data.frame(day = d, step = step)
#>   day step
#> 1   1    0
#> 2   2    0
#> 3   3    0
#> 4   4    0
#> 5   5    1
#> 6   6    1
#> 7   7    1
#> 8   8    1
```

This 0-then-1 switch is a **step regressor**. Because it turns on at `t0` and stays at `1`, its coefficient estimates a permanent level shift. Comparing a series before and after a coded, known date like this is called an **interrupted time series** analysis.

=== step === concept
## Three shapes for three kinds of events

Not every event acts like a permanent light switch. A one-day snowstorm disappears tomorrow, while a word-of-mouth rollout builds steadily over time. Each real-world pattern gets its own regressor shape:

<img src="www/lesson-diagrams/Intervention-Analysis-and-Interrupted-Time-Series/shape-comparison.svg" alt="Stacked diagram comparing step (0,0,0,0,1,1,1,1), pulse (0,0,0,0,1,0,0,0), and ramp (0,0,0,0,1,2,3,4) regressors across Days 1 to 8 with dashed line at t0 = 5" class="lesson-diagram">

```r
# Build step, pulse, and ramp regressors for an event on Day 5
d <- 1:8
t0 <- 5
step  <- ifelse(d >= t0, 1, 0)
pulse <- ifelse(d == t0, 1, 0)
ramp  <- pmax(0, d - t0 + 1)
data.frame(day = d, step = step, pulse = pulse, ramp = ramp)
#>   day step pulse ramp
#> 1   1    0     0    0
#> 2   2    0     0    0
#> 3   3    0     0    0
#> 4   4    0     0    0
#> 5   5    1     1    1
#> 6   6    1     0    2
#> 7   7    1     0    3
#> 8   8    1     0    4
```

- **Step** (`ifelse(d >= t0, 1, 0)`): permanent level shift starting on `t0`.
- **Pulse** (`ifelse(d == t0, 1, 0)`): one-period spike or dip occurring only on `t0`.
- **Ramp** (`pmax(0, d - t0 + 1)`): gradual slope change whose column grows by 1 each day from `t0` onward (so its coefficient is the daily change). Adding `+ 1` makes the ramp equal `1` right on `t0` instead of waiting until Day 6.

=== step === quiz
## Match each real event to its shape

Pair each clinic event with the regressor shape that matches how long its effect lasts.

::match {"gate":true, "prompt":"Match each event to its regressor shape.", "pairs":[["Automated SMS reminders stay on permanently","Step (0, 0, 1, 1, 1)"],["A power outage closes half the clinic on Day 30 only","Pulse (0, 0, 1, 0, 0)"],["Steady sign-ups add extra bookings each day after launch","Ramp (0, 0, 1, 2, 3)"]], "ok":"Exact match. Use a step for permanent shifts, a pulse for single-period shocks, and a ramp when the effect grows linearly over time.", "no":"Focus on what happens the day after the event: stays flat at 1 (step), drops straight back to 0 (pulse), or keeps climbing 1, 2, 3 (ramp)."}
::hint A one-day outage only hits one observation, so its regressor should only be 1 once.
::hint A ramp counts how many days have elapsed since the launch began, starting at 1 on launch day.

=== step === tryit
## Build a pulse and a ramp regressor

Suppose the clinic records 120 weekdays (`day <- 1:120`). A snowstorm hits **only on Day 40**, and a separate patient portal gradually grows **starting on Day 61** (with `ramp` equal to `1` on Day 61). Replace both `____` blanks using `ifelse()` and `pmax()`.

```r
# Build a Day 40 snowstorm pulse and a Day 61 gradual rollout ramp
day <- 1:120
pulse <- ____
ramp <- ____
sum(pulse)
tail(ramp, 3)
```

::check {"regex":"^(?=[\\s\\S]*\\bday\\b)(?=[\\s\\S]*\\bpulse\\b)(?=[\\s\\S]*\\bramp\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*day[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pulse[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pulse[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ramp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ramp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pulse[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bday\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ramp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bday\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*day[ \\t]*(?:<-|=)[ \\t]*(?:(?:1L?:120L?|(?:base::)?c\\s*[(]\\s*1L?:120L?\\s*[)]|(?:base::)?seq_len\\s*[(]\\s*120L?\\s*[)]|(?:base::)?seq\\s*[(]\\s*(?:from\\s*=\\s*)?1L?,\\s*(?:to\\s*=\\s*)?120L?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pulse[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:day\\s*==\\s*40L?|40L?\\s*==\\s*day),\\s*(?:yes\\s*=\\s*)?1(?:L|[.]0)?,\\s*(?:no\\s*=\\s*)?0(?:L|[.]0)?\\s*[)]|(?:(?:base::)?as[.](?:numeric|integer)\\s*[(]\\s*(?:day\\s*==\\s*40L?|40L?\\s*==\\s*day)\\s*[)](?:\\s*[*]\\s*1(?:L|[.]0)?)?|1(?:L|[.]0)?\\s*[*]\\s*(?:base::)?as[.](?:numeric|integer)\\s*[(]\\s*(?:day\\s*==\\s*40L?|40L?\\s*==\\s*day)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ramp[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?pmax\\s*[(]\\s*(?:0(?:L|[.]0)?,\\s*(?:(?:day\\s*-\\s*60L?|day\\s*-\\s*61L?\\s*[+]\\s*1L?|[(]\\s*day\\s*-\\s*61L?\\s*[)]\\s*[+]\\s*1L?|day\\s*-\\s*[(]\\s*61L?\\s*-\\s*1L?\\s*[)]|1L?\\s*[+]\\s*day\\s*-\\s*61L?))|(?:(?:day\\s*-\\s*60L?|day\\s*-\\s*61L?\\s*[+]\\s*1L?|[(]\\s*day\\s*-\\s*61L?\\s*[)]\\s*[+]\\s*1L?|day\\s*-\\s*[(]\\s*61L?\\s*-\\s*1L?\\s*[)]|1L?\\s*[+]\\s*day\\s*-\\s*61L?)),\\s*0(?:L|[.]0)?)\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:day\\s*>=\\s*61L?|day\\s*>\\s*60L?|61L?\\s*<=\\s*day|60L?\\s*<\\s*day),\\s*(?:yes\\s*=\\s*)?(?:(?:day\\s*-\\s*60L?|day\\s*-\\s*61L?\\s*[+]\\s*1L?|[(]\\s*day\\s*-\\s*61L?\\s*[)]\\s*[+]\\s*1L?|day\\s*-\\s*[(]\\s*61L?\\s*-\\s*1L?\\s*[)]|1L?\\s*[+]\\s*day\\s*-\\s*61L?)),\\s*(?:no\\s*=\\s*)?0(?:L|[.]0)?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:day\\s*<\\s*61L?|day\\s*<=\\s*60L?|61L?\\s*>\\s*day|60L?\\s*>=\\s*day),\\s*(?:yes\\s*=\\s*)?0(?:L|[.]0)?,\\s*(?:no\\s*=\\s*)?(?:(?:day\\s*-\\s*60L?|day\\s*-\\s*61L?\\s*[+]\\s*1L?|[(]\\s*day\\s*-\\s*61L?\\s*[)]\\s*[+]\\s*1L?|day\\s*-\\s*[(]\\s*61L?\\s*-\\s*1L?\\s*[)]|1L?\\s*[+]\\s*day\\s*-\\s*61L?))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. sum(pulse) is 1 (Day 40 alone), and tail(ramp, 3) ends at 58, 59, 60 (60 active days starting on Day 61).", "no":"Check both dates and operators: use == 40 for the one-day pulse, and pmax(0, day - 61 + 1) so the ramp equals 1 on Day 61 and 60 on Day 120."}
::hint For the snowstorm pulse, write `ifelse(day == 40, 1, 0)` so only Day 40 gets a 1.
::hint For the gradual ramp starting at 1 on Day 61, write `pmax(0, day - 61 + 1)` (which equals `pmax(0, day - 60)`).
::solution
```r
# Build a Day 40 snowstorm pulse and a Day 61 gradual rollout ramp
day <- 1:120
pulse <- ifelse(day == 40, 1, 0)
ramp <- pmax(0, day - 61 + 1)
sum(pulse)
tail(ramp, 3)
#> [1] 1
#> [1] 58 59 60
```

=== step === concept
## What naive lm() reports on Day 61

Behind the scenes, that clinic timeline was simulated with zero true SMS boost and AR(1) carryover (`ar = 0.75`). Recreate it in R so you have a known ground truth to test whether naive `lm()` gets fooled.

Below, `arima.sim(list(ar = 0.75), n = 120, sd = 4)` simulates 120 days of AR(1) carryover (`ar = 0.75`) with daily random shocks (SD 4) around `80`. Next, `as.numeric()` turns that time-series object into a plain vector, and `confint()` returns the 95% confidence interval.

```r
# Simulate 120 weekdays of clinic visits and fit a naive lm() step model
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_lm <- lm(visits ~ step)
round(summary(fit_lm)$coefficients, 4)
#>             Estimate Std. Error  t value Pr(>|t|)
#> (Intercept)  76.4833     0.6808 112.3422        0
#> step          4.4333     0.9628   4.6046        0
round(confint(fit_lm)["step", ], 2)
#>  2.5 % 97.5 % 
#>   2.53   6.34
```

`lm()` reports a jump of `4.43` extra visits per day with a tiny standard error (`0.96`), a huge `t = 4.60`, and a 95% confidence interval from `2.53` to `6.34`. (`Pr(>|t|)` displays as `0` only because of `round(..., 4)`; exact `p = 1.05e-05`.) On the surface, it looks like a slam dunk.

=== step === concept
## Check the residuals before trusting t = 4.6

Ordinary `lm()` treats all 120 weekdays as 120 independent draws. Before trusting `t = 4.60`, check whether each day's leftover error (**residual**) correlates with the days right before it. Pass `plot = FALSE` to `acf(residuals(fit_lm), plot = FALSE)` to print the ACF numbers without drawing a chart.

```r
# Check autocorrelation in naive lm() residuals for lags 1 to 5
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_lm <- lm(visits ~ step)
round(acf(residuals(fit_lm), plot = FALSE)$acf[2:6], 2)
#> [1] 0.70 0.45 0.30 0.21 0.15
round(1.96 / sqrt(length(visits)), 3)
#> [1] 0.179
```

Here `+/- 1.96 / sqrt(n)` is the approximate 95% bound on a white-noise sample autocorrelation (`+/- 0.179` for `n = 120`).

Look at lag 1 (`$acf[2]` skips lag 0, which is always `1`): yesterday's residual correlates `0.70` with today's. Lags 1 to 4 all fall outside `+/- 0.179`, the band where the autocorrelations of uncorrelated residuals stay about 95% of the time.

=== step === concept
## Why carryover shrinks the effective sample size

Why does a lag-1 autocorrelation of 0.70 shrink naive `lm()`'s standard error?

When neighboring days echo each other, 120 correlated days carry far less fresh information than 120 independent days. Let `n` be the series length (`120` days) and `r` be the lag-1 autocorrelation. For a sample mean under AR(1) carryover, the **effective sample size** rule of thumb is `n * (1 - r) / (1 + r)`.

| Lag-1 autocorrelation `r` | Formula | Effective independent observations |
|---|---|---:|
| `r = 0` | `120 * (1 - 0) / (1 + 0)` | 120 |
| `r = 0.70` | `120 * (1 - 0.70) / (1 + 0.70)` | about 21 |

At `r = 0.70`, those 120 weekdays behave like roughly `21` independent observations, not `120`. Naive `lm()` treats them as `120` fresh draws and shrinks the standard error unfairly (because standard errors shrink as sample size grows).

=== step === quiz
## Connect autocorrelation to the inflated t

Complete the sentence summarizing why naive `lm()` overstates evidence on drifting time series.

::fill-blank {"gate":true, "prompt":"When residuals stay positively ___ from one day to the next, naive lm() ___ the standard error and inflates the ___.", "blanks":["correlated","shrinks","t-statistic"], "bank":["correlated","independent","shrinks","widens","t-statistic","baseline"], "ok":"Spot on. Positive autocorrelation makes neighboring rows repeat information, so lm() shrinks the standard error and inflates estimate / SE.", "no":"Think about the direction of the mistake: when lag-1 ACF is +0.70, consecutive days share information, so lm() becomes overconfident rather than cautious."}
::hint Remember lag-1 residual ACF was 0.70, far above the 0.179 white-noise cutoff.
::hint A smaller denominator in estimate / SE pushes the test statistic upward.

=== step === concept
## Fit the same step with AR(1) errors

To estimate the Day 61 step honestly, switch from `lm()` to base R's `stats::arima()`. Pass `order = c(1, 0, 0)` so the model allows an AR(1) error where yesterday's error feeds into today's, and pass `xreg = step` for the event regressor.

If you already use the `forecast` package, `forecast::Arima()` is a popular convenience wrapper that adds extra drift options, while `stats::arima()` needs zero extra packages.

```r
# Fit the same Day 61 step shift with AR(1) errors using stats::arima()
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_ar <- stats::arima(visits, order = c(1, 0, 0), xreg = step)
fit_ar
#> 
#> Call:
#> stats::arima(x = visits, order = c(1, 0, 0), xreg = step)
#> 
#> Coefficients:
#>          ar1  intercept    step
#>       0.7205    77.4268  2.9821
#> s.e.  0.0672     1.6225  2.1823
#> 
#> sigma^2 estimated as 13.58:  log likelihood = -327.16,  aic = 662.31
```

`ar1` captures the strong day-to-day carryover (`0.7205`), and the `step` standard error jumps from naive `lm()`'s `0.96` to `2.1823`. Accounting for the upward wave carrying into Day 61 also absorbs part of the apparent jump, trimming `step` itself from naive `lm()`'s `4.43` down to `2.9821`.

=== step === concept
## Compute the honest z-statistic and p-value

Unlike `lm()`, `stats::arima()` omits a `z`/`p` table, so we pull three pieces out in R:

- `sqrt(diag(vcov(fit_ar)))` pulls each coefficient's standard error from the variance-covariance matrix (whose diagonal holds each coefficient's variance).
- `as.numeric()` strips the `"step"` label so the printed column names stay clean.
- `2 * pnorm(-abs(z))` computes the two-sided normal p-value by doubling the lower tail beyond `-|z|`.

```r
# Compute the AR(1) z-statistic and two-sided p-value
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_ar <- stats::arima(visits, order = c(1, 0, 0), xreg = step)
est <- as.numeric(coef(fit_ar)["step"])
se <- as.numeric(sqrt(diag(vcov(fit_ar)))["step"])
z <- est / se
p <- 2 * pnorm(-abs(z))
round(c(estimate = est, se = se, z = z, p = p), 4)
#> estimate       se        z        p
#>   2.9821   2.1823   1.3665   0.1718
```

Dividing `2.9821 / 2.1823` gives `z = 1.37` (`p = 0.1718`), falling short of `|z| = 1.96`.

=== step === concept
## Build the 95% confidence interval

Now turn `est = 2.9821` and `se = 2.1823` into a 95% confidence interval. With a large-sample normal approximation, **1.96** is the 95% multiplier, giving `est +/- 1.96 * se`.

```r
# Build the 95% confidence interval around the AR(1) step estimate
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_ar <- stats::arima(visits, order = c(1, 0, 0), xreg = step)
est <- as.numeric(coef(fit_ar)["step"])
se <- as.numeric(sqrt(diag(vcov(fit_ar)))["step"])
round(c(low = est - 1.96 * se, high = est + 1.96 * se), 2)
#>   low  high
#> -1.30  7.26
```

In plain clinic terms, the 95% interval `[-1.30, 7.26]` crosses `0`: the data are consistent with a slight drop, no change, or a strong lift, so there is no statistically significant evidence of a real lift (you cannot rule out drift alone).

=== step === quiz
## Check the honest z-statistic

Suppose a second clinic fits `arima(y, order = c(1, 0, 0), xreg = step)` and gets `step = 3.9` with `s.e. = 1.5`. Drag the slider to the resulting `z`-statistic (`estimate / SE`).

::slider-guess {"gate":true, "min":0, "max":5, "step":0.1, "start":1.0, "answer":2.6, "tol":0.2, "label":"z-statistic for estimate = 3.9 and SE = 1.5", "unit":"", "ok":"Correct! 3.9 / 1.5 = 2.6, which clears 1.96.", "no":"Divide the step estimate (3.9) by its standard error (1.5)."}
::hint Estimate divided by SE: try `3.9 / 1.5` in your head (`3.0 / 1.5 = 2.0`, plus `0.9 / 1.5`).
::hint `0.9 / 1.5` is `0.6`, so add `0.6` to `2.0`.

=== step === concept
## Watch the uncertainty bar more than double

Placing the two models side by side reveals the entire story at a glance. `lm()` builds its interval from a `t` distribution (`df = 118`), while `arima()` uses the large-sample normal `+/- 1.96 times SE`.

<img src="www/lesson-diagrams/Intervention-Analysis-and-Interrupted-Time-Series/ols-vs-arima-se.svg" alt="Horizontal confidence interval comparison showing naive lm at +4.43 [+2.53, +6.34] missing zero and AR(1) arima at +2.98 [-1.30, +7.26] crossing zero" class="lesson-diagram">

| Model | Estimate | Std. Error | Test stat | 95% CI | Lag-1 resid. ACF |
|---|---:|---:|---:|---:|---:|
| Naive `lm()` | +4.43 | 0.96 | `t = 4.60` | `[+2.53, +6.34]` | 0.70 |
| AR(1) `arima()` | +2.98 | 2.18 | `z = 1.37` | `[-1.30, +7.26]` | Check next |

The AR(1) standard error is **2.27 times as large**. Remember these 120 clinic days were simulated with **zero true SMS effect** and an AR(1) carryover of `0.75`.

Naive `lm()` fabricated a fake alarm (`p = 1.05e-05`). By contrast, `arima()` recovers the honest verdict (`p = 0.1718`), with the 95% interval still spanning `-1.30` to `+7.26` visits.

=== step === quiz
## Predict the AR(1) residual check

After fitting `fit_ar <- arima(visits, order = c(1, 0, 0), xreg = step)` on the clinic series where `ar1 = 0.72`, what should the lag-1 residual autocorrelation look like?

::predict {"correct":2, "gate":true, "code":"acf(residuals(fit_ar), plot = FALSE)$acf[2]", "ok":"Right. Because the AR(1) term already models yesterday's carryover, the leftover errors (residuals) should behave like white noise near 0 (inside +/- 0.179).", "no":"Remember what the AR(1) error term did: it extracted the 0.72 day-to-day dependence so the remaining residuals no longer repeat each other."}
- Still near `0.72`, because the `step` regressor itself did not change.
- Close to `0` (inside `+/- 0.179`), because AR(1) absorbed yesterday's carryover.
- Close to `-0.72`, because `arima()` flips the sign of earlier residuals.
::hint In `arima()`, `residuals(fit_ar)` gives the leftover errors (residuals) after removing both `step` and the AR(1) carryover.
::hint A well-specified time-series model leaves little predictable pattern behind.

=== step === concept
## Confirm residuals are clean with acf()

Never skip the residual check after refitting. Inspect lags 1 through 20 against the 95% white-noise bound (`+/- 1.96 / sqrt(n)` = `+/- 0.179`).

```r
# Confirm AR(1) residuals sit inside the 95% white-noise band
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
visits <- round(80 + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_ar <- arima(visits, order = c(1, 0, 0), xreg = step)
lags <- acf(residuals(fit_ar), plot = FALSE)$acf[2:21]
round(lags[1:5], 2)
#> [1]  0.06 -0.05 -0.04  0.00 -0.01
round(max(abs(lags)), 3)
#> [1] 0.111
round(1.96 / sqrt(length(visits)), 3)
#> [1] 0.179
```

Lag-1 autocorrelation dropped from `0.70` all the way down to `0.06`, and even the largest spike across all 20 lags (`0.111`) sits comfortably inside `+/- 0.179`. That clean ACF lets you trust the AR(1) standard error and `z`-statistic. If large spikes remained, you would try a richer `order` before reporting `z`.

=== step === quiz
## Put the intervention workflow in order

Arrange the four steps of an honest interrupted time series check from first to last.

::reorder {"gate":true, "prompt":"Drag the steps into the order you should run them.", "ok":"Clean workflow: look at the series and event shape, encode the regressor, fit with autocorrelated errors, then verify clean residuals before reading z.", "no":"Start by inspecting the data and picking the event shape, and finish by checking whether residuals are clean."}
- Plot the timeline and choose step, pulse, or ramp for the event.
- Build the numeric regressor vector for the known date t0.
- Fit arima(y, order = c(1, 0, 0), xreg = ...) to model AR(1) errors.
- Check acf(residuals(fit)) before interpreting the z-statistic.
::hint You cannot pass `xreg` to `arima()` before building the regressor vector.
::hint You should only trust the `z`-statistic after confirming the residuals have no leftover autocorrelation.

=== step === tryit
## Fit the AR(1) intervention model yourself

Now try a different clinic with 100 weekdays and a Day 51 launch that actually added **+6 visits per day** (`ar = 0.65`). Naive `lm()` gave `SE = 0.84` and lag-1 residual ACF `0.63`. Fill in both `____` blanks to fit an AR(1) model with `step` as `xreg` and check whether a genuinely large effect still clears `|z| = 1.96`.

```r
# Fit an AR(1) intervention model for the Day 51 launch, then inspect residuals
set.seed(78)
day <- 1:100
step <- ifelse(day >= 51, 1, 0)
visits <- round(80 + 6 * step + as.numeric(arima.sim(list(ar = 0.65), n = 100, sd = 3)))

fit_ar <- arima(visits, order = c(____, 0, 0), xreg = ____)
round(coef(fit_ar)["step"], 2)
round(sqrt(diag(vcov(fit_ar)))["step"], 2)
round(coef(fit_ar)["step"] / sqrt(diag(vcov(fit_ar)))["step"], 2)
round(acf(residuals(fit_ar), plot = FALSE)$acf[2], 2)
```

::check {"regex":"^(?=[\\s\\S]*\\bday\\b)(?=[\\s\\S]*\\bstep\\b)(?=[\\s\\S]*\\bvisits\\b)(?=[\\s\\S]*\\bfit_ar\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*day[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*step[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*step[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*visits[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*visits[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*step[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bday\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*visits[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bstep\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*step[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bvisits\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*visits[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bstep\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*step[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*day[ \\t]*(?:<-|=)[ \\t]*(?:(?:1L?:100L?|(?:base::)?c\\s*[(]\\s*1L?:100L?\\s*[)]|(?:base::)?seq_len\\s*[(]\\s*100L?\\s*[)]|(?:base::)?seq\\s*[(]\\s*(?:from\\s*=\\s*)?1L?,\\s*(?:to\\s*=\\s*)?100L?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*step[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:day\\s*>=\\s*51L?|day\\s*>\\s*50L?|51L?\\s*<=\\s*day|50L?\\s*<\\s*day),\\s*(?:yes\\s*=\\s*)?1(?:L|[.]0)?,\\s*(?:no\\s*=\\s*)?0(?:L|[.]0)?\\s*[)]|(?:base::)?as[.](?:numeric|integer)\\s*[(]\\s*(?:day\\s*>=\\s*51L?|day\\s*>\\s*50L?|51L?\\s*<=\\s*day|50L?\\s*<\\s*day)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*visits[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?round\\s*[(]\\s*80L?\\s*[+]\\s*6L?\\s*[*]\\s*step\\s*[+]\\s*(?:base::)?as[.]numeric\\s*[(]\\s*(?:stats::)?arima[.]sim\\s*[(]\\s*(?:model\\s*=\\s*)?(?:base::)?list\\s*[(]\\s*ar\\s*=\\s*0?[.]65\\s*[)],\\s*n\\s*=\\s*100L?,\\s*sd\\s*=\\s*3L?\\s*[)]\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_ar[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?arima\\s*[(]\\s*(?:x\\s*=\\s*)?visits,\\s*(?:(?:order\\s*=\\s*)?c\\s*[(]\\s*1L?,\\s*0L?,\\s*0L?\\s*[)](?:,\\s*method\\s*=\\s*(?:\"(?:ML|CSS-ML)\"|'(?:ML|CSS-ML)'))?,\\s*xreg\\s*=\\s*(?:step|(?:base::)?as[.]numeric\\s*[(]\\s*step\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:step\\s*=\\s*)?step\\s*[)])(?:,\\s*method\\s*=\\s*(?:\"(?:ML|CSS-ML)\"|'(?:ML|CSS-ML)'))?|xreg\\s*=\\s*(?:step|(?:base::)?as[.]numeric\\s*[(]\\s*step\\s*[)]|(?:base::)?cbind\\s*[(]\\s*(?:step\\s*=\\s*)?step\\s*[)])(?:,\\s*method\\s*=\\s*(?:\"(?:ML|CSS-ML)\"|'(?:ML|CSS-ML)'))?,\\s*(?:order\\s*=\\s*)?c\\s*[(]\\s*1L?,\\s*0L?,\\s*0L?\\s*[)](?:,\\s*method\\s*=\\s*(?:\"(?:ML|CSS-ML)\"|'(?:ML|CSS-ML)'))?)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Even with the wider AR(1) SE (1.58 vs 0.84), the real +6.31 jump keeps z = 3.98, and lag-1 residual ACF drops from 0.63 to 0.04.", "no":"Use order = c(1, 0, 0) for AR(1) errors and pass xreg = step as the intervention regressor."}
::hint An AR(1) error model puts `1` in the first slot of `order = c(1, 0, 0)`.
::hint Pass the binary step indicator vector created on line 4 into `xreg = step`.
::solution
```r
# Fit an AR(1) intervention model for the Day 51 launch, then inspect residuals
set.seed(78)
day <- 1:100
step <- ifelse(day >= 51, 1, 0)
visits <- round(80 + 6 * step + as.numeric(arima.sim(list(ar = 0.65), n = 100, sd = 3)))

fit_ar <- arima(visits, order = c(1, 0, 0), xreg = step)
round(coef(fit_ar)["step"], 2)
round(sqrt(diag(vcov(fit_ar)))["step"], 2)
round(coef(fit_ar)["step"] / sqrt(diag(vcov(fit_ar)))["step"], 2)
round(acf(residuals(fit_ar), plot = FALSE)$acf[2], 2)
#> step 
#> 6.31 
#> step 
#> 1.58 
#> step 
#> 3.98 
#> [1] 0.04
```

=== step === concept
## Multiple events and the single-series limit

Real clinics rarely have just one event. Back in the first clinic's 120-day window (Day 61 launch, zero true SMS boost), suppose a Day 35 snowstorm knocked 15 visits off the schedule. Bind both columns into a matrix with `cbind()` and pass that matrix to `xreg`.

```r
# Model a Day 61 step launch and a Day 35 snowstorm pulse together
set.seed(139)
day <- 1:120
step <- ifelse(day >= 61, 1, 0)
pulse <- ifelse(day == 35, 1, 0)
visits_storm <- round(80 - 15 * pulse + as.numeric(arima.sim(list(ar = 0.75), n = 120, sd = 4)))
fit_both <- arima(visits_storm, order = c(1, 0, 0), xreg = cbind(step = step, pulse = pulse))
round(coef(fit_both)[c("step", "pulse")], 2)
#>   step  pulse 
#>   2.98 -13.90 
round(sqrt(diag(vcov(fit_both)))[c("step", "pulse")], 2)
#>  step pulse 
#>  2.19  2.99
```

`arima()` separates the one-day storm (`-13.9`, `SE = 2.99`, close to the true `-15` drop) from the Day 61 shift (`2.98`, `SE = 2.19`).

One important boundary: this single-series model only compares the clinic against its own past, so it cannot rule out an outside shock (like a flu wave) that started on Day 61 too. Adding an unexposed control series comes next in Causal Impact.

=== step === quiz
## Check which conclusions hold up

Select **all** statements that are true about interrupted time series modeling in R.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both statements capture the core practice: match regressor shape to the event, and check residual autocorrelation before trusting standard errors.", "no":"Re-check options 2 and 4: positive autocorrelation shrinks naive lm() standard errors, and a single series with no control cannot rule out simultaneous outside events."}
- Use a pulse regressor for a one-period shock and a step regressor for a permanent shift.
- Positive autocorrelation makes naive `lm()` standard errors too wide and overly cautious.
- Always check `acf(residuals(fit))` to confirm leftover autocorrelation sits inside the white-noise band.
- A single-series `arima()` model automatically rules out outside events that happened on the same date.
::hint Remember how the Day 61 clinic SE moved when switching from `lm()` (0.96) to `arima()` (2.18).
::hint Think about what happens if a citywide policy or flu wave starts on the exact same day as SMS reminders.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Box, G. E. P., and Tiao, G. C. (1975). [Intervention Analysis with Applications to Economic and Environmental Problems](https://doi.org/10.1080/01621459.1975.10480264), Journal of the American Statistical Association, 70(349), 70-79.
- Bernal, J. L., Cummins, S., and Gasparrini, A. (2017). [Interrupted time series regression for the evaluation of public health interventions: a tutorial](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5407170/), International Journal of Epidemiology, 46(1), 348-355.
- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Chapter 10: Dynamic regression models](https://otexts.com/fpp3/dynamic-regression.html).
- R Core Team. [stats::arima: ARIMA Modelling of Time Series](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html).

=== step === complete
## You can now test known-date events honestly

You can encode permanent shifts (`step`), one-period shocks (`pulse`), and gradual rollouts (`ramp`) in base R, and combine multiple events with `cbind()`. By refitting with `stats::arima(..., order = c(1, 0, 0), xreg = ...)` and checking `acf(residuals(fit))`, you stop autocorrelation from shrinking standard errors into fake significance while still catching genuine shifts that clear week-to-week noise.
