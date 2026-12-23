---
title: "Survival and Event History Analysis Lesson 3: Cox Proportional Hazards Regression"
catalog_blurb: "Fit Cox regression models and interpret hazard ratios without classic mistakes."
description: "Track 120 residential fiber-internet subscribers over 24 months to derive the Cox partial likelihood, fit adjusted models in R, and interpret hazard ratios accurately."
keywords: "Cox proportional hazards, hazard ratio, partial likelihood, risk set, coxph, survival analysis, R"
post_type: "LESSON"
curriculum_id: "4.140.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "3"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "Kaplan-Meier-Curves-and-the-Log-Rank-Test"
course_next: "Checking-Proportional-Hazards-and-What-to-Do-Instead"
target_minutes: "13"
---

=== step === cover
## Cox Proportional Hazards Regression

<img src="www/lesson-scenes/The-Cox-Model-and-What-a-Hazard-Ratio-Means.svg" alt="Flat vector illustration of a fiber-internet Wi-Fi router with signal arcs, a telephone handset, a fiber cable, and a subscriber tracking calendar" class="lesson-scene-img">

You lead customer retention at a regional fiber-internet provider. Your support team piloted a 15-minute Wi-Fi router setup call during install week and tracked 120 new residential subscribers for up to 24 months: 60 took the setup call, and 60 installed the router themselves. For each home, you recorded how many months it stayed active before canceling, or whether it was still active when tracking ended or the household moved away.

Looking only at raw cancellation totals, both groups look almost identical: 34 of 60 self-install homes canceled, compared with 33 of 60 setup-call homes. Yet homes with more weak Wi-Fi rooms signed up for the call far more often. Once an analyst adjusted for those dead zones using a Cox model, the setup call came back with a hazard ratio of 0.50. Your product lead immediately repeated two headlines: "The call cuts 24-month cancellations in half" and "Customers stay twice as long."

Both headlines sound completely natural, and both are wrong. What does that 0.50 actually measure, how does the model estimate it without needing a formula for the monthly cancellation curve, and how do you fit and adjust it yourself in R?

=== step === concept
## Why Raw Churn Totals Hide the Setup Call

Before building the model, check why comparing raw totals (`34/60` vs. `33/60`) fails on the 120 fiber subscribers. Two problems distort the count: subscribers who moved out were tracked for fewer than 24 months (right-censoring), and harder-to-cover homes with 2 or 3 weak-signal rooms sought out the 15-minute setup call much more often.

| Group | Subscribers | Canceled | Censored (active/moved) | Homes with 2 to 3 dead zones | Mean dead zones |
|---|---:|---:|---:|---:|---:|
| Self-install (`setup_call = 0`) | 60 | 34 | 26 | 15 | 1.02 |
| Setup call (`setup_call = 1`) | 60 | 33 | 27 | 46 | 2.02 |

Notice the imbalance in the last two columns: 46 of 60 setup-call homes started with 2 or 3 dead zones, compared with only 15 of 60 self-install homes. Run the code below to build this exact 120-subscriber dataset in R and reproduce those counts and means.

The first ten lines simply recreate this 120-subscriber dataset in R (you do not need to unpack `-log(runif())` or the baseline rate `0.042`); focus on the summary outputs at the bottom.

```r
# Build the 120-subscriber fiber dataset and inspect churn and dead-zone counts
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10))) # sample(..., 60) recycles cleanly across the 60 rows in each group
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1) # pmin() takes the earliest of cancel, censor, or 24 months
months[months == 0] <- 0.2 # nudge exact 0s to 0.2 so every home has positive follow-up
canceled <- as.integer(true_mo <= pmin(cens_mo, 24)) # as.integer() converts TRUE/FALSE to 1/0
fiber <- data.frame(months, canceled, setup_call, dead_zones)
table(setup_call = fiber$setup_call, canceled = fiber$canceled)
#>           canceled
#> setup_call  0  1
#>          0 26 34
#>          1 27 33
table(setup_call = fiber$setup_call, two_plus = fiber$dead_zones >= 2)
#>           two_plus
#> setup_call FALSE TRUE
#>          0    45   15
#>          1    14   46
round(tapply(fiber$dead_zones, fiber$setup_call, mean), 2)
#>    0    1 
#> 1.02 2.02
```

In `canceled`, `1` means the subscriber canceled and `0` means their record was right-censored (still active or moved away). Self-install homes averaged `1.02` dead zones, while setup-call homes averaged `2.02`. We need a regression model that respects censoring and compares homes with the same dead-zone count at every moment in time.

=== step === concept
## The Constant-Ratio Idea

::prose-only short conceptual introduction to hazard ratios bridging to the Cox equation on the next slide

Recall that the hazard rate `h(t)` is the instantaneous event pace right at time `t` among subscribers still active just before `t`. Suppose at month 6, self-install homes cancel at a pace of `0.06` per month, and the setup call halves that pace to `0.03` per month.

You do not need to model why month 6 is `0.06` or what month 12 will be: the ratio is `0.03 / 0.06 = 0.50`. Calling that unknown self-install baseline `h0(t)`, the **hazard ratio (HR)** is `h(t | call) / h(t | self)` at any moment `t`, where `|` means "given".

The Cox model treats that ratio as constant across time (hence **proportional hazards**), letting `h0(t)` rise, fall, or wiggle freely.

=== step === concept
## The Cox Hazard Equation

Start with one predictor, `setup_call`, before adding dead zones. Instead of guessing a shape for `h0(t)`, **Cox proportional hazards regression** multiplies that unspecified baseline hazard by an exponential factor: `h(t | x) = h0(t) * exp(beta * x)`.

