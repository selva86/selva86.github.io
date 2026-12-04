---
title: "Causal Inference Without Randomisation Lesson 3: Propensity Scores and Inverse Probability Weighting"
catalog_blurb: "Build a pseudo-experiment from observational data, and check it before you trust it."
description: "Thriftly's own coaching-call data show why comparing bookers against non-bookers directly is biased, and how a propensity score and IPW weighting fix it."
keywords: "propensity score, inverse probability weighting, IPW, logistic regression, overlap, positivity violation, covariate balance, causal inference, observational data, pseudo-experiment"
post_type: "LESSON"
curriculum_id: "3.80.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "3"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_next: "Matching.html"
course_prev: "Causal-Diagrams-Confounders-and-Colliders.html"
---

=== step === cover
## Propensity Scores and Inverse Probability Weighting

Today let's understand how to build a fair comparison out of data where nobody was ever randomly assigned to anything, and how to check whether that comparison is actually one you can trust.

Thriftly is a budgeting app with 2,000 users. Early on, Thriftly offers every new user a free call with a human coach, and each user decides for themselves whether to book it. Out of the 2,000, 929 booked the call and 1,071 didn't.

Compare the two groups' savings over the next 90 days exactly as they stand, and booking the call looks like it raises savings by $85.59. But this lesson's simulated data already has a true effect built into it, and that true effect is $40.

::widget chart-plotter {"data":[{"x":"Naive comparison","y":85.59},{"x":"True effect","y":40}],"geoms":["bar"],"x":"Comparison","y":"90-day savings ($)"}

Both of those numbers come from the same 2,000 users. Closing that gap honestly takes nothing more than each user's engagement score and the call they did or didn't book, turned first into a propensity score and then into a weight.

=== step === concept
## Thriftly's coaching call, and why bookers and non-bookers aren't a fair comparison

Before computing anything, build the data Thriftly actually has: every user's engagement score going into the call, whether they booked it, and their savings 90 days later. Press Run.

```r
# Simulate Thriftly's 2,000 users: engagement, whether they booked the coaching call, and 90-day savings
set.seed(42)
engagement <- rnorm(2000, 0, 1)
booked_call <- rbinom(2000, 1, plogis(0.9 * engagement - 0.1))
savings <- 180 + 40 * booked_call + 60 * engagement + rnorm(2000, 0, 50)

table(booked_call)
#> booked_call
#>    0    1 
#> 1071  929 
```

`engagement` is a standardized score measured before anyone decided anything: 0 is an average user, positive numbers mean more engaged than average, negative numbers mean less. `booked_call` is 1 for a user who booked the coaching call and 0 for one who didn't, and it is itself built from engagement, so a more engaged user is more likely to end up a 1. `savings` is built from both: $180 as a baseline, plus $40 for every point of `booked_call`, plus $60 for every point of `engagement`, plus some random noise. That $40 is the true effect this lesson already knows, because it's the number used to build the data.

Compare the two groups exactly the way Thriftly first did it, a plain difference in mean savings between bookers and non-bookers.

```r
# Compare mean 90-day savings between bookers and non-bookers
naive_gap <- mean(savings[booked_call == 1]) - mean(savings[booked_call == 0])
round(naive_gap, 2)
#> [1] 85.59
```

$85.59. More than double the true $40. This is the naive estimate: what you get from comparing the two groups as they stand, without asking why a user ended up in one group rather than the other.

Here's why it's inflated. Check each group's average engagement.

```r
# Compare average engagement between bookers and non-bookers
round(tapply(engagement, booked_call, mean), 2)
#>     0     1 
#> -0.36  0.38 
```

Non-bookers average -0.36 on engagement, bookers average 0.38. Users who book the call are, on average, already more engaged before the call ever happens, and more engaged users save more anyway regardless of any call. So the $85.59 naive gap is really a mix of two things: whatever the call actually does, and the fact that more engaged users were more likely to book it in the first place. Comparing bookers to non-bookers directly, without separating those two things, is not a fair comparison.

