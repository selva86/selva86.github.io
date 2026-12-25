---
title: "Importing Data Lesson 1: Reading CSV and Delimited Files"
description: "Read CSV, semicolon, tab, and custom-delimited files with readr, control column types and missing markers, skip header notes, and inspect parsing issues."
keywords: "readr, read_csv, read_csv2, read_tsv, read_delim, col_types, cols, problems, import CSV R, delimited files"
post_type: "LESSON"
curriculum_id: "1.4.1"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-import"
course_title: "Importing Data into R"
course_lesson: "1"
course_total: "5"
course_landing: "R-Foundations-Import-Course.html"
course_prev: ""
course_next: "Reading-Excel-and-Other-Formats.html"
catalog_blurb: "Load delimited text files cleanly with reliable column types"
target_minutes: "12"
---

=== step === cover
## Reading CSV and Delimited Files

<img src="www/lesson-scenes/Reading-CSV-and-Delimited-Files.webp" alt="A tilted kraft florist sorting tray holding uniform emerald flower buds, with a hollow white circle slipping off the top-left corner and a sideways ochre diamond bowing the right divider outward." class="lesson-scene-img">

Every Monday morning, Harbor Bloom, a neighborhood florist, opens a plain-text delivery export of four bouquet orders from partner shops. Two surprises break the weekly summary right away.

One shop's Boston ZIP code `02139` turns into `2139` in base R, quietly dropping the leading zero. Meanwhile, a single `"N/A"` price turns the entire `total` column into text, so averaging the orders fails.

How do you read plain-text tables into R so leading zeros stay intact, missing values act like real gaps, and bad rows stand out right away?

=== step === concept
## Why Base R Strips Leading Zeros

Let's start with Harbor Bloom's Monday export of four bouquet orders stored inline as text in `raw`. Passing `text = raw` tells base R's `read.csv()` to read that inline string instead of looking for a file on disk.

```r
# Load four florist orders with base R's read.csv()
raw <- "zip,order_date,stems,total
02139,2026-04-06,14,42.50
01801,2026-04-07,9,N/A
06511,2026-04-08,22,66.00
07030,2026-04-09,15,48.00"

base_df <- read.csv(text = raw)
base_df[, c("zip", "total")]
#>    zip total
#> 1 2139 42.50
#> 2 1801   N/A
#> 3 6511 66.00
#> 4 7030 48.00
```

Base `read.csv()` guessed `zip` as numeric and quietly stripped every leading zero, turning `02139`, `01801`, `06511`, and `07030` into `2139`, `1801`, `6511`, and `7030`. Meanwhile, `total` displays `N/A` literally instead of R's missing marker `NA`, because base R did not recognize "N/A" as missing.

=== step === concept
## Reading CSVs Cleanly With readr

The `readr` package imports plain-text table files into R, and its `read_csv()` function reads comma-separated data more carefully than base R.

Below, `suppressPackageStartupMessages()` loads `readr` quietly and `show_col_types = FALSE` hides the column-summary message during import. Wrapping `raw` inside `I()` parses the inline string directly instead of looking for a file name on disk; on your own computer, pass a file path like `"deliveries.csv"` instead.

```r
# Read the same four florist orders with readr::read_csv()
suppressPackageStartupMessages(library(readr))

raw <- "zip,order_date,stems,total
02139,2026-04-06,14,42.50
01801,2026-04-07,9,N/A
06511,2026-04-08,22,66.00
07030,2026-04-09,15,48.00"

orders_raw <- read_csv(I(raw), show_col_types = FALSE)
orders_raw
#> # A tibble: 4 × 4
#>   zip   order_date stems total
#>   <chr> <date>     <dbl> <chr>
#> 1 02139 2026-04-06    14 42.50
#> 2 01801 2026-04-07     9 N/A  
#> 3 06511 2026-04-08    22 66.00
#> 4 07030 2026-04-09    15 48.00

mean(orders_raw[["total"]], na.rm = TRUE)
#> [1] NA
```

