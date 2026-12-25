---
title: "R Foundations Lesson 3: Debugging Tools in R"
description: "Find and fix bugs inside nested R functions using traceback(), browser(), debugonce(), message() probes, and minimal failing examples."
keywords: "debugging in R, traceback, browser, debugonce, call stack, RStudio breakpoints, R foundations"
mathjax: false
webr: true
curriculum_id: "1.7.3"
post_type: "lesson"
course_id: "nr-debugging"
course_title: "R Foundations: Debugging"
course_lesson: "3"
course_total: "3"
course_landing: "R-Foundations-Debugging-Course.html"
course_next: ""
course_prev: "tryCatch-and-Input-Validation.html"
lesson_access: "free"
track: "foundations"
catalog_blurb: "Trace errors, pause functions, inspect live values, and verify fixes."
target_minutes: "13"
---

=== step === cover
## Debugging Tools in R

<img src="www/lesson-scenes/Debugging-Tools-in-R.webp" alt="Three stacked utility water-pipe sleeves where the top two fit cleanly and the bottom joint cracks open with an amber droplet leaking out" class="lesson-scene-img">

Our town utility office runs an R script to calculate monthly water bills for five homes. The first 5 cubic meters cost $3 each, usage above 5 costs $5 each, and every bill adds a $12 service fee.

Halfway through the batch, R stops with one cryptic error: `non-numeric argument to binary operator`. Because the math runs inside three nested functions, that message hides both the failing home and the function that broke.

How do you locate the broken function, inspect live values inside it, and verify a clean fix without guessing?

=== step === concept
## Meet the Three-Function Pipeline

The billing script splits its work into three short functions, from lowest to highest level. `tier_charge()` prices the water volume, `bill_household()` adds the $12 base fee, and `water_report()` loops over every home.

Run this block to test one normal home, Maple 12, which used 4 cubic meters of water.

```r
# Define the 3-level pipeline and price one normal home
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
bill_household <- function(rec, fee = 12) fee + tier_charge(rec$usage)
water_report <- function(records) {
  out <- numeric(length(records))
  for (i in seq_along(records)) out[i] <- bill_household(records[[i]])
  out
}
bill_household(list(name = "Maple 12", usage = 4))
#> [1] 24
```

Maple 12 returns `24`: 4 cubic meters times $3 equals $12 for water, plus the $12 base service fee. Notice we used a plain `for` loop inside `water_report()` so every function call stays easy to trace later.

=== step === concept
## Reproduce the Crash Safely

Now feed all five homes into `water_report()`. One record in this batch, Pine 19, arrived from a messy export with `"12"` stored as text instead of the number `12`.

We wrap the call in `tryCatch()` (from Lesson 2), where `conditionMessage(e)` extracts the error message text, so the failure prints here without stopping the page.

```r
# Run the 5-home batch safely inside tryCatch()
tier_charge <- function(vol, limit = 5, low = 3, high = 5) if (vol <= limit) vol * low else limit * low + (vol - limit) * high
bill_household <- function(rec, fee = 12) fee + tier_charge(rec$usage)
water_report <- function(records) {
  out <- numeric(length(records))
  for (i in seq_along(records)) out[i] <- bill_household(records[[i]])
  out
}
homes <- list(list(name = "Maple 12", usage = 4),
  list(name = "Oak 7", usage = 8),
  list(name = "Pine 19", usage = "12"),
  list(name = "Elm 3", usage = 6),
  list(name = "Cedar 25", usage = 10))
tryCatch(water_report(homes), error = function(e) conditionMessage(e))
#> [1] "non-numeric argument to binary operator"
```

The message `"non-numeric argument to binary operator"` tells you R tried math on a non-number, and nothing else. In a five-line list you can spot the quotes around `"12"` by eye, yet in a 500-row import the bad record is buried out of sight.

=== step === quiz
## What Is Missing From the Error?

When `water_report(homes)` stops with `"non-numeric argument to binary operator"`, what key information does that message leave out?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! The raw message omits both which nested function crashed and which home record triggered it, so guessing wastes time.", "no":"Look at what the message actually printed: it only names the kind of arithmetic failure, not where in the pipeline or on which home it happened."}
- The default $12 service fee
- Which function in the call chain and which home caused the failure
- The version of R running on the computer
- Whether `water_report()` uses a `for` loop or a vector
::hint Think about what you still need to open before editing any line of code.

