---
title: "Imbalanced Classification Lesson 1: Beyond Binary: Multiclass Classification"
description: "Extend binary logistic regression to three or more classes with One-vs-Rest and One-vs-One, decode K x K confusion matrices, and catch rare-class failures with macro, weighted, and micro F1."
catalog_blurb: "Classify multiple classes with One-vs-Rest and score rare classes fairly"
post_type: "LESSON"
curriculum_id: "6.80.1"
course_id: "ds-imbalanced-classification"
course_title: "Imbalanced Classification in R"
course_lesson: "1"
course_total: "6"
course_landing: "R-Imbalanced-Classification-Course.html"
course_prev: ""
course_next: "Class-Imbalance-and-Resampling.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
---

=== step === cover
## Beyond Binary: Multiclass Classification

<img src="www/lesson-scenes/Beyond-Binary-Multiclass-Classification.webp" alt="A compact recycling sorting chute with a hinged diverter gate misrouting an orange food tray into an overflowing tan jug bin while the orange tray bin sits nearly empty beside a tidy green bottle bin" class="lesson-scene-img">

A regional recycling plant sorts plastic items off a moving conveyor belt using optical **gloss** and **density** sensors. Each item belongs to one of three resin types: clear **PET** bottles, opaque **HDPE** jugs, or rarer **PP** food trays, which make up just 10% of the belt.

On a 200-item audit, the plant's automated sorter posts **86% overall accuracy**. Yet recycled bales keep failing inspection and getting rejected for plastic contamination.

How can a sorter get 86% of items right and still contaminate bales, and how do you turn binary logistic regression into a model for three or more classes?

=== step === concept
## Meet the 200-Item Conveyor-Belt Audit

Binary logistic regression expects a two-value target (`0` or `1`). Here every item carries one of **K = 3** mutually exclusive resin labels: `PET`, `HDPE`, or `PP`.

The plot below shows all 200 audited items measured on **optical gloss** (0 to 100 gloss units, GU) and **density** (`g/cm3`).

<img src="www/lesson-diagrams/Beyond-Binary-Multiclass-Classification/conveyor-resin-map.svg" alt="Scatter plot of 200 conveyor-belt plastic items by optical gloss and density, showing 100 PET bottles, 80 HDPE jugs, and 20 rare PP trays overlapping HDPE and sitting below PET" class="lesson-diagram">

Notice where the 20 rare **PP** trays sit: tucked directly inside **HDPE**'s zone and just below **PET**.

=== step === concept
## Recreate the Audit in Base R

Let's recreate those exact 200 items in base R and inspect one typical item from each resin (rows 58, 111, and 191). Here `rnorm(n, mean, sd)` creates simulated normal draws with mean and SD, while `pmax()` and `pmin()` inside `data.frame()` clamp values element-by-element (unlike `max()` and `min()`, which collapse a vector to one number).

```r
# Simulate a 200-item conveyor-belt audit of three plastic resins
set.seed(42)
n_pet <- 100
n_hdpe <- 80
n_pp <- 20
resin <- c(rep("PET", n_pet), rep("HDPE", n_hdpe), rep("PP", n_pp))
gloss <- c(rnorm(n_pet, 72, 16), rnorm(n_hdpe, 42, 15), rnorm(n_pp, 54, 14))
density <- c(rnorm(n_pet, 1.35, 0.22), rnorm(n_hdpe, 0.97, 0.14), rnorm(n_pp, 0.92, 0.12))
# keep gloss in [5, 99] and density >= 0.70
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
table(df$resin)
#> 
#>  PET HDPE   PP 
#>  100   80   20
df[c(58, 111, 191), ]
#>     gloss density resin
#> 58   73.4    1.36   PET
#> 111  41.6    0.96  HDPE
#> 191  56.9    0.96    PP
```

`PP` makes up only 20 of 200 items (10%). Row `58` (`PET`, high gloss `73.4` and dense `1.36 g/cm3`) sits apart, while rows `111` (`HDPE`) and `191` (`PP`) both landed at `0.96 g/cm3`, reflecting how closely `PP`'s density mean (`0.92`) overlaps `HDPE`'s (`0.97`).

Keep that overlap in mind as we build the classifier.

=== step === concept
## One-vs-Rest: Three Binary Questions

You already know how to fit a binary classifier with `glm(..., family = binomial)`. To handle `K = 3` classes, split the problem into three yes/no columns, one per resin:

| Item row | True resin | `is_PET` | `is_HDPE` | `is_PP` |
| --- | --- | --- | --- | --- |
| 58 | PET | 1 | 0 | 0 |
| 111 | HDPE | 0 | 1 | 0 |
| 191 | PP | 0 | 0 | 1 |

This strategy is called **One-vs-Rest (OvR)** (sometimes called One-vs-All). For `K` classes, you train `K` binary classifiers: each model treats one class as `1` and lumps every other class together as `0` ("the rest").

Run just the first binary model (`PET` vs. not `PET`) and look at the predicted probability for our three typical items. Notice that `df$resin == "PET"` produces `TRUE` or `FALSE`, and `as.integer()` turns those logical values into `1` and `0` for `glm()`.

