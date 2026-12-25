---
title: "R Foundations Lesson 2: The apply Family"
description: "Replace repetitive loops across lists, data frame columns, and matrices with lapply, sapply, type-safe vapply, and apply while keeping return shapes predictable."
post_type: "LESSON"
curriculum_id: "1.6.2"
course_id: "nr-iteration"
course_title: "R Foundations: Iteration"
course_lesson: "2"
course_total: "4"
course_landing: "R-Foundations-Iteration-Course.html"
course_prev: "Why-Vectorization-Beats-Loops.html"
course_next: "The-purrr-map-Family.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "12"
catalog_blurb: "Summarize lists, columns, and matrices cleanly with safe return shapes."
---

=== step === cover
## The apply Family
<img src="www/lesson-scenes/The-apply-Family.webp" alt="Four unequal compartments of colored temperature circles dropping one summary circle each into a four-slot tray, except the rightmost amber compartment overflows with two circles and tilts the tray downward" class="lesson-scene-img">

A fresh-produce cold-storage depot logs hourly temperatures in degrees Celsius across four rooms: `greens`, `dairy`, `berries`, and `roots`. Each wireless sensor checks in on its own schedule, so the depot stores those unequal-length readings together in one R list.

Yesterday, a monitoring script returned one peak temperature per room in a neat vector. Overnight, `roots` hit its high temperature twice, and that same line handed back a list instead, breaking the temperature alert right after it.

How do you run one function across every room, data frame column, or matrix row and column without loop boilerplate or surprise shape changes?

=== step === concept
## One List, Four Unequal Rooms

Here is Monday's temperature log from the depot. Notice that `greens` has 4 readings, `dairy` has 3, `berries` has 5, and `roots` has 4.

A plain `for` loop can compute each room's average, but it forces you to allocate an empty output container, copy over the room names, and index every slot by hand.

```r
# Compute each room's average temperature using a manual for loop
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
out <- vector("list", length(room_logs))
names(out) <- names(room_logs)
for (i in seq_along(room_logs)) {
  out[[i]] <- mean(room_logs[[i]])
}
out
#> $greens
#> [1] 3.4
#>
#> $dairy
#> [1] 2.4
#>
#> $berries
#> [1] 1.4
#>
#> $roots
#> [1] 5.1
```

`berries` averages the coldest at 1.4 °C and `roots` the warmest at 5.1 °C (with `greens` at 3.4 and `dairy` at 2.4).

The **apply family** removes that setup work. You hand R the container and the function to run on each piece, and R handles the loop and keeps the names intact. The first helper in the family, `lapply(container, fn)`, takes the list first and the function to run second.

=== step === quiz
## Quick Check: Passing a Function

Suppose you want `lapply()` to compute the mean temperature for every room in `room_logs`. Which call passes the function itself instead of trying to run it too early?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Passing mean by name lets lapply() call it once on each room vector inside room_logs.", "no":"Look closely at the parentheses. Writing mean() calls mean immediately with no data, and passing mean as a quoted string is text, not a function object."}
- `lapply(room_logs, mean())`
- `lapply(room_logs, mean)`
- `lapply(room_logs, "mean(x)")`
::hint Leave off the parentheses after the function name so R hands over the function rather than its output.

=== step === concept
## lapply() Always Returns a List

The `l` in `lapply()` stands for **list**. No matter what each call produces, `lapply()` always wraps the answers inside a list of the same length and keeps the input names.

Run `mean()` and `range()` across `room_logs`. Even though `mean()` gives one number per room and `range()` gives two, the outer container is always a list.

```r
# Apply mean and range across room_logs; both outputs are named lists
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
room_means <- lapply(room_logs, mean)
class(room_means)
#> [1] "list"
room_means
#> $greens
#> [1] 3.4
#>
#> $dairy
#> [1] 2.4
#>
#> $berries
#> [1] 1.4
#>
#> $roots
#> [1] 5.1
#>
lapply(room_logs, range)
#> $greens
#> [1] 3.0 3.9
#>
#> $dairy
#> [1] 2.1 2.7
#>
#> $berries
#> [1] 1.0 1.8
#>
#> $roots
#> [1] 4.8 5.4
```

