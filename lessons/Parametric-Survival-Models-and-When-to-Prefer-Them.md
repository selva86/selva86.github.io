---
title: "Survival and Event History Analysis Lesson 6: Parametric Survival Models"
description: "Match exponential, Weibull, and log-normal hazard shapes to failure data, fit them with survival::survreg(), interpret time ratios, compare AIC and KM fit, and forecast past follow-up."
slug: "Parametric-Survival-Models-and-When-to-Prefer-Them"
catalog_blurb: "Fit exponential, Weibull, and log-normal models to forecast beyond follow-up."
post_type: "LESSON"
webr: true
mathjax: false
lesson_access: "pro"
curriculum_id: "4.140.6"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "6"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "Covariates-That-Change-During-Follow-Up"
course_next: "Competing-Risks-and-Why-Kaplan-Meier-Overstates"
target_minutes: "12"
---

=== step === cover
## Parametric Survival Models

<img src="www/lesson-scenes/Parametric-Survival-Models-and-When-to-Prefer-Them.webp" alt="A solar micro-inverter connected to a solid green survival curve that stops at a vertical dashed cutoff line, splitting into three diverging dashed forecast curves beyond the test window" class="lesson-scene-img">

A rooftop solar company stress-tests 200 micro-inverters under heavy heat cycling for 18 months, split evenly between standard and weather-sealed housings. By month 18, 55 standard units have failed, while only 18 sealed units have failed.

Finance now needs to price a 36-month warranty on the sealed batch. Kaplan-Meier curves and a Cox model both stop flat at month 18, so neither can report a median lifetime for a sealed unit or survival at month 36.

A parametric survival model extends the curve forward, yet three standard choices that all sit near 80% survival at month 18 forecast anywhere from 36% to 67% at month 36.

How do you choose a survival model that can forecast past follow-up without trusting a confident but wrong extrapolation?

=== step === concept
## Why Kaplan-Meier and Cox Stop at the Finish Line

In an 18-month test, every observation stops at or before month 18. Kaplan-Meier only drops when a failure actually happens, and Cox leaves the baseline hazard unspecified as step jumps at observed failure times. Neither writes a formula for month 19 or month 36.

Let's simulate the 200-unit micro-inverter dataset in R so we can inspect that cutoff firsthand. `set.seed(73)` locks the random draws so every run matches. `rweibull(..., shape = 2.3, scale = ...)` is a heat-wear failure simulator whose `shape` and `scale` we unpack shortly.

`pmin(18, runif(200, min = 14, max = 28))` simulates a few early dropouts between months 14 and 18 plus the end-of-study cutoff at month 18. Then `pmin(true_t, cens_t)` records whichever came first, and `as.integer(true_t <= cens_t)` marks `1` for failed and `0` for censored.

```r
# Simulate the 200-unit micro-inverter dataset
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)
head(inv, 4)
#>   months failed  housing
#> 1   18.0      0 standard
#> 2   15.5      0 standard
#> 3   17.5      1 standard
#> 4   17.3      1 standard
table(inv$housing, inv$failed)
#>           
#>             0  1
#>   standard 45 55
#>   sealed   82 18
```

Row 2 dropped out early at month 15.5 (`failed = 0`), while row 1 ran until the month-18 cutoff. In total, 55 standard units and 18 sealed units failed during the test.

=== step === concept
## Fitting Kaplan-Meier and Hitting the Cutoff

Now let's fit Kaplan-Meier curves to `inv` with `survfit()`, then check `summary(km, times = 18)` and `max(km$time)`.

```r
# Fit Kaplan-Meier curves and check survival at month 18
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)
km <- survfit(Surv(months, failed) ~ housing, data = inv)
km
#> Call: survfit(formula = Surv(months, failed) ~ housing, data = inv)
#>
#>                    n events median 0.95LCL 0.95UCL
#> housing=standard 100     55   16.4    15.5      NA
#> housing=sealed   100     18     NA      NA      NA
summary(km, times = 18)
#> Call: survfit(formula = Surv(months, failed) ~ housing, data = inv)
#>
#>                 housing=standard
#>         time       n.risk      n.event     survival      std.err lower 95% CI
#>      18.0000      29.0000      55.0000       0.4132       0.0525       0.3221
#> upper 95% CI
#>       0.5301
#>
#>                 housing=sealed
#>         time       n.risk      n.event     survival      std.err lower 95% CI
#>      18.0000      55.0000      18.0000       0.8047       0.0419       0.7266
#> upper 95% CI
#>       0.8912
#>
max(km$time)
#> [1] 18
```

Read the two `median` entries: standard units hit 50% survival at 16.4 months, while sealed units print `NA`. In `summary(km, times = 18)`, sealed survival is `0.8047` (80.5%), slightly below `82%` (`100 - 18`) because 27 sealed units dropped out early between months 14 and 18 before the cutoff (`n.risk = 55`).

