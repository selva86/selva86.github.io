---
title: "Importing Data Lesson 2: Reading Excel and Other Formats"
description: "Read multi-sheet Excel workbooks with readxl and import labelled SPSS, Stata, and SAS files safely with haven."
keywords: "read excel in R, readxl, read_excel, excel_sheets, haven, read_sav, read_dta, read_sas, as_factor, labelled columns"
post_type: "LESSON"
curriculum_id: "1.4.2"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-import"
course_title: "Importing Data into R"
course_lesson: "2"
course_total: "5"
course_landing: "R-Foundations-Import-Course.html"
course_prev: "Reading-CSV-and-Delimited-Files.html"
course_next: "JSON-and-Web-Data.html"
target_minutes: "13"
catalog_blurb: "Import messy Excel sheets and labelled survey files cleanly into R."
---

=== step === cover

## Reading Excel and Other Formats

<img src="www/lesson-scenes/Reading-Excel-and-Other-Formats.webp" alt="Offset layered spreadsheet tabs with a messy top tan sheet over a clean emerald grid, beside a dark tile revealing a hidden amber label tag" class="lesson-scene-img">

You work in a regional university grant office reviewing annual research awards across departments. Finance emails a single Excel workbook where the first tab is a cover memo, the real awards table sits on the second tab beneath report banners, and a pending award reads `"TBD"` instead of staying blank.

Then a partner foundation sends a short SPSS survey where department satisfaction is stored as bare numbers (`1`, `2`, `3`, and `99`) with hidden text labels attached behind each code.

If you blindly import the first sheet or average those bare numbers, what silently goes wrong?

=== step === concept

## One file, multiple sheets

A CSV file holds a single flat grid, so `read_csv()` always knows which table to read. An Excel workbook bundles several named sheets inside one `.xlsx` file, and `read_excel()` grabs **sheet 1 by default**.

Before reading anything, list the tab names with `excel_sheets()`, then pass the tab you actually want to `sheet`. Both `excel_sheets()` and `read_excel()` come from `readxl`. In the runnable block below, `writexl` and `tempfile()` build a temporary demo file inside this session so you can list its tabs and read the `"Awards"` tab directly.

```r
# Build a two-sheet grant workbook and inspect its tab names
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
})

notes <- tibble(info = c("Annual grant export", "Contact: Grant Office"))
awards <- tibble(
  dept = c("Biology", "History", "Physics"),
  grant_usd = c(18500, 9200, 24000)
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Notes = notes, Awards = awards), xl_path)

excel_sheets(xl_path)
#> [1] "Notes"  "Awards"
read_excel(xl_path, sheet = "Awards")
#> # A tibble: 3 × 2
#>   dept    grant_usd
#>   <chr>       <dbl>
#> 1 Biology     18500
#> 2 History      9200
#> 3 Physics     24000
```

Calling `excel_sheets()` first guarantees you never spend ten minutes cleaning a cover memo by accident. Here, `"Notes"` is the default first tab, so passing `sheet = "Awards"` jumps straight to the three grant rows.

=== step === concept

## Picking a sheet by name or position

You can tell `read_excel()` which sheet to import either by its **name** (`"Awards"`) or by its **tab position** (`2`). Both return the exact same tibble, as `identical()` confirms below.

```r
# Compare selecting the Awards sheet by name versus by tab position
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
})

notes <- tibble(info = c("Annual grant export", "Contact: Grant Office"))
awards <- tibble(
  dept = c("Biology", "History", "Physics"),
  grant_usd = c(18500, 9200, 24000)
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Notes = notes, Awards = awards), xl_path)

by_name <- read_excel(xl_path, sheet = "Awards")
by_pos  <- read_excel(xl_path, sheet = 2)
identical(by_name, by_pos)
#> [1] TRUE
```

`identical()` prints `[1] TRUE`, confirming both calls return the exact same table. Prefer **sheet names** in scripts you reuse. If finance inserts a new `"Executive Summary"` tab at the front next quarter, `sheet = 2` silently grabs the wrong table, while `sheet = "Awards"` still lands on the right one.

=== step === quiz

## Check: Find the right sheet

A workbook has three tabs in this order: `"Notes"`, `"Awards"`, and `"Summary"`. Predict which tab `read_excel()` imports when you leave out the `sheet` argument.

