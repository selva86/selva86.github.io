---
title: "Long-Term Effects Lesson 4: Long-Term Holdouts"
catalog_blurb: "What a long-term holdout buys, what it costs, and when to stop it."
description: "Ridgeline Fitness holds back 2,000 of 40,000 signups for 26 weeks as the retention gap grows from 2.6 to 5.0 points, a direct read costing about $6,000."
keywords: "long-term holdout, holdback experiment, retention gap, treatment effect, A/B testing, opportunity cost, stopping rule, fixed cohort, foregone revenue, experiment duration"
post_type: "LESSON"
curriculum_id: "3.90.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "4"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Retention-Curves-and-Survival-Analysis.html"
course_prev: "Surrogate-Metrics-and-the-Surrogate-Index.html"
---

=== step === cover
## Long-Term Holdouts

Today let's understand how to measure the full, lasting effect of a change instead of judging it the moment the first numbers come in.

Ridgeline Fitness, a subscription fitness app with 2,000,000 paying members, redesigns its onboarding flow for new signups. In the rollout's first week, 40,000 people sign up. Ridgeline sends 38,000 of them straight into the new onboarding, and on purpose holds the other 2,000 back on the old onboarding: a holdout. Everyone who signs up after that first week also gets the new onboarding.

::widget process-flow {"steps":[{"title":"Split week-1 signups 95/5","sub":"38,000 of the 40,000 signups that week go to the new onboarding, 2,000 are held back on the old one"},{"title":"Roll out to everyone else","sub":"the new onboarding becomes the only flow for the other 38,000 signups and every signup after that first week"},{"title":"Measure the 2,000 against the rollout","sub":"compare the retention of both arms every few weeks, out to week 26"}]}

That is the whole design: split one week's signups 95/5, roll the new onboarding out to everyone else, and keep comparing the 2,000 held back against it.

Four weeks in, the holdout already shows something useful. Of the people on the new onboarding, 76% are still paying subscribers. Of the 2,000 held back on the old onboarding, 73.4% are.

That is a 2.6 point lift for the new onboarding, encouraging, but a change meant to last for years should not be judged on four weeks alone. So instead of declaring victory, Ridgeline keeps that 2,000-person holdout running for 26 weeks, checking in every few weeks to see whether the gap grows, shrinks, or just sits still.

=== step === concept
## Why a short-term test does not settle it

A 2.6 point lift after four weeks sounds like a clear win, so why not just ship the new onboarding and move on?

Here is the problem. A retention number measured early tells you almost nothing about whether it holds up later. Some of a four-week lift could come from people simply exploring a new flow because it is new, a boost that fades once the flow stops feeling new. Some of it could be the opposite: an onboarding that teaches better habits might take weeks to show up as extra retention, so a four-week number could understate what the change is really worth.

Ridgeline's onboarding is meant to run for years, not weeks. A decision that size needs to know what happens to the 2.6 point gap after week 4: does it keep growing, settle at roughly 2.6, or shrink back toward zero? A four-week test cannot answer that, because it stops before any of those three things has had time to happen.

That is exactly why Ridgeline keeps its 2,000-person holdout running well past week 4.

=== step === concept
## What a long-term holdout is
::prose-only the definition, grounded in the fixed numbers already given in the cover; no new visual needed

The fix for that gap in knowledge is simple to state: keep measuring for longer. But which users you keep measuring, and how fixed that group stays, matters just as much as how long.

A long-term holdout is a group of users kept on the old version of a product for months, not weeks, specifically so their outcome can be compared against everyone else's for as long as it takes to see the real, settled effect.

Ridgeline's holdout is exactly that 2,000-person group: the 2,000 signups held back out of that first week's 40,000, fixed in place for the full 26 weeks. It is not the same as an ordinary short-term test's control group. A short-term test's control group runs only as long as the test runs, usually a few weeks, and then both groups move on to whichever version won. A long-term holdout is deliberately kept running for months after the new version has already shipped to everyone else, purely to see what a short-term control group's few weeks could never show.

That difference shows up in who moves and who does not. Once that first week's signups are split into the 38,000 who get the new onboarding and the 2,000 who do not, the 2,000 stay fixed. Every signup after that first week, and every one of the original 38,000, is already on the new onboarding. Only the 2,000-person holdout keeps running the old one, for 26 weeks straight.

=== step === widget
## Reading the retention gap, arm by arm

