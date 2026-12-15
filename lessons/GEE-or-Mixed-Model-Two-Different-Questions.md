---
title: "Mixed Effects and Longitudinal Models Lesson 5: GEE or mixed model, two different questions"
slug: "GEE-or-Mixed-Model-Two-Different-Questions"
description: "A mixed model and GEE fit the same clustered binary data and report different coefficients. See why both are right, and what each one actually measures."
keywords: "GEE, generalized estimating equations, subject-specific effect, population-averaged effect, mixed model in R, geeglm, cluster-robust standard error, sandwich estimator, working correlation, logistic mixed model"
mathjax: false
webr: true
post_type: "LESSON"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "5"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Reading-Variance-Components-and-the-ICC"
course_next: "Correlated-Residuals-Inside-a-Group"
curriculum_id: "4.90.5"
lesson_access: "pro"
catalog_blurb: "Why a mixed model and GEE answer different questions on the same data."
---

=== step === cover
## GEE or mixed model, two different questions

Today let's understand why a mixed model and GEE can fit the same data, both be correct, and still report two different numbers for the same treatment effect.

Thirty clinics take part in a trial of a new treatment protocol. Fifteen clinics run the new protocol, and fifteen keep the standard care they have always used. Each clinic enrolls ten patients, so the trial covers three hundred patients in total. Eight weeks later, every patient's treatment either succeeded or it did not, recorded as a 1 or a 0.

This plot groups those three hundred patients by clinic and shows each clinic's share of successes, split by arm.

::widget chart-plotter {"data": [{"x":"New protocol","y":0.9},{"x":"New protocol","y":0.1},{"x":"New protocol","y":0.9},{"x":"New protocol","y":0.8},{"x":"New protocol","y":0.6},{"x":"New protocol","y":0.5},{"x":"New protocol","y":0.8},{"x":"New protocol","y":0.2},{"x":"New protocol","y":0.9},{"x":"New protocol","y":0.5},{"x":"New protocol","y":0.9},{"x":"New protocol","y":1},{"x":"New protocol","y":0.6},{"x":"New protocol","y":0.7},{"x":"New protocol","y":0.7},{"x":"Standard care","y":0.4},{"x":"Standard care","y":0.2},{"x":"Standard care","y":0.1},{"x":"Standard care","y":0},{"x":"Standard care","y":0.9},{"x":"Standard care","y":0.5},{"x":"Standard care","y":0},{"x":"Standard care","y":0.1},{"x":"Standard care","y":0.7},{"x":"Standard care","y":0.8},{"x":"Standard care","y":0.4},{"x":"Standard care","y":0.4},{"x":"Standard care","y":0.1},{"x":"Standard care","y":0.4},{"x":"Standard care","y":0.1}], "geoms": ["point", "boxplot"], "x": "Arm", "y": "Success rate", "code": {}}

Build that same trial in R now, and reproduce this picture yourself.

```r
# Build the clinic trial and plot each clinic's own success rate by arm
set.seed(42)
n_clinics <- 30
n_patients <- 10
clinic <- factor(rep(1:n_clinics, each = n_patients))
treatment <- rep(c(1, 0), each = n_clinics / 2 * n_patients)
clinic_effect <- rnorm(n_clinics, mean = 0, sd = 1)
logit_p <- -0.5 + 1 * treatment + clinic_effect[clinic]
success <- rbinom(n_clinics * n_patients, 1, plogis(logit_p))
trial <- data.frame(clinic = clinic, treatment = treatment, success = success)

library(dplyr)
library(ggplot2)

clinic_rate <- trial %>%
  group_by(clinic, treatment) %>%
  summarise(success_rate = mean(success), .groups = "drop") %>%
  mutate(arm = ifelse(treatment == 1, "New protocol", "Standard care"))

arm_rate <- trial %>%
  group_by(treatment) %>%
  summarise(success_rate = mean(success), .groups = "drop") %>%
  mutate(arm = ifelse(treatment == 1, "New protocol", "Standard care"))

ggplot(clinic_rate, aes(x = arm, y = success_rate)) +
  geom_jitter(width = 0.1, size = 2.6, alpha = 0.7, color = "steelblue") +
  geom_point(data = arm_rate, shape = 18, size = 5, color = "firebrick") +
  labs(x = NULL, y = "Clinic's own success rate")
```

Each blue dot is one clinic's success rate. The two red diamonds are the overall rate for each arm: 0.34 for standard care and 0.673 for the new protocol, so the new protocol does look better on average.

