---
title: "Multivariate Time Series Lesson 1: Fitting a vector autoregression (VAR) to two related series"
description: "Fit a two-series vector autoregression in base R, interpret own-lag and cross-lag effects, build recursive forecasts, and benchmark MAE against AR(1)."
catalog_blurb: "Model two linked time series together and forecast both recursively"
post_type: "LESSON"
webr: true
mathjax: false
curriculum_id: "5.110.1"
course_id: "ts-multivariate"
course_title: "Multivariate Time Series"
course_lesson: "1"
course_total: "6"
course_landing: "Multivariate-Time-Series-Course.html"
course_prev: ""
course_next: "Choosing-the-Lag-Order.html"
lesson_access: "free"
target_minutes: "15"
---

=== step === cover
## Fitting a vector autoregression (VAR) to two related series

<img src="www/lesson-scenes/Vector-Autoregression-VAR.webp" alt="A tilted stack of shipping parcels linked by two curved arrows to an overflowing tray of support envelopes" class="lesson-scene-img">

A small online gear shop tracks two counts every week: **late shipments** leaving the warehouse and **support tickets** arriving in the inbox. During a rocky spring, support tickets suddenly jump from **15 to 29** in a single week. A forecast watching only past tickets completely missed the wave.

The clue was sitting in the other column. One week earlier, late shipments had spiked from **12 to 23**. Even worse, when support tickets piled up, warehouse staff got pulled off the packing dock to answer emails, pushing late shipments right back up the following week.

When two time series keep pushing on each other, predicting each one alone throws away half the story. What happens when we let both series predict each other together?

=== step === concept
## Two series with a hidden two-way loop

Look at four consecutive weeks from the shop log before doing any math. Notice how a spike in one column shows up in the *other* column one week later:

| Week | Late shipments (`delayed`) | Support tickets (`tickets`) |
| --- | --- | --- |
| 17 | 12 | 26 |
| 18 | **23** | 15 |
| 19 | 11 | **29** |
| 20 | **18** | 24 |

In week 18, `delayed` nearly doubled from 12 to 23, and the very next week `tickets` jumped from 15 to 29. Then, right after tickets climbed in week 19, `delayed` rose back up from 11 to 18 in week 20.

A single-series **AR(1)** model predicts this week's value (`t`) using only its *own* value from last week (`t - 1`). It never sees the companion series.

A **vector autoregression**, written **VAR**, gets its name because it models both series together as a pair (a vector) rather than one at a time.

It turns that into a system of equations where every series is predicted from last week's values of *all* series in the group. Here we look one week back (`t - 1`, called **lag 1**), which gives a **VAR(1)** model.

=== step === quiz
## Check: Why did the single-series forecast miss week 19?

In weeks 17 to 19, late shipments jumped from 12 to 23, and support tickets jumped from 15 to 29 the week after. Why does a single-series AR(1) model for tickets struggle with that jump?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A single-series AR(1) for tickets uses only past tickets, so week 18's jump in late shipments is invisible to it.", "no":"Think about what predictors an AR(1) model actually sees: only its own past values, not the companion series."}
- It averages all earlier tickets equally, ignoring which week came most recently.
- It only looks at past tickets, so it never sees week 18's jump in late shipments.
- It drops week 18 whenever tickets fall below 20.
::hint Compare the columns used by an AR(1) model for tickets against a VAR(1) model.

=== step === concept
## Load the 36 weeks and split train from test

Let's inspect the full 36-week log in R and set up a clean **chronological split**. We train on weeks **1 to 30** and hold out weeks **31 to 36** as unseen future weeks. Never shuffle a time series before splitting, because shuffling leaks future weeks into training.

```r
# Load 36 weekly counts and inspect the training window and handoff week
delayed <- c(
  25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23,
  24, 25, 18, 26, 12, 23, 11, 18, 18, 14, 11, 19,
  21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32
)
tickets <- c(
  31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29,
  29, 33, 44, 27, 26, 15, 29, 24, 19, 17, 22, 20,
  26, 36, 44, 41, 36, 45, 41, 46, 44, 39, 38, 45
)

train_delayed <- delayed[1:30]
train_tickets <- tickets[1:30]

c(
  d_mean = round(mean(train_delayed), 1),
  tk_mean = round(mean(train_tickets), 1),
  d_wk30 = delayed[30],
  tk_wk30 = tickets[30]
)
#>  d_mean tk_mean  d_wk30 tk_wk30
#>    22.1    27.9    34.0    45.0
```

Look closely at week 30, the final training week. Both `delayed` (`34`) and `tickets` (`45`) sit well above their 30-week averages (`22.1` and `27.9`). We will soon see how differently AR(1) and VAR(1) forecast weeks 31 to 36 from that elevated starting point.

=== step === concept
## Build the lag-1 training table

Before R can fit a VAR(1), each row must line up **this week** (`t`) beside **last week** (`t - 1`). Starting from week 1 (`delayed = 25, tickets = 31`), pairing weeks `2:30` with weeks `1:29` copies last week's values forward into this week's row:

| Training row (`week`) | `d_now` | `tk_now` | `d_lag1` | `tk_lag1` |
| --- | --- | --- | --- | --- |
| 2 | 26 | 30 | 25 | 31 |
| 3 | 24 | 21 | 26 | 30 |
| 4 | 21 | 27 | 24 | 21 |

Week 1 has no earlier week (`lag 1`) to pair with, so it enters only as a predictor for week 2 and never as a target row. That turns 30 training weeks into **29 usable rows**.

This short base R block builds `var_df` by slicing `2:30` for current values and `1:29` for lag-1 predictors:

