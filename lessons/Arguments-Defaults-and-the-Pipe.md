---
title: "R Foundations Lesson 4: Arguments, Defaults and the Pipe"
description: "Learn default argument values, positional and named matching, dot forwarding, and readable left-to-right pipelines with R's native pipe and placeholder."
post_type: LESSON
catalog_blurb: "Make functions flexible to call, and chain steps into readable code."
curriculum_id: "1.3.4"
course_id: "nr-programming"
course_title: "R Foundations: Programming"
course_lesson: "4"
course_total: "5"
course_landing: "R-Foundations-Programming-Course.html"
course_prev: "Writing-Functions-in-R.html"
course_next: "Environments-and-Scope.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Arguments, Defaults and the Pipe

<img src="www/lesson-scenes/Arguments-Defaults-and-the-Pipe.webp" alt="A brass balance scale on an emerald green toolbox tilted sharply downward under two wooden blocks tagged in amber while five wooden blocks sit high in the raised right pan." class="lesson-scene-img">

At a neighborhood tool-lending library, volunteers price overdue returns with one R function that takes overdue days, a $2 daily rate, and a $10 cleaning fee. Almost every loan uses those same $2 and $10 fees, yet volunteers have to retype all three numbers on every call.

Sunday night, someone accidentally swapped the $2 rate and $10 cleaning fee and charged $22 for a 2-day delay, more than the $20 bill for a 5-day delay. Worse, the deeply nested summary line read backwards and hid where a blank return slip broke the average.

How do you give R functions sensible defaults, prevent silent argument swaps, and chain multi-step code cleanly from left to right?

=== step === concept
## One Rigid Function, Silent Swaps

Right now, the library's fee helper demands all three inputs on every single call: `days`, `rate`, and `cleaning`. Every standard loan uses $2 per day and a $10 cleaning fee, so repeating those numbers invites a slip.

Run this code to compare a normal two-day bill, the swapped two-day bill, and a normal five-day bill.

```r
# Compare a correct call, a swapped call, and a longer loan
late_fee <- function(days, rate, cleaning) {
  return(days * rate + cleaning)
}

late_fee(2, 2, 10)
#> [1] 14
late_fee(2, 10, 2)
#> [1] 22
late_fee(5, 2, 10)
#> [1] 20
```

R raised zero errors when `rate` and `cleaning` swapped places. Because the numbers only matched slots by position, the normal two-day bill was $14, yet the swapped two-day bill quietly cost $22 while a five-day delay cost $20.

=== step === concept
## Give Common Settings Default Values

When a setting stays the same on most calls, bake it into the `function()` line (its signature) with `=` so callers can write `late_fee(5)` instead of `late_fee(5, 2, 10)`. That baked-in setting is a **default argument value**, and callers can still override any one setting whenever a tool needs a different rule.

Put required inputs first (with no default) and optional settings after (with sensible defaults). Try calling the updated `late_fee()` with one argument, then overriding just one default at a time.

```r
# Set default rate = 2 and cleaning = 10 in the signature
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

late_fee(5)
#> [1] 20
late_fee(5, rate = 3)
#> [1] 25
late_fee(5, cleaning = 0)
#> [1] 10
```

So a standard five-day loan returns `20`, raising the daily rate to $3 brings it to `25`, and waiving the cleaning fee drops it to `10`.

Leaving out a required input with no default stops R immediately with a clear error instead of guessing:

```text
late_fee()
Error: argument "days" is missing, with no default
```

=== step === quiz
## Predict the Fee

Using `late_fee <- function(days, rate = 2, cleaning = 10) { return(days * rate + cleaning) }`, what number does this call return?

