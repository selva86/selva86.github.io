---
title: "Volatility Modeling with ARCH and GARCH Lesson 1: Conditional heteroskedasticity and volatility clustering"
description: "Diagnose volatility clustering in daily container freight returns by contrasting ACF of returns with ACF of squared returns, tracking rolling volatility, and measuring where a constant-variance 95% interval breaks."
post_type: "LESSON"
curriculum_id: "5.100.1"
course_id: "ts-volatility"
course_title: "Volatility Modeling with ARCH and GARCH"
course_lesson: "1"
course_total: "6"
course_landing: "Volatility-Modeling-ARCH-and-GARCH-Course.html"
course_prev: ""
course_next: "ARCH-Models.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "14"
catalog_blurb: "Spot volatility clustering and see when constant prediction bands fail"
---

=== step === cover
## Conditional heteroskedasticity and volatility clustering

<img src="www/lesson-scenes/Conditional-Heteroskedasticity-and-Volatility-Clustering.webp" alt="Calm charcoal return wave inside two parallel emerald green rails erupting on the right into sharp amber spikes that break past both rails, lifting a tilted kraft-tan shipping container" class="lesson-scene-img">

A freight planner sets a weekly cash reserve for daily container spot rates on the Shanghai-to-Rotterdam lane. Most weeks are quiet, and a single 95% band built from the year's overall spread leaves generous unused cushion sitting idle.

Then a port disruption strikes. Daily swings repeatedly jump past 5% (and peak past 8%) across multi-week bursts, breaking right through that fixed band again and again. Yet on the year-end dashboard, the band still covers 93% of all trading days, almost hitting its 95% target.

Why can one fixed-width band look nearly healthy for the year while failing right when swings threaten the budget?

=== step === concept
## Quiet weeks and disruption weeks

Start with two tiny snapshots of daily container freight moves (in percent) from a simulated 300-day route: five calm days from early in the year beside five days inside a port disruption.

| Calm days (21 to 25) | Daily move (%) | Disruption days (81 to 85) | Daily move (%) |
| --- | ---: | --- | ---: |
| Day 21 | +0.41 | Day 81 | -3.01 |
| Day 22 | -1.85 | Day 82 | +4.77 |
| Day 23 | +0.58 | Day 83 | +1.00 |
| Day 24 | -0.61 | Day 84 | +4.22 |
| Day 25 | +1.57 | Day 85 | +5.79 |

Notice what repeats across adjacent days. In the calm stretch, every move stays below 2%; in the disruption stretch, large swings arrive back-to-back, including both drops and jumps. Even day 83 is smaller (+1.00%), showing that a rough week widens the range of moves rather than guaranteeing a huge move every single day.

That bunching of calm days with calm days and turbulent days with turbulent days is **volatility clustering**.

Because the spread of tomorrow's daily move (return) shifts depending on recent turbulence, the series exhibits **conditional heteroskedasticity** (non-constant variance, or squared spread, conditioned on the past), rather than **homoskedasticity** (constant spread over time).

=== step === quiz
## Quick check: reading the pattern

Suppose a shipping route shows volatility clustering during a canal closure. Which pattern matches that behavior?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Volatility clustering groups large magnitudes together while their signs can still bounce unpredictably up and down.", "no":"Look at whether clustering tracks the sign of returns or the size of swings. A run of positive-only gains describes a trend, not changing spread."}
- Spot rates climb steadily every day with only positive returns.
- Large swings cluster next to large swings, flipping between sharp gains and sharp drops.
- Yesterday's exact percent return reliably repeats with the same sign today.
::hint Ask yourself whether day 81 (-3.01%) and day 82 (+4.77%) share a sign or share a size.

=== step === concept
## Set up calm and burst regimes

That pattern is easy to spot across ten days; next, we simulate the full 300-day route in R. We build a realistic USD price path first so we can apply the real-world price-to-return conversion formula shortly.

First, `set.seed(181)` locks the random draw when we generate the 300 daily shocks so your numbers match ours, and `n <- 300` sets the number of trading days. `rep("calm", n)` repeats `"calm"` 300 times, then days `c(71:100, 201:230)` are marked `"burst"`.

Next, `ifelse()` picks one value when a condition is true and another when false. Here it assigns each day's standard deviation (`sigma`, in decimals, ready for the price formula ahead): `0.007` (`0.7%`) on calm days and `0.040` (`4.0%`) on burst days.

```r
# Label 300 calm and burst days and assign each day's volatility
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
c(calm = sum(regime == "calm"), burst = sum(regime == "burst"))
#>  calm burst
#>   240    60
```

Because `==` returns `TRUE` (counted as `1`) and `FALSE` (counted as `0`), `sum()` counts each matching day, giving 240 calm days (`80%` of the year) and 60 burst days split across two 30-day disruption windows.

