---
title: "R Foundations Lesson 3: Inspecting Data Structure"
description: "Learn how to inspect any unfamiliar R vector, list, or data frame using str(), class(), typeof(), dim(), length(), names(), attributes(), head(), and summary()."
keywords: "R inspecting data structure, str function R, class vs typeof R, attributes data frame, dim length data frame, head summary R"
catalog_blurb: "Read any unfamiliar R object with six base inspection tools."
post_type: "LESSON"
curriculum_id: "1.2.3"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-structures"
course_title: "R Foundations: Data Structures"
course_lesson: "3"
course_total: "5"
course_landing: "R-Foundations-Structures-Course.html"
course_prev: "Data-Frames-and-Tibbles.html"
course_next: "Matrices-and-Arrays.html"
target_minutes: "11"
---

=== step === cover
## Inspecting Data Structure
<img src="www/lesson-scenes/Inspecting-Data-Structure.svg" alt="Flat vector illustration of a water-quality lab clipboard with a table grid, a glass sample bottle, and a magnifying glass" class="lesson-scene-img">

You run weekly sampling at a municipal water-quality lab. A mix-up in a single reading could send a repair crew to the wrong river site or trigger an unnecessary water alert.

Before heading out on holiday, your colleague Samira leaves behind an R object named `lab_log` holding five river checks: site name, pH reading, water temperature, and whether a follow-up check was flagged. She left no spreadsheet and no note explaining how she built it.

You expect a plain five-row table where asking R for its length gives `5` and checking its type calls it a data frame. Instead, asking for its length returns `4`, and asking how R stores it underneath returns `"list"`.

Which base R tools reveal everything about an unfamiliar object without guessing, and why can two of those tools seem to disagree?

=== step === concept
## Start with the compact X-ray

When an unfamiliar object arrives, printing the whole thing risks flooding your console. What you want first is one tight map showing its type, size, column names, and a handful of real values.

In R, that X-ray is `str()` (short for *structure*). Here is Samira's five-row `lab_log` table, where `ph` measures acidity (7 is neutral) and `NA` marks a missing sensor reading:

```r
# Build lab_log and run its compact structural X-ray
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)
str(lab_log)
#> 'data.frame':	5 obs. of  4 variables:
#>  $ site   : chr  "North Weir" "Mill Creek" "Oak Bridge" "Harbor Slip" ...
#>  $ ph     : num  7.2 6.8 7.5 NA 7.1
#>  $ temp_c : num  14.5 13.8 15.2 16 14.1
#>  $ flagged: logi  FALSE FALSE TRUE TRUE FALSE
```

The first line reports that `lab_log` is a `'data.frame'` with `5 obs.` (rows) and `4 variables` (columns). Each `$` line names one column, tags its type (`chr` for text, `num` for decimal numbers, `logi` for `TRUE`/`FALSE`), and previews the first values.

Notice the `NA` in `ph`, and the `...` where wide text values stop after the first few entries to keep output compact.

=== step === concept
## Same X-ray on a vector and a list

Unfamiliar objects are not always tables. Samira also left a plain numeric vector (`ph_check`) and a named list (`site_note`) bundling three different pieces of information about one river site.

`str()` adapts to whatever shape you hand it:

```r
# Run str() on a plain atomic vector and a named list
ph_check <- c(7.2, 6.8, 7.5)
site_note <- list(
  site = "North Weir",
  readings = c(7.2, 7.1, 7.3),
  flagged = FALSE
)

str(ph_check)
#>  num [1:3] 7.2 6.8 7.5
str(site_note)
#> List of 3
#>  $ site    : chr "North Weir"
#>  $ readings: num [1:3] 7.2 7.1 7.3
#>  $ flagged : logi FALSE
```

For `ph_check`, `num [1:3]` tells you it is a numeric vector with three entries (positions 1 through 3). For `site_note`, `List of 3` gives the slot count, then lists each `$` slot with its own type and preview, even though the three slots hold completely different types and lengths.

=== step === quiz
## Predict the str() header

Read the code below and predict the first line that `str()` prints to the console.

::predict {"correct":1, "gate":true, "code":"str(data.frame(id = c(1, 2, 3), ok = c(TRUE, FALSE, TRUE)))", "ok":"Spot on. The frame has 3 rows (observations) and 2 columns (variables): id and ok.", "no":"Count the entries inside each column vector for obs., and count how many named columns were passed for variables."}
- `'data.frame': 3 obs. of 2 variables:`
- `'data.frame': 2 obs. of 3 variables:`
- `List of 3`
::hint In `str()` output for a data frame, rows (observations) come before columns (variables).
::hint Both `id` and `ok` have length 3, and there are 2 named columns.

