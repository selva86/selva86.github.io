---
title: "R Foundations Lesson 3: Writing Functions in R"
description: "Bundle repeated R calculations into reusable functions with clear parameters, implicit or early return(), local variables, and named vector or list outputs."
catalog_blurb: "Wrap repeated work into a named function you can reuse anywhere."
post_type: LESSON
curriculum_id: "1.3.3"
course_id: "nr-programming"
course_title: "R Foundations: Programming"
course_lesson: "3"
course_total: "5"
course_landing: "R-Foundations-Programming-Course.html"
course_prev: "Control-Flow-in-R.html"
course_next: "Arguments-Defaults-and-the-Pipe.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "12"
---

=== step === cover
## Writing Functions in R

<img src="www/lesson-scenes/Writing-Functions-in-R.webp" alt="A half-painted emerald wall panel with a roller stopped mid-stroke beside an empty tipped-over paint tin" class="lesson-scene-img">

At a small hardware store counter, you quote paint cans for three rooms (two coats each) by copying the same R formula three times. Everything works until the supplier reformulates the paint and coverage drops from 400 to 350 square feet per gallon.

You update 400 to 350 in the first two room blocks and overlook the third. R quotes 3 tins for the living room instead of the 4 it actually needs, and the painter runs dry halfway down the wall.

How do you package a calculation into one reusable R function so every room always follows the same rule?

=== step === concept
## The copy-paste trap

Suppose one gallon of the store's new textured paint covers `350` square feet instead of the old `400`. You copy the formula for three rooms (`150`, `190`, and `580` sq ft of wall area), multiplying each by `2` coats. You update the first two blocks and miss the third.

`ceiling()` rounds any fraction up to the next whole number. For the den, `(190 * 2) / 350` is `1.09` gallons, so buying enough paint means taking home `2` tins.

```r
# Copy-pasted formula: first two updated to 350, living room missed at 400
alcove_gal <- ceiling((150 * 2) / 350)
den_gal <- ceiling((190 * 2) / 350)
living_gal <- ceiling((580 * 2) / 400)
c(alcove = alcove_gal, den = den_gal, living = living_gal)
#> alcove    den living 
#>      1      2      3
```

Inside `c()`, writing `label = value` names each slot in the printed vector.

The living room needs `1,160` square feet of paint across two coats. At `350` square feet per gallon, `1160 / 350` is `3.31`, so it really needs `4` tins, not `3`.

Three copies meant three places to remember. One missed edit silently shorted the order.

=== step === concept
## Anatomy of a function

Start by turning the den's paint formula into `paint_gallons()`, then call it for `190` sq ft and `2` coats.

```r
# Define paint_gallons() once and call it for the den
paint_gallons <- function(wall_sqft, coats) {
  ceiling((wall_sqft * coats) / 350)
}
paint_gallons(190, 2)
#> [1] 2
```

That `2` means the `190` sq ft den with `2` coats needs `2` tins. Defining `paint_gallons()` prints nothing; R stores the recipe and runs it only when you call it with parentheses.

<img src="www/lesson-diagrams/Writing-Functions-in-R/function-anatomy.svg" alt="Anatomy of an R function showing the name paint_gallons, the function keyword, parameters wall_sqft and coats, and the braced body returning whole tins" class="lesson-diagram">

That reusable recipe is a **function**, built from four parts shown above: a name (`paint_gallons`), the `function` keyword, parentheses holding its inputs (`wall_sqft, coats`), and curly braces `{ }` around its steps.

=== step === quiz
## Check: Spot the parts

Fill in the two missing pieces of an R function definition.

::fill-blank {"gate":true, "prompt":"To define a reusable rule, write a name, then <-, then ___ with your inputs inside parentheses, and wrap the steps in ___.", "blanks":["function","{ }"], "bank":["function","{ }","for","c( )"], "ok":"Right! The function keyword builds the function, and curly braces hold the body that runs on each call.", "no":"Look at the two parts in the definition: the keyword right after <- and the braces around the calculation."}
::hint The keyword is the same word you see after the assignment arrow in paint_gallons <- ...
::hint The body sits between an opening and closing curly brace.

