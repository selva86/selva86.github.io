---
title: "Hierarchical and Grouped Forecasting: Hierarchical and grouped time series"
description: "Distinguish nested hierarchical series from crossed grouped series, encode aggregations with a summing matrix S, and measure base forecast incoherence in R."
catalog_blurb: "Model nested and grouped series with S and measure forecast incoherence."
post_type: "LESSON"
curriculum_id: "5.120.1"
course_id: "ts-hierarchical"
course_title: "Hierarchical and Grouped Forecasting"
course_lesson: 1
course_total: 5
course_landing: "Hierarchical-and-Grouped-Forecasting-Course.html"
course_prev: ""
course_next: "Bottom-Up-Top-Down-and-Middle-Out.html"
lesson_access: "free"
target_minutes: "15"
mathjax: false
webr: true
---

=== step === cover
## Hierarchical and grouped time series

<img src="www/lesson-scenes/Hierarchical-and-Grouped-Time-Series.webp" alt="A tilted balance scale where four smaller coffee bean bags outweigh one larger coffee bean bag, showing store forecasts failing to match the chain total" class="lesson-scene-img">

Harbor Roast sells one-pound bags of coffee across four shops in two regions (North and South), sold both in-cafe and online. Every Friday the planner builds next week's forecast for each shop, each region, and the whole chain separately.

Monday morning the numbers clash. The four shop forecasts add up to **335 bags**, the two regional forecasts add up to **309 bags**, and the chain total forecast says **304 bags**.

Why do forecasts built from the exact same sales history fail to add up, and how do we organize those multi-level totals cleanly in R?

=== step === concept
## Strictly nested hierarchies

Before untangling those clashing forecasts, let's map how Harbor Roast's actual sales fit together.

Start with the four shops' Week 10 actual sales at Harbor Roast. **Cedar** (118 bags) and **Harbor** (79 bags) sit in the **North** region. **Maple** (55 bags) and **Pier** (55 bags) sit in the **South** region.

Because no shop sits in two regions at once, the totals nest cleanly from bottom to top: North equals `118 + 79 = 197`, South equals `55 + 55 = 110`, and Total equals `197 + 110 = 307`.

A **hierarchical time series** is a strictly nested tree where every child belongs to **exactly one** parent. Here, 1 Total, 2 regions, and 4 shops give **7 series** in all.

<img src="www/lesson-diagrams/Hierarchical-and-Grouped-Time-Series/nested-hierarchy.svg" alt="Tree diagram showing Total 307 bags splitting into North 197 bags and South 110 bags, then Cedar 118, Harbor 79, Maple 55, and Pier 55 bags" class="lesson-diagram">

=== step === quiz
## Quick check: spotting a strict hierarchy

Which structure below is a strictly nested **hierarchical** time series, where every child belongs to exactly one parent?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Every city sits inside one state, and every state sits inside one country, so nothing crosses or overlaps.", "no":"Look for the structure where each lower-level unit fits inside one and only one parent above it."}
- Country to State to City
- Sales tracked by both Region and Sales Channel (Cafe, Online)
- Sales tracked by both Shop and Day of Week (Mon to Sun)
::hint Ask yourself: can the same child appear under two different parents at the level directly above it?

=== step === concept
## When dimensions cross: grouped series

Harbor Roast also tracks the exact same 307 Week 10 bags by **Channel**: **Cafe** (walk-in bags) and **Online** (shipped bags). Notice that Channel does not live inside Region, and Region does not live inside Channel.

Both regions sell in Cafe and Online. That creates four bottom combinations: `North_Cafe` (83), `North_Online` (114), `South_Cafe` (61), and `South_Online` (49).

A **grouped time series** forms when two or more dimensions **cross** each other instead of nesting. Add the same four cells by Region (North `83 + 114 = 197`, South `61 + 49 = 110`) or by Channel (`Cafe = 83 + 61 = 144`, `Online = 114 + 49 = 163`).

Both directions reach 307 bags, giving **9 series** in all: `1 Total + 2 regions + 2 channels + 4 region-by-channel cells = 9 series`.

<img src="www/lesson-diagrams/Hierarchical-and-Grouped-Time-Series/grouped-crossing.svg" alt="A 2 by 2 grid crossing North and South regions with Cafe and Online channels, with arrows pointing right to region totals 197 and 110 and down to channel totals 144 and 163, both meeting at Total 307 bags" class="lesson-diagram">

=== step === concept
## Combining nested and crossed levels

Real chains often combine both ideas at once. Harbor Roast has a nested path (**2 regions** to **4 shops**) crossed with **2 channels** (Cafe and Online), producing **8 bottom series** and **21 series** in total (`1 + 2 + 4 + 2 + 4 + 8 = 21`).

| Level | How it is formed | Series count |
|---|---|---:|
| Total | Whole chain (aggregate) | 1 |
| Region | North, South | 2 |
| Shop | Cedar, Harbor, Maple, Pier | 4 |
| Channel | Cafe, Online | 2 |
| Region by Channel | 2 regions x 2 channels | 4 |
| Shop by Channel | 4 shops x 2 channels | 8 |

=== step === quiz
## Quick check: matching structures to labels

Match each Harbor Roast tracking setup to the label that describes it best.

::match {"gate":true, "prompt":"Match each description on the left with its matching structural role.", "pairs":[["Region to Shop","Strictly nested hierarchy"],["Region by Cafe/Online","Crossed grouped structure"],["Weekly bags at Cedar only","Bottom-level series"],["Weekly bags across Harbor Roast","Top-level aggregate"]], "ok":"Spot on! Regions and shops nest one inside another, while regions and channels cross to form a grouped table.", "no":"Check whether items nest strictly inside one parent, cross across two axes, sit at the finest grain, or sum everything."}
::hint A nested path uses one parent per child; a crossed table slices the same units along two separate axes.

=== step === concept
## Storing bottom series in a matrix

Typing separate vectors for every total quickly gets error-prone when weeks pile up. A cleaner habit is to store only the **bottom-level series** as rows in a matrix and derive every total from them.

