---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "10"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Synthetic-Control-for-a-Single-Treated-Market.html"
course_next: "Placebo-Tests-and-Unmeasured-Confounding.html"
curriculum_id: "3.80.10"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 10: Doubly-Robust Estimation and Double Machine Learning"
catalog_blurb: "Two chances to be right, and the cross-fitting that keeps a flexible model honest."
description: "Vantage's 90-day value differs by $302 between callers and non-callers, but team size and lead score drive both. AIPW and cross-fitting find the true $150 lift."
keywords: "doubly robust estimation, augmented inverse probability weighting, AIPW, double machine learning, cross-fitting, Neyman orthogonality, propensity score, outcome regression, regularization bias, causal inference"
mathjax: false
webr: true
---

=== step === cover
## Doubly-Robust Estimation and Double Machine Learning

Today let's understand doubly robust estimation and double machine learning, two ways to pull a trustworthy treatment effect out of data where nobody was ever randomly assigned to anything.

Vantage is a project-management SaaS with 2,000 trial signups. Each signup requested a number of seats, team_size, anywhere from 1 to 40. Marketing also scores every signup's warmth before they ever touch the product, lead_score, from 0 to 100. Some of these signups went on to book a 20-minute onboarding call with Vantage's team, and Vantage wants to know one thing: how much does that call actually raise a signup's 90-day contract value?

team_size and lead_score do not just sit there quietly. Both of them push a signup toward booking the call, and both of them push a signup's 90-day value up on their own, call or no call. That double pull is exactly what makes a plain comparison between callers and non-callers unsafe to trust.

Here is a sample of 130 of Vantage's 2,000 signups, each one's team size against its 90-day value, colored by whether that signup took the call.

