---
title: "Linear Regression, Properly Lesson 2: Linear Regression Assumptions and Diagnostics"
catalog_blurb: "Rank the five regression assumptions and spot real residual failures."
description: "Why high R-squared can hide failing regression assumptions: rank validity, linearity, independence, constant variance, and normality by what each breaks, and diagnose them in R."
keywords: "linear regression assumptions, residual diagnostics, fitted, resid, linearity, independence, heteroscedasticity, non-constant variance, normality of residuals, R"
post_type: "LESSON"
curriculum_id: "4.60.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "2"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "What-Holding-Other-Variables-Constant-Really-Means.html"
course_next: "Diagnosing-Collinearity-Without-Panicking.html"
target_minutes: "14"
---

=== step === cover
## Linear Regression Assumptions and Diagnostics

<img src="www/lesson-scenes/The-Five-Assumptions-Ranked-by-What-They-Cost.svg" alt="Flat textbook illustration of a lifeguard ring buoy, a clipboard showing a curved residual plot, and a glass thermometer" class="lesson-scene-img">

You analyze summer operations for a city parks department that runs 12 outdoor neighborhood swimming pools. Your team uses linear regression to decide how many lifeguards to schedule on hot afternoons and to budget next year's shade canopies, so getting either a prediction or a 95% confidence interval wrong has real staffing and budget costs.

You open a table of 60 daily pool logs collected from those 12 pools (5 summer days per pool), fit a straight line with `lm()` predicting daily swimmer visits from temperature or shaded deck area, and see an R-squared above 0.80. At first glance, the model looks ready to ship.

Many beginners treat high R-squared as a green light, or check all five textbook assumptions with the same urgency. Yet a model with R-squared above 0.80 can miss hot-day crowds by more than 70 swimmers on a roughly 350-swimmer day.

It can also report 95% confidence intervals that cover the true slope only 67% to 70% of the time instead of 95%. Meanwhile, it can survive rare, lopsided spikes from a visiting camp bus or free festival almost untouched.

Which assumptions actually damage your slopes, which break your intervals, and how do you spot each failure in R?

=== step === concept
## Refresher: fitted values and residuals

