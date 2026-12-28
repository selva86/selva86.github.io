---
title: "Time Series Foundations Lesson 1: What makes time series different"
description: "See why time-ordered observations break independence assumptions, measure lag-k autocorrelation with acf(), inspect trend and seasonality, and separate past history from a future forecast horizon."
catalog_blurb: "Measure autocorrelation, spot trend and seasonality, and split time series honestly."
post_type: "LESSON"
curriculum_id: "5.10.1"
course_id: "ts-foundations"
course_title: "Time Series Foundations"
course_lesson: "1"
course_total: "8"
course_landing: "Time-Series-Foundations-Course.html"
course_prev: ""
course_next: "Tidy-Temporal-Data-with-tsibble.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "32"
---

=== step === cover
## What makes time series different

<img src="www/lesson-scenes/What-Makes-Time-Series-Different.webp" alt="A flat commuter ferry crossing calm emerald water toward a rising boardwalk pier where one ochre plank has been lifted out of sequence" class="lesson-scene-img">

Maya coordinates the Harbor Ferry, counting daily midday riders. Over 60 straight days, her log averages `419.5` riders (SD `35.6`). Treating those 60 counts as independent draws gives a tight 95% confidence interval of `410.5` to `428.5`.

Next, she checks a simple rule for predicting daily ridership (averaging the closest known neighboring days in time) by randomly holding out 12 days to test on. The rule misses by just `17` riders on average.

Yet across repeated 60-day logs, nearly half of her 95% confidence intervals miss the true average, and when she forecasts future days ahead, her prediction error roughly doubles. Why did two textbook checks fail on one simple column of daily rider counts?

=== step === concept
## Why time order changes everything

Compare the exact same 60 midday ferry counts drawn twice below. The top chart keeps them in calendar order. The bottom chart shuffles them randomly.

<img src="www/lesson-diagrams/What-Makes-Time-Series-Different/shuffled-vs-ordered.svg" alt="Two-panel line chart comparing 60 days of midday ferry riders in true time order with multi-day high and low streaks against a shuffled copy with the same mean of 419.5 and SD of 35.6" class="lesson-diagram">

Shuffling leaves the mean (`419.5`) and standard deviation (`35.6`) untouched, yet it erases every multi-day run. When warm harbor weather arrives, busy days cluster together. When storms roll in, quiet days cluster together too.

A **time series** is a sequence of observations indexed by time where order carries information. Two textbook assumptions break the moment rows depend on their neighbors: each row is no longer a fresh independent draw, and future rows cannot be swapped with past rows.

=== step === concept
## Lining up today with yesterday

To measure how strongly neighboring days stick together, start with a tiny 6-day example slice: `398, 405, 419, 430, 424, 416`. Shift the counts down one row to line today up with yesterday.

| Day | Today | Yesterday (1 day back) |
|---|---|---|
| 1 | 398 | NA |
| 2 | 405 | 398 |
| 3 | 419 | 405 |
| 4 | 430 | 419 |
| 5 | 424 | 430 |
| 6 | 416 | 424 |

Shifting by one day gives five paired numbers (Day 1 has no day before it). That shift size is called a **lag**, and correlating a series with a lagged copy of itself is called **autocorrelation**.

In R, negative indexing drops positions from a vector: `tiny[-1]` drops Day 1, and `tiny[-length(tiny)]` drops the final day so both vectors line up with 5 paired values.

```r
# Line up today with yesterday on a 6-day ferry slice
tiny <- c(398, 405, 419, 430, 424, 416)
today <- tiny[-1]                  # drop Day 1 (Days 2 to 6)
yesterday <- tiny[-length(tiny)]   # drop Day 6 (Days 1 to 5)
round(cor(today, yesterday), 3)
#> [1] 0.661
```

That positive correlation (`0.661`) says a busy day tends to follow a busy day.

=== step === quiz
## Quick check: reading a lag-1 correlation

On Maya's 6-day slice (`398, 405, 419, 430, 424, 416`), lining today up with yesterday gave a lag-1 correlation of `+0.661`. What does that positive number tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A positive lag-1 correlation means high-rider days tend to follow high-rider days, and quiet days tend to follow quiet days.", "no":"Think about what a positive correlation between Today and Yesterday means: when Yesterday is above average, Today tends to stay above average too."}
- Ridership alternates between a busy day and a quiet day every 24 hours.
- Above-average days tend to follow above-average days, and quiet days follow quiet days.
- The 6-day slice has a mean of 0.661 riders per day.
::hint Positive correlation means both variables move in the same direction.
::hint Here the two variables are Today's count and Yesterday's count.

=== step === concept
## Computing lag-k autocorrelation with acf()

To measure several shifts at once (called **lag-k** autocorrelation, where `k` is the shift size in days), call `acf()`. Set `lag.max = 3` for lags 0 to 3 and `plot = FALSE` to skip drawing.

Because `acf()` bundles several outputs together, `$acf` pulls out the correlations (stored in a 3D grid built for multi-column series, which you can index directly like `$acf[1]`), and `as.numeric()` flattens them into a plain vector.

```r
# Compute lag-0 to lag-3 autocorrelation with acf()
tiny <- c(398, 405, 419, 430, 424, 416)
round(as.numeric(acf(tiny, lag.max = 3, plot = FALSE)$acf), 3)
#> [1]  1.000  0.461 -0.244 -0.480
```

All four values correspond to shifts of 0 to 3 days:

- `lag 0 = 1.000` (each day paired with itself)
- `lag 1 = 0.461` (neighboring days move together; why `0.461` instead of `0.661`? Next slide.)
- `lag 2 = -0.244` (two days apart)
- `lag 3 = -0.480` (negative because lag 3 pairs low early days like Day 1 `398` and Day 2 `405` with high later days like Day 4 `430` and Day 5 `424`)

=== step === concept
## Why acf() gives 0.461 while cor() gave 0.661

On the same 6-day slice (`398, 405, 419, 430, 424, 416`), `acf()` returned `0.461` at lag 1 while `cor(today, yesterday)` returned `0.661`. Both divide the sum of paired products `(today - mean) * (yesterday - mean)` by a measure of total squared spread from the mean, with two small-sample differences:

| Function | Mean subtracted | Denominator (squared gaps) | Lag-1 result |
|---|---|---|---|
| `cor()` | Separate 5-day averages of `today` and `yesterday` | Square root of multiplying the two 5-day sums of squared gaps | `0.661` |
| `acf()` | One shared 6-day average across all 6 days | Single sum of squared gaps across **all 6 days** | `0.461` |

Because `acf()` includes every day in one shared 6-day denominator (adding Day 1 beyond `today`, and Day 6 beyond `yesterday`), that extra endpoint spread shrinks lag 1 from `0.661` to `0.461` on 6 days. On a 60-day log, those two choices barely move the number.

=== step === quiz
## Predict lag 0 before running it

Using the same 6-day slice `tiny <- c(398, 405, 419, 430, 424, 416)`, predict what this expression prints.

::predict {"correct":2, "gate":true, "code":"acf(tiny, plot = FALSE)$acf[1]", "ok":"Right. R indexes from 1, so slot 1 is lag 0, which correlates every observation with itself and always equals 1.", "no":"Remember how R indexes vectors: position 1 stores lag 0 (zero days shifted), not lag 1."}
- 0 (zero shift means no comparison)
- 1 (each day matches itself with no shift)
- 0.461 (the correlation between today and yesterday)
::hint In R, vector positions start at 1, and acf() puts lag 0 in the very first slot.
::hint What is the correlation of any non-constant vector with itself?

=== step === concept
## Building Maya's 60-day sticky ferry log

Now generate Maya's 60-day midday ferry log in base R (a steady midday pattern with no day-of-week cycle). `set.seed(42)` locks the random draws so every run matches, and `numeric(n)` creates `n` zeros to fill.

Starting at `420`, a `for` loop computes each day from 75% of yesterday's gap from `420` plus one bell-curve shock from `rnorm(1, 0, 20)` (mean `0`, SD `20`).

```r
# Build Maya's 60-day sticky midday ferry log
set.seed(42)
n <- 60
midday <- numeric(n)               # start with n zeros
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
head(midday, 10)
#>  [1] 420 447 429 434 443 446 437 463 450 483
round(c(mean = mean(midday), sd = sd(midday)), 1)
#>  mean    sd
#> 419.5  35.6
```

The first 10 days climb upward from `420` to `483` with small dips instead of bouncing wildly around the mean. Across all 60 days, the log reproduces Maya's `419.5` mean and `35.6` SD.

=== step === concept
## Autocorrelation on 60 days versus a shuffled copy