And look at `max(km$time)`: it stops dead at `18`. A **parametric survival model** solves that cutoff by assuming a smooth mathematical curve for the failure rate over time. Once R fits that curve's parameters from months 0 to 18, it can evaluate survival at any future time `t`, including month 36.

=== step === quiz
## Quick Check: Why Parametric Models Extrapolate

Why can a parametric survival model give a 36-month forecast from an 18-month test while Kaplan-Meier and Cox cannot?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Committing to a smooth hazard formula lets the model evaluate survival at any future month, though that forecast is only as trustworthy as the assumed shape.", "no":"Look at what Kaplan-Meier and Cox leave unspecified: they have no formula for the baseline hazard past the last observed time."}
- It collects extra failure times from later months automatically.
- It assumes a smooth mathematical formula for the hazard over time, so it can calculate survival past month 18.
- It removes censored units so every remaining inverter has an exact failure month.
- It replaces the time variable with each unit's housing label.
::hint Kaplan-Meier only steps down at observed failure dates.
::hint Ask what extra assumption lets you draw a curve past month 18.

=== step === concept
## Three Classic Hazard Shapes

If forecasting past month 18 depends on choosing a hazard formula, start with three classic shapes. Different hardware breaks in different ways, and each breakdown pattern has a signature hazard shape (the instantaneous risk of failing at age `t` given survival so far):

<img src="www/lesson-diagrams/Parametric-Survival-Models-and-When-to-Prefer-Them/hazard-shapes.svg" alt="Three side-by-side hazard panels: flat horizontal exponential curve, rising and falling Weibull curves, and a hump-shaped log-normal curve that peaks early and declines" class="lesson-diagram">

- Random voltage spikes hit new and old inverters equally, so risk stays flat over time. That flat curve is the **exponential** distribution.
- Heat cycles gradually crack solder joints, pushing risk steadily upward; conversely, weak factory units can fail right away (early burn-in), so risk drops steadily for survivors. A curve that only rises or only falls is the **Weibull** distribution (the flat case is the exponential distribution).
- A thermal-cycling defect can strike marginal units most heavily around month 6 to 10, leaving rugged units that fail less often later. That rise-then-fall curve is the **log-normal** distribution.

=== step === quiz
## Match Each Failure Story to Its Family

Connect each real-world risk pattern to the parametric distribution that assumes that hazard shape.

::match {"gate":true, "prompt":"Match each failure pattern to the right parametric family.", "pairs":[["Risk stays flat at every age (random voltage spikes)","Exponential"],["Risk rises steadily with wear or falls steadily after burn-in","Weibull"],["Risk climbs to an early peak, then falls for survivors","Log-normal"]], "ok":"Spot on. Constant = exponential, monotonic rising or falling = Weibull, and hump-shaped = log-normal.", "no":"Focus on direction: flat across all ages, moving steadily one way, or rising to a peak and dropping back down."}
::hint Only one family can form a peak and then slope back downward.
::hint Exponential is the special flat case where age does not change the risk.

=== step === concept
## Fitting All Three Models in R

In `survival`, `survreg()` fits parametric survival models using the same `Surv(months, failed) ~ housing` formula you already use with `coxph()`. You only add one argument: `dist` set to `"exponential"`, `"weibull"`, or `"lognormal"` (note there is no hyphen in `"lognormal"`).

Let's fit all three families to the 200 micro-inverters and inspect `summary(fit_weib)`.

```r
# Fit exponential, Weibull, and log-normal models with survreg()
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)

fit_exp  <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "exponential")
fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
fit_ln   <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "lognormal")
summary(fit_weib)
#>
#> Call:
#> survreg(formula = Surv(months, failed) ~ housing, data = inv,
#>     dist = "weibull")
#>                 Value Std. Error     z       p
#> (Intercept)    2.9627     0.0642 46.13 < 2e-16
#> housingsealed  0.6165     0.1365  4.52 6.3e-06
#> Log(scale)    -0.7961     0.1082 -7.36 1.9e-13
#>
#> Scale= 0.451
#>
#> Weibull distribution
#> Loglik(model)= -311.4   Loglik(intercept only)= -326.4
#> 	Chisq= 29.92 on 1 degrees of freedom, p= 4.5e-08
#> Number of Newton-Raphson Iterations: 5
#> n= 200
```

Unlike Cox, which models risk per month (hazard), `survreg()` models `log(time)` directly. That sets up the sign-flip comparison next and the `Scale` parameter right after, so three rows matter in `summary(fit_weib)`:

- `(Intercept) = 2.9627` sets the baseline log-time level for `standard` units.
- `housingsealed = 0.6165` (`p = 6.3e-06`) is the effect of switching to sealed housing on the log-time scale.
- `Scale = 0.451` (with `Log(scale) = -0.7961`) controls whether the hazard rises, stays flat, or falls.

