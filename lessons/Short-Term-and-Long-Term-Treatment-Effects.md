---
title: "Long-Term Effects Lesson 1: Short-Term and Long-Term Treatment Effects"
catalog_blurb: "Why an early lift often overstates the real, long-run effect of a change."
description: "LoopFit's Daily Streak Reminder shows a 35.8% lift in app opens at week 1 that falls to 7.7% by week 8, while a retention gap grows from 0.6 to 8.6 points."
keywords: "short-term effect, long-term effect, novelty effect, pulled-forward activity, retention, treatment effect, A/B testing, habit formation, compounding effect, experiment metrics"
post_type: "LESSON"
curriculum_id: "3.90.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-longterm"
course_title: "Long-Term Effects"
course_lesson: "1"
course_total: "7"
course_landing: "Long-Term-Effects-Course.html"
course_next: "Novelty-and-Primacy-Effects.html"
course_prev: ""
---

=== step === cover
## Short-Term and Long-Term Treatment Effects

Today let's understand why one test can give two different answers about the same change, depending on how long you wait to measure it.

LoopFit, a fitness app, runs an A/B test on a new Daily Streak Reminder: a daily notification that tells a user how many days in a row they have opened the app. 10,000 users take part. 5,000 see the app as it is now (the control group) and 5,000 get the new reminder (the treatment group). LoopFit follows the test for 12 weeks and checks who is still active at the 90-day mark.

One metric LoopFit tracks from day one is simple: how many times a day each user opens the app. Measured at the end of week 1, the control group opens the app 1.22 times a day and the treatment group opens it 1.65 times a day, a 35.8% lift. Measured again at the end of week 8 in the same test, the control group is still at 1.22 and the treatment group has fallen to 1.32, a 7.7% lift.

The chart below shows that data as bars, one pair for each checkpoint.

::widget chart-plotter {"data":[{"x":"Week 1","y":1.22,"fill":"Control"},{"x":"Week 1","y":1.65,"fill":"Treatment"},{"x":"Week 8","y":1.22,"fill":"Control"},{"x":"Week 8","y":1.32,"fill":"Treatment"}],"geoms":["bar"],"x":"checkpoint","y":"opens per day","code":{"bar":"ggplot(df, aes(factor(checkpoint), opens, fill = arm)) +\n  geom_col(position = \"dodge\")"}}

Look at the gap between the two bars at week 1, then the same gap at week 8. The treatment bar has dropped most of the way back down to the control bar, in the same test, six weeks later. Whatever caused that 35.8% lift did not stay around.

=== step === concept
## What "short-term" and "long-term" mean for a treatment effect

The gap between those two numbers, 1.22 against 1.65 at week 1, is called the **treatment effect**. A treatment effect is the difference between the treatment group's result and the control group's result on one metric, measured in the same test.

The only thing that changes between week 1 and week 8 is how long after the test started you take the measurement. The metric and the test stay the same. A short-term measurement is taken during the test window or right after it, while the cause of the change is still fresh. A long-term measurement is taken once that cause has had enough time to play out, whether that takes a few more weeks or several more months.

So LoopFit's two lifts are not two different experiments. They are a short-term read and a long-term read of the same test: +35.8% at week 1 is the short-term treatment effect on app opens, and +7.7% at week 8 is the long-term treatment effect on that same metric. Several distinct reasons can drive two numbers like these apart. Starting from a short-term number alone, knowing which reason is at work tells you which way the long-term number will move.

::prose-only reuses the cover's own numbers, no new data yet

=== step === concept
## Reason 1: a lift that is mostly curiosity, not value

Curiosity is one reason a short-term number can overstate a long-term one. A brand new notification draws attention because it is new, before anyone has decided whether it is useful. Some of that early attention is curiosity, not real value, and curiosity fades once the notification stops being new and becomes routine or gets ignored.

Product experiments call this the **novelty effect**. It inflates the short-term number and fades out of the long-term one.

Let's build LoopFit's test data once, with every metric in it, and compute the week-1 and week-8 lift in opens from it.

