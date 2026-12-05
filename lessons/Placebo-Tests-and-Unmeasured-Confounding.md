---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "11"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Doubly-Robust-Estimation-and-Double-Machine-Learning.html"
course_next: "Observational-Causal-Quiz.html"
curriculum_id: "3.80.11"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 11: Placebo Tests and Unmeasured Confounding"
catalog_blurb: "The one number that tells you how fragile an adjusted result really is."
description: "Harbor adjusts a renewal gap from RR 1.50 to RR 1.25. A placebo test and the E-value formula check how strong a confounder must be to explain the result away."
keywords: "placebo test, unmeasured confounder, E-value, sensitivity analysis, VanderWeele and Ding, risk ratio, observational study, confounding bias, causal inference, sensitivity parameter"
mathjax: false
webr: true
---

=== step === cover
## Placebo Tests and Unmeasured Confounding

Today let's understand placebo tests and the E-value, two ways to ask how much an unmeasured confounder could still be hiding inside a result you already adjusted for.

Harbor is a logistics-scheduling SaaS. Of 1,800 trial accounts, 540 took a 30-minute setup call from customer success in their first week, and 1,260 did not. Harbor also recorded two things about every account: how many seats it requested at signup, and a 0 to 100 lead score from sales.

Here is the raw renewal picture, before any adjustment at all.

::widget chart-plotter {"data":[{"x":"Took the call","y":75},{"x":"Did not take the call","y":50}],"x":"group","y":"renewed at 12 months (percent)","geoms":["bar"]}

75% of the accounts that took the call renewed at 12 months, against 50% of the accounts that did not. That is a risk ratio of 1.50. Seats requested and lead score both push an account toward taking the call, and both push it toward renewing anyway, call or not, so some of that 1.50 is not the call's own doing. Once Harbor adjusts for both, the gap narrows to a risk ratio of 1.25.

1.25 still says something real. But it does not say everything, because adjusting for seats and lead score cannot rule out something Harbor never measured in the first place.

=== step === concept
## The back door nobody measured

::prose-only the back door is a missing column, not a picture; step 1's own numbers carry the argument

Adjusting for seats and lead score only closes the back doors that run through seats and lead score. It cannot touch a back door that runs through something Harbor never wrote down.

Take how sold an account's champion already was before the call ever happened. A champion who arrived convinced is more likely to ask for the call in the first place, and more likely to push the renewal through twelve months later, call or no call. Harbor has no column for that. It cannot enter the regression, because a variable that was never recorded cannot be adjusted for, no matter how carefully the two variables Harbor does have get controlled.

So the honest state of Harbor's 1.25 is this: adjusting helped, and it did not erase the question. An unmeasured confounder like a champion's existing conviction could still be sitting inside that number, with no column to catch it and no regression that can rule it out directly.

=== step === widget
## A placebo test: running the same check where the answer must be nothing

If you cannot adjust for the confounder you cannot measure, you can still ask a different question: does the same analysis, run on an outcome the call could not possibly have caused, come back clean?

That is a placebo test. Pick an outcome that happens before the call could have had any effect on it, run the exact same adjustment on it, and see what comes out. Here is Harbor's data, the same 1,800 accounts from the start, built the same way so every number below is real.

```r
# Build Harbor's 1,800 trial accounts: seats requested, lead score, whether they took the call, and whether they renewed
set.seed(11)
n <- 1800
seats <- sample(1:40, n, replace = TRUE)        # seats requested at signup, 1 to 40
lead_score <- sample(0:100, n, replace = TRUE)  # sales lead score, 0 to 100
z_seats <- scale(seats)[, 1]
z_lead <- scale(lead_score)[, 1]

call_prop <- plogis(0.55 * z_seats + 0.75 * z_lead)
took_call <- integer(n)
took_call[sample(seq_len(n), size = 540, prob = call_prop, replace = FALSE)] <- 1L

renew_prop <- plogis(1.75 * z_seats + 0.5 * z_lead)
takers <- which(took_call == 1)
nontakers <- which(took_call == 0)
renewed_12mo <- integer(n)
renewed_12mo[sample(takers, size = 405, prob = renew_prop[takers], replace = FALSE)] <- 1L
renewed_12mo[sample(nontakers, size = 630, prob = renew_prop[nontakers], replace = FALSE)] <- 1L

harbor <- data.frame(seats, lead_score, took_call, renewed_12mo)
taker_rate <- mean(harbor$renewed_12mo[takers])
nontaker_rate <- mean(harbor$renewed_12mo[nontakers])
round(c(taker_rate = taker_rate, nontaker_rate = nontaker_rate, naive_RR = taker_rate / nontaker_rate), 2)
#>    taker_rate nontaker_rate      naive_RR 
#>          0.75          0.50          1.50 
```

