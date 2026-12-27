---
title: "Model Interpretability Lesson 1: Global vs Local Explanations"
description: "See why dataset-wide feature importance can disagree with a single case, decompose linear predictions into exact additive contributions in base R, and choose the right explanation level."
post_type: "LESSON"
curriculum_id: "6.110.1"
course_id: "ds-interpretability"
course_title: "Model Interpretability in R"
course_lesson: "1"
course_total: "6"
course_landing: "R-Interpretability-Course.html"
course_prev: ""
course_next: "Permutation-and-Drop-Column-Importance.html"
lesson_access: "free"
webr: true
mathjax: false
target_minutes: "15"
catalog_blurb: "Separate portfolio-wide feature importance from exact per-case contributions in R"
---

=== step === cover
## Global vs Local Explanations

<img src="www/lesson-scenes/Global-vs-Local-Explanations.webp" alt="A tabletop balance scale tilted sharply down on the right, where a tiny stack of amber overdue envelopes outweighs a sturdy emerald-awning bakery storefront on the left" class="lesson-scene-img">

A neighborhood credit union scores 120 small-business equipment loans from 0 (lowest risk) to 100 (highest risk) using four facts: annual revenue, years operating, debt ratio, and recent late invoices.

Across all 120 applicants, the average predicted risk score is **42**. Annual revenue and years operating top the importance list, while late invoices rank dead last because **110 of 120 applicants (92%)** have 0 or 1.

Then a **9-year-old bakery** with strong revenue gets flagged at **78**, a **+36-point jump** above average, driven by **6 recent late invoices** worth **+30** points alone. How can the dead-last global feature dominate one specific score?

=== step === concept
## Two Different Questions About a Model

The credit union's loan committee and the bakery's loan officer are not asking the same question. One wants a bird's-eye view across all 120 applications. The other needs to explain one single score on a phone call.

- A **global explanation** summarizes which features matter most across the entire dataset on average.
- A **local explanation** breaks down which features pushed one specific case's prediction away from the baseline average.

| Level | Core question | Audience | Credit-union answer |
| --- | --- | --- | --- |
| Global | Which inputs move scores most across all 120 shops? | Loan committee, model auditors | Revenue and years operating lead; late invoices rank last |
| Local | Why did this bakery score 78 instead of 42? | Loan officer, applicant | Six late invoices alone drove +30 of the +36-point jump |

Neither answer is wrong. They just zoom to different levels of the same model.

=== step === quiz
## Quick Check: Portfolio vs. Single Applicant

Match each credit-union question to the explanation level it asks for.

::match {"gate":true, "prompt":"Match each question to the right concept:", "pairs":[["Which feature moves risk scores most across all 120 shops?","Global explanation"],["Why did the bakery score 78 instead of 42?","Local explanation"],["What starting score anchors every individual breakdown?","Baseline average (42)"]], "ok":"Exactly right. Global covers the whole portfolio, local covers one row, and the baseline average is where local breakdowns begin.", "no":"Look at scope: questions about all 120 shops are global, questions about one bakery are local, and 42 is the starting average."}
::hint Ask whether the question is about all applicants together, one applicant alone, or the starting reference point.

=== step === concept
## Simulating the 120 Loan Applicants

To trace the opening puzzle in numbers, let us simulate the credit union's 120-applicant table in pure base R before fitting any model.

- `set.seed(55)` fixes the random draw so everyone gets the same 120 shops.
- `rnorm()`, `sample()`, and `rep()` generate the four feature columns, with `rnorm(n, 0, 2.0)` adding small random noise of mean 0 and SD 2 to the risk scores.
- `pmax()` and `pmin()` clamp values to realistic bounds, and `n - 1` generates the remaining 119 simulated shops after placing the bakery in Row 1.

```r-static
# Simulate the 120-applicant loan table and inspect Row 1
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
print(loans[1, ])
#>   annual_revenue_k years_operating debt_ratio_pct late_invoices risk_score
#> 1              480               9             68             6         79
```

Row 1 is our 9-year-old bakery (`$480k` annual revenue, `9` years operating, `68%` debt ratio, and `6` recent late invoices) with `risk_score = 79` (recorded score; on the next slide our linear model predicts 77.90, rounded to 78).

=== step === concept
## Fitting the Risk Model in R

Now fit a linear regression model with `lm()` to inspect Row 1, the four fitted slopes, and the average predicted risk score. Below, `unname()` drops the row-number label from `predict()`, and `summary(fit)$r.squared` extracts R-squared from `summary(fit)`.