Setting `x = 0` gives `h0(t)`, and setting `x = 1` gives `h0(t) * exp(beta)`. Because `exp(...)` is always positive, predicted hazards can never drop below zero, and `exp(beta)` equals the hazard ratio for a 0/1 predictor.

| Coefficient `beta` | `exp(beta)` (HR) | Meaning relative to baseline |
|---:|---:|---|
| `0.000` | `1.00` | No difference in instantaneous hazard |
| `-0.693` | `0.50` | Half the instantaneous hazard at any moment |
| `+0.405` | `1.50` | 50% higher instantaneous hazard at any moment |

Look at `-0.693`: it sits on the log scale, so `exp(-0.693) = 0.50`. A negative `beta` always produces an HR below 1.0, and a positive `beta` always produces an HR above 1.0.

=== step === quiz
## Quick Check: Reading exp(beta)

Predict the three hazard ratios returned by this short R expression.

::predict {"correct":2, "gate":true, "code":"round(exp(c(0, -0.693, 0.405)), 2)", "ok":"Right. exp(0) is 1.0 (equal hazard), a negative beta of -0.693 gives 0.5 (half the hazard), and a positive beta of 0.405 gives 1.5 (50% higher hazard).", "no":"Remember how exp() maps coefficients to hazard ratios: exp(0) equals 1.0, negative values map between 0 and 1, and positive values map above 1."}
- `0.00  -0.69  0.41`
- `1.00  0.50  1.50`
- `1.00  0.31  1.41`
::hint Negative coefficients map to hazard ratios between 0 and 1, never below 0.
::hint `exp(0) = 1`, and `exp(-0.693)` is approximately `0.50`.

=== step === concept
## Shrink the Problem: Five Subscribers

To see how R finds `beta` without ever knowing `h0(t)`, shrink our 120-subscriber dataset down to just five subscribers: A, B, C, D, and E.

| Subscriber | Months | Outcome | Group (`setup_call`) |
|---|---:|---|---|
| A | 3 | Canceled (`1`) | Self-install (`0`) |
| B | 5 | Moved away (`0`, censored) | Self-install (`0`) |
| C | 8 | Canceled (`1`) | Setup call (`1`) |
| D | 12 | Canceled (`1`) | Self-install (`0`) |
| E | 20 | Still active (`0`, censored) | Setup call (`1`) |

Focus on month 3, when subscriber A cancels. All five subscribers are still active just before month 3, so all five form the **risk set**: three self-installers (each with hazard `h0(3)`) and two setup-call subscribers (each with hazard `h0(3) * HR`).

Given that one cancellation happened at month 3, the chance it was specifically A is A's hazard divided by the sum of all five hazards: `h0(3) / [3*h0(3) + 2*h0(3)*HR]`. Notice that `h0(3)` cancels straight out, leaving `1 / (3 + 2*HR)`.

<img src="www/lesson-diagrams/The-Cox-Model-and-What-a-Hazard-Ratio-Means/risk-set-cancellation.svg" alt="Timeline of five fiber subscribers A through E showing risk sets at months 3, 8, and 12, censored departures for B and E, and h0(t) canceling out of each factor" class="lesson-diagram">

Read the three vertical dashed lines from left to right. Every card along the bottom drops the unknown `h0(t)` cleanly, leaving a fraction that depends only on `HR` and who is still at risk at that exact month.

=== step === concept
## Multiplying the Three Risk-Set Ratios

Now walk through the remaining four subscriber time points (months 5, 8, 12, and 20) on the same five subscribers (A mo 3 cancel self; B mo 5 censored self; C mo 8 cancel call; D mo 12 cancel self; E mo 20 censored call).

At month 5, subscriber B moves away without canceling, so B contributes no factor to the product and simply leaves the risk set.

At month 8, only three subscribers remain (1 self-install, 2 setup-call), and C (setup-call) cancels, contributing `HR / (1 + 2*HR)`. At month 12, two remain (1 self-install, 1 setup-call), and D (self-install) cancels, contributing `1 / (1 + HR)`. At month 20, E is still active, so E contributes no factor.

Because each factor is the chance that the right subscriber canceled next, multiplying them gives the combined chance of seeing the exact cancellation order A, then C, then D, and we choose the `HR` that makes that observed order most probable.

That product is the **partial likelihood**: `L(HR) = [1 / (3 + 2*HR)] * [HR / (1 + 2*HR)] * [1 / (1 + HR)]`. It is called *partial* because it uses only the order of cancellations and each active risk set, ignoring the empty gaps between cancellations and never estimating `h0(t)`.

```r
# Evaluate the 5-subscriber partial likelihood at four candidate hazard ratios
hr_grid <- c(0.25, 0.50, 1.00, 2.00)
pl <- (1 / (3 + 2 * hr_grid)) * (hr_grid / (1 + 2 * hr_grid)) * (1 / (1 + hr_grid))
data.frame(hr = hr_grid, partial_lik = round(pl, 5))
#>     hr partial_lik
#> 1 0.25     0.03810
#> 2 0.50     0.04167
#> 3 1.00     0.03333
#> 4 2.00     0.01905
```

Of those four guesses, `hr = 0.50` produces the highest partial likelihood (`0.04167`), beating `0.25` (`0.03810`), `1.00` (`0.03333`), and `2.00` (`0.01905`). That makes intuitive sense: self-install subscribers canceled at months 3 and 12, while the two setup-call subscribers stayed past month 3 and one remained active through month 20.

=== step === quiz
## Quick Check: Who Belongs in the Risk Set?

Recall the five subscribers: A (mo 3, canceled, self), B (mo 5, moved away, self), C (mo 8, canceled, call), D (mo 12, canceled, self), and E (mo 20, active, call). Fill in the three blanks below.

