---
title: "R Foundations Lesson 2: Control Flow in R"
description: "Branch cleanly with if, else if, else, and vectorized ifelse(), then repeat tasks safely with for loops, while loops, next, and break in base R."
catalog_blurb: "Choose between code paths and automate repeated steps in R"
post_type: "LESSON"
curriculum_id: "1.3.2"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-programming"
course_title: "R Foundations: Programming"
course_lesson: "2"
course_total: "5"
course_landing: "R-Foundations-Programming-Course.html"
course_prev: "Subsetting-and-Replacement.html"
course_next: "Writing-Functions-in-R.html"
target_minutes: "12"
---

=== step === cover
## Control Flow in R
<img src="www/lesson-scenes/Control-Flow-in-R.webp" alt="A brass Y-shaped garden hose splitter valve open over a dry terracotta pot with one emerald water droplet falling, and closed above a lush emerald tomato seedling" class="lesson-scene-img">

Every morning at a small-town greenhouse, soil sensors report the moisture level of five raised beds. Whenever a bed drops below 30% moisture, your script needs to flag it to water; otherwise, it should skip it.

You write one `if` check and hand it all five readings at once, expecting five quick `"water"` or `"skip"` labels back. Instead, R stops cold and complains that the condition has length greater than 1.

How do you make R choose between code paths and repeat checks safely across every bed?

=== step === concept
## One Choice with if and else

To fix that error, start with a single tomato bed reading: `moisture <- 22` percent. When the reading falls below 30, you want to water the bed; otherwise, you skip it.

An `if` / `else` statement (**conditional branching**) chooses between two code blocks using one single `TRUE` or `FALSE` test inside parentheses `( )`. Curly braces `{ }` wrap the code to run when a branch is chosen.

```r
# Decide whether to water one tomato bed from its moisture reading
moisture <- 22

if (moisture < 30) {
  print("water")
} else {
  print("skip")
}
#> [1] "water"
```

Because `22 < 30` is `TRUE`, R prints `"water"` and ignores the `else` block. If you change `moisture` to `42` and press Run again, R takes the `else` branch and prints `"skip"`. Keep `else` on the same line as the closing brace `}` so R knows the statement continues.

=== step === concept
## Multiple Paths with else if

Two labels are often too coarse for greenhouse work. Suppose you sort one reading into three bands: `"dry"` below 25, `"watch"` from 25 up to (but not including) 45, and `"ok"` at 45 or higher.

Chain extra tests with `else if` (an **else-if chain**). R checks each condition from top to bottom, runs the **first** branch that evaluates to `TRUE`, and skips every branch beneath it.

```r
# Classify one reading into dry, watch, or ok (narrowest check first)
moisture <- 18

if (moisture < 25) {
  print("dry")
} else if (moisture < 45) {
  print("watch")
} else {
  print("ok")
}
#> [1] "dry"
```

Here `18 < 25` is `TRUE` on the first test, so R prints `"dry"` and skips the remaining branches.

Because branch order decides the winner, put your narrowest cutoff first (below 25 before below 45). The final `else` catches anything left over without needing its own condition.

=== step === quiz
## Quick Check: Trace Branch Order

Read the code carefully before choosing what R prints.

::predict {"correct":2, "gate":true, "code":"moisture <- 18\nif (moisture < 45) {\n  print(\"watch\")\n} else if (moisture < 25) {\n  print(\"dry\")\n} else {\n  print(\"ok\")\n}", "ok":"Correct. R checks top to bottom, so 18 below 45 is TRUE first and R stops at watch without ever testing below 25.", "no":"Trace from the very first if line downward: R takes the first TRUE branch and skips every line below it."}
- "dry"
- "watch"
- "ok"
::hint Evaluate moisture below 45 when moisture equals 18.
::hint Once an if branch matches, R never tests the else if lines underneath it.

=== step === concept
## Guard Against Missing Readings First

Greenhouse sensors occasionally drop a reading and send back `NA`. If `moisture` is `NA`, the comparison `moisture < 25` evaluates to `NA` instead of `TRUE` or `FALSE`, and `if` cannot choose a branch with an unknown answer.

```r-static
# Do not run: comparing NA produces NA, so if stops with an error
moisture <- NA
if (moisture < 25) {
  print("dry")
}
# Error in if (moisture < 25) : missing value where TRUE/FALSE needed
```

