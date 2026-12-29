---
title: "Regression Modeling Strategies Lesson 7: Reporting Regression Models and Nomograms"
description: "Present a fitted logistic regression four complementary ways: IQR-scaled odds ratios, partial-effect probability curves, a points-based nomogram, and out-of-fold validation."
post_type: "LESSON"
webr: true
mathjax: true
curriculum_id: "4.70.7"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "7"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "How-Many-Events-per-Variable-You-Can-Afford.html"
course_next: ""
lesson_access: "pro"
target_minutes: "14"
catalog_blurb: "Turn raw model output into readable effects, nomograms, and review-ready reports."
---

=== step === cover
## Reporting Regression Models and Nomograms

<img src="www/lesson-scenes/Presenting-a-Model-So-It-Survives-Review.webp" alt="A round commercial kitchen exhaust-hood fire-risk dial rising from green through tan to a steep amber hazard zone, with a magnifying glass hovering over one tiny flat sliver of the lower band" class="lesson-scene-img">

A municipal fire-prevention bureau models annual fire-inspection failures across 600 restaurant kitchens, with 178 failures recorded. The analyst hands the city review board a bare regression printout.

Days since last grease cleaning shows an odds ratio of 1.019 per day, and equipment age breaks into three cryptic spline rows whose first two p-values sit at 0.65 and 0.16. A board member immediately asks to cut grease-cleaning checks, and field inspectors have no way to score a kitchen without opening R.

How do you present one fitted logistic regression so reviewers see real-world risk, nonlinear curves, trustworthy validation, and a paper score anyone can compute?

=== step === concept
## The Bare Table Problem

Here is the raw `glm()` output for our simulated 600-kitchen dataset. Three predictors enter the model: `grease_days` (days since last hood cleaning), `equip_age` (hood age in years, modeled with a 3-df natural spline `ns()` because brand-new and very old kitchens both fail more often than mid-life ones), and `prior_notes` (a binary `0`/`1` flag where `1` means a prior inspection warning is on file and `0` means none).

The variable `lp` holds the true log-odds used to simulate each kitchen's binary `failed` outcome.

```r
# Fit the kitchen inspection model and inspect raw log-odds coefficients
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210)) # clamp to 15-210 days
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
round(summary(fit)$coef, 4)
#>                        Estimate Std. Error z value Pr(>|z|)
#> (Intercept)             -3.2061     0.4798 -6.6818   0.0000
#> grease_days              0.0189     0.0027  7.0481   0.0000
#> ns(equip_age, df = 3)1  -0.2107     0.4648 -0.4533   0.6504
#> ns(equip_age, df = 3)2   1.4114     1.0125  1.3940   0.1633
#> ns(equip_age, df = 3)3   4.5698     0.4196 10.8912   0.0000
#> prior_notes              0.5259     0.2306  2.2807   0.0226
```

Look closely at two traps in that printout. First, `grease_days` prints `0.0189` per single day, which looks tiny next to `prior_notes` (`0.5259`). Second, the three `ns(equip_age, df = 3)` rows mix negative and positive signs with two large p-values (`0.6504` and `0.1633`).

Nothing beside the table tells a reviewer whether the model predicts unseen kitchens reliably.

=== step === quiz
## Spot What a Bare Table Hides

Which statements describe real mistakes caused by reading that bare coefficient table line by line? Select all that apply.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Right. A tiny 1-day slope hides a large cleaning-interval effect, spline basis rows cannot be dropped one by one, and summary output skips out-of-fold validation.", "no":"Look at which claims misread scale, spline basis rows, or missing validation. Calling exp(0.0189) a 1-day odds ratio is mathematically valid, just a very small unit."}
- Calling grease cleaning unimportant because 0.0189 looks close to zero
- Dropping the first spline basis row because its p-value is 0.6504
- Reading exp(0.0189) as the odds ratio for one extra day between cleanings
- Assuming the model works on unseen kitchens from the coefficient table alone
::hint A single day between cleanings is rarely the contrast a fire-safety board actually compares.
::hint Spline basis columns work together as one curve, so one row's p-value does not mean the curve is flat there.

=== step === concept
## Why One Day Looks Tiny

A coefficient scales with the size of the jump you plug into it. Wait 1 extra day to clean a hood and risk barely moves; wait across a realistic gap between cleanings and odds jump sharply.

<img src="www/lesson-diagrams/Presenting-a-Model-So-It-Survives-Review/iqr-step-jump.webp" alt="Three equal-width columns on a baseline above a wide span arrow rising from a flat emerald sliver through a medium tan block to a tall amber column beneath an upward-curving arrow and a small kitchen exhaust hood with an amber flame." data-caption="One extra day barely nudges the green odds jump, while a typical cleaning gap compounds sharply across tan into amber." class="lesson-intuition-img">

To pick a fair, data-grounded jump, analysts use the **interquartile range (IQR)**: the gap between the 25th percentile (a well-maintained kitchen, `Q1 = 53.75` days) and the 75th percentile (a typical lagging kitchen, `Q3 = 110.25` days). That span of `56.5` days covers the middle half of observed kitchens.

Watch the exact same slope `0.0189` across three different jumps:

- **1 extra day:** \(\exp(0.0189 \times 1) = 1.019\) (looks harmless)
- **30 extra days:** \(\exp(0.0189 \times 30) = 1.76\) (a noticeable jump)
- **56.5 extra days (IQR):** \(\exp(0.0189 \times 56.5) = 2.91\) (nearly triple the odds)

That contrast is called an **IQR-scaled odds ratio**:

