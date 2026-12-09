---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "5"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Matching.html"
course_next: "Staggered-Adoption-and-Two-Way-Fixed-Effects.html"
curriculum_id: "3.80.5"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 5: Difference-in-Differences"
catalog_blurb: "Why comparing only one group, or only one period, gives the wrong effect."
description: "Vantree launches a feature in the UK but not Canada. See why comparing the two markets, or comparing UK before and after, both give the wrong effect size."
keywords: "difference-in-differences, DiD estimator, parallel trends assumption, treatment and control group, causal inference, panel data, natural experiment, regression interaction term, counterfactual, observational data"
mathjax: false
webr: true
---

=== step === cover
## Difference-in-Differences

Today let's work through difference-in-differences, the method for measuring what a feature did when only some of your customers got it.

Vantree is a SaaS tool that automates expense reports. It switched on a new feature, auto-categorization, for its customers in the UK on a fixed date. Its customers in Canada never got the feature, so Canada is the comparison market.

Both markets track reports submitted per active user per week. The table below shows that number for each market, four weeks before the UK's launch and four weeks after.

::widget styled-table {"cols": ["week", "UK_reports", "Canada_reports"], "rows": [[-4,3.7,3.3],[-3,3.9,3.5],[-2,4.1,3.7],[-1,4.3,3.9],[1,5.0,4.1],[2,5.4,4.3],[3,5.8,4.5],[4,6.2,4.7]], "title": "Vantree (UK) and Canada: weekly reports per active user"}

Week 0 is the launch week, which the table leaves out. Both columns climb. You need to find out how much of UK's climb is the feature and how much of it would have happened anyway.

=== step === concept
## Two ways to compare Vantree and Canada that both get it wrong

The obvious move is to subtract Canada's reports from UK's reports over the same weeks after launch.

Let's compute that and a second naive comparison beside it.

```r
# Compare Vantree's UK launch with Canada two different ways, both biased
UK_pre <- 4.0
UK_post <- 5.6
Canada_pre <- 3.6
Canada_post <- 4.4

naive_post_only <- UK_post - Canada_post
naive_before_after <- UK_post - UK_pre

c(UK_pre = UK_pre, UK_post = UK_post, Canada_pre = Canada_pre, Canada_post = Canada_post,
  naive_post_only = naive_post_only, naive_before_after = naive_before_after)
#>             UK_pre            UK_post         Canada_pre        Canada_post 
#>                4.0                5.6                3.6                4.4 
#>    naive_post_only naive_before_after 
#>                1.2                1.6 
```

`UK_pre` and `UK_post` are UK's average reports per user, before and after launch. `Canada_pre` and `Canada_post` are the same averages for Canada, which never got the feature.

The first naive comparison, `naive_post_only`, looks only at the period after launch: UK's 5.6 minus Canada's 4.4 is 1.2. But `naive_post_only` ignores that UK and Canada did not start at the same level. UK was already ahead before the feature existed, at 4.0 against Canada's 3.6. Part of that 1.2 gap was there before auto-categorization shipped.

The second naive comparison, `naive_before_after`, looks only at UK, before and after: 5.6 minus 4.0 is 1.6. But `naive_before_after` ignores Canada, whose reports rose too, from 3.6 to 4.4, with no new feature. Part of UK's 1.6 rise is a trend that both markets were already riding.

Each comparison throws away exactly the half of the data that would have corrected it.

=== step === concept
## The difference-in-differences estimate, by hand and by regression

The fix is to use all four numbers, not just two of them. Take UK's rise, 1.6, and subtract Canada's rise, 0.8. The result is a double difference: difference-in-differences, or DiD.

```r
# Compute the difference-in-differences estimate by hand
hand_did <- (UK_post - UK_pre) - (Canada_post - Canada_pre)
hand_did
#> [1] 0.8
```

0.8 is UK's 1.6 rise with Canada's 0.8 rise subtracted out. It is the part of UK's rise that Canada's rise cannot explain.

The same number falls out of a linear model. Arrange the four numbers into a table with two 0/1 columns: `treat` (1 for UK, 0 for Canada) and `post` (1 for the weeks after launch, 0 for before). Then fit `reports` against `treat * post`. The `*` tells `lm()` to include `treat` and `post` on their own, plus their interaction, written `treat:post`.

```r
# Arrange the same four numbers as a 2x2 table and fit the interaction model
vantree_2x2 <- data.frame(
  market  = c("Canada", "Canada", "UK", "UK"),
  treat   = c(0, 0, 1, 1),
  post    = c(0, 1, 0, 1),
  reports = c(Canada_pre, Canada_post, UK_pre, UK_post)
)

fit <- lm(reports ~ treat * post, data = vantree_2x2)
round(coef(fit), 2)
#> (Intercept)       treat        post  treat:post 
#>         3.6         0.4         0.8         0.8 
```

