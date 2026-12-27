---
title: "Anomaly Detection Lesson 1: What Is an Anomaly?"
description: "Distinguish global, contextual, and local anomalies, and score rare-event detectors with precision and recall instead of misleading accuracy."
catalog_blurb: "Spot three anomaly types and score rare alerts honestly."
post_type: "LESSON"
curriculum_id: "6.200.1"
course_id: "ds-anomaly"
course_title: "Anomaly and Outlier Detection"
course_lesson: "1"
course_total: "7"
course_landing: "R-Anomaly-Detection-Course.html"
course_prev: ""
course_next: "Isolation-Forest-and-Extended-Isolation-Forest.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "13"
---

=== step === cover
## What Is an Anomaly?

<img src="www/lesson-scenes/What-is-an-Anomaly.svg" alt="Quiet overnight municipal water pipe with a steady green stream, a sudden amber leak plume at 2 AM, and a 28-alarm split showing 9 real leaks and 19 false alarms" class="lesson-scene-img">

Oakridge Municipal Water monitors hourly pipe flow across neighborhood mains. Out of 2,000 pipe-hours logged this month, only 10 hours involved a real leak (0.5%).

The utility switched on an alert rule advertised as 99% accurate. Yet crews rolled out 28 times and found dry streets on 19 of those trips, while a steady 62 liters per minute (L/min) leak at 2 AM slipped right under the daytime alarm line.

How can a 99%-accurate rule miss a real leak and still flood crews with false alarms?

=== step === concept
## Three Unusual Readings

Start with the missed-leak half of the puzzle: compare ordinary readings against three suspicious snapshots from Oakridge's pipes. In the third row, each meter records both pipe flow (L/min) and line pressure in pounds per square inch (psi) together.

| Check | Typical readings | Suspicious reading | Why it looks odd |
|---|---|---|---|
| Burst main | 58, 62, 65, 70 L/min (daytime) | 185 L/min | Way above every normal flow |
| Overnight flow | 11, 12, 13, 14 L/min at 2 AM | 62 L/min at 2 AM | Normal during morning showers, wild at 2 AM |
| Flow and pressure by street | Oak St: 29 to 31 L/min, 58 to 60 psi (tightly clustered); Market Ave: 75 to 115 L/min, 42 to 52 psi (spread widely) | Meter Q (on Oak St): 39 L/min, 59 psi | Inside citywide range, yet stranded away from tight Oak St |

An **anomaly** is a reading that breaks the pattern you expect. What counts as "expected" depends on whether you compare a reading against the whole dataset, against its time or setting, or against its closest neighbors.

=== step === concept
## Global (Point) Anomalies

Start with the burst main. Below are eight typical daytime peak flows in liters per minute, followed by a simple cutoff placed three standard deviations above the mean (a common rule of thumb for extreme values in bell-shaped data). Run the code to compare both 185 L/min and the 2 AM leak of 62 L/min against that single line.

```r
# Check a burst main (185) and a 2 AM leak (62) against daytime baseline flow
day_flow <- c(60, 62, 64, 65, 67, 68, 70, 72)
mu <- mean(day_flow)
spread <- sd(day_flow)
cutoff <- mu + 3 * spread

round(c(mean = mu, sd = spread, cutoff = cutoff), 2)
#>   mean     sd cutoff 
#>  66.00   4.04  78.11 
c(burst_185 = 185 > cutoff, leak_2am_62 = 62 > cutoff)
#>   burst_185 leak_2am_62 
#>        TRUE       FALSE 
```

The eight daytime flows average `66.00` L/min with a standard deviation of `4.04` L/min, setting the cutoff at `78.11` L/min. In the second result, `185` L/min clears `78.11` (`TRUE`), while `62` L/min stays below it (`FALSE`), because the cutoff has no idea what hour it is.

Oakridge built one alarm line from daytime peaks while ignoring the clock. Even against a full-day range (12 to 74 L/min, shown in the full-day chart after the next quick check), 185 towers far above it while 62 sits right inside.

