---
title: "R Foundations Lesson 2: tryCatch and Input Validation"
description: "Validate function inputs early with stopifnot() and explicit stop() checks, then recover cleanly from errors, warnings, and cleanup steps with tryCatch()."
keywords: "tryCatch R, stopifnot R, input validation R, conditionMessage R, error handling R, warning handler R, finally block R"
mathjax: false
webr: true
curriculum_id: "1.7.2"
post_type: "LESSON"
course_id: "nr-debugging"
course_title: "R Foundations: Debugging"
course_lesson: "2"
course_total: "3"
course_landing: "R-Foundations-Debugging-Course.html"
course_prev: "Errors-Warnings-and-Messages.html"
course_next: "Debugging-Tools-in-R.html"
lesson_access: "free"
catalog_blurb: "Validate function inputs early and recover cleanly from batch errors."
target_minutes: "12"
---

=== step === cover
## tryCatch and Input Validation

<img src="www/lesson-scenes/tryCatch-and-Input-Validation.webp" alt="Wooden hotel key-tag chute with four kraft-tan tags queued behind an emerald gate arch jammed by one crooked amber tag while one passed emerald tag rests ahead" class="lesson-scene-img">

Every Monday, your small lakeside hotel runs one R function, `room_quote()`, across six bookings to calculate each stay's subtotal before tax.

This week, room 103 arrived with a refunded rate of `-120` for 3 nights, and room 105 had a missing rate (`NA`). Multiply blindly and it returns `-360`, shrinking the weekly total. Stop with an error and the batch halts at room 103, leaving rooms 104, 105, and 106 unpriced.

How do you stop bad inputs at the door without letting one broken booking crash the whole Monday run?

=== step === concept
## Why Silent Bad Math Hurts Most

Start with the simplest possible `room_quote()` function, before adding any safety checks. Run it on one normal booking, one refunded negative rate, and one zero-night entry.

```r
# Unguarded quote function run on one good and two bad bookings
room_quote <- function(nightly_rate, nights) {
  nightly_rate * nights
}
room_quote(140, 3)
#> [1] 420
room_quote(-120, 3)
#> [1] -360
room_quote(160, 0)
#> [1] 0
```

The first call quotes `420`, which is right. The other two calls return `-360` and `0` with zero complaint from R.

Those wrong numbers blend smoothly into a report or weekly sum. A noisy crash gets fixed right away, while silent bad math can sit unnoticed for weeks.

=== step === quiz
## Predict the Unguarded Output

Without any input checks inside `room_quote()`, what happens if a booking arrives with `nights = -2`?

::predict {"correct":2, "gate":true, "code":"room_quote(160, -2)", "ok":"Right. R happily multiplies 160 by -2 and returns -320 without raising any error or warning.", "no":"Look at the body of room_quote(): it only multiplies nightly_rate by nights, with no check on sign."}
- Stops with an error
- Returns -320
- Returns NA
::hint Ask whether R itself knows that a hotel stay cannot last -2 nights.

=== step === concept
## Fail Fast at the Door with stopifnot()

To stop bad values from poisoning downstream math, add **up-front input validation** at the top of the function. `stopifnot()` checks one or more rules and halts immediately if any rule is not `TRUE`.

```r
# Add plain stopifnot() checks before multiplying
room_quote <- function(nightly_rate, nights) {
  stopifnot(is.numeric(nightly_rate), nightly_rate > 0, is.numeric(nights), nights >= 1)
  nightly_rate * nights
}
room_quote(140, 3)
#> [1] 420
```

Valid bookings like `(140, 3)` pass every check and still return `420`.

When room 103 arrives with `-120`, `stopifnot()` stops before the multiplication ever runs (shown as static output so this page keeps running):

```r-static
# Expected error when a negative rate hits plain stopifnot()
room_quote(-120, 3)
#> Error in room_quote(-120, 3) : nightly_rate > 0 is not TRUE
#> Calls: room_quote -> stopifnot
#> Execution halted
```

That error points straight to the broken rule instead of handing back `-360`.

=== step === concept
## Watch Out for Text and NA

Plain `stopifnot()` catches text and missing numbers too, though its default wording can surprise you:

```r-static
# Expected errors for text and missing numeric inputs
room_quote("180", 2)
#> Error in room_quote("180", 2) : is.numeric(nightly_rate) is not TRUE
room_quote(NA_real_, 2)
#> Error in room_quote(NA_real_, 2) : nightly_rate > 0 is not TRUE
```

Notice the first line: `"180"` is character text, so it fails `is.numeric()` directly.

On the second line, plain `NA` is logical, while `NA_real_` is numeric (double), so it lives inside numeric columns and passes `is.numeric()`. Then `NA_real_ > 0` evaluates to `NA`, which `stopifnot()` treats as not `TRUE` and rejects.

=== step === quiz
## Which Rule Rejects NA_real_?

With plain `stopifnot(is.numeric(nightly_rate), nightly_rate > 0)` inside `room_quote()`, which error fires when `room_quote(NA_real_, 2)` runs?

::predict {"correct":2, "gate":true, "code":"room_quote(NA_real_, 2)", "ok":"Right. Because NA_real_ is typed as numeric (double), it passes is.numeric(nightly_rate) and then fails the positive-rate check.", "no":"Remember the type of NA_real_: it is a numeric missing value, so the first check passes."}
- The numeric check fails (is.numeric)
- The positive-rate check fails
- No error; it returns NA
::hint Check whether NA_real_ is logical or numeric inside a numeric column.

