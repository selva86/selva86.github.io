---
title: "Strings & Dates Lesson 4: Factors with forcats"
catalog_blurb: "Order categories intentionally, merge duplicates, and collapse rare levels with forcats."
description: "Replace arbitrary alphabetical sorting with intentional factor levels using factor() and forcats: fct_relevel(), fct_infreq(), fct_reorder(), fct_recode(), and fct_lump_n()."
keywords: "factors in R, forcats, factor levels, fct_relevel, fct_infreq, fct_reorder, fct_recode, fct_lump_n, categorical data in R"
post_type: "LESSON"
curriculum_id: "1.5.4"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-strings"
course_title: "Strings, Dates and Factors in R"
course_lesson: "4"
course_total: "4"
course_landing: "R-Foundations-Strings-Course.html"
course_next: ""
course_prev: "Dates-and-Times-in-R.html"
target_minutes: "12"
---

=== step === cover
## Factors with forcats
<img src="www/lesson-scenes/Factors-with-forcats.webp" alt="Two minimalist bar-chart cards connected by a curved arrow: four scrambled amber and tan bars in the upper left become four neatly stepped emerald bars in the lower right" class="lesson-scene-img">

The Brookside Neighborhood Parks maintenance desk logged 25 citizen work orders this week. Each ticket carries an urgency (`"Low"`, `"Medium"`, `"High"`, `"Urgent"`) and a repair type.

On Monday morning, a quick summary puts `High` first, `Low` second, and `Medium` third instead of stepping cleanly from `Low` up to `Urgent`, purely because R sorts plain text alphabetically. Meanwhile, duplicate spellings like `"Bench"` and `"Park bench"` split one job into two bars, and three one-off fixes clutter the rest of the chart.

How do you give R the real order your categories belong in, and clean up the noisy labels, so every table and chart tells the true story?

=== step === concept
## Why plain text gets sorted the wrong way
Start with four urgency labels stored as plain text. Calling `table()` counts how many times each label appears.

```r
# Count four urgency labels stored as plain text
urgency_mini <- c("Medium", "Low", "Urgent", "High")
table(urgency_mini)
#> urgency_mini
#>   High    Low Medium Urgent
#>      1      1      1      1
```

To R, plain quoted strings have no sense of priority. It only knows the alphabet: **H** comes before **L**, **L** before **M**, and **M** before **U**.

The desk reads urgency from `"Low"` to `"Urgent"`, not from H to U. Every bar chart and summary table built from plain text inherits that alphabetical order.

=== step === quiz
## Predict the default order
R sorts plain character vectors alphabetically. What does this expression print?

::predict {"correct":1, "gate":true, "code":"sort(c(\"Small\", \"Large\", \"Medium\"))", "ok":"Right! Without an explicit order, R sorts text alphabetically: L, then M, then S.", "no":"Plain text ignores real-world size. Check the first letter of each word from A to Z."}
- `"Large" "Medium" "Small"`
- `"Small" "Medium" "Large"`
- `"Small" "Large" "Medium"`
::hint Look at the first letters: L, M, and S.
::hint In alphabetical order, L comes before M and M comes before S.

=== step === concept
## What a factor actually stores
To replace alphabetical sorting with a meaningful scale, you convert plain text into a factor.

<img src="www/lesson-diagrams/Factors-with-forcats/factor-internals.svg" alt="Diagram showing four text labels Medium, Low, Urgent, High mapped to stored integer codes 2, 1, 4, 3 and a levels lookup table numbering 1 Low, 2 Medium, 3 High, 4 Urgent" class="lesson-diagram">

```r
# Turn four labels into a factor with explicit urgency order
urgency_mini <- c("Medium", "Low", "Urgent", "High")
prio <- factor(urgency_mini, levels = c("Low", "Medium", "High", "Urgent"))
prio
#> [1] Medium Low    Urgent High
#> Levels: Low Medium High Urgent

as.integer(prio)
#> [1] 2 1 4 3

levels(prio)
#> [1] "Low"    "Medium" "High"   "Urgent"
```

A **factor** stores categorical values as integer codes paired with an ordered lookup table called its **levels**, set here with `factor()` and the `levels` argument. `as.integer(prio)` prints `2 1 4 3` because each item stores its slot in `levels(prio)`: `"Medium"` is 2, `"Low"` is 1, `"Urgent"` is 4, and `"High"` is 3.

