---
post_type: LESSON
title: "Gradient Boosting Lesson 1: Gradient Boosting from Scratch"
description: "Build gradient boosting from scratch in base R by fitting 1-split decision stumps to residuals, tune the learning rate, and compare boosting with bagging."
curriculum_id: "6.40.1"
course_id: "ds-boosting"
course_title: "Gradient Boosting in R"
course_lesson: "1"
course_total: "6"
course_landing: "R-Gradient-Boosting-Course.html"
course_prev: ""
course_next: "LightGBM-and-CatBoost-in-R.html"
lesson_access: "free"
target_minutes: "15"
webr: true
mathjax: false
catalog_blurb: "Build residual-fitting stumps in base R and tune step size."
---

=== step === cover
## Gradient Boosting from Scratch
<img src="www/lesson-scenes/Gradient-Boosting-from-Scratch.webp" alt="A balance beam tilted down on the left under an oversized overflowing waffle cone, opposite a small empty waffle cone under a bright amber sun on the right, showing how one flat average forecast over-prepares on cool days and runs short on hot days." class="lesson-scene-img">

You run a small gelato kiosk on a waterfront boardwalk. Every morning at 11 AM you check the thermometer and decide how many waffle cones to make for the afternoon: guess too low and you sell out by 3 PM, guess too high and unsold gelato goes to waste.

A flat 50-cone daily average leaves 30 unsold on a 14 C morning (20 sold) and runs 50 short on a 33 C afternoon (100 sold). Across six logged days, even one cold-vs-hot split (predicting 30 on cooler days or 90 on hot days) still misses every day by 10 cones.

How do you stack a sequence of tiny, simple rules so each new rule fixes what the earlier ones still got wrong?

=== step === concept
## Six Days at the Kiosk

Start with six recorded days from your kiosk log. When the 11 AM temperature rises, afternoon cone sales jump steeply rather than climbing in a straight line.

| Day | 11 AM Temp (C) | Cones Sold | Round 0 Pred | Residual (`cones - pred`) |
|---|---|---|---|---|
| 1 | 14 | 20 | 50 | -30 |
| 2 | 17 | 20 | 50 | -30 |
| 3 | 21 | 40 | 50 | -10 |
| 4 | 24 | 40 | 50 | -10 |
| 5 | 29 | 80 | 50 | +30 |
| 6 | 33 | 100 | 50 | +50 |

Notice the `Round 0 Pred` column uses the simplest possible forecast, called the **baseline prediction**: predict the overall average for every day. Here `mean(cones)` is `50` cones.

A **residual** is what your current prediction still misses: `actual - predicted` (`cones - pred`). Positive residuals mean you ran short; negative residuals mean you churned too many.

With one flat guess of `50`, the error spreads from `-30` cones to `+50` cones. Its root mean squared error (**RMSE**) is `30.00` cones, a big miss for a small kiosk.

=== step === quiz
## Check the Residual Sign

On Day 1 (14 C), the kiosk sold `20` cones and the baseline predicted `50`. What does a residual of `-30` tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because residual is actual minus predicted (20 - 50 = -30), a negative value means the forecast was 30 cones too high, leaving wasted gelato.", "no":"Remember residual = actual minus predicted. Subtract 50 from 20 and ask whether the kiosk churned too few cones or too many."}
- The forecast was 30 cones too low, so the kiosk sold out early.
- The forecast was 30 cones too high, leaving extra gelato unsold.
- The temperature dropped by 30 degrees before the afternoon rush.
::hint Check the formula: residual = cones - pred. Here cones is 20 and pred is 50.
::hint A negative residual means the actual sales fell below your prediction.

=== step === concept
## Computing the Baseline in R

Let us put those six days into pure base R and verify the Round 0 residuals and RMSE. Two quick helpers appear here: `rep(x, n)` repeats `x` `n` times, and `length(x)` counts how many elements sit in `x`.

```r
# Round 0: predict the mean for every day and measure RMSE
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
pred <- rep(mean(cones), length(cones))
resid <- cones - pred
resid
sqrt(mean(resid^2))
#> [1] -30 -30 -10 -10  30  50
#> [1] 30
```

Line 1 of output lists all six residuals: `-30` on both chilly days, `-10` on both mild days, and `+30` and `+50` on the two hot days. Line 2 confirms our starting `RMSE` is exactly `30` cones.

=== step === concept
## Measuring Starting Error With SSE

Round 0's flat average leaves an RMSE of `30` cones. Next we search for the best 1-split rule by minimizing the sum of squared errors (**SSE**). Because RMSE equals `sqrt(SSE / 6)`, SSE ranks every candidate split in the exact same order.

| Day Temp (C) | Round 0 Residual | Squared Residual |
|---|---|---|
| `14`, `17` | `-30`, `-30` | `900`, `900` |
| `21`, `24` | `-10`, `-10` | `100`, `100` |
| `29`, `33` | `+30`, `+50` | `900`, `2500` |

Adding all six squared residuals gives our starting **SSE**: `900 + 900 + 100 + 100 + 900 + 2500 = 5400`.

=== step === quiz
## Place the First Split

Our six `(temp, resid)` pairs are `14 C: -30`, `17 C: -30`, `21 C: -10`, `24 C: -10`, `29 C: +30`, and `33 C: +50`. Use the slider to place the best temperature cutoff (midpoint between neighbors) separating the two hot days from the four cooler days.