::fill-blank {"gate":true, "prompt":"At month 8 when subscriber C cancels, subscriber B is excluded because B was already ___ at month 5, so 3 subscribers remain in the ___ and the unknown baseline hazard ___ out of the fraction.", "blanks":["censored","risk set","cancels"], "bank":["censored","risk set","cancels","doubles","median"], "ok":"Spot on. B is censored at month 5 and exits the risk set, leaving C, D, and E (3 subscribers) at month 8, where h0(8) cancels out of numerator and denominator.", "no":"Think about what happened to B at month 5, what the active group at month 8 is called, and what happens to h0(8) when it multiplies every term top and bottom."}
::hint Subscriber B moved away at month 5 without canceling, so B can no longer cancel at month 8.
::hint Every term in both the numerator and denominator at month 8 shares the common factor `h0(8)`.

=== step === concept
## Confirming the Hand Calculation with coxph()

Testing four guesses showed that `HR` is near `0.50`. To find the exact best value across all possible numbers, `coxph()` from the `survival` package maximizes the log of the partial likelihood (the **log partial likelihood**, which turns products into sums and keeps numbers from getting tiny).

Run `coxph()` on the exact same five-subscriber `mini` table below, using `Surv(months, canceled)` on the left side of the formula just as in Kaplan-Meier analysis.

```r
# Confirm the 5-subscriber peak hazard ratio and log partial likelihood with coxph()
library(survival)
mini <- data.frame(
  id = c("A", "B", "C", "D", "E"),
  months = c(3, 5, 8, 12, 20),
  canceled = c(1, 0, 1, 1, 0),
  setup_call = c(0, 0, 1, 0, 1)
)
fit_mini <- coxph(Surv(months, canceled) ~ setup_call, data = mini)
hr_hat <- unname(exp(coef(fit_mini)))
round(c(beta = unname(coef(fit_mini)), hr = hr_hat), 4)
#>    beta      hr 
#> -0.8217  0.4397
round(fit_mini$loglik, 4)
#> [1] -3.4012 -3.1727
pl_at <- function(r) log((1 / (3 + 2 * r)) * (r / (1 + 2 * r)) * (1 / (1 + r)))
round(c(ll_null = pl_at(1), ll_peak = pl_at(hr_hat)), 4)
#> ll_null ll_peak 
#> -3.4012 -3.1727
```

Look at the match: `coxph()` finds `beta = -0.8217`, which gives `hr = 0.4397` (`unname()` strips labels), pinpointing the exact peak, slightly below our `0.50` guess. And `fit_mini$loglik` prints `-3.4012` at the null (`HR = 1`) and `-3.1727` at the fitted peak (`HR = 0.4397`), matching our hand formula `pl_at()` to all four decimal places.

=== step === quiz
## Quick Check: Order the Partial Likelihood Steps

Put the four steps of Cox partial likelihood estimation in the order they happen.

::reorder {"gate":true, "prompt":"Arrange these steps from raw follow-up data to the fitted coefficient beta.", "ok":"Exact sequence. You sort times to find events, form each event's risk set, divide so h0(t) cancels out, then multiply across events to pick the peak beta.", "no":"Start by ordering follow-up times to locate cancellations, then build each risk set before dividing out h0(t) and maximizing the product."}
- Sort subscribers by follow-up time and identify each cancellation time.
- List the active risk set of subscribers still being tracked at each cancellation time.
- Divide the canceling subscriber's hazard factor by the sum of hazard factors in the risk set so h0(t) cancels.
- Multiply those ratios across all cancellation times and choose beta to maximize the product.
::hint You cannot build a risk set until you know which month each cancellation occurred.
::hint Canceling `h0(t)` happens inside each fraction before multiplying the fractions together.

=== step === concept
## Scaling Up to All 120 Fiber Subscribers

The exact same risk-set ratio scales directly from 5 subscribers to all 120. First, fit a single-predictor model comparing setup-call homes to self-install homes without accounting for `dead_zones`, to see what an unadjusted model reports.

```r
# Fit the unadjusted Cox model on all 120 fiber subscribers
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_unadj <- coxph(Surv(months, canceled) ~ setup_call, data = fiber)
summary(fit_unadj)
#> Call:
#> coxph(formula = Surv(months, canceled) ~ setup_call, data = fiber)
#> 
#>   n= 120, number of events= 67 
#> 
#>               coef exp(coef) se(coef)      z Pr(>|z|)
#> setup_call -0.1488    0.8617   0.2448 -0.608    0.543
#> 
#>            exp(coef) exp(-coef) lower .95 upper .95
#> setup_call    0.8617       1.16    0.5333     1.392
#> 
#> Concordance= 0.545  (se = 0.033 )
#> Likelihood ratio test= 0.37  on 1 df,   p=0.5
#> Wald test            = 0.37  on 1 df,   p=0.5
#> Score (logrank) test = 0.37  on 1 df,   p=0.5
```

Look closely at the top two tables: `n= 120` with `67` cancellations (`number of events= 67`). For `setup_call`, `coef` is `-0.1488`, so `exp(coef)` (the hazard ratio) is `0.8617`, with `se(coef) = 0.2448`, `z = -0.608`, and `p = 0.543`.

The 95% confidence interval (`lower .95` to `upper .95`) runs from `0.5333` to `1.392`, spanning `1.0`. Because `1.0` means equal hazard, this unadjusted model cannot tell whether the call helps or hurts.

The `exp(-coef)` column flips the ratio to self-install over setup-call, and `Score (logrank) test` corresponds to the log-rank test for one binary group (exact when there are no tied event times).

=== step === concept
## Adjusting for Baseline Wi-Fi Dead Zones

Remember the imbalance we spotted earlier: 46 of 60 setup-call homes started with 2 or 3 weak-signal rooms, compared with only 15 of 60 self-install homes. Add `+ dead_zones` to the right side of the formula so `coxph()` adjusts for home difficulty and compares subscribers with the same dead-zone count.

