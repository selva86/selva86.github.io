---
title: "Causal Inference for Decisions Lesson 1: Matching and the Propensity Score"
description: "Estimate causal effects from observational data with propensity-score matching, SMD balance checks, and matched ATT in base R."
catalog_blurb: "Match treated units to look-alikes using propensity scores in R."
post_type: "LESSON"
curriculum_id: "6.180.1"
course_id: "ds-causal-decisions"
course_title: "Causal Inference for Decisions"
course_lesson: "1"
course_total: "11"
course_landing: "R-Causal-Decisions-Course.html"
course_prev: ""
course_next: "Inverse-Probability-Weighting-and-Doubly-Robust.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "14"
---

=== step === cover
## Matching and the Propensity Score

<img src="www/lesson-scenes/Matching-and-the-Propensity-Score.webp" alt="A tilted balance scale holding a small snug insulated cottage on the higher left pan opposite a tall older drafty house with rising heat lines on the lower right pan, illustrating an uneven comparison" class="lesson-scene-img">

GreenPeak Electric offered an optional attic-insulation rebate through its mobile app. When winter heating bills arrived, homes that claimed the rebate paid about $48 less per month than homes that did not ($212 compared with $260).

The marketing team wants to advertise "$48 a month in savings." Then an analyst checks the building records and notices a catch: the rebate homes are noticeably newer and smaller than the rest of the neighborhood.

When customers choose for themselves instead of being randomly assigned, how can we tell how much the rebate actually saved?

=== step === concept
## Why a Raw Comparison Lies

Start with six fictional homes before writing any code. Three claimed the rebate and three did not:

| Home | Rebate | Age (yrs) | Size (sq ft) | Winter bill ($) |
|---|---|---|---|---|
| H1 | Yes | 10 | 1,400 | 120 |
| H2 | Yes | 14 | 1,600 | 125 |
| H3 | Yes | 34 | 2,400 | 205 |
| H4 | No | 12 | 1,500 | 145 |
| H5 | No | 34 | 2,400 | 235 |
| H6 | No | 48 | 2,900 | 280 |

The three rebate homes average $150 per month (average age 19.3 yrs, size 1,800 sq ft). The three non-rebate homes average $220 per month (average age 31.3 yrs, size 2,267 sq ft). Subtracting rebate minus non-rebate gives **-$70 per month** (here, a negative number means a lower bill, so apparent savings).

That $70 gap is misleading because of **self-selection**: customers decided on their own whether to enroll. Home age and size are **confounders**, variables that affect both who takes the rebate and how large the winter bill is. Mixing the rebate's real effect with those starting differences creates **selection bias**.

=== step === concept
## Compare Like With Like

Instead of pooling all six homes into two raw averages, pair each rebate home with the non-rebate home that looks most like it in age and size:

<img src="www/lesson-diagrams/Matching-and-the-Propensity-Score/tiny-matching.svg" alt="Six-home matching diagram pairing H1 and H2 to H4 and H3 to H5, leaving H6 unmatched, reducing the gap from -70 to -25 dollars per month" class="lesson-diagram">

- H1 (10 yrs, 1,400 sq ft, $120) pairs with H4 (12 yrs, 1,500 sq ft, $145): gap **-$25**.
- H2 (14 yrs, 1,600 sq ft, $125) also pairs with H4 (12 yrs, 1,500 sq ft, $145): gap **-$20**.
- H3 (34 yrs, 2,400 sq ft, $205) pairs with its exact twin H5 (34 yrs, 2,400 sq ft, $235): gap **-$30**.

Averaging those three pairs gives `(-25 + -20 + -30) / 3 = -$25` per month, not -$70. That workflow is **matching**: pairing each treated unit (a rebate home) with a similar untreated look-alike (a non-rebate home) before comparing outcomes (winter bills).

=== step === concept
## Three Design Choices Inside Matching

Look back at those six homes (H1 and H2 paired with H4, H3 paired with H5, and H6 left unmatched). Three design choices made that -$25 estimate fair:

- **Matching with replacement:** reusing H4 for both H1 and H2 lets each rebate home pair with its closest look-alike.
- **Leaving out unmatched outliers:** dropping the huge 48-year-old house H6 is healthy because no rebate home resembles it.
- **Average treatment effect on the treated (ATT):** averaging the H1, H2, and H3 pairs estimates the effect for homes like the ones that actually took the rebate, not giant old homes like H6.

=== step === quiz
## Quick Check: Spot the Bias

