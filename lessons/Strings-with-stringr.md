---
title: "Strings & Dates Lesson 1: Strings with stringr"
description: "Clean messy text vectors in R with stringr: trim and squish spaces, normalize case, replace literal matches, inspect lengths, slice positions, and combine strings."
post_type: "LESSON"
course_id: "nr-strings"
course_title: "Strings, Dates and Factors in R"
curriculum_id: "1.5.1"
course_lesson: "1"
course_total: "4"
course_landing: "R-Foundations-Strings-Course.html"
course_prev: ""
course_next: "Regular-Expressions-in-R.html"
lesson_access: "free"
track: "foundations"
target_minutes: "12"
catalog_blurb: "Clean, inspect, slice, replace, and combine messy text vectors consistently."
webr: true
mathjax: false
---

=== step === cover
## Strings with stringr

<img src="www/lesson-scenes/Strings-with-stringr.webp" alt="A wooden farmers market sorting frame split into two sides: four identical green apples sit apart in four crooked boxes on the left, and sit neatly grouped inside one crate on the right" class="lesson-scene-img">

You run a Saturday farmers' market and ask 10 vendors to type their booth category into a shared form. When you ask R to count the unique categories, it reports **10 separate categories** instead of 4.

Extra spaces and mismatched capitalization split identical booths apart: `"  produce "`, `"PRODUCE"`, and `"Produce  "` look like the same word to you, yet R treats each one as its own group.

Before you can assign tents or print a market map, you need a reliable way to tidy those text labels. How do you clean those messy category strings in R so matching booths actually group together?

=== step === concept
## First, see the problem in R

We will work with **stringr**, a package designed specifically for character vectors (text strings). Loading it with `library(stringr)` makes its text tools available in the current session.

First, store the 10 messy booth categories in a vector called `raw_cat`. Then use two base R helpers: `unique()` keeps one copy of each distinct string so you can spot duplicates, and `length()` counts how many items are in a vector.

```r
# Count how many distinct categories R sees before any cleaning
library(stringr)

raw_cat <- c(
  "  produce ", "PRODUCE", "Produce  ", "produce",
  "baked   goods", "  Baked Goods", "BAKED  GOODS",
  "raw honey", "Raw   Honey  ",
  "flowers"
)

length(unique(raw_cat))
#> [1] 10
unique(raw_cat)
#>  [1] "  produce "    "PRODUCE"       "Produce  "     "produce"
#>  [5] "baked   goods" "  Baked Goods" "BAKED  GOODS"  "raw honey"
#>  [9] "Raw   Honey  " "flowers"
```

R finds **10** unique entries, even though there are really only 4 product types. To R, a single extra space or a capital letter creates a brand-new string.

=== step === quiz
## Predict what R sees

Before cleaning anything, predict how many distinct strings R counts in this tiny vector.

::predict {"correct":3, "gate":true, "code":"length(unique(c(\"honey\", \"honey \", \"Honey\")))", "ok":"Spot on. R treats the trailing space in \"honey \" and the capital H in \"Honey\" as different characters, so all 3 strings stay separate.", "no":"Look closely at every character inside the quotes, including trailing spaces and uppercase letters."}
- 1
- 2
- 3
::hint Compare the first two strings character by character: the second one has a space before the closing quote.
::hint R is also case-sensitive, so `"honey"` and `"Honey"` do not match.

=== step === concept
## Trim edge spaces, squish inner gaps

Now let's fix the messy spacing. `stringr` gives you two whitespace cleaners:

- `str_trim()` removes spaces at the **start and end** of each string, leaving inner spaces alone.
- `str_squish()` removes spaces at the start and end **and** collapses repeated inner spaces down to a single space.

Run both on three entries from the market sheet to see the difference side by side.

```r
# Compare str_trim() and str_squish() on three messy entries
library(stringr)

sample_cats <- c("  produce ", "baked   goods", "Raw   Honey  ")

str_trim(sample_cats)
#> [1] "produce"       "baked   goods" "Raw   Honey"
str_squish(sample_cats)
#> [1] "produce"     "baked goods" "Raw Honey"
```

