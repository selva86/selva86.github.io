---
title: "R Foundations Lesson 4: Matrices and Arrays"
description: "Build, label, slice, summarize, and stack pure-numeric grids in base R using matrices and 3D arrays without scrambling fill order or coercing numbers to text."
catalog_blurb: "Build, slice, summarize, and stack numeric grids cleanly in base R."
keywords: "r matrices, r arrays, matrix function, byrow, rownames, colnames, drop false, rowsums, colmeans, apply margin, 3d array"
post_type: "LESSON"
curriculum_id: "1.2.4"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-structures"
course_title: "R Foundations: Data Structures"
course_lesson: "4"
course_total: "5"
course_landing: "R-Foundations-Structures-Course.html"
course_prev: "Inspecting-Data-Structure.html"
course_next: "Type-Conversion-in-Practice.html"
target_minutes: "12"
---

=== step === cover
## Matrices and Arrays

<img src="www/lesson-scenes/Matrices-and-Arrays.svg" alt="Flat textbook illustration of a three-by-four rooftop solar panel grid, a small sun, and a field clipboard" class="lesson-scene-img">

You coordinate rooftop solar panels for a neighborhood energy co-op, tracking three buildings (the Library, the Clinic, and the Market) across the four quarters of 2024 (`Q1` through `Q4`). Output is recorded in megawatt-hours (MWh), where 1 MWh equals 1,000 kilowatt-hours, and the annual budget depends on knowing which roof generates the most power and when.

You typed the 12 readings into R in order, starting with all four quarters for the Library, then the Clinic, then the Market, and folded them into a 3-by-4 grid. On paper, the Library sat at 48 MWh, the Clinic clearly led at 60 MWh, and the Market lagged at 36 MWh, yet R reported all three roofs tied at exactly 48 MWh.

Why did R scramble three roofs into a dead tie, and how do you build, slice, summarize, and stack numeric grids in R without silently mixing up your numbers?

=== step === concept
## A matrix is one vector folded into two dimensions

Here are the 12 quarterly solar readings (MWh) typed roof by roof: Library (`8, 14, 16, 10`), Clinic (`10, 18, 20, 12`), and Market (`6, 10, 12, 8`). Watch what happens when you pass them straight to `matrix()` with 3 rows (`nrow = 3`) and 4 columns (`ncol = 4`):

```r
# Fold 12 quarterly solar readings (MWh) into a 3 x 4 matrix
# Library: 8, 14, 16, 10 | Clinic: 10, 18, 20, 12 | Market: 6, 10, 12, 8
readings <- c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8)
wrong <- matrix(readings, nrow = 3, ncol = 4)
wrong
#>      [,1] [,2] [,3] [,4]
#> [1,]    8   10   20   10
#> [2,]   14   10   12   12
#> [3,]   16   18    6    8
rowSums(wrong)
#> [1] 48 48 48
```

`rowSums(wrong)` adds up each row. R stacked Library's `8`, `14`, and `16` down column `[,1]` instead of across row `[1,]`, so row `[1,]` ends up mixing Library `8` (Q1) and `10` (Q4), Clinic `20` (Q3), and Market `10` (Q2). By sheer coincidence, every scrambled row sums to `48`, hiding the mistake behind a convincing tie.

In R, a **matrix** is not built from separate columns like a data frame. It is a single atomic vector folded into rows and columns.

=== step === concept
## Column-by-column vs row-by-row fill

By default, R fills a matrix in **column-major order** (`byrow = FALSE`): it pours values down column 1 from top to bottom, then moves to column 2, and so on. Because your readings were typed one roof (one row) at a time, you need `byrow = TRUE` so R fills left to right across each row before stepping down.

<img src="www/lesson-diagrams/Matrices-and-Arrays/fill-order.svg" alt="Comparison of the 12 solar readings filled column by column with false row sums of 48 versus filled row by row with byrow equals TRUE giving true totals 48, 60, and 36" class="lesson-diagram">

Add `byrow = TRUE` to rebuild the grid accurately:

```r
# Fill the 3 x 4 matrix one roof (row) at a time
readings <- c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8)
solar <- matrix(readings, nrow = 3, ncol = 4, byrow = TRUE)
solar
#>      [,1] [,2] [,3] [,4]
#> [1,]    8   14   16   10
#> [2,]   10   18   20   12
#> [3,]    6   10   12    8
```

