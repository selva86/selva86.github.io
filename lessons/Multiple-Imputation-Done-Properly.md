---
title: "Multivariate Measurement and Missing Data Lesson 7: Multiple Imputation"
description: "Learn why single imputation yields overconfident intervals under MAR missingness, then build proper multiple imputation and Rubin's rules in base R."
catalog_blurb: "Pool multiple plausible imputations to report honest missing-data uncertainty."
post_type: "LESSON"
curriculum_id: "4.150.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "7"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "MCAR-MAR-and-MNAR-Told-Apart.html"
course_next: ""
target_minutes: "13"
---

=== step === cover
## Multiple Imputation

<img src="www/lesson-scenes/Multiple-Imputation-Done-Properly.svg" alt="Two smaller solid houses with warm amber windows and one larger hollow dashed house with a question mark, spanned by a rigid caliper jaw that stops too narrow" class="lesson-scene-img">

A county weatherization analyst collects floor area and January heating bills for 120 homes. About a third of the bills are missing, mostly from larger homes on flat-budget utility plans that skip itemized monthly slips.

The analyst predicts each missing bill from square footage, adds realistic random scatter, saves one filled-in table of 120 homes, and reports a tight 95% confidence interval for the average bill. When repeated across hundreds of similar neighborhood samples, that interval misses the true average far more often than 5% of the time.

Why does filling in missing bills just once produce an overconfident interval, and how do we report uncertainty honestly when a third of the data is gone?

=== step === concept
## Meet the Missing Heating Bills

Here are the first five homes from the county weatherization records. Floor area (`sqft`) comes from tax rolls and is never blank, while the January heating bill (`bill`) drops out mostly for bigger homes.

| home | sqft | bill (USD) |
|---|---|---|
| 1 | 1132 | 229 |
| 2 | 2330 | NA |
| 3 | 1317 | 215 |
| 4 | 1792 | NA |
| 5 | 1117 | 118 |

In the full neighborhood simulation below, the true population mean January bill is $260 (`100 + 0.10 * 1600`, with average size 1,600 sq ft).

Three R helpers create the blanks: `plogis()` (from `stats`) maps a score to a probability between 0 and 1, `rbinom()` (from `stats`) flips a biased coin per home, and `ifelse()` (from `base`) inserts `NA` wherever that coin lands 1.

In R, `TRUE` counts as 1 and `FALSE` counts as 0, so `sum(is_miss)` counts the missing homes and `mean(is_miss)` gives the missing fraction.

```r
# Build 120 neighborhood homes with MAR missing heating bills
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
bill_obs <- ifelse(is_miss, NA, bill_full)
homes <- data.frame(sqft = sqft, bill = bill_obs)
c(missing_n = sum(is_miss), missing_pct = round(100 * mean(is_miss), 1),
  sqft_obs = round(mean(sqft[!is_miss]), 1), sqft_miss = round(mean(sqft[is_miss]), 1))
#>   missing_n missing_pct    sqft_obs   sqft_miss 
#>        43.0        35.8      1457.5      1856.2 
```

Out of 120 homes, 43 bills are missing (35.8%). The observed homes average 1,457.5 sq ft, while the homes missing bills average 1,856.2 sq ft, nearly 400 sq ft larger.

Because missingness tracks the observed `sqft` column rather than hidden bills directly, this is **Missing at Random (MAR)**.

=== step === concept
## Why Dropping or Averaging Fails Here

Before using regression to fill the blanks, compare three baselines on the 120 homes: the hidden full dataset (`full_hidden`), dropping blank rows (`complete_case`), and replacing blanks with the observed average (`mean_fill`).

Here `na.rm = TRUE` tells `mean()` to skip `NA`s, `sd()` measures spread, `sqrt()` takes a square root, and `rbind()` stacks the summary rows.

```r
# Compare full data, complete-case, and mean imputation on 120 homes
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
bill_obs <- ifelse(is_miss, NA, bill_full)
b_mean <- ifelse(is_miss, mean(bill_obs, na.rm = TRUE), bill_obs)

summarize_mean <- function(x) {
  se <- sd(x) / sqrt(length(x))
  c(mean = mean(x), sd = sd(x), se = se, lo = mean(x) - 1.96 * se, hi = mean(x) + 1.96 * se)
}
round(rbind(full_hidden = summarize_mean(bill_full),
            complete_case = summarize_mean(bill_obs[!is_miss]),
            mean_fill = summarize_mean(b_mean)), 2)
#>                 mean    sd   se     lo     hi
#> full_hidden   250.07 71.01 6.48 237.37 262.78
#> complete_case 234.36 65.55 7.47 219.72 249.01
#> mean_fill     234.36 52.39 4.78 224.99 243.74
```

The hidden full sample averages $250.07, and its 95% interval (`$237.37` to `$262.78`) covers the true population mean of $260. Dropping the 43 mostly larger homes drags `complete_case` down to $234.36, missing $260 entirely (`$219.72` to `$249.01`).

Mean imputation keeps that same biased $234.36 average and makes the interval worse. Plugging the same constant into 43 rows crushes `sd` from $65.55 to $52.39 and shrinks `se` to $4.78.

=== step === quiz
## Quick Check: Mean Imputation

When 43 missing heating bills are replaced with the single observed mean ($234.36), why does the standard error drop from $7.47 to $4.78?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Replacing 43 missing homes with one identical constant cuts spread and pretends we observed 120 real meter readings instead of 77.", "no":"Look at both sd and sample size n. Mean fill keeps the biased average, adds zero scatter for the 43 filled rows, and divides by sqrt(120) instead of sqrt(77)."}
- It fixes the bias from dropping large homes.
- It adds zero spread for the 43 filled rows while pretending n equals 120.
- It switches from a 95% interval to a 90% interval.
::hint Check what happens to the numerator (`sd`) and denominator (`sqrt(n)`) of `se` when 43 rows equal the mean.

