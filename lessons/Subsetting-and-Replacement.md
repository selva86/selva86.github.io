---
title: "R Foundations Lesson 1: Subsetting and Replacement"
description: "Select elements from vectors, lists, and data frames using four index types and three accessors, then safely replace matched values in place without NA traps."
catalog_blurb: "Select and safely replace values in vectors, lists, and frames."
post_type: LESSON
curriculum_id: "1.3.1"
course_id: "nr-programming"
course_title: "R Foundations: Programming"
course_lesson: "1"
course_total: "5"
course_landing: "R-Foundations-Programming-Course.html"
course_prev: ""
course_next: "Control-Flow-in-R.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Subsetting and Replacement
<img src="www/lesson-scenes/Subsetting-and-Replacement.webp" alt="A vintage emerald mechanical stopwatch with an amber warning wedge resting on a folded kraft race bib with corner safety pins" class="lesson-scene-img">

You volunteer to score a Saturday 5K trail run for five runners whose normal finish times sit between 24.5 and 31.2 minutes. When you open the timing sheet to compute the average, two entries break the math.

One runner's chip never fired (leaving a missing value), and another stopwatch stayed running until after lunch at 185.0 minutes, dragging the average to 67.2 minutes. Worse, filtering out slow times keeps pulling the missing slot right back into your results.

How do you select the exact values you need in R and fix bad entries in place without corrupting the rest?

=== step === concept
## Meet the Saturday 5K Timing Sheet

Start with one small piece of the sheet: five runners' finish times in minutes, stored in a named numeric vector.

Ola's timing chip missed the finish mat (`NA`), and Kai's stopwatch kept running long after crossing the line (`185.0` minutes). Because of Ola's missing reading, `mean(times)` cannot compute an average yet, and even ignoring `NA` would be badly pulled upward by Kai.

```r
# Store the five Saturday 5K finish times (minutes)
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times
#>  Mina   Dev   Ola   Sam   Kai 
#>  24.5  28.0    NA  31.2 185.0 
length(times)
#> [1] 5
mean(times)
#> [1] NA
mean(times, na.rm = TRUE)
#> [1] 67.175
```

Here `length(times)` counts the 5 slots, and `mean(times, na.rm = TRUE)` skips Ola's `NA` only to get skewed to `67.175` minutes by Kai. Notice that R counts positions starting at `1`, not `0`: slot 1 is Mina (`24.5`), slot 3 is Ola (`NA`), and slot 5 is Kai (`185.0`).

=== step === concept
## Picking Values by Position or Name

Square brackets `[ ]` let you pick elements straight out of a vector. Three index types cover direct lookups:

- **Positive integers** keep the slots you list (`times[c(1, 4)]`).
- **Negative integers** drop the slots you list (`times[-5]`).
- **Character names** match element labels (`times["Dev"]`).

Run the four lookups below to fetch slots by position, pair, exclusion, and name.

```r
# Select by position, exclude by negative index, or look up by name
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times[1]
#> Mina 
#> 24.5 
times[c(1, 4)]
#> Mina  Sam 
#> 24.5 31.2 
times[-5]
#> Mina  Dev  Ola  Sam 
#> 24.5 28.0   NA 31.2 
times["Dev"]
#> Dev 
#>  28 
```

The four results return Mina (`24.5`), the pair Mina and Sam (`24.5` and `31.2`), all four runners after dropping Kai, and Dev's time (`28`).

=== step === concept
## Two Index Guardrails: Zero and Mixing Signs

Because R starts counting at `1`, asking for slot `0` does not pick the first runner or trigger an error. It silently returns an empty vector of length zero (`named numeric(0)`).

```r
# Zero returns an empty typed vector, not the first runner
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times[0]
#> named numeric(0)
```

One hard rule: never mix positive and negative numbers inside the same index. R stops with an error because it cannot tell whether you want to keep or drop:

```r-static
# Mixing negative and positive indices halts R with an error
times[c(-1, 2)]
#> Error in times[c(-1, 2)] : only 0's may be mixed with negative subscripts
```

