---
title: "data.table Lesson 1: data.table Syntax & Keys"
description: "Learn data.table syntax DT[i, j, by], in-place updates with := and copy(), and fast keyed lookups with setkey() on real parcel-hub scans."
post_type: "LESSON"
course_id: "da-datatable"
course_title: "Fast Data Wrangling with data.table"
course_lesson: "1"
course_total: "3"
course_landing: "data-table-Course.html"
course_prev: ""
course_next: "dplyr-vs-data-table.html"
curriculum_id: "2.6.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: true
target_minutes: "14"
catalog_blurb: "Filter, group, update in place, and run fast keyed lookups."
---

=== step === cover
## data.table Syntax & Keys
<img src="www/lesson-scenes/data-table-Syntax-and-Keys.webp" alt="A 3 by 3 cutaway rack of kraft parcel boxes with a dashed amber line hopping across boxes row by row, contrasted against one bold emerald arrow jumping straight to the emerald target parcel box" class="lesson-scene-img">

Support just called about tracking ID `P408`, and dispatch wants the average transit time for heavy Express parcels at each regional hub. In base R, your parcel log behaves like a table you have to copy whenever you tweak a column, and an unindexed lookup for `P408` scans from row 1 toward the bottom.

On a tiny eight-row log, that takes a blink. On eight million overnight sorting scans, nested subsetting gets hard to read, extra copies eat memory, and unindexed full-table scans stall every unindexed tracking lookup.

How can one compact table tool filter, summarize, edit columns in place, and jump straight to a tracking ID without scanning every row?

=== step === concept
## Meet the Parcel Log as a data.table

Start with a small overnight scan log of eight parcels across three regional hubs (`North`, `South`, and `East`). To work with it in `data.table`, wrap the columns in `data.table()`, which builds a `data.table` object (an upgraded `data.frame` that still works with base R functions).

You will also see `setDTthreads(1)` right under `library(data.table)` in every interactive block here. That keeps `data.table` on one CPU thread so interactive R runs safely and predictably in the page.

```r
# Build an 8-row parcel sorting log as a data.table
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
class(parcels)
parcels
#> [1] "data.table" "data.frame"
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P512  North Express         6          18
#> 2:      P104  South  Ground         5          42
#> 3:      P718   East Express         5          22
#> 4:      P305  North  Ground         4          32
#> 5:      P801  South Express         8          15
#> 6:      P219   East  Ground         3          44
#> 7:      P603  North Express         2          16
#> 8:      P408  South Express         7          12
```

Notice two helpful details in the printout. `class(parcels)` shows both `"data.table"` and `"data.frame"`, and each row number prints with a colon (`1:`, `2:`, ...) while each column shows its type (`<char>` for text, `<num>` for numbers).

=== step === concept
## One Bracket, Three Slots: DT[i, j, by]

In `dplyr`, you chain separate verbs like `filter()`, `select()`, `group_by()`, and `summarise()`. In `data.table`, where `DT` stands for any `data.table` (like `parcels`), those same three jobs sit inside one pair of square brackets: `DT[i, j, by]`, because `select()` and `summarise()` both live in the `j` slot.

Think of the bracket as a sentence you write in one order (`i`, then `j`, then `by`), while R runs it in the order **filter rows** (`i`), **split into groups** (`by`), then **compute columns or summaries** (`j`). In the diagram below, `.()` is shorthand for `list()`, covered shortly.

<img src="www/lesson-diagrams/data-table-Syntax-and-Keys/dt-bracket-anatomy.svg" alt="Diagram splitting parcels[tier == &quot;Express&quot;, .(avg = mean(transit_hrs)), by = hub] into three slots: i filters rows first, by splits matching rows into groups second, and j selects or computes columns third" class="lesson-diagram">

That layout keeps common queries short. Once you know what each slot does, you can read even a dense `data.table` line from left to right (even though R runs `i`, then `by`, then `j`).

=== step === quiz
## Quick Match: The Three Bracket Slots

Match each slot of `DT[i, j, by]` to its job (and its closest `dplyr` counterpart).