=== step === concept
## Catch typos with explicit levels
If a value is missing from the `levels` vector, R silently replaces it with `NA` instead of adding a surprise category.

```r
# A typo missing from levels becomes NA
factor(c("Low", "Urgnt", "High"), levels = c("Low", "Medium", "High", "Urgent"))
#> [1] Low  <NA> High
#> Levels: Low Medium High Urgent
```

Position 2 prints `<NA>` because `"Urgnt"` is not in `levels`, so R refuses to invent a fifth category. Whenever a new factor introduces unexpected `NA` values, check the raw spelling against your `levels` list first.

=== step === quiz
## Check the stored integer code
Suppose `levels(prio)` is `c("Low", "Medium", "High", "Urgent")`. Slide to the integer code R stores behind `"High"`.

::slider-guess {"gate":true, "min":1, "max":4, "step":1, "start":1, "answer":3, "tol":0, "label":"Integer code for High", "unit":"", "ok":"Spot on! High is the third entry in levels(prio), so R stores the integer 3 behind it.", "no":"Count positions inside c(\"Low\", \"Medium\", \"High\", \"Urgent\"), starting at 1 for Low."}
::hint Code 1 is "Low" and code 2 is "Medium".
::hint Alphabetical order would give "High" code 1, so check its slot in the custom levels vector instead.

=== step === concept
## The full week: 25 work orders
Now scale up to all 25 tickets from Brookside Parks. Compare plain text with a factor using the desk's true urgency order.

```r
# Compare alphabetical counts to intentional urgency order
urgency_raw <- c(
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Low", "Medium", "High", "Medium",
  "Low", "High", "Urgent", "Medium", "High",
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Medium", "Low", "High", "Medium"
)

table(urgency_raw)
#> urgency_raw
#>   High    Low Medium Urgent
#>      8      5      9      3

urgency_fct <- factor(urgency_raw, levels = c("Low", "Medium", "High", "Urgent"))
table(urgency_fct)
#> urgency_fct
#>    Low Medium   High Urgent
#>      5      9      8      3
```

The numbers inside the tickets never changed. Only the order of the summary changed: `Low` (5), `Medium` (9), `High` (8), `Urgent` (3), so the crew reads routine work on the left and emergencies on the right.

=== step === concept
## Move levels easily with fct_relevel()
Once a vector or column is already a factor (for example, alphabetically ordered after importing a file), the **forcats** package lets you adjust its levels without rebuilding the whole vector. Watch how `fct_relevel()` shifts levels on the same 25 tickets:

```r
# Load forcats and shift levels with fct_relevel()
library(forcats)
urgency_raw <- c(
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Low", "Medium", "High", "Medium",
  "Low", "High", "Urgent", "Medium", "High",
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Medium", "Low", "High", "Medium"
)
urgency_alpha <- factor(urgency_raw)
levels(urgency_alpha)
#> [1] "High"   "Low"    "Medium" "Urgent"

levels(fct_relevel(urgency_alpha, "Urgent"))
#> [1] "Urgent" "High"   "Low"    "Medium"

levels(fct_relevel(urgency_alpha, "Low", "Medium", "High", "Urgent"))
#> [1] "Low"    "Medium" "High"   "Urgent"
```

Calling `factor(urgency_raw)` with no `levels` argument defaults to alphabetical order (`"High"`, `"Low"`, `"Medium"`, `"Urgent"`). Naming `"Urgent"` alone in `fct_relevel()` moves it into slot 1 while keeping the remaining levels in their previous order, and listing all four sets the complete `Low` to `Urgent` scale directly.

`fct_relevel()` also accepts a plain character vector directly and returns a factor, which keeps short scripts tidy.

=== step === widget
## See ordered urgency on a chart
The plot below uses Brookside Parks' exact 25-ticket counts. Switch between `bar` and `point` to inspect the same ordered counts two ways, then press Run to render the real chart.

In the code box, `ggplot()`, `aes()`, `geom_col()`, `geom_point()`, `expand_limits(y = 0)`, and `labs()` simply draw the bars or points from the widget's table `df`.

The key line to notice is `x = factor(urgency, levels = c("Low", "Medium", "High", "Urgent"))`, which keeps `Low` (5) on the left, `Medium` (9) peaking second, `High` (8) third, and `Urgent` (3) on the far right.