::predict {"correct":1, "gate":true, "code":"read_excel(xl_path) # tabs: Notes, Awards, Summary", "ok":"Right: read_excel() always defaults to sheet 1, which is Notes here.", "no":"Remember the default rule: without a sheet argument, read_excel() always reads the very first tab in the workbook."}
- Notes, because `read_excel()` reads sheet 1 by default
- Awards, because it contains numeric data
- Summary, because it is the last tab
::hint Check the order of the tabs listed in the comment: position 1 is always the default.

=== step === concept

## Skipping messy header rows

Even after picking the right tab, real spreadsheets are built for human eyes, not code. People often type a report title on row 1 and a date stamp on row 2, pushing the real column names down to row 3.

Run the block below to compare the raw import with **skip = 2**, which drops the top two rows before reading headers. The first call pulls row 1 into the headers as `Annual Grant Ledger`, `...2`, and `...3` (in the console, `readxl` also prints a `New names` note for the blank headers).

```r
# Compare reading a sheet with title rows at skip = 0 versus skip = 2
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
})

awards_raw <- tibble(
  c1 = c("Annual Grant Ledger", "Updated June 2026", "dept", "Biology", "History", "Physics", "Nursing", "Music"),
  c2 = c(NA, NA, "grant_usd", "18500", "9200", "TBD", "14800", "6500"),
  c3 = c(NA, NA, "status", "Funded", "Funded", "Pending", "Funded", "Funded")
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Awards = awards_raw), xl_path, col_names = FALSE)

read_excel(xl_path, sheet = "Awards")
#> # A tibble: 7 × 3
#>   `Annual Grant Ledger` ...2      ...3   
#>   <chr>                 <chr>     <chr>  
#> 1 Updated June 2026     <NA>      <NA>   
#> 2 dept                  grant_usd status 
#> 3 Biology               18500     Funded 
#> 4 History               9200      Funded 
#> 5 Physics               TBD       Pending
#> 6 Nursing               14800     Funded 
#> 7 Music                 6500      Funded 
read_excel(xl_path, sheet = "Awards", skip = 2)
#> # A tibble: 5 × 3
#>   dept    grant_usd status 
#>   <chr>   <chr>     <chr>  
#> 1 Biology 18500     Funded 
#> 2 History 9200      Funded 
#> 3 Physics TBD       Pending
#> 4 Nursing 14800     Funded 
#> 5 Music   6500      Funded 
```

With `skip = 2`, row 3 becomes the header (`dept`, `grant_usd`, `status`) and rows 4 through 8 become the five clean records. Notice `"TBD"` sitting in Physics: we will fix that placeholder shortly.

=== step === concept

## Locking in a cell range

Banner rows at the top are only half the problem. Many grant sheets also add a footer total below the table or a side note to the right, and `skip` alone cannot trim the bottom or right edge.

<img src="www/lesson-diagrams/Reading-Excel-and-Other-Formats/excel-workbook-map.svg" alt="Diagram of the two-sheet workbook grants_2026.xlsx highlighting the Awards tab, two skipped banner rows, the selected rectangle A3:C8, and an excluded footer note on row 9" class="lesson-diagram">

The **range** argument names the exact sheet and cell rectangle in Excel notation (`"Awards!A3:C8"`, where `!` separates the sheet name from the top-left:bottom-right cells). Watch it grab rows 3 to 8 while leaving out both the two title rows above and the footer note on row 9.

```r
# Extract only rows 3 to 8 so title and footer rows stay out
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
})

awards_raw <- tibble(
  c1 = c("Annual Grant Ledger", "Updated June 2026", "dept", "Biology", "History", "Physics", "Nursing", "Music", "Total confirmed: 49000"),
  c2 = c(NA, NA, "grant_usd", "18500", "9200", "TBD", "14800", "6500", NA),
  c3 = c(NA, NA, "status", "Funded", "Funded", "Pending", "Funded", "Funded", NA)
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Awards = awards_raw), xl_path, col_names = FALSE)

read_excel(xl_path, range = "Awards!A3:C8")
#> # A tibble: 5 × 3
#>   dept    grant_usd status 
#>   <chr>   <chr>     <chr>  
#> 1 Biology 18500     Funded 
#> 2 History 9200      Funded 
#> 3 Physics TBD       Pending
#> 4 Nursing 14800     Funded 
#> 5 Music   6500      Funded 
```

The returned tibble is `5 x 3` (Biology through Music), with both top banner rows and footer row 9 (`"Total confirmed: 49000"`) excluded. Passing `"Awards!A3:C8"` selects both the sheet and the exact corners in one string, so you do not need a separate `sheet` or `skip` argument.

=== step === quiz