::match {"gate":true, "prompt":"Pair each data.table slot with what it does.", "pairs":[["i (first slot)","Filter which rows to keep (filter())"],["j (second slot)","Select or compute columns (select() / summarise())"],["by (third slot)","Split matching rows into groups (group_by())"]], "ok":"Exactly right. Write i, j, by in order, and R executes i first, by second, and j third.", "no":"Look at the bracket position: i sits before the first comma for rows, j sits in the middle for columns or calculations, and by sits last for groups."}
::hint Recall the order in DT[i, j, by]: rows come first, calculations go in the middle, and grouping is written at the end.

=== step === concept
## Filtering Rows in the i Slot

To keep only rows matching a condition, put the condition in `i` (the first slot). Inside the bracket, you write bare column names like `hub`, with no `parcels$` prefix.

When you only filter rows, the trailing comma is optional: `parcels[hub == "North"]` works the same as `parcels[hub == "North", ]`. Run both a single condition and a combined `&` (AND) condition to see the heavy Express parcels (5 kg or more).

```r
# Filter rows with single and combined conditions in i
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[hub == "North"]
parcels[tier == "Express" & weight_kg >= 5]
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P512  North Express         6          18
#> 2:      P305  North  Ground         4          32
#> 3:      P603  North Express         2          16
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P512  North Express         6          18
#> 2:      P718   East Express         5          22
#> 3:      P801  South Express         8          15
#> 4:      P408  South Express         7          12
```

The first query keeps the 3 `North` rows (`P512`, `P305`, `P603`). In the second result, notice why `P104` (5 kg, `Ground`) and `P603` (2 kg, `Express`) were both dropped: `&` keeps only rows where **both** checks are `TRUE`.

=== step === widget
## Watch the i Slot Filter Rows

Click **Show what changed** to watch `parcels[hub == "North"]` cross out the non-matching rows in the 8-row log. You can also press **Run** to execute the exact `data.table` code live in R.

::widget table-transform {"code":"parcels[hub == \"North\"]", "caption":"Only rows where hub equals North stay; the other 5 rows are dropped.", "before":{"cols":["parcel_id","hub","tier","weight_kg","transit_hrs"], "rows":[["P512","North","Express",6,18],["P104","South","Ground",5,42],["P718","East","Express",5,22],["P305","North","Ground",4,32],["P801","South","Express",8,15],["P219","East","Ground",3,44],["P603","North","Express",2,16],["P408","South","Express",7,12]]}, "after":{"cols":["parcel_id","hub","tier","weight_kg","transit_hrs"], "rows":[["P512","North","Express",6,18],["P305","North","Ground",4,32],["P603","North","Express",2,16]]}}

=== step === quiz
## Predict the Row Count

Here are the three `South` hub parcels in the log:

| parcel_id | hub | tier | weight_kg | transit_hrs |
|---|---|---|---|---|
| P104 | South | Ground | 5 | 42 |
| P801 | South | Express | 8 | 15 |
| P408 | South | Express | 7 | 12 |

How many rows does this filter return?

::predict {"correct":2, "gate":true, "code":"parcels[hub == \"South\" & tier == \"Express\"]", "ok":"Correct. P801 and P408 match both South and Express; P104 is dropped because it is Ground.", "no":"Check both parts of the & condition against the three South rows: only rows that are both South AND Express survive."}
- 1 row
- 2 rows
- 3 rows
::hint Count the South rows above where the tier column equals Express.

=== step === concept
## Selecting Columns in j with .()

To pick columns instead of filtering rows, leave `i` blank and start with a comma: `parcels[, ...]`. That leading comma tells R "keep all rows, and move into the `j` slot."

The dot-parentheses helper `.()` is `data.table`'s shorthand for `list()`. Wrapping column names in `.()` returns a **table** (`data.table`), whereas a bare column name with no `.()` returns a plain **vector**.

```r
# Compare a bare column name (vector) vs .() (data.table) in j
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[, transit_hrs]
parcels[, .(parcel_id, transit_hrs)]
#> [1] 18 42 22 32 15 44 16 12
#>    parcel_id transit_hrs
#>       <char>       <num>
#> 1:      P512          18
#> 2:      P104          42
#> 3:      P718          22
#> 4:      P305          32
#> 5:      P801          15
#> 6:      P219          44
#> 7:      P603          16
#> 8:      P408          12
```

