---
title: "R Foundations Lesson 5: Type Conversion in Practice"
catalog_blurb: "Clean messy columns and convert R types safely without silent traps."
description: "Convert R columns deliberately with as.numeric(), as.integer(), as.character(), as.logical(), and factor(). Diagnose NAs introduced by coercion, strip symbols with fixed = TRUE, and avoid the as.numeric(factor) trap."
keywords: "type conversion in R, as.numeric, as.integer, as.character, as.logical, NAs introduced by coercion, factor to numeric, gsub fixed TRUE, R data cleaning, R for beginners"
post_type: "LESSON"
curriculum_id: "1.2.5"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-structures"
course_title: "R Foundations: Data Structures"
course_lesson: "5"
course_total: "5"
course_landing: "R-Foundations-Structures-Course.html"
course_prev: "Matrices-and-Arrays.html"
course_next: ""
target_minutes: "12"
---

=== step === cover
## Type Conversion in Practice
<img src="www/lesson-scenes/Type-Conversion-in-Practice.svg" alt="Tilted bookshop receipt sheet with one amber highlighted row and a kraft price tag above a neat stack of three hardcover books" class="lesson-scene-img">

You help close the register at Linden Books, a small neighborhood bookshop. Before Monday's reorder, the manager wants the total of the listed book prices, the count of copies sold, and the average gift-card value.

You export the weekend checkout sheet from a spreadsheet and load it into R as a tiny four-row data frame. On screen everything looks harmless: dollar prices like `$12.50`, counts stored as text like `"4"`, availability flags like `1` and `0`, and gift-card amounts like `10`, `25`, and `15`.

You expect `sum()` and `mean()` to finish cleanly. Instead, R refuses to add the text prices, and trying to turn `$`-prefixed prices into numbers produces missing values (`NA`) with an `NAs introduced by coercion` warning. Worse, R averages gift cards worth `10`, `25`, `15`, and `10` dollars to `1.75` instead of `15`. How do you convert messy columns to the right types on purpose, without losing real values or trusting silent wrong answers?

=== step === concept
## Why One Bad Entry Turns Everything Into Text

An atomic vector can hold only one type. Watch what happens when a single spreadsheet price carries a dollar sign inside `c()`:

```r
# Compare an all-numeric vector with one that holds a single text string
prices <- c(12.5, 9, 14.25)
prices_raw <- c(12.5, 9, "$14.25")
typeof(prices)
#> [1] "double"
typeof(prices_raw)
#> [1] "character"
prices_raw
#> [1] "12.5"   "9"      "$14.25"
```

Adding just one text value (`"$14.25"`) forces R to put quotes around `12.5` and `9` as well, turning the whole vector into `"character"` text that `sum()` cannot add.

When you mix values of different types inside `c()`, R quietly turns every value into the most flexible type in the group: logical, then integer, then double, then character. That automatic switch is called **implicit coercion**.

=== step === widget
## Try Mixing Types Yourself

Use the buttons below to add elements to the two book prices from Linden Books. Click `+ "hi" (text)` to watch the entire vector turn into quoted text, then click `Reset` and add `+ TRUE` to see how a logical value turns into `1` when paired with doubles.

::widget vector-coercion {"start":[{"lit":"12.5","type":"double"},{"lit":"9","type":"double"}]}

Notice that implicit coercion runs silently, with no warning message. When a spreadsheet export slips one stray string into a column, every clean number beside it changes type too.

=== step === quiz
## Check: Predict the Resulting Type

Look closely at the third value in the vector below: it sits inside quotation marks.

::predict {"correct":2, "gate":true, "code":"typeof(c(4, 1, \"N/A\"))", "ok":"Because \"N/A\" is quoted text, R promotes 4 and 1 to text too and stores the whole vector as \"character\".", "no":"Look at the quotation marks around \"N/A\". It is a text string, not R's missing-value keyword NA, so it pushes the whole vector up the coercion ladder."}
- "double"
- "character"
- "integer"
::hint R's true missing-value marker is unquoted `NA`. Quoted `"N/A"` is ordinary text.

=== step === concept
## Explicit Conversion: Changing Types on Purpose

To fix accidental coercion, convert types on purpose instead. When text holds plain digits with no stray symbols, you can convert it cleanly, and you can also turn numeric IDs into text so R treats them as labels instead of numbers to average:

```r
# Convert clean digit strings to numbers and numeric shelf codes to text
copies <- as.numeric(c("4", "2", "1"))
copies
#> [1] 4 2 1
typeof(copies)
#> [1] "double"
as.character(c(104, 208, 315))
#> [1] "104" "208" "315"
```

The quotes disappear around `4`, `2`, and `1`, confirming `copies` is now a `"double"` vector ready for arithmetic. Conversely, `as.character()` wraps the shelf codes in quotes so they behave as labels.

Unlike implicit coercion, which happens by accident when R mixes types, changing a value's type on purpose with a base R converter function like `as.numeric()` or `as.character()` is called **explicit type conversion**.

=== step === concept
## Decimal Chops and Logical Rules

Two converters behave slightly differently than most beginners expect: `as.integer()` and `as.logical()`. Run both on small test vectors so you can see the exact rules:

```r
# Check how as.integer() handles decimals and how as.logical() parses values
as.integer(c(12.9, 9.5, -2.7))
#> [1] 12  9 -2
as.logical(c(1, 0, 3, -1))
#> [1]  TRUE FALSE  TRUE  TRUE
as.logical(c("TRUE", "FALSE", "T", "F", "yes"))
#> [1]  TRUE FALSE  TRUE FALSE    NA
```

Look at `12.9` and `-2.7`: `as.integer()` **truncates toward zero**, meaning it simply chops off the decimal part instead of rounding (and it also converts clean whole-number strings like `"4"` into integer `4`). If you want the nearest whole number instead, call `round()` first.

On numbers, `as.logical()` turns `0` into `FALSE` and every non-zero number into `TRUE`. On text, it recognizes standard spellings like `"TRUE"`, `"FALSE"`, `"T"`, and `"F"`, and silently turns unrecognized words like `"yes"` into `NA`.

=== step === quiz
## Check: Match Each Call to Its Output

Match each explicit conversion call with the exact output R prints.

::match {"gate":true, "prompt":"Pair each expression on the left with its printed result on the right.", "pairs":[["as.integer(c(12.9, -2.7))","12  -2"],["as.numeric(c(\"4\", \"2\"))","4  2"],["as.character(c(10, 25))","\"10\"  \"25\""],["as.logical(c(1, 0))","TRUE  FALSE"]], "ok":"Every match is spot on: integers drop decimals toward zero, character conversion adds quotes, and logical turns 0 into FALSE and non-zero numbers into TRUE.", "no":"Remember two details: as.integer() chops off decimals without rounding, and as.character() wraps values in quotation marks."}
::hint For `as.logical()`, `0` becomes `FALSE` and any non-zero number becomes `TRUE`.

=== step === concept
## Reading "NAs Introduced by Coercion"

Now test `as.numeric()` directly on Linden Books' messy price column to see what happens when stray symbols stay inside text strings:

```r
# Try converting raw dollar strings directly with as.numeric()
prices_raw <- c("$12.50", "$9.00", "$14.25", "N/A")
parsed <- as.numeric(prices_raw)
parsed
#> [1] NA NA NA NA
```

Every single entry turns into `NA`, and R prints a console warning: `Warning message: NAs introduced by coercion`. That warning is not a crash; it is R alerting you that one or more strings could not be read as plain numbers and became `NA`.

For everyday data, `as.numeric()` only accepts plain digits, optional outer spaces, a decimal point, and a leading minus sign (plus scientific notation like `"1e3"` for `1000`, `"Inf"` for infinity, and `"NaN"` for undefined math such as `0 / 0`). Any other non-numeric text, including `"$12.50"` and `"N/A"`, becomes `NA`.

=== step === concept
## Pinpointing Which Values Failed

When that warning appears on a mixed column where some values succeed and others fail, you can count the failures and pull out the exact raw entries that broke:

```r
# Count failed entries and pull out only the raw strings that became NA
sample_prices <- c("11.00", "$8.50", "14.25", "N/A")
parsed <- as.numeric(sample_prices)
is.na(parsed)
#> [1] FALSE  TRUE FALSE  TRUE
sum(is.na(parsed))
#> [1] 2
sample_prices[is.na(parsed)]
#> [1] "$8.50" "N/A"  
```

First, `is.na(parsed)` checks each slot and returns `FALSE` for valid numbers and `TRUE` wherever conversion produced `NA`. Next, `sum(is.na(parsed))` counts each `TRUE` as `1` and each `FALSE` as `0`, giving `2` failures.