```r
# Fit the first One-vs-Rest binary model: PET (1) vs not PET (0)
set.seed(42)
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
is_pet <- as.integer(df$resin == "PET")
m_pet <- glm(is_pet ~ gloss + density, data = df, family = binomial)
p_pet <- predict(m_pet, type = "response")
round(p_pet[c(58, 111, 191)], 3)
#>    58   111   191 
#> 0.998 0.005 0.042
```

Item 58 (a clear `PET` bottle) scores `0.998`. Items 111 (`HDPE`) and 191 (`PP`) both sit firmly in the "not PET" group at `0.005` and `0.042`.

=== step === quiz
## Quick Check: Coding Binary Targets

Check how One-vs-Rest recodes a three-class label into a binary target for one model.

::fill-blank {"gate":true, "prompt":"In One-vs-Rest with K = 3 classes, you train ___ binary classifiers. For the PP model, every PET and HDPE item is coded as ___ and every PP item is coded as ___.", "blanks":["3","0","1"], "bank":["3","6","0","1","2"], "ok":"Right. OvR trains K = 3 binary models, and the PP model codes PP as 1 against all other resins coded as 0.", "no":"Count one model per class (K), then remember the target class is coded 1 and the remaining classes are coded 0."}
::hint You need one yes/no question for each of the three resins: PET, HDPE, and PP.
::hint In the PP model, "yes, this item is PP" maps to 1 and "not PP" maps to 0.

=== step === concept
## Fit All Three OvR Models

Now loop over `classes <- levels(df$resin)` to train all three binary `glm()` models and store their predicted probabilities in a 200-by-3 matrix called `probs` (each interactive block rebuilds `df` at the top so it runs standalone).

Look closely at two rows from that matrix (`item_148`, an `HDPE` jug, and `item_188`, a `PP` tray) and check their row sums.

In the code below, `dimnames` labels the rows `item_1` through `item_200` (using `paste0()` and `seq_len(nrow(df))`) and labels the columns with `classes`.

```r
# Fit all three One-vs-Rest models and inspect two rows and their sums
set.seed(42) # same 200-item audit from Slide 3
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)

# --- New step: fit all 3 OvR models and inspect 2 items ---
classes <- levels(df$resin)
probs <- matrix(0, nrow(df), 3, dimnames = list(paste0("item_", seq_len(nrow(df))), classes))
for (k in classes) {
  y_bin <- as.integer(df$resin == k)
  fit <- glm(y_bin ~ gloss + density, data = df, family = binomial)
  probs[, k] <- predict(fit, type = "response")
}
round(probs[c(148, 188), ], 3)
#>            PET  HDPE    PP
#> item_148 0.000 0.979 0.321
#> item_188 0.132 0.397 0.141
round(rowSums(probs[c(148, 188), ]), 3)
#> item_148 item_188 
#>    1.300    0.671
```

**The rows do not sum to 1.** Item 148 sums to `1.300` and item 188 sums to `0.671` (the rounded row values `0.132 + 0.397 + 0.141 = 0.670` differ from `0.671` only by rounding), because three independent binary models never coordinate with one another.

=== step === concept
## Pick the Winning Class from OvR Scores

Because raw OvR scores can stay below `0.50`, applying a fixed `0.50` cutoff fails on `item_188`: its highest score is only `0.397` (`HDPE`), so none of the three models would claim it.

Instead, pick the highest-scoring column in every row with `max.col()` and wrap it in `factor(..., levels = classes)` so `table()` keeps `PET, HDPE, PP` order instead of alphabetical order.

```r
# Refit OvR scores and assign each row to its highest-scoring class
set.seed(42) # same 200-item audit from Slide 3
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
classes <- levels(df$resin)
probs <- matrix(0, nrow(df), 3, dimnames = list(paste0("item_", seq_len(nrow(df))), classes))
for (k in classes) {
  y_bin <- as.integer(df$resin == k)
  fit <- glm(y_bin ~ gloss + density, data = df, family = binomial)
  probs[, k] <- predict(fit, type = "response")
}

# --- New step: pick each row's top class with max.col() ---
pred <- factor(classes[max.col(probs, ties.method = "first")], levels = classes)
table(pred)
#> pred
#>  PET HDPE   PP 
#>  104   94    2
```

- `max.col(probs, ties.method = "first")` returns the column index (`1`, `2`, or `3`) with the largest score in each row.
- `ties.method = "first"` keeps tie-breaking deterministic instead of random.
- For a single row vector, `which.max()` does the same job.

Notice the red flag in `table(pred)`: out of 200 items, only **2** are predicted as `PP` (out of 20 actual `PP` trays)!

=== step === tryit
## Try It: Complete the OvR Loop and Predict Classes

Fill in the two `____` blanks to build a `0`/`1` target for class `k` and predict each row's top resin. Compare `df$resin` to `k` inside `as.integer(...)`, and pass `probs` to `max.col()` inside `classes[...]`.

```r
# Complete the One-vs-Rest loop and pick each row's winning class
set.seed(42)
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
classes <- levels(df$resin)
probs <- matrix(0, nrow = nrow(df), ncol = 3, dimnames = list(NULL, classes))
for (k in classes) {
  y_bin <- as.integer(____)
  fit <- glm(y_bin ~ gloss + density, data = df, family = binomial)
  probs[, k] <- predict(fit, type = "response")
}
pred <- classes[____]
table(pred)
```