To prevent that crash, place an `is.na()` check **at the very top** of your chain. When the reading is missing, R catches it right away and never reaches the numeric cutoffs.

```r
# Check is.na() first so a disconnected sensor never crashes if()
moisture <- NA

if (is.na(moisture)) {
  print("check sensor")
} else if (moisture < 25) {
  print("dry")
} else if (moisture < 45) {
  print("watch")
} else {
  print("ok")
}
#> [1] "check sensor"
```

Because `is.na(moisture)` is `TRUE` first, R prints `"check sensor"` and skips the `< 25` and `< 45` tests completely.

=== step === concept
## Why if() Stops on Five Beds

Now check all five greenhouse beds together: `beds <- c(18, 34, 52, 24, 41)`. Remember the length error from the cover slide? The expression `beds < 30` returns **five** logical values, not one, so handing it directly to `if` throws that same error in R.

```r-static
# Do not run: if() only accepts a single TRUE or FALSE
beds <- c(18, 34, 52, 24, 41)
if (beds < 30) {
  print("water")
}
# Error in if (beds < 30) : the condition has length > 1
```

To label all five beds in one step, switch to `ifelse()`. In the diagram below, compare `if` choosing one path for `moisture = 22` on the left against `ifelse()` checking all five values of `beds` and returning five labels on the right.

<img src="www/lesson-diagrams/Control-Flow-in-R/branching-vs-ifelse.svg" alt="Side-by-side diagram comparing if, else if, and else choosing one path for moisture 22 against ifelse checking all five values of beds and returning five labels" class="lesson-diagram">

=== step === concept
## Label Five Beds with ifelse()

Now run `ifelse()` on our five greenhouse beds (`beds <- c(18, 34, 52, 24, 41)`). Print `beds < 30` first so you can see the five `TRUE` and `FALSE` values that `ifelse()` uses to pick each label.

```r
# Compare all five beds and label each one with ifelse()
beds <- c(18, 34, 52, 24, 41)
beds < 30
alerts <- ifelse(beds < 30, "water", "skip")
alerts
#> [1]  TRUE FALSE FALSE  TRUE FALSE
#> [1] "water" "skip"  "skip"  "water" "skip"
```

Printing `beds < 30` exposes the `TRUE`/`FALSE` vector driving `ifelse()`: beds 1 and 4 (`18` and `24`) test `TRUE` and receive `"water"`, while beds 2, 3, and 5 (`34`, `52`, and `41`) test `FALSE` and receive `"skip"`.

In general, `ifelse(test, yes, no)` is **vectorized**: it checks every element of `test` at once and returns a vector of the exact same length, choosing from `yes` wherever `test` is `TRUE` and from `no` wherever `test` is `FALSE`.

=== step === quiz
## Quick Check: Pick the Right Branch Tool

Fill in the three blanks using the word bank.

::fill-blank {"gate":true, "prompt":"For a single sensor reading, use ___. To label all five greenhouse beds in one step, switch to ___. To catch a missing value before comparing numbers, test ___ first.", "blanks":["if","ifelse","is.na"], "bank":["if","ifelse","is.na","length"], "ok":"Spot on. Use if for one TRUE/FALSE decision, ifelse for whole vectors, and is.na first to handle missing readings safely.", "no":"Match each tool to its job: one value, a whole vector, or a missing-value check."}
::hint Which tool only accepts a single TRUE or FALSE?
::hint Vectorized labeling across all five beds uses the function whose name combines if and else.

=== step === concept
## Nested ifelse() for Three Bands

Suppose you want to label all three moisture bands across a whole vector at once: below 25 becomes `"dry"`, 25 up to (but not including) 45 becomes `"watch"`, and 45 or higher becomes `"ok"`. Below, we expand to six beds with a dropped `NA` reading at bed 5, shifting `41` to bed 6.

```r
# Label six beds including a missing reading using nested ifelse()
beds <- c(18, 34, 52, 24, NA, 41)
status <- ifelse(beds < 25, "dry",
          ifelse(beds < 45, "watch", "ok"))
status
#> [1] "dry"   "watch" "ok"    "dry"   NA      "watch"
```