=== step === concept
## How R treats it vs how R stores it

Once `str()` gives you the overview, you often want to ask R directly what kind of object you are holding. Two functions sound like they mean the same thing: `class()` asks how R *treats* the object (its outward behavior label), while `typeof()` asks how R *stores* it underneath in memory.

<img src="www/lesson-diagrams/Inspecting-Data-Structure/class-vs-typeof.svg" alt="Diagram comparing class() as the outer behavior label and typeof() as the inner storage type across a numeric vector, a list, and a data frame" class="lesson-diagram">

Run both functions on Samira's plain list (`site_note`) and table (`lab_log`):

```r
# Compare outward class() with underlying storage typeof() on a list and a data frame
site_note <- list(site = "North Weir", readings = c(7.2, 7.1, 7.3), flagged = FALSE)
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

class(site_note)
#> [1] "list"
typeof(site_note)
#> [1] "list"
class(lab_log)
#> [1] "data.frame"
typeof(lab_log)
#> [1] "list"
```

For `site_note`, both report `"list"`. For `lab_log`, they disagree on purpose: R stores a data frame as a `"list"` underneath, yet treats it as a `"data.frame"` on the outside.

=== step === concept
## Why decimal vectors show "double" and "numeric"

The same outward-versus-storage split shows up on plain decimal vectors like `ph_check`:

```r
# Compare class() and typeof() on a plain decimal vector
ph_check <- c(7.2, 6.8, 7.5)

class(ph_check)
#> [1] "numeric"
typeof(ph_check)
#> [1] "double"
```

Here `"double"` is R's storage name for decimal numbers in memory, while `"numeric"` is its everyday outward class label.

=== step === quiz
## Match behavior and storage

Recall our handover objects: `ph_check` is `c(7.2, 6.8, 7.5)` and `lab_log` is the four-column river data frame. Match each inspection call to the exact string it returns.

::match {"gate":true, "prompt":"Match each call to its printed result:", "pairs":[["typeof(lab_log)","\"list\""],["class(lab_log)","\"data.frame\""],["typeof(ph_check)","\"double\""],["class(ph_check)","\"numeric\""]], "ok":"Clean match. You kept R storage types (typeof) distinct from outward behavior labels (class).", "no":"Remember: typeof() looks inside memory (double for decimals, list inside a data frame), while class() reads the outward label."}
::hint A data frame is stored underneath as a list, even though R displays it as a table.
::hint Decimal vectors carry the storage name "double" and the outward class "numeric".

=== step === tryit
## Check storage vs behavior yourself

Now ask R both questions directly on `lab_log` before seeing what metadata makes it act like a table.

`lab_log` is built in the editor below. Fill in the two `____` blanks so `stored_as` saves R's underlying storage type for `lab_log` and `treated_as` saves R's outward class label for `lab_log`.

```r
# Save underlying storage type and outward class label for lab_log
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

stored_as <- ____
treated_as <- ____
stored_as
treated_as
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*stored_as[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*stored_as[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*treated_as[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*treated_as[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*stored_as[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?typeof[ \\t]*[(][ \\t]*lab_log[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?typeof[ \\t]*[(][ \\t]*lab_log[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*treated_as[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?class[ \\t]*[(][ \\t]*lab_log[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?class[ \\t]*[(][ \\t]*lab_log[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. stored_as is \"list\" (storage underneath) and treated_as is \"data.frame\" (behavior on the outside).", "no":"Use typeof(lab_log) for stored_as and class(lab_log) for treated_as, assigning each one once."}
::hint Call the storage-inspection function on `lab_log` for `stored_as`, rather than typing `"list"` by hand.
::hint Use `typeof(lab_log)` on the first blank and `class(lab_log)` on the second blank.
::solution
```r
# Save underlying storage type and outward class label for lab_log
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

stored_as <- typeof(lab_log)
treated_as <- class(lab_log)
stored_as
treated_as
```

=== step === concept
## What turns a list into a data frame

Why does R treat the `"list"` inside `lab_log` like a tidy grid of rows and columns instead of a loose pile of items? The secret is **attributes**: small named metadata tags stuck onto an R object that tell R how to label and handle it.

<img src="www/lesson-diagrams/Inspecting-Data-Structure/dataframe-attributes.svg" alt="Anatomy of a data frame: a list of four equal-length column vectors paired with three metadata attributes: names, row.names, and class" class="lesson-diagram">

You can read every tag attached to an object with `attributes()`:

```r
# Inspect metadata attributes on lab_log and on a plain vector
ph_check <- c(7.2, 6.8, 7.5)
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

