---
title: "Regression Modeling Strategies Lesson 1: Why Stepwise Selection Fails"
post_type: "LESSON"
description: "See by simulation in R how stepwise selection turns pure noise into tiny p-values, exaggerated slopes, and inflated fit that collapses on fresh test data."
curriculum_id: "4.70.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "1"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: ""
course_next: "Fitting-a-Curve-Without-Guessing-Its-Shape.html"
target_minutes: "12"
catalog_blurb: "See how stepwise search fakes significance and fails on new data."
---

=== step === cover
## Why Stepwise Selection Fails

<img src="www/lesson-scenes/Why-Stepwise-Selection-Lies-to-You.webp" alt="A tangled cluster of kraft-tan pipes and ochre-amber pressure gauges hanging loosely with snapped ends above a calm emerald-tiled indoor swimming pool basin and chlorine canister" class="lesson-scene-img">

A municipal indoor pool logs **45 weeks** of chlorine refills alongside **30 building sensors** (pump pressure, fan speed, humidity, lighting, and more). None of those sensors actually drives chlorine loss, yet running automated stepwise selection keeps **13 sensors** and flags **7** as statistically significant (`p < 0.05`).

Then **45 fresh weeks** arrive. Predictions from those 13 "winning" sensors miss actual weekly refills by **10.3 liters** on average, far worse than ignoring every sensor and simply guessing last season's flat weekly average (**6.7 liters** error).

How can an automated search turn 30 useless sensors into such a convincing table, and then fall apart the moment new data arrives?

=== step === concept
## Build a Pure-Noise Pool Dataset

To prove what automated search does, we need a pool where every true slope is zero. Weekly chlorine use fluctuates around 40 liters (`40 + rnorm(45, sd = 6)`), and each of the 30 sensors is an independent standard normal draw (mean 0, SD 1, via `rnorm`) unrelated to chlorine.

The block below sets `set.seed(7)` so the random draw stays repeatable, builds those 45 training weeks in `pool_tr`, and fits three quick single-sensor regressions as a sanity check.

```r
# Build 45 weeks of weekly chlorine refills and 30 pure-noise pool sensors
set.seed(7)
sensor_names <- c(
  "filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t"
)
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30)
colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
dim(pool_tr)
#> [1] 45 31
round(summary(lm(chlorine_l ~ hall_lux, data = pool_tr))$coefficients[2, ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>     1.7136     0.9957     1.7210     0.0924 
round(summary(lm(chlorine_l ~ bleed_rate, data = pool_tr))$coefficients[2, ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>    -1.6386     0.8009    -2.0460     0.0469 
round(summary(lm(chlorine_l ~ filter_psi, data = pool_tr))$coefficients[2, ], 4)
#>   Estimate Std. Error    t value   Pr(>|t|) 
#>    -0.4677     0.9393    -0.4979     0.6211 
```

Notice `dim(pool_tr)` returns `[1] 45 31` (45 weeks by 1 chlorine column plus 30 sensor columns), and `[2, ]` grabs row 2, the sensor slope row, because row 1 is the intercept.

Even here, while `hall_lux` (`p = 0.0924`) and `filter_psi` (`p = 0.6211`) stayed above `0.05`, `bleed_rate` already lands at `p = 0.0469` by luck alone. Across 30 unrelated sensors tested one by one at the 0.05 cutoff, you expect about 1 or 2 false alarms (`0.05 * 30 = 1.5`).

=== step === concept
## Fit All 30 Sensors Before Searching

Before letting an algorithm trim the table, fit the **full model** containing all 30 sensors at once. Its raw R-squared climbs to `0.659` only because 30 columns can bend around 45 data points, while **adjusted R-squared** penalizes extra columns and tells the honest story: `-0.071`.

```r
# Fit the full 30-sensor model on pure noise and inspect honest fit
set.seed(7)
sensor_names <- c(
  "filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t"
)
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30)
colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
full_fit <- lm(chlorine_l ~ ., data = pool_tr)
sm_full <- summary(full_fit)
c(
  r_squared = round(sm_full$r.squared, 3),
  adj_r2 = round(sm_full$adj.r.squared, 3),
  p_lt_05 = sum(sm_full$coefficients[-1, 4] < 0.05),
  min_p = round(min(sm_full$coefficients[-1, 4]), 4)
)
#> r_squared    adj_r2   p_lt_05     min_p 
#>     0.659    -0.071     1.000     0.045 
```

In `lm(chlorine_l ~ .)`, the dot means every other column in `pool_tr`. On the coefficient table, `[-1, 4]` drops row 1 (the intercept) and grabs column 4 (`Pr(>|t|)`). Inside `sum(... < 0.05)`, R counts `TRUE` as `1` and `FALSE` as `0`, so `sum()` totals how many sensors fall below `0.05`.

Only 1 of 30 sensors dips below `p = 0.05`, and negative adjusted R-squared (`-0.071` versus raw `0.659`) warns you there is no real signal.

=== step === concept
## How Backward step() Searches the Pool

When the full model shows no real signal, an automated search trims columns away to look for a cleaner subset. **Backward stepwise selection** with R's `step()` starts with all 30 sensors and drops one sensor at a time to lower **AIC** (a score that rewards fit while penalizing extra predictors), then stops when dropping another sensor stops improving AIC.

<img src="www/lesson-diagrams/Why-Stepwise-Selection-Lies-to-You/stepwise-loop.svg" alt="Flow diagram showing how backward stepwise selection repeatedly drops sensors using AIC and then reports summary p-values as if no search happened" class="lesson-diagram">

The catch happens after the loop finishes: `summary()` grades only the surviving sensors on the exact same 45 weeks. Next, predict what `step()` will keep.