Look at the column-type labels under each tibble header: `<chr>` means character text, `<date>` means a calendar date, and `<dbl>` means a numeric column (whole or decimal numbers). Modern `read_csv()` preserved `"02139"` because it spotted leading zeros right in the data. Still, `"N/A"` is not a default missing marker, so `total` became `<chr>` and `mean()` returned `NA`.

=== step === quiz
## Predict the Guessed Column Types

Before running the code, trace how `read_csv()` treats both columns on a tiny two-row shipment export. Inside a single-line string, `\n` marks a line break, so this holds three lines: a header and two rows.

::predict {"correct":2, "gate":true, "code":"read_csv(I(\"code,price\\n00412,18\\n02139,TBD\"), show_col_types = FALSE)", "ok":"Right! read_csv() spots the leading zeros and keeps code as character, while the unrecognized marker TBD forces price to character too.", "no":"Look closely at both columns: read_csv() keeps leading zeros when it sees them, and TBD is not treated as missing by default."}
- code is `<dbl>` (412, 2139) and price is `<dbl>` (18, NA)
- code is `<chr>` ("00412", "02139") and price is `<chr>` ("18", "TBD")
- code is `<chr>` ("00412", "02139") and price is `<dbl>` (18, NA)
::hint Modern read_csv() preserves text that starts with a zero, like postal codes and padded IDs.
::hint By default, read_csv() only recognizes empty cells and "NA" as missing, not "TBD".

=== step === concept
## Read Different Delimiters

In the orders above, commas separate each column. Not every supplier exports comma-separated files, though. A **delimiter** is the single character that separates one column from the next inside each line of text.

Many European spreadsheets use semicolons between columns so commas can serve as decimal marks, like `24,50`. `read_csv2()` handles both rules at once.

```r
# Read a semicolon-separated European supplier export with comma decimals
suppressPackageStartupMessages(library(readr))

eu_raw <- "shop;stems;total
Lyon;12;24,50
Nice;8;18,00
Bordeaux;15;31,50"

read_csv2(I(eu_raw), show_col_types = FALSE)
#> # A tibble: 3 × 3
#>   shop     stems total
#>   <chr>    <dbl> <dbl>
#> 1 Lyon        12  24.5
#> 2 Nice         8  18  
#> 3 Bordeaux    15  31.5
```

Notice that `24,50` became the real numeric value `24.5`, ready for arithmetic.

=== step === concept
## Read Tab-Separated and Custom-Delimited Files

Warehouse tools often export **tab-separated** files (written `\t` inside a string, usually saved as `.tsv`), while courier systems sometimes use a pipe (`|`) so street commas never split an address.

Use `read_tsv()` for tabs and `read_delim()` with a `delim` argument for any other single separator.

```r
# Read a tab-separated stock list and a pipe-separated courier table
suppressPackageStartupMessages(library(readr))

tsv_raw <- "variety\tstems\ntulip\t40\nrose\t25\nlily\t18"
read_tsv(I(tsv_raw), show_col_types = FALSE)
#> # A tibble: 3 × 2
#>   variety stems
#>   <chr>   <dbl>
#> 1 tulip      40
#> 2 rose       25
#> 3 lily       18

pipe_raw <- "route|zip|stops\nnorth|02139|6\nsouth|07030|4\neast|01801|5"
read_delim(I(pipe_raw), delim = "|", show_col_types = FALSE)
#> # A tibble: 3 × 3
#>   route zip   stops
#>   <chr> <chr> <dbl>
#> 1 north 02139     6
#> 2 south 07030     4
#> 3 east  01801     5
```

Here, `read_tsv()` split the three flower varieties into `variety` and `stems` (`40`, `25`, and `18`), while `read_delim(delim = "|")` split the three courier routes and kept `zip` values `02139`, `07030`, and `01801` as `<chr>`.

