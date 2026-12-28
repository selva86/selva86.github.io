---
title: "Feature Engineering Lesson 1: Encoding Categorical Variables"
description: "Learn why numbering nominal categories 1, 2, 3 misleads lm(), how to build dummy, one-hot, and ordinal encodings in base R, and how to handle high-cardinality columns with train-only lumping and frequency encoding."
post_type: "LESSON"
catalog_blurb: "Turn text categories into honest numeric columns without fake order."
curriculum_id: "6.60.1"
course_id: "ds-feature-engineering"
course_title: "Feature Engineering in R"
course_lesson: "1"
course_total: "7"
course_landing: "R-Feature-Engineering-Course.html"
course_prev: ""
course_next: "Target-Encoding-Without-Leakage.html"
lesson_access: "free"
target_minutes: "16"
webr: true
mathjax: false
---

=== step === cover
## Encoding Categorical Variables

<img src="www/lesson-scenes/Encoding-Categorical-Variables.webp" alt="Three e-bikes mounted at unequal heights on vertical pegs with a straight rigid rod between the outer two bikes missing the low middle commuter bike" class="lesson-scene-img">

A city e-bike workshop wants `lm()` to predict each repair bill from the bike's `frame_type`: cargo, commuter, or folding.

Linear models only multiply numbers, so someone numbered the three frame types `1`, `2`, and `3` alphabetically. Shop bills average `$200` for cargo, `$90` for commuter, and `$130` for folding, yet the fitted line predicts `$140` for a commuter bike, off by `$50`!

How do you turn text categories into numbers a model can use without inventing a fake order or exploding your table with dozens of empty columns?

=== step === concept
## Why Numbering Categories 1, 2, 3 Breaks lm()

Start with nine repair bills from the workshop log, three for each frame type. `factor()` sorts text levels alphabetically (`"cargo"` = `1`, `"commuter"` = `2`, `"folding"` = `3`), and `as.numeric()` turns those levels into their integer codes.

Run the block below to inspect the fitted intercept and slope with `coef()`, and compute each frame type's true average with `tapply(values, groups, function)` (splits `cost` by `frame_type` and applies `mean`).

```r
# Fit a straight line through alphabetical 1, 2, 3 frame codes
bikes <- data.frame(
  frame_type = c("cargo", "cargo", "cargo",
                 "commuter", "commuter", "commuter",
                 "folding", "folding", "folding"),
  cost = c(195, 200, 205, 85, 90, 95, 125, 130, 135)
)
bikes$frame_code <- as.numeric(factor(bikes$frame_type))
bad_fit <- lm(cost ~ frame_code, data = bikes)
round(coef(bad_fit), 1)
tapply(bikes$cost, bikes$frame_type, mean)
round(predict(bad_fit, data.frame(frame_code = 1:3)), 1)
#> (Intercept)  frame_code 
#>         210         -35 
#>    cargo commuter  folding 
#>      200       90      130 
#>   1   2   3 
#> 175 140 105 
```

The model learns `(Intercept) = 210` and one slope, `-35`, forcing every step from `1` to `2` and `2` to `3` to drop by `$35`.

Comparing the true shop averages (`$200`, `$90`, `$130`) against the predictions shows the damage: cargo (`1`) gets `210 - 35 = $175` (off by `-$25`), commuter (`2`) gets `210 - 70 = $140` (off by `+$50`), and folding (`3`) gets `210 - 105 = $105` (off by `-$25`).

=== step === widget
## Nominal Categories Have No Natural Order

Frame types are **nominal** categories: distinct labels with no natural order or spacing. Switch between `bar` and `line` below to see what a single numeric code asks the model to believe.

::widget chart-plotter {"data":[{"x":"cargo","y":200},{"x":"commuter","y":90},{"x":"folding","y":130}], "geoms":["bar","line"], "x":"frame_type", "y":"avg_cost", "code":{"bar":"ggplot(repair, aes(x = frame_type, y = avg_cost)) +\n  geom_col(fill = \"#1f7a55\") +\n  ylim(0, 224)", "line":"ggplot(repair, aes(x = frame_type, y = avg_cost, group = 1)) +\n  geom_line(linewidth = 1) +\n  geom_point(size = 3) +\n  ylim(0, 224)"}}

In `bar` mode, each bike type stands on its own. Toggling to `line` draws a path across them strictly in alphabetical order, pretending commuter sits halfway between cargo and folding.