=== step === concept
## The Multi-Value Vector Trap

There is one more trap. Plain `stopifnot()` accepts a vector whenever every element passes, so passing two rates at once slips right through:

```r
# Plain stopifnot() lets a length-2 vector pass when all elements are > 0
room_quote <- function(nightly_rate, nights) {
  stopifnot(is.numeric(nightly_rate), nightly_rate > 0, is.numeric(nights), nights >= 1)
  nightly_rate * nights
}
room_quote(c(140, 185), 2)
#> [1] 280 370
```

Returning two subtotals (`280` and `370`) breaks code expecting one booking. Adding `length(nightly_rate) == 1` and `length(nights) == 1` forces each input to be a single value.

Next, we combine the type, length, missing-value, and range checks into one guard that closes all three traps at once.

=== step === concept
## Bundling One Input's Checks With &&

Plain commas inside `stopifnot()` work fine for unnamed checks. Soon, however, we want to attach one plain-English label to an entire group of checks for one argument, and a label can only wrap a single expression.

Watch what happens when you bundle checks for one input with `&&` instead of commas:

```r
# && evaluates left to right and stops at the first FALSE
length(c(140, 185)) == 1 && c(140, 185) > 0
#> [1] FALSE
is.numeric(NA_real_) && !is.na(NA_real_) && NA_real_ > 0
#> [1] FALSE
```

Both lines return a single `FALSE`:

- On line 1, `length(c(140, 185)) == 1` is `FALSE`, so R stops right there and never evaluates `c(140, 185) > 0` (which would otherwise fail `&&` because it has length 2).
- On line 2, `!is.na(NA_real_)` is `FALSE`, so R stops before `NA_real_ > 0` can produce `NA`.

In `stopifnot()`, `&&` **short-circuits** from left to right and bundles all checks for one input into one `TRUE`/`FALSE` rule. Next, we plug both `&&` guards into `room_quote()` so you can see them block all three traps before we add plain-English labels.

=== step === concept
## Closing All Three Gaps Together

Now combine `is.numeric()`, `length() == 1`, `!is.na()`, and the range check with `&&` inside `room_quote()` (shown as static output so this page keeps running):

```r-static
# Strict single-value guard rejects vectors, text, and NA_real_
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0,
    is.numeric(nights) && length(nights) == 1 &&
      !is.na(nights) && nights >= 1
  )
  nightly_rate * nights
}
room_quote(c(140, 185), 2)
#> Error in room_quote(c(140, 185), 2) : 
#>   is.numeric(nightly_rate) && length(nightly_rate) == 1 && !is.na(nightly_rate) &&  .... is not TRUE
room_quote("180", 2)
#> Error in room_quote("180", 2) : 
#>   is.numeric(nightly_rate) && length(nightly_rate) == 1 && !is.na(nightly_rate) &&  .... is not TRUE
room_quote(NA_real_, 2)
#> Error in room_quote(NA_real_, 2) : 
#>   is.numeric(nightly_rate) && length(nightly_rate) == 1 && !is.na(nightly_rate) &&  .... is not TRUE
```

All three bad inputs stop before multiplying. Bundling the checks with `&&` temporarily prints that truncated `.... is not TRUE` line, which sets up giving each bundled rule a plain-English name right after this quick check.

=== step === quiz
## Which Inputs Pass the Strict Guard?

Consider this single-booking guard: `is.numeric(x) && length(x) == 1 && !is.na(x) && x > 0`. Select every value of `x` that passes all four checks.

::multi-select {"correct":[1,4], "gate":true, "ok":"Yes. Both 140 and 210.5 are single, non-missing, positive numbers. Text and length-2 vectors fail before the positivity check even runs.", "no":"Test all four checks in order: numeric, length 1, not NA, and strictly positive."}
- 140
- "180"
- c(140, 185)
- 210.5
::hint Remember that quoted digits are text, and c(140, 185) has length 2.

=== step === concept
## Write Readable Rules with Named stopifnot()

Default messages like `nightly_rate > 0 is not TRUE` expose raw code instead of explaining the business rule. Give each rule a plain-English name with `=`, and R prints that name when the check fails.

```r
# Named stopifnot() rules describe what failed in plain words
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be a single non-missing number" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate),
    "nightly_rate must be positive" = nightly_rate > 0,
    "nights must be a whole number >= 1" =
      is.numeric(nights) && length(nights) == 1 &&
      !is.na(nights) && nights >= 1 && nights == floor(nights)
  )
  nightly_rate * nights
}
room_quote(185, 2)
#> [1] 370
```

A valid booking (185 for 2 nights) returns `370`. Here is what a teammate sees on a bad rate, compared to the earlier raw output:

```r-static
# Expected error with a named stopifnot() rule
room_quote(-120, 3)
#> Error in room_quote(-120, 3) : nightly_rate must be positive
#> Calls: room_quote -> stopifnot
#> Execution halted
```

Adding `nights == floor(nights)` also blocks fractional stays like `2.5` nights, because `2.5` does not equal `floor(2.5)` (`2`).

=== step === concept
## Build Dynamic Messages with if (...) stop()

Named `stopifnot()` rules are fixed strings. When you want the offending value inside the message, use an explicit `if (...) stop(..., call. = FALSE)` guard. Adding `call. = FALSE` (from Lesson 1) hides the noisy function-call prefix.

