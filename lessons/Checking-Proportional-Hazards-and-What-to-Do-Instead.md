---
title: "Survival and Event History Analysis Lesson 4: Testing Proportional Hazards Assumptions"
description: "Diagnose changing hazard ratios with survival curves, Schoenfeld residuals, and cox.zph(), then repair Cox models using strata() and survSplit()."
catalog_blurb: "Diagnose changing hazard ratios and fix violated Cox assumptions."
post_type: "LESSON"
curriculum_id: "4.140.4"
course_id: "res-survival"
course_title: "Survival and Event History Analysis"
course_lesson: "4"
course_total: "7"
course_landing: "Survival-and-Event-History-Analysis-Course.html"
course_prev: "The-Cox-Model-and-What-a-Hazard-Ratio-Means"
course_next: "Covariates-That-Change-During-Follow-Up"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Testing Proportional Hazards Assumptions

<img src="www/lesson-scenes/Checking-Proportional-Hazards-and-What-to-Do-Instead.svg" alt="Commercial solar panel, microinverter with cooling fins, thermal paste syringe, and crossing trend dial" class="lesson-scene-img">

You work on the warranty engineering team for a commercial solar-panel manufacturer. Over 36 months, your team tracks 180 rooftop microinverters split evenly between mild and arid climate zones, comparing a new silicone thermal paste against the standard formula across 90 units each.

When the team fits a standard Cox model adjusting for climate zone, the report looks boringly reassuring. The new paste has a hazard ratio of **1.00** (p = 0.99), median lifetimes are almost identical (16.7 vs. 16.9 months), and management wants to roll out the cheaper silicone paste fleet-wide.

Field technicians tell a completely different story. Silicone units barely fail at all during Year 1, then fail in expensive waves during Years 2 and 3 after the paste dries out. How can a single hazard ratio hide opposite early and late effects, how do you test whether that ratio stays constant, and how do you repair the Cox model in R?

- Diagnose proportional-hazards violations visually and formally with `cox.zph()`, explaining why a pooled hazard ratio cancels out opposite effects.
- Fix a violating nuisance covariate with `strata()` and estimate separate early and late hazard ratios for a changing main effect with `survSplit()`.

=== step === concept
## Split the Timeline Before Fitting One Number

Before touching any diagnostic test, look directly at the warranty logs split into two windows: Year 1 (months 0 to 12) and Years 2 to 3 (months 12 to 36). **Inverter-months** adds up the total operating months accumulated across the inverters in that group and window.

| Follow-up window | Paste formula | Failed / at risk | Inverter-months | Rate per 100 inverter-months |
|---|---|---:|---:|---:|
| Months 0 to 12 | Standard | 34 / 90 | 860.7 | 4.0 |
| Months 0 to 12 | Silicone | 14 / 90 | 990.2 | 1.4 |
| Months 12 to 36 | Standard | 28 / 56 | 685.9 | 4.1 |
| Months 12 to 36 | Silicone | 56 / 76 | 715.9 | 7.8 |

In Year 1, silicone units fail at roughly **one-third** the rate of standard units (1.4 vs. 4.0 per 100 inverter-months). With no units censored before month 12, 56 standard and 76 silicone units enter Year 2, where the story flips: silicone fails at nearly **double** the standard rate (7.8 vs. 4.1).

When a product cuts failure risk early and doubles it late, forcing both windows into one average drags the hazard ratio right back toward 1.0.

=== step === concept
## Build the Pilot Data and Fit the Pooled Model

Now let's build that 180-unit warranty dataset in R and reproduce the misleading pooled Cox model from the report.

The setup lines up through `inv <- data.frame(...)` recreate it with `library(survival)` and pure base R. Skim that simulation loop and focus on the last two lines, which fit and print the single pooled Cox model.

Inside the loop, `12 + rexp(1, h2)` adds extra survival time after month 12 for units still running, and `as.integer(...)` turns the `TRUE`/`FALSE` failure flag into `1` or `0`.

```r
# Simulate 180 rooftop microinverters and fit the pooled Cox model
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
fit_pool <- coxph(Surv(months, failed) ~ paste + climate, data = inv)
print(round(summary(fit_pool)$coefficients, 3))
#>                 coef exp(coef) se(coef)      z Pr(>|z|)
#> pastesilicone -0.002     0.998    0.176 -0.009    0.993
#> climatearid    0.276     1.317    0.177  1.561    0.118
```

Look at the `pastesilicone` row: `exp(coef) = 0.998` with `p = 0.993`. On paper, the two pastes look indistinguishable, even though Year 1 and Years 2 to 3 move in opposite directions.

