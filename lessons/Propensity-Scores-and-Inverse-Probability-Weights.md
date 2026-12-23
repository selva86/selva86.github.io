---
title: "Causal Inference from Data Lesson 3: Propensity Scores and IPW"
description: "Estimate propensity scores in base R, compute inverse probability weights for an average treatment effect, and check covariate balance and overlap."
catalog_blurb: "Reweight observational groups with propensity scores and verify balance."
post_type: LESSON
curriculum_id: "4.130.3"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "3"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Drawing-the-Assumptions-You-Cannot-Test"
course_next: "Matching-and-What-It-Throws-Away"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Propensity Scores and IPW

<img src="www/lesson-scenes/Propensity-Scores-and-Inverse-Probability-Weights.svg" alt="Flat illustration of a balanced two-pan scale, a wooden produce basket filled with greens and fruit, and a mailed voucher card" class="lesson-scene-img">

You analyze data for Harborview Co-op, a member-owned regional grocery store. Next quarter, the board wants to decide whether to mail a $15 fresh-produce voucher to every member household. Rolling it out across all 400 households is expensive, so they need to know whether the voucher genuinely lifts produce spending by more than its cost.

Last month, marketing piloted the voucher on 212 of those 400 households and held back 188. Instead of assigning vouchers at random, marketing mostly mailed them to loyal shoppers who already spent more on produce, visited the store more often, and had larger households.

A quick raw comparison looks thrilling: voucher households spent $29.13 more on fresh produce the following month, nearly twice the $15 face value of the voucher. How much of that $29.13 jump came from the voucher itself rather than from who received it, and how can we reweight the data for a fair comparison?

=== step === concept
## Why the Raw $29.13 Gap Misleads

To test propensity scores and reweighting against a known answer, we work with a simulated copy of Harborview Co-op's 400 households. It records `voucher` (1 if mailed, 0 if not), three traits measured before the mailing (`prior_spend`, `trips`, and `hh_size`), and next month's produce total (`spend_next`).

Run the block below to inspect the group counts, group averages, raw gaps, and the first four households.

```r
# Simulate Harborview Co-op data (n = 400) and inspect raw gaps
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
# plogis(): linear score to 0-1 probability
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)

table(coop$voucher)
#> 
#>   0   1 
#> 188 212 
# . means all other columns
round(aggregate(. ~ voucher, data = coop, mean), 2)
#>   voucher prior_spend trips hh_size spend_next
#> 1       0       61.18  4.76    2.49      87.58
#> 2       1       78.73  6.00    3.01     116.71
round(mean(coop$spend_next[coop$voucher == 1]) - mean(coop$spend_next[coop$voucher == 0]), 2)
#> [1] 29.13
round(mean(coop$prior_spend[coop$voucher == 1]) - mean(coop$prior_spend[coop$voucher == 0]), 2)
#> [1] 17.55
head(coop, 4)
#>   voucher prior_spend trips hh_size spend_next
#> 1       1        77.2     5       3     118.12
#> 2       0        75.3     6       4     113.85
#> 3       0        25.3     4       3      54.77
#> 4       1       109.7     6       4     164.58
```

Voucher households averaged $116.71 next month versus $87.58 without the voucher, a $29.13 gap. They also spent $17.55 more the month *before* the voucher even existed ($78.73 versus $61.18), averaged 6.00 trips versus 4.76, and had larger households (3.01 versus 2.49). Comparing these two groups raw mixes the voucher's real effect with who marketing chose to mail.

=== step === concept
## One Score for All Three Traits

To compare similar shoppers fairly, you might first try sorting 400 households into separate buckets for every combination of `prior_spend`, `trips`, and `hh_size`. That leaves tiny cells with only a shopper or two.

Compare two households from the previous step: Household 3 ($25.30 prior spend, 4 trips, 3 people) and Household 4 ($109.70 prior spend, 6 trips, 4 people). Rather than matching on all three numbers separately, we collapse them into one score.

A **propensity score**, written `p`, is a unit's probability of receiving treatment given its observed pre-treatment traits. Because `voucher` is 0 or 1, logistic regression with `glm(..., family = binomial)` estimates `p` directly, and `fitted()` pulls out one probability per household.

```r
# Estimate propensity scores from the three pre-treatment traits
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)

ps_mod <- glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop)
ps <- fitted(ps_mod)
round(range(ps), 3)
#> [1] 0.054 0.965
round(head(data.frame(coop[, 1:4], ps = ps), 4), 3)
#>   voucher prior_spend trips hh_size    ps
#> 1       1        77.2     5       3 0.604
#> 2       0        75.3     6       4 0.723
#> 3       0        25.3     4       3 0.156
#> 4       1       109.7     6       4 0.903
```

