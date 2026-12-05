---
title: "Long-Term Effects Lesson 5: Retention Curves and Survival Analysis"
catalog_blurb: "Why identical day-30 retention numbers can hide a 28-point gap by day 90."
description: "Ridgeline's Monthly and Annual plans show 70 percent retention at day 30, but Monthly's hazard flattens and Annual's keeps falling, 28 points apart by day 90."
keywords: "survival analysis, retention curve, Kaplan-Meier estimator, censoring, hazard function, hazard ratio, subscription retention, churn, survival function, log-rank test"
post_type: "LESSON"
curriculum_id: "3.90.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "5"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Cannibalisation.html"
course_prev: "Long-Term-Holdouts.html"
---

=== step === cover
## Retention Curves and Survival Analysis

Today let's understand what a retention curve really is, and why one retention percentage never tells the whole story.

Ridgeline Fitness, a subscription fitness app, sells two plans: Monthly and Annual. Both report 70 percent retention at day 30, meaning 70 percent of the people who joined 30 days ago are still subscribed today. On that one number, the two plans look identical.

But a retention percentage is only one point on a curve, not the whole curve. There are three things to watch to see why that matters.

::widget process-flow {"steps":[{"title":"Watch each member from day 0","sub":"a cohort of Monthly or Annual subscribers, tracked from the day each one joined"},{"title":"Track cancellation as the one event","sub":"the moment a member cancels is the event that matters; every other day is just time passing"},{"title":"See where one checkpoint breaks down","sub":"Monthly and Annual both show 70 percent retention at day 30, yet that single number cannot tell the two plans apart"}]}

Those three steps are the whole shape of what follows: watch, count the one event that matters, and see why one checkpoint is not enough.

=== step === concept
## Retention is a survival curve

Retention, the way most product teams report it, is a single percentage: 70 percent of new members are still subscribed at day 30. But that number is really one point on something bigger, called the survival function.

S(t) is the fraction of an original cohort still subscribed t days after joining. At day 0, every member is still subscribed, so S(0) is 100 percent. From there S(t) only ever falls or stays flat; a member who already cancelled cannot un-cancel, so the curve never climbs back up.

To see how S(t) is actually built, follow one real cohort: 20 people who joined Ridgeline's Monthly plan on the same day, day 0. Ridgeline then watches them for 90 days and records one thing for each member: the day they cancel, if they cancel at all. Press Run.

```r
# Build the 20-member Monthly cohort: cancellation day, or day 90 if still subscribed
monthly_time <- c(7, 7, 14, 14, 21, 28, 42, 56, rep(90, 12))
monthly_status <- c(rep(1, 8), rep(0, 12))

cat("cohort size:", length(monthly_time), "\n")
cat("cancellations (events):", sum(monthly_status == 1), "\n")
cat("still subscribed at day 90:", sum(monthly_status == 0), "\n")
#> cohort size: 20 
#> cancellations (events): 8 
#> still subscribed at day 90: 12 
```

monthly_time holds, for each of the 20 members, either the day they cancelled or day 90, the last day Ridgeline looked. monthly_status marks which one happened: 1 for a cancellation, 0 for a member who was still subscribed when the watch ended. Eight of the 20 members cancelled during the 90 days, and the other 12 made it to day 90 still subscribed.

Each cancellation is the event this lesson tracks. S(t) at any day t is how many of the original 20 are still subscribed past day t, divided by 20. Build that fraction across the cohort's cancellation days, and a single retention percentage turns into the whole curve it came from.

=== step === concept
## What censoring means
::prose-only names censoring against the 20-member cohort already on the page

Look again at those 12 members who were still subscribed on day 90. It is tempting to treat them as members who will never cancel. But that is not what the data says.

Ridgeline only watched for 90 days. Those 12 members might cancel on day 91, or stay subscribed for years; Ridgeline simply does not know, because the watch window ended before either outcome could show up in the data. This is called right-censoring: a member's event, their cancellation, is unknown rather than absent, because the observation stopped before the event could happen, if it was ever going to happen at all.

This matters because of a common shortcut, and it is the wrong one: dividing the 8 cancellations by the 20 total members to say 40 percent of Monthly members cancel. That number quietly treats the 12 censored members as though they were 12 members who stayed forever, which Ridgeline has no basis to claim. Survival analysis, the set of methods this lesson builds up, exists specifically to use the 12 censored members correctly: counted while they were still at risk of cancelling, then dropped from later calculations the moment Ridgeline stopped watching them, never counted as retained forever.

