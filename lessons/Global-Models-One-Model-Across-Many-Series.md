---
title: "Machine Learning and Deep Forecasting: One global model across many series"
description: "Pool many short time series into one lag-feature table, normalize by training mean without leakage, and diagnose when global models beat local models."
catalog_blurb: "Pool short series into one lag table for cross-learning forecasts."
post_type: "LESSON"
curriculum_id: "5.130.1"
course_id: "ts-ml"
course_title: "Machine Learning and Deep Forecasting"
course_lesson: 1
course_total: 7
course_landing: "Machine-Learning-and-Deep-Forecasting-Course.html"
course_prev: ""
course_next: "Machine-Learning-Forecasting-with-modeltime.html"
lesson_access: "free"
mathjax: false
webr: true
target_minutes: "20"
---

=== step === cover
## One global model across many series

<img src="www/lesson-scenes/Global-Models-One-Model-Across-Many-Series.webp" alt="Four aligned emerald bike-dock arches grouped on one shared charcoal-framed base beside one lone tilted tan arch balanced on an amber wedge" class="lesson-scene-img">

CityLoop just opened 24 neighborhood bike-share docks across town, spanning roughly a 12x spread from quiet side streets (~15 rides/day) to busy commuter hubs (~180 rides/day). Each dock has only 28 days of noisy daily counts, and vans need tomorrow's forecast for every dock.

You fit a separate linear model to each dock. Because each dock only has 21 usable training rows once last week's lags are built, random noise swings yesterday's ride (`lag1`) weights from `0.002` to `0.446` across docks, leaving forecasts off by about 19% on average.

How can 24 short-history docks share what they know about daily and weekly riding patterns without drowning quiet side streets under busy commuter hubs?

=== step === concept
## One short dock gives noisy weights

To predict tomorrow's rides for one dock, we give `lm()` three inputs that are already known before the day starts: yesterday's rides (`lag1`), the same weekday last week (`lag7`), and a weekend flag (`is_wknd`, `1` on Saturday or Sunday, `0` Monday through Friday). That makes each forecast a **one-day-ahead** prediction.

Here are the first four usable training rows for Dock 1, a quiet side-street dock averaging about 14 rides a day, showing today's rides (`y`) alongside the three inputs:

| day | is_wknd | y | lag1 | lag7 |
|---|---|---|---|---|
| 8 | 0 | 14 | 8 | 18 |
| 9 | 0 | 16 | 14 | 15 |
| 10 | 0 | 17 | 16 | 17 |
| 11 | 0 | 17 | 17 | 17 |

Days 1 to 7 are used up building `lag7`, so 28 training days leave only **21 training rows** for **4 parameters** (intercept, `lag1`, `lag7`, and `is_wknd`).

We hold out the next **14 days** (days 29 to 42) as our test window, giving `42` total days (`28` train + `14` test). Fitting one separate linear regression per dock gives you 24 **local models**.

=== step === concept
## Putting every dock on unit scale

To see how wildly 21-row local weights wobble, we will simulate 42 days (28 training + 14 test) of CityLoop data where every dock follows the same weekday-high commuter rhythm. Start with **Dock 1**, a quiet side street with a base volume of `15` rides/day (which produces around `13.5` to `14` rides/day in our noisy sample):

| Day type | Unit scale (`y_norm`) | Dock 1 rides (base `15`) |
|---|---|---|
| Average day | `1.0` | `15` |
| Quiet weekend | `0.65` | about `10` |
| Busy weekday | `1.14` | about `17` |

Putting values on this relative ruler is called **unit scale** (`y_norm`): `1.0` represents an average day for that dock, so a quiet weekend is `0.65` of normal and a busy weekday is `1.14` of normal.

=== step === quiz
## Quick check: reading unit scale

On a busy commuter hub with a base volume of `180` rides/day, what does `y_norm = 1.14` represent?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Unit scale multiplies the dock's base volume: 1.14 times 180 is 205.2 (about 205 rides).", "no":"Remember that y_norm is a multiplier of the dock's base volume, not a raw ride count or an amount to add."}
- `1.14` rides
- `181.14` rides
- about `205` rides
::hint Multiply the base volume (`180`) by `1.14`.

=== step === concept
## Setting up the 42-day timeline and week-1 seed

Before running the simulation, we set `n_total <- 42` for the 42-day timeline (`28` training days + `14` test days).

Two base R helpers prepare the timeline for the day-by-day `for (t in 8:42)` loop coming next:

- `rep(1:7, length.out = n_total)` cycles `1` (Monday) through `7` (Sunday) across all `42` days, so `as.numeric(... >= 6)` marks Saturday and Sunday as `1` and weekdays as `0`.
- `ifelse(condition, if_true, if_false)` picks the second value where `condition` is `TRUE` and the third where it is `FALSE`.

Days `1` to `7` have no `lag7` yet, so we seed their baseline values at `0.65` on weekends and `1.14` on weekdays.

Run this quick preview to see `wknd` and `init_mean` for the first 7 days:

```r
# Build the 42-day weekend flag and inspect the week-1 seed values
n_total <- 42
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
data.frame(day = 1:7, wknd = wknd[1:7], init_mean = init_mean)
#>   day wknd init_mean
#> 1   1    0      1.14
#> 2   2    0      1.14
#> 3   3    0      1.14
#> 4   4    0      1.14
#> 5   5    0      1.14
#> 6   6    1      0.65
#> 7   7    1      0.65
```

Days `1` to `5` (`wknd = 0`) start at `1.14`, while Saturday and Sunday (`day` `6` and `7`, `wknd = 1`) start at `0.65`.

=== step === concept
## Build Dock 1's clean daily rhythm

First, `numeric(n_total)` pre-allocates `42` zeros for `y_norm`.

Then a day-by-day `for (t in 8:42)` loop (written `8:n_total` in the code) fills days `8` to `42` using our chosen commuter simulation weights and offsets: yesterday's value (`0.25 * lag1`), last week's value (`0.50 * lag7`, weighted twice as much as yesterday), and a small `base` offset of `-0.02` on weekends versus `0.34` on weekdays.

Run this noise-free version first to inspect days `1` to `14` and the weekday versus weekend averages across all `42` days:

```r
# Simulate Dock 1's clean (noise-free) unit-scale rhythm over 42 days
n_total <- 42
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)  # 1 = Sat/Sun
y_norm <- numeric(n_total)  # pre-allocate 42 zeros
y_norm[1:7] <- ifelse(wknd[1:7] == 1, 0.65, 1.14)  # seed days 1-7
for (t in 8:n_total) {
  base <- ifelse(wknd[t] == 1, -0.02, 0.34)
  y_norm[t] <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
}
round(y_norm[1:14], 2)
round(c(wkdy_mean = mean(y_norm[wknd == 0]), wknd_mean = mean(y_norm[wknd == 1])), 2)
#>  [1] 1.14 1.14 1.14 1.14 1.14 0.65 0.65 1.07 1.18 1.20 1.21 1.21 0.61 0.46
#> wkdy_mean wknd_mean 
#>      1.17      0.50 
```

Even with `base = -0.02` on weekends, Saturday (day `13`) lands at `0.61` and Sunday (day `14`) at `0.46`, averaging `0.50` across all weekends versus `1.17` across weekdays (all positive!).

=== step === quiz
## Quick check: why base = -0.02 stays positive

On day `13` (Saturday), the loop sets `base = -0.02`, yet Dock 1 still lands at `y_norm = 0.61` (positive). Why does a negative weekend offset still give a positive unit-scale value?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Adding 0.25 times yesterday (1.21) plus 0.50 times last Saturday (0.65) adds about +0.63, easily outweighing the -0.02 offset.", "no":"Remember the loop adds base to two positive lag terms from yesterday and last week. Pick the option that explains why the sum stays above zero."}
- `ifelse()` ignores negative numbers and replaces `-0.02` with `0`.
- Positive carry-over from `0.25 * lag1 + 0.50 * lag7` outweighs `-0.02` and keeps the result positive.
- `numeric(n_total)` blocks any negative value from being stored in `y_norm`.
::hint Check the full sum inside the loop: `base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]`.

=== step === concept
## Add daily jitter and a floor to Dock 1

Real bike counts wobble from day to day, so next we add random bell-curve noise. We call `set.seed(2026)` to lock the random draws so every run reproduces the exact same numbers.

Then `rnorm(7, 0, 0.16)` adds `7` draws (`mean = 0`, `SD = 0.16`) to week 1, and each day from `8` to `42` adds one draw from `rnorm(1, 0, 0.18)` (`mean = 0`, `SD = 0.18`).

To keep every day positive, `pmax(0.25, ...)` acts as a vectorized floor across all `7` days of week 1 at once, while inside the loop `max(0.25, ...)` floors one single scalar day so `y_norm[t]` never drops below `0.25`.

Run the code below to simulate Dock 1 with jitter and flooring over 42 days (28 train + 14 test):

```r
# Simulate Dock 1 on unit scale with daily jitter and a 0.25 floor
set.seed(2026)  # lock random draws
n_total <- 42
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)  # 1 = Sat/Sun
y_norm <- numeric(n_total)
init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)  # seed days 1-7
y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
for (t in 8:n_total) {
  base <- ifelse(wknd[t] == 1, -0.02, 0.34)  # lower weekend base; lags + floor keep rides positive
  val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
  y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
}
round(c(mean_yn = mean(y_norm[1:28]), min_yn = min(y_norm), max_yn = max(y_norm)), 2)
round(y_norm[8:11], 2)
#> mean_yn  min_yn  max_yn 
#>    0.90    0.25    1.53 
#> [1] 0.90 1.07 1.10 1.11
```

