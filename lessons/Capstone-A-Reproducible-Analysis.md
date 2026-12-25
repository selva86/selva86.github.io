---
title: "R Foundations Lesson 4: Capstone: A Reproducible Analysis"
description: "Build an end-to-end reproducible R workflow from raw CSV validation and dplyr cleaning to clean exported outputs and a live Quarto report."
catalog_blurb: "Build a repeatable R pipeline from raw CSV to live Quarto report"
post_type: LESSON
curriculum_id: "1.8.4"
course_id: "nr-workflow"
course_title: "R Foundations: Reproducible Workflow"
course_lesson: "4"
course_total: "4"
course_landing: "R-Foundations-Workflow-Course.html"
course_prev: "The-Modern-R-Toolchain-2026.html"
course_next: ""
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover

## Capstone: A Reproducible Analysis

<img src="www/lesson-scenes/Capstone-A-Reproducible-Analysis.webp" alt="A flat-drawn brass balance scale tipping to the right, holding two green-banded kraft coffee bags on the raised left pan and four amber-banded kraft coffee bags on the lowered right pan" class="lesson-scene-img">

Cedarline Coffee Roasters sells wholesale 5 lb bags in three roasts: Light, Medium, and Dark. Last quarter, a manager opened the raw invoice CSV in a spreadsheet, deleted a typo row, removed a return, and pasted totals into a slide deck.

Two days later, accounting sent four extra invoices. Nobody remembers which rows were edited by hand, the original file is gone, and the slides still show outdated numbers that could even rank the roasts wrong.

How do you turn a messy raw CSV into a report anyone can rebuild from scratch, with numbers that update automatically whenever new data arrives?

=== step === concept

## The Reproducible Pipeline

A reproducible analysis separates what arrived from what your code built. Instead of editing a spreadsheet by hand, you run one clean chain from raw file to finished report.

<img src="www/lesson-diagrams/Capstone-A-Reproducible-Analysis/reproducible-pipeline-flow.svg" alt="Five-stage reproducible analysis pipeline flowing from read-only data/raw/wholesale_q1.csv through stopifnot validation, dplyr cleaning and summarizing, output/roast_summary.csv, and a live Quarto report.qmd file" class="lesson-diagram">

That separation gives you one clear safety rule: **never overwrite raw data**. In the pipeline above, `dplyr` handles table cleaning and summarizing, and **Quarto** turns prose plus R code into a self-updating HTML report. Every folder and file to the right of `data/raw/` can be deleted and recreated on demand with a single fresh run.

=== step === concept

## Organize the Project Folder and Portable Paths

Start on the left side of that pipeline by organizing the project folder. Cedarline keeps its entire quarterly analysis inside one self-contained directory:

```text
roastery_proj/
  data/raw/wholesale_q1.csv   # untouched source export
  analysis.R                  # validate, clean, summarize, export
  output/roast_summary.csv    # generated summary table
  report.qmd                  # Quarto report with auto-updating numbers
```

Suppose a teammate, Maya, uses `"C:/Users/maya/Desktop/wholesale_q1.csv"`: that path only works on her laptop.

**Portable paths** solve this with two tools: `file.path()` joins folder names cleanly on Windows, macOS, and Linux, and `here::here("data", "raw", "wholesale_q1.csv")` anchors every path to the project root (where your `.Rproj` or an empty `.here` marker file lives).

=== step === quiz

## Quick Check: Why Portable Paths Matter

Maya sends `roastery_proj/` to a teammate on macOS. Which path keeps working with zero edits?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Anchoring the relative path to the project root works across laptops and operating systems.", "no":"Look for the option that avoids personal usernames and drive letters."}
- `read.csv("C:/Users/maya/Desktop/roastery_proj/data/raw/wholesale_q1.csv")`
- `read.csv(here::here("data", "raw", "wholesale_q1.csv"))`
- `setwd("/Users/maya/Documents")`, then `read.csv("wholesale_q1.csv")`
::hint Think about which line mentions no laptop-specific username or drive letter.

=== step === concept

## Create the Isolated Folders

Now let us build `roastery_proj/` in code. To run safely in your browser without touching your real hard drive, blocks that read or write files build an isolated project folder using four functions:

- `tempdir()` provides a temporary folder that clears when your session ends so we practice safely without touching your desktop.
- `file.path()` joins folder names into a single path that works on Windows, macOS, and Linux.
- `dir.create(..., recursive = TRUE, showWarnings = FALSE)` creates folders on disk (`recursive = TRUE` also creates missing parent folders like `data/`; `showWarnings = FALSE` stays quiet if the folders already exist on a rerun).
- `dir.exists()` returns `TRUE` when a folder is present on disk.

```r
# Create isolated data/raw and output folders inside a temporary project
proj <- file.path(tempdir(), "roastery_proj")
raw_dir <- file.path(proj, "data", "raw")
out_dir <- file.path(proj, "output")
dir.create(raw_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)
cat("raw_dir exists:", dir.exists(raw_dir), "| out_dir exists:", dir.exists(out_dir), "\n")
#> raw_dir exists: TRUE | out_dir exists: TRUE
```

The printed line confirms both folders are ready:

- `raw_dir exists: TRUE | out_dir exists: TRUE` confirms both nested folders were created inside your temporary project folder.

=== step === concept

## Build File Paths With file.path()

Next, build file paths inside those folders and confirm both filenames using `basename()`, which strips the folder prefix to return just the filename without printing a long temporary path.

