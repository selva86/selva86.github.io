---
title: "Advanced ggplot2 Lesson 1: Facets & Scales"
description: "Split crowded multi-group ggplot2 charts into small multiples and control axis scales, log transforms, safe zooming, and legends."
catalog_blurb: "Split crowded plots into panels and control axes, transforms, and legends."
post_type: "LESSON"
course_id: "da-ggplot2-adv"
course_title: "Advanced ggplot2"
course_lesson: "1"
course_total: "3"
course_landing: "Advanced-ggplot2-Course.html"
course_prev: ""
course_next: "Themes-Color-and-Accessibility.html"
curriculum_id: "2.5.1"
lesson_access: "free"
track: "da"
webr: true
mathjax: true
target_minutes: "14"
---

=== step === cover
## Facets & Scales

<img src="www/lesson-scenes/Facets-and-Scales-in-ggplot2.webp" alt="A bi-fold chart frame contrasting one panel where a tall emerald curve crushes two tiny amber and tan curves along the baseline against three split panels where each curve rises clearly" class="lesson-scene-img">

A regional energy team tracks daily sunlight hours and electricity output (in kWh) across three community solar arrays: **Rooftop** (14 to 48 kWh), **Schoolyard** (150 to 460 kWh), and **Valley Farm** (1,900 to 6,400 kWh).

When all three arrays sit on one chart across Summer and Winter, Valley Farm swallows the vertical axis. Schoolyard shrinks to a thin strip, Rooftop flattens onto zero, and Summer and Winter points crowd together.

How do you split tangled groups into readable panels and give every array an honest scale?

=== step === concept
## One chart, three very different scales

Start with a small inline table of 18 readings: 3 solar sites, 2 seasons (`Winter` and `Summer`), and 3 bright-sunlight levels (`3`, `5`, and `7` hours). Run the code to plot every reading on one scatter chart colored by `site`.

```r
# Build the solar dataset and plot all three arrays on one shared y-axis
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = site)) +
  geom_point(size = 2.5) +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

Valley Farm reaches `6,400` kWh, Schoolyard tops out at `460` kWh, and Rooftop peaks at just `48` kWh. Color tells you which dots belong to each site, yet it cannot rescue a crushed y-axis: Rooftop looks flat on zero whether it grows with sunlight or not.

=== step === quiz
## Quick check: how tall is Rooftop?

Before splitting the chart, predict what percentage of the 0-to-6,400 kWh range Rooftop uses on its sunniest summer day (`48` kWh out of Valley Farm's `6,400` kWh peak).

::predict {"correct":1, "gate":true, "code":"round(48 / 6400 * 100, 1)", "ok":"Right: 48 is just 0.8% of 6,400, so Rooftop occupies less than one hundredth of the chart height.", "no":"Divide 48 by 6,400 and multiply by 100: 48 is tiny compared to 6,400."}
- 0.8
- 7.2
- 15.0
::hint 64 is 1% of 6,400, and 48 is smaller than 64.
::hint Schoolyard's 460 kWh peak is the one around 7.2% (460 / 6,400 * 100).

=== step === widget
## Small multiples: one panel per group

First, look at crowding without the giant scale gap. Imagine three same-sized rooftop wings (`East`, `South`, and `West`), each producing `15` to `45` kWh across `3`, `5`, and `7` hours of sun.

In a single chart, their points overlap. Splitting one crowded plot into one mini-chart per group is called **small multiples**, and ggplot2 builds them with `facet_wrap()`. The tilde `~` reads as "split into panels by", so `facet_wrap(~ wing)` makes one panel for each wing.

Toggle between **One chart** and `facet_wrap(~wing)` to split the three panels apart so each wing's middle reading at `5` hours (`27`, `34`, and `21` kWh) stands clear. Press **Run this chart** to render the matching `ggplot2` plot, with one color per wing in **One chart** and shared axes across panels in `facet_wrap(~wing)`.

::widget facet-grid {"geom":"point","x":"sun_hours","y":"kwh","facetVar":"wing","data":[{"x":3,"y":15,"facet":"East"},{"x":5,"y":27,"facet":"East"},{"x":7,"y":45,"facet":"East"},{"x":3,"y":16,"facet":"South"},{"x":5,"y":34,"facet":"South"},{"x":7,"y":45,"facet":"South"},{"x":3,"y":15,"facet":"West"},{"x":5,"y":21,"facet":"West"},{"x":7,"y":44,"facet":"West"}]}

=== step === concept
## Splitting the three solar arrays with facet_wrap()

Now apply `facet_wrap()` back to the full `solar` data. You can pass the grouping column with `~ site` or wrap it in the helper `vars(site)` (ggplot2's helper for naming grouping columns without a tilde, also used in `facet_grid()` ahead).

Adding `ncol = 3` places all three panels in one horizontal row, and `color` switches from `site` to `season` because the panels already split `site`.

```r
# Split solar into three side-by-side panels with shared axes
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = season)) +
  geom_point(size = 2.5) +
  facet_wrap(vars(site), ncol = 3) +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