On unit scale, Dock 1 averages **0.90** (`mean_yn`) in this noisy 28-day draw, hits the `0.25` floor at its lowest day, and peaks at `1.53` on its busiest day. Days `8` to `11` (`0.90`, `1.07`, `1.10`, `1.11`) wobble around the clean rhythm (`1.07`, `1.18`, `1.20`, `1.21`).

=== step === concept
## Rescale and floor Dock 1 into daily rides

Now convert `y_norm` into daily rides by multiplying by Dock 1's base volume (`15`) and rounding. Just like `pmax(0.25, ...)` floored all `7` days of week 1 at once, `pmax(3, ...)` applies that same vectorized floor across the entire `42`-day ride vector.

On Dock 1, `0.25 * 15 = 3.75` already rounds to `4`, and `pmax(3, ...)` adds an extra hard safety floor of `3` rides/day for smaller hypothetical docks (base volume below 14), where `0.25` times base volume rounds to `3` or less. Run the code below to rescale Dock 1 and check its daily ride summary:

```r
# --- Setup: same Dock 1 unit-scale simulation ---
set.seed(2026)  # lock random draws
n_train <- 28
n_total <- 42
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)  # 1 = Sat/Sun
y_norm <- numeric(n_total)
init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)  # seed days 1-7
y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
for (t in 8:n_total) {
  base <- ifelse(wknd[t] == 1, -0.02, 0.34)
  val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
  y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
}

# --- New step: rescale y_norm to daily rides ---
y <- pmax(3, round(15 * y_norm))
round(c(mean_28 = mean(y[1:n_train]), min_y = min(y), max_y = max(y)), 1)
#> mean_28   min_y   max_y 
#>    13.5     4.0    23.0 
```

Dock 1 averages **13.5** rides/day over the 28 training days (right around `0.90 * 15 = 13.5`) and stays strictly positive across all 42 days (ranging from `4` to `23` rides).

=== step === quiz
## Predict the floored ride counts

Multiplying unit-scale values by Dock 1's base scale (`15`) converts them to daily rides, and `pmax(3, ...)` keeps every count at `3` or higher. What will this expression print?

::predict {"correct":2, "gate":true, "code":"pmax(3, round(15 * c(0.12, 0.4, 1.2)))", "ok":"Spot on. 15 times 0.12 is 1.8 (rounds to 2), and pmax(3, ...) lifts that floor to 3, giving 3 6 18.", "no":"Multiply each value by 15, round to the nearest integer, and then lift anything below 3 up to 3."}
- `2 6 18`
- `3 6 18`
- `3 3 18`
::hint Check `15 * 0.12 = 1.8`, which rounds to `2`, before applying `pmax(3, ...)`.

=== step === concept
## Simulate all 24 docks across a 12x spread

Now wrap that exact single-dock rule inside `for (i in 1:24)` to simulate all 24 CityLoop docks.

To space base volumes smoothly from `15` to `180` by constant ratios (about +11% per step instead of a flat +7 rides), we use `15 * (180 / 15)^((0:23) / 23)`. That formula starts at `15` at step `0` (`12^0 = 1`) and reaches `180` at step `23` (`12^1 = 12`).

Run this code to simulate all 24 docks and check the volume spread, including Dock 3 at base scale `19` (which we will compare to Dock 1 shortly):

```r
# Simulate all 24 docks across base scales 15 to 180
set.seed(2026)  # lock random draws
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
train_avg <- numeric(24)
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  train_avg[i] <- mean(y[1:n_train])
}
c(dock_1_scale = scales[1], dock_3_scale = scales[3], dock_24_scale = scales[24])
round(c(dock_1_avg = train_avg[1], dock_24_avg = train_avg[24]), 1)
#>  dock_1_scale  dock_3_scale dock_24_scale 
#>            15            19           180 
#>  dock_1_avg dock_24_avg 
#>        13.5       173.2 
```

Every dock shares the exact same `0.25` and `0.50` lag weights, yet Dock 1 (scale `15`) averages **13.5** rides/day, Dock 3 sits near the quiet end (`dock_3_scale = 19`), and Dock 24 (scale `180`) averages **173.2** rides/day (roughly a 12x spread).

=== step === concept
## Build 21 lag rows for Dock 1

Before stacking all 24 docks, turn Dock 1's `42`-day series into modeling rows with `lag1`, `lag7`, and `is_wknd`. Days `1` to `7` have no `lag7`, so `idx <- 8:n_total` leaves `21` training rows (`8:28`) and `14` held-out test rows (`29:42`).

Build `tr_1` and `te_1` for Dock 1 alone, check their dimensions, and inspect the first three training rows:

```r
# --- Setup: same Dock 1 simulation ---
set.seed(2026)  # lock random draws
n_train <- 28
n_total <- 42
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
y_norm <- numeric(n_total)
init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
for (t in 8:n_total) {
  base <- ifelse(wknd[t] == 1, -0.02, 0.34)
  val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
  y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
}
y <- pmax(3, round(15 * y_norm))

# --- New step: build lag rows for Dock 1 and split ---
idx <- 8:n_total
one_1 <- data.frame(
  station = 1, is_wknd = wknd[idx],
  y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
)
tr_1 <- one_1[idx <= n_train, ]
te_1 <- one_1[idx > n_train, ]
dim(tr_1)  # rows, columns
dim(te_1)
head(tr_1, 3)
#> [1] 21  5
#> [1] 14  5
#>   station is_wknd  y lag1 lag7
#> 1       1       0 14    8   18
#> 2       1       0 16   14   15
#> 3       1       0 17   16   17
```

`dim(tr_1)` confirms **21** usable training rows across `5` columns (`station`, `is_wknd`, `y`, `lag1`, `lag7`), and `dim(te_1)` holds **14** held-out test rows across the same `5` columns. The first three rows match our opening preview (`14`, `16`, and `17` rides).

=== step === concept
## Fit 24 local models and watch the weights wobble

Now let us fit one separate `lm()` per dock on its own 21 training rows and inspect how far the estimated slopes drift from one another even though all 24 docks share the same true rhythm.

`matrix(NA_real_, ...)` creates an empty numeric grid to hold the 24 rows of fitted weights, and `coef()` pulls the fitted intercept and slopes out of each `lm()` object:

```r
# --- Setup: same 24-dock simulator ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
# start empty to collect all 24 docks
tr <- NULL
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  idx <- 8:n_train
  one <- data.frame(
    station = i, is_wknd = wknd[idx],
    y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
  )
  tr <- rbind(tr, one)
}

# --- New step: fit 24 local models ---
loc_cf <- matrix(NA_real_, nrow = 24, ncol = 4)
colnames(loc_cf) <- c("(Intercept)", "lag1", "lag7", "is_wknd")
for (s in 1:24) {
  fit <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
  loc_cf[s, ] <- coef(fit)
}
sample_docks <- rbind(
  dock_1 = loc_cf[1, ],
  dock_3 = loc_cf[3, ],
  dock_24 = loc_cf[24, ]
)
round(sample_docks, 3)
round(range(loc_cf[, "lag1"]), 3)
round(range(loc_cf[, "lag7"]), 3)
#>         (Intercept)  lag1  lag7  is_wknd
#> dock_1        2.139 0.446 0.498   -4.164
#> dock_3        7.454 0.038 0.614   -7.003
#> dock_24     141.629 0.098 0.251 -118.090
#> [1] 0.002 0.446
#> [1] 0.101 0.863
```

Look closely at `dock_1` (base volume `15`) and `dock_3` (another quiet-to-small commuter dock, base volume `19`). Both share the exact same true weights (`0.25` and `0.50`), yet `dock_1` gives `lag1` a weight of `0.446` while `dock_3` drops it to `0.038`.

Meanwhile, busy `dock_24` (base volume `180`) shows a raw weekend drop of **-118.090 rides** (`is_wknd`) because its coefficients are measured in raw rides. Across all 24 docks, `lag1` bounces from `0.002` to `0.446`, and `lag7` bounces from `0.101` to `0.863`.

=== step === quiz
## Check why local fits wobble

Dock 1 and Dock 3 share the same commuter rhythm, yet their local `lag1` weights are `0.446` and `0.038`. What is the main reason?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Fitting 4 parameters on just 21 noisy rows leaves roughly 5 rows per parameter, so random bumps swing each slope wildly.", "no":"Look at how many usable rows each separate model sees: 21 rows for 4 parameters. Try the option about small-sample noise."}
- `lm()` ignores `lag1` whenever `lag7` is also in the formula.
- Each local model fits 4 parameters on only 21 noisy rows, so random noise swings the weights.
- Commuter docks never depend on yesterday's ride count.
::hint Subtract the 7 days needed for `lag7` from 28 training days to count the rows left per dock.

=== step === concept
## Pool every dock into one table

Instead of fitting 24 shaky models on 21 rows each, stack all 24 docks on top of one another into a single tall table and fit **one shared model**.

<img src="www/lesson-diagrams/Global-Models-One-Model-Across-Many-Series/local-vs-global-stack.svg" alt="Left side shows 24 separate local tables feeding 24 separate lm models; right side shows one stacked table of 504 rows feeding one global lm model" class="lesson-diagram">

Picture stacking just three rows from quiet Dock 1 right above three rows from busy Dock 24 using `rbind()`:

| station | day | is_wknd | y | lag1 | lag7 |
|---|---|---|---|---|---|
| 1 | 8 | 0 | 14 | 8 | 18 |
| 1 | 9 | 0 | 16 | 14 | 15 |
| 1 | 10 | 0 | 17 | 16 | 17 |
| 24 | 8 | 0 | 234 | 105 | 276 |
| 24 | 9 | 0 | 245 | 234 | 194 |
| 24 | 10 | 0 | 235 | 245 | 208 |

One model trained across all pooled series is called a **global model**. Sharing observations across related series so every dock helps estimate the same day-to-day and week-to-week pattern is called **cross-learning**. `day` is shown here for reference only; the code stores 5 columns. `station` identifies each dock for slicing, and `lm()` uses `y`, `lag1`, `lag7`, and `is_wknd`.

=== step === concept
## Stack all 24 docks into tr and te in R

Run this code to stack all 24 docks with a `for` loop and `rbind()`, repeating Dock 1's 21-row build across all 24 docks to stack one pooled `504`-row training table and one `336`-row test table:

```r
# --- Setup: same 24-dock simulator ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)

# --- New step: stack all 24 docks into tr and te ---
tr <- NULL  # start empty, then stack
te <- NULL
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  idx <- 8:n_total
  one <- data.frame(
    station = i, is_wknd = wknd[idx],
    y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# Check pooled train and test dimensions
dim(tr)
dim(te)
sum(tr$station == 1)  # TRUE counts as 1
#> [1] 504   5
#> [1] 336   5
#> [1] 21
```

Now one `lm()` sees **504 training rows** (`dim(tr)` = `504` rows, `5` columns, with `21` rows from Dock 1 via `sum(tr$station == 1)`), while `dim(te)` holds `336` rows (`24` docks x `14` test days, `5` columns). That lifts training data from `21` rows (roughly `5` rows per weight) to **504** rows (**126 rows per weight**).

=== step === quiz
## Predict the pooled table size

Suppose you launch 10 new docks, each with 28 training days, and build `lag7` before stacking them into one training table. What will this expression print?

::predict {"correct":2, "gate":true, "code":"n_stations <- 10; n_train <- 28; n_stations * (n_train - 7)", "ok":"Spot on. Each dock loses its first 7 days to build lag7, leaving 21 rows per dock, and 10 times 21 equals 210 pooled rows.", "no":"Remember that the first 7 days of each dock do not have a lag7 value yet, so you lose 7 rows per dock before multiplying by 10."}
- `280`
- `210`
- `100`
::hint Subtract the 7 days needed for `lag7` from `n_train` first, then multiply by `n_stations`.

=== step === concept
## Why busy hubs dominate squared raw error

::prose-only the squared-error contrast is explained directly with two concrete dock misses

Wait before celebrating the 504-row pool. Dock 1 averages `13.5` rides/day (about 14) while Dock 24 averages `173.2` rides/day (about 173), so the busiest hubs carry roughly **12 times** the base volume of the quietest side streets.

Plain `lm()` minimizes **squared raw ride errors**. A 10% miss at a 180-ride hub (`18` rides) squares to `324`, while a 50% miss at a 15-ride side street (`7.5` rides) squares to only `56.25`.

That gives the modest 10% hub miss nearly **6 times** the squared-error weight (`324 / 56.25 = 5.76`) of a massive 50% miss on a quiet dock, so busy hubs dominate the shared slopes.

=== step === concept
## MAE vs MAPE: rides vs percentages

To see how raw pooling treats big and small docks, track two error metrics side by side:

- **MAE (Mean Absolute Error)** (`mean(abs(actual - pred))`) measures the average miss in raw rides. A **12-ride miss** on a `180`-ride hub counts the exact same in MAE as a `12`-ride miss on a `15`-ride dock, even though it is only `6.7%` (`12 / 180`) on the hub.
- **MAPE (Mean Absolute Percentage Error)** (`mean(abs(actual - pred) / actual) * 100`) measures percentage error, giving quiet and busy docks equal weight. That same `12`-ride miss jumps to **80%** (`12 / 15`) on a `15`-ride side street.

Every dock in our data stays strictly positive (`y >= 3`), so dividing by `actual` never hits zero.

=== step === quiz
## Quick check: reading MAE vs MAPE

Suppose a model misses by `12` rides on a quiet `15`-ride dock and by `12` rides on a busy `180`-ride hub. Which metric flags the quiet-dock miss far more sharply?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. MAPE jumps to 80% (12 / 15) on the quiet dock versus 6.7% (12 / 180) on the hub, while MAE counts both 12-ride misses as equal.", "no":"Compare raw rides against percentages: MAE adds 12 rides for either dock, whereas MAPE divides the 12-ride miss by that dock's actual ride count."}
- MAE, because it weighs quiet docks 12 times heavier than busy hubs.
- MAPE, because `12 / 15` is `80%` while `12 / 180` is only `6.7%`.
- Both metrics score the two `12`-ride misses identically.
::hint Compute the miss divided by the actual count on each dock: `12 / 15` versus `12 / 180`.

=== step === concept
## Fit and score the 24 local baselines

First, let us score the 24 separate local models on the held-out 14-day test window (days 29 to 42) to lock in our baseline. Because a bike dock cannot have zero or negative rides, we floor every forecast with `pmax(1, ...)` to keep predictions realistic before scoring.

```r
# --- Setup: same 24-dock simulator ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
tr <- NULL
te <- NULL
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  idx <- 8:n_total
  one <- data.frame(
    station = i, is_wknd = wknd[idx],
    y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit and score 24 local baselines ---
p_loc <- numeric(nrow(te))
for (s in 1:24) {
  fit_s <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
  te_s <- te[te$station == s, ]
  p_loc[te$station == s] <- pmax(1, predict(fit_s, newdata = te_s))
}
round(c(
  local_MAE = mean(abs(te$y - p_loc)),
  local_MAPE = mean(abs(te$y - p_loc) / te$y) * 100
), 2)
#>  local_MAE local_MAPE 
#>      10.47      18.98 
```

Across all 24 docks and 14 test days, the 24 separate local models miss by **10.47 rides** on average (MAE), or **18.98%** (MAPE).

=== step === concept
## Fit the raw global model and compare

Now fit one global `lm()` directly on raw ride counts `y` across all 504 training rows, again flooring forecasts at `pmax(1, ...)`, and place its test scores right beside the local baseline (`10.47` MAE, `18.98%` MAPE):

```r
# --- Setup: same 24-dock simulator ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
tr <- NULL
te <- NULL
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  idx <- 8:n_total
  one <- data.frame(
    station = i, is_wknd = wknd[idx],
    y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit raw global model and score ---
g_raw <- lm(y ~ lag1 + lag7 + is_wknd, data = tr)
p_raw <- pmax(1, predict(g_raw, newdata = te))
round(coef(g_raw), 3)
round(c(
  raw_MAE = mean(abs(te$y - p_raw)),
  raw_MAPE = mean(abs(te$y - p_raw) / te$y) * 100
), 2)
#> (Intercept)        lag1        lag7     is_wknd 
#>       4.219       0.191       0.791     -13.203 
#>  raw_MAE raw_MAPE 
#>    10.08    21.75 
```

| Model | MAE (rides) | MAPE (%) |
|---|---|---|
| Local (24 separate) | 10.47 | 18.98% |
| Raw global | 10.08 | 21.75% |

Notice the paradox right away: overall **MAE improves** from `10.47` down to `10.08`, making the raw global model look better at first glance. Yet overall **MAPE gets worse**, rising from `18.98%` to `21.75%`, under one shared **-13.203-ride** weekend drop (`is_wknd`).

=== step === quiz
## Check the MAE vs MAPE paradox

The raw global model lowered overall MAE (`10.47` to `10.08` rides) yet pushed overall MAPE *up* (`18.98%` to `21.75%`). Based on how `lm()` weighs raw errors, why can both happen at once?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Because lm() minimizes squared raw ride errors, gains on busy hubs shrink overall MAE even while raw shifts hurt percentage error on quiet docks.", "no":"Remember how plain lm() scores raw errors: an 18-ride miss on a busy hub squares to 324, while a 7.5-ride miss on a quiet dock squares to only 56.25."}
- Busy hubs dominate squared raw errors, so better hub predictions cut MAE while raw shifts cause large percentage misses on quiet docks.
- Quiet docks contain negative ride counts in the test set, which automatically inflates MAPE.
- MAE ignores weekend rows completely, whereas MAPE scores only Saturdays and Sundays.
::hint Compare how a fixed ride miss affects MAE on a 180-ride hub versus MAPE on a 15-ride side street.

=== step === concept
## Break raw global MAPE down by dock size

To see why MAE and MAPE disagree, split the 24 docks into three size tiers. `factor(..., levels = ...)` keeps the groups ordered from quietest to busiest, and `tapply(..., grp, mean)` computes each tier's mean MAPE:

