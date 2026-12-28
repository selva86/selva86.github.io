---
title: "Data Wrangling Lesson 1: Import & Tidy Data"
description: "Import CSV text cleanly with readr, fix column types and missing markers, and reshape wide tables into tidy data with pivot_longer()."
post_type: "LESSON"
course_id: "da-dplyr"
course_title: "Data Wrangling with dplyr"
course_lesson: "1"
course_total: "4"
course_landing: "Data-Wrangling-dplyr-Course.html"
course_prev: ""
course_next: "The-dplyr-Verbs.html"
curriculum_id: "2.1.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "12"
catalog_blurb: "Import messy CSV files cleanly and reshape wide tables into tidy rows."
---

=== step === cover
## Import & Tidy Data

<img src="www/lesson-scenes/Importing-and-Tidy-Data-in-R.webp" alt="Three wide hardcover books wedged across the top of a sorting funnel dropping neatly into one aligned vertical stack below" class="lesson-scene-img">

Every quarter, three neighborhood library branches (Central, Oakridge, and Harbor) send you a spreadsheet of book checkouts and late fees saved as CSV text. You open it in R expecting to compute monthly averages and compare the branches.

Two import snags block you right away. Missing scanner counts were typed as `"--"` or `"N/A"`, and fee totals arrived as `"$1,240"` instead of `1240`, turning numeric columns into plain text. Worse, the months `jan`, `feb`, and `mar` sit side by side as separate columns, leaving no single column for month.

How do you read messy CSV text cleanly into R and reshape those wide columns into a table R can analyze directly?

=== step === concept
## Reading CSV Text with read_csv()

Start with the quarterly export from those three library branches. Instead of base R's `read.csv()`, load `readr` and call `read_csv()`, which imports data into a tibble (a table that prints column types right beneath each header).

Run the block below to load the inline CSV text into a tibble.

```r
# Read the raw quarterly library CSV text into a tibble
suppressPackageStartupMessages(library(readr))
raw_csv <- "branch_id,branch,jan,feb,mar,late_fees
104,Central,4120,3980,4350,\"$1,240\"
218,Oakridge,2640,--,2810,$850
305,Harbor,1950,2105,N/A,\"$1,050\""

raw <- read_csv(I(raw_csv), show_col_types = FALSE)
raw
#> # A tibble: 3 × 6
#>   branch_id branch     jan feb   mar   late_fees
#>       <dbl> <chr>    <dbl> <chr> <chr> <chr>    
#> 1       104 Central   4120 3980  4350  $1,240   
#> 2       218 Oakridge  2640 --    2810  $850     
#> 3       305 Harbor    1950 2105  N/A   $1,050   
```

The line `# A tibble: 3 × 6` means 3 branch rows and 6 columns. Each column shows a short angle-bracket type label directly under its header, which we unpack on the next slide.

A few helper details keep this snippet compact and quiet:

- **Inline CSV text:** `I()` wraps literal text (`raw_csv`) so `read_csv()` parses it directly instead of searching for a file on disk (with a real file, pass its path such as `"checkouts.csv"`).
- **Quiet package loading:** `suppressPackageStartupMessages()` hides package-loading messages.
- **No type-summary message:** `show_col_types = FALSE` hides the column-type summary message `read_csv()` prints after reading.
- **Escaped quotes:** inside `raw_csv`, backslashes escape the quotes in `\"$1,240\"` so the comma inside the dollar amount does not split the column.

=== step === concept
## Reading Column Types in a Tibble

Look closely at the angle-bracket type labels printed under the headers in `raw`: `<dbl>` means numeric (double-precision numbers) and `<chr>` means character text. Four columns came in wrong on the very first read: `branch_id` became `<dbl>` even though it is an identifier, and `feb`, `mar`, and `late_fees` all became `<chr>` text.

| Column | Imported type | Values seen | Status |
| --- | --- | --- | --- |
| `branch_id` | `<dbl>` | `104`, `218`, `305` | Wrong: ID code, not a number to average |
| `branch` | `<chr>` | `Central`, `Oakridge`, `Harbor` | OK: branch names |
| `jan` | `<dbl>` | `4120`, `2640`, `1950` | OK: numeric counts |
| `feb` | `<chr>` | `3980`, `--`, `2105` | Wrong: `"--"` forced text |
| `mar` | `<chr>` | `4350`, `2810`, `N/A` | Wrong: `"N/A"` forced text |
| `late_fees` | `<chr>` | `$1,240`, `$850`, `$1,050` | Wrong: `$` and `,` forced text |

