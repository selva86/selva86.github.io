---
title: "R Foundations Lesson 4: Missing and Special Values"
description: "Represent unknown data honestly with NA, avoid == NA and zero-filling traps, summarize safely with na.rm = TRUE, and tell NA, NaN, Inf, and NULL apart."
catalog_blurb: "Handle missing values safely and distinguish R's four special values."
post_type: "LESSON"
curriculum_id: "1.1.4"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-basics"
course_title: "R Foundations: The Basics"
course_lesson: "4"
course_total: "5"
course_landing: "R-Foundations-Basics-Course.html"
course_prev: "Operators-Recycling-and-Coercion.html"
course_next: "Install-and-Load-Packages.html"
target_minutes: "12"
---

=== step === cover
## Missing and Special Values
<img src="www/lesson-scenes/Missing-and-Special-Values.svg" alt="Flat vector illustration of a wooden bike-count clipboard with five filled bars and one dashed missing slot beside a roadside sensor box and a bicycle wheel" class="lesson-scene-img">

You track daily eastbound bicycle crossings on Cedar Street Bridge for a six-day Monday-to-Saturday bike-lane review. Across five working days (Monday, Tuesday, Thursday, Friday, and Saturday), the magnetic loop sensor logs 412, 388, 425, 460, and 315 cyclists, adding up to 2,000 riders, or 400 riders a day.

On Wednesday, morning repaving cut power to the sensor, so nobody recorded how many cyclists crossed. If you type a zero in place of Wednesday's gap, the 6-day average drops from 400 down to 333.3, making a busy bridge look like it lost a sixth of its traffic. Yet when you use R's placeholder for unknown data (`NA`) and call `mean()`, R prints `NA` instead of `400`.

How do you represent missing readings honestly, count and skip them safely without distorting your average, and tell R's four special values apart?

=== step === concept
## Why Missing Does Not Mean Zero

A zero means "we measured, and nobody rode across." Wednesday's power outage is different: cyclists still rode over Cedar Street Bridge, we just lost the count. In R, you store that unknown entry with `NA` (short for **not available**), written in capital letters with no quotes.

```r
# Store six daily bike counts with NA for Wednesday's outage
rides <- c(412, 388, NA, 425, 460, 315)
length(rides)
#> [1] 6
mean(c(412, 388, 0, 425, 460, 315))
#> [1] 333.3333
```

`length(rides)` prints `6` because `NA` reserves Wednesday's slot inside the six-day log. By contrast, plugging `0` into Wednesday's slot prints `333.3333`: the distorted six-day mean from Slide 1 that makes a busy bridge look quieter than it was.

=== step === concept
## What NA Looks Like Under the Hood

Knowing that `NA` reserves a slot without acting like zero raises a quiet question: what data type does R actually store when you type `NA`?

```r
# Inspect the type of NA, a numeric vector holding NA, and quoted "NA"
rides <- c(412, 388, NA, 425, 460, 315)
typeof(NA)
#> [1] "logical"
typeof(rides)
#> [1] "double"
typeof("NA")
#> [1] "character"
```

Notice two quiet rules in the output above:

- `typeof(NA)` is `"logical"`, which sits at the bottom of R's coercion ladder, so placing `NA` into a numeric vector leaves `typeof(rides)` as `"double"` instead of turning your numbers into text or logical values.
- Quoting `"NA"` turns it into plain text (`"character"`) instead of a missing-value marker.

=== step === quiz
## Predict: Adding an Unknown Value

Suppose Monday's count is `412` and Wednesday's count is `NA`. What do you expect R to return when you add them together?

::predict {"correct":2, "gate":true, "code":"412 + NA", "ok":"Yes. If one piece of a sum is unknown, R refuses to guess and returns NA.", "no":"Think about Wednesday: if you do not know how many riders crossed on Wednesday, you cannot know the two-day total."}
- `412`
- `NA`
- `0`
::hint Ask yourself: can you know the exact sum of Monday and Wednesday if Wednesday was never recorded?

=== step === concept
## One Unknown Spreads Through Calculations

