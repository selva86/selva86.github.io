---
title: "R Foundations Lesson 4: Resilient and Nested Iteration"
description: "Keep purrr map() pipelines running past bad inputs with possibly() and safely(), and process grouped data in list-columns using tidyr nest(), mutate(), map(), and unnest()."
post_type: LESSON
catalog_blurb: "Handle errors inside map loops and process grouped data with list-columns."
track: "foundations"
level: "1"
section: "Iteration"
course_id: "nr-iteration"
course_title: "R Foundations: Iteration"
course_lesson: "4"
course_total: "4"
course_landing: "R-Foundations-Iteration-Course.html"
course_prev: "The-purrr-map-Family.html"
course_next: ""
curriculum_id: "1.6.4"
lesson_access: "free"
target_minutes: "14"
webr: true
mathjax: false
---

=== step === cover
## Resilient and Nested Iteration

<img src="www/lesson-scenes/Resilient-and-Nested-Iteration.webp" alt="Four coastal weather buoys arranged in a square, three upright in emerald green and tan and one amber buoy tilted sideways with a bent mast and cracked beacon ring" class="lesson-scene-img">

You look after four coastal weather buoys that report wave heights every morning. Your `map_dbl()` script usually finishes in a second, until one buoy (`Pier`) suffers a salt-water glitch and sends the word `"offline"` instead of numbers. That single bad report aborts the entire loop and hides the results from the three healthy buoys.

Later, when clean hourly readings arrive stacked in one table, you want to run the same multi-step summary separately for each buoy and collect the answers back into a neat summary table.

How do you keep a `map()` pipeline running past broken inputs, and how do you run it cleanly on every group inside a table?

=== step === concept
## One bad buoy stops the whole run

Start with a small named list holding this morning's wave heights in meters for four buoys: `North`, `Harbor`, `Pier`, and `Point`. Our helper `wave_swing()` measures the wave swing (tallest reading minus smallest reading) for one buoy.

When we pass only the three healthy buoys to `map_dbl()`, everything runs cleanly and returns one number per buoy.

```r
# Measure wave swing (max minus min) for the three healthy buoys
library(purrr)

buoy_readings <- list(
  North = c(1.2, 1.5, 1.8),
  Harbor = c(0.4, 0.7),
  Pier = "offline",
  Point = c(2.1, 2.4, 2.9)
)

wave_swing <- function(x) max(x) - min(x)
map_dbl(buoy_readings[c("North", "Harbor", "Point")], wave_swing)
#>  North Harbor  Point
#>    0.6    0.3    0.8
```

North has a 0.6 m wave swing, Harbor 0.3 m, and Point 0.8 m.

Now imagine running `map_dbl(buoy_readings, wave_swing)` on all four buoys at once. As soon as R reaches item 3 (`Pier`), calling `max("offline") - min("offline")` tries to subtract text from text, so R fails with this error and throws away the healthy results too:

```text
Error in `map_dbl()`:
i In index: 3.
i With name: Pier.
Caused by error in `max(x) - min(x)`:
! non-numeric argument to binary operator
```

`North` and `Harbor` already succeeded, and `Point` was never even tried. Real data is messy, so you need a way to isolate a single failure instead of letting it sink the whole batch.

=== step === concept
## Swapping errors for a fallback with possibly()

`purrr` solves this by wrapping your function before you hand it to `map_dbl()`. The simplest wrapper is `possibly()`: you give it a function and an `otherwise` value, and it returns a new version of that function. Whenever the original function would throw an error, the wrapped version quietly returns your fallback value instead.

Here we wrap `wave_swing` with `otherwise = NA_real_`. Plain `NA` in R has type logical, while `NA_real_` has type numeric (double). Passing `NA_real_` directly matches the numeric vector `map_dbl()` expects, and R still displays it simply as `NA`.

```r
# Wrap wave_swing so errors become NA_real_ instead of halting map_dbl()
library(purrr)

buoy_readings <- list(
  North = c(1.2, 1.5, 1.8),
  Harbor = c(0.4, 0.7),
  Pier = "offline",
  Point = c(2.1, 2.4, 2.9)
)

wave_swing <- function(x) max(x) - min(x)
safe_swing <- possibly(wave_swing, otherwise = NA_real_)
map_dbl(buoy_readings, safe_swing)
#>  North Harbor   Pier  Point
#>    0.6    0.3     NA    0.8
```

