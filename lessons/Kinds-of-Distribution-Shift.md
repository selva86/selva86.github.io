---
title: "Robustness and Drift Lesson 1: Kinds of Distribution Shift"
description: "Distinguish covariate shift, label shift, and concept shift by which probability distribution moves, and simulate each one in base R on a concrete dispatch model."
catalog_blurb: "Tell covariate, label, and concept shift apart and test each in R"
curriculum_id: "6.190.1"
course_id: "ds-robustness-drift"
course_title: "Robustness, Drift and Distribution Shift"
course_lesson: "1"
course_total: "7"
course_landing: "R-Robustness-and-Drift-Course.html"
course_prev: ""
course_next: "Detecting-Distribution-Shift.html"
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
---

=== step === cover
## Kinds of Distribution Shift

<img src="www/lesson-scenes/Kinds-of-Distribution-Shift.svg" alt="A kraft delivery parcel tipping where the rising spring late-risk curve crosses the falling downtown curve, dropping accuracy from 0.72 to 0.29 at the same route distance." class="lesson-scene-img">

Harborline Parcel uses a dispatch model to predict whether a delivery will arrive late from one number: route distance in kilometers. In spring, that model got **72%** of deliveries right.

This fall, three new batches behave completely differently. A longer outer-suburb batch jumps to **83%** accuracy. A claims-review batch packed with late tickets gets undercounted (**57%** predicted late vs **80%** actual). A downtown batch crashes to **29%** accuracy, worse than a coin flip.

Same model, same distance column, three very different outcomes. What actually changed in each batch to make one unchanged model behave in three contrasting ways?

=== step === concept
## A Tiny Dispatch Snapshot

Before fitting any model, look at four spring deliveries from Harborline Parcel. Each row records one route distance (`dist_km`) and whether the parcel arrived late (`late`, where `1` means late and `0` means on time).

| Parcel | `dist_km` | `late` |
|---|---|---|
| A | 22 | 0 |
| B | 27 | 0 |
| C | 32 | 1 |
| D | 38 | 1 |

Call route distance `X` and the late outcome `Y`. A **distribution** is simply the pattern of values a column takes across a batch of deliveries.

- `P(X)` is the pattern of route distances (short vs long trips).
- `P(Y)` is the overall share of late deliveries (for example, 50% late).
- `P(Y | X)` is the chance a parcel is late once you already know its distance.

When a new batch looks different from training data, one or more of those patterns moved. That mismatch is called **distribution shift**.

=== step === concept
## Simulate Harborline's Spring Batch

Now let us scale up from four parcels to a full spring batch of 2,000 deliveries. First, `set.seed(12)` locks the random draws so everyone gets the exact same spring batch.

Then `rbinom(n, 1, 0.50)` flips one fair coin per parcel (`1` trial each) across `n` deliveries to assign `0` (on time) or `1` (late).

Next, `rnorm()` draws route distances around `27` km (on time) and `33` km (late) with a `5` km standard deviation (`sd = 5`) inside each group. It uses `ifelse(condition, value_if_true, value_if_false)` so `late == 1` gets `33` km and `late == 0` gets `27` km.

Generating `late` first and `dist_km` second is a valid way to build a paired batch of routes and outcomes (we will unpack why either order works in a few slides).

```r
# Simulate Harborline's 2,000-parcel spring batch
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
dist_km <- rnorm(n, mean = ifelse(late == 1, 33, 27), sd = 5)
spring <- data.frame(dist_km = dist_km, late = late)
head(spring, 4)
#>    dist_km late
#> 1 14.39761    0
#> 2 35.57960    1
#> 3 40.90876    1
#> 4 29.45018    0
```

Here, the short `14.4` km trip arrived on time (`0`), the longer `35.6` km and `40.9` km trips ran late (`1`), and the `29.5` km trip sits right near the `30` km midpoint between the `27` km and `33` km centers, where the two groups overlap.

=== step === quiz
## Check: How `ifelse()` Sets Route Centers

In the spring simulation above, `dist_km <- rnorm(n, mean = ifelse(late == 1, 33, 27), sd = 5)` generates route distances for all 2,000 parcels. What average distance does it target when a parcel has `late == 1`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. When late == 1 is TRUE, ifelse() picks the first value (33 km); when it is FALSE (on time), it picks 27 km.", "no":"Read ifelse(condition, value_if_true, value_if_false) from left to right."}
- 5 km, the within-group spread.
- 27 km, the center for on-time deliveries.
- 33 km, the center for late deliveries.
::hint In `ifelse(late == 1, 33, 27)`, the second argument is used when `late == 1` is TRUE.

=== step === concept
## Summarize Harborline's Spring Batch

Now check the summary numbers for that exact `spring` batch (rebuilt fresh because each code block runs on its own). Below, `sd()` computes standard deviation (spread around the mean), `mean(late)` averages `0`/`1` outcomes to get the late share, and `round(..., 2)` keeps two decimal places.

```r
# Rebuild and summarize Harborline's 2,000-parcel spring batch
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
dist_km <- rnorm(n, mean = ifelse(late == 1, 33, 27), sd = 5)
spring <- data.frame(dist_km = dist_km, late = late)
round(c(mean_km = mean(dist_km), sd_km = sd(dist_km),
        km_ontime = mean(dist_km[late == 0]),
        km_late = mean(dist_km[late == 1]), actual = mean(late)), 2)
#>   mean_km     sd_km km_ontime   km_late    actual 
#>     30.01      6.00     26.92     33.20      0.49 
```

Spring routes average `30.01` km with a combined spread of `6.00` km. That overall spread is wider than the `5` km spread inside each group because the on-time and late centers sit `6` km apart (`27` vs `33` km). On-time trips average `26.92` km, late trips average `33.20` km, and `0.49` (49%) of the batch arrives late.