## Check: Trim the mess

Fill in the three slots to summarize how `readxl` inspects and trims a messy workbook.

::fill-blank {"gate":true, "prompt":"First list tab names with ___, drop title rows above the header with ___, and lock the exact cell rectangle with ___.", "blanks":["excel_sheets","skip","range"], "bank":["excel_sheets","skip","range","sheet","read_csv","col_names"], "ok":"Spot on: excel_sheets reveals every tab name, skip drops banner rows at the top, and range locks both corners of the table.", "no":"Match each job to its tool: listing tabs comes from excel_sheets, dropping top rows uses skip, and bounding the cells uses range."}
::hint One blank is a function name; the other two are arguments to read_excel().

=== step === concept

## Turn Custom Placeholders Into NA

With the banners and footer trimmed, one cell problem remains inside the table: row 3 reads `Physics`, `"TBD"`, and `Pending`, so `grant_usd` is stored as `<chr>` character text instead of `<dbl>` numeric values. One text placeholder inside a column of numbers stops `mean()` and `sum()` from working.

The **na** argument marks strings that represent missing values (`na = c("", "TBD")`). Keeping `""` preserves Excel's blank-as-`NA` rule instead of overwriting it. On a real mixed Excel sheet, `read_excel()` turns `"TBD"` into `NA` and reads the column directly as `<dbl>`.

```r
# Turn TBD placeholders into real NA values during import
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
})

awards_raw <- tibble(
  c1 = c("Annual Grant Ledger", "Updated June 2026", "dept", "Biology", "History", "Physics", "Nursing", "Music"),
  c2 = c(NA, NA, "grant_usd", "18500", "9200", "TBD", "14800", "6500"),
  c3 = c(NA, NA, "status", "Funded", "Funded", "Pending", "Funded", "Funded")
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Awards = awards_raw), xl_path, col_names = FALSE)

read_excel(xl_path, sheet = "Awards", skip = 2, na = c("", "TBD"))
#> # A tibble: 5 × 3
#>   dept    grant_usd status 
#>   <chr>   <chr>     <chr>  
#> 1 Biology 18500     Funded 
#> 2 History 9200      Funded 
#> 3 Physics <NA>      Pending
#> 4 Nursing 14800     Funded 
#> 5 Music   6500      Funded 
```

Physics is now `NA` (printed as `<NA>`). It still shows `<chr>` here because our temp demo placed the header text "grant_usd" and the amounts together inside one R vector (`c2`), which we will convert to numeric next.

=== step === concept

## Convert Text Digits to Numbers

Because an R vector `c()` holds only one type, combining the header text "grant_usd" with numbers turned `c2` into text in our temp file, and real Excel exports sometimes store numbers as text too.

Pipe the imported table into `mutate()` (from `dplyr`, returning a tibble with that column replaced) and `as.numeric()` to turn the digit strings into `<dbl>`.

```r
# Convert the demo text digits in grant_usd to numeric <dbl> values
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
  library(dplyr)
})

awards_raw <- tibble(
  c1 = c("Annual Grant Ledger", "Updated June 2026", "dept", "Biology", "History", "Physics", "Nursing", "Music"),
  c2 = c(NA, NA, "grant_usd", "18500", "9200", "TBD", "14800", "6500"),
  c3 = c(NA, NA, "status", "Funded", "Funded", "Pending", "Funded", "Funded")
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Awards = awards_raw), xl_path, col_names = FALSE)

clean_awards <- read_excel(xl_path, sheet = "Awards", skip = 2, na = c("", "TBD")) |>
  mutate(grant_usd = as.numeric(grant_usd))
clean_awards
#> # A tibble: 5 × 3
#>   dept    grant_usd status 
#>   <chr>       <dbl> <chr>  
#> 1 Biology     18500 Funded 
#> 2 History      9200 Funded 
#> 3 Physics        NA Pending
#> 4 Nursing     14800 Funded 
#> 5 Music        6500 Funded 
```

Now `grant_usd` is `<dbl>` with `NA` in row 3, and because `na` already turned `"TBD"` into `NA`, `as.numeric()` parses the remaining digits cleanly, whereas leaving `"TBD"` in would trigger R's `"NAs introduced by coercion"` warning when unrecognized text turns into missing values.

=== step === concept

## Verify Numeric Summaries After Cleaning

With `"TBD"` replaced by `NA` and `grant_usd` converted to `<dbl>`, confirm that math runs cleanly across the funded rows.

