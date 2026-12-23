---
title: "ARIMA and Seasonal ARIMA Lesson 3: Reading the ACF and PACF to tell AR from MA"
description: "Read autocorrelation and partial autocorrelation plots side by side in base R to separate AR(p), MA(q), and white noise server-rack series."
catalog_blurb: "Tell AR, MA, and white noise apart using ACF and PACF."
post_type: "LESSON"
curriculum_id: "5.60.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "ts-arima"
course_title: "ARIMA and Seasonal ARIMA"
course_lesson: "3"
course_total: "7"
course_landing: "ARIMA-and-Seasonal-ARIMA-Course.html"
course_prev: "Differencing-and-Seasonal-Differencing.html"
course_next: "Non-Seasonal-ARIMA-Models.html"
target_minutes: "15"
---

=== step === cover
## Reading the ACF and PACF to tell AR from MA

<img src="www/lesson-scenes/Reading-the-ACF-and-PACF.svg" alt="Server rack cabinet, dial temperature gauge, and two correlation bar cards side by side" class="lesson-scene-img">

You are a data-center cooling engineer tuning hourly heat alarms on a row of server racks. A wrong forecast model either wakes the on-call team with false alerts or reacts too slowly when warmth starts building across an aisle.

You pull 200 consecutive hourly temperature deviations from the aisle setpoint (target `0 C` deviation), already differenced so there is no upward drift and no repeating daily cycle left. Because the readings hover flat around `0 C`, you might expect every hour to behave like independent sensor jitter.

Instead, two noisy racks act very differently: one warms gradually and stays above target for several hours, while another jumps after a heavy batch job, stays warm for just one extra hour, and resets. How do you tell lingering thermal inertia from a short batch-job echo, or from pure random jitter, by reading two correlation plots side by side?

=== step === concept
## Why a one-hour link creates multi-hour echoes

Before naming any plots, track what happens to a single `+1.0 C` heat bump at hour 1 under two simple rack rules:

| Hour | Carryover (keeps 0.7 of prior hour) | One-hour echo (repeats 0.7 once, then 0) |
| --- | --- | --- |
| 1 | 1.00 | 1.00 |
| 2 | 0.70 | 0.70 |
| 3 | 0.49 | 0.00 |
| 4 | 0.34 | 0.00 |
| 5 | 0.24 | 0.00 |
| 6 | 0.17 | 0.00 |

Notice the trap in the carryover column. Hour 1 only pushes hour 2 directly, yet hour 3 (two hours after hour 1) still holds `0.49` (`0.7 x 0.7`) and hour 6 still holds `0.17`.

By contrast, the one-hour echo column drops straight to `0.00` at hour 3 because the spike only repeats once (showing how far each effect reaches, before we compute exact correlations).

The **lag** is the gap in hours between two readings, and **autocorrelation** is the correlation between a series and the series shifted back by that many hours. The **ACF** (autocorrelation function) records the total correlation at every lag, including indirect chains like hour 1 to hour 2 to hour 3.

=== step === concept
## Total correlation (ACF) vs. direct correlation (PACF)

To find out whether hour `t - 2` pushes any current hour `t` on its own (for example, checking whether hour 1 pushes hour 3 once hour 2 is stripped out), you have to strip out the middleman at hour `t - 1`. That cleaned-up measure is the **PACF** (partial autocorrelation function).

<img src="www/lesson-diagrams/Reading-the-ACF-and-PACF/acf-vs-pacf-chain.svg" alt="Diagram comparing the indirect lag-2 echo included in ACF against the direct lag-2 link isolated by PACF" class="lesson-diagram">

Follow the two paths in the diagram: the upper chain shows how hour `t - 2` reaches hour `t` indirectly through hour `t - 1` (counted in ACF), while the lower dashed path checks for a direct lag-2 link alone (isolated by PACF). Thinking of ACF as "total echo" and PACF as "direct link" keeps both charts clear before you touch a single line of R code.

=== step === concept
## General lag k, lag 0, and lag 1 rules

That same rule works at any lag `k`. For example, at hour `t = 5` and lag `k = 3`, the middle hours are hours `4` and `3` (between hour `5` and hour `2`).

- **ACF at lag k:** total correlation between hour `t` and hour `t - k`, combining any direct link with every indirect chain through hours `t - 1` down to `t - k + 1`.
- **PACF at lag k:** direct correlation between hour `t` and hour `t - k` after removing what the intermediate hours `t - 1` through `t - k + 1` already explain.
- **Lag 0:** PACF starts at lag 1 because correlating an hour with itself (`ACF(0) = 1.00`) carries no new information.
- **Lag 1:** There are no intermediate hours to strip out at lag 1, so `ACF(1)` and `PACF(1)` are always equal.

=== step === quiz
## Check: total echo or direct link?

Fill in the two blanks so the sentence describes how both correlation tools react to a one-hour carryover rack.

::fill-blank {"gate":true, "prompt":"When hour t only responds directly to hour t - 1, the lag-2 bar in the ___ stays large because of the chain through hour t - 1, while the ___ removes hour t - 1 and drops near zero.", "blanks":["ACF","PACF"], "bank":["ACF","PACF","lag 0","lag 1"], "ok":"Right. ACF counts the indirect chain through hour t - 1, whereas PACF strips hour t - 1 out so only the direct lag-2 link remains.", "no":"Match each slot to what it measures: one keeps indirect echoes through middle hours, and the other removes middle hours to isolate the direct link."}
::hint Indirect chains stay inside the total autocorrelation.
::hint Partial autocorrelation strips out intermediate lags first.

=== step === concept
## Watching carryover decay as bars or a curve

Unlike a single `+1.0 C` heat bump that dies out toward zero, a live carryover rack keeps receiving fresh random heat jitter every hour, so its hour-to-hour temperature spread stays steady.

In a live carryover rack, each hour keeps `0.7` of the previous hour plus unrelated random heat jitter. Because fresh jitter is unrelated to past hours, each extra hour back multiplies the correlation by another `0.7` (`0.7^k`): `0.70` at lag 1, `0.49` at lag 2, and `0.34` at lag 3. (We verify both `0.700` and `0.7^k` once we compare the carryover and echo formulas later.)

