---
title: "Exploratory Data Analysis Lesson 1: Univariate EDA"
description: "Audit a fresh dataset for structure, missing values, and impossible codes, then diagnose one numeric variable using histograms, boxplots, center, and spread in R."
catalog_blurb: "Audit raw data and match distribution shape to the right summary."
post_type: "LESSON"
course_id: "da-eda"
course_title: "Exploratory Data Analysis in R"
course_lesson: "1"
course_total: "3"
course_landing: "EDA-Course.html"
course_prev: ""
course_next: "Two-Variables-and-Correlation-in-R.html"
curriculum_id: "2.3.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: true
target_minutes: "13"
---

=== step === cover
## Univariate EDA

<img src="www/lesson-scenes/An-EDA-Framework-and-One-Variable.webp" alt="A pedestal balance scale tilted sharply downward on the right, where two heavy amber blocks outweigh five small emerald blocks stacked on the higher left pan" class="lesson-scene-img">

An Oakridge city council member glances at a monthly report: ambulance response time averaged **9.87 minutes** across **28 real calls** (after dropping one missing log and one test entry coded `-99`). That number sounds sluggish, so she asks whether every neighborhood needs a new station.

Yet most crews actually arrived in around **8.15 minutes**. Two extreme delays (**24.5** and **31.0** minutes during a highway bridge closure) pulled the single average sharply upward, and before cleaning, that `-99` test entry dragged the raw average all the way down to **6.11 minutes**.

How do you inspect a fresh dataset and summarize one numeric column so data bugs and extreme values cannot mislead your decision?

=== step === concept
## Meet the Raw Dispatch Log

Before plotting anything or trusting a single summary, look directly at the raw table.

In R, two fast base functions open the hood. `str()` prints the row count, each column's data type, and a few sample values. `summary()` prints key numbers (minimum, quartiles, median, mean, maximum, and missing-value counts) for every numeric column. For character columns, `summary()` reports counts, unique values (`N.unique`), blanks (`N.blank`), and text lengths (`Min.nchar`, `Max.nchar`).

Run the block below to build Oakridge's 30-row dispatch log (`raw_dispatches`) and inspect its structure and summary side by side.

```r
# Build the 30-row dispatch log and inspect structure and column summaries
raw_dispatches <- data.frame(
  call_id = 101:130,
  zone = c("North","East","South","West","North","East","South","North","West","East",
           "South","North","West","East","South","North","West","East","South","North",
           "West","East","South","North","West","East","South","North","West","East"),
  minutes = c(6.4, 7.2, 8.1, NA, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6,
              6.1, 8.6, -99, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3,
              6.7, 10.3, 7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0),
  call_type = c("emergency","emergency","emergency","emergency","emergency","transfer",
                "emergency","emergency","emergency","transfer","emergency","emergency",
                "test","emergency","transfer","emergency","emergency","transfer",
                "emergency","emergency","emergency","transfer","emergency","emergency",
                "transfer","emergency","emergency","transfer","emergency","emergency")
)
str(raw_dispatches)
summary(raw_dispatches)
#> 'data.frame':	30 obs. of  4 variables:
#>  $ call_id  : int  101 102 103 104 105 106 107 108 109 110 ...
#>  $ zone     : chr  "North" "East" "South" "West" ...
#>  $ minutes  : num  6.4 7.2 8.1 NA 7.8 9.8 6.9 8.4 7.5 10.6 ...
#>  $ call_type: chr  "emergency" "emergency" "emergency" "emergency" ...
#>     call_id             zone       minutes            call_type
#>  Min.   :101.0   Length   :30   Min.   :-99.000   Length   :30
#>  1st Qu.:108.2   N.unique : 4   1st Qu.:  7.300   N.unique : 3
#>  Median :115.5   N.blank  : 0   Median :  8.100   N.blank  : 0
#>  Mean   :115.5   Min.nchar: 4   Mean   :  6.114   Min.nchar: 4
#>  3rd Qu.:122.8   Max.nchar: 5   3rd Qu.:  9.800   Max.nchar: 9
#>  Max.   :130.0                  Max.   : 31.000
#>                                 NAs    :1
```

Three clues jump straight off the screen: `minutes` is numeric (`num`) as expected, there is `1` missing value (`NAs :1`), and the minimum is `-99.000`, which is impossible for elapsed time.