```r
# Fit the adjusted Cox model controlling for baseline dead zones
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_adj <- coxph(Surv(months, canceled) ~ setup_call + dead_zones, data = fiber)
summary(fit_adj)
#> Call:
#> coxph(formula = Surv(months, canceled) ~ setup_call + dead_zones, 
#>     data = fiber)
#> 
#>   n= 120, number of events= 67 
#> 
#>               coef exp(coef) se(coef)      z Pr(>|z|)    
#> setup_call -0.6933    0.4999   0.2803 -2.474 0.013378 *  
#> dead_zones  0.4658    1.5934   0.1280  3.640 0.000272 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
#> 
#>            exp(coef) exp(-coef) lower .95 upper .95
#> setup_call    0.4999     2.0002    0.2886    0.8659
#> dead_zones    1.5934     0.6276    1.2399    2.0475
#> 
#> Concordance= 0.636  (se = 0.036 )
#> Likelihood ratio test= 13.2  on 2 df,   p=0.001
#> Wald test            = 13.91  on 2 df,   p=0.001
#> Score (logrank) test = 13.88  on 2 df,   p=0.001
```

Once we adjust for dead zones, the picture flips completely. For `setup_call`, `coef = -0.6933` gives `exp(coef)` = **0.4999** (essentially `0.50`), 95% CI `0.2886` to `0.8659`, `p = 0.013`: the entire interval now sits below `1.0`.

For `dead_zones`, `coef = 0.4658` gives `exp(coef)` = **1.5934**, 95% CI `1.2399` to `2.0475`, `p = 0.00027`: holding setup status constant, each extra dead zone raises instantaneous churn hazard by 59%.

=== step === quiz
## Quick Check: Match Each Coefficient Column

Using the adjusted fiber model output (`setup_call`: `coef = -0.693`, `exp(coef) = 0.500`, 95% CI `0.289` to `0.866`; `dead_zones`: `exp(coef) = 1.593`, 95% CI `1.240` to `2.048`), match each piece to its plain-English meaning.

::match {"gate":true, "prompt":"Pair each value from summary(fit_adj) with what it tells you.", "pairs":[["coef (-0.693)","Log hazard ratio for the setup call"],["exp(coef) (0.500)","Hazard ratio holding dead zones constant"],["95% CI (0.289 to 0.866)","Plausible HR range excluding no effect (1.0)"],["dead_zones HR (1.593)","59% higher hazard per extra weak-signal room"]], "ok":"Clean match. coef sits on the log scale, exp(coef) gives the adjusted hazard ratio, the CI excludes 1.0, and dead_zones multiplies hazard by 1.593 per room.", "no":"Check the scale of each number: coef is before exp(), exp(coef) is the HR ratio, and 1.0 represents equal hazard."}
::hint `exp(-0.693)` equals `0.500`, so `-0.693` is on the log scale.
::hint Subtract `1.0` from `1.593` and convert to a percent to read the per-room increase.

=== step === concept
## Multiplicative Stacking: Two Predictors Together

What does "holding `dead_zones` constant" mean mathematically? With two predictors, the Cox model adds coefficients inside `exp()`, which multiplies their hazard ratios outside: `h(t | call, dz) = h0(t) * exp(beta1 * call) * exp(beta2 * dz)`.

When two homes share the same `dz`, both `h0(t)` and `exp(beta2 * dz)` cancel out of the setup-call versus self-install ratio, leaving `exp(beta1)`. Holding `call` fixed instead, each extra dead zone multiplies hazard by `exp(beta2)`.

You can also extract the exact hazard ratios and 95% confidence intervals directly with `exp(coef(fit_adj))` and `exp(confint(fit_adj))`, without reading the full `summary()` table. Run this block to see how two dead zones and the setup call stack multiplicatively.

```r
# Extract adjusted HRs, 95% CIs, and combined multiplicative risk factors
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_adj <- coxph(Surv(months, canceled) ~ setup_call + dead_zones, data = fiber)
round(exp(coef(fit_adj)), 3)
#> setup_call dead_zones 
#>      0.500      1.593
round(exp(confint(fit_adj)), 3)
#>            2.5 % 97.5 %
#> setup_call 0.289  0.866
#> dead_zones 1.240  2.048
b <- coef(fit_adj)
round(c(two_dz = unname(exp(b["dead_zones"] * 2)),
        two_dz_call = unname(exp(b["setup_call"] + b["dead_zones"] * 2))), 2)
#>      two_dz two_dz_call 
#>        2.54        1.27
```

Look at those last two numbers: compared with a 0-dead-zone self-install home, two dead zones multiply instantaneous hazard by `2.54` (`1.593 * 1.593`). Adding the setup call multiplies `2.54` by `0.500`, pulling that home back down to `1.27` times the baseline hazard. And `exp(confint(fit_adj))` returns `[0.289, 0.866]` and `[1.240, 2.048]`, matching `summary(fit_adj)` exactly.

=== step === tryit
## Try It: Fit the Multi-Predictor Cox Model

Replace the two `____` blanks below to fit an adjusted Cox model predicting cancellation from both `setup_call` and `dead_zones` (using `coxph()` and `Surv()` with `data = fiber`), store it in `fit_fiber`, and extract its 95% confidence intervals on the hazard-ratio scale with `confint()`.

