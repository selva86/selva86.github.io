---
title: "Experiment Design and Power Lesson 7: Sample Size and Test Duration"
catalog_blurb: "Convert a sample size into calendar days, and know when not to stop early."
description: "Turn a test's sample size into calendar days: the weekly cycle that rounds the naive count up, and why an early traffic surge is not a reason to stop a test."
keywords: "sample size and test duration, business cycle, weekly seasonality, peeking problem, false positive rate, experiment duration, online controlled experiments, A/B test scheduling, power analysis in R"
post_type: "LESSON"
curriculum_id: "3.30.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "7"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Ramping-and-Staged-Rollout.html"
course_prev: "Minimum-Detectable-Effect.html"
---

=== step === cover
## Sample Size and Test Duration

Today let's understand how a sample size turns into a test's actual duration, the number of calendar days it needs to run.

Take the checkout page's redesign test. The page converts 10% of its visitors into buyers today, and the product team wants to catch a lift of at least one percentage point, up to 11%, if that lift is really there. A sample size calculation for that comparison, at the usual 80% power and 5% significance level, says the test needs 14,751 visitors in each arm.

That number settles how many people the test needs to see. It says nothing yet about how many days it takes to see them.

Move the effect size on this power curve and watch the sample size a test needs for 80% power rise and fall with it.

::widget power-curve {}

A smaller effect always costs a bigger sample size. The curve does not show how long it takes to collect that sample.

=== step === concept
## From a sample size to a closed-form number of days

The checkout test needs 14,751 visitors in each arm. The next question is simple: how many days does it take to collect them?

The checkout page gets 6,000 visitors a day in total, split evenly between the two versions of the page, so each arm gets 3,000 visitors a day on average.

Divide the number of visitors each arm needs by how many visitors that arm gets a day, and round up to a whole day, since a test cannot run for a fraction of one. That gives the test's naive duration: how many days it would take if every day brought exactly 3,000 visitors to each arm.

Run that division in R.

```r
# Convert the checkout test's per-arm sample size into a naive number of days
n_per_arm_checkout <- 14751
daily_per_arm_checkout <- 3000
naive_days_checkout <- ceiling(n_per_arm_checkout / daily_per_arm_checkout)
naive_days_checkout
#> [1] 5
```

`ceiling()` rounds up to the next whole number, so 4.917 becomes 5. Five days is a closed-form answer, nothing more than one division and one round-up, so you can give it in a meeting the moment you know the sample size.

=== step === widget
## A checkout page's traffic is not the same every day

The 3,000 visitors per arm used in the last step is an average. On any given day, the checkout page's traffic looks nothing like that average.

Take one real week of the checkout page's per-arm visitor counts: Monday 2,600, Tuesday 2,500, Wednesday 2,550, Thursday 2,650, Friday 2,850, Saturday 3,900 and Sunday 3,950.

Weekdays run low, from about 2,500 to 2,850. The weekend jumps to 3,900 and then 3,950. Add up all seven days and divide by seven, and the average lands back on the 3,000 a day the last step used.

This chart shows that same week.

::widget chart-plotter {"data":[{"x":"Monday","y":2600},{"x":"Tuesday","y":2500},{"x":"Wednesday","y":2550},{"x":"Thursday","y":2650},{"x":"Friday","y":2850},{"x":"Saturday","y":3900},{"x":"Sunday","y":3950}],"geoms":["bar","line"],"x":"day of week","y":"visitors per arm"}

A shape like this, the same low-then-high pattern repeating every seven days, is called a weekly cycle. Visitors browse, shop and convert differently on a Saturday than on a Tuesday, and that difference returns every week, not just this one.

=== step === concept
## Rounding a test's duration up to a whole business cycle

The naive answer from two steps back, 5 days, assumed every day looked like the 3,000-visitor average. The weekly cycle breaks that assumption within a single week. A 5-day test could run Monday through Friday and never touch a Saturday or a Sunday, so each arm would be built entirely from weekday visitors and neither arm would see weekend behaviour.

For both arms to see the same mix of weekday and weekend visitors, the test has to run for at least one complete pass through the weekly cycle, seven days, not five.

Round the naive number of days up to the next whole number of business cycles. A business cycle is the stretch of time, seven days here, after which the traffic pattern repeats. If `cycle_length` holds the number of days in one cycle, the test's scheduled duration is `ceiling(naive_days / cycle_length) * cycle_length`.

Apply that to the checkout test's 5 naive days and its 7-day cycle.