```r
# Build the 120-applicant loan dataset and fit a linear risk model
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
print(loans[1, ])
#>   annual_revenue_k years_operating debt_ratio_pct late_invoices risk_score
#> 1              480               9             68             6         79
print(round(coef(fit), 3))
#>      (Intercept) annual_revenue_k  years_operating   debt_ratio_pct
#>           62.881           -0.081           -2.061            0.591
#>    late_invoices
#>            5.362
print(c(
  avg_pred = round(mean(predict(fit)), 2),
  bakery_pred = round(unname(predict(fit, newdata = loans[1, ])), 2),
  r_squared = round(summary(fit)$r.squared, 3)
))
#>    avg_pred bakery_pred   r_squared
#>      41.840      77.900       0.986
```

Notice that `79` is the bakery's recorded `risk_score`, while `77.90` is the model's prediction, leaving a `1.10`-point gap (the **residual**). In `coef(fit)`, negative slopes lower predicted risk and positive slopes raise it.

The model explains almost all variation in risk score (`r_squared = 0.986`). For quick reading, we rounded `41.84` to **42**, `77.90` to **78**, and their `+36.06` gap to **+36** on the opening slide; in R, we keep the exact decimals.

=== step === quiz
## Quick Check: What a Negative Slope Means

In `coef(fit)` above, the fitted slope on `annual_revenue_k` is `-0.081` and the slope on `late_invoices` is `+5.362`.

What does the negative slope `-0.081` on `annual_revenue_k` mean in this risk model?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because the slope is negative, each extra $1,000 of annual revenue lowers the predicted risk score by 0.081 points, holding the other features constant.", "no":"Check the sign of the slope: positive slopes raise predicted risk, while negative slopes lower predicted risk as the feature increases."}
- Higher annual revenue raises the predicted risk score
- Higher annual revenue lowers the predicted risk score
- Annual revenue has almost no effect compared with every other feature
- Higher annual revenue means the model fit is weaker
::hint Look only at the minus sign in front of -0.081 before thinking about magnitude.
::hint When a feature rises by 1 unit, holding the other features constant, the prediction changes by its slope.

=== step === concept
## Why Raw Slopes Mislead

::prose-only compares raw slope units in text before the next chart and table

Now suppose the loan committee tries to rank those slopes directly.

Recall the slopes from `coef(fit)`: the slope on `late_invoices` is `+5.362`, while the slope on `annual_revenue_k` is only `-0.081`, over 66 times smaller in size.

You cannot rank raw slopes side by side because **every column uses a different unit**. Adding `1` to `annual_revenue_k` adds just `$1,000` of yearly sales, whereas one standard deviation across these 120 rows is `$118.15k`.

Adding `1` to `late_invoices` adds a full extra late bill, while its standard deviation is only `0.84`. We will compute these exact standard deviations in R right after a quick check.

=== step === concept
## Putting Every Feature on the Same Scale

::prose-only explains the unit-cancellation formula in text before the R computation

Look at a third feature, `years_operating`, to see how units cancel. A slope measures risk points per one-unit change, so multiplying its fitted slope of `-2.061` risk points per year by its `3.72`-year standard deviation (computed in R after the quick check) cancels years and gives `-7.67` risk points (size `7.67`).

To put all four features on the same **risk-score-points scale**, multiply each feature's slope (`beta_j`) by the standard deviation of feature column `j` (`sd(x_j)`) and drop the minus sign with `abs()`. That gives the **standardized effect magnitude**, `abs(beta_j * sd(x_j))`: how many risk points a typical one-SD move shifts the score.

=== step === quiz
## Predict the Global Ranking

Without running the code, predict what R prints when comparing revenue against late invoices by standardized effect magnitude. Here `which.max()` returns the position of the largest value, and `names()` pulls out its label.

::predict {"correct":2, "gate":true, "code":"b <- c(rev = -0.081, late = 5.362)\ns <- c(rev = 118.15, late = 0.84)\nnames(which.max(abs(b * s)))", "ok":"Spot on. abs(-0.081 times 118.15) is about 9.57, which beats abs(5.362 times 0.84) at about 4.50.", "no":"Multiply each slope by its own sd first, then drop the minus sign with abs() before picking the larger number."}
- `"late"`
- `"rev"`
- Both tie because units cancel out
::hint Check the rough products: 0.08 times 120 is near 9.6, while 5.4 times 0.8 is near 4.3.

=== step === concept
## Computing the Global Importance Table

Now let R compute `abs(b * sds)` for all four features and rank them side by side. In the script, `sapply()` applies `sd` to each feature column, and `order(-global_tbl$global_abs_effect)` sorts the rows from high to low.

