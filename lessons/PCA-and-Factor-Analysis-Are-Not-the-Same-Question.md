---
title: "Multivariate Measurement and Missing Data Lesson 2: PCA vs. Exploratory Factor Analysis"
description: "See why PCA compresses total variance (1s on the diagonal) while exploratory factor analysis models shared variance plus item noise, using prcomp() and factanal() in base R."
catalog_blurb: "Contrast total vs shared variance and choose PCA or factor analysis"
post_type: "LESSON"
curriculum_id: "4.150.2"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "11"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "2"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "Several-Outcomes-at-Once.html"
course_next: "Does-Your-Scale-Measure-Anything.html"
---

=== step === cover
## PCA vs. Exploratory Factor Analysis

<img src="www/lesson-scenes/PCA-and-Factor-Analysis-Are-Not-the-Same-Question.svg" alt="Uneven vintage balance scale contrasting clean shared hotel sleep comfort on the raised left pan with a desk bell surrounded by scattered noise spheres on the lowered right pan" class="lesson-scene-img">

Maya reviews 200 guest surveys at Harborview Inn. Each guest rated 6 parts of a stay from 1 to 10: three questions about sleeping well and three about the front desk (including local dining tips).

Maya runs both principal component analysis (PCA) and exploratory factor analysis (EFA) on those same ratings, asking for two summaries. One says two summaries capture roughly three-quarters of the variation and weight local dining tips noticeably. The other says two themes explain about two-thirds and treat tips as mostly noise.

Why do two tools fed the exact same 200 surveys disagree on both how much two dimensions explain and how much weight to give local tips?

=== step === concept
## Two Clusters, One Noisy Item

Start with the data Maya actually holds. We simulate 200 stays so we know the two true hidden scores underneath: overall sleep comfort (`sleep`) and front-desk warmth (`staff`), plus random noise for each question.

