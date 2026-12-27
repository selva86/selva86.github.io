---
title: "Uncertainty Quantification Lesson 1: Prediction Intervals You Can Trust"
description: "Distinguish confidence intervals from prediction intervals in base R, measure empirical coverage on held-out orders, and spot when fan-shaped or heavy-tailed errors break lm() intervals."
catalog_blurb: "Build reliable prediction intervals and verify their real-world coverage."
post_type: "LESSON"
curriculum_id: "6.210.1"
course_id: "ds-uncertainty"
course_title: "Uncertainty Quantification in R"
course_lesson: "1"
course_total: "7"
course_landing: "R-Uncertainty-Course.html"
course_prev: ""
course_next: "Split-Conformal-Prediction.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
---

=== step === cover
## Prediction Intervals You Can Trust

<img src="www/lesson-scenes/Prediction-Intervals-You-Can-Trust.svg" alt="A kitchen cabinet above two quote ranges: a narrow emerald range for the average turnaround and a wide amber range for one new order, with an actual 24-day job landing outside the narrow range but inside the wide range." class="lesson-scene-img">

Nadia runs a small custom cabinetry workshop. Last month, she fitted a linear regression model to 40 past kitchen orders to quote turnaround days from cabinet count.

For a new 16-cabinet kitchen, her model printed a 95% interval of 18.7 to 20.6 days. The job actually finished in 24 days, and several other kitchens slipped past their promised window too.

Why did a 95% interval from `lm()` miss so many real jobs?

=== step === concept
## Average Jobs vs One New Job

Suppose four past orders all had exactly 16 cabinets. Even though their size was identical, their turnaround times bounced around because of paint curing, wall leveling, and delivery delays.

| Order | Cabinets | Actual days | Gap from average |
|---|---|---|---|
| A | 16 | 16.8 | -2.95 |
| B | 16 | 18.9 | -0.85 |
| C | 16 | 20.4 | +0.65 |
| D | 16 | 22.9 | +3.15 |

The average of these four orders is 19.75 days, yet individual jobs span 6.1 days from 16.8 to 22.9. That creates two different questions you can ask at 16 cabinets:

- A **confidence interval** estimates the range for the **average** turnaround across all 16-cabinet kitchens.
- A **prediction interval** estimates the range for **one new** 16-cabinet kitchen.

An individual order varies far more than the average of many orders, so a quote for one homeowner always needs the wider prediction interval.

=== step === quiz
## Pick the Right Interval

Nadia is writing a quote email for one homeowner ordering a single 16-cabinet kitchen. She wants a range that should contain that specific job 95% of the time.

Which interval should she send?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A homeowner cares about one specific kitchen, not the long-run average of all 16-cabinet kitchens, so the quote requires a prediction interval.", "no":"Think about whether Nadia is promising the long-run average of many jobs or the finish time of one single order."}
- The 95% confidence interval, because it gives a tighter promise for the customer.
- The 95% prediction interval, because it covers one new individual order.
- Neither, because 16 cabinets already appears in the past orders.
::hint Ask whether the target is a group average or one new observation.
::hint Individual jobs scatter widely around the average turnaround time.

=== step === concept
## Compute a Confidence Interval in Base R

Let's recreate Nadia's 40 past orders and compute the 95% confidence interval at 16 cabinets. First, `set.seed(42)` fixes the random draws so you see the exact same orders every time:

- `sample(4:24, 40, replace = TRUE)` draws 40 random cabinet counts from 4 to 24 (allowing repeat sizes).
- `8 + 0.75 * cab + rnorm(40, 0, 2.5)` builds turnaround days from 8 base days plus 0.75 days per cabinet and random noise (mean `0`, `sd = 2.5` days).
- `predict(..., interval = "confidence")` defaults to `level = 0.95` (95%) and prints `fit`, `lwr` (lower bound), and `upr` (upper bound).

```r
# Fit Nadia's 40 past orders and compute the 95% confidence interval
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)
new_job <- data.frame(cab = 16)

round(predict(fit, new_job, interval = "confidence"), 2)
#>     fit   lwr   upr
#> 1 19.65 18.75 20.55
```

That confidence interval runs from `18.75` to `20.55` days around the predicted center `fit = 19.65`, a span of only `1.80` days. It pins down the average turnaround for 16-cabinet kitchens, not the range for one new order, which is why the 24-day job blew right past it.

=== step === quiz
## Predict the Wider Output

Before running it, what happens when you switch `interval` to `"prediction"` and call `predict(fit, data.frame(cab = 16), interval = "prediction")` on Nadia's fitted line?