But look at the blue dots. Among the standard-care clinics alone, one sits at a success rate of 0.0 and another at 0.9. Among the new-protocol clinics, one sits at 0.1 and another reaches 1.0. Clinics in the same arm can land far apart, and some clinics from different arms overlap completely.

That spread between clinics is why you need two different methods instead of one.

=== step === concept
## Two questions about the same effect

When you ask how much the new protocol helps, you are asking one of two different questions.

- Subject-specific: if one particular clinic switched its patients from standard care to the new protocol, how much would that clinic's log odds of success move?
- Population-averaged: across the whole population of clinics, some that start low and some that start high, how much higher is the overall success probability under the new protocol than under standard care?

If the two arms differed by a fixed number of percentage points, these two questions would have the same answer. A logistic model gives them different answers, because it does not work on probabilities directly. It works on log odds, and `plogis()`, the function that turns a log odds back into a probability, is a curve rather than a straight line.

Take two toy clinics that have nothing to do with the trial above. Clinic A starts at a baseline success probability of 0.2 under standard care, and clinic B starts at 0.8. Watch what the same log-odds bump of 1, the size the trial was built around, does to each probability.

```r
# Give two toy clinics with different baselines the SAME log-odds bump
pA <- 0.2
pB <- 0.8
log_odds_bump <- 1

pA_new <- plogis(qlogis(pA) + log_odds_bump)
pB_new <- plogis(qlogis(pB) + log_odds_bump)

round(c(A_before = pA, A_after = pA_new, A_change = pA_new - pA), 3)
#> A_before  A_after A_change 
#>    0.200    0.405    0.205 
round(c(B_before = pB, B_after = pB_new, B_change = pB_new - pB), 3)
#> B_before  B_after B_change 
#>    0.800    0.916    0.116 
```

`qlogis()` turns a probability into a log odds, and `plogis()` turns it back. Adding the bump between those two calls is what a treatment coefficient in a logistic model does to a clinic's log odds. The same bump of 1 raises clinic A's probability by 0.205 but clinic B's by only 0.116.

A clinic that starts near 0.5 has the most room for a log-odds bump to move its probability. A clinic that already starts near 0 or near 1 has less room, because a probability cannot go below 0 or above 1. Average that bump across a population of clinics sitting at all sorts of starting probabilities, as the thirty clinics in this trial do, and the average probability shift comes out smaller than the shift any single clinic gets in log odds.

You can now measure that gap between a subject-specific effect and a population-averaged effect on the clinic trial itself, with two models.

=== step === concept
## Fitting the subject-specific model: a GLMM

A mixed logistic model answers the subject-specific question: how much does moving one clinic's patients onto the new protocol change their log odds? Fit one now on the full trial, with a random intercept for clinic.

```r
# Fit the mixed logistic model and read off the subject-specific treatment effect
library(lme4)
glmm_fit <- glmer(success ~ treatment + (1 | clinic), data = trial, family = binomial)

fixef(glmm_fit)
#> (Intercept)   treatment 
#>  -0.8913038   1.8099390 

round(sqrt(diag(vcov(glmm_fit))), 3)
#> (Intercept)   treatment 
#>       0.391       0.553 

VarCorr(glmm_fit)
#>  Groups Name        Std.Dev.
#>  clinic (Intercept) 1.2713  

exp(fixef(glmm_fit)["treatment"])
#> treatment 
#>  6.110075 
```

The treatment coefficient is 1.810, with a standard error of 0.553. That coefficient is a log odds ratio, and it is subject-specific by construction. It says how much a single clinic's log odds of success move when that clinic switches from standard care to the new protocol, with its baseline held fixed. Exponentiate the coefficient, and you see that the new protocol multiplies a clinic's odds of success by about 6.11.

The `(1 | clinic)` term is the random intercept, one adjustment per clinic. Its standard deviation, 1.271, is the GLMM's measure of how much the thirty clinics' baseline log odds differ from each other, on top of the treatment effect. Hold on to that number, because GEE, the other method, will never produce it.

=== step === widget
## How much should a clinic's own rate be trusted?

The clinic standard deviation of 1.271 also controls how much the mixed model trusts any one clinic's raw rate against the shared pattern across all thirty clinics. Weighing one clinic against the shared pattern like this is called partial pooling.

This widget has a separate set of eight clinics with a continuous outcome instead of a yes-or-no success, so its numbers will not match the trial above. The pooling works the same way, though.

::widget shrinkage-pool {}

Slide the dial from "no pooling" toward "complete pooling". Clinic E, which has only 2 patients, gets pulled 12.8 points toward the grand mean. Clinic D, which has 40 patients, barely moves, pulled by only 0.2.