```r
# --- Setup: same 24-dock simulator and fits ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
tr <- NULL
te <- NULL
for (i in 1:24) {
  y_norm <- numeric(n_total)
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  y_norm[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * y_norm[t - 1] + 0.50 * y_norm[t - 7]
    y_norm[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * y_norm))
  idx <- 8:n_total
  one <- data.frame(
    station = i, is_wknd = wknd[idx],
    y = y[idx], lag1 = y[idx - 1], lag7 = y[idx - 7]
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}
p_loc <- numeric(nrow(te))
for (s in 1:24) {
  fit_s <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
  te_s <- te[te$station == s, ]
  p_loc[te$station == s] <- pmax(1, predict(fit_s, newdata = te_s))
}
g_raw <- lm(y ~ lag1 + lag7 + is_wknd, data = tr)
p_raw <- pmax(1, predict(g_raw, newdata = te))

# --- New step: break MAPE down by dock size ---
lbl <- ifelse(
  te$station <= 6, "Quiet 1-6",
  ifelse(te$station <= 18, "Mid 7-18", "Busy 19-24")
)
grp <- factor(lbl, levels = c("Quiet 1-6", "Mid 7-18", "Busy 19-24"))
loc_grp <- tapply(abs(te$y - p_loc) / te$y * 100, grp, mean)
raw_grp <- tapply(abs(te$y - p_raw) / te$y * 100, grp, mean)
round(rbind(local = loc_grp, raw = raw_grp), 2)
#>       Quiet 1-6 Mid 7-18 Busy 19-24
#> local     19.07    18.22      20.40
#> raw       30.28    19.42      17.86
```

Busy docks (19 to 24) **improved** from `20.40%` down to `17.86%` MAPE, and because they carry the largest raw ride counts, their gains hid the quiet-dock blowup inside overall MAE. Meanwhile, mid-size docks slipped from `18.22%` to `19.42%`, and quiet docks (1 to 6) blew up from `19.07%` to **30.28%** under that shared **-13.2-ride** weekend drop.

=== step === quiz
## Spot the quiet-dock error

The raw global model subtracts `13.2` rides on every Saturday. On a quiet dock that averages `15` rides a day, about what percentage of a normal day's rides is that single fixed drop?

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":40, "answer":88, "tol":5, "label":"Fixed weekend drop as a percent of 15 rides", "unit":"%", "ok":"Yes! 13.2 divided by 15 is 88%. Subtracting a network-wide ride count nearly erases a quiet dock on weekends.", "no":"Divide 13.2 by 15 and multiply by 100. Almost the entire daily count disappears."}
::hint Compare `13.2` to `15`: `13.2` is a little under nine-tenths of `15`.

=== step === concept
## Normalize using training data only

Subtracting a fixed `13.2` rides wiped out quiet docks because raw counts span a 12x gap. To let a 15-ride dock and a 180-ride hub share one model fairly, put every dock on the same relative scale before stacking.

Divide each dock's rides (`y`, `lag1`, and `lag7`) by that dock's **own training mean** (`train_mean`). After scaling, `1.0` simply means "an average day for this dock," so a weekend drop of `-0.35` means "35% quieter than usual" whether a dock sees 15 rides or 180.

Because real docks never hand you their true base volume, modeling switches from the simulator's true scale to the observed `train_mean` from here on (calling the simulator's hidden unit-scale draws `yn` so they stay distinct from `y_norm = y / train_mean`).

<img src="www/lesson-diagrams/Global-Models-One-Model-Across-Many-Series/train-only-normalization.svg" alt="Timeline showing train_mean computed only from days 1 to 28 and flowing forward to scale test lags and rescale predictions, while blocking days 29 to 42 from entering mean()" class="lesson-diagram">

When predicting in the test window (days 29 to 42), divide the known `lag1` and `lag7` by that frozen `train_mean`, then multiply the predicted ratio back (`predict(...) * train_mean`) to return to daily rides.

=== step === concept
## Why train_mean must exclude test days

Computing `train_mean` from training days only is a strict rule: never include future test days inside `mean()`.

Picture a tiny dock that averaged around 11 rides on days 1 to 10, then got hit by a street festival on days 11 to 14 (`30, 35, 32, 34` rides). Including those future test days inside `mean()` sneaks information from the future back into training, a classic mistake called **test leakage**.

Run this quick check to see the gap between the honest training mean and the leaked full-series mean:

```r
# Compare train-only mean vs leaked full-series mean when a late surge hits test days
rides <- c(10, 12, 11, 9, 13, 10, 11, 12, 10, 11, 30, 35, 32, 34)
n_train <- 10

train_mean <- mean(rides[1:n_train])
leaked_mean <- mean(rides)
y_norm <- rides / train_mean

c(train_mean = train_mean, leaked_mean = round(leaked_mean, 2))
round(y_norm[1:4], 2)
round(y_norm[11:14], 2)
round((rides / leaked_mean)[c(3, 11, 12)], 2)  # day 3 (11), day 11 (30), day 12 (35)
#>  train_mean leaked_mean 
#>       10.90       17.14 
#> [1] 0.92 1.10 1.01 0.83
#> [1] 2.75 3.21 2.94 3.12
#> [1] 0.64 1.75 2.04
```

Using `train_mean = 10.90` keeps days 1 to 4 right around `1.0` and honestly flags days 11 to 14 as roughly 3 times normal (`2.75` to `3.21`). By contrast, dividing by `leaked_mean = 17.14` pushes ordinary 11-ride days down around `0.64` and disguises the 3x festival surge (`30` to `35` rides) as only `1.75` to `2.04` times normal.

=== step === quiz
## Put the leakage-free pipeline in order

Arrange these four steps in the exact order needed to normalize and fit a global forecasting model without test leakage.

::reorder {"gate":true, "prompt":"Order the steps from start to finish:", "ok":"Clean order. Splitting first guarantees train_mean never sees test days, and multiplying back restores predictions to ride counts.", "no":"Start by separating training days from test days before calculating any summary like mean()."}
- Split each dock's timeline into training days and held-out test days.
- Compute `train_mean` using only that dock's training days.
- Divide `y`, `lag1`, and `lag7` by `train_mean` and stack all docks into one table.
- Fit one global `lm()`, predict test `y_norm`, and multiply back by `train_mean`.
::hint Always split before computing any average or scale factor.

=== step === tryit
## Hands-on: Normalize without leakage

Complete the two blanks below so `train_mean` uses only the first `n_train` days of `rides` (days 1 to 10), then divide `rides` by `train_mean` to create `y_norm`.

```r
# Compute train_mean from days 1 to 10 only, then scale all 14 days
rides <- c(10, 12, 11, 9, 13, 10, 11, 12, 10, 11, 30, 35, 32, 34)
n_train <- 10

train_mean <- ____
y_norm <- ____

round(train_mean, 2)
round(y_norm[11:14], 2)
```

::check {"regex":"^(?=[\\s\\S]*\\btrain_mean\\b)(?=[\\s\\S]*\\by_norm\\b)(?=[\\s\\S]*\\bmean\\b)(?=[\\s\\S]*\\brides\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*train_mean[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*train_mean[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_norm[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_norm[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_norm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btrain_mean\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*train_mean[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*train_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:rides[ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*(?:n_train|10)|seq_len[ \\t]*[(][ \\t]*(?:n_train|10)[ \\t]*[)]|seq[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*(?:n_train|10)[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?head[ \\t]*[(][ \\t]*rides[ \\t]*,[ \\t]*(?:n_train|10)[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_norm[ \\t]*(?:<-|=)[ \\t]*(?:rides[ \\t]*/[ \\t]*train_mean|[(][ \\t]*(?:rides[ \\t]*/[ \\t]*train_mean)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! train_mean equals 10.90 using training days only, so the festival surge stands out cleanly at 2.75 to 3.21 times normal.", "no":"Use mean() on only the training slice rides[1:n_train] (not the whole rides vector), then divide rides by train_mean."}
::hint Slice the first `n_train` values with `rides[1:n_train]` inside `mean()`.
::hint On the second line, write `rides / train_mean` so every day uses the frozen training average.
::solution
```r
# Compute train_mean from days 1 to 10 only, then scale all 14 days
rides <- c(10, 12, 11, 9, 13, 10, 11, 12, 10, 11, 30, 35, 32, 34)
n_train <- 10

train_mean <- mean(rides[1:n_train])
y_norm <- rides / train_mean

round(train_mean, 2)
round(y_norm[11:14], 2)
```

=== step === concept
## Fit the normalized global model

Now apply train-only normalization to all 24 CityLoop docks and refit one global `lm()` on `y_norm ~ lag1_norm + lag7_norm + is_wknd`. Multiply each test prediction back by its dock's frozen `train_mean` (and floor at 1 ride with `pmax(1, ...)`, just like the local and raw models).

Run the code below to fit the normalized global model, then compare it with local and raw global in the table:

```r
# --- Setup: same 24-dock simulator with train-only normalization ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
tr <- NULL
te <- NULL
for (i in 1:24) {
  yn <- numeric(n_total)  # simulator's hidden unit scale
  init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- ifelse(wknd[t] == 1, -0.02, 0.34)
    val <- base + 0.25 * yn[t - 1] + 0.50 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, 0.18))
  }
  y <- pmax(3, round(scales[i] * yn))
  idx <- 8:n_total
  tm <- mean(y[1:n_train])
  one <- data.frame(
    station = i, is_wknd = wknd[idx], y = y[idx], train_mean = tm,
    y_norm = y[idx] / tm,
    lag1_norm = y[idx - 1] / tm,
    lag7_norm = y[idx - 7] / tm
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit normalized global model and score ---
g_norm <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
p_norm <- pmax(1, predict(g_norm, newdata = te) * te$train_mean)
round(coef(g_norm), 3)
round(c(
  norm_MAE = mean(abs(te$y - p_norm)),
  norm_MAPE = mean(abs(te$y - p_norm) / te$y) * 100
), 2)
lbl <- ifelse(
  te$station <= 6, "Quiet 1-6",
  ifelse(te$station <= 18, "Mid 7-18", "Busy 19-24")
)
grp <- factor(lbl, levels = c("Quiet 1-6", "Mid 7-18", "Busy 19-24"))
round(tapply(abs(te$y - p_norm) / te$y * 100, grp, mean), 2)
#> (Intercept)   lag1_norm   lag7_norm     is_wknd 
#>       0.357       0.207       0.523      -0.346 
#>  norm_MAE norm_MAPE 
#>      8.79     15.82 
#>  Quiet 1-6   Mid 7-18 Busy 19-24 
#>      17.37      14.78      16.35 
```

