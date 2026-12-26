---
title: "Classification Lesson 1: kNN and the Curse of Dimensionality"
description: "Classify green-bean coffee lots from scratch with kNN in base R: Euclidean distance, train-only z-scores, choosing k, and why noisy dimensions collapse distance."
catalog_blurb: "Classify with kNN from scratch and measure why extra dimensions break distance"
post_type: LESSON
curriculum_id: "6.30.1"
course_id: "ds-classification"
course_title: "Classification in R"
course_lesson: "1"
course_total: "6"
course_landing: "R-Classification-Course.html"
course_prev: ""
course_next: "Naive-Bayes-for-Tabular-and-Text.html"
lesson_access: "free"
target_minutes: "16"
webr: true
mathjax: false
---

=== step === cover

## kNN and the Curse of Dimensionality

<img src="www/lesson-scenes/kNN-and-the-Curse-of-Dimensionality.webp" alt="Three emerald green coffee beans sit close beside an amber target bean on a flat grid while a compass caliper stretches toward two kraft-tan beans perched on a tall amber elevation step" class="lesson-scene-img">

Alder Street Roasters buys green coffee beans in 60-kilogram sacks and sorts each new lot into espresso or filter. The receiving bench records three numbers on every lot: bean moisture (percent), density (grams per liter), and growing elevation (meters).

A new lot matches recent filter beans on moisture (11.7% vs. 11.6%) and density (742 vs. 740 g/L), yet it grew 110 meters lower (1,300 vs. 1,410 m). Comparing raw numbers calls it espresso. Meanwhile the bench wants to log dozens of extra sensor columns.

How can a nearest-neighbor rule measure closeness fairly without letting elevation hijack the call or extra measurements drown out the signal?

=== step === concept

## Sort by Closeness, Not a Formula

Before fitting any formula, picture four labeled lots on the receiving bench plus the mystery incoming lot (`moisture = 11.7`, `density = 742`, `elevation = 1300`).

| Lot | Moisture (%) | Density (g/L) | Elevation (m) | Roast |
|---|---|---|---|---|
| L1 | 10.2 | 682 | 1280 | espresso |
| L2 | 10.5 | 690 | 1320 | espresso |
| L3 | 11.6 | 740 | 1410 | filter |
| L4 | 11.8 | 748 | 1450 | filter |

Rather than learning a single rule or equation ahead of time, **k-nearest neighbors (kNN)** keeps the labeled training lots on file. When a new lot arrives, it measures straight-line closeness to every stored lot, grabs the `k` closest neighbors, and predicts the majority label.

<img src="www/lesson-diagrams/kNN-and-the-Curse-of-Dimensionality/knn-2d-neighborhood.svg" alt="Four coffee lots and one new lot plotted by bean moisture and density. Dashed lines connect the new lot to its three closest neighbors: filter lots L3 and L4 and espresso lot L2, giving a two-to-one filter vote." class="lesson-diagram">

The plot stretches the horizontal moisture axis (10.0 to 12.0%) and vertical density axis (670 to 760 g/L) to fill the box, leaving elevation out for now. With `k = 3`, two of the three closest lots are filter (`L3` and `L4`), so the majority vote picks `filter`.

=== step === concept

## Measuring Straight-Line Distance in R

Now put elevation back in and compare filter lot `L3` (`11.6%`, `740 g/L`, `1410 m`) against the incoming lot (`11.7%`, `742 g/L`, `1300 m`) one column at a time: the raw gaps are `-0.1` percentage points, `-2` g/L, and `+110` m.

Square each gap in R so those negative and positive gaps never cancel:

```r
# Squared gap per feature between filter lot L3 and the new lot
gap_moisture <- 11.6 - 11.7
gap_density <- 740 - 742
gap_elev <- 1410 - 1300

sq_gaps <- c(moisture = gap_moisture^2, density = gap_density^2, elev = gap_elev^2)
sq_gaps
#> moisture  density     elev 
#>     0.01     4.00 12100.00
```

Moisture adds `0.01` and density adds `4.00`, while `+110` meters squares to `12100.00`. Adding those squared gaps and taking `sqrt()` gives **Euclidean distance**, the straight-line distance between two points.

=== step === quiz

## Quick Prediction: Who Wins the Raw Distance?

Using the raw bench numbers, compare espresso lot `L2` (`10.5`, `690`, `1320`) against filter lot `L3` (`11.6`, `740`, `1410`) for our new lot (`11.7`, `742`, `1300`). What does the R comparison below return?

::predict {"correct":1, "gate":true, "code":"sqrt((10.5 - 11.7)^2 + (690 - 742)^2 + (1320 - 1300)^2) < sqrt((11.6 - 11.7)^2 + (740 - 742)^2 + (1410 - 1300)^2)", "ok":"Right! Squaring a 110-meter gap produces 12,100, which dwarfs the squared gaps of L2 (1.44 + 2,704 + 400 = 3,105.44), so raw distance wrongly puts espresso closer.", "no":"Compare the squared elevation gaps first: L2 is 20 meters away (400), while L3 is 110 meters away (12,100)."}
- TRUE: espresso lot L2 looks closer than filter lot L3
- FALSE: filter lot L3 looks closer than espresso lot L2
- An error: R refuses to add percentages, g/L, and meters together
::hint R does not know the physical units of plain numbers, so it squares and adds them directly.
::hint Compute 52^2 + 20^2 for L2 and compare that sum with 110^2 for L3.

=== step === concept

## Why One Big Unit Hijacks Distance

Let us compute raw Euclidean distance from the new lot to all four training lots in R. Here `round(..., 2)` keeps two decimal places and `which.min()` returns the position of the smallest distance.

```r
# Raw 3-feature Euclidean distance from the new lot to all 4 stored lots
lots <- data.frame(
  moisture = c(10.2, 10.5, 11.6, 11.8),
  density = c(682, 690, 740, 748),
  elevation = c(1280, 1320, 1410, 1450),
  roast = c("espresso", "espresso", "filter", "filter")
)
d_raw <- sqrt((lots$moisture - 11.7)^2 +
              (lots$density - 742)^2 +
              (lots$elevation - 1300)^2)
round(d_raw, 2)
#> [1]  63.26  55.73 110.02 150.12
lots$roast[which.min(d_raw)]
#> [1] "espresso"
```