::predict {"correct":1, "gate":true, "code":"late_fee(4, cleaning = 0)", "ok":"Right. days gets 4, rate keeps its default of 2, and cleaning is overridden to 0, so (4 times 2) plus 0 equals 8.", "no":"Keep rate at its default of 2, replace cleaning with 0, and compute days times rate plus cleaning."}
- 8
- 14
- 18
::hint Multiply 4 by the default rate first, then add the overridden cleaning fee.
::hint Remember that overriding cleaning does not change rate.

=== step === concept
## How R Matches Arguments

In `late_fee(4, cleaning = 0)`, `4` sat first and `cleaning = 0` sat last. What if you flip the order on a five-day loan and write `late_fee(cleaning = 0, 5)`? R still matches each value to the right slot and returns `10` (5 times 2 plus 0), not an error or a garbled bill.

R binds inputs to parameter (argument-slot) names in a fixed four-step order:

1. **Exact names** match first (`cleaning = 0`).
2. **Unique shortened prefixes** match next (such as `cl` for `cleaning`, which you should avoid).
3. **Remaining unnamed values** fill open slots from **left to right** (`5` fills `days`).
4. **Unmatched slots** keep their **default** (`rate = 2`).

The diagram below traces `late_fee(cleaning = 0, 5)` step by step. Notice how the named argument skips straight to slot 3, leaving `days` as the first open slot for `5`.

<img src="www/lesson-diagrams/Arguments-Defaults-and-the-Pipe/argument-matching.svg" alt="Argument matching diagram for late_fee(cleaning = 0, 5): exact name binds cleaning to 0 first, unnamed 5 fills slot 1 (days) next, rate keeps its default 2, and the formula evaluates to 10." class="lesson-diagram">

=== step === concept
## Why to Avoid Shortened Argument Names

The shortened-prefix rule lets R match a unique prefix like `cl = 0` to `cleaning`. Even though R allows it, always spell out full parameter names:

- **Silent wrong slot:** If a typo or renamed argument uniquely matches a different slot, R binds the wrong parameter with no warning.
- **Sudden break later:** If you later add a second option starting with `cl` (such as `clear`), old calls using `cl = 0` immediately stop with a multiple-match error.

Full names also keep every function call effortless to read when someone else skims your script.

=== step === concept
## Named vs. Positional in Practice

That binding rule makes mixed calls safe when you name settings clearly. Compare an out-of-order named call against named optional settings in interactive R:

```r
# Compare an out-of-order named call against fully named settings
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

late_fee(cleaning = 0, 5)
#> [1] 10
late_fee(2, cleaning = 10, rate = 2)
#> [1] 14
```

The first call returns `10` ($10 for 5 days, no cleaning fee), and the second returns `14` ($14 for 2 days with standard rates).

As a daily habit, pass the main data input by position and name every optional setting after it. Nobody reviewing `late_fee(2, cleaning = 10, rate = 2)` has to memorize slot order to read the bill.

=== step === quiz
## Match Each Call to Its Result

With `late_fee <- function(days, rate = 2, cleaning = 10) { return(days * rate + cleaning) }`, match each call to the value it returns.

::match {"gate":true, "prompt":"Pair each function call with its returned fee.", "pairs":[["late_fee(3)","16"],["late_fee(3, 5)","25"],["late_fee(cleaning = 0, 3)","6"]], "ok":"Spot on. Exact names match first, unnamed values fill the remaining slots left to right, and untouched settings keep their defaults.", "no":"Match any named argument first, then place unnamed numbers into the leftover open slots from left to right."}
::hint In late_fee(3, 5), the second unnamed value overrides rate, not cleaning.
::hint In late_fee(cleaning = 0, 3), cleaning matches first so 3 lands in days.

=== step === tryit
## Add Defaults to a Function

Now build the same safeguard into a short deposit helper called `tool_bill(days, rate, deposit)`.

Replace the two `____` blanks so `rate` defaults to `4` and `deposit` defaults to `15`, then keep the call `tool_bill(3)` at the bottom to test that it returns `27` using both defaults.

