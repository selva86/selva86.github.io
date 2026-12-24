---
title: "R Foundations Lesson 3: Operators, Recycling, and Coercion"
description: "Operate on whole vectors at once with arithmetic, comparisons, and logical operators, catch silent vector recycling bugs, and count matches with sum() and mean()."
catalog_blurb: "Operate on whole vectors, catch recycling bugs, and count matches."
post_type: "LESSON"
curriculum_id: "1.1.3"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-basics"
course_title: "R Foundations: The Basics"
course_lesson: "3"
course_total: "5"
course_landing: "R-Foundations-Basics-Course.html"
course_prev: "Atomic-Vectors-and-Data-Types.html"
course_next: "Missing-and-Special-Values.html"
target_minutes: "11"
---

=== step === cover
## Operators, Recycling, and Coercion
<img src="www/lesson-scenes/Operators-Recycling-and-Coercion.svg" alt="Two cardboard parcel boxes resting on an emerald platform scale with two curved cycling arrows above" class="lesson-scene-img">

You run morning dispatch at the Northside parcel-locker depot, pricing boxes and assigning express bikes before the 8:00 a.m. van rolls out. One wrong calculation either overcharges a neighborhood customer or sends an oversized parcel onto the wrong courier.

Six parcels sit on the morning belt, and R lets you update every weight, shipping fee, and eligibility check across all six boxes at once instead of working through them one by one.

You would expect R to stop with an error whenever two vectors do not have the same length. Instead, pairing 6 parcel totals with 2 surcharges (say, if only 2 surcharges were entered by mistake) produces no warning at all and quietly repeats the 2 surcharges three times. Pairing 5 parcel totals with 2 surcharges prints a warning, yet R still hands back a finished answer built from a lopsided repeat.

How does R operate across entire vectors, when does it recycle a shorter vector silently or with a warning, and how do yes-or-no checks turn into counts and proportions?

=== step === concept
## Arithmetic on Every Parcel at Once

Start with the six morning parcel weights in kilograms. Instead of calculating one box at a time, you apply `+`, `-`, `*`, or `/` directly to the whole vector.

Run the block below to add a 0.5 kg empty box weight, multiply by a $4 per kg rate, find how many 0.5 kg increments fit in each weight, and subtract 0.5 kg.

```r
# Apply arithmetic operators to all six parcel weights at once
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
weights + 0.5
#> [1] 2.0 4.5 3.0 6.5 1.5 5.5
weights * 4
#> [1]  6 16 10 24  4 20
weights / 0.5
#> [1]  3  8  5 12  2 10
weights - 0.5
#> [1] 1.0 3.5 2.0 5.5 0.5 4.5
```

Each single operation touches every element and returns a new vector of length 6 (leaving `weights` itself unchanged because nothing used `<-`).

Parcel 1 at `1.5` kg becomes `2.0` kg with packaging, ships for $6, holds 3 half-kilogram increments, and drops to `1.0` kg when `0.5` kg is subtracted, while the heaviest `6.0` kg parcel ships for $24. This style is called **vectorized arithmetic**, and it is how R avoids repetitive one-by-one calculations.

=== step === concept
## Pairing Two Vectors Side by Side

When both vectors have the same length, R lines them up position by position: slot 1 with slot 1, slot 2 with slot 2, all the way through slot 6.

Here each parcel has its own weight-based shipping charge (`shipping`) and packaging fee (`box_fee`).

<img src="www/lesson-diagrams/Operators-Recycling-and-Coercion/elementwise-pairing.svg" alt="Element-by-element addition lining up shipping (6, 16, 10, 24, 4, 20) directly above box_fee (2, 4, 2, 6, 2, 4) to produce total (8, 20, 12, 30, 6, 24)" class="lesson-diagram">

Run the code to add them slot by slot, then subtract `box_fee` to recover `shipping`.