=== step === concept
## Step 1: Locate the Crash With traceback()

To find both the broken function and how R reached it, run `traceback()` in a normal R console or RStudio session right after the error stops your code.

```r-static
# Console session: inspect the call stack right after an uncaught crash
water_report(homes)
#> Error in vol * low : non-numeric argument to binary operator

traceback()
#> 3: tier_charge(rec$usage)
#> 2: bill_household(records[[i]])
#> 1: water_report(homes)
```

<img src="www/lesson-diagrams/Debugging-Tools-in-R/traceback-call-stack.svg" alt="Diagram comparing top-down function call order water_report then bill_household then tier_charge against traceback print order 3 tier_charge on top down to 1 water_report at the bottom" class="lesson-diagram">

That numbered list is the **call stack**: the chain of active function calls at the moment R failed, where each numbered line is a **stack frame**. Frame `3:` sits at the top because `tier_charge(rec$usage)` is where R crashed; read from `1:` upward to trace how R got there (`water_report(homes)` called `bill_household(records[[i]])`, which called `tier_charge(rec$usage)`).

=== step === concept
## What traceback() Shows and What It Does Not

Keep three limits in mind when reading `traceback()` output so it does not catch you off guard:

- **Extra detail in the console:** Because uncaught errors stop non-interactive scripts, the previous session is shown statically. In a live console, R names `vol * low` right inside the error line, a clue that `conditionMessage()` omits.
- **Uncaught errors only:** `traceback()` stays empty if `tryCatch()` already caught the error. To populate it, run the failing call directly in your console without `tryCatch()`.
- **Location, not data:** Notice the frames list `bill_household(records[[i]])` and `tier_charge(rec$usage)`, not the values stored inside them. `traceback()` tells you *where* R crashed, never *which home* held the bad input.

=== step === quiz
## Order the Call Stack

::reorder {"gate":true, "prompt":"A new script runs make_invoice(orders), which calls tax_item(row), which calls round_cents(price) where the crash happens. Arrange the lines from top to bottom as traceback() prints them.", "ok":"Spot on! traceback() prints the newest crashing call first at the top, followed by its caller, down to the outer function you ran at the bottom.", "no":"Remember how traceback() flips the order: start with the deepest function where the crash fired, and end with the outer call you typed."}
- round_cents(price)
- tax_item(row)
- make_invoice(orders)
::hint Which of these three functions was actively running at the exact instant the error fired?

=== step === concept
## Step 2: Pause Execution With browser()

`traceback()` pointed straight at `tier_charge()`, so the next step is to pause execution inside that function and inspect live values. Insert `browser()` on the line where you want R to stop.

```r-static
# Console session: insert browser() to pause inside tier_charge()
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  browser()
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}

water_report(homes)
#> Called from: tier_charge(rec$usage)
#> Browse[1]>
```

Because `browser()` waits for keyboard input, the session above is shown statically. When R pauses, the prompt shifts from `>` to `Browse[1]>`, where `[1]` is the debugger depth (one pause active).

In RStudio, clicking left of a line number sets a red-dot **breakpoint** that pauses the same way without typing `browser()` into your code.

=== step === concept
## Inspect Local Objects With ls() and str()

Once paused on the first home, Maple 12, run `ls()` and `str(vol)` at the `Browse[1]>` prompt:

```r-static
# Console session: inspect the paused frame for Maple 12
#> Browse[1]> ls()
#> [1] "high"  "limit" "low"   "vol"
#> Browse[1]> str(vol)
#>  num 4
#> Browse[1]> c
```

Inside `tier_charge()`, `ls()` lists the local variables that normally vanish when a function finishes. `str(vol)` compactly prints an object's type and value, confirming Maple 12 passed numeric `4` (`num 4`).

Pressing `c` moves on to the next pause on Oak 7 (numeric `8`), and pressing `c` again pauses on Pine 19.

=== step === quiz
## What Does ls() Show While Paused?

Suppose R is paused at `Browse[1]>` inside `tier_charge()`. What does running `ls()` return?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes! Inside a paused function, ls() inspects that local frame and returns vol, limit, low, and high rather than only your global workspace objects.", "no":"Remember where you are paused: ls() lists the objects living in the current frame, which inside tier_charge() means its local arguments and variables."}
- Only the global objects in your main workspace, such as `homes` and `water_report`
- The local variables inside `tier_charge()`: `high`, `limit`, `low`, and `vol`
- The error message that stopped the script
- Every function call waiting on the call stack
::hint Think about the difference between the main R workspace and the frame created for a single call to `tier_charge()`.

