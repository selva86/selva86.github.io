---
title: "tidymodels Lesson 1: Preprocess with recipes"
description: "Prevent preprocessing data leakage in R by declaring, estimating strictly on training rows, and applying frozen rules to unseen test rows."
catalog_blurb: "Clean raw data without leakage using a reusable preprocessing blueprint."
post_type: LESSON
curriculum_id: "6.50.1"
course_id: "ds-tidymodels"
course_title: "Modeling with tidymodels"
course_lesson: "1"
course_total: "7"
course_landing: "R-tidymodels-Course.html"
course_prev: ""
course_next: "Define-Models-with-parsnip.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "16"
---

=== step === cover
## Preprocess with recipes

<img src="www/lesson-scenes/Preprocess-with-recipes.webp" alt="A drafting caliper and dashed vertical divider gate separate two small rental crates and a dashed missing slot on the left from an oversized amber crate on the right that tilts the measuring bar out of level." class="lesson-scene-img">

A regional tool-rental depot rents heavy excavators, lifts, and generators to contractors. Before approving a booking, the depot manager wants to flag rentals likely to trigger a security-deposit claim.

In past bookings, `fleet_value` spans `$30k` to `$170k`, `late_returns` runs `0` to `12` (one missing), and `plan_tier` holds text like `"basic"` or `"pro"`. Averaging before splitting off future rentals lets one unseen `$340k` test booking pull the average from `$100k` to `$140k`, flipping a `$110k` past rental from above to below average.

How do you clean messy raw data so unseen future rentals are transformed fairly, without leaking test information back into training?

=== step === concept
## Meet the Five Training Rentals

Start with a tiny training log of five past contractor rentals. The outcome column `claim` records whether the depot kept part of the security deposit (`"yes"` or `"no"`). Equipment value `fleet_value` is stored in thousands of dollars (`$k`).

| Row | fleet_value ($k) | jobs_completed | late_returns | plan_tier | claim |
|---|---:|---:|---:|---|---|
| C1 | 30 | 11 | 0 | basic | no |
| C2 | 90 | 3 | 1 | pro | yes |
| C3 | 100 | 17 | NA | basic | no |
| C4 | 110 | 9 | 3 | fleet | no |
| C5 | 170 | 10 | 12 | pro | yes |

Run the code below to store those five training rows inside a data frame named `train` and print it.

```r
# Build the five historical tool-rental training rows
train <- data.frame(
  fleet_value = c(30, 90, 100, 110, 170),
  jobs_completed = c(11, 3, 17, 9, 10),
  late_returns = c(0, 1, NA, 3, 12),
  plan_tier = c("basic", "pro", "basic", "fleet", "pro"),
  claim = c("no", "yes", "no", "no", "yes")
)
print(train)
#>   fleet_value jobs_completed late_returns plan_tier claim
#> 1          30             11            0     basic    no
#> 2          90              3            1       pro   yes
#> 3         100             17           NA     basic    no
#> 4         110              9            3     fleet    no
#> 5         170             10           12       pro   yes
```

The printed table matches all five past rentals. Notice row 3 has `NA` for `late_returns`, `fleet_value` reaches `170`, and `plan_tier` holds text labels.

=== step === concept
## Three Blockers Inside Raw Columns

Most modeling algorithms expect clean, complete, comparable numbers. Three specific problems in `train` block that directly:

| Raw blocker | Example inside train | Why it causes trouble |
|---|---|---|
| **Missing value** | Row 3 has `late_returns = NA` | Many models fail on `NA` or silently drop the whole row |
| **Mismatched scales** | `fleet_value` spans 30 to 170 (spread 140), while `jobs_completed` spans 3 to 17 (spread 14) and recorded `late_returns` span 0 to 12 | Models comparing raw numbers treat +$10k in fleet value and +10 late returns as the same 10-unit jump, even though 10 late returns is huge while $10k of equipment value is small |
| **Text categories** | `plan_tier` holds `"basic"`, `"pro"`, `"fleet"` | Equation-based models cannot multiply text words by numeric weights |

Notice the outcome column `claim` stays untouched here. You only transform the **predictor columns** used as inputs to a model.

=== step === quiz
## Spot What Breaks a Model First