```r
# Pair each week (2:30) with the prior week (1:29) for both series
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18, 26, 12, 23,
             11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44, 27, 26, 15,
             29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45, 41, 46, 44, 39, 38, 45)

var_df <- data.frame(
  week = 2:30,
  d_now = delayed[2:30],
  tk_now = tickets[2:30],
  d_lag1 = delayed[1:29],
  tk_lag1 = tickets[1:29]
)

head(var_df, 4)
#>   week d_now tk_now d_lag1 tk_lag1
#> 1    2    26     30     25      31
#> 2    3    24     21     26      30
#> 3    4    21     27     24      21
#> 4    5    16     23     21      27
nrow(var_df)
#> [1] 29
```

Look at row 1 (`week = 2`): `d_lag1` (`25`) and `tk_lag1` (`31`) match week 1's counts, ready to predict week 2's `d_now` (`26`) and `tk_now` (`30`), and `nrow(var_df)` confirms `29` usable training rows.

=== step === quiz
## Check: How many training rows does a lag-1 table keep?

If you start with 30 consecutive weeks of data and shift backward by 1 week, what does this R expression print?

::predict {"correct":2, "gate":true, "code":"nrow(data.frame(d_now = delayed[2:30], d_lag1 = delayed[1:29]))", "ok":"Spot on. Week 1 has no prior week to serve as lag 1, so slicing 2:30 against 1:29 leaves 29 complete rows.", "no":"Count how many integers are in 2:30 (or 1:29). Week 1 cannot be a target row because there is no week 0."}
- 30
- 29
- 28
::hint Every lag you add drops one starting row from the front of the training window.

=== step === concept
## Fit both VAR(1) equations with lm()

Now that `var_df` is ready, here is why a VAR is so approachable in base R: when every equation shares the exact same lag predictors, ordinary least squares (the method inside `lm()`) fits the whole system **one equation at a time**. We simply call `lm()` once for `d_now` and once for `tk_now`, both using `d_lag1 + tk_lag1`:

```r
# Fit both VAR(1) equations from the shared lag-1 table
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18, 26, 12, 23,
             11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44, 27, 26, 15,
             29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45, 41, 46, 44, 39, 38, 45)
var_df <- data.frame(
  d_now = delayed[2:30], tk_now = tickets[2:30],
  d_lag1 = delayed[1:29], tk_lag1 = tickets[1:29]
)

m_d_var <- lm(d_now ~ d_lag1 + tk_lag1, data = var_df)
m_tk_var <- lm(tk_now ~ d_lag1 + tk_lag1, data = var_df)

round(coef(m_d_var), 2)
#> (Intercept)      d_lag1     tk_lag1
#>        2.88        0.29        0.47
round(coef(m_tk_var), 2)
#> (Intercept)      d_lag1     tk_lag1
#>        2.28        0.73        0.35
```

For delayed shipments, the intercept is `2.88` with slopes `d_lag1 = 0.29` and `tk_lag1 = 0.47`; for tickets, the intercept is `2.28` with slopes `d_lag1 = 0.73` and `tk_lag1 = 0.35`.

All four lag slopes are positive, so a spike in either column pushes both counts up the next week, and the cross-series slopes (`0.47` and `0.73`) are even stronger than each series' own-series slopes (`0.29` and `0.35`).

In production R scripts, `vars::VAR(cbind(delayed = delayed[1:30], tickets = tickets[1:30]), p = 1, type = "const")` wraps this exact two-equation fit in one call and gives identical coefficients. Here `cbind()` joins the two vectors as named columns, `p = 1` selects one past week, and `type = "const"` includes an intercept.

=== step === concept
## Fit the two isolated AR(1) baselines

To see what changes when each series ignores its companion, fit two isolated AR(1) baselines on the same `var_df` rows (`d_now ~ d_lag1` and `tk_now ~ tk_lag1`):

```r
# Fit the two isolated single-series AR(1) baselines
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18, 26, 12, 23,
             11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44, 27, 26, 15,
             29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45, 41, 46, 44, 39, 38, 45)
var_df <- data.frame(
  d_now = delayed[2:30], tk_now = tickets[2:30],
  d_lag1 = delayed[1:29], tk_lag1 = tickets[1:29]
)

m_d_ar <- lm(d_now ~ d_lag1, data = var_df)
m_tk_ar <- lm(tk_now ~ tk_lag1, data = var_df)

round(coef(m_d_ar), 2)
#> (Intercept)      d_lag1
#>        9.27        0.59
round(coef(m_tk_ar), 2)
#> (Intercept)     tk_lag1
#>        9.47        0.67
```

Both single-series baselines give larger intercepts (`9.27` and `9.47`, vs `2.88` and `2.28` in VAR(1)) and much larger slopes on each series' own lag (`0.59` for delayed shipments and `0.67` for tickets, vs `0.29` and `0.35` in VAR(1)). Next, we put those isolated AR(1) slopes side by side with our coupled VAR(1) system in one diagram to see why.

=== step === quiz
## Check: How did own-lag slopes change from AR(1) to VAR(1)?

In isolated AR(1), the own-lag slopes were `0.59` for `delayed` and `0.67` for `tickets`. In the coupled VAR(1), those own-lag slopes became `0.29` for `delayed` and `0.35` for `tickets`. Which model gave smaller own-lag slopes?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Adding the companion series cut both own-lag slopes roughly in half, from 0.59 to 0.29 and from 0.67 to 0.35.", "no":"Compare the two pairs directly: 0.29 vs 0.59 for delayed shipments, and 0.35 vs 0.67 for tickets."}
- The isolated AR(1) models.
- The coupled VAR(1) model.
- Both models gave the exact same own-lag slopes.
::hint Compare 0.29 against 0.59, and 0.35 against 0.67.

