---
title: "Meta-Analysis and Defensible Reporting Lesson 3: Heterogeneity (I-Squared) and Meta-Regression"
description: "Compute Q, I-squared, tau, and 95% prediction intervals in base R, then fit a weighted meta-regression with exact unscaled SEs and avoid the ecological fallacy."
post_type: "LESSON"
curriculum_id: "4.160.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-reporting"
course_title: "Meta-Analysis and Defensible Reporting"
course_lesson: "3"
course_total: "10"
course_landing: "Meta-Analysis-and-Defensible-Reporting-Course.html"
course_prev: "Fixed-or-Random-Effects-Meta-Analysis.html"
course_next: "Reading-a-Forest-Plot-and-a-Funnel-Plot.html"
target_minutes: "12"
catalog_blurb: "Measure study spread beyond I-squared and explain it with meta-regression."
---

=== step === cover
## Heterogeneity (I-Squared) and Meta-Regression

<img src="www/lesson-scenes/Heterogeneity-and-What-Explains-It.svg" alt="Two identical smart thermostats on a split wall plaque: mild climate panel saves about 3 percent while cold winter panel saves about 19 percent" class="lesson-scene-img">

Twelve cities ran randomized trials giving households a free smart thermostat to cut winter heating bills. When a regional energy office pooled all twelve trials, the combined headline estimate showed roughly **10% average savings**.

Yet city directors pushed back right away. A mild coastal pilot cut heating use by just over **3%**, while a frigid northern pilot cut it by about **19%** - nearly six times more. One pooled average hides whether savings stay modest everywhere or vary wildly across climates.

How do you measure how much those twelve city results truly disagree, and test whether one feature of each city explains the gap?

=== step === concept
## Meet the Twelve Thermostat Trials

Here are the twelve city trial summaries. Each row reports the estimated percent drop in winter heating use (`yi`), its standard error in percentage points (se, pp), and that city's average number of winter weeks below freezing (`cold_weeks`).

| City | `cold_weeks` | Savings `yi` (%) | `se` (pp) |
|---|---|---|---|
| Bayport | 2 | 3.4 | 1.5 |
| Oakdale | 3 | 5.8 | 1.9 |
| Millbrook | 4 | 3.9 | 1.0 |
| Riverton | 5 | 8.6 | 1.6 |
| Brookside | 6 | 6.1 | 1.1 |
| Ashford | 7 | 10.4 | 1.2 |
| Hillcrest | 9 | 8.5 | 0.9 |
| Cedarburg | 10 | 13.8 | 1.0 |
| Ironwood | 11 | 10.9 | 1.4 |
| Northgate | 13 | 16.5 | 0.9 |
| Pinehurst | 14 | 13.9 | 1.8 |
| Frosthaven | 16 | 19.1 | 1.1 |

Start by recalling Cochran's `Q` test from Lesson 2 using fixed-effect weights `w = 1 / se^2`. In `pchisq()`, setting `lower.tail = FALSE` returns the upper-tail probability: the chance of seeing a `Q` this large or larger if every city truly shared the exact same effect.

```r
# Compute the fixed-effect pooled mean, Cochran's Q, and its p-value
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
p_Q <- pchisq(Q, df = k - 1, lower.tail = FALSE)
round(c(mu_fe = mu_fe, Q = Q, df = k - 1), 2)
#>  mu_fe      Q     df 
#>  10.63 214.41  11.00
signif(p_Q, 3)
#> [1] 7.53e-40
```

The fixed-effect average is **10.63%** heating savings. With `k = 12` cities, `df = 11`, yet `Q = 214.41` produces a p-value of `7.53e-40` - astronomically tiny. Chance noise alone cannot explain why these twelve cities sit so far apart.

=== step === quiz
## What Does Q = 214 Tell Us?

If all twelve cities truly shared one identical thermostat effect, `Q` would follow a chi-square distribution with mean `df = k - 1`.

::predict {"correct":2, "gate":true, "code":"expected_Q <- k - 1  # 11\nQ                    # 214.41", "ok":"Exactly right. Q sits nearly 20 times higher than the 11 expected from sampling noise alone, so true city-to-city effects differ strongly.", "no":"Compare observed Q = 214.41 against the 11 expected if every city shared one true effect."}
- Random sampling noise easily explains a gap this size.
- True thermostat savings almost certainly differ across the twelve cities.
- The fixed-effect mean of 10.63% applies safely to every individual city.
::hint A chi-square distribution with df = 11 has an expected value of 11.
::hint When Q is far bigger than df, observed spread exceeds what within-city standard errors can create.

=== step === concept
## From Q to I-Squared

Q = 214.41 proves cities disagree beyond chance, yet Q alone does not tell us what share of total observed variation sits above chance noise. Try a tiny 4-city toy example first. With `k = 4` cities, random noise alone contributes about `k - 1 = 3` to `Q`.

- If `Q = 12`, the excess above noise is `12 - 3 = 9`. As a share of total `Q`, that is `9 / 12 = 0.75`, or **75%**.
- If `Q = 2`, the raw difference `2 - 3 = -1` is negative. Clamping at `0` prevents reporting a nonsensical negative percentage, so the share is **0%**.

That clamped excess proportion is **I-squared** (`I2`):

`I2 = max(0, (Q - (k - 1)) / Q) * 100`

