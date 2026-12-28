---
title: "ANOVA and Multiple Comparisons Lesson 1: One-Way ANOVA"
description: "Why running many pairwise t-tests inflates false alarms, how between-group and within-group variance form the F-ratio, and how to read a one-way aov() table in R."
post_type: "LESSON"
curriculum_id: "4.50.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-anova"
course_title: "ANOVA and Multiple Comparisons"
course_lesson: "1"
course_total: "8"
course_landing: "ANOVA-and-Multiple-Comparisons-Course.html"
course_prev: ""
course_next: "Two-Factors-and-Their-Combined-Effect.html"
target_minutes: "12"
catalog_blurb: "Compare several group means with one F-test without inflating false alarms"
---

=== step === cover
## One-Way ANOVA

<img src="www/lesson-scenes/Comparing-Several-Groups-at-Once.webp" alt="Four sealed cardboard shipping boxes representing packing stations, three kraft tan and one ochre amber, connected by six dashed double-headed comparison arcs" class="lesson-scene-img">

Imagine you manage a fulfillment warehouse with four packing stations: North, East, West, and South. You time four identical orders at each station to check whether they all run at the same true speed, or whether at least one station is genuinely lagging behind.

The tempting shortcut is to run a separate `t.test()` on every pair of stations. With four stations there are six pairs, and giving each pair a 5% false-alarm threshold quietly pushes your false-alarm chance to roughly 18% instead of 5%.

How do you test whether all four station averages match in a single check, without inflating your false-alarm rate?

=== step === concept
## Counting Pairs Across Groups

<img src="www/lesson-diagrams/Comparing-Several-Groups-at-Once/pairwise-web.svg" alt="Side-by-side comparison showing six dashed pairwise t-tests across four stations raising the false-alarm risk, versus one unified one-way ANOVA F-test holding the false-alarm rate at 5 percent" class="lesson-diagram">

Count the pairs as you add stations:

- **2 stations:** 1 pair.
- **3 stations:** 3 pairs.
- **4 stations:** 6 pairs, because each station pairs with the other 3 (`4 * 3 = 12` ordered pairings).

We divide by 2 so North-vs-East and East-vs-North are only counted once, giving `k * (k - 1) / 2` pairs in general for `k` groups.

=== step === quiz
## Quick Check: Counting Pairs

::slider-guess {"gate":true, "min":2, "max":20, "step":1, "start":6, "answer":10, "tol":0, "label":"If a warehouse grows to 5 packing stations, how many pairwise t-tests compare every pair?", "unit":" pairs", "ok":"Exact match. With k = 5 stations, 5 x 4 / 2 = 10 separate pairwise tests.", "no":"Use k x (k - 1) / 2 with k = 5: each of the 5 stations pairs with 4 others, and dividing by 2 avoids double-counting."}
::hint Start from 4 stations (6 pairs). Adding a 5th station adds 4 new pairs, one with each existing station.

=== step === concept
## How Pairwise Tests Inflate False Alarms

Back to our 4 stations (6 pairs): suppose nothing real is happening across the stations, and you accept a 5% false-alarm chance on each test (so a 95% chance of staying quiet on any single test).

- **6 independent tests:** staying quiet on all 6 happens `0.95^6 = 0.735` (`73.5%`) of the time.
- **At least 1 false alarm:** `1 - 0.95^6 = 26.5%` of the time.

That `26.5%` assumes all 6 tests are completely independent, which is not quite true when 6 pairwise tests share the same 4 stations.

=== step === concept
## Why Shared Stations Lower 26.5% to About 18%

In our warehouse, the 6 pairwise t-tests reuse the same 4 stations. If one station draws slow orders by chance, it can trigger 3 false alarms on that single afternoon (one against each of the other 3 stations).

<img src="www/lesson-diagrams/Comparing-Several-Groups-at-Once/clustered-alarms.webp" alt="Two stacked charcoal shelves each holding three kraft-tan boxes with emerald tape: top shelf has one amber spark over every box, bottom shelf puts all three amber sparks over only the rightmost box" data-caption="Clustering three false alarms on one afternoon (bottom) leaves two clean afternoons, whereas spreading one per afternoon (top) leaves none clean." class="lesson-intuition-img">

Compare two patterns for 3 false alarms across 3 afternoons: 1 alarm on each afternoon leaves **0** alarm-free afternoons, whereas 3 alarms clustered on 1 afternoon leaves **2** alarm-free afternoons.

That clustering lowers the chance of *at least one* false alarm from `26.5%` to roughly `18%`, still nearly four times the 5% target. This growing risk across multiple tests is called **family-wise error inflation**, and next we measure that ~18% rate by simulation in R.

=== step === quiz
## Quick Check: Why the Risk Drops from 26.5% to About 18%