Now row `[1,]` holds all four Library readings (`8, 14, 16, 10`), row `[2,]` holds the Clinic (`10, 18, 20, 12`), and row `[3,]` holds the Market (`6, 10, 12, 8`). Each value sits in the quarter where it belongs.

=== step === quiz
## Predict the default fill

Without running R, predict what `mini[2, 1]` (row 2, column 1) returns.

::predict {"correct":2, "gate":true, "code":"mini <- matrix(c(2, 4, 6, 8, 10, 12), nrow = 2, ncol = 3)\nmini[2, 1]", "ok":"Right. With no byrow argument, R fills down column 1 first, putting 2 in [1, 1] and 4 in [2, 1].", "no":"Remember the default is byrow = FALSE, so R fills down column 1 before starting column 2."}
- 6
- 4
- 8
::hint Trace the first two numbers down column 1 from top to bottom.

=== step === concept
## Labeling rows and columns

Bare numbers like `[2,]` and `[,3]` force you to memorize which roof is row 2 and which quarter is column 3. Give both dimensions readable labels with `rownames()` and `colnames()`:

```r
# Label the rows and columns, then check shape and storage type
readings <- c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8)
solar <- matrix(readings, nrow = 3, ncol = 4, byrow = TRUE)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")
solar
#>         Q1 Q2 Q3 Q4
#> Library  8 14 16 10
#> Clinic  10 18 20 12
#> Market   6 10 12  8
dim(solar)
#> [1] 3 4
typeof(solar)
#> [1] "double"
```

`dim(solar)` confirms 3 rows and 4 columns, and `typeof(solar)` shows every cell is stored as a numeric `"double"`. You can also keep calling `nrow(solar)` and `ncol(solar)` just like on a data frame.

=== step === concept
## Matrix vs data frame: the one-type rule

A `data.frame` treats each column as its own vector, so a text column, a numeric column, and a logical column can sit side by side. Watch what happens if you slip one text note like `"offline"` into row 1, column 1 (`Library`, `Q1`, which was `8`) of `solar` using `[1, 1]`:

```r
# Write one text note into a numeric matrix and see coercion hit every cell
solar <- matrix(
  c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8),
  nrow = 3, ncol = 4, byrow = TRUE
)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")
bad_solar <- solar
bad_solar[1, 1] <- "offline"
bad_solar
#>         Q1        Q2   Q3   Q4  
#> Library "offline" "14" "16" "10"
#> Clinic  "10"      "18" "20" "12"
#> Market  "6"       "10" "12" "8" 
typeof(bad_solar)
#> [1] "character"
```

Every number in the grid picked up quotation marks and `typeof(bad_solar)` jumped from `"double"` to `"character"`. Because a matrix is one atomic vector underneath, **every single cell must share one type**; running `sum(bad_solar)` stops with `invalid 'type' (character) of argument` because you cannot add text.

Keep status notes in a separate data frame, and reserve matrices for pure-numeric grids (sensor readings, counts, pixel values, or distance tables) where uniform rows and columns let R do fast grid-wide math cleanly.

=== step === widget
## Watch one text entry coerce all readings

Because a matrix uses one atomic vector underneath, it obeys the same coercion rule as a plain vector. First click `+ TRUE` to see what happens when a logical value joins the first three Library readings, then click `+ "hi" (text)` to see what a single piece of text does to their types.

::widget vector-coercion {"start":[{"lit":"8","type":"double"},{"lit":"14","type":"double"},{"lit":"16","type":"double"}]}

Notice that pressing `+ TRUE` turns `TRUE` into `1` so everything stays `"double"`, whereas adding `"hi"` turns every reading into quoted text (`"character"`). Press Reset anytime to restore the numeric readings, or run the generated R code right inside the panel.

=== step === quiz
## Check the one-type rule

Suppose you replace cell `[3, 4]` (Market, Q4) of the numeric `solar` matrix with `"pending"`. Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. One text value coerces the entire underlying atomic vector to character, so sum() fails until you keep text in a data frame instead.", "no":"Remember a matrix is one atomic vector underneath, so a single text value changes the type of every cell, not just column 4."}
- Every number in the matrix becomes quoted character text
- Only column Q4 turns into character text while Q1 to Q3 stay numeric
- Calling sum() on the matrix now throws a type error
- R leaves the other cells numeric and turns "pending" into NA (a missing-value marker)
::hint Ask yourself whether a matrix stores separate column vectors or one shared vector.

