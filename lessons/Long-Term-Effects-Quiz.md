---
title: "Long-Term Effects Lesson 7: Quiz"
catalog_blurb: "Six questions and two R exercises on one app, covering everything section 9 taught."
description: "Bramble's onboarding test, surrogate index, pricing holdout, retention curves and a cannibalising feature: six questions and two R exercises review section 9."
keywords: "long-term effects, novelty effect, primacy effect, surrogate index, long-term holdout, retention curve, hazard ratio, cannibalisation, net lift, product data science"
post_type: "LESSON"
curriculum_id: "3.90.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "7"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
lesson_kind: "quiz"
course_next: ""
course_prev: "Cannibalisation.html"
---

=== step === cover
## Quiz

Today let's put everything section 9 taught to work on one running app.

Bramble is a recipe and meal-planning subscription app. It ran an onboarding test, built a surrogate index, held back a pricing group, compared two subscription plans, and launched a new feature. Between them, those five moments carry all six of the traps a short-run read can fall into when the real question is a long-run one.

This quiz carries all six through Bramble, one skill at a time.

- Naming which of three reasons, novelty, pulled-forward activity, or a delayed compounding effect, explains a short-run number that misleads about a long-run effect.
- Reading a treatment-by-week interaction term's sign to tell a novelty effect from a primacy effect.
- Judging whether a surrogate index's estimate is at risk from its surrogacy condition or its comparability condition.
- Reading a long-term holdout's gap trajectory for its stopping point, and weighing what it buys against what it costs.
- Explaining why two retention curves sharing one checkpoint can still diverge later, from their hazard shapes, and reading what a hazard ratio does and does not claim.
- Separating a feature's own usage count from its net lift on the business and from its effect on revenue.

The last two steps are live R, where you compute a new cannibalisation rate and a new holdout's stopping point yourself.

=== step === quiz
## Short-term and long-term: naming the reason, predicting the direction

Bramble ran an onboarding test called QuickPlan on 3,000 new signups per arm, comparing it against the old onboarding flow. Over the weeks that followed, three numbers moved in three different ways.

| Signal | Early reading | Later reading |
|---|---|---|
| Daily recipe views, lift over control | 40% at week 1 | 8% at week 8 |
| Recipes cooked, lift over control | 30% at the week-2 rate | 2.8% over the full 12 weeks |
| 90-day retention gap over control | 0.4 points at week 2 | 8 points at day 90 |

Each of these is explained by a different one of three reasons a short-run number can mislead about a long-run effect. A novelty effect inflates an early number and fades as the novelty wears off. Pulling activity forward inflates an early number because it counts an action that would have happened anyway, just sooner than it otherwise would have. A delayed, compounding effect does the opposite: it starts small because the real effect takes time to build, and it keeps growing the longer you watch.

Which reading correctly matches all three rows to what actually caused each one?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The recipe-view lift falling from 40% to 8% is a novelty effect fading out. The cooked-recipe lift falling from 30% to 2.8% is activity pulled forward, early cooking that would have happened anyway, just sooner. The retention gap growing from 0.4 to 8 points is a delayed, compounding effect, a cooking habit that takes weeks to show up and then keeps building. ::ok Right. Each row points at a different direction and a different speed: recipe views fade fast, which is novelty; cooked recipes pull an early number up without adding anything new over 12 weeks, which is pulling activity forward; and retention keeps climbing because a real habit compounds the longer it runs.
- The week-8 recipe-view lift of 8% proves QuickPlan's real effect on recipe views went negative. ::no
- The 8-point retention gap by day 90 must be noise, since week 2 showed almost nothing. ::no
- The cooked-recipe lift's fall is the novelty effect, and the recipe-view lift's fall is activity pulled forward. ::no Three of these four either misread a shrinking positive lift as a negative one, dismiss a gap that is still growing as noise just because it started small, or swap which pattern belongs to which reason. An 8% lift is still a real, positive lift, just a smaller one than week 1's. A gap that keeps climbing, rather than settling, is not noise, it is a compounding effect still building. And matching reason to pattern comes from the shape each one traces over time, not from which one happened to be listed first.