Six independent tests at a 5% cutoff give a 26.5% chance of at least one false alarm, yet six pairwise tests on four shared stations land closer to 18%. Why?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Because all six tests reuse the same four stations, one unlucky station tends to trigger multiple false alarms on the same afternoon, leaving more afternoons alarm-free.", "no":"Think about what happens when one unlucky station triggers 3 false alarms on the same afternoon instead of spreading those 3 alarms across 3 separate afternoons."}
- One unlucky station clusters multiple false alarms onto the same afternoon, leaving more afternoons alarm-free
- Sharing stations cuts the false-alarm rate of each individual pair down to 1%
- Pairwise tests only run on half of the six pairs
::hint Remember the 3-afternoon contrast: 3 alarms on 1 afternoon leaves 2 afternoons clean, whereas 1 alarm on each afternoon leaves 0 clean.

=== step === concept
## Simulate One Equal-Speed Afternoon

To measure that ~18% false-alarm rate in R, start by simulating one afternoon where all four stations share the exact same true speed: a mean of 50 seconds and a standard deviation (sd) of 3 seconds.

- `set.seed(42)` locks in repeatable random draws so you see the exact same numbers every run.
- `rep(..., each = 4)` repeats each station label 4 times (`factor()` marks them as groups), and `rnorm(16, mean = 50, sd = 3)` draws 16 random order times around that single 50-second mean.

```r
# Simulate 16 orders where all four stations share the exact same 50 s mean
set.seed(42)
grp <- factor(rep(c("North", "East", "West", "South"), each = 4))
secs <- rnorm(16, mean = 50, sd = 3)

round(secs, 1)
#>  [1] 54.1 48.3 51.1 51.9 51.2 49.7 54.5 49.7 56.1 49.8 53.9 56.9 45.8 49.2 49.6
#> [16] 51.9
```

All 16 simulated order times come from the exact same 50 s true mean, yet random noise alone scattered them from `45.8` to `56.9` seconds.

=== step === concept
## Run Six Pairwise Tests on That Afternoon

Now rebuild that exact same afternoon and run all 6 unadjusted pairwise t-tests in one call:

- `pairwise.t.test(secs, grp, p.adjust.method = "none", pool.sd = TRUE)$p.value` compares every pair of stations with no multiple-test adjustment and returns their p-values in a triangular grid (with `NA` blanks).
- `pool.sd = TRUE` combines the order-to-order spread inside each station into one shared standard deviation, assuming all four stations have roughly similar scatter (a check we revisit later).

```r
# Run all six unadjusted pairwise t-tests on that same simulated afternoon
set.seed(42)
grp <- factor(rep(c("North", "East", "West", "South"), each = 4))
secs <- rnorm(16, mean = 50, sd = 3)

pvals <- pairwise.t.test(secs, grp, p.adjust.method = "none", pool.sd = TRUE)$p.value
pvals
#>            East     North      South
#> North 0.9722620        NA         NA
#> South 0.2639377 0.2504972         NA
#> West  0.1448509 0.1534222 0.01821577
```

Look at the bottom-right entry: pure chance fooled the pairwise grid. `West` vs `South` dropped to `0.0182` (below `0.05`), raising a false alarm even though all four true means are `50`.

=== step === quiz
## Check: Spot the False Alarm

In that simulated afternoon where all four stations share the exact same true mean of 50 s, which pair triggered a false alarm below 0.05?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. West vs South dropped to 0.018 (below 0.05) from pure random noise, even though every true mean is 50 s.", "no":"Look for the only p-value in the grid that fell below the 0.05 false-alarm threshold."}
- East vs North (0.972)
- West vs South (0.018)
- North vs South (0.250)
::hint Compare each p-value against 0.05: smaller than 0.05 triggers an alarm.

=== step === concept
## Same Afternoon, One Combined ANOVA Test

Now run a single **one-way Analysis of Variance (ANOVA)** on that exact same simulated afternoon, where "one-way" means comparing groups across one factor (station).

`aov(secs ~ grp)` fits the combined test (checking whether all four true means match or at least one differs), reading `~` as `secs` grouped by `grp`, and `summary()` prints the two-row ANOVA table.

Ignore the left columns for a moment; we build each of them, including `F`, from scratch after this simulation. Look only at row 1 (`grp`) under the rightmost **p-value** column, `Pr(>F)`. That number is the chance of seeing an `F`-value at least this large if all true means matched:

```r
# Test the exact same simulated afternoon with one combined ANOVA
set.seed(42)
grp <- factor(rep(c("North", "East", "West", "South"), each = 4))
secs <- rnorm(16, mean = 50, sd = 3)

fit <- aov(secs ~ grp)
summary(fit)
#>             Df Sum Sq Mean Sq F value Pr(>F)
#> grp          3  51.12  17.038   2.508  0.108
#> Residuals   12  81.52   6.793               
```

Look at row 1 (`grp`) under `Pr(>F)`: `0.108` (shown unrounded on the next slide as `0.1084187`). Row 2 (`Residuals`, the leftover order-to-order scatter inside each group) leaves `Pr(>F)` blank because there is only one overall group test.

On the exact same afternoon where pairwise `West` vs `South` hit `0.0182` (a false alarm), one-way ANOVA returned `0.108` (no false alarm, well above `0.05`).

=== step === concept
## Pulling Out One p-Value for a Loop