<img src="www/lesson-diagrams/Reading-CSV-and-Delimited-Files/delimiter-readers.svg" alt="Four raw text lines mapped to their readr functions: comma to read_csv, semicolon with comma decimals to read_csv2, tab to read_tsv, and pipe to read_delim." class="lesson-diagram">

All four readers (`read_csv()`, `read_csv2()`, `read_tsv()`, and `read_delim()`) return a tibble and share the same core options.

=== step === quiz
## Pair Each File Format With Its Reader

Match each raw line layout on the left to the `readr` function built for it.

::match {"gate":true, "prompt":"Match each raw file line to the right readr call:", "pairs":[["tulip,14,24.50","read_csv()"],["tulip;14;24,50","read_csv2()"],["tulip\\t14\\t24.50","read_tsv()"],["tulip|14|24.50","read_delim(delim = \"|\")"]], "ok":"Every delimiter matches its reader, including comma decimals with read_csv2().", "no":"Check the character between fields. Semicolons with comma decimals belong to read_csv2(), tabs to read_tsv(), and pipes to read_delim()."}
::hint Comma decimals like 24,50 paired with semicolons need the European CSV reader.
::hint Custom separators like | use the general-purpose reader with delim set explicitly.

=== step === concept
## Skip Metadata Header Rows

Once you know which delimiter splits a file, check whether line 1 actually holds the column names. Exports from point-of-sale tools often place a title, export date, or shop label above the table.

Passing **skip** drops that many lines from the top of the file before `readr` looks for the column header.

```r
# Compare reading a noted CSV with and without skip = 2
suppressPackageStartupMessages(library(readr))

noted_csv <- "Harbor Bloom Weekly Log
Exported: Monday
shop,stems
North,14
Harbor,22
Mill,9"

read_csv(I(noted_csv), show_col_types = FALSE)
#> # A tibble: 5 × 1
#>   `Harbor Bloom Weekly Log`
#>   <chr>                    
#> 1 Exported: Monday         
#> 2 shop,stems               
#> 3 North,14                 
#> 4 Harbor,22                
#> 5 Mill,9                   

read_csv(I(noted_csv), skip = 2, show_col_types = FALSE)
#> # A tibble: 3 × 2
#>   shop   stems
#>   <chr>  <dbl>
#> 1 North     14
#> 2 Harbor    22
#> 3 Mill       9
```

Without `skip = 2`, line 1 became a single column name (since line 1 has no commas) and every real row collapsed into text. With `skip = 2`, `shop,stems` is line 3 and parses into two clean columns.

=== step === quiz
## Spot the Right Skip Count

Count the non-data lines at the top of this raw florist export before the header row:

```r-static
# Raw export text (first file line starts below)
Harbor Bloom Weekly Log
Region: Northeast
Currency: USD
zip,stems
02139,14
01801,22
```

::slider-guess {"gate":true, "min":0, "max":5, "step":1, "start":0, "answer":3, "tol":0, "label":"Set skip = ? so zip,stems becomes the header row:", "unit":"", "ok":"Exact! Skipping 3 lines discards the title, region, and currency notes so zip,stems lands on top.", "no":"Count the lines strictly above zip,stems. Remember the header row itself should NOT be skipped."}
::hint Lines 1, 2, and 3 are notes, not column names.
::hint You want zip,stems (line 4) to remain as the first line read.

=== step === widget
## Why One Stray Word Changes a Whole Column

With delimiters and header notes handled, let's see why the second surprise happened in the florist export: a single `"N/A"` in `total` (`42.50`, `"N/A"`, `66.00`, `48.00`) turned the whole column into text. Every column in a tibble is a single-type vector (an atomic vector), so it can hold only **one** data type.

Start with three numeric bouquet totals below. Click `+ "hi" (text)` to see how a single stray word coerces every number into quoted text, then click `Reset`.