Finally, placing that `TRUE`/`FALSE` vector inside square brackets (`sample_prices[is.na(parsed)]`) keeps only the `TRUE` positions and drops the clean entries. That isolates the two problem strings, `"$8.50"` and `"N/A"`.

=== step === quiz
## Check: Which Entries Turn Into NA?

Select every entry in `c("12.50", "$9.00", "14.25", "N/A", "-3.50")` that becomes `NA` when you pass the vector to `as.numeric()`.

::multi-select {"correct":[2,4], "gate":true, "ok":"Right: the dollar sign blocks \"$9.00\" and the letters block \"N/A\", while \"12.50\", \"14.25\", and \"-3.50\" convert cleanly to 12.5, 14.25, and -3.5.", "no":"Remember that as.numeric() accepts plain digits, a decimal point, and a leading minus sign. Check which values contain extra symbols or letters."}
- "12.50"
- "$9.00"
- "14.25"
- "N/A"
- "-3.50"
::hint A leading minus sign like `"-3.50"` is valid in a number, but currency symbols and text words are not.

=== step === concept
## Strip Dirty Symbols with gsub()

Because the `"$"` symbol blocked conversion, remove it first and convert second. Base R's `gsub(pattern, replacement, x, fixed = TRUE)` swaps every exact copy of `pattern` (the text to find) inside `x` with `replacement`.

Setting `fixed = TRUE` tells R to treat `"$"` as a plain literal character instead of a special pattern symbol. The diagram below previews the full four-step pipeline ending at `35.75`; start here with symbol removal:

<img src="www/lesson-diagrams/Type-Conversion-in-Practice/clean-convert-pipeline.svg" alt="Four-stage pipeline transforming Linden Books price column from raw dollar-signed text through literal symbol removal and as.numeric conversion to a summed total of 35.75" class="lesson-diagram">

```r
# Strip every literal dollar sign from the raw price strings
prices_raw <- c("$12.50", "$9.00", "$14.25", "N/A")
clean_txt <- gsub("$", "", prices_raw, fixed = TRUE)
clean_txt
#> [1] "12.50" "9.00"  "14.25" "N/A"
```

The output is still quoted text (`"character"`), yet every `"$"` is gone: `"12.50"`, `"9.00"`, and `"14.25"` are now plain digit strings ready to parse, while `"N/A"` stays as text.

=== step === concept
## Convert Clean Text and Sum Safely

Now that the dollar signs are gone, pass `clean_txt` to `as.numeric()` and sum the known prices:

```r
# Build the cleaned text, convert to double, and sum the known prices
clean_txt <- c("12.50", "9.00", "14.25", "N/A")
prices <- as.numeric(clean_txt)
prices
#> [1] 12.50  9.00 14.25    NA
sum(prices, na.rm = TRUE)
#> [1] 35.75
```

R still prints one `NAs introduced by coercion` warning in the console because `"N/A"` cannot become a number. Instead of four failures, only that one genuinely missing price becomes `NA`.

Adding `na.rm = TRUE` tells `sum()` to skip that single `NA`, giving `35.75` for the three known books. If a sheet also has thousands commas like `"1,250.00"`, strip them first with `gsub(",", "", clean_txt, fixed = TRUE)` before calling `as.numeric()`.

=== step === quiz
## Check: Order the Column-Cleaning Pipeline

Arrange the four steps in the order you should run them when a price column arrives as dirty text containing `"$"` signs and `"N/A"`.

::reorder {"gate":true, "prompt":"Put the four actions in order from first to last.", "ok":"That sequence inspects first, cleans the literal symbol second, converts and verifies missing values third, and summarizes last.", "no":"Start by confirming the column type, clean the text before calling as.numeric(), and compute the sum only after conversion."}
- Inspect the column with str() or typeof() to confirm it is text.
- Remove "$" symbols using gsub("$", "", col, fixed = TRUE).
- Convert the cleaned text with as.numeric() and check which entries became NA.
- Run sum(col, na.rm = TRUE) on the numeric column.
::hint You cannot strip `"$"` after converting to numbers, because `as.numeric()` turns `"$12.50"` into `NA` first.

=== step === tryit
## Try It: Clean and Sum a Rack of Prices

