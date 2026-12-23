---
title: "ARIMA and Seasonal ARIMA Lesson 7: Automatic and manual ARIMA selection"
description: "See how greedy stepwise ARIMA search works, why it stalls in a local minimum, and how to audit any pick with AICc, standard errors, and Ljung-Box in base R."
post_type: "LESSON"
curriculum_id: "5.60.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "ts-arima"
course_title: "ARIMA and Seasonal ARIMA"
course_lesson: "7"
course_total: "7"
course_landing: "ARIMA-and-Seasonal-ARIMA-Course.html"
course_prev: "ARIMA-vs-ETS-When-to-Use-Each.html"
course_next: ""
target_minutes: "15"
catalog_blurb: "Audit automatic ARIMA picks with AICc, standard errors, and Ljung-Box."
---

=== step === cover
## Automatic and manual ARIMA selection
<img src="www/lesson-scenes/Automatic-and-Manual-ARIMA-Selection.svg" alt="Flat textbook illustration of a sparkling water bottle, a kraft shipping crate, a model selection grid card, and a magnifying glass" class="lesson-scene-img">

You are a supply-chain analyst at a regional sparkling-water distributor ordering weekly stock for independent grocery accounts. Ordering too few cases leaves empty shelves and risks store contracts, while ordering too many ties up cash and chilled warehouse space.

You have 160 weeks of case shipments, ranging from 335 to 541 cases per week, and you run an automatic ARIMA search (called stepwise) to pick the `(p, d, q)` order for next quarter. Normally, you expect the picker to find the best order quickly and leave behind random, unpredictable forecast errors.

Instead, the automatic search stops at `ARIMA(2, 1, 3)` even though its forecast errors still pulse every four weeks, missing a cleaner `ARIMA(4, 1, 0)` order by about 20 AIC points (a model score where lower means a better balance of fit and simplicity).

How does an automatic stepwise search pick an order, why can it stall on the wrong model, and how do you verify any automatic pick with three checks in base R?

=== step === concept
## Meet the 160 weekly shipments

To mirror that distributor series with a known true pattern, the code below simulates 160 weekly case shipments with a four-week reversal echo (`ar = c(0, 0, 0, -0.58)`, lag 4 only: a week-to-week jump tends to reverse four weeks later).

With `d = 1`, `arima.sim()` prepends one starting value so `n = 159` returns `160` weeks. Here `520` sets the starting level, `sd = 18` sets weekly random noise, and `as.numeric()` turns the time-series result into a plain numeric vector.

The code then checks the range and half-series averages and prints the first six autocorrelations, using `[-1]` to drop lag `0` (`1.000`).

```r
# Simulate 160 weekly sparkling-water case shipments and check drift
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

c(weeks = length(shipments), min = min(shipments), max = max(shipments))
#> weeks   min   max
#>   160   335   541
c(first_80 = round(mean(shipments[1:80]), 1),
  last_80 = round(mean(shipments[81:160]), 1))
#> first_80  last_80
#>    431.0    412.2
round(acf(shipments, lag.max = 6, plot = FALSE)$acf[-1], 3)
#> [1] 0.883 0.733 0.579 0.453 0.450 0.488
```

Shipments range from `335` to `541` cases, and the average drops from `431.0` cases in the first 80 weeks to `412.2` in the last 80. Raw autocorrelations also stay high from `0.883` at lag 1 down to `0.45` to `0.49` across lags 4 to 6 instead of fading to zero.

That slow drift tells us to work with week-to-week changes (`diff(shipments)`), which fixes `d = 1` for every model comparison that follows.

=== step === concept
## Why short series need AICc

With `d = 1` fixed, we need a score that ranks candidate `(p, 1, q)` orders without rewarding extra terms that just fit noise. For a model with `k = 5` estimated parameters (for example, four AR or MA terms plus the residual variance, not counting `d`), a small-sample correction adds very little on a long series and much more on a short one:

| Series length (`n`) | Parameters (`k`) | Extra small-sample penalty |
|---|---|---|
| 159 differenced weeks | 5 | `0.39` |
| 30 differenced weeks | 5 | `2.50` |

Plain `AIC = -2 * logLik + 2 * k` lowers the score for higher `logLik` (log-likelihood, meaning better fit) and charges `2` points for each estimated parameter `k`. When `n` is small, that flat charge is too lenient: extra terms can soak up random bumps and still win on plain `AIC`.

**AICc** (corrected Akaike Information Criterion) adds a small-sample penalty: `AIC + (2 * k * (k + 1)) / (n - k - 1)`. At `n = 159` and `k = 5`, it adds `(2 * 5 * 6) / (159 - 5 - 1) = 0.39` points. On a shorter 30-week series, it jumps to `60 / 24 = 2.50`, sharply discouraging models that pile on extra terms to memorize noise.

Using `AICc` everywhere costs almost nothing on longer series, protects shorter ones automatically, and is the default score inside automatic ARIMA pickers.

=== step === quiz
## Quick check: size the AICc penalty

Suppose a small regional depot only has `n = 26` differenced observations and fits a model with `k = 5` estimated parameters (four AR/MA terms plus the residual variance). Using `(2 * k * (k + 1)) / (n - k - 1)`, estimate how much `AICc` adds on top of plain `AIC`.

::slider-guess {"gate":true, "min":0, "max":6, "step":0.5, "start":1, "answer":3, "tol":0.5, "label":"Extra AICc penalty (n = 26, k = 5)", "unit":"", "ok":"Exact: (2 × 5 × 6) / (26 - 5 - 1) = 60 / 20 = 3.0 extra points, over seven times the 0.39 penalty for k = 5 at n = 159.", "no":"Plug k = 5 and n = 26 into (2 × k × (k + 1)) / (n - k - 1). Numerator is 60; denominator is 20."}
::hint Compute the numerator `2 * 5 * 6` and the denominator `26 - 5 - 1` separately.
::hint Divide 60 by 20.

=== step === concept
## Define aicc() and score one model

Now turn that formula into a small base R helper. In base R `arima()`, `fit$mask` holds `TRUE` for each freely estimated parameter (any term not pinned to zero). Because R treats `TRUE` as `1` and `FALSE` as `0`, `sum(fit$mask) + 1` counts those parameters plus the residual variance to give `k`.

`fit$nobs` returns how many observations were actually modeled (`159` differenced weeks here).

Define `aicc()` and score our opening automatic pick, `fit_213` (`ARIMA(2, 1, 3)`, `k = 6`), to inspect its plain `AIC`, small-sample penalty, and final `AICc`.

```r
# Define aicc() and score ARIMA(2, 1, 3)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)), n = 159, sd = 18)))
aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  n <- fit$nobs
  AIC(fit) + (2 * k * (k + 1)) / (n - k - 1)
}
fit_213 <- arima(shipments, order = c(2, 1, 3))
round(c(AIC = AIC(fit_213), penalty = aicc(fit_213) - AIC(fit_213), AICc = aicc(fit_213)), 2)
#>     AIC penalty    AICc
#> 1421.89    0.55 1422.45
```