=== step === quiz
## Quick Prediction: Rename One Label

Suppose someone renames `"cargo"` to `"z_cargo"` without touching a single repair bill. Alphabetical order is now `commuter = 1`, `folding = 2`, `z_cargo = 3`, with averages `$90`, `$130`, and `$200`. What happens to the straight-line model?

::predict {"correct":2, "gate":true, "code":"lm(c(90, 130, 200) ~ c(1, 2, 3))", "ok":"Spot on. The slope flips from -35 to +55, and predictions jump to $85, $140, and $195 even though no bike changed.", "no":"Look at the new y values as the code rises from 1 to 3: 90, then 130, then 200. A straight line through them must tilt upward."}
- The predictions stay $175, $140, and $105 because the repair bills did not change.
- The slope flips positive and the predictions shift to match the new alphabetical order.
- `lm()` notices the labels changed and ignores `frame_code`.
::hint Compare the old sequence (200, 90, 130) with the new sequence (90, 130, 200).
::hint A single number code lets spelling decide which direction the slope points.

=== step === concept
## Binary Switch Columns With a Reference Level: Dummy Coding

To stop spelling from inventing a slope, replace the single `1, 2, 3` column with separate `0` or `1` switch columns. For three frame types, keep two switches and treat the leftover category as the baseline:

| `frame_type` | `commuter` | `folding` |
|---|---|---|
| `cargo` | `0` | `0` |
| `commuter` | `1` | `0` |
| `folding` | `0` | `1` |

This is **dummy encoding**: a category with `k` levels gets `k - 1` binary columns. The omitted level (`cargo`, coded as `0, 0`) is the **reference level**. Every other category now gets its own independent jump away from cargo instead of sharing one forced slope.

=== step === concept
## Reading model.matrix() and lm() Dummies

R builds dummy columns for you automatically inside `lm()`. You can inspect that exact numeric grid with `model.matrix()` (which translates a formula like `~ frame_type` into the matrix of numbers handed to the model).

```r
# Inspect the k - 1 dummy matrix and fitted coefficients
bikes <- data.frame(
  frame_type = c("cargo", "cargo", "cargo",
                 "commuter", "commuter", "commuter",
                 "folding", "folding", "folding"),
  cost = c(195, 200, 205, 85, 90, 95, 125, 130, 135)
)
X_dummy <- model.matrix(~ frame_type, data = bikes)
X_dummy[c(1, 4, 7), ]
good_fit <- lm(cost ~ frame_type, data = bikes)
round(coef(good_fit), 1)
#>   (Intercept) frame_typecommuter frame_typefolding
#> 1           1                  0                 0
#> 4           1                  1                 0
#> 7           1                  0                 1
#>        (Intercept) frame_typecommuter  frame_typefolding 
#>                200               -110                -70 
```

Rows 1, 4, and 7 show one bike of each type. Notice the `(Intercept)` column of all `1`s (which multiplies the baseline `$200` intercept for every row), plus two dummy columns: `frame_typecommuter` and `frame_typefolding`. Because `cargo` comes first alphabetically, R leaves it out as the reference level.

Read the coefficients as exact comparisons to `cargo`:

- `(Intercept) = 200`: when both dummies are `0`, the predicted bill for a cargo bike is `$200`.
- `frame_typecommuter = -110`: commuter bikes average `$110` less than cargo (`200 - 110 = $90`).
- `frame_typefolding = -70`: folding bikes average `$70` less than cargo (`200 - 70 = $130`).

Every single group now hits its true shop average with zero fake spacing error.

=== step === quiz
## Check: Reading Dummy Coefficients

Use the workshop model above where `cargo` is the reference level, `(Intercept)` is `200`, `frame_typecommuter` is `-110`, and `frame_typefolding` is `-70`.

::fill-blank {"gate":true, "prompt":"A commuter bike has frame_typecommuter = 1 and frame_typefolding = 0, so lm() predicts ___ dollars. Setting both dummy columns to ___ recovers the $200 cargo average.", "blanks":["90","0"], "bank":["90","0","140","1","130"], "ok":"Exact. 200 + (-110) = 90, and setting both dummy columns to 0 leaves only the $200 intercept.", "no":"Start at the 200 intercept, then add -110 for commuter or -70 for folding."}
::hint For a commuter bike, add -110 once to the 200 intercept.
::hint A cargo bike is the reference level, so both switch columns are turned off.