Combined across all three traits, Household 3 ($25.30 prior spend, 4 trips, 3 people) has a 0.156 chance of getting the voucher. Household 4 ($109.70 prior spend, 6 trips, 4 people) has a 0.903 chance. Every score sits strictly between 0 and 1, ranging from 0.054 to 0.965.

Notice that `spend_next` never enters this model. Propensity scores only use traits measured *before* treatment is assigned, never the outcome.

=== step === quiz
## Check: What Goes Into the Model?

Which variables belong on the right-hand side of `glm(voucher ~ ..., family = binomial)` when estimating Harborview Co-op propensity scores?

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Right. Propensity scores only use pre-treatment confounders (prior spend, trips, and household size). Next month's spending is the outcome and must stay out of the model.", "no":"Check when each variable was measured. Include every pre-treatment trait that drives voucher assignment, and leave out any outcome measured after the voucher went out."}
- `prior_spend` (last month's produce spending)
- `spend_next` (next month's produce spending)
- `trips` (store visits last month)
- `hh_size` (number of people in the household)
::hint Ask which variables already existed on the day marketing decided who received a voucher.
::hint A post-treatment outcome cannot cause a voucher that was mailed earlier.

=== step === concept
## Upweighting the Surprising Shoppers

To compare treated and control shoppers fairly, we need each group to look like the whole co-op. The trick is to give extra copies to shoppers who landed in an *unlikely* group for their profile, and smaller weights to shoppers who landed in the expected group.

Look at four simplified shopper examples, where low-spend shoppers have a 25% chance (`p = 0.25`) of getting a voucher and high-spend shoppers have a 75% chance (`p = 0.75`):

| Shopper | Prior spend | Voucher? | Score (`p`) | Why rare or common | Copies (`w`) |
| --- | --- | --- | --- | --- | --- |
| A | $40 | Yes (1) | 0.25 | 1 in 4 low-spenders got it | `1 / 0.25 = 4.00` |
| B | $40 | No (0) | 0.25 | 3 in 4 low-spenders skipped it | `1 / (1 - 0.25) = 1 / 0.75 = 1.33` |
| C | $110 | Yes (1) | 0.75 | 3 in 4 high-spenders got it | `1 / 0.75 = 1.33` |
| D | $110 | No (0) | 0.75 | 1 in 4 high-spenders skipped it | `1 / (1 - 0.75) = 1 / 0.25 = 4.00` |

Shopper A is rare: only 1 in 4 shoppers like her received the voucher, so she stands in for 4 low-spend shoppers in the treated group. Shopper B is common (3 in 4 skipped it), so she only needs 1.33 copies.

This rule is called **inverse probability weighting (IPW)**:

- Treated units (`voucher = 1`) get weight `1 / p`.
- Control units (`voucher = 0`) get weight `1 / (1 - p)`.

Because each weight is the inverse of the probability of the treatment that unit actually received, both groups (arms) expand to resemble the entire population. That targets the full-population **average treatment effect (ATE)**, the average spending lift if every household received the voucher compared with if none did, though other weighting formulas exist for a narrower subgroup.

=== step === concept
## Building the Balanced Pseudo-Population

Put four low-spend shoppers (`p = 0.25`: 1 voucher, 3 no voucher) beside four high-spend shoppers (`p = 0.75`: 3 voucher, 1 no voucher). Multiplying each shopper by her IPW weight turns those 8 skewed shoppers into a balanced **pseudo-population** of 16 copies:

<img src="www/lesson-diagrams/Propensity-Scores-and-Inverse-Probability-Weights/pseudo-population.svg" alt="Diagram showing 8 observed co-op shoppers reweighted by inverse probability weights into 16 balanced pseudo-population copies" class="lesson-diagram">

Count the copies using exact weights (`1 / 0.25 = 4` and `1 / 0.75 = 1.333...`). In the voucher arm, `1 * 4 = 4` low-spend copies join `3 * (1 / 0.75) = 4` high-spend copies. In the no-voucher arm, `3 * (1 / 0.75) = 4` low-spend copies join `1 * 4 = 4` high-spend copies.

=== step === concept
## Checking the Mini Pseudo-Population in R

Now verify that 8-shopper mini-co-op in R. Add a true voucher lift of `$10` to every treated shopper's spending and watch `ifelse()` weights and `weighted.mean()` pull the baseline gap to zero and the treatment estimate straight to `$10`.

```r
# Verify IPW balance and ATE on an 8-shopper mini-co-op
mini <- data.frame(
  prior_spend = c(40, 40, 40, 40, 110, 110, 110, 110),
  voucher     = c(1,  0,  0,  0,  1,   1,   1,   0),
  ps          = c(0.25, 0.25, 0.25, 0.25, 0.75, 0.75, 0.75, 0.75)
)
mini$spend_next <- mini$prior_spend + 10 * mini$voucher
mini$w <- ifelse(mini$voucher == 1, 1 / mini$ps, 1 / (1 - mini$ps))
round(c(
  raw_prior_gap = mean(mini$prior_spend[mini$voucher == 1]) - mean(mini$prior_spend[mini$voucher == 0]),
  wt_prior_gap  = weighted.mean(mini$prior_spend[mini$voucher == 1], mini$w[mini$voucher == 1]) -
                  weighted.mean(mini$prior_spend[mini$voucher == 0], mini$w[mini$voucher == 0]),
  naive_ate     = mean(mini$spend_next[mini$voucher == 1]) - mean(mini$spend_next[mini$voucher == 0]),
  ipw_ate       = weighted.mean(mini$spend_next[mini$voucher == 1], mini$w[mini$voucher == 1]) -
                  weighted.mean(mini$spend_next[mini$voucher == 0], mini$w[mini$voucher == 0])
), 2)
#> raw_prior_gap  wt_prior_gap     naive_ate       ipw_ate 
#>            35             0            45            10
```

The raw $35.00 baseline gap vanishes completely, pulling the $45.00 naive gap down to the exact $10.00 voucher effect.

=== step === quiz
## Predict the Weight

Before running it, predict what this R expression prints for a shopper who did *not* receive the voucher (`voucher = 0`) with a low propensity score (`ps = 0.20`):

::predict {"correct":1, "gate":true, "code":"ps <- 0.20; voucher <- 0; ifelse(voucher == 1, 1 / ps, 1 / (1 - ps))", "ok":"Exactly right. Because voucher is 0, the shopper uses the control formula 1 / (1 - 0.20) = 1 / 0.80 = 1.25. Not getting a voucher was the common outcome for her.", "no":"Look at which branch ifelse() takes when voucher equals 0. A control unit gets weight 1 / (1 - ps), not 1 / ps."}
- `1.25`
- `5.00`
- `0.80`
::hint When voucher is 0, ifelse() skips the first formula and evaluates 1 / (1 - ps).
::hint Substitute 0.20 into 1 / (1 - 0.20), which equals 1 / 0.80.

=== step === concept
## Estimating the Full Co-op Voucher Lift

Now apply that exact same weight formula to all 400 Harborview Co-op households. Once we have `w`, we can compute the ATE in two equivalent ways in base R: subtracting the two `weighted.mean()` averages, or fitting `lm(spend_next ~ voucher, weights = w)`.

```r
# Compute IPW weights and the voucher ATE on all 400 households
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)

ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))
t_idx <- coop$voucher == 1
m1 <- weighted.mean(coop$spend_next[t_idx], w[t_idx])
m0 <- weighted.mean(coop$spend_next[!t_idx], w[!t_idx])
ate_wm <- m1 - m0
# unname() strips the "voucher" label
ate_lm <- unname(coef(lm(spend_next ~ voucher, data = coop, weights = w))["voucher"])
round(c(copies_treated = sum(w[t_idx]), copies_control = sum(w[!t_idx]),
        mean_treated = m1, mean_control = m0,
        ate_wm = ate_wm, ate_lm = ate_lm), 2)
#> copies_treated copies_control   mean_treated   mean_control         ate_wm 
#>         401.27         394.53         106.44          97.13           9.32 
#>         ate_lm 
#>           9.32 
```

Look at those two sanity checks. First, the pseudo-population sums to 401.27 treated copies and 394.53 control copies, both hovering right around the full sample size of 400.

Second, both `weighted.mean()` and weighted `lm()` return **$9.32** (weighted treated mean $106.44 minus control mean $97.13, or $9.32 before rounding). In this simulation, the true hidden voucher lift was **$9.00** (see `9 * voucher` in the code above). The naive $29.13 gap was more than triple the real lift!

=== step === tryit
## Your Turn: Compute IPW Weights and ATE

Replace the two `____` blanks inside `ifelse()` so treated households (`coop$voucher == 1`) receive weight `1 / ps` and control households receive `1 / (1 - ps)`. Run the code to confirm the estimated lift drops from $29.13 to $9.32.

```r
# Compute IPW weights and the average voucher lift
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))

# Replace the blanks with treated and control IPW formulas
w <- ifelse(coop$voucher == 1, ____, ____)

ate_ipw <- weighted.mean(coop$spend_next[coop$voucher == 1], w[coop$voucher == 1]) -
  weighted.mean(coop$spend_next[coop$voucher == 0], w[coop$voucher == 0])
round(ate_ipw, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:(?!(?:[^#\\n]*;)?[ \\t]*(?:w[ \\t]*(?:<-|=)(?![=])|ate_ipw[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw\\b))[^\\n]*\\n)*(?:(?!(?:[^#\\n]*;)?[ \\t]*ate_ipw[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bw\\b)[^#\\n]*;)?[ \\t]*w[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?ifelse[ \\t\\n]*[(][ \\t\\n]*(?:(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*1(?:\\.0+)?L?|1(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*(?:yes[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*(?:no[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*1(?:\\.0+)?L?|1(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*no[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*yes[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*0(?:\\.0+)?L?|0(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|![ \\t]*(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*(?:yes[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*(?:no[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*0(?:\\.0+)?L?|0(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|![ \\t]*(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*no[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*yes[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)]))[ \\t\\n]*[)]|[(][ \\t\\n]*(?:base::)?ifelse[ \\t\\n]*[(][ \\t\\n]*(?:(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*1(?:\\.0+)?L?|1(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*(?:yes[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*(?:no[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*1(?:\\.0+)?L?|1(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*no[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*yes[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*0(?:\\.0+)?L?|0(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|![ \\t]*(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*(?:yes[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*(?:no[ \\t\\n]*=[ \\t\\n]*)?(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])|(?:test[ \\t\\n]*=[ \\t\\n]*)?(?:(?:coop\\$)?voucher[ \\t]*==[ \\t]*0(?:\\.0+)?L?|0(?:\\.0+)?L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher|![ \\t]*(?:coop\\$)?voucher)[ \\t\\n]*,[ \\t\\n]*no[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:ps|[(][ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*,[ \\t\\n]*yes[ \\t\\n]*=[ \\t\\n]*(?:1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])|[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*/[ \\t\\n]*(?:[(][ \\t\\n]*1(?:\\.0+)?[ \\t\\n]*-[ \\t\\n]*ps[ \\t\\n]*[)])[ \\t\\n]*[)]))[ \\t\\n]*[)][ \\t\\n]*[)])(?:[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;(?!(?:[^#\\n]*;)?[ \\t]*w[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))(?:(?!(?:[^#\\n]*;)?[ \\t]*w[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))*$", "gate":true, "ok":"Nice work. Those two inverse probabilities balance the co-op sample and bring the estimated lift down from $29.13 to $9.32.", "no":"Check both branches of ifelse(). When coop$voucher == 1, use 1 / ps. For the second branch, wrap 1 - ps in parentheses: 1 / (1 - ps)."}
::hint Use 1 / ps as the first value after the comma, for households that got the voucher.
::hint For the second value (no voucher), write 1 / (1 - ps) with parentheses around 1 - ps.
::solution
```r
# Compute IPW weights and the average voucher lift
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))