Think of `I2` as the percentage of total observed variation across study estimates that comes from real differences rather than chance noise. Analysts often mention rough benchmarks (25% low, 50% moderate, 75% or more high), though those labels come with a major catch you will see next.

```r
# Compute I-squared for the twelve smart-thermostat trials
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
I2 <- max(0, (Q - (k - 1)) / Q) * 100
c(I2_pct = round(I2, 1))
#> I2_pct 
#>   94.9
```

Here `I2 = 94.9%`. Nearly 95% of the observed variability across these twelve city estimates sits above what within-city sampling error alone can explain.

=== step === quiz
## Quick Check: Compute I-Squared

Suppose another energy agency pools **5 city trials** (`df = 4`) and gets **Q = 20**. What is its `I2` percentage?

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":50, "answer":80, "tol":3, "label":"I2 percentage", "unit":"%", "ok":"Nice work. (20 - 4) / 20 = 16 / 20 = 0.80, so I2 = 80%.", "no":"Subtract expected noise (df = 4) from Q = 20, divide by Q = 20, and multiply by 100."}
::hint Start with the excess Q above chance: 20 minus 4.
::hint Divide that excess by total Q (20) to get a percentage.

=== step === concept
## The I-Squared Trap

It is tempting to read `I2 = 94.9%` as "effects differ wildly." That can be a mistake, because `I2` is a **proportion**, not an absolute spread.

Imagine three separate sets of 12 trials where the true between-city standard deviation is identical in all three: **tau = 2.0 pp** (percentage points of heating savings). Only the trial sample sizes change, shrinking each city's standard error `se`:

- **Small pilots (se = 2.0 pp):** noise variance `se^2 = 4.00` equals true variance `tau^2 = 4.00`. Expected `Q = 22`, so **I2 = 50.0%**.
- **Medium trials (se = 0.5 pp):** noise variance drops to `se^2 = 0.25`. Expected `Q = 187`, so **I2 = 94.1%**.
- **Large trials (se = 0.2 pp):** noise variance collapses to `se^2 = 0.04`. Expected `Q = 1,111`, so **I2 = 99.0%**, even though true city-to-city spread never moved by a single decimal!

Watch the emerald true-variance slice crowd out the amber noise slice as se shrinks from 2.0 to 0.2 pp while tau stays fixed at 2.0 pp.

<img src="www/lesson-diagrams/Heterogeneity-and-What-Explains-It/i2-inflation.svg" alt="Three 100 percent stacked bars showing I-squared jumping from 50.0 percent to 94.1 percent to 99.0 percent as se shrinks from 2.0 to 0.5 to 0.2 while tau stays fixed at 2.0 percentage points" class="lesson-diagram">

=== step === concept
## Why Shrinking se Inflates Q

When every trial shares the same `se`, each city's total observed variance is `se^2 + tau^2`, which is `(1 + tau^2 / se^2)` times the noise variance `se^2`. Because noise alone contributes `k - 1 = 11` to `Q`, expected `Q` scales up from `11` by that exact factor: `exp_Q = (k - 1) * (1 + tau^2 / se^2)`.

```r
# Show how shrinking se drives I-squared toward 100% at fixed tau = 2.0 pp
k <- 12
tau <- 2.0
se_grid <- c(2.0, 0.5, 0.2)
exp_Q <- (k - 1) * (1 + tau^2 / se_grid^2)
i2_pct <- (exp_Q - (k - 1)) / exp_Q * 100
data.frame(se = se_grid, expected_Q = exp_Q, I2_pct = round(i2_pct, 1))
#>    se expected_Q I2_pct
#> 1 2.0         22   50.0
#> 2 0.5        187   94.1
#> 3 0.2       1111   99.0
```

Read those three rows as `se` shrinks while `tau` stays fixed at `2.0 pp`:

- At `se = 2.0`, `tau^2 / se^2 = 1`, so `expected_Q = 11 * 2 = 22` and **I2_pct = 50.0%**.
- At `se = 0.5`, `tau^2 / se^2 = 16`, so `expected_Q = 11 * 17 = 187` and **I2_pct = 94.1%**.
- At `se = 0.2`, `tau^2 / se^2 = 100`, so `expected_Q = 11 * 101 = 1111` and **I2_pct = 99.0%**.

When studies are very large, even a trivial real difference (say `tau = 0.3` pp) can push `I2` past `90%`. Never report `I2` alone.

=== step === concept
## Measuring True Spread with tau

To measure how far true city effects actually sit from one another, return to `tau2` from Lesson 2's DerSimonian-Laird estimator:

- Scaling factor: `C = sum(w) - sum(w^2) / sum(w)`
- Between-study variance: `tau2 = max(0, (Q - (k - 1)) / C)`

Because `tau2` is in **squared** percentage points, taking its square root gives **tau = sqrt(tau2)** - the estimated standard deviation of true city effects, directly in plain **percentage points** of heating savings.

```r
# Compute tau2, tau, and the random-effects pooled estimate with its 95% CI
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
C <- sum(w) - sum(w^2) / sum(w)
tau2 <- max(0, (Q - (k - 1)) / C)
tau <- sqrt(tau2)
w_re <- 1 / (se^2 + tau2)
mu_re <- sum(w_re * yi) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))
round(c(tau2 = tau2, tau = tau, mu_re = mu_re, ci_lo = mu_re - 1.96 * se_re, ci_hi = mu_re + 1.96 * se_re), 2)
#>  tau2   tau mu_re ci_lo ci_hi 
#> 25.85  5.08 10.11  7.14 13.08
```