=== step === concept
## Inspecting Guessed Column Types

`read_csv()` guesses each column's type independently by scanning its values. That guess is fast, yet a single stray text token (`"--"` or `"N/A"`) flips an entire numeric column into `<chr>`, blocking averages and sums.

Call `spec()` from `readr` to print the exact `cols(...)` blueprint that `read_csv()` guessed, then check `is.numeric()` on `jan`, `feb`, and `mar`.

```r
# Print the guessed column types and test which months are numeric
suppressPackageStartupMessages(library(readr))
raw_csv <- "branch_id,branch,jan,feb,mar,late_fees
104,Central,4120,3980,4350,\"$1,240\"
218,Oakridge,2640,--,2810,$850
305,Harbor,1950,2105,N/A,\"$1,050\""

raw <- read_csv(I(raw_csv), show_col_types = FALSE)
spec(raw)
#> cols(
#>   branch_id = col_double(),
#>   branch = col_character(),
#>   jan = col_double(),
#>   feb = col_character(),
#>   mar = col_character(),
#>   late_fees = col_character()
#> )
cat("jan numeric:", is.numeric(raw$jan), "\n")
#> jan numeric: TRUE 
cat("feb numeric:", is.numeric(raw$feb), "\n")
#> feb numeric: FALSE 
cat("mar numeric:", is.numeric(raw$mar), "\n")
#> mar numeric: FALSE 
```

Only `jan` passed `is.numeric()`, because every row in `jan` held plain digits. Notice `spec()` also gives you the exact `col_*()` function names you will need when you override a guess yourself.

=== step === quiz
## Predict the Guessed Type

Suppose another branch file contains only the month `mar`, with `"N/A"` in the Harbor row. With default settings, what column type will `read_csv()` assign to `mar`?

::predict {"correct":2, "gate":true, "code":"read_csv(I(\"branch,mar\\nCentral,4350\\nHarbor,N/A\"), show_col_types = FALSE)", "ok":"Right. By default, read_csv() recognizes only empty cells and uppercase \"NA\" as missing, so \"N/A\" turns the whole mar column into character text.", "no":"Check what read_csv() recognizes as missing by default: \"N/A\" contains a slash, so it is not treated as a missing marker."}
- `<dbl>` (numeric)
- `<chr>` (character)
- `<lgl>` (logical)
::hint Default missing markers in `read_csv()` are `""` and `"NA"`, not `"N/A"`.

=== step === concept
## Fixing Missing-Value Markers with na

In our library file, `"--"` and `"N/A"` mean a branch's scanner was offline, not literal words. You fix that at import time with the `na` argument, which lists every string `read_csv()` should convert into a true R `NA`.

Keep `""` and `"NA"` inside `c("", "NA", "--", "N/A")` so blank cells and standard `NA` values still convert properly, then verify `feb` is now numeric by taking its mean with `na.rm = TRUE`.

```r
# Convert "--" and "N/A" to true NA values while reading
suppressPackageStartupMessages(library(readr))
raw_csv <- "branch_id,branch,jan,feb,mar,late_fees
104,Central,4120,3980,4350,\"$1,240\"
218,Oakridge,2640,--,2810,$850
305,Harbor,1950,2105,N/A,\"$1,050\""

clean_na <- read_csv(
  I(raw_csv),
  na = c("", "NA", "--", "N/A"),
  show_col_types = FALSE
)
clean_na
#> # A tibble: 3 × 6
#>   branch_id branch     jan   feb   mar late_fees
#>       <dbl> <chr>    <dbl> <dbl> <dbl> <chr>    
#> 1       104 Central   4120  3980  4350 $1,240   
#> 2       218 Oakridge  2640    NA  2810 $850     
#> 3       305 Harbor    1950  2105    NA $1,050   
cat("Mean feb checkouts:", mean(clean_na$feb, na.rm = TRUE), "\n")
#> Mean feb checkouts: 3042.5 
```