=== step === concept
## Why Sealed Has a Positive Coefficient

In a Cox model, a protective upgrade gives a *negative* coefficient and a hazard ratio below 1. Here, `housingsealed` is *positive* (`0.6165`). That sign flip is the single easiest mistake to make with `survreg()`.

<img src="www/lesson-diagrams/Parametric-Survival-Models-and-When-to-Prefer-Them/aft-time-stretch.webp" alt="A standard micro-inverter with a short kraft tan bar ending at an amber cap above a weather-sealed emerald-trimmed micro-inverter extending a green arrow nearly twice as far past a vertical dashed line" data-caption="AFT stretches survival time horizontally: sealed (green) lasts nearly twice as long as standard (tan), making TR above 1 protective." class="lesson-intuition-img">

Compare `coxph()` and `survreg()` on the exact same 200 inverters. Note `unname()` simply strips the extra column label so both printed names stay neat.

```r
# Compare Cox hazard ratio (HR) against Weibull time ratio (TR)
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100), levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1), failed = as.integer(true_t <= cens_t), housing)
fit_cox <- coxph(Surv(months, failed) ~ housing, data = inv)
fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
cox_hr <- unname(exp(coef(fit_cox)["housingsealed"]))
weib_tr <- unname(exp(coef(fit_weib)["housingsealed"]))
round(c(cox_HR = cox_hr, weib_TR = weib_tr), 3)
#>  cox_HR weib_TR
#>   0.256   1.853
round(exp(confint(fit_weib)["housingsealed", ]), 2)
#>  2.5 % 97.5 %
#>   1.42   2.42
```

Why do they point opposite ways? Cox multiplies the **hazard** (risk per month): `HR = 0.256` means lower risk at any moment. `survreg()` uses the accelerated failure time (AFT) form, which models `log(time)`, so `exp(coef)` multiplies **survival time** directly.

That multiplier is a **time ratio**: `TR = 1.853` (95% CI: 1.42 to 2.42) means sealed inverters last about 1.85 times as long as standard inverters at every survival milestone. So `TR` above 1 is protective (opposite of a Cox `HR` above 1, which means higher risk).

Because HR measures risk per month and TR measures stretched time, they are on different scales and are not exact reciprocals (`1 / 0.256` is about `3.91`, not `1.85`).

=== step === quiz
## Predict the Meaning of a Time Ratio

Suppose a separate test compares budget housings against standard housings with `survreg(..., dist = "weibull")`. What does `0.70` mean here?

::predict {"correct":2, "gate":true, "code":"exp(coef(fit_new)[\"housingbudget\"])  # returns 0.70", "ok":"Correct. In an AFT model, exp(coef) multiplies survival time, so 0.70 means 30% shorter survival times, which is worse.", "no":"Remember survreg() works on log(time), not log(hazard). A multiplier below 1 shrinks survival time."}
- Budget units have 30% lower failure risk than standard units.
- Budget units survive 0.70 times as long as standard units (shorter lifetimes).
- Budget units are 70% less likely to fail before month 18.
::hint Does survreg() return a hazard ratio or a time ratio?
::hint Multiply a 20-month median lifetime by 0.70 to see which direction it moves.

=== step === concept
## Reading Weibull Scale as Hazard Shape

Earlier, `summary(fit_weib)` printed `Scale = 0.451` and `Log(scale) = -0.7961` (`z = -7.36`, `p = 1.9e-13`). Base R's Weibull functions describe that same curve using `shape`, which is the reciprocal: `1 / fit_weib$scale`.

```r
# Convert survreg()'s scale into the Weibull shape parameter
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)

fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
round(c(scale = fit_weib$scale, shape = 1 / fit_weib$scale), 3)
#> scale shape
#> 0.451 2.217
```

Here is the three-way rule to keep handy:

- `fit$scale` below 1 means `shape` is above 1: **rising hazard** (wear-out). Here `0.451` gives `shape = 2.217`, so risk climbs steeply with heat cycles.
- `fit$scale` equal to 1 means `shape` is 1: **flat hazard** (exact same model as exponential, where R locks `scale = 1`).
- `fit$scale` above 1 means `shape` is below 1: **falling hazard** (early burn-in failures).

Because `Log(scale)` tests whether `log(scale) = 0` (meaning `scale = 1`, flat hazard), `p = 1.9e-13` strongly rejects a constant failure rate for these inverters.

=== step === quiz
## Quick Check: Scale, Shape, and Time Ratio

Fill in the three blanks so the statement matches `survival::survreg()`.