# Replace the blanks with treated and control IPW formulas
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

ate_ipw <- weighted.mean(coop$spend_next[coop$voucher == 1], w[coop$voucher == 1]) -
  weighted.mean(coop$spend_next[coop$voucher == 0], w[coop$voucher == 0])
round(ate_ipw, 2)
```

=== step === concept
## Measuring Balance on One Common Scale

A weighting estimate is only credible if the pseudo-population actually balanced our baseline traits. You cannot compare raw gaps side by side because `prior_spend` is in dollars, `trips` is in visits, and `hh_size` is in people: a gap of 1 dollar is not the same size as a gap of 1 person.

Look at `prior_spend` first. Before weighting, voucher households spent $78.73 on average and control households spent $61.18, a raw gap of $17.55. Dividing by their unweighted pooled standard deviation of $19.87 (`17.55 / 19.87`) shows the gap is `0.883` standard deviations wide.

A **standardized mean difference (SMD)** applies that same ruler to every trait: `(mean_treated - mean_control) / pooled_sd`. Here `pooled_sd` is the square root of the average of the two groups' unweighted variances (`sqrt((var_treated + var_control) / 2)`), kept fixed before and after weighting so reweighting cannot shrink the yardstick.

- Good balance: `|SMD| < 0.1` (groups sit within one tenth of a standard deviation).
- Clear imbalance: `|SMD| > 0.2` (groups still differ meaningfully before or after weighting).

=== step === concept
## Checking All Three Traits in R

Now compute the raw and IPW-weighted SMD across `prior_spend`, `trips`, and `hh_size` in one table. Run the block below to confirm every trait drops well inside the `0.1` target.

```r
# Compare raw vs weighted SMD across all three confounders
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