Notice the raw median (`8.100`) is slightly lower than `8.15` across the `28` real calls (which we will verify as the median once cleaned) because `-99` is still inside the column. That same `-99` drags the raw mean (`6.114`) nearly two full minutes below the median.

=== step === quiz
## Spot the Audit Trap

Suppose an analyst skips `summary()` and runs the line below on the raw Oakridge dispatch log. What happens?

::predict {"correct":2, "gate":true, "code":"mean(raw_dispatches$minutes, na.rm = TRUE)", "ok":"Exactly. na.rm = TRUE drops the single NA, not the -99 placeholder, so the returned mean (6.11 minutes) looks misleadingly fast.", "no":"Remember what na.rm = TRUE actually checks: it removes missing NA entries only, not valid-looking numeric codes like -99."}
- It returns NA because of the -99 test code.
- It skips the NA and returns 6.11, silently pulled down by -99.
- It drops both the NA and the negative value automatically.
::hint `na.rm = TRUE` only removes `NA` values; R treats `-99` as an ordinary number.
::hint Compare the `Mean` printed by `summary(raw_dispatches)` with the typical ~8-minute calls.

=== step === concept
## Finding Missing & Impossible Values

Missing entries (`NA`) announce themselves loudly in R because `mean()` refuses to ignore them unless you ask. Placeholder codes like `-99`, `0`, or `999` are sneakier: R treats them as real numbers.

A quick **sanity check** tests two things: how many values are missing, and whether every non-missing value is physically possible. In R, `is.na()` flags each missing value as `TRUE` or `FALSE`, and R treats `TRUE` as `1` and `FALSE` as `0`, so `sum(is.na(raw_dispatches$minutes))` counts the missing rows.

Because a response time cannot be zero or negative, we also inspect the minimum, maximum, and any rows with `minutes <= 0`.

```r
# Count missing values, check the full range, and display impossible rows
raw_dispatches <- data.frame(
  call_id = 101:130,
  zone = c("North","East","South","West","North","East","South","North","West","East",
           "South","North","West","East","South","North","West","East","South","North",
           "West","East","South","North","West","East","South","North","West","East"),
  minutes = c(6.4, 7.2, 8.1, NA, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6,
              6.1, 8.6, -99, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3,
              6.7, 10.3, 7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0),
  call_type = c("emergency","emergency","emergency","emergency","emergency","transfer",
                "emergency","emergency","emergency","transfer","emergency","emergency",
                "test","emergency","transfer","emergency","emergency","transfer",
                "emergency","emergency","emergency","transfer","emergency","emergency",
                "transfer","emergency","emergency","transfer","emergency","emergency")
)
c(missing = sum(is.na(raw_dispatches$minutes)), raw_min = min(raw_dispatches$minutes, na.rm = TRUE),
  raw_max = max(raw_dispatches$minutes, na.rm = TRUE), raw_mean = round(mean(raw_dispatches$minutes, na.rm = TRUE), 2))
raw_dispatches[!is.na(raw_dispatches$minutes) & raw_dispatches$minutes <= 0, ]
#>  missing  raw_min  raw_max raw_mean
#>     1.00   -99.00    31.00     6.11
#>    call_id zone minutes call_type
#> 13     113 West     -99      test
```

The summary confirms `1` missing value (the 4th row, `call_id 104`, aligned with `NA` in `raw_dispatches`), a suspicious minimum of `-99.00`, a slow but plausible maximum of `raw_max = 31.00` minutes, and a distorted raw mean of `6.11`.

Notice the `!is.na(raw_dispatches$minutes) &` guard inside base-R `[` subsetting: without it, comparing `NA <= 0` returns `NA`, so R prints a phantom `NA` row alongside Row 13 (`call_id 113`).

Row 13 (`call_id 113`) turns out to be a radio `"test"` drill rather than a real patient call.

=== step === concept
## Drop Test Codes, Keep Real Slow Calls

Below, `dispatches` is a 6-row slice of `raw_dispatches` showing Row 13 (`call_id 113`) alongside five real dispatches. Click **Show what changed** to highlight the dropped test row in the table, or click **Run** to run the widget's `filter()` snippet in R.

