---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "8"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Regression-Discontinuity-at-a-Threshold-Rule.html"
course_next: "Synthetic-Control-for-a-Single-Treated-Market.html"
curriculum_id: "3.80.8"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 8: Instrumental Variables and Two-Stage Least Squares"
catalog_blurb: "How a random nudge lets you estimate an effect you never randomly assigned."
description: "Tallyup randomly pushed half its signups a tour reminder. See how that nudge alone lets you estimate the tour's real causal effect on 90-day retention."
keywords: "instrumental variables, two-stage least squares, 2SLS, encouragement design, first-stage F statistic, weak instruments, exclusion restriction, Wald estimator, local average treatment effect, causal inference"
mathjax: false
webr: true
---

=== step === cover
## Instrumental Variables and Two-Stage Least Squares

Today let's understand instrumental variables and two-stage least squares, a way to pull out a genuine cause-and-effect number even though nobody ever assigned anyone to the thing you actually care about.

Tallyup is a budgeting app. Every new signup gets a five-screen onboarding tour that walks them through linking a bank account and setting a first budget. Users who finish that tour come back 90 days later at 57.4%. Users who do not finish it come back at only 30.5%.

Here are both groups, side by side.

::widget chart-plotter {"data":[{"x":"Finished tour","y":57.4},{"x":"Did not finish","y":30.5}],"geoms":["bar"],"x":"Tour completion","y":"90-day retention (%)"}

That is a 26.9 percentage point gap. Something is driving it. The open question is whether the tour itself deserves the credit.

=== step === concept
## The hidden confounder behind the retention gap

Let's build Tallyup's data ourselves, so you know exactly what went into that 26.9-point gap.

Picture 5,000 new signups. Half of them, picked at random, get a one-time reminder push about the onboarding tour. Call that **Z**: 1 if a user got the push, 0 if they did not.

There is also a trait you never get to see directly: how motivated a user already is about managing money. Call it **u**. A highly motivated user is more likely to both finish the tour and come back 90 days later, for reasons that have nothing to do with the tour itself.

```r
# Simulate 5,000 Tallyup signups: a random push Z, tour completion D, and 90-day retention Y
set.seed(42)
n <- 5000
Z <- rbinom(n, 1, 0.5)                                 # half get the reminder push, half do not
u <- rnorm(n, 0, 1)                                    # unobserved: how motivated the user already is
D <- rbinom(n, 1, plogis(-0.75 + 0.65 * Z + 0.9 * u))  # tour completion
Y <- rbinom(n, 1, plogis(-0.6 + 0.55 * D + 0.8 * u))   # 90-day retention
push_data <- data.frame(Z, D, Y)
head(push_data)
#>   Z D Y
#> 1 1 0 1
#> 2 1 1 0
#> 3 0 0 0
#> 4 1 1 0
#> 5 1 1 1
#> 6 1 0 0
```

`rbinom(n, 1, p)` draws n yes/no outcomes, each a 1 with probability p. `plogis()` is the logistic function: it takes a raw score, here built out of the push and the hidden motivation, and squashes it into a probability between 0 and 1. The same function sits behind logistic regression.

Now compare completers against non-completers the way the cover did.

```r
# Compare 90-day retention between tour completers and non-completers
naive_fit <- lm(Y ~ D, data = push_data)
round(coef(naive_fit), 3)
#> (Intercept)           D 
#>       0.306       0.269 
```

0.269, or 26.9 percentage points: the same gap from the cover. But that single number mixes two things together. Part of it could be the tour genuinely helping. Part of it could be that more-motivated users, the ones with high **u**, were already more likely to finish the tour on their own. This comparison cannot tell you how much of 26.9 belongs to each piece, because motivation was never measured and never held equal between the two groups.

[NOTE]
This is confounding. **D** (tour completion) and **Y** (retention) both move with **u**, so comparing by **D** alone compares groups that differ in **u** too. What you need instead is a way to move **D** around without touching **u** at all.

=== step === concept
## The encouragement design: a nudge, not a mandate

Here is why Tallyup's random push matters so much. It is a lever that moves tour completion for a reason that has nothing to do with how motivated anyone already is.

The push was not a requirement. It was a one-time reminder, sent to half of the 5,000 signups at random. Some people who got it still skipped the tour. Some people who never got it finished the tour anyway, on their own. A nudge like this, that shifts the chance of taking an action without forcing it, is called an **encouragement design**.

Here is what it moved.

::widget chart-plotter {"data":[{"x":"No push","y":32.5,"fill":"Completion rate"},{"x":"No push","y":40.0,"fill":"Retention rate"},{"x":"Push","y":48.5,"fill":"Completion rate"},{"x":"Push","y":42.9,"fill":"Retention rate"}],"geoms":["bar"],"x":"Push arm","y":"Percent"}