::check {"regex":"^(?=[\\s\\S]*y_bin)(?=[\\s\\S]*pred)(?=[\\s\\S]*probs)(?=[\\s\\S]*classes)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_bin[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_bin[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pred[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_bin[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:as\\.integer|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:df\\$resin|df[ \\t]*\\x5B\\x5B[ \\t]*[\"']resin[\"'][ \\t]*\\x5D\\x5D|df[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']resin[\"'][ \\t]*\\x5D|resin)[ \\t]*==[ \\t]*k|k[ \\t]*==[ \\t]*(?:df\\$resin|df[ \\t]*\\x5B\\x5B[ \\t]*[\"']resin[\"'][ \\t]*\\x5D\\x5D|df[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']resin[\"'][ \\t]*\\x5D|resin))[ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:df\\$resin|df[ \\t]*\\x5B\\x5B[ \\t]*[\"']resin[\"'][ \\t]*\\x5D\\x5D|df[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']resin[\"'][ \\t]*\\x5D|resin)[ \\t]*==[ \\t]*k|k[ \\t]*==[ \\t]*(?:df\\$resin|df[ \\t]*\\x5B\\x5B[ \\t]*[\"']resin[\"'][ \\t]*\\x5D\\x5D|df[ \\t]*\\x5B[ \\t]*,[ \\t]*[\"']resin[\"'][ \\t]*\\x5D|resin))[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*0L?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred[ \\t]*(?:<-|=)[ \\t]*(?:(?:classes[ \\t]*\\x5B[ \\t]*(?:(?:base::)?max\\.col[ \\t]*[(][ \\t]*probs(?:[ \\t]*,[ \\t]*(?:ties\\.method[ \\t]*=[ \\t]*)?[\"'](?:first|last|random)[\"'])?[ \\t]*[)]|(?:base::)?apply[ \\t]*[(][ \\t]*probs[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*(?:base::)?which\\.max[ \\t]*[)])[ \\t]*\\x5D|(?:base::)?factor[ \\t]*[(][ \\t]*classes[ \\t]*\\x5B[ \\t]*(?:(?:base::)?max\\.col[ \\t]*[(][ \\t]*probs(?:[ \\t]*,[ \\t]*(?:ties\\.method[ \\t]*=[ \\t]*)?[\"'](?:first|last|random)[\"'])?[ \\t]*[)]|(?:base::)?apply[ \\t]*[(][ \\t]*probs[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*(?:base::)?which\\.max[ \\t]*[)])[ \\t]*\\x5D[ \\t]*,[ \\t]*levels[ \\t]*=[ \\t]*classes[ \\t]*[)])|[(][ \\t]*classes[ \\t]*\\x5B[ \\t]*(?:(?:base::)?max\\.col[ \\t]*[(][ \\t]*probs(?:[ \\t]*,[ \\t]*(?:ties\\.method[ \\t]*=[ \\t]*)?[\"'](?:first|last|random)[\"'])?[ \\t]*[)]|(?:base::)?apply[ \\t]*[(][ \\t]*probs[ \\t]*,[ \\t]*1L?[ \\t]*,[ \\t]*(?:base::)?which\\.max[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You trained all three One-vs-Rest logistic models and picked the top-scoring resin per row.", "no":"Check both blanks: compare df$resin to k inside as.integer(), and pass probs to max.col() inside classes[...]."}
::hint Inside `as.integer(...)`, test whether `df$resin` equals the current loop class `k` using `==`.
::hint Inside `classes[...]`, pass the probability matrix `probs` to `max.col()` so each row gets its winning column index.
::solution
```r
# Complete the One-vs-Rest loop and pick each row's winning class
set.seed(42)
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
classes <- levels(df$resin)
probs <- matrix(0, nrow = nrow(df), ncol = 3, dimnames = list(NULL, classes))
for (k in classes) {
  y_bin <- as.integer(df$resin == k)
  fit <- glm(y_bin ~ gloss + density, data = df, family = binomial)
  probs[, k] <- predict(fit, type = "response")
}
pred <- classes[max.col(probs)]
table(pred)
```

=== step === concept
## Normalizing Raw OvR Scores to Sum to 1

Before exploring a second multiclass strategy, fix one loose end in the OvR matrix: raw rows did not sum to 1, so rescaling them makes them readable as probability shares (though it will not change which class wins).

Compare `item_148` and `item_188` before and after dividing each row by its raw total:

| Item | Raw (PET, HDPE, PP) | Row total | Normalized (PET, HDPE, PP) |
| --- | --- | --- | --- |
| `item_148` | 0.000, 0.979, 0.321 | 1.300 | 0.000, 0.753, 0.247 |
| `item_188` | 0.132, 0.397, 0.141 | 0.671 | 0.197, 0.592, 0.211 |

This step is called **row normalization** (`probs / rowSums(probs)`). Because every score in a row is positive (strictly above 0 before rounding) and gets divided by the same positive total, the order never changes and the winning class stays identical.

=== step === concept
## Run Row Normalization in Base R

Take Slide 6's raw OvR scores for `item_148` and `item_188`, run row normalization in base R, and confirm both totals reach 1 while the winning class stays identical.