Notice how `str_trim()` kept the extra spaces inside `"baked   goods"` and `"Raw   Honey"`. When humans typed the text, `str_squish()` is the safer default because it catches both problems at once.

=== step === concept
## Make capitalization consistent

Fixing spaces still leaves `"produce"`, `"PRODUCE"`, and `"Produce"` apart. Three case functions handle capitalization:

- `str_to_lower()` makes every letter lowercase (handy for matching and grouping behind the scenes).
- `str_to_upper()` makes every letter uppercase (handy for short codes).
- `str_to_title()` capitalizes the first letter of each word (handy for readable labels and charts).

```r
# Compare all three case functions on a 3-item vector
library(stringr)

case_sample <- c("produce", "RAW HONEY", "baked goods")

str_to_lower(case_sample)
#> [1] "produce"     "raw honey"   "baked goods"
str_to_upper(case_sample)
#> [1] "PRODUCE"     "RAW HONEY"   "BAKED GOODS"
str_to_title(case_sample)
#> [1] "Produce"     "Raw Honey"   "Baked Goods"
```

All three verbs adjust letter casing inside each string while keeping spaces untouched: `str_to_lower()` turns `"RAW HONEY"` into `"raw honey"`, `str_to_upper()` shifts `"produce"` and `"baked goods"` to all caps, and `str_to_title()` gives every word a leading capital (`"Produce"`, `"Raw Honey"`, `"Baked Goods"`).

=== step === concept
## Chain cleanup with the pipe

Now combine whitespace and case cleanup on the full 10-entry `raw_cat` vector. R's native pipe `|>` sends the result of one step straight into the first argument of the next, so you do not need a temporary variable in between.

After cleaning, `unique()` lists the distinct values that remain and `table()` (a base R function) counts how many times each value appears.

```r
# Chain whitespace and case cleanup, then count the collapsed categories
library(stringr)

raw_cat <- c(
  "  produce ", "PRODUCE", "Produce  ", "produce",
  "baked   goods", "  Baked Goods", "BAKED  GOODS",
  "raw honey", "Raw   Honey  ",
  "flowers"
)

clean_cat <- raw_cat |>
  str_squish() |>
  str_to_title()

unique(clean_cat)
#> [1] "Produce"     "Baked Goods" "Raw Honey"   "Flowers"
table(clean_cat)
#> clean_cat
#> Baked Goods     Flowers     Produce   Raw Honey 
#>           3           1           4           2
```

All 10 messy entries collapse cleanly into **4** real categories: `Baked Goods` (3), `Flowers` (1), `Produce` (4), and `Raw Honey` (2).

=== step === quiz
## Match the cleaner to the mess

Pair each cleaning task with the `stringr` function built for it.

::match {"gate":true, "prompt":"Match each description to its stringr function.", "pairs":[["Collapse outer and double inner spaces","str_squish()"],["Remove spaces at the start and end only","str_trim()"],["Convert text to all lowercase","str_to_lower()"],["Capitalize the first letter of each word","str_to_title()"]], "ok":"Clean match. Remember that str_squish() handles both edge and inner spacing, while str_to_title() prepares tidy display labels.", "no":"Check whether each task affects inner spaces or only edges, and whether it outputs lowercase or word-start capitals."}
::hint `str_trim()` only clips the outside edges of a string; `str_squish()` also shrinks internal gaps.
::hint `str_to_title()` puts a capital letter at the start of every word, like `"Raw Honey"`.

=== step === tryit
## Clean the market categories yourself

Replace the two `____` blanks below using the native pipe `|>` so `raw_cat` gets extra spaces removed **first** with `str_squish()`, **then** converted to title case with `str_to_title()`, and saved in `clean_cat`.