=== step === concept
## One Filled-In Table: Regression vs Scatter

Now use the observed `sqft` column to repair the bias. Fit `lm(bill ~ sqft, data = homes)` on the 77 observed homes (`lm()` automatically drops the 43 `NA` rows) and predict the 43 missing bills.

Picture one missing 1,900 sq ft home: it sits on the regression line at $280, whereas a real bill with residual scatter might land at $265 or $312.

**Deterministic regression imputation** plugs in each home's line prediction (`preds`). **Single stochastic regression imputation** adds random normal scatter using `summary(fit0)$sigma`, the typical vertical miss around the fitted line (about $58 here).

```r
# Compare deterministic and single stochastic regression imputation
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
homes <- data.frame(sqft = sqft, bill = ifelse(is_miss, NA, bill_full))

fit0 <- lm(bill ~ sqft, data = homes)
preds <- predict(fit0, newdata = homes[is_miss, ])
b_det <- homes$bill
b_stoch <- homes$bill
b_det[is_miss] <- preds
b_stoch[is_miss] <- preds + rnorm(sum(is_miss), 0, summary(fit0)$sigma)

summarize_mean <- function(x) {
  se <- sd(x) / sqrt(length(x))
  c(mean = mean(x), sd = sd(x), se = se, lo = mean(x) - 1.96 * se, hi = mean(x) + 1.96 * se)
}
round(rbind(deterministic = summarize_mean(b_det), single_stoch = summarize_mean(b_stoch)), 2)
#>                 mean    sd   se     lo     hi
#> deterministic 249.19 58.91 5.38 238.64 259.73
#> single_stoch  247.55 64.63 5.90 235.98 259.11
```

Both methods fix the downward bias: the averages climb to $249.19 and $247.55, right near the full-data sample mean of $250.07. Adding scatter lifts `sd` back up from $58.91 to $64.63.

Yet look at the confidence intervals. Deterministic regression gives `$238.64` to `$259.73` (`se` = $5.38), and single stochastic regression gives `$235.98` to `$259.11` (`se` = $5.90). Both are tighter than the hidden full-data `se` of $6.48, and both miss $260.

=== step === concept
## Two Uncertainties Single Imputation Hides

Suppose three identical missing homes all measure 1,900 sq ft, and the fitted line predicts $280 for each. Compare what single stochastic imputation writes down versus what could plausibly happen across fresh draws.

<img src="www/lesson-diagrams/Multiple-Imputation-Done-Properly/two-uncertainties.webp" alt="Two small tan-and-green houses beside a larger dashed hollow house crossed by a solid sloped line, two dashed tilted green lines, and five amber dots scattered vertically." data-caption="One saved table hides both line tilt across samples (dashed green lines) and vertical bill scatter inside the missing home (amber dots)." class="lesson-intuition-img">

| Home (1,900 sq ft) | Deterministic fill | One noisy draw | Another plausible draw |
|---|---|---|---|
| Home A | $280 | $265 | $301 |
| Home B | $280 | $312 | $242 |
| Home C | $280 | $251 | $289 |

Even those two noisy columns keep the line pinned at $280; on another 77-home sample, a slightly shifted line might predict $268 or $292 instead of $280 for that same 1,900 sq ft home.

Once you freeze a single filled-in table, `mean()` and `sd()` cannot tell a guessed bill ($265) apart from a real meter reading. Even worse, single stochastic imputation hides **two separate uncertainties**:

- **Missing-value uncertainty:** each blank bill could plausibly land anywhere in a wide range around the line, not just on the one random draw you saved.
- **Parameter uncertainty:** the regression intercept and slope were estimated from only 77 observed homes, so the entire prediction line itself could sit higher or lower.

Because both uncertainties disappear when you keep only one table, standard errors stay too small and 95% intervals under-cover.

=== step === quiz
## Quick Check: Why Scatter Alone Still Under-Covers

Select the two reasons a single stochastic regression table still produces an artificially narrow 95% confidence interval.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. One noisy table still treats filled-in guesses as real observed rows (n = 120) and locks in a single estimated regression line with zero wobble.", "no":"Look for the two missing pieces of uncertainty when you save only one filled-in table using one fixed lm() fit."}
- It treats the 43 filled-in guesses as real observed meter readings.
- It always biases the mean downward to the observed average.
- It ignores uncertainty in the regression line fitted from only 77 homes.
- It refuses to use the observed square-footage column.
::hint Deterministic and stochastic regression both fix the MAR mean bias using `sqft`. Think about what is still frozen after one draw.

=== step === widget
## Watch Coverage Drop as Missingness Grows

How badly does single stochastic imputation miss the true mean as more heating bills go blank? Each bar below comes from 1,000 simulated neighborhoods of 120 homes under this same heating-bill setup as missingness climbs evenly from 10% to 50%.

Toggle between `bar` and `point`, or press **Run** inside the **Run this chart** box to inspect the drop from 93.8% down to 79.4%.

::widget chart-plotter {"data":[{"x":10,"y":93.8},{"x":20,"y":88.6},{"x":30,"y":87.1},{"x":40,"y":81.6},{"x":50,"y":79.4}],"geoms":["bar","point"],"x":"missing_pct","y":"coverage_pct"}

At 10% missing bills, single stochastic imputation almost hits the promised 95% mark (93.8%). By 30% to 40% missingness, coverage drops into the low-to-upper 80s, and at 50% it misses one out of five times (79.4%).

