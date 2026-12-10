---
title: "Multivariate Measurement and Missing Data Lesson 7: Multiple imputation done properly"
catalog_blurb: "See why one imputed dataset is not enough, and how Rubin's rules fix it."
description: "See why filling in a missing value just once gives too narrow a confidence interval, then build multiple imputation by hand with Rubin's rules to fix it."
keywords: "multiple imputation, Rubin's rules, missing data, imputation model, pooled estimate, within-imputation variance, between-imputation variance, degrees of freedom, fraction of missing information, MAR"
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
course_next: ""
course_prev: "MCAR-MAR-and-MNAR-Told-Apart.html"
---

=== step === cover
## Multiple imputation done properly

Today let's understand why filling in a missing value just once is not enough, and what filling it in several times actually buys you.

Here is the example we will use for the whole lesson. A company surveys 400 customers. num_purchases, how many times each customer has bought something, is recorded for every one of them. income_k, each customer's income in thousands of dollars, is missing for 155 of them, 38.8% of the sample.

That 38.8% is not spread evenly. Customers who bought less are more likely to be the ones with a missing income, so the chance a value is missing depends on something we did observe, num_purchases, rather than on nothing at all. Statisticians call this MAR, missing at random: not missing for no reason, but missing for a reason that is itself sitting in the data.

The matrix below shows exactly that gap. Two patterns only: 245 customers complete on both variables, and 155 missing income_k and nothing else.

::widget missingness-pattern {"vars":["num_purchases","income_k"],"patterns":[{"mask":[1,1],"n":245},{"mask":[1,0],"n":155}],"mechanism":"MAR"}

Every step from here works on exactly that gap, those 155 missing values, and what it takes to fill them in honestly.

=== step === widget
## Building the fill model

A single imputation starts with a fill model: something that predicts what each missing income_k would have been, using whatever we do know about that customer. Here, the only thing we know about every customer, missing or not, is num_purchases. So the fill model has to work from that alone.

First, let's build the 400 customers and confirm the gap matches what the matrix showed.

```r
# Build 400 customers: num_purchases is known for everyone, income_k goes missing for some
set.seed(42)
num_purchases <- rpois(400, 8) + 1
income_k      <- 40 + 1.5 * num_purchases + rnorm(400, 0, 10)
total_spend   <- 200 + 3 * income_k + rnorm(400, 0, 90)
missing_income <- rbinom(400, 1, plogis(-0.55 - 0.22 * (num_purchases - mean(num_purchases)))) == 1

customers <- data.frame(num_purchases, income_k, total_spend)
customers$income_k_obs <- ifelse(missing_income, NA, income_k)

cat("customers with income_k missing:", sum(missing_income), "\n")
cat("share missing:", round(100 * mean(missing_income), 1), "%\n")
cat("correlation with num_purchases:", round(cor(num_purchases, as.integer(missing_income)), 3), "\n")
#> customers with income_k missing: 155 
#> share missing: 38.8 %
#> correlation with num_purchases: -0.252 
```

total_spend, each customer's total spend in dollars, becomes the outcome of a downstream regression on income_k.

The correlation, -0.252, is negative. Customers with more purchases are less likely to be missing income_k, and customers with fewer purchases are more likely to be missing it. That is the MAR mechanism again, this time written as a number instead of just a picture.

Now fit the fill model, on the 245 customers whose income_k we actually have.

```r
# Fit the fill model on the 245 customers whose income_k we do have
observed <- customers[!missing_income, ]
imp_model <- lm(income_k ~ num_purchases, data = observed)
round(coef(imp_model), 3)
#>   (Intercept) num_purchases 
#>        38.377         1.695 
round(summary(imp_model)$sigma, 3)
#> [1] 10.191
round(cor(observed$num_purchases, observed$income_k), 3)
#> [1] 0.433
```

So the fill model says: predicted income_k equals 38.377 plus 1.695 times num_purchases. It is far from a perfect predictor. The residual standard deviation is 10.191, meaning a typical observed income_k sits about $10,191 away from what the line predicts, and the correlation between the two variables is a moderate 0.433.

The chart below plots income_k against num_purchases for exactly those 245 observed customers, with the same Pearson r computed live alongside the points.

