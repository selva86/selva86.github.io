---
title: "R Foundations Lesson 2: Data Frames and Tibbles"
description: "Build rectangular data frames in R, inspect rows and columns, slice cells safely, and spot the three base R quirks that tibbles fix."
catalog_blurb: "Build rectangular tables, extract columns safely, and compare tibbles."
keywords: "data frame in R, tibble vs data frame, data.frame function, drop FALSE in R, R subsetting rows columns, R foundations"
post_type: "LESSON"
curriculum_id: "1.2.2"
course_id: "nr-structures"
course_title: "R Foundations: Data Structures"
course_lesson: "2"
course_total: "5"
course_landing: "R-Foundations-Structures-Course.html"
course_prev: "Lists-and-Nested-Data.html"
course_next: "Inspecting-Data-Structure.html"
target_minutes: "12"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
---

=== step === cover

## Data Frames and Tibbles

<img src="www/lesson-scenes/Data-Frames-and-Tibbles.svg" alt="Minimalist flat illustration of a pottery mug, ceramic vase, and firing log clipboard resting on a kiln shelf" class="lesson-scene-img">

You help run weekend kiln firings at a neighborhood pottery studio. Potters count on the firing log to know how many pieces went inside each load, how hot the kiln ran, and which batches have cooled enough for pickup.

To track the log in R, you started with four separate vectors gathered into a plain list: one for batch codes, one for piece counts, one for peak temperatures in Celsius, and one for whether each batch has cooled. That feels tidy until someone drops one cooling check while logging the weekend run.

A plain list quietly accepts mismatched lengths without warning, so batch codes and cooling flags drift out of line. And once you move to a table in base R, printing a long log, typing only part of a column name, and pulling out a single column can all behave in ways that surprise beginners.

How do you lock equal-length typed columns into one rectangular table in R, pull out the exact column or cell you need, and spot the three everyday quirks that tibbles fix?

=== step === concept

## Why a Plain List Falls Short

A plain `list()` lets every slot hold whatever length it wants. Suppose you recorded four firing batches, but forgot to enter the cooling check for the fourth one.

```r
# Store four kiln vectors in a plain list (cooled is missing one entry)
log_list <- list(
  batch = c("B01", "B02", "B03", "B04"),
  pieces = c(14, 18, 12, 16),
  temp_c = c(1220, 1185, 1160, 1225),
  cooled = c(TRUE, TRUE, FALSE)
)
str(log_list)
#> List of 4
#>  $ batch : chr [1:4] "B01" "B02" "B03" "B04"
#>  $ pieces: num [1:4] 14 18 12 16
#>  $ temp_c: num [1:4] 1220 1185 1160 1225
#>  $ cooled: logi [1:3] TRUE TRUE FALSE
```

R accepts `log_list` with zero complaint. Look at the last line of `str(log_list)`: `cooled` has length `3` (`[1:3]`), while the other three slots have length `4` (`[1:4]`).

Nothing ties position 4 of `batch` (`"B04"`) to a cooling status. For tabular records where every row describes one firing batch, you want R to enforce matching column lengths.

=== step === concept

## A Data Frame Is a List of Equal Columns

A **data frame** solves that problem by locking vectors side by side inside named columns. Underneath, it is still a list of typed vectors, except every column must share the same length.

Below, we restore the missing cooling check and add a fifth batch, `"B05"`, giving us five weekend batches to explore.

```r
# Build a 5-row, 4-column kiln firing log with data.frame()
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln
str(kiln)
#>   batch pieces temp_c cooled
#> 1   B01     14   1220   TRUE
#> 2   B02     18   1185   TRUE
#> 3   B03     12   1160  FALSE
#> 4   B04     16   1225   TRUE
#> 5   B05     15   1190  FALSE
#> 'data.frame':	5 obs. of  4 variables:
#>  $ batch : chr  "B01" "B02" "B03" "B04" ...
#>  $ pieces: num  14 18 12 16 15
#>  $ temp_c: num  1220 1185 1160 1225 1190
#>  $ cooled: logi  TRUE TRUE FALSE TRUE FALSE
```

Printing `kiln` lines up one firing batch per row, numbered `1` through `5` down the left side. Running `str(kiln)` exposes what sits underneath: 5 observations (rows) of 4 variables (columns), where `batch` stays character (`chr`), `pieces` and `temp_c` stay numeric (`num`), and `cooled` stays logical (`logi`).

