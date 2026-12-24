---
title: "Importing Data Lesson 5: Saving and Exporting Data"
description: "Export tables and R objects to CSV, multi-sheet Excel, and RDS files, match the format to the next reader, and verify every export with a round-trip check."
keywords: "R save data, write_csv, saveRDS, readRDS, write_xlsx, writexl, export Excel R, round-trip check"
post_type: "LESSON"
curriculum_id: "1.4.5"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-import"
course_title: "Importing Data into R"
course_lesson: "5"
course_total: "5"
course_landing: "R-Foundations-Import-Course.html"
course_prev: "Databases-and-Big-Files.html"
course_next: ""
catalog_blurb: "Export clean CSV, Excel, and RDS files with round-trip checks"
target_minutes: "12"
---

=== step === cover
## Saving and Exporting Data

<img src="www/lesson-scenes/Saving-and-Exporting-Data.webp" alt="Three herb seedling pots arranged in ascending height order inside a kraft-tan tray contrasted with three matching bare-root sprouts lying scrambled on a flat cream paper sheet" class="lesson-scene-img">

Maya runs a spring seed trial at a regional botanical conservatory. She tracked six trays of basil and thyme across three shade levels ordered carefully from `Low` to `Medium` to `High`, then saved the table as a CSV file to share with the greenhouse team.

When she opened that same CSV back in R the next morning, her summary sorted `High` first, `Low` second, and `Medium` last. Her fitted germination model would not fit inside a CSV table at all.

Nothing broke on export. Plain text simply forgets anything beyond flat characters: it has no way to store factor order, column types, or fitted models. Which file format should you write so the next reader gets exactly what they need?

=== step === concept
## Meet the Conservatory Seed Trial

Before exporting anything, build the six-tray seed trial table in R. Look closely at `shade`: it is an **ordered factor**, meaning R stores the custom rank `Low < Medium < High` rather than alphabetical order.

Run the code below to print the full table and verify how `sort()` orders `shade`.

```r
# Build the 6-tray conservatory seed trial with an ordered shade factor
suppressPackageStartupMessages(library(tibble))
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
seed_trial
sort(unique(seed_trial$shade))
#> # A tibble: 6 × 6
#>   tray  species shade  sown       light_hrs sprout_pct
#>   <chr> <chr>   <ord>  <date>         <int>      <dbl>
#> 1 T01   Basil   Low    2026-03-02        10         84
#> 2 T02   Thyme   Low    2026-03-02        10         80
#> 3 T03   Basil   Medium 2026-03-04         6         70
#> 4 T04   Thyme   Medium 2026-03-04         6         66
#> 5 T05   Basil   High   2026-03-06         2         56
#> 6 T06   Thyme   High   2026-03-06         2         52
#> [1] Low    Medium High  
#> Levels: Low < Medium < High
```

`sort()` prints `Low`, `Medium`, `High` with `Levels: Low < Medium < High`, matching the custom factor order rather than alphabetical order. Notice the other column types too: `tray` and `species` are text, `sown` is a `Date`, `light_hrs` is an integer (the `L` suffix in `10L`, `6L`, `2L` marks an exact whole number), and `sprout_pct` is a double-precision number.

=== step === concept
## Export a Table to Plain-Text CSV

When a partner garden or teammate works in Python, SQL, or a text editor, **CSV** (comma-separated values) is the safest universal format. Almost every data tool on earth can open it.

The code below writes `seed_trial` to a temporary `.csv` file with `readr::write_csv()`, then prints the raw lines stored on disk using `readLines()`. Each code block creates its own temporary file with `tempfile()` so it runs cleanly right in the page.

In your own R project, replace `tempfile(fileext = ".csv")` with a real file path such as `"seed_trial.csv"` (and do the same for the other file formats later in this lesson).

```r
# Write seed_trial to a plain-text CSV and print the raw file lines
suppressPackageStartupMessages({ library(readr); library(tibble) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
csv_path <- tempfile(fileext = ".csv")
write_csv(seed_trial, csv_path)
cat(readLines(csv_path), sep = "\n")
#> tray,species,shade,sown,light_hrs,sprout_pct
#> T01,Basil,Low,2026-03-02,10,84
#> T02,Thyme,Low,2026-03-02,10,80
#> T03,Basil,Medium,2026-03-04,6,70
#> T04,Thyme,Medium,2026-03-04,6,66
#> T05,Basil,High,2026-03-06,2,56
#> T06,Thyme,High,2026-03-06,2,52
```