::widget chart-plotter {"data":[{"x":"Low","y":5},{"x":"Medium","y":9},{"x":"High","y":8},{"x":"Urgent","y":3}],"geoms":["bar","point"],"x":"urgency","y":"tickets","code":{"bar":"ggplot(df, aes(x = factor(urgency, levels = c(\"Low\", \"Medium\", \"High\", \"Urgent\")), y = tickets)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Urgency\", y = \"Open tickets\")","point":"ggplot(df, aes(x = factor(urgency, levels = c(\"Low\", \"Medium\", \"High\", \"Urgent\")), y = tickets)) +\n  geom_point(color = \"#1f7a55\", size = 4) +\n  expand_limits(y = 0) +\n  labs(x = \"Urgency\", y = \"Open tickets\")"}}

=== step === quiz
## Order the workflow
Put these steps in the sequence that turns raw text labels into a trustworthy urgency summary.

::reorder {"gate":true, "prompt":"Drag the four steps from first to last.", "ok":"Clean workflow! Set the levels explicitly, inspect them once, and only then build the table or chart.", "no":"Before you summarize or inspect levels, you need the raw text and an explicit level order."}
- Collect the raw character labels
- Assign explicit levels with factor() or fct_relevel()
- Check levels() to confirm Urgent sits in slot 4
- Print table() or draw the chart

=== step === tryit
## Hands-on: order the urgency levels
Complete the two blanks so `urgency_fct` orders all 25 work orders from `"Low"` to `"Urgent"`, then prints their ordered counts with `table()`.

```r
# Build a factor with urgency ordered from Low to Urgent
urgency_raw <- c(
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Low", "Medium", "High", "Medium",
  "Low", "High", "Urgent", "Medium", "High",
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Medium", "Low", "High", "Medium"
)

urgency_fct <- factor(urgency_raw, levels = ____)
table(____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*urgency_fct[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*urgency_fct[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*urgency_fct[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?factor[ \\t]*[(][ \\t\\r\\n]*(?:x[ \\t]*=[ \\t]*)?urgency_raw[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:levels[ \\t]*=[ \\t]*)?c[ \\t]*[(][ \\t\\r\\n]*(?:\"Low\"|'Low')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Medium\"|'Medium')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"High\"|'High')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Urgent\"|'Urgent')[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:forcats::)?fct_relevel[ \\t]*[(][ \\t\\r\\n]*(?:(?:base::)?factor[ \\t]*[(][ \\t\\r\\n]*urgency_raw[ \\t\\r\\n]*[)]|urgency_raw)[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Low\"|'Low')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Medium\"|'Medium')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"High\"|'High')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Urgent\"|'Urgent')[ \\t\\r\\n]*[)]|urgency_raw[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:(?:base::)?factor[ \\t]*[(][ \\t\\r\\n]*levels[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t\\r\\n]*(?:\"Low\"|'Low')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Medium\"|'Medium')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"High\"|'High')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Urgent\"|'Urgent')[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)]|(?:forcats::)?fct_relevel[ \\t]*[(][ \\t\\r\\n]*(?:\"Low\"|'Low')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Medium\"|'Medium')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"High\"|'High')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:\"Urgent\"|'Urgent')[ \\t\\r\\n]*[)]))[ \\t]*(?:;(?:[^#\\r\\n;]*;)*|(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n;]*;)*)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?table[ \\t]*[(][ \\t]*urgency_fct[ \\t]*[)]|urgency_fct[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?table[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?table[ \\t]*[(][ \\t]*urgency_fct[ \\t]*[)]|urgency_fct[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?table[ \\t]*[(][ \\t]*[)])(?:[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You turned raw text into an ordered factor and verified Low (5), Medium (9), High (8), Urgent (3).", "no":"Double-check the exact quoted order in levels = c(\"Low\", \"Medium\", \"High\", \"Urgent\"), and pass urgency_fct to table()."}
::hint First blank (levels vector): pass `c("Low", "Medium", "High", "Urgent")` with exact capitalization.
::hint Second blank (object name): pass `urgency_fct`, not `urgency_raw`, into `table()`.
::solution
```r
# Build a factor with urgency ordered from Low to Urgent
urgency_raw <- c(
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Low", "Medium", "High", "Medium",
  "Low", "High", "Urgent", "Medium", "High",
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Medium", "Low", "High", "Medium"
)