::slider-guess {"gate":true, "min":14, "max":33, "step":0.5, "start":20, "answer":26.5, "tol":1.0, "label":"Best split temperature (C)", "unit":" C", "ok":"Spot on. The midpoint between Day 4 (24 C, residual -10) and Day 5 (29 C, residual +30) is 26.5 C, which cuts SSE from 5400 down to 600.", "no":"Look at the temperature gap between the negative-residual days (14 to 24 C) and the positive-residual days (29 to 33 C). Aim halfway between them."}
::hint Check the six pairs above: Days 1 to 4 (14 C to 24 C) are negative, while Days 5 and 6 (29 C and 33 C) are positive.
::hint Halfway between 24 C and 29 C is (24 + 29) / 2.

=== step === concept
## One Simple Split: A Decision Stump

Now test that exact yes/no question: is `temp <= 26.5` (halfway between Day 4 at 24 C and Day 5 at 29 C)? Splitting the six days into two groups drops total SSE from `5400` down to `400 + 200 = 600`:

| Side of Split (`temp <= 26.5`) | Residuals | Mean | Errors From Mean | Side SSE |
|---|---|---|---|---|
| Left (14, 17, 21, 24 C) | -30, -30, -10, -10 | -20 | -10, -10, +10, +10 | 400 |
| Right (29, 33 C) | +30, +50 | +40 | -10, +10 | 200 |

A 1-split rule like that, outputting one average per side (each side is called a **leaf**), is a **decision stump**. In gradient boosting, **each stump predicts the current residuals** (`resid`), not `cones`.

=== step === concept
## Testing Every Midpoint Split

To confirm `26.5` C beats every alternative, we test the midpoint between every pair of neighboring temperatures and measure the leftover SSE on our six `(temp, resid)` pairs.

Any cutoff between two neighboring days creates the exact same left and right groups, so checking the midpoint between each pair tests every distinct split (and leaves the widest margin for future days).

| Candidate Split (C) | Left Mean Residual | Right Mean Residual | SSE on Residuals |
|---|---|---|---|
| 15.5 | -30.00 | +6.00 | 4320.00 |
| 19.0 | -30.00 | +15.00 | 2700.00 |
| 22.5 | -23.33 | +23.33 | 2133.33 |
| **26.5** | **-20.00** | **+40.00** | **600.00** |
| 31.0 | -10.00 | +50.00 | 2400.00 |

Splitting at `26.5` C wins decisively, dropping SSE from `5400.00` down to `600.00` because it cleanly separates the four negative residuals on the left from both positive residuals on the right.

=== step === concept
## Taking a Small Step: Learning Rate

Stump 1 suggests subtracting `20` cones at or below `26.5` C and adding `40` cones above `26.5` C. Call that vector of per-day stump predictions `stump_pred`.

Instead of jumping the full distance at once, suppose Round 1 moves halfway (`0.5`): cooler days become `50 + 0.5 * (-20) = 40`, and hot days become `50 + 0.5 * 40 = 70`.

If one chilly morning unexpectedly sells 39 cones because a tour bus stops by, jumping the full step locks in that fluke, while stepping halfway leaves room for later rounds to confirm the true pattern.

That step fraction is called the **learning rate** (`lr`, also called **shrinkage**), giving the update rule:

```text
pred <- pred + lr * stump_pred
```

=== step === quiz
## Predict the Round 1 Residual

After Round 1 updates the prediction with `lr = 0.5`, Day 6 (`100` cones sold, `33` C) moves from `50` up to `50 + 0.5 * 40`. What is Day 6's new residual?

::predict {"correct":2, "gate":true, "code":"100 - (50 + 0.5 * 40)", "ok":"Exactly right. The updated prediction is 70 cones, so Day 6 still leaves a +30 cone residual for the next round to fix.", "no":"First compute the new prediction: 50 plus half of 40. Then subtract that prediction from the actual 100 cones sold."}
- 10
- 30
- 50
- 70
::hint Half of Stump 1's right-side leaf (+40) is +20.
::hint Add +20 to the baseline of 50 to get the new prediction, then subtract from 100.

=== step === concept
## Watching Round 2 Pick a New Split

Subtracting the Round 1 predictions (`40` on cool days, `70` on hot days) from actual cone sales gives the leftover residuals that Round 2 will target.

<img src="www/lesson-diagrams/Gradient-Boosting-from-Scratch/residual-correction.svg" alt="Three side-by-side charts showing Round 0, Round 1, and Round 2 of gradient boosting at learning rate 0.5 on the 6 kiosk days. Residual stems shrink visibly as RMSE drops from 30.00 to 17.32 to 12.25." class="lesson-diagram">

Look closely at the middle panel. Round 1's leftover residuals are `14 C: -20`, `17 C: -20`, `21 C: 0`, `24 C: 0`, `29 C: +10`, and `33 C: +30`.

Because the chilly pair (`-20, -20`) now stands out from the rest, Round 2 picks a **brand-new split** at `19.0` C. It ties `26.5` C at SSE `600`, and searching cutoffs low to high selects the lower cutoff (`19.0` C).

In the right panel, Round 2's update drops RMSE further from `17.32` down to `12.25` cones.

=== step === concept
## Finding Candidate Midpoints

Before scoring splits in R, we need candidate cutpoints halfway between neighboring temperatures. `u <- sort(unique(x))` removes duplicates and orders values low to high.

Then `u[-length(u)]` drops the last item and `u[-1]` drops the first, lining up every adjacent pair so averaging gives the midpoints.