=== step === concept
## What a propensity score is, estimated for Thriftly's users

The fix starts with one question: given what Thriftly knew about a user beforehand, their engagement score, how likely was that user to book the call at all? That probability is called a **propensity score**: the chance of ending up treated, here P(booked_call = 1 given engagement), estimated straight from the data Thriftly already has.

To estimate that probability, fit a logistic regression of `booked_call` on `engagement`. Logistic regression is built for exactly this: it predicts a yes-or-no outcome as a probability between 0 and 1, instead of the unbounded number an ordinary linear regression would give you. In R, `glm()` with `family = binomial` tells it to treat `booked_call` as a yes-or-no outcome rather than a continuous one.

```r
# Fit a propensity-score model: the probability of booking, given engagement
ps_model <- glm(booked_call ~ engagement, family = binomial)
round(coef(ps_model), 2)
#> (Intercept)  engagement 
#>       -0.15        0.88 
```

Every user now gets a fitted probability out of this model, their propensity score. Pull three users out, one from each end of the engagement range and one near the middle, and read their propensity scores back.

```r
# Read off the propensity score for the users nearest to three engagement levels
ps <- ps_model$fitted.values
pick <- function(x) which.min(abs(engagement - x))
idx <- sapply(c(-3.37, 0, 3.58), pick)

three_users <- data.frame(
  engagement = round(engagement[idx], 2),
  ps = round(unname(ps[idx]), 3),
  booked_call = booked_call[idx]
)
three_users
#>   engagement    ps booked_call
#> 1      -3.37 0.042           0
#> 2       0.00 0.462           1
#> 3       3.58 0.953           1
```

Read that table in order. The first user's engagement score is deep in negative territory, and the model gives them only a 4.2% chance of booking: they didn't. The second user is exactly average on engagement, and the model gives them close to a toss-up, 46.2%; they did book. The third user's engagement is well above average, the model gives them a 95.3% chance of booking, and they did. None of this says anything about whether booking helps. It only says how likely, given engagement alone, a user was to book in the first place.

=== step === widget
## Engagement against the propensity score it produces

The chart below plots a sample of Thriftly's users by their engagement score and the propensity score the model gave them, colored by whether they actually booked the call.