The table has four rows and the model has four coefficients, so nothing is left over to average out and the model reproduces the four numbers exactly. `(Intercept)` is Canada's pre-launch average, 3.6. `treat` is how far UK sat above Canada before launch, 0.4. `post` is how much both markets moved from before to after, Canada's rise of 0.8. And `treat:post`, the interaction between being UK and being after launch, is 0.8: the same number you got by hand.

`treat:post` is the term practitioners mean when they say "the DiD estimate" or "the DiD coefficient". It is the one number in that table that only UK, and only after launch, gets to claim.

=== step === widget
## Reading the gap on the trend lines

A trend-line chart makes the same number easier to see. Picture UK's line, starting at 4.0 and climbing to its real 5.6. Now picture a second, dashed line starting at the same 4.0, but climbing at Canada's rate instead: Canada rose by 0.8, so the dashed line would land at 4.0 + 0.8 = 4.8. That dashed line is the counterfactual: what UK's line would have done without the feature. The gap between it and UK's real 5.6 is 5.6 - 4.8 = 0.8, the same DiD estimate you computed twice.

The widget below draws that picture. It uses illustrative numbers rather than Vantree's, but the shape is identical: a treated group, a control group, two time periods, and a dashed counterfactual.

::widget did-parallel {}

Toggle to "Difference-in-differences" and look at the dashed line. The treated group starts at 18 and ends at 30. The control group starts at 20 and ends at 26, a rise of 6. The counterfactual is the dashed line: 18 + 6 = 24, where the treated group would have landed if it had risen at the control group's rate. The gap between the real 30 and the counterfactual 24 is the DiD estimate, 6.

Toggle back to "Naive (post only)" and the chart draws a different, wrong gap: 30 minus 26, which is only 4. That naive comparison ignores that the two groups started two points apart, treated below control, and those 2 points are exactly what it understates the effect by.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- 24, leaving a gap of 6 against the treated group's real value of 30. ::ok Right. The dashed counterfactual rises at the control group's rate, from 18 to 24, and the gap against the treated group's real 30 is the DiD estimate, 6.
- 30, leaving a gap of 0, since the treated group's own line is the counterfactual. ::no
- 18, leaving a gap of 12, crediting the whole rise from 18 to 30 to the treatment. ::no That reading ignores the dashed counterfactual's rise. The counterfactual does not sit still at 18. It moves to 24 at the control group's rate. Only the remaining gap, 30 minus 24, or 6, belongs to the treatment.

=== step === concept
## The parallel-trends assumption: a claim about a period nobody observes
::prose-only this step states the assumption in words; no new numbers or visual are needed

That dashed counterfactual line is correct only if one condition holds: without the feature, UK's reports would have risen at Canada's rate, 0.8, over those four weeks. This condition is the parallel-trends assumption. It says the treated group and the control group would have moved in parallel if the treatment had never happened.

That condition is not about anything in the table or the chart you have seen. It is a claim about a version of UK that never existed: UK without auto-categorization, during the exact four weeks when auto-categorization was live. Nobody can measure that UK, because the real UK had the feature the whole time.

That is why the parallel-trends assumption cannot be checked directly. You can check what happened before launch, when both markets had no feature. You cannot check what would have happened after launch, in a version of the world where UK still had no feature. The DiD estimate of 0.8 is Vantree's answer to "what did the feature do" only if that assumption holds.

=== step === widget
## Checking whether the pre-launch trends really ran parallel

You cannot check the assumption directly, because it is about the post-launch period. But you can check something related: did UK and Canada move in parallel before launch, when neither market had the feature? If they did, that is evidence, though not proof, that the assumption is reasonable.

Vantree's full weekly data, not just the four-week averages, makes this easier to see.

```r
# Build Vantree's full weekly data: both markets, four weeks before and after launch
vantree_weekly <- data.frame(
  week = c(-4, -3, -2, -1, 1, 2, 3, 4, -4, -3, -2, -1, 1, 2, 3, 4),
  reports = c(3.7, 3.9, 4.1, 4.3, 5.0, 5.4, 5.8, 6.2,
              3.3, 3.5, 3.7, 3.9, 4.1, 4.3, 4.5, 4.7),
  market = c(rep("UK", 8), rep("Canada", 8))
)

vantree_weekly[vantree_weekly$week < 0, ]
#>    week reports market
#> 1    -4     3.7     UK
#> 2    -3     3.9     UK
#> 3    -2     4.1     UK
#> 4    -1     4.3     UK
#> 9    -4     3.3 Canada
#> 10   -3     3.5 Canada
#> 11   -2     3.7 Canada
#> 12   -1     3.9 Canada
```