=== step === concept
## Building the survival curve by hand

Now build S(t) for the Monthly cohort, one cancellation day at a time. The idea is simple: every time a member cancels, multiply the running survival fraction by the share of at-risk members who did not cancel that day.

A member is at risk on a given day if they are still subscribed and still being watched. At day 7, all 20 members are at risk, since none have cancelled yet and none have reached day 90.

On day 7, 2 of those 20 members cancel. The surviving share that day is 18 out of 20, or 1 minus 2/20, which is 0.90. S(7) is therefore 90 percent.

By day 14, only 18 members are still at risk, since the 2 who cancelled on day 7 are no longer being watched. Another 2 cancel, so that day's surviving share is 1 minus 2/18, or 0.8889. Multiply that onto the running total: S(14) is 0.90 times 0.8889, or 80 percent.

The same multiplication carries on through the cohort's remaining cancellation days: 1 event out of 16 at risk on day 21, 1 out of 15 on day 28, 1 out of 14 on day 42, and 1 out of 13 on day 56. Run the full calculation and check it against survfit(), R's own function for this exact estimator.

```r
# Compute S(t) by hand at each cancellation day, then check it against survfit()
library(survival)

event_day <- c(7, 14, 21, 28, 42, 56)
at_risk   <- c(20, 18, 16, 15, 14, 13)
events    <- c(2, 2, 1, 1, 1, 1)

survival_by_hand <- cumprod(1 - events / at_risk)
round(survival_by_hand * 100, 1)
#> [1] 90 80 75 70 65 60

monthly_km <- survfit(Surv(monthly_time, monthly_status) ~ 1)
summary(monthly_km)
#> Call: survfit(formula = Surv(monthly_time, monthly_status) ~ 1)
#> 
#>  time n.risk n.event survival std.err lower 95% CI upper 95% CI
#>     7     20       2     0.90  0.0671        0.778        1.000
#>    14     18       2     0.80  0.0894        0.643        0.996
#>    21     16       1     0.75  0.0968        0.582        0.966
#>    28     15       1     0.70  0.1025        0.525        0.933
#>    42     14       1     0.65  0.1067        0.471        0.897
#>    56     13       1     0.60  0.1095        0.420        0.858
```

survival_by_hand lands on 90, 80, 75, 70, 65, 60 percent at the six days a cancellation happened. survfit() lands on the same six numbers in its survival column, to two decimal places, and its n.risk and n.event columns are exactly the at_risk and events this lesson used by hand.

This hand calculation has a name: the Kaplan-Meier estimator, named after the two statisticians who introduced it in 1958. It only recalculates on the days a cancellation actually happens; between those days S(t) stays flat, because nothing happened to change it. No one else in the cohort cancels after day 56, so S(t) stays flat at 60 percent all the way out to day 90 too.

That is the whole engine behind every survival curve in this lesson: watch who is still at risk, multiply in the survivors at every event, and never need to guess what the censored members would have done.

=== step === widget
## Kaplan-Meier curves and the log-rank test

The hand calculation above is exactly what a Kaplan-Meier curve plots, just for a whole cohort at once instead of six days of arithmetic. The widget below runs that same calculation on a different cohort, a clinical trial comparing a standard treatment against a new drug, so the curve's shape is clear before coming back to Ridgeline.

Each curve drops at every event, a death in this trial, and carries a small vertical tick at every censored patient: someone still alive and under observation when the trial ended, the same situation as Ridgeline's 12 members who made it to day 90. Median survival is the day a curve crosses 50 percent.

::widget km-curve {}

Toggle between the two arms. The standard treatment's curve crosses 50 percent survival at about 6 months, while the new drug's curve crosses 50 percent at about 13.5 months, more than twice as long. The log-rank test is built for exactly this comparison: it weighs the gap between the two curves across every event, not just at one checkpoint, and returns p of about 0.0005 here, far below the usual 0.05 cutoff.

Map this back onto Ridgeline. Monthly and Annual are two arms, the same way standard and new drug are two arms here. Every step down on a Ridgeline curve is a cancellation, and every tick is a member who was still subscribed when Ridgeline stopped watching. The log-rank test is the tool for asking whether Monthly's and Annual's curves really differ, or whether the gap between them could just be noise.

