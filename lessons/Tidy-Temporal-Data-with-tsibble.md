---
title: "Time Series Foundations Lesson 2: Tidy temporal data with tsibble"
description: "Learn the tidy temporal table contract, distinguish implicit date gaps from explicit NA rows, and fill calendar grids in base R before lags or monthly summaries."
catalog_blurb: "Turn messy dated logs into gap-free, analysis-ready series tables."
curriculum_id: "5.10.2"
course_id: "ts-foundations"
course_title: "Time Series Foundations"
course_lesson: "2"
course_total: "8"
course_landing: "Time-Series-Foundations-Course.html"
course_prev: "What-Makes-Time-Series-Different.html"
course_next: "Time-Series-Analysis-in-R.html"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
---

=== step === cover
## Tidy temporal data with tsibble

<img src="www/lesson-scenes/Tidy-Temporal-Data-with-tsibble.webp" alt="A compact grid of calendar tiles inside a charcoal bike-dock arch where two middle tiles have vanished and an amber strap pulls non-adjacent days together" class="lesson-scene-img">

Imagine managing two neighborhood bike-share docks, `harbor` and `market`, that email one daily CSV export of completed rides.

Last week, `harbor` lost power on June 2 and June 3 and wrote zero rows, while `market` glitched on June 1 and wrote `NA`. In R, `harbor` jumps straight from June 1 (18 rides) to June 4 (22), reporting a `+4` one-day surge that spanned three days.

What rules keep a multi-series time table from quietly sliding non-adjacent days together?

=== step === concept
## Two missing rows, one fake jump

Here is that six-day export (`2026-05-30` to `2026-06-04`) saved as a plain base R `data.frame`, where `as.Date()` turns date text strings into real calendar dates. Below it, `diff()` computes consecutive-row (lag-1) differences in `harbor` rides and dates. Wrapping `diff(harbor$date)` in `as.numeric()` turns that time-difference object into plain day counts.

```r
# Compare row-by-row ride changes against actual day gaps for harbor
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
harbor <- raw_logs[raw_logs$dock == "harbor", ]
diff(harbor$rides)
#> [1] 2 2 4
as.numeric(diff(harbor$date))
#> [1] 1 1 3
```

The leading `[1] 2 2` ride changes match the normal 1-day jumps (`[1] 1 1`) from May 30 through June 1. Because `diff()` only subtracts neighboring rows, it has no idea that two days vanished between `2026-06-01` and `2026-06-04`, so it reports `+4` as a one-day jump across a `3`-day gap.

=== step === quiz
## What happens when NA is present?

Now look at `market`, whose rides over the six days are `20, 22, NA, 19, 21, 24`. Unlike `harbor`, the glitched day on `2026-06-01` is still in the table as an `NA` row.

::predict {"correct":2, "gate":true, "code":"market <- raw_logs[raw_logs$dock == \"market\", ]\ndiff(market$rides)", "ok":"Right. Because the NA row stays in place, both neighboring differences return NA instead of silently jumping across June 1.", "no":"Remember how subtraction works with NA in R: any difference that touches an NA value turns into NA, and the vector still has five differences for six rows."}
- `[1]  2 -3  2  3`
- `[1]  2 NA NA  2  3`
- `[1]  2  3  2  3`
::hint Count how many consecutive pairs sit inside a six-row series.
::hint Both `NA - 22` and `19 - NA` evaluate to `NA` in R.

=== step === concept
## Index, key, and unique pairs

To keep missing days visible without confusing two docks on the same date, every column in a temporal table needs one clear job.

<img src="www/lesson-diagrams/Tidy-Temporal-Data-with-tsibble/tidy-temporal-anatomy.svg" alt="Diagram labeling date as the index column, dock as the key column, and rides as the measured value column, contrasting valid unique dock-date pairs with an invalid duplicate" class="lesson-diagram">

- **index** (`date`): when each reading happened, stored as a real date or time type.
- **key** (`dock`): which individual series a row belongs to (`harbor` or `market`).
- **measured value** (`rides`): what was recorded on that row.

Notice `2026-05-30` appears twice in the diagram, once for `harbor` and once for `market`. That is valid because **every key-and-index pair must be unique**, not every date alone.

The `tsibble` add-on package enforces this exact contract automatically (via `as_tsibble()`), and the base R code here teaches the same rules from the ground up.

=== step === widget
## Drop a role and watch what breaks

