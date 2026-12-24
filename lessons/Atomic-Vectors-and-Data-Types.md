---
title: "R Foundations Lesson 2: Atomic Vectors and Data Types"
description: "Build uniform atomic vectors with c(), inspect length and storage type across logical, integer, double, and character, and predict R's implicit coercion."
catalog_blurb: "Store uniform values and catch silent type coercion bugs"
post_type: "LESSON"
curriculum_id: "1.1.2"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-basics"
course_title: "R Foundations: The Basics"
course_lesson: "2"
course_total: "5"
course_landing: "R-Foundations-Basics-Course.html"
course_prev: "R-Syntax-and-First-Objects.html"
course_next: "Operators-Recycling-and-Coercion.html"
target_minutes: "11"
---

=== step === cover
## Atomic Vectors and Data Types
<img src="www/lesson-scenes/Atomic-Vectors-and-Data-Types.svg" alt="Vinyl record peeking out of a kraft crate with a blank price tag and pencil" class="lesson-scene-img">

You run the buying counter at a small neighborhood vinyl-record shop. When a regular drops off a crate of used LPs, you type the asking prices into R so you can calculate a fair cash offer while they wait at the counter.

Three records already have sticker prices: $18.50, $24.00, and $12.75. The fourth is a rare 1979 demo waiting on the shop owner's appraisal, so you type `"TBD"` in its slot as a quick reminder. You expect R to keep the first three entries as numbers and leave just that one label as text. Instead, R wraps quotation marks around every single price and refuses to add them up.

Why did one short word turn an entire list of prices into text, and how can you check what R actually stored inside a multi-value object before trusting your math?

=== step === concept
## Packing Values Into One Vector

Typing a separate object name for every record in a crate gets messy fast. Instead, R lets you pack several values into one object with `c()`, which stands for **combine**.

Suppose for a moment the fourth record is priced at $30.00:

```r
# Pack four LP asking prices into one vector
prices <- c(18.50, 24.00, 12.75, 30.00)
prices
#> [1] 18.50 24.00 12.75 30.00
```

An object built this way is called an **atomic vector**: a flat line of numbered slots that all share one single data type. Each item inside it is an **element**.

<img src="www/lesson-diagrams/Atomic-Vectors-and-Data-Types/atomic-vector-slots.svg" alt="Comparison of a single value stored as a length-1 vector and four prices stored inside one uniform four-slot atomic vector named prices" class="lesson-diagram">

Notice the `[1]` in R's output: even a single number like `18.50` is already an atomic vector with one slot. That is why R prints `[1]` beside both single values and longer vectors.

=== step === concept
## Counting Slots With length()

When a crate holds four records, you can count the prices at a glance. When someone brings in forty, counting by eye makes it easy to miss an entry or type one twice.

`length()` tells you exactly how many elements sit inside a vector, including a single-value object.

```r
# Count how many elements sit inside prices and inside one lone value
prices <- c(18.50, 24.00, 12.75, 30.00)
length(prices)
#> [1] 4
length(18.50)
#> [1] 1
```

Keep one detail in mind: `length()` counts slots in the vector, never the digits or letters inside each slot. Four prices give `4`, and a single price gives `1`.

=== step === quiz
## Check: Building and Counting

Predict what R prints when you run this code for the track counts of a crate of albums.

::predict {"correct":2, "gate":true, "code":"tracks <- c(9, 11, 8, 10, 12)\nlength(tracks)", "ok":"Right. Five comma-separated numbers fill five slots, so length(tracks) returns 5.", "no":"Count the separate entries inside c(), not the digits inside them or the object itself."}
- 1
- 5
- 10
::hint Each comma inside `c()` separates one element from the next.

=== step === concept
## Checking Storage Type With typeof()

Every atomic vector carries one storage type stamped onto the whole container. Rather than guessing from memory, you read that stamp directly with `typeof()`.

```r
# Inspect the storage type of numeric prices and a single quoted genre
prices <- c(18.50, 24.00, 12.75, 30.00)
typeof(prices)
#> [1] "double"
typeof("jazz")
#> [1] "character"
```

`"double"` is R's internal name for regular decimal-capable numbers. `"character"` is R's name for text wrapped in quotation marks. R builds vectors around four core atomic types; next, let's look closely at yes-or-no flags and text before meeting the fourth type, whole-number integers.

=== step === concept
## Logical and Character Vectors

Not every fact about a used record is a number. You also track yes-or-no flags (is the jacket still factory-sealed?) and text labels (what genre goes on the bin divider?).

- **logical** holds `TRUE` or `FALSE`, typed in ALL CAPS with no quotation marks.
- **character** holds text strings wrapped in matching double quotes (`"jazz"`) or single quotes (`'folk'`).