```r
# Round the naive day count up to a whole 7-day business cycle
cycle_length <- 7
scheduled_days_checkout <- ceiling(naive_days_checkout / cycle_length) * cycle_length
scheduled_days_checkout
#> [1] 7
```

5 divided by 7 is less than 1, so `ceiling()` rounds that up to 1 whole cycle, and 1 times 7 is 7. The checkout test's schedule is 7 days, a full week, two days longer than the naive 5 from the closed-form division.

=== step === quiz
## Quick check: rounding to a whole cycle

A second product team runs a test on the same 7-day business cycle as the checkout page. Their sample size calculation gives a naive duration of 10 days, at the flat daily rate they expect to get. How many days should they schedule the test for?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- 10 days, since that is what the naive calculation gave. ::no
- 7 days, one business cycle, since that is the cycle length. ::no
- 14 days, two whole business cycles, since 10 days does not divide evenly into whole 7-day cycles. ::ok Right. `ceiling(10 / 7)` is 2, and 2 times the 7-day cycle is 14. Ten days would cut the second week off partway through, leaving each arm with an uneven mix of weekdays and weekend days, the same problem a 5-day checkout test would have run into.
- 11 days, one day more than the naive count, just to be safe. ::no `ceiling(10 / 7) * 7` is 14, not 11. Rounding up by a day or two does not guarantee every arm sees a full mix of weekdays and weekends. Only rounding up to a whole number of 7-day cycles does, and here that is 14 days, not 10, 7 or 11.

=== step === widget
## A traffic surge that reaches the count early

The 7-day schedule just set assumes the redesign arm gets its usual share of traffic every day. Suppose instead the product team emails its entire customer list the moment the test launches, to get people trying the new checkout page right away.

That email pushes the redesign arm's visitor count well past its usual level for three days: 4,900 visitors on day 1, 5,200 on day 2 and 4,700 on day 3.

Add those numbers up day by day, the running total that `cumsum()` computes in R. The redesign arm's cumulative visitor count reaches 4,900 after day 1, 10,100 after day 2 and 14,800 after day 3.

Compare that cumulative total, charted below, with the 14,751 the arm needs.

::widget chart-plotter {"data":[{"x":1,"y":4900},{"x":2,"y":10100},{"x":3,"y":14800}],"geoms":["line","bar"],"x":"day of the launch campaign","y":"cumulative visitors per arm"}

By day 3, the redesign arm's running count, 14,800, has already crossed the 14,751 visitors the sample size calculation said the arm needs. On paper, the arm has enough visitors three days into a test scheduled to run for seven.

=== step === concept
## Why hitting the count early is not permission to stop
::prose-only the two reasons rest entirely on the numbers already shown in steps 2, 3 and 6

The redesign arm crossing 14,751 visitors by day 3 looks like permission to call the test done early. It is not, for two separate reasons.

The first reason is about where those visitors came from. The checkout page's weekly pattern, 2,600 to 2,850 on weekdays and 3,900 to 3,950 on weekends, never included an email campaign. Days 1 to 3 of this test are the campaign's traffic, not the page's ordinary weekday and weekend mix, so stopping there would build the redesign arm almost entirely from one unusual event instead of the normal week the test is meant to capture.

The second reason has nothing to do with traffic. Checking the test's result every day and stopping the moment it looks good is a separate problem.

The test's significance level, 5% here, is the rate at which the team is willing to conclude the redesign worked when nothing had changed, and that rate only holds if the team checks the result once, at the end of the planned 7 days. If the team checks every day and stops as soon as one of those daily checks clears the significance threshold, the real chance of a false alarm across all those checks climbs well past 5%. Statisticians call this repeated peeking. The fix is to decide the test's duration in advance and look once, at the end of it.

So the checkout team keeps the test running to day 7, however fast the count arrived: the early days are not a fair sample of the business cycle, and stopping the moment a daily check looks good inflates the real false-positive rate above the 5% the team planned for.

=== step === quiz
## Quick check: the count that arrived early