Below, we store 10 weeks of bag sales for Harbor Roast's four shops inside `B_hier` (`rbind()` stacks vectors as rows), then call `colSums()` (which adds down each column) to recover the chain total for every week. Check the last number: Week 10 equals `307`.

```r
# Build the 4 bottom-level shop series and check weekly chain totals
cedar  <- c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118)
harbor <- c(82, 80, 79, 81, 78, 80, 79, 82, 80, 79)
maple  <- c(45, 44, 47, 46, 48, 49, 51, 52, 54, 55)
pier   <- c(75, 73, 70, 68, 65, 62, 60, 58, 56, 55)
B_hier <- rbind(Cedar = cedar, Harbor = harbor, Maple = maple, Pier = pier)
colSums(B_hier)
#>  [1] 220 219 223 229 233 243 254 271 286 307
```

Chain sales start at **220** bags in Week 1, dip slightly to 219 in Week 2, then climb steadily to **307** bags in Week 10. Storing just the four bottom shop rows in `B_hier` lets R compute every week's chain total in one call.

=== step === quiz
## Quick check: matrix shape and colSums

Fill in the three blanks describing the `B_hier` matrix you just built.

::fill-blank {"gate":true, "prompt":"The matrix B_hier has ___ rows (one per shop) and 10 columns (one per week). Calling ___ adds down each column and returns ___ bags for Week 10.", "blanks":["4","colSums(B_hier)","307"], "bank":["4","7","10","colSums(B_hier)","rowSums(B_hier)","307","220"], "ok":"Exactly right! B_hier stores the 4 shop series as rows across 10 weekly columns, so colSums(B_hier) returns 220 in Week 1 and 307 in Week 10.", "no":"Count the shop rows in B_hier (Cedar, Harbor, Maple, Pier), pick the function that sums down columns, and check the Week 10 entry at the end."}
::hint rowSums() adds across one shop over all 10 weeks; colSums() adds down all 4 shops within each week.

=== step === concept
## Encoding every total with a summing matrix S

Calling `colSums()` only builds the top total, not `North` or `South`. Writing separate addition lines by hand breaks down fast as soon as you add shops or switch to a crossed layout.

Take the `North` row as a concrete example: North adds Cedar and Harbor, so its row `1, 1, 0, 0` multiplies the Week 10 counts `118, 79, 55, 55` (Cedar, Harbor, Maple, Pier) to give `1*118 + 1*79 + 0*55 + 0*55 = 197`.

Each bottom shop gets a row with a single `1` in its own column (and `0`s elsewhere) to keep its own count unchanged.

Stacking every row like this creates the **summing matrix** `S`, holding only `1`s and `0`s: one row per series and one column per bottom-level series. Here is a preview of three rows from Harbor Roast's 7-row nested matrix:

| Series row | Cedar (118) | Harbor (79) | Maple (55) | Pier (55) | Week 10 total |
|---|---:|---:|---:|---:|---:|
| `Total` | 1 | 1 | 1 | 1 | 307 |
| `North` | 1 | 1 | 0 | 0 | 197 |
| `Cedar` | 1 | 0 | 0 | 0 | 118 |

=== step === concept
## Multiplying S %*% b in R

Store the 4-element Week 10 bottom-level vector `b` in `b10` and the full 7-row matrix in `S_hier`, then multiply `S_hier %*% b10` with R's matrix-multiplication operator `%*%`.

```r
# Encode Region -> Store in summing matrix S_hier and compute Week 10 levels
b10 <- c(Cedar = 118, Harbor = 79, Maple = 55, Pier = 55)
S_hier <- rbind(
  Total  = c(1, 1, 1, 1),
  North  = c(1, 1, 0, 0),
  South  = c(0, 0, 1, 1),
  Cedar  = c(1, 0, 0, 0),
  Harbor = c(0, 1, 0, 0),
  Maple  = c(0, 0, 1, 0),
  Pier   = c(0, 0, 0, 1)
)
S_hier %*% b10
#>        [,1]
#> Total   307
#> North   197
#> South   110
#> Cedar   118
#> Harbor   79
#> Maple    55
#> Pier     55
```

One matrix call produces all 7 Week 10 series at once: **Total = 307**, **North = 197**, and **South = 110**, while the four bottom shop rows (**Cedar = 118**, **Harbor = 79**, **Maple = 55**, **Pier = 55**) stay unchanged.

In production R workflows, `fabletools::aggregate_key()` builds this same structure from a formula.

=== step === concept
## Summing matrix for a grouped structure

The beauty of `S` is that crossed grouped layouts use the exact same `S %*% b` step (where `b` is the bottom-level vector). You only change the rows of `S` to reflect the new totals you want.

Below, the bottom vector `b10` lists Harbor Roast's 4 Week 10 cells in **Region-first** order: `North_Cafe`, `North_Online`, `South_Cafe`, `South_Online`. Adding rows for `Cafe` (`c(1, 0, 1, 0)`) and `Online` (`c(0, 1, 0, 1)`) produces all 9 series cleanly.

```r
# Encode crossed Region x Channel in summing matrix S_grp for Week 10
b10 <- c(North_Cafe = 83, North_Online = 114, South_Cafe = 61, South_Online = 49)
S_grp <- rbind(
  Total        = c(1, 1, 1, 1),
  North        = c(1, 1, 0, 0),
  South        = c(0, 0, 1, 1),
  Cafe         = c(1, 0, 1, 0),
  Online       = c(0, 1, 0, 1),
  North_Cafe   = c(1, 0, 0, 0),
  North_Online = c(0, 1, 0, 0),
  South_Cafe   = c(0, 0, 1, 0),
  South_Online = c(0, 0, 0, 1)
)
S_grp %*% b10
#>              [,1]
#> Total         307
#> North         197
#> South         110
#> Cafe          144
#> Online        163
#> North_Cafe     83
#> North_Online  114
#> South_Cafe     61
#> South_Online   49
```