urgency_fct <- factor(urgency_raw, levels = c("Low", "Medium", "High", "Urgent"))
table(urgency_fct)
#> urgency_fct
#>    Low Medium   High Urgent
#>      5      9      8      3
```

=== step === concept
## Sort by frequency with fct_infreq()
Not every category has a built-in Low-to-High scale. When you just want the **most common** label first, `fct_infreq()` orders levels strictly from highest count to lowest count.

Notice how calling `fct_infreq()` on `urgency_fct` produces a visibly different order than the manual urgency order (`Low`, `Medium`, `High`, `Urgent`).

```r
# Order levels from most common ticket to rarest
library(forcats)
urgency_raw <- c(
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Low", "Medium", "High", "Medium",
  "Low", "High", "Urgent", "Medium", "High",
  "Medium", "Low", "High", "Medium", "Urgent",
  "High", "Medium", "Low", "High", "Medium"
)
urgency_fct <- factor(urgency_raw, levels = c("Low", "Medium", "High", "Urgent"))

table(fct_infreq(urgency_fct))
#>
#> Medium   High    Low Urgent
#>      9      8      5      3
```

`Medium` (9) jumps to the front, followed by `High` (8), `Low` (5), and `Urgent` (3). Use manual ordering (`factor()` or `fct_relevel()`) when meaning defines the order, and `fct_infreq()` when frequency does.

=== step === concept
## Sort by a numeric column with fct_reorder()
Sometimes neither meaning nor ticket count is what you want to compare. A crew supervisor planning Monday's route cares which repair takes the **most hours**.

`fct_reorder(category, value)` orders factor levels using a second numeric vector, from smallest to largest. Add `.desc = TRUE` to put the largest value first.

```r
# Order five repair types by average repair time (hours)
library(forcats)
repair_times <- data.frame(
  repair = c("Bench", "Bin", "Lamp", "Fountain", "Fence"),
  avg_hours = c(3.5, 0.5, 2.0, 4.5, 6.0)
)

# Alphabetical default
levels(factor(repair_times$repair))
#> [1] "Bench"    "Bin"      "Fence"    "Fountain" "Lamp"

# Shortest repair first
levels(fct_reorder(repair_times$repair, repair_times$avg_hours))
#> [1] "Bin"      "Lamp"     "Bench"    "Fountain" "Fence"

# Longest repair first
levels(fct_reorder(repair_times$repair, repair_times$avg_hours, .desc = TRUE))
#> [1] "Fence"    "Fountain" "Bench"    "Lamp"     "Bin"
```

The first call gives the alphabetical default (`"Bench"` through `"Lamp"`), ignoring repair time altogether. The second sorts shortest-first (`"Bin"` at 0.5 h up to `"Fence"` at 6.0 h), while adding `.desc = TRUE` flips the order so Monday's crew supervisor sees the longest repair (`"Fence"`, 6.0 h) first.

Like `fct_relevel()`, `fct_reorder()` accepts a plain character vector directly and returns a factor, so you do not have to wrap `repair_times$repair` in `factor()` first. When a raw dataset has multiple rows per category, `fct_reorder()` summarizes each group using the median by default (pass `.fun = mean` to sort by the average instead).

=== step === quiz
## Pick the right ordering function
Choose the best function from the word bank for each ordering goal.

::fill-blank {"gate":true, "prompt":"Use ___ when you know the exact manual order, ___ to sort from highest count to lowest, and ___ to sort by a separate numeric column.", "blanks":["fct_relevel()","fct_infreq()","fct_reorder()"], "bank":["fct_relevel()","fct_infreq()","fct_reorder()","sort()","table()"], "ok":"Exactly right: relevel for manual order, infreq for counts, and reorder for a numeric summary.", "no":"Match each goal to its clue: manual order, frequency (count), and reordering by another variable."}
::hint "infreq" is short for "in frequency order" (most common first).
::hint "reorder" needs a second numeric argument to sort by.

=== step === concept
## Rename and merge labels with fct_recode()
With ordering handled, now inspect the 25 repair descriptions from Brookside Parks. Real logs rarely stay clean: someone typed `"Park bench"` twice instead of `"Bench"`, and `"Light bulb"` once instead of `"Lamp"`.

```r
# Inspect the messy repair log, then merge duplicate spellings
library(forcats)
repair_raw <- c(
  "Bench", "Bin", "Lamp", "Bench", "Park bench",
  "Bin", "Fountain", "Bench", "Bin", "Light bulb",
  "Bench", "Fence", "Bin", "Lamp", "Bench",
  "Gate", "Bin", "Park bench", "Lamp", "Bench",
  "Bin", "Fountain", "Sign", "Bench", "Bin"
)