Both filter lots (`110.02` and `150.12`) look roughly twice as far away as both espresso lots (`63.26` and `55.73`). Even though moisture and density practically match `L3` (row 3), the raw distance picks `espresso` because one unit in meters gets the same weight as one percentage point of moisture.

Other distance metrics such as Manhattan, Mahalanobis, and cosine exist for specialized shapes of data, though Euclidean distance is the classic default once every feature shares a fair scale.

=== step === concept

## Putting Every Feature on One Scale

To give all three features the same footing, we measure each value in standard deviations from its training average. Start with elevation alone across our four training lots (`1280, 1320, 1410, 1450`): its training mean is `1365` m and its training standard deviation is `78.53` m (computed below).

Subtracting `1365` and dividing by `78.53` turns filter lot `L3` (row 3) into `(1410 - 1365) / 78.53 = +0.57` and the incoming (query) lot into `(1300 - 1365) / 78.53 = -0.83`.

That recipe is **z-score standardization**: `(x - mean(x)) / sd(x)`. Every column now measures how many standard deviations a lot sits above or below the training average.

Compute those same training means and standard deviations for all three features in R:

```r
# Training mean and standard deviation for all three coffee features
lots <- data.frame(
  moisture = c(10.2, 10.5, 11.6, 11.8),
  density = c(682, 690, 740, 748),
  elevation = c(1280, 1320, 1410, 1450),
  roast = c("espresso", "espresso", "filter", "filter")
)
round(c(m_mean = mean(lots$moisture), m_sd = sd(lots$moisture),
        d_mean = mean(lots$density), d_sd = sd(lots$density),
        e_mean = mean(lots$elevation), e_sd = sd(lots$elevation)), 2)
#>  m_mean    m_sd  d_mean    d_sd  e_mean    e_sd 
#>   11.03    0.79  715.00   33.80 1365.00   78.53
```

The training lots average `11.03%` moisture, `715.00` g/L density, and `1365.00` m elevation. Notice that elevation's spread (`78.53` m) is roughly 100 times wider than moisture's (`0.79%`) and over twice density's (`33.80` g/L), which is why raw units skew Euclidean distance.

=== step === quiz

## Quick Check: Reading a Z-Score

After z-score standardization, our incoming coffee lot gets an elevation z-score of `-0.83`. What does that value tell you?

::quiz {"correct":3, "gate":true, "ok":"Right! A negative z-score sits below the training mean, so -0.83 means 0.83 standard deviations below 1365 m.", "no":"Look at the numerator (x - mean(x)): values below the training mean subtract to a negative number, while values above it give a positive number."}
- It sits 0.83 meters below the training average elevation.
- It sits 0.83 standard deviations above the training average.
- It sits 0.83 standard deviations below the training average.
::hint Dividing by sd(x) converts meters into standard-deviation units.
::hint Check the sign when x (1300) is smaller than the training mean (1365).

=== step === concept

## Scaling L3 and the Incoming Lot

Now apply `(x - mean(x)) / sd(x)` across all three features for filter lot `L3` (row 3) and the incoming (query) lot (`11.7%`, `742` g/L, `1300` m), whose scaled values are `qm`, `qd`, and `qe`:

```r
# Z-scores for filter lot L3 (row 3) and the incoming query lot
lots <- data.frame(
  moisture = c(10.2, 10.5, 11.6, 11.8),
  density = c(682, 690, 740, 748),
  elevation = c(1280, 1320, 1410, 1450),
  roast = c("espresso", "espresso", "filter", "filter")
)
mz <- (lots$moisture - mean(lots$moisture)) / sd(lots$moisture)
dz <- (lots$density - mean(lots$density)) / sd(lots$density)
ez <- (lots$elevation - mean(lots$elevation)) / sd(lots$elevation)
qm <- (11.7 - mean(lots$moisture)) / sd(lots$moisture)
qd <- (742 - mean(lots$density)) / sd(lots$density)
qe <- (1300 - mean(lots$elevation)) / sd(lots$elevation)
round(c(mz = mz[3], dz = dz[3], ez = ez[3], qm = qm, qd = qd, qe = qe), 2)
#>    mz    dz    ez    qm    qd    qe 
#>  0.72  0.74  0.57  0.85  0.80 -0.83
```

The `110`-meter elevation gap shrinks to a `1.40` standard-deviation gap (`0.57` vs. `-0.83`), living on the exact same scale as moisture (`0.72` vs. `0.85`) and density (`0.74` vs. `0.80`).

=== step === concept

## Train-Only Scaling Prevents Leakage

Compute `mean()` and `sd()` using the **training lots only**, then apply those exact saved numbers to scale any incoming lot. Never fold test or incoming lots into the training average or spread, because that leaks future information into your model (and a single incoming lot has no spread of its own anyway).

Now compute straight-line Euclidean distance from the scaled incoming lot to all four scaled training lots:

```r
# Train-only z-scores and scaled Euclidean distances
lots <- data.frame(
  moisture = c(10.2, 10.5, 11.6, 11.8),
  density = c(682, 690, 740, 748),
  elevation = c(1280, 1320, 1410, 1450),
  roast = c("espresso", "espresso", "filter", "filter")
)
mz <- (lots$moisture - mean(lots$moisture)) / sd(lots$moisture)
dz <- (lots$density - mean(lots$density)) / sd(lots$density)
ez <- (lots$elevation - mean(lots$elevation)) / sd(lots$elevation)
qm <- (11.7 - mean(lots$moisture)) / sd(lots$moisture)
qd <- (742 - mean(lots$density)) / sd(lots$density)
qe <- (1300 - mean(lots$elevation)) / sd(lots$elevation)
d_std <- sqrt((mz - qm)^2 + (dz - qd)^2 + (ez - qe)^2)
round(d_std, 2)
#> [1] 2.61 2.17 1.41 1.92
lots$roast[which.min(d_std)]
#> [1] "filter"
```

Once every feature lives in standard-deviation units, `L3` (row 3) drops from its raw distance `110.02` down to `1.41` and `L4` drops to `1.92`. The nearest neighbor flips from `espresso` to `filter`, matching what bean moisture and density showed all along.

=== step === quiz

## Order the Scaled kNN Pipeline

Drag these four steps into the correct sequence for classifying one incoming coffee lot with scaled kNN.

