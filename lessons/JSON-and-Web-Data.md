---
title: "Importing Data Lesson 3: JSON and Web Data"
description: "Parse nested JSON API payloads with jsonlite and extract clean text and tables from HTML pages with rvest using the fetch-versus-parse workflow."
keywords: "r jsonlite fromJSON flatten rvest read_html html_elements html_text2 html_table web data scraping"
post_type: "LESSON"
curriculum_id: "1.4.3"
webr: true
mathjax: false
lesson_access: "free"
track: "foundations"
course_id: "nr-import"
course_title: "Importing Data into R"
course_lesson: "3"
course_total: "5"
course_landing: "R-Foundations-Import-Course.html"
course_prev: "Reading-Excel-and-Other-Formats.html"
course_next: "Databases-and-Big-Files.html"
catalog_blurb: "Parse nested JSON feeds and extract clean tables from HTML pages."
target_minutes: "12"
---

=== step === cover

## JSON and Web Data

<img src="www/lesson-scenes/JSON-and-Web-Data.webp" alt="A rigid flat 3x3 kraft-tan grid tray in angled three-quarter view with a nested trio of emerald, amber, and tan square boxes rising out of one cell" class="lesson-scene-img">

You are tracking evening delays at Pine Street Station on the Harborline Transit line. Live arrivals come from a JSON feed with nested braces and a `vehicle` record tucked inside each arrival, while weekend detours sit on an HTML web page.

Opening either one in a spreadsheet or passing it to `read_csv()` scatters braces, quotes, and angle brackets across junk columns, hiding the route names and delay numbers you need.

How do you separate grabbing raw web text from parsing it so both nested JSON and HTML pages turn into clean R tables?

=== step === concept

## Three Stages: Fetch, Parse, Extract

<img src="www/lesson-diagrams/JSON-and-Web-Data/fetch-vs-parse.svg" alt="Three-stage pipeline separating fetching raw text from parsing JSON or HTML into R structures and extracting a tidy data frame" class="lesson-diagram">

Turning web data into an R table works best when you split the job into three clean stages. **Fetching** grabs the raw text from a web address in local R (or reads a saved string when you are offline or debugging).

**Parsing** converts that raw text into a structured R object, such as a list for JSON or a searchable nested tag structure for HTML. **Extracting** then pulls the exact fields or table you need into a tidy data frame.

Keeping fetching separate from parsing lets you download a response once and debug your R parser safely without repeatedly requesting the same page. Because interactive R in this page runs offline, every live block below passes raw inline text directly into the parser.

=== step === quiz

## Put the Import Pipeline in Order

Drag these three stages into the order that separates grabbing raw web text from shaping it into a table.

::reorder {"gate":true, "prompt":"Order the workflow from raw web source to tidy R data frame.", "ok":"Right! Fetch the raw text once, parse it into an R object, and only then extract the fields or table you need.", "no":"Start with getting the raw text, then turn that text into an R structure, and finish by pulling out the tidy table."}
- Fetch the raw JSON or HTML text (or load a saved string)
- Parse the raw text into an R list or HTML document tree
- Extract the exact fields or rows into a clean data frame
::hint Fetching happens before parsing so you can test your parser on saved text without hitting the server again.

=== step === concept

## Reading a Tiny JSON Object

Start with the first format: JSON. Web APIs (web addresses that return raw data for programs) rarely return flat CSV rows because a single response often mixes labels, timestamps, and short lists. Run `jsonlite::fromJSON()` on this tiny Pine Street Station header first to see what R builds, using `suppressPackageStartupMessages()` to keep package startup notes out of the output.

```r
# Parse a tiny JSON station record into a named R list
suppressPackageStartupMessages(library(jsonlite))

tiny_json <- '{
  "station": "Pine Street",
  "updated": "18:05",
  "lines": ["R12", "R19", "R24"]
}'

info <- fromJSON(tiny_json)
str(info)
#> List of 3
#>  $ station: chr "Pine Street"
#>  $ updated: chr "18:05"
#>  $ lines  : chr [1:3] "R12" "R19" "R24"
```

That text format is **JSON** (JavaScript Object Notation): curly braces `{}` hold named `"key": value` pairs, and square brackets `[]` hold ordered lists called arrays.

With `fromJSON()`, a `{}` object becomes a named R `list` (`"station"` and `"updated"` become single character values), and a simple `[]` array like `"lines"` turns straight into a length-3 character vector you can access with `info$lines`.

