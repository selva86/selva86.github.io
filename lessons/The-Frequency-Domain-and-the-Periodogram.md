---
title: "Spectral and Frequency Domain Analysis Lesson 1: The frequency domain and the periodogram"
description: "Learn frequency, period, and amplitude, uncover hidden cycles with base R spec.pgram(), and see why raw periodogram noise stays high as series length grows."
catalog_blurb: "Separate hidden cycles from noise using frequency, period, and raw periodograms."
keywords: "frequency domain, periodogram, spec.pgram, spectral analysis, time series, Nyquist frequency, degrees of freedom, R"
post_type: "LESSON"
curriculum_id: "5.90.1"
webr: true
mathjax: false
course_id: "ts-spectral"
course_title: "Spectral and Frequency Domain Analysis"
course_lesson: "1"
course_total: "5"
course_landing: "Spectral-and-Frequency-Domain-Analysis-Course.html"
course_prev: ""
course_next: "Estimating-the-Spectral-Density.html"
lesson_access: "free"
target_minutes: "24"
---

=== step === cover
## The frequency domain and the periodogram

<img src="www/lesson-scenes/The-Frequency-Domain-and-the-Periodogram.webp" alt="A jagged ochre wave entering a flat geometric pumping-valve prism and splitting into a slow ochre wave and a fast emerald wave" class="lesson-scene-img">

A city water-pumping station logs electricity load every hour in kilowatts (kW). Over 10 days (240 hours), engineers expect one steady daily swing every 24 hours as daytime water demand rises and overnight demand falls.

Buried inside that same meter log is a second rhythm: an aging backup valve cycling on and off every 8 hours, adding a wave that swings 10 kW above and below baseline on top of random hourly fluctuations (SD 14 kW). On a raw hour-by-hour chart, those sharp random spikes hide the second cycle completely.

How can you split a noisy hourly log into separate repeating rhythms and recover the exact length of each cycle?

=== step === concept
## One wave, three numbers

Start with a clean, single repeating wave and ignore noise for a moment. Suppose a pump swings smoothly above and below its average power by 6 kW, completing one full up-and-down cycle every 8 hours: `6 * sin(2 * pi * t / 8)`.

One full circle is `2 * pi` radians, so dividing hour `t` by `8` moves through one complete cycle every 8 hours. Run the code below to print hours 0 through 8.

```r
# Build one 8-hour wave with amplitude 6 kW
t <- 0:8
wave <- round(6 * sin(2 * pi * t / 8), 2)
data.frame(hour = t, kw_above_mean = wave)
#>   hour kw_above_mean
#> 1    0          0.00
#> 2    1          4.24
#> 3    2          6.00
#> 4    3          4.24
#> 5    4          0.00
#> 6    5         -4.24
#> 7    6         -6.00
#> 8    7         -4.24
#> 9    8          0.00
```

In the output above, the wave peaks at hour 2 (`6.00`), hits its bottom at hour 6 (`-6.00`), and returns to zero at hour 8 (`0.00`).

Three numbers capture a wave's height and speed:

- **Amplitude** is the peak distance from the centerline (here `6` kW above and below zero).
- **Period** is the number of time steps needed for one full cycle (here `8` hours).
- **Frequency** is the fraction of a cycle completed in one time step: `1 / period` (here `1 / 8 = 0.125` cycles per hour).

=== step === concept
## Adding waves creates a messy trace

Real equipment rarely runs on a single rhythm. When a slow 8-hour wave (amplitude `6` kW, frequency `f = 0.125`) and a fast 4-hour wave (amplitude `3` kW, `f = 0.25`) run together, their values add hour by hour.

<img src="www/lesson-diagrams/The-Frequency-Domain-and-the-Periodogram/wave-sum.svg" alt="Top panel overlays an 8-hour wave of amplitude 6 kW and a 4-hour wave of amplitude 3 kW; bottom panel shows their combined sum with callouts at t=1 (7.24 kW) and t=3 (1.24 kW)" class="lesson-diagram">

At hour 1, the slow wave is at `4.24` kW and the fast wave peaks at `3` kW, so both pull upward (`4.24 + 3 = 7.24` kW). By hour 3, the fast wave flips downward to `-3` kW and cancels most of the slow wave (`4.24 - 3 = 1.24` kW).

Plotting those combined values across hours is the **time domain**. Shifting view to measure how much strength sits at each cycle speed is the **frequency domain**, where the two rhythms separate cleanly.

=== step === quiz
## Quick check: wave and domain terms

Match each term to its plain-language meaning.

::match {"gate":true, "prompt":"Connect each term on the left to its definition on the right.", "pairs":[["Frequency","Cycles completed in one time step"],["Period","Time steps for one full cycle (1 / frequency)"],["Amplitude","Peak swing away from the centerline"],["Frequency domain","Signal strength plotted against cycle speed"]], "ok":"Exact match. Frequency counts cycles per step, period flips that to steps per cycle, amplitude measures height, and the frequency domain views strength by speed.", "no":"Check the units: frequency is cycles per step, period is steps per cycle, amplitude is wave height, and the frequency domain puts speed on the horizontal axis."}
::hint Compare the units of frequency (cycles per hour) and period (hours per cycle).
::hint One domain puts time on the horizontal axis; the other puts cycle speed there.

=== step === concept
## How fast a cycle can you actually see?

Before scanning every cycle speed, check how fast a cycle hourly data can even capture. Suppose your station meter records one reading every hour. How fast can a repeating cycle wiggle and still show up honestly in hourly data?

To see one complete cycle, you need at least one high point and one low point, which takes `2` hourly readings (`period = 2` hours). That caps observable frequency at `1 / 2 = 0.5` cycles per step, known as the **Nyquist frequency**.

Notice that `2 * pi * 0.5 * h` multiplies by frequency `0.5`, just as `2 * pi * t / 8` divided by period `8` earlier (since `f = 1 / period`). We evaluate `cos` here instead of `sin` because `sin(2 * pi * 0.5 * h) = sin(pi * h)` is `0` at every integer hour.

```r
# Alternate peak and trough at 0.5 cycles per hour
h <- 0:5
cos(2 * pi * 0.5 * h)
#> [1]  1 -1  1 -1  1 -1
```

Reading across `1, -1, 1, -1, 1, -1`, the wave flips from peak to trough every single hour, forming one complete cycle every 2 hours.

Every frequency analysis of hourly data stops at `0.5` cycles per hour. Faster wobbles complete more than half a cycle between hourly readings, so hourly readings cannot capture them.

=== step === quiz
## Quick check: reading frequency

A backup valve cycles on and off at frequency `0.125` cycles per hour. Slide to its **period** in hours.

::slider-guess {"gate":true, "min":2, "max":24, "step":0.5, "start":12, "answer":8, "tol":0.5, "label":"Period (hours per cycle):", "unit":" h", "ok":"Right on 8 hours. Flipping frequency gives 1 / 0.125 = 8 hours per full cycle.", "no":"Period is the reciprocal of frequency. Divide 1 by 0.125."}
::hint Use period = 1 / frequency.
::hint Ask how many 0.125 steps fit into 1 full cycle: 1 / 0.125 = 8.

=== step === concept
## Why we pair cosine and sine