```r
# Remove extra spaces first, then convert to title case
library(stringr)
raw_cat <- c(
  "  produce ", "PRODUCE", "Produce  ", "produce",
  "baked   goods", "  Baked Goods", "BAKED  GOODS",
  "raw honey", "Raw   Honey  ",
  "flowers"
)
clean_cat <- raw_cat |> ____() |> ____()
table(clean_cat)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_cat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*clean_cat[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_cat[ \\t]*(?:<-|=)[ \\t]*(?:(?:raw_cat[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_squish[ \\t]*[(][ \\t]*[)][ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_to_title[ \\t]*[(][ \\t]*[)]|(?:stringr::)?str_to_title[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?(?:stringr::)?str_squish[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?raw_cat[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:stringr::)?str_squish[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?raw_cat[ \\t\\r\\n]*[)][ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_to_title[ \\t]*[(][ \\t]*[)])|[(][ \\t]*(?:raw_cat[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_squish[ \\t]*[(][ \\t]*[)][ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_to_title[ \\t]*[(][ \\t]*[)]|(?:stringr::)?str_to_title[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?(?:stringr::)?str_squish[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?raw_cat[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:stringr::)?str_squish[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?raw_cat[ \\t\\r\\n]*[)][ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_to_title[ \\t]*[(][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Squishing spaces before applying str_to_title() collapses all 10 entries into the exact 4 categories.", "no":"Use str_squish() first (not str_trim(), which leaves double inner spaces), then pipe into str_to_title() and store the result in clean_cat."}
::hint Fill the first blank with `str_squish` so inner gaps like `"baked   goods"` become single spaces.
::hint Fill the second blank with `str_to_title` so every category matches `"Produce"`, `"Baked Goods"`, `"Raw Honey"`, and `"Flowers"`.
::solution
```r
# Remove extra spaces first, then convert to title case
library(stringr)
raw_cat <- c(
  "  produce ", "PRODUCE", "Produce  ", "produce",
  "baked   goods", "  Baked Goods", "BAKED  GOODS",
  "raw honey", "Raw   Honey  ",
  "flowers"
)
clean_cat <- raw_cat |> str_squish() |> str_to_title()
table(clean_cat)
```

=== step === widget
## See the cleaned stall counts

Once those 10 messy entries collapse into 4 clean categories, counting them produces a summary you can actually plan tents around. Notice Produce leads at 4 vendors while Flowers has 1. Toggle between bar and point to compare how bars anchor totals to zero while points highlight the 1-to-4 spread, or press Run to render the chart in R.

::widget chart-plotter {"data":[{"x":"Baked Goods","y":3},{"x":"Flowers","y":1},{"x":"Produce","y":4},{"x":"Raw Honey","y":2}],"geoms":["bar","point"],"x":"category","y":"vendors"}

=== step === concept
## Replace one match vs every match

Vendors also submitted product tags joined by underscores. Both replacement verbs take the same three arguments: the text vector first, the `pattern` to find second, and the `replacement` text third. They differ only in how many matches they change:

- `str_replace()` replaces only the **first** match in each string.
- `str_replace_all()` replaces **every** match in each string.

```r
# Swap only the first underscore vs every underscore in each product label
library(stringr)

labels <- c("org_raw_honey", "farm_fresh_eggs", "sweet_corn_cob")

str_replace(labels, "_", " ")
#> [1] "org raw_honey"   "farm fresh_eggs" "sweet corn_cob"
str_replace_all(labels, "_", " ")
#> [1] "org raw honey"   "farm fresh eggs" "sweet corn cob"
```

Compare the first element of each output: `str_replace()` turns `"org_raw_honey"` into `"org raw_honey"`, leaving the second underscore untouched, while `str_replace_all()` turns it into `"org raw honey"` by replacing both underscores.

=== step === quiz
## Choose the right replacement verb

Complete the sentence comparing the two replacement functions.

::fill-blank {"gate":true, "prompt":"To turn \"a-b-c\" into \"a b c\", call ___(\"a-b-c\", \"-\", \" \"), because ___ only swaps the first match.", "blanks":["str_replace_all","str_replace"], "bank":["str_replace_all","str_replace","str_squish","str_trim"], "ok":"Exactly right. str_replace_all() changes both hyphens into spaces, whereas str_replace() stops after the first one.", "no":"Look at which verb handles every occurrence versus only the first match in each string."}
::hint `"a-b-c"` contains two hyphens, so the first blank needs the verb ending in `_all`.
::hint The second blank names the single-match replacement verb.

=== step === concept
## Watch out for special punctuation with fixed()

Underscores and hyphens behave plainly, but some punctuation carries a special meaning in `str_replace_all()`. Watch what happens when you replace the dots in `"v1.2.3"` with hyphens, with and without `fixed()`.

```r
# Plain "." matches any character; fixed(".") matches only a literal dot
library(stringr)