Read those five numbers on the heating-bill scale:

- `tau2 = 25.85` is the squared between-city variance; taking `sqrt()` gives **tau = 5.08 percentage points** of real city-to-city spread (roughly half as big as the mean itself!).
- The random-effects average is **mu_re = 10.11%**, with a 95% confidence interval from **7.14% to 13.08%**.

=== step === quiz
## Spotting True Claims About I-Squared and tau

Select **every** statement below that is statistically true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. I-squared rises whenever study standard errors shrink at a fixed tau, while tau stays directly on the original effect-size scale.", "no":"Remember: I-squared is a proportion (true spread vs total spread), whereas tau is the absolute between-study standard deviation in the same units as yi."}
- Making every study sample 10 times larger raises I-squared even if true spread (tau) stays unchanged.
- An I-squared of 94.9% means city effects differ by about 94.9 percentage points from each other.
- tau has the exact same units as the study effect size yi (here, percentage points of heating savings).
- Doubling each city's sample size cuts true between-city spread (tau) in half.
::hint Check whether each quantity measures a unitless percentage share or an absolute spread in percentage points.
::hint Study sample size shrinks sampling error (se), not the underlying real differences between cities.

=== step === concept
## Confidence Interval vs Prediction Interval

Look back at that 95% confidence interval: **7.14% to 13.08%**. If a 13th city installs free smart thermostats next winter, should its director expect savings inside `7%` to `13%`?

No. That CI only brackets uncertainty in the **average** effect across cities. A **95% prediction interval (PI)** asks a harder, practical question: where might a *single new city's true effect* plausibly land?

To answer that, combine uncertainty in the estimated mean (`se_re^2`) with real city-to-city spread around that mean (`tau2`) to get total predictive variance `tau2 + se_re^2`, take its square root `sqrt(tau2 + se_re^2)`, and multiply by a `t` critical value via `qt(0.975, df = k - 2)` (2.5% in each tail).

That `t` multiplier is slightly wider than `1.96` because estimating both the average effect and `tau2` from only `k = 12` cities costs 2 degrees of freedom.

```r
# Compare the 95% confidence interval (mean) with the 95% prediction interval (new city)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
C <- sum(w) - sum(w^2) / sum(w)
tau2 <- max(0, (Q - (k - 1)) / C)
w_re <- 1 / (se^2 + tau2)
mu_re <- sum(w_re * yi) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))
t_crit <- qt(0.975, df = k - 2)
pi_hw <- t_crit * sqrt(tau2 + se_re^2)
round(c(t_crit = t_crit, ci_lo = mu_re - 1.96 * se_re, ci_hi = mu_re + 1.96 * se_re, pi_lo = mu_re - pi_hw, pi_hi = mu_re + pi_hw), 2)
#> t_crit  ci_lo  ci_hi  pi_lo  pi_hi 
#>   2.23   7.14  13.08  -1.71  21.93
```

| Interval | Question answered | Spread term | Multiplier | 12-city result |
|---|---|---|---|---|
| 95% CI | Where does the pooled average sit? | `se_re` | `1.96` | `7.14%` to `13.08%` |
| 95% PI | Where could a new city's true effect land? | `sqrt(tau2 + se_re^2)` | `t_crit = 2.23` (`df = 10`) | `-1.71%` to `21.93%` |

The prediction interval is nearly **four times wider** than the confidence interval and even crosses zero (`-1.71%`). Rolling out this rebate blindly to a new city could deliver a huge win or no savings at all.

=== step === tryit
## Practice: Compute I-Squared and the 95% PI

Fill in the two `____` blanks below to compute `I2` (clamped at 0, scaled to 0 - 100%) and `pi_hw` (the half-width of the 95% prediction interval using `qt()` with `df = k - 2`).

