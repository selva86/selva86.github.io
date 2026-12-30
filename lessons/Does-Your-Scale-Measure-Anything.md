---
title: "Multivariate Measurement and Missing Data Lesson 3: Reliability, Validity, and Cronbach's Alpha"
description: "Compute Cronbach's alpha from covariance matrices in base R, catch misfit items, and recognize why high alpha never proves unidimensionality or validity."
keywords: "Cronbach's alpha in R, reliability vs validity, item-total correlation, alpha if dropped, internal consistency, base R stats"
mathjax: false
webr: true
curriculum_id: "4.150.3"
post_type: "LESSON"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "3"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "PCA-and-Factor-Analysis-Are-Not-the-Same-Question.html"
course_next: "Fitting-a-Model-of-How-Things-Relate.html"
lesson_access: "pro"
catalog_blurb: "Compute Cronbach's alpha in base R and spot what high alpha hides."
target_minutes: "11"
---

=== step === cover

## Reliability, Validity, and Cronbach's Alpha

<img src="www/lesson-scenes/Does-Your-Scale-Measure-Anything.webp" alt="Plump green hotel pillow on a wooden bed edge beside a slate bedroom window as amber acoustic soundwave arcs pour inward through the glass" class="lesson-scene-img">

Nadia manages guest operations for a small chain of city guesthouses. Every morning after checkout, guests complete a short Restful Stay card rating each item from 1 to 5.

Her team celebrated when the card returned a consistency score near 0.9 after removing one odd question. Yet rooms earning top scores still produced just as many 2 a.m. street-noise complaints and refund requests as low-scoring rooms.

How can a rating scale whose questions strongly agree with each other still fail to measure whether guests actually slept well?

=== step === concept

## Two Questions Every Rating Scale Must Answer

::prose-only contrasts two everyday analogies before introducing any formulas or code

Think about a bathroom scale that displays 152 lb every single time you step on it, even though your true weight is 160 lb. The reading repeats cleanly, yet it misses the truth by 8 lb.

Every multi-item survey faces those same two separate questions:

- **Reliability** asks whether the items give consistent, repeatable readings that move together.
- **Validity** asks whether the score actually tracks the real-world target you claim to measure.

Nadia's survey could be highly reliable about something real, such as how neat a room looks, while completely missing overnight street noise and sleep quality.

=== step === quiz

## Quick Check: Reliability or Validity?

Match each everyday measuring tool to the label that fits it best.

::match {"gate":true, "prompt":"Match each tool to its measurement quality.", "pairs":[["Bathroom scale that always reads 8 lb low","Reliable, not valid"],["Broken kitchen timer giving random cook times","Unreliable (noisy)"],["Calibrated thermometer reading 100 C in boiling water every time","Reliable and valid"]], "ok":"Exactly right. Repeatability alone is reliability; hitting the true target consistently is both reliability and validity.", "no":"Check two things for each tool: do repeated readings agree with each other (reliability), and do they match the true value (validity)?"}
::hint Ask first whether each tool repeats the same answer on repeated tries.
::hint A consistent offset like 8 lb low stays repeatable yet misses the real weight.

=== step === concept

## Start Small: Three Items and Six Guests

To move from everyday analogies to numbers, reliability ("whether items agree with each other") gets quantified with a covariance matrix.

Before naming a formula, look at a tiny 3-item check (`mattress`, `pillow`, `sheets`) rated 1 to 5 by six guests. Below, `cov()` computes the 3-by-3 covariance matrix, `diag()` pulls each item's own variance from the diagonal, and `rowSums()` adds each guest's ratings into one total score.

```r
# Build a tiny 3-item, 6-guest rating matrix and its covariance
mini <- data.frame(
  mattress = c(2, 3, 4, 2, 5, 4),
  pillow   = c(2, 4, 3, 3, 5, 4),
  sheets   = c(1, 3, 4, 3, 4, 5)
)
S <- cov(mini)
round(S, 2)
#>          mattress pillow sheets
#> mattress     1.47    1.0   1.27
#> pillow       1.00    1.1   1.00
#> sheets       1.27    1.0   1.87
sum(diag(S))
#> [1] 4.433333
sum(S)
#> [1] 10.96667
var(rowSums(mini))
#> [1] 10.96667
```

Each diagonal entry is one item's variance (1.47, 1.10, and 1.87), summing to `4.433` (unrounded). Every off-diagonal entry is a positive covariance (1.00 to 1.27), showing guests who rate one item high also rate the others high.

Because of those shared covariances, `sum(S)` (`10.967`) is more than double `sum(diag(S))` (`4.433`). Notice `var(rowSums(mini))` gives that exact same `10.967`: the sum of every entry in the covariance matrix is always the variance of the total score.

=== step === concept

## Turning That Gap Into Cronbach's Alpha

::prose-only explains the variance ratio and rescaling step using a 3-item hand calculation

Suppose three items were identical copies, each with variance 1. Every diagonal entry and every off-diagonal entry in `S` would equal 1, so `sum(diag(S)) = 3` and `sum(S) = 9`.