Placing a second `ifelse()` inside the `no` slot of the first one is called **nested branching** with `ifelse()`. Read it from outside to inside: below 25 becomes `"dry"` (beds 1 and 4); otherwise, R checks below 45 for `"watch"` (beds 2 and 6), and assigns `"ok"` to everything left (bed 3 at `52`).

Unlike `if()`, `ifelse()` keeps `NA` as `NA` without throwing an error, so bed 5 stays `NA` in the result. For three or more bands, indentation keeps each level easy to read.

=== step === tryit
## Try It: Flag Dry Beds with ifelse()

You have five morning soil readings stored in `bed_moisture`. Fill in the blank using `ifelse()` so `alerts` holds `"water"` when a reading is below `30` and `"skip"` when it is `30` or higher, then display `alerts`. Keep `bed_moisture` unchanged.

```r
# Label each bed as "water" (below 30) or "skip" (30 or higher)
bed_moisture <- c(12, 36, 28, 49, 19)
alerts <- ____
alerts
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*____)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*bed_moisture[ \\t]*(?:<-|=)[ \\t]*c[ \\t]*[(][ \\t]*12[ \\t]*,[ \\t]*36[ \\t]*,[ \\t]*28[ \\t]*,[ \\t]*49[ \\t]*,[ \\t]*19[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:#[^\\n]*)?\\n?|\\n|#[^\\n]*\\n)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*alerts[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse[ \\t]*[(]\\s*(?:(?:test[ \\t]*=[ \\t]*)?(?:bed_moisture[ \\t]*<[ \\t]*30|30[ \\t]*>[ \\t]*bed_moisture)\\s*,\\s*(?:yes[ \\t]*=[ \\t]*)?(?:\"water\"|\\x27water\\x27)\\s*,\\s*(?:no[ \\t]*=[ \\t]*)?(?:\"skip\"|\\x27skip\\x27)|(?:test[ \\t]*=[ \\t]*)?(?:bed_moisture[ \\t]*>=[ \\t]*30|30[ \\t]*<=[ \\t]*bed_moisture)\\s*,\\s*(?:yes[ \\t]*=[ \\t]*)?(?:\"skip\"|\\x27skip\\x27)\\s*,\\s*(?:no[ \\t]*=[ \\t]*)?(?:\"water\"|\\x27water\\x27))\\s*[)]|[(]\\s*(?:base::)?ifelse[ \\t]*[(]\\s*(?:(?:test[ \\t]*=[ \\t]*)?(?:bed_moisture[ \\t]*<[ \\t]*30|30[ \\t]*>[ \\t]*bed_moisture)\\s*,\\s*(?:yes[ \\t]*=[ \\t]*)?(?:\"water\"|\\x27water\\x27)\\s*,\\s*(?:no[ \\t]*=[ \\t]*)?(?:\"skip\"|\\x27skip\\x27)|(?:test[ \\t]*=[ \\t]*)?(?:bed_moisture[ \\t]*>=[ \\t]*30|30[ \\t]*<=[ \\t]*bed_moisture)\\s*,\\s*(?:yes[ \\t]*=[ \\t]*)?(?:\"skip\"|\\x27skip\\x27)\\s*,\\s*(?:no[ \\t]*=[ \\t]*)?(?:\"water\"|\\x27water\\x27))\\s*[)]\\s*[)])[ \\t]*(?:;[ \\t]*(?:#[^\\n]*)?\\n?|\\n|#[^\\n]*\\n)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*alerts[ \\t]*[)]|alerts)[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$", "gate":true, "ok":"Nice work. ifelse() evaluated all five beds in one call and printed water, skip, water, skip, water.", "no":"Use ifelse() with a condition checking bed_moisture below 30, \"water\" for TRUE, \"skip\" for FALSE, assign it to alerts, and print alerts."}
::hint Pass three arguments to ifelse(): the logical test, the label for TRUE, and the label for FALSE.
::hint Use strictly below 30 (not 30 or below), with "water" second and "skip" third.
::solution
```r
# Label each bed as "water" (below 30) or "skip" (30 or higher)
bed_moisture <- c(12, 36, 28, 49, 19)
alerts <- ifelse(bed_moisture < 30, "water", "skip")
alerts
```

=== step === concept
## Repeating Steps with a for Loop

`ifelse()` works great when you want labels back in one shot, yet sometimes you need to repeat an action one bed at a time, like printing a separate morning log line for each reading in `beds <- c(18, 34, 52, 24, 41)`.

```r
# Print a short moisture summary line for each bed in turn
beds <- c(18, 34, 52, 24, 41)

