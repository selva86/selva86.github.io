---
title: "ARIMA and Seasonal ARIMA Lesson 1: Testing whether a series is stationary with KPSS"
description: "Diagnose drifting means, expanding spread, and persistent autocorrelation, reverse-check stationarity with the KPSS test in base R, and stabilize data with log and diff."
catalog_blurb: "Check if a time series stays steady before modeling"
curriculum_id: "5.60.1"
course_id: "ts-arima"
course_title: "ARIMA and Seasonal ARIMA"
course_lesson: "1"
course_total: "7"
course_landing: "ARIMA-and-Seasonal-ARIMA-Course.html"
course_prev: ""
course_next: "Differencing-and-Seasonal-Differencing.html"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "40"
---

=== step === cover

## Testing whether a series is stationary with KPSS

<img src="www/lesson-scenes/Stationarity-and-Unit-Root-Tests-KPSS.webp" alt="An EV fast-charging pedestal beside a chart panel where an ochre demand wave grows wider and climbs far above a flat dashed average line and band" class="lesson-scene-img">

You manage electricity planning for Cedarline Corridor, a network of six highway EV fast-charging stations. Over 36 months, monthly energy delivered climbed from 14.0 megawatt-hours (MWh) in Month 1 to 68.3 MWh in Month 36, and the month-to-month swings grew wider too.

Your team built a quick baseline forecast around the three-year average of 35.6 MWh, expecting each month to land inside one steady band around that flat line. Instead, Month 36 hit 68.3 MWh, nearly double the average and far outside the band.

Before fitting an ARIMA model, how do we test whether a time series is steady enough to model, and fix it if it is not?

=== step === concept

## Load the 36-month charging series

Start by looking directly at the numbers behind that failed forecast. We store Cedarline's 36 monthly energy readings (in MWh) in a plain numeric vector named `mwh` and print basic summaries.

```r
# Store 36 monthly EV fast-charging readings (MWh) and print overall summaries
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

c(n = length(mwh), min = min(mwh), max = max(mwh),
  mean = round(mean(mwh), 1), sd = round(sd(mwh), 1))
#>    n  min  max mean   sd 
#> 36.0 14.0 68.3 35.6 16.5
```

One overall average hides a huge move. Across 36 months, `mwh` spans from `14.0` MWh to `68.3` MWh, nearly a fivefold rise, so `mean = 35.6` describes only the level in the middle of Year 2. Likewise, `sd = 16.5` MWh lumps the entire fivefold climb into one big spread number, hiding whether month-to-month swings grew over time.

=== step === widget

## Watch quarterly demand climb

A single summary number strips out time order. Grouping those 36 months into 12 quarterly averages (three months per quarter) lets us see how demand unfolds from Quarter 1 through Quarter 12.

Switch between `bar` and `line` below and track the height of the series from Quarter 1 to Quarter 12. Notice both the steady climb and how sharply Quarters 11 and 12 jump above earlier quarters.

::widget chart-plotter {"data":[{"x":1,"y":15.8},{"x":2,"y":17.4},{"x":3,"y":19.7},{"x":4,"y":20.0},{"x":5,"y":27.4},{"x":6,"y":35.9},{"x":7,"y":36.8},{"x":8,"y":38.2},{"x":9,"y":41.5},{"x":10,"y":46.1},{"x":11,"y":62.1},{"x":12,"y":66.6}],"geoms":["bar","line"],"x":"quarter","y":"avg_mwh"}

That climb already tells you the average is not flat. Next, check whether the spread around each year's average stays flat or expands too.

=== step === quiz

## Quick check: predict the yearly spread

Quarterly averages climbed from `15.8` MWh in Quarter 1 to `66.6` MWh in Quarter 12, moving just `+1.6` MWh from Quarter 1 to 2 (`15.8` to `17.4`) but jumping `+16.0` MWh from Quarter 10 to 11 (`46.1` to `62.1`).

Before measuring the spread in R, predict what happens if you compare the standard deviation of Year 1 (Months 1 to 12) against Year 3 (Months 25 to 36).

::predict {"correct":3, "gate":true, "code":"c(sd(mwh[1:12]), sd(mwh[25:36]))", "ok":"Yes! As monthly demand climbed sharply from Year 1 to Year 3, the spread around the yearly average widened sharply too.", "no":"Think about how much wider the swings looked in the later quarters compared with the calm start in Quarters 1 to 4."}
- Year 3 has a smaller spread than Year 1
- Year 1 and Year 3 have nearly the same spread
- Year 3 has a much wider spread than Year 1
::hint Look at the gap between Quarter 10 (46.1) and Quarter 11 (62.1) versus Quarter 1 (15.8) and Quarter 2 (17.4).

=== step === concept

## Measure the three years separately

Now split the 36 months into three equal chunks so we can measure both level and spread over time.

First, we use `rep(..., each = 12)` to repeat each year label 12 times and wrap it in `factor()` (whose alphabetical order matches Year 1 to Year 3). Then we call `tapply()` to run `mean` and `sd` inside each year separately.

```r
# Compare the mean and standard deviation across Years 1, 2, and 3
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)
yr <- factor(rep(c("Year 1", "Year 2", "Year 3"), each = 12))

round(tapply(mwh, yr, mean), 2)
round(tapply(mwh, yr, sd), 2)
#> Year 1 Year 2 Year 3 
#>  18.21  34.58  54.07 
#> Year 1 Year 2 Year 3 
#>   2.19   4.80  11.46
```

Both numbers shift dramatically with the calendar. The yearly mean nearly triples from `18.21` to `54.07` MWh, while the yearly standard deviation jumps from `2.19` to `11.46` MWh, more than five times wider (`11.46 / 2.19 = 5.23`).

=== step === concept

## Three ways a series stops staying steady

What we just measured in Cedarline's charging data has a formal name in time series work. A series is **stationary** when three properties stay steady over time:

- **Mean:** The average level does not drift upward or downward.
- **Variance (spread):** Swings stay inside a steady band rather than widening or shrinking.
- **Autocorrelation:** How strongly two points in the same series correlate depends only on the lag (gap in months) between them, not the calendar date.

<img src="www/lesson-diagrams/Stationarity-and-Unit-Root-Tests-KPSS/three-stationarity-breaks.svg" alt="Four-panel diagram comparing a stationary baseline against drifting mean, expanding spread, and persistent autocorrelation" class="lesson-diagram">

The emerald top-left panel shows a stationary baseline: swings stay centered on one flat mean inside a steady band.

The three amber panels show three common breaks: a drifting mean, an expanding spread, and persistent slow waves where each value clings closely to the last.

While formal stationarity requires lag correlations not to shift with the calendar date, drifting series also show slow-fading high autocorrelation in practice because values cling to recent levels instead of snapping back to a flat mean.

=== step === concept

## Checking persistence with acf()

Cedarline already broke constant mean and constant spread. Now run `acf()`, which pools all 35 adjacent month pairs into one lag-1 correlation (and 34, 33, and 32 pairs for lags 2, 3, and 4). Pooling cannot test calendar-date shifts on its own, yet it immediately catches persistent, slow-fading correlation driven by drift.

```r
# Compute autocorrelations at lags 1 through 4 (dropping lag 0, which is always 1)
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

round(acf(mwh, lag.max = 4, plot = FALSE)$acf[-1], 3)
#> [1] 0.900 0.805 0.704 0.604
```

Setting `plot = FALSE` returns the numbers directly without drawing a chart, `$acf` pulls out the vector of correlations from `acf()`, and `[-1]` drops lag 0 (a series correlated with itself is always `1`).

Those four numbers read from lag 1 to lag 4: neighboring months correlate at `0.900`, two months apart at `0.805`, three months apart at `0.704`, and even four months apart at `0.604`. Slow-fading high autocorrelations like these are a fingerprint of a drifting series that fails to snap back toward a flat mean.

=== step === quiz

## Quick check: read lag-1 autocorrelation

In the `acf()` output just printed, Cedarline returned `0.900` at lag 1. What does lag-1 = `0.900` say about neighboring months?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! A lag-1 autocorrelation of 0.900 means each month tracks closely with the previous month instead of jumping independently around a flat mean.", "no":"Think about what positive correlation near +1 means when pairing each month with the month right before it."}
- Each month tends to sit far away from the month right before it
- Each month tracks closely with the level of the previous month
- Demand climbed by exactly 0.900 MWh every single month in the sample
- Neighboring months are completely unrelated random draws from one mean
::hint Correlation measures how tightly two values move together on a scale from -1 to +1, not a raw MWh change.
::hint Values near +1 mean two paired months tend to sit on the same side of the average together.

=== step === concept

## Comparing against the 95% white-noise band

::prose-only explains the white-noise reference band behind the ACF lags just printed

How big is "too big" for an autocorrelation? For pure random, uncorrelated noise (**white noise**), roughly 95% of sample autocorrelations fall inside plus or minus `1.96 / sqrt(n)`. Here `1.96` is the 95% normal cutoff, matching the dashed band on standard ACF plots.