Both `feb` and `mar` flipped back to `<dbl>`, and `mean()` returned `3042.5` (the average of `3980` and `2105`) without any errors.

=== step === concept
## Locking Column Types with col_types

Two snags remain in `clean_na`. First, `branch_id` holds identifier codes (`104`, `218`, `305`), not measurements you would ever average or subtract. Even though `readr` automatically keeps codes with leading zeros like `"0104"` as text, digits-only IDs like `104` still get guessed as `<dbl>`.

Lock specific columns explicitly with `col_types = cols(...)`. Here `cols()` accepts one or more `column_name = col_*()` overrides, and `col_character()` forces `branch_id` to stay `<chr>` while letting `read_csv()` guess the other columns as usual.

```r
# Pin branch_id as character text instead of numeric double
suppressPackageStartupMessages(library(readr))
raw_csv <- "branch_id,branch,jan,feb,mar,late_fees
104,Central,4120,3980,4350,\"$1,240\"
218,Oakridge,2640,--,2810,$850
305,Harbor,1950,2105,N/A,\"$1,050\""

clean_types <- read_csv(
  I(raw_csv),
  na = c("", "NA", "--", "N/A"),
  col_types = cols(branch_id = col_character()),
  show_col_types = FALSE
)
clean_types
#> # A tibble: 3 × 6
#>   branch_id branch     jan   feb   mar late_fees
#>   <chr>     <chr>    <dbl> <dbl> <dbl> <chr>    
#> 1 104       Central   4120  3980  4350 $1,240   
#> 2 218       Oakridge  2640    NA  2810 $850     
#> 3 305       Harbor    1950  2105    NA $1,050   
clean_types$branch_id
#> [1] "104" "218" "305"
```

Now `branch_id` prints as `"104"`, `"218"`, and `"305"` with `<chr>` above the column, protecting it from accidental arithmetic.

=== step === concept
## Pulling Numbers Out of Formatted Text

Last snag: `late_fees` still sits as `<chr>` because `"$1,240"`, `"$850"`, and `"$1,050"` include dollar signs and commas. Forcing `col_double()` on currency strings fails because `$` and `,` are not plain digits.

Call `parse_number()` from `readr` on that column instead. It drops currency symbols, commas, and trailing words (such as `"15 books"`), keeping the first clean number in each string. Assign the result back with base R's `$` operator, then sum the fees.

```r
# Strip dollar signs and commas from late_fees using parse_number()
suppressPackageStartupMessages(library(readr))
raw_csv <- "branch_id,branch,jan,feb,mar,late_fees
104,Central,4120,3980,4350,\"$1,240\"
218,Oakridge,2640,--,2810,$850
305,Harbor,1950,2105,N/A,\"$1,050\""

clean_fees <- read_csv(
  I(raw_csv),
  na = c("", "NA", "--", "N/A"),
  col_types = cols(branch_id = col_character()),
  show_col_types = FALSE
)
clean_fees$late_fees <- parse_number(clean_fees$late_fees)
clean_fees
#> # A tibble: 3 × 6
#>   branch_id branch     jan   feb   mar late_fees
#>   <chr>     <chr>    <dbl> <dbl> <dbl>     <dbl>
#> 1 104       Central   4120  3980  4350      1240
#> 2 218       Oakridge  2640    NA  2810       850
#> 3 305       Harbor    1950  2105    NA      1050
cat("Total late fees:", sum(clean_fees$late_fees), "\n")
#> Total late fees: 3140 
```

In the output, `late_fees` is now numeric `<dbl>` (`1240`, `850`, and `1050`), with dollar signs and commas removed. Calling `sum()` returns `3140` in total quarterly late fees across the three branches.

The diagram below puts all three import snags and their `readr` fixes side by side for quick recall.

<img src="www/lesson-diagrams/Importing-and-Tidy-Data-in-R/import-fixes.svg" alt="Diagram mapping raw CSV missing markers, numeric branch ID codes, and dollar-formatted fees to na, cols with col_character, and parse_number fixes" class="lesson-diagram">

=== step === quiz
## Match Each Snag to Its Fix

Pair each raw CSV snag from the library export with the `readr` fix that resolves it cleanly.