::widget chart-plotter {"data":[{"x":-3.37,"y":0.042,"fill":"did not book"},{"x":-2.29,"y":0.103,"fill":"did not book"},{"x":-2.03,"y":0.126,"fill":"did not book"},{"x":-1.87,"y":0.143,"fill":"did not book"},{"x":-1.70,"y":0.162,"fill":"did not book"},{"x":-1.58,"y":0.177,"fill":"did not book"},{"x":-1.50,"y":0.187,"fill":"did not book"},{"x":-1.40,"y":0.200,"fill":"did not book"},{"x":-1.34,"y":0.210,"fill":"did not book"},{"x":-1.25,"y":0.222,"fill":"did not book"},{"x":-1.21,"y":0.229,"fill":"booked"},{"x":-1.14,"y":0.240,"fill":"booked"},{"x":-1.10,"y":0.246,"fill":"booked"},{"x":-1.06,"y":0.253,"fill":"did not book"},{"x":-1.03,"y":0.258,"fill":"did not book"},{"x":-0.98,"y":0.267,"fill":"did not book"},{"x":-0.94,"y":0.273,"fill":"did not book"},{"x":-0.89,"y":0.282,"fill":"did not book"},{"x":-0.85,"y":0.288,"fill":"booked"},{"x":-0.82,"y":0.294,"fill":"did not book"},{"x":-0.78,"y":0.301,"fill":"did not book"},{"x":-0.72,"y":0.313,"fill":"did not book"},{"x":-0.69,"y":0.320,"fill":"did not book"},{"x":-0.65,"y":0.327,"fill":"did not book"},{"x":-0.61,"y":0.334,"fill":"booked"},{"x":-0.58,"y":0.341,"fill":"did not book"},{"x":-0.55,"y":0.347,"fill":"did not book"},{"x":-0.51,"y":0.354,"fill":"did not book"},{"x":-0.49,"y":0.359,"fill":"did not book"},{"x":-0.45,"y":0.366,"fill":"did not book"},{"x":-0.43,"y":0.371,"fill":"booked"},{"x":-0.39,"y":0.378,"fill":"did not book"},{"x":-0.36,"y":0.386,"fill":"did not book"},{"x":-0.32,"y":0.393,"fill":"did not book"},{"x":-0.29,"y":0.399,"fill":"did not book"},{"x":-0.28,"y":0.403,"fill":"booked"},{"x":-0.25,"y":0.408,"fill":"booked"},{"x":-0.23,"y":0.413,"fill":"did not book"},{"x":-0.19,"y":0.420,"fill":"did not book"},{"x":-0.16,"y":0.427,"fill":"did not book"},{"x":-0.13,"y":0.433,"fill":"booked"},{"x":-0.11,"y":0.438,"fill":"booked"},{"x":-0.08,"y":0.444,"fill":"booked"},{"x":-0.05,"y":0.451,"fill":"did not book"},{"x":-0.03,"y":0.457,"fill":"did not book"},{"x":0.00,"y":0.462,"fill":"booked"},{"x":0.02,"y":0.467,"fill":"booked"},{"x":0.05,"y":0.472,"fill":"did not book"},{"x":0.08,"y":0.479,"fill":"did not book"},{"x":0.09,"y":0.483,"fill":"booked"},{"x":0.12,"y":0.489,"fill":"did not book"},{"x":0.15,"y":0.496,"fill":"booked"},{"x":0.17,"y":0.500,"fill":"booked"},{"x":0.20,"y":0.506,"fill":"did not book"},{"x":0.24,"y":0.514,"fill":"booked"},{"x":0.27,"y":0.521,"fill":"booked"},{"x":0.30,"y":0.528,"fill":"booked"},{"x":0.33,"y":0.535,"fill":"booked"},{"x":0.37,"y":0.543,"fill":"did not book"},{"x":0.40,"y":0.549,"fill":"did not book"},{"x":0.43,"y":0.556,"fill":"booked"},{"x":0.46,"y":0.563,"fill":"booked"},{"x":0.50,"y":0.571,"fill":"booked"},{"x":0.53,"y":0.578,"fill":"booked"},{"x":0.57,"y":0.587,"fill":"did not book"},{"x":0.60,"y":0.593,"fill":"did not book"},{"x":0.64,"y":0.601,"fill":"did not book"},{"x":0.67,"y":0.607,"fill":"did not book"},{"x":0.70,"y":0.615,"fill":"booked"},{"x":0.74,"y":0.622,"fill":"booked"},{"x":0.76,"y":0.627,"fill":"booked"},{"x":0.80,"y":0.635,"fill":"booked"},{"x":0.84,"y":0.643,"fill":"did not book"},{"x":0.90,"y":0.654,"fill":"booked"},{"x":0.93,"y":0.661,"fill":"booked"},{"x":0.97,"y":0.668,"fill":"booked"},{"x":1.03,"y":0.679,"fill":"booked"},{"x":1.08,"y":0.689,"fill":"did not book"},{"x":1.14,"y":0.701,"fill":"booked"},{"x":1.20,"y":0.712,"fill":"booked"},{"x":1.27,"y":0.723,"fill":"booked"},{"x":1.35,"y":0.738,"fill":"booked"},{"x":1.41,"y":0.747,"fill":"booked"},{"x":1.45,"y":0.755,"fill":"booked"},{"x":1.53,"y":0.768,"fill":"booked"},{"x":1.63,"y":0.782,"fill":"booked"},{"x":1.78,"y":0.804,"fill":"booked"},{"x":1.93,"y":0.825,"fill":"booked"},{"x":2.29,"y":0.865,"fill":"booked"},{"x":3.58,"y":0.953,"fill":"booked"}],"geoms":["point"],"x":"Engagement score","y":"Propensity score"}

