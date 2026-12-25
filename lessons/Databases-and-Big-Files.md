---
title: "Importing Data Lesson 4: Databases and Big Files"
description: "Query only the rows and columns you need from SQL databases with DBI and duckdb, trim big CSVs with readr, and know when columnar Parquet wins."
keywords: "duckdb, DBI, RSQLite, dbGetQuery, dbListTables, dbDisconnect, readr, col_select, n_max, encoding, Parquet, arrow, importing big data R"
catalog_blurb: "Query SQL databases and trim oversized files before loading"
post_type: "LESSON"
curriculum_id: "1.4.4"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-import"
course_title: "Importing Data into R"
course_lesson: "4"
course_total: "5"
course_landing: "R-Foundations-Import-Course.html"
course_prev: "JSON-and-Web-Data.html"
course_next: "Saving-and-Exporting-Data.html"
target_minutes: "12"
---

=== step === cover
## Databases and Big Files

<img src="www/lesson-scenes/Databases-and-Big-Files.webp" alt="A massive overflowing archive drawer funneling down to just two sleek selected green row cards" class="lesson-scene-img">

A city electric utility logs hourly readings from 12,000 smart meters: meter ID, substation, hour, kilowatt-hours, voltage, and status code. Over a single year, that grows to roughly 105 million rows.

Yet today's question is small: how much energy did Westside substation draw on Tuesday? Loading all 105 million rows into laptop memory just to keep one substation wastes time and can stall or crash R.

How do you pull only the rows and columns you need when the full dataset lives in a SQL database or an oversized file?

=== step === concept
## Pull Only What You Need

The habit behind big-data imports is simple: **filter before you load**. Instead of dragging an entire archive into R and dropping unwanted pieces afterward, tell the storage layer which rows and columns you want first.

<img src="www/lesson-diagrams/Databases-and-Big-Files/filter-before-import.svg" alt="Comparison diagram showing loading all 105 million rows into R memory versus filtering at the source to pull only 6 rows and 2 columns" class="lesson-diagram">

Most large datasets arrive in one of two places on disk: a **SQL database** (which can answer filter questions before sending any data) or an **oversized flat file** such as a multi-gigabyte CSV (where you tell R to read fewer rows or skip unused columns).

=== step === quiz
## Why Filter at the Source?

You need Tuesday morning readings for one substation out of a 105-million-row archive. Why filter before loading into R?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Asking the source to trim rows and columns avoids stuffing unwanted data into R memory first.", "no":"R can filter large data frames once loaded, and SQL databases let you query subsets directly. The real cost is hauling every unused row and column into memory before filtering starts."}
- Because R cannot filter any data frame with more than 1,000 rows.
- Because loading every row and column wastes memory and time before filtering even starts.
- Because SQL databases hide your rows until you copy the entire table into R.
::hint Think about what happens to R memory when unused rows are loaded first.

=== step === concept
## Two Packages Behind Every SQL Connection

Start with the SQL database case: suppose the utility stores its smart-meter history in a single DuckDB database file named `"meters.duckdb"`. To read from any SQL database in R, you pair two packages.