A reading like 185 L/min is a **global anomaly** (also called a **point anomaly**): it sits far outside the normal range of the entire dataset. That works well for broken sensors or blown mains, yet misses any spike that only looks odd for its hour.

=== step === quiz
## Check: Predict the Global Cutoff

Suppose a smaller daytime baseline gives the five readings below. What logical pair will R print for a burst main (185 L/min) and a 2 AM leak (62 L/min)?

::predict {"correct":2, "gate":true, "code":"norm <- c(58, 62, 65, 68, 72)\nhi <- mean(norm) + 3 * sd(norm)\nc(burst = 185 > hi, leak_2am = 62 > hi)", "ok":"Correct: 185 sits far past the cutoff (81.16), while 62 stays safely below it because the rule ignores the clock.", "no":"Estimate the cutoff first: norm averages 65 with a standard deviation around 5.4, putting hi near 81."}
- TRUE, TRUE
- TRUE, FALSE
- FALSE, TRUE
- FALSE, FALSE
::hint The mean of norm is 65 and the standard deviation is about 5.4, so hi is around 81.
::hint Check whether 185 is above 81 and whether 62 is above 81.

=== step === widget
## Contextual Anomalies

Because a single cutoff ignores the clock and missed 62 L/min at 2 AM, put timestamps back into view. Here are 12 two-hour pipe-flow readings across one full day in Oakridge.

Start on the `histogram` tab to inspect the values without their timestamps, then switch to `line` to put the clock back on the horizontal axis. Press Run after switching tabs to draw the chart and inspect its axes.

::widget chart-plotter {"data":[{"x":"00h","y":13},{"x":"02h","y":62},{"x":"04h","y":12},{"x":"06h","y":58},{"x":"08h","y":74},{"x":"10h","y":42},{"x":"12h","y":36},{"x":"14h","y":38},{"x":"16h","y":44},{"x":"18h","y":70},{"x":"20h","y":56},{"x":"22h","y":18}],"geoms":["histogram","line","point"],"x":"hour","y":"flow_lpm","code":{"histogram":"ggplot(df, aes(flow_lpm)) +\n  geom_histogram(bins = 8)","line":"ggplot(df, aes(hour, flow_lpm, group = 1)) +\n  geom_line() +\n  geom_point()","point":"ggplot(df, aes(hour, flow_lpm)) +\n  geom_point()"}}

On the histogram, 62 L/min hides comfortably inside the full-day range of 12 to 74 L/min. Switch to `line`, and 62 L/min at `02h` jumps sharply above the quiet 12 to 13 L/min overnight valley.

That is a **contextual anomaly**: a value that looks ordinary on its own, yet violates the pattern for its context (here, time of day; in other data, season, weather, or customer group).

=== step === quiz
## Check: Spot the Contextual Leak

In Oakridge's full-day flow chart, values range from `12` to `74` L/min (`13` at `00h`, `62` at `02h`, `12` at `04h`, `58` at `06h`, `74` at `08h`). Why does `62 L/min` at `02h` stand out on the `line` chart even though it hides in the `histogram`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: 62 L/min fits inside the daytime range (up to 74 L/min), so only plotting it against its 2 AM overnight neighbors (13 and 12 L/min) reveals the leak.", "no":"Compare 62 L/min both against the full-day high (74 L/min) and against its overnight neighbors at 00h (13 L/min) and 04h (12 L/min)."}
- Because `62 L/min` is the highest flow recorded anywhere in the 24-hour day.
- Because `62 L/min` is normal during the day, yet jumps sharply above its quiet 12 to 13 L/min overnight neighbors.
- Because `histogram` charts cannot display numbers larger than 50.
::hint Look at the `08h` reading (`74 L/min`) vs the `00h` and `04h` readings (`13` and `12 L/min`).
::hint A contextual anomaly only breaks the rule for its time or setting.