Both groupings land on the exact same chain total: **North + South = 197 + 110 = 307** and **Cafe + Online = 144 + 163 = 307**. Only the rows of `S` changed; the multiplication step stayed identical.

=== step === tryit
## Practice: wire S when column order flips

Now the same 4 Week 10 bottom values arrive in **Channel-first** order: `North_Cafe`, `South_Cafe`, `North_Online`, `South_Online`. Notice how `South`, `Cafe`, and the four single-1 bottom rows already shifted to match that order.

Fill in the `____` vectors for `North` and `Online` inside `rbind()` so `S_grp %*% b10` recovers `North = 197` and `Online = 163`.

```r
# Complete North and Online for Channel-first column order
b10 <- c(North_Cafe = 83, South_Cafe = 61, North_Online = 114, South_Online = 49)

S_grp <- rbind(
  Total        = c(1, 1, 1, 1),
  North        = ____,
  South        = c(0, 1, 0, 1),
  Cafe         = c(1, 1, 0, 0),
  Online       = ____,
  North_Cafe   = c(1, 0, 0, 0),
  South_Cafe   = c(0, 1, 0, 0),
  North_Online = c(0, 0, 1, 0),
  South_Online = c(0, 0, 0, 1)
)

agg10 <- S_grp %*% b10
agg10
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=(?:[^\"'#\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*(?:#[^\\n]*)?(?:\\n(?:[^\"'#\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*(?:#[^\\n]*)?)*$)(?=[\\s\\S]*\\bb10\\b)(?=[\\s\\S]*\\bS_grp\\b)(?=[\\s\\S]*\\bagg10\\b)(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*S_grp[ \\t]*(?:<-|=)[ \\t]*(?:base::)?rbind\\s*[(](?=(?:(?:\\s|#[^\\n]*\\n)*(?:Total|North|South|Cafe|Online|North_Cafe|North_Online|South_Cafe|South_Online)\\s*=\\s*(?:base::)?c\\s*[(][^()#]*[)](?:\\s|#[^\\n]*\\n)*,){8}(?:\\s|#[^\\n]*\\n)*(?:Total|North|South|Cafe|Online|North_Cafe|North_Online|South_Cafe|South_Online)\\s*=\\s*(?:base::)?c\\s*[(][^()#]*[)](?:\\s|#[^\\n]*\\n)*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*Total\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*North\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*South\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*North_Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*South_Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*North_Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*\\n)*South_Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*\\n)*(?=,|[)])))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*(b10|S_grp|agg10)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*agg10[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(S_grp|b10)\\b(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*(?:North|Online)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*S_grp[ \\t]*(?:<-|=)[ \\t]*(?:base::)?rbind\\s*[(])(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*S_grp[ \\t]*(?:<-|=)[ \\t]*(?:base::)?rbind\\s*[(](?:[^()#]|#[^\\n]*\\n|[(][^()#]*[)])*[)][\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*(?:North|Online)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;[ \\t]*(?:North|Online)[ \\t]*(?:<-|=)(?![=]))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*b10[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c\\s*[(]\\s*North_Cafe\\s*=\\s*83\\s*,\\s*South_Cafe\\s*=\\s*61\\s*,\\s*North_Online\\s*=\\s*114\\s*,\\s*South_Online\\s*=\\s*49\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*agg10[ \\t]*(?:<-|=)[ \\t]*(?:S_grp\\s*%\\*%\\s*b10|[(]\\s*S_grp\\s*%\\*%\\s*b10\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! Checking column order carefully gave North = 83 + 114 = 197 and Online = 114 + 49 = 163.","no":"Match each 1 or 0 to the position in b10: (1) North_Cafe, (2) South_Cafe, (3) North_Online, (4) South_Online."}
::hint For North, pick positions 1 (North_Cafe) and 3 (North_Online): put 1 there and 0 elsewhere.
::hint For Online, pick positions 3 (North_Online) and 4 (South_Online): `c(0, 0, 1, 1)`.
::solution
```r
# Complete North and Online for Channel-first column order
b10 <- c(North_Cafe = 83, South_Cafe = 61, North_Online = 114, South_Online = 49)

S_grp <- rbind(
  Total        = c(1, 1, 1, 1),
  North        = c(1, 0, 1, 0),
  South        = c(0, 1, 0, 1),
  Cafe         = c(1, 1, 0, 0),
  Online       = c(0, 0, 1, 1),
  North_Cafe   = c(1, 0, 0, 0),
  South_Cafe   = c(0, 1, 0, 0),
  North_Online = c(0, 0, 1, 0),
  South_Online = c(0, 0, 0, 1)
)