In the code below, `pmin(10, pmax(1, ...))` clamps every rating to the 1-to-10 survey scale, `head(hotel, 4)` shows the first 4 stays (each row is one guest's 6 ratings on the 1-to-10 scale), and `round(cor(hotel), 2)` prints the 6-by-6 correlation matrix rounded to 2 decimal places.

```r
# Simulate 200 hotel guest surveys and inspect the correlation matrix
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
head(hotel, 4)
R <- cor(hotel); round(R, 2)
#>   bed quiet shades welcome help tips
#> 1 6.2   5.8    5.0     7.2  7.5  5.0
#> 2 6.4   6.5    7.2     4.4  5.1  7.9
#> 3 4.9   5.4    5.9     7.5  7.3  7.9
#> 4 7.3   6.2    6.9     6.7  5.7  3.3
#>          bed quiet shades welcome help tips
#> bed     1.00  0.85   0.74    0.02 0.10 0.03
#> quiet   0.85  1.00   0.74    0.05 0.10 0.10
#> shades  0.74  0.74   1.00    0.05 0.14 0.08
#> welcome 0.02  0.05   0.05    1.00 0.74 0.30
#> help    0.10  0.10   0.14    0.74 1.00 0.28
#> tips    0.03  0.10   0.08    0.30 0.28 1.00
```

Read those numbers in blocks. `bed`, `quiet`, and `shades` move tightly together (`0.74` to `0.85`), and `welcome` tracks `help` closely (`0.74`), while links between the two blocks stay near zero (`0.02` to `0.14`).

Now look at `tips` in the bottom row. Its links with `welcome` (`0.30`) and `help` (`0.28`) are weak, because restaurant tastes vary wildly across guests.

=== step === concept
## Look Down the Diagonal

Compare two front-desk items you just saw in `R`. `welcome` correlates strongly with `help` (`0.74`), so most of its ups and downs are shared with another survey item. `tips` correlates only weakly with `welcome` (`0.30`) and `help` (`0.28`), so most of its variation is private to `tips` alone.

Yet in `R`, the diagonal entry for `welcome` is `1.00`, and the diagonal entry for `tips` is still `1.00`. Every standardized variable has a total variance of `1.00`, which splits into two pieces:

- **Communality:** the share of an item's variance explained by the hidden causes it shares with other items.
- **Uniqueness:** the leftover share belonging only to that item (specific quirks plus random measurement noise).

<img src="www/lesson-diagrams/PCA-and-Factor-Analysis-Are-Not-the-Same-Question/variance-split.svg" alt="Stacked horizontal bars showing Harborview Inn exact communalities and uniquenesses splitting total standardized variance of 1.00 for bed and quiet, shades, and tips" class="lesson-diagram">

For every standardized question, `communality + uniqueness = 1.00`. A noisy question still puts a full `1.00` on the diagonal of `R`, even when little of that `1.00` is shared.

=== step === quiz
## Quick Check: Predict the Split

In the hotel correlation matrix `R`, `bed` correlates `0.85` with `quiet` and `0.74` with `shades`. `welcome` correlates `0.74` with `help` and `0.30` with `tips`. `tips` correlates `0.30` with `welcome`, `0.28` with `help`, and `0.03` to `0.10` with the sleep items.

Which item will have the largest **uniqueness**?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Because tips only correlates 0.28 to 0.30 with other front-desk items and near zero with sleep items, most of its variance is not shared with anything else.", "no":"Look for the item whose off-diagonal correlations with the other 5 questions are smallest."}
- `bed`
- `welcome`
- `tips`
::hint High off-diagonal correlations mean high shared variance (communality), which leaves little uniqueness.
::hint `tips` has the weakest links in the whole matrix (`0.30` and `0.28`), so most of its `1.00` variance is item-specific.

=== step === concept
## Two Different Questions

That diagonal choice is the exact reason PCA and EFA disagree. Imagine summarizing the 6 standardized ratings with 2 dimensions:

- **PCA** keeps all six **1.00s on the diagonal**. It asks: how can I pack as much *total* variance (shared plus item-specific noise) as possible into 2 weighted combinations of the items?
- **Exploratory factor analysis (EFA)** replaces each diagonal `1.00` with that item's **communality** (its shared part only). It asks: what 2 hidden causes explain the *off-diagonal correlations*, while setting item-specific uniqueness aside?

<img src="www/lesson-diagrams/PCA-and-Factor-Analysis-Are-Not-the-Same-Question/diagonal-contrast.svg" alt="Side-by-side 6 by 6 correlation matrices contrasting PCA keeping 1 on every diagonal cell with exploratory factor analysis replacing each diagonal cell with its smaller shared communality while leaving off-diagonal correlations unchanged" class="lesson-diagram">

Notice what stays the same and what changes. Both methods see the identical off-diagonal correlations, but PCA tries to reproduce the noisy diagonal `1.00`s while EFA leaves each item's noise out of the factors.

=== step === quiz
## Match Each Idea to Its Method

Pair each description with the method it defines.

::match {"gate":true, "prompt":"Match each statement to PCA or EFA.", "pairs":[["Keeps 1s on the diagonal to explain total variance","PCA"],["Replaces diagonal 1s with communalities to model shared variance","EFA"],["Builds compact weighted summary scores from all variation","PCA"],["Separates hidden causes from item-specific uniqueness","EFA"]], "ok":"Exact match. PCA summarizes total variance with 1s on the diagonal, while EFA models only shared variance and keeps uniqueness separate.", "no":"Check which method treats the full 1.00 on the diagonal as signal and which isolates shared variance from uniqueness."}
::hint "Total variance" and "compact weighted summary scores" point to PCA.
::hint "Communality" and "uniqueness" belong to the latent-cause model in EFA.

=== step === concept
## Running PCA in Base R

Now run Maya's two analyses in R, starting with PCA to see where that roughly three-quarters figure comes from.

Run PCA on `hotel` with `prcomp()`. Even though every question uses a 1-to-10 scale, we pass `scale. = TRUE` so each column is standardized to variance `1.00`, matching `cor(hotel)` and how factor analysis treats the data (coming up next).

The output of `prcomp()` stores each principal component's standard deviation in `$sdev`, so `$sdev^2` gives each component's variance (often called an eigenvalue). `cumsum()` prints the running total share across components.

```r
# Run standardized PCA and inspect variance explained by each component
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
pc_var <- prcomp(hotel, scale. = TRUE)$sdev^2
prop <- pc_var / sum(pc_var)
round(data.frame(variance = pc_var, share = prop, cumulative = cumsum(prop)), 3)
#>   variance share cumulative
#> 1    2.628 0.438      0.438
#> 2    1.857 0.309      0.747
#> 3    0.820 0.137      0.884
#> 4    0.301 0.050      0.934
#> 5    0.252 0.042      0.976
#> 6    0.142 0.024      1.000
```

Look at the first two rows. PC1 captures `2.628` (`43.8%`) and PC2 captures `1.857` (`30.9%`), for a combined **74.7%** of total variance.

Notice rows 3 to 6 too. PC3 still holds `0.820` (`13.7%`), far above zero, and the remaining three PCs mop up `0.301`, `0.252`, and `0.142`. All 6 variances add up to `6.000`.

=== step === widget
## Feel the Drop: Scree Chart

A **scree plot** lines up component variances from largest to smallest so you can spot where the big signal drops off. Switch between `bar` and `line` below to view the 6 rounded variances from `pc_var` (`prcomp(hotel, scale. = TRUE)$sdev^2`), and watch for the sharp elbow drop from PC2 (`1.86`) to PC3 (`0.82`).

::widget chart-plotter {"data":[{"x":"PC1","y":2.63},{"x":"PC2","y":1.86},{"x":"PC3","y":0.82},{"x":"PC4","y":0.30},{"x":"PC5","y":0.25},{"x":"PC6","y":0.14}], "geoms":["bar","line"], "x":"component", "y":"variance", "code":{"bar":"ggplot(df, aes(component, variance)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Component\", y = \"Variance (eigenvalue)\")", "line":"ggplot(df, aes(component, variance, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Component\", y = \"Variance (eigenvalue)\")"}}

Two components stand tall (`2.63` and `1.86`), followed by a sharp drop to `0.82` at PC3. Because PCA preserves total variance (including random noise), PC3 does not drop to zero: `tips`'s leftover unshared variation mostly keeps it alive.

=== step === quiz
## Predict the Sum of Variances

`hotel` has 6 columns, and `scale. = TRUE` sets each column's variance to `1.00`. What does this line return?

::predict {"correct":3, "gate":true, "code":"sum(prcomp(hotel, scale. = TRUE)$sdev^2)", "ok":"Yes. Standardized PCA splits all total variance across the 6 components, so the 6 variances sum to exactly 6.", "no":"Remember that PCA keeps a 1.00 on every diagonal cell and drops zero variance when all components are summed."}
- `2.63` (the variance of PC1 alone)
- `4.49` (only PC1 and PC2 combined)
- `6` (one unit of variance per standardized column)
::hint Each of the 6 standardized variables brings a variance of `1.00` into PCA.
::hint Check the `variance` column in the PCA table: `2.628 + 1.857 + 0.820 + 0.301 + 0.252 + 0.142`.

=== step === concept
## Running Factor Analysis in Base R

Now fit exploratory factor analysis to the same `hotel` table with `factanal(hotel, factors = 2)`. By default, `factanal()` works on standardized correlations and applies **varimax rotation** (rotating the axes together while keeping them at right angles) to sharpen which cluster each factor tracks; we will compare it with `rotation = "none"` shortly.

In the output below, **loadings** measure how strongly each rating tracks a hidden factor on a `-1` to `+1` correlation scale, so squaring a loading gives the share of that item's variance captured by that factor. Wrapping `fa$loadings` in `unclass()` prints every loading directly instead of hiding tiny values below `0.10`.

```r
# Fit a 2-factor EFA model and inspect uniquenesses and loadings
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)

fa <- factanal(hotel, factors = 2)
round(fa$uniquenesses, 2)
round(unclass(fa$loadings), 2)
#>     bed   quiet  shades welcome    help    tips 
#>    0.15    0.14    0.36    0.20    0.31    0.88 
#>         Factor1 Factor2
#> bed        0.92    0.05
#> quiet      0.92    0.07
#> shades     0.80    0.09
#> welcome   -0.03    0.89
#> help       0.06    0.83
#> tips       0.05    0.34
```

Read the two pieces separately:

- **Uniquenesses:** `bed` (`0.15`), `quiet` (`0.14`), and `welcome` (`0.20`) have low noise, while **tips is 0.88** (88% item-specific noise).
- **Loadings:** `Factor1` tracks `bed` (`0.92`), `quiet` (`0.92`), and `shades` (`0.80`). `Factor2` tracks `welcome` (`0.89`) and `help` (`0.83`), but only **0.34** on `tips`.

=== step === concept
## Shared Variance and the Factor Fit Test

Printing the whole `fa` object with `print(fa, digits = 2, cutoff = 0)` adds two summary blocks below the uniquenesses and loadings. Passing `cutoff = 0` stops R from hiding loadings smaller than `0.10` as blank spaces.

```r
# Print the full 2-factor summary including SS loadings and fit test
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)

fa <- factanal(hotel, factors = 2)
print(fa, digits = 2, cutoff = 0)
#> 
#> Call:
#> factanal(x = hotel, factors = 2)
#> 
#> Uniquenesses:
#>     bed   quiet  shades welcome    help    tips 
#>    0.15    0.14    0.36    0.20    0.31    0.88 
#> 
#> Loadings:
#>         Factor1 Factor2
#> bed      0.92    0.05  
#> quiet    0.92    0.07  
#> shades   0.80    0.09  
#> welcome -0.03    0.89  
#> help     0.06    0.83  
#> tips     0.05    0.34  
#> 
#>                Factor1 Factor2
#> SS loadings       2.34    1.62
#> Proportion Var    0.39    0.27
#> Cumulative Var    0.39    0.66
#> 
#> Test of the hypothesis that 2 factors are sufficient.
#> The chi square statistic is 5.21 on 4 degrees of freedom.
#> The p-value is 0.267
```

- **SS loadings:** the sum of squared loadings down each factor column; dividing by 6 items gives `Proportion Var` (`2.34 / 6 = 0.39` for Factor1, `1.62 / 6 = 0.27` for Factor2).
- **Cumulative Var:** together the 2 factors explain **0.66 (66%)** of the variance, noticeably below PCA's `74.7%`.
- **Chi-square fit test:** the null hypothesis is that `2` factors are enough to reproduce the observed correlations. With `chi square = 5.21` on `4` degrees of freedom, a large p-value (`0.267 > 0.05`) is good news: there is no strong evidence against 2 factors.

=== step === concept
## Communality Plus Uniqueness Equals One

Take `tips`: its two loadings on the previous slide were `0.05` and `0.34`, so `0.05^2 + 0.34^2 = 0.12` (to two decimals) is shared, and adding its uniqueness (`0.88`) brings the row back to `1.00`. That same rule holds for every item in EFA: each row's squared loadings add up to its **communality**, and adding the item's uniqueness returns `1.00`.

Below, `rowSums()` adds the squared loadings across each row of `unclass(fa$loadings)`.

```r
# Verify communality + uniqueness = 1 for every hotel rating
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
fa <- factanal(hotel, factors = 2)
comm <- rowSums(unclass(fa$loadings)^2)
uniq <- fa$uniquenesses
round(data.frame(communality = comm, uniqueness = uniq, total = comm + uniq), 2)
round(c(sum_comm = sum(comm), sum_uniq = sum(uniq)), 2)
#>         communality uniqueness total
#> bed            0.85       0.15     1
#> quiet          0.86       0.14     1
#> shades         0.64       0.36     1
#> welcome        0.80       0.20     1
#> help           0.69       0.31     1
#> tips           0.12       0.88     1
#> sum_comm sum_uniq 
#>     3.96     2.04
```

Across all 6 items, `sum_comm = 3.96` is shared (`3.96 / 6 = 0.66`, matching `Cumulative Var`) and `sum_uniq = 2.04` sits outside the 2 factors as uniqueness. Adding them gives `sum_comm + sum_uniq = 3.96 + 2.04 = 6.00`, matching PCA's total variance.

Notice the useful shortcut too: because every row sums to `1`, `1 - fa$uniquenesses` gives the exact same communalities without squaring loadings by hand.

=== step === quiz
## Estimate the Missing Communality

In Maya's 2-factor output, `shades` has a **uniqueness** of `0.36`. Move the slider to the **communality** of `shades`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.01, "start":0.5, "answer":0.64, "tol":0.02, "label":"Communality of shades", "unit":"", "ok":"Spot on. Communality equals 1 minus uniqueness, so 1 - 0.36 = 0.64.", "no":"Use the identity communality + uniqueness = 1. Subtract 0.36 from 1."}
::hint Communality and uniqueness always add up to `1.00`.
::hint Compute `1 - 0.36`.

=== step === concept
## Testing One Factor Against Two

PCA gives you variance shares and a scree drop, so you choose how many components to keep by judgment. Because EFA is a statistical model of the correlations, `factanal()` also runs a formal test of whether `k` (the number of factors) hidden causes are enough to explain the off-diagonal correlations.

Below, `$STATISTIC` holds the chi-square misfit statistic, `$dof` holds degrees of freedom, `$PVAL` holds the p-value, and `signif(..., 3)` keeps 3 significant digits.

```r
# Compare 1-factor and 2-factor goodness-of-fit tests
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
fa1 <- factanal(hotel, factors = 1); fa2 <- factanal(hotel, factors = 2)
data.frame(
  factors = c(1, 2),
  chi_sq = round(c(fa1$STATISTIC, fa2$STATISTIC), 2),
  df = c(fa1$dof, fa2$dof),
  p_value = signif(c(fa1$PVAL, fa2$PVAL), 3)
)
#>   factors chi_sq df  p_value
#> 1       1 182.38  9 1.61e-34
#> 2       2   5.21  4 2.67e-01
```

Remember the null hypothesis says `k` factors are sufficient, so tiny `p = 1.61e-34` (`chi_sq = 182.38`) rejects 1 factor: a single theme cannot explain two separate clusters of ratings. Two factors drop misfit all the way to `chi_sq = 5.21`, and `p = 0.267` gives no strong evidence against 2 factors.

=== step === concept
## Comparing PCA and EFA Loadings on the Same Scale

Now that 2 factors fit the correlations, solve the second half of Maya's puzzle: why PCA gave `tips` more weight than EFA.

`pca$rotation` stores PCA's unrotated component weights, scaled so the squared weights in each column sum to 1 (R calls this slot `rotation` even though it is unrotated). Multiplying each column by `pca$sdev` puts PCA on the exact same `-1` to `+1` correlation scale that EFA's `fa$loadings` already use.

Below, `cbind()` lines up the 2 PCA loadings, the 2 EFA loadings, and the squared loading sum across both dimensions (`PCA_sq` vs `EFA_sq`).

```r
# Compare PCA and EFA loadings on the same correlation scale
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
pca <- prcomp(hotel, scale. = TRUE)
fa <- factanal(hotel, factors = 2)
pca_load <- cbind(PC1 = pca$rotation[, 1] * pca$sdev[1], PC2 = pca$rotation[, 2] * pca$sdev[2])
efa_load <- unclass(fa$loadings)
round(cbind(
  PCA_1 = pca_load[, 1], PCA_2 = pca_load[, 2],
  EFA_1 = efa_load[, 1], EFA_2 = efa_load[, 2],
  PCA_sq = rowSums(pca_load^2), EFA_sq = rowSums(efa_load^2)
), 2)
#>         PCA_1 PCA_2 EFA_1 EFA_2 PCA_sq EFA_sq
#> bed      0.90 -0.27  0.92  0.05   0.88   0.85
#> quiet    0.91 -0.24  0.92  0.07   0.88   0.86
#> shades   0.87 -0.20  0.80  0.09   0.79   0.64
#> welcome  0.26  0.86 -0.03  0.89   0.81   0.80
#> help     0.34  0.82  0.06  0.83   0.80   0.69
#> tips     0.23  0.51  0.05  0.34   0.32   0.12
```

Look at `PCA_sq` versus `EFA_sq` across rows. Clean items with tiny uniqueness barely move: `bed` goes from `0.88` to `0.85`, `quiet` from `0.88` to `0.86`, and `welcome` from `0.81` to `0.80`.

Noisy **tips** moves dramatically: PCA loads **0.51** on PC2 (`PCA_sq = 0.32`), while EFA loads **0.34** on Factor2 (`EFA_sq = 0.12`), nearly three times smaller in squared loading (share of variance captured by the two dimensions)!

=== step === concept
## Wait: Could Rotation Explain the Gap?

Remember `factanal()` applies varimax rotation by default while `prcomp()` does not rotate. To check whether rotation alone caused `tips` to shrink, run EFA again with `rotation = "none"`.

```r
# Check unrotated EFA loadings to isolate the effect of rotation
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
fa_none <- factanal(hotel, factors = 2, rotation = "none")
round(unclass(fa_none$loadings), 2)
#>         Factor1 Factor2
#> bed        0.92   -0.08
#> quiet      0.92   -0.06
#> shades     0.80   -0.02
#> welcome    0.10    0.89
#> help       0.18    0.81
#> tips       0.10    0.33
```

Even with `rotation = "none"`, EFA still puts `tips` at `0.33` on Factor2 (its squared loading sum stays `0.12`, far below PCA's `0.51` loading and `0.32` squared sum). That proves excluding item noise drives the drop, not rotation.

Notice what varimax actually changed: it cleaned up the small off-cluster cross-loadings, shifting `bed` on Factor2 from `-0.08` to `0.05` and `welcome` on Factor1 from `0.10` to `-0.03`.

=== step === quiz
## Which Statements Hold True?

Select every statement that matches the Harborview Inn results you just computed.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Correct. PCA keeps 74.7% vs EFA's 66%, noisy tips shrinks most from 0.32 to 0.12 in squared loading, and rotation = 'none' keeps tips near 0.33. The 2-factor test gave p = 0.267, so 2 factors were NOT rejected.", "no":"Recheck the 2-factor p-value (0.267) and compare PCA_sq vs EFA_sq for clean items versus tips."}
- Two PCA components capture more variance (`74.7%`) than two EFA factors (`66%`).
- `tips` drops far more in squared loading (`0.32` to `0.12`) than `bed` (`0.88` to `0.85`).
- The `factanal()` test rejected the 2-factor model at `p = 0.05`.
- Setting `rotation = "none"` still gives `tips` a small Factor2 loading (`0.33`).
::hint Compare `0.747` (PCA) with `0.66` (EFA), and compare `p = 0.267` with `0.05`.
::hint Notice three statements are true and one misreads the 2-factor p-value.

=== step === concept
## Inside the Reduced Matrix

You can see the diagonal effect directly in R. Copy `R` into `R_red`, then replace only the diagonal with EFA's communalities using `diag(R_red) <- comm`.

`eigen()` returns the variance sizes along a matrix's main directions, sorted from largest to smallest. Watch what happens to components 3 through 6 when we swap out the `1.00`s.

```r
# Compare eigenvalues of full R (1s on diagonal) vs reduced R (communalities)
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
R <- cor(hotel)
R_red <- R
comm <- 1 - factanal(hotel, factors = 2)$uniquenesses
diag(R_red) <- comm
round(data.frame(dim = 1:6, full_R = eigen(R)$values, reduced_R = eigen(R_red)$values), 2)
round(c(sum_full = sum(eigen(R)$values), sum_reduced = sum(eigen(R_red)$values)), 2)
#>   dim full_R reduced_R
#> 1   1   2.63      2.41
#> 2   2   1.86      1.55
#> 3   3   0.82      0.05
#> 4   4   0.30      0.02
#> 5   5   0.25     -0.02
#> 6   6   0.14     -0.05
#>    sum_full sum_reduced 
#>        6.00        3.96
```

Look at row 3. `full_R` matches the `prcomp()` variances from earlier (`2.63`, `1.86`, `0.82`, and so on), keeping `0.82` because it carries every item's unshared variance.

In `reduced_R`, dimensions 1 and 2 capture `2.41` and `1.55` (summing to `3.96`, matching EFA's total communality of `2.34 + 1.62 = 3.96`). Dimensions 3 through 6 collapse near zero (`0.05`, `0.02`, `-0.02`, `-0.05`).

Those tiny negative values at the bottom (`-0.02`, `-0.05`) are harmless artifacts of shrinking the diagonal below `1.00`. The sum tells the whole story: `6` total variance in PCA versus `3.96` shared variance in EFA.

=== step === tryit
## Try It: Run Standardized PCA

Now practice running both tools yourself, starting with standardized PCA. Complete the two blanks so `pca_fit` runs **standardized** PCA on `hotel` and `pc_var` stores each component's variance (eigenvalue). Run the code to confirm the 6 variances match `2.63 1.86 0.82 0.30 0.25 0.14`.

```r
# Complete the two blanks to run standardized PCA and get PC variances
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
pca_fit <- prcomp(hotel, scale. = ____)
pc_var <- pca_fit$sdev^____
round(pc_var, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(pca_fit|pc_var)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pc_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpca_fit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pca_fit[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pca_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?prcomp[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hotel[ \\t]*,[ \\t]*(?:center[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*)?scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)\\b(?:[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)\\b)?|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hotel(?:[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)\\b)?)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?prcomp[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hotel[ \\t]*,[ \\t]*(?:center[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*)?scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)\\b(?:[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)\\b)?|scale\\.?[ \\t]*=[ \\t]*(?:TRUE|T)\\b[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hotel(?:[ \\t]*,[ \\t]*center[ \\t]*=[ \\t]*(?:TRUE|T)\\b)?)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pc_var[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:pca_fit\\$sdev)\\s*[)]|(?:pca_fit\\$sdev))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b)\\s*[)]|(?:(?:[(]\\s*(?:pca_fit\\$sdev)\\s*[)]|(?:pca_fit\\$sdev))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Standardized prcomp() scales each item to variance 1, and squaring sdev recovers the exact variances summing to 6.", "no":"Set scale. to TRUE inside prcomp(), and square pca_fit$sdev to turn standard deviations into variances."}
::hint `prcomp()` leaves `scale.` as `FALSE` by default; pass the logical value that standardizes each column.
::hint Variance is the square of standard deviation (`^2`).
::solution
```r
# Run standardized PCA and compute component variances
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)

pca_fit <- prcomp(hotel, scale. = TRUE)
pc_var <- pca_fit$sdev^2
round(pc_var, 2)
```

=== step === concept
## Which Tool Fits Your Decision?

Now you can answer Maya's original question in one glance. Neither tool made a mistake; they answered different questions about the same 6 survey ratings.

| Question | PCA (`prcomp`) | EFA (`factanal`) |
|---|---|---|
| Main goal | Pack 6 items into fewer summary scores | Test whether hidden causes explain correlations |
| Diagonal value | `1.00` (total variance) | Communality (shared variance only) |
| Item-specific noise | Mixed into components and loadings | Separated into `uniquenesses` |
| Choosing `k` (number of components or factors) | Scree drop and cumulative variance | Goodness-of-fit test (`p_value`), loadings, scree |
| Harborview Inn use | Two compact dashboard scores tracking overall spread | Check if 2 guest themes fit and flag `tips` for rewrite |

Use **PCA** when you just want compact summary scores (at right angles, so uncorrelated) for a chart, ranking, or downstream model. Use **EFA** when your question is about the *underlying causes* behind the correlations or which survey items carry mostly noise.

=== step === tryit
## Try It: Check EFA Communalities

Complete the two blanks so `fa_fit` fits a **2-factor** EFA model on `hotel` and `comm` computes each item's communality from the uniquenesses. Run the code to verify `tips` lands at `0.12`.

```r
# Complete the two blanks to fit 2 factors and compute communalities
set.seed(101); n <- 200
sleep <- rnorm(n); staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)
fa_fit <- factanal(hotel, factors = ____)
comm <- 1 - fa_fit$____
round(comm, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fa_fit|comm)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:comm[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfa_fit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fa_fit[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fa_fit[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?factanal[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hotel[ \\t]*,[ \\t]*(?:factors[ \\t]*=[ \\t]*)?2(?:\\.0+|L)?\\b(?:[ \\t]*,[ \\t]*rotation[ \\t]*=[ \\t]*(?:\"varimax\"|\"none\"))?|factors[ \\t]*=[ \\t]*2(?:\\.0+|L)?\\b[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hotel(?:[ \\t]*,[ \\t]*rotation[ \\t]*=[ \\t]*(?:\"varimax\"|\"none\"))?)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?factanal[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?hotel[ \\t]*,[ \\t]*(?:factors[ \\t]*=[ \\t]*)?2(?:\\.0+|L)?\\b(?:[ \\t]*,[ \\t]*rotation[ \\t]*=[ \\t]*(?:\"varimax\"|\"none\"))?|factors[ \\t]*=[ \\t]*2(?:\\.0+|L)?\\b[ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?hotel(?:[ \\t]*,[ \\t]*rotation[ \\t]*=[ \\t]*(?:\"varimax\"|\"none\"))?)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*comm[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:fa_fit(?:\\$uniquenesses|\\x5B\\x5B[ \\t]*\"uniquenesses\"[ \\t]*\\x5D\\x5D))\\s*[)]|(?:fa_fit(?:\\$uniquenesses|\\x5B\\x5B[ \\t]*\"uniquenesses\"[ \\t]*\\x5D\\x5D)))|(?:base::)?rowSums[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings))\\s*[)]|(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings)))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b)\\s*[)]|(?:(?:[(]\\s*(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings))\\s*[)]|(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings)))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b))[ \\t]*[)]))\\s*[)]|(?:(?:1(?:\\.0+)?\\s*-\\s*(?:[(]\\s*(?:fa_fit(?:\\$uniquenesses|\\x5B\\x5B[ \\t]*\"uniquenesses\"[ \\t]*\\x5D\\x5D))\\s*[)]|(?:fa_fit(?:\\$uniquenesses|\\x5B\\x5B[ \\t]*\"uniquenesses\"[ \\t]*\\x5D\\x5D)))|(?:base::)?rowSums[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings))\\s*[)]|(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings)))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b)\\s*[)]|(?:(?:[(]\\s*(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings))\\s*[)]|(?:(?:(?:base::)?unclass[ \\t]*[(][ \\t]*fa_fit\\$loadings[ \\t]*[)]|fa_fit\\$loadings)))[ \\t]*(?:\\^|\\*\\*)[ \\t]*2(?:\\.0+)?\\b))[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Great job. Subtracting uniquenesses from 1 yields each item's shared variance (0.85, 0.86, 0.64, 0.80, 0.69, and 0.12 for tips).", "no":"Pass 2 to factors and subtract the plural uniquenesses component (fa_fit$uniquenesses) from 1."}
::hint Harborview Inn's survey has 2 hidden causes (`sleep` and `staff`).
::hint Check the exact plural field name in `factanal()`'s printed output above.
::solution
```r
# Fit 2-factor EFA and compute communalities from uniquenesses
set.seed(101)
n <- 200
sleep <- rnorm(n)
staff <- rnorm(n)
hotel <- data.frame(
  bed     = round(pmin(10, pmax(1, 6.8 + 1.35 * sleep + rnorm(n, 0, 0.55))), 1),
  quiet   = round(pmin(10, pmax(1, 6.5 + 1.25 * sleep + rnorm(n, 0, 0.65))), 1),
  shades  = round(pmin(10, pmax(1, 6.4 + 1.05 * sleep + rnorm(n, 0, 0.75))), 1),
  welcome = round(pmin(10, pmax(1, 7.1 + 1.15 * staff + rnorm(n, 0, 0.55))), 1),
  help    = round(pmin(10, pmax(1, 6.9 + 1.05 * staff + rnorm(n, 0, 0.65))), 1),
  tips    = round(pmin(10, pmax(1, 6.2 + 0.55 * staff + rnorm(n, 0, 1.25))), 1)
)

fa_fit <- factanal(hotel, factors = 2)
comm <- 1 - fa_fit$uniquenesses
round(comm, 2)
```

=== step === quiz
## Fill In the Decision Rule

Choose the two terms that complete Maya's rule of thumb.

::fill-blank {"gate":true, "prompt":"To pack total variance into compact dashboard scores, use ___; to test whether hidden causes explain shared correlations while separating item noise, use ___.", "blanks":["PCA","EFA"], "bank":["PCA","EFA","uniqueness","communality"], "ok":"Exactly right. PCA targets total variance for compact summary scores, whereas EFA tests latent-cause structure and sets item noise aside.", "no":"Match compact total-variance scores to the first slot and latent-cause testing to the second."}
::hint Both blanks name an analysis method, not a variance component.
::hint One method keeps 1s on the diagonal; the other models shared correlations.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats manual: prcomp](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/prcomp.html)
- [R stats manual: factanal](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/factanal.html)
- [Fabrigar et al. (1999), Evaluating the use of exploratory factor analysis, Psychological Methods](https://doi.org/10.1037/1082-989X.4.3.272)
- [Costello & Osborne (2005), Best practices in exploratory factor analysis, PARE](https://doi.org/10.7275/jyj1-4868)

=== step === complete
## Lesson Complete

You now know why PCA and exploratory factor analysis disagree on the exact same correlation matrix: PCA keeps `1.00`s on the diagonal to compress total variance, while EFA replaces the diagonal with communalities and leaves item-specific noise in uniqueness.

You ran both `prcomp(hotel, scale. = TRUE)` and `factanal(hotel, factors = 2)` in base R, verified that `communality + uniqueness = 1`, compared loadings on the same correlation scale, and matched each tool to the real practitioner question it answers.
