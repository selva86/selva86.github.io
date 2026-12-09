---
title: "Long-Term Effects Lesson 6: Cannibalisation"
catalog_blurb: "How to tell whether a new feature creates orders or just moves them."
description: "Packly's new 15-minute Express option draws 1,200 orders, but total orders barely move: most of that volume is Standard orders that just switched over."
keywords: "cannibalisation, incrementality, net lift, randomized holdout, A/B test, treatment effect, substitution rate, control group, experiment design, revenue lift"
post_type: "LESSON"
curriculum_id: "3.90.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "6"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Long-Term-Effects-Quiz.html"
course_prev: "Retention-Curves-and-Survival-Analysis.html"
---

=== step === cover
## Cannibalisation

Today let's understand cannibalisation: what it means when a new option draws customers away from one you already had, instead of bringing in anything new.

Packly is a grocery delivery app. It tests a new Express option, delivery in 15 minutes for a $3 premium, next to its usual 60-minute Standard delivery. Packly randomly assigns 10,000 customers to a treatment arm, where they can choose either Express or Standard. It assigns another 10,000 to a control arm, where Standard is the only choice.

Here is what each arm ordered.

::widget chart-plotter {"data":[{"x":"Standard","y":8660,"fill":"Treatment"},{"x":"Standard","y":9800,"fill":"Control"},{"x":"Express","y":1200,"fill":"Treatment"},{"x":"Total","y":9860,"fill":"Treatment"},{"x":"Total","y":9800,"fill":"Control"}],"geoms":["bar"],"x":"order type","y":"orders","code":{"bar":"ggplot(orders, aes(type, count, fill = arm)) +\n  geom_col(position = \"dodge\")"}}

Treatment's Express bar alone reaches 1,200 orders. But look at the Total bars on the right of the chart: treatment's sits barely above control's. The question worth answering is the gap between Express's count and the business's total.

=== step === concept
## What cannibalisation means, and what it is not

::prose-only defines cannibalisation and incrementality in words before any of Packly's own numbers return

**Cannibalisation** is what happens when a new option draws customers away from an option that already existed, instead of creating any order that would not otherwise have happened. The customer still buys, but through the new option instead of the old one, so the business ends up no better off than before the new option existed.

**Incrementality** is the opposite of cannibalisation. An order is incremental when it exists only because the new option exists: a customer who would not have ordered, or would have ordered somewhere else, orders because of the new option.

Packly's Express launch sits between these two extremes. Some of its 1,200 orders come from customers who switched from Standard: pure cannibalisation. Others come from customers who ordered only because Express existed: pure incrementality. You will work out how that 1,200 splits between the two.

=== step === concept
## The number that looks like a win: Express's own 1,200 orders

Treatment's 10,000 customers placed 9,860 orders in total: 1,200 through Express and 8,660 through Standard. Here is the treatment arm with each order type's share of that total.

::widget styled-table {"cols":["order type","count","share of total"],"rows":[["Express",1200,"12.2%"],["Standard",8660,"87.8%"],["Total",9860,"100%"]],"formats":{"count":"comma"},"title":"Treatment arm, in full","note":"10,000 customers were offered both Express and Standard; 1,200 of them chose Express."}

On its own, that 1,200 looks like 1,200 new orders Express brought in. But it is only Express's count, and it does not tell you whether those orders would have happened anyway, through Standard instead.

=== step === concept
## The number that answers it: total orders, treatment against control

Control's 10,000 customers have no Express option. Every one of their orders is Standard, so control's total is simple: 9,800 orders.

Treatment's total takes one more step, because its customers split across two options. Add treatment's 8,660 Standard orders to its 1,200 Express orders and you get a total of 9,860.

Here are those three numbers side by side.

::widget chart-plotter {"data":[{"x":"Treatment Standard","y":8660,"fill":"Treatment"},{"x":"Treatment Total","y":9860,"fill":"Treatment"},{"x":"Control Total","y":9800,"fill":"Control"}],"geoms":["bar"],"x":"group","y":"orders","code":{"bar":"ggplot(orders, aes(group, count, fill = arm)) +\n  geom_col()"}}

Treatment's total, 9,860, sits just above control's, 9,800. The difference, 9,860 minus 9,800, is 60. That 60, not Express's 1,200, is the **net lift**: how many more orders Packly's whole business took in because Express existed, compared with what Standard alone would have brought in.

A launch that adds 1,200 orders to one option while the business's total barely moves is not creating 1,200 orders. It is mostly moving orders that would have happened anyway, from one label to another.

=== step === tryit
## Where the 1,140 missing Standard orders went

Look at the Standard orders in each arm. Control's customers have no Express option, so control's 9,800 Standard orders are the baseline: how many Standard orders happen when nothing draws customers away from Standard. Treatment's Standard orders come to only 8,660, lower than control's, because some of those customers chose Express instead.

Work out how many Standard orders Express took.