```r
# Add default rate = 4 and deposit = 15, then call tool_bill(3)
tool_bill <- function(days, ____, ____) {
  return(days * rate + deposit)
}

tool_bill(3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tool_bill[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tool_bill[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tool_bill[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(][ \\t\\r\\n]*days[ \\t\\r\\n]*,[ \\t\\r\\n]*rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*deposit[ \\t]*=[ \\t]*15(?:\\.0+)?L?[ \\t\\r\\n]*[)][ \\t\\r\\n]*(?:\\{[ \\t\\r\\n]*(?:return[ \\t]*[(][ \\t\\r\\n]*(?:(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))[ \\t]*\\+[ \\t]*deposit|deposit[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)))[ \\t\\r\\n]*[)]|(?:(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))[ \\t]*\\+[ \\t]*deposit|deposit[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))))[ \\t\\r\\n]*\\}|(?:return[ \\t]*[(][ \\t\\r\\n]*(?:(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))[ \\t]*\\+[ \\t]*deposit|deposit[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)))[ \\t\\r\\n]*[)]|(?:(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))[ \\t]*\\+[ \\t]*deposit|deposit[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days)[ \\t]*[)]|(?:days[ \\t]*\\*[ \\t]*rate|rate[ \\t]*\\*[ \\t]*days))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*tool_bill[ \\t]*[(][ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*)?3(?:\\.0+)?L?[ \\t\\r\\n]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?tool_bill[ \\t]*[(][ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*)?3(?:\\.0+)?L?[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean work. tool_bill(3) uses rate = 4 and deposit = 15 automatically to return 27.", "no":"Keep days with no default, set rate = 4 and deposit = 15 in the function signature, and call tool_bill(3) without passing extra arguments."}
::hint Put = 4 right after rate and = 15 right after deposit inside function().
::hint Leave tool_bill(3) with just the single argument 3 so it relies on both defaults.
::solution
```r
# Add default rate = 4 and deposit = 15, then call tool_bill(3)
tool_bill <- function(days, rate = 4, deposit = 15) {
  return(days * rate + deposit)
}

tool_bill(3)
#> [1] 27
```

=== step === concept
## When a Blank Slip Breaks Your Wrapper

Defaults solve repeated settings and silent swaps, so now look at Sunday night's blank return slip. Its missing date puts an `NA` inside `days_raw`.

Suppose you write a **wrapper** (a helper function that calls other functions inside it) named `avg_fee()` to calculate fees with `late_fee()` and average them with `mean()`. Run `avg_fee()` on `days_raw`:

```r
# Wrap late_fee() and mean() with no way to pass extra mean() options
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

avg_fee <- function(days, rate = 2, cleaning = 10) {
  fees <- late_fee(days, rate = rate, cleaning = cleaning)
  return(mean(fees))
}

days_raw <- c(2, 5, NA, 7, 3)
avg_fee(days_raw)
#> [1] NA
```

Inside `avg_fee()`, `rate = rate, cleaning = cleaning` names `late_fee()`'s parameter (argument slot) on the left and forwards the value passed into `avg_fee()` on the right.

Because `*` and `+` work element by element across a vector, `late_fee()` computes all five fees at once while leaving `NA` for the blank slip, and that single missing entry turns the whole average into `NA`.

=== step === concept
## Why na.rm = TRUE Fails on avg_fee()

When you pass `na.rm = TRUE` straight to `avg_fee()`, R stops before `mean()` ever runs:

```text
avg_fee(days_raw, na.rm = TRUE)
Error: unused argument (na.rm = TRUE)
```

`avg_fee()` only lists `days`, `rate`, and `cleaning` in its signature, so it has no slot to accept `na.rm = TRUE` or pass it along. Next, you will open a pass-through channel so callers can send any `mean()` option straight inside.

=== step === concept
## Forward Extra Arguments with Dots

You could copy `na.rm` and every other option of `mean()` into `avg_fee()`, but that duplicates another function's signature. Instead, add `...` (called **dots** or the **ellipsis**) to your wrapper's signature and pass `...` straight into `mean()`.

Think of `...` as a sealed chute: any extra arguments (named or unnamed) the caller passes land directly inside `mean()`. Run the code below to test both `na.rm = TRUE` and `trim = 0.25` (which drops the lowest and highest quarter of values before averaging).

```r
# Add ... to forward extra arguments directly to mean()
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