Select every raw-data blocker that actually appears inside the five-row training table.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right. All three predictor blockers sit inside train: NA in late_returns, a 10x gap in numeric spread between fleet_value and jobs_completed, and text labels in plan_tier.", "no":"Check each predictor column in train. The missing entry, numeric spread gap, and text plan labels are all real blockers; having multiple rows in claim is just normal training data."}
- A missing `NA` value inside `late_returns`
- Very different numeric spreads between `fleet_value` (30 to 170) and `jobs_completed` (3 to 17)
- Text labels (`"basic"`, `"pro"`, `"fleet"`) inside `plan_tier`
- The outcome column `claim` having more than one row
::hint Compare the numeric spread of `fleet_value` against `jobs_completed` and inspect row 3 of `late_returns`.
::hint Remember the outcome column `claim` is supposed to hold multiple observed outcomes across rows.

=== step === concept
## Filling Missing Values with the Median

Start with the missing `late_returns` value in row 3. Look at the four recorded values: `0, 1, 3, 12`. Replacing a missing entry with a fill value computed from the data is called **imputation**.

One chronically late contractor (`12`) pulls the mean up to `4`, while the **median** (the middle value between `1` and `3`) stays at `2`.

Run the code below to compare both summaries and replace `NA` with the median. `na.rm = TRUE` tells R to remove missing values before calculating.

```r
# Compare mean vs median on training late returns and fill the NA
late_returns <- c(0, 1, NA, 3, 12)
late_mean <- mean(late_returns, na.rm = TRUE)
late_med <- median(late_returns, na.rm = TRUE)
late_filled <- ifelse(is.na(late_returns), late_med, late_returns)
c(mean = late_mean, median = late_med)
late_filled
#>   mean median 
#>      4      2 
#> [1]  0  1  2  3 12
```

The first line confirms `mean = 4` versus `median = 2`. The second line shows row 3 filled with `2` while the four observed counts stay unchanged.

=== step === quiz
## Predict the Training Fill Value

Suppose a different depot logs five training rentals for `late_returns`. What value does this expression return?

::predict {"correct":2, "gate":true, "code":"late_log <- c(0, 2, NA, 4, 26)\nmedian(late_log, na.rm = TRUE)", "ok":"Exact match. Ignoring NA leaves 0, 2, 4, 26, and the middle value between 2 and 4 is 3, even though the outlier 26 pulls the mean up to 8.", "no":"Sort the four non-missing numbers (0, 2, 4, 26) and average the middle two. Because na.rm = TRUE is set, R skips the NA."}
- 2
- 3
- 8
- NA
::hint Drop the `NA` first because `na.rm = TRUE` is supplied.
::hint For four sorted numbers `0, 2, 4, 26`, the median averages the 2nd and 3rd values, not all four.

=== step === concept
## Putting Numeric Columns on One Scale

Next, fix the scale mismatch between `fleet_value` (`30` to `170` `$k`) and `jobs_completed` (`3` to `17` jobs).

Look at two rows on `train`: `C1` has `fleet_value = 30`, `70` below mean `100` (`-1.4` SDs when SD is `50`). `C2` has `jobs_completed = 3`, `7` below mean `10` (also `-1.4` SDs when SD is `5`).

**Standardizing** (also called z-scoring) puts every column on that shared yardstick by shifting its average to `0` and dividing by its sample standard deviation (`sd`):

`z = (value - train_mean) / train_sd`

Run the code below to standardize both columns and confirm the new mean and SD. R applies that subtraction and division to every value in the vector at once. Once `late_returns` has its `NA` filled, it gets standardized the exact same way.

```r
# Standardize fleet_value and jobs_completed using training mean and SD
fleet_value <- c(30, 90, 100, 110, 170)
jobs_completed <- c(11, 3, 17, 9, 10)
fleet_z <- (fleet_value - mean(fleet_value)) / sd(fleet_value)
jobs_z <- (jobs_completed - mean(jobs_completed)) / sd(jobs_completed)
data.frame(fleet_value, fleet_z, jobs_completed, jobs_z)
c(fleet_z_mean = mean(fleet_z), fleet_z_sd = sd(fleet_z))
#>   fleet_value fleet_z jobs_completed jobs_z
#> 1          30    -1.4             11    0.2
#> 2          90    -0.2              3   -1.4
#> 3         100     0.0             17    1.4
#> 4         110     0.2              9   -0.2
#> 5         170     1.4             10    0.0
#> fleet_z_mean   fleet_z_sd 
#>            0            1
```