`class(room_means)` prints `"list"`, holding one mean per room (`3.4`, `2.4`, `1.4`, `5.1`), while `range()` stores a two-value min/max pair in each slot (such as `3.0` to `3.9` for `greens` and `1.0` to `1.8` for `berries`).

That guaranteed list output makes `lapply()` rock-solid inside scripts. Downstream code never has to guess what outer container it will receive.

=== step === concept
## Data Frames Are Lists of Columns

At the loading dock, the depot also keeps a small table called `deliveries`, with one row per room and four columns: `room`, `crates`, `temp_c`, and `weight_kg`.

Under the hood, an R data frame **is a list of equal-length columns**. That means `lapply()` walks straight across the columns with no extra code.

```r
# Inspect the class and numeric status of every column in deliveries
deliveries <- data.frame(
  room = c("greens", "dairy", "berries", "roots"),
  crates = c(18, 12, 24, 15),
  temp_c = c(3.4, 2.4, 1.4, 5.1),
  weight_kg = c(216, 180, 144, 300)
)
lapply(deliveries, class)
#> $room
#> [1] "character"
#>
#> $crates
#> [1] "numeric"
#>
#> $temp_c
#> [1] "numeric"
#>
#> $weight_kg
#> [1] "numeric"
#>
lapply(deliveries, is.numeric)
#> $room
#> [1] FALSE
#>
#> $crates
#> [1] TRUE
#>
#> $temp_c
#> [1] TRUE
#>
#> $weight_kg
#> [1] TRUE
```

Notice you did not write a single index or column name. One call checked all four columns at once, mixing text (`character`) and number (`numeric`) types cleanly, and `is.numeric()` flagged `room` as `FALSE` while marking `crates`, `temp_c`, and `weight_kg` as `TRUE`.

=== step === quiz
## Predict: What lapply() Hands Back

Every room in `room_logs` has a single whole-number count of readings (4, 3, 5, and 4). What does this expression print?

::predict {"correct":3, "gate":true, "code":"class(lapply(room_logs, length))", "ok":"Spot on. Even when every single element returns one integer, lapply() always returns a list.", "no":"Remember the l in lapply(). It never unwraps the results into a plain integer or numeric vector."}
- `"integer"`
- `"numeric"`
- `"list"`
::hint The first letter of lapply() names the output type it guarantees every single time.

=== step === concept
## Passing Extra Arguments Like na.rm = TRUE

Suppose a sensor drops out and `berries` has an `NA` replacing `1.2` in a copy called `room_logs_na`. Without extra help, `mean()` returns `NA` for `berries`.

Any extra named argument you place after the function name in `lapply()` is **forwarded straight to that function** on every element. Here `na.rm = TRUE` tells `mean()` to ignore the missing reading.

```r
# Forward na.rm = TRUE so mean() skips the missing berries reading
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
room_logs_na <- room_logs
room_logs_na$berries <- c(1.0, 1.4, NA, 1.6, 1.8)
lapply(room_logs_na, mean, na.rm = TRUE)
#> $greens
#> [1] 3.4
#>
#> $dairy
#> [1] 2.4
#>
#> $berries
#> [1] 1.45
#>
#> $roots
#> [1] 5.1
```

Notice `berries` now averages `1.45`, the mean of the 4 remaining readings (`1.0`, `1.4`, `1.6`, `1.8`). The other three rooms keep their original means unchanged.

=== step === concept
## Writing Inline Anonymous Functions

When no built-in function fits, write an **anonymous function**: a short, unnamed helper defined inline right inside `lapply()`.

You can write `function(x) max(x) - min(x)` or R's shorter shorthand <code>&#92;(x) max(x) - min(x)</code> (replacing the word `function` with a backslash). Both mean the exact same thing, with `x` standing for one room's vector at a time.

```r
# Compute each room's temperature spread with an inline anonymous function
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
lapply(room_logs, function(x) max(x) - min(x))
#> $greens
#> [1] 0.9
#>
#> $dairy
#> [1] 0.6
#>
#> $berries
#> [1] 0.8
#>
#> $roots
#> [1] 0.6
```

`greens` varies widest at `0.9` °C, `berries` by `0.8`, and `dairy` and `roots` by `0.6`. Writing <code>&#92;(x)</code> instead of `function(x)` prints the exact same list, so pick whichever one reads more clearly to you.