=== step === concept
## Calling one rule on new rooms

Recall `paint_gallons <- function(wall_sqft, coats)`. In the definition, `wall_sqft` and `coats` are **parameters**, placeholder names for the inputs your function expects. When you call `paint_gallons(150, 2)`, the values `150` and `2` are **arguments** plugged into those placeholders in order.

Pass each room's wall area and coat count to the single definition. If coverage changes again, editing `350` in that one line fixes every call at once.

```r
# Reuse paint_gallons() across three rooms with the updated 350 rule
paint_gallons <- function(wall_sqft, coats) {
  total_sqft <- wall_sqft * coats
  ceiling(total_sqft / 350)
}
c(
  alcove = paint_gallons(150, 2),
  den = paint_gallons(190, 2),
  living = paint_gallons(580, 2)
)
#> alcove    den living 
#>      1      2      4
```

Now the living room comes back as `4` gallons, fixing the shortfall (from 3 to 4 gallons) without copying the math three times.

=== step === quiz
## Predict: One edit, new count

Suppose the supplier releases a thinner paint that covers `400` sq ft per gallon, so you change one line inside the function. What does the final call print?

::predict {"correct":2, "gate":true, "code":"paint_gallons <- function(wall_sqft, coats) {\n  ceiling((wall_sqft * coats) / 400)\n}\npaint_gallons(220, 2)", "ok":"Yes! Two coats cover 440 sq ft, 440 / 400 is 1.1, and ceiling() rounds up to 2 whole gallons.", "no":"Multiply 220 by 2 first, divide by 400, then remember what ceiling() does to a fraction."}
- 1
- 2
- 1.1
::hint 220 times 2 equals 440 square feet of painted wall.
::hint Divide 440 by 400, then round UP to the next whole number.

=== step === concept
## Reuse across rooms with a loop

Once a rule lives in a function, a `for` loop can run it across an entire job list in a few clean lines. Here `numeric(length(rooms))` creates five starting zeros to fill in, and the loop collects each room's gallon count in a data frame.

```r
# Estimate gallons for five rooms with a for loop
paint_gallons <- function(wall_sqft, coats) {
  ceiling((wall_sqft * coats) / 350)
}
rooms <- c("Alcove", "Den", "Hallway", "Kitchen", "Living")
areas <- c(150, 190, 340, 420, 580)
gallons <- numeric(length(rooms))
for (i in 1:length(rooms)) {
  gallons[i] <- paint_gallons(areas[i], 2)
}
data.frame(room = rooms, area = areas, gallons = gallons)
#>      room area gallons
#> 1  Alcove  150       1
#> 2     Den  190       2
#> 3 Hallway  340       2
#> 4 Kitchen  420       3
#> 5  Living  580       4
```

The counts run from `1` tin for Alcove up to `4` for Living, with both Den (`190` sq ft) and Hallway (`340` sq ft) rounding up to `2` tins. Every row stays readable because the loop says *what* you want for each room while `paint_gallons()` holds *how* to compute it.

=== step === widget
## See every room side by side

Toggle between `bar` and `line` to inspect the five gallon counts returned by `paint_gallons()`. Notice that the Den (`190` sq ft) and the Hallway (`340` sq ft) both round up to `2` tins (forming a flat shelf on the chart) because of whole-gallon rounding.

You do not need to learn `ggplot2` syntax yet; it simply draws the chart if you click Run.

::widget chart-plotter {"data":[{"x":"Alcove","y":1},{"x":"Den","y":2},{"x":"Hallway","y":2},{"x":"Kitchen","y":3},{"x":"Living","y":4}],"geoms":["bar","line"],"x":"room","y":"gallons","code":{"bar":"ggplot(df, aes(factor(room), gallons)) +\n  geom_col()","line":"ggplot(df, aes(room, gallons, group = 1)) +\n  geom_line()"}}

=== step === tryit
## Try it: Write paint_cost()

Each gallon costs `$42`. Complete `paint_cost()` with the parameter names `wall_sqft` and `coats` (in that order) so it sends back the total dollar cost for the gallons calculated inside, and keep the call `paint_cost(420, 2)` at the bottom. It should print `126`.