Put all three models side by side against the local and raw baselines:

| Model | MAE | MAPE | Quiet 1-6 | Mid 7-18 | Busy 19-24 |
|---|---|---|---|---|---|
| Local (24 separate) | 10.47 | 18.98% | 19.07% | 18.22% | 20.40% |
| Raw global | 10.08 | 21.75% | 30.28% | 19.42% | 17.86% |
| **Normalized global** | **8.79** | **15.82%** | **17.37%** | **14.78%** | **16.35%** |

The normalized global model wins on **both** overall metrics and beats both rivals inside **every** dock-size group, while its lag weights (`lag1_norm = 0.207`, `lag7_norm = 0.523`) land close to the true `0.25` and `0.50` weights.

Read its `is_wknd` weight in plain words: `-0.346` means a weekend day drops rides by roughly **35% of that dock's own average**, whether it serves 15 riders or 180.

=== step === tryit
## Hands-on: Fit and rescale one global forecast

Below is a small 12-row pooled training table `tr` (3 real rows each from Docks 1, 8, 16, and 24). Fill in the two blanks to fit `global_fit` predicting `y_norm` from `lag1_norm`, `lag7_norm`, and `is_wknd`, then turn the prediction for `new_day` back into daily rides.

```r
# Fit one normalized global model across 4 docks, then rescale to rides
tr <- data.frame(
  station = rep(c(1, 8, 16, 24), each = 3),
  y_norm = c(1.26, 0.37, 0.30, 1.11, 0.43, 0.72, 1.49, 0.85, 0.30, 1.35, 0.39, 0.36),
  lag1_norm = c(1.26, 1.11, 0.37, 1.41, 1.08, 0.43, 1.26, 1.10, 0.85, 1.36, 1.11, 0.39),
  lag7_norm = c(1.26, 0.30, 0.59, 1.15, 0.66, 0.66, 1.31, 0.71, 0.54, 1.06, 0.47, 0.61),
  is_wknd = c(0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1)
)
new_day <- data.frame(lag1_norm = 1.1, lag7_norm = 0.9, is_wknd = 0, train_mean = 20)

global_fit <- lm(____, data = tr)
pred_rides <- predict(global_fit, newdata = new_day) * ____

round(unname(pred_rides), 2)  # drop row name
```

::check {"regex":"^(?=[\\s\\S]*\\bglobal_fit\\b)(?=[\\s\\S]*\\bpred_rides\\b)(?=[\\s\\S]*\\blm\\b)(?=[\\s\\S]*\\bpredict\\b)(?=[\\s\\S]*\\btrain_mean\\b)(?=[\\s\\S]*\\bnew_day\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*global_fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*global_fit[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_rides[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pred_rides[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_rides[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bglobal_fit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*global_fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*global_fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?y_norm[ \\t]*~[ \\t]*(?:lag1_norm[ \\t]*\\+[ \\t]*lag7_norm[ \\t]*\\+[ \\t]*is_wknd|lag1_norm[ \\t]*\\+[ \\t]*is_wknd[ \\t]*\\+[ \\t]*lag7_norm|lag7_norm[ \\t]*\\+[ \\t]*lag1_norm[ \\t]*\\+[ \\t]*is_wknd|lag7_norm[ \\t]*\\+[ \\t]*is_wknd[ \\t]*\\+[ \\t]*lag1_norm|is_wknd[ \\t]*\\+[ \\t]*lag1_norm[ \\t]*\\+[ \\t]*lag7_norm|is_wknd[ \\t]*\\+[ \\t]*lag7_norm[ \\t]*\\+[ \\t]*lag1_norm)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?tr|(?:data[ \\t]*=[ \\t]*)?tr[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?y_norm[ \\t]*~[ \\t]*(?:lag1_norm[ \\t]*\\+[ \\t]*lag7_norm[ \\t]*\\+[ \\t]*is_wknd|lag1_norm[ \\t]*\\+[ \\t]*is_wknd[ \\t]*\\+[ \\t]*lag7_norm|lag7_norm[ \\t]*\\+[ \\t]*lag1_norm[ \\t]*\\+[ \\t]*is_wknd|lag7_norm[ \\t]*\\+[ \\t]*is_wknd[ \\t]*\\+[ \\t]*lag1_norm|is_wknd[ \\t]*\\+[ \\t]*lag1_norm[ \\t]*\\+[ \\t]*lag7_norm|is_wknd[ \\t]*\\+[ \\t]*lag7_norm[ \\t]*\\+[ \\t]*lag1_norm))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_rides[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)])[ \\t]*\\*[ \\t]*new_day(?:\\$train_mean|[ \\t]*\\x5B\\x5B[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D)|new_day(?:\\$train_mean|[ \\t]*\\x5B\\x5B[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D)[ \\t]*\\*[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)]))[ \\t]*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)])[ \\t]*\\*[ \\t]*new_day(?:\\$train_mean|[ \\t]*\\x5B\\x5B[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D)|new_day(?:\\$train_mean|[ \\t]*\\x5B\\x5B[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D\\x5D|[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']train_mean[\"'][ \\t]*\\x5D)[ \\t]*\\*[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?global_fit[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_day[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! Using the normalized formula plus new_day$train_mean turns the relative forecast into 19.73 rides.", "no":"Use y_norm ~ lag1_norm + lag7_norm + is_wknd in lm(), and multiply predict() by the train_mean column from new_day (not a hardcoded number)."}
::hint Put `y_norm` on the left of `~` and add the three predictor columns with `+` on the right.
::hint Pull the station's frozen average out of `new_day` with `new_day$train_mean`.
::solution
```r
# Fit one normalized global model across 4 docks, then rescale to rides
tr <- data.frame(
  station = rep(c(1, 8, 16, 24), each = 3),
  y_norm = c(1.26, 0.37, 0.30, 1.11, 0.43, 0.72, 1.49, 0.85, 0.30, 1.35, 0.39, 0.36),
  lag1_norm = c(1.26, 1.11, 0.37, 1.41, 1.08, 0.43, 1.26, 1.10, 0.85, 1.36, 1.11, 0.39),
  lag7_norm = c(1.26, 0.30, 0.59, 1.15, 0.66, 0.66, 1.31, 0.71, 0.54, 1.06, 0.47, 0.61),
  is_wknd = c(0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1)
)
new_day <- data.frame(lag1_norm = 1.1, lag7_norm = 0.9, is_wknd = 0, train_mean = 20)

global_fit <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
pred_rides <- predict(global_fit, newdata = new_day) * new_day$train_mean

round(unname(pred_rides), 2)  # drop row name
```

=== step === concept
## Wrap the pipeline in a reusable helper

What happens nearly four months later, when every CityLoop dock has plenty of its own data? To compare training histories from **3 weeks** (`21` days) up to **16 weeks** (`112` days) without copy-pasting the simulator four times, we wrap the pipeline inside `run_sweep <- function(n_train)`.

Wrapping the code in `function(n_train)` lets us re-run the exact same train/test comparison for any history length `n_train`. An R function returns its last expression automatically (no `return()` call needed), so this helper hands back one 5-number vector for whichever `n_train` you pass in.

Run the helper on one short history (`21` days) first to verify its output:

```r
# --- Setup: helper wrapping the same 24-dock simulator ---
run_sweep <- function(n_train) {
  # 1. Simulate
  set.seed(2026)
  n_total <- n_train + 14
  tr <- NULL
  te <- NULL
  scales <- round(15 * (180 / 15)^((0:23) / 23))
  wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
  for (i in 1:24) {
    yn <- numeric(n_total)
    init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
    yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
    for (t in 8:n_total) {
      base <- ifelse(wknd[t] == 1, -0.02, 0.34)
      val <- base + 0.25 * yn[t - 1] + 0.50 * yn[t - 7]
      yn[t] <- max(0.25, val + rnorm(1, 0, 0.18))
    }
    y <- pmax(3, round(scales[i] * yn))
    idx <- 8:n_total
    tm <- mean(y[1:n_train])
    one <- data.frame(
      station = i, is_wknd = wknd[idx], y = y[idx],
      lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
      y_norm = y[idx] / tm,
      lag1_norm = y[idx - 1] / tm,
      lag7_norm = y[idx - 7] / tm
    )
    tr <- rbind(tr, one[idx <= n_train, ])
    te <- rbind(te, one[idx > n_train, ])
  }

  # 2. Fit local
  p_loc <- numeric(nrow(te))
  for (s in 1:24) {
    fit_s <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
    te_s <- te[te$station == s, ]
    p_loc[te$station == s] <- pmax(1, predict(fit_s, newdata = te_s))
  }

  # 3. Fit global
  g_fit <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
  p_g <- pmax(1, predict(g_fit, newdata = te) * te$train_mean)

  # 4. Score
  ml <- mean(abs(te$y - p_loc) / te$y) * 100
  mg <- mean(abs(te$y - p_g) / te$y) * 100
  c(
    days = n_train, rows_per_dock = n_train - 7,
    local_MAPE = round(ml, 2), global_MAPE = round(mg, 2),
    gap_pp = round(ml - mg, 2)
  )
}

# --- New step: test one short history (21 days) ---
run_sweep(21)
#>          days rows_per_dock    local_MAPE   global_MAPE        gap_pp 
#>         21.00         14.00         21.58         17.19          4.40 
```