::widget vector-coercion {"start":[{"lit":"18","type":"double"},{"lit":"24","type":"double"},{"lit":"15","type":"double"}]}

That is the exact same rule `read_csv()` follows when `"N/A"` appears in `total`: one unrecognized word forces the entire column to `<chr>`.

=== step === concept
## Turn Custom Missing Markers Into NA

By default, `read_csv()` treats only `""` (an empty cell) and `"NA"` as missing values. Real-world exports also use `"N/A"`, `"TBD"`, `"null"`, or `"-"`.

Setting **na** replaces the defaults, so pass a character vector keeping `""` and `"NA"` alongside every custom marker. When a file marks missing values only with one token (and has no blank cells or "NA" entries to preserve), a single string like `na = "missing"` also works.

```r
# Convert custom missing markers into real NA values during import
suppressPackageStartupMessages(library(readr))

raw <- "zip,order_date,stems,total
02139,2026-04-06,14,42.50
01801,2026-04-07,9,N/A
06511,2026-04-08,22,66.00
07030,2026-04-09,15,48.00"

orders_na <- read_csv(
  I(raw),
  na = c("", "NA", "N/A", "TBD"),
  show_col_types = FALSE
)
orders_na
#> # A tibble: 4 × 4
#>   zip   order_date stems total
#>   <chr> <date>     <dbl> <dbl>
#> 1 02139 2026-04-06    14  42.5
#> 2 01801 2026-04-07     9  NA  
#> 3 06511 2026-04-08    22  66  
#> 4 07030 2026-04-09    15  48  

mean(orders_na[["total"]], na.rm = TRUE)
#> [1] 52.16667
```

Now `"N/A"` becomes a true numeric `NA` instead of text, `total` stays `<dbl>`, and the average order value `52.16667` (about `52.17`) computes without error.

=== step === quiz
## Fill In the Delimiter and Missing Marker

A courier sends a pipe-separated file that writes `"missing"` instead of leaving a delivery total blank.

::fill-blank {"gate":true, "prompt":"To split columns on | and turn \"missing\" into real NA values, pass ___ and ___ to read_delim().", "blanks":["delim = \"|\"","na = \"missing\""], "bank":["delim = \"|\"","na = \"missing\"","skip = 1","delim = \";\""], "ok":"Spot on! delim tells read_delim() how fields are split, and na tells it which text tokens mean missing.", "no":"Look for the two arguments that name the separator character and the custom missing-value text."}
::hint The separator in a pipe-separated file is |.
::hint Custom missing markers are passed to the na argument as text.

=== step === concept
## Lock Down Column Types With col_types

Guessing works until next week's file surprises you. Look at what happens when one week's orders contain only New York ZIP codes without leading zeros:

```r
# A week with no leading zeros causes read_csv() to guess zip as numeric
suppressPackageStartupMessages(library(readr))

no_zero <- "zip,stems\n10001,14\n10002,9\n10003,22"
read_csv(I(no_zero), show_col_types = FALSE)
#> # A tibble: 3 × 2
#>     zip stems
#>   <dbl> <dbl>
#> 1 10001    14
#> 2 10002     9
#> 3 10003    22

read_csv(
  I(no_zero),
  col_types = cols(zip = col_character()),
  show_col_types = FALSE
)
#> # A tibble: 3 × 2
#>   zip   stems
#>   <chr> <dbl>
#> 1 10001    14
#> 2 10002     9
#> 3 10003    22
```

Without `col_types`, `zip` became `<dbl>` in the first output; locking `zip = col_character()` switched it to `<chr>` in the second. With **col_types = cols(...)**, you only have to list the columns you want to lock. Unlisted columns like `stems` are still guessed, while `zip` stays consistent `<chr>` text even when no leading zero appears.

=== step === concept
## Lock Every Column With cols()

You can also lock every column at once by passing a **collector** (a column-type function) for each column: `col_character()`, `col_date()`, `col_integer()`, `col_double()`, or `col_logical()`.