=== step === concept
## Local (Density) Anomalies

::prose-only introduces the two-street flow-and-pressure setup and local anomaly definition before showing the 3-panel diagram on the next slide

Timestamps catch a 2 AM spike, yet a reading can also look normal across the whole city while breaking its own street's pattern.

Compare two Oakridge neighborhoods using `(flow, psi)` pairs, where `flow` is pipe flow in L/min and `psi` is line pressure in pounds per square inch. Oak Street meters cluster tightly (`29 to 31 L/min, 58 to 60 psi`), while Market Ave meters spread widely (`75 to 115 L/min, 42 to 52 psi`).

Suppose suspect meter `Q = (39, 59)` sits on Oak Street. It lies inside the citywide range on both measurements (flow `29 to 115 L/min`, pressure `42 to 60 psi`), yet sits `8 L/min` above Oak Street's highest flow (`31 L/min`) while staying at Oak Street's pressure (`59 psi`).

Unlike a contextual anomaly, spotting `Q` does not require a clock or street label: its `(flow, psi)` coordinates alone leave it in a much sparser gap than the tight cluster of nearby points around it.

A **local anomaly** (also called a **density anomaly**) is a point that lives inside the global range, yet sits in a much sparser spot (farther from neighbors) than points inside its surrounding cluster.

=== step === concept
## All Three Anomaly Types Side by Side

Now put all three Oakridge anomaly types next to each other. Panel 1 shows a global burst clearing `78 L/min`, and panel 2 shows the 2 AM leak hiding under that same line.

Panel 3 shows `Q` stranded outside Oak Street's tight group, yet closer to Oak Street's meters than Market Ave's five spread-out meters are to each other (next, you will measure those exact straight-line distances in R).

<img src="www/lesson-diagrams/What-is-an-Anomaly/three-anomaly-types.svg" alt="Three side-by-side panels contrasting a global burst at 185 L/min past cutoff 78, a contextual 2 AM leak at 62 L/min below the global line, and a local anomaly Q with gap 8.0 outside the tight Oak Street cluster whose gap is 1.4" class="lesson-diagram">

=== step === concept
## Distance From Meter Q to Oak Street

Start by measuring how far suspect meter `Q = (39, 59)` sits from each of the four meters on Oak Street.

In R, `oak$flow - q[1]` subtracts `39` from all four flow values at once (vectorized subtraction), and `q[2]` grabs `Q`'s pressure (`59`). Squaring both differences, adding them, and taking `sqrt()` gives the straight-line distance to every Oak Street meter.

```r
# Distance from suspect meter Q to each Oak Street meter
oak <- data.frame(flow = c(29, 30, 30, 31), psi = c(59, 58, 60, 59))
q <- c(39, 59)

q_dists <- sqrt((oak$flow - q[1])^2 + (oak$psi - q[2])^2)
round(q_dists, 2)
#> [1] 10.00  9.06  9.06  8.00
round(min(q_dists), 2)
#> [1] 8
```

The four distances range from `8.00` to `10.00` units (combined flow-and-pressure units; a note on matching column scales comes right after the street comparison), so meter `Q`'s closest Oak Street neighbor is `8` units away (`8.00`).

=== step === quiz
## Check: Why Measure Distance to Neighbors?

Meter `Q` (`39 L/min, 59 psi`) sits inside Oakridge's citywide range on both axes (`29 to 115 L/min, 42 to 60 psi`), yet its distance to the nearest Oak Street meter (Oak St: `29 to 31 L/min, 58 to 60 psi`) is `8.00`. Why does that still flag `Q` as suspicious?