::widget chart-plotter {"data":[{"x":14,"y":64.3},{"x":11,"y":49.4},{"x":6,"y":38.5},{"x":10,"y":48.5},{"x":10,"y":53.1},{"x":9,"y":41.5},{"x":11,"y":76.9},{"x":13,"y":60.6},{"x":9,"y":58.5},{"x":14,"y":61.4},{"x":15,"y":61.2},{"x":6,"y":63.8},{"x":13,"y":63.4},{"x":6,"y":45.5},{"x":16,"y":58.8},{"x":14,"y":50.3},{"x":5,"y":51.8},{"x":8,"y":57.2},{"x":13,"y":57.2},{"x":11,"y":53.8},{"x":11,"y":66},{"x":8,"y":40},{"x":10,"y":50.3},{"x":12,"y":54.1},{"x":7,"y":50.3},{"x":13,"y":61.9},{"x":10,"y":45.6},{"x":8,"y":62},{"x":15,"y":75},{"x":14,"y":81.5},{"x":10,"y":54.7},{"x":15,"y":69.5},{"x":10,"y":45.3},{"x":8,"y":40},{"x":4,"y":59},{"x":11,"y":46.2},{"x":10,"y":47.6},{"x":6,"y":49.5},{"x":7,"y":40.3},{"x":9,"y":49.7},{"x":10,"y":63.7},{"x":16,"y":73.7},{"x":11,"y":60.3},{"x":9,"y":35},{"x":12,"y":57.5},{"x":6,"y":59.6},{"x":7,"y":58.6},{"x":12,"y":56.1},{"x":10,"y":28},{"x":6,"y":49.5},{"x":9,"y":57.8},{"x":7,"y":46.5},{"x":11,"y":69.6},{"x":9,"y":67.3},{"x":9,"y":61.7},{"x":8,"y":46.3},{"x":10,"y":61.4},{"x":11,"y":56.9},{"x":9,"y":57},{"x":7,"y":75.1},{"x":5,"y":26.4},{"x":7,"y":53.2},{"x":7,"y":42.4},{"x":13,"y":81.6},{"x":13,"y":58.3},{"x":8,"y":50.3},{"x":9,"y":62.1},{"x":11,"y":57.5},{"x":10,"y":38.7},{"x":10,"y":55},{"x":7,"y":58.1},{"x":14,"y":59.5},{"x":14,"y":60.4},{"x":11,"y":46.2},{"x":8,"y":53.6},{"x":12,"y":68.5},{"x":8,"y":47.2},{"x":8,"y":53.9},{"x":9,"y":54},{"x":11,"y":74.6},{"x":13,"y":71},{"x":14,"y":61.3},{"x":7,"y":42.1},{"x":11,"y":55.8},{"x":13,"y":67},{"x":10,"y":50.7},{"x":10,"y":47.3},{"x":14,"y":62.5},{"x":12,"y":67.9},{"x":12,"y":44.1},{"x":6,"y":35.9},{"x":11,"y":48.8},{"x":10,"y":49.7},{"x":6,"y":48.8},{"x":5,"y":54.2},{"x":9,"y":49.2},{"x":11,"y":45.4},{"x":11,"y":62.6},{"x":6,"y":60.6},{"x":11,"y":63.8},{"x":8,"y":43.3},{"x":10,"y":50.5},{"x":11,"y":68.4},{"x":13,"y":51},{"x":10,"y":50.2},{"x":9,"y":52},{"x":8,"y":70.9},{"x":6,"y":44.9},{"x":11,"y":72.8},{"x":8,"y":52.9},{"x":8,"y":64.4},{"x":9,"y":37.1},{"x":8,"y":66.5},{"x":12,"y":55.2},{"x":9,"y":42.4},{"x":11,"y":74.4},{"x":13,"y":83.7},{"x":8,"y":56.9},{"x":11,"y":54.5},{"x":13,"y":56.5},{"x":11,"y":62.5},{"x":6,"y":63},{"x":11,"y":53.5},{"x":6,"y":54},{"x":6,"y":43.5},{"x":5,"y":44.7},{"x":9,"y":57.9},{"x":11,"y":65.8},{"x":12,"y":71.3},{"x":12,"y":58.6},{"x":8,"y":52.5},{"x":15,"y":62.5},{"x":9,"y":60.1},{"x":7,"y":31.4},{"x":10,"y":51.9},{"x":8,"y":35.4},{"x":5,"y":40},{"x":8,"y":44.2},{"x":12,"y":50.8},{"x":8,"y":54.1},{"x":13,"y":74.7},{"x":9,"y":61.5},{"x":6,"y":34.5},{"x":14,"y":55.1},{"x":12,"y":58.5},{"x":7,"y":48.9},{"x":8,"y":72.2},{"x":6,"y":43.7},{"x":4,"y":30.5},{"x":18,"y":66.6},{"x":5,"y":26.8},{"x":12,"y":55.5},{"x":9,"y":56.8},{"x":5,"y":61.8},{"x":7,"y":41.8},{"x":9,"y":47.6},{"x":9,"y":50.7},{"x":14,"y":66.5},{"x":8,"y":39},{"x":7,"y":52.2},{"x":4,"y":47},{"x":11,"y":53.3},{"x":9,"y":83.2},{"x":10,"y":47},{"x":10,"y":63.1},{"x":6,"y":70},{"x":7,"y":53.5},{"x":14,"y":50.2},{"x":9,"y":43.4},{"x":6,"y":48.6},{"x":7,"y":58},{"x":13,"y":38.1},{"x":11,"y":41.9},{"x":12,"y":59.4},{"x":8,"y":48.1},{"x":9,"y":51.2},{"x":5,"y":28.3},{"x":6,"y":34.6},{"x":15,"y":47.8},{"x":6,"y":46.6},{"x":4,"y":30.4},{"x":8,"y":46.6},{"x":12,"y":56.2},{"x":11,"y":55.3},{"x":8,"y":51.3},{"x":8,"y":64.1},{"x":8,"y":45.9},{"x":5,"y":54.3},{"x":10,"y":43.1},{"x":9,"y":63.8},{"x":5,"y":47.5},{"x":8,"y":53.4},{"x":12,"y":50.8},{"x":13,"y":57.5},{"x":6,"y":39.3},{"x":6,"y":60.1},{"x":5,"y":46.6},{"x":13,"y":79.9},{"x":7,"y":33.3},{"x":10,"y":51.4},{"x":13,"y":74.8},{"x":9,"y":85.8},{"x":12,"y":52},{"x":11,"y":60.2},{"x":13,"y":41.5},{"x":8,"y":64.4},{"x":10,"y":52.3},{"x":9,"y":55.1},{"x":9,"y":52.9},{"x":8,"y":44.9},{"x":7,"y":39.5},{"x":5,"y":44},{"x":11,"y":61.8},{"x":8,"y":68.1},{"x":4,"y":59.8},{"x":14,"y":68.6},{"x":11,"y":57.3},{"x":13,"y":73.3},{"x":5,"y":45.9},{"x":10,"y":69.9},{"x":14,"y":45.7},{"x":10,"y":55.9},{"x":7,"y":60.2},{"x":15,"y":63.3},{"x":10,"y":39.3},{"x":9,"y":33.4},{"x":10,"y":60.4},{"x":13,"y":58.8},{"x":8,"y":46.3},{"x":8,"y":50.4},{"x":11,"y":47.2},{"x":10,"y":52.8},{"x":15,"y":73},{"x":7,"y":69.3},{"x":12,"y":67.6},{"x":5,"y":58},{"x":14,"y":47.5},{"x":6,"y":47.1},{"x":5,"y":47.5},{"x":9,"y":55},{"x":10,"y":61},{"x":11,"y":54},{"x":9,"y":55.1},{"x":14,"y":56.7},{"x":5,"y":57.8}],"geoms":["point"],"x":"num_purchases (observed)","y":"income_k (observed, $1,000s)","code":{"point":"ggplot(observed, aes(x = num_purchases, y = income_k)) +\n  geom_point(alpha = 0.6)"}}