```r
# Compute I2 and the 95% prediction interval half-width for the 12 cities
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
C <- sum(w) - sum(w^2) / sum(w)
tau2 <- max(0, (Q - (k - 1)) / C)
w_re <- 1 / (se^2 + tau2)
mu_re <- sum(w_re * yi) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))

I2 <- ____
pi_hw <- ____

round(c(I2 = I2, pi_lo = mu_re - pi_hw, pi_hi = mu_re + pi_hw), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(I2|pi_hw)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*I2[ \\t]*(?:<-|=)[ \\t]*(?=[^#\\n;]*(?:\\*[ \\t]*100(?:\\.0*)?\\b|\\b100(?:\\.0*)?[ \\t]*\\*))(?!(?:[^#\\n;]*\\b100(?:\\.0*)?\\b){2})(?:(?:base::)?(?:unname|as\\.numeric)[(][ \\t]*(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:base::)?p?max[(][ \\t]*(?:0(?:\\.0*)?[ \\t]*,[ \\t]*(?:(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q[ \\t]*[)]|[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q)(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?|100(?:\\.0*)?[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0*)?|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q))|(?:(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q[ \\t]*[)]|[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q)(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?|100(?:\\.0*)?[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0*)?|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q))[ \\t]*,[ \\t]*0(?:\\.0*)?)[ \\t]*[)](?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?[ \\t]*[)]|(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:base::)?p?max[(][ \\t]*(?:0(?:\\.0*)?[ \\t]*,[ \\t]*(?:(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q[ \\t]*[)]|[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q)(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?|100(?:\\.0*)?[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0*)?|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q))|(?:(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q[ \\t]*[)]|[(][ \\t]*Q[ \\t]*-[ \\t]*(?:(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)|k[ \\t]*\\+[ \\t]*1)[ \\t]*[)][ \\t]*/[ \\t]*Q)(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?|100(?:\\.0*)?[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)][ \\t]*\\*[ \\t]*100(?:\\.0*)?|[(][ \\t]*1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q)[ \\t]*[)]|1[ \\t]*-[ \\t]*(?:[(][ \\t]*(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q[ \\t]*[)]|(?:[(][ \\t]*k[ \\t]*-[ \\t]*1[ \\t]*[)]|11)[ \\t]*/[ \\t]*Q))[ \\t]*,[ \\t]*0(?:\\.0*)?)[ \\t]*[)](?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pi_hw[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?qt[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.975[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)|df[ \\t]*=[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.975)[ \\t]*[)][ \\t]*\\*[ \\t]*(?:(?:base::)?sqrt[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)]|[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:(?:base::)?sqrt[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)]|[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*\\*[ \\t]*(?:stats::)?qt[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.975[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)|df[ \\t]*=[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.975)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?qt[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.975[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)|df[ \\t]*=[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.975)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?qt[(][ \\t]*(?:(?:p[ \\t]*=[ \\t]*)?0?\\.975[ \\t]*,[ \\t]*(?:df[ \\t]*=[ \\t]*)?(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)|df[ \\t]*=[ \\t]*(?:[(][ \\t]*(?:k[ \\t]*-[ \\t]*2|10)[ \\t]*[)]|k[ \\t]*-[ \\t]*2|10)[ \\t]*,[ \\t]*p[ \\t]*=[ \\t]*0?\\.975)[ \\t]*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)pi_hw[ \\t]*(?:<-|=)[ \\t]*(?:\\2[ \\t]*\\*[ \\t]*(?:(?:base::)?sqrt[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)]|[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))|(?:(?:base::)?sqrt[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)]|[(][ \\t]*(?:(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau)[ \\t]*\\+[ \\t]*(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)|(?:se_re[ \\t]*\\^[ \\t]*2|se_re[ \\t]*\\*[ \\t]*se_re)[ \\t]*\\+[ \\t]*(?:tau2|tau[ \\t]*\\^[ \\t]*2|tau[ \\t]*\\*[ \\t]*tau))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))[ \\t]*\\*[ \\t]*\\2)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Great job. You got I2 = 94.87% and a 95% prediction interval from -1.71% to 21.93%.","no":"Clamp the excess Q ratio at 0 and multiply by 100 for I2. For pi_hw, multiply qt(0.975, df = k - 2) by sqrt(tau2 + se_re^2)."}
::hint Clamp the excess ratio at 0 with max(0, ...) and multiply by 100 once.
::hint Remember to square se_re inside sqrt(tau2 + se_re^2) and use df = k - 2 inside qt(0.975, ...).
::solution
```r
# Compute I2 and the 95% prediction interval half-width for the 12 cities
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
mu_fe <- sum(w * yi) / sum(w)
Q <- sum(w * (yi - mu_fe)^2)
C <- sum(w) - sum(w^2) / sum(w)
tau2 <- max(0, (Q - (k - 1)) / C)
w_re <- 1 / (se^2 + tau2)
mu_re <- sum(w_re * yi) / sum(w_re)
se_re <- sqrt(1 / sum(w_re))

I2 <- max(0, (Q - (k - 1)) / Q) * 100
pi_hw <- qt(0.975, df = k - 2) * sqrt(tau2 + se_re^2)

