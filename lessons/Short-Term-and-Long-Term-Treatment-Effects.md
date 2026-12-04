---
title: "Long-Term Effects Lesson 1: Short-Term and Long-Term Treatment Effects"
catalog_blurb: "Why an early lift often overstates the real, long-run effect of a change."
description: "LoopFit's Daily Streak Reminder shows a 35.8% lift in app opens at week 1 that falls to 7.7% by week 8, while a retention gap grows from 0.6 to 8.6 points."
keywords: "short-term effect, long-term effect, novelty effect, pulled-forward activity, retention, treatment effect, A/B testing, habit formation, compounding effect, experiment metrics"
post_type: "LESSON"
curriculum_id: "3.90.1"
webr: true
mathjax: false
lesson_access: "pro"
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

Today let's understand why one test can give two different answers about the same change, just by changing how long you wait to measure it.

LoopFit, a fitness app, runs an A/B test on a new Daily Streak Reminder: a daily notification that tells a user how many days in a row they have opened the app. 10,000 users take part, 5,000 see the app as it is now, the control group, and 5,000 get the new reminder, the treatment group. LoopFit follows the test for 12 weeks, with a check on who is still active at the 90-day mark.

One metric tracked from day one is simple: how many times a day each user opens the app. Measured at the end of week 1, the control group opens the app 1.22 times a day and the treatment group opens it 1.65 times a day, a 35.8% lift. Measured again at the end of week 8, on that exact same test, the control group is still at 1.22 and the treatment group has fallen to 1.32, a 7.7% lift.

Here is that same data as two bars, one checkpoint next to the other.

::widget chart-plotter {"data":[{"x":"Week 1","y":1.22,"fill":"Control"},{"x":"Week 1","y":1.65,"fill":"Treatment"},{"x":"Week 8","y":1.22,"fill":"Control"},{"x":"Week 8","y":1.32,"fill":"Treatment"}],"geoms":["bar"],"x":"checkpoint","y":"opens per day","code":{"bar":"ggplot(df, aes(factor(checkpoint), opens, fill = arm)) +\n  geom_col(position = \"dodge\")"}}

Look at the gap between the two bars at week 1, then the same gap at week 8. The treatment bar has dropped most of the way back down to the control bar, on the exact same test, just six weeks later. Whatever caused that 35.8% lift did not stay around.

=== step === concept
## What "short-term" and "long-term" mean for a treatment effect

The gap between those two numbers, 1.22 against 1.65 at week 1, has a name: it is the **treatment effect**. A treatment effect is just the difference between the treatment group's result and the control group's result on one metric, measured on the same test.

What changes between week 1 and week 8 is not the metric and it is not the test. It is only how long after the test started the measurement is taken. A short-term measurement is one taken during the test window or right after it, while whatever caused the change is still fresh. A long-term measurement is one taken once that cause has had enough time to play out fully, whether that takes a few more weeks or several more months.

So the cover's two numbers are not two different experiments. They are a short-term read and a long-term read of the exact same test: +35.8% at week 1 is the short-term treatment effect on app opens, and +7.7% at week 8 is the long-term treatment effect on that same metric. Several distinct reasons can drive two numbers like these apart, and knowing which one is at work from a short-term number alone tells you which way the long-term one will move.

::prose-only reuses the cover's own numbers, no new data yet

=== step === concept
## Reason 1: a lift that is mostly curiosity, not value

One reason a short-term number can overstate a long-term one is curiosity. A brand new notification draws attention just because it is new, before anyone has had the chance to decide whether it is actually useful. Some of that early attention is pure curiosity, not real value, and curiosity fades once the new thing stops being new and turns into something routine, or gets ignored.

This reason has a name in product experiments: the **novelty effect**. It inflates the short-term number, and it fades back out of the long-term one.

Let's build LoopFit's test data once, for every metric this lesson uses, and compute the week-1 and week-8 lift in opens directly from it.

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

lift_wk1 comes out to 35.8, matching the cover exactly: (1.65 - 1.22) divided by 1.22 is 0.358, or 35.8%, once the week-1 opens are averaged across all 5,000 users in each arm. lift_wk8 comes out to 7.7, computed the same way from the week-8 opens. In six weeks, the lift shrank to about a fifth of where it started.

That is what novelty does to a number like this. It does not make the real effect negative. It overstates a real, smaller effect during the window when the thing being measured is still unfamiliar. Once the notification stops feeling new, the opens it produces settle back toward whatever the reminder is actually worth on an ordinary day, and the gap between the two arms shrinks toward that smaller, real number.

=== step === concept
## Reason 2: pulling activity forward instead of creating it

Novelty is not the only reason a short-term number can mislead. Something similar happens to a completely different metric, workouts logged, for a different reason.

A streak reminder can nudge someone to log a workout today that they were always going to log later in the week anyway. If that is what is happening, the reminder is not creating new workouts. It is just moving existing ones earlier.