=== step === concept
## Read own-lag persistence and cross-lag spillover

Every slope in a VAR plays one of two distinct roles. This diagram puts the two separate AR(1) models beside our coupled VAR(1) system using the exact slopes R just fitted:

<img src="www/lesson-diagrams/Vector-Autoregression-VAR/var1-feedback-loop.svg" alt="Side-by-side diagram comparing two isolated AR(1) equations with own-lag arrows (+0.59 and +0.67) against a coupled VAR(1) system with own-lag arrows (+0.29 and +0.35) and crossing spillover arrows (+0.73 and +0.47)" class="lesson-diagram">

Compare the left panel (isolated AR(1)) with the right panel (coupled VAR(1)). AR(1)'s single-series slopes (`+0.59` for `delayed` and `+0.67` for `tickets`) shrink to `+0.29` and `+0.35` once the companion series enters, because part of each series' carry-over was really an effect from the companion series.

- An **own-lag coefficient** measures **persistence**: how much of a series' own value carries over into next week. In the VAR(1), `delayed` carries `+0.29` of its own past and `tickets` carries `+0.35`.
- A **cross-lag coefficient** measures **spillover**: how strongly last week's *other* series pushes this week's count (`+0.73` from `delayed` to `tickets`, and `+0.47` from `tickets` to `delayed`).

=== step === concept
## Translate cross-lag slopes into shop units

Read the two cross-lag slopes (`+0.73` and `+0.47`) as 10-unit shifts from last week to next week, holding each outcome's own lag steady:

| Change last week (`t - 1`) | Cross-lag slope | Predicted jump next week (`t`) |
| --- | --- | --- |
| 10 extra late shipments (`delayed`) | `+0.73` | **+7.3 extra tickets** |
| 10 extra support tickets (`tickets`) | `+0.47` | **+4.7 extra late shipments** |

That second row matches the shop's packing-dock crunch: when tickets pile up, pulling staff onto email pushes late shipments up the next week.

Here both series are measured in weekly counts, so comparing `+0.73` and `+0.47` side by side is fair. Whenever two series use different units (such as dollars and delivery days), always read each slope in its own units before calling one effect larger than another.

=== step === quiz
## Check: Match each VAR(1) slope to its meaning

Recall our two fitted equations:
- `delayed` at week `t`: `2.88 + 0.29 * d_lag1 + 0.47 * tk_lag1`
- `tickets` at week `t`: `2.28 + 0.73 * d_lag1 + 0.35 * tk_lag1`

::match {"gate":true, "prompt":"Match each fitted slope to the role it describes.", "pairs":[["+0.29 on d_lag1 (delayed eq.)","Own-lag persistence in late shipments"],["+0.47 on tk_lag1 (delayed eq.)","Spillover from tickets to late shipments"],["+0.73 on d_lag1 (tickets eq.)","Spillover from late shipments to tickets"],["+0.35 on tk_lag1 (tickets eq.)","Own-lag persistence in support tickets"]], "ok":"Clean sweep. Own-lag slopes link a series to itself; cross-lag slopes link one series to the other.", "no":"Check which variable is on the left side of the equation. If the predictor matches the outcome, it is own-lag persistence; otherwise it is cross-lag spillover."}
::hint Same series on both sides means own-lag persistence. Different series means cross-lag spillover.

=== step === tryit
## Practice: Build lag columns and fit the tickets equation

Complete the starter code to create the lag-1 predictor columns from weeks `1:29`, fit `m_tk` predicting `tk_now` from both lag-1 columns using `lm()`, and print the rounded coefficients.

