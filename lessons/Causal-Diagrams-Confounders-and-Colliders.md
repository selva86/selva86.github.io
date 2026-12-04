---
title: "Causal Inference Without Randomisation Lesson 2: Causal Diagrams, Confounders and Colliders"
catalog_blurb: "The bias conditioning adds when you control for the wrong kind of third variable."
description: "PulseFit's own coaching data show why adjusting for a confounder fixes a biased estimate, and why adjusting for a collider breaks it the opposite way."
keywords: "causal diagrams, DAGs, confounders, colliders, mediators, selection bias, collider bias, backdoor path, causal inference, regression adjustment"
post_type: "LESSON"
curriculum_id: "3.80.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "2"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_next: "Propensity-Scores-and-Inverse-Probability-Weighting.html"
course_prev: "Potential-Outcomes-and-the-Fundamental-Problem.html"
---

=== step === cover
## Causal Diagrams, Confounders and Colliders

Today let's understand how to draw a causal diagram, and how to read it to decide which variables you should control for and which ones you should leave alone.

PulseFit is a fitness app with 4,000 users. Some of them pay for premium coaching, and PulseFit wants to know how much that coaching actually raises how many minutes a week someone exercises.

Compare the 1,785 users who bought coaching against the 2,215 who didn't, and coaching looks like it adds 53.02 minutes a week. Add one more variable to the comparison, a person's own motivation to exercise, and that number collapses to 24.75.

::widget chart-plotter {"data":[{"x":"Naive comparison","y":53.02},{"x":"Adjusted for motivation","y":24.75}],"geoms":["bar"],"x":"Comparison","y":"Minutes per week"}

Both of those bars come from the exact same 4,000 users. The only thing that changed between them is which variables the comparison accounted for, and that is exactly what a causal diagram tells you how to decide.

=== step === concept
## PulseFit's own causal diagram, and the naive estimate

A causal diagram is just a picture: a circle for each variable you are thinking about, and an arrow from one circle to another whenever the first one directly causes the second. Nothing more than that.

PulseFit's story needs three variables. Motivation is how driven a person already is to exercise, bought coaching is whether they paid for premium coaching, and exercise minutes is how many minutes a week they actually work out. Motivation drives both of the other two: a more motivated person is more likely to pay for coaching, and a more motivated person exercises more regardless of coaching. Bought coaching also drives exercise minutes directly, since coaching itself is supposed to help.

Draw that as arrows and you get motivation pointing at bought coaching, motivation pointing at exercise minutes, and bought coaching pointing at exercise minutes. A **path** between two variables is any chain of arrows connecting them, no matter which way the arrows point along the way.

Before touching any of that, let's build the data and see what the diagram is hiding. Press Run.

```r
# Simulate PulseFit's motivation, coaching purchase and exercise minutes for 4,000 users
set.seed(123)
n_users <- 4000
motivation <- rnorm(n_users, 0, 1)
bought_coaching <- rbinom(n_users, 1, plogis(1.0 * motivation - 0.2))
exercise_minutes <- 150 + 25 * bought_coaching + 35 * motivation + rnorm(n_users, 0, 25)

table(bought_coaching)
#> bought_coaching
#>    0    1 
#> 2215 1785 
```

`motivation` is a standardized score: 0 is average, positive numbers mean more driven than average, negative numbers mean less. `bought_coaching` is 1 for someone who paid for coaching and 0 for someone who didn't, and it is itself built from motivation, so a more motivated user is more likely to end up a 1. `exercise_minutes` is built from both: 150 minutes as a baseline, plus 25 for every point of `bought_coaching`, plus 35 for every point of `motivation`, plus some random noise. That 25 is the true effect of coaching this lesson already knows, because it is the number used to build the data.

Now compare the two groups exactly the way PulseFit first did it: a straight regression of exercise minutes on whether someone bought coaching, with nothing else in it.

```r
# Compare exercise minutes between buyers and non-buyers, ignoring motivation
naive_model <- lm(exercise_minutes ~ bought_coaching)
round(coef(naive_model), 2)
#>     (Intercept) bought_coaching 
#>          137.41           53.02 
```

53.02. More than double the true 25. This single number is the naive estimate: it is what you get from comparing the two groups as they are, without asking why a person ended up in one group rather than the other.

=== step === concept
## Confounders, and how adjusting for one fixes the estimate

The gap between 53.02 and the true 25 has an exact cause, and the diagram already told you what it is. Motivation sends an arrow into both bought coaching and exercise minutes, so when you only compare buyers against non-buyers, you are not just comparing two coaching groups. You are also comparing two groups that differ, on average, in how motivated they already were before coaching ever came into it.