=== step === concept
## Slicing cells, rows, and columns

Now that your matrix is pure numeric and labeled, here is how to pull out specific readings, rows, or columns. You index a matrix with a `[row, col]` bracket pattern (row first, column second), either by position or by label. Leaving a slot blank keeps every entry along that dimension:

```r
# Slice one cell, one row, and one column from the labeled solar matrix
solar <- matrix(
  c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8),
  nrow = 3, ncol = 4, byrow = TRUE
)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")

solar["Clinic", "Q3"]
#> [1] 20
solar[2, ]
#> Q1 Q2 Q3 Q4 
#> 10 18 20 12 
solar[, "Q3"]
#> Library  Clinic  Market 
#>      16      20      12 
dim(solar[2, ])
#> NULL
```

`solar["Clinic", "Q3"]` pulls the single value `20`, `solar[2, ]` grabs all four quarters for row 2 (`Clinic`), and `solar[, "Q3"]` pulls every roof's `Q3` reading. Notice `dim(solar[2, ])` prints `NULL`: by default, slicing a single row or column drops the 2D shape and hands back a flat named vector.

=== step === concept
## Keeping 2D shape with drop = FALSE

When you want a single-row or single-column slice to stay a true 2D matrix, add `drop = FALSE` inside the brackets:

```r
# Keep a single-row slice as a 1-by-4 matrix with drop = FALSE
solar <- matrix(
  c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8),
  nrow = 3, ncol = 4, byrow = TRUE
)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")

solar[2, , drop = FALSE]
#>        Q1 Q2 Q3 Q4
#> Clinic 10 18 20 12
dim(solar[2, , drop = FALSE])
#> [1] 1 4
```

In `solar[2, , drop = FALSE]`, the empty space between the two commas keeps every column, and `drop = FALSE` sits after the second comma as an extra option. That preserves the `1 x 4` matrix shape so row labels and 2D-only functions (like `rowSums()`, which you used earlier) keep working instead of failing on a flat vector.

=== step === quiz
## Predict the kept shape

Using our 3-row by 4-column `solar` matrix, what does `dim(solar[, "Q3", drop = FALSE])` return?

::predict {"correct":1, "gate":true, "code":"dim(solar[, \"Q3\", drop = FALSE])", "ok":"Spot on. You kept all 3 rows and 1 selected column, and drop = FALSE preserved the 2D matrix shape of 3 rows by 1 column.", "no":"Count how many rows stay (blank means all 3) and how many columns stay (just Q3, which is 1)."}
- 3 1
- NULL
- 1 3
::hint Remember dim() always reports rows first, then columns, and drop = FALSE stops R from flattening to NULL.

=== step === tryit
## Practice: build a winter grid and keep one row 2D

The co-op also logged a tiny 2-roof by 3-month winter table (`North` and `South` across `Jan`, `Feb`, `Mar`), entered one roof at a time. Fill in the two `____` blanks so `winter` fills row by row and `south_row` slices `"South"` while keeping its 2D `1 x 3` matrix shape.

```r
# Build a 2 x 3 winter output matrix filled row by row,
# then slice the South row while keeping its 2D shape
winter_vals <- c(5, 8, 4, 6, 9, 5)
winter <- matrix(winter_vals, nrow = 2, ncol = 3, byrow = ____)
rownames(winter) <- c("North", "South")
colnames(winter) <- c("Jan", "Feb", "Mar")

south_row <- winter["South", , drop = ____]
south_row
dim(south_row)
```