That scatter is wide, and the fill model only explains part of it. That gap between each point and the line is exactly where added randomness will have to come from later. First, though, filling in the 155 missing values with exactly this model, once each, and asking what that single fill actually buys, is worth trying plainly.

=== step === concept
## Single imputation, filled in once

A single imputation takes the fill model's prediction for each of the 155 missing customers and drops it straight in. No randomness, no acknowledgment anywhere in the data that it is a guess rather than a measurement.

```r
# Fill the 155 missing values once, using only the fill model's prediction
single_fill <- customers$income_k_obs
single_fill[missing_income] <- predict(imp_model, newdata = customers[missing_income, ])

n <- length(single_fill)
completed_mean <- mean(single_fill)
se_naive <- sd(single_fill) / sqrt(n)
ci_naive <- completed_mean + c(-1, 1) * qt(0.975, n - 1) * se_naive

cat("completed mean:", round(completed_mean, 3), "\n")
cat("naive 95% CI:", round(ci_naive, 3), "\n")
cat("width:", round(diff(ci_naive), 3), "\n")
#> completed mean: 53.576 
#> naive 95% CI: 52.658 54.494 
#> width: 1.835 
```

The completed mean, 53.576, lands close to 53.5, which is 40 plus 1.5 times the true average of 9 purchases, the population mean income_k was built around. As a point estimate, the single fill did fine.