```r
# Compare raw slopes against standardized global importance
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
sds <- sapply(loans[, feat_cols], sd)
global_tbl <- data.frame(
  raw_beta = round(b, 3),
  sd = round(sds, 2),
  global_abs_effect = round(abs(b * sds), 2)
)
print(global_tbl[order(-global_tbl$global_abs_effect), ])
#>                  raw_beta     sd global_abs_effect
#> annual_revenue_k   -0.081 118.15              9.54
#> years_operating    -2.061   3.72              7.67
#> debt_ratio_pct      0.591  12.35              7.30
#> late_invoices       5.362   0.84              4.53
```

The top and bottom swap completely. `annual_revenue_k` climbs from smallest raw slope (ignoring sign) to **#1 globally** (`9.54` points per SD), followed by `years_operating` (`7.67`) and `debt_ratio_pct` (`7.30`), while `late_invoices` sinks to **#4 dead last** (`4.53`). Both `9.54` and `4.53` differ slightly from the rounded quick-check values (`9.57` and `4.50`) because R computes them with full unrounded decimals.

Note that `annual_revenue_k` shows an observed SD of `118.15`, slightly below the simulation's `sd = 125` setting because of chance variation and clamping at `120`.

=== step === widget
## Why Late Invoices Rank Last Globally

A single number (`sd = 0.84`) hides what `late_invoices` actually looks like across the 120 applicants. Toggle between `bar` and `point` below, then press **Run** to draw the exact applicant counts with ggplot2. Compare the tall pile at 0 and 1 late invoices (110 of 120 applicants) against the single isolated applicant far out at 6 late.

::widget chart-plotter {"data":[{"x":"0 late","y":88},{"x":"1 late","y":22},{"x":"2 late","y":7},{"x":"3 late","y":2},{"x":"4 late","y":0},{"x":"5 late","y":0},{"x":"6 late","y":1}], "geoms":["bar","point"], "x":"late_invoices", "y":"applicants", "code":{"bar":"ggplot(df, aes(late_invoices, applicants)) +\n  geom_col()", "point":"ggplot(df, aes(late_invoices, applicants)) +\n  geom_point(size = 3)"}}

Almost the whole portfolio crowds onto the left: `88` shops have `0` late invoices and `22` have `1`, totaling **110 of 120 applicants (91.7%, about 92%)**. With so little spread across everyone, `late_invoices` barely moves the typical shop, so it sinks to #4 on the global chart. Our bakery is that lone sliver standing far out at `6 late`.

=== step === quiz
## Quick Check: Estimate a Local Contribution

To flip from portfolio spread (`sd`) to one bakery's score, swap `sd` for **how far this shop sits from the portfolio average**, so that a feature sitting at the portfolio average contributes 0.

Before revisiting `late_invoices` and its `+30` impact from the opening slide, try `debt_ratio_pct`. The bakery sits at `68%` versus the portfolio average of `38.86%`, which R will compute shortly. That is a gap of `+29.14` percentage points, with a fitted slope near `+0.591`.

Before R prints the full breakdown, estimate how many risk points `debt_ratio_pct` adds to the bakery's score.

::slider-guess {"gate":true, "min":0, "max":35, "step":0.5, "start":8, "answer":17, "tol":2, "label":"Slope is 0.591 points per pct, and gap is 29.14 (68 minus 38.86). Estimate the contribution:", "unit":" pts", "ok":"Right in the pocket. 0.591 times 29.14 is 17.22 points (exact unrounded fitted value is +17.22).", "no":"Try quick mental math: 0.6 times 29 is 17.4, and the unrounded product lands at 17.22."}
::hint Multiply the slope (about 0.6) by the bakery's distance from average (68 minus 38.86, about 29).

=== step === concept
## Flipping From Portfolio Average to One Bakery

Here is why the global ranking sharply reshuffles when the loan officer opens the bakery's file. Global importance multiplies each slope by the **portfolio's typical spread (sd)**. A local explanation swaps `sd` for **how far this one applicant sits from the portfolio average**, just as you estimated for `debt_ratio_pct` (`+17.22` points on the right side of the diagram below).

<img src="www/lesson-diagrams/Global-vs-Local-Explanations/global-vs-local-ranks.svg" alt="Slope diagram comparing global importance rank across all 120 applicants against local impact rank for the bakery, highlighting late_invoices jumping from rank 4 dead last globally (4.53 pts per SD) to rank 1 locally (+30.02 pts)" class="lesson-diagram">

The biggest jump happens on `late_invoices`. Across the 120 applicants, the average `late_invoices` is `0.40` (computed in R shortly; you can also check `0.40` from the earlier counts of 88 at 0, 22 at 1, 7 at 2, 2 at 3, and 1 at 6: `(22*1 + 7*2 + 2*3 + 1*6) / 120 = 48 / 120`).

The bakery has `6` late invoices, which is `+5.60` above average, over six standard deviations above the mean (since `sd = 0.84`, `5.60 / 0.84` is about `6.7` SDs).