agg10 <- S_grp %*% b10
agg10
```

=== step === widget
## Watching one shop bend upward

Now that `S` keeps a single week consistent, we are ready to extend it across all 10 weeks and forecast Week 11. Before we fit models, inspect **Cedar**'s 10-week sales below: it surged from 18 bags in Week 1 to 118 bags in Week 10, accelerating every week instead of climbing in a straight line.

Toggle between **bar** and **line** (and press Run to draw the chart) to see how sharply Cedar bends upward, unlike Harbor, which stayed flat near 78 to 82 bags every week. That curve is about to cause Monday morning's clash.

::widget chart-plotter {"data":[{"x":1,"y":18},{"x":2,"y":22},{"x":3,"y":27},{"x":4,"y":34},{"x":5,"y":42},{"x":6,"y":52},{"x":7,"y":64},{"x":8,"y":79},{"x":9,"y":96},{"x":10,"y":118}],"geoms":["bar","line"],"x":"week","y":"bags","code":{"bar":"ggplot(cedar, aes(factor(week), bags)) + geom_col()","line":"ggplot(cedar, aes(week, bags)) + geom_line() + geom_point()"}}

=== step === concept
## Build all 10 weeks at once with S_hier %*% B_hier

To forecast Week 11 for every series using all 10 weeks of history, we first need the full 7-by-10 history matrix. Each column of `B_hier` is one week, so matrix multiplication runs the exact same sums across all 10 columns simultaneously: `Y_hier <- S_hier %*% B_hier`. Below, `paste0("W", week)` creates labels W1 to W10 for the columns.

```r
# Multiply S_hier by all 10 weeks of bottom shop sales at once
week <- 1:10
B_hier <- rbind(
  Cedar  = c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118),
  Harbor = c(82, 80, 79, 81, 78, 80, 79, 82, 80, 79),
  Maple  = c(45, 44, 47, 46, 48, 49, 51, 52, 54, 55),
  Pier   = c(75, 73, 70, 68, 65, 62, 60, 58, 56, 55)
)
S_hier <- rbind(
  Total = c(1, 1, 1, 1), North = c(1, 1, 0, 0), South = c(0, 0, 1, 1),
  Cedar = c(1, 0, 0, 0), Harbor = c(0, 1, 0, 0),
  Maple = c(0, 0, 1, 0), Pier = c(0, 0, 0, 1)
)
Y_hier <- S_hier %*% B_hier
colnames(Y_hier) <- paste0("W", week)
Y_hier
#>         W1  W2  W3  W4  W5  W6  W7  W8  W9 W10
#> Total  220 219 223 229 233 243 254 271 286 307
#> North  100 102 106 115 120 132 143 161 176 197
#> South  120 117 117 114 113 111 111 110 110 110
#> Cedar   18  22  27  34  42  52  64  79  96 118
#> Harbor  82  80  79  81  78  80  79  82  80  79
#> Maple   45  44  47  46  48  49  51  52  54  55
#> Pier    75  73  70  68  65  62  60  58  56  55
```

Check the `W10` column on the right: it matches `307, 197, 110, 118, 79, 55, 55` from `S_hier %*% b10`. Every earlier week stays aligned too, from `W1` (`220 = 100 + 120`) onward.

=== step === quiz
## Quick check: shape of Y_hier

`S_hier` has 7 rows by 4 columns, and `B_hier` has 4 rows by 10 columns. What shape does `Y_hier <- S_hier %*% B_hier` produce?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! Matrix multiplication keeps the outer dimensions: 7 series rows from S_hier by 10 week columns from B_hier.", "no":"Matrix multiplication keeps the outer dimensions: 7 rows from S_hier by 10 columns from B_hier. (You can also check the printed Y_hier table on the previous slide.)"}
- 4 rows (shops) by 10 columns (weeks)
- 7 rows (all series) by 4 columns (shops)
- 7 rows (all series) by 10 columns (weeks)
::hint Match the row labels of `S_hier` (7 series) with the column labels of `B_hier` (10 weeks).

=== step === concept
## Fit a log-linear forecast on one surging shop first

With `Y_hier` holding all 10 weeks, we are ready to forecast Week 11, starting with one surging shop.

Because Cedar grows by roughly a steady percentage each week (`18 -> 22` is `+22%`, `96 -> 118` is `+23%`), taking `log(cedar)` turns that curved climb into a straight line that `lm()` can fit. Calling `exp()` converts the Week 11 prediction back from log units into bags.

Try that three-line workflow on **Cedar alone** first before repeating it across the whole matrix.

```r
# Fit a log-linear Week 11 forecast on Cedar alone
week <- 1:10
cedar <- c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118)
cedar_fit <- lm(log(cedar) ~ week)
pred_log <- predict(cedar_fit, data.frame(week = 11))
exp(pred_log)
#>        1 
#> 147.3426 
```

`exp(pred_log)` returns **147.3 bags** (147.3426 unrounded) for Cedar in Week 11. Notice the small `1` label above the value attached by `predict()`. Next, we apply that exact same three-line rule to all 7 rows of `Y_hier`.

=== step === concept
## Forecast all 7 series independently

Forecasts built one series at a time without linking the levels are called **independent (base) forecasts**. Below, we wrap those exact three lines into a small reusable helper named `fit_log`.

`function(y)` lets us pass any single row `y`, `as.numeric()` drops the `1` label that `predict()` attaches, and `apply(Y_hier, 1, fit_log)` runs `fit_log` across margin `1` (row by row).

```r
# Fit independent Week 11 log-linear base forecasts for all 7 nested series
week <- 1:10
B_hier <- rbind(
  Cedar  = c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118),
  Harbor = c(82, 80, 79, 81, 78, 80, 79, 82, 80, 79),
  Maple  = c(45, 44, 47, 46, 48, 49, 51, 52, 54, 55),
  Pier   = c(75, 73, 70, 68, 65, 62, 60, 58, 56, 55)
)
S_hier <- rbind(Total=c(1,1,1,1), North=c(1,1,0,0), South=c(0,0,1,1),
  Cedar=c(1,0,0,0), Harbor=c(0,1,0,0), Maple=c(0,0,1,0), Pier=c(0,0,0,1))
