---
title: "R Foundations Lesson 1: Your First R Session"
description: "Run arithmetic in R, save values in named objects, call built-in functions, fix common first-day errors, and look up help."
catalog_blurb: "Calculate with R, save named values, and fix beginner errors"
post_type: "LESSON"
curriculum_id: "1.1.1"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-basics"
course_title: "R Foundations: The Basics"
course_lesson: "1"
course_total: "5"
course_landing: "R-Foundations-Basics-Course.html"
course_prev: ""
course_next: "Atomic-Vectors-and-Data-Types.html"
target_minutes: "10"
---

=== step === cover
## Your First R Session
<img src="www/lesson-scenes/R-Syntax-and-First-Objects.svg" alt="Flat illustration of an emerald cycling jersey, a screen-printing squeegee, a wooden clipboard with quote lines, a pencil, and an ink jar" class="lesson-scene-img">

You run a small independent screen-printing shop, and a local cycling club needs a firm quote on 24 custom jerseys before Friday registration opens. Quote too low and ink plus setup time wipe out your margin; quote too high and the club prints somewhere else.

Normally you tap prices into a phone calculator, one fee at a time: blank jerseys, printing, a one-time screen setup fee, a 10% repeat-club discount, and 8% sales tax. Then the club bumps the order from 24 jerseys to 30 and asks for the cost per rider, forcing you to retype every number from scratch.

A calculator hides your steps and breaks silently on a single mistyped digit. With a few short lines of R, you can name each number, recalculate the quote in a blink, and let R point directly at any typo instead of guessing. How do you run calculations in R, store reusable values, use built-in tools like rounding, fix common first-day errors, and look up help when you are unsure?

=== step === concept
## R as a Fast Calculator

Start with the simplest job: multiplying 24 jerseys by $18 per printed jersey, adding the $60 screen setup fee, subtracting a 10% discount ($49.20 off the $492 subtotal), and finding the area of a 12-inch square logo patch.

Press Run on the block below to execute all four expressions in R. R uses `+` for addition, `-` for subtraction, `*` for multiplication, `/` for division, and `^` for powers (exponents). Every line starting with `#` is a **comment**: a plain note for humans that R skips when it runs your code.

```r
# Basic arithmetic for the 24-jersey screen-printing quote
24 * 18
24 * 18 + 60
492 - 49.2
12 ^ 2
#> [1] 432
#> [1] 492
#> [1] 442.8
#> [1] 144
```

Those four results cover your quote and patch order: `432` is the base cost for the 24 jerseys, `492` adds the `$60` setup fee, `442.8` is the discounted amount (R drops trailing zeros on decimals, so `$442.80` prints as `442.8`), and `144` is the area in square inches for the 12-inch square patch.

The `[1]` printed at the front of each answer simply marks the position of the first number on that line; here each line returns just one number.

=== step === concept
## Order of Operations and Parentheses

Now apply the 10% repeat-club discount by multiplying by `0.90`, which keeps 90% of the price. Watch what happens when you leave out parentheses compared to wrapping the subtotal inside `(...)`.

```r
# Compare leaving out parentheses vs. grouping the subtotal first
432 + 60 * 0.90
(432 + 60) * 0.90
#> [1] 486
#> [1] 442.8
```

R follows standard math order: powers (`^`) run first, then multiplication and division (`*`, `/`), and finally addition and subtraction (`+`, `-`). Without parentheses, R discounts only the `$60` setup fee (`54`) and adds `432`, giving `486` instead of `442.8`.

Whenever you want an addition or subtraction to happen before a multiplication or division, wrap that piece in **parentheses**.

=== step === quiz
## Predict What R Calculates First

Look carefully at which operation R runs first before picking an answer.

::predict {"correct":2, "gate":true, "code":"400 + 60 / 2", "ok":"Yes. Division runs before addition, so 60 / 2 gives 30, and 400 + 30 gives 430.", "no":"Remember the order of operations: R divides before it adds unless parentheses group 400 + 60 together."}
- 230
- 430
- 460
::hint Multiplication and division always run before addition and subtraction when there are no parentheses.
::hint Compute 60 / 2 first, then add the result to 400.

=== step === concept
## Saving Values with the Assignment Arrow

Typing `24 * 18 + 60` again every time you check a new discount wastes time and invites typos. Instead, save each number inside a **named object** using the **assignment arrow** `<-` (a less-than sign followed by a hyphen).