<img src="www/lesson-diagrams/Data-Frames-and-Tibbles/data-frame-as-list.svg" alt="Diagram comparing a plain list allowing mismatched lengths with a kiln data frame locking four equal-length typed columns into five aligned rows" class="lesson-diagram">

=== step === concept

## Length Mismatches and Silent Recycling

Now go back to a 4-batch firing log (like Slide 2) and watch how `data.frame()` handles mismatched column lengths.

If you pass a 4-item `batch` vector beside a 3-item `cooled` vector, `data.frame()` stops immediately with `arguments imply differing number of rows: 4, 3`, catching the dropped check before rows drift out of line.

When the shorter length divides evenly into the longer one (like 2 into 4), however, base R silently repeats (**recycles**) the shorter vector with zero warning:

```r
# Exact multiples (4 rows and 2 flags) recycle silently in data.frame()
data.frame(
  batch = c("B01", "B02", "B03", "B04"),
  cooled = c(TRUE, FALSE)
)
#>   batch cooled
#> 1   B01   TRUE
#> 2   B02  FALSE
#> 3   B03   TRUE
#> 4   B04  FALSE
```

Look at the `cooled` column: R quietly repeated `TRUE, FALSE` onto rows 3 and 4 (`TRUE FALSE TRUE FALSE`). Always pass equal-length vectors when each row carries its own reading, so a missing check never turns into silently repeated data.

=== step === quiz

## Check: What Holds a Data Frame Together

Underneath the printed table, how does R actually store `kiln`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes. A data frame is a list of equal-length vectors, so each column keeps its own type (text, numeric, or logical) while every row stays aligned.", "no":"Look back at the str(kiln) output: each column starts with $ and shows its own type (chr, num, logi), yet all four columns share length 5."}
- One long character vector with commas separating every cell
- A list of equal-length vectors where each column keeps its own type
- Four separate vectors that only line up when printed to the console
- A grid where every column must hold the same data type
::hint Look at how `str(kiln)` prints each column starting with `$`.
::hint Each column shows a different type label (`chr`, `num`, `logi`), while every row lines up cleanly.

=== step === widget

## Explore Columns and Dimensions

Toggle columns on and off below to see how a data frame behaves as a collection of typed columns. Watch the table, `dim(df)` (which prints rows first, then columns), each column type badge, and the generated `data.frame()` code update together.

::widget dataframe-builder {"columns":[{"name":"batch","type":"character","values":["B01","B02","B03","B04","B05"]},{"name":"pieces","type":"numeric","values":[14,18,12,16,15]},{"name":"temp_c","type":"numeric","values":[1220,1185,1160,1225,1190]},{"name":"cooled","type":"logical","values":["TRUE","TRUE","FALSE","TRUE","FALSE"]}]}

Try turning off `cooled` and pressing Run in the code box below the preview. Notice that the row count stays `5` while the column count drops from `4` to `3`, because removing one slot from the list removes one column.

=== step === concept

## Checking Shape with nrow(), ncol(), and names()

When a table arrives from someone else, check its shape before touching any values. Three base R helpers tell you the essentials: `nrow()` counts rows, `ncol()` counts columns, and `names()` lists the column labels, plus `length()` as a clue to what sits underneath.

```r
# Inspect row count, column count, list length, and column names
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
nrow(kiln)
ncol(kiln)
length(kiln)
names(kiln)
#> [1] 5
#> [1] 4
#> [1] 4
#> [1] "batch"  "pieces" "temp_c" "cooled"
```

There are `5` firing batches (rows) and `4` variables (columns), named `"batch"`, `"pieces"`, `"temp_c"`, and `"cooled"`. Notice the quiet clue in `length(kiln)`: it returns `4`, not `5` and not `20`, because underneath `kiln` is a list containing `4` column vectors.

=== step === quiz

## Predict: Counting a Rectangular Table

Suppose `kiln` holds 5 firing batches across 4 columns (`batch`, `pieces`, `temp_c`, `cooled`). What do these two lines print?

::predict {"correct":2, "gate":true, "code":"nrow(kiln)\nlength(kiln)", "ok":"Right. nrow(kiln) counts the 5 rows, while length(kiln) counts the 4 list elements (columns) that make up the data frame.", "no":"Remember how R stores a data frame underneath: it is a list whose elements are the columns, not the individual cells or rows."}
- `5` and `20`
- `5` and `4`
- `4` and `5`
- `20` and `4`
::hint `nrow()` always returns the number of observations (rows).
::hint A data frame is built on a list where each column is one element, so `length()` counts columns.