Y_hier <- S_hier %*% B_hier
fit_log <- function(y) {
  fit <- lm(log(y) ~ week)
  pred_log <- predict(fit, data.frame(week = 11))
  as.numeric(exp(pred_log))
}
base_hier <- apply(Y_hier, 1, fit_log)
round(base_hier, 1)
#>  Total  North  South  Cedar Harbor  Maple   Pier 
#>  303.5  201.5  107.3  147.3   79.5   56.1   52.3 
```

Every fit succeeds cleanly, returning **Cedar = 147.3**, **Harbor = 79.5**, **North = 201.5**, and **Total = 303.5** bags (alongside South = 107.3, Maple = 56.1, and Pier = 52.3). Notice already that `147.3 + 79.5` does not match `201.5`.

=== step === quiz
## Predict the sum of the four shops

Look at the four shop base forecasts shown here: Cedar (`147.3`), Harbor (`79.5`), Maple (`56.1`), and Pier (`52.3`). Meanwhile, the independent chain Total forecast is `303.5`. What does the line below return?

::predict {"correct":2, "gate":true, "code":"sum(c(147.3, 79.5, 56.1, 52.3))", "ok":"Yes! The four shops sum to 335.2 bags, roughly 32 bags above the chain Total forecast of 303.5.", "no":"Add the four shop forecasts directly: 147.3 + 79.5 is already 226.8 before adding Maple and Pier."}
- 303.5 (matches the independent Total)
- 335.2 (almost 32 bags above Total)
- 308.8 (matches North plus South)
::hint Start with North shops: 147.3 + 79.5 = 226.8, then add Maple (56.1) and Pier (52.3).

=== step === concept
## Coherent vs. incoherent forecasts

::prose-only introduces coherent and incoherent notation with no visual or table

In Week 11, **North**'s two shops forecast `147.3 + 79.5 = 226.8` bags, while North's own forecast is `201.5`, leaving a miss of `226.8 - 201.5 = 25.3` bags.

In forecasting notation, a hat (written `_hat` here) marks a forecast. Here `y_hat` is the full vector of base forecasts (`base_hier`), and `b_hat` is its four bottom-level shop entries (`base_hier[4:7]`, after Total, North, and South).

Forecasts are **coherent** when `S %*% b_hat` matches `y_hat` in every row. When they fail to match, the forecasts suffer from **incoherence**.

=== step === concept
## Measuring the coherence gap

To measure how far off each row is, we subtract the base forecast from its bottom-level sum.

Across all rows of `S_hier`, the **coherence gap** vector equals `S_hier %*% b_hat - y_hat` (each row's bottom-level sum minus its independent base forecast). A positive gap means that row's bottom-level sum exceeds its base forecast.

| Aggregate row | Bottom-level sum minus base forecast | Coherence gap |
|---|---|---:|
| **Total** | `335.16 - 303.54` (unrounded) | `+31.6` |
| **North** | `226.8 - 201.5` | `+25.3` |
| **South** | `108.4 - 107.3` | `+1.1` |

Here `Total` sums all four shops (`335.2`), `North` sums Cedar `147.3` + Harbor `79.5` = `226.8` (vs. `201.5`), and `South` sums Maple `56.1` + Pier `52.3` = `108.4` (vs. `107.3`).

R subtracts the full unrounded values internally before rounding the table to one decimal (so you will see `335.2 - 303.5` print as `31.6` on the next slide).

=== step === concept
## Compute all 7 coherence gaps in R

Now compute the gap table for all 7 nested series at once. Calling `as.numeric()` turns the 1-column matrix from `%*%` into a plain vector. Setting `row.names = NULL` drops duplicate row labels so the printed table stays clean.

```r
# Compare independent base forecasts against bottom-up sums (S_hier %*% b_hat)
week <- 1:10
B_hier <- rbind(
  Cedar  = c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118),
  Harbor = c(82, 80, 79, 81, 78, 80, 79, 82, 80, 79),
  Maple  = c(45, 44, 47, 46, 48, 49, 51, 52, 54, 55),
  Pier   = c(75, 73, 70, 68, 65, 62, 60, 58, 56, 55)
)
S_hier <- rbind(Total=c(1,1,1,1), North=c(1,1,0,0), South=c(0,0,1,1),
  Cedar=c(1,0,0,0), Harbor=c(0,1,0,0), Maple=c(0,0,1,0), Pier=c(0,0,0,1))
Y_hier <- S_hier %*% B_hier
fit_log <- function(y) {
  fit <- lm(log(y) ~ week)
  as.numeric(exp(predict(fit, data.frame(week = 11))))
}
base_hier <- apply(Y_hier, 1, fit_log)
implied <- as.numeric(S_hier %*% base_hier[4:7])
data.frame(series = rownames(S_hier), base = round(base_hier, 1),
  sum_bot = round(implied, 1), gap = round(implied - base_hier, 1), row.names = NULL)
#>   series  base sum_bot  gap
#> 1  Total 303.5   335.2 31.6
#> 2  North 201.5   226.8 25.3
#> 3  South 107.3   108.4  1.1
#> 4  Cedar 147.3   147.3  0.0
#> 5 Harbor  79.5    79.5  0.0
#> 6  Maple  56.1    56.1  0.0
#> 7   Pier  52.3    52.3  0.0
```

Notice `335.2 - 303.5` prints as `31.6` rather than `31.7` because R subtracts the full unrounded values (`335.16 - 303.54`) before rounding, and all four bottom shop rows show `0.0` because each shop equals itself. That is the exact Monday-morning clash: 335 bags across shops, 309 across North plus South (`201.5 + 107.3`), and 304 at the chain total!

=== step === quiz
## Estimate the coherence gap at North

In Week 11, the independent base forecasts are `Cedar = 147.3`, `Harbor = 79.5`, and `North = 201.5` bags. Slide to the coherence gap at **North** (`Cedar + Harbor - North`).

::slider-guess {"gate":true, "min":0, "max":40, "step":0.5, "start":10, "answer":25.3, "tol":1.5, "label":"Estimated coherence gap at North (bags)", "unit":" bags", "ok":"Right on target! Cedar and Harbor sum to 226.8 bags, which is 25.3 bags higher than North's independent forecast of 201.5.", "no":"First add Cedar (147.3) and Harbor (79.5) to get 226.8, then subtract North (201.5)."}
::hint Compute 147.3 + 79.5 first (226.8), then take away 201.5.

=== step === concept
## Check plain straight-line lm(y ~ week)

We ran the exact same `lm(log(y) ~ week)` formula on every row of `Y_hier`, yet North missed by **25.3 bags** while South missed by only **1.1 bags**. Before assuming any identical formula causes incoherence, test plain straight-line `lm(y ~ week)` with no `log()` on every row.

Below, `unname()` drops the `"Total"` label so the printed output stays clean.

```r
# Check plain straight-line OLS across the same 10 weeks (exact additivity)
week <- 1:10
B_hier <- rbind(
  Cedar  = c(18, 22, 27, 34, 42, 52, 64, 79, 96, 118),
  Harbor = c(82, 80, 79, 81, 78, 80, 79, 82, 80, 79),
  Maple  = c(45, 44, 47, 46, 48, 49, 51, 52, 54, 55),
  Pier   = c(75, 73, 70, 68, 65, 62, 60, 58, 56, 55)
)
S_hier <- rbind(Total=c(1,1,1,1), North=c(1,1,0,0), South=c(0,0,1,1),
  Cedar=c(1,0,0,0), Harbor=c(0,1,0,0), Maple=c(0,0,1,0), Pier=c(0,0,0,1))