Switch between bar and line views to watch the heights drop steeply from `0.70` to `0.49` to `0.34`, down to `0.06` at lag 8 without snapping flat to zero.

::widget chart-plotter {"data":[{"x":1,"y":0.7},{"x":2,"y":0.49},{"x":3,"y":0.34},{"x":4,"y":0.24},{"x":5,"y":0.17},{"x":6,"y":0.12},{"x":7,"y":0.08},{"x":8,"y":0.06}],"geoms":["bar","line"],"x":"lag","y":"acf","code":{"bar":"ggplot(df, aes(factor(lag), acf)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Lag (hours)\", y = \"Theoretical ACF (0.7 carryover)\")","line":"ggplot(df, aes(lag, acf)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Lag (hours)\", y = \"Theoretical ACF (0.7 carryover)\")"}}

That gradual downward curve is the visual fingerprint of a carryover chain, often called **tailing off**.

=== step === concept
## The 95% white noise band

That tiny lag-8 bar (`0.06`) raises a practical question: when is a bar large enough to trust versus random luck? Real sensor logs never give exact zeros, even when the series is pure **white noise** (independent random draws around `0 C`, with no carryover and no echo).

To separate a real pattern from random luck, compare every bar against the **95% white noise band**, `+- 1.96 / sqrt(n)`, where `n` is the number of hourly readings. Here `1.96` is the standard 95% normal bell-curve cutoff, and dividing by `sqrt(n)` shrinks the band as more hours reduce random sampling swings.

Run the code below to see how sample length shrinks that band:

```r
# Compute the 95% white noise cutoff (+/- 1.96 / sqrt(n)) across three log lengths
n_hours <- c(50, 200, 800)
cutoff <- round(1.96 / sqrt(n_hours), 3)
data.frame(n_hours = n_hours, band_plus_minus = cutoff)
#>   n_hours band_plus_minus
#> 1      50           0.277
#> 2     200           0.139
#> 3     800           0.069
```

As sample length grows, the band tightens from `+- 0.277` at `50` hours to `+- 0.139` at `200` hours and down to `+- 0.069` at `800` hours, so for our `200`-hour cooling log, bars inside `+- 0.139` look like random jitter.

=== step === concept
## Why pure noise still flashes false alarms

With that `+- 0.139` band in hand, watch a classic trap: even on pure noise, about 1 bar in 20 pokes past a 95% band purely by chance.

Each lag has a 95% chance of staying inside, so the chance all 20 stay inside is `0.95^20` (`36%`). That leaves `1 - 0.95^20 = 0.64` (`64%`): a 20-lag plot on pure noise flashes at least one stray bar more than half the time.

| Lags checked | Chance all stay inside | Chance of at least 1 stray bar |
| --- | --- | --- |
| 1 lag | 95% (`0.95`) | 5% (`0.05`) |
| 20 lags | 36% (`0.95^20`) | 64% (`1 - 0.95^20`) |

=== step === quiz
## Check: estimate the noise band at n = 100

Suppose another server aisle only has `n = 100` hourly readings. Slide to the positive cutoff `1.96 / sqrt(100)` (rounded to 3 decimal places).

::slider-guess {"gate":true, "min":0.05, "max":0.50, "step":0.002, "start":0.35, "answer":0.196, "tol":0.02, "label":"Positive 95% noise band cutoff for n = 100 hours", "unit":"", "ok":"Spot on. Because sqrt(100) is 10, the band sits at 1.96 / 10 = 0.196 (wider than 0.139 at n = 200).", "no":"Take the square root of 100 first, then divide 1.96 by that number."}
::hint sqrt(100) equals 10.
::hint Dividing 1.96 by 10 shifts the decimal point one place left.

=== step === concept
## Simulate white noise and read raw acf() and pacf()

Now that you can compute a noise band for any log length, let's check our flat white-noise baseline in base R using `acf()` and `pacf()`:

- `set.seed(3)` fixes the random draw so your numbers match ours, and `rnorm(200, mean = 0, sd = 0.5)` simulates 200 independent normal readings around `0 C` (`sd = 0.5 C`).
- `lag.max = 8` matches our 8-lag view, and `plot = FALSE` returns the numbers inside `$acf` (still named `$acf` for `pacf()`) without opening a plot window.

```r
# Simulate 200 hours of white noise and inspect the first three raw entries
set.seed(3)
wn_dev <- rnorm(200, mean = 0, sd = 0.5)
raw_acf <- acf(wn_dev, lag.max = 8, plot = FALSE)$acf
raw_pacf <- pacf(wn_dev, lag.max = 8, plot = FALSE)$acf
round(raw_acf[1:3], 3)
#> [1]  1.000  0.020 -0.014
round(raw_pacf[1:3], 3)
#> [1]  0.020 -0.014  0.024
```

Notice the one-slot shift: `raw_acf[1]` starts at **lag 0** (`1.000`, an hour with itself), while `raw_pacf[1]` starts directly at **lag 1** (`0.020`). All early lag values (`0.020`, `-0.014`, and PACF lag 3 `0.024`) sit close to zero inside `+- 0.139` (for `n = 200` hours).

=== step === concept
## Clean and align acf() and pacf() with as.numeric() and [-1]

Look at the first three positions of those two raw outputs side by side:

| Position | `raw_acf` (`acf()$acf`) | `raw_pacf` (`pacf()$acf`) |
| --- | --- | --- |
| `[1]` | `1.000` (lag 0) | `0.020` (lag 1) |
| `[2]` | `0.020` (lag 1) | `-0.014` (lag 2) |
| `[3]` | `-0.014` (lag 2) | `0.024` (lag 3) |

Two small base R steps line both full vectors up cleanly before placing them in a `data.frame()`:

- `as.numeric()` strips the extra 3D array dimensions that `acf()` and `pacf()` store inside `$acf` (hidden when slicing `[1:3]`), turning the full result into a flat numeric vector.
- `[-1]` drops lag 0 (`1.000`) from `acf()` so both vectors start at lag 1 and match length.