::check {"regex":"^(?=[\\s\\S]*winter_vals)(?=[\\s\\S]*\\bnrow\\b)(?=[\\s\\S]*\\bbyrow\\b)(?=[\\s\\S]*\\bmatrix\\b)(?=[\\s\\S]*south_row)(?=[\\s\\S]*\\bdrop\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*winter[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*winter[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*south_row[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*south_row[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*south_row[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bwinter\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*winter[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*winter[ \\t]*(?:<-|=)[ \\t]*matrix[ \\t]*[(](?=[^)]*\\bnrow[ \\t]*=[ \\t]*2L?\\b)(?=[^)]*\\bbyrow[ \\t]*=[ \\t]*(?:TRUE|T)\\b)(?![^)]*\\bdata[ \\t]*=[^)]*\\bdata[ \\t]*=)(?![^)]*\\bnrow[ \\t]*=[^)]*\\bnrow[ \\t]*=)(?![^)]*\\bncol[ \\t]*=[^)]*\\bncol[ \\t]*=)(?![^)]*\\bbyrow[ \\t]*=[^)]*\\bbyrow[ \\t]*=)\\s*(?:data[ \\t]*=[ \\t]*)?winter_vals\\s*(?:,\\s*(?:nrow[ \\t]*=[ \\t]*2L?|ncol[ \\t]*=[ \\t]*3L?|byrow[ \\t]*=[ \\t]*(?:TRUE|T))){2,3}\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*south_row[ \\t]*(?:<-|=)[ \\t]*winter[ \\t]*\\x5B[ \\t]*(?:\"South\"|\\x27South\\x27|2L?)[ \\t]*,[ \\t]*(?:1L?[ \\t]*:[ \\t]*3L?)?[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean work! winter fills left to right across North and South, and dim(south_row) reports 1 3 instead of NULL.", "no":"Set byrow = TRUE so values fill one roof per row, and set drop = FALSE so slicing one row preserves its 2D shape."}
::hint Use the logical word that turns row-by-row filling on, and the logical word that turns dimension dropping off.
::solution
```r
# Build a 2 x 3 winter output matrix filled row by row,
# then slice the South row while keeping its 2D shape
winter_vals <- c(5, 8, 4, 6, 9, 5)
winter <- matrix(winter_vals, nrow = 2, ncol = 3, byrow = TRUE)
rownames(winter) <- c("North", "South")
colnames(winter) <- c("Jan", "Feb", "Mar")

south_row <- winter["South", , drop = FALSE]
south_row
dim(south_row)
```

=== step === concept
## Fast row and column summaries

Typing `sum(solar[1, ])`, `sum(solar[2, ])`, and `sum(solar[3, ])` works for three roofs, yet falls apart on a bigger grid. Base R gives you fast built-in helpers: `rowSums()` and `colMeans()`, along with their exact partners `rowMeans()` and `colSums()`.

```r
# Compute annual total per roof and average roof output per quarter
solar <- matrix(
  c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8),
  nrow = 3, ncol = 4, byrow = TRUE
)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")

rowSums(solar)
#> Library  Clinic  Market 
#>      48      60      36 
colMeans(solar)
#> Q1 Q2 Q3 Q4 
#>  8 14 16 10 
```

`rowSums(solar)` returns the true annual output for each roof: Library `48`, Clinic `60`, and Market `36` MWh, replacing the false tie from earlier. `colMeans(solar)` averages across the three roofs in each quarter, climbing from `8` MWh in `Q1` to `16` MWh in `Q3`.

If a meter reading is ever missing (recorded as `NA`), pass `na.rm = TRUE` (for example, `rowSums(solar, na.rm = TRUE)`) so R skips missing values instead of returning `NA` for that whole row or column.

=== step === quiz
## Pick the right grid summary

Fill each blank with the matching base R function name from the bank.

::fill-blank {"gate":true, "prompt":"To compute one annual total for each roof row, call ___(solar). To compute one average across all three roofs for each quarter column, call ___(solar).", "blanks":["rowSums","colMeans"], "bank":["rowSums","colMeans","rowMeans","colSums","rownames"], "ok":"Exactly right. rowSums() collapses each row into a total, and colMeans() collapses each column into an average.", "no":"Match the prefix (row vs col) to what you want one number for, and match Sums vs Means to total vs average."}
::hint You want one total per roof (row) and one average per quarter (column).

=== step === concept
## Any summary across rows or columns: apply()

Shortcuts exist for sums and means, but what if you need the **peak quarter** (`max`) for each roof or the **lowest roof** (`min`) in each quarter? Follow the two sweeps in the diagram and run `apply()` on `solar`:

<img src="www/lesson-diagrams/Matrices-and-Arrays/apply-margins.svg" alt="Two-panel diagram showing apply with MARGIN 1 sweeping across rows to return roof peaks 16, 20, and 12 versus MARGIN 2 sweeping down columns to return quarter minimums 6, 10, 12, and 8" class="lesson-diagram">

