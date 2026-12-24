---
title: "Strings & Dates Lesson 2: Regular Expressions in R"
description: "Write readable regular expressions with character classes, quantifiers, anchors, and doubled backslashes, then filter, extract, and clean messy text using stringr."
post_type: "LESSON"
curriculum_id: "1.5.2"
course_id: "nr-strings"
course_title: "Strings, Dates and Factors in R"
course_lesson: "2"
course_total: "4"
course_landing: "R-Foundations-Strings-Course.html"
course_prev: "Strings-with-stringr.html"
course_next: "Dates-and-Times-in-R.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "13"
catalog_blurb: "Describe text shapes with regex patterns to filter, extract, and clean."
---

=== step === cover
## Regular Expressions in R
<img src="www/lesson-scenes/Regular-Expressions-in-R.webp" alt="Three hanging kraft-tan bike-repair service tags lined up under an amber stencil frame that matches their repeating dot and bar pattern, with one plain torn note tag carrying wavy squiggles set aside below" class="lesson-scene-img">

Your city cargo-bike repair shop logs every job on a single quick line. Each repair note mixes a ticket ID, a date, a dollar price, and a status code, yet the exact digits and words change on every bike.

Exact searches like `"T-042"` or `"$38.50"` only match when you already know every character. Change one digit to `"T-118"` and a literal search misses it, even though you want every real ticket caught and plain shop memos skipped.

How do you tell R the *shape* of a ticket ID, date, or price instead of typing every possible value by hand?

=== step === concept
## Describe the Shape, Not the Exact Text

Start with five dispatch lines from the repair shop. Four describe real bike jobs, and the last one is just a memo.

```r
# Compare an exact literal search with a digit pattern on dispatch tickets
suppressPackageStartupMessages(library(stringr))

tickets <- c(
  "T-042 2026-04-03 brake pad $38.50 {OPEN}",
  "T-118 2026-04-05 chain swap $62.00 {DONE}",
  "T-009 2026-04-07 wheel true $29.00 {WAIT}",
  "T-205 2026-04-08 rear hub $114.75 {OPEN}",
  "note: spare tube arrived, no ticket yet"
)

str_detect(tickets, "T-042")
#> [1]  TRUE FALSE FALSE FALSE FALSE
str_detect(tickets, "\\d")
#> [1]  TRUE  TRUE  TRUE  TRUE FALSE
```

`suppressPackageStartupMessages(library(stringr))` loads `stringr` without printing its startup banner. You already met `str_detect()` in Lesson 1: it returns `TRUE` for each string that matches and `FALSE` otherwise.

The literal `"T-042"` catches only one job. The pattern `"\\d"` means "any single digit", so it catches all four repair lines and skips the memo. A short quoted pattern that describes what kind of characters to match is called a **regular expression** (or **regex**).

=== step === concept
## Why R Needs Two Backslashes

That doubled backslash in `"\\d"` trips up almost everyone at first. In regular expressions, a single backslash `\d` means "any digit".

Inside an R string literal, however, the backslash already has a job: it creates special characters like `\n` for a newline. To put one real backslash into the stored string for the regex engine, you escape the backslash itself by typing two: `\\`.

In the diagram below, `+` means "one or more" digits so `\d+` grabs whole numbers like `"042"` (you will practice `+` shortly under quantifiers), and the **regex engine** is the pattern matcher inside `stringr`.

<img src="www/lesson-diagrams/Regular-Expressions-in-R/r-double-backslash.svg" alt="Three-step pipeline showing you type double-backslash d plus in R, R parses the two backslashes down to one backslash d plus for the regex engine, and the regex engine matches 042 inside T-042 pad" class="lesson-diagram">

If you type `"\d+"`, R reads the string before the regex engine ever sees it and stops with an unrecognized-escape error.

=== step === concept
## Verify What R Sends With cat()

Typing `"\\d+"` in R stores one real backslash plus `d+`. You can verify what R actually hands off to the regex engine with `cat()`, which prints the raw stored characters. Notice the trailing `\n` inside `cat("\\d+\n")` is only a line break for printing, not part of the regex pattern.

```r
# Print what R actually sends to the regex engine
suppressPackageStartupMessages(library(stringr))

cat("\\d+\n")
#> \d+
str_detect("brake pad $38.50", "\\d+")
#> [1] TRUE
```