Notice that `possibly()` does not run `wave_swing` right away. It builds a safer function (`safe_swing`), and `map_dbl()` calls `safe_swing` on each buoy. `Pier` turns into `NA`, and all three healthy buoys come back intact (`0.6`, `0.3`, and `0.8`).

=== step === quiz
## Predict the output of a wrapped call

Suppose we test `possibly()` with a different fallback value on three tiny entries: `A`, `B`, and `C`. Read the code carefully and predict what `map_dbl()` prints.

::predict {"correct":2, "gate":true, "code":"mini <- list(A = c(2, 5), B = \"bad\", C = c(1, 3))\nwave_swing <- function(x) max(x) - min(x)\nmap_dbl(mini, possibly(wave_swing, otherwise = -1))", "ok":"Yes! A returns 5 - 2 = 3, B hits an error on text so possibly() swaps in -1, and C returns 3 - 1 = 2.", "no":"Trace each entry one at a time. B is text, so wave_swing(\"bad\") fails and returns the otherwise value, while A and C compute max minus min."}
- `3, NA, 2`
- `3, -1, 2`
- Error on item B because `"bad"` is not numeric
::hint `otherwise = -1` replaces any error with `-1`, not `NA`.
::hint Healthy entries `A` and `C` still return their normal `max(x) - min(x)` values.

=== step === concept
## Keeping the error receipt with safely()

`possibly()` keeps your pipeline alive, but it throws away the reason `Pier` failed. Was it a text glitch, a missing sensor format, or something else entirely?