=== step === quiz
## Predict What step() Will Keep

We know every true slope in `pool_tr` is zero, and the full 30-sensor model shows adjusted R-squared = `-0.071` with only 1 sensor below `p = 0.05`. What do you expect backward `step()` to return (`trace = 0` only hides the step-by-step printout)?

::predict {"correct":2, "gate":true, "code":"step(full_fit, direction = \"backward\", trace = 0)", "ok":"Right! Because step() repeatedly drops only the weakest noise columns and keeps the luckiest ones, it fabricates a tight-looking model with 13 sensors, adjusted R-squared above 0.40, and 7 p-values below 0.05.", "no":"Look back at the flow diagram: step() keeps searching until AIC stops dropping, so random fluctuations that happened to line up in these 45 weeks survive."}
- It drops all 30 sensors, leaving only the intercept.
- It keeps about a dozen sensors and lifts adjusted R-squared above 0.40 with many p below 0.05.
- It leaves adjusted R-squared negative, near -0.07.
::hint Remember that step() scores every drop on the exact same 45 rows used to fit the model.
::hint Random noise columns that accidentally align with chlorine usage stay in the model and look strong.

=== step === concept
## Watch step() Manufacture a Winner

Run `step()` with `direction = "backward"` and `trace = 0` (to hide the long printout of every trial drop). Notice how `summary(step_fit)` grades the surviving sensors right after the search finishes.

```r
# Run backward stepwise selection on the exact same pure-noise pool data
set.seed(7)
sensor_names <- c(
  "filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t"
)
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30)
colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)
sm_step <- summary(step_fit)
pvals <- sm_step$coefficients[-1, 4]
c(
  kept = length(pvals), r_squared = round(sm_step$r.squared, 3),
  adj_r2 = round(sm_step$adj.r.squared, 3), p_lt_05 = sum(pvals < 0.05),
  p_lt_01 = sum(pvals < 0.01), min_p = round(min(pvals), 4)
)
#>      kept r_squared    adj_r2   p_lt_05   p_lt_01     min_p 
#>   13.0000    0.5930    0.4230    7.0000    4.0000    0.0031 
```

Compare those numbers to the honest full model side by side:

| Metric | Full model (all 30) | After `step()` (13 kept) |
|---|---|---|
| Raw R-squared | `0.659` | `0.593` |
| Adjusted R-squared | `-0.071` | `0.423` |
| Sensors with `p < 0.05` | `1` | `7` |
| Sensors with `p < 0.01` | `0` | `4` |
| Smallest p-value | `0.0450` | `0.0031` |

Every single number in the right column looks publishable, yet zero sensors have any real effect on chlorine loss. Even adjusted R-squared was fooled, because it only counts the 13 survivors instead of all 30 candidates searched.

=== step === concept
## Forward Stepwise: Testing 10 Fresh Datasets

::prose-only introduces forward stepwise selection syntax and the 10-run 15-sensor setup before running the simulation loop

Maybe `seed = 7` was just an unlucky draw. Next, we repeat the pure-noise experiment 10 times with 45 weeks and a smaller pool of 15 sensors (faster to run, and shows even a smaller pool still breaks).

This time we switch to **forward** `step()` (`direction = "forward"`):

- Start at `lm(y ~ 1, data = d_tr)` (an intercept-only model with zero sensors).
- Set `scope = formula(lm(y ~ ., data = d_tr))` as the upper limit of all 15 candidate sensors, adding one sensor at a time to lower AIC.

=== step === concept
## Running 10 Forward Searches in R

Each loop iteration builds a 45-week training set (`d_tr`) and an untouched 45-week holdout set (`d_te`, unused until the next code slide after the upcoming quiz). Because every `rnorm()` call advances the random-number stream, keeping `d_te` here ensures that holdout run's identical `set.seed(21)` loop generates the exact same 10 datasets.

```r
# Repeat forward step() on 10 fresh pure-noise datasets (45 weeks, 15 sensors)
set.seed(21)
any_sig <- logical(10); r2_in <- numeric(10)
for (i in 1:10) {
  d_tr <- data.frame(y = 40 + rnorm(45, sd = 6), matrix(rnorm(45 * 15), 45, 15))
  d_te <- data.frame(y = 40 + rnorm(45, sd = 6), matrix(rnorm(45 * 15), 45, 15))
  fit <- step(lm(y ~ 1, data = d_tr), scope = formula(lm(y ~ ., data = d_tr)),
              direction = "forward", trace = 0)
  sm <- summary(fit)
  r2_in[i] <- sm$r.squared
  any_sig[i] <- if (nrow(sm$coefficients) > 1) any(sm$coefficients[-1, 4] < 0.05) else FALSE
}
c(pct_any_p05 = 100 * mean(any_sig), mean_r2_in = round(mean(r2_in), 3))
#> pct_any_p05  mean_r2_in 
#>      50.000       0.144 
```

The `if (nrow(sm$coefficients) > 1)` check guards against runs where forward `step()` adds no sensors and leaves only the intercept row.

Because `mean()` of `TRUE`/`FALSE` gives the fraction `TRUE`, `100 * mean(any_sig)` shows `50%` of these 15-sensor runs flagged at least one fake `p < 0.05` (ten times the 5% false-alarm rate of a single pre-planned test), with a mean training R-squared of `0.144`.

=== step === quiz
## Quick Check: Does Forward Selection Fix the Trap?