```r
# Fit the tickets equation using lagged delayed shipments and tickets
delayed <- c(
  25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23,
  24, 25, 18, 26, 12, 23, 11, 18, 18, 14, 11, 19,
  21, 32, 30, 34, 32, 34
)
tickets <- c(
  31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29,
  29, 33, 44, 27, 26, 15, 29, 24, 19, 17, 22, 20,
  26, 36, 44, 41, 36, 45
)

train_df <- data.frame(
  tk_now = tickets[2:30],
  d_lag1 = delayed[____],
  tk_lag1 = tickets[____]
)

m_tk <- lm(____, data = train_df)
round(coef(m_tk), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*\\btrain_df[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\btrain_df[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bm_tk[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bm_tk[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bm_tk[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btrain_df\\b[\\s\\S]*\\btrain_df[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\btrain_df[ \\t]*(?:<-|=)[ \\t]*(?:base::)?data\\.frame[ \\t]*[(](?=(?:[^()#]|#[^\\n]*(?:\\n|$))*\\btk_now[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*2[ \\t]*:[ \\t]*30[ \\t]*\\x5D[ \\t]*(?:,|[)]|$|\\n|#))(?=(?:[^()#]|#[^\\n]*(?:\\n|$))*\\bd_lag1[ \\t]*=[ \\t]*delayed[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D[ \\t]*(?:,|[)]|$|\\n|#))(?=(?:[^()#]|#[^\\n]*(?:\\n|$))*\\btk_lag1[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D[ \\t]*(?:,|[)]|$|\\n|#))[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\btk_now[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*2[ \\t]*:[ \\t]*30[ \\t]*\\x5D|\\bd_lag1[ \\t]*=[ \\t]*delayed[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D|\\btk_lag1[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\btk_now[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*2[ \\t]*:[ \\t]*30[ \\t]*\\x5D|\\bd_lag1[ \\t]*=[ \\t]*delayed[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D|\\btk_lag1[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*,[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*(?:\\btk_now[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*2[ \\t]*:[ \\t]*30[ \\t]*\\x5D|\\bd_lag1[ \\t]*=[ \\t]*delayed[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D|\\btk_lag1[ \\t]*=[ \\t]*tickets[ \\t]*\\x5B[ \\t]*1[ \\t]*:[ \\t]*29[ \\t]*\\x5D)[ \\t\\n]*(?:#[^\\n]*\\n[ \\t\\n]*)*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bm_tk[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t\\n]*(?:(?:formula[ \\t]*=[ \\t]*)?tk_now[ \\t]*~[ \\t]*(?:d_lag1[ \\t]*\\+[ \\t]*tk_lag1|tk_lag1[ \\t]*\\+[ \\t]*d_lag1|\\.)[ \\t]*,[ \\t\\n]*(?:data[ \\t]*=[ \\t]*)?train_df|data[ \\t]*=[ \\t]*train_df[ \\t]*,[ \\t\\n]*(?:formula[ \\t]*=[ \\t]*)?tk_now[ \\t]*~[ \\t]*(?:d_lag1[ \\t]*\\+[ \\t]*tk_lag1|tk_lag1[ \\t]*\\+[ \\t]*d_lag1|\\.))[ \\t\\n]*[)]|[(][ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t\\n]*(?:(?:formula[ \\t]*=[ \\t]*)?tk_now[ \\t]*~[ \\t]*(?:d_lag1[ \\t]*\\+[ \\t]*tk_lag1|tk_lag1[ \\t]*\\+[ \\t]*d_lag1|\\.)[ \\t]*,[ \\t\\n]*(?:data[ \\t]*=[ \\t]*)?train_df|data[ \\t]*=[ \\t]*train_df[ \\t]*,[ \\t\\n]*(?:formula[ \\t]*=[ \\t]*)?tk_now[ \\t]*~[ \\t]*(?:d_lag1[ \\t]*\\+[ \\t]*tk_lag1|tk_lag1[ \\t]*\\+[ \\t]*d_lag1|\\.))[ \\t\\n]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! Both lag-1 columns align weeks 1:29 against week 2:30 targets, and lm() recovers the rounded intercept 2.28 and slopes 0.73 and 0.35.", "no":"Slice both lag vectors with 1:29 to match tickets[2:30], then write tk_now ~ d_lag1 + tk_lag1 inside lm()."}
::hint Because tk_now starts at week 2 and ends at week 30, each lag-1 column must start at week 1 and end at week 29.
::hint In lm(), put the outcome (tk_now) before ~ and add both d_lag1 and tk_lag1 after ~.
::solution
```r
# Fit the tickets equation using lagged delayed shipments and tickets
delayed <- c(
  25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23,
  24, 25, 18, 26, 12, 23, 11, 18, 18, 14, 11, 19,
  21, 32, 30, 34, 32, 34
)
tickets <- c(
  31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29,
  29, 33, 44, 27, 26, 15, 29, 24, 19, 17, 22, 20,
  26, 36, 44, 41, 36, 45
)

train_df <- data.frame(
  tk_now = tickets[2:30],
  d_lag1 = delayed[1:29],
  tk_lag1 = tickets[1:29]
)

m_tk <- lm(tk_now ~ d_lag1 + tk_lag1, data = train_df)
round(coef(m_tk), 2)
```

=== step === concept
## What a VAR(2) adds to the lag table

What if effects take *two* weeks to ripple through the shop? A **VAR(2)** keeps the exact same `lm()` approach and simply adds **lag 2** (`t - 2`) columns for both series.

Starting from weeks 1 and 2 (`delayed = 25, 26` and `tickets = 31, 30`), target rows begin at week 3 because weeks 1 and 2 have no `lag 2` row to pair with:

| Training row (`week`) | `tk_now` | `d_lag1` (`t-1`) | `tk_lag1` (`t-1`) | `d_lag2` (`t-2`) | `tk_lag2` (`t-2`) |
| --- | --- | --- | --- | --- | --- |
| 3 | 21 | 26 | 30 | 25 | 31 |
| 4 | 27 | 24 | 21 | 26 | 30 |
| 5 | 23 | 21 | 27 | 24 | 21 |

That pushes target rows to `3:30`, shifts `lag 1` to `2:29`, and puts `lag 2` at `1:28`.

Going from VAR(1) to VAR(2) doubles the lag slopes per equation from **2 to 4** (5 coefficients total including the intercept) and trims usable training rows from `29` to `28`.

=== step === concept
## Comparing VAR(1) and VAR(2) on 28 rows

To check whether those extra lag-2 columns earn their keep on the tickets equation, notice one catch: adding almost any extra column nudges plain training fit slightly higher, even when the column is mostly noise.

Instead, we compare `m_v1` and `m_v2` on the exact same 28 rows (`v2_df`) using a 0-to-1 penalized fit scale, where 1.0 explains 100% of week-to-week ticket swings and each extra predictor pays a small penalty. We extract that score from `lm()` with `summary(m)$adj.r.squared`:

```r
# Compare VAR(1) and VAR(2) on the same 28 target weeks (3:30)
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18,
             26, 12, 23, 11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44,
             27, 26, 15, 29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45)
v2_df <- data.frame(
  tk_now = tickets[3:30],
  d_lag1 = delayed[2:29], tk_lag1 = tickets[2:29],
  d_lag2 = delayed[1:28], tk_lag2 = tickets[1:28]
)

m_v1 <- lm(tk_now ~ d_lag1 + tk_lag1, data = v2_df)
m_v2 <- lm(tk_now ~ d_lag1 + tk_lag1 + d_lag2 + tk_lag2, data = v2_df)

