---
title: "Time Series Decomposition Lesson 1: Moving averages and classical decomposition"
description: "Compute odd and even centered moving averages and split seasonal time series into trend, seasonal, and remainder components with base R decompose()."
catalog_blurb: "Isolate trend-cycle and split seasonal series into clear components"
post_type: LESSON
webr: true
mathjax: false
curriculum_id: "5.20.1"
course_id: "ts-decomposition"
course_title: "Time Series Decomposition"
course_lesson: "1"
course_total: "6"
course_landing: "Time-Series-Decomposition-Course.html"
course_prev: ""
course_next: "STL-Decomposition-in-Practice.html"
lesson_access: "free"
target_minutes: "11"
---

=== step === cover
## Moving averages and classical decomposition

<img src="www/lesson-scenes/Moving-Averages-and-Classical-Decomposition.webp" alt="A coastal passenger ferry gliding along a calm, steady upward-sloping track through repeating emerald and amber waves that grow taller from left to right" class="lesson-scene-img">

Every autumn at Bayview Ferry, the board panics when ridership drops. In 2025, summer bookings hit 57,000 riders, then fell to 34,000 in the fall.

Comparing one quarter to the quarter right before it hides real growth behind the weather. Back in 2022, winter carried 12,000 riders and summer carried 30,000, a gap of 18,000. Three years later in 2025, winter carried 23,000 and summer carried 57,000, widening that summer-minus-winter gap to 34,000 riders.

How can we strip away those widening seasonal swings to see whether Bayview Ferry is truly growing?

=== step === widget
## Seeing the ferry ridership series

Before writing any smoothing formula, look at all 16 quarters of Bayview Ferry ridership in thousands, numbered 1 (2022 Q1) through 16 (2025 Q4). Toggle between **bar** and **line** to inspect both the individual quarter totals and the repeating wave linking them.

Notice two patterns at once: every fourth bar starting at quarter 3 (3, 7, 11, and 15) climbs to a high summer peak, and each summer peak rises higher above the surrounding winter lows. The chart preview below uses ggplot2 for display; every analysis block that follows runs in pure base R.

::widget chart-plotter {"data":[{"x":1,"y":12},{"x":2,"y":20},{"x":3,"y":30},{"x":4,"y":19},{"x":5,"y":16},{"x":6,"y":27},{"x":7,"y":39},{"x":8,"y":24},{"x":9,"y":20},{"x":10,"y":33},{"x":11,"y":48},{"x":12,"y":29},{"x":13,"y":23},{"x":14,"y":39},{"x":15,"y":57},{"x":16,"y":34}],"geoms":["bar","line"],"x":"quarter","y":"riders"}

=== step === concept
## Smoothing noise with an odd moving average

Start smaller than a four-year chart. Imagine five consecutive summer Tuesdays on Bayview Ferry's 7 AM crossing: `18, 24, 15, 21, 27` riders. Daily weather creates jagged bounce, with no calendar cycle to worry about.

To calm that bounce, average each day with one neighbor on its left and one on its right. Because the window of `k = 3` points is odd, each average sits dead center on its middle day, giving an odd **centered moving average** (`k`-MA):

| Day | Window | Centered 3-MA |
|---|---|---|
| Day 2 | `(18 + 24 + 15) / 3` | `19` |
| Day 3 | `(24 + 15 + 21) / 3` | `20` |
| Day 4 | `(15 + 21 + 27) / 3` | `21` |

Days 1 and 5 lack a neighbor on one side, so they turn into `NA` (one missing value, `(k - 1) / 2`, at each end).

=== step === concept
## Computing a centered 3-MA in base R

Run `stats::filter()` below with `sides = 2` (centered) to compute that same 3-MA in base R:

- `stats::` ensures R calls `stats::filter` even if another package also defines `filter()`.
- `rep(1/3, 3)` builds three equal weights of `1/3`.
- `as.numeric()` converts the output back to a plain vector for `data.frame()`, because `stats::filter()` returns a time-series object.

```r
# Compute a centered (sides = 2) 3-point moving average
am_riders <- c(18, 24, 15, 21, 27)
ma3_centered <- stats::filter(am_riders, rep(1/3, 3), sides = 2)
data.frame(
  day = 1:5,
  riders = am_riders,
  centered = as.numeric(ma3_centered)
)
#>   day riders centered
#> 1   1     18       NA
#> 2   2     24       19
#> 3   3     15       20
#> 4   4     21       21
#> 5   5     27       NA
```

Notice how `19, 20, 21` smooths the bouncy `18, 24, 15, 21, 27` counts into a steady upward line across the three middle days.

=== step === quiz
## Check: Centered versus trailing average

In the block you just ran, `sides = 2` puts `19` on day 2 and leaves `NA` on days 1 and 5. Predict what happens when you switch to `sides = 1` (a trailing window that looks only backward instead of both directions) on `c(18, 24, 15, 21, 27)`.