avg_fee <- function(days, rate = 2, cleaning = 10, ...) {
  fees <- late_fee(days, rate = rate, cleaning = cleaning)
  return(mean(fees, ...))
}

days_raw <- c(2, 5, NA, 7, 3)
avg_fee(days_raw)
#> [1] NA
avg_fee(days_raw, na.rm = TRUE)
#> [1] 18.5
avg_fee(days_raw, na.rm = TRUE, trim = 0.25)
#> [1] 18
```

In sorted order, the non-missing fees are `14, 16, 20, 24`, whose mean is `18.5`; trimming the top and bottom quarter leaves `16` and `20`, averaging `18`.

=== step === quiz
## Complete the Wrapper Function

Fill in both blanks so `avg_fee()` forwards options like `na.rm = TRUE` directly into `mean()`.

::fill-blank {"gate":true, "prompt":"avg_fee <- function(days, rate = 2, cleaning = 10, ___) { return(mean(late_fee(days, rate = rate, cleaning = cleaning), ___)) }", "blanks":["...","..."], "bank":["...","...","na.rm","rate","cleaning"], "ok":"Exactly right. Dots must appear in both places: the wrapper signature collects extra arguments, and the inner mean() call receives them.", "no":"Use the pass-through ellipsis in both the wrapper signature and the inner mean() call."}
::hint Writing na.rm alone only names one option instead of forwarding any option mean() supports.
::hint Leaving the second blank without dots would cause extra arguments to vanish silently.

=== step === concept
## Trap 1: Forgetting to Pass ... Forward

Watch out for the first common mistake with `...`. If you add `...` to the `function()` header yet forget to write `...` inside `mean()` (leaving `mean(fees)`), extra arguments vanish silently:

```r
# Forgetting ... inside mean() silently drops na.rm = TRUE
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}
avg_fee_broken <- function(days, rate = 2, cleaning = 10, ...) {
  fees <- late_fee(days, rate = rate, cleaning = cleaning)
  return(mean(fees))
}
days_raw <- c(2, 5, NA, 7, 3)
avg_fee_broken(days_raw, na.rm = TRUE)
#> [1] NA
```

No error appears because the header accepted `na.rm = TRUE` into `...`, yet `mean(fees)` never received it, so the result silently stays `NA`.

=== step === concept
## Trap 2: Parameters Placed After ...

Now watch what happens when a named parameter (`tax = 0.05`) sits **after** `...` in a wrapper around `mean()` (whose own parameter order is `mean(x, trim = 0, na.rm = FALSE)`):

```r
# Parameters after ... must be passed by exact name
add_fee <- function(days, ..., tax = 0.05) {
  return(mean(days * 2, ...) * (1 + tax))
}
add_fee(c(2, 4), 0.08)
#> [1] 6.3
add_fee(c(2, 4), tax = 0.08)
#> [1] 6.48
```

On `c(2, 4)`, `days * 2` is `c(4, 8)`, which averages to `6`. Passing `0.08` without a name sweeps it into `...`, where `mean()` matches it to its second slot (`trim`). Trimming 8% off each end of only 2 values drops zero items, so the average stays `6` and `tax` stays `0.05` (`6 * 1.05 = 6.3`).

Naming `tax = 0.08` skips `...` and applies the 8% tax, giving `6.48`. Any parameter placed after `...` can only be matched by its exact name.

=== step === quiz
## Spot Valid Dot Rules

Which statements are true about `avg_fee <- function(days, rate = 2, cleaning = 10, ...) { return(mean(late_fee(days, rate = rate, cleaning = cleaning), ...)) }`? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Putting ... in both the signature and mean() lets callers pass na.rm, trim, or any other mean() option without editing avg_fee().", "no":"Check whether ... really eliminates defaults and whether forgetting ... in mean() still forwards arguments."}
- Calling avg_fee(days_raw, na.rm = TRUE) forwards na.rm = TRUE straight into mean().
- R still forwards na.rm = TRUE into mean() even if you forget to write ... inside mean().
- Callers can pass trim = 0.25 without changing avg_fee()'s signature.
- Adding ... removes the need to give rate and cleaning default values.
::hint Think about what happens if the chute collects arguments at the top but is not plugged into mean().
::hint Ask whether ... gives rate and cleaning values when a caller passes only days.

=== step === concept
## Nested Calls Read Inside Out

Now look at the last snag from Sunday night: a nested summary line that reads inside out. Even with base R helpers you already know, nesting calls inside parentheses flips the reading order backwards.

Look at this three-step calculation on six returned tools:

```r
# Sort the overdue days, average them, and round to 1 decimal place
days <- c(2, 5, 1, 7, 3, 4)