In the output above, `[1] 18 42 22 32 15 44 16 12` is a plain 8-number vector, whereas `parcels[, .(parcel_id, transit_hrs)]` returns an 8-row, 2-column `data.table`.

Reach for `parcels[, .(col1, col2)]` whenever you want a table back, and `parcels[, col1]` when you need a bare vector for another function.

=== step === quiz
## Vector or Table?

What is the difference between `parcels[, transit_hrs]` and `parcels[, .(transit_hrs)]`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Spot on. .() is shorthand for list(), so wrapping a column in .() always hands back a data.table rather than a plain vector.", "no":"Remember what .() stands for: it is an alias for list(), which keeps the result as table columns instead of dropping down to a bare vector."}
- They return the exact same data.table object
- The first returns a plain numeric vector; the second returns a 1-column data.table
- The first keeps all 8 rows; the second drops duplicate transit times
::hint Think about the shorthand meaning of .() in data.table: it is an alias for list().

=== step === concept
## Computing Summaries with j and .N

The `j` slot can hold any R expression, not just column names. Wrap named calculations in `.()` to build a clean summary table, just like `summarise()` in `dplyr`.

`data.table` also gives you `.N`, a built-in shortcut for the number of rows in the current subset or group. Combine `i` and `j` to inspect overall transit times first, then only `Express` parcels.

```r
# Compute mean transit time and row count (.N) for all rows, then Express only
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[, .(avg_hrs = mean(transit_hrs), n = .N)]
parcels[tier == "Express", .(avg_hrs = mean(transit_hrs), n = .N)]
#>    avg_hrs     n
#>      <num> <int>
#> 1:  25.125     8
#>    avg_hrs     n
#>      <num> <int>
#> 1:    16.6     5
```

Look how cleanly `i` runs before `j`: the first line averages all 8 parcels (`25.125` hrs), while the second filters to the 5 `Express` rows first and averages just those (`16.6` hrs).

=== step === concept
## Grouping in One Line with by

Now fill the third slot, `by`, to run `j` separately inside each group. Pass a single bare column name like `by = hub` to compute summaries per hub.

Combining all three slots answers dispatch's opening question in a single readable line: average transit time and parcel count per hub for heavy Express parcels (5 kg or more).

```r
# Group all parcels and heavy Express parcels by hub
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[, .(avg_hrs = mean(transit_hrs), n = .N), by = hub]
parcels[tier == "Express" & weight_kg >= 5, .(avg_hrs = mean(transit_hrs), n = .N), by = hub]
#>       hub avg_hrs     n
#>    <char>   <num> <int>
#> 1:  North      22     3
#> 2:  South      23     3
#> 3:   East      33     2
#>       hub avg_hrs     n
#>    <char>   <num> <int>
#> 1:  North    18.0     1
#> 2:   East    22.0     1
#> 3:  South    13.5     2
```

The first table reports overall hub averages of `22` hrs (`North`), `23` hrs (`South`), and `33` hrs (`East`).

The second table gives dispatch's exact answer for heavy Express parcels: `North` (`18.0` hrs, `n = 1`), `East` (`22.0` hrs, `n = 1`), and `South` (`13.5` hrs, `n = 2`). Notice that `.N` counts rows inside **each group** rather than the whole table.

=== step === concept
## Grouping by Two Columns

When one grouping column is too coarse, wrap two or more bare column names in `.()`, as in `by = .(hub, tier)`. `data.table` splits the log into every combination of `hub` and `tier` that appears in the data.

```r
# Group summaries by both hub and tier
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[, .(avg_hrs = mean(transit_hrs), n = .N), by = .(hub, tier)]
#>       hub    tier avg_hrs     n
#>    <char>  <char>   <num> <int>
#> 1:  North Express    17.0     2
#> 2:  South  Ground    42.0     1
#> 3:   East Express    22.0     1
#> 4:  North  Ground    32.0     1
#> 5:  South Express    13.5     2
#> 6:   East  Ground    44.0     1
```

Across every hub, `Express` is far faster than `Ground`: `17.0` vs `32.0` hrs in `North`, `13.5` vs `42.0` hrs in `South`, and `22.0` vs `44.0` hrs in `East`.

=== step === quiz
## Complete the DT[i, j, by] Line