=== step === concept
## Draw day-varying shocks with rnorm()

Now that every day has its own `sigma`, we draw a random shock for each day.

`rnorm(n, mean = 0, sd = sigma)` draws random **normal (bell-curve)** shocks centered at `0`, where R pairs draw 1 with `sigma[1]`, draw 2 with `sigma[2]`, and so on (`0.007` on calm days or `0.040` on burst days). That symmetric bell-curve shape is also why `1.96 * sd` gives a 95% band later.

```r
# Preview 3 calm draws (sd = 0.007) beside 3 burst draws (sd = 0.040)
set.seed(181)
sd_demo <- c(0.007, 0.007, 0.007, 0.040, 0.040, 0.040)
round(rnorm(6, mean = 0, sd = sd_demo), 3)
#> [1] -0.003  0.001  0.004  0.068  0.031  0.012
```

The three calm draws stay close to zero (`-0.003`, `0.001`, and `0.004`, roughly `-0.3%` to `+0.4%`), while the three burst draws stretch much further (`0.068`, `0.031`, and `0.012`, roughly `+1.2%` to `+6.8%`; these three happened to land positive by chance, though negative swings are equally likely).

Raising `sd` from `0.007` to `0.040` keeps the center at `0` while making the bell curve almost six times wider.

=== step === quiz
## Quick check: day-varying shocks

In `rnorm(n, mean = 0, sd = sigma)`, what happens on a burst day where `sigma[i]` is `0.040` instead of `0.007`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. R pairs draw 1 with sigma[1], draw 2 with sigma[2], and so on, so a burst day draws its shock from a bell curve centered at 0 with standard deviation 0.040 (almost six times wider than a calm day).", "no":"Remember what the sd argument controls in rnorm(): the mean stays 0, while each day draws from a bell curve matching its own sigma entry."}
- R averages the whole sigma vector and uses that single spread on every day.
- That day draws its random daily shock from a wider bell curve with SD 0.040.
- Every burst day gets the exact same fixed jump of +0.040.
::hint Check whether passing a 300-entry vector to sd gives R one spread per day or one overall average.
::hint Remember that rnorm() still draws randomly around mean = 0 rather than returning a fixed constant.

=== step === concept
## Turn daily shocks into price factors with exp()

Now that we can draw random daily shocks with `rnorm()`, we turn them into positive dollar container prices.

Suppose a 40-foot container starts at `$2,400` and receives a shock of `+0.01` or `-0.005`. Run `exp()` on those two shocks first to see the exact price multipliers:

```r
# Preview how exp() turns small log shocks into price factors
round(exp(c(0.01, -0.005)), 3)
#> [1] 1.010 0.995
round(2400 * exp(c(0.01, -0.005)), 0)
#> [1] 2424 2388
```

A shock of `+0.01` becomes the multiplier `1.010`, lifting `$2,400` to `$2,424` (about `+1%`). A shock of `-0.005` becomes `0.995`, nudging `$2,400` down to `$2,388` (about `-0.5%`).

Because `exp()` raises the constant *e* (about `2.718`) to any power, it turns each shock into a **multiplicative price factor** that stays strictly above `0` even for huge negative drops, keeping every simulated price positive. And because `exp()` is the inverse of the natural log (`log()`), taking log changes later recovers these shocks cleanly.

=== step === concept
## Stack daily shocks into the 300-day spot price path

Next, `cumsum()` computes the **running (cumulative) total** of daily log shocks so each move stacks onto the previous level. Starting at `0` on day 0 and applying two shocks (`+0.010` and `-0.005`) produces 3 prices for 2 daily moves:

| Day | Log shock | `cumsum()` total | Price (`2400 * exp(total)`) |
| --- | ---: | ---: | ---: |
| Day 0 | `0` (start) | `0.000` | `$2,400` |
| Day 1 | `+0.010` | `+0.010` | `$2,424` |
| Day 2 | `-0.005` | `+0.005` | `$2,412` |

In the same way, prepending `0` to `cumsum(rnorm(n, mean = 0, sd = sigma))` inside `exp()` compounds every daily move multiplicatively (because `exp(a + b) = exp(a) * exp(b)`), giving 301 prices for 300 daily moves. Each R step rebuilds `spot` from `set.seed(181)` so you can run it on its own.

```r
# Simulate 300 daily container freight spot prices (301 levels)
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
round(c(min_spot = min(spot), max_spot = max(spot)), 0)
#> min_spot max_spot
#>     2309     3810
```

Across the 300 trading days, rates dip only slightly below the `$2,400` starting level to `$2,309` (`min_spot`) and climb to `$3,810` (`max_spot`), keeping every simulated quote positive and in a realistic spot-rate range.

=== step === concept
## Turn spot prices into percent returns