=== step === concept
## Fit the Spring Logistic Baseline

Next, rebuild `spring` (since each code block starts fresh) and fit one simple logistic model with `glm(..., family = binomial)` to predict late chance from `dist_km`. Then `predict(..., type = "response")` turns each row into a predicted probability between `0` and `1`.

To score accuracy at the `0.5` cutoff, `p_spring >= 0.5` produces `TRUE` (predicted late) or `FALSE` (predicted on time). Comparing that against `spring$late` (where `TRUE` matches `1` and `FALSE` matches `0`) gives a logical match for every parcel, and `mean()` counts `TRUE` as `1` and `FALSE` as `0` to return the exact fraction correct.

```r
# Rebuild spring and fit Harborline's logistic dispatch model
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)
p_spring <- predict(fit, newdata = spring, type = "response")
round(c(actual = mean(spring$late), pred = mean(p_spring),
        acc = mean((p_spring >= 0.5) == spring$late)), 2)
#> actual   pred    acc 
#>   0.49   0.49   0.72 
```

Overall, `0.49` of spring deliveries arrive late, and the model's average prediction matches at `0.49`. Calling `p_spring >= 0.5` late gets `0.72` (72%) right.

=== step === quiz
## Check: What the Spring Model Predicts

In Harborline's spring batch, on-time parcels average 27 km and late parcels average 33 km, with a 50/50 overall split. Right at the 30 km midpoint, what probability does `fit` predict?

::predict {"correct":2, "gate":true, "code":"round(predict(fit, data.frame(dist_km = 30), type = \"response\"), 2)", "ok":"Right. At 30 km, halfway between the 27 km and 33 km averages, the predicted late chance sits right at 0.49 (essentially a 50/50 toss-up).", "no":"Look at where 30 km sits between 27 km (on-time average) and 33 km (late average). It is dead center between the two groups."}
- 0.22
- 0.49
- 0.76
::hint Compare 30 km to the on-time mean (27 km) and the late mean (33 km) in the 50/50 spring batch.

=== step === concept
## Two Ways to Split a Joint Pattern

To see which part of a batch moved, we write `P(X, Y)`: the chance of seeing a specific distance and outcome together.

Suppose out of `100` spring parcels, `10` sit near `33 km`, `7` of those `10` arrive late, and `49` parcels arrive late overall. You can count those `7` late `33 km` parcels in two exact ways:

- **Input-first** (`P(X) * P(Y | X)`): `(10 / 100) * (7 / 10) = 7 / 100`. Start with route distance frequency `P(X)`, then multiply by the late chance at that distance `P(Y | X)`.
- **Outcome-first** (`P(Y) * P(X | Y)`): `(49 / 100) * (7 / 49) = 7 / 100`. Start with the overall late share `P(Y)`, then multiply by the distance distribution inside late trips `P(X | Y)`.

Both products give the exact same `7 / 100` joint chance `P(X, Y)` of seeing a `33 km` late parcel.

<img src="www/lesson-diagrams/Kinds-of-Distribution-Shift/two-factorings.svg" alt="Two exact ways to split the joint distribution P(X, Y): input-first into P(X) times P(Y given X), and outcome-first into P(Y) times P(X given Y)." class="lesson-diagram">

=== step === concept
## Reading the Outcome-First Term

::prose-only unpacks the new conditional distribution P(X | Y) using Harborline's spring group averages before stepping into the three fall batches

Look closely at the second term in the outcome-first split: `P(X | Y)`. Instead of asking how risky a distance is, it asks what distances look like *inside* each outcome group.

In Harborline's spring batch, `P(X | Y)` captures two separate route profiles: on-time parcels average `26.92` km, while late parcels average `33.20` km.

Because any shift moves one or more pieces of those two splits, three shift types cover the main real-world cases. Let us meet them one batch at a time.

=== step === concept
## Batch 1: Longer Outer-Suburb Routes

Start with the outer-suburb expansion. Suppose typical routes stretch from about 30 km to 38 km, because Harborline added farther neighborhoods.

Nothing about traffic, vans, or drivers changed. A 35 km trip is still just as likely to run late as a 35 km trip in spring (roughly 3 in 4 times; we will read the exact fitted rate from `fit` next).

