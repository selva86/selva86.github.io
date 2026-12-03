---
title: "Heterogeneous Treatment Effects Lesson 1: Average and Conditional Treatment Effects"
catalog_blurb: "Why one flat average can hide a real gain and a real loss."
description: "A 10,000-user push notification test shows a flat -0.46-point average, until splitting by tenure reveals a +3.80-point gain and a -3.30-point loss underneath."
keywords: "ATE, CATE, average treatment effect, conditional average treatment effect, treatment effect heterogeneity, A/B testing, push notification experiment, segment analysis, prop.test, weighted average"
post_type: "LESSON"
curriculum_id: "3.70.1"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-heterogeneity"
course_title: "Heterogeneous Treatment Effects"
course_lesson: "1"
course_total: "7"
course_landing: "Heterogeneous-Treatment-Effects-Course.html"
course_next: "Subgroup-Analysis-and-Pre-Specification.html"
course_prev: ""
---

=== step === cover
## Average and Conditional Treatment Effects

Today let's understand why one clean, flat average can hide two very different and very real stories happening underneath it.

A product team runs an A/B test on a push notification that reminds shoppers about items they left in their cart. 10,000 users take part, 5,000 see the usual experience as the control group and 5,000 get the new reminder notification as the treatment group. The outcome tracked is simple: did the user buy something within 7 days of the test starting.

Pooling all 10,000 users together, the control group converts at 10.40% and the treatment group converts at 9.94%.

::widget chart-plotter {"data":[{"x":"Control","y":10.4},{"x":"Treatment","y":9.94}],"geoms":["bar"],"x":"Arm","y":"Conversion rate (%)"}

Look at those two bars. They sit almost on top of each other, a gap of less than half a percentage point that could just as easily be noise as a real effect.

=== step === concept
## What the Average Treatment Effect measures

The number comparing those two bars has a name: the Average Treatment Effect, or ATE. It is the mean outcome under treatment minus the mean outcome under control, measured over the whole population that took part in the test.

For this push notification test, that is one subtraction: the treatment group's conversion rate minus the control group's conversion rate. Let's build the data and compute it directly.

```r
# Simulate the push-notification test: 10,000 users split into control and
# treatment, and further split by tenure into new and returning users
set.seed(42)
new_ctrl <- rbinom(2000, 1, 0.08)    # 2,000 new users, control arm
new_trt  <- rbinom(2000, 1, 0.11)    # 2,000 new users, treatment arm
ret_ctrl <- rbinom(3000, 1, 0.113)   # 3,000 returning users, control arm
ret_trt  <- rbinom(3000, 1, 0.093)   # 3,000 returning users, treatment arm

overall_ctrl <- c(new_ctrl, ret_ctrl)   # all 5,000 control users together
overall_trt  <- c(new_trt, ret_trt)     # all 5,000 treatment users together

rate_ctrl <- mean(overall_ctrl)
rate_trt  <- mean(overall_trt)
ate <- rate_trt - rate_ctrl
round(c(control = rate_ctrl, treatment = rate_trt, ATE = ate), 4)
#>   control treatment       ATE
#>    0.1040    0.0994   -0.0046

prop.test(x = c(sum(overall_trt), sum(overall_ctrl)),
          n = c(length(overall_trt), length(overall_ctrl)))
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  c(sum(overall_trt), sum(overall_ctrl)) out of c(length(overall_trt), length(overall_ctrl))
#> X-squared = 0.52979, df = 1, p-value = 0.4667
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.016647772  0.007447772
#> sample estimates:
#> prop 1 prop 2
#> 0.0994 0.1040
```

The ATE comes out to -0.0046, or -0.46 percentage points. The minus sign says the treatment group's conversion rate landed a little below the control group's, not above it, the opposite of what the product team hoped a reminder notification would do.

Is a gap that small even real, or could pure chance alone produce a number like it? The two-proportion test answers exactly that. It reports p-value = 0.4667, rounded to p = 0.47. At the usual 0.05 threshold used to call a result significant, 0.47 is nowhere close, so the standard reading of this test is that it found no detectable effect at all.

=== step === concept
## How one flat average can hide two real effects

That reading feels final, but it rests on one assumption worth questioning: that the push notification does the same thing to every user who sees it.

