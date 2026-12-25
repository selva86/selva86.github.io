---
title: "R Foundations Lesson 3: The Modern R Toolchain (2026)"
description: "Match workflow bottlenecks to Positron, DuckDB, httr2, and ellmer, and run live DuckDB SQL queries and JSON API parsing in R."
catalog_blurb: "Choose between Positron, DuckDB, httr2, and ellmer for modern workflows"
post_type: "LESSON"
curriculum_id: "1.8.3"
course_id: "nr-workflow"
course_title: "R Foundations: Reproducible Workflow"
course_lesson: "3"
course_total: "4"
course_landing: "R-Foundations-Workflow-Course.html"
course_prev: "Reproducibility-with-renv-and-git.html"
course_next: "Capstone-A-Reproducible-Analysis.html"
lesson_access: "free"
track: "foundations"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## The Modern R Toolchain (2026)

<img src="www/lesson-scenes/The-Modern-R-Toolchain-2026.svg" alt="Four workload bottlenecks (14 GB, JSON, Notes, and .py) jamming one narrow R script funnel above a dashed divider, contrasted with four clean emerald connector lanes feeding a unified Core R Workflow bar" class="lesson-scene-img">

You track reliability for a regional EV charging network with 240 highway stations across North, South, East, and West corridors. Your core R scripts already handle daily summaries, yet four everyday bottlenecks keep stopping you cold.

A teammate sends Python checks to run beside your R code, and a 14 GB archive of charging sessions overflows memory before R finishes reading it. A partner's live station feed arrives over the web as JSON, and hundreds of free-text driver fault notes need fast triage.

Which modern tool clears each bottleneck while keeping your core R workflow intact?

=== step === concept
## Editing R and Python in One Window

Start with the Python checks your teammate sent. Suppose they drop `uptime_check.py` into your shared project folder right next to your daily report script, `daily_summary.R`. Jumping between RStudio and a separate Python editor breaks your focus and duplicates project settings.

**Positron** is Posit's modern polyglot (multi-language) IDE designed to live alongside RStudio. It runs both R and Python consoles inside one window, includes a built-in data explorer for wide tables, and ships with an integrated plots pane. It also opens the exact same `.R` scripts and project folders you already use, leaving any `.Rproj` file untouched for RStudio.

| Workflow need | Stay in RStudio | Reach for Positron |
|---|---|---|
| Pure R scripts and familiar shortcuts | Ideal default | Also supported |
| R and Python in one project folder | Needs extra setup | Built in natively |
| Fast browsing of wide data tables | Standard viewer | Built-in data explorer |

Positron does not replace RStudio or force a rewrite of your R code. You pick the editor that matches the languages in your project folder.

=== step === quiz
## Check: RStudio or Positron?

Your EV network team keeps daily reporting in R and adds a Python script for station alert checks in the same folder. Which statement about Positron is true?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Positron sits alongside RStudio as a polyglot IDE, giving you both R and Python consoles, a plots pane, and a data explorer without rewriting your R scripts.", "no":"Positron is designed alongside RStudio rather than replacing it, runs both R and Python inside one editor, and reads your existing .R files directly."}
- Positron requires converting your existing `.R` scripts into Python before running them.
- Positron runs R and Python together in one editor alongside RStudio, with a built-in data explorer and plots pane.
- Positron removes support for local projects and plots panes to focus solely on notebooks.
::hint Remember that Positron is a polyglot IDE built by Posit to extend your editor choices, not break existing R projects.

=== step === concept
## When a Session Archive Exceeds RAM

With your editor sorted, turn to the memory bottleneck: a 14 GB archive. Start with a small sample of charging sessions from four highway corridors. Each row logs one completed or faulted stop: station ID, corridor, energy delivered (`kwh`), duration (`minutes`), and `status`.