Here `subscripts` is R's term for indices (and `0` is allowed beside negatives only because it selects nothing).

=== step === quiz
## Quick Check: Dropping Positions

Use the same five-runner vector:

`times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)`

What does the expression below return?

::predict {"correct":2, "gate":true, "code":"times[c(-3, -5)]", "ok":"Negative integers exclude positions 3 (Ola) and 5 (Kai), leaving Mina, Dev, and Sam.", "no":"Remember that negative indices drop the listed positions instead of counting backward from the end."}
- Only Ola (NA) and Kai (185.0)
- Mina (24.5), Dev (28.0), and Sam (31.2)
- Sam (31.2) alone, because negative numbers count from the right
::hint Negative indices tell R which slots to remove from the vector.
::hint Slot 3 is Ola and slot 5 is Kai; keep everything else in its original order.

=== step === concept
## Selecting with a Logical Mask

Sometimes you want runners who match a rule rather than a fixed position. Run `times > 30` to ask each runner separately whether they finished over 30 minutes, then pass that result straight inside `[ ]`:

```r
# Test which runners finished over 30 minutes and pass the mask to [ ]
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times > 30
#>  Mina   Dev   Ola   Sam   Kai 
#> FALSE FALSE    NA  TRUE  TRUE 
times[times > 30]
#>  <NA>   Sam   Kai 
#>    NA  31.2 185.0 
```

A vector of `TRUE`, `FALSE`, or `NA` values with one entry per slot is called a **logical mask**. For Ola (`NA`), R cannot answer yes or no, so it writes `NA` into the mask, and passing that mask straight into `[ ]` leaves an `<NA> NA` placeholder (blanking out even Ola's name) beside Sam (`31.2`) and Kai (`185.0`).

=== step === concept
## Guarding a Mask with !is.na()

To drop Ola's `<NA>` placeholder, first check why `!= NA` fails and how `!is.na()` works instead. In R, `!` means "not" and flips `TRUE` and `FALSE`.

```r
# Compare times != NA against !is.na(times) combined with times > 30
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times != NA
#> Mina  Dev  Ola  Sam  Kai 
#>   NA   NA   NA   NA   NA 
!is.na(times)
#>  Mina   Dev   Ola   Sam   Kai 
#>  TRUE  TRUE FALSE  TRUE  TRUE 
times[!is.na(times) & times > 30]
#>   Sam   Kai 
#>  31.2 185.0 
```

Comparing any value to `NA` with `!=` returns `NA` for every single slot (`NA NA NA NA NA`) because `NA` stands for an unknown value, so R cannot confirm whether a known time differs from it. Always use `is.na()` instead.

Prefixing with `!is.na(times)` marks Ola as `FALSE`, and `&` checks every slot element by element: once one side is `FALSE`, the pair is `FALSE` even though `times > 30` is `NA`, leaving only Sam (`31.2`) and Kai (`185.0`).

=== step === concept
## Visual Recap: Four Vector Indexing Modes

Before practicing logical guards, compare all four vector indexing modes side by side below. Look closely at the bottom two rows to contrast the unguarded `<NA>` placeholder against the clean guarded result.

<img src="www/lesson-diagrams/Subsetting-and-Replacement/vector-index-modes.svg" alt="Diagram showing positive, negative, named, and guarded logical subsetting across the five-element times vector, contrasted with an unguarded NA mask" class="lesson-diagram">

=== step === quiz
## Guarding Against NA in a Mask

Given `times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)`, which expression returns only the valid finish times strictly under 30 minutes (`Mina` and `Dev`), with no `NA` placeholder?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"!is.na(times) turns missing slots into FALSE, so & keeps only known runners under 30 minutes.", "no":"Checking times != NA gives NA for every slot, is.na() selects only the missing slot, and times < 30 without a guard keeps an NA placeholder."}
- `times[times < 30]`
- `times[is.na(times) & times < 30]`
- `times[!is.na(times) & times < 30]`
- `times[times != NA & times < 30]`
::hint First ask which function detects missing values reliably (`== NA` and `!= NA` always yield `NA`).
::hint Combine "not missing" (`!is.na(times)`) with `times < 30` using single `&`.