::predict {"correct":3, "gate":true, "code":"predict(fit, data.frame(cab = 16), interval = \"prediction\")", "ok":"Spot on. The center prediction stays 19.65 days, and the interval widens to 14.66 to 24.64 days to cover both line uncertainty and individual job noise.", "no":"Remember that interval = \"prediction\" keeps the same fitted center value while accounting for a single new job around the line."}
- It returns only the single number 19.65 with no lower or upper bounds.
- It returns a narrower range than 18.75 to 20.55 days.
- It keeps fit at 19.65 and widens lwr and upr substantially to cover one new job.
::hint Both interval types are centered on the exact same regression line value.
::hint Individual jobs scatter around the line far more than the average does.

=== step === concept
## Compute the Prediction Interval in Base R

Now run `predict()` with `interval = "prediction"` on the exact same fitted `lm()` object.

```r
# Compute the 95% prediction interval for one new 16-cabinet kitchen
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)
new_job <- data.frame(cab = 16)

round(predict(fit, new_job, interval = "prediction"), 2)
#>     fit   lwr   upr
#> 1 19.65 14.66 24.64
```

The center value stays `fit = 19.65` days, yet the interval expands to `14.66` to `24.64` days, a width of `9.98` days instead of `1.80`.

<img src="www/lesson-diagrams/Prediction-Intervals-You-Can-Trust/ci-vs-pi-bands.svg" alt="Scatterplot of 40 past kitchen cabinet orders with the fitted regression line, the narrow emerald 95 percent confidence band for the average turnaround, and the much wider amber 95 percent prediction band for one new order. At 16 cabinets the confidence interval spans 18.75 to 20.55 days while the prediction interval spans 14.66 to 24.64 days; a 24-day job falls outside the confidence interval but inside the prediction interval." class="lesson-diagram">

That 24-day job sits far outside the narrow green bar Nadia quoted, yet it lands comfortably inside the wide amber bar.

=== step === concept
## Why Prediction Intervals Stay Wide

Could Nadia shrink that 10-day prediction interval simply by collecting far more past orders? Let's compare her 40-order shop against a 4,000-order shop built from the exact same process.

Below, `widths <- function(n)` wraps the simulation so we can call it for both sample sizes, and `rbind()` stacks the two rows into one table. Because `predict(..., interval = ...)` returns a **matrix** rather than a data frame, `[1, "upr"]` and `[1, "lwr"]` pull row 1's bounds directly instead of using `$`.

```r
# Compare 95% interval widths at cab = 16 for n = 40 vs n = 4,000 orders
widths <- function(n) {
  set.seed(42)
  cb <- sample(4:24, n, replace = TRUE)
  dy <- round(8 + 0.75 * cb + rnorm(n, 0, 2.5), 1)
  fm <- lm(dy ~ cb)
  ci <- predict(fm, data.frame(cb = 16), interval = "confidence")
  pi <- predict(fm, data.frame(cb = 16), interval = "prediction")
  c(CI = ci[1, "upr"] - ci[1, "lwr"], PI = pi[1, "upr"] - pi[1, "lwr"])
}
round(rbind(n40 = widths(40), n4000 = widths(4000)), 2)
#>         CI   PI
#> n40   1.80 9.98
#> n4000 0.17 9.94
```

Multiplying sample size by 100 collapses the confidence interval from `1.80` days down to `0.17` days, while the prediction interval barely moves from `9.98` to `9.94` days.

=== step === widget
## Watch CI Width Collapse Against the PI Floor

These 9 exact 95% confidence interval widths come from Nadia's `cab = 16` kitchen across sample sizes from `n = 20` up to `n = 4,000` (`set.seed(42)`).

Switch between **line** and **bar**, press **Run**, and watch CI width collapse from `2.30` days down to `0.17` days while the dashed amber prediction interval floor stays near `10` days (`9.94` days at `n = 4,000`).

::widget chart-plotter {"data":[{"x":"n=20","y":2.30},{"x":"n=40","y":1.80},{"x":"n=80","y":1.16},{"x":"n=160","y":0.80},{"x":"n=320","y":0.61},{"x":"n=640","y":0.43},{"x":"n=1280","y":0.29},{"x":"n=2560","y":0.21},{"x":"n=4000","y":0.17}],"geoms":["line","bar"],"x":"sample_size","y":"ci_width","code":{"line":"ggplot(df, aes(factor(sample_size, levels = sample_size), ci_width)) +\n  geom_line(group = 1, color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  geom_hline(yintercept = 9.94, linetype = \"dashed\", color = \"#d97706\", linewidth = 1) +\n  annotate(\"text\", x = 5, y = 10.6, label = \"PI width floor at n=4000 (9.94 days)\", color = \"#b45309\") +\n  ylim(0, 11.8) +\n  labs(x = \"Training orders (n)\", y = \"95% interval width (days)\")","bar":"ggplot(df, aes(factor(sample_size, levels = sample_size), ci_width)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 9.94, linetype = \"dashed\", color = \"#d97706\", linewidth = 1) +\n  annotate(\"text\", x = 5, y = 10.6, label = \"PI width floor at n=4000 (9.94 days)\", color = \"#b45309\") +\n  ylim(0, 11.8) +\n  labs(x = \"Training orders (n)\", y = \"95% interval width (days)\")"}}