for (pct in beds) {
  cat("Bed reading:", pct, "\n")
}
#> Bed reading: 18
#> Bed reading: 34
#> Bed reading: 52
#> Bed reading: 24
#> Bed reading: 41
```

That block is a **for loop** (`for`): it runs the code inside `{ }` once for every element in `beds`. The loop variable `pct` (short for percent, a name we chose) takes on each value in order (`18`, `34`, `52`, `24`, `41`), while `cat()` joins the pieces and `"\n"` starts a new line after each bed.

=== step === concept
## Looping by Position with Index i

With `for (pct in beds)`, R hands you each bed's value, not its position number. When you need the bed number too, or want to save a result into a matching slot, loop over positions with `for (i in 1:length(beds))`.

Here `:` builds the sequence `1, 2, 3, 4, 5`. On each pass, called an **iteration**, `i` counts up from `1` to `5`, and `beds[i]` pulls out that single bed's reading.

```r
# Loop over positions so each iteration handles one bed number and value
beds <- c(18, 34, 52, 24, 41)

for (i in 1:length(beds)) {
  if (beds[i] < 30) {
    cat("Bed", i, "needs water:", beds[i], "\n")
  } else {
    cat("Bed", i, "OK:", beds[i], "\n")
  }
}
#> Bed 1 needs water: 18
#> Bed 2 OK: 34
#> Bed 3 OK: 52
#> Bed 4 needs water: 24
#> Bed 5 OK: 41
```

Because `beds[i]` pulls out one number per iteration, `if` receives a single `TRUE` or `FALSE` and prints five trace lines without triggering a length error. Only use `1:length(beds)` when `beds` has at least one element; on an empty vector of length `0`, `1:0` counts backward from `1` to `0`.

=== step === concept
## Pre-Allocating Empty Output Slots

Printing lines is helpful, yet usually you want to **save** one result per bed in a new vector. Before the loop starts writing into slot `i`, create an empty vector of the exact final length:

```r
# Build five empty text slots before a loop starts
character(5)
#> [1] "" "" "" "" ""
```

R provides one empty-container helper per common type (where `n` is the number of slots):

- `character(n)` builds `n` empty text strings (`""`).
- `numeric(n)` builds `n` zeros (`0`).
- `logical(n)` builds `n` `FALSE` values.

Creating that full-sized container before the loop begins is called **pre-allocating**. Reserving all five slots once lets R fill `status[i]` directly instead of copying a growing vector by appending one label at a time with `c(status, "water")` on every iteration.

=== step === quiz
## Quick Check: Empty Slots Before a Loop

Before looping over five greenhouse beds, you run `status <- character(5)`. What does `status` hold right before the loop starts?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. character(5) pre-allocates five empty text slots ready for status[i] <- ... inside the loop.", "no":"Think about what character(5) printed on the previous slide: five empty text slots, not the digit 5 or one 5-character string."}
- Five empty text strings (`""`) ready to be filled by slot
- The number `5` converted into the text `"5"`
- A single string that is five characters long
::hint The number inside `character(5)` sets the vector's length, not its text content.
::hint Look back at the pattern: `numeric(5)` makes five zeros and `character(5)` makes five empty strings.

=== step === concept
## Filling the Pre-Allocated Vector

Now put pre-allocation to work on our five greenhouse beds. Reserve `status <- character(length(beds))` once above the loop, then let `for (i in 1:length(beds))` write each bed's label straight into `status[i]`:

```r
# Pre-allocate status and fill each slot inside the loop
beds <- c(18, 34, 52, 24, 41)
status <- character(length(beds))