```r
# Simulate LoopFit's Daily Streak Reminder test: app opens per day at week 1
# and week 8, workouts logged, and 90-day retention, for both arms
set.seed(42)
opens_wk1_ctrl <- rpois(5000, 1.20)        # week-1 opens per day, control arm
opens_wk1_trt  <- rpois(5000, 1.68)        # week-1 opens per day, treatment arm
opens_wk8_ctrl <- rpois(5000, 1.22)        # week-8 opens per day, control arm
opens_wk8_trt  <- rpois(5000, 1.34)        # week-8 opens per day, treatment arm

workouts_wk2_ctrl  <- rpois(5000, 2.70)    # week-2 workouts logged, control arm
workouts_wk2_trt   <- rpois(5000, 3.60)    # week-2 workouts logged, treatment arm
workouts_12wk_ctrl <- rpois(5000, 32.4)    # 12-week workout-day total, control arm
workouts_12wk_trt  <- rpois(5000, 33.1)    # 12-week workout-day total, treatment arm

retention_wk2_ctrl <- rbinom(5000, 1, 0.981)   # still active at week 2, control arm
retention_wk2_trt  <- rbinom(5000, 1, 0.984)   # still active at week 2, treatment arm
retention_d90_ctrl <- rbinom(5000, 1, 0.516)   # still active at day 90, control arm
retention_d90_trt  <- rbinom(5000, 1, 0.603)   # still active at day 90, treatment arm

lift_wk1 <- (mean(opens_wk1_trt) - mean(opens_wk1_ctrl)) / mean(opens_wk1_ctrl) * 100
lift_wk8 <- (mean(opens_wk8_trt) - mean(opens_wk8_ctrl)) / mean(opens_wk8_ctrl) * 100
round(c(week1_lift_pct = lift_wk1, week8_lift_pct = lift_wk8), 1)
#> week1_lift_pct week8_lift_pct 
#>           35.8            7.7 
```

lift_wk1 comes out to 35.8, the lift you saw at the start: (1.65 - 1.22) divided by 1.22 is 0.358, or 35.8%, once you average the week-1 opens across all 5,000 users in each arm. lift_wk8 comes out to 7.7, computed the same way from the week-8 opens. In six weeks, the lift shrank to about a fifth of where it started.

Novelty does not make the real effect negative. It overstates a real, smaller effect while the notification is still unfamiliar. Once the notification stops feeling new, the opens it produces settle back toward what the reminder is worth on an ordinary day, and the gap between the two arms shrinks toward that smaller, real number.

=== step === concept
## Reason 2: pulling activity forward instead of creating it

Novelty is not the only reason a short-term number can mislead. A different metric, workouts logged, shows a similar problem for a different reason.

A streak reminder can nudge someone to log a workout today that they were going to log later in the week anyway. If that happens, the reminder is not creating new workouts. It moves existing ones earlier.

Look at week 2 alone and the treatment group is logging workouts fast: 2.69 a week for the control group against 3.59 for the treatment group, a 33.3% lift, even bigger than the opens lift you just computed. But a week-2 rate only tells you how busy that one week was. Add up every workout-day each user logs across the full 12-week test, and the picture changes.

::widget chart-plotter {"data":[{"x":"Week 2 rate","y":2.69,"fill":"Control"},{"x":"Week 2 rate","y":3.59,"fill":"Treatment"},{"x":"12-week total","y":32.4,"fill":"Control"},{"x":"12-week total","y":33.3,"fill":"Treatment"}],"geoms":["bar"],"x":"window","y":"workouts","code":{"bar":"ggplot(df, aes(factor(window), workouts, fill = arm)) +\n  geom_col(position = \"dodge\")"}}

Over the full 12 weeks, the control group logs 32.4 workout-days per user and the treatment group logs 33.3, a 2.6% lift. Nearly all of that 33.3% week-2 lift is gone once you count the full 12 weeks.

This cause is different from novelty, yet it leads to the same kind of mistake. A streak reminder can pull a workout a user was going to do on Thursday into a Tuesday instead, which inflates the week-2 rate without a single extra workout happening. Practitioners call this **pulling activity forward**: the short-term rate counts an action that would have happened anyway, measured on an early slice of time before the control group has caught up to it. Like novelty, pulling activity forward overstates the short-term number, and the gap it creates shrinks toward the real, lasting effect.

=== step === quiz
## Quick check: novelty and pulled-forward activity

Check that novelty and pulling activity forward are not just two names for the same thing.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Both reasons inflate the early lift above the real, lasting effect. Neither curiosity about something new nor workouts moved earlier in time creates anything new, so both gaps shrink toward zero as the short-term boost fades. ::ok Right. The opens lift fell from 35.8% to a smaller real number by week 8 as novelty wore off, and the workouts lift fell from 33.3% to 2.6% once the full 12 weeks were counted. Neither reason created anything extra, so both gaps shrank toward zero.
- Novelty means the reminder's real effect on opens is negative, not just smaller than the week-1 number suggested. ::no
- Pulling activity forward means the treatment group genuinely logged more total workouts than the control group. ::no Both wrong answers turn a reason that overstates an early number into something it is not. Novelty does not reverse the sign of the effect. It inflates a real, smaller lift in the same direction, just as the opens lift shrank from 35.8% to 7.7% without ever going negative. Pulling activity forward does not add real workouts, which is why the 12-week total barely moved: 32.4 for the control group against 33.3 for the treatment group, a 2.6% lift nowhere near the 33.3% the week-2 rate alone suggested.