<img src="www/lesson-diagrams/Reading-CSV-and-Delimited-Files/col-types-pipeline.svg" alt="Flow diagram showing raw florist cells parsed through explicit col_types and na rules into character zip, Date order_date, integer stems, and double total with NA." class="lesson-diagram">

```r
# Lock all four columns explicitly with cols()
suppressPackageStartupMessages(library(readr))

raw <- "zip,order_date,stems,total
02139,2026-04-06,14,42.50
01801,2026-04-07,9,N/A
06511,2026-04-08,22,66.00
07030,2026-04-09,15,48.00"

orders <- read_csv(
  I(raw),
  na = c("", "NA", "N/A"),
  col_types = cols(
    zip = col_character(),
    order_date = col_date(),
    stems = col_integer(),
    total = col_double()
  )
)
orders
#> # A tibble: 4 × 4
#>   zip   order_date stems total
#>   <chr> <date>     <int> <dbl>
#> 1 02139 2026-04-06    14  42.5
#> 2 01801 2026-04-07     9  NA  
#> 3 06511 2026-04-08    22  66  
#> 4 07030 2026-04-09    15  48  
```

The printed headers show `<chr>`, `<date>`, `<int>`, and `<dbl>`, matching the diagram above. Here `<int>` marks whole-number integers (whereas `read_csv()` guesses all numeric columns as `<dbl>` by default), and `col_logical()` handles `TRUE`/`FALSE` columns. `col_date()` parses standard `YYYY-MM-DD` dates automatically without needing a format string.

=== step === concept
## Read the Compact String Shorthand

When every column is locked left to right, `readr` also accepts a compact one-letter string shorthand instead of `cols()`: `"c"` (character), `"D"` (date), `"i"` (integer), `"d"` (double), and `"l"` (logical). Notice `"D"` is capital because lowercase `"d"` already means double.

```r
# Compare explicit cols() against the compact string shorthand "cDid"
suppressPackageStartupMessages(library(readr))

raw <- "zip,order_date,stems,total
02139,2026-04-06,14,42.50
01801,2026-04-07,9,N/A
06511,2026-04-08,22,66.00
07030,2026-04-09,15,48.00"

orders <- read_csv(
  I(raw),
  na = c("", "NA", "N/A"),
  col_types = cols(
    zip = col_character(),
    order_date = col_date(),
    stems = col_integer(),
    total = col_double()
  )
)
orders_short <- read_csv(I(raw), na = c("", "NA", "N/A"), col_types = "cDid")
identical(as.data.frame(orders), as.data.frame(orders_short))
#> [1] TRUE
```

`identical()` checks exact equality, and wrapping both tables in `as.data.frame()` ignores extra metadata attributes that `readr` attaches to tibbles. Returning `TRUE` confirms both produce the exact same data frame columns. In scripts, naming columns inside `cols(...)` is usually safer because it stays clear if column order changes later.

=== step === quiz
## Choose Every Column That Should Be Character

Select every column you should lock with `col_character()` instead of leaving it as a number.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right! You never add or average postal codes or order IDs, so keeping them as character preserves leading zeros and formatting.", "no":"Ask yourself: would summing or averaging this column ever make sense? If not, and leading zeros matter, lock it as character."}
- Postal codes like 02139
- Bouquet prices used for weekly revenue totals
- Padded order IDs like 00418
- Number of stems sold per order
::hint Prices and stem counts are quantities you add, sum, or average.
::hint Identifiers made of digits often start with zeros that disappear if stored numerically.

=== step === tryit
## Practice: Import a Florist CSV Cleanly

Complete the two `____` blanks so `read_csv()` skips the two note lines in `raw_csv` (skip = 2 is already filled in), converts `"TBD"` into a real `NA`, and locks `zip` as character text.