```r
# Compute the mean award across the four funded departments
suppressPackageStartupMessages({
  library(readxl)
  library(writexl)
  library(tibble)
  library(dplyr)
})

awards_raw <- tibble(
  c1 = c("Annual Grant Ledger", "Updated June 2026", "dept", "Biology", "History", "Physics", "Nursing", "Music"),
  c2 = c(NA, NA, "grant_usd", "18500", "9200", "TBD", "14800", "6500"),
  c3 = c(NA, NA, "status", "Funded", "Funded", "Pending", "Funded", "Funded")
)
xl_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Awards = awards_raw), xl_path, col_names = FALSE)

clean_awards <- read_excel(xl_path, sheet = "Awards", skip = 2, na = c("", "TBD")) |>
  mutate(grant_usd = as.numeric(grant_usd))
mean(clean_awards$grant_usd, na.rm = TRUE)
#> [1] 12250
```

All four funded awards (Biology, History, Nursing, and Music) average `$12,250` (`(18500 + 9200 + 14800 + 6500) / 4`), confirming that `na.rm = TRUE` skips Physics (`NA`) instead of letting it block `mean()`.

=== step === quiz

## Check: Spot the column type

Suppose finance sends an Excel sheet where four rows of `grant_usd` are numbers (`18500`, `9200`, `14800`, `6500`) and one row is `"TBD"`. If you forget the `na` argument, what column type does `read_excel()` return for `grant_usd`?

::predict {"correct":2, "gate":true, "code":"read_excel(xl_path, sheet = \"Awards\", skip = 2) # grant_usd has \"TBD\"", "ok":"Yes: a single text entry like TBD forces the whole column to character text.", "no":"Every cell in an R vector must share one type. Text like TBD cannot be stored as a number, so R falls back to character."}
- `<dbl>` (numeric, with `"TBD"` turned into `NA`)
- `<chr>` (character text, blocking math)
- `<lgl>` (logical true or false)
- `<fct>` (categorical factor)
::hint R does not automatically guess that "TBD" means missing unless you tell it via na.

=== step === widget

## Compare the four funded awards

Once the workbook is cleaned, you can plot the amounts immediately. Below are the four funded departments from our grant ledger (Physics is left out because its amount is still `NA`). Switch between `bar` and `point` to compare the same four awards, then press Run to render the plot in R.

::widget chart-plotter {"data":[{"x":"Biology","y":18500},{"x":"History","y":9200},{"x":"Nursing","y":14800},{"x":"Music","y":6500}], "geoms":["bar","point"], "x":"dept", "y":"grant_usd"}

Bars show each award's height from zero, while points highlight the gaps between amounts (`6500` up to `18500`). Both plot cleanly only because `"TBD"` became `NA` and the banner rows were dropped first.

=== step === tryit

## Try it: Extract a clean Excel table

A colleague saved a new workbook at `grants_path` with two tabs: `"Summary"` (draft notes) and `"Grants"` (two banner rows, then `dept`, `amount_usd`, and `status`, with `"TBD"` in Art). Replace the three `____` blanks so `read_excel()` selects the `"Grants"` tab by name, skips the two banner rows, and treats `"TBD"` as `NA`.