Both columns now share the exact same yardstick from `-1.4` to `+1.4`, with mean `0` and SD `1`. A value of `0.0` sits right on the training average; `+1.4` sits 1.4 typical spreads above it.

=== step === concept
## Turning Text Tiers into 0/1 Columns

Finally, convert the text column `plan_tier` into numbers. Three labels become two `0`/`1` flags: `"basic" -> 0, 0`; `"fleet" -> 1, 0`; `"pro" -> 0, 1`.

That pattern is **dummy encoding** (also called indicator variables). Sort the unique labels alphabetically (`"basic"`, `"fleet"`, `"pro"`), keep `"basic"` as the baseline reference level, and build `plan_tier_fleet` and `plan_tier_pro`. You do not need a third column, because when both flags are `0`, the row must be `"basic"`.

Run the code below. `as.integer()` converts each `TRUE`/`FALSE` check into `1` or `0`.

```r
# Encode plan_tier into two 0/1 indicator columns ("basic" is baseline)
plan_tier <- c("basic", "pro", "basic", "fleet", "pro")
plan_tier_fleet <- as.integer(plan_tier == "fleet")
plan_tier_pro <- as.integer(plan_tier == "pro")
data.frame(plan_tier, plan_tier_fleet, plan_tier_pro)
#>   plan_tier plan_tier_fleet plan_tier_pro
#> 1     basic               0             0
#> 2       pro               0             1
#> 3     basic               0             0
#> 4     fleet               1             0
#> 5       pro               0             1
```

Rows 1 and 3 (`"basic"`) show `0` in both new columns. Row 4 (`"fleet"`) sets `plan_tier_fleet` to `1`, and rows 2 and 5 (`"pro"`) set `plan_tier_pro` to `1`.

=== step === tryit
## Build Training Imputation and Dummy Code

Fill in the three blanks so the code learns the training median of `train$late_returns` using `median()` with `na.rm = TRUE`, fills the missing entry into `late_filled` using `ifelse()` and `is.na()`, and builds the `0`/`1` indicator `plan_tier_pro` using `as.integer()`.

```r
# Build the training table
train <- data.frame(
  late_returns = c(0, 1, NA, 3, 12),
  plan_tier = c("basic", "pro", "basic", "fleet", "pro")
)

# 1. Learn the median from training rows only
late_med <- ____

# 2. Fill the missing entry with late_med
late_filled <- ____

# 3. Create the 0/1 indicator for the "pro" tier
plan_tier_pro <- ____
data.frame(late_filled, plan_tier_pro)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____))(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(late_med|late_filled|plan_tier_pro)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*late_med[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?median[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?train\\$late_returns[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?train\\$late_returns)[ \\t]*[)]|[(][ \\t]*(?:stats::)?median[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?train\\$late_returns[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)|na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?train\\$late_returns)[ \\t]*[)][ \\t]*[)])(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n|;)[ \\t]*late_filled[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*train\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*late_med[ \\t]*,[ \\t]*train\\$late_returns|![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*train\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*train\\$late_returns[ \\t]*,[ \\t]*late_med)[ \\t]*[)]|[(][ \\t]*(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*train\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*late_med[ \\t]*,[ \\t]*train\\$late_returns|![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*train\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*train\\$late_returns[ \\t]*,[ \\t]*late_med)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*plan_tier_pro[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?as\\.integer[ \\t]*[(][ \\t]*(?:(?:train\\$plan_tier[ \\t]*==[ \\t]*(?:\"pro\"|\\x27pro\\x27)|(?:\"pro\"|\\x27pro\\x27)[ \\t]*==[ \\t]*train\\$plan_tier)|[(][ \\t]*(?:train\\$plan_tier[ \\t]*==[ \\t]*(?:\"pro\"|\\x27pro\\x27)|(?:\"pro\"|\\x27pro\\x27)[ \\t]*==[ \\t]*train\\$plan_tier)[ \\t]*[)])[ \\t]*[)]|[(][ \\t]*(?:base::)?as\\.integer[ \\t]*[(][ \\t]*(?:(?:train\\$plan_tier[ \\t]*==[ \\t]*(?:\"pro\"|\\x27pro\\x27)|(?:\"pro\"|\\x27pro\\x27)[ \\t]*==[ \\t]*train\\$plan_tier)|[(][ \\t]*(?:train\\$plan_tier[ \\t]*==[ \\t]*(?:\"pro\"|\\x27pro\\x27)|(?:\"pro\"|\\x27pro\\x27)[ \\t]*==[ \\t]*train\\$plan_tier)[ \\t]*[)])[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You learned late_med from train only, reused that saved variable inside ifelse(), and converted the tier test to a 0/1 integer indicator.", "no":"Check all three assignments: late_med needs median(train$late_returns, na.rm = TRUE), late_filled needs ifelse(is.na(train$late_returns), late_med, train$late_returns), and plan_tier_pro needs as.integer() around the == \"pro\" test."}
::hint Start with `late_med`: pass `train$late_returns` and `na.rm = TRUE` to `median()`.
::hint Reuse `late_med` inside `ifelse(is.na(train$late_returns), late_med, train$late_returns)` instead of typing `2`, and wrap `train$plan_tier == "pro"` in `as.integer()`.
::solution
```r
# Build the training table
train <- data.frame(
  late_returns = c(0, 1, NA, 3, 12),
  plan_tier = c("basic", "pro", "basic", "fleet", "pro")
)