```r
# Import the florist CSV cleanly with custom na and explicit zip type
suppressPackageStartupMessages(library(readr))

raw_csv <- "Harbor Bloom Dispatch
Week 14
zip,stems,total
02139,14,42.50
01801,9,TBD
06511,22,66.00
07030,15,48.00"

clean <- read_csv(
  I(raw_csv),
  skip = 2,
  na = ____,
  col_types = cols(zip = ____),
  show_col_types = FALSE
)
clean
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=(?:[ \\t]*|(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*)clean[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:readr::)?read_csv[ \\t]*[(](?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)(?:file[ \\t]*=[ \\t]*)?(?:base::)?I[ \\t]*[(][ \\t]*raw_csv[ \\t]*[)][ \\t]*(?:[,)#\\n]|$))|(?:raw_csv[ \\t]*\\|>[ \\t]*(?:base::)?I[ \\t]*[(][ \\t]*[)]|(?:base::)?I[ \\t]*[(][ \\t]*raw_csv[ \\t]*[)])[ \\t]*\\|>[ \\t]*(?:readr::)?read_csv[ \\t]*[(])(?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)skip[ \\t]*=[ \\t]*2L?(?![A-Za-z0-9_.]))(?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)na[ \\t]*=[ \\t]*(?:(?:\"TBD\"|'TBD')(?=[ \\t]*(?:[,)#\\n]|$))|(?:base::)?c[ \\t]*[(](?:#[^\\n]*(?:\\n|$)|\"(?!TBD\")(?:\\\\.|[^\"\\\\])*\"|'(?!TBD')(?:\\\\.|[^'\\\\])*'|[^()\"'#])*(?:\"TBD\"|'TBD')(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)]))(?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)col_types[ \\t]*=[ \\t]*(?:(?:readr::)?cols[ \\t]*[(](?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*(?:,|\\n)[ \\t]*)zip[ \\t]*=[ \\t]*(?:(?:readr::)?col_character[ \\t]*[(][ \\t]*[)]|(?:\"c\"|'c')(?=[ \\t]*(?:[,)#\\n]|$))))(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)]|(?:\"c[id?][d?]\"|'c[id?][d?]')(?=[ \\t]*(?:[,)#\\n]|$))))(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*[)])(?!(?:[ \\t]*|(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*)clean[ \\t]*(?:<-|=)(?![=])(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*clean[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Clean import! zip stays character, TBD becomes a numeric NA, and skip = 2 lands right on the header row.", "no":"Check both blanks: include \"TBD\" in na (either \"TBD\" or c(\"\", \"NA\", \"TBD\")) and set zip = col_character()."}
::hint Pass "TBD" (or c("", "NA", "TBD")) to the na argument.
::hint Use col_character() inside cols() to lock the zip column as text.
::solution
```r
# Import the florist CSV cleanly with custom na and explicit zip type
suppressPackageStartupMessages(library(readr))

raw_csv <- "Harbor Bloom Dispatch
Week 14
zip,stems,total
02139,14,42.50
01801,9,TBD
06511,22,66.00
07030,15,48.00"

clean <- read_csv(
  I(raw_csv),
  skip = 2,
  na = c("", "NA", "TBD"),
  col_types = cols(zip = col_character()),
  show_col_types = FALSE
)
clean
#> # A tibble: 4 × 3
#>   zip   stems total
#>   <chr> <dbl> <dbl>
#> 1 02139    14  42.5
#> 2 01801     9  NA  
#> 3 06511    22  66  
#> 4 07030    15  48  
```

=== step === concept
## Parse Non-Standard Dates Explicitly

Now that you have practiced locking text columns and missing tokens, dates need one extra check. Automatic guessing recognizes ISO dates written `YYYY-MM-DD` (like `2026-04-06`), while ambiguous slash dates like `06/04/2026` could mean April 6 or June 4 depending on the country, so `readr` leaves them as `<chr>`.

Pass a `format` string to **col_date()** using three codes: `%Y` (four-digit year), `%m` (two-digit month), and `%d` (two-digit day).

```r
# Compare day-month-year against month-day-year parsing on the same strings
suppressPackageStartupMessages(library(readr))