To repeat that afternoon 500 times in a loop on the next slide, we need just that single `Pr(>F)` number (`0.1084`) rather than the full printed table. Three short indexing steps extract it directly from `summary(aov(secs ~ grp))`:

- `[[1]]` opens the summary table inside the one-element list `summary()` returns.
- `[["Pr(>F)"]]` selects the rightmost p-value column (`0.1084` on row 1, blank on row 2).
- `[1]` picks row 1 (`grp`), returning the single combined p-value.

```r
# Extract the single combined ANOVA p-value from the summary table
set.seed(42)
grp <- factor(rep(c("North", "East", "West", "South"), each = 4))
secs <- rnorm(16, mean = 50, sd = 3)

f_p <- summary(aov(secs ~ grp))[[1]][["Pr(>F)"]][1]
f_p
#> [1] 0.1084187
```

That one line gives `0.1084187`, ready to compare against `0.05` across 500 simulated afternoons.

=== step === concept
## Repeating 500 Simulated Afternoons

One afternoon can get lucky or unlucky, so the `for (i in 1:sims)` loop below repeats that exact afternoon 500 times.

On each pass, `pair_alarm` adds `1` if `any(pvals < 0.05, na.rm = TRUE)` finds a false alarm among the 6 tests (using `na.rm = TRUE` to skip the `NA` blanks). Meanwhile, `anova_alarm` adds `1` if the single ANOVA p-value falls below `0.05`.

```r
# Compare false-alarm rates across 500 simulated afternoons with identical true means
set.seed(42)
sims <- 500
pair_alarm <- 0
anova_alarm <- 0
grp <- factor(rep(c("North", "East", "West", "South"), each = 4))

for (i in 1:sims) {
  secs <- rnorm(16, mean = 50, sd = 3)
  pvals <- pairwise.t.test(secs, grp, p.adjust.method = "none", pool.sd = TRUE)$p.value
  if (any(pvals < 0.05, na.rm = TRUE)) pair_alarm <- pair_alarm + 1
  f_p <- summary(aov(secs ~ grp))[[1]][["Pr(>F)"]][1]
  if (f_p < 0.05) anova_alarm <- anova_alarm + 1
}

c(pairwise = pair_alarm / sims, anova = anova_alarm / sims)
#> pairwise    anova
#>    0.204    0.056
```

In this 500-afternoon run, the 6 unadjusted pairwise t-tests raised a false alarm `0.204` of the time (20.4%), while one-way ANOVA stayed at `0.056` (5.6%), right next to the 5% target. Random luck across 500 runs nudges those slightly around the exact long-run rates of 18.4% versus 5.0%. Running one combined test fixes the inflated false-alarm problem at its source.

=== step === quiz
## Quick Check: What One-Way ANOVA Tests

Which question does a single **one-way ANOVA** answer?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. The null hypothesis says all k true group means are equal, so rejecting it tells you at least one group mean differs.", "no":"One-way ANOVA tests the group means together in one hypothesis: the null hypothesis (all four true means are equal), against at least one differing."}
- Whether every single station differs from every other station
- Whether at least one station has a different true mean packing time than the others
- Whether the single fastest order equals the single slowest order
- Whether one specific station (such as North) is slower than another (such as East)
::hint Think about the opposite of "all four true group means are equal."

=== step === concept
## Meet the Four Packing Stations

Now that you know why we use one combined test, look at the actual order-pack times from our four stations (in seconds), four standard orders per station (16 orders total):

| Station | Order 1 | Order 2 | Order 3 | Order 4 | Mean (s) |
|---|---|---|---|---|---|
| North | 43 | 45 | 47 | 49 | 46 |
| East | 46 | 48 | 50 | 52 | 49 |
| West | 47 | 48 | 52 | 53 | 50 |
| South | 52 | 53 | 56 | 59 | 55 |

Across all 16 orders combined, the overall average (called the **grand mean**) is 50 seconds. Let us store this table in a data frame called `pack_df`, then double-check the station means (via `tapply()`, which computes `mean()` separately per station) and the grand mean in R.

Setting `levels = c("North", "East", "West", "South")` keeps stations in warehouse order instead of alphabetical order.

```r
# Build the warehouse dataset and inspect group means plus the grand mean
pack_df <- data.frame(
  station = factor(rep(c("North", "East", "West", "South"), each = 4),
                   levels = c("North", "East", "West", "South")),
  seconds = c(43, 45, 47, 49,
              46, 48, 50, 52,
              47, 48, 52, 53,
              52, 53, 56, 59)
)

tapply(pack_df$seconds, pack_df$station, mean)
#> North  East  West South
#>    46    49    50    55
mean(pack_df$seconds)
#> [1] 50
```

Notice the spread of station averages: North, East, and West sit close together at 46, 49, and 50 seconds, while South averages 55 seconds. Next, let us plot all 16 orders to judge whether that gap stands out above ordinary order-to-order wiggle.

=== step === widget
## Explore the Spread Before Running Any Test

Switch between `boxplot` and `point` below to inspect the same 16 packing times two ways. Look at two distances at once: how far apart the station centers sit from each other, and how widely each station's own four orders scatter around its center.