Here is what that 26-week holdout actually measured: the share of each arm still paying at each check-in, the rollout arm, the 38,000 on the new onboarding, against the holdout arm, the 2,000 kept on the old one.

::widget chart-plotter {"data":[{"x":4,"y":76,"fill":"Rollout"},{"x":8,"y":70,"fill":"Rollout"},{"x":12,"y":66,"fill":"Rollout"},{"x":16,"y":63,"fill":"Rollout"},{"x":20,"y":61,"fill":"Rollout"},{"x":24,"y":60,"fill":"Rollout"},{"x":26,"y":60,"fill":"Rollout"},{"x":4,"y":73.4,"fill":"Holdout"},{"x":8,"y":66.3,"fill":"Holdout"},{"x":12,"y":61.7,"fill":"Holdout"},{"x":16,"y":58.3,"fill":"Holdout"},{"x":20,"y":56.0,"fill":"Holdout"},{"x":24,"y":55.0,"fill":"Holdout"},{"x":26,"y":55.0,"fill":"Holdout"}],"geoms":["point"],"x":"week","y":"retention pct","code":{"point":"ggplot(df, aes(x = week, y = retention_pct, color = arm)) +\n  geom_line() +\n  geom_point()"}}

At week 4, the rollout arm is at 76% retention and the holdout arm is at 73.4%, the same 2.6 point gap from before. By week 26, the rollout arm has settled at 60% and the holdout arm at 55%, a gap of 5.0 points. Both arms' retention falls over time, as it does for any subscription product, but the rollout arm falls a little less steeply. That small difference in slope is exactly what the new onboarding is worth.

The gap between the two curves, not either curve by itself, is the measured effect of the new onboarding on long-run retention.

=== step === quiz
## Quick check: what the gap is doing

Looking back at the two curves, how would you describe what happens to the gap between the rollout arm and the holdout arm as the weeks go on?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- It shrinks the whole way from week 4 to week 26, as the new onboarding's early lift fades out. ::no
- It grows for the first several checks, then levels off and stays close to 5.0 points from about week 20 on. ::ok Right. The gap opens at 2.6 points at week 4, climbs to 5.0 points by week 20, and from there holds flat through week 24 and week 26.
- It keeps growing every single week, all the way through week 26, with no sign of leveling off. ::no
- It stays at 2.6 points for the full 26 weeks, the same number the week 4 check showed. ::no Look at the two curves again. The gap at week 4 is 2.6 points, but it keeps widening through about week 20, where it reaches 5.0 points, and only then does it hold steady. A test that stopped at week 4 would have missed that it was still growing.

=== step === concept
## What a long-term holdout buys you

That 5.0 point gap at week 26 is not a guess. It is a direct measurement: Ridgeline watched 2,000 real members on the old onboarding and 38,000 real members on the new one for 26 weeks, and compared what actually happened to both groups. Nothing about it depends on assuming that a short, early signal predicts a long-run outcome.

That matters because the week 4 number, on its own, would have understated the real effect by almost half. The new onboarding's advantage did not fully show up until around week 20. Any shortcut that tries to skip the wait by projecting from an early signal risks building that shortcut on a number that had not finished moving yet.

This is the core of what a long-term holdout buys: a result you do not have to trust on faith or project from a short early read. You watch it happen, for as long as it takes to stop moving, and then you know.

=== step === concept
## What a long-term holdout costs

That direct measurement is not free. A long-term holdout costs Ridgeline in three separate ways.

The first cost is lost revenue from the holdout group itself. For 26 weeks, Ridgeline kept 2,000 members on an onboarding flow it already believed was worse. Every one of those members who churned because of that gap is revenue Ridgeline chose to give up, on purpose, in order to measure the effect properly.

Price that first cost using the numbers already on the page: the 2,000-member holdout, its settled 5.0 point gap at week 26, $10 of monthly revenue per member, and the roughly 6 months the holdout ran.

```r
# Price the holdout's foregone-revenue cost using the settled, week-26 gap
weeks <- c(4, 8, 12, 16, 20, 24, 26)
rollout_retention <- c(76, 70, 66, 63, 61, 60, 60)
holdout_retention <- c(73.4, 66.3, 61.7, 58.3, 56.0, 55.0, 55.0)
gap_pp <- rollout_retention - holdout_retention

holdout_n <- 2000
monthly_revenue <- 10
week26_gap <- gap_pp[length(gap_pp)]

opportunity_cost <- (week26_gap / 100) * holdout_n * monthly_revenue * 6
opportunity_cost
#> [1] 6000
```