Watch the Pearson's r the chart reports. It comes out at about 0.99, because with only one covariate feeding the model, the propensity score here is almost entirely determined by engagement: as engagement rises, the propensity score rises right along with it, user after user. That near-perfect line is particular to this lesson's single-covariate example; a propensity score built from several covariates would not line up this neatly with any one of them.

=== step === quiz
## Quick check: what a propensity score actually means

A Thriftly user has an engagement score of 0.00. The propensity-score model gives them a propensity score of 0.462, and this user did go on to book the call. What does that 0.462 actually say about them?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- That this user's 90-day savings actually rose because they booked the call. ::no
- The estimated chance, given an engagement score of 0, that this user books the call, nothing about whether the call then raises their savings. ::ok Right. A propensity score only ever answers "how likely was this person to end up treated," never "did being treated help them." Those are two separate questions, and inverse probability weighting keeps them separate on purpose.
- This user's engagement score itself, just expressed on a 0-to-1 scale instead of its usual standardized one. ::no
- The percentage of the variation in this user's savings that engagement explains. ::no Three of these four put something else in the propensity score's place: the call's own effect on savings, the raw engagement score relabeled, or a variance-explained number. A propensity score is nothing but a predicted probability, P(booked_call = 1 given engagement), straight out of the logistic regression that estimated it.

=== step === concept
## Checking overlap: where a fair comparison is possible, and where it isn't

Every user's propensity score comes from the same model, so they all live on the same 0-to-1 scale. That makes a question possible that the raw engagement numbers never let you ask directly: across that whole scale, is there a non-booker standing near every booker, and a booker standing near every non-booker?

The range where real users from both groups actually sit is called **common support**, or **overlap**. Check it directly.

```r
# Find the range of propensity scores within each group, and count users near the edges
round(range(ps[booked_call == 1]), 3)
#> [1] 0.061 0.953
round(range(ps[booked_call == 0]), 3)
#> [1] 0.042 0.894
sum(ps[booked_call == 0] > 0.9)
#> [1] 0
sum(ps[booked_call == 1] < 0.1)
#> [1] 1
```

Bookers' propensity scores run from 0.061 to 0.953. Non-bookers' run from 0.042 to 0.894. Down at the bottom, the two ranges overlap comfortably. But at the top there's a problem: zero non-bookers have a propensity score above 0.9, while some bookers do, so a near-certain booker up there has no real non-booker anywhere close to compare against.

That is called a **positivity violation**: a region where one group is present and the other is, for practical purposes, missing. It matters because any method that adjusts for confounding, inverse probability weighting included, has to compare users across both groups to produce an honest number. Where one side of that comparison is empty, the method has nothing real left to compare against, and has to extrapolate instead of measure.

[KEY INSIGHT]
Overlap isn't a detail to check after the fact. It's the condition that makes a propensity-score comparison possible at all. Skip it, and a method can still hand back a number, it just won't be one you can trust.

=== step === concept
## Inverse probability weighting: the weight formula

With overlap checked, here is how to turn a propensity score into an adjustment. **Inverse probability weighting**, or IPW, gives every user a weight: 1 divided by their propensity score if they booked, or 1 divided by one minus their propensity score if they didn't.

A weight like this answers a specific question: how many similar users, just as likely to end up in this person's group, does this one person now stand in for? A booker with a propensity score of 0.5 had a coin-flip's chance of booking, so their weight is 1/0.5 = 2: they stand in for themselves and one similar user who, by chance, didn't book. A booker with a propensity score of 0.95 was almost certain to book anyway, so their weight is only 1/0.95, about 1.05, close to 1, because there was hardly any chance for that weight to correct for.

```r
# Compute every user's inverse-probability weight
w <- ifelse(booked_call == 1, 1 / ps, 1 / (1 - ps))
round(w[idx], 2)
#> [1] 1.04 2.16 1.05
```