Plug in Cedarline's sample size of `n = 36` months and the band comes out to about plus or minus `0.33` (`1.96 / sqrt(36) = 0.33`).

A stationary series does not need zero autocorrelation like white noise. As long as correlations depend only on lag and fade quickly toward zero, the series stays stationary.

Cedarline does the opposite: all four autocorrelations sit well past `0.33` and fade slowly (`0.900, 0.805, 0.704, 0.604`). Slow-fading high autocorrelations signal meandering drift where values wander instead of snapping back.

=== step === quiz

## Quick check: spot the non-stationary signs

Using the three properties from the four-panel chart and the autocorrelation output, select every statement that signals a **non-stationary** time series.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! A shifting mean, expanding spread, and slow-fading high autocorrelation all break stationarity, whereas flat random swings around a flat mean are stationary.", "no":"Look back at the three amber break panels versus the emerald stationary baseline. Select the three behaviors that change over time or linger across lags."}
- The average drifts steadily upward from Year 1 to Year 3
- Values bounce randomly around a flat mean with constant spread
- Yearly standard deviations grow from 2.2 to 11.5 across time
- Autocorrelation stays high across many lags (0.90, 0.81, 0.70, 0.60)
::hint One option describes a stationary baseline series.

=== step === concept

## Why KPSS reverses the null hypothesis

::prose-only introduces the KPSS test and why it puts stationarity in H0

Charts and chunk summaries make clear breaks like Cedarline obvious. Borderline series are harder to judge by eye, so forecasters run a formal check before transforming data or fitting ARIMA: the **KPSS test** (Kwiatkowski, Phillips, Schmidt, and Shin, 1992).

Unlike some other stationarity checks that assume non-stationarity by default, KPSS starts with **stationarity** as its default assumption (`H0`) and non-stationarity as the alternative (`H1`).

Because stationarity gets the benefit of the doubt, you leave a series alone unless strong evidence (a low `p-value`) pushes you to reject `H0`. That burden of proof protects you from blindly **differencing** (subtracting consecutive months with `diff()`) a series that is already steady.

=== step === concept

## Why over-differencing a steady series adds noise

::prose-only uses a concrete two-month example to show why diff() doubles independent error variance

Picture an already-steady series whose random bumps are `+1` or `-1` with equal odds. Each original bump squares to `1`, so the baseline average squared bump is `1`.

Now subtract consecutive months with `diff()`. Among equally likely pairs, opposite-sign pairs (`+1, -1` or `-1, +1`) differ by `+/-2` (squared: `4`), while same-sign pairs (`+1, +1` or `-1, -1`) differ by `0`. Their average squared difference is `(4 + 0) / 2 = 2`, double the original `1` without removing any trend.

That happens because variance averages squared deviations, so subtracting an independent random error still adds its uncertainty: flipping its sign gives `(-1)^2 = +1`.

For independent, equal-variance random errors `e` at month `t` and month `t - 1`, variances (`Var()`) add: `Var(e[t] - e[t-1]) = Var(e[t]) + Var(e[t-1])`. Over-differencing an independent, equal-variance steady series doubles the error variance.

=== step === quiz

## Quick check: effect of over-differencing

Suppose a time series is already stationary, with independent, equal-variance random errors around a flat mean. What happens to the error variance if you unnecessarily subtract consecutive months with `diff()`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! Subtracting an independent error still adds its variance, so Var(e[t] - e[t-1]) equals Var(e[t]) + Var(e[t-1]), doubling the error variance.", "no":"Think about what happens to a +1 bump followed by a -1 bump when you subtract them, and how variances combine for independent errors."}
- It drops to zero because consecutive errors cancel out
- It stays unchanged because both months share the same variance
- It doubles because the two independent error variances add together
- It is cut in half because subtracting smooths out short swings
::hint Test the subtraction on a +1 bump followed by a -1 bump: -1 minus 1 gives -2.
::hint When computing variance, the minus sign in front of e[t-1] is squared to (-1)^2 = +1.

=== step === concept

## Reading KPSS p-values and the one-sided rule

With the cost of unnecessary differencing clear, here is how to read a KPSS result before touching `diff()`. Because KPSS builds a test statistic that grows when a series drifts, it uses a one-sided rule: reject `H0` only for large positive values.

| Hypothesis or result | Plain-English meaning in KPSS |
|---|---|
| `H0` (null) | The series is stationary (no drifting level) |
| `H1` (alternative) | The series is not stationary |
| Large statistic (`p < 0.05`) | Past the positive cutoff (a statistic this large would be rare if the series were truly stationary): reject `H0` and fix before ARIMA |
| Small statistic (`p > 0.10`) | Do not reject `H0`: level looks stationary |

Values between `p = 0.05` and `p = 0.10` sit in a borderline zone with weak evidence against steadiness, so inspect spread and autocorrelation carefully before differencing.

=== step === concept

## What a unit root looks like

::prose-only a short three-month example contrasts temporary shocks with permanent drift

To see what kind of non-stationarity (`H1`) KPSS is built to catch when it rejects `H0`, compare two series that both start at a baseline of `20` before a `+5` surprise hits in Month 1.

A stationary series snaps back toward `20` (`25, 21, 20`). In the other series, that `+5` surprise sticks permanently and small new bumps build on top of it (`25, 25, 26`), never pulling back toward `20`.

That second pattern is a random-walk shift where shocks stick permanently, called a **unit root**.

As one quick contrast, the Augmented Dickey-Fuller (ADF) test reverses KPSS by putting a unit root in `H0`, so low p-values mean opposite things across the two tests.

First lock in the `H0`, `H1`, and statistic-size labels from the KPSS table with a quick check; then we build the constant-mean (level) KPSS test in base R so nothing stays hidden in a black box.

=== step === quiz

## Quick check: read KPSS correctly

Because KPSS flips the usual null hypothesis, it pays to lock in what each label means before computing the statistic. Match each KPSS item to its plain-English meaning.

::match {"gate":true, "prompt":"Match each KPSS term or outcome to its meaning.", "pairs":[["KPSS H0","Series is stationary"],["KPSS H1","Series is not stationary"],["Large KPSS statistic","Reject H0, level is drifting"],["Small KPSS statistic","Do not reject H0, level looks steady"]], "ok":"Nice work! Keeping stationarity in H0 means only a large statistic pushes you to reject steadiness.", "no":"Remember KPSS assumes stationarity by default (H0) and only flags non-stationarity when the statistic gets large."}
::hint Start by matching H0 to the default assumption that the series is steady.

=== step === concept

## How KPSS turns drift into one number

Now open the hood on how KPSS actually detects a drifting level. Take two tiny four-month series that share the exact same mean of `20`, subtract `20` from every point to get residuals (`e`), track their running total with `cumsum()`, and bundle all four outputs with `list()`.

```r
# Compare residuals and cumulative sums for a steady vs drifting 4-month series
steady <- c(18, 22, 19, 21)
drift  <- c(10, 15, 25, 30)

e_steady <- steady - mean(steady)
e_drift  <- drift - mean(drift)

list(
  steady_e = e_steady, steady_S = cumsum(e_steady),
  drift_e  = e_drift,  drift_S  = cumsum(e_drift)
)
#> $steady_e
#> [1] -2  2 -1  1
#> 
#> $steady_S
#> [1] -2  0 -1  0
#> 
#> $drift_e
#> [1] -10  -5   5  10
#> 
#> $drift_S
#> [1] -10 -15 -10   0
```

Both running totals end at `0` because residuals around a mean always sum to zero. Look at the journey in between: `steady_S` flips sign quickly and stays close to zero (`-2, 0, -1, 0`), while `drift_S` stacks negative errors back-to-back and plunges to `-15`.

That running total of residuals is the **partial sum** (`S`). Squaring `S` (so positive and negative stretches do not cancel) and adding the squares turns a sustained drift into one huge number. Notice `drift` also has wider raw swings (`-10` vs `-2`), so later we divide by each series' average squared residual to compare drift fairly regardless of size.

=== step === quiz

## Quick check: track a partial sum

A tiny four-month series has residuals `c(4, 2, -2, -4)` around its mean. Slide to the **highest** value reached by its cumulative sum `cumsum(c(4, 2, -2, -4))`.

::slider-guess {"gate":true, "min":0, "max":10, "step":1, "start":2, "answer":6, "tol":0.5, "label":"Peak value of cumsum(c(4, 2, -2, -4))", "unit":"", "ok":"Exact! Adding step by step gives 4, then 6, then 4, then 0, so the running sum peaks at 6.", "no":"Add the residuals left to right: start at 4, add 2, then subtract 2, then subtract 4."}
::hint Compute the first two entries of the running total: 4, then 4 + 2.

=== step === concept

## Why raw sum(S^2) depends on series length

::prose-only introduces n and the unpinned known-true-mean walk before computing Var(S[t])

Raw `sum(S^2)` cannot tell us how big is "too big," because adding more months inflates `sum(S^2)` even for a steady series. Let `n` be the series length (`36` months for Cedarline).