The fraction `1 - sum(diag(S)) / sum(S)` measures the share of total score variance that comes from items moving together. On three identical items, that gives `1 - 3/9 = 2/3`, not `1`.

Let `k` be the number of items (`k = 3` here). Multiplying by `k / (k - 1)` rescales the ceiling back to `1.0` (`3/2 * 2/3 = 1`), giving **Cronbach's alpha**, a measure of internal consistency:

`alpha = (k / (k - 1)) * (1 - sum(diag(S)) / sum(S))`

On our 3-item guesthouse check (`k = 3`, `sum(diag(S)) = 4.433`, `sum(S) = 10.967`), alpha equals `(3 / 2) * (1 - 4.433 / 10.967) = 0.894`. Values sit near `0` when items act like unrelated noise and rise toward `1` as items move in lockstep (they can even go negative if items oppose each other).

=== step === quiz

## Predict What Happens When Items Are Unrelated

Suppose a 4-item scale has unit-variance items with zero covariance between every pair, so `S` is a diagonal matrix. In R, `diag(c(1, 1, 1, 1))` builds a 4x4 matrix with 1s on the diagonal and 0s elsewhere (passing a vector creates a matrix, unlike Slide 4 where passing a matrix extracted its diagonal). What does the formula return?

::predict {"correct":2, "gate":true, "code":"k <- 4; S <- diag(c(1, 1, 1, 1))\n(k / (k - 1)) * (1 - sum(diag(S)) / sum(S))", "ok":"Yes! With zeros off the diagonal, sum(diag(S)) equals sum(S), so 1 - 4/4 equals 0 and alpha is 0.", "no":"Compare sum(diag(S)) and sum(S) when every off-diagonal entry is 0."}
- -1
- 0
- 0.75
- 1
::hint Add the diagonal of diag(c(1, 1, 1, 1)), then add every entry in the matrix.
::hint When the ratio equals 1, what is 1 minus that ratio?

=== step === concept

## Building Nadia's Six-Item Survey

Now let's scale up to Nadia's 6-item survey for 120 guests. `set.seed(415)` locks the random draws so every run produces the same ratings, and `stay` holds each guest's shared room-polish score.

The helper `mk(f, s)` builds each room-polish item by adding `0.90 * f` and item-specific noise `rnorm(n, 0, s)` around a midpoint of `3.3`. Then `clip5()` rounds to whole numbers: `pmax(1, ...)` lifts values below 1 up to 1, while `pmin(5, ...)` caps values above 5 down to 5.

The sixth item, `lobby_coffee`, skips `stay` altogether, so it is pure unrelated noise on the same 1-to-5 scale.

```r
# Simulate Nadia's 6-item guest survey and preview the first four guests
set.seed(415)
n <- 120
stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
survey <- data.frame(
  paint        = mk(stay, 0.62),
  towels       = mk(stay, 0.66),
  mirrors      = mk(stay, 0.64),
  lighting     = mk(stay, 0.68),
  desk         = mk(stay, 0.70),
  lobby_coffee = clip5(3.2 + rnorm(n, 0, 1.05))
)
head(survey, 4)
#>   paint towels mirrors lighting desk lobby_coffee
#> 1     3      3       2        4    3            1
#> 2     3      3       3        2    3            2
#> 3     5      5       5        5    5            2
#> 4     4      3       3        4    3            3
```

Every cell is a whole-number rating from 1 to 5. Notice guest 3 gave `5` on all five room-polish items yet `2` on `lobby_coffee`, a first hint that coffee ratings do not move with room polish.

=== step === concept

## Computing Cronbach's Alpha on the Six-Item Survey

Now let's wrap the formula from Slide 5 inside a reusable function `cronbach_alpha(x)`. Inside the function, `cov(x)` builds the item covariance matrix `S`, and `ncol(x)` returns the item count `k`.

```r
# Rebuild Nadia's survey and compute Cronbach's alpha
set.seed(415)
n <- 120
stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
survey <- data.frame(
  paint = mk(stay, 0.62), towels = mk(stay, 0.66), mirrors = mk(stay, 0.64),
  lighting = mk(stay, 0.68), desk = mk(stay, 0.70),
  lobby_coffee = clip5(3.2 + rnorm(n, 0, 1.05)))
cronbach_alpha <- function(x) {
  S <- cov(x)
  k <- ncol(x)
  (k / (k - 1)) * (1 - sum(diag(S)) / sum(S)) }
round(cronbach_alpha(survey), 3)
#> [1] 0.803
```

The full 6-item card prints `0.803`. That looks solidly consistent at a glance, yet one unrelated question (`lobby_coffee`) is quietly sitting inside the sum.

=== step === tryit

## Your Turn: Compute Cronbach's Alpha From Covariance

Complete the formula for `alpha` on this 4-item room survey using `S`, `k`, `sum()`, and `diag()`.