```r
# Normalize Slide 6's raw OvR scores for items 148 and 188 (6-decimal precision)
classes <- c("PET", "HDPE", "PP")
raw_two <- matrix(
  c(0.000032, 0.979395, 0.320884,
    0.131868, 0.397407, 0.141478),
  nrow = 2, byrow = TRUE,
  dimnames = list(c("item_148", "item_188"), classes)
)
round(rowSums(raw_two), 3)
#> item_148 item_188 
#>    1.300    0.671
norm_two <- raw_two / rowSums(raw_two)
round(norm_two, 3)
#>            PET  HDPE    PP
#> item_148 0.000 0.753 0.247
#> item_188 0.197 0.592 0.211
rowSums(norm_two)
#> item_148 item_188 
#>        1        1
identical(classes[max.col(raw_two)], classes[max.col(norm_two)])
#> [1] TRUE
```

R stores matrices column by column, so dividing by a 2-value vector repeats it across every column: row 1 divides by 1.300 and row 2 by 0.671. Now `item_148`'s total shrinks to `1`, `item_188`'s stretches to `1`, and both still pick `HDPE`.

Note that dividing by `rowSums()` is a simple rescaling for display, not a guarantee of perfectly calibrated probabilities (probabilities whose values match true observed rates, such as 70% meaning the item truly belongs to that class 7 out of 10 times).

=== step === quiz
## Predict the Normalized Output

Look at this single item's raw One-vs-Rest scores (which sum to `0.67`), then predict what `round(p / sum(p), 2)` returns.

::predict {"correct":2, "gate":true, "code":"p <- c(PET = 0.13, HDPE = 0.40, PP = 0.14)\nround(p / sum(p), 2)", "ok":"Correct. Dividing by 0.67 scales every score up proportionally so they sum to 1.00, while HDPE stays the clear winner.", "no":"Divide each entry by sum(p) = 0.67: all three numbers grow by the same factor, so they sum to 1.00 and keep the same ranking."}
- PET = 0.13, HDPE = 0.40, PP = 0.14 (unchanged)
- PET = 0.19, HDPE = 0.60, PP = 0.21 (sum = 1.00, winner still HDPE)
- PET = 0.24, HDPE = 0.25, PP = 0.51 (winner flips to PP)
- PET = 0.00, HDPE = 1.00, PP = 0.00 (winner takes all)
::hint First add the three raw scores: 0.13 + 0.40 + 0.14 = 0.67.
::hint Dividing every positive number by the same positive total (0.67) cannot reverse which class is largest.

=== step === concept
## One-vs-One: Head-to-Head Pairs

Instead of pitting one class against all others lumped together, **One-vs-One (OvO)** trains one binary classifier for every unique **pair** of classes. With 100 `PET`, 80 `HDPE`, and 20 `PP` items, that means three head-to-head models: `PET` vs. `HDPE` (180 rows), `PET` vs. `PP` (120 rows), and `HDPE` vs. `PP` (100 rows).

Each model only sees rows from its two classes. On a new item, every pair casts one vote for its winner, and the class with the most votes wins.

In the diagram below, compare the bottom bars to see how OvO's model count explodes past OvR once `K` reaches 5 and 10.

<img src="www/lesson-diagrams/Beyond-Binary-Multiclass-Classification/ovr-vs-ovo.svg" alt="Side-by-side diagram comparing One-vs-Rest with K binary models on all 200 rows against One-vs-One with K times K minus 1 divided by 2 pairwise models on class pairs, plus model count bars for K equals 3, 5, and 10" class="lesson-diagram">

=== step === concept
## Counting Pairwise Models as K Grows

In general, `K` classes need **K(K - 1) / 2** pairwise models: each of the `K` classes pairs with the `K - 1` others, and dividing by 2 avoids double-counting each pair (so `PET` vs. `HDPE` is not counted again as `HDPE` vs. `PET`).

Use `combn()` in base R to list the pairs and check how fast the model count grows. The second argument `2` in `combn(classes, 2)` picks 2 classes per pair.

```r
# List all One-vs-One class pairs and compare model counts as K grows
classes <- c("PET", "HDPE", "PP")
combn(classes, 2)
#>      [,1]   [,2]  [,3]  
#> [1,] "PET"  "PET" "HDPE"
#> [2,] "HDPE" "PP"  "PP"
k_vals <- c(3, 5, 10)
data.frame(K = k_vals, OvR_models = k_vals, OvO_models = k_vals * (k_vals - 1) / 2)
#>    K OvR_models OvO_models
#> 1  3          3          3
#> 2  5          5         10
#> 3 10         10         45
```

Each column of `combn(classes, 2)` is one head-to-head binary model: `PET` vs. `HDPE` (180 rows), `PET` vs. `PP` (120 rows), and `HDPE` vs. `PP` (100 rows).

In the count table, `K = 3` ties at 3 models each, `K = 5` doubles the workload from 5 OvR models to 10 OvO models, and `K = 10` jumps from 10 to 45.

=== step === quiz
## Check the Pairwise Count

Imagine the recycling plant expands from 3 resin streams to `K = 6` plastic grades.