```r
# Build a two-sheet Excel file, then extract the Grants table cleanly
suppressPackageStartupMessages(library(readxl))
suppressPackageStartupMessages(library(writexl))
suppressPackageStartupMessages(library(tibble))
suppressPackageStartupMessages(library(dplyr))

summary_tab <- tibble(note = c("Internal Draft", "Do not analyze"))
grants_raw <- tibble(
  c1 = c("Department Grants", "Spring Cycle", "dept", "Chemistry", "Art", "Geology", "Math"),
  c2 = c(NA, NA, "amount_usd", "12000", "TBD", "8500", "9500"),
  c3 = c(NA, NA, "status", "Funded", "Pending", "Funded", "Funded")
)
grants_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Summary = summary_tab, Grants = grants_raw), grants_path, col_names = FALSE)

grants <- read_excel(grants_path, sheet = ____, skip = ____, na = c("", ____)) |>
  mutate(amount_usd = as.numeric(amount_usd))
grants
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*grants[ \\t]*(?:<-|=)[ \\t]*(?:readxl::)?read_excel[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:path[ \\t]*=[ \\t]*)?grants_path(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?(?:path[ \\t]*=[ \\t]*)?grants_path(?=[ \\t,)\\n#]))(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*sheet[ \\t]*=[ \\t]*(?:\"Grants\"|'Grants')(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?sheet[ \\t]*=[ \\t]*(?:\"Grants\"|'Grants')(?=[ \\t,)\\n#]))(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*skip[ \\t]*=[ \\t]*2L?(?![0-9.a-zA-Z_])(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?skip[ \\t]*=[ \\t]*2L?(?![0-9.a-zA-Z_])(?=[ \\t,)\\n#]))(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*na[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|[A-Za-z0-9_.]+)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*)*(?:\"TBD\"|'TBD')(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\"[^\"\\n]*\"|'[^'\\n]*'|[A-Za-z0-9_.]+))*[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|(?:\"TBD\"|'TBD'))(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?na[ \\t]*=[ \\t]*(?:c[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|[A-Za-z0-9_.]+)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*)*(?:\"TBD\"|'TBD')(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\"[^\"\\n]*\"|'[^'\\n]*'|[A-Za-z0-9_.]+))*[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|(?:\"TBD\"|'TBD'))(?=[ \\t,)\\n#]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])[\\s\\S]*$", "gate":true, "ok":"Clean import! You picked Grants by name, skipped both title rows, and converted TBD into NA.", "no":"Check all three blanks inside read_excel(): quote the sheet name Grants, pass skip = 2, and include \"TBD\" inside na."}
::hint Sheet names and placeholder strings must be wrapped in quotes, while skip takes a plain integer.
::hint Use sheet = "Grants", skip = 2, and na = c("", "TBD").
::solution
```r
# Build a two-sheet Excel file, then extract the Grants table cleanly
suppressPackageStartupMessages(library(readxl))
suppressPackageStartupMessages(library(writexl))
suppressPackageStartupMessages(library(tibble))
suppressPackageStartupMessages(library(dplyr))

summary_tab <- tibble(note = c("Internal Draft", "Do not analyze"))
grants_raw <- tibble(
  c1 = c("Department Grants", "Spring Cycle", "dept", "Chemistry", "Art", "Geology", "Math"),
  c2 = c(NA, NA, "amount_usd", "12000", "TBD", "8500", "9500"),
  c3 = c(NA, NA, "status", "Funded", "Pending", "Funded", "Funded")
)
grants_path <- tempfile(fileext = ".xlsx")
write_xlsx(list(Summary = summary_tab, Grants = grants_raw), grants_path, col_names = FALSE)

grants <- read_excel(grants_path, sheet = "Grants", skip = 2, na = c("", "TBD")) |>
  mutate(amount_usd = as.numeric(amount_usd))
grants
#> # A tibble: 4 × 3
#>   dept      amount_usd status 
#>   <chr>          <dbl> <chr>  
#> 1 Chemistry      12000 Funded 
#> 2 Art               NA Pending
#> 3 Geology         8500 Funded 
#> 4 Math            9500 Funded 
```

=== step === concept

## Beyond Excel: SPSS, Stata, and SAS

Now suppose a partner foundation sends you the department satisfaction survey saved from SPSS, Stata, or SAS. Unlike CSV or Excel, those formats store numeric codes (like `1`, `2`, `3`) **alongside attached text labels** (like `"Low"`, `"Medium"`, `"High"`).

Compare Excel against the three statistical formats that `haven` reads:

| Software | File extension | Reader function | Package |
|---|---|---|---|
| Excel | `.xlsx` (or `.xls`) | `read_excel()` | `readxl` |
| SPSS | `.sav` | `read_sav()` | `haven` |
| Stata | `.dta` | `read_dta()` | `haven` |
| SAS | `.sas7bdat` | `read_sas()` | `haven` |

To import an existing SAS file, pass its path to `read_sas("survey.sas7bdat")`; SPSS, Stata, and SAS files all import coded columns in the same labelled shape you will inspect next.

=== step === quiz

## Check: Match format to function

Pair each file extension with the exact R function designed to read it.

::match {"gate":true, "prompt":"Match each file extension to the R function that imports it.", "pairs":[[".xlsx","read_excel()"],[".sav","read_sav()"],[".dta","read_dta()"],[".sas7bdat","read_sas()"]], "ok":"Every format matches its exact reader: readxl handles .xlsx, while haven handles .sav, .dta, and .sas7bdat.", "no":"Check the extension clue: .xlsx uses readxl, and the three statistical software formats all match their short names in haven."}
::hint Match the letters inside each extension (.sav, .dta, .sas) directly to the function suffix.

=== step === concept

## What haven_labelled columns look like

When `read_sav()` imports a coded survey column, it keeps both the numbers and the text inside one column, printed in a tibble as `<dbl+lbl>`.

<img src="www/lesson-diagrams/Reading-Excel-and-Other-Formats/haven-labelled-column.svg" alt="Anatomy of a single haven_labelled column storing numeric codes 1, 2, 3, 2, 99 alongside an attached label dictionary mapping 1 to Low, 2 to Medium, 3 to High, and 99 to No response" class="lesson-diagram">

Run the code below to create a tiny five-row SPSS file inside this session (using `labelled()` and `write_sav()`), read it back with `read_sav()`, and inspect the column class.

```r
# Build a temporary SPSS survey file and read back its labelled column
suppressPackageStartupMessages({
  library(haven)
  library(tibble)
})