=== step === concept

## Pulling One Column with $, [[ ]], and [ ]

Because a data frame is a named list underneath, the same three list operators pull out a single column. The difference is whether you want the raw vector or a 1-column table.

```r
# Compare $, [[ ]], and [ ] on a single column
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln$pieces
kiln[["pieces"]]
kiln["pieces"]
sum(kiln$pieces)
#> [1] 14 18 12 16 15
#> [1] 14 18 12 16 15
#>   pieces
#> 1     14
#> 2     18
#> 3     12
#> 4     16
#> 5     15
#> [1] 75
```

Both `kiln$pieces` and `kiln[["pieces"]]` unwrap the column and return a plain numeric vector, ready for math like `sum(kiln$pieces)` (`75` total pieces fired). Single-bracket `kiln["pieces"]` keeps the table frame around it, returning a 1-column data frame with its header and row numbers.

Use `[[...]]` whenever the column name is stored inside a variable (for instance, `col <- "pieces"` then `kiln[[col]]`), because `$` only looks for the literal text you type right after it.

=== step === quiz

## Match Column Extraction Operators

Match each expression on `kiln` with what R gives back.

::match {"gate":true, "prompt":"Link each column lookup with the object it returns:", "pairs":[["kiln$pieces","Plain numeric vector of piece counts (unquoted name)"],["kiln[[\"pieces\"]]","Plain numeric vector (works with a quoted name or variable)"],["kiln[\"pieces\"]","1-column data frame keeping the table wrapper"]],"ok":"Clean match. Both $ and [[ ]] unwrap the column vector, while single-bracket [ ] keeps the data frame wrapper.","no":"Check whether the operator unwraps the list slot into a plain vector ($ and [[ ]]) or keeps a table around it ([ ])."}
::hint Single brackets on a list return a smaller list (here, a 1-column data frame).
::hint Double brackets `[[ ]]` accept quotes and variables, whereas `$` takes a bare column name.

=== step === concept

## Slicing Rows and Cells with [row, col]

Adding a comma inside single brackets turns a data frame lookup into a two-slot grid slice: `df[row, col]`, always rows first and columns second. Leave either slot blank to keep every row or every column.

```r
# Slice one cell, one full row, a mini table, and one column
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln[2, 3]
kiln[2, ]
kiln[c(1, 3), c("batch", "temp_c")]
kiln[, "temp_c"]
#> [1] 1185
#>   batch pieces temp_c cooled
#> 2   B02     18   1185   TRUE
#>   batch temp_c
#> 1   B01   1220
#> 3   B03   1160
#> [1] 1220 1185 1160 1225 1190
```

`kiln[2, 3]` grabs one cell: row 2, column 3 (`1185` degrees). `kiln[2, ]` keeps all columns for batch `"B02"` as a 1-row data frame, and `kiln[c(1, 3), c("batch", "temp_c")]` returns a smaller 2-by-2 data frame.

Look closely at the fourth line, `kiln[, "temp_c"]`: even with the comma, selecting just one column quietly stripped away the table frame and returned a plain numeric vector.

=== step === concept

## Keeping a Table Shape with drop = FALSE

That sudden switch from data frame to plain vector breaks downstream code that expects a table (for example, calling `ncol()` or passing it to a table function). Adding `drop = FALSE` tells base R not to drop the table wrapper when only one column remains.

```r
# Compare default drop behavior against drop = FALSE
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln[, "temp_c", drop = FALSE]
ncol(kiln[, "temp_c"])
ncol(kiln[, "temp_c", drop = FALSE])
#>   temp_c
#> 1   1220
#> 2   1185
#> 3   1160
#> 4   1225
#> 5   1190
#> NULL
#> [1] 1
```