::widget chart-plotter {"data":[{"x":37,"y":1147.1,"fill":"took the call"},{"x":38,"y":1070.5,"fill":"took the call"},{"x":33,"y":733.7,"fill":"did not take the call"},{"x":36,"y":1145.4,"fill":"took the call"},{"x":31,"y":935.6,"fill":"took the call"},{"x":16,"y":983.1,"fill":"took the call"},{"x":37,"y":1010.9,"fill":"took the call"},{"x":22,"y":680.0,"fill":"did not take the call"},{"x":29,"y":848.1,"fill":"did not take the call"},{"x":25,"y":558.5,"fill":"did not take the call"},{"x":31,"y":857.9,"fill":"took the call"},{"x":29,"y":767.9,"fill":"did not take the call"},{"x":37,"y":734.9,"fill":"did not take the call"},{"x":21,"y":935.2,"fill":"took the call"},{"x":15,"y":571.2,"fill":"did not take the call"},{"x":13,"y":645.1,"fill":"took the call"},{"x":20,"y":708.7,"fill":"took the call"},{"x":38,"y":1066.7,"fill":"took the call"},{"x":15,"y":884.2,"fill":"took the call"},{"x":14,"y":560.1,"fill":"took the call"},{"x":5,"y":468.5,"fill":"did not take the call"},{"x":37,"y":1227.9,"fill":"took the call"},{"x":5,"y":682.9,"fill":"took the call"},{"x":28,"y":988.7,"fill":"took the call"},{"x":31,"y":791.3,"fill":"did not take the call"},{"x":39,"y":1149.8,"fill":"took the call"},{"x":17,"y":786.3,"fill":"took the call"},{"x":18,"y":782.9,"fill":"took the call"},{"x":37,"y":843.0,"fill":"took the call"},{"x":3,"y":321.0,"fill":"did not take the call"},{"x":26,"y":877.3,"fill":"took the call"},{"x":10,"y":596.4,"fill":"did not take the call"},{"x":31,"y":826.5,"fill":"took the call"},{"x":31,"y":1059.8,"fill":"took the call"},{"x":37,"y":1128.0,"fill":"took the call"},{"x":21,"y":887.7,"fill":"took the call"},{"x":36,"y":1017.8,"fill":"took the call"},{"x":1,"y":684.9,"fill":"took the call"},{"x":29,"y":1114.2,"fill":"took the call"},{"x":21,"y":910.5,"fill":"took the call"},{"x":19,"y":952.0,"fill":"took the call"},{"x":29,"y":1191.4,"fill":"took the call"},{"x":38,"y":1063.1,"fill":"took the call"},{"x":23,"y":740.5,"fill":"did not take the call"},{"x":30,"y":966.7,"fill":"took the call"},{"x":38,"y":1082.4,"fill":"took the call"},{"x":30,"y":617.7,"fill":"did not take the call"},{"x":18,"y":664.6,"fill":"did not take the call"},{"x":36,"y":664.3,"fill":"did not take the call"},{"x":38,"y":1055.9,"fill":"took the call"},{"x":1,"y":257.2,"fill":"did not take the call"},{"x":35,"y":1012.0,"fill":"took the call"},{"x":21,"y":784.9,"fill":"took the call"},{"x":26,"y":977.7,"fill":"took the call"},{"x":27,"y":1040.1,"fill":"took the call"},{"x":12,"y":676.2,"fill":"took the call"},{"x":20,"y":883.9,"fill":"took the call"},{"x":32,"y":865.4,"fill":"took the call"},{"x":28,"y":949.0,"fill":"took the call"},{"x":31,"y":834.2,"fill":"took the call"},{"x":20,"y":477.6,"fill":"did not take the call"},{"x":16,"y":700.9,"fill":"took the call"},{"x":27,"y":992.0,"fill":"took the call"},{"x":13,"y":788.0,"fill":"took the call"},{"x":33,"y":982.5,"fill":"took the call"},{"x":29,"y":777.9,"fill":"did not take the call"},{"x":13,"y":647.7,"fill":"took the call"},{"x":20,"y":644.3,"fill":"took the call"},{"x":12,"y":478.8,"fill":"took the call"},{"x":25,"y":685.6,"fill":"did not take the call"},{"x":2,"y":376.8,"fill":"did not take the call"},{"x":3,"y":385.6,"fill":"did not take the call"},{"x":33,"y":696.1,"fill":"took the call"},{"x":30,"y":1123.0,"fill":"took the call"},{"x":14,"y":780.7,"fill":"took the call"},{"x":14,"y":562.2,"fill":"took the call"},{"x":20,"y":850.6,"fill":"took the call"},{"x":5,"y":732.8,"fill":"took the call"},{"x":27,"y":921.2,"fill":"took the call"},{"x":39,"y":882.5,"fill":"took the call"},{"x":34,"y":1064.4,"fill":"took the call"},{"x":3,"y":396.9,"fill":"took the call"},{"x":29,"y":925.0,"fill":"took the call"},{"x":30,"y":1100.1,"fill":"took the call"},{"x":20,"y":656.4,"fill":"took the call"},{"x":24,"y":848.1,"fill":"took the call"},{"x":37,"y":1032.2,"fill":"took the call"},{"x":30,"y":893.2,"fill":"did not take the call"},{"x":35,"y":838.6,"fill":"took the call"},{"x":39,"y":1142.6,"fill":"did not take the call"},{"x":22,"y":872.6,"fill":"took the call"},{"x":11,"y":843.1,"fill":"took the call"},{"x":13,"y":546.0,"fill":"did not take the call"},{"x":10,"y":645.1,"fill":"took the call"},{"x":2,"y":238.1,"fill":"did not take the call"},{"x":19,"y":523.7,"fill":"did not take the call"},{"x":1,"y":540.1,"fill":"did not take the call"},{"x":37,"y":1126.7,"fill":"took the call"},{"x":38,"y":1049.1,"fill":"took the call"},{"x":9,"y":542.4,"fill":"took the call"},{"x":16,"y":770.7,"fill":"did not take the call"},{"x":30,"y":536.2,"fill":"did not take the call"},{"x":9,"y":290.1,"fill":"did not take the call"},{"x":22,"y":865.6,"fill":"took the call"},{"x":14,"y":839.2,"fill":"took the call"},{"x":13,"y":532.5,"fill":"took the call"},{"x":2,"y":668.6,"fill":"took the call"},{"x":20,"y":890.2,"fill":"took the call"},{"x":15,"y":486.5,"fill":"took the call"},{"x":30,"y":959.3,"fill":"took the call"},{"x":25,"y":845.1,"fill":"did not take the call"},{"x":24,"y":929.7,"fill":"took the call"},{"x":12,"y":722.9,"fill":"took the call"},{"x":29,"y":797.2,"fill":"took the call"},{"x":15,"y":556.7,"fill":"did not take the call"},{"x":37,"y":910.9,"fill":"took the call"},{"x":40,"y":1130.6,"fill":"took the call"},{"x":23,"y":588.4,"fill":"did not take the call"},{"x":33,"y":1082.7,"fill":"took the call"},{"x":3,"y":75.8,"fill":"did not take the call"},{"x":26,"y":629.5,"fill":"took the call"},{"x":12,"y":793.4,"fill":"took the call"},{"x":32,"y":1041.6,"fill":"took the call"},{"x":6,"y":442.4,"fill":"took the call"},{"x":23,"y":581.1,"fill":"did not take the call"},{"x":25,"y":874.5,"fill":"took the call"},{"x":35,"y":741.2,"fill":"did not take the call"},{"x":3,"y":574.5,"fill":"took the call"},{"x":15,"y":908.5,"fill":"took the call"},{"x":38,"y":1064.5,"fill":"took the call"}],"geoms":["point"],"x":"team_size","y":"value"}