But look at how the standard error was computed. `sd(single_fill) / sqrt(n)` treats every one of the 400 values, the 245 real ones and the 155 filled-in guesses, as equally solid data. That is the problem. The 155 filled values carry none of the uncertainty that went into guessing them, so the resulting interval, 52.658 to 54.494, a width of 1.835, is built as if the whole sample had actually been measured.

=== step === concept
## Coverage measured

One interval from one sample does not prove the width is wrong. So let's redraw the whole survey 1000 times, with the same generating process, and check how often that single-imputation 95% CI actually contains the true mean, 53.5.

```r
# Redraw the survey 1000 times, impute once each time, and check coverage
set.seed(42)
reps <- 1000
true_mean <- 53.5
covered <- logical(reps)
widths <- numeric(reps)

for (i in seq_len(reps)) {
  np <- rpois(400, 8) + 1
  ik <- 40 + 1.5 * np + rnorm(400, 0, 10)
  ms <- rbinom(400, 1, plogis(-0.55 - 0.22 * (np - mean(np)))) == 1
  obs_i <- data.frame(num_purchases = np, income_k = ik)[!ms, ]
  fit_i <- lm(income_k ~ num_purchases, data = obs_i)
  fill_i <- ifelse(ms, NA, ik)
  fill_i[ms] <- predict(fit_i, newdata = data.frame(num_purchases = np[ms]))
  m_i <- mean(fill_i)
  se_i <- sd(fill_i) / sqrt(400)
  ci_i <- m_i + c(-1, 1) * qt(0.975, 399) * se_i
  widths[i] <- diff(ci_i)
  covered[i] <- ci_i[1] <= true_mean & true_mean <= ci_i[2]
}

cat("coverage:", round(100 * mean(covered), 1), "%\n")
cat("mean width:", round(mean(widths), 3), "\n")
#> coverage: 80.4 %
#> mean width: 1.759 
```

A 95% confidence interval is supposed to contain the truth 95 times out of 100, by construction. This one covers it just 80.4% of the time, so roughly one sample in five misses the true mean entirely. The average width across all 1000 samples, 1.759, is barely different from the single width you just saw.

That gap, between the claimed 95% and the measured 80.4%, is the too-narrow interval, now measured rather than asserted. The point estimate was never the problem. Treating a guess as if it were data is the problem.

=== step === concept
## Multiple imputation, built by hand as a loop

A single fill hides the fact that there is real uncertainty in each prediction. Multiple imputation keeps the fill model's prediction as the center, but adds back some of the noise it actually carries. That noise is drawn from the model's own residual spread, repeated m times, so instead of one guess you get m slightly different, equally plausible completed datasets.