Without `drop = FALSE`, `ncol(kiln[, "temp_c"])` prints `NULL` (R's empty 'nothing here' value), because a plain vector has no columns. With `drop = FALSE`, R keeps a 1-column data frame and `ncol()` cleanly reports `1`.

You now have two safe ways to keep a single-column table in base R: leave out the comma (`kiln["temp_c"]`) or add `drop = FALSE` (`kiln[, "temp_c", drop = FALSE]`).

=== step === quiz

## Check: Vector or Data Frame?

Which of these expressions return a **data frame** (not a plain vector)?

::multi-select {"correct":[1,4,5], "gate":true, "ok":"Exact. kiln[\"temp_c\"] keeps the list wrapper, drop = FALSE prevents simplification, and kiln[2, ] keeps all four columns for row 2.", "no":"Check the two ways a single column drops to a vector: $ always unwraps, and [row, col] with one column drops unless you pass drop = FALSE."}
- `kiln["temp_c"]`
- `kiln$temp_c`
- `kiln[, "temp_c"]`
- `kiln[, "temp_c", drop = FALSE]`
- `kiln[2, ]`
::hint Expressions that extract a column with `$` or with `[ , "col"]` and no `drop = FALSE` return a plain vector.
::hint Leaving out the comma (`kiln["temp_c"]`), adding `drop = FALSE`, or slicing one row with all columns keeps the data frame.

=== step === tryit

## Practice: Inspect and Slice the Kiln Log

Complete the two blanks in the editor so that:
1. `n_batches` stores the row count of `kiln` using `nrow()`.
2. `temps_df` keeps `"temp_c"` as a 1-column data frame using `[row, col]` indexing with `drop = FALSE`.

```r
# Build the kiln firing log (5 batches, 4 columns)
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)

# Store the row count and keep temp_c as a 1-column data frame
n_batches <- ____
temps_df <- ____

n_batches
temps_df
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_batches[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n_batches[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*temps_df[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*temps_df[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_batches[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?nrow[ \\t]*[(][ \\t]*kiln[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?nrow[ \\t]*[(][ \\t]*kiln[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*temps_df[ \\t]*(?:<-|=)[ \\t]*(?:kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"temp_c\")|(?:'temp_c'))|3L?)[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*\\x5D|[(][ \\t]*(?:kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"temp_c\")|(?:'temp_c'))|3L?)[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. n_batches captures 5 rows dynamically with nrow(), and drop = FALSE keeps temp_c as a 1-column data frame.", "no":"Use nrow(kiln) for n_batches, and slice kiln[, \"temp_c\", drop = FALSE] (with the comma and drop = FALSE) for temps_df."}
::hint Call `nrow(kiln)` instead of typing `5`, so the code updates if more batches are added later.
::hint Inside `kiln[ , , ]`, leave the row slot blank, put `"temp_c"` (or `3`) in the column slot, and add `drop = FALSE` as the third argument.
::solution
```r
# Build the kiln firing log (5 batches, 4 columns)
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)

# Store the row count and keep temp_c as a 1-column data frame
n_batches <- nrow(kiln)
temps_df <- kiln[, "temp_c", drop = FALSE]

n_batches
temps_df
```

=== step === concept

## Adding a Computed Column

Once you can read values out of `kiln`, you can add new columns right onto it. Adding a column works just like adding a new named slot to a list: assign a vector of the same length to a new name with `$`. A single length-1 value also works, because R intentionally repeats it for every row.

Suppose the studio charges 3 dollars per piece fired and wants a `fee_usd` column right inside `kiln`.

```r
# Add a computed firing fee column (3 dollars per piece)
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln$fee_usd <- kiln$pieces * 3
kiln
ncol(kiln)
sum(kiln$fee_usd)
#>   batch pieces temp_c cooled fee_usd
#> 1   B01     14   1220   TRUE      42
#> 2   B02     18   1185   TRUE      54
#> 3   B03     12   1160  FALSE      36
#> 4   B04     16   1225   TRUE      48
#> 5   B05     15   1190  FALSE      45
#> [1] 5
#> [1] 225
```

R multiplies each of the 5 piece counts by `3`, appends `fee_usd` as the 5th column (`ncol(kiln)` climbs from `4` to `5`), and leaves all earlier columns intact. Summing `kiln$fee_usd` gives `225` dollars across the 75 total pieces (14 + 18 + 12 + 16 + 15 = 75).

=== step === tryit

## Practice: Add a Capacity Column

Each kiln shelf holds `20` pieces maximum. Fill in the two blanks so that:
1. A new column `open_spots` stores `20` minus the batch's piece count.
2. The last line prints all column names of `kiln` with `names()`.

```r
# Build the kiln firing log (5 batches, 4 columns)
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)