The `cat()` output confirms R sends a single backslash (`\d+`) to the regex engine. Here `str_detect("brake pad $38.50", "\\d+")` returns `TRUE` because `"$38.50"` contains digits (once you extract text and practice quantifiers, you will see `+` pull whole multi-digit numbers).

=== step === quiz
## Quick Check: What Does the Engine See?

You want the regex engine to receive `\d` (one digit) inside a `str_detect()` call. Which R string literal should you write?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. R collapses two backslashes in your code into the single backslash the regex engine needs.", "no":"Remember how R parses quotes first: one backslash tries to escape d and errors, while four backslashes send two backslashes to the engine."}
- `"\d"`
- `"\\d"`
- `"\\\\d"`
::hint Count how many backslashes survive after R converts each pair `\\` inside quotes into one `\`.
::hint `cat()` prints the exact characters passed to the regex engine.

=== step === concept
## Pull Out Matches With str_extract()

You now know `str_detect()` returns `TRUE` or `FALSE` and R needs `"\\d"` so the regex engine sees `\d`. To see the matched text itself instead of `TRUE` or `FALSE`, switch to `str_extract()`.

```r
# Compare TRUE/FALSE detection with extracting the first matched digit
suppressPackageStartupMessages(library(stringr))

tickets <- c(
  "T-042 brake",
  "T-118 chain",
  "note: spare tube"
)

str_detect(tickets, "\\d")
#> [1]  TRUE  TRUE FALSE
str_extract(tickets, "\\d")
#> [1] "0" "1" NA
```

Whereas `str_detect()` returns `TRUE` or `FALSE`, `str_extract()` returns the first matched text (here a single character, `"0"` and `"1"`) from each string, or `NA` when nothing matches.

=== step === concept
## Character Classes: Matching One Kind of Character

On `"T-042 brake"`, `"\\d"` grabs `"0"`. How do you tell R to match `"T"`, `"b"`, or any single symbol instead?

| Pattern in R | Matches one... | Example match |
|---|---|---|
| `"\\d"` | digit (`0` to `9`) | `"0"` in `"T-042"` |
| `"\\w"` | word character (letter, digit, or `_`) | `"T"` in `"T-042"` |
| `"[a-z]"` | lowercase letter in that range | `"b"` in `"brake"` |
| `"."` | wildcard: almost any character (not newline) | `"T"` in `"T-042"` |

Each of those patterns is a **character class**: a slot that matches exactly **one** character from a family. You can also define a custom set inside square brackets, such as `[A-Z]` for one uppercase letter or `[0-5]` for a digit from 0 through 5.

```r
# Extract the first single character matched by each character class
suppressPackageStartupMessages(library(stringr))

tickets <- c(
  "T-042 brake",
  "T-118 chain",
  "note: spare tube",
  "$38.50"
)

str_extract(tickets, "\\d")
#> [1] "0" "1" NA  "3"
str_extract(tickets, "\\w")
#> [1] "T" "T" "n" "3"
str_extract(tickets, "[a-z]")
#> [1] "b" "c" "n" NA
str_extract(tickets, ".")
#> [1] "T" "T" "n" "$"
```

On `"T-042 brake"`, `"[a-z]"` returns `"b"` because `"T"` is uppercase and `"-"` and digits are skipped. On `"note: spare tube"`, `"\\d"` returns `NA` (no digit) and `"[a-z]"` returns `"n"`.

Look at `"$38.50"` to see how `"."` differs from `"\\w"`: `"\\w"` skips `"$"` and returns `"3"` (letters, digits, or underscores only), while `"."` grabs `"$"` right away.

=== step === concept
## Escaping Metacharacters: Finding a Real Dot or Dollar Sign

Because `.` means "almost any character", searching for `"."` matches every non-empty string, even when there is no period anywhere. Similarly, `$` has a special job in regex (marking the end of a string, which every string has), so bare `"$"` also matches every line.

Compare bare `"."` and `"$"` against escaped `"\\."` and `"\\$"` on three shop lines:

```r
# Compare unescaped "." and "$" against escaped "\\." and "\\$"
suppressPackageStartupMessages(library(stringr))