The `climatearid` row reports `exp(coef) = 1.317` (`HR = 1.32`, `p = 0.12`): arid rooftops average about 32% higher hazard over the full 36 months, with no strong evidence against equal overall risk here. Behind that single number, arid rooftops suffer sharp early thermal-shock failures, while mild rooftops wear out more gradually later.

=== step === quiz
## Quick Check: Why the Pooled Ratio Misleads

An analyst reads `exp(coef) = 0.998` (`p = 0.993`) from `fit_pool` and writes: "The new silicone paste performs identically to standard paste." What actually happened?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Strong early protection and strong late harm average out to nearly 1.0 when forced into one constant hazard ratio.", "no":"Compare silicone in Year 1 (1.4 per 100 inverter-months) vs. Years 2 to 3 (7.8): the failure rates are nowhere near equal across follow-up."}
- Silicone and standard units failed at the same rate in every month.
- Early protection in Year 1 and higher failure risk in Years 2 to 3 canceled each other out inside one pooled ratio.
- A sample of 180 microinverters is always too small for a Cox model to detect a real difference.
- Censoring removed all silicone failures after month 12.
::hint Compare silicone's rate per 100 inverter-months in Year 1 (1.4) against Years 2 to 3 (7.8).

=== step === concept
## What Proportional Hazards Really Assumes

A standard Cox model relies on one core assumption called **proportional hazards** (PH): the hazard ratio between two groups stays constant at every point in follow-up. If silicone cuts risk by two-thirds at month 3, the model insists it still cuts risk by two-thirds at month 30.

<img src="www/lesson-diagrams/Checking-Proportional-Hazards-and-What-to-Do-Instead/ph-vs-crossing.svg" alt="Side-by-side survival curves: constant proportional hazards curves stay separated while solar-inverter Kaplan-Meier curves cross around months 16 to 19" class="lesson-diagram">

On the left, proportional hazards holds: silicone stays smoothly ahead and the curves never cross. On the right, our actual pilot data breaks that rule: silicone leads 84% to 62% at month 12, crosses standard around months 16 to 19, and finishes behind at 18% vs. 31% by month 36.

Visual crossing is a loud warning sign, though not proof by itself. Late in a study, when few units remain at risk, curves can wobble and touch by pure chance, so always pair the picture with a formal test.

=== step === widget
## Watch the Hazard Ratio Flip Over Follow-Up

To see the constant-ratio assumption break directly, we split follow-up into five windows and estimated a separate hazard ratio for silicone versus standard inside each window.

Because arid rooftops suffer sharp early failures while mild rooftops wear out later, these window ratios compare mild to mild and arid to arid separately so each zone gets its own baseline hazard (a climate-stratified fit we will verify in R right after the diagnostic).

Toggle between **bar** and **line** below, then press Run to compare every window against the dashed `HR = 1` line (no difference). Notice how abruptly the values jump across that line right after month 12.

::widget chart-plotter {"data":[{"x":"0-6","y":0.36},{"x":"6-12","y":0.3},{"x":"12-18","y":2.33},{"x":"18-24","y":2.12},{"x":"24-36","y":1.79}],"geoms":["bar","line"],"x":"months","y":"hazard_ratio","code":{"bar":"ggplot(df, aes(factor(months, levels = months), hazard_ratio)) +\n  geom_col(fill = \"#1f7a55\") +\n  geom_hline(yintercept = 1, linetype = \"dashed\") +\n  labs(x = \"Follow-up window (months)\", y = \"Hazard ratio (silicone vs standard)\")","line":"ggplot(df, aes(factor(months, levels = months), hazard_ratio, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1.1) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  geom_hline(yintercept = 1, linetype = \"dashed\") +\n  labs(x = \"Follow-up window (months)\", y = \"Hazard ratio (silicone vs standard)\")"}}

=== step === quiz
## Estimate the Year 1 Hazard Ratio

In Year 1 (months 0 to 12), silicone failed at 1.4 per 100 inverter-months versus 4.0 for standard, and the two six-month windows just showed hazard ratios of 0.36 and 0.30.

::slider-guess {"gate":true, "min":0.1, "max":2.5, "step":0.05, "start":1.0, "answer":0.33, "tol":0.1, "label":"Estimated Year 1 hazard ratio (silicone vs. standard)", "unit":"", "ok":"Right on target. The exact Year 1 hazard ratio (comparing mild to mild and arid to arid) is 0.33, matching 1.4 / 4.0 = 0.35 and sitting right between 0.30 and 0.36.", "no":"Look at the two Year 1 windows (0.36 and 0.30) and the raw ratio 1.4 / 4.0; the combined Year 1 value is much lower than 1.0."}
::hint Divide silicone's Year 1 rate (1.4) by standard's Year 1 rate (4.0) to get a rough anchor.