Raw container rates (`spot`, in USD per 40-foot box) wander up and down in level, starting at `$2,400`. A move from `$2,400` to `$2,424` is a `+1.00%` plain change, while `100 * diff(log(c(2400, 2424)))` equals `100 * log(2424 / 2400) = 0.995%` (nearly identical for small daily moves).

Taking `diff(log(spot))` turns consecutive price levels into daily relative log changes, and multiplying by `100` expresses small moves as approximate daily percent returns (`r`), dropping 301 prices back to 300 daily moves.

```r
# Rebuild the 300-day spot path and convert prices into percent log returns
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
round(head(r, 6), 2)
#> [1] -0.29  0.09  0.38  1.19  0.54  0.22
round(c(mean_r = mean(r), sd_r = sd(r)), 2)
#> mean_r   sd_r
#>   0.07   1.73
```

The first six calm days stay modest, between `-0.29%` and `+1.19%` (`-0.29`, `0.09`, `0.38`, `1.19`, `0.54`, `0.22`). The average daily return (`mean_r`) is near zero at `0.07%`, while a single overall standard deviation (`sd_r`) summarizes the whole year as `1.73%`.

=== step === quiz
## Predict what squaring changes

Raw returns flip between plus and minus signs, so positive and negative shocks cancel out in an average. Before plotting all 300 days, predict what squaring returns (`r^2`) changes on this rough four-day stretch:

::predict {"correct":3, "gate":true, "code":"r_week <- c(-6.0, 5.5, -4.5, 6.2)\nround(c(mean_r = mean(r_week), mean_r2 = mean(r_week^2)), 2)", "ok":"Right. The negative and positive moves nearly cancel to 0.30, while squaring preserves every swing so mean_r2 jumps to 31.24.", "no":"Remember how signs behave: averaging raw returns lets -6.0 and +6.2 cancel, whereas squaring turns every negative return positive before averaging."}
- mean_r = 5.55, mean_r2 = 31.24
- mean_r = 0.30, mean_r2 = 0.09
- mean_r = 0.30, mean_r2 = 31.24
::hint Add the four raw numbers first (-6.0 + 5.5 - 4.5 + 6.2), then square each number before averaging.

=== step === concept
## Why raw returns hide the cluster

Now see that exact squaring effect across all 300 trading days in both panels below.