By day 3, the email campaign has pushed the redesign arm's cumulative visitor count to 14,800, past the 14,751 the sample size calculation said the test needs. What should the team do?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Stop the test now, since the required count has been reached. ::no
- Stop the test now anyway, to avoid the risk of running it any longer than necessary. ::no
- Keep the test running to day 7, the full business cycle, because the first three days are the campaign's own traffic rather than the page's ordinary weekly mix, and stopping the moment the count looks good inflates the test's real false-positive rate above 5%. ::ok Right. The sample size calculation only set how many visitors the test needs, not which three days of visitors would do. Hitting the count early never changes either reason to keep running: the days are unrepresentative, and stopping at the first good-looking check breaks the 5% false-positive rate.
- Treat the early count as evidence the original sample size calculation was set too high. ::no A sample size of 14,751 is not wrong just because an unusual event made the count arrive sooner than the page's ordinary traffic would have. The campaign changed how fast the count arrived, not how many visitors a fair comparison of the two pages needs.

=== step === tryit
## Your turn: size and schedule the signup flow's test

A different team runs the same kind of test on the product's signup flow instead of checkout. Their sample size calculation says the test needs 8,158 visitors in each arm, and the signup flow gets 900 visitors per arm a day. Its business cycle is the same 7 days as checkout's.

The code block below still has the checkout test's numbers in it. Change `n_per_arm` to the signup flow's sample size and `daily_per_arm` to its daily rate, then press Run to get the naive number of days and the scheduled number of days this test needs.

```r
# Edit this to size and schedule the signup flow's test instead of checkout's
n_per_arm <- 14751
daily_per_arm <- 3000
cycle_length <- 7
naive_days <- ceiling(n_per_arm / daily_per_arm)
scheduled_days <- ceiling(naive_days / cycle_length) * cycle_length
naive_days
#> [1] 5
scheduled_days
#> [1] 7
```
::check {"regex": "(?=[\\s\\S]*n_per_arm\\s*<-\\s*8158)(?=[\\s\\S]*daily_per_arm\\s*<-\\s*900)", "gate": true, "difficulty": "intermediate", "ok": "Right: a naive 10 days, rounded up to 14, two full weeks, because 10 does not divide evenly into whole 7-day cycles.", "no": "Change n_per_arm to the 8158 visitors per arm the signup flow needs, and daily_per_arm to the 900 visitors per arm it gets a day. cycle_length stays at 7, the same business cycle checkout used."}
::solution
```r
# One way to edit it: the signup flow's own sample size and traffic rate
n_per_arm <- 8158
daily_per_arm <- 900
cycle_length <- 7
naive_days <- ceiling(n_per_arm / daily_per_arm)
scheduled_days <- ceiling(naive_days / cycle_length) * cycle_length
naive_days
#> [1] 10
scheduled_days
#> [1] 14
```

10 days is the naive answer that division alone gives. Rounding that up to a whole 7-day cycle pushes the schedule to 14 days, two full weeks, because 10 does not divide evenly into whole cycles the way the checkout test's 5 days rounded cleanly up to 7.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments](https://experimentguide.com/) - Kohavi, Tang and Xu (Cambridge University Press, 2020). The standard reference for experiment duration, weekly cycles and running a test for whole business cycles.
- [Peeking at A/B Tests: Why it matters and what to do about it](https://doi.org/10.1145/3097983.3097992) - Johari, Koomen, Pekelis and Walsh (KDD 2017). The standard analysis of how repeated significance checks inflate the false-positive rate.
- [Analytics-Toolkit.com](https://www.analytics-toolkit.com/) - Georgiev, the company behind *Statistical Methods in Online A/B Testing* (2019), a practitioner's treatment of test duration and the cost of stopping early.
- [Online Controlled Experiments and A/B Testing](https://doi.org/10.1007/978-1-4899-7687-1_891) - Kohavi and Longbotham, *Encyclopedia of Machine Learning and Data Mining* (2015). On primacy, novelty and weekly-cycle effects in experiment duration.

=== step === complete
## Recap: closed-form duration, the whole-cycle rounding rule, and an early count that is not a stop signal

On the checkout page's test, you worked through these points:

- A sample size divided by a daily traffic rate gives a naive number of days, a closed-form answer good enough for a meeting. For the checkout test, 14,751 visitors per arm divided by 3,000 a day rounds up to 5 days.
- That naive number has to round up again, to a whole number of business cycles, so every arm of the test sees the same mix of weekdays and weekends. For the checkout test, the 7-day cycle turned the naive 5 days into a scheduled 7.
- An early traffic surge, like the campaign that pushed the redesign arm's cumulative count to 14,800 by day 3, is never a reason to stop before the scheduled cycle ends. Those early days are not a representative slice of the business cycle, and stopping at the first good-looking check inflates the test's real false-positive rate past the 5% it was planned for.