With just 2 patients, a clinic's number is almost pure guesswork, so the model leans hard on what it knows about the other clinics. With 40 patients, a clinic's number is already fairly reliable, so there is little left to correct.

That is partial pooling. Your `(1 | clinic)` random intercept did the same to all thirty clinics in the trial: it pulled each clinic's rate toward the shared pattern, by an amount that depends on how much evidence that clinic has.

=== step === concept
## Building the population-averaged estimate without a package

[NOTE]
geepack, the package built for GEE, cannot run in this browser yet. Code that calls geepack directly shows real output from a local R session, and is labelled for you to run on your own machine.

GEE answers the population-averaged question: how much higher is the overall success probability across the whole population of clinics? Under the simplest working correlation, independence, you can get the GEE answer without the geepack package.

With independence, GEE's estimating equations work out to exactly a plain logistic regression that ignores clinic, and a real local `geeglm()` call confirms it. Fit that pooled model on the same three hundred rows now.

```r
# Fit the pooled logistic regression, ignoring which clinic each patient came from
pooled_fit <- glm(success ~ treatment, data = trial, family = binomial)

coef(pooled_fit)
#> (Intercept)   treatment 
#>  -0.6632942   1.3865944 

round(summary(pooled_fit)$coefficients[, "Std. Error"], 3)
#> (Intercept)   treatment 
#>       0.172       0.245 

exp(coef(pooled_fit)["treatment"])
#> treatment 
#>    4.0012 
```

The treatment coefficient here is 1.387, which exponentiates to an odds ratio of 4.00. Compare that with the mixed model's 1.810 and 6.11. You used the same three hundred rows and the same treatment, and got two different coefficients.

Neither coefficient is a mistake. The mixed model's 1.810 is subject-specific, and the pooled model's 1.387 is population-averaged. The gap between them is the same curved-link gap you saw with the two toy clinics.

=== step === quiz
## Quick check: why two numbers from the same 300 rows

A different clustered trial fits its binary outcome two ways: a GLMM returns a log odds ratio of 2.10, and a pooled regression with a GEE-style robust standard error returns a log odds ratio of 1.55. Which statement reads that correctly?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Both numbers are valid. They differ because the logistic link is curved, so a subject-specific effect and a population-averaged effect are genuinely different quantities, not because either model is wrong. ::ok Right. A GLMM's coefficient and a pooled or GEE coefficient answer two different questions about the same treatment, and a curved link lets both answers be true at once.
- One of the two numbers must be wrong, because the same data cannot hold two different real effects. ::no
- With enough data, the two numbers would eventually converge to the same value. ::no Neither number is wrong, and more data will not make them agree. A GLMM's coefficient answers how much the log odds move for one group's members, while a pooled or GEE coefficient answers how much the overall probability moves across the whole population of groups. With a straight-line link these would be the same question. The logistic link is curved, so the two numbers stay different and equally real, no matter how much data you collect.

=== step === concept
## Correcting the standard error for clustering

You got the pooled model's standard error of 0.245 by treating all three hundred rows as independent. They are not: patients at the same clinic share more with each other than patients at different clinics do. Correct the standard error with a cluster-robust sandwich estimator, the same move you would reach for even without a GEE package.

```r
# Correct the pooled model's standard error for clustering by clinic
library(sandwich)
library(lmtest)

coeftest(pooled_fit, vcov = vcovCL(pooled_fit, cluster = trial$clinic))
#>
#> z test of coefficients:
#>
#>             Estimate Std. Error z value Pr(>|z|)   
#> (Intercept) -0.66329    0.32768 -2.0242 0.042949 * 
#> treatment    1.38659    0.44665  3.1045 0.001906 **
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

The coefficient stays at 1.387. Only the standard error changes, from a naive 0.245 to a cluster-robust 0.447, almost twice as large. The naive version overstated how much independent information three hundred clustered rows carry.

The real GEE package confirms this result in two different ways.

```r-static
# Run this locally: geeglm() under independence matches the pooled fit exactly
library(geepack)

gee_indep <- geeglm(success ~ treatment, id = clinic, data = trial,
                     family = binomial, corstr = "independence")
summary(gee_indep)$coefficients
#>              Estimate   Std.err     Wald    Pr(>|W|)
#> (Intercept) -0.6632942 0.3221733 4.238706 0.039512265
#> treatment    1.3865944 0.4391389 9.970000 0.001591115

gee_exch <- geeglm(success ~ treatment, id = clinic, data = trial,
                    family = binomial, corstr = "exchangeable")