Now that you know every hourly analysis stops at the Nyquist ceiling of `0.5` cycles per hour, the next goal is to score every frequency up to `0.5` regardless of where a cycle starts.

Real cycles do not always cross zero at `t = 0`. Compare a cosine wave and a sine wave for the same 8-hour rhythm across hours 0 to 2:

```r
# Compare cosine and sine at t = 0 for an 8-hour cycle
h <- 0:2
data.frame(
  hour = h,
  cos_wave = round(cos(2 * pi * h / 8), 2),
  sin_wave = round(sin(2 * pi * h / 8), 2)
)
#>   hour cos_wave sin_wave
#> 1    0     1.00     0.00
#> 2    1     0.71     0.71
#> 3    2     0.00     1.00
```

At hour `0`, cosine starts at its peak (`1.00`) while sine starts at zero (`0.00`). Mixing a cosine weight `a` and a sine weight `b` at any frequency lets you match a wave starting at any shift in its cycle.

=== step === concept
## Shifting a wave by mixing cosine and sine

Plug `a = 0.7071` and `b = 0.7071` (`cos` and `sin` at hour `1` to 4 decimals, shown as `0.71` on the previous slide) into `a * cos + b * sin` on that 8-hour wave, rounded to 2 decimals:

| Hour | Calculation (`a * cos + b * sin`) | Combined wave |
|---|---|---|
| `0` | `0.7071 * 1 + 0.7071 * 0` | `0.71` |
| `1` | `0.7071 * 0.7071 + 0.7071 * 0.7071` | `1.00` |
| `2` | `0.7071 * 0 + 0.7071 * 1` | `0.71` |