Across 10 pure-noise datasets with 15 candidate sensors, forward `step()` flagged at least one `p < 0.05` in `50%` of runs (mean training R-squared `0.144`). What does that tell you?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right! Switching from backward to forward selection still searches through random columns on the same training rows, producing false alarms in half of these 15-sensor runs.", "no":"Look at the 50% run-level false-alarm rate: forward step() still hunts across 15 random columns on the same 45 weeks, so it falls into the exact same trap."}
- Forward selection falls into the same trap as backward selection, producing frequent false alarms out of pure noise.
- Forward selection eliminates false alarms because it starts from an empty intercept-only model.
- Only backward selection can produce a positive training R-squared on pure noise.
::hint Compare the 50% false-alarm rate from forward selection against the 5% false-alarm rate of a single pre-planned test.

=== step === concept
## How Those 10 Winners Score on Fresh Weeks

Now score those exact 10 models on the untouched 45-week holdout datasets `d_te` using `predict(fit, newdata = d_te)`.

We compute **test R-squared**: `1 - SSE_model / SSE_mean`, where **SSE** is the sum of squared forecast errors (comparing predictions to actual fresh-week values). Here `0` matches guessing the training average, and **negative** is *worse* than ignoring every sensor (for example, `SSE_model = 1.29 * SSE_mean` gives `-0.29`).

```r
# Score the same 10 forward step() models on untouched 45-week holdout data
set.seed(21)
r2_in <- numeric(10); r2_out <- numeric(10)
for (i in 1:10) {
  d_tr <- data.frame(y = 40 + rnorm(45, sd = 6), matrix(rnorm(45 * 15), 45, 15))
  d_te <- data.frame(y = 40 + rnorm(45, sd = 6), matrix(rnorm(45 * 15), 45, 15))
  fit <- step(lm(y ~ 1, data = d_tr), scope = formula(lm(y ~ ., data = d_tr)),
              direction = "forward", trace = 0)
  r2_in[i] <- summary(fit)$r.squared
  preds <- predict(fit, newdata = d_te)
  r2_out[i] <- 1 - sum((d_te$y - preds)^2) / sum((d_te$y - mean(d_tr$y))^2)
}
c(mean_r2_in = round(mean(r2_in), 3), mean_r2_out = round(mean(r2_out), 3))
#>  mean_r2_in mean_r2_out 
#>       0.144      -0.292 
```

On average, the modest-looking `0.144` training R-squared collapses to `-0.292` on fresh weeks. In other words, trusting the selected noise sensors leaves you with more forecast error than simply guessing last season's average.

=== step === quiz
## Estimate the False-Alarm Rate

Forward selection on 15 sensors triggered false alarms half the time. Next, consider 100 pre-run backward `step()` simulations for each pool size from 5 to 30 pure-noise sensors across 45 weeks (running 400 backward searches inside the page would be slow).

In those pre-run simulations, 5 sensors flagged a false alarm in `29%` of runs, 10 in `50%`, and 20 in `85%`. Slide to estimate **30 pure-noise sensors**.

::slider-guess {"gate":true, "min":0, "max":100, "step":5, "start":25, "answer":100, "tol":10, "label":"Runs with at least one p below 0.05", "unit":"%", "ok":"Yes! All 100 simulated runs at 30 pure-noise sensors produced at least one fake p below 0.05.", "no":"With 30 pure-noise sensors in 45 weeks, a false alarm stops being rare and occurs in nearly every run."}
::hint A single pre-planned test gives 5%, and 10 noise sensors already hit 50%.
::hint With 30 noise sensors searched across only 45 weeks, false alarms climb well past 85%.

=== step === widget
## How Candidate Count Fuels the Mirage

Here are the results from those 100 pre-run backward `step()` simulations per pool size (`5` to `30` pure-noise sensors). Switch between the bar, line, and point views below (then click Run) and watch how steeply mean training R-squared climbs from 0.076 at 5 sensors to 0.612 at 30 sensors.

::widget chart-plotter {"data":[{"x":"5 sensors","y":0.076},{"x":"10 sensors","y":0.143},{"x":"20 sensors","y":0.344},{"x":"30 sensors","y":0.612}],"geoms":["bar","line","point"],"x":"sensors","y":"mean_train_r2","code":{"bar":"ggplot(step_curve, aes(factor(sensors, levels = c(\"5 sensors\", \"10 sensors\", \"20 sensors\", \"30 sensors\")), mean_train_r2)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Candidate noise sensors\", y = \"Mean training R-squared\")","line":"ggplot(step_curve, aes(factor(sensors, levels = c(\"5 sensors\", \"10 sensors\", \"20 sensors\", \"30 sensors\")), mean_train_r2, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.2) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  labs(x = \"Candidate noise sensors\", y = \"Mean training R-squared\")","point":"ggplot(step_curve, aes(factor(sensors, levels = c(\"5 sensors\", \"10 sensors\", \"20 sensors\", \"30 sensors\")), mean_train_r2)) +\n  geom_point(color = \"#1f7a55\", size = 4) +\n  labs(x = \"Candidate noise sensors\", y = \"Mean training R-squared\")"}}

Look at all four metrics from those same 100 backward `step()` runs per row:

| Candidate sensors | Mean kept | Runs with any `p < 0.05` | Mean train R-squared | Mean test R-squared |
|---|---|---|---|---|
| 5 sensors | `1.0` | `29%` | `0.076` | `-0.096` |
| 10 sensors | `2.1` | `50%` | `0.143` | `-0.198` |
| 20 sensors | `5.9` | `85%` | `0.344` | `-0.616` |
| 30 sensors | `14.1` | `100%` | `0.612` | `-1.741` |

More candidates give `step()` more chances to stumble onto lucky alignments, so training fit shoots upward while fresh-week performance sinks deeper below zero.

=== step === tryit
## Run Your Own Pure-Noise Screen