# 1. Learn the median from training rows only
late_med <- median(train$late_returns, na.rm = TRUE)

# 2. Fill the missing entry with late_med
late_filled <- ifelse(is.na(train$late_returns), late_med, train$late_returns)

# 3. Create the 0/1 indicator for the "pro" tier
plan_tier_pro <- as.integer(train$plan_tier == "pro")
data.frame(late_filled, plan_tier_pro)
#>   late_filled plan_tier_pro
#> 1           0             0
#> 2           1             1
#> 3           2             0
#> 4           3             0
#> 5          12             1
```

=== step === concept
## Why Preprocessing Before Splitting Leaks

Now imagine two unseen future test rentals arrive next month: **T1** (`fleet_value = 140`, `late_returns = NA`, `"fleet"`) and **T2** (`fleet_value = 340`, `late_returns = 16`, `"basic"`).

If you pool `train` and `test` together before calculating medians, means, and SDs, the future test rows reshape the numbers used on training rows. That mistake is **preprocessing leakage**.

<img src="www/lesson-diagrams/Preprocess-with-recipes/leakage-shift.svg" alt="Dual number line comparing fleet_value z-scores computed strictly from training rows (mean 100, sd 50) against all 7 rows pooled before splitting (mean 140, sd 98.32). Under leakage, C4 ($110k) flips from +0.20 to -0.31 and unseen test row T2 ($340k) collapses from +4.80 down to +2.03." class="lesson-diagram">

Compare the top number line (train-only scaling) with the bottom line (all 7 rows pooled): **C4** flips from above zero to below zero, and **T2** shrinks sharply to the left.

=== step === concept
## Proving the Leakage Shift in Base R

Verify that visual shift in R. `rbind()` stacks `train` and `test` row-wise into one combined table so you can compare honest train-only scaling against leaky pooled scaling side by side.

```r
# Compare honest train-only scaling with leaky all-data scaling
train <- data.frame(fleet_value = c(30, 90, 100, 110, 170), late_returns = c(0, 1, NA, 3, 12))
test <- data.frame(fleet_value = c(140, 340), late_returns = c(NA, 16))
all_df <- rbind(train, test)
honest_z <- (all_df$fleet_value - mean(train$fleet_value)) / sd(train$fleet_value)
leaky_z <- (all_df$fleet_value - mean(all_df$fleet_value)) / sd(all_df$fleet_value)
c(train_med = median(train$late_returns, na.rm = TRUE),
  all_med = median(all_df$late_returns, na.rm = TRUE))
c(train_mean = mean(train$fleet_value), train_sd = sd(train$fleet_value),
  all_mean = mean(all_df$fleet_value), all_sd = round(sd(all_df$fleet_value), 2))
data.frame(row = c("C1", "C2", "C3", "C4", "C5", "T1", "T2"),
  fleet_k = all_df$fleet_value,
  honest_z = round(honest_z, 2), leaky_z = round(leaky_z, 2))