```r
# Add and subtract two equal-length parcel cost vectors
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
shipping <- weights * 4
box_fee <- c(2, 4, 2, 6, 2, 4)
total <- shipping + box_fee
total
#> [1]  8 20 12 30  6 24
total - box_fee
#> [1]  6 16 10 24  4 20
```

Because `shipping` and `box_fee` both have length 6, every value meets an exact partner. Parcel 1 totals $8 from $6 + $2, parcel 4 totals $30 from $24 + $6, and subtracting `box_fee` recovers the original shipping charges: `6, 16, 10, 24, 4, 20`.

=== step === quiz
## Quick Check: Predict the Paired Output

Trace each slot from left to right mentally before checking your answer.

::predict {"correct":2, "gate":true, "code":"c(10, 20, 30, 40) - c(2, 5, 10, 5)", "ok":"Right! R subtracts slot by slot: 10 - 2 = 8, 20 - 5 = 15, 30 - 10 = 20, and 40 - 5 = 35.", "no":"Pair slot 1 with slot 1, slot 2 with slot 2, slot 3 with slot 3, and slot 4 with slot 4, subtracting the right value from the left."}
- `8 15 20 30`
- `8 15 20 35`
- `10 20 30 35`
- An error because subtraction only works on single numbers
::hint Subtract the first value of the second vector (`2`) from `10`, then repeat for the remaining three slots.
::hint Check the fourth slot carefully: `40 - 5`.

=== step === concept
## When Lengths Differ: Clean Recycling

Notice something we already did on the parcel weights: `weights + 0.5` combined a vector of length 6 with a single number of length 1. R did not complain because it applies **vector recycling**.

When two vectors have different lengths, R repeats the shorter vector from its first element until it matches the longer one. For a single number (a **scalar**), it repeats that one number for every slot.

The same thing happens with a length-2 surcharge vector `c(2, 5)` on 6 parcels (say, only two surcharges were typed in by mistake for six parcels). Because 6 is an exact multiple of 2, R repeats `2, 5` three full times with zero warning.

```r
# Recycle a scalar (length 1) and an exact multiple (length 2) across 6 totals
total <- c(8, 20, 12, 30, 6, 24)
total + 1
#> [1]  9 21 13 31  7 25
total + c(2, 5)
#> [1] 10 25 14 35  8 29
```

In the output, `total + 1` adds $1 to every parcel (lifting parcel 1 to $9, parcel 4 to $31, and parcel 5 to $7, giving `9 21 13 31 7 25`).

For `total + c(2, 5)`, R added `2` to slots 1, 3, and 5, and `5` to slots 2, 4, and 6: parcel 1 rises from $8 to $10 and parcel 2 rises from $20 to $25, producing `10 25 14 35 8 29`. No message warned you that the two vectors had different lengths.

=== step === concept
## Partial Recycling and the Silent-Bug Trap

Now suppose one parcel gets cancelled on Tuesday, leaving 5 totals instead of 6. Because 5 is not a multiple of 2, R cannot finish the third copy of `c(2, 5)`.

<img src="www/lesson-diagrams/Operators-Recycling-and-Coercion/vector-recycling.svg" alt="Comparison of three R vector recycling cases: scalar 0.5 recycled 6 times without warning, length 2 vector (2, 5) recycled 3 full times into length 6 silently, and length 2 vector (2, 5) cut off after 2 into length 5 with a warning" class="lesson-diagram">

Run the block below to see **partial recycling** in action. When you click Run, interactive R prints a warning line right beneath the output saying `"longer object length is not a multiple of shorter object length"`, yet it still returns 5 numbers using `2, 5, 2, 5, 2` (and drops the trailing `5`).

```r
# Add a length-2 surcharge to 5 totals to trigger a partial-recycling warning
five_costs <- c(8, 20, 12, 30, 6)
five_costs + c(2, 5)
#> [1] 10 25 14 35  8
```

In the printed result `10 25 14 35 8`, parcel 5 went from $6 to $8 because R reused `2` and dropped the trailing `5`.