c(v2_rows = nrow(v2_df), v2_coefs = length(coef(m_v2)),
  adj_r2_v1 = round(summary(m_v1)$adj.r.squared, 3),
  adj_r2_v2 = round(summary(m_v2)$adj.r.squared, 3))
#>   v2_rows  v2_coefs adj_r2_v1 adj_r2_v2
#>    28.000     5.000     0.577     0.582
```

That penalized score, **adjusted R-squared**, barely moves, from `0.577` (about 57.7% of week-to-week ticket variation) to `0.582` (about 58.2%), a gain of just half a percentage point while costing 1 training row (`v2_rows = 28`) and 2 extra parameters (`v2_coefs = 5`).

On 30 weeks we stick with VAR(1), keeping the model compact rather than spending extra parameters for almost no gain. Choosing the lag order `p` (the number of past weeks, `p = 1, 2, ...`) systematically comes later in the course.

=== step === quiz
## Check: Fill in the VAR(2) trade-off

Complete the sentence describing a two-series VAR(2) trained on 30 weeks of data.

::fill-blank {"gate":true, "prompt":"Adding ___ columns doubles the lag slopes per equation from 2 to ___ and leaves ___ usable training rows.", "blanks":["lag 2","4","28"], "bank":["lag 2","lag 3","4","6","28","29"], "ok":"Exactly right. Each series contributes a lag-2 column, giving 4 lag slopes per equation across weeks 3 to 30 (28 rows).", "no":"Count two lag-1 columns plus two lag-2 columns, and remember weeks 1 and 2 cannot be target rows in a VAR(2)."}
::hint Target rows start at week 3 and run through week 30.

=== step === concept
## Forecast week 31 by hand first

Now that we have chosen VAR(1) over VAR(2), let's forecast the six held-out weeks 31 to 36. At the end of week 30, the shop's real counts are `delayed = 34` and `tickets = 45`.

Plug those two counts into our rounded VAR(1) equations for week 31:

- **Late shipments** (`delayed`): `2.88 + 0.29 * 34 + 0.47 * 45 = 33.89` (which rounds to `33.9`, as R will confirm when we code the loop).
- **Support tickets** (`tickets`): `2.28 + 0.73 * 34 + 0.35 * 45 = ?`

Hold off on running R for a moment and estimate that ticket forecast yourself on the next step.

=== step === quiz
## Check: Estimate the week 31 ticket forecast

At week 30, `delayed = 34` and `tickets = 45`. Using our rounded equation `2.28 + 0.73 * 34 + 0.35 * 45`, drag the slider to your estimate for week 31's predicted support tickets (any value within 1.5 passes).

::slider-guess {"gate":true, "min":20, "max":60, "step":0.5, "start":30, "answer":43.0, "tol":1.5, "label":"Predicted week 31 tickets", "unit":" tickets", "ok":"Close enough! Rounded coefficients give 42.85, and full-precision R gives 43.04 (rounded to 43.0) - both stay high because late shipments hit 34.", "no":"Estimate each piece: 0.73 times 34 is near 25, 0.35 times 45 is near 16, plus 2.28."}
::hint Try mental rounding: 0.75 times 34 is about 25.5, and 0.33 times 45 is about 15.

=== step === concept
## Step from week 31 to week 32 without mixing lags

Pretend we are standing at the end of week 30: real week 31 counts have not happened yet. In **recursive forecasting**, we feed week 31's *predicted* counts (`33.9` late shipments and `43.0` tickets) straight back in as the lag-1 inputs for week 32.

Before looping across all six weeks, `unname()` strips predictor labels so they do not tag along into printed results, and we index by position: `cd[1]` is the intercept, `cd[2]` is the `d_lag1` slope, and `cd[3]` is the `tk_lag1` slope.

```r
# Prepare unname() coefficients and step from week 31 to week 32
# Repeated setup: data and lag-1 training table
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18,
             26, 12, 23, 11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44,
             27, 26, 15, 29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45)
var_df <- data.frame(
  d_now = delayed[2:30], tk_now = tickets[2:30],
  d_lag1 = delayed[1:29], tk_lag1 = tickets[1:29]
)

# New step: strip coefficient labels with unname()
cd <- unname(coef(lm(d_now ~ d_lag1 + tk_lag1, data = var_df)))
ctk <- unname(coef(lm(tk_now ~ d_lag1 + tk_lag1, data = var_df)))

# Forecast week 31, then feed both predictions into week 32
last_d <- cd[1] + cd[2] * delayed[30] + cd[3] * tickets[30]
last_tk <- ctk[1] + ctk[2] * delayed[30] + ctk[3] * tickets[30]
next_d <- cd[1] + cd[2] * last_d + cd[3] * last_tk
next_tk <- ctk[1] + ctk[2] * last_d + ctk[3] * last_tk
round(c(wk31_d = last_d, wk31_tk = last_tk, wk32_d = next_d, wk32_tk = next_tk), 1)
#>  wk31_d wk31_tk  wk32_d wk32_tk
#>    33.9    43.0    32.9    42.3
```

From week 31 to week 32, late shipments edge down from 33.9 to 32.9 and tickets from 43.0 to 42.3, cooling only slightly because both series keep lifting each other.

Notice we compute both `next_d` and `next_tk` from the same week-31 values (`last_d` and `last_tk`). In the loop on the next step, we wait to overwrite `last_d` and `last_tk` until both updates finish; if you replaced `last_d` with `next_d` first, `next_tk` would accidentally read week 32's `delayed` (`32.9`) instead of week 31's (`33.9`).

=== step === concept
## Run the 6-week recursive forecast loop

Now we prepare `pred_d` and `pred_tk` with `numeric(6)`, which creates 6 zero-filled slots for each vector to fill inside the loop. Then we repeat the simultaneous update inside `for (h in 1:6)` (where `h` counts weeks ahead: `h = 1` for week 31 through `h = 6` for week 36), starting from week 30's observed counts (`delayed[30]` and `tickets[30]`):

```r
# Generate 6-step recursive VAR(1) forecasts for weeks 31 to 36
# Repeated setup: data, lag table, and VAR(1) slopes
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18,
             26, 12, 23, 11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44,
             27, 26, 15, 29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45)