attributes(lab_log)
#> $names
#> [1] "site"    "ph"      "temp_c"  "flagged"
#> 
#> $class
#> [1] "data.frame"
#> 
#> $row.names
#> [1] 1 2 3 4 5
#> 
attributes(ph_check)
#> NULL
```

`lab_log` carries three tags: `$names` (the four column titles), `$class` (set to `"data.frame"`), and `$row.names` (the row numbers `1` to `5`). Plain `ph_check` has no extra tags at all, so `attributes(ph_check)` returns `NULL` (R's value for "nothing there," distinct from `NA` for a missing entry inside a vector).

=== step === concept
## Why length() counts columns, not rows

Now Samira's handover puzzle clicks into place. Because a data frame is stored as a list of four equal-length columns, `length()` counts how many slots that list holds: **4 columns**, not 5 rows.

For two-dimensional tables, ask for rows and columns explicitly with `dim()`, `nrow()`, and `ncol()`:

```r
# Measure shape on the 5-by-4 lab_log table
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

dim(lab_log)
#> [1] 5 4
nrow(lab_log)
#> [1] 5
ncol(lab_log)
#> [1] 4
length(lab_log)
#> [1] 4
```

`dim(lab_log)` prints `5 4`, always rows first and columns second, matching `nrow(lab_log)` (`5`) and `ncol(lab_log)` (`4`). Meanwhile `length(lab_log)` prints `4`, matching `ncol(lab_log)` rather than the row count.

=== step === concept
## Checking size on 1D vectors and plain lists

Plain vectors and plain lists do not have a row-by-column grid, so `dim()` behaves differently on them:

```r
# Compare dim() and length() on a plain vector and a plain list
ph_check <- c(7.2, 6.8, 7.5)
site_note <- list(site = "North Weir", readings = c(7.2, 7.1, 7.3), flagged = FALSE)

dim(ph_check)
#> NULL
length(ph_check)
#> [1] 3
dim(site_note)
#> NULL
length(site_note)
#> [1] 3
```

Both `dim(ph_check)` and `dim(site_note)` return `NULL` because 1-dimensional objects have no rows or columns. On vectors and plain lists, `length()` is the right size check, returning `3` items for each.

=== step === quiz
## Catch the length() trap

A colleague inspects a data frame called `river_checks` and says: "I ran `length(river_checks)` and got `4`, so we only collected four water samples this week."

Which response gives the right check?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because a data frame is stored as a list of columns, length() counts variables (4), while nrow() or dim() reports the actual sample count (rows).", "no":"Remember what each function measures: typeof() returns storage type, attributes() returns metadata tags, and names() returns column labels. Use a row-aware check to count samples."}
- Run `typeof(river_checks)` to count how many rows are stored inside the list.
- Run `nrow(river_checks)` or `dim(river_checks)`, because `length()` counts columns on a data frame.
- Run `attributes(river_checks)` and count the items inside the `class` tag.
- Run `names(river_checks)` and count how many characters appear in the first label.
::hint Every row is one river sample, and every column is one variable stored as a list slot.
::hint One base R helper reports rows directly, and another reports both rows and columns together.

=== step === widget
## Explore columns, shape, and str()

Toggle any of the four `lab_log` columns on and off below. Watch `dim(df)` keep all 5 rows fixed while the column count (list slots, counted by `length(df)`) shifts from 4 down to 1.

Notice **Build it in R** rewrite `df <- data.frame(...)` below the table, then click **Run** to see the updated `str(df)`.

::widget dataframe-builder {"columns":[{"name":"site","type":"character","values":["North Weir","Mill Creek","Oak Bridge","Harbor Slip","Pine Bend"]},{"name":"ph","type":"double","values":[7.2,6.8,7.5,"NA",7.1]},{"name":"temp_c","type":"double","values":[14.5,13.8,15.2,16.0,14.1]},{"name":"flagged","type":"logical","values":["FALSE","FALSE","TRUE","TRUE","FALSE"]}]}

=== step === quiz
## Estimate length() on a 12-by-3 table

Suppose another water lab hands you a data frame with **12 river checks (rows)** and **3 measured columns** (`site`, `ph`, `flagged`). Set the slider to the exact number `length()` returns on that data frame.

::slider-guess {"gate":true, "min":0, "max":15, "step":1, "start":8, "answer":3, "tol":0, "label":"Value returned by length() on a 12-row, 3-column data frame", "unit":"", "ok":"Right on 3. A data frame is a list of its columns, so length() counts the 3 columns, not the 12 rows.", "no":"Think about the widget above: turning columns on and off changes the number of list slots, not the number of rows."}
::hint `nrow()` would return 12, and `ncol()` would return 3.
::hint On a data frame, `length()` always equals `ncol()`.

=== step === concept
## Read exact labels with names()

Once you know an object's type and shape, confirm its exact labels before pulling a column by name. A single uppercase letter or trailing underscore breaks your lookup.

`names()` pulls the `$names` attribute straight out as a clean character vector:

```r
# Check element and column names across all three objects
ph_check <- c(7.2, 6.8, 7.5)
site_note <- list(site = "North Weir", readings = c(7.2, 7.1, 7.3), flagged = FALSE)
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