```r
# Find midpoints between 3 sorted unique temperatures
u <- sort(unique(c(14, 17, 21)))
(u[-length(u)] + u[-1]) / 2
#> [1] 15.5 19.0
```

Those two numbers, `15.5` and `19.0`, sit halfway between `14` and `17`, and between `17` and `21`.

=== step === concept
## Scoring One Cut in Base R

Now score one candidate cut, `k = 26.5`, on the Round 0 residuals. Logical subsetting `r[temp <= k]` keeps left-side residuals, while `r[temp > k]` keeps right-side ones.

Saving `left_mean` and `right_mean` first makes `ifelse()` easy to read: every day gets its own side's average, and `sum()` totals all squared errors.

```r
# Score cut k = 26.5 on Round 0 kiosk residuals
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
r <- cones - mean(cones)
k <- 26.5
left_mean <- mean(r[temp <= k])
right_mean <- mean(r[temp > k])
pred_k <- ifelse(temp <= k, left_mean, right_mean)
sum((r - pred_k)^2)
#> [1] 600
```

Base R returns `600`, confirming our hand calculation for the split at `26.5` C.

=== step === quiz
## Check What u[-1] Returns

Before combining our midpoint builder with the SSE scorer to test all cuts at once, check one quick R indexing detail. Suppose `u <- c(14, 17, 21)` holds three sorted temperatures. What does `u[-1]` return in R?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A negative index in R drops that position, so u[-1] drops 14 and returns c(17, 21).", "no":"In R, a minus sign inside brackets removes that position rather than reading from the end. Drop element 1 from c(14, 17, 21)."}
- c(14, 17)
- c(17, 21)
- c(21)
- c(13, 16, 20)
::hint Negative subscripts in R exclude elements instead of subtracting from the values.
::hint Drop the first element (14) from c(14, 17, 21).

=== step === concept
## Scoring Every Midpoint with sapply()

Instead of testing one cut by hand, `sapply(cuts, function(k) ...)` runs the same SSE rule on every midpoint and collects the scores into a numeric vector `sses`.

Next, `round(sses, 1)` rounds each score to 1 decimal place, `which.min(sses)` finds the position of the lowest SSE, and `cuts[which.min(sses)]` turns that position back into the winning temperature cutoff.

```r
# Score all 5 midpoints on Round 0 and pick the winner
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
r <- cones - mean(cones)
u <- sort(unique(temp))
cuts <- (u[-length(u)] + u[-1]) / 2
sses <- sapply(cuts, function(k) {
  pred_k <- ifelse(temp <= k, mean(r[temp <= k]), mean(r[temp > k]))
  sum((r - pred_k)^2)
})
round(sses, 1)
cuts[which.min(sses)]
#> [1] 4320.0 2700.0 2133.3  600.0 2400.0
#> [1] 26.5
```

Line 1 prints all five SSE scores from our midpoint table, and line 2 automatically selects `26.5` C.

=== step === concept
## Wrapping the Search Into fit_stump()

Now we wrap that midpoint search into `fit_stump(x, r)` so any boosting round can call it in one line. Here `list()` packages `cut`, `left`, and `right`, and `unlist()` flattens the result for tidy printing.

```r
# Fit a 1-split stump to residual vector r and test on Round 0
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
fit_stump <- function(x, r) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) {
    pred_k <- ifelse(x <= k, mean(r[x <= k]), mean(r[x > k]))
    sum((r - pred_k)^2)
  })
  k <- cuts[which.min(sses)]
  list(cut = k, left = mean(r[x <= k]), right = mean(r[x > k]))
}
unlist(fit_stump(temp, cones - mean(cones)))
#>   cut  left right 
#>  26.5 -20.0  40.0
```

It returns the exact Round 1 stump we found by hand: split at `26.5` C, subtract `20.0` on the left, add `40.0` on the right.

=== step === concept
## Watch the Boosting Loop Run

Put `fit_stump()` inside a 4-round `for` loop using learning rate `0.5`. Each round passes the fresh residuals `cones - pred` to `fit_stump()`, adds a shrunken slice to `pred`, and prints a readable line with `cat()` (ending each line with `"\n"`).

The `$` operator pulls named items (`st$cut`, `st$left`, and `st$right`) straight out of the list returned by `fit_stump()`.

```r
# Run 4 boosting rounds at lr = 0.5 on the 6 kiosk days
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
fit_stump <- function(x, r) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) sum((r - ifelse(x <= k, mean(r[x <= k]), mean(r[x > k])))^2))
  k <- cuts[which.min(sses)]
  list(cut = k, left = mean(r[x <= k]), right = mean(r[x > k]))
}
pred <- rep(mean(cones), length(cones))
for (m in 1:4) {
  st <- fit_stump(temp, cones - pred)
  pred <- pred + 0.5 * ifelse(temp <= st$cut, st$left, st$right)
  cat("Round", m, "| cut =", st$cut, "| L =", round(st$left, 1), "| R =", round(st$right, 1), "| RMSE =", round(sqrt(mean((cones - pred)^2)), 2), "\n")
}
#> Round 1 | cut = 26.5 | L = -20 | R = 40 | RMSE = 17.32
#> Round 2 | cut = 19 | L = -20 | R = 10 | RMSE = 12.25
#> Round 3 | cut = 31 | L = -5 | R = 25 | RMSE = 7.5
#> Round 4 | cut = 26.5 | L = -5 | R = 10 | RMSE = 4.33
```