Look at that file content: just seven lines of plain text separated by commas. Nowhere in those lines does R write down that `shade` was an ordered factor with levels `Low < Medium < High`.

=== step === quiz
## Predict What CSV Brings Back

If you immediately read that CSV file back into R with `read_csv()`, what will `class(back_csv$shade)` return?

::predict {"correct":2, "gate":true, "code":"back_csv <- read_csv(csv_path, show_col_types = FALSE)\nclass(back_csv$shade)", "ok":"Right. A CSV stores only text and commas, so read_csv() brings shade back as a plain character column with no factor order.", "no":"Look at the raw CSV lines: they contain only the words Low, Medium, and High with no metadata header telling R that shade is ordered or numeric."}
- ordered factor
- character
- numeric
::hint Plain-text CSV files have no hidden header describing R factor levels or ranking.

=== step === concept
## What Plain Text Keeps and What It Drops

A **round-trip check** means writing an object to disk, reading it right back into R, and inspecting what survived. That quick test shows you the exact cost of a plain-text export.

Run the round-trip below to check every column class with `sapply()` and see how `sort()` now arranges `shade`.

```r
# Round-trip seed_trial through CSV and inspect column classes and shade order
suppressPackageStartupMessages({ library(readr); library(tibble) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
csv_path <- tempfile(fileext = ".csv")
write_csv(seed_trial, csv_path)
back_csv <- read_csv(csv_path, show_col_types = FALSE)
sapply(back_csv, class)
sort(unique(back_csv$shade))
#>        tray     species       shade        sown   light_hrs  sprout_pct 
#> "character" "character" "character"      "Date"   "numeric"   "numeric" 
#> [1] "High"   "Low"    "Medium"
```

Two details matter here. First, `shade` dropped from an ordered factor to plain `character`, so `sort()` flips it alphabetically into `"High"`, `"Low"`, `"Medium"`. Second, `light_hrs` shifted from `integer` to `numeric` (double), while `read_csv()` re-parses `sown` as `Date` because ISO `YYYY-MM-DD` text like `2026-03-02` is unambiguous (the CSV file itself stored no type tag).

=== step === concept
## Why write_csv() Beats Base write.csv()

Before moving on from CSV, watch out for a similarly named base R function, `write.csv()`, with a dot instead of an underscore. By default it adds extra quotes around text and writes an unnamed column of row numbers (`"1"`, `"2"`, ...) that adds an unwanted extra column when you re-import.

Compare the first three lines produced by each writer on `seed_trial`.

```r
# Compare the first three lines written by base write.csv() and readr::write_csv()
suppressPackageStartupMessages({ library(readr); library(tibble) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
base_path <- tempfile(fileext = ".csv")
write.csv(seed_trial, base_path)
cat("--- write.csv() ---\n")
cat(readLines(base_path, n = 3), sep = "\n")
readr_path <- tempfile(fileext = ".csv")
write_csv(seed_trial, readr_path)
cat("--- write_csv() ---\n")
cat(readLines(readr_path, n = 3), sep = "\n")
#> --- write.csv() ---
#> "","tray","species","shade","sown","light_hrs","sprout_pct"
#> "1","T01","Basil","Low",2026-03-02,10,84
#> "2","T02","Thyme","Low",2026-03-02,10,80
#> --- write_csv() ---
#> tray,species,shade,sown,light_hrs,sprout_pct
#> T01,Basil,Low,2026-03-02,10,84
#> T02,Thyme,Low,2026-03-02,10,80
```

In the first three lines from `write.csv()`, notice the extra `"","tray"` header and the `"1","T01"` row-number column alongside quotes around every text value. In the last three lines, `readr::write_csv()` starts cleanly at `tray,species` and writes standard UTF-8 text so accents and symbols display consistently across tools.

=== step === quiz
## Check CSV Round-Trip Behavior