When you want to both keep healthy answers and record every failure message, reach for `safely()`. Like `possibly()`, it wraps your function into a new function. Unlike `possibly()`, every single call returns a two-slot list (`NULL` below is R's empty, "nothing there" value, distinct from `NA`):

- `result`: the answer on success, or `NULL` if an error occurred.
- `error`: `NULL` on success, or an error object (containing `$message`) if an error occurred.

Because each buoy now returns a two-slot list instead of one number, we call `map()` rather than `map_dbl()`.

```r
# Wrap wave_swing with safely() to preserve both results and error messages
library(purrr)

buoy_readings <- list(
  North = c(1.2, 1.5, 1.8),
  Harbor = c(0.4, 0.7),
  Pier = "offline",
  Point = c(2.1, 2.4, 2.9)
)

wave_swing <- function(x) max(x) - min(x)
checked_swing <- safely(wave_swing)
out <- map(buoy_readings, checked_swing)

out$North
#> $result
#> [1] 0.6
#>
#> $error
#> NULL
#>

out$Pier$result
#> NULL

out$Pier$error$message
#> [1] "non-numeric argument to binary operator"
```

Nothing crashed, and nothing was silently swallowed. `out$North` has `result = 0.6` and `error = NULL`, while `out$Pier` has `result = NULL` and keeps the exact error text inside `out$Pier$error$message`.

=== step === concept
## Comparing possibly() and safely() side by side

Put both wrappers next to each other to spot the key shape difference: `possibly()` returns a single value (`0.6` or `NA_real_`), while `safely()` always wraps each buoy in a two-slot `result` / `error` box.

<img src="www/lesson-diagrams/Resilient-and-Nested-Iteration/possibly-vs-safely.svg" alt="Side-by-side comparison showing possibly returning 0.6 for North and NA_real_ for Pier, while safely returns a two-slot list of result and error for each buoy" class="lesson-diagram">

Choose `possibly()` when a clean vector of numbers is all you need. Choose `safely()` when you also want to log every failure reason.

=== step === concept
## Flagging failed buoys and reading their errors

Once `out` holds one two-slot list per buoy, you can inspect which buoys broke and why using the `map_*()` helpers you already know.

First, `is.null()` tests whether a slot is `NULL` (empty, meaning no error occurred), and `!` flips `TRUE` and `FALSE`, so `!is.null(item$error)` marks every broken buoy as `TRUE`.

```r
# Flag failed buoys and read their error messages
library(purrr)

buoy_readings <- list(
  North = c(1.2, 1.5, 1.8),
  Harbor = c(0.4, 0.7),
  Pier = "offline",
  Point = c(2.1, 2.4, 2.9)
)

wave_swing <- function(x) max(x) - min(x)
out <- map(buoy_readings, safely(wave_swing))

failed <- map_lgl(out, function(item) !is.null(item$error))
failed
#>  North Harbor   Pier  Point
#>  FALSE  FALSE   TRUE  FALSE

names(out)[failed]
#> [1] "Pier"

map_chr(out[failed], function(item) item$error$message)
#>                                      Pier
#> "non-numeric argument to binary operator"
```

Both `names(out)[failed]` and `out[failed]` use logical subsetting to keep only entries where `failed` is `TRUE`.

In plain terms, `failed` is `FALSE FALSE TRUE FALSE`, so only `"Pier"` failed, and `"non-numeric argument to binary operator"` tells you it broke because R tried to subtract text (`"offline"`).

=== step === quiz
## Predict which names logical subsetting keeps

Suppose on another morning `Harbor` and `Point` both sent `"offline"`, so `failed` marks those two buoys `TRUE`. Predict what `names(out)[failed]` prints.

::predict {"correct":2, "gate":true, "code":"out <- list(North = 0.6, Harbor = NULL, Pier = 0.5, Point = NULL)\nfailed <- c(North = FALSE, Harbor = TRUE, Pier = FALSE, Point = TRUE)\nnames(out)[failed]", "ok":"Yes! Logical subsetting keeps every entry where failed is TRUE, so R returns \"Harbor\" and \"Point\".", "no":"Check which positions in failed are TRUE. names(out)[failed] keeps only those matching names and drops every FALSE entry."}
- `"North" "Pier"`
- `"Harbor" "Point"`
- `FALSE TRUE FALSE TRUE`
::hint `names(out)[failed]` returns buoy names, not `TRUE`/`FALSE` values.
::hint Only the buoys lined up with `TRUE` inside `failed` are kept.

=== step === concept
## Pulling clean numeric swings out of safely()

With the failures flagged, you still want one flat numeric vector of wave swings. Call `map_dbl()` with a short `if` / `else` rule to extract each healthy result or fall back to `NA_real_`.

```r
# Pull clean numeric wave swings out of safely() output
library(purrr)

buoy_readings <- list(
  North = c(1.2, 1.5, 1.8),
  Harbor = c(0.4, 0.7),
  Pier = "offline",
  Point = c(2.1, 2.4, 2.9)
)

wave_swing <- function(x) max(x) - min(x)
out <- map(buoy_readings, safely(wave_swing))

swings <- map_dbl(out, function(item) {
  if (is.null(item$error)) item$result else NA_real_
})
swings
#>  North Harbor   Pier  Point
#>    0.6    0.3     NA    0.8
```

For each buoy, the `if` / `else` rule checks `is.null(item$error)` and picks `item$result` when the error slot is empty, or `NA_real_` when an error occurred so `map_dbl()` always receives a numeric value.

In buoy terms, you get `0.6` m at `North`, `0.3` m at `Harbor`, `NA` at `Pier` because its sensor sent `"offline"`, and `0.8` m at `Point`, paired with the failure log built from the same `out` list.

=== step === quiz
## Match each piece to what it produces

Connect each `purrr` wrapper or output slot on the left to its exact role on the right.

::match {"gate":true, "prompt":"Match each term to its role in a resilient map() pipeline.", "pairs":[["possibly(f, otherwise = NA_real_)","Returns one fallback value on error so map_dbl() keeps going"],["safely(f)","Returns a two-slot list holding both result and error"],["error slot on a healthy buoy","NULL because no error occurred"],["NA_real_","Numeric missing value matching a double vector"]],"ok":"Spot on! Each piece has one clear job: possibly() gives a clean fallback, safely() preserves the receipt, a healthy buoy has error = NULL, and NA_real_ matches numeric output.", "no":"Compare the return shape of each wrapper. possibly() returns a single value, while safely() always returns a list with result and error slots."}
::hint When a buoy succeeds under `safely()`, its `error` slot is empty (`NULL`).
::hint `NA_real_` is specifically the typed numeric version of `NA`.

=== step === tryit
## Try it: guard a harbor depth scan

Another morning check tracks tide depths across three locations (`Dock`, `Channel`, and `Slip`). `Channel` sent `"offline"` instead of numbers, which breaks `depth_span()`.

Complete the two blanks so that:
- `safe_span` wraps `depth_span` using `possibly()` with `otherwise = NA_real_`.
- `spans` runs `safe_span` across `harbor_depths` using `map_dbl()`.

```r
# Guard depth_span() with possibly() and run it over harbor_depths
library(purrr)

harbor_depths <- list(
  Dock = c(3.2, 4.0),
  Channel = "offline",
  Slip = c(1.5, 2.7)
)
depth_span <- function(x) max(x) - min(x)

safe_span <- ____(depth_span, otherwise = NA_real_)
spans <- ____(harbor_depths, safe_span)
spans
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*safe_span[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*safe_span[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spans[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*spans[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spans[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*safe_span[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*safe_span[ \\t]*(?:<-|=)[ \\t]*(?:(?:purrr::)?possibly[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*)?(?:otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*)?NA_real_(?:(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:TRUE|FALSE))?|otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*NA_real_(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*)?(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:TRUE|FALSE))?|quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*)?NA_real_|otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*NA_real_(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span))(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)]|[(][ \\t]*(?:purrr::)?possibly[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*)?(?:otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*)?NA_real_(?:(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:TRUE|FALSE))?|otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*NA_real_(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*)?(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:TRUE|FALSE))?|quiet[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:TRUE|FALSE)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*)?NA_real_|otherwise[ \\t\\r\\n]*=[ \\t\\r\\n]*NA_real_(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?depth_span))(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*spans[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:purrr::)?map_dbl[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?harbor_depths(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?safe_span|\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*safe_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?harbor_depths)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)]|harbor_depths(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:purrr::)?map_dbl[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?safe_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)])|[(][ \\t]*(?:(?:purrr::)?map_dbl[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?harbor_depths(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?safe_span|\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*safe_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?harbor_depths)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)]|harbor_depths(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:purrr::)?map_dbl[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?safe_span(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! safe_span turns the error on Channel into NA_real_, and map_dbl() returns 0.8, NA, and 1.2 without stopping.", "no":"Check both blanks carefully: wrap depth_span with possibly(..., otherwise = NA_real_) in safe_span, then apply map_dbl(harbor_depths, safe_span) in spans."}
::hint First blank (`safe_span`): use `possibly()` (not `safely()`), passing `depth_span` and `otherwise = NA_real_`.
::hint Second blank (`spans`): use `map_dbl()` so the result is a flat numeric vector rather than a list.
::solution
```r
# Guard depth_span() with possibly() and run it over harbor_depths
library(purrr)

harbor_depths <- list(
  Dock = c(3.2, 4.0),
  Channel = "offline",
  Slip = c(1.5, 2.7)
)
depth_span <- function(x) max(x) - min(x)

safe_span <- possibly(depth_span, otherwise = NA_real_)
spans <- map_dbl(harbor_depths, safe_span)
spans
#>    Dock Channel    Slip
#>     0.8      NA     1.2
```

=== step === concept
## Packing grouped rows into a list-column

Once bad inputs are handled, the three working buoys send clean hourly wave readings stacked into one flat table called `buoy_log`. Notice that `Harbor` missed its `18:00` reading, so it has 2 rows while `North` and `Point` each have 3 rows (8 rows total).

```r
# Build the clean hourly buoy table (8 rows across 3 buoys)
library(tibble)

buoy_log <- tibble(
  buoy = c("North", "North", "North", "Harbor", "Harbor", "Point", "Point", "Point"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "06:00", "12:00", "18:00"),
  wave_m = c(1.2, 1.8, 1.5, 0.4, 0.7, 2.1, 2.9, 2.4)
)
buoy_log
#> # A tibble: 8 × 3
#>   buoy   hour  wave_m
#>   <chr>  <chr>  <dbl>
#> 1 North  06:00    1.2
#> 2 North  12:00    1.8
#> 3 North  18:00    1.5
#> 4 Harbor 06:00    0.4
#> 5 Harbor 12:00    0.7
#> 6 Point  06:00    2.1
#> 7 Point  12:00    2.9
#> 8 Point  18:00    2.4
```

That prints an `8 x 3` tibble with one row per reading and three columns: `buoy`, `hour`, and `wave_m`.

You could filter `North` by hand, run your function, then repeat for `Harbor` and `Point`, but copying that code breaks the moment a new buoy comes online.

Instead, fold each buoy's rows into its own mini-table inside a single cell. A column that holds objects like mini-tables (one list element per row) is called a **list-column**, and `tidyr::nest()` builds it for you.

=== step === concept
## Explore nest() and unnest() live

Toggle between **Flat frame** and **Nested** below to watch our 8-row `buoy_log` fold into 3 rows (one per buoy) and unfold right back.

Pay special attention to `Harbor`: because it only has 2 readings, its cell inside `data` holds a `2 x 2` mini-table while `North` and `Point` each hold a `3 x 2` mini-table. Press **Run** underneath to confirm the same transformation in R.

::widget nest-unnest {"cols":["buoy","hour","wave_m"],"rows":[["North","06:00",1.2],["North","12:00",1.8],["North","18:00",1.5],["Harbor","06:00",0.4],["Harbor","12:00",0.7],["Point","06:00",2.1],["Point","12:00",2.9],["Point","18:00",2.4]],"nestBy":"buoy","listCol":"data"}

Notice the pattern inside `nest(data = c(hour, wave_m))`: you name the new list-column (`data`) and list the columns to pack inside it (`hour` and `wave_m`). Every column you leave out (`buoy`) stays visible on the outside as the grouping key.

=== step === quiz
## Check the shape of a nested table

After running `buoy_log |> nest(data = c(hour, wave_m))` on `buoy_log` (8 rows, 3 columns: `North` and `Point` have 3 readings each, `Harbor` has 2), select EVERY statement that is true.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! Three unique buoys become 3 rows, two columns remain (buoy and data), and Harbor holds a 2-row by 2-column mini-table.", "no":"Count one row per unique buoy (North, Harbor, Point), two columns in total (buoy and data), and remember each mini-table holds only the nested columns (hour and wave_m) for that buoy's readings."}
- The nested table has 3 rows, one for each buoy.
- The nested table still has 8 rows, just grouped together.
- The nested table has 2 columns: `buoy` and `data`.
- `Harbor`'s cell inside `data` is a mini-table with 2 rows and 2 columns (`hour` and `wave_m`).
::hint Count the distinct buoy names (`North`, `Harbor`, `Point`).
::hint `buoy` stays outside `data`, so only `hour` and `wave_m` go inside each mini-table.

=== step === concept
## Mapping over a list-column with mutate() and map_dbl()

Now that `data` is a list-column of 3 mini-tables, you already know how to visit every element of a list: `map_dbl()`! Inside `dplyr::mutate()`, `map_dbl(data, ...)` passes each buoy's mini-table (`tbl`) to your function one at a time and stores the single returned number in a brand-new column.

```r
# Compute one numeric wave swing per buoy inside the nested table
library(dplyr)
library(tidyr)
library(purrr)
library(tibble)

buoy_log <- tibble(
  buoy = c("North", "North", "North", "Harbor", "Harbor", "Point", "Point", "Point"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "06:00", "12:00", "18:00"),
  wave_m = c(1.2, 1.8, 1.5, 0.4, 0.7, 2.1, 2.9, 2.4)
)

buoy_nested <- buoy_log |>
  nest(data = c(hour, wave_m))

buoy_nested |>
  mutate(swing_m = map_dbl(data, function(tbl) max(tbl$wave_m) - min(tbl$wave_m)))
#> # A tibble: 3 × 3
#>   buoy   data             swing_m
#>   <chr>  <list>             <dbl>
#> 1 North  <tibble [3 × 2]>     0.6
#> 2 Harbor <tibble [2 × 2]>     0.3
#> 3 Point  <tibble [3 × 2]>     0.8
```

Look closely at `swing_m`: because `map_dbl()` returns one number per buoy (`North`: `0.6`, `Harbor`: `0.3`, `Point`: `0.8`), `swing_m` is already a regular flat numeric column sitting right beside `data`. You did not need to write a single loop or copy-paste a filter.

=== step === quiz
## Fill in the three-verb pipeline

Complete the sentence describing how to compute one numeric wave swing per buoy without writing separate filters.

::fill-blank {"gate":true, "prompt":"To compute one swing number per buoy, pack each buoy's rows into a list-column with ___, add a new result column with ___, and loop over the mini-tables with ___.", "blanks":["nest()","mutate()","map_dbl()"], "bank":["nest()","mutate()","map_dbl()","unnest()","map_lgl()"], "ok":"Exactly right! nest() creates the list-column, mutate() adds swing_m, and map_dbl() turns each mini-table into one numeric value.", "no":"Think about the order of jobs: pack rows into mini-tables first, create a new column second, and return one double per mini-table third."}
::hint The first blank folds flat rows into mini-tables inside `data`.
::hint The third blank must return a numeric (double) vector, not a logical vector.

=== step === concept
## Returning multiple summary values with map()

When your per-buoy function returns just one number, `map_dbl()` puts it straight into a flat column. What if you want **several summary values** at once, such as `min_m`, `max_m`, and `swing_m` packaged together in a 1-row tibble?

Then you switch from `map_dbl()` to `map()`, because each buoy returns a mini-table (a tibble) rather than a single number. Running `mutate(stats = map(data, summarize_buoy))` adds a second list-column called `stats` right beside `data`.

```r
# Return a 1-row summary tibble per buoy inside a new stats list-column
library(dplyr)
library(tidyr)
library(purrr)
library(tibble)

buoy_log <- tibble(
  buoy = c("North", "North", "North", "Harbor", "Harbor", "Point", "Point", "Point"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "06:00", "12:00", "18:00"),
  wave_m = c(1.2, 1.8, 1.5, 0.4, 0.7, 2.1, 2.9, 2.4)
)

summarize_buoy <- function(tbl) {
  tibble(min_m = min(tbl$wave_m), max_m = max(tbl$wave_m),
         swing_m = max(tbl$wave_m) - min(tbl$wave_m))
}

buoy_stats <- buoy_log |> nest(data = c(hour, wave_m)) |>
  mutate(stats = map(data, summarize_buoy))
buoy_stats
#> # A tibble: 3 × 3
#>   buoy   data             stats
#>   <chr>  <list>           <list>
#> 1 North  <tibble [3 × 2]> <tibble [1 × 3]>
#> 2 Harbor <tibble [2 × 2]> <tibble [1 × 3]>
#> 3 Point  <tibble [3 × 2]> <tibble [1 × 3]>
```

Look at the `<tibble [1 × 3]>` printed inside `stats` for every row: each buoy now holds a 1-row, 3-column summary mini-table (`min_m`, `max_m`, and `swing_m`), tucked neatly into its own cell.

=== step === concept
## Unpacking mini-table results with unnest()

Now `buoy_stats` holds two list-columns: the raw readings in `data` and the 1-row summaries in `stats`. To turn `stats` back into ordinary numeric columns, run `select(buoy, stats) |> unnest(stats)`.

Here `select(buoy, stats)` drops the raw `data` list-column simply to keep the final table tidy (`unnest(stats)` does not require dropping it).

<img src="www/lesson-diagrams/Resilient-and-Nested-Iteration/nest-map-unnest.svg" alt="Four-stage pipeline transforming the 8-row flat buoy table via nest into 3 nested mini-tables, via mutate and map into a stats list-column of 1 by 3 tibbles, and via unnest into a flat 3-row by 4-column summary table" class="lesson-diagram">

```r
# Drop raw data for a tidy output, then flatten stats with unnest()
library(dplyr)
library(tidyr)
library(purrr)
library(tibble)

buoy_log <- tibble(
  buoy = c("North", "North", "North", "Harbor", "Harbor", "Point", "Point", "Point"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "06:00", "12:00", "18:00"),
  wave_m = c(1.2, 1.8, 1.5, 0.4, 0.7, 2.1, 2.9, 2.4)
)

summarize_buoy <- function(tbl) {
  tibble(min_m = min(tbl$wave_m), max_m = max(tbl$wave_m),
         swing_m = max(tbl$wave_m) - min(tbl$wave_m))
}

buoy_stats <- buoy_log |> nest(data = c(hour, wave_m)) |>
  mutate(stats = map(data, summarize_buoy))

buoy_stats |> select(buoy, stats) |> unnest(stats)
#> # A tibble: 3 × 4
#>   buoy   min_m max_m swing_m
#>   <chr>  <dbl> <dbl>   <dbl>
#> 1 North    1.2   1.8     0.6
#> 2 Harbor   0.4   0.7     0.3
#> 3 Point    2.1   2.9     0.8
```

Each row is now completely flat and easy to read: for example, `Point` had a `2.1 m` minimum, a `2.9 m` maximum, and a `0.8 m` wave swing.

=== step === quiz
## Put the nested summary steps in order

Arrange these four steps in the only order where every step has the column it needs before running.

::reorder {"gate":true, "prompt":"Drag the steps into the order that builds and filters the flat buoy summary.", "ok":"You nailed the sequence! data must exist before map() runs, stats must exist before unnest(stats) expands it, and swing_m must be flattened before filtering to swing_m at least 0.5.", "no":"Check which column each step needs: map(data, ...) needs data from nest(), unnest(stats) needs stats from mutate(), and filtering swing_m at least 0.5 needs swing_m exposed by unnest()."}
- Build the `data` list-column with `nest(data = c(hour, wave_m))`
- Compute each buoy's summary tibble using `mutate(stats = map(data, summarize_buoy))`
- Expand the `stats` list-column into flat numeric columns with `unnest(stats)`
- Filter the flat summary table to buoys with `swing_m >= 0.5`
::hint Start with the step that packs `hour` and `wave_m` into `data`.
::hint `swing_m` stays hidden inside `stats` until `unnest(stats)` runs, so filtering must come last.

=== step === concept
## Putting the toolkit side by side

Now that every tool is familiar, here is a quick map connecting the situation in front of you to the right combination of functions:

| Situation | Tool to reach for | What comes back |
| --- | --- | --- |
| One bad item crashes `map_dbl()`, and you only need a safe fallback | `possibly(fn, otherwise = NA_real_)` inside `map_dbl()` | Flat numeric vector with `NA` where errors occurred |
| One bad item crashes `map()`, and you also need a log of what failed and why | `safely(fn)` inside `map()` | List of two-slot lists (`result` and `error`) |
| Grouped table, and each group needs one summary number | `nest()` then `mutate(x = map_dbl(data, fn))` | Nested table with a flat numeric column `x` |
| Grouped table, and each group returns a mini-table of values | `nest()` then `mutate(stats = map(data, fn))` then `select()` and `unnest(stats)` | Flat table with one row per group and the summary columns side by side |

Notice how the second half builds straight on the first: whether your input is a plain list of buoy readings or a list-column of mini-tables, the `map()` family works the exact same way.

=== step === quiz
## Choose the right resilience strategy

Your team monitors 10 buoys every morning. You want each buoy's wave swing as a number, **and** your operations lead wants an email listing every buoy that errored along with its exact error message. Which approach fits best?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly! safely() keeps every healthy answer in result AND preserves each failed buoy's error message so you can build both the numbers and the alert list.", "no":"Think about whether the error message survives. possibly() throws the error message away once it substitutes NA_real_, and nest() does not catch errors."}
- Wrap `wave_swing` with `possibly(wave_swing, otherwise = NA_real_)` inside `map_dbl()`.
- Wrap `wave_swing` with `safely(wave_swing)` inside `map()`, then extract `result` and `error`.
- Run `nest()` and `unnest()` directly on the raw list without any wrapper.
::hint Does `possibly()` save the error text, or discard it?
::hint One wrapper returns a two-slot list containing both the answer and the error object.

=== step === tryit
## Try it: nest, summarize, and unnest two buoys

Finish this pipeline for `bay_log` (6 hourly readings across `Bay` and `Cove`). The helper `peak_summary()` already returns a 1-row tibble containing `min_m` and `max_m`.

Replace the two `____` blanks so that:
- `stats` uses `map()` (not `map_dbl()`) to apply `peak_summary` to each mini-table in `data`.
- The final step expands `stats` into flat `min_m` and `max_m` columns with `unnest()`.

```r
# Nest readings by buoy, summarize each mini-table, and flatten the result
library(dplyr)
library(tidyr)
library(purrr)
library(tibble)

bay_log <- tibble(
  buoy = c("Bay", "Bay", "Bay", "Cove", "Cove", "Cove"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "18:00"),
  wave_m = c(0.8, 1.4, 1.1, 1.9, 2.7, 2.2)
)
peak_summary <- function(tbl) {
  tibble(min_m = min(tbl$wave_m), max_m = max(tbl$wave_m))
}

bay_summary <- bay_log |>
  nest(data = c(hour, wave_m)) |>
  mutate(stats = ____(data, peak_summary)) |>
  select(buoy, stats) |>
  ____(stats)
bay_summary
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bay_summary[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bay_summary[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bay_summary[ \\t]*(?:<-|=)[ \\t]*(?:bay_log(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:tidyr::)?nest[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*data[ \\t\\r\\n]*=[ \\t\\r\\n]*c[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:hour(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*wave_m|wave_m(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*hour)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:dplyr::)?mutate[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:purrr::)?map[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?data(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?peak_summary|\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*peak_summary(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?data)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:dplyr::)?select[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*buoy(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:tidyr::)?unnest[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:cols[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:stats|c[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)])(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)]|[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*bay_log(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:tidyr::)?nest[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*data[ \\t\\r\\n]*=[ \\t\\r\\n]*c[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:hour(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*wave_m|wave_m(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*hour)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:dplyr::)?mutate[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats[ \\t\\r\\n]*=[ \\t\\r\\n]*(?:purrr::)?map[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?data(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*)?peak_summary|\\.f[ \\t\\r\\n]*=[ \\t\\r\\n]*peak_summary(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:\\.x[ \\t\\r\\n]*=[ \\t\\r\\n]*)?data)(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:dplyr::)?select[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*buoy(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*,(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*\\|>(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:tidyr::)?unnest[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*(?:cols[ \\t\\r\\n]*=[ \\t\\r\\n]*)?(?:stats|c[ \\t\\r\\n]*[(](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*stats(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)])(?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)](?:\\s|#[^\\r\\n]*(?:\\r?\\n|$))*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! map() produces a 1-row tibble for each buoy inside stats, and unnest(stats) flattens Bay and Cove into a tidy 2-row, 3-column summary.", "no":"Check both blanks carefully: peak_summary() returns a tibble (not a single number), so use map(data, peak_summary) in mutate(), then flatten with unnest(stats)."}
::hint First blank (`stats`): use `map()` because `peak_summary()` returns a tibble with two columns, not a single number.
::hint Second blank (final pipe step): use `unnest()` to turn the `stats` list-column into flat `min_m` and `max_m` columns.
::solution
```r
# Nest readings by buoy, summarize each mini-table, and flatten the result
library(dplyr)
library(tidyr)
library(purrr)
library(tibble)

bay_log <- tibble(
  buoy = c("Bay", "Bay", "Bay", "Cove", "Cove", "Cove"),
  hour = c("06:00", "12:00", "18:00", "06:00", "12:00", "18:00"),
  wave_m = c(0.8, 1.4, 1.1, 1.9, 2.7, 2.2)
)
peak_summary <- function(tbl) {
  tibble(min_m = min(tbl$wave_m), max_m = max(tbl$wave_m))
}

bay_summary <- bay_log |>
  nest(data = c(hour, wave_m)) |>
  mutate(stats = map(data, peak_summary)) |>
  select(buoy, stats) |>
  unnest(stats)
bay_summary
#> # A tibble: 2 × 3
#>   buoy  min_m max_m
#>   <chr> <dbl> <dbl>
#> 1 Bay     0.8   1.4
#> 2 Cove    1.9   2.7
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [purrr documentation: possibly()](https://purrr.tidyverse.org/reference/possibly.html) for replacing errors with a default fallback value.
- [purrr documentation: safely()](https://purrr.tidyverse.org/reference/safely.html) for capturing both `result` and `error` slots from fallible calls.
- [tidyr documentation: nest() and unnest()](https://tidyr.tidyverse.org/reference/nest.html) for packing and expanding list-columns.
- [R for Data Science (2e): Iteration](https://r4ds.hadley.nz/iteration.html) for broader patterns combining `map()` with data frames and tibbles.

=== step === complete
## You made iteration resilient and group-ready

You can now wrap fallible functions with `possibly()` when a clean fallback value is enough, and with `safely()` when you also need to inspect which items failed and why.

You can also pack grouped rows into a list-column with `nest()`, apply functions to each mini-table with `mutate()` plus `map()` or `map_dbl()`, and flatten mini-table summaries back into ordinary columns with `unnest()`.