5.0 percentage points of the 2,000-member holdout is 100 members: the number who, had they gotten the new onboarding instead, would likely still be paying. At $10 a month each over roughly 6 months, that is $6,000 in revenue Ridgeline did not collect, purely because it chose to measure rather than switch everyone over immediately.

The second cost is operational. Running two onboarding experiences at once, for 26 weeks, means two flows to maintain, two sets of support questions, and two things that can break instead of one.

The third cost is easy to miss: the holdout's size is fixed the moment the cohort forms. Ridgeline cannot decide at week 20 that it wants a bigger holdout to measure more precisely. The 2,000 people from that first week's signups are the only 2,000 there will ever be for this holdout. Running it longer buys more weeks of data on the same 2,000 people; it does not buy more people.

=== step === concept
## How long is long enough?

Given that every extra week of a holdout keeps costing Ridgeline money, the natural question is how long this holdout should actually run.

Here is the trade-off. Early on, each new check teaches you something real: the gap is still moving, so you still do not know its final size. But once the gap has found its size and stopped moving much, each extra week of holding teaches you almost nothing new, while the lost revenue and the two onboarding flows keep accruing at close to the same rate every week.

So the right time to stop is not a fixed number of weeks. It is the point where the gap stops changing by much from one check to the next. The rule this lesson uses: stop the holdout once the change in the gap between two consecutive checks falls under 0.1 percentage points, for two checks running. Requiring two checks in a row, rather than one, is what keeps a single quiet week from being mistaken for the gap actually settling.

=== step === widget
## Watching the gap flatten out

Apply that rule to Ridgeline's own numbers. Here is how much the gap changes from one check to the next, computed straight from the gap_pp values already on this page.

```r
# How much the gap changes from one check to the next, and which checks
# first satisfy the stopping rule
gap_change <- diff(gap_pp)
gap_change
#> [1] 1.1 0.6 0.4 0.3 0.0 0.0

weeks[-1][gap_change < 0.1]
#> [1] 24 26
```

That same gap, plotted week by week, shows the flattening directly.

::widget chart-plotter {"data":[{"x":4,"y":2.6},{"x":8,"y":3.7},{"x":12,"y":4.3},{"x":16,"y":4.7},{"x":20,"y":5.0},{"x":24,"y":5.0},{"x":26,"y":5.0}],"geoms":["line"],"x":"week","y":"gap in points","code":{"line":"ggplot(df, aes(x = week, y = gap_pp)) +\n  geom_line() +\n  geom_point()"}}

The change between week 4 and week 8 is 1.1 points, still moving a lot. By week 16 to week 20 it is down to 0.3. Then between week 20 and week 24 the change drops to 0.0, under the 0.1 threshold for the first time, and it stays at 0.0 from week 24 to week 26. Two checks running under 0.1, so the stopping rule is first satisfied at week 24, and week 26 confirms it.

That means Ridgeline's 26-week holdout was long enough, with a little room to spare. The last two weeks of it, week 24 to week 26, did not teach Ridgeline anything new about the size of the gap. They were a margin of safety, confirming that week 24's flat reading was not just a quiet week, rather than new information about the effect itself.

=== step === quiz
## Quick check: holdouts, costs and the stopping point

Here is a different team's holdout. They hold back 3,000 users and check the retention gap at weeks 4, 8, 12, 16 and 20: 1.0, 2.0, 2.7, 2.75 and 2.76 points.

Based on that trajectory, about when was the stopping rule first satisfied? And which cost does this statement describe: "The 3,000 held-back users keep missing out on whatever the new onboarding would have given them, for as long as the holdout keeps running"?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Week 8; the fixed-sample-size cost. ::no
- Week 16; the foregone-revenue cost. ::ok Right. The change in the gap is 1.0, 0.7, 0.05 and 0.01 at weeks 8, 12, 16 and 20. It first drops under 0.1 points between week 12 and week 16, and week 20 confirms it with another change under 0.1. And missing out on whatever the new onboarding would have given those 3,000 users, for as long as the holdout runs, is the foregone-revenue cost: it keeps climbing every extra week the holdout stays open.
- Week 16; the fixed-sample-size cost. ::no
- Week 20; the foregone-revenue cost. ::no Check the week-to-week changes again: 1.0, 0.7, 0.05 and 0.01 at weeks 8, 12, 16 and 20. The change first drops under 0.1 points between week 12 and week 16, not week 20, which only confirms it. And missing out on revenue for as long as a holdout runs, rather than the held-back group being a number that cannot grow no matter how long you wait, is the foregone-revenue cost, not the fixed-sample-size cost.

