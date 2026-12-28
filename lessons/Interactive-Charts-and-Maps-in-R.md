---
title: "Interactive Dashboards Lesson 1: Interactive Charts & Maps"
description: "Turn static ggplot2 charts and station coordinate tables into interactive plotly hover charts and leaflet maps in R, and know when static charts are better."
catalog_blurb: "Build interactive hover charts and clickable street maps in R."
post_type: "LESSON"
curriculum_id: "2.8.1"
course_id: "da-dashboards"
course_title: "Interactive Dashboards in R"
course_lesson: "1"
course_total: "3"
course_landing: "Dashboards-Course.html"
course_prev: ""
course_next: "Quarto-Dashboards-and-Linked-Views.html"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Interactive Charts & Maps

<img src="www/lesson-scenes/Interactive-Charts-and-Maps-in-R.webp" alt="Editorial spot vignette showing a tilted static scatter-plot card with muted dots, one highlighted amber dot linked to a floating emerald hover callout bubble, and a folded street map tile with an emerald map pin" class="lesson-scene-img">

Every Monday morning, your city bike-share operations team checks six downtown docking stations to plan the rebalancing truck route. Two stations sit near 90% full, while another down by the water has plenty of empty docks.

You drop a static chart into the morning email, and two quick questions come back. Which stations are those two high dots, and how many rides do they handle? And where on the street grid should the driver go first?

How do you turn a flat R chart and a table of coordinates into charts and maps readers can hover, zoom, and click themselves, while still knowing when a plain static image is the better choice?

=== step === concept
## Start with the station table

Before drawing any interactive view, put the six downtown stations into one clean data frame called `stations`. Each row holds a station name, its district, its north-south latitude (`lat`), its east-west longitude (`lng`), its daily ride count (`daily_rides`), and its average dock fill percentage (`avg_fill`, where 91 means almost full).

Run the block below to create and print the table.

```r
# Build the six-station downtown bike-share table
stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  district = c("West", "Central", "West", "River", "River", "Central"),
  lat = c(45.5189, 45.5234, 45.5122, 45.5298, 45.5105, 45.5262),
  lng = c(-122.6815, -122.6742, -122.6765, -122.6645, -122.6680, -122.6690),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

print(stations)
#>   station district     lat       lng daily_rides avg_fill
#> 1   Canal     West 45.5189 -122.6815         640       82
#> 2   Depot  Central 45.5234 -122.6742         890       91
#> 3  Market     West 45.5122 -122.6765         510       64
#> 4    Park    River 45.5298 -122.6645         460       47
#> 5    Pier    River 45.5105 -122.6680         380       35
#> 6   Plaza  Central 45.5262 -122.6690         720       88
```

Depot stands out at 890 daily rides and 91% full, followed by Plaza at 720 rides and 88% full. Pier sits at the opposite end with 380 rides and 35% full.

=== step === concept
## Explore the base ggplot first

An interactive chart using R's `plotly` package usually starts as an ordinary static `ggplot2` object. Toggle between bars and points below to watch the bars switch to colored dots while `station` stays along the bottom and Depot stays tallest at 890 daily rides, then click **Run this chart** to render the live `ggplot2` plot.

::widget chart-plotter {"data":[{"x":"Canal","y":640,"fill":"West"},{"x":"Depot","y":890,"fill":"Central"},{"x":"Market","y":510,"fill":"West"},{"x":"Park","y":460,"fill":"River"},{"x":"Pier","y":380,"fill":"River"},{"x":"Plaza","y":720,"fill":"Central"}],"geoms":["bar","point"],"x":"station","y":"daily_rides","code":{"bar":"ggplot(stations, aes(station, daily_rides, fill = district)) +\n  geom_col() +\n  labs(x = NULL, y = \"Daily rides\", fill = \"District\") +\n  theme_minimal()","point":"ggplot(stations, aes(station, daily_rides, color = district)) +\n  geom_point(size = 4) +\n  labs(x = NULL, y = \"Daily rides\", color = \"District\") +\n  theme_minimal()"}}

Both views above keep station names along the bottom because `station` is on the x-axis. When we switch next to a scatter plot of `daily_rides` versus `avg_fill`, both axes are numbers, so there are no station names at all unless you label every dot or attach a hover tooltip.

=== step === quiz
## Warm up tooltip text with paste0()