```r
# Fit the adjusted Cox model and print HRs with 95% confidence intervals
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_fiber <- ____
round(exp(coef(fit_fiber)), 3)
round(exp(____), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_fiber[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_fiber[ \\t]*(?:<-|=)(?![=]))(?=(?:(?![^#\\n]*(?:\\bconfint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber\\b|\\bfit_fiber\\s*\\|>\\s*(?:stats::)?confint\\b))[^\\n]*\\n)*(?:(?![^#\\n;]*(?:\\bconfint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber\\b|\\bfit_fiber\\s*\\|>\\s*(?:stats::)?confint\\b))[^#\\n;]*;)*[ \\t]*fit_fiber[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:survival::)?coxph\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call)\\s*,\\s*data\\s*=\\s*fiber|data\\s*=\\s*fiber\\s*,\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call))\\s*[)]|[(]\\s*(?:survival::)?coxph\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call)\\s*,\\s*data\\s*=\\s*fiber|data\\s*=\\s*fiber\\s*,\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call))\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*fit_fiber[ \\t]*(?:<-|=)(?![=])\\s*(?:(?:survival::)?coxph\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call)\\s*,\\s*data\\s*=\\s*fiber|data\\s*=\\s*fiber\\s*,\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call))\\s*[)]|[(]\\s*(?:survival::)?coxph\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call)\\s*,\\s*data\\s*=\\s*fiber|data\\s*=\\s*fiber\\s*,\\s*(?:formula\\s*=\\s*)?(?:survival::)?Surv\\s*[(]\\s*(?:months\\s*,\\s*canceled|time\\s*=\\s*months\\s*,\\s*event\\s*=\\s*canceled|event\\s*=\\s*canceled\\s*,\\s*time\\s*=\\s*months)\\s*[)]\\s*~\\s*(?:setup_call\\s*\\+\\s*dead_zones|dead_zones\\s*\\+\\s*setup_call))\\s*[)]\\s*[)])[ \\t]*(?:;[ \\t]*(?:[^#\\n;]*;)*[ \\t]*|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n;]*;)*[ \\t]*)(?:(?:base::)?print\\s*[(]\\s*(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber(?:\\s*,\\s*(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*[)]\\s*,\\s*(?:digits\\s*=\\s*)?[1-9]\\d*\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber(?:\\s*,\\s*(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*[)]|fit_fiber\\s*\\|>\\s*(?:stats::)?confint\\s*[(]\\s*(?:(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*\\|>\\s*(?:base::)?exp\\s*[(]\\s*[)](?:\\s*\\|>\\s*(?:base::)?round\\s*[(]\\s*(?:digits\\s*=\\s*)?[1-9]\\d*\\s*[)])?)\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)(?![=])\\s*)?(?:(?:base::)?round\\s*[(]\\s*(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber(?:\\s*,\\s*(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*[)]\\s*,\\s*(?:digits\\s*=\\s*)?[1-9]\\d*\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:stats::)?confint\\s*[(]\\s*(?:object\\s*=\\s*)?fit_fiber(?:\\s*,\\s*(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*[)]|fit_fiber\\s*\\|>\\s*(?:stats::)?confint\\s*[(]\\s*(?:(?:level\\s*=\\s*)?0?\\.95)?\\s*[)]\\s*\\|>\\s*(?:base::)?exp\\s*[(]\\s*[)](?:\\s*\\|>\\s*(?:base::)?round\\s*[(]\\s*(?:digits\\s*=\\s*)?[1-9]\\d*\\s*[)])?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. Your adjusted Cox model returns setup_call HR = 0.500 (95% CI 0.289 to 0.866) and dead_zones HR = 1.593 (95% CI 1.240 to 2.048).","no":"Fit coxph() with Surv(months, canceled) on the left, setup_call + dead_zones on the right, and data = fiber. Pass confint(fit_fiber) inside exp() on the last line."}
::hint Put `months` first and `canceled` second inside `Surv()`.
::hint Add both predictors on the right of `~` with `+`, and pass `fit_fiber` into `confint()` inside `exp()`.
::solution
```r
# Fit the adjusted Cox model and print HRs with 95% confidence intervals
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_fiber <- coxph(Surv(months, canceled) ~ setup_call + dead_zones, data = fiber)
round(exp(coef(fit_fiber)), 3)
round(exp(confint(fit_fiber)), 3)
```

=== step === concept
## From Hazard to Survival: Cumulative Hazard

::prose-only concise compounding walk-through introducing cumulative hazard right before the HR power-rule table

Now we can test your product lead's two claims. First, how does instantaneous hazard turn into a survival probability `S(t)`?

Surviving each short slice of time with hazard `h` multiplies remaining survival by `1 - h`. Using an illustrative pace of `0.0375` per month over 12 monthly slices (total `12 * 0.0375 = 0.45`), compounding gives `(1 - 0.0375)^12 = 0.632`.

Compounding continuously over tiny slices gives `exp(-0.45) = 0.638` (about `0.64`), which stays strictly between `0` and `1` even when total hazard grows past `1`. In general, **cumulative hazard** `H(t)` adds up instantaneous hazard from month 0 to month `t`, and survival equals `S(t) = exp(-H(t))`.

=== step === concept
## How a Hazard Ratio Transforms Survival

Now plug `HR = 0.50` into `S(t) = exp(-H(t))` to turn a self-install survival curve `S0(t)` into a setup-call curve `S1(t)`.

Keeping that illustrative `H0 = 0.45` (`S0 = 0.64`), halving the hazard (`HR = 0.50`) halves cumulative hazard to `H1 = 0.225`. That gives `S1 = exp(-0.225) = 0.80` (rounded), which equals `0.64^0.50` because `exp(-HR * H0) = [exp(-H0)]^HR`.

| Quantity at month 12 | Self-install (`H0 = 0.45`) | Setup call (`HR = 0.50`) |
|---|---:|---:|
| Cumulative hazard `H(12)` | `0.45` | `0.225` |
| Survival `exp(-H(12))` | `0.64` | `0.80` |
| Power rule `S0^HR` | `0.64` | `0.64^0.50 = 0.80` |

That gives the general identity: **S1(t) = S0(t)^HR**. For `HR = 0.50`, raising survival to the `0.50` power takes the square root: `S1(t) = sqrt(S0(t))`.

=== step === concept
## Checking S1(t) = S0(t)^HR with survfit()

Verify that identity directly on our 120-subscriber fiber model using `survfit()` with `newdata`: after `coxph()` estimates `beta`, `survfit()` builds the baseline step curve directly from the data's observed event times.

We set `dead_zones = 1` to represent a typical home (near the self-install mean of `1.02`), and pass `extend = TRUE` so `summary(survfit(...))` returns values at all requested months through month 24 even if the last observed event fell slightly earlier.

```r
# Compare predicted survival curves S0 and S1 against S0^HR (1 dead zone)
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_adj <- coxph(Surv(months, canceled) ~ setup_call + dead_zones, data = fiber)
ts <- c(0, 4, 8, 12, 16, 20, 24)
s0 <- summary(survfit(fit_adj, newdata = data.frame(setup_call = 0, dead_zones = 1)), times = ts, extend = TRUE)$surv
s1 <- summary(survfit(fit_adj, newdata = data.frame(setup_call = 1, dead_zones = 1)), times = ts, extend = TRUE)$surv
hr <- unname(exp(coef(fit_adj)["setup_call"]))
data.frame(month = ts, s0 = round(s0, 3), s1 = round(s1, 3), s0_pow_hr = round(s0^hr, 3))
#>   month    s0    s1 s0_pow_hr
#> 1     0 1.000 1.000     1.000
#> 2     4 0.734 0.857     0.857
#> 3     8 0.575 0.758     0.758
#> 4    12 0.477 0.691     0.691
#> 5    16 0.355 0.596     0.596
#> 6    20 0.310 0.557     0.557
#> 7    24 0.281 0.530     0.530
```

Read the last two columns: `s1` and `s0_pow_hr` match to three decimal places at every single month. At month 12, self-install survival is `0.477` and setup-call survival is `0.691` (`0.477^0.50`). By month 24, self-install survival drops to `0.281`, while setup-call survival stays at `0.530`.

=== step === quiz
## Quick Check: Estimate S1(t) from S0(t)

Recall `S1(t) = S0(t)^HR`. Suppose a self-install group has survival `S0(12) = 0.64` at month 12, and the setup call has `HR = 0.50`. Drag the slider to the setup-call survival probability `S1(12)`.

::slider-guess {"gate":true, "min":0.50, "max":1.00, "step":0.01, "start":0.68, "answer":0.80, "tol":0.01, "label":"Predicted setup-call survival S1(12)", "unit":"", "ok":"Exact. Raising 0.64 to the 0.50 power takes its square root, and sqrt(0.64) is 0.80.", "no":"Remember that HR = 0.50 raises survival to the 0.50 power (square root), not multiplication by 0.50."}
::hint A power of `0.50` is the same as taking the square root of `0.64`.
::hint Check `0.80 * 0.80`: it equals `0.64`.

=== step === widget
## Compare the Adjusted Survival Milestones

Here are the adjusted survival milestones for a 1-dead-zone home from month 0 to month 24, matching the `survfit()` output you just ran. Toggle between `Raw print` (raw decimals) and `Report table` (stakeholder percentages) to compare `Self S0`, `Call S1`, and the extra share of subscribers retained (`Extra kept = Call S1 - Self S0`).

Watch `M12` through `M24`: `Self S0` drops from `47.7%` to `28.1%`, while `Call S1` declines more slowly from `69.1%` to `53.0%`, widening `Extra kept` from `21.4` to `24.9` percentage points.

::widget styled-table {"title":"Adjusted survival by month (1 dead zone)", "note":"Cox model on 120 fiber homes; Extra kept = Call S1 - Self S0.", "cols":["Month","Self S0","Call S1","Extra kept"], "formats":{"Self S0":"pct","Call S1":"pct","Extra kept":"pct"}, "rows":[["M0",1,1,0],["M4",0.734,0.857,0.123],["M8",0.575,0.758,0.183],["M12",0.477,0.691,0.214],["M16",0.355,0.596,0.241],["M20",0.31,0.557,0.247],["M24",0.281,0.53,0.249]]}

`Call S1` stays ahead of `Self S0` at every milestone after month 0, widening the `Extra kept` retention lead to `24.9` percentage points by month 24. Next, we use those survival curves to test your product lead's two claims.

=== step === concept
## Myth 1: HR = 0.50 Does Not Cut Cumulative Churn in Half

Now test your product lead's first claim: "The call cuts 24-month cancellations in half." Cumulative churn by month `t` is `1 - S(t)`.

Look first at the quick check example (`S0(12) = 0.64`, `HR = 0.50`, giving `S1(12) = 0.80`). Self-install cumulative churn is `1 - 0.64 = 36%`, while setup-call cumulative churn is `1 - 0.80 = 20%`. The ratio is `20 / 36 = 0.56`, not `0.50`.

Why? Because halving the instantaneous churn rate keeps more setup-call subscribers active in the risk pool longer, leaving more homes still exposed to canceling in later months. Watch the cumulative churn ratio on our 120-subscriber fiber model drift steadily upward from `0.50` toward `1.00` as time passes.

```r
# Compare cumulative churn (1 - S) across months 4 to 24 (1 dead zone)
library(survival)
# --- Same 120-subscriber fiber data ---
set.seed(13)
setup_call <- rep(c(0, 1), each = 60)
dead_zones <- ifelse(setup_call == 1, sample(0:3, 60, TRUE, c(0.10, 0.20, 0.35, 0.35)),
                     sample(0:3, 60, TRUE, c(0.40, 0.35, 0.15, 0.10)))