```r
# Build portable file paths and confirm both filenames
proj <- file.path(tempdir(), "roastery_proj")
raw_path <- file.path(proj, "data", "raw", "wholesale_q1.csv")
out_path <- file.path(proj, "output", "roast_summary.csv")
cat("raw file:", basename(raw_path), "| out file:", basename(out_path), "\n")
#> raw file: wholesale_q1.csv | out file: roast_summary.csv
```

The printed line confirms both paths end in the expected filenames:

- `raw file: wholesale_q1.csv | out file: roast_summary.csv` confirms both filenames match the project layout without exposing a local folder prefix.

=== step === concept

## Verify a Root-Anchored Path With here::here()

Now verify how `here::here()` resolves a relative path using two helpers:

- `suppressPackageStartupMessages(library(here))` loads `here` quietly while hiding its normal startup banner on this page.
- `endsWith()` checks the end of the path without printing this browser's hidden folder name.

Here on this page, `roastery_proj/` lives in `tempdir()` rather than at the `here::here()` root, so we check `here::here()`'s ending separately from `proj`.

```r
# Load here quietly and verify here::here() ends with the expected relative path
suppressPackageStartupMessages(library(here))
here_path <- here::here("data", "raw", "wholesale_q1.csv")
rel_suffix <- file.path("data", "raw", "wholesale_q1.csv")
cat("here() relative match:", endsWith(here_path, rel_suffix), "\n")
#> here() relative match: TRUE
```

The printed line confirms the path anchor works without hardcoding a drive letter or username:

- `here() relative match: TRUE` confirms `here::here()` ends with `data/raw/wholesale_q1.csv` regardless of where the project lives. On your own machine, replace `file.path(proj, ...)` with `here::here(...)` to anchor paths to the project root.

=== step === quiz

## Quick Check: Creating Nested Project Folders

Which argument tells `dir.create()` to create both `data/` and `raw/` together in a single call?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. recursive = TRUE tells dir.create() to create any missing parent folders along the path in one step.", "no":"Think about which argument controls creating missing parent folders rather than silencing warnings or checking whether a folder already exists."}
- `recursive = TRUE`
- `showWarnings = FALSE`
- `dir.exists()`
::hint One option only keeps re-runs quiet when a folder already exists, and another checks whether a folder is present on disk.

=== step === concept

## Read Raw Data Without Touching It

With the project folders ready, the next stage reads the raw invoice CSV without editing it. Because this in-page folder starts empty, the setup lines first save the simulated export to `data/raw/` (with `row.names = FALSE`, which omits extra row numbers) before reading it back. Inspect every row right away before writing a single cleaning rule.

```r
# Write a 12-row messy CSV to data/raw/ and inspect it with read.csv()
proj <- file.path(tempdir(), "roastery_proj")
dir.create(file.path(proj, "data", "raw"), recursive = TRUE, showWarnings = FALSE)
raw_path <- file.path(proj, "data", "raw", "wholesale_q1.csv")
seed_rows <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
write.csv(seed_rows, raw_path, row.names = FALSE)
raw_orders <- read.csv(raw_path, stringsAsFactors = FALSE)
raw_orders
```

Look closely at the 12 rows. Three real-world problems sit right in front of you:

- `roast` mixes casing and extra spaces: `" light "`, `"MEDIUM"`, `"dark "`, `"medium"`, and `"DARK"`.
- `INV-107` has `-4` bags, which is a return credit rather than shipped bags.
- `INV-108` has `NA` bags, where the quantity was left blank.

If you group or sum `raw_orders` right now, `NA` poisons `sum(bags)`, `-4` subtracts from shipped sales, and `"Light"` splits apart from `" light "`.

=== step === quiz

## Spot the Problems in Raw Invoices

Select every real data issue from the 12-row `raw_orders` table (`INV-101` to `INV-112`) you just inspected.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Spot on. All three issues appear directly in raw_orders and would corrupt a naive summary.", "no":"Re-read the 12 printed rows: check the roast text, INV-107, and INV-108."}
- Mixed casing and extra spaces in `roast` (such as `" light "` and `"MEDIUM"`)
- A negative bag count (`-4` on `INV-107`)
- A missing bag count (`NA` on `INV-108`)
- Missing `invoice_id` values on multiple rows
::hint Check the `invoice_id` column: all 12 rows run cleanly from `INV-101` to `INV-112`.

=== step === concept

## Guard the Door With stopifnot()

What if accounting renames `bags` to `qty` next quarter, or sends an empty export? Without a check at the top of your script, R can either fail deep inside a long pipeline or print a misleading zero.

**Up-front input validation** uses `stopifnot()` right after `read.csv()` to verify the table's structure and key rules before any analysis runs: required columns exist, the table has at least one row, and every `price_per_bag` is present and positive (`!is.na(...)` and `> 0`). If any condition is `FALSE`, R halts immediately with a clear error message.

```r
# Validate required columns, row count, and prices up front
raw_orders <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
req_cols <- c("invoice_id", "roast", "bags", "price_per_bag")
stopifnot(
  all(req_cols %in% names(raw_orders)),
  nrow(raw_orders) > 0,
  all(!is.na(raw_orders$price_per_bag) & raw_orders$price_per_bag > 0)
)
cat("Validation passed for", nrow(raw_orders), "rows.\n")
```

All 12 rows pass validation, including `-4` and `NA` in `bags`. Returns and blank counts are expected quirks in real invoice exports, so the structure check lets the file through and our cleaning code removes those rows visibly in the next step.

=== step === quiz

## Predict the Validation Gate

Suppose accounting sends a file where the `bags` column was renamed to `qty`. Predict what R prints when this check runs.