Both markets climb by 0.2 a week in the four weeks before launch. UK goes 3.7, 3.9, 4.1, 4.3. Canada goes 3.3, 3.5, 3.7, 3.9. The levels differ, but the slope is the same.

A chart makes that pattern even easier to read than the numbers alone.

::widget chart-plotter {"data": [{"x":-4,"y":3.7,"fill":"UK"},{"x":-3,"y":3.9,"fill":"UK"},{"x":-2,"y":4.1,"fill":"UK"},{"x":-1,"y":4.3,"fill":"UK"},{"x":-4,"y":3.3,"fill":"Canada"},{"x":-3,"y":3.5,"fill":"Canada"},{"x":-2,"y":3.7,"fill":"Canada"},{"x":-1,"y":3.9,"fill":"Canada"}], "geoms": ["line","point"], "x": "week", "y": "reports", "code": {"line": "ggplot(df, aes(week, reports, color = market, group = market)) +\n  geom_line() +\n  geom_point()", "point": "ggplot(df, aes(week, reports, color = market)) +\n  geom_point()"}}

Switch between the line and point view. Either way, UK's dots sit a constant distance above Canada's in every week, and both climb together. That constant gap and shared slope, in the one stretch of time you can observe, are the evidence that makes Vantree's dashed counterfactual line a reasonable one to draw.

=== step === concept
## A simulated case where the pre-trends line up perfectly and the answer is still wrong

Vantree's pre-trends matched, which is reassuring. But matching pre-trends is evidence for the parallel-trends assumption, not proof of it. A second, simulated company shows the problem: its pre-trends match perfectly for nine straight weeks, and the DiD estimate still comes out wrong.

Ferngate runs two markets, Market X and Market Y, and tracks weekly orders. For nine weeks, both markets post identical numbers, climbing from 10.0 to 14.0 in steps of 0.5. In week 10, Market X launches a feature. In the same week, a local payday-cycle shift also lifts Market X, a confound that has nothing to do with the feature.

```r
# Build Ferngate's weekly data: 9 weeks of identical trends, then week 10
library(ggplot2)

ferngate_weekly <- data.frame(
  week = rep(1:10, 2),
  orders = c(seq(10.0, 14.0, by = 0.5), 17.0,
             seq(10.0, 14.0, by = 0.5), 14.5),
  market = rep(c("Market X", "Market Y"), each = 10)
)

ggplot(ferngate_weekly, aes(week, orders, color = market, group = market)) +
  geom_line() +
  geom_point()
```

Every week up to week 9, the two lines sit exactly on top of each other. In week 10 they split: Market X jumps to 17.0, while Market Y continues on the same 0.5-a-week trend to 14.5.

```r
# Compute the week-10 DiD estimate from Ferngate's data
X_pre  <- ferngate_weekly$orders[ferngate_weekly$market == "Market X" & ferngate_weekly$week == 9]
X_post <- ferngate_weekly$orders[ferngate_weekly$market == "Market X" & ferngate_weekly$week == 10]
Y_pre  <- ferngate_weekly$orders[ferngate_weekly$market == "Market Y" & ferngate_weekly$week == 9]
Y_post <- ferngate_weekly$orders[ferngate_weekly$market == "Market Y" & ferngate_weekly$week == 10]

ferngate_did <- (X_post - X_pre) - (Y_post - Y_pre)
c(X_pre = X_pre, X_post = X_post, Y_pre = Y_pre, Y_post = Y_post, ferngate_did = ferngate_did)
#>        X_pre       X_post        Y_pre       Y_post ferngate_did 
#>         14.0         17.0         14.0         14.5          2.5 
```

The DiD estimate comes out to 2.5. But the true effect of Market X's feature, by construction, is 0. All of that 2.5 is the payday-cycle shift, not the feature. The matching pre-trends could not catch it, because the confound arrived in the one week where it could hide: the same week as the launch.

Nine weeks of perfectly matching pre-trends said nothing false. They said the two markets moved together before week 10. They never said, and could not say, what would happen to Market X in week 10 if nothing else changed.

=== step === quiz
## Quick check: what does the difference-in-differences estimate actually net out?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The treated group's trend minus whatever trend the control group would have produced on its own, so a confound that hits the treated group exactly when treatment starts can still slip through even if every earlier pre-trend matched. ::ok Right. DiD nets out a shared trend, nothing more. Ferngate's nine weeks of matching pre-trends were real evidence the two markets moved together, but they could not rule out something new happening to Market X alone in week 10, which is what the payday-cycle shift was.
- The treated group's entire before-and-after change, since the control group only exists to confirm that the treated group moved. ::no
- Proof that the treated group's post-period would have matched the control group's post-period, because their pre-periods already matched for nine weeks. ::no Matching pre-trends is evidence the two groups were moving together, not proof they would have kept moving together. Ferngate's pre-trends matched for nine weeks and the estimate was still off by 2.5, because the confound arrived in the one period that was never tested: the period after launch.

