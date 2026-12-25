---
title: "ggplot2 Lesson 1: The Grammar of Graphics"
description: "Learn how ggplot2 builds charts from composable layers of data, aesthetic mappings, and geometric shapes, and why a fixed color belongs outside aes()."
catalog_blurb: "Build layered charts and separate data mappings from fixed colors."
post_type: "LESSON"
course_id: "da-ggplot"
course_title: "Data Visualization with ggplot2"
course_lesson: "1"
course_total: "4"
course_landing: "ggplot2-Course.html"
course_prev: ""
course_next: "Scatter-and-Line-Charts-in-ggplot2.html"
curriculum_id: "2.4.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## The Grammar of Graphics

<img src="www/lesson-scenes/The-Grammar-of-Graphics.webp" alt="Three stacked geometric chart layers separating an empty coordinate grid, scattered emerald and amber dots, and interchangeable bar and line shape tiles" class="lesson-scene-img">

Suppose you run a small electric commuter ferry across a harbor and log each crossing: how many passengers rode, how much battery energy the trip used (kWh), and whether the water was calm or choppy.

One morning the captain asks for blue dots comparing passenger load with battery draw. You run a plotting command using R's color name "steelblue" for blue dots, and every dot turns coral-red with a strange legend box labeled steelblue.

An hour later the dock supervisor asks for the same crossings as a line chart, and the finance clerk asks for bars. How can one plotting system swap chart shapes in a single line and keep fixed colors from turning into fake legend groups?

=== step === concept
## Meet the Ferry Crossing Log

Before drawing any chart, look at the 8 harbor crossings you recorded in one small data frame named `ferry`. Run the block below to inspect every row and column.

```r
# Build and print the 8-row harbor ferry crossing log
ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ferry
#>   crossing passengers kwh    sea
#> 1        1         12  24   Calm
#> 2        2         18  34 Choppy
#> 3        3         24  29   Calm
#> 4        4         32  41 Choppy
#> 5        5         38  35   Calm
#> 6        6         46  48 Choppy
#> 7        7         52  41   Calm
#> 8        8         60  54 Choppy
```

Each row is one 20-minute trip: `crossing` numbers the trips from 1 to 8, `passengers` counts riders, `kwh` measures battery draw, and `sea` records `"Calm"` or `"Choppy"` water.

Notice something curious in rows 2 and 3. Crossing 2 carried only 18 passengers yet burned 34 kWh in choppy water, while Crossing 3 carried 24 passengers and burned just 29 kWh in calm water.

In `ggplot2`, you build a chart one layer at a time, starting with `ggplot(ferry, aes(x = passengers, y = kwh))`. The `ggplot()` call names the data table, and `aes()` (short for aesthetic mapping) links column names to the `x` and `y` axes.

=== step === quiz
## What Does ggplot() Draw Alone?

Predict what R draws when you run this single line on `ferry`.

::predict {"correct":2, "gate":true, "code":"ggplot(ferry, aes(x = passengers, y = kwh))", "ok":"Right! Without a shape layer, ggplot() draws the coordinate grid and labeled axes with no dots inside.", "no":"ggplot() alone only sets up the data and axis mappings. It needs a shape layer to draw marks."}
- A scatter plot with 8 dots
- An empty coordinate grid with labeled axes and no dots
- A bar chart of total kWh per crossing
- An error saying no shape was chosen
::hint Think about which layer tells ggplot2 whether to draw dots, lines, or bars.

=== step === concept
## Layer 1: An Empty Canvas With Axes

Start with only the first layer and run it. Note that we load `ggplot2` quietly with `suppressPackageStartupMessages(library(ggplot2))` inside each runnable block so startup notes do not clutter your output.

```r
# Draw only Layer 1 (data + axis mapping) with no shape layer yet
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh))
```

`ggplot2` builds a coordinate box with `passengers` on the horizontal axis, `kwh` on the vertical axis, grid lines, and tick marks, but **zero dots**.

That empty grid is not a bug. `ggplot()` only sets up the canvas and scales; nothing appears inside the box until you add a geometric shape layer.