\[\text{OR}_{\text{IQR}} = \exp\bigl((Q_3 - Q_1)\,\hat{\beta}\bigr)\]

Always multiply the log-odds slope \(\hat{\beta}\) and both ends of its confidence interval by \(Q_3 - Q_1\) *before* calling `exp()`. Multiplying the odds ratio by `Q3 - Q1` after `exp()` breaks the math completely (`1.019` times `56.5` gives `57.6`, not `2.91`).

=== step === concept
## Computing IQR Odds Ratios in R

In R, `confint.default(fit)` returns the 95% Wald confidence interval on the log-odds scale (matching \(\hat{\beta} \pm 1.96 \times \text{SE}\)). Multiply the slope and interval by `dq` first, then exponentiate. Note that `unname()` simply strips R's leftover column label so the printed vector shows clean names.

```r
# Compare per-day vs IQR-scaled odds ratios with 95% Wald CIs
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210))
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
b <- coef(fit)["grease_days"]; ci <- confint.default(fit)["grease_days", ]
dq <- diff(quantile(kitchen$grease_days, c(0.25, 0.75)))
round(c(
  one_day = unname(exp(b)),
  iqr_or = unname(exp(dq * b)),
  lo = unname(exp(dq * ci[1])),
  hi = unname(exp(dq * ci[2]))
), 3)
round(c(
  prior_or = unname(exp(coef(fit)["prior_notes"])),
  exp(confint.default(fit)["prior_notes", ])
), 2)
#> one_day  iqr_or      lo      hi 
#>   1.019   2.912   2.163   3.919 
#> prior_or    2.5 %   97.5 % 
#>     1.69     1.08     2.66 
```

A kitchen at `110.3` days since cleaning has `2.91` times the failure odds of a kitchen at `53.8` days (`95% CI: 2.16 to 3.92`). By comparison, `prior_notes` is binary (`1` vs `0`), so it stays on its natural Yes-vs-No contrast (`OR = 1.69`, `95% CI: 1.08 to 2.66`) with no IQR scaling needed.

=== step === quiz
## Estimate the Scaled Odds Ratio

Suppose another continuous predictor has a log-odds slope of `0.020` per day and an IQR (`Q3 - Q1`) of `50` days. Slide to estimate its IQR-scaled odds ratio.

::slider-guess {"gate":true, "min":1.0, "max":5.0, "step":0.1, "start":1.5, "answer":2.7, "tol":0.3, "label":"IQR-scaled odds ratio for slope 0.020 and IQR 50 days", "unit":" times odds", "ok":"Spot on. Multiplying 0.020 by 50 gives 1.0 on the log-odds scale, and exp(1.0) is about 2.72.", "no":"First multiply slope by IQR on the log-odds scale (0.020 by 50 equals 1.0), then exponentiate exp(1.0)."}
::hint Compute the log-odds shift first: 0.020 times 50 equals 1.0.
::hint Remember that e raised to the power 1 is roughly 2.72.

=== step === widget
## From Raw Print to Report-Ready Table

Even after scaling `grease_days`, raw R output drops context reviewers need: what exact contrast was compared, which variable used a spline, and how the model performed out of fold.

Toggle between **Raw print** and **Report table** to see what publication styling adds without changing a single row number: a clear layout, a descriptive title, and a validation footnote listing **EPV = 35.6** (`178` failures / `5` slope parameters = `35.6` events per variable), the combined spline test, and out-of-fold checks.

::widget styled-table {"cols":["Predictor","Contrast","OR","95% CI","p"],"rows":[["Grease days","110.3 vs 53.8","2.91","2.16-3.92","under 0.001"],["Prior warning","Yes vs No","1.69","1.08-2.66","0.023"],["Equip. age","3-df spline","curve","see plot","under 0.001"]],"formats":{"OR":"right","95% CI":"right","p":"right"},"title":"Kitchen Fire-Inspection Model (n = 600, 178 failures)","note":"5 slope parameters (EPV = 35.6). Equip. age: combined 3-df spline LRT = 169.8 (p under 0.001). 5-fold CV AUC = 0.826, calibration slope = 0.949."}

Notice the equipment-age row refuses to invent a misleading single odds ratio for `equip_age`, pointing instead to the `3-df` spline and curve. The next steps compute that combined spline test (`169.8`, under `0.001`), the curve, and the out-of-fold validation numbers (`0.826` and `0.949`).

=== step === tryit
## Build the IQR Odds Ratio Yourself

Before unpacking the spline row and validation numbers in that preview table, compute the IQR odds ratio for `grease_days` yourself.

Complete `dq` (the IQR width of `kitchen$grease_days`, using `IQR()` or `diff(quantile(..., c(0.25, 0.75)))`) and `iqr_or` (the IQR-scaled odds ratio using `exp()`, `dq`, and `b`). The final line prints the odds ratio alongside its 95% confidence interval.