```r
# Compute Cronbach's alpha for the 4-item room survey
set.seed(108)
n <- 80
z <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
room_items <- data.frame(
  bedding = clip5(3.2 + 0.90 * z + rnorm(n, 0, 0.65)),
  curtain = clip5(3.1 + 0.85 * z + rnorm(n, 0, 0.70)),
  carpet  = clip5(3.3 + 0.90 * z + rnorm(n, 0, 0.60)),
  lamp    = clip5(3.2 + 0.80 * z + rnorm(n, 0, 0.75))
)
S <- cov(room_items)
k <- ncol(room_items)
alpha <- (k / (k - 1)) * (1 - ____ / ____)
round(alpha, 3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(?:(alpha|S|k|room_items)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])|(?:S|room_items)(?:\\x5B[^\\x5D\\n]*\\x5D|\\$[A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])|(?:base::)?round[ \\t]*[(][^()\\n#;]*(?:$|\\n|;|#|[)][^()\\n#;]*[)])|(?:base::)?print[ \\t]*[(][ \\t]*(?:base::)?round[ \\t]*[(][^()\\n#;]*(?:[)]?[ \\t]*(?:$|\\n|;|#)|[)][ \\t]*[)][ \\t]*[)])))(?=[\\s\\S]*(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*alpha[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3)[ \\t]*[)]|(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3))[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*[)]|sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])))[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*[)]|sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])))[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3)[ \\t]*[)]|(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3)))[ \\t]*[)]|(?:(?:[(][ \\t]*(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3)[ \\t]*[)]|(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3))[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*[)]|sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])))[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:[(][ \\t]*sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)][ \\t]*[)]|sum[ \\t]*[(][ \\t]*diag[ \\t]*[(][ \\t]*S[ \\t]*[)][ \\t]*[)])[ \\t]*/[ \\t]*(?:[(][ \\t]*(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])[ \\t]*[)]|(?:sum[ \\t]*[(][ \\t]*S[ \\t]*[)]|var[ \\t]*[(][ \\t]*rowSums[ \\t]*[(][ \\t]*room_items[ \\t]*[)][ \\t]*[)])))[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3)[ \\t]*[)]|(?:k[ \\t]*/[ \\t]*[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*[(][ \\t]*4[ \\t]*-[ \\t]*1[ \\t]*[)]|4[ \\t]*/[ \\t]*3))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work! Dividing sum(diag(S)) by sum(S) subtracts the item-specific variance share, leaving alpha = 0.826.","no":"Put the sum of individual item variances in the numerator and the total covariance matrix sum in the denominator."}
::hint The numerator is the sum of the diagonal of S: sum(diag(S)).
::hint The denominator is the sum of all entries in S: sum(S) (or var(rowSums(room_items))).
::solution
```r
# Compute Cronbach's alpha for the 4-item room survey
set.seed(108)
n <- 80
z <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
room_items <- data.frame(
  bedding = clip5(3.2 + 0.90 * z + rnorm(n, 0, 0.65)),
  curtain = clip5(3.1 + 0.85 * z + rnorm(n, 0, 0.70)),
  carpet  = clip5(3.3 + 0.90 * z + rnorm(n, 0, 0.60)),
  lamp    = clip5(3.2 + 0.80 * z + rnorm(n, 0, 0.75))
)
S <- cov(room_items)
k <- ncol(room_items)
alpha <- (k / (k - 1)) * (1 - sum(diag(S)) / sum(S))
round(alpha, 3)
#> [1] 0.826
```

=== step === concept

## Spotting a Misfit Item: Corrected Item-Total Correlation

Suppose you want to see which single question disagrees with the rest of Nadia's 6-item card. If you correlated `lobby_coffee` with the *full* 6-item sum, `lobby_coffee` would be compared partly with itself, artificially boosting its correlation.

Instead, we compute the **corrected item-total correlation**: correlate each column `survey[, j]` against `rowSums(survey[, -j])`, where `-j` drops column `j` so the sum holds only the other five items. We pre-allocate an empty numeric vector with `numeric(ncol(survey))` and label it with `names()`.

```r
# Compute corrected item-total correlation for each survey item
set.seed(415)
n <- 120; stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
survey <- data.frame(
  paint = mk(stay, 0.62), towels = mk(stay, 0.66),
  mirrors = mk(stay, 0.64), lighting = mk(stay, 0.68),
  desk = mk(stay, 0.70), lobby_coffee = clip5(3.2 + rnorm(n, 0, 1.05))
)
item_total <- numeric(ncol(survey))
names(item_total) <- names(survey)
for (j in 1:ncol(survey)) item_total[j] <- cor(survey[, j], rowSums(survey[, -j]))
round(item_total, 3)
#>        paint       towels      mirrors     lighting         desk lobby_coffee 
#>        0.736        0.606        0.690        0.649        0.704        0.024
```

The five room-polish items correlate strongly with the rest of the card (`0.606` to `0.736`). Meanwhile, `lobby_coffee` sits at `0.024`, essentially unrelated to every other question.

=== step === concept

## Alpha-if-Dropped Confirms the Culprit

A second check asks what happens to overall alpha when we remove one item at a time. This **alpha-if-dropped** check calls `cronbach_alpha(survey[, -j])` inside the same loop.

```r
# Recompute Cronbach's alpha after dropping each item one at a time
set.seed(415)
n <- 120; stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
survey <- data.frame(
  paint = mk(stay, 0.62), towels = mk(stay, 0.66),
  mirrors = mk(stay, 0.64), lighting = mk(stay, 0.68),
  desk = mk(stay, 0.70), lobby_coffee = clip5(3.2 + rnorm(n, 0, 1.05))
)
cronbach_alpha <- function(x) { S <- cov(x); k <- ncol(x); (k / (k - 1)) * (1 - sum(diag(S)) / sum(S)) }
alpha_drop <- numeric(ncol(survey)); names(alpha_drop) <- names(survey)
for (j in 1:ncol(survey)) alpha_drop[j] <- cronbach_alpha(survey[, -j])
round(alpha_drop, 3)
#>        paint       towels      mirrors     lighting         desk lobby_coffee 
#>        0.731        0.761        0.742        0.751        0.737        0.871
```

Starting from `0.803` with all six items, removing any of the five room-polish items pulls alpha down to `0.731` through `0.761`. Removing `lobby_coffee` pushes alpha up to `0.871`.

Before deleting a misfit item in real work, always read its wording. An item with a negative item-total correlation is often reverse-phrased (for example, "the room felt cramped"), which simply needs flipping (`6 - x` on a 1-to-5 scale) rather than deleting.

=== step === quiz

## Quick Check: Reading Item Diagnostics

Fill in the blanks using Nadia's 6-item survey results (overall alpha = 0.803, `lobby_coffee` item-total r = 0.024, alpha if `lobby_coffee` dropped = 0.871, core items dropped = 0.731 to 0.761).

::fill-blank {"gate":true, "prompt":"Corrected item-total correlation compares each question to the sum of the ___ items. When you drop lobby_coffee, alpha ___; dropping any core item ___ overall alpha.", "blanks":["other","rises","lowers"], "bank":["other","rises","lowers","all","doubles"], "ok":"Spot on! Dropping the misfit item lifts alpha from 0.803 to 0.871, while removing any aligned item lowers it.", "no":"Look at two contrasts: excluding the item itself from the total, and comparing 0.871 and 0.731 against the baseline 0.803."}
::hint Excluding the item prevents correlating it against itself.
::hint Compare 0.871 to 0.803, then compare 0.731 to 0.803.

=== step === concept

## Trap 1: Adding More Weak Items Inflates Alpha

Dropping `lobby_coffee` lifted Nadia's alpha to `0.871`, yet a high alpha still cannot prove three things, starting with item count `k`.

Suppose every item fits the same topic, yet each pair correlates only weakly at `r = 0.25`. A correlation matrix `R` is simply a covariance matrix after standardizing every item to variance `1`, so `alpha_from_cov()` works directly on `R` (on real items with unequal variances, passing a correlation matrix returns standardized alpha rather than covariance alpha).

Below, `nrow(S)` counts items `k`. For each length in `ks` (`4`, `12`, `20`), `matrix(0.25, nrow = k, ncol = k)` fills every entry with `0.25`, `diag(R) <- 1` sets the diagonal to `1`, and `paste0()` labels each result.

```r
# Compute alpha for k = 4, 12, and 20 items all correlated at r = 0.25
alpha_from_cov <- function(S) {
  k <- nrow(S)
  (k / (k - 1)) * (1 - sum(diag(S)) / sum(S))
}