=== step === concept
## One-Hot Encoding Without an Intercept

Dummy coding works cleanly when `lm()` has an intercept, yet sometimes you want each category's average directly without a reference level by keeping all `k` binary columns:

| `frame_type` | `frame_typecargo` | `frame_typecommuter` | `frame_typefolding` |
|---|---|---|---|
| `cargo` | `1` | `0` | `0` |
| `commuter` | `0` | `1` | `0` |
| `folding` | `0` | `0` | `1` |

That is **one-hot encoding**. In `model.matrix()` and `lm()`, writing `0 +` removes the `(Intercept)` column so each frame type stands on its own; the next slide shows what breaks if you keep both the intercept and all three columns.

```r
# Build k one-hot columns and fit lm() without an intercept
bikes <- data.frame(
  frame_type = c("cargo", "cargo", "cargo",
                 "commuter", "commuter", "commuter",
                 "folding", "folding", "folding"),
  cost = c(195, 200, 205, 85, 90, 95, 125, 130, 135)
)
X_oh <- model.matrix(~ 0 + frame_type, data = bikes)
X_oh[c(1, 4, 7), ]
round(coef(lm(cost ~ 0 + frame_type, data = bikes)), 1)
#>   frame_typecargo frame_typecommuter frame_typefolding
#> 1               1                  0                 0
#> 4               0                  1                 0
#> 7               0                  0                 1
#>    frame_typecargo frame_typecommuter  frame_typefolding 
#>                200                 90                130 
```

Without an intercept (`cost ~ 0 + frame_type`), each coefficient reads directly as its group mean: `$200`, `$90`, and `$130`.

=== step === concept
## The Dummy-Variable Trap

By default, `lm()` includes an intercept column of all `1`s whenever `0 +` is omitted. Watch what happens when you pass all three one-hot columns into `lm()` with that default intercept still turned on.

```r
# Feed all three one-hot columns into lm() with a default intercept
bikes <- data.frame(
  frame_type = c("cargo", "cargo", "cargo",
                 "commuter", "commuter", "commuter",
                 "folding", "folding", "folding"),
  cost = c(195, 200, 205, 85, 90, 95, 125, 130, 135)
)
X_oh <- model.matrix(~ 0 + frame_type, data = bikes)
trap_df <- data.frame(cost = bikes$cost, X_oh)
round(coef(lm(cost ~ frame_typecargo + frame_typecommuter + frame_typefolding, data = trap_df)), 1)
#>        (Intercept)    frame_typecargo frame_typecommuter  frame_typefolding 
#>                130                 70                -40                 NA 
```

That triggers the **dummy-variable trap**. In every single row, `frame_typecargo + frame_typecommuter + frame_typefolding = 1`, which duplicates the intercept column. Once R knows two switches, the third is locked, so `lm()` prints `NA` for `frame_typefolding` and treats it as the baseline (`130`, with cargo `+70` and commuter `-40`).

Use dummy (`k - 1`) encoding when `lm()` includes an intercept. Use one-hot (`k`) encoding when you drop the intercept with `0 +`, or when feeding models that inspect each column separately (like decision trees).

=== step === concept
## Three Ways to Code frame_type Side by Side

Now that you have seen each approach in R, compare all three representations of the same three bikes on one view.

<img src="www/lesson-diagrams/Encoding-Categorical-Variables/nominal-encodings.svg" alt="Three side-by-side tables comparing naive integer coding (1, 2, 3), dummy coding (k minus 1 equals 2 columns with cargo as reference), and one-hot coding (k equals 3 columns whose row sum always equals 1)" class="lesson-diagram">

Notice the column math: naive integer uses `1` column but fakes order; dummy uses `k - 1 = 2` columns so the columns do not duplicate the intercept; one-hot uses all `k = 3` columns and only stays non-redundant when no intercept is present.

=== step === quiz
## Match Each Encoding to Its Behavior

Pair each nominal encoding approach with what it actually does inside a linear model.

::match {"gate":true, "prompt":"Match each encoding strategy on the left to its exact behavior on the right.", "pairs":[["Naive integer (1, 2, 3)","Invents a fake order and equal spacing across groups"],["Dummy coding (k - 1 cols)","Default in lm(); measures each level against a reference"],["One-hot coding (k cols)","Gives every level a 0/1 column; redundant with an intercept"]], "ok":"Clean match. Keep naive integers away from nominal columns, use dummy coding with an intercept, and drop the intercept when using one-hot coding.", "no":"Think about how many columns each method outputs and whether an intercept column already carries one category."}
::hint Which approach creates an exact row sum of 1?
::hint Which approach lets alphabetical order dictate a single slope?