At `21` training days (`14` usable lag rows per dock), the local models score **21.58%** MAPE while the normalized global model scores **17.19%**, saving **4.40 percentage points (pp)** (computed before rounding).

=== step === concept
## Sweep training history from 3 to 16 weeks

Now loop `lengths <- c(21, 28, 56, 112)` through `run_sweep(L)` and stack the four returned vectors into `res` with `rbind()`. Adding `rownames(res) <- NULL` clears any repeated row names so the printed matrix shows clean `[1,]` to `[4,]` row numbers:

```r
# --- Setup: same run_sweep() helper ---
run_sweep <- function(n_train) {
  # 1. Simulate
  set.seed(2026)
  n_total <- n_train + 14
  tr <- NULL
  te <- NULL
  scales <- round(15 * (180 / 15)^((0:23) / 23))
  wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
  for (i in 1:24) {
    yn <- numeric(n_total)
    init_mean <- ifelse(wknd[1:7] == 1, 0.65, 1.14)
    yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
    for (t in 8:n_total) {
      base <- ifelse(wknd[t] == 1, -0.02, 0.34)
      val <- base + 0.25 * yn[t - 1] + 0.50 * yn[t - 7]
      yn[t] <- max(0.25, val + rnorm(1, 0, 0.18))
    }
    y <- pmax(3, round(scales[i] * yn))
    idx <- 8:n_total
    tm <- mean(y[1:n_train])
    one <- data.frame(
      station = i, is_wknd = wknd[idx], y = y[idx],
      lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
      y_norm = y[idx] / tm,
      lag1_norm = y[idx - 1] / tm,
      lag7_norm = y[idx - 7] / tm
    )
    tr <- rbind(tr, one[idx <= n_train, ])
    te <- rbind(te, one[idx > n_train, ])
  }

  # 2. Fit local
  p_loc <- numeric(nrow(te))
  for (s in 1:24) {
    fit_s <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
    te_s <- te[te$station == s, ]
    p_loc[te$station == s] <- pmax(1, predict(fit_s, newdata = te_s))
  }

  # 3. Fit global
  g_fit <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
  p_g <- pmax(1, predict(g_fit, newdata = te) * te$train_mean)

  # 4. Score
  ml <- mean(abs(te$y - p_loc) / te$y) * 100
  mg <- mean(abs(te$y - p_g) / te$y) * 100
  c(
    days = n_train, rows_per_dock = n_train - 7,
    local_MAPE = round(ml, 2), global_MAPE = round(mg, 2),
    gap_pp = round(ml - mg, 2)
  )
}

# --- New step: sweep all four training history lengths ---
lengths <- c(21, 28, 56, 112)
res <- NULL
for (L in lengths) {
  res <- rbind(res, run_sweep(L))
}
rownames(res) <- NULL  # clear repeated row names
res
#>      days rows_per_dock local_MAPE global_MAPE gap_pp
#> [1,]   21            14      21.58       17.19   4.40
#> [2,]   28            21      18.98       15.82   3.16
#> [3,]   56            49      17.37       16.70   0.66
#> [4,]  112           105      16.43       16.14   0.29
```

`gap_pp` shrinks steadily from **+4.40 pp** at 3 weeks (`21` days, `14` rows/dock) down to **+0.29 pp** at 16 weeks (`112` days, `105` rows/dock), once each local model has enough history to stabilize its own weights.

Because a single random seed shifts each 14-day test window slightly (nudging `global_MAPE` from `15.82` to `16.70` at 56 days before it drops to `16.14`), focus on `gap_pp` rather than small window-to-window bumps in one curve.

=== step === widget
## Watch the global advantage shrink

Here are those four MAPE savings (`local_MAPE - global_MAPE`, computed before rounding), in **percentage points (pp)** across the four tested windows: `3`, `4`, `8`, and `16` weeks.

Toggle `bar` to compare windows side by side or `line` to see the true week-scaled drop:

::widget chart-plotter {"data":[{"x":3,"y":4.4},{"x":4,"y":3.16},{"x":8,"y":0.66},{"x":16,"y":0.29}],"geoms":["bar","line"],"x":"weeks","y":"mape_gap","code":{"bar":"ggplot(df, aes(x = factor(weeks), y = mape_gap)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Training history (weeks)\", y = \"MAPE saved (pp)\")","line":"ggplot(df, aes(x = weeks, y = mape_gap)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  scale_x_continuous(breaks = c(3, 4, 8, 16)) +\n  labs(x = \"Training history (weeks)\", y = \"MAPE saved (pp)\")"}}

Pressing Run redraws with `ggplot2` and exact week tick marks on the line axis; the modeling code uses base R.

On a true week scale, the steepest per-week drop happens right away from week 3 to week 4 (`4.40` to `3.16` pp, `-1.24` pp/week), then slows from week 4 to week 8 (`3.16` to `0.66` pp, `-0.625` pp/week) and flattens out toward week 16 (`0.29` pp).

=== step === quiz
## Check when cross-learning pays off

Fill in the three blanks to summarize when pooling helps most.

::fill-blank {"gate":true, "prompt":"Global models beat local models most strongly when individual series are ___ in history, ___ in behavior, and can learn a ___ set of lag weights.", "blanks":["short","related","shared"], "bank":["short","related","shared","unrelated","long","separate"], "ok":"Exactly right. Short histories make local models noisy, and shared structure lets pooling learn better weights across all series.", "no":"Think about what gave our 24 docks a 4.40-point gain at 3 weeks versus 0.29 points at 16 weeks, and why the docks must follow similar rhythms."}
::hint Recall whether the gap was larger at 3 weeks or 16 weeks of training data.
::hint Remember what must be true about two docks before one dock's rows can teach another dock's weights.

=== step === concept
## Meet the 6 weekend-park docks

Pooling only helps when the series you stack actually share the same behavior. In a fresh scenario (`28` training days + `14` test days), suppose the `6` busiest docks (`19` to `24`) sit beside weekend parks instead of offices: while the `18` commuter docks **drop** on Saturday and Sunday, the `6` park docks **surge** on weekends.

Here are all `6` simulator parameters for both dock types side by side:

| Parameter | Commuter docks (1-18) | Park docks (19-24) |
|---|---|---|
| `wkdy_hi` (week-1 weekday seed) | `1.14` | `0.78` |
| `wknd_hi` (week-1 weekend seed) | `0.65` | `1.55` |
| `base` (weekday / weekend offset) | `0.34` / `-0.02` | `0.18` / `0.85` |
| `w1` (`lag1` weight) | `0.25` | `0.12` |
| `w7` (`lag7` weight) | `0.50` | `0.40` |
| `sd_t` (daily noise SD) | `0.18` | `0.16` |

Next, let us simulate this mixed `24`-dock fleet and compare neighboring Docks `18` (commuter) and `19` (park).

=== step === concept
## Compare commuter Dock 18 and park Dock 19

In the simulator below, `i %in% 19:24` flags the `6` park docks (`pk = 1`) and `if (pk == 1)` switches to their parameter values from the previous table. Run it to compare average weekday versus weekend training rides for neighboring Docks `18` and `19`:

```r
# --- Setup: 18 commuter + 6 park simulation rules ---
set.seed(2026)
n_train <- 28
n_total <- 42
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
wk_avg <- matrix(NA_real_, nrow = 24, ncol = 2)
colnames(wk_avg) <- c("weekday", "weekend")
for (i in 1:24) {
  pk <- as.numeric(i %in% 19:24)
  yn <- numeric(n_total)
  wknd_hi <- if (pk == 1) 1.55 else 0.65
  wkdy_hi <- if (pk == 1) 0.78 else 1.14
  init_mean <- ifelse(wknd[1:7] == 1, wknd_hi, wkdy_hi)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- if (pk == 1) {
      ifelse(wknd[t] == 1, 0.85, 0.18)
    } else {
      ifelse(wknd[t] == 1, -0.02, 0.34)
    }
    w1 <- if (pk == 1) 0.12 else 0.25
    w7 <- if (pk == 1) 0.40 else 0.50
    sd_t <- if (pk == 1) 0.16 else 0.18
    val <- base + w1 * yn[t - 1] + w7 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, sd_t))
  }
  y <- pmax(3, round(scales[i] * yn))
  tr_y <- y[1:n_train]
  tr_w <- wknd[1:n_train]
  wk_avg[i, ] <- c(mean(tr_y[tr_w == 0]), mean(tr_y[tr_w == 1]))
}

# --- New step: compare Dock 18 vs Dock 19 ---
c(dock_18_scale = scales[18], dock_19_scale = scales[19])
round(rbind(
  commuter_18 = wk_avg[18, ],
  park_19 = wk_avg[19, ]
), 1)
#> dock_18_scale dock_19_scale 
#>            94           105 
#>             weekday weekend
#> commuter_18   116.2    63.8
#> park_19        69.1   167.5
```

Dock 18 (base scale `94`) drops from **116.2** rides on weekdays to **63.8** on weekends (about 45% lower), while neighboring Dock 19 (base scale `105`) jumps from **69.1** rides on weekdays to **167.5** on weekends (about 2.4x higher). The exact same Saturday pushes them in opposite directions.