::predict {"correct":2, "gate":true, "code":"stopifnot(nrow(raw_orders) > 0, all(c(\"roast\", \"bags\") %in% names(raw_orders)))", "ok":"Exactly. stopifnot() halts immediately when any condition evaluates to FALSE so bad inputs never slip downstream.", "no":"Look at the second condition: \"bags\" is not in names(raw_orders), so all(...) returns FALSE."}
- It silently renames `qty` to `bags` and continues.
- It stops immediately with an error stating that the condition is not true.
- It returns an empty data frame with zero rows.
::hint `all(c("roast", "bags") %in% names(raw_orders))` evaluates to `FALSE`.

=== step === tryit

## Your Turn: Build the Path and Validation Gate

Fill in the two blanks so `raw_path` points to `"wholesale_q1.csv"` inside `data/raw/` and `stopifnot()` confirms every price in `raw_orders` is greater than `0` (omitting `!is.na()` is fine here because `stopifnot()` already halts if any check produces `NA`).

```r
# Build raw_path with file.path() and complete the stopifnot() check
proj <- file.path(tempdir(), "roastery_proj")
dir.create(file.path(proj, "data", "raw"), recursive = TRUE, showWarnings = FALSE)
setup_rows <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
write.csv(setup_rows, file.path(proj, "data", "raw", "wholesale_q1.csv"), row.names = FALSE)

raw_path <- file.path(proj, "data", "raw", ____)
raw_orders <- read.csv(raw_path, stringsAsFactors = FALSE)
stopifnot(nrow(raw_orders) > 0, all(raw_orders$price_per_bag > ____))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*raw_path[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*raw_path[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*raw_orders[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*raw_orders[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*raw_orders[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\braw_path\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*raw_path[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*raw_path[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?file\\.path[ \\t]*[(][ \\t]*proj[ \\t]*,[ \\t]*[\"']data[\"'][ \\t]*,[ \\t]*[\"']raw[\"'][ \\t]*,[ \\t]*[\"']wholesale_q1\\.csv[\"'][ \\t]*[)]|[(][ \\t]*(?:(?:base::)?file\\.path[ \\t]*[(][ \\t]*proj[ \\t]*,[ \\t]*[\"']data[\"'][ \\t]*,[ \\t]*[\"']raw[\"'][ \\t]*,[ \\t]*[\"']wholesale_q1\\.csv[\"'][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:base::)?stopifnot[ \\t]*[(]\\s*(?:base::)?nrow[ \\t]*[(][ \\t]*raw_orders[ \\t]*[)][ \\t]*>[ \\t]*0(?:\\.0+)?(?![0-9.])\\s*,\\s*(?:base::)?all[ \\t]*[(][ \\t]*(?:!(?:base::)?is\\.na[ \\t]*[(][ \\t]*raw_orders\\$price_per_bag[ \\t]*[)][ \\t]*&[ \\t]*)?raw_orders\\$price_per_bag[ \\t]*>[ \\t]*0(?:\\.0+)?(?![0-9.])[ \\t]*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Both the portable file path and the up-front validation gate are in place.", "no":"Replace the first blank with \"wholesale_q1.csv\" and the second blank with 0."}
::hint Check the filename written two lines above: `"wholesale_q1.csv"`.
::hint A valid wholesale bag price must be strictly positive, so compare against `0`.
::solution
```r
# Build raw_path with file.path() and complete the stopifnot() check
proj <- file.path(tempdir(), "roastery_proj")
dir.create(file.path(proj, "data", "raw"), recursive = TRUE, showWarnings = FALSE)
setup_rows <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
write.csv(setup_rows, file.path(proj, "data", "raw", "wholesale_q1.csv"), row.names = FALSE)

raw_path <- file.path(proj, "data", "raw", "wholesale_q1.csv")
raw_orders <- read.csv(raw_path, stringsAsFactors = FALSE)
stopifnot(nrow(raw_orders) > 0, all(raw_orders$price_per_bag > 0))
```

=== step === concept

## Standardize Text and Filter Bad Rows

Now fix the three real-world quirks in code instead of in a spreadsheet. The `dplyr` table-wrangling package gives you two verbs here: `mutate()` adds or updates a column while keeping the other columns, and `filter()` keeps only rows where every condition is `TRUE` (dropping the rest). Inside `dplyr` verbs, name columns directly like `roast` and `bags` without typing `raw_orders$`.

Inside `mutate()`, `tolower()` turns every roast label lowercase and `trimws()` removes leading and trailing spaces (so `" light "` becomes `"light"`). Then `filter(!is.na(bags), bags > 0)` removes `INV-108` (`NA`) and `INV-107` (`-4`).

```r
# Load dplyr quietly, standardize roast text, and drop invalid bag rows
suppressPackageStartupMessages(library(dplyr))
raw_orders <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
clean_orders <- raw_orders |>
  mutate(roast = trimws(tolower(roast))) |>
  filter(!is.na(bags), bags > 0)
cat("Raw:", nrow(raw_orders), "| Dropped:",
    nrow(raw_orders) - nrow(clean_orders), "| Clean:", nrow(clean_orders), "\n")
```

Twelve raw rows become ten clean invoices, with exactly two rows dropped (`INV-107` and `INV-108`). Printing that dropped-row count makes every exclusion visible in the log instead of hidden in a manual spreadsheet edit.

=== step === concept

## Add a Derived Revenue Column

With only valid invoices left, call `mutate()` one more time to calculate `revenue` for every row by multiplying `bags` by `price_per_bag`. That keeps the original quantity and price columns untouched alongside the new total.

```r
# Compute invoice revenue and inspect the first 4 clean rows
suppressPackageStartupMessages(library(dplyr))
raw_orders <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48)
)
clean_orders <- raw_orders |>
  mutate(roast = trimws(tolower(roast))) |>
  filter(!is.na(bags), bags > 0) |>
  mutate(revenue = bags * price_per_bag)