Imagine independent residuals `e` around a *known true flat mean*, each equal to `+1` or `-1` with 50/50 odds (variance `1`).

Unlike sample-mean residuals (which always balance to `0`), chance streaks like `+1, +1` leave `S[n]` free to end away from `0`. We start with this unpinned running sum first, then pin `S[n] = 0` with the sample mean shortly.

=== step === concept

## Why unpinned Var(S[t]) grows with t

Because each `S[t]` centers at `0`, its average squared value `S[t]^2` equals its variance.

Check `t = 2`: across the four equally likely pairs (`+1/+1`, `+1/-1`, `-1/+1`, `-1/-1`), `S[2]` equals `2, 0, 0, -2`, whose squares average `(4 + 0 + 0 + 4) / 4 = 2`.

Independent variances add month by month:

- Month `t = 1`: `Var(S[1]) = 1`
- Month `t = 2`: `Var(S[2]) = 2`
- Month `t = 3`: `Var(S[3]) = 3`

=== step === concept

## Why unpinned sum(S^2) scales with n^2

::prose-only sums Var(S[t]) = t across 100 months to show why unpinned sum(S^2) grows like n^2 / 2

Now extend that unpinned running sum across `n = 100` months. Since `Var(S[t]) = t` at each month `t`, adding all `100` average squared values gives `1 + 2 + ... + 100 = 5,050`.

That `5,050` is about `100^2 / 2` (an average of `50.5` per month across `100` months). So even for a steady series with no drift, unpinned `sum(S^2)` grows like `n^2 / 2`.

=== step === quiz

## Quick check: how unpinned sum(S^2) scales with n

For `n = 100` independent `+1` or `-1` months around a known flat mean, expected (long-run average) `sum(S^2)` scales like `n^2 / 2` (`5,050`). Roughly what happens to `sum(S^2)` if you double the series length `n` to `200`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! Because expected sum(S^2) scales like n^2 / 2, doubling n multiplies n^2 by 4 (from about 5,050 to about 20,100).", "no":"Look at the exponent on n in n^2 / 2: doubling n replaces n with 2n, so (2n)^2 multiplies the total by 4, not 2."}
- It stays unchanged at about 5,050
- It roughly doubles because there are twice as many months
- It grows roughly 4 times larger because it scales with n^2
::hint Plug n = 200 into n^2 / 2 and compare with 100^2 / 2.

=== step === concept

## Setting up a 4-month pinned series

::prose-only introduces the four-month independent setup and variance scaling rules before pinning S[1]

That `5,050` sum used unpinned steps around a *known true mean*, so `Var(S[t]) = t` kept rising to Month 100. On real data we subtract the *estimated sample mean* instead, forcing `S` to end back at `0`.

To see how forcing `S[4] = 0` bends `Var(S[t])` into a symmetric arch, trace a 4-month series `x` of independent `+1` or `-1` readings (each with variance `1`).

Three simple facts do all the work: multiplying a variable by `a` scales its variance by `a^2`, variances of independent months add directly, and `mean(x)` holds `1/4` of every month.

=== step === concept

## Computing Var(S[1]) = 0.75 on four months

::prose-only expands S[1] = x[1] - mean(x) into weighted months to derive Var(S[1]) = 0.75

Start with Month 1's residual `S[1] = x[1] - mean(x)`. Expanding `mean(x) = (x[1] + x[2] + x[3] + x[4]) / 4` collects the four monthly weights:

`S[1] = (3/4)*x[1] - (1/4)*x[2] - (1/4)*x[3] - (1/4)*x[4]`

Because the four months are independent with variance `1` each, square every weight, multiply by `1`, and add:

`Var(S[1]) = (3/4)^2 * 1 + 3 * (-1/4)^2 * 1 = 9/16 + 3/16 = 12/16 = 0.75`

=== step === quiz

## Quick check: how pinning affects Var(S[1])

Without pinning, Month 1 had variance `1.00`. After subtracting the 4-month sample mean, `S[1]` puts `3/4` on Month 1 and `-1/4` on Months 2, 3, and 4. What happened to `Var(S[1])`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Squaring the four weights gives 9/16 + 3/16 = 12/16 = 0.75, already pulling variance below the unpinned value of 1.00.", "no":"Compare 9/16 + 3/16 = 0.75 against the unpinned Month 1 variance of 1.00."}
- It shrank from 1.00 down to 0.75
- It grew from 1.00 up to 1.75
- It stayed locked at 1.00
::hint Add (3/4)^2 = 9/16 and three copies of (-1/4)^2 = 1/16.

=== step === concept

## Computing Var(S[2]) = 1.00 on four months

::prose-only expands S[2] = (x[1] + x[2]) - 2 * mean(x) into monthly weights to derive Var(S[2]) = 1.00

Now apply the exact same weight rule to Month 2: `S[2] = e[1] + e[2] = (x[1] + x[2]) - 2 * mean(x)`.

Since `2 * mean(x)` subtracts `2/4 = 1/2` of every month, Months 1 and 2 get `1 - 1/2 = +1/2` while Months 3 and 4 get `-1/2`:

`S[2] = (1/2)*x[1] + (1/2)*x[2] - (1/2)*x[3] - (1/2)*x[4]`

Squaring all four weights and multiplying each by variance `1` gives `4 * (1/2)^2 * 1 = 4 * (1/4) = 1.00`.

=== step === concept

## Finishing S[3] and S[4] on four months

::prose-only derives Var(S[3]) = 0.75 from S[4] = 0 and concludes the four-month arch

Two months remain on our 4-month series. Since `S[4] = S[3] + e[4] = 0`, we have `S[3] = -e[4] = -(x[4] - mean(x))`.

Flipping a sign scales variance by `(-1)^2 = +1`, so `Var(S[3]) = Var(e[4])`. Because `e[4]` puts `+3/4` on Month 4 and `-1/4` on Months 1 to 3 (the mirror image of `S[1]` on Month 1), it yields the exact same `9/16 + 3/16 = 0.75`.

Finally, `S[4]` is pinned to `0` on every sample, so `Var(S[4]) = 0`.

=== step === quiz

## Quick check: variance at Month 4 when pinned

On a 4-month series centered by its own sample mean, `S[1]`, `S[2]`, and `S[3]` have variances `0.75`, `1.00`, and `0.75`. What is `Var(S[4])` at the final month?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Subtracting the sample mean forces S[4] to equal 0 on every sample, so it never varies and its variance is 0.", "no":"Remember that residuals around the sample mean always sum to 0 by the final month, so S[4] is locked at 0."}
- 0, because subtracting the sample mean forces S[4] to equal 0 every time
- 1.00, matching the halfway peak at Month 2
- 4.00, continuing the unpinned linear climb
::hint When a value is always 0 on every sample, how much can it vary?

=== step === concept

## Generalizing the pinned arch to 100 months

Look at the four pinned variances we just found for `n = 4`: `0.75, 1.00, 0.75, 0`. Written beside their month numbers, they match `1 * (1 - 1/4)`, `2 * (1 - 2/4)`, `3 * (1 - 3/4)`, and `4 * (1 - 4/4)`.

That pattern generalizes to `Var(S[t]) = t * (1 - t / n)`, multiplying the rising line `t` by the remaining share of the series. Halfway at `t = n / 2`, the arch peaks at `(n / 2) * (1 - 1/2) = n / 4` (`25` for `n = 100`):

- Month `t = 25`: `25 * (1 - 25 / 100) = 18.75`
- Month `t = 50`: `50 * (1 - 50 / 100) = 25` (the peak, `n / 4`)
- Month `t = 75`: `75 * (1 - 75 / 100) = 18.75`
- Month `t = 100`: `100 * (1 - 100 / 100) = 0`

=== step === quiz

## Quick check: where the pinned arch peaks

For a 100-month series centered by its sample mean, `Var(S[t]) = t * (1 - t / 100)`. At which month does that symmetric arch reach its peak of `25` (`n / 4`)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Halfway through the series at Month 50, both t and the remaining share (1 - t / 100) balance evenly, giving 50 times 0.5 = 25 before pinning pulls variance back down to 0 at Month 100.", "no":"Remember that subtracting the sample mean pins both ends near 0: early months have small t, late months have small (1 - t / 100), and the symmetric arch peaks in the middle."}
- Month 1, right after the first residual
- Month 50, halfway through the series
- Month 100, at the very last observation
::hint Check t = 1, t = 50, and t = 100 in t * (1 - t / 100).

=== step === concept

## The two-thirds parabolic arch rule

::prose-only explains the standard two-thirds parabola area rule and checks it on our four-month arch

Now add up those arch heights. Inside a bounding box of peak height `1.00`, a flat rectangle averages `1.00` and a straight triangle (peaking at `1.00` in the middle) averages `0.50`. Our concrete 4-month arch (`0.75, 1.00, 0.75, 0`, peak `1.00`) averages `(0.75 + 1.00 + 0.75 + 0) / 4 = 0.625`, sitting neatly between them.