Watch the splits shift automatically: `26.5` C, then `19.0` C, then `31.0` C, then back to `26.5` C to polish the remaining gap. RMSE tumbles from `30.00` (Round 0) to `4.33` cones in just four tiny 1-split stumps!

=== step === quiz
## Order the Boosting Loop

Arrange these four steps in the exact order executed by gradient boosting.

::reorder {"gate":true, "prompt":"Order the steps of gradient boosting from start to update.", "ok":"You nailed the boosting recipe: start flat, compute residuals, fit a stump to those residuals, and add a shrunken step.", "no":"Start with the simplest baseline prediction before anything else, then ask what each stump needs as its target before updating pred."}
- Start with a flat baseline prediction: pred = rep(mean(y), length(y))
- Compute the current residuals: resid = y - pred
- Fit a 1-split decision stump to predict resid
- Add a shrunken slice to the running prediction: pred = pred + lr * stump_pred
::hint Which line happens only once at Round 0 before any stump is fitted?
::hint You cannot update pred with a stump until you have computed resid and fitted that stump to resid.

=== step === widget
## Drag the Rounds Slider

Now try the same sequential loop on a curved 30-point demo dataset (separate from our 6-day kiosk log). Drag the slider from `0` to `16` rounds and watch how the green fitted line bends toward the dots while the orange residual stems shrink and `RMSE` drops.

Note: the optional Run button inside this shared widget uses `rpart`, an R decision-tree package, as a shortcut to fit stumps; all code blocks you write in this lesson stay pure base R.

::widget gradient-boosting {"rounds":0,"lr":0.3}

=== step === tryit
## Write the Two Core Boosting Lines

Back on our 6-day kiosk log, complete the two `____` blanks inside the loop so each round computes the current residuals using `cones` and `pred`, then adds the shrunken stump step using `pred`, `lr`, and `step_pred`. When done, `round()` rounds the final RMSE to 2 decimals.