=== step === quiz
## Novelty or primacy: reading the treatment-by-week interaction term

QuickPlan carries a second signal worth a closer look: its setup-completion rate, the share of signups who finish setting up their account. In week 1, QuickPlan's setup-completion rate sits 3.5 points below the old flow's. By week 8, it sits 9.0 points above it.

That is a 12.5-point swing, worsening then reversing. Read by eye, week 1 alone would say QuickPlan hurts setup completion. Week 8 alone would say the opposite. Neither reading, by itself, says whether the gap is actually growing or shrinking over time, which is exactly the question that decides whether this is novelty wearing off or primacy building up.

Fitting a model settles it properly: `rate ~ trt * week`, where `trt` marks which arm a signup is in and `week` is the week number. The term to look at is `trt:week`, the interaction. It measures how much extra the treatment's effect itself changes with every additional week, over and above whatever pattern both arms share.

Fitting that model on QuickPlan's setup-completion data returns a `trt:week` coefficient of about +0.018, positive and far from zero. Since `rate` is stored as a share rather than a percentage, that works out to about 1.8 percentage points of extra gap opening up every week, which lines up with the raw numbers: a swing from 3.5 points behind to 9.0 points ahead, spread over the 7 weeks between week 1 and week 8, is about 1.8 points of growth a week.

A positive, far-from-zero `trt:week` coefficient is what a primacy effect looks like: the gap keeps growing week over week, as users get more familiar with QuickPlan and its real advantage comes through. A novelty effect would show the opposite sign instead, a gap that shrinks week over week as initial curiosity wears off.

Which conclusion does that positive `trt:week` coefficient actually support?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- The positive, significant `trt:week` term is proof of a novelty effect: setup completion looked worse at first because of unfamiliarity with the new flow. ::no
- The positive, significant `trt:week` term confirms a primacy effect: the gap between QuickPlan and the old flow keeps growing week over week, the opposite of a novelty effect fading out. ::ok Right. A novelty effect would shrink the gap over time, showing up as a negative `trt:week` coefficient. Here the coefficient is positive, meaning the gap keeps widening the longer the test runs, which is what a primacy effect, an early disadvantage that fades as people get used to something new, looks like.
- Since week 1 alone showed QuickPlan converting worse than the old flow, QuickPlan should be judged a failure, without needing the interaction term at all. ::no
- A `trt:week` coefficient this far from zero means the treatment has no real effect on setup completion. ::no Three of these four either reach for the wrong sign's explanation, trust a single week's reading over the trend the whole test actually shows, or mistake a coefficient far from zero for no effect at all. The sign of `trt:week` is what tells novelty apart from primacy, positive here means growing, not shrinking, and a coefficient this far from zero is exactly what a real, changing effect looks like, not the absence of one.

=== step === quiz
## The surrogate index: which condition is actually at risk

A surrogate index predicts a long-run outcome from a short-run signal it can measure right away. Bramble built one called Chef's Table: trained on 350 long-tenured subscribers, it uses how many recipes each one cooked in their first 30 days to estimate how much revenue a brand-new signup will eventually bring in.

For an index like that to give an honest answer, two separate conditions both have to hold.

- The surrogacy condition: the treatment's entire effect on the real, long-run outcome has to flow through the signal the index actually uses. If a feature moves revenue through some channel the index never looks at, the index misses that part of the effect, no matter how well it was built from the signal it does use.
- The comparability condition: the relationship the index learned, between its short-run signal and the long-run outcome, has to hold for the same kind of population the index now predicts for. An index can learn an accurate relationship on the group it was trained on and still break down on a different group.

Chef's Table, built on just the 30-day cooked-recipes signal, estimates a $29 effect on a live, 1,800-user free-trial experiment. The true effect, measured directly, is $42. Add a second signal, 30-day friend-shares, and the combined index narrows its estimate to $38, closer to $42 but still $4 short.

Here is the detail that matters: the 350 historical users Chef's Table was trained on are all long-tenured subscribers. The 1,800-user experiment it is now predicting for is brand-new free-trial signups, a different population entirely.