tickets <- c(
  "T-042 2026-04-03 brake pad $38.50 {OPEN}",
  "T-118 2026-04-05 chain swap $62.00 {DONE}",
  "note: spare tube arrived, no ticket yet"
)

str_detect(tickets, ".")
#> [1] TRUE TRUE TRUE
str_detect(tickets, "$")
#> [1] TRUE TRUE TRUE
str_detect(tickets, "\\.")
#> [1]  TRUE  TRUE FALSE
str_detect(tickets, "\\$")
#> [1]  TRUE  TRUE FALSE
```

Without escaping, both `"."` and `"$"` falsely flag the memo line too. Putting two backslashes in front (`"\\."` and `"\\$"`) tells R to match only a literal period or dollar sign, so only the two priced jobs return `TRUE`.

Characters with special regex jobs are called **metacharacters**. Beyond `.` and `\` (and the `[` `]` brackets you just saw), symbols like `+`, `*`, `?`, `{`, `}`, `^`, and `$` also have special roles in regex patterns (you will practice the rest next).

Prefix punctuation metacharacters like `.` or `$` with `\\` in R whenever you want to match them literally.

=== step === quiz
## Quick Check: Match Each Token to Its Job

Pair each R regex pattern with what a single copy of it matches.

::match {"gate":true, "prompt":"Match each pattern in R quotes to its meaning.", "pairs":[["\"\\\\d\"","One digit from 0 to 9"],["\"[A-Z]\"","One uppercase letter"],["\"\\\\.\"","One literal period"],["\".\"","Almost any single character"]], "ok":"All four matched. Escaping the dot turns the wildcard back into a plain period.", "no":"Look closely at the backslashes: a bare dot is a wildcard, while a doubled backslash before a dot means a literal period."}
::hint Compare the unescaped dot against the escaped dot.
::hint Square brackets list an allowed set of single characters.

=== step === concept
## Quantifiers: Multi-Digit and Exact Runs

Right now `"\\d"` stops after one digit, pulling `"0"` instead of `"042"`. A **quantifier** sits right after a character or class and states how many times it may repeat.

| Quantifier | Meaning | R example | Sample match |
|---|---|---|---|
| `+` | 1 or more | `"\\d+"` | `"042"`, `"42"` |
| `{n}` | exactly `n` | `"\\d{3}"` | `"042"` (skips `"42"`) |

Compare `"\\d+"` with `"\\d{3}"` on five dispatch IDs, including a two-digit typo (`"T-42"`):

```r
# Compare one-or-more (+) against an exact count ({3}) on dispatch IDs
suppressPackageStartupMessages(library(stringr))

ids <- c("T-042", "T118", "T--009", "T-42", "note")

str_extract(ids, "\\d+")
#> [1] "042" "118" "009" "42"  NA
str_extract(ids, "\\d{3}")
#> [1] "042" "118" "009" NA    NA
```

`"\\d+"` grabs `"42"` from `"T-42"`, whereas `"\\d{3}"` requires three digits in a row and returns `NA` for `"T-42"`.

=== step === concept
## Optional Repeats: Matching With * and ?

Placing tokens side by side matches them in sequence: for example, `"T-\\d{3}"` looks for a literal `T`, then `-`, then three digits. Two more quantifiers let a token appear zero times:

| Quantifier | Meaning | R example | Sample match |
|---|---|---|---|
| `*` | 0 or more | `"T-*\\d{3}"` | `"T118"`, `"T-042"`, `"T--009"` |
| `?` | 0 or 1 (optional) | `"T-?\\d{3}"` | `"T118"`, `"T-042"` (skips `"T--009"`) |

Note that `*` and `?` apply only to the single character right before them (here the hyphen `-`, not `T-`). Compare them on the same five IDs, including a missing hyphen (`"T118"`) and a double hyphen (`"T--009"`):

```r
# Compare zero-or-more (*) against optional zero-or-one (?) on hyphens
suppressPackageStartupMessages(library(stringr))

ids <- c("T-042", "T118", "T--009", "T-42", "note")