table(repair_raw)
#> repair_raw
#>      Bench        Bin      Fence   Fountain       Gate       Lamp Light bulb
#>          7          7          1          2          1          3          1
#> Park bench       Sign
#>          2          1

repair_clean <- fct_recode(
  repair_raw,
  Bench = "Park bench",
  Lamp = "Light bulb"
)
table(repair_clean)
#> repair_clean
#>    Bench      Bin    Fence Fountain     Gate     Lamp     Sign
#>        9        7        1        2        1        4        1
```

Memorize the direction in `fct_recode()`: the **new** name always goes on the **left**, and the **old** quoted value goes on the **right** (`new = "old"`). Pointing `"Park bench"` at `Bench` automatically merges their counts (7 + 2 = 9), and `"Light bulb"` merges into `Lamp` (3 + 1 = 4).

Like the ordering helpers, `fct_recode()` accepts plain text directly and returns a factor, and every label you do not mention stays untouched.

=== step === quiz
## Check how fct_recode() behaves
Select every statement that is **true** about `fct_recode()`.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"You nailed all three rules: new = \"old\", duplicate targets merge counts, and unlisted levels stay intact.", "no":"Careful on direction and unlisted levels: new goes on the left, old goes on the right, and untouched labels are kept."}
- The new label goes on the left, and the old quoted label goes on the right
- Mapping an old spelling to an existing level merges their counts
- Levels you do not list remain unchanged
- Levels you do not list are turned into NA
::hint Think back to `Bench = "Park bench"`: which spelling remained in `table(repair_clean)`?
::hint Did `"Bin"`, `"Fence"`, `"Fountain"`, `"Gate"`, or `"Sign"` disappear after `fct_recode()`?

=== step === concept
## Collapse rare categories with fct_lump_n()
After merging duplicates, seven categories remain. Four smaller ones (`"Fountain"` with 2 tickets, plus one-off `"Fence"`, `"Gate"`, and `"Sign"` at 1 each) clutter a quick executive chart and distract from the main workload.

`fct_lump_n(x, n = 3)` keeps the **3 most frequent** categories and collapses every smaller category into a single `"Other"` bucket placed at the end.

```r
# Keep the top 3 repairs and group the rest into Other
library(forcats)
repair_raw <- c(
  "Bench", "Bin", "Lamp", "Bench", "Park bench",
  "Bin", "Fountain", "Bench", "Bin", "Light bulb",
  "Bench", "Fence", "Bin", "Lamp", "Bench",
  "Gate", "Bin", "Park bench", "Lamp", "Bench",
  "Bin", "Fountain", "Sign", "Bench", "Bin"
)
repair_clean <- fct_recode(
  repair_raw,
  Bench = "Park bench",
  Lamp = "Light bulb"
)

repair_lumped <- fct_lump_n(repair_clean, n = 3)
table(repair_lumped)
#> repair_lumped
#> Bench   Bin  Lamp Other
#>     9     7     4     5