In the six-home example, the raw difference was -$70 per month, while matching gave -$25 per month. What caused most of that extra -$45 gap?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. H6 is 48 years old and 2,900 sq ft with a $280 bill and no rebate twin, so pooling it into the raw average inflated the non-rebate baseline.", "no":"Look back at the six-home table: H1 and H2 only differed from H4 by 2 years and 100 sq ft, while H6 had no look-alike among rebate homes."}
- Reusing H4 artificially shrank the savings estimate by $45.
- H6 is much older and larger with a $280 bill, dragging up the raw non-rebate average.
- Matching changed the rebate homes' actual winter bills.
::hint Compare the average age and size of H1, H2, and H3 (19.3 yrs, 1,800 sq ft) with H4, H5, and H6 (31.3 yrs, 2,267 sq ft).
::hint Dropping H6 from the comparison only happens when you pair each rebate home with its closest look-alike.

=== step === concept
## Meet the Simulated Utility Cohort

Now scale up from six homes to 800 simulated GreenPeak Electric homes. Simulating gives us an answer key: the true rebate effect is built in at **-$25 per month** ($25 lower winter bills).

Each row tracks four columns:

- `home_age`: age in years.
- `sqft_k`: floor area in thousands of square feet, so `1.84` means 1,840 sq ft.
- `rebate`: `1` if the home claimed the rebate, `0` if not (we call non-rebate homes the **control** group).
- `bill`: winter heating bill in dollars per month.

To generate realistic inputs, `set.seed(42)` locks the random draws so everyone gets the exact same 800 homes, `rnorm()` draws random values around a mean and standard deviation, and `pmax()` (floor) and `pmin()` (ceiling) clip extreme draws to sensible house bounds.

```r
# Generate age and size for 800 simulated homes
set.seed(42) # keep random draws repeatable
n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))         # clip age to 3-58 yrs
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2) # clip size to 900-3,500 sq ft
head(data.frame(home_age = home_age, sqft_k = sqft_k), 4)
#>   home_age sqft_k
#> 1       44   2.34
#> 2       21   2.36
#> 3       32   2.11
#> 4       36   1.90
```

Those first four homes stay fixed when we add rebate enrollment and bills next: row 1 is 44 years old and 2,340 sq ft, and row 3 is 32 years old and 2,110 sq ft.

=== step === concept
## How Self-Selection Enters the Data

Next, we turn `home_age` and `sqft_k` into enrollment decisions and winter bills. First, `z_age` and `z_sqft` measure how many standard deviations above or below the average each home sits.

Then two functions run in order inside the `rebate` line:

- `plogis(...)` turns the linear score `-0.2 - 0.75 * z_age - 0.65 * z_sqft` into an enrollment probability between `0` and `1`.
- `rbinom(n, 1, ...)` flips a weighted `0` or `1` coin for each home at that probability.

Finally, `bill` starts at `110`, adds age and size costs, subtracts `25 * rebate` (our built-in -$25/mo answer key), and adds random winter bill variation via `rnorm(n, 0, 18)`.

```r
# Simulate 800 homes with self-selection into an optional insulation rebate
set.seed(42)
n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))        # clip age to 3-58 yrs
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2) # clip size to 900-3,500 sq ft
z_age    <- (home_age - 28) / 12                               # standardized age
z_sqft   <- (sqft_k - 2.0) / 0.5                               # standardized size
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * z_age - 0.65 * z_sqft))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)

head(homes, 4)
#>   home_age sqft_k rebate  bill
#> 1       44   2.34      0 299.0
#> 2       21   2.36      0 249.0
#> 3       32   2.11      1 206.5
#> 4       36   1.90      0 224.2
```

Row 1 is a 44-year-old, 2,340 sq ft control home (`rebate = 0`) paying $299.0, while row 3 is a 32-year-old, 2,110 sq ft rebate home (`rebate = 1`) paying $206.5. Because `z_age` and `z_sqft` carry negative weights inside `plogis()`, newer and smaller homes enroll more often.

=== step === quiz
## Quick Check: Self-Selection Direction

In this simulation, enrollment probability uses `plogis(-0.2 - 0.75 * z_age - 0.65 * z_sqft)`. Which type of home gets a **higher** enrollment probability?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Newer, smaller homes have negative z_age and z_sqft, so multiplying by -0.75 and -0.65 adds positive points inside plogis() and raises enrollment probability.", "no":"Plug in the signs: a negative z-score times a negative weight turns positive, raising the score inside plogis()."}
- Older, larger homes (positive `z_age` and `z_sqft`).
- Newer, smaller homes (negative `z_age` and `z_sqft`).
- Every home gets the same probability regardless of age or size.
::hint A newer or smaller home sits below the average, so its `z_age` and `z_sqft` are negative.
::hint Multiplying two negative numbers produces a positive number inside `plogis()`.