ks <- c(4, 12, 20)
out <- numeric(length(ks))
names(out) <- paste0("k=", ks)
for (i in 1:length(ks)) {
  k <- ks[i]
  R <- matrix(0.25, nrow = k, ncol = k)
  diag(R) <- 1
  out[i] <- alpha_from_cov(R)
}
round(out, 3)
#>   k=4  k=12  k=20 
#> 0.571 0.800 0.870
```

At `k = 4`, alpha is a mediocre `0.571`. Pasting on 16 more equally weak items pushes alpha to `0.870` even though no pair became stronger.

=== step === concept

## The Equal-Correlation Alpha Shortcut

::prose-only presents the closed-form standardized alpha formula with two plugged-in examples

When every pair shares the same correlation `r_bar` on equal-variance items, Cronbach's alpha simplifies to a compact shortcut:

`alpha = k * r_bar / (1 + (k - 1) * r_bar)`

Plug in `r_bar = 0.25` to watch item count `k` do the lifting by itself:

- At `k = 4`: `4 * 0.25 / (1 + 3 * 0.25) = 1 / 1.75 = 0.571`.
- At `k = 12`: `12 * 0.25 / (1 + 11 * 0.25) = 3 / 3.75 = 0.800`.

Because `k` drives that ratio upward, a high alpha on a 20-item survey can mask very weak item agreement.

=== step === widget

## Explore: Item Count vs Alpha at r = 0.25

This chart plots the exact alpha values computed from equal-correlation matrices where every item pair stays stuck at `r = 0.25`. Switch between `bar` and `line` to see how quickly alpha climbs past `0.70` and `0.80` (commonly cited rules of thumb) solely because item count `k` grows.

::widget chart-plotter {"data":[{"x":4,"y":0.571},{"x":8,"y":0.727},{"x":12,"y":0.800},{"x":16,"y":0.842},{"x":20,"y":0.870}],"geoms":["bar","line"],"x":"items","y":"alpha"}

Notice the curve flattening out: jumping from 4 to 8 items adds `0.156`, while jumping from 12 to 20 items (twice as many added items) adds only `0.070`.

=== step === quiz

## Estimate Alpha for a 10-Item Weak Scale

Every pair in a 10-item survey correlates at only `r_bar = 0.25` (remember: `k = 8` gave `0.727` and `k = 12` gave `0.800`, using `k * r_bar / (1 + (k - 1) * r_bar)`).

::slider-guess {"gate":true, "min":0.5, "max":0.95, "step":0.01, "start":0.6, "answer":0.77, "tol":0.025, "label":"Estimate alpha when k = 10 and r_bar = 0.25", "unit":"", "ok":"Close enough! With numerator 2.5 and denominator 3.25, alpha equals 2.5 / 3.25 = 0.769, right between 0.727 and 0.800.", "no":"Look halfway between k = 8 (0.727) and k = 12 (0.800). Try plugging k = 10 into 2.5 / 3.25."}
::hint Compute the numerator (10 times 0.25) first, then divide by 1 + (9 times 0.25).
::hint The answer sits between 0.727 and 0.800, slightly closer to 0.800.

=== step === concept

## Trap 2: Two Separate Dimensions Still Score High

A common myth is that a high alpha proves all your questions measure one single topic. Imagine Nadia expands to 8 items: 4 about **Room Polish** (`paint`, `mirrors`, `towels`, `desk`) and 4 about **Check-In Ease** (`greeting`, `keycard`, `lobby`, `directions`).

<img src="www/lesson-diagrams/Does-Your-Scale-Measure-Anything/two-dimension-matrix.svg" alt="Eight-by-eight correlation matrix showing two distinct clusters (Room Polish and Check-In Ease) with strong within-cluster correlations around 0.76 and weak cross-cluster correlations around 0.11, even though overall Cronbach alpha is 0.833." class="lesson-diagram">

Inside each topic, questions correlate strongly (green blocks averaging `r = 0.76`). Across the two topics, correlations collapse to `r = 0.11` (pale beige corners).

6 pairs inside each block give 12 strong pairs (mean `r = 0.76`), and 4 by 4 across blocks give 16 weak pairs (mean `r = 0.11`). Averaging all 28 pairs gives roughly `0.39`, yet with `k = 8` items, Cronbach's alpha still climbs to a reassuring-looking `0.833`.

=== step === concept

## Checking Dimensionality: Alpha and the Correlation Matrix

Let's build Nadia's 8-item survey in R and inspect both alpha and `cor()`. Here `sqrt(1 - 0.20^2)` keeps `f_check` at variance `1` while giving it a weak `0.20` correlation with `f_room`, and `mk2()` clamps simulated ratings to 1 to 5.

```r
# Simulate an 8-item survey and inspect alpha plus the correlation matrix
set.seed(202)
n <- 200
f_room <- rnorm(n)
f_check <- 0.20 * f_room + sqrt(1 - 0.20^2) * rnorm(n)
mk2 <- function(f) pmin(5, pmax(1, round(3.2 + 1.05 * f + rnorm(n, 0, 0.55))))
two_dim <- data.frame(
  paint = mk2(f_room), mirrors = mk2(f_room),
  towels = mk2(f_room), desk = mk2(f_room),
  greeting = mk2(f_check), keycard = mk2(f_check),
  lobby = mk2(f_check), directions = mk2(f_check))