=== step === concept
## Stepping Commands: n, s, c, Q, and ls()

Once paused at `Browse[1]>`, four single-letter commands steer R through your code while inspection helpers let you check live objects:

<img src="www/lesson-diagrams/Debugging-Tools-in-R/browser-stepping-flow.svg" alt="Diagram showing a paused Browse[1] prompt on fee + tier_charge(rec$usage) with arrows pointing to four stepping cards: n next line, s step into, c continue, and Q quit debugger" class="lesson-diagram">

- `n` (next): runs the current line and pauses on the next line.
- `s` (step into): enters the function called on the current line.
- `c` (continue): resumes running until the next pause or finish.
- `Q` (quit): exits the debugger immediately back to `>`.
- `ls()` and `str(x)`: list local variables and inspect an object's type and value.

=== step === concept
## Stepping Through Pine 19's Bug

When you pause on the third home, Pine 19, press `n` to walk forward one line at a time:

```r-static
# Console session: pause on Pine 19 and step line by line with n
#> Called from: tier_charge(rec$usage)
#> Browse[1]> str(vol)
#>  chr "12"
#> Browse[1]> n
#> debug: if (vol <= limit) return(vol * low)
#> Browse[1]> n
#> debug: return(vol * low)
#> Browse[1]> n
#> Error in vol * low : non-numeric argument to binary operator
```

`str(vol)` exposes the real bug immediately: `chr "12"`, text instead of a number.

As you press `n`, R echoes each upcoming line prefixed by `debug:`. R converts `5` to text `"5"` and compares alphabetically, so `"12" <= 5` evaluates to `TRUE` because `"1"` comes before `"5"`. That sends execution to `vol * low` instead of the above-5 branch (`vol - limit`).

When you finish inspecting, remove the temporary `browser()` line from your function. For quick console-only debugging after an uncaught crash, `options(error = recover)` automatically opens a menu of stack frames to enter.

=== step === quiz
## Match Each Debugger Command

::match {"gate":true, "prompt":"Match each Browse[1] prompt command to what it does while execution is paused.", "pairs":[["n","Run the current line and pause on the next line"],["s","Step inside the function called on the current line"],["c","Resume running until the next pause or finish"],["Q","Quit debugging immediately and return to the R console prompt"],["ls()","List every variable living inside the paused function"]],"ok":"Nice work! Knowing these five commands lets you inspect live state and move through nested code deliberately.", "no":"Check the single letters: n is next, s is step into, c is continue, Q is Quit, and ls() lists local objects."}
::hint Remember that the capital Q exits the debugger completely rather than resuming the script.

=== step === quiz
## Predict the Surprising Comparison

When `vol` holds the text string `"20"` instead of the number `20`, what does R return for the comparison inside `tier_charge()`?

::predict {"correct":1, "gate":true, "code":"\"20\" <= 5", "ok":"Yes! R converts 5 to \"5\" and compares the text alphabetically: since \"2\" comes before \"5\", checking whether \"20\" is less than or equal to 5 returns TRUE, which silently sends execution down the wrong branch.", "no":"Remember what happened when checking whether \"12\" is less than or equal to 5 two steps back: R compares text character by character, so check whether \"2\" comes before \"5\"."}
- TRUE
- FALSE
- Error: non-numeric argument to binary operator
::hint Compare only the very first character of "20" against "5".

=== step === concept
## Step 3: Enter Unedited Code With debugonce()

Sometimes you want to step into a function you should not edit, such as `bill_household()` or a helper inside someone else's package. Instead of pasting `browser()` inside its source file, call `debugonce(fn)` right before you run it.

```r-static
# Console session: debug one single call without editing bill_household()
debugonce(bill_household)
bill_household(homes[[3]])  # Pine 19 (usage = "12")
#> debugging in: bill_household(homes[[3]])
#> debug: fee + tier_charge(rec$usage)
#> Browse[1]> s
#> debugging in: tier_charge(rec$usage)
#> ...
#> Browse[1]> Q

bill_household(homes[[1]])  # Maple 12 (usage = 4)
#> [1] 24
```