head(clean_orders, 4)
```

Look at the four printed rows: `INV-102` is cleaned to `"light"` instead of `" light "`, `INV-103` reads `"medium"` instead of `"MEDIUM"`, and `INV-101` shows `revenue = 1080` (`20 * 54`). Every cleaning step stays readable from top to bottom.

=== step === widget

## Watch a Derived Column Appear

Below is a four-row slice of cleaned invoices. Press "Show what changed" to watch `mutate()` compute `revenue` for each invoice without altering the raw columns.

::widget table-transform {"code":"mutate(clean_sample, revenue = bags * price_per_bag)", "caption":"Each invoice gains a derived revenue column while original columns stay intact.", "before":{"cols":["invoice_id","roast","bags","price_per_bag"], "rows":[["INV-101","light",20,54],["INV-104","medium",25,50],["INV-105","dark",40,48],["INV-110","light",10,54]]}, "after":{"cols":["invoice_id","roast","bags","price_per_bag","revenue"], "rows":[["INV-101","light",20,54,1080],["INV-104","medium",25,50,1250],["INV-105","dark",40,48,1920],["INV-110","light",10,54,540]]}}

Check the first row: `20` bags at `$54` equals `$1,080`, and the original `bags` and `price_per_bag` columns remain untouched.

=== step === quiz

## Match Each Step to What It Prevents

Match each R expression from our cleaning script to the exact problem it solves.

::match {"gate":true, "prompt":"Connect each line of code to its job in the pipeline.", "pairs":[["trimws(tolower(roast))","Stops \" light \" and \"Light\" from splitting into separate groups"],["filter() keeping positive non-missing bags","Removes return credits (-4) and blank quantities (NA)"],["mutate(revenue = bags * price_per_bag)","Adds a calculated dollar total for every valid invoice"],["stopifnot(...)","Halts immediately when required columns or prices break"]], "ok":"Every piece has one clear responsibility, so bugs are easy to spot and fix.", "no":"Look at which function inspects schema, which fixes text, which drops rows, and which adds a column."}
::hint `trimws()` and `tolower()` act on text strings; `filter()` acts on rows.

=== step === concept

## Group and Summarize by Roast Line

With ten clean invoices ready, collapse them into one summary row per roast line using `group_by()` and `summarise()`. Inside `summarise()`, `n()` counts the rows in each group, and `.groups = "drop"` returns an ungrouped table (removing the leftover grouping so later steps do not keep treating each roast separately).

```r
# Group clean invoices and summarize by roast line
suppressPackageStartupMessages(library(dplyr))
clean_orders <- data.frame(
  invoice_id = paste0("INV-", c(101:106, 109:112)),
  roast = c("light", "light", "medium", "medium", "dark", "dark",
            "dark", "light", "medium", "dark"),
  bags = c(20, 15, 30, 25, 40, 10, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 48, 54, 50, 48)
) |>
  mutate(revenue = bags * price_per_bag)
roast_summary <- clean_orders |>
  group_by(roast) |>
  summarise(invoices = n(), bags = sum(bags), revenue = sum(revenue), .groups = "drop")
roast_summary
```

By default, `group_by()` lists the three roasts in alphabetical order: `dark` (`$4,800`, `100` bags), `light` (`$2,430`, `45` bags), and `medium` (`$3,500`, `70` bags). Notice `dplyr` prints `# A tibble`, a compact table format that the next slide converts to a plain data frame with `as.data.frame()`.

=== step === concept

## Sort Highest Revenue First