Multiplying `+5.60` by the unrounded fitted slope (displayed as `+5.362`) creates a **+30.02-point surge**, sending the #4 global feature straight to **#1** for this bakery.

=== step === concept
## The Exact Additive Contribution Formula

That single multiplication generalizes into a clean rule for any feature `j` and any single applicant `i` in an additive linear model (no interaction terms multiplying two features together):

`contribution_j = beta_j * (x_ij - mean(x_j))`

Here `beta_j` is feature `j`'s fitted slope, `x_ij` is applicant `i`'s value for feature `j`, and `mean(x_j)` is feature `j`'s average across all 120 rows.

Centering each feature at `mean(x_j)` gives two guarantees. First, any feature sitting right at the portfolio average contributes exactly `0`. Second, starting at `baseline` (the average prediction across all 120 applicants, **41.84**) and adding all four contributions reproduces `predict(fit, newdata = row)` **exactly**.

=== step === concept
## Computing the Bakery's Four Contributions

Now let R compute the portfolio averages `mu` and all four contributions for Row 1. In the code below, `colMeans()` computes each feature column's portfolio average, and `unlist()` converts the 1-row data frame `loans[1, feat_cols]` into a plain numeric vector so R can subtract `mu` element by element.

```r
# Compute portfolio averages mu and Row 1's four additive contributions
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
print(round(mu, 2))
#> annual_revenue_k  years_operating   debt_ratio_pct    late_invoices
#>           396.64             6.84            38.86             0.40
contrib <- b * (unlist(loans[1, feat_cols]) - mu)
print(round(contrib, 2))
#> annual_revenue_k  years_operating   debt_ratio_pct    late_invoices
#>            -6.73            -4.45            17.22            30.02
```

Here is what each printed contribution says for the bakery:

- `annual_revenue_k` (`-6.73`): strong revenue (`$480k` vs `$396.64k` avg) lowers risk by `6.73` points.
- `years_operating` (`-4.45`): nine years operating (`9` vs `6.84` avg) lowers risk by `4.45` points.
- `debt_ratio_pct` (`+17.22`): high debt (`68%` vs `38.86%` avg) raises risk by `17.22` points.
- `late_invoices` (`+30.02`): six late invoices (`6` vs `0.40` avg) raise risk by `30.02` points.

=== step === quiz
## Quick Check: Read the Four Contributions

For our bakery, the four printed contributions are: `annual_revenue_k = -6.73`, `years_operating = -4.45`, `debt_ratio_pct = +17.22`, and `late_invoices = +30.02`.

Which feature **pulls the bakery's risk score down** the most?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. A negative contribution lowers predicted risk, and annual_revenue_k (-6.73) pulls the score down more than years_operating (-4.45).", "no":"Look for the most negative contribution: positive values raise the risk score, while negative values pull it down."}
- `late_invoices` (`+30.02`)
- `debt_ratio_pct` (`+17.22`)
- `annual_revenue_k` (`-6.73`)
- `years_operating` (`-4.45`)
::hint Lower risk corresponds to a negative contribution, not a positive one.
::hint Between the two negative numbers (-6.73 and -4.45), pick the one farther below zero.

=== step === concept
## Why the Baseline Replaces the Raw Intercept

::prose-only splits one revenue term algebraically before the baseline-shift table

You may wonder why local breakdowns start at 41.84 instead of the 62.88 intercept from `coef(fit)`.

A fitted linear model normally starts at its raw `(Intercept)`, which is `62.881` (rounded to `62.88`). That number describes a hypothetical shop with every feature equal to zero. The model then adds `beta_j * x_ij` for each feature.

We can split each feature term into two pieces without changing its value. For the bakery's `annual_revenue_k`, the full term is `-38.77`, from unrounded `b["annual_revenue_k"] * 480`.

The first piece is `-6.73`, the bakery's local contribution from its above-average revenue gap: `b["annual_revenue_k"] * (480 - 396.64)`. The second piece is `-32.04`, the average shop's revenue term from `b["annual_revenue_k"] * 396.64`, which moves into the **baseline**:

`-38.77 = -6.73 + (-32.04)`

In general symbols, every feature term splits in the exact same order, with the local contribution first and the baseline piece second:

`beta_j * x_ij = beta_j * (x_ij - mean(x_j)) + beta_j * mean(x_j)`

=== step === concept
## Shifting All Four Features Into the Baseline

Repeating that same split for all four features moves `sum(beta_j * mean(x_j))` into the **baseline**.