::slider-guess {"gate":true, "min":3, "max":30, "step":1, "start":6, "answer":15, "tol":0, "label":"One-vs-One binary models needed when K = 6", "unit":"", "ok":"Spot on. 6 x (6 - 1) / 2 = 30 / 2 = 15 pairwise models, compared with just 6 models for One-vs-Rest.", "no":"Plug K = 6 into the pair formula: K(K - 1) / 2 = 6 x 5 / 2."}
::hint Use the formula `K * (K - 1) / 2`, where each of the 6 grades pairs with the 5 other grades and division by 2 avoids double-counting.
::hint Multiply 6 by 5, then divide by 2.

=== step === concept
## OvR vs. OvO Side by Side

Now that you have seen both strategies, compare their trade-offs directly:

| Property | One-vs-Rest (OvR) | One-vs-One (OvO) |
| --- | --- | --- |
| Binary models trained | `K` | `K * (K - 1) / 2` |
| Models when `K = 10` | `10` | `45` |
| Rows per model | All rows (every class) | Only the 2 classes in the pair |
| How a winner is picked | Highest score (`max.col()`) | Most pair votes |
| Subtle catch | Raw rows need not sum to 1 | Votes can tie (e.g., 1-1-1 cycle: PET beats HDPE, HDPE beats PP, PP beats PET) |

Neither strategy automatically rescues a rare class on its own. After one quick OvR/OvO recap, we will open OvR's 3 x 3 confusion matrix to check its accuracy and see which items landed in each bin.

=== step === quiz
## Match Each Concept to Its Role

Connect each multiclass building block to what it does.

::match {"gate":true, "prompt":"Match each term or helper on the left with its exact description on the right.", "pairs":[["One-vs-Rest (OvR)","Trains K binary models on all rows"],["One-vs-One (OvO)","Trains K(K-1)/2 models on class pairs"],["Row-normalizing OvR scores","Divides each row by its sum so scores total 1"],["max.col(probs)","Returns the column index of each row's largest score"]], "ok":"Every piece matches cleanly. You are ready to diagnose the 3 x 3 confusion matrix.", "no":"Look closely at how many models each strategy builds (K vs K(K-1)/2) and what each helper operates on (rows vs sums)."}
::hint OvR always builds one model per class, while OvO builds one model per unordered pair.
::hint Row normalization fixes row totals to 1; `max.col()` finds the winning column index.

=== step === concept
## Open the 3 x 3 Confusion Matrix

Now let's open the OvR model's 3 x 3 confusion matrix to see why 86% accuracy missed the failing `PP` stream.

In a `K x K` confusion matrix, put the **actual** labels on the **rows** and the **predicted** labels on the **columns** (passing `factor(..., levels = classes)` guarantees every resin appears in the same order on both axes, even if a class were never predicted):

```r
# Build the 3 x 3 confusion matrix and overall accuracy for the OvR model
set.seed(42) # same 200-item audit from Slide 3
resin <- c(rep("PET", 100), rep("HDPE", 80), rep("PP", 20))
gloss <- c(rnorm(100, 72, 16), rnorm(80, 42, 15), rnorm(20, 54, 14))
density <- c(rnorm(100, 1.35, 0.22), rnorm(80, 0.97, 0.14), rnorm(20, 0.92, 0.12))
df <- data.frame(
  gloss = round(pmax(5, pmin(99, gloss)), 1),
  density = round(pmax(0.70, density), 2),
  resin = factor(resin, levels = c("PET", "HDPE", "PP"))
)
classes <- levels(df$resin)
probs <- matrix(0, nrow(df), 3, dimnames = list(NULL, classes))
for (k in classes) {
  y_bin <- as.integer(df$resin == k)
  fit <- glm(y_bin ~ gloss + density, data = df, family = binomial)
  probs[, k] <- predict(fit, type = "response")
}
pred <- factor(classes[max.col(probs, ties.method = "first")], levels = classes)

# --- New step: build the 3 x 3 confusion matrix ---
cm <- table(Actual = df$resin, Predicted = pred)
cm
#>       Predicted
#> Actual PET HDPE PP
#>   PET   96    3  1
#>   HDPE   5   75  0
#>   PP     3   16  1
round(sum(diag(cm)) / sum(cm), 3)
#> [1] 0.86
round(max(probs[, "PP"]), 3)
#> [1] 0.412
```

Overall accuracy is **86.0%** (`172/200`), yet the bottom `PP` row sends `3` trays to `PET`, `16` to `HDPE`, and catches only `1` of `20`. Notice the final printed line: the highest raw `PP` probability across all 200 items is just `0.412`. Let's see why `PP` loses 19 of 20 trays next.

=== step === concept
## Why Rare PP Loses Under max.col()

In the `PP` row (**3** predicted `PET`, **16** predicted `HDPE`, **1** predicted `PP`), raw `PP` probability peaks at just `0.412`.

`PP` makes up only 10% of the belt and overlaps `HDPE` on gloss and density. That keeps its fitted probabilities low, so `HDPE` or `PET` outscores `PP` in `max.col()` on 19 of the 20 real `PP` trays, sending 16 trays straight into `HDPE` bales.

| Strategy | Overall accuracy | Real PP trays caught | Ties |
| --- | --- | --- | --- |
| **OvR** | 86% (172/200) | 1 of 20 | 0 |
| **OvO** | 86% (172/200) | 1 of 20 | 0 |