Next, measure `acf()` across lags 0 to 5 on `midday`, then compare it with a randomly reshuffled copy from `sample(midday)`. Using `$acf[2]` grabs lag 1 because slot 1 holds lag 0.

```r
# Measure lag-0 to lag-5 autocorrelation and compare with a shuffle
set.seed(42)
n <- 60
midday <- numeric(n)
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
set.seed(6)
shuffled <- sample(midday)
round(as.numeric(acf(midday, lag.max = 5, plot = FALSE)$acf), 3)
#> [1] 1.000 0.757 0.580 0.452 0.334 0.214
round(as.numeric(acf(shuffled, lag.max = 1, plot = FALSE)$acf[2]), 3) # lag 1
#> [1] -0.013
```

In true calendar order, autocorrelation starts high at `0.757` (lag 1) and fades gradually across lags 2 to 5: `0.580`, `0.452`, `0.334`, and `0.214`. Once shuffled, lag 1 collapses to `-0.013`, right next to zero.

=== step === concept
## Judging real correlation against the 95% chance band

On a shuffled copy, lag 1 (`-0.013`) is tiny, yet random chance rarely hits `0.000`. To judge whether an autocorrelation value could appear by luck, compare it to the **95% chance band** of `+/- 1.96 / sqrt(n)`.

Here `1 / sqrt(n)` is the approximate standard error of a sample correlation on independent noise, and `1.96` is the standard normal 95% cutoff.

```r
# Compute the 95% chance band cutoff for 60 independent days
n <- 60
round(1.96 / sqrt(n), 3)
#> [1] 0.253
```

For `n = 60` independent days, about 95% of sample autocorrelation values land inside `+/- 0.253`.

Maya's lags 1 to 4 (`0.757`, `0.580`, `0.452`, and `0.334`) all stand cleanly above `0.253`, showing real day-to-day persistence. By contrast, lag 5 (`0.214`) and the shuffled lag 1 (`-0.013`) both sit inside `+/- 0.253`, where pure chance could explain them.

=== step === quiz
## Estimate the noise band cutoff

For an independent time series of `n = 100` days, where does the positive edge of the 95% chance band `1.96 / sqrt(n)` sit?

::slider-guess {"gate":true, "min":0.05, "max":0.60, "step":0.01, "start":0.40, "answer":0.20, "tol":0.03, "label":"Positive edge of the 95% chance band at n = 100", "unit":"", "ok":"Spot on. sqrt(100) is 10, so 1.96 / 10 = 0.196 (about 0.20). Longer series tighten the band.", "no":"Divide 1.96 by sqrt(100). Since sqrt(100) is 10, the band is smaller than 0.253 from the 60-day example."}
::hint Recall the 60-day series gave 1.96 / sqrt(60) = 0.253. Increasing n to 100 makes the band narrower.
::hint Compute sqrt(100) = 10, then divide 1.96 by 10.

=== step === concept
## How sticky days shrink your effective sample size

Now that we know Maya's lag-1 autocorrelation (0.757) is real and not luck, we can measure how many truly independent days her 60-day log actually gives her.

Maya thought she had `60` independent ferry days. With lag-1 autocorrelation `r1 = 0`, all `60` days act like `60` fresh draws. With `r1 = 0.5`, each day overlaps strongly with its neighbors, so those `60` days act like only `20` fresh draws.

For a flat, persistent series (no steady upward/downward drift or repeating weekly wave), the **effective sample size** converts `n` correlated days into an equivalent count of independent draws:

`n_eff = n * (1 - r1) / (1 + r1)`

Plugging in `r1 = 0.5` gives `60 * (1 - 0.5) / (1 + 0.5) = 60 * 0.5 / 1.5 = 20` effective days:

| Lag-1 autocorrelation (`r1`) | Calendar days (`n`) | Effective days (`n_eff`) |
|---|---|---|
| `0` | `60` | `60` |
| `0.5` | `60` | `20` |
| `0.757` | `60` | `8.3` |

Next, derive where that `(1 - r1) / (1 + r1)` fraction comes from, starting with just two days.

=== step === concept
## Variance and covariance on two days

::prose-only introduces variance, shows a concrete gap-product contrast before naming covariance, and links cov = r1 when SD = 1

To see where `(1 - r1) / (1 + r1)` comes from, start with `r1 = 0.5` and track **variance** (`SD^2`, the average squared gap from the mean), scaling each day to `SD = 1` (variance `1`).

Multiply two neighboring days' gaps from their means: echoing days pair `(+1, +1)` to give `+1` and `(-1, -1)` to give `+1`, whereas unrelated days mix in `(+1, -1)` giving `-1` and average out to `0`.

That average product of paired gaps is called **covariance**. Because `correlation = covariance / (SD1 * SD2)`, rearranging gives `cov = correlation * SD1 * SD2`. At `SD = 1`, `cov = 0.5 * 1 * 1 = 0.5` (and `0` for independent days).

=== step === concept
## Expanding a 2-day sum's variance

::prose-only expands (gap1 + gap2)^2 to show how covariance enters twice, raising 2-day variance from 2 to 3

Now add two correlated days (`SD = 1`, `cov = 0.5`) and square their combined gap from the mean:

`(gap1 + gap2)^2 = gap1^2 + gap2^2 + 2 * gap1 * gap2`

Averaging each piece turns `gap1^2` and `gap2^2` into variances (`1` each) and `gap1 * gap2` into covariance (`0.5`).

Because that cross-term appears twice (Day 1 with Day 2, and Day 2 with Day 1), the 2-day sum's variance rises from `2` to `1 + 1 + 2 * 0.5 = 3` (`1.5` per day).

=== step === quiz
## Total variance of two correlated days

Suppose two neighboring days each have variance `1` and correlate at `r1 = 0.5`. What is the total variance of their 2-day sum?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Each day contributes 1 unit of variance, and the shared echo counts once in each direction (plus 2 times 0.5), giving 1 plus 1 plus 1 equals 3.", "no":"Start with the independent variance of 1 plus 1 equals 2, then add the cross-day overlap once for Day 1 with Day 2 and once for Day 2 with Day 1."}
- 2 (overlap disappears when adding days)
- 2.5 (overlap counts once, adding 0.5)
- 3 (overlap counts both ways, adding 2 times 0.5)
::hint Two independent unit-variance days sum to variance 2.
::hint Add the correlation of 0.5 twice: once for Day 1 with Day 2, and once for Day 2 with Day 1.

=== step === concept
## How overlap fades across a long series

::prose-only fading powers of r1 and 4-term partial sums closing in on 1

In a 2-day pair, each day has one neighbor. In a 60-day series, when today keeps `0.5` of yesterday's gap and yesterday keeps `0.5` of two days ago, carryover multiplies at every step away:

- `1` day away: `0.5`
- `2` days away: `0.5 * 0.5 = 0.25`
- `3` days away: `0.5^3 = 0.125`
- `4` days away: `0.5^4 = 0.0625`

Adding those fading overlaps one lag at a time gives running totals of `0.5`, `0.75`, `0.875`, and `0.9375`, closing in on `1`.

=== step === concept
## The shrinking-sum rule triples variance

::prose-only shrinking-sum rule and two-sided variance multiplier giving 1 + 2 * 1 = 3

That series illustrates the **shrinking-sum rule**: any endless sum starting at `first` and shrinking by a constant `factor` between `0` and `1` equals `first / (1 - factor)`. Here `first = 0.5` and `factor = 0.5` give `0.5 / (1 - 0.5) = 1`.

Because each day has neighbors both backward and forward (`2` directions, unlike our 2-day pair where each day had only one neighbor), the variance multiplier per day becomes `1 + 2 * (0.5 + 0.25 + 0.125 + ...) = 1 + 2 * 1 = 3`.

Across all `n` days, that scales the sum's variance by `3`. Since the sample average is simply `sum / n`, multiplying the sum's variance by `3` multiplies the sample average's variance by `3` too.

=== step === concept
## From tripled variance to effective sample size

::prose-only connecting tripled mean variance to n / 3 and generalizing to n_eff = n * (1 - r1) / (1 + r1)

On independent draws, the sample mean's variance equals `daily variance / n`. So tripling that variance gives the exact same spread as dividing by `n / 3`: `3` times fewer independent days (`60 / 3 = 20`).

The same steps work for any positive `r1` less than `1` under this single-step carryover pattern. The fading sum `r1 + r1^2 + r1^3 + ...` starts at `first = r1` and shrinks by `factor = r1`, so the shrinking-sum rule gives `r1 / (1 - r1)`.

