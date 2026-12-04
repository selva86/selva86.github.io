---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "6"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Difference-in-Differences.html"
course_next: "Regression-Discontinuity-at-a-Threshold-Rule.html"
curriculum_id: "3.80.6"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 6: Staggered Adoption and Two-Way Fixed Effects"
catalog_blurb: "Why a staggered rollout can make one regression coefficient understate the true effect."
description: "Loom rolls out smart reminders to three cohorts on different weeks. See why the two-way fixed effects coefficient can understate the true average lift."
keywords: "staggered adoption, two-way fixed effects, TWFE estimator, difference-in-differences, Frisch-Waugh-Lovell theorem, regression weights, negative weighting, treatment timing, panel data, causal inference"
mathjax: false
webr: true
---

=== step === cover
## Staggered Adoption and Two-Way Fixed Effects

Today let's understand staggered adoption and two-way fixed effects, using a real rollout as the running example.

Loom is a note taking app. It built a feature called smart reminders, a nudge that fires when a note sits unfinished for a few days. Loom did not switch this feature on for every user at once. Cohort A got it from week 2. Cohort B got it from week 4. Cohort C never got it at all, and stayed as the holdout.

Loom tracks weekly retention for each cohort: the percentage of that cohort's users who were still active in a given week. Here is that number for all three cohorts, across 6 weeks.

::widget styled-table {"cols": ["cohort", "week", "retention"], "rows": [["A",1,42.9],["A",2,47.6],["A",3,52.0],["A",4,53.9],["A",5,56.1],["A",6,61.6],["B",1,40.9],["B",2,43.4],["B",3,44.4],["B",4,51.3],["B",5,53.2],["B",6,56.7],["C",1,41.9],["C",2,42.9],["C",3,46.5],["C",4,48.3],["C",5,47.4],["C",6,46.3]], "title": "Loom: weekly retention by cohort"}

That is three cohorts, six weeks each, one retention number for every cohort-week. That table is every number this lesson works from.

=== step === concept
## One treatment date, one regression

Before Loom had three cohorts switching on at different times, picture the simplest version of its rollout: just cohort A, which got smart reminders from week 2, and cohort C, which never got them. One group was treated from one date, one group was never treated at all. That is the classic shape of difference-in-differences.

The widget below is not Loom's own numbers. It carries a small built-in example of its own, a treated group and a control group, each measured before and after one treatment date. Think of the two groups as standing in for cohort A and cohort C, and the two periods as standing in for a week before week 2 and a week after it.

Toggle between the naive comparison and the difference-in-differences comparison, and watch what changes.

::widget did-parallel {}

The naive comparison just takes the treated group's value after the treatment date. The difference-in-differences comparison does more: it also looks at how the control group moved over the same stretch, and subtracts that movement out. The dashed line is the counterfactual, what the treated group would have done with no treatment, built by projecting the control group's own trend onto the treated group's starting point. The gap between the treated group's real line and that dashed line is the double difference, the actual DiD estimate.

In R, that whole comparison is one regression: `lm(y ~ treat * post)`, where `treat` marks which group got the treatment and `post` marks which period came after the treatment date. The coefficient on the interaction, `treat:post`, is the DiD estimate itself.

=== step === concept
## What happens when the rollout itself is staggered

Loom's real rollout has three cohorts, not two, and they do not all switch on at the same time. Cohort A gets smart reminders from week 2. Cohort B gets them from week 4. Cohort C never gets them.

Plot all three cohorts' retention across the same 6 weeks, and you can see the three lines move together early on, then peel apart at different points.

::widget chart-plotter {"data": [{"x":1,"y":42.9,"fill":"A"},{"x":2,"y":47.6,"fill":"A"},{"x":3,"y":52.0,"fill":"A"},{"x":4,"y":53.9,"fill":"A"},{"x":5,"y":56.1,"fill":"A"},{"x":6,"y":61.6,"fill":"A"},{"x":1,"y":40.9,"fill":"B"},{"x":2,"y":43.4,"fill":"B"},{"x":3,"y":44.4,"fill":"B"},{"x":4,"y":51.3,"fill":"B"},{"x":5,"y":53.2,"fill":"B"},{"x":6,"y":56.7,"fill":"B"},{"x":1,"y":41.9,"fill":"C"},{"x":2,"y":42.9,"fill":"C"},{"x":3,"y":46.5,"fill":"C"},{"x":4,"y":48.3,"fill":"C"},{"x":5,"y":47.4,"fill":"C"},{"x":6,"y":46.3,"fill":"C"}], "geoms": ["line","point"], "x": "week", "y": "retention"}