::fill-blank {"gate":true, "prompt":"In survival::survreg(), a Weibull scale below 1 means shape (1 / scale) is ___ 1, so the hazard is ___. Meanwhile, a time ratio above 1 means survival times are ___.", "blanks":["above","rising","longer"], "bank":["above","below","rising","falling","longer","shorter"], "ok":"Clean sweep. Small scale means large shape (above 1, rising wear-out hazard), and a time ratio above 1 stretches survival times longer.", "no":"Check the reciprocal: 1 divided by a number below 1 is above 1. Then recall that survreg() scales time, not hazard."}
::hint Try plugging scale = 0.5 into 1 / scale to check the first blank.
::hint Multiply a 16-month median by a time ratio of 1.85 to confirm the third blank.

=== step === concept
## Comparing the Three Models With AIC

Weibull rejected a flat hazard on its own. Now let's compare all three candidate families from earlier side by side with `AIC()`.

Because `fit_exp`, `fit_weib`, and `fit_ln` all fit the exact same `Surv(months, failed)` response (same 200 units, same censoring), you can compare them directly with `AIC()`. Lower AIC indicates a better balance between fit and parameter count.

Here we subtract `min(tbl$AIC)` to print the gap above the winning model.

```r
# Compare exponential, Weibull, and log-normal models via AIC
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)

fit_exp  <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "exponential")
fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
fit_ln   <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "lognormal")

tbl <- AIC(fit_exp, fit_weib, fit_ln)
tbl$delta <- round(tbl$AIC - min(tbl$AIC), 1)
tbl
#>          df      AIC delta
#> fit_exp   2 667.8115  39.0
#> fit_weib  3 628.8551   0.0
#> fit_ln    3 635.6389   6.8
```

Notice `df`: exponential uses 2 parameters (`Intercept` and `housingsealed`, because `scale` is fixed at 1), while Weibull and log-normal each use 3 (`scale` is estimated).

Even after paying that 1-parameter penalty, Weibull beats exponential by 39.0 points and log-normal by 6.8 points, both clearly beyond the usual 2- to 4-point rule of thumb (where gaps of 2 to 4 points or less leave models roughly tied).

One crucial boundary: **AIC only judges fit inside months 0 to 18.** Always pair it with a visual Kaplan-Meier overlay.

=== step === concept
## Overlaying Parametric Curves on Kaplan-Meier

Numbers in an AIC table do not show *where* a model misses. Plotting the Kaplan-Meier step curve against all three fitted curves reveals both in-window fit and out-of-window disagreement:

<img src="www/lesson-diagrams/Parametric-Survival-Models-and-When-to-Prefer-Them/km-overlay-extrapolation.svg" alt="Two side-by-side survival plots for standard and sealed micro-inverters from month 0 to 36: Kaplan-Meier stops at month 18 inside the shaded test window, while Weibull hugs the steps and exponential and log-normal bend higher in the unshaded forecast window" class="lesson-diagram">

- On **standard housing** (left), exponential visibly bends the wrong way inside the test window: it drops too fast early (79% vs 94% KM at month 6), then sits too high at month 18 (49% vs 41% KM). Weibull hugs the step curve from start to finish.
- On **sealed housing** (right), notice the hidden trap: all three curves sit between 79.7% and 81.9% at month 18, looking nearly indistinguishable. By month 36, exponential predicts 67% surviving, log-normal 47%, and Weibull 36%.

Inside the test window, models can agree closely and still diverge by 31 percentage points once you step outside it.

=== step === quiz
## Check Your Model-Selection Thinking

Select every statement that is true about comparing parametric survival models with AIC and a Kaplan-Meier overlay.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Exactly right. All three share the same outcome for AIC(), exponential has one fewer free parameter, and close agreement at month 18 does not stop curves from splitting sharply at month 36.", "no":"Check which claims overpromise: AIC only reads observed follow-up (months 0 to 18), and Cox still stops at month 18."}
- AIC() compares exponential, Weibull, and log-normal directly because they share the same Surv(months, failed) outcome.
- Two parametric models that sit within about 2 percentage points at month 18 can still disagree by 30 points at month 36.
- A lower AIC guarantees the month-36 extrapolation is exact even if the failure mechanism changes later.
- Exponential pays a smaller parameter penalty in AIC because its scale is fixed at 1.
- Switching back to coxph() lets you extrapolate safely to month 36 without choosing a shape.
::hint Ask which statements respect what data you actually observed (months 0 to 18).
::hint There are three true statements here.

=== step === concept
## Forecasting Median Survival Time

The simplest forecast from `survreg()` comes straight from `predict()` with `type = "quantile"` and `p = 0.5`. That returns the predicted time by which half the units have failed (the median lifetime).

Let's compare all three models for both housings.