Notice the logic flip from `&&` to `||`: with `stopifnot()` every rule must be `TRUE`, whereas with `if (...) stop()` R checks left to right and halts as soon as any single failure test is `TRUE`.

```r
# Explicit if-stop guards let you embed the bad value with paste0()
room_quote_dyn <- function(nightly_rate, nights) {
  if (!is.numeric(nightly_rate) || length(nightly_rate) != 1 || is.na(nightly_rate)) {
    stop("nightly_rate must be a single non-missing number.", call. = FALSE)
  }
  if (nightly_rate <= 0) {
    stop(paste0("Expected positive nightly_rate, got ", nightly_rate, "."), call. = FALSE)
  }
  nightly_rate * nights
}
room_quote_dyn(210, 4)
#> [1] 840
```

A valid booking (210 for 4 nights) returns `840`. On room 103 (`-120`), R prints the exact bad number with no call header:

```r-static
# Expected dynamic error message with no call header
room_quote_dyn(-120, 3)
#> Error: Expected positive nightly_rate, got -120.
```

=== step === concept
## Why is.na() Must Come Before <= 0

In `if (...) stop()`, always check `is.na()` before comparing with `<= 0`. Without the missing-value check first, `if (NA_real_ <= 0)` crashes with a confusing error:

```r-static
# Expected crash when NA reaches an if condition directly
if (NA_real_ <= 0) stop("nightly_rate must be positive.", call. = FALSE)
#> Error in if (NA_real_ <= 0) stop("nightly_rate must be positive.", call. = FALSE) :
#>   missing value where TRUE/FALSE needed
```

`if (...)` cannot branch on a missing value because `NA_real_ <= 0` evaluates to `NA`, which is neither `TRUE` nor `FALSE`.

=== step === quiz
## Choose the Right Guard Helper

Fill each blank with the base R tool that fits that job.

::fill-blank {"gate":true, "prompt":"For a quick fixed-message check use ___, for a dynamic message built with paste0() use ___, and to omit the function call prefix add ___.", "blanks":["stopifnot()","stop()","call. = FALSE"], "bank":["stopifnot()","stop()","call. = FALSE","warning()","message()"], "ok":"Spot on. stopifnot() handles clean rule assertions, stop() accepts dynamic strings, and call. = FALSE trims the call prefix.", "no":"Remember: warning() and message() do not halt a bad input. Match the two error-throwing tools and the prefix argument."}
::hint Two blanks are the error-raising functions; the third blank is an argument passed to stop().

=== step === tryit
## Practice: Guard a Discount Calculator

Add up-front validation inside `discount_amount(price, pct)` so bad inputs fail before `price * pct` runs. Use `stopifnot()` (plain or named) or `if (...) stop(...)` to require:

- `price` is numeric, not `NA`, and greater than `0`. Adding `length(price) == 1` also guards against multi-value vectors.
- `pct` is not `NA` and sits between `0` and `1` inclusive. Adding `is.numeric(pct)` and `length(pct) == 1` protects against text and multi-value vectors too.

Keep the call `discount_amount(200, 0.15)` at the bottom so the code runs cleanly and returns `30`.