=== step === concept

## When JSON Has Nested Objects

Real transit feeds go one level deeper. Below, `arrivals` holds four arrival records, and each record tucks `route`, `dest`, and `delay_min` inside a nested `vehicle` object.

Run `fromJSON()` with default settings and inspect what lands inside `parsed$arrivals`.

```r
# Default parse: nested vehicle stays a data-frame column
suppressPackageStartupMessages(library(jsonlite))

arrivals_json <- '{
  "station": "Pine Street",
  "updated": "18:05",
  "arrivals": [
    {"platform": "A", "eta_min": 4,  "vehicle": {"route": "R12", "dest": "Harbor Pier", "delay_min": 2}},
    {"platform": "B", "eta_min": 7,  "vehicle": {"route": "R19", "dest": "North Gate",  "delay_min": 9}},
    {"platform": "A", "eta_min": 11, "vehicle": {"route": "R24", "dest": "Civic Hall",  "delay_min": 0}},
    {"platform": "C", "eta_min": 15, "vehicle": {"route": "R40", "dest": "West End",    "delay_min": 13}}
  ]
}'

parsed <- fromJSON(arrivals_json)
names(parsed)
ncol(parsed$arrivals)
str(parsed$arrivals)
#> [1] "station"  "updated"  "arrivals"
#> [1] 3
#> 'data.frame':	4 obs. of  3 variables:
#>  $ platform: chr  "A" "B" "A" "C"
#>  $ eta_min : int  4 7 11 15
#>  $ vehicle :'data.frame':	4 obs. of  3 variables:
#>   ..$ route    : chr  "R12" "R19" "R24" "R40"
#>   ..$ dest     : chr  "Harbor Pier" "North Gate" "Civic Hall" "West End"
#>   ..$ delay_min: int  2 9 0 13
```

Because `arrivals` is an array (`[]`) of `{}` objects that all share the same keys, `fromJSON()` stacks them into a data frame (one row per arrival) instead of a simple vector. Look closely at that third column: `vehicle` is a **nested data frame column** sitting inside `parsed$arrivals`, which is why `ncol(parsed$arrivals)` reports `3` instead of `5`.

=== step === quiz

## Predict What fromJSON() Returns

By default (before unpacking nested objects), how many top-level columns does `x$stops` have when a nested `info` object sits inside each stop?

::predict {"correct":2, "gate":true, "code":"x <- fromJSON('{\"line\":\"Blue\",\"stops\":[{\"id\":1,\"info\":{\"name\":\"Dock\"}}]}')\nncol(x$stops)", "ok":"Exact match! By default, fromJSON() keeps id as one column and packs the nested info object into a second data-frame column.", "no":"Remember what happened to vehicle inside arrivals: top-level keys stay outside x$stops, and each nested object occupies one data-frame column."}
- 1
- 2
- 3
::hint Count only the direct keys inside each stops record: id and info. The line key stays at the top level of x.

=== step === concept

## Flattening Nested JSON Into a Clean Table

Passing `flatten = TRUE` to `fromJSON()` unpacks nested objects inside a data frame into ordinary columns joined by a dot. That turns `vehicle` into `vehicle.route`, `vehicle.dest`, and `vehicle.delay_min`, so plotting and summaries work like any normal data frame.

<img src="www/lesson-diagrams/JSON-and-Web-Data/json-flatten-tree.svg" alt="Pine Street Station nested JSON list on the left compared with the flat 4-row R data frame created by flatten = TRUE on the right" class="lesson-diagram">

Run the same Pine Street Station feed with `flatten = TRUE` and average the delays.

```r
# Flatten nested vehicle fields into ordinary data frame columns
suppressPackageStartupMessages(library(jsonlite))

arrivals_json <- '{
  "station": "Pine Street",
  "updated": "18:05",
  "arrivals": [
    {"platform": "A", "eta_min": 4,  "vehicle": {"route": "R12", "dest": "Harbor Pier", "delay_min": 2}},
    {"platform": "B", "eta_min": 7,  "vehicle": {"route": "R19", "dest": "North Gate",  "delay_min": 9}},
    {"platform": "A", "eta_min": 11, "vehicle": {"route": "R24", "dest": "Civic Hall",  "delay_min": 0}},
    {"platform": "C", "eta_min": 15, "vehicle": {"route": "R40", "dest": "West End",    "delay_min": 13}}
  ]
}'

parsed <- fromJSON(arrivals_json, flatten = TRUE)
arrivals <- parsed$arrivals
arrivals
mean(arrivals$vehicle.delay_min)
#>   platform eta_min vehicle.route vehicle.dest vehicle.delay_min
#> 1        A       4           R12  Harbor Pier                 2
#> 2        B       7           R19   North Gate                 9
#> 3        A      11           R24   Civic Hall                 0
#> 4        C      15           R40     West End                13
#> [1] 6
```

