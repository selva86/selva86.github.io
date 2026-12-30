---
title: "Regression Modeling Strategies Lesson 6: Events Per Variable and Model Calibration"
description: "Learn why rare outcomes limit logistic regression complexity, how to measure calibration-in-the-large and calibration slope in base R, and how heuristic shrinkage calms overconfident risk predictions."
date: "2026-12-29"
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.70.6"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "6"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "Measuring-How-Optimistic-Your-Model-Is.html"
course_next: "Presenting-a-Model-So-It-Survives-Review.html"
webr: true
mathjax: true
target_minutes: "14"
catalog_blurb: "Size logistic models by rare events and measure calibration slope."
keywords: "events per variable, EPV logistic regression, calibration slope, calibration in the large, heuristic shrinkage, overfitting binary model"
---

=== step === cover
## Events Per Variable and Model Calibration

<img src="www/lesson-scenes/How-Many-Events-per-Variable-You-Can-Afford.webp" alt="A compact cutaway wind-turbine nacelle where one small amber driving gear strains under a heavy cluster of larger green and tan gears" class="lesson-scene-img">

A regional wind-farm team tracked **400 turbines** over a year. Only **40 gearboxes failed**, while the other 360 ran without a hitch.

Thinking 400 rows was plenty of data, an engineer fit a risk model with **10 candidate predictors**. On last year's fleet, it separated risky gearboxes from safe ones cleanly, and several p-values looked small and tidy.

Next year, the model went live on a fresh fleet. It flagged dozens of healthy gearboxes as near-certain failures and labeled several failing ones almost safe.

Why did a model built on 400 turbines collapse on new ones?

=== step === concept
## The Rarer Outcome Sets Your Budget

Imagine predicting a coin that lands heads only 3 times in 100 flips. The 97 tails mostly repeat what the coin already does on average; only those 3 heads teach you what makes a head different.

Binary logistic regression faces the same bottleneck. In our wind farm, 360 turbines stayed healthy and only **40 failed**. If a different fleet had 360 failures and only 40 healthy turbines, the 40 healthy ones would become the bottleneck instead.

So your **effective sample size** is governed by the smaller group, written $\min(n_1, n_0)$, where $n_1$ is the event count (failures) and $n_0$ is the non-event count (healthy turbines).

<img src="www/lesson-diagrams/How-Many-Events-per-Variable-You-Can-Afford/minority-bottleneck.svg" alt="Three horizontal stacked bars of 400 turbines showing that both a 360-to-40 fleet and a 40-to-360 fleet give an effective bottleneck of 40, while a 200-to-200 fleet gives 200" class="lesson-diagram">

Notice the balanced 50/50 fleet at the bottom. With the same 400 rows, its minority-outcome budget (`min = 200` vs `40`) is five times as large as the 10% failure fleet.

=== step === concept
## Counting Events Per Variable Honestly

Now compare two models built on the same **40 gearbox failures**:

- A **2-term model** gives `40 / 2 = 20` failures per term.
- A **10-term model** gives `40 / 10 = 4` failures per term.

That ratio is **Events Per Variable (EPV)**:

$$\text{EPV} = \frac{\min(n_1, n_0)}{\text{df}}$$

Here, $\text{df}$ stands for **total candidate model degrees of freedom**, excluding the intercept (it only shifts the baseline average).

It is not just the predictors that stay after p-value screening: every dummy column, every spline (a flexible curved term built from extra basis pieces), and every dropped variable already spent budget, because screening over them lets the model chase random noise.

| Candidate input | How it is coded | df spent |
|---|---|---:|
| Vibration, oil temperature, age | 3 linear continuous terms | 3 |
| Turbine manufacturer (4 brands) | 3 dummy indicators ($k - 1$, number of brands minus 1) | 3 |
| Wind-gust curve | 1 spline with 3 degrees of freedom | 3 |
| Ambient humidity (tested, dropped) | Still counted as a candidate | 1 |
| **Total candidate budget** | **All terms minus intercept** | **10** |

The wind-farm model looks like 400 rows for 5 surviving predictors (9 surviving df), yet counting the dropped humidity check puts its real budget at `40 / 10 = 4.0` events per variable.

=== step === quiz
## Quick Check: Compute the True EPV

A second wind farm tracks **500 turbines** with **48 gearbox failures**. The team considers 1 continuous sensor (`1 df`), 1 five-brand manufacturer indicator (`4 df`), 1 three-df spline (`3 df`), and 4 extra predictors they tested with p-values and dropped (`4 df`).

Slide to the true EPV of this candidate modeling strategy.

::slider-guess {"gate":true, "min":1, "max":50, "step":1, "start":20, "answer":4, "tol":0, "label":"True EPV", "unit":" EPV", "ok":"Exact. Total candidate df is 1 + 4 + 3 + 4 = 12 (excluding the intercept), so EPV is 48 / 12 = 4.", "no":"Use the rarer count (48 failures, not 500 turbines) and sum every candidate degree of freedom, including dummies, spline terms, and dropped predictors."}
::hint A five-brand category spends 4 dummy terms, and dropped predictors still count in the denominator.
::hint Divide 48 by (1 + 4 + 3 + 4).