=== step === quiz
## Quick check: reading a Kaplan-Meier curve

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- The standard arm has the longer median survival, and the vertical ticks mark deaths. ::no
- The new drug's arm has the longer median survival, about 13.5 months against about 6 for the standard arm. The vertical ticks mark patients who were still alive and under observation when last seen, never a death. And the log-rank test weighs the gap between the curves across every event, not just one checkpoint. ::ok Exactly right. The new drug's curve sits higher for longer, a tick is always a censored patient rather than an event, and the log-rank test compares the whole shape of both curves rather than a single point on them.
- Both arms share the same median survival, so neither the ticks nor the log-rank test matter here. ::no
- The new drug's arm has the longer median survival, but the vertical ticks mark deaths and the log-rank test only compares the two medians directly. ::no A vertical tick on a Kaplan-Meier curve never marks an event. It marks a censored observation, someone still alive (or, for Ridgeline, still subscribed) when they were last seen. And the log-rank test does not just compare two medians; it weighs the gap between the curves across every event on both of them. Here the new drug has the longer median, about 13.5 months against about 6.

=== step === concept
## Hazard: the day-to-day risk of leaving

S(t) answers one question: what fraction of the cohort is left by day t. There is a second, closely related question survival analysis answers: given that a member is still subscribed today, how likely are they to cancel today specifically. That is called the hazard.

Hazard on a given day is the number of cancellations that day divided by the number of members still at risk that day. It uses the same at-risk and event counts already built, just divided the other way round instead of multiplied.

```r
# Hazard at each cancellation day: that day's cancellations divided by members still at risk
event_day <- c(7, 14, 21, 28, 42, 56)
at_risk   <- c(20, 18, 16, 15, 14, 13)
events    <- c(2, 2, 1, 1, 1, 1)

hazard_pct <- round(events / at_risk * 100, 2)
data.frame(day = event_day, hazard_percent = hazard_pct)
#>   day hazard_percent
#> 1   7          10.00
#> 2  14          11.11
#> 3  21           6.25
#> 4  28           6.67
#> 5  42           7.14
#> 6  56           7.69
```

Look at the shape across the six days. Hazard starts high, about 10 percent on day 7 and about 11.1 percent on day 14, then drops and stays down: 6.25 percent, about 6.7 percent, about 7.1 percent, about 7.7 percent. After the first two weeks, the day-to-day risk of a Monthly member cancelling roughly halves and stays in that lower range.

That shape, high early, then dropping and levelling off, is the business fact behind Monthly's whole curve. Members who make it past the first couple of weeks become much less likely to leave on any single day from then on.

=== step === concept
## Why the same day-30 retention can mean different day-90 retention

The last step showed the Monthly cohort's hazard falling and levelling off. Now look at the same pattern at business scale: thousands of members instead of 20, tracked the same way, at the same seven checkpoints.

Monthly's hazard keeps that same shape: high at first, then dropping until it is close to 0 percent after day 56. Annual's hazard looks completely different: it stays close to a constant 8.5 percent a week the whole way through, with no flattening at all. Plot both curves at business scale to see what that difference does by day 90.

```r
# Plot Monthly and Annual retention against day, at business scale
day         <- c(7, 14, 21, 28, 42, 56, 90)
monthly_pct <- c(90, 80, 75, 70, 65, 60, 60)
annual_pct  <- round(100 * 0.915 ^ (day / 7), 0)   # about an 8.5 percent hazard every week, no flattening

annual_pct
#> [1] 92 84 77 70 59 49 32

plot(day, monthly_pct, type = "b", pch = 16, ylim = c(0, 100),
     xlab = "day", ylab = "retention (percent)",
     main = "Monthly vs Annual retention")
lines(day, annual_pct, type = "b", pch = 17, col = "firebrick")
legend("topright", legend = c("Monthly", "Annual"),
       col = c("black", "firebrick"), pch = c(16, 17))
```

monthly_pct repeats what the 20-member cohort's own survival curve already showed, held flat at 60 percent from day 56 onward because that cohort's hazard was already close to 0 percent by then. annual_pct applies a constant 8.5 percent weekly hazard: each week, whatever is left loses another 8.5 percent of itself, with no flattening, so 0.915 raised to the number of weeks gives the retention at that day.