In the transcript above, pressing `s` steps straight into `tier_charge()`, and pressing `Q` exits the debugger back to the normal `>` prompt.

Prefer `debugonce(fn)` over `debug(fn)`. With `debug(fn)`, R pauses on **every** future call until you run `undebug(fn)` to switch it off. With `debugonce(fn)`, debugging turns itself off after one call, so `bill_household(homes[[1]])` runs normally and returns Maple 12's bill of 24. (Note: if you call another function at `Browse[1]>` that triggers `browser()`, R bumps the depth to `Browse[2]>`.)

=== step === quiz
## Choosing the One-Shot Debugger

::fill-blank {"gate":true, "prompt":"To step through a function you did not write for exactly one call, without needing to switch debugging off later with ___, call ___(fn).", "blanks":["undebug","debugonce"], "bank":["undebug","debugonce","debug","traceback"], "ok":"Exactly right! debugonce() cleans up after one run so you never get stuck pausing on every call until you remember undebug().", "no":"Check which pair matches: one function turns persistent debugging off, and the other flags a function for a single paused run."}
::hint The second blank is the safer alternative to debug() when inspecting a function in a loop or package.

=== step === concept
## Step 4a: Probe Non-Interactive Runs With message()

Interactive debuggers like `browser()` and `debugonce()` pause for a keyboard, so they cannot run inside scheduled batch scripts or interactive R inside a web page. When you cannot pause execution, drop in temporary `message()` probes (from Lesson 1) to log each value and its `class()` before the crash.

```r
# Trace which home fails using live message() probes
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  message("  vol = ", vol, " (", class(vol), ")")
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
bill_household <- function(rec, fee = 12) {
  message("Checking ", rec$name)
  fee + tier_charge(rec$usage)
}
homes3 <- list(
  list(name = "Maple 12", usage = 4),
  list(name = "Oak 7", usage = 8),
  list(name = "Pine 19", usage = "12")
)
tryCatch(for (h in homes3) bill_household(h), error = function(e) conditionMessage(e))
#> [1] "non-numeric argument to binary operator"
```

Because `message()` writes to R's message stream (separate from the returned error string), running the block prints these six probe lines right above the error:

- `Checking Maple 12` then `vol = 4 (numeric)`
- `Checking Oak 7` then `vol = 8 (numeric)`
- `Checking Pine 19` then `vol = 12 (character)`

Pine 19 arrives as `character` right before `"non-numeric argument to binary operator"` fires. `message()` is nicer than `print()` for probes because callers can silence it with `suppressMessages()`, and you remove the temporary lines once the bug is fixed.

=== step === tryit
## Your Turn: Pinpoint a Mystery Input With message()

A second utility batch (`test_homes`) fails with `"missing value where TRUE/FALSE needed"`. Replace `____` inside `tier_charge()` with a `message()` call that logs both `vol` and its type using `class()`, `typeof()`, or `is.numeric()`.

Run the code and read the output to spot which home broke and what R printed as the type of `NA`.

