---
title: "R Foundations Lesson 1: Why Vectorization Beats Loops"
description: "Learn why whole-vector R operations beat element-by-element for loops, how to avoid the grow-with-c() trap with pre-allocation, and when a stateful for loop still wins."
keywords: "R vectorization, R for loop vs vectorized, pre-allocation numeric(n), ifelse, rowSums, colMeans, cumsum, grow vector c()"
mathjax: false
webr: true
curriculum_id: "1.6.1"
post_type: "LESSON"
course_id: "nr-iteration"
course_title: "R Foundations: Iteration"
course_lesson: "1"
course_total: "4"
course_landing: "R-Foundations-Iteration-Course.html"
course_next: "The-apply-Family.html"
course_prev: ""
lesson_access: "free"
track: "foundations"
catalog_blurb: "Replace slow R loops with fast whole-vector code and pre-allocate safely."
target_minutes: "13"
---

=== step === cover
## Why Vectorization Beats Loops

<img src="www/lesson-scenes/Why-Vectorization-Beats-Loops.webp" alt="One lone solar panel wrapped in an amber looping arrow contrasted with four solar panels on a rail crossed simultaneously by a single emerald arrow" class="lesson-scene-img">

Picture running the monitoring desk for a city solar microgrid with 4,000 rooftop panels reporting hourly kilowatt-hour readings.

Your script loops over each panel one by one to multiply output by the $0.20 credit rate, and it appends every answer onto a growing vector with `c()`. On four panels it finishes instantly. At full neighborhood scale it stalls because R repeats checks and recopies the whole result over and over.

How do you push that repetitive work down into R's fast built-in engine, and when is a `for` loop still the right tool?

=== step === concept
## One Calculation on Every Panel

Start with just four rooftop panels producing `10`, `15`, `25`, and `5` kilowatt-hours (kWh) at a credit rate of `$0.20` per kWh.

Compare a familiar `for` loop against multiplying the entire vector directly (we will unpack the `c()` appending trap shortly). Here `numeric(length(kwh))` creates four `0` slots to hold the loop's results, and `seq_along(kwh)` generates the positions `1, 2, 3, 4`.

```r
# Multiply four panel readings by $0.20 using a loop vs whole-vector math
kwh <- c(10, 15, 25, 5)
rate <- 0.20

credits_loop <- numeric(length(kwh))
for (i in seq_along(kwh)) {
  credits_loop[i] <- kwh[i] * rate
}

credits_vec <- kwh * rate
credits_loop
#> [1] 2 3 5 1
credits_vec
#> [1] 2 3 5 1
```

Both produce the exact same `$2`, `$3`, `$5`, and `$1` in solar credits (`2 3 5 1`). Applying one operation across an entire vector at once instead of stepping through elements in an R loop is called **vectorization**.

=== step === concept
## Why Whole Vectors Are Faster

R is an interpreted language (it reads and checks each R instruction one step at a time), so every pass inside an R `for` loop pays a small bookkeeping tax. R checks the type of `kwh[i]`, looks up the `*` operator, updates `i`, and stores the single result, repeating that routine 4,000 separate times (once per panel).

<img src="www/lesson-diagrams/Why-Vectorization-Beats-Loops/r-loop-vs-c-sweep.svg" alt="Diagram comparing an R-level for loop repeating type checks and operator lookups 4,000 times against vectorized kwh * 0.20 checking types once in R and running a single compiled C loop" class="lesson-diagram">

When you write `kwh * rate`, the loop does not vanish. R checks the types of `kwh` and `rate` **once**, then hands the whole block of numbers to a tight loop written in compiled C code (pre-translated machine code built into R) with no per-element R bookkeeping.

=== step === quiz
## Check: Spot the Faster Path

Why does `kwh * 0.20` run faster than an element-by-element `for` loop across 4,000 solar panels?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. R still loops over all 4,000 values, but type checks happen once and the tight loop runs inside compiled C code.", "no":"Think about what R stops repeating on every iteration when you pass the whole vector instead of indexing one element at a time."}
- It skips multiplying elements that are close to zero.
- It checks types once and runs the loop inside compiled C code.
- It splits the vector across four CPU cores automatically.
- It rounds every reading to a whole integer before multiplying.
::hint Vectorized arithmetic still visits every element; the speedup comes from where that loop runs.