```r
# Find each roof's peak quarter (MARGIN = 1) and each quarter's lowest roof (MARGIN = 2)
solar <- matrix(
  c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8),
  nrow = 3, ncol = 4, byrow = TRUE
)
rownames(solar) <- c("Library", "Clinic", "Market")
colnames(solar) <- c("Q1", "Q2", "Q3", "Q4")

apply(solar, 1, max)
#> Library  Clinic  Market 
#>      16      20      12 
apply(solar, 2, min)
#> Q1 Q2 Q3 Q4 
#>  6 10 12  8 
```

The first call returns each roof's peak quarter (Library `16`, Clinic `20`, and Market `12` MWh), and the second returns each quarter's lowest roof (`6`, `10`, `12`, and `8` MWh).

The general form is `apply(X, MARGIN, FUN)`, where `X` is the grid, `FUN` is the summary function, and `MARGIN` **names the dimension you keep**: `1` keeps the 3 rows (sweeping across columns) and `2` keeps the 4 columns (sweeping down rows).

=== step === concept
## Two details to notice in apply()

Before practicing `apply()`, keep two small details in mind from the output you just ran:

- **No parentheses on the function name:** You pass `max` and `min`, not `max()` or `min()`. Handing `apply()` the function itself lets R call it separately on every row or column.
- **Numbers only, not winning labels:** `apply(solar, 1, max)` prints the three peak values (`16`, `20`, `12` MWh) without naming which quarter won, and `apply(solar, 2, min)` prints the four lows (`6`, `10`, `12`, `8` MWh) without naming which roof won. Checking the `solar` table below confirms every roof peaked in `Q3` and the Market had the lowest output in every quarter.

| Roof | Q1 | Q2 | Q3 | Q4 |
| --- | --- | --- | --- | --- |
| Library | 8 | 14 | 16 | 10 |
| Clinic | 10 | 18 | 20 | 12 |
| Market | 6 | 10 | 12 | 8 |

=== step === quiz
## Match the summary call to its result

Pair each R expression with the exact summary it returns on the 3-roof by 4-quarter `solar` matrix.

::match {"gate":true, "prompt":"Match each command to what it produces.", "pairs":[["apply(solar, 1, max)","Peak quarter for each roof (3 numbers)"],["apply(solar, 2, min)","Lowest roof in each quarter (4 numbers)"],["rowSums(solar)","Annual total for each roof (3 numbers)"],["colMeans(solar)","Average roof output in each quarter (4 numbers)"]], "ok":"Nice. MARGIN = 1 and rowSums() return one value per row (3 roofs); MARGIN = 2 and colMeans() return one value per column (4 quarters).", "no":"Check which dimension is kept: 1 and rowSums() or rowMeans() return 3 roof values, while 2 and colSums() or colMeans() return 4 quarter values."}
::hint Count how many rows (3) vs columns (4) appear in solar.

=== step === quiz
## Estimate the Clinic average

Look at the Clinic's four 2024 readings: `10`, `18`, `20`, and `12` MWh. Slide to what `apply(solar, 1, mean)["Clinic"]` returns (pulling the `"Clinic"` entry straight from the returned named vector).

::slider-guess {"gate":true, "min":8, "max":22, "step":1, "start":11, "answer":15, "tol":0.5, "label":"Clinic mean output", "unit":" MWh", "ok":"Right on 15 MWh. (10 + 18 + 20 + 12) / 4 = 60 / 4 = 15.", "no":"Add all four Clinic readings (10, 18, 20, 12) and divide by 4."}
::hint The total for the Clinic is 60 MWh across 4 quarters.

=== step === concept
## Beyond 2D: stacking matching grids in an array

When 2025 wraps up, the co-op has a second 3-by-4 grid with the exact same three roofs and four quarters. A matrix stops at two dimensions, so R offers an **array**: one atomic vector folded into any number of dimensions (a matrix is just a 2D array).

<img src="www/lesson-diagrams/Matrices-and-Arrays/array-cube.svg" alt="Two labeled 3-by-4 matrices stacked into a 3D array with dim c(3, 4, 2): Layer 1 is 2024 and Layer 2 is 2025, with Clinic Q3 2025 highlighted as 23" class="lesson-diagram">

Stacking the `2024` layer in front of the `2025` layer gives a `3 x 4 x 2` cube (3 roofs, 4 quarters, 2 years) where each cell lines up directly behind the same roof and quarter a year earlier, such as Clinic `Q3` rising from `20` to `23` MWh.

=== step === concept
## Why c() keeps byrow matrices aligned for array()

Before building that cube in code, note one surprise: unlike `matrix()`, `array()` has no `byrow` argument and always fills column by column. See what happens when you flatten a `byrow = TRUE` matrix with `c()`:

```r
# Print a 2024 matrix and see the exact column-by-column order c() reads from it
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2024
#>      [,1] [,2] [,3] [,4]
#> [1,]    8   14   16   10
#> [2,]   10   18   20   12
#> [3,]    6   10   12    8
c(solar_2024)
#>  [1]  8 10  6 14 18 10 16 20 12 10 12  8
```

Even though you filled `solar_2024` with `byrow = TRUE` so each reading landed in the right row and column, R still stores the finished matrix column by column underneath.

That is why `c(solar_2024)` reads down column 1 (`8, 10, 6`), then column 2 (`14, 18, 10`), matching `array()`'s column-by-column fill. Passing raw row-ordered readings straight into `array()` would scramble each year just like the false tie at the start.

=== step === quiz
## Predict what c() reads from a matrix

Suppose `m <- matrix(c(1, 2, 3, 4), nrow = 2, ncol = 2, byrow = TRUE)`, so row 1 is `1, 2` and row 2 is `3, 4`. What does `c(m)` print?

::predict {"correct":2, "gate":true, "code":"c(m)", "ok":"Spot on. Even though byrow = TRUE put 1, 2 on row 1 and 3, 4 on row 2, R stores m column by column, so c(m) reads down column 1 (1, 3) and then column 2 (2, 4).", "no":"Picture the 2-by-2 grid (row 1: 1, 2; row 2: 3, 4) and read down column 1 first, then column 2."}
- 1 2 3 4
- 1 3 2 4
- 1 4 2 3
::hint Column 1 holds 1 on top and 3 below it; column 2 holds 2 on top and 4 below it.

=== step === concept
## Stacking and labeling both years in array()

Now combine the 2024 and 2025 matrices with `c(solar_2024, solar_2025)` inside `array()`. Set `dim = c(3, 4, 2)` for 3 roofs, 4 quarters, and 2 years, and label all three dimensions with `dimnames = list(...)`:

```r
# Stack the 2024 and 2025 solar matrices into a labeled 3 x 4 x 2 array
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2025 <- matrix(c(9, 15, 18, 11, 11, 19, 23, 13, 7, 14, 16, 9), nrow = 3, ncol = 4, byrow = TRUE)
solar_arr <- array(
  c(solar_2024, solar_2025),
  dim = c(3, 4, 2),
  dimnames = list(c("Library", "Clinic", "Market"), c("Q1", "Q2", "Q3", "Q4"), c("2024", "2025"))
)
dim(solar_arr)
#> [1] 3 4 2
solar_arr
#> , , 2024
#> 
#>         Q1 Q2 Q3 Q4
#> Library  8 14 16 10
#> Clinic  10 18 20 12
#> Market   6 10 12  8
#> 
#> , , 2025
#> 
#>         Q1 Q2 Q3 Q4
#> Library  9 15 18 11
#> Clinic  11 19 23 13
#> Market   7 14 16  9
```

`dim(solar_arr)` prints `3 4 2` (3 roofs, 4 quarters, 2 years), and `dimnames = list(...)` supplies one name vector per dimension in that order. R prints each layer under its `, , 2024` and `, , 2025` headers, showing every roof rose in 2025 (for instance, Clinic `Q3` climbed from `20` to `23` MWh).

=== step === concept
## Indexing a 3D array with [row, col, layer]

Now that both years stay aligned inside `solar_arr`, slicing a 3D array adds a third slot matching `dim`: `[row, col, layer]`. Leave a slot blank to keep every entry along that axis:

```r
# Slice one value, one year layer, and one roof across both years
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2025 <- matrix(c(9, 15, 18, 11, 11, 19, 23, 13, 7, 14, 16, 9), nrow = 3, ncol = 4, byrow = TRUE)
solar_arr <- array(
  c(solar_2024, solar_2025),
  dim = c(3, 4, 2),
  dimnames = list(c("Library", "Clinic", "Market"), c("Q1", "Q2", "Q3", "Q4"), c("2024", "2025"))
)

solar_arr["Clinic", "Q3", "2025"]
#> [1] 23
solar_arr[, , "2025"]
#>         Q1 Q2 Q3 Q4
#> Library  9 15 18 11
#> Clinic  11 19 23 13
#> Market   7 14 16  9
solar_arr["Market", , ]
#>    2024 2025
#> Q1    6    7
#> Q2   10   14
#> Q3   12   16
#> Q4    8    9
```