=== step === quiz
## Predict the effect of one shared weekend slope

In this mixed fleet, `18` commuter docks drop sharply on weekends (Dock 18 dropped `45%`) while `6` park docks surge about `2.4x`. What happens if one global model forces all `24` docks to share a single `is_wknd` slope?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. One shared is_wknd slope has to compromise between negative commuter drops and positive park surges, weakening weekend predictions for both groups.", "no":"Remember that lm() estimates one shared coefficient per column across all pooled rows, so opposite weekend moves pull against each other."}
- It automatically fits a positive slope for park docks and a negative slope for commuter docks.
- One shared slope compromises between the drop and the surge, weakening weekend predictions for both groups.
- It ignores the 6 park docks completely because 18 commuter docks outnumber them.
::hint Picture taking one average of many negative weekend shifts and several large positive weekend shifts.

=== step === concept
## Fit local baselines on the mixed fleet

First, stack all `24` mixed docks (`18` commuter + `6` park) into `tr` and `te` and score the `24` separate local models on the held-out 14-day test window, both overall and on the `6` park docks alone:

```r
# --- Setup: 18 commuter + 6 park docks (same rules as previous slide) ---
set.seed(2026)
n_train <- 28
n_total <- 42
tr <- NULL
te <- NULL
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
for (i in 1:24) {
  pk <- as.numeric(i %in% 19:24)
  yn <- numeric(n_total)
  wknd_hi <- if (pk == 1) 1.55 else 0.65
  wkdy_hi <- if (pk == 1) 0.78 else 1.14
  init_mean <- ifelse(wknd[1:7] == 1, wknd_hi, wkdy_hi)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- if (pk == 1) {
      ifelse(wknd[t] == 1, 0.85, 0.18)
    } else {
      ifelse(wknd[t] == 1, -0.02, 0.34)
    }
    w1 <- if (pk == 1) 0.12 else 0.25
    w7 <- if (pk == 1) 0.40 else 0.50
    sd_t <- if (pk == 1) 0.16 else 0.18
    val <- base + w1 * yn[t - 1] + w7 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, sd_t))
  }
  y <- pmax(3, round(scales[i] * yn))
  idx <- 8:n_total
  tm <- mean(y[1:n_train])
  one <- data.frame(
    station = i, is_wknd = wknd[idx], is_park = pk, y = y[idx],
    lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
    y_norm = y[idx] / tm,
    lag1_norm = y[idx - 1] / tm,
    lag7_norm = y[idx - 7] / tm
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit and score 24 local baseline models ---
p_loc <- numeric(nrow(te))
for (s in 1:24) {
  fit_s <- lm(y ~ lag1 + lag7 + is_wknd, data = tr[tr$station == s, ])
  te_s <- te[te$station == s, ]
  p_loc[te$station == s] <- pmax(1, predict(fit_s, newdata = te_s))
}
pk <- te$is_park == 1  # TRUE for the 6 park docks
round(c(
  local_MAE = mean(abs(te$y - p_loc)),
  local_MAPE = mean(abs(te$y - p_loc) / te$y) * 100,
  park_local = mean(abs(te$y[pk] - p_loc[pk]) / te$y[pk]) * 100
), 2)
#>  local_MAE local_MAPE park_local 
#>      10.01      20.12      24.96 
```

On the mixed fleet, the `24` separate local models average **10.01 rides** MAE and **20.12%** MAPE across all docks, and **24.96%** MAPE on the `6` park docks alone.

=== step === concept
## Compare blind global against local baselines

Now fit one **blind** normalized global model (`g_blind`) on the exact same mixed fleet without telling it which docks are parks, and compare it against the local baseline numbers restated below:

```r
# --- Setup: 18 commuter + 6 park docks (same rules as previous slide) ---
set.seed(2026)
n_train <- 28
n_total <- 42
tr <- NULL
te <- NULL
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
for (i in 1:24) {
  pk <- as.numeric(i %in% 19:24)
  yn <- numeric(n_total)
  wknd_hi <- if (pk == 1) 1.55 else 0.65
  wkdy_hi <- if (pk == 1) 0.78 else 1.14
  init_mean <- ifelse(wknd[1:7] == 1, wknd_hi, wkdy_hi)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- if (pk == 1) {
      ifelse(wknd[t] == 1, 0.85, 0.18)
    } else {
      ifelse(wknd[t] == 1, -0.02, 0.34)
    }
    w1 <- if (pk == 1) 0.12 else 0.25
    w7 <- if (pk == 1) 0.40 else 0.50
    sd_t <- if (pk == 1) 0.16 else 0.18
    val <- base + w1 * yn[t - 1] + w7 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, sd_t))
  }
  y <- pmax(3, round(scales[i] * yn))
  idx <- 8:n_total
  tm <- mean(y[1:n_train])
  one <- data.frame(
    station = i, is_wknd = wknd[idx], is_park = pk, y = y[idx],
    lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
    y_norm = y[idx] / tm,
    lag1_norm = y[idx - 1] / tm,
    lag7_norm = y[idx - 7] / tm
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit and score blind global model ---
g_blind <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
p_blind <- pmax(1, predict(g_blind, newdata = te) * te$train_mean)
pk <- te$is_park == 1  # TRUE for the 6 park docks
round(c(
  blind_MAE = mean(abs(te$y - p_blind)),
  blind_MAPE = mean(abs(te$y - p_blind) / te$y) * 100,
  park_blind = mean(abs(te$y[pk] - p_blind[pk]) / te$y[pk]) * 100
), 2)
#>  blind_MAE blind_MAPE park_blind 
#>      10.67      20.57      25.80 
```

| Model | All 24 docks MAE | All 24 docks MAPE | Park docks MAPE |
|---|---|---|---|
| Local (24 separate) | 10.01 | 20.12% | 24.96% |
| Blind global | 10.67 | 20.57% | 25.80% |

The blind global model now **loses to local** on every metric: overall MAE rises from `10.01` to **10.67**, overall MAPE rises from `20.12%` to **20.57%**, and park-dock MAPE climbs from `24.96%` to **25.80%**.

=== step === concept
## Why the blind global model loses

To see why blind pooling hurt accuracy, fit separate pooled models for commuter-only (`is_park == 0`) and park-only (`is_park == 1`) docks, then set their `is_wknd` slopes next to the blind global model. Here `coef(...)[["..."]]` extracts one named slope without its label:

```r
# --- Setup: same 18 commuter + 6 weekend-park docks ---
set.seed(2026)
n_train <- 28
n_total <- 42
tr <- NULL
te <- NULL
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
for (i in 1:24) {
  pk <- as.numeric(i %in% 19:24)
  yn <- numeric(n_total)
  wknd_hi <- if (pk == 1) 1.55 else 0.65
  wkdy_hi <- if (pk == 1) 0.78 else 1.14
  init_mean <- ifelse(wknd[1:7] == 1, wknd_hi, wkdy_hi)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- if (pk == 1) {
      ifelse(wknd[t] == 1, 0.85, 0.18)
    } else {
      ifelse(wknd[t] == 1, -0.02, 0.34)
    }
    w1 <- if (pk == 1) 0.12 else 0.25
    w7 <- if (pk == 1) 0.40 else 0.50
    sd_t <- if (pk == 1) 0.16 else 0.18
    val <- base + w1 * yn[t - 1] + w7 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, sd_t))
  }
  y <- pmax(3, round(scales[i] * yn))
  idx <- 8:n_total
  tm <- mean(y[1:n_train])
  one <- data.frame(
    station = i, is_wknd = wknd[idx], is_park = pk, y = y[idx],
    lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
    y_norm = y[idx] / tm,
    lag1_norm = y[idx - 1] / tm,
    lag7_norm = y[idx - 7] / tm
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: compare commuter-only, park-only, and blind is_wknd slopes ---
g_blind <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr)
fit_c <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr[tr$is_park == 0, ])
fit_p <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd, data = tr[tr$is_park == 1, ])
round(c(
  commuter_wknd = coef(fit_c)[["is_wknd"]],
  park_wknd = coef(fit_p)[["is_wknd"]],
  blind_wknd = coef(g_blind)[["is_wknd"]]
), 3)
#> commuter_wknd     park_wknd    blind_wknd 
#>        -0.307         0.726        -0.047 
```

Commuter docks drop on weekends (`-0.307`) while park docks surge (`+0.726`). Forcing all 24 docks to share one `is_wknd` weight averages those opposite slopes together into **-0.047**, erasing the weekend signal for both groups.

=== step === quiz
## Estimate the blended weekend slope

The 18 commuter docks have weekend slope `-0.307` and the 6 park docks have weekend slope `+0.726`. If you pool all 24 docks under one shared `is_wknd` slope, where does that blended slope land?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Weighting by dock count gives (18 x (-0.307) + 6 x 0.726) / 24 = -0.049, pulled mostly toward the 18 commuter docks (right beside the fitted -0.047).", "no":"Weight each slope by how many docks have it: 18 of 24 docks are commuter (-0.307) and only 6 of 24 are park (+0.726)."}
- Near `+0.21` (a simple midpoint between the two slopes)
- Near `-0.05` (pulled mostly toward the 18 commuter docks)
- Near `+0.73` (matching the 6 busy park docks)
::hint Compute the dock-weighted average: `(18 x (-0.307) + 6 x 0.726) / 24`.

=== step === concept
## Adding an is_park interaction term

You do not have to throw away cross-learning when two known dock types behave differently. Add one series-level column, `is_park` (`1` for park docks, `0` for commuter docks), so the model can tell the two dock types apart.