Now `arrivals` has 5 ordinary dot-joined columns (`platform`, `eta_min`, `vehicle.route`, `vehicle.dest`, and `vehicle.delay_min`), with no nested data frame left inside it. The `6` printed at the bottom is Pine Street Station's 6-minute average delay across those four arrivals.

=== step === concept

## Fetching a Live JSON Feed in Local R

In this page, `arrivals_json` was an inline string because interactive R runs offline. On your own machine with internet access, `fromJSON()` can fetch a live JSON address directly instead.

```r-static
# Local R only: fetch and parse a live JSON feed in one call
parsed <- jsonlite::fromJSON("https://example.org/pine-street-arrivals.json", flatten = TRUE)
arrivals <- parsed$arrivals
```

For a quick read, `fromJSON()` combines fetching and parsing into one call: assign the result once so you do not re-fetch while inspecting or extracting, or save the raw text to disk first whenever you are debugging a tricky parser.

=== step === tryit

## Try It: Parse and Average the Delays

A second stop, Oak Plaza, sends three bus arrivals in `bus_json` with the same nested `vehicle` shape. Replace the three `____` blanks so `parsed` flattens the JSON, `bus_df` pulls out `parsed$arrivals`, and `avg_delay` computes the mean of `vehicle.delay_min`.

```r
# Flatten the Oak Plaza JSON feed and average the bus delays
suppressPackageStartupMessages(library(jsonlite))

bus_json <- '{
  "station": "Oak Plaza",
  "arrivals": [
    {"platform": "1", "eta_min": 3,  "vehicle": {"route": "B10", "delay_min": 2}},
    {"platform": "2", "eta_min": 8,  "vehicle": {"route": "B14", "delay_min": 6}},
    {"platform": "1", "eta_min": 14, "vehicle": {"route": "B21", "delay_min": 10}}
  ]
}'

parsed <- ____
bus_df <- ____
avg_delay <- ____
avg_delay
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*parsed[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*parsed[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bus_df[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bus_df[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_delay[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*avg_delay[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bus_df[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bparsed\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*parsed[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_delay[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bbus_df\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*bus_df[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*parsed[ \\t]*(?:<-|=)[ \\t]*(?:(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*(?:(?:txt[ \\t]*=[ \\t]*)?bus_json[ \\t]*,[ \\t]*flatten[ \\t]*=[ \\t]*(?:TRUE|T)|flatten[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:txt[ \\t]*=[ \\t]*)?bus_json)[ \\t]*[)]|bus_json[ \\t]*(?:\\|>|%>%)[ \\t]*(?:jsonlite::)?fromJSON[ \\t]*[(][ \\t]*flatten[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bus_df[ \\t]*(?:<-|=)[ \\t]*(?:(?:parsed\\$arrivals|parsed\\x5B\\x5B[ \\t]*[\"']arrivals[\"'][ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*avg_delay[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:bus_df\\$vehicle\\.delay_min|bus_df\\x5B\\x5B[ \\t]*[\"']vehicle\\.delay_min[\"'][ \\t]*\\x5D\\x5D|bus_df\\x5B[ \\t]*,[ \\t]*[\"']vehicle\\.delay_min[\"'][ \\t]*\\x5D)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:bus_df\\$vehicle\\.delay_min|bus_df\\x5B\\x5B[ \\t]*[\"']vehicle\\.delay_min[\"'][ \\t]*\\x5D\\x5D|bus_df\\x5B[ \\t]*,[ \\t]*[\"']vehicle\\.delay_min[\"'][ \\t]*\\x5D)[ \\t]*(?:\\|>|%>%)[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F)[ \\t]*)?[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Cleanly parsed! Flattening turns vehicle.delay_min into a flat numeric vector whose average at Oak Plaza is 6 minutes.", "no":"Check all three assignments: pass flatten = TRUE to fromJSON(bus_json, ...), extract parsed$arrivals into bus_df, and take mean(bus_df$vehicle.delay_min)."}
::hint Use fromJSON(bus_json, flatten = TRUE) for parsed, then pull out parsed$arrivals.
::hint Once flattened, the delay column is named vehicle.delay_min inside bus_df.
::solution
```r
# Flatten the Oak Plaza JSON feed and average the bus delays
suppressPackageStartupMessages(library(jsonlite))