```r
# Rebuild the kitchen inspection model and compute the IQR odds ratio
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210))
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
b <- coef(fit)["grease_days"]
ci <- confint.default(fit)["grease_days", ]
dq <- ____
iqr_or <- ____
round(c(or = unname(iqr_or), lo = unname(exp(dq * ci[1])), hi = unname(exp(dq * ci[2]))), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*\\bdq\\b)(?=[\\s\\S]*\\biqr_or\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(dq|iqr_or)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:iqr_or[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdq\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*dq[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*dq[ \\t]*(?:<-|=)[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:IQR[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|diff[ \\t]*[(][ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*c[ \\t]*[(][ \\t]*0?\\.25[ \\t]*,[ \\t]*0?\\.75[ \\t]*[)](?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*[)]|quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*c[ \\t]*[(][ \\t]*0?\\.25[ \\t]*,[ \\t]*0?\\.75[ \\t]*[)](?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)])[ \\t]*[)])[ \\t]*[)]|(?:IQR[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)]|diff[ \\t]*[(][ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*c[ \\t]*[(][ \\t]*0?\\.25[ \\t]*,[ \\t]*0?\\.75[ \\t]*[)](?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*[)]|quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*c[ \\t]*[(][ \\t]*0?\\.25[ \\t]*,[ \\t]*0?\\.75[ \\t]*[)](?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)])[ \\t]*[)])|quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*0?\\.75(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)][ \\t]*-[ \\t]*quantile[ \\t]*[(][ \\t]*(?:kitchen(?:\\$grease_days|\\x5B\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D\\x5D)|grease_days)[ \\t]*,[ \\t]*0?\\.25(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*T(?:RUE)?)?[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*iqr_or[ \\t]*(?:<-|=)[ \\t]*(?:(?:exp[ \\t]*[(][ \\t]*(?:dq[ \\t]*\\*[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)|(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*\\*[ \\t]*dq)[ \\t]*[)]|exp[ \\t]*[(][ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*[)][ \\t]*\\^[ \\t]*dq)|(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:exp[ \\t]*[(][ \\t]*(?:dq[ \\t]*\\*[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)|(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*\\*[ \\t]*dq)[ \\t]*[)]|exp[ \\t]*[(][ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*[)][ \\t]*\\^[ \\t]*dq)[ \\t]*[)]|round[ \\t]*[(][ \\t]*(?:exp[ \\t]*[(][ \\t]*(?:dq[ \\t]*\\*[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)|(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*\\*[ \\t]*dq)[ \\t]*[)]|exp[ \\t]*[(][ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*b[ \\t]*[)]|b(?:\\x5B[ \\t]*1[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*1[ \\t]*\\x5D\\x5D)?|coef[ \\t]*[(][ \\t]*fit[ \\t]*[)]\\x5B[ \\t]*[\"']grease_days[\"'][ \\t]*\\x5D)[ \\t]*[)][ \\t]*\\^[ \\t]*dq)[ \\t]*,[ \\t]*(?:[2-9]|[1-9][0-9]+)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. You computed dq from the data (56.5 days) and scaled on the log-odds scale before exponentiating to get 2.91 (95% CI 2.16 to 3.92).","no":"Compute dq using diff(quantile(kitchen$grease_days, c(0.25, 0.75))) or IQR(kitchen$grease_days), then multiply dq by b inside exp()."}
::hint Use `IQR(kitchen$grease_days)` or `diff(quantile(kitchen$grease_days, c(0.25, 0.75)))` for `dq`.
::hint Multiply `dq` and `b` before calling `exp()` for `iqr_or`.
::solution
```r
# Rebuild the kitchen inspection model and compute the IQR odds ratio
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210))
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
b <- coef(fit)["grease_days"]
ci <- confint.default(fit)["grease_days", ]
dq <- diff(quantile(kitchen$grease_days, c(0.25, 0.75)))
iqr_or <- exp(dq * b)
round(c(or = unname(iqr_or), lo = unname(exp(dq * ci[1])), hi = unname(exp(dq * ci[2]))), 2)
#>   or   lo   hi 
#> 2.91 2.16 3.92 
```

=== step === concept
## Why One Odds Ratio Fails a Spline

You might wonder why we did not print an IQR-scaled odds ratio for `equip_age`. Look at its quartiles: `Q1` is 7 years (`7.4%` predicted risk at median cleaning days, no warning) and `Q3` is 22 years (`34.2%`), giving an odds ratio of `6.47`.

That single number hides the real story. Brand-new 1-year-old kitchens have `14.8%` predicted failure risk (at median cleaning days, no warning) due to installation flaws, then risk falls to a valley of `6.2%` around year 11 before climbing steeply past year 20.

To test a spline honestly, drop all 3 basis columns together with `drop1(fit, test = "Chisq")`. That produces one combined **likelihood-ratio test (LRT)** instead of three misleading row p-values.

```r
# Test the whole 3-df spline as one term with a likelihood-ratio test
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210))
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
drop1(fit, test = "Chisq")
#> Single term deletions
#> 
#> Model:
#> failed ~ grease_days + ns(equip_age, df = 3) + prior_notes
#>                       Df Deviance    AIC     LRT  Pr(>Chi)    
#> <none>                     522.34 534.34                      
#> grease_days            1   578.47 588.47  56.131 6.779e-14 ***
#> ns(equip_age, df = 3)  3   692.12 698.12 169.784 < 2.2e-16 ***
#> prior_notes            1   527.52 537.52   5.188   0.02275 *  
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Notice the combined `ns(equip_age, df = 3)` row has `Df = 3`, `LRT = 169.784` (the deviance jump `692.12 - 522.34` caused by dropping all 3 spline columns together), and `p < 2.2e-16`, even though two individual basis rows looked nonsignificant earlier.

=== step === concept
## Partial-Effect Probability Curves

A test tells reviewers *that* equipment age bends; a curve shows *how*. A **partial-effect curve** sweeps one predictor across its realistic range while holding every other predictor fixed at a named reference value.

<img src="www/lesson-diagrams/Presenting-a-Model-So-It-Survives-Review/partial-effect-age.svg" alt="Partial-effect curve of predicted kitchen fire-inspection failure probability across equipment age 1 to 28 years with a shaded 95 percent confidence band, dipping from 14.8 percent at age 1 to 6.2 percent at age 11 and rising to 88.6 percent at age 28, alongside a dashed Q1 to Q3 chord that misses the dip." class="lesson-diagram">