```r
# Fill the 155 missing values 20 times, each time adding noise drawn from
# the fill model's own residual spread
set.seed(42)
m <- 20
resid_sd <- summary(imp_model)$sigma
pred_missing <- predict(imp_model, newdata = customers[missing_income, ])

Q <- numeric(m)
U <- numeric(m)
for (k in seq_len(m)) {
  fill_k <- customers$income_k_obs
  fill_k[missing_income] <- pred_missing + rnorm(sum(missing_income), 0, resid_sd)
  Q[k] <- mean(fill_k)
  U[k] <- (sd(fill_k) / sqrt(n))^2
}

round(Q, 3)
#>  [1] 53.436 53.588 53.561 53.429 52.987 53.582 53.482 53.753 53.346 53.319
#> [11] 54.413 53.485 53.132 53.710 53.603 53.865 53.917 53.470 53.101 53.528
round(range(Q), 3)
#> [1] 52.987 54.413
```

Q holds the 20 completed-data means, one per imputation. They range from 52.987 to 54.413, a spread of about 1.4, from nothing more than which particular noise values happened to land on the 155 missing customers that time. U holds the within-imputation variance of each completed dataset: the ordinary squared standard error you would compute if that one dataset were the only one you had.

Notice that m, resid_sd, and this loop are the whole method. There is no separate algorithm to learn beyond repeating the single imputation with noise, m times.

=== step === widget
## Combining the 20 estimates: Rubin's rules

Twenty numbers are not an answer. They are 20 point estimates. Rubin's rules turn them into one pooled estimate and one honest interval, by separately counting two sources of uncertainty: the uncertainty within each completed dataset, averaged across the 20 values of U, and the uncertainty between the 20 completed datasets, which is how much Q itself varies.

```r
# Pool the 20 completed-data means and variances with Rubin's rules
Qbar <- mean(Q)
Ubar <- mean(U)
B <- var(Q)
T <- Ubar + (1 + 1 / m) * B
SE <- sqrt(T)
df <- (m - 1) * (1 + Ubar / ((1 + 1 / m) * B))^2
ci_mi <- Qbar + c(-1, 1) * qt(0.975, df) * SE

cat("Qbar:", round(Qbar, 3), " Ubar:", round(Ubar, 4), " B:", round(B, 4), "\n")
cat("T:", round(T, 4), " SE:", round(SE, 3), " df:", round(df, 1), "\n")
cat("95% CI:", round(ci_mi, 3), " width:", round(diff(ci_mi), 3), "\n")
#> Qbar: 53.535  Ubar: 0.3172  B: 0.0988 
#> T: 0.4209  SE: 0.649  df: 312.8 
#> 95% CI: 52.259 54.812  width: 2.553 
```

Qbar, 53.535, the plain average of the 20 Q values, is the pooled point estimate. Ubar, 0.3172, is the within variance, averaged across the 20 datasets. B, 0.0988, is the between variance, how much the 20 Q values themselves scatter around Qbar.

T, the total variance, adds Ubar and B, but multiplies B by (1 plus 1 divided by m) first. That extra factor is a correction for running only a finite number of imputations rather than infinitely many. SE is just the square root of T, and df, 312.8, comes from a formula that shrinks the usual large-sample degrees of freedom whenever B is large relative to Ubar, since that signals the imputations disagree with each other a lot, which should cost some confidence.

The pooled 95% CI, 52.259 to 54.812, is 2.553 wide, noticeably wider than the single imputation's 1.835. Rubin's rules did not make the estimate worse. They made the stated uncertainty honest.

::widget styled-table {"cols":["imputation","Q (completed mean)","U (within variance)"],"rows":[["1",53.436,0.3148],["2",53.588,0.3113],["3",53.561,0.3034],["4",53.429,0.3193],["5",52.987,0.3120],["6",53.582,0.3179],["7",53.482,0.3359],["8",53.753,0.3093],["9",53.346,0.3037],["10",53.319,0.3233],["11",54.413,0.3162],["12",53.485,0.3234],["13",53.132,0.2977],["14",53.710,0.3287],["15",53.603,0.3301],["16",53.865,0.2914],["17",53.917,0.3187],["18",53.470,0.3249],["19",53.101,0.3498],["20",53.528,0.3119]],"title":"Twenty imputations of mean income","note":"Qbar averages the Q column. B is how much that column scatters around its own average."}

Switch to the report view and the same 20 rows read the same way, just more cleanly, which is the point: Rubin's rules need nothing more than the arithmetic already done on this table.