=== step === quiz
## Check: Custom Summaries in lapply()

Fill in the two blanks so this rule matches what you just ran.

::fill-blank {"gate":true, "prompt":"To skip missing values inside lapply(), pass mean without parentheses and add ___ as an extra argument, or write an ___ function such as function(x) max(x) - min(x) when no built-in fits.", "blanks":["na.rm = TRUE","anonymous"], "bank":["na.rm = TRUE","anonymous","na.rm = FALSE","named"], "ok":"Exactly right. Extra named arguments like na.rm = TRUE pass straight into mean(), and an inline unnamed helper is called an anonymous function.", "no":"Think about which argument ignores NA values and what R calls a short inline function without a saved variable name."}
::hint The first blank is the argument that drops missing readings before averaging; the second is the opposite of a named function.

=== step === concept
## sapply() Tries to Simplify for You

Reading a four-item list on screen feels clunky when every room only has one number. That is why `sapply()` exists: the `s` stands for **simplify**.

`sapply()` runs `lapply()` first, then tries to pack the results into a simpler shape. If every call returns length 1, you get a named vector. If every call returns the same length above 1 (like `range()` returning 2 numbers), you get a matrix.

```r
# Compare sapply() output when every room returns 1 number vs 2 numbers
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
sapply(room_logs, mean)
#>  greens   dairy berries   roots
#>     3.4     2.4     1.4     5.1
sapply(room_logs, range)
#>      greens dairy berries roots
#> [1,]    3.0   2.1     1.0   4.8
#> [2,]    3.9   2.7     1.8   5.4
```

At the console, `sapply()` keeps output compact. You immediately see a clean row of means (`3.4`, `2.4`, `1.4`, `5.1`) or a tidy 2-by-4 matrix where row 1 holds each room's low and row 2 holds its high (for example, `3.0` and `3.9` for `greens`).

=== step === concept
## When sapply() Works on Monday

Now trace the depot bug from the opening screen. The helper `peak_vals <- function(x) x[x == max(x)]` keeps every reading equal to a room's maximum temperature.

On Monday (`room_logs`), every room has one unique high reading, so `sapply()` simplifies cleanly to a named numeric vector and the alert test `peaks_mon > 4.5` runs without trouble.

```r
# Monday: every room has one unique peak, so sapply() returns a numeric vector
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
peak_vals <- function(x) x[x == max(x)]

peaks_mon <- sapply(room_logs, peak_vals)
peaks_mon
#>  greens   dairy berries   roots
#>     3.9     2.7     1.8     5.4
peaks_mon > 4.5
#>  greens   dairy berries   roots
#>   FALSE   FALSE   FALSE    TRUE
```

`peaks_mon` gives one peak per room (`3.9`, `2.7`, `1.8`, `5.4`), and `peaks_mon > 4.5` flags only `roots` as `TRUE` because `5.4` is above the `4.5` °C alert line.

=== step === concept
## The Hidden Script-Breaker on Tuesday

Overnight, `roots` hits its high of `5.4` °C twice (`c(4.8, 5.4, 4.8, 5.4)`). Now `peak_vals()` returns **two** numbers for `roots` while the other three rooms still return one.

```r
# Tuesday: roots has a tied peak, so sapply() silently falls back to a list
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
tuesday_logs <- room_logs
tuesday_logs$roots <- c(4.8, 5.4, 4.8, 5.4)
peak_vals <- function(x) x[x == max(x)]

peaks_tue <- sapply(tuesday_logs, peak_vals)
class(peaks_tue)
#> [1] "list"
peaks_tue
#> $greens
#> [1] 3.9
#>
#> $dairy
#> [1] 2.7
#>
#> $berries
#> [1] 1.8
#>
#> $roots
#> [1] 5.4 5.4
```

`class(peaks_tue)` quietly flips to `"list"` because `$roots` now holds two values (`5.4 5.4`) while `greens` (`3.9`), `dairy` (`2.7`), and `berries` (`1.8`) hold one. `sapply()` prints zero warning; the script crashes only later when the alert compares that list against `4.5`:

```r-static
# Running the alert comparison on Tuesday's list fails downstream
peaks_tue > 4.5
# Error: 'list' object cannot be coerced to type 'double'
```

