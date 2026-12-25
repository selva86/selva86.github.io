---
title: "R Foundations Lesson 1: Errors, Warnings and Messages"
description: "Choose between stop(), warning(), and message() in R functions, write actionable messages with call. = FALSE, and suppress output safely."
keywords: "R stop warning message, R errors warnings messages, call. = FALSE, suppressMessages, suppressWarnings, R condition handling, R debugging"
mathjax: false
webr: true
curriculum_id: "1.7.1"
post_type: "LESSON"
course_id: "nr-debugging"
course_title: "R Foundations: Debugging"
course_lesson: "1"
course_total: "3"
course_landing: "R-Foundations-Debugging-Course.html"
course_next: "tryCatch-and-Input-Validation.html"
course_prev: ""
lesson_access: "free"
catalog_blurb: "Signal errors, warnings, and notices clearly in your R functions"
target_minutes: "12"
---

=== step === cover
## Errors, Warnings and Messages

<img src="www/lesson-scenes/Errors-Warnings-and-Messages.webp" alt="A tilted cardboard shipping parcel on an emerald platform scale triggering the middle amber lamp on an attached three-lamp signal post" class="lesson-scene-img">

A regional parcel desk prices shipments with a simple rule: $5 base fee plus $2 per kilogram. One morning, a clerk types `-4` instead of `4`, and the function quietly returns `-3` (paying the customer $3 to mail a box).

Later, a `32` kg box arrives, above the `25` kg standard tier. Silently capping it at `25` kg returns `$55` instead of `$69`, losing `$14` on a single shipment.

When your own function sees a broken input, a risky fallback, or a routine default, how should it speak up?

=== step === concept
## Three Ways R Can Speak Up

Before writing a single input guard (a check at the top of a function), look at three real moments at the shipping desk:

- `weight_kg = -4` is impossible. Continuing produces `-$3`, so the function should halt immediately.
- `weight_kg = 32` is above the `25` kg limit. Capping it at `25` kg still returns `$55`, but the clerk needs a caution.
- `zone = "local"` uses the normal `$0` extra surcharge (compared with `$4` for regional). Everything is exact, so a quiet note is enough.

Base R gives you three built-in condition functions for those exact three moments: **error** (`stop()`), **warning** (`warning()`), and **message** (`message()`). Picking the right one depends on whether the returned answer can still be trusted.

<img src="www/lesson-diagrams/Errors-Warnings-and-Messages/condition-ladder.svg" alt="Severity ladder comparing stop(), warning(), and message() across stopping execution, returning a value, and parcel examples" class="lesson-diagram">

=== step === quiz
## Match the Severity to the Bug

A clerk accidentally enters `weight_kg = -4` into the shipping-cost function. If the function keeps going, it will calculate a `-$3` shipping fee. Which signal belongs here?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. A negative weight makes the formula return nonsense, so stop() halts immediately before any wrong fee comes back.", "no":"Look at whether the returned number makes sense. If continuing produces -$3, the function must halt rather than return a bad price."}
- `stop()`, because continuing produces a nonsense shipping fee
- `warning()`, because it should still return `-$3` with a note
- `message()`, because negative weights are routine defaults

::hint Ask yourself: can the clerk safely use `-$3` as a real invoice total?

=== step === concept
## Stopping Broken Inputs With stop()

A guard belongs at the top of a function, before the price formula runs. Start with a simple guard that calls `stop()` whenever `weight_kg` is zero or negative.

```r
# Guard against non-positive parcel weights before computing the fee
shipping_cost <- function(weight_kg) {
  if (weight_kg <= 0) {
    stop("weight_kg must be positive.")
  }
  5 + 2 * weight_kg
}
shipping_cost(8)
#> [1] 21
```

On the valid `8` kg parcel, `weight_kg <= 0` is `FALSE`, so R skips `stop()` and returns `21` (`$5 + $2 * 8`). Now look at what R prints when someone passes `-4` instead (shown as a static display block so the error does not halt the page):

```r-static
# Exact output when calling shipping_cost(-4)
shipping_cost(-4)
#> Error in shipping_cost(-4) : weight_kg must be positive.
#> Execution halted
```

`stop()` **halts execution right where it runs.** The `5 + 2 * weight_kg` line never executes, and no value is returned.

=== step === concept
## Guarding Text and NA Inputs Safely