=== step === tryit
## Your turn: price a different holdout

Your turn. `weeks` still holds the same seven check-in points. Below are three new inputs: a smaller holdout, a higher monthly revenue per member, and its own measured gap trajectory.

```r
# A different holdout: smaller, worth more per member, and its own measured
# gap trajectory at the same seven check-ins as weeks
holdout_n_b <- 1500
monthly_revenue_b <- 12
gap_pp_b <- c(1.5, 2.6, 3.3, 3.5, 3.55, 3.6, 3.6)

# Using weeks, find the gap's week-to-week change and call it gap_change_b,
# the same way gap_change was computed.

# Find the first week where gap_change_b drops under 0.1 points, call it
# stopping_week_b, and print it.

# Then price the opportunity cost: this holdout's last, settled gap value
# divided by 100, times holdout_n_b, times monthly_revenue_b, times 6 months.
# Call it opportunity_cost_b and print it.

# Press Check when both print.
```
::check {"regex": "(?=[\\s\\S]*gap_change_b[\\s\\S]*<-[\\s\\S]*diff[(])(?=[\\s\\S]*stopping_week_b[\\s\\S]*<-)(?=[\\s\\S]*opportunity_cost_b[\\s\\S]*<-)(?=[\\s\\S]*monthly_revenue_b)", "gate": true, "difficulty": "intermediate", "ok": "Right: the gap's change drops under 0.1 points for the first time at week 20, confirmed at week 24, two checks earlier than the main example needed. And holding 1,500 members back at $12 a month, with a settled gap of 3.6 points, over 6 months comes to $3,888.", "no": "Compute gap_change_b <- diff(gap_pp_b), then find the first week where it drops under 0.1 with weeks[-1][gap_change_b < 0.1]. Price the cost the same way: (gap_pp_b[length(gap_pp_b)] / 100) * holdout_n_b * monthly_revenue_b * 6."}
::solution
```r
# Find the gap's week-to-week change, and the first week it drops under 0.1
gap_change_b <- diff(gap_pp_b)
gap_change_b
#> [1] 1.10 0.70 0.20 0.05 0.05 0.00

stopping_week_b <- weeks[-1][gap_change_b < 0.1][1]
stopping_week_b
#> [1] 20

# Price the settled gap against this holdout's own size and revenue
week26_gap_b <- gap_pp_b[length(gap_pp_b)]
opportunity_cost_b <- (week26_gap_b / 100) * holdout_n_b * monthly_revenue_b * 6
opportunity_cost_b
#> [1] 3888
```

=== step === concept
## References

- [Focusing on the Long-term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583) - Hohnhold, O'Brien and Tang (2015), KDD 2015. Google's own long-term holdbacks, measuring effects that a short-term metric would have missed.
- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. Covers holdback experiments directly, including their cost and when to run one.
- [Online Controlled Experiments and A/B Testing](https://doi.org/10.1007/978-1-4899-7687-1_891) - Kohavi and Longbotham (2017), Encyclopedia of Machine Learning and Data Mining, Springer. On short-run versus long-run measurement in controlled experiments.
- [Data-Driven Metric Development for Online Controlled Experiments: Seven Lessons Learned](https://doi.org/10.1145/2939672.2939700) - Deng and Shi (2016), KDD 2016. On why a short-run metric can misstate the long-run outcome a holdout is built to measure directly.

=== step === complete
## You can now run a long-term holdout

Three numbers decide whether a change needs a long-term holdout, and for how long to run one.

What the direct measurement is worth: Ridgeline's holdout showed the new onboarding's real, settled advantage is 5.0 points, almost double the 2.6 points a four-week test alone would have shown.

What holding costs: for Ridgeline, that was about $6,000 in foregone revenue from the 2,000 held-back members, plus the ongoing cost of running two onboarding flows at once, for every week the holdout stayed open.

And the week the gap stops moving: once the change in the gap between checks drops under 0.1 points for two checks running, as it did at week 24 here and was confirmed at week 26, further weeks buy a margin of safety rather than new information.

Weigh those three numbers against each other, and you can decide whether a given change is worth holding users back for, and how long to keep them held back once you do. Retention itself, tracked this way, week after week, is a curve worth reading closely over many months, not a single number you check once and file away.