=== step === concept
## Replacing Matched Slots in Place

Once you can select the exact slots you want, you can overwrite them directly. Here we put the subsetting expression on the *left* side of `<-` to cap Kai's runaway `185.0` at `60.0` minutes first, then fill Ola's missing `NA` with `29.0` from the paper backup sheet:

```r
# Cap the runaway stopwatch reading and fill Ola's missing chip time
times <- c(Mina = 24.5, Dev = 28.0, Ola = NA, Sam = 31.2, Kai = 185.0)
times[!is.na(times) & times > 60] <- 60.0
times[is.na(times)] <- 29.0
times
#> Mina  Dev  Ola  Sam  Kai 
#> 24.5 28.0 29.0 31.2 60.0 
mean(times)
#> [1] 34.54
```

Putting `[ ]` on the left of `<-` is called **in-place replacement**: R overwrites only the matched slots while Mina, Dev, and Sam keep their original times, and `mean(times)` computes cleanly at `34.54` minutes.

Always guard conditional replacements with `!is.na(...)` before the comparison. With a single value on the right side (`60.0`), an atomic vector happens to skip `NA` slots, yet on a data frame an unguarded `NA` in the mask halts R with an error (as you will see shortly).

=== step === tryit
## Try It: Clean a Backup Vector

A backup stopwatch sheet has one missing reading (`B`) and one forgotten timer (`D`). First cap any reading strictly above `60` to `60.0` using a guarded logical mask (`!is.na(laps)` combined with `&`). Second, replace the missing reading with `27.0` using `is.na(laps)`.