round(mean(sort(days)), digits = 1)
#> [1] 3.7
```

Those six returned tools averaged `3.7` overdue days (here `sort()` is just a simple extra step to practice reading nested calls, since sorting leaves the mean unchanged).

Your eye has to jump straight to `days` in the middle, move left to `sort`, move left to `mean`, move left to `round`, and then jump all the way right to find `digits = 1`. That gap only widens as soon as you add `late_fee()` and `na.rm = TRUE`.

=== step === concept
## Chain Steps Left to Right with the Pipe

R's built-in **native pipe** `|>` flattens nested parentheses into a straight sequence, written one step per line (or left to right on one line). Its rule is simple: `x |> f(b)` literally hands `x` into the **first** argument slot of `f`, just like writing `f(x, b)`.

Rewrite the exact three-step summary of `days` from the previous step as a pipe chain:

```r
# Pipe overdue days through sort(), mean(), and round()
days <- c(2, 5, 1, 7, 3, 4)
days |>
  sort() |>
  mean() |>
  round(digits = 1)
#> [1] 3.7
```

Again, those six returned tools average `3.7` overdue days, and now each step reads top to bottom in the order R runs it.

Always keep parentheses `()` on every function call after `|>`. Write `mean()`, never bare `mean`, because the pipe needs a function call whose first slot it can fill.

=== step === concept
## Piping a Multi-Step Fee Summary

Now apply the same left-to-right chain to overdue fees. Add two more returns to the five-slip log from earlier so `days_raw` holds seven entries with one blank slip (`c(2, 5, 1, NA, 7, 3, 4)`).

Compare the nested onion against the left-to-right chain below:

<img src="www/lesson-diagrams/Arguments-Defaults-and-the-Pipe/pipe-flow.svg" alt="Comparison diagram contrasting the nested inside-out call round(mean(late_fee(days_raw), na.rm = TRUE), digits = 1) with the left-to-right native pipe chain starting from days_raw, piped into late_fee(), mean(na.rm = TRUE), and round(digits = 1), both returning 17.3." class="lesson-diagram">

Run both versions in interactive R to verify they return the exact same result:

```r
# Compare nested and piped fee summaries on seven slips (one NA)
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}
days_raw <- c(2, 5, 1, NA, 7, 3, 4)

round(mean(late_fee(days_raw), na.rm = TRUE), digits = 1)
#> [1] 17.3

days_raw |>
  late_fee() |>
  mean(na.rm = TRUE) |>
  round(digits = 1)