Alphabetical order hides which roast earned the most. Add `arrange(desc(revenue))` (sorts highest revenue first) and `as.data.frame()` (prints as a plain R table instead of dplyr's default printed table format, a tibble).

```r
# Sort roast_summary highest revenue first and print as a plain table
suppressPackageStartupMessages(library(dplyr))
clean_orders <- data.frame(
  invoice_id = paste0("INV-", c(101:106, 109:112)),
  roast = c("light", "light", "medium", "medium", "dark", "dark",
            "dark", "light", "medium", "dark"),
  bags = c(20, 15, 30, 25, 40, 10, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 48, 54, 50, 48)
) |>
  mutate(revenue = bags * price_per_bag)
roast_summary <- clean_orders |>
  group_by(roast) |>
  summarise(invoices = n(), bags = sum(bags), revenue = sum(revenue), .groups = "drop") |>
  arrange(desc(revenue)) |>
  as.data.frame()
roast_summary
```

Now the ranking reads cleanly from top to bottom: `dark` leads at `$4,800` (`100` bags), `medium` follows at `$3,500` (`70` bags), and `light` brings in `$2,430` (`45` bags), totaling `215` bags and `$10,730`.

=== step === widget

## Compare Quarterly Revenue Across Roasts

The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the bars or points; you do not need ggplot2 for this lesson.

Switch between `bar` and `point` below to confirm `dark` brings in nearly twice the revenue of `light` (`$4,800` vs `$2,430`), and verify that each height matches your `roast_summary` output.

::widget chart-plotter {"data":[{"x":"dark","y":4800},{"x":"medium","y":3500},{"x":"light","y":2430}], "geoms":["bar","point"], "x":"roast", "y":"revenue", "code":{"bar":"ggplot(roast_summary, aes(factor(roast), revenue)) +\n  geom_col()", "point":"ggplot(roast_summary, aes(roast, revenue)) +\n  geom_point(size = 3)"}}

That visual check takes two seconds and catches huge typos, such as forgetting to drop a negative return or mis-typing a unit price.

=== step === quiz

## Estimate Dark Roast's Share of Revenue

Dark roast brought in `$4,800` out of `$10,730` in total Q1 revenue. Slide to Dark roast's percentage share of revenue.

::slider-guess {"gate":true, "min":0, "max":100, "step":0.5, "start":33, "answer":44.7, "tol":2, "label":"Dark roast share of total revenue", "unit":"%", "ok":"Close! 4800 / 10730 is 44.7% of total quarterly revenue.", "no":"4800 is just under half of 10730 (half would be 5365)."}
::hint Half of `10730` is `5365`, so `4800` sits a little below `50%`.

=== step === tryit

## Your Turn: Group and Summarize by Roast

Practice writing the grouping and summary pipeline yourself before moving on.

Complete the two blanks in the pipeline so `roast_summary` groups `clean_orders` by `roast` and totals `revenue` with `sum()`.

```r
# Group clean_orders by roast and summarize invoices, bags, and revenue
suppressPackageStartupMessages(library(dplyr))
clean_orders <- data.frame(
  invoice_id = paste0("INV-", c(101:106, 109:112)),
  roast = c("light", "light", "medium", "medium", "dark", "dark",
            "dark", "light", "medium", "dark"),
  bags = c(20, 15, 30, 25, 40, 10, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 48, 54, 50, 48)
) |> mutate(revenue = bags * price_per_bag)

roast_summary <- clean_orders |>
  group_by(____) |>
  summarise(
    invoices = n(),
    bags = sum(bags),
    revenue = sum(____),
    .groups = "drop"
  )
as.data.frame(roast_summary)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*roast_summary[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*roast_summary[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*roast_summary[ \\t]*(?:<-|=)[ \\t]*clean_orders\\s*(?:\\|>|%>%)\\s*(?:dplyr::)?group_by[ \\t]*[(][ \\t]*roast[ \\t]*[)]\\s*(?:\\|>|%>%)\\s*(?:dplyr::)?summari[sz]e[ \\t]*[(](?:[ \\t]*|(?:\\n|[(][^#\\n()]*[)]|#[^\\n]*\\n|[^#\\n()])*[, \\t\\n])revenue[ \\t]*=[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*revenue(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*TRUE)?[ \\t]*[)](?:\\n|[(][^#\\n()]*[)]|#[^\\n]*\\n|[^#\\n()])*[)][ \\t]*(?:;|\\|>|%>%|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean summary. One row per roast with invoices, bags, and total revenue.", "no":"Group by roast in group_by() and pass revenue into sum() inside summarise()."}
::hint The first blank is the grouping column: `roast`.
::hint The second blank sums the invoice total column: `revenue`.
::solution
```r
# Group clean_orders by roast and summarize invoices, bags, and revenue
suppressPackageStartupMessages(library(dplyr))
clean_orders <- data.frame(
  invoice_id = paste0("INV-", c(101:106, 109:112)),
  roast = c("light", "light", "medium", "medium", "dark", "dark",
            "dark", "light", "medium", "dark"),
  bags = c(20, 15, 30, 25, 40, 10, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 48, 54, 50, 48)
) |> mutate(revenue = bags * price_per_bag)

roast_summary <- clean_orders |>
  group_by(roast) |>
  summarise(
    invoices = n(),
    bags = sum(bags),
    revenue = sum(revenue),
    .groups = "drop"
  )
as.data.frame(roast_summary)
```

=== step === concept

## Lock a Repeatable Spot Check With set.seed()

Before exporting your summary, add one more reproducibility habit: locking any random spot check.

Suppose you want to spot-check three random invoices against the PDF receipts. Calling `set.seed(2026)` (any fixed whole number works; 2026 is just an example) right before `slice_sample(n = 3)` locks the random draw so a teammate checks the exact same three invoices.

Here `slice_sample(n = 3)` draws 3 random rows from `clean_orders`, and `select()` picks which columns to display.

```r
# Pull the same 3 random invoices every time for receipt auditing
suppressPackageStartupMessages(library(dplyr))
clean_orders <- data.frame(
  invoice_id = paste0("INV-", c(101:106, 109:112)),
  roast = c("light", "light", "medium", "medium", "dark", "dark",
            "dark", "light", "medium", "dark"),
  bags = c(20, 15, 30, 25, 40, 10, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 48, 54, 50, 48)
) |>
  mutate(revenue = bags * price_per_bag)
set.seed(2026)
clean_orders |>
  slice_sample(n = 3) |>
  select(invoice_id, roast, bags, revenue)
```

Every time anyone runs this block, the spot check pulls the exact same three rows: `INV-111` (`medium`, `15` bags, `$750`), `INV-101` (`light`, `20` bags, `$1,080`), and `INV-106` (`dark`, `10` bags, `$480`).

=== step === concept

## Export the Clean Summary CSV

Save `roast_summary` into `output/roast_summary.csv` with `row.names = FALSE` so R does not write `"1"`, `"2"`, `"3"` as an extra unnamed column in the CSV. Then read the saved file back to verify what landed on disk.

```r
# Save roast_summary to output/ without extra row numbers
proj <- file.path(tempdir(), "roastery_proj")
out_dir <- file.path(proj, "output")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)
out_path <- file.path(out_dir, "roast_summary.csv")
roast_summary <- data.frame(
  roast = c("dark", "medium", "light"),
  invoices = c(4, 3, 3),
  bags = c(100, 70, 45),
  revenue = c(4800, 3500, 2430)
)
write.csv(roast_summary, out_path, row.names = FALSE)
read.csv(out_path)
#>    roast invoices bags revenue
#> 1   dark        4  100    4800
#> 2 medium        3   70    3500
#> 3  light        3   45    2430
```

The printed table confirms the saved CSV holds exactly the four expected columns and three roast rows, with no extra row-number column:

- `dark` totals `4` invoices, `100` bags, and `$4,800`.
- `medium` totals `3` invoices, `70` bags, and `$3,500`.
- `light` totals `3` invoices, `45` bags, and `$2,430`.

=== step === concept

## Verify Raw Data Stayed Untouched

With `output/roast_summary.csv` written, confirm both files are present using `file.exists()` (which mirrors `dir.exists()` for individual files) and compare their row counts.

To keep this block self-contained if run on its own, the setup lines write simplified stand-in CSVs just to demonstrate the check you place at the end of `analysis.R` (where you omit those setup lines and check your real files).

```r
# Verify raw data stayed at 12 rows while summary wrote 3 rows
# --- Setup: recreate raw CSV and exported summary CSV ---
proj <- file.path(tempdir(), "roastery_proj")
raw_dir <- file.path(proj, "data", "raw")
out_dir <- file.path(proj, "output")
dir.create(raw_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)
raw_path <- file.path(raw_dir, "wholesale_q1.csv")
out_path <- file.path(out_dir, "roast_summary.csv")
# Only key columns are needed here to confirm row counts
raw_stub <- data.frame(invoice_id = paste0("INV-", 101:112))
out_stub <- data.frame(roast = c("dark", "medium", "light"), revenue = c(4800, 3500, 2430))
write.csv(raw_stub, raw_path, row.names = FALSE)
write.csv(out_stub, out_path, row.names = FALSE)
# --- Check both files and row counts ---
raw_n <- nrow(read.csv(raw_path))
out_n <- nrow(read.csv(out_path))
cat("raw exists:", file.exists(raw_path), "rows:", raw_n,
    "| out exists:", file.exists(out_path), "rows:", out_n, "\n")