Toggle `date`, `dock`, and `rides` below to see what happens when any one role disappears. Click Run on the generated base R code to inspect the table's column names, types, and values with `str(df)` (`date` starts as character text here before `as.Date()` enables day math).

::widget dataframe-builder {"columns":[{"name":"date","type":"character","values":["2026-05-30","2026-05-30","2026-05-31","2026-05-31"]},{"name":"dock","type":"character","values":["harbor","market","harbor","market"]},{"name":"rides","type":"numeric","values":[14,20,16,22]}]}

Turn off `dock` and two `2026-05-30` rows collide with no way to tell which dock logged 14 versus 20. Turn off `date` and `harbor` loses its time order completely; turn off `rides` and no measured values remain to analyze.

=== step === quiz
## Which rules hold for a tidy temporal table?

A bike-share export logs daily rides for both `harbor` and `market`. Select every statement that holds true for a valid tidy temporal table.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Two different docks may share the same date, and a true date/time index lets R measure calendar spacing.", "no":"Check both the key-index rule and what role rides plays: each (dock, date) pair must be unique, and changing measurements are never the key."}
- Two rows can share the same `date` if they belong to different `dock` values.
- A single `dock` can have two rows on the same `date` as long as `rides` differs.
- The `index` column (`date`) should hold a true date or time type so spacing can be measured.
- `rides` serves as the `key` because ride counts change every day.
::hint What identifies which series a row belongs to?
::hint Does a unique `(key, index)` rule forbid repeating a date across different docks, or repeating the same dock and date?

=== step === concept
## Sorting and checking unique pairs

Real CSV exports sometimes arrive out of order or sync twice, creating duplicate rows for the same dock and date. Even though `raw_logs` starts sorted, `order(raw_logs$dock, raw_logs$date)` returns row positions sorted by `dock` (with `date` breaking ties), and placing those positions before the comma reorders every column for upcoming gap checks.

Call `anyDuplicated()` on `raw_logs[, c("dock", "date")]` rather than all columns, because two rows with the same dock and date still collide even if `rides` differs.

```r
# Sort by (dock, date) and check that every pair is unique
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
raw_logs <- raw_logs[order(raw_logs$dock, raw_logs$date), ]
anyDuplicated(raw_logs[, c("dock", "date")])
#> [1] 0
```

Returning `0` confirms every `(dock, date)` pair in `raw_logs` is unique.

=== step === concept
## Catching a duplicate row

To see how `anyDuplicated()` flags a collision, append a copy of row 4 (`harbor` on `2026-06-04`, `rides = 22`) to the 10-row `raw_logs` table with `rbind(raw_logs, raw_logs[4, ])`.

```r
# Append a duplicate of row 4 and detect the colliding (dock, date) pair
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
raw_logs <- raw_logs[order(raw_logs$dock, raw_logs$date), ]
dup_logs <- rbind(raw_logs, raw_logs[4, ])
anyDuplicated(dup_logs[, c("dock", "date")])
#> [1] 11
```

Returning `11` points to that appended duplicate right after the 10 original rows (`harbor` on `2026-06-04`).

=== step === concept
## Measuring day gaps per dock

Once pairs are unique and sorted, check the spacing inside each series separately (otherwise `diff()` would subtract `harbor`'s June 4 from `market`'s May 30).

`tapply(values, group, FUN)` splits `values` by `group` and runs `FUN` once per dock. Here `function(d) ...` defines a short one-line helper where `d` holds one dock's dates, and `as.numeric(diff(d))` turns its date gaps into plain day numbers.

```r
# Measure consecutive day gaps inside each dock separately
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
raw_logs <- raw_logs[order(raw_logs$dock, raw_logs$date), ]
tapply(raw_logs$date, raw_logs$dock, function(d) as.numeric(diff(d)))
#> $harbor
#> [1] 1 1 3
#> 
#> $market
#> [1] 1 1 1 1 1
```

Here `market` steps by `1` every time, confirming consecutive days with no missing rows. At `harbor`, the trailing `3` flags that two calendar days vanished between rows.

=== step === tryit
## Spot a duplicate and measure day gaps

Fill in the two `____` blanks so `dup_idx` tests whether any `(dock, date)` pair repeats in `raw_logs`, and `gap_days` computes the consecutive spacing in days between `harbor_dates`.