=== step === concept
## Measure the Naive Imbalance

Before fitting any model, compare group counts, average traits, and average winter bills in the simulated cohort. In `sum(homes$rebate == 1)`, the test `== 1` returns `TRUE` or `FALSE` for every home, and `sum()` counts each `TRUE` as 1 and each `FALSE` as 0.

```r
# Rebuild the cohort and inspect group counts, starting traits, and raw bill gap
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
z_age    <- (home_age - 28) / 12
z_sqft   <- (sqft_k - 2.0) / 0.5
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * z_age - 0.65 * z_sqft))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)

c(rebate_n = sum(homes$rebate == 1), control_n = sum(homes$rebate == 0))
#>  rebate_n control_n 
#>       359       441 
round(c(
  age_rebate   = mean(homes$home_age[homes$rebate == 1]),
  age_control  = mean(homes$home_age[homes$rebate == 0]),
  sqft_rebate  = mean(homes$sqft_k[homes$rebate == 1]),
  sqft_control = mean(homes$sqft_k[homes$rebate == 0]),
  bill_rebate  = mean(homes$bill[homes$rebate == 1]),
  bill_control = mean(homes$bill[homes$rebate == 0]),
  naive_diff   = mean(homes$bill[homes$rebate == 1]) - mean(homes$bill[homes$rebate == 0])
), 2)
#>   age_rebate  age_control  sqft_rebate sqft_control  bill_rebate bill_control 
#>        24.24        30.08         1.84         2.13       212.19       260.10 
#>   naive_diff 
#>       -47.91 
```

The simulation produces `359` rebate homes and `441` control homes. Rebate homes average `24.24` years old and `1,840` sq ft, compared with `30.08` years and `2,130` sq ft for control homes. Their raw bill gap is **-$47.91** (`$212.19` minus `$260.10`), nearly double the true -$25 effect.

=== step === concept
## Why Matching on Many Columns Breaks Down

::prose-only this step builds intuition for why exact multi-column matching runs out of twins before introducing the propensity score

To strip out the selection bias inside that -$47.91 raw gap, we want to match each rebate home to a similar control home in our 800-home cohort, just like we did with H1 to H6.

With only `home_age` and `sqft_k`, finding a close twin in 800 homes still sounds manageable. Even if you only add ten yes-or-no traits (such as metal roof, heat pump, smart thermostat, double-pane windows, finished attic, and five neighborhood indicators), you get `2^10 = 1,024` combinations, more buckets than our entire 800-home dataset. Exact twins vanish fast.

=== step === concept
## One Score Balances Multiple Columns

::prose-only this step explains the propensity score and its balancing property with a concrete 20-home count example

Instead of matching across 1,024 separate buckets, a **propensity score** compresses all observed pre-treatment characteristics (everything measured before the winter bill arrives) into one number between 0 and 1: the predicted probability that a home enrolls in the rebate.

Imagine 10 older-smaller homes and 10 younger-larger homes that all share a 40% enrollment probability. Roughly 4 of each type enroll, and 6 of each type do not.

Both the rebate group (4 vs 4) and the control group (6 vs 6) end up with the exact same 50/50 mix. That is the **balancing property** of the propensity score: at any shared enrollment probability, older/younger and bigger/smaller homes appear at the same rate in both groups on average, keeping all underlying columns lined up together.

=== step === quiz
## Quick Check: What a Propensity Score Measures

Fill in the blanks to lock in what a propensity score summarizes.

::fill-blank {"gate":true, "prompt":"A propensity score is a home's predicted ___ of taking the rebate given its observed ___, allowing us to balance many columns using a single number.", "blanks":["probability","characteristics"], "bank":["probability","characteristics","winter bill","group counts","future savings"], "ok":"Spot on. The propensity score models treatment assignment from pre-treatment characteristics, never from the outcome.", "no":"Remember what a propensity score predicts: enrollment status from features measured before the bill arrives."}
::hint It always lies between 0 and 1 because it describes how likely enrollment is.
::hint Never put the outcome (winter bill) inside the propensity score model.

=== step === concept
## Estimate Propensity Scores in R

Because the propensity score is a probability between 0 and 1, logistic regression fits it naturally with `glm(..., family = binomial)`. Put `rebate` on the left of `~` and the pre-treatment confounders (`home_age + sqft_k`) on the right.