This creates a subtle trap on real dispatch sheets. A non-multiple mismatch at least shouts at you with a warning, whereas an accidental clean multiple (like 2 or 3 fees paired with 6 parcels) stays completely silent and still gives plausible-looking numbers. Checking `length()` before combining vectors protects you from both.

=== step === quiz
## Check: Match Each Pairing to R Behavior

::match {"gate":true, "prompt":"Match each pair of vector lengths to what R does when you add them:", "pairs":[["length 6 + length 6","Pairs straight across with no recycling"],["length 6 + length 1","Repeats one value 6 times, no warning"],["length 6 + length 3","Repeats twice silently, no warning"],["length 6 + length 4","Uses a partial copy and prints a warning"]], "ok":"Exact match! Only non-multiples like 6 and 4 print a warning; clean multiples like 6 and 3 recycle in silence.", "no":"Ask whether the longer length (6) divides evenly by the shorter length. Evenly means silent recycling; a leftover remainder means a warning."}
::hint Check `6 / 3` versus `6 / 4` to see which one divides evenly.
::hint Remember that a single number (length 1) always repeats silently across the whole vector.

=== step === quiz
## Quick Check: Predict Recycled Addition

What does R return (with no warning) when you run `c(10, 20, 30, 40) + c(1, 2)`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct! Because 4 is an exact multiple of 2, R silently recycles `c(1, 2)` into `c(1, 2, 1, 2)` and adds slot by slot to get `11 22 31 42`.", "no":"When adding numeric vectors, R does not error on mismatched lengths; it repeats the shorter vector and only warns when the longer length is not a multiple of the shorter length."}
- `11 22 30 40`
- `11 21 32 42`
- `11 22 31 42`
- Stops with an error because length 4 and length 2 do not match
::hint R repeats the shorter vector `c(1, 2)` from its first element until it reaches length 4: `c(1, 2, 1, 2)`.
::hint Add slot by slot: `10 + 1`, `20 + 2`, `30 + 1`, and `40 + 2`.

=== step === concept
## Asking Yes-or-No Questions with Comparisons

Pricing is only half the dispatch sheet. You also need to ask questions about every parcel at once: which boxes weigh at most 3 kg, which exceed 4 kg, and which are headed to the `"local"` zone?

R answers those questions with six **comparison operators**:

| Operator | Question it asks |
|---|---|
| `>` | Greater than? |
| `<` | Less than? |
| `>=` | Greater than or equal to? |
| `<=` | Less than or equal to? |
| `==` | Exactly equal to? |
| `!=` | Not equal to? |

Use double equals `==` to test equality; a single `=` (or `<-`) assigns an object instead. Comparisons also work on text, matching exact characters and letter case.

```r
# Compare parcel weights and zones to produce TRUE/FALSE logical vectors
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
weights <= 3
#> [1]  TRUE FALSE  TRUE FALSE  TRUE FALSE
weights > 4
#> [1] FALSE FALSE FALSE  TRUE FALSE  TRUE
zones == "local"
#> [1]  TRUE FALSE FALSE  TRUE  TRUE FALSE
zones != "metro"
#> [1]  TRUE FALSE FALSE  TRUE  TRUE FALSE
```

Every comparison returns a **logical vector** of `TRUE` and `FALSE` values, one answer per parcel. Here parcels 1, 3, and 5 weigh `<= 3` kg, parcels 4 and 6 exceed `4` kg (parcel 2 sits right at `4.0` kg, so it is `FALSE`), and `zones == "local"` agrees with `zones != "metro"` because only two zones exist.

=== step === quiz
## Check: Fill In the Comparison Operators

::fill-blank {"gate":true, "prompt":"To check which parcels weigh at most 3 kg, use ___; to test whether a zone equals local instead of assigning a value, use ___; and to flag every zone except metro, use ___.", "blanks":["<=", "==", "!="], "bank":["<=", "==", "!=", "=", ">="], "ok":"Spot on! `<=` includes 3 kg, `==` tests equality, and `!=` flags values that are not equal.", "no":"Look at the meaning of each slot: at most means less than or equal, testing equality uses two equals signs, and excluding a value means not equal."}
::hint Remember that single `=` assigns a value rather than asking a yes-or-no question.
::hint "At most 3 kg" means weights less than or equal to 3.