With `n = 159` and `k = 6`, the small-sample correction adds only `0.55` points, moving `AIC = 1421.89` to `AICc = 1422.45` (rounded independently).

=== step === concept
## Compare three d = 1 orders

Now apply `aicc()` across three example `d = 1` orders fit to the same `n = 159` weeks, including our opening pick `(2, 1, 3)`: `ARIMA(1, 1, 0)` (`k = 2`), `ARIMA(2, 1, 2)` (`k = 5`), and `ARIMA(2, 1, 3)` (`k = 6`).

The code below starts an empty result table with `out <- NULL`, fits each order in a short `for` loop, and stacks each new row onto `out` with `rbind()`. It formats the order labels with `sprintf()`, where `%d` drops integers into text.

```r
# Compare three d = 1 orders in a short loop
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)), n = 159, sd = 18)))
aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  AIC(fit) + (2 * k * (k + 1)) / (fit$nobs - k - 1)
}
out <- NULL
for (o in list(c(1, 1, 0), c(2, 1, 2), c(2, 1, 3))) {
  f <- arima(shipments, order = o)
  out <- rbind(out, data.frame(
    order = sprintf("(%d,%d,%d)", o[1], o[2], o[3]), k = sum(f$mask) + 1,
    AIC = round(AIC(f), 2), penalty = round(aicc(f) - AIC(f), 2), AICc = round(aicc(f), 2)))
}
out
#>     order k     AIC penalty    AICc
#> 1 (1,1,0) 2 1463.15    0.08 1463.23
#> 2 (2,1,2) 5 1449.68    0.39 1450.08
#> 3 (2,1,3) 6 1421.89    0.55 1422.45
```

With `n = 159`, the extra penalty stays modest (`0.08` to `0.55`), and `ARIMA(2, 1, 3)` wins this trio at `1422.45` (rounded independently).

=== step === concept
## Never compare AICc across different d

It is tempting to put `d = 0` and `d = 1` models into one table and just grab the lowest `AICc`. That is like comparing model scores built on raw house prices against scores built on monthly price changes: the two models are predicting different target series.

```r
# Inspect fit$nobs and AICc across d = 0 and d = 1
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  n <- fit$nobs
  AIC(fit) + (2 * k * (k + 1)) / (n - k - 1)
}

fit_000 <- arima(shipments, order = c(0, 0, 0))
fit_400 <- arima(shipments, order = c(4, 0, 0))
fit_410 <- arima(shipments, order = c(4, 1, 0))

data.frame(
  order = c("(0,0,0)", "(4,0,0)", "(4,1,0)"),
  nobs = c(fit_000$nobs, fit_400$nobs, fit_410$nobs),
  AICc = round(c(aicc(fit_000), aicc(fit_400), aicc(fit_410)), 2)
)
#>     order nobs    AICc
#> 1 (0,0,0)  160 1730.77
#> 2 (4,0,0)  160 1469.24
#> 3 (4,1,0)  159 1402.39
```

**Rule: always fix d first, then compare AICc strictly among models with the same d.** Look at the `nobs` column: `160` for `d = 0` versus `159` for `d = 1`. Because those models score different data vectors and incompatible likelihoods, comparing `1469.24` against `1402.39` directly is invalid.

=== step === quiz
## Quick check: spotting an invalid comparison

A teammate emails you a summary claiming `ARIMA(1, 0, 1)` (`AICc = 980.4`) beats `ARIMA(1, 1, 1)` (`AICc = 984.1`) because `980.4` is lower by `3.7` points. What is the flaw in that claim?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: changing d changes both the sample size and the target variable being modeled, so their AICc values are not on the same likelihood scale.", "no":"Look at the middle number in (1, 0, 1) versus (1, 1, 1): those models differ in d, which changes the series and observation count behind the likelihood."}
- A difference of 3.7 AICc points is too small to care about on any series.
- The two models use different values of d, so their AICc scores come from incompatible likelihoods.
- ARIMA(1, 0, 1) always needs more parameters than ARIMA(1, 1, 1).
::hint Compare the middle digit `d` in `(1, 0, 1)` and `(1, 1, 1)`.
::hint Remember what `fit$nobs` and the target series change to when `d` increases from `0` to `1`.

=== step === concept
## Walk one concrete path on the grid

<img src="www/lesson-diagrams/Automatic-and-Manual-ARIMA-Selection/stepwise-grid.svg" alt="5 by 5 grid of AICc scores for ARIMA(p, 1, q) orders showing the four starting seeds, the stepwise move from (2, 1, 2) to (2, 1, 3) where all eight neighbors are worse, and the global best (4, 1, 0) at 1402.4 across the higher-scoring p equals 3 row" class="lesson-diagram">