A treatment rarely works that way. Some users could genuinely respond well to a reminder. Others could find it annoying enough that it pushes them away from the app instead. If a real gain in one group and a real loss in another group both exist, and the two groups are similar in size, their effects can cancel out almost completely in the overall average.

The result would be a number like the -0.46 points you just computed: close to zero, not statistically significant, and yet sitting right on top of two real effects pulling in opposite directions. The ATE only ever reports what is left over after any such cancelling has already happened.

So the question worth asking next is not only whether the push notification works. It is whether it works the same way for every user, or whether some group the team already knows about responds differently from another. One obvious candidate is how long a user has been on the app. A user who signed up last week knows the app far less well than a user who has been ordering through it for months. Does that difference, tenure, explain who the notification helps and who it pushes away?

::prose-only the next step supplies the segment numbers that make this concrete

=== step === concept
## The Conditional Average Treatment Effect, computed by segment

Split the same 10,000 users by tenure, 4,000 new users who joined within the last 30 days against 6,000 returning users who have been active longer, and compute the same subtraction again, this time separately inside each group.

This is called the Conditional Average Treatment Effect, or CATE: the same calculation as the ATE, treatment mean minus control mean, except computed within one segment of the population instead of over everyone at once.

Among the 4,000 new users, the control group converts at 8.05% and the treatment group converts at 11.85%, a CATE of +3.80 percentage points. A two-proportion test on just this segment returns p < 0.001, so this gap is far too large to be pure chance.

Among the 6,000 returning users, the pattern reverses. The control group converts at 11.97% and the treatment group converts at 8.67%, a CATE of -3.30 percentage points, again with p < 0.001.

Put all three numbers side by side: the overall ATE at -0.46 points, the new-user CATE at +3.80 points, and the returning-user CATE at -3.30 points.

::widget chart-plotter {"data":[{"x":"Overall","y":-0.46,"fill":"Overall"},{"x":"New users","y":3.8,"fill":"New users"},{"x":"Returning users","y":-3.3,"fill":"Returning users"}],"geoms":["bar","point"],"x":"Group","y":"Effect (points)"}

The notification genuinely helps new users and genuinely hurts returning users. Both effects are real, and both are statistically significant on their own segment. Neither one looks anything like the flat, non-significant -0.46 points the overall test reported.

=== step === quiz
## Quick check: telling the ATE and the CATE apart

Before moving on, check that the distinction between these two numbers is solid.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A CATE is the effect measured inside one segment, such as new users, and it can differ in sign and size from the ATE measured over everyone, which is exactly why this test needed a segment split before it could be read correctly. ::ok Right. The new-user CATE of +3.80 points and the returning-user CATE of -3.30 points are both real and both significant, even though the overall ATE sitting on top of them is flat and not significant.
- A flat ATE means the push notification changed nobody's outcome. ::no
- A CATE and the ATE must always agree in sign, since they come from the same experiment. ::no Both wrong answers make the same mistake: they treat the ATE as the whole truth about the experiment. A flat, non-significant ATE of -0.46 points can sit directly on top of two real, significant effects pulling in opposite directions, a 3.80-point gain for new users and a 3.30-point loss for returning users, exactly as it does here. A CATE never has to match the ATE in sign. It only has to combine with the other CATEs, weighted by how big each segment is, into a number that matches the ATE exactly.

=== step === concept
## Why the ATE is the weighted average of the CATEs

The overall ATE and the two CATEs are not three unrelated numbers. They are tied together by one exact rule: the ATE equals the weighted average of the CATEs, where each segment's weight is its share of the total population.

Of the 10,000 users, 4,000 are new, a weight of 0.4, and 6,000 are returning, a weight of 0.6. Multiply each segment's CATE by its weight and add the two products together.

```r
# Reconstruct the overall ATE from the two CATEs, weighted by each segment's share
total_n <- length(c(new_ctrl, new_trt, ret_ctrl, ret_trt))   # all 10,000 users

weight_new <- length(c(new_ctrl, new_trt)) / total_n   # new users' share of everyone
weight_ret <- length(c(ret_ctrl, ret_trt)) / total_n   # returning users' share of everyone

cate_new <- mean(new_trt) - mean(new_ctrl)
cate_ret <- mean(ret_trt) - mean(ret_ctrl)

weighted_ate <- weight_new * cate_new + weight_ret * cate_ret
round(c(weight_new = weight_new, weight_ret = weight_ret,
        weighted_ate = weighted_ate, direct_ate = ate), 4)
#>   weight_new   weight_ret weighted_ate   direct_ate
#>       0.4000       0.6000      -0.0046      -0.0046
```

