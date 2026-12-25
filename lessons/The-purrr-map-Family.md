---
title: "R Foundations Lesson 3: The purrr map Family"
description: "Replace lapply() and vapply() boilerplate with type-safe map(), map2(), pmap(), and walk() helpers from purrr."
catalog_blurb: "Write type-safe iteration across one, two, or many inputs."
track: "foundations"
post_type: LESSON
curriculum_id: "1.6.3"
course_id: "nr-iteration"
course_title: "R Foundations: Iteration"
course_lesson: "3"
course_total: "4"
course_landing: "R-Foundations-Iteration-Course.html"
course_prev: "The-apply-Family.html"
course_next: "Resilient-and-Nested-Iteration.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## The purrr map Family

<img src="www/lesson-scenes/The-purrr-map-Family.webp" alt="Three-bay emerald bike-share docking rack holding two matching bicycles cleanly while a mismatched amber cargo crate jams crooked against the third slot" class="lesson-scene-img">

Every Monday morning you open ride logs from four bike-share stations: Bridge, Harbor, Market, and Park. Each station gives you a vector of trip times in minutes, and you want one clean numeric vector of averages to decide where to send extra bikes.

In base R, `lapply()` hands back a plain list you must unwrap, while `sapply()` guesses the shape and silently flips the whole result to text (turning 16 into `"16"`) if one station reports an offline note. `vapply()` stays safe, yet makes you type a dummy prototype like `numeric(1)` every time.

How do you iterate across stations and guarantee the exact output type every single time?

=== step === concept
## Same Stations, Cleaner Output

Start with a named list holding three sample trip durations (in minutes) for each of our four bike-share stations. `Bridge` averages 16 minutes, `Harbor` averages 26, `Market` averages 12, and `Park` averages 31.

The `purrr` package starts with `map()`, a direct replacement for base R's `lapply()`. Give it a list and a function, and it applies that function to each element, returning a **list** with the same length and the same names.

```r
# Compute each station's mean trip duration as a list
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, 31, 25),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

lapply(rides, mean)
#> $Bridge
#> [1] 16
#>
#> $Harbor
#> [1] 26
#>
#> $Market
#> [1] 12
#>
#> $Park
#> [1] 31
#>

map(rides, mean)
#> $Bridge
#> [1] 16
#>
#> $Harbor
#> [1] 26
#>
#> $Market
#> [1] 12
#>
#> $Park
#> [1] 31
```

Both calls produce the exact same four-element list. On its own, `map()` is clean and predictable, though you still cannot pass a list straight into `mean()` or subtraction without flattening it first.

=== step === concept
## Flatten Immediately with map_dbl()

Instead of unwrapping a list afterward, swap `map()` for `map_dbl()` to get a flat numeric vector in one step.

```r
# Flatten the four station lists into one named double vector
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, 31, 25),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

map_dbl(rides, mean)
#> Bridge Harbor Market   Park 
#>     16     26     12     31
```

`Bridge` averages 16 minutes, `Harbor` averages 26, `Market` averages 12, and `Park` averages 31, all stored side by side in one flat named numeric vector (`double` means decimal-capable numbers in R).

**The function suffix declares the exact output type**, and it insists on one value per input element. Bare `map()` keeps a list where any type or length fits, while each typed suffix locks down a specific flat vector.

=== step === concept
## Text, Logical, and Integer Suffixes

Other typed suffixes follow the exact same rule:

- `map_chr()` returns a character vector of text strings.
- `map_lgl()` returns a logical vector of `TRUE` and `FALSE` values.
- `map_int()` exists as a cousin when you specifically need whole integers.

In the first call below, `paste0()` glues each station's average directly onto `" min"` with no extra separator (for example, turning `16` into `"16 min"`). The second call checks whether each station's average exceeds `20` minutes.

```r
# Return text labels with map_chr() and TRUE/FALSE flags with map_lgl()
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, 31, 25),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

map_chr(rides, function(x) paste0(mean(x), " min"))
#>   Bridge   Harbor   Market     Park 
#> "16 min" "26 min" "12 min" "31 min"

map_lgl(rides, function(x) mean(x) > 20)
#> Bridge Harbor Market   Park 
#>  FALSE   TRUE  FALSE   TRUE
```