survey_raw <- tibble(
  dept = c("Biology", "History", "Physics", "Nursing", "Music"),
  rating = labelled(
    c(1, 2, 3, 2, 99),
    labels = c(Low = 1, Medium = 2, High = 3, "No response" = 99)
  )
)
sav_path <- tempfile(fileext = ".sav")
write_sav(survey_raw, sav_path)

survey <- read_sav(sav_path)
survey
#> # A tibble: 5 × 2
#>   dept    rating          
#>   <chr>   <dbl+lbl>       
#> 1 Biology  1 [Low]        
#> 2 History  2 [Medium]     
#> 3 Physics  3 [High]       
#> 4 Nursing  2 [Medium]     
#> 5 Music   99 [No response]
class(survey$rating)
#> [1] "haven_labelled" "vctrs_vctr"     "double"        
```

That special column class is called **haven_labelled**. Even though R prints `[Low]` and `[No response]` as helpful hints in the console, the last entry of `class(survey$rating)` is `"double"`, so the column underneath is still numeric.

=== step === concept

## Why averaging codes fools you

That hidden `"double"` type causes one of the easiest survey mistakes in R. In `survey$rating`, `99` does not mean "ninety-nine times satisfied": it is a placeholder code for `"No response"`.

Inspect the exact code dictionary with `attr(survey$rating, "labels")` (`attr()` reads hidden metadata attached to an R column), then compare the blind `mean()` against excluding `99` first.

```r
# Compare the misleading raw mean against the label map and valid mean
suppressPackageStartupMessages({
  library(haven)
  library(tibble)
})

survey_raw <- tibble(
  dept = c("Biology", "History", "Physics", "Nursing", "Music"),
  rating = labelled(
    c(1, 2, 3, 2, 99),
    labels = c(Low = 1, Medium = 2, High = 3, "No response" = 99)
  )
)
sav_path <- tempfile(fileext = ".sav")
write_sav(survey_raw, sav_path)
survey <- read_sav(sav_path)

attr(survey$rating, "labels")
#>         Low      Medium        High No response 
#>           1           2           3          99 
mean(survey$rating)
#> [1] 21.4
mean(survey$rating[survey$rating != 99])
#> [1] 2
```

Blindly calling `mean()` averages `1, 2, 3, 2, 99` and prints `21.4` on a 1-to-3 scale! Once you check the label map and drop code `99`, the true mean of the four valid responses is `2` (`Medium`).

=== step === quiz

## Check: Spot the hidden trap

Select every statement that is true about a `haven_labelled` column loaded with `read_sav()`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Yes: haven keeps raw numeric codes alongside a label dictionary, so a code like 99 for No response quietly skews mean().", "no":"Remember that class(survey$rating) ends in \"double\" and mean(survey$rating) returned 21.4 because 99 stayed numeric: special codes still count as numbers until you inspect and replace them."}
- A `haven_labelled` column still behaves like a numeric vector in functions like `mean()`.
- `read_sav()` automatically turns codes like `99` (`No response`) into `NA`.
- Calling `attr(x, "labels")` reveals which numeric codes stand for special text labels.
- Calling `mean()` on a 1-to-3 rating scale ignores codes above 10 automatically.
::hint Remember that class(survey$rating) ends in "double" and mean(survey$rating) returned 21.4 because 99 stayed numeric.

=== step === concept

## Convert Labels With as_factor()

When you want to group, count, or plot a coded column, convert it into a readable R factor (a categorical column with a fixed set of named levels) with **as_factor()** (from `haven`). Unlike base R `as.factor()`, which turns codes into `"1"`, `"2"`, `"3"`, and `"99"`, `haven::as_factor()` swaps in the real text labels (`"Low"`, `"Medium"`, `"High"`, `"No response"`).

Watch `as_factor()` decode the SPSS `.sav` file below, using `count()` (tallies rows per label) to check every category.

```r
# Convert SPSS labels with as_factor() and tally each readable category
suppressPackageStartupMessages({
  library(haven)
  library(dplyr)
  library(tibble)
})