Look at all 300 daily returns stacked above their squared values (`r^2`, measured in percent squared). Shaded amber windows mark the two disruption bursts, and the dashed emerald lines show a single constant 95% band (`-3.31%` to `+3.46%`, computed as `mean +/- 1.96 * sd` using the full year's unrounded returns) drawn from the whole year's overall spread.

<img src="www/lesson-diagrams/Conditional-Heteroskedasticity-and-Volatility-Clustering/returns-vs-squared.svg" alt="Two-panel chart across 300 trading days. Top panel plots daily percent returns with amber bursts breaking outside the dashed constant 95 percent band (-3.31% to +3.46%). Bottom panel plots squared returns turning negative and positive spikes into tall positive clusters." class="lesson-diagram">

In the top panel, turbulent days bounce unpredictably between sharp gains and sharp drops. Because a big move is followed sometimes by a move in the same direction and sometimes in the opposite direction, positive and negative day-to-day pairings cancel out when you check whether yesterday's return predicts tomorrow's return.

Squaring each return in the bottom panel wipes out the minus signs and measures **magnitude** instead of direction. Every wild drop flips upward beside wild gains, turning both disruption bursts into unmistakable blocks of height.

=== step === concept
## Contrasting autocorrelation of r and r^2

The 300-day chart shows those squared-return bursts visually; next, we check whether large squared moves persist from one day to the next.

The **autocorrelation function** (`acf()`) measures how strongly today's value correlates with its value `k` days earlier (called lag `k`), from `-1` to `+1`.

Passing `lag.max = 10` and `plot = FALSE` tells R to keep lags 0 to 10 as numbers instead of plotting, `$acf` pulls out those stored values, and `[-1]` drops lag `0` because every series correlates `1.000` with itself.

```r
# Contrast lag 1 to 10 autocorrelation of returns and squared returns
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
acf_r <- acf(r, lag.max = 10, plot = FALSE)$acf[-1]
acf_r2 <- acf(r^2, lag.max = 10, plot = FALSE)$acf[-1]
round(data.frame(lag = 1:10, acf_r = acf_r, acf_r2 = acf_r2), 3)
#>    lag  acf_r acf_r2
#> 1    1 -0.062  0.347
#> 2    2 -0.035  0.280
#> 3    3  0.005  0.341
#> 4    4  0.070  0.285
#> 5    5  0.022  0.319
#> 6    6 -0.008  0.182
#> 7    7 -0.022  0.198
#> 8    8  0.038  0.366
#> 9    9  0.013  0.251
#> 10  10 -0.066  0.270
```

Across lags 1 to 10, raw returns (`acf_r`) hover right around zero (`-0.066` to `+0.070`), while squared returns (`acf_r2`) stay clearly elevated (`0.182` to `0.366`).

=== step === quiz
## Quick check: why append [-1]?

When extracting lags 1 to 10 with `acf(r, lag.max = 10, plot = FALSE)$acf[-1]`, why do we drop the first entry?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. The first entry is lag 0, which compares each day with itself and is always 1.000, so [-1] leaves lags 1 to 10.", "no":"Look at which lag sits first in $acf: comparing a series with itself adds no information about past days."}
- R returns an extra NA placeholder at the start of every autocorrelation vector.
- The first entry is lag 0, where every series correlates 1.000 with itself.
- Lag 1 is always negative and would distort the table of squared returns.
::hint Remember what lag 0 measures when a value is paired with itself from 0 days earlier.

=== step === concept
## How big is random wiggle alone?

Those `acf_r2` values reach `0.182` to `0.366`, so how large must an autocorrelation be to beat pure chance?

Even when 300 daily returns are truly independent with constant variance, sample autocorrelations still wiggle randomly around `0` instead of equaling `0` exactly. That typical wiggle (standard error) is about `1 / sqrt(n)` and shrinks as `n` grows, so roughly 95% of random lags fall inside `+/- 1.96 / sqrt(n)`.

```r
# Compute the 95% reference band for independent returns (n = 300)
n <- 300
round(1.96 / sqrt(n), 3)
#> [1] 0.113
```

That gives a reference band from `-0.113` to `+0.113`. Every lag 1 to 10 of `acf_r` (`-0.066` to `+0.070`) sits quietly inside that band, giving no sign that past returns predict tomorrow's direction. Yet every single lag 1 to 10 of `acf_r2` (`0.182` to `0.366`) sits far above `+0.113`, exposing strong, persistent clustering in volatility.

=== step === widget
## Inspect the squared-return autocorrelation

Toggle between `bar` and `line` to view lags 1 through 10 (two trading weeks) of `acf(r^2)` from the freight returns. Notice how persistence never collapses to zero after lag 1: elevated volatility lasts at least two trading weeks. Press Run to plot the chart with the dashed `0.113` reference line.

::widget chart-plotter {"data":[{"x":1,"y":0.347},{"x":2,"y":0.28},{"x":3,"y":0.341},{"x":4,"y":0.285},{"x":5,"y":0.319},{"x":6,"y":0.182},{"x":7,"y":0.198},{"x":8,"y":0.366},{"x":9,"y":0.251},{"x":10,"y":0.27}],"geoms":["bar","line"],"x":"lag","y":"acf_r2","code":{"bar":"ggplot(df, aes(factor(lag), acf_r2)) +\n  geom_col() +\n  geom_hline(yintercept = 0.113, linetype = \"dashed\")","line":"ggplot(df, aes(lag, acf_r2)) +\n  geom_line() +\n  geom_point() +\n  geom_hline(yintercept = 0.113, linetype = \"dashed\")"}}

=== step === quiz
## Match each clue to its meaning

Pair each diagnostic clue from the freight series with what it actually tells the planner.

::match {"gate":true, "prompt":"Match each diagnostic quantity to its plain-English reading.", "pairs":[["acf(r) inside +/- 0.113","Past returns do not predict tomorrow's direction"],["acf(r^2) between 0.18 and 0.37","Large moves persistently follow large moves"],["r^2 (percent squared)","Swing size after removing positive or negative sign"]], "ok":"Clean match. Keep direction (r) separate from magnitude (r^2): a series can be unpredictable in sign yet strongly clustered in spread.", "no":"Focus on what squaring keeps and discards. Raw r carries sign; r^2 carries only size."}
::hint Ask which quantity discards minus signs without yet measuring correlation across lags.

=== step === tryit
## Try it: compare acf(r) and acf(r^2)

Fill the two blanks so `acf_r` holds lags 1 to 5 of `acf()` for raw returns `r`, and `acf_r2` holds lags 1 to 5 for squared returns `r^2`. Keep `lag.max = 5`, `plot = FALSE`, and `[-1]` to drop lag 0.

```r
# Compute lag 1 to 5 autocorrelations of returns and squared returns
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))

acf_r <- acf(____, lag.max = 5, plot = FALSE)$acf[-1]
acf_r2 <- acf(____, lag.max = 5, plot = FALSE)$acf[-1]
round(cbind(lag = 1:5, acf_r = acf_r, acf_r2 = acf_r2), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\bacf_r\\b)(?=[\\s\\S]*\\bacf_r2\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acf_r[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*acf_r[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acf_r2[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*acf_r2[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acf_r[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*r[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*)?5[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*)?(?:FALSE|F)[ \\t]*[)]\\$acf[ \\t]*(?:\\x5B[ \\t]*-[ \\t]*1[ \\t]*(?:,[ \\t]*1[ \\t]*,[ \\t]*1)?[ \\t]*\\x5D|\\x5B[ \\t]*2[ \\t]*:[ \\t]*6[ \\t]*\\x5D)[ \\t]*[)]|(?:stats::)?acf[ \\t]*[(][ \\t]*r[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*)?5[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*)?(?:FALSE|F)[ \\t]*[)]\\$acf[ \\t]*(?:\\x5B[ \\t]*-[ \\t]*1[ \\t]*(?:,[ \\t]*1[ \\t]*,[ \\t]*1)?[ \\t]*\\x5D|\\x5B[ \\t]*2[ \\t]*:[ \\t]*6[ \\t]*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acf_r2[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:r[ \\t]*\\^[ \\t]*2|[(][ \\t]*r[ \\t]*[)][ \\t]*\\^[ \\t]*2|r[ \\t]*\\*[ \\t]*r)[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*)?5[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*)?(?:FALSE|F)[ \\t]*[)]\\$acf[ \\t]*(?:\\x5B[ \\t]*-[ \\t]*1[ \\t]*(?:,[ \\t]*1[ \\t]*,[ \\t]*1)?[ \\t]*\\x5D|\\x5B[ \\t]*2[ \\t]*:[ \\t]*6[ \\t]*\\x5D)[ \\t]*[)]|(?:stats::)?acf[ \\t]*[(][ \\t]*(?:r[ \\t]*\\^[ \\t]*2|[(][ \\t]*r[ \\t]*[)][ \\t]*\\^[ \\t]*2|r[ \\t]*\\*[ \\t]*r)[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*)?5[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*)?(?:FALSE|F)[ \\t]*[)]\\$acf[ \\t]*(?:\\x5B[ \\t]*-[ \\t]*1[ \\t]*(?:,[ \\t]*1[ \\t]*,[ \\t]*1)?[ \\t]*\\x5D|\\x5B[ \\t]*2[ \\t]*:[ \\t]*6[ \\t]*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Lags 1 to 5 stay near zero for r (-0.062 to 0.070) yet jump to 0.280 through 0.347 for squared returns.", "no":"Replace the first blank with r and the second blank with r^2, keeping lag.max = 5, plot = FALSE, and [-1] intact."}
::hint Use the raw return vector r in the first acf() call.
::hint Square the return vector with r^2 in the second acf() call.
::solution
```r
# Compute lag 1 to 5 autocorrelations of returns and squared returns
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))