`solar_arr["Clinic", "Q3", "2025"]` pulls the single value `23` MWh, and `solar_arr[, , "2025"]` returns the full 3-by-4 grid for 2025. When you slice one roof with `solar_arr["Market", , ]`, R drops that roof dimension so the four quarters become rows and the two years become columns, showing Market rose in every quarter of 2025.

=== step === quiz
## Check: pick the right 3D slice

Using the labeled `solar_arr` array (Market produced `6, 10, 12, 8` MWh in Q1 to Q4 of `2024`, and `7, 14, 16, 9` MWh in Q1 to Q4 of `2025`), predict what `solar_arr["Market", "Q3", "2024"]` returns.

::predict {"correct":3, "gate":true, "code":"solar_arr[\"Market\", \"Q3\", \"2024\"]", "ok":"Right. Row Market, column Q3, and layer 2024 meet at 12 MWh.", "no":"Match the three slots in order: row Market, column Q3, then layer 2024 (not 2025 or Q2)."}
- 16
- 10
- 12
::hint In the Market slice (quarters as rows, years as columns), find the Q3 row under the 2024 column.

=== step === concept
## Summarizing across layers with apply()

The same `apply()` pattern works on a 3D array: pass the dimension number you want to keep in `MARGIN`. Here, `MARGIN = 3` keeps the third dimension (years) and totals every roof-by-quarter cell inside each year layer:

```r
# Total every roof-by-quarter cell inside each year layer (MARGIN = 3)
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2025 <- matrix(c(9, 15, 18, 11, 11, 19, 23, 13, 7, 14, 16, 9), nrow = 3, ncol = 4, byrow = TRUE)
solar_arr <- array(
  c(solar_2024, solar_2025),
  dim = c(3, 4, 2),
  dimnames = list(c("Library", "Clinic", "Market"), c("Q1", "Q2", "Q3", "Q4"), c("2024", "2025"))
)

apply(solar_arr, 3, sum)
#> 2024 2025 
#>  144  165 
```

The whole co-op rose from `144` MWh in 2024 to `165` MWh in 2025, a gain of `21` MWh across the three roofs.

=== step === quiz
## Order the 3D array workflow

Drag these four actions into the order that turns two row-by-row yearly tables into a labeled 3D array and sums each year.

::reorder {"gate":true, "prompt":"Put the workflow in order from raw readings to yearly totals.", "ok":"Right. Building each year matrix with byrow = TRUE puts every reading in its right row and column, while R still stores the finished grid column by column underneath. Flattening with c(solar_2024, solar_2025) therefore matches the order array() expects before labeling and summing.", "no":"Build each year matrix with byrow = TRUE first so c() does not scramble values when array() stacks them."}
- Build solar_2024 and solar_2025 with matrix(..., byrow = TRUE)
- Flatten both matrices in column order with c(solar_2024, solar_2025)
- Stack and label them with array(..., dim = c(3, 4, 2), dimnames = list(...))
- Summarize each year with apply(solar_arr, 3, sum)
::hint Start with the two individual year grids and end with the summary across dimension 3.

=== step === concept
## Choosing a matrix, an array, or a data frame

Now that you have worked with all three shapes, picking the right one comes down to two questions: how many dimensions do you need, and do all values share one type?

| Structure | Dimensions | Types allowed | Best for | Builder |
| --- | --- | --- | --- | --- |
| Matrix | 2 (rows, cols) | One type only | Pure-numeric grids and row/col math | `matrix()` |
| Array | 1 or more (commonly 3+) | One type only | Stacked identical grids (e.g., across years) | `array()` |
| Data frame | 2 (rows, cols) | One type per column | Mixed records (text labels, numbers, flags) | `data.frame()` |

When every value is numeric and every row shares the same columns, a matrix or array stores every value in one uniform vector and makes `rowSums()`, `colMeans()`, and `apply()` effortless. As soon as you need text IDs, dates, or TRUE/FALSE columns alongside numbers, reach for a `data.frame`.

=== step === quiz
## Choose the right container

