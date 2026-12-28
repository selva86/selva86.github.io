---
title: "Model Evaluation Lesson 1: Cross-Validation Strategies"
description: "Stop betting model decisions on one lucky train/test split. Implement k-fold, repeated k-fold, and leave-one-out cross-validation in base R and pick the right k."
catalog_blurb: "Measure model error reliably with k-fold, repeated, and leave-one-out validation."
post_type: "LESSON"
curriculum_id: "6.70.1"
course_id: "ds-evaluation-tuning"
course_title: "Model Evaluation and Tuning in R"
course_lesson: "1"
course_total: "7"
course_landing: "R-Model-Evaluation-Course.html"
course_prev: ""
course_next: "Grouped-Blocked-and-Time-Aware-CV.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "16"
---

=== step === cover
## Cross-Validation Strategies

<img src="www/lesson-scenes/Cross-Validation-Strategies.webp" alt="A pitched house roof fitted with emerald solar panels sliced down the middle by a dashed split line, with a bright amber sun over the left half and a leafy tree canopy shading the right half" class="lesson-scene-img">

A community solar installer wants to predict daily rooftop electricity output, in kilowatt-hours (`kwh`), from panel area and roof tilt. They audit 36 homes and fit one linear model to quote savings for new customers.

To test the model honestly, they hold out a random 25% test split of 9 homes. One random draw reports an RMSE of 0.75 kWh; a second random draw on the exact same model reports 2.67 kWh.

Four unusual roofs (heavy tree shade or a steep, unshaded ridge) swing whichever slice catches them. How do you measure a model's error reliably without betting your answer on one lucky draw?

=== step === concept
## Meet the 36 Audited Homes

Each row of the `solar` data frame represents one audited rooftop. Panel `area` is in square meters, `tilt` is in degrees, and `kwh` is daily output (1 kWh runs a modern fridge for about half a day).

Run the block below to inspect the first four homes. `nrow(solar)` counts the rows, and `head(solar, 4)` prints the top four entries.

```r
# Build the 36-home solar dataset and preview the first four rows
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
nrow(solar)
head(solar, 4)
#> [1] 36
#>   area tilt  kwh
#> 1   18   20  9.1
#> 2   22   25 11.8
#> 3   25   30 13.6
#> 4   28   15 13.2
```

All 36 rows are independent homes. Most follow a steady upward trend where larger, better-tilted arrays produce more kilowatt-hours (row 4 has 28 square meters of panels but dips slightly to 13.2 kWh because its roof tilt is only 15 degrees).

Four roofs sit far from that trend: homes 28, 30, and 32 lose output to oak, pine, and chimney shade (home 28 carries 30 square meters of panels yet produces only 10.1 kWh), while home 36 sits on a steep, unshaded ridge with high-efficiency panels.

=== step === concept
## Same Model, Two Very Different Scores

Watch what happens when you run one random 25% test split (9 held-out homes, 27 training homes) with two consecutive seeds.

In `solar[-test_idx, ]`, the minus sign selects every row *except* those 9 indices for training. `round(..., 2)` trims each RMSE to two decimals.

```r
# Compare two random 25% holdout splits on the same linear model
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
for (s in c(10, 11)) {
  set.seed(s)
  test_idx <- sample(1:nrow(solar), 9)
  fit <- lm(kwh ~ area + tilt, data = solar[-test_idx, ])
  preds <- predict(fit, solar[test_idx, ])
  rmse <- sqrt(mean((solar$kwh[test_idx] - preds)^2))
  print(c(seed = s, rmse = round(rmse, 2)))
}
#>  seed  rmse 
#> 10.00  0.75 
#>  seed  rmse 
#> 11.00  2.67
```

Seed 10 prints `0.75` kWh because zero of the four unusual roofs landed in its test slice. Seed 11 prints `2.67` kWh because homes 30 and 32 (both heavily shaded) landed in its test slice.

Nothing changed except the random draw. A single split produces a **luck-of-the-draw error estimate**: great news if you dodge hard homes, alarming news if you hit two of them.

=== step === quiz
## Predict the Split Swing

Two random draws already jumped from 0.75 to 2.67 kWh. Before running 100 different random 25% splits on `solar`, predict how wide the gap between the lowest and highest RMSE will be.

::predict {"correct":3, "gate":true, "code":"range(split_rmse)  # returns min and max across 100 splits", "ok":"Right! Across 100 splits, the RMSE swings more than sixfold, from 0.51 kWh to 3.18 kWh.", "no":"Remember how just two consecutive seeds (10 and 11) already jumped from 0.75 to 2.67 kWh."}
- Tight cluster from about 1.60 to 1.85 kWh
- Moderate drift from about 1.20 to 2.20 kWh
- Wide swing from about 0.50 to 3.20 kWh
::hint Two random draws already spanned nearly 2.0 kWh (0.75 to 2.67).
::hint With 100 draws, one test slice can avoid all four quirk roofs while another catches three of them.