The three users seen earlier, with engagement -3.37, 0.00 and 3.58, get weights 1.04, 2.16 and 1.05. That matches the coin-flip intuition: the middle user, almost exactly 50/50 on booking, gets the largest of the three weights, while the two users near the edges of the engagement range get weights much closer to 1.

Now find the single largest weight anywhere in the data.

```r
# Find the user with the largest inverse-probability weight
max_idx <- which.max(w)
round(engagement[max_idx], 2)
#> [1] -2.93
round(unname(ps[max_idx]), 4)
#> [1] 0.0615
booked_call[max_idx]
#> [1] 1
round(w[max_idx], 2)
#> [1] 16.26
```

16.26. It belongs to a user with engagement -2.93, someone with hardly any engagement at all, and a propensity score of just 0.0615: a user this unlikely to book almost never does. But this one did, and inverse probability weighting now has that single user standing in for about 16 similar people who the model predicts would mostly not have booked. That is what a weight this large actually costs: one unusual booking carries the statistical weight of 16 ordinary ones.

=== step === concept
## The IPW estimate, and checking it balances Thriftly's own data

With every user weighted, redo the group comparison from earlier, this time with weights instead of plain means.

```r
# Compute the IPW estimate: the weighted difference in mean savings between the two groups
ipw_estimate <- weighted.mean(savings[booked_call == 1], w[booked_call == 1]) -
  weighted.mean(savings[booked_call == 0], w[booked_call == 0])
round(ipw_estimate, 2)
#> [1] 39.56
```

$39.56. Next to the naive $85.59 and the true $40 built into this data, the IPW estimate lands almost exactly where it should. Weighting didn't change a single user's savings. It changed how much each user counted, so that the two groups being compared look alike on engagement, the very thing that was confounding the naive comparison.

But a number landing close to the truth, once, is not proof the method worked. Here is the check that actually justifies trusting it: compare each group's average engagement again, this time weighted.

```r
# Compare average engagement between the two groups, before and after weighting
unweighted <- round(tapply(engagement, booked_call, mean), 2)
weighted_means <- round(c(
  "0" = weighted.mean(engagement[booked_call == 0], w[booked_call == 0]),
  "1" = weighted.mean(engagement[booked_call == 1], w[booked_call == 1])
), 2)
rbind(unweighted, weighted_means)
#>                   0     1
#> unweighted    -0.36  0.38
#> weighted_means -0.04 -0.05
```

Before weighting, non-bookers averaged -0.36 on engagement and bookers averaged 0.38, the same gap that was confounding the naive comparison. After weighting, that gap almost disappears: -0.04 against -0.05. The two groups now look alike on the one thing that was driving who booked and how much they saved. That is the **balance check**: if weighting hasn't brought the groups' covariates close together, the weighted estimate isn't trustworthy either, no matter how reasonable the number looks on its own.

=== step === widget
## The overlap-and-balance check, generalized

The widget below carries its own built-in treated and control groups, standing in for Thriftly's bookers and non-bookers, so toggle it and watch the very same overlap and balance checks run on a different dataset.

::widget matching-overlap {}

Before matching, the two groups' propensity-score histograms sit apart, and the standardized mean difference between them is large. After, they line up with each other, and that difference drops under the 0.1 mark usually read as good balance, the same shrinkage Thriftly's own engagement gap just showed: 0.74 points unweighted, down to about 0.01 weighted.

=== step === tryit
## Your turn: weight a new user by their propensity score

Here is a user who was never part of Thriftly's original 2,000: an engagement score of 1.2, who went ahead and booked the call. Their propensity score is already computed below, from the same model fit earlier.