=== step === concept
## Layer 2: Add Shapes With `geom_*()`

Now attach `geom_point()` with `+` (part of the `geom_*()` family, where `*` stands for a shape name like `point`, `line`, or `col`) so `ggplot2` draws one dot for each of the 8 crossings. Run the block to see the scatter plot appear.

```r
# Add Layer 2 (geom_point) to turn the empty canvas into a scatter plot
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point()
```

The 8 dots climb upward from 12 passengers and 24 kWh to 60 passengers and 54 kWh, though three lighter crossings (18, 32, and 46 passengers) still sit higher than the busier crossing right after them.

Notice two helpful details. First, `geom_point()` automatically inherits `ferry` and `aes(x = passengers, y = kwh)` from `ggplot()`, so you do not repeat them.

Second, always keep `+` at the **end** of the line before pressing Enter. If `+` starts the next line, R thinks the first line is already finished and draws only the empty canvas (then errors on the orphaned `+`).

=== step === concept
## Same Data, Three Shapes

Here is the dock supervisor and clerk request from the opening problem. Instead of plotting `passengers`, put `crossing` (1 through 8) on the horizontal axis so each trip sits in order, then compare three shape layers:

- `geom_col()` draws one bar per crossing using the height column `kwh`.
- `geom_point()` places one dot per crossing.
- `geom_line()` connects the crossings in order left to right.

=== step === quiz
## Match Each Function to Its Job

Match each `ggplot2` building block on the left with what it draws or sets up.

::match {"gate":true, "prompt":"Pair each function with its role in the chart:", "pairs":[["ggplot(ferry, aes(...))","Sets up the data and coordinate axes"],["geom_point()","Draws one dot per crossing"],["geom_line()","Connects crossings in order left to right"],["geom_col()","Draws bars whose heights come from a column"]], "ok":"All four matched! You can now pick the right geom layer for dots, trends, or direct bar heights.", "no":"Look at the word after geom_ for a clue: point draws dots, line connects them, and col draws columns (bars)."}
::hint geom_col() stands for column, meaning bar heights come directly from your y values.

=== step === widget
## Explore All Three Shapes Live

Toggle between `bar`, `point`, and `line` and watch the same zig-zag pattern: choppy crossings 2, 4, and 6 each spike higher than the calm trip right after them, and trip 8 peaks at 54 kWh.

The preview adds a correlation label (r = 0.88, trend strength) on `point` and subtle bar tinting; press **Run this chart** for default `ggplot2` styling.

::widget chart-plotter {"data":[{"x":1,"y":24},{"x":2,"y":34},{"x":3,"y":29},{"x":4,"y":41},{"x":5,"y":35},{"x":6,"y":48},{"x":7,"y":41},{"x":8,"y":54}],"geoms":["bar","point","line"],"x":"crossing","y":"kwh","code":{"bar":"ggplot(ferry, aes(factor(crossing), kwh)) +\n  geom_col()","point":"ggplot(ferry, aes(crossing, kwh)) +\n  geom_point()","line":"ggplot(ferry, aes(crossing, kwh)) +\n  geom_line()"}}

Changing only that single `geom_*()` line switches the entire chart type while `ferry` and the `kwh` mapping stay untouched.

Notice two small shortcuts in the widget code: `aes(crossing, kwh)` drops `x =` and `y =` because `ggplot2` reads the first two arguments by position, and the bar version wraps `crossing` in `factor(crossing)` so trip numbers 1 to 8 act as separate bar labels.

=== step === concept
## Layer 3: Clear Labels With `labs()`

Returning to `passengers` on the horizontal axis, raw column names such as `kwh` work while exploring, but a captain glancing at the chart needs a clear title and real units. Attach `labs()` with `+` to set the title and axis labels.

```r
# Add Layer 3 (labs) for a readable title and axis units
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point() +
  labs(
    title = "Battery draw rises with passenger load",
    x = "Passengers per crossing",
    y = "Battery draw (kWh)"
  )
```