::widget table-transform {"code":"filter(dispatches, call_type != \"test\")", "caption":"Removes the radio test-drill row coded -99 so only real dispatch runs remain.", "before":{"cols":["call_id","zone","minutes","call_type"],"rows":[[101,"North",6.4,"emergency"],[102,"East",7.2,"emergency"],[111,"South",6.1,"emergency"],[113,"West",-99,"test"],[118,"East",12.6,"transfer"],[126,"East",24.5,"emergency"]]}, "after":{"cols":["call_id","zone","minutes","call_type"],"rows":[[101,"North",6.4,"emergency"],[102,"East",7.2,"emergency"],[111,"South",6.1,"emergency"],[118,"East",12.6,"transfer"],[126,"East",24.5,"emergency"]]}}

Notice we kept calls `118` and `126` (`12.6` and `24.5` minutes). A `24.5`-minute run is slow, not impossible, so you never delete it during a sanity audit; you investigate it once you see the picture. Excluding the single `NA` row (`call_id 104`) along with the `-99` test entry leaves **28 clean real calls** in Oakridge's log.

=== step === concept
## The Five-Step EDA Audit

You just ran the first half of **Exploratory Data Analysis (EDA)**: systematically checking a fresh dataset with numbers and plots before trusting any claim or fitting any model.

The flow below turns those habits into a repeatable five-step checklist for exploring a single numeric variable (often called **univariate EDA**, meaning "one variable at a time").

::widget process-flow {"steps":[{"title":"Size and types","sub":"Run str() to check rows and column types"},{"title":"Missing values","sub":"Count NA entries with summary() or is.na()"},{"title":"Impossible values","sub":"Check min, max, and placeholder codes"},{"title":"Plot the shape","sub":"Spot lopsided tails and extremes before averaging"},{"title":"Match summaries","sub":"Pick typical value and spread that fit the shape"}]}

With those **28 clean real calls** ready, we can move to step four: looking at the picture before choosing a summary number.

=== step === quiz
## Order the Audit

Put these five tasks in the order you should run them on a brand-new dataset.

::reorder {"gate":true, "prompt":"Drag or move each task into the safest EDA audit sequence, from first check to final report.", "ok":"Clean sequence. You verify structure, missing values, and impossible values first, then look at the distribution picture, and only then choose your summary statistics.", "no":"Start by confirming rows and types, clear data bugs (NA and impossible codes) before plotting, and choose your summary numbers last."}
- Check row count and column types
- Count missing NA values
- Flag impossible values and test codes
- Plot the distribution shape
- Match typical value and spread to that shape
::hint Plotting or summarizing before spotting `-99` produces a distorted chart and wrong average.
::hint Summary numbers for typical value and spread come last, after you have seen the shape.

=== step === concept
## Picture the Distribution First

A **distribution** shows how all values of a single numeric column spread from smallest to largest. The quickest picture in base R is a **histogram**, drawn with `hist()`: it slices the numeric range into equal-width bins and draws a bar whose height equals how many calls landed in each bin.

Below, we store the 28 real dispatch times in `clean_min` and plot a histogram with 3-minute bins (`breaks = seq(5, 35, by = 3)`, where `main` sets the chart title and `xlab` sets the x-axis label).

We also print the call count (`n = 28`) and the middle sorted value (`median = 8.15`); on the next slide, you will estimate the mean from those counts before we compute it in R.

Try changing `by = 3` to `by = 5` and pressing **Run** to see how wider bins reshape the bars without altering the data.

```r
# Plot the 28 clean response times as a histogram and print n and median
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
hist(
  clean_min,
  breaks = seq(5, 35, by = 3),
  main = "Oakridge ambulance response times (n = 28)",
  xlab = "Response time (minutes)",
  col = "#1f7a55",
  border = "white"
)
c(n = length(clean_min), median = median(clean_min))
#>      n median
#>  28.00   8.15
```

The output confirms `n = 28` clean calls with `median = 8.15` minutes. Almost every call piles up between `6` and `11` minutes, with a long thin tail stretching far to the right to `24.5` and `31.0`.

Statisticians call that shape **right-skewed** (named after the side the long tail points toward, not where the tall bars sit), and those two isolated runs are **outliers** sitting far from the main crowd.

=== step === quiz
## Where Does the Mean Sit?

For these exact 28 clean calls (`clean_min`), the **median is 8.15 minutes**: 24 calls cluster between 6.1 and 10.6 minutes, two sit at 12.6 and 13.2 minutes, and two bridge-closure runs hit **24.5** and **31.0** minutes. The slider starts near the median (`8.2`). Drag it to estimate `mean(clean_min)`.