```r
# Write paint_cost() and call it for a 420 sq ft kitchen, 2 coats
paint_cost <- function(____, ____) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  ____
}

paint_cost(420, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*paint_cost[ \\t]*(?:<-|=)(?!=)(?:[^#\\n]*;[ \\t]*paint_cost[ \\t]*(?:<-|=)(?!=)|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*paint_cost[ \\t]*(?:<-|=)(?!=)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*paint_cost[ \\t]*(?:<-|=)(?![=])[ \\t]*function[ \\t]*[(][ \\t]*wall_sqft[ \\t]*,[ \\t]*coats[ \\t]*[)](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*gallons[ \\t]*(?:<-|=)(?![=])[ \\t]*ceiling[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*[)]|wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*/[ \\t]*350(?![0-9.])[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:return[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.]))[ \\t]*[)]|(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.])))[ \\t]*[)]|(?:[(][ \\t]*(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.]))[ \\t]*[)]|(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.])))|((?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*))[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(][ \\t]*(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.]))[ \\t]*[)]|(?:gallons[ \\t]*\\*[ \\t]*42(?![0-9.])|42[ \\t]*\\*[ \\t]*gallons(?![\\w.])))(?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:return[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?![\\w.])))(?:[ \\t]*;[ \\t]*|[ \\t]*(?:(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?)\\}(?=[ \\t]*;(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*paint_cost[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)][ \\t]*[)]|(?:(?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*)?paint_cost[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*paint_cost[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)][ \\t]*[)]|(?:(?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*)?paint_cost[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work! paint_cost(420, 2) computes 3 gallons and returns 126.", "no":"Check that the header names wall_sqft, coats in order, the final line multiplies gallons by 42, and paint_cost(420, 2) runs below it."}
::hint Match the exact parameter names used inside the body: wall_sqft, coats.
::hint Multiply gallons by 42 on the last line inside the braces.
::solution
```r
# Write paint_cost() and call it for a 420 sq ft kitchen, 2 coats
paint_cost <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  gallons * 42
}