A variable that sends an arrow into both the thing you are studying (here, bought coaching) and the outcome you are measuring (here, exercise minutes) is called a **confounder**. Check that motivation really does behave like one, by comparing its average between the two groups.

```r
# Compare average motivation between buyers and non-buyers
round(tapply(motivation, bought_coaching, mean), 2)
#>     0     1 
#> -0.35  0.45 
```

Non-buyers average -0.35 on motivation, buyers average 0.45. That 0.8-point gap is exactly the confounding at work: people who buy coaching are, on average, already more motivated before they ever pay for it. Some of the 53.02-minute naive gap is coaching, and some of it is just that more motivated people ended up in the buyer group.

To separate the two, put motivation into the regression alongside bought coaching. This is called **adjusting for** motivation: holding it fixed so the coefficient on bought coaching only reflects what changes with coaching, at a given level of motivation.

```r
# Adjust the comparison for motivation
adjusted_model <- lm(exercise_minutes ~ bought_coaching + motivation)
round(coef(adjusted_model), 2)
#>     (Intercept) bought_coaching      motivation 
#>          149.76           24.75           35.70 
```

24.75, right next to the true 25 built into this data. Adjusting for a confounder, when you have measured it, recovers the real effect. That is the first rule this lesson is building toward: find the variables with two arrows out, one into your treatment and one into your outcome, and adjust for them.

=== step === concept
## Why a collider looks the opposite way

Not every third variable in a diagram looks like motivation. PulseFit also tracks whether a user left a review inside the app. Call that variable left review.

Left review is not a cause of coaching or of exercise minutes. It is the other way around: a user is more likely to leave a review precisely because they bought coaching, and precisely because they exercise more. Both bought coaching and exercise minutes send an arrow into left review, not out of it.

A variable with two arrows pointing INTO it, from the very treatment and outcome you are studying, is called a **collider**. Check the pattern in the data before trusting the label.

```r
# Create left_review and compare review rates by coaching group
left_review <- rbinom(n_users, 1, plogis(-6 + 1.3 * bought_coaching + 0.025 * exercise_minutes))
table(left_review)
#> left_review
#>    0    1 
#> 2871 1129 
round(mean(left_review) * 100, 1)
#> [1] 28.2
round(tapply(left_review, bought_coaching, mean) * 100, 1)
#>    0    1 
#>  9.4 51.5 
```

1,129 of PulseFit's 4,000 users left a review, 28.2% of them. But that 28.2% is not spread evenly. Only 9.4% of non-buyers left a review, against 51.5% of buyers. Buying coaching clearly raises the chance of a review.

Exercise minutes does the same thing from the other side. Split users into the half who exercise the most and the half who exercise the least, and compare their review rates.

```r
# Compare review rates between the top and bottom half of exercisers
minutes_half <- ifelse(exercise_minutes >= median(exercise_minutes), "top", "bottom")
round(tapply(left_review, minutes_half, mean) * 100, 2)
#> bottom    top 
#>   9.30  47.15 
```

9.30% of the bottom half left a review, against 47.15% of the top half. So both bought coaching and exercise minutes genuinely drive left review. That is the collider shape, and it looks the opposite of motivation's: a confounder sends arrows out to your treatment and outcome, a collider receives arrows in from them.

=== step === concept
## Selecting on a collider, made exact

Here is where it gets dangerous. Suppose PulseFit's analysts only had opinions from the 1,129 users who left a review, the way product teams often only hear from the subset of users who bothered to write something. Run the same adjusted regression, this time restricted to reviewers only.

```r
# Re-run the adjusted model, restricted to reviewers only
reviewers_only_model <- lm(exercise_minutes ~ bought_coaching + motivation, subset = left_review == 1)
round(coef(reviewers_only_model), 2)
#>     (Intercept) bought_coaching      motivation 
#>          163.14           18.06           34.19 
```

18.06. Down from the adjusted 24.75, even though motivation is still sitting right there in the model, doing exactly what it did before. The only thing that changed is which 1,129 of the 4,000 users the regression was allowed to see.

This is not a smaller, noisier version of the same estimate. It is a biased one, and the bias has a name: restricting your sample to a group that a collider defines is mathematically the same operation as adjusting for that collider. Left review depends on both bought coaching and exercise minutes, so once you only look at reviewers, you have quietly tied coaching and exercise minutes together through the one thing they share: a user's decision to review. That tie shows up in the regression as bias, pulling 24.75 down to 18.06, and it has nothing to do with the true coaching effect.

[KEY INSIGHT]
Adjusting for a confounder removes bias. Adjusting for a collider, or restricting your sample to a group it defines, which is the same move, adds bias that was not there before. The two look like the same statistical action, "control for this variable," but a diagram is what tells you which one you are actually doing.