Callers skew toward bigger teams and higher values in this sample. Whether that is the call's own doing, or just bigger, warmer-lead teams showing up on both sides of the picture, is exactly the question a fair estimate of the call's effect has to answer.

=== step === concept
## The naive comparison, and why it is biased

Build Vantage's full signup data first, since every number in this lesson is computed from it.

```r
# Build Vantage's 2,000 trial signups: team size, lead score, whether they booked the call, and 90-day value
set.seed(42)
n <- 2000
team_size <- round(runif(n, 1, 40))       # seats requested, 1 to 40
lead_score <- round(runif(n, 0, 100))     # marketing's warmth score, 0 to 100

D <- rbinom(n, 1, plogis(-2 + 0.05 * team_size + 0.04 * lead_score))        # 1 = booked the call
value <- 200 + 15 * team_size + 3 * lead_score + 150 * D + rnorm(n, 0, 80)  # 90-day contract value, dollars

table(D)
#> D
#>    0    1 
#>  632 1368 
```

`plogis()` takes any number and squeezes it into a probability between 0 and 1, so `plogis(-2 + 0.05 * team_size + 0.04 * lead_score)` turns every signup's team size and lead score into its own chance of booking the call. A bigger team or a warmer lead pushes that chance up. `rbinom()` then flips a coin at that chance for every signup to decide `D`, which comes out to 632 signups who did not book and 1,368 who did.

`value` is built from four pieces: a base of $200, $15 more for every seat the signup requested, $3 more for every point of lead score, and $150 more if the signup booked the call, plus some ordinary noise. That $150 multiplying `D` is the true effect this lesson already knows, because it is the number used to build the data.

Now run the comparison an analyst with only Vantage's real, observed data could actually make.

```r
# Compare mean 90-day value between signups who booked the call and signups who did not
naive_gap <- mean(value[D == 1]) - mean(value[D == 0])
round(naive_gap, 1)
#> [1] 302.4
```

$302.4, exactly double the true $150. The reason is sitting right there in the two formulas you just ran. `team_size` and `lead_score` feed straight into `D`, through `plogis()`, and they also feed straight into `value`, on their own, with no help from `D` at all. So part of that $302.4 gap is the $150 the call genuinely adds, and the rest of it is bigger, warmer-lead teams simply showing up more often among the callers, teams that would have posted a higher 90-day value with or without the call.

=== step === concept
## The outcome-regression estimator

Try the direct fix first: regress value on everything that might be driving it, team size, lead score and whether the signup booked the call, all at once, and read off the coefficient on `D`.

```r
# Regress 90-day value on team size, lead score and whether the signup booked the call
out_fit <- lm(value ~ team_size + lead_score + D)
round(coef(out_fit), 2)
#> (Intercept)   team_size  lead_score           D 
#>      194.45       15.23        2.98      150.59 
```

This is an **outcome regression**: a model of the outcome, 90-day value, written as a function of the treatment and whatever else might be confounding it. Once `team_size` and `lead_score` are both sitting in the equation alongside `D`, the model has already given each of them credit for their own share of value, so the coefficient left over on `D`, 150.59, is a clean read of the call's own effect, not tangled up with team size or lead score anymore. It lands almost exactly on the true $150.