Select every statement that is TRUE when you export `seed_trial` with `readr::write_csv()` and read it back with `readr::read_csv()`.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Correct. CSV keeps ISO dates and omits row numbers with write_csv(), drops factor order to character, and cannot hold fitted R models.", "no":"Re-check what appeared in the raw CSV lines and the round-trip column classes. Three of these statements match the output."}
- The shade column returns as character text instead of an ordered factor.
- Dates written in ISO format (YYYY-MM-DD) are parsed back as Date values.
- A fitted germination model can be stored directly as part of the CSV file.
- readr::write_csv() omits the extra row-number column by default.
::hint Remember that a CSV file stores only flat rows of comma-separated text, with no R metadata or model objects.

=== step === concept
## Preserve Exact Types With saveRDS() and readRDS()

When the next reader is another R script, plain text forces you to rebuild factor levels and column types from scratch every single time. R's native **RDS format** (`.rds`) saves one R object in binary form with all of its metadata intact.

Use `saveRDS()` to write the object and `readRDS()` to load it into any variable name you pick. Run the block below to confirm `identical()` returns `TRUE`.

```r
# Save seed_trial as an RDS file and confirm exact round-trip fidelity
suppressPackageStartupMessages(library(tibble))
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
rds_path <- tempfile(fileext = ".rds")
saveRDS(seed_trial, rds_path)
back_rds <- readRDS(rds_path)
identical(seed_trial, back_rds)
is.ordered(back_rds$shade)
levels(back_rds$shade)
#> [1] TRUE
#> [1] TRUE
#> [1] "Low"    "Medium" "High"  
```

Every detail survived: `identical()` is `TRUE`, `light_hrs` stayed `integer`, and `shade` kept both its ordered class and its `Low`, `Medium`, `High` levels. Unlike `save()` and `load()`, which restore multiple `.RData` objects under hidden old names that can overwrite variables in your workspace, `saveRDS()` stores one object and `readRDS()` lets you assign a clean name explicitly.

=== step === concept
## Save Models and Lists in One .rds File

Because `.rds` stores any single R object, you are not limited to flat tables. You can bundle a tibble and a fitted `lm()` model inside one named `list()`, save that single object to disk, and generate predictions immediately after loading it back.

Run the block below to save both `seed_trial` and a linear model where the formula `sprout_pct ~ light_hrs` models sprout percentage from light hours, then pass `newdata = data.frame(light_hrs = 8)` to predict germination for a new 8-hour tray.

```r
# Bundle the seed trial tibble and a linear model into one RDS file
suppressPackageStartupMessages(library(tibble))
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
sprout_fit <- lm(sprout_pct ~ light_hrs, data = seed_trial)
bundle_path <- tempfile(fileext = ".rds")
saveRDS(list(trays = seed_trial, fit = sprout_fit), bundle_path)
loaded_bundle <- readRDS(bundle_path)
names(loaded_bundle)
predict(loaded_bundle$fit, newdata = data.frame(light_hrs = 8))
#> [1] "trays" "fit"  
#>  1 
#> 75 
```

`names(loaded_bundle)` returns `"trays"` and `"fit"`, confirming both objects survived inside one file. `predict()` returns `75`, meaning 75% predicted sprouting at 8 hours of light, halfway between the 68% average at 6 hours (70 and 66) and the 82% average at 10 hours (84 and 80).

The downside of `.rds` is reach: Excel, Python, and SQL cannot open it directly. Use `.rds` between R scripts, never for non-R collaborators.

=== step === quiz
## Complete the RDS Round-Trip

Fill in the two blanks so an ordered factor survives saving and loads back into a variable name you choose.

::fill-blank {"gate":true, "prompt":"To keep an ordered factor intact for another R script, write the object with ___ and load it into a chosen variable name with ___.", "blanks":["saveRDS()", "readRDS()"], "bank":["saveRDS()", "readRDS()", "write_csv()", "read_csv()", "load()"], "ok":"Exactly right. saveRDS() writes one exact R object and readRDS() returns it so you can assign any variable name.", "no":"Look for the base R pair that saves a single R object and returns its value for assignment rather than writing plain text or restoring hidden names."}
::hint Avoid load(), which restores old variable names silently into your workspace.

=== step === widget
## Why Preserved Order Matters in Plots

When `shade` stays ordered as `Low`, `Medium`, `High`, the average sprout rate steps cleanly downward from `82` (the Low trays, 84 and 80) to `68` (Medium, 70 and 66) to `54` (High, 56 and 52). A plain CSV export loses that rank and sorts `High` (54), `Low` (82), `Medium` (68) instead.