```r
# Predict median survival times (p = 0.5) for both housings
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100), levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1), failed = as.integer(true_t <= cens_t), housing)
fit_exp  <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "exponential")
fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
fit_ln   <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "lognormal")
nd <- data.frame(housing = factor(c("standard", "sealed"), levels = c("standard", "sealed")))
data.frame(housing = nd$housing,
           exp_med = round(predict(fit_exp, nd, type = "quantile", p = 0.5), 1),
           weib_med = round(predict(fit_weib, nd, type = "quantile", p = 0.5), 1),
           ln_med = round(predict(fit_ln, nd, type = "quantile", p = 0.5), 1))
#>    housing exp_med weib_med ln_med
#> 1 standard    17.6     16.4   16.9
#> 2   sealed    62.5     30.4   33.9
```

Read the `sealed` row carefully: Kaplan-Meier printed `NA`, yet Weibull predicts a median of 30.4 months and log-normal predicts 33.9 months. Exponential wildly inflates it to 62.5 months because it assumes hazard never rises.

=== step === quiz
## Estimate the Sealed Median From the Time Ratio

Under the Weibull fit, standard units have a median survival of 16.4 months, and the sealed time ratio is 1.853. Slide to estimate the sealed units' median survival time (in months).

::slider-guess {"gate":true, "min":15, "max":45, "step":0.5, "start":22, "answer":30.4, "tol":1.5, "label":"Sealed Weibull median survival", "unit":" months", "ok":"Nailed it. 16.4 times 1.853 equals 30.4 months, because a time ratio scales every survival quantile by the same factor.", "no":"Multiply the standard median (16.4 months) by the Weibull time ratio (1.853)."}
::hint Time ratios scale quantiles directly: sealed median = standard median times TR.
::hint Try 16.4 times 1.85 in your head (16.4 + 0.85 times 16.4).

=== step === concept
## Forecasting 36-Month Survival Probability

Medians tell you when half fail. Finance asked a different question: **what percentage of sealed inverters are still running at month 36?**

<img src="www/lesson-diagrams/Parametric-Survival-Models-and-When-to-Prefer-Them/survival-tail-split.webp" alt="A right-skewed failure-time curve split by a vertical dashed line with an amber dot into a larger warm kraft tan region on the left and a smaller deep emerald green tail on the right" data-caption="Default pweibull() returns the tan left bulk (failed); setting lower.tail = FALSE returns the green right tail (still surviving)." class="lesson-intuition-img">

To get survival at a fixed month `t`, extract the linear predictor `lp` with `predict(fit_weib, nd_sealed, type = "lp")`. Here `lp` is the model's predicted log-time: `(Intercept) + housingsealed`, so `exp(lp)` converts it back into months. Then pass it to base R's `pweibull()` using two rules:

- `survreg()` parameterizes Weibull as `shape = 1 / fit_weib$scale` and `scale = exp(lp)`.
- By default, `pweibull(36, ...)` returns the fraction that **failed** by month 36. Adding `lower.tail = FALSE` returns the fraction **still surviving** past month 36.

First we verify with `qweibull(0.5, ...)` (the Weibull quantile function) that those exact arguments reproduce the 30.4-month median, then we forecast month 36.

```r
# Convert Weibull survreg() output to a 36-month survival probability
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)

fit_weib  <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
nd_sealed <- data.frame(housing = factor("sealed", levels = c("standard", "sealed")))
lp_w      <- predict(fit_weib, nd_sealed, type = "lp")
med_check <- qweibull(0.5, shape = 1 / fit_weib$scale, scale = exp(lp_w))
surv_36   <- pweibull(36, shape = 1 / fit_weib$scale, scale = exp(lp_w), lower.tail = FALSE)
round(c(median_check = med_check, surv_36_pct = 100 * surv_36, fail_36_pct = 100 * (1 - surv_36)), 1)
#> median_check  surv_36_pct  fail_36_pct
#>         30.4         36.4         63.6
```

`median_check` matches 30.4 exactly, confirming the conversion is wired right. Under the winning Weibull model, **36.4%** of sealed inverters are still running at month 36, meaning **63.6%** (about 64 per 100 units) are expected to fail under this heavy heat-stress profile.

=== step === quiz
## Watch Out for the type = "response" Trap

Now that you know `lp` is predicted log-time, watch for a common `predict.survreg()` mistake. For our sealed units, the Weibull median is 30.4 months and the mean is 31.7 months, yet `type = "response"` returns **35.8 months**. What is `35.8` actually measuring?

::predict {"correct":2, "gate":true, "code":"predict(fit_weib, nd_sealed, type = \"response\")  # returns 35.8", "ok":"Exact catch. For Weibull, type = \"response\" returns exp(lp), the characteristic life where 1 - exp(-1) = 63.2% have failed, not the median (30.4) and not the mean (31.7). Always use type = \"quantile\", p = 0.5 for medians.", "no":"Look at where 35.8 sits: past both the median (30.4) and the mean (31.7). Recall survreg() sets scale = exp(lp), where 1 - exp(-1) = 63.2% have failed."}
- The median survival time after adjusting for early dropouts.
- The Weibull characteristic life, exp(lp), where 63.2% of units have failed.
- The average (mean) lifetime across all 100 sealed inverters.
::hint Compare 35.8 against the median (30.4) and mean (31.7): it is larger than both.
::hint For Weibull, exp(lp) marks the time where 1 - exp(-1) = 63.2% have failed.