bus_json <- '{
  "station": "Oak Plaza",
  "arrivals": [
    {"platform": "1", "eta_min": 3,  "vehicle": {"route": "B10", "delay_min": 2}},
    {"platform": "2", "eta_min": 8,  "vehicle": {"route": "B14", "delay_min": 6}},
    {"platform": "1", "eta_min": 14, "vehicle": {"route": "B21", "delay_min": 10}}
  ]
}'

parsed <- fromJSON(bus_json, flatten = TRUE)
bus_df <- parsed$arrivals
avg_delay <- mean(bus_df$vehicle.delay_min)
avg_delay
#> [1] 6
```

=== step === widget

## Inspecting the Parsed Delays Visually

Back to Pine Street Station's four arrivals: once `flatten = TRUE` turns `vehicle.route` and `vehicle.delay_min` into ordinary flat columns, you can plot them immediately. Switch between `bar` and `point` below to compare route delays side by side (notice how `R40` peaks at `13` min while `R24` sits at `0` min), or press Run to render the chart directly in R.

::widget chart-plotter {"data":[{"x":"R12","y":2},{"x":"R19","y":9},{"x":"R24","y":0},{"x":"R40","y":13}],"geoms":["bar","point"],"x":"vehicle.route","y":"vehicle.delay_min"}

=== step === quiz

## Spot the Delay Gap

Using Pine Street Station's four delays (`R12`: 2 min, `R19`: 9 min, `R24`: 0 min, `R40`: 13 min), slide to the delay gap (in minutes) between the slowest route (`R40`) and the on-time route (`R24`).

::slider-guess {"gate":true, "min":0, "max":15, "step":1, "start":5, "answer":13, "tol":0.5, "label":"Delay gap between R40 and R24", "unit":" min", "ok":"Spot on! R40 sits at 13 minutes and R24 sits at 0 minutes, so the delay gap is 13 - 0 = 13 minutes.", "no":"Find the largest delay listed above (R40) and subtract the smallest delay (R24)."}
::hint Subtract the smallest delay (R24) from the largest delay (R40).

=== step === concept

## Reading a Tiny HTML Page With rvest

Now switch to the second format: a web page. Pine Street Station's weekend detour notices live in a small HTML snippet rather than a JSON feed. Run `rvest::read_html()` on this tiny notice page first to see what R builds, then print `as.character(page)` to view the parsed HTML source.

```r
# Parse a tiny inline HTML notice page into a searchable document tree
suppressPackageStartupMessages(library(rvest))

detour_html <- "<html><body>
  <h2>Weekend Service Detours</h2>
  <p class='alert-note'>Buses skip Harbor Pier after 20:00.</p>
  <p class='alert-note'>Allow extra transfer time at Oak Bridge.</p>
</body></html>"

page <- read_html(detour_html)
page
as.character(page)
#> {html_document}
#> <html>
#> [1] <body>\n  <h2>Weekend Service Detours</h2>\n  <p class="alert-note">Buses ...
#> [1] "<!DOCTYPE html PUBLIC \"-//W3C//DTD HTML 4.0 Transitional//EN\" \"http://www.w3.org/TR/REC-html40/loose.dtd\">\n<html><body>\n  <h2>Weekend Service Detours</h2>\n  <p class=\"alert-note\">Buses skip Harbor Pier after 20:00.</p>\n  <p class=\"alert-note\">Allow extra transfer time at Oak Bridge.</p>\n</body></html>\n"
```

That text format is **HTML**, built from nested angle-bracket tags: `<h2>` marks a section heading, `<p>` marks a paragraph, and `class='alert-note'` labels those paragraphs so you can select them together later.

The `{html_document}` header confirms that `read_html()` turned the raw string into a searchable tag structure rather than plain text. Inside both outputs, `\n` marks line breaks from the HTML source, and `as.character(page)` shows the standard `<!DOCTYPE ...>` header that `read_html()` adds automatically.

=== step === concept

## Grabbing Specific Text With CSS Selectors

Once `page` holds the parsed HTML tree, `html_elements()` selects every tag matching a short pattern called a **CSS selector**:

- A bare tag name like `"h2"` matches every `<h2>` heading.
- A leading dot like `".alert-note"` matches every tag sharing `class="alert-note"` (a shared group).
- A leading hash like `"#banner"` matches the one unique tag with `id="banner"`.

Pipe those matched HTML tags (nodes) into `html_text2()` to pull out clean visible text with tidy spacing.

```r
# Select a heading and all alert paragraphs, then clean their text
suppressPackageStartupMessages(library(rvest))