```r
# Build a 12-session EV charging sample and inspect the first 4 rows
sessions <- data.frame(
  station_id = c("N1", "N2", "N3", "S1", "S2", "S3", "E1", "E2", "E3", "W1", "W2", "W3"),
  corridor = c("North", "North", "North", "South", "South", "South", "East", "East", "East", "West", "West", "West"),
  kwh = c(48.2, 52.0, 41.8, 31.5, 44.0, 29.5, 39.8, 26.2, 33.0, 27.6, 18.4, 22.0),
  minutes = c(32, 36, 28, 24, 30, 22, 29, 19, 25, 21, 15, 18),
  status = c("ok", "fault", "ok", "ok", "ok", "ok", "fault", "ok", "ok", "ok", "ok", "ok")
)
print(head(sessions, 4))
#>   station_id corridor  kwh minutes status
#> 1         N1    North 48.2      32     ok
#> 2         N2    North 52.0      36  fault
#> 3         N3    North 41.8      28     ok
#> 4         S1    South 31.5      24     ok
```

Row 2 shows that station `N2` on the `North` corridor delivered `52.0` kWh over `36` minutes and ended in `fault`.

Reading 12 rows is instant because the table takes only a few kilobytes. In real operations, years of logs across 240 stations can reach 14 GB, and `read.csv()` tries to pull every single byte into RAM before you can filter a single corridor.

=== step === concept
## Meet DuckDB: Fast SQL Right Inside R

DuckDB solves that memory bottleneck in three parts:

- **DuckDB** (`duckdb`, paired with `DBI`, R's standard database interface) queries tables with **SQL** (a query language for filtering and summarizing tables).
- **In-process**: it runs right inside your R session with no separate database server.
- **On-disk scanning**: it reads large local files directly from disk, including CSV and **Parquet** (a compact column-based file format built for fast disk scans), returning only the small summary table you ask for.

=== step === quiz
## Check: Why DuckDB Beats read.csv() on 14 GB

Why can DuckDB summarize a 14 GB charging archive on a regular laptop without crashing R?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. DuckDB scans the CSV or Parquet file on disk inside your R session and returns only the small summary table you ask for.", "no":"Think about where DuckDB keeps the 14 GB file: it runs in-process on your machine and scans on disk rather than loading every byte into RAM or uploading it elsewhere."}
- It compresses the entire 14 GB file into a shorter vector in memory
- It scans the file on disk and returns only the small summary table you ask for
- It uploads your local CSV to a cloud server first
::hint Look at the third bullet on the previous slide: DuckDB reads large local files directly from disk instead of pulling every byte into memory.

=== step === concept
## How SQL Summarizes Before Loading

Before running DuckDB in R, watch how a SQL summary shrinks rows. Suppose `sessions` held just these 3 rows from two corridors, collapsing into 2 summary rows:

| station_id | corridor | kwh | minutes |
|---|---|---|---|
| N1 | North | 48.2 | 32 |
| N2 | North | 52.0 | 36 |
| S1 | South | 31.5 | 24 |

After grouping by `corridor` and sorting from highest energy to lowest:

| corridor | n_sessions | total_kwh | avg_min |
|---|---|---|---|
| North | 2 | 100.2 | 34.0 |
| South | 1 | 31.5 | 24.0 |

```sql
SELECT corridor, COUNT(*) AS n_sessions, ROUND(SUM(kwh), 1) AS total_kwh,
       ROUND(AVG(minutes), 1) AS avg_min
FROM sessions GROUP BY corridor ORDER BY total_kwh DESC
```

Each keyword in the query maps straight onto one step of that collapse:

- `SELECT` picks which columns or calculated totals to return.
- `COUNT(*)` counts rows per group, `SUM()` adds a column, `AVG()` averages it, and `ROUND(..., 1)` keeps one decimal place.
- `AS` names each output column (for example, `total_kwh`).
- `FROM` names the table being read (`sessions`).
- `GROUP BY` collapses rows sharing the same `corridor` value.
- `ORDER BY` sorts ascending (smallest to largest, or A to Z for text), while adding `DESC` reverses it to largest to smallest.

=== step === concept
## The Four-Step DBI Lifecycle

To run DuckDB from R, follow a four-step `DBI` round trip:

- `dbConnect(duckdb())` opens a connection object `con`.
- `dbWriteTable()` loads your R data frame `sessions` into a DuckDB table named `"sessions"` (`overwrite = TRUE` replaces any prior table of that name).
- `dbGetQuery()` runs SQL and returns the result.
- `dbDisconnect(con, shutdown = TRUE)` closes cleanly and releases DuckDB's engine and memory buffers right away.

Here, `dbWriteTable()` loads a small 12-row stand-in so the code runs live inside this page. On a real 14 GB file, skip `dbWriteTable()` and point SQL directly at the CSV or Parquet file path on disk (for example, `FROM 'sessions.parquet'`).

=== step === concept
## Querying Sessions with DuckDB

Run all four `DBI` steps together on the 12-row `sessions` sample and inspect the corridor summary DuckDB returns:

```r
# Aggregate EV charging energy and duration per corridor inside DuckDB
library(DBI)
library(duckdb)

sessions <- data.frame(
  station_id = c("N1", "N2", "N3", "S1", "S2", "S3", "E1", "E2", "E3", "W1", "W2", "W3"),
  corridor   = c("North", "North", "North", "South", "South", "South", "East", "East", "East", "West", "West", "West"),
  kwh        = c(48.2, 52.0, 41.8, 31.5, 44.0, 29.5, 39.8, 26.2, 33.0, 27.6, 18.4, 22.0),
  minutes    = c(32, 36, 28, 24, 30, 22, 29, 19, 25, 21, 15, 18),
  status     = c("ok", "fault", "ok", "ok", "ok", "ok", "fault", "ok", "ok", "ok", "ok", "ok")
)

con <- dbConnect(duckdb())
dbWriteTable(con, "sessions", sessions, overwrite = TRUE)

corridor_totals <- dbGetQuery(con,
  "SELECT corridor, COUNT(*) AS n_sessions, ROUND(SUM(kwh), 1) AS total_kwh,
          ROUND(AVG(minutes), 1) AS avg_min
   FROM sessions GROUP BY corridor ORDER BY total_kwh DESC")
print(corridor_totals)
dbDisconnect(con, shutdown = TRUE)
#>   corridor n_sessions total_kwh avg_min
#> 1    North          3       142    32.0
#> 2    South          3       105    25.3
#> 3     East          3        99    24.3
#> 4     West          3        68    18.0
```

North delivered 142 kWh across 3 sessions averaging 32.0 minutes, while West delivered less than half that energy at 68 kWh.

Notice that `status` stays harmlessly in `sessions` because `GROUP BY corridor` ignores extra columns and `SELECT` returns only the 4 summary columns.

=== step === quiz
## Predict the DuckDB Result Size

Suppose `sessions` holds 12 rows across 4 corridors (`North`, `South`, `East`, and `West`), with corridor energy totals of `142`, `105`, `99`, and `68` kWh. In SQL, `HAVING` filters grouped totals after `GROUP BY` runs. How many rows does this query return to R?

::predict {"correct":2, "gate":true, "code":"dbGetQuery(con, \"SELECT corridor, SUM(kwh) AS total_kwh FROM sessions GROUP BY corridor HAVING SUM(kwh) >= 100\")", "ok":"Spot on. GROUP BY creates 4 corridor rows (142, 105, 99, 68), and HAVING keeps only the 2 corridors with at least 100 kWh: North and South.", "no":"First group the 12 rows into 4 corridors (142, 105, 99, and 68 kWh), then keep only the corridors whose sum is at least 100."}
- 4 rows (one per corridor)
- 2 rows (North and South only)
- 12 rows (every original session)
::hint Count how many of the four corridor sums (142, 105, 99, 68) are at least 100.

=== step === widget
## Compare Corridor Energy Totals

Back to the full 4-row summary from DuckDB: because it returned a tiny table, plotting it in R takes milliseconds even when the raw archive holds millions of sessions. The preview code shown with the chart uses ggplot2 (covered in a later course) just to draw the bars or points; you do not need ggplot2 for this lesson.

Press **Run** to render the bar chart from R, then toggle to **point** to compare how clearly the gap between North (142 kWh) and West (68 kWh) reads across both views. In the preview code, `factor(corridor, levels = corridor)` keeps the four corridors ordered North to West instead of alphabetically.

::widget chart-plotter {"data":[{"x":"North","y":142},{"x":"South","y":105},{"x":"East","y":99},{"x":"West","y":68}], "geoms":["bar","point"], "x":"corridor", "y":"total_kwh", "code":{"bar":"ggplot(df, aes(factor(corridor, levels = corridor), total_kwh)) +\n  geom_col() +\n  labs(x = \"corridor\")", "point":"ggplot(df, aes(factor(corridor, levels = corridor), total_kwh)) +\n  geom_point() +\n  labs(x = \"corridor\")"}}

Notice that whether you view bars or points, the input frame has only the four aggregated numbers DuckDB computed for you.

=== step === tryit
## Practice: Count Session Statuses in DuckDB

Complete the two blanks below so R runs a SQL `GROUP BY status` query against the `con` DuckDB connection, stores the result in `status_counts`, and shuts down the connection cleanly.

```r
# Count charging sessions by status in DuckDB and close cleanly
library(DBI)
library(duckdb)

sessions <- data.frame(
  station_id = c("N1", "N2", "S1", "S2", "E1", "W1"),
  corridor   = c("North", "North", "South", "South", "East", "West"),
  kwh        = c(48.2, 52.0, 31.5, 44.0, 39.8, 27.6),
  status     = c("ok", "fault", "ok", "ok", "fault", "ok")
)

con <- dbConnect(duckdb())
dbWriteTable(con, "sessions", sessions, overwrite = TRUE)

status_counts <- ____(
  con,
  "SELECT status, COUNT(*) AS n FROM sessions GROUP BY status ORDER BY status"
)
print(status_counts)
dbDisconnect(con, shutdown = ____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*status_counts[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*status_counts[ \\t]*(?:<-|=)(?![=]))(?=(?:(?:[ \\t]*#[^\\n]*|(?:(?!(?:DBI::)?dbDisconnect[ \\t]*[(])[^#\\n])+(?:#[^\\n]*)?|[ \\t]*)\\n)*(?:(?!(?:DBI::)?dbDisconnect[ \\t]*[(])[^#\\n;]*;)*[ \\t]*status_counts[ \\t]*(?:<-|=)[ \\t]*(?:DBI::)?dbGetQuery[ \\t]*[(])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*status_counts[ \\t]*(?:<-|=)[ \\t]*(?:DBI::)?dbGetQuery[ \\t]*[(]\\s*con\\s*,\\s*(?:\"[^\"]*[Gg][Rr][Oo][Uu][Pp][ \\t]+[Bb][Yy][ \\t]+status\\b[^\"]*\"|\\x27[^\\x27]*[Gg][Rr][Oo][Uu][Pp][ \\t]+[Bb][Yy][ \\t]+status\\b[^\\x27]*\\x27)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:DBI::)?dbDisconnect[ \\t]*[(][ \\t]*con[ \\t]*,[ \\t]*shutdown[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean DuckDB round trip! dbGetQuery() returned 2 rows (fault: 2, ok: 4), and shutdown = TRUE released the database handle.", "no":"Use dbGetQuery (or DBI::dbGetQuery) before dbDisconnect(), and pass shutdown = TRUE (or T) to close cleanly."}
::hint The DBI function that sends a SQL SELECT statement and returns a data frame is dbGetQuery().
::hint To release DuckDB memory and file locks immediately on close, pass shutdown = TRUE.
::solution
```r
# Count charging sessions by status in DuckDB and close cleanly
library(DBI)
library(duckdb)

sessions <- data.frame(
  station_id = c("N1", "N2", "S1", "S2", "E1", "W1"),
  corridor   = c("North", "North", "South", "South", "East", "West"),
  kwh        = c(48.2, 52.0, 31.5, 44.0, 39.8, 27.6),
  status     = c("ok", "fault", "ok", "ok", "fault", "ok")
)

con <- dbConnect(duckdb())
dbWriteTable(con, "sessions", sessions, overwrite = TRUE)

status_counts <- dbGetQuery(
  con,
  "SELECT status, COUNT(*) AS n FROM sessions GROUP BY status ORDER BY status"
)
print(status_counts)
dbDisconnect(con, shutdown = TRUE)
```

=== step === concept
## Pulling Live Web APIs with httr2

Next, your charging network partner **VoltGrid** shares live charger availability through a **web API** (a web address that sends structured data instead of a web page). Your code talks to it by sending an **HTTP request** (the message sent to an **endpoint URL**, the specific web address for one dataset).

Gluing filters and secrets onto a URL string by hand breaks quickly:

```text
https://api.voltgrid.example/v1/chargers?corridor=North Bay&key=abc123
```

That string puts a raw space inside `North Bay`, which web addresses cannot contain without encoding it (such as `%20`). It also exposes your access key right inside the URL, where logs and Git history can capture it.

**httr2** fixes this with a four-stage pipeline connected by R's native pipe `|>`: build with `request()`, configure filters, headers (extra metadata sent alongside the request), and retries, send with `req_perform()`, and parse with `resp_body_json()`.

<img src="www/lesson-diagrams/The-Modern-R-Toolchain-2026/httr2-json-pipe.svg" alt="Four-stage httr2 pipeline: Build with request(url), Configure with req_url_query() and req_headers(), Send with req_perform(), and Parse with resp_body_json() into an R list or data frame, with an offline note linking to jsonlite::fromJSON()" class="lesson-diagram">

=== step === concept
## Walking Through an httr2 Pipeline

The snippet below is **reference code only** rather than run live inside this page, because it calls a live VoltGrid address and needs a partner key stored outside your script:

```r-static
# Reference only: requires live network access and a VoltGrid API key
library(httr2)

resp <- request("https://api.voltgrid.example/v1/chargers") |>
  req_url_query(corridor = "North Bay", status = "all") |>
  req_headers(Authorization = paste("Bearer", Sys.getenv("VOLTGRID_KEY"))) |>
  req_retry(max_tries = 3) |>
  req_perform()

payload <- resp_body_json(resp, simplifyVector = TRUE)
```

- `req_url_query()` attaches URL filters cleanly and encodes spaces for you.
- `req_headers(Authorization = paste("Bearer", Sys.getenv("VOLTGRID_KEY")))` places your access token in an **HTTP header** (metadata sent alongside the request rather than inside the visible URL), using `"Bearer"` (the standard HTTP prefix meaning "grant access to whoever presents this token").
- `Sys.getenv("VOLTGRID_KEY")` reads that token from an **environment variable** (a secret setting stored in your operating system outside your script so keys never enter Git).
- `req_retry(max_tries = 3)` automatically retries brief server hiccups politely (waiting between attempts) instead of failing on the first blip.
- `req_perform()` sends the finished request over the network and returns the HTTP response.
- `resp_body_json(resp, simplifyVector = TRUE)` parses the JSON body; `simplifyVector = TRUE` turns an array of uniform JSON objects (a JSON list where every item shares the same fields) into a regular R data frame, and arrays of single values into atomic vectors.

=== step === quiz
## Order the httr2 Request Pipeline

Arrange these four `httr2` steps in the order data flows from endpoint URL to R data frame.

::reorder {"gate":true, "prompt":"Drag the four stages into execution order, top to bottom.", "ok":"Right! You always build and configure the request object first, perform the HTTP call once, and parse the returned response body last.", "no":"Think about the order of objects: create the request, add filters and headers, send it over the network, then parse the response."}
- Create the request object for the endpoint URL with request()
- Attach query filters, headers, and retry rules with req_url_query() and req_retry()
- Send the HTTP request over the network with req_perform()
- Parse the JSON response body into R data with resp_body_json()
::hint You cannot parse a response before sending the request, and you cannot send a request before building and configuring it.

=== step === concept
## Parsing Returned API JSON Live in R

Once `req_perform()` brings back JSON text, R parses that **payload** (returned JSON data) into familiar objects. Top-level API responses usually wrap **metadata** (context fields like network name and timestamp) around a `data` array of station records.

In a live API call, `resp_body_json(resp, simplifyVector = TRUE)` parses the HTTP response; offline or in this page, `jsonlite::fromJSON()` (where `simplifyVector = TRUE` is already the default) parses raw JSON text into the exact same R list and data-frame shape. Here is a sample response from the same VoltGrid API parsed live with `jsonlite::fromJSON()`:

```r
# Parse a sample charger-status JSON response into metadata and a data frame
library(jsonlite)
api_json <- '{
  "network": "VoltGrid",
  "updated_at": "2026-04-12T08:00Z",
  "data": [
    {"station_id": "N1", "corridor": "North", "open_bays": 3, "total_bays": 4},
    {"station_id": "N2", "corridor": "North", "open_bays": 0, "total_bays": 4},
    {"station_id": "S1", "corridor": "South", "open_bays": 2, "total_bays": 2},
    {"station_id": "W1", "corridor": "West",  "open_bays": 4, "total_bays": 6}
  ]
}'
payload <- fromJSON(api_json)
cat("Network:", payload$network, "| Updated:", payload$updated_at, "\n")
print(payload$data)
#> Network: VoltGrid | Updated: 2026-04-12T08:00Z 
#>   station_id corridor open_bays total_bays
#> 1         N1    North         3          4
#> 2         N2    North         0          4
#> 3         S1    South         2          2
#> 4         W1     West         4          6
```

`payload$network` and `payload$updated_at` hold single values, while `payload$data` is a standard 4-row data frame showing `N2` has zero open bays out of 4. Every downstream R step works on `payload$data` exactly as if you had read a table.

=== step === tryit
## Practice: Extract Station Data from JSON

Fill in the two blanks so `fromJSON()` parses `status_json` into `parsed`, and `east_stations` extracts the `stations` data frame from `parsed`.

```r
# Parse an API JSON payload and extract the stations data frame
library(jsonlite)