Every `+` sits at the end of its line, so R reads all three layers as one chart, displaying the custom title and axis units ("Passengers per crossing" and "Battery draw (kWh)") instead of raw column names. Look at the dots again: the upward trend is clear, yet a few crossings still sit noticeably higher than their neighbors.

=== step === concept
## The Grammar of Graphics: Three Core Layers

You just built a complete `ggplot2` chart by stacking three separate building blocks with `+` (layer addition, which combines plot pieces rather than adding numbers):

<img src="www/lesson-diagrams/The-Grammar-of-Graphics/three-core-layers.svg" alt="Diagram showing three stacked ggplot2 layers joined with plus signs: data and aesthetic mapping, geometric shape, and human-readable labels, pointing to an 8-point ferry scatter plot" class="lesson-diagram">

1. `ggplot(ferry, aes(x = passengers, y = kwh))` sets the data frame and maps columns to the `x` and `y` axes.
2. `geom_point()` chooses the geometric shape to draw (or `geom_line()` and `geom_col()` for lines or bars).
3. `labs(title = ..., x = ..., y = ...)` sets the chart title and readable axis labels.

This layered recipe is called the **Grammar of Graphics**. Because data, shapes, and labels stay separate, switching from dots to bars only replaces the middle layer.

=== step === quiz
## Put the Chart Layers in Order

Drag these three lines into the order `ggplot2` expects when building a labeled scatter plot, from first line (base canvas) to last line (labels).

::reorder {"gate":true, "prompt":"Order the three core layers from base canvas to labels:", "ok":"Exactly right: start with data and aes(), add the geom_point() shape layer, and finish with labs() labels.", "no":"Start with ggplot() to set up the data and axes, then add the shape layer, then finish with human-readable labels."}
- ggplot(ferry, aes(x = passengers, y = kwh)) +
- geom_point() +
- labs(x = "Passengers", y = "Battery draw (kWh)")
::hint Look for the line that names the table and axes with ggplot() first.
::hint Labels go last so raw column names get replaced after the shape layer is attached.

=== step === tryit
## Build the Full Three-Layer Chart

Replace the two `____` blanks below to finish a labeled scatter plot of `passengers` versus `kwh`.

1. Put the scatter-dot shape layer in the first blank.
2. Put any short quoted title text in the second blank (for example, `"Harbor ferry battery draw"`).

```r
# Complete the scatter layer and add a chart title
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  ____ +
  labs(title = ____, x = "Passengers", y = "Battery draw (kWh)")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:ggplot2::)?ggplot[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*)?ferry[ \\t]*,[ \\t]*(?:mapping[ \\t]*=[ \\t]*)?(?:aes[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?passengers[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?kwh[ \\t]*[)]|aes[ \\t]*[(][ \\t]*y[ \\t]*=[ \\t]*kwh[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*passengers[ \\t]*[)])[ \\t]*[)][ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:ggplot2::)?geom_point[ \\t]*[(](?:[^)\"']|\"[^\"]*\"|'[^']*')*[)][ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:ggplot2::)?labs[ \\t]*[(](?=[ \\t\\n]*title[ \\t]*=[ \\t]*(?:[\"][ \\t]*[^\"\\s][^\"]*[\"]|'[ \\t]*[^'\\s][^']*')|(?:[^)\"',]|\"[^\"]*\"|'[^']*'|,[ \\t\\n]*(?!title[ \\t]*=))*,[ \\t\\n]*title[ \\t]*=[ \\t]*(?:[\"][ \\t]*[^\"\\s][^\"]*[\"]|'[ \\t]*[^'\\s][^']*'))(?:[^)\"']|\"[^\"]*\"|'[^']*')*[)]|(?:ggplot2::)?labs[ \\t]*[(](?=[ \\t\\n]*title[ \\t]*=[ \\t]*(?:[\"][ \\t]*[^\"\\s][^\"]*[\"]|'[ \\t]*[^'\\s][^']*')|(?:[^)\"',]|\"[^\"]*\"|'[^']*'|,[ \\t\\n]*(?!title[ \\t]*=))*,[ \\t\\n]*title[ \\t]*=[ \\t]*(?:[\"][ \\t]*[^\"\\s][^\"]*[\"]|'[ \\t]*[^'\\s][^']*'))(?:[^)\"']|\"[^\"]*\"|'[^']*')*[)][ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:ggplot2::)?geom_point[ \\t]*[(](?:[^)\"']|\"[^\"]*\"|'[^']*')*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You built a complete three-layer chart: data and axes, scatter shape, and clear labels.", "no":"Use geom_point() in the first blank, keep the + at the end of each line, and wrap your title in quotes."}
::hint The shape function for dots is geom_point() with empty parentheses.
::hint Wrap your title text in double quotes (or single quotes), keeping it non-empty.
::solution
```r
# Complete three-layer scatter plot with title and axis labels
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point() +
  labs(title = "Harbor ferry battery draw", x = "Passengers", y = "Battery draw (kWh)")