| Term | Calculation (full decimals) | Value |
| --- | --- | --- |
| Raw `(Intercept)` | Starting point at all zeros | `62.88` |
| `annual_revenue_k` | `-0.081 * 396.64` | `-32.04` |
| `years_operating` | `-2.061 * 6.84` | `-14.10` |
| `debt_ratio_pct` | `+0.591 * 38.86` | `+22.96` |
| `late_invoices` | `+5.362 * 0.40` | `+2.14` |
| **New baseline** | **Sum of all five rows** | **41.84** |

Each product uses R's full unrounded slope and mean. The four feature shifts sum to `-21.04`, moving the **baseline** from `62.88` straight to `41.84` (`mean(predict(fit))`, verified in R shortly).

=== step === quiz
## Quick Check: What the 41.84 Baseline Represents

In a centered local explanation, what does the `41.84` baseline represent?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Shifting each feature mean into the intercept moves the starting point from an all-zeros shop (62.88) to the average shop (41.84), which matches the average prediction across all 120 loans.", "no":"Look at the last row of the table: shifting all four feature averages into the raw intercept (62.88) gives the starting score for an average shop, not one row or its contributions."}
- The predicted risk score of an average shop and the mean of all 120 predictions
- The raw intercept predicted for a hypothetical shop with every feature at zero (`62.88`)
- The recorded risk score for the bakery before subtracting its residual (`79`)
- The combined sum of all four local contributions for a single applicant
::hint Every feature sitting at the portfolio average contributes 0, so only the baseline remains.
::hint Remember what 62.88 represents versus what happens once you shift the four feature averages into it.

=== step === concept
## Checking That the Contributions Add Up Exactly

Now verify in R that centered contributions add up exactly: start from `baseline = mean(predict(fit))`, add `sum(contrib)`, and compare the total directly against `predict(fit, newdata = loans[1, ])`.

```r
# Verify baseline + sum(contrib) matches predict() with zero mismatch
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
baseline <- mean(predict(fit))
contrib <- b * (unlist(loans[1, feat_cols]) - mu)
pred_row1 <- unname(predict(fit, newdata = loans[1, ]))
print(round(c(baseline = baseline, sum_contrib = sum(contrib), reconstructed = baseline + sum(contrib), pred_row1 = pred_row1, diff = baseline + sum(contrib) - pred_row1), 2))
#>      baseline   sum_contrib reconstructed     pred_row1          diff
#>         41.84         36.06         77.90         77.90          0.00
```

Adding `sum_contrib` (`36.06`) to `baseline` (`41.84`) reproduces `pred_row1` (`77.90`) with `diff = 0.00` (zero mismatch).

=== step === concept
## Why the Baseline Matches the Average Shop

You just saw `baseline = mean(predict(fit)) = 41.84` balance the bakery's breakdown, and here is why that average prediction also represents an average shop.

With a straight line, averaging two predictions gives the exact same score as predicting at their average input. For example, if risk starts at `30` and rises by `5` per late invoice, then `2` late invoices score `40` and `6` score `60`; their average (`50`) equals the prediction at `4` late invoices.

Because a linear model combines features with a flat straight-line formula (no curves or thresholds), the same rule holds across all 120 applicants: `mean(predict(fit))` always equals the prediction at `mu`.

To pass the named vector `mu` into `predict()`, R needs a 1-row data frame where each feature is a column. In the code below, `t(mu)` transposes `mu` into a 1-row matrix, and `as.data.frame(t(mu))` turns that row into the data frame `newdata` expects.

```r
# Verify that mean(predict(fit)) equals the prediction at the average shop
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
mu <- colMeans(loans[, feat_cols])
baseline <- mean(predict(fit))
avg_shop <- as.data.frame(t(mu))
pred_at_mu <- unname(predict(fit, newdata = avg_shop))
print(round(c(mean_pred = baseline, pred_at_mu = pred_at_mu), 4))
#>  mean_pred pred_at_mu
#>    41.8417    41.8417
```

Both numbers match identically (`41.8417`), confirming that averaging a linear model's predictions is the same as evaluating the fitted line at the portfolio averages.

=== step === quiz
## Put the Decomposition Steps in Order

Arrange the four steps needed to decompose a single linear-model prediction from scratch.

::reorder {"gate":true, "prompt":"Drag the steps into the order you run them:", "ok":"Clean workflow. Slopes and averages come first, centered contributions come next, and checking against predict() confirms exact additivity.", "no":"Remember you need the slopes and portfolio means before you can subtract averages, and you sum contributions at the end to verify against predict()."}
- Fit the linear model with lm() and extract the feature slopes
- Compute each feature's portfolio mean and the baseline mean prediction
- Multiply each slope by the gap between this row's value and the portfolio mean
- Add sum(contrib) to the baseline mean and verify it matches predict()
::hint Start with fitting the model and finish by verifying the reconstructed score against predict().

=== step === concept
## Watching the Four Bars Sum to 78