acf_r <- acf(r, lag.max = 5, plot = FALSE)$acf[-1]
acf_r2 <- acf(r^2, lag.max = 5, plot = FALSE)$acf[-1]
round(cbind(lag = 1:5, acf_r = acf_r, acf_r2 = acf_r2), 3)
#>      lag  acf_r acf_r2
#> [1,]   1 -0.062  0.347
#> [2,]   2 -0.035  0.280
#> [3,]   3  0.005  0.341
#> [4,]   4  0.070  0.285
#> [5,]   5  0.022  0.319
```

=== step === concept
## Tracking spread with rolling volatility

Comparing `acf(r)` and `acf(r^2)` diagnoses volatility clustering across the full year, but it does not show *when* the rough stretches happened or how wide daily swings grew.

On day 20, compute `sd()` across days 1 to 20; on day 21, shift forward to days 2 to 21, leaving days 1 to 19 as `NA` because fewer than 20 days exist yet. Sliding that trailing 20-day window (about one trading month) forward one day at a time gives **rolling volatility**.

`NA_real_` builds a numeric placeholder vector of missing values before the loop fills days 20 through 300. Inside the loop, `r[(i - 19):i]` slices the trailing 20 days (so `i = 20` uses `1:20`).

```r
# Compute trailing 20-day rolling volatility at 5 sample calm and burst days
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
roll_sd <- rep(NA_real_, n)
for (i in 20:n) {
  roll_sd[i] <- sd(r[(i - 19):i])
}
days <- c(50, 95, 160, 225, 290)
data.frame(day = days, regime = regime[days], roll_sd = round(roll_sd[days], 2))
#>   day regime roll_sd
#> 1  50   calm    0.65
#> 2  95  burst    3.31
#> 3 160   calm    0.64
#> 4 225  burst    4.07
#> 5 290   calm    0.65
```

On calm days 50, 160, and 290, local volatility hovers near `0.65%` (close to the `0.7%` calm setting). Inside the two disruption bursts, it jumps to `3.31%` on day 95 and `4.07%` on day 225, five to six times higher.

=== step === concept
## Rolling volatility across the whole year

Those five sample days show calm stretches near `0.65%` and burst peaks of `3.31%` to `4.07%`; next, summarize `roll_sd` across all 281 available days (days 20 through 300).

Passing `na.rm = TRUE` tells `min()`, `median()`, and `max()` to ignore the 19 leading `NA` days instead of returning `NA`.

```r
# Summarize the full 300-day spread of trailing 20-day rolling volatility
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
roll_sd <- rep(NA_real_, n)
for (i in 20:n) {
  roll_sd[i] <- sd(r[(i - 19):i])
}
round(c(min = min(roll_sd, na.rm = TRUE), median = median(roll_sd, na.rm = TRUE), max = max(roll_sd, na.rm = TRUE)), 2)
#>    min median    max
#>   0.52   0.80   4.49
```

Across the full year, rolling volatility spans `0.52%` to `4.49%`. The typical day's rolling volatility (median `0.80%`) sits less than half as high as the single overall `sd` (`1.73%`), which matches neither calm weeks nor disruption bursts.

=== step === concept
## Building the constant-variance 95% band

Now return to the freight planner's decision. A standard **constant-variance 95% prediction interval** takes the overall mean and adds or subtracts `1.96` times the overall standard deviation (`mean(r) +/- 1.96 * sd(r)`), assuming spread never changes.

In R, `r >= lo & r <= hi` (where `&` means both conditions hold) marks each day inside the band. Since `TRUE` counts as `1` and `FALSE` as `0`, `mean(inside)` gives the fraction inside and `sum(inside)` counts the days. Run this check to see the exact bounds, overall and calm-day coverage, and how many burst days exist.

```r
# Build one constant 95% band and check overall and calm-day coverage
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
lo <- mean(r) - 1.96 * sd(r)
hi <- mean(r) + 1.96 * sd(r)
inside <- r >= lo & r <= hi
round(c(lo = lo, hi = hi, cov_all = mean(inside), cov_calm = mean(inside[regime == "calm"])), 3)
#>       lo       hi  cov_all cov_calm
#>   -3.307    3.457    0.930    1.000
c(hits_all = sum(inside), hits_calm = sum(inside[regime == "calm"]), n_burst = sum(regime == "burst"))
#>  hits_all hits_calm   n_burst
#>       279       240        60
```

The printed bounds run from `-3.31%` to `+3.46%` (`-3.307` and `3.457`). Overall coverage is `93.0%` (`279` of `300` days), which looks close to `95%` at a glance. Calm coverage hits `100.0%` (all `240` calm days stay inside), and `n_burst = 60` leaves 60 disruption days to check.

=== step === quiz
## Estimate burst-regime coverage

You already have every count needed from the previous step: `279` total days land inside `[-3.31%, +3.46%]`, and `240` of them are calm days. How often does that band cover the `60` disruption burst days?

::slider-guess {"gate":true, "min":40, "max":100, "step":1, "start":90, "answer":65, "tol":4, "label":"Burst-regime coverage (%)", "unit":"%", "ok":"Spot on. Only 39 of 60 burst days (65%) land inside the constant band, meaning 21 turbulent days break right through it.", "no":"Subtract calm hits from total hits (279 minus 240 = 39), then divide 39 by the 60 burst days."}
::hint Subtract the 240 calm hits from the 279 total hits to count how many burst days landed inside.
::hint Divide those 39 burst hits by 60 burst days and convert to a percent.

=== step === concept
## Why overall coverage hides burst failures

Putting rolling volatility beside coverage by regime exposes why the overall summary fooled the planner. Calm days make up `80%` of the year (`240/300`), so their `100%` coverage pulls the overall average up to `93.0%` and hides all `21` misses packed inside the two bursts.

In the left panel, trailing 20-day volatility spikes far above the flat overall line during both bursts; in the right panel, the constant band covers `100.0%` of calm days yet drops to `65.0%` inside bursts.

<img src="www/lesson-diagrams/Conditional-Heteroskedasticity-and-Volatility-Clustering/regime-coverage.svg" alt="Two-panel chart. Left panel plots trailing 20-day volatility peaking at 4.49 percent during bursts against a flat dashed overall standard deviation of 1.73 percent. Right panel compares 95 percent band coverage: 93.0 percent overall, 100.0 percent calm, and 65.0 percent burst." class="lesson-diagram">

=== step === concept
## Verify the miss counts in R

Now verify those exact miss counts and regime coverage rates in R.

Using `!inside` flips `TRUE` and `FALSE` so `sum(!inside)` counts misses outside the band.

```r
# Count misses and coverage of the constant 95% band by regime
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
lo <- mean(r) - 1.96 * sd(r)
hi <- mean(r) + 1.96 * sd(r)
inside <- r >= lo & r <= hi
c(miss_all = sum(!inside), miss_calm = sum(!inside[regime == "calm"]), miss_burst = sum(!inside[regime == "burst"]))
#>   miss_all  miss_calm miss_burst
#>         21          0         21
round(c(all = mean(inside), calm = mean(inside[regime == "calm"]), burst = mean(inside[regime == "burst"])), 3)
#>   all  calm burst
#>  0.93  1.00  0.65
```

All `21` breaches occur inside the `60` burst days (`0` on calm days). Coverage splits into `93%` overall, `100%` calm, and just `65%` during bursts (far below the `95%` target).

=== step === concept
## How badly the fixed width misses each regime

Miss counts show *where* the constant band fails; comparing half-widths (`1.96 * sd`) shows *how far* that fixed spread drifts from what each regime actually needs.

```r
# Compare the constant 95% half-width against each regime's own half-width
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
round(c(half_all = 1.96 * sd(r), half_calm = 1.96 * sd(r[regime == "calm"]), half_burst = 1.96 * sd(r[regime == "burst"])), 2)
#>   half_all  half_calm half_burst
#>       3.38       1.41       7.02
```

The fixed half-width of `3.38%` is `2.4` times wider than calm weeks need (`1.41%`), leaving spare cash sitting idle. Inside disruption bursts, it is less than half as wide as the `7.02%` half-width those swings actually require.

=== step === quiz
## Order the diagnostic workflow

Arrange the four steps in the order a practitioner follows to diagnose volatility clustering and test whether a constant-variance band holds up.

::reorder {"gate":true, "prompt":"Drag the steps into logical diagnostic order, from raw spot rates to conditional coverage.", "ok":"That sequence moves cleanly from prices to returns, from mean behavior to variance clustering, and finally to real interval impact.", "no":"Start by turning raw spot rates into percent returns, check direction before squared magnitude, and evaluate band coverage last."}
- Compute daily percent log returns from spot rates with diff(log(spot)).
- Check acf(r) to see whether past returns predict tomorrow's direction.
- Check acf(r^2) and rolling sd() to reveal clustering in return magnitude.
- Compare constant 95% band coverage inside calm stretches versus turbulent bursts.
::hint You cannot check autocorrelation or interval coverage until you first compute returns.

=== step === tryit
## Try it: measure regime coverage in R

Complete the two blanks so `inside` marks every day falling between `lo` and `hi` (inclusive, using elementwise `&`), and `cov_burst` computes the fraction of burst days inside that band.

```r
# Measure overall and burst-regime coverage of the constant 95% band
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
lo <- mean(r) - 1.96 * sd(r)
hi <- mean(r) + 1.96 * sd(r)