Every interval is still labeled "95%", yet treating guesses as real data breaks that promise more sharply as missingness grows.

=== step === concept
## Keep Multiple Plausible Tables

If saving one guess hides how much the answer moves, the fix is direct: **do not save just one table.** Save `m` plausible completed tables (for example `m = 10`).

<img src="www/lesson-diagrams/Multiple-Imputation-Done-Properly/mi-three-stages.svg" alt="Three-stage multiple imputation workflow: impute m complete datasets using bootstrap fit and residual noise, analyze each table to get Q and U pairs, then pool them with Rubin rules" class="lesson-diagram">

Every **multiple imputation** workflow follows the same three stages:

1. **Impute** (`m` times): fill the missing bills `m` separate times so each table holds different plausible values.
2. **Analyze each table:** run the same formula on all `m` tables, saving estimate `Q` (here, the mean bill) and its sampling variance `U` (the estimate's squared standard error, `SE^2`, not the raw variance of individual bills).
3. **Pool with Rubin's rules:** combine the `m` pairs into one estimate and one wider, honest variance.

When the 10 completed tables disagree noticeably with each other, that disagreement directly measures the extra uncertainty caused by missing data.

=== step === quiz
## Quick Check: Order the MI Workflow

Drag these four steps into the order a proper multiple imputation analysis runs them, from raw data with `NA`s to the final pooled interval.

::reorder {"gate":true, "prompt":"Put the workflow steps in order from first to last:", "ok":"Exactly right: impute m complete tables, analyze each one for Q and U, combine within and between variance, then build the pooled confidence interval.", "no":"Start with creating the m completed tables before computing any estimates or pooling variances."}
- Generate m completed datasets with fresh uncertainty in every draw.
- Compute the estimate Q and its variance U inside each completed dataset.
- Combine average within-table variance with between-table disagreement.
- Build one pooled 95% confidence interval from the combined standard error.
::hint Remember the three-stage diagram: Impute first, Analyze each table second, and Pool last.

=== step === concept
## Stage 1: Why the Regression Line Must Move

If you add fresh residual noise around the same frozen `fit0` line over and over, a 1,900 sq ft home's predicted center stays stuck at $280.3. Refitting `lm()` on a resampled copy of the 77 observed homes lets that line tilt and shift from draw to draw.

Keeping one frozen line across `m` tables is **improper imputation**. Letting the line move too is **proper imputation**.

To build each **bootstrap** resample, `sample(nrow(obs_homes), replace = TRUE)` draws 77 random row indices from the observed homes with replacement (some homes appear twice, others are skipped). The loop below refits `lm()` on two such resamples and checks how the predicted bill at 1,900 sq ft moves.

```r
# Compare one frozen line against two bootstrap-refit lines
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
homes <- data.frame(sqft = sqft, bill = ifelse(is_miss, NA, bill_full))
obs_homes <- homes[!is_miss, ]

fit0 <- lm(bill ~ sqft, data = obs_homes)
lines_tbl <- data.frame(
  fit = c("frozen_fit0", "boot_draw_1", "boot_draw_2"),
  intercept = c(coef(fit0)[1], NA, NA),
  slope = c(coef(fit0)[2], NA, NA),
  pred_1900 = c(predict(fit0, data.frame(sqft = 1900)), NA, NA)
)
for (k in 1:2) {
  idx <- sample(nrow(obs_homes), replace = TRUE)
  fit_k <- lm(bill ~ sqft, data = obs_homes[idx, ])
  lines_tbl$intercept[k + 1] <- coef(fit_k)[1]
  lines_tbl$slope[k + 1] <- coef(fit_k)[2]
  lines_tbl$pred_1900[k + 1] <- predict(fit_k, data.frame(sqft = 1900))
}
transform(lines_tbl, intercept = round(intercept, 1),
          slope = round(slope, 3), pred_1900 = round(pred_1900, 1))
#>           fit intercept slope pred_1900
#> 1 frozen_fit0      83.1 0.104     280.3
#> 2 boot_draw_1     133.4 0.075     275.0
#> 3 boot_draw_2      34.0 0.141     302.4
```

Across just two bootstrap draws, the slope swings from `0.075` to `0.141`, shifting the predicted center at 1,900 sq ft from $275.0 to $302.4 instead of staying locked at $280.3.

=== step === concept
## Stages 1 & 2 Together: Loop m = 10 Times

Now run the full proper imputation step `m = 10` times: resample and refit `lm()`, predict the 43 blanks (`miss_homes`), add fresh residual noise with `rnorm()`, and save each table's analysis pair (`Q` and `U`) inside the same loop.

Here `numeric(m)` creates a numeric vector of `m` zeros, and `var(b_k) / n` computes the squared standard error (`SE^2`) of the sample mean across all `n = 120` homes in table `k`.

```r
# Generate m = 10 proper imputations (bootstrap fit + residual noise)
set.seed(423)
n <- 120
sqft <- round(rnorm(n, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(n, 0, 65))
is_miss <- rbinom(n, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
bill_obs <- ifelse(is_miss, NA, bill_full)
homes <- data.frame(sqft = sqft, bill = bill_obs)
obs_homes <- homes[!is_miss, ]
miss_homes <- homes[is_miss, ]

m <- 10
Q <- U <- numeric(m)
for (k in 1:m) {
  idx <- sample(nrow(obs_homes), replace = TRUE)
  fit_k <- lm(bill ~ sqft, data = obs_homes[idx, ])
  imp_k <- predict(fit_k, newdata = miss_homes) + rnorm(nrow(miss_homes), 0, summary(fit_k)$sigma)
  b_k <- bill_obs
  b_k[is_miss] <- imp_k
  Q[k] <- mean(b_k)
  U[k] <- var(b_k) / n
}
data.frame(imp = 1:m, Q = round(Q, 2), U = round(U, 2), SE = round(sqrt(U), 2))
#>    imp      Q     U   SE
#> 1    1 246.53 31.94 5.65
#> 2    2 256.81 47.71 6.91
#> 3    3 249.40 41.65 6.45
#> 4    4 244.07 36.53 6.04
#> 5    5 252.24 48.33 6.95
#> 6    6 247.64 39.61 6.29
#> 7    7 253.34 36.32 6.03
#> 8    8 253.33 38.93 6.24
#> 9    9 250.26 35.18 5.93
#> 10  10 241.27 33.97 5.83
```

Every row represents one completed 120-home table. The 10 estimated mean bills (`Q`) range from $241.27 (imputation 10) up to $256.81 (imputation 2), a spread of over $15.

Meanwhile, the single-table sampling variances (`U`) hover around 32 to 48, corresponding to single-table standard errors (`SE`) between $5.65 and $6.95.

=== step === quiz
## Quick Check: Proper Imputation Ingredients

Complete the sentence below describing the two random draws inside each pass of a proper imputation loop.

::fill-blank {"gate":true, "prompt":"To capture parameter uncertainty, refit the regression on a ___ sample of observed homes; to capture missing-value scatter, add random residual ___ to each prediction.", "blanks":["bootstrap","noise"], "bank":["bootstrap","noise","average","median","constant"], "ok":"Nice work. Resampling observed rows lets the regression line wobble, and adding residual noise keeps each imputed bill from hugging the line.", "no":"Think about the two sources of randomness inside the loop: resampling observed rows with replacement, plus drawing from rnorm()."}
::hint The first blank comes from `sample(..., replace = TRUE)`, and the second blank comes from `rnorm(...)`.

=== step === tryit
## Try It: Build One Proper Imputation Draw

Fill in the two blanks so this single imputation draw: (1) samples the observed rows **with replacement**, and (2) draws random residual noise using the fitted model's residual standard deviation (`sigma`).

Then run the code to verify it prints the first table's mean bill (`246.53`).

```r
# Complete one proper imputation draw for the 43 missing heating bills
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
bill_obs <- ifelse(is_miss, NA, bill_full)
homes <- data.frame(sqft = sqft, bill = bill_obs)
obs_homes <- homes[!is_miss, ]
miss_homes <- homes[is_miss, ]

idx <- sample(nrow(obs_homes), replace = ____)
fit_k <- lm(bill ~ sqft, data = obs_homes[idx, ])
imp_k <- predict(fit_k, newdata = miss_homes) + rnorm(nrow(miss_homes), 0, summary(fit_k)$____)
b_k <- bill_obs
b_k[is_miss] <- imp_k
round(mean(b_k), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(bill_obs|obs_homes|miss_homes|is_miss|idx|fit_k|preds|imp_k|b_k)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:fit_k[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bidx\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*idx[ \\t]*(?:<-|=)(?![=])|imp_k[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_k\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_k[ \\t]*(?:<-|=)(?![=])|b_k[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bimp_k\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*imp_k[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*idx[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)]|1[ \\t]*:[ \\t]*nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)]|(?:base::)?seq_len[ \\t]*[(][ \\t]*nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)])?[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?sample\\.int[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)])?[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?sample[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)]|1[ \\t]*:[ \\t]*nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)]|(?:base::)?seq_len[ \\t]*[(][ \\t]*nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)][ \\t]*[)])(?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)])?[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)]|(?:base::)?sample\\.int[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)](?:[ \\t]*,[ \\t]*(?:size[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*obs_homes[ \\t]*[)])?[ \\t]*,[ \\t]*replace[ \\t]*=[ \\t]*(?:TRUE|T)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_k[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*sqft[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?obs_homes[ \\t]*\\x5B[ \\t]*idx[ \\t]*,[ \\t]*\\x5D|data[ \\t]*=[ \\t]*obs_homes[ \\t]*\\x5B[ \\t]*idx[ \\t]*,[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*sqft)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*sqft[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?obs_homes[ \\t]*\\x5B[ \\t]*idx[ \\t]*,[ \\t]*\\x5D|data[ \\t]*=[ \\t]*obs_homes[ \\t]*\\x5B[ \\t]*idx[ \\t]*,[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?bill[ \\t]*~[ \\t]*sqft)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*imp_k[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?predict[ \\t]*[(][ \\t]*fit_k[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?miss_homes[ \\t]*[)]\\s*\\+\\s*(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*miss_homes[ \\t]*[)][ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*fit_k[ \\t]*[)]\\$sigma[ \\t]*[)]|(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*miss_homes[ \\t]*[)][ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*fit_k[ \\t]*[)]\\$sigma[ \\t]*[)]\\s*\\+\\s*(?:stats::)?predict[ \\t]*[(][ \\t]*fit_k[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?miss_homes[ \\t]*[)]))\\s*[)]|(?:(?:(?:stats::)?predict[ \\t]*[(][ \\t]*fit_k[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?miss_homes[ \\t]*[)]\\s*\\+\\s*(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*miss_homes[ \\t]*[)][ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*fit_k[ \\t]*[)]\\$sigma[ \\t]*[)]|(?:stats::)?rnorm[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?nrow[ \\t]*[(][ \\t]*miss_homes[ \\t]*[)][ \\t]*,[ \\t]*(?:mean[ \\t]*=[ \\t]*)?0[ \\t]*,[ \\t]*(?:sd[ \\t]*=[ \\t]*)?(?:base::)?summary[ \\t]*[(][ \\t]*fit_k[ \\t]*[)]\\$sigma[ \\t]*[)]\\s*\\+\\s*(?:stats::)?predict[ \\t]*[(][ \\t]*fit_k[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?miss_homes[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Spot on. Bootstrapping with replace = TRUE and adding noise scaled by summary(fit_k)$sigma gives a proper imputation draw matching row 1 (246.53).", "no":"Check both blanks: bootstrap sampling needs replace = TRUE, and the residual standard deviation field on summary(fit_k) is sigma."}
::hint A bootstrap resample picks rows with replacement, so `replace` must be `TRUE`.
::hint The residual standard deviation inside `summary(fit_k)` is named `sigma`.
::solution
```r
# Complete one proper imputation draw for the 43 missing heating bills
set.seed(423)
sqft <- round(rnorm(120, 1600, 380))
bill_full <- round(100 + 0.10 * sqft + rnorm(120, 0, 65))
is_miss <- rbinom(120, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
bill_obs <- ifelse(is_miss, NA, bill_full)
homes <- data.frame(sqft = sqft, bill = bill_obs)
obs_homes <- homes[!is_miss, ]
miss_homes <- homes[is_miss, ]

idx <- sample(nrow(obs_homes), replace = TRUE)
fit_k <- lm(bill ~ sqft, data = obs_homes[idx, ])
imp_k <- predict(fit_k, newdata = miss_homes) + rnorm(nrow(miss_homes), 0, summary(fit_k)$sigma)
b_k <- bill_obs
b_k[is_miss] <- imp_k
round(mean(b_k), 2)
```

=== step === concept
## Pool Step A: Average Across the Tables

Stage 2 already happened inside our 10-table loop when we saved `Q` and `U`. Now we move to Stage 3, pooling those pairs with Rubin's rules. Before touching the 10-row output, start with a tiny three-table example you can check in your head:

| Imputed table | Estimate `Q` | Within variance `U` |
|---|---|---|
| Table 1 | 246 | 40 |
| Table 2 | 250 | 40 |
| Table 3 | 254 | 40 |

The first two pieces of **Rubin's rules** are plain averages:

- **Pooled estimate** (`Q_bar`): `(246 + 250 + 254) / 3 = 250`. Every completed table gets an equal vote.
- **Within-imputation variance** (`U_bar`): `(40 + 40 + 40) / 3 = 40`. This is the typical `SE^2` inside one filled-in table (so `sqrt(40) = $6.32`).

Stopping at `U_bar` would repeat single imputation's mistake, because it ignores the gap between 246, 250, and 254.

=== step === concept
## Pool Step B: Add Between-Table Disagreement

Now measure how much those three table estimates (`246, 250, 254`) bounce around `Q_bar = 250`. Their sample variance is the **between-imputation variance** (`B`):

- `((246 - 250)^2 + (250 - 250)^2 + (254 - 250)^2) / (3 - 1) = 32 / 2 = 16`.

<img src="www/lesson-diagrams/Multiple-Imputation-Done-Properly/rubin-pooling-spread.webp" alt="Three staggered equal-width amber bars each centered on a tiny tan-and-green house icon, a dashed charcoal span above the outer centers, and a wider solid emerald bar below." data-caption="Equal amber bars show within-table spread (U); adding the gap between table centers (dashed span, B) widens the total emerald spread (T)." class="lesson-intuition-img">

Because we only drew a small handful of `m` tables instead of infinitely many, Rubin multiplies `B` by `(1 + 1 / m)`. With `m = 3`, that adds a 33% cushion (`(1 + 1/3) * 16 = 21.33`); with `m = 10`, only 10% (`1.10`); with `m = 50`, just 2% (`1.02`).

**Total variance** (`T`): `T = U_bar + (1 + 1 / m) * B`. Verify the tiny example in R:

```r
# Pool a tiny 3-table example with Rubin's rules
Q_tiny <- c(246, 250, 254)
U_tiny <- c(40, 40, 40)
m_tiny <- length(Q_tiny)
Q_bar <- mean(Q_tiny)
U_bar <- mean(U_tiny)
B <- var(Q_tiny)
T_var <- U_bar + (1 + 1 / m_tiny) * B
round(c(Q_bar = Q_bar, U_bar = U_bar, B = B, T_var = T_var, SE = sqrt(T_var)), 2)
#>  Q_bar  U_bar      B  T_var     SE 
#> 250.00  40.00  16.00  61.33   7.83 
```

Adding `(1 + 1/3) * 16` lifts total variance from 40.00 to 61.33, raising the standard error from $6.32 to $7.83.

=== step === quiz
## Quick Check: Estimate Total Variance

Suppose `m = 12` completed tables give an average within-table variance `U_bar = 36` and a between-table variance `B = 12`. Slide to the pooled total variance `T = U_bar + (1 + 1 / m) * B`.

::slider-guess {"gate":true, "min":30, "max":70, "step":1, "start":40, "answer":49, "tol":1.5, "label":"Pooled total variance T", "unit":"", "ok":"Exact. (1 + 1/12) times 12 equals 13, so T = 36 + 13 = 49 (giving SE = sqrt(49) = 7).", "no":"Compute (1 + 1/12) times 12 first, then add U_bar = 36."}
::hint Notice how nicely `12` cancels `1 / 12`: `(1 + 1/12) * 12 = 12 + 1`.

=== step === concept
## Pooling the 10 Heating-Bill Tables

Now plug the exact 10-row `Q` and `U` vectors from our heating-bill loop into Rubin's rules (using the 2-decimal printed values so every step checks out by hand).

```r
# Pool the 10 heating-bill imputations with Rubin's rules
Q <- c(246.53, 256.81, 249.40, 244.07, 252.24, 247.64, 253.34, 253.33, 250.26, 241.27)
U <- c(31.94, 47.71, 41.65, 36.53, 48.33, 39.61, 36.32, 38.93, 35.18, 33.97)
m <- length(Q)

Q_bar <- mean(Q)
U_bar <- mean(U)
B <- var(Q)
extra <- (1 + 1 / m) * B
T_var <- U_bar + extra
SE_mi <- sqrt(T_var)
round(c(Q_bar = Q_bar, U_bar = U_bar, SE_within = sqrt(U_bar),
        B = B, extra = extra, T_var = T_var, SE_mi = SE_mi), 2)
#>     Q_bar     U_bar SE_within         B     extra     T_var     SE_mi 
#>    249.49     39.02      6.25     22.27     24.50     63.52      7.97 
```

The pooled estimate is $249.49, within $0.58 of the hidden full-data sample mean ($250.07). Average within-table variance is `U_bar` = 39.02 (`SE_within` = $6.25), and between-table disagreement adds `extra` = 24.50 (`1.1 * 22.27`).

Adding that missing-data term lifts total variance to 63.52 and stretches the standard error from $6.25 to $7.97 (`SE_mi`).

=== step === concept
## Turning Pooled SE Into a 95% Interval

To turn `SE_mi` into a 95% interval for finite `m`, Rubin computes the ratio of extra missing-data variance to within-table variance: `r = extra / U_bar` (`24.50 / 39.02 = 0.628`).

That ratio `r` steers Rubin's simple degrees of freedom, `df_r = (m - 1) * (1 + 1 / r)^2`.

When `r` is tiny (almost no missing-data variance), `df_r` shoots sky-high and the cutoff sits near `1.96`. When `r` is large, `df_r` shrinks toward `m - 1`, giving wider tails to reflect estimating `B` from a finite pool of `m` tables.

`qt(0.975, df_r)` returns the two-sided 95% t-cutoff (leaving 2.5% in each tail). When `n` itself is small, refinements such as Barnard-Rubin adjust `df_r` downward further.

```r
# Compute r, Rubin degrees of freedom, t-cutoff, and pooled 95% CI
Q <- c(246.53, 256.81, 249.40, 244.07, 252.24, 247.64, 253.34, 253.33, 250.26, 241.27)
U <- c(31.94, 47.71, 41.65, 36.53, 48.33, 39.61, 36.32, 38.93, 35.18, 33.97)
m <- length(Q)
Q_bar <- mean(Q)
U_bar <- mean(U)
extra <- (1 + 1 / m) * var(Q)
SE_mi <- sqrt(U_bar + extra)

r <- extra / U_bar
df_r <- (m - 1) * (1 + 1 / r)^2
t_crit <- qt(0.975, df_r)
ci <- c(lo = Q_bar - t_crit * SE_mi, hi = Q_bar + t_crit * SE_mi)
round(c(r = r, df_r = df_r, t_crit = t_crit, ci), 3)
#>       r    df_r  t_crit      lo      hi 
#>   0.628  60.495   2.000 233.550 265.428 
```

With `df_r` = 60.50 and `t_crit` = 2.00, the pooled 95% confidence interval spans `$233.55` to `$265.43`, capturing the true population mean of $260.

=== step === concept
## Five Methods Side by Side

Putting every 95% confidence interval on one axis shows exactly what Rubin's extra variance term accomplishes on these 120 homes.

<img src="www/lesson-diagrams/Multiple-Imputation-Done-Properly/rubin-variance-ci.svg" alt="Horizontal 95 percent confidence intervals for five missing-data methods on 120 homes compared against the true population mean of 260 dollars; only Proper Multiple Imputation captures 260 dollars" class="lesson-diagram">

Complete-case (`$219.7` to `$249.0`) and mean fill (`$225.0` to `$243.7`) sit far too low because they ignore the larger homes' bills. Deterministic and single stochastic regression land near the hidden full-data mean ($250.07) yet stop just short of $260.

Of the five observed-data methods, only **Proper MI** widens the interval by raising the standard error from $6.25 (within-table alone) to $7.97 (within plus between), stretching the 95% CI to $233.55 to $265.43 so it covers $260.

=== step === quiz
## Quick Check: Match Each Rubin Quantity

Match each term on the left to what it measures in Rubin's pooling step.

::match {"gate":true, "prompt":"Match each symbol to its plain-language meaning:", "pairs":[["Q_bar","Average of the m completed-table estimates"],["U_bar","Average sampling variance inside a single table"],["B","Variance of the m estimates across tables"],["(1 + 1/m) * B","Missing-data variance inflated for finite m"]], "ok":"All four matched. Together U_bar and (1 + 1/m) times B give total variance T.", "no":"Remember: U stays inside each table, B compares across tables, and 1 + 1/m cushions using a finite number of tables."}
::hint Check whether each symbol describes the mean estimate, variation inside one table, or disagreement between tables.

=== step === concept
## How Much Information Is Missing? (FMI)

In our dataset, 35.8% of the homes are missing a January bill, while extra missing-data variance accounts for `extra / T_var = 24.50 / 63.52 = 0.386` (38.6%) of total variance.

That missing-data share of total uncertainty is called the **Fraction of Missing Information (FMI)**. Recalling `r = extra / U_bar` (`0.628`), the simple variance share `extra / T_var` algebraically equals `r / (r + 1)`.

Rubin's exact finite-`m` formula, `fmi = (r + 2 / (df_r + 3)) / (r + 1)`, adds a small adjustment (`2 / (df_r + 3)`) on top of `r`, lifting `0.386` to `0.405`.

```r
# Compute variance share and exact finite-m Fraction of Missing Information
Q <- c(246.53, 256.81, 249.40, 244.07, 252.24, 247.64, 253.34, 253.33, 250.26, 241.27)
U <- c(31.94, 47.71, 41.65, 36.53, 48.33, 39.61, 36.32, 38.93, 35.18, 33.97)
m <- length(Q)
U_bar <- mean(U)
B <- var(Q)
extra <- (1 + 1 / m) * B
T_var <- U_bar + extra
r <- extra / U_bar
df_r <- (m - 1) * (1 + 1 / r)^2

var_share <- extra / T_var
fmi <- (r + 2 / (df_r + 3)) / (r + 1)
round(c(r = r, var_share = var_share, fmi = fmi), 3)
#>         r var_share       fmi 
#>     0.628     0.386     0.405 
```

Notice why `fmi` (40.5%) exceeds the 35.8% missing-row rate: `sqft` explains only modest bill variation, and missing homes sit far above observed homes' average size (1,856 vs 1,458 sq ft), so slope wobble stretches uncertainty most in that upper tail.

With a much stronger predictor, `fmi` drops well below the missing-row percentage.

=== step === quiz
## Quick Check: Predict FMI With a Near-Perfect Predictor

Imagine a new dataset where 35.8% of heating bills are still missing, but observed `sqft` now predicts every January heating bill with almost zero error (`sigma` near 0).

::predict {"correct":2, "gate":true, "code":"sigma_hat <- 0.1  # predictor almost perfectly determines bill", "ok":"Exactly. When sqft pins down every blank bill tightly, all m tables agree closely, so B shrinks near 0 and FMI approaches 0 even with 35.8% blank rows.", "no":"Think about how much the m completed tables disagree with each other when predictions have almost zero noise."}
- FMI stays locked at 0.358 because 35.8% of rows are blank.
- Both B and FMI drop close to 0 because every completed table gives almost the same mean.
- B doubles and FMI climbs toward 1.0.
::hint FMI depends on between-table disagreement `B`, not just the count of `NA` cells.

=== step === tryit
## Try It: Pool 10 Imputations With Rubin's Rules

Finish the two blanks to compute between-imputation variance `B` and pooled total variance `T_var` from the 10-row `Q` and `U` vectors.

Run the code to check that `Q_bar` equals `249.49`, `T_var` equals `63.52`, and `SE_mi` equals `7.97`.

```r
# Pool 10 heating-bill imputations using Rubin's rules
Q <- c(246.53, 256.81, 249.40, 244.07, 252.24, 247.64, 253.34, 253.33, 250.26, 241.27)
U <- c(31.94, 47.71, 41.65, 36.53, 48.33, 39.61, 36.32, 38.93, 35.18, 33.97)
m <- length(Q)

Q_bar <- mean(Q)
U_bar <- mean(U)
B <- var(____)
T_var <- U_bar + (1 + 1 / m) * ____
SE_mi <- sqrt(T_var)
round(c(Q_bar = Q_bar, T_var = T_var, SE_mi = SE_mi), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(Q|U|m|Q_bar|U_bar|B|T_var|SE_mi)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:T_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bB\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*B[ \\t]*(?:<-|=)(?![=])|SE_mi[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bT_var\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*T_var[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*B[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?var[ \\t]*[(][ \\t]*Q[ \\t]*[)])\\s*[)]|(?:(?:stats::)?var[ \\t]*[(][ \\t]*Q[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*T_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(]\\s*(?:(?:U_bar\\s*\\+\\s*(?:(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)])[ \\t]*\\*[ \\t]*B|B[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)]))|(?:(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)])[ \\t]*\\*[ \\t]*B|B[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)]))\\s*\\+\\s*U_bar))\\s*[)]|(?:(?:U_bar\\s*\\+\\s*(?:(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)])[ \\t]*\\*[ \\t]*B|B[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)]))|(?:(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)])[ \\t]*\\*[ \\t]*B|B[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:1[ \\t]*\\+[ \\t]*1[ \\t]*/[ \\t]*(?:m|10)|1[ \\t]*/[ \\t]*(?:m|10)[ \\t]*\\+[ \\t]*1)[ \\t]*[)]))\\s*\\+\\s*U_bar)))|U_bar[ \\t]*\\+[ \\t]*B[ \\t]*\\+[ \\t]*B[ \\t]*/[ \\t]*(?:m|10))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Using var(Q) for between-table variance B and U_bar + (1 + 1 / m) times B for T_var reproduces Q_bar = 249.49, T_var = 63.52, and SE_mi = 7.97.", "no":"Check both blanks: B is the variance of the m point estimates Q, and T_var multiplies (1 + 1 / m) by B before adding U_bar."}
::hint Between-imputation variance `B` measures the spread across `Q`, not `U`.
::hint Multiply `(1 + 1 / m)` by `B` in Rubin's total variance formula.
::solution
```r
# Pool 10 heating-bill imputations using Rubin's rules
Q <- c(246.53, 256.81, 249.40, 244.07, 252.24, 247.64, 253.34, 253.33, 250.26, 241.27)
U <- c(31.94, 47.71, 41.65, 36.53, 48.33, 39.61, 36.32, 38.93, 35.18, 33.97)
m <- length(Q)

Q_bar <- mean(Q)
U_bar <- mean(U)
B <- var(Q)
T_var <- U_bar + (1 + 1 / m) * B
SE_mi <- sqrt(T_var)
round(c(Q_bar = Q_bar, T_var = T_var, SE_mi = SE_mi), 2)
```