Leave `bill` out of this model: matching on the outcome would erase the very savings you want to measure, because pairing must rely only on who tends to enroll, never on how the winter bill turned out. Calling `predict(..., type = "response")` turns the model's log-odds into probabilities.

```r
# Estimate each home's propensity score (never include the outcome bill)
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)

ps_fit   <- glm(rebate ~ home_age + sqft_k, data = homes, family = binomial)
homes$ps <- predict(ps_fit, type = "response")
round(head(homes, 4), 3)
#>   home_age sqft_k rebate  bill    ps
#> 1       44   2.34      0 299.0 0.178
#> 2       21   2.36      0 249.0 0.403
#> 3       32   2.11      1 206.5 0.351
#> 4       36   1.90      0 224.2 0.369
round(rbind(
  rebate  = range(homes$ps[homes$rebate == 1]),
  control = range(homes$ps[homes$rebate == 0])
), 2)
#>         [,1] [,2]
#> rebate  0.09 0.90
#> control 0.04 0.86
```

Look at row 3 and row 4: home 3 took the rebate (`ps = 0.351`) and home 4 did not (`ps = 0.369`). Their scores sit just `0.018` apart, and the two groups overlap widely across almost the full range (`0.09` to `0.90` versus `0.04` to `0.86`), so almost every rebate home has control neighbors with nearby scores.

=== step === quiz
## Predict: Probabilities vs Log-Odds

What does `predict(ps_fit, type = "response")` return compared with leaving `type` out?

::predict {"correct":1, "gate":true, "code":"range(predict(ps_fit, type = \"response\"))", "ok":"Correct. Setting type = \"response\" converts log-odds into enrollment probabilities guaranteed to stay between 0 and 1.", "no":"By default, predict() on a binomial glm returns raw log-odds (which can be negative or larger than 1). Adding type = \"response\" maps them onto the 0 to 1 probability scale."}
- Probabilities between 0 and 1 (here, 0.04 to 0.90).
- Raw log-odds, which can be negative or larger than 1.
- Binary 0 and 1 group labels predicted for each home.
::hint In R's binomial glm(), the default `type = "link"` stays on the log-odds scale.
::hint Propensity scores must be probabilities between 0 and 1.

=== step === tryit
## Try It: Estimate Propensity Scores

Complete the two blanks below to fit `ps_fit` with `glm()` (using `home_age` and `sqft_k` inside `homes`, with `family = binomial`) and extract enrollment probabilities into `ps` with `predict()`.

```r
# Fit a logistic model for rebate using home_age and sqft_k, then predict probabilities
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)

ps_fit <- ____
ps     <- ____
round(range(ps), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ps_fit[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ps_fit[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ps[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ps[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ps[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bps_fit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ps_fit[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ps_fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?glm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?)|(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*homes|(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?))[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?glm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?)|(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*homes|(?:formula[ \\t]*=[ \\t]*)?rebate[ \\t]*~[ \\t]*(?:home_age[ \\t]*\\+[ \\t]*sqft_k|sqft_k[ \\t]*\\+[ \\t]*home_age)[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:link[ \\t]*=[ \\t]*[\"']logit[\"']|[\"']logit[\"'])?[ \\t]*[)])?))[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ps[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit|(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes|newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes|newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit)[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit|(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes|newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"']|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit[ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes|newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit|type[ \\t]*=[ \\t]*[\"']response[\"'][ \\t]*,[ \\t]*newdata[ \\t]*=[ \\t]*homes[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?ps_fit)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work! You fit a binomial logistic model on the two confounders (leaving bill out) and extracted probabilities from 0.04 to 0.90.", "no":"Check both blanks: fit rebate ~ home_age + sqft_k with data = homes and family = binomial (do not include bill), then call predict(ps_fit, type = \"response\")."}
::hint Use `glm(rebate ~ home_age + sqft_k, data = homes, family = binomial)` for the first blank.
::hint For the second blank, call `predict(ps_fit, type = "response")`.
::solution
```r
# Fit a logistic model for rebate using home_age and sqft_k, then predict probabilities
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)