```r
# Packly's Standard orders in each arm: control has no Express to draw
# from, treatment has both options on offer
control_standard   <- 9800
treatment_standard <- 8660

# control_standard is the baseline, with nothing drawing customers away
# from it. Subtract treatment_standard from it to get the count of orders
# that moved from Standard to Express, rather than being newly created.
# Press Check when it prints.
```
::check {"regex": "1140", "gate": true, "difficulty": "beginner", "ok": "Right: 1,140. Those orders carry the Express label now but would have been Standard orders if Express did not exist. Of the 1,200 Express orders, 1,140 are relabelled Standard orders, not new orders created by Express.", "no": "control_standard is the baseline, because control has no Express to pull orders away. Subtract treatment_standard from control_standard to find how many orders moved to Express instead."}
::solution
```r
# Orders that moved from Standard to Express, rather than being created
control_standard   <- 9800
treatment_standard <- 8660

control_standard - treatment_standard
#> [1] 1140
```

=== step === concept
## The cannibalisation rate: 95% moved, 5% created

1,140 of Express's 1,200 orders are Standard orders that moved. Divide the 1,140 by Express's 1,200 to get the **cannibalisation rate**: the share of a new option's orders that would have happened anyway, under the old option.

```r
# How much of Express's own 1,200 orders is really Standard orders that
# moved, rather than new orders created
moved             <- 9800 - 8660   # Standard orders that switched to Express
treatment_express <- 1200          # Express orders in the treatment arm

cannibalisation_rate <- moved / treatment_express
cannibalisation_rate
#> [1] 0.95
```

95% of Express's orders are not new. They are Standard orders now labeled Express. Only the remaining 5%, 60 orders, is new, and that 60 matches the net lift you found by comparing the two arms' totals.

=== step === concept
## Why a staged rollout can never show this

::prose-only reasons about the holdout using the comparison already built from the counts on the page; no new numbers

The comparison that found Packly's net lift needs a **randomized holdout**: a group of customers who never get Express, so there is a baseline to subtract from. Packly's control arm is that holdout. It stays Standard-only for the whole test, which makes its 9,800 orders a fair stand-in for what treatment's orders would have been without Express.

Now picture launching Express differently: give it to 10% of customers in week one, 30% in week two, 100% of customers by week four, the way a lot of real launches roll out gradually. That kind of rollout, called a **staged rollout**, never keeps a permanent group without access. Every customer gets Express eventually, so the group the comparison needs, customers who never had Express to switch to, shrinks and then disappears.

Once that group is gone, there is no baseline left to subtract. A staged rollout can tell you Express launched. It cannot tell you how much of Express's count is new, because control's total, the number it would need to subtract, is not held still anywhere.

=== step === concept
## Cannibalisation on one metric is not the whole story: revenue

Every number so far has counted orders. But Packly does not bank orders, it banks money, and Express and Standard do not earn the same money per order.

Standard earns Packly a margin, the profit kept after costs, of $1.20 per order. Express costs more to run because of the 15-minute delivery, but it also charges a $3 premium. With that premium counted in, Express's margin comes to $4.20 per order, $3 more than Standard's.

So the same 1,200 Express orders that looked almost entirely cannibalised by order count are each worth more. Work out what that margin difference does to each arm's total revenue.

```r
# Packly's revenue in each arm, once Standard and Express are priced
# differently: a $1.20 margin on Standard, a $4.20 margin on Express
margin_standard <- 1.20
margin_express  <- 4.20

treatment_revenue <- 1200 * margin_express + 8660 * margin_standard
control_revenue   <- 9800 * margin_standard
revenue_lift      <- treatment_revenue - control_revenue

treatment_revenue
control_revenue
revenue_lift
round(100 * revenue_lift / control_revenue, 1)
#> [1] 15432
#> [1] 11760
#> [1] 3672
#> [1] 31.2
```

Treatment's revenue, $15,432, beats control's $11,760 by $3,672, a lift of about 31%. That is a real result, not a rounding error, even though 95% of Express's orders are cannibalised Standard orders.

Order-level cannibalisation and revenue-level value are two different questions, and they can point in different directions. 95% of Express's orders are not new orders. But because each order that moves from Standard to Express earns $3 more, the move itself is worth something, even before you count the 5% that is new.

=== step === concept
## Pick the metric before you read the result

::prose-only restates the metric-first rule using numbers already on the page; no new computation

Packly's Express test produced two different verdicts from the same ten thousand customers in each arm: a 95% cannibalisation rate on orders and a 31% lift on revenue. Neither verdict is wrong. They answer two different questions, and which one matters depends on what Packly wants Express to do.

The same fix applies to any test like this one. Before the test runs, decide which metric answers the business question: orders, revenue, or something else. Then compare that metric across the whole treatment arm and the whole control arm, the way you compared control's 9,800 with treatment's 9,860, and control's $11,760 with treatment's $15,432.

Never read a feature's count in isolation. Express's 1,200 orders looked like a win standing alone, but only the comparison against a group that never had Express showed how much of that was real.