::reorder {"gate":true, "prompt":"Put the steps of train-only z-score kNN in order from first to last:", "ok":"Spot on! You lock in training means and SDs first, scale both splits with those same values, measure distance, and then sort to take the top k votes.", "no":"Remember: you must calculate the training mean and SD before scaling, and you must scale before computing Euclidean distance."}
- Compute each feature mean and SD using the training lots only.
- Scale both the training lots and the new lot with those training means and SDs.
- Measure Euclidean distance from the new lot to every scaled training lot.
- Sort the distances smallest to largest and let the first k labels vote.
::hint Step 1 protects against data leakage by ignoring the incoming lot when computing averages and spreads.
::hint Sorting distances comes right before tallying the k neighbor labels.

=== step === concept

## Finding the k Closest Neighbors

Scaling fixed our units, but so far we checked only the single closest lot (`k = 1`). Next, see how checking `k` neighbors protects against a noisy training lot.

We inspect 12 coffee lots on `moisture` and `density` alone, dropping elevation for clarity. One oddball espresso lot sits inside the filter cluster (`moisture = 11.5`, `density = 736`), and our query sits nearby at `(11.5, 734)`.

Below, `rep("espresso", 6)` repeats a label six times to build `roast`. Then `order(dists)` returns row positions from smallest distance to largest (unlike `sort()`, which drops positions), so `order(dists)[1:3]` pulls the 3 closest rows:

```r
# Scale 12 coffee lots and inspect the 3 closest row indices and labels
tr <- data.frame(
  moisture = c(10.1, 10.4, 10.6, 10.3, 10.7, 11.5, 11.3, 11.7, 11.9, 11.4, 11.8, 11.6),
  density = c(678, 684, 690, 696, 702, 736, 722, 738, 744, 730, 750, 742),
  roast = c(rep("espresso", 6), rep("filter", 6))
)
mz <- (tr$moisture - mean(tr$moisture)) / sd(tr$moisture)
dz <- (tr$density - mean(tr$density)) / sd(tr$density)
qm <- (11.5 - mean(tr$moisture)) / sd(tr$moisture)
qd <- (734 - mean(tr$density)) / sd(tr$density)
dists <- sqrt((mz - qm)^2 + (dz - qd)^2)
nn <- order(dists)[1:3]
nn
#> [1]  6 10 12
tr$roast[nn]
#> [1] "espresso" "filter"   "filter"
```

Row `6` is the oddball espresso lot at `(11.5, 736)`, while rows `10` and `12` are nearby filter lots.

=== step === concept

## Tallying the Majority Vote

Once `order(dists)[1:3]` picks those three closest row positions, `table()` tallies their labels and names each count by its class. Finally, `which.max(votes)` returns the winning count's position, and `names()` pulls out its class label as plain text.

```r
# Tally majority votes at k = 3 on the 12 coffee lots
tr <- data.frame(
  moisture = c(10.1, 10.4, 10.6, 10.3, 10.7, 11.5, 11.3, 11.7, 11.9, 11.4, 11.8, 11.6),
  density = c(678, 684, 690, 696, 702, 736, 722, 738, 744, 730, 750, 742),
  roast = c(rep("espresso", 6), rep("filter", 6))
)
mz <- (tr$moisture - mean(tr$moisture)) / sd(tr$moisture)
dz <- (tr$density - mean(tr$density)) / sd(tr$density)
qm <- (11.5 - mean(tr$moisture)) / sd(tr$moisture)
qd <- (734 - mean(tr$density)) / sd(tr$density)
dists <- sqrt((mz - qm)^2 + (dz - qd)^2)
votes <- table(tr$roast[order(dists)[1:3]])
votes
#> 
#> espresso   filter 
#>        1        2
names(which.max(votes))
#> [1] "filter"
```

At `k = 3`, the two surrounding filter lots outvote the lone oddball espresso lot (`2` filter vs. `1` espresso), so the prediction stays `filter`.

=== step === quiz

## Quick Check: What Does order() Return?

In the 12-lot example above, `dists` holds the scaled distance from the incoming lot to each training lot. What does `order(dists)[1:3]` return?

::quiz {"correct":2, "gate":true, "ok":"Right! order() returns the row positions sorted from smallest distance to largest, which lets you look up the matching labels with tr$roast[nn].", "no":"Remember the difference between sort() and order(): sort() returns the distance values themselves, while order() returns their row positions."}
- The 3 smallest distance values, sorted from lowest to highest.
- The row positions of the 3 smallest distances, so you can index tr$roast.
- The 3 roast labels arranged in alphabetical order.
::hint You need row indices to grab the matching labels out of tr$roast.
::hint Compare what nn printed: 6, 10, 12.

=== step === concept

## Comparing k = 1, 3, and 5

Now loop over `k = 1, 3, and 5` on those same 12 lots to watch the prediction change. Because an R vector holds one data type, `c(k = k, winner = ...)` turns the number `k` into quoted text such as `"1"` to match the text label.

```r
# Compare majority-vote winners at k = 1, 3, and 5
tr <- data.frame(
  moisture = c(10.1, 10.4, 10.6, 10.3, 10.7, 11.5, 11.3, 11.7, 11.9, 11.4, 11.8, 11.6),
  density = c(678, 684, 690, 696, 702, 736, 722, 738, 744, 730, 750, 742),
  roast = c(rep("espresso", 6), rep("filter", 6))
)
mz <- (tr$moisture - mean(tr$moisture)) / sd(tr$moisture)
dz <- (tr$density - mean(tr$density)) / sd(tr$density)
qm <- (11.5 - mean(tr$moisture)) / sd(tr$moisture)
qd <- (734 - mean(tr$density)) / sd(tr$density)
dists <- sqrt((mz - qm)^2 + (dz - qd)^2)
for (k in c(1, 3, 5)) {
  votes <- table(tr$roast[order(dists)[1:k]])
  print(c(k = k, winner = names(which.max(votes))))
}
#>          k     winner 
#>        "1" "espresso" 
#>        k   winner 
#>      "3" "filter" 
#>        k   winner 
#>      "5" "filter"
```

Checking only `k = 1` copies the oddball espresso lot. At `k = 3` and `k = 5`, the surrounding filter lots win.

Two practical tips help with two-class voting: pick an odd `k` (such as `3`, `5`, or `7`) to avoid 50-50 ties, and remember that `names(which.max(votes))` breaks any tie by picking the label that appears first alphabetically in `table()`.

=== step === concept

## How k Trades Off Wiggly Noise vs. Oversmoothing