=== step === concept
## One Hundred Random Splits

Now run 100 random 25% splits to see the full spread. `numeric(100)` creates an empty vector of 100 zeros to store each split's RMSE.

```r
# Measure RMSE across 100 random 25% test splits
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
split_rmse <- numeric(100)
for (s in 1:100) {
  set.seed(s)
  test_idx <- sample(1:nrow(solar), 9)
  fit <- lm(kwh ~ area + tilt, data = solar[-test_idx, ])
  preds <- predict(fit, solar[test_idx, ])
  split_rmse[s] <- sqrt(mean((solar$kwh[test_idx] - preds)^2))
}
round(c(min = min(split_rmse), mean = mean(split_rmse),
        max = max(split_rmse), sd = sd(split_rmse)), 2)
#>  min mean  max   sd 
#> 0.51 1.67 3.18 0.63
```

The single-split RMSE bounces from `0.51` kWh to `3.18` kWh, with an average of `1.67` kWh across the 100 splits and a standard deviation of `0.63` kWh. An installer quoting savings off one split could look six times better or worse purely by chance.

A single split also wastes 9 homes during training: those 9 rows never teach the model anything.

=== step === concept
## Rotate Every Home Through Validation

Instead of carving off one lucky slice, shuffle all 36 homes into 5 groups of roughly equal size: Fold 1 gets 8 homes and Folds 2 through 5 get 7 each. Run five rounds where one slice serves as the held-out validation set while the other 4 train the model.

Each group is called a **fold**, and rotating every group through validation once (calling the held-out slice in each round fold `f`) is **k-fold cross-validation** (CV, here `k = 5`).

<img src="www/lesson-diagrams/Cross-Validation-Strategies/kfold-rotation.svg" alt="5-fold cross-validation rotating 36 audited solar homes across Fold 1 with 8 homes and Folds 2 through 5 with 7 homes each, showing which fold validates and which four folds train in each of the 5 rounds" class="lesson-diagram">

Across the five rounds, every single home validates exactly once and trains in four rounds, so no shaded roof can hide from the score.

=== step === quiz
## Put the k-Fold Steps in Order

Arrange the five steps of k-fold cross-validation in the order they run.

::reorder {"gate":true, "prompt":"Drag the steps into the order k-fold cross-validation executes.", "ok":"Exact order! Shuffling fold IDs comes first, then rotating each fold through validation, and combining the scores at the end.", "no":"Think about what must exist before the loop can hold out fold f, and when you combine the k scores."}
- Shuffle the rows and assign each row a fold ID from 1 to k
- Hold out fold f as the validation set
- Fit the model using every row whose fold ID is not f
- Predict on fold f and record its validation error
- Average the validation scores after all k rounds finish
::hint You cannot hold out fold f until every row has a fold ID.
::hint Recording happens inside the loop; combining all k scores happens once the loop ends.

=== step === concept
## Assign Shuffled Fold IDs

To build 5-fold CV from scratch in base R, start by giving every row a shuffled fold number from 1 to 5.

`rep(1:k, length.out = solar_n)` repeats `1, 2, 3, 4, 5` until the vector reaches length 36. Wrapping it in `sample()` shuffles the order, and `table(folds)` counts how many homes landed in each fold.

```r
# Assign 36 solar homes to 5 shuffled folds and count each fold
solar_n <- 36
k <- 5
set.seed(1)
folds <- sample(rep(1:k, length.out = solar_n))
table(folds)
#> folds
#> 1 2 3 4 5 
#> 8 7 7 7 7
```

Fold 1 has 8 homes and Folds 2 through 5 have 7 each. Every home gets exactly one fold label. To split the table in round `f`, `solar[folds != f, ]` selects all rows not in fold `f` for training, while `solar[folds == f, ]` selects only fold `f` for validation.

Shuffling with `sample()` matters because real audit tables are often sorted by neighborhood, install date, or roof size. Without shuffling, repeating `1:5` can line up with a repeating pattern every five rows. Taking consecutive chunks instead would pack all the oldest roofs into Fold 1 and all the newest into Fold 5, so shuffling protects against both.

=== step === quiz
## Complete the Fold Assignment

Fill in the three blanks so the sentence describes how base R builds and rotates folds cleanly.