=== step === concept
## Proof Across 150 Neighborhoods

One sample can get lucky or unlucky, so repeat the full 120-home experiment 150 times and check how often each 95% confidence interval actually contains $260. Here `logical(n_sim)` stores a `TRUE`/`FALSE` hit per trial and `abs()` gives the distance from $260. Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean(hit_single)` and `mean(hit_mi)` give the exact coverage fractions.

```r
# Repeat the neighborhood sampling setup 150 times at ~35% MAR missingness
set.seed(17)
n <- 120
n_sim <- 150
m_sim <- 5
hit_single <- logical(n_sim)
hit_mi <- logical(n_sim)

for (s in 1:n_sim) {
  sqft <- rnorm(n, 1600, 380)
  bill <- 100 + 0.10 * sqft + rnorm(n, 0, 65)
  is_miss <- rbinom(n, 1, plogis(-0.82 + 0.0035 * (sqft - 1600))) == 1
  bill_obs <- ifelse(is_miss, NA, bill)
  homes <- data.frame(sqft = sqft, bill = bill_obs)
  obs_homes <- homes[!is_miss, ]
  miss_homes <- homes[is_miss, ]

  fit0 <- lm(bill ~ sqft, data = homes)
  b_single <- bill_obs
  b_single[is_miss] <- predict(fit0, newdata = miss_homes) + rnorm(nrow(miss_homes), 0, summary(fit0)$sigma)
  hit_single[s] <- abs(mean(b_single) - 260) <= 1.96 * sd(b_single) / sqrt(n)

  Q <- numeric(m_sim)
  U <- numeric(m_sim)
  for (k in 1:m_sim) {
    idx <- sample(nrow(obs_homes), replace = TRUE)
    fit_k <- lm(bill ~ sqft, data = obs_homes[idx, ])
    b_k <- bill_obs
    b_k[is_miss] <- predict(fit_k, newdata = miss_homes) + rnorm(nrow(miss_homes), 0, summary(fit_k)$sigma)
    Q[k] <- mean(b_k)
    U[k] <- var(b_k) / n
  }
  U_bar <- mean(U)
  B <- var(Q)
  extra <- (1 + 1 / m_sim) * B
  T_var <- U_bar + extra
  r_s <- extra / U_bar
  df_s <- (m_sim - 1) * (1 + 1 / r_s)^2
  hit_mi[s] <- abs(mean(Q) - 260) <= qt(0.975, df_s) * sqrt(T_var)
}