```r
# Complete the two blanks to run 4 boosting rounds at lr = 0.5
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
fit_stump <- function(x, r) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) sum((r - ifelse(x <= k, mean(r[x <= k]), mean(r[x > k])))^2))
  k <- cuts[which.min(sses)]
  list(cut = k, left = mean(r[x <= k]), right = mean(r[x > k]))
}
pred <- rep(mean(cones), length(cones))
lr <- 0.5
for (m in 1:4) {
  resid <- ____
  st <- fit_stump(temp, resid)
  step_pred <- ifelse(temp <= st$cut, st$left, st$right)
  pred <- ____
}
round(sqrt(mean((cones - pred)^2)), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\r?\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\bresid\\b)(?=[\\s\\S]*\\bcones\\b)(?=[\\s\\S]*\\bstep_pred\\b)(?=[\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?[ \\t]*resid[ \\t]*(?:<-|=)[ \\t]*(?:(?:cones|[(][ \\t]*cones[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])|[(][ \\t]*(?:cones|[(][ \\t]*cones[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:cones|[(][ \\t]*cones[ \\t]*[)])[ \\t]*-[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*[)][ \\t]*[)])(?=[ \\t]*(?:;|[}]|(?:#[^\\r\\n]*)?(?:$|\\r?\\n)))(?:[^#\\r\\n]*[;{}]|[\\s\\S]*?(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?)[ \\t]*pred[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])|(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)]))|[(][ \\t]*(?:(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])|(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:(?:pred|[(][ \\t]*pred[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])|(?:(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))|[(][ \\t]*(?:(?:lr|[(][ \\t]*lr[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])|(?:step_pred|[(][ \\t]*step_pred[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:lr|[(][ \\t]*lr[ \\t]*[)]))[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:pred|[(][ \\t]*pred[ \\t]*[)]))[ \\t]*[)][ \\t]*[)])(?=[ \\t]*(?:;|[}]|(?:#[^\\r\\n]*)?(?:$|\\r?\\n))))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?[ \\t]*resid[ \\t]*(?:<-|=)(?![=])(?:[^#\\r\\n]*[;{}]|[\\s\\S]*?(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?)[ \\t]*resid[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?[ \\t]*pred[ \\t]*(?:<-|=)(?![=])[^\\r\\n#;]*\\bresid\\b(?:[^#\\r\\n]*[;{}]|[\\s\\S]*?(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?)[ \\t]*resid[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?[ \\t]*resid[ \\t]*(?:<-|=)(?![=])(?:[^#\\r\\n]*[;{}]|[\\s\\S]*?(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?)[ \\t]*pred[ \\t]*(?:<-|=)(?![=])(?:[^#\\r\\n]*[;{}]|[\\s\\S]*?(?:^|\\r?\\n)(?:[^#\\r\\n]*[;{}])?)[ \\t]*pred[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"That is a complete working gradient boosting loop in pure base R, hitting an RMSE of 4.33 cones in 4 rounds.", "no":"Check both blanks: resid should be actual cones minus current pred, and pred should add lr times step_pred onto the existing pred."}
::hint For the first blank, residual is always actual minus predicted (cones minus pred).
::hint For the second blank, keep the old pred and add the shrunken stump step: pred + lr * step_pred.
::solution
```r
# Complete the two blanks to run 4 boosting rounds at lr = 0.5
temp <- c(14, 17, 21, 24, 29, 33)
cones <- c(20, 20, 40, 40, 80, 100)
fit_stump <- function(x, r) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) sum((r - ifelse(x <= k, mean(r[x <= k]), mean(r[x > k])))^2))
  k <- cuts[which.min(sses)]
  list(cut = k, left = mean(r[x <= k]), right = mean(r[x > k]))
}
pred <- rep(mean(cones), length(cones))
lr <- 0.5
for (m in 1:4) {
  resid <- cones - pred
  st <- fit_stump(temp, resid)
  step_pred <- ifelse(temp <= st$cut, st$left, st$right)
  pred <- pred + lr * step_pred
}
round(sqrt(mean((cones - pred)^2)), 2)
```

=== step === concept
## A Noisy 20-Day Boardwalk Season

Why bother with `lr = 0.2` or `0.5` instead of `lr = 1.0`? Real seasons have noise. Suppose a chilly `13.0` C morning suddenly sells `39` cones because a tour bus parked outside.

Below we store 20 training days (`x_tr`, `y_tr`, with that `39`-cone surprise on Day 1) and 20 unseen test days (`x_te`, `y_te`). Putting them in a `data.frame()` prints `train_*` and `test_*` side by side for compactness (not paired by day), and `head()` previews the first four rows.

```r
# Store 20 noisy train days and 20 unseen test days
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
x_te <- c(13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.5)
y_te <- c(28, 27, 32, 12, 35, 28, 36, 39, 32, 44, 46, 66, 66, 69, 70, 71, 85, 69, 78, 82)
head(data.frame(train_temp = x_tr, train_cones = y_tr, test_temp = x_te, test_cones = y_te), 4)
#>   train_temp train_cones test_temp test_cones
#> 1       13.0          39      13.5         28
#> 2       14.1          11      14.5         27
#> 3       15.1          16      15.5         32
#> 4       16.2          19      16.5         12
```

Notice Day 1 jumps to `39` cones at `13.0` C before settling back to `11` cones at `14.1` C. That single outlier will expose aggressive learning rates.

=== step === concept
## One Aggressive Run: lr = 1.0

Before comparing four learning rates (`1.0`, `0.5`, `0.2`, and `0.1`), run 25 boosting rounds at full step size (`lr = 1.0`) on `x_tr` and `y_tr`. Splits and leaf averages use only training days; `x_te` is only predicted.

Guessing the flat training mean (`53.5` cones) starts at a Round 0 baseline RMSE of `27.24` cones on training days and `21.72` cones on unseen test days.

Since `x_tr` is already sorted with 20 unique temperatures, `(x_tr[-20] + x_tr[-1]) / 2` yields all 19 midpoint cuts directly.

We store each round's test RMSE in `numeric(25)` (a 25-slot vector of zeros), then read `min(te)` and `which.min(te)` at the end.

```r
# Run 25 boosting rounds at lr = 1.0 on the 20-day season
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
x_te <- c(13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.5)
y_te <- c(28, 27, 32, 12, 35, 28, 36, 39, 32, 44, 46, 66, 66, 69, 70, 71, 85, 69, 78, 82)
cuts <- (x_tr[-20] + x_tr[-1]) / 2
p_tr <- rep(mean(y_tr), length(x_tr))
p_te <- rep(mean(y_tr), length(x_te))
te <- numeric(25)
for (m in 1:25) {
  r <- y_tr - p_tr
  sses <- sapply(cuts, function(k) sum((r - ifelse(x_tr <= k, mean(r[x_tr <= k]), mean(r[x_tr > k])))^2))
  k <- cuts[which.min(sses)]
  p_tr <- p_tr + ifelse(x_tr <= k, mean(r[x_tr <= k]), mean(r[x_tr > k]))
  p_te <- p_te + ifelse(x_te <= k, mean(r[x_tr <= k]), mean(r[x_tr > k]))
  te[m] <- sqrt(mean((y_te - p_te)^2))
}
c(train25 = round(sqrt(mean((y_tr - p_tr)^2)), 2), test25 = round(te[25], 2), best = round(min(te), 2), round = which.min(te))
#> train25  test25    best   round
#>    3.65   11.39   10.80   17.00
```

At full step size (`lr = 1.0`), training RMSE collapses from `27.24` down to `3.65` cones, yet unseen test RMSE stalls at `11.39` (down from the `21.72` baseline) and never dips below `10.80` (hit at round `17`).

=== step === quiz
## What Will a Smaller Learning Rate Do?

At `lr = 1.0`, training RMSE collapsed to `3.65` cones while unseen test RMSE stalled at `11.39` (and never beat `10.80`). If you lower `lr` from `1.0` to `0.1`, what tradeoff do you expect?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Smaller steps stop early stumps from chasing that tour-bus outlier, so unseen test RMSE should improve even though the model needs more rounds to get there.", "no":"Think about shrinking each jump to one tenth of a stump. Will it memorize noise faster, or step cautiously and need more rounds?"}
- Training RMSE drops faster and unseen test RMSE stays high.
- Unseen test RMSE improves, though the model needs more rounds.
- Both training and test RMSE stay frozen at the baseline mean.
::hint Remember how `lr = 1.0` chased the `39`-cone outlier on Day 1 right away.
::hint Taking smaller steps reduces overshoot, but each round covers less ground.

=== step === concept
## Comparing Four Learning Rates

Now wrap that exact 25-round loop inside an outer `for` loop to test all four learning rates (`1.0`, `0.5`, `0.2`, and `0.1`). `sprintf()` plugs numbers into placeholders (`%.1f` and `%.2f` for 1 or 2 decimals, `%d` for a whole number) so the rows line up cleanly. (The setup lines repeat so this block runs on its own.)

```r
# Compare four learning rates over 25 boosting rounds
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
x_te <- c(13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.5)
y_te <- c(28, 27, 32, 12, 35, 28, 36, 39, 32, 44, 46, 66, 66, 69, 70, 71, 85, 69, 78, 82)
cuts <- (x_tr[-20] + x_tr[-1]) / 2
for (lr in c(1.0, 0.5, 0.2, 0.1)) {
  p_tr <- p_te <- rep(mean(y_tr), 20)
  te <- numeric(25)
  for (m in 1:25) {
    r <- y_tr - p_tr
    sse <- function(s) sum((r - ifelse(x_tr <= s, mean(r[x_tr <= s]), mean(r[x_tr > s])))^2)
    k <- cuts[which.min(sapply(cuts, sse))]
    p_tr <- p_tr + lr * ifelse(x_tr <= k, mean(r[x_tr <= k]), mean(r[x_tr > k]))
    p_te <- p_te + lr * ifelse(x_te <= k, mean(r[x_tr <= k]), mean(r[x_tr > k]))
    te[m] <- sqrt(mean((y_te - p_te)^2))
  }
  cat(sprintf("lr = %.1f | train25 = %.2f | test25 = %.2f | best = %.2f | round = %d\n", lr, sqrt(mean((y_tr - p_tr)^2)), te[25], min(te), which.min(te)))
}
#> lr = 1.0 | train25 = 3.65 | test25 = 11.39 | best = 10.80 | round = 17
#> lr = 0.5 | train25 = 3.78 | test25 = 11.00 | best = 8.20 | round = 3
#> lr = 0.2 | train25 = 4.96 | test25 = 9.31 | best = 8.03 | round = 8
#> lr = 0.1 | train25 = 7.15 | test25 = 8.34 | best = 8.02 | round = 18
```

Shrinking the step pays off fast: `lr = 0.2` hits **8.03** test RMSE by round 8, and `lr = 0.1` reaches **8.02** by round 18.

=== step === concept
## The Shrinkage vs. Rounds Tradeoff

Plotting unseen test RMSE round by round reveals both knobs working together.

<img src="www/lesson-diagrams/Gradient-Boosting-from-Scratch/learning-rate-curves.svg" alt="Line chart of unseen test RMSE from round 1 to 25 for learning rates 1.0, 0.5, 0.2, and 0.1 on the 20-day boardwalk test set. Learning rate 1.0 jumps above 13 early and stays near 11; 0.5 bottoms at 8.20 then climbs to 11.00; 0.2 hits 8.03 at round 8; 0.1 glides to 8.02 at round 18." class="lesson-diagram">

- **Too large** (`lr = 1.0`): every stump takes full credit, instantly chasing one-off noise (like the tour-bus morning), **overshooting**, and **overfitting** on unseen days.
- **Too small or stopped too early**: gentle steps (`lr = 0.1` or `0.2`) need more rounds (halving `lr` roughly doubled rounds from `8` to `18`). Stopping after only a few tiny steps leaves real signal unlearned, which is **underfitting**.
- **Too many rounds**: even at `lr = 0.2`, running past round 8 lifts test RMSE from `8.03` to `9.31` (round 25) as extra stumps memorize noise (**overfitting**). Stopping near the bottom is **early stopping**.

=== step === quiz
## Diagnose the Learning Rate

Fill in the three blanks to capture how learning rate and boosting rounds trade off.

::fill-blank {"gate":true, "prompt":"Cutting the learning rate in half means you usually need ___ rounds to reach the same fit. Setting the learning rate too ___ makes early stumps chase noise and ___, while running too many rounds also starts memorizing noise.", "blanks":["more","high","overfit"], "bank":["more","fewer","high","low","overfit","underfit"], "ok":"Exactly right. Smaller steps are safer and generalize better, but they need more rounds to climb down the error curve, whereas too-large steps overshoot and overfit.", "no":"Think about what happened when we lowered lr from 0.2 to 0.1 (round 8 vs round 18), and what happened when lr sat at 1.0 on unseen days."}
::hint Compare round 8 (lr = 0.2) against round 18 (lr = 0.1) in the curve chart.
::hint When a model hits 3.65 on training days but 11.39 on unseen days, it has memorized noise.

=== step === concept
## Boosting vs. Bagging: Same Stump, Different Team

Boosting is not the only way to combine trees. You may already know **bagging** (the core idea behind random forests). Both use multiple trees, yet they build completely different teams.

<img src="www/lesson-diagrams/Gradient-Boosting-from-Scratch/bagging-vs-boosting.svg" alt="Side-by-side diagram contrasting parallel bagging and sequential boosting. Bagging fits independent trees on resampled versions of y and averages them to cut variance. Boosting starts from the mean baseline and fits each stump sequentially on the leftover residuals to cut bias." class="lesson-diagram">

- **Bagging (parallel)**: picks training rows with replacement (for instance, drawing 6 days from `1, 2, 3, 4, 5, 6` might yield `1, 2, 2, 4, 6, 6`, repeating Days 2 and 6 while Days 3 and 5 sit out). Each draw is a **bootstrap** resample; bagging trains independent trees on `y` and **averages** them to smooth out wobbly high-variance fits.
- **Boosting (sequential)**: trains stumps one after another on the **leftover residuals** and **sums** their shrunken corrections. Each round fixes systematic mistakes the previous stumps missed, steadily cutting **bias**.

=== step === concept
## One Bootstrap Stump in Base R

Earlier, `lr = 0.2` boosting reached **8.03** test RMSE after 8 stumps on the 20 unseen kiosk days. To test bagging on those same days, define `stump_step(x, y, x_new)`: it fits raw `y` and returns predictions on `x_new` directly, since bagging skips the residual loop.

Next we draw one bootstrap sample using `set.seed(7)` (to make the random draw repeatable) and `sample(20, replace = TRUE)`, which draws `20` row numbers from `1` to `20` with replacement. Indexing with `x_tr[idx]` and `y_tr[idx]` picks those resampled days, and we score that single stump on `x_te`.

```r
# Fit one bootstrap stump on a resampled 20-day training set
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
x_te <- c(13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.5)
y_te <- c(28, 27, 32, 12, 35, 28, 36, 39, 32, 44, 46, 66, 66, 69, 70, 71, 85, 69, 78, 82)
stump_step <- function(x, y, x_new) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) sum((y - ifelse(x <= k, mean(y[x <= k]), mean(y[x > k])))^2))
  k <- cuts[which.min(sses)]
  ifelse(x_new <= k, mean(y[x <= k]), mean(y[x > k]))
}
set.seed(7)
idx <- sample(20, replace = TRUE)
one_boot <- stump_step(x_tr[idx], y_tr[idx], x_te)
single <- stump_step(x_tr, y_tr, x_te)
c(single = round(sqrt(mean((y_te - single)^2)), 2), one_boot = round(sqrt(mean((y_te - one_boot)^2)), 2))
#>   single one_boot
#>    12.51    17.15
```

That single resampled stump scores `17.15` cones on `x_te`, noisier than the `12.51` cone RMSE of one stump fit to all 20 days without resampling. Repeating and averaging many such draws is how bagging tames that wobble.

=== step === quiz
## Predict What Averaging 50 Stumps Does

One bootstrap stump jumped to `17.15` cones RMSE on `x_te`, worse than the `12.51` cones of a single stump fit to all 20 days. What happens when we average 50 independent bootstrap stumps?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Averaging 50 independent draws smooths out the random wobble and trims test RMSE below 12.51, yet each stump still makes only one split so it trails 8 boosted stumps at 8.03.", "no":"Think about what averaging noisy draws fixes and what it cannot fix. It tames variance across draws, not the flat ceiling of a single split."}
- It stays worse than 17.15 because every draw repeats some days and drops others.
- It cuts variance and lowers test RMSE below 12.51, though it still trails 8 boosted stumps at 8.03.
- It drops test RMSE to 0 because 50 stumps cover every temperature.
::hint Averaging many noisy estimates cancels out much of their random bounce.
::hint Every tree in the average is still a 1-split stump on raw y_tr, not a residual-fixing sequence.

=== step === concept
## Averaging 50 Bagged Stumps

Now reuse the exact same `stump_step(x, y, x_new)` helper inside `replicate(50, ...)`. It runs the bootstrap draw 50 times and stacks each length-20 prediction vector as one column of a `20 x 50` matrix `preds50`.

Calling `rowMeans(preds50)` averages across all 50 columns day by day to give the bagged forecast.

```r
# Average 50 bootstrap stumps using stump_step()
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
x_te <- c(13.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.5)
y_te <- c(28, 27, 32, 12, 35, 28, 36, 39, 32, 44, 46, 66, 66, 69, 70, 71, 85, 69, 78, 82)
stump_step <- function(x, y, x_new) {
  u <- sort(unique(x))
  cuts <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cuts, function(k) sum((y - ifelse(x <= k, mean(y[x <= k]), mean(y[x > k])))^2))
  k <- cuts[which.min(sses)]
  ifelse(x_new <= k, mean(y[x <= k]), mean(y[x > k]))
}
set.seed(7)
preds50 <- replicate(50, {
  idx <- sample(20, replace = TRUE)
  stump_step(x_tr[idx], y_tr[idx], x_te)
})
rmse <- function(p) round(sqrt(mean((y_te - p)^2)), 2)
c(baseline = rmse(mean(y_tr)), single = rmse(stump_step(x_tr, y_tr, x_te)), bagged50 = rmse(rowMeans(preds50)))
#> baseline   single bagged50 
#>    21.72    12.51    11.43
```

Starting from the flat baseline of `21.72` cones, a single stump drops test RMSE to `12.51`, and averaging 50 bootstrap stumps trims it further to `11.43` cones. That beats one noisy draw (`17.15`) by a wide margin, yet still trails **8 boosted stumps** (`lr = 0.2`) at **8.03** cones.

=== step === concept
## Why 50 Bagged Stumps Hit a Ceiling

To see why bagging stalls at `11.43` cones, inspect where those exact same 50 bootstrap stumps placed their single split using `set.seed(7)` and `sample(20, replace = TRUE)`.

In the final two lines, `cuts50 >= 21` and `cuts50 <= 23` each produce a `TRUE`/`FALSE` vector, `&` requires both to be `TRUE`, and `sum()` counts `TRUE` as `1` and `FALSE` as `0`.

```r
# Record the split cutoff chosen by each of the 50 bootstrap stumps
x_tr <- c(13, 14.1, 15.1, 16.2, 17.2, 18.3, 19.3, 20.4, 21.4, 22.5, 23.5, 24.6, 25.6, 26.7, 27.7, 28.8, 29.8, 30.9, 31.9, 33)
y_tr <- c(39, 11, 16, 19, 16, 19, 36, 33, 41, 64, 56, 82, 84, 73, 89, 80, 70, 76, 79, 87)
set.seed(7)
cuts50 <- replicate(50, {
  idx <- sample(20, replace = TRUE)
  x <- x_tr[idx]
  y <- y_tr[idx]
  u <- sort(unique(x))
  cs <- (u[-length(u)] + u[-1]) / 2
  sses <- sapply(cs, function(k) {
    sum((y - ifelse(x <= k, mean(y[x <= k]), mean(y[x > k])))^2)
  })
  cs[which.min(sses)]
})
mid_21_23 <- sum(cuts50 >= 21 & cuts50 <= 23)
c(mid_21_23 = mid_21_23, min_cut = min(cuts50), max_cut = max(cuts50))
#> mid_21_23   min_cut   max_cut 
#>     41.00     19.35     24.05
```

Out of `50` bootstrap stumps, `41` split between `21` and `23` C, and all `50` land between `19.35` and `24.05` C. Across the full `13.5` to `32.5` C test range (`x_te`), zero stumps split below `19.35` C or above `24.05` C, so both tails stay completely flat.

Averaging flattens noise across draws, while **8 boosted stumps** (`lr = 0.2`) keep fitting fresh splits wherever leftover residuals remain (just as our 6-day loop moved from `26.5` C out to `19.0` C and `31.0` C) and stay ahead at **8.03** cones.

=== step === quiz
## Match the Core Concepts

Match each gradient boosting term on the left to its role on the right.

::match {"gate":true, "prompt":"Match each term to what it does.", "pairs":[["Residual","Actual minus current prediction; target for the next stump"],["Learning rate","Shrinks each stump's correction to avoid overshooting"],["Bagging","Trains independent trees in parallel and averages them"],["Boosting","Trains trees sequentially on leftover errors and sums them"]], "ok":"All four paired cleanly. Keeping those four roles straight unlocks every modern boosting library.", "no":"Focus on the core difference: bagging fits y independently in parallel, while boosting fits residuals sequentially with a shrunken step."}
::hint Ask which term names the vector `y - pred` that each new stump fits.
::hint Ask which method sums corrections sequentially vs which averages independent trees.

=== step === concept
## Putting the Numbers Side by Side

Here is the full scoreboard on the 20 unseen boardwalk test days, using the exact same 1-split stump building block throughout:

| Model | How It Combines Stumps | Test RMSE (Cones) |
|---|---|---|
| Baseline (`mean(y_tr)`) | Flat average, 0 stumps | 21.72 |
| Single stump | 1 split on raw `y_tr` | 12.51 |
| Bagged 50 stumps | 50 parallel bootstrap stumps averaged | 11.43 |
| Boosted 25 stumps (`lr = 1.0`) | Full steps, chases early noise | 11.39 |
| Boosted 8 stumps (`lr = 0.2`) | Small sequential residual steps | **8.03** |

Notice how the whole idea boils down to three base-R lines: start at `mean(y)`, fit a stump to `y - pred`, and update `pred <- pred + lr * step_pred`. Modern libraries like XGBoost, LightGBM, and CatBoost add faster splits and extra guardrails on top of this exact loop.

=== step === quiz
## Final Concept Check

Select **all** statements that are true about gradient boosting with decision stumps.

::multi-select {"correct":[1,3], "gate":true, "ok":"Great catch. Each stump targets current residuals, and shrinking the learning rate calls for more rounds to reach the best unseen error.", "no":"Check the two false traps: bagging averages biased stumps without fixing leftover residuals, and pushing training RMSE toward zero eventually overfits unseen data."}
- Each new stump fits the current residuals, not the raw target values.
- Averaging 50 independent bagged stumps always matches boosting's low error on curved patterns.
- Lowering the learning rate generally requires more boosting rounds to reach the best test score.
- Once training RMSE drops near zero, unseen test RMSE is guaranteed to be at its lowest.
::hint Remember Round 1 and Round 2: what vector did we pass into fit_stump()?
::hint Compare train25 (3.65) vs test25 (11.39) for lr = 1.0 on the kiosk season.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Friedman, J. H. (2001). [Greedy Function Approximation: A Gradient Boosting Machine](https://projecteuclid.org/journals/annals-of-statistics/volume-29/issue-5/Greedy-function-approximation-A-gradient-boosting-machine/10.1214/aos/1013203451.full). *The Annals of Statistics*, 29(5), 1189-1232.
- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021). [An Introduction to Statistical Learning with Applications in R (2nd ed.)](https://www.statlearning.com/), Section 8.2.3 (Boosting).
- Hastie, T., Tibshirani, R., & Friedman, J. (2009). [The Elements of Statistical Learning (2nd ed.)](https://hastie.su.domains/ElemStatLearn/), Chapter 10 (Boosting and Additive Trees).
- Boehmke, B., & Greenwell, B. (2019). [Hands-On Machine Learning with R](https://bradleyboehmke.github.io/HOML/gbm.html), Chapter 12 (Gradient Boosting).

=== step === complete
## Lesson Complete

You built gradient boosting from scratch in pure base R: starting at `mean(y)`, fitting 1-split decision stumps to the current residuals `y - pred`, and updating `pred <- pred + lr * step_pred` round by round.

You also saw why smaller learning rates beat full aggressive steps on unseen days, how learning rate trades off against the number of rounds, and why sequential residual boosting cuts bias where parallel bagging mainly cuts variance.