Why does the green line (or bars) drop toward zero while the amber line hits a floor?

- **Confidence interval:** uncertainty about the fitted line only, which shrinks as `1 / sqrt(n)` (so 100 times more orders makes it roughly 10 times narrower, from `1.80` down to `0.17` days).
- **Prediction interval:** line uncertainty **plus** the fixed day-to-day spread of one new order (`sd = 2.5` days; a 95% normal band spans roughly +/- 2 SDs, so close to `4 * 2.5 = 10` days wide).

Collecting more past orders pins down the average line, yet it cannot erase the random variation of one future kitchen.

=== step === quiz
## Why More Data Cannot Collapse It

Complete the summary of why the two intervals behave so differently as `n` grows.

::fill-blank {"gate":true, "prompt":"A confidence interval targets the ___ outcome, so more data shrinks its width toward zero. A prediction interval targets one new ___, so its width stops shrinking at the level of individual ___.", "blanks":["average","observation","noise"], "bank":["average","observation","noise","slope","sample size"], "ok":"Correct. You can pin down the average with more orders, but one new observation always brings its own random noise.", "no":"Match the first blank to the group summary, the second to a single future point, and the third to irreducible scatter."}
::hint A confidence interval describes the group mean estimated by the regression line.
::hint Even with 4,000 orders, one future kitchen still finishes early or late.

=== step === tryit
## Quote One New Kitchen in R

A customer asks for a turnaround quote on a single 20-cabinet kitchen using Nadia's 40-order model `fit`.

Replace `____` with a `predict()` call that computes the 95% **prediction** interval for `cab = 20` and stores it in `quote_20`. Pass a one-row data frame with column `cab = 20` (inline or via a `new_job` variable) and set `interval = "prediction"`.

```r
# Compute a 95% prediction interval for one 20-cabinet kitchen
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)

quote_20 <- ____
round(quote_20, 2)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:quote_20[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*quote_20[ \\t]*(?:<-|=)(?![=])|fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])|quote_20[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*days[ \\t]*~[ \\t]*cab[ \\t]*[)]|[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*days[ \\t]*~[ \\t]*cab[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*quote_20[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict(?:\\.lm)?\\s*[(]\\s*(?:(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')(?:\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*)?|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)](?:\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*)?|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*new_job[ \\t]*(?:<-|=)[ \\t]*(?:data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)]|[(][ \\t]*data\\.frame\\s*[(]\\s*cab[ \\t]*=[ \\t]*20(?:\\.0+|L)?\\s*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*quote_20[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict(?:\\.lm)?\\s*[(]\\s*(?:(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')(?:\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*)?|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job(?:\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*)?|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job|(?:object[ \\t]*=[ \\t]*)?fit\\s*,\\s*level[ \\t]*=[ \\t]*0?\\.950*\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?new_job\\s*,\\s*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction'))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:new_job[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*new_job[ \\t]*(?:<-|=)(?![=])|quote_20[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnew_job\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*new_job[ \\t]*(?:<-|=)(?![=]))))[\\s\\S]*$","gate":true,"ok":"Nice work. For a single 20-cabinet kitchen, the 95% prediction interval runs from 17.08 to 27.21 days.","no":"Call predict() with fit, a data frame where cab = 20, and interval = \"prediction\" (the default level is already 0.95)."}
::hint Use `data.frame(cab = 20)` as the `newdata` argument to `predict()`.
::hint Set `interval = "prediction"` rather than `"confidence"`.
::solution
```r
# Compute a 95% prediction interval for one 20-cabinet kitchen
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)