# Optional: give the fallback bucket a custom name
table(fct_lump_n(repair_clean, n = 3, other_level = "Minor fixes"))
#>
#>       Bench         Bin        Lamp Minor fixes
#>           9           7           4           5
```

Because the third-largest category (`Lamp`, 4) sits cleanly ahead of the fourth (`Fountain`, 2), the top three are unambiguous: `"Fountain"` (2), `"Fence"` (1), `"Gate"` (1), and `"Sign"` (1) roll cleanly into `"Other"` (5).

Notice that `fct_lump_n()` puts `"Other"` last even though 5 is bigger than 4, so the fallback group never disguises itself as a top repair type. Passing `other_level = "Minor fixes"` keeps that same count of 5 and slot at the end, just under a clearer label.

=== step === concept
## Which forcats verb should you pick?
Every `forcats` helper you met fits one of two questions: changing the **order** of levels, or **cleaning and grouping** the labels themselves.

<img src="www/lesson-diagrams/Factors-with-forcats/forcats-verb-map.svg" alt="Decision map splitting the five forcats functions into two columns: Change the level order (fct_relevel, fct_infreq, fct_reorder) and Clean or group the labels (fct_recode, fct_lump_n)" class="lesson-diagram">

When a column has both typos and rare tail categories, run `fct_recode()` **first** so split spellings merge into their real counts before `fct_lump_n()` decides which categories make the top `n`. All five helpers also accept plain character vectors directly as well as factors.

=== step === quiz
## Match each forcats verb to its job
Pair each function on the left with what it accomplishes on the right.

::match {"gate":true, "prompt":"Connect all five forcats functions to their jobs.", "pairs":[["fct_relevel()","Put specific levels in a chosen order"],["fct_infreq()","Sort levels from highest count to lowest"],["fct_reorder()","Sort levels by a separate numeric column"],["fct_recode()","Rename a label or merge duplicate spellings"],["fct_lump_n()","Group rare tail categories into Other"]], "ok":"All five matched! You have the full toolkit for ordering and simplifying categorical data in R.", "no":"Check the name clues: relevel moves levels, infreq uses frequency, reorder uses another number, recode renames, and lump groups the tail."}
::hint Start with the two label-cleaning verbs: `fct_recode()` and `fct_lump_n()`.
::hint Between `fct_infreq()` and `fct_reorder()`, only one takes a second numeric vector.

=== step === tryit
## Hands-on: clean and lump the repair log
Fill in both blanks to merge `"Park bench"` into `Bench` and `"Light bulb"` into `Lamp` with `fct_recode()`, then pass the cleaned factor into `fct_lump_n()` to keep the top 3 categories.

```r
# Merge duplicate spellings, then keep the top 3 categories
library(forcats)
repair_raw <- c(
  "Bench", "Bin", "Lamp", "Bench", "Park bench",
  "Bin", "Fountain", "Bench", "Bin", "Light bulb",
  "Bench", "Fence", "Bin", "Lamp", "Bench",
  "Gate", "Bin", "Park bench", "Lamp", "Bench",
  "Bin", "Fountain", "Sign", "Bench", "Bin"
)