#> [1] 17.3
```

Both calls return `17.3`, meaning an average overdue fee of $17.30 across the six non-missing returns, and placing `mean(na.rm = TRUE)` on its own clear line makes a missing `na.rm = TRUE` easy to spot.

=== step === quiz
## Order the Piped Steps

Arrange these four lines into the pipe that matches `round(mean(late_fee(days_raw), na.rm = TRUE), digits = 1)`.

::reorder {"gate":true, "prompt":"Drag the lines into top-to-bottom execution order.", "ok":"Nice. Starting from days_raw, each line receives the output of the line above into slot 1.", "no":"Start with the raw data vector, transform it into fees, average those fees without NAs, and round last."}
- `days_raw |>`
- `late_fee() |>`
- `mean(na.rm = TRUE) |>`
- `round(digits = 1)`
::hint Ask which line has the data you start with and which line produces the final rounded number.
::hint late_fee() turns days into dollar fees before mean() summarizes them.

=== step === concept
## When the Value Belongs Later: the Placeholder

Sometimes a function does not put your data in slot 1. Base R's `sub(pattern, replacement, x)` replaces text inside `x`, and `x` sits in slot **3**.

If you pipe tool status tags directly into `sub("-late", "-overdue")`, the pipe pushes `tags` into `pattern` (slot 1) by mistake:

```text
tags <- c("drill-late", "saw-late", "ladder-ok")
tags |> sub("-late", "-overdue")
Warning: argument 'pattern' has length > 1 and only the first element will be used
[1] "-overdue"
```

All three inputs shifted one slot right:

- `tags` landed in `pattern` (checking only `"drill-late"` inside `"-overdue"`).
- `"-late"` landed in `replacement`.
- `"-overdue"` landed in `x`, so `sub()` found no match and returned `"-overdue"` unchanged.

To aim the piped value at a different slot, name that argument and put the **placeholder** `_` in it (`x = _`). Because exact names match first, `"-late"` and `"-overdue"` fill the first two slots left to right. Run the fixed call in interactive R:

```r
# Aim the piped value at slot 3 (x) with the _ placeholder
tags <- c("drill-late", "saw-late", "ladder-ok")
tags |>
  sub("-late", "-overdue", x = _)
#> [1] "drill-overdue" "saw-overdue"   "ladder-ok"
```

Here `sub()` updated only the two `"-late"` tags and left `"ladder-ok"` untouched.

=== step === concept
## Piping into Any Named Slot and Two Hard Rules

The same `_` trick works on your own functions whenever the main value does not sit in slot 1. Run this discount helper where `amount` sits in slot 2:

```r
# Pipe 20 into slot 2 (amount) by naming amount = _
apply_discount <- function(rate, amount) {
  return(amount * (1 - rate))
}
20 |>
  apply_discount(rate = 0.15, amount = _)
#> [1] 17
```

A 15% discount on a $20 fee leaves `$17`.

Remember two strict rules when using `_` with `|>`:
- Always attach `_` to a **named** argument (`x = _`, never bare `_`).
- Use `_` **at most once** inside each piped call.

Breaking either rule stops R immediately with a parse error:

```text
tags |> sub("-late", "-overdue", _)
Error: pipe placeholder can only be used as a named argument