::slider-guess {"gate":true, "min":6, "max":14, "step":0.1, "start":8.2, "answer":9.87, "tol":0.9, "label":"Estimate mean(clean_min) for all 28 clean calls", "unit":"min", "ok":"Spot on. The exact mean is 9.87 minutes, pulled 1.72 minutes above the median by those two slow bridge-closure runs.", "no":"Look at the two extreme values: 24.5 and 31.0 sit roughly 16 to 23 minutes above the cluster, so they pull the average well above 8.15."}
::hint A single average balances every value by distance; two values far to the right outweigh many calls near 8 minutes.
::hint Try somewhere between 9.0 and 10.7 minutes, roughly 1.5 to 2 minutes above the median.

=== step === concept
## How Many Calls Beat the Mean?

Now reveal the exact mean of those 28 clean calls and check how many arrived faster than it. Using the same `TRUE = 1` and `FALSE = 0` shortcut from `is.na()`, `sum(clean_min < mean(clean_min))` counts calls below the mean, and `mean(clean_min < mean(clean_min))` turns that count into a share.

```r
# Reveal mean(clean_min) and the count and share of calls below it
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
c(
  mean = round(mean(clean_min), 2),
  below_mean = sum(clean_min < mean(clean_min)),
  pct_below = round(100 * mean(clean_min < mean(clean_min)), 1)
)
#>       mean below_mean  pct_below
#>       9.87      21.00      75.00
```

Across the 28 clean calls, the exact mean is `mean = 9.87` minutes, so `below_mean = 21` (`pct_below = 75%`) of the real runs finished faster than the average. Three quarters of Oakridge's calls beat the reported mean.

=== step === concept
## Mean vs Median: The Balance Point

Compare five dispatch times (`typical_5` vs `delayed_5`) to see *why* a single `31`-minute delay pulls the mean sharply upward while the median stays calm.

```r
# Compare mean and median on five balanced calls vs one delayed call
typical_5 <- c(7, 8, 8, 8, 9)
delayed_5 <- c(7, 8, 8, 9, 31)
round(c(
  typical_mean = mean(typical_5),
  typical_median = median(typical_5),
  delayed_mean = mean(delayed_5),
  delayed_median = median(delayed_5)
), 2)
#>   typical_mean typical_median   delayed_mean delayed_median
#>            8.0            8.0           12.6            8.0
```

When all five calls balance around `8`, both `typical_mean` and `typical_median` equal `8.0`.

After changing one call to `31`, `delayed_mean` (sum divided by count, like the balance point on the cover scale) leaps by `+4.6` minutes to `12.6`, higher than four of the five calls. Meanwhile, `delayed_median` (the exact middle value after sorting) stays at `8.0`.

That is the rule for **center**: use `mean()` for roughly symmetric data (balanced evenly around the middle, like `typical_5`) or when total volume matters, such as staffing hours across every call. Use `median()` to describe a "typical" value when the tail is skewed or contains outliers.

=== step === quiz
## Quick Check: Center on a Skewed Log

A delivery log has 25 typical runs around 15 minutes and 2 snowstorm delays of 70 minutes. Which function summarizes a typical run without letting those two delays distort it?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: median() ignores the two 70-minute delays and stays anchored near 15 minutes.", "no":"Think about which center behaves like a balance point and gets pulled toward extreme delays."}
- mean()
- median()
- sum()
::hint Extreme delays pull a sum-based balance point far away from the typical runs.

=== step === concept
## Quartiles and IQR

Center alone never tells the whole story; you also need to know how tightly calls cluster around that typical run.

```r
# Split the 28 clean calls into four quarters and compute IQR
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
quantile(clean_min)
IQR(clean_min)
#>     0%    25%    50%    75%   100%
#>  6.100  7.375  8.150  9.875 31.000
#> [1] 2.5
```

Those five cut points measure **spread**, meaning how widely values scatter around the center. `quantile()` divides the sorted calls into four equal quarters: **Q1** (the 25th percentile, `7.375`), **Q2** (the median, 50th percentile, `8.150`), and **Q3** (the 75th percentile, `9.875`), spanning from `6.100` to `31.000` minutes.