Read down the last column: the peak moved 1 hour earlier, from hour `2` (pure sine's peak) to hour `1` (`1.00`), while keeping the peak height equal to `1`.

=== step === quiz
## Quick check: starting at a peak

Suppose a repeating wave hits its peak (`+1`) right at hour `0` instead of crossing zero. Which building block matches that starting point on its own?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. At hour 0, cos(0) = 1 while sin(0) = 0, so the cosine weight captures a wave starting at its peak.", "no":"In the hour-0 calculation (0.7071 x 1 + 0.7071 x 0), cosine multiplies 1 while sine multiplies 0: only cosine starts at its peak (+1)."}
- Sine alone, because sin(0) = 1
- Cosine alone, because cos(0) = 1
- Neither, because both equal 0 at hour 0
::hint Look at the hour-0 calculation (0.7071 x 1 + 0.7071 x 0): which wave equals 1 at hour 0 and which equals 0?
::hint One wave starts at 1.00 at hour 0; the other starts at 0.00.

=== step === concept
## Comparing (1, 1) against (0.7071, 0.7071)

You might wonder why we needed `(0.7071, 0.7071)` instead of simply setting both weights to `1`. Recall that at hour `1` of an 8-hour wave, both `cos` and `sin` equal `0.7071`:

| Weights (`a`, `b`) | Hour `1` calculation | Peak height |
|---|---|---|
| `a = 1`, `b = 1` | `1 * 0.7071 + 1 * 0.7071` | `1.41` (+41%) |
| `a = 0.7071`, `b = 0.7071` | `0.7071 * 0.7071 + 0.7071 * 0.7071` | `1.00` (0%) |

Setting both weights to `1` overshoots the peak of `1` by 41%. Next, find the exact weights `a` and `b` for any shift so we can derive the peak-height rule.

=== step === concept
## Matching shifted weights with the angle-sum rule

For an 8-hour **unit sine wave** (amplitude `1`), shifting `1` hour earlier is `angle = 2 * pi * 1 / 8 = pi / 4` radians, where `sin(pi / 4) = cos(pi / 4) = 0.7071` recovers the exact weights from earlier.

In general, write `x = 2 * pi * h / period` and `angle = 2 * pi * shift_hours / period` radians (`+ angle` gives `x` a head start so the peak arrives `shift_hours` sooner). By the standard trig sine angle-sum identity:

`sin(x + angle) = sin(angle) * cos(x) + cos(angle) * sin(x)`

Match that right-hand side against `a * cos(x) + b * sin(x)`:

- Coefficient multiplying `cos(x)`: `a = sin(angle)`
- Coefficient multiplying `sin(x)`: `b = cos(angle)`
- Check at `h = 0` (`x = 0`): `cos(0) = 1` and `sin(0) = 0`, so both sides equal `sin(angle)`.
- Check at `h = 1` (`x = pi / 4`, `angle = pi / 4`): `sin(pi / 2) = 1`, matching `0.7071 * 0.7071 + 0.7071 * 0.7071 = 1.00`.

=== step === concept
## Why peak height equals sqrt(a^2 + b^2)

Plugging three shifts (`0`, `1`, and `2` hours) into `angle = 2 * pi * shift_hours / 8` gives the weights below (rounded to 2 decimals). Notice the final column, `a^2 + b^2` (computed before rounding), stays at `1.00` for every shift:

| `shift_hours` | `angle` | `a = sin(angle)` | `b = cos(angle)` | Peak hour | `a^2 + b^2` |
|---|---|---|---|---|---|
| `0` h | `0` | `0` | `1` | `2` | `1.00` |
| `1` h | `pi / 4` | `0.71` | `0.71` | `1` | `1.00` |
| `2` h | `pi / 2` | `1` | `0` | `0` | `1.00` |

On a circle of radius `1`, `cos(angle)` and `sin(angle)` are a point's horizontal and vertical coordinates, so `a^2 + b^2 = sin^2(angle) + cos^2(angle) = 1`, keeping peak height at `1`.

Scaling the unit wave by any amplitude `A` gives `a = A * sin(angle)` and `b = A * cos(angle)`, so `a^2 + b^2 = A^2` and peak height always equals **sqrt(a^2 + b^2)**. That explains why `(1, 1)` gives `a^2 + b^2 = 2` and peak `sqrt(2) = 1.41`.

=== step === quiz
## Quick check: peak height from a and b

Suppose you mix a cosine and sine wave with weights `a = 3` and `b = 4`. Using `peak height = sqrt(a^2 + b^2)`, what is the combined wave's peak height?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. sqrt(3^2 + 4^2) = sqrt(9 + 16) = sqrt(25) = 5, not 3 + 4 = 7.", "no":"Square both weights, add them, and take the square root: sqrt(a^2 + b^2), not (a + b) / 2 and not a + b."}
- 3.5
- 5
- 7
::hint Compute a^2 + b^2 first: 3^2 + 4^2 = 9 + 16 = 25.
::hint Take the square root of 25 instead of adding 3 + 4.

=== step === concept
## Why multiplying by a wave isolates one frequency

Now that cosine weight `a` and sine weight `b` can describe any starting shift, how do we measure how much of one frequency sits inside a mixed signal?

Because a mixed signal is a sum of waves, multiplying it by a probe wave (a test wave at the frequency you want to check) multiplies each hidden wave separately. Test three wave pairs across one full day and average:

```r
# Check how waves behave when multiplied across 24 full hours
h <- 1:24
data.frame(
  pair = c("24h sin x 24h sin", "24h sin x 8h sin", "24h sin x 24h cos"),
  mean_product = round(c(
    mean(sin(2 * pi * h / 24)^2),
    mean(sin(2 * pi * h / 24) * sin(2 * pi * h / 8)),
    mean(sin(2 * pi * h / 24) * cos(2 * pi * h / 24))
  ), 4)
)
#>                pair mean_product
#> 1 24h sin x 24h sin          0.5
#> 2  24h sin x 8h sin          0.0
#> 3 24h sin x 24h cos          0.0
```

A matching wave multiplied by itself never goes negative and averages `0.5` (so multiplying by `2` gives `1`). Mismatched frequencies (`24` h vs `8` h) and `sin * cos` pairs cancel cleanly to `0` over full cycles.

- Probing `a * cos + b * sin` with `cos` averages to `a * mean(cos^2) + b * mean(sin * cos) = a * 0.5 + b * 0 = 0.5 * a` (since `cos^2` averages `0.5` just like `sin^2`).
- Probing with `sin` averages to `0.5 * b`. Multiplying either average by `2` recovers `a` and `b` cleanly while dropping all other cycles that fit evenly in 24 hours.

=== step === concept
## Build and center a 24-hour snapshot

Now test that idea on a short 24-hour snapshot called `y24`. It adds a `120` kW baseline, an `18` kW daily wave, a `10` kW 8-hour wave, and `rnorm(24, 0, 2.5)`.

Those 24 random normal draws have mean `0` and a milder SD of 2.5 kW, smaller than the 14 kW station noise, so the waves stand out clearly while testing by hand.

Here `set.seed(12)` locks the random draws so you see identical numbers each run. Subtracting `mean(y24)` creates centered readings `yc`, removing the baseline so values swing around `0`.

```r
# Build a 24-hour snapshot and remove the baseline mean
set.seed(12)
h24 <- 1:24
y24 <- 120 + 18 * sin(2 * pi * h24 / 24) + 10 * sin(2 * pi * h24 / 8) + rnorm(24, 0, 2.5)
yc <- y24 - mean(y24)
data.frame(hour = h24[1:3], y24 = round(y24[1:3], 2), yc = round(yc[1:3], 2))
c(mean_y24 = round(mean(y24), 2), mean_yc = round(mean(yc), 10))
#>   hour    y24    yc
#> 1    1 128.03  8.41
#> 2    2 142.94 23.33
#> 3    3 137.41 17.79
#> mean_y24  mean_yc 
#>   119.62     0.00
```

The raw mean (`mean_y24 = 119.62`) sits close to the `120` kW baseline, and centering moves it cleanly to `mean_yc = 0.00`. Hours 1 to 3 then read as swings above average: `8.41`, `23.33`, and `17.79` kW.

=== step === concept
## List the discrete frequency bins

Over one 24-hour snapshot (`n = 24`), start with the first three whole-cycle slots you can test:

| Bin `k` | Frequency `f = k / 24` | Period (`24 / k`) | Rhythm |
|---|---|---|---|
| `1` | `1 / 24 = 0.0417` | `24` h | Daily cycle |
| `2` | `2 / 24 = 0.0833` | `12` h | Half-day cycle |
| `3` | `3 / 24 = 0.1250` | `8` h | Backup valve cycle |

Each discrete candidate frequency slot `f = k / n` is called a **bin**, where `k = 1, 2, ...` up to `n / 2 = 12` (stopping at the Nyquist ceiling `0.5`) counts whole cycles across all `n` hours.

We list whole-cycle waves because each completes an exact number of turns in `24` hours, so mismatched waves cancel cleanly to `0`.

=== step === quiz
## Quick check: pick the 8-hour bin

In our 24-hour snapshot (`n = 24`), each bin tests frequency `f = k / 24`. Which bin `k` holds the 8-hour backup valve cycle?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. Bin k = 3 gives f = 3 / 24 = 0.125 cycles per hour, matching 1 / 8.", "no":"Divide k by 24 to get frequency f, then flip it (24 / k) to find the 8-hour cycle."}
- k = 1
- k = 2
- k = 3
- k = 8
::hint Count how many 8-hour cycles fit inside 24 hours: 24 / 8 = 3.

=== step === concept
## Extract cosine and sine weights a and b

Now score bins `k = 1, 2, 3` on the centered readings `yc`. Each mean product is scaled by `2` (`2 / n` times the sum) to turn `0.5` back into `1`, and `rbind()` appends one row per `k` to `res`.

```r
# Extract cosine (a) and sine (b) weights for k = 1, 2, 3
set.seed(12)
h24 <- 1:24
y24 <- 120 + 18 * sin(2 * pi * h24 / 24) + 10 * sin(2 * pi * h24 / 8) + rnorm(24, 0, 2.5)
yc <- y24 - mean(y24)
res <- data.frame()
for (k in c(1, 2, 3)) {
  f <- k / 24
  a <- (2 / 24) * sum(yc * cos(2 * pi * f * h24))
  b <- (2 / 24) * sum(yc * sin(2 * pi * f * h24))
  res <- rbind(res, data.frame(k = k, f = round(f, 4), a = round(a, 2), b = round(b, 2)))
}
res
#>   k      f    a     b
#> 1 1 0.0417 0.81 16.66
#> 2 2 0.0833 0.08 -0.90
#> 3 3 0.1250 0.76 10.18
```

Look at the `b` column: `16.66` at `k = 1` closely recovers the planted `18` kW daily wave, and `10.18` at `k = 3` closely recovers the planted `10` kW valve wave.

All three `a` values stay small because the planted waves are pure sines, and the empty 12-hour bin (`k = 2`) sits right near zero (`a = 0.08`, `b = -0.90`).

=== step === concept
## Combining a and b into one shift-free score

Earlier you saw peak height equals `sqrt(a^2 + b^2) = A` across every shift. Dropping the square root gives `a^2 + b^2 = A^2`, which we call **unscaled power** (a statistical measure of wave strength, distinct from electrical kW).

Unlike `a + b` (which jumps from `1.00` to `1.41` when a unit wave shifts from `(0, 1)` to `(0.707, 0.707)`), `a^2 + b^2` stays fixed at every shift. Compute it for the three 24-hour bins from earlier:

```r
# Combine each bin's (a, b) weights from y24 into unscaled power a^2 + b^2
k <- 1:3
period_h <- c(24, 12, 8)
a <- c(0.81, 0.08, 0.76)
b <- c(16.66, -0.90, 10.18)
data.frame(k = k, period_h = period_h, a = a, b = b,
           unscaled_power = round(a^2 + b^2, 2))
#>   k period_h    a     b unscaled_power
#> 1 1       24 0.81 16.66         278.21
#> 2 2       12 0.08 -0.90           0.82
#> 3 3        8 0.76 10.18         104.21
```

Both real waves jump out clearly (`278.21` at `24` h, `104.21` at `8` h, close to `18^2 = 324` and `10^2 = 100`), while the empty `12`-hour bin (`k = 2`) drops to `0.82`. Next we compare that `0.82` score against noise variance `SD^2`.

=== step === quiz
## Quick check: why square the weights?

Two waves both have amplitude `1`, yet one starts at zero (`a = 0, b = 1`) and the other peaks at hour `1` (`a = 0.707, b = 0.707`). Why does this score combine them with `a^2 + b^2` instead of `a + b`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Squaring both weights keeps a^2 + b^2 equal to 1 at every starting shift, whereas a + b jumps from 1.00 to 1.41 just from moving the start hour.", "no":"For the shift from (0, 1) to (0.707, 0.707), a + b jumps from 1.00 to 1.41 while a^2 + b^2 stays at 1."}
- Squaring keeps the score fixed at 1 regardless of where the cycle starts.
- Squaring cancels negative wave heights only when n is odd.
- Adding a + b always equals zero for shifted waves.
::hint Compare a + b (1.00 vs 1.41) with a^2 + b^2 (1 vs 1) for (0, 1) and (0.707, 0.707).
::hint A wave's true strength should not change just because it starts one hour later.

=== step === concept
## Why we scale toward the noise variance SD^2

::prose-only introduces white noise from rnorm() and explains the SD^2 baseline concisely

In the 24-hour snapshot earlier, the random hourly noise came from `rnorm(24, 0, 2.5)`. Independent random draws like that with no repeating cycles are called **white noise**, so its empty frequency bins should all average near the same flat height.

Because unscaled power `a^2 + b^2` is on a squared scale, we want pure-noise bins to sit near the squared noise level `SD^2` (`6.25` when `SD = 2.5`, rising to `196` when `SD = 14`).

A fixed baseline at `SD^2` lets you compare real wave strength directly against the noise floor. Next, check where unscaled `a^2 + b^2` actually lands for the empty `k = 2` bin (`0.82`) compared with `SD^2 = 6.25`.

=== step === concept
## Why noise power shrinks as n grows

Check what unscaled `a^2 + b^2` actually lands on for an empty noise bin right now. Take `k = 2` from our 24-hour snapshot (`n = 24`, `SD = 2.5`, `a = 0.08`, `b = -0.90`): `0.08^2 + (-0.90)^2 = 0.82`, far below the true noise variance `SD^2 = 2.5^2 = 6.25`.

Over the next few slides, we will prove that pure-noise `a^2 + b^2` averages `4 * SD^2 / n` (a factor of `n / 4` below `SD^2`). Here is what that preview predicts at `SD = 2.5` (`SD^2 = 6.25`):

| Series length (`n`) | Expected pure-noise `a^2 + b^2` | True noise variance (`SD^2`) |
|---|---|---|
| `24` hours | `1.04` (`6x` below `SD^2`; our noisy `k = 2` draw is `0.82`, `7.6x` below) | `6.25` |
| `240` hours | `0.10` (`60x` below `SD^2`; ten times smaller again) | `6.25` |

Next, trace why average pure-noise `a^2 + b^2` shrinks as `4 * SD^2 / n` and how to rescale it.

=== step === concept
## Why subtracting the mean drops out

Recall the weights for any bin `k` below Nyquist (`0.5`): `a = (2 / n) * sum(yc * cos(2 * pi * f * h))` and `b = (2 / n) * sum(yc * sin(2 * pi * f * h))`.

To see how a pure-noise bin behaves, isolate a pure-noise series where centered readings are `yc = e - m` (raw zero-mean noise draws `e` minus their sample mean `m`). Start with one whole-cycle 4-hour cosine wave:

| Hour `h` | `cos(2 * pi * h / 4)` |
|---|---|
| `1` | `0` |
| `2` | `-1` |
| `3` | `0` |
| `4` | `1` |

Those four values sum to `0 + (-1) + 0 + 1 = 0`. Because any whole-cycle cosine or sine wave sums to `0`, subtracting `m` drops out: `sum((e - m) * cos) = sum(e * cos) - m * sum(cos) = sum(e * cos)`. That lets us plug raw noise draws `e` directly into the sum.

=== step === quiz
## Quick check: subtracting the sample mean

For any whole-cycle cosine wave (like `0, -1, 0, 1`), `sum(cos) = 0`. What happens to `sum((e - m) * cos)` when you subtract the sample mean `m` from every hour?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because sum(cos) = 0 over whole cycles, the extra term -m times sum(cos) equals 0, so the sum stays equal to sum(e times cos).", "no":"Split sum((e - m) times cos) into sum(e times cos) - m times sum(cos). Because sum(cos) = 0, the subtracted term disappears."}
- It drops to 0 because the mean removes all random noise.
- It stays equal to sum(e times cos), because -m times sum(cos) = 0.
- It shifts by -m times n, lowering every bin evenly.
::hint Split sum((e - m) times cos) into sum(e times cos) - m times sum(cos), then substitute sum(cos) = 0.

=== step === concept
## Why noise cross-terms cancel on average

Because unscaled power squares `a` (a sum of `e * cos` terms), expanding that square creates squares like `e1^2` and cross-products like `e1 * e2`.

To see how both behave on average, test two independent draws `e1` and `e2` that are equally likely to be `+2` or `-2` (`SD = 2`, `SD^2 = 4`):

| `e1` | `e2` | Product `e1 * e2` | Square `e1^2` |
|---|---|---|---|
| `+2` | `+2` | `+4` | `4` |
| `+2` | `-2` | `-4` | `4` |
| `-2` | `+2` | `-4` | `4` |
| `-2` | `-2` | `+4` | `4` |

Across all four equally likely pairs, the cross-products `e1 * e2` average `(+4 - 4 - 4 + 4) / 4 = 0`, while `e1^2` (and `e2^2`) always equals `4 = SD^2`.

=== step === concept
## Expanding the two-hour squared sum

Now apply that cancellation inside `a^2`. Take two hours of independent symmetric zero-mean noise (`e1`, `e2`, like `rnorm(n, 0, SD)` used here) multiplied by cosine values (`c1`, `c2`), and square their sum:

`(c1 * e1 + c2 * e2)^2 = c1^2 * e1^2 + c2^2 * e2^2 + 2 * c1 * c2 * e1 * e2`

| Term | What it averages to | Why |
|---|---|---|
| `c1^2 * e1^2 + c2^2 * e2^2` | `SD^2 * (c1^2 + c2^2)` | Each squared noise draw (`e1^2`, `e2^2`) averages to variance `SD^2` |
| `2 * c1 * c2 * e1 * e2` | `0` | Same-sign and opposite-sign pairs (`e1 * e2`) balance out to `0` |

Because the cross-term vanishes on average, only the squared terms survive: `SD^2 * (c1^2 + c2^2)`.

=== step === quiz
## Quick check: what survives squaring?

When you expand `(c1 * e1 + c2 * e2)^2` for independent zero-mean noise draws with standard deviation `SD`, what happens on average to the cross-term `2 * c1 * c2 * e1 * e2`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because e1 and e2 are independent and centered at 0, positive and negative products balance out to 0, leaving only the squared SD^2 terms.", "no":"Independent symmetric zero-mean noise draws are equally likely to have the same sign or opposite signs, so their product averages to 0 rather than doubling or equaling SD^2."}
- It averages to 2 times SD^2, doubling the noise contribution.
- It averages to 0, leaving only the squared SD^2 terms.
- It stays equal to SD^2, matching each squared noise term.
::hint Ask whether e1 times e2 is positive more often than negative when e1 and e2 are independent and centered at zero.
::hint For independent symmetric zero-mean noise (like rnorm(n, 0, SD) used here), same-sign pairs (+,+ or -,-) and opposite-sign pairs (+,- or -,+) happen equally often and cancel out.

=== step === concept
## Why the noise floor scales as 4 * SD^2 / n

Now extend that same cancellation from 2 hours to all `n` hours. Every cross-term between different hours still averages to `0`, leaving only the sum of squared cosine values (and then squared sine values) times `SD^2`:

- **Cosine sum:** Across `n` hours, `cos^2` averages `0.5` (just like `sin^2` averaged `0.5` earlier), so `sum(cos^2) = n / 2` and the squared noise-times-cosine sum averages `(n / 2) * SD^2`.
- **Sine sum:** The matching sine sum adds another `(n / 2) * SD^2`, giving `n * SD^2` together.
- **Scale factor:** Multiplying by the `(2 / n)^2 = 4 / n^2` factor in `a^2 + b^2` yields **4 * SD^2 / n**.

That rule turns `SD = 2.5` (`SD^2 = 6.25`) into `4 * 6.25 / 24 = 1.04` at `n = 24` (close to our empty-bin `a^2 + b^2 = 0.82` at `k = 2`) and `4 * 6.25 / 240 = 0.10` at `n = 240`.

=== step === concept
## Scaling into the raw periodogram

Multiplying `a^2 + b^2` by `n / 4` (`24 / 4 = 6`) cancels `4 / n` and puts pure-noise bins right back near `SD^2 = 6.25`.

| Quantity | Formula | Value |
|---|---|---|
| Unscaled `a^2 + b^2` at `k = 2` | `0.08^2 + (-0.90)^2` | `0.82` |
| Scaled by `n / 4 = 24 / 4 = 6` | `(24 / 4) * (0.08^2 + (-0.90)^2)` | `4.9` |
| True noise variance (`SD^2`) | `2.5^2` | `6.25` |

That scaled score, **(n / 4) * (a^2 + b^2)**, is the **raw periodogram**.

=== step === quiz
## Quick check: why multiply by n / 4?

Why does the raw periodogram formula multiply `a^2 + b^2` by `n / 4`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Pure-noise a^2 + b^2 shrinks like 4 SD^2 / n, so multiplying by n / 4 cancels 4 / n and places noise bins near SD^2.", "no":"Pure-noise a^2 + b^2 shrinks near 4 SD^2 / n as n grows. Multiplying by n / 4 cancels that 4 / n factor instead of doubling amplitude or removing the daily cycle."}
- To double the height of the daily cycle wave.
- To cancel the 4 / n shrinkage so pure-noise bins sit near SD^2.
- To remove the 24-hour daily cycle from the series.
::hint Multiply n / 4 by 4 / n to see which factor cancels out.

=== step === concept
## Meet base R spec.pgram()

Computing `a` and `b` in a loop works for three bins, so now let base R score every bin at once with `spec.pgram()`. It returns a list containing `$freq` (frequencies in cycles per step) and `$spec` (**scaled periodogram power**, `(n / 4) * (a^2 + b^2)`, distinct from electrical kW).

For this 24-hour check, four arguments keep the output aligned with our hand formula:

| Argument | Role in this check |
|---|---|
| `taper = 0` | Skips down-weighting the start and end edges of the series |
| `detrend = FALSE` | Skips mean and linear trend removal |
| `fast = FALSE` | Keeps all 12 exact `k / 24` bins (`n / 2 = 12`, stopping at `12 / 24 = 0.5`) instead of extending (padding) the series length for speed |
| `plot = FALSE` | Returns the numbers instead of drawing a chart |

=== step === concept
## Verify hand scores against spec.pgram()

Compare our hand formula for bins `k = 1, 2, 3` against `spec.pgram()`. The `diff` column uses `signif(..., 2)` (rounded to 2 significant digits) to show the absolute gap between the two scores.

```r
# Match hand-computed scores against base R spec.pgram()
set.seed(12)
h24 <- 1:24
y24 <- 120 + 18 * sin(2 * pi * h24 / 24) + 10 * sin(2 * pi * h24 / 8) + rnorm(24, 0, 2.5)
yc <- y24 - mean(y24)
sp24 <- spec.pgram(yc, taper = 0, detrend = FALSE, fast = FALSE, plot = FALSE)
res <- data.frame()
for (k in c(1, 2, 3)) {
  f <- k / 24
  a <- (2 / 24) * sum(yc * cos(2 * pi * f * h24))
  b <- (2 / 24) * sum(yc * sin(2 * pi * f * h24))
  score <- (24 / 4) * (a^2 + b^2)
  row <- data.frame(k = k, f = round(f, 4), score = round(score, 1),
    spec_pgram = round(sp24$spec[k], 1),
    diff = signif(abs(score - sp24$spec[k]), 2))
  res <- rbind(res, row)
}
res
#>   k      f  score spec_pgram    diff
#> 1 1 0.0417 1669.9     1669.9 6.8e-13
#> 2 2 0.0833    4.9        4.9 7.1e-15
#> 3 3 0.1250  625.4      625.4 0.0e+00
```

Every row agrees to within `1e-12` (0.000000000001; the tiny `diff` values are floating-point rounding): `k = 1` gives `1669.9`, `k = 2` gives `4.9`, and `k = 3` gives `625.4`.

Notice that each frequency bin strictly below `0.5` (at `0.5`, sine is always `0`) is built from only **two** fitted numbers (`a` and `b`). Keep that fact in mind: it explains the biggest weakness of the raw periodogram later.

=== step === widget
## Explore the 12 frequency bins of one day

That 24-hour snapshot (`y24`) splits neatly into 12 evenly spaced bins from `cycles_per_day = 1` (`freq = 1 / 24`, period `24` h) up to `12` (`freq = 12 / 24 = 0.5`, period `2` h).

The vertical axis plots **scaled periodogram power** in thousands (`power_k = $spec / 1000`, distinct from electrical kW).

Toggle between `bar` and `line` to see how the exact same numbers read as vertical spikes versus a profile, or press Run this chart:

- **Two tall peaks:** bin `1` (`1.67`, or `1669.9` at `24` h) and bin `3` (`0.625`, or `625.4` at `24 / 3 = 8` h).
- **Ten non-peak bins:** `0.001` to `0.019` (`1.0` to `19.0`, averaging `4.9`).

::widget chart-plotter {"data":[{"x":1,"y":1.67},{"x":2,"y":0.005},{"x":3,"y":0.625},{"x":4,"y":0.002},{"x":5,"y":0.005},{"x":6,"y":0.019},{"x":7,"y":0.002},{"x":8,"y":0.001},{"x":9,"y":0.001},{"x":10,"y":0.003},{"x":11,"y":0.008},{"x":12,"y":0.003}],"geoms":["bar","line"],"x":"cycles_per_day","y":"power_k"}

All lesson modeling code uses pure base R; pressing Run draws this chart with `ggplot2`.

=== step === quiz
## Predict the taller spike

Because the raw periodogram squares the sine and cosine weights (`a^2 + b^2`), power responds to **squared amplitude**. In the noise-free 24-hour series below, bin 1 holds a 24-hour wave of amplitude `10`, and bin 3 holds an 8-hour wave of amplitude `5`.

::predict {"correct":2, "gate":true, "code":"y <- 10 * sin(2 * pi * (1:24) / 24) + 5 * sin(2 * pi * (1:24) / 8)\np <- spec.pgram(y, taper = 0, detrend = FALSE, fast = FALSE, plot = FALSE)\np$spec[1] / p$spec[3]", "ok":"Exactly 4. Doubling the amplitude from 5 to 10 quadruples the periodogram power (10^2 / 5^2 = 100 / 25 = 4).", "no":"Remember the periodogram squares amplitude (a^2 + b^2). Compare 10 squared with 5 squared."}
- 2 (twice as tall, matching 10 / 5)
- 4 (four times as tall, matching 10 squared / 5 squared)
- 1 (equal height, because both are pure waves)
::hint Square the wave weights before dividing: (10 x 10) / (5 x 5).
::hint If amplitude doubles, a^2 + b^2 multiplies by 2 squared.

=== step === concept
## Returning to the noisy 10-day pumping log

Now return to the pumping station's full 10-day log (`kw`, `n = 240` hours, built on the next slide). It combines a `120` kW baseline, an `18` kW daily demand wave (`period = 24` h), the hidden `10` kW backup valve wave (`period = 8` h), and heavy hourly noise (SD `14` kW).

Earlier we turned off tapering, detrending, and speed padding to match our hand formula. Everyday default `spec.pgram(kw, plot = FALSE)` turns all three back on:

| Setting | Hand-check call | Default `spec.pgram(kw, plot = FALSE)` |
|---|---|---|
| Tapering | `taper = 0` (off) | Default edge tapering on |
| Detrending | `detrend = FALSE` (manual centering) | Mean and linear trend removed automatically, so `kw` needs no manual centering |
| Length handling | `fast = FALSE` (exact `n`) | Default speed handling on (since R leaves length `240` unpadded, it still returns all `120` bins, `240 / 2`) |

=== step === concept
## Pulling out the top 5 spikes in R

Now run `spec.pgram(kw, plot = FALSE)` on the 240-hour log and list its 5 tallest peaks. The call `order(p$spec, decreasing = TRUE)[1:5]` returns the element positions of the 5 tallest spikes, not their power values.

Those positions then look up each spike's frequency with `p$freq[top5]` and convert it into hours per cycle with `1 / p$freq[top5]`.

```r
# Find the top 5 frequencies in the 10-day pumping-station log
set.seed(42)
hour <- 1:240
kw <- round(120 + 18 * sin(2 * pi * hour / 24) + 10 * sin(2 * pi * hour / 8) + rnorm(240, 0, 14), 1)
p <- spec.pgram(kw, plot = FALSE)
top5 <- order(p$spec, decreasing = TRUE)[1:5]
data.frame(
  freq = round(p$freq[top5], 4),
  period_hrs = round(1 / p$freq[top5], 2),
  spec = round(p$spec[top5], 1)
)
#>     freq period_hrs    spec
#> 1 0.0417      24.00 19665.0
#> 2 0.1250       8.00  4710.4
#> 3 0.2458       4.07  1131.3
#> 4 0.0542      18.46   899.4
#> 5 0.1167       8.57   835.5
```

Rows 1 and 2 pull out the real cycles cleanly: the `24.00`-hour daily cycle (`19665.0`) and the hidden `8.00`-hour valve cycle (`4710.4`). Row 3 (`4.07` h at `1131.3`) is a **false noise spike**, and rows 4 (`18.46` h) and 5 (`8.57` h) are also stray noise; no real faults exist at those periods.

=== step === quiz
## Quick check: locating the 8-hour bin

In this 10-day log (`n = 240`), each bin `k` sits at frequency `f = k / 240`. Which bin index `k` holds the 8-hour backup valve cycle (`f = 0.1250`)?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. With n = 240, 240 / 8 = 30, so bin k = 30 sits at f = 30 / 240 = 0.1250 (and bin 10 sits at 240 / 24 = 10).", "no":"Set k / 240 = 1 / 8 (or count how many 8-hour cycles fit into 240 hours)."}
- k = 8
- k = 10
- k = 30
- k = 120
::hint Divide total hours by the cycle length: 240 / 8.
::hint Multiply frequency by n: 0.1250 * 240 = 30.

=== step === concept
## Measuring the background noise floor

To see how far that false `1131.3` spike jumps above typical noise, measure the average of all non-peak bins. Since `n = 240` gives `120` bins (`240 / 2`), bin `10` (`240 / 24 = 10`) holds the 24-hour peak and bin `30` (`240 / 8 = 30`) holds the 8-hour peak.

Dropping those two peaks with `-c(10, 30)` lets us average the remaining `118` non-peak noise bins.

```r
# Average the 118 non-peak noise bins in the 10-day log
set.seed(42)
hour <- 1:240
kw <- round(120 + 18 * sin(2 * pi * hour / 24) + 10 * sin(2 * pi * hour / 8) + rnorm(240, 0, 14), 1)
p <- spec.pgram(kw, plot = FALSE)
round(mean(p$spec[-c(10, 30)]), 1)
#> [1] 201.9
```

The typical background noise bin averages `201.9`, far below the `1131.3` false spike (more than 5 times higher), yet right near the planted noise variance `14^2 = 196`.

=== step === concept
## Why longer logs lift real peaks while average noise tracks SD^2

Both series share the exact same `18` kW and `10` kW waves, while length `n` grew **10x** (`24` to `240` hours) and noise `SD` rose from `2.5` to `14` kW:

| Metric | 24-hour snapshot (`SD = 2.5`) | 240-hour log (`SD = 14`) |
|---|---|---|
| Daily peak (`24` h) | `1669.9` | `19665.0` |
| Valve peak (`8` h) | `625.4` | `4710.4` |
| Average noise bin (10 vs 118 non-peak bins) | `4.9` (mean of 10 non-peak bins, `1.0` to `19.0`) | `201.9` |
| True noise variance (`SD^2`) | `6.25` | `196.0` |
| Average noise / SD^2 | `0.8x` | `1.0x` |

Notice how each piece responds:

- **Real peaks grow ~8x to 12x taller** (`11.8x` and `7.5x` once noise and default tapering mix in) because `a^2 + b^2` stays fixed while `(n / 4) * (a^2 + b^2)` scales with `n`.
- **Average noise tracks variance (SD^2), not length (n):** the 10-bin average (`4.9`, coincidentally matching `k = 2`) and `201.9` both stay near `1x` noise variance (`6.25` vs `196.0`).
- **Individual noise bins still spike** far above that `1x` average, like the stray `1131.3` spike at `4.07` hours.

=== step === concept
## Seeing the two domains side by side

With those peak heights in mind, view the 240-hour time series and its raw periodogram together. Compare the first 48 hours of raw power load with the full 120-bin raw periodogram (half of 240) computed across all 240 hours.

<img src="www/lesson-diagrams/The-Frequency-Domain-and-the-Periodogram/time-vs-periodogram.svg" alt="Top panel plots the jagged first 48 hours of pumping-station load between 66 and 168 kW; bottom panel shows the 120-bin raw periodogram with tall spikes at 24 h (f=0.0417, 19,665) and 8 h (f=0.1250, 4,710), plus a stray noise spike at f=0.2458 (1,131)" class="lesson-diagram">

In the time domain (top), you can loosely sense the slow daily swell, but the 8-hour fault vanishes under hourly static.

In the frequency domain (bottom), both real rhythms jump straight out at `f = 0.0417` (`24` h) and `f = 0.1250` (`8` h). Notice one warning sign, though: the baseline is jagged, with a stray noise spike reaching `1131.3` at `f = 0.2458` (`4.07` hours) even though no 4-hour fault exists.

=== step === quiz
## Check the workflow order

Put these four actions in order to uncover a hidden cycle from an hourly log.

::reorder {"gate":true, "prompt":"Arrange the actions from first to last.", "ok":"Clean sequence. Know your sampling interval, compute the raw periodogram, spot the tallest spikes above background noise, then flip peak frequencies into periods with 1 / f.", "no":"Start with the raw log and sampling interval, score all frequencies before picking peaks, and convert frequency to period last."}
- Check the hourly time series and confirm the time step is 1 hour.
- Run spec.pgram(..., plot = FALSE) to score every frequency up to 0.5.
- Locate the tallest spikes that rise clearly above the noisy background.
- Compute 1 / f to convert each peak frequency into hours per cycle.
::hint You cannot convert peak frequencies to periods until you have run spec.pgram() and picked the peaks.
::hint First confirm what one time step represents so 1 / f has clear units.

=== step === tryit
## Your turn: verify Station B's hidden cycles

Station B logged 120 hours of electricity load (`load_b`) combining two hidden cycles with noise. Fill in the two `____` blanks to run `spec.pgram()` with `plot = FALSE` and turn the top two peak frequencies into periods (in hours) using `$freq`.

```r
# Verify Station B's two dominant periods (in hours)
set.seed(31)
hr_b <- 1:120
load_b <- round(80 + 14 * sin(2 * pi * hr_b / 12) + 9 * sin(2 * pi * hr_b / 4) + rnorm(120, 0, 7), 1)
spec_b <- ____(load_b, plot = FALSE)
top2 <- order(spec_b$spec, decreasing = TRUE)[1:2]
round(1 / spec_b$____[top2], 1)
```

::check {"regex":"^(?=[\\s\\S]*(?:spec\\.pgram|spectrum))(?=[\\s\\S]*spec_b\\$spec)(?=[\\s\\S]*spec_b\\$freq)(?![\\s\\S]*\\bfft[ \\t]*[(])(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spec_b[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spec_b[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*top2[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*top2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*top2[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bspec_b\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spec_b[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spec_b[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?(?:spec\\.pgram|spectrum)[ \\t]*[(](?![^()\\n#]*\\b(?:spans|kernel|method)[ \\t]*=)(?![^()\\n#]*\\bplot[ \\t]*=[^()\\n#]*\\bplot[ \\t]*=)(?![^()\\n#]*\\bx[ \\t]*=[^()\\n#]*\\bx[ \\t]*=)(?![^()\\n#]*\\bhr_b\\b)(?![^()\\n#]*,[ \\t]*(?:c[ \\t]*[(]|\\d))[ \\t]*(?:x[ \\t]*=[ \\t]*load_b\\b[ \\t]*,[^()\\n#]*\\bplot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[^()\\n#]*|plot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[ \\t]*,(?:[^()\\n#]*\\bx[ \\t]*=[ \\t]*load_b\\b[^()\\n#]*|(?![^()\\n#]*\\bx[ \\t]*=)[ \\t]*load_b\\b(?:[ \\t]*,[^()\\n#]*)?)|(?![^()\\n#]*\\bx[ \\t]*=)load_b\\b[ \\t]*,[^()\\n#]*\\bplot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[^()\\n#]*)[)]|[(][ \\t]*(?:(?:stats::)?(?:spec\\.pgram|spectrum)[ \\t]*[(](?![^()\\n#]*\\b(?:spans|kernel|method)[ \\t]*=)(?![^()\\n#]*\\bplot[ \\t]*=[^()\\n#]*\\bplot[ \\t]*=)(?![^()\\n#]*\\bx[ \\t]*=[^()\\n#]*\\bx[ \\t]*=)(?![^()\\n#]*\\bhr_b\\b)(?![^()\\n#]*,[ \\t]*(?:c[ \\t]*[(]|\\d))[ \\t]*(?:x[ \\t]*=[ \\t]*load_b\\b[ \\t]*,[^()\\n#]*\\bplot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[^()\\n#]*|plot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[ \\t]*,(?:[^()\\n#]*\\bx[ \\t]*=[ \\t]*load_b\\b[^()\\n#]*|(?![^()\\n#]*\\bx[ \\t]*=)[ \\t]*load_b\\b(?:[ \\t]*,[^()\\n#]*)?)|(?![^()\\n#]*\\bx[ \\t]*=)load_b\\b[ \\t]*,[^()\\n#]*\\bplot[ \\t]*=[ \\t]*(?:FALSE|F)\\b[^()\\n#]*)[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*top2[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?order[ \\t]*[(][ \\t]*(?:spec_b\\$spec[ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)\\b|decreasing[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*spec_b\\$spec)[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*\\x5D|[(][ \\t]*(?:(?:base::)?order[ \\t]*[(][ \\t]*(?:spec_b\\$spec[ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)\\b|decreasing[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*spec_b\\$spec)[ \\t]*[)][ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*2|c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?(?:print|cat)[ \\t]*[(][ \\t]*(?:(?:(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)|[(][ \\t]*(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)[ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)|[(][ \\t]*(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)|[(][ \\t]*(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)[ \\t]*[)])|(?:base::)?round[ \\t]*[(][ \\t]*(?:(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)|[(][ \\t]*(?:1[ \\t]*/[ \\t]*spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D|spec_b\\$freq[ \\t]*\\x5B[ \\t]*top2[ \\t]*\\x5D[ \\t]*\\^[ \\t]*-1)[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?\\d+)?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on. spec.pgram(load_b, plot = FALSE) puts the two peaks at 0.0833 and 0.25, and 1 / spec_b$freq[top2] prints 12 and 4 hours.", "no":"Use spec.pgram(load_b, plot = FALSE) on the first blank and freq (the frequency component of spec_b) on the second blank."}
::hint The base R function that computes a raw periodogram is spec.pgram().
::hint The list returned by spec.pgram() stores frequencies in $freq and power values in $spec.
::solution
```r
# Verify Station B's two dominant periods (in hours)
set.seed(31)
hr_b <- 1:120
load_b <- round(80 + 14 * sin(2 * pi * hr_b / 12) + 9 * sin(2 * pi * hr_b / 4) + rnorm(120, 0, 7), 1)
spec_b <- spec.pgram(load_b, plot = FALSE)
top2 <- order(spec_b$spec, decreasing = TRUE)[1:2]
round(1 / spec_b$freq[top2], 1)
```

=== step === concept
## Why collecting more data does not quiet the noise

Remember the stray noise spike at `1131.3` on the 10-day chart. You might expect recording 1,600 hours instead of 100 to flatten those jagged spikes, just as a bigger sample narrows uncertainty around a sample mean.

Test that hunch on **white noise** (SD `10`, variance `100`, zero real cycles) at `n = 100`, `400`, and `1600`, passing `taper = 0` and `detrend = FALSE` so every bin stays untapered.

Here `sp$df` reports **degrees of freedom** (how many independent pieces of information estimate each bin; the next slide explains why it stays stuck at `2`).

```r
# Compare raw periodogram spread on pure white noise (true variance = 100)
res <- data.frame()
for (n in c(100, 400, 1600)) {
  set.seed(23)
  wn <- rnorm(n, 0, 10)
  sp <- spec.pgram(wn, taper = 0, detrend = FALSE, plot = FALSE)
  res <- rbind(res, data.frame(
    n = n,
    bins = length(sp$spec),
    df = round(sp$df, 3),
    mean = round(mean(sp$spec), 1),
    sd = round(sd(sp$spec), 1),
    max = round(max(sp$spec), 1)
  ))
}
res
#>      n bins df  mean    sd   max
#> 1  100   50  2  88.7  82.6 396.0
#> 2  400  200  2  95.6  89.4 486.0
#> 3 1600  800  2 102.0 100.3 610.1
```

Look closely at the three rows:

- The **mean** hovers near `100`, while the **SD** stays right around `100` (never shrinking even with 16 times more data).
- The **max** false spike climbs (`396.0` to `486.0` to `610.1`) because checking 800 random bins gives chance more tries to throw an extreme spike, and `df` stays stuck at `2`.

=== step === concept
## Two degrees of freedom per bin, forever

Why did 16 times more data leave every bin below `0.5` stuck at `2` degrees of freedom? Look at how total bins split as series length `n` grows:

| Series length (`n`) | Total bins (`n / 2`) | Bins below `0.5` (`n / 2 - 1`, `2` df) | Nyquist bin at `0.5` (`1` df) | Fitted weights / df per bin (`< 0.5`) |
|---|---|---|---|---|
| 100 | 50 | 49 | +1 | 2 |
| 400 | 200 | 199 | +1 | 2 |
| 1600 | 800 | 799 | +1 | 2 |

Each bin scans all `n` hours, yet the data hold only `n` independent observations in total, so dividing them across `n / 2` bins leaves only `2` degrees of freedom (`a` and `b`) per bin below `0.5`.

At the lone Nyquist bin at `0.5`, sine is always `0`, so only 1 cosine weight remains. Frequency `0` (the overall mean, omitted by `spec.pgram()` because `$freq` starts at `1 / n`) adds 1 more, giving `49 * 2 + 1 + 1 = 100` for `n = 100`.

Quadrupling `n` does not pour four times more information into each existing bin. Instead, it creates about four times as many narrower bins (`49` to `199` below `0.5`), leaving every bin strictly below `0.5` locked at **2 degrees of freedom** forever.

=== step === concept
## Watching one frequency bin across 500 runs

Verify that directly by running 500 fresh white-noise logs and tracking one fixed frequency (`f = 0.25`) across `n = 40`, `160`, and `640`.

In the loop below, `replicate(500, ...)` draws `rnorm(n, 0, 10)` (`SD = 10`, so true variance = `100`) 500 times and collects all 500 scores. Then `which.min(abs(sp$freq - 0.25))` grabs the bin closest to `0.25` (exact `0.2500` for these lengths). Passing `taper = 0` and `detrend = FALSE` again keeps `df = 2`.

```r
# Repeat pure white noise 500 times and inspect one bin (f = 0.25)
res <- data.frame()
for (n in c(40, 160, 640)) {
  set.seed(5)
  vals <- replicate(500, {
    x <- rnorm(n, 0, 10)
    sp <- spec.pgram(x, taper = 0, detrend = FALSE, plot = FALSE)
    sp$spec[which.min(abs(sp$freq - 0.25))]
  })
  res <- rbind(res, data.frame(n = n, mean = round(mean(vals), 1), sd = round(sd(vals), 1)))
}
res
#>     n  mean    sd
#> 1  40  98.9  95.3
#> 2 160 106.9 103.8
#> 3 640 102.0  95.2
```

At `n = 40`, the mean is `98.9` with SD `95.3`. At `n = 160`, the mean is `106.9` with SD `103.8`. Even at `n = 640` (16 times longer), the mean is `102.0` and the SD is still `95.2`, hovering right around the true variance (`100`).

Because its spread refuses to shrink as `n` grows, statisticians call the raw periodogram **inconsistent** for estimating the underlying spectrum (true power curve). To quiet those spikes, you cannot just gather more hours; you have to average nearby frequency bins together, which is spectral smoothing.

=== step === quiz
## Quick check: why longer data stays jagged

Fill in the blanks to lock in why raw periodogram noise refuses to shrink.

::fill-blank {"gate":true, "prompt":"When a time series quadruples in length, the raw periodogram creates four times as many ___ bins. Each bin below 0.5 still holds only ___ degrees of freedom, so the spread of noise spikes does ___ shrink.", "blanks":["frequency","2","not"], "bank":["frequency","2","not","8","always","hourly"], "ok":"Exactly right. More observations add finer frequency bins, leaving only 2 degrees of freedom per bin, so noise variance stays flat.", "no":"Think about the table: bins multiply by 4 as n multiplies by 4, so each bin still fits just a cosine weight and a sine weight."}
::hint Count how many weights (cosine + sine) each bin strictly below 0.5 estimates.
::hint In the white-noise simulation, SD stayed right near 100 from n = 40 up to n = 640.

=== step === quiz
## Quick check: reading a periodogram safely

Select every true statement about raw periodograms.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three true statements nail the essentials: 1 / f converts peaks to periods, a 24-hour cycle sits at 1 / 24, and each untapered bin below 0.5 stays locked at 2 degrees of freedom.", "no":"Re-check the white-noise simulation: even at 16 times more hours, the SD stayed right around 100 rather than shrinking."}
- Converting a peak frequency f with 1 / f gives the cycle period in time steps.
- Collecting 16 times more hours makes a white-noise periodogram 4 times smoother.
- A 24-hour cycle in hourly data appears at frequency 1/24 (about 0.042 cycles per hour).
- Every untapered frequency bin strictly below 0.5 cycles per step keeps only 2 degrees of freedom.
::hint Check whether the SD of pure white noise dropped from n = 100 to n = 1600.
::hint Three of these four statements are true.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: spec.pgram](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/spec.pgram.html): official reference for base R periodogram computation, output fields, and scaling conventions.
- [Penn State STAT 510, Lesson 6.1: The Periodogram](https://online.stat.psu.edu/stat510/lesson/6/6.1): concise introduction to frequency, period, amplitude, and spotting dominant cycles.
- [Shumway and Stoffer: Time Series Analysis and Its Applications (4th ed. resources)](https://www.stat.pitt.edu/stoffer/tsa4/): standard textbook treatment of spectral analysis, periodograms, and frequency-domain intuition.
- [NIST/SEMATECH e-Handbook of Statistical Methods: 1.3.3.27 Spectral Plot](https://www.itl.nist.gov/div898/handbook/eda/section3/eda33r.htm): visual guide to reading spectral peaks across random and sinusoidal series.

=== step === complete
## You can read the frequency domain

You turned a noisy hourly power log into a map of repeating cycles by measuring power across candidate frequencies and translating between period and frequency (`f = 1 / period`, `period = 1 / f`). Using base R `spec.pgram(..., plot = FALSE)`, you uncovered hidden spikes like the pumping station's 8-hour valve fault and Station B's 12-hour and 4-hour cycles.

You also saw why gathering longer logs never quiets raw periodogram jitter: new observations carve out narrower frequency bins rather than adding precision to existing ones, leaving every untapered bin below `0.5` with only 2 degrees of freedom.

Next lesson, [Estimating the Spectral Density](Estimating-the-Spectral-Density.html) shows how smoothing averages nearby bins together so those fake noise spikes finally calm down.