=== step === concept
## Comparing All Three 36-Month Forecasts Side by Side

Each base R family expects its own scale parameter: exponential wants a failure rate per month (`rate = 1 / exp(lp)`), while log-normal operates directly on the log scale (`meanlog = lp` and `sdlog = fit_ln$scale`). Let's compute all three 36-month survival probabilities for sealed units together:

```r
# Compare 36-month survival and failure % across all three families
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100), levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1), failed = as.integer(true_t <= cens_t), housing)
fit_exp  <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "exponential")
fit_weib <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
fit_ln   <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "lognormal")
lp_e  <- predict(fit_exp,  data.frame(housing = "sealed"), type = "lp")
lp_w  <- predict(fit_weib, data.frame(housing = "sealed"), type = "lp")
lp_ln <- predict(fit_ln,   data.frame(housing = "sealed"), type = "lp")
s36 <- c(pexp(36, rate = 1 / exp(lp_e), lower.tail = FALSE), pweibull(36, shape = 1 / fit_weib$scale, scale = exp(lp_w), lower.tail = FALSE), plnorm(36, meanlog = lp_ln, sdlog = fit_ln$scale, lower.tail = FALSE))
data.frame(model = c("exponential", "weibull", "lognormal"), surv_36_pct = round(100 * s36, 1), fail_36_pct = round(100 * (1 - s36), 1))
#>         model surv_36_pct fail_36_pct
#> 1 exponential        67.1        32.9
#> 2     weibull        36.4        63.6
#> 3   lognormal        46.9        53.1
```

Keep this quick conversion table nearby whenever you move from `survreg()` to base R:

| `dist` | Base R survival call | Spread / shape | Location |
|---|---|---|---|
| `"exponential"` | `pexp(t, rate = ..., lower.tail = FALSE)` | fixed (`scale = 1`) | `rate = 1 / exp(lp)` |
| `"weibull"` | `pweibull(t, shape = ..., scale = ..., lower.tail = FALSE)` | `shape = 1 / fit$scale` | `scale = exp(lp)` |
| `"lognormal"` | `plnorm(t, meanlog = ..., sdlog = ..., lower.tail = FALSE)` | `sdlog = fit$scale` | `meanlog = lp` |

For 100 sealed inverters, exponential would budget for 33 replacements, log-normal for 53, and Weibull (winning AIC and KM fit) for 64.

=== step === widget
## Explore the 36-Month Forecast Gap

Switch from bar (showing full magnitude from 0%, where exponential nearly doubles Weibull) to point to isolate the 30.7-point vertical gap between Weibull (36.4%) and exponential (67.1%). Every model saw the exact same 18-month dataset.

::widget chart-plotter {"data":[{"x":"Exponential","y":67.1},{"x":"Log-Normal","y":46.9},{"x":"Weibull","y":36.4}],"geoms":["bar","point"],"x":"model","y":"survival_36m_pct"}

Picking exponential instead of Weibull nearly doubles the predicted 36-month survival (67.1% vs 36.4%), because it assumes the failure rate stops climbing after month 18.

=== step === tryit
## Your Turn: Fit Weibull and Forecast Month 24

Finance also wants an intermediate checkpoint: what fraction of sealed micro-inverters are predicted to survive past **month 24**?

Replace both `____` blanks below to (1) fit a Weibull model with `survreg()` and (2) pass the correct Weibull `shape` argument to `pweibull()`. Leave `lp_sealed` as written, and keep the other lines intact.