It lands there because this model's shape matches the real one. The equation used to build `value` was also an intercept plus a team_size term, a lead_score term, and a `D` term, added together in exactly this way. That match is doing all the work: an outcome regression recovers the truth when its functional form is right, and there is no way to check that from the fit alone.

=== step === concept
## The propensity model, IPW, and checking overlap first

A second, completely different fix starts from the other end: instead of modeling value, model who books the call in the first place.

```r
# Fit a propensity model: the probability of booking the call, given team size and lead score
ps_fit <- glm(D ~ team_size + lead_score, family = binomial)
round(coef(ps_fit), 3)
#> (Intercept)   team_size  lead_score 
#>      -1.843       0.046       0.038 
```

`glm()` with `family = binomial` fits a model for a yes-or-no outcome, here whether a signup booked the call. The fitted value it hands back for each signup is called a **propensity score**: the estimated chance that signup books the call, given its own team size and lead score, estimated straight from Vantage's data.

Before trusting anything built on top of these scores, check **overlap**: whether both groups, callers and non-callers, actually show up across the same range of propensity scores.

```r
# Check overlap: the range of propensity scores inside each group, and how many sit near the edges
ps <- ps_fit$fitted.values
round(range(ps[D == 1]), 3)
round(range(ps[D == 0]), 3)
sum(ps[D == 0] > 0.9)
sum(ps[D == 1] < 0.1)
#> [1] 0.164 0.977
#> [1] 0.157 0.965
#> [1] 22
#> [1] 0
```

Callers range from 0.164 to 0.977 on propensity score. Non-callers range from 0.157 to 0.965, almost the identical span, and 22 of them sit above 0.9, right alongside callers who scored just as high. Neither group is missing from any part of the scale the other one occupies, so overlap holds here: for any propensity score Vantage's model can produce, there is a real signup from both sides to compare against.

With overlap checked, turn each propensity score into a weight: **inverse probability weighting**, or IPW, weights a caller by 1 divided by their propensity score, and a non-caller by 1 divided by 1 minus their propensity score.

```r
# Weight every signup by 1 over its propensity score if it booked, or 1 over 1 minus it if it did not
ipw_estimate <- mean(D * value / ps) - mean((1 - D) * value / (1 - ps))
round(ipw_estimate, 1)
#> [1] 146.7
```

$146.7, close to the true $150, and it got there without ever modeling `value` directly. A signup with a propensity score near 0.5 was nearly a coin flip to book, so weighting corrects for them heavily. A signup with a propensity score near 0.95 was almost certain to book anyway, so there was hardly any correction left to make. Spread across all 2,000 signups, that reweighting makes callers and non-callers look alike on team size and lead score, the very things that were confounding the naive gap.

The widget below carries its own built-in treated and control groups, not Vantage's signups directly, so toggle it to see the same overlap check, before and after weighting, run on a different dataset.

::widget matching-overlap {}

Before weighting, that widget's two groups sit apart on propensity score and the balance number between them is large. After, they line up, and the balance number falls toward zero, the same kind of shrinkage that just let Vantage's own $146.7 land close to the truth.

=== step === concept
## Two chances to be right: the AIPW estimator

Outcome regression and IPW each recovered close to the truth, but each one leaned on exactly one model being right, with no way to check that from the fit alone. **Augmented inverse probability weighting**, or AIPW, combines both models so that only one of the two needs to be right.

```r
# Define AIPW: the outcome model's own prediction for each signup, plus a propensity-weighted correction
aipw <- function(value, D, ps, mu1, mu0) {
  mean(D * (value - mu1) / ps + mu1) - mean((1 - D) * (value - mu0) / (1 - ps) + mu0)
}

mu1_right <- predict(out_fit, newdata = data.frame(team_size, lead_score, D = 1))
mu0_right <- predict(out_fit, newdata = data.frame(team_size, lead_score, D = 0))
round(aipw(value, D, ps, mu1_right, mu0_right), 1)
#> [1] 151.5
```