::widget chart-plotter {"data":[{"x":"North","y":43},{"x":"North","y":45},{"x":"North","y":47},{"x":"North","y":49},{"x":"East","y":46},{"x":"East","y":48},{"x":"East","y":50},{"x":"East","y":52},{"x":"West","y":47},{"x":"West","y":48},{"x":"West","y":52},{"x":"West","y":53},{"x":"South","y":52},{"x":"South","y":53},{"x":"South","y":56},{"x":"South","y":59}],"geoms":["boxplot","point"],"x":"station","y":"seconds","code":{"boxplot":"ggplot(station_plot, aes(factor(station, levels = c(\"North\", \"East\", \"West\", \"South\")), seconds)) + geom_boxplot() + labs(x = \"station\")","point":"ggplot(station_plot, aes(factor(station, levels = c(\"North\", \"East\", \"West\", \"South\")), seconds)) + geom_point(size = 3) + labs(x = \"station\")"}}

Compare each station's internal wiggle (about 6 to 7 seconds from its fastest order to its slowest) against how far apart the four batches sit vertically.

=== step === quiz
## Quick Check: Read the Station Plot

Comparing the four stations' packing-time ranges (North: 43 to 49 s, East: 46 to 52 s, West: 47 to 53 s, South: 52 to 59 s), what visual hint stands out before we run any test?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. South's entire batch (52 to 59 s) sits cleanly above North's (43 to 49 s) and at or above East's (46 to 52 s), hinting that the stations may not share the same true average.", "no":"Compare the vertical ranges of all four stations: three overlap heavily in the 46 to 53 s zone, while one sits higher than the rest."}
- Every single station sits in a completely separate range with zero overlap
- All four stations have the exact same vertical range from 43 to 59 s
- South's entire batch sits above North's and at or above East's, standing out above the 6 to 7 s within-station wiggle
::hint Check whether North (43 to 49 s) and South (52 to 59 s) overlap at all.

=== step === concept
## Signal vs Noise: Between vs Within

<img src="www/lesson-diagrams/Comparing-Several-Groups-at-Once/between-vs-within.svg" alt="Top panel plots the four station means around the grand mean of 50 seconds as between-group spread, and bottom panel plots all sixteen individual order times around their own station means as within-group spread on the same 42 to 60 second axis" class="lesson-diagram">

That visual comparison is the entire logic of one-way ANOVA. Even though we care about differences in group *means*, the test compares two kinds of variance on the same squared-seconds scale:

- **Between-group variation (signal, top panel):** how far each station's mean (`46`, `49`, `50`, and `55` seconds) sits from the grand mean of 50 seconds (`-4`, `-1`, `0`, and `+5` seconds).
- **Within-group variation (noise, bottom panel):** how far each individual order sits from its own station's mean (the everyday order-to-order scatter inside each station).

=== step === concept
## Why Equal True Means Give an F-Ratio Near 1

::prose-only concise intuition explaining why random scatter keeps between-group variance non-zero and puts the F-ratio near 1 under equal true means

Even when all four stations truly run at the exact same speed of 50 s, random order-to-order scatter (like the `45.8` to `56.9` s spread in our equal-speed simulation earlier) still nudges each station's 4-order average away from 50 s.

Once scaled for group size (which we compute shortly), both variances measure that same underlying noise and match in size. Their ratio, `between / within`, is called the **F-ratio**, and under equal true means it hovers near **1**.

When at least one station is genuinely slower (or faster), between-group variation grows larger than within-group variation, pulling the F-ratio well above 1.

=== step === quiz
## Quick Check: Signal vs Noise

::fill-blank {"gate":true, "prompt":"One-way ANOVA compares spread ___ group means against spread ___ each group. If all true means are equal, their ratio sits near ___.", "blanks":["between","within","1"], "bank":["between","within","1","0","across","10"], "ok":"Spot on. The F-ratio puts between-group variance over within-group variance, so equal true means produce a ratio near 1.", "no":"Remember the fraction: signal (between group means) divided by noise (within each group). When signal equals noise, any ratio equals 1."}
::hint When the numerator and denominator estimate the exact same noise variance, what does numerator / denominator equal?

=== step === concept
## Hand Math for Sums of Squares

Now let us turn that signal-vs-noise idea into exact numbers for our four stations.

Our station means are `46` (North), `49` (East), `50` (West), and `55` (South), with a grand mean of `50` and `n = 4` orders per station. To keep positive and negative gaps from canceling out, we square each gap and add them up to form **Sums of Squares (SS)**:

- **SS between:** `4 * ((-4)^2 + (-1)^2 + 0^2 + 5^2) = 4 * (16 + 1 + 0 + 25) = 168`. We multiply by `n = 4` because each station average represents 4 orders; we verify why that matches the single-order scale right after we compute Mean Squares.
- **SS within:** square each order's gap from its own station mean and add across all four stations:

| Station | Orders (mean) | Squared gaps from station mean | Station SS |
| --- | --- | --- | ---: |
| North | `43, 45, 47, 49` (`46`) | `(-3)^2 + (-1)^2 + 1^2 + 3^2` | `20` |
| East | `46, 48, 50, 52` (`49`) | `(-3)^2 + (-1)^2 + 1^2 + 3^2` | `20` |
| West | `47, 48, 52, 53` (`50`) | `(-3)^2 + (-2)^2 + 2^2 + 3^2` | `26` |
| South | `52, 53, 56, 59` (`55`) | `(-3)^2 + (-2)^2 + 1^2 + 4^2` | `30` |
| **Total** | **16 orders** | `20 + 20 + 26 + 30` | **96** |

=== step === concept
## Computing Sums of Squares in R

Now compute both Sums of Squares in R to check that hand math. Two helpers do the heavy lifting: `table()` counts the orders per station (`n_per_group`), and `group_means[pack_df$station]` looks up each order's station mean from the 4-element named vector, repeating it across all 16 orders.

```r
# Compute between-group and within-group sums of squares
pack_df <- data.frame(
  station = factor(rep(c("North", "East", "West", "South"), each = 4),
                   levels = c("North", "East", "West", "South")),
  seconds = c(43, 45, 47, 49, # North
              46, 48, 50, 52, # East
              47, 48, 52, 53, # West
              52, 53, 56, 59) # South
)

grand_mean <- mean(pack_df$seconds)
group_means <- tapply(pack_df$seconds, pack_df$station, mean)
n_per_group <- table(pack_df$station)

ss_between <- sum(n_per_group * (group_means - grand_mean)^2)
ss_within <- sum((pack_df$seconds - group_means[pack_df$station])^2)

c(SS_between = ss_between, SS_within = ss_within)
#> SS_between  SS_within
#>        168         96
```

R confirms our hand math: `SS_between = 168` and `SS_within = 96`. We cannot divide `168` by `96` directly to form the F-ratio yet, because `SS_between` sums across 4 station means while `SS_within` adds up gaps across all 16 individual orders (different numbers of pieces).

=== step === quiz
## Check: Why Not Divide SS Directly?

We found `SS_between = 168` and `SS_within = 96`. Why can we not divide 168 by 96 directly to form the F-ratio?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. SS_between sums across 4 station means while SS_within sums across all 16 orders, so each total must first be divided by its own count of independent pieces.", "no":"Both Sums of Squares use squared seconds and are always non-negative. The problem is that they sum different numbers of pieces."}
- SS_between and SS_within use different units
- They add up different numbers of independent pieces
- One of the sums of squares can be negative
::hint Compare what each sum adds up: 4 station means versus 16 individual orders.

=== step === concept
## Degrees of Freedom

A raw sum of squares grows simply when you add more groups or more orders. With `N = 16` total orders across `k = 4` stations, see how many gaps can actually move freely before the means lock the rest in place:

<img src="www/lesson-diagrams/Comparing-Several-Groups-at-Once/degrees-of-freedom.webp" alt="A level charcoal balance beam on a centered triangular fulcrum holding three solid kraft-tan boxes with emerald tape and one dashed ochre-amber box marked with a small charcoal padlock" data-caption="Once three solid gaps are placed freely on the beam, the fourth dashed gap is locked to keep everything balanced at zero." class="lesson-intuition-img">

- **Between stations:** around the grand mean `50`, once three station gaps are `-4`, `-1`, and `0`, the fourth must be `+5` so they balance to zero, leaving `k - 1 = 3` free pieces.
- **Within stations:** inside each station, knowing 3 orders and the station mean locks in the 4th order, leaving `3 * 4 = N - k = 12` free pieces across all four stations.

Those counts of independent pieces are called **degrees of freedom (df)**: `df_between = k - 1 = 3` and `df_within = N - k = 12`.

=== step === concept
## Mean Squares and the F-Statistic

Dividing each Sum of Squares by its degrees of freedom puts signal and noise on a fair per-piece scale called a **Mean Square (MS)** (`MS = SS / df`). Dividing the between-group Mean Square by the within-group Mean Square gives the **F-statistic** (our F-ratio).

```r
# Divide each sum of squares by its degrees of freedom to get Mean Squares and F
ss_between <- 168
ss_within <- 96
k <- 4
N <- 16

ms_between <- ss_between / (k - 1)
ms_within <- ss_within / (N - k)
f_stat <- ms_between / ms_within

c(MS_between = ms_between, MS_within = ms_within, F = f_stat)
#> MS_between  MS_within          F
#>         56          8          7
```

Look how clean that ratio is: `MS_between = 56` and `MS_within = 8`, so `F = 56 / 8 = 7`. `MS_between = 56` (between-group variance scaled for `n = 4`) is 7 times larger than the everyday within-group variance inside a station, `MS_within = 8`.

=== step === concept
## Why Multiply SS Between by n = 4?

::prose-only concise intuition comparing 42/3 = 14 against 168/3 = 56 so the F-ratio sits on one fair per-order variance scale

Remember multiplying the squared station-mean gaps by `n = 4` when computing `SS_between`? Here is why that step keeps the F-ratio fair.

Averaging 4 orders shrinks a station mean's variance by a factor of 4 (standard deviation shrinks by `sqrt(4) = 2`, so variance shrinks by `4`).