That matches the opening numbers: 75% against 50%, a naive risk ratio of 1.50. Now adjust it the way Harbor actually does, with a Poisson regression and a robust standard error, which turns the coefficient on `took_call` directly into a risk ratio once seats and lead score sit in the model alongside it.

```r
# Adjust for seats and lead score, and read the took_call coefficient off as a risk ratio with a 95% CI
library(lmtest)
library(sandwich)
adj_fit <- glm(renewed_12mo ~ took_call + seats + lead_score, data = harbor, family = poisson())
adj_test <- coeftest(adj_fit, vcov = vcovHC(adj_fit, type = "HC0"))
adj_beta <- adj_test["took_call", "Estimate"]
adj_se <- adj_test["took_call", "Std. Error"]
adj_rr <- exp(adj_beta)
adj_ci_lo <- exp(adj_beta - 1.96 * adj_se)
adj_ci_hi <- exp(adj_beta + 1.96 * adj_se)
round(c(adjusted_RR = adj_rr, ci_low = adj_ci_lo, ci_high = adj_ci_hi), 2)
#> adjusted_RR      ci_low     ci_high 
#>        1.25        1.17        1.34 
```

1.25, with a 95% confidence interval of 1.17 to 1.34. That is the number from the start, now grounded in real code instead of just stated.

Now for the placebo. Pick whether an account logged in on day 0, the very first day of the trial, before the setup call even happens in week one. The call cannot have caused a day-0 login. If the same adjustment still turns up a gap on this outcome, something other than the call is driving part of it.

```r
# Build the placebo outcome: logged in on day 0, before any setup call could have happened
day0_prop <- plogis(0.45 * z_seats + 0.6 * z_lead)
set.seed(202)
active_day0 <- rbinom(n, 1, day0_prop)
harbor$active_day0 <- active_day0

# Run the exact same adjustment on the placebo outcome
placebo_fit <- glm(active_day0 ~ took_call + seats + lead_score, data = harbor, family = poisson())
placebo_test <- coeftest(placebo_fit, vcov = vcovHC(placebo_fit, type = "HC0"))
placebo_rr <- exp(placebo_test["took_call", "Estimate"])
round(placebo_rr, 2)
#> [1] 1.06
```

1.06. Put the two adjusted risk ratios side by side.

::widget chart-plotter {"data":[{"x":"Renewal","y":1.25,"fill":"real"},{"x":"Day-0 login","y":1.06,"fill":"placebo"}],"x":"outcome","y":"adjusted RR","geoms":["bar","point"],"code":{"bar":"ggplot(df, aes(factor(outcome), rr)) +\n  geom_col() +\n  geom_hline(yintercept = 1, linetype = \"dashed\")","point":"ggplot(df, aes(factor(outcome), rr)) +\n  geom_point(size = 3) +\n  geom_hline(yintercept = 1, linetype = \"dashed\")"}}

Renewal sits well above the dashed line at 1. Day-0 login sits right on top of it. That is what a passed placebo test looks like: the same adjustment, pointed at an outcome the call could not have touched, comes back near null.

A passed placebo test is a pass, not a proof. It rules out one specific failure mode: a confounder that would have shown up on an account's day-0 behaviour too. It says nothing about a confounder that only touches renewal and never touches login day. That is the real limit of this check, and it is also exactly why Harbor needs a second number.

=== step === widget
## The E-value: the single number for the write-up

A placebo test either passes or fails. It does not hand you a number you can put in a sentence. For that, you need the E-value.

For an unmeasured confounder to bias Harbor's 1.25, it has to do two things at once: push an account toward taking the call, and push that same account toward renewing, on its own, call or not. Call the strength of each of those two links a risk ratio too. The E-value is the smallest value that risk ratio could take, on both links at once, and still leave zero of the real effect once you account for it.

VanderWeele and Ding's formula turns that question into one line: `E = RR + sqrt(RR * (RR - 1))`, for an RR of 1 or more.

```r
# The E-value: how strong a confounder's risk ratio would have to be, on both the call and renewal, to fully explain the adjusted RR away
e_value <- function(rr) rr + sqrt(rr * (rr - 1))
round(e_value(adj_rr), 2)
#> [1] 1.81
```

1.81. Watch what that number does as you let a hypothetical confounder's strength, gamma, climb from 1.0 upward. At each gamma, this is the smallest true risk ratio that could be left once a confounder that strong is fully accounted for.

::widget chart-plotter {"data":[{"x":1.0,"y":1.2522},{"x":1.1,"y":1.2419},{"x":1.2,"y":1.2174},{"x":1.3,"y":1.1855},{"x":1.4,"y":1.15},{"x":1.5,"y":1.1131},{"x":1.6,"y":1.0761},{"x":1.7,"y":1.0399},{"x":1.8,"y":1.0049},{"x":1.9,"y":0.9712},{"x":2.0,"y":0.9392},{"x":2.1,"y":0.9086},{"x":2.2,"y":0.8797}],"x":"confounder strength (gamma)","y":"smallest true RR left","geoms":["line"],"code":{"line":"ggplot(df, aes(gamma, rr_floor)) +\n  geom_line(linewidth = 1) +\n  geom_hline(yintercept = 1, linetype = \"dashed\")"}}