Before building tooltips for every row, predict what this single `paste0()` call produces. Remember that `paste0()` glues pieces together with zero spaces added between them.

::predict {"correct":2, "gate":true, "code":"paste0(\"Depot\", \": \", 890, \" rides (\", 91, \"% full)\")", "ok":"Exact match. paste0() keeps only the spaces inside your quoted text, so Depot: 890 rides (91% full) comes out cleanly.", "no":"Look closely at the quoted separator strings. paste0() adds no automatic spaces between its arguments."}
- "Depot : 890 rides ( 91 % full)"
- "Depot: 890 rides (91% full)"
- "Depot:890rides(91%full)"
::hint Check whether the spaces after the colon and around rides are inside the quotation marks.
::hint Remember paste0() differs from paste(): it inserts nothing between arguments.

=== step === concept
## Build a Custom Tooltip String

If you make a `ggplot2` scatter plot interactive without custom hover text, the default popup prints raw variable names like `daily_rides: 890` and `avg_fill: 91`. Readers want one clean, human-readable note per dot.

Build a `tip` column with `paste0()` and place the HTML line-break tag `<br>` between the station name and the stats. Run the block below to inspect the first two strings.

```r
# Build custom hover text strings for each station
stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  district = c("West", "Central", "West", "River", "River", "Central"),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

stations$tip <- paste0(
  stations$station, "<br>",
  stations$daily_rides, " rides/day, ",
  stations$avg_fill, "% full"
)

print(stations$tip[1:2])
#> [1] "Canal<br>640 rides/day, 82% full" "Depot<br>890 rides/day, 91% full"
```

In R's console, `<br>` appears as literal text, and once `plotly` renders the tooltip in a browser it becomes a line break.

=== step === concept
## Attach the Tooltip Column to ggplot

With `stations$tip` ready, pass `text = tip` inside `aes()` when building the scatter plot object `p`. Because this block runs on its own, it rebuilds `stations` and `stations$tip` first.

```r
# Attach custom hover text to a ggplot2 scatter plot
suppressPackageStartupMessages(library(ggplot2))

stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  district = c("West", "Central", "West", "River", "River", "Central"),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

stations$tip <- paste0(
  stations$station, "<br>",
  stations$daily_rides, " rides/day, ",
  stations$avg_fill, "% full"
)

p <- ggplot(stations, aes(x = daily_rides, y = avg_fill, color = district, text = tip)) +
  geom_point(size = 4) +
  labs(x = "Daily rides", y = "Average dock fill (%)", color = "District") +
  theme_minimal()

suppressWarnings(print(p))
```

In the plot, the two busy Central dots sit high at the top right, with no station names on them yet.

Static `ggplot2` does not draw a `text` aesthetic and prints a harmless `Ignoring unknown aesthetics: text` note if you print `p` normally. Wrapping the static preview in `suppressWarnings(print(p))` hides that note while keeping `text = tip` stored inside `p` for `plotly`.

=== step === concept
## Turn p interactive with ggplotly()

Once `p` holds `text = tip`, one call to `ggplotly()` from the `plotly` package converts the chart into an **HTML widget**: a self-contained browser graphic where readers can hover any dot, drag a box to zoom in, pan across the axes, or double-click to reset.

Passing `tooltip = "text"` tells `plotly` to show only your custom `tip` string instead of raw column names.

<img src="www/lesson-diagrams/Interactive-Charts-and-Maps-in-R/ggplotly-anatomy.svg" alt="Diagram contrasting a silent static ggplot2 scatter plot p on the left with an interactive plotly widget on the right showing a zoom box around Plaza and Depot, a compact Zoom Pan PNG modebar, and a dark hover tooltip card displaying Depot with 890 rides/day and 91% full" class="lesson-diagram">

The code block below is non-runnable here because `plotly` builds an interactive HTML widget that renders in RStudio's Viewer pane or an HTML report (such as a Quarto page), not inside the plain interactive R plot pane on this page.

```r-static
# Run in RStudio or a Quarto HTML page to render the interactive chart
library(plotly)

ggplotly(p, tooltip = "text")
```

Keep `p` and `stations$tip` built in ordinary `ggplot2` and base R so you can test the data and layout anywhere, then wrap `p` with `ggplotly(p, tooltip = "text")` at the very end when publishing to HTML.