survey_raw <- tibble(
  dept = c("Biology", "History", "Physics", "Nursing", "Music"),
  rating = labelled(
    c(1, 2, 3, 2, 99),
    labels = c(Low = 1, Medium = 2, High = 3, "No response" = 99)
  )
)
sav_path <- tempfile(fileext = ".sav")
write_sav(survey_raw, sav_path)

read_sav(sav_path) |> mutate(rating = as_factor(rating)) |> count(rating)
#> # A tibble: 4 × 2
#>   rating          n
#>   <fct>       <int>
#> 1 Low             1
#> 2 Medium          2
#> 3 High            1
#> 4 No response     1
```

The printed counts show `Low = 1`, `Medium = 2`, `High = 1`, and `No response = 1`. Every label reads clearly right away, with `"No response"` kept visible as its own factor level instead of hiding code `99`.

=== step === concept

## Same Workflow for Stata .dta Files

Stata `.dta` files store the exact same attached label dictionary, so `write_dta()`, `read_dta()`, and `as_factor()` follow the identical workflow.

```r
# Confirm Stata .dta files decode to the exact same readable factor labels
suppressPackageStartupMessages({
  library(haven)
  library(dplyr)
  library(tibble)
})

survey_raw <- tibble(
  dept = c("Biology", "History", "Physics", "Nursing", "Music"),
  rating = labelled(
    c(1, 2, 3, 2, 99),
    labels = c(Low = 1, Medium = 2, High = 3, "No response" = 99)
  )
)
dta_path <- tempfile(fileext = ".dta")
write_dta(survey_raw, dta_path)

read_dta(dta_path) |> mutate(rating = as_factor(rating))
#> # A tibble: 5 × 2
#>   dept    rating     
#>   <chr>   <fct>      
#> 1 Biology Low        
#> 2 History Medium     
#> 3 Physics High       
#> 4 Nursing Medium     
#> 5 Music   No response
```

All five `<fct>` labels match the SPSS file (`Biology = Low`, `History = Medium`, `Physics = High`, `Nursing = Medium`, and `Music = No response`). Keep `"No response"` as a visible factor level with `as_factor()` for categorical tables and plots, or replace `99` with `NA` before computing numeric summaries like `mean()`.

=== step === quiz

## Check: Order the safe import workflow

Put these steps for importing an unfamiliar SPSS survey file in the safest order.

::reorder {"gate":true, "prompt":"Arrange these steps from first to last when importing a new SPSS survey.", "ok":"That sequence keeps every trap visible: load the file first, inspect its code dictionary, recode special missing values, then convert categorical labels for reporting.", "no":"Start by reading the file into R, inspect what the codes mean before touching values, handle sentinel missing codes next, and finish by converting to readable factors."}
- Load the `.sav` file with `read_sav()`
- Inspect label mappings with `attr(col, "labels")`
- Decide how to handle special missing codes like `99` (replace with `NA` for math, or keep as a label for tables)
- Convert labelled categorical columns to readable factors with `as_factor()`
::hint You cannot check a column dictionary before loading the file, and you should spot codes like 99 before summarizing or converting.

=== step === tryit

## Try it: Read and decode an SPSS survey

A partner foundation sent a four-row SPSS file saved at `sav_path`, where `rating` maps `1` to `"Low"`, `2` to `"Medium"`, and `3` to `"High"`. Fill in the two `____` blanks to read the `.sav` file with `haven` and turn `rating` into a readable factor using the attached labels.

```r
# Build a temporary SPSS file, read it back, and decode the rating labels
suppressPackageStartupMessages(library(haven))
suppressPackageStartupMessages(library(dplyr))
suppressPackageStartupMessages(library(tibble))

raw_survey <- tibble(
  dept = c("Chemistry", "Art", "Geology", "Math"),
  rating = labelled(c(3, 2, 1, 3), labels = c(Low = 1, Medium = 2, High = 3))
)
sav_path <- tempfile(fileext = ".sav")
write_sav(raw_survey, sav_path)

clean_survey <- ____(sav_path) |>
  mutate(rating = ____(rating))