# Add open_spots (20 minus pieces) and print column names
kiln$open_spots <- ____
____(kiln)
```

::check {"regex":"^(?=[\\s\\S]*?open_spots)(?=[\\s\\S]*?names)(?![\\s\\S]*?#>)(?![\\s\\S]*?(?:^|\\n)[ \\t]*> )(?![\\s\\S]*?(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:kiln[ \\t]*\\$[ \\t]*open_spots|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:\"open_spots\")|(?:'open_spots'))[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:kiln[ \\t]*\\$[ \\t]*open_spots|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:\"open_spots\")|(?:'open_spots'))[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:kiln[ \\t]*\\$[ \\t]*open_spots|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:\"open_spots\")|(?:'open_spots'))[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*(?:<-|=)[ \\t]*(?:20(?:\\.0+|L)?[ \\t]*-[ \\t]*(?:(?:kiln[ \\t]*\\$[ \\t]*pieces|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D[ \\t]*\\x5D|kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D)|[(][ \\t]*(?:kiln[ \\t]*\\$[ \\t]*pieces|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D[ \\t]*\\x5D|kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D)[ \\t]*[)])|[(][ \\t]*20(?:\\.0+|L)?[ \\t]*-[ \\t]*(?:(?:kiln[ \\t]*\\$[ \\t]*pieces|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D[ \\t]*\\x5D|kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D)|[(][ \\t]*(?:kiln[ \\t]*\\$[ \\t]*pieces|kiln[ \\t]*\\x5B[ \\t]*\\x5B[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D[ \\t]*\\x5D|kiln[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:(?:(?:\"pieces\")|(?:'pieces'))|2L?)[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;(?:(?:[^#\\n]*;)?[ \\t]*|[^#\\n]*(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*)|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*kiln[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?names[ \\t]*[(][ \\t]*kiln[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job. kiln$open_spots computes 6, 2, 8, 4, and 5 from kiln$pieces, and names(kiln) confirms the new 5th column.", "no":"Compute the column from the data with 20 - kiln$pieces (do not hardcode the numbers), then call names(kiln)."}
::hint Subtract the `pieces` column (`kiln$pieces`) from `20` on the right side of `<-`.
::hint Use `names(kiln)` on the last line to print the vector of column names.
::solution
```r
# Build the kiln firing log (5 batches, 4 columns)
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)