dates_raw <- "order_date,stems\n06/04/2026,14\n09/04/2026,18"

read_csv(
  I(dates_raw),
  col_types = cols(order_date = col_date(format = "%d/%m/%Y"))
)
#> # A tibble: 2 × 2
#>   order_date stems
#>   <date>     <dbl>
#> 1 2026-04-06    14
#> 2 2026-04-09    18

read_csv(
  I(dates_raw),
  col_types = cols(order_date = col_date(format = "%m/%d/%Y"))
)
#> # A tibble: 2 × 2
#>   order_date stems
#>   <date>     <dbl>
#> 1 2026-06-04    14
#> 2 2026-09-04    18
```

Always confirm your supplier's date convention first: swapping `%d` and `%m` silently shifts April orders into June and September with zero warnings.

=== step === concept
## Catch Parsing Failures With problems()

Locking `stems = col_integer()` protects your column types, so what happens if one row actually contains `"approx 12"`?

Instead of crashing the whole import, `readr` inserts `NA` for that cell, prints a warning, and stores every failed cell in a table returned by **problems()**.

```r
# Force stems to integer and inspect the exact failed cell with problems()
suppressPackageStartupMessages(library(readr))

messy <- "zip,stems,total
02139,14,42.50
01801,9,27.00
06511,approx 12,36.00
07030,15,48.00"

checked <- read_csv(
  I(messy),
  col_types = cols(
    zip = col_character(),
    stems = col_integer(),
    total = col_double()
  )
)
checked
#> # A tibble: 4 × 3
#>   zip   stems total
#>   <chr> <int> <dbl>
#> 1 02139    14  42.5
#> 2 01801     9  27  
#> 3 06511    NA  36  
#> 4 07030    15  48  

problems(checked)[, c("row", "col", "expected", "actual")]
#> # A tibble: 1 × 4
#>     row   col expected   actual   
#>   <int> <int> <chr>      <chr>    
#> 1     4     2 an integer approx 12
```

Notice `row` is `4`, not `3`. `problems()` reports the **file line number**, including the header line at row 1, so data row 3 (`06511`) sits on line 4. Subsetting `[, c("row", "col", "expected", "actual")]` selects the four key diagnostic columns from `problems()`.

=== step === quiz
## Order the Safe Import Workflow

Drag these four habits into the order that prevents silent bugs when importing a brand-new text export.

::reorder {"gate":true, "prompt":"Arrange the safe readr import workflow from first to last:", "ok":"Exact order! Inspect first, read with the right structure options, lock column types, and verify problems() before summarizing.", "no":"Think about what you have to know before calling readr, and which check runs after the data is loaded."}
- Inspect the raw delimiter and any note lines above the header
- Call the matching reader with skip and custom na markers
- Add col_types = cols() to the reader call to lock critical column types
- Run problems() to inspect any cells that failed to parse
::hint You cannot pick read_csv2() or skip until you look at the raw file.
::hint problems() inspects the tibble returned after import finishes.

=== step === tryit
## Practice: Import a Semicolon File and Check Problems

This snippet writes a European supplier's semicolon-separated export to a temporary file (`tempfile()` creates a throwaway path and `writeLines()` saves the text there, just like a real CSV on disk).

Fill the two `____` blanks to choose the semicolon reader and inspect any parsing failures in `eu_orders`.

```r
# Write a semicolon export to a temp file, read it, and inspect problems
suppressPackageStartupMessages(library(readr))

raw_eu <- "shop;price
Lyon;19,50
Nice;twelve
Paris;24,00
Bordeaux;15,50"

path <- tempfile(fileext = ".csv")
writeLines(raw_eu, path)