names(lab_log)
#> [1] "site"    "ph"      "temp_c"  "flagged"
names(site_note)
#> [1] "site"     "readings" "flagged" 
names(ph_check)
#> NULL
```

Both `lab_log` and `site_note` return character vectors of their labels (column names for the data frame, slot names for the list). Because `ph_check` was built without labels, `names(ph_check)` returns `NULL`.

=== step === concept
## Peek at rows with head() and tail()

Structure and labels cannot show you what actual readings look like inside a table. To eyeball a few rows without printing thousands, call `head()` for the top and `tail()` for the bottom.

```r
# Preview top and bottom rows without modifying lab_log
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

head(lab_log, 3)
#>         site  ph temp_c flagged
#> 1 North Weir 7.2   14.5   FALSE
#> 2 Mill Creek 6.8   13.8   FALSE
#> 3 Oak Bridge 7.5   15.2    TRUE
tail(lab_log, 2)
#>          site  ph temp_c flagged
#> 4 Harbor Slip  NA   16.0    TRUE
#> 5   Pine Bend 7.1   14.1   FALSE
```

Calling `head(lab_log)` or `tail(lab_log)` without a second number defaults to 6 rows, keeping large tables readable. Here `head(lab_log, 3)` prints rows 1 through 3 (`North Weir` to `Oak Bridge`), while `tail(lab_log, 2)` keeps the original row numbers `4` and `5`, showing `Harbor Slip` (with its `NA` pH) and `Pine Bend` without changing `lab_log`.

=== step === quiz
## Check how tail() numbers rows

On Samira's 5-row `lab_log`, what does `tail(lab_log, 2)` print down the left side for row numbers?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. tail() keeps the original row numbers 4 and 5 so you can trace Harbor Slip straight back to row 4 of lab_log.", "no":"Think about how tail(lab_log, 2) printed the bottom two rows: does R renumber them from 1, or keep their original positions in the 5-row table?"}
- `1` and `2`
- `4` and `5`
- `NULL`
::hint `tail()` displays the final two rows of the 5-row table and keeps their original positions instead of restarting at `1`.

=== step === concept
## Summarize numeric columns with summary()

Row previews show a slice of the table, not every reading. Run `summary()` on `lab_log` to scan all columns at once for odd ranges or a broken sensor leaving `NA` behind:

```r
# Summarize every column to spot ranges and missing values
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

summary(lab_log)
#>         site          ph            temp_c       flagged       
#>  Length   : 5   Min.   :6.800   Min.   :13.80   Mode :logical  
#>  N.unique : 5   1st Qu.:7.025   1st Qu.:14.10   FALSE:3        
#>  N.blank  : 0   Median :7.150   Median :14.50   TRUE :2        
#>  Min.nchar: 9   Mean   :7.150   Mean   :14.72                  
#>  Max.nchar:11   3rd Qu.:7.275   3rd Qu.:15.20                  
#>                 Max.   :7.500   Max.   :16.00                  
#>                 NAs    :1                                      
```

Start with the two numeric columns, `ph` and `temp_c`. `Min.` and `Max.` show the lowest and highest readings (`6.800` to `7.500` for `ph`; `13.80` to `16.00` for `temp_c`), and `Mean` is the average (`7.150` and `14.72`).

Three rows around `Mean` (`1st Qu.`, `Median`, and `3rd Qu.`) are **quartiles**: cut points splitting the sorted readings into four equal quarters (at 25%, 50%, and 75%). Under `ph`, `NAs    :1` flags the single missing sensor reading, while `temp_c` has none. Next, we unpack the two non-numeric columns, `site` and `flagged`.

=== step === concept
## Read text and logical summaries cleanly

Next, look closely at how `summary()` reports the two non-numeric columns in `lab_log`: `site` (text) and `flagged` (`TRUE`/`FALSE`). Leaving the space before the comma blank inside `lab_log[, c("site", "flagged")]` keeps all rows and selects just those two columns.

```r
# Zoom into the character and logical columns of summary(lab_log)
lab_log <- data.frame(
  site = c("North Weir", "Mill Creek", "Oak Bridge", "Harbor Slip", "Pine Bend"),
  ph = c(7.2, 6.8, 7.5, NA, 7.1),
  temp_c = c(14.5, 13.8, 15.2, 16.0, 14.1),
  flagged = c(FALSE, FALSE, TRUE, TRUE, FALSE)
)