summary(gee_exch)$coefficients
#>              Estimate   Std.err     Wald    Pr(>|W|)
#> (Intercept) -0.6632942 0.3221733 4.238706 0.039512265
#> treatment    1.3865944 0.4391389 9.970000 0.001591115
summary(gee_exch)$corr
#>       Estimate    Std.err
#> alpha 0.2462071 0.07689892
```

Under independence, `geeglm()` returns the same coefficient the plain `glm()` gave you, 1.387. Its standard error is 0.439, which matches your hand-built sandwich correction almost exactly.

Exchangeable is GEE's guess that any two patients at the same clinic correlate equally, no matter which two you pick. Ask for it instead, and `geeglm()` estimates that correlation at 0.246 but returns the identical coefficient and standard error.

The working correlation is only a guess about the correlation structure, used to weight the estimating equations. GEE's coefficient and its corrected standard error stay trustworthy even when that guess is not exactly right. That is why practitioners reach for GEE over a model that requires the correlation structure to be correct.

=== step === widget
## Four standard errors, one clustered design

You just corrected a standard error by hand, from 0.245 to 0.447. Now watch that kind of jump happen more generally. This simulation uses a continuous outcome instead of a yes-or-no success, with thirty clusters of ten observations each, the same shape as the clinic trial.

::widget cluster-icc-sim {"k":30,"m":10,"tau":4,"iccMax":0.6,"levels":13,"start":6,"sims":3000,"seed":11}

It opens at an intraclass correlation of 0.30. At that setting, "Ordinary OLS" and "Robust (HC1)" both sit at about 0.11, while "Cluster-robust" and "Cluster means / mixed model" both sit at about 0.24, roughly twice as large. Drag the dial up to 0.60 and the gap widens further: the first two bars barely move, to about 0.12, while the last two climb to about 0.32. Drag the dial back toward zero and all four bars draw close together, because with little clustering left, there is little left to correct for.

That is the same split you worked out by hand. Once rows are clustered, a method that assumes independent rows understates the uncertainty, whether or not it is robust to unequal variance. Only a method that accounts for the clustering, whether a cluster-robust sandwich or a mixed model's random intercept, reports that uncertainty honestly.

=== step === quiz
## Quick check: what GEE's working correlation can and cannot do

Which model tells you how much the clinics vary from each other, and why?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The GLMM, because it is the only one of the two that estimates a variance component for the clinic random intercept. ::ok Right. The GLMM's clinic standard deviation, 1.271, is a genuine variance component. GEE's working correlation is a different kind of number, and it never estimates how much the clinics vary.
- GEE, because its working correlation estimate of 0.246 already is the between-clinic variance. ::no
- Neither model gives you that number; a third model would be needed. ::no The GLMM already gives you that number. Its clinic standard deviation, 1.271, is a genuine variance component, estimated from how far the clinics' intercepts spread around the population intercept. GEE's alpha, 0.246, is a correlation parameter inside its working correlation matrix, a bookkeeping device for weighting the estimating equations. Alpha is not a variance, and it does not even need to be right for GEE's coefficient to stay valid, which is GEE's main attraction.

=== step === tryit
## Your turn: find the population-averaged effect for a new clustered trial

A call centre chain tests a new sales script. Ten call centres try the new script, and ten keep the standard one, each with eight agents, a hundred and sixty agent-shifts in total. The outcome is whether a call converted to a sale, yes or no.

Build that trial, and fit the subject-specific model the same way you just did for the clinics.

```r
# Build the call-centre trial and fit the subject-specific (GLMM) model
set.seed(99)
n_center <- 20
n_agents <- 8
center <- factor(rep(1:n_center, each = n_agents))
script <- rep(c(1, 0), each = n_center / 2 * n_agents)
center_effect <- rnorm(n_center, mean = 0, sd = 0.8)
logit_p2 <- -0.3 + 0.9 * script + center_effect[center]
converted <- rbinom(n_center * n_agents, 1, plogis(logit_p2))
calls <- data.frame(center = center, script = script, converted = converted)

library(lme4)
glmm_calls <- glmer(converted ~ script + (1 | center), data = calls, family = binomial)

fixef(glmm_calls)
#> (Intercept)      script 
#>  -0.7669754   1.0121002 