paint_cost(420, 2)
```

=== step === concept
## Implicit vs. explicit return()

In `paint_cost()`, `gallons * 42` worked on its own with no extra keyword. Compare two versions of the gallon helper on the `190` sq ft den with `2` coats:

```r
# Compare no return() with explicit return()
gal_implicit <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  gallons
}
gal_explicit <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  return(gallons)
}
gal_implicit(190, 2)
#> [1] 2
gal_explicit(190, 2)
#> [1] 2
```

Both calls print `2` tins. By default, R sends back the last evaluated expression inside `{ }`, called an **implicit return**. Writing `return(gallons)` does the same job **explicitly**, which helps when you exit early or want the returned value to stand out.

=== step === concept
## Watch out: ending with an assignment

What happens if the last line inside `{ }` assigns the answer to a new name instead of leaving it bare? Try `gal_silent()` on the same `190` sq ft den with `2` coats:

```r
# Trailing assignment returns invisibly
gal_silent <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  result <- gallons
}
gal_silent(190, 2)
x <- gal_silent(190, 2)
x
#> [1] 2
```

Calling `gal_silent(190, 2)` alone prints nothing, yet saving it into `x` still stores `2`. Ending a function with an assignment returns `2` **invisibly**. Put `result` or `return(result)` on the final line to avoid that surprise.

=== step === concept
## Stopping early with return()

Explicit `return()` earns its keep when you need to exit early on bad inputs. What if someone at the counter types `0`, `-50`, or `NA` for `wall_sqft`? Without a check at the top, `-50` silently gives `0` gallons because `ceiling((-50 * 2) / 350)` is `ceiling(-0.29)`, which rounds up to `0`.

```r
# Guard against missing or non-positive wall area before calculating
safe_gallons <- function(wall_sqft, coats) {
  if (is.na(wall_sqft) || wall_sqft <= 0) {
    return(NA)
  }
  ceiling((wall_sqft * coats) / 350)
}
c(
  normal = safe_gallons(420, 2),
  zero = safe_gallons(0, 2),
  negative = safe_gallons(-50, 2),
  missing = safe_gallons(NA, 2)
)
#>   normal     zero negative  missing 
#>        3       NA       NA       NA
```

That top `if` check is an **early return** guard: `||` means "or" (checking the left condition first), so invalid inputs (`0`, `-50`, or `NA`) exit immediately with `NA` and skip the formula below. For `420` sq ft and `2` coats, R skips the guard and returns `normal = 3` (`3` gallons).

=== step === quiz
## Check: Order an early guard

Put these four lines in order so bad wall areas exit before the paint formula runs.

::reorder {"gate":true, "prompt":"Drag the lines into execution order from top to bottom.", "ok":"Exact! Checking for missing or non-positive area first stops bad values before the division runs.", "no":"Start with the function header, check for bad input next, then compute gallons, and return it last."}
- safe_gallons <- function(wall_sqft, coats) {
-   if (is.na(wall_sqft) || wall_sqft <= 0) { return(NA) }
-   gallons <- ceiling((wall_sqft * coats) / 350)
-   gallons }
::hint The function header ending with { always comes first.
::hint An early return guard only skips the math if it sits above the math.

=== step === concept
## Why is.na() must come first with ||

In that guard, `is.na(wall_sqft)` has to sit on the left of `||` (logical "or"). Compare both expressions on `NA`:

```r
# Compare NA <= 0 alone against checking is.na() first with ||
NA <= 0
#> [1] NA
is.na(NA) || NA <= 0
#> [1] TRUE
```

Alone, `NA <= 0` prints `NA` (not `FALSE`), which would crash `if ()` with an error. Because `||` checks the left side first and stops as soon as it sees `TRUE`, checking `is.na(NA)` first returns `TRUE` immediately and skips `NA <= 0`.

=== step === concept
## Do inside variables touch your workspace?

You now control what a function sends back. Next: what happens to temporary variables created *inside* a call?

Suppose your workspace already holds `total_sqft <- 900` for an apartment's floor area, and `paint_gallons()` also creates `total_sqft` and `tins_needed` inside `{ }`. Here `exists("tins_needed")` returns `TRUE` only if that name lives in your workspace (or a loaded package).

```r
# Prove variables created inside a function stay inside that call
total_sqft <- 900
paint_gallons <- function(wall_sqft, coats) {
  total_sqft <- wall_sqft * coats
  tins_needed <- ceiling(total_sqft / 350)
  tins_needed
}
paint_gallons(190, 2)
#> [1] 2
total_sqft
#> [1] 900
exists("tins_needed")
#> [1] FALSE
```

Only the returned value (`2`) comes back out. Your outer `total_sqft` stays `900`, and `exists("tins_needed")` prints `FALSE`.

=== step === concept
## Why variables inside stay local

Every time you call a function, R builds a fresh temporary space for that call and clears it as soon as the call finishes. Variables created inside stay **local** to that call and do not overwrite or leak into your workspace.

<img src="www/lesson-diagrams/Writing-Functions-in-R/local-isolation.svg" alt="Your workspace keeps total_sqft equal to 900 while paint_gallons(190, 2) uses its own local total_sqft = 380 and tins_needed = 2 and sends back only 2" class="lesson-diagram">

=== step === quiz
## Predict: Does the outer value change?

Read the code below. What does the final line `coats` print?

::predict {"correct":2, "gate":true, "code":"coats <- 5\ndouble_area <- function(area) {\n  coats <- 2\n  area * coats\n}\ndouble_area(100)\ncoats", "ok":"Spot on! Assigning coats <- 2 inside double_area() only changes the local copy for that call, so the outer coats stays 5.", "no":"Remember that variables assigned inside a function live in a temporary box for that call and do not overwrite the outer copy."}
- 2
- 5
- 200
::hint double_area(100) returns 200, but the final line prints coats, not the function output.
::hint Does assigning coats <- 2 inside the braces change coats outside?

=== step === concept
## Returning multiple values with a named vector

So far each function returned one number. Suppose the counter clerk wants both `gallons` and dollar `cost` (at `$42` per gallon) from a single call.

You saw `label = value` inside `c()` earlier to label room counts. Pass `c(gallons = gallons, cost = cost)` on the final line (left = output label, right = local variable):

```r
# Return both gallons and dollar cost in one named vector
paint_quote <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  cost <- gallons * 42
  c(gallons = gallons, cost = cost)
}
q <- paint_quote(420, 2)
q
#> gallons    cost 
#>       3     126
q["cost"]
#> cost 
#>  126
```

That output is a **named vector**: for a `420` sq ft room with `2` coats, it returns `gallons = 3` and `cost = 126` (`$126`). A named vector is compact and easy to index with `q["cost"]`, though every item inside `c()` must share one type (here, all numbers).

=== step === concept
## Mixing types with list()

Watch what happens if you add a text label like `tier = "standard"` to `c()`. R silently puts quotes around `"3"` and `"126"`, turning those numbers into text so arithmetic breaks.

Return a named `list()` instead whenever your outputs mix types such as numbers, text, and logical values. Then pull each piece out cleanly with `$`.

```r
# Show c() turning numbers into text versus mixed types preserved in list()
c(gallons = 3, cost = 126, tier = "standard")
#>    gallons       cost       tier 
#>        "3"      "126" "standard"
paint_ticket <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  cost <- gallons * 42
  tier <- ifelse(gallons >= 4, "bulk", "standard")
  list(gallons = gallons, cost = cost, tier = tier)
}
t1 <- paint_ticket(580, 2)
t1
#> $gallons
#> [1] 4
#> 
#> $cost
#> [1] 168
#> 
#> $tier
#> [1] "bulk"
#> 
t1$cost + 10
#> [1] 178
```

For the `580` sq ft living room, `paint_ticket()` returns `4` gallons, `$168`, and the `"bulk"` tier. Because `list()` keeps `cost` numeric while `tier` stays text, adding a `$10` delivery fee with `t1$cost + 10` works cleanly and gives `178`.

=== step === quiz
## Check: Match the return tool

Match each goal inside a function to the return tool that fits it best.

::match {"gate":true, "prompt":"Pair each situation with the matching R expression.", "pairs":[["One calculated number","gallons or return(gallons)"],["Two numbers with labels","c(gallons = g, cost = total)"],["Numbers, text, and TRUE/FALSE together","list(gallons = g, tier = tier, primer = TRUE)"],["Stop early on missing input","if (is.na(x)) return(NA)"]], "ok":"All four matched! Picking the simplest return shape keeps every caller clean.", "no":"Think about whether you have one value, multiple values of the same type, mixed types, or an early exit."}
::hint Use c() only when every returned value has the same type.
::hint Use list() whenever numbers sit next to strings or logical values.

=== step === tryit
## Try it: Return a named list

Rooms at or above `400` sq ft need primer (`needs_primer` is `TRUE` or `FALSE`). Complete `room_ticket()` so it returns a **named list** containing `gallons` and `needs_primer`, then call `room_ticket(420, 2)`.

```r
# Return a named list with gallons and needs_primer
room_ticket <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  needs_primer <- wall_sqft >= 400
  ____
}