=== step === quiz
## Check: What Enters the EPV Denominator?

Suppose you are computing $\text{EPV} = \min(n_1, n_0) / \text{df}$ before deciding how complex a logistic model you can afford. Select every item that belongs in $\text{df}$.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right. Multi-level dummies, nonlinear basis terms, and screened-out candidates all spend degrees of freedom; the intercept does not.", "no":"Count every candidate slope parameter you let the data search over, excluding the single intercept term."}
- Dummy columns created for a multi-brand categorical predictor
- Extra basis terms added for a curved spline predictor
- A candidate variable you tested with a p-value and then dropped
- The model intercept term

::hint Ask yourself which pieces let the model chase noise in the predictors, not just shift the baseline average.
::hint Remember the table rule: all candidate terms minus the intercept.

=== step === concept
## How Low EPV Pushes Probabilities to Extremes

With only 4 failures per term, maximum likelihood estimates wobble wildly around the truth. Even when average coefficients look unbiased, random fitting noise adds extra variance to the **linear predictor** `lp` (each turbine's log-odds score), systematically pushing high and low predicted probabilities outward toward 0 and 1.

Run this tiny check in R. `plogis()` turns a log-odds value into a probability between 0 and 1 (and its inverse, `qlogis()`, turns a probability back into log-odds).

```r
# Compare true log-odds with stretched, noisy log-odds from a low-EPV fit
true_lp <- c(1.0, -2.0)
noisy_lp <- c(2.2, -3.5)

data.frame(
  case = c("risky", "safe"),
  true_prob = round(plogis(true_lp), 3),
  noisy_prob = round(plogis(noisy_lp), 3)
)
#>    case true_prob noisy_prob
#> 1 risky     0.731      0.900
#> 2  safe     0.119      0.029
```

Look closely at what broke. The ranking of risky above safe turbines barely flinches. Yet the predicted probabilities jumped from **73% to 90%** at the top and from **12% down to 3%** at the bottom. The model became **overconfident**.

=== step === concept
## Calibration-in-the-Large: Checking the Average Risk

To check whether a model is calibrated on a fresh fleet, inspect two numbers: first the overall average risk, then how far individual predictions spread.

Suppose your model predicts a 10% average failure rate on a fresh fleet while only 6% actually fail (over-predicting on average), or while 14% fail (under-predicting on average).

To measure that gap, grab the model's linear predictor `lp` with `predict(fit, newdata = test, type = "link")`. Unlike `type = "response"` (which returns probabilities between 0 and 1), `type = "link"` stays on the log-odds scale where logistic regression is linear.

Then fit `glm(y_test ~ offset(lp), family = binomial)` against the real test outcomes `y_test`. Here `offset(lp)` locks the slope of `lp` at 1 while R estimates one intercept shift:

$$\text{log-odds}(y_{\text{test}}) = \text{intercept} + 1 \cdot \text{lp}$$

The ideal **calibration-in-the-large** intercept is **0**: negative means predicted risks are too high on average, and positive means too low.

=== step === concept
## Calibration Slope: Checking Extreme Spread

Even when the average risk matches reality, individual predictions can still sit too close to 0 and 1. Fit `glm(y_test ~ lp, family = binomial)` so R estimates both terms of `intercept + slope * lp` against the real test outcomes `y_test`.

The ideal **calibration slope** is **1**: a slope **below 1** means predictions are too extreme (overconfident) and need shrinking inward. Notice `slope * lp` acts on the **log-odds** scale, not on raw probabilities: `plogis(0.60 * qlogis(0.90)) = 0.79` and `plogis(0.60 * qlogis(0.10)) = 0.21`.

<img src="www/lesson-diagrams/How-Many-Events-per-Variable-You-Can-Afford/calibration-curves.svg" alt="Calibration curves on a 0-to-1 grid comparing the ideal diagonal slope 1.00, an overconfident curve with slope 0.60, and a curve with slope 0.60 shifted down by intercept -0.50" class="lesson-diagram">

All three curves share the same predicted-versus-observed grid:

- **Green dashed diagonal:** ideal calibration (intercept `0`, slope `1.00`).
- **Amber curve:** overconfident slope `0.60` with intercept `0` (predicting `0.10` when true is `0.21`, and `0.90` when true is `0.79`).
- **Blue dashed curve:** slope `0.60` shifted by intercept `-0.50` (predicting `0.50` when true is `0.38`, both too high on average and too extreme).

=== step === quiz
## Predict: Reality Check a 90% Alert

Suppose your calibration check on a fresh fleet gives intercept `0.02` and slope `0.58` from the slope model. A new turbine receives a model alert of **90%** risk. Using `qlogis(0.90)` to get its log-odds and `plogis()` to convert back, roughly what failure probability do the test data actually support?

::predict {"correct":2, "gate":true, "code":"plogis(0.02 + 0.58 * qlogis(0.90))", "ok":"Spot on. qlogis(0.90) is 2.197, computing 0.02 plus 0.58 times 2.197 gives 1.294, and plogis(1.294) is 0.785 (about 79%, not 90%).", "no":"Because the calibration slope is 0.58 (well below 1), a bold 90% prediction gets pulled back down toward the middle."}
- About 0.90 (matches the alert closely)
- About 0.79 (pulled down toward the center)
- About 0.96 (pushed even closer to 1.00)
::hint A slope below 1 compresses positive log-odds toward zero.
::hint Compute 0.58 times roughly 2.2, then convert back to probability (0.73 is log-odds 1.0).

=== step === concept
## Auditing Our Wind-Farm Model in Base R

Let us simulate our 400-turbine training fleet (`df = 10`, with a 4-brand `make` factor contributing 3 dummies plus 7 numeric columns) and evaluate it on a fresh 5,000-turbine test fleet.

Notice we set the true effect of brand B (`makeB`) to **0.25** inside `make_fleet()`, using 3 extra noise columns in place of Slide 3's spline to hold total candidate df at `10`.

In the code, `eta` is true log-odds, `(make == "B")` turns `TRUE/FALSE` into `1/0`, `rbinom(n, 1, plogis(eta))` draws failures, `y ~ .` uses all other columns, and `unname()` strips names.

```r
# Fit a 10-df logistic model on 400 turbines and audit it on 5,000 unseen ones
set.seed(77)
make_fleet <- function(n) {
  vibration <- rnorm(n)
  oil_temp <- rnorm(n)
  age_years <- rnorm(n)
  wind_gust <- rnorm(n)
  make <- factor(sample(c("A", "B", "C", "D"), n, replace = TRUE))
  noise1 <- rnorm(n)
  noise2 <- rnorm(n)
  noise3 <- rnorm(n)
  eta <- -2.65 +
    0.85 * vibration + 0.55 * oil_temp + 0.35 * age_years +
    0.25 * (make == "B") - 0.15 * (make == "C") + 0.10 * (make == "D") +
    0.20 * wind_gust
  data.frame(
    y = rbinom(n, 1, plogis(eta)),
    vibration, oil_temp, age_years, make, wind_gust,
    noise1, noise2, noise3
  )
}
train <- make_fleet(400)
test <- make_fleet(5000)
fit <- glm(y ~ ., family = binomial, data = train)
lp_test <- predict(fit, newdata = test, type = "link")
cal_large <- glm(y ~ offset(lp_test), family = binomial, data = test)
cal_slope <- glm(y ~ lp_test, family = binomial, data = test)
round(c(
  train_failures = sum(train$y),
  epv = sum(train$y) / 10,
  makeB_est = unname(coef(fit)["makeB"]),
  cal_in_large = unname(coef(cal_large)[1]),
  cal_slope = unname(coef(cal_slope)[2])
), 3)
#> train_failures            epv      makeB_est   cal_in_large      cal_slope 
#>         38.000          3.800          1.299          0.195          0.728
```

With only **38 failures** (`EPV = 3.8`), the estimate for `makeB` exploded from the true **0.25** to **1.299** (more than five times too large). Meanwhile, `cal_slope` dropped to **0.728**, confirming overconfident predictions on unseen turbines, while `cal_in_large` (`0.195`) shows average predicted risk sits slightly too low.

=== step === tryit
## Hands-On: Measure Calibration on a New Fleet

Complete the two `glm()` formulas below so `cal_large` estimates **calibration-in-the-large** (locking the slope of `lp_test` at 1) and `cal_slope` estimates the **calibration slope** on `test`. Leave the `data = test` and `family = binomial` arguments in place.

```r
# Fit calibration-in-the-large and calibration slope on unseen turbines
set.seed(14)
make_df <- function(n) {
  vib <- rnorm(n); temp <- rnorm(n); age <- rnorm(n)
  y <- rbinom(n, 1, plogis(-2.4 + 0.9 * vib + 0.6 * temp + 0.4 * age))
  data.frame(y, vib, temp, age)
}
train <- make_df(300)
test <- make_df(1500)
fit <- glm(y ~ vib + temp + age, family = binomial, data = train)
lp_test <- predict(fit, newdata = test, type = "link")

cal_large <- glm(y ~ ____, family = binomial, data = test)
cal_slope <- glm(y ~ ____, family = binomial, data = test)

round(c(intercept = unname(coef(cal_large)[1]),
        slope = unname(coef(cal_slope)[2])), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(cal_large|cal_slope)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cal_large[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?glm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?y[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)]|offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)][ \\t]*\\+[ \\t]*1|offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)])[ \\t]*,[ \\t]*(?:family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*test|data[ \\t]*=[ \\t]*test[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?))|(?:formula[ \\t]*=[ \\t]*)?test\\$y[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)]|offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)][ \\t]*\\+[ \\t]*1|offset[ \\t]*[(][ \\t]*lp_test[ \\t]*[)])[ \\t]*,[ \\t]*(?:family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*test)?|data[ \\t]*=[ \\t]*test[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cal_slope[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?glm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?y[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*lp_test|lp_test)[ \\t]*,[ \\t]*(?:family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*test|data[ \\t]*=[ \\t]*test[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?))|(?:formula[ \\t]*=[ \\t]*)?test\\$y[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*lp_test|lp_test)[ \\t]*,[ \\t]*(?:family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*test)?|data[ \\t]*=[ \\t]*test[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Locking lp_test inside offset() frees only the intercept (-0.286), while using lp_test as a predictor estimates the slope (1.070). Notice a single small draw can wobble on either side of 1.", "no":"Use offset(lp_test) for cal_large so the slope stays locked at 1, and use plain lp_test for cal_slope so the slope is free to vary."}
::hint Calibration-in-the-large fixes the slope of lp_test at 1 using offset().
::hint For cal_slope, regress y directly on lp_test with no offset().
::solution
```r
# Fit calibration-in-the-large and calibration slope on unseen turbines
set.seed(14)
make_df <- function(n) {
  vib <- rnorm(n); temp <- rnorm(n); age <- rnorm(n)
  y <- rbinom(n, 1, plogis(-2.4 + 0.9 * vib + 0.6 * temp + 0.4 * age))
  data.frame(y, vib, temp, age)
}
train <- make_df(300)
test <- make_df(1500)
fit <- glm(y ~ vib + temp + age, family = binomial, data = train)
lp_test <- predict(fit, newdata = test, type = "link")

cal_large <- glm(y ~ offset(lp_test), family = binomial, data = test)
cal_slope <- glm(y ~ lp_test, family = binomial, data = test)

round(c(intercept = unname(coef(cal_large)[1]),
        slope = unname(coef(cal_slope)[2])), 3)
```

=== step === concept
## Watching EPV Fall Across Repeated Fleets

One fleet can wobble by luck, just like the `1.070` slope on the single 300-turbine fleet you just ran. Repeat the fit across 40 fleets at `n = 2000` (EPV near 20), `n = 1000` (EPV near 10), and `n = 500` (EPV near 5).

Here `df = 10` (three real signals, `V1` slope **0.70**, plus seven noise columns) and about 10% fail. `as.data.frame()` names unnamed matrix columns `V1`..`V10`, and `suppressWarnings()` silences near-0/1 separation warnings that low-EPV models can trigger.

Below, `confint.default()` gives the fast Wald 95% CI (`estimate +/- 1.96 * SE`), and `mean(cov1) * 100` averages `TRUE`/`FALSE` as `1`/`0` to get percent 95% CI coverage.

```r
# Simulate 40 fleets at EPV ~ 20, 10, and 5 (df = 10, ~10% failure rate)
set.seed(2026)
p_fn <- function(X) {
  plogis(-2.55 + 0.7 * X[, 1] - 0.5 * X[, 2] + 0.4 * X[, 3])
}
X_te <- matrix(rnorm(4000 * 10), ncol = 10)
y_te <- rbinom(4000, 1, p_fn(X_te))
te_df <- as.data.frame(X_te)

sim_epv <- function(n_tr, reps = 40) {
  slopes <- numeric(reps)
  b1 <- numeric(reps)
  cov1 <- logical(reps)
  ev <- numeric(reps)
  for (i in seq_len(reps)) {
    X_tr <- matrix(rnorm(n_tr * 10), ncol = 10)
    y_tr <- rbinom(n_tr, 1, p_fn(X_tr))
    ev[i] <- min(sum(y_tr), n_tr - sum(y_tr))
    tr_df <- as.data.frame(X_tr)
    tr_df$y <- y_tr
    f <- suppressWarnings(glm(y ~ ., family = binomial, data = tr_df))
    lp <- predict(f, newdata = te_df, type = "link")
    slopes[i] <- unname(coef(glm(y_te ~ lp, family = binomial))[2])
    b1[i] <- unname(coef(f)["V1"])
    ci <- suppressWarnings(confint.default(f)["V1", ])
    cov1[i] <- ci[1] <= 0.7 && 0.7 <= ci[2]
  }
  round(c(
    epv = mean(ev) / 10,
    cal_slope = mean(slopes),
    mean_b1 = mean(b1),
    ci_cov_pct = mean(cov1) * 100
  ), 3)
}

rbind(n2000 = sim_epv(2000), n1000 = sim_epv(1000), n500 = sim_epv(500))
#>          epv cal_slope mean_b1 ci_cov_pct
#> n2000 19.730     0.891   0.690       97.5
#> n1000  9.703     0.809   0.728       97.5
#> n500   5.090     0.753   0.706       97.5
```

Even while `mean_b1` stays near `0.70` and 95% CI coverage looks calm, the **calibration slope falls straight down** from `0.891` to `0.809` to `0.753`. Positive and negative coefficient wobbles partly cancel across fleets, yet within each fleet noise stretches predictions outward. Calibration fails before single-coefficient checks warn you.

=== step === widget
## Explore Calibration Slope as EPV Changes

Switch between `bar` and `line` to see the same 10-df simulation averaged over **400 fleets per sample size** (using 400 fleets with large fresh test sets so the smooth curve emerges). Watch the curve flatten above EPV 15 to 20 and plunge sharply below EPV 10, staying well under the dashed `1.0` line.

::widget chart-plotter {"data":[{"x":4,"y":0.724},{"x":4.9,"y":0.761},{"x":7.9,"y":0.847},{"x":9.9,"y":0.878},{"x":14.7,"y":0.910},{"x":19.7,"y":0.940},{"x":29.5,"y":0.958}],"geoms":["bar","line"],"x":"epv","y":"cal_slope","code":{"bar":"ggplot(epv_df, aes(factor(epv), cal_slope)) +\n  geom_col(fill = \"#1f7a55\") +\n  ylim(0, 1.1) +\n  geom_hline(yintercept = 1, linetype = \"dashed\")","line":"ggplot(epv_df, aes(epv, cal_slope)) +\n  geom_line(linewidth = 1, color = \"#1f7a55\") +\n  geom_point(size = 3, color = \"#1f7a55\") +\n  ylim(0, 1.1) +\n  geom_hline(yintercept = 1, linetype = \"dashed\")"}}

In that 400-fleet average, the famous **EPV = 10** mark (`9.9`) still leaves a calibration slope of **0.878**. Relative bias on `V1` (percent drift above the true `0.70` slope) rises modestly (`+0.8%` at EPV 19.7, `+1.6%` at 9.9, `+4.8%` at 4.9, and `+7.5%` at 4.0) while 95% CI coverage stays between 93% and 96% here, yet calibration slope drops steeply.

The chart plots the 400-fleet summary averages.

=== step === quiz
## Check: Match Each Clue to Its Meaning

Match each diagnostic observation on the left to the failure mode it reveals on the right.

::match {"gate":true, "prompt":"Pair each diagnostic number with what it tells you.", "pairs":[["Calibration slope = 0.62","Predicted risks are too extreme (overconfident)"],["Calibration-in-the-large = -0.45","Average predicted risk is too high"],["EPV = 4.0 on 40 failures","Too few rare events for the candidate df"],["Relative bias on V1 grows as EPV shrinks","Low EPV inflates estimates away from zero"]],"ok":"Every pair matches. Calibration slope checks spread, calibration-in-the-large checks the average, EPV checks your data budget, and inflated slopes drive extreme predictions.", "no":"Focus on what each measure tests: slope measures spread (extremeness), intercept measures overall level, and EPV compares rare events to candidate df."}
::hint Negative calibration-in-the-large means observed outcomes happen less often than predicted on average.
::hint A calibration slope below 1 means the model stretches risk probabilities too far apart.

=== step === concept
## Why "EPV at Least 10" Is Only a Rough Floor

::prose-only explains why the classic ten-events-per-variable rule of thumb is incomplete, without requiring a formula or chart

For decades, modeling guides repeated one rule: make sure you have at least **10 events per variable**. In our 400-fleet simulation, `EPV = 9.9` still yielded a calibration slope of `0.878`, clearly short of `1.0`.

Modern sample-size planning (Riley et al.) replaces one magic cutoff with three questions about your specific study:

- **Outcome prevalence:** 50 failures among 500 turbines (10%) gives different overall-risk precision (how precisely you estimate the baseline 10% vs 1% failure rate) than 50 failures among 5,000 turbines (1%).
- **Expected signal strength:** a model with weak predictors needs far more events per degree of freedom to avoid chasing noise than a model with strong predictors (think a crisp vibration sensor vs noisy weather columns).
- **Target calibration slope (shrinkage, taught next):** you choose an acceptable expected calibration slope up front (commonly `0.90` or higher) and size the sample to hit it.

In practice, R analysts compute those Riley et al. sample sizes with the `pmsampsize` package before collecting data or locking in candidate predictors.

=== step === quiz
## Quick Check: Why Ten Events Can Still Fall Short

Two analysts each have **100 failures** and plan a **10-df** logistic regression (`EPV = 10`). Team A expects very strong predictors; Team B expects weak, noisy predictors. Which team faces the bigger overfitting risk?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. When predictors carry weak signal, the model has a much harder time separating signal from noise, so EPV = 10 leaves far more overfitting and a lower calibration slope.", "no":"Both teams have EPV = 10, so prevalence alone is not the only difference. Think about which model ends up fitting more noise when signal is weak."}
- Team A, because strong predictors always pull the calibration slope down
- Team B, because weak signal means noise dominates a larger share of the fit
- Neither, because EPV = 10 guarantees a calibration slope near 1.00

::hint Our simulation showed that EPV = 9.9 does not guarantee a slope of 1.00.
::hint Imagine fitting 10 noisy terms when the true signal is barely above flat chance.

=== step === concept
## Calming Extremes With Heuristic Shrinkage

Suppose you cannot wait a year for 200 more gearbox failures. You have 38 failures (just like our simulated wind-farm draw), and your model is pushing risky predictions too far toward 0 and 1.

Start with the model's **likelihood-ratio chi-square**, written **LR** (`fit$null.deviance - fit$deviance`). It measures how much better the fitted model explains outcomes than a flat average. Pure noise adds roughly 1 point of LR per df on average, so `LR - df` estimates real signal.

Compare two `10`-df models (using total candidate `df`):

- If a `10`-df model barely beats a flat average (`LR = 20`), then `(20 - 10) / 20 = 0.50`: cut every log-odds spread in half.
- If a `10`-df model beats chance strongly (`LR = 100`), then `(100 - 10) / 100 = 0.90`: trim only 10%.

That ratio is **Van Houwelingen and Le Cessie's heuristic shrinkage**, which estimates what fraction of the apparent log-odds spread is real signal rather than noise:

$$\hat{s} = \max\!\left(0, \frac{\text{LR} - \text{df}}{\text{LR}}\right)$$

In R, `pmax(0, ...)` returns the larger of `0` and the ratio, clamping the factor at `0` when `LR` is at or below `df` because the model shows no more signal than noise.

Multiply the linear predictor by $\hat{s}$ and re-estimate the intercept with `glm(y ~ offset(s_hat * lp_train), family = binomial)`: shrinking `lp` pulls predictions toward 0 log-odds (50% risk), so refitting the intercept brings the average back to the true failure rate.

=== step === quiz
## Quick Check: Estimate the Shrinkage Factor

Fill in the three blanks for a model whose LR is four times its degrees of freedom.

::fill-blank {"gate":true, "prompt":"A model with ___ = 10 and likelihood-ratio chi-square LR = 40 gives heuristic shrinkage s = (40 - 10) / 40 = ___, pulling extreme predictions back toward the average risk because ___ of the apparent signal is expected noise.", "blanks":["df","0.75","25%"], "bank":["df","0.75","25%","0.25","75%","EPV"], "ok":"Exact. Subtracting df = 10 from LR = 40 leaves 30/40 = 0.75 signal, so 25% of the apparent spread is trimmed away.", "no":"Plug LR = 40 and df = 10 into (LR - df) / LR. The leftover share (1 - s) is the fraction attributed to noise."}
::hint The numerator subtracts candidate degrees of freedom from LR.
::hint 1 minus 0.75 equals 0.25, or 25%.

=== step === concept
## Shrinking the Wind-Farm Model in Base R

Let us apply heuristic shrinkage directly to our 400-turbine wind-farm fit (`seed = 77`), where `cal_slope` started at **0.728**. Below, `fit$df.null - fit$df.residual` extracts the fitted model's df, here `10`, and `pmax(0, ...)` keeps `s_hat` from turning negative.

```r
# Compute heuristic shrinkage s_hat and recalibrate the intercept
set.seed(77)
make_fleet <- function(n) {
  vibration <- rnorm(n)
  oil_temp <- rnorm(n)
  age_years <- rnorm(n)
  wind_gust <- rnorm(n)
  make <- factor(sample(c("A", "B", "C", "D"), n, replace = TRUE))
  noise1 <- rnorm(n)
  noise2 <- rnorm(n)
  noise3 <- rnorm(n)
  eta <- -2.65 +
    0.85 * vibration + 0.55 * oil_temp + 0.35 * age_years +
    0.25 * (make == "B") - 0.15 * (make == "C") + 0.10 * (make == "D") +
    0.20 * wind_gust
  data.frame(
    y = rbinom(n, 1, plogis(eta)),
    vibration, oil_temp, age_years, make, wind_gust,
    noise1, noise2, noise3
  )
}
train <- make_fleet(400)
test <- make_fleet(5000)
fit <- glm(y ~ ., family = binomial, data = train)
LR <- fit$null.deviance - fit$deviance
df_model <- fit$df.null - fit$df.residual
s_hat <- pmax(0, (LR - df_model) / LR)
lp_train <- predict(fit, type = "link")
lp_test <- predict(fit, newdata = test, type = "link")
adj <- glm(y ~ offset(s_hat * lp_train), family = binomial, data = train)
lp_shrunk <- unname(coef(adj)[1]) + s_hat * lp_test
round(c(
  LR = LR,
  df = df_model,
  s_hat = s_hat,
  slope_raw = unname(coef(glm(y ~ lp_test, family = binomial, data = test))[2]),
  slope_shrunk = unname(coef(glm(y ~ lp_shrunk, family = binomial, data = test))[2]),
  max_p_raw = max(plogis(lp_test)),
  max_p_shrunk = max(plogis(lp_shrunk))
), 3)
#>           LR           df        s_hat    slope_raw slope_shrunk    max_p_raw 
#>       46.567       10.000        0.785        0.728        0.927        0.918 
#> max_p_shrunk 
#>        0.817
```

Multiplying the linear predictor by **0.785** lifted the test calibration slope from **0.728** to **0.927** and calmed the highest predicted risk from **91.8%** down to **81.7%**.

Shrinkage fixes the *spread* of overconfident predictions, though it cannot restore information you never collected or undo bias from p-value variable screening.

=== step === quiz
## Order the Calibration and Shrinkage Workflow

Drag these four steps into the order you should run them when auditing a binary logistic model.

::reorder {"gate":true, "prompt":"Arrange from planning to post-fit correction.", "ok":"Clean sequence. Budget EPV first, fit and extract log-odds, test calibration on unseen data, then shrink and re-center if the slope sits below 1.", "no":"Start with counting your data budget before fitting, then extract the linear predictor, measure calibration on new data, and shrink last."}
- Count the rarer outcome and all candidate df to compute EPV
- Fit the logistic model and compute the linear predictor on the log-odds scale
- Measure calibration-in-the-large and calibration slope on unseen data
- Compute heuristic shrinkage and re-estimate the intercept with offset()

::hint You cannot check calibration until you have the linear predictor from a fitted model.
::hint Shrinkage is only computed after you have seen the model's LR and calibration behavior.

=== step === tryit
## Hands-On: Apply Heuristic Shrinkage

Complete the two `____` blanks below to calculate `s_hat` (clamped at zero with `pmax()`) and refit the training intercept `adj` with `offset(s_hat * lp_train)`. Remember parentheses around `LR - df_model` before dividing by `LR`.

```r
# Compute heuristic shrinkage and refit the intercept with an offset
set.seed(77)
tr_x <- matrix(rnorm(400 * 10), ncol = 10); te_x <- matrix(rnorm(2000 * 10), ncol = 10)
y_train <- rbinom(400, 1, plogis(-2.6 + 0.85 * tr_x[, 1] + 0.55 * tr_x[, 2] + 0.35 * tr_x[, 3]))
y_test <- rbinom(2000, 1, plogis(-2.6 + 0.85 * te_x[, 1] + 0.55 * te_x[, 2] + 0.35 * te_x[, 3]))
tr_df <- as.data.frame(tr_x); tr_df$y <- y_train
fit_tr <- glm(y ~ ., family = binomial, data = tr_df)
LR <- fit_tr$null.deviance - fit_tr$deviance; df_model <- fit_tr$df.null - fit_tr$df.residual
lp_train <- predict(fit_tr, type = "link"); lp_test <- predict(fit_tr, newdata = as.data.frame(te_x), type = "link")

s_hat <- pmax(0, ____)
adj <- glm(y_train ~ ____, family = binomial)
lp_shrunk <- unname(coef(adj)[1]) + s_hat * lp_test
round(c(s_hat = s_hat, slope_before = unname(coef(glm(y_test ~ lp_test, family = binomial))[2]),
        slope_after = unname(coef(glm(y_test ~ lp_shrunk, family = binomial))[2])), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(s_hat|adj)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:adj[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bs_hat\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*s_hat[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*s_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?pmax[ \\t]*[(][ \\t]*(?:0[ \\t]*,[ \\t]*(?:[(][ \\t]*LR[ \\t]*-[ \\t]*df_model[ \\t]*[)][ \\t]*/[ \\t]*LR|1[ \\t]*-[ \\t]*(?:[(][ \\t]*df_model[ \\t]*/[ \\t]*LR[ \\t]*[)]|df_model[ \\t]*/[ \\t]*LR))|(?:[(][ \\t]*LR[ \\t]*-[ \\t]*df_model[ \\t]*[)][ \\t]*/[ \\t]*LR|1[ \\t]*-[ \\t]*(?:[(][ \\t]*df_model[ \\t]*/[ \\t]*LR[ \\t]*[)]|df_model[ \\t]*/[ \\t]*LR))[ \\t]*,[ \\t]*0)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*adj[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?glm[ \\t]*[(][ \\t]*(?:formula[ \\t]*=[ \\t]*)?y_train[ \\t]*~[ \\t]*(?:1[ \\t]*\\+[ \\t]*offset[ \\t]*[(][ \\t]*(?:s_hat[ \\t]*\\*[ \\t]*lp_train|lp_train[ \\t]*\\*[ \\t]*s_hat)[ \\t]*[)]|offset[ \\t]*[(][ \\t]*(?:s_hat[ \\t]*\\*[ \\t]*lp_train|lp_train[ \\t]*\\*[ \\t]*s_hat)[ \\t]*[)][ \\t]*\\+[ \\t]*1|offset[ \\t]*[(][ \\t]*(?:s_hat[ \\t]*\\*[ \\t]*lp_train|lp_train[ \\t]*\\*[ \\t]*s_hat)[ \\t]*[)])[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:\"binomial\"|'binomial'|binomial(?:[ \\t]*[(][ \\t]*[)])?)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Heuristic shrinkage of 0.805 pulled the unseen calibration slope from 0.781 straight up to 0.971.", "no":"Put (LR - df_model) / LR inside pmax(0, ...), and pass offset() around s_hat times lp_train as the formula term in adj."}
::hint Check operator precedence: (LR - df_model) / LR is different from LR - df_model / LR.
::hint Multiply s_hat by lp_train inside offset() so the slope stays fixed at s_hat while only the intercept updates.
::solution
```r
# Compute heuristic shrinkage and refit the intercept with an offset
set.seed(77)
tr_x <- matrix(rnorm(400 * 10), ncol = 10); te_x <- matrix(rnorm(2000 * 10), ncol = 10)
y_train <- rbinom(400, 1, plogis(-2.6 + 0.85 * tr_x[, 1] + 0.55 * tr_x[, 2] + 0.35 * tr_x[, 3]))
y_test <- rbinom(2000, 1, plogis(-2.6 + 0.85 * te_x[, 1] + 0.55 * te_x[, 2] + 0.35 * te_x[, 3]))
tr_df <- as.data.frame(tr_x); tr_df$y <- y_train
fit_tr <- glm(y ~ ., family = binomial, data = tr_df)
LR <- fit_tr$null.deviance - fit_tr$deviance; df_model <- fit_tr$df.null - fit_tr$df.residual
lp_train <- predict(fit_tr, type = "link"); lp_test <- predict(fit_tr, newdata = as.data.frame(te_x), type = "link")

s_hat <- pmax(0, (LR - df_model) / LR)
adj <- glm(y_train ~ offset(s_hat * lp_train), family = binomial)
lp_shrunk <- unname(coef(adj)[1]) + s_hat * lp_test
round(c(s_hat = s_hat, slope_before = unname(coef(glm(y_test ~ lp_test, family = binomial))[2]),
        slope_after = unname(coef(glm(y_test ~ lp_shrunk, family = binomial))[2])), 3)
```

=== step === concept
## Checklist Before You Trust a Risk Model

Keep this four-line audit handy whenever you size or validate a binary logistic regression:

| Diagnostic | Formula or target | What to do when it misses |
|---|---|---|
| True EPV | $\min(n_1, n_0) / \text{df}$ (all candidate terms minus intercept) | Cut candidate df using subject knowledge or collect more rare events |
| Calibration-in-the-large | `glm(y ~ offset(lp), family = binomial)`, target `0` | Update the intercept if average predicted risk drifts from reality |
| Calibration slope | `glm(y ~ lp, family = binomial)`, target `1` | Apply shrinkage (`s_hat * lp`) when slope sits noticeably below `1` |
| Sample-size target | Beyond old ten-events rule | Account for prevalence, expected signal strength, and target calibration slope (shrinkage) |

With your model sized honestly and calibrated, the final step is presenting its estimates, curves, and checks so a skeptical reviewer can inspect every choice clearly.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Riley, R. D. et al. (2020). *Calculating the sample size required for developing a clinical prediction model*. BMJ, 368:m441. [https://www.bmj.com/content/368/bmj.m441](https://www.bmj.com/content/368/bmj.m441)
- Peduzzi, P. et al. (1996). *A simulation study of the number of events per variable in logistic regression analysis*. Journal of Clinical Epidemiology, 49(12), 1373-1379. [https://pubmed.ncbi.nlm.nih.gov/8970487/](https://pubmed.ncbi.nlm.nih.gov/8970487/)
- van Houwelingen, J. C., and le Cessie, S. (1990). *Predictive value of statistical models*. Statistics in Medicine, 9(11), 1303-1325. [https://pubmed.ncbi.nlm.nih.gov/2277880/](https://pubmed.ncbi.nlm.nih.gov/2277880/)
- Harrell, F. E. *Regression Modeling Strategies* course notes and companion resource. [https://hbiostat.org/rmsc](https://hbiostat.org/rmsc)

=== step === complete
You can now calculate effective Events Per Variable from the rarer outcome count and total candidate degrees of freedom, and you saw why low EPV pushes calibration slopes below 1 long before single p-values look broken.

You also measured calibration-in-the-large and calibration slope on unseen data in base R, traced how slope degrades as EPV falls from 20 to 10 to 5, and applied heuristic shrinkage with an offset intercept to calm overconfident risk predictions.