=== step === concept
## Reason 3: an effect too slow for a short test to see

Novelty and pulling activity forward both make a short-term number look bigger than the long-run truth. The third reason works in the opposite direction: it can make a real, large effect look like nothing for as long as the test stays short.

Think about why a daily streak reminder might matter beyond the days right after launch. A habit, like opening the app every day without missing one, takes time to form. Nobody builds a daily habit from one week of reminders. A habit forms gradually, streak by streak, over weeks. Once the habit has formed, the habit, not the reminder, decides whether the user is still opening the app three months later.

This mechanism has a built-in delay. In the first couple of weeks, almost nobody has had time to form the habit yet, and almost nobody in either arm has had time to quit the app. So early on, there is barely anything to measure.

Here are LoopFit's week-2 and day-90 retention numbers from the same 10,000-user test.

```r
# Print the week-2 and day-90 retention percentages for both arms
round(100 * c(week2_control = mean(retention_wk2_ctrl),
               week2_treatment = mean(retention_wk2_trt),
               day90_control = mean(retention_d90_ctrl),
               day90_treatment = mean(retention_d90_trt)), 1)
#>   week2_control week2_treatment   day90_control day90_treatment 
#>            97.9            98.5            51.1            59.7 
```

At week 2, 97.9% of the control group is still active against 98.5% of the treatment group. The gap is 0.6 percentage points, tiny enough that most teams would call the test a wash and move on.

[NOTE]
Retention is already a percentage: the share of users still active. So you measure the gap between two retention percentages in percentage points, not as a relative percent lift. 51.1% to 59.7% is a rise of 8.6 percentage points, not an "8.6% lift."

By day 90, the picture has changed. Only 51.1% of the control group is still active, against 59.7% of the treatment group. That 8.6 percentage-point gap is more than ten times the week-2 gap, and large enough to matter to LoopFit's business.

[KEY INSIGHT]
A short-term test does not just risk measuring a real effect poorly. On a mechanism like this one, it can miss the effect, not because the effect is small but because it has not had time to exist yet.

A delayed, compounding effect is the mirror image of novelty and pulling activity forward. Novelty and pulling activity forward make an early number too big. A delayed, compounding effect makes an early number too small. In the most extreme case, the early number shows nothing while a large, real effect is there, and the effect only reveals itself once enough time has passed for it to compound.

=== step === widget
## Watching the gap emerge over time

The widget below shows the same pattern, a gap that opens over time, as a survival curve instead of two snapshots. It uses a built-in two-arm dataset, not LoopFit's numbers. One curve stands in for LoopFit's control group and the other for its treatment group.

::widget km-curve {}

Watch where the two curves sit in the first few weeks: close together, almost touching, the same way LoopFit's week-2 retention sat close together at 97.9% against 98.5%. Then follow them further out. They separate, the same way LoopFit's gap opened from 0.6 points to 8.6 points by day 90.

Toggle between the two arms and look at where each curve crosses 50% on the vertical axis, still active. That crossing point is the **median**: the time by which half of that arm's users have stopped being active. The arm with the later median holds on to more users for longer, the same comparison that 51.1% against 59.7% at day 90 already made in percentages. A survival curve lets you watch that comparison unfold instead of reading it off two single numbers.

=== step === quiz
## Quiz: naming the reason, predicting the direction

A different company runs a test on a different feature. One metric, daily opens, shows a strong week-1 lift that is almost gone by week 6. A separate metric, retention, shows no gap at week 2, but a large gap by day 90. Which explanation fits both patterns from the same test?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The opens pattern fits novelty or pulling activity forward, both of which overstate an early number before shrinking toward zero. The retention pattern fits a delayed, compounding effect that stays invisible until the habit behind it has had time to form, then grows large once it has. Both are real. They are simply running on different timelines, for different reasons. ::ok Right. LoopFit's numbers showed that shape: a 0.6-point retention gap at week 2 that was an 8.6-point gap waiting to happen, nothing like the shrinking opens pattern that novelty and pulling activity forward produce.
- The retention result must be noise, since week 2 already showed nothing. ::no
- A shrinking opens lift and a growing retention gap cannot both be real results from the same test. ::no Neither wrong answer holds up against LoopFit's numbers. The week-2 retention gap was tiny, 0.6 points, because the habit behind it had not had time to form by day 14. It was not noise standing in for a real effect. And a test can produce a shrinking number on one metric and a growing number on another at the same time, for two different reasons, as LoopFit's opens and retention numbers did.

=== step === tryit
## Your turn: which way will this lift move