`map_chr()` formats every average as a readable label, while `map_lgl()` returns `FALSE TRUE FALSE TRUE`, flagging `Harbor` (26 min) and `Park` (31 min) as the two stations exceeding 20 minutes. No `numeric(1)` dummy argument, no guessing, and the station names stay attached automatically.

<img src="www/lesson-diagrams/The-purrr-map-Family/map-suffix-contracts.svg" alt="Diagram showing the same four station inputs flowing into map returning a list, map_dbl returning a double vector, map_chr returning a character vector, and map_lgl returning a logical vector" class="lesson-diagram">

=== step === quiz
## Predict the Output Shape

Before running the expression below, predict both the **type** and the **values** it returns.

::predict {"correct":2, "gate":true, "code":"map_lgl(list(Bridge = 16, Harbor = 26, Market = 12), function(x) x > 20)", "ok":"Right! map_lgl() always returns a logical vector with one TRUE or FALSE per station, keeping the names attached.", "no":"Look at the suffix on map_lgl(). Unlike map(), it flattens the output into a single logical vector of TRUE and FALSE values."}
- A list containing `FALSE`, `TRUE`, and `FALSE`
- A named logical vector: `FALSE`, `TRUE`, `FALSE`
- A named numeric vector: `0`, `1`, `0`
::hint The `_lgl` suffix stands for logical (`TRUE` or `FALSE`), not a list and not numeric codes.
::hint Remember that typed map helpers always return a flat atomic vector rather than a list.

=== step === concept
## Passing Extra Arguments Safely

Real bike-share sensors drop readings now and then. Suppose `Harbor` logs `NA` for one ride, turning its vector into `c(22, NA, 30)`. Calling `map_dbl(rides, mean)` returns `NA` for `Harbor` because `mean()` defaults to `na.rm = FALSE`.

To pass `na.rm = TRUE`, wrap the call inside an inline anonymous function: `function(x) mean(x, na.rm = TRUE)`.

Older R code often wrote `map_dbl(rides, mean, na.rm = TRUE)`, forwarding extra arguments after the function name. Modern `purrr` (version 1.0 and later) recommends against that shortcut because it blurs which function owns each argument and makes error messages harder to read.

```r
# Compare default mean() against an inline function(x) wrapper
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, NA, 30),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

map_dbl(rides, mean)
#> Bridge Harbor Market   Park 
#>     16     NA     12     31

rides |> map_dbl(function(x) mean(x, na.rm = TRUE))
#> Bridge Harbor Market   Park 
#>     16     26     12     31
```

With `na.rm = TRUE` inside `function(x)`, `Harbor` recovers from `NA` to `26` (the average of `22` and `30`), while `Bridge` (`16`), `Market` (`12`), and `Park` (`31`) stay unchanged.

Writing `function(x)` makes the input explicit, works cleanly with the native pipe `|>`, and keeps every option right next to the function that uses it.

=== step === quiz
## Match Each Suffix to Its Output

Match each `purrr` function to the exact output container it guarantees.

::match {"gate":true, "prompt":"Pair each helper with the exact type it returns.", "pairs":[["map()","A list of any item types or lengths"],["map_dbl()","A numeric double vector"],["map_chr()","A character text vector"],["map_lgl()","A logical TRUE or FALSE vector"]],"ok":"All four suffixes matched. Reading the suffix tells you the return type before you even run the code.", "no":"Focus on the three-letter suffix after the underscore: dbl means double numbers, chr means character text, lgl means logical values, and no suffix means a list."}
::hint Read the three letters after the underscore as an abbreviation of an R atomic vector type.
::hint Only bare `map()` allows elements of mixed types or lengths inside a list.

=== step === concept
## Fail Loudly on the Wrong Type

Now test the exact failure from our opening scenario. Suppose `Market` sends the text alert `"offline"` instead of ride durations.

`sapply()` quietly turns the entire result into text, converting `16` into `"16"`:

```r
# sapply() silently turns Bridge's 16 into text when Market reports "offline"
bad_rides <- list(Bridge = c(14, 18, 16), Market = "offline")

sapply(bad_rides, function(x) if (is.numeric(x)) mean(x) else x)
#>    Bridge    Market 
#>      "16" "offline"
```

Now run the same check with `map_dbl()`. Instead of quietly flipping `16` into `"16"`, it refuses to guess, stops right away, and points straight at index `2` (`Market`):

```r-static
# map_dbl() stops right at Market instead of coercing 16 to text
map_dbl(bad_rides, function(x) if (is.numeric(x)) mean(x) else x)
# Error in `map_dbl()`:
# i In index: 2.
# i With name: Market.
# Caused by error:
# ! Can't coerce from a string to a double.
```

Errors appear at the exact station that broke the type contract instead of silently ruining a calculation three scripts later.

=== step === concept
## Fail Loudly on the Wrong Length

Every typed helper also enforces a strict length rule: **length 1 per input item**. Call `range()` on a station's rides and you get two numbers back, the shortest and longest trip:

```r
# range() returns two numbers (shortest and longest ride), not one
range(c(14, 18))
#> [1] 14 18
```

Because `range()` returns two numbers per station, `map_dbl()` refuses to squeeze both values into a single slot and stops immediately at index `1` (`Bridge`):

```r-static
# map_dbl() requires length 1 per station and stops at index 1 (Bridge)
map_dbl(list(Bridge = c(14, 18), Harbor = c(22, 30)), range)
# Error in `map_dbl()`:
# i In index: 1.
# i With name: Bridge.
# Caused by error:
# ! Result must be length 1, not 2.
```

`Bridge` produced both `14` and `18` minutes instead of one summary number, so `map_dbl()` flagged index `1` (`Bridge`) right away. Whenever you need two numbers per station (such as min and max), switch back to `map()` to hold each pair inside a list.

=== step === quiz
## Spot What Breaks map_dbl()

Suppose `rides` is a named list where every element is a numeric vector of at least two ride times. Select **every** call below that will stop with an error in `map_dbl()`.

::multi-select {"correct":[2,3], "gate":true, "ok":"Correct! range() returns 2 values per station and returning offline produces text, so map_dbl() rejects both immediately. mean() and max() minus min() each return a single double.", "no":"Check both parts of the map_dbl() contract: every station must return a numeric double value AND must have length 1."}
- `map_dbl(rides, mean)`
- `map_dbl(rides, range)`
- `map_dbl(rides, function(x) "offline")`
- `map_dbl(rides, function(x) max(x) - min(x))`
::hint `range()` returns both the minimum and the maximum at once (two numbers, not one).
::hint A typed double vector cannot store a text string alongside numeric values.

=== step === tryit
## Try It: Compute Station Averages

Complete `avg_mins` using `map_dbl()` and an inline `function(x)` wrapper around `mean()` so the missing value in `Harbor` is dropped and all four station averages return as a named double vector.

```r
# Compute one average ride time per station, dropping missing GPS pings
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, NA, 30),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

avg_mins <- map_dbl(____, ____)
avg_mins
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_mins[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_mins[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_mins[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:purrr::)?map_dbl\\s*[(]\\s*(?:\\.x[ \\t]*=[ \\t]*)?rides\\s*,\\s*|rides[ \\t]*\\|>\\s*(?:purrr::)?map_dbl\\s*[(]\\s*)(?:\\.f[ \\t]*=[ \\t]*)?function\\s*[(]\\s*([A-Za-z.][\\w.]*)\\s*[)]\\s*(?:[{]\\s*(?:base::)?mean\\s*[(]\\s*(?:(?:x[ \\t]*=[ \\t]*)?\\1\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)\\s*,\\s*(?:x[ \\t]*=[ \\t]*)?\\1)\\s*[)]\\s*[}]|(?:base::)?mean\\s*[(]\\s*(?:(?:x[ \\t]*=[ \\t]*)?\\1\\s*,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)\\s*,\\s*(?:x[ \\t]*=[ \\t]*)?\\1)\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! map_dbl() drops the NA inside Harbor via function(x) and returns a clean named double vector: 16, 26, 12, 31.", "no":"Use map_dbl() with rides as the first input and function(x) mean(x, na.rm = TRUE) as the second input (avoid passing na.rm = TRUE outside function(x))."}
::hint First blank (rides): pass the list name `rides`.
::hint Second blank (function): write `function(x) mean(x, na.rm = TRUE)` to drop missing values safely.
::solution
```r
# Compute one average ride time per station, dropping missing GPS pings
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, NA, 30),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)