summary(lab_log[, c("site", "flagged")])
#>         site     flagged       
#>  Length   : 5   Mode :logical  
#>  N.unique : 5   FALSE:3        
#>  N.blank  : 0   TRUE :2        
#>  Min.nchar: 9                  
#>  Max.nchar:11                  
```

- For text (`site`), `Length` counts 5 entries and `N.unique` counts 5 distinct site names. `N.blank` counts empty or space-only text (`0` here, separate from `NA`), and `Min.nchar`/`Max.nchar` report character counts from `9` to `11` including spaces.
- For logical values (`flagged`), `Mode :logical` simply labels it as a `TRUE`/`FALSE` column (not the most frequent value), followed by exact counts (`FALSE:3` and `TRUE :2`).

=== step === quiz
## Check which claims hold true

Suppose `lab_log` is the 5-row, 4-column river table (with one `NA` in `ph`) and `site_note` is the plain 3-item list. Select **every** true statement below.

::multi-select {"correct":[1,2,5], "gate":true, "ok":"All three right. You separated row previews, column labels, attributes, and plain-list dimensions cleanly.", "no":"Re-check names() (it reads column labels, not row numbers) and dim() (it returns NULL on a plain list)."}
- `summary(lab_log)` flags the missing pH reading with `NAs    :1`.
- `head(lab_log, 3)` displays the first 3 rows without modifying `lab_log`.
- `names(lab_log)` returns the 5 row labels `1` through `5`.
- `dim(site_note)` returns `3 1` for a plain 3-item list.
- `attributes(lab_log)` includes `names`, `class`, and `row.names`.
::hint `head()`, `tail()`, and `summary()` only print to the console; none of them edit your object.
::hint On a data frame, `names()` returns column titles, and on a plain list, `dim()` returns `NULL`.

=== step === quiz
## Pick the right tool for each question

Complete the sentence with the four base R inspection tools that answer each question.

::fill-blank {"gate":true, "prompt":"Use ___ for a compact X-ray, ___ for underlying storage, ___ for column names, and ___ for min-to-max ranges and missing-value counts.", "blanks":["str()","typeof()","names()","summary()"], "bank":["str()","typeof()","names()","summary()","class()","length()"], "ok":"All four tools matched cleanly. You now know which base helper answers each question on sight.", "no":"Check which tool gives the one-glance map, which looks at memory storage instead of behavior, which reads the names tag, and which reports quartiles and NAs."}
::hint The second blank asks for *storage* underneath (not the outward class label).
::hint Only one tool in the bank reports `Min.`, `Max.`, and `NAs` across every column at once.

=== step === concept
## Six checks as one inspection routine

Now that each helper is familiar on its own, put all six checks together as one calm ten-second checklist whenever an unfamiliar object lands in your R session:

| Question you ask | Base R tool(s) | What it reveals |
| --- | --- | --- |
| Quick map of everything? | `str(x)` | Type, size, names, and sample values in one glance |
| Treated as vs stored as? | `class(x)`, `typeof(x)` | Outward behavior label vs memory storage type |
| How big is it? | `dim(x)`, `nrow(x)`, `ncol(x)`, `length(x)` | Rows and columns for tables; slots for vectors and lists |
| What are its labels? | `names(x)` | Column names or list slot names (`NULL` if unnamed) |
| What metadata tags does it carry? | `attributes(x)` | Metadata such as `names`, `class`, and `row.names` |
| Do the values look sane? | `head(x, n)`, `tail(x, n)`, `summary(x)` | Top and bottom rows, ranges, counts, and `NA` totals |

Running this routine before writing analysis code keeps quiet bugs (a misread column name, a row count confused with `length()`, or a hidden `NA` from a faulty sensor) from reaching your results.

In practice, check quick size and label helpers (`dim()` and `names()`) before dumping full `attributes()`, which you only need when you want to see the raw metadata tags sitting behind `class()` and `names()`.

=== step === quiz
## Order the handover check

When Samira hands you a brand-new R object `x`, drag the five steps into the checklist order: broad overview first, outward label vs storage second, quick size and label checks before dumping raw `attributes()`, and actual values last.

::reorder {"gate":true, "prompt":"Drag these five inspection steps into the checklist order:", "ok":"Great sequence. Broad overview first, storage, exact size and names, and raw attributes next, then rows, ranges, and NAs.", "no":"Start with the one-call X-ray (str), then resolve behavior vs storage and exact size/names before checking attributes and summarizing values."}
- Run `str(x)` for a compact overview of type, shape, and sample values.
- Compare `class(x)` and `typeof(x)` to check outward label versus underlying storage.
- Check `dim(x)` (or `length(x)`) and `names(x)` for exact dimensions and spelling.
- Inspect `attributes(x)` to verify metadata tags like `names`, `class`, and `row.names`.
- Preview `head(x, 3)` and `summary(x)` to spot odd values and missing-value counts.
::hint Put the single function that summarizes shape, types, and previews all at once at the very top.
::hint Confirm exact size and column names before dumping the full `attributes()` metadata list.
::hint Checking actual values and `NA` counts comes last, once you trust the object's shape and labels.

=== step === tryit
## Inspect a new bottle handover

Another bench sends over `bottle_log` with four chlorine test bottles and one missing reading. Complete the two `____` blanks so `shape` stores its row and column counts via `dim()`, and then call `summary()` directly on `bottle_log` to inspect ranges and `NA` counts.

```r
# Inspect shape and column summaries for bottle_log
bottle_log <- data.frame(
  bottle = c("B1", "B2", "B3", "B4"),
  chlorine = c(0.4, 0.6, NA, 0.5),
  retest = c(FALSE, TRUE, TRUE, FALSE)
)