What if a clerk types `"heavy"` or leaves a weight blank (`NA`)? Expand the guard so it checks for non-numeric text and `NA` before comparing against `0`.

```r
# Check numeric type and NA before comparing weight_kg <= 0
shipping_cost <- function(weight_kg) {
  if (!is.numeric(weight_kg) || is.na(weight_kg) || weight_kg <= 0) {
    stop("weight_kg must be positive.")
  }
  5 + 2 * weight_kg
}
shipping_cost(8)
#> [1] 21
```

For the valid `8` kg parcel, all three checks are `FALSE`, so R skips `stop()` and returns `21` (`$5 + $2 * 8`).

The double bar `||` means **OR**. R checks from left to right and stops as soon as one test is `TRUE`, immediately running `stop()`:

- `"heavy"` triggers `stop()` at `!is.numeric(weight_kg)`, so the remaining tests never run.
- `NA` triggers `stop()` at `is.na(weight_kg)`, so `NA <= 0` never runs (otherwise `NA <= 0` gives `NA`, and `if()` requires a single `TRUE` or `FALSE`).

=== step === quiz
## What Happens After stop()?

Read this snippet carefully. What is the value of `total` after this script attempts to run?

::predict {"correct":3, "gate":true, "code":"shipping_cost <- function(weight_kg) {\n  if (weight_kg <= 0) stop(\"weight_kg must be positive.\")\n  5 + 2 * weight_kg\n}\ntotal <- 99\nresult <- shipping_cost(-4)\ntotal <- result", "ok":"Spot on. stop() aborts shipping_cost(-4) immediately, so the assignment to result and the update to total never execute. total stays 99.", "no":"Remember that stop() halts execution right away. It never returns NA or -3 to the caller."}
- `total` becomes `-3` because the formula still runs
- `total` becomes `NA` because `stop()` returns a missing value
- `total` stays `99` because execution halts before `total <- result` runs

::hint Follow the line that runs right after `total <- 99`. Does `shipping_cost(-4)` ever hand a value back?

=== step === concept
## Flagging Risky Results With warning()

Sometimes a function can still give a usable answer, but only after capping or adjusting the input. When a `32` kg box exceeds our `25` kg standard tier, we cap it at `25` and raise a warning.

```r
# Cap parcels above 25 kg and emit a warning while still returning a quote
shipping_cost <- function(weight_kg) {
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") exceeds 25 kg; capped at 25 kg.")
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
fee <- shipping_cost(32)
fee
#> [1] 55
```

When you run that block, `fee` prints `55`, and R sends this text to its warning stream (a separate channel from normal printed output):

```r-static
# Exact warning emitted by shipping_cost(32) in R 4.6.0
#> Warning message:
#> In shipping_cost(32) : weight_kg (32) exceeds 25 kg; capped at 25 kg.
```

`warning()` **keeps running and still returns a value.** Notice how `warning()` joins comma-separated pieces together with no extra spaces added beyond what you type inside the quotes. Use a warning whenever the output is usable, yet unusual or capped.

=== step === widget
## Seeing the Cap Across Six Orders

Toggle between `bar` and `line` to view six Monday orders (`3`, `8`, `12`, `20`, `25`, and `32` kg) priced by `shipping_cost()`. Capping `32` kg at `25` kg makes both boxes tie at `$55`.

The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the bars or line; you do not need ggplot2 for this lesson.

::widget chart-plotter {"data":[{"x":3,"y":11},{"x":8,"y":21},{"x":12,"y":29},{"x":20,"y":45},{"x":25,"y":55},{"x":32,"y":55}],"geoms":["bar","line"],"x":"weight_kg","y":"quoted_usd"}

In `bar`, the six bars sit at equal spacing (even though the parcel weights are unevenly spaced), and the cap holds both `25` kg and `32` kg at `$55`.

In `line`, weight runs numerically along the horizontal axis (press Run for full labeled axes). Every parcel up to `25` kg climbs by `$2` per kg, while the flat line from `25` kg to `32` kg marks where the cap stopped the price from climbing above `$55`.

=== step === quiz
## Price the Ignored Warning

An uncapped parcel costs `$5` plus `$2` per kg. On a `32` kg parcel, `shipping_cost(32)` caps the weight at `25` kg and returns `$55` with a warning.