::fill-blank {"gate":true, "prompt":"Use ___ to cycle fold labels 1 to k up to 36 rows, wrap it in ___ so row order cannot skew the folds, and select rows where folds ___ f to train each model.", "blanks":["rep","sample","!="], "bank":["rep","sample","!=","==","sort","mean"], "ok":"Spot on! rep creates balanced labels, sample shuffles them, and folds != f picks the k - 1 training folds.", "no":"Think about which function repeats 1:k, which function shuffles randomly, and which operator means not equal to."}
::hint One function repeats numbers up to length.out; another draws a random permutation.
::hint You train on every fold except f, and validate on folds == f.

=== step === concept
## Build the 5-Fold Loop in Base R

Now loop `f` from `1` to `5`. Inside each round, `folds != f` picks the training homes, `folds == f` picks the held-out homes, and `fold_rmse[f]` stores that round's score.

```r
# Run 5-fold cross-validation from scratch on the 36 solar homes
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
k <- 5
set.seed(1)
folds <- sample(rep(1:k, length.out = nrow(solar)))
fold_rmse <- numeric(k)
for (f in 1:k) {
  train_df <- solar[folds != f, ]
  val_df <- solar[folds == f, ]
  fit <- lm(kwh ~ area + tilt, data = train_df)
  preds <- predict(fit, val_df)
  fold_rmse[f] <- sqrt(mean((val_df$kwh - preds)^2))
}
round(fold_rmse, 2)
round(mean(fold_rmse), 2)
#> [1] 2.07 0.74 1.79 0.67 2.83
#> [1] 1.62
```

Individual folds still swing from `0.67` kWh (Fold 4, zero quirk roofs) to `2.83` kWh (Fold 5, two shaded roofs). Averaging all five fold RMSEs is the quick first version and produces `1.62` kWh; next you will build that loop yourself before comparing it to a cleaner way of combining the errors.

=== step === tryit
## Code Your Own 5-Fold CV Loop

Fill in the two `____` blanks below to train on every fold except `f` and average the five fold RMSEs.