`mu1` and `mu0` are the outcome model's own prediction for every signup, once as if they had booked and once as if they had not, using the same `out_fit`. AIPW starts from those predictions and adds a correction built from each signup's actual residual, weighted by its propensity score, for whichever group that signup was really in. If the outcome model is exactly right, that correction term is pure noise and averages toward zero, leaving the right answer. If the propensity model is exactly right instead, the correction exactly cancels out whatever the outcome model got wrong. With both correct here, AIPW lands at $151.5.

The real test is what happens when one of the two models is wrong. Build a wrong outcome model, missing `lead_score`, and a wrong propensity model, missing `team_size`, and look at what each one gives on its own, outside AIPW.

```r
# Build a wrong outcome model (missing lead_score) and a wrong propensity model (missing team_size)
out_wrong <- lm(value ~ team_size + D)
round(coef(out_wrong)[["D"]], 1)
#> [1] 231.8

ps_wrong_fit <- glm(D ~ lead_score, family = binomial)
ps_wrong <- ps_wrong_fit$fitted.values
ipw_wrong <- mean(D * value / ps_wrong) - mean((1 - D) * value / (1 - ps_wrong))
round(ipw_wrong, 1)
#> [1] 230.9
```

Both wrong models, used alone, are badly biased: $231.8 and $230.9, nearly as far off as the naive $302.4. Now pair each wrong model with the OTHER model, the one that is still correct, inside AIPW.

```r
# Pair each wrong model with the OTHER, correct model inside AIPW
mu1_wrong <- predict(out_wrong, newdata = data.frame(team_size, D = 1))
mu0_wrong <- predict(out_wrong, newdata = data.frame(team_size, D = 0))
round(aipw(value, D, ps, mu1_wrong, mu0_wrong), 1)        # wrong outcome, right propensity
round(aipw(value, D, ps_wrong, mu1_right, mu0_right), 1)  # right outcome, wrong propensity
#> [1] 149.2
#> [1] 151.9
```

$149.2 and $151.9, both close to the true $150. The exact same wrong outcome model that gave $231.8 alone gives $149.2 once AIPW pairs it with a correct propensity model. The exact same wrong propensity model that gave $230.9 alone gives $151.9 once AIPW pairs it with a correct outcome model. This is the **doubly-robust property**: AIPW stays consistent as long as at least one of its two models is correct, not both, and overlap keeps the weights from blowing up either way.

Here are all eight numbers from Vantage's data so far, side by side.

::widget styled-table {"cols":["method","which model is correct","estimate ($)"],"rows":[["Naive comparison","neither",302.4],["Outcome regression","outcome",150.6],["Outcome regression","outcome (wrong, missing lead_score)",231.8],["IPW","propensity",146.7],["IPW","propensity (wrong, missing team_size)",230.9],["AIPW","both",151.5],["AIPW","propensity only (outcome wrong)",149.2],["AIPW","outcome only (propensity wrong)",151.9]],"formats":{"estimate ($)":"1dp"},"title":"Eight estimates of the onboarding call effect, side by side","note":"The true effect built into the simulated data is $150."}

Read down the "estimate" column. Every row where at least one model is correct lands close to 150. The only two rows that drift badly, 231.8 and 230.9, are exactly the two where a wrong model was used alone, with no second model inside AIPW to cover for it.

=== step === quiz
## Quick check: the doubly-robust property

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- AIPW only works if both the outcome model and the propensity model are correctly specified. ::no Not quite. Vantage's own numbers say otherwise. With a wrong outcome model but a right propensity model, AIPW still landed at 149.2. With a wrong propensity model but a right outcome model, it landed at 151.9. Neither case needed the other model to also be right.
- AIPW is consistent if at least one of its two models, the outcome model or the propensity model, is correctly specified, provided overlap holds so the weights stay finite. ::ok Right. That is the doubly-robust property. Vantage's numbers showed it directly: either wrong model alone gave a badly biased estimate near 231, but paired inside AIPW with the other, correct model, the damage nearly disappeared, 149.2 and 151.9, both close to the true 150.
- AIPW works because the errors in a wrong outcome model and a wrong propensity model cancel each other out, as long as both are wrong in opposite directions. ::no AIPW's two good numbers, 149.2 and 151.9, each came from pairing ONE wrong model with ONE correct model, never two wrong models cancelling out. Pair two wrong models together and AIPW has nothing correct left to lean on.
- AIPW needs at least one correct model, but whether the propensity scores show overlap makes no difference to that guarantee. ::no Three of these four either demand more than AIPW needs or drop a condition it does need. AIPW is consistent with only one of its two models correct, but only if overlap holds: without a real signup from the other group near every propensity score, the weights 1 over ps or 1 over 1 minus ps blow up, and the correction that makes AIPW doubly robust stops behaving.