round(c(I2 = I2, pi_lo = mu_re - pi_hw, pi_hi = mu_re + pi_hw), 2)
#>    I2 pi_lo pi_hi 
#> 94.87 -1.71 21.93
```

=== step === widget
## Explore the Pattern Across Twelve Cities

A prediction interval from `-1.71%` to `21.93%` means one flat average is too blunt to guide every city. Toggle between **point** and **bar** below to inspect whether each city's winter length (`cold_weeks`) lines up with its heating savings (`yi`, labeled `saving_pct` below).

::widget chart-plotter {"data":[{"x":2,"y":3.4},{"x":3,"y":5.8},{"x":4,"y":3.9},{"x":5,"y":8.6},{"x":6,"y":6.1},{"x":7,"y":10.4},{"x":9,"y":8.5},{"x":10,"y":13.8},{"x":11,"y":10.9},{"x":13,"y":16.5},{"x":14,"y":13.9},{"x":16,"y":19.1}],"geoms":["point","bar"],"x":"cold_weeks","y":"saving_pct"}

The scatter preview prints the simple unweighted correlation (`r = 0.93`), giving tiny noisy pilots the exact same vote as precise trials. Next, you will fit a weighted meta-regression that accounts for each city's `se`.

=== step === concept
## Fitting the Meta-Regression Line

A **meta-regression** is weighted linear regression where each row is one study, the outcome is `yi`, and the predictor is a study-level feature called a **moderator** (here `cold_weeks`).

First, fit the line with fixed-effect weights `w = 1 / se^2` because we do not yet know the leftover variance `tau2_res` around the tilted line. Calling `resid(fe_fit)` extracts each city's vertical distance from that line, so `QE = sum(w * resid(fe_fit)^2)` plays the exact same role `Q` played around the flat mean.

```r
# Fit fixed-effect weighted regression to measure residual QE
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
p_qe <- pchisq(q_e, df = k - 2, lower.tail = FALSE)
c(QE = round(q_e, 2), df = k - 2, p_QE = round(p_qe, 4))
#>     QE     df   p_QE 
#> 24.670 10.000  0.006
```

Adding `cold_weeks` drops heterogeneity from `Q = 214.41` down to **QE = 24.67**, and fitting a slope plus an intercept uses 2 parameters so `df = k - 2 = 10`. Because QE = 24.67 still exceeds df = 10 (p_QE = 0.006, well below 0.05), the remaining scatter around the line is larger than sampling noise alone.

=== step === quiz
## Quick Check: Reading Residual QE

After adding `cold_weeks` as a moderator, residual heterogeneity drops from `Q = 214.41` to `QE = 24.67` on `df = 10` (`p_QE = 0.006`). What does that tell us?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. QE dropped dramatically from 214.41 to 24.67, yet sitting well above df = 10 (p_QE = 0.006) shows genuine city-to-city scatter still remains.", "no":"Check both facts: QE fell sharply relative to Q = 214.41, and p_QE = 0.006 is still well below 0.05 for df = 10."}
- Winter length explained every trace of real difference between cities, leaving only chance noise.
- Winter length cut heterogeneity sharply, yet significant residual scatter still remains beyond sampling noise.
- The slope for cold_weeks is not statistically meaningful because QE is smaller than Q.
::hint Compare QE = 24.67 against expected chance noise df = 10, and check whether p_QE = 0.006 sits below 0.05.
::hint A huge drop from 214.41 to 24.67 shows the moderator mattered, while p_QE < 0.05 says leftover true variation still exists.

=== step === concept
## Leverage and Residual Variance tau2_res

To convert `QE` into leftover between-city variance (`tau2_res`), rewrite Lesson 2's scaling factor `C` so its leverage structure is plain to see:

`C = sum(w) - sum(w^2) / sum(w) = sum(w * (1 - w / sum(w)))`

For a fitted line, `hatvalues(fe_fit)` returns each city's **leverage** (`h`), measuring its share of pull on the line: outer cities like Bayport at 2 weeks (`h = 0.20`) or Frosthaven at 16 weeks (`h = 0.38`) pull the tilted line harder than central Hillcrest at 9 weeks (`h = 0.14`).

Discounting each weight by `(1 - h)` gives the residual scaling constant `c_res = sum(w * (1 - h))`, and dividing excess `QE` by it yields:

`tau2_res = max(0, (q_e - (k - 2)) / c_res)`

```r
# Compute leverage scaling constant c_res and leftover variance tau2_res
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
h <- hatvalues(fe_fit)
c_res <- sum(w * (1 - h))
tau2_res <- max(0, (q_e - (k - 2)) / c_res)
round(c(c_res = c_res, tau2_res = tau2_res, tau_res = sqrt(tau2_res)), 2)
#>    c_res tau2_res  tau_res 
#>     7.10     2.07     1.44
```

With `c_res = 7.10`, leftover between-city variance drops from `25.85` down to **tau2_res = 2.07**. Taking its square root shrinks real city-to-city spread `tau` from **5.08 pp** down to **1.44 pp**.

=== step === concept
## Variance Explained: R-Squared vs Residual I2

In the thermostat trials, true between-city variance `tau2` fell from `25.85` down to `2.07`. That leaves `2.07 / 25.85 = 8.0%` of the original true variance still unexplained, so **92.0%** of it vanished once `cold_weeks` entered the model.

That share is meta-regression **R2**:

`R2 = max(0, 1 - tau2_res / tau2) * 100`

Here `max(0, ...)` clamps negative values to `0%` if a weak moderator nudges `tau2_res` slightly above `tau2`. You can also compute residual **I2_res** using the same `I2` formula with `QE` and `df = k - 2`: `I2_res = max(0, (q_e - (k - 2)) / q_e) * 100`.

```r
# Compute variance explained (R2) and residual I2
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
Q <- sum(w * (yi - sum(w * yi) / sum(w))^2)
tau2 <- max(0, (Q - (k - 1)) / (sum(w) - sum(w^2) / sum(w)))
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
c_res <- sum(w * (1 - hatvalues(fe_fit)))
tau2_res <- max(0, (q_e - (k - 2)) / c_res)
r2_pct <- max(0, 1 - tau2_res / tau2) * 100
i2_res <- max(0, (q_e - (k - 2)) / q_e) * 100
round(c(R2_pct = r2_pct, I2_res = i2_res), 2)
#> R2_pct I2_res 
#>  92.01  59.46
```

- **R2_pct = 92.01%**: winter length alone accounts for **92.0%** of the true between-city variance.
- Yet residual `I2_res` is still **59.46%**, showing again why `I2` alone can sound alarming even after a moderator removes over nine-tenths of the true variance (`tau2`), cutting `tau` from **5.08 pp** down to **1.44 pp**.

=== step === quiz
## Read What R-Squared Really Measures

Complete the sentence using the word bank.

::fill-blank {"gate":true, "prompt":"Meta-regression R-squared compares ___ variance (tau2_res) to ___ variance (tau2). It measures true variance explained across studies, not across ___ households.", "blanks":["residual","original","individual"], "bank":["residual","original","individual","sampling","average"], "ok":"Exactly right. R-squared tracks how much true between-study variance (tau2) vanishes once the moderator is added.", "no":"Focus on the numerator and denominator of 1 - tau2_res / tau2, and remember each row is one city study."}
::hint Match tau2_res to the leftover variance after fitting cold_weeks, and tau2 to the variance before fitting it.
::hint A meta-regression never sees household-level rows inside each city.

=== step === concept
## Refitting With Mixed-Effects Weights

Now refit the meta-regression using mixed-effects weights `1 / (se^2 + tau2_res)` so the model accounts for the remaining `tau2_res = 2.07` scatter.

Ordinary weighted `lm()` assumes your weights are only *relative* (knowing only that city A is 4 times as precise as city B, not their exact squared percentage-point variances). So it estimates an extra residual multiplier **sigma** from the data and multiplies every standard error by it.

In meta-analysis, `1 / (se^2 + tau2_res)` is already an exact inverse variance, so `sigma` must be locked at **1**. Pull exact unscaled SEs with `sqrt(diag(summary(mr_fit)$cov.unscaled))`: `cov.unscaled` holds the unscaled covariance matrix, `diag()` pulls its diagonal variances, and `sqrt()` converts them to standard errors.

```r
# Refit with mixed-effects weights and extract exact unscaled SEs
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
tau2_res <- max(0, (q_e - (k - 2)) / sum(w * (1 - hatvalues(fe_fit))))
mr_fit <- lm(yi ~ cold_weeks, weights = 1 / (se^2 + tau2_res))
exact_se <- sqrt(diag(summary(mr_fit)$cov.unscaled))
z_slope <- coef(mr_fit)[2] / exact_se[2]
round(c(int = unname(coef(mr_fit)[1]), slope = unname(coef(mr_fit)[2]), sigma = summary(mr_fit)$sigma,
        exact_se = unname(exact_se[2]), lm_se = summary(mr_fit)$coefficients[2, "Std. Error"], z = unname(z_slope)), 3)