Picture a simple concrete example on unit scale. Suppose commuter docks drop by `-0.30` on weekends while park docks jump by `+0.60`. To turn `-0.30` into `+0.60` for park docks only, you need one extra adjustment of `+0.90` that switches on only when **both** `is_wknd = 1` and `is_park = 1`.

In R, writing `is_wknd * is_park` inside `lm()` creates that switch by expanding automatically to `is_wknd + is_park + is_wknd:is_park`:

- `is_wknd`: the weekend shift for commuter docks (`is_park = 0`)
- `is_park`: the level shift for park docks compared with commuter docks (active on both weekdays and weekends)
- `is_wknd:is_park`: the extra weekend adjustment added only when `is_wknd = 1` and `is_park = 1`

=== step === concept
## Why is_park cancels out in the weekend shift

When you subtract a dock's weekday prediction from its weekend prediction, `is_park` appears on both days for park docks (and is `0` on both days for commuter docks). So `is_park` cancels out and leaves only the weekend shift terms:

| Dock type | `is_wknd` | `is_park` | Extra terms vs. weekday (weekend shift) | Example net shift |
|---|---|---|---|---|
| Commuter | 1 | 0 | `is_wknd` | `-0.30` |
| Park | 1 | 1 | `is_wknd + is_wknd:is_park` | `-0.30 + 0.90 = +0.60` |

That lets commuter and park docks take opposite weekend directions while all 24 docks still pool `lag1_norm` and `lag7_norm` together. Next, run this **interaction** model on the 24 mixed docks and inspect the fitted weights.

=== step === concept
## Test is_park on the 24 mixed docks

Run the code below to fit `g_feat` with `is_wknd * is_park`, inspect every fitted coefficient, and measure park-dock and overall accuracy:

```r
# --- Setup: 18 commuter + 6 weekend-park docks (docks 19-24) ---
set.seed(2026)
n_train <- 28
n_total <- 42
tr <- NULL
te <- NULL
scales <- round(15 * (180 / 15)^((0:23) / 23))
wknd <- as.numeric(rep(1:7, length.out = n_total) >= 6)
for (i in 1:24) {
  pk <- as.numeric(i %in% 19:24)
  yn <- numeric(n_total)
  wknd_hi <- if (pk == 1) 1.55 else 0.65
  wkdy_hi <- if (pk == 1) 0.78 else 1.14
  init_mean <- ifelse(wknd[1:7] == 1, wknd_hi, wkdy_hi)
  yn[1:7] <- pmax(0.25, init_mean + rnorm(7, 0, 0.16))
  for (t in 8:n_total) {
    base <- if (pk == 1) {
      ifelse(wknd[t] == 1, 0.85, 0.18)
    } else {
      ifelse(wknd[t] == 1, -0.02, 0.34)
    }
    w1 <- if (pk == 1) 0.12 else 0.25
    w7 <- if (pk == 1) 0.40 else 0.50
    sd_t <- if (pk == 1) 0.16 else 0.18
    val <- base + w1 * yn[t - 1] + w7 * yn[t - 7]
    yn[t] <- max(0.25, val + rnorm(1, 0, sd_t))
  }
  y <- pmax(3, round(scales[i] * yn))
  idx <- 8:n_total
  tm <- mean(y[1:n_train])
  one <- data.frame(
    station = i, is_wknd = wknd[idx], is_park = pk, y = y[idx],
    lag1 = y[idx - 1], lag7 = y[idx - 7], train_mean = tm,
    y_norm = y[idx] / tm,
    lag1_norm = y[idx - 1] / tm,
    lag7_norm = y[idx - 7] / tm
  )
  tr <- rbind(tr, one[idx <= n_train, ])
  te <- rbind(te, one[idx > n_train, ])
}

# --- New step: fit interaction global model and score ---
g_feat <- lm(y_norm ~ lag1_norm + lag7_norm + is_wknd * is_park, data = tr)
p_feat <- pmax(1, predict(g_feat, newdata = te) * te$train_mean)
pk <- te$is_park == 1
round(coef(g_feat), 3)
round(c(
  commuter_net = coef(g_feat)[["is_wknd"]],
  park_net = coef(g_feat)[["is_wknd"]] + coef(g_feat)[["is_wknd:is_park"]]
), 3)
round(c(
  park_feat = mean(abs(te$y[pk] - p_feat[pk]) / te$y[pk]) * 100,
  all_feat_MAPE = mean(abs(te$y - p_feat) / te$y) * 100,
  all_feat_MAE = mean(abs(te$y - p_feat))
), 2)
#>     (Intercept)       lag1_norm       lag7_norm         is_wknd         is_park 
#>           0.408           0.199           0.480          -0.350          -0.308 
#> is_wknd:is_park 
#>           0.915 
#> commuter_net     park_net 
#>       -0.350        0.566 
#>     park_feat all_feat_MAPE  all_feat_MAE 
#>         21.17         17.15          8.65 
```

The fitted slopes separate the two dock types cleanly: `is_wknd` is **-0.350** for commuter docks, and adding `is_wknd:is_park` (**0.915**) lifts park docks to a net weekend shift of **+0.566** (unrounded). Meanwhile, `is_park = -0.308` reflects the lower weekday baseline for park docks, since they are quietest Monday through Friday.

Compare the interaction model with the local and blind global baselines from before:

| Model | Park docks MAPE | All 24 docks MAPE | All 24 docks MAE |
|---|---|---|---|
| Local (24 separate) | 24.96% | 20.12% | 10.01 |
| Blind global | 25.80% | 20.57% | 10.67 |
| **Interaction global** | **21.17%** | **17.15%** | **8.65** |

It wins on every metric, cutting park-dock error from `25.80%` down to **21.17%** and overall MAPE to **17.15%**.

*(If you do not know which docks belong to each pattern, keep local models until you can label them; if you know the groups and they have completely unrelated lag weights, split them into separate pools.)*

=== step === quiz
## Diagnose each global-model case

Match each forecasting situation on the left with the diagnosis or action that fits it best.

::match {"gate":true, "prompt":"Match each situation to its takeaway:", "pairs":[["24 docks, 4 weeks each, shared pattern","Normalized global model wins clearly"],["Docks span 15 to 180 rides, raw counts","One raw intercept and shift hurt quiet docks"],["Each dock has 100+ days of clean history","Local models nearly match global"],["Opposite weekend dynamics in one pool","Add a group feature or split the pool"]], "ok":"All four nailed. Knowing when to pool, normalize, or split turns global modeling into a reliable tool rather than a blind default.", "no":"Compare each situation against what happened in the CityLoop tests: scale mismatch, history length, and mixed commuter vs park rhythms."}
::hint Recall how the raw global model treated quiet docks (1 to 6), and how the gap shrank at 112 days.

=== step === concept
## Decision guide: pool, normalize, or split

Before committing to one forecasting model across many series, run through these four symptoms:

| Symptom | Why it happens | Best fix |
|---|---|---|
| Local lag weights swing wildly across series | Too few rows per series for the number of parameters | Pool related series into one stacked global table |
| MAE looks fine, yet small-series MAPE spikes | One raw intercept or shift swamps quiet series | Divide by each series's training mean only, then rescale |
| Blind global model loses to local | Series with opposite dynamics cancel each other out | Add a series-type feature (`is_wknd * is_park`) or split pools |
| Global and local MAPE sit close together (like 0.29 pp at 112 days) | Each series already has enough history on its own | Either works; local is simpler if patterns drift apart |

Every check catches a different mistake, so keeping both MAE and MAPE (plus checking subgroups) matters just as much as the model itself.

=== step === quiz
## Pick the habits that protect a global pipeline

Select **all** practices that prevent silent errors when building a global forecasting model across many series.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Computing train_mean strictly from training days prevents test leakage, and checking subgroup MAPE catches quiet-dock damage and mixed dynamics.", "no":"Watch out for the two traps we saw: including future test days in mean() causes leakage, and averaging opposite groups blindly cancels out real signals."}
- Compute each series's `train_mean` from its training window only, never the test window.
- Include the test window in `mean()` so the normalized scale is slightly smoother.
- Check both MAPE and subgroup errors (quiet vs busy, commuter vs park), not just overall MAE.
- Pool docks with opposite weekend patterns together with zero series-level features.
::hint Remember what happened to `y_norm` during the festival surge, and why MAE hid the quiet-dock error.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Forecasting: Principles and Practice (3rd ed.), Chapter 5: The Forecaster's Toolbox](https://otexts.com/fpp3/toolbox.html)
- [Montero-Manso and Hyndman (2021), Principles and algorithms for forecasting groups of time series: Locality and globality](https://doi.org/10.1016/j.ijforecast.2021.03.004)
- [Makridakis, Spiliotis, and Assimakopoulos (2020), The M4 Competition: 100,000 time series and 61 forecasting methods](https://doi.org/10.1016/j.ijforecast.2019.04.014)
- [R documentation for lm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)

=== step === complete
## You built and audited a global model

You stacked 24 short bike-share docks into one 504-row lag table, normalized each dock strictly by its own training mean to block test leakage, and beat separate local models across every dock size (`15.82%` vs `18.98%` MAPE).

You also saw when global models flatten out (long histories at 112 days) and how a series-level feature (`is_park`) fixes opposite weekend dynamics (`20.57%` down to `17.15%` MAPE). Next, you can bring this pooled lag-table mindset into multi-model workflows using `modeltime`.