That silent shape shift (where `'double'` is R's internal name for decimal numbers) is why `sapply()` is handy at the console but risky inside unattended scripts.

=== step === quiz
## Check: When sapply() Changes Shape

Select every output shape that `sapply()` can return, depending on what the function hands back for each element.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Correct. sapply() can produce a vector, a matrix, or a list, and it never stops with an error when lengths stop matching.", "no":"Look at all three cases we just saw: length-1 results, equal lengths greater than 1, and unequal lengths when roots had a tie."}
- A numeric vector when every element returns one number
- A matrix when every element returns the same length greater than one
- A list when elements return different lengths
- An error whenever two elements return different lengths
::hint Think about Tuesday's tied peak in roots: did sapply() stop with an error, or did it silently fall back?

=== step === concept
## Enforcing a Return Contract With vapply()

When you want a clean vector or matrix inside a script without `sapply()`'s guesswork, use `vapply(X, FUN, FUN.VALUE)`.

Here `X` is the input container, `FUN` is the function to run on each element, and `FUN.VALUE` is a **template** telling R the exact type and length every single call must return.

Pass `numeric(1)` (a 1-element zero placeholder vector) for one decimal number, `integer(1)` for one whole-number count, or `numeric(2)` for two decimal numbers.

```r
# Enforce exact return types and lengths on room_logs with vapply()
room_logs <- list(
  greens  = c(3.2, 3.5, 3.0, 3.9),
  dairy   = c(2.1, 2.4, 2.7),
  berries = c(1.0, 1.4, 1.2, 1.6, 1.8),
  roots   = c(4.8, 5.0, 5.2, 5.4)
)
vapply(room_logs, mean, numeric(1))
#>  greens   dairy berries   roots
#>     3.4     2.4     1.4     5.1
vapply(room_logs, length, integer(1))
#>  greens   dairy berries   roots
#>       4       3       5       4
vapply(room_logs, range, numeric(2))
#>      greens dairy berries roots
#> [1,]    3.0   2.1     1.0   4.8
#> [2,]    3.9   2.7     1.8   5.4
```

Those three calls print the four room means (`3.4`, `2.4`, `1.4`, `5.1`), reading counts `4`, `3`, `5`, and `4`, and a 2-by-4 matrix of each room's min and max.

=== step === concept
## Catching Tuesday's Tie Loudly with vapply()

Now watch what happens on Tuesday, when `roots` hits `5.4` °C twice (`c(4.8, 5.4, 4.8, 5.4)`) and `peak_vals()` returns two values instead of one. Because we promised `numeric(1)`, `vapply()` refuses to silently fall back to a list and stops immediately right at the broken call:

```r-static
# vapply() refuses to silently fall back when roots returns two peaks
vapply(tuesday_logs, peak_vals, numeric(1))
# Error in vapply(tuesday_logs, peak_vals, numeric(1)) :
#   values must be length 1,
#  but FUN(X[[4]]) result is length 2
```

Instead of letting a list leak ten lines downstream, `vapply()` points straight at the fourth room (`X[[4]]`, which is `roots`) and tells you exactly what broke.

=== step === quiz
## Predict: When the Template Does Not Match

In `room_logs`, `range()` returns two numbers (the low and the high) for each room. What happens if you call `vapply()` with a `numeric(1)` template instead of `numeric(2)`?

::predict {"correct":2, "gate":true, "code":"vapply(room_logs, range, numeric(1))", "ok":"Exactly right. vapply() checks every call against FUN.VALUE and stops loudly as soon as range() returns length 2 instead of length 1.", "no":"Remember how vapply() enforces FUN.VALUE: numeric(1) demands exactly one decimal number per element, while range() returns two."}
- It keeps only the first value from each room.
- It stops immediately with an error about length 2 vs length 1.
- It silently falls back to a list like sapply().
::hint Compare the length range() returns (2 numbers) against the length numeric(1) promises (1 number).

=== step === concept
## Empty Inputs Still Respect the Template

That strict template also protects your script when a batch arrives empty (for instance, zero rooms had alerts overnight). Compare what all three helpers hand back on an empty `list()`:

```r
# Compare lapply(), sapply(), and vapply() on an empty list()
lapply(list(), mean)
#> list()
sapply(list(), mean)
#> list()
vapply(list(), mean, numeric(1))
#> numeric(0)
```

`lapply()` and `sapply()` both return an empty list (`list()`), whereas `vapply()` honors `FUN.VALUE` and returns `numeric(0)` (an empty numeric vector) so any numeric comparison right after it stays safe instead of crashing on a list.

=== step === concept
## Choosing Between lapply(), sapply(), and vapply()

Put all three side by side on Tuesday's tied peak in `roots`. The input and the `peak_vals` function are identical; only the return contract changes.

<img src="www/lesson-diagrams/The-apply-Family/list-return-shapes.svg" alt="Diagram comparing lapply returning a predictable list of 4 rooms, sapply silently switching from a vector to a list when roots returns 5.4 and 5.4, and vapply stopping immediately with a length mismatch error" class="lesson-diagram">

| Function | Return shape | Empty `list()` | Best used for |
| --- | --- | --- | --- |
| `lapply()` | Always a list | Empty list | Complex outputs or any script needing a list |
| `sapply()` | Vector, matrix, or list (guesses) | Empty list | Quick interactive checks at the console |
| `vapply()` | Matches `FUN.VALUE` or stops loudly | Matches template, e.g. `numeric(0)` | Scripts and pipelines needing strict type safety |

Keep `lapply()` when a list is what you want, reach for `vapply()` whenever a script expects a flat vector or matrix, and save `sapply()` for exploring at the console.

=== step === quiz
## Match Each List Helper to Its Promise

Pair each function or template with the exact promise it makes.

::match {"gate":true, "prompt":"Match each item on the left to its exact contract on the right.", "pairs":[["lapply()","Always returns a list, whatever each call produces"],["sapply()","Simplifies when it can, which can shift between vector, matrix, and list"],["vapply()","Checks every result against FUN.VALUE and stops loudly on a mismatch"],["numeric(2)","Template promising two decimal numbers per element"]], "ok":"Clean sweep. You can tell all three contracts and a length-2 numeric template apart at a glance.", "no":"Check the first letter of each helper: l means list, s means simplify (guesses), and v means verified against the FUN.VALUE template."}
::hint Remember range() returns two decimal numbers per room, so its template needs length 2.

=== step === concept
## Filtering Data Frame Columns with logical(1)

Because a data frame is a list of columns, `vapply()` with `logical(1)` (a template for one `TRUE` or `FALSE` value) lets you flag which columns are numeric and filter a mixed-type table cleanly in two lines.

```r
# Flag numeric columns in deliveries with logical(1) and keep only those columns
deliveries <- data.frame(
  room = c("greens", "dairy", "berries", "roots"),
  crates = c(18, 12, 24, 15),
  temp_c = c(3.4, 2.4, 1.4, 5.1),
  weight_kg = c(216, 180, 144, 300)
)
is_num <- vapply(deliveries, is.numeric, logical(1))
is_num
#>      room    crates    temp_c weight_kg
#>     FALSE      TRUE      TRUE      TRUE
deliveries[is_num]
#>   crates temp_c weight_kg
#> 1     18    3.4       216
#> 2     12    2.4       180
#> 3     24    1.4       144
#> 4     15    5.1       300
```

`is_num` marks `room` as `FALSE` and the three numeric columns as `TRUE`. Single brackets with no comma (`deliveries[is_num]`) select the columns marked `TRUE`, dropping `room` and keeping `crates`, `temp_c`, and `weight_kg`.

=== step === tryit
## Practice: Pick Out Numeric Columns Safely

Complete both `vapply()` calls so `is_num` flags the numeric columns in `deliveries` and `col_means` computes the mean of each numeric column. Replace each `____` with the right template.

```r
# Flag numeric columns in deliveries and compute their means safely
deliveries <- data.frame(
  room = c("greens", "dairy", "berries", "roots"),
  crates = c(18, 12, 24, 15),
  temp_c = c(3.4, 2.4, 1.4, 5.1),
  weight_kg = c(216, 180, 144, 300)
)

is_num <- vapply(deliveries, is.numeric, ____)
col_means <- vapply(deliveries[is_num], mean, ____)
col_means
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*is_num[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*is_num[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*col_means[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*col_means[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*col_means[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bis_num\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*is_num[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*is_num[ \\t]*(?:<-|=)[ \\t]*(?:base::)?vapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?deliveries[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?is\\.numeric[ \\t]*,[ \\t]*(?:FUN\\.VALUE[ \\t]*=[ \\t]*)?(?:(?:base::)?logical[ \\t]*[(][ \\t]*1L?[ \\t]*[)]|TRUE|FALSE)(?:[ \\t]*,[ \\t]*USE\\.NAMES[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n(?:[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*is_num[ \\t]*[)]|is_num|#[^\\r\\n]*)?\\r?\\n)*[ \\t]*)col_means[ \\t]*(?:<-|=)[ \\t]*(?:base::)?vapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?deliveries\\x5B[ \\t]*(?:,[ \\t]*)?is_num(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?mean[ \\t]*,[ \\t]*(?:FUN\\.VALUE[ \\t]*=[ \\t]*)?(?:(?:base::)?(?:numeric|double)[ \\t]*[(][ \\t]*1L?[ \\t]*[)]|0(?:\\.0)?|1(?:\\.0)?)(?:[ \\t]*,[ \\t]*(?:na\\.rm|USE\\.NAMES)[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))*[ \\t]*[)][ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. logical(1) enforces one TRUE or FALSE per column, and numeric(1) enforces one mean per numeric column: crates 17.25, temp_c 3.075, and weight_kg 210.", "no":"Check each FUN.VALUE template. is.numeric() returns one TRUE or FALSE value, while mean() returns one decimal number."}
::hint First blank (is_num): is.numeric() returns a single TRUE or FALSE for each column, so use logical(1).
::hint Second blank (col_means): mean() returns a single decimal number for each numeric column, so use numeric(1).
::solution
```r
# Flag numeric columns in deliveries and compute their means safely
deliveries <- data.frame(
  room = c("greens", "dairy", "berries", "roots"),
  crates = c(18, 12, 24, 15),
  temp_c = c(3.4, 2.4, 1.4, 5.1),
  weight_kg = c(216, 180, 144, 300)
)

is_num <- vapply(deliveries, is.numeric, logical(1))
col_means <- vapply(deliveries[is_num], mean, numeric(1))
col_means
#>    crates    temp_c weight_kg
#>    17.250     3.075   210.000
```

=== step === concept
## From Lists to a Numeric Matrix

So far, every container was a list (including data frames). Now suppose the depot stores average daily temperatures in a **4-by-5 numeric matrix** called `daily_temps`: 4 rooms as rows, 5 weekdays as columns, and one missing reading (`NA`) for `berries` on Thursday after a sensor reboot.

Because R stores a matrix internally as one flat vector of 20 cells rather than a list of rows or columns, passing `daily_temps` to `lapply()` treats it as 20 separate single numbers instead of 4 rooms or 5 weekdays.

```r
# Build the 4 x 5 daily_temps matrix and see why lapply() splits it into 20 cells
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)
length(lapply(daily_temps, mean))
#> [1] 20
```

`lapply()` returns a list of `20` separate one-number means rather than summarizing across rooms or weekdays.

=== step === concept
## Summarizing Rows with apply()

To summarize **whole rows or whole columns** of a numeric matrix, use `apply(X, MARGIN, FUN, ...)`.

Here `X` is the matrix, `FUN` is the function to run, and `...` forwards extra arguments like `na.rm = TRUE`. Set `MARGIN = 1` to walk across each row (giving one result per room) or `MARGIN = 2` to walk down each column (giving one result per weekday).

```r
# Compute each room's row mean across weekdays with MARGIN = 1
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)
apply(daily_temps, 1, mean)
#>  greens   dairy berries   roots
#>     3.4     2.4      NA     5.1
```

`greens`, `dairy`, and `roots` return their row means (`3.4`, `2.4`, `5.1`), while `berries` returns `NA` because of its missing Thursday reading until we forward `na.rm = TRUE`.

=== step === concept
## Skipping NA Across Rows and Columns

Just like `lapply()`, any extra named argument after the function name in `apply()` passes straight into that function for every row or column. Add `na.rm = TRUE` so Thursday's missing `berries` reading does not poison its row or column mean.

<img src="www/lesson-diagrams/The-apply-Family/apply-margin-grid.svg" alt="Grid showing the 4 by 5 matrix daily_temps with an NA highlighted at berries on Thursday, green horizontal arrows for MARGIN = 1 yielding room means 3.4, 2.4, 1.4, and 5.1, and blue vertical arrows for MARGIN = 2 yielding weekday means 2.80, 3.00, 3.20, 3.60, and 3.325" class="lesson-diagram">

```r
# Summarize rows (MARGIN = 1) and columns (MARGIN = 2) while skipping NA
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)
apply(daily_temps, 1, mean, na.rm = TRUE)
#>  greens   dairy berries   roots
#>     3.4     2.4     1.4     5.1
apply(daily_temps, 2, mean, na.rm = TRUE)
#>   Mon   Tue   Wed   Thu   Fri
#> 2.800 3.000 3.200 3.600 3.325
```

With `na.rm = TRUE`, `berries` recovers to `1.4` °C across its four observed days. Look at the weekday averages (`MARGIN = 2`): Monday through Wednesday rise steadily by `0.20` degrees each day (`2.80`, `3.00`, `3.20`). Thursday then jumps to `3.60` before Friday settles at `3.325`, because `berries` (the coldest room) dropped out on Thursday.

=== step === quiz
## Estimate Thursday Without the Missing Room

On Thursday, `daily_temps` recorded `3.3` for `greens`, `2.4` for `dairy`, `NA` for `berries`, and `5.1` for `roots`. Slide to the mean that `apply(daily_temps, 2, mean, na.rm = TRUE)` reports for Thursday.

::slider-guess {"gate":true, "min":1.0, "max":5.5, "step":0.1, "start":3.0, "answer":3.6, "tol":0.3, "label":"Thursday column mean (skipping NA)", "unit":" °C", "ok":"Right on target. Skipping berries leaves (3.3 + 2.4 + 5.1) / 3 = 3.6 °C, which is why Thursday looks warmer than Wednesday and Friday.", "no":"Add the three observed Thursday rooms (3.3, 2.4, and 5.1) and divide by 3, not 4, because na.rm = TRUE drops the NA."}
::hint Sum only the three present rooms (3.3 + 2.4 + 5.1 = 10.8) and divide by 3.

=== step === concept
## Custom Row Summaries and Built-In Shortcuts

`apply()` also accepts inline anonymous functions whenever a built-in summary does not fit, such as each room's weekly temperature spread (`max` minus `min`). Because this anonymous function takes only `x`, pass `na.rm = TRUE` directly inside `max()` and `min()`.

```r
# Compute each room's weekly temperature spread across its five weekdays
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)
apply(daily_temps, 1, function(x) max(x, na.rm = TRUE) - min(x, na.rm = TRUE))
#>  greens   dairy berries   roots
#>     0.4     0.6     0.6     0.6
```

`greens` stays tightest across the week at a `0.4` °C spread (`3.2` to `3.6`), while `dairy`, `berries`, and `roots` each span `0.6` °C.

Tip: for plain row or column sums and means on numeric matrices, R also includes faster shortcuts (`rowMeans()`, `colMeans()`, `rowSums()`, `colSums()`). Reach for `apply()` when you pass custom functions or summaries like `max`, `median`, or inline spread calculations.

=== step === widget
## Explore Weekday Averages in a Chart

The chart below plots the weekday averages from `apply(daily_temps, 2, mean, na.rm = TRUE)` rounded to two decimals (`Mon = 2.80`, `Tue = 3.00`, `Wed = 3.20`, `Thu = 3.60`, `Fri = 3.33`). Switch between `bar`, `line`, and `point` views to see Thursday's spike stand out when `berries` goes missing.

The preview code shown with the chart uses `ggplot2` (covered in a later course) just to draw the five weekday bars, connected line, or dots; you do not need `ggplot2` for this lesson.

::widget chart-plotter {"data":[{"x":"Mon","y":2.8},{"x":"Tue","y":3.0},{"x":"Wed","y":3.2},{"x":"Thu","y":3.6},{"x":"Fri","y":3.33}],"geoms":["bar","line","point"],"x":"day","y":"avg_c","code":{"bar":"ggplot(df, aes(factor(day, levels = day), avg_c)) +\n  geom_col()","line":"ggplot(df, aes(factor(day, levels = day), avg_c, group = 1)) +\n  geom_line() +\n  geom_point()","point":"ggplot(df, aes(factor(day, levels = day), avg_c)) +\n  geom_point()"}}

=== step === tryit
## Practice: Row Peaks and Weekday Means

Complete both `apply()` calls on `daily_temps`. Set `room_max` to each room's highest observed temperature across the week, and set `day_avg` to each weekday's mean temperature across all available rooms, skipping `NA` in both.

```r
# Compute each room's peak temperature and each weekday's average
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)