The middle 50% of calls therefore sits inside a narrow `2.5`-minute window, which is the **interquartile range** (`IQR() = Q3 - Q1 = 9.875 - 7.375 = 2.50` minutes). Because it ignores the bottom and top quarters, extreme delays at either end cannot pull it wide.

=== step === concept
## Standard Deviation vs IQR

Now compare `IQR()` against `sd()` when the two bridge-closure outliers (`24.5` and `31.0`) are removed.

```r
# Compare sd() and IQR() with and without the two bridge-closure outliers
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
no_outliers <- clean_min[clean_min < 20]
round(c(
  all_sd = sd(clean_min),
  trimmed_sd = sd(no_outliers),
  all_iqr = IQR(clean_min),
  trimmed_iqr = IQR(no_outliers)
), 2)
#>      all_sd  trimmed_sd     all_iqr trimmed_iqr
#>        5.40        1.76        2.50        2.10
```

Removing just two calls drops `sd()` by more than **threefold** (from `5.40` down to `1.76`), while `IQR()` barely moves (`2.50` to `2.10`).

That jump happens because **standard deviation** (`sd()`) measures roughly how far values sit from the mean by squaring each gap. Squaring makes outliers hit hard: a gap of `20` minutes contributes `400` times more than a gap of `1` minute.

So pair your spread with your center: use `IQR()` with `median()` on skewed data, and `sd()` with `mean()` on symmetric data.

=== step === quiz
## Pair Every Statistic With Its Role

Match each R summary statistic to what it measures and how it reacts to outliers.

::match {"gate":true, "prompt":"Connect each summary statistic to the description that fits it best.", "pairs":[["mean()","Balance point; pulled strongly toward long tails and outliers"],["median()","Middle sorted value; stays steady when extremes change"],["sd()","Spread from squared gaps around the mean; inflated by outliers"],["IQR()","Width of the middle 50% (Q3 minus Q1); resistant to outliers"]], "ok":"All four matched. Keep symmetric pairs together (mean + sd) and skewed/outlier pairs together (median + IQR).", "no":"Remember which two rely on squared gaps or total sum (sensitive to outliers) and which two rely on sorted position (resistant to outliers)."}
::hint `mean()` and `sd()` both react strongly to extreme values; `median()` and `IQR()` only care about order.
::hint `Q3 - Q1` leaves out the bottom 25% and top 25% of observations completely.

=== step === concept
## Meet the Boxplot

Building on the quartiles you just found (`Q1 = 7.375`, `median = 8.15`, `Q3 = 9.875`, and `IQR = 2.50` minutes), a **boxplot** compresses those numbers into five visual landmarks (lower whisker, Q1, median, Q3, and upper whisker) on the exact same numeric axis as a histogram.

The box spans `Q1` to `Q3` (the **IQR**) with a thick bar inside for the **median**.

**Whiskers** stretch to the farthest real observation still inside the fences set by the **1.5 x IQR rule** (a standard rule-of-thumb multiplier):

- Lower fence: `Q1 - 1.5 * IQR = 7.375 - 1.5 * 2.50 = 3.625` minutes
- Upper fence: `Q3 + 1.5 * IQR = 9.875 + 1.5 * 2.50 = 13.625` minutes

Any point past those fences plots as an individual **outlier** dot. Here the fastest call (`6.1`) sits well inside the `3.625` lower fence, so there are no low outliers. On the high end, the highest non-outlier call (`13.2`) stops inside the upper fence (`13.625`) as the whisker tip, while `24.5` and `31.0` sit past it as separate outlier circles.

<img src="www/lesson-diagrams/An-EDA-Framework-and-One-Variable/histogram-vs-boxplot.svg" alt="Histogram stacked directly above a horizontal boxplot on a shared 5 to 32 minute axis showing median 8.15, mean 9.87, IQR box, upper fence at 13.63, upper whisker at 13.2, and outliers at 24.5 and 31.0" class="lesson-diagram">

=== step === concept
## Stacking Histogram and Boxplot in R

In base R, `par(mfrow = c(2, 1), mar = c(4, 4, 2, 1))` (2 rows, 1 column) stacks two plots vertically. That layout puts `hist()` directly above `boxplot(..., horizontal = TRUE)`, while `mar` sets the bottom, left, top, and right plot margins in lines. Here `ylim` sets the horizontal axis span because the boxplot is rotated sideways.