inside <- ____
cov_burst <- mean(inside[____])
round(c(all = mean(inside), burst = cov_burst), 3)
```

::check {"regex":"^(?=[\\s\\S]*\\bcov_burst\\b)(?=[\\s\\S]*\\binside\\b)(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:inside[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*inside[ \\t]*(?:<-|=)(?![=])|cov_burst[ \\t]*(?:<-|=)(?![=])(?:(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cov_burst[ \\t]*(?:<-|=)(?![=])|[^\\n#;]*\\binside\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*inside[ \\t]*(?:<-|=)(?![=]))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*inside[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:[(][ \\t]*(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r))[ \\t]*&[ \\t]*(?:[(][ \\t]*(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r))|(?:[(][ \\t]*(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r))[ \\t]*&[ \\t]*(?:[(][ \\t]*(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r)))|[(][ \\t]*(?:(?:(?:[(][ \\t]*(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r))[ \\t]*&[ \\t]*(?:[(][ \\t]*(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r))|(?:[(][ \\t]*(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*<=[ \\t]*hi|hi[ \\t]*>=[ \\t]*r))[ \\t]*&[ \\t]*(?:[(][ \\t]*(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r)[ \\t]*[)]|(?:r[ \\t]*>=[ \\t]*lo|lo[ \\t]*<=[ \\t]*r))))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cov_burst[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*inside[ \\t]*\\x5B[ \\t]*(?:(?:regime[ \\t]*==[ \\t]*(?:\"burst\"|'burst')|(?:\"burst\"|'burst')[ \\t]*==[ \\t]*regime|regime[ \\t]*!=[ \\t]*(?:\"calm\"|'calm')|(?:\"calm\"|'calm')[ \\t]*!=[ \\t]*regime)|(?:base::)?which[ \\t]*[(][ \\t]*(?:regime[ \\t]*==[ \\t]*(?:\"burst\"|'burst')|(?:\"burst\"|'burst')[ \\t]*==[ \\t]*regime|regime[ \\t]*!=[ \\t]*(?:\"calm\"|'calm')|(?:\"calm\"|'calm')[ \\t]*!=[ \\t]*regime)[ \\t]*[)])[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*inside[ \\t]*\\x5B[ \\t]*(?:(?:regime[ \\t]*==[ \\t]*(?:\"burst\"|'burst')|(?:\"burst\"|'burst')[ \\t]*==[ \\t]*regime|regime[ \\t]*!=[ \\t]*(?:\"calm\"|'calm')|(?:\"calm\"|'calm')[ \\t]*!=[ \\t]*regime)|(?:base::)?which[ \\t]*[(][ \\t]*(?:regime[ \\t]*==[ \\t]*(?:\"burst\"|'burst')|(?:\"burst\"|'burst')[ \\t]*==[ \\t]*regime|regime[ \\t]*!=[ \\t]*(?:\"calm\"|'calm')|(?:\"calm\"|'calm')[ \\t]*!=[ \\t]*regime)[ \\t]*[)])[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*)?(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Verified. The single constant band covers 0.93 overall yet drops to 0.65 inside burst days.", "no":"Check both bounds with elementwise & (r at least lo, and r at most hi), and subset inside with regime equal to \"burst\" inside mean()."}
::hint Combine both bounds with a single ampersand (&), checking that r is at least lo and at most hi.
::hint Filter the logical vector inside using [regime == "burst"].
::solution
```r
# Measure overall and burst-regime coverage of the constant 95% band
set.seed(181)
n <- 300
regime <- rep("calm", n)
regime[c(71:100, 201:230)] <- "burst"
sigma <- ifelse(regime == "calm", 0.007, 0.040)
spot <- 2400 * exp(c(0, cumsum(rnorm(n, mean = 0, sd = sigma))))
r <- 100 * diff(log(spot))
lo <- mean(r) - 1.96 * sd(r)
hi <- mean(r) + 1.96 * sd(r)