::match {"gate":true, "prompt":"Match each import snag on the left to the right fix on the right.", "pairs":[["\"--\" and \"N/A\" missing markers","na = c(\"\", \"NA\", \"--\", \"N/A\")"],["Digits-only branch_id code \"104\"","col_types = cols(branch_id = col_character())"],["Currency text \"$1,240\"","parse_number(df$late_fees)"]], "ok":"Spot on. na converts custom missing strings, cols() with col_character() keeps IDs as text, and parse_number() strips currency symbols and commas.", "no":"Think about what broke each column: missing markers belong in na, identifier types belong in col_types = cols(...), and $ or commas come off with parse_number()."}
::hint Ask which snag happens during type guessing versus which one needs symbols stripped from text.

=== step === tryit
## Try It: Clean a Messy Branch CSV

A second group of branches (Westside, Northview, and Lakeside) sent a CSV with `"none"` for a missing February count, a numeric `branch_id`, and formatted `late_fees`. Replace the three `____` blanks so `"none"` becomes `NA`, `branch_id` stays `<chr>`, and `late_fees` becomes `<dbl>`.

```r
# Clean missing markers, lock branch_id as text, and parse late_fees
suppressPackageStartupMessages(library(readr))
books_csv <- "branch_id,branch,feb,late_fees
412,Westside,3100,$640
509,Northview,none,\"$1,120\"
620,Lakeside,1840,$390"

books <- read_csv(
  I(books_csv),
  na = c("", "NA", ____),
  col_types = cols(branch_id = ____),
  show_col_types = FALSE
)
books$late_fees <- ____(books$late_fees)
books
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n|,|[(])[ \\t]*na[ \\t]*=[ \\t]*c[ \\t]*[(][^)#\\n]*[\"']none[\"'][^)#\\n]*[)])(?=[\\s\\S]*(?:^|\\n|,|[(])[ \\t]*col_types[ \\t]*=[ \\t]*(?:readr::)?cols[ \\t]*[(][^)#\\n]*branch_id[ \\t]*=[ \\t]*(?:readr::)?col_character[ \\t]*[(][ \\t]*[)][^)#\\n]*[)])(?=[\\s\\S]*(?:^|\\n)[ \\t]*books\\$late_fees[ \\t]*(?:<-|=)[ \\t]*(?:readr::)?parse_number[ \\t]*[(][ \\t]*books\\$late_fees[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*books[ \\t]*[)]|books)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean import. \"none\" is now NA, branch_id stays character text, and late_fees converted cleanly to numeric 640, 1120, and 390.", "no":"Fill all three blanks: pass \"none\" inside na = c(...), set branch_id = col_character(), and wrap books$late_fees inside parse_number()."}
::hint Remember to put quotes around `"none"` and include parentheses on `col_character()`.
::hint The third blank needs only the function name `parse_number`.
::solution
```r
# Clean missing markers, lock branch_id as text, and parse late_fees
suppressPackageStartupMessages(library(readr))
books_csv <- "branch_id,branch,feb,late_fees
412,Westside,3100,$640
509,Northview,none,\"$1,120\"
620,Lakeside,1840,$390"

books <- read_csv(
  I(books_csv),
  na = c("", "NA", "none"),
  col_types = cols(branch_id = col_character()),
  show_col_types = FALSE
)
books$late_fees <- parse_number(books$late_fees)
books
#> # A tibble: 3 × 4
#>   branch_id branch      feb late_fees
#>   <chr>     <chr>     <dbl>     <dbl>
#> 1 412       Westside   3100       640
#> 2 509       Northview    NA      1120
#> 3 620       Lakeside   1840       390
```

=== step === concept
## Why Wide Tables Fight Analysis

Once Oakridge and Harbor email back those two missing scanner counts (`2510` and `2040`), your quarterly checkout table is clean and completely numeric. Setting `branch_id` and `late_fees` aside for now to focus on monthly checkouts gives you this table:

```r
# Load the complete quarterly checkout table in wide layout
suppressPackageStartupMessages(library(readr))
wide_csv <- "branch,jan,feb,mar
Central,4120,3980,4350
Oakridge,2640,2510,2810
Harbor,1950,2105,2040"