A third team hands you two pairs of numbers from their test and asks which way each one is headed. A usage metric's relative lift was 28.4% at week 1 and 6.1% at week 8. A retention metric's gap was 0.4 percentage points at week 2 and 7.9 percentage points at day 90.

Complete the code below. Compare the two numbers in each pair and print one of three verdicts for each pair: "shrinking toward zero" if the second number is smaller than the first, "growing" if the second is larger, or "flat" if the two are about equal.

```r
# usage_lift_wk1 and usage_lift_wk8 are a usage metric's relative lift, in
# percent, measured at week 1 and week 8 of the same test
usage_lift_wk1 <- 28.4
usage_lift_wk8 <- 6.1

# retention_gap_wk2 and retention_gap_d90 are a retention metric's gap, in
# percentage points, measured at week 2 and day 90 of the same test
retention_gap_wk2 <- 0.4
retention_gap_d90 <- 7.9

# Compare usage_lift_wk8 against usage_lift_wk1 and print "shrinking toward
# zero", "growing" or "flat", depending on whether the week-8 number is
# smaller than, larger than, or about equal to the week-1 number.

# Do the same comparison for retention_gap_d90 against retention_gap_wk2.
# Press Check when both verdicts print.
```
::check {"regex": "(?=[\\s\\S]*usage_lift)(?=[\\s\\S]*retention_gap)(?=[\\s\\S]*[<>][\\s\\S]*[<>])(?=[\\s\\S]*(print|cat)[\\s\\S]*(print|cat))", "gate": true, "difficulty": "intermediate", "ok": "Right: the usage pair shrinks toward zero, 28.4% down to 6.1%, the same shape novelty or pulling activity forward produces. The retention pair grows, 0.4 points up to 7.9 points, the same shape a delayed, compounding effect produces.", "no": "Compare the two numbers in each pair directly against each other instead of reading them separately: usage_lift_wk8 against usage_lift_wk1, and retention_gap_d90 against retention_gap_wk2. Then print one of the three verdict strings for each comparison."}
::solution
```r
# Compare each pair directly and print a verdict for each one
if (usage_lift_wk8 < usage_lift_wk1) {
  print("shrinking toward zero")
} else if (usage_lift_wk8 > usage_lift_wk1) {
  print("growing")
} else {
  print("flat")
}

if (retention_gap_d90 < retention_gap_wk2) {
  print("shrinking toward zero")
} else if (retention_gap_d90 > retention_gap_wk2) {
  print("growing")
} else {
  print("flat")
}
#> [1] "shrinking toward zero"
#> [1] "growing"
```

=== step === concept
## References

- [Focusing on the Long-term: It's Good for Users and Business](https://doi.org/10.1145/2783258.2788583) - Hohnhold, O'Brien and Tang (2015), KDD. Google's own evidence that a short-term metric and a long-term one can move in different directions.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. The standard reference on novelty effects and the case for holding a group back to measure a long-term effect.
- [The Surrogate Index: Combining Short-Term Proxies to Estimate Long-Term Treatment Effects More Rapidly and Precisely](https://www.nber.org/papers/w26463) - Athey, Chetty, Imbens and Kang (2019), NBER Working Paper No. 26463. Formalizes why a short measurement window can miss an effect that only compounds with time.
- [Controlled experiments on the web: survey and practical guide](https://doi.org/10.1007/s10618-008-0114-1) - Kohavi, Longbotham, Sommerfield and Henne (2009), Data Mining and Knowledge Discovery 18. Documents novelty effects and other metric pitfalls that show up in short online tests.
- [Data-Driven Metric Development for Online Controlled Experiments: Seven Lessons Learned](https://doi.org/10.1145/2939672.2939700) - Deng and Shi (2016), KDD. On choosing metrics, like retention, that reflect lasting value rather than activity pulled forward in time.

=== step === complete
## What you can do now with a short-term lift

You have now seen three reasons a short-term treatment effect and a long-term one can differ, each demonstrated on one of LoopFit's metrics from the same 10,000-user test.

Novelty inflated the opens lift to 35.8% at week 1, before it faded to 7.7% by week 8. Pulling activity forward did the same thing to workouts logged: a 33.3% lift at the week-2 rate fell to a 2.6% lift once you counted the full 12-week total, because most of that early activity was borrowed from later in the test, not created. And a delayed, compounding effect did the opposite to retention: a 0.6 percentage-point gap at week 2 that looked like nothing grew into a real 8.6 percentage-point gap by day 90, once the habit behind it had time to form.

You can now name all three reasons and, given a short-term result, work out which way the long-term number is likely to move: toward zero if novelty or pulling activity forward is at work, or larger if the mechanism behind the effect compounds with time.

In the next lesson you will take the first of these reasons, novelty, and work out how to tell it apart from a real and lasting effect.