The line crosses the dashed line at 1 right around gamma equal to 1.81, the same number the formula gave directly. Below that strength, some of Harbor's 1.25 survives even after accounting for the confounder. At or above it, the confounder alone could explain the entire result away.

So 1.81 is not a probability and it is not a p-value. It is a risk ratio of its own: the weakest confounder, linked that strongly to both the call and renewal, that could still wipe out the whole 1.25. Nothing weaker than that could.

=== step === quiz
## Quick check: what the placebo test and the E-value each tell you

Harbor's placebo test on day-0 login came back at an adjusted RR of 1.06, and the E-value for the adjusted RR of 1.25 came out at 1.81. Which statement reads these two numbers correctly?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The placebo test proves Harbor has no unmeasured confounder, since the result came back near 1. ::no
- The placebo test rules out one specific failure mode, a confounder that works through the call's own timing. The E-value separately bounds how strong any confounder would have to be, on both links, to explain the whole result away. ::ok Exactly. A placebo test only rules out confounders that would show up on an outcome the call could not have touched. The E-value is a separate, formula-driven bound, and the two together cover more ground than either one alone.
- Together, the two numbers prove that taking the call caused the higher renewal rate. ::no
- An E-value of 1.81 means the finding is weaker than Harbor hoped, since a bigger E-value signals a shakier result. ::no A placebo test near 1 never proves there is no unmeasured confounder, and it never proves the call caused anything either; it only clears one failure mode. An E-value works the other way round from this answer: a bigger E-value means a confounder has to be stronger to explain the result away, so it signals a more solid finding, not a shakier one.

=== step === concept
## Calibrating the E-value: against what was measured, and against the interval

1.81 only means something once you compare it against something real. Harbor has two things to compare it against: the strongest confounder it actually measured, and its own confidence interval.

Start with lead score, the strongest of the two variables Harbor recorded. Split accounts into a high lead-score group and a low one, and look at how far apart their renewal rates sit on their own, with no adjustment at all.

```r
# Lead score split into a high half and a low half, and the same E-value formula run on the adjusted RR's own confidence interval
high_lead <- harbor$lead_score >= 50
lead_rr <- mean(harbor$renewed_12mo[high_lead]) / mean(harbor$renewed_12mo[!high_lead])

round(c(lead_score_RR = lead_rr, e_value_ci_bound = e_value(adj_ci_lo)), 2)
#>    lead_score_RR e_value_ci_bound 
#>             1.34             1.61 
```

Lead score, the strongest thing Harbor actually measured, carries a risk ratio of about 1.34 with renewal on its own. The confounder the E-value is asking about would need to be stronger than that, 1.81, to explain the whole result away. So 1.81 is a real ask, not a small one.

Now run the same formula on the confidence interval instead of the point estimate. 1.17, the lower bound of the 95% CI, is the smallest adjusted RR Harbor's data is still consistent with. Feed that into the E-value formula and you get 1.61, not 1.81.

1.61 is smaller than 1.81 because 1.17 is a smaller risk ratio than 1.25 to begin with, and a smaller risk ratio always has a smaller E-value. So the confidence interval's own E-value tells you something the point estimate's E-value does not: how strong a confounder would have to be before Harbor's result stopped being statistically significant at all, rather than before it vanished completely. 1.61 is still above the 1.34 lead score carries, so even that weaker bar holds up against the strongest thing Harbor measured. But it is a weaker bar than 1.81, and a write-up that only quotes 1.81 is quietly hiding that.

=== step === concept
## Putting it together: what goes in Harbor's write-up

::prose-only the synthesis restates steps 3, 4 and 6 in one place; nothing new is shown

Three numbers, each guarding against a different failure.

Accounts that took the setup call renewed at a 25% higher adjusted rate, a risk ratio of 1.25 after controlling for seats and lead score. A placebo check on day-0 login, an outcome the call could not have touched, showed no gap, an adjusted RR of 1.06. And an unmeasured confounder would need a risk ratio of 1.81 on both the call and renewal to explain the whole 1.25 away, or only 1.61 to erase its statistical significance.

Each number does a different job. The placebo test checks one specific way the adjustment could be fooled. The point-estimate E-value says how big a confounder the whole effect can absorb. The CI-bound E-value says how big a confounder the result's significance alone can absorb, which is always the smaller, more cautious number of the two. Quoting any one of the three alone tells only part of the story.

=== step === quiz
## Quick check: judging a second company's finding