#> train_med   all_med 
#>         2         3 
#> train_mean   train_sd   all_mean     all_sd 
#>     100.00      50.00     140.00      98.32 
#>   row fleet_k honest_z leaky_z
#> 1  C1      30     -1.4   -1.12
#> 2  C2      90     -0.2   -0.51
#> 3  C3     100      0.0   -0.41
#> 4  C4     110      0.2   -0.31
#> 5  C5     170      1.4    0.31
#> 6  T1     140      0.8    0.00
#> 7  T2     340      4.8    2.03
```

Pooling jumps the median from `2` to `3`, raises the mean from `100` to `140`, and nearly doubles the SD from `50` to `98.32`. Training row `C4` (`$110k`) flips from `+0.20` (above average) to `-0.31` (below average), `T1` (`$140k`) drops from `+0.80` to `0.00`, and `T2` (`$340k`) collapses from `+4.80` to `+2.03`.

=== step === widget
## Compare Honest vs. Leaky Test Scores

Look closely at the two unseen test rentals (`T1 = $140k` and `T2 = $340k`) using those two yardsticks (train mean `$100k`, SD `$50k`; pooled mean `$140k`, SD `$98.32`). Press **Run this chart** to render the live `ggplot2` version, and watch each `leaky` bar shrink beside its `honest` partner.

::widget chart-plotter {"data":[{"x":"T1 honest","y":0.8},{"x":"T1 leaky","y":0},{"x":"T2 honest","y":4.8},{"x":"T2 leaky","y":2.03}],"geoms":["bar"],"x":"case","y":"z_score","code":{"bar":"ggplot(z_comp, aes(x = case, y = z_score)) +\n  geom_col(fill = \"#1f7a55\")"}}

Leakage hides `T1` right at `0.00` (making a larger-than-average `$140k` rental look dead average) and chops `T2` from `4.80` SDs down to `2.03` SDs.

=== step === quiz
## Estimate the Honest Z-Score

Using the train-only rules (`mean = 100`, `sd = 50`), slide to the z-score that a brand-new unseen rental with `fleet_value = 250` (`$250k`) should receive.

::slider-guess {"gate":true, "min":0, "max":6, "step":0.1, "start":1.5, "answer":3.0, "tol":0.2, "label":"Honest z-score for fleet_value = 250 ($k)", "unit":" SD", "ok":"Spot on. (250 - 100) / 50 = 3.0 SD above the training average, computed strictly from the frozen training mean and SD.", "no":"Subtract the frozen training mean (100) from 250, then divide by the frozen training SD (50)."}
::hint Start with the gap above the training average: `250 - 100`.
::hint Divide that gap (`150`) by the training SD (`50`).

=== step === concept
## The Three-Verb recipes Contract

To keep test data completely out of estimation every time, the `recipes` package splits preprocessing into three strict stages:

<img src="www/lesson-diagrams/Preprocess-with-recipes/recipes-contract.svg" alt="Three-stage recipes pipeline diagram: recipe() declares claim and ordered steps while learning 0 numbers, prep() reads only the 5 training rows to learn and freeze late median 2, fleet mean 100 and sd 50, jobs mean 10 and sd 5, and plan tier levels, and bake() applies those frozen rules to both train_ready and test_ready while unseen test rows are blocked from entering prep()." class="lesson-diagram">

- `recipe()` **declares the blueprint**: names the outcome, predictors, and step order without computing a single statistic.
- `prep()` **learns and freezes rules**: reads strictly the training rows to estimate medians, means, SDs, and category levels.
- `bake()` **applies frozen rules**: transforms either `train` or unseen `test` rows with those exact locked-in numbers.

=== step === concept
## Why Step Order Matters

Inside `recipe()`, each transformation feeds the next, so declare them in this exact order:

| Order | Step | Why it goes here |
|---|---|---|
| 1 | Impute missing values **first** | Base R `mean()` and `sd()` (without `na.rm = TRUE`) return `NA` if any entry is missing, and models reject leftover `NA`s |
| 2 | Normalize (standardize) numeric predictors **second** | Every numeric column is now complete, so z-scores compute cleanly on one shared yardstick |
| 3 | Create `0`/`1` dummy columns **last** | A bulk normalize step over all numeric columns would otherwise subtract the mean (center) and divide by the SD on those `0`/`1` indicators too, turning crisp `0`/`1` flags into decimal z-scores |

=== step === quiz
## Put the Four Pipeline Stages in Order

You just ordered the three transformations inside the recipe. Now zoom out and arrange the four overall pipeline stages in the leak-free order that protects unseen test data.

::reorder {"gate":true, "prompt":"Drag the four pipeline stages from first to last:", "ok":"Exact order. Split first, declare the blueprint with recipe(), freeze estimates strictly on train with prep(), and apply them to train and test with bake().", "no":"Splitting must happen before anything else, and prep() must learn from train before bake() can transform unseen test rows."}
- Split the rental log into train and test tables
- Declare preprocessing steps with recipe()
- Learn medians, means, SDs, and levels from train with prep()
- Transform train and unseen test rows with bake()
::hint Keep `test` isolated before you declare or estimate any preprocessing rules.
::hint Remember `bake()` needs the frozen numbers produced by `prep()`.

=== step === concept
## Starting the Blueprint with recipe()

Start by declaring the formula and column names and types in `recipes` syntax. This block is **illustrative only**: run it locally in R where `recipes` is installed rather than inside the page's browser session.

```r-static
# Declare the recipe header (run locally with recipes installed)
library(recipes)