tags |> sub("-late", "-overdue", x = _, replacement = _)
Error: pipe placeholder may only appear once
```

=== step === quiz
## Choose the Valid Placeholder Pipe

With `tags <- c("drill-late", "saw-late", "ladder-ok")`, which pipe replaces `"-late"` with `"-overdue"` in every label?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Naming x = _ directs tags into slot 3, leaves pattern and replacement intact, and uses _ exactly once.", "no":"Remember the two rules for the native pipe placeholder: attach _ to a named argument, and use it at most once per call."}
- `tags |> sub("-late", "-overdue")`
- `tags |> sub("-late", "-overdue", _)`
- `tags |> sub("-late", "-overdue", x = _)`
- `tags |> sub("-late", "-overdue", x = _, replacement = _)`
::hint sub() expects pattern first, replacement second, and the text vector x third.
::hint Bare unnamed _ and using _ twice in the same call are both syntax errors in R.

=== step === tryit
## Rewrite a Nested Call as a Pipe

You can aim a piped value at any named slot with `_`, and when a function already takes your data in slot 1, the pipe needs no placeholder at all.

Now turn the nested summary `round(mean(late_fee(sunday_days, rate = 4), na.rm = TRUE), digits = 1)` into a clean left-to-right pipe chain on a fresh seven-slip log with `rate = 4`, returning `24.7`.

Replace the two `____` blanks using `late_fee()` (overriding `rate = 4`) and `mean()` so the chain returns `24.7` (remember to handle the `NA` in `sunday_days`).

```r
# Define the fresh overdue log and fee helper, then rewrite the nested call
sunday_days <- c(4, 1, NA, 6, 2, 5, 4)
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

# Rewrite: round(mean(late_fee(sunday_days, rate = 4), na.rm = TRUE), digits = 1)
avg_rounded <- sunday_days |>
  ____ |>
  ____ |>
  round(digits = 1)