=== step === concept
## Pair Two Equal-Length Vectors

Vectorization is not limited to multiplying a vector by one single number. The same C-level sweep works when pairing two equal-length vectors slot by slot.

Suppose those same four panels (`10`, `15`, `25`, `5` kWh) each have a baseline building draw (`4`, `5`, `10`, `2` kWh). Subtracting the two vectors computes every panel's surplus energy in one call.

```r
# Subtract baseline building draw from each panel's output element by element
kwh <- c(10, 15, 25, 5)
base_kwh <- c(4, 5, 10, 2)
kwh - base_kwh
#> [1]  6 10 15  3
```

R pairs slot 1 with slot 1 (`10 - 4 = 6`), slot 2 with slot 2 (`15 - 5 = 10`), slot 3 with slot 3 (`25 - 10 = 15`), and slot 4 with slot 4 (`5 - 2 = 3`), returning `6`, `10`, `15`, and `3` surplus kWh.

=== step === concept
## Flag Every Panel with ifelse()

Next, the desk needs to flag any panel producing below `12` kWh as `"check"` and everything else as `"ok"`.

A comparison like `kwh < 12` is already vectorized: it tests every reading in one sweep and returns a logical vector of `TRUE` and `FALSE` values. Standard `if (kwh < 12)` only accepts a single `TRUE` or `FALSE` condition and errors on a length-4 vector, so use `ifelse(test, yes, no)` for two-branch choices across an entire vector.

```r
# Flag low-output solar panels without an if/else loop
kwh <- c(10, 15, 25, 5)
kwh < 12
#> [1]  TRUE FALSE FALSE  TRUE
status <- ifelse(kwh < 12, "check", "ok")
status
#> [1] "check" "ok"    "ok"    "check"
```

Every `TRUE` slot pulls `"check"` and every `FALSE` slot pulls `"ok"`, so panels 1 and 4 (`10` and `5` kWh) are flagged `"check"` while panels 2 and 3 (`15` and `25` kWh) are `"ok"`.

=== step === quiz
## Predict: Vectorized Threshold Check

Read the code carefully, paying attention to the strict less-than comparison on `12`. What does it print?

::predict {"correct":3, "gate":true, "code":"ifelse(c(8, 12, 20, 6) < 12, \"low\", \"ok\")", "ok":"Correct. Only 8 and 6 are strictly below 12, so position 2 evaluates to FALSE and returns \"ok\".", "no":"Check each value against strictly below 12: is 12 less than 12, or equal to 12?"}
- "low"
- "low" "low" "ok" "low"
- "low" "ok" "ok" "low"
- TRUE FALSE FALSE TRUE
::hint Evaluate c(8, 12, 20, 6) below 12 element by element first, then substitute "low" for TRUE and "ok" for FALSE.

=== step === concept
## Summarize Grids with rowSums() and colMeans()

So far every example used a single one-dimensional vector; now move to a two-dimensional table (a matrix). Across four midday hours, the monitoring desk arranges **3 rooftop panels** (rows) across **4 hours** (columns) in a matrix named `grid`.

Instead of writing nested `for` loops to walk every row and column, base R gives you compiled C summary helpers: `rowSums()`, `colSums()`, `rowMeans()`, and `colMeans()`.

```r
# Total kWh per panel (rows) and average panel output per hour (columns)
grid <- matrix(
  c(4, 6, 8, 5,
    3, 5, 7, 4,
    2, 4, 6, 3),
  nrow = 3,
  byrow = TRUE
)
rownames(grid) <- c("panel_1", "panel_2", "panel_3")
colnames(grid) <- c("h1", "h2", "h3", "h4")
rowSums(grid)
#> panel_1 panel_2 panel_3
#>      23      19      15
colMeans(grid)
#> h1 h2 h3 h4
#>  3  5  7  4
```

`rowSums(grid)` adds across columns to give each panel's four-hour total (`panel_1` = `23` kWh, `panel_2` = `19`, `panel_3` = `15`), while `colMeans(grid)` averages down rows to give each hour's average panel output (peaking at `7` kWh in `h3` and dipping to `3` kWh in `h1`).