detour_html <- "<html><body>
  <h2 id='banner'>Weekend Service Detours</h2>
  <p class='alert-note'>Buses skip Harbor Pier after 20:00.</p>
  <p class='alert-note'>Allow extra transfer time at Oak Bridge.</p>
</body></html>"

page <- read_html(detour_html)
page |> html_elements("h2") |> html_text2()
page |> html_elements(".alert-note") |> html_text2()
page |> html_elements("#banner") |> html_text2()
#> [1] "Weekend Service Detours"
#> [1] "Buses skip Harbor Pier after 20:00."
#> [2] "Allow extra transfer time at Oak Bridge."
#> [1] "Weekend Service Detours"
```

Here both `"h2"` and `"#banner"` matched the single heading "Weekend Service Detours", while `".alert-note"` returned both detour notices as a length-2 character vector.

Each matching element becomes one entry in a regular character vector. Using `html_text2()` avoids messy extra spaces and blank lines that raw HTML formatting leaves behind.

=== step === quiz

## Match Each Selector to What It Grabs

Pair each `rvest` selector or helper with the exact piece of a web page it returns.

::match {"gate":true, "prompt":"Match each tool on the left to what it extracts on the right.", "pairs":[["Selector: h2","All second-level heading tags"],["Selector: .alert-note","All tags with class alert-note"],["Selector: #status","The tag with id status"],["html_text2()","Clean visible text with tidy spacing"]], "ok":"Every match is right! Dots select classes, hashes select ids, bare names select tags, and html_text2() extracts clean text.", "no":"Look at the prefix character: bare words match tags, a dot matches a class attribute, and a hash (#) matches an id attribute."}
::hint A dot (.) always stands for class, and a hash (#) always stands for id.

=== step === concept

## Pulling an HTML Table Straight Into R

When data already sits inside an HTML `<table>`, you do not need to loop over rows yourself. Select `"table"` with `html_elements()` and pipe it into `html_table()`, then check `length(tables)` and unwrap `tables[[1]]`.

```r
# Convert the HTML detour table into a tibble and extract it from the list
suppressPackageStartupMessages(library(rvest))

detour_html <- "<html><body>
  <table>
    <tr><th>Route</th><th>Stop</th><th>Extra_Min</th></tr>
    <tr><td>R12</td><td>Pier Loop</td><td>8</td></tr>
    <tr><td>R19</td><td>Oak Bridge</td><td>12</td></tr>
    <tr><td>R40</td><td>Canal St</td><td>5</td></tr>
  </table>
</body></html>"