Switch between `bar`, `line`, and `point` below to inspect the same three means in true shade order, then press Run to see the chart rendered in R. In the `line` view, true shade order draws a steady downward slope (82 to 68 to 54), whereas alphabetical CSV order would create a misleading peak at `Low`.

The widget uses `ggplot2` to draw the chart. Notice how the code wraps `shade` in `ordered(shade, levels = c("Low", "Medium", "High"))` explicitly, the same order `.rds` keeps automatically.

::widget chart-plotter {"data":[{"x":"Low","y":82},{"x":"Medium","y":68},{"x":"High","y":54}],"geoms":["bar","line","point"],"x":"shade","y":"sprout_pct","code":{"bar":"ggplot(df, aes(ordered(shade, levels = c(\"Low\", \"Medium\", \"High\")), sprout_pct)) +\n  geom_col() +\n  labs(x = \"shade\")","line":"ggplot(df, aes(ordered(shade, levels = c(\"Low\", \"Medium\", \"High\")), sprout_pct, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"shade\")","point":"ggplot(df, aes(ordered(shade, levels = c(\"Low\", \"Medium\", \"High\")), sprout_pct)) +\n  geom_point(size = 3) +\n  labs(x = \"shade\")"}}

=== step === concept
## Export Multi-Sheet Workbooks With writexl

Suppose the conservatory director wants one Excel file to open directly: a `Trays` tab with the raw observations and a `Summary` tab with the shade averages. `writexl::write_xlsx()` writes clean `.xlsx` workbooks with no Excel app required.

Pass a named `list()` of data frames to `write_xlsx()`. Each list name becomes a tab in the workbook. Run the code below to write both tabs, list them with `readxl::excel_sheets()`, and read the `Summary` tab back.

```r
# Write two named sheets to one Excel workbook and read back the Summary tab
suppressPackageStartupMessages({ library(tibble); library(writexl); library(readxl) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
shade_summary <- tibble(
  shade = ordered(c("Low", "Medium", "High"), levels = c("Low", "Medium", "High")),
  mean_sprout = c(82, 68, 54), trays = c(2L, 2L, 2L)
)
xlsx_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Trays = seed_trial, Summary = shade_summary), xlsx_path)
excel_sheets(xlsx_path)
read_excel(xlsx_path, sheet = "Summary")
#> [1] "Trays"   "Summary"
#> # A tibble: 3 × 3
#>   shade  mean_sprout trays
#>   <chr>        <dbl> <dbl>
#> 1 Low             82     2
#> 2 Medium          68     2
#> 3 High            54     2
```

`excel_sheets()` prints `"Trays"` and `"Summary"`, matching the names inside the `list()`. In the `Summary` tab read-back, `shade` already returned as `<chr>` instead of `<ord>`, and `trays` shifted from integer to `<dbl>`.

=== step === concept
## Check What Excel Keeps and Drops

You saw `Summary` lose its ordered factor right away. Run the same class check on the `Trays` tab to see everything Excel keeps and drops on the full seed trial table. Because Excel date-time columns carry two class labels (`POSIXct` and `POSIXt`), `paste(class(x), collapse = "/")` joins them into one neat label per column.

```r
# Round-trip the Trays tab through Excel and inspect its column classes
suppressPackageStartupMessages({ library(tibble); library(writexl); library(readxl) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  species = c("Basil", "Thyme", "Basil", "Thyme", "Basil", "Thyme"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sown = as.Date(c("2026-03-02", "2026-03-02", "2026-03-04", "2026-03-04", "2026-03-06", "2026-03-06")),
  light_hrs = c(10L, 10L, 6L, 6L, 2L, 2L),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
xlsx_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Trays = seed_trial), xlsx_path)
back_trays <- read_excel(xlsx_path, sheet = "Trays")
sapply(back_trays, function(x) paste(class(x), collapse = "/"))
#>             tray          species            shade             sown 
#>      "character"      "character"      "character" "POSIXct/POSIXt" 
#>        light_hrs       sprout_pct 
#>        "numeric"        "numeric" 
```