If all four stations truly shared a per-order variance of `8`, each 4-order station mean would vary by only `8 / 4 = 2`, putting an unscaled ratio near `2 / 8 = 0.25` instead of `1`.

Multiplying by `n = 4` lifts that equal-means baseline back to `8`, so `F` hovers near `1`.

On our warehouse data, the same multiplier lifts the raw squared station-mean gaps (`(-4)^2 + (-1)^2 + 0^2 + 5^2 = 42`, or `42 / 3 = 14`) up to `168 / 3 = 56`, on the exact same per-order variance scale as `MS_within = 8`.

=== step === quiz
## Quick Check: Order the F-Ratio Calculation

::reorder {"gate":true, "prompt":"Drag the four steps into the exact order used to compute the one-way ANOVA F-statistic.", "ok":"Clean sequence. Means come first, squared gaps next, degrees-of-freedom scaling third, and the F-ratio last.", "no":"You need the means before measuring gaps, the sums of squares before scaling by degrees of freedom, and both Mean Squares before dividing."}
- Compute each group mean and the overall grand mean
- Compute the between-group and within-group sums of squares
- Divide each sum of squares by its degrees of freedom to get Mean Squares
- Divide the between-group Mean Square by the within-group Mean Square
::hint The very last calculation produces F = MS_between / MS_within.

=== step === tryit
## Try It: Compute Both Mean Squares and F

Fill in the two `____` blanks below so `ms_between` divides `ss_between` by the between-group degrees of freedom (`k - 1`) and `ms_within` divides `ss_within` by the within-group degrees of freedom (`N - k`). Leave `f_stat` as written, then run the code to confirm you get `7`.

```r
# Compute both Mean Squares and the F-statistic from the sums of squares
ss_between <- 168
ss_within  <- 96
k <- 4
N <- 16

ms_between <- ____
ms_within  <- ____
f_stat <- ms_between / ms_within
f_stat
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ms_between[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(][ \\t]*(?:ss_between|168)[ \\t]*[)]|ss_between|168)[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:k|4)[ \\t]*-[ \\t]*1[ \\t]*[)]|3)|[(][ \\t]*(?:[(][ \\t]*(?:ss_between|168)[ \\t]*[)]|ss_between|168)[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:k|4)[ \\t]*-[ \\t]*1[ \\t]*[)]|3)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ms_within[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(][ \\t]*(?:ss_within|96)[ \\t]*[)]|ss_within|96)[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:N|16)[ \\t]*-[ \\t]*(?:k|4)[ \\t]*[)]|12)|[(][ \\t]*(?:[(][ \\t]*(?:ss_within|96)[ \\t]*[)]|ss_within|96)[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:N|16)[ \\t]*-[ \\t]*(?:k|4)[ \\t]*[)]|12)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*f_stat[ \\t]*(?:<-|=)[ \\t]*(?:ms_between[ \\t]*/[ \\t]*ms_within|[(][ \\t]*ms_between[ \\t]*/[ \\t]*ms_within[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ms_between[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ms_between[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ms_within[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ms_within[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*f_stat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:f_stat|ms_between|ms_within)[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Great work. 168 / 3 gives MS_between = 56, 96 / 12 gives MS_within = 8, and their ratio is F = 7.", "no":"Divide ss_between by (k - 1) and ss_within by (N - k) using parentheses so R evaluates each subtraction before dividing."}
::hint With k = 4 groups and N = 16 orders, df_between is k - 1 = 3 and df_within is N - k = 12.
::hint Wrap the subtraction in parentheses: ss_between / (k - 1) and ss_within / (N - k).
::solution
```r
# Compute both Mean Squares and the F-statistic from the sums of squares
ss_between <- 168
ss_within  <- 96
k <- 4
N <- 16