::predict {"correct":2, "gate":true, "code":"stats::filter(c(18, 24, 15, 21, 27), rep(1/3, 3), sides = 1)", "ok":"Right. A trailing 3-point average uses the current day and two earlier days, so days 1 and 2 are NA and the whole curve shifts one day right.", "no":"Remember how many past points exist on day 2 when the window only looks backward: day 1 and day 2 give only two values, not three."}
- NA, 19, 20, 21, NA
- NA, NA, 19, 20, 21
- 19, 20, 21, NA, NA
::hint Count backward from day 2: there is only one earlier observation, so day 2 cannot fill a 3-point trailing window.
::hint Day 3 averages days 1, 2, and 3, so the first non-missing value (`19`) lands on day 3.

=== step === concept
## Why even seasonal periods sit between quarters

Return to Bayview Ferry's 16 quarters (2022 Q1 through 2025 Q4). Averaging 4 consecutive quarters cancels one full cycle because every 4-quarter window holds one Q1, one Q2, one Q3, and one Q4. The trouble is that 4 is even, so there is no single middle quarter.

The first five quarters (in thousands) are 2022 Q1 = 12, Q2 = 20, Q3 = 30, Q4 = 19, and 2023 Q1 = 16:

- **Window 1** (`2022 Q1` through `2022 Q4`): `12 + 20 + 30 + 19 = 81`, so `81 / 4 = 20.25` sits at **2022 Q2.5** (halfway between Q2 and Q3).
- **Window 2** (`2022 Q2` through `2023 Q1`): `20 + 30 + 19 + 16 = 85`, so `85 / 4 = 21.25` sits at **2022 Q3.5** (halfway between Q3 and Q4).

A second averaging pass pulls those two shifted values straight onto **2022 Q3**: `(20.25 + 21.25) / 2 = 20.75`.

=== step === concept
## The 2 x 4-MA weights

That second pass (a 2-period moving average of the 4-quarter averages) is written **2 x 4-MA**, and it spans 5 consecutive quarters, not 8.

Writing 2022 Q1 through 2023 Q1 as `Q1` to `Q5` (so `Q5` is 2023 Q1), the first 4-quarter average covers `Q1` to `Q4` and the second covers `Q2` to `Q5`. Averaging those two 4-MAs expands to:

`((Q1 + Q2 + Q3 + Q4) / 4 + (Q2 + Q3 + Q4 + Q5) / 4) / 2 = (1/8)Q1 + (2/8)Q2 + (2/8)Q3 + (2/8)Q4 + (1/8)Q5`

<img src="www/lesson-diagrams/Moving-Averages-and-Classical-Decomposition/ma-centering-weights.svg" alt="Diagram showing two uncentered 4-quarter moving averages at 22 Q2.5 and 22 Q3.5 combining into a centered 2 x 4 moving average at 22 Q3 with weights 1/8, 1/4, 1/4, 1/4, 1/8" class="lesson-diagram">