Fitting OvO separately on the same 200-item audit hits the exact same headline as OvR: changing the splitting strategy alone does not rescue rare `PP`.

=== step === quiz
## Read the Confusion Matrix

Use the `3 x 3` confusion matrix from our audit (**Actual** on rows, **Predicted** on columns):

| Actual \ Predicted | PET | HDPE | PP |
| --- | --- | --- | --- |
| **PET** | 96 | 3 | 1 |
| **HDPE** | 5 | 75 | 0 |
| **PP** | 3 | 16 | 1 |

How many **false negatives (FN)** (actual PP predicted as any other class) does the `PP` class have?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. False negatives for PP are all actual PP trays routed to other bins: 3 sent to PET + 16 sent to HDPE = 19.", "no":"Look along the Actual = PP row and add every off-diagonal cell (items that were truly PP but predicted as something else)."}
- 1 (correct PP predictions)
- 2 (total items predicted as PP)
- 19 (actual PP trays misrouted into PET or HDPE)
- 20 (total actual PP trays on the belt)
::hint False negatives for a class sit in its **row**, excluding the diagonal cell.
::hint In the PP row, subtract the diagonal count (1) from the row total (20).

=== step === concept
## Per-Class Precision, Recall, and F1 in Base R

With `Actual` on rows and `Predicted` on columns, six short matrix lines give `TP`, `FP`, `FN`, and per-class scores for **any** `K x K` confusion matrix:

- **True positives** (`tp`): `diag(cm)` (items on the main diagonal).
- **False positives** (`fp`): `colSums(cm) - tp` (everything else predicted as class `k`).
- **False negatives** (`fn`): `rowSums(cm) - tp` (everything else that truly was class `k`).
- **Precision** divides `tp` by the predicted column total `colSums(cm)`; **recall** divides `tp` by the actual row total `rowSums(cm)`.

Notice the `ifelse(... == 0, 0, ...)` guard below: on another batch, a rare class might receive zero predictions (`colSums == 0`), and that guard returns `0` cleanly instead of `NaN`.

```r
# Compute per-class TP, FP, FN, Precision, Recall, and F1 from cm
cm <- matrix(
  c(96, 5, 3, 3, 75, 16, 1, 0, 1), # entered column by column
  nrow = 3,
  dimnames = list(Actual = c("PET", "HDPE", "PP"),
                  Predicted = c("PET", "HDPE", "PP"))
)
tp <- diag(cm)
fp <- colSums(cm) - tp
fn <- rowSums(cm) - tp
prec <- ifelse(colSums(cm) == 0, 0, tp / colSums(cm))
rec <- ifelse(rowSums(cm) == 0, 0, tp / rowSums(cm))
f1 <- ifelse(prec + rec == 0, 0, 2 * prec * rec / (prec + rec))
data.frame(TP = tp, FP = fp, FN = fn,
           Precision = round(prec, 3), Recall = round(rec, 3), F1 = round(f1, 3))
#>      TP FP FN Precision Recall    F1
#> PET  96  8  4     0.923  0.960 0.941
#> HDPE 75 19  5     0.798  0.938 0.862
#> PP    1  1 19     0.500  0.050 0.091
```

`PP` gets `0.500` precision (1 of the 2 items placed in the `PP` bin really was `PP`), yet its recall collapses to **0.050** (only 1 of 20 real trays caught), pulling its F1 down to **0.091**.

=== step === tryit
## Try It: Compute Per-Class Recall and Macro F1

To turn those three per-class F1 scores into one headline number before we compare averaging methods next, compute per-class **recall** from `tp` and `cm` using `rowSums()`, and unweighted **macro F1** (the plain average of the three class F1 scores) using `mean()`. Fill in the two `____` blanks below.

```r
# Compute per-class recall and unweighted macro F1
cm <- matrix(
  c(96, 5, 3, 3, 75, 16, 1, 0, 1),
  nrow = 3,
  dimnames = list(Actual = c("PET", "HDPE", "PP"),
                  Predicted = c("PET", "HDPE", "PP"))
)
tp <- diag(cm)
prec <- tp / colSums(cm)
rec <- ____
f1 <- 2 * prec * rec / (prec + rec)
macro_f1 <- ____
round(c(rec, macro_f1 = macro_f1), 3)
```