Fill the three blanks to keep only Express parcels, count the rows in each group, and group by `hub`.

::fill-blank {"gate":true, "prompt":"parcels[___ == \"Express\", .(avg_hrs = mean(transit_hrs), count = ___), ___ = hub]", "blanks":["tier",".N","by"], "bank":["tier",".N","by","hub","nrow","group"], "ok":"Nice. tier filters in i, .N counts rows per group in j, and by assigns the grouping column.", "no":"Match each slot: the column holding Express goes in i, the built-in row-count symbol goes in j, and the grouping argument name goes last."}
::hint Check the three jobs left to right: which column contains "Express", which two-character symbol counts group rows, and which argument names the grouping slot?

=== step === tryit
## Try It: Summarize Express Parcels by Hub

Replace the two `____` blanks so `summary_dt` filters `parcels` to `"Express"` rows in `i`, computes `avg_hrs = mean(transit_hrs)` and `n = .N` in `j`, and groups by `hub`. Run it to check the three hub averages (`North`: `17.0`, `East`: `22.0`, `South`: `13.5`).

```r
# Summarize Express parcels by hub using DT[i, j, by]
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)

summary_dt <- parcels[____, .(avg_hrs = mean(transit_hrs), n = .N), by = ____]
summary_dt
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|[\\n;])[ \\t]*summary_dt[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|[\\n;])[ \\t]*summary_dt[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*summary_dt[ \\t]*(?:<-|=)[ \\t]*(?:parcels\\x5B\\s*(?:tier[ \\t]*==[ \\t]*(?:\"Express\"|'Express')|(?:\"Express\"|'Express')[ \\t]*==[ \\t]*tier|tier[ \\t]*%in%[ \\t]*(?:\"Express\"|'Express'))[ \\t]*,\\s*(?:\\.|list)[ \\t]*[(]\\s*avg_hrs[ \\t]*=[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*transit_hrs(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*,\\s*n[ \\t]*=[ \\t]*\\.N\\s*[)][ \\t]*,\\s*by[ \\t]*=[ \\t]*(?:hub|(?:\"hub\"|'hub')|\\.[ \\t]*[(][ \\t]*hub[ \\t]*[)])\\s*\\x5D|[(][ \\t]*parcels\\x5B\\s*(?:tier[ \\t]*==[ \\t]*(?:\"Express\"|'Express')|(?:\"Express\"|'Express')[ \\t]*==[ \\t]*tier|tier[ \\t]*%in%[ \\t]*(?:\"Express\"|'Express'))[ \\t]*,\\s*(?:\\.|list)[ \\t]*[(]\\s*avg_hrs[ \\t]*=[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*transit_hrs(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*,\\s*n[ \\t]*=[ \\t]*\\.N\\s*[)][ \\t]*,\\s*by[ \\t]*=[ \\t]*(?:hub|(?:\"hub\"|'hub')|\\.[ \\t]*[(][ \\t]*hub[ \\t]*[)])\\s*\\x5D[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean summary. Filtering in i and grouping by hub produced North (17.0, n=2), East (22.0, n=1), and South (13.5, n=2) in one line.", "no":"Keep summary_dt assigned once, filter tier == \"Express\" in the first blank, and put hub after by = in the second blank."}
::hint Put a row condition comparing tier to "Express" in the first blank.
::hint Put the bare grouping column name hub in the second blank after by =.
::solution
```r
# Summarize Express parcels by hub using DT[i, j, by]
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)