Read `<-` out loud as "gets": `jerseys <- 24` means "`jerseys` gets `24`." Once a value is saved, you can use its name in later formulas.

```r
# Save quote inputs as named objects and compute the subtotal
jerseys <- 24
unit_price <- 18
setup_fee <- 60
subtotal <- jerseys * unit_price + setup_fee
subtotal
#> [1] 492
```

Notice that an assignment line stays quiet and prints nothing on its own. Typing the object name `subtotal` on the final line tells R to display 492, the value stored inside it.

=== step === concept
## Updating Objects and Re-running Lines

Now the club emails to bump the order from 24 jerseys to 30. Assigning a new value to `jerseys` overwrites `24` with `30`, yet something important happens to `subtotal`.

<img src="www/lesson-diagrams/R-Syntax-and-First-Objects/object-boxes.svg" alt="Diagram comparing four named object boxes before and after running jerseys <- 30, showing that subtotal remains 492 until its assignment line is re-run to store 600" class="lesson-diagram">

Run the code below to watch `subtotal` stay at `492` right after `jerseys` changes, then refresh to `600` only after you re-run the `subtotal` line.

```r
# Update jerseys and observe that subtotal holds its old snapshot until re-run
jerseys <- 24
unit_price <- 18
setup_fee <- 60
subtotal <- jerseys * unit_price + setup_fee
subtotal
jerseys <- 30
subtotal
subtotal <- jerseys * unit_price + setup_fee
subtotal
#> [1] 492
#> [1] 492
#> [1] 600
```

Unlike a spreadsheet cell, an R object stores a **snapshot** of the calculated number, not a live formula. Anytime you change an input, re-run the lines below it that depend on that input.

=== step === quiz
## Spot the Stale Object

Predict what the final line prints in this short script.

::predict {"correct":1, "gate":true, "code":"jerseys <- 24\nbase_cost <- jerseys * 18\njerseys <- 30\nbase_cost", "ok":"Right. base_cost saved the snapshot 24 times 18 = 432, and changing jerseys afterward does not update base_cost automatically.", "no":"R objects do not behave like live spreadsheet formulas. Check whether base_cost was re-assigned after jerseys changed to 30."}
- 432
- 540
- 30
::hint Track what number is inside base_cost immediately after line 2 runs.
::hint Line 3 changes only jerseys; nothing re-runs the multiplication.

=== step === concept
## Case Sensitivity and Valid Names

Before you write your own quote script, check which names R accepts. R is **case-sensitive**: `jerseys` and `Jerseys` are two completely different names. Mixing up a single capital letter is one of the most common reasons R claims an object does not exist.

Keep your object names valid by following these rules:

| Example | Valid? | Why |
|---|---|---|
| `unit_price` | Yes | Letters and underscores (`_`) are safe and readable |
| `order_2` | Yes | Digits are allowed after the first letter |
| `2nd_order` | No | A name cannot start with a digit |
| `setup-fee` | No | R reads `-` as subtraction, not part of a name |
| `unit price` | No | Spaces split a name into two separate names |

Dots (`.`) are allowed inside names (just do not start a name with a dot followed by a digit, like `.2`).

=== step === concept
## Readable Style and Reserved Words

Even when a name is valid, consistent style makes a quote script easier to read. While both underscores (`_`) and dots (`.`) are allowed, most R users prefer **snake_case** (all lowercase words joined by `_`, such as `setup_fee` and `per_rider`) over dotted names like `setup.fee` so names stay consistent and quick to scan.

Also avoid **reserved words** such as `if` or `TRUE`, because R reserves those words for built-in control and true/false logic and refuses to let you use them as object names.

```r-static
# Readable snake_case names vs. a dotted name and a reserved word
setup_fee <- 60   # preferred: clear snake_case
setup.fee <- 60   # valid, though underscores are the usual convention
if <- 60          # invalid: R reserves 'if' for built-in logic
```

=== step === quiz
## Valid or Invalid Object Names?

Select every option below that is a **valid, safe** object name in R.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. club_discount and tax_rate_2 follow every naming rule, while 24_jerseys starts with a digit, setup-fee uses a minus sign, and order total contains a space.", "no":"Check the start of each name for digits, and look closely for spaces or hyphens that R treats as breaks or subtraction."}
- `club_discount`
- `24_jerseys`
- `tax_rate_2`
- `setup-fee`
- `order total`
::hint Digits are allowed in R object names only after the first character.
::hint Hyphens mean subtraction and spaces split words apart, so stick to letters, digits, and underscores.