Seeing the signed contributions lined up like stepping stones makes the bakery's story immediately clear. Green bars pull risk down below the previous step; amber bars push risk up.

<img src="www/lesson-diagrams/Global-vs-Local-Explanations/bakery-waterfall.svg" alt="Waterfall chart starting at the 41.84 baseline mean prediction, subtracting 6.73 for annual_revenue_k and 4.45 for years_operating, adding 17.22 for debt_ratio_pct and 30.02 for late_invoices, and landing exactly at 77.90" class="lesson-diagram">

Starting from the `41.84` baseline, the bakery's strengths genuinely helped: strong revenue (`$480k` vs `$396.64k` avg) pulled the score down by `6.73` (**-6.73**), and nine years operating (`9` vs `6.84` avg) pulled it down by `4.45` (**-4.45**), dropping the score to `30.66`.

Then high debt ratio (`68%` vs `38.86%` avg) pushed it up **+17.22** to `47.88`, and six late invoices (`6` vs `0.40` avg) surged **+30.02** to **77.90**.

Notice one boundary worth keeping straight: these four bars decompose the model's *prediction* (`77.90`), not the small `1.10`-point gap (residual) between `77.90` and the raw recorded score (`79`).

=== step === tryit
## Try It: Decompose the Bakery Prediction

Fill in the two `____` blanks below to reproduce the bakery's exact additive decomposition in base R. Remember to convert the single-row data frame `bakery` into a numeric vector (with `unlist(bakery)` or `as.numeric(bakery)`) before subtracting `mu`, then add `sum(contrib)` to `baseline`.

```r
# Set up the 120-applicant loan dataset and fitted linear model
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
bakery <- loans[1, feat_cols]
baseline <- mean(predict(fit))

# 1. Multiply slopes b by (bakery values minus portfolio mean mu)
contrib <- ____

# 2. Add the sum of contrib to baseline
reconstructed <- ____

print(round(c(reconstructed = reconstructed, predict_row1 = unname(predict(fit, newdata = loans[1, ]))), 2))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*contrib[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*contrib[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*reconstructed[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*reconstructed[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*reconstructed[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcontrib\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*contrib[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*contrib[ \\t]*(?:<-|=)[ \\t]*(?:b[ \\t]*\\*[ \\t]*[(][ \\t]*(?:(?:base::)?unlist[ \\t]*[(][ \\t]*bakery(?:[ \\t]*,[ \\t]*use\\.names[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t]*[)]|(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*bakery[ \\t]*[)])[ \\t]*-[ \\t]*mu[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?unlist[ \\t]*[(][ \\t]*bakery(?:[ \\t]*,[ \\t]*use\\.names[ \\t]*=[ \\t]*(?:FALSE|F))?[ \\t]*[)]|(?:base::)?as\\.numeric[ \\t]*[(][ \\t]*bakery[ \\t]*[)])[ \\t]*-[ \\t]*mu[ \\t]*[)][ \\t]*\\*[ \\t]*b)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*reconstructed[ \\t]*(?:<-|=)[ \\t]*(?:baseline[ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*contrib(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*contrib(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*\\+[ \\t]*baseline)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match! Both reconstructed and predict_row1 print 77.9, confirming that your additive contributions account for every point.", "no":"Check both blanks: subtract mu from unlist(bakery) inside parentheses before multiplying by b, then add sum(contrib) to baseline."}
::hint For the first blank, wrap unlist(bakery) - mu in parentheses and multiply by b.
::hint For the second blank, combine baseline with sum(contrib) using +.
::solution
```r
# Set up the 120-applicant loan dataset and fitted linear model
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
bakery <- loans[1, feat_cols]
baseline <- mean(predict(fit))

contrib <- b * (unlist(bakery) - mu)
reconstructed <- baseline + sum(contrib)
print(round(c(reconstructed = reconstructed, predict_row1 = unname(predict(fit, newdata = loans[1, ]))), 2))
#> reconstructed  predict_row1
#>          77.9          77.9
```

=== step === concept
## Does This Flip Only Happen Once?

You might wonder whether the bakery is a lone freak case. Let us loop through all 120 applicants and record which feature carries the largest absolute contribution for each individual shop.

In the code below, `character(n)` pre-allocates an empty text vector of length `120`, and `seq_len(n)` generates row indices `1` through `120`. Inside the loop, `which.max()` finds the position of the largest absolute contribution, and `table()` counts how many applicants each feature leads.

```r
# Count which feature is the #1 local driver across all 120 applicants
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])