S <- cov(two_dim)
k <- ncol(two_dim)
round((k / (k - 1)) * (1 - sum(diag(S)) / sum(S)), 3)
#> [1] 0.833
round(cor(two_dim), 2)
#>            paint mirrors towels desk greeting keycard lobby directions
#> paint       1.00    0.73   0.78 0.79     0.07    0.13  0.14       0.11
#> mirrors     0.73    1.00   0.72 0.73     0.06    0.10  0.06       0.13
#> towels      0.78    0.72   1.00 0.78     0.07    0.14  0.08       0.12
#> desk        0.79    0.73   0.78 1.00     0.10    0.16  0.10       0.16
#> greeting    0.07    0.06   0.07 0.10     1.00    0.76  0.79       0.76
#> keycard     0.13    0.10   0.14 0.16     0.76    1.00  0.76       0.76
#> lobby       0.14    0.06   0.08 0.10     0.79    0.76  1.00       0.71
#> directions  0.11    0.13   0.12 0.16     0.76    0.76  0.71       1.00
```

Overall alpha looks strong at `0.833`, yet the correlation matrix splits cleanly in half. Room Polish pairs (`paint` to `desk`) range from `0.72` to `0.79`, and Check-In Ease pairs (`greeting` to `directions`) range from `0.71` to `0.79`. Across the two blocks, every pair drops to `0.06` to `0.16`.

=== step === concept

## Separating Both Dimensions With factanal()

Next, let's confirm that split using Lesson 2's `factanal()`, which groups items onto hidden shared factors. Calling `factanal(two_dim, factors = 2)` fits a two-factor model, and `print(..., cutoff = 0.3)` displays `$loadings` while hiding tiny values below `0.3` so the clusters stand out.

```r
# Fit a two-factor model on Nadia's 8-item survey
set.seed(202)
n <- 200
f_room <- rnorm(n)
f_check <- 0.20 * f_room + sqrt(1 - 0.20^2) * rnorm(n)
mk2 <- function(f) pmin(5, pmax(1, round(3.2 + 1.05 * f + rnorm(n, 0, 0.55))))
two_dim <- data.frame(
  paint = mk2(f_room), mirrors = mk2(f_room),
  towels = mk2(f_room), desk = mk2(f_room),
  greeting = mk2(f_check), keycard = mk2(f_check),
  lobby = mk2(f_check), directions = mk2(f_check))