Look at week 2 alone and the treatment group is logging workouts fast: 2.69 a week for the control group against 3.59 for the treatment group, a 33.3% lift, even bigger than the opens lift you just computed. But a week-2 rate only tells you how busy that one week was. Add up every workout-day each user logs across the full 12-week test, and the picture changes.

::widget chart-plotter {"data":[{"x":"Week 2 rate","y":2.69,"fill":"Control"},{"x":"Week 2 rate","y":3.59,"fill":"Treatment"},{"x":"12-week total","y":32.4,"fill":"Control"},{"x":"12-week total","y":33.3,"fill":"Treatment"}],"geoms":["bar"],"x":"window","y":"workouts","code":{"bar":"ggplot(df, aes(factor(window), workouts, fill = arm)) +\n  geom_col(position = \"dodge\")"}}

Over the full 12 weeks, the control group logs 32.4 workout-days per user and the treatment group logs 33.3, a 2.6% lift. Nearly all of that 33.3% week-2 gap is gone once the full 12 weeks are counted.

This is a different cause than novelty, but it produces the same shape of mistake. A streak reminder is well placed to pull a workout a user was going to do on Thursday into a Tuesday instead, which inflates the week-2 rate without a single extra workout actually happening. Practitioners call this **pulling activity forward**: a short-term rate counts an action that would have happened anyway, just measured on an early slice of time where the control group has not caught up to it yet. Like novelty, pulling activity forward overstates the short-term number, and the gap it creates shrinks toward whatever the real, lasting effect turns out to be.

=== step === quiz
## Quick check: novelty and pulled-forward activity

Before moving on, check that novelty and pulling activity forward are not just two names for the same thing.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Both reasons inflate the early lift above the real, lasting effect. Neither curiosity about something new nor workouts moved earlier in time creates anything new, so both gaps shrink toward zero as the short-term boost fades. ::ok Right. Novelty pulled the opens lift down from 35.8% to a smaller real number by week 8, and pulling activity forward pulled the workouts lift down from 33.3% to 2.6% once the full 12 weeks were counted. Neither reason created anything extra, so both gaps shrank toward zero.
- Novelty means the reminder's real effect on opens is negative, not just smaller than the week-1 number suggested. ::no
- Pulling activity forward means the treatment group genuinely logged more total workouts than the control group. ::no Both wrong answers take a reason that overstates an early number and turn it into something it is not. Novelty does not reverse the sign of the effect, it inflates a real, smaller lift in the same direction, the same way the opens lift shrank from 35.8% to 7.7% without ever going negative. And pulling activity forward does not add real workouts, which is exactly why the 12-week total barely moved, 32.4 for the control group against 33.3 for the treatment group, a 2.6% lift nowhere near the 33.3% the week-2 rate alone suggested.

=== step === concept
## Reason 3: an effect too slow for a short test to see

Novelty and pulling activity forward both make a short-term number look bigger than the long-run truth. The third reason works in the opposite direction entirely. It can make a real, large effect look like nothing at all, for as long as the test stays short.

Think about why a daily streak reminder might matter beyond the days right after launch. A habit, like opening the app every day without missing one, takes time to form. Nobody builds a daily habit from one week of reminders. It happens gradually, streak by streak, over weeks. And once that habit is formed, it is the habit itself, not the reminder, that decides whether the user is still opening the app three months later.

That is a mechanism with a built-in delay. In the first couple of weeks, almost nobody has had time to form the habit yet, and almost nobody in either arm has had time to quit the app yet either. So early on, there is barely anything to measure.

Here are LoopFit's 90-day retention numbers, from the same 10,000-user test.

```r
# Print the week-2 and day-90 retention percentages for both arms
round(100 * c(week2_control = mean(retention_wk2_ctrl),
               week2_treatment = mean(retention_wk2_trt),
               day90_control = mean(retention_d90_ctrl),
               day90_treatment = mean(retention_d90_trt)), 1)
#>   week2_control week2_treatment   day90_control day90_treatment 
#>            97.9            98.5            51.1            59.7 
```

At week 2, 97.9% of the control group is still active against 98.5% of the treatment group. That is a 0.6 percentage-point gap, tiny enough that most teams would call the test a wash and move on.

[NOTE]
Retention is already a percentage, the share of users still active. So the gap between two retention percentages is measured in percentage points, not as a relative percent lift: 51.1% to 59.7% is a rise of 8.6 percentage points, not an "8.6% lift."

By day 90, the picture has changed completely. Only 51.1% of the control group is still active, against 59.7% of the treatment group, an 8.6 percentage-point gap, more than ten times the size of the week-2 gap, and large enough to matter a great deal to LoopFit's business.