```r
# Add a message() probe inside tier_charge() to spot the bad home
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  ____
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
bill_household <- function(rec, fee = 12) {
  message("Checking ", rec$name)
  fee + tier_charge(rec$usage)
}
test_homes <- list(
  list(name = "Birch 4", usage = 3),
  list(name = "Ash 11", usage = NA),
  list(name = "Spruce 8", usage = 7)
)
tryCatch(for (h in test_homes) bill_household(h), error = function(e) conditionMessage(e))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*(?:base::)?message[ \\t]*[(](?=(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|(?:base::)?(?:format|toString|as\\.character)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?!vol(?![\\w.])(?![ \\t]*=(?!=)))[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?:base::)?(?:paste0?|sprintf)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|(?!vol(?![\\w.])(?![ \\t]*=(?!=)))[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?!vol(?![\\w.])(?![ \\t]*=(?!=)))[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*(?:vol(?![\\w.])(?![ \\t]*=(?!=))|(?:base::)?(?:format|toString|as\\.character)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?!vol(?![\\w.])(?![ \\t]*=(?!=)))[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*vol(?![\\w.])(?![ \\t]*=(?!=))(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?:base::)?(?:paste0?|sprintf)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|(?!vol(?![\\w.])(?![ \\t]*=(?!=)))[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*vol(?![\\w.])(?![ \\t]*=(?!=))(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]))(?=(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:format|toString|as\\.character)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?:base::)?(?:paste0?|sprintf)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?!(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)])[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?!(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)])[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*(?:(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|(?:base::)?(?:paste0?|sprintf)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?!(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)])[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]))(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|(?:base::)?(?:format|toString|as\\.character)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|(?:base::)?(?:paste0?|sprintf)[ \\t]*[(](?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|#[^\\n]*(?:\\n|$)|[$@][ \\t]*[A-Za-z.][\\w.]*(?![\\w.])|(?:base::)?(?:class|typeof|is\\.numeric)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?vol[ \\t]*[)]|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)]|[A-Za-z.][\\w.]*(?![\\w.])|[^\"'#()A-Za-z.@$])*[)][ \\t]*(?:[;}]|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great catch! Logging both vol and class(vol) pinpoints Ash 11 immediately, and shows that bare NA in R has type logical before triggering the missing-value error.", "no":"Replace ____ with a message() call that prints vol along with class(vol), typeof(vol), or is.numeric(vol), separated by commas."}
::hint Call message() with vol as one argument and class(vol) as another.
::hint For example, combine a short label, vol, and class(vol) inside one message() call, with no console prompt lines pasted in.
::solution
```r
# Add a message() probe inside tier_charge() to spot the bad home
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  message("  vol = ", vol, " (", class(vol), ")")
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
bill_household <- function(rec, fee = 12) {
  message("Checking ", rec$name)
  fee + tier_charge(rec$usage)
}
test_homes <- list(
  list(name = "Birch 4", usage = 3),
  list(name = "Ash 11", usage = NA),
  list(name = "Spruce 8", usage = 7)
)
tryCatch(for (h in test_homes) bill_household(h), error = function(e) conditionMessage(e))
#> [1] "missing value where TRUE/FALSE needed"
```

=== step === concept
## Step 4b: Shrink to a Minimal Failing Example

Back on our Pine 19 bug, strip the problem down to the **smallest self-contained call** that still fails before changing any code. Forget the five-home list and `water_report()`, and call `tier_charge()` directly on `"12"`, then right beside it on `12`.

```r
# Compare the minimal failing input against the fixed numeric input
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
tryCatch(tier_charge("12"), error = function(e) conditionMessage(e))
#> [1] "non-numeric argument to binary operator"
tier_charge(12)
#> [1] 50
```

Changing only `"12"` to `12` flips the crash straight to `50` (5 cubic meters times $3, plus 7 times $5). That proves you found the real root cause and gives you a tiny, fast check to re-run after your fix.

=== step === quiz
## Pick What Belongs in a Minimal Example

Which items belong in a good minimal failing example for the Pine 19 water-bill crash? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Yes! A minimal example keeps only the self-contained function and the single bad input that triggers the crash, making verification instant.", "no":"A minimal failing example drops everything that does not affect the crash. Keep only the function needed and the exact bad input."}
- The single failing call `tier_charge("12")`
- A self-contained copy of `tier_charge()` so anyone can run it
- All 500 household rows from last year's water spreadsheet
- An unrelated helper that formats billing reminder emails
::hint Ask yourself: if you delete this item, does the bug still happen in one line?

=== step === concept
## Verify the Fix on All Five Homes

Now apply the first half of the fix: correct the bad record at the source so Pine 19 stores numeric `12` instead of text `"12"`. Run the unchanged `water_report()` on the fixed `homes_fix` list.

```r
# Run the unchanged water_report() on the fixed 5-home batch
tier_charge <- function(vol, limit = 5, low = 3, high = 5) if (vol <= limit) vol * low else limit * low + (vol - limit) * high
bill_household <- function(rec, fee = 12) fee + tier_charge(rec$usage)
water_report <- function(records) {
  out <- numeric(length(records))
  for (i in seq_along(records)) out[i] <- bill_household(records[[i]])
  out
}
homes_fix <- list(list(name = "Maple 12", usage = 4),
  list(name = "Oak 7", usage = 8),
  list(name = "Pine 19", usage = 12),
  list(name = "Elm 3", usage = 6),
  list(name = "Cedar 25", usage = 10))