```

=== step === concept
## Mapping a Column to Color

Why did Crossing 2 (18 passengers, 34 kWh) sit above Crossing 3 (24 passengers, 29 kWh)? The `sea` column holds `"Calm"` and `"Choppy"`.

Put `color = sea` **inside** `aes()` and run the chart to reveal which crossings faced choppy water.

```r
# Map the sea column to dot color inside aes()
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh, color = sea)) +
  geom_point() +
  labs(
    title = "Choppy crossings draw more battery power",
    x = "Passengers per crossing",
    y = "Battery draw (kWh)"
  )
```

At a given passenger load, every "Choppy" dot sits higher (averaging 44.25 kWh across those 4 trips) than the "Calm" band (averaging 32.25 kWh). Putting a **column name** inside `aes()` is called **aesthetic mapping**: `ggplot2` lets color vary from row to row and builds the legend automatically.

You can also write `aes()` directly inside a geom layer such as `geom_point(aes(color = sea))` and it works the exact same way.

=== step === concept
## Setting a Fixed Color Outside `aes()`

Now suppose you want the captain's simpler chart: every dot painted one fixed color, `"steelblue"`, with no legend. To apply a fixed color to every row, move `color = "steelblue"` **outside** `aes()`, directly inside `geom_point()`. Each `geom_*()` layer draws its own shapes and controls its own fixed appearance, rather than `ggplot()`. Run the working version below.

```r
# Set a fixed steelblue color outside aes() on every dot
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point(color = "steelblue") +
  labs(
    title = "Battery draw vs passengers",
    x = "Passengers per crossing",
    y = "Battery draw (kWh)"
  )
```

All 8 dots turn steelblue and no legend appears. This is called **setting** a fixed property. Ask one question whenever you type `color =`: *is this a column from my table, or a fixed value I picked?* Column name goes inside `aes()`; fixed value goes outside `aes()`.

=== step === quiz
## Mapping vs Setting Rule

Fill in both function names to capture the exact placement rule.

::fill-blank {"gate":true, "prompt":"Place a column name inside ___ so colors vary across rows with a legend; place a quoted color name directly inside ___ so every dot shares one fixed color.", "blanks":["aes()","geom_point()"], "bank":["aes()","geom_point()","labs()","data.frame()"], "ok":"Spot on! Column names map inside aes(), while fixed paint colors sit directly inside geom_point().", "no":"Remember: mapping a column to color uses aes(), and setting a constant color goes straight into the geom layer."}
::hint Which function stands for aesthetic mapping and reads column names?
::hint Fixed visual properties go outside aes(), directly inside the shape layer.

=== step === concept
## Why `aes(color = "steelblue")` Turns Red

Now run the exact mistake from the opening harbor story so you can see it happen with your own eyes.

```r
# Bug demo: putting a quoted color name inside aes()
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh, color = "steelblue")) +
  geom_point() +
  labs(
    title = "Why is every dot coral-red?",
    x = "Passengers per crossing",
    y = "Battery draw (kWh)"
  )