avg_mins <- map_dbl(rides, function(x) mean(x, na.rm = TRUE))
avg_mins
```

=== step === widget
## Explore the Station Averages

Here are the four station averages your `map_dbl()` call just produced (`Bridge`: 16 min, `Harbor`: 26 min, `Market`: 12 min, `Park`: 31 min). Notice that `Park` averages more than double `Market`'s ride time.

The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the four station bars or dots; you do not need ggplot2 for this lesson.

::widget chart-plotter {"data":[{"x":"Bridge","y":16},{"x":"Harbor","y":26},{"x":"Market","y":12},{"x":"Park","y":31}],"geoms":["bar","point"],"x":"station","y":"avg_mins","code":{"bar":"ggplot(df, aes(station, avg_mins)) + geom_col()","point":"ggplot(df, aes(station, avg_mins)) + geom_point()"}}

Toggle between `bar` and `point` to compare the two views: bars anchor each station's height from zero, while points highlight the wide gap between `Market` (`12` min) and `Park` (`31` min). Press Run to render the chart directly in R.

=== step === quiz
## Estimate the Network Average

Now that `avg_mins` is a flat double vector (`16`, `26`, `12`, and `31` minutes), `mean(avg_mins)` works directly. Drag the slider to estimate the simple average across all four stations.

::slider-guess {"gate":true, "min":10, "max":35, "step":0.25, "start":15, "answer":21.25, "tol":1.0, "label":"Average of 16, 26, 12, and 31", "unit":" min", "ok":"Spot on! (16 + 26 + 12 + 31) / 4 = 85 / 4 = 21.25 minutes. Because avg_mins is a true double vector, mean(avg_mins) works directly.", "no":"Add the four station averages (16 + 26 + 12 + 31 = 85) and divide by 4 stations."}
::hint Sum the two lower stations (16 + 12 = 28) and the two higher stations (26 + 31 = 57), then combine them.
::hint Divide 85 by 4 to find the exact station average.

=== step === concept
## Two Inputs in Lockstep: map2()

So far every function received one input per step. What if you also have a vector of station **target** ride times (`c(15, 25, 15, 30)` minutes) and want to measure how far each station sits above or below its own target?

Once values sit in plain numeric vectors (such as `avg_mins - targets` or `targets - 5`), R already handles element-by-element math automatically without `purrr`.

Reach for `map2()` and its typed variants (`map2_dbl()`, `map2_chr()`, `map2_lgl()`) when at least one input is a list, since R cannot compute `rides - targets`. It also fits whenever you pair two equal-length inputs inside a custom function.

```r
# Compare each station's mean ride time against its own target
library(purrr)

rides <- list(
  Bridge = c(14, 18, 16),
  Harbor = c(22, NA, 30),
  Market = c(9, 12, 15),
  Park = c(28, 34, 31)
)
targets <- c(15, 25, 15, 30)