checkouts_wide <- read_csv(I(wide_csv), show_col_types = FALSE)
checkouts_wide
#> # A tibble: 3 × 4
#>   branch     jan   feb   mar
#>   <chr>    <dbl> <dbl> <dbl>
#> 1 Central   4120  3980  4350
#> 2 Oakridge  2640  2510  2810
#> 3 Harbor    1950  2105  2040
```

This layout is easy for a human to scan on a printed memo, yet ask one simple question: where is the `month` variable? It is trapped across three column headers (`jan`, `feb`, `mar`) rather than living inside its own column.

When April arrives, you have to add another column, and you cannot pass one `month` column and one `checkouts` column to summary or plotting functions.

=== step === concept
## The Three Rules of Tidy Data

A table arranged so R tools can group, summarize, and plot it without column juggling is called **tidy data**. Every tidy table obeys three rules:

1. **Each variable forms a column** (`branch`, `month`, and `checkouts`).
2. **Each observation forms a row** (one branch in one month gets its own row).
3. **Each value sits in its own cell** (one checkout count per cell).

The diagram below shows how our 3-row by 4-column wide table maps into a 9-row by 3-column tidy table, keeping every branch paired with its exact monthly count.

<img src="www/lesson-diagrams/Importing-and-Tidy-Data-in-R/wide-to-tidy.svg" alt="Wide 3 by 4 library checkouts table reshaping via pivot_longer into a tidy 9 by 3 table with branch, month, and checkouts columns" class="lesson-diagram">

=== step === quiz
## Spot the Untidy Tables

Select every table below that breaks at least one rule of tidy data.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Putting years across column headers hides the year variable, and cramming two numbers into one cell breaks the one-value-per-cell rule.", "no":"Re-check each table against the three rules: one variable per column, one observation per row, and one value per cell."}
- Columns `branch`, `2024`, `2025`, `2026` holding checkout counts
- Columns `branch`, `month`, `checkouts`, with one branch-month per row
- Columns `branch`, `month`, `checkouts_and_returns` holding `"4120 / 3890"`
- Columns `branch`, `month`, `late_fees`, with one branch-month per row
::hint Look for values hidden in column headers and cells that pack two measurements together.

=== step === concept
## Reshaping Wide to Long with pivot_longer()

To turn `checkouts_wide` into a table that obeys those three tidy-data rules, reshape it in R with `pivot_longer()` from `tidyr`.

Load `tidyr` and call `pivot_longer()` to fold wide columns into two taller columns. Pass three arguments:

- `cols`: which wide columns to gather (`c(jan, feb, mar)`).
- `names_to`: the quoted name for the new column holding old headers (`"month"`).
- `values_to`: the quoted name for the new column holding cell values (`"checkouts"`).

Existing columns in `cols` can be named without quotes, whereas `names_to` and `values_to` take quotes because those new columns do not exist yet. Run the block below to pipe `checkouts_wide` into `pivot_longer()` and then compute the overall monthly average with `mean()`.

```r
# Reshape checkouts_wide into a 9-row tidy table with pivot_longer()
suppressPackageStartupMessages(library(readr))
suppressPackageStartupMessages(library(tidyr))
wide_csv <- "branch,jan,feb,mar
Central,4120,3980,4350
Oakridge,2640,2510,2810
Harbor,1950,2105,2040"

checkouts_wide <- read_csv(I(wide_csv), show_col_types = FALSE)
checkouts_long <- checkouts_wide |>
  pivot_longer(
    cols = c(jan, feb, mar),
    names_to = "month",
    values_to = "checkouts"
  )