quote_20 <- predict(fit, data.frame(cab = 20), interval = "prediction")
round(quote_20, 2)
```

=== step === concept
## What Empirical Coverage Means

Once you switch to `interval = "prediction"`, you still need to check whether those intervals actually hit their 95% promise on jobs the model never saw. Look at the first four held-out orders from a test batch:

| Order | Cabinets | Lower (`lwr`) | Upper (`upr`) | Actual days | Covered? |
|---|---|---|---|---|---|
| 1 | 19 | 16.5 | 26.6 | 20.4 | TRUE |
| 2 | 4 | 7.1 | 17.2 | 11.2 | TRUE |
| 3 | 15 | 14.0 | 24.0 | 20.5 | TRUE |
| 4 | 24 | 19.5 | 29.8 | 31.2 | FALSE |

Three of those four orders land inside their bounds, giving `3 / 4 = 0.75`. Scaling that exact check across hundreds of new jobs gives **empirical coverage**.

In R, `TRUE` counts as `1` and `FALSE` as `0`, so passing a logical vector to `mean()` returns the exact fraction covered (here `mean(c(TRUE, TRUE, TRUE, FALSE)) = 0.75`).

=== step === concept
## Measure Coverage on 200 New Jobs

Now run that exact check across 200 brand-new orders from Nadia's shop. Because `predict()` returns a matrix, pull all rows of both bounds with `[, "lwr"]` and `[, "upr"]` on `ci_test` and `pi_test`, and combine both checks element by element with `&`.

```r
# Test CI vs PI coverage on 200 brand-new orders from the same shop
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)

set.seed(99)
cab_new <- sample(4:24, 200, replace = TRUE)
days_new <- round(8 + 0.75 * cab_new + rnorm(200, 0, 2.5), 1)

ci_test <- predict(fit, data.frame(cab = cab_new), interval = "confidence")
pi_test <- predict(fit, data.frame(cab = cab_new), interval = "prediction")

round(c(
  CI_coverage = mean(days_new >= ci_test[, "lwr"] & days_new <= ci_test[, "upr"]),
  PI_coverage = mean(days_new >= pi_test[, "lwr"] & days_new <= pi_test[, "upr"])
), 3)
#> CI_coverage PI_coverage 
#>        0.29        0.94
```

On the exact same 200 new jobs, those two numbers tell the whole story:

- `CI_coverage = 0.29`: captured only 58 of 200 orders (missing 71% of customers).
- `PI_coverage = 0.94`: captured 188 of 200 orders, sitting right beside the 95% target.

=== step === quiz
## Gauge a Healthy Coverage Rate

Think about the general rule for checking any target interval percentage on fresh test orders.

::slider-guess {"gate":true, "min":50, "max":100, "step":1, "start":70, "answer":90, "tol":4, "label":"If you build 90% prediction intervals when the model matches how real orders behave, roughly what % of 200 new orders should land inside?", "unit":"%", "ok":"Yes. A well-calibrated 90% prediction interval should capture close to 90% of held-out observations.", "no":"Look at the target percentage printed on the interval itself: 90% means roughly 90 out of every 100 new orders."}
::hint Match the expected coverage to the target interval percentage (for example, 90% instead of 95%).
::hint Small random sampling variation around the target is normal with 200 test jobs.

=== step === tryit
## Compute Empirical Coverage in R

The code below fits Nadia's 40-order model, simulates 200 held-out orders in `cab_new` and `days_new`, and stores their 95% prediction intervals in `pi_test`.

Replace `____` with a `mean()` expression that computes the share of held-out `days_new` values falling between `pi_test[, "lwr"]` and `pi_test[, "upr"]` (inclusive).

```r
# Measure empirical coverage of the 95% prediction intervals
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)

set.seed(99)
cab_new <- sample(4:24, 200, replace = TRUE)
days_new <- round(8 + 0.75 * cab_new + rnorm(200, 0, 2.5), 1)
pi_test <- predict(fit, data.frame(cab = cab_new), interval = "prediction")