Cohort A's line bends upward right after week 2, climbing to 61.6% by week 6. Cohort B's line keeps pace with A at first, then bends upward on its own after week 4, reaching 56.7% by week 6. Cohort C, with no feature at all, drifts along on its own and lands at 46.3%.

This is what staggered adoption means: more than one treatment date, inside one dataset. Cohort A and cohort B are both treated groups, just starting from different weeks, and cohort C is the only cohort that never gets treated at all.

=== step === concept
## The two-way fixed effects regression

With only one treatment date, `lm(y ~ treat * post)` was enough. With three different adoption dates, you need a regression that can give every cohort its own starting level and every week its own shared bump, and still leave one number for the feature's effect. Let's build Loom's full panel in code and fit exactly that.

Build the 18-row panel first, then fit the model on it.

```r
# Build Loom's 18-row cohort-week panel and fit the two-way fixed effects model
set.seed(42)
d <- expand.grid(cohort = c("A", "B", "C"), week = 1:6)
start_week <- c(A = 2, B = 4, C = Inf)
d$start <- start_week[as.character(d$cohort)]
d$treat <- as.integer(d$week >= d$start)
weeks_on <- d$week - d$start + 1
d$true_effect <- ifelse(d$treat == 1, 2 + 2 * weeks_on, 0)
d$retention <- round(40 + 1.5 * d$week + d$true_effect + rnorm(nrow(d), sd = 1), 1)

fit <- lm(retention ~ factor(cohort) + factor(week) + treat, data = d)
coef(fit)["treat"]
#>    treat 
#> 5.572727 
```

`expand.grid()` builds the 18 rows, one for every cohort and week combination. `start_week` records when each cohort's feature switched on, with `Inf` for cohort C meaning it never does. `treat` is 1 for any cohort-week where the feature is already live. `true_effect` is the real lift the simulation hands each treated cohort-week, and 0 everywhere else. `retention` adds a shared climb of 1.5 points a week on top of a baseline of 40, plus that lift, plus a little random noise.

Now look at the model. `factor(cohort)` gives each cohort its own dummy, so A, B and C can each sit at a different baseline level. `factor(week)` gives each week its own dummy, so every week can share one common bump, whatever that bump is. Once both of those are in the model, `treat` is the one number left over: how much higher retention runs, on average, for a cohort-week where reminders are already switched on. That is what "two-way" means here: one fixed effect for cohort, one fixed effect for week, both soaking up everything that is not the feature's own effect. The coefficient comes out at about 5.57 points.

=== step === concept
## What the single treat coefficient assumes

`lm()` just handed back one number, 5.57, and applied it to every treated cohort-week at once: cohort A's second week with the feature, and its sixth week with the feature, alike. That single number is only exactly right if the feature's lift is the same constant amount everywhere it is switched on.

Is that true for Loom? The panel already answers it. `true_effect` was built as 2 plus 2 times the number of weeks a cohort has had the feature on, so the real lift is not constant. It starts small and grows the longer reminders have been live for that cohort.

Let's compute the real average of `true_effect`, across every cohort-week that actually has the feature on, and set it beside the regression's answer.

```r
# Compare the true average effect among treated cohort-weeks with the TWFE coefficient
mean(d$true_effect[d$treat == 1])
#> [1] 7.25
coef(fit)["treat"]
#>    treat 
#> 5.572727 
```

The true average lift, across every treated cohort-week, is 7.25 points. The regression's single coefficient came back at 5.57, just under a quarter below it. That gap is not noise. The regression is not simply reading off a smaller number by chance. Something about how it combines cohort A and cohort B's rows is pulling its one answer down.

=== step === quiz
## Quick check: what does the two-way fixed effects coefficient assume?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- One constant effect size, the same for every cohort in every week it has the feature switched on. ::ok Right. `factor(cohort)` and `factor(week)` already soak up each cohort's own baseline and the shared weekly climb. The one number left over, `treat`, only makes sense if the feature's real lift is the same everywhere it is switched on.
- That each cohort starts retention at a different baseline level. ::no
- That the three cohorts share no common weekly trend. ::no Neither of those is what `treat` is assuming. `factor(cohort)` already lets each cohort keep its own baseline, and `factor(week)` already lets every week share one common trend, whatever that trend turns out to be. The one thing left for `treat` to assume is that the feature's own lift is one constant number, everywhere it is switched on.

=== step === concept
## Which comparisons the treat coefficient blends together