Y_hier <- S_hier %*% B_hier
fit_lin <- function(y) {
  fit <- lm(y ~ week)
  as.numeric(predict(fit, data.frame(week = 11)))
}
lin_fc <- apply(Y_hier, 1, fit_lin)
c(sum_stores = round(sum(lin_fc[4:7]), 2), total_fc = round(unname(lin_fc["Total"]), 2),
  gap = round(sum(lin_fc[4:7]) - unname(lin_fc["Total"]), 2))
#> sum_stores   total_fc        gap 
#>     301.07     301.07       0.00 
```

The four shops sum to **301.07**, matching Total (**301.07**) with **gap = 0.00**.

When every series uses ordinary least squares (OLS) via `lm()` on the exact same `week` predictor, the forecasts are strictly additive. Because each aggregate equals the sum of its shops every week and OLS fits linearly in `y`, the individual intercepts and slopes add up directly across rows.

=== step === concept
## Why log() broke North by 25.3 bags

Plain straight-line `lm()` left a 0.00 gap, which points straight at `log()`. Look at what happens inside **North**, where fast-growing Cedar (~`23%`/wk) sits beside flat Harbor (~`0%`/wk):

- **W1 to W2:** Cedar is just `18%` of North (`18/100`), so North grows `100 -> 102` (`+2%`).
- **W9 to W10:** Cedar reaches `60%` of North (`118/197`), so North grows `176 -> 197` (`+11.9%`).

Fitting one constant percentage rate across Weeks 1 to 10 underweights that faster late-week pace, leaving North **25.3 bags** below Cedar and Harbor combined. Under `lm(log(y) ~ week)`, a region's coherence gap tracks how sharply its weekly percentage growth shifts over the 10 weeks.

=== step === quiz
## Quick check: why South's gap is so small

Unlike North, **South** pairs two slow-moving shops: Maple (`+2.5%`/wk, `45 -> 55`) and Pier (`-3.6%`/wk, `75 -> 55`), keeping South's weekly growth inside a narrow `-2.6%` to `0%` band all 10 weeks. You already saw South's coherence gap is only `1.1` bags next to North's `25.3` bags. Why is South's gap so much smaller?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Because South's weekly percentage growth barely shifts over the 10 weeks, one constant-percentage curve fits South almost as well as summing Maple and Pier separately.", "no":"Compare how much each region's weekly growth rate shifts: North swings from +2% to +11.9%, while South stays inside a narrow -2.6% to 0% band."}
- Because South's weekly percentage growth barely shifts over the 10 weeks.
- Because South has lower total weekly sales than North.
- Because positive and negative shop growth rates always cancel out to zero gap.
::hint A constant-percentage curve struggles most when a region's percentage growth rate changes sharply from week to week.

=== step === concept
## Comparing North and South side by side

Putting both regions side by side shows why South's gap is only **1.1 bags**: its total steps gently from `120 -> 117 -> 117 -> 114` down to flat `110 -> 110`, so one constant percentage rate fits South almost as well as fitting Maple and Pier separately.

| Region | Shop growth rates | Regional weekly % growth | Total shift (W1 to W10) | Coherence gap |
|---|---|---|---|---:|
| **North** | Cedar ~`23%`/wk, Harbor ~`0%`/wk | `+2%` (W1 to W2) to `+11.9%` (W9 to W10) | `100` to `197` | **25.3 bags** |
| **South** | Maple `+2.5%`/wk, Pier `-3.6%`/wk | Between `-2.6%` and `0%` a week | `120` to `110` | **1.1 bags** |

=== step === concept
## Why nonlinearity breaks additivity

::prose-only states the core nonlinearity takeaway and real-world causes without a chart or table

Because `log()` and `exp()` are nonlinear, fitting one constant percentage rate to a sum does not equal adding separate constant-percentage fits. Running the same formula on every row cannot keep totals aligned when `log()` and `exp()` curve the relationship.

In everyday forecasting, incoherence also appears when teams use different model families, seasonal adjustments, or rounding at different levels.

=== step === quiz
## Quick check: why linear OLS stayed coherent

Harbor Roast ran the exact same model formula on every row of `Y_hier`. Why did `lm(log(y) ~ week)` leave a 25.3-bag gap at North while plain `lm(y ~ week)` left a 0.00 gap?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! log() and exp() are nonlinear, so fitting one constant percentage rate to North does not equal adding Cedar and Harbor separately.", "no":"Compare what changed between the two runs: both used the exact same week predictor on every row, and only plain lm(y ~ week) stayed additive."}
- Plain `lm(y ~ week)` ignores Week 10, while `lm(log(y) ~ week)` uses all 10 weeks.
- `log()` and `exp()` are nonlinear, and North's weekly growth rate changes sharply as Cedar overtakes Harbor.
- Running the same formula on every row guarantees a 0.00 gap only when every shop has the exact same sales level.
::hint Notice South ran `lm(log(y) ~ week)` too, yet its gap was only 1.1 bags because its growth rate barely moved.

=== step === concept
## The 9 grouped base forecasts

So far we measured incoherence inside the nested Region-to-Shop tree. Here are the results from running that exact same Week 11 log-linear setup on Harbor Roast's crossed `Region x Channel` layout to see what happens when two different aggregate totals compete.

The numbers below come from fitting `lm(log(y) ~ week)` separately to Harbor Roast's full 10-week `Region x Channel` history (not printed here), where `North_Online` grew fastest.

| Series | Level | Week 11 forecast (bags) |
|---|---|---:|
| `Total` | Top aggregate | 303.54 |
| `North` | Region | 201.54 |
| `South` | Region | 107.29 |
| `Cafe` | Channel | 141.71 |
| `Online` | Channel | 182.32 |
| `North_Cafe` | Bottom cell | 83.60 |
| `North_Online` | Bottom cell | 146.65 |
| `South_Cafe` | Bottom cell | 58.79 |
| `South_Online` | Bottom cell | 50.98 |

=== step === concept
## Double incoherence: four conflicting totals

Adding those 9 grouped forecasts in each natural direction produces four conflicting Week 11 chain totals.

| Way to total Week 11 | Formula | Bags |
|---|---|---:|
| Independent Total | `Total = 303.54` | 303.5 |
| By Region | `North + South = 201.54 + 107.29` | 308.8 |
| By Channel | `Cafe + Online = 141.71 + 182.32` | 324.0 |
| Four bottom cells | `83.60 + 146.65 + 58.79 + 50.98` | 340.0 |

Neither the region totals (`308.8`) nor the channel totals (`324.0`) agree with each other, with `Total` (`303.5`), or with the four bottom cells (`340.02`, rounded to `340.0`).

Notice that the 4-cell split sums to `340.0` rather than the 4-shop sum of `335.2`. The main driver is `North_Online`, forecast to jump from Week 10's `114` to `146.65` (`+28.6%`), faster than Cedar's Week 10 `118` to `147.3` (`+24.9%`).

Next, use `S_grp` in R to compute the exact coherence gap across all 9 rows at once.

=== step === tryit
## Practice: measure the grouped coherence gap

Here is the crossed `Region x Channel` summing matrix `S_grp` (Region-first order) alongside the 9 independent Week 11 log-linear base forecasts in `base_grp`.

Fill in the two `____` lines below:
- Compute `implied_grp` by multiplying `S_grp` by the 4 bottom forecasts (`base_grp[6:9]`), wrapped in `as.numeric()` so it subtracts cleanly from `base_grp`.
- Compute `gap_grp` by subtracting `base_grp` from `implied_grp`.

A positive gap means the bottom-level sum exceeds the independent base forecast.

```r
# Compute the bottom-up implied sums and coherence gap for Region x Channel
S_grp <- rbind(
  Total = c(1, 1, 1, 1), North = c(1, 1, 0, 0), South = c(0, 0, 1, 1),
  Cafe  = c(1, 0, 1, 0), Online = c(0, 1, 0, 1),
  North_Cafe = c(1, 0, 0, 0), North_Online = c(0, 1, 0, 0),
  South_Cafe = c(0, 0, 1, 0), South_Online = c(0, 0, 0, 1)
)
base_grp <- c(
  Total = 303.54, North = 201.54, South = 107.29,
  Cafe = 141.71, Online = 182.32,
  North_Cafe = 83.60, North_Online = 146.65,
  South_Cafe = 58.79, South_Online = 50.98
)