```r
# Fit a Weibull model and predict 24-month survival for sealed units
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)
nd_sealed <- data.frame(housing = factor("sealed", levels = c("standard", "sealed")))

fit_w <- survreg(Surv(months, failed) ~ housing, data = inv, dist = ____)
lp_sealed <- predict(fit_w, nd_sealed, type = "lp")
surv_24 <- pweibull(24, shape = ____, scale = exp(lp_sealed), lower.tail = FALSE)
round(surv_24, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?!(?:[^\\n]*\\n)*[ \\t]*> )(?![\\s\\S]*____)(?!(?:[^\\n]*\\n)*(?:[^#\\n;]*;)*[ \\t]*(fit_w|lp_sealed|surv_24)[ \\t]*(?:<<-|<-|=)(?![=])(?:[^#\\n;]*;(?:[^#\\n;]*;)*[ \\t]*|[^\\n]*\\n(?:[^\\n]*\\n)*(?:[^#\\n;]*;)*[ \\t]*)\\1[ \\t]*(?:<<-|<-|=)(?![=]))(?!(?:[^\\n]*\\n)*[^#\\n]*(?:->>|->)[ \\t]*(?:fit_w|lp_sealed|surv_24)\\b)(?=(?:[^\\n]*\\n)*(?:[^#\\n;]*;)*[ \\t]*fit_w[ \\t]*(?:<-|=)[ \\t]*(?:survival::)?survreg[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?inv[ \\t]*,[ \\t]*dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')|(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing[ \\t]*,[ \\t]*dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?inv|(?:data[ \\t]*=[ \\t]*)?inv[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing[ \\t]*,[ \\t]*dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')|dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?inv|dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?inv[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing|(?:data[ \\t]*=[ \\t]*)?inv[ \\t]*,[ \\t]*dist[ \\t]*=[ \\t]*(?:\"weibull\"|'weibull')[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?(?:survival::)?Surv[ \\t]*[(][ \\t]*(?:time[ \\t]*=[ \\t]*)?months[ \\t]*,[ \\t]*(?:event[ \\t]*=[ \\t]*)?failed[ \\t]*[)][ \\t]*~[ \\t]*housing)[ \\t]*[)][ \\t]*(?:;(?:[^#\\n;]*;)*[ \\t]*|(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n;]*;)*[ \\t]*)lp_sealed[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats|survival)::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?fit_w[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?nd_sealed[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"lp\"|'lp')|(?:object[ \\t]*=[ \\t]*)?fit_w[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"lp\"|'lp')[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?nd_sealed|(?:newdata[ \\t]*=[ \\t]*)?nd_sealed[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?fit_w[ \\t]*,[ \\t]*type[ \\t]*=[ \\t]*(?:\"lp\"|'lp'))[ \\t]*[)][ \\t]*(?:;(?:[^#\\n;]*;)*[ \\t]*|(?:#[^\\n]*)?\\n(?:[^\\n]*\\n)*?(?:[^#\\n;]*;)*[ \\t]*)surv_24[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?pweibull[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?24(?:\\.0)?[ \\t]*,[ \\t]*(?:(?:shape[ \\t]*=[ \\t]*)?(?:1(?:\\.0)?[ \\t]*/[ \\t]*(?:[(][ \\t]*fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*[)]|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D))|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1(?:\\.0)?[ \\t]*[)]|-1(?:\\.0)?))[ \\t]*,[ \\t]*(?:scale[ \\t]*=[ \\t]*)?exp[ \\t]*[(][ \\t]*lp_sealed[ \\t]*[)]|scale[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*lp_sealed[ \\t]*[)][ \\t]*,[ \\t]*shape[ \\t]*=[ \\t]*(?:1(?:\\.0)?[ \\t]*/[ \\t]*(?:[(][ \\t]*fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*[)]|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D))|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1(?:\\.0)?[ \\t]*[)]|-1(?:\\.0)?)))[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)[ \\t]*[)]|1(?:\\.0)?[ \\t]*-[ \\t]*(?:stats::)?pweibull[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?24(?:\\.0)?[ \\t]*,[ \\t]*(?:(?:shape[ \\t]*=[ \\t]*)?(?:1(?:\\.0)?[ \\t]*/[ \\t]*(?:[(][ \\t]*fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*[)]|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D))|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1(?:\\.0)?[ \\t]*[)]|-1(?:\\.0)?))[ \\t]*,[ \\t]*(?:scale[ \\t]*=[ \\t]*)?exp[ \\t]*[(][ \\t]*lp_sealed[ \\t]*[)]|scale[ \\t]*=[ \\t]*exp[ \\t]*[(][ \\t]*lp_sealed[ \\t]*[)][ \\t]*,[ \\t]*shape[ \\t]*=[ \\t]*(?:1(?:\\.0)?[ \\t]*/[ \\t]*(?:[(][ \\t]*fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*[)]|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D))|fit_w(?:\\$scale|\\x5B\\x5B(?:\"scale\"|'scale')\\x5D\\x5D)[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1(?:\\.0)?[ \\t]*[)]|-1(?:\\.0)?)))(?:[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. You fit the Weibull model and inverted fit_w$scale to get shape = 2.217, giving 66.3% survival (0.663) for sealed units at month 24.", "no":"Set dist to \"weibull\" (quoted) and pass 1 / fit_w$scale to shape, keeping lower.tail = FALSE."}
::hint Pass the string "weibull" to dist inside survreg().
::hint In base R's pweibull(), shape is the reciprocal of fit_w$scale: 1 / fit_w$scale.
::solution
```r
# Fit a Weibull model and predict 24-month survival for sealed units
library(survival)
set.seed(73)
housing <- factor(rep(c("standard", "sealed"), each = 100),
                  levels = c("standard", "sealed"))
true_t <- rweibull(200, shape = 2.3, scale = ifelse(housing == "sealed", 38, 24))
cens_t <- pmin(18, runif(200, min = 14, max = 28))
inv <- data.frame(months = round(pmin(true_t, cens_t), 1),
                  failed = as.integer(true_t <= cens_t), housing = housing)