R treats `NA` as contagious for a simple reason: arithmetic cannot produce a definite answer from an unknown input. Adding `412 + NA` yields `NA`, and calling `sum()` or `mean()` on a vector that contains even one `NA` returns `NA`.

The same rule breaks the `==` test most beginners try first. Comparing `rides == NA` does not tell you which day failed; every single entry returns `NA`.

```r
# See how NA spreads through arithmetic, summaries, and ==
rides <- c(412, 388, NA, 425, 460, 315)
412 + NA
#> [1] NA
sum(rides)
#> [1] NA
mean(rides)
#> [1] NA
rides == NA
#> [1] NA NA NA NA NA NA
NA == NA
#> [1] NA
```

Look at that last line: even `NA == NA` returns `NA`, not `TRUE`. That is why checking for missing values needs its own dedicated function rather than `==`.

=== step === quiz
## Why NA == NA Returns NA

Suppose both Tuesday's sensor and Wednesday's sensor lost power and stored `NA`. Why does R return `NA` instead of `TRUE` for `NA == NA`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Two missing logs could hide completely different real counts, so R cannot tell whether they match.", "no":"NA stands for an unknown value, not a fixed code or label. Compare two unknown numbers: do you know if they are equal?"}
- R compares both entries as text, so two matching letters would return TRUE only in quotes.
- Two unknown values could be completely different real counts, so equality itself is unknown.
- R converts NA to zero on the left and keeps NA on the right.
::hint Imagine Tuesday had 390 riders and Wednesday had 440 riders, and both sensors went dark before saving.

=== step === concept
## Finding and Counting Missing Entries

To ask "is this entry unknown?" without triggering `NA` contagion, use `is.na()`. It scans every slot in a vector and returns a clean logical vector of `TRUE` and `FALSE` values.

