---
title: "R Foundations Lesson 1: Lists and Nested Data"
description: "Store mixed types, unequal lengths, and nested records in R lists, inspect them with str(), update named slots, and extract safely with $, [[...]], and [...]."
catalog_blurb: "Group mixed data in named lists and extract values safely."
keywords: "R list, nested list, R list indexing, double brackets vs single brackets, dollar sign operator R, str function R, named list R, R data structures"
post_type: "LESSON"
curriculum_id: "1.2.1"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-structures"
course_title: "R Foundations: Data Structures"
course_lesson: "1"
course_total: "5"
course_landing: "R-Foundations-Structures-Course.html"
course_prev: ""
course_next: "Data-Frames-and-Tibbles.html"
target_minutes: "11"
---

=== step === cover
## Lists and Nested Data

<img src="www/lesson-scenes/Lists-and-Nested-Data.svg" alt="Flat vector illustration of a coffee roaster batch card clipboard, a brass dial thermometer, a green coffee scoop, and three roasted beans" class="lesson-scene-img">

You track daily roast batches at a small neighborhood coffee roastery. Before each bag leaves the counter, you check one batch card: a batch code, the bag weight, a pass-or-fail quality check, and three drum temperatures recorded during the roast.

You try packing that card into `c()`, the vector builder you already know. Instead of keeping numbers as numbers and `TRUE` as a logical flag, R quietly turns every item into quoted text, so averaging the temperatures fails. Even worse, the three temperature readings flatten into the same line as the batch code and weight with no boundary between them.

How do you keep mixed types, unequal lengths, and grouped details together inside one R object without losing their types or shape?

=== step === widget
## Why a Vector Breaks on a Batch Card

An atomic vector made with `c()` forces every element to share one single type. Whenever you mix types, R pushes the whole vector up the coercion ladder: `logical` becomes `integer`, `integer` becomes `double`, and anything mixed with text becomes `character`.

Click `+ "hi" (text)` below to watch both `12L` and `TRUE` turn into quoted text. Notice too that every new item joins one flat line, so a vector has no way to keep three temperatures bundled apart from a single bag weight.

::widget vector-coercion {"start":[{"lit":"12L","type":"integer"},{"lit":"TRUE","type":"logical"}]}

=== step === concept
## Put Each Field in Its Own Slot with list()

A **list** solves both problems at once. Each slot in a list can hold a different type, a different length, or even another list, without forcing anything to convert.

Giving each slot a label like `weight_kg = 12.5` creates a **named list**. You can omit names and rely on positions, though named slots make batch records much easier to read and update.

```r
# Build a roast batch card with mixed types and lengths
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
batch
#> $id
#> [1] "R-104"
#>
#> $weight_kg
#> [1] 12.5
#>
#> $passed
#> [1] TRUE
#>
#> $temps
#> [1] 196 204 211
```

Each field prints under its own `$` header. `"R-104"` stays text, `12.5` stays a number, `TRUE` stays logical, and `temps` stays one length-3 numeric vector tucked inside its own slot.

=== step === quiz
## Check: What Stays Inside a List?

When you store mixed items inside `list()`, which two statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Each list slot keeps its own type and its own length, so text, flags, and multi-value vectors sit side by side without coercion.", "no":"Remember what printed for batch: only c() forces one type, and each slot in list() keeps its own length."}
- Each slot keeps its own type, so text and numbers do not coerce each other.
- Every slot must have the exact same length.
- One slot can hold a multi-value vector like c(196, 204, 211).
- list() turns TRUE into the string "TRUE" whenever text is present.
::hint Compare what happened in the vector widget with the batch list.
::hint In batch, id has length 1 while temps has length 3.

=== step === concept
## Read the Blueprint with names(), length(), and str()

Once a list grows larger, printing every slot floods your console. Four built-in helpers give you a quick summary: `typeof()` checks the object type, `length()` counts the top-level slots, `names()` lists the slot labels, and `str()` prints a compact **structure** blueprint on one line per slot.