page <- read_html(detour_html)
tables <- page |> html_elements("table") |> html_table()
length(tables)
detours <- tables[[1]]
detours
#> [1] 1
#> # A tibble: 3 × 3
#>   Route Stop       Extra_Min
#>   <chr> <chr>          <int>
#> 1 R12   Pier Loop          8
#> 2 R19   Oak Bridge        12
#> 3 R40   Canal St           5
```

In the HTML snippet above, `<table>` wraps the whole table, each `<tr>` defines one row, `<th>` marks header cells, and `<td>` holds data cells. Look at `[1] 1` first: `html_elements("table") |> html_table()` always returns a **list** of tibbles, even when the page contains only one table, so you unwrap it with `[[1]]`.

If you only want the first match, singular `html_element("table") |> html_table()` returns a single tibble directly with no `[[1]]` needed. Notice also that `Extra_Min` was automatically converted to integers (`<int>`), ready for sorting or averaging immediately.

=== step === concept

## Fetching a Live HTML Page in Local R

In this page, `detour_html` was an inline string because interactive R runs offline. On your own computer with internet access, `read_html()` can fetch a live web page directly from its URL instead.

```r-static
# Local R only: fetch and parse a live HTML page in one call
page <- rvest::read_html("https://example.org/pine-street-detours.html")
```

For a quick read, `read_html()` combines fetching and parsing into one call: assign `page` once so you do not re-fetch while inspecting or extracting, or save the raw text to disk first whenever you are debugging a tricky parser.

=== step === quiz

## Complete the HTML Table Extraction

Fill the four blanks to turn a raw HTML page into a ready-to-use tibble.

::fill-blank {"gate":true, "prompt":"To parse an HTML page into R, call ___. To pull every matching tag, call ___. To convert an HTML table node into a tibble, call ___, and use ___ to unwrap the first table from the returned list.", "blanks":["read_html()","html_elements()","html_table()","[[1]]"], "bank":["read_html()","html_elements()","html_table()","[[1]]","fromJSON()","flatten = TRUE"], "ok":"All four pieces fit! Parse the HTML tree, select table nodes, convert them to a list of tibbles, and unwrap element [[1]].", "no":"Keep JSON tools out of HTML parsing: rvest starts with read_html(), selects tags, converts tables, and unwraps the list with double brackets."}
::hint The plural html_elements() returns a collection, so html_table() wraps its result in a list you unwrap with [[1]].

=== step === tryit

## Try It: Extract the Wait-Time Table and Notices

A nearby hub, Riverbend Terminal, posts its evening notices and wait times in `station_html`. Replace the two `____` blanks so `notices` holds the clean text of every tag with `class='notice'`, and `tables` converts the HTML table into a list of tibbles so `wait_tbl` unwraps it.

```r
# Extract notice text and the first route table from Riverbend Terminal HTML
suppressPackageStartupMessages(library(rvest))

station_html <- "<html><body>
  <h2>Riverbend Terminal</h2>
  <p class='notice'>Track B closes at 21:00.</p>
  <p class='notice'>Express shuttles run every 10 min.</p>
  <table>
    <tr><th>Route</th><th>Platform</th><th>Wait_Min</th></tr>
    <tr><td>R05</td><td>A</td><td>4</td></tr>
    <tr><td>R14</td><td>B</td><td>11</td></tr>
    <tr><td>R22</td><td>C</td><td>6</td></tr>
  </table>
</body></html>"