=== step === tryit
## Your turn: the one-week difference-in-differences estimate

`vantree_weekly` still holds all 16 of Vantree's weekly numbers. You do not need four weeks on each side to compute a DiD estimate, just one week before launch and one week after.

The week right before launch is week -1. The week right after is week 1. Pull out UK's and Canada's `reports` for those two weeks, then compute the same double difference you have used so far: UK's one-week change minus Canada's one-week change.

```r
# vantree_weekly holds all 16 weekly observations, market is "UK" or "Canada".
# Pull out the reports value for week -1 and week 1, for each market.
# Then compute (UK's change) minus (Canada's change).
# Two or three lines. Press Check when you have them.
```
::check {"regex": "0\\.5", "gate": true, "difficulty": "beginner", "ok": "Right: 0.5. Even a single week on each side of launch gives a DiD estimate, as long as both markets are measured over the same two weeks.", "no": "Filter vantree_weekly for week == -1 and week == 1, for each market, then compute (UK week 1 minus UK week -1) minus (Canada week 1 minus Canada week -1)."}
::solution
```r
# Pull out the UK and Canada values for week -1 and week 1
UK_w_minus1 <- vantree_weekly$reports[vantree_weekly$market == "UK" & vantree_weekly$week == -1]
UK_w1       <- vantree_weekly$reports[vantree_weekly$market == "UK" & vantree_weekly$week == 1]
Canada_w_minus1 <- vantree_weekly$reports[vantree_weekly$market == "Canada" & vantree_weekly$week == -1]
Canada_w1       <- vantree_weekly$reports[vantree_weekly$market == "Canada" & vantree_weekly$week == 1]

one_week_did <- (UK_w1 - UK_w_minus1) - (Canada_w1 - Canada_w_minus1)
one_week_did
#> [1] 0.5
```

The one-week estimate is smaller than the 0.8 you got from the full four-week averages, because one week of data is noisier than four. The four-week version is the more reliable number, but the one-week version shows the same logic works at any window, as long as both markets are measured over the identical stretch of time.

=== step === concept
## References

- [Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania](https://www.jstor.org/stable/2118030) - Card, D. and Krueger, A. (1994), American Economic Review, 84(4). The paper that made difference-in-differences famous, comparing fast-food employment across a state line after a minimum-wage change.
- [Mostly Harmless Econometrics: An Empiricist's Companion](https://press.princeton.edu/books/paperback/9780691120355/mostly-harmless-econometrics) - Angrist, J.D. and Pischke, J-S. (2009), Princeton University Press. Chapter 5 covers difference-in-differences and the parallel-trends logic behind it.
- [Causal Inference: The Mixtape, Difference-in-Differences chapter](https://mixtape.scunning.com/09-difference_in_differences) - Cunningham, S. A free, worked chapter on the method, with runnable code.
- [What's Trending in Difference-in-Differences? A Synthesis of the Recent Econometrics Literature](https://doi.org/10.1016/j.jeconom.2023.03.008) - Roth, J., Sant'Anna, P.H.C., Bilinski, A. and Poulos, J. (2023), Journal of Econometrics. A synthesis of why a matching pre-trend is evidence, not proof, of parallel trends.

=== step === complete
## What difference-in-differences buys you, and the one assumption behind it
::prose-only this step restates the lesson's results in words; no new numbers or visual are needed

Vantree's UK launch gave a naive post-only gap of 1.2 and a naive before-after rise of 1.6. Neither number was trustworthy. The 1.2 ignored that UK already led Canada before the feature existed, and the 1.6 ignored that Canada's numbers were climbing too, feature or not.

Difference-in-differences nets both of those out. Taking UK's rise and subtracting Canada's rise, 1.6 minus 0.8, gives 0.8: the part of UK's change that Canada's shared trend cannot explain. The same 0.8 came out of `lm(reports ~ treat * post)`, as the `treat:post` coefficient.

That 0.8 is the feature's effect only under the parallel-trends assumption: without the feature, UK would have moved at Canada's rate. You cannot observe that version of UK directly, which is why a matching pre-trend is useful evidence, but never proof. Ferngate showed how a matching pre-trend can still mislead, when something besides the feature hits the treated group in the same week treatment starts.

Vantree and Canada were compared around one shared launch date. Many real rollouts switch a feature on for different units at different times instead. A store chain opening one new location each month is one example. That staggered timing changes which comparisons difference-in-differences is allowed to make.