```r
# Build a logical vector and a character vector, then inspect both
sealed <- c(TRUE, FALSE, FALSE, TRUE)
genres <- c("jazz", "folk", "punk", "soul")
typeof(sealed)
#> [1] "logical"
typeof(genres)
#> [1] "character"
length(genres)
#> [1] 4
```

Watch the quotes closely: `"TRUE"` is quoted text (`character`), not a yes-or-no flag (`logical`). And `length(genres)` returns `4` because there are four genre slots, not sixteen letters.

=== step === quiz
## Check: Spot the Quoted Trap

What does `typeof(c("TRUE", "FALSE"))` print in R?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Wrapping TRUE and FALSE in quotation marks makes them character text, not logical flags.", "no":"Look at the quotation marks around each word. Quotes always tell R to store text."}
- `"logical"`
- `"character"`
- `"double"`
::hint Compare `TRUE` without quotes to `"TRUE"` with quotes.

=== step === concept
## Whole Numbers vs. Decimals: integer and double

Record prices like `18.50` need cents, while copy counts like `3` are exact whole numbers. You cannot stock 2.4 copies of an album.

Yet plain whole numbers print a surprise in `typeof()` unless you attach a capital `L` directly after each number:

```r
# Compare plain whole numbers with whole numbers ending in L
plain_count <- c(3, 1, 4, 2)
exact_count <- c(3L, 1L, 4L, 2L)
typeof(plain_count)
#> [1] "double"
typeof(exact_count)
#> [1] "integer"
exact_count
#> [1] 3 1 4 2
```

`plain_count` came back `"double"`, while `exact_count` came back `"integer"` (and dropped each `L` when printed). Adding a capital `L` directly after a whole number with no decimal point (like `5L`) creates an exact **integer**, so use `typeof()` rather than reading the printed digits to tell `3L` apart from `3`.

Why is plain `5` a **double** instead of an **integer**? R was designed for statistics and measurement, where decimals show up constantly. Making `double` the default means you never have to think about `L` suffixes when mixing whole values and decimals.

=== step === concept
## The Four Core Atomic Types at a Glance

Now that you have seen each type on its own, here is how R's four core atomic types line up across a record crate:

| `typeof()` value | What it stores | Crate example | Written in R |
| --- | --- | --- | --- |
| `"logical"` | Yes/no flags | Is the LP sealed? | `TRUE`, `FALSE` |
| `"integer"` | Exact whole counts | Copies on hand | `3L`, `1L`, `4L` |
| `"double"` | Decimal-capable numbers (default) | Asking price, or plain `5` | `18.50`, `24`, `5` |
| `"character"` | Text strings | Genre or intake note | `"jazz"`, `"TBD"` |

R also uses the everyday umbrella word "numeric" to talk about numbers generally (`integer` and `double` together), while `typeof()` always tells you specifically `"integer"` or `"double"`.

=== step === quiz
## Check: Match Each Vector to Its Type

Pair each R vector with what `typeof()` returns.

::match {"gate":true, "prompt":"Match each vector on the left to its exact typeof() result on the right.", "pairs":[["c(18, 24)","double"],["c(3L, 1L)","integer"],["c(TRUE, FALSE)","logical"],["c(\"18\", \"24\")","character"]], "ok":"Clean match across all four types, including plain whole numbers as double and quoted digits as character.", "no":"Check two cues: quotation marks always mean character, and plain numbers without L default to double."}
::hint Ask two quick questions for each vector: is it quoted, and does it carry a capital `L`?

=== step === tryit
## Practice: Build and Inspect an Integer Vector

Create an object named `copies` holding the exact **integer** counts `2L`, `5L`, and `1L` in that order. Replace the two blanks so R builds `copies` as an integer vector and prints its storage type alongside `length(copies)`.