water_report(homes_fix)
#> [1] 24 42 62 32 52
```

All five bills compute cleanly: Maple 12 ($24), Oak 7 ($42), Pine 19 ($62), Elm 3 ($32), and Cedar 25 ($52), summing to a total of $212.

=== step === concept
## Guard tier_charge() Against Future Bad Inputs

Fixing today's data does not stop text `"12"` from sneaking into next month's export. Add a `stopifnot()` guard (from Lesson 2) at the top of `tier_charge()` to require that `vol` is numeric, length 1, and not missing (`NA`).

```r
# Add a stopifnot() guard to tier_charge() and test it safely
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  stopifnot(is.numeric(vol), length(vol) == 1, !is.na(vol))
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}
tryCatch(tier_charge("12"), error = function(e) conditionMessage(e))
#> [1] "is.numeric(vol) is not TRUE"
```

If bad text ever arrives again, the guard fails immediately with `"is.numeric(vol) is not TRUE"` instead of letting `"12"` slip silently into `vol <= limit`.

=== step === widget
## Compare the Verified Water Bills

After fixing a bug, scan the final values visually to confirm nothing looks wildly off (like a $0 bill or a $500 spike). Switch between `bar` and `point` below: confirm Pine 19 is now the highest bill ($62) rather than crashing, and notice the $38 spread between Maple 12 ($24) and Pine 19 ($62).

The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the bars or points; you do not need ggplot2 for this lesson.

::widget chart-plotter {"data":[{"x":"Maple 12","y":24},{"x":"Oak 7","y":42},{"x":"Pine 19","y":62},{"x":"Elm 3","y":32},{"x":"Cedar 25","y":52}],"geoms":["bar","point"],"x":"home","y":"bill_usd","code":{"bar":"ggplot(df, aes(factor(home, levels = home), bill_usd)) +\n  geom_col()","point":"ggplot(df, aes(factor(home, levels = home), bill_usd)) +\n  geom_point(size = 3)"}}

=== step === quiz
## Sanity-Check the Batch Average

Before sending these five fixed bills (24, 42, 62, 32, and 52 dollars) to the utility clerk, do a quick mental check of the average monthly bill.

::slider-guess {"gate":true, "min":20, "max":65, "step":0.2, "start":35, "answer":42.4, "tol":1.5, "label":"Estimate the average monthly bill across all five homes", "unit":" dollars", "ok":"Right on target! The five bills sum to 212 dollars, so the exact average is 42.4 dollars, sitting comfortably between Oak 7 (42) and Cedar 25 (52).", "no":"Add 24 + 42 + 62 + 32 + 52 (which equals 212) and divide by 5 homes to find the average."}
::hint Notice that 24 and 62 balance near 43, and 32 and 52 balance at 42, leaving Oak 7 at 42.

=== step === tryit
## Your Turn: Verify the Fixed and Guarded Helper

Confirm both halves of our fix using the minimal case for `tier_charge()`. Assign `good_fee` by calling `tier_charge()` on numeric `12`, and assign `bad_msg` by safely capturing the error message when passing text `"12"` inside `tryCatch()`.

```r
# Verify both the fixed numeric input and the guarded text input
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  stopifnot(is.numeric(vol), length(vol) == 1, !is.na(vol))
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}