```r
# Inspect the type, slot count, slot names, and compact structure
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
typeof(batch)
#> [1] "list"
length(batch)
#> [1] 4
names(batch)
#> [1] "id"        "weight_kg" "passed"    "temps"
str(batch)
#> List of 4
#>  $ id       : chr "R-104"
#>  $ weight_kg: num 12.5
#>  $ passed   : logi TRUE
#>  $ temps    : num [1:3] 196 204 211
```

`typeof(batch)` reports `"list"`, and `length(batch)` reports `4` because it counts top-level slots, not the 6 individual values tucked inside them. In `str(batch)`, `chr` means character text, `num` means numeric, `logi` means logical, and `[1:3]` marks a length-3 vector.

=== step === quiz
## Check: Count the Slots

What number does this expression print?

::predict {"correct":2, "gate":true, "code":"length(list(bean = \"Kenya\", scores = c(86, 88, 90), approved = TRUE))", "ok":"Spot on. length() counts the 3 top-level slots (bean, scores, approved), not the 3 numbers packed inside scores.", "no":"Count the top-level slots separated by commas inside list(), not the individual elements inside c()."}
- 5
- 3
- 1
::hint Remember that scores is one single slot holding a length-3 vector.
::hint Count the named arguments passed directly to list().

=== step === concept
## The Train-Car Rule: Box vs. Contents

Now that your batch card is built and you can inspect its shape, you need to pull individual fields back out to work with them, like averaging those temperatures.

Think of a list as a **train**, where each slot is one numbered and named car carrying its own cargo. R gives you three ways to grab a slot: `[ ]`, `[[ ]]`, and `$`.

<img src="www/lesson-diagrams/Lists-and-Nested-Data/train-car-brackets.svg" alt="Diagram comparing a 4-car batch list train with single brackets returning a 1-car list box, double brackets pulling out the numeric vector cargo, and dollar sign pulling out the same vector by name" class="lesson-diagram">

Single brackets `[ ]` uncouple a car and hand you a smaller train (still a list box). Double brackets `[[ ]]` and `$` open the car and lift out the raw cargo inside. That difference decides whether math functions like `mean()` work or fail.

=== step === concept
## Single Brackets Return a 1-Slot List

Even when you ask for only one slot, single brackets `[ ]` always return a smaller list. Inside `[ ]`, pass a quoted slot name like `"temps"` or a single numeric position like `4` (the fourth slot, `temps`): both hand back a 1-slot list box.

```r
# Single brackets around one slot still return a 1-slot list
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
one_slot <- batch["temps"]
typeof(one_slot)
#> [1] "list"
length(one_slot)
#> [1] 1
```

`one_slot` still has type `"list"` and length `1`, so it is a 1-slot container rather than raw numbers (`batch[4]` gives the exact same 1-slot list). If you pass `batch["temps"]` directly to `mean()`, R returns `NA` with a warning (`argument is not numeric or logical: returning NA`) because `mean()` cannot average a list box.

=== step === concept
## Slice Multiple Slots with c() Inside [ ]

Because `[ ]` keeps the list wrapper intact, it shines whenever you want to keep several chosen slots bundled together as a smaller list. Wrap multiple positions or quoted names inside `c()` so R receives a single selection vector:

```r
# Bundle multiple slot positions (or quoted names) inside c() to keep a sub-list
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
batch[c(1, 3)]
#> $id
#> [1] "R-104"
#>
#> $passed
#> [1] TRUE
```

`batch[c(1, 3)]` slices out slots 1 (`id`) and 3 (`passed`) as a clean 2-slot list, and passing quoted names like `batch[c("id", "passed")]` returns the exact same 2-slot sub-list.

=== step === quiz
## Check: Why Does mean(batch["temps"]) Return NA?