```r
# Store the exact integer counts 2, 5, and 1, then inspect the storage type
copies <- ____
____(copies)
length(copies)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*copies[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*copies[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?(?:typeof|length)[ \\t]*[(][ \\t]*copies[ \\t]*[)][\\s\\S]*(?:^|\\n|;)[ \\t]*copies[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*copies[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*2L[ \\t]*,[ \\t]*5L[ \\t]*,[ \\t]*1L[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*2L[ \\t]*,[ \\t]*5L[ \\t]*,[ \\t]*1L[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?typeof[ \\t]*[(][ \\t]*copies[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?typeof[ \\t]*[(][ \\t]*copies[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*copies[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?length[ \\t]*[(][ \\t]*copies[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. copies is an integer vector of length 3, and typeof(copies) confirms \"integer\".", "no":"Make sure every number inside c() ends with capital L (2L, 5L, 1L) and that you call typeof(copies)."}
::hint Use `c(2L, 5L, 1L)` for the first blank so R stores integers instead of doubles.
::hint Put `typeof` in the second blank to read the vector's storage type.
::solution
```r
# Store the exact integer counts 2, 5, and 1, then inspect the storage type
copies <- c(2L, 5L, 1L)
typeof(copies)
length(copies)
```

=== step === concept
## One Rule Forces Mixed Values to Match

You now know all four types on their own. What happens when you combine **two different types** inside the same `c()` call?

```r
# Combine logical flags with an integer
mixed_int <- c(TRUE, FALSE, 2L)
mixed_int
#> [1] 1 0 2
typeof(mixed_int)
#> [1] "integer"
```

Because an atomic vector can hold only one type, R never raises an error when you mix types inside `c()`. Instead, it performs **implicit coercion**: it quietly converts the simpler type into the more flexible one (`TRUE` becomes `1`, `FALSE` becomes `0`) so the whole vector matches.

Try stepping one notch further by mixing an integer with a decimal:

```r
# Combine an integer with a double
mixed_dbl <- c(2L, 3.5)
mixed_dbl
#> [1] 2.0 3.5
typeof(mixed_dbl)
#> [1] "double"
```

Notice the direction: R turns `2L` into `2.0` instead of chopping `.5` off `3.5`. Keeping the decimal preserves all the information in both values.

=== step === concept
## The Coercion Ladder

Every mix inside `c()` follows one fixed, four-step hierarchy. Whenever two or more types share a vector, R promotes **every** element up to whichever type sits highest on this ladder:

<img src="www/lesson-diagrams/Atomic-Vectors-and-Data-Types/coercion-ladder.svg" alt="Ascending four-step coercion ladder from logical to integer to double to character showing how TRUE transforms into 1, 1.0, and quoted TRUE" class="lesson-diagram">

Why does R only climb upward? Each step to the right can hold every value from the steps below it without losing detail: `TRUE` and `FALSE` fit as `1` and `0`, whole integers fit as `.0` doubles, and any number or flag can be written as quoted text. Going backward would throw away decimals or fail on words like `"TBD"`.

=== step === quiz
## Check: Order the Coercion Ladder

Arrange R's four core types from least flexible (first converted when mixed) to most flexible (always wins when mixed).

::reorder {"gate":true, "prompt":"Order the types from the bottom of the coercion ladder to the top.", "ok":"You nailed the hierarchy: logical, then integer, then double, then character.", "no":"Think about which type can safely store values from the others without losing information."}
- logical (TRUE, FALSE)
- integer (whole numbers with L)
- double (decimal-capable numbers)
- character (quoted text)
::hint Start with the type that has only two possible values, and end with the type that can hold anything as text.

=== step === widget
## Explore: Watch Coercion Live

Start with two logical flags below, then click the buttons to add an integer, a double, and text one by one. Watch how both the printed elements and `typeof(x)` jump up the ladder.

::widget vector-coercion {"start":[{"lit":"TRUE","type":"logical"},{"lit":"FALSE","type":"logical"}]}

One small display note: the preview tiles omit trailing zeros (showing `1`, `0`, and `7` beside `3.5`), whereas R prints every number with a decimal (`1.0`, `0.0`, and `7.0`) once `3.5` joins the vector. Press **Run** in the **Run it in R** box to see R's exact console formatting.

=== step === quiz
## Check: Which Mixes Become double?

Select every expression below that produces a vector whose `typeof()` result is `"double"`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. Both c(1L, 4.5) and c(TRUE, 5) top out at double, because plain 5 is a double while 2L is an integer and \"7\" is character.", "no":"Check the highest type inside each c() call. Remember plain 5 is double, 2L is integer, and quotes always mean character."}
- c(1L, 4.5)
- c(TRUE, 2L)
- c(TRUE, 5)
- c(4.5, "7")
::hint Test each expression against the ladder: logical, integer, double, character.

=== step === concept
## Solving the Crate-Pricing Bug

Now return to the vinyl shop counter where `"TBD"` crept into your price vector. Run this code to see what R stored without printing a single warning:

```r
# Add a stray text note to the crate prices and inspect what R stores
prices <- c(18.50, 24.00, 12.75, "TBD")
prices
#> [1] "18.5"  "24"    "12.75" "TBD"
typeof(prices)
#> [1] "character"
```

Because `"TBD"` sits at the top of the coercion ladder (`character`), R converted every dollar amount into quoted text (even dropping trailing zeros like the final `0` on `18.50` and `.00` on `24.00`). It stayed completely silent while building `prices`, and only crashed when you called `sum()` to add the prices together:

```r-static
# Try adding the coerced prices (produces an error)
sum(prices)
#> Error in sum(prices) : invalid 'type' (character) of argument
```

The bug is easy to miss if you never check types after typing data. Calling `typeof(prices)` catches `"character"` right away before you hand an offer to a customer. Keep unpriced notes out of numeric vectors until you have a real price (later, you will also learn dedicated ways to mark missing values and convert types explicitly).

=== step === concept
## Spotting Types From Printed Output

After seeing quotes and dropped zeros in that bug, printed output gives you three reliable clues and one classic blind spot. Compare these four vectors side by side:

| Printed output | Reliable clue? | Confirm with `typeof()` |
| --- | --- | --- |
| `"18.5"  "24"    "12.75" "TBD"` | Yes: quotes always mean text | `"character"` |
| ` TRUE FALSE  TRUE` | Yes: unquoted `TRUE` / `FALSE` mean flags | `"logical"` |
| `1.0 2.0 3.5` | Yes: visible decimals always mean double | `"double"` |
| `3 1 4 2` | No: `3` and `3L` print identically | `"integer"` or `"double"` |

Whenever numbers print cleanly without quotes or decimals, never assume they are integers. One quick `typeof()` call tells you the exact storage type every time.

=== step === quiz
## Check: Explain the Surprise

Fill in the three blanks to explain why one text note broke the entire price vector.

::fill-blank {"gate":true, "prompt":"Because an atomic vector holds only ___ type, mixing text into a numeric vector triggers implicit ___ and converts every value into ___.", "blanks":["one","coercion","character"], "bank":["one","coercion","character","two","double","integer"], "ok":"Exactly right. One uniform type rule plus implicit coercion pulls every element up to character.", "no":"Think about the rule behind atomic vectors, the name for silent type conversion, and the top rung of the ladder."}
::hint Remember which rung of the coercion ladder always wins when text appears inside `c()`.

=== step === tryit
## Practice: Fix a Poisoned Price Vector

A second crate arrives, and someone typed `"ask"` for the fourth record. Remove `"ask"` from `crate_prices` so the vector holds only the three real prices (`14.50`, `22.00`, and `9.50` in that order), then replace `____` to inspect its storage type alongside `length(crate_prices)`.

```r
# Remove "ask" so crate_prices stays double, then check its storage type
crate_prices <- c(14.50, 22.00, 9.50, "ask")
____(crate_prices)
length(crate_prices)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*crate_prices[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*crate_prices[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?(?:typeof|length)[ \\t]*[(][ \\t]*crate_prices[ \\t]*[)][\\s\\S]*(?:^|\\n|;)[ \\t]*crate_prices[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*crate_prices[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*14\\.50?[ \\t]*,[ \\t]*22(?:\\.0{1,2})?[ \\t]*,[ \\t]*9\\.50?[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*14\\.50?[ \\t]*,[ \\t]*22(?:\\.0{1,2})?[ \\t]*,[ \\t]*9\\.50?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?typeof[ \\t]*[(][ \\t]*crate_prices[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?typeof[ \\t]*[(][ \\t]*crate_prices[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*crate_prices[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:base::)?length[ \\t]*[(][ \\t]*crate_prices[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Fixed. Removing \"ask\" keeps crate_prices as a double vector of length 3.", "no":"Delete , \"ask\" from inside c(...) so only 14.50, 22.00, and 9.50 remain, and put typeof in the blank."}
::hint Keep the three real prices (`14.50`, `22.00`, `9.50`) in the same order without `"ask"`.
::hint Use `typeof(crate_prices)` to confirm the vector is now `"double"`.
::solution
```r
# Remove "ask" so crate_prices stays double, then check its storage type
crate_prices <- c(14.50, 22.00, 9.50)
typeof(crate_prices)
length(crate_prices)
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Advanced R (2nd ed.), Chapter 3: Vectors](https://adv-r.hadley.nz/vectors.html) - Hadley Wickham's reference on atomic vector types and coercion.
- [An Introduction to R](https://stat.ethz.ch/R-manual/R-devel/doc/manual/R-intro.html) - R Core Team manual covering vectors and basic modes.
- [R Documentation: c()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/c.html) - Official specification of combining values and the coercion hierarchy.
- [R Documentation: typeof()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/typeof.html) - Official documentation of R's internal storage types.

=== step === complete
## Crate Checked

You can now pack uniform values into an atomic vector with `c()`, check its size with `length()`, and inspect its storage type with `typeof()` across `logical`, `integer`, `double`, and `character`. You can also trace R's implicit coercion ladder before a single stray text note turns an entire price vector into quoted strings.

In the next lesson, you will put vectors to work with vectorized arithmetic, comparisons, and recycling rules.