```r
# Add an input check so invalid prices or discounts stop early
discount_amount <- function(price, pct) {
  ____
  price * pct
}
discount_amount(200, 0.15)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*discount_amount\\s*[(]\\s*200\\s*,\\s*0\\.15\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*discount_amount\\s*(?:<-|=)\\s*function\\s*[(]\\s*price\\s*,\\s*pct\\s*[)]\\s*\\{(?![\\s\\S]*\\bif\\s*[(]\\s*(?:FALSE|F|0|!\\s*T(?:RUE)?)\\s*[)](?:\\s|#[^\\n]*(?=\\n|$))*(?:\\{[^}]*)?\\bstop(?:ifnot)?\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*price\\s*\\*\\s*pct(?![\\w.]))(?:(?![\\s\\S]*\\bstopifnot\\s*[(](?:[^#\"')(|]|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()|]|[(][^\"')()|]*[)])*[)])*[|])(?!(?:[^#\"'p!]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*'|!(?!\\s*(?:[(]|(?:base::)?is\\.numeric\\b)))*!\\s*(?:is\\.numeric\\s*[(]\\s*price\\s*[)]|[(](?!\\s*(?:base::)?is\\.na\\s*[(]\\s*(?:price|pct)\\s*[)]\\s*[)])(?:[^\"')()]|[(][^\"')()]*[)])*(?:is\\.numeric\\s*[(]\\s*price\\s*[)]|is\\.na\\s*[(]\\s*(?:price|pct)\\s*[)]|price\\s*>|0\\s*<|pct\\s*[<>]=|0\\s*<=|1\\s*>=)))(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bstopifnot\\s*[(](?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*\\bis\\.numeric\\s*[(]\\s*price\\s*[)](?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*(?:!\\s*(?:[(]\\s*)?(?:base::)?is\\.na\\s*[(]\\s*price\\s*[)]|\\bis\\.na\\s*[(]\\s*price\\s*[)]\\s*(?:==\\s*F|!=\\s*T))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*(?:\\bprice\\s*>\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<\\s*price(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T))))(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bstopifnot\\s*[(](?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*(?:!\\s*(?:[(]\\s*)?(?:base::)?is\\.na\\s*[(]\\s*pct\\s*[)]|\\bis\\.na\\s*[(]\\s*pct\\s*[)]\\s*(?:==\\s*F|!=\\s*T))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*(?:\\bpct\\s*>=\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<=\\s*pct(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:#[^\\n]*(?=\\n|$)|[^#\"'),;&=:\\s]|\"[^\"]*\"|'[^']*'|[(](?:[^\"')()]|[(][^\"')()]*[)])*[)])*[,;&=:\\s])*(?:[(]\\s*)*(?:\\bpct\\s*<=\\s*1(?:\\.0+)?(?![\\d.])|1(?:\\.0+)?(?![\\d.])\\s*>=\\s*pct(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T))))|(?!(?:(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*)\\bif\\s*[(](?:[^\"'()!]|!(?!\\s*[(])|[(](?:[^\"'()]|[(][^\"'()]*[)])*[)])*!\\s*[(](?:[^\"'()|]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[|])(?!(?:(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*)\\bif\\s*[(](?:!\\s*[(](?:[^\"'()|]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[)]|[^()&!]|!(?!\\s*[(])|[(][^()&]*[)])*(?:&|[(][^()&]*&|[(][^()&]*[(][^()&]*&))(?:(?!(?:(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*)\\bif\\s*[(][^;{}]*!\\s*[(][^;{}]*&)(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*(?:!\\s*(?:[(]\\s*)?(?:base::)?is\\.numeric\\s*[(]\\s*price\\s*[)]|\\bis\\.numeric\\s*[(]\\s*price\\s*[)]\\s*(?:==\\s*F|!=\\s*T))(?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*\\bis\\.na\\s*[(]\\s*price\\s*[)](?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*(?:\\bprice\\s*<=\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*>=\\s*price(?![\\w.])|!\\s*[(]\\s*(?:\\bprice\\s*>\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<\\s*price(?![\\w.]))\\s*[)])(?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*\\bis\\.na\\s*[(]\\s*pct\\s*[)](?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*(?:\\bpct\\s*<\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*>\\s*pct(?![\\w.])|!\\s*[(]\\s*(?:\\bpct\\s*>=\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<=\\s*pct(?![\\w.]))\\s*[)])(?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(](?:[^;\"'{}]*[|(\\s,:])?\\s*(?:\\bpct\\s*>\\s*1(?:\\.0+)?(?![\\d.])|1(?:\\.0+)?(?![\\d.])\\s*<\\s*pct(?![\\w.])|!\\s*[(]\\s*(?:\\bpct\\s*<=\\s*1(?:\\.0+)?(?![\\d.])|1(?:\\.0+)?(?![\\d.])\\s*>=\\s*pct(?![\\w.]))\\s*[)])(?!\\s*(?:==\\s*F|!=\\s*T))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])|(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(][^;{}]*!\\s*[(](?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*\\bis\\.numeric\\s*[(]\\s*price\\s*[)](?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*(?:!\\s*(?:[(]\\s*)?(?:base::)?is\\.na\\s*[(]\\s*price\\s*[)]|\\bis\\.na\\s*[(]\\s*price\\s*[)]\\s*(?:==\\s*F|!=\\s*T))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*(?:\\bprice\\s*>\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<\\s*price(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T)))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(])(?=(?:[^#\"'p]|p(?!rice\\s*\\*\\s*pct)|#[^\\n]*(?=\\n|$)|\"[^\"]*\"|'[^']*')*\\bif\\s*[(][^;{}]*!\\s*[(](?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*(?:!\\s*(?:[(]\\s*)?(?:base::)?is\\.na\\s*[(]\\s*pct\\s*[)]|\\bis\\.na\\s*[(]\\s*pct\\s*[)]\\s*(?:==\\s*F|!=\\s*T))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*(?:\\bpct\\s*>=\\s*0(?:\\.0+)?(?![\\d.])|0(?:\\.0+)?(?![\\d.])\\s*<=\\s*pct(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T)))(?=(?:(?:[^\"'()|&,:\\s]|[(](?:[^\"'()|]|[(][^\"'()|]*[)])*[)])*[&,:\\s(])*(?:\\bpct\\s*<=\\s*1(?:\\.0+)?(?![\\d.])|1(?:\\.0+)?(?![\\d.])\\s*>=\\s*pct(?![\\w.]))(?!\\s*(?:==\\s*F|!=\\s*T)))[^;{}]*[)]\\s*(?:\\{[^#}]*)?\\bstop\\s*[(]))))[\\s\\S]*$", "gate":true, "ok":"Nice guard. Bad prices, missing values, and out-of-range discounts now stop before multiplying, while (200, 0.15) returns 30.", "no":"Make sure your blank uses stopifnot() or stop() before multiplying, checks is.numeric(price), !is.na() on both price and pct, price above 0, and both the 0 and 1 bounds on pct (with || between failure tests inside if (...) stop(), or comma or double ampersand inside stopifnot())."}
::hint Replace ____ with a stopifnot() call (or two if (...) stop(...) checks) placed before price * pct.
::hint Check is.numeric(price), is.na(price), price above 0, is.na(pct), and pct between 0 and 1 inclusive (or the negated forms inside if (...) stop()).
::solution
```r
# Add an input check so invalid prices or discounts stop early
discount_amount <- function(price, pct) {
  stopifnot(
    "price must be a single positive number" =
      is.numeric(price) && length(price) == 1 && !is.na(price) && price > 0,
    "pct must be a single number from 0 to 1" =
      is.numeric(pct) && length(pct) == 1 && !is.na(pct) && pct >= 0 && pct <= 1
  )
  price * pct
}
discount_amount(200, 0.15)
```

=== step === concept
## Why Validation Alone Stops the Whole Batch

Now watch what happens when Monday's six bookings run through a plain `for` loop with no safety net around `room_quote()`.

Rooms 101 and 102 succeed. Then room 103 carries `nightly_rate = -120`:

```r-static
# Unprotected loop halts at room 103 before rows 104 to 106 run
bookings <- data.frame(
  room = c(101, 102, 103, 104, 105, 106),
  nightly_rate = c(140, 185, -120, 210, NA_real_, 160),
  nights = c(3, 2, 3, 4, 2, 16)
)
for (i in seq_len(nrow(bookings))) {
  total <- room_quote(bookings$nightly_rate[i], bookings$nights[i])
  cat("Priced room", bookings$room[i], ":", total, "\n")
}
#> Priced room 101 : 420
#> Priced room 102 : 370
#> Error in room_quote(bookings$nightly_rate[i], bookings$nights[i]) :
#>   nightly_rate must be positive
#> Calls: room_quote -> stopifnot
#> Execution halted
```

Validation did its job and blocked `-360`, yet the loop died on row 3. Rooms 104, 105, and 106 never got priced. (Here `seq_len(nrow(bookings))` steps `i` safely from `1` through `6`, and runs zero times if a table ever arrives empty.)

To keep the rest of the batch running, pair **up-front input validation** inside the function with a second defense: **graceful recovery** with `tryCatch()` around the call.

=== step === concept
## Recover Cleanly with tryCatch() and error

`tryCatch()` wraps one risky expression. When that expression throws an error, R jumps straight to your `error = function(e)` handler instead of crashing the script.

```r
# Catch a failing room_quote() call, print its message, and return NA_real_
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be a single non-missing number" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate),
    "nightly_rate must be positive" = nightly_rate > 0
  )
  nightly_rate * nights
}
result <- tryCatch(
  room_quote(-120, 3),
  error = function(e) {
    cat("Skipped booking:", conditionMessage(e), "\n")
    NA_real_
  }
)
result
#> Skipped booking: nightly_rate must be positive
#> [1] NA
```

R passes the error object into `e`. Calling `conditionMessage(e)` extracts just the plain text (`"nightly_rate must be positive"`), with no extra call trace.

Returning `NA_real_` (which prints as `NA`) keeps `result` numeric while visibly marking the booking as unpriced. Nothing crashed, and the bad row is clearly flagged.

=== step === concept
## Two Defenses Working Together

The diagram below puts both layers side by side: `stopifnot()` guards the doorway inside `room_quote()`, while `tryCatch()` wraps the call in the batch loop so errors turn into `NA_real_` and the next booking still runs.

<img src="www/lesson-diagrams/tryCatch-and-Input-Validation/two-defenses-flow.svg" alt="Two-layer defense diagram showing stopifnot guarding the doorway inside room_quote and tryCatch wrapping the call in the batch loop so errors become NA_real_ and the next row still runs" class="lesson-diagram">

Keeping validation inside the function and recovery in the caller lets you reuse `room_quote()` anywhere while letting each batch decide how to handle failures.

=== step === quiz
## Predict What tryCatch() Returns on Success

When the wrapped expression runs with no error, what does `tryCatch()` return?

::predict {"correct":2, "gate":true, "code":"tryCatch(room_quote(140, 3), error = function(e) NA_real_)", "ok":"Right. When no error occurs, tryCatch() skips the error handler completely and returns 420.", "no":"The error handler only runs when the expression actually raises an error."}
- NA
- 420
- "nightly_rate must be positive"
::hint Ask whether room_quote(140, 3) passes every check inside stopifnot().

=== step === concept
## The Warning Trap: Immediate Exit

Now suppose `room_quote()` raises a `warning()` when a stay exceeds 14 nights (like room 106 with `nights = 16`), asking staff to review it manually.

<img src="www/lesson-diagrams/tryCatch-and-Input-Validation/trycatch-warning-exit.svg" alt="Control flow diagram showing room_quote(160, 16) hitting warning(), exiting immediately to the warning handler returning NA_real_, and skipping the remaining lines" class="lesson-diagram">

Watch what `cat("Continuing math...\n")` prints when a `warning` handler catches that warning inside `tryCatch()` (only the `warning()` and `cat()` lines are new inside `room_quote()`):

```r
# Prove that tryCatch() exits immediately when it catches a warning
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  if (nights > 14) warning("Long stay needs manual review.", call. = FALSE)
  cat("Continuing math...\n")
  nightly_rate * nights
}
res_w <- tryCatch(
  room_quote(160, 16),
  warning = function(w) {
    cat("Caught warning:", conditionMessage(w), "\n")
    NA_real_
  }
)
res_w
#> Caught warning: Long stay needs manual review.
#> [1] NA
```

Notice `"Continuing math..."` never printed, and `res_w` is `NA`, not `2560`!

In R, `tryCatch(..., warning = function(w) ...)` **exits the expression immediately** the instant a warning fires. It never pauses to log and then resumes the rest of the function; instead, `tryCatch()` returns whatever the warning handler returns.

That makes `warning =` ideal when you want to divert a flagged stay to manual review with `NA_real_`, and surprising if you expected the multiplication line afterward to still run.

=== step === quiz
## Predict the Warning Handler Trace

Trace this small function carefully when wrapped in `tryCatch()` with a `warning` handler:

```r-static
# Function that warns before printing Done and returning 99
check_fn <- function() {
  warning("Check rate", call. = FALSE)
  print("Done")
  99
}
```

::predict {"correct":3, "gate":true, "code":"tryCatch(check_fn(), warning = function(w) -1)", "ok":"Exactly right. Catching the warning exits check_fn() immediately, skipping print(\"Done\") and returning -1.", "no":"Remember how tryCatch() behaves on a warning: control leaves check_fn() at the warning() line and never goes back."}
- Prints "Done" and returns 99
- Prints "Done" and returns -1
- Skips "Done" and returns -1
::hint Look at which line runs right after warning() fires inside tryCatch().

=== step === concept
## Run Cleanup on Success with finally

Sometimes a task needs a cleanup step, such as closing a connection or clearing a tracking flag, whether the call succeeded or failed. Put that code inside `finally = { ... }`.

Suppose `audit_open` tracks whether your Monday audit log is still open. First run a valid booking and verify that `finally` closes `audit_open` without replacing the quote:

```r
# finally runs cleanup on a valid call without replacing 420
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  nightly_rate * nights
}
audit_open <- TRUE
ok_val <- tryCatch(
  room_quote(140, 3),
  error = function(e) NA_real_,
  finally = { audit_open <- FALSE; cat("Audit closed.\n") }
)
cat("ok_val:", ok_val, "audit_open:", audit_open, "\n")
#> Audit closed.
#> ok_val: 420 audit_open: FALSE
```

`"Audit closed."` printed and `audit_open` flipped to `FALSE`, while `ok_val` stayed `420`.

=== step === concept
## finally Still Runs When an Error Fires

Now reset `audit_open <- TRUE` and pass room 103's invalid `-120` rate through the same `tryCatch()` block:

```r
# finally still closes the audit flag when an error triggers
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  nightly_rate * nights
}
audit_open <- TRUE
err_val <- tryCatch(
  room_quote(-120, 3),
  error = function(e) NA_real_,
  finally = { audit_open <- FALSE; cat("Audit closed.\n") }
)
cat("err_val:", err_val, "audit_open:", audit_open, "\n")
#> Audit closed.
#> err_val: NA audit_open: FALSE
```

Again, `"Audit closed."` printed and `audit_open` flipped to `FALSE`. In both runs, `finally` ran its cleanup without overwriting the returned value (`420` on success, `NA` on error).

=== step === quiz
## Match Each Tool to Its Job

Pair each validation or `tryCatch()` piece with what it actually does.

::match {"gate":true, "prompt":"Match each tool on the left to its exact behavior on the right.", "pairs":[["stopifnot()","Stops the function immediately when a rule is FALSE or NA"],["conditionMessage(e)","Reads the plain message string from an error or warning object"],["warning = function(w)","Exits the expression right away and returns the handler value"],["finally = { ... }","Runs cleanup on both success and failure without changing the return value"]], "ok":"Clean match across all four pieces of the toolkit.", "no":"Check which piece runs inside the function doorway, which reads text from the object, which exits early on a warning, and which always runs cleanup."}
::hint Remember that finally never replaces the return value from tryCatch().

=== step === quiz
## Order the Defensive Batch Steps

Arrange these four steps in the exact order they execute for a failing booking inside a protected batch loop.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"Exact sequence: enter tryCatch(), validate inside room_quote(), handle the error and return NA_real_, then run finally cleanup.", "no":"Trace one booking from the moment the loop calls room_quote() until cleanup runs at the end."}
- Enter tryCatch() around the room_quote() call in the loop
- stopifnot() rejects the negative nightly_rate inside room_quote()
- error = function(e) records conditionMessage(e) and returns NA_real_
- finally closes the audit flag after the handler finishes
::hint The loop must enter tryCatch() before room_quote() is called, and finally always runs last.

=== step === concept
## Prepare the Six Bookings and Empty Result Vectors

Put both defenses together across all six Monday bookings. First build the six-row `bookings` table and pre-allocate three empty six-slot vectors to hold each row's outcome:

```r
# Build Monday's six bookings and pre-allocate empty six-slot result vectors
bookings <- data.frame(
  room = 101:106,
  nightly_rate = c(140, 185, -120, 210, NA_real_, 160),
  nights = c(3, 2, 3, 4, 2, 16)
)
totals <- numeric(6)     # empty 6-slot vectors to fill inside the loop
statuses <- character(6)
msgs <- character(6)
bookings
#>   room nightly_rate nights
#> 1  101          140      3
#> 2  102          185      2
#> 3  103         -120      3
#> 4  104          210      4
#> 5  105           NA      2
#> 6  106          160     16
```

Look at the three problem rows waiting in that table: room `103` has a negative rate (`-120`), room `105` has a missing rate (`NA`), and room `106` stays `16` nights. Calling `numeric(6)` and `character(6)` pre-allocates six slots up front so the loop fills each row by index without growing vectors repeatedly.

=== step === concept
## Returning a Three-Field List From tryCatch()

Each booking in the batch needs three pieces back: its numeric `total`, a `status` label, and any `msg` text. Wrap one failing booking call so `tryCatch()` returns a three-field `list`:

```r
# Wrap one booking so error or warning returns a 3-field list
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  if (nights > 14) warning("Long stay needs manual review.", call. = FALSE)
  nightly_rate * nights
}
tryCatch(
  list(total = room_quote(-120, 3), status = "Quoted", msg = ""),
  error = function(e) list(total = NA_real_, status = "Error", msg = conditionMessage(e)),
  warning = function(w) list(total = NA_real_, status = "Warning", msg = conditionMessage(w))
)
#> $total
#> [1] NA
#> 
#> $status
#> [1] "Error"
#> 
#> $msg
#> [1] "nightly_rate must be positive"
```

The returned list records `$total` as `NA`, `$status` as `"Error"`, and `$msg` as `"nightly_rate must be positive"`. When `room_quote()` throws an error or warning while building `list(...)`, R abandons the partial `list(...)` and jumps straight to the handler's `list(...)` instead.

Returning a `list` avoids trying to write `totals[i] <- NA_real_` inside `error = function(e)`. Handlers are functions, so `<-` inside them only changes a local variable that disappears when the handler returns (unlike `audit_open <- FALSE` inside `finally`, which runs in the surrounding scope).

=== step === concept
## Run the Protected Monday Batch

Now loop over all six rows, wrapping each `room_quote()` call in `tryCatch()` and unpacking the returned list into `totals`, `statuses`, and `msgs`. Skim `# Setup:` (repeated from earlier slides so this block runs standalone) and focus on the 10-line `# New:` loop at the bottom:

```r
# Setup: guarded room_quote(), Monday's six bookings, and empty result vectors
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be a single non-missing number" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 && !is.na(nightly_rate),
    "nightly_rate must be positive" = nightly_rate > 0,
    "nights must be a whole number >= 1" =
      is.numeric(nights) && length(nights) == 1 && !is.na(nights) && nights >= 1 && nights == floor(nights)
  )
  if (nights > 14) warning("Long stay needs manual review.", call. = FALSE)
  nightly_rate * nights
}
bookings <- data.frame(
  room = 101:106,
  nightly_rate = c(140, 185, -120, 210, NA_real_, 160),
  nights = c(3, 2, 3, 4, 2, 16)
)
totals <- numeric(6)
statuses <- character(6)
msgs <- character(6)

# New: loop over all six bookings and unpack each returned list
for (i in seq_len(nrow(bookings))) {
  res <- tryCatch(
    list(total = room_quote(bookings$nightly_rate[i], bookings$nights[i]), status = "Quoted", msg = ""),
    error = function(e) list(total = NA_real_, status = "Error", msg = conditionMessage(e)),
    warning = function(w) list(total = NA_real_, status = "Warning", msg = conditionMessage(w))
  )
  totals[i] <- res$total
  statuses[i] <- res$status
  msgs[i] <- res$msg
}
data.frame(room = bookings$room, total = totals, status = statuses, msg = msgs)
#>   room total  status                                              msg
#> 1  101   420  Quoted                                                 
#> 2  102   370  Quoted                                                 
#> 3  103    NA   Error                    nightly_rate must be positive
#> 4  104   840  Quoted                                                 
#> 5  105    NA   Error nightly_rate must be a single non-missing number
#> 6  106    NA Warning                   Long stay needs manual review.
```