=== step === concept
## How a Risk Set Weights Each Unit

::prose-only concise concept step explaining risk-set weighting before the two worked arithmetic fractions on the next slide

Instead of picking arbitrary time windows, we can check every failure one by one by comparing which paste actually failed against who was still running (the **risk set**). Code `paste` as `silicone = 1` and `standard = 0`.

`fit_pool` forced one shared baseline hazard across mild and arid rooftops (`HR = 0.998`), mixing two climates with very different failure timelines. Comparing mild to mild and arid to arid with separate baseline hazards gives a previewed overall silicone HR of `1.075` (which we will compute directly in R after first testing `fit_pool`).

Because `HR = 1.075` treats each running silicone unit as `1.075` times as likely to fail next as a standard unit, silicone gets weight `1.075` against `1.00` for standard inside the same climate zone.

=== step === concept
## Expected Share in Two Arid Risk Sets

::prose-only two worked weighted-fraction calculations directly setting up the failure comparison table on the next slide

Now plug that `1.075` silicone weight into two arid-zone failure times in Year 1:

- **Month 8.6** (`57` arid units running: `34` silicone, `23` standard): weighting silicone by `1.075` nudges the expected silicone share from `34 / 57 = 0.60` up to `(34 * 1.075) / (34 * 1.075 + 23 * 1.00) = 0.614` (rounded to `0.61`).
- **Month 8.8** (`56` arid units running: `33` silicone, `23` standard): after silicone unit 92 fails at month 8.6, the expected share becomes `(33 * 1.075) / (33 * 1.075 + 23 * 1.00) = 0.607` (also `0.61` rounded).

=== step === concept
## Two Failures: Actual Minus Expected

Now compare the actual paste code (`1` for silicone, `0` for standard) against that `0.61` expected silicone share for the two arid-zone failures at months 8.6 and 8.8:

| Inverter (arid zone) | Month | Actual | Expected silicone share | Actual minus expected |
|---|---:|---:|---:|---:|
| 92 (silicone) | 8.6 | 1 | 0.61 | +0.39 |
| 4 (standard) | 8.8 | 0 | 0.61 | -0.61 |

Because standard units fail far more often than silicone in Year 1 across both climate zones (`34` standard versus `14` silicone failures), negative gaps outnumber positive ones and pull the Year 1 raw average down to `-0.28`. Computing that actual-minus-expected gap at every failure time gives the model's **Schoenfeld residuals**.

=== step === quiz
## Quick Check: Sign of a Schoenfeld Residual

Suppose at a failure month, expected silicone share in the risk set is `0.60` and a **standard** inverter (`paste = 0`) fails. What is that failure's raw Schoenfeld residual (`actual - expected`)?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Subtracting the 0.60 expected silicone share from 0 (standard) gives -0.60, pulling the residual average negative when standard units fail early.", "no":"Plug actual = 0 (standard) and expected = 0.60 into actual minus expected."}
- `+0.40`, because `1 - 0.60 = +0.40`.
- `-0.60`, because `0 - 0.60 = -0.60`.
- `0.00`, because the model already adjusted for paste.
::hint Standard paste is coded as `0`, and silicone is coded as `1`.

=== step === concept
## Converting Probability Gaps to the Log-HR Scale

::prose-only concise concrete check showing why dividing by share * (1 - share) converts probability gaps into log-HR units

Raw Schoenfeld residuals sit on a probability-gap scale from `-1` to `+1`. To read them directly as effect sizes, we convert them onto the **log-hazard-ratio** scale, where **0** means `HR = 1.0` (`log(1) = 0`), negative means lower silicone risk, and positive means higher silicone risk.

Start with a quick concrete check at a 50/50 risk set: nudging the log-HR by `+0.20` (`exp(0.20) = 1.22`) moves expected silicone share from `0.50` to `1.22 / (1.22 + 1.00) = 0.55`, a `+0.05` jump. Notice that `0.50 * (1 - 0.50) = 0.25`, and `0.25 * 0.20 = +0.05`.

In general, a small log-HR shift moves expected share by roughly `share * (1 - share)` times that shift: `0.50 * 0.50 = 0.25` at 50/50, `0.60 * 0.40 = 0.24` at 60/40, and `0.90 * 0.10 = 0.09` at 90/10.

Dividing a probability gap by `share * (1 - share)` (`1 / 0.25 = 4` here) converts it back onto the log-HR scale.

=== step === concept
## Building Scaled Schoenfeld Residuals

Across all `34 + 14 + 28 + 56 = 132` failures (`48` in Year 1 and `84` in Years 2 to 3) when comparing mild to mild and arid to arid, raw residuals average `-0.28` in Year 1 and `+0.16` in Years 2 to 3.

