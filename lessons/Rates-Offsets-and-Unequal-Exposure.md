---
title: "Generalized Linear Models Lesson 5: Rates, Offsets, and Exposure Time"
description: "Model count rates properly with offset(log(exposure)), interpret incidence rate ratios, avoid three classic mistakes, and predict standardized rates and custom windows in R."
catalog_blurb: "Model count rates properly using offsets for unequal exposure windows."
curriculum_id: "4.80.5"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "5"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "When-Your-Counts-Are-Too-Variable-for-Poisson"
course_next: "Outcomes-with-an-Order-and-Outcomes-Without"
lesson_access: "pro"
post_type: "LESSON"
webr: true
mathjax: true
target_minutes: "13"
keywords: "Poisson rate regression, offset, unequal exposure, incidence rate ratio, glm offset, log exposure, rate modeling in R"
---

=== step === cover
## Rates, Offsets, and Exposure Time

<img src="www/lesson-scenes/Rates-Offsets-and-Unequal-Exposure.svg" alt="A short 2,000 km diesel road with two crowded warning cones above a five-times-longer 10,000 km hybrid road with four widely spaced warning cones" class="lesson-scene-img">

Last quarter at Oakridge Delivery Fleet, a diesel backup van went to the repair shop **2** times. Over the same quarter, a newer hybrid van went in **4** times.

Someone circled those two counts on Monday's whiteboard and warned that the hybrids were breaking down twice as often. Then the dispatch lead pulled the odometers: the diesel van drove only **2,000** km, while the hybrid van drove **10,000** km.

The hybrid van logged twice the breakdowns, yet it drove five times farther.

When every van drives a different distance, how do you model breakdown risk instead of odometer mileage?

=== step === concept
## Dividing by Exposure Flips the Story

Before picking a model, divide each van's breakdown count by the distance it drove. Measuring distance in thousands of km (`km_k`) keeps the numbers easy to read:

- Diesel van: `2 / 2 = 1.0` breakdown per 1,000 km.
- Hybrid van: `4 / 10 = 0.4` breakdowns per 1,000 km.

The raw count pointed the wrong way because the two vans had unequal **exposure**, the opportunity window in which an event can happen (kilometers driven, staff-hours worked, or clinic days open). Dividing one van's observed count by its exposure gives an observed rate; the **incidence rate** our model targets is the expected number of events per unit of exposure.

| Van | Breakdowns | Distance (`km_k`) | Rate per 1,000 km |
| --- | ---: | ---: | ---: |
| Diesel backup | 2 | 2 | 1.0 |
| Newer hybrid | 4 | 10 | 0.4 |

Notice the reversal: on a per-kilometer basis, the hybrid van actually broke down less than half as often as the diesel van.

=== step === widget
## Bigger Odometers Bring Bigger Counts

Now widen the view from two vans to Oakridge's full quarter of 48 delivery vans (24 diesel, 24 hybrid). Below are 8 representative vans spanning `0.6` to `13.8` thousand km (the full 48-van fleet spans `0.6` to `14.0`).

Toggle from `bar` to `point` to switch from evenly spaced category bars to a true numeric `km_k` axis, and watch how the hybrid vans stretch much farther right while their raw counts trend higher.

::widget chart-plotter {"data":[{"x":0.6,"y":2,"fill":"diesel"},{"x":1.2,"y":1,"fill":"diesel"},{"x":2.4,"y":3,"fill":"diesel"},{"x":3.7,"y":2,"fill":"diesel"},{"x":5.6,"y":2,"fill":"hybrid"},{"x":8.5,"y":3,"fill":"hybrid"},{"x":11.9,"y":9,"fill":"hybrid"},{"x":13.8,"y":4,"fill":"hybrid"}],"geoms":["bar","point"],"x":"km_k","y":"breakdowns","code":{"bar":"ggplot(sample_vans, aes(factor(km_k), breakdowns, fill = fleet)) +\n  geom_col()","point":"ggplot(sample_vans, aes(km_k, breakdowns, color = fleet)) +\n  geom_point(size = 3)"}}

Across those 8 vans, raw breakdowns trend upward with distance driven, including a spike of 9 breakdowns at 11.9 thousand km (sample correlation `r = 0.70` across these 8 vans). Any model that ignores `km_k` will read odometer mileage as vehicle failure risk.

=== step === quiz
## Check: Compute the Rate

A regional shuttle van logs **6** roadside breakdowns while driving **12,000** km (`km_k = 12`). Estimate its breakdown rate per 1,000 km.

::slider-guess {"gate":true, "min":0, "max":2, "step":0.1, "start":1.0, "answer":0.5, "tol":0.05, "label":"Breakdowns per 1,000 km", "unit":" per 1k km", "ok":"Right: 6 breakdowns divided by 12 thousand km equals 0.5 breakdowns per 1,000 km.", "no":"Divide the count (6) by the exposure in thousands of km (12), not the other way around."}
::hint Exposure is 12 units of 1,000 km, not 12,000 units.
::hint Compute 6 divided by 12 to get the rate per 1,000 km.