::slider-guess {"gate":true, "min":0, "max":30, "step":1, "start":5, "answer":14, "tol":0, "label":"If the desk ignores the warning on one 32 kg box, how many dollars undercharged is the quote?", "unit":" dollars", "ok":"Exact. Uncapped pricing is 5 plus 2 times 32, which equals 69 dollars. Subtracting the capped 55 dollar quote leaves a 14 dollar shortfall on one box.", "no":"Compare 5 plus 2 dollars per kg for 32 kg against the capped quote of 55 dollars. How many extra kilograms went unbilled?"}
::hint Compute the uncapped quote: `5 + 2 * 32`.
::hint Now subtract the capped quote (`55`), or multiply the `7` unbilled kilograms by `$2`.

=== step === concept
## Sending Clean Notices With message()

Errors halt and warnings caution, leaving one case: routine news when nothing went wrong. To see it, add a `zone` argument that defaults to `"local"` (`$0` surcharge) versus `"regional"` (`$4` surcharge). Nothing is wrong when a parcel ships locally, so use `message()` to confirm the default.

```r
# Confirm the routine local zone default with message() and return the exact fee
shipping_cost <- function(weight_kg, zone = "local") {
  surcharge <- 0
  if (zone == "local") {
    message("Using local zone (0 surcharge).")
  } else if (zone == "regional") {
    surcharge <- 4
  }
  5 + 2 * weight_kg + surcharge
}
shipping_cost(10)
#> [1] 25
```

When you run this block, R prints `25` to normal output and sends `Using local zone (0 surcharge).` to its message stream. Calling `shipping_cost(10, zone = "regional")` skips the notice and returns `29` (`$5 + $2 * 10 + $4`).

=== step === concept
## Why message() Beats cat() and print()

Why not use `cat()` or `print()` for a routine notice? Run the block below to see what happens when a caller tries to silence `message()` and `cat()` with `suppressMessages()`. Inside `cat()`, `\n` adds a newline so the next output starts on its own line.

```r
# Compare message() against cat() under suppressMessages()
msg_quote <- function(weight_kg) {
  message("Using local zone (0 surcharge).")
  5 + 2 * weight_kg
}
cat_quote <- function(weight_kg) {
  cat("Using local zone (0 surcharge).\n")
  5 + 2 * weight_kg
}
suppressMessages(msg_quote(10))
suppressMessages(cat_quote(10))
#> [1] 25
#> Using local zone (0 surcharge).
#> [1] 25
```

The first `[1] 25` came from `msg_quote(10)`, with its message silenced. The second call printed `Using local zone (0 surcharge).` straight to normal output before returning `[1] 25`, and `print()` behaves the same way under `suppressMessages()`.

`message()` **writes to R's message stream, so callers can turn it off cleanly** with `suppressMessages()`. `cat()` and `print()` write straight to normal output, so `suppressMessages()` cannot hide them.

=== step === quiz
## Pick the Right Output Function

Match each shipping-desk situation to the R function that fits it best.

::match {"gate":true, "prompt":"Match each situation on the left with the matching R function on the right.", "pairs":[["weight_kg is NA, so no price can be computed","stop()"],["weight_kg is 32, capped at 25 kg before pricing","warning()"],["zone is local, using the default 0 surcharge","message()"],["text sent to normal output that suppressMessages() cannot hide","cat() or print()"]], "ok":"All four matched. Each condition level carries a clear contract: stop() halts, warning() cautions, message() informs, and cat() bypasses message suppression.", "no":"Think about whether R should halt, return a capped value, return a routine note, or print straight to standard output."}
::hint Remember which function lets `suppressMessages()` hide it and which function ignores `suppressMessages()`.

=== step === concept
## Dropping Noisy Call Headers With call. = FALSE

Now that you can pick the right signal (`stop()`, `warning()`, or `message()`), the next step is formatting its text so callers can act on it right away.

By default, `stop()` and `warning()` attach the function call header (`Error in ... :`). Suppose a user calls `shipping_cost(-4)` and an internal helper `check_weight(x)` fires `stop()`: the default header prints that internal helper name the caller never typed.

```r-static
# Default when shipping_cost(-4) delegates to internal helper check_weight(x):
#> Error in check_weight(x) : weight_kg must be positive.

# Default on a direct call:
#> Error in shipping_cost(-4) : weight_kg must be positive.

# With call. = FALSE:
#> Error: weight_kg must be positive.
```

Pass `call. = FALSE` (note the trailing dot in `call.`) inside `stop()` or `warning()` to drop that header so the explanation comes first. `message()` never prints a call header, so it does not take `call.`.