The dashed amber line connects `Q1` (7 years) straight to `Q3` (22 years) and completely misses the dip near year 11 and the early bump at year 1. Always print the held reference values (`grease_days = 77 (the median)`, `prior_notes = 0`) right in the chart subtitle so reviewers know which kitchen the curve describes.

=== step === concept
## Confidence Bands on the Right Scale

How do you build the shaded 95% confidence band without ever letting probabilities dip below 0 or climb above 1?

Compute predictions with `type = "link"` and `se.fit = TRUE` to stay on the unbounded **log-odds scale**. Form `pr$fit +/- 1.96 * pr$se.fit` there, and then pass all three numbers through `plogis()`.

For example, at age 28 (`log-odds = 2.046`, `SE = 0.385`), `plogis()` maps `[1.292, 2.799]` to the asymmetric probability band `[0.785, 0.943]`, safely inside 0 to 1. Here `median(grease_days)` equals `77`.

```r
# Compute partial-effect probabilities and link-scale 95% CIs across equipment age
library(splines)
set.seed(42)
grease_days <- round(pmin(pmax(rgamma(600, 4, 0.045), 15), 210))
equip_age <- round(runif(600, 1, 28))
prior_notes <- rbinom(600, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(600, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
nd <- data.frame(grease_days = median(grease_days), equip_age = c(1, 5, 11, 15, 20, 24, 28), prior_notes = 0)
pr <- predict(fit, newdata = nd, type = "link", se.fit = TRUE)
round(data.frame(
  age = nd$equip_age,
  prob = plogis(pr$fit),
  lo = plogis(pr$fit - 1.96 * pr$se.fit),
  hi = plogis(pr$fit + 1.96 * pr$se.fit)
), 3)
#>   age  prob    lo    hi
#> 1   1 0.148 0.075 0.273
#> 2   5 0.091 0.059 0.136
#> 3  11 0.062 0.037 0.104
#> 4  15 0.079 0.052 0.118
#> 5  20 0.204 0.144 0.280
#> 6  24 0.544 0.456 0.629
#> 7  28 0.886 0.785 0.943
```

The band is widest at age 1 (`0.075` to `0.273`, width `0.198`) because a spline has data on only one side at the boundary; at age 28 (`0.785` to `0.943`, width `0.158`), log-odds SE is similarly wide (`0.385`) while `plogis()` compresses the upper probability tail near `0.89`.

=== step === quiz
## Predict the Confidence Band Output

At `equip_age = 11`, `predict(fit, newdata = nd, type = "link", se.fit = TRUE)` returns `pr$fit = -2.711` and `pr$se.fit = 0.282`. What does the expression below print?

::predict {"correct":2, "gate":true, "code":"round(plogis(pr$fit + c(-1.96, 0, 1.96) * pr$se.fit), 3)", "ok":"Exact match. Working on the log-odds scale keeps the lower bound positive (0.037) and slightly closer to 0.062 than the upper bound (0.104).", "no":"Compute the log-odds bounds first (-3.263, -2.711, -2.158), then pass each through plogis(). Working on the probability scale can distort or even cross zero."}
- c(0.025, 0.062, 0.099)
- c(0.037, 0.062, 0.104)
- c(-0.015, 0.062, 0.139)
- c(0.491, 0.515, 0.540)
::hint Because plogis() bends near 0, the upper bound sits farther from 0.062 than the lower bound does.
::hint Every probability produced by plogis() must sit strictly between 0 and 1.

=== step === concept
## Turning the Model Into Paper Points

Reviewers now understand the table and the spline curve, yet a field inspector standing in a restaurant kitchen without a laptop still cannot run `predict()`. A **nomogram** solves that by translating the model's additive log-odds equation into a pocket points card.

The arithmetic takes three simple steps:

- **Pick a display range and 0-point baseline:** We print `30` to `180` grease days and `1` to `28` years of equipment age (`30` days serves as the lower anchor so the ruler skips the `29` sparse kitchens below `30` days). Each predictor's lowest-risk printed value gets `0` points (`30` days, `11` years, `prior_notes = 0`).

- **Stretch the widest term to 100 points:** Across ages `1` to `28`, `equip_age` spans `4.756` log-odds units (wider than `grease_days` across `30` to `180` days at `2.837`, and `prior_notes` at `0.526`). Dividing `100 / 4.756` sets `21.02` points per log-odds unit.

- **Scale every term alike:** Multiply each predictor's log-odds lift above its 0-point baseline by `21.02` so points stay on one shared currency.

Wait: if a kitchen had `grease_days = 200` (beyond the displayed `30` to `180` card), flag it for software instead of guessing past the printed ruler.

=== step === concept
## Reading a Nomogram Point by Point

Here is our complete pocket scoring card built directly from the fitted logistic model. Every ruler aligns with the top `Points` axis using the exact same `21.02` points-per-log-odds conversion.

<img src="www/lesson-diagrams/Presenting-a-Model-So-It-Survives-Review/kitchen-nomogram.svg" alt="Points-based nomogram with a 0 to 100 Points ruler, Grease days from 30 to 180, a folded U-shaped Equipment age axis placing lower-arm ages (ticks at 1 and 5) below and 11 to 28 above, Prior warning No or Yes, Total Points from 0 to 160, and predicted failure risk from 5 to 95 percent. Dashed amber lines trace an example kitchen with 150 days, 24 years, and prior warning Yes summing to 119.5 points and 88.9 percent risk." class="lesson-diagram">

Trace the dashed amber example kitchen (`150` days, `24` years, prior warning `Yes`):