print(factanal(two_dim, factors = 2)$loadings, cutoff = 0.3)
#> 
#> Loadings:
#>            Factor1 Factor2
#> paint      0.887          
#> mirrors    0.824          
#> towels     0.880          
#> desk       0.885          
#> greeting           0.896  
#> keycard            0.859  
#> lobby              0.863  
#> directions         0.842  
#> 
#>                Factor1 Factor2
#> SS loadings      3.053   3.003
#> Proportion Var   0.382   0.375
#> Cumulative Var   0.382   0.757
```

Look how cleanly `factanal()` separates what alpha `0.833` hid: items 1 to 4 load on `Factor1` (`0.824` to `0.887`), items 5 to 8 load on `Factor2` (`0.842` to `0.896`), and together they capture `75.7%` of the variance (`Cumulative Var = 0.757`). Adding those eight items into one score mashes two separate (weakly correlated) ratings together.

=== step === tryit

## Your Turn: Catch the Hidden Split With factanal()

This 6-item guest survey mixes three cleanliness items and three Wi-Fi items (its overall Cronbach's alpha is `0.786`). Here `sqrt(1 - 0.18^2)` keeps the Wi-Fi factor at variance `1` with a weak `0.18` correlation to cleanliness. Replace `____` to fit a 2-factor model with `factanal()` and inspect the loadings.

```r
# Check whether guest_6 hides two separate dimensions
set.seed(303); n <- 150
f_clean <- rnorm(n)
f_wifi <- 0.18 * f_clean + sqrt(1 - 0.18^2) * rnorm(n)
mk6 <- function(f) pmin(5, pmax(1, round(3.3 + f + rnorm(n, 0, 0.55))))
guest_6 <- data.frame(
  bath_spotless = mk6(f_clean), floor_clean = mk6(f_clean),
  linen_fresh = mk6(f_clean), wifi_speed = mk6(f_wifi),
  wifi_stable = mk6(f_wifi), wifi_login = mk6(f_wifi)
)
fit <- factanal(guest_6, factors = ____)
print(fit$loadings, cutoff = 0.3)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____|(?:^|\\n)[ \\t]*> ))(?![\\s\\S]*(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(?:(fit|guest_6)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=])|guest_6(?:\\x5B[^\\x5D\\n]*\\x5D|\\$[A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)(?![=])|(?:base::)?print[ \\t]*[(][^()\\n#;]*(?:$|\\n|;|#|[)][ \\t]*[)])|(?:base::)?print[ \\t]*[(][^()\\n#;]*[(][^()\\n#;]*[)][^()\\n#;]*(?:$|\\n|;|#|[)][ \\t]*[)])))(?=[\\s\\S]*(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(?:fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:guest_6\\s*\\|>\\s*(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?)\\s*[)]|(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?guest_6\\s*,\\s*(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|(?:x\\s*=\\s*)?guest_6\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?|factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|factors\\s*=\\s*2L?\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6\\s*,\\s*factors\\s*=\\s*2L?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6)\\s*[)]))\\s*[)]|(?:(?:guest_6\\s*\\|>\\s*(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?)\\s*[)]|(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?guest_6\\s*,\\s*(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|(?:x\\s*=\\s*)?guest_6\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?|factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|factors\\s*=\\s*2L?\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6\\s*,\\s*factors\\s*=\\s*2L?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6)\\s*[)])))|(?:base::)?print[ \\t]*[(]\\s*(?:guest_6\\s*\\|>\\s*(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?)\\s*[)]|(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?guest_6\\s*,\\s*(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|(?:x\\s*=\\s*)?guest_6\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?|factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|factors\\s*=\\s*2L?\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6\\s*,\\s*factors\\s*=\\s*2L?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6)\\s*[)])(?:\\$loadings(?:\\s*,\\s*(?:cutoff\\s*=\\s*)?0?\\.[0-9]+)?)?\\s*[)]|(?:guest_6\\s*\\|>\\s*(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?)\\s*[)]|(?:stats::)?factanal[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?guest_6\\s*,\\s*(?:factors\\s*=\\s*)?2L?(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|(?:x\\s*=\\s*)?guest_6\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?|factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6(?:\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"'])?|factors\\s*=\\s*2L?\\s*,\\s*rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*(?:x\\s*=\\s*)?guest_6\\s*,\\s*factors\\s*=\\s*2L?|rotation\\s*=\\s*[\"'](?:varimax|promax|none)[\"']\\s*,\\s*factors\\s*=\\s*2L?\\s*,\\s*(?:x\\s*=\\s*)?guest_6)\\s*[)])(?:\\$loadings)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Clean catch! Factor1 holds all three cleanliness items (0.811 to 0.871) and Factor2 holds all three Wi-Fi items (0.811 to 0.858).","no":"Pass factors = 2 to factanal() on guest_6 so you can inspect two separate factors."}
::hint You are testing whether the items split into two topics, so set factors to 2.
::hint Replace only ____ with the integer 2, then press Run.
::solution
```r
# Check whether guest_6 hides two separate dimensions
set.seed(303); n <- 150
f_clean <- rnorm(n)
f_wifi <- 0.18 * f_clean + sqrt(1 - 0.18^2) * rnorm(n)
mk6 <- function(f) pmin(5, pmax(1, round(3.3 + f + rnorm(n, 0, 0.55))))
guest_6 <- data.frame(
  bath_spotless = mk6(f_clean), floor_clean = mk6(f_clean),
  linen_fresh = mk6(f_clean), wifi_speed = mk6(f_wifi),
  wifi_stable = mk6(f_wifi), wifi_login = mk6(f_wifi)
)
fit <- factanal(guest_6, factors = 2)
print(fit$loadings, cutoff = 0.3)
#> 
#> Loadings:
#>               Factor1 Factor2
#> bath_spotless 0.851          
#> floor_clean   0.811          
#> linen_fresh   0.871          
#> wifi_speed            0.817  
#> wifi_stable           0.811  
#> wifi_login            0.858  
#> 
#>                Factor1 Factor2
#> SS loadings      2.179   2.092
#> Proportion Var   0.363   0.349
#> Cumulative Var   0.363   0.712
```

=== step === concept

## Trap 3: Reliability Never Proves Validity

Now let's solve Nadia's opening mystery. After dropping `lobby_coffee`, we rebuild her cleaned 5-item Room Polish card (`polish_5`), a 2-item Acoustic Seal check (`window_seal`, `door_gap`), and overnight sensor readings in decibels (`noise_db`).

Notice `polish_5` is built *before* `discard_coffee`. Calling `discard_coffee` advances the random stream in the exact same order as the earlier `survey` block so the *subsequent* `quiet_true`, `acoustic_2`, and `noise_db` draws stay reproducible. In `noise_db`, `48 - 7.0 * quiet_true` sets a `48` dB baseline where higher `quiet_true` (quieter rooms) lowers the decibel reading, plus sensor noise.

```r
# Build polish_5, acoustic_2, and overnight sensor noise (dB)
set.seed(415)
n <- 120
stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
polish_5 <- data.frame(
  paint = mk(stay, 0.62), towels = mk(stay, 0.66), mirrors = mk(stay, 0.64),
  lighting = mk(stay, 0.68), desk = mk(stay, 0.70))
discard_coffee <- clip5(3.2 + rnorm(n, 0, 1.05))
quiet_true <- rnorm(n)
acoustic_2 <- data.frame(
  window_seal = clip5(3.2 + 0.95 * quiet_true + rnorm(n, 0, 0.75)),
  door_gap = clip5(3.2 + 0.90 * quiet_true + rnorm(n, 0, 0.78)))
noise_db <- round(48 - 7.0 * quiet_true + rnorm(n, 0, 3.2), 1)
head(data.frame(polish_total = rowSums(polish_5), seal_total = rowSums(acoustic_2), noise_db = noise_db), 4)
#>   polish_total seal_total noise_db
#> 1           15          2     65.9
#> 2           14          5     59.7
#> 3           25          8     39.8
#> 4           17          7     44.7
```

Guest 1 had weak seals (`2` out of `10`) and a loud room (`65.9` dB), while guest 3 had tight seals (`8` out of `10`) and a quiet room (`39.8` dB).

=== step === concept

## Comparing Alpha Against Real-World Noise

Now let's put both scales side by side against `noise_db` across all 120 guests: internal consistency (`cronbach_alpha()`) versus correlation with overnight sensor noise (`cor()`).

```r
# Compare Room Polish and Acoustic Seal against overnight sensor noise (dB)
set.seed(415)
n <- 120
stay <- rnorm(n)
clip5 <- function(x) pmin(5, pmax(1, round(x)))
mk <- function(f, s) clip5(3.3 + 0.90 * f + rnorm(n, 0, s))
polish_5 <- data.frame(
  paint = mk(stay, 0.62), towels = mk(stay, 0.66), mirrors = mk(stay, 0.64),
  lighting = mk(stay, 0.68), desk = mk(stay, 0.70))
discard_coffee <- clip5(3.2 + rnorm(n, 0, 1.05))
quiet_true <- rnorm(n)
acoustic_2 <- data.frame(
  window_seal = clip5(3.2 + 0.95 * quiet_true + rnorm(n, 0, 0.75)),
  door_gap = clip5(3.2 + 0.90 * quiet_true + rnorm(n, 0, 0.78)))
noise_db <- round(48 - 7.0 * quiet_true + rnorm(n, 0, 3.2), 1)
cronbach_alpha <- function(x) {
  S <- cov(x)
  k <- ncol(x)
  (k / (k - 1)) * (1 - sum(diag(S)) / sum(S))
}
c(polish_alpha = round(cronbach_alpha(polish_5), 3),
  polish_r_db = round(cor(rowSums(polish_5), noise_db), 3),
  seal_alpha = round(cronbach_alpha(acoustic_2), 3),
  seal_r_db = round(cor(rowSums(acoustic_2), noise_db), 3))
#> polish_alpha  polish_r_db   seal_alpha    seal_r_db 
#>        0.871       -0.096        0.704       -0.731
```

Room Polish has the higher alpha (`0.871`) yet almost zero correlation with actual street noise (`-0.096`). The 2-item Acoustic Seal check has a lower alpha (`0.704`), partly because it has only two items, yet tracks overnight noise strongly (`-0.731`: better seals mean quieter rooms).

=== step === concept

## Reliability vs Validity on Four Targets

Put all four combinations of reliability and validity side by side as targets, where the bullseye is actual restful sleep and overnight quiet.

<img src="www/lesson-diagrams/Does-Your-Scale-Measure-Anything/reliability-vs-validity.svg" alt="Four bullseye targets contrasting reliability (tightness of repeated shots) and validity (aiming at the center target): low-low scattered off-center, high reliability low validity tightly clustered off-center labeled Room Polish scale, low reliability centered with wide scatter around center, and high-high tightly clustered on the bullseye." class="lesson-diagram">

Reliability measures how tightly the shots cluster together. Validity measures whether the cluster hits the right target. Nadia's Room Polish scale sits in the top-right panel: impressively tight consistency, aimed squarely at room appearance instead of sleep noise.

You still need reliability (pure scatter cannot track an outcome precisely), yet high reliability alone never guarantees you measured what matters.

=== step === quiz

## Quick Check: What a High Alpha Cannot Prove

Which statements are NOT proven by a high Cronbach's alpha of `0.87` on a rating scale? Select all that apply.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Exactly right! High alpha only confirms positive average item covariance overall (not random noise); it never proves one dimension, strong individual pairs, or real-world validity.", "no":"Think back to our three traps: item count k, two hidden blocks, and correlation against an external outcome."}
- Every item measures one single underlying dimension.
- The items share positive average covariance overall.
- The scale predicts the intended real-world outcome.
- Every pair of items is strongly correlated (rather than a long list of weak items).
- The items show real shared movement beyond pure random noise.
::hint Remember Trap 1 (k = 20 weak items), Trap 2 (two topics), and Trap 3 (Room Polish vs noise_db).
::hint If items were pure unrelated noise, alpha would sit near 0, not 0.87.

=== step === quiz

## Order the Scale-Check Workflow

Put these four checks in the sensible order when validating a new multi-item survey.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last.", "ok":"Clean workflow! Fix wording and reverse-coding first, run alpha and item diagnostics, check factor structure, then test external validity.", "no":"Start with item wording before computing numbers, and save the external outcome test for after the scale structure is clean."}
- Read item wording and reverse-score any negatively phrased items (for example, 6 - x).
- Compute Cronbach's alpha, corrected item-total correlations, and alpha-if-dropped.
- Inspect cor() and factanal() to check whether items split into separate topics.
- Correlate the final scale score with an external real-world outcome.
::hint Which issue can turn a good item's correlation negative before you even diagnose misfits?
::hint You must verify whether the items form one or two subscales before scoring them against an external outcome.

=== step === concept

## References

::prose-only lists source papers and base R documentation links

- Cronbach, L. J. (1951). [Coefficient alpha and the internal structure of tests](https://doi.org/10.1007/BF02310555). Psychometrika, 16(3), 297-334.
- Cortina, J. M. (1993). [What is coefficient alpha? An examination of theory and applications](https://doi.org/10.1037/0021-9010.78.1.98). Journal of Applied Psychology, 78(1), 98-104.
- R Core Team. [R stats::cor and cov documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html).
- R Core Team. [R stats::factanal documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/factanal.html).

=== step === complete

## Lesson Complete

You computed Cronbach's alpha directly from an item covariance matrix in base R and used corrected item-total correlations plus alpha-if-dropped to isolate a misfit question.

You also saw the three traps a high alpha cannot catch: adding weak items inflates alpha through item count alone, two separate topics still combine into a high alpha until `cor()` and `factanal()` expose them, and internal consistency never proves real-world validity without an external check.