=== step === widget
## The adjusted effect next to the reviewers-only effect

One sentence of arithmetic makes the collider's damage easy to see on its own, next to the honest adjusted number.

::widget chart-plotter {"data":[{"x":"Adjusted","y":24.75},{"x":"Reviewers only","y":18.06}],"x":"Comparison","y":"Minutes per week","geoms":["bar"]}

Both bars already adjust for motivation. The only difference between them is that the second one also restricts the sample to reviewers, the collider. Whatever gap sits between those two bars is bias with a single, identifiable cause: conditioning on left review.

=== step === widget
## Three shapes a third variable's arrows can take

Step back from PulseFit's exact numbers for a moment and look at the shapes themselves. Any third variable sitting next to your treatment (X) and outcome (Y) falls into one of three patterns, and the pattern alone tells you what to do with it.

::widget causal-dag {}

Toggle between the three buttons above. The **confounder** shape is motivation's: Z sends an arrow into both X and Y, and you adjust for it. The **collider** shape is left review's: both X and Y send an arrow into Z, and you never adjust for it, or restrict your sample on it. The **mediator** shape is new: X sends an arrow into Z, and Z sends an arrow into Y, so X's effect on Y runs partly or entirely through Z.

PulseFit has a mediator hiding in its own data too. Suppose buying coaching changes how many workouts a user logs inside the app, and logging more workouts is itself part of why exercise minutes go up. Workouts logged would sit between bought coaching and exercise minutes, not to the side of them.

Adjust for a mediator and you block part of the very effect you are trying to measure. That is why this lesson's rule treats it differently from both of the other two: think about whether you want the total effect of coaching, workouts included, or only the part that does not run through logged workouts, before you decide.

=== step === widget
## Watching a collider open a path that was already closed

The diagram below opens already set up the way PulseFit's reviewers-only analysis was: restricted to the people who stayed in long enough, or engaged enough, to show up in the data you are conditioning on. U stands for an unmeasured variable like motivation, X is the treatment, Y is the outcome, and S is whether someone is included in the sample, matching PulseFit's left review.

::widget dag-editor {"scenario": "selection"}

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- It moves further from the true effect, because removing any adjustment always adds bias. ::no
- It moves closer to the true effect, because S is a collider on the path between X and Y, and no longer conditioning on it closes that path back up. ::ok Exactly. S only opened a spurious route between X and Y because it was being adjusted for. Stop conditioning on it, and the route closes, the same way PulseFit's full, unrestricted sample sat closer to the truth than its reviewers-only one.
- It stays exactly the same, since S was never doing anything to the estimate. ::no
- It cannot be computed anymore, because U is unmeasured. ::no X, Y and S are all measured in this scenario; U is drawn only to show that an unmeasured variable can exist alongside a collider. Click S in the diagram and watch the reported effect move before answering.

=== step === concept
## The rule in one line

Three shapes, three rules, and PulseFit has now shown you all three with real numbers behind them.

- **Confounder.** Two arrows out, into your treatment and your outcome. Adjust for it. Motivation is PulseFit's: leaving it out gave 53.02, adjusting for it gave 24.75, next to the true 25.
- **Collider.** Two arrows in, from your treatment and your outcome. Never adjust for it, and never restrict your sample to a group it defines. Left review is PulseFit's: adjusting the sample down to reviewers alone dragged 24.75 down to 18.06, pure bias.
- **Mediator.** An arrow in from your treatment, an arrow out to your outcome, sitting on the path between them. Think before you adjust. Workouts logged would be PulseFit's: adjusting for it would block part of the very effect coaching is supposed to have.

One diagram, drawn once, decides all three. You do not need to remember these as separate rules to memorize. You need to find each variable's arrows and read the shape.

=== step === tryit
## Your turn: find the bias that conditioning adds

You already have two numbers that both adjust for motivation: coaching's effect across everyone, 24.75 minutes, and coaching's effect once the sample is also restricted to reviewers, 18.06 minutes. The only difference between them is that second restriction, conditioning on the collider, left review.

Write the line that computes exactly how much of that gap is bias from conditioning on the collider.

```r
# adjusted_effect is coaching's coefficient with motivation adjusted for, across everyone.
# reviewers_only_effect is the same coefficient restricted to reviewers only.
# Compute the gap between them.
adjusted_effect <- 24.75
reviewers_only_effect <- 18.06
# Your line here:
```
::check {"regex": "adjusted_effect\\s*-\\s*reviewers_only_effect", "gate": true, "difficulty": "intermediate", "ok": "Right: 6.69 minutes. That is bias with one identifiable cause, conditioning the sample on left_review, a collider, and nothing else.", "no": "Subtract the two numbers already defined above you: adjusted_effect minus reviewers_only_effect."}
::solution
```r
# Subtract the reviewers-only effect from the adjusted effect
adjusted_effect <- 24.75
reviewers_only_effect <- 18.06
gap <- adjusted_effect - reviewers_only_effect
gap
#> [1] 6.69
```