Try backward `step()` yourself on a fresh dataset of 15 pure-noise sensors (`set.seed(19)`). Fill the two `____` blanks so `step()` trims `full_mod` backward and `n_fake` counts how many surviving sensors clear the `0.05` p-value cutoff.

```r
# Run backward step() on 15 pure-noise pool sensors and count p < 0.05
set.seed(19)
X_try <- matrix(rnorm(45 * 15), nrow = 45, ncol = 15)
colnames(X_try) <- paste0("s", 1:15)
noise_df <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_try)
full_mod <- lm(chlorine_l ~ ., data = noise_df)

picked <- step(____, direction = "backward", trace = 0)
n_fake <- sum(summary(picked)$coefficients[-1, 4] < ____)
n_fake
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?=[\\s\\S]*\\bfull_mod\\b[\\s\\S]*\\bfull_mod\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*full_mod[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*full_mod[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\bpicked\\b[\\s\\S]*\\bpicked\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*picked[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*picked[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\bn_fake\\b[\\s\\S]*\\bn_fake\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_fake[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n_fake[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\bn_fake\\b[\\s\\S]*\\bpicked\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_fake[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpicked\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*picked[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\bpicked\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*picked[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?step[ \\t]*[(][ \\t\\r\\n]*(?:(?:object[ \\t]*=[ \\t]*)?full_mod(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*direction[ \\t]*=[ \\t]*[\"']backward[\"'])?(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*trace[ \\t]*=[ \\t]*0)?|(?:object[ \\t]*=[ \\t]*)?full_mod[ \\t\\r\\n]*,[ \\t\\r\\n]*trace[ \\t]*=[ \\t]*0[ \\t\\r\\n]*,[ \\t\\r\\n]*direction[ \\t]*=[ \\t]*[\"']backward[\"']|direction[ \\t]*=[ \\t]*[\"']backward[\"'][ \\t\\r\\n]*,[ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?full_mod(?:[ \\t\\r\\n]*,[ \\t\\r\\n]*trace[ \\t]*=[ \\t]*0)?|direction[ \\t]*=[ \\t]*[\"']backward[\"'][ \\t\\r\\n]*,[ \\t\\r\\n]*trace[ \\t]*=[ \\t]*0[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?full_mod|trace[ \\t]*=[ \\t]*0[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?full_mod[ \\t\\r\\n]*,[ \\t\\r\\n]*direction[ \\t]*=[ \\t]*[\"']backward[\"']|trace[ \\t]*=[ \\t]*0[ \\t\\r\\n]*,[ \\t\\r\\n]*direction[ \\t]*=[ \\t]*[\"']backward[\"'][ \\t\\r\\n]*,[ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?full_mod)[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*\\bn_fake\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*n_fake[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t\\r\\n]*(?:base::)?summary[ \\t]*[(][ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?picked[ \\t\\r\\n]*[)]\\$coefficients\\x5B[ \\t\\r\\n]*-1[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:4|[\"']Pr[(]>\\|t\\|[)][\"'])[ \\t\\r\\n]*\\x5D[ \\t]*<[ \\t]*(?:0?\\.050*)[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Even with 15 noise sensors, seed 19 keeps 5 sensors and flags 2 of them with p below 0.05.", "no":"Pass full_mod as the first argument to step(), and compare the p-value column (4) against 0.05."}
::hint The first blank holds the fitted full model object created on the line above.
::hint The second blank is the standard 5% significance threshold, written as a decimal.
::solution
```r
# Run backward step() on 15 pure-noise pool sensors and count p < 0.05
set.seed(19)
X_try <- matrix(rnorm(45 * 15), nrow = 45, ncol = 15)
colnames(X_try) <- paste0("s", 1:15)
noise_df <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_try)
full_mod <- lm(chlorine_l ~ ., data = noise_df)