Meridian, a subscription news app, ran the same three checks on an onboarding email. Its adjusted risk ratio for 12-month renewal was 1.40, and its E-value came out at 2.15. But a placebo test, run on whether a reader opened the app on signup day itself, before the email could have reached anyone, came back with a risk ratio of 1.24, well above 1. Is Meridian's finding solid or fragile?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Solid, because an E-value of 2.15 clears Harbor's own bar of 1.81 by a wide margin. ::no
- Solid, because the adjusted RR of 1.40 is bigger than Harbor's 1.25, so the effect is stronger. ::no
- Fragile, because the placebo test did not come back near 1, which means something the adjustment did not catch is still driving part of both who gets the email and who renews, whatever the E-value says. ::ok Exactly. A large E-value cannot rescue a failed placebo test. The placebo result says something other than the email is still pushing both the email send and the renewal, uncaught by the adjustment, so the 1.40 estimate cannot be trusted as the email's own effect.
- Fragile, but only because 1.40 is itself too small a risk ratio to trust. ::no A placebo test that comes back well above 1 is a failed test. It means the adjustment left something uncaught, and no E-value, however large, changes that. A bigger adjusted RR or a bigger E-value makes a finding look more impressive, never more trustworthy, once the placebo test itself has already failed.

=== step === tryit
## Your turn: compute both E-values for a new result

Doyle, a meal-kit subscription service, adjusts for order frequency and signup channel and gets a risk ratio of 1.30 for 12-month renewal, with a 95% confidence interval of 0.93 to 1.82. Compute the E-value for the point estimate, then for the bound of that interval closest to 1. That bound is below 1, so flip it to 1 divided by itself before the formula applies.

```r
# Doyle's adjusted risk ratio and its 95% confidence interval
rr <- 1.30
ci_near_null <- 0.93

# Your turn: compute the E-value for rr, then for ci_near_null
# (flip ci_near_null to 1 / ci_near_null first, since it sits below 1,
# then run the flipped number through the same formula as rr)
```
::check {"regex": "1\\s*/\\s*ci_near_null", "gate": true, "difficulty": "intermediate", "ok": "Right: the point estimate's E-value is 1.92, and the interval bound, flipped to 1.08 and run through the same formula, gives 1.36. Doyle's significance rests on a confounder no stronger than that.", "no": "The interval's near-null bound, 0.93, sits below 1, so the formula does not apply to it directly yet. Flip it first with 1 / ci_near_null, then run that flipped number through rr + sqrt(rr * (rr - 1))."}
::solution
```r
# Doyle's adjusted risk ratio and its 95% confidence interval
rr <- 1.30
ci_near_null <- 0.93

e_value_point <- rr + sqrt(rr * (rr - 1))
round(e_value_point, 2)
#> [1] 1.92

flipped <- 1 / ci_near_null
e_value_ci <- flipped + sqrt(flipped * (flipped - 1))
round(e_value_ci, 2)
#> [1] 1.36
```

0.93 is a risk ratio below 1, and the E-value formula only takes risk ratios of 1 or more. Flipping it to 1 divided by itself, 1.08, puts it back on the same scale the formula expects, and the rest of the computation runs exactly as before.

=== step === concept
## References

::prose-only a linked list of sources, nothing to compute or show

- [VanderWeele and Ding (2017), Introducing the E-Value (Annals of Internal Medicine)](https://pubmed.ncbi.nlm.nih.gov/28693043/) - defines the E-value formula used throughout this lesson.
- [The EValue R package (CRAN)](https://cran.r-project.org/package=EValue) - computes E-values and their confidence-interval bounds instead of by hand.
- [Rosenbaum, Observational Studies, 2nd edition (Springer)](https://link.springer.com/book/10.1007/978-1-4757-3692-2) - the classic treatment of sensitivity bounds for observational comparisons.
- [Cinelli and Hazlett, sensemakr](https://carloscinelli.com/sensemakr/) - a regression-based sensitivity toolkit built for linear models.

=== step === complete
## Two numbers for Harbor's write-up

::prose-only a closing restatement of steps 3, 4 and 6; nothing new is shown

You took an adjusted result, 1.25, and put it through two checks before trusting it.

- A placebo test on day-0 login, an outcome the call could not have caused, came back at an adjusted RR of 1.06, near null. That is a pass, not a proof: it rules out confounders that would show up on login day too, and nothing else.
- The E-value formula, applied to 1.25, says an unmeasured confounder needs a risk ratio of 1.81 on both the call and renewal to explain the whole result away. Applied to the confidence interval's lower bound of 1.17 instead, it says only 1.61 to erase the result's statistical significance.

Harbor's write-up carries both the placebo result and both E-values, not just the adjusted RR on its own. That is what turns "we adjusted for what we had" into a claim a reader can actually weigh.