str_replace_all("v1.2.3", ".", "-")
#> [1] "------"
str_replace_all("v1.2.3", fixed("."), "-")
#> [1] "v1-2-3"
```

Without `fixed()`, `str_replace_all("v1.2.3", ".", "-")` turns every character into `"-"` and returns `"------"`. That happens because `.` means "any character" in **regular expressions**, R's flexible pattern-matching rules.

Wrapping the pattern in `fixed(".")` turns those special rules off so R replaces only the literal dots (`"v1-2-3"`). You will learn how regular expressions work in detail later in this course.

=== step === concept
## One consistent shape: text comes first

Now that you have used `str_squish()`, `str_to_title()`, and `str_replace_all()`, step back and look at the layout they share. Most `stringr` functions share this exact layout (and every verb in this lesson follows it):

<img src="www/lesson-diagrams/Strings-with-stringr/stringr-anatomy.svg" alt="Diagram of str_replace_all(labels, '_', ' ') showing the str_ prefix, labels as the first argument, and extra arguments after it, plus the native pipe feeding raw_cat into str_squish() and then str_to_title()" class="lesson-diagram">

- Every verb you use here starts with `str_` (only pattern helpers like `fixed()` sit outside it), so autocomplete shows the whole family together.
- The **first argument is the text vector**, and extra arguments (like what to find and what to replace it with) come after it.
- Because the text vector comes first, R's native pipe `|>` slots each cleaned result straight into the next verb, reading cleanly left to right.

=== step === concept
## Measure string lengths to spot typos

Suppose six of the stalls are assigned a 4-character booth code made of a zone letter, a hyphen, and two digits (like `"N-01"`). `str_length()` counts how many characters sit inside **each** string, which differs from `length()`, the count of how many strings are in the whole vector.

```r
# Spot the too-short booth code with str_length(), then fix it
library(stringr)

raw_booths <- c("N-01", "N-04", "S-2", "E-11", "S-09", "W-03")
str_length(raw_booths)
#> [1] 4 4 3 4 4 4

booths <- str_replace(raw_booths, "S-2", "S-02")
str_length(booths)
#> [1] 4 4 4 4 4 4
```

Entry 3 has length `3` instead of `4` because `"S-2"` is missing its leading zero. Catching that mismatch early with `str_length()` and fixing it with `str_replace()` keeps every booth code aligned.

=== step === quiz
## Count characters with str_length()

Slide to the exact number returned by `str_length("Baked Goods")`.

::slider-guess {"gate":true, "min":5, "max":16, "step":1, "start":8, "answer":11, "tol":0, "label":"str_length(\"Baked Goods\")", "unit":" chars", "ok":"Right on. \"Baked\" has 5 letters, the space adds 1, and \"Goods\" has 5 letters: 5 + 1 + 5 = 11.", "no":"Count every letter plus the single space between the two words."}
::hint Count `"Baked"` (5 letters) and `"Goods"` (5 letters), then check whether the space between them counts too.
::hint Spaces are characters in R, so they add 1 to `str_length()`.

=== step === concept
## Check which entries contain a substring

Next, suppose you want to know which stalls sit in the South zone (`"S-"`). `str_detect()` checks each string for a substring and returns a logical vector of `TRUE` and `FALSE` values.

In R, `sum()` treats `TRUE` as `1` and `FALSE` as `0`, so wrapping `str_detect()` inside `sum()` counts how many strings matched. You can also place `str_detect()` inside square brackets `[ ]` to keep only the matching entries.

```r
# Detect, count, and keep South-zone booth codes
library(stringr)

booths <- c("N-01", "N-04", "S-02", "E-11", "S-09", "W-03")