A small display rack at Linden Books exported four prices in `raw_prices`, with dollar signs and one `"N/A"`. Replace both `____` blanks so that:

1. `clean_txt` strips every literal `"$"` from `raw_prices` using `gsub()` (with `fixed = TRUE`).
2. `prices` converts `clean_txt` to numbers with `as.numeric()`.

Then run `sum(prices, na.rm = TRUE)` to get the total of the three known prices (`34.75`). You will see one expected warning message for `"N/A"` in the console.

```r
# Clean the dollar signs, convert to numbers, and sum the known prices
raw_prices <- c("$15.50", "$8.25", "$11.00", "N/A")
clean_txt <- ____
prices <- ____
sum(prices, na.rm = TRUE)
```

::check {"regex":"^(?=[\\s\\S]*clean_txt[ \\t]*(?:<-|=))(?=[\\s\\S]*prices[ \\t]*(?:<-|=))(?=[\\s\\S]*raw_prices)(?=[\\s\\S]*fixed)(?=[\\s\\S]*sum)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_txt[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*clean_txt[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prices[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*prices[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_txt[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?g?sub[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"\\$\"|'\\$')[ \\t]*,[ \\t]*(?:replacement[ \\t]*=[ \\t]*)?(?:\"\"|'')[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?raw_prices[ \\t]*,[ \\t]*fixed[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:[^#\\n]*;[ \\t]*)?|(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)prices[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?as\\.(?:numeric|double)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?clean_txt[ \\t]*[)][ \\t]*(?:;[ \\t]*(?:[^#\\n]*;[ \\t]*)?|(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?prices[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?prices)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?prices[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?prices)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))[\\s\\S]*$", "gate":true, "ok":"Cleanly done! Setting fixed = TRUE stripped every literal dollar sign, as.numeric() converted the three valid prices (leaving N/A as NA), and sum() returned 34.75.", "no":"Check both blanks: call gsub(\"$\", \"\", raw_prices, fixed = TRUE) for clean_txt, then pass clean_txt to as.numeric() for prices, and keep sum(prices, na.rm = TRUE)."}
::hint Inside `gsub()`, the first argument is `"$"`, the second is `""`, the third is `raw_prices`, and the fourth is `fixed = TRUE`.
::hint Without `fixed = TRUE`, R treats `"$"` as a special pattern symbol instead of a literal dollar sign, so the dollar signs stay stuck in the strings.
::solution
```r
# Clean the dollar signs, convert to numbers, and sum the known prices
raw_prices <- c("$15.50", "$8.25", "$11.00", "N/A")
clean_txt <- gsub("$", "", raw_prices, fixed = TRUE)
prices <- as.numeric(clean_txt)
sum(prices, na.rm = TRUE)
```

=== step === concept
## Factors and Alphabetical Levels

Now solve the second mystery from Linden Books: why the gift-card average printed `1.75` instead of `15`. In real spreadsheets, fixed card tiers or older data imports often store repeating values as category labels, so even numeric-looking amounts arrive as a **factor**.

On plain vectors like these, `factor()` and `as.factor()` do the same job, and `levels()` lists the unique labels R kept:

```r
# Create factors and inspect their alphabetically sorted levels
genre <- as.factor(c("Fiction", "History", "Fiction", "Essay"))
levels(genre)
#> [1] "Essay"   "Fiction" "History"
cards <- factor(c("10", "25", "15", "10"))
levels(cards)
#> [1] "10" "15" "25"
levels(factor(c("12", "6", "2")))
#> [1] "12" "2"  "6"
```

Those unique text labels are called **levels**. By default, R sorts them alphabetically character by character, which is why `"12"` comes before `"2"` and `"6"`.

=== step === concept
## Hidden Integer Codes Inside a Factor

Even though a factor displays text labels, R does not store those words directly in every slot. Inspect both `typeof()` and `class()` on `cards`:

```r
# Inspect the internal storage type and class of the gift-card factor
cards <- factor(c("10", "25", "15", "10"))
typeof(cards)
#> [1] "integer"
class(cards)
#> [1] "factor"
```

While `class(cards)` says `"factor"`, `typeof(cards)` reveals `"integer"` underneath. A factor stores a vector of integer **level codes** (`1`, `2`, `3`, and so on) pointing into the sorted `levels` lookup vector: `1` points to `"10"`, `2` to `"15"`, and `3` to `"25"`.