```

Three things happen in sequence when `"steelblue"` sits inside `aes()`:

1. `ggplot2` does not read `"steelblue"` as an R color name. It treats it like a constant data value, as if `ferry` had an extra column holding `"steelblue"` in all 8 rows.
2. Seeing 1 category in that hidden column, it adds a legend labeled `steelblue` (under the default legend title `colour`).
3. It assigns that single category the **first color of its default discrete palette**, which is coral-red.

Whenever a fixed color turns coral-red and prints a weird legend, check for a quoted color trapped inside `aes()`.

=== step === concept
## Side-by-Side: Mapping, Setting, and the Bug

Now that you have run all three versions, compare them side by side in one glance.

<img src="www/lesson-diagrams/The-Grammar-of-Graphics/mapping-vs-setting.svg" alt="Three-panel diagram comparing aesthetic mapping inside aes with sea values and a legend, fixed setting outside aes with steelblue dots and no legend, and the bug of putting quoted steelblue inside aes which draws coral-red dots and a steelblue legend" class="lesson-diagram">

Putting the `sea` column inside `aes()` splits the dots by group and builds a real legend, while placing `"steelblue"` outside `aes()` inside `geom_point()` paints every dot blue with no legend. Putting a quoted color name like `"steelblue"` inside `aes()` triggers the trap on the right: coral-red dots and a fake `steelblue` legend.

=== step === quiz
## Spot the Valid Fixed-Color Calls

Select every layer below that paints all 8 dots **one fixed color** with **no legend**.

::multi-select {"correct":[1,4], "gate":true, "ok":"Correct! Both geom_point(color = \"steelblue\") and geom_point(color = \"darkgreen\") set a fixed color outside aes().", "no":"Check whether color = sits inside aes(). Anything inside aes() maps data and creates a legend instead of setting a fixed color."}
- `geom_point(color = "steelblue")`
- `geom_point(aes(color = "steelblue"))`
- `geom_point(aes(color = sea))`
- `geom_point(color = "darkgreen")`
::hint Look for options that do NOT contain aes().
::hint Mapping a column like sea gives 2 colors and a legend, not 1 fixed color.

=== step === tryit
## Fix the Harbor Chart

The captain still wants every dot in fixed steelblue with no legend. Fill the `____` blank inside the shape layer so the chart sets `"steelblue"` directly instead of trapping it inside `aes()`.

```r
# Set a fixed steelblue color on every dot with no legend
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point(____) +
  labs(title = "Battery draw vs passengers", x = "Passengers", y = "Battery draw (kWh)")
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*\\baes[ \\t]*[(](?:[^)\"',]|\"[^\"]*\"|'[^']*'|,[ \\t\\n]*(?!colou?r[ \\t]*=))*,[ \\t\\n]*colou?r[ \\t]*=)(?![\\s\\S]*\\baes[ \\t]*[(][ \\t\\n]*colou?r[ \\t]*=)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:ggplot2::)?ggplot[ \\t]*[(][ \\t]*(?:data[ \\t]*=[ \\t]*)?ferry[ \\t]*,[ \\t]*(?:mapping[ \\t]*=[ \\t]*)?(?:aes[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?passengers[ \\t]*,[ \\t]*(?:y[ \\t]*=[ \\t]*)?kwh[ \\t]*[)]|aes[ \\t]*[(][ \\t]*y[ \\t]*=[ \\t]*kwh[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*passengers[ \\t]*[)])[ \\t]*[)][ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:(?:ggplot2::)?geom_point[ \\t]*[(](?!(?:[^)\"'a]|a(?!es[ \\t]*[(])|\"[^\"]*\"|'[^']*')*\\baes[ \\t]*[(])(?=[ \\t\\n]*colou?r[ \\t]*=[ \\t]*(?:\"steelblue\"|'steelblue')|(?:[^)\"',]|\"[^\"]*\"|'[^']*'|,[ \\t\\n]*(?!colou?r[ \\t]*=))*,[ \\t\\n]*colou?r[ \\t]*=[ \\t]*(?:\"steelblue\"|'steelblue'))(?:[^)\"']|\"[^\"]*\"|'[^']*')*[)](?:[ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:ggplot2::)?labs[ \\t]*[(](?:[^)\"']|\"[^\"]*\"|'[^']*')*[)])?|(?:ggplot2::)?labs[ \\t]*[(](?:[^)\"']|\"[^\"]*\"|'[^']*')*[)][ \\t]*[+][ \\t]*(?:(?:#[^\\n]*)?\\n[ \\t]*)*(?:ggplot2::)?geom_point[ \\t]*[(](?!(?:[^)\"'a]|a(?!es[ \\t]*[(])|\"[^\"]*\"|'[^']*')*\\baes[ \\t]*[(])(?=[ \\t\\n]*colou?r[ \\t]*=[ \\t]*(?:\"steelblue\"|'steelblue')|(?:[^)\"',]|\"[^\"]*\"|'[^']*'|,[ \\t\\n]*(?!colou?r[ \\t]*=))*,[ \\t\\n]*colou?r[ \\t]*=[ \\t]*(?:\"steelblue\"|'steelblue'))(?:[^)\"']|\"[^\"]*\"|'[^']*')*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Fixed! Placing color = \"steelblue\" directly inside geom_point() paints every dot blue with no legend.", "no":"Set color = \"steelblue\" directly inside geom_point() without wrapping it in aes(), and keep color out of ggplot(..., aes(...))."}
::hint Pass the color argument directly to geom_point(), using quotes around steelblue.
::hint Do not wrap color = "steelblue" in aes(); in ggplot2, British colour also works alongside color.
::solution
```r
# Fixed scatter plot with steelblue dots and no legend
suppressPackageStartupMessages(library(ggplot2))

ferry <- data.frame(
  crossing   = 1:8,
  passengers = c(12, 18, 24, 32, 38, 46, 52, 60),
  kwh        = c(24, 34, 29, 41, 35, 48, 41, 54),
  sea        = c("Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy", "Calm", "Choppy")
)

ggplot(ferry, aes(x = passengers, y = kwh)) +
  geom_point(color = "steelblue") +
  labs(title = "Battery draw vs passengers", x = "Passengers", y = "Battery draw (kWh)")
```

=== step === concept
## Putting the Pieces Together

Every chart in `ggplot2` uses this same layered mental model. Keep this compact summary handy as you add more layers later.

| Goal | What to write | Result |
|---|---|---|
| Base canvas and axes | `ggplot(ferry, aes(x = passengers, y = kwh))` | Empty grid scaled to both columns |
| Swap chart shape | `+ geom_point()`, `geom_line()`, or `geom_col()` | Dots, connected line, or bars on the same data |
| Add title and units | `+ labs(title = "...", x = "...", y = "...")` | Human-readable labels |
| Map a column to color | `aes(..., color = sea)` | One color per group plus a legend |
| Set a fixed color | `geom_point(color = "steelblue")` | Same color on every row, no legend |
| Trap to avoid | `aes(color = "steelblue")` | Coral-red dots and a fake `steelblue` legend |

One grammar solves every request from the harbor log: swap a single `geom_*()` layer to change shapes, and place columns inside `aes()` while fixed colors stay outside `aes()`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hadley Wickham (2010), [A Layered Grammar of Graphics](https://vita.had.co.nz/papers/layered-grammar.html) (original paper introducing layered chart composition).
- Hadley Wickham, Mine Cetinkaya-Rundel, and Garrett Grolemund, [R for Data Science (2e): Data Visualization](https://r4ds.hadley.nz/data-visualize.html) (worked introduction to `ggplot2` layers and aesthetic mappings).
- `ggplot2` documentation, [Function Reference](https://ggplot2.tidyverse.org/reference/) (authoritative docs for `ggplot()`, `aes()`, `geom_*()`, and `labs()`).
- `ggplot2` documentation, [Aesthetic Specifications](https://ggplot2.tidyverse.org/articles/ggplot2-specs.html) (details on mapping versus setting colors and other visual properties).

=== step === complete
## Complete

You can now build a `ggplot2` chart from its three core layers (`ggplot(data, aes(...))`, a `geom_*()` shape layer, and `labs()`) joined with `+`. You also know how to keep column mappings inside `aes()` and fixed colors outside `aes()`, avoiding the coral-red `aes(color = "steelblue")` bug.