for (i in 1:length(beds)) {
  if (beds[i] < 30) {
    status[i] <- "water"
  } else {
    status[i] <- "skip"
  }
}
status
#> [1] "water" "skip"  "skip"  "water" "skip"
```

The filled `status` vector matches the exact `"water" "skip" "skip" "water" "skip"` result that `ifelse()` produced earlier, with every slot assigned directly by position `i`.

=== step === quiz
## Quick Check: Order a Pre-Allocated Loop

Drag these four steps into the order you write them for a clean `for` loop.

::reorder {"gate":true, "prompt":"Put the steps of building a saved result vector in order from first to last.", "ok":"Exact match. Set up inputs, reserve the output slots once, fill slot i in the loop, and then inspect the finished vector.", "no":"Think about what must exist before the loop begins and what should happen only once the loop finishes."}
- Create the input vector beds
- Pre-allocate status with character(length(beds))
- Loop i in 1:length(beds) and assign status[i]
- Print or summarize status after the loop ends
::hint Reserve the empty output vector before starting the loop, never inside it.
::hint Inspecting the completed vector belongs after the closing brace of the loop.

=== step === widget
## Watch a Loop Choose Branches

Step through one more `for` loop with `if`/`else` below. Suppose odd-numbered greenhouse beds hold tomatoes and even-numbered beds hold herbs. The interactive stepper runs one `for` loop over beds `1` through `5`, checking whether each bed number is even or odd.

Here `%%` is the remainder operator: `i %% 2 == 0` asks whether dividing `i` by `2` leaves a remainder of `0`, which is `TRUE` for even bed numbers (for example, `4 %% 2` is `0` and `3 %% 2` is `1`).

Click **Step** five times to watch `i`, the green highlighted branch, and the console update, then press **Run the whole loop**.

::widget control-flow {"n": 5}

=== step === concept
## Repeating Until Done with while

Picture a 100-liter drip tank where each watering cycle uses 28 liters. You want to keep watering as long as at least 28 liters remain, without knowing the exact cycle count ahead of time.

A `for` loop shines when you know the number of items up front. When you only know the **stopping condition**, use a **while loop** (`while`).

```r
# Run 28-liter watering cycles until the 100-liter tank falls below 28
tank <- 100
cycles <- 0

while (tank >= 28) {
  tank <- tank - 28
  cycles <- cycles + 1
}
cat("Cycles run:", cycles, "\n")
cat("Liters left:", tank, "\n")
#> Cycles run: 3
#> Liters left: 16
```

After 3 cycles (100 to 72 to 44 to 16 liters, with `cycles <- cycles + 1` adding `1` to the counter each pass), `tank >= 28` becomes `FALSE` because `16` is below `28`, so the loop stops.

Always update the variable tested in the `while` condition inside the loop body. Forgetting `tank <- tank - 28` creates an **infinite loop** where the exit condition never becomes `FALSE`:

```r-static
# Do not run: tank never changes, so this loop runs forever
tank <- 100
while (tank >= 28) {
  print("watering")
}
```

=== step === quiz
## Quick Check: Trace the Water Tank

Start with `tank <- 100` liters and run `while (tank >= 32) { tank <- tank - 32 }`. Slide to the exact number of liters left when the loop stops.

::slider-guess {"gate":true, "min":0, "max":100, "step":4, "start":36, "answer":4, "tol":0, "label":"Liters remaining in tank when the loop stops", "unit":" L", "ok":"Right on 4 liters. After 3 cycles (68, 36, 4), 4 is below 32, so the while condition turns FALSE and stops.", "no":"Subtract 32 step by step: 100 to 68 to 36 to one last cycle before tank drops below 32."}
::hint After two cycles, 36 liters remain. Is 36 still at least 32?
::hint Subtract 32 one more time from 36, then check whether the result is still at least 32.

=== step === concept
## Skip One Lap with next

Back to looping over your five greenhouse beds: sometimes one unusual reading needs special handling without aborting the rest of the loop.

Suppose bed 3 sends back a missing `NA` reading, yet you still want to record labels for beds 4 and 5 instead of crashing at `beds[i] < 30`. Record `"check sensor"` for bed 3 and jump straight to bed 4 using `next`:

```r
# Skip a disconnected NA sensor and keep logging the remaining beds
beds <- c(18, 34, NA, 24, 41)
status <- character(length(beds))