Before checking any assumption, you need two numbers that `lm()` computes for every row in your data: the **fitted value** (the line's prediction for that row) and the **residual** (`actual - predicted`).

Start with four sample afternoons at one neighborhood pool. A positive residual means more swimmers showed up than the line predicted; a negative residual means fewer showed up.

```r
# Refresher: compare actual visits, fitted values, and residuals on 4 pool days
days4 <- data.frame(
  temp_c = c(20, 24, 28, 32),
  visits = c(108, 162, 198, 256)
)
m4 <- lm(visits ~ temp_c, data = days4)
data.frame(
  temp_c = days4$temp_c,
  visits = days4$visits,
  fitted = round(fitted(m4), 1),
  resid  = round(resid(m4), 1)
)
#>   temp_c visits fitted resid
#> 1     20    108    109    -1
#> 2     24    162    157     5
#> 3     28    198    205    -7
#> 4     32    256    253     3
```

At 24 C, the line predicts 157 swimmers and 162 arrived, so the residual is `+5`. Every diagnostic check in this lesson reads patterns in those leftover misses (`resid()`) alongside predictions (`fitted()`) and your study design.

=== step === quiz
## Check the residual sign

Suppose your pool model predicts `210` swimmers on a warm afternoon, and `228` swimmers actually arrive. What is the residual, and what does it mean?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Nice! Residual equals actual minus predicted (228 - 210 = +18), so a positive residual means the model underpredicted attendance by 18 swimmers.", "no":"Use residual = actual - predicted with actual = 228 and predicted = 210, then check whether the prediction came in too low or too high."}
- `-18`, meaning the model underpredicted attendance by 18 swimmers.
- `+18`, meaning the model underpredicted attendance by 18 swimmers.
- `+18`, meaning the model overpredicted attendance by 18 swimmers.
::hint Subtract the predicted count (210) from the actual count (228).
::hint When actual visits beat the prediction, the model guessed too low.

=== step === concept
## Assumption 1 (most costly): validity

Before checking any residual pattern, start with study design.

Suppose you fit `lm(ticket_sales ~ temp_c)` to set afternoon lifeguard schedules across your 12 pools, and R-squared looks great. Then a free youth-swim afternoon packs the water while ticket sales sit near zero.

| Afternoon type | Actual swimmers in water | Tickets sold | Lifeguards needed |
|---|---|---|---|
| Regular paid day (30 C) | 260 | 260 | Full crew |
| Free youth-swim day (30 C) | 260 | 18 | Full crew |
| Rainy paid day (21 C) | 55 | 55 | Light crew |

Checking residuals cannot rescue that model because you modeled the wrong outcome. **Validity** means the outcome, predictors, and sample actually match the real question you want to answer.

Two other common validity failures work the same way: training a model only on holiday weekends to staff quiet school weeks, or leaving out a key driver that determines the outcome you care about. Always check validity first, before looking at a single slope, R-squared, or residual.

=== step === quiz
## Can residuals catch a validity error?

Suppose a pool dataset logs paid ticket sales instead of total swimmers, even though half the crowd enters free on youth-swim days. Can checking R-squared or residuals catch those missing swimmers?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly right. R-squared and residuals only compare predictions against the logged column, so validity has to be checked from how the data were collected.", "no":"Ask yourself what R-squared and residuals can actually see: they only inspect the numbers inside the table, not swimmers who were never recorded."}
- Yes, a high R-squared guarantees the logged outcome matches the real question.
- Yes, large negative residuals automatically reveal the free swimmers who went unrecorded.
- No, validity must be checked from how the data were collected before trusting R-squared or residuals.
::hint Residual checks only compare the model to the outcome column you handed to R.
::hint If free swimmers are missing from that column, no formula on the table can see them.

=== step === concept
## Assumption 2: linearity

::prose-only introduces the curved pool-attendance scenario and three key temperature points before fitting in R

Now suppose you measure actual swimmers in the water across 60 summer afternoons from 18 C to 34 C (setting aside the 12-pool grouping for a moment). From 18 C to 26 C, warmer weather pulls more families to the pool, so attendance climbs quickly.

Past 30 C, the deck runs out of shade and heat advisories keep some families home, so attendance flattens out and starts curving down.

To simulate that bend, we use a curve anchored at the midpoint (`26 C`, `320` swimmers) that adds `18 * (temp_c - 26) - 1.8 * (temp_c - 26)^2`. Attendance rises from `320` swimmers at `26 C` to a peak of `365` swimmers at `31 C` (`320 + 18 * 5 - 1.8 * 25 = 365`), then falls back to `348.8` swimmers at `34 C`.

=== step === concept
## Fitting a Straight Line to Curved Data

Watch what happens when you fit a straight line through 60 afternoons drawn from that curved relationship:

```r
# Fit a straight line to 60 summer days where attendance curves down in extreme heat
set.seed(101)
temp_c <- seq(18, 34, length.out = 60)
true_mean <- 320 + 18 * (temp_c - 26) - 1.8 * (temp_c - 26)^2
visits_curve <- round(true_mean + rnorm(60, 0, 18))

fit_curve <- lm(visits_curve ~ temp_c)
round(summary(fit_curve)$r.squared, 2)
#> [1] 0.83
round(coef(fit_curve)[2], 2)
#> temp_c 
#>  17.73
round(predict(fit_curve, newdata = data.frame(temp_c = 34)), 1)
#>     1 
#> 420.1
```

Four quick code notes:
- `set.seed(101)` fixes the random draw so your run produces the exact same numbers, and `seq(18, 34, length.out = 60)` makes 60 evenly spaced temperatures from `18 C` to `34 C`.
- `rnorm(60, 0, 18)` adds 60 random errors with mean `0` and standard deviation (SD) `18` around `true_mean`.
- `coef(fit_curve)[2]` pulls element 2 (the fitted slope).
- `predict(fit_curve, newdata = data.frame(temp_c = 34))` predicts attendance on a `34 C` day.

The model reports an R-squared of **0.83** and a single straight slope of **+17.73** swimmers per degree. At `34 C`, however, the true average is `348.8` swimmers (`320 + 18 * 8 - 1.8 * 64`), while the straight line predicts **420.1**, overshooting by **71.3 swimmers**.

=== step === concept
## Spotting a Curve With Residual Bands

A high R-squared hides that bend, so check average residuals across temperature. In the code below, `cut()` slices continuous temperature into three labeled bands: `Cool` `(17, 23]`, `Mild` `(23, 29]`, and `Hot` `(29, 35]` (starting at `17` so `18 C` is included because `cut()` excludes the left edge). Then `tapply()` averages the residuals inside each band.

```r
# Check average residuals across Cool, Mild, and Hot temperature bands
set.seed(101)
temp_c <- seq(18, 34, length.out = 60)
true_mean <- 320 + 18 * (temp_c - 26) - 1.8 * (temp_c - 26)^2
visits_curve <- round(true_mean + rnorm(60, 0, 18))

fit_curve <- lm(visits_curve ~ temp_c)
band <- cut(temp_c, breaks = c(17, 23, 29, 35), labels = c("Cool", "Mild", "Hot"))
round(tapply(resid(fit_curve), band, mean), 1)
#>  Cool  Mild   Hot 
#> -19.3  35.1 -21.3
```

Read the signs directly (`actual - predicted`): on **Cool** days, actual visits average **19.3 swimmers below** the line (`-19.3`); on **Mild** days, visits average **35.1 above** the line (`+35.1`); and on **Hot** days, visits drop **21.3 below** the line (`-21.3`). That negative-positive-negative pattern shows the straight line sits above the curve at both ends and below it in the middle.

=== step === quiz
## Predict the hot-day error

A colleague fits a straight line to predict daily swimmer visits from afternoon temperature, gets an R-squared of 0.86, and checks average residuals in three bands.

::predict {"correct":1, "gate":true, "code":"tapply(resid(fit), temp_band, mean)\n#>  Cool  Mild   Hot\n#> -24.0  26.5 -28.0", "ok":"Exact match. A residual equals actual minus predicted, so -28.0 means actual visits averaged 28 swimmers below the straight line prediction on hot days.", "no":"Remember the residual sign: residual = actual - predicted. If actual minus predicted is negative (-28.0), is the prediction too high or too low?"}
- On hot days, the straight line overpredicts attendance by about 28 swimmers on average.
- On hot days, the straight line underpredicts attendance by about 28 swimmers on average.
- The straight line hits hot-day averages cleanly because R-squared is 0.86.
::hint Write out residual = actual - predicted and plug in -28.0.
::hint Negative residuals mean actual sits below the line, so the line guessed too high.

=== step === concept
## Why One Straight Slope Misleads on a Curve

::prose-only explains the local slope changes and defines linearity from the three residual bands

That arch breaks the slope too. The curve formula is `320 + 18 * (temp_c - 26) - 1.8 * (temp_c - 26)^2`, so there is no single constant slope across temperature.

- **20 C to 21 C:** `320 + 18 * (-6) - 1.8 * 36 = 147.2` rises to `320 + 18 * (-5) - 1.8 * 25 = 185.0` (**+37.8** swimmers for one degree).
- **33 C to 34 C:** `320 + 18 * 7 - 1.8 * 49 = 357.8` drops to `320 + 18 * 8 - 1.8 * 64 = 348.8` (**-9.0** swimmers for one degree).

That reversal makes the straight line's `+17.73` slope mislead at both ends of the summer.

**Linearity** asks whether the average outcome genuinely moves in a straight line as a predictor changes. Here, the negative-positive-negative band averages (Cool `-19.3`, Mild `+35.1`, Hot `-21.3`) flag a clear arch instead of a straight line.

=== step === concept
## Assumption 3: independence of errors

Remember how the department's 60 daily logs were actually gathered: **12 neighborhood pools**, each logged on **5 summer days**. Suppose you now test whether more shaded deck area (`shade_m2`) boosts attendance across pools, where each pool's shade area stays fixed across all 5 days.

Each pool has its own neighborhood size, parking, and reputation, and those unmeasured traits stay identical across all 5 rows from that pool.

In the simulation below, the true line starts at `110` swimmers and rises by a true slope of `1.4` swimmers per square meter of shade, with a pool-level bump SD of `26` (`pool_bump`) and daily noise SD of `12` (`rnorm(60, 0, 12)`). Look at the average residual inside each pool:

```r
# 12 pools x 5 days each: shaded deck area is fixed per pool, so errors cluster
set.seed(202)
pool_id <- rep(paste0("P", sprintf("%02d", 1:12)), each = 5)
shade_m2 <- seq(10, 120, length.out = 12)[rep(1:12, each = 5)]
pool_bump <- rnorm(12, 0, 26)
visits_cl <- round(110 + 1.4 * shade_m2 + pool_bump[rep(1:12, each = 5)] + rnorm(60, 0, 12))

fit_cl <- lm(visits_cl ~ shade_m2)
round(tapply(resid(fit_cl), pool_id, mean), 1)
#>   P01   P02   P03   P04   P05   P06   P07   P08   P09   P10   P11   P12 
#>  -2.0  15.1  14.6   4.5   0.8 -26.9  -4.5 -49.0  18.3  17.2 -10.9  22.8
```

Two quick code notes:
- `seq(...)[rep(1:12, each = 5)]` and `pool_bump[rep(1:12, each = 5)]` repeat each pool's shade area and shared effect across its 5 days.
- `paste0("P", sprintf("%02d", 1:12))` joins `"P"` onto zero-padded numbers (`01` through `12`) so `tapply()`, which sorts text labels alphabetically, keeps `P02` ahead of `P10`.

Rather than hovering near zero, most pools sit stuck far above or below the line: Pool 8 averages **-49.0** swimmers and Pool 12 averages **+22.8**, because all 5 days from a pool move together.

=== step === concept
## Comparing Pool-Mean Spread to Single-Day Spread

When days in the same pool move together, averaging 5 days barely shrinks the spread between pools. Run the summary below on the same 12-pool dataset; `confint(fit_cl)[2, ]` pulls row 2 (the slope row, both CI bounds).

```r
# Compare pool-mean SD to single-day SD and check the slope's 95% CI
set.seed(202)
pool_id <- rep(paste0("P", sprintf("%02d", 1:12)), each = 5)
shade_m2 <- seq(10, 120, length.out = 12)[rep(1:12, each = 5)]
pool_bump <- rnorm(12, 0, 26)
visits_cl <- round(110 + 1.4 * shade_m2 + pool_bump[rep(1:12, each = 5)] + rnorm(60, 0, 12))

fit_cl <- lm(visits_cl ~ shade_m2)
round(c(pool_mean_sd = sd(tapply(resid(fit_cl), pool_id, mean)),
        single_day_sd = sd(resid(fit_cl))), 1)
#>  pool_mean_sd single_day_sd 
#>          21.1          22.6
round(c(r2 = summary(fit_cl)$r.squared, confint(fit_cl)[2, ]), 2)
#>     r2  2.5 % 97.5 % 
#>   0.87   1.48   1.82
```

If all 60 days were independent, random ups and downs would partly cancel out across 5 days, shrinking the **SD** of pool averages by `1 / sqrt(5)` (the standard rule for averaging 5 independent values). That independent benchmark puts the pool-mean SD near `22.6 / sqrt(5) = 10.1`, yet the observed spread is **21.1**.

Notice also that R-squared stays at **0.87**, while the reported 95% CI (`[1.48, 1.82]`) already misses the true slope of `1.40`. We will see why right after this quick check.

=== step === quiz
## Do these 5-day averages behave like independent days?

For our 12 pools, the single-day residual SD is `22.6`, so independent 5-day averages should have an SD near `22.6 / sqrt(5) = 10.1`. Instead, the observed pool-mean SD is **21.1**. What does that gap tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Because all 5 days from the same pool share that pool's unmeasured traits, their residuals stay stuck together instead of canceling out.", "no":"Compare the observed pool-mean SD (21.1) with the independent benchmark (10.1). If days canceled out like independent draws, the pool averages would be roughly half as spread out."}
- The 5 daily errors inside each pool are canceling out faster than expected.
- Days inside the same pool move together instead of canceling out like independent draws.
- The slope estimate must be wrong because the sample only has 60 rows.
::hint When independent random errors are averaged over 5 days, the spread drops toward 10.1.
::hint Staying at 21.1 means the 5 days inside a pool rise and fall together.

=== step === concept
## Why Clustering Breaks Independence and Intervals

::prose-only explains how clustered residuals narrow confidence intervals and defines independence of errors

Because `lm()` treats all 60 days as independent, it expects that `1 / sqrt(5)` cancellation (`10.1` instead of `21.1`) that never actually happens. As a result, `lm()` understates the slope's standard error and prints an overly narrow 95% confidence interval.

Even though the true slope is `1.40` and R-squared is **0.87**, the reported 95% CI (`[1.48, 1.82]`) misses `1.40` completely.

**Independence of errors** means knowing one row's residual tells you nothing about another row's residual. Repeated measures on the same pool, person, school, or consecutive days break it immediately.

=== step === quiz
## Which studies break independence?

Select every parks-department dataset below that violates the independence of errors assumption.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Right. Repeated days at the same pool, before-and-after rows from the same swimmer, and morning-plus-afternoon rows from the same pool all link residuals inside groups. Only 60 distinct pools sampled once are independent.", "no":"Look for rows that share the same pool or the same person. When two rows come from the same unit, their unmeasured traits link their residuals."}
- 5 consecutive summer days logged at each of 12 neighborhood pools (60 rows).
- 30 swimmers tested before and after a free swim clinic (60 rows).
- 60 distinct neighborhood pools across the state, each logged once on a randomly chosen summer day (60 rows).
- 30 pools each measured at noon and again at 4 PM on the same Saturday (60 rows).
::hint Ask: if you know row 1 had an unusually high residual, does that give you a clue about another row?
::hint Check whether the study has one row per pool/person or multiple rows tied to the same pool/person.

=== step === concept
## Splitting Error Variance With ICC = 0.60

::prose-only explains total error SD 25 and ICC = 0.60 before simulating clustered summers

One bad sample could be luck, so next we will repeat the 12-pool, 5-day shade design 1,000 times with true slope `1.40`.

To make a side-by-side comparison cleaner later, we switch from the single sample's SDs (pool SD `26`, daily SD `12`) to a round total error SD of `25`. We split that total error variance (`25^2 = 625`) into **60%** at the pool level and **40%** day-to-day. Statisticians call that pool-level share the **intraclass correlation**, or **ICC** (`0.60` here).

Because variances (SD squared) add rather than SDs, `0.60 * 625 + 0.40 * 625 = 625`. Taking square roots gives a pool SD of `sqrt(0.60) * 25` (about `19.4`) and a daily noise SD of `sqrt(0.40) * 25` (about `15.8`).

=== step === quiz
## What does ICC = 0.60 mean for these 12 pools?

In our clustered simulation, total error variance (`625`) is split with `ICC = 0.60`. What does that number describe?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. An ICC of 0.60 means 60% of the total error variance comes from pool-level differences shared by all 5 days at each pool, leaving 40% to day-to-day noise.", "no":"Think about the two pieces of error variance we just split (60% vs. 40%). ICC measures the share that lives at the group (pool) level."}
- 60% of the error variance comes from pool-level differences shared across all 5 days at each pool.
- 60% of the pools have positive residuals and 40% have negative residuals.
- The regression line explains 60% of the variation in daily swimmer visits.
::hint We split total variance (`625`) into 60% pool level and 40% day-to-day noise.
::hint ICC stands for intraclass correlation: how strongly rows inside the same group (pool) share error variance.

=== step === concept
## One Simulated Summer With ICC = 0.60

Before looping 1,000 times, run **one** simulated 12-pool summer (5 days per pool, true slope `1.40`, total error SD `25`, `ICC = 0.60`) to inspect its slope, standard error, and 95% CI:

```r
# Simulate one clustered summer (12 pools x 5 days, ICC = 0.60, total SD = 25)
set.seed(203)
cl <- rep(1:12, each = 5)
x_sh <- seq(10, 120, length.out = 12)[cl]
pool_eff <- rnorm(12, 0, sqrt(0.60) * 25)
y <- 110 + 1.4 * x_sh + pool_eff[cl] + rnorm(60, 0, sqrt(0.40) * 25)

m <- lm(y ~ x_sh)
ci <- confint(m)[2, ]
round(c(slope = unname(coef(m)[2]), se = coef(summary(m))[2, 2],
        lo = unname(ci[1]), hi = unname(ci[2])), 3)
#> slope    se    lo    hi 
#> 1.638 0.084 1.469 1.806
ci[1] <= 1.4 && 1.4 <= ci[2]
#> [1] FALSE
```

- `unname()` strips R's built-in label (like `x_sh` or `2.5 %`) so the printed line uses our clean names `slope`, `lo`, and `hi`.
- `coef(summary(m))[2, 2]` pulls the slope's standard error (`0.084`) as a plain unnamed number.
- `ci[1] <= 1.4 && 1.4 <= ci[2]` checks whether both ends wrap the true slope `1.4`.

In this single simulated summer, the estimated slope is `1.638` with a narrow SE of `0.084`, so its 95% CI (`[1.469, 1.806]`) misses the true `1.40` slope (`FALSE`).

=== step === concept
## Repeating It 1,000 Times

Now wrap that exact one-summer calculation inside a `for` loop to repeat it 1,000 times and see how often `lm()`'s 95% interval actually covers `1.40`:

```r
# Simulate 1,000 summers of 12 pools x 5 days with shared pool-level errors
set.seed(203)
cl <- rep(1:12, each = 5)
x_sh <- seq(10, 120, length.out = 12)[cl]
sims <- 1000
slopes <- ses <- r2s <- numeric(sims)
hit <- logical(sims)

for (i in seq_len(sims)) {
  pool_eff <- rnorm(12, 0, sqrt(0.60) * 25)
  y <- 110 + 1.4 * x_sh + pool_eff[cl] + rnorm(60, 0, sqrt(0.40) * 25)
  m <- lm(y ~ x_sh)
  slopes[i] <- coef(m)[2]
  ses[i] <- coef(summary(m))[2, 2]
  r2s[i] <- summary(m)$r.squared
  ci <- confint(m)[2, ]
  hit[i] <- (ci[1] <= 1.4 && 1.4 <= ci[2])
}
round(c(mean_slope = mean(slopes), true_sd = sd(slopes),
        reported_se = mean(ses), cov95 = mean(hit), mean_r2 = mean(r2s)), 3)
#>  mean_slope     true_sd reported_se       cov95     mean_r2 
#>       1.401       0.174       0.089       0.673       0.805
```

- `numeric(sims)` and `logical(sims)` pre-allocate zero-filled and `FALSE`-filled length-1,000 storage vectors for each metric.
- `seq_len(sims)` loops `i` from `1` to `1000`.
- `mean(hit)` treats `TRUE` as `1` and `FALSE` as `0`, giving the fraction of intervals covering `1.4`.

At a glance, `mean_slope` stays right on `1.401` and `mean_r2` sits at `0.805`, yet `reported_se` (`0.089`) is roughly half the actual spread of slopes across summers (`true_sd = 0.174`) and `cov95` drops to `0.673`; the next slide unpacks all four takeaways.

=== step === concept
## What Clustering Breaks and What It Leaves Alone

::prose-only translates the 1,000-summer clustering output into four takeaways

Across those 1,000 simulated summers, the printed summary shows `mean_slope = 1.401`, `mean_r2 = 0.805`, `reported_se = 0.089` against `true_sd = 0.174`, and `cov95 = 0.673`:

- **Slope estimate:** averages `1.401` against truth `1.40` (unbiased).
- **R-squared:** averages `0.805`, giving no warning at all.
- **Standard error:** `lm()` reports `0.089` on average, nearly **half** the true spread of slopes (`0.174`), because it counts 60 rows as 60 fresh pools instead of 12 repeating pools.
- **95% CI coverage:** collapses from 95% to **67.3%** (roughly 1 in 3 intervals misses the truth).

Repairing clustered standard errors comes in a later lesson; here, the essential step is spotting the grouping in your data before trusting any `lm()` interval.

=== step === quiz
## What clustering damages most

When 60 pool logs come from 12 pools x 5 days with shared pool effects, what is the main casualty in `lm()`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Yes! The slope stays unbiased on average and R-squared stays high, while standard errors shrink too much and 95% confidence intervals miss far more often than 5% of the time.", "no":"Look back at the 1,000-summer summary: mean_slope stayed on 1.401 and mean_r2 stayed at 0.805, while reported_se fell near half of true_sd and cov95 dropped to 0.673."}
- The average slope shifts sharply upward away from 1.40.
- Standard errors shrink too much and 95% confidence intervals miss far more often than 5% of the time.
- R-squared collapses close to zero, immediately warning you before you trust the fit.
::hint Compare mean_slope (1.401) and mean_r2 (0.805) against reported_se (0.089) and cov95 (0.673).
::hint Clustering makes lm() treat 60 linked rows as 60 independent pools, so it becomes overconfident about uncertainty.

=== step === concept
## Assumption 4: constant error variance (the funnel)

Now suppose your 60 logs come from 60 truly separate pools, and the average relationship with temperature is completely straight. On cool 19 C days, attendance stays tightly predictable. On hot 33 C days, pop-up storms and backyard cookouts swing crowds wildly up and down.

Here the true straight line averages `200` swimmers at the `26 C` midpoint and climbs by a true slope of `16` swimmers per degree, while the error spread grows across temperature:

```r
# Error spread grows smoothly from cool days to hot days (a funnel)
set.seed(301)
temp_h <- seq(18, 34, length.out = 60)
xc_h <- temp_h - mean(temp_h)
sd_h <- 10 * exp(0.18 * xc_h)
visits_h <- round(200 + 16 * xc_h + rnorm(60, 0, sd_h))

fit_h <- lm(visits_h ~ temp_h)
band_h <- cut(temp_h, breaks = c(17, 23, 29, 35), labels = c("Cool", "Mild", "Hot"))
round(summary(fit_h)$r.squared, 2)
#> [1] 0.96
round(tapply(resid(fit_h), band_h, sd), 1)
#> Cool Mild  Hot 
#>  3.3  7.1 29.4
```

Three quick code notes:
- `xc_h <- temp_h - mean(temp_h)` centers temperature at `26 C` so the error SD equals `10` at the midpoint while keeping the slope at `16`.
- `sd_h <- 10 * exp(0.18 * xc_h)` grows the error SD smoothly from about `2.4` swimmers at `18 C` to about `42` swimmers at `34 C`.
- `rnorm(60, 0, sd_h)` draws each day's error using its own row-specific SD.

Even with R-squared at **0.96**, the residual standard deviation jumps from **3.3** swimmers on cool days to **29.4** on hot days (about a 9x band jump). Those band SDs look narrower than the `2.4`-to-`42` endpoints because each band pools days across several temperatures.

**Constant error variance (homoscedasticity)** means errors keep roughly the same spread across all temperatures. That widening fan shape breaks constant variance and is called **heteroscedasticity**.

=== step === concept
## What a Funnel Does to Slopes and Standard Errors

::prose-only explains how unequal variance affects slopes, standard errors, and 95% coverage

Compared with broken linearity or clustering, a funnel causes milder damage and targets standard errors rather than slopes:

- **Slope estimate:** stays unbiased on average (still centered on the true slope of `16`).
- **Standard errors and 95% CIs:** noisier hot days sit at the outer end of temperature, so because `lm()` pools quiet and noisy spreads together, it understates how much the fitted slope swings from sample to sample.

Picture why: a `+30` swimmer surprise on a hot `34 C` edge day swings the fitted slope far more than a `+30` surprise at the `26 C` midpoint, because outer errors pull harder on the line's tilt. In the 1,000-summer scorecard ahead, you will see a steep funnel pull 95% coverage down into the mid-80s while leaving the average slope right on target.

=== step === concept
## Reading residuals vs. fitted: curve, funnel, or healthy

Now compare those three residual shapes directly on a residuals-versus-fitted plot (`fitted()` horizontally, `resid()` vertically).

Use the controls below to toggle the same 24 fitted points between a **Healthy fit**, a **Funnel** (non-constant variance), and a **Curve** (missed nonlinearity). Watch both the blue average trend line and the vertical width of the dots from left to right.

::widget residual-plot {"start": "healthy"}

Notice the diagnostic rule: a **curve** bends the average trend line away from zero (meaning slopes and predictions are biased), while a **funnel** keeps the average line flat around zero and only fans the vertical spread outward (meaning slopes hold steady while standard errors need care).

=== step === quiz
## Name the pattern on the plot

On a residuals-versus-fitted plot, the residuals stay centered near 0 across all temperatures, yet their vertical spread grows much wider from left to right. Which assumption is broken?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! A flat center near 0 with a widening vertical spread is a funnel, meaning constant error variance (heteroscedasticity) is broken.", "no":"Separate the average center line from the vertical spread: when the center stays flat near 0 and only the spread widens outward, which assumption describes even spread?"}
- Linearity (the average relationship is curved).
- Constant error variance (heteroscedasticity).
- Independence of errors (repeated rows from the same pool).
::hint Notice that the average residual stays near 0, so a straight line is still centered on the data.
::hint Look for the assumption that asks for even vertical spread across fitted values.

=== step === concept
## Assumption 5 (mildest): normality of errors

Now for the fifth and final assumption: whether leftover errors form a bell curve.

Most summer afternoons stay close to the forecast, except a few days bring a surprise free splash festival or a visiting camp bus. Those rare upward spikes give your residuals a long right tail (skewness of 2, where 0 is symmetric) instead of a neat bell curve.

We return to the same 60 independent days from `18` to `34 C`, centered at `26 C` (`xc_n <- temp_n - mean(temp_n)`), with midpoint `200` swimmers and true slope `16`. In R, `rexp(60, rate = 1 / 25)` draws right-skewed positive values averaging 25, and subtracting `25` shifts their average to 0:

```r
# One strongly right-skewed summer (camp-bus spikes) at n = 60
set.seed(401)
temp_n <- seq(18, 34, length.out = 60)
xc_n <- temp_n - mean(temp_n)
visits_n <- round(200 + 16 * xc_n + (rexp(60, rate = 1 / 25) - 25))
fit_n <- lm(visits_n ~ temp_n)
round(quantile(resid(fit_n)), 1)
#>    0%   25%   50%   75%  100% 
#> -28.0 -21.5  -7.1   8.5  91.0
```

`quantile()` splits the residuals into five stops dividing the data into equal quarters: minimum (`0%`), lower quarter (`25%`), median (`50%`), upper quarter (`75%`), and maximum (`100%`). Here the median residual is `-7.1` and the minimum is `-28.0`, while the maximum shoots up to **+91.0**. On a single summer, those camp-bus spikes look dramatically skewed.

=== step === concept
## Does skewed noise break 95% intervals at n = 60?

Now repeat that skewed 60-day summer 1,000 times and track the slope estimate, reported standard error, and 95% interval coverage.

```r
# Repeat the strongly right-skewed model 1,000 times at n = 60
set.seed(402)
temp_n <- seq(18, 34, length.out = 60)
xc_n <- temp_n - mean(temp_n)
sl_n <- se_n <- r2_n <- numeric(1000)
hit_n <- logical(1000)

for (i in 1:1000) {
  y <- 200 + 16 * xc_n + (rexp(60, rate = 1 / 25) - 25)
  m <- lm(y ~ temp_n)
  sl_n[i] <- coef(m)[2]
  se_n[i] <- coef(summary(m))[2, 2]
  r2_n[i] <- summary(m)$r.squared
  ci <- confint(m)[2, ]
  hit_n[i] <- (ci[1] <= 16 && 16 <= ci[2])
}
round(c(mean_slope = mean(sl_n), true_sd = sd(sl_n),
        reported_se = mean(se_n), cov95 = mean(hit_n), mean_r2 = mean(r2_n)), 3)
#>  mean_slope     true_sd reported_se       cov95     mean_r2 
#>      16.001       0.677       0.686       0.962       0.902
```

Across 1,000 summers at `n = 60`, `mean_r2` averages **0.902**, the average slope is **16.001** (true slope `16`), the reported SE (`0.686`) matches the true spread (`0.677`), and 95% confidence interval coverage is **96.2%**. Because a regression slope combines all 60 independent days like a weighted average, averaging smooths out occasional camp-bus spikes fast as sample size grows.

Non-normal errors deserve the lowest priority for slope estimates and CIs in moderate-to-large samples. Still check the tail so you do not miss a data-entry typo, a hidden curve, or skewed uncertainty when predicting one single extreme day (or working with tiny samples, say under 20 rows).

=== step === quiz
## What happens with skewed errors at n = 60?

With `n = 60` independent summer days and occasional camp-bus spikes creating skewed residuals, what happens to the estimated slope and its 95% confidence interval coverage?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Yes! Averaging across 60 independent days smooths out occasional spikes, so the slope stays unbiased and 95% CI coverage stays close to 95%.", "no":"Check the 1,000-summer simulation just above: compare mean_slope (16.001) to 16 and check cov95 (0.962) against 95%."}
- The slope stays unbiased and 95% CI coverage stays close to 95%.
- The slope gets pulled steeply upward and 95% CI coverage collapses near 67%.
- The slope stays unbiased, but 95% CI coverage drops sharply into the mid-80s.
::hint Think about how combining 60 independent days softens rare spikes.
::hint Recall the simulation summary right above: mean_slope was 16.001 and cov95 was 0.962.

=== step === concept
## Seeing all four statistical patterns side by side

Before practicing diagnosis, put all four residual signatures from our pool simulations in one view (validity is checked in study design, not a residual plot) so your eye learns what separates them instantly.

<img src="www/lesson-diagrams/The-Five-Assumptions-Ranked-by-What-They-Cost/residual-patterns.svg" alt="Four diagnostic residual plots: curved arch for linearity, grouped residuals by pool for independence, widening funnel for unequal variance, and right-skewed histogram for non-normality" class="lesson-diagram">

Pay special attention to **Panel B**. It places `pool ID` on the horizontal axis rather than fitted visits, because clustered residuals often blend into a normal-looking cloud when you plot them only against fitted values.

=== step === quiz
## Match the pattern to the real cost

Match each diagnostic picture to the primary consequence you should expect when `n = 60`.

::match {"gate":true, "prompt":"Connect each diagnostic pattern on the left to what it actually damages on the right.", "pairs":[["Curved arch in residuals vs. fitted","Biased slopes and bad edge predictions"],["Each pool's days sit mostly above or below zero","Shrunk SEs and collapsed 95% CIs"],["Flat center with a widening funnel","Unbiased slope with distorted SEs"],["Right-skewed residual histogram","Slope and 95% CI mostly intact"]], "ok":"Spot on. You connected each visual shape directly to whether it biases predictions, collapses intervals, moderately distorts SEs, or barely harms large-sample slope inference.", "no":"Separate patterns that shift the average residual (linearity) from patterns that link errors (independence), widen the spread (variance), or only skew the tail (normality)."}
::hint Which picture bends the average line away from zero, distorting predictions at the ends?
::hint Which picture means 60 rows act closer to 12 independent pools?

=== step === concept
## The five assumptions ranked by what they cost

Now that you have seen every pattern individually, put all five assumptions in priority order from most costly to least costly.

<img src="www/lesson-diagrams/The-Five-Assumptions-Ranked-by-What-They-Cost/assumption-priority-ladder.svg" alt="Five linear regression assumptions ranked from most costly to mildest, showing what each violation breaks and where to check it" class="lesson-diagram">

Ranks 1 and 2 damage your question, slopes, and predictions, ranks 3 and 4 damage your standard errors and intervals, and rank 5 mostly changes tail shape rather than slopes or coverage at `n = 60`.

=== step === concept
## 1,000-Summer Scorecard: Clean Baseline Plus Four Assumptions

To compare the assumptions side by side, the scorecard below tests the four statistical assumptions next to a clean baseline using fresh 1,000-summer runs (validity is checked from study design rather than simulated):

- **Baseline, Funnel, and Skewed rows:** share the same independent 60-day temperature model (`18` to `34 C`, true slope `16`, total error SD `25`).
- **Row 2 (Curved):** uses the curved arch peaking near `31 C` with the same error SD `25`.
- **Row 3 (Clustered):** uses 12 pools x 5 days with `ICC = 0.60` (each pool held at one fixed temperature across `18` to `34 C`, total error SD `25`).

| Scenario (1,000 summers, n = 60) | Mean R-squared | SD of fitted slopes | Mean `lm()` SE | 95% CI coverage |
|---|---|---|---|---|
| Clean linear baseline | 0.90 | 0.67 | 0.68 | 95.6% (slope), 96.1% (mean CI at 34 C) |
| Curved (linearity broken) | 0.79 | 0.71 | 1.20 | 0.0% (mean CI at 34 C, overpredicts by 75.4 swimmers) |
| Clustered pools (ICC = 0.60) | 0.92 | 1.19 | 0.61 | 69.6% (slope) |
| Funnel spread (about 25x end-to-end SD) | 0.91 | 0.89 | 0.67 | 86.1% (slope) |
| Skewed errors (skew = 2.0) | 0.91 | 0.68 | 0.67 | 95.1% (slope) |

Here, **mean CI at 34 C** means the 95% confidence interval for average attendance on a `34 C` day (used for the curved row because a bend has no single true slope). Every broken row still keeps a high R-squared (`0.79` to `0.92`), which is why diagnosing assumptions in priority order beats glancing at R-squared alone.

The next slide explains why Row 3's slope SD is roughly 7x larger than our earlier shade run and why Row 4 uses a steeper `25x` funnel.

=== step === concept
## Reading the Scorecard Details

::prose-only clarifies four technical details of the 1,000-summer scorecard table

- **Row 2 (Curved):** uses `mean CI at 34 C` instead of slope coverage, and its `Mean lm() SE` climbs to `1.20` versus `0.68` in the clean baseline because unmodeled curvature inflates residual spread.
- **Row 3 (Clustered):** holds each pool at one constant average temperature across its 5 days simply to mirror the fixed-`shade_m2` design on a temperature scale. Because temperature spans only `16` degrees (`18` to `34 C`) compared with `110` square meters of shade (`10` to `120`), the slope SD scales up roughly 7x (`1.19` vs. `0.174` from the earlier shade simulation).
- **Row 4 (Funnel), earlier sample:** in our single funnel sample, band SDs jumped about `9x` (`3.3` to `29.4`) because each band pools days across several temperatures, while the smooth SD curve grew about `18x` (`2.4` at `18 C` to `42` at `34 C`).
- **Row 4 (Funnel), scorecard run:** this row widens that `18 C`-to-`34 C` smooth ratio to `25x` at the same total error SD of `25` to test a steeper funnel (mean slope stays unbiased at `16.0`, not shown as a column in the table).

=== step === quiz
## Rank the five assumptions from most to least costly

Drag the five assumptions into priority order: put the one that can invalidate your entire question at the top, and the one that causes the least damage to slopes and CIs in larger samples at the bottom.

::reorder {"gate":true, "prompt":"Order the five assumptions from most costly (1) to mildest (5) when violated.", "ok":"Exact priority order. Validity comes first, then linearity (wrong shape), independence (collapsed intervals), constant variance (distorted SEs), and normality (mildest at larger sample sizes).", "no":"Group them by what breaks: wrong question first, biased predictions/slopes next, sharply collapsed CIs after that, moderate SE distortion fourth, and mild tail shape last."}
- Validity (right outcome, predictors, and population)
- Linearity (average trend really follows a straight line)
- Independence of errors (observations are not clustered or repeated)
- Constant error variance (even residual spread across fitted values)
- Normality of errors (bell-shaped error distribution)
::hint Compare what breaks your point estimates and question against what affects only standard errors.
::hint Between independence and constant variance, clustering typically collapses 95% coverage far harder for the same R-squared.

=== step === concept
## A 10-line diagnostic routine in R

Now turn that priority order into code: when you fit any new `lm()`, you can run three residual checks in seconds using base R functions you already know: `resid()`, `cut()`, `tapply()`, and `quantile()` (plus one more `tapply()` line by `pool_id` to check clustering). Here is the full routine on our curved 60-day dataset.

```r
# Compact base-R residual check: mean by band, SD by band, and spread of quantiles
set.seed(101)
temp_c <- seq(18, 34, length.out = 60)
visits_curve <- round(320 + 18 * (temp_c - 26) - 1.8 * (temp_c - 26)^2 + rnorm(60, 0, 18))
fit <- lm(visits_curve ~ temp_c)

band <- cut(temp_c, breaks = c(17, 23, 29, 35), labels = c("Cool", "Mild", "Hot"))
round(tapply(resid(fit), band, mean), 1)   # Linearity: should stay near 0
#>  Cool  Mild   Hot 
#> -19.3  35.1 -21.3
round(tapply(resid(fit), band, sd), 1)     # Constant variance: should stay similar
#> Cool Mild  Hot 
#> 30.2 20.5 29.9
round(quantile(resid(fit)), 1)             # Normality: check symmetry around 0
#>    0%   25%   50%   75%  100% 
#> -81.5 -22.4   2.2  30.6  61.1
```

Look how cleanly the routine points to the real culprit: the band **means** swing dramatically (`-19.3`, `+35.1`, `-21.3`), immediately flagging broken linearity. Meanwhile, the band SDs (`30.2`, `20.5`, `29.9`) look bumpy rather than a steady one-way funnel because of the unmodeled arch; always re-check variance and normality **after** fixing any curve.

The quantiles (`-81.5`, `-22.4`, `2.2`, `30.6`, `61.1`) sit roughly symmetrically around `2.2`, with the middle half stretching from `-22.4` to `+30.6`. Whenever your data has a group column like `pool_id`, add one more line: `tapply(resid(fit), pool_id, mean)`.

=== step === tryit
## Check a new pool dataset for clustering

You receive 24 summer logs from 6 neighborhood pools (`P1` through `P6`, 4 days each). Complete the two `____` blanks below: fit a linear model predicting `visits` from `temp_c` using `lm()`, and compute the average residual for each pool using `tapply()` and `res` (with `mean`). Run the code and look at whether each pool hovers near zero or stays stuck positive or negative.

```r
# Fit the model and compute each pool's average residual
pools <- data.frame(
  pool   = rep(paste0("P", 1:6), each = 4),
  temp_c = c(20, 24, 28, 32,  21, 25, 29, 33,  19, 23, 27, 31,
             20, 25, 29, 32,  21, 24, 28, 33,  19, 23, 27, 32),
  visits = c(141, 189, 220, 259,  86, 119, 160, 202,  123, 167, 203, 247,
              86, 136, 180, 210, 138, 171, 206, 253,   83, 118, 163, 208)
)

fit <- ____
res <- resid(fit)
pool_means <- ____
round(pool_means, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*?(?:^|\\n)[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?visits[ \\t]*~[ \\t]*temp_c[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?pools|data[ \\t]*=[ \\t]*pools[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?visits[ \\t]*~[ \\t]*temp_c|(?:formula[ \\t]*=[ \\t]*)?pools\\$visits[ \\t]*~[ \\t]*pools\\$temp_c)[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?=\\n|$|;))(?:(?=[\\s\\S]*?(?:^|\\n)[ \\t]*pool_means[ \\t]*(?:<-|=)[ \\t]*(?:tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?(?:resid|residuals)[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?(?:pools\\$pool|pools[\\x5b][\\x5b][ \\t]*[\\x22\\x27]pool[\\x22\\x27][ \\t]*[\\x5d][\\x5d])[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?mean(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[ \\t]*[(][ \\t]*pools[ \\t]*,[ \\t]*tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?(?:resid|residuals)[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?pool[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?mean(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?=\\n|$|;))|(?=[\\s\\S]*?(?:^|\\n)[ \\t]*res[ \\t]*(?:<-|=)[ \\t]*(?:resid|residuals)[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*(?:#[^\\n]*)?(?=\\n|$|;))(?![\\s\\S]*(?:^|\\n)[^#\\n\"\\x27]*\\bres[ \\t]*(?:<-|=)(?![ \\t]*(?:resid|residuals)[ \\t]*[(][ \\t]*fit[ \\t]*[)][ \\t]*(?:#|\\n|$|;)))(?=[\\s\\S]*?(?:^|\\n)[ \\t]*pool_means[ \\t]*(?:<-|=)[ \\t]*(?:tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?res[ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?(?:pools\\$pool|pools[\\x5b][\\x5b][ \\t]*[\\x22\\x27]pool[\\x22\\x27][ \\t]*[\\x5d][\\x5d])[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?mean(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|with[ \\t]*[(][ \\t]*pools[ \\t]*,[ \\t]*tapply[ \\t]*[(][ \\t]*(?:X[ \\t]*=[ \\t]*)?res[ \\t]*,[ \\t]*(?:INDEX[ \\t]*=[ \\t]*)?pool[ \\t]*,[ \\t]*(?:FUN[ \\t]*=[ \\t]*)?mean(?:[ \\t]*,[ \\t]*na[.]rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?=\\n|$|;)))", "gate":true, "ok":"Clean diagnostic! Every pool stays stuck far from zero (P1 +33.1, P2 -36.8, P3 +25.4, P4 -20.8, P5 +18.2, P6 -19.0), exposing strong within-pool clustering that ordinary lm() standard errors ignore.", "no":"Check both blanks: model visits on temp_c from the pools data frame using lm(), then average res by pools$pool using tapply() and mean."}
::hint For the first blank, model visits on temp_c and pass data = pools to lm().
::hint For the second blank, call tapply() with the residuals vector res, the grouping column pools$pool, and the summary function mean.
::solution
```r
# Fit the model and compute each pool's average residual
pools <- data.frame(
  pool   = rep(paste0("P", 1:6), each = 4),
  temp_c = c(20, 24, 28, 32,  21, 25, 29, 33,  19, 23, 27, 31,
             20, 25, 29, 32,  21, 24, 28, 33,  19, 23, 27, 32),
  visits = c(141, 189, 220, 259,  86, 119, 160, 202,  123, 167, 203, 247,
              86, 136, 180, 210, 138, 171, 206, 253,   83, 118, 163, 208)
)

fit <- lm(visits ~ temp_c, data = pools)
res <- resid(fit)
pool_means <- tapply(res, pools$pool, mean)
round(pool_means, 1)
#>    P1    P2    P3    P4    P5    P6 
#>  33.1 -36.8  25.4 -20.8  18.2 -19.0
```

=== step === concept
## What to do next when a check flags trouble

Spotting the failure in priority order tells you whether to fix the model itself or only how you measure uncertainty around it:

| What you see | Primary damage | Practical next step |
|---|---|---|
| Wrong outcome or sample | Wrong question answered | Rethink the data or measure the right outcome first |
| Curve in `resid()` vs. `fitted()` | Biased slopes and edge predictions | Add a bend (such as a curved term or transform) and re-check |
| Groups stuck above or below 0 | Collapsed 95% CIs | Account for clustering (Lesson 4) |
| Funnel with a flat center | Distorted SEs; slope unbiased | Use uncertainty intervals that handle unequal variance (Lesson 4) |
| Skewed histogram, large `n` | Mild for slopes and CIs | Check for typos or outliers, then usually proceed |

Later lessons in this course cover collinear predictors (Lesson 3) and standard errors designed for funnels and clusters (Lesson 4). For now, your habit is simpler: never stop at R-squared, and fix validity and curves before worrying about tail shape.

=== step === quiz
## Put the diagnostic rule into one sentence

Fill the four blanks to complete the core diagnostic rule.

::fill-blank {"gate":true, "prompt":"A model measuring the wrong outcome fails ___; repeated rows from the same pool break ___; a curved trend in ___ vs. fitted biases predictions; and ___ errors matter least when the sample is large.", "blanks":["validity","independence","residuals","non-normal"], "bank":["validity","independence","residuals","non-normal","variance","slopes"], "ok":"You nailed the whole mental model: match each failure to its exact assumption, diagnostic plot, and impact.", "no":"Match each slot to what it describes: wrong outcome, repeated units in one pool, the leftover errors plotted against fitted values, and the bell-curve assumption."}
::hint The first two slots name the design and data-structure assumptions (rank 1 and rank 3).
::hint The third slot is actual minus predicted, and the fourth describes skewed error shapes.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., Hill, J., & Vehtari, A. (2020). [Regression and Other Stories](https://avehtari.github.io/ROS-Examples/), Chapter 11 (Assumptions, diagnostics, and model evaluation).
- R Core Team. [Fitting Linear Models (lm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html), R `stats` package documentation.
- R Core Team. [Extract Model Residuals](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/residuals.html), R `stats` package documentation.
- James, G., Witten, D., Hastie, T., & Tibshirani, R. (2021). [An Introduction to Statistical Learning](https://www.statlearning.com/), Chapter 3 (Linear Regression).

=== step === complete

You can now rank the five linear regression assumptions by real cost instead of treating them equally or trusting high R-squared alone. You know how validity and linearity break your question and predictions, how grouped data collapses 95% confidence intervals, how funnel spread distorts standard errors while keeping slopes unbiased, and why non-normal errors rarely harm slope estimates or intervals in moderate-to-large samples. You also ran a compact base-R diagnostic check with `lm()`, `resid()`, and `tapply()` to catch clustering directly in pool data.