=== step === concept
## When Order Is Real: Ordinal Encoding

Not every text column is unordered. The workshop also records `wear_grade`: `"light"`, `"moderate"`, and `"heavy"`. Here the physical progression is real, so replacing them with `1`, `2`, and `3` is **ordinal encoding**, as long as you set the order explicitly.

```r
# Alphabetical default scrambles wear_grade, so set levels explicitly
wear_df <- data.frame(
  wear_grade = c("light", "light", "moderate", "moderate", "heavy", "heavy"),
  cost = c(60, 70, 100, 110, 140, 150)
)
as.numeric(factor(wear_df$wear_grade))
wear_df$wear_num <- as.numeric(factor(wear_df$wear_grade, levels = c("light", "moderate", "heavy")))
wear_df$wear_num
round(coef(lm(cost ~ wear_num, data = wear_df)), 1)
#> [1] 2 2 3 3 1 1
#> [1] 1 1 2 2 3 3
#> (Intercept)    wear_num 
#>          25          40 
```

Look at the first output line: `2 2 3 3 1 1`. Alphabetical order puts `"heavy"` first (`h` before `l` before `m`), quietly turning `"heavy"` into `1`, `"light"` into `2`, and `"moderate"` into `3`.

Passing `levels = c("light", "moderate", "heavy")` fixes the sequence to `1, 1, 2, 2, 3, 3`. The linear model now reads cleanly: from `(Intercept) = 25`, each step in wear adds `$40` (`25 + 40 = $65` light, `25 + 80 = $105` moderate, `25 + 120 = $145` heavy).

One quick caution: ordinal numbers assume equal spacing between steps. If `"heavy"` jumped `$120` instead of `$40`, dummy columns would fit better.

=== step === quiz
## Spot the Alphabetical Trap

What does this one-line R expression print?

::predict {"correct":2, "gate":true, "code":"wear <- c(\"light\", \"moderate\", \"heavy\"); as.numeric(factor(wear))", "ok":"Right! Alphabetical levels are heavy (1), light (2), moderate (3), so the vector comes back as 2, 3, 1.", "no":"Sort the three strings alphabetically first: heavy, light, moderate become 1, 2, 3."}
- `1 2 3`
- `2 3 1`
- `3 2 1`
::hint Look at the first letter of each word: h, l, m.
::hint `factor()` does not know that light comes before heavy unless you pass `levels =`.

=== step === tryit
## Your Turn: Build Both Encodings in Base R

Create two honest numeric encodings from the six rows below:

1. `X_oh`: a one-hot matrix (`k = 3` columns, no intercept) from `frame_type` using `model.matrix()`.
2. `wear_num`: an ordinal integer vector (`light = 1`, `moderate = 2`, `heavy = 3`) using `as.numeric(factor(...))`.

Replace both `____` blanks and run the code to verify the column names (via `colnames()`) and the integer scores.