But does any of this actually fix the coverage problem? Let's redraw the survey 1000 times again, exactly as before, and check how often the pooled interval contains the truth.

=== step === concept
## Does the fix actually work?

Run the exact same 1000-resample study as before, but pool m = 20 imputations with Rubin's rules inside each repeat, instead of filling once.

```r
# Same 1000-resample study, but pooling m = 20 imputations with
# Rubin's rules each time instead of filling once
set.seed(42)
covered_mi <- logical(reps)
widths_mi <- numeric(reps)

for (i in seq_len(reps)) {
  np <- rpois(400, 8) + 1
  ik <- 40 + 1.5 * np + rnorm(400, 0, 10)
  ms <- rbinom(400, 1, plogis(-0.55 - 0.22 * (np - mean(np)))) == 1
  obs_i <- data.frame(num_purchases = np, income_k = ik)[!ms, ]
  fit_i <- lm(income_k ~ num_purchases, data = obs_i)
  rsd_i <- summary(fit_i)$sigma
  pred_i <- predict(fit_i, newdata = data.frame(num_purchases = np[ms]))

  Qi <- numeric(m); Ui <- numeric(m)
  for (k in seq_len(m)) {
    fill_ik <- ifelse(ms, NA, ik)
    fill_ik[ms] <- pred_i + rnorm(sum(ms), 0, rsd_i)
    Qi[k] <- mean(fill_ik)
    Ui[k] <- (sd(fill_ik) / sqrt(400))^2
  }
  Qbar_i <- mean(Qi); Ubar_i <- mean(Ui); B_i <- var(Qi)
  T_i <- Ubar_i + (1 + 1 / m) * B_i
  df_i <- (m - 1) * (1 + Ubar_i / ((1 + 1 / m) * B_i))^2
  ci_i <- Qbar_i + c(-1, 1) * qt(0.975, df_i) * sqrt(T_i)
  widths_mi[i] <- diff(ci_i)
  covered_mi[i] <- ci_i[1] <= true_mean & true_mean <= ci_i[2]
}

cat("coverage:", round(100 * mean(covered_mi), 1), "%\n")
cat("mean width:", round(mean(widths_mi), 3), "\n")
#> coverage: 91.6 %
#> mean width: 2.466 
```

Coverage rises from 80.4% to 91.6%, and the mean width grows from 1.759 to 2.466. That is still short of the nominal 95%, because this fill model is a simple one and residual noise is only one source of imperfection in it. But a 91.6% interval gets you far closer to the truth than an 80.4% one that, on paper, looked almost identical in width to an interval built from real data.

=== step === concept
## What goes into the fill model matters as much as the loop

Pooling m imputations correctly does not save you from a bad fill model. Here is total_spend, each customer's total spend, which has not been used yet. If you had every customer's real income_k, with nothing missing, regressing total_spend on income_k gives one slope. The question is whether a downstream regression on the imputed income_k recovers that slope, and whether it matters if the fill model itself used total_spend.

```r
# Compare two fill models by pooling the slope of total_spend on income_k,
# m = 20 times each
run_mi_slope <- function(fit_model) {
  rsd <- summary(fit_model)$sigma
  pred_m <- predict(fit_model, newdata = customers[missing_income, ])
  slopes <- numeric(m)
  for (k in seq_len(m)) {
    fill_k <- customers$income_k_obs
    fill_k[missing_income] <- pred_m + rnorm(sum(missing_income), 0, rsd)
    dd <- customers
    dd$income_k_filled <- fill_k
    fit_k <- lm(total_spend ~ income_k_filled, data = dd)
    slopes[k] <- coef(fit_k)[["income_k_filled"]]
  }
  mean(slopes)
}

set.seed(42)
imp_model_wide <- lm(income_k ~ num_purchases + total_spend, data = observed)

slope_true   <- coef(lm(total_spend ~ income_k, data = customers))[["income_k"]]
slope_narrow <- run_mi_slope(imp_model)
slope_wide   <- run_mi_slope(imp_model_wide)

cat("true slope:", round(slope_true, 3), "\n")
cat("pooled slope, fill model WITHOUT the outcome:", round(slope_narrow, 3), "\n")
cat("pooled slope, fill model WITH the outcome:", round(slope_wide, 3), "\n")
#> true slope: 2.738 
#> pooled slope, fill model WITHOUT the outcome: 1.887 
#> pooled slope, fill model WITH the outcome: 2.711 
```