- `150` grease days reads up to **+47.7** points.
- `24`-year equipment reads up to **+60.7** points (notice lower-arm ticks at ages `1` and `5` sit *below* the bar because the U-curve folds back up!).
- Prior warning `Yes` reads up to **+11.1** points.
- Sum: `47.7 + 60.7 + 11.1 = 119.5` points, then read straight down from `Total Points` to **88.9%** failure risk.

=== step === concept
## Building the Nomogram in Base R

You can compute every tick mark and check the nomogram against `predict()` in a handful of base-R lines.

Subtracting `ref` (the baseline kitchen log-odds at `30` days, `11` years, `0` warnings) turns every predictor into a clean lift above `0`, and `sc` is our `21.02` scale factor. Notice `type = "response"` returns probability directly (unlike `type = "link"` earlier, which returns log-odds).

```r
# Build a 0-to-100 nomogram point mapping and verify one kitchen exactly
library(splines)
set.seed(42); n <- 600
grease_days <- round(pmin(pmax(rgamma(n, 4, 0.045), 15), 210))
equip_age <- round(runif(n, 1, 28)); prior_notes <- rbinom(n, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(n, 1, plogis(lp)))
fit <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen, family = binomial)
ref <- unname(predict(fit, data.frame(grease_days = 30, equip_age = 11, prior_notes = 0), type = "link"))
age_lp <- predict(fit, data.frame(grease_days = 30, equip_age = 1:28, prior_notes = 0), type = "link")
sc <- 100 / max(age_lp - ref)
g_vals <- seq(30, 180, 30)
a_vals <- c(1, 5, 11, 15, 20, 24, 28)
pg <- setNames((unname(predict(fit, data.frame(grease_days = g_vals, equip_age = 11, prior_notes = 0), type = "link")) - ref) * sc, g_vals)
pa <- setNames((unname(predict(fit, data.frame(grease_days = 30, equip_age = a_vals, prior_notes = 0), type = "link")) - ref) * sc, a_vals)
pp <- setNames((unname(predict(fit, data.frame(grease_days = 30, equip_age = 11, prior_notes = c(0, 1)), type = "link")) - ref) * sc, c("No", "Yes"))
nom_pts <- unname(pg["150"] + pa["24"] + pp["Yes"])
nom_p <- plogis(ref + nom_pts / sc)
direct_p <- unname(predict(fit, data.frame(grease_days = 150, equip_age = 24, prior_notes = 1), type = "response"))
list(
  grease = round(pg, 1),
  age = round(pa, 1),
  prior = round(pp, 1),
  check_p = round(c(nom_pts = nom_pts, nom = nom_p, direct = direct_p), 4)
)
#> $grease
#>   30   60   90  120  150  180 
#>  0.0 11.9 23.9 35.8 47.7 59.7 
#> 
#> $age
#>     1     5    11    15    20    24    28 
#>  20.2   8.5   0.0   5.4  28.3  60.7 100.0 
#> 
#> $prior
#>   No  Yes 
#>  0.0 11.1 
#> 
#> $check_p
#>  nom_pts      nom   direct 
#> 119.4567   0.8892   0.8892 
```

The printed ticks match the pocket card exactly: `47.7 + 60.7 + 11.1 = 119.5` points (`119.4567` unrounded), inverting via `plogis(ref + nom_pts / sc)` to `0.8892` and matching `predict(..., type = "response")` to four decimal places. In larger modeling projects, `rms::nomogram()` automates drawing this chart once you understand the linear-predictor scaling underneath.

=== step === quiz
## Check a Kitchen Score

A kitchen with no prior warning went `120` days since grease cleaning (`35.8` points) and has brand-new `1`-year-old equipment (`20.2` points), summing to `56.0` points (about `28%` risk). A `19`-year-old kitchen with `120` days and no warning gets `22.1` age points instead (`57.9` points, about `30%` risk). Why do a 1-year-old and a 19-year-old kitchen score almost identically?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Exactly. Because the spline curve is U-shaped around year 11, both the early installation risk at year 1 and aging risk at year 19 sit roughly 20 to 22 points above the valley.", "no":"Think about the shape of the equipment-age partial-effect curve. Year 11 sits at 0 points, and risk rises on both sides of it."}
- Because the nomogram only uses linear slopes and ignores the spline term
- Because `120` days of grease automatically caps every kitchen at 30% risk
- Because the U-shaped curve rises about 20 to 22 points on both sides of the year-11 low
- Because brand-new equipment shares the same 0-point baseline as 11-year equipment
::hint Recall the shape of the partial-effect curve: where is its lowest point?
::hint Compare the age points for year 1 (20.2) and year 19 (22.1) against year 11 (0.0).

=== step === concept
## Why Apparent Performance Misleads

Even the cleanest table, curve, and nomogram can look impressive while hiding an overfitted model. Scoring our model on the very same 600 kitchens it trained on yields an **apparent AUC** of `0.834`, slightly optimistic because those 178 failures helped choose the coefficients.

<img src="www/lesson-diagrams/Presenting-a-Model-So-It-Survives-Review/out-of-fold-split.webp" alt="Four warm-tan kitchen exhaust hoods enclosed inside a rounded charcoal loop above a horizontal dashed divider, with one emerald exhaust hood showing an amber flame inspected by a magnifying glass below." data-caption="Grading on the four tan training kitchens flatters accuracy; honest validation inspects the unseen emerald kitchen across the divider." class="lesson-intuition-img">

Beside any effect table, reviewers expect **out-of-fold (cross-validated)** checks computed on kitchens held out from each fit:

- **AUC** (concordance): the chance a randomly picked failed kitchen gets a higher predicted probability than a randomly picked passed kitchen (`0.5` is a coin flip; `1.0` is perfect ranking).
- **Calibration intercept and slope**: fit `glm(failed ~ eta_cv, family = binomial)` on the out-of-fold log-odds `eta_cv`. The ideal **intercept** is `0` (no overall over- or under-prediction bias). The ideal **slope** is `1.0`; below `1.0` means predictions are too extreme (overfitted).

=== step === concept
## The Rank Formula for AUC

You do not need an external package to compute exact AUC. Watch a tiny 4-kitchen example first:

- Two passed kitchens (`failed = 0`, so `n0 = 2`) get scores `0.2` and `0.5`.
- Two failed kitchens (`failed = 1`, so `n1 = 2`) get scores `0.4` and `0.8`.

List all `n1 * n0 = 2 * 2 = 4` failed-vs-passed pairs: `(0.4 vs 0.2)` win, `(0.4 vs 0.5)` loss, `(0.8 vs 0.2)` win, `(0.8 vs 0.5)` win. That is `3` wins out of `4`, so **AUC = 0.75**.

Now sort all four scores (`0.2, 0.4, 0.5, 0.8`) into ranks `1, 2, 3, 4`. The failed kitchens sit at ranks `2` and `4`, summing to `6`.

Subtract `n1 * (n1 + 1) / 2 = 2 * 3 / 2 = 3`, which is the smallest possible rank sum for two failed kitchens (`1 + 2 = 3`, removing failed-vs-failed pairs and self-ranks). That leaves `6 - 3 = 3` wins. Dividing by `n1 * n0 = 4` gives **3 / 4 = 0.75**.

That is the **Mann-Whitney rank formula for AUC**:

\[\text{AUC} = \frac{\sum_{y_i = 1} \text{rank}(\hat{p}_i) - \frac{n_1(n_1 + 1)}{2}}{n_1 n_0}\]

R's `rank()` averages tied scores automatically, giving exact half-credit (`0.5`) whenever a failed kitchen and a passed kitchen tie.

=== step === concept
## 5-Fold AUC and Calibration Slope in R

Run a 5-fold loop, saving every held-out kitchen's predicted log-odds in `eta_cv`. Then pass `plogis(eta_cv)` into the rank formula for AUC, and regress `kitchen$failed` on `eta_cv` once in `cal_fit` to pull the calibration intercept, slope, and 95% Wald confidence interval.

```r
# Compute 5-fold out-of-fold AUC (Mann-Whitney formula) and calibration check
library(splines)
set.seed(42)
n <- 600
grease_days <- round(pmin(pmax(rgamma(n, 4, 0.045), 15), 210))
equip_age <- round(runif(n, 1, 28))
prior_notes <- rbinom(n, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(n, 1, plogis(lp)))
set.seed(7)
fold <- sample(rep(1:5, length.out = n))
eta_cv <- numeric(n)
for (k in 1:5) {
  m <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen[fold != k, ], family = binomial)
  eta_cv[fold == k] <- predict(m, newdata = kitchen[fold == k, ], type = "link")
}
n1 <- sum(kitchen$failed == 1)
n0 <- sum(kitchen$failed == 0)
auc_cv <- (sum(rank(plogis(eta_cv))[kitchen$failed == 1]) - n1 * (n1 + 1) / 2) / (n1 * n0)
cal_fit <- glm(kitchen$failed ~ eta_cv, family = binomial)
slope_ci <- confint.default(cal_fit)[2, ]
round(c(
  cv_auc = auc_cv,
  cal_int = unname(coef(cal_fit)[1]),
  cal_slope = unname(coef(cal_fit)[2]),
  slope_lo = unname(slope_ci[1]),
  slope_hi = unname(slope_ci[2])
), 3)
#>    cv_auc   cal_int cal_slope  slope_lo  slope_hi 
#>     0.826    -0.040     0.949     0.785     1.113 
```

The drop from apparent AUC (`0.834`) to 5-fold CV AUC (`0.826`) is tiny (`0.008`), confirming little overfitting. A calibration intercept of `-0.040` (near `0`, so negligible overall bias) and slope of `0.949` (`95% CI: 0.785 to 1.113`, spanning `1.0`) show the predicted probabilities match unseen inspection outcomes cleanly.

=== step === tryit
## Compute Out-of-Fold AUC and Calibration Slope

The 5-fold loop already stored out-of-fold log-odds in `eta_cv` and probabilities in `p_cv`. Complete `auc_cv` using the Mann-Whitney rank formula (`sum()`, `rank()`, `n1`, and `n0`) and `cal_slope` as the slope coefficient from a binomial `glm()` regressing `kitchen$failed` on `eta_cv` (using `coef()` and indexing the second element).