```r
# First cap times over 60 at 60.0, then fill the missing value with 27.0
laps <- c(A = 23.0, B = NA, C = 29.5, D = 140.0, E = 26.5)
laps[____] <- 60.0
laps[____] <- 27.0
laps
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*laps[ \\t]*\\x5B[ \\t]*(?:(?:(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)])[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps)|[(][ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps))[ \\t]*[)])|(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps)|[(][ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps))[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)])[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)])[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps)|[(][ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps))[ \\t]*[)])|(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps)|[(][ \\t]*(?:(?:laps[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*laps))[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)])[ \\t]*[)])))[ \\t]*[)])[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*60(?:\\.0*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*laps[ \\t]*\\x5B[ \\t]*(?:is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)]|[(][ \\t]*(?:is\\.na[ \\t]*[(][ \\t]*laps[ \\t]*[)])[ \\t]*[)])[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*27(?:\\.0*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean work. Both bad slots were repaired safely while A, C, and E kept their original times.", "no":"Guard the above-60 condition with !is.na(laps) using single &, and use is.na(laps) for the 27.0 replacement."}
::hint For the first blank, combine `!is.na(laps)` and `laps > 60` with `&`.
::hint For the second blank, test which slots are missing using `is.na(laps)`.
::solution
```r
# First cap times over 60 at 60.0, then fill the missing value with 27.0
laps <- c(A = 23.0, B = NA, C = 29.5, D = 140.0, E = 26.5)
laps[!is.na(laps) & laps > 60] <- 60.0
laps[is.na(laps)] <- 27.0
laps
#>    A    B    C    D    E 
#> 23.0 27.0 29.5 60.0 26.5 
```

=== step === concept
## Lists: One Bracket Keeps the Box

Vectors hold a single type. When a race-day packet mixes text, numbers, and flags, it lives inside a `list()`.

Think of a list named `race` as a cardboard shipping box holding labeled items, including a clean four-runner sample in `times`. **Single brackets** (`[ ]`) keep the box wrapped around whatever you pick, so `race["times"]` returns a 1-item list, not a numeric vector. **Double brackets** (`[[ ]]`) reach inside and pull the object itself out.

Below, `class()` reports an object's outward type and `str()` prints its internal shape.

```r
# Compare single brackets and double brackets on a named list
race <- list(
  course = "Pine Loop",
  distance_km = 5,
  times = c(24.5, 28.0, 31.2, 26.8),
  wet = FALSE
)
class(race["times"])
#> [1] "list"
str(race["times"])
#> List of 1
#>  $ times: num [1:4] 24.5 28 31.2 26.8
class(race[["times"]])
#> [1] "numeric"
str(race[["times"]])
#>  num [1:4] 24.5 28 31.2 26.8
mean(race[["times"]])
#> [1] 27.625
```

Single brackets return `List of 1` (class `"list"`), which is why `mean(race["times"])` would warn and return `NA`. Double brackets unwrap `num [1:4]` (class `"numeric"`), averaging cleanly to `27.625` minutes.

=== step === concept
## Choosing Between [[ ]] and $

The dollar-sign accessor `$` is a quick shorthand for `[[ ]]` when you type a slot's literal name, like `race$times`. Watch what happens when you store a slot name inside a variable `field` instead:

```r
# Compare literal $, variable key in $, and variable key in [[ ]]
race <- list(
  course = "Pine Loop",
  distance_km = 5,
  times = c(24.5, 28.0, 31.2, 26.8),
  wet = FALSE
)
field <- "times"
race$times
#> [1] 24.5 28.0 31.2 26.8
race$field
#> NULL
race[[field]]
#> [1] 24.5 28.0 31.2 26.8
```

`race$times` unwraps the four finish times, but `race$field` ignores the variable and looks for a slot literally named `"field"`, returning `NULL` (meaning "no such slot exists"). Whenever the key lives in a variable, use `race[[field]]`.

Compare all three list accessors side by side below to see which one keeps the outer box and which two unwrap the vector inside:

<img src="www/lesson-diagrams/Subsetting-and-Replacement/brackets-box-vs-item.svg" alt="Side-by-side diagram showing single brackets keeping the outer list container around times while double brackets and dollar sign unwrap the numeric vector inside" class="lesson-diagram">

=== step === concept
## Selecting by Position and Updating a List Slot

Double brackets `[[ ]]` also accept a numeric position (where `$` cannot), and both `$` and `[[ ]]` work on the left side of `<-` to update a list slot in place:

```r
# Pull the third slot by position and update the wet flag in place
race <- list(
  course = "Pine Loop",
  distance_km = 5,
  times = c(24.5, 28.0, 31.2, 26.8),
  wet = FALSE
)
race[[3]]
#> [1] 24.5 28.0 31.2 26.8
race$wet <- TRUE
race$wet
#> [1] TRUE
```

`race[[3]]` pulls out the third slot (`times`), and `race$wet <- TRUE` (or `race[["wet"]] <- TRUE`) switches `wet` to `TRUE` without disturbing the other slots.

=== step === quiz
## Match the List Accessor

Suppose `race` is our race-day packet list and `field <- "times"`. Match each expression to what it returns.

::match {"gate":true, "prompt":"Match each expression to its return value.", "pairs":[["race[\"times\"]","A 1-item list still wrapping the vector"],["race[[\"times\"]]","The numeric vector of finish times"],["race[[field]]","Looks up the slot named inside field"],["race$field","NULL (no slot literally named field)"]],"ok":"Spot on. Single brackets preserve the list wrapper, [[ ]] evaluates names in variables, and $ reads the text after it literally.", "no":"Check whether the accessor keeps the list container ([ ]), unwraps it ([[ ]] or $), and whether it evaluates a variable name."}
::hint Single brackets `[ ]` always return a list when used on a list.
::hint `$` takes the name literally and ignores any variable holding a string.

=== step === widget
## Data Frames: Equal-Length Columns

The club's full Saturday log combines text, numbers, and logical flags into a **data frame**. Every column is a vector of the same length, which means under the hood a data frame is actually a list of columns.

Toggle columns on and off below to explore `dim(df)` (it prints rows then columns, here 5 and 4): watch rows stay fixed at 5 while the column count drops, then click Run in the Build it in R block beneath the table.

::widget dataframe-builder {"columns":[{"name":"runner","type":"character","values":["Mina","Dev","Ola","Sam","Kai"]},{"name":"wave","type":"character","values":["A","A","B","B","A"]},{"name":"time_min","type":"double","values":[24.5,28.0,"NA",31.2,185.0]},{"name":"checked","type":"logical","values":["TRUE","TRUE","FALSE","TRUE","FALSE"]}]}

=== step === concept
## Two-Slot Subsetting: [rows, cols]

Call our Saturday table `log_df`. Because a data frame has two dimensions, `[ ]` takes **two slots separated by a comma**: `log_df[rows, cols]`. Leave the column slot blank to keep all columns, or leave the row slot blank to keep all rows.

```r
# Slice specific rows or specific columns from log_df using [rows, cols]
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[c(1, 3), ]
#>   runner wave time_min checked
#> 1   Mina    A     24.5    TRUE
#> 3    Ola    B       NA   FALSE
log_df[, c("runner", "time_min")]
#>   runner time_min
#> 1   Mina     24.5
#> 2    Dev     28.0
#> 3    Ola       NA
#> 4    Sam     31.2
#> 5    Kai    185.0
```

`log_df[c(1, 3), ]` keeps rows 1 and 3 (Mina and Ola) across all four columns, while `log_df[, c("runner", "time_min")]` keeps all five runners for just those two columns.

=== step === concept
## One Column: Vector or Data Frame?

Pulling out a single column from `log_df` behaves differently depending on whether you include a comma. Compare the printed outputs and `is.data.frame()` (which returns `TRUE` only when the object is still a data frame):

```r
# Compare bare vector extraction against keeping a 1-column data frame
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[, "time_min"]
#> [1]  24.5  28.0    NA  31.2 185.0
log_df["time_min"]
#>   time_min
#> 1     24.5
#> 2     28.0
#> 3       NA
#> 4     31.2
#> 5    185.0
is.data.frame(log_df[, "time_min"])
#> [1] FALSE
is.data.frame(log_df["time_min"])
#> [1] TRUE
is.data.frame(log_df[, "time_min", drop = FALSE])
#> [1] TRUE
```

Notice the difference on screen:

- **Bare numeric vector** (`FALSE`): `log_df[, "time_min"]` drops the table wrapper, matching `log_df$time_min` and `log_df[["time_min"]]` (since a data frame is a list of columns).
- **1-column data frame** (`TRUE`): omit the comma (`log_df["time_min"]`) or add `drop = FALSE` after a second comma (`log_df[, "time_min", drop = FALSE]`).

Use `drop = FALSE` whenever later code expects a table rather than a bare vector, such as selecting columns from a variable that happens to hold only one name; it prints the same 1-column table as `log_df["time_min"]`.

=== step === quiz
## Vector or Data Frame?

Select every expression that returns a **1-column data frame** (not a bare numeric vector) from `log_df`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Omitting the comma (list-style [\"time_min\"]) and passing drop = FALSE both keep the 1-column data frame structure.", "no":"Look for the two forms that preserve the table wrapper. Bare [, \"time_min\"], $, and [[ ]] all extract a numeric vector."}
- `log_df["time_min"]`
- `log_df[, "time_min"]`
- `log_df[, "time_min", drop = FALSE]`
- `log_df$time_min`
- `log_df[["time_min"]]`
::hint One safe form treats the data frame like a list with no comma inside `[ ]`.
::hint The other safe form adds `drop = FALSE` inside the two-slot brackets.

=== step === concept
## Filtering Data Frame Rows

Row filtering uses the exact same logical mask rule you learned on vectors, only with a comma after the mask: `log_df[mask, ]`. Leave off `!is.na(...)` and Ola's missing time turns into a phantom row filled with `NA`s.

```r
# Compare an unguarded row filter against a guarded row filter
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[log_df$time_min > 30, ]
#>    runner wave time_min checked
#> NA   <NA> <NA>       NA      NA
#> 4     Sam    B     31.2    TRUE
#> 5     Kai    A    185.0   FALSE
log_df[!is.na(log_df$time_min) & log_df$time_min > 30, ]
#>   runner wave time_min checked
#> 4    Sam    B     31.2    TRUE
#> 5    Kai    A    185.0   FALSE
```

Adding `!is.na(log_df$time_min) &` removes the phantom `<NA>` row, leaving only Sam (`31.2`) and Kai (`185.0`).

=== step === concept
## Repairing Data Frame Cells in Place

On data frames, guarding with `!is.na(...)` is even more important for **replacement**. Running `log_df[log_df$time_min > 60, "time_min"] <- 60.0` immediately stops with an error (`missing values are not allowed in subscripted assignments of data frames`). Add `!is.na(...)` and both repairs run cleanly.

```r
# Safely cap Kai's time and fill Ola's missing reading in place
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[!is.na(log_df$time_min) & log_df$time_min > 60, "time_min"] <- 60.0
log_df[is.na(log_df$time_min), "time_min"] <- 29.0
log_df
#>   runner wave time_min checked
#> 1   Mina    A     24.5    TRUE
#> 2    Dev    A     28.0    TRUE
#> 3    Ola    B     29.0   FALSE
#> 4    Sam    B     31.2    TRUE
#> 5    Kai    A     60.0   FALSE
mean(log_df$time_min)
#> [1] 34.54
```

Mina, Dev, and Sam stayed untouched, Ola is now `29.0`, Kai is capped at `60.0`, and the club mean is now `34.54` minutes.

=== step === quiz
## Put the Cleaning Steps in Order

Drag these steps into the right order for safely repairing faulty readings above 60 in a data frame column that also contains `NA` values.

::reorder {"gate":true, "prompt":"Order the workflow from first check to final verification.", "ok":"That sequence spots missing values before masking, avoids the subscripted assignment error, and confirms untouched rows stayed intact.", "no":"Inspect the column first, build a guarded mask before writing into df[mask, col], and verify the result last."}
- Inspect the column for NA values and implausible readings
- Build a logical mask starting with !is.na(df$col)
- Overwrite only matched cells using df[mask, "col"] <- new_value
- Confirm untouched rows kept their values and check the updated mean
::hint You need to know whether `NA`s exist before you can guard your mask.
::hint Verification always comes after the replacement runs.

=== step === tryit
## Try It: Fix the 5K Log Table

Repair `log_df` in place. First, cap any non-missing `time_min` strictly above `60` to `60.0` using `!is.na(log_df$time_min)` combined with `&`. Second, replace Ola's `NA` in `time_min` with `29.0` using `is.na(log_df$time_min)`.

```r
# First cap time_min values over 60 at 60.0, then replace NA with 29.0
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[____, "time_min"] <- 60.0
log_df[____, "time_min"] <- 29.0
log_df
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_df[ \\t]*\\x5B[ \\t]*(?:(?:(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)])[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min)|[(][ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min))[ \\t]*[)])|(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min)|[(][ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min))[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)])[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)])[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min)|[(][ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min))[ \\t]*[)])|(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min)|[(][ \\t]*(?:(?:log_df\\$time_min[ \\t]*>[ \\t]*60(?:\\.0*)?|60(?:\\.0*)?[ \\t]*<[ \\t]*log_df\\$time_min))[ \\t]*[)])[ \\t]*&(?!&)[ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)]|[(][ \\t]*(?:![ \\t]*is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)])[ \\t]*[)])))[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"time_min\"|'time_min')[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*60(?:\\.0*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_df[ \\t]*\\x5B[ \\t]*(?:is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)]|[(][ \\t]*(?:is\\.na[ \\t]*[(][ \\t]*log_df\\$time_min[ \\t]*[)])[ \\t]*[)])[ \\t]*,[ \\t]*(?:\"time_min\"|'time_min')[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*29(?:\\.0*)?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nicely done. Guarding with !is.na(log_df$time_min) prevents the data-frame error and leaves Mina, Dev, and Sam untouched.", "no":"Check both row masks: the 60.0 cap needs !is.na(log_df$time_min) combined with log_df$time_min above 60 using single &, and the 29.0 fix needs is.na(log_df$time_min)."}
::hint Reference the column inside the row mask as `log_df$time_min`.
::hint Combine `!is.na(log_df$time_min)` and `log_df$time_min > 60` using single `&`.
::solution
```r
# First cap time_min values over 60 at 60.0, then replace NA with 29.0
log_df <- data.frame(
  runner = c("Mina", "Dev", "Ola", "Sam", "Kai"),
  wave = c("A", "A", "B", "B", "A"),
  time_min = c(24.5, 28.0, NA, 31.2, 185.0),
  checked = c(TRUE, TRUE, FALSE, TRUE, FALSE)
)
log_df[!is.na(log_df$time_min) & log_df$time_min > 60, "time_min"] <- 60.0
log_df[is.na(log_df$time_min), "time_min"] <- 29.0
log_df
#>   runner wave time_min checked
#> 1   Mina    A     24.5    TRUE
#> 2    Dev    A     28.0    TRUE
#> 3    Ola    B     29.0   FALSE
#> 4    Sam    B     31.2    TRUE
#> 5    Kai    A     60.0   FALSE
```