ps_fit <- glm(rebate ~ home_age + sqft_k, data = homes, family = binomial)
ps     <- predict(ps_fit, type = "response")
round(range(ps), 2)
#> [1] 0.04 0.90
```

=== step === concept
## How 1:1 Nearest-Neighbor Matching Works

Now we turn those propensity scores into pairs using **1:1 nearest-neighbor matching** (with replacement). First, `which()` saves the row positions of rebate homes in `trt` and control homes in `ctrl`.

To match one rebate home, compute the score gap from that home to every control home. Trace that lookup on the first four homes from earlier, where `ctrl = c(1, 2, 4)` and rebate home row `3` has `ps[3] = 0.351`, using `dists <- abs(ps[ctrl] - ps[3])`:

| Position in `ctrl` | Row in `homes` | Control `ps` | `dists` (gap from `0.351`) |
|---|---|---|---|
| 1 | 1 | 0.178 | 0.173 |
| 2 | 2 | 0.403 | 0.052 |
| 3 | 4 | 0.369 | 0.018 |

The smallest gap sits at position `3`, so `which.min(dists)` returns `3`, not row `4`. Wrapping it in `ctrl[which.min(dists)]` reads `ctrl[3]` and maps that match back to row `4` (`ps = 0.369`).

Allowing replacement lets a strong control twin be reused when two rebate homes have similar scores, so row order does not decide who claims a popular control. On exact propensity-score ties, `which.min()` picks the first matching row.

=== step === concept
## Match All 359 Rebate Homes in R

Now wrap that single-home lookup in a `for` loop across all 359 rebate homes. Here `matched_ctrl <- integer(length(trt))` creates one integer slot (starting at 0) per rebate home, `seq_along(trt)` loops `i` from `1` to `length(trt)`, and `trt[i]` picks each rebate home's row in `homes`:

```r
# Match each rebate home to the closest no-rebate home by propensity score
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
homes    <- data.frame(home_age = home_age, sqft_k = sqft_k, rebate = rebate, bill = bill)
ps       <- predict(glm(rebate ~ home_age + sqft_k, data = homes, family = binomial), type = "response")

trt          <- which(homes$rebate == 1)
ctrl         <- which(homes$rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) {
  dists <- abs(ps[ctrl] - ps[trt[i]])
  matched_ctrl[i] <- ctrl[which.min(dists)]
}
c(treated_pairs = length(trt), unique_controls = length(unique(matched_ctrl)),
  mean_ps_gap = round(mean(abs(ps[trt] - ps[matched_ctrl])), 4),
  max_ps_gap = round(max(abs(ps[trt] - ps[matched_ctrl])), 4))
#>   treated_pairs unique_controls     mean_ps_gap      max_ps_gap 
#>        359.0000        188.0000          0.0024          0.0424 
```

All 359 rebate homes pair up with 188 distinct control homes (out of 441). The average score gap is tiny (`0.0024`), and even the single worst pair is only `0.0424` apart because the two groups have good overlap (also called common support).

=== step === quiz
## Quick Check: Row-Index Mapping

In the matching loop, why do we write `ctrl[which.min(dists)]` instead of bare `which.min(dists)`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Spot on. which.min(dists) returns the position inside ctrl, so ctrl[...] maps that position back to the matching row number in homes.", "no":"Look back at the 3-row trace: which.min(dists) returned position 3 inside ctrl, while the matched control home actually sat in row 4 of homes."}
- `which.min(dists)` returns the position inside `ctrl`, so `ctrl[...]` maps it back to the row number in `homes`.
- Bare `which.min(dists)` returns the smallest distance value instead of a position.
- `ctrl[...]` sorts the propensity scores from lowest to highest before matching.
::hint In the trace where `ctrl = c(1, 2, 4)`, the closest score sat at position `3` of `ctrl`.
::hint You need the row number inside `homes` (`4`), not the position inside `ctrl` (`3`).

=== step === concept
## Put Every Covariate on One Scale: SMD

Matching on the propensity score is a means to an end: our real check is whether every **covariate** (each pre-treatment column, here `home_age` and `sqft_k`) actually lined up between the two groups.

Before matching, rebate homes are 5.84 years younger (gap -5.84 yrs; 24.24 vs 30.08 yrs) and 0.29 thousand sq ft smaller (gap -0.29 k sq ft; 1.84 vs 2.13 k sq ft) than control homes.

Those two gaps look 20 times apart only because years and thousands of sq ft are different units. Dividing each gap by its column's spread puts both on one unit-free scale:

| Covariate | Raw gap (rebate minus control) | Pooled SD | SMD |
|---|---|---|---|
| `home_age` | -5.84 yrs | 11.07 yrs | -0.527 |
| `sqft_k` | -0.29 k sq ft | 0.48 k sq ft | -0.603 |

Note: Table SMDs come from unrounded values (`-5.837 / 11.072 = -0.527` and `-0.287 / 0.476 = -0.603`).

Let `a` hold the treated values and `b` hold the control values. Here `var()` computes variance (the squared standard deviation), and `sqrt((var(a) + var(b)) / 2)` is the **pooled standard deviation**, blending the spread of both groups. The **Standardized Mean Difference (SMD)** is `(mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)`.

With treated values in `a`, a negative SMD means the rebate group sits lower. A common rule of thumb says balance looks good when every covariate's absolute SMD (`|SMD|`) sits **below 0.10**.

=== step === concept
## Check Balance Before and After Matching

Now define `smd()` in base R and compare every covariate plus the propensity score before and after matching:

<img src="www/lesson-diagrams/Matching-and-the-Propensity-Score/smd-balance.svg" alt="Covariate balance Love plot showing absolute standardized mean differences dropping from 0.527, 0.603, and 0.815 before matching to 0.008, 0.014, and 0.003 after matching, well below the 0.10 balance target" class="lesson-diagram">

```r
# Check Standardized Mean Difference (SMD) before and after matching
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
ps       <- predict(glm(rebate ~ home_age + sqft_k, family = binomial), type = "response")
trt <- which(rebate == 1); ctrl <- which(rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) matched_ctrl[i] <- ctrl[which.min(abs(ps[ctrl] - ps[trt[i]]))]

smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)
round(data.frame(
  before = c(age = smd(home_age[trt], home_age[ctrl]),
             sqft = smd(sqft_k[trt], sqft_k[ctrl]),
             ps = smd(ps[trt], ps[ctrl])),
  after  = c(age = smd(home_age[trt], home_age[matched_ctrl]),
             sqft = smd(sqft_k[trt], sqft_k[matched_ctrl]),
             ps = smd(ps[trt], ps[matched_ctrl]))
), 3)
#>      before  after
#> age  -0.527  0.008
#> sqft -0.603 -0.014
#> ps    0.815  0.003
```

The table keeps each sign: negative for `home_age` and `sqft_k` (younger, smaller rebate homes), positive for `ps` at `0.815` (higher enrollment probability), and `-0.014` for `sqft_k` after matching. The chart plots absolute magnitudes `|SMD|` against the `0.10` target.

Every imbalance collapsed: `home_age` moved from `-0.527` to `0.008`, `sqft_k` moved from `-0.603` to `-0.014`, and `ps` moved from `0.815` to `0.003`.

=== step === quiz
## Estimate the Size of an Imbalance

Suppose rebate homes average `1.8` thousand sq ft, non-rebate homes average `2.1` thousand sq ft, and the pooled standard deviation `sqrt((var(a) + var(b)) / 2)` is `0.5`. Slide to the magnitude `|SMD|`.

::slider-guess {"gate":true, "min":0, "max":1.2, "step":0.05, "start":0.2, "answer":0.6, "tol":0.05, "label":"Absolute Standardized Mean Difference (|SMD|)", "unit":"", "ok":"Right on! |1.8 - 2.1| / 0.5 = 0.60, six times larger than the 0.10 balance target.", "no":"Subtract the two averages (1.8 and 2.1), drop the minus sign, and divide by the pooled SD of 0.5."}
::hint The numerator is `|1.8 - 2.1| = 0.3`.
::hint Now divide `0.3` by `0.5`.

=== step === widget
## Explore Overlap Before and After Matching

Numbers like SMD summarize balance, but plotting both groups side by side lets you see their overlap directly.

Toggle this separate 600-unit demo simulation between **Before matching** and **After matching**. Watch the mirrored propensity-score histograms line up as the SMD drops from `0.75` to `0.01` (or run the short base-R example inside the widget to see the same effect in code).

::widget matching-overlap {}

=== step === concept
## Compute the Matched ATT

Once balance checks pass (`|SMD| < 0.10`), you can finally look at the winter bills. Subtract each matched non-rebate bill from its paired rebate bill and average across all 359 pairs to get the matched **average treatment effect on the treated (ATT)**.

```r
# Compare true effect, naive difference, and matched ATT
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
ps       <- predict(glm(rebate ~ home_age + sqft_k, family = binomial), type = "response")
trt <- which(rebate == 1); ctrl <- which(rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) matched_ctrl[i] <- ctrl[which.min(abs(ps[ctrl] - ps[trt[i]]))]