rental_rec <- recipe(
  claim ~ fleet_value + jobs_completed + late_returns + plan_tier,
  data = train
)
```

- `library(recipes)` loads the `recipes` package in your local R session.
- In R formula notation, `claim ~ fleet_value + ...` puts the outcome (`claim`) on the left of `~` and the predictor columns on the right.
- Passing `data = train` records only the column names and data types, never medians, means, or SDs.

=== step === concept
## Piping Steps in Leak-Free Order

Next, attach the three preprocessing steps to `rental_rec` in leak-free order (impute missing values, normalize numeric columns, then create dummy columns). This block is also **illustrative only** (run locally with `recipes` installed).

```r-static
# Pipe the three preprocessing steps in order (run locally)
rental_rec <- rental_rec |>
  step_impute_median(all_numeric_predictors()) |>
  step_normalize(all_numeric_predictors()) |>
  step_dummy(all_nominal_predictors())
```

- The pipe `|>` feeds the recipe from one step into the next so they run top to bottom.
- `all_numeric_predictors()` selects every numeric predictor (`fleet_value`, `jobs_completed`, `late_returns`) for median imputation and `step_normalize()`, which is the same z-scoring `(value - mean) / sd` you built earlier.
- `all_nominal_predictors()` selects every categorical predictor (`plan_tier`), whether stored as plain text or as an R factor (R's built-in categorical column type).
- Keeping `step_dummy()` last prevents `step_normalize()` from z-scoring the new `0`/`1` columns, and by default it leaves `"basic"` (first alphabetically) as the baseline reference, creating columns only for `"fleet"` and `"pro"`.

=== step === concept
## Learning with prep() and Applying with bake()

Next, estimate the blueprint strictly on `train` and apply those frozen rules to both tables. This block is also **illustrative only** (run locally with `recipes` installed).

```r-static
# Learn frozen rules on train, then bake train and test (run locally)
rec_prepped <- prep(rental_rec, training = train)
train_ready <- bake(rec_prepped, new_data = NULL)
test_ready <- bake(rec_prepped, new_data = test)
```

- `training = train` tells `prep()` to learn medians, means, SDs, and category levels strictly from training rows.
- `new_data = NULL` returns the already-processed training rows from `rec_prepped` without recomputing anything.
- `new_data = test` applies those exact frozen training rules to unseen test rows.

=== step === quiz
## Match Each Function to Its Job

Pair each `recipes` function with the exact responsibility it owns.

::match {"gate":true, "prompt":"Match each function on the left to its job on the right:", "pairs":[["recipe()","Declares the outcome, predictors, and step order without computing numbers"],["prep()","Learns medians, means, SDs, and levels from training rows only"],["bake()","Applies frozen training estimates to train or unseen test rows"],["step_dummy()","Converts text categories into 0/1 indicator columns"]], "ok":"Every function matched cleanly. Separating declaration, estimation, and application makes leakage easy to spot and avoid.", "no":"Focus on which function touches zero values (recipe), which learns from train (prep), which transforms new data (bake), and which encodes categories (step_dummy)."}
::hint Only one verb computes medians, means, and SDs from `training = train`.
::hint `step_dummy()` turns text labels like `"fleet"` and `"pro"` into `0`/`1` numbers.

=== step === concept
## Saving Frozen Training Rules in Base R

You can see exactly what `prep()` stores inside `rec_prepped` using plain base R (`prep()` also records the known training levels `"basic"`, `"fleet"`, and `"pro"` applied on the next slide). A `list()` bundles named values of any kind into one reusable object called `rules`.

Run the code below to compute and print all seven frozen training estimates.

```r
# Impute training late_returns first, then freeze all training estimates
train_fleet <- c(30, 90, 100, 110, 170)
train_jobs <- c(11, 3, 17, 9, 10)
train_late <- c(0, 1, NA, 3, 12)
late_med <- median(train_late, na.rm = TRUE)
train_late_imp <- ifelse(is.na(train_late), late_med, train_late)
rules <- list(
  late_med = late_med,
  fleet_mean = mean(train_fleet),
  fleet_sd = sd(train_fleet),
  jobs_mean = mean(train_jobs),
  jobs_sd = sd(train_jobs),
  late_mean = mean(train_late_imp),
  late_sd = sd(train_late_imp)
)
round(unlist(rules), 2)
#>   late_med fleet_mean   fleet_sd  jobs_mean    jobs_sd  late_mean    late_sd 
#>       2.00     100.00      50.00      10.00       5.00       3.60       4.83
```

Notice `late_mean` (`3.60`) and `late_sd` (`4.83` when rounded for display) are computed *after* filling row 3 with `late_med = 2`. `unlist()` prints the named list on one tidy line so you can inspect every frozen number before touching `test`.

=== step === concept
## Applying Frozen Rules to Test Rows

Now watch the base R equivalent of `bake(rec_prepped, new_data = test)`. The code below locks in those training numbers inside `rules` and applies them directly to the two unseen test rentals (`T1` and `T2`). Expressions like `rules$late_med` use `$` to pull named items out of the `list()`.

```r
# Apply frozen training rules to unseen test rows
rules <- list(
  late_med = 2, fleet_mean = 100, fleet_sd = 50,
  jobs_mean = 10, jobs_sd = 5, late_mean = 3.6, late_sd = 4.83
)
test <- data.frame(
  fleet_value = c(140, 340), jobs_completed = c(15, 22),
  late_returns = c(NA, 16), plan_tier = c("fleet", "basic")
)
test_late <- ifelse(is.na(test$late_returns), rules$late_med, test$late_returns)
test_ready <- data.frame(
  fleet_z = round((test$fleet_value - rules$fleet_mean) / rules$fleet_sd, 2),
  jobs_z = round((test$jobs_completed - rules$jobs_mean) / rules$jobs_sd, 2),
  late_z = round((test_late - rules$late_mean) / rules$late_sd, 2),
  plan_tier_fleet = as.integer(test$plan_tier == "fleet"),
  plan_tier_pro = as.integer(test$plan_tier == "pro")
)
print(test_ready)
#>   fleet_z jobs_z late_z plan_tier_fleet plan_tier_pro
#> 1     0.8    1.0  -0.33               1             0
#> 2     4.8    2.4   2.57               0             0
```

Read row 1 (`T1`): `late_returns` was `NA`, so it received the frozen training median `2`, giving `(2 - 3.6) / 4.83 = -0.33`, beside `fleet_z = 0.8` and `jobs_z = 1.0`. Calling `median(test$late_returns, na.rm = TRUE)` on `test` instead would fill row 1 with `16`.

Row 2 (`T2`) shows `fleet_z = 4.8`, `jobs_z = 2.4`, `late_z = 2.57`, and both dummy columns `0` for `"basic"`. In real scripts, keep `late_sd` unrounded inside `rules` (the unrounded `4.827` gives the exact same two-decimal scores here).

=== step === tryit
## Bake an Unseen Test Row Without Leakage

Complete the two blanks to apply the saved training estimates (`train_late_med`, `train_fleet_mean`, `train_fleet_sd`) to `new_row`. Fill `new_late` with `ifelse()` and `is.na()`, and standardize `new_row$fleet_value` into `new_fleet_z` using the saved variable names (not hardcoded numbers).

```r
# Frozen estimates learned strictly from train
train_fleet_mean <- 100
train_fleet_sd <- 50
train_late_med <- 2