#> raw exists: TRUE rows: 12 | out exists: TRUE rows: 3
```

In your real `analysis.R` script (without the setup lines above), this output is your final sanity check:

- `raw exists: TRUE rows: 12` checks that `data/raw/wholesale_q1.csv` is still present with `12` rows (a row count catches deleted rows rather than silent value edits).
- `out exists: TRUE rows: 3` confirms `output/roast_summary.csv` holds the `3` clean summary rows ready for your report.

=== step === quiz

## Order the Reproducible Script

Drag these five tasks into the exact order your pipeline script `analysis.R` should execute them from a fresh R session.

::reorder {"gate":true, "prompt":"Arrange the five script stages from first to last.", "ok":"Exact order. Portable paths and validation guard the raw input before cleaning, summarizing, and saving to output/.", "no":"Start by locating files cleanly, read raw data, validate before transforming, and save to output/ last."}
- Build portable paths inside the project folder
- Read the raw CSV from `data/raw/`
- Check required columns and prices with `stopifnot()`
- Clean messy rows and summarize by roast with `dplyr`
- Write the summary CSV to `output/` without altering `data/raw/`
::hint You cannot run `stopifnot()` on `raw_orders` until after `read.csv()` loads it.

=== step === concept

## Meet Quarto: Code and Prose in One File

Now turn that verified summary into a shareable HTML report using **Quarto**, a publishing tool that runs R code inside a plain-text `.qmd` file and weaves the results straight into formatted prose.

<img src="www/lesson-diagrams/Capstone-A-Reproducible-Analysis/quarto-qmd-anatomy.svg" alt="Diagram mapping three blocks of report.qmd (YAML header, hidden R code chunk, and prose with inline R) via quarto render to report.html with title, summary table, and live number 215" class="lesson-diagram">

Every `.qmd` file combines three building blocks:

- **YAML header** (`---` block): plain-text key: value metadata setting the title and `format: html`.
- **R code chunks** (`{r}` blocks): run R code to read your saved summary table and compute values.
- **Narrative prose with inline R**: plain text where live R values drop straight into sentences.

=== step === concept

## Read report.qmd: YAML and Chunk Options

On your own computer, save a file named `report.qmd` at the root of `roastery_proj/`:

<pre><code class="language-markdown">---&#10;title: "Q1 Wholesale Summary"&#10;format: html&#10;---&#10;&#10;&#96;&#96;&#96;{r}&#10;#| echo: false&#10;#| message: false&#10;roast_summary &lt;- read.csv(here::here("output", "roast_summary.csv"))&#10;roast_summary&#10;&#96;&#96;&#96;</code></pre>

Two chunk options (each line starting with `#|` marks a Quarto chunk option, not a regular R comment) control what readers see in the finished report:

- `#| echo: false` hides the R code while still running it (unlike `#| eval: false`, which skips running code completely).
- `#| message: false` hides startup messages whenever a chunk loads packages with `library()` (a good habit to include, even though this starter chunk only calls `read.csv()`).

Using `here::here("output", "roast_summary.csv")` keeps the report portable even if you later move `report.qmd` into a subfolder.

=== step === quiz

## Quick Check: Hide Code, Still Run It

Which chunk option hides the R code from the finished Quarto report while still executing it to compute your numbers?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. echo: false runs the chunk so your table and values compute, then hides the source code from readers.", "no":"Check what each option suppresses: one skips execution completely, and another only hides package messages."}
- `#| echo: false`
- `#| eval: false`
- `#| message: false`
::hint One option only silences startup messages, and another skips running the code altogether.