Changing `k` exposes the **bias-variance tradeoff** built directly into nearest-neighbor voting. The diagram below plots real kNN decision regions for one set of 18 coffee lots repeated across all three panels (11 espresso, 7 filter, with one noisy espresso lot tucked inside the filter cloud).

<img src="www/lesson-diagrams/kNN-and-the-Curse-of-Dimensionality/knn-k-bias-variance.svg" alt="Three side-by-side 2D plots of 18 coffee lots showing real kNN decision regions. At k equals 1 a jagged amber island wraps around a noisy espresso dot; at k equals 5 the boundary separates the two groups cleanly; at k equals 15 the larger espresso group dominates the entire plot." class="lesson-diagram">

- **Tiny k (overfitting, such as k = 1):** low bias, high variance. Every noisy training dot carves its own little island, so moving one row changes the boundary sharply.
- **Moderate k (such as k = 5):** balanced. Single outliers get outvoted while the real gap between espresso and filter stays intact.
- **Huge k (underfitting, such as k = 15):** high bias, low variance. Because nearly the whole dataset votes on every query, the larger class (espresso, 11 vs. 7) swallows the filter region.

=== step === quiz

## Fill in the Bias-Variance Rule

Complete this sentence linking `k` to overfitting and underfitting.

::fill-blank {"gate":true, "prompt":"With k = 1, kNN copies the single closest row, giving high ___ and a jagged boundary. Raising k too far averages too many distant rows, increasing ___ and blurring real patterns.", "blanks":["variance","bias"], "bank":["variance","bias","elevation","density"], "ok":"Exactly right! Small k reacts strongly to noise (high variance), while overly large k flattens away real structure (high bias).", "no":"Remember: reacting wildly to one noisy row is variance; missing the real pattern by averaging too broadly is bias."}
::hint Overfitting noisy individual dots is the hallmark of high variance.
::hint Oversmoothing toward the overall majority class introduces systematic bias.

=== step === tryit

## Try It: Build a One-Query kNN Vote

Below are six pre-scaled training lots (`moist_z`, `dens_z`, `roast`), one pre-scaled incoming lot (`q_moist`, `q_dens`), and `k <- 3`.

Replace the two `____` blanks to:
1. Compute the Euclidean distance from the query lot to each training lot using `sqrt()`.
2. Find the row positions of the `k` smallest distances using `order()` and `1:k`.

```r
# Pre-scaled training lots and one incoming lot (k = 3)
moist_z <- c(-1.2, -0.8, -0.6, 0.7, 0.9, 1.1)
dens_z <- c(-1.1, -0.9, -0.5, 0.6, 1.0, 1.2)
roast <- c("espresso", "espresso", "espresso", "filter", "filter", "filter")
q_moist <- 0.5
q_dens <- 0.4
k <- 3

dists <- ____
nn <- ____
votes <- table(roast[nn])
names(which.max(votes))
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*\\n[ \\t]*> )(?![ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*#[^\\n]*\\bdists[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*#[^\\n]*\\bnn[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bdists[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bdists[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bnn[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bnn[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bnn[ \\t]*(?:<-|=)(?![=])[^\\n#]*\\bdists\\b[\\s\\S]*\\bdists[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\bdists[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sqrt[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:[(][ \\t\\r\\n]*(?:moist_z[ \\t]*-[ \\t]*q_moist|q_moist[ \\t]*-[ \\t]*moist_z)[ \\t\\r\\n]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t\\r\\n]*\\+[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:dens_z[ \\t]*-[ \\t]*q_dens|q_dens[ \\t]*-[ \\t]*dens_z)[ \\t\\r\\n]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t\\r\\n]*(?:dens_z[ \\t]*-[ \\t]*q_dens|q_dens[ \\t]*-[ \\t]*dens_z)[ \\t\\r\\n]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t\\r\\n]*\\+[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:moist_z[ \\t]*-[ \\t]*q_moist|q_moist[ \\t]*-[ \\t]*moist_z)[ \\t\\r\\n]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2)[ \\t\\r\\n]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*\\bnn[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?order[ \\t\\r\\n]*[(][ \\t\\r\\n]*dists(?:[ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t\\r\\n]*[)][ \\t]*\\x5B[ \\t]*(?:1[ \\t]*:[ \\t]*(?:k|3)|seq_len[ \\t]*[(][ \\t]*(?:k|3)[ \\t]*[)]|c[ \\t]*[(][ \\t]*1[ \\t]*,[ \\t]*2[ \\t]*,[ \\t]*3[ \\t]*[)])[ \\t]*\\x5D|(?:utils::)?head[ \\t]*[(][ \\t]*(?:base::)?order[ \\t\\r\\n]*[(][ \\t\\r\\n]*dists(?:[ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t\\r\\n]*[)][ \\t]*,[ \\t]*(?:k|3)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work! You computed Euclidean distance across both scaled features, grabbed the 3 nearest row indices with order(), and predicted filter.", "no": "Check both blanks: dists needs sqrt((moist_z - q_moist)^2 + (dens_z - q_dens)^2), and nn needs order(dists)[1:k] (not sort())."}
::hint Subtract q_moist from moist_z, square it, add the squared density gap, and wrap the sum in sqrt().
::hint Use order(dists)[1:k] to keep the row positions of the 3 smallest distances.
::solution
```r
# Pre-scaled training lots and one incoming lot (k = 3)
moist_z <- c(-1.2, -0.8, -0.6, 0.7, 0.9, 1.1)
dens_z <- c(-1.1, -0.9, -0.5, 0.6, 1.0, 1.2)
roast <- c("espresso", "espresso", "espresso", "filter", "filter", "filter")
q_moist <- 0.5
q_dens <- 0.4
k <- 3