checkouts_long
#> # A tibble: 9 × 3
#>   branch   month checkouts
#>   <chr>    <chr>     <dbl>
#> 1 Central  jan        4120
#> 2 Central  feb        3980
#> 3 Central  mar        4350
#> 4 Oakridge jan        2640
#> 5 Oakridge feb        2510
#> 6 Oakridge mar        2810
#> 7 Harbor   jan        1950
#> 8 Harbor   feb        2105
#> 9 Harbor   mar        2040
cat("Mean monthly checkouts:", mean(checkouts_long$checkouts), "\n")
#> Mean monthly checkouts: 2945 
```

All 9 checkout counts now sit in one numeric `checkouts` column, so `mean()` computes `2945` cleanly in a single line.

=== step === widget
## Explore the Wide-to-Long Reshape

Click **Wide** and **Long (tidy)** below to watch the three month columns fold down into `month` and `checkouts`, keeping each branch linked to its own counts. Notice the interactive R snippet updates to show the matching `tidyr` call (`pivot_longer()` when viewing Long, and its reverse `pivot_wider()` when viewing Wide).

::widget reshape-grid {"wide":{"cols":["branch","jan","feb","mar"],"rows":[["Central",4120,3980,4350],["Oakridge",2640,2510,2810],["Harbor",1950,2105,2040]]},"idCols":["branch"],"namesTo":"month","valuesTo":"checkouts"}

=== step === quiz
## Predict the Row Count After Pivoting

Suppose a larger city library has 4 branches and 6 monthly columns (`jan` through `jun`), plus 1 `branch` ID column. How many rows will the table have after pivoting the 6 month columns longer?

::slider-guess {"gate":true, "min":4, "max":36, "step":1, "start":10, "answer":24, "tol":0, "label":"Rows in the tidy table", "unit":" rows", "ok":"Exact. Each of the 4 branches gets 6 rows (one per month), giving 4 x 6 = 24 rows.", "no":"Multiply the number of branches by the number of month columns being stacked into rows."}
::hint Remember our 3 branches and 3 months produced 9 rows.

=== step === concept
## Shorthand Selection with -branch

Listing every month inside `cols = c(jan, feb, mar)` gets tedious when a spreadsheet has twelve or thirty-six months. A cleaner shorthand is `cols = -branch`, where the minus sign means "gather every column except `branch`."

Always verify the output size with `dim()` or `nrow()` so it matches `branches x months`.

```r
# Pivot with the -branch shortcut and verify dimensions
suppressPackageStartupMessages(library(readr))
suppressPackageStartupMessages(library(tidyr))
wide_csv <- "branch,jan,feb,mar
Central,4120,3980,4350
Oakridge,2640,2510,2810
Harbor,1950,2105,2040"

checkouts_wide <- read_csv(I(wide_csv), show_col_types = FALSE)
tidy_check <- checkouts_wide |>
  pivot_longer(
    cols = -branch,
    names_to = "month",
    values_to = "checkouts"
  )
dim(tidy_check)
#> [1] 9 3
nrow(tidy_check)
#> [1] 9
```

`dim()` confirms `9` rows by `3` columns (`3` branches times `3` months), and `nrow()` reports `9`.

=== step === concept
## Two Classic pivot_longer() Mistakes

Compare the working `pivot_longer()` arguments against the two broken lines that most often trigger errors:

```text
Working:   cols = -branch, names_to = "month", values_to = "checkouts"
Mistake 1: cols = c(branch, jan, feb, mar)
Mistake 2: names_to = month
```

- **Including the ID column:** passing `cols = c(branch, jan, feb, mar)` mixes text `branch` names with numeric month counts, triggering a type-mismatch error because `pivot_longer()` cannot stack both types into one column.
- **Omitting the quotes:** writing `names_to = month` fails with an object-not-found error because R looks for an existing object named `month` instead of creating a new column name (the same happens if you leave quotes off `"checkouts"` in `values_to`).

=== step === quiz
## Complete the pivot_longer() Call

Fill in the three slots to reshape `checkouts_wide` (columns `branch`, `jan`, `feb`, and `mar`) into tidy columns named `month` and `checkouts` using the minus-sign exclusion shortcut.

::fill-blank {"gate":true, "prompt":"pivot_longer(checkouts_wide, cols = ___, names_to = \"___\", values_to = \"___\")", "blanks":["-branch","month","checkouts"], "bank":["-branch","month","checkouts","branch","jan","wide"], "ok":"Nice work. -branch excludes the ID column, \"month\" catches the old column headers, and \"checkouts\" holds the numeric counts.", "no":"Exclude the ID column with a leading minus sign, then name the header column first (names_to) and the numeric count column second (values_to)."}
::hint The minus sign keeps `branch` fixed as the ID column while gathering all remaining columns.

=== step === tryit
## Try It: Reshape Quarterly Returns to Tidy Data

Here are second-quarter book returns (`apr`, `may`, `jun`) for the same three branches. Pipe `returns_wide` into `pivot_longer()` to create `returns_long` with columns `branch`, `month`, and `returns`, then print `returns_long`.

```r
# Reshape returns_wide into a 9-row tidy table named returns_long
suppressPackageStartupMessages(library(readr))
suppressPackageStartupMessages(library(tidyr))
returns_csv <- "branch,apr,may,jun
Central,3890,4020,4150
Oakridge,2480,2590,2630
Harbor,1910,1980,2025"