The overlap is gone, and you can immediately see Valley Farm dwarfs the others. Still, Rooftop and Schoolyard look flat along zero because `facet_wrap()` locks every panel to the **same** y-axis (`scales = "fixed"`, the default).

=== step === concept
## Fixed axes vs scales = "free_y"

When your question is "which array makes the most energy?", keep fixed axes so heights compare honestly. When your question is "does output climb with sunlight inside each array?", add `scales = "free_y"` so each panel scales its own vertical axis while keeping the x-axis shared.

<img src="www/lesson-diagrams/Facets-and-Scales-in-ggplot2/fixed-vs-free-y.svg" alt="Top row shows fixed 0 to 7,000 kWh y-axes flattening Rooftop and Schoolyard; bottom row shows scales = free_y with amber y-axis ceilings of 50, 500, and 7,000 revealing the climb inside each array" class="lesson-diagram">

```r
# Give each solar site its own y-axis while keeping sun_hours shared
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = season)) +
  geom_point(size = 2.5) +
  facet_wrap(vars(site), ncol = 3, scales = "free_y") +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

In the freed plot, all three sites climb steadily with sunlight, with `Summer` sitting above `Winter` in every panel.

Rule of thumb: with `scales = "free_y"`, always read each panel's y-axis range (bottom and top ticks) before comparing dot heights across panels.

=== step === quiz
## Check: what scales = "free_y" helps and hides

Select every true statement about adding `scales = "free_y"` to `facet_wrap(~ site)`.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on: free_y reveals within-group patterns without changing the data, and you must read each y-axis ceiling carefully.", "no":"Remember free_y only adjusts how each panel draws its vertical axis. It does not edit data or free the x-axis."}
- It reveals Rooftop's upward climb with sunlight hours.
- It multiplies Rooftop's stored kWh values in the data frame.
- It can mislead a reader who compares bar or dot heights across panels without reading the y-axis ticks.
- It lets every panel pick its own horizontal x-axis range too.
::hint Scales control how data values are drawn on an axis, never the underlying numbers in the table.
::hint free_y frees only the vertical axis; freeing both axes would use scales = "free".

=== step === tryit
## Try it: free the y-axis by site

Replace `____` with a `facet_wrap()` layer that splits `solar` by `site` and lets each site use its own vertical y-axis (`scales = "free_y"`). Both `~ site` and `vars(site)` work.

```r
# Split solar into one panel per site with independent y-axes
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = season)) +
  geom_point(size = 2.5) +
  ____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bggplot[ \\t\\n]*[(][ \\t\\n]*solar\\b)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bgeom_point[ \\t\\n]*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:ggplot2::)?facet_wrap[ \\t\\n]*[(][ \\t\\n]*(?:(?:[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?,[ \\t\\n]*)*(?:facets[ \\t\\n]*=[ \\t\\n]*)?(?:~[ \\t\\n]*site\\b|vars[ \\t\\n]*[(][ \\t\\n]*site[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*(?:[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?,[ \\t\\n]*)*scales[ \\t\\n]*=[ \\t\\n]*[\"']free_y[\"'][ \\t\\n]*(?:,[ \\t\\n]*[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?)*|(?:[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?,[ \\t\\n]*)*scales[ \\t\\n]*=[ \\t\\n]*[\"']free_y[\"'][ \\t\\n]*,[ \\t\\n]*(?:[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?,[ \\t\\n]*)*(?:facets[ \\t\\n]*=[ \\t\\n]*)?(?:~[ \\t\\n]*site\\b|vars[ \\t\\n]*[(][ \\t\\n]*site[ \\t\\n]*[)])[ \\t\\n]*(?:,[ \\t\\n]*[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?)*)[ \\t\\n]*[)])[\\s\\S]*$", "gate":true, "ok":"Nice work! Each solar array now gets its own vertical range so all three sunlight trends are clear.", "no":"Use facet_wrap() with site (as ~ site or vars(site)) and scales = \"free_y\", keeping ggplot(solar, ...) and geom_point() intact."}
::hint Start with facet_wrap(~ site, and add the scales argument separated by a comma.
::hint Write facet_wrap(~ site, scales = "free_y") or facet_wrap(vars(site), scales = "free_y").
::solution
```r
# Split solar into one panel per site with independent y-axes
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = season)) +
  geom_point(size = 2.5) +
  facet_wrap(~ site, scales = "free_y")
```

=== step === concept
## Two variables at once with facet_grid()

What if you want `Summer` and `Winter` in separate panels too? Instead of wrapping one variable into a ribbon (`facet_wrap()`), `facet_grid()` lays out a strict row-by-column matrix using `rows = vars(...)` and `cols = vars(...)`.

| Row (`site`) | `Summer` | `Winter` |
|---|---|---|
| `Rooftop` | 24 to 48 kWh | 14 to 30 kWh |
| `Schoolyard` | 240 to 460 kWh | 150 to 270 kWh |
| `Valley Farm` | 3,200 to 6,400 kWh | 1,900 to 3,500 kWh |

Notice why `site` goes in `rows`: in `facet_grid()`, panels in the same row always share one y-axis. Putting `site` in rows gives Rooftop (`14 to 48`), Schoolyard (`150 to 460`), and Valley Farm (`1,900 to 6,400`) their own row scales while keeping `Summer` and `Winter` side by side on matching axes.

```r
# Build a 3-by-2 matrix: rows = site (free y per row), cols = season
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh)) +
  geom_line() +
  geom_point(size = 2.2) +
  facet_grid(rows = vars(site), cols = vars(season), scales = "free_y") +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

In the resulting 3-by-2 grid, each site row keeps a matching y-axis so the `Summer` line sits higher than `Winter` side by side: Rooftop runs `24` to `48` kWh versus `14` to `30`, Schoolyard runs `240` to `460` versus `150` to `270`, and Valley Farm runs `3,200` to `6,400` versus `1,900` to `3,500`.

=== step === quiz
## Check: pick the right facet call

Match each chart goal on the left with the facet call that builds it cleanly.

::match {"gate":true, "prompt":"Match each goal to the best facet layer.", "pairs":[["One variable (site) on a shared y-axis for size comparisons","facet_wrap(~ site)"],["Compare Summer vs Winter inside each site on matching row scales","facet_grid(rows = vars(site), cols = vars(season), scales = \"free_y\")"],["One variable (site) where each panel fits its own vertical range","facet_wrap(~ site, scales = \"free_y\")"]], "ok":"All three matched! Use facet_wrap() for one variable, facet_grid() for two crossed variables, and free_y when within-group shape matters most.", "no":"Look at how many variables are split (one uses facet_wrap, two use facet_grid) and whether scales should stay shared or be free_y."}
::hint Two variables in a row-by-column grid call for facet_grid(rows = vars(...), cols = vars(...)).
::hint Fixed shared scales are the default when you omit the scales argument.

=== step === concept
## One shared chart for all sites: scale_y_log10()

Facets split groups apart, but sometimes you want all three arrays on **one single chart** so their upward trends sit right next to each other. A **log10 y-axis** (`scale_y_log10()`) gives every **10x jump** the exact same vertical step: `10`, `100`, `1,000`, and `10,000` sit the same distance apart.

Look what happens to `solar`: from `3` to `7` hours of Summer sun, Rooftop doubles (`24` to `48`), Schoolyard nearly doubles (`240` to `460`), and Valley Farm doubles (`3,200` to `6,400`). Using `shape = season` gives Summer and Winter distinct dot shapes.

```r
# Put all three arrays on one shared log10 y-axis
suppressPackageStartupMessages(library(ggplot2))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = site, shape = season)) +
  geom_point(size = 3) +
  scale_y_log10() +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh, log10 scale)")
```

Every array now spreads cleanly across the panel with nearly parallel upward trends. Any equal ratio (including 2x doubling) moves the exact same vertical distance on a log10 axis, so parallel upward trends mean matching percentage growth rather than matching raw kWh added. One caution: `log10(0)` is undefined, so log scales cannot plot zeros or negative numbers.

=== step === quiz
## Check: place 1,000 on a log10 axis

On a log10 vertical axis running from `10` kWh (height `0`) to `10,000` kWh (height `3`), every 10x step adds `1` unit of height. Slide to where `1,000` kWh sits.

::slider-guess {"gate":true, "min":0, "max":3, "step":0.1, "start":0.5, "answer":2, "tol":0.2, "label":"Height of 1,000 kWh on this log10 axis", "unit":" steps", "ok":"Exactly right: 10 to 100 is 1 step, 100 to 1,000 is 2 steps, and 1,000 to 10,000 is 3 steps.", "no":"Count 10x jumps starting from 10: 10 x 10 = 100 (height 1), 100 x 10 = 1,000."}
::hint On a linear axis 1,000 would sit near 0.3, right next to the bottom. A log10 axis counts factors of 10 instead.
::hint Multiply by 10 twice from 10 to reach 1,000.

=== step === concept
## Readable ticks and labels with scale_y_continuous()

Even on a linear axis, raw tick labels like `2000`, `4000`, and `6000` are harder to scan than `2,000`, `4,000`, and `6,000` (and larger totals can flip into scientific notation like `1e+04`). The `scale_y_continuous()` layer controls where ticks sit (`breaks`) and how they print (`labels`).

To polish axis ticks clearly, narrow to Valley Farm alone (`valley`, the site with four-digit outputs). Here `seq(0, 7000, by = 1000)` builds evenly spaced candidate tick positions from `0` to `7,000` every `1,000` units.

Next, `scales::label_comma()` keeps empty parentheses because it returns a formatter function for `ggplot2` to call on each tick. The `scales::` prefix tells R to find `label_comma()` inside the `scales` package.

```r
# Format Valley Farm y-axis ticks every 1,000 kWh with thousands commas
suppressPackageStartupMessages(library(ggplot2))
suppressPackageStartupMessages(library(scales))

valley <- data.frame(
  season = rep(c("Winter", "Summer"), each = 3),
  sun_hours = rep(c(3, 5, 7), 2),
  kwh = c(1900, 2700, 3500, 3200, 4800, 6400)
)

ggplot(valley, aes(sun_hours, kwh, color = season)) +
  geom_line() +
  geom_point(size = 2.5) +
  scale_y_continuous(
    breaks = seq(0, 7000, by = 1000),
    labels = scales::label_comma()
  ) +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

Inside Valley Farm's `1,900` to `6,400` kWh range, ggplot2 shows only the five comma-formatted ticks that fit inside the panel: `2,000`, `3,000`, `4,000`, `5,000`, and `6,000` (so `0`, `1,000`, and `7,000` do not appear). The same two arguments also work inside `scale_y_log10(breaks = c(10, 100, 1000, 10000), labels = scales::label_comma())` for clean powers-of-ten labels.

=== step === quiz
## Check: pick the axis formatting arguments

Fill in both argument names for `scale_y_continuous()`.

::fill-blank {"gate":true, "prompt":"To place y-axis ticks every 1,000 kWh and print 6000 as 6,000, pass ___ = seq(0, 7000, by = 1000) and ___ = scales::label_comma() inside scale_y_continuous().", "blanks":["breaks","labels"], "bank":["breaks","labels","ncol","scales"], "ok":"Exactly right: breaks chooses where ticks appear, and labels formats the text shown at each tick.", "no":"One argument picks the numeric tick positions (seq(...)), and the other controls how those numbers print (scales::label_comma())."}
::hint seq(0, 7000, by = 1000) creates the numeric tick positions, or breaks.
::hint scales::label_comma() builds formatted text labels for each tick.

=== step === concept
## Zooming safely: coord_cartesian() vs limits =

Beyond formatting tick labels, you often need to zoom in on smaller values. Suppose you build `peak_summer` from the single sunniest summer day (`sun_hours == 7`) for each array: Rooftop `48` kWh, Schoolyard `460` kWh, and Valley Farm `6,400` kWh. You want to inspect `0` to `500` kWh closely to read Rooftop beside Schoolyard.

Two tools look similar but act very differently. Using `scale_y_continuous(limits = c(0, 500))` deletes any row outside `0` to `500` before drawing, dropping Valley Farm and changing any averages or trend lines computed on the plot. Using `coord_cartesian(ylim = c(0, 500))` keeps every row and simply zooms the visible window.

<img src="www/lesson-diagrams/Facets-and-Scales-in-ggplot2/limits-vs-coord-zoom.svg" alt="Left bar chart using scale_y_continuous limits drops Valley Farm completely with a warning; right bar chart using coord_cartesian ylim keeps Valley Farm extending above the 500 kWh zoom border" class="lesson-diagram">

Watch out for the standalone `ylim(0, 500)` shortcut: it drops rows the exact same way as `scale_y_continuous(limits = c(0, 500))`, unlike the safe `ylim =` argument inside `coord_cartesian(ylim = c(0, 500))`.

=== step === concept
## Verify kept rows in R

Check that behavior directly on the three `peak_summer` readings: Rooftop (`48` kWh), Schoolyard (`460` kWh), and Valley Farm (`6,400` kWh).

In the code below, `ggplot_build(...)$data[[1]]$y` peeks at the plotted bar heights and `sum(!is.na(...))` counts how many stayed non-missing.

```r
# Compare row counts kept by limits = versus coord_cartesian()
suppressPackageStartupMessages(library(ggplot2))

peak_summer <- data.frame(
  site = c("Rooftop", "Schoolyard", "Valley Farm"),
  kwh = c(48, 460, 6400)
)

p_limits <- ggplot(peak_summer, aes(site, kwh)) +
  geom_col() +
  scale_y_continuous(limits = c(0, 500))

p_coord <- ggplot(peak_summer, aes(site, kwh)) +
  geom_col() +
  coord_cartesian(ylim = c(0, 500))

cat("Rows kept (limits):", sum(!is.na(ggplot_build(p_limits)$data[[1]]$y)), "\n")
#> Rows kept (limits): 2
cat("Rows kept (coord_cartesian):", sum(!is.na(ggplot_build(p_coord)$data[[1]]$y)), "\n")
#> Rows kept (coord_cartesian): 3
p_coord
```

The printed counts show `2` rows kept for `limits =` (because Valley Farm is dropped) versus `3` rows kept for `coord_cartesian()`. Run it to see `p_coord` zoom cleanly onto `0` to `500` kWh while Valley Farm's bar stays anchored and extends past the top edge.

=== step === tryit
## Try it: zoom without dropping Valley Farm

Replace `____` so the bar chart zooms the y-axis to `0` to `500` kWh **safely**, keeping all three rows (use `coord_cartesian()` with its `ylim` argument; do not use `scale_y_continuous(limits = ...)` or standalone `ylim()`).

```r
# Zoom the y-axis from 0 to 500 kWh without dropping Valley Farm
suppressPackageStartupMessages(library(ggplot2))

peak_summer <- data.frame(
  site = c("Rooftop", "Schoolyard", "Valley Farm"),
  kwh = c(48, 460, 6400)
)

ggplot(peak_summer, aes(site, kwh)) +
  geom_col() +
  ____
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bggplot[ \\t\\n]*[(][ \\t\\n]*peak_summer\\b)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bgeom_col[ \\t\\n]*[(])(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\blimits[ \\t\\n]*=)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bylim[ \\t\\n]*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:ggplot2::)?coord_cartesian[ \\t\\n]*[(][ \\t\\n]*(?:[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?,[ \\t\\n]*)*ylim[ \\t\\n]*=[ \\t\\n]*c[ \\t\\n]*[(][ \\t\\n]*(?:0|0L|0\\.0+)[ \\t\\n]*,[ \\t\\n]*(?:500|500L|500\\.0+)[ \\t\\n]*[)][ \\t\\n]*(?:,[ \\t\\n]*[^(),# \\t\\n][^(),#]*(?:[(][^()]*[)][ \\t\\n]*)?)*[ \\t\\n]*[)])[\\s\\S]*$", "gate":true, "ok":"Well done! coord_cartesian(ylim = c(0, 500)) zooms the view while keeping Valley Farm in the plot data.", "no":"Use coord_cartesian(ylim = c(0, 500)) instead of scale_y_continuous(limits = ...) or standalone ylim(...), keeping ggplot(peak_summer, ...) and geom_col()."}
::hint Remember scale_y_continuous(limits = ...) and standalone ylim() drop rows outside the range. Reach for coord_cartesian().
::hint Pass ylim = c(0, 500) inside coord_cartesian().
::solution
```r
# Zoom the y-axis from 0 to 500 kWh without dropping Valley Farm
suppressPackageStartupMessages(library(ggplot2))

peak_summer <- data.frame(
  site = c("Rooftop", "Schoolyard", "Valley Farm"),
  kwh = c(48, 460, 6400)
)

ggplot(peak_summer, aes(site, kwh)) +
  geom_col() +
  coord_cartesian(ylim = c(0, 500))
```

=== step === concept
## Tidying legends with guides()

With panels, scale transforms, and safe zooming in place, one last piece of clutter remains on the full `solar` chart: duplicate legends.

If you bring `color = site` back onto the faceted `solar` plot alongside `shape = season`, a side legend repeating `Rooftop`, `Schoolyard`, and `Valley Farm` just duplicates the panel labels. The `guides()` layer lets you hide a redundant legend or reshape one you want to keep.

- `guides(color = "none")` removes the color legend while keeping the colors on the chart.
- `guides(shape = guide_legend(title = "Season", nrow = 1))` customizes a category legend using `guide_legend()`, changing its title and arranging items across one row. (If you only want to rename a title, `labs(shape = "Season")` works too.)

```r
# Hide the redundant site legend and tidy the season legend
suppressPackageStartupMessages(library(ggplot2))
suppressPackageStartupMessages(library(scales))

solar <- data.frame(
  site = rep(c("Rooftop", "Schoolyard", "Valley Farm"), each = 6),
  season = rep(rep(c("Winter", "Summer"), each = 3), 3),
  sun_hours = rep(c(3, 5, 7), 6),
  kwh = c(
    14, 22, 30, 24, 36, 48,
    150, 210, 270, 240, 350, 460,
    1900, 2700, 3500, 3200, 4800, 6400
  )
)

ggplot(solar, aes(sun_hours, kwh, color = site, shape = season)) +
  geom_point(size = 2.8) +
  facet_wrap(vars(site), ncol = 3, scales = "free_y") +
  scale_y_continuous(labels = scales::label_comma()) +
  guides(color = "none", shape = guide_legend(title = "Season", nrow = 1)) +
  labs(x = "Bright sunlight (hours)", y = "Daily output (kWh)")
```

The duplicate `site` color legend disappears while each panel keeps its colors, the `Season` shape legend sits neatly in one row, and Valley Farm's y-axis displays comma-formatted ticks.

=== step === quiz
## Check: assemble a clean faceted chart

Put these four layers in the natural top-to-bottom order for a ggplot2 pipeline.

::reorder {"gate":true, "prompt":"Order the layers from starting plot to final legend cleanup.", "ok":"Clean pipeline: start with data and aesthetics, draw the marks, split into panels, then format axes and hide the redundant legend.", "no":"Begin with ggplot(...) before adding geometry, panels, and scale/legend layers."}
- ggplot(solar, aes(sun_hours, kwh, color = site))
- geom_point(size = 2.5)
- facet_wrap(vars(site), ncol = 3, scales = "free_y")
- scale_y_continuous(labels = scales::label_comma()) + guides(color = "none")
::hint Every ggplot2 pipeline begins with ggplot(data, aes(...)).
::hint Axis formatting and guides() finish the plot after the geometry and facets are in place.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [ggplot2: facet_wrap() reference](https://ggplot2.tidyverse.org/reference/facet_wrap.html) - wrapping a single grouping variable into panels and controlling `scales`.
- [ggplot2: facet_grid() reference](https://ggplot2.tidyverse.org/reference/facet_grid.html) - laying out a row-by-column matrix with `rows = vars(...)` and `cols = vars(...)`.
- [ggplot2: coord_cartesian() reference](https://ggplot2.tidyverse.org/reference/coord_cartesian.html) - zooming the viewport without dropping data rows.
- [ggplot2: guides() reference](https://ggplot2.tidyverse.org/reference/guides.html) - hiding redundant legends or reshaping them with `guide_legend()`.
- [scales: label_comma() reference](https://scales.r-lib.org/reference/label_comma.html) - formatting large numeric axis ticks with thousands separators.

=== step === complete
## You can split crowded plots and control every scale

You now know how to untangle multi-group plots with `facet_wrap()` and `facet_grid()`, choosing fixed axes for honest size comparisons and `scales = "free_y"` (or row-aligned `site` facets) when within-group patterns matter.

You can also spread wide-ranging values evenly with `scale_y_log10()`, format readable ticks with `scale_y_continuous()` and `scales::label_comma()`, zoom safely with `coord_cartesian()` instead of dropping rows with `limits =`, and clear duplicate legends with `guides()`.