```r
# Check for duplicate (dock, date) pairs and measure harbor spacing in days
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
raw_logs <- raw_logs[order(raw_logs$dock, raw_logs$date), ]
dup_idx <- ____(raw_logs[, c("dock", "date")])
harbor_dates <- raw_logs$date[raw_logs$dock == "harbor"]
gap_days <- as.numeric(____(harbor_dates))
dup_idx
gap_days
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dup_idx[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*dup_idx[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap_days[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*gap_days[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap_days[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bharbor_dates\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*harbor_dates[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dup_idx[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?anyDuplicated[ \\t]*[(][ \\t]*raw_logs\\x5B[ \\t]*(?:,[ \\t]*)?c[ \\t]*[(][ \\t]*(?:[\"']dock[\"'][ \\t]*,[ \\t]*[\"']date[\"']|[\"']date[\"'][ \\t]*,[ \\t]*[\"']dock[\"'])[ \\t]*[)][ \\t]*\\x5D[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?anyDuplicated[ \\t]*[(][ \\t]*raw_logs\\x5B[ \\t]*(?:,[ \\t]*)?c[ \\t]*[(][ \\t]*(?:[\"']dock[\"'][ \\t]*,[ \\t]*[\"']date[\"']|[\"']date[\"'][ \\t]*,[ \\t]*[\"']dock[\"'])[ \\t]*[)][ \\t]*\\x5D[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*gap_days[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*harbor_dates[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*harbor_dates[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:base::)?diff[ \\t]*[(][ \\t]*harbor_dates[ \\t]*[)][ \\t]*[)]|(?:base::)?diff[ \\t]*[(][ \\t]*harbor_dates[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. dup_idx returns 0 (no duplicate key-index pairs) and gap_days returns 1, 1, 3, flagging the two missing days at harbor.", "no":"Replace the first blank with the base R function that returns 0 when no rows repeat, and the second blank with the function that takes consecutive differences."}
::hint For the first blank, use `anyDuplicated` on `raw_logs[, c("dock", "date")]`.
::hint For the second blank, use `diff` on `harbor_dates`.
::solution
```r
# Check for duplicate (dock, date) pairs and measure harbor spacing in days
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
raw_logs <- raw_logs[order(raw_logs$dock, raw_logs$date), ]
dup_idx <- anyDuplicated(raw_logs[, c("dock", "date")])
harbor_dates <- raw_logs$date[raw_logs$dock == "harbor"]
gap_days <- as.numeric(diff(harbor_dates))
dup_idx
gap_days
```

=== step === concept
## Implicit gaps versus explicit NA

That `1, 1, 3` check caught missing days at `harbor` even though no `NA` appeared in its rows. There are two completely different ways a reading can be missing in a time series table.

<img src="www/lesson-diagrams/Tidy-Temporal-Data-with-tsibble/implicit-vs-explicit-gaps.svg" alt="Comparison timeline for harbor showing the raw CSV export with Jun 02 and Jun 03 absent and diff equal to plus 4, above the complete calendar grid with Jun 02 and Jun 03 marked NA and broken diffs equal to NA" class="lesson-diagram">

- An **implicit missing date** has no row at all, like `harbor` on `2026-06-02` and `2026-06-03`.
- An **explicit NA** has a row present with `NA` in the value column, like `market` on `2026-06-01`.

=== step === concept
## Regular intervals versus irregular events

Not every blank calendar day is a missing row. Compare two logs recorded over the same six-day window:

| Log type | Recorded dates | What silent June 2 and June 3 mean |
|---|---|---|
| On-demand bike repairs | May 30, Jun 04 | Normal: no dock broke on those days |
| Daily dock ride exports | May 30, May 31, Jun 01, Jun 04 | Missing data: two expected daily rows vanished |

An implicit gap only exists when a table follows a **regular interval**, meaning consecutive rows within each series are supposed to sit the same calendar distance apart (here, one day).

=== step === quiz
## Name both kinds of missingness

Choose the exact term for each missing reading in `raw_logs`.

::fill-blank {"gate":true, "prompt":"On 2026-06-02, harbor has no row at all, which is an ___ gap; on 2026-06-01, market has a row holding NA, which is an ___ missing value.", "blanks":["implicit","explicit"], "bank":["implicit","explicit","duplicate","irregular"], "ok":"Exactly right. An absent row is implicit; a present row holding NA is explicit.", "no":"Match the wording to row presence: when the row vanishes completely it is implicit, and when the row stays with NA it is explicit."}
::hint Think of "implicit" as unstated (missing row) and "explicit" as written down (`NA` in a visible row).

=== step === concept
## Why row counts hide which dates vanished

Even when you know an export follows a regular daily interval, counting rows per dock still hides *which* dates disappeared:

```r
# Row counts per dock show fewer rows at harbor without naming the absent dates
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
tapply(raw_logs$rides, raw_logs$dock, length)
#> harbor market 
#>      4      6
```

The counts `4` (`harbor`) and `6` (`market`, including `market`'s `NA` row, since `length()` counts every row) show `harbor` is short by two rows without revealing which two dates vanished (start, middle, or end).

=== step === widget
## Why a chart hides absent dates

Here are `harbor`'s four raw reported rows plotted as evenly spaced date labels. Switch between `bar` and `line` to see how smoothly `2026-06-01` connects straight to `2026-06-04` with zero visual break.

::widget chart-plotter {"data":[{"x":"2026-05-30","y":14},{"x":"2026-05-31","y":16},{"x":"2026-06-01","y":18},{"x":"2026-06-04","y":22}],"geoms":["bar","line"],"x":"date","y":"rides","code":{"bar":"ggplot(df, aes(date, rides)) +\n  geom_col()","line":"ggplot(df, aes(date, rides, group = 1)) +\n  geom_line() +\n  geom_point()"}}

A chart that treats raw date strings as ordered slots hides a two-day outage just like `diff()` does. Putting every calendar day back on the grid exposes the gap before plotting or modeling.

=== step === concept
## Building the complete calendar grid

To make every vanished date visible in pure base R, build the full sequence of calendar dates with `seq.Date()`, then pair every dock with every date using `expand.grid()`. Setting `stringsAsFactors = FALSE` keeps `dock` as plain character text instead of turning it into a categorical factor.

```r
# Build every dock-by-date combination across the full calendar span
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
grid
#>      dock       date
#> 1  harbor 2026-05-30
#> 2  market 2026-05-30
#> 3  harbor 2026-05-31
#> 4  market 2026-05-31
#> 5  harbor 2026-06-01
#> 6  market 2026-06-01
#> 7  harbor 2026-06-02
#> 8  market 2026-06-02
#> 9  harbor 2026-06-03
#> 10 market 2026-06-03
#> 11 harbor 2026-06-04
#> 12 market 2026-06-04
```

This ride-free grid holds all 12 `(dock, date)` slots: 2 docks across 6 consecutive calendar days.

=== step === quiz
## Size the complete calendar grid

A CSV export tracks 3 docks over 7 consecutive calendar days, and 2 dock-days vanished from the file. How many rows will the table contain once every implicit gap is filled?

::slider-guess {"gate":true, "min":10, "max":30, "step":1, "start":15, "answer":21, "tol":0, "label":"Total rows in the filled grid", "unit":" rows", "ok":"Spot on: 3 docks times 7 calendar days equals 21 rows, including explicit NA rows for the 2 missing dock-days.", "no":"Multiply the number of series (3 docks) by the full count of calendar days (7) to size the complete grid."}
::hint Do not subtract the 2 vanished dock-days: filling gaps puts them back as `NA` rows.

=== step === concept
## Left-joining onto the calendar grid

Now attach the recorded ride counts by left-joining `raw_logs` onto `grid` with `merge(..., by = c("dock", "date"), all.x = TRUE)`, keeping every row on the left (`grid`) so unmatched dates stay as `rides = NA`.

Next, sort by `dock` and `date` with `order()` so each dock stays in chronological order. Because `order()` can carry old row numbers along on unsorted tables (showing labels like `3, 1, 2` instead of `1, 2, 3`), setting `rownames(tidy_logs) <- NULL` tells R to renumber the rows cleanly as `1` through `12`.

```r
# Left-merge raw_logs onto the full grid, sort, and verify harbor diffs
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
tidy_logs <- merge(grid, raw_logs, by = c("dock", "date"), all.x = TRUE)
tidy_logs <- tidy_logs[order(tidy_logs$dock, tidy_logs$date), ]
rownames(tidy_logs) <- NULL
tidy_logs
#>      dock       date rides
#> 1  harbor 2026-05-30    14
#> 2  harbor 2026-05-31    16
#> 3  harbor 2026-06-01    18
#> 4  harbor 2026-06-02    NA
#> 5  harbor 2026-06-03    NA
#> 6  harbor 2026-06-04    22
#> 7  market 2026-05-30    20
#> 8  market 2026-05-31    22
#> 9  market 2026-06-01    NA
#> 10 market 2026-06-02    19
#> 11 market 2026-06-03    21
#> 12 market 2026-06-04    24
diff(tidy_logs$rides[tidy_logs$dock == "harbor"])
#> [1]  2  2 NA NA NA
```

Setting `all.x = TRUE` keeps every row of `grid`, so unmatched `(dock, date)` pairs stay as `rides = NA`. Two missing days (`June 2`, `June 3`) produce three `NA` differences in `2, 2, NA, NA, NA`: entering the gap, inside it, and leaving it.

=== step === tryit
## Fill a missing-day grid in base R

Here is a single-dock export (`north`) covering June 1 to June 6, with June 3 and June 4 absent. Fill the two `____` blanks so `filled` keeps every row of `grid` and turns the two absent days into `NA` rows before running `diff(filled$rides)`.

```r
# Merge north onto the full 6-day grid so missing days become NA rows
north <- data.frame(
  date = as.Date(c("2026-06-01", "2026-06-02", "2026-06-05", "2026-06-06")),
  rides = c(10, 14, 20, 22)
)
all_days <- seq.Date(min(north$date), max(north$date), by = "day")
grid <- data.frame(date = all_days)
filled <- ____(grid, north, by = "date", ____ = TRUE)
filled
diff(filled$rides)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*filled[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*filled[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*filled[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bgrid\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*grid[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*filled[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnorth\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*north[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*filled[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?merge[ \\t]*[(][ \\t]*grid[ \\t]*,[ \\t]*north[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*[\"']date[\"'][ \\t]*,[ \\t]*all(?:\\.x)?[ \\t]*=[ \\t]*(?:TRUE|T)|all(?:\\.x)?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*by[ \\t]*=[ \\t]*[\"']date[\"'])[ \\t]*[)]|(?:base::)?merge[ \\t]*[(][ \\t]*north[ \\t]*,[ \\t]*grid[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*[\"']date[\"'][ \\t]*,[ \\t]*all(?:\\.y)?[ \\t]*=[ \\t]*(?:TRUE|T)|all(?:\\.y)?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*by[ \\t]*=[ \\t]*[\"']date[\"'])[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?merge[ \\t]*[(][ \\t]*grid[ \\t]*,[ \\t]*north[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*[\"']date[\"'][ \\t]*,[ \\t]*all(?:\\.x)?[ \\t]*=[ \\t]*(?:TRUE|T)|all(?:\\.x)?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*by[ \\t]*=[ \\t]*[\"']date[\"'])[ \\t]*[)]|(?:base::)?merge[ \\t]*[(][ \\t]*north[ \\t]*,[ \\t]*grid[ \\t]*,[ \\t]*(?:by[ \\t]*=[ \\t]*[\"']date[\"'][ \\t]*,[ \\t]*all(?:\\.y)?[ \\t]*=[ \\t]*(?:TRUE|T)|all(?:\\.y)?[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*by[ \\t]*=[ \\t]*[\"']date[\"'])[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. filled now has all 6 dates with NA on June 3 and June 4, so diff(filled$rides) returns 4, NA, NA, NA, 2.", "no":"Use base R merge() with grid on the left and set all.x = TRUE so unmatched calendar dates stay as NA rows."}
::hint The function that joins two data frames in base R is `merge`.
::hint To keep every row of the first (`x`) argument, `grid`, set `all.x = TRUE`.
::solution
```r
# Merge north onto the full 6-day grid so missing days become NA rows
north <- data.frame(
  date = as.Date(c("2026-06-01", "2026-06-02", "2026-06-05", "2026-06-06")),
  rides = c(10, 14, 20, 22)
)
all_days <- seq.Date(min(north$date), max(north$date), by = "day")
grid <- data.frame(date = all_days)
filled <- merge(grid, north, by = "date", all.x = TRUE)
filled
diff(filled$rides)
```

=== step === quiz
## Order the gap-filling workflow

Drag or move the items into the order you should run them, from raw CSV rows to honest day-over-day (lag-1) differences.

::reorder {"gate":true, "prompt":"Put the tidy temporal workflow in order:", "ok":"Right. Confirm unique pairs before joining onto a full grid, then sort within each key before computing lag-1 differences with diff().", "no":"Start by verifying there are no duplicate (dock, date) rows, build the complete calendar grid next, left-merge onto it, and compute diff() differences last."}
- Verify that (dock, date) pairs have no duplicates
- Build the full calendar grid with seq.Date() and expand.grid()
- Left-merge the raw rows onto the grid using all.x = TRUE
- Sort by dock and date before computing diff() differences
::hint Joining onto duplicate keys creates even more duplicates, so check uniqueness first.
::hint `diff()` only works accurately after the grid is merged and sorted by key and date.

=== step === concept
## Counting calendar days per month

Now suppose you need a monthly ride summary for each dock. With every missing day explicit, add a year-month label with `format(tidy_logs$date, "%Y-%m")`, where `"%Y"` is the 4-digit year and `"%m"` is the 2-digit month.

Then call `aggregate()` with the formula `rides ~ dock + month`, which groups `rides` by dock and month, with `na.action = na.pass` so `NA` rows are kept:

```r
# Add a year-month label and count calendar rows per dock and month
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24)
)
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
tidy_logs <- merge(grid, raw_logs, by = c("dock", "date"), all.x = TRUE)
tidy_logs$month <- format(tidy_logs$date, "%Y-%m")
aggregate(rides ~ dock + month, data = tidy_logs, na.action = na.pass, FUN = length)
#>     dock   month rides
#> 1 harbor 2026-05     2
#> 2 market 2026-05     2
#> 3 harbor 2026-06     4
#> 4 market 2026-06     4
```

Both docks show `rides = 2` for `2026-05` (`May 30` and `May 31`) and `rides = 4` for `2026-06` because `na.action = na.pass` keeps the `NA` gap rows. The count column keeps the name `rides` because `rides` sits on the left of `~`.

By default, formula `aggregate()` silently drops `NA` rows, which would turn June into `2` rows for `harbor` and `3` for `market` and hide the gap rows you just inserted.

=== step === quiz
## What if you omit na.action = na.pass?

Recall `harbor`'s June rows in `tidy_logs`: 2 observed days plus 2 explicit `NA` rows, totaling 4 calendar days. If you call `aggregate(rides ~ dock + month, data = tidy_logs, FUN = length)` without `na.action = na.pass`, what row count does `harbor` report for `2026-06`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. By default, formula aggregate() drops NA rows before counting, so harbor shrinks to 2 and hides both June gap days.", "no":"Remember what formula aggregate() does with NA values by default: it silently drops them before calling FUN = length, keeping only the observed rows."}
- It stays at `4`, keeping both explicit `NA` rows.
- It drops to `2`, hiding the two June gap days.
- It becomes `3`, dropping only one of the gap days.
- It returns `NA`, refusing to count a group with missing values.
::hint `harbor` has 2 observed June rows and 2 explicit `NA` rows in `tidy_logs`.
::hint Without `na.action = na.pass`, formula `aggregate()` drops `NA` rows before running `length`.

=== step === concept
## Multi-stat monthly summaries

To see total calendar days, observed days, and mean rides together, pass `FUN = function(x) ...`, where `x` holds one dock-month's ride vector. Inside it, `!is.na(x)` means "not NA", so `sum(!is.na(x))` counts observed rows because R adds `TRUE` as `1` and `FALSE` as `0`.

Both NA flags work together here. For `harbor` in June, `na.action = na.pass` keeps the `NA` rows inside `x` so `length(x)` counts all `4` calendar days. Meanwhile, `na.rm = TRUE` tells `mean()` to skip `NA` so `mean_rides` returns `20.0` instead of `NA`. Finally, `round(..., 1)` trims repeating decimals like `market`'s `21.333...` down to `21.3`.

```r
# Build a multi-stat monthly summary by dock and month
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24))
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
tidy_logs <- merge(grid, raw_logs, by = c("dock", "date"), all.x = TRUE)
tidy_logs$month <- format(tidy_logs$date, "%Y-%m")
monthly <- aggregate(rides ~ dock + month, data = tidy_logs, na.action = na.pass,
  FUN = function(x) c(
    n_days = length(x),
    n_obs = sum(!is.na(x)),
    mean_rides = round(mean(x, na.rm = TRUE), 1)
  ))
monthly
#>     dock   month rides.n_days rides.n_obs rides.mean_rides
#> 1 harbor 2026-05          2.0         2.0             15.0
#> 2 market 2026-05          2.0         2.0             21.0
#> 3 harbor 2026-06          4.0         2.0             20.0
#> 4 market 2026-06          4.0         3.0             21.3
```

In June, `harbor` averages `20.0` rides across only `2.0` observed days out of `4.0` calendar days, while `market` averages `21.3` across `3.0` of `4.0` (May has all `2.0` days observed at `15.0` and `21.0`).

Notice the `.0` decimal formatting on the integer counts (`2.0`, `4.0`); inspect why and fix it next.

=== step === concept
## Inspecting the nested matrix column

When `FUN` returns multiple values, `aggregate()` stores them inside a single nested 3-column **matrix**: a numeric grid where every value shares one storage type (`double`, decimal numbers). Because one matrix shares one decimal format (the same number of digits after the decimal point), whole-number counts print with `.0` to match `mean_rides`.

Below, `names(monthly)` prints the real column names, `ncol(monthly)` counts them, and `monthly$rides.n_days` checks whether `rides.n_days` is directly selectable.

```r
# Build monthly and inspect its real columns and nested matrix
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24))
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
tidy_logs <- merge(grid, raw_logs, by = c("dock", "date"), all.x = TRUE)
tidy_logs$month <- format(tidy_logs$date, "%Y-%m")
monthly <- aggregate(rides ~ dock + month, data = tidy_logs, na.action = na.pass,
  FUN = function(x) c(n_days = length(x), n_obs = sum(!is.na(x)),
                      mean_rides = round(mean(x, na.rm = TRUE), 1)))
names(monthly)
#> [1] "dock"  "month" "rides"
ncol(monthly)
#> [1] 3
monthly$rides.n_days
#> NULL
```

`names(monthly)` and `ncol(monthly)` prove `monthly` has only 3 real columns (`"dock"`, `"month"`, and `"rides"`), not five. Because `rides.n_days` lives inside the nested `rides` matrix rather than as a top-level column, `monthly$rides.n_days` returns `NULL`, blocking ordinary selection, filtering, or plotting (and leaving padded `.0` formatting in base R `write.csv()` output).

=== step === quiz
## Why did monthly$rides.n_days return NULL?

When `monthly` printed earlier, five headings appeared: `dock`, `month`, `rides.n_days`, `rides.n_obs`, and `rides.mean_rides`. Why did `monthly$rides.n_days` return `NULL`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because rides is a single nested 3-column matrix inside monthly, rides.n_days is not a top-level column yet.", "no":"Look at what names(monthly) and ncol(monthly) printed: monthly has only 3 top-level columns (dock, month, and rides), and the summary stats sit inside that rides matrix."}
- `aggregate()` removed `n_days` because `na.action = na.pass` skips summary count functions.
- `rides` is a nested 3-column matrix inside `monthly`, so `rides.n_days` is not a top-level column yet.
- `monthly` formatted `rides.n_days` with `.0` decimals, so `$` cannot match the printed name.
- `rides.n_days` remains inaccessible until `rownames(monthly) <- NULL` resets the table rows.
::hint Check what `names(monthly)` and `ncol(monthly)` printed before `monthly$rides.n_days`.
::hint Five printed headings can come from three real columns when one column holds a matrix.

=== step === concept
## Flattening monthly into ordinary columns

To turn that nested `rides` matrix into ordinary columns, hand `monthly`'s pieces directly to `data.frame()`. In base R, a `data.frame` is stored as a list of columns.

`do.call(fn, x)` calls `fn` with each element of `x` as a separate argument. So `do.call(data.frame, monthly)` runs `data.frame(dock, month, rides)`, and `data.frame()` splits any matrix argument into separate regular columns (`5` total).

```r
# Flatten the nested rides matrix inside monthly into ordinary columns
raw_logs <- data.frame(
  date = as.Date(c("2026-05-30", "2026-05-31", "2026-06-01", "2026-06-04",
                   "2026-05-30", "2026-05-31", "2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04")),
  dock = c(rep("harbor", 4), rep("market", 6)),
  rides = c(14, 16, 18, 22, 20, 22, NA, 19, 21, 24))
all_dates <- seq.Date(min(raw_logs$date), max(raw_logs$date), by = "day")
grid <- expand.grid(dock = unique(raw_logs$dock), date = all_dates, stringsAsFactors = FALSE)
tidy_logs <- merge(grid, raw_logs, by = c("dock", "date"), all.x = TRUE)
tidy_logs$month <- format(tidy_logs$date, "%Y-%m")
monthly <- aggregate(rides ~ dock + month, data = tidy_logs, na.action = na.pass,
  FUN = function(x) c(n_days = length(x), n_obs = sum(!is.na(x)),
                      mean_rides = round(mean(x, na.rm = TRUE), 1)))
flat_monthly <- do.call(data.frame, monthly)
ncol(flat_monthly)
#> [1] 5
flat_monthly
#>     dock   month rides.n_days rides.n_obs rides.mean_rides
#> 1 harbor 2026-05            2           2             15.0
#> 2 market 2026-05            2           2             21.0
#> 3 harbor 2026-06            4           2             20.0
#> 4 market 2026-06            4           3             21.3
```

Now `ncol(flat_monthly)` prints `5`. Because each column formats its own decimals independently in a `data.frame`, the whole-number counts `rides.n_days` (`2, 2, 4, 4`) and `rides.n_obs` (`2, 2, 2, 3`) drop `.0` while `rides.mean_rides` keeps one decimal (`15.0, 21.0, 20.0, 21.3`). All five columns can now be selected, filtered, plotted, or exported cleanly without `.0` padding.

=== step === concept
## How the tsibble package maps to every step

In real-world projects using the `tsibble` package, each base R habit maps directly to one concise verb:

| Task | Pure base R (used here) | `tsibble` verb |
|---|---|---|
| Check unique (key, index) pairs | `anyDuplicated(df[, c("dock", "date")])` | `as_tsibble(df, key = dock, index = date)` |
| Check whether dates are missing | `diff(date)` per key | `has_gaps(ts)` / `scan_gaps(ts)` |
| Turn implicit gaps into explicit `NA` rows | `seq.Date()` + `expand.grid()` + `merge(..., all.x = TRUE)` | `fill_gaps(ts)` |
| Group by month or another calendar unit | `format(date, "%Y-%m")` + `aggregate(..., na.action = na.pass)` | `group_by_key()` + `index_by(month = ~ yearmonth(.))` |

Here `ts` is the `tsibble` object returned by `as_tsibble(...)`, whereas base R tracks the key and index columns manually. Use `has_gaps(ts)` for a yes-or-no check per series, and `scan_gaps(ts)` to list the exact missing dates.

For per-dock monthly summaries, pair `group_by_key()` with `index_by()`. Inside `index_by()`, `~` passes a short formula, `.` stands for the index column (`date`), and `yearmonth(.)` (also from `tsibble`) converts dates to a `yearmonth` index object (playing the same monthly grouping role as `format(date, "%Y-%m")`).

=== step === quiz
## Match each task to its tsibble verb

Pair each gap-handling job you practiced in base R with the `tsibble` verb that automates it.

::match {"gate":true, "prompt":"Match each task to its tsibble verb:", "pairs":[["Declare key and index, checking uniqueness","as_tsibble()"],["Report whether any timestamps are absent","has_gaps()"],["Insert explicit NA rows for missing dates","fill_gaps()"],["Group rows by month or week for summaries","index_by()"]], "ok":"All four matched cleanly. Each verb mirrors the exact base R invariant you built by hand.", "no":"Match each name literally: as_tsibble constructs the table, has_gaps checks for missing timestamps, fill_gaps inserts NA rows, and index_by groups by a calendar period."}
::hint Start with the two verbs that literally include the word `gaps`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [tsibble package documentation](https://tsibble.tidyverts.org/)
- [Forecasting: Principles and Practice, Chapter 2: Time series graphics](https://otexts.com/fpp3/graphics.html)
- [R seq.Date documentation (base package)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/seq.Date.html)
- [R merge documentation (base package)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/merge.html)

=== step === complete
## What you can do now

You can inspect any multi-series temporal table by naming its `index`, `key`, and measured values, verifying that every `(key, index)` pair is unique, and telling implicit missing dates apart from explicit `NA` rows.

You also know how to align exports with missing dates onto a full calendar grid with `seq.Date()` and `merge(..., all.x = TRUE)` before taking lag-1 differences (`diff()`) or monthly summaries with `na.action = na.pass`. Each step matches its `tsibble` equivalent (`as_tsibble()`, `has_gaps()`, `fill_gaps()`, `index_by()`), and next up you will explore patterns on gap-free series.