::quiz {"correct":3, "gate":true, "ok":"Right: citywide ranges hide tight street-level clusters, so measuring distance to Q's neighbors exposes the 8.00-unit gap from Oak Street.", "no":"Look at where Q sits relative to its own street (Oak St: 29 to 31 L/min, 58 to 60 psi) rather than the citywide range."}
- Because 39 L/min exceeds the daytime global cutoff of 78.11 L/min.
- Because R automatically treats any distance above 5 as a burst main.
- Because Q sits far outside Oak Street's tight cluster, even though citywide ranges look normal.
- Because straight-line distance ignores pressure completely.
::hint Compare Q (39 L/min, 59 psi) against Oak Street (29 to 31 L/min, 58 to 60 psi).
::hint Being inside the citywide range only rules out a global anomaly, not a local gap.

=== step === concept
## See the Pairwise Distance Grid

To know whether `8.00` is unusually large for Oak Street, measure how far apart Oak Street's own meters sit.

In base R, `dist(oak)` computes the straight-line distance between every pair of rows in a compact table, and `as.matrix()` reshapes that table into a full square grid.

```r
# Full square grid of pairwise distances on Oak Street
oak <- data.frame(flow = c(29, 30, 30, 31), psi = c(59, 58, 60, 59))
round(as.matrix(dist(oak)), 2)
#>      1    2    3    4
#> 1 0.00 1.41 1.41 2.00
#> 2 1.41 0.00 2.00 1.41
#> 3 1.41 2.00 0.00 1.41
#> 4 2.00 1.41 1.41 0.00
```