=== step === concept
## Track Running Totals with cumsum()

Sometimes the hourly dashboard needs the running total generated so far from hour 1 through the current hour.

Summing the three panels in each hour of `grid` with `colSums(grid)` gives `9, 15, 21, 12` kWh (`4 + 3 + 2 = 9`, `6 + 5 + 4 = 15`, `8 + 7 + 6 = 21`, and `5 + 4 + 3 = 12`).

Rather than maintaining a running-total variable inside a `for` loop, `cumsum()` computes the entire running total in one compiled C call.

```r
# Running total of microgrid output across four hours
hourly <- c(9, 15, 21, 12)
cumsum(hourly)
#> [1]  9 24 45 57
```

Element 1 is `9`, element 2 is `9 + 15 = 24`, element 3 is `24 + 21 = 45`, and element 4 is `45 + 12 = 57`, matching the combined four-hour total across all three panels (`57` kWh).

=== step === quiz
## Match: Pick the Right Vectorized Tool

::match {"gate":true, "prompt":"Match each microgrid reporting task (panels as rows, hours as columns) to the base R tool that replaces its loop.", "pairs":[["Multiply every panel kWh by 0.20","Whole-vector multiplication"],["Label panels below 12 kWh as check","ifelse()"],["Average across panels for each hour","colMeans()"],["Running total generated hour by hour","cumsum()"]], "ok":"Every match hits the right vectorized tool for its exact shape: whole-vector multiplication, conditional labels, column averages, and cumulative sums.", "no":"Look at the shape of each output: a transformed number, a two-branch label, one average per column, or a growing sum across one vector."}
::hint Remember that columns represent hours in our panel-by-hour grid, so averaging down each column uses colMeans().

=== step === tryit
## Try It: Vectorize the Panel Report

Complete the two blanks using vectorized R expressions (no `for` loop):

- Assign `payout` to `panel_kwh` multiplied by `rate`.
- Assign `alert` using `ifelse()` so panels below `10` kWh get `"check"` and all other panels get `"ok"`.