The true slope, 2.738, comes from the full, uncensored data. The fill model that predicts income_k from num_purchases alone pools a slope of 1.887, badly attenuated toward zero. The fill model that also uses total_spend to predict the missing income_k values pools a slope of 2.711, close to the true 2.738.

This is the surprising part. Using total_spend to help predict missing income_k, even though total_spend is the very outcome of the regression you ultimately care about, is not circular and not cheating. Leaving the outcome out of the fill model is what breaks the downstream estimate.

Here is why. The narrow fill model predicts income_k purely from num_purchases, and that correlation is only a moderate 0.433, so num_purchases explains just part of income_k. Whatever relationship exists between the part of income_k that num_purchases cannot explain and total_spend gets thrown away every time a missing value is filled from that narrow model, and throwing it away again and again flattens the slope you measure afterward. Including total_spend in the fill model preserves exactly the part of that relationship the narrow model was destroying.

=== step === concept
## How many imputations is enough

m = 20 was a choice, not a rule. Rubin's rules make the right number computable, from the fraction of missing information, called lambda.

```r
# How much precision is lost at a given m, compared with running infinitely
# many imputations
lambda <- (B + B / m) / T
efficiency <- function(m_) 1 / (1 + lambda / m_)

for (m_try in c(3, 5, 10, 20)) {
  cat("m =", m_try, " efficiency =", round(100 * efficiency(m_try), 1), "%\n")
}
cat("lambda (fraction of missing information):", round(lambda, 3), "\n")
#> m = 3  efficiency = 92.4 %
#> m = 5  efficiency = 95.3 %
#> m = 10  efficiency = 97.6 %
#> m = 20  efficiency = 98.8 %
#> lambda (fraction of missing information): 0.246 
```

Lambda, 0.246, measures how much of the total variance in Qbar comes from the imputations disagreeing with each other, rather than from ordinary sampling noise, roughly a quarter here. That is not the same number as the 38.8% of values that went missing. The two measure different things, and mixing them up is a common and costly confusion.

Efficiency climbs fast and then flattens. m = 5 already recovers 95.3% of the precision you would get from infinitely many imputations, and m = 10 gets you to 97.6%. Past m = 10, you are trading a lot more computing for very little more precision in the point estimate.

But efficiency is about the point estimate alone. The standard error itself is more variable at small m, since B is estimated from only m values of Q. A commonly used rule of thumb is to run m close to the percentage of missing values, here close to 39, when a stable standard error matters more than squeezing out that last percent of efficiency.

=== step === quiz
## Quick check: reading a multiple-imputation report

A colleague describes their approach like this: "I ran the imputation three times (m = 3), each time predicting the missing income_k from num_purchases alone. Since all three completed datasets gave close to the same mean, I just reported the first one's result and its ordinary standard error." Which description names every real problem with this approach?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- Reporting one run's result, never pooled with Rubin's rules, keeps the interval exactly as narrow as single imputation no matter how many times the loop ran. The fill model also leaves out total_spend, which can attenuate a downstream estimate the same way any outcome-blind fill model does. And m = 3, while not the most damaging issue, is on the low side for a sample missing nearly 40% of one variable, where a stable standard error favours a larger m. ::ok Right. Running the loop three times bought nothing here, because only one of the three results was ever used. You have to pool with Rubin's rules to get the wider, honest interval. Even with pooling, a fill model missing a variable that matters downstream biases what you compute next, and m = 3 is efficient enough for the point estimate alone but low for a stable standard error at this much missingness.
- m = 3 is far too few imputations. Raising it to m = 20 or more is the whole fix. ::no
- The fill model should have included the outcome variable, since leaving it out always introduces bias no matter how the imputations are pooled. ::no
- Nothing is wrong here. Three completed datasets agreeing closely is itself evidence that the result is reliable. ::no Three datasets agreeing does not mean the report used them correctly. The colleague still reported a single run's standard error, which is exactly the too-narrow interval the coverage study measured, no matter how similar the three means happened to be. Raising m alone, or fixing only the fill model, repairs just one of the three problems here.