Tour completion rose from 32.5% to 48.5% once the push went out, a 16-point jump. Retention also rose, from 40.0% to 42.9%, a smaller 2.9-point jump. Because Tallyup decided who got the push by a coin flip, not by anything about the user, **Z** is a candidate for something more specific than a lever: an **instrument**.

An instrument is a variable you use to move a treatment (here, tour completion) so you can read off its effect on an outcome (here, retention), without the hidden confounder getting in the way. Not just any lever qualifies. Three conditions decide whether a candidate instrument like this one can actually be trusted.

=== step === concept
## What makes an instrument valid: three conditions

For **Z**, the push, to work as an instrument for **D**, tour completion, it has to satisfy three conditions.

1. **Relevance.** Z must actually move D. If the push did nothing to completion rates, it would have nothing to work with. You already saw this hold: completion moved from 32.5% to 48.5%. This condition is testable: run a regression of D on Z and check whether the coefficient is different from zero.
2. **Independence.** Z must be as good as randomly assigned, uncorrelated with anything else that affects Y. Here this is testable, because Tallyup itself handed out the push by a coin flip rather than letting users choose it. Nothing about a user's motivation, their age, or anything else could have influenced who got it.
3. **Exclusion.** Z must affect Y only through D, through no other path. The push can only help retention by getting someone through the tour. It cannot, for instance, be a general-purpose engagement email that also reminds people about other features and lifts retention directly, sidestepping the tour entirely. This condition cannot be checked against data. You can never observe what would have happened to retention if the push were sent but tour completion stayed fixed. All you can do is argue it from how the push was actually built and worded.

Relevance and independence have a check you can run. Exclusion never does. You argue it, you do not prove it, and every instrumental variables analysis stands or falls on how convincing that argument is.

=== step === quiz
## Quick check: the condition you can't test

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Relevance, because you can never be fully sure the push moved completion by exactly 16 points. ::no
- Independence, because Tallyup can never be completely certain the coin flip was truly fair. ::no
- Exclusion, because you can never observe what retention would have been if the push changed nothing about tour completion. ::ok Right. Relevance and independence both have a way to check them against data: a first-stage regression for relevance, and here, the fact that Tallyup assigned the push itself for independence. Exclusion asks about a world you can never see, so it is argued, never proven.
- None of them. All three conditions can be confirmed directly from push_data. ::no Relevance and independence can be checked here. Exclusion cannot: it would require watching retention change while tour completion stayed exactly fixed, which push_data never shows you.

=== step === concept
## Checking relevance, then running two-stage least squares by hand

You already have reason to believe relevance holds, since the push moved completion by 16 points. Now make that precise, then use it to recover the tour's actual effect.

**Two-stage least squares**, usually shortened to 2SLS, does this in exactly two regressions. Stage 1 regresses the treatment, tour completion, on the instrument, the push. Stage 2 regresses the outcome, retention, on the part of tour completion that stage 1 says the push actually explains.

```r
# Stage 1: does the push move tour completion?
stage1 <- lm(D ~ Z, data = push_data)
round(coef(stage1), 4)
#> (Intercept)           Z 
#>      0.3250      0.1596 
round(unname(summary(stage1)$fstatistic[1]), 1)
#> [1] 135.5
```

The push's coefficient, 0.1596, is the completion gap you already saw in percentage terms: 15.96, or about 16 points. The number underneath it, 135.5, is the **first-stage F statistic**, a test of whether stage 1's coefficient is reliably different from zero rather than a fluke of this one sample. The rule of thumb practitioners use: if the first-stage F clears 10, the instrument moves the treatment firmly enough to trust what comes next. 135.5 clears that easily.

```r
# Stage 2: regress retention on the push-driven part of tour completion
fitted_D <- fitted(stage1)
stage2 <- lm(Y ~ fitted_D, data = push_data)
round(coef(stage2), 3)
#> (Intercept)    fitted_D 
#>       0.340       0.184 
```

`fitted(stage1)` is each user's predicted tour completion probability from stage 1, the part of **D** that the randomly assigned push explains, stripped of anything motivation contributed. Feeding that into stage 2 gives 0.184. Compare that against the naive 0.269 from two steps back. The naive comparison overstated the tour's effect, because part of that 0.269 was motivation riding along for free. Once you isolate the push-driven part of completion, the honest number is 0.184, meaningfully smaller.

There is a shortcut that makes this even more concrete, and it is worth seeing once.

```r
# The reduced form: retention regressed directly on the push
reduced_form <- lm(Y ~ Z, data = push_data)
round(coef(reduced_form), 4)
#> (Intercept)           Z 
#>      0.3998      0.0294 
round(unname(coef(reduced_form)["Z"] / coef(stage1)["Z"]), 3)
#> [1] 0.184
```