implied_grp <- ____
gap_grp <- ____
round(gap_grp, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=(?:[^\"'#\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*(?:#[^\\n]*)?(?:\\n(?:[^\"'#\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*(?:#[^\\n]*)?)*$)(?=[\\s\\S]*\\bS_grp\\b)(?=[\\s\\S]*\\bbase_grp\\b)(?=[\\s\\S]*\\bimplied_grp\\b)(?=[\\s\\S]*\\bgap_grp\\b)(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*S_grp[ \\t]*(?:<-|=)[ \\t]*(?:base::)?rbind\\s*[(](?=(?:(?:\\s|#[^\\n]*)*(?:Total|North|South|Cafe|Online|(?:North|South)_(?:Cafe|Online))\\s*=\\s*(?:base::)?c\\s*[(][^()#]*[)](?:\\s|#[^\\n]*)*,){8}(?:\\s|#[^\\n]*)*(?:Total|North|South|Cafe|Online|(?:North|South)_(?:Cafe|Online))\\s*=\\s*(?:base::)?c\\s*[(][^()#]*[)](?:\\s|#[^\\n]*)*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*Total\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*North\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*South\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*North_Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*North_Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*South_Cafe\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)]))(?=(?:|(?:[^()#]|#[^\\n]*|[(][^()#]*[)])*,)(?:\\s|#[^\\n]*)*South_Online\\s*=\\s*(?:base::)?c\\s*[(]\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:0(?:\\.0+|L)?|FALSE|F)\\s*,\\s*(?:1(?:\\.0+|L)?|TRUE|T)\\s*[)](?:\\s|#[^\\n]*)*(?=,|[)])))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*(S_grp|base_grp|implied_grp|gap_grp)[ \\t]*(?:<-|=)(?![=])(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*implied_grp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(S_grp|base_grp)\\b(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*gap_grp[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(implied_grp|base_grp)\\b(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?)[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*base_grp[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c\\s*[(]\\s*Total\\s*=\\s*303\\.54\\s*,\\s*North\\s*=\\s*201\\.54\\s*,\\s*South\\s*=\\s*107\\.29\\s*,\\s*Cafe\\s*=\\s*141\\.71\\s*,\\s*Online\\s*=\\s*182\\.32\\s*,\\s*North_Cafe\\s*=\\s*83\\.60?\\s*,\\s*North_Online\\s*=\\s*146\\.65\\s*,\\s*South_Cafe\\s*=\\s*58\\.79\\s*,\\s*South_Online\\s*=\\s*50\\.98\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*implied_grp[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*)?(?:[(]\\s*)?S_grp\\s*%\\*%\\s*(?:base_grp\\s*\\x5B\\s*(?:6L?\\s*:\\s*9L?|-\\s*1L?\\s*:\\s*-\\s*5L?|-\\s*(?:[(]\\s*1L?\\s*:\\s*5L?\\s*[)]|(?:base::)?c\\s*[(]\\s*(?:1L?\\s*:\\s*5L?|1L?\\s*,\\s*2L?\\s*,\\s*3L?\\s*,\\s*4L?\\s*,\\s*5L?)\\s*[)])|6L?\\s*:\\s*(?:base::)?length\\s*[(]\\s*base_grp\\s*[)]|(?:base::)?c\\s*[(]\\s*(?:6L?\\s*:\\s*9L?|6L?\\s*,\\s*7L?\\s*,\\s*8L?\\s*,\\s*9L?|(?:\"North_Cafe\"|'North_Cafe')\\s*,\\s*(?:\"North_Online\"|'North_Online')\\s*,\\s*(?:\"South_Cafe\"|'South_Cafe')\\s*,\\s*(?:\"South_Online\"|'South_Online'))\\s*[)])\\s*\\x5D|(?:utils::)?tail\\s*[(]\\s*(?:x\\s*=\\s*)?base_grp\\s*,\\s*(?:n\\s*=\\s*)?4L?\\s*[)]))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*implied_grp[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*(?:[(]\\s*S_grp\\s*%\\*%\\s*(?:base_grp\\s*\\x5B[^\\x5D]+\\x5D|(?:utils::)?tail\\s*[(][^)]+[)])\\s*[)](?:\\s*\\x5B\\s*,\\s*1L?\\s*\\x5D)?|S_grp\\s*%\\*%\\s*(?:base_grp\\s*\\x5B[^\\x5D]+\\x5D|(?:utils::)?tail\\s*[(][^)]+[)]))\\s*[)]|(?:[(]\\s*S_grp\\s*%\\*%\\s*(?:base_grp\\s*\\x5B[^\\x5D]+\\x5D|(?:utils::)?tail\\s*[(][^)]+[)])\\s*[)](?:\\s*\\x5B\\s*,\\s*1L?\\s*\\x5D)?|S_grp\\s*%\\*%\\s*(?:base_grp\\s*\\x5B[^\\x5D]+\\x5D|(?:utils::)?tail\\s*[(][^)]+[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:^|[\\s\\S]*\\n)(?:(?:[^#\"'\\n]|\"[^\"\\n]*\"|'[^'\\n]*')*;)?[ \\t]*gap_grp[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*)?[(]\\s*(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*implied_grp\\s*[)]|implied_grp)\\s*-\\s*(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*base_grp\\s*[)]|base_grp)\\s*[)]|(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*implied_grp\\s*[)]|implied_grp)\\s*-\\s*(?:(?:base::)?(?:c|as\\.(?:numeric|double|vector)|drop|unname)\\s*[(]\\s*base_grp\\s*[)]|base_grp))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Exact match! Total misses by 36.5 bags, North by 28.7, and Online by 15.3, while all four bottom cells sit at 0.0.","no":"Use R matrix multiplication on S_grp and base_grp[6:9], then subtract base_grp from implied_grp (implied_grp - base_grp)."}
::hint Wrap the product with `as.numeric(S_grp %*% base_grp[6:9])` so `implied_grp` matches the named vector cleanly.
::hint On the second line, write `gap_grp <- implied_grp - base_grp`.
::solution
```r
# Compute the bottom-up implied sums and coherence gap for Region x Channel
S_grp <- rbind(
  Total = c(1, 1, 1, 1), North = c(1, 1, 0, 0), South = c(0, 0, 1, 1),
  Cafe  = c(1, 0, 1, 0), Online = c(0, 1, 0, 1),
  North_Cafe = c(1, 0, 0, 0), North_Online = c(0, 1, 0, 0),
  South_Cafe = c(0, 0, 1, 0), South_Online = c(0, 0, 0, 1)
)
base_grp <- c(
  Total = 303.54, North = 201.54, South = 107.29,
  Cafe = 141.71, Online = 182.32,
  North_Cafe = 83.60, North_Online = 146.65,
  South_Cafe = 58.79, South_Online = 50.98
)

implied_grp <- as.numeric(S_grp %*% base_grp[6:9])
gap_grp <- implied_grp - base_grp
round(gap_grp, 1)
```

=== step === quiz
## Final check: select all true statements

Select every statement that is **true** about hierarchical and grouped time series.

::multi-select {"correct":[1,3], "gate":true, "ok":"Great job! Crossed dimensions create grouped structures, and S times b produces every level at once; identical nonlinear models and crossed base sums still disagree.", "no":"Re-check Harbor Roast's log-linear example (same formula, 31.6-bag gap) and the crossed Region and Channel totals (324.0 vs 308.8)."}
- Crossing Channel with Region creates a grouped structure, not a strictly nested hierarchy.
- Using the exact same model formula on every series always guarantees coherent forecasts.
- Multiplying the summing matrix S by the bottom vector produces all aggregate and bottom rows in one step.
- In Harbor Roast's grouped base forecasts, Cafe plus Online are guaranteed to equal North plus South.
::hint Remember what happened when every row ran `lm(log(y) ~ week)`: did the gap stay zero?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., & Athanasopoulos, G. (2021). [Forecasting: Principles and Practice (3rd ed.), Chapter 11: Forecasting hierarchical and grouped time series](https://otexts.com/fpp3/hierarchical.html).
- Hyndman, R. J., & Athanasopoulos, G. (2021). [Section 11.1: Hierarchical and grouped time series](https://otexts.com/fpp3/hts.html).
- Tidyverts team. [fabletools aggregate_key() documentation](https://fabletools.tidyverts.org/reference/aggregate_key.html).
- R Core Team. [lm(): Fitting Linear Models](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html).

=== step === complete
## Wrapping up

You can now tell a strictly nested hierarchy (one parent per child) apart from a crossed grouped structure (two dimensions slicing the same bottom units).

You can also encode either layout as a `0`/`1` summing matrix `S`, multiply `S %*% b` to build every level in base R, and compute `S %*% b_hat - y_hat` to expose the exact coherence gap across independent base forecasts.

In the next lesson, **Bottom-Up, Top-Down, and Middle-Out**, you will turn these incoherent base forecasts into one consistent set of numbers using simple reconciliation rules.