room_max <- apply(daily_temps, 1, ____, na.rm = TRUE)
day_avg <- apply(daily_temps, ____, mean, na.rm = TRUE)
room_max
day_avg
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*room_max[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*room_max[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*day_avg[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*day_avg[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*(?:room_max[ \\t]*(?:<-|=)[ \\t]*(?:base::)?apply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?daily_temps[ \\t]*,[ \\t]*(?:MARGIN[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?max[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[ \\t]*(?:(?:(?:base::)?print[ \\t]*[(][ \\t]*room_max[ \\t]*[)]|room_max)[ \\t]*(?:;[ \\t]*)?)?(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*)day_avg[ \\t]*(?:<-|=)[ \\t]*(?:base::)?apply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?daily_temps[ \\t]*,[ \\t]*(?:MARGIN[ \\t]*=[ \\t]*)?2L?[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?mean[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|day_avg[ \\t]*(?:<-|=)[ \\t]*(?:base::)?apply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?daily_temps[ \\t]*,[ \\t]*(?:MARGIN[ \\t]*=[ \\t]*)?2L?[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?mean[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\r\\n]*)?\\r?\\n(?:[ \\t]*(?:(?:(?:base::)?print[ \\t]*[(][ \\t]*day_avg[ \\t]*[)]|day_avg)[ \\t]*(?:;[ \\t]*)?)?(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*)room_max[ \\t]*(?:<-|=)[ \\t]*(?:base::)?apply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?daily_temps[ \\t]*,[ \\t]*(?:MARGIN[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?(?:base::)?max[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job. MARGIN = 1 with max finds peaks (3.6, 2.7, 1.7, 5.4) across each room row, and MARGIN = 2 with mean computes the five weekday averages down each column.", "no":"Double-check both blanks: room_max needs the function that finds the largest value without parentheses, and day_avg needs the margin number for columns."}
::hint First blank (room_max): pass max by name with no parentheses so apply() calls it on every room row.
::hint Second blank (day_avg): rows are 1, so columns are 2.
::solution
```r
# Compute each room's peak temperature and each weekday's average
daily_temps <- matrix(
  c(3.2, 3.4, 3.6, 3.3, 3.5,
    2.1, 2.3, 2.5, 2.4, 2.7,
    1.1, 1.3, 1.5, NA,  1.7,
    4.8, 5.0, 5.2, 5.1, 5.4),
  nrow = 4, byrow = TRUE,
  dimnames = list(
    c("greens", "dairy", "berries", "roots"),
    c("Mon", "Tue", "Wed", "Thu", "Fri")
  )
)

room_max <- apply(daily_temps, 1, max, na.rm = TRUE)
day_avg <- apply(daily_temps, 2, mean, na.rm = TRUE)
room_max
#>  greens   dairy berries   roots
#>     3.6     2.7     1.7     5.4
day_avg
#>   Mon   Tue   Wed   Thu   Fri
#> 2.800 3.000 3.200 3.600 3.325
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: lapply, sapply, and vapply](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html)
- [R Documentation: apply over array margins](https://stat.ethz.ch/R-manual/R-devel/library/base/html/apply.html)
- [Advanced R: Functionals (Chapter 9)](https://adv-r.hadley.nz/functionals.html)
- [R for Data Science (2e): Iteration](https://r4ds.hadley.nz/iteration.html)

=== step === complete
## You Have the apply Family Down

You can now run built-in or anonymous functions across lists and data frame columns with `lapply()`, `sapply()`, and type-safe `vapply()`, and you know why `sapply()`'s silent shape shifts break unattended scripts.

You also summarized rows (`MARGIN = 1`) and columns (`MARGIN = 2`) of a numeric matrix with `apply()` while forwarding `na.rm = TRUE` to keep missing readings from swallowing the result.