=== step === concept
## The 48-Van Fleet Simulation

To see the pattern across the full quarter, simulate 24 diesel vans driving `0.5` to `4.0` thousand km (true rate `0.90` per 1,000 km) and 24 hybrid vans driving `5.0` to `15.0` thousand km (true rate `0.45`, true ratio `0.50`).

Inside `rpois()`, multiplying true rate by `km_k` sets each van's expected breakdowns. Then `tapply()` summarizes each fleet and `rbind()` stacks the rows.

```r
# Build the 48-van Oakridge dataset and compare raw counts vs rates
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

raw_mean <- tapply(vans$breakdowns, vans$fleet, mean)
km_mean <- tapply(vans$km_k, vans$fleet, mean)
total_bd <- tapply(vans$breakdowns, vans$fleet, sum)
total_km <- tapply(vans$km_k, vans$fleet, sum)
round(rbind(raw_mean, km_mean, total_bd, total_km, rate_1k = total_bd / total_km), 2)
#>          diesel hybrid
#> raw_mean   2.00   4.67
#> km_mean    2.06  10.71
#> total_bd  48.00 112.00
#> total_km  49.40 257.00
#> rate_1k    0.97   0.44
```

Notice raw counts favor diesel while per-1,000-km rates flip to hybrid; next, unpack all five rows side by side.

=== step === concept
## The Full Fleet Reversal

<img src="www/lesson-diagrams/Rates-Offsets-and-Unequal-Exposure/raw-vs-rate.svg" alt="Side-by-side bar chart comparing 48 Oakridge vans: raw mean breakdowns are 2.00 for diesel and 4.67 for hybrid, while breakdowns per 1,000 km flip to 0.97 for diesel and 0.44 for hybrid" class="lesson-diagram">

Look at the two stories inside the previous step's summary (charted above):

- `raw_mean`: hybrid vans averaged **4.67** breakdowns versus **2.00** for diesel vans, over twice as high.
- `km_mean`: hybrid vans drove **10.71** thousand km on average, **5.2** times farther than diesel vans (`2.06`).
- `total_bd` and `total_km`: diesel recorded **48** breakdowns in **49.40** thousand km, while hybrid recorded **112** in **257.00** thousand km.
- `rate_1k`: dividing totals flips the verdict to **0.97** for diesel and **0.44** for hybrid, a ratio of `0.449` from the unrounded totals (`(112 / 257.0) / (48 / 49.4)`), close to the simulated `0.50`.

=== step === concept
## Mistake 1: Modeling Raw Counts

A standard Poisson GLM uses a log link (`family = poisson`) to model expected counts. What happens if we fit `breakdowns ~ fleet` without telling `glm()` how far each van drove?

```r
# Mistake 1: fit a Poisson GLM to raw counts, ignoring km_k
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_raw <- glm(breakdowns ~ fleet, family = poisson, data = vans)
round(exp(coef(m_raw)), 3)
#> (Intercept) fleethybrid 
#>       2.000       2.333
round(summary(m_raw)$coefficients[, c("Estimate", "Pr(>|z|)")], 6)
#>             Estimate Pr(>|z|)
#> (Intercept) 0.693147    2e-06
#> fleethybrid 0.847298    1e-06
```

`exp(coef(m_raw))` reports **2.000** expected breakdowns for a diesel van (the baseline group) and **2.333** times as many for a hybrid van (`112 / 48 = 2.333`, from the unrounded fleet means `4.667 / 2.000`). The p-value (`Pr(>|z|) = 1e-06`) makes that backwards claim look ironclad, purely because the model never saw `km_k`.

=== step === quiz
## Check: Why Raw Counts Mislead

Clinic A logged 15 needle-stick injuries across 10,000 staff-hours. Clinic B logged 9 injuries across 3,000 staff-hours. A Poisson GLM fitted to raw injury counts with no exposure variable says Clinic A has higher risk. Why is that conclusion wrong?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly: without exposure, the Poisson GLM compares raw totals (15 vs 9) and ignores that Clinic A worked more than three times as many staff-hours (rate 1.5 vs 3.0 per 1,000 hours).", "no":"Compare both the injury counts and the staff-hours worked: raw totals rise with exposure even when risk per hour is lower."}
- A Poisson model cannot handle counts above 10 without switching to linear regression.
- The model ignores staff-hours, so it mistakes Clinic A's larger workload for higher per-hour risk.
- Clinic B should be dropped because it has fewer than 10 injuries.
::hint Divide each clinic's injuries by its thousands of staff-hours to see the true risk order.
::hint Clinic A worked 10 thousand hours while Clinic B worked only 3 thousand hours.

=== step === concept
## Turning a Count Model Into a Rate Model