top_local <- character(n)
for (i in seq_len(n)) {
  cc <- b * (unlist(loans[i, feat_cols]) - mu)
  top_local[i] <- feat_cols[which.max(abs(cc))]
}
print(table(top_local))
#> top_local
#> annual_revenue_k   debt_ratio_pct    late_invoices  years_operating
#>               47               27                7               39
```

Every single feature wins at least a few cases: `annual_revenue_k` (global #1) leads `47`, `years_operating` (global #2) leads `39`, `debt_ratio_pct` (global #3) leads **27**, and `late_invoices` (global #4) leads `7` of the `120` applicants.

=== step === concept
## Zooming In on One Debt-Driven Shop

To see another flip up close, let us inspect **Row 6**, the first applicant in the table where globally #3 `debt_ratio_pct` becomes the #1 local driver.

```r
# Inspect Row 6 and its four additive contributions
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])

print(loans[6, ])
#>   annual_revenue_k years_operating debt_ratio_pct late_invoices risk_score
#> 6              295              10             69             1         64
print(round(b * (unlist(loans[6, feat_cols]) - mu), 2))
#> annual_revenue_k  years_operating   debt_ratio_pct    late_invoices
#>             8.21            -6.51            17.81             3.22
```

For this 10-year business, `debt_ratio_pct` (`69%` vs `38.86%` avg) wins locally at **+17.81 points**, pushing its predicted score from `41.84` up to `64.57` (`41.84 + 8.21 - 6.51 + 17.81 + 3.22 = 64.57`).

=== step === tryit
## Try It: Verify Row 6's Top Local Driver

Row 6's contributions are already saved in `contrib6`. Fill in the `____` blank using `abs()`, `which.max()`, and `names()` (or indexing `feat_cols[...]`) to return the character name of the feature with the biggest absolute local impact.

```r
# Set up the 120-applicant loan dataset and Row 6 contributions
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
contrib6 <- b * (unlist(loans[6, feat_cols]) - mu)

# Find the name of the feature with the largest absolute contribution for Row 6
top_driver <- ____