#>      int    slope    sigma exact_se    lm_se        z 
#>    1.050    1.080    0.977    0.130    0.127    8.312
signif(unname(2 * pnorm(-abs(z_slope))), 3)
#> [1] 9.44e-17
```

- `int = 1.050 pp`: predicted heating savings at `0` freezing weeks (extrapolating slightly below the mildest city, Bayport at `2` weeks).
- `slope = 1.080 pp/week`: each extra freezing week adds **1.080 pp** of heating savings.
- `exact_se = 0.130`: the exact unscaled standard error of the slope from `cov.unscaled`.
- `z = 8.312` and `p = 9.44e-17`: the two-sided normal z-statistic and p-value via `2 * pnorm(-abs(z_slope))`.
- `sigma = 0.977` and `lm_se = 0.127`: because `sigma = 0.977` happens to sit right near `1` here, `lm_se = 0.127` looks deceptively close to `exact_se = 0.130`. Next, you will see how badly `lm()` misfires when `sigma` moves away from `1`.

In the plot below, larger bubbles mark cities with higher mixed-effects precision (`1 / (se^2 + tau2_res)`), and vertical dashed stems show the remaining residual scatter around the green fitted line versus the dashed amber unadjusted average of `10.1%`.

<img src="www/lesson-diagrams/Heterogeneity-and-What-Explains-It/meta-regression-bubbles.svg" alt="Meta-regression bubble plot of twelve city trials showing heating savings rising along a fitted line with winter weeks below freezing, R-squared 92.0 percent" class="lesson-diagram">

=== step === concept
## When Naive lm() Gets the SE Badly Wrong

In the mixed-effects fit, `sigma = 0.977` happens to sit close to `1`, so `lm()`'s slope SE (`0.127`) looks nearly identical to `exact_se` (`0.130`). That calm agreement is luck, not safety.

Compare what happens on the fixed-effect fit (`weights = 1 / se^2`) on the exact same twelve cities:

```r
# Compare exact unscaled SE vs naive lm() SE under fixed-effect weights
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
fe_fit <- lm(yi ~ cold_weeks, weights = 1 / se^2)
round(c(fe_sigma = summary(fe_fit)$sigma,
        fe_exact_se = unname(sqrt(diag(summary(fe_fit)$cov.unscaled))[2]),
        fe_lm_se = unname(summary(fe_fit)$coefficients[2, "Std. Error"])), 3)
#>    fe_sigma fe_exact_se    fe_lm_se 
#>       1.571       0.083       0.131
```

| Model | Estimated `sigma` | Exact `cov.unscaled` SE | Naive `lm()` SE |
|---|---|---|---|
| Mixed-effects (`1 / (se^2 + tau2_res)`) | `0.977` | `0.130` | `0.127` |
| Fixed-effect (`1 / se^2`) | `1.571` | `0.083` | `0.131` |

Because `lm()` multiplies the exact SE directly by `sigma` (unrounded: `0.0833 * 1.571 = 0.1308`, rounding to `0.131`), when `sigma = 1.571` it quietly inflates the slope SE by over **57%** (`0.083` to `0.131`). And whenever residuals happen to run unusually tight (`sigma` below `1`), `lm()` shrinks every SE and invents fake precision. Always extract SEs from `cov.unscaled`.

=== step === tryit
## Practice: R-Squared and Exact Meta-Regression SE

Fill in the two `____` blanks below to compute `r2_pct` (clamped at 0, scaled to 0 - 100%) and `exact_se` (the unscaled standard errors of `mr_fit`, intercept and slope).

```r
# Compute R2 (%) and exact unscaled meta-regression SEs
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
Q <- sum(w * (yi - sum(w * yi) / sum(w))^2)
tau2 <- max(0, (Q - (k - 1)) / (sum(w) - sum(w^2) / sum(w)))
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
tau2_res <- max(0, (q_e - (k - 2)) / sum(w * (1 - hatvalues(fe_fit))))
mr_fit <- lm(yi ~ cold_weeks, weights = 1 / (se^2 + tau2_res))