Which condition is still at risk, even after Chef's Table adds the friend-shares signal?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- The combined index's estimate of $38 proves the surrogacy condition now holds completely. ::no
- Nothing further needs checking, now that a second signal has been added. ::no
- The comparability condition. Chef's Table was trained on long-tenured subscribers, but it is now predicting for brand-new free-trial signups, a different population, so the relationship it learned may not transfer even with two signals instead of one. ::ok Right. Adding the friend-shares signal narrowed the gap from $29 to $38, which is evidence the surrogacy condition was part of the original problem, a missed channel the single-signal index could not see. But the index was built on long-tenured subscribers and is now scoring free-trial signups. That mismatch is a comparability problem, and no number of added signals fixes it, since it is about who the index was trained on, not what it measures.
- The surrogacy condition, and no combination of signals could ever fix it. ::no Three of these four either call $38 proof the job is done, skip checking anything further, or treat surrogacy as unfixable when combining signals is exactly what narrowed the gap. The $4 still remaining after adding a second signal points at the other condition: Chef's Table was trained on long-tenured subscribers and is now scoring brand-new free-trial signups, and that population mismatch is a comparability problem no added signal touches.

=== step === quiz
## What a long-term holdout buys, costs, and when to stop it

Bramble also ran a pricing holdout: 1,500 of 25,000 signups were held back from a price change for up to 24 weeks, so their retention could be compared against the 23,500 who got the new price. Here is the retention gap between the two groups at each checkpoint.

| Week | Retention gap (points) | Change from the prior check |
|---|---|---|
| 4 | 1.0 | - |
| 8 | 2.3 | 1.3 |
| 12 | 3.6 | 1.3 |
| 16 | 3.95 | 0.35 |
| 20 | 4.0 | 0.05 |
| 24 | 4.02 | 0.02 |

A holdout like this has a stopping rule: once the change in the gap between two checks in a row falls under 0.1 percentage points, the gap has settled, and holding the group back any longer adds cost without adding information. Here, the change first drops under 0.1 between weeks 16 and 20 (0.05), and the next check, at week 24, confirms it (0.02). So the stopping rule is satisfied at week 20: once week 24 confirms the gap has settled, Bramble can say, looking back, that week 20 was already far enough.

Holding back 1,500 signups has a real cost. At $8 a month per member, and a gap that took roughly 5 months to settle, the 4.0-point gap works out to 1,500 members times 0.04 times $8 times 5, about $2,400 in revenue Bramble gave up by not giving those 1,500 signups the new price sooner.

Which reads this holdout correctly?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The stopping rule is satisfied at week 24, the first checkpoint where the gap is fully confirmed as settled. ::no
- The stopping rule is satisfied at week 20, since the change from week 16 dropped under 0.1 points there and week 24 confirms it was not a fluke; the $2,400 figure is the foregone revenue from holding 1,500 signups back from the new price for roughly 5 months. ::ok Right. The gap's week-to-week change first drops under 0.1 points between weeks 16 and 20, and the next check, week 24, confirms it, so looking back, week 20 was already far enough to call the gap settled. The $2,400 is what those 1,500 held-back signups cost Bramble in revenue it did not collect, not a cost of running any extra systems.
- The $2,400 figure is the operational cost of running two pricing flows at once, not foregone revenue. ::no
- Since the gap is still inching up at week 24, the holdout should keep running well past that point. ::no Three of these four either push the stopping point out to the last checkpoint instead of the one the rule actually satisfies, mislabel the $2,400 as an operational cost rather than revenue never collected, or treat a change of 0.02 points, comfortably under the 0.1-point bar, as a reason to keep going. Once two checks in a row land under 0.1 points, the gap has settled, and the stopping point is the earlier of those two checks, week 20 here, not the later one.

=== step === widget

## Reading two retention curves that share one checkpoint

Bramble runs two subscription plans, Basic and Plus. Both retain exactly 72% of subscribers at day 30, the identical number, so a quick look at that one checkpoint would call the two plans the same.

They are not. Basic's hazard, the week-to-week chance that a subscriber who has made it this far cancels, starts out high and then flattens out close to 0% by about day 45: almost everyone still subscribed by then stays subscribed. Basic ends at 64% retention by day 90.