ms_between <- ss_between / (k - 1)
ms_within  <- ss_within / (N - k)
f_stat <- ms_between / ms_within
f_stat
```

=== step === concept
## Where F = 7 Lands on the F-Distribution

We just computed `F = 7`. How do we tell whether an F-ratio this large is surprising?

<img src="www/lesson-diagrams/Comparing-Several-Groups-at-Once/f-distribution.svg" alt="Exact F(3, 12) null distribution curve from 0 to 8 with the 95 percent cutoff marked at 3.49, the right 5 percent tail shaded, and the observed F equals 7 marked far past 3.49" class="lesson-diagram">

When all four stations truly share the same mean speed, `F` follows an **F-distribution** shaped by its two degrees of freedom: `df1 = 3` (between groups) and `df2 = 12` (within groups). Only large right-tail F values signal unequal means, because real group differences inflate between-group signal relative to within-group noise.

Under a true null, 95% of F-ratios fall below `3.49` (the shaded amber tail above `3.49` holds just 5% of outcomes). Our observed `F = 7` lands far out in that right tail, well past the 5% cutoff at `3.49`, meaning a gap this lopsided almost never happens by pure chance alone.

=== step === quiz
## Quick Check: Predict the P-Value Size

Remember that the 95% cutoff for `F(3, 12)` is `3.49`, and our warehouse data produced `F = 7`. Below, `pf(..., lower.tail = FALSE)` computes the right-tail probability above `F = 7` on the `F(3, 12)` curve; what range will it land in?

::predict {"correct":3, "gate":true, "code":"pf(7, df1 = 3, df2 = 12, lower.tail = FALSE)", "ok":"Exactly right. Because F = 7 is double the 95% cutoff of 3.49, the tail area beyond 7 is tiny: 0.00562 (under 0.01).", "no":"At F = 3.49 the upper-tail area is 0.05. Since F = 7 sits much farther out in the right tail, the area beyond 7 must be far smaller than 0.05."}
- Larger than 0.50 (very common under equal true means)
- Between 0.05 and 0.20 (ordinary random noise)
- Smaller than 0.01 (very rare under equal true means)
::hint Larger F values push farther into the right tail, shrinking the area beyond F.

=== step === concept
## Fitting One-Way ANOVA with aov()

In everyday work, you do not compute Sums of Squares or call `pf()` by hand. R builds the entire ANOVA table in two lines: `aov(outcome ~ group, data = ...)` fits the model (outcome on the left of `~`, grouping factor on the right), and `summary()` prints the table.

```r
# Fit the one-way ANOVA model and inspect the summary table
pack_df <- data.frame(
  station = factor(rep(c("North", "East", "West", "South"), each = 4),
                   levels = c("North", "East", "West", "South")),
  seconds = c(43, 45, 47, 49,
              46, 48, 50, 52,
              47, 48, 52, 53,
              52, 53, 56, 59)
)

fit <- aov(seconds ~ station, data = pack_df)
summary(fit)
#>             Df Sum Sq Mean Sq F value  Pr(>F)
#> station      3    168      56       7 0.00562 **
#> Residuals   12     96       8
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Notice that R names the within-group row `Residuals` (the leftover spread around each group mean), and the `**` beside `0.00562` flags a p-value between `0.001` and `0.01` according to R's `Signif. codes` legend. Every single number matches our hand calculation and `pf()` result to the digit:

| Column | `station` (between) | `Residuals` (within) | What it means |
|---|---|---|---|
| `Df` | `3` | `12` | Degrees of freedom: `k - 1` and `N - k` |
| `Sum Sq` | `168` | `96` | Total squared deviations |
| `Mean Sq` | `56` | `8` | `Sum Sq / Df` (average squared spread) |
| `F value` | `7` | blank | Ratio `56 / 8` (signal over noise) |
| `Pr(>F)` | `0.00562` | blank | Tail probability past `F = 7` on `F(3, 12)` |

=== step === quiz
## Quick Check: Match Each Table Column

::match {"gate":true, "prompt":"Match each column from summary(aov()) to the quantity it reports.", "pairs":[["Df","Independent pieces of spread (k - 1 or N - k)"],["Sum Sq","Total squared deviations before dividing by df"],["Mean Sq","Average squared spread (Sum Sq divided by Df)"],["F value","Between-group Mean Sq divided by within-group Mean Sq"],["Pr(&gt;F)","Chance of seeing an F this large or larger if all true means matched"]], "ok":"All five columns locked in. You can read every cell of a one-way ANOVA table from left to right.", "no":"Read across the table from left to right: Df and Sum Sq divide to form Mean Sq, the two Mean Squares divide to form F value, and the p-value column turns F into a probability."}
::hint Start with the two columns on the right: F value is the ratio, and the last column is the p-value.

=== step === concept
## What a Significant F-Test Tells You

With `F = 7` and `Pr(>F) = 0.00562` (well below 0.05), we reject the null hypothesis that all four stations share the same true packing speed. Be careful about what you claim next:

- **What it tells you:** at least one station's true mean packing time differs from the others.
- **What it does NOT tell you:** *which specific pairs* differ. It does not prove North beats East, East beats West, or that every station differs from every other station.

Here North, East, and West sit close at 46, 49, and 50 s while South sits apart at 55 s. Pinpointing specific pairs requires a dedicated follow-up comparison method taught later in this course.

=== step === quiz
## Quick Check: Reading the Conclusion Safely

A one-way ANOVA comparing four packing stations returns `F = 7` and `Pr(>F) = 0.00562`. Select ALL conclusions justified by this table alone.

::multi-select {"correct":[1,3], "gate":true, "ok":"Sharp reading. You know both the variance ratio (7x) and the exact boundary of what an overall F-test can claim.", "no":"An overall F-test tells you the variance ratio and that NOT all true means are equal. It never names which specific pair differs."}
- There is strong evidence that at least one station has a different true mean packing time.
- Every station has a significantly different true speed from every other station.
- Between-group Mean Sq is 7 times as large as within-group Mean Sq.
- North is now proven significantly faster than East.
::hint Ask whether the F-test compared North directly against East, or tested all four means at once.

=== step === concept
## Three Checks Before Trusting aov()

Before relying on a conclusion like this from any `aov()` table, run a quick sanity check on the three core conditions behind the math:

- **Independent orders:** each packing time comes from a separate order, not repeated timings of the same worker's rush burst.
- **Roughly bell-shaped noise:** the leftover gaps around each station mean do not show extreme skewness or wild outliers.
- **Similar spread across groups:** computed from each station's four orders, the standard deviations are North 2.58, East 2.58, West 2.94, and South 3.16 seconds, all very close in size (matching the pooled-spread assumption noted earlier).

=== step === tryit
## Try It: Fit and Summarize a New One-Way ANOVA

Now run the full R workflow yourself on a small warehouse check comparing three tape dispensers (`Red`, `Blue`, `Green`), four orders each. Fit a one-way ANOVA of `seconds` by `dispenser` using `aov()` and store it in `tape_fit`, then print its ANOVA table with `summary()`.

```r
# Fit a one-way ANOVA comparing pack seconds across three tape dispensers
tape_df <- data.frame(
  dispenser = factor(rep(c("Red", "Blue", "Green"), each = 4)),
  seconds = c(38, 39, 41, 42,
              40, 43, 43, 46,
              47, 49, 49, 51)
)

tape_fit <- ____
____
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tape_fit[ \\t]*(?:<-|=)\\s*(?:stats::)?aov[ \\t]*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?seconds[ \\t]*~[ \\t]*dispenser\\s*,\\s*(?:data[ \\t]*=[ \\t]*)?tape_df|data[ \\t]*=[ \\t]*tape_df\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?seconds[ \\t]*~[ \\t]*dispenser|(?:formula[ \\t]*=[ \\t]*)?tape_df\\$seconds[ \\t]*~[ \\t]*tape_df\\$dispenser)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=(?:[ \\t]*(?:(?!(?:(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)|tape_fit[ \\t]*(?:<-|=)(?![=])))[^ \\t#;\\n][^#;\\n]*)?(?:;[ \\t]*(?:(?!(?:(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)|tape_fit[ \\t]*(?:<-|=)(?![=])))[^ \\t#;\\n][^#;\\n]*)?)*(?:#[^\\n]*)?\\n)*(?:[ \\t]*(?:(?!(?:(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?summary[ \\t]*[(][ \\t]*(?:object[ \\t]*=[ \\t]*)?tape_fit[ \\t]*[)]|tape_fit\\s*[|]>\\s*(?:base::)?summary[ \\t]*[(][ \\t]*[)])(?:\\s*[|]>\\s*(?:base::)?print[ \\t]*[(][ \\t]*[)])?)|tape_fit[ \\t]*(?:<-|=)(?![=])))[^ \\t#;\\n][^#;\\n]*)?;)*[ \\t]*tape_fit[ \\t]*(?:<-|=)(?![=])[^#;\\n]*(?:;[ \\t]*(?:(?!tape_fit[ \\t]*(?:<-|=)(?![=]))[^ \\t#;\\n][^#;\\n]*)?)*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:(?!tape_fit[ \\t]*(?:<-|=)(?![=]))[^ \\t#;\\n][^#;\\n]*)?(?:;[ \\t]*(?:(?!tape_fit[ \\t]*(?:<-|=)(?![=]))[^ \\t#;\\n][^#;\\n]*)?)*(?:#[^\\n]*)?)*$)[\\s\\S]*$", "gate":true, "ok":"Nice job. You get F = 21 with Pr(&gt;F) = 0.000407, strong evidence that at least one dispenser has a different true packing time.", "no":"Put the numeric outcome seconds on the left of ~, the factor dispenser on the right, pass data = tape_df to aov(), and call summary(tape_fit)."}
::hint Use the formula seconds ~ dispenser with data = tape_df inside aov().
::hint On the second line, call summary(tape_fit) to display Df, Sum Sq, Mean Sq, F value, and Pr(&gt;F).
::solution
```r
# Fit a one-way ANOVA comparing pack seconds across three tape dispensers
tape_df <- data.frame(
  dispenser = factor(rep(c("Red", "Blue", "Green"), each = 4)),
  seconds = c(38, 39, 41, 42,
              40, 43, 43, 46,
              47, 49, 49, 51)
)

tape_fit <- aov(seconds ~ dispenser, data = tape_df)
summary(tape_fit)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: aov()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/aov.html) - official reference for fitting analysis of variance models and calling `summary()` in base R.
- [R Documentation: The F Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Fdist.html) - details for `pf()`, `qf()`, `df()`, and `rf()` used to compute F-test p-values and cutoffs.
- [Navarro, Learning Statistics with R: Comparing several means](https://learningstatisticswithr.com/book/anova.html) - plain-language walkthrough of one-way ANOVA, sums of squares, and assumptions in R.
- [Diez, Cetinkaya-Rundel, and Barr, OpenIntro Statistics](https://www.openintro.org/book/os/) - open-source textbook covering comparing many means and ANOVA tables.

=== step === complete
## Lesson Complete

You can now explain why running separate pairwise t-tests across several groups inflates false alarms, and how one-way ANOVA avoids that trap by comparing between-group Mean Square against within-group Mean Square in one F-ratio.

You also fit and read a complete `aov()` summary table in R, and know the crucial boundary of a significant F-test: it signals that at least one true mean differs, without naming which specific pair.