Read day 28 on the plot. Both lines sit at 70 percent, so if Ridgeline had stopped watching there, Monthly and Annual would look identical. But follow both lines to day 90: Monthly is flat at 60 percent, while Annual has kept falling all the way down to 32 percent, a 28-point gap that a single day-28 or day-30 number never would have shown.

The difference is entirely the hazard shape from the step before. Monthly's hazard falls toward 0, so its curve goes flat and stops losing members. Annual's hazard never falls, so its curve keeps losing a steady share of whatever is left, all the way out to day 90.

=== step === widget
## What a hazard ratio does to a survival curve

The step before compared two cohorts whose hazard changes shape over time, within each cohort. There is a separate, common comparison in survival analysis: two groups whose hazard differs from each other by one constant ratio, called the hazard ratio, at every point in time. The widget below shows what that constant ratio actually does to a curve.

The grey dashed line is a baseline group's survival curve. The solid line is that same baseline raised to a power: S1(t) equals S0(t) to the power of HR, where HR is the hazard ratio toggled below.

::widget hazard-ratio {}

At HR = 2, the default, the solid group's hazard is twice the baseline's at every point in time, so its curve falls faster: the baseline's median survival is about 20, and the scaled group's is about 10, half as long. At HR = 0.5, the solid group's hazard is half the baseline's, protective rather than harmful, so its median roughly doubles, to about 40. At HR = 3 the gap widens further, to a median of about 7, and at HR = 1 the two curves sit exactly on top of each other, because an identical hazard gives an identical curve.

Notice the two curves never cross, for any HR chosen. That is what a constant hazard ratio means: one group's risk is always some fixed multiple of the other's, at every day, not just near the start or the end. This is a different question from Monthly against Annual: no fixed ratio connects those two plans, since each cohort's own hazard changes shape over time, and it is that change in shape, not a constant multiple between two groups, that pulls Monthly and Annual apart.

=== step === quiz
## Quick check: same day 30, different day 90

Two subscription plans both show 68 percent retention at day 30. Plan A's hazard is high in the first two weeks and then drops close to 0 percent. Plan B's hazard stays constant at about 9 percent a week with no flattening. By day 90, which plan has the higher retention, and what would a hazard ratio of 2 for Plan B against Plan A mean?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Plan B has the higher day-90 retention, because a constant hazard always beats a falling one. A hazard ratio of 2 would mean Plan B's survival curve crosses Plan A's partway through. ::no
- Plan A has the higher day-90 retention, because its hazard drops toward 0 and its curve goes flat, while Plan B's hazard keeps taking a steady share of whoever is left. A hazard ratio of 2 for Plan B against Plan A would mean Plan B's hazard is twice Plan A's at every point in time, not just at day 90. ::ok Right. Plan A's hazard falls toward 0, the same shape as Monthly, so it keeps almost everyone it has left after the first couple of weeks. Plan B's hazard never lets up, the same shape as Annual, so it keeps losing a steady share all the way to day 90. And a hazard ratio of 2 describes the whole curve, twice the hazard at every single day, which is also why the two curves in a hazard-ratio comparison never cross.
- Both plans keep the same retention at day 90, because they matched at day 30. A hazard ratio of 2 would mean nothing in this comparison, since the hazards are not a constant ratio apart. ::no
- Plan A has the higher day-90 retention, but a hazard ratio of 2 for Plan B against Plan A would only describe the day-90 numbers, not the whole curve. ::no A single day-28 or day-30 number cannot tell two plans apart; only the hazard's shape can. Here Plan A's hazard falls toward 0 and Plan B's stays constant, so Plan A ends with the higher day-90 retention. And a hazard ratio describes the relationship between two curves at every point in time, not one checkpoint: HR = 2 means twice the hazard throughout, which is also why a hazard-ratio comparison is a different question from one cohort's own hazard changing shape over time.

=== step === tryit
## Your turn: tell the shape from the numbers

Here is a third plan Ridgeline is piloting, called Quarterly, with its own retention at the same seven checkpoints Monthly and Annual use: day 7, 14, 21, 28, 42, 56 and 90.

```r
# Quarterly plan's retention percentage at the same seven checkpoint days
quarterly_pct <- c(91, 82, 74, 65, 50, 38, 22)
```