for (i in 1:length(beds)) {
  if (is.na(beds[i])) {
    status[i] <- "check sensor"
    next
  }
  if (beds[i] < 30) {
    status[i] <- "water"
  } else {
    status[i] <- "skip"
  }
}
status
#> [1] "water"        "skip"         "check sensor" "water"        "skip"
```

Inside a `for` or `while` loop, `next` (**skip control**) skips the rest of the current iteration (lap) and moves straight to the next item. Here bed 3 gets `"check sensor"` and skips `< 30`, while beds 4 (`24` becomes `"water"`) and 5 (`41` becomes `"skip"`) still run normally.

=== step === concept
## Stop the Loop Early with break

Now picture scanning pump line pressures (in psi) where any reading of `90` or higher is a safety hazard: the moment you spot a spike, continuing to later beds would be unsafe. Use `break` to halt the scan right at bed 3:

```r
# Stop scanning line pressure readings at the first spike of 90 or higher
pressure <- c(42, 55, 94, 48, 50)

for (i in 1:length(pressure)) {
  if (pressure[i] >= 90) {
    cat("Stop at bed", i, "pressure", pressure[i], "\n")
    break
  }
  cat("Bed", i, "OK:", pressure[i], "\n")
}
#> Bed 1 OK: 42
#> Bed 2 OK: 55
#> Stop at bed 3 pressure 94
```

Unlike `next`, `break` (**early exit**) exits the entire loop right away, so beds 4 and 5 are never checked once bed 3 hits `94`.

In the diagram below, the top band recaps filling pre-allocated `status` slots directly by index `i`; in the bottom band, compare bed 3: `next` skips only bed 3 and keeps running beds 4 and 5, while `break` exits the whole loop immediately at bed 3.

<img src="www/lesson-diagrams/Control-Flow-in-R/loop-next-break.svg" alt="Two-band diagram showing pre-allocated status vector slots filled directly by index i, and comparing next skipping bed 3 while running 4 and 5 against break stopping the loop at bed 3" class="lesson-diagram">

=== step === quiz
## Quick Check: next, break, and while

Select **every** statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. next skips only the current iteration and continues, while break exits the whole loop immediately.", "no":"Compare the scope of next (one lap), break (the whole loop), and what a while loop needs so it finishes."}
- next skips the rest of the current iteration and moves to the next one
- next stops the entire loop and ignores all remaining elements
- break exits the loop immediately, leaving later iterations unrun
- A while loop stops on its own even if its tested variable never changes
::hint Recall how the NA sensor at bed 3 still allowed beds 4 and 5 to run, while the pressure spike at bed 3 stopped beds 4 and 5.
::hint What happened in the static tank loop when the tank subtraction line was missing?

=== step === concept
## Choosing the Right Control Tool

Each control-flow tool fits one clear job. Pick the simplest one that matches your input shape and whether you know the number of laps up front.

| Tool | Best input or situation | What it does |
| --- | --- | --- |
| `if` / `else if` / `else` | One single condition (length 1) | Takes the first `TRUE` branch; guard `NA` first with `is.na()` |
| `ifelse()` | Whole vector of values | Tests every element at once and returns a vector of equal length |
| `for` loop + pre-allocation | Known sequence, multi-step work | Reserves output slots once (`character(n)` or `numeric(n)` for `n` slots) and fills slot `i` |
| `while` loop | Unknown count, stop condition | Repeats while `TRUE`; must update the tested variable inside |
| `next` | One bad or special element | Skips the rest of the current lap and continues |
| `break` | Safety stop or early match | Exits the entire loop immediately |

=== step === quiz
## Quick Check: Match Each Greenhouse Task

Match each task on the left to the R tool that fits it best.

::match {"gate":true, "prompt":"Pair each irrigation task with the right control-flow tool.", "pairs":[["Label all 5 beds at once as water or skip","ifelse()"],["Choose dry, watch, or ok for one reading","if / else if / else"],["Drain a tank until under 28 liters remain","while loop"],["Handle one NA sensor and keep checking beds","for loop with next"]], "ok":"All four matched cleanly. You can pick between vectorized branching, single branching, condition-driven loops, and skipping one lap.", "no":"Look at whether each task acts on one value, a whole vector, an unknown cycle count, or skipping a single bad item."}
::hint Labeling a whole vector of five beds calls for the vectorized function.
::hint Draining a tank until a threshold is reached has an unknown number of cycles up front.

=== step === tryit
## Try It: Build a Pre-Allocated for Loop

Complete the two `____` blanks so the `for` loop inspects one bed reading per lap (`readings[i]`). Set `flags[i]` to `"water"` when the reading is below `30` and `"skip"` when it is `30` or higher, keeping the pre-allocated `flags <- character(length(readings))` line and printing `flags` at the end.

```r
# Pre-allocate flags, then label each bed using a for loop and if/else
readings <- c(20, 48, 15, 35, 29)
flags <- character(length(readings))