=== step === concept

## Compute Headline Values Inside the Chunk

Expand the `{r}` chunk inside `report.qmd` to compute three headline values right after loading `roast_summary`:

<pre><code class="language-markdown">&#96;&#96;&#96;{r}&#10;#| echo: false&#10;#| message: false&#10;roast_summary &lt;- read.csv(here::here("output", "roast_summary.csv"))&#10;total_bags &lt;- sum(roast_summary$bags)&#10;total_rev &lt;- format(sum(roast_summary$revenue), big.mark = ",")&#10;top_roast &lt;- roast_summary$roast[which.max(roast_summary$revenue)]&#10;&#96;&#96;&#96;</code></pre>

- `total_bags <- sum(roast_summary$bags)` totals the bags (`215`).
- `total_rev <- format(sum(roast_summary$revenue), big.mark = ",")` adds thousands commas so `10730` prints as `10,730`.
- `top_roast <- roast_summary$roast[which.max(roast_summary$revenue)]` finds the row position of the largest revenue with `which.max()` and selects `"dark"`.

=== step === concept

## Weave Values Into Prose With Inline R

With `total_bags` (`215`), `total_rev` (`"10,730"`), and `top_roast` (`"dark"`) computed inside the chunk, the final two lines of `report.qmd` pull them straight into prose using inline R expressions (a backtick, `r`, a space, an R expression, and a closing backtick):

<pre><code class="language-markdown">Cedarline shipped &#96;r total_bags&#96; wholesale bags for $&#96;r total_rev&#96; in Q1,&#10;led by &#96;r top_roast&#96; roast.</code></pre>

When rendered, <code>&#96;r total_bags&#96;</code>, <code>&#96;r total_rev&#96;</code>, and <code>&#96;r top_roast&#96;</code> become:

> Cedarline shipped 215 wholesale bags for $10,730 in Q1, led by dark roast.

=== step === widget

## Toggle Quarto Source and Rendered Output

Switch between `Source (.qmd)` and `Rendered` below to see how the YAML title becomes the report heading and how `#| echo: false` replaces the raw code block with the finished chart.

In the preview snippet below, `=` assigns `roast_summary` (just like `<-`) from the short relative path, and `barplot()` is a quick base R chart using `names.arg` for bar labels (you do not need base plotting syntax for this lesson).

::widget doc-structure {"blocks":[{"type":"yaml", "text":"title: \"Q1 Wholesale Summary\"\nformat: html"}, {"type":"prose", "text":"## Roast Revenue\n\nThe chart below compares quarterly wholesale revenue across **all three roast lines** using the saved summary table."}, {"type":"code", "text":"#| echo: false\nroast_summary = read.csv(\"output/roast_summary.csv\")\nbarplot(roast_summary$revenue, names.arg = roast_summary$roast)", "chart":[{"x":"dark","y":4800},{"x":"medium","y":3500},{"x":"light","y":2430}]}]}

In your real `report.qmd`, inline R expressions sit right inside that prose paragraph so even the sentence numbers update automatically on every render.

=== step === quiz

## Fill In the Quarto Report Mechanics

Complete the sentence using the chips below.

::fill-blank {"gate":true, "prompt":"In a Quarto report, the ___ header sets the title and HTML format, the option ___ hides the R code from readers, and an ___ expression pulls live numbers straight into a sentence.", "blanks":["YAML","echo: false","inline R"], "bank":["YAML","echo: false","inline R","CSV","eval: false","manual paste"], "ok":"Every piece clicks: metadata in YAML, hidden computation with echo: false, and live prose via inline R.", "no":"Remember: eval: false stops the code from running, whereas echo: false runs it and hides the source."}
::hint You still want the chunk to execute, so choose the option that only hides the printed code.

=== step === concept

## Render report.qmd to HTML

Once `report.qmd` holds your YAML header, hidden `{r}` chunk, and inline R sentences, build `report.html` on your own machine by running this command once in a terminal (or clicking **Render** in RStudio or Positron):

```text
quarto render report.qmd
```

Each render reads the latest `output/roast_summary.csv`, recomputes `total_bags`, `total_rev`, and `top_roast`, and writes a fresh HTML report. Because zero hand-typed numbers live inside `report.qmd`, your summary can never go stale like Cedarline's old slide deck when new invoices arrive: rerun `analysis.R`, re-render `report.qmd`, and every sentence updates together.

=== step === concept

## Four New Invoices Arrive

Now revisit the four-invoice twist that broke Cedarline's old slide deck: accounting sends `INV-113` through `INV-116`, including another messy `" light "` label on `INV-116`. Use `rbind()` (which stacks the rows of two tables with matching columns) to append those new rows to the original 12 invoices.

```r
# Combine the original 12 invoices with 4 new invoices from accounting
seed_rows <- data.frame(
  invoice_id = paste0("INV-", 101:112),
  roast = c("Light", " light ", "MEDIUM", "Medium", "Dark", "dark ",
            "Light", "Medium", "Dark", "Light", "medium", "DARK"),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48))
new_rows <- data.frame(
  invoice_id = paste0("INV-", 113:116),
  roast = c("Light", "medium", "Dark", " light "),
  bags = c(20, 10, 15, 10), price_per_bag = c(54, 50, 48, 54))
raw_updated <- rbind(seed_rows, new_rows)
nrow(raw_updated)
tail(raw_updated, 4)
#> [1] 16
#>    invoice_id   roast bags price_per_bag
#> 13    INV-113   Light   20            54
#> 14    INV-114  medium   10            50
#> 15    INV-115    Dark   15            48
#> 16    INV-116  light    10            54
```