coverage <- ____
coverage
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:coverage[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*coverage[ \\t]*(?:<-|=)(?![=])|pi_test[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pi_test[ \\t]*(?:<-|=)(?![=])|days_new[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*days_new[ \\t]*(?:<-|=)(?![=])|fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])|coverage[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpi_test\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pi_test[ \\t]*(?:<-|=)(?![=])|coverage[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdays_new\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*days_new[ \\t]*(?:<-|=)(?![=])|pi_test[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*days[ \\t]*~[ \\t]*cab[ \\t]*[)]|[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*days[ \\t]*~[ \\t]*cab[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pi_test[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict(?:\\.lm)?[ \\t]*[(][ \\t]*fit[ \\t]*,[ \\t]*data\\.frame[ \\t]*[(][ \\t]*cab[ \\t]*=[ \\t]*cab_new[ \\t]*[)][ \\t]*,[ \\t]*interval[ \\t]*=[ \\t]*(?:\"prediction\"|'prediction')[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*coverage[ \\t]*(?:<-|=)[ \\t]*(?:base::)?mean\\s*[(]\\s*(?:x[ \\t]*=[ \\t]*)?(?:[(]\\s*(?:[(]\\s*)?)?(?:(?:days_new[ \\t]*>=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*<=[ \\t]*days_new)\\s*(?:[)]\\s*)?&\\s*(?:[(]\\s*)?(?:days_new[ \\t]*<=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*>=[ \\t]*days_new)|(?:days_new[ \\t]*<=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*>=[ \\t]*days_new)\\s*(?:[)]\\s*)?&\\s*(?:[(]\\s*)?(?:days_new[ \\t]*>=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*<=[ \\t]*days_new))(?:\\s*[)](?:\\s*[)])?)?\\s*(?:,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F)\\s*)?[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:[(]\\s*)?)?(?:(?:days_new[ \\t]*>=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*<=[ \\t]*days_new)\\s*(?:[)]\\s*)?&\\s*(?:[(]\\s*)?(?:days_new[ \\t]*<=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*>=[ \\t]*days_new)|(?:days_new[ \\t]*<=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"upr\"|'upr'|3L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*>=[ \\t]*days_new)\\s*(?:[)]\\s*)?&\\s*(?:[(]\\s*)?(?:days_new[ \\t]*>=[ \\t]*pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D|pi_test[ \\t]*\\x5B[ \\t]*,[ \\t]*(?:\"lwr\"|'lwr'|2L?)(?:[ \\t]*,[ \\t]*drop[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*\\x5D[ \\t]*<=[ \\t]*days_new))(?:[ \\t]*[)](?:[ \\t]*[)])?)?(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)coverage[ \\t]*(?:<-|=)[ \\t]*(?:base::)?mean\\s*[(]\\s*(?:x[ \\t]*=[ \\t]*)?\\1\\s*(?:,\\s*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F)\\s*)?[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Correct. 0.94 (188 out of 200 new orders) land inside the 95% prediction intervals.","no":"Combine two comparisons with & (checking that days_new is at least pi_test[, \"lwr\"] and at most pi_test[, \"upr\"]), then pass that logical vector to mean()."}
::hint An outcome is covered when it is greater than or equal to `"lwr"` AND less than or equal to `"upr"`.
::hint In R, `mean()` of a `TRUE`/`FALSE` vector gives the proportion that are `TRUE`.
::solution
```r
# Measure empirical coverage of the 95% prediction intervals
set.seed(42)
cab <- sample(4:24, 40, replace = TRUE)
days <- round(8 + 0.75 * cab + rnorm(40, 0, 2.5), 1)
fit <- lm(days ~ cab)

set.seed(99)
cab_new <- sample(4:24, 200, replace = TRUE)
days_new <- round(8 + 0.75 * cab_new + rnorm(200, 0, 2.5), 1)
pi_test <- predict(fit, data.frame(cab = cab_new), interval = "prediction")

coverage <- mean(days_new >= pi_test[, "lwr"] & days_new <= pi_test[, "upr"])
coverage
```

=== step === concept
## Trap 1: Spread That Grows With Size

So far, every kitchen shared the exact same error spread (`sd = 2.5` days). Real workshops rarely stay that uniform. Small 6-cabinet vanities finish within a day or two of plan, while large 22-cabinet kitchens swing by a week or more because of custom trim, crooked walls, and hardware delays.

When error spread changes across values of the predictor, the data has **heteroskedasticity** (non-constant variance). Textbook `lm()` pools one single residual standard deviation (built from each order's actual minus predicted days) across the whole shop and draws an almost constant-width band everywhere. The diagram below depicts a **separate 80-order fan-shaped shop** with wider overall spread.

<img src="www/lesson-diagrams/Prediction-Intervals-You-Can-Trust/fan-vs-flat-band.svg" alt="Scatterplot of 80 training kitchen orders where turnaround spread widens with cabinet count. The flat pooled lm 95 percent prediction band is too wide for small jobs and too narrow for large kitchens. Badges show coverage across 1,000 held-out test orders: 100.0 percent on small jobs up to 10 cabinets, 96.5 percent on mid-size jobs, and 86.1 percent on large kitchens of 18 or more cabinets." class="lesson-diagram">

That constant-width band in the diagram above hands small vanities a ~20-day-wide quote window, far wider than those small jobs actually need, while leaving big kitchens dangerously tight.

=== step === concept
## Slicing Coverage by Job Size

Let's simulate that same 80-order fan-shaped shop (`12 + 0.75 * cab_h`, with error SD growing linearly as `0.35 * cab_h - 0.6`, from `1.5` days at 6 cabinets to `7.1` days at 22) and test 1,000 new orders. In `hit_h[cab_ht <= 10]`, the bracket expression uses logical subsetting to check coverage inside each size slice.

```r
# Fan-shaped errors: true SD is 1.5 days at 6 cabinets, 7.1 days at 22
set.seed(123)
cab_h <- sample(4:24, 80, replace = TRUE)
days_h <- round(12 + 0.75 * cab_h + rnorm(80, 0, 0.35 * cab_h - 0.6), 1)
fit_h <- lm(days_h ~ cab_h)

set.seed(456)
cab_ht <- sample(4:24, 1000, replace = TRUE)
days_ht <- round(12 + 0.75 * cab_ht + rnorm(1000, 0, 0.35 * cab_ht - 0.6), 1)
pi_h <- predict(fit_h, data.frame(cab_h = cab_ht), interval = "prediction")
hit_h <- days_ht >= pi_h[, "lwr"] & days_ht <= pi_h[, "upr"]

round(c(
  overall = mean(hit_h),
  small_le10 = mean(hit_h[cab_ht <= 10]),
  mid_11_17 = mean(hit_h[cab_ht >= 11 & cab_ht <= 17]),
  large_ge18 = mean(hit_h[cab_ht >= 18])
), 3)
#>    overall small_le10  mid_11_17 large_ge18 
#>      0.943      1.000      0.965      0.861
```

Overall coverage looks healthy at `0.943`, yet counting the 1,000 simulated test orders inside each size slice exposes the split:

- Small (`<= 10` cabinets, 330 orders): `1.000` coverage (0 misses).
- Mid-size (11 to 17 cabinets, 346 orders): `0.965` coverage (12 misses).
- Large (`>= 18` cabinets, 324 orders): `0.861` coverage (45 misses, nearly 1 in 7 late or early).

=== step === concept
## Spot the Funnel Before Quoting

How do you catch non-constant spread before waiting for 1,000 future orders? Check the training **residuals** (each order's actual minus predicted days, from `resid()`) against the **fitted (predicted) values** (from `fitted()`).

Below, `plot(f, r)` graphs residuals against fitted turnaround days with a dashed zero line (`abline(h = 0, lty = 2)`).

Then `sd()` checks how wide the residuals spread inside three fitted-day bins that roughly match the `<= 10`, `11 to 17`, and `>= 18` cabinet groups: small (`<= 20` days), mid (over `20` up to `26` days), and large (`> 26` days):

```r
# Check training residuals vs fitted values to spot a funnel early
set.seed(123)
cab_h <- sample(4:24, 80, replace = TRUE)
days_h <- round(12 + 0.75 * cab_h + rnorm(80, 0, 0.35 * cab_h - 0.6), 1)
fit_h <- lm(days_h ~ cab_h)

f <- fitted(fit_h)
r <- resid(fit_h)
plot(f, r, xlab = "Fitted turnaround (days)", ylab = "Residual (days)")
abline(h = 0, lty = 2)

round(c(small_sd = sd(r[f <= 20]), mid_sd = sd(r[f > 20 & f <= 26]),
        large_sd = sd(r[f > 26])), 2)
#> small_sd   mid_sd large_sd 
#>     1.76     5.01     7.14 
```

A healthy fit forms an even horizontal ribbon around zero with similar spread across all three bins. Here, the residual standard deviation more than quadruples from `1.76` days on small jobs to `7.14` days on large jobs, fanning outward as fitted values grow and warning you before a single new quote goes out.

=== step === quiz
## What Goes Wrong in a Funnel Shop?

When errors fan out as job size grows, which statements are TRUE about standard `lm()` 95% prediction intervals? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Exactly right. A pooled SD pads small orders and starves large orders, while overall coverage can stay deceptively close to 95%.", "no":"Remember the numbers from the funnel shop: overall coverage was 94.3%, yet small orders hit 100% and large orders fell to 86.1%."}
- Small jobs get needlessly wide, padded quote windows.
- Large jobs miss their promised window more often than 5% of the time.
- Overall coverage always collapses below 50%.
- Collecting 4,000 past orders fixes the unequal spread automatically.
::hint Compare coverage inside the small group (`<= 10`) against the large group (`>= 18`).
::hint Even with huge samples, `lm()` still applies one single constant residual SD everywhere.

=== step === concept
## Trap 2: Heavy-Tailed Delay Spikes

::prose-only concrete 5-order backorder example introducing heavy-tailed errors before the simulation

Even when error spread stays constant across job sizes, `lm()` makes a second assumption: bell-shaped (normal) errors. Under a bell curve, almost every order lands within two or three standard deviations of the line.

Now picture five similar kitchen orders where four finish within +/- 2 days of plan, and the fifth hits a +23-day hardware backorder spike. Most days look calm, yet rare shocks dominate the worst misses.

When a process produces mostly normal-sized errors alongside occasional extreme spikes, it has **heavy-tailed errors**. Standard `lm()` prediction intervals underestimate how far those rare spikes can travel.

=== step === concept
## How Heavy Tails Stretch True Spread

To simulate heavy-tailed delays in base R, we use `rt(60, df = 3)`: a bell-like Student-t curve whose degrees-of-freedom dial `df` controls tail weight (smaller `df` throws bigger rare spikes; large `df` approaches a normal bell curve).

Compare normal noise against Student-t noise when both are multiplied by `2`:

| Error draw in R | Tail shape | Unscaled SD | Multiplied by `2` |
|---|---|---|---|
| `2 * rnorm(60, 0, 1)` | Normal bell curve | `1.00` | `2.00` days |
| `2 * rt(60, df = 3)` | Heavy-tailed (`df = 3`) | `sqrt(3)` (~`1.73`) | `2 * sqrt(3)` (~`3.46` days) |

Why is `2 * rt(60, df = 3)` wider than `2` days? Rare extreme spikes inflate its spread by `sqrt(df / (df - 2))` whenever `df > 2` (at `df <= 2`, extreme spikes make the SD infinite). Plugging in `df = 3` gives `sqrt(3 / 1) = sqrt(3)`, stretching true spread to `3.46` days.

=== step === concept
## Fit One Calm Heavy-Tailed Shop

Now simulate one 60-order shop using `2 * rt(60, df = 3)` (true spread `3.464` days, constant across cabinet counts). Fit `lm()` and read `summary(fit_t)$sigma`, the single residual standard deviation `lm()` estimates from those 60 training orders:

```r
# Fit lm() on one 60-order heavy-tailed sample and inspect estimated sigma
set.seed(11)
cab_t <- sample(4:24, 60, replace = TRUE)
days_t <- round(12 + 0.75 * cab_t + 2 * rt(60, df = 3), 1)
fit_t <- lm(days_t ~ cab_t)

round(c(estimated_sigma = summary(fit_t)$sigma, true_sd = 2 * sqrt(3)), 3)
#> estimated_sigma         true_sd 
#>           2.671           3.464
```

Even though the true day-to-day spread is `3.464` days, the 60 training orders gave a much calmer estimate of `2.671` days.

=== step === quiz
## Check: Why Did Sigma Look So Calm?

The true error standard deviation of `2 * rt(n, df = 3)` is `3.464` days, yet `summary(fit_t)$sigma` on those 60 training orders came back at `2.671` days. Why did the training fit underestimate the real spread?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Extreme heavy-tailed spikes are rare, so a 60-order sample can easily miss them and make the shop look far calmer than it really is.", "no":"Think about how often a rare +20-day backorder spike shows up inside only 60 orders."}
- Because `lm()` always divides `sigma` by `sqrt(3)` when `df = 3`.
- Because rare extreme spikes often miss a small 60-order training sample, making `sigma` look calmer than the true spread.
- Because `sample(4:24, 60, replace = TRUE)` removed all large cabinet orders.
::hint Heavy tails produce mostly ordinary errors with only occasional extreme shocks.
::hint In a small 60-order window, those occasional shocks may not happen yet.

=== step === concept
## Test That Calm Fit on 2,000 New Orders

Now test that calm `fit_t` model on 2,000 future orders drawn from the exact same `2 * rt(2000, df = 3)` process. Here `level = 0.99` asks `predict()` for a 99% prediction interval instead of the default 95%.

```r
# Heavy-tailed errors: test the calm 60-job fit on 2,000 new orders
set.seed(11)
cab_t <- sample(4:24, 60, replace = TRUE)
days_t <- round(12 + 0.75 * cab_t + 2 * rt(60, df = 3), 1)
fit_t <- lm(days_t ~ cab_t)

set.seed(22)
cab_tt <- sample(4:24, 2000, replace = TRUE)
days_tt <- round(12 + 0.75 * cab_tt + 2 * rt(2000, df = 3), 1)
pi95_t <- predict(fit_t, data.frame(cab_t = cab_tt), interval = "prediction", level = 0.95)
pi99_t <- predict(fit_t, data.frame(cab_t = cab_tt), interval = "prediction", level = 0.99)

round(c(
  cov_95 = mean(days_tt >= pi95_t[, "lwr"] & days_tt <= pi95_t[, "upr"]),
  cov_99 = mean(days_tt >= pi99_t[, "lwr"] & days_tt <= pi99_t[, "upr"]),
  worst_99_over = max(days_tt - pi99_t[, "upr"])
), 3)
#>        cov_95        cov_99 worst_99_over 
#>         0.914         0.955        23.217
```

Once 2,000 future orders arrive, the rare spikes show up and coverage breaks down:

- `cov_95 = 0.914`: nearly double the promised 5% miss rate.
- `cov_99 = 0.955`: more than four times the promised 1% miss rate.
- `worst_99_over = 23.217`: the worst late order missed the 99% upper bound by 23.217 days.

=== step === concept
## Why That Was Not Just One Unlucky Sample

You might wonder if that 60-order sample just got unlucky. To check, we simulated 500 separate shops back at Nadia's 40-order size (500 future orders each), comparing heavy-tailed errors against normal errors set to the exact same `3.464`-day true standard deviation:

| Metric (500 shops, `n = 40` each) | Normal (`sd = 3.464`) | Heavy-tailed (`sd = 3.464`) |
|---|---|---|
| Average 95% coverage | 95.0% | 94.0% |
| Shops dropping below 92% coverage (at 95% level) | 15.0% (40-order sample noise) | 22.6% |
| Average 99% coverage | 99.1% | 97.0% |
| Typical worst late miss past 95% upper bound | 3.3 days | 11.6 days |

Average 95% coverage barely budges because occasional training spikes inflate `sigma` in some shops while calm training windows leave other shops with intervals that are too narrow. What breaks is shop-to-shop reliability and tail safety.

=== step === quiz
## Match Symptom to Root Cause

Match each quote failure you might observe on held-out orders to the mistake that produced it.

::match {"gate":true, "prompt":"Connect each symptom on the left to its root cause on the right.", "pairs":[["Quote is ~1.8 days wide and misses 71% of new jobs","Used a confidence interval for an individual job"],["Overall coverage is 94.3%, yet large jobs cover 86.1%","Heteroskedastic (fan-shaped) errors"],["Training sigma looks calm, yet 99% quotes miss the upper bound by 23 days","Heavy-tailed delay spikes"]], "ok":"All three matched. Narrow bands signal the wrong interval type, lopsided group coverage signals changing spread, and extreme tail misses signal heavy tails.", "no":"Look at which assumption fails in each case: target quantity, constant spread across x, or normal bell-shaped tails."}
::hint Compare the 29% coverage mistake from Nadia's first quote against the two assumption traps.
::hint Slice-by-size imbalance points directly to changing spread across cabinet count.

=== step === quiz
## Order the Quote-Checking Workflow

Put these four checks in the sensible order before trusting turnaround quotes on real customer orders.

::reorder {"gate":true, "prompt":"Drag the steps from first (top) to last (bottom).", "ok":"Solid workflow. Pick the right interval first, inspect residual shape, verify overall held-out coverage, and then slice by size and inspect tail misses.", "no":"Start by computing the right interval type, diagnose the fit residuals, measure overall coverage on new data, and finish by slicing and checking extremes."}
- Fit lm() and compute interval = "prediction" (not "confidence")
- Inspect residuals versus fitted values for a funnel shape before waiting for future orders
- Measure overall empirical coverage on held-out test orders
- Slice held-out coverage by job size and check worst misses past the bound
::hint You cannot inspect prediction coverage before choosing the right interval type.
::hint Checking overall coverage alone hides fan-shaped under-coverage, so slicing comes last.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: predict.lm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html) - base R reference for `interval = "confidence"` and `interval = "prediction"` arguments and standard error calculation.
- [NIST/SEMATECH e-Handbook of Statistical Methods](https://www.itl.nist.gov/div898/handbook/) - process modeling chapters covering prediction intervals, residual diagnostics, and constant-variance assumptions.
- [Penn State STAT 462: Applied Regression Analysis](https://online.stat.psu.edu/stat462/) - clear walkthrough contrasting confidence intervals for the mean response against prediction intervals for a new observation.
- [James, Witten, Hastie, and Tibshirani: An Introduction to Statistical Learning](https://www.statlearning.com/) - foundational treatment of linear regression prediction uncertainty and irreducible error.

=== step === complete
## Lesson Complete

You can now choose `interval = "prediction"` for individual quotes and measure empirical coverage on held-out orders in base R. By checking residual plots, slicing coverage by job size, and inspecting extreme misses, you can catch fan-shaped and heavy-tailed failures before trusting a quote window.

Next lesson, you will build prediction intervals that keep their coverage guarantee without relying on the bell-curve assumption at all.