dists <- sqrt((moist_z - q_moist)^2 + (dens_z - q_dens)^2)
nn <- order(dists)[1:k]
votes <- table(roast[nn])
names(which.max(votes))
#> [1] "filter"
```

=== step === concept

## Why Extra Columns Stretch Every Neighborhood

Suppose someone at Alder Street Roasters suggests tossing 50 extra columns into kNN: sack stitch color, invoice digits, last Tuesday's humidity, and so on. More data sounds safer, yet adding dimensions quietly destroys what "nearby" means.

Picture points spread evenly inside a unit shape where every axis runs from `0` to `1`:

- In **1D** (a line), a `0.10` slice covers `10%` of the length.
- In **2D** (a square), a `0.10` slice on both axes covers only `0.10 * 0.10 = 0.01` (`1%`) of the area.
- In **3D** (a cube), a `0.10` slice on all three axes shrinks to `0.10^3 = 0.001` (`0.1%`) of the volume.

Every extra column multiplies fractions smaller than `1`, so a tight window around your query quickly turns nearly empty.

=== step === concept

## The Cube-Side Formula and the Curse of Dimensionality

To keep `10%` (`0.10`) of the points inside a box of side length `s` across `d` dimensions, you need `s^d = 0.10`. Solving for `s` gives `s = 0.10^(1 / d)`:

- In **2D** (a square), `0.10^(1 / 2) = 0.316`, rounding to `0.32` (`0.32 * 0.32 = 0.102`).
- In **3D** (a cube), `0.10^(1 / 3) = 0.464`, rounding to `0.46` (`0.46^3 = 0.097`).

| Dimensions (`d`) | Formula | Fraction of each axis needed |
|---|---|---|
| 1 | `0.10^(1 / 1)` | 0.10 (10%) |
| 2 | `0.10^(1 / 2)` | 0.32 (32%) |
| 3 | `0.10^(1 / 3)` | 0.46 (46%) |

```r
# Side length needed to capture 10% of volume in 1D, 2D, and 3D
dims <- c(1, 2, 3)
round(0.10^(1 / dims), 2)
#> [1] 0.10 0.32 0.46
```

By 3D, a `10%` cube must already stretch across almost half (`46%`) of every axis. That stretching is the start of the **curse of dimensionality**.

=== step === quiz

## Estimate the 10-Dimensional Neighborhood

Using that same rule `0.10^(1 / d)`, slide to estimate what fraction of each axis a cube must span in **10 dimensions** just to hold `10%` of the volume.

::slider-guess {"gate":true, "min":0.1, "max":1.0, "step":0.01, "start":0.46, "answer":0.79, "tol":0.06, "label":"Fraction of each axis needed in 10D (0.10 to 1.00)", "unit":"", "ok":"Close! 0.10^(1/10) is 0.79, meaning a 10% neighborhood must stretch across 79% of every single measurement axis.", "no":"Look at how fast the fraction climbed from 0.10 (1D) to 0.32 (2D) to 0.46 (3D). At 10D it is much closer to 1.0 than 0.5."}
::hint Raising 0.10 to the 1/10 power asks: what number multiplied by itself 10 times equals 0.10?
::hint Check 0.8 * 0.8 = 0.64, then keep multiplying 10 times; 0.8^10 is about 0.11.

=== step === concept

## Setting Up 100 Random Points in 2D

In 10 dimensions, a 10% neighborhood already spans `79%` of every axis (and `95%` at 50 dimensions). Next, simulate 100 random points inside a flat 2D unit square so we can measure how neighbor distances behave as dimensions climb.

Here `set.seed(42)` makes the draw reproducible, and `matrix(runif(100 * 2), nrow = 100, ncol = 2)` packs 100 random points into rows. Then `pts[1, ]` pulls row 1 as `query`, while `pts[-1, ]` keeps the other 99 rows.

Below, `dim()` prints rows then columns, and `sqrt(sum((others[1, ] - query)^2))` computes the exact same Euclidean distance across any number of columns (sum of squared gaps, then square root):

```r
# Build 100 random 2D points, separate row 1, and inspect row 1 of others
set.seed(42)
pts <- matrix(runif(100 * 2), nrow = 100, ncol = 2)
query <- pts[1, ]
others <- pts[-1, ]
dim(others)
#> [1] 99  2
round(sqrt(sum((others[1, ] - query)^2)), 3)
#> [1] 0.41
```

`others` holds `99` remaining 2D points, and the first one sits at distance `0.41` from `query`.

=== step === concept

## Measuring Nearest vs. Farthest in 2D

A second symptom of the curse compares the closest neighbor to the farthest by dividing `min(ds) / max(ds)`: a ratio near `0` means the closest point is clearly nearer than the farthest, while a ratio near `1` means every point sits at almost the same distance.

Now measure that distance from `query` to all `99` rows of `others` and store the results in `ds`. Here `numeric(nrow(others))` reserves `99` slots and `seq_len(nrow(others))` counts `1` through `99`:

```r
# Nearest-to-farthest distance ratio for 100 points in a 2D unit square
set.seed(42)
pts <- matrix(runif(100 * 2), nrow = 100, ncol = 2)
query <- pts[1, ]
others <- pts[-1, ]
ds <- numeric(nrow(others))
for (i in seq_len(nrow(others))) {
  ds[i] <- sqrt(sum((others[i, ] - query)^2))
}
round(c(nearest = min(ds), farthest = max(ds), ratio = min(ds) / max(ds)), 3)
#>  nearest farthest    ratio 
#>    0.049    0.965    0.050
```

In 2D, the nearest point sits at `0.049` while the farthest sits at `0.965`, giving a tiny ratio (`min(ds) / max(ds)`) of `0.050` (`5%`). Neighbors are sharply separated from distant points.

=== step === concept

## Running the Same Check in 50D

Now run that exact same pattern in **50 dimensions**. Only `2` changes to `50`, so `sqrt(sum((others[i, ] - query)^2))` now sums 50 squared coordinate gaps at once:

```r
# Nearest-to-farthest distance ratio for 100 points in a 50D unit cube
set.seed(42)
pts <- matrix(runif(100 * 50), nrow = 100, ncol = 50)
query <- pts[1, ]
others <- pts[-1, ]
ds <- numeric(nrow(others))
for (i in seq_len(nrow(others))) {
  ds[i] <- sqrt(sum((others[i, ] - query)^2))
}
round(c(nearest = min(ds), farthest = max(ds), ratio = min(ds) / max(ds)), 3)
#>  nearest farthest    ratio 
#>    2.367    3.360    0.704
```

Jumping from `2` to `50` dimensions pushes `min(ds) / max(ds)` from `0.050` all the way to `0.704`. Even out of 99 random points, the nearest point is already `70.4%` as far away as the farthest (`2.367` vs. `3.360`).

=== step === quiz

## Quick Check: Nearest vs. Farthest as Dimensions Grow

When you jump from `2` random dimensions to `50`, what happens to the distance ratio `min(ds) / max(ds)`?

::quiz {"correct":2, "gate":true, "ok":"Right! As dimensions grow, min(ds) / max(ds) climbs toward 1, so the closest point and farthest point become nearly indistinguishable.", "no":"Compare the two ratios we just measured: 0.050 in 2D versus 0.704 in 50D."}
- It drops toward 0, making the nearest neighbor stand out more sharply.
- It climbs toward 1, making nearest and farthest points nearly indistinguishable.
- It stays fixed around 0.50 because every axis runs from 0 to 1.
::hint In 2D the nearest point was 5% as far as the farthest; in 50D it reached 70.4%.
::hint A ratio near 1 means min(ds) and max(ds) are nearly equal.

=== step === concept

## Sweeping From 2 to 200 Dimensions

Now repeat that exact measurement across `dims = c(2, 5, 10, 50, 200)`. Here `seq_along(dims)` steps through positions `1` to `5` so each dimension count stores its ratio in `ratios[j]`.

```r
# Compare nearest / farthest distance ratio as dimensions grow
set.seed(42)
dims <- c(2, 5, 10, 50, 200)
ratios <- numeric(length(dims))
for (j in seq_along(dims)) {
  pts <- matrix(runif(100 * dims[j]), nrow = 100, ncol = dims[j])
  query <- pts[1, ]
  others <- pts[-1, ]
  ds <- numeric(nrow(others))
  for (i in seq_len(nrow(others))) {
    ds[i] <- sqrt(sum((others[i, ] - query)^2))
  }
  ratios[j] <- min(ds) / max(ds)
}
data.frame(dims = dims, ratio = round(ratios, 3))
#>   dims ratio
#> 1    2 0.050
#> 2    5 0.166
#> 3   10 0.257
#> 4   50 0.673
#> 5  200 0.822
```

In 2 dimensions, the nearest neighbor is only `5%` as far away as the farthest point (`0.050`). By 200 dimensions, it reaches `82.2%` (`0.822`), while the 50D draw shifts slightly from `0.704` to `0.673` because the loop consumes earlier random draws first. When every point sits at roughly the same distance, "nearest" stops meaning anything special.

=== step === widget

## Watch the Distance Ratio Climb Toward 1

Switch between `bar` and `line` below to inspect the exact simulated `min(ds) / max(ds)` ratios from the 100-point cube, or click Run to plot the same data in R. The `bar` view spaces the five dimension counts evenly, while `line` exposes the true numeric spacing: a steep climb from `2` to `50` before flattening toward `1`.

::widget chart-plotter {"data":[{"x":2,"y":0.05},{"x":5,"y":0.166},{"x":10,"y":0.257},{"x":50,"y":0.673},{"x":200,"y":0.822}],"geoms":["bar","line"],"x":"dims","y":"ratio","code":{"bar":"ggplot(df, aes(factor(dims), ratio)) +\n  geom_col()","line":"ggplot(df, aes(dims, ratio)) +\n  geom_line() +\n  geom_point()"}}

As dimensions multiply, the relative gap `(max - min) / max` between your closest and farthest neighbor shrinks toward zero, pushing `min(ds) / max(ds)` toward `1`. At the same time, both raw distances grow because `sqrt()` sums more squared gaps, jumping from under `1` in 2D to over `2.3` in 50D.

=== step === quiz

## Match Each Setting to Its Geometric Effect

Connect each dimensionality scenario on the left with what happens to neighborhoods and distances on the right.

::match {"gate":true, "prompt":"Match each scenario to its matching geometric result:", "pairs":[["1D line (10% of volume)","Neighborhood spans 10% of the axis"],["10D cube (10% of volume)","Neighborhood spans 79% of every axis"],["2 random dimensions","Nearest point is far closer than farthest"],["200 random dimensions","Nearest-to-farthest ratio nears 1"]],"ok":"Clean match! As dimensions grow, local neighborhoods stretch across nearly every axis and all pairwise distances bunch together.", "no":"Recall the table and simulation: 1D needs 0.10, 10D needs 0.79, 2D gave a ratio of 0.050, and 200D jumped to 0.822."}
::hint Low-dimensional spaces preserve sharp gaps between close and distant points.
::hint Use 0.10^(1/1) = 0.10 and 0.10^(1/10) = 0.79 for the first two pairs.

=== step === tryit

## Try It: Compute the Nearest-to-Farthest Ratio

Here are 100 random points in a 50-dimensional unit cube (`pts`), with row 1 pulled out as `query` and the other 99 rows saved in `others`.

Replace the two `____` blanks to:
1. Compute the Euclidean distance from `others[i, ]` to `query` using `sqrt()` and `sum()`.
2. Store the nearest-to-farthest distance ratio using `min()` and `max()`.

```r
# 100 random points in a 50-dimensional unit cube
set.seed(7)
pts <- matrix(runif(100 * 50), nrow = 100, ncol = 50)
query <- pts[1, ]
others <- pts[-1, ]
dists <- numeric(nrow(others))