Every booking was processed: three priced cleanly (`420`, `370`, `840`), two caught as errors (rooms 103 and 105), and one flagged as a long-stay warning for manual review (room 106).

=== step === quiz
## Which Row Triggers the Warning Handler?

In the six-booking table you just ran, which room ended up with `status = "Warning"` instead of `"Error"`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Room 106 stayed 16 nights (above 14), so it hit warning() and landed in the Warning handler with NA.", "no":"Check the status column in the output: rooms 103 and 105 failed stopifnot() errors, while only the 16-night stay hit warning()."}
- Room 103 (nightly_rate = -120)
- Room 105 (nightly_rate = NA)
- Room 106 (nights = 16)
::hint Compare which rule raises stopifnot() and which rule calls warning().

=== step === widget
## Explore the Monday Batch Outcomes

Switch between `bar` and `point` below to inspect the three Monday outcome counts from the six-booking batch. Add the three values mentally (`3 + 2 + 1`) to confirm every single booking ran with zero rows skipped.

The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the bars or points; you do not need ggplot2 for this lesson.

::widget chart-plotter {"data":[{"x":"Quoted","y":3},{"x":"Error","y":2},{"x":"Warning","y":1}], "geoms":["bar","point"], "x":"outcome", "y":"bookings", "code":{"bar":"ggplot(df, aes(factor(outcome, levels = c(\"Quoted\", \"Error\", \"Warning\")), bookings)) +\n  geom_col() +\n  labs(x = \"outcome\", y = \"bookings\")", "point":"ggplot(df, aes(factor(outcome, levels = c(\"Quoted\", \"Error\", \"Warning\")), bookings)) +\n  geom_point(size = 4) +\n  labs(x = \"outcome\", y = \"bookings\")"}}