# Add open_spots (20 minus pieces) and print column names
kiln$open_spots <- 20 - kiln$pieces
names(kiln)
```

=== step === concept

## Three Quirks of Base Data Frames

Base `data.frame` works reliably in every R session, yet three defaults catch beginners off guard as tables grow. You already met one of them (`kiln[, "temp_c"]` silently dropping to a plain vector), and printing a 500-row base data frame dumps hundreds of rows across your console without showing column types.

Watch the third quirk happen live when someone forgets `_c` and writes `kiln$temp`:

```r
# Partial $ matching silently finds temp_c with no warning
kiln <- data.frame(
  batch = c("B01", "B02", "B03", "B04", "B05"),
  pieces = c(14, 18, 12, 16, 15),
  temp_c = c(1220, 1185, 1160, 1225, 1190),
  cooled = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
kiln$temp
kiln$missing
#> [1] 1220 1185 1160 1225 1190
#> NULL
```

Because `temp_c` is the only column starting with `"temp"`, base R guesses you meant `temp_c` and prints `1220 1185 1160 1225 1190` with zero warning. If you later add a second column starting with `"temp"` (such as `temp_f`), `kiln$temp` becomes ambiguous: base R stops guessing which column you meant and suddenly switches to `NULL` (just like `kiln$missing` above).

=== step === concept

## How Tibbles Fix Those Three Quirks

A **tibble** (from the `tibble` package) keeps the exact same structure underneath: a list of equal-length typed columns. It adds three stricter safeguards on top so printing, partial `$` names, and single-column slices behave predictably.

Wrap an existing base data frame with `tibble::as_tibble()` to turn on all three safeguards. The read-only example below shows what changes in an R session that has the `tibble` package installed:

```r-static
# Compare tibble::as_tibble(), printing, $temp, and [, "temp_c"]
kiln_tbl <- tibble::as_tibble(kiln)
kiln_tbl
#> # A tibble: 5 x 4
#>   batch pieces temp_c cooled
#>   <chr>  <dbl>  <dbl> <lgl>
#> 1 B01       14   1220 TRUE
#> 2 B02       18   1185 TRUE
#> 3 B03       12   1160 FALSE
#> 4 B04       16   1225 TRUE
#> 5 B05       15   1190 FALSE

kiln_tbl$temp
#> NULL
#> Warning message:
#> Unknown or uninitialised column: `temp`.

kiln_tbl[, "temp_c"]
#> # A tibble: 5 x 1
#>   temp_c
#>    <dbl>
#> 1   1220
#> 2   1185
#> 3   1160
#> 4   1225
#> 5   1190
```

Under each column header, tibble prints its short type label: `<chr>` for character text, `<dbl>` for double (decimal/numeric) values, and `<lgl>` for logical `TRUE`/`FALSE`.

On tables over 20 rows, tibble prints only the first 10 rows and only as many columns as fit on screen.

It also warns immediately on partial `$` names like `kiln_tbl$temp` (returning `NULL` instead of guessing), and keeps `kiln_tbl[, "temp_c"]` as a 1-column tibble automatically.

=== step === concept

## Data Frame vs. Tibble at a Glance

Compare the same three everyday operations side by side: printing large tables, partial `$` matching, and single-column `[` slicing.

<img src="www/lesson-diagrams/Data-Frames-and-Tibbles/dataframe-vs-tibble.svg" alt="Side-by-side comparison of base data.frame and tibble across printing, partial dollar-sign matching, and single-column bracket subsetting" class="lesson-diagram">

To build a brand-new tibble directly instead of converting `kiln`, pass named column vectors to `tibble::tibble(batch = ..., pieces = ..., temp_c = ..., cooled = ...)` just like `data.frame()`.

=== step === quiz

## Fill In: Three Tibble Safeguards

Complete the sentence comparing a tibble to a base R data frame.

::fill-blank {"gate":true, "prompt":"Unlike a base data frame, a large tibble (over 20 rows) prints the first ___ rows with column type labels, rejects partial ___ matching with a warning, and keeps single-column ___ selection as a tibble.", "blanks":["10","$","["], "bank":["10","$","[","50","names","drop"], "ok":"All three right. On tables over 20 rows, tibble prints only the first 10; strict $ names and consistent [ subsetting prevent the other two base data frame surprises.", "no":"Check the three tibble fixes from the previous slides: row count shown for tables over 20 rows, the unquoted column operator that allows partial names, and the bracket operator that takes [row, col]."}
::hint Large tibbles show only the first ten rows by default, not fifty.
::hint The second blank is the operator used in `kiln_tbl$temp`, and the third is the bracket used in `kiln_tbl[, "temp_c"]`.

=== step === quiz

## Reorder: Build, Check, and Slice Safely

Put these four workflow steps in the right order when creating and inspecting a new kiln firing table from raw vectors.

::reorder {"gate":true, "prompt":"Arrange these steps from first to last:", "ok":"Solid workflow: align the vectors, build the data frame, verify its shape and names, then slice safely or wrap it as a tibble.", "no":"Start with raw vectors before constructing the table, inspect its shape before pulling columns, and end with safe single-column slicing."}
- Prepare equal-length typed vectors for batch, pieces, temp_c, and cooled
- Combine the vectors into a table with `data.frame()`
- Verify the shape and headers using `nrow()`, `ncol()`, and `names()`
- Slice one column with `drop = FALSE` or convert with `tibble::as_tibble()`
::hint You need the column vectors in hand before calling `data.frame()`.
::hint Check `nrow()`, `ncol()`, and `names()` right after building the table, before slicing columns.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [R Base Manual: data.frame](https://stat.ethz.ch/R-manual/R-devel/library/base/html/data.frame.html) - official documentation for constructing data frames, row checks, and defaults.
- [R Base Manual: Extract.data.frame](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Extract.data.frame.html) - full rules for `$`, `[[`, `[`, `drop = FALSE`, and partial name matching.
- [tibble Reference: tibble()](https://tibble.tidyverse.org/reference/tibble.html) - creating tibbles from column vectors with strict types and names.
- [tibble Reference: as_tibble()](https://tibble.tidyverse.org/reference/as_tibble.html) - converting existing base data frames and lists into tibbles.
- [Advanced R, Chapter 3: Vectors](https://adv-r.hadley.nz/vectors-chap.html) - how data frames and tibbles are built on top of lists of equal-length vectors.

=== step === complete

## Firing Log Locked In

You built a rectangular firing log with `data.frame()`, confirmed its shape with `nrow()`, `ncol()`, and `names()`, pulled vectors and tables with `$`, `[[...]]`, and `[row, col]`, preserved single-column tables with `drop = FALSE`, and added computed columns right onto the table.

You also saw why a data frame is a list of equal-length typed vectors underneath, and how `tibble::tibble()` and `tibble::as_tibble()` fix three everyday base R quirks: compact type-labeled printing, no silent partial `$` matching, and consistent `[` slicing that stays a tibble.

Next up, you will inspect the types, classes, and hidden labels inside any R object using R's full structure-inspection toolkit.