exp(fixef(glmm_calls)["script"])
#>   script 
#> 2.751373 
```

That is the subject-specific answer: moving one centre's agents from the standard script to the new one multiplies their odds of a conversion by about 2.75.

Now find the population-averaged answer the same way you did for the clinics. Fit the pooled logistic regression, ignoring which centre each row came from, then correct its standard error for clustering with `vcovCL()` and `coeftest()`. Two lines.

```r
# calls still holds the 160-row trial, with center as the clustering variable
library(sandwich)
library(lmtest)
# Line 1: fit the pooled logistic regression of converted on script
# Line 2: correct its standard error for clustering and print the result
```
::check {"regex": "glm[(]\\s*converted\\s*~\\s*script[\\s\\S]*family\\s*=\\s*binomial[\\s\\S]*(?:vcovCL[(][\\s\\S]*coeftest[(]|coeftest[(][\\s\\S]*vcovCL[(])", "gate": true, "difficulty": "intermediate", "ok": "Right. The pooled coefficient comes out to 0.820, an odds ratio of 2.27, next to 2.75 from the GLMM. You saw the same gap between subject-specific and population-averaged effects for the clinics. The naive standard error, 0.325, ignored the clustering and was too small again, and vcovCL() corrects it to 0.497.", "no": "Fit the pooled model the same way as the clinic trial and name it pooled_calls: glm(converted ~ script, data = calls, family = binomial). Then wrap it in coeftest(), passing vcov = vcovCL(pooled_calls, cluster = calls$center) to correct for agents sharing a centre."}
::solution
```r
# Pooled logistic regression, then its cluster-robust standard error
pooled_calls <- glm(converted ~ script, data = calls, family = binomial)
coeftest(pooled_calls, vcov = vcovCL(pooled_calls, cluster = calls$center))
#>
#> z test of coefficients:
#>
#>             Estimate Std. Error z value Pr(>|z|)  
#> (Intercept) -0.61904    0.41271 -1.4999  0.13363  
#> script       0.81971    0.49658  1.6507  0.09879 .
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

The pooled, population-averaged coefficient is 0.820, lower than the GLMM's 1.012. That is the attenuation the toy clinics predicted. The cluster-robust standard error is 0.497, so the naive 0.325 again understated the true uncertainty by leaving out the clustering.

=== step === concept
## References

::prose-only a list of citations carries no visualizable concept

- [Longitudinal data analysis using generalized linear models](https://doi.org/10.1093/biomet/73.1.13) - Liang, K.Y. and Zeger, S.L. (1986), Biometrika, 73(1), 13-22. The paper that introduced GEE and the sandwich standard error you used to correct the pooled model.
- [Models for longitudinal data: a generalized estimating equation approach](https://doi.org/10.2307/2531734) - Zeger, S.L., Liang, K.Y. and Albert, P.S. (1988), Biometrics, 44(4), 1049-1060. Extends GEE to binary outcomes like the one you fitted.
- Hardin, J.W. and Hilbe, J.M. (2012). *Generalized Estimating Equations*, 2nd edition. CRC Press. A full treatment of GEE's working correlation structures, including independence and exchangeable, the two you compared.
- [Fitting Linear Mixed-Effects Models Using lme4](https://doi.org/10.18637/jss.v067.i01) - Bates, D., Machler, M., Bolker, B. and Walker, S. (2015), Journal of Statistical Software, 67(1). The paper behind the glmer() function you used to fit the subject-specific model.
- [The R Package geepack for Generalized Estimating Equations](https://doi.org/10.18637/jss.v015.i02) - Halekoh, U., Hojsgaard, S. and Yan, J. (2006), Journal of Statistical Software, 15(2). The package behind geeglm(), the real GEE implementation that confirmed your hand-built pooled model.

=== step === complete
## What GEE and a mixed model each actually told you

You ran two models on one trial of thirty clinics and got two honest numbers for the same treatment effect.

The mixed model's coefficient, 1.810, is subject-specific. Exponentiate it, and moving one clinic's patients onto the new protocol multiplies their odds of success by about 6.11. The pooled model's coefficient, 1.387, is population-averaged. Exponentiate that one, and the overall odds of success across the whole population of clinics rise by a factor of about 4.00.

Both numbers are correct. They differ because the logistic link is curved, so the same shift in log odds does not look the same in probability for a clinic that starts low and one that starts high. The two toy clinics showed you exactly that.

The pooled model's naive standard error, 0.245, assumed all three hundred rows were independent. They were not, because patients at the same clinic share more with each other than patients at different clinics do. The sandwich correction pushed the standard error up to 0.447, matching a real `geeglm()` almost exactly, whichever working correlation `geeglm()` assumed.

GEE's real advantage is that its coefficient and corrected standard error stay trustworthy even when its guess about the within-clinic correlation is not exactly right.

GEE cannot give you one number that the mixed model estimated for free: 1.271, the standard deviation of the clinics' random intercepts. That number measures how much the clinics differ from each other. If you need it, use the mixed model, the only one of the two that has it.

Next, you will ask what is left inside a single clinic's patients once that random intercept is already in the model.