::check {"regex":"^(?=[\\s\\S]*rec)(?=[\\s\\S]*macro_f1)(?=[\\s\\S]*rowSums)(?=[\\s\\S]*f1)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rec[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rec[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*macro_f1[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*macro_f1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*macro_f1[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bf1\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*f1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rec[ \\t]*(?:<-|=)[ \\t]*(?:(?:tp|(?:base::)?diag[ \\t]*[(][ \\t]*cm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)]|[(][ \\t]*(?:tp|(?:base::)?diag[ \\t]*[(][ \\t]*cm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)][ \\t]*[)]|(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)][ \\t]*==[ \\t]*0L?[ \\t]*,[ \\t]*0L?[ \\t]*,[ \\t]*(?:tp|(?:base::)?diag[ \\t]*[(][ \\t]*cm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)]|(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)][ \\t]*!=[ \\t]*0L?[ \\t]*,[ \\t]*(?:tp|(?:base::)?diag[ \\t]*[(][ \\t]*cm[ \\t]*[)])[ \\t]*/[ \\t]*(?:base::)?rowSums[ \\t]*[(][ \\t]*cm[ \\t]*[)][ \\t]*,[ \\t]*0L?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*macro_f1[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*f1(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*f1(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:(?:base::)?length[ \\t]*[(][ \\t]*f1[ \\t]*[)]|(?:base::)?nrow[ \\t]*[(][ \\t]*cm[ \\t]*[)]|3L?)|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*f1(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*f1(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:(?:base::)?length[ \\t]*[(][ \\t]*f1[ \\t]*[)]|(?:base::)?nrow[ \\t]*[(][ \\t]*cm[ \\t]*[)]|3L?))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match. PP recall is 0.050 and macro F1 drops to 0.631, immediately exposing the broken rare class.", "no":"Remember: recall divides tp by actual row totals (rowSums(cm)), and macro F1 takes the equal-weight mean() of f1."}
::hint Recall asks "of all actual items in a row, how many did we catch?" Divide `tp` by `rowSums(cm)`.
::hint Macro F1 gives every class an equal 1/3 weight using `mean(f1)`.
::solution
```r
# Compute per-class recall and unweighted macro F1
cm <- matrix(
  c(96, 5, 3, 3, 75, 16, 1, 0, 1),
  nrow = 3,
  dimnames = list(Actual = c("PET", "HDPE", "PP"),
                  Predicted = c("PET", "HDPE", "PP"))
)
tp <- diag(cm)
prec <- tp / colSums(cm)
rec <- tp / rowSums(cm)
f1 <- 2 * prec * rec / (prec + rec)
macro_f1 <- mean(f1)
round(c(rec, macro_f1 = macro_f1), 3)
```

=== step === concept
## Macro vs. Weighted F1

You just saw unweighted **macro F1** drop to `0.631`. Now compare it against **weighted F1**, a second way to average `PET = 0.941`, `HDPE = 0.862`, and `PP = 0.091`:

- **Macro F1** gives every class an **equal vote**: `(0.941 + 0.862 + 0.091) / 3 = 0.631`. A broken rare class pulls the headline down sharply.
- **Weighted F1** weights each class F1 by its share of the data. Each class's **support** is its raw actual count (`100` PET, `80` HDPE, `20` PP), giving class weights of `100/200 = 0.50`, `80/200 = 0.40`, and `20/200 = 0.10`.
- Multiplying and summing gives `0.50 * 0.941 + 0.40 * 0.862 + 0.10 * 0.091 = 0.824` (0.825 using unrounded F1 values): large classes mute the PP collapse.

```r
# Compute macro and weighted F1 from per-class F1 scores and support
labs <- c("PET", "HDPE", "PP")
cm <- matrix(c(96, 5, 3, 3, 75, 16, 1, 0, 1), nrow = 3,
             dimnames = list(Actual = labs, Predicted = labs))
tp <- diag(cm)
prec <- tp / colSums(cm)
rec <- tp / rowSums(cm)
f1 <- 2 * prec * rec / (prec + rec)
support <- rowSums(cm)
macro_f1 <- mean(f1)
weighted_f1 <- sum(f1 * (support / sum(cm)))
round(c(macro = macro_f1, weighted = weighted_f1), 3)
#>    macro weighted 
#>    0.631    0.825
```

Weighted F1 (`0.825`) stays reassuring because `PET` and `HDPE` make up 90% of the belt. Macro F1 (`0.631`) drops sharply because `PP` gets a full one-third vote.

=== step === concept
## Micro F1 and Why It Equals Accuracy

A third summary, **Micro F1**, pools all `TP`, `FP`, and `FN` across classes before computing precision and recall.

In single-label multiclass, every row has exactly one true label and one prediction. Each error adds one `FP` to the wrong class and one `FN` to the true class: sending one real `PP` tray into the `HDPE` bin adds +1 to `HDPE`'s `FP` and +1 to `PP`'s `FN`. That means `sum(fp)` always equals `sum(fn)`.

```r
# Print pooled TP, FP, FN sums and compare all four summary scores
labs <- c("PET", "HDPE", "PP")
cm <- matrix(c(96, 5, 3, 3, 75, 16, 1, 0, 1), nrow = 3,
             dimnames = list(Actual = labs, Predicted = labs))
tp <- diag(cm)
fp <- colSums(cm) - tp
fn <- rowSums(cm) - tp
c(sum_tp = sum(tp), sum_fp = sum(fp), sum_fn = sum(fn))
#> sum_tp sum_fp sum_fn 
#>    172     28     28
micro_p <- sum(tp) / sum(tp + fp)
micro_r <- sum(tp) / sum(tp + fn)
micro_f1 <- 2 * micro_p * micro_r / (micro_p + micro_r)
# macro_f1 (0.631) and weighted_f1 (0.825) from the previous slide
round(c(macro = 0.631, weighted = 0.825,
        micro = micro_f1, accuracy = sum(tp) / sum(cm)), 3)
#>    macro weighted    micro accuracy 
#>    0.631    0.825    0.860    0.860
```

With `sum(tp) = 172` and `sum(fp) = sum(fn) = 28`, both micro precision and micro recall equal `172 / (172 + 28) = 172 / 200 = 0.860`, so **micro precision = micro recall = micro F1 = overall accuracy** (`0.860`).