eu_orders <- ____(
  path,
  col_types = cols(price = col_double()),
  show_col_types = FALSE
)
eu_orders
____(eu_orders)[, c("row", "col", "expected", "actual")]
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=(?:[ \\t]*|(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*)eu_orders[ \\t]*(?:<-|=)(?![=])[ \\t]*(?:(?:readr::)?read_csv2[ \\t]*[(](?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)(?:file[ \\t]*=[ \\t]*)?path(?![A-Za-z0-9_.])[ \\t]*(?:[,)#\\n]|$))|path[ \\t]*\\|>[ \\t]*(?:readr::)?read_csv2[ \\t]*[(])(?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*(?:,|\\n)[ \\t]*)col_types[ \\t]*=[ \\t]*(?:(?:readr::)?cols[ \\t]*[(](?=(?:[ \\t\\r\\n]*|(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*(?:,|\\n)[ \\t]*)price[ \\t]*=[ \\t]*(?:(?:readr::)?col_double[ \\t]*[(][ \\t]*[)]|(?:\"d\"|'d')(?=[ \\t]*(?:[,)#\\n]|$))))(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)]|(?:\"[c?]d\"|'[c?]d')(?=[ \\t]*(?:[,)#\\n]|$))))(?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'|[(](?:[^()\"'#]|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*[)])*[)])*[)](?=(?:(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*)(?:[A-Za-z.][A-Za-z0-9_.]*[ \\t]*(?:<-|=)(?![=])[ \\t]*)?(?:(?:readr::)?problems[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?eu_orders[ \\t]*[)]|eu_orders[ \\t]*\\|>[ \\t]*(?:readr::)?problems[ \\t]*[(][ \\t]*[)])))(?!(?:[ \\t]*|(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*)eu_orders[ \\t]*(?:<-|=)(?![=])(?:[^#\"']|#[^\\n]*(?=\\n|$)|\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')*(?:;|\\n)[ \\t]*eu_orders[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Nice work! read_csv2() parsed the comma decimals into doubles and problems() flagged file row 3 (Nice, \"twelve\") right away.", "no":"Use read_csv2() for semicolon files with comma decimals, then call problems(eu_orders) to list parsing failures."}
::hint Semicolon delimiters paired with comma decimals (like 19,50) use read_csv2().
::hint Call problems() on the imported tibble eu_orders.
::solution
```r
# Write a semicolon export to a temp file, read it, and inspect problems
suppressPackageStartupMessages(library(readr))

raw_eu <- "shop;price
Lyon;19,50
Nice;twelve
Paris;24,00
Bordeaux;15,50"

path <- tempfile(fileext = ".csv")
writeLines(raw_eu, path)

eu_orders <- read_csv2(
  path,
  col_types = cols(price = col_double()),
  show_col_types = FALSE
)
eu_orders
#> # A tibble: 4 × 2
#>   shop     price
#>   <chr>    <dbl>
#> 1 Lyon      19.5
#> 2 Nice      NA  
#> 3 Paris     24  
#> 4 Bordeaux  15.5
problems(eu_orders)[, c("row", "col", "expected", "actual")]
#> # A tibble: 1 × 4
#>     row   col expected actual
#>   <int> <int> <chr>    <chr> 
#> 1     3     2 a double twelve
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [readr package documentation](https://readr.tidyverse.org/)
- [R for Data Science (2e): Data import](https://r4ds.hadley.nz/data-import.html)
- [readr reference: read_delim() family](https://readr.tidyverse.org/reference/read_delim.html)
- [readr reference: problems()](https://readr.tidyverse.org/reference/problems.html)

=== step === complete
## You Can Import Delimited Files Cleanly

You can now choose the right `readr` function for commas, semicolons, tabs, or custom delimiters, skip metadata notes above the header, and convert custom missing tokens into real `NA` values. You also know how to lock critical column types with `col_types`, parse ambiguous dates explicitly with `col_date()`, and inspect every failed cell with `problems()`.