clean_survey
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:haven::)?read_sav[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\|>|%>%)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:dplyr::)?mutate[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:haven::)?read_sav[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:clean_survey\\$rating[ \\t]*(?:<-|=)[ \\t]*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?clean_survey\\$rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\|>|%>%)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:dplyr::)?mutate[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)]|(?:dplyr::)?mutate[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\.data[ \\t]*=[ \\t]*)?clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])))(?!(?:(?!(?:^|\\n|;)[ \\t]*clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:haven::)?read_sav[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])(?:#[^\\n]*(?=\\n)|[\\s\\S]))*(?!(?:^|\\n|;)[ \\t]*clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:haven::)?read_sav[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?(?:file[ \\t]*=[ \\t]*)?sav_path(?=[ \\t,)\\n#]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])(?:^|\\n|;)[ \\t]*(?:clean_survey\\$rating[ \\t]*(?:<-|=)[ \\t]*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?clean_survey\\$rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\|>|%>%)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:dplyr::)?mutate[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)]|(?:dplyr::)?mutate[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\.data[ \\t]*=[ \\t]*)?clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:clean_survey\\$rating[ \\t]*(?:<-|=)[ \\t]*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?clean_survey\\$rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|clean_survey[ \\t]*(?:<-|=)[ \\t]*(?:clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\|>|%>%)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:dplyr::)?mutate[ \\t]*[(](?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)]|(?:dplyr::)?mutate[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\.data[ \\t]*=[ \\t]*)?clean_survey[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?=[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])|(?:[^()#'\", \\t\\n]*(?:[, \\t\\n]|(?:\"[^\"\\n]*\"|'[^'\\n]*'|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\", \\t\\n]*[, \\t\\n])|#[^\\n]*\\n)*?rating[ \\t]*=(?!=)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:haven::|forcats::)?as_factor[ \\t]*[(][ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:x[ \\t]*=[ \\t]*)?rating(?:[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)]|[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,(?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)]))[^()#'\"]*(?:(?:\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n|[(](?:[^()#'\"]|\"[^\"\\n]*\"|'[^'\\n]*'|#[^\\n]*\\n)*[)])[^()#'\"]*)*[)])))))[\\s\\S]*$", "gate":true, "ok":"Decoded cleanly! read_sav() imported the labelled column and as_factor() replaced the codes with Low, Medium, and High.", "no":"Use haven::read_sav() (underscore) for .sav files and as_factor() (underscore, not a dot) so R keeps the text labels."}
::hint Notice the underscore in both function names: as.factor() keeps raw digits, while as_factor() pulls in the text labels.
::hint Replace the first blank with read_sav and the second blank with as_factor.
::solution
```r
# Build a temporary SPSS file, read it back, and decode the rating labels
suppressPackageStartupMessages(library(haven))
suppressPackageStartupMessages(library(dplyr))
suppressPackageStartupMessages(library(tibble))

raw_survey <- tibble(
  dept = c("Chemistry", "Art", "Geology", "Math"),
  rating = labelled(c(3, 2, 1, 3), labels = c(Low = 1, Medium = 2, High = 3))
)
sav_path <- tempfile(fileext = ".sav")
write_sav(raw_survey, sav_path)

clean_survey <- read_sav(sav_path) |>
  mutate(rating = as_factor(rating))
clean_survey
#> # A tibble: 4 × 2
#>   dept      rating
#>   <chr>     <fct> 
#> 1 Chemistry High  
#> 2 Art       Medium
#> 3 Geology   Low   
#> 4 Math      High  
```

=== step === concept

## References

::prose-only the sources are text, not a visual

- [readxl package documentation](https://readxl.tidyverse.org/): official reference for `excel_sheets()`, `read_excel()`, `range`, `skip`, and `na`.
- [haven package documentation](https://haven.tidyverse.org/): guide to importing `.sav`, `.dta`, and `.sas7bdat` files and working with `haven_labelled` vectors.
- [R for Data Science (2e): Spreadsheets](https://r4ds.hadley.nz/spreadsheets.html): practical workflows for reading messy Excel sheets cleanly.
- [writexl package documentation](https://docs.ropensci.org/writexl/): lightweight helper for writing `.xlsx` files with zero Java dependencies.

=== step === complete

## You can now import Excel and survey files safely

You can inspect multi-sheet Excel workbooks with `excel_sheets()`, extract clean tables using `sheet`, `skip`, `range`, and `na`, and inspect the cleaned awards in a quick plot. You can also import SPSS, Stata, and SAS files with `haven`, catch hidden numeric codes like `99` before summarizing, and convert labelled columns into readable factors with `as_factor()`.