**DBI** provides one consistent set of R commands that work across different SQL database systems. **duckdb** provides the **driver** (a translator that speaks DuckDB's file format) for self-contained database files that need no separate server. Because `DBI` keeps the same commands everywhere, switching to SQLite (`RSQLite::SQLite()`) or PostgreSQL later only swaps the driver.

| Package | Role |
|---|---|
| `DBI` | Shared R interface for connecting to, inspecting, and querying SQL databases |
| `duckdb` | Database driver that translates `DBI` commands into fast single-file DuckDB storage |

=== step === concept
## Open a Connection With dbConnect()

To open a lightweight **connection handle** (`con`) without copying any rows into R, call `dbConnect()` with a database driver and location. Here `duckdb::duckdb()` uses `package::function()` syntax to grab the `duckdb()` driver function explicitly from `duckdb`.

```r
# Open a lightweight in-memory DuckDB connection handle
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
print(class(con)[[1]])
#> [1] "duckdb_connection"
dbDisconnect(con)
```

The printed `"duckdb_connection"` class confirms that `con` is just a lightweight handle to the database, not a table of rows. (The final `dbDisconnect(con)` line closes the handle when you finish; you will see why that matters right after querying.)

**Two in-page demo details:**

- `":memory:"` creates a tiny temporary DuckDB database in RAM so this demo runs in the page. With a real file on disk, pass `"meters.duckdb"` instead.
- `suppressPackageStartupMessages()` only hides package startup banners here. In your own scripts, plain `library(DBI)` and `library(duckdb)` work identically.

=== step === concept
## List the Tables Before Loading Rows

Once you hold a connection handle `con`, ask what tables live inside the database with `dbListTables(con)` before loading any rows.

The `dbWriteTable()` lines below only build a tiny in-memory DuckDB database so this code runs right inside the page. With a real file on disk, you skip straight to `dbConnect(duckdb::duckdb(), "meters.duckdb")` and call `dbListTables(con)`.

```r
# Build a tiny in-memory DuckDB database and list its tables
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
readings <- data.frame(
  meter_id = c("M101", "M102", "M103", "M104", "M105", "M106", "M201", "M202"),
  substation = c(rep("Westside", 6), "Northside", "Northside"),
  hour = c("06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "06:00", "08:00"),
  kwh = c(11.4, 15.8, 19.2, 21.5, 20.1, 17.6, 22.1, 19.4)
)
substations <- data.frame(
  substation = c("Westside", "Northside", "Eastside"),
  district = c("River", "Oak", "Harbor")
)
dbWriteTable(con, "readings", readings)
dbWriteTable(con, "substations", substations)
print(dbListTables(con))
#> [1] "readings"    "substations"
dbDisconnect(con)
```

The output lists `"readings"` and `"substations"` as the two tables stored inside the database, returned without pulling a single row into R.

=== step === quiz
## Predict What dbListTables() Returns

Suppose `meters.duckdb` sits on disk with two tables (`readings` and `substations`) holding millions of rows. What does this code return?

::predict {"correct":2, "gate":true, "code":"con <- dbConnect(duckdb::duckdb(), \"meters.duckdb\")\ndbListTables(con)", "ok":"Correct. con is just a lightweight handle, and dbListTables(con) returns a short character vector of table names without loading any rows.", "no":"Opening a connection and listing tables never reads table rows or column names into R memory. It only asks the database for the table names."}
- Every row from both tables combined into one large data frame.
- A character vector naming the tables inside the database.
- Only the column names of the first table.
::hint Remember: dbConnect() gives you a connection handle, not the data itself.

=== step === concept
## Write a Focused SQL Question

Once you know the table name (`readings`), write a short SQL string asking for just the rows and columns you need:

```r-static
# SQL query asking DuckDB for Westside's hour and kwh columns
"SELECT hour, kwh FROM readings WHERE substation = 'Westside'"
```

Read the three SQL keywords left to right:

- `SELECT` picks the columns to keep (`hour, kwh`).
- `FROM` names the table (`readings`).
- `WHERE` keeps only the matching rows (`substation = 'Westside'`). Unlike R's `==`, SQL uses a single `=` to test equality.

Watch the nested quotes: outer double quotes wrap the whole SQL string for R, while inner single quotes wrap the text value `'Westside'` for SQL.

=== step === concept
## Run the Query With dbGetQuery()

Pass your connection handle `con` and that SQL string to `dbGetQuery()`. DuckDB filters inside the database and sends back only a compact R data frame with Westside's matching rows.

```r
# Query only hour and kwh for Westside substation
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
readings <- data.frame(
  meter_id = c("M101", "M102", "M103", "M104", "M105", "M106", "M201", "M202"),
  substation = c(rep("Westside", 6), "Northside", "Northside"),
  hour = c("06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "06:00", "08:00"),
  kwh = c(11.4, 15.8, 19.2, 21.5, 20.1, 17.6, 22.1, 19.4)
)
dbWriteTable(con, "readings", readings)
west <- dbGetQuery(
  con,
  "SELECT hour, kwh FROM readings WHERE substation = 'Westside'"
)
print(west)
#>    hour  kwh
#> 1 06:00 11.4
#> 2 08:00 15.8
#> 3 10:00 19.2
#> 4 12:00 21.5
#> 5 14:00 20.1
#> 6 16:00 17.6
dbDisconnect(con)
```

The query returned just 6 Westside rows from 06:00 to 16:00 (ranging from 11.4 to 21.5 kWh, peaking at 12:00); `meter_id`, `substation`, and both `Northside` rows never entered `west`.

=== step === concept
## Inspect the Pulled Subset Visually

The query just returned six compact rows for Westside substation from `06:00` to `16:00`. Because the heavy filtering already happened inside DuckDB, plotting the result is instant.

Switch between `bar`, `line`, and `point` below to see how Westside climbs from 11.4 kWh at 06:00 to a 21.5 kWh peak at 12:00 before dipping to 17.6 kWh at 16:00. Notice how `line` makes the curve easier to read than `bar`. Press Run to draw the same chart with `ggplot2`, R's plotting package.

::widget chart-plotter {"data":[{"x":"06:00","y":11.4},{"x":"08:00","y":15.8},{"x":"10:00","y":19.2},{"x":"12:00","y":21.5},{"x":"14:00","y":20.1},{"x":"16:00","y":17.6}],"geoms":["bar","line","point"],"x":"hour","y":"kwh","code":{"bar":"ggplot(df, aes(factor(hour), kwh)) + geom_col()","line":"ggplot(df, aes(hour, kwh, group = 1)) + geom_line() + geom_point()","point":"ggplot(df, aes(hour, kwh)) + geom_point()"}}

=== step === quiz
## Order the Database Workflow

Drag or move the four actions into the order you run them when pulling data from a SQL database.

::reorder {"gate":true, "prompt":"Put these four database tasks in order from first to last:", "ok":"Spot on. Load the packages, connect, inspect and query, then disconnect cleanly when finished.", "no":"Think about what has to exist first: you cannot connect before loading the packages, you cannot query before opening con, and closing con always comes last."}
- Load DBI and duckdb
- Open a connection with dbConnect()
- List tables with dbListTables() and query with dbGetQuery()
- Close the connection with dbDisconnect()
::hint You always close the database handle as your final cleanup call.

=== step === concept
## Always Disconnect Cleanly

You placed `dbDisconnect(con)` last in that workflow for a concrete reason: leaving database connections open ties up file locks and, on shared servers, burns through limited connection slots. Calling `dbDisconnect(con)` as soon as you finish pulling data frees those resources immediately.

You can confirm a handle is closed with `dbIsValid(con)`, which checks whether the connection is still open.

```r
# Check that dbIsValid() flips to FALSE after disconnecting
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
print(dbIsValid(con))
#> [1] TRUE
dbDisconnect(con)
print(dbIsValid(con))
#> [1] FALSE
```

Here `TRUE` shows the connection is open right after `dbConnect()`, and `FALSE` confirms `dbDisconnect(con)` closed the handle and released any file lock.

=== step === tryit
## Try It: Query One Substation From DuckDB

Write a query that pulls only `meter_id` and `kwh` for rows where `substation` equals `'Northside'`, then close the connection cleanly.

Replace the first `____` with a SQL string (using `SELECT`, `FROM`, and `WHERE`), and replace the second `____` with the function that closes `con`.

```r
# Pull only meter_id and kwh for Northside, then close con
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
sample_df <- data.frame(
  meter_id = c("M101", "M102", "M201", "M202"),
  substation = c("Westside", "Westside", "Northside", "Northside"),
  kwh = c(14.2, 18.6, 22.1, 19.4),
  voltage = c(120, 119, 121, 120)
)
dbWriteTable(con, "readings", sample_df)

north <- dbGetQuery(con, ____)
print(north)
____(con)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*north[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*north[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*north[ \\t]*(?:<-|=)[ \\t]*(?:(?:DBI::)?dbGetQuery\\s*[(]\\s*(?:conn\\s*=\\s*)?con\\s*,\\s*(?:statement\\s*=\\s*)?(?:\"\\s*[Ss][Ee][Ll][Ee][Cc][Tt]\\s+(?:meter_id\\s*,\\s*kwh|kwh\\s*,\\s*meter_id)\\s+[Ff][Rr][Oo][Mm]\\s+readings\\s+[Ww][Hh][Ee][Rr][Ee]\\s+substation\\s*=\\s*\\x27Northside\\x27\\s*;?\\s*\"|\\x27\\s*[Ss][Ee][Ll][Ee][Cc][Tt]\\s+(?:meter_id\\s*,\\s*kwh|kwh\\s*,\\s*meter_id)\\s+[Ff][Rr][Oo][Mm]\\s+readings\\s+[Ww][Hh][Ee][Rr][Ee]\\s+substation\\s*=\\s*\"Northside\"\\s*;?\\s*\\x27)\\s*[)]|con\\s*\\|>\\s*(?:DBI::)?dbGetQuery\\s*[(]\\s*(?:statement\\s*=\\s*)?(?:\"\\s*[Ss][Ee][Ll][Ee][Cc][Tt]\\s+(?:meter_id\\s*,\\s*kwh|kwh\\s*,\\s*meter_id)\\s+[Ff][Rr][Oo][Mm]\\s+readings\\s+[Ww][Hh][Ee][Rr][Ee]\\s+substation\\s*=\\s*\\x27Northside\\x27\\s*;?\\s*\"|\\x27\\s*[Ss][Ee][Ll][Ee][Cc][Tt]\\s+(?:meter_id\\s*,\\s*kwh|kwh\\s*,\\s*meter_id)\\s+[Ff][Rr][Oo][Mm]\\s+readings\\s+[Ww][Hh][Ee][Rr][Ee]\\s+substation\\s*=\\s*\"Northside\"\\s*;?\\s*\\x27)\\s*[)])[ \\t]*(?:;(?:[^#\\n]*;)?|(?:;[^\\n]*|(?:#[^\\n]*)?)\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:DBI::)?dbDisconnect[ \\t]*[(][ \\t]*(?:conn[ \\t]*=[ \\t]*)?con[ \\t]*[)]|con\\s*\\|>\\s*(?:DBI::)?dbDisconnect\\s*[(]\\s*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:DBI::)?dbDisconnect[ \\t]*[(][ \\t]*(?:conn[ \\t]*=[ \\t]*)?con[ \\t]*[)]|con\\s*\\|>\\s*(?:DBI::)?dbDisconnect\\s*[(]\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You pulled just the two Northside columns you asked for and closed the connection cleanly.", "no":"Check both blanks: keep only meter_id and kwh from readings where substation = 'Northside', and close con with dbDisconnect(con)."}
::hint Wrap the SQL query in double quotes and put single quotes around 'Northside'.
::hint Call dbDisconnect(con) on the final line to close the open handle.
::solution
```r
# Pull only meter_id and kwh for Northside, then close con
suppressPackageStartupMessages(library(DBI))
suppressPackageStartupMessages(library(duckdb))

con <- dbConnect(duckdb::duckdb(), ":memory:")
sample_df <- data.frame(
  meter_id = c("M101", "M102", "M201", "M202"),
  substation = c("Westside", "Westside", "Northside", "Northside"),
  kwh = c(14.2, 18.6, 22.1, 19.4),
  voltage = c(120, 119, 121, 120)
)
dbWriteTable(con, "readings", sample_df)

north <- dbGetQuery(con, "SELECT meter_id, kwh FROM readings WHERE substation = 'Northside'")
print(north)
#>   meter_id  kwh
#> 1     M201 22.1
#> 2     M202 19.4
dbDisconnect(con)
```

=== step === concept
## Peek at Large CSVs With n_max

Often data arrives not in a database, but as a huge CSV file on disk. Before committing time and memory to reading the whole file, peek at its first few rows with `n_max` in `readr::read_csv()`.

Passing `n_max = 3` stops parsing right after three data rows (not counting the header), so you can check column names, formats, and sample values in a fraction of a second.

Here `I(raw_csv)` passes inline CSV text directly to `read_csv()` so it runs right in the page (and `show_col_types = FALSE` hides column-type startup messages). On your computer, pass a file path string such as `"meters_2026.csv"` instead.

```r
# Read only the first 3 data rows to preview a CSV
suppressPackageStartupMessages(library(readr))

raw_csv <- "meter_id,substation,hour,kwh
M101,Westside,06:00,11.4
M102,Westside,08:00,15.8
M103,Westside,10:00,19.2
M104,Westside,12:00,21.5
M201,Northside,06:00,22.1
M202,Northside,08:00,19.4"

preview <- read_csv(I(raw_csv), n_max = 3, show_col_types = FALSE)
print(preview)
#> # A tibble: 3 × 4
#>   meter_id substation hour     kwh
#>   <chr>    <chr>      <time> <dbl>
#> 1 M101     Westside   06:00   11.4
#> 2 M102     Westside   08:00   15.8
#> 3 M103     Westside   10:00   19.2
```

The output `# A tibble: 3 × 4` shows 3 rows by 4 columns containing only `M101` through `M103`, with `hour` parsed as `<time>` and `kwh` as numeric `<dbl>`; rows `M104` through `M202` were never read.

=== step === concept
## Skip Unused Columns With col_select

When you are ready to read all rows, you still rarely need every column. Wide utility exports often bundle voltage logs, status codes, and long maintenance notes beside the two fields you actually want.

Passing `col_select = c(meter_id, kwh)` to `read_csv()` drops every other column *while reading*, so skipped columns never enter memory in your R session. Notice `col_select` accepts unquoted column names inside `c()`, unlike base R subsetting (quoted strings like `c("meter_id", "kwh")` work too).

```r
# Keep only 2 of 6 columns while reading a CSV
suppressPackageStartupMessages(library(readr))

wide_csv <- "meter_id,substation,hour,voltage,status,kwh
M101,Westside,06:00,120,OK,11.4
M102,Westside,08:00,119,OK,15.8
M103,Westside,10:00,121,OK,19.2
M104,Westside,12:00,120,OK,21.5"

slim <- read_csv(I(wide_csv), col_select = c(meter_id, kwh), show_col_types = FALSE)
print(slim)
#> # A tibble: 4 × 2
#>   meter_id   kwh
#>   <chr>    <dbl>
#> 1 M101      11.4
#> 2 M102      15.8
#> 3 M103      19.2
#> 4 M104      21.5
cat("Columns kept:", ncol(slim), "of 6\n")
#> Columns kept: 2 of 6
```

The printed `# A tibble: 4 × 2` table and `Columns kept: 2 of 6` line confirm that only `meter_id` and `kwh` entered R, while the other 4 columns were skipped during reading.

=== step === quiz
## Complete the Trimmed read_csv() Call

Fill in the two `read_csv()` arguments that limit both rows and columns at read time.

::fill-blank {"gate":true, "prompt":"To preview the first 10 rows and keep only meter_id and kwh when reading a large CSV, pass ___ = 10 and ___ = c(meter_id, kwh) to read_csv().", "blanks":["n_max","col_select"], "bank":["n_max","col_select","na","skip"], "ok":"Exactly right. n_max caps how many data rows are read, and col_select chooses which columns to keep.", "no":"n_max controls the maximum number of data rows to read, while col_select names the columns to keep."}
::hint One argument names the maximum number of rows; the other selects columns.

=== step === concept
## Fix Broken Accents With locale(encoding = ...)

Row and column limits handle file size, yet older billing CSVs bring another snag. District names that should read `"Cañón"` and `"Café"` print garbled text like `"Ca\xf1\xf3n"` and `"Caf\xe9"`.

A text **encoding** is the byte-to-character table that turns raw bytes on disk into letters and accents. `readr` expects **UTF-8** by default, while older Western European billing exports often use **Latin-1**.

Instead of editing a multi-gigabyte file by hand, pass `locale = locale(encoding = "latin1")` to `read_csv()`. The `locale()` helper bundles regional read settings, such as text encoding, into the `locale =` argument.

```r-static
# Read a legacy Latin-1 CSV directly from disk
billing <- read_csv("billing_legacy.csv", locale = locale(encoding = "latin1"))
```

Here `read_csv()` decodes those legacy bytes straight into clean accented text without changing the source file on disk.

=== step === concept
## Compare UTF-8 vs Latin-1 Live

Focus on the two `read_csv()` calls below: the same Latin-1 file is read once with default UTF-8 into `bad`, and once with `locale = locale(encoding = "latin1")` into `good`.

```r
# Compare default UTF-8 reading against explicit latin1 encoding
suppressPackageStartupMessages(library(readr))

tf <- tempfile(fileext = ".csv")
latin_bytes <- iconv(
  "meter_id,district,kwh\nM101,Ca\u00f1\u00f3n,14.2\nM102,Caf\u00e9,19.8\n",
  from = "UTF-8", to = "latin1", toRaw = TRUE
)[[1]]
writeBin(latin_bytes, tf)

bad <- read_csv(tf, show_col_types = FALSE)
good <- read_csv(tf, locale = locale(encoding = "latin1"), show_col_types = FALSE)
print(bad$district)
#> [1] "Ca\xf1\xf3n" "Caf\xe9"    
print(good$district)
#> [1] "Cañón" "Café" 
unlink(tf)
```

In `bad$district`, `"Ca\xf1\xf3n"` and `"Caf\xe9"` show raw byte escapes because UTF-8 failed to decode Latin-1 bytes; in `good$district`, adding `locale(encoding = "latin1")` decodes them cleanly as `"Cañón"` and `"Café"`.

**How the in-page demo file is staged:**

- `tempfile()` picks a throwaway path on disk.
- `\u00f1`, `\u00f3`, and `\u00e9` are safe code escapes for `ñ`, `ó`, and `é`.
- `iconv(..., toRaw = TRUE)[[1]]` converts the text to Latin-1 raw bytes, and `[[1]]` unwraps the one-element list `iconv()` returns.
- `writeBin()` writes those raw bytes to disk, and `unlink()` deletes the temp file afterward.

=== step === concept
## Confirm Clean Text With validUTF8()

When a big table holds thousands of rows, printing the whole column is not practical. Instead, pass the character column to base R's `validUTF8()`, which checks every value and returns `TRUE` for valid UTF-8 text or `FALSE` for broken bytes.

On a 2-row sample you can read every `TRUE` or `FALSE` directly. On a real file with thousands of rows, summarize the logical result with one of two base R checks:

- `all(validUTF8(col))` returns a single `TRUE` only when every entry is clean.
- `sum(!validUTF8(col))` counts broken entries (`!` flips each `FALSE` to `TRUE`, and `sum()` counts `TRUE` as `1` and `FALSE` as `0`).

The top lines below reuse the same in-page Latin-1 staging helper from the previous slide so this check runs on its own.

```r
# Verify text encoding programmatically with validUTF8()
suppressPackageStartupMessages(library(readr))

tf <- tempfile(fileext = ".csv")
latin_bytes <- iconv(
  "meter_id,district,kwh\nM101,Ca\u00f1\u00f3n,14.2\nM102,Caf\u00e9,19.8\n",
  from = "UTF-8", to = "latin1", toRaw = TRUE
)[[1]]
writeBin(latin_bytes, tf)

bad <- read_csv(tf, show_col_types = FALSE)
good <- read_csv(tf, locale = locale(encoding = "latin1"), show_col_types = FALSE)
print(validUTF8(bad$district))
#> [1] FALSE FALSE
print(validUTF8(good$district))
#> [1] TRUE TRUE
unlink(tf)
```

Here `FALSE FALSE` flags both entries in `bad$district` as invalid UTF-8 bytes, while `TRUE TRUE` confirms both entries in `good$district` decoded cleanly.

=== step === quiz
## Pick the True Statements About read_csv()

You receive a 2 GB meter export from an older billing server and want to check five sample rows, keep only `meter_id` and `kwh`, and fix broken accents in district names. Which statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. n_max caps how many rows are read, and locale(encoding = \"latin1\") decodes legacy Latin-1 text cleanly without touching the original file.", "no":"Look closely at what each argument actually does: col_select chooses columns (it never filters missing rows), and read_csv() is strictly read-only on disk."}
- Passing n_max = 5 stops reading after the first five data rows.
- Passing col_select = c(meter_id, kwh) filters out rows where kwh is missing.
- Passing locale = locale(encoding = "latin1") tells read_csv() how to decode legacy Latin-1 bytes.
- Passing n_max = 5 deletes the remaining rows from the file on disk.
::hint Remember that read_csv() never edits the source file, and column selection only chooses variables.

=== step === tryit
## Try It: Trim a Meter CSV at Read Time

Fill in the two `____` blanks so `preview` reads only `meter_id` and `kwh` and stops after the first `2` data rows.

```r
# Preview just 2 rows and keep only meter_id and kwh
suppressPackageStartupMessages(library(readr))

raw_csv <- "meter_id,district,voltage,kwh
M101,Westside,120,14.2
M102,Westside,119,18.6
M201,Northside,121,22.1
M202,Northside,120,19.4
M301,Eastside,118,16.0"

preview <- read_csv(
  I(raw_csv),
  col_select = ____,
  n_max = ____,
  show_col_types = FALSE
)
preview
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preview[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*preview[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preview[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:readr::)?read_csv\\s*[(]\\s*(?:file\\s*=\\s*)?I\\s*[(]\\s*raw_csv\\s*[)]\\s*,\\s*(?:show_col_types\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*)?(?:col_select\\s*=\\s*c\\s*[(]\\s*(?:(?:meter_id|\"meter_id\"|\\x27meter_id\\x27)\\s*,\\s*(?:kwh|\"kwh\"|\\x27kwh\\x27)|(?:kwh|\"kwh\"|\\x27kwh\\x27)\\s*,\\s*(?:meter_id|\"meter_id\"|\\x27meter_id\\x27))\\s*[)](?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*,\\s*n_max\\s*=\\s*2L?\\b|n_max\\s*=\\s*2L?\\b(?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*,\\s*col_select\\s*=\\s*c\\s*[(]\\s*(?:(?:meter_id|\"meter_id\"|\\x27meter_id\\x27)\\s*,\\s*(?:kwh|\"kwh\"|\\x27kwh\\x27)|(?:kwh|\"kwh\"|\\x27kwh\\x27)\\s*,\\s*(?:meter_id|\"meter_id\"|\\x27meter_id\\x27))\\s*[)])(?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*[)]|I\\s*[(]\\s*raw_csv\\s*[)]\\s*\\|>\\s*(?:readr::)?read_csv\\s*[(]\\s*(?:show_col_types\\s*=\\s*(?:FALSE|F)\\b\\s*,\\s*)?(?:col_select\\s*=\\s*c\\s*[(]\\s*(?:(?:meter_id|\"meter_id\"|\\x27meter_id\\x27)\\s*,\\s*(?:kwh|\"kwh\"|\\x27kwh\\x27)|(?:kwh|\"kwh\"|\\x27kwh\\x27)\\s*,\\s*(?:meter_id|\"meter_id\"|\\x27meter_id\\x27))\\s*[)](?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*,\\s*n_max\\s*=\\s*2L?\\b|n_max\\s*=\\s*2L?\\b(?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*,\\s*col_select\\s*=\\s*c\\s*[(]\\s*(?:(?:meter_id|\"meter_id\"|\\x27meter_id\\x27)\\s*,\\s*(?:kwh|\"kwh\"|\\x27kwh\\x27)|(?:kwh|\"kwh\"|\\x27kwh\\x27)\\s*,\\s*(?:meter_id|\"meter_id\"|\\x27meter_id\\x27))\\s*[)])(?:\\s*,\\s*show_col_types\\s*=\\s*(?:FALSE|F)\\b)?\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job! preview holds just the first 2 rows and the 2 columns you needed.", "no":"Set col_select = c(meter_id, kwh) and n_max = 2 inside read_csv()."}
::hint Combine the two column names with c(meter_id, kwh).
::hint Pass the integer 2 to n_max so read_csv() stops after two data rows.
::solution
```r
# Preview just 2 rows and keep only meter_id and kwh
suppressPackageStartupMessages(library(readr))

raw_csv <- "meter_id,district,voltage,kwh
M101,Westside,120,14.2
M102,Westside,119,18.6
M201,Northside,121,22.1
M202,Northside,120,19.4
M301,Eastside,118,16.0"

preview <- read_csv(
  I(raw_csv),
  col_select = c(meter_id, kwh),
  n_max = 2,
  show_col_types = FALSE
)
preview
#> # A tibble: 2 × 2
#>   meter_id   kwh
#>   <chr>    <dbl>
#> 1 M101      14.2
#> 2 M102      18.6
```

=== step === concept
## Why Columnar Parquet Beats CSV for Big Files

CSV files are great for sharing small tables anyone can read in a text editor, yet they store data **row by row**. Even when you ask `read_csv()` for `col_select = c(hour, kwh)`, R still has to scan past every `meter_id`, `substation`, comma, and quote on every single line.

**Parquet** files solve that bottleneck by storing data **column by column** in a compact binary layout (non-text bytes). Unused columns are skipped completely on disk, repeated values compress tightly, and exact column types are saved alongside the data so R never has to guess them.

<img src="www/lesson-diagrams/Databases-and-Big-Files/row-vs-column-storage.svg" alt="Side-by-side diagram showing CSV scanning across all 4 fields per row while Parquet jumps straight to reading only the hour and kwh column chunks" class="lesson-diagram">

=== step === concept
## Read Parquet Columns With arrow::read_parquet()

Once a dataset is saved as Parquet, pulling only the columns you need looks almost identical to `read_csv()`. On your own machine, read Parquet files with `arrow::read_parquet()`.

This example is read-only because the `arrow` package is not bundled inside interactive R in the browser:

```r-static
# Run locally with the arrow package installed (not available in the browser)
library(arrow)

# Read only two columns directly from disk without scanning unused fields
hourly_kwh <- read_parquet(
  "meters_2026.parquet",
  col_select = c(hour, kwh)
)
```

Because Parquet stores each column separately, only `hour` and `kwh` are read from disk into `hourly_kwh`.

=== step === quiz
## Match Each Storage Format to Its Strength

Match each storage format on the left to what it handles best on the right.

::match {"gate":true, "prompt":"Connect each format to its primary strength:", "pairs":[["SQL database (DuckDB)","Filter rows and columns inside the database before pulling them into R"],["Large CSV file","Plain text anyone can inspect, trimmed with n_max and col_select"],["Parquet file","Binary columnar layout that skips unused columns and keeps types"]], "ok":"All three matched. Knowing where data lives tells you which tool trims it cleanly.", "no":"Think about layout: DuckDB runs SQL queries on disk, CSV is plain row-by-row text, and Parquet stores compressed binary columns with saved types."}
::hint Match the plain-text format to CSV, the query engine to DuckDB, and the columnar binary file to Parquet.

=== step === quiz
## Estimate the Cells You Skip

A year of hourly meter data has 100 million rows and 10 columns (1,000 million cells total). If you select only 2 columns for your analysis, what percent of all cells do you skip?

::slider-guess {"gate":true, "min":0, "max":100, "step":5, "start":50, "answer":80, "tol":5, "label":"Percent of cells skipped when keeping 2 of 10 columns", "unit":"%", "ok":"Right on target! Keeping 2 of 10 columns uses 20% of the table and skips 80% of all cells in a columnar format like Parquet.", "no":"Work out the fraction kept first: 2 out of 10 columns is 20%. Subtract that from 100% to get the skipped share."}
::hint Keeping 2 out of 10 columns leaves 8 out of 10 columns behind.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [DBI: R Database Interface](https://dbi.r-dbi.org/) - official reference for `dbConnect()`, `dbListTables()`, `dbGetQuery()`, `dbIsValid()`, and `dbDisconnect()`.
- [DuckDB R API Documentation](https://duckdb.org/docs/stable/clients/r) - official guide for connecting to file-based and in-memory DuckDB databases with `DBI`.
- [readr: read_delim() and read_csv() Reference](https://readr.tidyverse.org/reference/read_delim.html) - official options for `n_max`, `col_select`, and `locale()`.
- [Apache Arrow for R](https://arrow.apache.org/docs/r/) - documentation for reading columnar Parquet files with `read_parquet()`.

=== step === complete
## You Can Pull Just What You Need

You can now connect to a SQL database with `DBI` and `duckdb`, list its tables, pull filtered rows and columns with `dbGetQuery()`, and close the handle cleanly with `dbDisconnect()`.

When data lives in oversized CSV files instead, you can preview safely with `n_max`, drop unwanted fields during parsing with `col_select`, fix broken accents with `locale(encoding = "latin1")`, and recognize when columnar Parquet files via `arrow::read_parquet()` are the better fit.