=== step === tryit
## Try It: Flag Light and Local Parcels

Replace both `____` blanks to create two logical vectors of length 6:
- `light`: parcels weighing 3 kg or less (`weights` compared with `3`).
- `is_local`: parcels whose zone equals `"local"`.

Then click **Check** to verify your code.

```r
# Define parcel weights (kg) and delivery zones
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")

# Flag light (<= 3 kg) and local parcels
light <- ____
is_local <- ____

light
is_local
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*light[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*light[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*is_local[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*is_local[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*light[ \\t]*(?:<-|=)[ \\t]*(?:(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)|[(][ \\t]*(?:(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*is_local[ \\t]*(?:<-|=)[ \\t]*(?:(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)|[(][ \\t]*(?:(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Both `light` and `is_local` return six TRUE/FALSE flags, one per parcel.", "no":"Use `<=` to compare `weights` to `3`, and `==` to compare `zones` to \"local\" (keep the quotes around local)."}
::hint "3 kg or less" includes 3 kg itself, so use `<=` rather than `<`.
::hint Put `"local"` in quotes and test equality with double equals `==`.
::solution
```r
# Define parcel weights (kg) and delivery zones
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")

# Flag light (<= 3 kg) and local parcels
light <- weights <= 3
is_local <- zones == "local"