# wt defaults to all 1s (unweighted)
smd <- function(x, tr, wt = rep(1, length(x))) {
  s_pool <- sqrt((var(x[tr == 1]) + var(x[tr == 0])) / 2)
  (weighted.mean(x[tr == 1], wt[tr == 1]) - weighted.mean(x[tr == 0], wt[tr == 0])) / s_pool
}
v <- c("prior_spend", "trips", "hh_size")
# sapply() runs smd() on each column name in v
# coop[[k]] extracts column k by name
round(data.frame(raw_smd = sapply(v, function(k) smd(coop[[k]], coop$voucher)),
                 ipw_smd = sapply(v, function(k) smd(coop[[k]], coop$voucher, w))), 3)
#>             raw_smd ipw_smd
#> prior_spend   0.883   0.051
#> trips         0.699   0.065
#> hh_size       0.426  -0.046
```

Before weighting, every confounder sat far past `0.2` (`0.883`, `0.699`, and `0.426`). After IPW, all three sit well inside the `0.1` balance target: `prior_spend` falls to `0.051`, `trips` to `0.065`, and `hh_size` to `-0.046` (the negative sign means slightly smaller weighted household size in the treated group).

=== step === quiz
## Match the Balance Diagnostic

Match each IPW diagnostic term or value to what it tells you.

::match {"gate":true, "prompt":"Pair each balance check term on the left with its meaning on the right.", "pairs":[["|SMD| = 0.05","Well balanced under the 0.1 target"],["|SMD| = 0.88","Large baseline gap between groups"],["Unweighted pooled SD","Keeps the SMD yardstick fixed before and after weighting"]], "ok":"All three matched. Dividing by the fixed unweighted pooled SD puts dollars, trips, and people on one fair scale, where values under 0.1 signal good balance.", "no":"Remember the 0.1 threshold for good balance and why the denominator stays fixed at the unweighted pooled SD."}
::hint Compare each absolute SMD value against the 0.1 target.
::hint Reweighting should change the numerator gap, not the ruler you divide by.

=== step === tryit
## Practice: Weighted SMD for Prior Spend

Fill in the two `____` blanks to compute `m0_w` with `weighted.mean()` and `smd_w` with the SMD formula, then run the block to verify `abs(smd_w) < 0.1` returns `1.000` (`TRUE`; `c()` converts logical `TRUE` to `1.000` when mixed with numbers).

```r
# Compute the weighted SMD for prior_spend
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