repair_clean <- fct_recode(repair_raw, ____)
repair_lumped <- fct_lump_n(____, n = 3)
table(repair_lumped)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*repair_clean[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*repair_clean[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*repair_lumped[ \\t]*(?:<-|=)(?![=])(?:[^\\r\\n#]*;|[^\\r\\n]*(?:\\r?\\n)(?:[\\s\\S]*(?:\\r?\\n))?(?:[^#\\r\\n]*;)?)[ \\t]*repair_lumped[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*;)?[ \\t]*repair_clean[ \\t]*(?:<-|=)[ \\t]*(?:(?:forcats::)?fct_recode[ \\t]*[(][ \\t\\r\\n]*(?:[.]f[ \\t]*=[ \\t]*)?repair_raw[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:(?:Bench|\"Bench\"|'Bench')[ \\t]*=[ \\t]*(?:\"Park bench\"|'Park bench')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:Lamp|\"Lamp\"|'Lamp')[ \\t]*=[ \\t]*(?:\"Light bulb\"|'Light bulb')|(?:Lamp|\"Lamp\"|'Lamp')[ \\t]*=[ \\t]*(?:\"Light bulb\"|'Light bulb')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:Bench|\"Bench\"|'Bench')[ \\t]*=[ \\t]*(?:\"Park bench\"|'Park bench'))[ \\t\\r\\n]*[)]|repair_raw[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:forcats::)?fct_recode[ \\t]*[(][ \\t\\r\\n]*(?:(?:Bench|\"Bench\"|'Bench')[ \\t]*=[ \\t]*(?:\"Park bench\"|'Park bench')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:Lamp|\"Lamp\"|'Lamp')[ \\t]*=[ \\t]*(?:\"Light bulb\"|'Light bulb')|(?:Lamp|\"Lamp\"|'Lamp')[ \\t]*=[ \\t]*(?:\"Light bulb\"|'Light bulb')[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:Bench|\"Bench\"|'Bench')[ \\t]*=[ \\t]*(?:\"Park bench\"|'Park bench'))[ \\t\\r\\n]*[)])[ \\t]*(?:;(?:[^#\\r\\n;]*;)*|(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n;]*;)*)[ \\t]*repair_lumped[ \\t]*(?:<-|=)[ \\t]*(?:(?:forcats::)?fct_lump_n[ \\t]*[(][ \\t\\r\\n]*(?:f[ \\t]*=[ \\t]*)?repair_clean[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:n[ \\t]*=[ \\t]*)?3L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*other_level[ \\t]*=[ \\t]*(?:\"[^\"\\r\\n]+\"|'[^'\\r\\n]+'))?[ \\t\\r\\n]*[)]|repair_clean[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:forcats::)?fct_lump_n[ \\t]*[(][ \\t\\r\\n]*(?:n[ \\t]*=[ \\t]*)?3L?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*other_level[ \\t]*=[ \\t]*(?:\"[^\"\\r\\n]+\"|'[^'\\r\\n]+'))?[ \\t\\r\\n]*[)])[ \\t]*(?:;(?:[^#\\r\\n;]*;)*|(?:#[^\\r\\n]*)?\\r?\\n(?:[\\s\\S]*?\\r?\\n)?(?:[^#\\r\\n;]*;)*)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?table[ \\t]*[(][ \\t]*repair_lumped[ \\t]*[)]|repair_lumped[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?table[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?table[ \\t]*[(][ \\t]*repair_lumped[ \\t]*[)]|repair_lumped[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?table[ \\t]*[(][ \\t]*[)])(?:[ \\t\\r\\n]*[|]>[ \\t\\r\\n]*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)[ \\t]*(?:;|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! Merging first gives Bench (9), Bin (7), Lamp (4), and Other (5) with zero clutter.", "no":"Check new = \"old\" in fct_recode() (Bench = \"Park bench\", Lamp = \"Light bulb\"), and pass repair_clean into fct_lump_n()."}
::hint First blank (recode rules): write `Bench = "Park bench", Lamp = "Light bulb"` so the new names sit on the left.
::hint Second blank (cleaned factor): pass `repair_clean`, not `repair_raw`, into `fct_lump_n()`.
::solution
```r
# Merge duplicate spellings, then keep the top 3 categories
library(forcats)
repair_raw <- c(
  "Bench", "Bin", "Lamp", "Bench", "Park bench",
  "Bin", "Fountain", "Bench", "Bin", "Light bulb",
  "Bench", "Fence", "Bin", "Lamp", "Bench",
  "Gate", "Bin", "Park bench", "Lamp", "Bench",
  "Bin", "Fountain", "Sign", "Bench", "Bin"
)

repair_clean <- fct_recode(
  repair_raw,
  Bench = "Park bench",
  Lamp = "Light bulb"
)
repair_lumped <- fct_lump_n(repair_clean, n = 3)
table(repair_lumped)
#> repair_lumped
#> Bench   Bin  Lamp Other
#>     9     7     4     5
```

=== step === concept
## References
::prose-only the sources are text, not a visual
- [forcats package documentation](https://forcats.tidyverse.org/) - overview of the tidyverse package for working with factors in R.
- [R for Data Science (2e): Factors](https://r4ds.hadley.nz/factors.html) - Hadley Wickham, Mine Cetinkaya-Rundel, and Garrett Grolemund on creating, reordering, and modifying factors.
- [fct_relevel() reference](https://forcats.tidyverse.org/reference/fct_relevel.html) - manual reordering of factor levels.
- [fct_reorder() reference](https://forcats.tidyverse.org/reference/fct_reorder.html) - ordering factor levels by another variable.
- [fct_lump_n() reference](https://forcats.tidyverse.org/reference/fct_lump.html) - lumping rare factor levels into `"Other"`.

=== step === complete
## You can now control factor levels intentionally
You replaced R's default alphabetical sorting with explicit **levels** using `factor()` and `fct_relevel()`, ordered categories by counts (`fct_infreq()`) or a numeric metric (`fct_reorder()`), and simplified messy logs with `fct_recode()` and `fct_lump_n()`.

The next time a chart puts `High` before `Low` or buries the main story under one-off typos, you can fix the factor once and every summary and plot downstream will fall cleanly into place.