r2_pct <- ____
exact_se <- ____

list(R2_pct = round(r2_pct, 1), exact_se = round(exact_se, 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r2_pct|exact_se)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r2_pct[ \\t]*(?:<-|=)[ \\t]*(?=[^#\\n;]*(?:\\*[ \\t]*100(?:\\.0*)?\\b|\\b100(?:\\.0*)?[ \\t]*\\*))(?!(?:[^#\\n;]*\\b100(?:\\.0*)?\\b){2})(?:(?:base::)?(?:unname|as\\.numeric)[(][ \\t]*(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:base::)?p?max[(][ \\t]*0(?:\\.0*)?[ \\t]*,[ \\t]*(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:tau2_res[ \\t]*/[ \\t]*tau2|[(][ \\t]*tau2_res[ \\t]*/[ \\t]*tau2[ \\t]*[)])|[(][ \\t]*tau2[ \\t]*-[ \\t]*tau2_res[ \\t]*[)][ \\t]*/[ \\t]*tau2)[ \\t]*[)]|(?:1[ \\t]*-[ \\t]*(?:tau2_res[ \\t]*/[ \\t]*tau2|[(][ \\t]*tau2_res[ \\t]*/[ \\t]*tau2[ \\t]*[)])|[(][ \\t]*tau2[ \\t]*-[ \\t]*tau2_res[ \\t]*[)][ \\t]*/[ \\t]*tau2))(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?[ \\t]*[)](?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?[ \\t]*[)]|(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:base::)?p?max[(][ \\t]*0(?:\\.0*)?[ \\t]*,[ \\t]*(?:100(?:\\.0*)?[ \\t]*\\*[ \\t]*)?(?:[(][ \\t]*(?:1[ \\t]*-[ \\t]*(?:tau2_res[ \\t]*/[ \\t]*tau2|[(][ \\t]*tau2_res[ \\t]*/[ \\t]*tau2[ \\t]*[)])|[(][ \\t]*tau2[ \\t]*-[ \\t]*tau2_res[ \\t]*[)][ \\t]*/[ \\t]*tau2)[ \\t]*[)]|(?:1[ \\t]*-[ \\t]*(?:tau2_res[ \\t]*/[ \\t]*tau2|[(][ \\t]*tau2_res[ \\t]*/[ \\t]*tau2[ \\t]*[)])|[(][ \\t]*tau2[ \\t]*-[ \\t]*tau2_res[ \\t]*[)][ \\t]*/[ \\t]*tau2))(?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?[ \\t]*[)](?:[ \\t]*\\*[ \\t]*100(?:\\.0*)?)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*exact_se[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[(][ \\t]*(?:base::)?sqrt[(][ \\t]*(?:base::)?diag[(][ \\t]*(?:base::)?summary[(][ \\t]*mr_fit[ \\t]*[)][ \\t]*(?:\\$[ \\t]*cov\\.unscaled|\\x5B[ \\t]*\\x5B[ \\t]*\"cov\\.unscaled\"[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*[)][ \\t]*[)][ \\t]*[)]|(?:base::)?sqrt[(][ \\t]*(?:base::)?diag[(][ \\t]*(?:base::)?summary[(][ \\t]*mr_fit[ \\t]*[)][ \\t]*(?:\\$[ \\t]*cov\\.unscaled|\\x5B[ \\t]*\\x5B[ \\t]*\"cov\\.unscaled\"[ \\t]*\\x5D[ \\t]*\\x5D)[ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. You computed R2 = 92% and the exact unscaled SEs (1.244 for intercept, 0.130 for cold_weeks).", "no":"Subtract tau2_res / tau2 from 1, clamp at 0, and multiply by 100 for r2_pct. For exact_se, take sqrt(diag(summary(mr_fit)$cov.unscaled))."}
::hint Compare tau2_res divided by tau2 against 1, clamp at 0, and multiply by 100.
::hint Pull cov.unscaled from summary(mr_fit), grab its diagonal with diag(), and take sqrt().
::solution
```r
# Compute R2 (%) and exact unscaled meta-regression SEs
cold_weeks <- c(2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 16)
yi <- c(3.4, 5.8, 3.9, 8.6, 6.1, 10.4, 8.5, 13.8, 10.9, 16.5, 13.9, 19.1)
se <- c(1.5, 1.9, 1.0, 1.6, 1.1, 1.2, 0.9, 1.0, 1.4, 0.9, 1.8, 1.1)
k <- length(yi)
w <- 1 / se^2
Q <- sum(w * (yi - sum(w * yi) / sum(w))^2)
tau2 <- max(0, (Q - (k - 1)) / (sum(w) - sum(w^2) / sum(w)))
fe_fit <- lm(yi ~ cold_weeks, weights = w)
q_e <- sum(w * resid(fe_fit)^2)
tau2_res <- max(0, (q_e - (k - 2)) / sum(w * (1 - hatvalues(fe_fit))))
mr_fit <- lm(yi ~ cold_weeks, weights = 1 / (se^2 + tau2_res))

r2_pct <- max(0, 1 - tau2_res / tau2) * 100
exact_se <- sqrt(diag(summary(mr_fit)$cov.unscaled))

list(R2_pct = round(r2_pct, 1), exact_se = round(exact_se, 3))
#> $R2_pct
#> [1] 92
#> 
#> $exact_se
#> (Intercept)  cold_weeks 
#>       1.244       0.130
```

=== step === concept
## Watch Out for the Ecological Fallacy

Even with `R2 = 92.0%` and `p = 9.44e-17`, remember that meta-regression is an **observational comparison across studies**. Cities with longer winters may also differ in furnace efficiency, gas prices, insulation codes, or how rebates were promoted.

The danger is sharpest when you use a city-level average. Suppose a second meta-regression used each city's **average home age** and found larger savings in older-home cities. That does **not** prove a 70-year-old house saves more than its 20-year-old neighbor on the same street.

Reading a **study-level relationship** as if it holds for **individuals inside a study** is called the **ecological fallacy** (also called aggregation bias).

| Claim | Safe? | Why |
|---|---|---|
| Cities with longer winters averaged higher savings across these 12 trials. | Yes | Matches the study-level unit of analysis, noting other city traits can still confound it. |
| Inside any single city, a 70-year-old home saves more than a 20-year-old home because older-home cities scored higher. | No | Ecological fallacy: cross-city averages cannot prove within-city household effects. |

To test individual household differences, you need household-level data (a within-trial subgroup comparison) inside the same randomized studies.

=== step === quiz
## Check Your Interpretation

A colleague fits a meta-regression across the 12 city trials using each city's **average home age**, finds `+0.4%` extra savings per extra year of mean home age, and proposes banning individual homes newer than 20 years from the rebate program. What is the strongest statistical objection?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. That commits the ecological fallacy: a pattern across city-level averages cannot prove which individual homes benefit inside one city.", "no":"Look at the unit mismatch: the regression uses 12 city averages, while the policy bans individual households."}
- The meta-regression needs at least 100 cities before any slope can be reported.
- Using a city-level average to predict individual home effects commits the ecological fallacy.
- Home age cannot be entered into lm() because it is measured in years rather than weeks.
::hint Ask whether the evidence comes from comparing homes inside one city or comparing whole cities against each other.

=== step === quiz
## Order the Heterogeneity Workflow

Drag these five steps into the order you run them when investigating wide spread across studies.

::reorder {"gate":true, "prompt":"Arrange from first diagnostic to final mixed-effects meta-regression:", "ok":"Clean workflow. Measure overall spread first, check what a new city can expect, estimate leftover variance around the moderator line, quantify R2, and refit with unscaled SEs.", "no":"Measure overall Q, I2, tau, and the prediction interval before fitting any moderator, and always compute tau2_res and R2 before extracting mixed-effects SEs."}
- Compute Q, I2, and tau from fixed-effect weights (1 / se^2).
- Compute the 95% prediction interval to see where a new city could plausibly land.
- Fit lm() with fixed-effect weights to get residual QE and tau2_res.
- Compute R2 = max(0, 1 - tau2_res / tau2) * 100 to measure variance explained.
- Refit lm() with 1 / (se^2 + tau2_res) and read SEs from cov.unscaled.
::hint Overall heterogeneity diagnostics come before any moderator model.
::hint You need tau2_res before you can form the mixed-effects weights 1 / (se^2 + tau2_res).

=== step === concept
## References

::prose-only the sources are text, not a visual

- Higgins, J. P. T., Thompson, S. G., Deeks, J. J., and Altman, D. G. (2003). [Measuring inconsistency in meta-analyses](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC192859/). *BMJ*, 327(7414), 557 - 560.
- IntHout, J., Ioannidis, J. P. A., Rovers, M. M., and Goeman, J. J. (2016). [Plea for routinely presenting prediction intervals in meta-analysis](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4947751/). *BMJ Open*, 6(7), e010247.
- Thompson, S. G., and Higgins, J. P. T. (2002). [How should meta-regression analyses be undertaken and interpreted?](https://doi.org/10.1002/sim.1187) *Statistics in Medicine*, 21(11), 1559 - 1573.
- DerSimonian, R., and Laird, N. (1986). [Meta-analysis in clinical trials](https://pubmed.ncbi.nlm.nih.gov/3802833/). *Controlled Clinical Trials*, 7(3), 177 - 188.

=== step === complete
## Lesson Complete

You moved beyond raw `I2` by computing `Q`, `I2`, `tau`, and a 95% prediction interval directly in base R. You also saw why larger samples push `I2` toward 100% even when true spread `tau` stays fixed.

You then fit a weighted mixed-effects meta-regression explaining 92.0% of between-city variance, pulled exact unscaled SEs from `summary(mr_fit)$cov.unscaled`, and spotted the ecological fallacy trap.

Next, you will inspect the same meta-analytic pattern visually by reading forest plots and funnel plots.