for (i in 1:length(readings)) {
  if (____) {
    flags[i] <- "water"
  } else {
    flags[i] <- ____
  }
}
flags
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*____)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*readings[ \\t]*(?:<-|=)[ \\t]*c[ \\t]*[(][ \\t]*20[ \\t]*,[ \\t]*48[ \\t]*,[ \\t]*15[ \\t]*,[ \\t]*35[ \\t]*,[ \\t]*29[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:#[^\\n]*)?\\n?|\\n|#[^\\n]*\\n)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*flags[ \\t]*(?:<-|=)[ \\t]*(?:base::)?character[ \\t]*[(][ \\t]*(?:length[ \\t]*[(][ \\t]*readings[ \\t]*[)]|5)[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:#[^\\n]*)?\\n?|\\n|#[^\\n]*\\n)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*for[ \\t]*[(][ \\t]*i[ \\t]*in[ \\t]*1:length[ \\t]*[(][ \\t]*readings[ \\t]*[)][ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:if[ \\t]*[(][ \\t]*(?:readings\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*<[ \\t]*30|30[ \\t]*>[ \\t]*readings\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*flags\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:\"water\"|\\x27water\\x27)[ \\t]*;?(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\}[ \\t]*else[ \\t]*(?:\\n[ \\t]*)?\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*flags\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:\"skip\"|\\x27skip\\x27)[ \\t]*;?(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\}|if[ \\t]*[(][ \\t]*(?:readings\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*>=[ \\t]*30|30[ \\t]*<=[ \\t]*readings\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*[)][ \\t]*(?:\\n[ \\t]*)?\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*flags\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:\"skip\"|\\x27skip\\x27)[ \\t]*;?(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\}[ \\t]*else[ \\t]*(?:\\n[ \\t]*)?\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*flags\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:\"water\"|\\x27water\\x27)[ \\t]*;?(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\})(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\}[ \\t]*(?:;[ \\t]*(?:#[^\\n]*)?\\n?|\\n|#[^\\n]*\\n)(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*flags[ \\t]*[)]|flags)[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$", "gate":true, "ok":"Well done. You kept flags pre-allocated, indexed readings[i] inside the loop, and filled both branches cleanly.", "no":"Index the single element with a condition that checks whether readings[i] is below 30, and put \"skip\" in the else branch."}
::hint Inside the if condition, pull out the single reading for lap i with readings[i] before comparing to 30.
::hint Remember that text labels like skip need quotes in R.
::solution
```r
# Pre-allocate flags, then label each bed using a for loop and if/else
readings <- c(20, 48, 15, 35, 29)
flags <- character(length(readings))

for (i in 1:length(readings)) {
  if (readings[i] < 30) {
    flags[i] <- "water"
  } else {
    flags[i] <- "skip"
  }
}
flags
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [The R Language Definition: Control structures](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Control-structures): Official specification for `if`, `for`, `while`, `break`, and `next`.
- [Base R Documentation: Control](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Control.html): Built-in help page covering syntax and evaluation rules for control flow.
- [Base R Documentation: ifelse](https://stat.ethz.ch/R-manual/R-devel/library/base/html/ifelse.html): Exact behavior of vectorized conditional selection, including `NA` handling.
- [Advanced R, Chapter 5: Control flow](https://adv-r.hadley.nz/control-flow.html): Hadley Wickham's clear reference on choices, vectorized `ifelse()`, and loop pitfalls.

=== step === complete
## You Mastered Control Flow in R

You can now choose cleanly between single-value `if` / `else if` / `else` chains (ordering narrow checks and `is.na()` guards first) and vectorized `ifelse()` for whole vectors. You can also write and trace pre-allocated `for` loops, terminating `while` loops, `next` to skip a single lap, and `break` to stop early in pure base R.