=== step === quiz
## Estimate the Silent-Zero Average

All six bookings finished, yet what you return for failed rows still matters. Suppose the three quoted rooms average `543` dollars (`420`, `370`, `840`). If an error or warning handler returned `0` for the other three rooms, estimate what `mean()` reports across all six rows.

::slider-guess {"gate":true, "min":100, "max":600, "step":1, "start":400, "answer":272, "tol":25, "label":"Average reported across all six bookings:", "unit":" dollars", "ok":"Right! Splitting 1,630 dollars across six rows instead of three drops the mean right to about 272 dollars.", "no":"Think proportionally: half of the six rows are now 0, so the mean falls halfway toward zero."}
::hint Half the rows hold real quotes and half hold 0, so divide roughly by 2.

=== step === concept
## Why Silent Fallbacks Hide Real Bugs

Catching errors does not mean hiding them. A tempting shortcut is `error = function(e) 0` (or `NULL`) just to keep a loop running quietly.

Compare the average booking subtotal using `NA_real_` for the three unpriced rows versus silently replacing them with `0`:

```r
# Returning 0 instead of NA_real_ cuts the average stay value in half
totals_na <- c(420, 370, NA_real_, 840, NA_real_, NA_real_)
totals_zero <- c(420, 370, 0, 840, 0, 0)
mean(totals_na, na.rm = TRUE)
#> [1] 543.3333
mean(totals_zero)
#> [1] 271.6667
```