picked <- step(full_mod, direction = "backward", trace = 0)
n_fake <- sum(summary(picked)$coefficients[-1, 4] < 0.05)
n_fake
```

=== step === concept
## Why Post-Selection p-Values Break

What you just watched is caused by **selection bias**: using the exact same rows both to hunt for predictors and to grade the winners.

<img src="www/lesson-diagrams/Why-Stepwise-Selection-Lies-to-You/survivor-shelf.webp" alt="Isometric cutaway showing two ochre-amber dial gauges mounted on a raised emerald shelf in front of a partition wall, with a pile of discarded capped kraft-tan pipe stubs hidden behind it" data-caption="Standard summaries display only the winning gauges on the emerald shelf, hiding every discarded kraft-tan trial dropped behind the wall." class="lesson-intuition-img">

Selection bias produces three distortions we will test one by one. The first is **anti-conservative p-values**, meaning p-values that come out far smaller than the evidence supports.

Standard `summary()` formulas assume you picked your predictors *before* looking at the data, so they ignore the hundreds of trial drops `step()` just tested (in our 30-sensor `set.seed(7)` run, ~30 drops in round 1, ~29 in round 2, and so on down to 13 kept).

=== step === quiz
## Why summary() Gets the p-Values Wrong

Complete the sentence explaining why `summary(step_fit)` prints misleading p-values.

::fill-blank {"gate":true, "prompt":"R's ___ assumes you chose the predictors ___ looking at the data.", "blanks":["summary()","before"], "bank":["summary()","before","after","predict()","during"], "ok":"Exactly right! summary() has no memory of the search step() just performed.", "no":"Think about which function prints the p-values, and when a fair test requires you to pick your model."}
::hint Which function displays the coefficient table and p-values?
::hint A valid p-value requires locking in your candidate model prior to peeking at the outcome.

=== step === concept
## Why Picking the Loudest Noise Inflates Slopes

Selection bias does not stop at p-values: it also inflates the typical size of surviving slopes. To isolate slope inflation cleanly, fit each of 30 standard normal sensors (`SD = 1`, so "per 1-SD change" equals "per 1-unit change in the sensor") one at a time in a simple regression (`set.seed(123)`).

Below, `coef(...)[2]` pulls each sensor's slope, `which.max(abs(slopes))` returns the index of the largest absolute slope, and `sm[[1]]` and `sm[[4]]` extract that winner's slope and p-value:

```r
# Compare the median absolute slope to the single largest slope across 30 noise sensors
set.seed(123)
X <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30)
y <- 40 + rnorm(45, sd = 6)
slopes <- numeric(30)
for (k in 1:30) slopes[k] <- coef(lm(y ~ X[, k]))[2]
j <- which.max(abs(slopes))
sm <- summary(lm(y ~ X[, j]))$coefficients[2, ]
round(c(median_abs = median(abs(slopes)), winner_b = sm[[1]], winner_p = sm[[4]]), 3)
#> median_abs   winner_b   winner_p 
#>      0.853     -2.165      0.014 
```

In this single draw, the typical (median) sensor has an absolute slope of `0.85` liters per 1-SD change (`0.853`), even though the true slope is zero. Yet scanning all 30 random slopes and keeping whichever one lands farthest from zero produces a winner of `-2.17` liters per 1-SD change (`-2.165`, `p = 0.014`).

=== step === concept
## Testing Slope Inflation Across 200 Runs

::prose-only explains the equal-SD correlation-to-slope bridge and the 200-run simulation setup before running the code

Why can we test that winner-picking across 200 fresh datasets quickly without running `step()` 200 times?

In simple regression, slope equals correlation times `sd(y) / sd(x)`.

Because every sensor is drawn from `SD = 1` (so sample `sd(x)` hovers near 1, though finite-sample noise varies it slightly), the largest absolute correlation always picks the smallest single-predictor p-value and closely tracks the steepest slope (matching it in 141 of the 200 runs below), while running much faster than 30 `lm()` fits.

In the next block, we scan all 30 columns with `cor()` and reuse `which.max(abs(...))` to pick the strongest column. Across all 200 runs, we compare its mean winning absolute slope against the mean absolute slope of sensor 1 (chosen blindly before looking at `y`, rather than one draw's median) as a fair unselected baseline.

=== step === concept
## Measuring the Winner's Curse Over 200 Runs

Run that 200-dataset check in R to compare the selected winner (`column j`) against the unselected baseline (`sensor 1`).

```r
# Compare the strongest of 30 noise sensors to sensor 1 (200 runs)
set.seed(123)
best_p <- numeric(200); best_slope <- numeric(200); typ_slope <- numeric(200)
for (r in 1:200) {
  X <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30)
  y <- 40 + rnorm(45, sd = 6)
  j <- which.max(abs(cor(X, y)))
  sm <- summary(lm(y ~ X[, j]))$coefficients[2, ]
  best_slope[r] <- abs(sm[1]); best_p[r] <- sm[4]
  typ_slope[r] <- abs(summary(lm(y ~ X[, 1]))$coefficients[2, 1])
}
c(
  pct_best_p05 = 100 * mean(best_p < 0.05),
  mean_best = round(mean(best_slope), 2),
  mean_typical = round(mean(typ_slope), 2)
)
#> pct_best_p05    mean_best mean_typical 
#>        76.00         2.06         0.79 
```

A typical pure-noise sensor wanders `0.79` liters per 1-SD change, yet the single winner averages **2.06 liters per 1-SD change** (`2.6x` larger) and falls below `p = 0.05` in `76%` of runs. That second distortion is **upward-biased slope magnitudes**, often called the **winner's curse**: selecting the biggest noise spike exaggerates its size.

Why `76%` here instead of the `100%` from our 30-sensor backward `step()` table? Here we test only 1 selected sensor in a single-predictor model (`lm(y ~ X[, j])`, without fitting extra noise columns that shrink residual error), whereas backward `step()` keeps ~14 sensors together and tests ~14 p-values at once, pushing run-level false alarms to `100%`.

=== step === quiz
## Quick Check: Why the Winning Slope Looks So Big

In the 200 pure-noise simulations, every sensor's true slope is zero, yet the single winner averages `2.06` liters per 1-SD change (`2.6x` larger than sensor 1's `0.79`). Why?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right! Scanning all 30 random columns and keeping only the extreme correlation selects the biggest noise spike.", "no":"Remember every true slope is zero: sensor 1 shows typical random drift (0.79), while scanning 30 columns deliberately picks whichever column spiked farthest by luck."}
- Dividing by the sample size of 45 weeks inflates every slope equally, including sensor 1.
- Standard normal draws have a larger variance when you pass them into cor() than into lm().
- Keeping the strongest of 30 correlations picks the luckiest noise spike from the tail.
::hint Compare the unselected baseline (sensor 1, mean 0.79) against the selected maximum (column j, mean 2.06).
::hint Scanning 30 random columns gives chance fluctuations 30 tries to produce one unusually large slope.

=== step === concept
## Refit the 13 Winners on 45 Fresh Weeks

Returning to our `set.seed(7)` pool model, the cleanest way to strip away selection bias is to gather fresh data the search never saw.

Below, `pool_te` draws 45 brand-new weeks from the same pure-noise process right after `pool_tr`. On `step_fit`, `names(coef(step_fit))[-1]` drops `"(Intercept)"` to leave the 13 sensor names, `reformulate()` turns them into a fresh `lm()` formula, and `top5` inspects the five sensors with the largest absolute training slopes.

```r
# Refit the 13 sensors picked on pool_tr using 45 untouched fresh weeks
set.seed(7)
sensor_names <- c("filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow",
  "pipe_vib", "duct_co2", "hall_lux", "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind",
  "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens", "fan_lag", "sump_lvl", "trap_temp",
  "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t")