```r
# Complete the 5-fold cross-validation loop on the 36 solar homes
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
k <- 5
set.seed(1)
folds <- sample(rep(1:k, length.out = nrow(solar)))
fold_rmse <- numeric(k)
for (f in 1:k) {
  train_df <- solar[____, ]
  val_df <- solar[folds == f, ]
  fit <- lm(kwh ~ area + tilt, data = train_df)
  preds <- predict(fit, val_df)
  fold_rmse[f] <- sqrt(mean((val_df$kwh - preds)^2))
}
avg_rmse <- ____
round(avg_rmse, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*(train_df|val_df|avg_rmse|folds)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[ \\t]*train_df[ \\t]*(?:<-|=)(?![=])[^\\n#]*\\bfolds\\b[\\s\\S]*?(?:^|\\n|;)[ \\t]*folds[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[ \\t]*avg_rmse[ \\t]*(?:<-|=)(?![=])[^\\n#]*\\bfold_rmse\\b[\\s\\S]*?(?:^|\\n|;)[ \\t]*fold_rmse[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)[ \\t]*train_df[ \\t]*(?:<-|=)[ \\t]*solar[ \\t]*\\x5B[ \\t]*(?:folds[ \\t]*!=[ \\t]*f|f[ \\t]*!=[ \\t]*folds|![ \\t]*[(][ \\t]*(?:folds[ \\t]*==[ \\t]*f|f[ \\t]*==[ \\t]*folds)[ \\t]*[)]|![ \\t]*(?:folds[ \\t]*==[ \\t]*f|f[ \\t]*==[ \\t]*folds)|-[ \\t]*which[ \\t]*[(][ \\t]*(?:folds[ \\t]*==[ \\t]*f|f[ \\t]*==[ \\t]*folds)[ \\t]*[)]|![ \\t]*folds[ \\t]*%in%[ \\t]*f|![ \\t]*[(][ \\t]*folds[ \\t]*%in%[ \\t]*f[ \\t]*[)]|which[ \\t]*[(][ \\t]*(?:folds[ \\t]*!=[ \\t]*f|f[ \\t]*!=[ \\t]*folds)[ \\t]*[)])[ \\t]*,[ \\t]*(?:,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D[ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)[ \\t]*val_df[ \\t]*(?:<-|=)[ \\t]*solar[ \\t]*\\x5B[ \\t]*(?:folds[ \\t]*==[ \\t]*f|f[ \\t]*==[ \\t]*folds|which[ \\t]*[(][ \\t]*(?:folds[ \\t]*==[ \\t]*f|f[ \\t]*==[ \\t]*folds)[ \\t]*[)])[ \\t]*,[ \\t]*(?:,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D[ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:area[ \\t]*\\+[ \\t]*tilt|tilt[ \\t]*\\+[ \\t]*area)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*train_df[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)[ \\t]*avg_rmse[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*fold_rmse(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*fold_rmse[ \\t]*[)][ \\t]*/[ \\t]*(?:k|5|length[ \\t]*[(][ \\t]*fold_rmse[ \\t]*[)]))|[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*fold_rmse(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*fold_rmse[ \\t]*[)][ \\t]*/[ \\t]*(?:k|5|length[ \\t]*[(][ \\t]*fold_rmse[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:$|\\n))[\\s\\S]*$", "gate":true, "ok":"Nice work! Training on folds != f keeps validation rows unseen, and mean(fold_rmse) gives 1.62 kWh.", "no":"Check both blanks: train_df must exclude fold f using !=, and avg_rmse should average the fold_rmse vector with mean()."}
::hint Compare the training row filter with the validation line right below it: one uses ==, the other excludes f.
::hint After the loop ends, pass the fold_rmse vector to mean().
::solution
```r
# Complete the 5-fold cross-validation loop on the 36 solar homes
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
k <- 5
set.seed(1)
folds <- sample(rep(1:k, length.out = nrow(solar)))
fold_rmse <- numeric(k)
for (f in 1:k) {
  train_df <- solar[folds != f, ]
  val_df <- solar[folds == f, ]
  fit <- lm(kwh ~ area + tilt, data = train_df)
  preds <- predict(fit, val_df)
  fold_rmse[f] <- sqrt(mean((val_df$kwh - preds)^2))
}
avg_rmse <- mean(fold_rmse)
round(avg_rmse, 2)
#> [1] 1.62
```

=== step === concept
## Why Averaging Fold RMSEs Differs From Pooling

Your 5-fold loop averaged fold RMSEs to get `1.62` kWh. Compare that against pooling with two tiny folds holding two homes each:

| Fold | Errors (kWh) | Squared errors | Fold RMSE |
|---|---|---|---|
| Fold 1 | `0`, `0` | `0`, `0` | `0.00` |
| Fold 2 | `10`, `10` | `100`, `100` | `10.00` |

Averaging the two fold RMSEs gives `mean(c(0, 10)) = 5.00`. Averaging all four squared errors first gives `mean(c(0, 0, 100, 100)) = 50`, and taking one square root at the end gives `sqrt(50) = 7.07`.

The two scores differ because taking `sqrt()` inside each fold turns `100` back into `10` before mixing it with `0`, whereas keeping squared errors together lets large errors keep their squared weight across the whole dataset.

Pooling is the cleaner standard to compare values of `k`: it matches the true RMSE formula over all held-out rows at once, and when fold sizes differ (8 homes in Fold 1 vs. 7 in Folds 2 through 5), every home gets equal weight.

Saving every home's squared error from the round when it was held out (its **out-of-fold squared error**) and taking one square root at the end gives the **pooled RMSE**.

=== step === concept
## Computing Pooled RMSE in Base R

Now compute both scores on the same `seed = 1` 5-fold run of `solar` (where your previous loop gave `1.62` kWh).

```r
# Compare averaged fold RMSE against pooled RMSE for seed = 1
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
k <- 5
set.seed(1)
folds <- sample(rep(1:k, length.out = nrow(solar)))
fold_rmse <- numeric(k)
sq_err <- numeric(nrow(solar))
for (f in 1:k) {
  val_df <- solar[folds == f, ]
  fit <- lm(kwh ~ area + tilt, data = solar[folds != f, ])
  preds <- predict(fit, val_df)
  fold_rmse[f] <- sqrt(mean((val_df$kwh - preds)^2))
  sq_err[folds == f] <- (val_df$kwh - preds)^2
}
round(c(avg_fold = mean(fold_rmse), pooled = sqrt(mean(sq_err))), 2)
#> avg_fold   pooled 
#>     1.62     1.82
```

Using logical indexing on the left (`sq_err[folds == f] <- ...`) writes each held-out home's squared error back into its matching row slot.

On this exact same `seed = 1` run, pooling raises the score from `1.62` to `1.82` kWh because large quirk-roof errors stay squared when averaged across all 36 homes instead of being square-rooted inside separate folds first.

For the same reason, pooled CV scores run slightly above Slide 5's unpooled 100-split average (`1.67` kWh), which took a square root inside each 9-home split before averaging.

=== step === concept
## How Much Does Changing k Matter?

Now compare `k = 2`, `3`, `5`, and `10` across 40 random seeds using that same pooled RMSE (`sqrt(mean(sq_err))`). The three nested loops step through fold count (`k`), seed (`s`), and holdout round (`f`), and `cat()` prints one row per `k`:

```r
# Compare pooled out-of-fold RMSE across k = 2, 3, 5, and 10 (40 seeds)
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
for (k in c(2, 3, 5, 10)) {
  scores <- numeric(40)
  for (s in 1:40) {
    set.seed(s)
    sq_err <- numeric(36)
    folds <- sample(rep(1:k, length.out = 36))
    for (f in 1:k) {
      val_df <- solar[folds == f, ]
      fit <- lm(kwh ~ area + tilt, data = solar[folds != f, ])
      sq_err[folds == f] <- (val_df$kwh - predict(fit, val_df))^2
    }
    scores[s] <- sqrt(mean(sq_err))
  }
  cat("k =", k, "mean =", round(mean(scores), 2), "sd =", round(sd(scores), 2), "\n")
}
#> k = 2 mean = 1.92 sd = 0.14
#> k = 3 mean = 1.88 sd = 0.09
#> k = 5 mean = 1.85 sd = 0.05
#> k = 10 mean = 1.84 sd = 0.03
```

Read both columns as `k` grows:

- **Mean falls (1.92 to 1.84 kWh):** Each fit trains on more homes (18 at `k = 2`, 24 at `k = 3`, 28 or 29 at `k = 5`, 32 or 33 at `k = 10`), which shrinks **pessimistic bias** (overstating true error because too few homes trained the model).
- **SD falls (0.14 to 0.03 kWh):** Moving from `k = 2` to `k = 10` cuts seed-to-seed wobble nearly fivefold because each round fits on a larger share of the same 36 homes, so reshuffling fold IDs barely changes the predictions.

=== step === quiz
## Count the Training Homes

Suppose you scale up to a regional audit of 200 independent homes and run 5-fold cross-validation. Slide to the number of homes used to *train* the model inside each fold.

::slider-guess {"gate":true, "min":40, "max":200, "step":5, "start":100, "answer":160, "tol":5, "label":"Homes used for training in each fold (n = 200, k = 5):", "unit":" homes", "ok":"Exactly right! One fold (40 homes) is held out for validation, leaving 4 of 5 folds (160 homes) to train.", "no":"With k = 5, divide 200 homes into 5 equal folds first. One fold validates; the other four train."}
::hint Five equal folds of 200 homes means each fold holds 200 / 5 = 40 homes.
::hint Subtract the one held-out validation fold from 200.

=== step === concept
## Repeated k-Fold CV Cuts Split Luck

On a small dataset like 36 homes, a single 5-fold run still moves slightly if you change the random seed (from `1.75` to `2.02` kWh across 40 seeds). **Repeated k-fold CV** fixes that by running k-fold several times with fresh random shuffles and averaging the runs.

```r
# Run 5 repeats of 5-fold CV using seeds 1 through 5
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
rep_rmse <- numeric(5)
for (r in 1:5) {
  set.seed(r)
  folds <- sample(rep(1:5, length.out = 36))
  sq_err <- numeric(36)
  for (f in 1:5) {
    fit <- lm(kwh ~ area + tilt, data = solar[folds != f, ])
    sq_err[folds == f] <- (solar$kwh[folds == f] - predict(fit, solar[folds == f, ]))^2
  }
  rep_rmse[r] <- sqrt(mean(sq_err))
}
round(rep_rmse, 2)
round(mean(rep_rmse), 2)
#> [1] 1.82 1.86 1.84 1.89 1.80
#> [1] 1.84
```

The five individual runs sit between `1.80` and `1.89` kWh, and their average lands at `1.84` kWh. Across 40 fresh 5-repeat experiments, 5 repeats cut the SD of 5-fold CV from `0.05` down to `0.02` kWh (and 5 repeats of 10-fold CV drop it to `0.01` kWh).

Repeating does not enlarge the training folds, so it removes *shuffle luck*, not training-size bias.

=== step === widget
## Watch Split Noise Collapse

The chart below compares the standard deviation of RMSE across 40 runs of five strategies on `solar`: a single 25% split (`0.65` kWh across seeds 1 to 40), 2-fold (`0.14`), 5-fold (`0.05`), 10-fold (`0.03`), and 5 repeats of 10-fold CV (`0.01`).

Switch between `bar` and `line` to see the drop in split noise, then click Run to draw the chart in R.

::widget chart-plotter {"data":[{"x":"1. Single","y":0.65},{"x":"2. 2-fold","y":0.14},{"x":"3. 5-fold","y":0.05},{"x":"4. 10-fold","y":0.03},{"x":"5. 5x10","y":0.01}],"geoms":["bar","line"],"x":"method","y":"sd_rmse","code":{"bar":"ggplot(df, aes(factor(method), sd_rmse)) +\n  geom_col()","line":"ggplot(df, aes(factor(method), sd_rmse, group = 1)) +\n  geom_line() +\n  geom_point()"}}

The biggest win happens immediately: moving from one split (`0.65`) to 5-fold CV (`0.05`) cuts seed-to-seed wobble by more than 12x. Adding more folds or repeats trims the remaining jitter down to `0.01` kWh.

=== step === concept
## Leave-One-Out CV (LOOCV)

Push `k` all the way to `n = 36` and you get **leave-one-out cross-validation (LOOCV)**. Each round holds out a single home, trains on the other 35 (`97%` of the data), and repeats 36 times.

```r
# Run LOOCV on solar and compare pooled RMSE against mean absolute error
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
sq_err <- numeric(nrow(solar))
for (i in 1:nrow(solar)) {
  fit <- lm(kwh ~ area + tilt, data = solar[-i, ])
  pred <- predict(fit, solar[i, ])
  sq_err[i] <- (solar$kwh[i] - pred)^2
}
round(sqrt(mean(sq_err)), 2)
round(mean(sqrt(sq_err)), 2)
#> [1] 1.84
#> [1] 1.12
```

Notice the sharp trap on the last two lines. For a 1-row fold, `sqrt((y - pred)^2)` equals `|y - pred|`, so `mean(sqrt(sq_err))` quietly calculates **MAE** (mean absolute error, the plain average of error sizes without squaring: `1.12` kWh), not RMSE (`1.84` kWh).

Always store squared errors inside the LOOCV loop and call `sqrt(mean(sq_err))` once at the end. And notice there is zero `set.seed()` call: LOOCV gives the exact same answer every time because there is only one way to leave each row out.

=== step === tryit
## Compute Pooled LOOCV RMSE

Fill in both `____` blanks to fit each model without row `i` and compute the true pooled LOOCV RMSE.

```r
# Complete the leave-one-out loop and compute pooled RMSE
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
sq_err <- numeric(nrow(solar))
for (i in 1:nrow(solar)) {
  fit <- lm(kwh ~ area + tilt, data = solar[____, ])
  pred <- predict(fit, solar[i, ])
  sq_err[i] <- (solar$kwh[i] - pred)^2
}
loocv_rmse <- ____
round(loocv_rmse, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*(loocv_rmse)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*?(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)[ \\t]*loocv_rmse[ \\t]*(?:<-|=)(?![=])[^\\n#]*\\bsq_err\\b[\\s\\S]*?(?:^|\\n|;)[ \\t]*sq_err[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*kwh[ \\t]*~[ \\t]*(?:area[ \\t]*\\+[ \\t]*tilt|tilt[ \\t]*\\+[ \\t]*area)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*solar[ \\t]*\\x5B[ \\t]*(?:-[ \\t]*i|-[ \\t]*[(][ \\t]*i[ \\t]*[)]|1[ \\t]*:[ \\t]*nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)][ \\t]*!=[ \\t]*i|seq_len[ \\t]*[(][ \\t]*nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)][ \\t]*[)][ \\t]*!=[ \\t]*i|which[ \\t]*[(][ \\t]*(?:1[ \\t]*:[ \\t]*nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)]|seq_len[ \\t]*[(][ \\t]*nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)][ \\t]*[)])[ \\t]*!=[ \\t]*i[ \\t]*[)])[ \\t]*,[ \\t]*(?:,[ \\t]*drop[ \\t]*=[ \\t]*FALSE[ \\t]*)?\\x5D[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)[ \\t]*sq_err[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*(?:<-|=)[ \\t]*[(][ \\t]*(?:solar\\$kwh[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*-[ \\t]*pred|pred[ \\t]*-[ \\t]*solar\\$kwh[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D)[ \\t]*[)][ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*(?:#[^\\n]*)?(?:$|\\n))(?=[\\s\\S]*(?:^|\\n)[ \\t]*loocv_rmse[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*sq_err(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*sq_err[ \\t]*[)][ \\t]*/[ \\t]*(?:nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)]|length[ \\t]*[(][ \\t]*sq_err[ \\t]*[)]|36))[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*sq_err(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|[(][ \\t]*(?:(?:base::)?sqrt[ \\t]*[(][ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*sq_err(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*sq_err[ \\t]*[)][ \\t]*/[ \\t]*(?:nrow[ \\t]*[(][ \\t]*solar[ \\t]*[)]|length[ \\t]*[(][ \\t]*sq_err[ \\t]*[)]|36))[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*sq_err(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:$|\\n))[\\s\\S]*$", "gate":true, "ok":"Correct! Excluding row i with -i and calling sqrt(mean(sq_err)) at the end gives the true pooled LOOCV RMSE of 1.84 kWh.", "no":"Exclude row i with a minus sign (-i), and take sqrt() AFTER averaging sq_err (not inside mean())."}
::hint Use negative indexing on i to drop the held-out row from the training frame.
::hint Remember the order for RMSE: square errors (already done in sq_err), take mean(), then take sqrt().
::solution
```r
# Complete the leave-one-out loop and compute pooled RMSE
solar <- data.frame(
  area = c(18,22,25,28,30,32,34,36,38,40,42,44,20,24,27,29,31,33,35,37,39,41,43,46,19,23,26,30,33,36,38,41,44,47,21,45),
  tilt = c(20,25,30,15,28,32,22,35,18,30,26,34,32,18,24,35,20,28,30,16,34,22,30,25,28,34,16,22,36,24,32,18,28,30,24,36),
  kwh = c(9.1,11.8,13.6,13.2,16.1,17.4,17.3,19.8,18.2,20.9,21.5,23.2,10.9,11.6,14.2,15.8,15.3,17.1,18.4,17.9,20.6,20.1,22,23,9.4,13.1,12.5,10.1,17.9,12.2,20.1,14.8,22.6,24.4,11,29.2)
)
sq_err <- numeric(nrow(solar))
for (i in 1:nrow(solar)) {
  fit <- lm(kwh ~ area + tilt, data = solar[-i, ])
  pred <- predict(fit, solar[i, ])
  sq_err[i] <- (solar$kwh[i] - pred)^2
}
loocv_rmse <- sqrt(mean(sq_err))
round(loocv_rmse, 2)
#> [1] 1.84
```

=== step === concept
## How Much Do Training Folds Overlap?

If LOOCV uses 97% of the data and has zero random-seed jitter, why not use it everywhere? For `k = 5`, Round 1 trains on Folds 2, 3, 4, and 5 while Round 2 trains on Folds 1, 3, 4, and 5: both rounds include Folds 3, 4, and 5, so `3` of `4` training folds overlap.

Look at how much training data any two rounds share as `k` grows:

- `k = 2`: `0` of `1` training folds shared (`0%`)
- `k = 5`: `3` of `4` training folds shared (`75%`)
- `k = 10`: `8` of `9` training folds shared (`89%`)
- `LOOCV` at `n = 36` (each fold is 1 row): `34` of `35` training rows shared (`97%`)

In general, any pair of rounds shares `(k - 2) / (k - 1)` of its training data (since each round holds out 1 fold and any pair holds out 2 different folds). That shared training data creates **fold-overlap variance**.

=== step === concept
## Why Overlap Raises Variance on New Data

::prose-only conceptual comparison between fixed-dataset seed jitter and fresh-sample lockstep variance

On one fixed dataset, LOOCV still has zero *seed-to-seed* jitter because there is only one way to leave each row out. Across *fresh datasets* drawn from the same population, however, averaging 36 nearly identical fits can vary more than 5-fold or 10-fold CV.

If one unusual home lands in a new sample, 35 of LOOCV's 36 training sets contain it, so those heavily overlapping fits shift together instead of canceling out each other's quirks when averaged. That lockstep pull matters most for models that swing sharply when one row changes, such as deep decision trees.

=== step === concept
## Runtime and Choosing k

Compute time pushes back too. Now picture a much larger 10,000-row dataset where each model fit takes 0.5 seconds. Notice that the right panel below uses a log10 time scale so 1 second and 83 minutes fit on the same axis.

<img src="www/lesson-diagrams/Cross-Validation-Strategies/cv-tradeoff-map.svg" alt="Two-panel trade-off chart comparing training share and fold overlap percentages across k=2, 5, 10, and LOOCV on the left, and projected runtime on 10,000 rows at 0.5 seconds per fit on a log scale on the right" class="lesson-diagram">

| Strategy | Train share | Pair overlap | 40-seed SD (solar) | Runtime (10k rows, 0.5 s/fit) |
|---|---|---|---|---|
| `k = 2` | 50% | 0% | 0.14 kWh | 1 s (2 fits) |
| `k = 5` | 80% | 75% | 0.05 kWh | 2.5 s (5 fits) |
| `k = 10` | 90% | 89% | 0.03 kWh | 5 s (10 fits) |
| `5x10-fold` | 90% | 89% within repeat | 0.01 kWh | 25 s (50 fits) |
| `LOOCV (k = n)` | 97% (n = 36) | 97% (n = 36) | 0.00 kWh | 83 min (10,000 fits) |

In practice: start with **5-fold or 10-fold CV**, add repeats (`5x5` or `5x10`) on small datasets, and save **LOOCV** for tiny datasets (roughly under 100 rows) with fast models.

=== step === quiz
## Match Each Strategy to Its Trade-Off

Match each validation strategy on the left to the trade-off that best describes it.

::match {"gate":true, "prompt":"Pair each strategy with its key strength or cost.", "pairs":[["Single 25% split","Fastest (1 fit), but score depends heavily on draw luck"],["5-fold or 10-fold CV","Balanced default: low bias, modest overlap, fast runtime"],["Repeated 10-fold CV","Shrinks shuffle jitter on small data by averaging fresh draws"],["LOOCV (k = n)","Lowest training-size bias, highest overlap and runtime on big data"]], "ok":"Clean match! Every choice balances training-size bias, fold-overlap variance, and fit count.", "no":"Look at how many models each strategy fits and how much data overlaps across training sets."}
::hint Start by matching the single-fit baseline and the n-fit extreme.
::hint Repeated CV targets shuffle jitter without enlarging training folds.

=== step === concept
## When Random Folds Break

Every strategy above assumes rows are **independent**. Check three cases where pure random shuffling gives a misleading score:

- **Grouped rows:** If those 36 rows were actually 12 homes measured 3 times each (morning, noon, afternoon), random folds put the same home in both train and validation, leaking its shade and tilt profile and making error look artificially tiny.
- **Time-ordered rows:** When forecasting next week's output from past weather, random shuffling lets future days train a model evaluated on earlier days.
- **Imbalanced yes/no targets:** For rare-event classification, analysts normally balance class shares across folds rather than relying on pure random draws.

When rows share a group or follow time, stop using pure random fold IDs and switch to grouped, blocked (contiguous chunks), or time-aware splitting.

=== step === quiz
## Spot the Sound CV Decisions

Select **every** statement that is true about cross-validation.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Repeating shrinks random-shuffle jitter, and LOOCV must square errors before averaging to avoid returning MAE.", "no":"Check the bias-overlap-runtime table and watch out for grouped rows and the LOOCV MAE trap."}
- Averaging 5 repeats of 5-fold CV shrinks seed-to-seed jitter without changing training-fold size
- LOOCV always has lower variance than 5-fold CV across new datasets from the same population
- In LOOCV, calling mean(sqrt(sq_err)) computes MAE rather than pooled RMSE
- Random k-fold CV works safely when the same home appears on multiple rows
::hint One false option forgets about fold overlap across fresh datasets; the other ignores leakage from repeated homes.
::hint Re-check how repeating CV works and what sqrt((y - pred)^2) equals for a single row.

=== step === quiz
## Pick the Best Strategy for a Real Audit

You have 4,000 independent customer homes and a model that takes 2 seconds per fit. Which strategy is the most practical first choice?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Great call! 5-fold CV finishes in about 10 seconds, trains on 80% of homes each round, and avoids the luck of one split.", "no":"Multiply the number of fits by 2 seconds, and check whether each strategy wastes data or relies on one lucky draw."}
- Single random 25% split (2 seconds)
- 5-fold CV (about 10 seconds)
- LOOCV across all 4,000 homes (over 2 hours)
- 2-fold CV trained on only half the data (4 seconds)
::hint LOOCV fits 4,000 separate models at 2 seconds each: 8,000 seconds is over 2 hours.
::hint You want fast runtime without dropping to 50% training data or betting on a single split.

=== step === concept
## References

::prose-only the sources are text, not a visual

- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021). *An Introduction to Statistical Learning* (2nd ed.), Chapter 5: Resampling Methods. [statlearning.com](https://www.statlearning.com/)
- Hastie, T., Tibshirani, R., & Friedman, J. (2009). *The Elements of Statistical Learning*, Section 7.10: Cross-Validation. [hastie.su.domains/ElemStatLearn](https://hastie.su.domains/ElemStatLearn/)
- Kuhn, M., & Silge, J. (2022). *Tidy Modeling with R*, Chapter 10: Resampling for Evaluating Performance. [tmwr.org/resampling](https://www.tmwr.org/resampling)
- R Core Team. *lm: Fitting Linear Models* (`stats` package documentation). [stat.ethz.ch/R-manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)

=== step === complete
## You Can Trust Your Error Estimate Now

You saw one random 25% split swing from `0.75` to `2.67` kWh, built k-fold and LOOCV loops in base R, saw how repeating k-fold cuts shuffle jitter, and pooled squared errors so LOOCV returns RMSE rather than MAE. You weighed bias, overlap variance, and runtime to choose `k`.

In the next lesson, you will handle the rows where pure random folds leak: grouped, blocked, and time-aware cross-validation.