0.0294 is the push's direct effect on retention, close to the 2.9-point rise you already saw by arm. Divide it by the push's effect on completion, 0.1596, and you get 0.184 again, exactly matching stage 2. This ratio has a name: the **Wald estimator**, outcome-move over treatment-move. Because the push is a yes/no instrument, this is not a coincidence of this one dataset. Running two regressions through `lm()` and simply dividing two numbers by hand land on the same answer, always, whenever the instrument is binary.

[KEY INSIGHT]
2SLS is not a new idea bolted onto regression. For a single yes/no instrument, it is the Wald ratio wearing a regression's clothing: how much the outcome moved, divided by how much the treatment moved, both driven by the one thing you know was assigned at random.

=== step === widget
## Watching a weak instrument fail

Everything so far worked because the push had a strong, clearly measurable pull on tour completion. What happens when an instrument's pull is barely there at all?

The widget below runs its own simulation of an instrument, a treatment and an outcome, separate from Tallyup's numbers, with a strong and weak setting standing in for how hard an instrument pulls on the treatment, the same role the push plays here.

::widget iv-2stage {}

Leave it on strong, and the dashed IV line sits close to the true slope while the first-stage F printed underneath stays comfortably above 10. Drag the toggle to weak, and watch that first-stage F drop toward and below 10, while the IV line swings away from the true slope. Keep that image in mind. Tallyup is about to run into exactly this.

=== step === concept
## What the estimate actually tells you, and what could break it

Suppose Tallyup's push had been a far gentler nudge, one that barely reminded anyone of anything. Same users, same hidden motivation, same true effect of the tour on retention. Only the push's pull on completion changes.

```r
# Same construction as push_data, but the push's pull on completion is far weaker
set.seed(42)
Zw <- rbinom(n, 1, 0.5)
uw <- rnorm(n, 0, 1)
Dw <- rbinom(n, 1, plogis(-0.75 + 0.08 * Zw + 0.9 * uw))   # push's pull weakened from 0.65 to 0.08
Yw <- rbinom(n, 1, plogis(-0.6 + 0.55 * Dw + 0.8 * uw))
weak_push_data <- data.frame(Z = Zw, D = Dw, Y = Yw)
round(tapply(weak_push_data$D, weak_push_data$Z, mean) * 100, 1)
#>    0    1 
#> 32.5 36.7 
```

Completion now rises by only 4.2 points, from 32.5% to 36.7%, against the earlier push's 16-point rise. Run the same two stages on this weaker data.

```r
# Re-run the same two stages on the weak push data
weak_stage1 <- lm(D ~ Z, data = weak_push_data)
round(coef(weak_stage1), 4)
#> (Intercept)           Z 
#>      0.3250      0.0416 
round(unname(summary(weak_stage1)$fstatistic[1]), 1)
#> [1] 9.6
weak_fitted_D <- fitted(weak_stage1)
weak_stage2 <- lm(Y ~ weak_fitted_D, data = weak_push_data)
round(coef(weak_stage2), 3)
#>   (Intercept) weak_fitted_D 
#>         0.269         0.402 
```

The first-stage F falls from 135.5 to 9.6, just under the rule-of-thumb line of 10. And the 2SLS estimate jumps from the trustworthy 0.184 to 0.402, more than double, even though nothing about the tour's real effect changed. A weak push barely isolates any push-driven part of completion, so stage 2 is dividing by something close to zero. Small sampling noise in a tiny denominator turns into a wild swing in the answer.

There is a second limit worth naming plainly, one that has nothing to do with weak or strong. The 0.184 estimate from the strong push is not the tour's effect on everyone. It describes **compliers**: the users whose tour completion the push itself changed, people who would have skipped the tour without the push but finished it because of it. Users who would always finish the tour regardless, and users who would always skip it regardless, contribute nothing to that estimate, because the push never moved them one way or the other. This is a real limit of the method, not a flaw in your calculation, and it holds even when the first-stage F is enormous.

=== step === tryit
## Your turn: computing the Wald estimate for a new nudge test

Tallyup runs a second encouragement test, this time on a step further into the tour: a reminder email about linking a bank account.

```r
# A second Tallyup test: an email reminder on the budget-linking step
completion_noemail <- 28    # percent who linked a bank account, no email
completion_email   <- 41    # percent who linked a bank account, got the email
retention_noemail  <- 35    # percent retained at 60 days, no email
retention_email    <- 38.3  # percent retained at 60 days, got the email

# Your turn: compute the Wald ratio, the retention move divided by the
# completion move, using the four variables above.
# One line. Press Check when you have it.
```
::check {"regex": "[(]?\\s*retention_email\\s*-\\s*retention_noemail\\s*[)]?\\s*/\\s*[(]?\\s*completion_email\\s*-\\s*completion_noemail", "gate": true, "difficulty": "intermediate", "ok": "Right: 0.2538. The email moved completion by 13 points, far past the weak push that moved it by only 4.2, so this first stage is strong enough to trust the ratio it produces.", "no": "Divide the retention move by the completion move: (retention_email - retention_noemail) / (completion_email - completion_noemail)."}
::solution
```r
# Wald ratio: the retention move divided by the completion move
round((retention_email - retention_noemail) / (completion_email - completion_noemail), 4)
#> [1] 0.2538
```