for (i in seq_len(nrow(others))) {
  dists[i] <- ____
}

ratio <- ____
round(ratio, 3)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*\\n[ \\t]*> )(?![ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*#[^\\n]*\\bdists[ \\t]*\\x5B[^\\n]*(?:<-|=)(?![=]))(?![\\s\\S]*#[^\\n]*\\bratio[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bdists[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bdists[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bratio[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bratio[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bratio[ \\t]*(?:<-|=)(?![=])[^\\n#]*\\bdists\\b[\\s\\S]*\\bdists[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\bdists[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sqrt[ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:base::)?sum[ \\t\\r\\n]*[(][ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:others[ \\t]*\\x5B[ \\t]*i[ \\t]*,[ \\t]*\\x5D[ \\t]*-[ \\t]*query|query[ \\t]*-[ \\t]*others[ \\t]*\\x5B[ \\t]*i[ \\t]*,[ \\t]*\\x5D)[ \\t\\r\\n]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)][ \\t]*(?:[;}]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*\\bratio[ \\t]*(?:<-|=)[ \\t]*(?:base::)?min[ \\t]*[(][ \\t]*dists(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:base::)?max[ \\t]*[(][ \\t]*dists(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Great job! At 50 dimensions the closest of 99 random points is already 71.2% as far away as the farthest point.", "no": "Check both blanks: dists[i] needs sqrt(sum((others[i, ] - query)^2)), and ratio needs min(dists) / max(dists) (nearest divided by farthest)."}
::hint Subtract query from others[i, ], square the vector, wrap in sum(), and take sqrt().
::hint Divide min(dists) by max(dists) so a ratio near 1 means all points are nearly equidistant.
::solution
```r
# 100 random points in a 50-dimensional unit cube
set.seed(7)
pts <- matrix(runif(100 * 50), nrow = 100, ncol = 50)
query <- pts[1, ]
others <- pts[-1, ]
dists <- numeric(nrow(others))

for (i in seq_len(nrow(others))) {
  dists[i] <- sqrt(sum((others[i, ] - query)^2))
}

ratio <- min(dists) / max(dists)
round(ratio, 3)
#> [1] 0.712
```

=== step === concept

## Building Two Signal Columns

That geometry hits test accuracy right away. We simulate `80` training lots and `60` test lots where only two signal columns separate espresso from filter, before adding any noise.

Below, `y_tr` and `y_te` hold the roast labels: `each = 40` creates 40 `"espresso"` followed by 40 `"filter"` (and `each = 30` does the same for test).

Next, `s_tr` and `s_te` hold per-row means (`-0.8` for espresso, `+0.8` for filter), passed into `rnorm(n, mean, sd)` to draw normal random values with spread `0.9`. Finally, `cbind()` stacks those columns side by side into a matrix:

```r
# Simulate labels and 2 signal columns for 80 training and 60 test lots
set.seed(7)
y_tr <- rep(c("espresso", "filter"), each = 40)
y_te <- rep(c("espresso", "filter"), each = 30)
s_tr <- rep(c(-0.8, 0.8), each = 40)
s_te <- rep(c(-0.8, 0.8), each = 30)
sig_tr <- cbind(rnorm(80, s_tr, 0.9), rnorm(80, s_tr, 0.9))
sig_te <- cbind(rnorm(60, s_te, 0.9), rnorm(60, s_te, 0.9))
dim(sig_tr)
#> [1] 80  2
round(c(sd_col1 = sd(sig_tr[, 1]), sd_col2 = sd(sig_tr[, 2])), 2)
#> sd_col1 sd_col2 
#>    1.15    1.14
```

Each class has within-class spread `0.9`, and pooling espresso (centered at `-0.8`) with filter (centered at `+0.8`) lifts the overall column SD to about `1.15` (while `dim(sig_tr)` confirms `80` rows by `2` signal columns).

We skip z-score scaling in this noise experiment because both signal columns (`sd` near `1.15`) and the noise columns we add next (`sd` near `1`) already share a similar unit scale, so no single unit hijacks distance.

=== step === concept

## Attaching 80 Pure Noise Columns

Now attach `80` uninformative noise columns right beside those two signal columns using `cbind()` and `matrix(rnorm(...))`. When `mean` and `sd` are omitted, `rnorm()` defaults to `mean = 0` and `sd = 1`:

```r
# Build 2 signal columns plus 80 pure noise columns
set.seed(7)
y_tr <- rep(c("espresso", "filter"), each = 40)
y_te <- rep(c("espresso", "filter"), each = 30)
s_tr <- rep(c(-0.8, 0.8), each = 40)
s_te <- rep(c(-0.8, 0.8), each = 30)
X_tr <- cbind(rnorm(80, s_tr, 0.9), rnorm(80, s_tr, 0.9), matrix(rnorm(80 * 80), 80, 80))
X_te <- cbind(rnorm(60, s_te, 0.9), rnorm(60, s_te, 0.9), matrix(rnorm(60 * 80), 60, 80))
dim(X_tr)
#> [1] 80 82
dim(X_te)
#> [1] 60 82
round(X_tr[1, 1:4], 2)
#> [1]  1.26 -0.49  0.35 -0.41
```

`dim()` reports rows first and columns second: `80` training lots by `82` columns (`2` signal plus `80` noise) in `X_tr`, and `60` test lots by `82` columns in `X_te`.

In row 1 of `X_tr`, the first two values (`1.26`, `-0.49`) are that espresso lot's noisy signal draws (centered at `-0.8` with `sd = 0.9`, so one draw can land positive), followed by two pure-noise draws (`0.35`, `-0.41`).

=== step === quiz

## Quick Prediction: Effect of 80 Noise Columns

Before scoring 5-NN on the `60` test lots, what do you expect to happen when we keep those `2` signal columns untouched and tack on `80` pure-noise columns?

::quiz {"correct":1, "gate":true, "ok":"Right! Random columns add squared gaps that bury the two signal columns, pulling test accuracy sharply down toward a coin flip.", "no":"Remember how distances behaved in high dimensions: 80 unrelated columns add random squared gaps on top of the 2 useful ones, so true neighbors get scrambled."}
- Test accuracy drops sharply toward a coin flip.
- Test accuracy stays almost unchanged because the two signal columns are still there.
- Test accuracy rises because 5-NN gets 82 columns instead of 2.
::hint Every column contributes equally to Euclidean distance, whether it carries signal or pure noise.
::hint Compare 2 useful squared gaps against 80 random squared gaps inside sqrt().

=== step === concept

## Fast Matrix Distances on Three Lots

Before looping over all 60 test lots, try a fast matrix shortcut on the first three training lots (`X_tr[1:3, 1:2]`) against test lot 1 (`X_te[1, 1:2]`).

Because R subtracts a vector down each column rather than across rows, `t()` flips that `3 x 2` slice into a `2 x 3` matrix: row 1 holds feature 1 and row 2 holds feature 2 across the three lots.

Subtracting `X_te[1, 1:2]` aligns both features across all three columns at once, avoiding a nested 80-row inner `for` loop. Next, `colSums()` adds each column's squared gaps so `sqrt()` returns all three Euclidean distances together:

```r
# Compute 3 Euclidean distances at once without an inner for loop
set.seed(7)
s_tr <- rep(c(-0.8, 0.8), each = 40)
s_te <- rep(c(-0.8, 0.8), each = 30)
X_tr <- cbind(rnorm(80, s_tr, 0.9), rnorm(80, s_tr, 0.9), matrix(rnorm(80 * 80), 80, 80))
X_te <- cbind(rnorm(60, s_te, 0.9), rnorm(60, s_te, 0.9), matrix(rnorm(60 * 80), 60, 80))
diffs <- t(X_tr[1:3, 1:2]) - X_te[1, 1:2]
round(diffs, 2)
#>      [,1]  [,2]  [,3]
#> [1,] 0.86 -2.28 -1.83
#> [2,] 0.87  0.56  0.59
round(sqrt(colSums(diffs^2)), 3)
#> [1] 1.219 2.349 1.919
```

Row 1 of `diffs` holds the feature-1 gaps for training lots 1, 2, and 3; row 2 holds their feature-2 gaps. Squaring, summing down each column, and taking `sqrt()` returns their three Euclidean distances (`1.219`, `2.349`, and `1.919`) in one expression.

=== step === concept

## Scoring 5-NN on the Two Signal Columns

Plug that same distance expression into a `for (i in 1:60)` loop over all 60 test lots using only the two signal columns (`X_tr[, 1:2]` and `X_te[i, 1:2]`). The only new line is `hits <- hits + (pred == y_te[i])`: logical checks count as numbers in R (`TRUE = 1`, `FALSE = 0`), so `hits` tallies every correct test prediction.

```r
# Score 5-NN test accuracy using only the 2 signal columns
set.seed(7)
y_tr <- rep(c("espresso", "filter"), each = 40)
y_te <- rep(c("espresso", "filter"), each = 30)
s_tr <- rep(c(-0.8, 0.8), each = 40)
s_te <- rep(c(-0.8, 0.8), each = 30)
X_tr <- cbind(rnorm(80, s_tr, 0.9), rnorm(80, s_tr, 0.9), matrix(rnorm(80 * 80), 80, 80))
X_te <- cbind(rnorm(60, s_te, 0.9), rnorm(60, s_te, 0.9), matrix(rnorm(60 * 80), 60, 80))
hits <- 0
for (i in 1:60) {
  ds <- sqrt(colSums((t(X_tr[, 1:2]) - X_te[i, 1:2])^2))
  nn <- order(ds)[1:5]
  pred <- names(which.max(table(y_tr[nn])))
  hits <- hits + (pred == y_te[i])
}
c(hits = hits, test_acc = round(hits / 60, 3))
#>     hits test_acc 
#>   53.000    0.883
```

With only the two real signal columns, 5-NN gets `53 / 60` right: a baseline test accuracy of `0.883` (`88.3%`).

=== step === concept

## Sweeping From 0 to 80 Noise Columns

To watch accuracy drop as noise climbs, wrap that same inner check in an outer loop across `noise_grid <- c(0, 5, 20, 80)`. Only `cols <- 1:(2 + noise_grid[j])` and the outer `for (j in seq_along(noise_grid))` loop (saving each score into `acc[j]`) are new; the 7-line `set.seed(7)` setup repeats so this block runs standalone.

```r
# Sweep 5-NN test accuracy across 0, 5, 20, and 80 noise columns
set.seed(7)
y_tr <- rep(c("espresso", "filter"), each = 40)
y_te <- rep(c("espresso", "filter"), each = 30)
s_tr <- rep(c(-0.8, 0.8), each = 40)
s_te <- rep(c(-0.8, 0.8), each = 30)
X_tr <- cbind(rnorm(80, s_tr, 0.9), rnorm(80, s_tr, 0.9), matrix(rnorm(80 * 80), 80, 80))
X_te <- cbind(rnorm(60, s_te, 0.9), rnorm(60, s_te, 0.9), matrix(rnorm(60 * 80), 60, 80))
noise_grid <- c(0, 5, 20, 80)
acc <- numeric(length(noise_grid))
for (j in seq_along(noise_grid)) {
  cols <- 1:(2 + noise_grid[j])
  hits <- 0
  for (i in 1:60) {
    ds <- sqrt(colSums((t(X_tr[, cols]) - X_te[i, cols])^2))
    nn <- order(ds)[1:5]
    pred <- names(which.max(table(y_tr[nn])))
    hits <- hits + (pred == y_te[i])
  }
  acc[j] <- hits / 60
}
data.frame(noise_cols = noise_grid, test_acc = round(acc, 3))
#>   noise_cols test_acc
#> 1          0    0.883
#> 2          5    0.850
#> 3         20    0.817
#> 4         80    0.583
```

With zero noise, 5-NN scores `88.3%`. Just `5` junk columns trim it to `85.0%`, `20` drag it to `81.7%`, and `80` sink it to `58.3%`, because every random column adds squared gap that buries the two real signals.

=== step === quiz

## Spot the Habits That Protect kNN

Before trusting a kNN classifier on Alder Street's next shipment, select ALL three practices that prevent distance mistakes.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"All three protect Euclidean distance: train-only scaling stops unit hijacking without leakage, dropping noise fights the curse, and held-out tuning balances bias and variance.", "no":"Select the three safe habits. Never tune k on training accuracy alone (k = 1 hits 100% on distinct training rows because each point is its own closest neighbor at distance 0), and never standardize one incoming lot using its own mean and SD."}
- Compute feature means and SDs on the training split only, then apply them to new lots.
- Drop uninformative noisy columns before measuring Euclidean distance.
- Choose k using held-out test accuracy rather than training accuracy.
- Always pick k = 1 because it reaches 100% accuracy on the training data.
- Standardize each single incoming lot using its own mean and SD.
::hint A single incoming lot has zero meaningful spread of its own, so its SD is undefined.
::hint Ask which choices guard against scale hijacking, noisy dimensions, and overfitting.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [An Introduction to Statistical Learning (2nd ed.)](https://www.statlearning.com/), James, Witten, Hastie, and Tibshirani: Chapter 2 covers the k-nearest neighbors classifier, `k` vs. bias-variance, and error rates.
- [The Elements of Statistical Learning (2nd ed.)](https://hastie.su.domains/ElemStatLearn/), Hastie, Tibshirani, and Friedman: Chapter 2.5 derives the cube-side formula showing why local neighborhoods break down in high dimensions.
- [R Documentation: order()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/order.html): details on returning sorted row indices rather than sorted values.
- [R Documentation: scale()](https://stat.ethz.ch/R-manual/R-devel/library/base/html/scale.html) (base R's shortcut for z-score standardization): reference for centering and scaling numeric columns using training means and standard deviations.

=== step === complete

## You Built kNN From Scratch

You implemented k-nearest neighbors in pure base R using Euclidean distance, train-only z-score standardization, `order()`, and `table()` majority voting, and you saw how sliding `k` moves the boundary from noisy variance (`k = 1`) to oversmoothed bias (large `k`).

You also simulated the curse of dimensionality directly: adding random columns stretches local neighborhoods across every axis, pushes the nearest-to-farthest distance ratio toward `1`, and drags 5-NN accuracy down from `88.3%` to `58.3%`. Next up in Classification in R, you will swap distance voting for probability rules with Naive Bayes.