Plus's hazard never flattens. It holds near a constant 7.5% a week, so every week it loses the same share of whoever is left, all the way out to day 90, where it ends at 40%, a 24-point gap hidden entirely behind the identical day-30 number both plans started from.

The widget below runs the calculation behind both curves, a Kaplan-Meier curve, on a different cohort first, a clinical trial comparing a standard treatment against a new drug, so the shape is clear before coming back to Bramble.

::widget km-curve {}

Toggle between the two arms. Each curve drops at every event, a death in this trial, and carries a small vertical tick at every censored patient, someone still alive and under observation when the trial ended. The standard treatment's curve crosses 50% survival at about 6 months. The new drug's curve crosses 50% at about 13.5 months, more than twice as long.

Map this back onto Basic and Plus. The arm with the later median is playing Basic's role here: a hazard that flattens out keeps more members for longer, the same way Basic's flattening hazard keeps it ahead of Plus by day 90, even though both plans looked identical at day 30.

=== step === quiz

## Do Basic and Plus have to match at day 90?

Do Basic and Plus have to end up at the same day-90 retention, since they matched at day 30?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Yes. Matching exactly at day 30 means the two plans have to match at every later checkpoint too. ::no
- No. Basic's hazard flattens out close to 0% by about day 45, while Plus's stays near a constant 7.5% a week with no flattening. Basic ends at 64% retention by day 90 against Plus's 40%, a 24-point gap the shared day-30 number never showed. ::ok Right. Two curves can sit on top of each other at one checkpoint and still carry completely different hazards underneath. Basic keeps almost everyone it still has past day 45, while Plus keeps losing a steady share all the way to day 90. The day-30 number alone cannot tell you that; only the hazard's shape can.
- A censoring tick on the widget marks a cancellation, so the curve with more ticks has lost more members. ::no
- Plus must end up with the higher day-90 retention, since its hazard never spikes the way Basic's does early on. ::no Three of these four either assume one shared checkpoint locks in every later one, misread a censoring tick as a cancellation instead of a member still subscribed when observation ended, or assume a hazard that never spikes must end up ahead. A censoring tick marks the opposite of a cancellation, someone still there when the clock ran out, and Basic's early, high hazard is exactly what makes it end up ahead, because that hazard drops away to almost nothing afterward while Plus's keeps taking its steady cut every week.

=== step === widget

## What a hazard ratio does and does not tell you

Basic and Plus diverged because each plan's own hazard changed shape over time. There is a separate, different kind of comparison in survival analysis: two groups whose hazards differ from each other by one constant ratio, called the hazard ratio, at every single point in time, rather than each one changing shape on its own.

The widget below shows what a constant hazard ratio actually does to a curve. The dashed line is a baseline group's survival curve. The solid line is that same baseline raised to a power: S1(t) equals S0(t) to the power of HR, where HR is the hazard ratio you set below.

::widget hazard-ratio {}

At HR = 2, the default, the solid group's hazard is twice the baseline's at every point in time, so its curve falls faster: the baseline's median survival is about 20, and the scaled group's is about 10, half as long. Notice the two curves never cross, for any HR you choose. That is what a constant hazard ratio means: one group's risk is always some fixed multiple of the other's, at every point in time, not just near the start or the end.

Now bring in a new pair, Plan C and Plan D, both retaining 65% of subscribers at day 30. Plan C's hazard falls to near 0% after about day 40. Plan D's holds near a constant 7% a week, with no flattening.

=== step === quiz

## Plan C against Plan D