=== step === concept
## The Classic Factor-to-Number Trap

Because a factor stores integer codes underneath, calling `as.numeric()` directly on a factor skips the text labels completely and returns those hidden codes, with **no warning message**.

<img src="www/lesson-diagrams/Type-Conversion-in-Practice/factor-numeric-trap.svg" alt="Diagram comparing as.numeric on a factor returning internal integer codes 1, 3, 2, 1 with mean 1.75 against as.numeric(as.character()) returning the real values 10, 25, 15, 10 with mean 15" class="lesson-diagram">

```r
# Compare direct as.numeric() on a factor against converting via as.character()
cards <- factor(c("10", "25", "15", "10"))
as.numeric(cards)
#> [1] 1 3 2 1
mean(as.numeric(cards))
#> [1] 1.75
as.numeric(as.character(cards))
#> [1] 10 25 15 10
mean(as.numeric(as.character(cards)))
#> [1] 15
```

That single shortcut explains the `1.75` surprise from the register sheet: R averaged the level positions `1, 3, 2, 1` instead of the dollar amounts. Wrapping `as.character(cards)` inside `as.numeric()` restores the visible text labels (`"10"`, `"25"`, `"15"`, `"10"`) first, and only then parses them into the true dollar values whose mean is `15`.

=== step === quiz
## Check: Predict the Direct Conversion

Consider `tiers <- factor(c("20", "40", "80", "20"))`. Its levels in alphabetical order are `"20"`, `"40"`, and `"80"`. What does `as.numeric(tiers)` return?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct: R reads the internal level positions (1 for \"20\", 2 for \"40\", 3 for \"80\") and returns 1, 2, 3, 1 with no warning.", "no":"Remember that a factor stores integer level codes underneath. Calling as.numeric() directly reads those codes instead of the label text."}
- 20, 40, 80, 20, because the labels look like numbers
- 1, 2, 3, 1, because R returns the internal level codes
- Four NAs, because factors cannot be converted to numbers
::hint Match each value in `tiers` to its position inside `levels(tiers)`: `"20"` is 1, `"40"` is 2, `"80"` is 3.

=== step === quiz
## Check: Complete the Safe Factor Pattern

Fill in the two function calls in the safe order so R reads the text labels before turning them into numbers.

::fill-blank {"gate":true, "prompt":"To turn a numeric-labeled factor f into its real numbers, nest ___ inside ___ so R restores the text labels before parsing digits.", "blanks":["as.character(f)","as.numeric()"], "bank":["as.character(f)","as.numeric()","as.integer()","typeof(f)"], "ok":"Exactly right: as.character(f) pulls out the text labels first, and as.numeric() parses those labels into real numbers.", "no":"Start with the inner call that restores the text labels from the factor, then wrap it in the converter that parses decimal numbers."}
::hint Inner calls run first in R, so the text-label step goes inside the numeric conversion step.

=== step === concept
## Quick Recap: The Five Base R Converters

Before repairing the full Linden Books export, keep all five converters side by side:

| Function | Converts to | Quick example |
|---|---|---|
| `as.numeric()` | Decimal numbers (`double`) | `as.numeric("12.5")` gives `12.5` |
| `as.integer()` | Whole numbers (`integer`, truncates) | `as.integer(12.9)` gives `12` (stored as `integer`) |
| `as.character()` | Text strings (`character`) | `as.character(104)` gives `"104"` |
| `as.logical()` | `TRUE` / `FALSE` (`logical`) | `as.logical(1)` gives `TRUE` |
| `as.factor()` | Category labels (`factor`) | `as.factor(c("Fiction", "Essay"))` |

Remember the two traps when cleaning spreadsheet columns: strip symbols like `"$"` before calling `as.numeric()`, and unwrap numeric-labeled factors with `as.numeric(as.character(f))`.

=== step === concept
## Repairing the Full Weekend Export

Now combine the four converters needed to repair the columns of the complete Linden Books checkout frame and verify every column's type with `str()` afterward:

```r
# Repair all four broken columns of the weekend bookshop export and inspect types
stock <- data.frame(
  title = c("Salt Atlas", "Field Notes", "Paper Lantern", "River Guide"),
  price = c("$12.50", "$9.00", "$14.25", "N/A"),
  copies = c("4", "2", "1", "3"),
  active = c(1, 0, 1, 1),
  card = factor(c("10", "25", "15", "10"))
)
stock$price <- as.numeric(gsub("$", "", stock$price, fixed = TRUE))
stock$copies <- as.integer(stock$copies)
stock$active <- as.logical(stock$active)
stock$card <- as.numeric(as.character(stock$card))
str(stock)
#> 'data.frame':	4 obs. of  5 variables:
#>  $ title : chr  "Salt Atlas" "Field Notes" "Paper Lantern" "River Guide"
#>  $ price : num  12.5 9 14.2 NA
#>  $ copies: int  4 2 1 3
#>  $ active: logi  TRUE FALSE TRUE TRUE
#>  $ card  : num  10 25 15 10
sum(stock$price, na.rm = TRUE)
#> [1] 35.75
```

Every column now matches its real meaning: `price` is `num`, `copies` is `int`, `active` is `logi`, and `card` holds the actual dollar values `10, 25, 15, 10` instead of codes `1, 3, 2, 1`.

In the `str()` printout, `14.25` displays rounded as `14.2`, while `sum()` still uses the exact value `14.25` and returns `35.75` (with one expected `NAs introduced by coercion` warning for `"N/A"`).

=== step === tryit
## Try It: Fix a Gift-Card Factor Column

Five gift-card tiers from Saturday's desk log landed in R as a factor called `card_tier`. Replace `____` so `card_vals` stores the real dollar amounts (`10, 25, 15, 50, 10`) instead of level codes, then compute `mean(card_vals)` (which should print `22`, not `2.2`).

```r
# Convert the numeric-labeled factor safely and compute the true average
card_tier <- factor(c("10", "25", "15", "50", "10"))
card_vals <- ____
mean(card_vals)
```

::check {"regex":"^(?=[\\s\\S]*card_vals[ \\t]*(?:<-|=))(?=[\\s\\S]*card_tier)(?=[\\s\\S]*as\\.character)(?=[\\s\\S]*mean)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*(?:^|\\n)[^#\\n]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*card_vals[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*card_vals[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*card_vals[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:base::)?as\\.(?:numeric|double)[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:base::)?as\\.character[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?card_tier[ \\t]*[)][ \\t]*[)][ \\t]*(?:;[ \\t]*(?:[^#\\n]*;[ \\t]*)?|(?:;[ \\t]*)?(?:#[^\\n]*)?\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*)(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?card_vals(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?card_vals)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?card_vals(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?card_vals)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))[\\s\\S]*$", "gate":true, "ok":"Spot on! Converting card_tier with as.character() first recovered the real dollar labels, so mean(card_vals) printed 22 instead of the bogus level-code mean 2.2.", "no":"Wrap as.character(card_tier) inside as.numeric() and assign the result to card_vals, leaving mean(card_vals) below it."}
::hint Start from the inside out: `as.character(card_tier)` extracts the text labels `"10"`, `"25"`, `"15"`, `"50"`, `"10"`.
::hint Pass that character vector straight into `as.numeric(...)` and assign the result to `card_vals`.
::solution
```r
# Convert the numeric-labeled factor safely and compute the true average
card_tier <- factor(c("10", "25", "15", "50", "10"))
card_vals <- as.numeric(as.character(card_tier))
mean(card_vals)
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: Numeric Vectors (as.numeric)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/numeric.html) covers `numeric()`, `as.numeric()`, and the warning about calling it directly on factors.
- [R Documentation: Factors (factor, as.factor)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/factor.html) explains levels, labels, and how R encodes categories as integers underneath.
- [R Documentation: Pattern Matching and Replacement (gsub)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/grep.html) documents literal string replacement with `fixed = TRUE`.
- [An Introduction to R: Vectors and Assignment](https://cran.r-project.org/doc/manuals/r-release/R-intro.html) introduces atomic modes and R's implicit coercion rules.

=== step === complete
## You Cleaned Every Column Safely

You can now tell implicit coercion apart from explicit conversion with `as.numeric()`, `as.integer()`, `as.character()`, `as.logical()`, and `as.factor()`. You can also read `NAs introduced by coercion` to find dirty entries and strip symbols like `"$"` literally with `gsub(..., fixed = TRUE)` before converting.

Finally, you know why `as.numeric()` on a factor returns internal level codes silently, and how `as.numeric(as.character(f))` recovers the real numbers whenever the labels are clean numeric strings (stripping symbols like `"$"` first if needed).