The fourth number, 65, is Quarterly's retention at day 28. The seventh, 22, is its retention at day 90. Using quarterly_pct, compute the point drop from day 28 to day 90, then the hazard at each of the three checkpoints after day 28: 1 minus the next retention divided by the current one, the same idea as hazard written in terms of retention instead of raw counts. Say whether that hazard shape flattens the way Monthly's did, or keeps going the way Annual's did.

```r
# quarterly_pct holds Quarterly's retention at days 7, 14, 21, 28, 42, 56, 90.
# Compute the point drop from day 28 to day 90 (positions 4 and 7),
# then the hazard at each checkpoint after day 28: 1 - next / current.
# Four lines. Press Check when you have them.
```
::check {"regex": "(?=.*quarterly_pct[[]4[\\]]\\s*-\\s*quarterly_pct[[]7[\\]])(?=.*1\\s*-\\s*quarterly_pct[[])", "gate": true, "difficulty": "intermediate", "ok": "Right: a 43-point drop from day 28 to day 90, and a hazard of about 23 percent, 24 percent, then 42 percent across the three checkpoints after day 28, rising rather than falling. That is Annual's pattern, not Monthly's: the hazard never drops toward 0, so Quarterly keeps losing a large share of whoever is left all the way to day 90.", "no": "Reuse the same two moves already used for the cohort: the point drop is quarterly_pct[4] minus quarterly_pct[7], and the hazard at each checkpoint after day 28 is 1 minus quarterly_pct at the next position divided by quarterly_pct at the current one."}
::solution
```r
# Point drop from day 28 to day 90
quarterly_pct[4] - quarterly_pct[7]
#> [1] 43

# Hazard at each checkpoint after day 28: 1 - next retention / current retention
1 - quarterly_pct[5] / quarterly_pct[4]
#> [1] 0.2307692
1 - quarterly_pct[6] / quarterly_pct[5]
#> [1] 0.24
1 - quarterly_pct[7] / quarterly_pct[6]
#> [1] 0.4210526
```

Quarterly's hazard climbs from about 23 percent to 24 percent to 42 percent across those checkpoints. It never drops the way Monthly's did after day 56. That is Annual's pattern: a plan that keeps losing a large share of whoever is left, not Monthly's, where the risk of leaving faded out almost entirely once members got past the first few weeks.

=== step === concept
## References

- [Nonparametric Estimation from Incomplete Observations](https://doi.org/10.1080/01621459.1958.10501452) - Kaplan, E.L. and Meier, P. (1958), Journal of the American Statistical Association, 53(282), 457 to 481. The paper that defines the product-limit estimator built by hand in this lesson.
- [Regression Models and Life-Tables](https://doi.org/10.1111/j.2517-6161.1972.tb00899.x) - Cox, D.R. (1972), Journal of the Royal Statistical Society, Series B, 34(2), 187 to 220. The paper behind the hazard function and the hazard ratio.
- [Survival Analysis: Techniques for Censored and Truncated Data](https://doi.org/10.1007/b97377) - Klein, J.P. and Moeschberger, M.L. (2003), 2nd edition, Springer. A fuller treatment of right-censoring and how it connects the survival and hazard functions.
- [How to Project Customer Retention](https://doi.org/10.1002/dir.20074) - Fader, P.S. and Hardie, B.G.S. (2007), Journal of Interactive Marketing, 21(1), 76 to 90. On projecting subscription retention curves, and why a single retention rate understates how curves diverge over time.

=== step === complete
## You can now read a retention curve like a survival curve

Go back to the start: Ridgeline's Monthly and Annual plans both showed 70 percent retention at day 30, a number that made them look identical. Here is why that single number was never enough to tell them apart.

- A retention percentage is one point on a survival function S(t), the fraction of a cohort still subscribed past day t.
- A member still subscribed when the watch window ends is right-censored, not retained forever; their cancellation date, if there is one, is simply unknown.
- Hazard is the day-to-day risk of cancelling for members still at risk that day. Monthly's hazard fell toward 0 after the first few weeks, while Annual's stayed near a constant 8.5 percent a week.
- That difference in hazard shape, not the day-30 or day-28 number, is why Monthly ended at 60 percent and Annual at 32 percent by day 90: a 28-point gap hiding behind two identical checkpoints.

A retention curve is worth reading in full, start to finish, not at one checkpoint picked in advance.