Think about how counts scale with exposure when true risk stays constant. Double a van's kilometers driven, and its expected breakdowns double. Drive five times as far, and expected breakdowns multiply by five.

That exact 1-to-1 scaling lets us turn a Poisson count model into a true rate model using log rules. Start with the log of the expected rate, where $Y$ is the breakdown count and $\beta_0 + \beta_1 x$ is the linear predictor:

$$\log\!\left(\frac{E[Y]}{\text{exposure}}\right) = \beta_0 + \beta_1 x$$

Apply the log quotient rule, $\log(a / b) = \log(a) - \log(b)$:

$$\log(E[Y]) - \log(\text{exposure}) = \beta_0 + \beta_1 x$$

Add $\log(\text{exposure})$ to both sides so $\log(E[Y])$ sits alone on the left:

$$\log(E[Y]) = \beta_0 + \beta_1 x + 1 \cdot \log(\text{exposure})$$

That extra term is an **offset**: a known quantity added to the linear predictor whose slope is **locked at exactly 1**, never estimated from the data.

=== step === concept
## Exponentiating Into an Incidence Rate Ratio

Exponentiate both sides of the offset equation to move back from the log scale to expected counts:

<img src="www/lesson-diagrams/Rates-Offsets-and-Unequal-Exposure/equal-exposure-irr.webp" alt="Vertical charcoal brackets framing two equal-length road rows: a warm kraft-tan diesel van above a tan road with two amber cones, and a deep emerald-green hybrid van above a green road with one amber cone" data-caption="Dividing by exposure puts diesel (tan) and hybrid (green) on equal road lengths, so cone density directly shows the incidence rate ratio." class="lesson-intuition-img">

$$E[Y] = \text{exposure} \cdot \exp(\beta_0 + \beta_1 x)$$

Divide both sides by exposure to put the model back on equal exposure: the expected rate is $\exp(\beta_0 + \beta_1 x)$.

For a 1-unit increase in $x$ (such as switching from diesel at `x = 0` to hybrid at `x = 1`), the expected rate multiplies by $\exp(\beta_1)$. That multiplier is the **incidence rate ratio (IRR)**: it compares expected rates per equal unit of exposure for a 1-unit increase in $x$.

=== step === quiz
## Check: Rebuild the Offset Equation

Arrange these four steps in order, from the rate model we want to the count-GLM equation R fits with `offset()`.

::reorder {"gate":true, "prompt":"Order the algebra from desired rate model (top) to count GLM with locked slope of 1 (bottom).", "ok":"Clean derivation: the quotient rule splits the log of the ratio into a subtraction, then moving log(exposure) right locks its coefficient at 1.", "no":"Start from the ratio E[Y] / exposure on the left, expand the log of a quotient, then move log(exposure) to the right."}
- Start with log(E[Y] / exposure) = beta0 + beta1 times x
- Apply the quotient rule: log(E[Y]) - log(exposure) = beta0 + beta1 times x
- Add log(exposure) to both sides: log(E[Y]) = beta0 + beta1 times x + 1 times log(exposure)
- Read exp(beta1) as the incidence rate ratio per unit of exposure
::hint The quotient rule turns a fraction inside a log into a subtraction.
::hint Once log(exposure) moves to the right side, its multiplier is locked at 1.

=== step === concept
## Fitting the Rate Model With offset()

In R, wrap `log(km_k)` inside `offset()` right in the model formula. That tells `glm()` to add `log(km_k)` with its coefficient fixed at `1`. Here `confint()` computes a 95% profile-likelihood confidence interval on the log scale before `exp()` converts it to rate ratios.

```r
# Fit a Poisson rate GLM with offset(log(km_k))
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_off <- glm(breakdowns ~ fleet + offset(log(km_k)), family = poisson, data = vans)
round(summary(m_off)$coefficients[, c("Estimate", "Std. Error", "Pr(>|z|)")], 4)
#>             Estimate Std. Error Pr(>|z|)
#> (Intercept)  -0.0287     0.1443   0.8421
#> fleethybrid  -0.8018     0.1725   0.0000
round(exp(coef(m_off)), 3)
#> (Intercept) fleethybrid 
#>       0.972       0.449
round(exp(confint(m_off)), 3)
#>             2.5 % 97.5 %
#> (Intercept) 0.722  1.273
#> fleethybrid 0.322  0.634
```

Every number now matches the reality of the fleet:

- `Estimate` for `fleethybrid` is **-0.8018** (`Pr(>|z|)` prints as `0.0000`, actual p-value `3.35e-6`).
- `exp((Intercept))` is **0.972** breakdowns per 1,000 km for diesel vans, matching `48 / 49.4 = 0.972` exactly (its p-value `0.8421` tests whether diesel's rate equals `1.0` per 1,000 km, since `log(1) = 0`).
- `exp(fleethybrid)` is **0.449**: the **incidence rate ratio (IRR)**. Hybrid vans break down at **0.449** times the diesel rate, a **55.1%** reduction per kilometer driven (`1 - 0.449 = 0.551`).
- The 95% confidence interval (`0.322` to `0.634`) stays well below `1`, supporting lower risk for hybrid vans.

=== step === quiz
## Check: Interpret an Incidence Rate Ratio

Suppose a city-versus-highway predictor in a breakdown rate model (with `offset(log(km_k))`) has a log-scale coefficient of `0.262`. What does this R call return, and how do you read it?

::predict {"correct":2, "gate":true, "code":"round(exp(0.262), 2)", "ok":"Correct: exp(0.262) is 1.30, meaning a 30% higher breakdown rate per 1,000 km driven.", "no":"Remember to exponentiate the log-scale coefficient, and remember the offset puts the comparison on the rate scale."}
- 1.30: a 30% higher raw breakdown count only, ignoring distance
- 1.30: a 30% higher breakdown rate per 1,000 km driven
- 0.26: a 26% higher breakdown rate per 1,000 km driven
::hint Exponentiate 0.262 first: e to the 0.262 is close to 1.30.
::hint With offset(log(km_k)) in the model, exp(coef) compares rates per equal exposure, not raw totals.

=== step === concept
## Checking Dispersion and Zero Exposure

Before trusting the standard errors on a rate GLM, run the same Pearson dispersion check used for overdispersion: divide the sum of squared Pearson residuals by the residual degrees of freedom (`df.residual()`). Also verify that every row has strictly positive exposure, because `log(0)` evaluates to `-Inf`.

```r
# Check Pearson dispersion and verify what log(0) produces
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_off <- glm(breakdowns ~ fleet + offset(log(km_k)), family = poisson, data = vans)
pearson_chi2 <- sum(residuals(m_off, type = "pearson")^2)
round(pearson_chi2 / df.residual(m_off), 3)
#> [1] 0.991
log(0)
#> [1] -Inf
```

- Dispersion is **0.991**, right beside `1.0`, so the Poisson variance assumption holds well. If dispersion were much larger than `1` (overdispersed counts), you would keep the exact same offset inside a negative binomial model: `MASS::glm.nb(breakdowns ~ fleet + offset(log(km_k)), data = vans)`.
- `log(0)` returns **-Inf**, which makes `glm()` fail. A van that drove `0` km had zero chance to break down, so filter out zero-exposure rows (such as `vans[vans$km_k > 0, ]`) before fitting.

=== step === tryit
## Try It: Fit a Clinic Rate Model

Twelve outpatient clinic logs track needle-stick `injuries` across `day` and `night` shifts, with exposure recorded in thousands of staff-hours (`hours_k`). Day shifts averaged **5.0** raw injuries per log across an average of **10.0** thousand hours, while night shifts averaged **2.5** raw injuries per log across an average of **2.0** thousand hours.

Fill in the blanks so `m_clinic` fits a Poisson rate GLM with `hours_k` locked as an offset, and prints the incidence rate ratios via `round(exp(coef(m_clinic)), 3)`.

```r
# Fit a Poisson rate model with exposure locked via offset()
clinics <- data.frame(
  shift = c("day", "day", "day", "day", "day", "day",
            "night", "night", "night", "night", "night", "night"),
  hours_k = c(8.0, 10.0, 12.0, 9.0, 11.0, 10.0,
              2.0, 1.5, 2.5, 1.0, 2.0, 3.0),
  injuries = c(3, 7, 5, 2, 8, 5,
               1, 3, 2, 2, 1, 6)
)

m_clinic <- glm(
  injuries ~ ____,
  family = ____,
  data = clinics
)

round(exp(coef(m_clinic)), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_clinic)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_clinic[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?injuries\\s*~\\s*(?:shift\\s*\\+\\s*(?:(?:stats::)?offset\\s*[(]\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*[)])|(?:(?:stats::)?offset\\s*[(]\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*[)])\\s*\\+\\s*shift)\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics|data\\s*=\\s*clinics\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson')))\\s*[)]|(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?injuries\\s*~\\s*shift\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*,\\s*data\\s*=\\s*clinics|(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]|offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics|data\\s*=\\s*clinics\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)])\\s*[)]))\\s*[)]|(?:(?:(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?injuries\\s*~\\s*(?:shift\\s*\\+\\s*(?:(?:stats::)?offset\\s*[(]\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*[)])|(?:(?:stats::)?offset\\s*[(]\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*[)])\\s*\\+\\s*shift)\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics|data\\s*=\\s*clinics\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson')))\\s*[)]|(?:stats::)?glm\\s*[(]\\s*(?:formula\\s*=\\s*)?injuries\\s*~\\s*shift\\s*,\\s*(?:(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*,\\s*data\\s*=\\s*clinics|(?:family\\s*=\\s*)?(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]|offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)]\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*data\\s*=\\s*clinics|data\\s*=\\s*clinics\\s*,\\s*family\\s*=\\s*(?:(?:stats::)?poisson(?:\\s*[(]\\s*(?:link\\s*=\\s*)?(?:\"log\"|'log')\\s*[)]|\\s*[(]\\s*[)])?|(?:\"poisson\"|'poisson'))\\s*,\\s*offset\\s*=\\s*(?:base::)?log\\s*[(]\\s*hours_k\\s*[)])\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*exp\\s*[(]\\s*(?:stats::)?(?:coef|coefficients)\\s*[(]\\s*m_clinic\\s*[)]\\s*[)])[\\s\\S]*$", "gate":true, "ok":"Nice work: day shifts have 0.50 injuries per 1,000 hours, while night shifts are 2.50 times higher (1.25 per 1,000 hours).", "no":"Fit glm() with family = poisson and include offset(log(hours_k)) in the formula so log(hours_k) has its slope locked at 1."}
::hint Add offset(log(hours_k)) after shift in the model formula.
::hint Set family = poisson so glm() uses the Poisson log link.
::solution
```r
# Fit a Poisson rate model with exposure locked via offset()
clinics <- data.frame(
  shift = c("day", "day", "day", "day", "day", "day",
            "night", "night", "night", "night", "night", "night"),
  hours_k = c(8.0, 10.0, 12.0, 9.0, 11.0, 10.0,
              2.0, 1.5, 2.5, 1.0, 2.0, 3.0),
  injuries = c(3, 7, 5, 2, 8, 5,
               1, 3, 2, 2, 1, 6)
)

m_clinic <- glm(
  injuries ~ shift + offset(log(hours_k)),
  family = poisson,
  data = clinics
)

round(exp(coef(m_clinic)), 3)
#> (Intercept)  shiftnight 
#>         0.5         2.5
```

=== step === concept
## Mistake 2: Leaving the Exposure Slope Free

Back at Oakridge, suppose someone includes exposure without `offset()`. A subtle trap is writing `log(km_k)` as a regular predictor instead of wrapping it in `offset()`. That lets `glm()` estimate any slope it wants instead of locking it at `1`.

<img src="www/lesson-diagrams/Rates-Offsets-and-Unequal-Exposure/offset-slope.svg" alt="Three side-by-side log-scale plots comparing raw count slope 0 (IRR 2.33), free log(km_k) slope 0.64 (IRR 0.79), and locked offset slope 1.00 (IRR 0.45)" class="lesson-diagram">

```r
# Mistake 2: include log(km_k) as a regular predictor with a free slope
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_free <- glm(breakdowns ~ fleet + log(km_k), family = poisson, data = vans)
round(summary(m_free)$coefficients[, c("Estimate", "Std. Error", "Pr(>|z|)")], 3)
#>             Estimate Std. Error Pr(>|z|)
#> (Intercept)    0.264      0.224    0.239
#> fleethybrid   -0.241      0.396    0.543
#> log(km_k)      0.643      0.222    0.004
round(exp(coef(m_free)), 3)
#> (Intercept) fleethybrid   log(km_k) 
#>       1.302       0.786       1.902
```

- Because the high-mileage vans (`5.0` to `15.0`k km) are also the lower-risk hybrids while diesel vans drove `0.5` to `4.0`k km, a flatter slope (`0.643` instead of `1.000`) absorbs part of the hybrid reduction.
- That pulls `exp(fleethybrid)` closer to `1`, from **0.449** up to **0.786** (shrinking the estimated reduction from **55.1%** to **21.4%**), and pushes the p-value from `0.0000` to **0.543**, erasing statistical significance for the rate drop (true simulated drop: `50%`).
- The printed `log(km_k) = 1.902` means multiplying distance by `e` (about `2.72`) raises predicted breakdowns by only `1.902x` instead of `2.72x`.
- Lock the slope at `1` with `offset()` whenever your target is a rate per unit of exposure. Only include `log(exposure)` as a free predictor when you specifically want to test whether risk per unit changes with duration (such as fatigue over long shifts or wear-in on brand-new equipment).

=== step === quiz
## Check: Spot the Consequence of a Free Slope

Complete the sentence about why `log(exposure)` must be wrapped in `offset()` for a true rate model.

::fill-blank {"gate":true, "prompt":"Putting log(exposure) in as a regular predictor lets its slope float away from ___. When exposure differs strongly across groups, that free slope can absorb part of the group effect and distort the ___.", "blanks":["1","rate ratio"], "bank":["1","0","rate ratio","sample size","intercept"], "ok":"Exactly: a rate model fixes the slope of log(exposure) at 1, protecting the group rate ratio from drifting.", "no":"Think about the coefficient on log(exposure) in log(E[Y]) = eta + 1 times log(exposure), and which comparison gets warped."}
::hint In a true rate model, doubling exposure must exactly double expected counts, which corresponds to a fixed slope.
::hint In the fleet example, fleethybrid shifted from 0.449 to 0.786 when the slope floated.

=== step === concept
## Mistake 3: Fitting lm() to Naive Rates

Another tempting shortcut is dividing `breakdowns / km_k` into a `rate` column and running ordinary linear regression (`lm()`). Watch what happens on two diesel vans and on the fitted fleet rates:

<img src="www/lesson-diagrams/Rates-Offsets-and-Unequal-Exposure/naive-rate-balance.webp" alt="A level two-pan charcoal balance scale holding a short kraft-tan diesel road strip with two amber cones on the left pan and a much longer kraft-tan road strip with four amber cones on the right pan" data-caption="Ordinary lm() puts a short trip with two cones and a much longer trip with four cones on an equal-weight balance." class="lesson-intuition-img">

```r
# Mistake 3: fit lm() to naive per-van ratios (breakdowns / km_k)
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

vans$rate <- vans$breakdowns / vans$km_k
print(vans[c(3, 18), ], digits = 3)
#>     fleet km_k breakdowns rate
#> 3  diesel  0.6          2 3.33
#> 18 diesel  3.8          4 1.05
m_lm <- lm(rate ~ fleet, data = vans)
round(c(diesel = coef(m_lm)[[1]], hybrid = sum(coef(m_lm))), 3)
#> diesel hybrid 
#>  1.138  0.443
round(tapply(vans$rate, vans$fleet, sd), 3)
#> diesel hybrid 
#>  0.901  0.212
```

Here `coef(m_lm)[[1]]` strips the name to pull the diesel intercept, and `sum(coef(m_lm))` adds the intercept plus the `fleethybrid` shift to get hybrid's mean rate. Three problems break `lm(rate ~ ...)`:

1. **Equal weights:** row 3 (`rate = 3.33`) counts like row 18 (`1.05`); `+1` breakdown adds `+1.67` on `0.6`k km vs `+0.26` on `3.8`k km, pulling diesel to **1.138** (17.1% above the offset model's diesel rate of **0.972**).
2. **Unequal variance:** diesel's SD (**0.901**) is **4.26 times wider** than hybrid's (**0.212**) (from unrounded SDs; `0.901 / 0.212 = 4.25` from the rounded values), violating equal variance.
3. **Impossible values:** with continuous predictors, a straight line can predict negative rates below `0`.

=== step === quiz
## Check: Match Each Approach to Its Outcome

Match each modeling choice on the left to what it produces when exposure varies widely across units.

::match {"gate":true, "prompt":"Pair each modeling approach with the result it creates.", "pairs":[["Raw counts (no exposure)","Confuses longer mileage with higher risk"],["Free log(exposure) slope","Slope drifts from 1 and distorts rate ratio"],["lm() on y / exposure","Treats noisy short windows like long ones"],["offset(log(exposure))","Locks slope at 1 and recovers true IRR"]], "ok":"All four matched: only offset(log(exposure)) fixes the scaling at 1 and weights each unit by its exposure.", "no":"Focus on what each approach does to exposure: ignores it, lets its slope float, weights noisy ratios equally, or locks the slope at 1."}
::hint Raw counts omit exposure altogether, so longer trips look riskier.
::hint Naive ratios give a 600-km van the same influence as a 3,800-km van.

=== step === concept
## Predicting Rates and Custom Windows

Now that `offset()` is clearly the right choice, use the Oakridge model `m_off` with `predict()` to answer two kinds of questions: standardized rates and custom-window counts. Pass a new data frame via `newdata` containing the `km_k` window you care about, and set `type = "response"` so R returns expected breakdowns instead of log-scale values.

- Set `km_k = 1` for a **standardized rate per 1,000 km**.
- Set `km_k = 10` for **expected breakdowns in a 10,000 km quarter**.
- Pass each van's actual planned distance (such as `2` vs `10`) for **window-specific expected counts**.

```r
# Predict standardized rates (1k km) and custom exposure windows
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_off <- glm(breakdowns ~ fleet + offset(log(km_k)), family = poisson, data = vans)
windows <- data.frame(
  fleet = c("diesel", "hybrid", "diesel", "hybrid", "diesel", "hybrid"),
  km_k = c(1, 1, 10, 10, 2, 10)
)
windows$expected <- round(predict(m_off, newdata = windows, type = "response"), 3)
windows
#>    fleet km_k expected
#> 1 diesel    1    0.972
#> 2 hybrid    1    0.436
#> 3 diesel   10    9.717
#> 4 hybrid   10    4.358
#> 5 diesel    2    1.943
#> 6 hybrid   10    4.358
```

- Rows 1 and 2 (`km_k = 1`): standardized rates are **0.972** for diesel and **0.436** for hybrid per 1,000 km.
- Rows 3 and 4 (`km_k = 10`): multiply the exposure window by `10`, and expected breakdowns jump exactly 10-fold to **9.717** and **4.358** per 10,000 km.
- Rows 5 and 6 (custom plan matching the opening story): a diesel van scheduled for **2,000** km expects **1.943** breakdowns, while a hybrid van scheduled for **10,000** km expects **4.358**. Both numbers agree: hybrid is safer per kilometer, yet still expects more total shop visits because it drives five times farther.

=== step === concept
## Formula offset() vs Argument offset =

R lets you supply an offset either inside the formula (`+ offset(log(km_k))`) or as a separate argument (`offset = log(km_k)`). Both fit the exact same model, yet they behave differently when `km_k` is omitted from `newdata`.

```r
# Compare formula offset() vs the separate offset = argument
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_form <- glm(breakdowns ~ fleet + offset(log(km_k)), family = poisson, data = vans)
m_arg <- glm(breakdowns ~ fleet, family = poisson, offset = log(km_k), data = vans)
round(coef(m_form) - coef(m_arg), 6)
#> (Intercept) fleethybrid 
#>           0           0
```

- `coef(m_form) - coef(m_arg)` prints **0** and **0**: identical estimates.
- **Prefer the formula form.** When `km_k` also exists in the workspace as a standalone vector, forgetting `km_k` inside `newdata` (such as a 2-row diesel/hybrid table) makes `predict(m_arg, ...)` silently return **48 predictions with no warning** by recycling the 2 fleet rates across all 48 global `km_k` values (not even matching `fitted(m_arg)`). By contrast, `offset(log(km_k))` in the formula stops immediately with an error (`variable lengths differ`, or `object 'km_k' not found` when `km_k` only lives inside `vans`).

=== step === concept
## Changing Exposure Units

Changing exposure units (for example, measuring distance in single `km` instead of thousands of `km_k`) shifts only the intercept without touching the rate ratio.

```r
# Compare exposure in single km vs thousands of km (km_k)
set.seed(63)
fleet <- rep(c("diesel", "hybrid"), each = 24)
km_k <- c(round(runif(24, 0.5, 4.0), 1), round(runif(24, 5.0, 15.0), 1))
breakdowns <- rpois(48, lambda = ifelse(fleet == "diesel", 0.9, 0.45) * km_k)
vans <- data.frame(fleet, km_k, breakdowns)

m_form <- glm(breakdowns ~ fleet + offset(log(km_k)), family = poisson, data = vans)
vans$km <- vans$km_k * 1000
m_km <- glm(breakdowns ~ fleet + offset(log(km)), family = poisson, data = vans)
int_diff <- coef(m_km)[[1]] - coef(m_form)[[1]]
round(c(int_diff = int_diff, minus_log1000 = -log(1000), irr_km = exp(coef(m_km)[[2]])), 4)
#>      int_diff minus_log1000        irr_km 
#>       -6.9078       -6.9078        0.4485
```

- Because `log(1000 * km_k) = log(1000) + log(km_k)`, changing units shifts the intercept by exactly `-log(1000) = -6.9078` (the rate per 1 km is 1/1,000th the rate per 1,000 km).
- `irr_km` stays identical to the `km_k` rate ratio (**0.4485**, rounded earlier to `0.449`).

=== step === quiz
## Check: Pick the Valid Rate-Modeling Practices

Select every statement that is **true** when fitting and predicting from a Poisson rate GLM.

::multi-select {"correct":[1,2], "gate":true, "ok":"Spot on: formula offset() protects predict() calls, and setting exposure to 10 in newdata returns expected counts for a 10-unit window.", "no":"Remember two facts: log(0) is -Inf (so zero-exposure rows fail), and rescaling exposure shifts only the intercept, never the IRR."}
- Putting offset(log(exposure)) inside the formula forces predict() to require the exposure column in newdata.
- Setting the exposure column to 10 in newdata predicts expected counts for a 10-unit window when type = "response".
- Keeping rows where exposure equals 0 safely tells R that the true rate is zero.
- Changing exposure from kilometers to thousands of kilometers changes the incidence rate ratio.
::hint Check what log(0) returned earlier, and compare irr_km (0.4485) with the km_k rate ratio (0.449).
::hint Two of the four statements are true.

=== step === tryit
## Try It: Predict a 5,000-Hour Window

Back at the outpatient clinics, `m_clinic` is already fitted with `hours_k` measured in thousands of staff-hours. Build `new_win` containing `shift = c("day", "night")` and `hours_k` set to **5** (for a **5,000**-hour window), then predict expected injuries on the count scale (`type = "response"`).

```r
# Predict expected injuries per 5,000 staff-hours (hours_k = 5)
clinics <- data.frame(
  shift = c("day", "day", "day", "day", "day", "day",
            "night", "night", "night", "night", "night", "night"),
  hours_k = c(8.0, 10.0, 12.0, 9.0, 11.0, 10.0,
              2.0, 1.5, 2.5, 1.0, 2.0, 3.0),
  injuries = c(3, 7, 5, 2, 8, 5,
               1, 3, 2, 2, 1, 6)
)
m_clinic <- glm(injuries ~ shift + offset(log(hours_k)), family = poisson, data = clinics)

new_win <- data.frame(shift = c("day", "night"), hours_k = ____)
pred_5k <- predict(m_clinic, ____)
round(pred_5k, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_clinic|new_win|pred_5k)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pred_5k[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnew_win\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*new_win[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*new_win[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:base::)?data\\.frame\\s*[(]\\s*(?:shift\\s*=\\s*c\\s*[(]\\s*(?:\"day\"|'day')\\s*,\\s*(?:\"night\"|'night')\\s*[)]\\s*,\\s*hours_k\\s*=\\s*(?:c\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*5(?:\\.0+)?\\s*[)]|rep\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*2\\s*[)]|5(?:\\.0+)?)|hours_k\\s*=\\s*(?:c\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*5(?:\\.0+)?\\s*[)]|rep\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*2\\s*[)]|5(?:\\.0+)?)\\s*,\\s*shift\\s*=\\s*c\\s*[(]\\s*(?:\"day\"|'day')\\s*,\\s*(?:\"night\"|'night')\\s*[)])\\s*[)])\\s*[)]|(?:(?:base::)?data\\.frame\\s*[(]\\s*(?:shift\\s*=\\s*c\\s*[(]\\s*(?:\"day\"|'day')\\s*,\\s*(?:\"night\"|'night')\\s*[)]\\s*,\\s*hours_k\\s*=\\s*(?:c\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*5(?:\\.0+)?\\s*[)]|rep\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*2\\s*[)]|5(?:\\.0+)?)|hours_k\\s*=\\s*(?:c\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*5(?:\\.0+)?\\s*[)]|rep\\s*[(]\\s*5(?:\\.0+)?\\s*,\\s*2\\s*[)]|5(?:\\.0+)?)\\s*,\\s*shift\\s*=\\s*c\\s*[(]\\s*(?:\"day\"|'day')\\s*,\\s*(?:\"night\"|'night')\\s*[)])\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_5k[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?predict\\s*[(]\\s*m_clinic\\s*,\\s*(?:(?:newdata\\s*=\\s*)?new_win\\s*,\\s*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')\\s*,\\s*newdata\\s*=\\s*new_win)\\s*[)])\\s*[)]|(?:(?:stats::)?predict\\s*[(]\\s*m_clinic\\s*,\\s*(?:(?:newdata\\s*=\\s*)?new_win\\s*,\\s*type\\s*=\\s*(?:\"response\"|'response')|type\\s*=\\s*(?:\"response\"|'response')\\s*,\\s*newdata\\s*=\\s*new_win)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done: over an equal 5,000-hour window, day shifts expect 2.50 injuries while night shifts expect 6.25.", "no":"Set hours_k = c(5, 5) in thousands of hours, and pass newdata = new_win with type = \"response\" inside predict()."}
::hint Remember hours_k is already in thousands of hours, so 5,000 hours is 5 (not 5000).
::hint Inside predict(), add both newdata = new_win and type = "response".
::solution
```r
# Predict expected injuries per 5,000 staff-hours (hours_k = 5)
clinics <- data.frame(
  shift = c("day", "day", "day", "day", "day", "day",
            "night", "night", "night", "night", "night", "night"),
  hours_k = c(8.0, 10.0, 12.0, 9.0, 11.0, 10.0,
              2.0, 1.5, 2.5, 1.0, 2.0, 3.0),
  injuries = c(3, 7, 5, 2, 8, 5,
               1, 3, 2, 2, 1, 6)
)
m_clinic <- glm(injuries ~ shift + offset(log(hours_k)), family = poisson, data = clinics)

new_win <- data.frame(shift = c("day", "night"), hours_k = c(5, 5))
pred_5k <- predict(m_clinic, newdata = new_win, type = "response")
round(pred_5k, 2)
#>    1    2 
#> 2.50 6.25
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats::offset() Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/offset.html) - official specification for locking a term's coefficient at 1 inside a model formula.
- [R stats::glm() Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html) - formula interface, `family = poisson`, and the separate `offset` argument.
- [UCLA OARC: Poisson Regression in R](https://stats.oarc.ucla.edu/r/dae/poisson-regression/) - applied guide to fitting Poisson GLMs, interpreting incidence rate ratios, and checking dispersion.
- [Penn State STAT 504: Analysis of Discrete Data](https://online.stat.psu.edu/stat504/) - background on count GLMs, rate modeling, and offsets for unequal observation windows.

=== step === complete
## Lesson Complete

You can now turn a Poisson count GLM into a true incidence-rate model using `offset(log(exposure))`, explain why locking the slope at `1` gives a rate equation, and read `exp(coef)` as incidence rate ratios.

You also know how to avoid modeling raw counts, leaving `log(exposure)` unconstrained, or fitting `lm()` to naive ratios, and how to predict standardized rates or custom windows with `predict(..., newdata = ..., type = "response")`.