Notice that `t * (1 - t / n) = t - t^2 / n` traces a smooth parabola. By a standard calculus and geometry rule, a parabolic arch fills two-thirds of its bounding box (width `n` by peak height), so its average height is two-thirds of its peak.

Our 4-month average (`0.625`) sits slightly under `(2/3) * 1.00 = 0.667` only because `n = 4` samples four discrete months rather than a smooth curve.

=== step === concept

## Why pinned sum(S^2) still scales with n^2

::prose-only scales the parabolic arch to 100 months to show why pinned sum(S^2) grows like n^2 / 6

Now apply that two-thirds rule to `n = 100` months. Because the pinned arch peaks at `n / 4` (`25` for `n = 100`), its average height approaches `(2 / 3) * (n / 4) = n / 6` per month (`16.67`).

Averaging `t * (1 - t / 100)` across all `100` discrete months gives `16.665` exact, so `100` months total `1,666.5` (virtually `n^2 / 6 = 1,666.7`).

Whether unpinned (`n^2 / 2`) or pinned (`n^2 / 6`), `sum(S^2)` grows with `n^2`, so dividing by `n^2` removes series-length growth.

=== step === concept

## Removing units with variance s2

::prose-only defines the baseline variance s2 and shows how units cancel in the KPSS ratio