That makes the variance multiplier `1 + 2 * r1 / (1 - r1)`. Putting both terms over `1 - r1` turns it into `(1 - r1 + 2 * r1) / (1 - r1) = (1 + r1) / (1 - r1)`.

Finally, dividing `n` by that multiplier flips the fraction to give `n_eff = n * (1 - r1) / (1 + r1)`. Check `r1 = 0.5`: `60 * (1 - 0.5) / (1 + 0.5) = 20`.

=== step === quiz
## Effective sample size when variance triples

Suppose positive carryover multiplies the sample mean's variance by `3` on a `60`-day ferry log. How many independent days (`n_eff`) give the same mean variance?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Because the mean variance on independent draws is daily variance divided by n, tripling that variance matches 60 / 3 = 20 independent days.", "no":"Tripling the sample mean's variance lowers the equivalent count of independent days instead of raising it. Divide 60 by 3."}
- 180 independent days
- 60 independent days
- 20 independent days
::hint More variance means less precision, so effective sample size must be smaller than 60.
::hint Divide the 60 calendar days by the variance multiplier of 3.

=== step === concept
## Widening Maya's 95% confidence interval

Plugging Maya's `r1 = 0.757` into the formula reduces her 60 days to `n_eff = 8.3`. Swap `n` for `n_eff` inside `SD / sqrt(n)` in base R to see how wide her 95% confidence interval really needs to be.

```r
# Compare naive SE and CI against effective sample size n_eff
set.seed(42)
n <- 60
midday <- numeric(n)
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
r1 <- as.numeric(acf(midday, plot = FALSE)$acf[2])
n_eff <- n * (1 - r1) / (1 + r1)
se_naive <- sd(midday) / sqrt(n)
se_eff <- sd(midday) / sqrt(n_eff)
m <- mean(midday)
round(c(mean = m, sd = sd(midday), n_eff = n_eff), 1)
#>  mean    sd n_eff
#> 419.5  35.6   8.3
round(c(naive_lo = m - 1.96 * se_naive, naive_hi = m + 1.96 * se_naive), 1)
#> naive_lo naive_hi
#>    410.5    428.5
round(c(eff_lo = m - 1.96 * se_eff, eff_hi = m + 1.96 * se_eff), 1)
#> eff_lo eff_hi
#>  395.3  443.7
```

Maya's 60 correlated days carry only `8.3` independent days of information. Using `n_eff` widens her 95% interval from `410.5-428.5` (width `18.0`) to `395.3-443.7` (width `48.4`, `2.7x` wider).

=== step === tryit
## Compute lag-1 autocorrelation and n_eff in R

Maya also tracks a 40-day morning crossing (`morning`). Fill the two blanks to extract its lag-1 autocorrelation into `r1` using `acf()`, then compute its effective sample size `n_eff`.

```r
# Compute lag-1 autocorrelation and effective sample size
set.seed(11)
n <- 40
morning <- numeric(n)
morning[1] <- 310
for (t in 2:n) morning[t] <- 310 + 0.65 * (morning[t - 1] - 310) + rnorm(1, 0, 15)
morning <- round(morning)

r1 <- as.numeric(acf(morning, plot = FALSE)$acf[____])
n_eff <- ____
round(c(r1 = r1, n_eff = n_eff), 2)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r1|n_eff)[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:n_eff[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\br1\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r1[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r1[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)[ \\t]*,[ \\t]*){0,2}(?:x[ \\t]*=[ \\t]*)?morning[ \\t]*(?:(?:,[ \\t]*[1-9][0-9]*L?(?:[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27))){0,2}|(?:,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)){1,3})[ \\t]*)?[)][ \\t]*\\$acf(?:[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D)[ \\t]*[)]|[ \\t]*[)][ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D))|(?:stats::)?acf[ \\t]*[(][ \\t]*(?:(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)[ \\t]*,[ \\t]*){0,2}(?:x[ \\t]*=[ \\t]*)?morning[ \\t]*(?:(?:,[ \\t]*[1-9][0-9]*L?(?:[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27))){0,2}|(?:,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)){1,3})[ \\t]*)?[)][ \\t]*\\$acf[ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D)(?:[ \\t]*\\|>[ \\t]*(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*[)])?|[(][ \\t]*(?:stats::)?acf[ \\t]*[(][ \\t]*(?:(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)[ \\t]*,[ \\t]*){0,2}(?:x[ \\t]*=[ \\t]*)?morning[ \\t]*(?:(?:,[ \\t]*[1-9][0-9]*L?(?:[ \\t]*,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27))){0,2}|(?:,[ \\t]*(?:plot[ \\t]*=[ \\t]*(?:FALSE|F)|type[ \\t]*=[ \\t]*(?:\\x22correlation\\x22|\\x27correlation\\x27)|lag\\.max[ \\t]*=[ \\t]*[1-9][0-9]*L?)){1,3})[ \\t]*)?[)][ \\t]*\\$acf[ \\t]*\\|>[ \\t]*(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*[)][ \\t]*[)][ \\t]*(?:\\x5B[ \\t]*2L?(?:[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*1L?)?[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*2L?[ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_eff[ \\t]*(?:<-|=)[ \\t]*(?:(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)])[ \\t]*(?:\\*\\s*(?:[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*[)])|/\\s*[(][ \\t]*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*[)]|/\\s*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*\\*\\s*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)])|[(][ \\t]*(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)])[ \\t]*/\\s*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*[)][ \\t]*\\*\\s*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)]|[(][ \\t]*(?:(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)])[ \\t]*\\*\\s*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)]|[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*\\*\\s*(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)]))[ \\t]*[)][ \\t]*/\\s*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)]|[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*\\*\\s*(?:(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)])[ \\t]*/\\s*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)]|[(][ \\t]*(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)])[ \\t]*/\\s*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*[)])|(?:[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:1\\.0|1L?)[ \\t]*-[ \\t]*r1[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:(?:1\\.0|1L?)[ \\t]*\\+[ \\t]*r1|r1[ \\t]*\\+[ \\t]*(?:1\\.0|1L?))[ \\t]*[)][ \\t]*[)])[ \\t]*\\*\\s*(?:n|40(?:\\.0)?|40L|(?:base::)?length[ \\t]*[(][ \\t]*morning[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. With r1 = 0.52, those 40 morning sailings carry only 12.62 effective independent days.","no":"Check both blanks: index 2 grabs lag 1 (because index 1 is lag 0), and n_eff multiplies n by (1 - r1) / (1 + r1)."}
::hint Slot 1 in $acf is lag 0 (always 1), so lag 1 sits at slot 2.
::hint Multiply n by (1 - r1) / (1 + r1) to compute n_eff.
::solution
```r
# Compute lag-1 autocorrelation and effective sample size
set.seed(11)
n <- 40
morning <- numeric(n)
morning[1] <- 310
for (t in 2:n) morning[t] <- 310 + 0.65 * (morning[t - 1] - 310) + rnorm(1, 0, 15)
morning <- round(morning)