```r
# Build one-hot columns for frame_type and ordinal scores for wear_grade
frame_type <- c("cargo", "commuter", "folding", "cargo", "commuter", "folding")
wear_grade <- c("heavy", "light", "moderate", "moderate", "light", "heavy")

X_oh <- model.matrix(____)
wear_num <- as.numeric(factor(wear_grade, levels = ____))

colnames(X_oh)
wear_num
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(frame_type|wear_grade|X_oh|wear_num)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*X_oh[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bframe_type\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*frame_type[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*wear_num[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bwear_grade\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*wear_grade[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*X_oh[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?model\\.matrix[ \\t]*[(][ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])|(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])[ \\t]*\\+[ \\t]*0|(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])[ \\t]*-[ \\t]*1|-[ \\t]*1[ \\t]*\\+[ \\t]*(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?model\\.matrix[ \\t]*[(][ \\t]*~[ \\t]*(?:0[ \\t]*\\+[ \\t]*(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])|(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])[ \\t]*\\+[ \\t]*0|(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)])[ \\t]*-[ \\t]*1|-[ \\t]*1[ \\t]*\\+[ \\t]*(?:frame_type|(?:base::)?factor[ \\t]*[(][ \\t]*frame_type[ \\t]*[)]))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*wear_num[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.integer)[ \\t]*[(][ \\t]*(?:base::)?factor[ \\t]*[(][ \\t]*wear_grade[ \\t]*,[ \\t]*levels[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:\"light\"|'light')[ \\t]*,[ \\t]*(?:\"moderate\"|'moderate')[ \\t]*,[ \\t]*(?:\"heavy\"|'heavy')[ \\t]*[)](?:[ \\t]*,[ \\t]*ordered[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.integer)[ \\t]*[(][ \\t]*(?:base::)?factor[ \\t]*[(][ \\t]*wear_grade[ \\t]*,[ \\t]*levels[ \\t]*=[ \\t]*c[ \\t]*[(][ \\t]*(?:\"light\"|'light')[ \\t]*,[ \\t]*(?:\"moderate\"|'moderate')[ \\t]*,[ \\t]*(?:\"heavy\"|'heavy')[ \\t]*[)](?:[ \\t]*,[ \\t]*ordered[ \\t]*=[ \\t]*(?:TRUE|FALSE|T|F))?[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You built three clean one-hot columns (no intercept) and mapped wear_grade to 3, 1, 2, 2, 1, 3 in true physical order.", "no":"Use ~ 0 + frame_type inside model.matrix() to drop the intercept, and pass c(\"light\", \"moderate\", \"heavy\") to levels =."}
::hint For one-hot coding, remove the intercept with ~ 0 + frame_type.
::hint List wear levels from lowest to highest: c("light", "moderate", "heavy").
::solution
```r
# Build one-hot columns for frame_type and ordinal scores for wear_grade
frame_type <- c("cargo", "commuter", "folding", "cargo", "commuter", "folding")
wear_grade <- c("heavy", "light", "moderate", "moderate", "light", "heavy")

X_oh <- model.matrix(~ 0 + frame_type)
wear_num <- as.numeric(factor(wear_grade, levels = c("light", "moderate", "heavy")))

colnames(X_oh)
wear_num
```

=== step === concept
## The High-Cardinality Column Explosion

Dummy coding works cleanly when a column has `3` levels. Now look at the workshop's third text column, `part_brand`, a **high-cardinality** column (one with many unique categories).

To see how well a model generalizes to tomorrow's repair bills, we hold back part of the log as a test split and fit the model only on the training tickets. Across `120` training tickets, three common suppliers (`Bosch`, `Shimano`, `Tektro`) cover most repairs, while `57` niche brands appear once or twice each: `60` unique values in total.

| Supplier group | Unique brands | Dummy columns added | Appearance pattern |
|---|---|---|---|
| Common (`Bosch`, `Shimano`, `Tektro`) | `3` | `2` (one serves as reference) | Most of `120` rows |
| Niche brands | `57` | `57` | `1` or `2` rows each |
| Total `part_brand` | `60` | `59` | Mostly zeros per row |

Dummy coding `part_brand` adds `59` mostly-zero columns to just `120` rows. That causes two real problems: weights for `1`-row brands simply memorize one noisy invoice (**overfitting**), and any brand-new supplier arriving in tomorrow's repair ticket does not exist in the training columns at all.

=== step === quiz
## Quick Check: Column Count

Before choosing a fix, check the size of the explosion. If a new workshop log has `45` unique `part_brand` values, how many binary columns does standard dummy coding (`model.matrix(~ part_brand)`) add?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. Standard dummy coding keeps k - 1 columns (45 - 1 = 44) and puts the 45th brand into the intercept.", "no":"Remember the dummy rule: keep one level out as the reference so the columns do not duplicate the intercept."}
- 44 columns
- 45 columns
- 46 columns
::hint Count the total levels k, then subtract the one reference level.

=== step === concept
## Rare-Level Lumping Fit Only on Train

The simplest fix is **rare-level lumping**: keep only common brands and merge every rare supplier into `"Other"`. Here we use a 12-row training split and a 4-row test split (where `"Magura"` never appeared in training). Notice `names()` pulls the text labels off `table()`, and `%in%` checks whether each value appears in a list of kept brands.

```r
# Keep brands seen at least twice in train, map rare and unseen to Other
train_brand <- c("Bosch", "Bosch", "Bosch", "Bosch",
                 "Shimano", "Shimano", "Shimano",
                 "Tektro", "Tektro", "Kona", "Bafang", "Nuvinci")