round(100 * c(single_stoch_pct = mean(hit_single), proper_mi_m5_pct = mean(hit_mi)), 1)
#> single_stoch_pct proper_mi_m5_pct 
#>             82.7             94.7 
```

Even with just `m = 5`, proper MI hits **94.7%** coverage, right on the 95% target, while single stochastic imputation stalls at **82.7%**. Over a longer 1,000-trial check, the steady averages land around roughly 84% to 85% versus about 95% at `m = 10`.

=== step === concept
## How Large Should m Be?

::prose-only conceptual guidance on choosing m, no visual needed

If `m = 5` already reached 94.7% coverage, why do analysts still pick a larger `m` for final reports?

Small `m` hits the right coverage on average, yet each rerun bounces around more because `B` and `df_r` are estimated from only a handful of tables. Increasing `m` shrinks that rerun-to-rerun Monte Carlo jitter and steadily trims the `(1 + 1 / m) * B` finite-`m` cushion:

- At `m = 5`, the cushion adds **20%** on top of `B`.
- At `m = 10`, it drops to **10%**.
- At `m = 40`, it shrinks to **2.5%**.

A practical rule of thumb is `m` roughly equal to `100 * FMI`, which puts our heating-bill analysis (with FMI near 0.40) around `m = 40` so pooled estimates and intervals reproduce cleanly. When several columns have blanks at once, practitioners extend this exact loop to iterate column by column.

=== step === quiz
## Quick Check: Does Bigger m Fix MNAR?

Suppose homeowners skipped reporting their heating bills specifically because the bills were unusually high, in a way square footage cannot explain (MNAR). If an auditor raises `m` from 5 to 40, does multiple imputation remove the bias?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. Raising m shrinks Monte Carlo simulation jitter (1 / m), not bias caused by missingness that depends on unobserved values.", "no":"Remember what m controls: 1 + 1/m stabilizes the simulation pool, whereas the imputation model can only adjust for predictors it can observe."}
- No: larger m only reduces the 1 / m simulation noise, not MNAR bias.
- Yes: m = 40 recovers the hidden high bills automatically.
- Yes, as long as we switch from mean() to var().
::hint Look at the term containing `m` in Rubin's formula: `(1 + 1 / m) * B`. It does not repair missing predictors.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Rubin (1987), Multiple Imputation for Nonresponse in Surveys](https://onlinelibrary.wiley.com/doi/book/10.1002/9780470316696) - The foundational text introducing proper multiple imputation and Rubin's pooling rules.
- [van Buuren (2018), Flexible Imputation of Missing Data, Multiple Imputation](https://stefvanbuuren.name/fimd/multiple-imputation.html) - Accessible chapter on proper vs improper imputation and simulation diagnostics.
- [van Buuren (2018), Flexible Imputation of Missing Data, Pooling](https://stefvanbuuren.name/fimd/sec-pooling.html) - Worked formulas for within-variance, between-variance, degrees of freedom, and FMI.
- [R stats package manual: lm](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/lm.html) - Base R reference for linear models used in regression imputation.

=== step === complete
## You Pooled Missing Data Honestly

You saw why even noisy single imputation produces overly narrow confidence intervals under MAR missingness: it freezes one guessed table as observed data and ignores regression-line uncertainty.

You then built proper multiple imputation in pure base R using bootstrap parameter resamples plus residual noise, and pooled the `m` estimates with Rubin's rules (`Q_bar`, `U_bar`, `B`, `T`, and FMI) to recover honest 95% coverage.