naive <- mean(bill[trt]) - mean(bill[ctrl])
att   <- mean(bill[trt] - bill[matched_ctrl])
round(c(true_effect = -25, naive = naive, matched_att = att), 2)
#> true_effect       naive matched_att 
#>      -25.00      -47.91      -23.42 
```

The raw gap claimed **-$47.91** per month, almost twice the truth. Matching brings the estimate straight back to **-$23.42**, right next to the built-in **-$25.00** effect.

In real-world R projects outside the browser, packages like `MatchIt` automate the matching and balance check in three lines (note: shown for reference only, not runnable here):

```r-static
# Illustrative only (MatchIt is not installed in interactive R)
library(MatchIt)
m <- matchit(rebate ~ home_age + sqft_k, data = homes, method = "nearest", replace = TRUE)
summary(m)
```

=== step === tryit
## Try It: Verify Balance and Compute ATT

Fill both blanks using `smd()` and `mean()` with `trt` and `matched_ctrl` (not the unmatched `ctrl` indices) to compute the after-matching SMD for `home_age` and the matched ATT for `bill`.

```r
# Compute the after-matching SMD for home_age and the matched ATT for bill
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
ps       <- predict(glm(rebate ~ home_age + sqft_k, family = binomial), type = "response")
trt <- which(rebate == 1); ctrl <- which(rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) matched_ctrl[i] <- ctrl[which.min(abs(ps[ctrl] - ps[trt[i]]))]
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