status_json <- '{
  "region": "East",
  "stations": [
    {"station_id": "E1", "open_bays": 4, "online": true},
    {"station_id": "E2", "open_bays": 0, "online": false},
    {"station_id": "E3", "open_bays": 2, "online": true}
  ]
}'

parsed <- ____(status_json)
east_stations <- parsed$____
print(east_stations)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*parsed[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*parsed[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*east_stations[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*east_stations[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*east_stations[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bparsed\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*parsed[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*parsed[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:txt[ \\t]*=[ \\t]*)?status_json(?:[ \\t]*,[ \\t]*(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T)){0,2}[ \\t]*[)]|status_json[ \\t]*\\|>[ \\t]*(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T)(?:[ \\t]*,[ \\t]*(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*)?[)])|[(][ \\t]*(?:(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:txt[ \\t]*=[ \\t]*)?status_json(?:[ \\t]*,[ \\t]*(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T)){0,2}[ \\t]*[)]|status_json[ \\t]*\\|>[ \\t]*(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T)(?:[ \\t]*,[ \\t]*(?:simplifyVector|simplifyDataFrame)[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*)?[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*east_stations[ \\t]*(?:<-|=)[ \\t]*(?:parsed(?:\\$(?:stations|`stations`)|\\x5B[ \\t]*\\x5B[ \\t]*(?:\"stations\"|\\x27stations\\x27)[ \\t]*\\x5D[ \\t]*\\x5D)|[(][ \\t]*(?:parsed(?:\\$(?:stations|`stations`)|\\x5B[ \\t]*\\x5B[ \\t]*(?:\"stations\"|\\x27stations\\x27)[ \\t]*\\x5D[ \\t]*\\x5D))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! parsed holds the full API response list, and parsed$stations gives you the 3-row East corridor data frame with E2 offline.", "no":"Use fromJSON (or jsonlite::fromJSON) to parse status_json, then extract the stations element from parsed."}
::hint jsonlite provides fromJSON() to convert raw JSON text into R lists and data frames.
::hint Look at the key name in status_json that holds the array of station objects: "stations".
::solution
```r
# Parse an API JSON payload and extract the stations data frame
library(jsonlite)

status_json <- '{
  "region": "East",
  "stations": [
    {"station_id": "E1", "open_bays": 4, "online": true},
    {"station_id": "E2", "open_bays": 0, "online": false},
    {"station_id": "E3", "open_bays": 2, "online": true}
  ]
}'

parsed <- fromJSON(status_json)
east_stations <- parsed$stations
print(east_stations)
```

=== step === concept
## Triage Free-Text Tickets with ellmer

Your fourth bottleneck is messy driver notes like `"Screen froze at bay 2 after card tap"` or `"Cable latch stuck, could not unplug at bay 4"`. Simple keyword counts miss everyday paraphrases like `"won't release"` versus `"stuck latch"`.

**ellmer** gives R a single chat interface for calling **large language models (LLMs)** across major providers:

| Provider | Function |
|---|---|
| OpenAI | `chat_openai()` |
| Anthropic | `chat_anthropic()` |
| Google Gemini | `chat_google_gemini()` |

Unlike `payload$data` (which extracts a column or list element), the `chat` object those functions return carries built-in actions (**methods**) that you call with `$` and parentheses, such as `chat$chat("...")` for a plain-text reply or `chat$chat_structured(...)` for typed R fields.

=== step === concept
## Request Typed R Fields With a Schema

Plain-text replies are easy to read one by one, but hard to count or filter across 300 fault notes, so a schema requests typed fields instead. The snippet below is **reference code only** because calling an external model requires live network access and a provider API key:

```r-static
# Illustrative only: requires live network access and a provider API key
library(ellmer)

chat <- chat_anthropic()
ticket_schema <- type_object(
  category = type_string("One of: hardware, software, payment"),
  bay      = type_integer("Bay number mentioned in the ticket"),
  urgent   = type_boolean("True if a driver cannot charge or unplug")
)

chat$chat("Why might a charger screen freeze right after a card tap?")
ticket <- chat$chat_structured("Screen froze at bay 2 after card tap", type = ticket_schema)
```

- `ticket_schema` is a **schema** (a blueprint declaring the exact fields and types you require), and `type_boolean()` specifies R's `TRUE`/`FALSE` logical type.
- For `"Screen froze at bay 2 after card tap"`, `ticket` comes back as a named list: `list(category = "software", bay = 2L, urgent = TRUE)`.
- `chat_anthropic()` reads `ANTHROPIC_API_KEY` automatically from an environment variable, so no secret ever sits in your script.

=== step === concept
## Validating Structured AI Outputs Safely

A schema like `type_object()` enforces field **shape**, not business **truth**. An external model can still return a valid string that falls outside your allowed categories, such as `"billing"` instead of `"payment"`.

Suppose you saved three structured `ellmer` ticket results (plus a `ticket_id`) as a JSON array to audit them offline. Run this live check to see how plain R validation flags an unexpected label immediately:

```r
# Parse structured extraction JSON and flag categories outside the allowed list
library(jsonlite)
extracted_json <- '[
  {"ticket_id": "T101", "category": "software", "bay": 2, "urgent": true},
  {"ticket_id": "T102", "category": "hardware", "bay": 4, "urgent": true},
  {"ticket_id": "T103", "category": "billing",  "bay": 1, "urgent": false}
]'
ticket_df <- fromJSON(extracted_json)
allowed <- c("hardware", "software", "payment")
ticket_df$valid_cat <- ticket_df$category %in% allowed
print(ticket_df)
#>   ticket_id category bay urgent valid_cat
#> 1      T101 software   2   TRUE      TRUE
#> 2      T102 hardware   4   TRUE      TRUE
#> 3      T103  billing   1  FALSE     FALSE
```

Row `T103` came back with `"billing"`, so `valid_cat` turned `FALSE` right away. In real workflows, pair that validation with two habits:

- **Never leak secrets or personal data (personally identifiable information, or PII):** keep API keys in environment variables, and strip driver names, emails, plate numbers, and payment details before sending text to a model.
- **Always verify outputs:** spot-check extracted fields against the original note before dispatching a technician.

=== step === quiz
## Check: Safe ellmer Workflow

You plan to classify 300 driver fault notes with `ellmer`. Which two practices keep that workflow safe and reliable?

::multi-select {"correct":[2,4], "gate":true, "ok":"Correct! Strip personal details before calling an external model, and verify extracted labels against allowed values and original ticket text.", "no":"Select both practices that protect secrets or personal data and verify model outputs rather than trusting them blindly."}
- Paste your provider API key right inside the script so teammates can run it immediately.
- Strip driver names, emails, and license plates before sending notes to the external model.
- Skip checking model labels because `type_object()` guarantees every label is factually right.
- Validate returned categories against an allowed list in R and spot-check edge cases against the raw notes.
::hint Ask which choices protect sensitive data and remember that schemas check data shape, not factual accuracy.

=== step === concept
## Seeing All Four Tools Together

Now that each tool is concrete, notice what they share: none of them replaces your core R workflow. Each one handles one modern bottleneck and hands back ordinary R files, lists, or data frames.

<img src="www/lesson-diagrams/The-Modern-R-Toolchain-2026/toolchain-map.svg" alt="Four-row decision map linking R and Python editing to Positron, tables too large for RAM to DBI plus duckdb, live web APIs to httr2, and free-text notes to ellmer, with each row showing its core R handoff and when to skip it" class="lesson-diagram">

Reach for the smallest tool that clears the bottleneck in front of you. If your table already fits in memory, plain R stays simpler; if a partner already exports a static CSV, skip `httr2`; if your text rule is exact, base string matching beats an LLM call; and if you only write R, RStudio still works great.

=== step === quiz
## Match Each Bottleneck to Its Tool

Match each EV charging operations bottleneck to the modern R tool built to clear it.

::match {"gate":true, "prompt":"Pair each bottleneck on the left with the best tool on the right.", "pairs":[["A 14 GB session archive overflows laptop RAM","DuckDB (DBI + duckdb)"],["Live charger status arrives from a web API with retries","httr2"],["Free-text fault notes need category and urgency tags","ellmer"],["R scripts and Python checks share one project folder","Positron"]], "ok":"All four matched cleanly! Each tool solves one bottleneck while handing ordinary scripts, lists, or data frames back to R.", "no":"Check which bottleneck involves large SQL tables, web HTTP requests, unstructured text, or mixed-language editing."}
::hint Match big tables to the embedded SQL database, web feeds to the HTTP client, messy notes to the LLM package, and mixed editors to the IDE.

=== step === quiz
## Fill in the Toolchain Decision

Complete the summary sentence with the two matching tool names from the bank.

::fill-blank {"gate":true, "prompt":"Use ___ for bigger-than-RAM SQL aggregations inside R, and ___ for pipe-friendly web API requests with retries.", "blanks":["DuckDB","httr2"], "bank":["DuckDB","httr2","ellmer","Positron"], "ok":"Right! DuckDB runs fast in-process SQL on large tables, and httr2 builds safe, pipe-friendly HTTP API requests.", "no":"The first slot handles oversized tables with SQL; the second handles live web API calls with retries."}
::hint One tool talks SQL to oversized files; the other builds HTTP requests with native R pipes.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Positron Documentation](https://positron.posit.co/) - Posit's official guide to the polyglot R and Python IDE.
- [DuckDB R Client Documentation](https://r.duckdb.org/) - Official `DBI` and `duckdb` reference for in-process analytical SQL in R.
- [httr2 Documentation](https://httr2.r-lib.org/) - Pipe-friendly HTTP requests, retries, headers, and JSON response parsing.
- [ellmer Documentation](https://ellmer.tidyverse.org/) - Calling language models and extracting structured typed data in R.

=== step === complete
## Done: Your Modern R Toolchain

You can now match everyday analytics bottlenecks to Positron, DuckDB, `httr2`, and `ellmer` without abandoning core R. You also ran a live in-process DuckDB SQL aggregation and parsed structured API and extraction JSON payloads directly in R, including checking extracted labels against an allowed list.