Because logical `TRUE` counts as `1` and `FALSE` counts as `0`, you can pass `is.na(rides)` directly into `sum()` to count missing entries, or into `mean()` to get the share of entries that are missing. Putting `!` (R's logical NOT operator, which flips `TRUE` to `FALSE` and `FALSE` to `TRUE`) in front asks the opposite question.

```r
# Flag, count, and measure the share of missing bridge readings
rides <- c(412, 388, NA, 425, 460, 315)
is.na(rides)
#> [1] FALSE FALSE  TRUE FALSE FALSE FALSE
sum(is.na(rides))
#> [1] 1
mean(is.na(rides))
#> [1] 0.1666667
sum(!is.na(rides))
#> [1] 5
```

In `is.na(rides)`, the single `TRUE` marks slot `3` (Wednesday's outage), and `1 / 6` equals `0.1666667`, so about 16.7% of Cedar Street Bridge's six-day log is missing. Wrapping `!is.na(rides)` in `sum()` flips the flags to count observed days instead (`5` working readings out of `6`).

=== step === tryit
## Practice: Count Missing Readings on a Path

A second sensor along Oak Park Path logged six days, and two days dropped out. Complete the two blanks below:

- Store the count of `NA` entries in `missing_count` using `sum()` and `is.na()`.
- Store the proportion of `NA` entries in `missing_share` using `mean()` and `is.na()` (or by dividing `missing_count` by `length(path_rides)`).

```r
# Count missing readings and compute their share on Oak Park Path
path_rides <- c(210, NA, 195, 240, NA, 205)
missing_count <- ____
missing_share <- ____
missing_count
missing_share
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*____)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:missing_count[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*missing_count[ \\t]*(?:<-|=)(?![=])|missing_share[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*missing_share[ \\t]*(?:<-|=)(?![=])|missing_share[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bmissing_count\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*missing_count[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*missing_count[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*missing_share[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)]|(?:missing_count|(?:base::)?sum[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*path_rides[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)]|(?:missing_count|(?:base::)?sum[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*path_rides[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?length[ \\t]*[(][ \\t]*path_rides[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You flagged 2 missing readings out of 6, a missing share of 0.3333333.", "no":"Use is.na(path_rides) inside sum() for missing_count and inside mean() (or divide by length(path_rides)) for missing_share, and replace both ____ blanks."}
::hint Call `is.na(path_rides)` first, then wrap that logical vector in `sum()` to count the `TRUE` entries.
::hint Wrap the same `is.na(path_rides)` call in `mean()` to compute the share of missing days.
::solution
```r
# Count missing readings and compute their share on Oak Park Path
path_rides <- c(210, NA, 195, 240, NA, 205)
missing_count <- sum(is.na(path_rides))
missing_share <- mean(is.na(path_rides))
missing_count
missing_share
```

=== step === concept
## Skipping Missing Values with na.rm = TRUE

Now that you can count missing days, return to Cedar Street Bridge to total and average rides without letting Wednesday's gap poison the result.

By default, `sum()` and `mean()` use `na.rm = FALSE`, which is why a single `NA` spreads to the result. To opt in to skipping gaps, pass `na.rm = TRUE` (short for **NA remove**). R drops the missing entries before adding and before counting the denominator.

That denominator is the key detail: `mean(rides, na.rm = TRUE)` divides `2000` by **5** observed days, not `6`.

<img src="www/lesson-diagrams/Missing-and-Special-Values/na-propagation-vs-narm.svg" alt="Diagram comparing three ways mean() treats Wednesday's missing bike count: default na.rm = FALSE spreads NA to the result, na.rm = TRUE averages the 5 observed days to 400, and replacing NA with 0 divides 2000 by 6 to get 333.3" class="lesson-diagram">

```r
# Skip Wednesday's NA in sum() and mean()
rides <- c(412, 388, NA, 425, 460, 315)
sum(rides, na.rm = TRUE)
#> [1] 2000
mean(rides, na.rm = TRUE)
#> [1] 400
```

Here `2000` is the total across the observed days, and `400` is the daily mean across those `5` observed days (not all `6` slots).

=== step === concept
## Dropping Gaps with na.omit() and Checking the Count

If you want a copy of the vector with `NA` entries already stripped out, use `na.omit()`. It returns only the recorded values, and wrapping it in `length()` tells you how many working readings stayed.

```r
# Return a cleaned vector without NA and count remaining days
rides <- c(412, 388, NA, 425, 460, 315)
length(na.omit(rides))
#> [1] 5
na.omit(rides)
#> [1] 412 388 425 460 315
#> attr(,"na.action")
#> [1] 3
#> attr(,"class")
#> [1] "omit"
```

`length(na.omit(rides))` returns `5`, and `na.omit(rides)` keeps the five recorded counts (`412`, `388`, `425`, `460`, `315`). The extra `attr(,"na.action")` (`3`) and `attr(,"class")` (`"omit"`) lines are just harmless notes R attaches to remember which slot was dropped.

Always check how many days remain with `sum(!is.na(rides))` or `length(na.omit(rides))` before quoting an average. Skipping one random outage out of six is very different from skipping five days out of six.

=== step === widget
## Compare the Three Summary Choices

Now compare all three summary choices for Wednesday's outage side by side: keeping `NA` (default), skipping `NA` with `na.rm = TRUE` (which averages the same 5 observed days `na.omit()` keeps), and wrongly replacing `NA` with `0`.

Switch between **Raw print** and **Report table** to inspect the exact numbers side by side (`Days in Formula: 5` vs `6`, and `400.0` vs `333.3`). **Report table** formats raw `2000`, `400`, and `333.3333` cleanly into `2,000`, `400.0`, and `333.3` so the `66.7`-rider mean drop stands out clearly.

::widget styled-table {"title": "Cedar Street Bridge: 6-Day Summary Choices", "note": "Observed counts (Mon, Tue, Thu, Fri, Sat) sum to 2,000 across 5 working days. Wednesday lost power.", "cols": ["Approach", "Days in Formula", "Observed Sum", "Daily Mean"], "rows": [["Keep NA (default)", 6, "NA", "NA"], ["Skip NA (na.rm = TRUE)", 5, 2000, 400], ["Replace NA with 0 (wrong)", 6, 2000, 333.3333]], "formats": {"Days in Formula": "comma", "Observed Sum": "comma", "Daily Mean": "1dp"}}

All three rows read the same six-day log, yet replacing `NA` with `0` keeps the sum of recorded rides at `2,000` while quietly pulling the daily mean down by `66.7` riders a day.

=== step === quiz
## Estimate the Mean After Removing NA

Check the denominator rule on a smaller four-day vector. Slide to the value R returns when `na.rm = TRUE` removes the missing entry.

::slider-guess {"gate":true, "min":0, "max":300, "step":10, "start":100, "answer":200, "tol":10, "label":"What does mean(c(100, NA, 200, 300), na.rm = TRUE) return?", "unit":"", "ok":"Right. Adding 100 + 200 + 300 gives 600, and na.rm = TRUE divides by 3 observed days, returning 200.", "no":"Check how many observed numbers remain after dropping NA. Divide 600 by that count, not by 4."}
::hint Sum only the recorded values first: `100 + 200 + 300`.
::hint Divide `600` by `3` observed values, not `4` total slots.

=== step === concept
## When Math Itself Breaks: NaN

`NA` is for a reading that exists but went unrecorded. Now imagine a quiet midnight window with zero bikes and zero pedestrians crossing Cedar Street Bridge, so both counters read `0`. If you compute the bike share as `0 / 0`, math itself has no defined answer.

R represents an undefined math result with `NaN` (short for **not a number**). It lives inside numeric vectors (`typeof(NaN)` is `"double"`), and it carries one classic surprise: `is.na(NaN)` returns `TRUE`, while `is.nan(NA)` returns `FALSE`.

```r
# Midnight window: 0 bikes divided by 0 total crossings yields NaN
bike_share <- 0 / 0
bike_share
#> [1] NaN
is.nan(bike_share)
#> [1] TRUE
is.na(bike_share)
#> [1] TRUE
is.nan(NA)
#> [1] FALSE
typeof(bike_share)
#> [1] "double"
```

Read that pair of checks carefully: every `NaN` counts as missing under `is.na()`, but an ordinary `NA` outage is not flagged by `is.nan()`. When you need to separate bad math from missing logs, test `is.nan()` first.

=== step === concept
## Dividing by Zero: Inf and -Inf

Not every division by zero is `0 / 0` like the midnight window. A brand-new temporary detour ramp had `0` crossings yesterday and `18` crossings today.

Dividing a nonzero number by zero overflows past any finite number, so R returns `Inf` (positive infinity) for `18 / 0` and `-Inf` (negative infinity) for any negative nonzero number divided by zero, such as `-18 / 0`.

Use `is.infinite()` to catch both `Inf` and `-Inf`. Notice that `is.na(Inf)` returns `FALSE`, because infinity is a known overflow rather than a missing value. Subtracting one infinity from another (`Inf - Inf`) is undefined again, so it drops back to `NaN`.

```r
# Detour ramp: dividing nonzero counts by a 0 baseline gives Inf or -Inf
18 / 0
#> [1] Inf
-18 / 0
#> [1] -Inf
is.infinite(c(18 / 0, -18 / 0, 18, NA, 0 / 0))
#> [1]  TRUE  TRUE FALSE FALSE FALSE
is.na(18 / 0)
#> [1] FALSE
Inf - Inf
#> [1] NaN
```

In that `is.infinite()` check, only `18 / 0` and `-18 / 0` return `TRUE`, while `18`, `NA`, and `0 / 0` return `FALSE`, and the last line confirms that `Inf - Inf` falls back to `NaN`.

In real logs, `Inf` and `-Inf` usually reveal a zero denominator in a ratio or growth rate that needs a quick look before you average it.

=== step === quiz
## Check: Which Expressions Return TRUE?

Select every expression below that evaluates to `TRUE` in R.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. is.na() catches NaN as well as NA, and is.infinite() catches both Inf and -Inf. Neither is.nan(NA) nor is.na(18 / 0) is TRUE.", "no":"Check the two boundaries: is.na() treats NaN as missing (not Inf), while is.nan() only flags undefined math (not NA)."}
- `is.na(0 / 0)`
- `is.nan(NA)`
- `is.infinite(-18 / 0)`
- `is.na(18 / 0)`
::hint Remember that `0 / 0` gives `NaN`, while `-18 / 0` gives `-Inf` and `18 / 0` gives `Inf`.
::hint `is.na()` returns `TRUE` for `NA` and `NaN`, but `FALSE` for `Inf` and `-Inf`.

=== step === concept
## Nothing at All: NULL

One more special value looks similar to `NA` on paper, yet behaves very differently: `NULL`. The city plans to install a west-side bike counter next spring, so right now that sensor does not exist at all. Writing `west_counter <- NULL` stores a truly empty object with length `0`.

That length difference creates a silent trap inside `c()`. `NA` holds one reserved slot, so `c(412, NA, 388)` has length `3`. `NULL` holds zero slots, so `c(412, NULL, 388)` quietly shrinks to length `2`.

```r
# Compare an unknown slot (NA) against an unbuilt counter (NULL)
west_counter <- NULL
length(NA)
#> [1] 1
length(west_counter)
#> [1] 0
length(c(412, NA, 388))
#> [1] 3
length(c(412, west_counter, 388))
#> [1] 2
is.na(west_counter)
#> logical(0)
is.null(west_counter)
#> [1] TRUE
```

Notice `is.na(west_counter)` returns `logical(0)` (an empty logical vector, not `TRUE` or `FALSE`). Always check specifically for `NULL` with `is.null()`.

=== step === quiz
## Match Each Situation to Its Special Value

Pair each Cedar Street Bridge situation with the special value R uses for it.

::match {"gate":true, "prompt":"Match each bridge event to the right R value.", "pairs":[["Wednesday sensor lost power","NA"],["0 bikes divided by 0 crossings","NaN"],["18 riders divided by 0 yesterday","Inf"],["West-side counter is not built yet","NULL"]], "ok":"All four matched. You know when data is unrecorded (NA), mathematically undefined (NaN), infinite (Inf), or completely absent (NULL).", "no":"Sort them by cause: lost reading is NA, 0 / 0 is NaN, nonzero / 0 is Inf, and an empty object with length 0 is NULL."}
::hint `0 / 0` has no defined number, whereas `18 / 0` overflows past any finite number.
::hint An unbuilt counter occupies zero slots, while a power outage still reserves a day's slot.

=== step === concept
## All Four Special Values Side by Side

Now that you have met each special value in the bridge log, put all four side by side to compare their meanings, lengths, types, and dedicated test functions.

<img src="www/lesson-diagrams/Missing-and-Special-Values/four-special-values.svg" alt="Four-column comparison card showing NA, NaN, Inf and -Inf, and NULL with bridge examples, length, typeof, is.na behavior, and dedicated test function" class="lesson-diagram">

```r
# Confirm the type and length of all four special values
c(typeof(NA), typeof(NaN), typeof(Inf), typeof(NULL))
#> [1] "logical" "double"  "double"  "NULL"
c(length(NA), length(NaN), length(Inf), length(NULL))
#> [1] 1 1 1 0
```

Here `typeof(NULL)` returns its own `"NULL"` type (outside the four atomic types from Lesson 2), while `NaN` and `Inf` are both numeric doubles. In the second line (`1 1 1 0`), `NULL` has length `0` (zero slots), whereas `NA`, `NaN`, and `Inf` each occupy `1` slot.

Keep one quick rule in mind: `is.na()` flags both `NA` and `NaN`, so test `is.nan()` before `is.na()` whenever you need to distinguish bad math from an unrecorded sensor reading.

=== step === tryit
## Practice: Test Four Special Values Directly

The snippet below already checks `wed_log` with `is.na()` and `detour_ratio` with `is.infinite()`. Fill in the last two blanks so each remaining special value uses its dedicated test function:

- Store the `NaN` check for `zero_ratio` in `nan_check` using `is.nan()`.
- Store the `NULL` check for `west_sensor` in `null_check` using `is.null()`.

```r
# Test each special value in the bridge log with its dedicated check
wed_log <- NA
zero_ratio <- 0 / 0
detour_ratio <- 18 / 0
west_sensor <- NULL

is.na(wed_log)
is.infinite(detour_ratio)
nan_check <- ____
null_check <- ____
nan_check
null_check
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*____)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:nan_check[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*nan_check[ \\t]*(?:<-|=)(?![=])|null_check[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*null_check[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*nan_check[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?is\\.nan[ \\t]*[(][ \\t]*(?:zero_ratio|0[ \\t]*/[ \\t]*0)[ \\t]*[)]|[(][ \\t]*(?:base::)?is\\.nan[ \\t]*[(][ \\t]*(?:zero_ratio|0[ \\t]*/[ \\t]*0)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*null_check[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?is\\.null[ \\t]*[(][ \\t]*(?:west_sensor|NULL)[ \\t]*[)]|[(][ \\t]*(?:base::)?is\\.null[ \\t]*[(][ \\t]*(?:west_sensor|NULL)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"All four dedicated checks return TRUE. You avoided using is.na() for NULL and separated NaN from ordinary NA.", "no":"Use is.nan(zero_ratio) for nan_check and is.null(west_sensor) for null_check, replacing both ____ blanks."}
::hint Call `is.nan()` with `zero_ratio` inside the parentheses, not `is.na()`.
::hint Call `is.null()` with `west_sensor` inside the parentheses, not `== NULL`.
::solution
```r
# Test each special value in the bridge log with its dedicated check
wed_log <- NA
zero_ratio <- 0 / 0
detour_ratio <- 18 / 0
west_sensor <- NULL

is.na(wed_log)
is.infinite(detour_ratio)
nan_check <- is.nan(zero_ratio)
null_check <- is.null(west_sensor)
nan_check
null_check
```

=== step === quiz
## Complete the Missing-Value Rules

Fill in the three blanks to lock down the core rules for working with missing and special values in R.

::fill-blank {"gate":true, "prompt":"Use ___ to spot unknown entries, add ___ to ignore them in mean() or sum(), and use ___ to test whether an object is NULL (empty and nonexistent).", "blanks":["is.na()","na.rm = TRUE","is.null()"], "bank":["is.na()","na.rm = TRUE","is.null()","== NA","is.nan()","is.infinite()"], "ok":"All three locked in. is.na() detects unknown entries, na.rm = TRUE skips them in summaries, and is.null() detects NULL (empty, nonexistent) objects.", "no":"Match each slot to its exact job: flag unknown values, tell sum() or mean() to drop NA, and test for NULL."}
::hint Remember why `== NA` fails: comparing against an unknown value always returns `NA`.
::hint Empty vectors like `logical(0)` also have length `0`, so use `is.null()` specifically to detect `NULL` (`is.na(NULL)` returns `logical(0)`, not `TRUE`).

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Language Definition: NA handling](https://cran.r-project.org/doc/manuals/r-release/R-lang.html#NA-handling)
- [An Introduction to R: Missing Values](https://cran.r-project.org/doc/manuals/r-release/R-intro.html#Missing-values)
- [R Base Documentation: NA (Not Available / Missing Values)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/NA.html)
- [R Base Documentation: is.finite, is.infinite, and is.nan](https://stat.ethz.ch/R-manual/R-devel/library/base/html/is.finite.html)
- [R Base Documentation: The Null Object (NULL)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/NULL.html)

=== step === complete
## You Can Handle Missing and Special Values

You now know why `NA` keeps an honest slot for unknown data without acting like zero, and why it spreads through arithmetic, `sum()`, `mean()`, and `== NA`.

You can measure missingness with `is.na()`, skip gaps safely with `na.rm = TRUE` or `na.omit()`, and tell `NA`, `NaN`, `Inf`/`-Inf`, and `NULL` apart using `is.na()`, `is.nan()`, `is.infinite()`, and `is.null()`.