inside <- r >= lo & r <= hi
cov_burst <- mean(inside[regime == "burst"])
round(c(all = mean(inside), burst = cov_burst), 3)
#>   all burst
#>  0.93  0.65
```

=== step === concept
## Summary: constant spread versus clustering

Put the four diagnostics side by side so you can spot changing volatility quickly on any new return series.

| Diagnostic clue | Constant spread (homoskedastic) | Volatility clustering |
| --- | --- | --- |
| `acf(r)` lags 1 to 10 | Near zero (inside reference band) | Often near zero (direction stays noisy) |
| `acf(r^2)` lags 1 to 10 | Near zero (inside reference band) | Strongly positive and persistent |
| Rolling 20-day `sd()` | Flat around one typical value | Swings sharply between calm and burst stretches |
| Constant 95% band coverage | Roughly 95% inside every window | Looks near 95% overall, hides burst misses |

Whenever `acf(r^2)` climbs past the reference band and rolling `sd()` jumps several times higher, a single fixed-width prediction band cannot protect both calm weeks and turbulent bursts at once.

=== step === quiz
## Spot the true statements

Select every statement supported by the freight return diagnostics.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Flat acf(r) does not rule out clustered volatility, and overall coverage hides both over-coverage in calm days and severe under-coverage in bursts.", "no":"Check which statements match the freight numbers: squaring removes minus signs, and calm weeks had a half-width 2.4 times wider than needed."}
- Near-zero acf(r) does not rule out volatility clustering.
- Large negative returns stay negative after squaring into r^2.
- A constant 95% band can look close to 95% overall while failing sharply during bursts.
- A constant 95% band fits calm weeks tightly with very little wasted cushion.
::hint Compare the sign of a sharp loss like (-6.0)^2 and remember the half-width ratio (3.38% versus 1.41% in calm stretches).

=== step === concept
## References

::prose-only the sources are text, not a visual

- Engle, R. F. (2003). [Risk and Volatility: Econometric Models and Financial Practice (Nobel Prize Lecture)](https://www.nobelprize.org/prizes/economic-sciences/2003/engle/lecture/). NobelPrize.org.
- Bollerslev, T. (1986). [Generalized Autoregressive Conditional Heteroskedasticity](https://ideas.repec.org/a/eee/econom/v31y1986i3p307-327.html). Journal of Econometrics, 31(3), 307-327.
- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Stationarity and differencing](https://otexts.com/fpp3/stationarity.html). OTexts.
- R Core Team. [Auto- and Cross-Covariance and -Correlation Function Estimation (stats::acf)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html). R Documentation.

=== step === complete
## You can now spot clustered volatility

You diagnosed conditional heteroskedasticity in daily freight returns by contrasting flat `acf(r)` against persistent positive `acf(r^2)` and tracking local spread with a 20-day rolling `sd()`.

You also demonstrated why a constant-variance 95% interval misleads in practice: its 93% overall score hides 100% coverage (over-covering the 95% target) during calm weeks (2.4 times too wide) and 65% under-coverage during turbulent bursts (all 21 breaches). That failure is the exact reason volatility needs a time-varying model rather than one fixed spread.