X_tr <- matrix(rnorm(45 * 30), 45, 30)
colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
X_te <- matrix(rnorm(45 * 30), 45, 30)
colnames(X_te) <- sensor_names
pool_te <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_te)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)
kept <- names(coef(step_fit))[-1]
refit_te <- lm(reformulate(kept, "chlorine_l"), data = pool_te)
top5 <- c("hall_lux", "skimmer_cnt", "entry_opens", "bleed_rate", "trap_temp")
data.frame(sensor = top5, train_b = round(coef(step_fit)[top5], 2),
  train_p = round(summary(step_fit)$coefficients[top5, 4], 4),
  fresh_b = round(coef(refit_te)[top5], 2), fresh_p = round(summary(refit_te)$coefficients[top5, 4], 4), row.names = NULL)
#>        sensor train_b train_p fresh_b fresh_p
#> 1    hall_lux    2.63  0.0056   -0.86  0.4916
#> 2 skimmer_cnt    2.43  0.0067   -1.71  0.1384
#> 3 entry_opens    2.18  0.0074   -1.92  0.0787
#> 4  bleed_rate   -2.16  0.0031    0.30  0.8359
#> 5   trap_temp    2.09  0.0224    0.98  0.4462
```

Four of the five strongest training winners reversed sign on the fresh weeks (`trap_temp` weakened from `+2.09` to `+0.98`, `p = 0.4462`), and zero of the top five stayed below `p = 0.05` (even `bleed_rate`, the strongest training hit at `p = 0.0031`, jumped to `p = 0.8359`).

=== step === concept
## How All 13 Winners Shrank on Fresh Weeks

Those top five sensors were not an unlucky slice. Below, we compare all 13 sensors `step()` kept by measuring their average slope size, adjusted R-squared, sign flips, and surviving `p < 0.05` counts on the fresh 45-week table `pool_te`.

```r
# Summarize all 13 kept sensors on training vs fresh untouched weeks
set.seed(7)
sensor_names <- c("filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow",
  "pipe_vib", "duct_co2", "hall_lux", "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind",
  "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens", "fan_lag", "sump_lvl", "trap_temp",
  "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t")
X_tr <- matrix(rnorm(45 * 30), 45, 30)
colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
X_te <- matrix(rnorm(45 * 30), 45, 30)
colnames(X_te) <- sensor_names
pool_te <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_te)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)
kept <- names(coef(step_fit))[-1]
refit_te <- lm(reformulate(kept, "chlorine_l"), data = pool_te)
b_tr <- coef(step_fit)[kept]
b_te <- coef(refit_te)[kept]
c(mean_abs_tr = round(mean(abs(b_tr)), 2), mean_abs_te = round(mean(abs(b_te)), 2), adj_r2_tr = round(summary(step_fit)$adj.r.squared, 3),
  adj_r2_te = round(summary(refit_te)$adj.r.squared, 3), n_flipped = sum(sign(b_tr) != sign(b_te)), n_sig_fresh = sum(summary(refit_te)$coefficients[kept, 4] < 0.05))
#> mean_abs_tr mean_abs_te   adj_r2_tr   adj_r2_te   n_flipped n_sig_fresh 
#>       1.800       1.060       0.423       0.098       8.000       1.000 
```

Across all 13 sensors, `8` flipped sign, mean slope magnitude fell from `1.80` to `1.06` liters per 1-SD change, and adjusted R-squared collapsed from `0.423` to `0.098` (random noise fluctuation on one 45-week draw).

Only `1` sensor kept `p < 0.05` (down from `7`): `ozone_mv` (not shown in the top-5 table), whose slope flipped from `+1.91` (`p = 0.0468`) to `-1.98` (`p = 0.0442`).

=== step === concept
## Predict New Weeks and Watch the Collapse

Now test the third distortion, **inflated in-sample fit** (from **overfitting noise**), the way a pool operator actually uses a model on Monday morning.

Instead of refitting fresh slopes on `pool_te` (which gave `+0.098` by luck), keep `step_fit`'s noisy training slopes frozen and plug the new week's sensors into `predict(step_fit, newdata = pool_te)`. Compare **RMSE** (root mean squared error, roughly the typical forecast miss in liters) against simply guessing the training average (`39.59` liters).

```r
# Compare step_fit predictions on 45 fresh weeks against guessing the mean
set.seed(7)
sensor_names <- c("filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t")
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
X_te <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_te) <- sensor_names
pool_te <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_te)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)
preds <- predict(step_fit, newdata = pool_te)
avg_guess <- mean(pool_tr$chlorine_l)
round(c(avg_guess = avg_guess,
  rmse_tr = sqrt(mean(residuals(step_fit)^2)),
  rmse_step = sqrt(mean((pool_te$chlorine_l - preds)^2)),
  rmse_avg = sqrt(mean((pool_te$chlorine_l - avg_guess)^2)),
  test_r2 = 1 - sum((pool_te$chlorine_l - preds)^2) / sum((pool_te$chlorine_l - avg_guess)^2)), 2)