With `d = 1` locked and `AICc` ready, trace how an automatic search walks across candidate `(p, q)` orders starting from four preset guesses (called seeds, distinct from R's `set.seed()`). Each grid cell displays `AICc` rounded to one decimal directly from R's unrounded score (so `1422.446` shows as `1422.4`).

On our sparkling-water shipments, the best starting order is `(2, 1, 2)` at `1450.1`. One step right lands on `(2, 1, 3)` at `1422.4`, where every adjacent neighbor scores worse (`1423.6` to `1459.8`).

The search stops right there and never crosses the worse-scoring (higher `AICc`) `p = 3` row to see `(4, 1, 0)` sitting at `1402.4`.

=== step === concept
## Name the greedy stepwise rule

What you just walked through is a **greedy stepwise search**, popularized by Hyndman and Khandakar in the `forecast` package. Because checking every `(p, d, q)` combination can feel slow on large production jobs, wrappers such as `forecast::auto.arima()` and `fable::ARIMA()` run three quick rules:

- **Fix d and score four seeds:** evaluate `(0, d, 0)`, `(1, d, 0)`, `(0, d, 1)`, and `(2, d, 2)`, and keep the lowest `AICc`.
- **Move to the best +1/-1 neighbor:** inspect only immediate steps of `+1` or `-1` on `p` and `q` (including diagonals), moving to the neighbor with the lowest `AICc`.
- **Stop when stuck:** exit the moment all surrounding neighbors (up to eight on interior cells) score worse.

=== step === quiz
## Quick check: why did stepwise stop early?

In the grid we just traced, why did the automatic stepwise search stop at `ARIMA(2, 1, 3)` (`1422.4`) instead of jumping across the `p = 3` row to `ARIMA(4, 1, 0)` (`1402.4`)?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right: greedy stepwise search only inspects immediate +1 or -1 neighbors, and all eight neighbors around (2, 1, 3) have higher (worse) AICc, so it stops before crossing the p = 3 row.", "no":"Think about which cells a greedy stepwise search is allowed to check from (2, 1, 3). All eight surrounding cells score higher than 1422.4."}
- Because it only inspects immediate +1 or -1 neighbors, and all eight around (2, 1, 3) have higher AICc.
- Because ARIMA(4, 1, 0) uses a different differencing order d, so its AICc score cannot be compared here.
- Because greedy stepwise search skips models with q = 0 whenever it already has an MA term in the seed.
::hint Both `(2, 1, 3)` and `(4, 1, 0)` sit on the same `d = 1` grid.
::hint Look at the eight cells touching `(2, 1, 3)` in the grid diagram.

=== step === concept
## Score the four starting seeds

First, reproduce the start of an automatic stepwise search in base R. At fixed `d = 1`, score the four classic starting seeds (`(0, 1, 0)`, `(1, 1, 0)`, `(0, 1, 1)`, and `(2, 1, 2)`) and see which one wins the opening round (`%.2f` formats two decimal places).

```r
# Score the four classic starting seeds at d = 1
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  AIC(fit) + (2 * k * (k + 1)) / (fit$nobs - k - 1)
}

seeds <- list(c(0, 0), c(1, 0), c(0, 1), c(2, 2))
for (s in seeds) {
  score <- aicc(arima(shipments, order = c(s[1], 1, s[2])))
  cat(sprintf("seed (%d,1,%d): %.2f\n", s[1], s[2], score))
}
#> seed (0,1,0): 1464.34
#> seed (1,1,0): 1463.23
#> seed (0,1,1): 1463.50
#> seed (2,1,2): 1450.08
```

`(2, 1, 2)` starts best at `1450.08`, beating the next-closest seed by more than `13` points.

=== step === concept
## Build the neighbor table and keys

Starting from `(2, 1, 2)` (`1450.08`), the next step tests its eight immediate `+-1` neighbors in `(p, q)`. Three tiny helpers build the candidate table cleanly:

- `score(p, q)` bundles `arima()` and `aicc()` into one shortcut for a `(p, 1, q)` order.
- `nb <- expand.grid(p = 1:3, q = 1:3)` pairs every `p` in `1:3` with every `q` in `1:3` (the center `(2, 2)` plus its eight immediate neighbors).
- `keys <- paste(nb$p, nb$q, sep = ",")` builds all nine text keys at once across whole columns so we can look up cached scores by label. Here are the first three rows of `nb` alongside `keys`:

| Row `i` | `nb$p` | `nb$q` | `keys[i]` |
|---:|---:|---:|---|
| 1 | `1` | `1` | `"1,1"` |
| 2 | `2` | `1` | `"2,1"` |
| 3 | `3` | `1` | `"3,1"` |

=== step === quiz
## Quick check: size the neighbor table

How many total `(p, q)` rows does `expand.grid(p = 1:3, q = 1:3)` create around `(2, 1, 2)`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: 3 values of p paired with 3 values of q give 3 × 3 = 9 rows (the center (2, 2) plus its 8 immediate neighbors).", "no":"Count all pairs formed by combining three values of p (1, 2, 3) with three values of q (1, 2, 3): 3 × 3 = 9 rows."}
- 6 rows (`3 + 3`)
- 9 rows (`3 x 3`, the center plus its 8 immediate neighbors)
- 25 rows (the full `0`-to-`4` grid)
::hint `expand.grid()` pairs every value in the first vector with every value in the second vector.
::hint Multiply the length of `1:3` by the length of `1:3`.

=== step === concept
## Cache finished scores in seen

Because stepping one cell over on the grid revisits several neighbors you already scored, save every finished `AICc` in a named vector `seen`, starting with the seed: `seen <- c("2,2" = 1450.08)`.

Then loop across rows `1` through `nrow(nb)` with `for (i in seq_len(nrow(nb)))` and guard each fit with `if (!keys[i] %in% names(seen))`:

- When `keys[i]` is `"2,2"`, it is already inside `names(seen)`, so the loop skips refitting it.
- When `keys[i]` is `"2,3"`, it is missing from `names(seen)`, so the loop runs `score(2, 3)` and saves `seen["2,3"]`.

=== step === concept
## Inspect the eight neighbors of (2, 1, 2)

Run that cached neighbor scan around `(2, 1, 2)` and sort `seen` from lowest `AICc` to highest:

```r
# Inspect the eight +-1 neighbors around (2, 1, 2) using a cache vector
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)), n = 159, sd = 18)))
score <- function(p, q) {
  f <- arima(shipments, order = c(p, 1, q))
  k <- sum(f$mask) + 1
  AIC(f) + (2 * k * (k + 1)) / (f$nobs - k - 1)
}
seen <- c("2,2" = score(2, 2))
nb <- expand.grid(p = 1:3, q = 1:3)
keys <- paste(nb$p, nb$q, sep = ",")
for (i in seq_len(nrow(nb))) {
  if (!keys[i] %in% names(seen)) seen[keys[i]] <- score(nb$p[i], nb$q[i])
}
sort(round(seen, 2))
#>     2,3     3,2     3,3     3,1     1,3     2,2     1,2     1,1     2,1
#> 1422.45 1423.56 1423.89 1438.72 1443.86 1450.08 1459.82 1465.27 1467.17
```

Among the eight neighbors of `(2, 1, 2)` (`1450.08`), `(2, 1, 3)` drops lowest at `1422.45`, so the search moves one step right.

=== step === quiz
## Quick check: why cache scores in seen?

When the stepwise loop moves from `(2, 1, 2)` to `(2, 1, 3)`, several of `(2, 1, 3)`'s eight neighbors (like `(1, 1, 2)`, `(2, 1, 2)`, and `(3, 1, 2)`) were already fit one step earlier. What does `if (!keys[i] %in% names(seen))` do?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right: !keys[i] %in% names(seen) is TRUE only when that key is missing from seen, so previously fit (p, q) orders reuse their saved AICc score instead of being refit.", "no":"Look at the leading exclamation mark in !keys[i] %in% names(seen): it guards the score() call so the loop fits only orders not yet stored in seen."}
- It refits every neighbor twice so their `AICc` values can be averaged.
- It skips refitting any `(p, q)` order already stored in `seen`, reusing its saved `AICc` score.
- It deletes `(2, 1, 2)` from the grid so the search can jump across the `p = 3` row.
::hint The leading `!` negates `%in%`, meaning "not yet inside".
::hint When `keys[i]` is already in `names(seen)`, the `if` body does not run.

=== step === concept
## Clamp neighbor ranges to 0..4

Now move to `(2, 1, 3)` (`cur <- c(2, 3)`) on our 5-by-5 grid (which caps both `p` and `q` at `0` to `4`). Writing `max(0, cur[1] - 1):min(4, cur[1] + 1)` for `p` (and the same with `cur[2]` for `q`) keeps every neighbor inside `0` to `4` without extra `if` checks:

| Current cell `cur` | Clamped `p` range | Clamped `q` range | Rows in `nb` |
|---|---|---|---|
| Interior `c(2, 3)` | `1:3` | `2:4` | `9` rows |
| Corner `c(4, 0)` | `3:4` (stops at `4`, never `5`) | `0:1` (stops at `0`, never `-1`) | `4` rows |

=== step === concept
## Extract the winning neighbor row

Once every row in `nb` is stored in `seen`, three tiny lookups pull out the best order and its `AICc`:

- **Read scores in row order:** `seen[keys]` extracts the cached `AICc` for every row of `nb`.
- **Find the winning row position:** `best_i <- which.min(seen[keys])` returns the row index of the lowest `AICc` (for example, row `5` where `nb$p[5] = 2`, `nb$q[5] = 3`, and `keys[5] = "2,3"`).
- **Read the plain score:** double brackets `seen[[keys[best_i]]]` (here `seen[["2,3"]]`) return the plain number `1422.45` without its `"2,3"` label.

=== step === concept
## Scan the neighborhood around (2, 1, 3)

Run that clamped neighbor scan around `(2, 1, 3)` (`1422.45`) and check which row wins:

```r
# Scan the 9-cell neighborhood around (2, 1, 3) clamped to 0..4
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)), n = 159, sd = 18)))
score <- function(p, q) {
  f <- arima(shipments, order = c(p, 1, q))
  k <- sum(f$mask) + 1
  AIC(f) + (2 * k * (k + 1)) / (f$nobs - k - 1)
}

cur <- c(2, 3)
seen <- c("2,3" = score(2, 3))
nb <- expand.grid(p = max(0, cur[1] - 1):min(4, cur[1] + 1),
                  q = max(0, cur[2] - 1):min(4, cur[2] + 1))
keys <- paste(nb$p, nb$q, sep = ",")
for (i in seq_len(nrow(nb))) {
  if (!keys[i] %in% names(seen)) seen[keys[i]] <- score(nb$p[i], nb$q[i])
}
best_i <- which.min(seen[keys])
c(best_p = nb$p[best_i], best_q = nb$q[best_i], best_aicc = round(seen[[keys[best_i]]], 2))
#>    best_p    best_q best_aicc
#>      2.00      3.00   1422.45
sort(round(seen, 2))
#>     2,3     3,2     3,3     1,4     2,4     3,4     1,3     2,2     1,2
#> 1422.45 1423.56 1423.89 1424.18 1426.36 1428.23 1443.86 1450.08 1459.82
```

`(2, 1, 3)` itself (`best_p = 2`, `best_q = 3`, `1422.45`) wins its entire 9-cell neighborhood, beating all eight surrounding neighbors (`1423.56` to `1459.82`). (R prints `2.00` and `3.00` to match the two decimals of `best_aicc`.)

=== step === quiz
## Quick check: read the neighbor scan result

In the scan around `(2, 1, 3)` (`AICc = 1422.45`), the winning row is `(2, 1, 3)` itself while the closest surrounding neighbor `(3, 1, 2)` sits higher at `1423.56`. What does that tell a greedy stepwise search to do next?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right: since no immediate neighbor lowers AICc below 1422.45, a greedy stepwise search stops at (2, 1, 3).", "no":"Compare the closest surrounding neighbor (1423.56) against the current cell (1422.45): lower AICc is better, so none of the eight neighbors improves the fit."}
- Stop at `(2, 1, 3)`, because none of its eight immediate neighbors lowers `AICc` below `1422.45`.
- Move to `(3, 1, 2)` anyway so it can keep walking toward `p = 4`.
- Refit `(2, 1, 3)` with `d = 0` to see if `AICc` drops further.
::hint Remember that lower `AICc` is better, and `(2, 1, 3)` already beat all eight surrounding cells.
::hint Greedy stepwise search moves only when an immediate neighbor beats the current cell.

=== step === concept
## Trace Pass 1 and Pass 2 of the stepwise loop

To automate that exact scan from the four cached seeds (`(0, 0)`, `(1, 0)`, `(0, 1)`, `(2, 2)`), track `best_aicc` (the lowest `AICc` found so far, starting at `seen[["2,2"]] = 1450.08`) inside a `repeat` loop (which keeps repeating until `break` exits it).

Because `nb` includes `cur` itself, when no neighbor beats `cur`, `best_i` lands right back on `cur`. Checking `if (seen[[keys[best_i]]] >= best_aicc - 1e-6) break` exits unless a neighbor lowers `best_aicc` by more than `1e-6` (`0.000001`), ignoring tiny floating-point ties:

| Pass | Starting `cur` (`best_aicc`) | Cached vs. newly fit neighbors | Outcome |
|---|---|---|---|
| Pass 1 | `(2, 2)` (`1450.08`) | `8` new neighbors fit around `(2, 2)` | Lowest is `(2, 3)` (`1422.45`); move to `(2, 3)` |
| Pass 2 | `(2, 3)` (`1422.45`) | `5` already cached; `3` new (`(1, 4)`, `(2, 4)`, `(3, 4)`) | `best_i` stays on `(2, 3)`; `break` at `15 of 25` on the 5-by-5 (`0`-to-`4`) grid |

=== step === concept
## Run the stepwise loop until stuck

Wrap that exact neighbor scan inside `repeat` starting from the four cached seeds and watch it stop after two passes:

```r
# 1. Setup: simulate shipments and define score(p, q)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)), n = 159, sd = 18)))
score <- function(p, q) {
  f <- arima(shipments, order = c(p, 1, q))
  k <- sum(f$mask) + 1
  AIC(f) + (2 * k * (k + 1)) / (f$nobs - k - 1)
}

# 2. Start from the four cached seeds and the best seed (2, 2)
seen <- c("0,0" = score(0, 0), "1,0" = score(1, 0),
          "0,1" = score(0, 1), "2,2" = score(2, 2))
cur <- c(2, 2)
best_aicc <- seen[["2,2"]]

# 3. Repeat one-step neighbor scans until no neighbor improves AICc
repeat {
  nb <- expand.grid(p = max(0, cur[1] - 1):min(4, cur[1] + 1),
                    q = max(0, cur[2] - 1):min(4, cur[2] + 1))
  keys <- paste(nb$p, nb$q, sep = ",")
  for (i in seq_len(nrow(nb))) {
    if (!keys[i] %in% names(seen)) seen[keys[i]] <- score(nb$p[i], nb$q[i])
  }
  best_i <- which.min(seen[keys])
  if (seen[[keys[best_i]]] >= best_aicc - 1e-6) break
  cur <- c(nb$p[best_i], nb$q[best_i])
  best_aicc <- seen[[keys[best_i]]]
  cat(sprintf("move (%d,1,%d): %.2f\n", cur[1], cur[2], best_aicc))
}
cat(sprintf("stop (%d,1,%d): %.2f (%d of 25 fit)\n", cur[1], cur[2], best_aicc, length(seen)))
#> move (2,1,3): 1422.45
#> stop (2,1,3): 1422.45 (15 of 25 fit)
```

That `15 of 25` count in the 5-by-5 (`0`-to-`4`) grid covers the `4` seeds, the `8` neighbors of `(2, 2)`, and `3` new neighbors of `(2, 3)` (`(1, 4)`, `(2, 4)`, and `(3, 4)`), because the other five were already cached. Because `(2, 1, 3)` beats all eight of its immediate neighbors, greedy search stops at a **local minimum** without ever fitting `(4, 1, 0)`.

=== step === quiz
## Quick check: order the stepwise loop

Drag these four steps into the order an automatic stepwise ARIMA search actually runs them.

::reorder {"gate":true, "prompt":"Arrange the stepwise ARIMA search from first step to last.", "ok":"That is the full loop: fix d first, pick the best seed, step locally by +-1 on (p, q), and stop when no immediate neighbor lowers AICc.", "no":"Think about what must be locked before AICc is valid, when the seeds run, and what triggers the exit."}
- Fix the differencing order d before scoring any models
- Score the starting seed orders and keep the lowest AICc
- Test immediate +1/-1 neighbors in (p, q) and move to the best improvement
- Stop as soon as no immediate neighbor lowers AICc
::hint AICc cannot be compared across models until the first step is fixed.
::hint The loop only moves to neighbors after a starting seed is selected.

=== step === concept
## Run the exhaustive grid search

When you suspect a greedy search stopped early, widen the search to check every candidate in a bounded `(p, q)` grid at the same `d`. In production packages, setting `stepwise = FALSE` in `forecast::auto.arima()` or `fable::ARIMA()` performs this broader search instead of stopping at the first local dip.

In base R, `expand.grid(p = 0:4, q = 0:4)` builds all 25 `(p, q)` combinations, while `NA_integer_` and `NA_real_` pre-allocate typed empty placeholders for integers and decimals.

A short `for` loop fits every `(p, 1, q)` order in under a second, sorts the rows by ascending `AICc` using `order(grid$AICc)` (which returns the sorted row indices), and prints `delta` (each model's gap above the lowest `AICc`).

```r
# Exhaustive 5x5 grid search at d = 1 (similar to stepwise = FALSE)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  AIC(fit) + (2 * k * (k + 1)) / (fit$nobs - k - 1)
}

grid <- expand.grid(p = 0:4, q = 0:4)
grid$k <- NA_integer_
grid$AICc <- NA_real_
for (i in seq_len(nrow(grid))) {
  f <- arima(shipments, order = c(grid$p[i], 1, grid$q[i]))
  grid$k[i] <- sum(f$mask) + 1
  grid$AICc[i] <- aicc(f)
}
grid <- grid[order(grid$AICc), ]
grid$order <- sprintf("(%d,1,%d)", grid$p, grid$q)
grid$delta <- round(grid$AICc - min(grid$AICc), 2)
grid$AICc <- round(grid$AICc, 2)
print(head(grid[, c("order", "k", "AICc", "delta")], 7), row.names = FALSE)
#>   order k    AICc delta
#> (4,1,0) 5 1402.39  0.00
#> (4,1,1) 6 1403.09  0.70
#> (4,1,2) 7 1405.20  2.81
#> (4,1,3) 8 1406.90  4.51
#> (4,1,4) 9 1407.29  4.91
#> (0,1,4) 5 1422.14 19.75
#> (2,1,3) 6 1422.45 20.06
```

Every `p = 4` model dominates the leaderboard. Stepwise's `(2, 1, 3)` sits back in seventh place, `20.06` `AICc` points worse than `ARIMA(4, 1, 0)` (`1402.39`), and uses one more parameter (`k = 6` versus `k = 5`).

=== step === widget
## Compare key candidates visually

Raw `AICc` numbers like `1402.39` and `1422.45` are easier to weigh as gaps above the best model (`delta_aicc = AICc - 1402.387`, subtracting the unrounded winner `AICc`), where `0` is the grid winner.

Toggle between `bar` and `line` to see the flat cluster of top orders (`0` to `2.81`), followed by the steep jump to `(0, 1, 4)` (`19.75`) and the greedy pick `(2, 1, 3)` (`20.06`).

Notice `(3, 1, 2)` (`21.18`, `AICc = 1423.56`) sitting right on the `p = 3` barrier between `(2, 1, 3)` and `(4, 1, 0)`, and the starting seed `(2, 1, 2)` far back at `47.69` (`AICc = 1450.08`).

::widget chart-plotter {"data":[{"x":"(4,1,0)","y":0},{"x":"(4,1,1)","y":0.7},{"x":"(4,1,2)","y":2.81},{"x":"(0,1,4)","y":19.75},{"x":"(2,1,3)","y":20.06},{"x":"(3,1,2)","y":21.18},{"x":"(2,1,2)","y":47.69}],"geoms":["bar","line"],"x":"order","y":"delta_aicc","code":{"bar":"ggplot(df, aes(factor(order, levels = order), delta_aicc)) + geom_col(fill = \"#1f7a55\") + labs(x = \"ARIMA(p,1,q) order\", y = \"AICc above (4,1,0)\")","line":"ggplot(df, aes(factor(order, levels = order), delta_aicc, group = 1)) + geom_line(color = \"#1f7a55\", linewidth = 1) + geom_point(color = \"#1f7a55\", size = 2.5) + labs(x = \"ARIMA(p,1,q) order\", y = \"AICc above (4,1,0)\")"}}

Notice the second takeaway sitting right next to `(4, 1, 0)`: adding extra MA terms to get `(4, 1, 1)` or `(4, 1, 2)` moves `delta_aicc` upward (`+0.70` and `+2.81`), never downward. That is why **parsimony** (preferring fewer parameters when extra terms do not earn their keep) is the second check.

=== step === quiz
## Predict the cost of one extra AR term

We already saw `ARIMA(4, 1, 0)` leads the 5-by-5 grid at `AICc = 1402.39` (`k = 5`, where the `n = 159` small-sample penalty is `0.39`). What if we step past the edge of the grid to `ARIMA(5, 1, 0)` (`k = 6`, penalty `0.55`)? Adding `ar5` raises the log-likelihood by `0.663` (from `-695.997` to `-695.334`). Predict what `aicc(fit_510) - aicc(fit_410)` will print.

::predict {"correct":2, "gate":true, "code":"fit_410 <- arima(shipments, order = c(4, 1, 0))\nfit_510 <- arima(shipments, order = c(5, 1, 0))\nround(aicc(fit_510) - aicc(fit_410), 2)", "ok":"Right: AIC subtracts 2 × logLik and adds 2 × k, so a 0.663 log-likelihood gain drops -2 × logLik by 1.33 while the extra parameter costs +2.00 plus +0.16 in small-sample penalty (0.55 - 0.39): +0.83 overall.", "no":"Compare the fit gain (2 × 0.663 = 1.33) against the cost of one extra parameter (+2.00 in AIC, plus +0.16 extra AICc penalty from 0.39 to 0.55)."}
- About -1.33, because log-likelihood improved by 0.663
- About +0.83, because the small fit gain does not pay for the extra parameter
- About 0.00, because extra AR terms are free in AICc
::hint Remember `AIC = -2 * logLik + 2 * k`, so one extra parameter starts with a `+2.00` penalty before the small-sample shift (`0.55 - 0.39 = +0.16`).
::hint Subtract `2 * 0.663 = 1.33` from `+2.00 + 0.16 = +2.16`.

=== step === concept
## Check parsimony and coefficient standard errors

A low `AICc` tells you how a model ranks overall, not whether every single term inside it is doing real work. Always inspect `coef(fit)` alongside its standard error: the variance of each estimate sits on the diagonal of `fit$var.coef`, so `sqrt(diag(fit$var.coef))` gives the standard error showing how tightly the data pins each term down.

Let us run that check on `ARIMA(4, 1, 0)` and `ARIMA(4, 1, 1)`.

```r
# Inspect coefficients, standard errors, and ratios for (4,1,0) and (4,1,1)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

show_se <- function(fit) {
  se <- sqrt(diag(fit$var.coef))
  round(data.frame(coef = coef(fit), se = se, ratio = coef(fit) / se), 3)
}

show_se(arima(shipments, order = c(4, 1, 0)))
#>       coef    se  ratio
#> ar1  0.051 0.064  0.800
#> ar2  0.079 0.065  1.218
#> ar3 -0.068 0.064 -1.066
#> ar4 -0.576 0.064 -8.953
show_se(arima(shipments, order = c(4, 1, 1)))
#>       coef    se  ratio
#> ar1  0.166 0.115  1.445
#> ar2  0.063 0.069  0.915
#> ar3 -0.074 0.067 -1.113
#> ar4 -0.559 0.070 -8.044
#> ma1 -0.174 0.142 -1.230
```

As a practical rule of thumb (roughly matching whether a 95% confidence interval crosses zero), **if |coef / se| is smaller than roughly 2, the estimate is indistinguishable from zero (just noise).**

Two clues jump straight off the screen. First, in `ARIMA(4, 1, 1)`, the extra `ma1` term has a ratio of `-1.230`, confirming it is unnecessary. Second, even in `ARIMA(4, 1, 0)`, `ar1`, `ar2`, and `ar3` all sit near zero while **ar4 is -0.576 (-8.953 standard errors from zero)**, pointing to a four-week grocery replenishment echo.

=== step === quiz
## Quick check: read coefficient standard errors

Which two statements describe trouble or wasted complexity when auditing a candidate ARIMA model?

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct: a term smaller than roughly two standard errors looks like noise, and adding a term that raises AICc fails parsimony.", "no":"Focus on which signals mean an extra term is NOT helping or is indistinguishable from zero."}
- A newly added ma1 term prints coef = -0.174 with se = 0.142.
- The grid winner ar4 term prints coef = -0.576 with se = 0.064.
- Adding a parameter raises AICc from 1402.39 to 1403.09.
- A model uses fewer parameters and achieves a lower AICc than its rival.
::hint Compute `|coef / se|` for each term and compare it to `2`.
::hint Remember that lower `AICc` with fewer parameters is a win, not a warning.

=== step === concept
## Spot leftover echoes in the residual ACF

Now run the third check: inspect the residuals. If under-predicting shipments this week means tending to over-predict four weeks later, your errors still carry a repeating pattern. Even if a model wins its local search, it fails when those misses stay predictable. **Residual autocorrelation** means today's miss predicts a future miss, so the model left real signal behind.

<img src="www/lesson-diagrams/Automatic-and-Manual-ARIMA-Selection/residual-acf-compare.svg" alt="Side by side residual ACF bar charts for lags 1 to 8 comparing stepwise ARIMA(2,1,3) which spikes past the dashed 0.155 band at lags 4, 5, and 8 with Ljung-Box p-value 0.00004 against grid winner ARIMA(4,1,0) where all 8 bars stay inside the band with Ljung-Box p-value 0.331" class="lesson-diagram">

The Ljung-Box p-values printed at the top of each panel preview the formal residual test we run next, where a p-value below 0.05 flags leftover pattern (`0.00004` fails) and a p-value of 0.05 or higher passes (`0.331` passes).

Recall the approximate 95 percent white-noise band for `n = 159` differenced weeks: `+-1.96 / sqrt(159) = +-0.155`. Stepwise `ARIMA(2, 1, 3)` breaks past that dashed band at lags 4 (`-0.256`), 5 (`+0.196`), and 8 (`+0.177`), while grid winner `ARIMA(4, 1, 0)` keeps all eight lags cleanly inside.

=== step === concept
## How the Ljung-Box test checks white noise
::prose-only the residual ACF bars are shown on the immediately preceding slide

To check those residual spikes formally instead of relying on eyeballs alone, run the **Ljung-Box test** with `Box.test(..., lag = 10, type = "Ljung-Box", fitdf = p + q)`. Checking up to `lag = 10` tests lags 1 through 10 jointly, safely past `p + q` (so `lag - (p + q)` stays positive).

Passing `fitdf = p + q` subtracts one degree of freedom for each freely estimated AR or MA term (`df = lag - fitdf`), because fitting those terms already absorbs part of the variation in the residuals. Neither `k` nor `fitdf` counts `d`, and unlike `k` in `AICc`, `fitdf` also leaves out the residual variance.

Read the result through `X-squared` (the Ljung-Box test statistic summarizing leftover lag correlations) and the **p-value** (distinct from the AR order `p`): `p-value < 0.05` flags leftover pattern in the residuals, while `p-value >= 0.05` shows no strong evidence against white noise, so the residuals pass.

=== step === concept
## Run Ljung-Box on the stepwise pick and grid winner

Compare `fit_213` (`fitdf = 2 + 3 = 5`) against `fit_410` (`fitdf = 4 + 0 = 4`) at `lag = 10`:

```r
# Run Ljung-Box residual tests on the stepwise pick and grid winner
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

fit_213 <- arima(shipments, order = c(2, 1, 3))
fit_410 <- arima(shipments, order = c(4, 1, 0))

Box.test(residuals(fit_213), lag = 10, type = "Ljung-Box", fitdf = 5)
#> 
#> 	Box-Ljung test
#> 
#> data:  residuals(fit_213)
#> X-squared = 27.797, df = 5, p-value = 3.988e-05
Box.test(residuals(fit_410), lag = 10, type = "Ljung-Box", fitdf = 4)
#> 
#> 	Box-Ljung test
#> 
#> data:  residuals(fit_410)
#> X-squared = 6.89, df = 6, p-value = 0.3311
```

`ARIMA(2, 1, 3)` uses `df = 10 - 5 = 5` and fails decisively (`3.988e-05`, about `0.00004`). `ARIMA(4, 1, 0)` uses `df = 10 - 4 = 6` and passes cleanly with `p-value = 0.3311`.

=== step === tryit
## Practice: audit the stepwise pick with Ljung-Box

Fill in the `fitdf` blank so `Box.test()` adjusts degrees of freedom accurately for `fit_213` (an `ARIMA(2, 1, 3)` model with `p = 2` and `q = 3`), then run the code to verify its p-value.

```r
# Run the Ljung-Box residual check on the stepwise pick ARIMA(2, 1, 3)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))
fit_213 <- arima(shipments, order = c(2, 1, 3))
lb_213 <- Box.test(residuals(fit_213), lag = 10, type = "Ljung-Box", fitdf = ____)
lb_213
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:[^\\n]*\\n)*?[ \\t]*lb_213[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?Box[.]test[ \\t]*[(][ \\t]*residuals[ \\t]*[(][ \\t]*fit_213[ \\t]*[)][ \\t]*,[ \\t]*lag[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"Ljung-Box\"|'Ljung-Box')[ \\t]*,[ \\t]*fitdf[ \\t]*=[ \\t]*(?:5L?|2L?[ \\t]*[+][ \\t]*3L?|3L?[ \\t]*[+][ \\t]*2L?|sum[ \\t]*[(][ \\t]*fit_213[$]mask[ \\t]*[)]|length[ \\t]*[(][ \\t]*coef[ \\t]*[(][ \\t]*fit_213[ \\t]*[)][ \\t]*[)])[ \\t]*[)](?![\\s\\S]*?(?:\\n|;)[ \\t]*lb_213[ \\t]*(?:<-|=(?!=)))[ \\t]*(?:#[^\\n]*)?(?:\\n|$)", "gate":true, "ok":"Spot on: fitdf = p + q = 2 + 3 = 5 leaves df = 10 - 5 = 5, returning X-squared = 27.797 and p-value = 3.988e-05.", "no":"Set fitdf to p + q for ARIMA(2, 1, 3). Do not include d or the residual variance."}
::hint For `ARIMA(p, d, q)`, pass `fitdf = p + q` (the number of AR plus MA terms).
::hint Here `p = 2` and `q = 3`, so `p + q` is `5`.
::solution
```r
# Run the Ljung-Box residual check on the stepwise pick ARIMA(2, 1, 3)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))
fit_213 <- arima(shipments, order = c(2, 1, 3))
lb_213 <- Box.test(residuals(fit_213), lag = 10, type = "Ljung-Box", fitdf = 5)
lb_213
```

=== step === concept
## Inspect the differenced PACF

Now that the grid winner `ARIMA(4, 1, 0)` passed the Ljung-Box check, inspect whether its three tiny terms (`ar1` to `ar3`) can be dropped while keeping its huge `ar4` (`-0.576`).

Check `pacf(diff(shipments))` directly to see which lags carry real signal. Unlike `acf()`, `pacf()` starts at lag `1` directly (no `[-1]` needed, though base R still stores its values inside `$acf`), and `as.numeric()` turns R's result into a plain vector of lags `1` through `8`.

```r
# Inspect partial autocorrelations of diff(shipments) at lags 1 to 8
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

round(as.numeric(pacf(diff(shipments), lag.max = 8, plot = FALSE)$acf), 3)
#> [1]  0.139  0.028 -0.152 -0.570 -0.089 -0.025 -0.108  0.054
```

Lag 4 spikes sharply to `-0.570`, far outside the `+-0.155` white-noise band, while lags 1 to 3 and lags 5 to 8 all sit inside it. Even lag 3 at `-0.152` stays just inside the band before accounting for `ar4`. That single spike confirms the four-week restock echo.

=== step === concept
## Fit a sparse lag-4 model

To fit only lag 4, using `fixed = c(0, 0, 0, NA)` in `arima()` pins `ar1`, `ar2`, and `ar3` to `0` and estimates only `ar4` (`NA` means free to estimate). Adding `transform.pars = FALSE` turns off an internal AR parameter transformation that raises a warning when some lags are pinned to zero.

Because only `ar4` is freely estimated (`sum(fit_sparse$mask)` is `1`, so `aicc(fit_sparse)` automatically uses `k = 2`), pass `fitdf = 1` to `Box.test()`. The snippet uses `unname()` (which strips the label so the vector prints cleanly) for `LB_Q` (the `X-squared` statistic) and `LB_p`.

```r
# Fit a sparse lag-4 manual ARIMA(4, 1, 0) and audit residuals with fitdf = 1
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))