Because each raw gap measures how far that failure deviates from the overall `+0.07` log-HR average (`log(1.075)`, not from zero), raw residuals average near zero across all 132 failures combined. Multiplying by roughly `4` and adding `+0.07` back turns those deviations into the actual estimated log-HR in each window, giving **scaled Schoenfeld residuals**:

| Window | Raw average | Approximate plug-in (`x 4 + 0.07`) | Exact scaled average | Implied HR |
|---|---:|---:|---:|---:|
| Year 1 (`48` failures) | `-0.28` | `-1.05` | **-1.1** | `exp(-1.1)` (about `0.33`) |
| Years 2 to 3 (`84` failures) | `+0.16` | `+0.71` | **+0.7** | `exp(0.7)` (about `2.0`) |

=== step === quiz
## Quick Check: Scaling a Raw Residual

At a roughly 50/50 split (scaling factor `4`), suppose a window's raw Schoenfeld residual averages `-0.25` around an overall pooled log-HR of `0.00`. What is its rescaled value on the log-HR scale?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Multiplying -0.25 by 4 and adding 0.00 gives -1.00 on the log-HR scale (corresponding to HR = exp(-1.00), about 0.37).", "no":"Multiply the raw probability gap (-0.25) by the scaling factor (4), then add the pooled log-HR (0.00)."}
- `-1.00`, from `-0.25 * 4 + 0.00`.
- `-0.06`, from `-0.25 / 4 + 0.00`.
- `+0.25`, because scaling flips the sign.
::hint Dividing by `0.25` is the same as multiplying by `4`.

=== step === concept
## Read the Scaled Residual Trend

Now view those scaled Schoenfeld residuals plotted across follow-up time, climbing from **-1.1** in Year 1 to **+0.7** in Years 2 to 3:

<img src="www/lesson-diagrams/Checking-Proportional-Hazards-and-What-to-Do-Instead/schoenfeld-trend.svg" alt="Comparison of flat Schoenfeld residuals under proportional hazards versus upward-tilted solar-inverter scaled residuals climbing from negative 1.1 before month 12 to positive 0.7 after month 12" class="lesson-diagram">

If proportional hazards holds (left), the trend line stays flat. In our warranty data (right), the trend jumps sharply upward right at month 12, while the dashed within-climate average (`+0.07`) barely moves off zero.

=== step === concept
## Run the Formal Test with cox.zph()

In the `survival` package, `cox.zph()` runs that slope test automatically on any fitted `coxph()` model, checking the null hypothesis that each predictor's scaled Schoenfeld residual trend is flat over time.

To diagnose both predictors from the report at once, run `cox.zph()` on `fit_pool` (`HR = 0.998`) first; we will re-test after adjusting climate separately.

```r
# Run the proportional hazards test on the pooled Cox model
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
fit_pool <- coxph(Surv(months, failed) ~ paste + climate, data = inv)
z_pool <- cox.zph(fit_pool)
print(z_pool)
#>         chisq df       p
#> paste    10.5  1  0.0012
#> climate  34.4  1 4.5e-09
#> GLOBAL   50.1  2 1.3e-11
```

In assumption tests like `cox.zph()`, larger `chisq` values measure a steeper residual slope (`df = 1` per predictor, `df = 2` combined), and a **small p-value (below 0.05) signals trouble**. Here both `paste` (`p = 0.0012`) and `climate` (`p = 4.5e-09`) reject the flat-slope null, as does the overall `GLOBAL` test (`p = 1.3e-11`).

You can also run `plot(z_pool)` in base R to draw the scaled Schoenfeld residual curves for every predictor without installing any extra packages. By default, R spaces the horizontal axis early-to-late by Kaplan-Meier cumulative failure probability (`1` minus survival) rather than raw months so clusters of early failures spread out.

=== step === quiz
## Predict the cox.zph() Verdict

Suppose a separate rooftop battery pilot truly has a constant hazard ratio of 0.70 across all 36 months, with flat Schoenfeld residuals. What should `cox.zph()` return?

::predict {"correct":2, "gate":true, "code":"cox.zph(fit_battery)", "ok":"Correct. Because the null hypothesis is proportional hazards (zero slope), a large p-value means there is no evidence of a violation.", "no":"Remember what the null hypothesis states: zero slope means proportional hazards holds, so a flat curve produces a large p-value, not a tiny one."}
- A tiny p-value below 0.001 confirming proportional hazards holds.
- A large p-value (for example, 0.62) giving no evidence against proportional hazards.
- A chi-squared statistic equal to the hazard ratio 0.70.
::hint In diagnostic tests, small p-values reject the assumption that everything is fine.