#> avg_guess   rmse_tr rmse_step  rmse_avg   test_r2 
#>     39.59      4.05     10.27      6.69     -1.35 
```

The first four rows of `pool_te` and `preds` make that collapse clear:

| Week | Actual chlorine (L) | `step_fit` forecast (L) | Flat mean guess (L) |
|---|---|---|---|
| 1 | `44.4` | `32.2` | `39.6` |
| 2 | `35.5` | `46.4` | `39.6` |
| 3 | `36.6` | `47.5` | `39.6` |
| 4 | `44.7` | `44.9` | `39.6` |

Why does `step_fit` score worse than the flat mean (`6.69` L) instead of tying it? Those 13 frozen nonzero noise slopes multiply fresh random sensor values and shove forecasts far away from `39.6` L (such as `32.2` vs `44.4` in Week 1 and `47.5` vs `36.6` in Week 3), injecting extra error on top of natural chlorine swings.

As a result, error jumps from `4.05` L on training data to **10.27 L** on fresh weeks. **Test R-squared** compares squared error to the training mean, so `-1.35` means `step_fit` had 2.35 times the squared error (135% more squared error, which is 53% higher RMSE) of ignoring all 30 sensors.

=== step === tryit
## Measure the Out-of-Sample Collapse

Compute `step_fit`'s forecasts on the 45 untouched weeks in `pool_te` and check the resulting test RMSE yourself. Fill the two `____` blanks inside `predict()`.

```r
# Predict the 45 fresh weeks and measure test RMSE against the flat mean (6.69 L)
set.seed(7)
sensor_names <- c(
  "filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t"
)
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
X_te <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_te) <- sensor_names
pool_te <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_te)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)