```r
# Stack a histogram directly above a horizontal boxplot on a shared axis
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
par(mfrow = c(2, 1), mar = c(4, 4, 2, 1))
hist(clean_min, breaks = seq(5, 32, by = 3), main = "Histogram and boxplot", xlab = "", col = "#1f7a55", border = "white")
boxplot(clean_min, horizontal = TRUE, ylim = c(5, 32), xlab = "Response time (minutes)", col = "#d1fae5")
```

Reading both panels together, the whiskers run from `6.1` to `13.2` minutes while `24.5` and `31.0` appear on the right as separate outlier circles beyond the main cluster.

Notice one catch: a boxplot never draws a **valley** inside the box. Always look at `hist()` alongside `boxplot()` so a two-peaked distribution cannot hide inside a tidy rectangle.

=== step === concept
## Checking the Fences and Boxplot Stats in R

To confirm those whiskers and outlier circles in code, compute the `1.5 x IQR` fences and compare them against R's built-in boxplot summary (introduced by statistician John Tukey). Here `unname()` drops the `25%` or `75%` text label from `quantile()` so the fence values print cleanly.

```r
# Compute the 1.5 x IQR fences, list high outliers, and inspect Tukey landmarks
clean_min <- c(
  6.4, 7.2, 8.1, 7.8, 9.8, 6.9, 8.4, 7.5, 10.6, 6.1,
  8.6, 7.9, 10.1, 7.1, 9.2, 12.6, 7.6, 8.3, 6.7, 10.3,
  7.4, 8.2, 13.2, 24.5, 7.3, 9.5, 31.0, 8.0
)
q1 <- unname(quantile(clean_min, 0.25))
q3 <- unname(quantile(clean_min, 0.75))
iqr_val <- IQR(clean_min)
lower_fence <- q1 - 1.5 * iqr_val
upper_fence <- q3 + 1.5 * iqr_val
round(c(lower_fence = lower_fence, upper_fence = upper_fence), 3)
sort(clean_min[clean_min > upper_fence])
boxplot.stats(clean_min)$stats
#> lower_fence upper_fence
#>       3.625      13.625
#> [1] 24.5 31.0
#> [1]  6.10  7.35  8.15  9.95 13.20
```

With `lower_fence = 3.625`, there are no low outliers because the fastest call is `6.1` minutes. On the high side, `24.5` and `31.0` lie past `upper_fence = 13.625`, matching the two outlier circles on the plot.

The final line, `boxplot.stats(clean_min)$stats`, returns Tukey's 5 landmarks: lower whisker (`6.10`), lower hinge (`7.35`), median (`8.15`), upper hinge (`9.95`), and upper whisker (`13.20`).

Tukey hinges take the medians of each half of the sorted data. That is why they sit at `7.35` and `9.95` instead of `quantile()`'s `7.375` and `9.875`, while still flagging the exact same whiskers and outliers.

=== step === quiz
## Audit the Clean Dispatch Shape

Based on the aligned histogram, boxplot, and fence calculation for the 28 clean calls (where `21` of `28` clean calls, or `75%`, finished below the `9.87`-minute mean), select **every statement that is true**.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three verified. The distribution is right-skewed with two upper outliers (24.5 and 31.0), and 21 of 28 calls (75%) arrived faster than the mean of 9.87 minutes.", "no":"Check the upper fence (13.625 min) and compare how sd (5.40 to 1.76) moved versus IQR (2.50 to 2.10). Only values beyond the fence count as outliers."}
- The distribution is right-skewed, with most calls piled between 6 and 11 minutes.
- Every call slower than the median (8.15 minutes) is flagged as an outlier.
- Both 24.5 and 31.0 lie past the 1.5 x IQR upper fence (13.625 minutes).
- The mean (9.87) sits higher than 75% of the actual dispatch runs.
- Removing the two bridge-closure runs changes IQR more than it changes sd.
::hint Outliers are points past `Q3 + 1.5 * IQR` (`13.625`), not merely above the median.
::hint Compare the percentage change of `sd()` (`5.40` to `1.76`) against `IQR()` (`2.50` to `2.10`).

=== step === concept
## Four Common Distribution Shapes

When you inspect a histogram, you will meet four main shapes again and again. Notice how the gap between the mean and median moves with the long tail in each panel:

<img src="www/lesson-diagrams/An-EDA-Framework-and-One-Variable/distribution-shapes.svg" alt="Four-panel comparison showing symmetric, right-skewed, left-skewed, and bimodal distributions with vertical lines marking where the median and mean sit" class="lesson-diagram">