test_brand <- c("Bosch", "Shimano", "Kona", "Magura")
counts <- table(train_brand)
keep <- names(counts[counts >= 2])
train_lump <- ifelse(train_brand %in% keep, train_brand, "Other")
test_lump <- ifelse(test_brand %in% keep, test_brand, "Other")
keep
table(train_lump)
test_lump
#> [1] "Bosch"   "Shimano" "Tektro" 
#> train_lump
#>   Bosch   Other Shimano  Tektro 
#>       4       3       3       2 
#> [1] "Bosch"   "Shimano" "Other"   "Other"  
```

Three brands meet the threshold (`>= 2`): `Bosch`, `Shimano`, and `Tektro`.

The training table collapses from `6` unique brands down to `4` tidy levels (`4` Bosch, `3` Other, `3` Shimano, `2` Tektro). On the test split, rare `"Kona"` and brand-new `"Magura"` both map safely into `"Other"` instead of crashing or creating unknown columns.

=== step === concept
## Why Counting on Combined Data Leaks

Always compute `counts` and `keep` on the training split alone. Suppose a future test batch happens to include two extra `"Kona"` tickets while training only saw `"Kona"` once. Watch what happens with a threshold of `>= 3`.

```r
# Compare train-only counts against combined train + test counts
train_brand <- c("Bosch", "Bosch", "Bosch", "Bosch",
                 "Shimano", "Shimano", "Shimano",
                 "Tektro", "Tektro", "Kona", "Bafang", "Nuvinci")
future_brand <- c("Bosch", "Kona", "Kona", "Magura")
tr_counts <- table(train_brand)
all_counts <- table(c(train_brand, future_brand))
names(tr_counts[tr_counts >= 3])
names(all_counts[all_counts >= 3])
#> [1] "Bosch"   "Shimano"
#> [1] "Bosch"   "Kona"    "Shimano"
```

Counting on training data keeps only `"Bosch"` and `"Shimano"`. Counting across training plus test combined promotes `"Kona"` to `3` and gives it its own column.

That peeks at future test rows to decide the shape of your training features: a quiet form of **data leakage**. Save `keep` from the training split and apply that fixed list to the test split and any future repair logs.

=== step === quiz
## Order the Leak-Free Lumping Workflow

Arrange these four steps in the exact order that prevents test-set leakage when lumping rare categories.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"Locked in. Splitting first guarantees the test set never influences which brands survive.", "no":"Think about when the test set must be set aside before any counting happens."}
- Split the repair log into training and test sets
- Count part_brand frequencies on the training set only
- Save the brands meeting your minimum count threshold
- Replace all other brands in both training and test with Other
::hint You must isolate test rows before computing any table counts.
::hint Saving the kept list happens before transforming either split.

=== step === concept
## Frequency Encoding: Mapping Brands to Training Counts

Instead of dropping rare brands into `"Other"`, you can score every brand by how many times it appeared in training:

| Brand | Training count |
|---|---|
| `Bosch` | `4` |
| `Shimano` | `3` |
| `Kona` | `1` |
| `Magura` (unseen) | `0` |

That lookup is **frequency encoding**, and it collapses `60` (or `6,000`) brands into one numeric column. Unlike alphabetical `1, 2, 3` codes, a training count reflects a real, spelling-independent property (how common the brand is). Renaming a supplier will not scramble its score, and it helps most when common and rare brands differ in cost.

=== step === concept
## Building Frequency Counts in Base R

Now build that lookup in base R so unseen test brands become `0`. Below, `match()` finds each brand's position in `counts`, `as.numeric()` strips table labels into numbers, and `is.na()` flags unseen test brands so they become `0` (`train_freq` skips `is.na()` because every training brand is already in `counts`).

```r
# Map each brand to its training count, assign 0 to unseen test brands
train_brand <- c("Bosch", "Bosch", "Bosch", "Bosch",
                 "Shimano", "Shimano", "Shimano",
                 "Tektro", "Tektro", "Kona", "Bafang", "Nuvinci")