nd_sealed <- data.frame(housing = factor("sealed", levels = c("standard", "sealed")))

fit_w <- survreg(Surv(months, failed) ~ housing, data = inv, dist = "weibull")
lp_sealed <- predict(fit_w, nd_sealed, type = "lp")
surv_24 <- pweibull(24, shape = 1 / fit_w$scale, scale = exp(lp_sealed), lower.tail = FALSE)
round(surv_24, 3)
#> [1] 0.663
```

=== step === concept
## When to Prefer Parametric Models (and When Not To)

Use parametric survival models (`survreg()`) when:

- You need smooth forecasts past your follow-up window (warranty pricing, reliability stock, lifetime medians).
- You want a direct time-ratio summary (`TR = exp(coef)`), telling stakeholders how many times longer a design lasts.
- Sample size is modest or censoring is heavy, making Kaplan-Meier curves jagged, and one family clearly passes both AIC and the KM overlay.

Stay with Kaplan-Meier or Cox instead when:

- Follow-up already covers every time horizon you need to decide on.
- The observed hazard looks irregular or multi-peaked, so no simple smooth curve fits the steps well.

One final reality check: a tight fit inside months 0 to 18 never guarantees physics stays unchanged at month 36. Always report a sensitivity range across plausible shapes (here Weibull 36.4% vs log-normal 46.9%, excluding exponential at 67.1% because it missed the KM curve and lost on AIC by 39.0 points) whenever a forecast crosses well past the data.

=== step === quiz
## Order the Parametric Survival Workflow

Arrange these four steps in the order you should run them when forecasting past follow-up.

::reorder {"gate":true, "prompt":"Drag each step into the right workflow order (top to bottom).", "ok":"That sequence keeps you honest: inspect the observed data first, fit candidates, check AIC and KM fit, and only then extrapolate with shape sensitivity noted.", "no":"Start by looking at the raw Kaplan-Meier curve before fitting parametric models, and check fit before trusting any forecast."}
- Plot Kaplan-Meier curves to inspect the observed pattern and see where follow-up ends.
- Fit exponential, Weibull, and log-normal models with survreg() on the same Surv() outcome.
- Compare AIC scores and overlay each fitted curve on Kaplan-Meier inside the observed window.
- Interpret time ratios and forecast past follow-up, noting sensitivity to the chosen shape.
::hint You should inspect observed survival before choosing candidate formulas.
::hint Extrapolating comes last, only after AIC and visual overlay checks.

=== step === quiz
## Final Scenario: When Models Tie Inside Follow-Up

On a 12-month field test of industrial valves, exponential (AIC = 410.2), Weibull (AIC = 409.5), and log-normal (AIC = 409.9) sit within 0.7 AIC points and all hug the Kaplan-Meier curve closely. At month 36, exponential predicts 62% survival while Weibull predicts 34%. What should you report?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Smart call. A 0.7-point AIC gap is noise, not proof of the true tail shape. Presenting the range honestly prevents overconfident warranty pricing.", "no":"Inside 12 months the data cannot distinguish these shapes; picking one blindly or falling back to Cox will not fix that uncertainty."}
- Commit to Weibull alone because 409.5 is the lowest AIC score.
- Switch to a Cox proportional-hazards model to forecast month 36 cleanly.
- Report the range across plausible shapes (34% to 62%) and flag that the 12-month test cannot distinguish the tails.
- Average the three AIC values to produce a single 36-month survival percentage.
::hint Remember the usual 2- to 4-point AIC difference rule for distinguishing models.
::hint Can Cox extrapolate past month 12?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Therneau, T. *survival: Survival Analysis (CRAN package manual)*. [CRAN survival PDF](https://cran.r-project.org/web/packages/survival/survival.pdf)
- R Documentation. *survreg: Regression for a Parametric Survival Model*. [stat.ethz.ch survreg reference](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survreg.html)
- R Documentation. *predict.survreg: Predicted Values for a survreg Object*. [stat.ethz.ch predict.survreg reference](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/predict.survreg.html)
- NIST/SEMATECH e-Handbook of Statistical Methods. *Section 8.1.6.2: Weibull Distribution*. [NIST Engineering Statistics Handbook](https://www.itl.nist.gov/div898/handbook/apr/section1/apr162.htm)

=== step === complete
## What You Can Now Do

You can now match exponential, Weibull, and log-normal models to constant, monotonic, and hump-shaped hazards, fit all three with `survival::survreg()`, and read `exp(coef)` as an accelerated failure time ratio (opposite direction from a Cox hazard ratio).

You can also compare shapes with `AIC()` and a Kaplan-Meier overlay, convert `survreg()` output into medians and out-of-window survival probabilities, and report shape sensitivity whenever forecasts reach past follow-up.