Both outputs confirm the updated input table is ready for the pipeline:

- `[1] 16` confirms all 12 original rows plus the 4 new invoices are stacked inside `raw_updated`.
- The four rows printed by `tail(raw_updated, 4)` show `INV-113` through `INV-116`, including inconsistent casing (`"Light"`, `"medium"`, `"Dark"`) and the messy `" light "` entry with extra spaces on `INV-116` waiting for `trimws(tolower(roast))`.

=== step === quiz

## Quick Check: What Happens to INV-116?

New invoice `INV-116` arrives with `roast = " light "`, `bags = 10`, and `price_per_bag = 54`. What does the unchanged cleaning pipeline do with that row?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. trimws(tolower(roast)) cleans the spaces and casing first, bags is positive and non-missing, and 10 times 54 adds $540 to light roast.", "no":"Remember the order of operations: mutate(roast = trimws(tolower(roast))) cleans the text before grouping, and filter() only checks bags."}
- Trims and lowercases it to `"light"`, keeps the row, and adds `$540` to light roast
- Drops the row because of the leading and trailing spaces
- Creates a separate fourth roast group for `" light "`
::hint Follow `INV-116` through `trimws(tolower(roast))` and `filter(!is.na(bags), bags > 0)`.

=== step === concept

## Rerun the Unchanged Pipeline

With all 16 raw rows in place, run the same row-count and price validation plus the `dplyr` summary pipeline with zero edits to the cleaning logic.

```r
# --- Setup: recreate 16-row table ---
suppressPackageStartupMessages(library(dplyr))
raw_updated <- data.frame(
  invoice_id = paste0("INV-", 101:116),
  roast = c("Light"," light ","MEDIUM","Medium","Dark","dark ","Light","Medium",
            "Dark","Light","medium","DARK","Light","medium","Dark"," light "),
  bags = c(20, 15, 30, 25, 40, 10, -4, NA, 20, 10, 15, 30, 20, 10, 15, 10),
  price_per_bag = c(54, 54, 50, 50, 48, 48, 54, 50, 48, 54, 50, 48, 54, 50, 48, 54))
# --- Unchanged validation and summary pipeline ---
stopifnot(nrow(raw_updated) > 0,
  all(!is.na(raw_updated$price_per_bag) & raw_updated$price_per_bag > 0))
updated_summary <- raw_updated |>
  mutate(roast = trimws(tolower(roast))) |>
  filter(!is.na(bags), bags > 0) |>
  mutate(revenue = bags * price_per_bag) |>
  group_by(roast) |>
  summarise(invoices=n(), bags=sum(bags), revenue=sum(revenue), .groups="drop") |>
  arrange(desc(revenue)) |> as.data.frame()
print(updated_summary)
#>    roast invoices bags revenue
#> 1   dark        5  115    5520
#> 2  light        5   75    4050
#> 3 medium        4   80    4000
```

Look closely at the ranking flip inside `updated_summary`: `light` rises from `$2,430` to `$4,050` and overtakes `medium` (up from `$3,500` to `$4,000`) for second place, even though `medium` sold 5 more bags (`80` vs `75`). That happens because Light sells at `$54`/bag while Medium sells at `$50`/bag, a change that stale pasted slides would have missed completely.

=== step === concept

## Watch the Report Headline Update Too

Now pass that updated 3-row summary through the exact same three headline variables (`total_bags`, `total_rev`, and `top_roast`) used inside `report.qmd`.

```r
# Recompute the same three report.qmd headline values from updated_summary
updated_summary <- data.frame(
  roast = c("dark", "light", "medium"), invoices = c(5, 5, 4),
  bags = c(115, 75, 80), revenue = c(5520, 4050, 4000))
total_bags <- sum(updated_summary$bags)
total_rev <- format(sum(updated_summary$revenue), big.mark = ",")
top_roast <- updated_summary$roast[which.max(updated_summary$revenue)]
cat("Cedarline shipped", total_bags, "wholesale bags for",
    paste0("$", total_rev), "in Q1, led by", top_roast, "roast.\n")
#> Cedarline shipped 270 wholesale bags for $13,570 in Q1, led by dark roast.
```

That single line mirrors your rendered Quarto sentence with zero manual edits: total volume updates from `215` to `270` bags and revenue climbs from `$10,730` to `$13,570`, while `dark` stays in first place. Re-running `analysis.R` to overwrite `output/roast_summary.csv` and re-rendering `report.qmd` updates every table, chart, and sentence together in one sweep.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [Quarto Guide: Get Started](https://quarto.org/docs/get-started/hello/rstudio.html)
- [Quarto Guide: Execution Options](https://quarto.org/docs/computations/execution-options.html)
- [here package documentation](https://here.r-lib.org/)
- [dplyr package documentation](https://dplyr.tidyverse.org/)
- [R for Data Science (2e): Workflow Scripts and Projects](https://r4ds.hadley.nz/workflow-scripts.html)

=== step === complete

## You Built a Reproducible Analysis

You built and ran a complete end-to-end R pipeline: a clean project layout with portable paths, up-front `stopifnot()` validation, explicit `dplyr` cleaning and grouping with a `set.seed()` spot check, and verified summary exports that never overwrite `data/raw/`.

You also structured a Quarto `.qmd` report with a YAML header, `#| echo: false` chunks, and inline R expressions so every headline number updates automatically whenever new data arrives.