# One unseen future contractor row
new_row <- data.frame(fleet_value = 200, late_returns = NA)

# Apply the frozen training rules to new_row
new_late <- ____
new_fleet_z <- ____
c(new_late = new_late, new_fleet_z = new_fleet_z)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|____))(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(new_late|new_fleet_z)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*train_late_med[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*new_late[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*new_row\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*train_late_med[ \\t]*,[ \\t]*new_row\\$late_returns|![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*new_row\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*new_row\\$late_returns[ \\t]*,[ \\t]*train_late_med)[ \\t]*[)]|[(][ \\t]*(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:(?:base::)?is\\.na[ \\t]*[(][ \\t]*new_row\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*train_late_med[ \\t]*,[ \\t]*new_row\\$late_returns|![ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*new_row\\$late_returns[ \\t]*[)][ \\t]*,[ \\t]*new_row\\$late_returns[ \\t]*,[ \\t]*train_late_med)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*train_fleet_mean[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*new_fleet_z[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*new_row\\$fleet_value[ \\t]*-[ \\t]*train_fleet_mean[ \\t]*[)][ \\t]*/[ \\t]*train_fleet_sd|[(][ \\t]*[(][ \\t]*new_row\\$fleet_value[ \\t]*-[ \\t]*train_fleet_mean[ \\t]*[)][ \\t]*/[ \\t]*train_fleet_sd[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*train_fleet_sd[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*new_fleet_z[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*new_row\\$fleet_value[ \\t]*-[ \\t]*train_fleet_mean[ \\t]*[)][ \\t]*/[ \\t]*train_fleet_sd|[(][ \\t]*[(][ \\t]*new_row\\$fleet_value[ \\t]*-[ \\t]*train_fleet_mean[ \\t]*[)][ \\t]*/[ \\t]*train_fleet_sd[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean bake. Both outputs reuse the frozen training objects (new_late = 2, new_fleet_z = 2), so no test statistics leaked in.", "no":"Reuse train_late_med inside ifelse(is.na(new_row$late_returns), train_late_med, new_row$late_returns), and write (new_row$fleet_value - train_fleet_mean) / train_fleet_sd using the variable names."}
::hint For `new_late`, test `is.na(new_row$late_returns)` and replace missing entries with `train_late_med`.
::hint For `new_fleet_z`, subtract `train_fleet_mean` from `new_row$fleet_value` inside parentheses, then divide by `train_fleet_sd`.
::solution
```r
# Frozen estimates learned strictly from train
train_fleet_mean <- 100
train_fleet_sd <- 50
train_late_med <- 2

# One unseen future contractor row
new_row <- data.frame(fleet_value = 200, late_returns = NA)

# Apply the frozen training rules to new_row
new_late <- ifelse(is.na(new_row$late_returns), train_late_med, new_row$late_returns)
new_fleet_z <- (new_row$fleet_value - train_fleet_mean) / train_fleet_sd
c(new_late = new_late, new_fleet_z = new_fleet_z)
#>    new_late new_fleet_z 
#>           2           2
```

=== step === quiz
## Catch the Subtle Test-Set Mistake

Suppose a teammate prepares the unseen test table by writing:

`test_ready <- bake(prep(rental_rec, training = test), new_data = test)`

What goes wrong?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Calling prep(training = test) throws away the frozen training rules, leaks test statistics into preprocessing, and shifts test onto a different scale than train.", "no":"R will happily run prep() on any data frame with the right columns. Ask which rows get used to calculate the medians, means, and SDs when training = test."}
- R throws an error because `prep()` only accepts a data frame named `train`.
- It re-learns medians, means, and SDs from `test`, leaking test data and shifting `test_ready` onto a different scale than `train_ready`.
- It silently drops all numeric columns before returning `test_ready`.
- It converts `plan_tier` back into raw text labels instead of `0`/`1` indicators.
::hint `prep()` uses whatever data frame you pass to its `training =` argument.
::hint Even if two sets use the same steps, learning new means and SDs from `test` breaks the shared yardstick with `train`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [recipes package documentation (tidymodels)](https://recipes.tidymodels.org/)
- [Tidy Modeling with R, Chapter 8: Feature Engineering with recipes](https://www.tmwr.org/recipes.html)
- [recipes reference: prep()](https://recipes.tidymodels.org/reference/prep.html)
- [recipes reference: bake()](https://recipes.tidymodels.org/reference/bake.html)

=== step === complete
## Blueprint Locked In

You spotted the three blockers inside raw rental data: missing values, mismatched numeric scales, and text categories. You saw in live R why pooling train and test before cleaning flips training scores and hides unusual future rentals.

From here on, every preprocessing pipeline follows the same three-verb contract: `recipe()` declares the steps, `prep()` freezes estimates strictly from training rows, and `bake()` transforms training and unseen test rows identically.