print(top_driver)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*top_driver[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*top_driver[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*top_driver[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*[)]|(?:(?:base::)?names[ \\t]*[(][ \\t]*contrib6[ \\t]*[)]|feat_cols)[ \\t]*\\x5B[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\x5D|(?:base::)?names[ \\t]*[(][ \\t]*contrib6[ \\t]*\\x5B[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\x5D[ \\t]*[)]|(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?sort[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D|(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?sort[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D[ \\t]*[)]|contrib6[ \\t]*\\|>[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)]|(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)])|[(][ \\t]*(?:(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*[)]|(?:(?:base::)?names[ \\t]*[(][ \\t]*contrib6[ \\t]*[)]|feat_cols)[ \\t]*\\x5B[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\x5D|(?:base::)?names[ \\t]*[(][ \\t]*contrib6[ \\t]*\\x5B[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\x5D[ \\t]*[)]|(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?sort[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D|(?:base::)?names[ \\t]*[(][ \\t]*(?:base::)?sort[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*,[ \\t]*decreasing[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)][ \\t]*\\x5B[ \\t]*1L?[ \\t]*\\x5D[ \\t]*[)]|contrib6[ \\t]*\\|>[ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)]|(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?which\\.max[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)]|(?:base::)?which\\.max[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*contrib6[ \\t]*[)][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?names[ \\t]*[(][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Confirmed: debt_ratio_pct ranks #3 globally yet leads Row 6 locally (+17.81 points).", "no":"Compute abs(contrib6) first so negative contributions count fairly, find the winner with which.max(), and return its name with names(...) or feat_cols[...]."}
::hint Wrap contrib6 in abs() before calling which.max() so large negative pushes are not ignored.
::hint Pass which.max(abs(contrib6)) inside names(...) or use it to index feat_cols[...].
::solution
```r
# Set up the 120-applicant loan dataset and Row 6 contributions
set.seed(55)
n <- 120
late_invoices <- c(6, sample(c(rep(0, 88), rep(1, 22), rep(2, 7), rep(3, 2))))
years_operating <- c(9, pmax(1, round(rnorm(n - 1, mean = 6.5, sd = 3.8))))
annual_revenue_k <- c(480, pmax(120, round(rnorm(n - 1, mean = 400, sd = 125))))
debt_ratio_pct <- c(68, pmin(85, pmax(10, round(rnorm(n - 1, mean = 38, sd = 12)))))
risk_score <- round(62 - 0.08 * annual_revenue_k - 2.0 * years_operating + 0.60 * debt_ratio_pct + 5.36 * late_invoices + rnorm(n, 0, 2.0))
loans <- data.frame(annual_revenue_k, years_operating, debt_ratio_pct, late_invoices, risk_score)
fit <- lm(risk_score ~ annual_revenue_k + years_operating + debt_ratio_pct + late_invoices, data = loans)
feat_cols <- c("annual_revenue_k", "years_operating", "debt_ratio_pct", "late_invoices")
b <- coef(fit)[feat_cols]
mu <- colMeans(loans[, feat_cols])
contrib6 <- b * (unlist(loans[6, feat_cols]) - mu)

top_driver <- names(which.max(abs(contrib6)))
print(top_driver)
#> [1] "debt_ratio_pct"
```

=== step === quiz
## Check What Changes Global vs. Local

Select **all** statements that are TRUE for our credit-union linear model.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right on both counts. Low spread shrinks global importance even when a slope is huge, and centered linear contributions always sum from the baseline mean to predict().", "no":"Re-check both false statements: global and local winners frequently disagree, and raw slopes cannot be compared across mixed units like dollars and counts."}
- A feature with a huge slope can still rank dead last globally if almost every applicant shares nearly the same value
- In a well-fitted linear model, the #1 global feature must also be the #1 local driver for every row
- For any single row, the baseline mean prediction plus the sum of its additive contributions equals predict()
- Comparing raw slopes in coef(fit)[feat_cols] ranks global importance fairly across dollar, year, and count columns
::hint Remember why late_invoices ranked #4 globally even with a +5.362 slope, and think about Row 1 and Row 6.

=== step === concept
## Choosing Global vs. Local for Real Decisions

Once you know both tools exist, choosing the right one comes down to the decision sitting in front of you.

| Stakeholder question | Level | Why |
| --- | --- | --- |
| Which fields should the credit union audit for overall risk policy? | Global | Policy applies to all 120 applicants together |
| Why was this specific bakery flagged at 78 for review? | Local | One applicant needs its own exact point breakdown |
| Which rare metric is safe to stop collecting? | Global (check rare local cases too) | Rare spikes barely move averages yet still drive edge cases |
| Why did a flagged score look surprising to a loan officer? | Both | Global sets expectations; local exposes the outlier driving this case |

One important boundary: exact `beta_j * (x_ij - mean(x_j))` additivity holds automatically for linear models without interaction terms (terms that multiply two features together). Later lessons in this course cover how to measure global importance and local explanations for flexible nonlinear models where slopes are no longer constant.

=== step === quiz
## Check: Lock In the Contrast

Fill in the four blanks to lock in the contrast between the two levels.

::fill-blank {"gate":true, "prompt":"When auditors ask which inputs drive risk scores across all 120 applicants, show a ___ explanation built from slopes scaled by each feature's ___. When the bakery asks why its own score jumped from 42 to 78, show a ___ explanation built from each feature's distance from the ___.", "blanks":["global","standard deviation","local","portfolio mean"], "bank":["global","local","standard deviation","portfolio mean","raw slope","residual"], "ok":"All four locked in. Global scales by portfolio spread; local scales by one row's gap from the portfolio mean.", "no":"Pair global with the feature's standard deviation across all 120 rows, and pair local with one applicant's gap from the portfolio mean."}
::hint Match the portfolio-wide question to the portfolio-wide spread metric, and the single-row question to the distance from average.

=== step === quiz
## One Last Sanity Check

A new applicant matches the portfolio average on every feature except `years_operating`, which is `2` years above average. If the slope on `years_operating` is `-2.06`, what is that shop's predicted risk score relative to the `41.84` baseline?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact. All other three contributions are 0, and -2.06 times 2 = -4.12, bringing 41.84 down to 37.72.", "no":"Multiply the slope (-2.06) by the gap (+2) to get the contribution, then add it to the 41.84 baseline."}
- `2.06` below baseline (`39.78`)
- `4.12` below baseline (`37.72`)
- `+4.12` above baseline (`45.96`)
- You cannot tell without knowing the other three slopes
::hint Every feature sitting exactly at the portfolio mean contributes 0, leaving only years_operating.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Interpretable Machine Learning: Taxonomy of Interpretability Methods](https://christophm.github.io/interpretable-ml-book/taxonomy-of-interpretability-methods.html)
- [Interpretable Machine Learning: Linear Regression](https://christophm.github.io/interpretable-ml-book/limo.html)
- [R Documentation: lm (Fitting Linear Models)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- [R Documentation: predict.lm (Predict Method for Linear Model Fits)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html)

=== step === complete
## You Can Now Explain Models at Both Levels

You can now separate global importance (standardized effects across all applicants) from local explanations (exact per-feature contributions for one case) and prove in base R why a globally #3 or #4 feature can dominate a single row.

You also decomposed a linear prediction into `baseline + sum(beta_j * (x_ij - mean(x_j)))`, verified exact additivity against `predict()`, and matched stakeholder questions to the right explanation level.

Next up, you will move beyond linear slopes and measure feature importance for any model by permuting and dropping columns.