light
is_local
```

=== step === concept
## Combining Conditions with AND and OR

Single comparisons rarely settle a real dispatch rule. A parcel fits the express bike only if it is light (at most 3 kg) AND local, and it needs special handling if it is heavy (over 4 kg) OR marked fragile.

R gives you two **element-wise logical operators** to combine logical vectors slot by slot:

- `a & b` (AND): returns `TRUE` only when both `a` and `b` are `TRUE`.
- `a | b` (OR): returns `TRUE` when at least one of `a` or `b` is `TRUE`.

Here `fragile` is a logical vector marking whether each of the six morning parcels needs careful handling. R evaluates comparisons (`>`, `<=`, `==`) before `&` and `|`, so `weights > 4 | fragile` checks each weight first and then combines the flags:

```r
# Combine parcel conditions element by element with & and |
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
fragile <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE)
light <- weights <= 3
local <- zones == "local"
bike_ok <- light & local
bike_ok
#> [1]  TRUE FALSE FALSE FALSE  TRUE FALSE
special <- weights > 4 | fragile
special
#> [1]  TRUE FALSE FALSE  TRUE FALSE  TRUE
```

Read both length-6 outputs down the belt: `bike_ok` flags parcels 1 and 5, while `special` flags parcels 1 (fragile only), 4 (heavy and fragile), and 6 (heavy only).

=== step === concept
## Flipping Conditions with NOT

Express bikes also require non-fragile parcels, so you need a way to keep every box where `fragile` is `FALSE`.

R's third element-wise logical operator handles that flip:

- `!a` (NOT): flips `TRUE` to `FALSE` and `FALSE` to `TRUE`.

Run the block below to flip `fragile` into `!fragile` and combine it with `bike_ok` across all six morning parcels:

```r
# Flip fragile flags with ! and keep only non-fragile bike_ok parcels
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
fragile <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE)
bike_ok <- weights <= 3 & zones == "local"
!fragile
#> [1] FALSE  TRUE  TRUE FALSE  TRUE  TRUE
bike_ok & !fragile
#> [1] FALSE FALSE FALSE FALSE  TRUE FALSE
```

`!fragile` flips fragile parcels 1 and 4 to `FALSE` (turning parcels 2, 3, 5, and 6 to `TRUE`), so combining `bike_ok & !fragile` drops fragile parcel 1 and leaves only parcel 5 passing all three checks.

=== step === quiz
## Check: Which Conditions Return TRUE?

Suppose one parcel has `light <- TRUE`, `local <- FALSE`, and `fragile <- TRUE`.

::multi-select {"correct":[2,3], "gate":true, "ok":"Correct! `light | local` is TRUE because `light` is TRUE, and `light & !local` is TRUE because `!local` flips FALSE to TRUE.", "no":"Check each piece step by step: `&` requires TRUE on both sides, `|` needs at least one TRUE, and `!` flips TRUE to FALSE and FALSE to TRUE."}
- `light & local`
- `light | local`
- `light & !local`
- `!fragile`
::hint Remember that `!local` flips `FALSE` into `TRUE`, and `!fragile` flips `TRUE` into `FALSE`.
::hint Test each expression by replacing `light`, `local`, and `fragile` with `TRUE`, `FALSE`, and `TRUE`.

=== step === concept
## Turning TRUE and FALSE into 1 and 0

Once you have a logical vector like `bike_ok`, you usually want two summary numbers: how many parcels qualified, and what share of the morning run qualified.

Start with a tiny three-value check to see what R does when you use `+` on `TRUE` and `FALSE`. Adding `0` forces R to convert `TRUE` and `FALSE` to numbers without shifting the resulting 1s and 0s:

```r
# Add logical values and add 0 to reveal their numeric values
TRUE + TRUE + FALSE
#> [1] 2
c(TRUE, FALSE, TRUE) + 0
#> [1] 1 0 1
```

R treats `TRUE` as `1` and `FALSE` as `0`, so `TRUE + TRUE + FALSE` returns `2` and adding `0` turns `TRUE, FALSE, TRUE` into `1 0 1`. This automatic step is called **logical-to-numeric coercion**.

=== step === widget
## Explore: Watch Coercion Climb the Type Ladder

Just above, arithmetic with `+` converted `TRUE` and `FALSE` into numbers (`1` and `0`). Combining mixed types inside `c()` climbs a one-way type ladder (`logical`, `integer`, `double`, `character`).

Click `+ 7L (integer)` and then `+ 3.5 (double)` below. Watch the elements turn into `1` and `0`, and watch `typeof(x)` climb from `"integer"` to `"double"` (the widget preview shows `1 0 1 7 3.5`). Click **Run** inside the **Run it in R** box at that point to confirm R itself aligns all decimals (`1.0 0.0 1.0 7.0 3.5`).

::widget vector-coercion {"start":[{"lit":"TRUE","type":"logical"},{"lit":"FALSE","type":"logical"},{"lit":"TRUE","type":"logical"}]}

Then click `+ "hi" (text)` and watch every element convert straight from its original value (`TRUE` and `FALSE`, not `"1"` and `"0"`) into quoted text (`"TRUE"`, `"FALSE"`, `"TRUE"`, `"7"`, `"3.5"`, `"hi"`), where math stops working.

=== step === concept
## Counting and Proportions with sum() and mean()

Setting text aside, put logical-to-numeric coercion to work on our morning dispatch flags. Because `TRUE` behaves like `1` and `FALSE` behaves like `0`, two everyday functions become instant tally tools:

- `sum()` adds up all the `1`s, giving the **count** of `TRUE` values.
- `mean()` adds up the `1`s and divides by the total length, giving the **proportion** (share) of `TRUE` values.

Run the block below to print `bike_ok` and `special` right above their counts and proportions across the six morning parcels.

```r
# Print parcel flags alongside their counts (sum) and proportions (mean)
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
fragile <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE)
bike_ok <- weights <= 3 & zones == "local"
special <- weights > 4 | fragile
bike_ok
#> [1]  TRUE FALSE FALSE FALSE  TRUE FALSE
sum(bike_ok)
#> [1] 2
mean(bike_ok)
#> [1] 0.3333333
special
#> [1]  TRUE FALSE FALSE  TRUE FALSE  TRUE
sum(special)
#> [1] 3
mean(special)
#> [1] 0.5
```

Two of the six parcels fit `bike_ok`, a proportion of `0.3333333` (one third), and three of the six need special handling, a proportion of `0.5` (half).

=== step === quiz
## Check: Estimate the Share of TRUE Values

Slide to the exact number returned by `mean(c(TRUE, TRUE, FALSE, TRUE, TRUE, FALSE, TRUE, TRUE))`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.5, "answer":0.75, "tol":0.05, "label":"What proportion of this 8-value vector is TRUE?", "unit":"", "ok":"Right on! There are 6 TRUE values out of 8 total, and 6 / 8 = 0.75.", "no":"Count the TRUE values and divide by 8 (the total length of the vector)."}
::hint Count how many `TRUE` values appear in the vector and how many total values there are.
::hint Divide 6 by 8 (which simplifies to 3 / 4) as a decimal.

=== step === tryit
## Try It: Find Express Parcels and Their Share

The starter code already builds `bike_ok` (light AND local). Replace both `____` blanks to:
- `express_ok`: keep parcels that are `bike_ok` AND not fragile (use `&` and `!`).
- `share_ok`: compute the proportion of parcels that are `express_ok` using `mean()`.

```r
# Build morning parcel vectors and the light-local flag
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
fragile <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE)
bike_ok <- weights <= 3 & zones == "local"