- **Symmetric:** mirror halves around one central peak, so `mean` and `median` sit right on top of each other.
- **Right-skewed:** a long tail stretches toward high numbers, pulling `mean` above `median` (like Oakridge's ambulance times).
- **Left-skewed:** a long tail stretches toward low numbers (such as retirement ages or exam scores where most students ace the test and a few struggle), pulling `mean` below `median`.
- **Bimodal (two peaks):** two separate clusters share one column. Even when `mean` and `median` look close together, both can land in the empty valley between peaks!

=== step === concept
## The Bimodal Trap

Watch that **bimodal** trap in R using a 20-visit vector of clinic check-in wait times (`wait_min`) mixing quick walk-up pickups (`3.2` to `5.4` min) and full intake visits (`13.5` to `16.4` min) in one unsplit column:

```r
# Show how a bimodal column hides its empty gap inside a single mean or boxplot
wait_min <- c(
  3.2, 3.6, 3.9, 4.1, 4.3, 4.5, 4.7, 4.9, 5.1, 5.4,
  13.5, 13.9, 14.2, 14.5, 14.8, 15.0, 15.3, 15.6, 16.0, 16.4
)
par(mfrow = c(2, 1), mar = c(4, 4, 2, 1))
hist(wait_min, breaks = seq(2, 18, by = 2), main = "Bimodal waits: zero calls near the mean", xlab = "", col = "#c2410c", border = "white")
boxplot(wait_min, horizontal = TRUE, ylim = c(2, 18), xlab = "Wait time (minutes)", col = "#ffedd5")
round(c(mean = mean(wait_min), median = median(wait_min), sd = sd(wait_min), iqr = IQR(wait_min)), 2)
#>   mean median     sd    iqr
#>   9.64   9.45   5.47  10.40
```

Not a single observation falls between `6` and `13` minutes, yet `mean()` reports `9.64`, `median()` reports `9.45`, and the boxplot looks like one wide, ordinary rectangle.

Both spread values (`sd = 5.47` and `iqr = 10.40` minutes) look large only because they stretch across an empty gap with zero visits between `6` and `13` minutes. Plotting the histogram first saved you from quoting a number nobody actually experienced.

=== step === quiz
## Match Shape to Summary

Complete the rule below using the shape and summary terms from the bank.

::fill-blank {"gate":true, "prompt":"When a histogram shows a long tail stretching toward high values, the distribution is ___. Report the ___ as the typical value and the ___ for spread because extreme observations inflate the mean and standard deviation.", "blanks":["right-skewed","median","IQR"], "bank":["right-skewed","left-skewed","median","mean","IQR","sd"], "ok":"Exactly right. A long high tail means right-skewed data, so median and IQR give the honest center and spread.", "no":"Match the tail direction (high side = right) with the two outlier-resistant summaries built on sorted position rather than squared gaps."}
::hint Skewness is named after the side the long thin tail points toward, not the side where the tall bars cluster.
::hint Choose the pair that barely budged when we removed `24.5` and `31.0`.

=== step === concept
## Choosing Your Summary at a Glance

Once your sanity checks are clean and you have looked at both `hist()` and `boxplot()`, this quick guide connects every shape to the right numbers to report:

| Shape | Center | Spread | What to flag in your note |
|---|---|---|---|
| Symmetric (one peak) | `mean()` | `sd()` | Any isolated outliers far past the fences (and report median/IQR if they pull the mean) |
| Right-skewed (high tail) | `median()` | `IQR()` | Length of tail and specific high outliers |
| Left-skewed (low tail) | `median()` | `IQR()` | Length of tail and specific low outliers |
| Bimodal (two peaks) | Avoid one overall center | Avoid one overall spread | Describe the two separate peaks and investigate why they differ |

Keep one habit on every dataset: **never silently delete real outliers** during reporting. Flag them separately (like Oakridge's two bridge-closure runs) so decision-makers see both typical day-to-day performance and the rare failure modes worth fixing.

=== step === tryit
## Summarize a Skewed Clinic Log

A nearby dental clinic recorded 12 patient wait times in `clinic_wait` (minutes), already checked for `NA` and impossible values, with one 48-minute delay after an emergency root canal.

Because the data is right-skewed, assign the outlier-resistant center to `center_typ` using `median()` and the outlier-resistant spread to `spread_typ` using `IQR()`, then press **Check** to verify your code and display the summary alongside the histogram and boxplot.

```r
# Compute a resistant center and spread for 12 dental clinic wait times (minutes)
clinic_wait <- c(9, 11, 12, 12, 13, 14, 15, 16, 18, 21, 24, 48)
center_typ <- ____
spread_typ <- ____
hist(clinic_wait, main = "Dental clinic waits", xlab = "Minutes", col = "#1f7a55", border = "white")
boxplot(clinic_wait, horizontal = TRUE, xlab = "Minutes", col = "#d1fae5")
c(center = center_typ, spread = spread_typ)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*center_typ[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*center_typ[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread_typ[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spread_typ[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*center_typ[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?median[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)]|(?:(?:stats::)?median[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?median[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)]|(?:(?:stats::)?median[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spread_typ[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)]|(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])[ \\t]*[)]|(?:(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clinic_wait(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)]|clinic_wait[ \\t]*(?:[|]>|%>%)[ \\t]*(?:stats::)?IQR[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)])))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. median() and IQR() give the typical wait (14.5 minutes) and middle spread (6.75 minutes) without letting the 48-minute outlier skew your report.","no":"Assign center_typ using median(clinic_wait) and spread_typ using IQR(clinic_wait). Leave clinic_wait as written and do not paste console output."}
::hint Replace the first `____` with `median(clinic_wait)` and leave `clinic_wait` untouched.
::hint Replace the second `____` with `IQR(clinic_wait)` (capital `IQR` in R).
::solution
```r
# Compute a resistant center and spread for 12 dental clinic wait times (minutes)
clinic_wait <- c(9, 11, 12, 12, 13, 14, 15, 16, 18, 21, 24, 48)
center_typ <- median(clinic_wait)
spread_typ <- IQR(clinic_wait)
hist(clinic_wait, main = "Dental clinic waits", xlab = "Minutes", col = "#1f7a55", border = "white")
boxplot(clinic_wait, horizontal = TRUE, xlab = "Minutes", col = "#d1fae5")
c(center = center_typ, spread = spread_typ)
#> center spread
#>  14.50   6.75
```

=== step === quiz
## Choose the Honest Council Report

Back to Oakridge's city council question: should every neighborhood get a new ambulance station? Which one-line memo gives an accurate summary of the audited 30-row dispatch log?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"That memo tells the full truth: it documents the removed NA and -99 test code, matches median (8.15) and IQR (2.50) to the right-skewed shape, and flags the two bridge-closure runs (24.5 and 31.0) separately instead of hiding them or letting them distort the citywide baseline.", "no":"Look for the memo that cleans out the data bugs, pairs median and IQR with this right-skewed distribution, and still flags the two real extreme delays separately."}
- Crews average 6.11 minutes across the raw log, so response times are well ahead of target.
- Clean response times average 9.87 minutes with SD 5.40 minutes, so every neighborhood needs a new station.
- Across 28 real calls (after dropping 1 NA and 1 test code -99), the median response time is 8.15 min (IQR 2.50 min); two bridge-closure outliers (24.5 and 31.0 min) should be reviewed separately.
- Real calls range from 6.1 to 13.2 minutes with median 8.05 minutes, after silently removing the two slowest emergencies.
::hint Reject any answer that keeps the `-99` radio test code, reports only mean/SD for skewed data, or hides real delays without mentioning them.
::hint Ask which summary gives council both the typical call AND the rare event worth fixing.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R for Data Science (2e): Exploratory Data Analysis](https://r4ds.hadley.nz/EDA.html)
- [NIST Engineering Statistics Handbook: Exploratory Data Analysis](https://www.itl.nist.gov/div898/handbook/eda/eda.htm)
- [R Documentation: hist() Histogram](https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/hist.html)
- [R Documentation: boxplot() Box-and-Whisker Plot](https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/boxplot.html)

=== step === complete
## Audit Complete

You can now run a disciplined univariate audit on a fresh dataset: check row counts, column types, missing entries, and impossible placeholder codes with `str()`, `summary()`, and `filter()` before trusting a single average.

By plotting `hist()` directly above `boxplot()` and matching distribution shape to `mean()` and `sd()` or `median()` and `IQR()`, you report typical performance accurately while flagging real outliers and bimodal gaps for review.