r1 <- as.numeric(acf(morning, plot = FALSE)$acf[2])
n_eff <- n * (1 - r1) / (1 + r1)
round(c(r1 = r1, n_eff = n_eff), 2)
#>    r1 n_eff
#>  0.52 12.62
```

=== step === concept
## Setting up a fair simulation check

::prose-only defining coverage rate and fair simulation setup before the variance table and R code

Returning to Maya's 60-day `midday` log, one 60-day draw cannot tell you how often the naive interval misses the true long-run mean (`420`). Repeating the summer measures the **coverage rate**: the share of 95% intervals containing `420`.

Each simulated summer compares a sticky series (`y`) against independent and identically distributed draws (`z`, labeled `iid`) from a bell-shaped normal distribution with the same mean (`420`) and long-run daily spread as `y` (computed next).

Starting Day 1 of `y` randomly around `420` (matching the series' long-run spread) keeps early sticky days from hugging `420` artificially.

=== step === concept
## Why echoing shocks add up to 914.3

Maya's 60-day generator carries `phi = 0.75` (75% of yesterday's gap) and adds a fresh daily shock with SD `sig_step = 20`. Because independent random shocks partly cancel each other, their raw SDs do not simply add (`20 + 15 + 11.25` would be too large); instead their squared SDs (variances) add:

- Today's fresh shock: `20^2 = 400`
- Yesterday's echo: `(0.75 * 20)^2 = 225`
- Two days ago: `(0.75^2 * 20)^2 = 126.6`

Each term shrinks by the constant factor `0.75^2 = 0.5625`, forming the sum `400 + 225 + 126.6 + ...`.

Unlike earlier, where we summed cross-day correlation (`r1^k`) between separate days, here we sum past shock echoes inside a single day, so each echo from `k` days ago is squared (`phi^(2k)`).

Using the same shrinking-sum rule (`first / (1 - factor)` for `factor` less than `1`), plugging in `400` and `0.5625` gives `400 / (1 - 0.5625) = 914.3`.

=== step === concept
## Matching the long-run daily spread

Taking the square root of `914.3` gives `sqrt(914.3) = 30.24` riders, which is the true long-run daily SD of this rule (Maya's single 60-day draw happened to have sample SD `35.6`).

In general, taking the square root of `sig_step^2 / (1 - phi^2)` gives `sig_all = sig_step / sqrt(1 - phi^2)`. Setting `z`'s daily SD to `30.24` matches both series' long-run spread so any coverage drop comes purely from autocorrelation:

| Series | Dependence | Daily shock SD | Overall daily SD |
|---|---|---|---|
| `y` (sticky) | `phi = 0.75` | `sig_step = 20` | `sig_all = 30.24` |
| `z` (`iid`) | `0` (independent) | `30.24` | `sig_all = 30.24` |

=== step === quiz
## Why scale independent draws to 30.24?

In the simulation, the sticky series `y` uses daily shock SD `20`, while the independent series `z` draws directly from SD `sig_all = 30.24`. Why not give `z` SD `20` too?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Matching both overall daily spreads to 30.24 isolates autocorrelation, so any coverage gap comes strictly from sticky order and not from wider noise.", "no":"Think about what a fair comparison holds constant: sticky shocks echo across days, raising the overall SD of y from 20 to 30.24."}
- Independent draws automatically shrink over time unless SD starts larger than 20.
- Matching both overall daily spreads to 30.24 ensures the coverage gap comes purely from autocorrelation, not larger spread.
- Setting SD to 30.24 forces z to stay centered at exactly 420 on every single 60-day draw.
::hint Compare the shock SD (20) with the long-run daily SD of y (30.24) once echoing shocks accumulate.
::hint A fair comparison changes only day-to-day dependence, keeping total daily spread equal for y and z.

=== step === concept
## Safeguarding n_eff on small samples

Before running a simulation, guard against noisy edge cases on small 60-day draws:

| Raw sample `r1` | Unclamped `n_eff` | What goes wrong |
|---|---|---|
| `-0.10` | `73.3` (`> 60`) | Treats 60 days as more than 60 independent draws |
| `1.00` | `0.0` | Causes division by zero inside `sd(y) / sqrt(n_eff)` |

In R, `r1 <- max(0, min(0.95, ...))` clamps raw sample `r1` into `[0, 0.95]`. Flooring `r1` at `0` prevents `n_eff > 60` on negative random noise, while capping `r1` at `0.95` keeps `n_eff` at `1.54` or higher (at `r1 = 0.95`) so `sd(y) / sqrt(n_eff)` never divides by zero.

=== step === quiz
## Why clamp sample r1 inside [0, 0.95]?

Before plugging sample `r1` into `n_eff = n * (1 - r1) / (1 + r1)` across 1,000 simulated 60-day runs, why does the code cap `r1` at `0.95`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. If sample r1 reached 1.00, n_eff would drop to 0 and sd(y) / sqrt(n_eff) would divide by zero.", "no":"Plug r1 = 1.00 into n times (1 - r1) / (1 + r1): the numerator becomes zero, which breaks sd(y) / sqrt(n_eff)."}
- Because R's acf() function throws an error whenever r1 exceeds 0.95.
- To keep n_eff positive (at least 1.54) so sd(y) / sqrt(n_eff) never divides by zero.
- To force the effective sample size to stay close to 60 on every simulated run.
::hint Check the second row of the edge-case table: what happens to `n_eff` when `r1 = 1.00`?
::hint Once `n_eff = 0`, what happens inside `sd(y) / sqrt(n_eff)`?

=== step === concept
## Generating one simulated 60-day draw

Now generate one simulated 60-day sticky draw (`y`), plus the independent comparison series (`z`) for the interval check next, and inspect `y`'s summary using that clamped `r1` safeguard.

```r
# Generate one 60-day sticky draw and an independent comparison draw
set.seed(123)
n <- 60
phi <- 0.75
sig_step <- 20
sig_all <- sig_step / sqrt(1 - phi^2)
y <- numeric(n)
y[1] <- rnorm(1, 420, sig_all)
for (t in 2:n) y[t] <- 420 + phi * (y[t - 1] - 420) + rnorm(1, 0, sig_step)
r1 <- max(0, min(0.95, as.numeric(acf(y, plot = FALSE)$acf[2]))) # clamp r1 to [0, 0.95]
n_eff <- n * (1 - r1) / (1 + r1)
z <- rnorm(n, 420, sig_all)
round(c(y_mean = mean(y), r1 = r1, n_eff = n_eff, sig_all = sig_all), 2)
#>  y_mean      r1   n_eff sig_all
#>  424.19    0.69   11.05   30.24
```

In this draw, `y_mean` is `424.19`, `sig_all` is `30.24`, and sample `r1` is `0.69`. For this carryover generator, the true long-run lag-1 autocorrelation equals `phi` (`0.75`), because each day inherits `phi` of yesterday's gap plus an unrelated fresh shock.

Using `phi = 0.75` gives a true effective sample size of `60 * (1 - 0.75) / (1 + 0.75) = 8.57`. Because this sample's `r1` sits slightly below `0.75`, `n_eff` lands higher at `11.05`, compared with `8.3` on Maya's log.

=== step === concept
## Checking whether three intervals trap 420

Rebuild the exact same `set.seed(123)` draws below, compute both half-widths (`naive_margin` and `eff_margin`), and test whether each 95% interval traps `420`.

```r
# Check whether all three 95% intervals trap the true mean 420
set.seed(123)
n <- 60; phi <- 0.75; sig_step <- 20
sig_all <- sig_step / sqrt(1 - phi^2)
y <- c(rnorm(1, 420, sig_all), numeric(n - 1))
for (t in 2:n) y[t] <- 420 + phi * (y[t - 1] - 420) + rnorm(1, 0, sig_step)
r1 <- max(0, min(0.95, as.numeric(acf(y, plot = FALSE)$acf[2])))
n_eff <- n * (1 - r1) / (1 + r1)
z <- rnorm(n, 420, sig_all)
naive_margin <- 1.96 * sd(y) / sqrt(n)
eff_margin <- 1.96 * sd(y) / sqrt(n_eff)
round(c(naive_margin = naive_margin, eff_margin = eff_margin), 2)
#> naive_margin   eff_margin
#>         6.39        14.89
c(iid = abs(mean(z) - 420) <= 1.96 * sd(z) / sqrt(n),
  sticky_naive = abs(mean(y) - 420) <= naive_margin,
  sticky_eff = abs(mean(y) - 420) <= eff_margin)