test_brand <- c("Bosch", "Shimano", "Kona", "Magura")
counts <- table(train_brand)
tr_idx <- match(train_brand, names(counts))
train_freq <- as.numeric(counts[tr_idx])
te_idx <- match(test_brand, names(counts))
test_freq <- ifelse(is.na(te_idx), 0, as.numeric(counts[te_idx]))
head(train_freq, 6)
data.frame(brand = test_brand, freq = test_freq)
#> [1] 4 4 4 4 3 3
#>     brand freq
#> 1   Bosch    4
#> 2 Shimano    3
#> 3    Kona    1
#> 4  Magura    0
```

Here `head()` shows the first six training values (`4 4 4 4 3 3`: four Bosch tickets followed by two Shimano tickets). On the test split, `Bosch`, `Shimano`, and `Kona` pull `4`, `3`, and `1`, while unseen `Magura` returns `NA` from `match()` and becomes `0`.

=== step === concept
## Scaling Training Counts Into Shares

Raw counts grow with dataset size: `4` out of `12` rows means something very different from `4` out of `12,000`. Dividing `test_freq` by `length(train_brand)` (the number of training rows, `12`) rescales the counts into shares between `0` and `1`.

```r
# Convert raw training counts into shares between 0 and 1
train_brand <- c("Bosch", "Bosch", "Bosch", "Bosch",
                 "Shimano", "Shimano", "Shimano",
                 "Tektro", "Tektro", "Kona", "Bafang", "Nuvinci")
test_brand <- c("Bosch", "Shimano", "Kona", "Magura")
counts <- table(train_brand)
te_idx <- match(test_brand, names(counts))
test_freq <- ifelse(is.na(te_idx), 0, as.numeric(counts[te_idx]))
share <- round(test_freq / length(train_brand), 3)
data.frame(brand = test_brand, freq = test_freq, share = share)
#>     brand freq share
#> 1   Bosch    4 0.333
#> 2 Shimano    3 0.250
#> 3    Kona    1 0.083
#> 4  Magura    0 0.000
```

Each share is the brand's fraction of the `12` training rows: `Bosch: 4 / 12 = 0.333`, `Shimano: 3 / 12 = 0.250`, `Kona: 1 / 12 = 0.083`, and unseen `Magura: 0 / 12 = 0.000`. Shares stay comparable when training sets have different sizes.

=== step === tryit
## Your Turn: Train-Only Frequency Encoding

Complete the two `____` blanks below so `test_brand` gets encoded strictly from `train_brand` counts, turning unseen `"Rohloff"` into `0`.

```r
# Encode test_brand using counts from train_brand only (unseen -> 0)
train_brand <- c("Bosch", "Bosch", "Bosch", "Shimano", "Shimano", "Tektro")
test_brand <- c("Bosch", "Tektro", "Rohloff")