The completion swing behind this ratio, 13 points, sits much closer to the original push's 16-point swing than to the weak push's 4.2-point swing a few steps back. That is exactly the kind of check worth running before trusting any Wald estimate: look at how far the instrument actually moved the treatment, not just whether the ratio produced a number.

=== step === quiz
## Quick check: spotting a broken instrument

A colleague proposes dropping the randomly assigned push entirely. Instead, use **days since signup** as the instrument for tour completion: the reasoning being that users who signed up longer ago have had more time to come across the tour and finish it.

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Relevance, because days since signup has no realistic link to whether someone finishes a five-screen tour. ::no
- Independence, because nobody randomly assigned how long ago each user signed up, so earlier and later signups can differ systematically in exactly the kind of hidden traits, like motivation, that also drive retention. ::ok Right. The push worked as an instrument because Tallyup itself handed it out by a coin flip. Days since signup was never assigned by anyone: it is just a fact about who the user happens to be, tangled up with whatever made them sign up when they did.
- Exclusion, because the three conditions only ever apply to an instrument that was randomly assigned by the person running the test. ::no
- None of them. Any variable that moves tour completion is automatically a valid instrument. ::no Relevance is necessary but it is only one of three conditions, and days since signup still fails a different one. Tenure plausibly does predict completion, so relevance is fine, and the three conditions apply to every proposed instrument whether or not anyone assigned it. The real problem is independence: nobody randomly assigned how long ago a user signed up, so tenure can carry the same hidden traits, like motivation, that also drive retention.

=== step === concept
## References

- [Mostly Harmless Econometrics: An Empiricist's Companion](https://press.princeton.edu/books/paperback/9780691120355/mostly-harmless-econometrics) - Angrist, J.D. and Pischke, J-S. (2009), Princeton University Press. The standard applied reference for instrumental variables and two-stage least squares, including the encouragement-design framing this lesson builds on.
- [Identification of Causal Effects Using Instrumental Variables](https://doi.org/10.1080/01621459.1996.10476902) - Angrist, J.D., Imbens, G.W. and Rubin, D.B. (1996), Journal of the American Statistical Association, 91(434), 444-455. The paper that formalizes the three conditions and the complier interpretation behind the 0.184 estimate.
- [Instrumental Variables Regression with Weak Instruments](https://www.jstor.org/stable/2171753) - Staiger, D. and Stock, J.H. (1997), Econometrica, 65(3), 557-586. The source of the first-stage F greater than 10 rule of thumb used throughout this lesson.
- [Lifetime Earnings and the Vietnam Era Draft Lottery: Evidence from Social Security Administrative Records](https://www.jstor.org/stable/2006669) - Angrist, J.D. (1990), American Economic Review, 80(3), 313-336. A classic random-encouragement-style instrument, the draft lottery, read the same way Tallyup's push is read here.
- [Introductory Econometrics: A Modern Approach](https://www.cengage.com/c/introductory-econometrics-a-modern-approach-7e-wooldridge/9781337558860/) - Wooldridge, J.M., Cengage Learning. A textbook treatment of two-stage least squares mechanics and the weak-instrument problem.

=== step === complete
## Quick recap: the push, the two stages, and the number it actually describes

Here is the full chain, start to finish. Comparing tour completers against non-completers the naive way gave a 26.9-point retention gap, but that number was confounded by a hidden motivation trait driving both completion and retention. Because Tallyup assigned its reminder push at random, that push became a candidate instrument, valid as long as it satisfied three conditions: relevance and independence, both checkable, and exclusion, which never is.

Two regressions, one on completion against the push and one on retention against the fitted values from the first, landed on 0.184, the same number a plain Wald ratio gives you by hand from the by-arm rates alone. That 0.184 beat the inflated naive 0.269 because it isolated only the push-driven part of completion. And a first-stage F below 10 is not a minor technicality: you watched the exact same method swing to 0.402 once the push's pull on completion was weakened, with nothing else about the simulation changed.

One more thing worth holding onto. 0.184 describes compliers, the users whose completion the push itself changed, not the tour's effect on everyone who ever took it.

Next, you will meet a setting where there is no instrument available at all, just one treated unit and no comparison group in sight, and the problem becomes building a believable stand-in for the world where that treatment never happened.