# Keep bike_ok parcels that are NOT fragile, then find the share
express_ok <- ____
share_ok <- ____

express_ok
share_ok
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*express_ok[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*express_ok[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_ok[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*share_ok[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_ok[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bexpress_ok\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*express_ok[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*express_ok[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:(?:bike_ok|[(][ \\t]*bike_ok[ \\t]*[)])[ \\t]*&[ \\t]*(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)])|(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)])[ \\t]*&[ \\t]*(?:bike_ok|[(][ \\t]*bike_ok[ \\t]*[)]))|[(][ \\t]*(?:(?:bike_ok|[(][ \\t]*bike_ok[ \\t]*[)])[ \\t]*&[ \\t]*(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)])|(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)])[ \\t]*&[ \\t]*(?:bike_ok|[(][ \\t]*bike_ok[ \\t]*[)]))[ \\t]*[)])|(?=[^;\\n#]*(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights))(?=[^;\\n#]*(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones))(?=[^;\\n#]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)]))(?:(?:(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)|[(][ \\t]*(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)[ \\t]*[)])|(?:(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)|[(][ \\t]*(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)[ \\t]*[)])|(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)]))[ \\t]*&[ \\t]*(?:(?:(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)|[(][ \\t]*(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)[ \\t]*[)])|(?:(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)|[(][ \\t]*(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)[ \\t]*[)])|(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)]))[ \\t]*&[ \\t]*(?:(?:(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)|[(][ \\t]*(?:weights[ \\t]*<=[ \\t]*3(?:\\.0+|L)?|3(?:\\.0+|L)?[ \\t]*>=[ \\t]*weights)[ \\t]*[)])|(?:(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)|[(][ \\t]*(?:zones[ \\t]*==[ \\t]*(?:\"local\"|'local')|(?:\"local\"|'local')[ \\t]*==[ \\t]*zones)[ \\t]*[)])|(?:![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])|[(][ \\t]*![ \\t]*(?:fragile|[(][ \\t]*fragile[ \\t]*[)])[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_ok[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*express_ok[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*express_ok[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*express_ok[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*express_ok[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*express_ok[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*express_ok[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Only parcel 5 passes all three rules, so mean(express_ok) returns 0.1666667 (1 out of 6).", "no":"Flip fragile with !fragile, combine it with bike_ok using &, then pass express_ok to mean() to get the share."}
::hint Use `!fragile` to mark parcels that are NOT fragile, and join it with `bike_ok` using `&`.
::hint Remember that `mean()` on a logical vector gives the proportion of `TRUE` values.
::solution
```r
# Build morning parcel vectors and the light-local flag
weights <- c(1.5, 4.0, 2.5, 6.0, 1.0, 5.0)
zones <- c("local", "metro", "metro", "local", "local", "metro")
fragile <- c(TRUE, FALSE, FALSE, TRUE, FALSE, FALSE)
bike_ok <- weights <= 3 & zones == "local"

# Keep bike_ok parcels that are NOT fragile, then find the share
express_ok <- bike_ok & !fragile
share_ok <- mean(express_ok)

express_ok
share_ok
```

=== step === concept
## Check Lengths Before You Trust a Total

Now that you can build and tally express-bike flags like `express_ok` and `share_ok`, keep one habit before trusting any total or share: make sure the vectors you combined actually had the lengths you expected.

Here is the whole recycling rule in one quick summary table whenever you combine two vectors:

| Lengths | What R does | Warning? |
|---|---|---|
| Same (6 and 6) | Pairs slot by slot, no recycling | No |
| Scalar (6 and 1) | Repeats the single value 6 times | No |
| Clean multiple (6 and 2 or 3) | Repeats full copies silently | No |
| Non-multiple (5 and 2, or 6 and 4) | Uses a partial copy, drops the rest | Yes |

Before adding two vectors in real work, a quick `length()` equality check catches accidental recycling even when R stays silent:

```r
# Check vector lengths with == before combining costs and surcharges
total <- c(8, 20, 12, 30, 6, 24)
box_fee <- c(2, 4, 2, 6, 2, 4)
surcharge <- c(2, 5)
length(total) == length(box_fee)
#> [1] TRUE
length(total) == length(surcharge)
#> [1] FALSE
```

Seeing `TRUE` for `length(total) == length(box_fee)` confirms an exact length match, while `FALSE` means the shorter vector will recycle if you add it to `total`, so you can verify whether repeating `c(2, 5)` was truly intended.

=== step === quiz
## Check: Order the Safe Dispatch Steps

::reorder {"gate":true, "prompt":"Arrange these four actions from first to last to price a batch of parcels and find the express share without a silent recycling bug:", "ok":"Exact order! Verify lengths first, run vectorized math, build your logical flags, and then summarize with sum() or mean().", "no":"Check what must happen first to prevent silent recycling, and remember that sum() or mean() needs a logical vector to exist first."}
- Check that your input vectors have matching lengths with `length()` and `==`.
- Compute parcel totals with vectorized arithmetic (`+`, `-`, `*`, `/`).
- Build a logical vector using comparisons and `&`, `|`, or `!`.
- Call `sum()` or `mean()` on the logical vector to count matches or find the share.
::hint Before doing arithmetic on two vectors, verify that their lengths match.
::hint `sum()` and `mean()` come last because they summarize the finished logical vector.

=== step === concept
## References
::prose-only the sources are text, not a visual

- R Core Team, [An Introduction to R: Vector arithmetic and the recycling rule](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#Vector-arithmetic)
- R Core Team, [R Base Documentation: Logical Operators](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Logic.html)
- R Core Team, [R Base Documentation: Relational Operators](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Comparison.html)
- Hadley Wickham, Mine Çetinkaya-Rundel, and Garrett Grolemund, [R for Data Science (2e), Chapter 12: Logical vectors](https://r4ds.hadley.nz/logicals.html)

=== step === complete
## Dispatch Ready

You can now run vectorized arithmetic (`+`, `-`, `*`, `/`), comparisons (`>`, `<`, `>=`, `<=`, `==`, `!=`), and element-wise logical checks (`&`, `|`, `!`) across entire vectors at once, then turn `TRUE` and `FALSE` flags into counts and proportions with `sum()` and `mean()` via logical-to-numeric coercion (`TRUE -> 1`, `FALSE -> 0`).

You can also predict R's recycling rule for scalars, clean multiples (silent!), and non-multiples (partial repeat with a warning), and use `length()` with `==` to catch accidental length mismatches before trusting a total.