=== step === concept
## A flexible model, fit and scored on the same data

Vantage's actual signup form collects 30 more fields that nobody on the team has ever checked for usefulness. Take a 300-row slice of signups and throw all 32 fields, team size, lead score, and the 30 unchecked ones, into the outcome model and the propensity model at once, the two **nuisance models** this lesson has been building all along, called that because neither one is the number Vantage actually wants; they only exist to make the treatment-effect estimate correct.

```r
# A 300-row slice of Vantage's signups, with 30 more fields nobody has checked for usefulness yet
set.seed(278)
nq <- 300
team_size_q <- round(runif(nq, 1, 40))
lead_score_q <- round(runif(nq, 0, 100))
D_q <- rbinom(nq, 1, plogis(-2 + 0.05 * team_size_q + 0.04 * lead_score_q))
value_q <- 200 + 15 * team_size_q + 3 * lead_score_q + 150 * D_q + rnorm(nq, 0, 80)

noise_fields <- matrix(rnorm(nq * 30), nrow = nq)
colnames(noise_fields) <- paste0("field", 1:30)
vantage_q <- data.frame(team_size = team_size_q, lead_score = lead_score_q, D = D_q, value = value_q, noise_fields)

# Fit a flexible outcome model on all 32 fields, scored on these SAME 300 rows
flex_fit <- lm(value ~ ., data = vantage_q)
round(summary(flex_fit)$r.squared, 3)
round(coef(flex_fit)[["D"]], 1)
#> [1] 0.917
#> [1] 159.7
```

An R-squared of 0.917 looks like an excellent fit. But only 2 of these 32 fields, team size and lead score, are real. The other 30 are random noise that Vantage never checked. Handing a flexible model 30 extra noise columns on just 300 rows lets it fit that one sample's particular quirks, not the real relationship, and a suspiciously high R-squared like this is a warning sign, not a compliment.

Now fit a flexible propensity model the same way, on the same 32 fields, and compute AIPW with both models fit and scored on this same 300-row sample.

```r
# A flexible propensity model on the same 32 fields, fit and scored on the same 300 rows, then AIPW
ps_flex_fit <- glm(D ~ . - value, data = vantage_q, family = binomial)
ps_flex <- ps_flex_fit$fitted.values
mu1_flex <- predict(flex_fit, newdata = transform(vantage_q, D = 1))
mu0_flex <- predict(flex_fit, newdata = transform(vantage_q, D = 0))

insample_estimate <- aipw(value_q, D_q, ps_flex, mu1_flex, mu0_flex)
round(insample_estimate, 1)
#> [1] 160.2
```

$160.2, above the true $150, even though AIPW is doubly robust and the two flexible models fit the data closely. The cause is not a wrong model this time. It is that both nuisance models were allowed to see and memorize the exact 300 rows they were then scored on, so each model's own noise-fitting leaks straight into the final estimate. This is called **regularization bias**: fitting a flexible model and evaluating it on the same data it trained on lets memorized noise pass through as if it were signal.

=== step === concept
## Cross-fitting: the fix for regularization bias

The fix is simple to state: never let a nuisance model see the row it is about to be scored on. Split the 300 rows into 5 folds of 60. For each fold in turn, fit both nuisance models on the other 4 folds, 240 rows the model has never been scored on, then compute that fold's AIPW using only the held-out 60 rows.