=== step === quiz
## Wire up the custom tooltip

Fill in the three missing pieces that turn a static `ggplot2` object `p` into a `plotly` hover chart using your custom `tip` column.

::fill-blank {"gate":true, "prompt":"Inside aes(), map ___ = tip, then call ggplotly(p, ___ = \"text\") from the ___ package.", "blanks":["text","tooltip","plotly"], "bank":["text","tooltip","plotly","hover","ggplot2","label"], "ok":"Nice work. aes(text = tip) stores the formatted string on the ggplot object, and plotly::ggplotly(p, tooltip = \"text\") tells the widget to display only that string on hover.", "no":"Match each slot to its role: the aes() key that holds custom hover text, the ggplotly() argument that picks what hovers, and the package that provides ggplotly()."}
::hint The aes() mapping and the quoted value inside ggplotly() share the same word.
::hint ggplot2 builds the static plot object p; plotly turns p into an interactive hover chart.

=== step === tryit
## Build a tooltip-ready station chart

Complete the `____` blanks below to build `stations$tip` with each station name, a `<br>` line break, its daily rides, and its average fill percentage, then map the `tip` column to the `text` aesthetic inside `aes()` so `p` is ready for `ggplotly(p, tooltip = "text")` in RStudio.

Run your code to print all six formatted tooltip strings before checking your answer.

```r
# Build a custom tooltip and tooltip-ready ggplot object
suppressPackageStartupMessages(library(ggplot2))

stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  district = c("West", "Central", "West", "River", "River", "Central"),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

stations$tip <- paste0(
  ____, "<br>",
  ____, " rides/day, ",
  ____, "% full"
)

p <- ggplot(stations, aes(daily_rides, avg_fill, color = district, ____ = ____)) +
  geom_point(size = 4)

print(stations$tip)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*stations\\$tip[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*stations\\$tip[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*p[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*p[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*stations\\$tip[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?paste0[ \\t]*[(]\\s*stations\\$station\\s*,\\s*(?:\"<br>\"|'<br>')\\s*,\\s*stations\\$daily_rides\\s*,\\s*(?:\"[^\"\\n]*rides/day[^\"\\n]*\"|'[^'\\n]*rides/day[^'\\n]*')(?:\\s*,\\s*(?:\"[^\"\\n]*\"|'[^'\\n]*'))?\\s*,\\s*stations\\$avg_fill\\s*,\\s*(?:\"[^\"\\n]*% full[^\"\\n]*\"|'[^'\\n]*% full[^'\\n]*')\\s*[)]|(?:base::)?paste[ \\t]*[(]\\s*stations\\$station\\s*,\\s*(?:\"<br>\"|'<br>')\\s*,\\s*stations\\$daily_rides\\s*,\\s*(?:\"[^\"\\n]*rides/day[^\"\\n]*\"|'[^'\\n]*rides/day[^'\\n]*')(?:\\s*,\\s*(?:\"[^\"\\n]*\"|'[^'\\n]*'))?\\s*,\\s*stations\\$avg_fill\\s*,\\s*(?:\"[^\"\\n]*% full[^\"\\n]*\"|'[^'\\n]*% full[^'\\n]*')\\s*,\\s*sep\\s*=\\s*(?:\"\"|'')\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*p[ \\t]*(?:<-|=)[ \\t]*(?:(?:ggplot2::)?ggplot[ \\t]*[(]\\s*(?:data\\s*=\\s*)?stations\\s*,\\s*(?:mapping\\s*=\\s*)?aes[ \\t]*[(](?=[^)]*\\b(?:x\\s*=\\s*)?daily_rides\\b)(?=[^)]*\\b(?:y\\s*=\\s*)?avg_fill\\b)(?![^)]*\\bx\\s*=\\s*avg_fill\\b)(?![^)]*\\by\\s*=\\s*daily_rides\\b)(?![\\s]*avg_fill\\s*,(?:[^)]*,)?\\s*daily_rides\\b)(?![^)]*,\\s*avg_fill\\s*,(?:[^)]*,)?\\s*daily_rides\\b)(?=[^)]*\\bcolou?r\\s*=\\s*district\\b)(?=[^)]*\\btext\\s*=\\s*(?:stations\\$)?tip\\b)[^)]*[)]\\s*[)]|stations\\s*\\|>\\s*(?:ggplot2::)?ggplot[ \\t]*[(]\\s*(?:mapping\\s*=\\s*)?aes[ \\t]*[(](?=[^)]*\\b(?:x\\s*=\\s*)?daily_rides\\b)(?=[^)]*\\b(?:y\\s*=\\s*)?avg_fill\\b)(?![^)]*\\bx\\s*=\\s*avg_fill\\b)(?![^)]*\\by\\s*=\\s*daily_rides\\b)(?![\\s]*avg_fill\\s*,(?:[^)]*,)?\\s*daily_rides\\b)(?![^)]*,\\s*avg_fill\\s*,(?:[^)]*,)?\\s*daily_rides\\b)(?=[^)]*\\bcolou?r\\s*=\\s*district\\b)(?=[^)]*\\btext\\s*=\\s*(?:stations\\$)?tip\\b)[^)]*[)]\\s*[)])\\s*\\+\\s*(?:ggplot2::)?geom_point[ \\t]*[(][^)]*[)][^\\n;]*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?print[ \\t]*[(][ \\t]*stations\\$tip[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Every tooltip string is formatted cleanly and p carries text = tip for ggplotly(p, tooltip = \"text\").", "no":"Make sure stations$tip joins stations$station, the HTML line-break tag, stations$daily_rides, and stations$avg_fill with paste0(), and map text = tip inside aes()."}
::hint Use column vectors with stations$ inside paste0(): stations$station, stations$daily_rides, and stations$avg_fill.
::hint Inside aes(), ggplot2 reads column names directly without stations$, so write text = tip.
::solution
```r
# Build a custom tooltip and tooltip-ready ggplot object
suppressPackageStartupMessages(library(ggplot2))

stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  district = c("West", "Central", "West", "River", "River", "Central"),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

stations$tip <- paste0(
  stations$station, "<br>",
  stations$daily_rides, " rides/day, ",
  stations$avg_fill, "% full"
)

p <- ggplot(stations, aes(daily_rides, avg_fill, color = district, text = tip)) +
  geom_point(size = 4)

print(stations$tip)
#> [1] "Canal<br>640 rides/day, 82% full"  "Depot<br>890 rides/day, 91% full"
#> [3] "Market<br>510 rides/day, 64% full" "Park<br>460 rides/day, 47% full"
#> [5] "Pier<br>380 rides/day, 35% full"   "Plaza<br>720 rides/day, 88% full"
```

=== step === concept
## Stack Three leaflet Layers

A scatter plot answers which stations are full, not where the truck has to drive. To place each dock on real streets, R uses the `leaflet` package, which stacks three simple layers with the pipe operator `|>`:

- `leaflet(stations)` creates an empty interactive map connected to your `stations` data frame.
- `addTiles()` draws the street map background (with pan and zoom buttons built in).
- `addCircleMarkers(...)` places one circle at each station's east-west longitude (`lng`) and north-south latitude (`lat`), scales its circle size in pixels (`radius`), and attaches a click card (`popup`).

<img src="www/lesson-diagrams/Interactive-Charts-and-Maps-in-R/leaflet-layers.svg" alt="Diagram showing three piped leaflet layers on the left (addTiles street grid, addCircleMarkers scaled dots, and popup HTML click card) combined on the right into an interactive downtown street map beside a river with all six bike-share stations and Depot popup open" class="lesson-diagram">

=== step === concept
## Put the leaflet Map Together

The tilde symbol `~` before a column name (such as `lng = ~lng` or `popup = ~popup`) is a **formula reference**: `lng = ~lng` tells `leaflet` that the argument `lng` reads the column `lng` straight from the `stations` table passed into `leaflet(stations)`.

Like `plotly`, `leaflet` builds a browser HTML widget that renders in RStudio's Viewer pane or an HTML report (such as a Quarto page), not inside the plain interactive R plot pane here. You will verify the coordinates and build `stations$popup` on the next slides before running this block in RStudio.

```r-static
# Run in RStudio or a Quarto HTML page (after building stations$popup)
library(leaflet)

leaflet(stations) |>
  addTiles() |>
  addCircleMarkers(
    lng = ~lng,
    lat = ~lat,
    radius = ~daily_rides / 60,
    popup = ~popup
  )