=== step === concept
## Two Violations, Two Different Repairs

Both `climate` and `paste` failed `cox.zph()`, yet we should **not** fix them the same way. Pick the repair based on whether you need to report a hazard ratio for that variable.

| Variable that violates PH | Role in the question | Right repair in `survival` | Trade-off |
|---|---|---|---|
| `climate` (mild vs. arid) | Nuisance confounder we want to control for | `strata(climate)` | Separate baseline hazard per zone; no HR printed for `climate` |
| `paste` (standard vs. silicone) | Main predictor whose effect the team must quantify | `survSplit()` at month 12 | Splits rows at the cutoff to estimate separate early and late HRs |

Why not wrap `paste` in `strata(paste)` too? Stratifying removes the variable from the hazard ratio table completely, so you would lose the exact early-versus-late numbers the warranty team needs to make a decision.

=== step === quiz
## Match Each Diagnosis to the Right Fix

Match each `cox.zph()` finding to the action that fits it best.

::match {"gate":true, "prompt":"Match each finding on the left with the right modeling choice on the right.", "pairs":[["Nuisance confounder with a tilted residual trend","Wrap it in strata() so each group gets its own baseline hazard"],["Main predictor whose effect reverses after month 12","Slice follow-up with survSplit() and fit separate period HRs"],["Flat residual trend with a large cox.zph() p-value","Keep one constant hazard ratio in the standard Cox model"]], "ok":"Clean match. Stratify nuisance confounders, split time for changing main effects, and leave flat predictors alone.", "no":"Ask yourself whether you still need a reported hazard ratio for the violating variable."}
::hint You only lose the hazard ratio when you put a variable inside strata().

=== step === concept
## Fix the Nuisance Covariate with strata(climate)

Start with the nuisance covariate. Wrapping `climate` in `strata(climate)` lets mild and arid rooftops follow completely different baseline hazard curves over time, without forcing a constant arid-vs-mild ratio.

```r
# Stratify out rooftop climate and re-run the PH test
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
fit_strat <- coxph(Surv(months, failed) ~ paste + strata(climate), data = inv)
print(round(summary(fit_strat)$coefficients, 3))
print(cox.zph(fit_strat))
#>                coef exp(coef) se(coef)     z Pr(>|z|)
#> pastesilicone 0.072     1.075    0.177 0.409    0.683
#>        chisq df       p
#> paste     15  1 0.00011
#> GLOBAL    15  1 0.00011
```

Look closely at both tables. `climate` vanished from the coefficient table because it no longer shares a single hazard ratio, yet every risk-set comparison still matches mild to mild and arid to arid. Meanwhile, `paste` still strongly fails `cox.zph()` (`p = 0.00011`), and its pooled HR (`1.075`, the within-climate estimate previewed earlier) is still hiding the reversal.

=== step === tryit
## Hands-On: Stratify Out the Climate Zone

Fill in the two `____` blanks below to give mild and arid rooftops their own baseline hazards inside `coxph()`, then run the proportional hazards diagnostic test on `fit_strat`.