```r
# Compute panel payouts and flag panels under 10 kWh
panel_kwh <- c(14, 9, 18, 6, 12)
rate <- 0.20
payout <- ____
alert <- ____
payout
alert
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\r?\\n)[^#\\r\\n]*\\bfor[ \\t]*[(])(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\r?\\n)[^#\\r\\n]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*(panel_kwh|rate|payout|alert)[ \\t]*(?:<-|=)(?![=])(?:[^#\\r\\n]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*panel_kwh[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?c\\s*[(]\\s*14(?:\\.0+|L)?\\s*,\\s*9(?:\\.0+|L)?\\s*,\\s*18(?:\\.0+|L)?\\s*,\\s*6(?:\\.0+|L)?\\s*,\\s*12(?:\\.0+|L)?\\s*[)][ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*rate[ \\t]*(?:<-|=)(?![=])[ \\t]*0?\\.20*[ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*payout[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:panel_kwh[ \\t]*\\*[ \\t]*(?:rate|0?\\.20*)|(?:rate|0?\\.20*)[ \\t]*\\*[ \\t]*panel_kwh)|[(][ \\t]*(?:panel_kwh[ \\t]*\\*[ \\t]*(?:rate|0?\\.20*)|(?:rate|0?\\.20*)[ \\t]*\\*[ \\t]*panel_kwh)[ \\t]*[)])[ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*alert[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:(?:(?:panel_kwh\\s*<\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*>\\s*panel_kwh)|[(]\\s*(?:panel_kwh\\s*<\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*>\\s*panel_kwh)\\s*[)])\\s*,\\s*(?:yes\\s*=\\s*)?(?:\"check\"|\\x27check\\x27)\\s*,\\s*(?:no\\s*=\\s*)?(?:\"ok\"|\\x27ok\\x27)|(?:(?:panel_kwh\\s*>=\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*<=\\s*panel_kwh)|[(]\\s*(?:panel_kwh\\s*>=\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*<=\\s*panel_kwh)\\s*[)])\\s*,\\s*(?:yes\\s*=\\s*)?(?:\"ok\"|\\x27ok\\x27)\\s*,\\s*(?:no\\s*=\\s*)?(?:\"check\"|\\x27check\\x27))\\s*[)]|[(]\\s*(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:(?:(?:panel_kwh\\s*<\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*>\\s*panel_kwh)|[(]\\s*(?:panel_kwh\\s*<\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*>\\s*panel_kwh)\\s*[)])\\s*,\\s*(?:yes\\s*=\\s*)?(?:\"check\"|\\x27check\\x27)\\s*,\\s*(?:no\\s*=\\s*)?(?:\"ok\"|\\x27ok\\x27)|(?:(?:panel_kwh\\s*>=\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*<=\\s*panel_kwh)|[(]\\s*(?:panel_kwh\\s*>=\\s*10(?:\\.0+|L)?|10(?:\\.0+|L)?\\s*<=\\s*panel_kwh)\\s*[)])\\s*,\\s*(?:yes\\s*=\\s*)?(?:\"ok\"|\\x27ok\\x27)\\s*,\\s*(?:no\\s*=\\s*)?(?:\"check\"|\\x27check\\x27))\\s*[)]\\s*[)])[ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))[\\s\\S]*$", "gate":true, "ok":"Clean and loop-free: payout scales all five readings at once, and ifelse() flags positions 2 and 4 as \"check\".", "no":"Keep both lines vectorized without a for loop. Multiply panel_kwh by rate for payout, and pass panel_kwh below 10, \"check\", and \"ok\" to ifelse() for alert."}
::hint First blank (payout): multiply the whole vector panel_kwh by rate directly.
::hint Second blank (alert): call ifelse() with test panel_kwh < 10, yes "check", and no "ok".
::solution
```r
# Compute panel payouts and flag panels under 10 kWh
panel_kwh <- c(14, 9, 18, 6, 12)
rate <- 0.20
payout <- panel_kwh * rate
alert <- ifelse(panel_kwh < 10, "check", "ok")
payout
#> [1] 2.8 1.8 3.6 1.2 2.4
alert
#> [1] "ok"    "check" "ok"    "check" "ok"
```

=== step === concept
## The Grow-with-c() Trap

Vectorization removes simple loops, but some tasks still need a `for` loop. When you write one, starting with an empty `out <- c()` and appending with `out <- c(out, val)` triggers a hidden slowdown.

<img src="www/lesson-diagrams/Why-Vectorization-Beats-Loops/grow-vs-preallocate.svg" alt="Memory diagram for four elements comparing c(out, val) copying old elements repeatedly for 10 total writes against numeric(4) allocating once for 4 total writes and zero copies" class="lesson-diagram">

Each `c(out, val)` call allocates a brand-new vector one slot longer and copies every older value over again.

On just 4 panels, growing performs `1 + 2 + 3 + 4 = 10` total element writes (1 on pass 1, 2 on pass 2, 3 on pass 3, and 4 on pass 4), compared with `4` writes when you **pre-allocate** all 4 slots up front with `numeric(4)` (reserving the vector's size once before looping, just like `numeric(length(kwh))` earlier).

That snowball effect is **quadratic copying**: doubling the input roughly quadruples the total element writes (`4` panels take `10` writes, while doubling to `8` panels takes `1 + 2 + ... + 8 = 36` writes, nearly 4 times as many).

=== step === concept
## Watch Element Writes Explode With n

For `n` panels, the triangle sum `1 + 2 + ... + n` equals `n * (n + 1) / 2` total element writes (for `n = 4`, that is `4 * 5 / 2 = 10`), whereas pre-allocating performs exactly `n` writes.

The code below compares exact element writes instead of wall-clock time, which varies across machines, so every number stays identical everywhere.

```r
# Exact element writes: growing with c() vs pre-allocating numeric(n)
n <- c(4, 100, 4000)
grow_writes <- n * (n + 1) / 2
prealloc_writes <- n
data.frame(
  panels = n,
  grow_c = grow_writes,
  preallocated = prealloc_writes,
  ratio = grow_writes / prealloc_writes
)
#>   panels  grow_c preallocated  ratio
#> 1      4      10            4    2.5
#> 2    100    5050          100   50.5
#> 3   4000 8002000         4000 2000.5
```

Growing with `c()` costs `2.5x` the writes at `4` panels, `50.5x` at `100` panels, and `8,002,000` writes (`2,000.5x` the work) at `4,000` panels.

=== step === widget
## Explore: How Fast Element Writes Pile Up

Switch between `bar` and `line` below to see how exact `c(out, val)` element writes accelerate from 20 panels to 100 panels. Notice that doubling panels from `40` to `80` jumps from `820` to `3,240` writes, roughly four times the work.

By comparison, pre-allocating with `numeric(n)` would climb only from `20` to `100` writes, barely above zero on this 0-to-5,050 scale (not plotted here).

The interactive chart below uses `ggplot2` syntax (not required for this lesson): `ggplot(df, aes(...))` maps the five panel counts to the horizontal axis and element writes to the vertical axis, and `+` adds `geom_col()` for bars or `geom_line()` for a connected line.

::widget chart-plotter {"data":[{"x":20,"y":210},{"x":40,"y":820},{"x":60,"y":1830},{"x":80,"y":3240},{"x":100,"y":5050}],"geoms":["bar","line"],"x":"panels","y":"writes"}

=== step === quiz
## Estimate: Element Writes at 10 Panels

If a `for` loop starts empty and grows a vector using `out <- c(out, val)` for `n = 10` panels, how many total element writes does it perform?

::slider-guess {"gate":true, "min":10, "max":100, "step":1, "start":30, "answer":55, "tol":2, "label":"Total writes for n = 10 panels", "unit":" writes", "ok":"Spot on: 10 times 11 divided by 2 equals 55 total element writes just to fill 10 slots.", "no":"Use the triangle sum formula n times (n + 1) divided by 2 with n = 10."}
::hint For n = 4, 1 + 2 + 3 + 4 = 10. Now add 1 through 10 (or compute 10 times 11 divided by 2).

=== step === concept
## Pre-Allocate with numeric(n)

To stop R from recopying old results on every pass, reserve the full output vector **once** before the loop starts, then write each answer into its slot `out[i]`.

Use `numeric(n)` for numbers, `character(n)` for text strings, and `logical(n)` for `TRUE`/`FALSE` flags so the container matches the output type. Reuse the simple `* 0.20` calculation below just to isolate the pre-allocation pattern before tackling a loop you cannot vectorize.

```r
# Pre-allocate output once, then fill each slot by index
kwh <- c(10, 15, 25, 5)
out <- numeric(length(kwh))
for (i in seq_along(kwh)) {
  out[i] <- kwh[i] * 0.20
}
out
#> [1] 2 3 5 1
```

The loop writes `2, 3, 5, 1` into the pre-allocated slots in just 4 writes.

Prefer `seq_along(kwh)` over `1:length(kwh)`. If `kwh` ever arrives empty (length 0), `seq_along(kwh)` cleanly runs zero times, whereas `1:0` counts backwards through two bogus iterations (for `i = 1`, then `i = 0`).

=== step === quiz
## Reorder: Build a Safe Pre-Allocated Loop

::reorder {"gate":true, "prompt":"Put these steps in the right order to build a safe, pre-allocated loop.", "ok":"That sequence reserves memory once, loops safely even on empty input, fills each slot without copying, and finishes with the complete vector.", "no":"Start by reserving the full container before the loop begins, and inspect the result only after the loop finishes."}
- Allocate the full output vector with numeric(length(x))
- Loop over indices with for (i in seq_along(x))
- Compute the new value and write it into out[i]
- Return or inspect the completed out vector
::hint Which line has to exist before out[i] can be written inside the loop?

=== step === concept
## When a for Loop Still Wins

Not every calculation can run all elements independently at once. Imagine the microgrid **battery bank**, which holds between `0` and `100` kWh and starts at `50` kWh.

Each hour brings a net change (`+` surplus charging, `-` evening drain). Any overflow above `100` kWh spills away and is lost forever, and charge cannot drop below `0`.

```r
# Compare plain cumsum() against a clamped stateful battery loop
start_kwh <- 50
net_kwh <- c(35, 30, -40, -70, 20)