=== step === tryit
## Your turn: compute Rubin's total variance

Here is a smaller case to practice the one formula that matters most. A separate study pooled m = 10 imputations and got Ubar = 0.42 (the within variance) and B = 0.08 (the between variance). Compute T, the total variance the pooling formula calls for.

```r
# Ubar is the within-imputation variance, B is the between-imputation
# variance, and m is how many imputations were pooled.
# Compute T, the total variance.
Ubar <- 0.42
B <- 0.08
m <- 10
```
::check {"regex": "(?=.*Ubar)(?=.*B)(?=.*1\\s*[+]\\s*1\\s*/\\s*10)", "gate": true, "difficulty": "intermediate", "ok": "Right: T = 0.508. Ubar plus 1 plus 1 over m, times B, pools the two variances into one.", "no": "Add Ubar to B multiplied by (1 + 1 / 10): T <- Ubar + (1 + 1 / 10) * B"}
::solution
```r
# Pool the within and between variances into the total variance
T <- Ubar + (1 + 1 / 10) * B
T
#> [1] 0.508
```

0.508. On its own, Ubar, the within variance, was 0.42. Adding the between-imputation spread, scaled up slightly for running a finite m, pushed the total variance higher still, which is exactly what should happen whenever the imputations disagree even a little.

=== step === concept
## References

::prose-only the point is already made in numbers; references point to the sources for Rubin's rules and the fill-model rule

- Rubin, D. B. (1987). Multiple Imputation for Nonresponse in Surveys. Wiley. The original source for multiple imputation and for the pooling rules used throughout this lesson.
- Rubin, D. B. (1996). [Multiple imputation after 18+ years](https://doi.org/10.1080/01621459.1996.10476908). Journal of the American Statistical Association, 91(434), 473-489. Rubin's own account of how the method had, and had not, been used correctly in the years since.
- Barnard, J., and Rubin, D. B. (1999). [Small-sample degrees of freedom with multiple imputation](https://doi.org/10.1093/biomet/86.4.948). Biometrika, 86(4), 948-955. The source of the degrees-of-freedom formula used in the Rubin's rules step.
- Moons, K. G. M., Donders, R. A. R. T., Stijnen, T., and Harrell, F. E. (2006). [Using the outcome for imputation of missing predictor values was preferred](https://doi.org/10.1016/j.jclinepi.2006.01.009). Journal of Clinical Epidemiology, 59(10), 1092-1101. The paper behind the result on including the outcome in the fill model: it reduces bias rather than causing it.
- White, I. R., Royston, P., and Wood, A. M. (2011). [Multiple imputation using chained equations: issues and guidance for practice](https://doi.org/10.1002/sim.4067). Statistics in Medicine, 30(4), 377-399. The practical guidance behind the rule of thumb to run m near the percentage of missing values.

=== step === complete
## What you can now do with a dataset needing more than one fill

You now have the whole method, end to end, and the numbers that show why each part of it matters.

- Single imputation gets the point estimate roughly right, 53.576 against a true 53.5, but its interval, 1.835 wide, is built as if every value were real. Measured over 1000 resamples, that interval covers the truth only 80.4% of the time, not the 95% it claims.
- Multiple imputation repeats the fill model with noise added from its own residual spread, m times, then pools the results with Rubin's rules: a within variance, a between variance, a total variance, and a shrunk degrees of freedom. The pooled interval widens to 2.553, and its measured coverage rises to 91.6%.
- What goes into the fill model matters as much as the pooling itself. Leaving total_spend out of the model that predicts income_k pooled a slope of 1.887 against a true 2.738. Putting total_spend back in recovered 2.711.
- m does not need to be large for the point estimate alone. m = 5 already recovers 95.3% of the efficiency of running imputations forever. A stable standard error is a separate concern, and favours an m closer to the share of missing values, here close to 39.

The next time one of your variables has gaps in it, filling them in once and moving on is the easy mistake to make. Filling them in several times, and being honest about how much those fills disagree with each other, is the whole of what multiple imputation asks you to do.