The co-op now wants one table holding each roof's street address (text), its 2025 annual MWh (numeric), and whether its inverter passed inspection (TRUE/FALSE). Which R structure fits best?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A data frame lets each column keep its own type, whereas a matrix or 3D array would coerce the numbers and logical flags into quoted text.", "no":"Check whether all columns share one atomic type. Mixing text, numbers, and logicals triggers coercion in a matrix or array."}
- A 3 x 3 matrix
- A data frame
- A 3D array
::hint Remember which structure allows different types in different columns.

=== step === tryit
## Practice: pull 2025 and find each roof's peak quarter

Using the labeled `solar_arr` built in the starter block, extract the `"2025"` layer into `y2025`, then use `apply()` on `y2025` with the margin that keeps rows to save each roof's peak 2025 quarter in `peaks_2025`.

```r
# Extract the 2025 layer and find each roof's peak quarter
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2025 <- matrix(c(9, 15, 18, 11, 11, 19, 23, 13, 7, 14, 16, 9), nrow = 3, ncol = 4, byrow = TRUE)
solar_arr <- array(
  c(solar_2024, solar_2025),
  dim = c(3, 4, 2),
  dimnames = list(c("Library", "Clinic", "Market"), c("Q1", "Q2", "Q3", "Q4"), c("2024", "2025"))
)

y2025 <- solar_arr[, , ____]
peaks_2025 <- apply(y2025, ____, max)
peaks_2025
```

::check {"regex":"^(?=[\\s\\S]*solar_arr)(?=[\\s\\S]*y2025)(?=[\\s\\S]*peaks_2025)(?=[\\s\\S]*\\bapply\\b)(?=[\\s\\S]*\\bmax\\b)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y2025[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*y2025[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*peaks_2025[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*peaks_2025[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*peaks_2025[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\by2025\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*y2025[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y2025[ \\t]*(?:<-|=)[ \\t]*solar_arr[ \\t]*\\x5B[ \\t]*,[ \\t]*,[ \\t]*(?:\"2025\"|\\x272025\\x27|2L?)[ \\t]*\\x5D[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*peaks_2025[ \\t]*(?:<-|=)[ \\t]*apply[ \\t]*[(]\\s*(?:X[ \\t]*=[ \\t]*)?y2025\\s*,\\s*(?:MARGIN[ \\t]*=[ \\t]*)?1L?\\s*,\\s*(?:FUN[ \\t]*=[ \\t]*)?(?:\"max\"|\\x27max\\x27|max)(?:\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nailed it. You sliced the 2025 layer and got each roof's peak quarter: Library 18, Clinic 23, and Market 16 MWh.", "no":"Put \"2025\" (or layer index 2) in the third bracket slot, and use MARGIN = 1 in apply() to keep rows."}
::hint Layer 2 is named "2025", and MARGIN = 1 keeps one result per row (roof).
::solution
```r
# Extract the 2025 layer and find each roof's peak quarter
solar_2024 <- matrix(c(8, 14, 16, 10, 10, 18, 20, 12, 6, 10, 12, 8), nrow = 3, ncol = 4, byrow = TRUE)
solar_2025 <- matrix(c(9, 15, 18, 11, 11, 19, 23, 13, 7, 14, 16, 9), nrow = 3, ncol = 4, byrow = TRUE)
solar_arr <- array(
  c(solar_2024, solar_2025),
  dim = c(3, 4, 2),
  dimnames = list(c("Library", "Clinic", "Market"), c("Q1", "Q2", "Q3", "Q4"), c("2024", "2025"))
)

y2025 <- solar_arr[, , "2025"]
peaks_2025 <- apply(y2025, 1, max)
peaks_2025
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R base manual: matrix()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/matrix.html)
- [R base manual: rowSums(), colMeans(), and partners](https://stat.ethz.ch/R-manual/R-devel/library/base/html/colSums.html)
- [R base manual: apply()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/apply.html)
- [R base manual: array()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/array.html)
- [Advanced R: Vectors, matrices, and arrays](https://adv-r.hadley.nz/vectors-chap.html)

=== step === complete
## You can now work cleanly with matrices and arrays

You caught the silent column-major bug that turned three unequal solar roofs into a fake 48 MWh tie, rebuilt the grid with `byrow = TRUE`, labeled rows and columns, and kept single-row slices 2D with `drop = FALSE`.

You also saw how a single text string coerces every cell in a matrix, summarized rows and columns with `rowSums()`, `colMeans()`, and `apply()`, and stacked two years into a 3D `array()` you can slice by `[row, col, layer]`. Next, you will practice converting between types on purpose when messy real-world inputs arrive.