=== step === tryit
## Build the 30-Jersey Club Quote

Complete the two `____` blanks to finish the 30-jersey quote. Set `jerseys` to `30`, then calculate `total` by multiplying `subtotal` by `0.90` (the 10% repeat-club discount) and `1.08` (the 8% sales tax).

Leave `unit_price`, `setup_fee`, and `subtotal` intact so R builds the quote step by step and prints `583.2` at the end.

```r
# Compute the 30-jersey total with a 10% discount and 8% tax
jerseys <- ____
unit_price <- 18
setup_fee <- 60
subtotal <- jerseys * unit_price + setup_fee
total <- ____
total
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jerseys[ \\t]*(?:<-|=)[ \\t]*(?:30(?:\\.0+)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*unit_price[ \\t]*(?:<-|=)[ \\t]*(?:18(?:\\.0+)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*setup_fee[ \\t]*(?:<-|=)[ \\t]*(?:60(?:\\.0+)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*subtotal[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:jerseys[ \\t]*\\*[ \\t]*unit_price|unit_price[ \\t]*\\*[ \\t]*jerseys)|[(][ \\t]*(?:jerseys[ \\t]*\\*[ \\t]*unit_price|unit_price[ \\t]*\\*[ \\t]*jerseys)[ \\t]*[)])[ \\t]*\\+[ \\t]*setup_fee|setup_fee[ \\t]*\\+[ \\t]*(?:(?:jerseys[ \\t]*\\*[ \\t]*unit_price|unit_price[ \\t]*\\*[ \\t]*jerseys)|[(][ \\t]*(?:jerseys[ \\t]*\\*[ \\t]*unit_price|unit_price[ \\t]*\\*[ \\t]*jerseys)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total[ \\t]*(?:<-|=)[ \\t]*(?:subtotal[ \\t]*\\*[ \\t]*(?:(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])|[(][ \\t]*(?:(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)]))[ \\t]*[)]|(?:0?\\.9720*|[(][ \\t]*0?\\.9720*[ \\t]*[)]))|[(][ \\t]*subtotal[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*[)][ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|[(][ \\t]*subtotal[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*[)][ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])|(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:subtotal[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal|[(][ \\t]*(?:subtotal[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:subtotal[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])|(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal|[(][ \\t]*(?:subtotal[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])|(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal)[ \\t]*[)])|[(][ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal[ \\t]*[)][ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|[(][ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal[ \\t]*[)][ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])|[(][ \\t]*(?:(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])|(?:1\\.080*|[(][ \\t]*(?:1\\.080*|1[ \\t]*\\+[ \\t]*0?\\.080*)[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:0?\\.90*|[(][ \\t]*(?:0?\\.90*|1[ \\t]*-[ \\t]*0?\\.10*)[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*subtotal|(?:0?\\.9720*|[(][ \\t]*0?\\.9720*[ \\t]*[)])[ \\t]*\\*[ \\t]*subtotal)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*jerseys[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*jerseys[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*unit_price[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*unit_price[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*setup_fee[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*setup_fee[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*total[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bjerseys\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*jerseys[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bunit_price\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*unit_price[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsetup_fee\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*setup_fee[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*total[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsubtotal\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*subtotal[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Nice work. Because total builds from subtotal instead of a hardcoded number, changing jerseys updates the whole chain cleanly to 583.2.", "no":"Make sure jerseys is set to 30 and total multiplies subtotal by 0.90 and 1.08 (or (1 - 0.10) and (1 + 0.08)) rather than typing 583.2 directly."}
::hint Replace the first blank with 30 so subtotal becomes 600.
::hint In the second blank, multiply subtotal by 0.90 and then by 1.08.
::solution
```r
# Compute the 30-jersey total with a 10% discount and 8% tax
jerseys <- 30
unit_price <- 18
setup_fee <- 60
subtotal <- jerseys * unit_price + setup_fee
total <- subtotal * 0.90 * 1.08
total
```

=== step === concept
## Calling Built-in Functions: round()

Now that you can build a quote with named objects, you still get messy decimals. R includes built-in tools to clean them up.

Back on the 24-jersey quote (which has a third decimal place), applying the 10% discount and 8% tax to the `$492` subtotal (`492 * 0.90 * 1.08`) gives `478.224`. Run `round(total, 2)` below to round that raw total to two decimal places:

```r
# Calculate the 24-jersey total with discount and tax, then round to cents
total <- 492 * 0.90 * 1.08
total
round(total, 2)
#> [1] 478.224
#> [1] 478.22
```

Here `round` is a **function**: a named tool already built into R. You call a function by writing its name followed directly by parentheses holding its inputs, called **arguments** (`total` and `2`). `round()` rounds to the number of decimal places you ask for (here 2, for cents), turning `478.224` into the clean `$478.22` quote.

=== step === quiz
## Estimate the Booth Banner Side

Your shop is printing a 200-square-inch square booth banner. Before asking R for the exact square root, estimate one side length in inches.

::slider-guess {"gate":true, "min":10, "max":18, "step":0.1, "start":16, "answer":14.1, "tol":0.5, "label":"Side length of a 200 sq in square banner", "unit":" in", "ok":"Great estimate. 14.1 times 14.1 is 198.81, and the exact square root is 14.14214 (14.1 inches when rounded to 1 decimal place).", "no":"Test nearby squares: 14 times 14 is 196, and 15 times 15 is 225, so 200 sits just above 14."}
::hint 14 times 14 equals 196, which is very close to 200.
::hint 14.5 times 14.5 is already over 210, so the answer is just slightly above 14.

=== step === concept
## Two More Handy Functions: sqrt() and abs()

Two more built-in functions help wrap up your club order: `sqrt()` finds a square root (for the side length of a 200-square-inch square booth banner), and `abs()` returns the positive distance from zero (for how far `478.224` sits from a `$480` target budget, without a minus sign).

```r
# Find a square banner side length and drop the minus sign on a budget gap
total <- 492 * 0.90 * 1.08
sqrt(200)
abs(total - 480)
#> [1] 14.14214
#> [1] 1.776
```

`sqrt(200)` prints `14.14214`, meaning each side of the 200-square-inch booth banner is about `14.1` inches long. `abs(total - 480)` prints `1.776`, showing the quote sits `$1.776` (about `$1.78`) below the `$480` target budget even though `478.224 - 480` is negative.

=== step === concept
## Default and Positional Arguments

So far you have passed inputs to functions in order. What happens if you leave an input out or swap two inputs? Start with the per-rider cost from the 24-jersey total (`478.224`), then test three `round()` calls:

```r
# Compare default and positional round() calls on the 24-jersey total
per_rider <- 478.224 / 24
per_rider
round(per_rider)
round(per_rider, 2)
round(2, per_rider)
#> [1] 19.926
#> [1] 20
#> [1] 19.93
#> [1] 2
```

In the output, `19.926` is the raw per-rider cost, `20` rounds to whole dollars, `19.93` rounds to cents, and `2` appears because R rounded the number `2` to roughly `20` decimal places instead of rounding `19.926` to `2` places.

Some inputs carry a **default value** so you can skip them (`round()` defaults to 0 decimal places when you leave off the second input). Without labels, R uses **positional arguments**: it matches inputs strictly by order, so swapping `2` and `per_rider` silently changes the calculation.

=== step === concept
## Named Arguments with =

To avoid mixing up input order, label each input explicitly. `round()` names its first input `x` (the number to round) and its second `digits` (decimal places):

```r
# Match round() inputs by name with = on the 24-jersey total
per_rider <- 478.224 / 24
round(per_rider, digits = 2)
round(digits = 2, x = per_rider)
#> [1] 19.93
#> [1] 19.93
```

Both calls print `19.93` (`$19.93` per rider), even though the second swaps the order. These labeled inputs are **named arguments**: once you name them, R matches each value to the right input regardless of position.

Inside a function call, use a single `=` to connect an argument name to its value, unlike `<-` for saving a value as a named object.

=== step === quiz
## Match the Argument Style

Match each `round()` call to the result and argument rule behind it.

::match {"gate":true, "prompt":"Pair each call with its output and reason.", "pairs":[["round(19.926)","20 (uses default digits = 0)"],["round(19.926, 1)","19.9 (matched by position)"],["round(digits = 2, x = 19.926)","19.93 (matched by name, order ignored)"],["round(2, 19.926)","2 (swapped positional order)"]], "ok":"All four match. Named arguments ignore order, omitted optional arguments fall back to defaults, and unnamed positional arguments depend strictly on order.", "no":"Look at whether each call supplies argument names (=) or leaves digits out so R falls back to 0."}
::hint When digits is omitted, round() defaults to 0 decimal places.
::hint In round(2, 19.926), R treats 2 as the number to round, not as the decimal count.

=== step === widget
## Raw Output vs. a Shareable Quote

Raw calculations in R keep extra decimal digits (`478.224`, `19.926`) that look messy in a quick email summary. Toggle between **Raw print** and **Report table** below to compare unformatted order calculations against rounded figures for 12, 24, and 30 jerseys (using the same $18 unit price, $60 setup fee, 10% discount, and 8% tax).

::widget styled-table {"cols":["order_size","quote_total","per_rider"],"rows":[[12,268.272,22.356],[24,478.224,19.926],[30,583.2,19.44]],"formats":{"order_size":"comma","quote_total":"dollar","per_rider":"1dp"},"title":"Cycling Club Jersey Quote Options","note":"Totals rounded to the nearest dollar; per-rider prices rounded to 1 decimal place. Includes 10% discount and 8% tax."}

Notice how the per-rider cost drops from `22.4` down to `19.4` as more riders share the fixed `$60` screen setup fee, and rounding turns raw decimals into clean figures you can send immediately.

=== step === tryit
## Round the Per-Rider Price and Check the Gap

Use `round()` and `abs()` to complete the two `____` blanks below. First save `rider_price` as `per_rider` rounded to `2` decimal places (`19.93`). Then save `budget_gap` as the positive distance between `rider_price` and a `$20` rider budget (`0.07`).

```r
# Compute the rounded per-rider price and distance from a $20 budget
per_rider <- 478.224 / 24
rider_price <- ____
budget_gap <- ____
rider_price
budget_gap
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*per_rider[ \\t]*(?:<-|=)[ \\t]*(?:478\\.224[ \\t]*/[ \\t]*24)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rider_price[ \\t]*(?:<-|=)[ \\t]*(?:round[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?per_rider[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?2(?:\\.0+)?|digits[ \\t]*=[ \\t]*2(?:\\.0+)?[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?per_rider|2(?:\\.0+)?[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*per_rider)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*budget_gap[ \\t]*(?:<-|=)[ \\t]*(?:abs[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:(?:rider_price[ \\t]*-[ \\t]*20(?:\\.0*)?|20(?:\\.0*)?[ \\t]*-[ \\t]*rider_price)|[(][ \\t]*(?:rider_price[ \\t]*-[ \\t]*20(?:\\.0*)?|20(?:\\.0*)?[ \\t]*-[ \\t]*rider_price)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*per_rider[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*per_rider[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rider_price[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rider_price[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*budget_gap[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*budget_gap[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rider_price[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bper_rider\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*per_rider[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*budget_gap[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\brider_price\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rider_price[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Spot on. rider_price is 19.93 and abs() turns -0.07 into the positive gap 0.07.", "no":"Use round() with per_rider and 2 digits for rider_price, and use abs() around rider_price - 20 (or 20 - rider_price) for budget_gap."}
::hint Call round(per_rider, 2) or round(per_rider, digits = 2) for rider_price.
::hint Wrap rider_price - 20 inside abs(...) so the gap is positive.
::solution
```r
# Compute the rounded per-rider price and distance from a $20 budget
per_rider <- 478.224 / 24
rider_price <- round(per_rider, 2)
budget_gap <- abs(rider_price - 20)
rider_price
budget_gap
```

=== step === concept
## Reading First-Day Error Messages Calmly

Everything ran cleanly so far. When a typo stops R, an error message tells you where to look. An error does not mean anything broke: it is simply R stopping and naming what it could not find or finish.

<img src="www/lesson-diagrams/R-Syntax-and-First-Objects/error-anatomy.svg" alt="Diagram showing three common first-day R error messages beside their diagnosis and one-line fix: object Jerseys not found, could not find function roun, and unexpected end of input from a missing closing parenthesis" class="lesson-diagram">

The snippet below shows those three mistakes alongside the exact error text R prints (kept non-runnable so it does not halt the page):

```r-static
# Three common beginner errors and the exact message R returns
Jerseys
# Error: object 'Jerseys' not found

roun(478.224, 2)
# Error in roun(478.224, 2) : could not find function "roun"

round(478.224, 2
# Error: unexpected end of input
```

=== step === concept
## Unclosed Quotes and the + Console Prompt

Just like an unclosed parenthesis, an unclosed quotation mark stops R. Text labels in R must be wrapped in matching quotation marks, like `quote_label <- "Club Jersey"`. Leaving off the closing `"` triggers `unexpected INCOMPLETE_STRING`, which is R's label for unfinished text.

```r-static
# A complete text label vs. a missing closing quote
quote_label <- "Club Jersey"    # valid: matching opening and closing quotes

quote_label <- "Club Jersey
# Error: unexpected INCOMPLETE_STRING
```

When you type commands directly into an interactive R console (its live typing prompt), leaving either a quote or a `(` open may instead show a `+` at the start of a new line. That `+` means "waiting for you to finish the line" (not addition): type the closing quote or parenthesis to complete the command.

=== step === quiz
## Diagnose the Error

Fill in the three blanks to match each error message to its quick fix.

::fill-blank {"gate":true, "prompt":"When R prints object not found, check the spelling and ___ of your name; when R prints could not find function, fix the ___ name; when a quote or parenthesis stays open, complete the ___.", "blanks":["capitalization","function","pair"], "bank":["capitalization","function","pair","discount","comment"], "ok":"Exactly right. Most day-one errors boil down to letter case, a mistyped function name, or an unclosed quote or parenthesis.", "no":"Think about the three common errors: Jerseys vs. jerseys, roun() vs. round(), and round(478.224, 2 with no closing parenthesis."}
::hint Jerseys fails even when jerseys exists because R treats uppercase and lowercase letters as different.
::hint Every opening parenthesis or quotation mark needs a matching closing mark to finish the pair.

=== step === concept
## Quick Argument Lookups with args()

Error messages tell you when something went wrong, and R also gives you fast ways to check a function before guessing its inputs. Nobody memorizes every argument name.

When you only need a quick reminder of what inputs a function takes and what its defaults are, run `args()`. Notice you pass the bare function name without `()` (writing `round`, not `round()`) because you are handing R the function to inspect rather than running it yet:

```r
# Inspect the argument names and default values of round() and sqrt()
args(round)
args(sqrt)
#> function (x, digits = 0, ...) 
#> NULL
#> function (x) 
#> NULL
```

Read each part of that output like this:

- `function (x, digits = 0, ...)` shows that `round()` needs `x`, defaults `digits` to `0`, and keeps `...` for extra optional settings you do not need here.
- `function (x)` shows that `sqrt()` takes a single input, `x`.
- You can ignore the `NULL` line underneath each result; R prints it only because `args()` displays the input list without the internal code inside the function.

=== step === concept
## Opening Full Manual Pages with ?

When you want more than the input list, open the full manual page inside RStudio (a popular app for running R) or an R console by typing a question mark right before the bare function name (again without `()`) with no space:

```r-static
# Open the full help page for round() inside an interactive R console
?round
```

A `?round` lookup opens the Description, Usage, Arguments, and Examples sections. It is shown statically here so it does not open a separate help window.

=== step === quiz
## Put the Debugging Steps in Order

Arrange these four steps in the order you should follow when a line of R fails or confuses you.

::reorder {"gate":true, "prompt":"Drag each step into the most practical order.", "ok":"Solid habit. Read the message first, inspect typos and pairs, check args() or ? if an argument looks unfamiliar, and re-run dependent lines after fixing.", "no":"Start by reading what R actually printed before making edits or looking up documentation, and finish by re-running dependent lines."}
- Read the exact error message to see whether an object, function, or symbol is flagged.
- Check spelling, capitalization, and matching quotes or parentheses on that line.
- Run args() or check ? with the function name if you are unsure what arguments it accepts.
- Re-run the fixed line and any later line that depends on its result.
::hint You cannot know what to inspect until you read the clue R printed.
::hint Dependent objects keep their old values until you re-run their assignment lines.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [An Introduction to R (CRAN)](https://cran.r-project.org/doc/manuals/r-release/R-intro.html) - the official R manual covering expressions, assignment, and workspace objects.
- [R Documentation: round (Rounding of Numbers)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Round.html) - argument rules and defaults for `round()`.
- [R Documentation: Assignment Operators](https://stat.ethz.ch/R-manual/R-devel/library/base/html/assignOps.html) - how `<-` binds names to values in R.
- [R Documentation: Documentation / Help](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/Question.html) - using `?` to open function manual pages.

=== step === complete
## First Session Complete

You used R as a calculator with proper parentheses, stored and updated named objects with `<-`, spotted why dependent objects hold old snapshots until re-run, and respected R naming rules and case sensitivity.

You also called built-in functions (`round()`, `sqrt()`, `abs()`) with positional, named, and default arguments, diagnosed common first-day errors calmly, and checked function inputs with `args()` and `?`. Every quote calculation now lives in readable lines you can tweak and re-run without starting from scratch.