smd_age_after <- ____
att           <- ____
round(c(smd_age_after = smd_age_after, att = att), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*smd_age_after[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*smd_age_after[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*att[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*smd_age_after[ \\t]*(?:<-|=)[ \\t]*(?:smd[ \\t]*[(][ \\t]*(?:(?:a[ \\t]*=[ \\t]*)?home_age\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:b[ \\t]*=[ \\t]*)?home_age\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D|b[ \\t]*=[ \\t]*home_age\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*,[ \\t]*a[ \\t]*=[ \\t]*home_age\\x5B[ \\t]*trt[ \\t]*\\x5D)[ \\t]*[)]|[(][ \\t]*(?:smd[ \\t]*[(][ \\t]*(?:(?:a[ \\t]*=[ \\t]*)?home_age\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:b[ \\t]*=[ \\t]*)?home_age\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D|b[ \\t]*=[ \\t]*home_age\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*,[ \\t]*a[ \\t]*=[ \\t]*home_age\\x5B[ \\t]*trt[ \\t]*\\x5D)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*att[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*-[ \\t]*bill\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*[)])|[(][ \\t]*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*-[ \\t]*bill\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*trt[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*bill\\x5B[ \\t]*matched_ctrl[ \\t]*\\x5D[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done! Balance on home_age is 0.008 (far below 0.10) and the matched ATT is -23.425, right near the true -25 effect.", "no":"Put treated indices first and use matched_ctrl for both lines: smd(home_age[trt], home_age[matched_ctrl]) and mean(bill[trt] - bill[matched_ctrl])."}
::hint For `smd_age_after`, pass treated first: `smd(home_age[trt], home_age[matched_ctrl])`.
::hint For `att`, subtract `bill[matched_ctrl]` from `bill[trt]` inside `mean()`.
::solution
```r
# Compute the after-matching SMD for home_age and the matched ATT for bill
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
rebate   <- rbinom(n, 1, plogis(-0.2 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5))
bill     <- round(110 + 1.8 * home_age + 45 * sqft_k - 25 * rebate + rnorm(n, 0, 18), 1)
ps       <- predict(glm(rebate ~ home_age + sqft_k, family = binomial), type = "response")
trt <- which(rebate == 1); ctrl <- which(rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) matched_ctrl[i] <- ctrl[which.min(abs(ps[ctrl] - ps[trt[i]]))]
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

smd_age_after <- smd(home_age[trt], home_age[matched_ctrl])
att           <- mean(bill[trt] - bill[matched_ctrl])
round(c(smd_age_after = smd_age_after, att = att), 3)
#> smd_age_after           att 
#>         0.008       -23.425 
```

=== step === concept
## What Matching Cannot Fix

Even after matching brings the estimate back to -$23.42, propensity-score matching has one hard limit: it can balance **only the confounders you actually measured**.

Suppose a second simulation adds an unrecorded trait, `sealed` windows (`1` = tight modern seals, `0` = drafty single-pane), that encourages sign-up and cuts winter bills by $50. Because GreenPeak Electric never recorded it, `glm()` cannot see it.

```r
# Add an unrecorded confounder (sealed windows) that drives signup and bills
set.seed(42); n <- 800
home_age <- round(pmin(pmax(rnorm(n, 28, 12), 3), 58))
sqft_k   <- round(pmin(pmax(rnorm(n, 2.0, 0.5), 0.9), 3.5), 2)
sealed   <- rbinom(n, 1, 0.5)
p_signup <- plogis(-0.9 - 0.75 * (home_age - 28) / 12 - 0.65 * (sqft_k - 2.0) / 0.5 + 1.6 * sealed)
rebate   <- rbinom(n, 1, p_signup)
bill     <- round(135 + 1.8 * home_age + 45 * sqft_k - 50 * sealed - 25 * rebate + rnorm(n, 0, 18), 1)
ps       <- predict(glm(rebate ~ home_age + sqft_k, family = binomial), type = "response")
trt <- which(rebate == 1); ctrl <- which(rebate == 0)
matched_ctrl <- integer(length(trt))
for (i in seq_along(trt)) matched_ctrl[i] <- ctrl[which.min(abs(ps[ctrl] - ps[trt[i]]))]
smd <- function(a, b) (mean(a) - mean(b)) / sqrt((var(a) + var(b)) / 2)

round(c(smd_age = smd(home_age[trt], home_age[matched_ctrl]),
        smd_sqft = smd(sqft_k[trt], sqft_k[matched_ctrl]),
        smd_sealed = smd(sealed[trt], sealed[matched_ctrl]),
        att = mean(bill[trt] - bill[matched_ctrl]), true_eff = -25), 3)
#>    smd_age   smd_sqft smd_sealed        att   true_eff 
#>      0.047     -0.057      0.644    -39.064    -25.000 
```

Both observed SMDs look completely healthy (`0.047` and `-0.057`, both under `0.10`). Yet behind the scenes, `smd_sealed` sits at **0.644**, and the matched ATT reports **-$39.064** instead of **-$25.000**. Always ask what confounders might be missing from your dataset before calling a matched estimate causal.

=== step === quiz
## Quick Check: What Matching Supports

Select every statement that is **true** about propensity-score matching.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Matching balances observed confounders (checked via SMD) across one summary score, but it cannot remove hidden confounders and must never include the outcome inside the propensity model.", "no":"Careful: matching only balances variables you actually put in the model, and the outcome bill must stay out of glm()."}
- One propensity score can balance several observed confounders at once.
- Passing |SMD| below 0.10 on observed columns proves no unmeasured confounders exist.
- Adding the outcome bill to the glm() formula breaks the matching design.
- Matching with replacement forces you to ignore every covariate balance check.
::hint Remember the `sealed` windows demo: `smd_age` and `smd_sqft` were both below `0.10`, yet ATT was still biased.
::hint Check both statements about how the propensity score is built and what it balances.

=== step === quiz
## Put the Matching Workflow in Order

Arrange the five steps of propensity-score matching from first to last.

::reorder {"gate":true, "prompt":"Order the steps from start to finish:", "ok":"Exactly right. Measure confounders, model enrollment, match look-alikes, verify balance, and only then compare outcomes.", "no":"Think about order: you cannot check balance before matching, and you should not look at the matched outcome gap before confirming balance."}
- Choose pre-treatment confounders (never the outcome).
- Estimate each unit's propensity score with `glm(..., family = binomial)` and `predict(..., type = "response")`.
- Pair each treated unit with its closest untreated look-alike by propensity score.
- Check covariate balance with SMD (`|SMD| < 0.10`).
- Compute the matched ATT across the paired outcomes.
::hint The outcome column is only used in the very last step.
::hint Balance checks happen after pairing and before reporting the treatment effect.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Rosenbaum, P. R., and Rubin, D. B. (1983). [The central role of the propensity score in observational studies for causal effects](https://doi.org/10.1093/biomet/70.1.41). *Biometrika*, 70(1), 41-55.
- Stuart, E. A. (2010). [Matching Methods for Causal Inference: A Review and a Look Forward](https://pmc.ncbi.nlm.nih.gov/articles/PMC2943670/). *Statistical Science*, 25(1), 1-21.
- Ho, D. E., Imai, K., King, G., and Stuart, E. A. (2011). [MatchIt: Nonparametric Preprocessing for Parametric Causal Inference](https://www.jstatsoft.org/article/view/v042i08). *Journal of Statistical Software*, 42(8), 1-28.
- Hernan, M. A., and Robins, J. M. (2024). [Causal Inference: What If](https://miguelhernan.org/whatifbook). Chapman and Hall/CRC.

=== step === complete
## You Can Match Like With Like

You can now spot self-selection bias in observational data, compress multiple pre-treatment confounders into one propensity score with `glm(..., family = binomial)`, pair treated units with closest untreated look-alikes in base R, check covariate balance with SMD (`|SMD| < 0.10`), and compute the matched ATT while staying alert for unmeasured confounders.

In the next lesson, you will keep every unit in the sample instead of leaving unmatched control homes out by using inverse probability weighting and doubly robust estimators.