good_fee <- ____
bad_msg <- ____
list(good_fee = good_fee, bad_msg = bad_msg)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*good_fee[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*good_fee[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bad_msg[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bad_msg[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*good_fee[ \\t]*(?:<-|=)[ \\t]*(?:tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?12(?:L|\\.0+)?[ \\t]*[)]|[(][ \\t]*(?:tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?12(?:L|\\.0+)?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bad_msg[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?tryCatch[ \\t]*[(]\\s*(?:(?:expr[ \\t]*=[ \\t]*)?(?:\\{\\s*tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?(?:\"12\"|'12')[ \\t]*[)]\\s*;?\\s*\\}|tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?(?:\"12\"|'12')[ \\t]*[)])\\s*,\\s*error[ \\t]*=[ \\t]*(?:(?:base::)?conditionMessage|function[ \\t]*[(][ \\t]*([A-Za-z.][\\w.]*)[ \\t]*[)]\\s*(?:\\{\\s*(?:(?:base::)?return[ \\t]*[(][ \\t]*(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D))[ \\t]*[)]|(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D)))\\s*;?\\s*\\}|(?:(?:base::)?return[ \\t]*[(][ \\t]*(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D))[ \\t]*[)]|(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D)))))|error[ \\t]*=[ \\t]*(?:(?:base::)?conditionMessage|function[ \\t]*[(][ \\t]*([A-Za-z.][\\w.]*)[ \\t]*[)]\\s*(?:\\{\\s*(?:(?:base::)?return[ \\t]*[(][ \\t]*(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\2[ \\t]*[)]|\\2(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D))[ \\t]*[)]|(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\2[ \\t]*[)]|\\2(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D)))\\s*;?\\s*\\}|(?:(?:base::)?return[ \\t]*[(][ \\t]*(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\2[ \\t]*[)]|\\2(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D))[ \\t]*[)]|(?:(?:base::)?conditionMessage[ \\t]*[(][ \\t]*\\2[ \\t]*[)]|\\2(?:\\$message|\\x5B\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D\\x5D)))))\\s*,\\s*(?:expr[ \\t]*=[ \\t]*)?(?:\\{\\s*tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?(?:\"12\"|'12')[ \\t]*[)]\\s*;?\\s*\\}|tier_charge[ \\t]*[(][ \\t]*(?:vol[ \\t]*=[ \\t]*)?(?:\"12\"|'12')[ \\t]*[)]))\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Verified! good_fee returns 50 for numeric 12, and bad_msg catches the clear guard message instead of crashing with a cryptic operator error.", "no":"Check both blanks: call tier_charge() with numeric 12 for good_fee, and wrap tier_charge() with text \"12\" inside tryCatch() returning conditionMessage(e) for bad_msg."}
::hint First blank (good_fee): pass the unquoted number 12 directly to tier_charge().
::hint Second blank (bad_msg): wrap the text call inside tryCatch() with an error handler that returns conditionMessage(e).
::solution
```r
# Verify both the fixed numeric input and the guarded text input
tier_charge <- function(vol, limit = 5, low = 3, high = 5) {
  stopifnot(is.numeric(vol), length(vol) == 1, !is.na(vol))
  if (vol <= limit) return(vol * low)
  limit * low + (vol - limit) * high
}

good_fee <- tier_charge(12)
bad_msg <- tryCatch(tier_charge("12"), error = function(e) conditionMessage(e))
list(good_fee = good_fee, bad_msg = bad_msg)
#> $good_fee
#> [1] 50
#> 
#> $bad_msg
#> [1] "is.numeric(vol) is not TRUE"
```

=== step === concept
## The Four-Step Debugging Loop

Whenever a nested R script surprises you, follow the same four steps in order before guessing at a fix:

| Step | Question to Answer | Base R Tool |
|---|---|---|
| 1. Locate | Which function broke, and what called it? | `traceback()` right after an uncaught error |
| 2. Freeze and inspect | What live values sat inside that function? | `browser()` (or RStudio red-dot breakpoint), `ls()`, `str()`, `n` / `s` / `c` / `Q` |
| 3. Enter unedited code | How do I pause inside a function I did not edit? | `debugonce(fn)` instead of `debug(fn)` / `undebug(fn)` |
| 4. Confirm and verify | Can I isolate the bug and prove the fix works? | `message()` probes (non-interactive), minimal failing call, `stopifnot()` guard |

Keep this habit calm and mechanical: observe first, isolate one failing call, fix the root cause, and remove temporary `browser()` or `message()` lines before sharing your script.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hadley Wickham, [Advanced R, Chapter 22: Debugging](https://adv-r.hadley.nz/debugging.html)
- Jennifer Bryan and Jim Hester, [What They Forgot to Teach You About R: Debugging R code](https://rstats.wtf/debugging-r-code.html)
- Posit Support, [Debugging with the RStudio IDE](https://docs.posit.co/ide/user/ide/guide/code/debugging.html)
- R Core Team, [Base R documentation for traceback()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/traceback.html)
- R Core Team, [Base R documentation for debug() and debugonce()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/debug.html)

=== step === complete
## You Built a Debugging Habit

You can now read a `traceback()` call stack from the top crashing frame down, pause live code with `browser()` or `debugonce()`, navigate with `n`, `s`, `c`, and `Q`, and inspect local objects with `ls()`.

When interactive pauses are unavailable, you can trace failures with `message()` probes, shrink bugs to a minimal failing call, and lock in verified fixes with clear input guards.