shape <- ____
shape
____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shape[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*shape[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*shape[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?dim[ \\t]*[(][ \\t]*bottle_log[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?dim[ \\t]*[(][ \\t]*bottle_log[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?summary[ \\t]*[(][ \\t]*bottle_log[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*bottle_log[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. shape is 4 3 (four bottles, three columns) and summary(bottle_log) reveals the chlorine range of 0.40 to 0.60 with 1 NA.", "no":"Assign dim(bottle_log) to shape (not length() or c(4, 3)), and call summary(bottle_log) on the second blank."}
::hint Use `dim()` on `bottle_log` to capture both rows and columns at once.
::hint On the second blank, call `summary(bottle_log)` to print ranges, logical counts, and the `NA` total.
::solution
```r
# Inspect shape and column summaries for bottle_log
bottle_log <- data.frame(
  bottle = c("B1", "B2", "B3", "B4"),
  chlorine = c(0.4, 0.6, NA, 0.5),
  retest = c(FALSE, TRUE, TRUE, FALSE)
)

shape <- dim(bottle_log)
shape
summary(bottle_log)
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R utils documentation: str()](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/str.html): Official reference for compactly displaying the structure of any R object.
- [R base documentation: typeof()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/typeof.html): How R reports internal storage types separately from outward object classes.
- [R base documentation: attributes()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/attributes.html): Reading and inspecting metadata tags such as `names`, `row.names`, and `class`.
- [R utils documentation: head() and tail()](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/head.html): Returning the first or last parts of vectors, lists, and data frames.
- [The R Language Definition: Data frame objects](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Data-frame-objects): Formal specification of a data frame as a list of equal-length components with `names`, `row.names`, and `class` attributes.

=== step === complete
## Inspection Checklist Complete

You can now X-ray any unfamiliar vector, list, or data frame in base R using `str()`, `class()`, `typeof()`, `dim()`, `nrow()`, `ncol()`, `length()`, `names()`, `attributes()`, `head()`, `tail()`, and `summary()`.

You also know why `typeof(lab_log)` says `"list"` while `class(lab_log)` says `"data.frame"`, and why `length()` counts columns rather than rows: a data frame is a list of equal-length column vectors wearing `names`, `class`, and `row.names` attribute tags. Next up in this course, you will meet rectangular, single-type grids: matrices and arrays.