That solves the plant's mystery: **micro F1** (`0.860`) and **weighted F1** (`0.825`) both looked reassuring because 90% of the belt is `PET` and `HDPE`. **Macro F1** (`0.631`) dropped nearly 23 percentage points below accuracy and flagged the failing `PP` stream immediately.

=== step === widget
## Compare Every Score Side by Side

Switch between **bar** and **point** views to compare each resin's F1 score against the three summary metrics, then click **Run** to rebuild the same plot in R with `ggplot2`.

::widget chart-plotter {"data":[{"x":"PET","y":0.941},{"x":"HDPE","y":0.862},{"x":"PP","y":0.091},{"x":"Macro","y":0.631},{"x":"Weighted","y":0.825},{"x":"Micro","y":0.86}],"geoms":["bar","point"],"x":"metric","y":"score","code":{"bar":"ggplot(scores, aes(x = metric, y = score)) +\n  geom_col(fill = \"#1f7a55\") +\n  scale_x_discrete(limits = c(\"PET\", \"HDPE\", \"PP\", \"Macro\", \"Weighted\", \"Micro\")) +\n  scale_y_continuous(limits = c(0, 1)) +\n  labs(x = \"Metric\", y = \"Score (0 to 1)\")","point":"ggplot(scores, aes(x = metric, y = score)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  scale_x_discrete(limits = c(\"PET\", \"HDPE\", \"PP\", \"Macro\", \"Weighted\", \"Micro\")) +\n  scale_y_continuous(limits = c(0, 1)) +\n  labs(x = \"Metric\", y = \"Score (0 to 1)\")"}}

Notice how far **Macro** (`0.631`) sinks relative to **Weighted** (`0.825`) and **Micro** (`0.860`), even though only one resin failed.

=== step === quiz
## Diagnose the Rejected Bales

Select **every true statement** about our 200-item audit (`PET = 100`, `HDPE = 80`, `PP = 20`; accuracy = `0.860`, macro F1 = `0.631`, weighted F1 = `0.825`, `PP` F1 = `0.091`).

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. Macro F1 catches the rare-class collapse because each class gets a 1/3 share, while micro F1 always equals accuracy in single-label multiclass.", "no":"Re-check both rules: macro averages classes equally (1/3 each), weighted weights by class share (10% for PP), and micro equals overall accuracy."}
- Macro F1 (0.631) sits far below accuracy because PP gets one-third of the average despite being 10% of items.
- In single-label multiclass classification, micro F1 always equals overall accuracy.
- Weighted F1 (0.825) gives PP the same influence as PET.
- An 86% micro F1 proves all three plastic bins are performing well.
::hint Check whether "weighted" means equal weight or weight proportional to each class's row total.
::hint Remember that micro F1 pools every item into one total, just like overall accuracy.

=== step === quiz
## Put the Multiclass Workflow in Order

Arrange the four steps for building and auditing a One-vs-Rest classifier from top (first) to bottom (last).

::reorder {"gate":true, "prompt":"Drag each step into the order you run it.", "ok":"Right. Fit K binary models, pick each row's top score, tabulate the K x K matrix, then read macro F1 alongside accuracy.", "no":"Start by fitting the binary models, then convert probabilities into predicted labels before building and scoring the confusion matrix."}
- Fit one binary glm(..., family = binomial) model for each class against all other classes.
- Collect predicted probabilities into a matrix and pick each row's winning class with max.col().
- Tabulate Actual rows against Predicted columns to build the K x K confusion matrix.
- Compute per-class precision, recall, and F1, then compare macro F1 against accuracy.
::hint You cannot build a confusion matrix until you have turned predicted probabilities into class labels.
::hint Per-class F1 and macro F1 are calculated from the counts inside the confusion matrix.

=== step === concept
## References

::prose-only the sources are text, not a visual

- James, G., Witten, D., Hastie, T., and Tibshirani, R. (2021). [An Introduction to Statistical Learning: with Applications in R, 2nd ed.](https://www.statlearning.com/) Springer.
- Sokolova, M., and Lapalme, G. (2009). [A systematic analysis of performance measures for classification tasks.](https://doi.org/10.1016/j.ipm.2009.03.002) *Information Processing & Management*.
- R Core Team. [max.col: Find Maximum Position in Matrix (base package).](https://stat.ethz.ch/R-manual/R-devel/library/base/html/maxCol.html)
- scikit-learn developers. [Multiclass and multioutput algorithms (One-vs-Rest and One-vs-One).](https://scikit-learn.org/stable/modules/multiclass.html)

=== step === complete
## You Can Now Extend Binary Models and Spot Hidden Class Failures

You built a three-class One-vs-Rest classifier from scratch with binary `glm()` models, compared OvR (`K` models) against One-vs-One (`K(K-1)/2` models), and saw why raw OvR rows do not sum to 1 until normalized.

You also turned a `3 x 3` confusion matrix into per-class precision, recall, and F1, plus macro (`0.631`), weighted (`0.825`), and micro (`0.860`) F1, proving why macro F1 catches the failing rare `PP` tray stream that overall accuracy hides.

Next in this course (**Class Imbalance and Resampling**), you will learn how to rescue a rare class instead of only catching it.