=== step === quiz
## Quick check: a second launch, the same mistake

A music streaming app runs a similar test. It adds an Instant Mix button to the player screen, offered only in its treatment arm. Instant Mix gets tapped 3,000 times. Treatment's total play-starts, counted across every way a song can start, come to 40,200. Control's total play-starts, with no Instant Mix button on screen, come to 40,150.

Which number shows how many play-starts Instant Mix added?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- 3,000, the number of times the Instant Mix button itself got tapped. ::no
- 40,200, treatment's total play-starts on their own. ::no Both of these put the answer in the wrong place. 3,000 only counts Instant Mix taps. It says nothing about how many of those taps replaced a play-start the listener would have made anyway. And 40,200 is the treatment total with nothing to compare it against. The number that answers the question is the gap between the totals of the two arms: 40,200 minus 40,150, which is 50.
- 50, the gap between treatment's total play-starts and control's total play-starts. ::ok Right. Neither 3,000 nor 40,200 says what Instant Mix added. The net lift is 40,200 minus 40,150, which is 50, the honest number next to the two misleading ones.

=== step === tryit
## Your turn: a different team's cannibalisation rate

A different team at Packly tests a Quick Reorder shortcut on the order history page, one tap to repeat a past order. Treatment, 10,000 customers offered Quick Reorder alongside every other way of ordering, places 9,920 orders in total: 800 through Quick Reorder and 9,120 through every other path. Control, 10,000 customers with no Quick Reorder option, places 9,900 orders in total.

Work out what share of Quick Reorder's 800 orders moved from other ways of ordering rather than being created.

```r
# A different team's test: a Quick Reorder shortcut added to checkout
treatment_total        <- 9920
treatment_quickreorder <- 800
treatment_other        <- treatment_total - treatment_quickreorder
control_total          <- 9900   # no Quick Reorder offered at all

moved <- control_total - treatment_other

# moved is how many of the "other" orders would have happened anyway, now
# counted as Quick Reorder instead. Divide it by Quick Reorder's own count
# to get the cannibalisation rate. Press Check when it prints.
```
::check {"regex": "0\\.975|97\\.5", "gate": true, "difficulty": "intermediate", "ok": "Right: 0.975. 97.5% of the 800 Quick Reorder orders would have happened anyway, somewhere else in the app. The net lift is only 9,920 minus 9,900, which is 20 orders, the small, honest number a 97.5% cannibalisation rate leaves behind.", "no": "control_total minus treatment_other gives the orders that moved, 780. Divide 780 by treatment_quickreorder to get the rate."}
::solution
```r
# Quick Reorder's cannibalisation rate: moved orders over its own count
treatment_total        <- 9920
treatment_quickreorder <- 800
treatment_other        <- treatment_total - treatment_quickreorder
control_total          <- 9900

moved <- control_total - treatment_other
moved / treatment_quickreorder
#> [1] 0.975
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, Tang, and Xu (2020), Cambridge University Press. Covers interaction effects between simultaneous experiments, including when one launch's volume draws from another's.
- [The Unfavorable Economics of Measuring the Returns to Advertising](https://doi.org/10.1093/qje/qjv023) - Lewis and Rao (2015), Quarterly Journal of Economics 130(4), 1941-1973. A caution that even a large randomized test can lack the power to pin down a true incremental effect.
- [Ghost Ads: Improving the Economics of Measuring Online Ad Effectiveness](https://doi.org/10.1509/jmr.15.0297) - Johnson, Lewis, and Nubbemeyer (2017), Journal of Marketing Research 54(6), 867-884. A holdout design built to isolate incremental volume from volume that would have happened anyway.
- [An Approach for Identifying Cannibalization within Product Line Extensions or Multi-Brand Strategies](https://doi.org/10.1016/0148-2963(94)90080-9) - Mason and Milne (1994), Journal of Business Research 31(2-3), 163-170. The cannibalisation rate as a measurable quantity, the same ratio computed from Packly's own order counts.

=== step === complete
## What you can do now

On its usage count, Packly's Express launch looked like 1,200 new orders. You compared treatment's total with control's total and found the real number: a net lift of 60 orders, a 95% cannibalisation rate, and still a 31% lift once revenue was the metric. To recap:

- A new option's usage count only tells you how much it was used, never how much the business grew.
- The number that answers how much the business grew is the total across the whole metric: treatment's full total against control's full total, never one option read alone.
- The **cannibalisation rate** turns that comparison into one number: the share of a new option's volume that would have happened anyway, under the option it replaces.
- That comparison only works with a permanent, randomized group that never gets the new option. A staged rollout, where everyone eventually gets it, erodes that group until there is no baseline left.
- Fix which metric answers the business question, orders, revenue, or something else, before the test runs. Different metrics on the same test can give different verdicts, the way orders and revenue did here.

Next time someone reports a launch's usage number as a win, ask for the number stakeholders need next to it: the same total, measured on the customers who never got to use the feature.