`treat` in that regression is not one clean before-and-after comparison. It is built out of several smaller comparisons hiding inside the cohort and week fixed effects, and they do not all deserve equal weight.

Look back at weeks 2 and 3 in the panel. Cohort A already has the feature. Cohort B does not get it until week 4, so for these two weeks B is acting as a clean, still-untreated comparison for A. That is exactly the kind of comparison difference-in-differences needs.

By week 4, B also has the feature. Now the only cohort with no feature at all is C. But the regression does not simply swap over to comparing A against C for those weeks. Its fixed-effects terms still include cohort A's own week 4, 5 and 6 rows when they add up to the one `treat` coefficient, even though A has by then had the feature for a while.

=== step === concept
## Recovering the negative weight, by hand

Here is something almost nobody checks: the coefficient 5.57 is not one clean number straight out of a formula. Underneath, it is a weighted sum. Take every row's retention value, multiply each one by a weight, add them up, then divide by the weighted sum of `treat` itself. That is exactly what `lm()` computed to land on 5.57, even though it never prints the weights for you.

Those weights come from a real result called the Frisch-Waugh-Lovell theorem. It says the coefficient on any one variable in a regression, here `treat`, can always be recovered by first stripping out of `treat` everything the other variables, `factor(cohort)` and `factor(week)`, can already explain about it, and keeping only what is left over. That leftover is each row's weight.

In R, that stripping-out step is just another regression: regress `treat` itself on `factor(cohort)` and `factor(week)`, and keep the residuals.

```r
# Recover the regression weight on every row and print it for the treated ones
w <- resid(lm(treat ~ factor(cohort) + factor(week), data = d))
d$weight <- round(w, 4)
d[d$treat == 1, c("cohort", "week", "true_effect", "weight")]
#>    cohort week true_effect  weight
#> 4       A    2           4  0.2778
#> 7       A    3           6  0.2778
#> 10      A    4           8 -0.0556
#> 11      B    4           4  0.2778
#> 13      A    5          10 -0.0556
#> 14      B    5           6  0.2778
#> 16      A    6          12 -0.0556
#> 17      B    6           8  0.2778
```

Look at the sign, not just the size. Cohort A's weeks 2 and 3 get a weight of 0.2778, and so does every row of cohort B. Positive weight means that row gets added when the regression builds its one number. But cohort A's weeks 4, 5 and 6, once cohort B has also switched the feature on, get a weight of -0.0556. Negative. Those three rows get subtracted, not added, even though cohort A's own `true_effect` there, 8, 10 and 12 points, is the biggest it ever reaches.

=== step === concept
## What a negative weight costs you, and what to check for

Put the two columns you just printed side by side. Cohort A's weeks 4, 5 and 6 carry its largest `true_effect` values, 8, 10 and 12 points, its most mature weeks with the feature on. Those are exactly the three rows that just came back with a negative weight.

[KEY INSIGHT]
The regression is not ignoring cohort A's biggest gains. It is subtracting a slice of them. That is the real reason the two-way fixed effects coefficient, 5.57, lands below the 7.25-point true average: once a cohort is further along than its neighbour, some of that cohort's own strongest weeks end up on the wrong side of the sum.