#>          iid sticky_naive   sticky_eff
#>         TRUE         TRUE         TRUE
```

The check `abs(mean(...) - 420) <= margin` tests whether `420` sits inside each 95% interval. On this draw, `mean(y)` is `424.19`, so `abs(424.19 - 420) = 4.19` stays inside both `naive_margin` (`6.39`) and `eff_margin` (`14.89`).

All three checks return `TRUE`, which shows why one lucky summer hides how often naive intervals miss.

=== step === concept
## Watching naive intervals fail over 1,000 runs

Now wrap that exact 60-day check inside `replicate(1000, ...)` to measure coverage across 1,000 simulated summers.

```r
# Check 95% CI coverage over 1,000 simulated 60-day series
set.seed(123)
n <- 60
phi <- 0.75
sig_step <- 20
sig_all <- sig_step / sqrt(1 - phi^2)
# replicate() stacks each run as one column of a 3-row matrix
hits <- replicate(1000, {
  y <- numeric(n)
  y[1] <- rnorm(1, 420, sig_all)
  for (t in 2:n) y[t] <- 420 + phi * (y[t - 1] - 420) + rnorm(1, 0, sig_step)
  r1 <- max(0, min(0.95, as.numeric(acf(y, plot = FALSE)$acf[2])))
  n_eff <- n * (1 - r1) / (1 + r1)
  z <- rnorm(n, 420, sig_all)
  c(iid = abs(mean(z) - 420) <= 1.96 * sd(z) / sqrt(n),
    sticky_naive = abs(mean(y) - 420) <= 1.96 * sd(y) / sqrt(n),
    sticky_eff = abs(mean(y) - 420) <= 1.96 * sd(y) / sqrt(n_eff))
})
# rowMeans() averages each row across 1,000 columns (TRUE = 1, FALSE = 0)
round(100 * rowMeans(hits), 1)
#>          iid sticky_naive   sticky_eff
#>         94.9         54.0         88.8
```

On truly independent days (`iid`), the naive 95% interval hits `94.9%` of the time, right on target. On sticky days (`phi = 0.75`), the naive interval (`sticky_naive`) collapses to `54.0%`, missing almost half the time.

Swapping `n` for `n_eff` (`sticky_eff`) jumps coverage back up to `88.8%`. It stops slightly short of `95%` because estimating `r1` from just 60 days tends to underestimate persistence slightly and adds uncertainty of its own.

=== step === quiz
## Why naive intervals dropped to 54.0%

In the 1,000-run simulation, independent draws (`iid`) trapped `420` in `94.9%` of runs, while `sticky_naive` dropped to `54.0%`. What caused that drop?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Naive SD / sqrt(60) ignores day-to-day carryover, making each 95% interval far too narrow to trap 420 reliably.", "no":"Compare how each interval scales uncertainty: sticky days repeat information, so dividing SD by sqrt(60) understates the real spread of the mean."}
- Matching sig_all to 30.24 made the independent series artificially wider than y.
- Naive SD / sqrt(60) ignores day-to-day carryover, making the intervals far too narrow.
- Clamping r1 between 0 and 0.95 threw away the runs that should have hit 420.
::hint Both y and z share the same long-run daily SD of 30.24.
::hint Ask whether 60 correlated days carry 60 fresh draws of information.

=== step === widget
## Dial up autocorrelation and watch coverage fall

The same `n_eff` shrinkage breaks confidence intervals for a straight trend line's slope (which you will fit with `lm()` shortly). When neighboring days stick together, the slope gets fewer independent pieces of evidence, so its 95% interval becomes too narrow.

The widget simulates 60-day series with a real upward trend plus autocorrelated noise, so baseline R-squared (the share of variation explained by the straight line) starts at `0.505` even at `phi = 0.00`. Drag `phi` from `0.00` to `0.92` and watch slope interval coverage fall while R-squared climbs.

::widget assumption-dial {"assumption":"autocorrelation","levels":6,"start":0,"sims":600,"bars":20}

At `phi = 0.00`, slope interval coverage sits right near 95% (`96.3%`). Drag to `phi = 0.92` and coverage crashes to `30.7%`: the widget reports true slope spread (standard error) roughly `5.0` times wider than the naive standard error, making intervals `5.0` times too narrow.

Meanwhile, R-squared climbs from `0.505` to `0.623`. Across just 60 days, a slow persistent wander tilts the fitted straight line along with it, making the line appear to explain more variation than it really does.

=== step === quiz
## Check the effective sample size trade-off

Fill both blanks to state the core consequence of positive lag-1 autocorrelation.

::fill-blank {"gate":true, "prompt":"When positive lag-1 autocorrelation rises, the effective sample size ___ and a naive 95% confidence interval becomes too ___.", "blanks":["shrinks","narrow"], "bank":["shrinks","grows","narrow","wide"], "ok":"Exactly. Each day repeats part of the day before, so n_eff shrinks and the textbook SE / interval ends up too narrow.", "no":"Think of repeated weather streaks: 60 sticky days carry fewer fresh draws, which makes SD / sqrt(60) smaller than the true uncertainty."}
::hint When yesterday predicts today, each new day brings less fresh information.
::hint Dividing SD by sqrt(60) instead of a smaller sqrt(n_eff) makes the interval width smaller or larger?

=== step === concept
## Spotting trend, seasonality, and noise across a 56-day log

Maya's midday log only had sticky day-to-day persistence, which is why `n_eff` worked there. Before solving her second mystery (why forecast error doubled), look at a second Harbor Ferry log spanning eight full weeks (`56` days) where steady growth and repeating weekends also appear.

<img src="www/lesson-diagrams/What-Makes-Time-Series-Different/ferry-structure-and-acf.svg" alt="Two-panel chart showing 56 daily Harbor Ferry counts with an upward trend of 1.48 riders per day, repeating weekend dips, a vertical cutoff at Day 42 separating past history from the 14 future days to forecast, and matching ACF bars peaking at lags 7, 14, and 21" class="lesson-diagram">

- **Trend:** A steady long-run drift upward or downward. Here a straight line across the 56 observed days climbs by about `1.48` riders per day as new apartments open near the dock.
- **Seasonality:** A repeating pattern locked to a fixed calendar period. Here Mondays through Fridays pack the boats while Saturdays and Sundays drop sharply every 7 days.
- **Noise (irregular bumps):** Leftover day-to-day wiggles after trend and the weekly dip explain why Mondays never sit on an exact straight line. Noise can be independent luck ("pure noise" with near-zero ACF) or sticky weather streaks like the leftover noise in this log.

=== step === concept
## Reading weekly ACF peaks and the Day 42 cutoff

Look at the bottom ACF panel and the vertical dashed cutoff on the same 56-day chart below.

<img src="www/lesson-diagrams/What-Makes-Time-Series-Different/ferry-structure-and-acf.svg" alt="Two-panel chart showing 56 daily Harbor Ferry counts with an upward trend of 1.48 riders per day, repeating weekend dips, a vertical cutoff at Day 42 separating past history from the 14 future days to forecast, and matching ACF bars peaking at lags 7, 14, and 21" class="lesson-diagram">

The repeating weekly cycle lights up tall emerald peaks at lags **7** (`0.846`), **14** (`0.699`), and **21** (`0.533`) instead of dropping to zero like pure noise.

Each weekly peak steps down mainly because `acf()` keeps the full 56-day denominator even though lags 7, 14, and 21 share fewer overlapping pairs (`49`, `42`, and `35`).

Upward drift adds a smaller extra drop: early Days 1 to 28 sit mostly below the 56-day average while late Days 29 to 56 sit mostly above it, so a 21-day shift pairs more below-average early days with above-average late days (negative products), pulling correlation down slightly more than a 7-day shift.

The dashed vertical line at Day 42 previews our upcoming chronological cutoff: everything through Day 42 is past history, and Days 43 to 56 are the 14 future days to forecast.

=== step === quiz
## Quick check: reading a weekly cycle on the ACF

On a daily ferry log with a repeating 7-day weekday/weekend cycle, which lags light up as tall positive peaks on the ACF plot?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A repeating 7-day cycle pairs Mondays with Mondays and Sundays with Sundays every 7 days, creating tall peaks at lags 7, 14, and 21.", "no":"A weekly cycle repeats every 7 days, so observations match strongest at multiples of 7."}
- Lags 1, 2, and 3 only
- Lags 7, 14, and 21 (multiples of 7)
- Only lag 0, while all other lags sit at zero
::hint Count how many days separate one Monday from the next Monday, and two weeks after that.

=== step === concept
## Building the 56-day log and comparing weeks

To inspect Maya's 8-week ferry log in base R, we build `daily` from a `340` baseline, drift `2.5 * days` (which a straight line fits flatter at `1.48`/day on this window, shown next), a weekday pattern, and sticky error (`err`).

Calling `rep(..., 8)` repeats the 7-day adjustment across 8 weeks: Mon to Fri add `+45` to `+70`, while Sat and Sun drop by `130` and `165`.

```r
# Build the 56-day ferry log and compare Week 1 against Week 8
set.seed(101)
days <- 1:56
err <- numeric(56)
err[1] <- rnorm(1, 0, 14)
for (t in 2:56) err[t] <- 0.7 * err[t - 1] + rnorm(1, 0, 14)
daily <- round(340 + 2.5 * days + rep(c(55, 65, 70, 60, 45, -130, -165), 8) + err)
round(c(week1 = mean(daily[1:7]), week8 = mean(daily[50:56])), 1)
#> week1 week8
#> 355.3 448.6
```

Weekly averages climb from `355.3` riders in Week 1 (`daily[1:7]`) to `448.6` in Week 8 (`daily[50:56]`), a gain of `93.3` riders per day across seven weeks.

=== step === concept
## Fitting the straight-line trend slope

Next, measure that climb as a single daily slope using `lm(daily ~ days)`, where `~` means "modeled as a function of". Because `coef()` puts the intercept in `[1]` and the slope in `[2]`, we grab `[2]` and call `unname()` to print a plain number.

```r
# Fit a straight-line trend slope across all 56 days
set.seed(101)
days <- 1:56
err <- numeric(56)
err[1] <- rnorm(1, 0, 14)
for (t in 2:56) err[t] <- 0.7 * err[t - 1] + rnorm(1, 0, 14)
daily <- round(340 + 2.5 * days + rep(c(55, 65, 70, 60, 45, -130, -165), 8) + err)
round(unname(coef(lm(daily ~ days))[2]), 2)
#> [1] 1.48
```

The fitted line slopes upward at `1.48` riders/day instead of the generator's `+2.50` because this fixed 56-day window starts on a busy Monday (`+55`) and ends on a quiet Sunday (`-165`), pulling the straight line flatter alongside sticky noise.

=== step === quiz
## Why is the fitted slope 1.48 instead of 2.50?

The code builds `daily` with a true upward drift of `+2.50` riders per day, yet `lm(daily ~ days)` prints `1.48`. What pulled the straight line flatter?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Starting on a busy Monday (+55) and ending on a quiet Sunday (-165), combined with sticky noise, tilts the straight line flatter.", "no":"Look at the endpoints of the 56-day window: Day 1 gets a +55 Monday boost while Day 56 gets a -165 Sunday drop."}
- Starting on a busy Monday (+55) and ending on a quiet Sunday (-165), plus sticky noise, tilts the line down.
- Calling unname() drops the intercept and shrinks the slope estimate mechanically.
- Repeating the 7-day cycle 8 times cuts the true daily drift almost in half.
::hint Day 1 is a Monday (+55 adjustment) and Day 56 is a Sunday (-165 adjustment).
::hint A straight line fitted without weekday terms gets tilted by high starts and low finishes.

=== step === concept
## Measuring weekday seasonality with tapply()

Next, check the repeating 7-day cycle on the same `daily` vector. We label each day with `factor()` so weekdays stay in calendar order (instead of alphabetical order like `Fri, Mon, Sat`), then call `tapply()` to compute one average per weekday group.

```r
# Compute average ridership for each weekday in calendar order
set.seed(101)
days <- 1:56
err <- numeric(56)
err[1] <- rnorm(1, 0, 14)
for (t in 2:56) err[t] <- 0.7 * err[t - 1] + rnorm(1, 0, 14)
daily <- round(340 + 2.5 * days + rep(c(55, 65, 70, 60, 45, -130, -165), 8) + err)
wk <- factor(rep(c("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"), 8),
             levels = c("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"))