| Batch | Typical route `P(X)` | Late chance at 35 km <code>P(Y &#124; X)</code> |
|---|---|---|
| Spring | About 30 km | Same spring rule (unchanged) |
| Outer suburbs | About 38 km | Same spring rule (unchanged) |

That pattern is **covariate shift**: the distribution of the input feature (the **covariate**, here `P(X)`) moves, while the rule `P(Y | X)` stays fixed.

=== step === quiz
## Check: What Moves in Covariate Shift?

Harborline expands into outer suburbs with longer routes (mean rising from 30 km to 38 km), while traffic, vans, and drivers behave the same as in spring. Which probability statement describes **covariate shift**?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Covariate shift moves the input mix P(X) while keeping the delivery-risk rule P(Y | X) fixed.", "no":"Look at what actually changed in the suburb batch: route distances moved from 30 km to 38 km, while a 35 km trip kept the same late chance."}
- The input distance mix `P(X)` stays fixed while the rule `P(Y | X)` flips.
- The input distance mix `P(X)` moves while the rule `P(Y | X)` stays fixed.
- The within-group distance pattern `P(X | Y)` changes while `P(Y)` stays fixed.
::hint Ask whether the outer-suburb expansion changed which routes Harborline drives (`P(X)`), or changed how risky a 35 km drive is (`P(Y | X)`).

=== step === concept
## Read What the Spring Model Learned

Earlier we drew `late` first and `dist_km` second (outcome-first). Because covariate shift moves `P(X)` while keeping `P(Y | X)` fixed, we now simulate input-first (drawing `dist_km` first, then `late` from `dist_km`).

To do that, first inspect the `P(Y | X)` rule `fit` actually learned: its intercept and slope with `coef(fit)`, plus its predicted late chances at `25` km and `35` km.

```r
# Inspect the fitted spring slope, intercept, and 25 km / 35 km predictions
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50); dist_km <- rnorm(n, ifelse(late == 1, 33, 27), 5)
spring <- data.frame(dist_km = dist_km, late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

round(coef(fit), 3)
#> (Intercept)     dist_km 
#>      -7.296       0.242 
round(predict(fit, newdata = data.frame(dist_km = 25), type = "response"), 2)
#>    1 
#> 0.22 
round(predict(fit, newdata = data.frame(dist_km = 35), type = "response"), 2)
#>    1 
#> 0.76 
```

At `25` km, the fitted model predicts a `0.22` late chance; at `35` km, it predicts `0.76` (confirming that roughly 3-in-4 spring rate; we decode `-7.296` and `0.242` on the next slide).

=== step === concept
## What coef(fit) Means: The Log-Odds Scale

::prose-only explains the log-odds scale for the two fitted numbers -7.296 and 0.242 before converting log-odds into probabilities on the next step

Those two numbers printed by `coef(fit)` (`-7.296` for the intercept and `0.242` for the `dist_km` slope) are not probabilities yet.

A logistic regression works on the **log-odds** scale: a straight-line score where `0` means a 50/50 toss-up, negative values mean under 50% late, and positive values mean over 50% late.

Plug in `30` km to verify: `-7.296 + 0.242 * 30` equals `-0.036`, right beside `0`, which is why the model places its 50/50 midpoint right around `30` km.

=== step === quiz
## Check: Reading a Log-Odds Score

On Harborline's fitted spring model, a `25` km route has a log-odds score near `-1.2` and a `35` km route has a log-odds score near `+1.2`. What does a **positive** log-odds score tell you about the late chance?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. A log-odds score of 0 is a 50/50 split, negative values sit below 50% late, and positive values sit above 50% late.", "no":"Recall how the log-odds scale is anchored: 0 means 50/50, negative means under 50%, and positive means over 50%."}
- The route has a 0% chance of arriving late.
- The route is less than 50% likely to arrive late.
- The route is more than 50% likely to arrive late.
::hint Check the anchor point: a log-odds score of `0` corresponds to a 50/50 toss-up.

=== step === concept
## Turning Log-Odds Into Late Chances

To reuse that spring line cleanly in our simulations (giving us one simple true rule we can either keep fixed or flip in sign), center it at the `30` km midpoint with a rounded slope of `0.24`: `0.24 * (dist_km - 30)`.

Expanding that expression gives `-7.20 + 0.24 * dist_km`, which matches our fitted intercept (`-7.296`) and slope (`0.242`) closely.

In base R, `plogis()` turns any log-odds score into an **S-curve** probability between `0` and `1` (flattening near `0` and `1` at the ends), the exact curve shape `glm(..., family = binomial)` fits:

| `dist_km` | `0.24 * (dist_km - 30)` | `plogis(...)` late chance |
|---|---|---|
| 15 km | -3.6 | 0.03 |
| 25 km | -1.2 | 0.23 |
| 30 km | 0.0 | 0.50 |
| 35 km | 1.2 | 0.77 |
| 45 km | 3.6 | 0.97 |

Using the rounded slope `0.24` centered at `30` km gives `0.77` at `35` km (and `0.23` at `25` km), while the fitted spring `glm()` gave `0.76` (and `0.22`), just a tiny sample-fit rounding difference.

=== step === concept
## Simulating Covariate Shift in Base R

Now run the outer-suburb batch through our untouched spring `fit` model. Notice `set.seed(21)` keeps this batch repeatable while we draw `x_cov` first (mean `38` km) and `y_cov` second, input-first, matching `P(X) * P(Y | X)`.

Unlike the spring simulation's single `0.50` coin flip, passing a vector of 2,000 probabilities into `rbinom()` flips one weighted coin per parcel using that route's own late chance.

```r
# Fit spring model, then test on longer suburb routes (covariate shift)
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50); dist_km <- rnorm(n, ifelse(late == 1, 33, 27), 5)
spring <- data.frame(dist_km = dist_km, late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(21)
x_cov <- rnorm(n, mean = 38, sd = 5)
y_cov <- rbinom(n, 1, plogis(0.24 * (x_cov - 30)))
p_cov <- predict(fit, data.frame(dist_km = x_cov), type = "response")
near_35 <- y_cov[x_cov >= 34 & x_cov <= 36]
round(c(mean_km = mean(x_cov), actual = mean(y_cov),
        pred = mean(p_cov), acc = mean((p_cov >= 0.5) == y_cov),
        actual_35km = mean(near_35)), 2)
#>     mean_km      actual        pred         acc actual_35km 
#>       38.24        0.82        0.82        0.83        0.76 
```

The average route jumped to `38.24` km, and the true late rate jumped to `0.82`, yet `fit` predicted `0.82` right on the nose. For trips near 35 km (`actual_35km`), `0.76` ran late, matching the spring prediction (`0.76`).

Even better, accuracy rose from `0.72` to `0.83` (we will unpack why next). Separately, because our model is **well-specified** (its S-curve matches the true straight-line log-odds shape), covariate shift keeps its predicted probabilities accurate at every distance.

=== step === quiz
## Check: Why Did Suburb Accuracy Rise?

In the covariate-shift simulation, the spring model scored `0.72` on spring routes (mean `30.01` km) and `0.83` on outer-suburb routes (mean `38.24` km). Why did accuracy go up even though we never retrained `fit`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Yes. Trips near 38 km sit far from the noisy 30 km toss-up zone, so the late outcome of a parcel is simply easier to call.", "no":"Remember the model and the unchanged spring rule did not change at all. Ask which distances are easier to classify: near 30 km or near 38 km?"}
- The model automatically refitted itself on the new suburb batch inside `predict()`.
- The true relationship `P(Y | X)` became weaker on longer trips.
- More routes landed near 38 km, far from the uncertain 30 km toss-up mark, so outcomes were easier to predict.
::hint Near 30 km the late chance is about 0.50 (a coin flip), while near 38 km it is much closer to 1.

=== step === concept
## Batch 2: A Late-Heavy Review Queue

Now look at Harborline's second batch: a claims-review queue filled with **80%** late parcels and only **20%** on-time parcels (compared with 49% late in spring).

Look closely at the two groups separately. In spring, on-time routes averaged about `27` km (`26.92`) and late routes averaged about `33` km (`33.20`). In the review queue, each outcome group still has those exact same typical distances:

| Batch | Overall late share `P(Y)` | On-time avg `dist_km` | Late avg `dist_km` |
|---|---|---|---|
| Spring | About 50% (0.49) | About 27 km | About 33 km |
| Review queue | About 80% (0.80) | About 27 km | About 33 km |

That pattern is **label shift**: the outcome base rate `P(Y)` moves, while the distance patterns inside each outcome group `P(X | Y)` stay fixed.

=== step === concept
## Why Label Shift Raises Risk at 30 km

::prose-only works through a 100-parcel count showing why shifting P(Y) raises the late chance at 30 km even when P(X | Y) holds fixed

To see why shifting `P(Y)` while holding `P(X | Y)` fixed changes risk at `30` km, count 100 parcels where `10%` of on-time routes and `10%` of late routes land near `30` km.

In a 50/50 spring batch, that puts `5` on-time and `5` late parcels near `30` km (`50%` late). In an 80/20 review queue, those same `10%` shares put `2` on-time and `8` late parcels near `30` km (`80%` late).

Because 8 in 10 incoming parcels are already late, even a neutral `30` km parcel is now much more likely to be late than it was in a 50/50 week. A model trained on 50/50 spring data will systematically underpredict how often parcels arrive late.

=== step === concept
## Simulating Label Shift in Base R

Let us simulate that 80%-late review queue with `set.seed(31)` and run our untouched spring `fit` model on it. Notice we draw `y_lab` first and `x_lab` second, matching the outcome-first split `P(Y) * P(X | Y)`.

```r
# Fit spring model, then test on an 80% late review queue (label shift)
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50); dist_km <- rnorm(n, ifelse(late == 1, 33, 27), 5)
spring <- data.frame(dist_km = dist_km, late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(31)
y_lab <- rbinom(n, 1, 0.80)
x_lab <- rnorm(n, mean = ifelse(y_lab == 1, 33, 27), sd = 5)
p_lab <- predict(fit, data.frame(dist_km = x_lab), type = "response")
round(c(km_ontime = mean(x_lab[y_lab == 0]),
        km_late = mean(x_lab[y_lab == 1]),
        actual = mean(y_lab), pred = mean(p_lab),
        acc = mean((p_lab >= 0.5) == y_lab)), 2)
#> km_ontime   km_late    actual      pred       acc 
#>     26.78     33.06      0.80      0.57      0.72 
```

The group averages (`26.78` and `33.06` km, vs `26.92` and `33.20` km in spring) barely budged, confirming `P(X | Y)` held steady. Yet the actual late rate hit `0.80` while `fit` predicted only `0.57` on average.

Notice **calibration** broke: the model's predicted probabilities are far too low. Even though accuracy reads `0.72`, a dumb rule that guesses "late" for every parcel would score `0.80` on this batch.

=== step === quiz
## Check: Reading the Label-Shift Gap

In the previous review-queue simulation, the actual late share is `0.80` (80%) and the spring model's average predicted late probability is `0.57` (57%).

::slider-guess {"gate":true, "min":0, "max":50, "step":1, "start":10, "answer":23, "tol":2, "label":"By how many percentage points does the spring model undercount the true late rate?", "unit":" pp", "ok":"Spot on. 80% minus 57% is a 23 percentage-point undercount (calibration drift caused by label shift).", "no":"Subtract the predicted late percentage (57%) from the actual late percentage (80%)."}
::hint Take the difference: `80 - 57`.

=== step === concept
## Batch 3: When Downtown Rules Flip

Now inspect the third batch. A new outer highway bypass speeds up long trips, while downtown construction stalls short city routes.

On the surface, every high-level summary in this downtown batch looks totally calm. Average distance stays near `30` km (spread about `6` km), and overall late share stays near half.

Look inside individual distances, though, and the story flips upside down:

| Route slice | Spring model predicts | Downtown actual late rate |
|---|---|---|
| 24 to 26 km (short) | About 22% | About 80% |
| 34 to 36 km (long) | About 76% | About 25% |

That pattern is **concept shift**: the relationship `P(Y | X)` itself changed, even when `P(X)` and `P(Y)` barely moved.

=== step === concept
## Matching Spring's Spread Before Flipping the Rule

::prose-only explains how squared spread (variance) combines within-group and between-group variation to pick sd = sqrt(34) before the concept-shift simulation

To prove that concept shift can break a model even when inputs look identical to spring, our downtown simulation needs route distances centered at `30` km with the same `~6` km overall spread as spring.

Why was spring's overall spread wider than the `5` km spread inside each group? Think in terms of **variance**, which is simply squared standard deviation (`sd^2`). Independent sources of variation add as variances (not raw standard deviations).

Inside each outcome group, distances vary with variance `5^2 = 25`. Meanwhile, half of spring sits `3` km below `30` (`27` km) and half sits `3` km above (`33` km), adding an average squared distance of `3^2 = 9`.

Adding both gives total variance `25 + 9 = 34`, so taking the square root gives `sd = sqrt(34)` (about `5.83` km, matching spring's `6.00` km).

=== step === concept
## Simulating Concept Shift in Base R

Now simulate that downtown batch with `set.seed(41)`, drawing distances around `30` km with `sd = sqrt(34)`. Then put one minus sign inside `plogis(-0.24 * (x_con - 30))` so short trips run late and long trips arrive on time.

```r
# Fit spring model, then test on flipped downtown routes (concept shift)
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50); dist_km <- rnorm(n, ifelse(late == 1, 33, 27), 5)
spring <- data.frame(dist_km = dist_km, late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(41)
x_con <- rnorm(n, mean = 30, sd = sqrt(34))
y_con <- rbinom(n, 1, plogis(-0.24 * (x_con - 30)))
p_con <- predict(fit, data.frame(dist_km = x_con), type = "response")
round(c(mean_km = mean(x_con), sd_km = sd(x_con),
        actual = mean(y_con), pred = mean(p_con),
        acc = mean((p_con >= 0.5) == y_con),
        near_25 = mean(y_con[x_con >= 24 & x_con <= 26]),
        near_35 = mean(y_con[x_con >= 34 & x_con <= 36])), 2)
#> mean_km   sd_km  actual    pred     acc near_25 near_35 
#>   29.95    5.92    0.52    0.49    0.29    0.80    0.25 
```

The input average (`29.95` km), input spread (`5.92` km), actual late rate (`0.52`), and predicted late rate (`0.49`) all look normal. Yet accuracy crashed from `0.72` to `0.29`, far below a coin flip.

Inside fixed distance slices, the rule flipped: near 25 km (`near_25`) `0.80` ran late, and near 35 km (`near_35`) only `0.25` ran late.

That is why concept shift is the most dangerous kind: watching only average inputs or average outcomes misses it completely.

=== step === quiz
## Check: Match Each Shift to What Moved

Pair each of the three distribution shifts with the exact probability change that defines it.

::match {"gate":true, "prompt":"Match each shift name to its definition.", "pairs":[["Covariate shift","P(X) moves while P(Y | X) stays fixed"],["Label shift","P(Y) moves while P(X | Y) stays fixed"],["Concept shift","P(Y | X) moves directly, even if P(X) holds"]], "ok":"Clean match. Keeping the input-first and outcome-first splits straight makes every shift easy to name.", "no":"Check whether the inputs X, the class base rate Y, or the rule linking X to Y is the piece that changed."}
::hint Recall the two splits: covariate and concept shift use `P(X)` and `P(Y | X)`, while label shift uses `P(Y)` and `P(X | Y)`.

=== step === concept
## All Three Shifts Side by Side

Putting Harborline's three fall batches next to each other makes the visual contrast immediate. Notice which solid spring shape stays put and which dashed curve or bar moves.

<img src="www/lesson-diagrams/Kinds-of-Distribution-Shift/three-shifts-panel.svg" alt="Three-panel comparison of covariate shift, label shift, and concept shift on Harborline Parcel deliveries." class="lesson-diagram">

| Shift | What moved | What held | Effect on spring `fit` |
|---|---|---|---|
| Covariate shift | `P(X)`: `30.0` to `38.2` km | <code>P(Y &#124; X)</code> | Overall late rate `0.82` vs `0.82` (and `0.76` vs `0.76` near 35 km); acc `0.83` |
| Label shift | `P(Y)`: `0.49` to `0.80` late | <code>P(X &#124; Y)</code> | Underpredicts late rate (`0.57` vs `0.80`); acc `0.72` |
| Concept shift | <code>P(Y &#124; X)</code>: curve flipped | `P(X)` (and `P(Y)` near `0.50`) | Silently broken; accuracy collapses to `0.29` |

=== step === widget
## Compare Batch Accuracy Across All Four Batches

Here are Harborline's four batch accuracies plotted from the exact spring `fit` model: **Spring** (`72%`), **Covariate** (`83%`), **Label** (`72%`), and **Concept** (`29%`).

Click between **bar** and **point**, then press **Run this chart** to render the `ggplot2` version in interactive R. Watch the contrast against the `50%` coin-flip line: accuracy climbs from `72%` to `83%` on Covariate, holds `72%` on Label despite the `23`-point calibration gap (`57%` predicted vs `80%` actual), and collapses to `29%` on Concept.

::widget chart-plotter {"data":[{"x":"Spring","y":72},{"x":"Covariate","y":83},{"x":"Label","y":72},{"x":"Concept","y":29}],"geoms":["bar","point"],"x":"batch","y":"accuracy","code":{"bar":"ggplot(df, aes(factor(batch, levels = batch), accuracy)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 50, linetype = \"dashed\", color = \"#64748b\") +\n  ylim(0, 100) +\n  labs(x = \"Batch\", y = \"Accuracy (%)\")","point":"ggplot(df, aes(factor(batch, levels = batch), accuracy)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  geom_hline(yintercept = 50, linetype = \"dashed\", color = \"#64748b\") +\n  ylim(0, 100) +\n  labs(x = \"Batch\", y = \"Accuracy (%)\")"}}

=== step === quiz
## Check: Complete the Diagnostic Rule

Fill in the three slots to summarize what moves under each kind of distribution shift.

::fill-blank {"gate":true, "prompt":"Under covariate shift ___ moves, under label shift ___ moves, and under concept shift ___ itself changes.", "blanks":["P(X)","P(Y)","P(Y|X)"], "bank":["P(X)","P(Y)","P(Y|X)","P(X|Y)"], "ok":"Exactly right. Covariate shift moves P(X), label shift moves P(Y), and concept shift changes the rule P(Y|X).", "no":"Match each shift to the term that changes: input distances X, overall late share Y, or the rule linking X to Y."}
::hint Covariate = inputs `P(X)`, label = overall outcome share `P(Y)`, concept = rule `P(Y|X)`.

=== step === concept
## Write One Reusable Batch Check in R

To compare batches cleanly without repeating summary code, wrap the four checks inside `function(model, df)`, which defines a small reusable helper that takes any fitted model and delivery table.

```r
# Define a reusable batch check and test it on spring
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

check_batch <- function(model, df) {
  p <- predict(model, newdata = df, type = "response")
  round(c(mean_km = mean(df$dist_km), actual = mean(df$late),
          pred = mean(p), acc = mean((p >= 0.5) == df$late)), 2)
}
check_batch(fit, spring)
#> mean_km  actual    pred     acc 
#>   30.01    0.49    0.49    0.72 
```

Calling `check_batch(fit, spring)` returns our four baseline numbers (`mean_km = 30.01`, `actual = 0.49`, `pred = 0.49`, `acc = 0.72`) in one named vector.

=== step === concept
## Compare All Four Batches in One Table

Now run `check_batch()` on `spring`, `cov`, `lab`, and `con`. Sections `# 1` and `# 2` simply rebuild the spring baseline, helper, and three fall batches from earlier slides (since each code block starts fresh), so only `rbind()` at the bottom is new: it stacks those four named rows into one summary table.

```r
# Compare all four Harborline batches in one summary table
# 1. Baseline and helper
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)
check_batch <- function(model, df) {
  p <- predict(model, newdata = df, type = "response")
  round(c(mean_km = mean(df$dist_km), actual = mean(df$late),
          pred = mean(p), acc = mean((p >= 0.5) == df$late)), 2)
}

# 2. Fall batches
set.seed(21); x_cov <- rnorm(n, 38, 5)
cov <- data.frame(dist_km = x_cov, late = rbinom(n, 1, plogis(0.24 * (x_cov - 30))))
set.seed(31); y_lab <- rbinom(n, 1, 0.80)
lab <- data.frame(dist_km = rnorm(n, ifelse(y_lab == 1, 33, 27), 5), late = y_lab)
set.seed(41); x_con <- rnorm(n, 30, sqrt(34))
con <- data.frame(dist_km = x_con, late = rbinom(n, 1, plogis(-0.24 * (x_con - 30))))

# 3. Summary table
rbind(spring = check_batch(fit, spring), covariate = check_batch(fit, cov),
      label = check_batch(fit, lab), concept = check_batch(fit, con))
#>           mean_km actual pred  acc
#> spring      30.01   0.49 0.49 0.72
#> covariate   38.24   0.82 0.82 0.83
#> label       31.79   0.80 0.57 0.72
#> concept     29.95   0.52 0.49 0.29
```

Reading down the rows tells the whole story at a glance:

- `covariate`: `mean_km` jumped `+8.23` km, `actual` and `pred` both match at `0.82`, and `acc` rose to `0.83`.
- `label`: `actual` (`0.80`) pulls `0.23` ahead of `pred` (`0.57`). Notice `mean_km` nudged `+1.78` km to `31.79` only because `80%` of rows are now late trips (`33` km avg vs `27` km avg: `0.8 * 33 + 0.2 * 27 = 31.8`), not because distances inside either group shifted.
- `concept`: `mean_km`, `actual`, and `pred` all resemble `spring`, yet `acc` collapses to `0.29`.

=== step === tryit
## Practice: Simulate Covariate Shift

Now reproduce the outer-suburb result yourself. Fill the two `____` blanks below to simulate the outer-suburb batch (`x_cov` centered at 38 km) under the **unchanged** spring rule (`slope = 0.24`, midpoint `30` km), then compute accuracy at the `0.5` cutoff.

Use `rbinom()` with `plogis()` for `y_cov`, and use `mean()` to check the fraction of `p_cov` predictions (at cutoff `0.5`) that match `y_cov`. You should see `0.83`.

```r
# Complete the covariate-shift simulation and accuracy check
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(21)
x_cov <- rnorm(n, mean = 38, sd = 5)
y_cov <- ____
p_cov <- predict(fit, data.frame(dist_km = x_cov), type = "response")
acc_cov <- ____
round(acc_cov, 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\by_cov\\b)(?=[\\s\\S]*\\bacc_cov\\b)(?![\\s\\S]*(?:^|\\n)[ \\t]*\\+ )(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_cov[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_cov[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_cov[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*acc_cov[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_cov[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\by_cov\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_cov[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_cov[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?rbinom\\s*[(]\\s*(?:(?:n\\s*=\\s*)?n\\s*,\\s*(?:size\\s*=\\s*)?1L?\\s*,\\s*(?:prob\\s*=\\s*)?(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]|prob\\s*=\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]\\s*,\\s*n\\s*=\\s*n\\s*,\\s*size\\s*=\\s*1L?|prob\\s*=\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]\\s*,\\s*size\\s*=\\s*1L?\\s*,\\s*n\\s*=\\s*n|n\\s*=\\s*n\\s*,\\s*prob\\s*=\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]\\s*,\\s*size\\s*=\\s*1L?|size\\s*=\\s*1L?\\s*,\\s*n\\s*=\\s*n\\s*,\\s*prob\\s*=\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]|size\\s*=\\s*1L?\\s*,\\s*prob\\s*=\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_cov\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_cov|0?\\.24\\s*\\*\\s*x_cov\\s*-\\s*7\\.20*)\\s*[)]\\s*,\\s*n\\s*=\\s*n)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_cov[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*(?:(?:(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_cov(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)])\\s*==\\s*y_cov|y_cov\\s*==\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_cov(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)]))|[(]\\s*(?:(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_cov(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)])\\s*==\\s*y_cov|y_cov\\s*==\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov)\\s*[)]|(?:p_cov\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_cov))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_cov(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)]))\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Clean simulation. Keeping the unchanged spring rule (slope 0.24, midpoint 30 km) while routes shift to 38 km gives accuracy near 0.83.", "no": "Keep the spring rule plogis(0.24 times (x_cov - 30)) for y_cov using the R multiplication operator, then compute acc_cov as the mean fraction matching y_cov at the 0.5 cutoff."}
::hint For `y_cov`, draw `n` binary outcomes of size `1` with probability `plogis(0.24 * (x_cov - 30))`.
::hint For `acc_cov`, take the `mean()` of `(p_cov >= 0.5) == y_cov`.
::solution
```r
# Complete the covariate-shift simulation and accuracy check
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(21)
x_cov <- rnorm(n, mean = 38, sd = 5)
y_cov <- rbinom(n, 1, plogis(0.24 * (x_cov - 30)))
p_cov <- predict(fit, data.frame(dist_km = x_cov), type = "response")
acc_cov <- mean((p_cov >= 0.5) == y_cov)
round(acc_cov, 2)
```

=== step === quiz
## Check: Which Statements Hold Across Shifts?

Select **every** statement that is true when Harborline runs its spring `fit` model on the three fall batches.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Right on all three. A flat input average never rules out concept shift.", "no":"Re-check each statement against the summary table: covariate keeps P(Y|X), label keeps P(X|Y) while skewing predicted rates, and concept breaks accuracy even with mean_km near 30."}
- Under covariate shift, conditional probabilities remain accurate for a well-specified model.
- Under concept shift, accuracy can collapse even when `mean(dist_km)` and `mean(late)` barely change.
- Seeing `mean(dist_km)` stay near 30 km proves no distribution shift occurred.
- Under label shift, the within-group distance profiles `P(X | Y)` stay fixed while on Harborline's 80%-late queue, the predicted late rate falls behind reality.
::hint Remember the downtown concept-shift batch: `mean_km` stayed `29.95` and `actual` stayed `0.52`, yet accuracy plunged to `0.29`.

=== step === concept
## What Each Shift Calls For

Once you know which probability pattern moved, your next decision follows directly. You do not treat all three shifts the same way:

| Shift | What to inspect first | High-level response |
|---|---|---|
| Covariate shift (`P(X)`) | Check whether routes moved outside distances the model saw reliably | Keep the model if it is well-specified and accurate across new distances; watch predictions past the training range |
| Label shift (`P(Y)`) | Compare average predicted rate against the true incoming class share | Recalibrate the baseline or decision cutoff for the new class mix |
| Concept shift (<code>P(Y &#124; X)</code>) | Check accuracy and actual late rates inside fixed distance slices | Collect fresh labeled outcomes and refit the model rule |

Notice that only the last two rows require changing the model or its cutoff. Treating a label-shift base-rate jump like a broken rule wastes effort, while ignoring a concept shift leaves bad predictions running silently.

=== step === tryit
## Practice: Simulate Concept Shift

Before putting all the triage steps in order, prove that silent concept-shift collapse yourself by completing the downtown simulation.

Fill the two `____` blanks below to simulate the downtown batch (`x_con` kept centered at `30` km with spread `sqrt(34)`), where the rule **flips sign** (`-0.24` instead of `0.24`), and compute `acc_con`.

Use `rbinom()` with `plogis()` for `y_con`, and use `mean()` to check the fraction of `p_con` predictions (at cutoff `0.5`) that match `y_con`. Notice the accuracy drop to `0.29` even on unchanged input distances.

```r
# Complete the concept-shift simulation and accuracy check
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(41)
x_con <- rnorm(n, mean = 30, sd = sqrt(34))
y_con <- ____
p_con <- predict(fit, data.frame(dist_km = x_con), type = "response")
acc_con <- ____
round(acc_con, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\by_con\\b)(?=[\\s\\S]*\\bacc_con\\b)(?![\\s\\S]*(?:^|\\n)[ \\t]*\\+ )(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_con[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_con[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_con[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*acc_con[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_con[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\by_con\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_con[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_con[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?rbinom\\s*[(]\\s*(?:(?:n\\s*=\\s*)?n\\s*,\\s*(?:size\\s*=\\s*)?1L?\\s*,\\s*(?:prob\\s*=\\s*)?(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])|prob\\s*=\\s*(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])\\s*,\\s*n\\s*=\\s*n\\s*,\\s*size\\s*=\\s*1L?|prob\\s*=\\s*(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])\\s*,\\s*size\\s*=\\s*1L?\\s*,\\s*n\\s*=\\s*n|n\\s*=\\s*n\\s*,\\s*prob\\s*=\\s*(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])\\s*,\\s*size\\s*=\\s*1L?|size\\s*=\\s*1L?\\s*,\\s*n\\s*=\\s*n\\s*,\\s*prob\\s*=\\s*(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])|size\\s*=\\s*1L?\\s*,\\s*prob\\s*=\\s*(?:(?:stats::)?plogis\\s*[(]\\s*(?:-\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|0?\\.24\\s*\\*\\s*[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*(?:-\\s*0?\\.24|[(]\\s*-\\s*0?\\.24\\s*[)])|-\\s*[(]\\s*0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*[)]|[(]\\s*-\\s*0?\\.24\\s*[)]\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*30(?:\\.0+)?\\s*-\\s*x_con\\s*[)]\\s*\\*\\s*0?\\.24|7\\.20*\\s*-\\s*0?\\.24\\s*\\*\\s*x_con|-\\s*0?\\.24\\s*\\*\\s*x_con\\s*\\+\\s*7\\.20*)\\s*[)]|1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]|[(]\\s*1L?\\s*-\\s*(?:stats::)?plogis\\s*[(]\\s*(?:0?\\.24\\s*\\*\\s*[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]|[(]\\s*x_con\\s*-\\s*30(?:\\.0+)?\\s*[)]\\s*\\*\\s*0?\\.24|-\\s*7\\.20*\\s*\\+\\s*0?\\.24\\s*\\*\\s*x_con|0?\\.24\\s*\\*\\s*x_con\\s*-\\s*7\\.20*)\\s*[)]\\s*[)])\\s*,\\s*n\\s*=\\s*n)\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*acc_con[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean\\s*[(]\\s*(?:(?:(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con)\\s*[)]|(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_con(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)])\\s*==\\s*y_con|y_con\\s*==\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con)\\s*[)]|(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_con(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)]))|[(]\\s*(?:(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con)\\s*[)]|(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_con(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)])\\s*==\\s*y_con|y_con\\s*==\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:base::)?as\\.(?:integer|numeric)\\s*[(]\\s*(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con)\\s*[)]|(?:p_con\\s*>=?\\s*0?\\.50?|0?\\.50?\\s*<=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?1L?\\s*,\\s*(?:no\\s*=\\s*)?0L?\\s*[)]|(?:base::)?ifelse\\s*[(]\\s*(?:test\\s*=\\s*)?(?:[(]\\s*(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con)\\s*[)]|(?:p_con\\s*<=?\\s*0?\\.50?|0?\\.50?\\s*>=?\\s*p_con))\\s*,\\s*(?:yes\\s*=\\s*)?0L?\\s*,\\s*(?:no\\s*=\\s*)?1L?\\s*[)]|(?:base::)?round\\s*[(]\\s*(?:x\\s*=\\s*)?p_con(?:\\s*,\\s*(?:digits\\s*=\\s*)?0L?)?\\s*[)]))\\s*[)])(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Exactly right. Flipping the sign to slope -0.24 around 30 km drops accuracy to 0.29 even though the route distances stayed centered at 30 km.","no":"Use the reversed spring rule plogis(-0.24 times (x_con - 30)) for y_con using the R multiplication operator, then compute acc_con as the mean fraction matching y_con at the 0.5 cutoff."}
::hint Flip the sign in the spring rule: use `plogis(-0.24 * (x_con - 30))` inside `rbinom(n, 1, ...)`.
::hint Compute `acc_con` as `mean((p_con >= 0.5) == y_con)`.
::solution
```r
# Complete the concept-shift simulation and accuracy check
set.seed(12); n <- 2000
late <- rbinom(n, 1, 0.50)
spring <- data.frame(dist_km = rnorm(n, ifelse(late == 1, 33, 27), 5), late = late)
fit <- glm(late ~ dist_km, data = spring, family = binomial)

set.seed(41)
x_con <- rnorm(n, mean = 30, sd = sqrt(34))
y_con <- rbinom(n, 1, plogis(-0.24 * (x_con - 30)))
p_con <- predict(fit, data.frame(dist_km = x_con), type = "response")
acc_con <- mean((p_con >= 0.5) == y_con)
round(acc_con, 2)
```

=== step === quiz
## Check: Order Your Triage Steps

Put Harborline's four inspection steps in logical order when a new delivery batch arrives, starting from the easiest input check and ending with the modeling decision.

::reorder {"gate":true, "prompt":"Drag the four batch-triage steps into order from zero-label input check, to overall outcome summary, to sliced outcome check, to action decision.", "ok":"Solid workflow. Check inputs, check overall rate calibration, check conditional accuracy inside fixed slices, then act on the shift type you found.", "no":"Start with what needs zero labels (P(X)), move to overall rate (P(Y)), inspect accuracy at fixed distances (P(Y | X)), and end with the response decision."}
- Compare the new batch's input distance mean and spread to spring (`P(X)`).
- Compare the actual late rate against the model's average predicted late rate (`P(Y)`).
- Check accuracy and late rates inside fixed distance slices like 24 to 26 km and 34 to 36 km (`P(Y | X)`).
- Choose whether to keep the model, recalibrate the baseline, or collect fresh labels and refit.
::hint Inputs need no labels, so `P(X)` always comes first, and the action decision always comes last.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Moreno-Torres, J. G., Raeder, T., Alaiz-Rodriguez, R., Chawla, N. V., and Herrera, F. (2012). [A unifying view on dataset shift in classification](https://doi.org/10.1016/j.patcog.2011.06.019), *Pattern Recognition*, 45(1), 521 to 530.
- Lipton, Z. C., Wang, Y.-X., and Smola, A. J. (2018). [Detecting and Correcting for Label Shift with Black Box Predictors](https://arxiv.org/abs/1802.03916), ICML 2018 (arXiv:1802.03916).
- Quinonero-Candela, J., Sugiyama, M., Schwaighofer, A., and Lawrence, N. D. (Eds.). (2009). [Dataset Shift in Machine Learning](https://mitpress.mit.edu/9780262170055/dataset-shift-in-machine-learning/), MIT Press.
- R Core Team. [stats::glm documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html) and [stats::plogis (Logistic) documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Logistic.html), R Manual.

=== step === complete
## You Can Now Diagnose All Three Shifts

You can now tell covariate shift (`P(X)`), label shift (`P(Y)`), and concept shift (`P(Y | X)`) apart by naming which probability distribution moved and what stays fixed.

You also simulated all three on Harborline's base R dispatch model. That verified why covariate shift keeps predictions accurate (overall late rate `0.82` vs `0.82`, and `0.76` vs `0.76` near 35 km; accuracy `0.83`), label shift undercounts the late rate (`0.57` vs `0.80`), and concept shift crashes accuracy (`0.29`) even on unchanged input distances.

Next in Lesson 2, *Detecting Distribution Shift*, you will replace eyeball comparisons with formal drift-detection checks that flag shifts automatically before performance falls off a cliff.