Which plan ends with the higher day-90 retention, and what would a hazard ratio of 2 for Plan D against Plan C actually mean?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- Plan C ends with the higher day-90 retention, since its hazard falls toward 0% after day 40 and keeps almost everyone it has left from there, while Plan D's hazard keeps taking a steady 7% a week all the way to day 90. A hazard ratio of 2 for Plan D against Plan C would mean Plan D's hazard is twice Plan C's at every point in time, not only at day 90, which is also why two curves related by one constant hazard ratio never cross. ::ok Right. Plan C's hazard shape, high early then dropping to near 0%, is what lets it end up ahead by day 90, the same reasoning that separated Basic from Plus. And a hazard ratio describes the whole relationship between two curves at every point in time, twice the hazard throughout, not a comparison of one single checkpoint.
- Plan D must have the higher day-90 retention, since a constant hazard always beats a hazard that is falling. ::no
- Plan C has the higher day-90 retention, but a hazard ratio of 2 for Plan D against Plan C would only describe the two plans' day-90 numbers, not the whole curve. ::no
- Since Plan C and Plan D's hazards are not related by one constant ratio, nothing can be said about which plan ends with the higher retention. ::no Three of these four either assume a constant hazard always wins out over a falling one, shrink a hazard ratio down to a single checkpoint instead of the whole curve, or claim that two curves need a constant ratio between them before anything can be said about which ends higher. Plan C's hazard falling toward 0% after day 40 is what lets it keep most of what it has left, the same shape that let Basic end ahead of Plus, and that comparison needs no hazard ratio at all, since it is about how each plan's own hazard changes, not a fixed multiple between the two.

=== step === quiz
## Net lift, cannibalisation rate, or revenue: picking the right number

Bramble launched a 15-Minute Dinners filter, letting subscribers filter recipes down to ones that take 15 minutes or less. It tested the filter on an 8,000-user treatment arm against an 8,000-user control arm that never saw the filter.

In the treatment arm, 1,000 views went through the new filter, and another 7,900 went through the rest of the app as usual, 8,900 views in total. In the control arm, with no filter to draw views away, all 8,850 views went through the rest of the app as usual.

Three different numbers answer three different questions here, and they are easy to mix up.

- The filter's own count, 1,000, simply says how many views went through it. It says nothing about whether those views are new.
- The net lift, the difference between the two arms' totals, 8,900 minus 8,850, is 50. That is how much the filter actually added across the whole arm, once you account for views it pulled away from the rest of the app rather than created.

The cannibalisation rate says how much of the filter's own count was pulled away rather than created. Control's 8,850 views, with no filter competing for attention, are what treatment's non-filter views would have been without the filter. Treatment's non-filter views came in at 7,900, so 8,850 minus 7,900, 950 views, moved onto the filter rather than disappearing. That is 950 out of the filter's own 1,000 views, a 95% cannibalisation rate.

Revenue is a separate question again. A fast-filter view earns $0.20 in margin; any other view earns $0.05. Treatment's revenue is 1,000 times $0.20 plus 7,900 times $0.05, $595.

Control's revenue is 8,850 times $0.05, $442.50. Treatment beats control by $152.50, a 34.5% lift, even though 95% of the filter's own volume was simply moved.

Which of these numbers actually answers which question?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The filter's own count, 1,000, is the number it actually added to the business, since that is how many fast-filter views it drew. ::no
- The filter's own count, 1,000, just says how many views went through it. The net lift, 50, is what it actually added across the whole arm. The revenue lift, $152.50, is a third question again, how much more money came in, which the 95% cannibalisation rate does not rule out, since the filter's higher margin per view still mattered even though most of its volume moved rather than was created. ::ok Right. Three different numbers, three different questions. 1,000 views went through the filter, but only 50 of those represent anything new to the business. And even with 95% of the filter's volume moved from elsewhere, its $0.20 margin against $0.05 elsewhere was enough to lift revenue by $152.50, because cannibalisation describes volume, not revenue.
- A 95% cannibalisation rate on its own rules out any genuine revenue lift, since almost all of the filter's volume is just moved from elsewhere. ::no
- Since the net lift is only 50, the $152.50 revenue lift must be a mistake somewhere in the numbers. ::no Three of these four either mistake the filter's own count for what it added, treat a high cannibalisation rate as proof revenue could not have risen, or assume a small net lift in volume rules out a larger lift in revenue. Cannibalisation measures volume moved, not money. A filter can move almost all of its own volume from elsewhere and still lift revenue, if what it moved customers onto earns more than what they were doing before.

=== step === concept
## Computing a cannibalisation rate for a new feature in R