weight_new comes out to 0.4 and weight_ret to 0.6, the shares computed directly from length(). weighted_ate comes out to -0.0046, matching direct_ate, the ATE computed directly from the full population, to four decimal places exactly.

This is not a coincidence. 0.4 times 3.80 is 1.52, and 0.6 times -3.30 is -1.98. Add those together and you get -0.46, the same ATE the whole population reported. The gain among new users and the loss among returning users do not just happen to appear in the same experiment. Weighted by how many users are in each segment, they are mechanically required to add up to the number the ATE reports.

=== step === concept
## What the split means for the rollout decision

Picture the product team in the meeting where this test gets decided. All they have on the ATE alone is -0.46 points, p = 0.47. At the usual 0.05 threshold, that reads as a null result, so the simplest decision is to drop the notification and move on to the next idea.

That decision would lose a real 3.80-point gain among new users. It would also hide that the same notification is pushing 3.30 points of returning users away, a cost the flat ATE never surfaces on its own.

The fix here is not a bigger sample. Doubling the test's size would only pin down -0.46 points more precisely as being close to zero. It would not uncover the two real effects hiding inside it. The fix is conditioning on a segment the team already knew about before the test even started: tenure. The general rule behind this test reaches further than push notifications. Whenever a population is already known to differ on some variable before a test runs, a flat ATE is a reason to go check the CATEs on that variable, not a reason to conclude nothing happened.

One broader idea connects to this. Instead of checking one known segment at a time, a model can learn, directly from the data, which users are most likely to be helped by a treatment and which are most likely to be hurt by it. That is what an uplift model does: it scores every user by their own predicted effect, rather than assuming one shared effect for everyone.

The widget below is built on its own simulated population of 4,000 units, not this lesson's push-notification numbers, so treat it as a separate illustration rather than a continuation of the numbers above. Toggle between ranking by the uplift model's predicted score and targeting people at random.

::widget uplift-curve {}

When you target by the model's predicted uplift, the curve of cumulative incremental conversions sits above the straight line random targeting draws, for the same number of people reached. Ranking by who the treatment is actually likely to help, instead of treating everyone the same way, is the general form of exactly what splitting this experiment by tenure already did with real numbers: knowing who benefits beats treating everyone alike.

=== step === quiz
## Quiz: the headline, the segments, and the arithmetic that connects them

A second product team runs a similar test on a different app. Their overall ATE also comes back flat and not significant. But one segment's CATE is a large, significant gain, and another segment's CATE is a large, significant loss. What explains the flat ATE this second team is looking at?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The two CATEs, weighted by their segment sizes, combine to roughly cancel out. That alone is enough to produce a flat ATE even though both underlying effects are real. ::ok Right. The same arithmetic from this experiment applies here: a large gain in one segment and a large loss in another can combine, once weighted by how big each segment is, into a near-zero overall number, with no requirement that the two effects match exactly.
- The two CATEs must be exactly equal in size and opposite in sign for the ATE to come out flat. ::no
- A flat ATE like this proves the segment split carries no real information. ::no Neither extra condition is required or true. Only the weighted sum of the two CATEs has to land near zero: a 3.80-point gain weighted at 0.4 and a 3.30-point loss weighted at 0.6 cancel to -0.46 without the two effects being equal and opposite in size. And the segment split is exactly where the real information sits. A gain in one group and a loss in another are both real and both significant on their own; the only thing that happens to land close to zero is the number you get after weighting and adding them together.

=== step === tryit
## Your turn: reconstructing the ATE from the CATEs

new_ctrl, new_trt, ret_ctrl and ret_trt still hold this page's four simulated outcome vectors. Reconstruct the overall ATE from the two CATEs and their segment weights on your own, then check it against the ATE computed directly from all four vectors.