Every entry down the diagonal is `0.00` (each meter's distance to itself), and every meter's closest *other* neighbor sits just `1.41` units away.

=== step === quiz
## Check: Why Not Take the Row Minimum Directly?

Look at the pairwise distance grid from the previous step (`0.00` down the diagonal, `1.41` and `2.00` off the diagonal). What happens if you run `min()` on each row of `as.matrix(dist(oak))` without fixing the diagonal first?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right: every meter sits 0.00 units from itself, so taking row minimums directly returns 0.00 instead of the gap to another meter.", "no":"Look for the smallest number in each row of the square distance grid."}
- Every row returns `1.41`, skipping the diagonal automatically.
- Every row returns `0.00`, because each meter's distance to itself is the smallest entry.
- Every row returns `2.00`, the farthest neighbor on Oak Street.
::hint Check the diagonal entries in row 1: `0.00, 1.41, 1.41, 2.00`.
::hint `min()` does not know which entry is a meter compared with itself.

=== step === concept
## Find Each Oak Street Meter's Nearest Gap

If you ask for each row's minimum directly from that grid, the `0.00` on the diagonal would win every time. `diag(Inf, nrow(oak))` builds a square grid (`4` by `4` here) with infinity (`Inf`) on the diagonal and `0` everywhere else, so adding it turns each self-distance into `Inf` without changing any real neighbor gap.

Then `apply(..., 1, min)` finds the smallest gap across each row (`1` means rows, so each meter's nearest *other* meter):

```r
# Find each Oak Street meter's nearest other neighbor
oak <- data.frame(flow = c(29, 30, 30, 31), psi = c(59, 58, 60, 59))
oak_nn <- apply(as.matrix(dist(oak)) + diag(Inf, nrow(oak)), 1, min)
round(oak_nn, 2)
#>    1    2    3    4 
#> 1.41 1.41 1.41 1.41 
```

All four meters on Oak Street sit `1.41` units from their closest neighbor.

=== step === concept
## Compare Typical Street Gaps in R

Now add Market Ave (`mkt`) and take `median()` to compare the typical middle spacing on both streets against meter `Q`'s gap (`8.00`):

```r
# Compare Q's gap to Oak Street against typical gaps in both streets
oak <- data.frame(flow = c(29, 30, 30, 31), psi = c(59, 58, 60, 59))
mkt <- data.frame(flow = c(75, 85, 95, 105, 115), psi = c(46, 52, 42, 50, 44))
q <- c(39, 59)

oak_nn <- apply(as.matrix(dist(oak)) + diag(Inf, nrow(oak)), 1, min)
mkt_nn <- apply(as.matrix(dist(mkt)) + diag(Inf, nrow(mkt)), 1, min)
q_gap <- min(sqrt((oak$flow - q[1])^2 + (oak$psi - q[2])^2))

round(c(oak_gap = median(oak_nn), q_gap = q_gap, mkt_gap = median(mkt_nn)), 2)
#> oak_gap   q_gap mkt_gap 
#>    1.41    8.00   11.66 
```

Meter `Q`'s gap (`8.00`) is about 5.7 times Oak Street's spacing (`1.41`), yet smaller than Market Ave's normal spacing (`11.66`). Because `1.41 < 8.00 < 11.66`, no single global gap cutoff can flag `Q` without falsely flagging Market Ave.

=== step === concept
## One Caveat: Matching Column Scales

::prose-only this brief warning compares two measurement scales in words without introducing a separate diagram

One quick caveat about the straight-line distances you just computed: the columns must sit on roughly comparable scales. Mixing pipe length in meters (tens) with annual volume in millions of liters would let volume dominate the square-root formula and bury every difference in length.

When columns live on wildly different scales, **rescaling** puts them on a shared range (such as 0 to 1, or dividing by each column's standard deviation) before computing distance.

Here, Oakridge's `flow` (`29 to 115` L/min) and `psi` (`42 to 60`) already stay in the same rough range (tens to low hundreds), so unscaled distance stays readable.

=== step === quiz
## Check: Match Each Reading to Its Type

Pair each Oakridge meter reading with the category that best describes it.

::match {"gate":true, "prompt":"Match each pipe observation to the right label.", "pairs":[["185 L/min when normal peaks are 60 to 72","Global (point) anomaly"],["62 L/min at 2 AM in a quiet overnight valley","Contextual anomaly"],["Meter Q (gap 8.0) beside Oak St (gap 1.4)","Local (density) anomaly"],["115 L/min on Market Ave (gap 11.7; street typical ~11.7)","Normal reading"]], "ok":"Nice work: each label depends on what baseline you compare against: the whole set, the hour, or the local neighborhood.", "no":"Ask which baseline the reading breaks: every hour (global), its time of day (contextual), its tight cluster (local), or none (normal)."}
::hint Compare 62 L/min against the normal peaks of 60 to 72 L/min before deciding if it is global.
::hint A gap of 11.7 matches Market Ave's own spacing, so that meter fits its neighborhood.

=== step === quiz
## Check: Why Global Cutoffs Miss Leaks

Select the two statements that explain why a single global cutoff fails on contextual and local anomalies.

::multi-select {"correct":[1,3], "gate":true, "ok":"Exactly right: one cutoff ignores time-of-day context and cannot match both a tight cluster and a loose cluster at once.", "no":"Re-read the 2 AM flow curve (62 vs 74) and compare Q's gap (8.0) with Market Ave's normal gap (11.7)."}
- A 2 AM leak at 62 L/min stays below the daytime peak cutoff (78.11 L/min), so ignoring time hides it.
- A single global cutoff always catches local anomalies whenever one neighborhood is looser than another.
- A single global gap cutoff either misses Q (gap 8.0) or falsely flags normal Market Ave meters (gap 11.7).
- Global cutoffs only fail when a dataset has fewer than ten rows.
::hint Think about whether 62 L/min crosses the daytime cutoff of 78.11 L/min.
::hint Compare Q's gap of 8.0 with both 1.4 (Oak St) and 11.7 (Market Ave).

=== step === concept
## The Base-Rate Trap

Knowing what counts as an anomaly is half the job. The other half is scoring a detector when true leaks are rare.

Recall Oakridge's month of 2,000 pipe-hours, where only 10 hours had a real leak: a 0.5% **base rate** (the share of hours that are true leaks), leaving 1,990 normal hours (99.5%). Score a completely useless rule that never raises an alarm.

In the code below, `1` means leak, `0` means normal, and `rep()` repeats a value a given number of times. Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean()` gives the fraction of matching hours and `sum()` counts the caught leaks.

```r
# Score a lazy detector that never raises a leak alarm
actual <- c(rep(1, 10), rep(0, 1990))
flagged <- rep(0, 2000)

c(accuracy = mean(flagged == actual), leaks_caught = sum(flagged == 1 & actual == 1))
#>     accuracy leaks_caught 
#>        0.995        0.000 
```

That useless rule scores 99.5% accuracy while catching zero leaks. This failure is the **base-rate trap** (also called the accuracy paradox): when anomalies make up a tiny fraction of rows, overall accuracy rewards predicting "normal" almost every time because normal rows dominate the denominator.

=== step === concept
## Four Outcomes Behind Every Alarm

Now open the box on Oakridge's real vendor rule across those same 2,000 pipe-hours. Every hour lands in one of four cells:

| | Actually a leak | Actually normal |
|---|---|---|
| **Alarm fired** | 9 (true positive, `TP`) | 19 (false positive, `FP`) |
| **No alarm** | 1 (false negative, `FN`) | 1,971 (true negative, `TN`) |

Follow both pools through the detector to see why the crew inbox fills with false alarms:

<img src="www/lesson-diagrams/What-is-an-Anomaly/base-rate-confusion-grid.svg" alt="Base-rate funnel for 2,000 pipe-hours showing 1,990 normal hours and 10 real leaks producing 28 alarms, showing 9 real leaks in green and 19 false alarms in amber" class="lesson-diagram">

Overall accuracy is `(9 + 1,971) / 2,000 = 99.0%`, even lower than the always-normal rule's 99.5%. Even though the vendor triggered false alarms on only 0.95% of normal hours (19 / 1,990, or `FP / (FP + TN)`), 19 out of 28 crew dispatches (9 + 19) ended on a dry street.

=== step === concept
## Precision and Recall in Base R

Because accuracy hides those 19 wasted trips, operators track two separate ratios that focus directly on the rare event:

- **Precision** = `TP / (TP + FP)` (here, `9 / 28`): out of every alarm sent, what share are real leaks? Low precision burns crew time.
- **Recall** = `TP / (TP + FN)` (here, `9 / 10`): out of every real leak that happened, what share did the detector catch? Low recall leaves streets flooding.

Compute all three metrics from Oakridge's four counts:

```r
# Compute accuracy, precision, and recall from Oakridge's 4 counts
tp <- 9
fp <- 19
fn <- 1
tn <- 1971

accuracy <- (tp + tn) / (tp + fp + fn + tn)
precision <- tp / (tp + fp)
recall <- tp / (tp + fn)

round(c(accuracy = accuracy, precision = precision, recall = recall), 3)
#>  accuracy precision    recall 
#>     0.990     0.321     0.900 
```

Read the three numbers together: 99.0% accuracy hides the dispatch problem, 90.0% recall says 9 of 10 leaks were caught, and 32.1% precision warns that roughly two out of three alarms are false.

=== step === quiz
## Check: Set the Alert Inbox Precision

Set the slider to the vendor detector's precision in Oakridge's inbox (9 real leaks and 19 false alarms, 28 alarms total).

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":90, "answer":32, "tol":3, "label":"What percent of the 28 alarms are real leaks?", "unit":"%", "ok":"Spot on: 9 / 28 is 32.1%. Nearly two-thirds of all alarms are false even though overall accuracy is 99.0%.", "no":"Divide real leaks caught (9) by total alarms fired (9 + 19 = 28), then multiply by 100."}
::hint Ignore the 1,971 quiet normal hours; precision looks only at alarms that actually fired.
::hint Compute 9 / 28: it is just below one-third (33%).

=== step === quiz
## Check: Precision vs Recall

Complete the two metric definitions by placing the right term in each blank.

::fill-blank {"gate":true, "prompt":"Out of all alarms fired, ___ measures the share that are real leaks. Out of all real leaks that happened, ___ measures the share the detector caught.", "blanks":["precision","recall"], "bank":["precision","recall","accuracy","base rate"], "ok":"Correct: precision scores how trustworthy each alarm is, while recall scores how many real leaks get caught.", "no":"Precision uses total alarms (TP + FP) as its denominator; recall uses total actual leaks (TP + FN)."}
::hint Which metric warns crews about false alarms inside the inbox?
::hint Which metric tells engineers if real leaks slipped through undetected?

=== step === concept
## Why Rare Events Multiply False Alarms

You might wonder whether the vendor's rule was simply badly built. Keep the exact same detector quality fixed (90% recall and a 1% false-alarm rate on normal hours) across 2,000 pipe-hours, and only lower the leak rate from 10% down to 0.5%. Each calculation below runs across all three base rates at once:

```r
# Hold 90% recall and 1% false-alarm rate fixed as the leak rate shrinks
n <- 2000
rates <- c(0.10, 0.02, 0.005)
leaks <- n * rates
tp <- round(0.90 * leaks)
fp <- round(0.01 * (n - leaks))
tn <- n - leaks - fp
acc <- round((tp + tn) / n, 3)
prec <- round(tp / (tp + fp), 3)
data.frame(base_rate = rates, leaks = leaks, tp = tp, fp = fp, accuracy = acc, precision = prec)
#>   base_rate leaks  tp fp accuracy precision
#> 1     0.100   200 180 18    0.981     0.909
#> 2     0.020    40  36 20    0.988     0.643
#> 3     0.005    10   9 20    0.990     0.310
```

At 0.5%, rounding 1% of 1,990 normal hours gives 20 false alarms (nearly matching Oakridge's 19, where precision was 32.1%).

Look at the reversal: as leaks grow rarer, **precision plunges from 0.909 to 0.310** (90.9% to 31.0%) while **accuracy climbs from 0.981 to 0.990** (98.1% to 99.0%). One percent of a massive normal pile still dwarfs 90% of a tiny leak pile.

=== step === tryit
## Hands-On: Score a Second District

Oakridge tests the same leak rule in **Cedar Heights** over 1,000 pipe-hours containing 5 real leaks (0.5%). It catches 4 leaks, misses 1, leaves 979 normal hours quiet, and triggers 16 false alarms. Accuracy is 98.3%.

Replace each `____` to compute precision in `prec` and recall in `rec` using the variables `tp`, `fp`, and `fn` (not hard-coded numbers), and run the code to see what 98.3% accuracy hides.

```r
# Cedar Heights: 1,000 pipe-hours, 5 real leaks (0.5%)
tp <- 4
fp <- 16
fn <- 1
tn <- 979

# Compute precision (prec) and recall (rec) from the four counts
prec <- ____
rec <- ____
c(precision = prec, recall = rec)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:tp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tp[ \\t]*(?:<-|=)(?![=])|fp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fp[ \\t]*(?:<-|=)(?![=])|fn[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fn[ \\t]*(?:<-|=)(?![=])|prec[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prec[ \\t]*(?:<-|=)(?![=])|rec[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rec[ \\t]*(?:<-|=)(?![=])|prec[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tp[ \\t]*(?:<-|=)(?![=])|prec[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fp[ \\t]*(?:<-|=)(?![=])|rec[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*tp[ \\t]*(?:<-|=)(?![=])|rec[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fn[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*tp[ \\t]*(?:<-|=)[ \\t]*(?:4L?|[(][ \\t]*4L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fp[ \\t]*(?:<-|=)[ \\t]*(?:16L?|[(][ \\t]*16L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fn[ \\t]*(?:<-|=)[ \\t]*(?:1L?|[(][ \\t]*1L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prec[ \\t]*(?:<-|=)[ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fp|[(][ \\t]*fp[ \\t]*[)])|(?:fp|[(][ \\t]*fp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fp|[(][ \\t]*fp[ \\t]*[)])|(?:fp|[(][ \\t]*fp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fp|[(][ \\t]*fp[ \\t]*[)])|(?:fp|[(][ \\t]*fp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fp|[(][ \\t]*fp[ \\t]*[)])|(?:fp|[(][ \\t]*fp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\r?\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rec[ \\t]*(?:<-|=)[ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fn|[(][ \\t]*fn[ \\t]*[)])|(?:fn|[(][ \\t]*fn[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fn|[(][ \\t]*fn[ \\t]*[)])|(?:fn|[(][ \\t]*fn[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fn|[(][ \\t]*fn[ \\t]*[)])|(?:fn|[(][ \\t]*fn[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:tp|[(][ \\t]*tp[ \\t]*[)])[ \\t]*[+][ \\t]*(?:fn|[(][ \\t]*fn[ \\t]*[)])|(?:fn|[(][ \\t]*fn[ \\t]*[)])[ \\t]*[+][ \\t]*(?:tp|[(][ \\t]*tp[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\r?\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct: precision is 0.2 (20%, or 4 false alarms for every real leak) while recall is 0.8 (80%). Accuracy of 98.3% hid a flood of dry-street trips.", "no":"Wrap each denominator in parentheses and reference the count variables: precision divides tp by (tp + fp), and recall divides tp by (tp + fn)."}
::hint Precision is real leaks caught divided by total alarms fired. Recall is real leaks caught divided by total real leaks.
::hint Write tp / (tp + fp) for prec and tp / (tp + fn) for rec. Don't forget the parentheses around each sum.
::solution
```r
# Cedar Heights: 1,000 pipe-hours, 5 real leaks (0.5%)
tp <- 4
fp <- 16
fn <- 1
tn <- 979

# Compute precision (prec) and recall (rec) from the four counts
prec <- tp / (tp + fp)
rec <- tp / (tp + fn)
c(precision = prec, recall = rec)
```

=== step === quiz
## Check: Order the Detector Review

Put these four review actions in the order you should run them when evaluating a rare-event anomaly detector.

::reorder {"gate":true, "prompt":"Drag the four actions into order from first to last.", "ok":"Great sequence: identify the anomaly type first, tally the four outcomes, score precision and recall against the base rate, then decide how crews act.", "no":"Start by inspecting what pattern broke before you count detector outcomes or tune crew dispatch."}
- Check whether unusual readings are global, contextual, or local
- Count true positives, false positives, false negatives, and true negatives
- Compute precision and recall alongside the anomaly base rate
- Decide whether crews can handle the false-alarm volume
::hint First figure out what kind of odd reading you are actually trying to catch.
::hint You need the four raw counts (TP, FP, FN, TN) before you can compute precision and recall.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Chandola, V., Banerjee, A., and Kumar, V. (2009). [Anomaly Detection: A Survey](https://dl.acm.org/doi/10.1145/1541880.1541882). *ACM Computing Surveys*, 41(3), Article 15. Covers anomaly categories including point (global) and contextual anomalies across applied domains.
- NIST/SEMATECH e-Handbook of Statistical Methods. [Detection of Outliers](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm). Standard reference on spotting extreme values and handling baseline spread carefully.
- Google Developers. [Machine Learning Crash Course: Classification](https://developers.google.com/machine-learning/crash-course/classification/overview). Clear guide to confusion matrices, accuracy limits on imbalanced data, precision, and recall.
- R Core Team. [R: A Language and Environment for Statistical Computing](https://www.r-project.org/). Base R functions used for mean, standard deviation, distance, and detector scoring.

=== step === complete
## Lesson Complete

You can now tell global (point), contextual, and local (density) anomalies apart and explain why one global cutoff misses overnight spikes and isolated points that sit inside the global range yet outside tight clusters.

You can also compute accuracy, precision, and recall from the four outcome counts in base R and spot when a rare base rate turns 99% accuracy into a flood of false alarms.