So before trusting a plain two-way fixed effects coefficient like this one, check whether every unit in your data switched on at the same time. If they did not, the way Loom's three cohorts did not, reach for an estimator built for staggered timing instead of `lm()` with `factor()` terms. Two worth knowing by name: the one from [Callaway and Sant'Anna](https://arxiv.org/abs/1803.09015), and the one from [de Chaisemartin and D'Haultfoeuille](https://www.aeaweb.org/articles?id=10.1257/aer.20181169). Both are built so that an already-treated cohort's own data never gets handed a negative weight.

=== step === quiz
## Quick check: so why does the estimate come in low?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- Cohort A's own weeks 4, 5 and 6, its most mature and highest-lift weeks, get a negative weight in the regression's sum, so part of its biggest gains gets subtracted instead of added. ::ok Right. The two numbers you computed, 7.25 and 5.57, are not close by chance. Cohort A's three most mature weeks carry a weight of -0.0556 apiece, so the regression's one number is missing a slice of exactly the rows where the real lift is biggest.
- It is just noise from the random draw. A different seed would show the two numbers matching. ::no
- Cohort C's rows carry the negative weight, since it never gets the feature at all. ::no Neither of those explains the gap. Which rows get a negative weight is fixed by the design, the cohort and week fixed effects, not by the random noise, so a different seed would not erase it. And the negative weight you saw belonged to cohort A, which is treated. Cohort C never has the feature on at all, so it is not one of the treated rows the regression is weighing here.

=== step === tryit
## Your turn: change the adoption date, recheck the weights

`d` still holds Loom's cohort, week and treat columns. Suppose cohort B's feature had switched on a week later, in week 5 instead of week 4. Build a new start week for each cohort with that one change, rebuild `treat` from it, then residualize the new `treat` against the same two fixed effects and print the weight for every row that is now treated.

```r
# Move cohort B's start week to 5, rebuild treat, and recompute the
# weight on every row that is now treated.
# A few lines. Press Check when you have them.
```
::check {"regex": "resid[(]lm[(]treat", "gate": true, "difficulty": "intermediate", "ok": "Right: with B now starting at week 5 instead of 4, cohort A's week 4 goes back to being a clean comparison, since B is not yet treated there. Only A's weeks 5 and 6, its two most mature weeks under this new timeline, still carry a negative weight.", "no": "Build a new start week for each cohort with B moved to 5, rebuild treat from that, then call resid(lm(treat ~ factor(cohort) + factor(week))) again on the new treat column."}
::solution
```r
# Move cohort B's start week to 5 and recompute the weight on every treated row
start_week2 <- c(A = 2, B = 5, C = Inf)
treat2 <- as.integer(d$week >= start_week2[as.character(d$cohort)])
w2 <- resid(lm(treat2 ~ factor(d$cohort) + factor(d$week)))
data.frame(cohort = d$cohort, week = d$week, weight = round(w2, 4))[treat2 == 1, ]
#>    cohort week  weight
#> 4       A    2  0.2222
#> 7       A    3  0.2222
#> 10      A    4  0.2222
#> 13      A    5 -0.1111
#> 14      B    5  0.3889
#> 16      A    6 -0.1111
#> 17      B    6  0.3889
```

Move B's start date back a week, and A's week 4 goes back to being a clean, still-only-A-is-treated comparison, so its weight turns positive again. Only A's weeks 5 and 6, the two weeks it now shares with a newly treated B, still carry a negative weight. Change which weeks two cohorts' treatment overlaps, and you change exactly which rows get subtracted.

=== step === concept
## References

- [Difference-in-Differences with Variation in Treatment Timing](https://www.nber.org/papers/w25018) - Goodman-Bacon, A. (2021), Journal of Econometrics, 225(2), 254-277. The decomposition that shows a two-way fixed effects coefficient is a weighted average of simpler two-group comparisons, some of them carrying a negative weight.
- [Two-Way Fixed Effects Estimators with Heterogeneous Treatment Effects](https://www.aeaweb.org/articles?id=10.1257/aer.20181169) - de Chaisemartin, C. and D'Haultfoeuille, X. (2020), American Economic Review, 110(9), 2964-2996. The theorem behind the negative weights you recovered by hand in this lesson.
- [Difference-in-Differences with Multiple Time Periods](https://arxiv.org/abs/1803.09015) - Callaway, B. and Sant'Anna, P.H.C. (2021), Journal of Econometrics, 225(2), 200-230. An estimator built to average only honest group-time comparisons, never an already-treated cohort against another.
- [Estimating Dynamic Treatment Effects in Event Studies with Heterogeneous Treatment Effects](https://doi.org/10.1016/j.jeconom.2020.09.006) - Sun, L. and Abraham, S. (2021), Journal of Econometrics, 225(2), 175-199. Shows the same negative-weighting problem in the event-study version of this regression.
- [How Much Should We Trust Staggered Difference-in-Differences Estimates?](https://doi.org/10.1016/j.jfineco.2022.01.004) - Baker, A.C., Larcker, D.F. and Wang, C.C.Y. (2022), Journal of Financial Economics, 144(2), 370-395. Re-examines published finance studies and finds staggered two-way fixed effects estimates that do not hold up.

=== step === complete
## Quick recap

You started with the single-date regression, one `treat*post` interaction. Then Loom's rollout turned out to have three adoption dates instead of one, and two-way fixed effects, a dummy for every cohort and every week, turned out to be the natural way to stretch the same idea to cover it.

That stretch has a cost. The single `treat` coefficient only tells the truth if the feature's lift is one constant number everywhere, and Loom's own lift grows with exposure. You recovered the exact weight the regression places on every row and found cohort A's own most mature weeks carrying a negative one, which is why 5.57 understated the true 7.25-point average.

The next question worth asking is what happens when treatment is not a date a company switches on, but a threshold rule: a cutoff that sorts people into treatment and control by nothing more than which side of a line they land on.