Across the three genuinely quoted rooms, the average stay is `543.33` dollars. Silent zeros treat two bad rows and one manual-review stay as free rooms, cutting the average to `271.67` dollars without raising a single alarm.

Always log or store `conditionMessage(e)` and return a visible missing marker like `NA_real_`.

=== step === tryit
## Practice: Catch One Bad Booking

Complete the two blanks inside the `error` handler so `outcome` becomes a list where `total` holds a numeric missing value (not `0` and not `NULL`) and `reason` stores the plain error text extracted from `e` using `conditionMessage()`.

```r
# Return a safe list when room_quote(-120, 3) fails
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  nightly_rate * nights
}
outcome <- tryCatch(
  room_quote(-120, 3),
  error = function(e) list(total = ____, reason = ____)
)
print(outcome)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*outcome[ \\t]*(?:<-|=)[ \\t]*(?:base::)?tryCatch\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*room_quote\\s*[(]\\s*-120\\s*,\\s*3\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*error\\s*=\\s*function\\s*[(]\\s*([A-Za-z.][\\w.]*)\\s*[)]\\s*(?:\\{(?:(?:[^#}\"'r]|r(?!eturn\\s*[(])|#[^\\n]*(?=\\n|$)|(?:\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'))*[;\\n])?[ \\t]*(?:return\\s*[(]\\s*(?:base::)?list\\s*[(]\\s*(?:total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)])\\s*,\\s*reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)|reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)\\s*,\\s*total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)]))\\s*[)]\\s*[)]|(?:base::)?list\\s*[(]\\s*(?:total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)])\\s*,\\s*reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)|reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)\\s*,\\s*total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)]))\\s*[)])(?:[ \\t]*;)?(?:\\s|#[^\\n]*(?:\\n|$))*\\}|(?:return\\s*[(]\\s*(?:base::)?list\\s*[(]\\s*(?:total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)])\\s*,\\s*reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)|reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)\\s*,\\s*total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)]))\\s*[)]\\s*[)]|(?:base::)?list\\s*[(]\\s*(?:total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)])\\s*,\\s*reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)|reason\\s*=\\s*(?:(?:base::)?conditionMessage\\s*[(]\\s*\\1\\s*[)]|\\1\\s*\\$\\s*message|\\1\\s*\\x5B[ \\t]*\\x5B[ \\t]*(?:\"message\"|'message')[ \\t]*\\x5D[ \\t]*\\x5D)\\s*,\\s*total\\s*=\\s*(?:NA_real_|(?:base::)?as\\.numeric\\s*[(]\\s*(?:NA_real_|NA)\\s*[)]))\\s*[)]))(?:\\s|#[^\\n]*(?:\\n|$))*[,)])[\\s\\S]*$", "gate":true, "ok":"Well done. outcome captures a numeric NA for total and the clean error text in reason without crashing.", "no":"Replace the first blank with R's numeric missing value and the second blank with a call that reads the message from e."}
::hint First blank (total): use the typed missing value for numbers (NA_real_).
::hint Second blank (reason): pass e to the helper that returns the plain error message text.
::solution
```r
# Return a safe list when room_quote(-120, 3) fails
room_quote <- function(nightly_rate, nights) {
  stopifnot(
    "nightly_rate must be positive" =
      is.numeric(nightly_rate) && length(nightly_rate) == 1 &&
      !is.na(nightly_rate) && nightly_rate > 0
  )
  nightly_rate * nights
}
outcome <- tryCatch(
  room_quote(-120, 3),
  error = function(e) list(total = NA_real_, reason = conditionMessage(e))
)
print(outcome)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Base Manual: stopifnot()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/stopifnot.html) covers assertion checks and named custom error messages.
- [R Base Manual: stop()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/stop.html) documents explicit error guards and `call. = FALSE`.
- [R Base Manual: Condition Handling](https://stat.ethz.ch/R-manual/R-devel/library/base/html/conditions.html) explains `tryCatch()`, `conditionMessage()`, warning exits, and `finally`.
- [Advanced R: Conditions](https://adv-r.hadley.nz/conditions.html) gives practical examples of defensive signaling and recovery in R.

=== step === complete
## Batch Protected

You now have two base R defenses that keep functions honest and batch pipelines running. Validate inputs at the door with `stopifnot()` (using named rules) or `if (...) stop(..., call. = FALSE)`, checking type, length, `NA`, and range before bad values pollute your math.

Around risky batch calls, wrap expressions in `tryCatch()` with `error` (reading `conditionMessage(e)` and returning `NA_real_`), `warning` (remembering it exits the expression immediately), and `finally` for guaranteed cleanup.