var_df <- data.frame(d_now = delayed[2:30], tk_now = tickets[2:30],
                     d_lag1 = delayed[1:29], tk_lag1 = tickets[1:29])
cd <- unname(coef(lm(d_now ~ d_lag1 + tk_lag1, data = var_df)))
ctk <- unname(coef(lm(tk_now ~ d_lag1 + tk_lag1, data = var_df)))

# Pre-allocate 6 forecast slots and seed week 30
pred_d <- numeric(6)
pred_tk <- numeric(6)
last_d <- delayed[30]
last_tk <- tickets[30]

# Recursive 6-week loop (h = weeks ahead, 1 = week 31 to 6 = week 36)
for (h in 1:6) {
  next_d <- cd[1] + cd[2] * last_d + cd[3] * last_tk
  next_tk <- ctk[1] + ctk[2] * last_d + ctk[3] * last_tk
  pred_d[h] <- next_d
  pred_tk[h] <- next_tk
  last_d <- next_d
  last_tk <- next_tk
}

# Print rounded 6-week forecast table
data.frame(week = 31:36, pred_d = round(pred_d, 1), pred_tk = round(pred_tk, 1))
#>   week pred_d pred_tk
#> 1   31   33.9    43.0
#> 2   32   32.9    42.3
#> 3   33   32.3    41.3
#> 4   34   31.7    40.5
#> 5   35   31.1    39.7
#> 6   36   30.6    39.1
```

Over those six weeks, `delayed` cools slowly from `33.9` down to `30.6` and `tickets` from `43.0` down to `39.1`. Both stay well above their 30-week averages (`22.1` delayed and `27.9` tickets) because each series keeps lifting the other inside the loop.

=== step === widget
## Explore the 6-week recursive tickets forecast

Switch between **bar** (to read each week's predicted ticket volume) and **line** (to trace the gradual cool-down from `43.0` to `39.1`). Because both series stay elevated and keep lifting each other inside the loop, the VAR(1) forecast declines gently instead of snapping straight down to the 30-week mean of `27.9`.

::widget chart-plotter {"data":[{"x":"Wk 31","y":43.0},{"x":"Wk 32","y":42.3},{"x":"Wk 33","y":41.3},{"x":"Wk 34","y":40.5},{"x":"Wk 35","y":39.7},{"x":"Wk 36","y":39.1}], "geoms":["bar","line"], "x":"week", "y":"tickets", "code":{"bar":"ggplot(df, aes(week, tickets)) +\n  geom_col(fill = \"#1f7a55\")", "line":"ggplot(df, aes(week, tickets, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5)"}}

=== step === quiz
## Check: Where will single-series AR(1) drift by week 36?

A single-series AR(1) for tickets starts at week 30's `45` tickets too, yet ignores `delayed = 34`. Before we compare it beside VAR(1), where do you expect its 6-week recursive forecast to head?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Good instinct. Without week 30's high delayed count to hold it up, AR(1) pulls tickets steadily down toward the 30-week mean of 27.9.", "no":"Remember what AR(1) leaves out: it sees only past tickets and no boost from late shipments, so repeated steps pull toward its long-run mean."}
- Down toward the 30-week training mean (near 28 to 30 tickets).
- Completely flat at 45 tickets for all six weeks.
- Higher than VAR(1) (above 45 tickets) by week 36.
::hint Each recursive step pulls tickets closer to their long-run average, with no push from delayed shipments.

=== step === concept
## Fit AR(1) and compare ticket forecasts

A richer model has to earn its keep on **unseen future weeks**. Below we fit the single-series AR(1) baseline for `tickets` (`tk_now ~ tk_lag1`), run its 6-week recursive loop, and line up its predictions beside actual tickets and VAR(1) before checking the average weekly miss:

```r
# Fit the tickets AR(1) baseline and compare weeks 31 to 36
# Repeated setup: data and lag-1 training table
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18, 26, 12, 23,
             11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32)
tickets <- c(31, 30, 21, 27, 23, 21, 20, 24, 22, 27, 30, 29, 29, 33, 44, 27, 26, 15,
             29, 24, 19, 17, 22, 20, 26, 36, 44, 41, 36, 45, 41, 46, 44, 39, 38, 45)
var_df <- data.frame(d_now = delayed[2:30], tk_now = tickets[2:30],
                     d_lag1 = delayed[1:29], tk_lag1 = tickets[1:29])

# New step: fit tickets AR(1) and forecast 6 weeks recursively
catk <- unname(coef(lm(tk_now ~ tk_lag1, data = var_df)))
ar_tk <- numeric(6)
tk_last <- tickets[30]
for (h in 1:6) {
  ar_tk[h] <- catk[1] + catk[2] * tk_last
  tk_last <- ar_tk[h]
}

# Compare actuals, AR(1), and VAR(1) forecasts
var_tk <- c(43.0, 42.3, 41.3, 40.5, 39.7, 39.1)
data.frame(week = 31:36, actual_tk = tickets[31:36],
           ar_tk = round(ar_tk, 1), var_tk = var_tk)