Let's compute a cannibalisation rate directly, the same way the 15-Minute Dinners filter's numbers worked out, but on a different Bramble feature this time: a Pantry Staples shortcut that adds a user's usual grocery staples to their cart in one tap.

Bramble tested it on 5,000 treatment users and 5,000 control users. Treatment logged 5,450 total add-to-cart actions: 500 through the new shortcut, and 4,950 through the regular add-to-cart flow. Control, with no shortcut to use, logged 5,400 total actions, all of them through the regular flow.

```r
# Compute Pantry Staples' net lift, moved orders, and cannibalisation rate
treatment_shortcut <- 500
treatment_regular  <- 4950
treatment_total    <- treatment_shortcut + treatment_regular

control_regular <- 5400
control_total   <- control_regular

net_lift             <- treatment_total - control_total
moved_orders         <- control_regular - treatment_regular
cannibalisation_rate <- round(moved_orders / treatment_shortcut * 100, 1)

data.frame(net_lift, moved_orders, cannibalisation_rate)
#>   net_lift moved_orders cannibalisation_rate
#> 1       50          450                   90
```

`net_lift` is 50: the whole treatment arm logged 50 more actions than control did, once everything is counted. `moved_orders` is 450: control's regular flow, with no shortcut competing for attention, would have logged 450 more regular actions than treatment's regular flow actually did, and that difference is what moved onto the shortcut. `cannibalisation_rate` is 90: of the shortcut's own 500 actions, 450 were moved rather than new, a 90% cannibalisation rate.

Notice that the shortcut's own count, 500, minus the moved actions, 450, lands exactly on the net lift, 50. That is not a coincidence: whatever the new option's own count does not explain away as moved volume is exactly what the net lift ends up being.

=== step === concept
## Pricing a new holdout's stopping point in R

Let's run the same stopping-rule check on a second Bramble pricing holdout, this one holding back 2,000 of 30,000 signups for up to 20 weeks.

```r
# Compute the second holdout's week-to-week gap change, its stopping week, and its cost
weeks <- c(4, 8, 12, 16, 20)
gap   <- c(0.8, 1.6, 2.1, 2.15, 2.16)
gap_change <- c(NA, diff(gap))

holdout_table <- data.frame(weeks, gap, gap_change = round(gap_change, 2))
holdout_table
#>   weeks  gap gap_change
#> 1     4 0.80         NA
#> 2     8 1.60       0.80
#> 3    12 2.10       0.50
#> 4    16 2.15       0.05
#> 5    20 2.16       0.01

members_held_back <- 2000
monthly_price <- 9
duration_months <- 4
settled_gap <- gap[length(gap)]

foregone_revenue <- round(settled_gap / 100 * members_held_back * monthly_price * duration_months, 0)
foregone_revenue
#> [1] 1555
```

`gap_change` is the column to watch. It runs 0.80, 0.50, 0.05, 0.01, dropping under 0.1 points for the first time at week 16, then staying under 0.1 at week 20 too. So the stopping rule is satisfied at week 16: once week 20 confirms the gap has settled, Bramble can say, looking back, that week 16 was already far enough.

`settled_gap` takes the last recorded value, 2.16 points. At $9 a month per member and roughly 4 months for the gap to settle, holding back 2,000 signups cost Bramble about $1,555 in revenue it did not collect from them.

=== step === complete
## Section complete

This quiz reviewed six techniques through one running app, Bramble, from its QuickPlan onboarding test to its 15-Minute Dinners filter. Each question traced a different piece of what a short-run number can get wrong about a long-run effect: naming novelty, pulled-forward activity, or a delayed compounding effect, and reading a treatment-by-week interaction term to tell novelty from primacy; judging a surrogate index against its surrogacy condition and its comparability condition; reading a long-term holdout's gap trajectory for its stopping point and its cost; explaining why two retention curves sharing one checkpoint can still diverge from their hazard shapes, and what a hazard ratio does and does not claim; and separating a feature's own usage count from its net lift and its effect on revenue.

Section 10 picks up from here, on reading an effect size and telling a statistically significant result apart from one that is big enough to actually matter.