=== step === concept
## Quick Cheat Sheet: Picking the Right Tool

Every subsetting task in base R maps cleanly to one pattern:

| Goal | Pattern | What comes back |
|---|---|---|
| Pick vector slots by position or name | `times[c(1, 4)]`, `times["Dev"]` | Shorter named vector |
| Drop vector slots | `times[-5]` | Vector without slot 5 |
| Keep a list box or 1-column frame | `race["times"]`, `log_df["time_min"]`, `log_df[, "time_min", drop = FALSE]` | 1-item list or 1-column data frame |
| Pull an item out (or use a variable key) | `race[["times"]]`, `race[[key]]`, `race$times` | Underlying vector or object |
| Filter rows or replace safely with `NA`s | `df[!is.na(df$x) & df$x > 60, ]`, `df[... , "x"] <- 60` | Clean rows or repaired column |

On our Saturday 5K log, repairing Ola's `29.0` and capping Kai's `60.0` moved the mean finish time from `NA` (and a skewed `67.175` if you simply skipped Ola's `NA` while leaving Kai's `185.0` in) to a clean `34.54` minutes.

=== step === quiz
## Fill In the Key Rules

Complete both quick rules from memory.

::fill-blank {"gate":true, "prompt":"To pull a vector from a list using a name stored in a variable, use ___. To keep a single data frame column as a table, set ___ = FALSE.", "blanks":["[[ ]]","drop"], "bank":["[[ ]]","drop","$","keep","[ ]"], "ok":"Double brackets evaluate a variable name, and drop = FALSE stops a single-column slice from collapsing into a vector.", "no":"Think about which accessor evaluates a variable holding a slot name, and which argument stops R from dropping the table structure."}
::hint `$` treats text literally, and `[ ]` on a list keeps the outer box.
::hint In `log_df[, "time_min", ____ = FALSE]`, the argument controls whether R drops the table wrapper.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [An Introduction to R: Index vectors](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#Index-vectors)
- [R Language Definition: Indexing](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Indexing)
- [Advanced R: Subsetting (Hadley Wickham)](https://adv-r.hadley.nz/subsetting.html)
- [R Documentation: Extract or Replace Parts of a Data Frame](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Extract.data.frame.html)

=== step === complete
## Lesson Complete

You selected exact values from vectors, lists, and data frames using positive, negative, named, and logical indices, and chose accurately between `[ ]`, `[[ ]]`, and `$`. You also repaired missing and faulty entries in place while guarding logical masks with `!is.na(...)` so untouched rows stay safe. Up next, you will automate repeating checks and branches with loops and conditionals.