#>   week actual_tk ar_tk var_tk
#> 1   31        41  39.7   43.0
#> 2   32        46  36.1   42.3
#> 3   33        44  33.7   41.3
#> 4   34        39  32.1   40.5
#> 5   35        38  31.0   39.7
#> 6   36        45  30.3   39.1
```

Watch `ar_tk` slide from `39.7` down to `30.3` toward the `27.9` training mean. Meanwhile `var_tk` stays between `43.0` and `39.1`, staying much closer to the actual `38` to `46` ticket counts.

=== step === concept
## Compare AR(1) and VAR(1) for delayed shipments

Now run the same single-series AR(1) benchmark for `delayed` (`d_now ~ d_lag1`) and line it up beside actual late shipments and VAR(1)'s forecast:

```r
# Fit the delayed shipments AR(1) baseline and compare weeks 31 to 36
# Repeated setup: data and lag-1 table for delayed shipments
delayed <- c(25, 26, 24, 21, 16, 15, 17, 26, 27, 23, 19, 23, 24, 25, 18, 26, 12, 23,
             11, 18, 18, 14, 11, 19, 21, 32, 30, 34, 32, 34, 33, 30, 33, 37, 33, 32)
d_df <- data.frame(d_now = delayed[2:30], d_lag1 = delayed[1:29])

# New step: fit delayed AR(1) and forecast 6 weeks recursively
cad <- unname(coef(lm(d_now ~ d_lag1, data = d_df)))
ar_d <- numeric(6)
d_last <- delayed[30]
for (h in 1:6) {
  ar_d[h] <- cad[1] + cad[2] * d_last
  d_last <- ar_d[h]
}

# Compare actuals, AR(1), and VAR(1) forecasts
var_d <- c(33.9, 32.9, 32.3, 31.7, 31.1, 30.6)
data.frame(week = 31:36, actual_d = delayed[31:36],
           ar_d = round(ar_d, 1), var_d = var_d)
#>   week actual_d ar_d var_d
#> 1   31       33 29.2  33.9
#> 2   32       30 26.5  32.9
#> 3   33       33 24.8  32.3
#> 4   34       37 23.8  31.7
#> 5   35       33 23.3  31.1
#> 6   36       32 22.9  30.6
```

Just like tickets, `ar_d` drops from `29.2` down to `22.9` toward the `22.1` training mean. By contrast, `var_d` stays between `33.9` and `30.6`, closely tracking the actual `30` to `37` late shipments.

=== step === concept
## Read the 6-week holdout chart

Returning to support tickets, start at the vertical dashed line after week 30, where the shaded holdout window begins. Follow the dashed amber AR(1) line sliding down to `30.3` (toward the `27.9` training mean) while the solid emerald VAR(1) line stays near `39.1`, much closer to the actual `38` to `46` ticket counts (open circles).

<img src="www/lesson-diagrams/Vector-Autoregression-VAR/holdout-forecast-comparison.svg" alt="Line chart of support tickets from week 22 to 36 comparing actual holdout counts against the AR(1) forecast falling to 30.3 and the VAR(1) forecast staying near 39.1" class="lesson-diagram">

=== step === quiz
## Check: Why did VAR(1) stay near 39.1 on the holdout chart?

Across weeks 31 to 36, the amber AR(1) line drops to `30.3` while the emerald VAR(1) line stays near `39.1`. What keeps VAR(1)'s ticket forecast closer to the actual `38` to `46` counts?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. Each recursive step feeds elevated late-shipment forecasts back into the ticket equation, keeping the forecast near actuals instead of sliding toward 27.9.", "no":"Compare which inputs each model updates inside the 6-week loop. Only VAR(1) carries late shipments forward alongside tickets."}
- It peeks at the actual held-out ticket counts from weeks 31 to 36.
- It feeds elevated late-shipment forecasts back into the ticket equation every week.
- It freezes the ticket forecast at week 30 so it cannot decline.
::hint Think about the cross-series slope from delayed shipments to tickets inside the recursive loop.

=== step === concept
## How out-of-sample MAE scores a forecast

The chart shows VAR(1) stays closer to actuals; next we put a single score on how much closer across the 6 held-out weeks (called **out-of-sample** evaluation because those weeks were never used to fit the models).

Start with week 31 using the rounded ticket forecasts (`39.7` for AR(1) and `43.0` for VAR(1)):

| Model (week 31 tickets) | Actual | Forecast | Miss ignoring sign |
| --- | --- | --- | --- |
| AR(1) | 41 | 39.7 | `abs(41 - 39.7) = 1.3` |
| VAR(1) | 41 | 43.0 | `abs(41 - 43.0) = 2.0` |

In week 31 alone, VAR(1) missed by `abs(41 - 43.0) = 2.0` tickets (while AR(1) happened to sit slightly closer at `1.3` tickets that single week). Averaging all six weekly absolute misses gives **MAE (Mean Absolute Error)**, computed with `mean(abs(actual - forecast))` so we judge performance across the entire holdout window instead of one week.

=== step === concept
## Score both models on weeks 31 to 36

Below we plug in the six held-out counts for weeks 31 to 36 (`actual_d` for `delayed`, `actual_tk` for `tickets`). Beside them sit 3-decimal forecast vectors matching the unrounded output of our VAR(1) and AR(1) loops, so display rounding does not shift the score:

```r
# Score held-out weeks 31 to 36 using Mean Absolute Error (MAE)
actual_d <- c(33, 30, 33, 37, 33, 32)
ar_d <- c(29.245, 26.452, 24.811, 23.848, 23.282, 22.949)
var_d <- c(33.891, 32.944, 32.306, 31.668, 31.104, 30.586)
actual_tk <- c(41, 46, 44, 39, 38, 45)
ar_tk <- c(39.680, 36.109, 33.711, 32.101, 31.021, 30.295)
var_tk <- c(43.044, 42.274, 41.309, 40.502, 39.750, 39.071)