```r
# Build the 180-inverter dataset and stratify out climate
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
fit_strat <- coxph(Surv(months, failed) ~ paste + ____, data = inv)
z_strat <- ____(fit_strat)
print(z_strat)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_strat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_strat[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_strat[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z_strat[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_strat[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_strat\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_strat[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_strat[ \\t]*(?:<-|=)[ \\t]*(?:(?:survival::)?coxph[ \\t]*[(][ \\t]*(?:survival::)?Surv[ \\t]*[(][ \\t]*months[ \\t]*,[ \\t]*failed[ \\t]*[)][ \\t]*~[ \\t]*(?:paste[ \\t]*\\+[ \\t]*(?:survival::)?strata[ \\t]*[(][ \\t]*climate[ \\t]*[)]|(?:survival::)?strata[ \\t]*[(][ \\t]*climate[ \\t]*[)][ \\t]*\\+[ \\t]*paste)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?inv[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:z_strat[ \\t]*(?:<-|=)[ \\t]*(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_strat[ \\t]*[)]|(?:base::)?print[ \\t]*[(][ \\t]*(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_strat[ \\t]*[)][ \\t]*[)]|(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_strat[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Wrapping climate in strata(climate) removes climate from the HR table, and cox.zph(fit_strat) confirms paste alone still fails PH with p = 0.00011.", "no":"Replace the first blank with strata(climate) and the second blank with cox.zph, keeping all existing column and object names."}
::hint Use the survival function that gives a nuisance covariate its own baseline hazard inside the formula.
::hint The diagnostic function that tests Schoenfeld residual slopes starts with cox. and takes fit_strat.
::solution
```r
# Build the 180-inverter dataset and stratify out climate
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
fit_strat <- coxph(Surv(months, failed) ~ paste + strata(climate), data = inv)
z_strat <- cox.zph(fit_strat)
print(z_strat)
```

=== step === concept
## Slice Follow-Up at Month 12 with survSplit()

Now fix `paste` without throwing away its hazard ratio. The function `survSplit()` slices each inverter's timeline at `cut = 12` into start-to-stop time intervals labeled by `tstart` (interval start), `months` (interval end), and `period` (`1` for months 0 to 12, `2` for months 12 to 36).

In the call below, `~ .` tells `survSplit()` to keep all existing predictors and columns from `inv`, and `episode = "period"` sets the name of the new period column (`1` for Year 1, `2` for Years 2 to 3).

Watch what happens to two actual silicone inverters from the dataset:

- **Inverter 92** (failed at month 8.6): stays **1 row**, ending with `failed = 1` in `period = 1`.
- **Inverter 95** (failed at month 18.4): splits into **2 rows**. Row 1 covers `0` to `12.0` with `failed = 0` (it survived Year 1 without failing). Row 2 covers `12` to `18.4` with `failed = 1` in `period = 2`.

```r
# Slice follow-up at month 12 and inspect inverters 92 and 95
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
sp <- survSplit(Surv(months, failed) ~ ., data = inv, cut = 12, episode = "period")
cat("Original rows:", nrow(inv), "| Split rows:", nrow(sp), "\n")
print(sp[sp$id %in% c(92, 95), c("id", "paste", "climate", "tstart", "months", "failed", "period")])
#> Original rows: 180 | Split rows: 312 
#>     id    paste climate tstart months failed period
#> 149 92 silicone    arid      0    8.6      1      1
#> 154 95 silicone    mild      0   12.0      0      1
#> 155 95 silicone    mild     12   18.4      1      2
```

Notice the total jumps from `180` rows to `312` rows: all 180 inverters appear in `period = 1`, and the `132` still running past month 12 (`56` standard + `76` silicone, or `180` minus the `48` Year 1 failures) get a second row in `period = 2` (`180 + 132 = 312`).

=== step === quiz
## Predict the Split Table Structure

Check your mental model of `survSplit()` before fitting the repaired model.

::fill-blank {"gate":true, "prompt":"When 180 inverters start at month 0 and 132 are still running past month 12, survSplit() produces ___ rows; a silicone inverter that fails at month 18.4 has failed equal to ___ in its first row.", "blanks":["312","0"], "bank":["312","0","360","1"], "ok":"Exactly right. Only the 132 units alive past month 12 gain a second row (180 + 132 = 312), and inverter 95 did not fail during months 0 to 12 so its first row gets failed = 0.", "no":"Think row by row: units that already failed before month 12 do not get a second row, and the failure happens in period 2, not period 1."}
::hint Add the 180 starting units to the 132 units that cross month 12.
::hint Ask whether inverter 95 had failed yet at month 12.0.

=== step === concept
## Fit Separate Early and Late Hazard Ratios

Now create two clear `0`/`1` indicator columns: `sil_early` equals `1` only for silicone rows in `period = 1`, and `sil_late` equals `1` only for silicone rows in `period = 2`.

Feed the three-argument `Surv(tstart, months, failed)` response into `coxph()` to pass each row's start and stop months, while keeping `strata(climate)` for the rooftop zone.

Because both indicators equal `0` for every standard-paste row, `sil_early + sil_late` compares silicone directly against standard within Year 1 and separately within Years 2 to 3.

Even though `sil_early` is also `0` for silicone rows in `period = 2`, `Surv(tstart, months, failed)` only compares rows active at the same failure month, so `sil_early` stays strictly inside Year 1 and `sil_late` strictly inside Years 2 to 3.

```r
# Fit separate early and late silicone HRs and re-test PH
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
sp <- survSplit(Surv(months, failed) ~ ., data = inv, cut = 12, episode = "period")
sp$sil_early <- as.integer(sp$paste == "silicone" & sp$period == 1)
sp$sil_late <- as.integer(sp$paste == "silicone" & sp$period == 2)
fit_split <- coxph(Surv(tstart, months, failed) ~ sil_early + sil_late + strata(climate), data = sp)
print(round(summary(fit_split)$conf.int[, c(1, 3, 4)], 2)); print(cox.zph(fit_split))
#>           exp(coef) lower .95 upper .95
#> sil_early      0.33      0.17      0.61
#> sil_late       2.16      1.36      3.42
#>            chisq df    p
#> sil_early 0.0844  1 0.77
#> sil_late  0.2155  1 0.64
#> GLOBAL    0.2999  2 0.86
```

Everything clicks into place. In Year 1, silicone cuts failure hazard by **67%** (`HR = 0.33`, 95% CI 0.17 to 0.61). In Years 2 to 3, silicone **more than doubles** failure hazard (`HR = 2.16`, 95% CI 1.36 to 3.42). And `cox.zph(fit_split)` now passes comfortably (`sil_early p = 0.77`, `sil_late p = 0.64`, `GLOBAL p = 0.86`).

=== step === concept
## Turn the Split Model into a Warranty Call

::prose-only this brief synthesis turns the repaired estimates into the team decision

With the two periods separated (`HR = 0.33` in Year 1, `HR = 2.16` in Years 2 to 3, `GLOBAL p = 0.86`), the warranty team now has the real answer: do not roll out the silicone paste for a 36-month warranty until the drying-out issue after month 12 is fixed.

Explicit `0`/`1` indicator columns like `sil_early` and `sil_late` are used here because they put each period's silicone vs. standard hazard ratio directly in the coefficient table and keep `cox.zph()` easy to read row by row.

When an effect drifts smoothly over time with no sharp break point like month 12, survival models can also estimate continuous time-varying coefficients instead of splitting into discrete windows.

=== step === quiz
## Check Which Statements Hold for the Repaired Model

Select every statement that is true about `fit_split`.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Spot on. The split model recovers both opposite effects, clears the PH diagnostic check, and still adjusts for rooftop climate via separate baseline hazards.", "no":"Remember what strata(climate) removes from the coefficient table, and check that the split model recovers separate early (0.33) and late (2.16) hazard ratios with a flat GLOBAL p-value (0.86)."}
- Silicone paste cuts failure hazard in months 0 to 12 (HR = 0.33) and more than doubles it in months 12 to 36 (HR = 2.16).
- `fit_split` prints a single constant hazard ratio for `climatearid`.
- The `GLOBAL` test from `cox.zph(fit_split)` now shows no remaining PH violation (p = 0.86).
- Using `Surv(tstart, months, failed)` tells `coxph()` which start and stop months belong to each row.
::hint Remember what strata(climate) removes from the coefficient table.

=== step === tryit
## Hands-On: Split at Month 12 and Refit

Complete the two `____` blanks below to split the warranty timeline at month 12 and pass the three-argument interval survival outcome to `coxph()`.

```r
# Split follow-up at month 12 and verify the repaired model passes cox.zph()
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
sp <- survSplit(Surv(months, failed) ~ ., data = inv, cut = ____, episode = "period")
sp$sil_early <- as.integer(sp$paste == "silicone" & sp$period == 1)
sp$sil_late <- as.integer(sp$paste == "silicone" & sp$period == 2)
fit_split <- coxph(Surv(____, months, failed) ~ sil_early + sil_late + strata(climate), data = sp)
print(cox.zph(fit_split))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sp[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sp[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_split[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_split[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_split[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sp[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sp[ \\t]*(?:<-|=)[ \\t]*(?:(?:survival::)?survSplit[ \\t]*[(][ \\t]*(?:survival::)?Surv[ \\t]*[(][ \\t]*months[ \\t]*,[ \\t]*failed[ \\t]*[)][ \\t]*~[ \\t]*\\.[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*inv[ \\t]*,[ \\t]*cut[ \\t]*=[ \\t]*(?:12L?|c[ \\t]*[(][ \\t]*12L?[ \\t]*[)])[ \\t]*,[ \\t]*episode[ \\t]*=[ \\t]*[\"']period[\"'][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_split[ \\t]*(?:<-|=)[ \\t]*(?:(?:survival::)?coxph[ \\t]*[(][ \\t]*(?:survival::)?Surv[ \\t]*[(][ \\t]*tstart[ \\t]*,[ \\t]*months[ \\t]*,[ \\t]*failed[ \\t]*[)][ \\t]*~[ \\t]*(?:sil_early[ \\t]*\\+[ \\t]*sil_late[ \\t]*\\+[ \\t]*(?:survival::)?strata[ \\t]*[(][ \\t]*climate[ \\t]*[)]|sil_late[ \\t]*\\+[ \\t]*sil_early[ \\t]*\\+[ \\t]*(?:survival::)?strata[ \\t]*[(][ \\t]*climate[ \\t]*[)]|(?:survival::)?strata[ \\t]*[(][ \\t]*climate[ \\t]*[)][ \\t]*\\+[ \\t]*sil_early[ \\t]*\\+[ \\t]*sil_late)[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?sp[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_split[ \\t]*[)][ \\t]*[)]|[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_split[ \\t]*[)]|(?:survival::)?cox\\.zph[ \\t]*[(][ \\t]*fit_split[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Splitting at month 12 with Surv(tstart, months, failed) resolves both violations, raising GLOBAL p from 1.3e-11 to 0.86.", "no":"Set cut = 12 in survSplit() and pass tstart as the first argument to Surv(tstart, months, failed)."}
::hint The cut month separates Year 1 from Years 2 to 3.
::hint By default, survSplit() names the new interval-start column tstart.
::solution
```r
# Split follow-up at month 12 and verify the repaired model passes cox.zph()
library(survival)
set.seed(87)
paste <- factor(rep(c("standard", "silicone"), each = 90), levels = c("standard", "silicone"))
climate <- factor(rep(c("mild", "arid"), times = 90), levels = c("mild", "arid"))
months <- numeric(180); failed <- integer(180)
for (i in 1:180) {
  h1 <- (if (climate[i] == "arid") 0.060 else 0.012) * (if (paste[i] == "silicone") 0.35 else 1)
  h2 <- (if (climate[i] == "arid") 0.015 else 0.042) * (if (paste[i] == "silicone") 2.25 else 1)
  t1 <- rexp(1, h1); t_ev <- if (t1 <= 12) t1 else 12 + rexp(1, h2); t_cens <- runif(1, 26, 36)
  months[i] <- if (t_ev <= t_cens) pmax(0.1, round(t_ev, 1)) else round(t_cens, 1)
  failed[i] <- as.integer(t_ev <= t_cens)
}
inv <- data.frame(id = 1:180, paste, climate, months, failed)
sp <- survSplit(Surv(months, failed) ~ ., data = inv, cut = 12, episode = "period")
sp$sil_early <- as.integer(sp$paste == "silicone" & sp$period == 1)
sp$sil_late <- as.integer(sp$paste == "silicone" & sp$period == 2)
fit_split <- coxph(Surv(tstart, months, failed) ~ sil_early + sil_late + strata(climate), data = sp)
print(cox.zph(fit_split))
```

=== step === concept
## Choose Your Cutoff Thoughtfully

Always pick `survSplit()` cutoffs from domain knowledge (like a one-year warranty milestone or known material aging point) or from the overall shape of the Schoenfeld residual curve. Avoid testing dozens of cutoffs just to chase the smallest p-value, which inflates false positives.

Here is the four-part habit to take into every Cox analysis:

- Plot Kaplan-Meier curves first to watch for crossing or converging gaps.
- Run `cox.zph()` and inspect its residual plot for any tilted slope.
- Wrap violating nuisance confounders in `strata()`, and split time with `survSplit()` for violating main predictors.
- Re-run `cox.zph()` on the repaired model to confirm the trend is flat.

=== step === quiz
## Order the PH Repair Workflow

Drag the actions into the order you should follow when auditing and repairing a Cox model.

::reorder {"gate":true, "prompt":"Put these four steps in order from initial model fit to verified fix.", "ok":"That sequence keeps every decision grounded: check the assumption before trusting any hazard ratio, pick the repair by variable role, and always re-test at the end.", "no":"Fit and test first, decide which repair matches each variable's role, then verify the repaired model with cox.zph()."}
- Fit the initial Cox model and run cox.zph() to inspect p-values and residual trends.
- Separate violating nuisance confounders from violating main predictors.
- Apply strata() to nuisance confounders and survSplit() to changing main effects.
- Re-run cox.zph() on the repaired model to verify no residual tilt remains.
::hint You cannot pick between strata() and survSplit() until you know which variables failed cox.zph().

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Grambsch and Therneau (1994), Proportional Hazards Tests and Diagnostics Based on Weighted Residuals, Biometrika 81(3):515-526](https://doi.org/10.1093/biomet/81.3.515)
- [Therneau, Crowson, and Atkinson, Using Time Dependent Covariates and Time Dependent Coefficients in the Cox Model (survival package vignette)](https://cran.r-project.org/web/packages/survival/vignettes/timedep.pdf)
- [R survival Package Reference Manual (coxph, cox.zph, strata, and survSplit)](https://cran.r-project.org/web/packages/survival/survival.pdf)
- [R survival Package on CRAN](https://cran.r-project.org/package=survival)

=== step === complete
## You Can Diagnose and Repair Broken Hazards

You can now spot when a single pooled hazard ratio hides opposite early and late effects by combining survival curves, scaled Schoenfeld residuals, and `cox.zph()`. When proportional hazards fails, you know when to stratify out a nuisance covariate with `strata()` and when to slice follow-up with `survSplit()` to report separate early and late hazard ratios.

In the next topic, you will handle predictors whose measured values themselves update during follow-up rather than staying fixed at baseline.