round(tapply(daily, wk, mean), 1)
#>   Mon   Tue   Wed   Thu   Fri   Sat   Sun
#> 450.2 465.5 469.9 467.0 452.1 280.8 249.0
```

Monday through Friday pack the boats between `450.2` and `469.9` riders on average, while weekends drop by roughly 200 riders to `280.8` on Saturday and `249.0` on Sunday. That sharp, repeating 7-day drop is seasonality.

=== step === quiz
## Separate trend from seasonality

On Maya's 56-day log, Week 1 averages `355.3` riders while Week 8 averages `448.6`. Across those same 56 days, Wednesday averages `469.9` while Sunday averages `249.0`. Which label fits each pattern?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. A steady multi-week climb is trend, while a repeating 7-day gap between Wednesdays and Sundays is seasonality.", "no":"Match each clue to its shape: one drifts steadily upward across weeks, while the other repeats on a fixed 7-day calendar cycle."}
- Week 1 to Week 8 climb is trend; weekday-to-weekend drop is seasonality.
- Week 1 to Week 8 climb is seasonality; weekday-to-weekend drop is trend.
- Both gaps come from independent daily noise around a flat average.
::hint Seasonality locks to a repeating calendar period such as 7 days.
::hint Trend describes a steady long-run drift upward or downward over time.

=== step === concept
## Reading weekly spikes in acf()

Now run `acf()` out to lag 21 on the same 56-day `daily` series to see how the weekly cycle shows up across lags.

```r
# Inspect ACF lags across three weeks of daily ferry counts
set.seed(101)
days <- 1:56
err <- numeric(56)
err[1] <- rnorm(1, 0, 14)
for (t in 2:56) err[t] <- 0.7 * err[t - 1] + rnorm(1, 0, 14)
daily <- round(340 + 2.5 * days + rep(c(55, 65, 70, 60, 45, -130, -165), 8) + err)
a <- as.numeric(acf(daily, lag.max = 21, plot = FALSE)$acf)
# R indexes from 1, so lag k sits at slot a[k + 1]
round(c(lag0 = a[1], lag1 = a[2], lag3 = a[4], lag4 = a[5], lag7 = a[8], lag14 = a[15], lag21 = a[22]), 3)
#>   lag0   lag1   lag3   lag4   lag7  lag14  lag21
#>  1.000  0.426 -0.330 -0.348  0.846  0.699  0.533
```

Lag 0 is `1.000` (each day paired with itself), and lag 1 stays positive (`0.426`) because neighboring days share sticky weather and weekday levels. Notice the strong **negative** bars at lags 3 (`-0.330`) and 4 (`-0.348`): shifting by 3 or 4 days pairs busy weekdays against quiet weekends.

At whole-week shifts, weekdays align back with weekdays and weekends with weekends, creating tall weekly peaks at lags 7 (`0.846`), 14 (`0.699`), and 21 (`0.533`).

Those peaks step down mainly because `acf()` keeps all 56 days in the denominator across fewer overlapping pairs (`49`, `42`, `35`), with wider shifts under upward drift pairing more below-average early days with above-average late days.

Without a sharp weekly drop, a steady upward trend keeps early days below average and late days above it. Shifting by 1 to 4 days still pairs low with low and high with high, creating high, slowly falling positive ACF bars (here, weekend dips overpower drift at lags 3 and 4).

=== step === quiz
## Match each ACF clue to its pattern

Pair each ACF observation with the time-series behavior that produces it.

::match {"gate":true, "prompt":"Match each ACF observation on the left to its meaning on the right.", "pairs":[["Lag 0 equals 1.000","Every series matches itself with no shift"],["High bars slowly falling at lags 1, 2, 3, 4","Persistent streak or upward trend"],["Repeating peaks at lags 7, 14, and 21","Weekly seasonality in daily counts"],["All lags from 1 onward inside +/- 1.96 / sqrt(n)","Indistinguishable from independent noise"]], "ok":"All four matched. ACF plots read like quick diagnostics for persistence, drift, and repeating calendar cycles.", "no":"Focus on the calendar distance each lag compares: 0 is itself, 1 to 4 are nearby days, and 7, 14, 21 are whole weeks apart."}
::hint Multiples of 7 days point to a pattern that repeats every week.
::hint When bars stay inside +/- 1.96 / sqrt(n), chance alone explains them.

=== step === concept
## How nearest-neighbor splits leak the future

Now solve Maya's second mystery from the opening puzzle. When you randomly split a 60-day series into 48 training days and 12 test days, a held-out day like Day 22 usually has Days 21 and 23 sitting right inside the training set.

A nearest-neighbor rule predicts each test day by averaging the closest known training day(s) in time. On a random split, it peeks at **tomorrow** to predict **today**, a shortcut called **data leakage from the future**.

From Maya's 60-day midday log:

| Split type | Example test day | Closest known training day(s) | Prediction rule |
|---|---|---|---|
| Random 48/12 | Day 22 (`388` riders) | Day 21 (`385`) and Day 23 (`360`) | Averages past and future neighbors (`372.5`) |
| Chronological | Day 46 (`375` riders) | Day 45 (`396`) only | Carries Day 45 forward (`396`) |

A **chronological split** stops leakage by keeping every training date strictly before every test date. Notice the unifying rule: carrying Day 45 forward across Days 46 to 60 is the exact same nearest-neighbor rule once all future days are removed.

=== step === concept
## Scoring a random split with MAE

First, score the random 48/12 split using **mean absolute error (MAE)**: the average miss size ignoring direction (for example, misses of `-10` and `+20` riders average `(10 + 20) / 2 = 15`).

Drawing `te` from `2:59` keeps Days `1` and `60` inside training so every test day has at least one training day both before and after it. Then `setdiff(1:n, te)` collects the remaining 48 training days in `tr`.

Inside the loop, `seq_along(te)` walks through positions `1` to `12`. Then `nearest <- tr[dists == min(dists)]` picks the single closest training day, or both when left and right tie.

```r
# Score one random 48/12 split with MAE
set.seed(42)
n <- 60
midday <- numeric(n)
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
set.seed(2)
te <- sort(sample(2:59, 12))
tr <- setdiff(1:n, te)
pred_rand <- numeric(length(te))
for (k in seq_along(te)) {
  dists <- abs(tr - te[k])
  nearest <- tr[dists == min(dists)]
  pred_rand[k] <- mean(midday[nearest])
}
mae_rand <- mean(abs(midday[te] - pred_rand))
round(c(random = mae_rand), 1)
#> random
#>     17
```

That random split scores a flattering `17.0` riders MAE because each held-out day can average nearby past and future neighbors.

=== step === concept
## Comparing against a chronological holdout

Now remove future peeking with a chronological Day 45 holdout on `midday[46:60]`, carrying Day `45` forward across the last 15 future days (compared with 12 randomly held-out days in the previous split).

```r
# Score a chronological Day 45 holdout on the final 15 future days
set.seed(42)
n <- 60
midday <- numeric(n)
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
mae_chrono <- mean(abs(midday[46:60] - midday[45]))
round(c(chrono_45 = mae_chrono), 1)
#> chrono_45
#>      32.8
```

Forecasting ahead jumps error from `17.0` riders (random split) to `32.8` riders (chronological holdout): `1.9x` higher once future neighbors are removed.

=== step === quiz
## Why did the random split look twice as accurate?

On Maya's 60-day midday log, the random 48/12 split scored `17.0` riders MAE, while forecasting Days 46 to 60 from Day 45 scored `32.8`. Why did the error nearly double?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly. Almost every randomly held-out day can peek at an immediate future neighbor sitting inside training, cutting the apparent miss in half.", "no":"Look at the training days available to Day 22 versus Day 46: one has neighbors on both sides, while the other has only past history."}
- Chronological splits always have more test days, which mechanically doubles MAE.
- Shuffling changes the 60-day mean and standard deviation before MAE is computed.
- Randomly held-out days sit next to future training neighbors, leaking tomorrow into today.
::hint MAE averages miss sizes across test days, so changing the test count from 12 to 15 does not double it.
::hint Ask whether Day 22 has a training day immediately after it during the random split.

=== step === concept
## Repeating 500 random 48/12 splits

One random split could be a lucky or unlucky seed. Repeat the random 48/12 split 500 times across `1:60` and store each run's MAE in `rand_500`. Unlike the single `2:59` check, allowing Days 1 and 60 mimics a standard random 80/20 split, where edge test days simply copy their single nearest neighbor.

```r
# Repeat 500 random 48/12 splits across all 60 midday counts
set.seed(42)
n <- 60
midday <- numeric(n)
midday[1] <- 420
for (t in 2:n) midday[t] <- 420 + 0.75 * (midday[t - 1] - 420) + rnorm(1, 0, 20)
midday <- round(midday)
set.seed(99)
rand_500 <- replicate(500, {
  tr_k <- sort(sample(1:n, 48))
  te_k <- setdiff(1:n, tr_k)
  pr_k <- numeric(length(te_k))
  for (k in seq_along(te_k)) {
    dists <- abs(tr_k - te_k[k])
    pr_k[k] <- mean(midday[tr_k[dists == min(dists)]])
  }
  mean(abs(midday[te_k] - pr_k))
})
round(c(rand_500_avg = mean(rand_500)), 1)
#> rand_500_avg
#>           17
```

Across all 500 random splits, the average error lands right at `17` riders MAE (`rand_500_avg`). That confirms our single-seed `17.0` was not a lucky fluke: peeking at future neighbors consistently cuts apparent error roughly in half next to our `32.8`-rider chronological holdout.

=== step === concept
## Past history vs future forecast horizon

Now apply a chronological split to Maya's 56-day weekday-and-weekend log (`daily`). In real forecasting, you pick a **cutoff date** (Day 42 on the 56-day chart). Everything up to and including Day 42 is **past history**.

The `h` future steps past the cutoff (here Days 43 to 56, so `h = 1` to `14` days ahead) form the **forecast horizon**.

Keep every summary strictly inside `history`, including means, scaling/standardizing (`(count - mean) / SD`), and baseline patterns (like last week's 7 days). Nothing from the future horizon may leak backward into training.

| Segment | Days | Count | Safe for summaries and baselines? |
|---|---|---|---|
| Past history (`history`) | Days 1 to 42 | 42 days | Yes (known at cutoff) |
| Forecast horizon (`horizon`) | Days 43 to 56 (`h = 1` to `14`) | 14 days | No (held out for scoring) |

=== step === quiz
## Choose the leak-free standardization boundary

With a cutoff at Day 42 on the 56-day ferry log, which slice is safe to use when computing the mean and SD for standardization (`(count - mean) / SD`)?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Computing the mean and SD from past history alone (Days 1 to 42) keeps future horizon values out of training.", "no":"Think about what exists on Day 42: Days 43 to 56 have not happened yet, so using them leaks future information backward."}
- Only Days 1 to 42 (past history)
- All 56 days (history plus forecast horizon)
- Only Days 43 to 56 (the forecast horizon)
::hint Anything after the cutoff date represents the unknown future.
::hint Every summary used to transform training inputs must come only from past history.

=== step === concept
## Comparing Day 42 against last week's pattern

Below, compare carrying Day 42 forward against repeating last week's matching weekdays across the 14-day horizon. Calling `rep(history[36:42], 2)` repeats Days 36 to 42 twice so the 7-day pattern covers all 14 future days.

```r
# Separate 42 past days from a 14-day forecast horizon
set.seed(101)
days <- 1:56
err <- numeric(56)
err[1] <- rnorm(1, 0, 14)
for (t in 2:56) err[t] <- 0.7 * err[t - 1] + rnorm(1, 0, 14)
daily <- round(340 + 2.5 * days + rep(c(55, 65, 70, 60, 45, -130, -165), 8) + err)
history <- daily[1:42]
horizon <- daily[43:56]
flat_mae <- mean(abs(horizon - history[42]))
week_mae <- mean(abs(horizon - rep(history[36:42], 2)))
round(c(day42 = history[42], flat_mae = flat_mae, week_mae = week_mae), 1)
#>    day42 flat_mae week_mae
#>    293.0    151.2     11.9
```

Day 42 happened to be a quiet Sunday (6th week, so a multiple of 7) with `293` riders, so copying it onto busy weekdays misses by `151.2` riders on average. Copying the prior week's matching weekdays (`36:42`) cuts the error to `11.9` riders because it respects the 7-day season while using zero future data.

=== step === quiz
## Why did repeating Day 42 fail so badly?

On the 56-day ferry log, repeating Day 42 (`293` riders) over Days 43 to 56 produced a mean absolute error of `151.2`, while repeating Days 36 to 42 scored `11.9`. Which explanation is right?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Day 42 is a quiet Sunday, so copying it onto Mondays through Fridays misses the ~200-rider weekday jump.", "no":"Look at the weekday averages: Monday through Friday sit around 450 to 470 riders while Sunday sits near 249."}
- Day 42 leaked future information from Week 7 into Week 6.
- Day 42 is a quiet Sunday, so repeating it ignores the huge weekly cycle on weekdays.
- Dividing by 14 horizon days makes mean absolute error inflate automatically.
::hint Remember every 7th day in the 56-day series is a Sunday (Days 7, 14, 21, 28, 35, 42).
::hint Compare Sunday ridership (~249) with weekday ridership (~450 to 470).

=== step === tryit
## Split history from a 7-day forecast horizon in R

Build a clean chronological split on a fresh 28-day ferry series (`harbor`). Store the first 21 days in `history`, store the final 7 days in `horizon`, and compute the mean absolute error `mae` comparing `horizon` against last week's matching weekdays (`pred`).

```r
# Split 28 daily ferry counts into 21 past days and a 7-day horizon
set.seed(24)
days <- 1:28
harbor <- round(300 + 2 * days + rep(c(50, 60, 65, 55, 40, -120, -150), 4) + rnorm(28, 0, 10))