t_idx <- coop$voucher == 1
sd_pool <- sqrt((var(coop$prior_spend[t_idx]) + var(coop$prior_spend[!t_idx])) / 2)
m1_w <- weighted.mean(coop$prior_spend[t_idx], w[t_idx])

# Replace the blanks to compute the control mean and weighted SMD
m0_w <- ____
smd_w <- ____
c(smd = round(smd_w, 3), balanced = abs(smd_w) < 0.1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?:(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*\\n)*(?:(?!(?:[^#\\n]*;)?[ \\t]*smd_w[ \\t]*(?:<-|=)(?![=]))[^#\\n]*;)?[ \\t]*m0_w[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?weighted\\.mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:coop\\$)?prior_spend[ \\t]*\\x5B[ \\t]*(?:![ \\t]*t_idx|t_idx[ \\t]*==[ \\t]*FALSE|FALSE[ \\t]*==[ \\t]*t_idx|(?:coop\\$)?voucher[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:w[ \\t]*=[ \\t]*)?w[ \\t]*\\x5B[ \\t]*(?:![ \\t]*t_idx|t_idx[ \\t]*==[ \\t]*FALSE|FALSE[ \\t]*==[ \\t]*t_idx|(?:coop\\$)?voucher[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*TRUE)?[ \\t]*[)]|[(][ \\t]*(?:stats::)?weighted\\.mean[ \\t]*[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:coop\\$)?prior_spend[ \\t]*\\x5B[ \\t]*(?:![ \\t]*t_idx|t_idx[ \\t]*==[ \\t]*FALSE|FALSE[ \\t]*==[ \\t]*t_idx|(?:coop\\$)?voucher[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher)[ \\t]*\\x5D[ \\t]*,[ \\t]*(?:w[ \\t]*=[ \\t]*)?w[ \\t]*\\x5B[ \\t]*(?:![ \\t]*t_idx|t_idx[ \\t]*==[ \\t]*FALSE|FALSE[ \\t]*==[ \\t]*t_idx|(?:coop\\$)?voucher[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*(?:coop\\$)?voucher)[ \\t]*\\x5D(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*TRUE)?[ \\t]*[)][ \\t]*[)])(?:[ \\t]*;(?:(?!(?:[^#\\n]*;)?[ \\t]*m0_w[ \\t]*(?:<-|=)(?![=]))[^#\\n]*;)?[ \\t]*smd_w[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))(?:(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))*|(?:[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))(?:(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*\\n)*(?:(?!(?:[^#\\n]*;)?[ \\t]*m0_w[ \\t]*(?:<-|=)(?![=]))[^#\\n]*;)?[ \\t]*smd_w[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool[ \\t]*[)])|[(][ \\t]*(?:[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool|abs[ \\t]*[(][ \\t]*[(][ \\t]*m1_w[ \\t]*-[ \\t]*m0_w[ \\t]*[)][ \\t]*/[ \\t]*sd_pool[ \\t]*[)])[ \\t]*[)])(?:[ \\t]*(?:#[^\\n]*)?(?:\\n|$)|[ \\t]*;(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))(?:(?!(?:[^#\\n]*;)?[ \\t]*(?:m0_w|smd_w)[ \\t]*(?:<-|=)(?![=]))[^\\n]*(?:\\n|$))*)$", "gate":true, "ok":"Spot on. The weighted control mean is $69.21 versus $70.23 for treated shoppers, giving SMD = 0.051, well under the 0.1 balance threshold.", "no":"Mirror the m1_w line using !t_idx for control shoppers in m0_w, then compute (m1_w - m0_w) / sd_pool with parentheses around the numerator."}
::hint For m0_w, swap t_idx for !t_idx in both arguments to weighted.mean().
::hint For smd_w, subtract m0_w from m1_w inside parentheses, then divide by sd_pool.
::solution
```r
# Compute the weighted SMD for prior_spend
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

t_idx <- coop$voucher == 1
sd_pool <- sqrt((var(coop$prior_spend[t_idx]) + var(coop$prior_spend[!t_idx])) / 2)
m1_w <- weighted.mean(coop$prior_spend[t_idx], w[t_idx])

# Replace the blanks to compute the control mean and weighted SMD
m0_w <- weighted.mean(coop$prior_spend[!t_idx], w[!t_idx])
smd_w <- (m1_w - m0_w) / sd_pool
c(smd = round(smd_w, 3), balanced = abs(smd_w) < 0.1)
```

=== step === concept
## Did Everyone Have a Chance at Both Arms?

Low SMDs alone do not guarantee a trustworthy estimate. Suppose no control shoppers exist near `p = 0.95`: then nobody in the data represents what high-spend shoppers would have spent without the voucher, so reweighting cannot invent a missing comparison group.

That requirement is called **overlap** (often called **positivity**): every kind of shopper needs a non-zero chance of both getting and skipping the voucher (`0 < p < 1`). Compare Harborview Co-op's real score distribution on the left against a broken positivity violation on the right:

<img src="www/lesson-diagrams/Propensity-Scores-and-Inverse-Probability-Weights/overlap-positivity.svg" alt="Mirrored propensity-score histograms comparing Harborview Co-op overlap against a positivity violation with missing controls" class="lesson-diagram">

Harborview Co-op has both arms in every 0.1 bin across the range, which is why IPW works here. Still, notice the thin right tail: between `0.9` and `1.0`, there are 18 treated households and just **1 control household**.

=== step === concept
## Watch One Shopper Dominate the Weights

When one arm gets thin in a tail, the lone shopper there gets a huge inverse weight. Below, we inspect the four heaviest weights and test how much the estimated voucher lift moves when we remove the single heaviest row (`-231` drops row 231).

```r
# Inspect top weights and single-row sensitivity
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

top_i <- order(w, decreasing = TRUE)[1:4]
round(cbind(coop[top_i, 1:4], ps = ps[top_i], w = w[top_i]), 3)
#>     voucher prior_spend trips hh_size    ps      w
#> 231       0       109.5     7       5 0.944 17.961
#> 111       1        44.1     2       1 0.099 10.067
#> 104       0        99.9     7       4 0.887  8.861
#> 45        0        91.6     8       4 0.875  8.014
tr <- coop$voucher == 1
ate_full <- weighted.mean(coop$spend_next[tr], w[tr]) - weighted.mean(coop$spend_next[!tr], w[!tr])
# -231 drops row 231 from coop, w, and logical index tr
no231 <- coop[-231, ]
w_no231 <- w[-231]
ate_no231 <- weighted.mean(no231$spend_next[tr[-231]], w_no231[tr[-231]]) - weighted.mean(no231$spend_next[!tr[-231]], w_no231[!tr[-231]])
round(c(share_pct = 100 * w[231] / sum(w[!tr]), ate_no231 = ate_no231, swing = ate_no231 - ate_full), 2)
#> share_pct ate_no231     swing 
#>      4.55     11.36      2.05 
```

Row 231 is a single big-spending household (`$109.50`, 7 trips, 5 people, `ps = 0.944`) that did not receive a voucher. Its weight of `17.96` makes up **4.55%** of the entire control pseudo-population. Dropping row 231 alone shifts the voucher lift from $9.32 to $11.36, about a **$2.05 swing** (before rounding; $2.04 from the rounded figures).

=== step === concept
## Measuring Precision With Effective Sample Size

Uneven weights do not only let one row pull the estimate; they also reduce how many independent shoppers the sample effectively carries. Compare two tiny 4-shopper groups:

- Equal weights `c(1, 1, 1, 1)` give `(1 + 1 + 1 + 1)^2 / (1^2 + 1^2 + 1^2 + 1^2) = 16 / 4 = 4.00` effective shoppers.
- Uneven weights `c(10, 1, 1, 1)` give `13^2 / 103 = 169 / 103 = 1.64` effective shoppers because one heavy row dominates.

That ratio is the **effective sample size (ESS)** = `sum(w)^2 / sum(w^2)`, which drops sharply with uneven weights because squaring the weights inflates the denominator whenever one row dominates. Run the block below to verify the 4-shopper contrast and measure how much precision Harborview Co-op loses in each arm.

```r
# Compute ESS on a 4-shopper contrast and on Harborview Co-op weights
set.seed(437)
n <- 400
prior_spend <- round(pmin(pmax(rnorm(n, 72, 22), 20), 140), 1)
trips <- pmin(pmax(round(2 + 0.05 * prior_spend + rnorm(n, 0, 1.5)), 1), 12)
hh_size <- sample(1:5, n, replace = TRUE, prob = c(0.15, 0.30, 0.25, 0.20, 0.10))
voucher <- rbinom(n, 1, plogis(-3.8 + 0.032 * prior_spend + 0.22 * trips + 0.22 * hh_size))
spend_next <- round(14 + 0.85 * prior_spend + 2.8 * trips + 3.2 * hh_size + 9 * voucher + rnorm(n, 0, 12), 2)
coop <- data.frame(voucher, prior_spend, trips, hh_size, spend_next)
ps <- fitted(glm(voucher ~ prior_spend + trips + hh_size, family = binomial, data = coop))
w <- ifelse(coop$voucher == 1, 1 / ps, 1 / (1 - ps))

ess <- function(wt) sum(wt)^2 / sum(wt^2)
round(c(equal_4 = ess(c(1, 1, 1, 1)), skewed_4 = ess(c(10, 1, 1, 1))), 2)
#>  equal_4 skewed_4 
#>     4.00     1.64 
round(c(ess_t = ess(w[coop$voucher == 1]), ess_c = ess(w[coop$voucher == 0])), 1)
#> ess_t ess_c 
#> 158.1 119.4 
```

After weighting, Harborview Co-op's 212 treated households behave like 158.1 equal-weight shoppers, and the 188 control households behave like just 119.4.

=== step === quiz
## Estimate the Extreme Weight

Suppose marketing almost never mails vouchers to shoppers with low prior spend, leaving one treated shopper with a propensity score of `p = 0.04`. Slide to estimate her IPW weight (`1 / p`).

::slider-guess {"gate":true, "min":5, "max":50, "step":1, "start":15, "answer":25, "tol":1, "label":"IPW weight for a treated shopper with p = 0.04", "unit":" copies", "ok":"Right: 1 / 0.04 = 25 copies. A single rare shopper carrying weight 25 can dominate a small dataset and swing the entire estimate.", "no":"Divide 1 by 0.04. That tells you how many shoppers have p = 0.04 for every one who actually gets treated."}
::hint A probability of 0.04 means 4 out of 100, or 1 out of 25.
::hint Compute 1 / 0.04 by thinking how many 0.04 steps fit inside 1.

=== step === widget
## Explore Harborview Co-op Weights by Score Bin

Switch between `bar` and `line` below to inspect Harborview Co-op's **largest IPW weight** inside five propensity-score bins (`0.0-0.2` through `0.8-1.0`). Notice how weights stay modest near `0.5` and climb sharply at both tails where one arm grows scarce.

::widget chart-plotter {"data":[{"x":"0.0-0.2","y":10.07},{"x":"0.2-0.4","y":4.96},{"x":"0.4-0.6","y":2.49},{"x":"0.6-0.8","y":5.00},{"x":"0.8-1.0","y":17.96}], "geoms":["bar","line"], "x":"ps_bin", "y":"max_weight", "code":{"bar":"ggplot(df, aes(factor(ps_bin, levels = ps_bin), max_weight)) +\n  geom_col() +\n  labs(x = \"Propensity score bin\", y = \"Maximum IPW weight\")", "line":"ggplot(df, aes(factor(ps_bin, levels = ps_bin), max_weight, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"Propensity score bin\", y = \"Maximum IPW weight\")"}}

Toggle to `line` to see the U-shape clearly: `10.07` on the left tail (row 111, treated, p = 0.099), down to `2.49` near the middle, then spiking to `17.96` on the right tail (row 231, control, p = 0.944). Press Run to render the live chart with R.

=== step === quiz
## Fill in the Positivity Rule

Complete the rule connecting propensity scores, weights, and effective sample size.

::fill-blank {"gate":true, "prompt":"Weights stay small near a propensity score of ___ and grow huge near ___ or 1, shrinking the effective sample size and letting one ___ shopper swing the estimate.", "blanks":["0.5","0","extreme"], "bank":["0.5","0","extreme","0.1","2","average"], "ok":"Exactly right. At 0.5, both 1 / 0.5 and 1 / (1 - 0.5) equal 2. As scores approach 0 or 1, one arm runs out of units and extreme weights destabilize the estimate.", "no":"Think about where p and 1 - p are balanced (smallest weights) versus where one of them shrinks toward nothing."}
::hint When treated and control chances are equal, the propensity score sits halfway between 0 and 1.
::hint Division explodes whenever the denominator approaches zero, which happens when p nears 0 or 1.

=== step === concept
## Should Harborview Co-op Roll Out the Voucher?

Pull every check together into one decision table for the Harborview Co-op board:

| Estimate | Estimated lift | Largest abs. SMD | What it tells us |
| --- | --- | --- | --- |
| Naive comparison | `$29.13` | `0.883` | Misleading; mixes voucher with baseline spend |
| Full IPW (all 400 rows) | `$9.32` | `0.065` | Balanced across measured traits; ESS drops from 212 to 158.1 (treated) and 188 to 119.4 (control) |
| IPW dropping row 231 | `$11.36` | not recomputed | Sensitivity check; shows one heavy tail row shifts lift by `$2.05` (before rounding) |

Even accounting for the `$2.05` sensitivity swing from row 231, the voucher's estimated lift (`$9.32` to `$11.36`) sits well below its `$15` face value. The board should **not** roll out the `$15` voucher blindly to all 400 households based on the `$29.13` raw headline.

=== step === quiz
## Order the Full IPW Workflow

Arrange the four steps of an IPW analysis in the order you should run them.

::reorder {"gate":true, "prompt":"Drag each step into the right order, from start to finish.", "ok":"Clean workflow. You fit the propensity score model first, check overlap, build weights and check balance/extreme weights, and only then estimate the outcome difference.", "no":"Check the dependency order: you need propensity scores before weights, and you should verify overlap and balance before trusting the weighted outcome gap."}
- Fit `glm(..., family = binomial)` predicting treatment from pre-treatment confounders.
- Extract propensity scores with `fitted()` and inspect overlap across both arms.
- Compute `1 / p` and `1 / (1 - p)` weights, then check weighted SMDs, top weights, and ESS.
- Estimate the weighted outcome difference (ATE) with `weighted.mean()` or weighted `lm()`.
::hint You cannot build inverse weights before you have the probability p for each household.
::hint Treat the outcome calculation as the last step, after diagnostics check whether the weights are trustworthy.

=== step === concept
## The Assumption No Balance Table Can Check

Passing every SMD and overlap diagnostic is reassuring, yet one crucial assumption stays hidden from any diagnostic table. IPW only balances the confounders we **measured and included** in the logistic regression.

| Confounder type | Example at Harborview Co-op | Fixed by IPW? |
| --- | --- | --- |
| Measured | `prior_spend`, `trips`, `hh_size` | Yes, once balanced (abs. SMD under 0.1) |
| Unmeasured | Hidden email alert sent only to health-focused members | No, still biases the estimate |

Always state which confounders sit inside your propensity model, and remind decision-makers that an unmeasured driver can still tilt the estimate even when every visible balance check passes.

=== step === quiz
## Check: What IPW Cannot Fix

Suppose Harborview Co-op learns that a hidden loyalty-app alert (not stored in our dataset) pushed health-focused shoppers both to receive the voucher and to buy extra produce. All three measured `|SMD|` values remain below `0.1`. What happens to our IPW estimate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Weighting only balances the confounders included in the propensity model. An unmeasured confounder stays imbalanced and can still bias the voucher lift even when measured SMDs look spotless.", "no":"Remember what enters glm(voucher ~ prior_spend + trips + hh_size). Variables outside the dataset are never adjusted by the weights."}
- It stays unbiased because the propensity score automatically captures hidden traits.
- It can still be biased because IPW only balances the measured confounders inside the model.
- Increasing the largest weights near `0` and `1` corrects for the missing variable.
- Calling `weighted.mean()` adjusts for unmeasured traits in the outcome step.
::hint Did the hidden loyalty-app alert appear anywhere in the glm() formula?
::hint Balance tables can only inspect columns that actually exist in the data frame.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Rosenbaum, P. R., and Rubin, D. B. (1983). [The central role of the propensity score in observational studies for causal effects](https://doi.org/10.1093/biomet/70.1.41). *Biometrika*, 70(1), 41-55.
- Austin, P. C. (2011). [An Introduction to Propensity Score Methods for Reducing the Effects of Confounding in Observational Studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC3144483/). *Multivariate Behavioral Research*, 46(3), 399-424.
- Hernan, M. A., and Robins, J. M. (2020). [Causal Inference: What If](https://miguelhernan.org/whatifbook). Chapman and Hall/CRC.
- R Core Team. [Fitting Generalized Linear Models: stats::glm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html). R Documentation.

=== step === complete
## Lesson Complete

You collapsed three pre-treatment confounders into one propensity score with `glm(..., family = binomial)` and built inverse probability weights (`1 / p` for treated, `1 / (1 - p)` for control). On Harborview Co-op's 400 households, those weights pulled the estimated voucher lift down from a confounded $29.13 to $9.32.

You also checked whether the weights deserved trust by verifying covariate balance (`|SMD| < 0.1`), checking overlap across score bins, inspecting extreme weights and effective sample size, and recognizing the unmeasured confounding limit. Next, you can compare reweighting against methods that match similar shoppers directly and discard unmatched tails.