summary_dt <- parcels[tier == "Express", .(avg_hrs = mean(transit_hrs), n = .N), by = hub]
summary_dt
```

=== step === concept
## Updating Columns in Place with :=

So far every query returned a new table and left `parcels` unchanged. On a multi-million-row log, though, copying the table just to add a flag column or fix one scan time wastes memory and time.

The `:=` operator solves that by **modifying columns by reference** (right inside `parcels`, with no `<-` assignment). You can add a brand-new column for all rows, or combine `i` with `:=` to patch only matching rows.

```r
# Add is_slow to every row and correct P408 transit time in place with :=
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
parcels[, is_slow := transit_hrs > 24]
parcels[parcel_id == "P408", transit_hrs := 10]
parcels[, .(parcel_id, transit_hrs, is_slow)]
#>    parcel_id transit_hrs is_slow
#>       <char>       <num>  <lgcl>
#> 1:      P512          18   FALSE
#> 2:      P104          42    TRUE
#> 3:      P718          22   FALSE
#> 4:      P305          32    TRUE
#> 5:      P801          15   FALSE
#> 6:      P219          44    TRUE
#> 7:      P603          16   FALSE
#> 8:      P408          10   FALSE
```

In the printed result, `P104`, `P305`, and `P219` are flagged `TRUE` as slow, and `P408`'s `transit_hrs` changed in place from `12` to `10`.

Because `:=` updates in place, it prints nothing on its own; add a line like `parcels[, .(parcel_id, transit_hrs, is_slow)]` when you want to inspect the result.

=== step === concept
## The Reference Trap and copy()

In-place editing brings one surprise if you come from `data.frame` or `dplyr`. Assigning `backup <- parcels` does **not** make an independent duplicate; both names point to the same `data.table` in memory, so a `:=` edit on `parcels` also changes `backup`.

When you truly need a frozen snapshot before editing with `:=`, call `copy()` explicitly. Compare the two approaches side by side below.

```r
# Plain assignment shares the table; copy() makes an independent snapshot
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
backup <- parcels
parcels[, is_slow := transit_hrs > 24]
"is_slow" %in% names(backup)