history <- harbor[____]
horizon <- harbor[____]
pred <- history[15:21]
mae <- mean(abs(____))
round(mae, 2)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(history|horizon|pred|mae)[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pred[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bhistory\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*history[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|mae[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bhorizon\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*horizon[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|mae[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bpred\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pred[ \\t]*(?:<-|=(?![=])(?![ \\t]*[^,();\\n#]*(?:,|[)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*history[ \\t]*(?:<-|=)[ \\t]*(?:harbor[ \\t]*\\x5B[ \\t]*(?:(?:1L?[ \\t]*:[ \\t]*(?:21L?|[(][ \\t]*21L?[ \\t]*[)])|(?:(?:base::)?c[ \\t]*)?[(][ \\t]*1L?[ \\t]*:[ \\t]*(?:21L?|[(][ \\t]*21L?[ \\t]*[)])[ \\t]*[)])|(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?21L?(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]|(?:base::)?seq_len[ \\t]*[(][ \\t]*21L?[ \\t]*[)]|-[ \\t]*(?:22L?[ \\t]*:[ \\t]*-[ \\t]*(?:28L?|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])|(?:(?:base::)?c[ \\t]*)?[(][ \\t]*22L?[ \\t]*:[ \\t]*(?:(?:28L?|[(][ \\t]*28L?[ \\t]*[)])|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])[ \\t]*[)]|(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?22L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?(?:28L?|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]))[ \\t]*\\x5D|(?:utils::)?head[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?harbor[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:21L?|-[ \\t]*7L?)|n[ \\t]*=[ \\t]*(?:21L?|-[ \\t]*7L?)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*harbor)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*horizon[ \\t]*(?:<-|=)[ \\t]*(?:harbor[ \\t]*\\x5B[ \\t]*(?:(?:22L?[ \\t]*:[ \\t]*(?:(?:28L?|[(][ \\t]*28L?[ \\t]*[)])|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])|(?:(?:base::)?c[ \\t]*)?[(][ \\t]*22L?[ \\t]*:[ \\t]*(?:(?:28L?|[(][ \\t]*28L?[ \\t]*[)])|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])[ \\t]*[)])|(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?22L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?(?:28L?|(?:base::)?length[ \\t]*[(][ \\t]*harbor[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]|-[ \\t]*(?:1L?[ \\t]*:[ \\t]*-[ \\t]*21L?|(?:(?:base::)?c[ \\t]*)?[(][ \\t]*1L?[ \\t]*:[ \\t]*(?:21L?|[(][ \\t]*21L?[ \\t]*[)])[ \\t]*[)]|(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?21L?(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)]|(?:base::)?seq_len[ \\t]*[(][ \\t]*21L?[ \\t]*[)]))[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?harbor[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?(?:7L?|-[ \\t]*21L?)|n[ \\t]*=[ \\t]*(?:7L?|-[ \\t]*21L?)[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*harbor)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred[ \\t]*(?:<-|=)[ \\t]*(?:history[ \\t]*\\x5B[ \\t]*(?:(?:15L?[ \\t]*:[ \\t]*(?:(?:21L?|[(][ \\t]*21L?[ \\t]*[)])|(?:base::)?length[ \\t]*[(][ \\t]*history[ \\t]*[)])|(?:(?:base::)?c[ \\t]*)?[(][ \\t]*15L?[ \\t]*:[ \\t]*(?:(?:21L?|[(][ \\t]*21L?[ \\t]*[)])|(?:base::)?length[ \\t]*[(][ \\t]*history[ \\t]*[)])[ \\t]*[)])|(?:base::)?seq[ \\t]*[(][ \\t]*(?:from[ \\t]*=[ \\t]*)?15L?[ \\t]*,[ \\t]*(?:to[ \\t]*=[ \\t]*)?(?:21L?|(?:base::)?length[ \\t]*[(][ \\t]*history[ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*)?1L?)?[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?tail[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?history[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*)?7L?|n[ \\t]*=[ \\t]*7L?[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*history)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*mae[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:base::)?abs[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:(?:horizon|[(][ \\t]*horizon[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])|(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*-[ \\t]*(?:horizon|[(][ \\t]*horizon[ \\t]*[)]))|[(][ \\t]*(?:(?:horizon|[(][ \\t]*horizon[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])|(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*-[ \\t]*(?:horizon|[(][ \\t]*horizon[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:(?:horizon|[(][ \\t]*horizon[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])|(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*-[ \\t]*(?:horizon|[(][ \\t]*horizon[ \\t]*[)]))|[(][ \\t]*(?:(?:horizon|[(][ \\t]*horizon[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])|(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*-[ \\t]*(?:horizon|[(][ \\t]*horizon[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)](?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:7(?:\\.0)?L?|(?:base::)?length[ \\t]*[(][ \\t]*(?:horizon|pred)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Clean split. Forecasting Days 22 to 28 from Days 15 to 21 scores an MAE of 8.43 riders with zero future leakage.","no":"Make sure history takes 1:21, horizon takes 22:28 (no overlap at Day 21), and mae averages abs(horizon - pred)."}
::hint Use 1:21 for history and 22:28 for horizon so Day 21 is never shared by both sets.
::hint Pass horizon - pred inside abs() so mae measures absolute errors on the future horizon.
::solution
```r
# Split 28 daily ferry counts into 21 past days and a 7-day horizon
set.seed(24)
days <- 1:28
harbor <- round(300 + 2 * days + rep(c(50, 60, 65, 55, 40, -120, -150), 4) + rnorm(28, 0, 10))

history <- harbor[1:21]
horizon <- harbor[22:28]
pred <- history[15:21]
mae <- mean(abs(horizon - pred))
round(mae, 2)
#> [1] 8.43
```

=== step === concept
## When the n_eff shortcut does not apply

Before wrapping up, step back from the 28-day `harbor` split and compare Maya's two main logs, `midday` (60 days) and `daily` (56 days): both show positive lag-1 autocorrelation, yet the `n_eff = n * (1 - r1) / (1 + r1)` shortcut only works on one of them.

| Series | Level and cycle | Lag-1 `r1` | Safe to use `n_eff`? |
|---|---|---|---|
| `midday` (60 days) | Flat around 420, no weekly cycle | `0.757` | Yes (`n_eff = 8.3`) |
| `daily` (56 days) | Rising (`+1.48/day` fitted line), strong 7-day swing | `0.426` | No (mixes trend and cycle) |

That shortcut assumes a flat, persistent series whose memory dies away smoothly from lag 1 onward. On `daily`, plugging `r1 = 0.426` into the formula would print `22.5`, mixing real calendar structure with noise. Always plot the series and check `acf()` for trend and seasonality first.

=== step === quiz
## Spot what leaks future information

Select **all** practices that leak future information or mislead when evaluating a time series.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Both random shuffling and scaling across the entire series pull future test-period information into training.", "no":"Ask one question for each choice: does anything after the cutoff date influence training, scaling, or scoring?"}
- Randomly assigning 80% of days to training and 20% to test
- Holding out the final 14 days as the test horizon
- Standardizing the series with the mean and SD of all 56 days before splitting
- Predicting Days 43 to 56 using only Days 36 to 42
::hint Shuffling mixes future neighbors around held-out test dates.
::hint Computing a mean or SD across every row lets future horizon values shape the training scale.

=== step === concept
## What changes when you keep time order

Returning to Maya's Harbor Ferry mystery: neither textbook formula was broken in general. Both simply assumed independent, order-free rows, which a calendar-ordered log violates.

| Task | Independent-data habit | Time-series habit |
|---|---|---|
| Uncertainty on the mean | Use `SD / sqrt(n)` | Check lag-1 `acf()`; adjust for `n_eff` on flat persistent series |
| Model validation | Random 80/20 split | Chronological cutoff separating past history from future horizon |
| Exploratory check | Histogram, mean, and SD | Time plot plus `acf()` for persistence, trend, and seasonality |

Keeping time order intact costs just a few extra lines of base R and saves you from intervals that are far too narrow and test errors that look half as big as reality.

=== step === quiz
## Order a leak-free time series check

Arrange these five actions in the right chronological workflow order, from raw log to honest evaluation.

::reorder {"gate":true, "prompt":"Put these steps in order from first to last.", "ok":"Right order. Always sort and inspect first, lock the cutoff before computing summaries, and score only on the untouched future horizon.", "no":"Start by putting the rows in time order and checking patterns, then lock the cutoff before building baselines or scoring the horizon."}
- Sort observations strictly by timestamp
- Inspect the time plot and ACF for persistence, trend, and seasonality
- Choose a cutoff date separating past history from the forecast horizon
- Compute summaries and baselines using only past history before the cutoff
- Score predictions on the held-out future horizon
::hint You cannot detect lags or split by date until the rows are sorted in time order.
::hint Scoring on the future horizon must happen last, after baselines are built strictly from past history.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Chapter 2: Time series graphics and autocorrelation](https://otexts.com/fpp3/graphics.html).
- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Section 5.8: Evaluating point forecast accuracy](https://otexts.com/fpp3/accuracy.html).
- R Core Team. [stats::acf(): Auto- and Cross-Covariance and -Correlation Function Estimation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html).
- NIST/SEMATECH e-Handbook of Statistical Methods. [Section 1.3.3.1: Autocorrelation Plot](https://www.itl.nist.gov/div898/handbook/eda/section3/autocopl.htm).

=== step === complete
## Lesson complete

You saw why calendar-ordered data violates independence: positive lag-1 autocorrelation shrinks effective sample size (`n_eff`), making naive confidence intervals miss far more often than 5% of the time, while random train/test splits leak future neighbors into training.

You also measured lag-k autocorrelation with `acf()`, read upward trend, repeating weekly seasonality across lags 7, 14, and 21, and leftover noise, and wrote clean chronological splits separating past history from a future forecast horizon in base R.