```

Notice why `daily_rides` is divided by `60`: `radius` is measured in screen pixels. Passing Depot's 890 daily rides raw would paint an enormous circle over the entire city, while `890 / 60` gives a readable 14.8-pixel dot.

=== step === quiz
## Match each leaflet piece to its job

Connect each `leaflet` function or argument on the left to what it adds or controls on the right.

::match {"gate":true, "prompt":"Match each leaflet piece to its role on the map.", "pairs":[["addTiles()","Draws the street grid and river background"],["~lng","Tells leaflet to read the lng column from stations"],["radius","Controls circle marker size in screen pixels"],["popup","Sets the HTML card that opens when clicked"]], "ok":"All four paired cleanly. Tiles supply the streets, ~ links arguments to columns, radius sets pixel size, and popup defines the click card.", "no":"Look at which item draws the background, which uses the formula prefix to point at a column, which sizes a circle, and which opens on click."}
::hint Remember the tilde (~) is a formula reference pointing to a column in stations.
::hint addTiles() comes before addCircleMarkers() so the dots sit on top of the street map.

=== step === concept
## Check lat and lng before mapping

The most common `leaflet` bug happens before the map even draws: swapped latitude and longitude, or a stray decimal typo. Globally, **latitude** (`lat`) measures north-south position and must sit inside `-90` to `90`. **Longitude** (`lng`) measures east-west position and must sit inside `-180` to `180`.

If you accidentally pass Canal's longitude (`-122.6815`) as `lat`, it falls outside `-90` to `90`, and your dots vanish or land in the wrong place. Always check `range()` (which returns the minimum and maximum values) and `all()` (which returns `TRUE` only if every row passes the test) in ordinary runnable R before plotting.

```r
# Audit latitude and longitude bounds before passing data to leaflet
stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  lat = c(45.5189, 45.5234, 45.5122, 45.5298, 45.5105, 45.5262),
  lng = c(-122.6815, -122.6742, -122.6765, -122.6645, -122.6680, -122.6690)
)

print(range(stations$lat))
#> [1] 45.5105 45.5298
print(range(stations$lng))
#> [1] -122.6815 -122.6645

print(all(stations$lat >= -90 & stations$lat <= 90))
#> [1] TRUE
print(all(stations$lng >= -180 & stations$lng <= 180))
#> [1] TRUE
```

Both `all()` checks return `TRUE`, and the two tight ranges span roughly two kilometers downtown. If you ever see a negative value near `-122` inside `range(stations$lat)`, you know immediately that `lat` and `lng` were swapped.

=== step === concept
## Build HTML popups for leaflet

Just like tooltips in `plotly`, `leaflet` popups accept small HTML tags inside `paste0()`. Wrap the station name in `<b>` and `</b>` to make it bold, and use `<br>` between lines so the click card reads cleanly instead of running onto one long line.

Run the block below to build `stations$popup` and inspect the first two strings before sending them to `leaflet`.

```r
# Build HTML popup strings for leaflet click cards
stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  daily_rides = c(640, 890, 510, 460, 380, 720),
  avg_fill = c(82, 91, 64, 47, 35, 88)
)

stations$popup <- paste0(
  "<b>", stations$station, "</b><br>",
  stations$daily_rides, " rides/day<br>",
  stations$avg_fill, "% full"
)

print(stations$popup[1:2])
#> [1] "<b>Canal</b><br>640 rides/day<br>82% full"
#> [2] "<b>Depot</b><br>890 rides/day<br>91% full"
```

In R's console, `<b>`, `</b>`, and `<br>` appear as raw tags. Inside a browser popup card, those tags turn into bold station names and clean line breaks.

=== step === tryit
## Prepare coordinates and popups for leaflet

Before sending an afternoon rebalancing table called `run` into `leaflet(run)`, fill in the `____` blanks below to verify longitude bounds in `lng_ok` (using `-180` and `180`, mirroring the `lat_ok` line right above it). Then build `run$popup` with bold station names, a `<br>` line break, and the fill percentage.

Run the block to confirm both checks print `TRUE` and every popup string formats cleanly.

```r
# Audit coordinates and build HTML popups for leaflet
run <- data.frame(
  station = c("Canal", "Depot", "Park", "Pier"),
  lat = c(45.5189, 45.5234, 45.5298, 45.5105),
  lng = c(-122.6815, -122.6742, -122.6645, -122.6680),
  avg_fill = c(82, 91, 47, 35)
)