preds <- predict(____, newdata = ____)
rmse_step <- sqrt(mean((pool_te$chlorine_l - preds)^2))
round(rmse_step, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?=[\\s\\S]*\\bstep_fit\\b[\\s\\S]*\\bstep_fit\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*step_fit[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*step_fit[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\bpool_te\\b[\\s\\S]*\\bpool_te\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pool_te[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*pool_te[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\bpreds\\b[\\s\\S]*\\bpreds\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*preds[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\brmse_step\\b[\\s\\S]*\\brmse_step\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rmse_step[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*rmse_step[ \\t]*(?:<-|=)(?![=]))(?!(?=[\\s\\S]*\\brmse_step\\b[\\s\\S]*\\bpreds\\b)[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rmse_step[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpreds\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*preds[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\bpreds\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*preds[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?predict[ \\t]*[(][ \\t\\r\\n]*(?:(?:object[ \\t]*=[ \\t]*)?step_fit[ \\t\\r\\n]*,[ \\t\\r\\n]*newdata[ \\t]*=[ \\t]*pool_te|newdata[ \\t]*=[ \\t]*pool_te[ \\t\\r\\n]*,[ \\t\\r\\n]*(?:object[ \\t]*=[ \\t]*)?step_fit)[ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*\\brmse_step\\b)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rmse_step[ \\t]*(?:<-|=)[ \\t]*(?:sqrt[ \\t]*[(][ \\t\\r\\n]*mean[ \\t]*[(][ \\t\\r\\n]*[(][ \\t\\r\\n]*(?:pool_te\\$chlorine_l[ \\t]*-[ \\t]*preds|preds[ \\t]*-[ \\t]*pool_te\\$chlorine_l)[ \\t\\r\\n]*[)][ \\t]*\\^[ \\t]*2[ \\t\\r\\n]*[)][ \\t\\r\\n]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Confirmed! Your output is 10.27 L, far worse than guessing the flat 39.59 L average (6.69 L).", "no":"Pass step_fit as the model object and pool_te as newdata inside predict()."}
::hint The first blank is the fitted stepwise model object created above.
::hint The second blank is the held-out data frame holding the 45 fresh weeks.
::solution
```r
# Predict the 45 fresh weeks and measure test RMSE against the flat mean (6.69 L)
set.seed(7)
sensor_names <- c(
  "filter_psi", "vent_rpm", "locker_hum", "boiler_cyc", "backwash_min", "deck_temp", "drain_flow", "pipe_vib", "duct_co2", "hall_lux",
  "shower_gal", "skimmer_cnt", "pump_amps", "valve_pos", "roof_wind", "air_dp", "steam_pct", "basin_ph_sd", "tile_cond", "entry_opens",
  "fan_lag", "sump_lvl", "trap_temp", "glass_dew", "bleed_rate", "coil_dt", "header_bar", "ozone_mv", "make_up_gal", "chem_box_t"
)
X_tr <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_tr) <- sensor_names
pool_tr <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_tr)
X_te <- matrix(rnorm(45 * 30), nrow = 45, ncol = 30); colnames(X_te) <- sensor_names
pool_te <- data.frame(chlorine_l = 40 + rnorm(45, sd = 6), X_te)
step_fit <- step(lm(chlorine_l ~ ., data = pool_tr), direction = "backward", trace = 0)

preds <- predict(step_fit, newdata = pool_te)
rmse_step <- sqrt(mean((pool_te$chlorine_l - preds)^2))
round(rmse_step, 2)
```

=== step === quiz
## Which Statements Held True on Fresh Weeks?

Select every statement that accurately describes what happened when the 13 stepwise winners met the 45 fresh test weeks (`pool_te`).

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! Test RMSE climbed past the flat mean, test R-squared went negative, adjusted R-squared collapsed from 0.423 to 0.098, and most of the kept sensors (4 of the top 5, 8 of all 13) flipped sign.", "no":"Recheck the refit tables: adjusted R-squared collapsed from 0.423 to 0.098, most kept sensors flipped sign, and even bleed_rate (p = 0.0031) turned into noise."}
- Test RMSE (10.27 L) was much worse than guessing the flat training mean (6.69 L).
- Adjusted R-squared stayed close to 0.42 on the fresh 45 weeks.
- Most of the 13 kept sensors (and most of the top 5) reversed sign on fresh weeks.
- Test R-squared dropped to -1.35, below zero.
- The sensor with the smallest training p-value (bleed_rate) stayed significant.
::hint Remember that bleed_rate moved from p = 0.0031 on training weeks to p = 0.8359 on fresh weeks.
::hint Adjusted R-squared on the fresh refit dropped all the way to 0.098.

=== step === concept
## Putting All Three Distortions Together

Everything you just simulated comes from one root cause, **selection bias**: searching and grading on the same rows.

<img src="www/lesson-diagrams/Why-Stepwise-Selection-Lies-to-You/three-distortions.svg" alt="Three-panel summary of stepwise selection distortions: false positive rate jumps from 5 percent to 100 percent, mean slope size jumps from 0.79 to 2.06 liters per SD, and RMSE jumps from 4.05 liters on training weeks to 10.27 liters on new weeks" class="lesson-diagram">

All three panels tell the same story: fake p-values, exaggerated slopes, and inflated training fit appear together whenever `step()` picks winners out of noise.

=== step === quiz
## Match Each Distortion to the Evidence

Match each distortion caused by stepwise selection to what actually appeared in our pool sensor simulations.

::match {"gate":true, "prompt":"Match each term on the left to its concrete symptom on the right.", "pairs":[["Anti-conservative p-values","Pure-noise sensors hit p below 0.05 in 100% of 30-sensor runs"],["Upward-biased slope magnitudes","The top noise sensor averages 2.06 L/SD instead of 0.79 L/SD"],["Inflated in-sample fit","Training R-squared looks like 0.593 before failing on new data"]], "ok":"Spot on! All three distortions come from grading a model on the same data used to search for it.", "no":"Connect each label to the specific symptom: p-values measure false alarms, slopes measure effect size, and R-squared measures fit."}
::hint "Anti-conservative" means a test calls false alarms significant too often.
::hint "Magnitude" refers to the absolute size of an estimated slope.

=== step === concept
## Three Habits to Spot the Trap

You do not need fancy math to protect yourself from stepwise selection bias. Keep three practical rules in mind whenever you inspect or build a regression model:

- **Never trust post-selection summaries.** The p-values, slopes, and adjusted R-squared from `summary()` after `step()` pretend no search ever happened.
- **Check predictions on untouched data.** A model that truly learned signal should beat guessing the simple average on fresh rows (`test R-squared > 0`).
- **Choose predictors from domain knowledge, not automated variable hunting.** Later lessons in this course build honest flexible models without asking `step()` to pick winners out of noise.

=== step === quiz
## Put the Illusion in Order

Drag these four steps into the exact sequence that produced the convincing-looking fake pool model and exposed it.

::reorder {"gate":true, "prompt":"Order the steps from first to last.", "ok":"Exact order! Searching before testing is what creates the mirage, and untouched fresh weeks expose it.", "no":"Start with recording all 30 sensors, then the automated search, then the misleading summary table, and finally the fresh-week check."}
- Log 45 weeks of chlorine refills and 30 noisy candidate sensors.
- Run step() to drop sensors until AIC stops falling.
- Call summary() on the 13 survivors and see 7 p-values below 0.05.
- Predict 45 fresh weeks and discover error is worse than guessing the average.
::hint The misleading p-values only appear after step() finishes trimming.
::hint Testing on fresh weeks comes last and reveals the collapse.

=== step === quiz
## Respond to a Colleague's Table

A colleague sends you a regression table with R-squared = `0.61` and five predictors showing `p < 0.01`, writing: "I fed 28 sensors into `step()` and kept the best." What is the right takeaway?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right! Treat post-selection p-values, slope magnitudes, and in-sample R-squared as untrustworthy until checked on fresh data or rebuilt without automated hunting.", "no":"Think back to the pool simulation: tiny p-values, big slopes, and even adjusted R-squared are all distorted by searching 28 columns before grading the survivors."}
- The five predictors are very likely real because every p-value is below 0.01.
- Treat the p-values, slopes, and R-squared as unreliable until tested on fresh untouched data.
- Trust the table as long as adjusted R-squared is also above 0.40.
::hint Recall that seed 7 had 4 pure-noise sensors below p = 0.01 and adjusted R-squared of 0.423.
::hint Checking the model on data the search never saw is the only honest reality check here.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Harrell, F. E. *Regression Modeling Strategies* course notes (chapters on multivariable modeling strategy and why automated variable selection fails): [hbiostat.org/rmsc](https://hbiostat.org/rmsc)
- Smith, G. (2018). "Step away from stepwise." *Journal of Big Data*, 5(32): [journalofbigdata.springeropen.com/articles/10.1186/s40537-018-0143-6](https://journalofbigdata.springeropen.com/articles/10.1186/s40537-018-0143-6)
- Whittingham, M. J., Stephens, P. A., Bradbury, R. B., & Freckleton, R. P. (2006). "Why do we still use stepwise modelling in ecology and behaviour?" *Journal of Animal Ecology*, 75(5), 1182-1189: [doi.org/10.1111/j.1365-2656.2006.01141.x](https://doi.org/10.1111/j.1365-2656.2006.01141.x)
- R Core Team. `stats::step()` documentation: [stat.ethz.ch/R-manual/R-devel/library/stats/html/step.html](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/step.html)

=== step === complete
## You Caught Stepwise Selection Red-Handed

You just proved by simulation that running `step()` on pure-noise pool sensors manufactures tiny p-values, exaggerated slopes, and high adjusted R-squared out of thin air.

On fresh untouched weeks, 8 of the 13 kept sensors flipped sign (and the lone fresh `p < 0.05` hit pointed the opposite way), and the model predicted far worse than guessing a flat average.

Keep that skepticism handy: when you evaluate any regression model, check how it was built before trusting its p-values, and judge its predictions on data the search never saw.