map2_dbl(rides, targets, function(r, t) mean(r, na.rm = TRUE) - t)
#> Bridge Harbor Market   Park 
#>      1      1     -3      1
```

`map2_dbl()` pairs each station's ride vector (`r`) with its matching target (`t`) in order: `Bridge` (`16` vs `15`), `Harbor` (`26` vs `25`), and `Park` (`31` vs `30`) each run `1` minute over target, while `Market` (`12` vs `15`) runs `3` minutes under (`-3`).

=== step === concept
## Strict Length Matching in map2()

Just like the type contract, `map2()` checks input lengths strictly. Both inputs must share the same length, or one input may have length 1 (for example, one shared target repeated across all four stations).

When `purrr` talks about **recycling**, it means repeating a shorter input to match a longer one. It allows recycling only from length 1, so pairing 4 items with 3 items stops loudly right away:

```r-static
# map2_dbl() refuses to pair a 4-item vector with a 3-item vector
map2_dbl(1:4, 1:3, function(a, b) a + b)
# Error in `map2_dbl()`:
# ! Can't recycle `.x` (size 4) to match `.y` (size 3).
```

In that error message, `.x` refers to the first input (`1:4`, length 4) and `.y` refers to the second input (`1:3`, length 3). Stopping immediately prevents silent misalignment where an earlier value gets reused for a fourth station by mistake.

=== step === quiz
## Complete the Lockstep Call

Fill in the blanks to summarize the rule for two-input typed iteration.

::fill-blank {"gate":true, "prompt":"To pair two equal-length inputs and guarantee a numeric double result, call ___ and pass an inline ___ that takes two arguments.", "blanks":["map2_dbl","function"], "bank":["map2_dbl","function","map_dbl","vector"], "ok":"Exactly right! map2_dbl() walks both inputs together and feeds each pair into your two-argument function.", "no":"Look for the two-input helper ending in _dbl, paired with the keyword used to write an inline callable taking two arguments."}
::hint The first slot needs the helper designed for two inputs and a double vector output.
::hint The second slot names the inline callable you pass to combine each pair of elements.

=== step === concept
## Three or More Inputs: pmap()

Now shift from ride-time vectors to a 3-column dock-count `dispatch` table for the same four stations (`station`, `bikes`, `docks`). You do not need a `map3()` or `map4()`: remember that an R data frame is a named list of equal-length columns.

`pmap()` (and typed variants like `pmap_chr()` and `pmap_dbl()`) walks across any number of parallel columns one row at a time. When you pass a data frame, `pmap_chr()` matches each **column name** directly to the matching parameter name inside your anonymous function.

```r
# Format one dispatch line per row from a 3-column data frame
library(purrr)

dispatch <- data.frame(
  station = c("Bridge", "Harbor", "Market", "Park"),
  bikes = c(18, 6, 15, 4),
  docks = c(20, 20, 25, 16)
)

pmap_chr(dispatch, function(station, bikes, docks) {
  paste0(station, ": ", bikes, " of ", docks, " full (", docks - bikes, " open)")
})
#> [1] "Bridge: 18 of 20 full (2 open)"  "Harbor: 6 of 20 full (14 open)" 
#> [3] "Market: 15 of 25 full (10 open)" "Park: 4 of 16 full (12 open)"
```

Right away you can read the dock balance: `Bridge` has only `2 open` docks left (`18` of `20` full), `Market` has `10 open`, `Park` has `12 open`, and `Harbor` has the most room with `14 open` docks.

Because parameter names match column names, the code reads like plain English and scales cleanly from 3 columns to 10 without guessing argument positions.

=== step === tryit
## Try It: Build Dispatch Labels with pmap_chr()

Use `pmap_chr()` over `dispatch` with an anonymous function `function(station, bikes, docks)` and `paste0()` to subtract docked bikes from total docks and build labels formatted like `"Bridge: 2 open"`.

```r
# Build one open-dock label per row, such as "Bridge: 2 open"
library(purrr)

dispatch <- data.frame(
  station = c("Bridge", "Harbor", "Market", "Park"),
  bikes = c(18, 6, 15, 4),
  docks = c(20, 20, 25, 16)
)