Like CSV, Excel is great for sharing tables and weak for lossless R storage: `tray`, `species`, and `shade` all came back as `"character"`, `light_hrs` and `sprout_pct` came back as `"numeric"` (so `light_hrs` lost its integer type), and `sown` shifted from `Date` to `"POSIXct/POSIXt"` (R's standard date-time class).

=== step === quiz
## How Named Lists Become Excel Tabs

When you call `write_xlsx(list(Trays = seed_trial, Summary = shade_summary), xlsx_path)`, what do `"Trays"` and `"Summary"` become inside the workbook?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes. Each element name in the list passed to write_xlsx() becomes an Excel sheet tab name.", "no":"Look at what excel_sheets(xlsx_path) returned: it printed Trays and Summary."}
- Extra columns added to one single sheet
- The sheet tab names inside the Excel workbook
- Comments saved in the first row above the headers
::hint When write_xlsx() saved this named list earlier, excel_sheets() printed "Trays" and "Summary" as the workbook's separate worksheets.

=== step === concept
## Match Each Format to Its Next Reader

You have seen all three workhorses in action. One simple rule connects them: choose the export format for whoever opens the file next, not for how convenient it feels to write.

<img src="www/lesson-diagrams/Saving-and-Exporting-Data/format-by-reader.svg" alt="Three-card comparison matching cross-tool teammates to CSV with write_csv, another R script to RDS with saveRDS, and spreadsheet stakeholders to multi-sheet Excel with write_xlsx" class="lesson-diagram">

When the same project feeds multiple audiences, export twice from the same clean R object: one `.rds` copy for next week's R script, plus one `.csv` or `.xlsx` copy for teammates outside R.

=== step === concept
## What Survives Each Round Trip

Here is the full scorecard observed on our six-row conservatory seed trial when every format is written and immediately read back into R.

<img src="www/lesson-diagrams/Saving-and-Exporting-Data/roundtrip-matrix.svg" alt="Grid comparing CSV, Excel, and RDS round-trip preservation across table rows, ISO dates, integer type, ordered factor levels, and models or named lists" class="lesson-diagram">

Notice the tradeoff: `.rds` keeps all five R properties intact but opens only in R, while `.csv` and `.xlsx` travel widely across tools at the cost of factor order, integer type, and models or lists (and Excel also shifts `Date` to `POSIXct/POSIXt`).

=== step === quiz
## Choose the Right Format

Match each downstream reader to the export format that fits their job best.

::match {"gate":true, "prompt":"Pair each downstream reader with the right export format and writer.", "pairs":[["Another R script needing ordered levels and a model","RDS with saveRDS()"],["Python or SQL teammate needing universal plain text","CSV with write_csv()"],["Greenhouse director wanting Trays and Summary tabs","Excel with write_xlsx()"]], "ok":"Spot on. Matching format to reader avoids losing R metadata and gives non-R partners files they can open right away.", "no":"Think about what each reader opens and what R metadata must survive: only R reads RDS, Excel builds multi-tab workbooks, and plain text works across tools."}
::hint Ask two questions: does the next reader use R, and do they need multiple tabs?

=== step === tryit
## Round-Trip an Ordered Factor With RDS

Replace the two `____` blanks so `seed_trial` is written to `rds_path` in native R format, read back into `checked_trial`, and verified with `is.ordered(checked_trial$shade)` (which should print `TRUE`).

```r
# Save seed_trial to rds_path, read it back, and confirm shade stays ordered
suppressPackageStartupMessages(library(tibble))

seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
rds_path <- tempfile(fileext = ".rds")

____(seed_trial, rds_path)
checked_trial <- ____(rds_path)
is.ordered(checked_trial$shade)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?=([\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*checked_trial[ \\t]*(?:<-|=)(?![=])))\\1(?:(?:[^#\\n]*;)?[ \\t]*checked_trial[ \\t]*(?:<-|=)(?![=])|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*checked_trial[ \\t]*(?:<-|=)(?![=])))(?!(?=([\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?saveRDS[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?seed_trial[ \\t]*,[ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path|file[ \\t]*=[ \\t]*rds_path[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?seed_trial)[ \\t]*[)]|seed_trial[ \\t]*\\|>[ \\t]*(?:base::)?saveRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))\\2(?:(?:[^#\\n]*;)?[ \\t]*rds_path[ \\t]*(?:<-|=)(?![=])|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*rds_path[ \\t]*(?:<-|=)(?![=])))(?=(?=([\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?saveRDS[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?seed_trial[ \\t]*,[ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path|file[ \\t]*=[ \\t]*rds_path[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?seed_trial)[ \\t]*[)]|seed_trial[ \\t]*\\|>[ \\t]*(?:base::)?saveRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))\\3(?=((?:(?:[^#\\n]*;)?[ \\t]*checked_trial[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:(?:base::)?readRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)]|rds_path[ \\t]*\\|>[ \\t]*(?:base::)?readRDS[ \\t]*[(][ \\t]*[)])|[(][ \\t]*(?:(?:base::)?readRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)]|rds_path[ \\t]*\\|>[ \\t]*(?:base::)?readRDS[ \\t]*[(][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*checked_trial[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:(?:base::)?readRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)]|rds_path[ \\t]*\\|>[ \\t]*(?:base::)?readRDS[ \\t]*[(][ \\t]*[)])|[(][ \\t]*(?:(?:base::)?readRDS[ \\t]*[(][ \\t]*(?:file[ \\t]*=[ \\t]*)?rds_path[ \\t]*[)]|rds_path[ \\t]*\\|>[ \\t]*(?:base::)?readRDS[ \\t]*[(][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$)))))\\4(?:(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*[)]|checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*\\|>[ \\t]*(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*[)]|checked_trial(?:\\$shade|\\x5b\\x5b[ \\t]*(?:\"shade\"|\\x27shade\\x27)[ \\t]*\\x5d\\x5d)[ \\t]*\\|>[ \\t]*(?:base::)?is\\.ordered[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))[\\s\\S]*$", "gate":true, "ok":"Nice work. saveRDS() wrote the exact tibble and readRDS() brought shade back with its ordered levels intact.", "no":"Use saveRDS(seed_trial, rds_path) on the first blank line, checked_trial <- readRDS(rds_path) on the second, and keep is.ordered(checked_trial$shade)."}
::hint Use the base R writer whose name ends in RDS, paired with the matching reader that returns the object.
::solution
```r
# Save seed_trial to rds_path, read it back, and confirm shade stays ordered
suppressPackageStartupMessages(library(tibble))
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
rds_path <- tempfile(fileext = ".rds")
saveRDS(seed_trial, rds_path)
checked_trial <- readRDS(rds_path)
is.ordered(checked_trial$shade)
#> [1] TRUE
```

=== step === concept
## Run a Quick Round-Trip Check Before Sharing

Manual spot-checks are easy to skip on a busy Friday. Adding one `stopifnot()` block right below your export lines stops the script loudly if rows vanished, factor order disappeared, or an expected Excel sheet tab is missing.

Run the script below to test all three checks in one pass.

```r
# Assert row count, ordered factor, and sheet names right after exporting
suppressPackageStartupMessages({ library(tibble); library(writexl); library(readxl) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
rds_path <- tempfile(fileext = ".rds")
saveRDS(seed_trial, rds_path)
checked_rds <- readRDS(rds_path)
xlsx_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Trays = seed_trial), xlsx_path)
stopifnot(
  nrow(checked_rds) == nrow(seed_trial),
  is.ordered(checked_rds$shade),
  "Trays" %in% excel_sheets(xlsx_path)
)
cat("All export checks passed!\n")
#> All export checks passed!
```

When every condition holds, `stopifnot()` stays quiet and your confirmation message prints. If any export silently breaks later, R halts right there before the wrong file goes out.

=== step === quiz
## Order the Export Check Steps

Put the four steps of a reliable export workflow in the order you should run them.

::reorder {"gate":true, "prompt":"Arrange these export steps from first to last.", "ok":"Clean workflow. Write to the format your reader needs, read it back fresh, verify structure, and share only after the check passes.", "no":"Think chronologically: you cannot read a file back before writing it, and you should not send it before checking what came back."}
- Choose the format for the next reader and write the object to disk.
- Read the exported file back into a new temporary variable.
- Verify row counts, column classes, factor levels, or Excel sheet names.
- Share the file once the read-back matches what the next reader needs.
::hint Verification always sits between reading the file back and sending it out.

=== step === tryit
## Export a Two-Sheet Excel Workbook

Replace the two `____` blanks so `seed_trial` and `shade_summary` are written to `xlsx_path` as tabs named `Trays` and `Summary`, then list the tabs in the finished file (which should print `"Trays"` and `"Summary"`).

```r
# Export Trays and Summary sheets to xlsx_path, then list the sheet names
suppressPackageStartupMessages({ library(tibble); library(writexl); library(readxl) })

seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
shade_summary <- tibble(
  shade = ordered(c("Low", "Medium", "High"), levels = c("Low", "Medium", "High")),
  mean_sprout = c(82, 68, 54)
)
xlsx_path <- tempfile(fileext = ".xlsx")

____(list(Trays = seed_trial, Summary = shade_summary), xlsx_path)
____(xlsx_path)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?=([\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:writexl::)?write_xlsx[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)][ \\t]*,[ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path|path[ \\t]*=[ \\t]*xlsx_path[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)])(?:[ \\t]*,[ \\t]*col_names[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)][ \\t]*\\|>[ \\t]*(?:writexl::)?write_xlsx[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path(?:[ \\t]*,[ \\t]*col_names[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))\\1(?:(?:[^#\\n]*;)?[ \\t]*xlsx_path[ \\t]*(?:<-|=)(?![=])|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*xlsx_path[ \\t]*(?:<-|=)(?![=])))(?=(?=([\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:writexl::)?write_xlsx[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)][ \\t]*,[ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path|path[ \\t]*=[ \\t]*xlsx_path[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)])(?:[ \\t]*,[ \\t]*col_names[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?list[ \\t]*[(][ \\t]*(?:(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial[ \\t]*,[ \\t]*(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary|(?:\"Summary\"|\\x27Summary\\x27|Summary)[ \\t]*=[ \\t]*shade_summary[ \\t]*,[ \\t]*(?:\"Trays\"|\\x27Trays\\x27|Trays)[ \\t]*=[ \\t]*seed_trial)[ \\t]*[)][ \\t]*\\|>[ \\t]*(?:writexl::)?write_xlsx[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path(?:[ \\t]*,[ \\t]*col_names[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))\\2(?:(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path[ \\t]*[)]|xlsx_path[ \\t]*\\|>[ \\t]*(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))|[^\\n]*\\n(?:[\\s\\S]*?\\n)?(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path[ \\t]*[)][ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*(?:path[ \\t]*=[ \\t]*)?xlsx_path[ \\t]*[)]|xlsx_path[ \\t]*\\|>[ \\t]*(?:readxl::)?excel_sheets[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?=\\n|$))))[\\s\\S]*$", "gate":true, "ok":"All done. write_xlsx() created both named tabs and excel_sheets() confirmed they are saved inside xlsx_path.", "no":"Use write_xlsx() from writexl on the first blank line to write the named list to xlsx_path, then call excel_sheets(xlsx_path) on the second."}
::hint The writer comes from writexl and the tab-listing helper comes from readxl.
::solution
```r
# Export Trays and Summary sheets to xlsx_path, then list the sheet names
suppressPackageStartupMessages({ library(tibble); library(writexl); library(readxl) })
seed_trial <- tibble(
  tray = c("T01", "T02", "T03", "T04", "T05", "T06"),
  shade = ordered(c("Low", "Low", "Medium", "Medium", "High", "High"),
                  levels = c("Low", "Medium", "High")),
  sprout_pct = c(84, 80, 70, 66, 56, 52)
)
shade_summary <- tibble(
  shade = ordered(c("Low", "Medium", "High"), levels = c("Low", "Medium", "High")),
  mean_sprout = c(82, 68, 54)
)
xlsx_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Trays = seed_trial, Summary = shade_summary), xlsx_path)
excel_sheets(xlsx_path)
#> [1] "Trays"   "Summary"
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [readr: write_delim() and write_csv() reference](https://readr.tidyverse.org/reference/write_delim.html)
- [R base manual: Serialization interface for single objects (saveRDS and readRDS)](https://stat.ethz.ch/R-manual/R-devel/library/base/html/readRDS.html)
- [rOpenSci writexl documentation: Export data frames to Excel xlsx](https://docs.ropensci.org/writexl/)
- [R for Data Science (2e): Data import and writing to a file](https://r4ds.hadley.nz/data-import.html)

=== step === complete
## Ready to Export and Verify

You can now choose between plain-text CSV with `readr::write_csv()`, multi-sheet Excel workbooks with `writexl::write_xlsx()`, and exact single-object snapshots with `saveRDS()` and `readRDS()` based on who reads the file next.

Every time you export, read the file back into a fresh variable and check column classes, factor levels, or sheet names before anyone else opens it.