You run `mean(batch["temps"])` on the roast batch card and R warns you and returns `NA`. Why did that happen?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Single brackets return a 1-slot list box, and mean() only accepts a numeric or logical vector.", "no":"Check what typeof(batch[\"temps\"]) printed: single brackets keep the list container wrapped around the numbers."}
- The temps slot was coerced to character text when the list was built.
- Single brackets return a 1-slot list, not the numeric vector inside it.
- mean() only works on unnamed lists with one slot.
::hint Recall the train-car diagram: what does batch["temps"] keep around 196, 204, 211?
::hint mean() expects a raw vector of numbers, not a list container.

=== step === concept
## Double Brackets [[ ]] and $ Pull Out the Value

To lift the raw cargo out of one slot, use double brackets `[[ ]]` (with a slot name or numeric position) or the dollar sign `$` (with a bare slot name, no quotes).

```r
# Pull out the numeric vector inside temps and average it
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
batch[["temps"]]
#> [1] 196 204 211
batch[[4]]
#> [1] 196 204 211
typeof(batch$temps)
#> [1] "double"
mean(batch$temps)
#> [1] 203.6667
```

Both `batch[["temps"]]` and `batch[[4]]` print the plain numeric vector `196 204 211`, and `typeof(batch$temps)` confirms it is `"double"` rather than `"list"` (`str()` summarizes double numbers as `num`). With raw numbers in hand, `mean(batch$temps)` computes `203.6667` degrees Celsius with no warning.

=== step === quiz
## Check: Match Each Extractor to What It Returns

Pair each expression on `batch` with the object it hands back.

::match {"gate":true, "prompt":"Match each list expression with its result.", "pairs":[["batch[\"temps\"]","A 1-slot list containing temps"],["batch[[\"temps\"]]","The numeric vector c(196, 204, 211)"],["batch[c(\"id\", \"passed\")]","A 2-slot list with id and passed"],["batch$weight_kg","The single number 12.5"]], "ok":"Clean match. Single brackets keep the list container, while double brackets and $ pull out the value stored inside one slot.", "no":"Check whether the expression uses single brackets (stays a list) or double brackets / $ (unwraps one slot)."}
::hint Single brackets [ ] can select multiple slots and always return a list.
::hint Both [[ ]] and $ unwrap exactly one slot.

=== step === concept
## Variable Names and Missing Slots

If `[[ ]]` and `$` both pull out one slot, when do they behave differently? Suppose a choice or function stores the field name you want in a variable like `key`.

Because `$` is a typing shortcut, R reads the word right after `$` as a literal slot name rather than evaluating a variable. To look up what `key` holds, use `batch[[key]]` instead of `batch$key`.

```r
# Look up a slot stored in a variable, and check missing names
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
key <- "temps"
batch[[key]]
#> [1] 196 204 211
batch$key
#> NULL
batch[["roast_date"]]
#> NULL
```

`batch[[key]]` checks what `key` holds (`"temps"`) and pulls out `196 204 211`. `batch$key` looks for a slot literally named `"key"`, finds nothing, and quietly returns `NULL` instead of an error, just like asking for `"roast_date"`, which does not exist in `batch`.

=== step === tryit
## Try It: Pull Out the Temperatures via key and Average Them

The slot name `"temps"` is stored in the variable `key`. Pull the raw temperature vector out of `batch` into `readings` using double brackets with `key`, then store its average in `avg_temp` using `mean()`.

```r
# Extract the temps vector using key and compute its mean
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
key <- "temps"
readings <- ____
avg_temp <- ____
avg_temp
```

::check {"regex":"^(?=[\\s\\S]*readings)(?=[\\s\\S]*avg_temp)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*readings[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*readings[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_temp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_temp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_temp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\breadings\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*readings[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*readings[ \\t]*(?:<-|=)[ \\t]*(?:batch[ \\t]*\\x5B\\x5B[ \\t]*key[ \\t]*\\x5D\\x5D|[(][ \\t]*(?:batch[ \\t]*\\x5B\\x5B[ \\t]*key[ \\t]*\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_temp[ \\t]*(?:<-|=)[ \\t]*(?:mean[ \\t]*[(][ \\t]*readings(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:mean[ \\t]*[(][ \\t]*readings(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! batch[[key]] unwraps the numeric vector stored under \"temps\", and mean(readings) returns 203.6667.", "no":"Use double brackets around key (no quotes) on batch to fill readings, then pass readings to mean() for avg_temp."}
::hint Use batch[[key]], not batch$key and not single brackets batch[key].
::hint For the second line, write avg_temp <- mean(readings).
::solution
```r
# Extract the temps vector using key and compute its mean
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211)
)
key <- "temps"
readings <- batch[[key]]
avg_temp <- mean(readings)
avg_temp
```

=== step === concept
## Build a Nested List for Grouped Details

Suppose the roastery also records tasting (cupping) results on each batch card: aroma, acidity, and two flavor notes. Rather than cluttering the top level with long prefixed names, place a **nested list** named `cupping` right inside `batch`.

<img src="www/lesson-diagrams/Lists-and-Nested-Data/nested-batch-tree.svg" alt="Hierarchy tree diagram of the nested batch list containing four top-level fields and a nested cupping sub-list with aroma, acidity, and notes" class="lesson-diagram">

```r
# Nest a cupping sub-list inside the batch card
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211),
  cupping = list(
    aroma = 8.5,
    acidity = 8.0,
    notes = c("cocoa", "orange")
  )
)
str(batch)
#> List of 5
#>  $ id       : chr "R-104"
#>  $ weight_kg: num 12.5
#>  $ passed   : logi TRUE
#>  $ temps    : num [1:3] 196 204 211
#>  $ cupping  :List of 3
#>   ..$ aroma  : num 8.5
#>   ..$ acidity: num 8
#>   ..$ notes  : chr [1:2] "cocoa" "orange"
```

`str(batch)` indents nested fields with `..$` directly beneath `$ cupping :List of 3`, showing the whole tree at a glance. Notice R displays `8.0` simply as `num 8`, and `notes` stays a length-2 character vector inside the inner list.

=== step === concept
## Walk Into a Nested List Step by Step

Read chained list lookups from left to right. Each `$` or `[[ ]]` unwraps one container and hands you whatever sits inside it, so you can keep stepping deeper until you reach the exact value you need.

Once you land on a plain vector instead of a list, single brackets `[ ]` no longer wrap a sub-list box: they pull out vector elements directly.

```r
# Step into cupping, then pull out a field or one tasting note
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temps = c(196, 204, 211),
  cupping = list(
    aroma = 8.5,
    acidity = 8.0,
    notes = c("cocoa", "orange")
  )
)
batch$cupping$aroma
#> [1] 8.5
batch[["cupping"]][["notes"]]
#> [1] "cocoa"  "orange"
batch$cupping$notes[2]
#> [1] "orange"
```

Both `batch$cupping$aroma` and `batch[["cupping"]][["notes"]]` open `cupping` first and then pull out the inner field. In the last line, `batch$cupping$notes` has already unwrapped past both list layers into a plain character vector, so no list box remains: `[2]` returns the string `"orange"` directly instead of a sub-list.

=== step === quiz
## Check: Order the Nested Lookup

Put these expressions in order from the outermost container down to the single flavor string `"orange"`.

::reorder {"gate":true, "prompt":"Drag from the full batch card down to the single string \"orange\".", "ok":"Exact chain! Each step narrows from the whole list, to the inner cupping list, to the notes vector, to its second element.", "no":"Start with the full list batch and add one lookup step at a time from left to right."}
- batch
- batch$cupping
- batch$cupping$notes
- batch$cupping$notes[2]
::hint Begin with the outermost object holding all five top-level slots.
::hint The final step pulls the second string out of the notes vector.

=== step === quiz
## Check: Match the Tool to the Job

Fill each blank with the right R operator or function name.

::fill-blank {"gate":true, "prompt":"Use ___ to return a smaller sub-list, use ___ to unwrap one slot by position or variable, and use ___ to view a compact blueprint of nested slots.", "blanks":["[ ]","[[ ]]","str()"], "bank":["[ ]","[[ ]]","str()","c()","names()"], "ok":"You have the whole toolkit straight: [ ] keeps the list box, [[ ]] unwraps one slot cleanly, and str() summarizes nested structure.", "no":"Re-check which operator preserves the list wrapper, which unwraps a slot using a variable or index, and which prints indented ..$ lines."}
::hint Only one choice in the bank displays nested types and lengths together.
::hint Single brackets keep a sub-list; double brackets lift the contents out.

=== step === concept
## Update, Add, and Remove Named Slots

Batch cards change during quality checks. Assigning a new value to an existing slot overwrites it, assigning to a fresh name appends a new slot, and assigning `NULL` removes the slot completely. The same syntax also works inside nested slots, such as `batch$cupping$aroma <- 9.0`.

```r
# Update an existing slot, add a new one, and delete a slot
batch <- list(
  id = "R-104",
  weight_kg = 12.5,
  passed = TRUE,
  temp_note = "check probe"
)
batch$weight_kg <- 12.4
batch[["roaster"]] <- "Probat-12"
batch$temp_note <- NULL
batch$weight_kg
#> [1] 12.4
names(batch)
#> [1] "id"        "weight_kg" "passed"    "roaster"
```

`batch$weight_kg` updates from `12.5` to `12.4`, and `roaster` joins the end of the list with `"Probat-12"`. Setting `batch$temp_note <- NULL` removes `temp_note` altogether, so it disappears from `names(batch)`.

=== step === quiz
## Check: What Does Assigning NULL Do?

What number does this code print? (`;` separates statements on one line.)

::predict {"correct":2, "gate":true, "code":"card <- list(a = 1, b = 2); card$a <- NULL; length(card)", "ok":"Right! Assigning NULL deletes the slot instead of keeping an empty slot, so only b remains and length(card) is 1.", "no":"Remember what happened to temp_note when we assigned NULL: the slot vanished from names(batch)."}
- 2
- 1
- 0
::hint Does card$a <- NULL leave a placeholder behind or remove slot a?
::hint Count how many named slots are left after slot a is removed.

=== step === tryit
## Try It: Add a Roaster Slot and Read a Nested Score

Update the batch card below in two lines: first add a top-level slot named `roaster` holding `"Probat-12"` (using either `$` or `[[...]]`), then extract the nested `acidity` score from inside `cupping` and store it in `acid_score`.

```r
# Add a roaster slot and read the nested acidity score
batch <- list(
  id = "R-105",
  weight_kg = 12.0,
  cupping = list(aroma = 8.5, acidity = 8.2, notes = c("nutty", "cocoa"))
)
# 1. Add a slot named roaster with value "Probat-12"
____
# 2. Extract acidity from inside cupping into acid_score
acid_score <- ____
acid_score
```

::check {"regex":"^(?=[\\s\\S]*acid_score)(?=[\\s\\S]*Probat-12)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)(?=[^\\n])(?:[ \\t]*> |[^#\\n]*____|(?:[^#\\n]*;)?[ \\t]*(?:batch[ \\t]*(?:\\x5B[ \\t]*(?:\"roaster\"|'roaster'|4L?|\"cupping\"|'cupping'|3L?)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:4L?|\"cupping\"|'cupping'|3L?)[ \\t]*\\x5D\\x5D|\\$cupping)(?:[ \\t]*(?:\\$[A-Za-z._][A-Za-z0-9._]*|\\x5B\\x5B?[ \\t]*(?:\"[^\"\\n]*\"|'[^'\\n]*'|[0-9]+L?)[ \\t]*\\x5D\\x5D?))?[ \\t]*(?:<-|=(?!=))|batch(?:\\$roaster|[ \\t]*\\x5B\\x5B[ \\t]*(?:\"roaster\"|'roaster')[ \\t]*\\x5D\\x5D)[ \\t]*(?:<-|=(?!=))(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*batch(?:\\$roaster|[ \\t]*\\x5B\\x5B[ \\t]*(?:\"roaster\"|'roaster')[ \\t]*\\x5D\\x5D)[ \\t]*(?:<-|=(?!=))|acid_score[ \\t]*(?:<-|=(?!=))(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?)[ \\t]*acid_score[ \\t]*(?:<-|=(?!=)))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*batch(?:\\$roaster|[ \\t]*\\x5B\\x5B[ \\t]*(?:\"roaster\"|'roaster')[ \\t]*\\x5D\\x5D)[ \\t]*(?:<-|=(?!=))[ \\t]*(?:\"Probat-12\"|'Probat-12'|[(][ \\t]*(?:\"Probat-12\"|'Probat-12')[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acid_score[ \\t]*(?:<-|=(?!=))[ \\t]*(?:batch[ \\t]*(?:\\$cupping|\\x5B\\x5B[ \\t]*(?:\"cupping\"|'cupping'|3L?)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\$acidity|\\x5B\\x5B[ \\t]*(?:\"acidity\"|'acidity'|2L?)[ \\t]*\\x5D\\x5D)|[(][ \\t]*batch[ \\t]*(?:\\$cupping|\\x5B\\x5B[ \\t]*(?:\"cupping\"|'cupping'|3L?)[ \\t]*\\x5D\\x5D)[ \\t]*(?:\\$acidity|\\x5B\\x5B[ \\t]*(?:\"acidity\"|'acidity'|2L?)[ \\t]*\\x5D\\x5D)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! batch now carries roaster = \"Probat-12\", and acid_score holds the unwrapped number 8.2.", "no":"Assign \"Probat-12\" to batch$roaster (or batch[[\"roaster\"]]), then walk through cupping to acidity (using $ or [[...]]) for acid_score."}
::hint Line 1 looks like batch$roaster <- "Probat-12" or batch[["roaster"]] <- "Probat-12".
::hint Line 2 walks two levels deep: batch$cupping$acidity or batch[["cupping"]][["acidity"]].
::solution
```r
# Add a roaster slot and read the nested acidity score
batch <- list(
  id = "R-105",
  weight_kg = 12.0,
  cupping = list(aroma = 8.5, acidity = 8.2, notes = c("nutty", "cocoa"))
)
# 1. Add a slot named roaster with value "Probat-12"
batch$roaster <- "Probat-12"
# 2. Extract acidity from inside cupping into acid_score
acid_score <- batch$cupping$acidity
acid_score
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Core Team: Creating and Testing Lists](https://stat.ethz.ch/R-manual/R-devel/library/base/html/list.html)
- [R Core Team: Extract or Replace Parts of an Object](https://stat.ethz.ch/R-manual/R-devel/library/base/html/Extract.html)
- [R Core Team: Compactly Display the Structure of an Object](https://stat.ethz.ch/R-manual/R-devel/library/utils/html/str.html)
- [Hadley Wickham: Advanced R, Subsetting](https://adv-r.hadley.nz/subsetting.html)

=== step === complete
## You Can Now Pack and Read Nested Lists

You built named and nested R lists holding mixed types and unequal lengths with `list()`, then inspected their shape using `length()`, `names()`, `typeof()`, and `str()`. You separated sub-list slicing (`[ ]`) from value extraction (`[[ ]]` and `$`), handled variable keys and missing slots returning `NULL`, walked safely into nested records, and updated, added, or removed named slots.

Those same extraction habits carry straight into tabular data frames, where every column acts like a named list slot.