snapshot <- copy(parcels)
parcels[, is_heavy := weight_kg >= 5]
c(snapshot_cols = ncol(snapshot), parcels_cols = ncol(parcels))
#> [1] TRUE
#> snapshot_cols  parcels_cols 
#>             6             7
```

Look at the proof: `backup` silently gained `is_slow` (`TRUE`), whereas `snapshot` stayed frozen at `6` columns after `is_heavy` pushed `parcels` to `7`.

=== step === quiz
## Check Your Intuition on := and copy()

Select **all** statements that are TRUE when working with a `data.table` named `parcels`.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three true statements nail how reference semantics work: := updates in place, plain <- shares the underlying table, and copy() isolates a snapshot.", "no":"Careful: plain <- does NOT duplicate a data.table, and := leaves all existing columns intact while adding or updating the target column."}
- `parcels[, is_slow := transit_hrs > 24]` updates `parcels` without needing `parcels <-`
- `backup <- parcels` automatically freezes `backup` so later `:=` edits cannot touch it
- `snapshot <- copy(parcels)` creates an independent table safe from later `:=` edits
- `parcels[parcel_id == "P408", transit_hrs := 10]` changes only the matching row in place
::hint Think about what happened in the previous R output: `"is_slow" %in% names(backup)` printed `TRUE`, while `ncol(snapshot)` stayed at `6`.

=== step === concept
## Why Unkeyed Lookups Scan Every Row

Now tackle dispatch's tracking lookup problem. On an unindexed first `==` filter like `parcels[parcel_id == "P603"]`, R checks every row of the unsorted `parcel_id` column (all 8 rows, finding `"P603"` at row 7 in the diagram below).

Once sorted by a key, `data.table` uses **binary search**: it checks the middle row, discards the half where the target cannot live, and repeats. Each check cuts the remaining rows in half, so 8 rows shrink `8, 4, 2, 1` in just **3 halvings** (at most 4 checks total, versus scanning all 8 rows).

<img src="www/lesson-diagrams/data-table-Syntax-and-Keys/keyed-binary-search.svg" alt="Side-by-side comparison finding P603 in the 8-row parcels table: unkeyed linear scan checks all 8 rows (matching P603 at row 7), while keyed binary search checks midpoint row 4 (P408), jumps to the upper half, and matches row 6 (P603) on check 2" class="lesson-diagram">

During that first `==` scan, `data.table` quietly builds a hidden lookup list (called a secondary index) so later `==` filters do not rescan every row.

=== step === concept
## Sort and Index in Place with setkey()

To avoid even that first full scan and skip writing `parcel_id ==`, you can sort the table up front and register a primary key. Call `setkey(parcels, parcel_id)` to sort `parcels` **in place** by `parcel_id` and register that column as its active key. Like `:=`, `setkey()` modifies `parcels` directly, so no `<-` assignment is needed.

```r
# Sort and index parcels in place by parcel_id using setkey()
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
setkey(parcels, parcel_id)
key(parcels)
parcels
#> [1] "parcel_id"
#> Key: <parcel_id>
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P104  South  Ground         5          42
#> 2:      P219   East  Ground         3          44
#> 3:      P305  North  Ground         4          32
#> 4:      P408  South Express         7          12
#> 5:      P512  North Express         6          18
#> 6:      P603  North Express         2          16
#> 7:      P718   East Express         5          22
#> 8:      P801  South Express         8          15
```

`key(parcels)` returns `"parcel_id"` to confirm the active key, and the printed table now shows a `Key: <parcel_id>` header above rows sorted from `P104` to `P801`.

=== step === quiz
## How Fast Does Halving Shrink a Log?

Now that `setkey()` keeps the table sorted for binary search, see how fast halving shrinks a bigger log.

Slide to estimate the exact number of halvings needed to cut a sorted log of **1,024** parcels down to **1** parcel (each step divides the remaining rows by 2).

::slider-guess {"gate":true, "min":1, "max":50, "step":1, "start":25, "answer":10, "tol":1, "label":"Halvings to shrink 1,024 sorted rows down to 1", "unit":" halvings", "ok":"Right! 2^10 = 1,024, so 10 halvings shrink 1,024 rows to 1 (finding any ID in about 10 to 11 comparisons instead of scanning up to 1,024 rows).", "no":"Try doubling from 1: 1, 2, 4, 8 (3 halvings), then 16, 32, 64, 128, 256, 512, 1,024."}
::hint Recall 8 rows took 3 halvings (8, 4, 2, 1). Keep doubling from 8 up to 1,024 and count each step.

=== step === concept
## Single-Column Keyed Lookups

Once a key is set, you drop the column name and `==` inside `i`. Pass a value directly, as in `parcels["P408"]`, to trigger a fast binary-search lookup on the key column, or pass a vector like `parcels[c("P104", "P408")]` to pull several IDs at once.

```r
# Look up one ID and multiple IDs on a single-column key
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
setkey(parcels, parcel_id)
parcels["P408"]
parcels[c("P104", "P408")]
#> Key: <parcel_id>
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P408  South Express         7          12
#> Key: <parcel_id>
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P104  South  Ground         5          42
#> 2:      P408  South Express         7          12
```

`parcels["P408"]` returns the `P408` row (`South`, `Express`, `7` kg, `12` hrs), and `c(...)` looks up multiple values inside **one** key column (`parcel_id`).

Unlike an automatic secondary index (which speeds up repeated `==` filters without reordering the table), `setkey()` sorts the table up front and unlocks this compact `DT["P408"]` syntax.

=== step === concept
## Composite Keys With .()

Keys can span more than one column. Calling `setkey(parcels, hub, tier)` sorts the table by `hub`, then `tier`, and wrapping values in `.()` matches one value per key column.

```r
# Set a two-column composite key and look up a (hub, tier) pair with .()
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)
setkey(parcels, hub, tier)
parcels[.("South", "Express")]
#> Key: <hub, tier>
#>    parcel_id    hub    tier weight_kg transit_hrs
#>       <char> <char>  <char>     <num>       <num>
#> 1:      P801  South Express         8          15
#> 2:      P408  South Express         7          12
```

Whereas `c()` looks up multiple values for **one** key column, `.()` passes one value per column across a **multi-column** key, returning both `South` `Express` rows (`P801` and `P408`). Keep that tradeoff in mind: a `data.table` holds one active key at a time, so calling `setkey(parcels, hub, tier)` replaces `<parcel_id>` with `<hub, tier>`.

=== step === quiz
## Order the Safe Dispatch Workflow

Arrange these five steps in the right order to keep a safe baseline snapshot, flag slow parcels in place, and run a fast keyed lookup for `"P408"`.

::reorder {"gate":true, "prompt":"Order the dispatch workflow to protect the raw table, add the is_slow flag first, then key and look up P408.", "ok":"Clean sequence. Create the data.table, copy() a safe baseline before mutating, flag with :=, index with setkey(), then look up P408 directly.", "no":"Remember two dependencies: save copy() BEFORE any := edit modifies the table, and call setkey() BEFORE running a keyed DT[\"P408\"] lookup."}
- Build the log with `data.table()`
- Save an independent baseline with `copy()`
- Add a slow-parcel flag in place with `:=`
- Sort and index `parcel_id` with `setkey()`
- Look up `"P408"` directly with `parcels["P408"]`
::hint Which step must happen BEFORE `:=` so your baseline stays untouched? And which step must happen BEFORE `parcels["P408"]`?

=== step === tryit
## Try It: Key and Look Up Tracking ID P408

Fill in the two `____` blanks to sort and index `parcels` by `parcel_id` using `setkey()`, then pull `"P408"` with a direct keyed lookup (not `parcel_id == "P408"`) and store it in `found`. Run it to verify the single `South` Express row prints.

```r
# Key parcels by parcel_id and look up "P408" directly
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)