=== step === quiz
## Quick check: reading a diagram and the bias it predicts

A budgeting app sends a savings tip (X) to some users and measures how much they save that month (Y). Account age (Z) affects both: older accounts are rolled the tip out first, and older accounts also save more automatically, regardless of any tip. What should you do with account age before estimating the tip's effect?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Adjust for it, since it sends an arrow into both the tip and the saving amount, the confounder shape. ::ok Right. Account age behaves exactly like PulseFit's motivation: two arrows out, one into the treatment, one into the outcome. Leaving it out would mix the tip's real effect with the fact that older accounts save more anyway.
- Leave account age alone, since no third variable should ever be adjusted for, the same way PulseFit's left_review should not be. ::no
- Restrict the comparison to only the older accounts that already got the tip. ::no
- Adjusting for it cannot be right either way, since adjusting for a variable can only ever reduce bias, never add any. ::no Three of these four treat every third variable the same way, or assume adjusting is always safe. Account age is a confounder here, not a collider, so it takes the opposite rule from left_review: adjust for it. And adjusting for, or restricting to, the wrong shape, a collider, has already been shown to add bias rather than remove it.

=== step === quiz
## Quick check: why the estimate moved even with motivation in the model

The reviewers-only regression already had motivation in it, yet restricting to reviewers still pulled the estimate from 24.75 down to 18.06. Why did adding that restriction move the number at all?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Because left_review is a collider: restricting the sample to reviewers is the same operation as adjusting for it, and that opens a path between bought_coaching and exercise_minutes that carries no real coaching effect. ::ok Right. Motivation being in the model adjusts for the confounder correctly; the bias comes entirely from the separate act of conditioning on the collider, left_review.
- Because the reviewers-only sample has fewer rows, so the estimate is simply less reliable. ::no
- Because motivation was not adjusted for correctly once the subset was applied. ::no
- Because restricting a sample always biases an estimate the same way adjusting for any variable does, regardless of its shape in the diagram. ::no A smaller sample changes precision, not the direction of the estimate, so size alone does not explain the 6.69-minute drop. Motivation's coefficient barely moved between the two models, so it was adjusted for correctly in both. What actually moved the number is that left_review is a collider, and conditioning on a collider adds bias, while conditioning on a confounder like motivation removes it. The two shapes do not work the same way.

=== step === concept
## References

- [Greenland, S., Pearl, J., and Robins, J.M. (1999), "Causal Diagrams for Epidemiologic Research," Epidemiology, 10(1), 37-48.](https://pubmed.ncbi.nlm.nih.gov/9888278/)
- [Elwert, F., and Winship, C. (2014), "Endogenous Selection Bias: The Problem of Conditioning on a Collider Variable," Annual Review of Sociology, 40(1), 31-53.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6089543/)
- [Cinelli, C., Forney, A., and Pearl, J. (2024), "A Crash Course in Good and Bad Controls," Sociological Methods & Research, 53(3), 1071-1104.](https://ftp.cs.ucla.edu/pub/stat_ser/r493-reprint.pdf)
- [Pearl, J. (2000), Causality: Models, Reasoning, and Inference, Cambridge University Press.](https://search.worldcat.org/title/Causality-:-models-reasoning-and-inference/oclc/42291253)

=== step === complete
## What a diagram tells you to adjust for, and what it does not

You started with one naive number, 53.02 minutes, and one diagram. The diagram said motivation was a confounder, so adjusting for it gave 24.75, right next to the true 25 built into this data. The same diagram said left review was a collider, so conditioning on it, even just by restricting the sample to reviewers, degraded that honest 24.75 down to 18.06.

Nothing about the regression syntax told you which was which. `lm(y ~ x + z)` looks the same whether z is a confounder you should adjust for or a collider you should not touch. The diagram is what carried that distinction, and now you know how to read one: a confounder has two arrows out, a collider has two arrows in, and a mediator sits on the path between your treatment and your outcome.

So the next time you are deciding what to control for, draw the diagram first, before you write a single line of regression code. Ask of every candidate variable whether its arrows point out toward your treatment and outcome, or in from them. That one question is the rule this whole lesson was building toward.

The next lesson in this course picks up right where this one leaves off. Once you know which variables belong in your adjustment set, it builds a pseudo-experiment out of observational data directly, and checks whether that experiment is even trustworthy before you believe a single number it produces.