returns_wide <- read_csv(I(returns_csv), show_col_types = FALSE)
returns_long <- returns_wide |>
  pivot_longer(
    cols = ____,
    names_to = ____,
    values_to = ____
  )
returns_long
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[ \\t]*returns_long[ \\t]*(?:<-|=)[ \\t]*(?:returns_wide[ \\t]*(?:[|]>|%>%)\\s*(?:tidyr::)?pivot_longer[ \\t]*[(]|(?:tidyr::)?pivot_longer[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*)?returns_wide[ \\t]*,))(?=[\\s\\S]*(?:^|\\n|,|[(])[ \\t]*cols[ \\t]*=[ \\t]*(?:[-!](?:c[ \\t]*[(][ \\t]*[\"']?branch[\"']?[ \\t]*[)]|branch(?![A-Za-z0-9_.]))|c[ \\t]*[(][ \\t]*[\"']?apr[\"']?[ \\t]*,[ \\t]*[\"']?may[\"']?[ \\t]*,[ \\t]*[\"']?jun[\"']?[ \\t]*[)]|apr[ \\t]*:[ \\t]*jun(?![A-Za-z0-9_.]))[ \\t]*(?:[,)]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|,|[(])[ \\t]*names_to[ \\t]*=[ \\t]*(?:\"month\"|'month')[ \\t]*(?:[,)]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|,|[(])[ \\t]*values_to[ \\t]*=[ \\t]*(?:\"returns\"|'returns')[ \\t]*(?:[,)]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*returns_long[ \\t]*[)]|returns_long)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Tidy and verified. returns_long holds 9 rows with one branch-month observation per row across branch, month, and returns.", "no":"Check all three arguments: use -branch (or c(apr, may, jun)) for cols, quoted \"month\" for names_to, and quoted \"returns\" for values_to."}
::hint Remember to quote both new column names: `"month"` and `"returns"`.
::hint You can pass `-branch` for `cols` so all three month columns are gathered automatically.
::solution
```r
# Reshape returns_wide into a 9-row tidy table named returns_long
suppressPackageStartupMessages(library(readr))
suppressPackageStartupMessages(library(tidyr))
returns_csv <- "branch,apr,may,jun
Central,3890,4020,4150
Oakridge,2480,2590,2630
Harbor,1910,1980,2025"

returns_wide <- read_csv(I(returns_csv), show_col_types = FALSE)
returns_long <- returns_wide |>
  pivot_longer(
    cols = -branch,
    names_to = "month",
    values_to = "returns"
  )
returns_long
#> # A tibble: 9 × 3
#>   branch   month returns
#>   <chr>    <chr>   <dbl>
#> 1 Central  apr      3890
#> 2 Central  may      4020
#> 3 Central  jun      4150
#> 4 Oakridge apr      2480
#> 5 Oakridge may      2590
#> 6 Oakridge jun      2630
#> 7 Harbor   apr      1910
#> 8 Harbor   may      1980
#> 9 Harbor   jun      2025
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R for Data Science (2e), Chapter 5: Data tidying](https://r4ds.hadley.nz/data-tidy.html)
- [R for Data Science (2e), Chapter 7: Data import](https://r4ds.hadley.nz/data-import.html)
- [readr package documentation](https://readr.tidyverse.org/)
- [tidyr pivot_longer() reference](https://tidyr.tidyverse.org/reference/pivot_longer.html)

=== step === complete
## Clean In, Tidy Out

You can now inspect CSV imports with `read_csv()` and `spec()`, convert custom missing markers with `na`, lock identifier columns with `col_types = cols(...)`, and strip currency formatting with `parse_number()`.

You can also spot untidy wide tables using the three tidy-data rules and reshape them cleanly into one observation per row with `pivot_longer()`. With tidy rows in place, the next lesson puts `dplyr` verbs to work filtering, sorting, and summarizing them.