=== step === concept
## Three Parts of an Actionable Message

Once `call. = FALSE` clears away the call header, make the text earn its space with three concrete parts: **what went wrong**, **what value arrived**, and **how to fix it**.

<img src="www/lesson-diagrams/Errors-Warnings-and-Messages/anatomy-of-condition.svg" alt="Side-by-side comparison of default stop output versus call. = FALSE, plus three parts of an actionable message: what went wrong, value that arrived, and how to fix it" class="lesson-diagram">

Notice how `"weight_kg must be positive, got -4. Pass a number above 0."` gives the caller everything they need to repair the input immediately without opening your source code.

=== step === concept
## Applying call. = FALSE in shipping_cost()

Here both `stop()` and `warning()` in `shipping_cost()` use `call. = FALSE` and follow the three-part message rule.

```r
# Define shipping_cost() with clean, actionable error and warning text
shipping_cost <- function(weight_kg) {
  if (!is.numeric(weight_kg) || is.na(weight_kg) || weight_kg <= 0) {
    stop("weight_kg must be positive, got ", weight_kg, ". Pass a number above 0.", call. = FALSE)
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") exceeds 25 kg; capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
shipping_cost(8)
#> [1] 21
```

Notice there is no error or warning on `8` kg, so R simply returns `21`. If someone later enters `-4`, `"heavy"`, or `NA`, the error drops the call header and tells them exactly what arrived and how to fix it. If someone enters `32`, the warning prints the capped weight and points them to freight pricing while still returning `55`.

=== step === quiz
## Complete the Condition Rule

Fill both blanks to finish the rule for writing clean user-facing conditions.

::fill-blank {"gate":true, "prompt":"Pass ___ inside stop() or warning() to hide the noisy call prefix, and include the bad ___ plus a clear fix.", "blanks":["call. = FALSE","value"], "bank":["call. = FALSE","value","call. = TRUE","line number"], "ok":"Exactly right. call. = FALSE strips the call header, and printing the actual bad value alongside a fix helps the caller correct it in seconds.", "no":"Look for the option that turns off the function call header, and the concrete input detail that helps a user spot their mistake."}
::hint To turn the call header off, set `call.` to the logical opposite of `TRUE`.
::hint Telling someone weight_kg was wrong helps far more when you also print `-4` or `NA`.

=== step === tryit
## Write Your Own Input Guards

Finish `parcel_fee()` below by filling the two `____` blanks with the right condition functions.

- Halt execution when `weight_kg` is not numeric, `NA`, or `<= 0`.
- Keep running and cap at `25` kg when `weight_kg > 25`, while alerting the caller.
- Leave the final `parcel_fee(10)` line intact so you can confirm it returns `25`.