labels <- pmap_chr(____, function(station, bikes, docks) ____)
labels
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*labels[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*labels[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*labels[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:purrr::)?pmap_chr\\s*[(]\\s*(?:\\.l[ \\t]*=[ \\t]*)?dispatch\\s*,\\s*|dispatch[ \\t]*\\|>\\s*(?:purrr::)?pmap_chr\\s*[(]\\s*)(?:\\.f[ \\t]*=[ \\t]*)?function\\s*[(]\\s*station\\s*,\\s*bikes\\s*,\\s*docks\\s*[)]\\s*(?:[{]\\s*(?:(?:base::)?paste0\\s*[(]\\s*station\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')\\s*[)]|(?:base::)?paste\\s*[(]\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*station\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|station\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|(?:\": \"|': ')\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:\" open\"|' open')|(?:\" open\"|' open')\\s*,\\s*sep[ \\t]*=[ \\t]*(?:\"\"|'')))))\\s*[)])\\s*[}]|(?:(?:base::)?paste0\\s*[(]\\s*station\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')\\s*[)]|(?:base::)?paste\\s*[(]\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*station\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|station\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:\": \"|': ')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|(?:\": \"|': ')\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:\" open\"|' open')|(?:docks[ \\t]*-[ \\t]*bikes|[(][ \\t]*docks[ \\t]*-[ \\t]*bikes[ \\t]*[)])\\s*,\\s*(?:sep[ \\t]*=[ \\t]*(?:\"\"|'')\\s*,\\s*(?:\" open\"|' open')|(?:\" open\"|' open')\\s*,\\s*sep[ \\t]*=[ \\t]*(?:\"\"|'')))))\\s*[)]))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! pmap_chr() matches station, bikes, and docks by name and returns a clean 4-element character vector of open-dock counts.", "no":"Check both blanks: pass dispatch first, then use paste0() with station, \": \", docks minus bikes, and \" open\"."}
::hint First blank (dispatch): pass the data frame `dispatch`.
::hint Second blank (body): combine `station`, `": "`, `docks - bikes`, and `" open"` inside `paste0()` so open docks equals total docks minus docked bikes.
::solution
```r
# Build one open-dock label per row, such as "Bridge: 2 open"
library(purrr)

dispatch <- data.frame(
  station = c("Bridge", "Harbor", "Market", "Park"),
  bikes = c(18, 6, 15, 4),
  docks = c(20, 20, 25, 16)
)

labels <- pmap_chr(dispatch, function(station, bikes, docks) paste0(station, ": ", docks - bikes, " open"))
labels
```

=== step === concept
## Iterate for Side Effects: walk()

Sometimes you do not want a new vector or list back at all. You just want each station's label printed to the console, logged as a message, or written out to a file.

`cat()` prints text to the console and returns `NULL`, so calling `map()` around it dumps a noisy list of `NULL` values below your output. `walk()` runs the function purely for its **side effect**, prints zero `NULL` clutter, and **returns the original input invisibly** (without printing it automatically) so you can keep piping.

Its siblings `walk2()` and `pwalk()` follow the same pattern for two or more parallel inputs. Below, `cat(msg, "\n", sep = "")` prints each label cleanly: `"\n"` starts a new line after each station, and `sep = ""` prints without inserting extra spaces.

```r
# Compare map() NULL clutter against clean side-effect printing with walk()
library(purrr)

dispatch <- data.frame(
  station = c("Bridge", "Harbor", "Market", "Park"),
  bikes = c(18, 6, 15, 4),
  docks = c(20, 20, 25, 16)
)
labels <- pmap_chr(dispatch, function(station, bikes, docks) paste0(station, ": ", docks - bikes, " open"))

map(labels, function(msg) cat(msg, "\n", sep = ""))
#> Bridge: 2 open
#> Harbor: 14 open
#> Market: 10 open
#> Park: 12 open
#> [[1]]
#> NULL
#>
#> [[2]]
#> NULL
#>
#> [[3]]
#> NULL
#>
#> [[4]]
#> NULL
#>

out <- walk(labels, function(msg) cat(msg, "\n", sep = ""))
#> Bridge: 2 open
#> Harbor: 14 open
#> Market: 10 open
#> Park: 12 open

identical(out, labels)
#> [1] TRUE
```

`identical(out, labels)` returns `TRUE`, proving `walk()` returned the original four labels untouched with zero `NULL` clutter. Save `map()` and its typed siblings for transforming data into values; reach for `walk()`, `walk2()`, or `pwalk()` whenever the action itself is the point.

=== step === quiz
## Choose the Right Iteration Helper

You already have the character vector `labels`, and you want to print one alert line per station to the console without seeing a list of `NULL` entries afterward. Which function fits best?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes! walk() runs cat() purely for its side effect, leaves zero NULL clutter behind, and returns labels invisibly.", "no":"Look for the helper built specifically for side effects like printing or saving files rather than returning a transformed vector or list."}
- `map_chr()`
- `walk()`
- `pmap_dbl()`
- `map()`
::hint Printing with `cat()` returns `NULL`, so any helper that collects return values either errors or prints `NULL` clutter.
::hint Remember the sibling designed to return its original input invisibly.

=== step === quiz
## Order the Iteration Pipeline

Put these four steps in the exact order needed to go from raw station ride vectors to clean console alerts.

::reorder {"gate":true, "prompt":"Arrange the workflow from start to finish.", "ok":"Clean pipeline! Each step feeds the exact object the next step expects, ending with side-effect printing via walk().", "no":"Trace what each step needs as input: raw station vectors feed map_dbl() for avg_mins, that table feeds pmap_chr() to produce labels, and labels get printed last."}
- Create the named list `rides` of station ride vectors (keeping missing pings as `NA`).
- Compute one average per station (`avg_mins`) with `map_dbl()` and `function(x) mean(x, na.rm = TRUE)`.
- Combine `station`, `avg_mins`, and `targets` in a summary data frame and format alert labels with `pmap_chr()`.
- Print each formatted alert line with `walk()` so no `NULL` list clutters the console.
::hint Start with the raw station vectors and compute `avg_mins` before building the alert table.
::hint `walk()` runs last on the formatted character alerts produced by `pmap_chr()`.

=== step === concept
## Choosing from the purrr Family

Keep this quick map handy whenever you replace a `for` loop or base R `apply` call:

<img src="www/lesson-diagrams/The-purrr-map-Family/map-arity-lanes.svg" alt="Swimlane diagram comparing one-input map, two-input lockstep map2, multi-column row-by-row pmap, and side-effect-only walk returning the original input invisibly" class="lesson-diagram">

| Function | Inputs | Guaranteed Output | Base R Equivalent |
| --- | --- | --- | --- |
| `map()` | 1 list or vector | list (same length) | `lapply()` |
| `map_dbl()`, `map_chr()`, `map_lgl()`, `map_int()` | 1 list or vector | atomic vector (length 1 per item) | `vapply()` |
| `map2()`, `map2_dbl()`, `map2_chr()`, `map2_lgl()` | 2 inputs (equal length, or length 1) | list or typed vector | 2-input `for` loop |
| `pmap()`, `pmap_dbl()`, `pmap_chr()`, `pmap_lgl()` | data frame or list of columns | list or typed vector | multi-input `for` loop |
| `walk()`, `walk2()`, `pwalk()` | 1, 2, or 3+ inputs | original first input (invisible) | side-effect `for` loop |

Two habits make your code match modern `purrr`: declare the output type in the suffix instead of hoping `sapply()` guesses right, and wrap extra arguments inside `function(x)` rather than passing them after the function name.

Next in this course, Lesson 4 tackles what happens when one broken input should be caught and skipped instead of stopping the whole run, and how to store grouped data frames cleanly inside list-columns.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [purrr reference: map(), map_lgl(), map_int(), map_dbl(), map_chr()](https://purrr.tidyverse.org/reference/map.html)
- [purrr reference: map2() and pmap() for parallel inputs](https://purrr.tidyverse.org/reference/map2.html)
- [R for Data Science (2e), Chapter 26: Iteration](https://r4ds.hadley.nz/iteration)
- [Tidyverse blog: purrr 1.0.0 release notes](https://www.tidyverse.org/blog/2022/12/purrr-1-0-0/)

=== step === complete
## You Know the purrr map Family

You replaced `lapply()` and `vapply()` boilerplate with `purrr::map()` and its typed siblings (`map_dbl()`, `map_chr()`, `map_lgl()`), using inline `function(x)` wrappers to pass extra arguments safely, while the suffix catches wrong types or lengths immediately.

You also paired two parallel inputs with `map2_dbl()`, walked a multi-column dispatch table by name with `pmap_chr()`, and printed station alerts without `NULL` clutter using `walk()`.