```r
# new_ctrl, new_trt, ret_ctrl and ret_trt already hold this page's simulated outcomes
total_n <- length(c(new_ctrl, new_trt, ret_ctrl, ret_trt))   # all 10,000 users

# Compute weight_new and weight_ret, each segment's share of total_n, with length().
# Compute cate_new and cate_ret again, straight from the four vectors.
# Combine the two CATEs using their segment weights into reconstructed_ate.
# Then compute pooled_ate directly from all four vectors, and compare the two.
# Press Check when you have all four.
```
::check {"regex": "length[(][\\s\\S]*[*][\\s\\S]*[+][\\s\\S]*[*]", "gate": true, "difficulty": "intermediate", "ok": "Right: both come out to -0.0046. Weighting each segment's CATE by its share of the population and adding them together reconstructs the pooled ATE exactly.", "no": "Weight each segment with length(): weight_new <- length(c(new_ctrl, new_trt)) / total_n, and the same shape for weight_ret. Combine them as weight_new * cate_new + weight_ret * cate_ret, then compare that to mean(c(new_trt, ret_trt)) - mean(c(new_ctrl, ret_ctrl)). A flat average of the two CATEs, (cate_new + cate_ret) / 2, will not match; the two segments are different sizes, so they need different weights."}
::solution
```r
# Fill in: the two segment weights, the two CATEs, and the weighted-average identity
total_n <- length(c(new_ctrl, new_trt, ret_ctrl, ret_trt))

weight_new <- length(c(new_ctrl, new_trt)) / total_n
weight_ret <- length(c(ret_ctrl, ret_trt)) / total_n

cate_new <- mean(new_trt) - mean(new_ctrl)
cate_ret <- mean(ret_trt) - mean(ret_ctrl)

reconstructed_ate <- weight_new * cate_new + weight_ret * cate_ret
pooled_ate <- mean(c(new_trt, ret_trt)) - mean(c(new_ctrl, ret_ctrl))

round(c(reconstructed = reconstructed_ate, pooled = pooled_ate), 4)
#> reconstructed        pooled
#>       -0.0046       -0.0046
```

=== step === concept
## References

- [Causal Inference for Statistics, Social, and Biomedical Sciences](https://www.cambridge.org/core/books/causal-inference-for-statistics-social-and-biomedical-sciences/71126BE90C58F1A431FE9B2DD07938AB) - Imbens, G.W. and Rubin, D.B. (2015), Cambridge University Press. The formal definitions of the average treatment effect and the conditional average treatment effect used throughout this lesson.
- [Athey and Imbens (2016), Recursive Partitioning for Heterogeneous Causal Effects (PNAS)](https://doi.org/10.1073/pnas.1510489113) - an early formal treatment of estimating CATEs by subgroup, using tree-based splits discovered from the data rather than a single known covariate like the tenure split used in this lesson.
- [Wager and Athey (2018), Estimation and Inference of Heterogeneous Treatment Effects using Random Forests (JASA)](https://doi.org/10.1080/01621459.2017.1319839) - causal forests, which estimate a CATE for many overlapping subgroups at once rather than one segment at a time.
- [Kunzel, Sekhon, Bickel and Yu (2019), Metalearners for estimating heterogeneous treatment effects (PNAS)](https://doi.org/10.1073/pnas.1804597116) - the T-learner framework behind the uplift-curve widget in this lesson.
- [Mostly Harmless Econometrics: An Empiricist's Companion](https://press.princeton.edu/books/paperback/9780691120355/mostly-harmless-econometrics) - Angrist, J.D. and Pischke, J-S. (2009), Princeton University Press. A foundational treatment of the ATE in randomized experiments and quasi-experiments.

=== step === complete
## What you can do now with an experiment's result

You now know what an Average Treatment Effect measures, and what a Conditional Average Treatment Effect adds to it.

This push-notification test reported one ATE, -0.46 percentage points, not significant at the usual threshold. Underneath it sat two real, significant CATEs: a 3.80-point gain among new users and a 3.30-point loss among returning users, weighted by segment size into the exact number the ATE reported.

You can now define both numbers, compute each one from group means, and reconstruct an ATE from its CATEs whenever you know the weights.

One habit worth carrying forward: check a known segment's CATEs whenever a flat ATE sits on top of a population you already knew differed going in. But there is a trap waiting on the other side of that habit. Hunting through many subgroups after a test has already run, instead of checking one segment chosen in advance, can manufacture a significant-looking split out of pure noise. That is the next problem worth solving.