str_extract(ids, "T-*\\d{3}")
#> [1] "T-042"  "T118"   "T--009" NA       NA
str_extract(ids, "T-?\\d{3}")
#> [1] "T-042" "T118"  NA      NA      NA
```

`"T-?\\d{3}"` accepts zero or one hyphen, so it catches `"T-042"` and `"T118"` while rejecting the double-hyphen `"T--009"`. `"T-*\\d{3}"` accepts any number of hyphens, including zero, one, or two.

=== step === quiz
## Quick Check: Pick the Right Quantifier

You want a pattern that matches `"T-042"` and `"T118"`, rejects `"T--009"` (two hyphens), and rejects `"T-42"` (only two digits). Which R pattern fits?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact. ? allows 0 or 1 hyphen (blocking T--009), and {3} requires exactly 3 digits (blocking T-42).", "no":"Check both rules: ? limits the hyphen to 0 or 1 (unlike the star quantifier), and {3} requires exactly 3 digits (unlike +)."}
- `"T-*\\d{3}"`
- `"T-?\\d{3}"`
- `"T-?\\d+"`
::hint Use `?` so two hyphens (`"--"`) do not pass, and `{3}` so two digits (`"42"`) do not pass.

=== step === concept
## Anchors: Pinning Matches to the Start

Sometimes a pattern appears in the wrong place. A follow-up note like `"recheck T-009 {OPEN} today"` mentions a ticket ID in the middle of the line instead of at the beginning.

**Anchors** match a position rather than a character:

- `^` pins the match to the **start** of the string.
- `$` pins the match to the **end** of the string.

Put `^` at the start of a pattern to require a match at the beginning (and remember `"\\$"` when you want a literal dollar sign rather than the end anchor).

```r
# Compare an unanchored ticket pattern with a start-anchored (^) pattern
suppressPackageStartupMessages(library(stringr))

notes <- c(
  "T-042 brake pad {OPEN}",
  "T118 chain swap {DONE}",
  "recheck T-009 {OPEN} today",
  "note: spare tube arrived"
)

str_extract(notes, "T-?\\d{3}")
#> [1] "T-042" "T118"  "T-009" NA
str_extract(notes, "^T-?\\d{3}")
#> [1] "T-042" "T118"  NA      NA
```

Unanchored `"T-?\\d{3}"` grabbed `"T-009"` from the middle of line 3. Adding `^` ignores mid-line mentions and returns only true leading ticket IDs.

=== step === concept
## End Anchors and Literal Curly Braces

Now look at the status tag in `"recheck T-009 {OPEN} today"`: it sits before `"today"` instead of at the end of the line. To match a literal tag like `{OPEN}` at the very end, you combine two pieces you already know.

Because curly braces normally set repeat counts like `"\\d{3}"`, escape them as `"\\{"` and `"\\}"` to match literal braces. Putting `[A-Z]+` (one or more uppercase letters) inside them gives `"\\{[A-Z]+\\}"`, and adding `$` pins that tag to the end of the string.

<img src="www/lesson-diagrams/Regular-Expressions-in-R/pattern-anatomy.svg" alt="Two-row token breakdown showing start-anchored ticket ID caret T dash question mark double-backslash d curly 3 matching T118 at the start, and end-anchored status tag double-backslash open-brace A-Z plus double-backslash close-brace dollar matching curly-brace DONE at the end" class="lesson-diagram">

```r
# Match literal curly-brace status tags anywhere vs only at the end ($)
suppressPackageStartupMessages(library(stringr))

notes <- c(
  "T-042 brake pad {OPEN}",
  "T118 chain swap {DONE}",
  "recheck T-009 {OPEN} today",
  "note: spare tube arrived"
)