avg_rounded
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_rounded[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_rounded[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?=[^#\\n]*[)])(?=(?:[^#\\n\\w]|(?:[A-Za-z0-9]\\w*|_\\w+)\\b)*\\b_\\b(?:[^#\\n\\w]|(?:[A-Za-z0-9]\\w*|_\\w+)\\b)*\\b_\\b)[^#\\n]*\\b[A-Za-z.][\\w.]*[ \\t]*[(](?:[^()#\\n\\w]|[(][^()#\\n]*[)]|(?:[A-Za-z0-9]\\w*|_\\w+)\\b)*\\b_\\b(?:[^()#\\n\\w]|[(][^()#\\n]*[)]|(?:[A-Za-z0-9]\\w*|_\\w+)\\b)*\\b_\\b[^)\\n]*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t\\r\\n]*sunday_days[ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?late_fee[ \\t]*[(](?![^)]*\\brate[ \\t]*=[^)]*\\brate[ \\t]*=)(?![^)]*\\bcleaning[ \\t]*=[^)]*\\bcleaning[ \\t]*=)(?![^)]*\\bdays[ \\t]*=[^)]*\\bdays[ \\t]*=)[ \\t\\r\\n]*(?:(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?|rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*4(?:\\.0+)?L?|4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)[ \\t\\r\\n]*[)][ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*x[ \\t]*=[ \\t]*_)?)[ \\t\\r\\n]*[)][ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?(?:base::)?round[ \\t]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:digits[ \\t]*=[ \\t]*)?1(?:\\.0+)?L?|digits[ \\t]*=[ \\t]*1(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*x[ \\t]*=[ \\t]*_)?|1(?:\\.0+)?L?)[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?sunday_days[ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?late_fee[ \\t]*[(](?![^)]*\\brate[ \\t]*=[^)]*\\brate[ \\t]*=)(?![^)]*\\bcleaning[ \\t]*=[^)]*\\bcleaning[ \\t]*=)(?![^)]*\\bdays[ \\t]*=[^)]*\\bdays[ \\t]*=)[ \\t\\r\\n]*(?:(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?|rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*4(?:\\.0+)?L?|4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?cleaning[ \\t]*=[ \\t]*10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?|(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?10(?:\\.0+)?L?[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:days[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*)?rate[ \\t]*=[ \\t]*4(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*days[ \\t]*=[ \\t]*_)?)[ \\t\\r\\n]*[)][ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*x[ \\t]*=[ \\t]*_)?)[ \\t\\r\\n]*[)][ \\t]*\\|>[ \\t]*(?:(?:#[^\\n]*)?\\r?\\n(?:[ \\t]*#[^\\n]*\\r?\\n)*[ \\t]*)?(?:base::)?round[ \\t]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*_[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:digits[ \\t]*=[ \\t]*)?1(?:\\.0+)?L?|digits[ \\t]*=[ \\t]*1(?:\\.0+)?L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*x[ \\t]*=[ \\t]*_)?|1(?:\\.0+)?L?)[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Readable and exact. Each pipe hands the output into the first slot of the next function, returning 24.7.","no":"Pipe sunday_days into late_fee(rate = 4) first, then mean(na.rm = TRUE), and keep round(digits = 1) at the end."}
::hint Pass rate = 4 inside late_fee(...) so it overrides the default daily rate of 2.
::hint Pass na.rm = TRUE inside mean(...) so the missing entry does not turn the average into NA.
::solution
```r
# Define the fresh overdue log and fee helper, then pipe straight to round()
sunday_days <- c(4, 1, NA, 6, 2, 5, 4)
late_fee <- function(days, rate = 2, cleaning = 10) {
  return(days * rate + cleaning)
}

# Rewrite: round(mean(late_fee(sunday_days, rate = 4), na.rm = TRUE), digits = 1)
avg_rounded <- sunday_days |>
  late_fee(rate = 4) |>
  mean(na.rm = TRUE) |>
  round(digits = 1)
avg_rounded
#> [1] 24.7
```

=== step === widget
## Chart the Cleaned Batch Fees

That exercise used a `$4` daily rate (`$24.70`). Returning to our earlier default-rate rule (`rate = 2`, `cleaning = 10`), one week averaged `$17.30`.

Now zoom out to six weekly batches (`Batch 1` to `Batch 6`) summarized the same way. Their overdue-day averages (`2, 5, 3, 7, 4, 6`) map under the default rule to `14, 20, 16, 24, 18, 22` dollars.

This interactive preview uses `ggplot2` plotting syntax (taught in the visualization course) to chart those six weekly batch averages. Toggle between `bar` and `line` to compare Batch 4's peak ($24) against Batch 1's low ($14) and trace the week-to-week swing around the middle.

::widget chart-plotter {"data":[{"x":"Batch 1","y":14},{"x":"Batch 2","y":20},{"x":"Batch 3","y":16},{"x":"Batch 4","y":24},{"x":"Batch 5","y":18},{"x":"Batch 6","y":22}],"geoms":["bar","line"],"x":"batch","y":"avg_fee","code":{"bar":"ggplot(df, aes(batch, avg_fee)) + geom_col()","line":"ggplot(df, aes(batch, avg_fee, group = 1)) + geom_line() + geom_point()"}}

=== step === quiz
## Estimate the Average Batch Fee

Look at the six batch fees (`14, 20, 16, 24, 18, 22`). Slide to estimate their overall mean fee.

::slider-guess {"gate":true, "min":12, "max":26, "step":0.5, "start":15, "answer":19, "tol":1.0, "label":"Estimated mean batch fee", "unit":" dollars", "ok":"Right around $19. Those six fees sum to 114, and 114 / 6 = 19 exactly.", "no":"Look at the middle of the lowest batch ($14) and highest batch ($24), checking all six values symmetrically."}
::hint Pair the outer values (14 and 24), then the next pair (16 and 22), and the middle pair (18 and 20).
::hint Each pair sums to 38, so the average of every pair is half of 38.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Writing your own functions in An Introduction to R](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#Writing-your-own-functions)
- [The dot-dot-dot argument in An Introduction to R](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#The-_002e_002e_002e-argument)
- [Argument matching in The R Language Definition](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Argument-matching)
- [Forward pipe operator in R base documentation](https://stat.ethz.ch/R-manual/R-devel/library/base/html/pipeOp.html)

=== step === complete
## Complete

You can now add sensible default values to R functions, mix positional and named arguments safely without silent swaps, and pass extra options through `...` into inner helpers like `mean()`. You can also turn nested inside-out calls into readable left-to-right `|>` chains and aim piped values at non-first slots with named `_` placeholders.