```r
# Split the 300 rows into 5 folds; fit both nuisance models on the other 4, score only the held-out fold
set.seed(278)
fold <- sample(rep(1:5, length.out = nq))

fold_estimates <- numeric(5)
for (k in 1:5) {
  train <- vantage_q[fold != k, ]
  test <- vantage_q[fold == k, ]
  out_k <- lm(value ~ ., data = train)
  ps_k <- glm(D ~ . - value, data = train, family = binomial)
  ps_test <- predict(ps_k, newdata = test, type = "response")
  mu1_test <- predict(out_k, newdata = transform(test, D = 1))
  mu0_test <- predict(out_k, newdata = transform(test, D = 0))
  fold_estimates[k] <- aipw(test$value, test$D, ps_test, mu1_test, mu0_test)
}
round(fold_estimates, 1)
round(mean(fold_estimates), 1)
#> [1] 161.4  93.8 192.3 150.1 164.4
#> [1] 152.4
```

Each individual fold swings around quite a bit, from 93.8 to 192.3, because each one is scored on just 60 rows by a model trained on only 240. But their average, $152.4, sits far closer to the true $150 than the in-sample $160.2 did. Rotating which fold gets held out is called **cross-fitting**, and it removed $7.8 of the $10.2 gap the in-sample estimate carried, just by making sure no model was ever scored on a row it had already memorized.

The widget below carries its own generic, 20-row dataset, not Vantage's 300 rows, so step through its folds to see the same rotating train-then-validate split Vantage's own 5 folds just used.

::widget cv-folds {"k":5}

Step the widget's k forward and watch which rows count as training and which one fold counts as validation at each stop. That rotation, trained-on-4-scored-on-1, repeated until every row has had its turn being scored, is exactly what produced Vantage's five numbers above.

=== step === concept
## What double machine learning actually is
::prose-only the three pieces are named against what was built, not drawn

Three pieces, each one already built in this lesson, combine into a method with its own name.

1. Flexible models for the nuisance functions: the 32-field outcome and propensity models fit on the 300-row slice, instead of the two-variable models fit on the full 2,000 signups.
2. The AIPW score, whose sensitivity to a moderately wrong model is small. Vantage's own numbers already priced exactly how small: a wrong outcome model alone gave 231.8, but paired inside AIPW with a correct propensity model it gave 149.2, and a wrong propensity model alone gave 230.9 but paired with a correct outcome model it gave 151.9. That low sensitivity to one wrong piece has a name of its own, **Neyman orthogonality**, and it is what let AIPW absorb each wrong model's damage so completely.
3. Cross-fitting, so a flexible model's own memorized noise never leaks into the number it produces, the fix that pulled the in-sample 160.2 down to the cross-fitted 152.4.

Put those three pieces together, flexible nuisance models, an AIPW score built for low sensitivity to a moderately wrong model, and cross-fitting to stop that flexibility's own noise from leaking into the estimate, and the combination has a name: **double machine learning**, or Double ML.

=== step === quiz
## Quick check: doubly robust and cross-fitted, together

The in-sample AIPW estimate came back at 160.2, above the true 150, even though the propensity and outcome models were both flexible and both fit the data closely. What actually caused that, and what fixed it?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Vantage's overlap has broken down inside the 300-row slice, with some signups sitting at a propensity score near 0 or 1. ::no Nothing in this lesson's propensity checks pointed to a positivity violation here. The actual cause sits in how the nuisance models were evaluated, not in a gap in overlap.
- The outcome model is missing a real predictor, the same mistake the earlier wrong outcome model made. ::no That earlier wrong outcome model was missing lead_score on purpose. Here, both nuisance models see team_size and lead_score along with all 30 extra fields; nothing real is missing from either one.
- Both nuisance models were fit and scored on the very same 300 rows, so their 30 extra noise fields memorized that one sample instead of the real relationship. Cross-fitting fixes it by scoring each model only on rows it never trained on. ::ok Right. That is regularization bias, not a wrong model and not a broken overlap. Cross-fitting fixed it directly: the five fold-level estimates, each scored on rows its own nuisance models never saw, averaged to 152.4, far closer to 150 than the in-sample 160.2.
- The true effect genuinely sits around 160 in this particular 300-row sample, not 150. ::no The true effect is fixed at 150 everywhere in this lesson's simulated data, including this 300-row slice: it is the same number used to build value for every signup, here and in the full 2,000. 160.2 is a biased estimate of that same fixed 150, not evidence that 150 moved.

=== step === tryit
## Your turn: cross-fitted vs. in-sample

Vantage's 5 fold-level AIPW estimates and its in-sample estimate are both already on this page. Average the fold estimates, then subtract that average from the in-sample number to size the bias cross-fitting removed.