str_extract(notes, "\\{[A-Z]+\\}")
#> [1] "{OPEN}" "{DONE}" "{OPEN}" NA
str_extract(notes, "\\{[A-Z]+\\}$")
#> [1] "{OPEN}" "{DONE}" NA       NA
```

Without `$`, `"\\{[A-Z]+\\}"` matches `{OPEN}` inside line 3 too. Adding `$` keeps only status tags sitting at the very end of the string.

=== step === quiz
## Predict the Match

Before running this line, predict what `str_extract()` returns for all three elements.

::predict {"correct":2, "gate":true, "code":"str_extract(c(\"T-42\", \"T-042\", \"ref T-118\"), \"^T-?\\\\d{3}\")", "ok":"Spot on. The first item has only two digits, the second matches completely at the start, and the third fails the start anchor because of ref.", "no":"Check both rules: {3} requires exactly three digits, and the caret requires T to sit at the very first character."}
- `c("T-42", "T-042", "T-118")`
- `c(NA, "T-042", NA)`
- `c(NA, "T-042", "T-118")`
::hint Does `"T-42"` satisfy `\\d{3}`?
::hint Does `"ref T-118"` start with `T`?

=== step === widget
## Explore Five Patterns on One Dispatch Line

Switch between the five patterns below to see how character classes, escapes, and quantifiers slice up one bike-shop note that also holds a missing-hyphen backup ticket (`T118`) and a second price.

::widget regex-highlight {"text": "T-042 2026-04-03 brake-pad $38.50 {OPEN} backup T118 $29.00 {DONE}", "patterns": [{"src": "\\d+", "label": "Digits"}, {"src": "T-?\\d{3}", "label": "Ticket ID"}, {"src": "\\d{4}-\\d{2}-\\d{2}", "label": "Date"}, {"src": "\\$\\d+\\.\\d{2}", "label": "Price"}, {"src": "\\{[A-Z]+\\}", "label": "Status"}]}

Notice how `"\\d+"` chops dates and prices into separate number chunks, while whole-field patterns grab each piece at once:

- `"\\d{4}-\\d{2}-\\d{2}"` matches 4 digits, a hyphen, 2 digits, a hyphen, and 2 digits.
- `"\\$\\d+\\.\\d{2}"` matches a literal `$`, one or more digits, a literal `.`, and 2 digits.

Pressing **Run it in R** runs base R's `regmatches(x, gregexpr(...))` to pull out every match on the line using the doubled backslashes R needs (no need to memorize that base R syntax; `stringr`'s cleaner version comes right after the next quick check).

=== step === quiz
## Quick Check: Which Tickets Match?

When you combine `^` at the start and `$` at the end, the entire string from first character to last must match the pattern.

Which strings return `TRUE` for `str_detect(x, "^T-?\\d{3}$")`? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. Both T-042 and T118 start with T, have zero or one hyphen, have exactly three digits, and end right there.", "no":"Remember both anchors and the exact count: no extra words are allowed after the digits, and there must be exactly three digits."}
- `"T-042"`
- `"T118"`
- `"T-042 brake"`
- `"T-42"`
::hint Because of `?`, the hyphen between `T` and the digits is optional.
::hint Check both the digit count `{3}` and the end anchor `$`.

=== step === concept
## One Match vs Every Match: str_extract() and str_extract_all()

In the earlier code examples, every line had at most one price. When a dispatch line lists both parts and labor, `str_extract()` returns only the first match. To capture *every* match on each line, use `str_extract_all()`.

```r
# First match (character vector) vs every match (list)
suppressPackageStartupMessages(library(stringr))

followups <- c(
  "T-042 parts $38.50 labor $15.00 {OPEN}",
  "T-118 chain swap $62.00 {DONE}",
  "note: shop closed"
)

str_extract(followups, "\\$\\d+\\.\\d{2}")
#> [1] "$38.50" "$62.00" NA
str_extract_all(followups, "\\$\\d+\\.\\d{2}")
#> [[1]]
#> [1] "$38.50" "$15.00"
#>
#> [[2]]
#> [1] "$62.00"
#>
#> [[3]]
#> character(0)
```

Notice the different return types:

- `str_extract()` always returns a character vector the same length as the input (taking only `"$38.50"` from line 1), using `NA` when a line has no match.
- `str_extract_all()` returns a list with one character vector per input line (keeping both `"$38.50"` and `"$15.00"` from line 1), using an empty `character(0)` when a line has no match.

=== step === quiz
## Quick Check: Choose the Right stringr Verb

Pick the function that matches each job and return shape.

::fill-blank {"gate":true, "prompt":"Use ___ for a TRUE/FALSE filter, ___ for the first match as a character vector, and ___ for every match as a list.", "blanks":["str_detect","str_extract","str_extract_all"], "bank":["str_detect","str_extract","str_extract_all","str_replace_all","str_sub"], "ok":"Exactly right: detect filters with logical values, extract keeps the first match per string, and extract_all keeps every match inside a list.", "no":"Match each verb to its output shape: logical vector, first-match character vector, or list of all matches."}
::hint One verb answers yes or no for every line.
::hint The verb ending in `_all` handles lines with two or more prices.

=== step === concept
## Cleaning Variable Text with str_replace_all()

With literal text, `str_replace_all()` swaps one fixed substring at a time. With a regex pattern, a single call can scrub every matching price or tag across the whole log, even when each match contains different digits or words.

```r
# Redact prices and remove curly-brace status tags in one pass each
suppressPackageStartupMessages(library(stringr))