```r
# Add the matching condition function in each branch of parcel_fee()
parcel_fee <- function(weight_kg) {
  if (!is.numeric(weight_kg) || is.na(weight_kg) || weight_kg <= 0) {
    ____("weight_kg must be positive, got ", weight_kg, ". Pass a number above 0.", call. = FALSE)
  }
  if (weight_kg > 25) {
    ____("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
parcel_fee(10)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*parcel_fee[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*parcel_fee[ \\t]*(?:<-|=)(?![=]))(?=(?:weight_kg[ \\t]*<=[ \\t]*0[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?=(?:(?:base::)?stop[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?stop[ \\t]*[(]))(?!(?:(?:base::)?(?:warning|message)[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?(?:warning|message)[ \\t]*[(]))|(?![{])(?:base::)?stop[ \\t]*[(])|[^\"'#]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#])weight_kg[ \\t]*<=[ \\t]*0[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?=(?:(?:base::)?stop[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?stop[ \\t]*[(]))(?!(?:(?:base::)?(?:warning|message)[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?(?:warning|message)[ \\t]*[(]))|(?![{])(?:base::)?stop[ \\t]*[(])))(?=(?:weight_kg[ \\t]*>[ \\t]*25[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?=(?:(?:base::)?warning[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?warning[ \\t]*[(]))(?!(?:(?:base::)?(?:stop|message)[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?(?:stop|message)[ \\t]*[(]))|(?![{])(?:base::)?warning[ \\t]*[(])|[^\"'#]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#])weight_kg[ \\t]*>[ \\t]*25[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?=(?:(?:base::)?warning[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?warning[ \\t]*[(]))(?!(?:(?:base::)?(?:stop|message)[ \\t]*[(]|[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}])(?:base::)?(?:stop|message)[ \\t]*[(]))|(?![{])(?:base::)?warning[ \\t]*[(])))(?=(?:parcel_fee[ \\t]*[(][ \\t]*(?:weight_kg[ \\t]*=[ \\t]*)?10(?:\\.0+|L)?[ \\t]*[)]|[^\"'#]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#])parcel_fee[ \\t]*[(][ \\t]*(?:weight_kg[ \\t]*=[ \\t]*)?10(?:\\.0+|L)?[ \\t]*[)]))[\\s\\S]*$", "gate":true, "ok":"Nice work. Invalid or non-positive weights now halt with an actionable error, and overweight boxes return a capped quote with a clear warning.", "no":"Check both branches carefully: use the halting function for invalid weights and the caution function for capped weights above 25 kg."}
::hint First blank (inside the `weight_kg <= 0` branch): choose the condition function that stops execution immediately.
::hint Second blank (inside the `weight_kg > 25` branch): choose the condition function that warns the caller and still runs `weight_kg <- 25`.
::solution
```r
# Add the matching condition function in each branch of parcel_fee()
parcel_fee <- function(weight_kg) {
  if (!is.numeric(weight_kg) || is.na(weight_kg) || weight_kg <= 0) {
    stop("weight_kg must be positive, got ", weight_kg, ". Pass a number above 0.", call. = FALSE)
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
parcel_fee(10)
```

=== step === concept
## Silencing Routine Chatter With suppressMessages()

Now that your functions send clear signals, how do callers silence routine chatter without hiding real warnings? In a batch run of 500 local parcels, seeing `Using local zone (0 surcharge).` 500 times buries useful output. Wrapping the call in `suppressMessages()` silences that routine notice while letting warnings pass right through.

```r
# Silence routine messages while keeping overweight warnings visible
shipping_quote <- function(weight_kg, zone = "local") {
  if (zone == "local") {
    message("Using local zone (0 surcharge).")
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
suppressMessages(shipping_quote(10))
suppressMessages(shipping_quote(32))
#> [1] 25
#> [1] 55
```

When you click Run, the first call returns `25` with zero message clutter. The second call returns `55` and **still** displays `Warning message: weight_kg (32) capped at 25 kg. Use freight pricing.`

=== step === concept
## Why suppressWarnings() Should Stay Rare

Silencing warnings works with a similar wrapper, `suppressWarnings()`, but it carries a much bigger risk. Run this block to see what disappears when `as.numeric()` tries to convert text to numbers (called coercion).

```r
# Show how suppressWarnings() hides an unexpected NA coercion warning
raw_weights <- c("10", "oops")
as.numeric(raw_weights)
suppressWarnings(as.numeric(raw_weights))
#> [1] 10 NA
#> [1] 10 NA
```

Both lines return `10 NA`, yet the second hides `Warning message: NAs introduced by coercion` (meaning converting `"oops"` to a number failed and produced `NA`). Use `suppressMessages()` freely for **noisy routine notices**, and use `suppressWarnings()` **sparingly**, only around one exact call whose warning you already understand and expect. Neither wrapper catches errors from `stop()`.

=== step === quiz
## Safe vs Risky Suppression

Select every true statement about `suppressMessages()` and `suppressWarnings()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. suppressMessages() hides only message() notices and leaves warnings and return values intact, whereas suppressWarnings() can conceal real bugs like unexpected NAs.", "no":"Think about which output stream each helper touches, and remember that neither helper catches stop() errors."}
- `suppressMessages()` silences `message()` notices while keeping return values and warnings intact.
- `suppressMessages()` also hides text printed by `print()` or `cat()`.
- `suppressWarnings()` can hide unrelated bugs inside the wrapped code, such as an unexpected `NA`.
- `suppressWarnings()` prevents `stop()` errors from halting the script.

::hint Check what happened to `cat()` under `suppressMessages()` earlier, and remember `stop()` is a higher severity level than `warning()`.

=== step === concept
## Putting All Three Together

Here is the complete `shipping_cost()` calculator combining every piece: a `stop()` guard for broken inputs, a `warning()` for oversized parcels capped at `25` kg, and a `message()` for the local zone default. Both `stop()` and `warning()` pass `call. = FALSE` (`message()` never prints a call header).

```r
# Complete shipping calculator using stop(), warning(), and message() together
shipping_cost <- function(weight_kg, zone = "local") {
  if (!is.numeric(weight_kg) || is.na(weight_kg) || weight_kg <= 0) {
    stop("weight_kg must be positive, got ", weight_kg, ". Pass a number above 0.", call. = FALSE)
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  surcharge <- 0
  if (zone == "local") {
    message("Using local zone (0 surcharge).")
  } else if (zone == "regional") {
    surcharge <- 4
  }
  5 + 2 * weight_kg + surcharge
}
shipping_cost(8)
#> [1] 21
```

On `shipping_cost(8)`, the guard and overweight checks stay quiet, R sends `Using local zone (0 surcharge).` to the message stream, and the function returns `21` (`$5 + $2 * 8 + $0`).

=== step === quiz
## Trace One Call in Order

Drag these events into the exact order R runs them for `shipping_cost(32, zone = "regional")`. Recall how `shipping_cost()` works: it guards against non-numeric/`NA`/`<= 0` weights (`stop()`), caps weights above `25` kg (`warning()`), applies a `$0` local message or `$4` regional surcharge, and returns `5 + 2 * weight_kg + surcharge`.

::reorder {"gate":true, "prompt":"Order the execution from first event to final returned value.", "ok":"Exact sequence. Each guard runs top to bottom, the warning fires without stopping execution, weight_kg is capped at 25, and 59 is returned (5 + 50 + 4).", "no":"Trace the function from top to bottom. Watch how warning() runs before the capping assignment and surcharge calculation."}
- Caller invokes `shipping_cost(32, zone = "regional")`.
- The invalid-input guard checks `32` and evaluates to `FALSE`, so R continues.
- The overweight check finds `32 > 25` is `TRUE` and emits a `warning()`.
- Execution keeps going, sets `weight_kg <- 25`, and picks `surcharge <- 4` with no local message.
- R computes `5 + 2 * 25 + 4` and returns `59` alongside the warning.

::hint Check `zone == "regional"` carefully: does the local-zone `message()` fire on this call?

=== step === tryit
## Clean Up a Noisy Batch Call

Fix the two `____` blanks in this script without changing the function logic:

- Inside `warning()`, add the argument that drops the noisy function call header.
- Assign `quiet_total` the result of calling `check_parcel(10)` while silencing routine messages only (so any future overweight warning remains visible).

```r
# Drop the call header from warning() and silence only routine messages for quiet_total
check_parcel <- function(weight_kg, zone = "local") {
  if (zone == "local") {
    message("Using local zone (0 surcharge).")
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", ____)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
quiet_total <- ____
quiet_total
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*check_parcel[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*check_parcel[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*quiet_total[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*quiet_total[ \\t]*(?:<-|=)(?![=]))(?=(?:weight_kg[ \\t]*>[ \\t]*25[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?:[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}]))?|(?![{]))(?:base::)?warning[ \\t]*[(][^\"'#()]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$)|[(][^\"'#()]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#()]*)*[)])[^\"'#()]*)*,(?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*call\\.[ \\t]*=[ \\t]*(?:FALSE|F)(?![\\w.])|[^\"'#]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#])weight_kg[ \\t]*>[ \\t]*25[ \\t]*[)](?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*(?:[{](?:[^\"'#}]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#}]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#}]))?|(?![{]))(?:base::)?warning[ \\t]*[(][^\"'#()]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$)|[(][^\"'#()]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#()]*)*[)])[^\"'#()]*)*,(?:[ \\t\\n]*#[^\\n]*(?:\\n|$))*[ \\t\\n]*call\\.[ \\t]*=[ \\t]*(?:FALSE|F)(?![\\w.])))(?!(?:(?:base::)?suppressWarnings[ \\t]*[(]|[^\"'#]*(?:(?:\"(?:\\x5C[\\s\\S]|[^\"\\x5C])*\"|'(?:\\x5C[\\s\\S]|[^'\\x5C])*'|#[^\\n]*(?:\\n|$))[^\"'#]*)*(?:#[^\\n]*(?:\\n|$)|[^\\w.:\"'#])(?:base::)?suppressWarnings[ \\t]*[(]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*quiet_total[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*)?(?:(?:base::)?suppressMessages[ \\t]*[(][ \\t\\n]*(?:expr[ \\t]*=[ \\t]*)?(?:check_parcel[ \\t]*[(][ \\t]*(?:(?:weight_kg[ \\t]*=[ \\t]*)?10(?:\\.0+|L)?(?:[ \\t]*,[ \\t]*(?:zone[ \\t]*=[ \\t]*)?[\"']local[\"'])?|zone[ \\t]*=[ \\t]*[\"']local[\"'][ \\t]*,[ \\t]*weight_kg[ \\t]*=[ \\t]*10(?:\\.0+|L)?)[ \\t]*[)]|[{][ \\t\\n]*check_parcel[ \\t]*[(][ \\t]*(?:(?:weight_kg[ \\t]*=[ \\t]*)?10(?:\\.0+|L)?(?:[ \\t]*,[ \\t]*(?:zone[ \\t]*=[ \\t]*)?[\"']local[\"'])?|zone[ \\t]*=[ \\t]*[\"']local[\"'][ \\t]*,[ \\t]*weight_kg[ \\t]*=[ \\t]*10(?:\\.0+|L)?)[ \\t]*[)][ \\t\\n]*[}])[ \\t\\n]*[)]|check_parcel[ \\t]*[(][ \\t]*(?:(?:weight_kg[ \\t]*=[ \\t]*)?10(?:\\.0+|L)?(?:[ \\t]*,[ \\t]*(?:zone[ \\t]*=[ \\t]*)?[\"']local[\"'])?|zone[ \\t]*=[ \\t]*[\"']local[\"'][ \\t]*,[ \\t]*weight_kg[ \\t]*=[ \\t]*10(?:\\.0+|L)?)[ \\t]*[)][ \\t]*\\|>[ \\t\\n]*(?:base::)?suppressMessages[ \\t]*[(][ \\t]*[)])(?:[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean finish. Warnings drop the noisy call header, quiet_total returns 25 with no routine message, and real warnings still surface.", "no":"Check both blanks: add the argument that hides the call header inside warning(), and wrap check_parcel(10) in the helper that hides only messages (never warnings)."}
::hint First blank (inside `warning(...)`): pass the named argument with a trailing dot (`call.`) set to `FALSE`.
::hint Second blank (`quiet_total`): wrap `check_parcel(10)` in `suppressMessages(...)`, not `suppressWarnings(...)`.
::solution
```r
# Drop the call header from warning() and silence only routine messages for quiet_total
check_parcel <- function(weight_kg, zone = "local") {
  if (zone == "local") {
    message("Using local zone (0 surcharge).")
  }
  if (weight_kg > 25) {
    warning("weight_kg (", weight_kg, ") capped at 25 kg. Use freight pricing.", call. = FALSE)
    weight_kg <- 25
  }
  5 + 2 * weight_kg
}
quiet_total <- suppressMessages(check_parcel(10))
quiet_total
```

=== step === concept
## Choosing the Right Signal at a Glance

Use this table whenever you write a guard or notice in your own functions:

| Function | Halts execution? | Function still returns a value? | Silenced by `suppressMessages()`? | Best for |
|---|---|---|---|---|
| `stop()` | Yes | No | No | Broken inputs that yield nonsense |
| `warning()` | No | Yes | No | Capped, fallback, or incomplete results |
| `message()` | No | Yes | Yes | Routine defaults and notices |
| `cat()` / `print()` | No | Yes | No | Explicit console display, not conditions |

Pair `stop()` and `warning()` with `call. = FALSE` and three concrete pieces: what went wrong, what value arrived, and how to fix it. Silence routine chatter freely with `suppressMessages()`, and keep `suppressWarnings()` rare so real bugs stay visible.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Advanced R, Chapter 8: Conditions](https://adv-r.hadley.nz/conditions.html)
- [Base R documentation: stop()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/stop.html)
- [Base R documentation: warning()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/warning.html)
- [Base R documentation: message()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/message.html)

=== step === complete
## Clear Signals Ready

You can now choose cleanly between `stop()` to halt on broken inputs, `warning()` to flag capped or risky return values, and `message()` for silenceable routine notices. You also know how to drop noisy call headers with `call. = FALSE`, state what went wrong with the bad value and a fix, and use `suppressMessages()` without hiding real warnings behind `suppressWarnings()`.

In the next lesson, you will build on these signals by catching errors safely and writing compact input checks with `tryCatch()` and `stopifnot()`.