```r
# Compute 5-fold CV AUC and calibration slope from out-of-fold predictions
library(splines)
set.seed(42)
n <- 600
grease_days <- round(pmin(pmax(rgamma(n, 4, 0.045), 15), 210))
equip_age <- round(runif(n, 1, 28))
prior_notes <- rbinom(n, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(n, 1, plogis(lp)))
set.seed(7)
fold <- sample(rep(1:5, length.out = n))
eta_cv <- numeric(n)
for (k in 1:5) {
  m <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen[fold != k, ], family = binomial)
  eta_cv[fold == k] <- predict(m, newdata = kitchen[fold == k, ], type = "link")
}
p_cv <- plogis(eta_cv)
n1 <- sum(kitchen$failed == 1)
n0 <- sum(kitchen$failed == 0)
auc_cv <- ____
cal_slope <- ____
round(c(auc_cv = unname(auc_cv), cal_slope = unname(cal_slope)), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=[\\s\\S]*\\bauc_cv\\b)(?=[\\s\\S]*\\bcal_slope\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(auc_cv|cal_slope)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*auc_cv[ \\t]*(?:<-|=)[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*[(][ \\t]*sum[ \\t]*[(][ \\t]*rank[ \\t]*[(][ \\t]*(?:p_cv|plogis[ \\t]*[(][ \\t]*eta_cv[ \\t]*[)]|eta_cv)[ \\t]*[)]\\x5B[ \\t]*(?:kitchen\\$failed[ \\t]*==[ \\t]*(?:1|TRUE)|1[ \\t]*==[ \\t]*kitchen\\$failed|as\\.logical[ \\t]*[(][ \\t]*kitchen\\$failed[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:[(][ \\t]*(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1)[ \\t]*[)]|(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1))[ \\t]*/[ \\t]*2|0?\\.5[ \\t]*\\*[ \\t]*(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1))[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\*[ \\t]*n0|n0[ \\t]*\\*[ \\t]*n1)[ \\t]*[)][ \\t]*[)]|[(][ \\t]*sum[ \\t]*[(][ \\t]*rank[ \\t]*[(][ \\t]*(?:p_cv|plogis[ \\t]*[(][ \\t]*eta_cv[ \\t]*[)]|eta_cv)[ \\t]*[)]\\x5B[ \\t]*(?:kitchen\\$failed[ \\t]*==[ \\t]*(?:1|TRUE)|1[ \\t]*==[ \\t]*kitchen\\$failed|as\\.logical[ \\t]*[(][ \\t]*kitchen\\$failed[ \\t]*[)])[ \\t]*\\x5D[ \\t]*[)][ \\t]*-[ \\t]*(?:(?:[(][ \\t]*(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1)[ \\t]*[)]|(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1))[ \\t]*/[ \\t]*2|0?\\.5[ \\t]*\\*[ \\t]*(?:n1[ \\t]*\\*[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)]|[(][ \\t]*(?:n1[ \\t]*\\+[ \\t]*1|1[ \\t]*\\+[ \\t]*n1)[ \\t]*[)][ \\t]*\\*[ \\t]*n1))[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:n1[ \\t]*\\*[ \\t]*n0|n0[ \\t]*\\*[ \\t]*n1)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cal_slope[ \\t]*(?:<-|=)[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*coef(?:ficients)?[ \\t]*[(][ \\t]*glm[ \\t]*[(][ \\t]*(?:kitchen\\$failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen)?)|failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen))[ \\t]*[)][ \\t]*[)][ \\t]*(?:(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D)[ \\t]*[)]|[)][ \\t]*(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D))|coef(?:ficients)?[ \\t]*[(][ \\t]*glm[ \\t]*[(][ \\t]*(?:kitchen\\$failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen)?)|failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen))[ \\t]*[)][ \\t]*[)][ \\t]*(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*glm[ \\t]*[(][ \\t]*(?:kitchen\\$failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)(?:[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen)?)|failed[ \\t]*~[ \\t]*eta_cv[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*kitchen[ \\t]*,[ \\t]*family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)|family[ \\t]*=[ \\t]*(?:[\"']binomial[\"']|binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?[\"']logit[\"'])?[ \\t]*[)])?)[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*kitchen))[ \\t]*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^\\n#]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)cal_slope[ \\t]*(?:<-|=)[ \\t]*(?:(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*coef(?:ficients)?[ \\t]*[(][ \\t]*\\2[ \\t]*[)][ \\t]*(?:(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D)[ \\t]*[)]|[)][ \\t]*(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D))|coef(?:ficients)?[ \\t]*[(][ \\t]*\\2[ \\t]*[)][ \\t]*(?:\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:2|[\"']eta_cv[\"'])[ \\t]*\\x5D\\x5D))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Well done. You computed out-of-fold AUC = 0.826 and calibration slope = 0.949 with zero external packages.","no":"Check both formulas: subtract n1 times (n1 + 1) / 2 from the failed-kitchen rank sum and divide by (n1 times n0) in parentheses; then extract element 2 from coef() of a binomial glm() regressing kitchen$failed on eta_cv."}
::hint For `auc_cv`, compute `sum(rank(p_cv)[kitchen$failed == 1])`, subtract `n1 * (n1 + 1) / 2`, and divide the whole numerator by `(n1 * n0)` (remember parentheses around `(n1 * n0)`).
::hint For `cal_slope`, regress `kitchen$failed` on `eta_cv` (not `p_cv`) with `family = binomial` and pull coefficient 2.
::solution
```r
# Compute 5-fold CV AUC and calibration slope from out-of-fold predictions
library(splines)
set.seed(42)
n <- 600
grease_days <- round(pmin(pmax(rgamma(n, 4, 0.045), 15), 210))
equip_age <- round(runif(n, 1, 28))
prior_notes <- rbinom(n, 1, 0.30)
lp <- -4.25 + 0.017 * grease_days + 0.016 * (equip_age - 10)^2 + 0.85 * prior_notes
kitchen <- data.frame(grease_days, equip_age, prior_notes, failed = rbinom(n, 1, plogis(lp)))
set.seed(7)
fold <- sample(rep(1:5, length.out = n))
eta_cv <- numeric(n)
for (k in 1:5) {
  m <- glm(failed ~ grease_days + ns(equip_age, df = 3) + prior_notes, data = kitchen[fold != k, ], family = binomial)
  eta_cv[fold == k] <- predict(m, newdata = kitchen[fold == k, ], type = "link")
}
p_cv <- plogis(eta_cv)
n1 <- sum(kitchen$failed == 1)
n0 <- sum(kitchen$failed == 0)
auc_cv <- (sum(rank(p_cv)[kitchen$failed == 1]) - n1 * (n1 + 1) / 2) / (n1 * n0)
cal_slope <- coef(glm(kitchen$failed ~ eta_cv, family = binomial))[2]
round(c(auc_cv = unname(auc_cv), cal_slope = unname(cal_slope)), 3)
#>    auc_cv cal_slope 
#>     0.826     0.949 
```

=== step === quiz
## Match Each View to Its Job

Match each of the four complementary views of one logistic regression to the specific reviewer question it answers.

::match {"gate":true, "prompt":"Pair each reporting tool with the question it resolves.", "pairs":[["IQR-scaled odds ratio table","How much risk shifts over a typical spread of a linear predictor"],["Partial-effect curve with 95% band","How probability bends across a spline and how uncertain it is"],["Points-based nomogram","How to score one new kitchen on paper without running software"],["CV AUC and calibration slope","Whether predictions rank cases and stay calibrated on unseen data"]], "ok":"All four matched. Each view answers a question the other three leave open.", "no":"Think about what each view uniquely displays: typical linear spread, curved probability with uncertainty, paper scoring, or out-of-fold accuracy."}
::hint One tool translates log-odds into addable paper points for field inspectors.
::hint Only out-of-fold validation tells reviewers whether performance holds up on new inspections.

=== step === concept
## What Reviewers Check Beside the Table

Now that all four views (the effect table, partial-effect curve, nomogram, and out-of-fold checks) are in hand, package them with brief reporting context so an auditor can verify every modeling choice.

Reporting guidelines such as **TRIPOD** (Transparent Reporting of a multivariable prediction model for Individual Prognosis Or Diagnosis) offer a full 22-item checklist in dedicated reporting-standards courses; for day-to-day model reviews, attach these five essentials in one short paragraph:

- **Sample and events:** 600 restaurant kitchen inspections, 178 failures (29.7%).
- **Pre-specified complexity:** 5 slope parameters (`EPV = 35.6`, meaning `178` failures / `5` slope parameters = `35.6` events per variable), with `df = 3` chosen for equipment age before checking outcomes.
- **Effect presentation:** IQR-scaled odds ratio (`2.91`, 95% CI `2.16 to 3.92`) for grease days; Yes-vs-No (`1.69`, `1.08 to 2.66`) for prior warning; partial-effect curve holding grease days at `77` and prior warning at `0` for the spline.
- **Usability tool:** Points-based nomogram covering `30` to `180` grease days and `1` to `28` years of equipment age.
- **Internal validation:** 5-fold cross-validated AUC `0.826` (vs apparent `0.834`), calibration intercept `-0.040`, slope `0.949` (`95% CI: 0.785 to 1.113`).

=== step === quiz
## Fill the TRIPOD Reporting Essentials

Complete this short summary sentence for the kitchen inspection report.

::fill-blank {"gate":true, "prompt":"Alongside the effect table, always state the sample size and number of ___, the pre-specified spline ___, and the out-of-fold AUC plus ___.", "blanks":["events","df","calibration slope"],"bank":["events","df","calibration slope","p-values","R-squared","AIC"],"ok":"Right. Reviewers need events, pre-specified spline df, and out-of-fold AUC with calibration slope to trust the table.", "no":"Look for the three TRIPOD essentials that guard against overfitting and scale mistakes: events, pre-specified df, and calibration slope."}
::hint Count outcomes (178 failures), not just total rows (600 kitchens).
::hint One blank checks whether out-of-fold predictions are too extreme compared to the ideal value 1.0.

=== step === quiz
## Order the Review-Ready Workflow

Drag these four reporting steps into the order that turns one fitted logistic regression into a review-proof report.

::reorder {"gate":true, "prompt":"Put the four layers of model reporting in sequence from effect table to validation.", "ok":"Exactly right. Scale linear effects, plot spline curves on the link scale, build and check the nomogram, then attach out-of-fold validation and TRIPOD details.", "no":"Start with readable effects for linear predictors, add the curve for nonlinear terms, convert the linear predictor to points, and close with out-of-fold validation."}
- Scale linear predictors to IQR odds ratios with 95% CIs (keep binary predictors as Yes vs No)
- Plot partial-effect probability curves for splines with link-scale 95% confidence bands
- Convert the additive linear predictor into a 0-to-100 points nomogram and verify one case
- Attach 5-fold CV AUC, calibration slope, sample/events, and pre-specified df beside the table
::hint You cannot plot the confidence band honestly before choosing how each effect is scaled.
::hint Always confirm the model generalizes out of fold right beside the finished table and nomogram.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Regression Modeling Strategies (Frank E. Harrell, Jr., online course notes)](https://hbiostat.org/rmsc/)
- [TRIPOD Statement reporting guideline (EQUATOR Network)](https://www.equator-network.org/reporting-guidelines/tripod-statement/)
- [R Documentation: splines::ns (natural cubic splines)](https://stat.ethz.ch/R-manual/R-devel/library/splines/html/ns.html)
- [R Documentation: stats::predict.glm (link-scale predictions and standard errors)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.glm.html)

=== step === complete
## Complete

You turned a bare `glm()` printout into a review-ready report built four ways: IQR-scaled odds ratios with 95% Wald CIs, a partial-effect probability curve with link-scale confidence bands, a transparent base-R nomogram verified against `predict()`, and 5-fold cross-validated AUC plus calibration slope beside the core TRIPOD essentials.