naive_level <- start_kwh + cumsum(net_kwh)

battery <- numeric(length(net_kwh))
level <- start_kwh
for (i in seq_along(net_kwh)) {
  level <- min(100, max(0, level + net_kwh[i])) # floor at 0, cap at 100
  battery[i] <- level
}

data.frame(
  hour = seq_along(net_kwh),
  net = net_kwh,
  naive_cumsum = naive_level,
  clamped_loop = battery
)
#>   hour net naive_cumsum clamped_loop
#> 1    1  35           85           85
#> 2    2  30          115          100
#> 3    3 -40           75           60
#> 4    4 -70            5            0
#> 5    5  20           25           20
```

Inside the loop, `max(0, ...)` prevents the battery from dropping below `0`, and `min(100, ...)` caps overflow at `100`.

At hour 2, `cumsum()` reports an impossible `115` kWh instead of `100`, carrying that phantom 15 kWh into hour 3 (`75` instead of `60`). It then hides the hour 4 empty floor (`60 - 70 = -10` clamped to `0`, versus `5` from `cumsum()`).

When hour `i` depends on the adjusted state of hour `i - 1`, a pre-allocated **stateful loop** is the clearest tool.

=== step === quiz
## Check: Pick Every Vectorizable Task

Which of these solar-desk tasks can be vectorized directly without a stateful `for` loop? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Flat conversions and independent threshold flags process every element at once, whereas capped batteries and generator triggers carry adjusted state from hour to hour.", "no":"Ask whether hour i depends on the adjusted outcome of hour i - 1. Independent per-panel work vectorizes; feedback rules need a loop."}
- Convert every panel reading from kWh to dollars using a flat credit rate.
- Track battery charge capped at 100 kWh where overflow is discarded before the next hour.
- Flag every panel below 10 kWh as "check" and the rest as "ok".
- Trigger a backup generator whenever the prior hour ends below 20 kWh, refilling the battery for the next hour.
::hint Two of these four tasks compute each entry using only its own row or element, with no carry-over rule from the prior hour.

=== step === concept
## The Three-Case Decision Rule

Before writing a loop on a new dataset, match the task to the simplest row below.

| Situation | Best Tool | Example |
|---|---|---|
| Every element transforms or compares independently | Whole-vector math or `ifelse()` | `kwh * 0.20`, `ifelse(kwh < 12, "check", "ok")` |
| You need row/column totals, averages, or running sums | Compiled C summary helper | `rowSums(grid)`, `colMeans(grid)`, `cumsum(hourly)` |
| Element `i` depends on the adjusted result of `i - 1` | Pre-allocated `for` loop | `out <- numeric(n)`, then assign `out[i]` |

Reach for compiled helpers first, and whenever a stateful rule requires a `for` loop, reserve the output vector up front.

=== step === quiz
## Complete the Rule

::fill-blank {"gate":true, "prompt":"To avoid recopying old elements inside a loop, ___ the output with ___ instead of growing it with c().", "blanks":["pre-allocate","numeric(n)"], "bank":["pre-allocate","numeric(n)","cumsum(n)","vectorize"], "ok":"Exactly right. Pre-allocating with numeric(n) reserves every slot once so the loop performs n writes instead of quadratic copying.", "no":"Pick the habit that reserves fixed storage before a loop starts and the base R function that creates n zero slots."}
::hint The first blank names what you do before the loop starts; the second blank is the function that creates n numeric zeros.

=== step === tryit
## Try It: Pre-Allocate the Battery Loop

A smaller backup battery holds `0` to `60` kWh and starts at `20` kWh. Complete the two blanks to reserve the full output vector before the loop and store each hour's clamped level by index (do not grow with `c()`).

```r
# Pre-allocate the log and track a 0 to 60 kWh battery
changes <- c(25, 25, -30, -40, 15)
level_log <- ____
cur <- 20
for (i in seq_along(changes)) {
  cur <- min(60, max(0, cur + changes[i]))
  ____ <- cur
}
level_log
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*level_log[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?c[ \\t]*[(])(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\r?\\n)[^#\\r\\n]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*(changes|level_log)[ \\t]*(?:<-|=)(?![=])(?:[^#\\r\\n]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*cur[ \\t]*(?:<-|=)(?![=])(?![ \\t]*(?:(?:20(?:\\.0+|L)?|[(][ \\t]*20(?:\\.0+|L)?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?=$|\\r?\\n|\\}))|(?:(?:min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)]|max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)]|max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?=$|\\r?\\n|\\})))))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*level_log[ \\t]*\\x5B(?![ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:cur|[(][ \\t]*cur[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?=$|\\r?\\n|\\})))[^\\r\\n\\x5D]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*changes[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?c\\s*[(]\\s*25(?:\\.0+|L)?\\s*,\\s*25(?:\\.0+|L)?\\s*,\\s*-30(?:\\.0+|L)?\\s*,\\s*-40(?:\\.0+|L)?\\s*,\\s*15(?:\\.0+|L)?\\s*[)][ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*level_log[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:base::)?numeric[ \\t]*[(][ \\t]*(?:(?:length[ \\t]*=[ \\t]*)?length[ \\t]*[(][ \\t]*changes[ \\t]*[)]|5(?:\\.0+|L)?)[ \\t]*[)]|[(][ \\t]*(?:base::)?numeric[ \\t]*[(][ \\t]*(?:(?:length[ \\t]*=[ \\t]*)?length[ \\t]*[(][ \\t]*changes[ \\t]*[)]|5(?:\\.0+|L)?)[ \\t]*[)][ \\t]*[)])[ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?:[^#\\r\\n]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*for[ \\t]*[(])(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*cur[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:20(?:\\.0+|L)?|[(][ \\t]*20(?:\\.0+|L)?[ \\t]*[)])[ \\t]*(?=(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?:[^#\\r\\n]*;|[^\\r\\n]*\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n]*;)?)[ \\t]*for[ \\t]*[(])(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*seq_along[ \\t]*[(][ \\t]*changes[ \\t]*[)][ \\t]*[)](?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*\\{(?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*cur[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)]|max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)]|max[ \\t]*[(][ \\t]*0(?:\\.0+|L)?[ \\t]*,[ \\t]*min[ \\t]*[(][ \\t]*60(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:cur[ \\t]*\\+[ \\t]*changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|changes[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*\\+[ \\t]*cur)[ \\t]*[)][ \\t]*[)])[ \\t]*[)])(?:;[ \\t]*|[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n(?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*)level_log[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:cur|[(][ \\t]*cur[ \\t]*[)])(?:[ \\t]*;)?[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n(?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*)?[ \\t]*\\})[\\s\\S]*$", "gate":true, "ok":"Well done. You reserved five numeric slots up front and wrote each clamped battery reading (45, 60, 30, 0, 15) straight into its index with zero recopying.", "no":"Reserve space using numeric(length(changes)) for level_log before the loop, then assign cur into level_log[i] inside the loop body."}
::hint First blank (level_log): call numeric(length(changes)) to reserve five zero slots up front.
::hint Second blank (level_log[i]): write cur straight into slot i of level_log.
::solution
```r
# Pre-allocate the log and track a 0 to 60 kWh battery
changes <- c(25, 25, -30, -40, 15)
level_log <- numeric(length(changes))
cur <- 20
for (i in seq_along(changes)) {
  cur <- min(60, max(0, cur + changes[i]))
  level_log[i] <- cur
}
level_log
#> [1] 45 60 30  0 15
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [An Introduction to R (R Core Team)](https://cran.r-project.org/doc/manuals/r-release/R-intro.html)
- [Advanced R, Chapter 24: Improving Performance (Hadley Wickham)](https://adv-r.hadley.nz/perf-improve.html)
- [R Manual: Form Row and Column Sums and Means](https://stat.ethz.ch/R-manual/R-devel/library/base/html/colSums.html)
- [R Manual: Conditional Element Selection (ifelse)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/ifelse.html)

=== step === complete
## Vectorization Over Loops Complete

You can now replace element-by-element loops with whole-vector math, `ifelse()`, and compiled summary helpers (`rowSums()`, `colMeans()`, `cumsum()`). You also saw why growing a vector with `c()` performs quadratic copying, how `numeric(n)` eliminates that waste, and when a stateful `for` loop remains the clearest tool.

Up next: iterating cleanly across lists and matrix margins with the apply family.