[KEY INSIGHT]
A short-term test does not just risk measuring a real effect poorly. On a mechanism like this one, it can fail to measure it at all, not because the effect is small, but because it has not had time to exist yet.

This is the mirror image of novelty and pulling activity forward. Those two reasons make an early number too big. A delayed, compounding effect like this one makes an early number too small, in the most extreme case showing nothing where a large, real effect is actually there, and only revealing itself once enough time has passed for it to compound.

=== step === widget
## Watching the gap emerge over time

The widget below shows the same climb-and-separate shape as a survival curve instead of two snapshots. It carries its own built-in two-arm dataset, not LoopFit's own numbers, where one curve stands in for LoopFit's control group and the other for its treatment group.

::widget km-curve {}

Watch where the two curves sit in the first few weeks: close together, almost touching, the same way LoopFit's week-2 retention sat close together at 97.9% against 98.5%. Then follow them further out. They separate, the same way LoopFit's gap opened from 0.6 points to 8.6 points by day 90.

Toggle between the two arms and look at where each curve crosses 50% on the vertical axis, still active. That crossing point is the **median**: the time by which half of that arm's users have stopped being active. The arm with the later median is the one holding on to more users for longer, the exact same question 51.1% against 59.7% at day 90 already answered in percentages. A survival curve just lets you watch that question unfold instead of reading it off two single numbers.

=== step === quiz
## Quiz: naming the reason, predicting the direction

A different company runs its own test on a different feature. One metric, daily opens, shows a strong week-1 lift that is almost gone by week 6. A separate metric, retention, shows no gap at all at week 2, but a large gap by day 90. Which explanation fits both patterns from the same test?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- The opens pattern fits novelty or pulling activity forward, both of which overstate an early number before shrinking toward zero. The retention pattern fits a delayed, compounding effect that stays invisible until the habit behind it has had time to form, then grows large once it has. Both are real. They are simply running on different timelines, for different reasons. ::ok Right. LoopFit's own numbers showed exactly that shape: a 0.6-point retention gap at week 2 that was really an 8.6-point gap waiting to happen, nothing like the shrinking opens pattern novelty and pulling activity forward produce.
- The retention result must be noise, since week 2 already showed nothing. ::no
- A shrinking opens lift and a growing retention gap cannot both be real results from the same test. ::no Neither distractor holds up against this lesson's own evidence. LoopFit's week-2 retention gap was genuinely tiny, 0.6 points, not noise standing in for a real effect, because the habit behind it had not had time to form yet by day 14. And a test can produce a shrinking number on one metric and a growing number on another metric at the same time, for two completely different reasons, exactly as LoopFit's opens and retention numbers did.

=== step === tryit
## Your turn: which way will this lift move

A third team hands you two pairs of numbers from their own test and asks which way each one is headed. A usage metric's relative lift was 28.4% at week 1 and 6.1% at week 8. A retention metric's gap was 0.4 percentage points at week 2 and 7.9 percentage points at day 90.

Complete the code below: compare each pair's two numbers, and print one of three verdicts for each pair, "shrinking toward zero" if the second number is smaller than the first, "growing" if it is larger, or "flat" if the two are about equal.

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
::check {"regex": "(?=[\\s\\S]*usage_lift)(?=[\\s\\S]*retention_gap)(?=[\\s\\S]*[<>][\\s\\S]*[<>])(?=[\\s\\S]*(print|cat)[\\s\\S]*(print|cat))", "gate": true, "difficulty": "intermediate", "ok": "Right: the usage pair shrinks toward zero, 28.4% down to 6.1%, the same shape novelty or pulling activity forward produces. The retention pair grows, 0.4 points up to 7.9 points, the same shape a delayed, compounding effect produces.", "no": "Compare each pair's two numbers directly against each other, instead of reading them on their own: usage_lift_wk8 against usage_lift_wk1, and retention_gap_d90 against retention_gap_wk2, then print one of the three verdict strings for each comparison."}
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

You have now seen three separate reasons a short-term treatment effect and a long-term one can differ, each demonstrated on one of LoopFit's own metrics from the same 10,000-user test.

Novelty inflated the opens lift to 35.8% at week 1, before it faded back down to 7.7% by week 8. Pulling activity forward did the same thing to workouts logged: a 33.3% lift at the week-2 rate fell to a 2.6% lift once the full 12-week total was counted, because most of that early activity was borrowed from later in the test, not created. And a delayed, compounding effect did the opposite to retention: a 0.6 percentage-point gap at week 2 that looked like nothing grew into a real 8.6 percentage-point gap by day 90, once the habit behind it had time to form.

You can now name all three of these reasons, and given a short-term result, reason about which way the long-term number is likely to move: toward zero if novelty or pulling activity forward is at work, or larger if the mechanism behind the effect is one that compounds with time.

The next lesson takes the first of these reasons, novelty, and works out exactly how to tell it apart from a real and lasting effect.