doc <- read_html(station_html)
notices <- doc |> html_elements(____) |> html_text2()
tables <- doc |> html_elements("table") |> ____()
wait_tbl <- tables[[1]]
notices
wait_tbl
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*notices[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*notices[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tables[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tables[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*notices[ \\t]*(?:<-|=)[ \\t]*(?:(?:doc[ \\t]*(?:\\|>|%>%)[ \\t]*(?:rvest::)?html_elements[ \\t]*[(][ \\t]*(?:css[ \\t]*=[ \\t]*)?[\"'](?:p)?\\.notice[\"'][ \\t]*[)][ \\t]*(?:\\|>|%>%)[ \\t]*(?:rvest::)?html_text2[ \\t]*[(][ \\t]*[)]|(?:rvest::)?html_text2[ \\t]*[(][ \\t]*(?:rvest::)?html_elements[ \\t]*[(][ \\t]*doc[ \\t]*,[ \\t]*(?:css[ \\t]*=[ \\t]*)?[\"'](?:p)?\\.notice[\"'][ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tables[ \\t]*(?:<-|=)[ \\t]*(?:(?:doc[ \\t]*(?:\\|>|%>%)[ \\t]*(?:rvest::)?html_elements[ \\t]*[(][ \\t]*(?:css[ \\t]*=[ \\t]*)?[\"']table[\"'][ \\t]*[)][ \\t]*(?:\\|>|%>%)[ \\t]*(?:rvest::)?html_table[ \\t]*[(][ \\t]*[)]|(?:rvest::)?html_table[ \\t]*[(][ \\t]*(?:rvest::)?html_elements[ \\t]*[(][ \\t]*doc[ \\t]*,[ \\t]*(?:css[ \\t]*=[ \\t]*)?[\"']table[\"'][ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! You grabbed both notice alerts as clean text and turned the Riverbend Terminal table into a 3-row tibble.", "no":"Include the leading dot in \".notice\" to match the class attribute, and call html_table() on the selected table element."}
::hint A CSS class selector starts with a dot, so class='notice' is written ".notice".
::hint The second blank needs the rvest function name (without extra parentheses, since the starter already has ()).
::solution
```r
# Extract notice text and the first route table from Riverbend Terminal HTML
suppressPackageStartupMessages(library(rvest))

station_html <- "<html><body>
  <h2>Riverbend Terminal</h2>
  <p class='notice'>Track B closes at 21:00.</p>
  <p class='notice'>Express shuttles run every 10 min.</p>
  <table>
    <tr><th>Route</th><th>Platform</th><th>Wait_Min</th></tr>
    <tr><td>R05</td><td>A</td><td>4</td></tr>
    <tr><td>R14</td><td>B</td><td>11</td></tr>
    <tr><td>R22</td><td>C</td><td>6</td></tr>
  </table>
</body></html>"

doc <- read_html(station_html)
notices <- doc |> html_elements(".notice") |> html_text2()
tables <- doc |> html_elements("table") |> html_table()
wait_tbl <- tables[[1]]
notices
wait_tbl
#> [1] "Track B closes at 21:00."           "Express shuttles run every 10 min."
#> # A tibble: 3 × 3
#>   Route Platform Wait_Min
#>   <chr> <chr>       <int>
#> 1 R05   A               4
#> 2 R14   B              11
#> 3 R22   C               6
```

=== step === concept

## Before You Fetch From a Live Website

Before pointing `fromJSON()` or `read_html()` at a real website from your local R session, run through four quick checks so you stay polite and avoid breaking someone else's server.

| Check | What to do |
| --- | --- |
| Look for an API or download first | Prefer a published JSON feed or CSV download over scraping HTML meant for browsers. |
| Read `robots.txt` | Visit `https://site.org/robots.txt` to see which paths automated scripts are asked to skip. |
| Check Terms of Service | Public pages can still restrict automated collection or republishing. |
| Save once and pace requests | Cache the fetched text locally while coding, and pause for 2 seconds (`Sys.sleep(2)`) between repeated requests. |

Note what sits outside `jsonlite` and `rvest`: sites requiring logins, form submissions, or live JavaScript rendering (pages whose content only loads after JavaScript runs in the browser) need dedicated tools beyond simple text parsing.

=== step === quiz

## Pick Every Good Web-Data Habit

Select all three habits that make web data collection reliable and polite.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Those three habits protect the server and keep your parser fast and easy to debug.", "no":"Re-fetching inside a tight loop with no pause puts needless load on the site and slows down your own debugging."}
- Use the site's JSON API or CSV download when one is available
- Save the fetched text once and test your parser offline
- Re-fetch the same URL on every loop pass with no delay
- Check robots.txt and Terms of Service before scraping live pages
::hint Think about which habits respect the site owner and follow the fetch-then-parse split.

=== step === quiz

## Quick Wrap-Up: JSON vs HTML

A local park publishes live trail openings as a nested JSON response (with a `trail` object inside each record), and its parking-lot counts only inside a public HTML table. Which pair of tools fits each source?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Nailed it! Use jsonlite::fromJSON(..., flatten = TRUE) to flatten nested JSON, and rvest::read_html() with html_table() to extract the HTML table.", "no":"Match each parser to its text format: jsonlite handles JSON with braces and nested objects, while rvest handles HTML tags and tables."}
- rvest::read_html() for both sources
- jsonlite::fromJSON(..., flatten = TRUE) for the trail feed, and rvest::read_html() with html_table() for the parking table
- read_csv() for the JSON feed, and jsonlite::fromJSON() for the HTML page
- Copy both into a spreadsheet because R cannot read nested text formats
::hint JSON uses nested key-value objects, while HTML tables use table tags.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [jsonlite package documentation (CRAN)](https://cran.r-project.org/web/packages/jsonlite/index.html)
- [Getting started with JSON and jsonlite (vignette)](https://cran.r-project.org/web/packages/jsonlite/vignettes/json-aaquickstart.html)
- [rvest official documentation](https://rvest.tidyverse.org/)
- [R for Data Science (2e), Web scraping](https://r4ds.hadley.nz/webscraping.html)

=== step === complete

## You Can Turn Web Data Into Tidy R Tables

You can now split web imports into fetch, parse, and extract: call `fromJSON()` or `read_html()` once and reuse the parsed object for quick reads, or save raw text to disk first when debugging a tricky parser.

You flattened nested JSON responses into clean columns with `jsonlite::fromJSON(..., flatten = TRUE)` and extracted targeted text and tables from HTML with `rvest::read_html()`, `html_elements()`, `html_text2()`, and `html_table()`. Before fetching from any live site in local R, check for an API first, read `robots.txt` and Terms of Service, and pace your requests.