true_mo <- -log(runif(120)) / (0.042 * exp(-0.70 * setup_call + 0.45 * dead_zones))
cens_mo <- runif(120, 6, 24)
months <- round(pmin(true_mo, cens_mo, 24), 1)
months[months == 0] <- 0.2
canceled <- as.integer(true_mo <= pmin(cens_mo, 24))
fiber <- data.frame(months, canceled, setup_call, dead_zones)

fit_adj <- coxph(Surv(months, canceled) ~ setup_call + dead_zones, data = fiber)
m <- c(4, 8, 12, 16, 20, 24)
c0 <- 1 - summary(survfit(fit_adj, newdata = data.frame(setup_call = 0, dead_zones = 1)), times = m, extend = TRUE)$surv
c1 <- 1 - summary(survfit(fit_adj, newdata = data.frame(setup_call = 1, dead_zones = 1)), times = m, extend = TRUE)$surv
data.frame(month = m, churn_self = round(c0, 3), churn_call = round(c1, 3), ratio = round(c1 / c0, 3))
#>   month churn_self churn_call ratio
#> 1     4      0.266      0.143 0.538
#> 2     8      0.425      0.242 0.569
#> 3    12      0.523      0.309 0.591
#> 4    16      0.645      0.404 0.626
#> 5    20      0.690      0.443 0.642
#> 6    24      0.719      0.470 0.654
```

At month 4, when cumulative churn is still modest (`26.6%` for a 1-dead-zone home), the ratio is `0.538` (close to `0.50`). By month 24, `71.9%` of 1-dead-zone self-install homes have canceled compared with `47.0%` of comparable setup-call homes: a ratio of **0.654**, far above the naive `0.50` ratio (which would predict half of `71.9%`, or `36.0%`, canceled instead of `47.0%`).

The HR only approximates a cumulative risk ratio when total cancellations are very small.

=== step === concept
## Myth 2: HR = 0.50 Does Not Double Median Survival

Now test the second claim: "Customers stay twice as long." Median survival is the month when `S(t)` crosses `0.50`. Since `S1(t) = sqrt(S0(t))` when `HR = 0.50`, setup-call survival hits `0.50` at the exact month where self-install survival hits **0.25** (because `sqrt(0.25) = 0.50`).

If the monthly hazard never changed over time, cutting `S0` from `1.00` to `0.50` (month 12) and cutting the remaining survivors in half again from `0.50` to `0.25` (month 24) would take the same 12 months each, making the median double by coincidence.

Real fiber churn rarely stays flat: customers who struggle with Wi-Fi cancel in year 1, and happy customers cancel much more slowly afterward.

Suppose the baseline hazard drops in half after month 12, so self-install `S0` hits `0.50` at month 12 and takes **24 more months** to hit `0.25` at month 36. Setup-call median survival jumps to **month 36** (3x longer, not 2x), even though `HR = 0.50` at every instant.

<img src="www/lesson-diagrams/The-Cox-Model-and-What-a-Hazard-Ratio-Means/hr-misreadings.svg" alt="Two-panel chart showing Myth 1 where actual 24-month churn is 47.0% instead of 36.0% and Myth 2 where HR = 0.50 yields 36-month median survival instead of 24 months when hazard slows after year 1" class="lesson-diagram">

Read both panels together: Panel A compares actual month-24 churn (`47.0%`, ratio `0.65`) against the wrong `0.5x` guess (`36.0%`). Panel B shows the two-phase baseline where `S0` hits `0.25` at month 36, so `S1` crosses `0.50` at month 36 while `S1` at the wrong `2x` guess (month 24) still sits at `0.59`.

=== step === quiz
## Quick Check: Spot the Valid HR Statements

Suppose an adjusted Cox model reports `HR = 0.50` (95% CI: `0.29` to `0.87`) for the 15-minute Wi-Fi setup call compared with self-install, holding dead zones constant. Select every statement that is accurate.

::multi-select {"correct":[1,4], "gate":true, "ok":"Exactly right. HR = 0.50 compares instantaneous hazard rates and translates survival via S1(t) = S0(t)^0.50. It neither halves cumulative churn nor guarantees double the median survival.", "no":"Check both classic traps: a hazard ratio does not halve cumulative churn (72% does not become 36%), and median survival only doubles if baseline hazard stays completely flat over time."}
- At any given moment, active setup-call subscribers have half the instantaneous churn hazard of self-installers with the same dead-zone count.
- If 72% of self-installers cancel within 24 months, then exactly 36% of setup-call subscribers cancel within 24 months.
- Median time until cancellation is always exactly twice as long for setup-call subscribers, even if monthly churn slows after year 1.
- Survival probabilities follow `S1(t) = S0(t)^0.50`, so when `S0(t) = 0.64`, `S1(t) = 0.80`.
::hint Two of these four statements are accurate, and two match Myth 1 and Myth 2.
::hint Remember `S1(t) = S0(t)^HR`, so test `0.64^0.50` and `1 - 0.28^0.50`.

=== step === tryit
## Try It: Compute S1(t) and the Cumulative Churn Ratio

Using the month-24 baseline self-install survival `s0_24 = 0.281` and adjusted `hr = 0.50` (for 1 dead zone), fill in both `____` blanks to compute setup-call survival `s1_24` and the true cumulative churn ratio (setup-call cumulative churn divided by self-install cumulative churn).

```r
# Compute setup-call survival and the cumulative churn ratio at month 24
s0_24 <- 0.281
hr <- 0.50
s1_24 <- ____
churn_ratio <- ____
round(c(s1_24 = s1_24, churn_ratio = churn_ratio), 3)
```

::check {"regex":"^(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*s0_24[ \\t]*(?:<-|=)(?![=])[ \\t]*0?\\.2810*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;)*[ \\t]*s0_24[ \\t]*(?:<-|=)(?![=])(?![ \\t]*0?\\.2810*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*hr[ \\t]*(?:<-|=)(?![=])[ \\t]*0?\\.50*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n;]*;)*[ \\t]*hr[ \\t]*(?:<-|=)(?![=])(?![ \\t]*0?\\.50*[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*s1_24[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*s1_24[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*churn_ratio[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*churn_ratio[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*churn_ratio[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bs1_24\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*s1_24[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*s1_24[ \\t]*(?:<-|=)\\s*(?:(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])|[(]\\s*(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*churn_ratio[ \\t]*(?:<-|=)\\s*(?:(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:s1_24|[(]\\s*s1_24\\s*[)]|(?:(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])|[(]\\s*(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])\\s*[)]))\\s*[)]\\s*/\\s*[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:s0_24|0\\.281)\\s*[)]|[(]\\s*(?:s1_24|[(]\\s*s1_24\\s*[)]|(?:(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])|[(]\\s*(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])\\s*[)]))\\s*-\\s*1(?:\\.0+)?\\s*[)]\\s*/\\s*[(]\\s*(?:s0_24|0\\.281)\\s*-\\s*1(?:\\.0+)?\\s*[)])|[(]\\s*(?:[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:s1_24|[(]\\s*s1_24\\s*[)]|(?:(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])|[(]\\s*(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])\\s*[)]))\\s*[)]\\s*/\\s*[(]\\s*1(?:\\.0+)?\\s*-\\s*(?:s0_24|0\\.281)\\s*[)]|[(]\\s*(?:s1_24|[(]\\s*s1_24\\s*[)]|(?:(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])|[(]\\s*(?:(?:(?:s0_24|0\\.281)|[(]\\s*(?:s0_24|0\\.281)\\s*[)])\\s*(?:\\^|\\*\\*)\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])|(?:base::)?sqrt\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?exp\\s*[(]\\s*(?:(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)])\\s*\\*\\s*(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]|(?:base::)?log\\s*[(]\\s*(?:s0_24|0\\.281)\\s*[)]\\s*\\*\\s*(?:hr|0?\\.50*|[(]\\s*(?:hr|0?\\.50*|1\\s*/\\s*2)\\s*[)]))\\s*[)])\\s*[)]))\\s*-\\s*1(?:\\.0+)?\\s*[)]\\s*/\\s*[(]\\s*(?:s0_24|0\\.281)\\s*-\\s*1(?:\\.0+)?\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Correct. s1_24 is 0.530 (so 47.0% canceled) and the cumulative churn ratio is 0.654, not 0.500.","no":"Raise s0_24 to the power hr for s1_24, then divide setup-call cumulative churn (1 - s1_24) by self-install cumulative churn (1 - s0_24)."}
::hint Use the `^` operator to raise `s0_24` to the power `hr`.
::hint Cumulative churn equals `1` minus survival for each group, so put the setup-call churn in the numerator and self-install churn in the denominator.
::solution
```r
# Compute setup-call survival and the cumulative churn ratio at month 24
s0_24 <- 0.281
hr <- 0.50
s1_24 <- s0_24^hr
churn_ratio <- (1 - s1_24) / (1 - s0_24)
round(c(s1_24 = s1_24, churn_ratio = churn_ratio), 3)
```

=== step === concept
## What You Can Tell Your Product Lead

Return to the Monday meeting with one crisp, defensible summary built directly from the 120-subscriber fiber data:

| Quantity | Result | Accurate takeaway |
|---|---|---|
| Raw totals | `34/60` vs. `33/60` | Misleading: ignores censoring and dead-zone imbalance |
| Unadjusted Cox model | `HR = 0.86` (95% CI `0.53` to `1.39`) | Inconclusive: interval spans `1.0` |
| Adjusted Cox model | `HR = 0.50` (95% CI `0.29` to `0.87`) | Halves the instantaneous churn rate at equal dead zones |
| Month-24 churn (1 dead zone) | `71.9%` vs. `47.0%` | Cumulative churn ratio is `0.65`, not `0.50` |
| Median survival (slowing hazard) | Depends on `h0(t)` shape | Does not automatically double when `HR = 0.50` |

One important assumption underpins every number above: this model treats `HR` as constant across all 24 months. Checking whether that assumption holds on real data requires a separate diagnostic check before rolling out the call to every home.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Cox, D. R. (1972). Regression Models and Life-Tables. *Journal of the Royal Statistical Society: Series B (Methodological)*, 34(2), 187-220. [https://doi.org/10.1111/j.2517-6161.1972.tb00899.x](https://doi.org/10.1111/j.2517-6161.1972.tb00899.x)
- Cox, D. R. (1975). Partial likelihood. *Biometrika*, 62(2), 269-276. [https://doi.org/10.1093/biomet/62.2.269](https://doi.org/10.1093/biomet/62.2.269)
- Therneau, T. M., & Grambsch, P. M. (2000). *Modeling Survival Data: Extending the Cox Model*. Springer. [https://doi.org/10.1007/978-1-4757-3294-8](https://doi.org/10.1007/978-1-4757-3294-8)
- Therneau, T. M. `survival` package on CRAN. [https://cran.r-project.org/package=survival](https://cran.r-project.org/package=survival)

=== step === complete
## Lesson Complete

You traced how the Cox partial likelihood uses only cancellation order and active risk sets so `h0(t)` cancels out, then scaled that logic from 5 subscribers to 120 with `coxph(Surv(months, canceled) ~ setup_call + dead_zones)`.

You read `coef`, `exp(coef)` hazard ratios, and 95% confidence intervals with `confint()`, and translated `HR = 0.50` via `S1(t) = S0(t)^HR` without confusing it for a cumulative churn ratio or a median survival ratio.