Quarters `Q2`, `Q3`, and `Q4` appear in both 4-MAs (`2/8 = 1/4`), while the two outer quarters (`Q1` and `Q5`) appear once (`1/8`, half of a normal quarter's weight). As an R weight vector, that is `c(1, 2, 2, 2, 1) / 8`.

=== step === concept
## Computing the 2 x 4-MA in base R

Wrapping Bayview Ferry's 16 counts inside `ts(..., start = c(2022, 1), frequency = 4)` tells R that the series starts in 2022 Q1 and repeats with a seasonal period (m = 4 quarters per year). Passing `c(1, 2, 2, 2, 1) / 8` to `stats::filter()` computes the **2 x 4-MA** in one pass.

Note that for an even-length filter like `ma4`, R places each average in the earlier of the two middle rows: row 2 (`2022 Q2`), half a quarter early. Watch what happens across the first six quarters when comparing `ma4` against centered `ma24`.

```r
# Compare an uncentered 4-MA against a centered 2 x 4-MA on Bayview Ferry
riders <- ts(
  c(12, 20, 30, 19,
    16, 27, 39, 24,
    20, 33, 48, 29,
    23, 39, 57, 34),
  start = c(2022, 1),
  frequency = 4
)
ma4 <- stats::filter(riders, rep(1/4, 4), sides = 2)
ma24 <- stats::filter(riders, c(1, 2, 2, 2, 1) / 8, sides = 2)
data.frame(
  quarter = c("2022 Q1", "2022 Q2", "2022 Q3", "2022 Q4", "2023 Q1", "2023 Q2"),
  riders = as.numeric(riders)[1:6],
  ma4 = as.numeric(ma4)[1:6],
  ma24 = as.numeric(ma24)[1:6]
)
#>   quarter riders   ma4   ma24
#> 1 2022 Q1     12    NA     NA
#> 2 2022 Q2     20 20.25     NA
#> 3 2022 Q3     30 21.25 20.750
#> 4 2022 Q4     19 23.00 22.125
#> 5 2023 Q1     16 25.25 24.125
#> 6 2023 Q2     27 26.50 25.875
```

Unlike printed `ma4` (which parks `20.25` on `2022 Q2`, half a quarter early), `ma24` centers on `2022 Q3` and rises smoothly from `20.750` to `25.875` in `2023 Q2` (thousand riders). Because its 5-quarter window reaches two quarters left and two right, `ma24` leaves `2` `NA` values at the start and `2` at the end of the 16-quarter series.

=== step === quiz
## Check: Centering the quarterly trend

Look at a later unprinted midpoint from Bayview Ferry: `2023 Q2` to `2024 Q1` averages `27.50` (`(27 + 39 + 24 + 20) / 4`), and `2023 Q3` to `2024 Q2` averages `29.00` (`(39 + 24 + 20 + 33) / 4`).

Slide to the centered `2 x 4-MA` trend value at `2023 Q4`.

::slider-guess {"gate":true, "min":26, "max":31, "step":0.25, "start":30, "answer":28.25, "tol":0.25, "label":"Centered 2 x 4-MA trend at 2023 Q4 (thousand riders)", "unit":"k", "ok":"Spot on. Midpoint of 27.50 and 29.00 is 28.25, which sits directly on 2023 Q4 with zero half-quarter shift.", "no":"Take the exact midpoint between 27.50 and 29.00."}
::hint Add 27.50 and 29.00, then divide by 2.
::hint The midpoint sits exactly 0.75 above 27.50 and 0.75 below 29.00.

=== step === tryit
## Practice: Build a centered 2 x 4 moving average

Compute Bayview Ferry's centered `2 x 4-MA` trend using `stats::filter()`. Replace the two `____` blanks with the 5-quarter symmetric weight vector (summing to 1) and the `sides` argument that centers the window on each quarter.

```r
# Compute a centered 2 x 4 moving average on Bayview Ferry riders
riders <- ts(
  c(12, 20, 30, 19,
    16, 27, 39, 24,
    20, 33, 48, 29,
    23, 39, 57, 34),
  start = c(2022, 1),
  frequency = 4
)
weights <- ____
trend_ma <- stats::filter(riders, weights, sides = ____)
round(trend_ma, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*weights[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*weights[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_ma[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*trend_ma[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_ma[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bweights\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*weights[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*weights[ \\t]*(?:<-|=)[ \\t]*(?:(?:c[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*(?:2L?[ \\t]*,[ \\t]*2L?[ \\t]*,[ \\t]*2L?|rep[ \\t]*[(][ \\t]*2L?[ \\t]*,[ \\t]*3L?[ \\t]*[)])[ \\t]*,[ \\t]*1L?[ \\t]*[)][ \\t]*/[ \\t]*8L?|c[ \\t]*[(][ \\t]*(?:1[ \\t]*/[ \\t]*2|0?\\.50?)[ \\t]*,[ \\t]*(?:1L?[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?|rep[ \\t]*[(][ \\t]*1L?[ \\t]*,[ \\t]*3L?[ \\t]*[)])[ \\t]*,[ \\t]*(?:1[ \\t]*/[ \\t]*2|0?\\.50?)[ \\t]*[)][ \\t]*/[ \\t]*4L?|c[ \\t]*[(][ \\t]*(?:1[ \\t]*/[ \\t]*8|0?\\.125)[ \\t]*,[ \\t]*(?:(?:1[ \\t]*/[ \\t]*4|2[ \\t]*/[ \\t]*8|0?\\.250?)[ \\t]*,[ \\t]*(?:1[ \\t]*/[ \\t]*4|2[ \\t]*/[ \\t]*8|0?\\.250?)[ \\t]*,[ \\t]*(?:1[ \\t]*/[ \\t]*4|2[ \\t]*/[ \\t]*8|0?\\.250?)|rep[ \\t]*[(][ \\t]*(?:1[ \\t]*/[ \\t]*4|2[ \\t]*/[ \\t]*8|0?\\.250?)[ \\t]*,[ \\t]*3L?[ \\t]*[)])[ \\t]*,[ \\t]*(?:1[ \\t]*/[ \\t]*8|0?\\.125)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*trend_ma[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?filter[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?riders[ \\t]*,[ \\t]*(?:filter[ \\t]*=[ \\t]*)?weights[ \\t]*,[ \\t]*(?:sides[ \\t]*=[ \\t]*)?2L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Cleanly centered! Notice 2022 Q1-Q2 and 2025 Q3-Q4 are NA while every inner quarter rises smoothly from 20.750 to 37.625.", "no":"Use 5 weights with half weight on both edges (1/8, 1/4, 1/4, 1/4, 1/8 or c(1, 2, 2, 2, 1) / 8) and sides = 2 to center the filter."}
::hint The outer quarters get weight `1/8` each and the three middle quarters get `1/4` (or `2/8`) each.
::hint `sides = 2` tells `stats::filter()` to look equally backward and forward around each quarter.
::solution
```r
# Compute a centered 2 x 4 moving average on Bayview Ferry riders
riders <- ts(
  c(12, 20, 30, 19,
    16, 27, 39, 24,
    20, 33, 48, 29,
    23, 39, 57, 34),
  start = c(2022, 1),
  frequency = 4
)
weights <- c(1, 2, 2, 2, 1) / 8
trend_ma <- stats::filter(riders, weights, sides = 2)
round(trend_ma, 3)
#>        Qtr1   Qtr2   Qtr3   Qtr4
#> 2022     NA     NA 20.750 22.125
#> 2023 24.125 25.875 27.000 28.250
#> 2024 30.125 31.875 32.875 34.000
#> 2025 35.875 37.625     NA     NA
```

=== step === concept
## Scaling up to monthly data (2 x 12-MA)

The exact same `2 x m`-MA naming rule works for any even seasonal period `m`. For monthly data (`m = 12`), a centered **2 x 12-MA** spans 13 consecutive months, not 24.

It assigns half of a normal month's weight (`1/24` instead of `1/12`) to the two outer months (six months earlier and six months later) and full weight (`2/24 = 1/12`) to the 11 inner months between them.

Because the window reaches `m / 2` periods on either side, an even `2 x m`-MA always leaves **m / 2 missing values** (`NA`) at each end:

- **Quarterly (m = 4):** `2` `NA` values at the start and `2` at the end (`4` total).
- **Monthly (m = 12):** `6` `NA` values at the start and `6` at the end (`12` total).

=== step === concept
## Verifying the 2 x 12-MA on AirPassengers

Check that rule on R's built-in `AirPassengers` dataset (monthly international airline travelers, in thousands, 1949 to 1960). Three helpers keep the output compact:

- `head()` grabs the first 12 months, and `tail()` grabs the last 12 months.
- `sum(is.na(...))` counts missing values because R treats `TRUE` as `1` and `FALSE` as `0`.
- `window()` slices out the 12 months of 1949 so you can inspect the first smoothed values.

```r
# Build a centered 2 x 12 moving average on monthly AirPassengers
w12 <- c(1, rep(2, 11), 1) / 24
ap_ma <- stats::filter(AirPassengers, w12, sides = 2)
cat("weight sum:", sum(w12), "\n")
cat("NA count at start:", sum(is.na(head(ap_ma, 12))), "\n")
cat("NA count at end:  ", sum(is.na(tail(ap_ma, 12))), "\n")
round(window(ap_ma, start = c(1949, 1), end = c(1949, 12)), 2)
#> weight sum: 1
#> NA count at start: 6
#> NA count at end:   6
#>         Jan    Feb    Mar    Apr    May    Jun    Jul    Aug    Sep    Oct
#> 1949     NA     NA     NA     NA     NA     NA 126.79 127.25 127.96 128.58
#>         Nov    Dec
#> 1949 129.00 129.75
```

After six missing months, the smoothed trend climbs from `126.79` thousand passengers per month in July 1949 to `129.75` thousand in December 1949, revealing steady growth of nearly `3` thousand monthly passengers without seasonal peaks getting in the way.

=== step === quiz
## Check: Moving average weights and endpoints

Confirm the two rules that generalize every even-period centered moving average.

::fill-blank {"gate":true, "prompt":"A centered 2 x 12 moving average uses ___ weight on the two outer months and leaves ___ missing values at each end of the series.", "blanks":["half","6"], "bank":["half","full","6","12","2"], "ok":"Exactly right. Putting weight 1/24 on both edge months keeps the filter centered, and reaching 6 months in each direction creates 6 NA values at the start and 6 at the end (12 total).", "no":"Check the ratio between 1/24 on the edges and 2/24 inside, and recall that m / 2 gives the missing count per end."}
::hint Compare the outer weight (`1/24`) to the interior weight (`1/12 = 2/24`).
::hint The prompt asks how many missing values sit at each end, not the combined total across both ends.

=== step === concept
## Three pieces inside a seasonal series

Once a centered moving average strips out the seasonal bounce, Bayview Ferry's observed series (`Y`) separates into three parts. The smooth path underneath is the **trend-cycle** (`T`): the long-run direction plus any multi-year swings, like steady demand growth from 2022 to 2025.

Riding on top of that path is the **seasonal** piece (`S`): the repeating calendar wave that peaks every Q3 and dips every Q1. Whatever short-lived bump or dip remains after removing `T` and `S`, such as bad weather or a one-off festival, becomes the **remainder** (`R`).

**Classical decomposition** expresses every observed quarter (`Y`) from `T`, `S`, and `R`. Next, compare two real Bayview series to see how those three pieces combine.

=== step === concept
## Comparing constant gaps against constant ratios

Compare `mail` (sacks carried under a fixed postal contract starting in 2023 Q1) against `riders` (passenger bookings in thousands starting in 2022 Q1). Print both the summer-minus-winter gap and the summer-to-winter ratio for every year:

```r
# Compare summer-minus-winter gaps and ratios for mail vs riders
mail_vals <- c(15, 23, 31, 23, 23, 31, 39, 31, 31, 39, 47, 39)
mail <- ts(mail_vals, start = c(2023, 1), frequency = 4)
riders_vals <- c(12, 20, 30, 19, 16, 27, 39, 24, 20, 33, 48, 29, 23, 39, 57, 34)
riders <- ts(riders_vals, start = c(2022, 1), frequency = 4)
# Q3 minus Q1 positions: 3,7,11 vs 1,5,9 (mail); 3,7,11,15 vs 1,5,9,13 (riders)
cat("mail Q3 - Q1 gaps:  ", mail[c(3, 7, 11)] - mail[c(1, 5, 9)], "\n")
cat("mail Q3 / Q1 ratios:", round(mail[c(3, 7, 11)] / mail[c(1, 5, 9)], 2), "\n")
cat("riders Q3 - Q1 gaps:  ", riders[c(3, 7, 11, 15)] - riders[c(1, 5, 9, 13)], "\n")
cat("riders Q3 / Q1 ratios:", round(riders[c(3, 7, 11, 15)] / riders[c(1, 5, 9, 13)], 2), "\n")
#> mail Q3 - Q1 gaps:   16 16 16
#> mail Q3 / Q1 ratios: 2.07 1.7 1.52
#> riders Q3 - Q1 gaps:   18 23 28 34
#> riders Q3 / Q1 ratios: 2.5 2.44 2.4 2.48
```

In `mail`, the gap stays pinned at `16` sacks every year, so its `Q3 / Q1` ratio shrinks (`2.07`, `1.7`, `1.52`) as overall volume climbs. That shrinking ratio shows the bump is a fixed sack count rather than a constant percentage of the baseline, so 16 extra sacks matter proportionally less as winter volume climbs.

In `riders`, the gap widens from `18` to `34`, while the `Q3 / Q1` ratio holds steady near `2.45`.

=== step === concept
## Additive versus multiplicative decomposition

Those two gap-and-ratio patterns define the two classical decomposition models:

- **Additive** (`Y = T + S + R`): the seasonal swing stays roughly constant in raw units even as the trend climbs, just like `mail`'s fixed 16-sack summer bump.
- **Multiplicative** (`Y = T x S x R`): the seasonal swing grows proportionally with the trend, just like `riders`' steady `~2.45` summer-to-winter ratio.

Use this decision table to pick the matching model from a plot or summary check:

| Pattern in plot | Formula | When to choose | Bayview clue |
|---|---|---|---|
| Constant seasonal swing | `Y = T + S + R` | **Additive** | `mail` gap stays `16, 16, 16` |
| Swing grows with level | `Y = T x S x R` | **Multiplicative** | `riders` ratio stays `2.5, 2.44, 2.4, 2.48` |

=== step === quiz
## Check: Additive or multiplicative?

A harbor coffee cart sells 40 cups a day in Winter and 60 in Summer during Year 1. By Year 3, Winter rises to 80 cups and Summer rises to 120 cups. Which decomposition fits better?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes. The raw gap doubled from 20 to 40 cups, while Summer stayed 1.5 times Winter in both years, which is the signature of a multiplicative series.", "no":"Compare both the subtraction (Summer minus Winter) and the ratio (Summer divided by Winter) across Year 1 and Year 3."}
- Additive, because Summer beats Winter by a constant amount in both years
- Multiplicative, because the raw gap doubled (20 to 40) while the ratio stayed 1.5
- Neither, because Winter sales doubled over time
::hint Year 1: `60 - 40 = 20` and `60 / 40 = 1.5`.
::hint Year 3: `120 - 80 = 40` and `120 / 80 = 1.5`.

=== step === concept
## How classical decomposition splits T, S, and R

Once you know whether a series is additive or multiplicative, classical decomposition splits it into T, S, and R step by step. Here is how that works on multiplicative Bayview Ferry.

Start with one quarter as an anchor: in `2023 Q3`, ridership reached `39` thousand while the centered `2 x 4-MA` trend sat at `27.000`. Dividing observed by trend gives `39 / 27.000 = 1.444`, roughly `44.4%` above trend for that summer quarter.

Base R's `decompose()` automates that calculation across the whole series in four passes:

- First, smooth the trend `T` with a centered moving average (`2 x m`-MA for even `m`, `m`-MA for odd `m`).
- Next, **detrend** the data: subtract `Y - T` for additive, or divide `Y / T` for multiplicative.
- Then average the detrended values for each season across all available years, and rescale them slightly to sum to `0` (mean `0`) for additive or average to `1` for multiplicative, so they do not shift the overall level.
- Finally, compute the leftover remainder: `Y - T - S` (additive) or `Y / (T x S)` (multiplicative).

=== step === concept
## Reproducing seasonal factors by hand in base R

Run the first three operations directly in base R to inspect Bayview Ferry's seasonal multipliers (you will inspect the fourth, the remainder, inside `decompose()` next). `cycle(riders)` labels each quarter `1` through `4`. `tapply()` averages the detrended values inside each group, and `na.rm = TRUE` skips the missing `NA` quarters at both ends instead of returning `NA`.

```r
# Reproduce Bayview Ferry's multiplicative seasonal indices by hand
riders <- ts(
  c(12, 20, 30, 19,
    16, 27, 39, 24,
    20, 33, 48, 29,
    23, 39, 57, 34),
  start = c(2022, 1),
  frequency = 4
)
ma24 <- stats::filter(riders, c(1, 2, 2, 2, 1) / 8, sides = 2)
detrended <- riders / ma24
raw_seas <- tapply(detrended, cycle(riders), mean, na.rm = TRUE)
norm_seas <- raw_seas / mean(raw_seas)
cat("Raw quarter means:   ", round(raw_seas, 4), "\n")
cat("Mean before scaling: ", round(mean(raw_seas), 4), "\n")
cat("Scaled seasonal:     ", round(norm_seas, 3), "\n")
#> Raw quarter means:    0.6561 1.0384 1.4501 0.8538
#> Mean before scaling:  0.9996
#> Scaled seasonal:      0.656 1.039 1.451 0.854
```

Read those scaled values as multipliers around the trend: Q1 sits at `0.656` (`34.4%` below trend), while Q3 climbs to `1.451` (`45.1%` above trend). Dividing each raw mean by `0.9996` centers the four seasonal factors at mean `1.000`, so the seasonal wave neither inflates nor shrinks the overall level.

=== step === quiz
## Check: Order the decomposition workflow

Drag the four operations into the exact order `decompose()` executes them.

::reorder {"gate":true, "prompt":"Order the classical decomposition workflow from first calculation to last.", "ok":"That is the exact sequence: estimate the smooth trend first, strip it out, average and normalize each season, and keep whatever is left as the remainder.", "no":"You cannot divide out the trend before estimating it, and you cannot compute the remainder until both trend and season are known."}
- Estimate the trend-cycle with a centered moving average
- Detrend the series by subtracting (additive) or dividing (multiplicative)
- Average each season across years and rescale to sum to 0 (mean 0) or average to 1
- Compute the leftover remainder from the observed, trend, and seasonal values
::hint Start by finding `T`, because every later calculation depends on it.
::hint The remainder (`R`) is what stays behind after both `T` and `S` are removed.

=== step === concept
## Running decompose() in base R

Now run `decompose()` with both `type = "additive"` and `type = "multiplicative"` on Bayview Ferry, and compare `$figure` (the four seasonal numbers) plus the `$trend` check against `ma24`. Keep in mind that `decompose()` defaults to **additive** (`type = "additive"`) whenever you omit `type`.

```r
# Compare additive vs multiplicative decompose() figures and trend
riders_vals <- c(12, 20, 30, 19, 16, 27, 39, 24, 20, 33, 48, 29, 23, 39, 57, 34)
riders <- ts(riders_vals, start = c(2022, 1), frequency = 4)
da <- decompose(riders, type = "additive")
dm <- decompose(riders, type = "multiplicative")
ma24 <- stats::filter(riders, c(1, 2, 2, 2, 1) / 8, sides = 2)
cat("Additive seasonal figure:\n")
print(round(da$figure, 3))
cat("Multiplicative seasonal figure:\n")
print(round(dm$figure, 3))
cat("Trend match max diff:", max(abs(dm$trend - ma24), na.rm = TRUE), "\n")
#> Additive seasonal figure:
#> [1] -10.083   1.500  12.417  -3.833
#> Multiplicative seasonal figure:
#> [1] 0.656 1.039 1.451 0.854
#> Trend match max diff: 0
```

Read `da$figure` (`-10.083, 1.500, 12.417, -3.833`) as fixed thousand-rider offsets added to the trend each quarter (which is why they cannot scale with Bayview's growth).

Read `dm$figure` (`0.656, 1.039, 1.451, 0.854`) directly as multipliers around the trend: Q1 averages **34.4% below** trend (`0.656`), and Q3 averages **45.1% above** (`1.451`), matching the hand calculation.

`Trend match max diff: 0` confirms `decompose()` computes the exact same `2 x 4-MA` trend built earlier.

=== step === concept
## Diagnosing the remainder ($random)

Seasonal figures alone do not tell you which model fits better. Inspect the leftover `$random` series from both decompositions to see whether any repeating pattern still leaks into the remainder.

```r
# Compare additive vs multiplicative remainders on Bayview Ferry
riders_vals <- c(12, 20, 30, 19, 16, 27, 39, 24, 20, 33, 48, 29, 23, 39, 57, 34)
riders <- ts(riders_vals, start = c(2022, 1), frequency = 4)
da <- decompose(riders, type = "additive")
dm <- decompose(riders, type = "multiplicative")
cat("Additive remainder:\n")
print(round(da$random, 2))
cat("Multiplicative remainder:\n")
print(round(dm$random, 3))
#> Additive remainder:
#>       Qtr1  Qtr2  Qtr3  Qtr4
#> 2022    NA    NA -3.17  0.71
#> 2023  1.96 -0.38 -0.42 -0.42
#> 2024 -0.04 -0.38  2.71 -1.17
#> 2025 -2.79 -0.12    NA    NA
#> Multiplicative remainder:
#>       Qtr1  Qtr2  Qtr3  Qtr4
#> 2022    NA    NA 0.997 1.005
#> 2023 1.010 1.004 0.996 0.995
#> 2024 1.012 0.997 1.006 0.999
#> 2025 0.977 0.998    NA    NA
```

Watch the **opposite-sign drift** in `da$random`: Q3 flips from `-3.17` in 2022 up to `+2.71` in 2024, while Q1 flips from `+1.96` in 2023 down to `-2.79` in 2025.

A fixed `+12.4` summer offset (from `da$figure`) over-adds in smaller early years and under-adds in larger later years, and Q1's fixed `-10.1` offset (also from `da$figure`) errs the opposite way, leaking growing swings into the remainder.

In `dm$random`, every remainder stays tightly within `0.977` to `1.012` (within `2.3%` of `1.00`, where `1.00` means zero leftover error for multiplicative `Y / (T x S)`), confirming that the multiplicative model captures Bayview Ferry's widening seasonal wave.

=== step === concept
## Reading all four decomposition panels

The `dm` object stores `$x` (observed), `$trend`, `$seasonal` (repeating `$figure` across every year), and `$random`. Stacking those four vectors reveals the whole story at a glance: every quarter obeys `Observed = Trend x Seasonal x Remainder`, so in 2023 Q3, `27.000 x 1.451 x 0.996` brings you right back to `39.0` thousand riders (exact before rounding).

<img src="www/lesson-diagrams/Moving-Averages-and-Classical-Decomposition/decomposition-components.svg" alt="Four-panel multiplicative classical decomposition of Bayview Ferry quarterly riders (2022 Q1 to 2025 Q4) showing Observed rising from 12 to 57 thousand, Trend 2 x 4-MA climbing smoothly with 2 NA quarters at each end, repeating Seasonal ratios 0.656 to 1.451, and Remainder tightly clustered between 0.977 and 1.012 around 1.00" class="lesson-diagram">

Notice the three visual landmarks: the trend climbs steadily from `20.75k` to `37.625k` (confirming real growth the board missed), the red-tinted `NA` bands mark the two missing quarters at each end, and the yellow seasonal wave repeats identically year after year.

=== step === tryit
## Practice: Decompose AirPassengers

In built-in `AirPassengers` (`m = 12`), the July-minus-January gap grows from `36` thousand in 1949 to `205` thousand in 1960 while the July/January ratio stays roughly `1.32` to `1.52`. Fill in the two `____` blanks to run `decompose()` with the matching model type and print all 12 rounded seasonal indices.

```r
# Decompose monthly AirPassengers and inspect the seasonal indices
ap_dec <- decompose(____, type = ____)
round(ap_dec$figure, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ap_dec[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ap_dec[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ap_dec[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?decompose[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?AirPassengers[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?(?:\"multiplicative\"|'multiplicative')|type[ \\t]*=[ \\t]*(?:\"multiplicative\"|'multiplicative')[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?AirPassengers)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. July peaks at 1.227 (22.7% above trend), November troughs at 0.801 (19.9% below), and January sits at 0.910.", "no":"Pass AirPassengers as the first argument and type = \"multiplicative\" because the seasonal swing explodes as total air travel climbs."}
::hint Use the exact built-in object name `AirPassengers` (capital A and P).
::hint Because the raw July-January gap grew more than fivefold, `type` should be `"multiplicative"`, not `"additive"`.
::solution
```r
# Decompose monthly AirPassengers and inspect the seasonal indices
ap_dec <- decompose(AirPassengers, type = "multiplicative")
round(ap_dec$figure, 3)
#>  [1] 0.910 0.884 1.007 0.976 0.981 1.113 1.227 1.220 1.060 0.922 0.801 0.899
```

=== step === concept
## Three blind spots of classical decomposition

Classical decomposition is fast and easy to read, but it carries three built-in limitations you should check before trusting its numbers:

- **Missing endpoints:** A `2 x m`-MA leaves `m / 2` `NA` values at the start and end of `$trend` and `$random` (2 quarters per end for Bayview Ferry; 6 months per end on `AirPassengers`). You never get a trend estimate for the very newest half-year.
- **Frozen seasonal shape:** `$figure` repeats identically in every year. If summer travel shifts earlier or buyer habits evolve over a decade, classical decomposition cannot let the seasonal curve evolve.
- **Sensitivity to sudden spikes:** A single unusual event smears across five quarters of a `2 x 4-MA` trend and pulls the seasonal average for every year.

=== step === concept
## Watching one spike distort five quarters

Test that third blind spot by adding a single `+20` thousand rider festival spike in `2024 Q3`, then comparing the trend and Q3 seasonal factor before and after the spike.

Below, `cbind()` joins the original trend, spiked trend, and difference side by side.

```r
# Test how a single +20k spike in 2024 Q3 distorts trend and Q3 seasonality
riders_vals <- c(12, 20, 30, 19, 16, 27, 39, 24, 20, 33, 48, 29, 23, 39, 57, 34)
riders <- ts(riders_vals, start = c(2022, 1), frequency = 4)
dm <- decompose(riders, type = "multiplicative")
riders_spike <- riders
riders_spike[11] <- riders_spike[11] + 20  # 2024 Q3
ds <- decompose(riders_spike, type = "multiplicative")
round(window(cbind(base = dm$trend, spike = ds$trend, diff = ds$trend - dm$trend),
             start = c(2023, 4), end = c(2025, 2)), 2)
cat("Q3 factor before vs after spike:",
    round(dm$figure[3], 3), "vs", round(ds$figure[3], 3), "\n")
#>          base spike diff
#> 2023 Q4 28.25 28.25  0.0
#> 2024 Q1 30.12 32.62  2.5
#> 2024 Q2 31.88 36.88  5.0
#> 2024 Q3 32.88 37.88  5.0
#> 2024 Q4 34.00 39.00  5.0
#> 2025 Q1 35.88 38.38  2.5
#> 2025 Q2 37.62 37.62  0.0
#> Q3 factor before vs after spike: 1.451 vs 1.563
```

Look at the `diff` column: `+2.5, +5.0, +5.0, +5.0, +2.5`, which is `+20` times the `2 x 4-MA` weights (`1/8, 1/4, 1/4, 1/4, 1/8`).

Because classical decomposition averages every Q3 together, that single 2024 festival spike also jumps the frozen Q3 factor from `1.451` to `1.563`, inflating *every* year's estimated summer surge from `45.1%` above trend to `56.3%` above trend.

=== step === quiz
## Check: Match each limitation to its symptom

Match each blind spot of classical decomposition to the exact effect we just observed.

::match {"gate":true, "prompt":"Pair each limitation with its observable symptom.", "pairs":[["Missing endpoints","First 6 and last 6 months of AirPassengers trend are NA"],["Frozen seasonal shape","Identical Q1-Q4 multipliers repeat across every year"],["Spike sensitivity","One +20k summer festival lifts five trend quarters and the Q3 factor"]], "ok":"All three matched cleanly. Knowing these exact symptoms tells you when classical decomposition is enough and when you need a more flexible method.", "no":"Look closely at which symptom comes from window width (endpoints), fixed averaging (repeats every year), or unweighted means (single spike spreading)."}
::hint Endpoint `NA`s come from needing `m / 2` neighbors on both sides of the moving average window.
::hint A single outlier contaminates every moving-average window that includes it.

=== step === quiz
## Check: Reading a classical decomposition honestly

Select **all** true statements about moving averages and base R's `decompose()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Leaving out type defaults to additive (wrong when swings grow with the level), and a 2 x 12-MA leaves 6 NA values at each end (12 total).", "no":"Check the default type argument in decompose(), whether $figure can change from year to year, and how many NA values sit at each end of a 2 x 12-MA."}
- A centered 2 x 12-MA leaves 6 NA values at the start and 6 at the end
- In decompose(), $figure automatically adapts if summer peaks shrink over time
- Opposite-sign drift in an additive remainder hints that a multiplicative model fits better
- Running decompose(AirPassengers) without type chooses multiplicative automatically
::hint `decompose()` defaults to `type = "additive"` unless you specify `"multiplicative"`.
::hint Remember `$figure` holds one single vector of length `m` repeated unchanged across every year.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., & Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Section 3.3: Moving averages](https://otexts.com/fpp3/moving-averages.html). OTexts.
- Hyndman, R. J., & Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Section 3.4: Classical decomposition](https://otexts.com/fpp3/classical-decomposition.html). OTexts.
- R Core Team. [stats::decompose: Classical Seasonal Decomposition by Moving Averages](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/decompose.html). R Documentation.
- R Core Team. [stats::filter: Linear Filtering on a Time Series](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/filter.html). R Documentation.
- R Core Team. [datasets::AirPassengers: Monthly Airline Passenger Numbers 1949-1960](https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/AirPassengers.html). R Documentation.

=== step === complete
## You can now decompose a seasonal series

You built odd `k`-MA and centered even `2 x m`-MA trend smoothers with `stats::filter()`, verified why a `2 x 4-MA` (weights `1/8, 1/4, 1/4, 1/4, 1/8`) and `2 x 12-MA` prevent half-period shifts, and decomposed both Bayview Ferry and `AirPassengers` with base R `decompose()`.

You can now pick additive versus multiplicative models using seasonal swing ratios and remainder diagnostics, and spot classical decomposition's three limits: missing start and end values, a frozen seasonal shape, and spike sensitivity.