lat_ok <- all(run$lat >= -90 & run$lat <= 90)
lng_ok <- ____
run$popup <- paste0("<b>", ____, "</b><br>", ____, "% full")

print(lat_ok)
print(lng_ok)
print(run$popup)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*lng_ok[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*lng_ok[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*run\\$popup[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*run\\$popup[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*lng_ok[ \\t]*(?:<-|=)[ \\t]*(?:base::)?all[ \\t]*[(][ \\t]*(?:(?:(?:(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)[ \\t]*[)])[ \\t]*&[ \\t]*(?:(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)[ \\t]*[)])|(?:(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)[ \\t]*[)])[ \\t]*&[ \\t]*(?:(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)[ \\t]*[)]))|[(][ \\t]*(?:(?:(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)[ \\t]*[)])[ \\t]*&[ \\t]*(?:(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)[ \\t]*[)])|(?:(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*<=[ \\t]*180(?![\\d.])|180[ \\t]*>=[ \\t]*run\\$lng\\b)[ \\t]*[)])[ \\t]*&[ \\t]*(?:(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)|[(][ \\t]*(?:run\\$lng[ \\t]*>=[ \\t]*-180(?![\\d.])|-180[ \\t]*<=[ \\t]*run\\$lng\\b)[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*run\\$popup[ \\t]*(?:<-|=)[ \\t]*(?:base::)?paste0[ \\t]*[(]\\s*(?:\"<b>\"|'<b>')\\s*,\\s*run\\$station\\s*,\\s*(?:(?:\"</b><br>\"|'</b><br>')|(?:\"</b>\"|'</b>')\\s*,\\s*(?:\"<br>\"|'<br>'))\\s*,\\s*run\\$avg_fill\\s*,\\s*(?:\"% full\"|'% full')\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?print[ \\t]*[(][ \\t]*lng_ok[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*(?:base::)?print[ \\t]*[(][ \\t]*run\\$popup[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Both coordinate bounds pass and every station has a bold two-line HTML popup ready for leaflet(run).", "no":"Mirror the lat_ok line using run$lng with -180 and 180 (joined by `&`), and pass run$station then run$avg_fill inside paste0()."}
::hint Mirror the lat_ok line using run$lng with the valid east-west longitude bounds (-180 and 180).
::hint Put run$station between `"<b>"` and `"</b><br>"`, and run$avg_fill right before `"% full"`.
::solution
```r
# Audit coordinates and build HTML popups for leaflet
run <- data.frame(
  station = c("Canal", "Depot", "Park", "Pier"),
  lat = c(45.5189, 45.5234, 45.5298, 45.5105),
  lng = c(-122.6815, -122.6742, -122.6645, -122.6680),
  avg_fill = c(82, 91, 47, 35)
)

lat_ok <- all(run$lat >= -90 & run$lat <= 90)
lng_ok <- all(run$lng >= -180 & run$lng <= 180)
run$popup <- paste0("<b>", run$station, "</b><br>", run$avg_fill, "% full")

print(lat_ok)
#> [1] TRUE
print(lng_ok)
#> [1] TRUE
print(run$popup)
#> [1] "<b>Canal</b><br>82% full" "<b>Depot</b><br>91% full"
#> [3] "<b>Park</b><br>47% full"  "<b>Pier</b><br>35% full"
```

=== step === concept
## Check Marker Radius Size

Before drawing the markers, check how big each circle will appear on screen. Divide `daily_rides` by `60`, round to one decimal place, and print `stations[, c("station", "radius")]` (selecting `station` and `radius`) so you can read the pixel sizes straight from the console.

```r
# Check scaled circle marker radii in screen pixels
stations <- data.frame(
  station = c("Canal", "Depot", "Market", "Park", "Pier", "Plaza"),
  daily_rides = c(640, 890, 510, 460, 380, 720)
)

stations$radius <- round(stations$daily_rides / 60, 1)
print(stations[, c("station", "radius")])
#>   station radius
#> 1   Canal   10.7
#> 2   Depot   14.8
#> 3  Market    8.5
#> 4    Park    7.7
#> 5    Pier    6.3
#> 6   Plaza   12.0
```

The printed sizes run from 6.3 px for Pier up to 14.8 px for Depot, keeping small stations clickable without letting Depot swallow nearby streets. You can pass `radius = ~radius` (or `radius = ~daily_rides / 60`) inside `addCircleMarkers()`.

=== step === quiz
## Estimate a new dock's marker radius

A new bike dock handles `540` daily rides. If your `leaflet` map scales each marker with `radius = ~daily_rides / 60`, about how many pixels is that dock's radius?

::slider-guess {"gate":true, "min":2, "max":16, "step":0.1, "start":5, "answer":9, "tol":0.5, "label":"Estimated marker radius for 540 daily rides", "unit":" px", "ok":"Spot on: 540 / 60 = 9.0 px, right in the middle of the station marker range.", "no":"Divide 540 daily rides by 60 (think 54 / 6) to find the pixel radius."}
::hint Both 540 and 60 end in zero, so dividing both by 10 turns the problem into 54 / 6.
::hint 54 / 6 = 9, so 540 / 60 = 9.0 px.

=== step === quiz
## Put the leaflet workflow in order

Arrange these four steps from the first safety check to the final marker layer on the map.

::reorder {"gate":true, "prompt":"Drag the four steps into the order you build and verify a leaflet map.", "ok":"Clean order. Auditing coordinates and HTML strings first saves you from debugging blank maps or messy popups inside the browser widget.", "no":"Start by verifying your coordinate table and formatting the popup strings, then build the base map tiles before adding circle markers on top."}
- Verify lat sits in -90 to 90 and lng sits in -180 to 180
- Build bold HTML popup strings with paste0()
- Start the map widget with leaflet(stations) and addTiles()
- Add addCircleMarkers() using ~ formulas and scaled radius
::hint Check your raw numbers before creating the map object.
::hint Street tiles must go down underneath the circle markers.

=== step === concept
## When a static chart beats interactive

Interactive widgets are not always an upgrade. Before wrapping every chart in `ggplotly()` or `leaflet()`, weigh what happens once the report leaves your R session.

| Question | Static ggplot2 (PNG / PDF) | Interactive plotly or leaflet |
|---|---|---|
| Best delivery format | Printed memos, PDF reports, slide decks, email snapshots | HTML web pages, interactive reports, data exploration |
| Reader effort | Zero hovering; key labels stay visible immediately | Reader must hover or click dots to reveal exact values |
| Reliability and size | Tiny file; works offline and never loses labels | Larger HTML file; leaflet street tiles need internet |
| Single takeaway | Ideal: label Depot (91%) directly on the bar | Overkill: hiding one key number behind hover adds friction |

A screenshot of a `leaflet` map pasted into an email loses its clickable popups, and a printed PDF turns every hover tooltip silent. Keep a chart static when the reader needs one clear answer at a glance, and add interactivity when different readers want to inspect different points.

=== step === quiz
## Pick the jobs that fit interactive widgets

Select every task below where `ggplotly()` or `leaflet` is the better choice than a static PNG image.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Both tasks run in a web browser and let readers explore many stations or overlapping points on demand.", "no":"Look for tasks delivered in a browser where readers need to click, hover, or zoom across many points, not static PDFs or single-number memos."}
- An HTML operations page where staff click any of 80 bike stations to check its dock fill and rides
- A one-page printed board memo calling out a single broken station
- A browser report letting analysts zoom into a crowded cluster of scatter-plot points
- A PDF appendix emailed to a vendor who will view it offline
::hint Printed pages and offline PDFs cannot respond to hover or clicks.
::hint Many stations or crowded dots benefit most from clicking and zooming.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Interactive web-based data visualization with R, plotly, and shiny (Carson Sievert)](https://plotly-r.com/)
- [Leaflet for R documentation (Posit / RStudio)](https://rstudio.github.io/leaflet/)
- [ggplot2: Elegant Graphics for Data Analysis (3e)](https://ggplot2-book.org/)
- [htmlwidgets for R](https://www.htmlwidgets.org/)

=== step === complete
## You made your charts explorable

You can now take a static `ggplot2` chart, attach a formatted `text` column with `paste0()` and `<br>`, and convert it with `plotly::ggplotly(p, tooltip = "text")`, while keeping a static labeled chart whenever the reader needs one takeaway offline or in print.

You also built and audited the pieces for a three-layer `leaflet` map: verified `lat` and `lng` ranges, bold multi-line HTML `popup` strings, and scaled `radius` formulas ready to pass with `~` inside `addCircleMarkers()`.