=== step === concept
## Align all 8 lags of white noise in one table

Now drop lag 0 from `acf()` with `[-1]` to line up lags `1` through `8` of `wn_dev` side by side in a single `data.frame`:

```r
# Simulate 200 hours of quiet white-noise temperature deviations
set.seed(3)
wn_dev <- rnorm(200, mean = 0, sd = 0.5)
wn_acf <- round(as.numeric(acf(wn_dev, lag.max = 8, plot = FALSE)$acf)[-1], 3)
wn_pacf <- round(as.numeric(pacf(wn_dev, lag.max = 8, plot = FALSE)$acf), 3)
data.frame(lag = 1:8, acf = wn_acf, pacf = wn_pacf)
#>   lag    acf   pacf
#> 1   1  0.020  0.020
#> 2   2 -0.014 -0.014
#> 3   3  0.023  0.024
#> 4   4  0.022  0.020
#> 5   5  0.084  0.084
#> 6   6  0.008  0.005
#> 7   7  0.005  0.007
#> 8   8  0.063  0.059
```

Every lag in both columns stays well inside `+- 0.139` (for `n = 200` hours; the largest bar is `0.084` at lag 5), consistent with pure sensor jitter.

Calling `acf(wn_dev, lag.max = 8)` or `pacf(wn_dev, lag.max = 8)` without `plot = FALSE` draws these exact bars (plus lag 0 = `1.000` on `acf()`) with blue dashed lines at `+- 0.139`. Omitting `lag.max` extends the plots to lag 23 (R's default of roughly `10 * log10(n)` for 200 hours).

=== step === quiz
## Check: should you chase one tiny edge spike?

You inspect `20` lags of ACF and PACF on a `200`-hour cooling log (`+- 0.139` band). Lags 1 through 13 sit near zero, lag 14 measures `0.15`, and lags 15 through 20 sit near zero again. What is the most sensible conclusion?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Across 20 lags, random noise crosses a 95% band roughly 1 time in 20, so a lone border spike at lag 14 with flat early lags is usually chance.", "no":"Look at the early lags and the 5% false-alarm rate: a real short-lag process shows strong bars near lags 1 to 2, not one faint poke at lag 14."}
- The rack must have a real repeating link at lag 14 because it crossed 0.139.
- The log is consistent with white noise; one slight crossing across 20 lags happens easily by chance.
- The noise band formula must be broken because pure noise never crosses 0.139.
::hint Remember 1 - 0.95^20 is about 0.64 across 20 lags.
::hint Real short-term carryover shows up clearly at early lags like 1 and 2.

=== step === concept
## AR(1): thermal inertia tails off in ACF, cuts off in PACF

Unlike flat white noise, our first noisy rack keeps `0.7` of the previous hour's heat.

An **AR(1)** process (**autoregressive of order 1**) builds each hour from a fraction of the immediately preceding hour plus fresh noise: `dev[t] = 0.7 * dev[t - 1] + noise[t]`. In our data center, that is **thermal inertia** carrying warmth smoothly forward.

Base R simulates it with `arima.sim(list(ar = 0.7), n = 200, sd = 0.5)`, where `list(ar = 0.7)` sets the carryover weight and `sd = 0.5` sets the spread of the fresh noise. Watch how differently ACF and PACF behave on the exact same 200-hour rack:

```r
# Simulate 200 hours of AR(1) thermal inertia (0.7 carryover)
set.seed(3)
ar1_dev <- arima.sim(list(ar = 0.7), n = 200, sd = 0.5)
ar1_acf <- round(as.numeric(acf(ar1_dev, lag.max = 8, plot = FALSE)$acf)[-1], 3)
ar1_pacf <- round(as.numeric(pacf(ar1_dev, lag.max = 8, plot = FALSE)$acf), 3)
data.frame(lag = 1:8, acf = ar1_acf, pacf = ar1_pacf)
#>   lag   acf   pacf
#> 1   1 0.713  0.713
#> 2   2 0.529  0.043
#> 3   3 0.413  0.043
#> 4   4 0.313 -0.012
#> 5   5 0.264  0.056
#> 6   6 0.166 -0.106
#> 7   7 0.105  0.000
#> 8   8 0.055 -0.029
```

Six straight ACF lags sit above `0.139`, decaying smoothly (`0.713` down to `0.166`) because of indirect carryover chains. Meanwhile, PACF spikes at lag 1 (`0.713`) and **cuts off** straight into the noise band from lag 2 onward (all inside `+- 0.139`, ranging from `-0.106` to `0.056`), revealing that only **1** prior hour acts directly.

=== step === quiz
## Check: predict the lag-1 ACF and PACF indices

Using `ar1_dev` from the AR(1) simulation (`lag 1 = 0.713`, `lag 2 = 0.529` for ACF and `0.043` for PACF), predict what this expression prints when you index lag 1 directly instead of dropping lag 0 with `[-1]`.

::predict {"correct":2, "gate":true, "code":"round(c(acf1 = acf(ar1_dev, plot = FALSE)$acf[2], pacf1 = pacf(ar1_dev, plot = FALSE)$acf[1]), 3)", "ok":"Yes. acf()$acf[2] skips lag 0 to read lag 1 (0.713), and pacf()$acf[1] starts at lag 1 (0.713), so both match identically.", "no":"Count the starting index of each vector: acf()$acf puts lag 0 (1.000) at [1] and lag 1 at [2], while pacf()$acf puts lag 1 directly at [1]."}
- acf1 = 1.000, pacf1 = 0.713
- acf1 = 0.713, pacf1 = 0.713
- acf1 = 0.713, pacf1 = 0.043
::hint Remember acf()$acf[1] is lag 0, so index [2] is lag 1.
::hint There are no intermediate hours at lag 1, so ACF(1) equals PACF(1).

=== step === concept
## Verifying lag-2 PACF with two regressions

Why did the AR(1) lag-2 bar plunge from `0.529` in the ACF to `0.043` in the PACF? You can see the stripping step directly with two plain `lm()` calls and `resid()` (short for `residuals()`). Wrapping `arima.sim()` in `as.numeric()` turns the simulated time series into a plain numeric vector for bracket indexing.

1. Regress `now_t` (hour `t`) on `lag_1` (hour `t - 1`). Its residuals `r_now` hold only the warmth in hour `t` that hour `t - 1` could *not* predict.
2. Regress `lag_2` (hour `t - 2`) on `lag_1` (hour `t - 1`). Its residuals `r_lag2` hold only what hour `t - 2` did *not* share with hour `t - 1`.
3. Correlate `r_now` with `r_lag2` to measure the pure direct link from two hours ago.

```r
# Strip out hour t - 1 from both hour t and hour t - 2 to verify PACF(2)
set.seed(3)
ar1_dev <- as.numeric(arima.sim(list(ar = 0.7), n = 200, sd = 0.5))
# Indices 3:200, 2:199, and 1:198 align 198 (t, t - 1, t - 2) triples
now_t <- ar1_dev[3:200]
lag_1 <- ar1_dev[2:199]
lag_2 <- ar1_dev[1:198]
r_now <- resid(lm(now_t ~ lag_1))
r_lag2 <- resid(lm(lag_2 ~ lag_1))
round(c(raw_cor = cor(now_t, lag_2),
        partial_cor = cor(r_now, r_lag2),
        pacf_lag2 = pacf(ar1_dev, lag.max = 2, plot = FALSE)$acf[2]), 3)
#>     raw_cor partial_cor   pacf_lag2 
#>       0.531       0.035       0.043
```

Raw lag-2 correlation is `0.531`, almost identical to `ACF(2) = 0.529`. After removing hour `t - 1`, it collapses to `0.035`, matching `pacf()`'s `0.043` within `0.008`, a tiny difference because `lm()` uses the 198 aligned rows while `pacf()` uses a slightly different full-series formula across all 200 hours.

=== step === tryit
## Practice: verify lag-2 partial correlation yourself

Replace the four `____` blanks so `r_now` removes `lag_1` from `now_t`, and `r_lag2` removes `lag_1` from `lag_2`. Then run the code to confirm the leftover correlation drops from `0.531` to `0.035`.

```r
# Strip out lag 1 from both series and correlate the leftovers
set.seed(3)
ar1_dev <- as.numeric(arima.sim(list(ar = 0.7), n = 200, sd = 0.5))
now_t <- ar1_dev[3:200]
lag_1 <- ar1_dev[2:199]
lag_2 <- ar1_dev[1:198]
r_now <- resid(lm(____ ~ ____))
r_lag2 <- resid(lm(____ ~ ____))
round(cor(r_now, r_lag2), 3)
```

::check {"regex":"^(?![\\s\\S]*____)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_now[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*now_t[ \\t]*~[ \\t]*lag_1[ \\t]*[)][ \\t]*[)][ \\t]*(?![^#\\n]*;[ \\t]*r_now[ \\t]*(?:<-|=|<<-)(?!=))(?![\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*r_now[ \\t]*(?:<-|=|<<-)(?!=))(?:#[^\\n]*)?(?:;|\\n|$))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r_lag2[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?(?:resid|residuals)[ \\t]*[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*lag_2[ \\t]*~[ \\t]*lag_1[ \\t]*[)][ \\t]*[)][ \\t]*(?![^#\\n]*;[ \\t]*r_lag2[ \\t]*(?:<-|=|<<-)(?!=))(?![\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*r_lag2[ \\t]*(?:<-|=|<<-)(?!=))(?:#[^\\n]*)?(?:;|\\n|$))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:print[ \\t]*[(][ \\t]*(?:round[ \\t]*[(][ \\t]*cor[ \\t]*[(][ \\t]*(?:r_now[ \\t]*,[ \\t]*r_lag2|r_lag2[ \\t]*,[ \\t]*r_now)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|cor[ \\t]*[(][ \\t]*(?:r_now[ \\t]*,[ \\t]*r_lag2|r_lag2[ \\t]*,[ \\t]*r_now)[ \\t]*[)])[ \\t]*[)]|round[ \\t]*[(][ \\t]*cor[ \\t]*[(][ \\t]*(?:r_now[ \\t]*,[ \\t]*r_lag2|r_lag2[ \\t]*,[ \\t]*r_now)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|cor[ \\t]*[(][ \\t]*(?:r_now[ \\t]*,[ \\t]*r_lag2|r_lag2[ \\t]*,[ \\t]*r_now)[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:;|\\n|$))", "gate":true, "ok":"Nice work. Both regressions put lag_1 on the right-hand side of ~, stripping out the middle hour so the direct lag-2 link drops to 0.035.", "no":"Check both formulas: regress now_t on lag_1 for r_now, regress lag_2 on lag_1 for r_lag2, then correlate r_now and r_lag2."}
::hint Put the middle hour (lag_1) on the right side of the ~ in both lm() calls.
::hint Use lm(now_t ~ lag_1) for r_now and lm(lag_2 ~ lag_1) for r_lag2.
::solution
```r
# Strip out lag 1 from both series and correlate the leftovers
set.seed(3)
ar1_dev <- as.numeric(arima.sim(list(ar = 0.7), n = 200, sd = 0.5))
now_t <- ar1_dev[3:200]
lag_1 <- ar1_dev[2:199]
lag_2 <- ar1_dev[1:198]
r_now <- resid(lm(now_t ~ lag_1))
r_lag2 <- resid(lm(lag_2 ~ lag_1))
round(cor(r_now, r_lag2), 3)
#> [1] 0.035
```

=== step === concept
## MA(1): ACF cuts off, PACF tails off

Now flip to the second rack behavior: a brief batch-job heat spike that echoes once and then vanishes. That is an **MA(1)** process (**moving average of order 1**, a weighted sum of recent random shocks rather than a rolling average of past readings): `dev[t] = e[t] + 0.7 * e[t - 1]`.

Here `e[t]` is the fresh random shock (noise) at hour `t`, and base R simulates it with `list(ma = 0.7)` in `arima.sim()`.

```r
# Simulate 200 hours of MA(1) one-hour batch-job echoes (0.7 echo)
set.seed(3)
ma1_dev <- arima.sim(list(ma = 0.7), n = 200, sd = 0.5)
ma1_acf <- round(as.numeric(acf(ma1_dev, lag.max = 8, plot = FALSE)$acf)[-1], 3)
ma1_pacf <- round(as.numeric(pacf(ma1_dev, lag.max = 8, plot = FALSE)$acf), 3)
data.frame(lag = 1:8, acf = ma1_acf, pacf = ma1_pacf)
#>   lag   acf   pacf
#> 1   1 0.475  0.475
#> 2   2 0.013 -0.274
#> 3   3 0.024  0.204
#> 4   4 0.072 -0.051
#> 5   5 0.094  0.112
#> 6   6 0.035 -0.081
#> 7   7 0.036  0.109
#> 8   8 0.024 -0.084
```

The roles of ACF and PACF swap completely. **ACF** (`ma1_acf`) spikes once at lag 1 (`0.475`, close to the theoretical `0.470`, derived right after this) and drops inside the `+- 0.139` band to `0.013` at lag 2, because hours two steps apart share no shock.

Meanwhile, **PACF** (`ma1_pacf`) swings past the band at lag 2 (`-0.274`) and lag 3 (`0.204`) before fading back inside.

=== step === quiz
## Quick check: why MA(1) ACF stops at lag 1

In the `MA(1)` cooling table (`dev[t] = e[t] + 0.7 * e[t - 1]`), sample ACF jumps to `0.475` at lag 1 and drops to `0.013` at lag 2 (well inside `+- 0.139`). Why does lag 2 drop near zero?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Hour t depends only on shocks e[t] and e[t - 1], while hour t - 2 depends on e[t - 2] and e[t - 3], so hours two steps apart share no shock.", "no":"Compare the shocks inside dev[t] = e[t] + 0.7 x e[t - 1] and dev[t - 2] = e[t - 2] + 0.7 x e[t - 3]. Do they share any shock?"}
- Hours two steps apart share no random shock.
- The 0.7 echo weight reverses sign at lag 2.
- Base R's `acf()` drops lag 2 whenever `plot = FALSE`.
::hint Write down the two shocks inside hour `t` and the two shocks inside hour `t - 2`.
::hint Independent shocks that do not overlap have zero correlation.

=== step === concept
## How two MA(1) hours share variation

First, why did `MA(1)` lag-1 ACF land at `0.475` (near `0.470`) instead of `0.70`? Write two neighboring hours where each fresh shock has mean `0` and standard deviation `sigma = 0.5` (matching `sd = 0.5` in our simulation, variance `sigma^2 = 0.25`):

- **Hour t:** `dev[t] = e[t] + 0.7 * e[t - 1]`
- **Hour t - 1:** `dev[t - 1] = e[t - 1] + 0.7 * e[t - 2]`

Lag-1 **covariance** is the average product `dev[t] * dev[t - 1]` (since each hour has mean `0`). Multiplying the two hours out gives four pairs:

| Product pair | Averages to | Why |
| --- | ---: | --- |
| `e[t] * e[t - 1]` | `0` | Two different independent mean-0 shocks |
| `0.7 * e[t] * e[t - 2]` | `0` | Two different independent mean-0 shocks |
| `0.7 * e[t - 1] * e[t - 1]` | `0.175` | Shared shock (mean `0`, so `e[t - 1]^2` averages to variance `0.25`): `0.7 * 0.25` |
| `0.49 * e[t - 1] * e[t - 2]` | `0` | Two different independent mean-0 shocks |

Only the shared shock survives, so lag-1 covariance is `0.175` (in general, `0.7 * sigma^2`).

=== step === concept
## Divide by one hour's total variance to get 0.470

Next, find one hour's total variance (`dev[t] = e[t] + 0.7 * e[t - 1]`, where each shock has `sigma = 0.5` and `sigma^2 = 0.25`). Because variance is in squared units, multiplying a shock by `0.7` scales its variance by `0.7^2`, and independent shock variances add:

- **One-hour variance:** `0.25 + 0.7^2 * 0.25 = 0.25 + 0.1225 = 0.3725` (in general, `(1 + 0.7^2) * sigma^2`)

Recall that correlation divides covariance by `sd_1 * sd_2` (the standard deviations of hour `t` and hour `t - 1`). Because every hour has the same variance (`0.3725`), `sd_1 * sd_2` equals `0.3725`, so dividing lag-1 covariance (`0.175`) by `0.3725` gives:

- **With sigma = 0.5:** `0.175 / 0.3725 = 0.470`
- **In general:** `(0.7 * sigma^2) / ((1 + 0.7^2) * sigma^2) = 0.7 / (1 + 0.7^2) = 0.470` (`sigma^2` cancels top and bottom; for any echo `weight`, lag-1 ACF is `weight / (1 + weight^2)`)

=== step === concept
## Why AR(1) stays 0.700 while MA(1) drops to 0.470

Contrast that with `AR(1)` (`dev[t] = 0.7 * dev[t - 1] + noise[t]`):

- **Multiply by the prior hour:** `dev[t] * dev[t - 1] = 0.7 * dev[t - 1]^2 + noise[t] * dev[t - 1]`.
- **Take the average:** fresh `noise[t]` is independent of `dev[t - 1]` so the second term averages to `0`, while `dev[t - 1]^2` averages to one hour's variance (since the mean is `0`).
- **Divide by one hour's variance:** lag-1 covariance is `0.7 * variance`, so dividing by that same variance cancels it out and leaves `0.700`.
- **Higher lags (0.7^k):** multiplying `dev[t]` by `dev[t - k]` drops `noise[t]` the same way, leaving `0.7 * dev[t - 1] * dev[t - k]`. Dividing by one hour's variance gives `ACF(k) = 0.7 * ACF(k - 1)` (for example, `0.7 * 0.700 = 0.490` at lag 2), so repeating that step `k` times yields `0.7^k`.

| Process (weight `0.7`) | Theoretical lag-1 ACF | Why |
| --- | ---: | --- |
| `AR(1)` carryover | `0.700` | Lag-1 covariance is `0.7 * variance`, so dividing by one hour's variance leaves `0.700` |
| `MA(1)` echo | `0.470` | Shared shock gives covariance `0.7 * sigma^2`, while both shocks add to variance `(1 + 0.7^2) * sigma^2`, leaving `0.7 / 1.49 = 0.470` |

=== step === quiz
## Quick check: lag-1 ACF for a smaller MA(1) echo

Suppose a different rack follows `dev[t] = e[t] + 0.5 * e[t - 1]` (echo weight `0.5`). Using `weight / (1 + weight^2)`, what is its theoretical lag-1 ACF?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Plugging 0.5 into weight / (1 + weight^2) gives 0.5 / (1 + 0.25) = 0.5 / 1.25 = 0.40, smaller than the echo weight 0.50.", "no":"Remember the denominator is 1 + weight^2 (not 1). Square 0.5 to get 0.25, add 1 to get 1.25, then divide 0.5 by 1.25."}
- 0.50 (same as the echo weight)
- 0.40
- 0.25 (`0.5^2`)
- 0.00 (MA(1) has no lag-1 correlation)
::hint Square the echo weight first: 0.5^2 = 0.25.
::hint Add 1 to 0.25, then divide 0.5 by that total.

=== step === concept
## Setting up the three hours behind MA(1) lag-2 PACF

Why did the MA(1) sample PACF swing from `+0.475` at lag 1 to `-0.274` at lag 2 and `+0.204` at lag 3? Line up three consecutive hours of the `MA(1)` rule side by side:

| Hour | Deviation formula | Shocks inside |
| --- | --- | --- |
| `t` | `dev[t] = e[t] + 0.7 * e[t - 1]` | `e[t]`, `e[t - 1]` |
| `t - 1` | `dev[t - 1] = e[t - 1] + 0.7 * e[t - 2]` | `e[t - 1]`, `e[t - 2]` |
| `t - 2` | `dev[t - 2] = e[t - 2] + 0.7 * e[t - 3]` | `e[t - 2]`, `e[t - 3]` |

To compute lag-2 PACF, we adjust both `dev[t]` and `dev[t - 2]` by subtracting their best 1-lag regression fit on the middle hour `dev[t - 1]`.

In simple regression with mean `0` (so the intercept is `0`), `slope = correlation * (sd_y / sd_x)`. Because every hour has the same spread (`sd_y = sd_x`) and both neighboring pairs `(t, t - 1)` and `(t - 2, t - 1)` share the exact same lag-1 correlation (`0.470`), both regressions have slope `0.470`.

Both residuals therefore subtract `0.470 * dev[t - 1]`. Expanding that product (using `0.470 * 0.7 = 0.329`) gives:

- `0.470 * dev[t - 1] = 0.470 * e[t - 1] + 0.329 * e[t - 2]`

=== step === concept
## Why MA(1) lag-2 PACF turns negative

Subtract `0.470 * dev[t - 1] = 0.470 * e[t - 1] + 0.329 * e[t - 2]` from both hours (`dev[t] = e[t] + 0.7 * e[t - 1]` and `dev[t - 2] = e[t - 2] + 0.7 * e[t - 3]`):

| Shock | Adjusted hour `t` (`dev[t] - 0.470 * dev[t - 1]`) | Adjusted hour `t - 2` (`dev[t - 2] - 0.470 * dev[t - 1]`) |
| --- | ---: | ---: |
| `e[t]` | `+1.000` | `0` |
| `e[t - 1]` | `+0.230` (`0.7 - 0.470`) | `-0.470` |
| `e[t - 2]` | `-0.329` | `+0.671` (`1 - 0.329`) |
| `e[t - 3]` | `0` | `+0.700` |

Look at the two shared rows: `e[t - 1]` is `+0.230` vs. `-0.470`, and `e[t - 2]` is `-0.329` vs. `+0.671`. Both shared shocks have **opposite signs**, pulling their correlation negative (exact theoretical lag-2 PACF `-0.283` from the same covariance/variance ratio, right next to our sample `-0.274`).

=== step === concept
## Why lag 3 flips back positive and fades

At lag 3 and beyond, holding every middle hour fixed repeats the same opposite-sign over-correction pattern. Adjusting for the negative lag-2 link swings the leftover correlation back to positive at lag 3 (`+0.186` theoretical, `+0.204` sample), then negative at lag 4, shrinking toward zero at every step (for a positive echo weight):

| Lag | Theoretical MA(1) PACF | Sample MA(1) PACF |
| --- | --- | --- |
| Lag 1 | `+0.470` | `+0.475` |
| Lag 2 | `-0.283` | `-0.274` |
| Lag 3 | `+0.186` | `+0.204` |

In our 200-hour sample, random jitter adds a slight size wobble after lag 3 (still alternating signs, `-0.051` at lag 4 then `+0.112` at lag 5, instead of shrinking smoothly, with both inside the `+- 0.139` noise band).

=== step === quiz
## Check: spot the MA(1) signature

A server rack has a positive 1-hour batch-job echo, with no multi-hour carryover. Looking at a `200`-hour log (`+- 0.139` noise band), which ACF and PACF pair identifies it as `MA(1)`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A one-hour echo shares shocks only across adjacent hours, so ACF cuts off after lag 1 while PACF tails off with alternating signs.", "no":"Remember how MA(1) behaves: adjacent hours share one shock, so the total correlation (ACF) stops after lag 1, while adjusting for each prior hour creates an alternating tail in the PACF."}
- ACF tails off smoothly, while PACF spikes at lag 1 and cuts off inside the band from lag 2 onward.
- ACF spikes at lag 1 and cuts off inside the band from lag 2 onward, while PACF tails off with alternating signs.
- Both ACF and PACF stay flat inside the band at every lag, with at most one stray border spike across 20 lags.
::hint Hours two steps apart share no random shock, so the total correlation drops near zero at lag 2.
::hint Stripping out each earlier hour drags in the next shock with the opposite sign, making the PACF seesaw.

=== step === concept
## Extending to AR(2) and MA(2)

The exact same cutoff rule scales up when memory lasts two hours instead of one (still using `n = 200`, so the 95% noise band stays `+- 0.139`):

- **AR(2)** (`c(0.5, 0.3)`, lag-1 weight `0.5`, lag-2 weight `0.3`): each hour reacts directly to both 1 and 2 hours ago. **ACF tails off**, while **PACF spikes at lags 1 and 2** and cuts off from lag 3 onward.
- **MA(2)** (`c(0.7, 0.5)`, lag-1 weight `0.7`, lag-2 weight `0.5`): each heat spike echoes across 2 extra hours. **ACF spikes at lags 1 and 2** and cuts off from lag 3 onward, while **PACF tails off**.

```r
# Compare AR(2) (two-hour inertia) and MA(2) (two-hour batch-job echo)
set.seed(3)
ar2_dev <- arima.sim(list(ar = c(0.5, 0.3)), n = 200, sd = 0.5)
# separate seed so the MA(2) cutoff is easy to see
set.seed(71)
ma2_dev <- arima.sim(list(ma = c(0.7, 0.5)), n = 200, sd = 0.5)
data.frame(
  lag = 1:8,
  ar2_acf  = round(as.numeric(acf(ar2_dev, lag.max = 8, plot = FALSE)$acf)[-1], 3),
  ar2_pacf = round(as.numeric(pacf(ar2_dev, lag.max = 8, plot = FALSE)$acf), 3),
  ma2_acf  = round(as.numeric(acf(ma2_dev, lag.max = 8, plot = FALSE)$acf)[-1], 3),
  ma2_pacf = round(as.numeric(pacf(ma2_dev, lag.max = 8, plot = FALSE)$acf), 3)
)
#>   lag ar2_acf ar2_pacf ma2_acf ma2_pacf
#> 1   1   0.727    0.727   0.641    0.641
#> 2   2   0.684    0.331   0.306   -0.179
#> 3   3   0.576    0.007   0.003   -0.199
#> 4   4   0.483   -0.060  -0.003    0.240
#> 5   5   0.405   -0.023   0.047    0.017
#> 6   6   0.306   -0.079   0.113   -0.003
#> 7   7   0.233   -0.043   0.065   -0.052
#> 8   8   0.162   -0.026  -0.027   -0.069
```

- **AR(2):** `ar2_pacf` jumps at lags 1 and 2 (`0.727`, `0.331`) and drops to `0.007` at lag 3, while `ar2_acf` stays above `0.139` all the way down to `0.162` at lag 8.
- **MA(2):** `ma2_acf` jumps at lags 1 and 2 (`0.641`, `0.306`) and drops to `0.003` at lag 3, while `ma2_pacf` keeps crossing `+- 0.139` at lags 2 (`-0.179`), 3 (`-0.199`), and 4 (`0.240`).

=== step === concept
## Five signatures side by side

Compare all five `200`-hour racks at once against the dashed `+- 0.139` noise band:

<img src="www/lesson-diagrams/Reading-the-ACF-and-PACF/acf-pacf-signatures.svg" alt="Grid of ACF and PACF bar plots for white noise, AR(1), AR(2), MA(1), and MA(2) series across lags 1 to 8 with dashed 0.139 noise bands" class="lesson-diagram">

Notice how clean the symmetry is: if ACF tails off, count `p` early spikes before the cutoff in PACF for **AR(p)**; if PACF tails off, count `q` early spikes before the cutoff in ACF for **MA(q)**.

=== step === quiz
## Check: match each signature to its process

Pair each 200-hour ACF/PACF pattern (using the `+- 0.139` band) with the process that produces it.

::match {"gate":true, "prompt":"Match each side-by-side plot signature to the matching process.", "pairs":[["All ACF and PACF bars inside +- 0.139","White noise"],["ACF tails off; PACF cuts off after lag 1","AR(1)"],["ACF cuts off after lag 1; PACF alternates and fades","MA(1)"],["ACF cuts off after lag 2; PACF tails off","MA(2)"]], "ok":"Every pair matches. A cutoff in PACF points to AR(p), a cutoff in ACF points to MA(q), and flat bars in both point to white noise.", "no":"First check which plot cuts off sharply to zero: PACF cutoff means AR, ACF cutoff means MA, and neither crossing means white noise."}
::hint Count the significant lags on the side that drops abruptly into the band.
::hint AR processes cut off in PACF; MA processes cut off in ACF.

=== step === tryit
## Practice: align ACF and PACF on the MA(2) rack

Fill in the two `____` blanks to call the matching base R correlation functions on `ma2_dev`, keeping `[-1]` on `acf_vals` so lag 0 is dropped and both columns line up from lag 1 to lag 6.

```r
# Compute aligned ACF and PACF (lags 1 to 6) for a 200-hour MA(2) rack
set.seed(71)
ma2_dev <- arima.sim(list(ma = c(0.7, 0.5)), n = 200, sd = 0.5)
acf_vals <- as.numeric(____(ma2_dev, lag.max = 6, plot = FALSE)$acf)[-1]
pacf_vals <- as.numeric(____(ma2_dev, lag.max = 6, plot = FALSE)$acf)
data.frame(lag = 1:6, acf = round(acf_vals, 3), pacf = round(pacf_vals, 3))
```

::check {"regex":"^(?![\\s\\S]*____)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acf_vals[ \\t]*(?:<-|=)[ \\t]*as\\.numeric[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?ma2_dev[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*6[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F)|plot[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*6)[ \\t]*[)]\\$acf[ \\t]*(?:[[][ \\t]*-1[ \\t]*[\\]][ \\t]*[)]|[)][ \\t]*[[][ \\t]*-1[ \\t]*[\\]])[ \\t]*(?![^#\\n]*;[ \\t]*acf_vals[ \\t]*(?:<-|=|<<-)(?!=))(?![\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*acf_vals[ \\t]*(?:<-|=|<<-)(?!=))(?:#[^\\n]*)?(?:;|\\n|$))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pacf_vals[ \\t]*(?:<-|=)[ \\t]*as\\.numeric[ \\t]*[(][ \\t]*(?:stats::)?pacf[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?ma2_dev[ \\t]*,[ \\t]*(?:lag\\.max[ \\t]*=[ \\t]*6[ \\t]*,[ \\t]*plot[ \\t]*=[ \\t]*(?:FALSE|F)|plot[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*,[ \\t]*lag\\.max[ \\t]*=[ \\t]*6)[ \\t]*[)]\\$acf[ \\t]*[)][ \\t]*(?![^#\\n]*;[ \\t]*pacf_vals[ \\t]*(?:<-|=|<<-)(?!=))(?![\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*pacf_vals[ \\t]*(?:<-|=|<<-)(?!=))(?:#[^\\n]*)?(?:;|\\n|$))", "gate":true, "ok":"Great. With lag 0 dropped from acf_vals, you can see ACF cut off after lag 2 (0.641, 0.306, then 0.003) while PACF keeps swinging past the 0.139 band through lag 4.", "no":"Put acf in the first blank (keeping [-1] to drop lag 0) and pacf in the second blank (no [-1] needed)."}
::hint acf() includes lag 0 at index 1, which is why the first line has [-1].
::hint pacf() starts directly at lag 1, so the second line has no [-1].
::solution
```r
# Compute aligned ACF and PACF (lags 1 to 6) for a 200-hour MA(2) rack
set.seed(71)
ma2_dev <- arima.sim(list(ma = c(0.7, 0.5)), n = 200, sd = 0.5)
acf_vals <- as.numeric(acf(ma2_dev, lag.max = 6, plot = FALSE)$acf)[-1]
pacf_vals <- as.numeric(pacf(ma2_dev, lag.max = 6, plot = FALSE)$acf)
data.frame(lag = 1:6, acf = round(acf_vals, 3), pacf = round(pacf_vals, 3))
#>   lag    acf   pacf
#> 1   1  0.641  0.641
#> 2   2  0.306 -0.179
#> 3   3  0.003 -0.199
#> 4   4 -0.003  0.240
#> 5   5  0.047  0.017
#> 6   6  0.113 -0.003
```

=== step === concept
## A quick habit for reading any cooling log

You have seen all five signatures in action. Put both plots side by side every time, writing `p` for the AR order and `q` for the MA order, because either plot alone can fool you:

| Process | ACF pattern | PACF pattern |
| --- | --- | --- |
| White noise | Inside `+- 1.96 / sqrt(n)` (allow ~1 stray bar in 20) | Inside `+- 1.96 / sqrt(n)` (allow ~1 stray bar in 20) |
| AR(p) | Tails off gradually | Cuts off sharply after lag `p` |
| MA(q) | Cuts off sharply after lag `q` | Tails off gradually |
| Combined AR and MA | Tails off gradually | Tails off gradually |

Run through four checks in order:

1. Confirm the series is already flat around a constant mean.
2. Ignore lag 0 in `acf()`.
3. Read against `+- 1.96 / sqrt(n)` without panicking over one stray border bar in 20 lags.
4. Pick `p` or `q` (the last significant spike outside `+- 1.96 / sqrt(n)` before cutoff) from the side that cuts off cleanly.

When **both** plots tail off together, neither pure AR nor pure MA fits alone, signaling a combined model that mixes both pieces.

=== step === quiz
## Check: spot the true statements about ACF and PACF

Select every statement that is true when reading a 200-hour temperature-deviation log in base R (using `+- 1.96 / sqrt(n)` for the 95% noise band).

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three are right. Longer logs narrow the band, acf() includes lag 0 while pacf() starts at lag 1, and AR(2) cuts off in PACF after lag 2.", "no":"Recheck statement 2: an MA(1) process cuts off in the ACF after lag 1, while its PACF tails off with alternating signs."}
- Increasing the log length from 200 to 800 hours narrows the 95% noise band from +- 0.139 to +- 0.069.
- An MA(1) rack shows a sharp cutoff after lag 1 in its PACF and a smooth tail in its ACF.
- In base R, acf(x, plot = FALSE)$acf[1] is always 1 (lag 0), whereas pacf(x, plot = FALSE)$acf[1] is lag 1.
- An AR(2) rack has a decaying ACF and PACF spikes at lags 1 and 2 before dropping inside the band at lag 3.
::hint Remember which function includes lag 0, and double-check the AR vs MA symmetry table.
::hint Larger n makes 1.96 / sqrt(n) smaller, not larger.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J. and Athanasopoulos, G., *Forecasting: Principles and Practice* (3rd ed.), [Section 2.8: Autocorrelation](https://otexts.com/fpp3/acf.html).
- R `stats` Package Documentation, [acf and pacf: Auto- and Cross-Covariance and -Correlation Function Estimation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html).
- R `stats` Package Documentation, [arima.sim: Simulate from an ARIMA Model](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.sim.html).
- PennState STAT 510, [Lesson 2.2: Partial Autocorrelation Function (PACF)](https://online.stat.psu.edu/stat510/lesson/2/2.2).
- NIST/SEMATECH e-Handbook of Statistical Methods, [Autocorrelation Plot](https://www.itl.nist.gov/div898/handbook/eda/section3/autocopl.htm).

=== step === complete
## You can now read ACF and PACF side by side

You traced why indirect chains keep the ACF elevated while stripping out intermediate lags leaves only the direct link in the PACF, and you verified lag-2 partial correlation directly with two `lm()` residual regressions. You also matched white noise, AR(1)/AR(2), and MA(1)/MA(2) signatures against the `+- 1.96 / sqrt(n)` noise band in base R `stats`.

In the next lesson, you will take these lag orders `p` and `q` and fit full non-seasonal `ARIMA(p, d, q)` models to forecast future hours.