setkey(parcels, ____)
found <- parcels[____]
found
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*found[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*found[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:data\\.table::)?(?:setkey[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?parcels[ \\t]*,[ \\t]*(?:parcel_id|\"parcel_id\"|'parcel_id')[ \\t]*[)]|setkeyv[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?parcels[ \\t]*,[ \\t]*(?:cols[ \\t]*=[ \\t]*)?(?:\"parcel_id\"|'parcel_id')[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?\\n)(?:[ \\t]*(?:;|#[^\\n]*\\n|\\n))*[ \\t]*found[ \\t]*(?:<-|=)[ \\t]*(?:parcels\\x5B\\s*(?:(?:\"P408\"|'P408')|(?:\\.|list)[ \\t]*[(][ \\t]*(?:\"P408\"|'P408')[ \\t]*[)])(?:\\s*,)?\\s*\\x5D|[(][ \\t]*parcels\\x5B\\s*(?:(?:\"P408\"|'P408')|(?:\\.|list)[ \\t]*[(][ \\t]*(?:\"P408\"|'P408')[ \\t]*[)])(?:\\s*,)?\\s*\\x5D[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Found in one keyed lookup. setkey(parcels, parcel_id) sorted the table in place, and parcels[\"P408\"] returned the South Express row (7 kg, 12 hrs).", "no":"Pass the bare column name parcel_id to setkey(), then look up the quoted tracking ID \"P408\" directly inside parcels[ ] (without ==)."}
::hint Put parcel_id (unquoted) in the first blank inside setkey().
::hint Put "P408" (quoted) in the second blank inside parcels[ ].
::solution
```r
# Key parcels by parcel_id and look up "P408" directly
suppressPackageStartupMessages(library(data.table))
setDTthreads(1)

parcels <- data.table(
  parcel_id   = c("P512", "P104", "P718", "P305", "P801", "P219", "P603", "P408"),
  hub         = c("North", "South", "East", "North", "South", "East", "North", "South"),
  tier        = c("Express", "Ground", "Express", "Ground", "Express", "Ground", "Express", "Express"),
  weight_kg   = c(6, 5, 5, 4, 8, 3, 2, 7),
  transit_hrs = c(18, 42, 22, 32, 15, 44, 16, 12)
)

setkey(parcels, parcel_id)
found <- parcels["P408"]
found
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Introduction to data.table (CRAN vignette)](https://cran.r-project.org/web/packages/data.table/vignettes/datatable-intro.html)
- [Reference semantics (CRAN vignette)](https://cran.r-project.org/web/packages/data.table/vignettes/datatable-reference-semantics.html)
- [Keys and fast binary search based subset (CRAN vignette)](https://cran.r-project.org/web/packages/data.table/vignettes/datatable-keys-fast-subset.html)
- [data.table package overview on CRAN](https://cran.r-project.org/web/packages/data.table/index.html)

=== step === complete
## Ready for Faster Tables

You can now read and write `DT[i, j, by]` to filter rows in `i`, select or compute columns with `.()` and `.N` in `j`, and group with `by`. You also know how to update columns in place with `:=`, when `copy()` prevents accidental mutation, and how `setkey()` enables fast keyed lookups like `DT["P408"]` and `DT[.("South", "Express")]`.

Next up in this course, you will compare `data.table` directly against `dplyr` on readable workflows and speed.