room_ticket(420, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*room_ticket[ \\t]*(?:<-|=)(?!=)(?:[^#\\n]*;[ \\t]*room_ticket[ \\t]*(?:<-|=)(?!=)|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*room_ticket[ \\t]*(?:<-|=)(?!=)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*room_ticket[ \\t]*(?:<-|=)(?![=])[ \\t]*function[ \\t]*[(][ \\t]*wall_sqft[ \\t]*,[ \\t]*coats[ \\t]*[)](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*\\{(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:gallons[ \\t]*(?:<-|=)(?![=])[ \\t]*ceiling[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*[)]|wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*/[ \\t]*350(?![0-9.])[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)needs_primer[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(][ \\t]*)?(?:wall_sqft[ \\t]*>=[ \\t]*400|400[ \\t]*<=[ \\t]*wall_sqft)(?![0-9.])(?:[ \\t]*[)])?|needs_primer[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:[(][ \\t]*)?(?:wall_sqft[ \\t]*>=[ \\t]*400|400[ \\t]*<=[ \\t]*wall_sqft)(?![0-9.])(?:[ \\t]*[)])?(?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)gallons[ \\t]*(?:<-|=)(?![=])[ \\t]*ceiling[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*[)]|wall_sqft[ \\t]*\\*[ \\t]*coats|coats[ \\t]*\\*[ \\t]*wall_sqft)[ \\t]*/[ \\t]*350(?![0-9.])[ \\t]*[)])(?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:return[ \\t]*[(][ \\t]*list[ \\t]*[(](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])|(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.]))(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*[)][ \\t]*[)]|list[ \\t]*[(](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])|(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.]))(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*[)]|((?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*))[ \\t]*(?:<-|=)(?![=])[ \\t]*list[ \\t]*[(](?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])|(?:\"needs_primer\"|'needs_primer'|needs_primer)[ \\t]*=[ \\t]*needs_primer(?![\\w.])(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*,(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*(?:\"gallons\"|'gallons'|gallons)[ \\t]*=[ \\t]*gallons(?![\\w.]))(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*[)](?:[ \\t]*;[ \\t]*|[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)(?:return[ \\t]*[(][ \\t]*\\1[ \\t]*[)]|\\1(?![\\w.])))(?:[ \\t]*;[ \\t]*|[ \\t]*(?:(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*)?)\\}(?=[ \\t]*;(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*room_ticket[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)][ \\t]*[)]|(?:(?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*)?room_ticket[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*room_ticket[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)][ \\t]*[)]|(?:(?:[A-Za-z][\\w.]*|\\.[A-Za-z._][\\w.]*)[ \\t]*(?:<-|=)(?![=])[ \\t]*)?room_ticket[ \\t]*[(][ \\t]*420[ \\t]*,[ \\t]*2[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Great job! Using list() keeps gallons numeric (3) and needs_primer logical (TRUE).", "no":"Use list() with both named entries: gallons = gallons and needs_primer = needs_primer."}
::hint Avoid c() here, because it would convert TRUE to the number 1.
::hint Write list(gallons = gallons, needs_primer = needs_primer) as the last line inside the braces.
::solution
```r
# Return a named list with gallons and needs_primer
room_ticket <- function(wall_sqft, coats) {
  gallons <- ceiling((wall_sqft * coats) / 350)
  needs_primer <- wall_sqft >= 400
  list(gallons = gallons, needs_primer = needs_primer)
}

room_ticket(420, 2)
```

=== step === concept
## Choose the right return shape

Keep this quick comparison handy when deciding what a function should hand back (if saved in `res`).

| Situation | What to return | How to read it |
|---|---|---|
| One calculated value | `gallons` or `return(gallons)` | Use the result directly |
| Multiple values of the same type | `c(gallons = gallons, cost = cost)` | Index with `res["cost"]` |
| Mixed types (numbers, text, logical) | `list(gallons = gallons, tier = tier)` | Access with `res$tier` |
| Invalid or missing input | `if (is.na(x)) return(NA)` | Exits early before math |

=== step === quiz
## Check: True statements about functions

Select every statement that is TRUE about base-R functions.

::multi-select {"correct":[1,3], "gate":true, "ok":"Both correct! Local variables disappear after each call, and list() preserves mixed types without coercion.", "no":"Check how implicit returns work and remember that an early return() exits the function immediately."}
- A variable created inside a function disappears when the call ends and does not overwrite a same-named variable outside.
- Without an explicit return() call, an R function never sends any value back.
- Returning a list() lets you bundle numbers, text, and logical values together without turning numbers into text.
- An early return(NA) prints NA and then keeps running the rest of the function body.
::hint R automatically returns the last expression evaluated, even without return().
::hint return() exits the function immediately on the line where R runs it.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [An Introduction to R: Writing your own functions](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#Writing-your-own-functions)
- [R Language Definition: Functions](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#Functions)
- [R Documentation: function (base)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/function.html)
- [R Documentation: list (base)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/list.html)

=== step === complete
## You built your first R functions

You replaced copy-pasted paint estimates with named base-R functions using clear parameters, implicit returns, explicit returns, early `return()` guards, and local variables that stay safely inside each call. You also learned when to return a single value, a named vector, or a `list()` so callers get clean outputs across new rooms.

Next up, you will control optional inputs with default values and chain steps together cleanly with the pipe.