```r
# A new user, not among Thriftly's original 2,000: engagement 1.2, who booked the call.
# new_ps is already computed from ps_model, the same propensity-score model fit earlier.
new_engagement <- 1.2
new_ps <- predict(ps_model, newdata = data.frame(engagement = new_engagement), type = "response")
new_ps <- unname(new_ps)
round(new_ps, 3)
#> [1] 0.712

# This user booked the call, so their weight is 1 divided by their propensity score.
# Your line here:
```
::check {"regex": "1\\s*/\\s*new_ps", "gate": true, "difficulty": "beginner", "ok": "Right: 1.405. A user this likely to book anyway needed hardly any correction, so their weight sits close to 1, the same pattern the earlier three users showed.", "no": "The formula for a booker's weight is 1 divided by their propensity score: new_weight <- 1 / new_ps."}
::solution
```r
# Compute the new user's inverse-probability weight
new_weight <- 1 / new_ps
round(new_weight, 3)
#> [1] 1.405
```

=== step === quiz
## Quick check: what a thin overlap region does to an IPW estimate

The top of Thriftly's engagement range had a positivity violation: bookers with a propensity score above 0.9, and zero non-bookers anywhere near them. What does that thin overlap actually do to the IPW estimate for users in that range?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- It is a positivity violation: with almost no real non-booker nearby, IPW has to extrapolate for that segment, and the few non-bookers anywhere close to it end up with very large, unstable weights. ::ok Right. Overlap is what lets a comparison be a measurement instead of a guess. Where it runs thin, the few users left on the short side of it end up doing the work of many, through weights large enough to make the whole estimate shaky.
- IPW always recovers the true effect regardless of how little the two groups overlap, because the weights correct for the imbalance automatically. ::no
- The true 90-day effect must genuinely be different for users at that end of the engagement range. ::no
- Overlap only matters for a method like matching; inverse probability weighting does not depend on it. ::no Three of these four either trust IPW past the point the data can support, or blame the result on something other than the overlap itself. A weight only corrects for imbalance where there is a real user on the other side to weight up to; where there isn't one, the method is extrapolating, not measuring, and overlap is exactly as necessary for weighting as it is for matching.

=== step === concept
## References

- [The central role of the propensity score in observational studies for causal effects](https://doi.org/10.1093/biomet/70.1.41) - Rosenbaum, P.R., Rubin, D.B. (1983), Biometrika, 70(1), 41-55. The paper that introduced the propensity score and its balancing property.
- [Marginal structural models and causal inference in epidemiology](https://doi.org/10.1097/00001648-200009000-00011) - Robins, J.M., Hernan, M.A., Brumback, B. (2000), Epidemiology, 11(5), 550-560. The paper behind the inverse probability weighting used in this lesson.
- [An Introduction to Propensity Score Methods (PMC)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3144483/) - Austin, P.C. (2011), Multivariate Behavioral Research, 46(3), 399-424. A practitioner-level primer on matching, weighting, stratification and adjustment.
- [Moving towards best practice when using IPTW (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4626409/) - Austin, P.C., Stuart, E.A. (2015), Statistics in Medicine, 34(28), 3661-3679. Practical guidance on stabilized weights, trimming, and the balance diagnostics this lesson ran.

=== step === complete
## Recap: propensity score, overlap check, and IPW, in order

Thriftly's naive comparison said $85.59. The true effect, built into this lesson's data, is $40. The IPW estimate landed at $39.56, earned honestly, in three steps, in an order that matters.

First, a propensity score: a logistic regression that turned each user's engagement into P(booked_call = 1 given engagement), nothing more than that. Second, an overlap check, before trusting anything built on top of it: bookers ranged 0.061 to 0.953 on that score, non-bookers 0.042 to 0.894, thin at the very top where zero non-bookers sat above 0.9. Third, inverse probability weighting itself, giving each user a weight of 1 over their propensity score or 1 over one minus it, with a balance check afterward to prove it worked: engagement's group gap fell from 0.74 points to about 0.01.

Skip the second step, and the third one can still hand back a number. It just won't be one you can trust. Check overlap first, weight second, and let the balance check tell you whether the weighting actually did its job.

The next lesson in this course studies matching, a different way of using the very same propensity score.