tickets <- c(
  "T-042 brake pad $38.50 {OPEN}",
  "T-205 rear hub $114.75 and cable $9.25 {OPEN}",
  "note: spare tube arrived"
)

str_replace_all(tickets, "\\$\\d+\\.\\d{2}", "[PRICE]")
#> [1] "T-042 brake pad [PRICE] {OPEN}"
#> [2] "T-205 rear hub [PRICE] and cable [PRICE] {OPEN}"
#> [3] "note: spare tube arrived"
str_replace_all(tickets, "\\{[A-Z]+\\}", "") |> str_squish()
#> [1] "T-042 brake pad $38.50"
#> [2] "T-205 rear hub $114.75 and cable $9.25"
#> [3] "note: spare tube arrived"
```

Line 2 held two different prices (`$114.75` and `$9.25`), and `str_replace_all()` caught both in one sweep while leaving line 3 untouched. Notice that the replacement `"[PRICE]"` is plain literal text rather than a regex pattern, so its square brackets do not need `\\` escaping. Piping into `str_squish()` trims the leftover trailing space after removing `{OPEN}`.

=== step === tryit
## Your Turn: Flag Tickets and Extract Dates

Complete the two `____` blanks below:

- Save `has_ticket` using `str_detect()` to flag lines that **start** with `T`, an optional hyphen `-`, and **exactly 3 digits** (remember `"T118"` has no hyphen, and `"recheck T-009"` does not start with `T`).
- Save `dates` using `str_extract()` to pull out the `YYYY-MM-DD` date from each line.

```r
# Flag lines starting with a ticket ID and extract each YYYY-MM-DD date
suppressPackageStartupMessages(library(stringr))

log_lines <- c(
  "T-042 2026-04-03 brake pad $38.50 {OPEN}",
  "T118 2026-04-05 chain swap $62.00 {DONE}",
  "recheck T-009 2026-04-07 wheel true $29.00 {WAIT}",
  "note: spare tubes arrived, no ticket yet"
)

has_ticket <- str_detect(log_lines, ____)
dates <- str_extract(log_lines, ____)