aicc <- function(fit) {
  k <- sum(fit$mask) + 1
  AIC(fit) + (2 * k * (k + 1)) / (fit$nobs - k - 1)
}

fit_sparse <- arima(shipments, order = c(4, 1, 0),
                    fixed = c(0, 0, 0, NA), transform.pars = FALSE)
lb_sparse <- Box.test(residuals(fit_sparse), lag = 10, type = "Ljung-Box", fitdf = 1)
c(
  ar4 = round(coef(fit_sparse)[["ar4"]], 3),
  se = round(sqrt(diag(fit_sparse$var.coef))[["ar4"]], 3),
  AICc = round(aicc(fit_sparse), 2),
  LB_Q = round(unname(lb_sparse$statistic), 3),
  LB_p = round(unname(lb_sparse$p.value), 4)
)
#>       ar4        se      AICc      LB_Q      LB_p
#>   -0.5900    0.0630 1399.2500   11.9050    0.2187
```

The single estimated lag holds at `ar4 = -0.5900` (`se = 0.0630`), and `AICc` drops to `1399.25`, beating full `ARIMA(4, 1, 0)` (`1402.39`) by `3.14` points. The Ljung-Box check gives `LB_Q = 11.905` and `LB_p = 0.2187`, showing no strong evidence against white noise. R pads every entry in the printed numeric vector to four decimals to match `LB_p`.

=== step === concept
## Compare all three models side by side

Put all three models on the same `d = 1` scoreboard. Here the sparse model's `ar4` (`-0.590`, `se = 0.063`) stays close to the full model's `-0.576`, and `fitdf = 1` applies to the sparse model because only one AR term was estimated.

| Model | Free AR/MA terms | AICc (`d = 1`) | Ljung-Box `p-value` (lag 10) | Verdict |
|---|---|---|---|---|
| Stepwise `ARIMA(2, 1, 3)` | 5 | 1422.45 | 0.00004 | Fail (local minimum, correlated errors) |
| Grid `ARIMA(4, 1, 0)` | 4 | 1402.39 | 0.3311 | Pass (clean residuals, beats stepwise by 20.06) |
| Manual sparse `ARIMA(4, 1, 0)` | 1 | 1399.25 | 0.2187 | Pass (fewest terms, lowest AICc by 3.14) |

Fixing zero lags works best when a real operational cycle (like a four-week grocery restock) justifies dropping the intermediate lags. Otherwise, keep the full `ARIMA(4, 1, 0)` so you do not prune out real signal by chasing sample noise.

=== step === quiz
## Quick check: match each audit check to its job

Pair each of the three checks with the exact problem it is built to catch.

::match {"gate":true, "prompt":"Match each ARIMA check to the failure mode it catches.", "pairs":[["AICc at fixed d","Ranks candidate orders without rewarding needless terms"],["Coefficient standard errors","Flags AR or MA terms indistinguishable from zero"],["Ljung-Box test (fitdf = p + q)","Catches leftover autocorrelation in the residuals"]], "ok":"All three matched: AICc compares candidates, standard errors prune weak terms, and Ljung-Box guards against correlated forecast errors.", "no":"Look at what each tool actually inspects: overall fit vs complexity, individual parameter precision, or residual correlation."}
::hint One check looks at the residuals after fitting.
::hint One check divides each individual estimate by its uncertainty.

=== step === tryit
## Practice: run the AICc and Ljung-Box audit on ARIMA(4, 1, 0)

Complete both blanks to compute the exact small-sample `AICc` denominator and the Ljung-Box `fitdf` for the grid winner `ARIMA(4, 1, 0)`.

```r
# Compute AICc and run the Ljung-Box check on ARIMA(4, 1, 0)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))
fit_410 <- arima(shipments, order = c(4, 1, 0))
n <- fit_410$nobs
k <- sum(fit_410$mask) + 1
aicc_410 <- AIC(fit_410) + (2 * k * (k + 1)) / (____)
lb_410 <- Box.test(residuals(fit_410), lag = 10, type = "Ljung-Box", fitdf = ____)
c(AICc = round(aicc_410, 2), p_value = round(lb_410$p.value, 4))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:[^\\n]*\\n)*?[ \\t]*aicc_410[ \\t]*(?:<-|=)[ \\t]*AIC[ \\t]*[(][ \\t]*fit_410[ \\t]*[)][ \\t]*[+][ \\t]*[(][ \\t]*2[ \\t]*[*][ \\t]*k[ \\t]*[*][ \\t]*[(][ \\t]*k[ \\t]*[+][ \\t]*1[ \\t]*[)][ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:(?:n|159L?|fit_410[$]nobs)[ \\t]*-[ \\t]*(?:(?:k|5L?)[ \\t]*-[ \\t]*1L?|1L?[ \\t]*-[ \\t]*(?:k|5L?)|[(][ \\t]*(?:(?:k|5L?)[ \\t]*[+][ \\t]*1L?|1L?[ \\t]*[+][ \\t]*(?:k|5L?))[ \\t]*[)]|6L?)|153L?)[ \\t]*[)](?![\\s\\S]*?(?:\\n|;)[ \\t]*aicc_410[ \\t]*(?:<-|=(?!=)))[ \\t]*(?:#[^\\n]*)?\\n(?:[ \\t]*(?:#[^\\n]*)?\\n)*[ \\t]*lb_410[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?Box[.]test[ \\t]*[(][ \\t]*residuals[ \\t]*[(][ \\t]*fit_410[ \\t]*[)][ \\t]*,[ \\t]*lag[ \\t]*=[ \\t]*10L?[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"Ljung-Box\"|'Ljung-Box')[ \\t]*,[ \\t]*fitdf[ \\t]*=[ \\t]*(?:4L?|4L?[ \\t]*[+][ \\t]*0L?|0L?[ \\t]*[+][ \\t]*4L?|k[ \\t]*-[ \\t]*1L?|sum[ \\t]*[(][ \\t]*fit_410[$]mask[ \\t]*[)]|length[ \\t]*[(][ \\t]*coef[ \\t]*[(][ \\t]*fit_410[ \\t]*[)][ \\t]*[)])[ \\t]*[)](?![\\s\\S]*?(?:\\n|;)[ \\t]*lb_410[ \\t]*(?:<-|=(?!=)))[ \\t]*(?:#[^\\n]*)?(?:\\n|$)", "gate":true, "ok":"Clean pass: denominator n - k - 1 (153) gives AICc = 1402.39, and fitdf = 4 gives Ljung-Box p-value = 0.3311.", "no":"First blank is the AICc denominator using n and k (n - k - 1). Second blank is p + q for ARIMA(4, 1, 0)."}
::hint The `AICc` denominator is `n - k - 1` (`159 - 5 - 1 = 153`).
::hint `ARIMA(4, 1, 0)` has `p = 4` and `q = 0`, so `fitdf = 4`.
::solution
```r
# Compute AICc and run the Ljung-Box check on ARIMA(4, 1, 0)
set.seed(29)
shipments <- round(520 + as.numeric(arima.sim(
  model = list(order = c(4, 1, 0), ar = c(0, 0, 0, -0.58)),
  n = 159, sd = 18
)))
fit_410 <- arima(shipments, order = c(4, 1, 0))
n <- fit_410$nobs
k <- sum(fit_410$mask) + 1
aicc_410 <- AIC(fit_410) + (2 * k * (k + 1)) / (n - k - 1)
lb_410 <- Box.test(residuals(fit_410), lag = 10, type = "Ljung-Box", fitdf = 4)
c(AICc = round(aicc_410, 2), p_value = round(lb_410$p.value, 4))
```

=== step === concept
## Your three-check audit habit

Whether you search with base R loops or call production wrappers like `forecast::auto.arima(stepwise = FALSE)` and `fable::ARIMA(stepwise = FALSE)`, run the same quick audit before sending forecasts to operations:

- **Fix d first, then check AICc on a wider grid:** compare orders only at the same differencing order `d`, and verify the automatic winner holds up beyond immediate `+-1` neighbors.
- **Check parsimony and coefficient standard errors:** question extra AR or MA terms that barely improve `AICc` or sit within roughly two standard errors of zero; inspect the ACF/PACF for domain-backed cycles such as a four-week restock echo.
- **Confirm white-noise residuals:** run `Box.test(residuals(fit), lag = 10, type = "Ljung-Box", fitdf = p + q)` (using the number of freely estimated AR/MA terms when lags are fixed) and investigate any `p-value < 0.05`.

=== step === quiz
## Final check: complete the audit rule

Fill in the three blanks from the word bank to summarize the audit sequence.

::fill-blank {"gate":true, "prompt":"Before trusting an automatic ARIMA pick, fix ___ first, widen the search past greedy neighbors to compare ___, and confirm residuals pass the ___ test with fitdf = p + q.", "blanks":["d","AICc","Ljung-Box"], "bank":["d","AICc","Ljung-Box","AIC","p","trend"], "ok":"Exactly right: lock d so likelihoods stay comparable, rank candidates by AICc on a wider grid, and verify white-noise residuals with Ljung-Box.", "no":"Think about the middle order digit that changes fit$nobs, the small-sample score used inside the grid, and the white-noise test in Box.test()."}
::hint The first blank is the differencing order that must stay equal across models.
::hint The second blank penalizes extra parameters on shorter series; the third blank is the Box.test() type.

=== step === concept
## References
::prose-only the sources are text, not a visual

- Hyndman, R. J., and Khandakar, Y. (2008). [Automatic Time Series Forecasting: The forecast Package for R](https://www.jstatsoft.org/article/view/v027i03). Journal of Statistical Software, 27(3).
- Hyndman, R. J., and Athanasopoulos, G. [Forecasting: Principles and Practice (3rd ed.), Section 9.7: ARIMA modelling in fable](https://otexts.com/fpp3/arima-r.html).
- R Core Team. [stats::arima documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html).
- R Core Team. [stats::Box.test documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/box.test.html).

=== step === complete
## Lesson complete

You saw how an automatic stepwise search picks a starting seed, steps by `+1` or `-1` on `(p, q)`, and can stall in a local minimum (`ARIMA(2, 1, 3)`) even when a much cleaner model (`ARIMA(4, 1, 0)`) sits across the worse-scoring `p = 3` row.

You audited candidate orders in base R with three checks: `AICc` at a fixed differencing order `d`, parameter parsimony and standard errors, and the Ljung-Box residual test with `fitdf = p + q`. From there, reading the PACF let you fit a 1-AR-term lag-4 model (`AICc = 1399.25`, `p-value = 0.2187`) that beats both the greedy search and the full grid.