str_detect(booths, "S-")
#> [1] FALSE FALSE  TRUE FALSE  TRUE FALSE
sum(str_detect(booths, "S-"))
#> [1] 2
booths[str_detect(booths, "S-")]
#> [1] "S-02" "S-09"
```

Two stalls match `"S-"`: `"S-02"` and `"S-09"`. Notice how the text vector `booths` came first here too.

=== step === tryit
## Inspect and fix booth codes

In the starter block below, fix the typo `"S-3"` to `"S-03"` and store the result in `fixed_codes`. Then count how many entries in `fixed_codes` contain `"S-"` and store that count in `south_count`.

```r
# Fix "S-3" to "S-03", then count how many fixed codes contain "S-"
library(stringr)
raw_codes <- c("N-01", "S-3", "E-08", "S-12")
fixed_codes <- ____
south_count <- ____
fixed_codes
south_count
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*fixed_codes[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*fixed_codes[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*south_count[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*south_count[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*south_count[ \\t]*(?:<-|=)(?![=])[^\\r\\n#;]*\\bfixed_codes\\b(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*fixed_codes[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*fixed_codes[ \\t]*(?:<-|=)[ \\t]*(?:(?:stringr::)?str_replace(?:_all)?[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?raw_codes[ \\t]*,[ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-3\"|'S-3')[ \\t]*[)]|(?:\"S-3\"|'S-3'))[ \\t]*,[ \\t\\r\\n]*(?:replacement[ \\t]*=[ \\t]*)?(?:\"S-03\"|'S-03')[ \\t\\r\\n]*[)]|raw_codes[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_replace(?:_all)?[ \\t]*[(][ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-3\"|'S-3')[ \\t]*[)]|(?:\"S-3\"|'S-3'))[ \\t]*,[ \\t\\r\\n]*(?:replacement[ \\t]*=[ \\t]*)?(?:\"S-03\"|'S-03')[ \\t\\r\\n]*[)])[ \\t]*(?:;[ \\t]*|(?:#[^\\r\\n]*)?(?:\\r?\\n)(?:[\\s\\S]*?(?:\\r?\\n))?(?:[^#\\r\\n]*;)?[ \\t]*)south_count[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t\\r\\n]*(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?fixed_codes[ \\t]*,[ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)]|fixed_codes[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)])(?:[ \\t]*==[ \\t]*(?:TRUE|T))?(?:[ \\t]*,[ \\t\\r\\n]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t\\r\\n]*[)]|(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?fixed_codes[ \\t]*,[ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)]|fixed_codes[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)])[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:base::)?sum[ \\t]*[(][ \\t\\r\\n]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t\\r\\n]*[)]|(?:base::)?length[ \\t]*[(][ \\t\\r\\n]*fixed_codes[ \\t]*\\x5B[ \\t\\r\\n]*(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?fixed_codes[ \\t]*,[ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)]|fixed_codes[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)])(?:[ \\t]*==[ \\t]*(?:TRUE|T))?[ \\t\\r\\n]*\\x5D[ \\t\\r\\n]*[)]|fixed_codes[ \\t]*\\x5B[ \\t\\r\\n]*(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:string[ \\t]*=[ \\t]*)?fixed_codes[ \\t]*,[ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)]|fixed_codes[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:stringr::)?str_detect[ \\t]*[(][ \\t\\r\\n]*(?:pattern[ \\t]*=[ \\t]*)?(?:(?:stringr::)?fixed[ \\t]*[(][ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"S-\"|'S-')[ \\t]*[)]|(?:\"S-\"|'S-'))[ \\t\\r\\n]*[)])(?:[ \\t]*==[ \\t]*(?:TRUE|T))?[ \\t\\r\\n]*\\x5D[ \\t\\r\\n]*\\|>[ \\t]*(?:(?:#[^\\r\\n]*)?\\r?\\n[ \\t]*)*(?:base::)?length[ \\t]*[(][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|(?:\\r?\\n))))[\\s\\S]*$","gate":true,"ok":"Great job. fixed_codes repairs \"S-3\" to \"S-03\" first, and south_count uses sum(str_detect(fixed_codes, \"S-\")) to get 2.","no":"Create fixed_codes first using str_replace(raw_codes, \"S-3\", \"S-03\"), then compute south_count from fixed_codes using sum(str_detect(fixed_codes, \"S-\"))."}
::hint First blank (`fixed_codes`): use `str_replace(raw_codes, "S-3", "S-03")`.
::hint Second blank (`south_count`): wrap `str_detect(fixed_codes, "S-")` inside `sum()` so R counts `TRUE` as 1.
::solution
```r
# Fix "S-3" to "S-03", then count how many fixed codes contain "S-"
library(stringr)
raw_codes <- c("N-01", "S-3", "E-08", "S-12")
fixed_codes <- str_replace(raw_codes, "S-3", "S-03")
south_count <- sum(str_detect(fixed_codes, "S-"))
fixed_codes
south_count
```

=== step === concept
## Slice out parts of a string with str_sub()

Now that every booth code is exactly 4 characters long, `str_sub(string, start, end)` pulls out a slice by character position. Both `start` and `end` are **inclusive**, and R starts counting at `1`.

<img src="www/lesson-diagrams/Strings-with-stringr/str-sub-positions.svg" alt="Character position diagram for N-01 showing positive positions 1 to 4 above the boxes and negative positions -4 to -1 below, highlighting str_sub(x, 1, 1) returning N and str_sub(x, -2, -1) returning 01" class="lesson-diagram">

- Positive numbers count from the **left** (`1` is the first character).
- Negative numbers count from the **right** (`-1` is the last character).

```r
# Extract the zone letter from the left and the booth number from the right
library(stringr)

booths <- c("N-01", "N-04", "S-02", "E-11", "S-09", "W-03")

zones <- str_sub(booths, 1, 1)
nums <- str_sub(booths, -2, -1)

zones
#> [1] "N" "N" "S" "E" "S" "W"
nums
#> [1] "01" "04" "02" "11" "09" "03"
```

Because we repaired `"S-2"` to `"S-02"` first, slicing `-2` to `-1` returns a clean two-digit booth number (instead of `"-2"`) for every single entry.

=== step === quiz
## Predict the slice

What does `str_sub("Raw Honey", 5, 9)` return?

::predict {"correct":3, "gate":true, "code":"str_sub(\"Raw Honey\", 5, 9)", "ok":"Exact. Positions 1 to 3 are \"Raw\", position 4 is the space, and positions 5 to 9 are \"Honey\".", "no":"Count from 1 including the space between \"Raw\" and \"Honey\", and remember both endpoints are included."}
- "Raw "
- " Honey"
- "Honey"
- "Hone"
::hint Character 4 is the space between the two words, so character 5 is `"H"`.
::hint Both position 5 and position 9 are included in the slice.

=== step === concept
## Glue strings together with str_c()

Finally, `str_c()` builds new strings by combining pieces. By default it pastes inputs with no separator (`""`), and single-value labels like `"Zone "` repeat across all 6 stalls (recycling).

Two optional arguments do completely different jobs:

- `sep` glues **multiple inputs side by side**, returning one string per stall.
- `collapse` glues **all elements of one vector** into a single summary string.

In the last line below, `sort()` puts the unique category names in alphabetical order before `collapse = ", "` joins them into one readable list.

```r
# Build per-stall labels side by side and a single summary list with collapse
library(stringr)

zones <- c("N", "N", "S", "E", "S", "W")
nums <- c("01", "04", "02", "11", "09", "03")
market_cats <- c("Produce", "Baked Goods", "Raw Honey", "Flowers", "Produce")

str_c("Zone ", zones, ", Booth ", nums)
#> [1] "Zone N, Booth 01" "Zone N, Booth 04" "Zone S, Booth 02" "Zone E, Booth 11"
#> [5] "Zone S, Booth 09" "Zone W, Booth 03"
str_c(zones, nums, sep = "-")
#> [1] "N-01" "N-04" "S-02" "E-11" "S-09" "W-03"
str_c(sort(unique(market_cats)), collapse = ", ")
#> [1] "Baked Goods, Flowers, Produce, Raw Honey"
```

The first two calls each return **6** per-stall strings (matching the length of `zones` and `nums`), whereas `collapse = ", "` returns **1** single summary string: `"Baked Goods, Flowers, Produce, Raw Honey"`. Keep that distinction handy: `sep` works **across** inputs, and `collapse` works **down** one vector.

=== step === quiz
## Which statements about stringr are true?

Select **every** statement that is true in R.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. str_length() counts punctuation like hyphens, and str_sub() with -2 to -1 grabs the last two characters. The other two need str_replace_all() and collapse = \"-\".", "no":"Check each function carefully: how many matches does str_replace() swap, and what does sep do on a single vector?"}
- str_length("N-01") returns 4, counting the hyphen.
- str_replace("a_b_c", "_", " ") changes both underscores to spaces.
- str_sub("W-03", -2, -1) returns "03".
- str_c(c("a", "b"), sep = "-") returns the single string "a-b".
::hint `str_replace()` stops after the first match; only `str_replace_all()` swaps every match.
::hint `str_c()` needs `collapse = "-"` (not `sep = "-"`) to turn a single vector into one combined string.

=== step === concept
## Quick map of the stringr verbs

Every verb below takes the text vector first, so any combination chains cleanly with `|>`:

| Function | What it does | Market example |
|---|---|---|
| `str_trim()` | Removes outer spaces only | `str_trim("  produce ")` |
| `str_squish()` | Removes outer spaces and shrinks inner gaps | `str_squish("baked   goods")` |
| `str_to_lower()` | Converts text to lowercase | `str_to_lower("PRODUCE")` |
| `str_to_upper()` | Converts text to uppercase | `str_to_upper("raw honey")` |
| `str_to_title()` | Capitalizes each word | `str_to_title("baked goods")` |
| `str_replace()` | Replaces the first match (wrap special punctuation in `fixed()`) | `str_replace("org_raw_honey", "_", " ")` |
| `str_replace_all()` | Replaces every match (wrap special punctuation in `fixed()`) | `str_replace_all("org_raw_honey", "_", " ")` |
| `str_length()` | Counts characters inside each string | `str_length("Baked Goods")` |
| `str_detect()` | Returns TRUE/FALSE for substring match | `str_detect(booths, "S-")` |
| `str_sub()` | Slices characters by start/end position | `str_sub("N-01", -2, -1)` |
| `str_c()` | Joins inputs (`sep`) or one vector (`collapse`) | `str_c(zones, nums, sep = "-")` |

=== step === quiz
## Put the full cleaning workflow in order

Drag these four steps into the order you follow when tidying a messy text column from scratch.

::reorder {"gate":true, "prompt":"Order the text-cleaning workflow from first step to last.", "ok":"Clean sequence. Inspect first, tidy spaces and case, patch remaining literals, then slice and verify that counts collapsed properly.", "no":"Think about what you must inspect before transforming, and what check confirms your cleaning worked at the end."}
- Inspect unique raw labels and lengths to spot messy duplicates and typos
- Squish extra spaces and standardize capitalization with str_squish() and str_to_title()
- Fix remaining typos or repeated separators with str_replace() and str_replace_all()
- Slice codes with str_sub() and verify collapsed counts with table()
::hint Always look at the raw data with `unique()` or `str_length()` before changing anything.
::hint Save slicing and verifying counts with `table()` for the end, after labels and codes are consistent.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [stringr package documentation (Tidyverse)](https://stringr.tidyverse.org/)
- [R for Data Science, 2nd Edition: Strings](https://r4ds.hadley.nz/strings.html)
- [stringr function reference index](https://stringr.tidyverse.org/reference/index.html)
- [Strings with stringr cheat sheet (Posit)](https://rstudio.github.io/cheatsheets/html/strings.html)

=== step === complete
## You can tame messy text with stringr

You took a messy 10-entry farmers' market sheet and collapsed it cleanly into 4 real categories using `stringr`'s consistent `str_*()` design, where the text vector comes first so steps pipe straight through `|>`.

You cleaned whitespace and case (`str_trim()`, `str_squish()`, `str_to_lower()`, `str_to_upper()`, `str_to_title()`), and swapped one match versus every match (`str_replace()` vs `str_replace_all()`). You also caught typos and matching entries (`str_length()`, `str_detect()`), sliced codes by position (`str_sub()`), and assembled labels with `str_c()`. Next, you are ready to match flexible text patterns with regular expressions.