Series-length growth is divided out, yet raw units still matter: numbers measured in kilowatt-hours (kWh) look huge next to megawatt-hours (MWh). To cancel units, divide by the plain average squared residual `s2 = sum(e^2) / n` (using `n`, the standard KPSS formula choice here, rather than `var()`'s `n - 1`).

Now switch units from MWh to kWh (`1,000` times bigger). Every residual `e` and every partial sum `S` multiplies by `1,000`, so both `S^2` in the numerator and `s2` in the denominator multiply by `1,000,000` (`1,000^2`).

Those factors cancel cleanly, leaving a unit-free KPSS ratio:

`KPSS = sum(S^2) / (n^2 * s2)`

=== step === quiz

## Quick check: why KPSS divides by s2

Suppose you convert Cedarline's 36 monthly readings from MWh to kWh (multiplying every value by `1,000`) and recompute `KPSS = sum(S^2) / (n^2 * s2)`. What happens to the KPSS statistic?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Multiplying every reading by 1,000 multiplies both sum(S^2) and s2 by 1,000,000, so the unit change cancels completely.", "no":"Remember how both the numerator and denominator respond when every residual scales by 1,000: both are squared before dividing."}
- It becomes 1,000 times larger because S is multiplied by 1,000
- It stays exactly the same because 1,000,000 cancels between numerator and denominator
- It becomes 1,000,000 times larger because S is squared in the numerator
- It shrinks by a factor of 1,000 because s2 sits in the denominator
::hint Check the exponent on S in the numerator and on e inside s2 = sum(e^2) / n in the denominator.
::hint When every reading multiplies by 1,000, both S^2 and e^2 multiply by 1,000^2 = 1,000,000.

=== step === concept

## Why correlated neighbors inflate S

::prose-only contrasts two four-month residual patterns to show why correlated neighbors fool plain s2

Our ratio now handles series length and units, but plain `s2` still assumes months are independent. To see why correlated neighbors fool it, compare two steady four-month residual patterns.

Alternating `+1, -1, +1, -1` gives `S = 1, 0, 1, 0` (peak `+1`), while paired `+1, +1, -1, -1` gives `S = 1, 2, 1, 0` (peak `+2`). Both share `sum(e^2) / n = 1`, yet the paired running sum climbs twice as high.

Short-lag persistence inflates `S` and can falsely trip KPSS. Compare their lag-1 products (each residual times the previous one): `-1, -1, -1` for the alternating pattern, versus `+1, -1, +1` for the paired pattern.

=== step === concept

## Measuring neighbor overlap with autocovariance

::prose-only defines lag-j autocovariance and explains dividing by full series length n

To summarize those lag-1 products into one number, statisticians compute **autocovariance**. Unlike `acf()`'s autocorrelation (which divides out variance to fit `-1` to `+1`), autocovariance keeps squared residual units so it can be added straight into `s2`.

Even though lag 1 has only `3` pairs, time-series autocovariance divides by the full series length `n = 4` rather than `3`.

For our two patterns from the previous step, that gives `(-1 - 1 - 1) / 4 = -0.75` for alternating (`+1, -1, +1, -1`) versus `(+1 - 1 + 1) / 4 = +0.25` for paired (`+1, +1, -1, -1`).

The same rule works at any lag `j` (`j = 1, 2, 3, ...`), and dividing by full length `n` naturally shrinks noisier far-apart lags that have fewer overlapping pairs.

=== step === quiz

## Quick check: computing lag-1 autocovariance

For the 4-month paired residuals `+1, +1, -1, -1`, the three lag-1 products are `+1, -1, +1` (sum `+1`). Dividing by the full series length `n = 4`, what is the lag-1 autocovariance?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Dividing the sum of lag-1 products (+1) by the full length n = 4 gives +0.25.", "no":"Time-series autocovariance divides the sum of lag-1 products (+1) by the full series length n = 4, not by the pair count 3."}
- +0.33 (dividing +1 by the 3 pairs)
- +0.25 (dividing +1 by full length n = 4)
- -0.75 (the alternating pattern's value)
::hint Add the three products (+1 - 1 + 1 = +1), then divide by n = 4.

=== step === concept

## Why 2 * appears when you square a sum

::prose-only expands a concrete 4-month sum of unpinned zero-mean errors to reveal single-month squares plus 2 * cross-pairs

To see how lag autocovariances enter `s2`, take a 4-month block (`t = 4`) of *unpinned true zero-mean errors* `e[1] + e[2] + e[3] + e[4]` (not a full sample's mean-centered residuals, whose sum is locked at `0`).

Squaring that 4-month sum produces single-month squares `e[1]^2 + ... + e[4]^2` plus two copies of each cross-pair (such as `e[1] * e[2]` and `e[2] * e[1]`): `3` pairs at lag `1`, `2` pairs at lag `2`, and `1` pair at lag `3`.

Because these errors center at `0`, averaging that squared sum across repeated series gives `Var(sum)`: it equals `4 * Var(e)` plus `2 *` the average lag-1, lag-2, and lag-3 cross-pair sums.

=== step === concept

## Per-month variance of a 4-month block

::prose-only defines population cov(j) using index i and divides Var(sum) by block length t = 4

Now divide `Var(sum)` by block length `t` (`t = 4` above) for the per-month variance rate. Using `i` for the month index, let `cov(j)` be the population average of a single lag-`j` product `e[i] * e[i - j]`.

Dividing our `3` lag-1 pairs, `2` lag-2 pairs, and `1` lag-3 pair by block length `t = 4` gives:

`Var(sum) / 4 = Var(e) + 2 * ((3/4)*cov(1) + (2/4)*cov(2) + (1/4)*cov(3))`

Notice those fractions (`3/4`, `2/4`, `1/4`) follow the exact rule `(t - j) / t`: pair count divided by block length.

=== step === concept

## Why long blocks and sample autocovariance match up

::prose-only explains why (t - j) / t approaches 1 on long blocks and why sample / n autocovariance carries the matching (n - j) / n factor

Inside a long block (`t` large), that fraction `(t - j) / t` approaches `1` at short lags (for example, `(100 - 1) / 100 = 0.99`). That leaves the long-run per-month variance rate: `Var(e)` plus `2 *` the sum of lag-`j` autocovariances.

Similarly, sample lag-`j` autocovariance divides the sum of `n - j` pairs by full length `n`, so it carries the matching `(n - j) / n` factor automatically (which also approaches `1` at short lags when `n` is large).

=== step === quiz

## Quick check: how pair weights behave on long blocks

Fill both blanks to lock in what happens to `(t - j) / t` at short lags (`j = 1, 2, 3`) as block length `t` grows large.

::fill-blank {"gate":true, "prompt":"At short lags inside a long block, the pair-count fraction (t - j) / t approaches ___, leaving Var(e) plus 2 times the ___ of lag-j autocovariances.", "blanks":["1","sum"], "bank":["1","0","sum","difference"], "ok":"Spot on! At short lags on a long block, (t - j) / t approaches 1, so Var(sum) / t approaches Var(e) plus 2 times the sum of lag-j autocovariances.", "no":"Think about (100 - 1) / 100 = 0.99 as t grows large, and remember every lag j adds its own 2 times cov(j) term together."}
::hint Check (t - j) / t when t = 100 and j = 1 (99 / 100 = 0.99).

=== step === concept

## How lag autocovariances adjust s2

::prose-only connects Var(S[t]) growth to the long-run per-month variance rate so replacing s2 cancels short-lag inflation

Because `S[t]` is a `t`-month sum, its variance grows like `t` times that long-run per-month rate rather than `t * Var(e)`.

Replacing plain `s2 = sum(e^2) / n` with `s2` plus `2 *` the sum of sample lag-`j` autocovariances cancels short-lag inflation in KPSS.

When neighboring residuals share signs (like our paired `+0.25`), adding `2 *` that lag term raises `s2`; when neighbors alternate (`-0.75`), it lowers `s2`.

=== step === quiz

## Quick check: how positive lag-1 overlap adjusts s2

Suppose neighboring months tend to share the same sign, giving a positive lag-1 autocovariance (like `+0.25` for `+1, +1, -1, -1`). How does adding `2 *` that lag term change the denominator `s2` in the KPSS ratio?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Positive lag-1 autocovariance raises s2, which scales down the KPSS ratio so ordinary short-lag persistence does not falsely trip the test.", "no":"Look at what happens when you add a positive lag term to s2 in the KPSS denominator, and remember why correlated neighbors inflated S in the first place."}
- It raises s2, helping prevent KPSS from falsely tripping on short-lag persistence
- It lowers s2, making the KPSS statistic larger and easier to reject
- It leaves s2 unchanged because only sum(e^2) / n affects the denominator
- It sets s2 to zero whenever residuals share the same sign
::hint Check the sign of +0.25: adding a positive term makes s2 larger, not smaller.
::hint A larger denominator s2 offsets the taller partial sum S created by short-lag persistence.

=== step === concept

## Trap 1: summing all lags hits zero

Why can we not just add every sample autocovariance from lag `1` to `n - 1` into `s2` with equal weight `1`? By the same squaring expansion on one sample's centered residuals, `(e[1] + ... + e[n])^2 / n` equals `s2 + 2 * (all lags 1 to n - 1)`.

Because mean-centered residuals always add to `0`, that whole sum collapses to `0` (dividing by zero in KPSS). Check our paired 4-month pattern (`+1, +1, -1, -1`, `n = 4`, plain `s2 = 1`):

- Lag `1`: `(+1 - 1 + 1) / 4 = +0.25`
- Lag `2`: `(-1 - 1) / 4 = -0.50`
- Lag `3`: `(-1) / 4 = -0.25`

Adding all three lags gives `1 + 2 * (0.25 - 0.50 - 0.25) = 0`.

=== step === concept

## Trap 2: cutting off untapered goes negative

::prose-only shows the untapered lag-1 negative-variance trap on alternating residuals

Cutting the sum off early without tapering weights does not fix the problem either.

Check our alternating 4-month pattern (`+1, -1, +1, -1`, `n = 4`, plain `s2 = 1`, lag-1 autocovariance `= -0.75`).

Stopping untapered (weight `1`) at lag `1` gives `1 + 2 * (-0.75) = -0.50`, impossible for a variance. So `s2` needs both a short lag cap `L` and tapering weights.

=== step === quiz

## Quick check: why raw untapered lag sums fail

Fill both blanks to summarize the two traps we just tested on our 4-month patterns (`n = 4`, plain `s2 = 1`).

::fill-blank {"gate":true, "prompt":"Summing all n - 1 centered lags collapses s2 to ___, while stopping untapered at lag 1 on alternating residuals can push s2 ___ zero.", "blanks":["0","below"], "bank":["0","1","below","above"], "ok":"Exactly! Including every centered lag forces s2 to 0 (dividing by zero), while untapered lag 1 on alternating residuals hits -0.50 (below zero), so we need both a short lag cap L and tapering weights.", "no":"Look back at the two 4-month totals we just computed: paired all-lags gave 0, and alternating lag-1 gave -0.50."}
::hint Check the two failure numbers: 1 + 2(0.25 - 0.50 - 0.25) = 0, and 1 + 2(-0.75) = -0.50.

=== step === concept

## Choosing the lag cap L

::prose-only explains the Schwert short lag cap rule for limiting distant lags in s2

Next, decide how many lags to include in `s2`. Distant lags only have a few pairs of months left, so noisy far-apart products can swamp `s2` if you include them all.

To stop at a safe short horizon, use the Schwert rule-of-thumb lag cap `L = floor(4 * (n / 100)^0.25)`, where `^0.25` is the fourth root and `floor()` rounds down to a whole number.

For Cedarline (`n = 36`), the inside expression `4 * (36 / 100)^0.25` gives `3.10`, which `floor()` rounds down to `L = 3`.

=== step === concept

## Tapering lags with Bartlett weights

With lag cap `L = 3`, add up lags `j = 1` through `L` and multiply `2 *` each lag-`j` autocovariance by a weight `w = 1 - j / (L + 1)`.

Dividing by `L + 1` rather than `L` keeps the last lag (`L = 3`) at a positive weight of `0.25` instead of dropping it to `0`:

- Lag `j = 1`: `w = 1 - 1 / 4 = 0.75`
- Lag `j = 2`: `w = 1 - 2 / 4 = 0.50`
- Lag `j = 3`: `w = 1 - 3 / 4 = 0.25`

That linear taper is called **Bartlett weights**. Nearby lags count most while distant lags fade smoothly toward zero.

=== step === quiz

## Quick check: how Bartlett weights taper

With lag cap `L = 3`, the Bartlett formula `w = 1 - j / (L + 1)` assigns weights `0.75`, `0.50`, and `0.25` to lags `j = 1, 2, 3`. Why do the weights step down from lag 1 to lag 3?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Closer lags carry the strongest short-run correlation, so Bartlett weights give lag 1 the largest share (0.75) and taper smoothly toward zero as lag distance grows.", "no":"Look at the values 0.75, 0.50, and 0.25 as j moves from 1 to 3: the formula divides j by L + 1 so larger lags shrink toward zero."}
- Farther lags get more weight than nearby lags so lag 3 drives the variance
- Closer lags get more weight while farther lags taper smoothly toward zero
- Every lag receives equal weight of 0.50 regardless of distance
- Lag 1 is dropped because forward and backward pairs cancel to zero
::hint Compare the weight at lag 1 (0.75) against lag 3 (0.25) as distance grows.
::hint Remember why the lag sum multiplies by 2: forward and reversed pairs add together rather than canceling.

=== step === concept

## Preventing negative s2 with Newey-West variance

::prose-only checks Bartlett weights on the alternating trap to prove non-negativity and names Newey-West long-run variance

Pairing Bartlett weights with `/ n` sample autocovariances guarantees that negative lag terms can never drag `s2` below zero.

Check our earlier alternating trap (`+1, -1, +1, -1`, plain `s2 = 1`, lag-1 autocovariance `= -0.75`). With lag cap `L = 1`, Bartlett gives weight `w = 1 - 1 / 2 = 0.50`, so `1 + 2 * 0.50 * (-0.75)` stays positive at `+0.25` instead of dropping to `-0.50`.

With lag cap `L` and Bartlett weights in place, this correlation-adjusted denominator is called the **Newey-West long-run variance**.

=== step === concept

## Compare KPSS against its critical values

With every piece of the KPSS formula in place, we next need cutoffs to judge its output.

Because `sum(S^2) / (n^2 * s2)` does not follow a familiar bell curve under `H0`, compare the finished statistic against the standard Kwiatkowski et al. (1992) **level-stationarity critical values** (where **level stationarity** means fluctuations around one constant mean, as opposed to a rising trend line):

| Significance level | Critical value | Decision if KPSS exceeds it |
|---|---|---|
| 10% | `0.347` | Weak evidence against `H0` (`p < 0.10`) |
| 5% | `0.463` | Reject `H0` (`p < 0.05`) |
| 1% | `0.739` | Strong evidence against `H0` (`p < 0.01`) |

Stay below `0.347` and the level looks steady (`H0` stands). Cross `0.463` (5%) or `0.739` (1%) and you have evidence to reject level stationarity.

As a quick check, independent white noise has a pinned arch averaging `n / 6` times `Var(e)` per month (from our two-thirds parabolic arch rule earlier), putting `sum(S^2)` near `n^2 * Var(e) / 6`. Because `s2` estimates `Var(e)`, dividing by `n^2 * s2` cancels to `1 / 6 = 0.167`, safely below `0.347`.

=== step === quiz

## Quick check: reading the KPSS critical values

Suppose a time series returns `KPSS = 0.52`. Comparing `0.52` against the level-stationarity critical values (`10% = 0.347`, `5% = 0.463`, `1% = 0.739`), what is the decision at the 5% significance level?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Because 0.52 exceeds the 5% critical value of 0.463, you reject H0 of level stationarity at the 5% level (p is below 0.05).", "no":"Remember KPSS rejects H0 when the statistic exceeds the critical value: compare 0.52 against 0.463 (5%) and 0.739 (1%)."}
- Reject H0 at the 5% level because 0.52 exceeds 0.463
- Do not reject H0 because 0.52 sits below 0.739
- Reject H0 only if KPSS is smaller than 0.347
::hint Check whether 0.52 is larger or smaller than the 5% cutoff (0.463).

=== step === concept

## Build kpss_level() in pure base R

Now put those exact pieces together into a 12-line function using only base R (in R, a function returns its last evaluated line automatically), and run it on Cedarline's raw `mwh` vector.

```r
# Define the level KPSS test in base R and run it on raw mwh
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

kpss_level <- function(x) {
  n <- length(x)
  e <- x - mean(x)
  S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25)
  s2 <- sum(e^2) / n
  for (j in seq_len(L)) {
    w <- 1 - j / (L + 1)
    s2 <- s2 + 2 * w * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  }
  sum(S^2) / (n^2 * s2)
}

c(L = floor(4 * (length(mwh) / 100)^0.25), stat = round(kpss_level(mwh), 3))
#>     L  stat 
#> 3.000 0.943
```

That call returns lag cap `L = 3` and `stat = 0.943`, well past the `0.739` 1% cutoff, so raw charging demand fails level stationarity (we unpack the verdict and production wrappers next).

Inside the `for` loop, `seq_len(L)` counts `1, 2, 3`, and `2 * w * sum(e[(j + 1):n] * e[1:(n - j)]) / n` adds both forward and backward lag-`j` autocovariances, weighted by `w`.

The shifted slices `e[(j + 1):n] * e[1:(n - j)]` pair each residual with the one `j` months earlier: for `j = 1` and `n = 36`, `e[2:36] * e[1:35]` multiplies Month 2's residual by Month 1's, Month 3's by Month 2's, and so on.

=== step === concept

## Reading Cedarline's 0.943 and production wrappers

::prose-only interprets Cedarline's 0.943 result, confirms scale invariance, and names production R wrappers

Cedarline's statistic comes out to `0.943` (with lag cap `L = 3`). Because `0.943` sits well above the 1% critical value of `0.739`, we strongly reject `H0` (`p < 0.01`): raw `mwh` is not level-stationary.

Scaling every reading into kWh (`mwh * 1000`) multiplies both numerator and denominator by `1,000,000`, so `kpss_level(mwh * 1000)` still returns the exact same `0.943`.

In production R workflows, `urca::ur.kpss()` (with `type = "mu"`, the constant-mean option) and `feasts::unitroot_kpss()` wrap this same level KPSS test (the `::` notation calls a function from an add-on package).

=== step === tryit

## Your turn: complete the KPSS core formula

Complete the two blanks inside `kpss_level()` below so it computes the partial sum of residuals `S` with `cumsum()` and returns the scaled KPSS statistic using `sum()`, `S^2`, `n^2`, and `s2`.

```r
# Complete the partial sum and final KPSS ratio
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

kpss_level <- function(x) {
  n <- length(x)
  e <- x - mean(x)
  S <- ____
  L <- floor(4 * (n / 100)^0.25)
  s2 <- sum(e^2) / n
  for (j in seq_len(L)) {
    w <- 1 - j / (L + 1)
    s2 <- s2 + 2 * w * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  }
  sum(____^2) / (n^2 * s2)
}

round(kpss_level(mwh), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|[\\n;{])[ \\t]*kpss_level[ \\t]*(?:<-|=(?![=]))[\\s\\S]*(?:^|[\\n;{])[ \\t]*kpss_level[ \\t]*(?:<-|=(?![=])))(?=[\\s\\S]*(?:^|[\\n;{])[ \\t]*kpss_level[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(][ \\t]*x[ \\t]*[)][ \\t]*\\{(?:[ \\t;\\n]|#[^\\n]*)*n[ \\t]*(?:<-|=)[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*x[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*e[ \\t]*(?:<-|=)[ \\t]*(?:x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)]|[(][ \\t]*x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*S[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)])|[(][ \\t]*(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*L[ \\t]*(?:<-|=)[ \\t]*(?:base::)?floor[ \\t]*[(][ \\t]*4[ \\t]*\\*[ \\t]*[(][ \\t]*n[ \\t]*/[ \\t]*100[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*0?\\.25[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*s2[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*e[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)][ \\t]*/[ \\t]*n[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*for[ \\t]*[(][ \\t]*j[ \\t]*in[ \\t]+(?:seq_len[ \\t]*[(][ \\t]*L[ \\t]*[)]|1[ \\t]*:[ \\t]*L)[ \\t]*[)][ \\t]*(?:\\{(?:[ \\t;\\n]|#[^\\n]*)*(?:w[ \\t]*(?:<-|=)[ \\t]*(?:1[ \\t]*-[ \\t]*j[ \\t]*/[ \\t]*[(][ \\t]*L[ \\t]*\\+[ \\t]*1[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*j[ \\t]*/[ \\t]*[(][ \\t]*L[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*)?s2[ \\t]*(?:<-|=)[ \\t]*s2[ \\t]*\\+[ \\t]*2[ \\t]*\\*[ \\t]*(?:w|[(][ \\t]*1[ \\t]*-[ \\t]*j[ \\t]*/[ \\t]*[(][ \\t]*L[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:e[ \\t]*\\x5B[ \\t]*[(][ \\t]*j[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*:[ \\t]*n[ \\t]*\\x5D[ \\t]*\\*[ \\t]*e[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*[(][ \\t]*n[ \\t]*-[ \\t]*j[ \\t]*[)][ \\t]*\\x5D|e[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*[(][ \\t]*n[ \\t]*-[ \\t]*j[ \\t]*[)][ \\t]*\\x5D[ \\t]*\\*[ \\t]*e[ \\t]*\\x5B[ \\t]*[(][ \\t]*j[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*:[ \\t]*n[ \\t]*\\x5D)[ \\t]*[)][ \\t]*/[ \\t]*n[ \\t]*(?:;|(?:#[^\\n]*)?\\n|(?=\\}))(?:[ \\t;\\n]|#[^\\n]*)*\\}(?:[ \\t;\\n]|#[^\\n]*)*|(?!\\{)(?:[ \\t;\\n]|#[^\\n]*)*s2[ \\t]*(?:<-|=)[ \\t]*s2[ \\t]*\\+[ \\t]*2[ \\t]*\\*[ \\t]*(?:w|[(][ \\t]*1[ \\t]*-[ \\t]*j[ \\t]*/[ \\t]*[(][ \\t]*L[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:e[ \\t]*\\x5B[ \\t]*[(][ \\t]*j[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*:[ \\t]*n[ \\t]*\\x5D[ \\t]*\\*[ \\t]*e[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*[(][ \\t]*n[ \\t]*-[ \\t]*j[ \\t]*[)][ \\t]*\\x5D|e[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*[(][ \\t]*n[ \\t]*-[ \\t]*j[ \\t]*[)][ \\t]*\\x5D[ \\t]*\\*[ \\t]*e[ \\t]*\\x5B[ \\t]*[(][ \\t]*j[ \\t]*\\+[ \\t]*1[ \\t]*[)][ \\t]*:[ \\t]*n[ \\t]*\\x5D)[ \\t]*[)][ \\t]*/[ \\t]*n[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*)(?=(?:(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:[^()#;{}\\n]|[(](?:[^()#;{}\\n]|[(](?:[^()#;{}\\n]|[(][^()#;{}\\n]*[)])*[)])*[)])*|return[ \\t]*[(](?:[^()#;{}\\n]|[(](?:[^()#;{}\\n]|[(](?:[^()#;{}\\n]|[(][^()#;{}\\n]*[)])*[)])*[)])*[)])[ \\t]*(?:;|(?:#[^\\n]*)?\\n|\\}))(?:return[ \\t]*[(][ \\t]*|([A-Za-z.][\\w.]*)[ \\t]*(?:<-|=)[ \\t]*)?(?:[(][ \\t]*){0,2}(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:S|[(][ \\t]*S[ \\t]*[)])|(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:S|[(][ \\t]*S[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:S|[(][ \\t]*S[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:S|[(][ \\t]*S[ \\t]*[)])|(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:S|[(][ \\t]*S[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:S|[(][ \\t]*S[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:s2|[(][ \\t]*s2[ \\t]*[)])|(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])|n[ \\t]*\\*[ \\t]*(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*\\*[ \\t]*n)[ \\t]*[)]|(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])[ \\t]*/[ \\t]*(?:s2|[(][ \\t]*s2[ \\t]*[)])|(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*/[ \\t]*(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])|n[ \\t]*/[ \\t]*(?:n[ \\t]*/[ \\t]*(?:s2|[(][ \\t]*s2[ \\t]*[)])|(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*/[ \\t]*n)|(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*/[ \\t]*n[ \\t]*/[ \\t]*n)|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:S|[(][ \\t]*S[ \\t]*[)])|(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:S|[(][ \\t]*S[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:S|[(][ \\t]*S[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:(?:S|[(][ \\t]*S[ \\t]*[)])|(?:(?:base::)?cumsum[ \\t]*[(][ \\t]*(?:e|x[ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*x[ \\t]*[)])[ \\t]*[)]|e[ \\t]*\\|>[ \\t]*(?:base::)?cumsum[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|(?:S|[(][ \\t]*S[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:S|[(][ \\t]*S[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:s2|[(][ \\t]*s2[ \\t]*[)])|(?:s2|[(][ \\t]*s2[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)|[(][ \\t]*n(?:[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[ \\t]*\\*[ \\t]*n)[ \\t]*[)])))(?:[ \\t]*[)]){0,3}(?:[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t;\\n]|#[^\\n]*)*(?:return[ \\t]*[(][ \\t]*(?=[A-Za-z.])\\1[ \\t]*[)]|(?=[A-Za-z.])\\1))?[ \\t]*(?:;|(?:#[^\\n]*)?\\n|(?=\\}))(?:[ \\t;\\n]|#[^\\n]*)*\\})[\\s\\S]*$","gate":true,"ok":"Spot on! Accumulating e with cumsum() and squaring S instead of e is what lets KPSS catch sustained drift, returning 0.943.","no":"Check both blanks: the first builds the running total of residuals e, and the second squares that running total (not raw e) in the numerator."}
::hint Use `cumsum()` on `e` for the first blank, then pass `S` into `sum(____^2)` on the return line.
::solution
```r
# Complete the partial sum and final KPSS ratio
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

kpss_level <- function(x) {
  n <- length(x)
  e <- x - mean(x)
  S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25)
  s2 <- sum(e^2) / n
  for (j in seq_len(L)) {
    w <- 1 - j / (L + 1)
    s2 <- s2 + 2 * w * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  }
  sum(S^2) / (n^2 * s2)
}

round(kpss_level(mwh), 3)
#> [1] 0.943
```

=== step === concept

## Why log() tames expanding percentage swings

::prose-only explains how log() converts multiplicative doubling into equal additive steps before running it on Cedarline

KPSS confirmed raw `mwh` is non-stationary (`0.943`, well above `0.739`). Now repair **one break at a time**, starting with the fivefold jump in spread (`2.19` to `11.46` MWh).

When swings grow alongside the level, doubling from `14` to `28` to `56` adds `+14` then `+28` on the raw scale, making later jumps look twice as wide.

After taking the natural logarithm with `log()`, both doublings add the exact same `+0.69` (`log(2) = 0.69`). That turns multiplicative, percentage-like growth into equal-sized steps.

=== step === concept

## First fix: apply log() to Cedarline in R

Now apply `log()` to `mwh` and re-check both the yearly spreads and KPSS (using the same `kpss_level()` helper we just built, condensed with `;` between short lines).

```r
# Apply log() to stabilize spread, then re-check yearly SDs and KPSS
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)
yr <- factor(rep(c("Year 1", "Year 2", "Year 3"), each = 12))
kpss_level <- function(x) {
  n <- length(x); e <- x - mean(x); S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25); s2 <- sum(e^2) / n
  for (j in seq_len(L)) s2 <- s2 + 2 * (1 - j / (L + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  sum(S^2) / (n^2 * s2)
}

log_mwh <- log(mwh)
round(tapply(log_mwh, yr, sd), 3)
round(kpss_level(log_mwh), 3)
#> Year 1 Year 2 Year 3 
#>  0.123  0.149  0.215 
#> [1] 0.976
```

Notice the units shifted to log-MWh, where small changes represent approximate percentage moves. The Year 3 to Year 1 spread ratio shrank from `5.23x` (`11.46 / 2.19`) down to `1.75x` (`0.215 / 0.123`).

The leftover gap comes from the upward climb inside each year and the sharper Year 3 jump (including Month 32's jump from `55.5` to `67.5`).

Crucially, `kpss_level(log_mwh)` actually edged up to `0.976` (still far above `0.739`). Logging straightened the curve into a steady upward ramp, so it did **not** remove the drifting level.

=== step === quiz

## Quick check: what log() fixes and leaves behind

Before moving to the second fix, lock in what `log(mwh)` changed (Year 3/Year 1 spread ratio dropped from `5.23x` to `1.75x`, KPSS moved from `0.943` to `0.976`, still above `0.739`).

::fill-blank {"gate":true, "prompt":"Taking log() shrank the jump in ___ from 5.23x down to 1.75x, yet left the upward ___ in place, so KPSS still tells us to ___ the null hypothesis.", "blanks":["spread","drift","reject"], "bank":["spread","drift","reject","keep","lag","season"], "ok":"Exactly right! log() tames expanding spread, not a drifting level, so KPSS (0.976 is above 0.739) still rejects H0.", "no":"Remember log() compresses wide swings when a series grows proportionally, while the upward climb remains and KPSS stays above 0.739."}
::hint Compare the before/after SD ratio (5.23x vs 1.75x) with the KPSS score (0.943 vs 0.976).

=== step === concept

## Second fix: remove drift with diff()

Now that swings sit on the log scale, remove the upward drift by taking **first differences** with `diff(log(mwh))`. Because `log(mwh[t]) - log(mwh[t - 1]) = log(mwh[t] / mwh[t - 1])`, small monthly moves closely match the fractional growth rate.

For example, a `+5%` rise gives `log(1.05) = 0.049`, unlike a huge `+100%` doubling at `log(2) = 0.69`. Taking differences shrinks the vector from 36 values to 35 (`Year 1` has 11 entries because Month 1 has no prior month to subtract).

```r
# Take first differences on the log scale and check SDs, KPSS, and ACF
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)
yr_d <- factor(c(rep("Year 1", 11), rep("Year 2", 12), rep("Year 3", 12)))
kpss_level <- function(x) {
  n <- length(x); e <- x - mean(x); S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25); s2 <- sum(e^2) / n
  for (j in seq_len(L)) s2 <- s2 + 2 * (1 - j / (L + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  sum(S^2) / (n^2 * s2)
}

dl <- diff(log(mwh))
c(n = length(dl), mean = round(mean(dl), 3), kpss = round(kpss_level(dl), 3))
round(tapply(dl, yr_d, sd), 3)
round(acf(dl, lag.max = 4, plot = FALSE)$acf[-1], 3)
#>      n   mean   kpss 
#> 35.000  0.045  0.063 
#> Year 1 Year 2 Year 3 
#>  0.072  0.070  0.069 
#> [1]  0.094 -0.005 -0.220  0.001
```

Every single diagnostic snapped into place! The monthly log-change hovers around a constant mean of `0.045` (about 4.5% growth per month), the yearly SDs are virtually identical (`0.072`, `0.070`, `0.069`), and all four ACF correlations sit inside the plus or minus `0.33` noise band (`1.96 / sqrt(35)`).

Most importantly, KPSS plummeted from `0.976` down to `0.063`, far below the 10% cutoff of `0.347`. We do not reject `H0`: `diff(log(mwh))` passes as level-stationary.

=== step === concept

## See why KPSS dropped from 0.943 to 0.063

Put the partial sums `S` of raw `mwh` beside those of `diff(log(mwh))` to see what the test statistic actually reacted to.

<img src="www/lesson-diagrams/Stationarity-and-Unit-Root-Tests-KPSS/kpss-pipeline.svg" alt="Two-panel plot comparing the deep negative cumulative residual bowl of raw mwh (KPSS 0.943) against the near-zero ribbon of diff(log(mwh)) (KPSS 0.063), above a critical value ruler at 0.347, 0.463, and 0.739" class="lesson-diagram">

On raw `mwh`, the first 16 months all sit below the `35.6` average, driving `S` down to `-236.7` and pushing KPSS to `0.943` in the red reject zone past `0.739`. On `diff(log(mwh))`, positive and negative surprises cancel around `0.045`, leaving KPSS at `0.063` deep inside the green safe zone below `0.347`.

=== step === concept

## Why you cannot skip log() and only run diff()

It is tempting to skip `log()` and go straight to `diff(mwh)`. Run that shortcut on Cedarline to see the trap it creates.

```r
# Compare raw diff(mwh) without log() against the KPSS score and yearly SDs
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)
yr_d <- factor(c(rep("Year 1", 11), rep("Year 2", 12), rep("Year 3", 12)))
kpss_level <- function(x) {
  n <- length(x); e <- x - mean(x); S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25); s2 <- sum(e^2) / n
  for (j in seq_len(L)) s2 <- s2 + 2 * (1 - j / (L + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  sum(S^2) / (n^2 * s2)
}

dr <- diff(mwh)
round(tapply(dr, yr_d, sd), 2)
round(kpss_level(dr), 3)
#> Year 1 Year 2 Year 3 
#>   1.32   2.32   3.94 
#> [1] 0.189
```

Look closely at that result: `kpss_level(diff(mwh))` drops to `0.189`, well below `0.347`! Yet the yearly standard deviation of `diff(mwh)` still nearly **triples** from `1.32` MWh in Year 1 to `3.94` MWh in Year 3 (`3.94 / 1.32 = 2.98`).

The level KPSS test targets a drifting mean or unit root, so it can pass even when spread (volatility) keeps expanding.

You also cannot reverse the order and call `log(diff(mwh))`: whenever demand dips (like Month 4 minus Month 3: `17.2 - 17.4 = -0.2`), `diff()` turns negative and `log()` returns `NaN` (not a number). Always apply `log()` first, then `diff()`, and check spread across time chunks alongside KPSS.

=== step === tryit

## Your turn: stabilize and difference Cedarline

Now run the full two-step repair yourself. Transform `mwh` onto the natural log scale into `log_mwh` with `log()`, then take first differences into `dl` with `diff()` so the final line prints the new KPSS statistic.

```r
# Transform mwh to the log scale, take first differences, and check KPSS
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

kpss_level <- function(x) {
  n <- length(x); e <- x - mean(x); S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25); s2 <- sum(e^2) / n
  for (j in seq_len(L)) s2 <- s2 + 2 * (1 - j / (L + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  sum(S^2) / (n^2 * s2)
}

log_mwh <- ____
dl <- ____
round(kpss_level(dl), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|[\\n;{])[ \\t]*log_mwh(?:[ \\t]*\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<-|=(?![=]))[\\s\\S]*(?:^|[\\n;{])[ \\t]*log_mwh(?:[ \\t]*\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<-|=(?![=])))(?![\\s\\S]*(?:^|[\\n;{])[ \\t]*dl(?:[ \\t]*\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<-|=(?![=]))[\\s\\S]*(?:^|[\\n;{])[ \\t]*dl(?:[ \\t]*\\x5B[^\\x5D\\n]*\\x5D)?[ \\t]*(?:<-|=(?![=])))(?![\\s\\S]*(?:^|[\\n;{])[ \\t]*dl[ \\t]*(?:<-|=(?![=]))[^#\\n;]*\\blog_mwh\\b[\\s\\S]*(?:^|[\\n;{])[ \\t]*log_mwh[ \\t]*(?:<-|=(?![=])))(?=[\\s\\S]*(?:^|[\\n;{])[ \\t]*log_mwh[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|[\\n;{])[ \\t]*dl[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?diff[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:log_mwh|(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]))(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:differences[ \\t]*=[ \\t]*)?1L?)?|differences[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*)?1L?)?|1L?(?:[ \\t]*,[ \\t]*(?:(?:lag|differences)[ \\t]*=[ \\t]*)?1L?)?))?[ \\t]*[)]|(?:log_mwh|(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]))[ \\t]*\\|>[ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*(?:lag[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:differences[ \\t]*=[ \\t]*)?1L?)?|differences[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*)?1L?)?|1L?(?:[ \\t]*,[ \\t]*(?:(?:lag|differences)[ \\t]*=[ \\t]*)?1L?)?)?[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?diff[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:log_mwh|(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]))(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:differences[ \\t]*=[ \\t]*)?1L?)?|differences[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*)?1L?)?|1L?(?:[ \\t]*,[ \\t]*(?:(?:lag|differences)[ \\t]*=[ \\t]*)?1L?)?))?[ \\t]*[)]|(?:log_mwh|(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?mwh(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]|mwh[ \\t]*\\|>[ \\t]*(?:base::)?log[ \\t]*[(][ \\t]*(?:(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1L?[ \\t]*[)])?[ \\t]*[)]))[ \\t]*\\|>[ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*(?:lag[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:differences[ \\t]*=[ \\t]*)?1L?)?|differences[ \\t]*=[ \\t]*1L?(?:[ \\t]*,[ \\t]*(?:lag[ \\t]*=[ \\t]*)?1L?)?|1L?(?:[ \\t]*,[ \\t]*(?:(?:lag|differences)[ \\t]*=[ \\t]*)?1L?)?)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Clean pass! Taking log() first and diff() second produces 35 steady monthly log-changes with KPSS = 0.063 (well below 0.347).","no":"Make sure log_mwh takes the natural log of mwh first, and dl applies diff() to log_mwh (not raw mwh, and not log after diff)."}
::hint Apply `log()` to `mwh` on the first blank, then pass `log_mwh` into `diff()` on the second blank.
::solution
```r
# Transform mwh to the log scale, take first differences, and check KPSS
mwh <- c(14, 15.9, 17.4, 17.2, 16.7, 18.3, 19, 20.5, 19.6, 18.1, 19.6, 22.2,
         25.2, 27.2, 29.7, 32.6, 37.2, 37.9, 38.5, 35.5, 36.4, 37.7, 40.1, 36.9,
         40.7, 41.3, 42.5, 41.7, 46.3, 50.3, 55.5, 67.5, 63.3, 65.4, 66, 68.3)

kpss_level <- function(x) {
  n <- length(x); e <- x - mean(x); S <- cumsum(e)
  L <- floor(4 * (n / 100)^0.25); s2 <- sum(e^2) / n
  for (j in seq_len(L)) s2 <- s2 + 2 * (1 - j / (L + 1)) * sum(e[(j + 1):n] * e[1:(n - j)]) / n
  sum(S^2) / (n^2 * s2)
}

log_mwh <- log(mwh)
dl <- diff(log_mwh)
round(kpss_level(dl), 3)
#> [1] 0.063
```

=== step === concept

## Compare all four versions side by side

Before locking in the workflow, put every version of Cedarline's charging series in one table so the role of each fix is unmistakable.

| Series | Year 3 / Year 1 SD ratio | KPSS stat | Decision (vs critical values) | Ready for ARIMA? |
|---|---|---|---|---|
| `mwh` (raw) | `5.23x` (`11.46 / 2.19`) | `0.943` | Reject `H0` (`p < 0.01`) | No: drifting mean and expanding spread |
| `log(mwh)` | `1.75x` (`0.215 / 0.123`) | `0.976` | Reject `H0` (`p < 0.01`) | No: spread tamed, mean still climbs |
| `diff(mwh)` | `2.98x` (`3.94 / 1.32`) | `0.189` | Do not reject `H0` | No: spread still triples |
| `diff(log(mwh))` | `0.96x` (`0.069 / 0.072`) | `0.063` | Do not reject `H0` | Yes: steady mean, spread, and ACF |

Ratios compare the rounded Year 3 and Year 1 standard deviations printed earlier. Only combining `log()` and `diff()` clears all three checks at once: flat mean, constant spread across years, and quiet autocorrelation.

=== step === quiz

## Quick check: order the stationarity workflow

Put these four practical steps in the order you should run them before fitting an ARIMA model.

::reorder {"gate":true, "prompt":"Drag the four steps into the right order from first to last.", "ok":"You have the full workflow in order: inspect first, test raw data, transform variance before differencing, then verify all three diagnostics again.", "no":"Think about what order caught both the expanding spread and the drifting mean on Cedarline: inspect, test raw, fix spread then drift, and re-verify."}
- Inspect the series and compare mean, spread, and ACF across time chunks
- Run the KPSS test on the raw series with stationarity in H0
- Apply log() if spread expands with level, then diff() if KPSS rejects H0
- Re-check yearly spread, ACF, and KPSS on the transformed series
::hint Begin with inspecting the raw data and end by confirming the fix worked.

=== step === quiz

## Final check: make the modeling call

Suppose a second 36-month highway charging corridor produces `KPSS = 0.21` after taking `diff(log(x))`. Its Year 1, Year 2, and Year 3 standard deviations on that transformed series are `0.08`, `0.08`, and `0.09`, and all ACF lags sit inside plus or minus `0.33`. Remember the KPSS level 10% critical value is `0.347`. What should you conclude?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! Because 0.21 is below 0.347, you do not reject H0 of stationarity, and steady yearly SDs plus quiet ACF lags confirm the series is ready for modeling.", "no":"Remember KPSS puts stationarity in H0 and rejects only when the statistic exceeds critical values like 0.347 (10%) or 0.463 (5%)."}
- Reject H0 because 0.21 is below 0.347, so difference the series a second time
- Do not reject H0 (0.21 is below 0.347); with steady yearly spread and quiet ACF lags, treat the series as stationary
- Skip checking spread because a low KPSS score guarantees constant variance
- Switch to diff(x) without log() because KPSS prefers raw MWh units
::hint Compare 0.21 against the 10% cutoff (0.347), then remember what happens to H0 when a KPSS statistic is small.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [Hyndman and Athanasopoulos, Forecasting: Principles and Practice (3rd ed.), Section 9.1 Stationarity and differencing](https://otexts.com/fpp3/stationarity.html)
- [Kwiatkowski, Phillips, Schmidt, and Shin (1992), Testing the null hypothesis of stationarity against the alternative of a unit root, Journal of Econometrics 54(1-3), 159-178](https://doi.org/10.1016/0304-4076%2892%2990104-Y)
- [R urca package on CRAN (ur.kpss implementation)](https://CRAN.R-project.org/package=urca)
- [feasts package reference: unitroot_kpss](https://feasts.tidyverts.org/reference/unitroot_kpss.html)
- [R stats package manual: acf autocorrelation and covariance function](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html)

=== step === complete

## You can test and fix stationarity with KPSS

You can now spot the three ways a time series breaks stationarity (drifting mean, expanding spread, and persistent autocorrelation) and explain why KPSS reverses the usual null hypothesis so that a large statistic rejects steadiness.

By computing the level KPSS statistic in base R alongside yearly standard deviations and autocorrelations, you diagnosed Cedarline's raw series (`0.943`), saw why `log()` alone leaves drift intact (`0.976`), and saw why `diff()` alone (`0.189`) hides expanding spread (`1.32` to `3.94` MWh, `2.98x`).

You then verified that `diff(log(mwh))` settles cleanly at `0.063`. Next, you will take differencing further with regular and seasonal differencing patterns.