```r
# Vantage's own 5 fold-level AIPW estimates, and its in-sample AIPW estimate for comparison
fold_estimates <- c(161.4, 93.8, 192.3, 150.1, 164.4)
insample_estimate <- 160.2

cross_fit_estimate <- NA  # replace: the average of the 5 fold estimates
bias_removed <- NA        # replace: the in-sample estimate minus the cross-fit estimate
cross_fit_estimate
bias_removed
#> [1] NA
#> [1] NA
```
::check {"regex": "(?=[\\s\\S]*mean[(]fold_estimates[)])(?=[\\s\\S]*insample_estimate\\s*-)", "gate": true, "difficulty": "intermediate", "ok": "Right: a cross-fit estimate of 152.4, and a bias_removed of 7.8. Cross-fitting pulled the estimate within 2.4 dollars of the true 150, down from 10.2 dollars in-sample.", "no": "Average the five fold estimates first: cross_fit_estimate <- mean(fold_estimates). Then subtract it from the in-sample number: bias_removed <- insample_estimate - cross_fit_estimate."}
::solution
```r
# Average Vantage's 5 fold estimates, then size the bias cross-fitting removed
fold_estimates <- c(161.4, 93.8, 192.3, 150.1, 164.4)
insample_estimate <- 160.2

cross_fit_estimate <- mean(fold_estimates)
bias_removed <- insample_estimate - cross_fit_estimate
cross_fit_estimate
bias_removed
#> [1] 152.4
#> [1] 7.8
```

=== step === concept
## References

- [Estimation of Regression Coefficients When Some Regressors Are Not Always Observed](https://doi.org/10.1080/01621459.1994.10476818) - Robins, J.M., Rotnitzky, A., Zhao, L.P. (1994), Journal of the American Statistical Association, 89(427), 846-866. The original augmented inverse-probability-weighted estimator, from which doubly robust estimation grew.
- [Doubly Robust Estimation in Missing Data and Causal Inference Models](https://doi.org/10.1111/j.1541-0420.2005.00377.x) - Bang, H., Robins, J.M. (2005), Biometrics, 61(4), 962-973. The paper that named and formalized doubly robust estimation for causal inference.
- [Double/Debiased Machine Learning for Treatment and Structural Parameters](https://doi.org/10.1111/ectj.12097) - Chernozhukov, V. et al. (2018), The Econometrics Journal, 21(1), C1-C68. The paper that defined double machine learning: orthogonal scores, cross-fitting, and the theory behind both.
- [Causal Inference for the Brave and True, Chapter 12: Doubly Robust Estimation](https://nbviewer.org/github/matheusfacure/python-causality-handbook/blob/master/causal-inference-for-the-brave-and-true/12-Doubly-Robust-Estimation.ipynb) - Facure, M. A practical, worked walkthrough of the same doubly robust estimator, built from scratch.
- [The DoubleML package for R (documentation)](https://docs.doubleml.org/stable/) - Bach, P., Chernozhukov, V., Kurz, M.S., Spindler, M. The production implementation to reach for instead of hand-coding a cross-fitting loop.

=== step === complete
## What you can take into the next observational estimate

You now have a full ladder of estimators for Vantage's confounded call effect, and you know exactly what each one leans on to stay honest.

- The naive comparison, $302.4, is nearly double the true $150, because team size and lead score drive both who books the call and the value itself.
- An outcome regression and a propensity-weighted comparison each recovered close to the truth, $150.6 and $146.7, but only because each one's model happened to match the real pattern in Vantage's data.
- AIPW needs only ONE of those two models right. Pairing a wrong model with a correct one still landed at $149.2 and $151.9, while that same wrong model alone, outside AIPW, landed near $231.
- A flexible model fit and scored on the same 300 rows memorized that one sample, an R-squared of 0.917 from 32 fields where only 2 were real, and biased the estimate to $160.2.
- Cross-fitting, scoring each fold's nuisance models only on rows they never trained on, pulled the average back to $152.4. Flexible nuisance models, an AIPW score built for low sensitivity to one wrong model, and cross-fitting together are what double machine learning actually is.

The next lesson in this course asks how strong a confounder Vantage never measured would have to be before it could explain this result away.