round(c(
  d_ar_mae = mean(abs(actual_d - ar_d)),
  d_var_mae = mean(abs(actual_d - var_d)),
  tk_ar_mae = mean(abs(actual_tk - ar_tk)),
  tk_var_mae = mean(abs(actual_tk - var_tk))
), 2)
#>   d_ar_mae  d_var_mae  tk_ar_mae tk_var_mae
#>       7.90       2.20       8.35       2.94
```

On the 6 held-out weeks, adding the companion series cuts **support-ticket MAE** from `8.35` down to `2.94` (a drop of `5.41` tickets per week, about **65%**). It also cuts **late-shipment MAE** from `7.90` down to `2.20` (a drop of `5.70` shipments per week, roughly **72%**).

One 6-week window is encouraging evidence, not a permanent guarantee. Before trusting a model in operations, always check several forecast start weeks to confirm the cross-lag advantage holds up.

=== step === quiz
## Check: What holds true in a VAR(1) vs AR(1) benchmark?

Select every statement that is true about recursive forecasting and out-of-sample evaluation.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Recursive loops feed predictions back in as future lags, and held-out MAE checks whether cross-lag terms truly help on unseen weeks.", "no":"Look closely at two traps: single-series AR(1) never sees the companion series, and a better training-window fit alone cannot prove future forecast accuracy."}
- Feeding each step's predicted values back into next week's lags lets a VAR(1) forecast multiple steps ahead.
- A single-series AR(1) for tickets still uses week 30's jump in late shipments.
- Measuring MAE on held-out weeks 31 to 36 tests whether cross-lag terms improve unseen future accuracy.
- A higher adjusted R-squared on the training weeks automatically guarantees a VAR(1) beats AR(1) out of sample.
::hint Remember which inputs AR(1) excludes, and why we always reserve unseen holdout weeks.

=== step === tryit
## Practice: Compute out-of-sample MAE for both ticket forecasts

Using the held-out actual ticket counts and both 6-week recursive forecasts, calculate `mae_ar` and `mae_var` with `mean()` and `abs()`.

```r
# Compute out-of-sample MAE for AR(1) and VAR(1) ticket forecasts (weeks 31-36)
actual_tk <- c(41, 46, 44, 39, 38, 45)
ar_pred <- c(39.68, 36.11, 33.71, 32.10, 31.02, 30.30)
var_pred <- c(43.04, 42.27, 41.31, 40.50, 39.75, 39.07)

mae_ar <- ____
mae_var <- ____
round(c(ar = mae_ar, var = mae_var), 2)
```

::check {"regex":"^(?![\\s\\S]*(?:#>|(?:^|\\n)[ \\t]*> |____))(?![\\s\\S]*\\bmae_ar[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bmae_ar[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\bmae_var[ \\t]*(?:<-|=)(?![=])[\\s\\S]*\\bmae_var[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmae_ar[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:actual_tk[ \\t]*-[ \\t]*ar_pred|ar_pred[ \\t]*-[ \\t]*actual_tk)[ \\t]*[)][ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:actual_tk[ \\t]*-[ \\t]*ar_pred|ar_pred[ \\t]*-[ \\t]*actual_tk)[ \\t]*[)][ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmae_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:actual_tk[ \\t]*-[ \\t]*var_pred|var_pred[ \\t]*-[ \\t]*actual_tk)[ \\t]*[)][ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?abs[ \\t]*[(][ \\t]*(?:actual_tk[ \\t]*-[ \\t]*var_pred|var_pred[ \\t]*-[ \\t]*actual_tk)[ \\t]*[)][ \\t]*(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! You confirmed directly that AR(1) averages 8.35 tickets of error per week while VAR(1) cuts that to 2.94.", "no":"Wrap the difference between actual_tk and each forecast vector inside abs(), then take the mean()."}
::hint Subtract ar_pred from actual_tk inside abs(), then pass that to mean().
::hint Do the exact same pattern with var_pred for mae_var.
::solution
```r
# Compute out-of-sample MAE for AR(1) and VAR(1) ticket forecasts (weeks 31-36)
actual_tk <- c(41, 46, 44, 39, 38, 45)
ar_pred <- c(39.68, 36.11, 33.71, 32.10, 31.02, 30.30)
var_pred <- c(43.04, 42.27, 41.31, 40.50, 39.75, 39.07)

mae_ar <- mean(abs(actual_tk - ar_pred))
mae_var <- mean(abs(actual_tk - var_pred))
round(c(ar = mae_ar, var = mae_var), 2)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Hyndman, R. J., & Athanasopoulos, G. [Forecasting: Principles and Practice, 3rd ed., Section 12.3: Vector autoregressions](https://otexts.com/fpp3/VAR.html).
- Penn State Eberly College of Science. [STAT 510, Lesson 11.2: Vector Autoregressive Models](https://online.stat.psu.edu/stat510/lesson/11/11.2).
- Pfaff, B. [vars: VAR Modelling (CRAN package documentation)](https://cran.r-project.org/package=vars).
- R Core Team. [lm: Fitting Linear Models (R stats manual)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html).

=== step === complete
## Lesson complete

You can now turn two related time series into lagged training columns, fit a two-equation VAR(1) in base R with `lm()`, and read both own-lag persistence and cross-lag spillover slopes in context.

You also walked through a recursive 6-week forecast loop and verified out-of-sample MAE against single-series AR(1) benchmarks. Next, you will learn how to choose the lag order `p` systematically across candidate VAR models.