counts <- table(____)
te_idx <- match(test_brand, names(counts))
test_freq <- ifelse(____, 0, as.numeric(counts[te_idx]))
test_freq
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n|;)[ \\t]*(train_brand|test_brand|counts|te_idx|test_freq)[ \\t]*(?:<-|=)(?![=])[\\s\\S]*(?:^|\\n|;)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*counts[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btrain_brand\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*train_brand[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*te_idx[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcounts\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*counts[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n|;)[ \\t]*test_freq[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bte_idx\\b[\\s\\S]*(?:^|\\n|;)[ \\t]*te_idx[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*counts[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?table[ \\t]*[(][ \\t]*train_brand[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?table[ \\t]*[(][ \\t]*train_brand[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*te_idx[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?match[ \\t]*[(][ \\t]*test_brand[ \\t]*,[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*counts[ \\t]*[)][ \\t]*[)]|[(][ \\t]*(?:(?:base::)?match[ \\t]*[(][ \\t]*test_brand[ \\t]*,[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*counts[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n|;)[ \\t]*test_freq[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*(?:te_idx|counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D)[ \\t]*[)][ \\t]*,[ \\t]*0(?:L|\\.0+)?[ \\t]*,[ \\t]*(?:(?:base::)?(?:as\\.numeric|unname)[ \\t]*[(][ \\t]*counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D[ \\t]*[)]|counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D)[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?ifelse[ \\t]*[(][ \\t]*(?:base::)?is\\.na[ \\t]*[(][ \\t]*(?:te_idx|counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D)[ \\t]*[)][ \\t]*,[ \\t]*0(?:L|\\.0+)?[ \\t]*,[ \\t]*(?:(?:base::)?(?:as\\.numeric|unname)[ \\t]*[(][ \\t]*counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D[ \\t]*[)]|counts\\x5B[ \\t]*te_idx[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Using train_brand counts with is.na(te_idx) cleanly encodes Bosch as 3, Tektro as 1, and unseen Rohloff as 0 without leaking test rows.", "no":"Count train_brand (not test_brand), and test whether te_idx is missing with is.na(te_idx)."}
::hint Compute counts using table(train_brand).
::hint Check missing matches inside ifelse() with is.na(te_idx).
::solution
```r
# Encode test_brand using counts from train_brand only (unseen -> 0)
train_brand <- c("Bosch", "Bosch", "Bosch", "Shimano", "Shimano", "Tektro")
test_brand <- c("Bosch", "Tektro", "Rohloff")

counts <- table(train_brand)
te_idx <- match(test_brand, names(counts))
test_freq <- ifelse(is.na(te_idx), 0, as.numeric(counts[te_idx]))
test_freq
```

=== step === concept
## Three High-Cardinality Strategies Side by Side

Every compact encoding saves columns by discarding detail. Follow the three branches from `part_brand` in the diagram below: dummy coding explodes to `59` mostly-zero columns, rare-level lumping keeps the `3` common brands plus `"Other"`, and frequency encoding collapses everything into `1` count (or share) column.

<img src="www/lesson-diagrams/Encoding-Categorical-Variables/high-cardinality-strategies.svg" alt="Flow diagram showing part_brand with 60 unique suppliers splitting into 59 sparse dummy columns, 4 compact lumped levels including Other, or 1 numeric frequency column" class="lesson-diagram">

| Strategy | Columns added | Unseen test brand | Main information lost |
|---|---|---|---|
| Dummy / one-hot | `k - 1` or `k` | Fails unless handled | None (keeps every level separate) |
| Rare-level lumping | `kept` (dummy) or `kept + 1` (one-hot) | Maps to `"Other"` | Mixes pricey and cheap rare brands together |
| Frequency encoding | `1` | Maps to `0` | Equal-count brands collide to one number |

In our 12-row example, keeping `3` brands plus `"Other"` creates `4` total levels, which becomes `3` dummy columns (`k - 1`) or `4` one-hot columns (`k`).

=== step === concept
## What Lumping and Frequency Coding Cannot See

See both losses directly in our 12-row training split, where `Kona`, `Bafang`, and `Nuvinci` each appeared exactly once:

| Brand | Training count | Example repair item |
|---|---|---|
| `Kona` | `1` | `$12` frame bolts |
| `Bafang` | `1` | `$240` motor controller |
| `Nuvinci` | `1` | `$240` hub assembly |

Frequency encoding gives all three the exact same number (`1`), and rare-level lumping drops all three into the same `"Other"` bucket, even though their repair bills differ twentyfold.

Both methods look only at how often a brand appears, never at the repair bill `cost`. A different approach, **target encoding**, summarizes each brand by its average outcome (computed on held-out slices of the training data so it does not leak), keeping one compact column without throwing away price differences.

=== step === quiz
## Final Diagnostic Check

Which statements about encoding categorical variables are true? Select all that apply.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"All three correct. Numbering unordered levels fakes order, full one-hot plus an intercept is redundant, and lumping thresholds must be learned on train only.", "no":"Check option 3 again: what happens when two different brands both appear once in training?"}
- Numbering unordered categories 1, 2, 3 forces a linear model to assume an order and equal spacing.
- Keeping all k one-hot columns alongside an intercept creates exact redundancy (the dummy-variable trap).
- Frequency encoding always gives two different brands two different numbers.
- Rare-level lumping should choose which categories to keep using training data only.
::hint Remember Kona, Bafang, and Nuvinci in our training split.
::hint Three of these four statements are true.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: model.matrix](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/model.matrix.html)
- [R Documentation: factor](https://stat.ethz.ch/R-manual/R-devel/library/base/html/factor.html)
- [An Introduction to Statistical Learning (2nd ed.), Section 3.3.1: Qualitative Predictors](https://www.statlearning.com/)
- [Feature Engineering and Selection, Chapter 5: Encoding Categorical Predictors](https://bookdown.org/max/FES/encoding-categorical-predictors.html)

=== step === complete
## You Can Now Encode Categories Honestly

You can now explain why numbering unordered categories `1, 2, 3` warps a linear model, build and interpret dummy (`k - 1`), one-hot (`k`), and ordinal encodings in base R, and avoid the dummy-variable trap by dropping one level to serve as the reference when an intercept is present.

You also diagnosed the high-cardinality column explosion, walked through rare-level lumping, and built frequency encoding, so you know exactly what price information both methods trade away. In the next lesson, you will build target encoding without leakage to keep price differences inside one compact column.