has_ticket
dates
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*has_ticket[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*has_ticket[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dates[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*dates[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*has_ticket[ \\t]*(?:<-|=)[ \\t]*(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?log_lines[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"\\^T-\\?(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{3\\}\"|'\\^T-\\?(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{3\\}')[ \\t]*[)]|[(][ \\t]*(?:(?:stringr::)?str_detect[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?log_lines[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"\\^T-\\?(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{3\\}\"|'\\^T-\\?(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{3\\}')[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dates[ \\t]*(?:<-|=)[ \\t]*(?:(?:stringr::)?str_extract[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?log_lines[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{4\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}\"|'(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{4\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}')[ \\t]*[)]|[(][ \\t]*(?:(?:stringr::)?str_extract[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?log_lines[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{4\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}\"|'(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{4\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}-(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}')[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean work! has_ticket returns TRUE, TRUE, FALSE, FALSE and dates pulls out all three ISO dates plus NA for the memo.", "no":"Check both patterns: start-anchor the ticket ID with a caret, make the hyphen optional with a question mark, use exact counts {3}, {4}, {2}, and double every backslash before d."}
::hint Ticket IDs start with `^T-?` followed by 3 digits: `"^T-?\\d{3}"`.
::hint A `YYYY-MM-DD` date has 4 digits, hyphen, 2 digits, hyphen, 2 digits: `"\\d{4}-\\d{2}-\\d{2}"`.
::solution
```r
# Flag lines starting with a ticket ID and extract each YYYY-MM-DD date
suppressPackageStartupMessages(library(stringr))

log_lines <- c(
  "T-042 2026-04-03 brake pad $38.50 {OPEN}",
  "T118 2026-04-05 chain swap $62.00 {DONE}",
  "recheck T-009 2026-04-07 wheel true $29.00 {WAIT}",
  "note: spare tubes arrived, no ticket yet"
)

has_ticket <- str_detect(log_lines, "^T-?\\d{3}")
dates <- str_extract(log_lines, "\\d{4}-\\d{2}-\\d{2}")

has_ticket
#> [1]  TRUE  TRUE FALSE FALSE
dates
#> [1] "2026-04-03" "2026-04-05" "2026-04-07" NA
```

=== step === concept
## Putting It Together: One Cleaning Recipe

Every token from this lesson fits on one short card. Keep it handy as you combine filtering, extracting, and cleaning.

| Group | Tokens in R | Job |
|---|---|---|
| Classes | `"\\d"`, `"\\w"`, `"[A-Z]"`, `"."` | Match one digit, word char, uppercase letter, or wildcard |
| Escapes | `"\\."`, `"\\$"`, `"\\{"`, `"\\}"` | Match literal dot, dollar sign, or curly braces |
| Quantifiers | `+`, `*`, `?`, `{n}` | 1+, 0+, 0 or 1, or exactly `n` repeats |
| Anchors | `^`, `$` | Pin match to start or end of string |

Here all three `stringr` workflows run together on one tiny dispatch log:

```r
# Combine filtering, extracting, and cleaning on one dispatch log
suppressPackageStartupMessages(library(stringr))

raw_log <- c(
  "T-042 2026-04-03 brake pad $38.50 {OPEN}",
  "T118 2026-04-05 chain swap $62.00 {DONE}",
  "note: spare tube arrived"
)

open_or_done <- raw_log[str_detect(raw_log, "^T-?\\d{3}")]
str_extract(open_or_done, "\\{[A-Z]+\\}$")
#> [1] "{OPEN}" "{DONE}"
str_replace_all(open_or_done, "^T-?\\d{3} ", "") |> str_replace_all("\\{[A-Z]+\\}$", "") |> str_squish()
#> [1] "2026-04-03 brake pad $38.50"  "2026-04-05 chain swap $62.00"
```

First, `open_or_done` keeps only the two ticket lines and drops the memo. Next, `str_extract()` pulls `"{OPEN}"` and `"{DONE}"`, and the chained `str_replace_all() |> str_squish()` strips the ticket ID and status tag, leaving just date, job, and price.

=== step === tryit
## Your Turn: Redact Every Dollar Price

Before posting `board_notes` on a public shop screen, replace every dollar price (a literal `$`, one or more digits, a literal `.`, and two digits) with `"[PRICE]"` and save the result to `public_notes`.

Notice line 2 contains two different prices, and line 3 contains none.

```r
# Replace every dollar price ($digits.digits) with "[PRICE]"
suppressPackageStartupMessages(library(stringr))

board_notes <- c(
  "T-042 brake pad $38.50 {OPEN}",
  "T-205 rear hub $114.75 and cable $9.25 {OPEN}",
  "T-118 chain swap {DONE}"
)

public_notes <- str_replace_all(board_notes, ____, "[PRICE]")
public_notes
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*public_notes[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*public_notes[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*public_notes[ \\t]*(?:<-|=)[ \\t]*(?:(?:stringr::)?str_replace_all[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?board_notes[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"\\\\\\\\\\$(?:\\\\\\\\d|\\x5B0-9\\x5D)\\+\\\\\\\\\\.(?:(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}|(?:\\\\\\\\d|\\x5B0-9\\x5D)(?:\\\\\\\\d|\\x5B0-9\\x5D))\"|'\\\\\\\\\\$(?:\\\\\\\\d|\\x5B0-9\\x5D)\\+\\\\\\\\\\.(?:(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}|(?:\\\\\\\\d|\\x5B0-9\\x5D)(?:\\\\\\\\d|\\x5B0-9\\x5D))')[ \\t]*,[ \\t]*(?:replacement[ \\t]*=[ \\t]*)?(?:\"\\x5BPRICE\\x5D\"|'\\x5BPRICE\\x5D')[ \\t]*[)]|[(][ \\t]*(?:(?:stringr::)?str_replace_all[ \\t]*[(][ \\t]*(?:string[ \\t]*=[ \\t]*)?board_notes[ \\t]*,[ \\t]*(?:pattern[ \\t]*=[ \\t]*)?(?:\"\\\\\\\\\\$(?:\\\\\\\\d|\\x5B0-9\\x5D)\\+\\\\\\\\\\.(?:(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}|(?:\\\\\\\\d|\\x5B0-9\\x5D)(?:\\\\\\\\d|\\x5B0-9\\x5D))\"|'\\\\\\\\\\$(?:\\\\\\\\d|\\x5B0-9\\x5D)\\+\\\\\\\\\\.(?:(?:\\\\\\\\d|\\x5B0-9\\x5D)\\{2\\}|(?:\\\\\\\\d|\\x5B0-9\\x5D)(?:\\\\\\\\d|\\x5B0-9\\x5D))')[ \\t]*,[ \\t]*(?:replacement[ \\t]*=[ \\t]*)?(?:\"\\x5BPRICE\\x5D\"|'\\x5BPRICE\\x5D')[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nailed it! Both $114.75 and $9.25 become [PRICE], and the unpriced chain swap line stays untouched.", "no":"Make sure you escape both the dollar sign and the period with two backslashes each, use + for one or more dollar digits, and keep two digits after the dot."}
::hint Escape both `$` and `.` as `\\$` and `\\.`.
::hint The complete R string pattern is `"\\$\\d+\\.\\d{2}"`.
::solution
```r
# Replace every dollar price ($digits.digits) with "[PRICE]"
suppressPackageStartupMessages(library(stringr))

board_notes <- c(
  "T-042 brake pad $38.50 {OPEN}",
  "T-205 rear hub $114.75 and cable $9.25 {OPEN}",
  "T-118 chain swap {DONE}"
)

public_notes <- str_replace_all(board_notes, "\\$\\d+\\.\\d{2}", "[PRICE]")
public_notes
#> [1] "T-042 brake pad [PRICE] {OPEN}"
#> [2] "T-205 rear hub [PRICE] and cable [PRICE] {OPEN}"
#> [3] "T-118 chain swap {DONE}"
```

=== step === quiz
## Quick Check: Order the Pattern-Building Steps

Put these four steps in the right order for writing a reliable regex pattern in R.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last.", "ok":"That sequence keeps patterns simple and honest: start from real examples, write the raw shape, double backslashes for R, then test hits and misses.", "no":"Start by inspecting real sample strings, then draft the raw regex, convert it to an R string literal, and test it on both matching and non-matching lines."}
- Inspect 3 or 4 real examples to spot the repeating shape (`$38.50`, `$114.75`, `$9.25`).
- Draft the raw regex using classes, quantifiers, escapes, and anchors (`\$\d+\.\d{2}`).
- Double every backslash so R passes the pattern cleanly (`"\\$\\d+\\.\\d{2}"`).
- Test on both matching lines and non-matching lines with `str_detect()` or `str_extract()`.
::hint You cannot double backslashes before deciding which pattern tokens you need.
::hint Testing comes last, against lines that should match and lines that should not.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [stringr regular expressions vignette](https://stringr.tidyverse.org/articles/regular-expressions.html) - concise reference for regex syntax inside `stringr`.
- [R for Data Science (2e), Chapter 15: Regular expressions](https://r4ds.hadley.nz/regexps.html) - guided chapters on pattern basics, escaping, and string extraction.
- [stringr function reference](https://stringr.tidyverse.org/reference/index.html) - full documentation for `str_detect()`, `str_extract()`, `str_extract_all()`, and `str_replace_all()`.
- [R documentation: regular expressions in R](https://stat.ethz.ch/R-manual/R-devel/library/base/html/regex.html) - base R details on character classes, quantifiers, and escaping.

=== step === complete
## You Can Read and Write Core Regex in R

You can now describe the shape of messy text using character classes (`\\d`, `\\w`, `[A-Z]`, `.`), quantifiers (`+`, `*`, `?`, `{n}`), anchors (`^`, `$`), and doubled-backslash escapes (`"\\d+"`, `"\\."`, `"\\$"`). You also practiced turning those patterns into working filters, extractions, and cleanups with `str_detect()`, `str_extract()`, `str_extract_all()`, and `str_replace_all()`.

In Lesson 3, you will take extracted date text like `"2026-04-03"` and turn it into real calendar dates you can sort, subtract, and summarize with `lubridate`.
