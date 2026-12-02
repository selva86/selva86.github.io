---
title: "Experiment Trustworthiness Lesson 3: Twyman's Law"
catalog_blurb: "Why a surprising number is usually a mistake, and the checklist to find it."
description: "A checkout funnel's conversion rate jumps from an ordinary 3.24% to 9.80% overnight, and Twyman's law explains why to doubt that number before trusting it."
keywords: "Twyman's law, contaminated population, QA traffic contamination, metric sanity check, segment breakdown, instrumentation bug, double counting, outlier skew, experiment trustworthiness"
post_type: "LESSON"
curriculum_id: "3.40.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "3"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Internal-and-External-Validity.html"
course_prev: "Sample-Ratio-Mismatch.html"
---

=== step === cover
## Twyman's Law

Today let's understand Twyman's law, the rule that tells you which surprising number to check first, before you trust it.

A checkout funnel logs close to 20,000 visits a day. Across 13 ordinary days, its conversion rate always falls between 3.12% and 3.37%, averaging 3.24%.

Then, on day 14, right after a deploy, the funnel logs 20,400 visits and 2,000 conversions.

Plot the conversion rate for each of the 14 days and day 14 stands out immediately.

::widget chart-plotter {"data":[{"x":1,"y":3.26},{"x":2,"y":3.28},{"x":3,"y":3.17},{"x":4,"y":3.37},{"x":5,"y":3.22},{"x":6,"y":3.12},{"x":7,"y":3.30},{"x":8,"y":3.25},{"x":9,"y":3.20},{"x":10,"y":3.29},{"x":11,"y":3.24},{"x":12,"y":3.18},{"x":13,"y":3.28},{"x":14,"y":9.80}],"geoms":["line","bar","point"],"x":"day","y":"conversion_rate"}

Day 14 jumps to 9.80%, nearly three times the 3.12% to 3.37% band every other day sits inside. Is that a real jump in conversions, or is something wrong with how day 14 was measured? Twyman's law gives a blunt answer: any figure that looks interesting is usually wrong, and that is the question this lesson answers.

=== step === concept
## What Twyman's law actually says
::prose-only the claim stands on its own before the running example reopens

Twyman's law states that any figure that looks interesting or different is usually wrong (Kohavi, Tang and Xu, 2020).

That does not mean every big number is fake. It is a prior, a rule about where to spend your checking effort first, not a verdict that settles the question by itself. A genuinely large effect and a broken number both happen in real data, and Twyman's law simply says which one deserves the first look.

The checkout funnel's jump to 9.80% on day 14 is exactly the kind of number this law is about.

=== step === concept
## Why the exciting number is the one to doubt first
::prose-only reasoning over the numbers already shown on the cover

A team watching a funnel like this one glances at dozens of metrics and segments every day. Among all of those glances, a true large change, a conversion rate that genuinely triples overnight, is rare.

A mechanical slip is not rare. A bug, a changed definition, or a batch of the wrong traffic mixed in happens often, and it tends to produce exactly this kind of outlier: a number that jumps far outside its normal range for no business reason anyone can point to.

Day 14's 9.80% sits nowhere near the 3.12% to 3.37% band the other 13 days held. That gap, on its own, before anything else gets checked, is the first piece of evidence that something mechanical broke, not that conversions genuinely tripled overnight.

=== step === concept
## The standard culprits behind a surprising number
::prose-only a plain list with one concrete tell per culprit, no widget needed

Most mechanical breaks that produce a number like day 14's conversion rate fall into five familiar shapes.

1. **An instrumentation bug.** A tracking event fires for the wrong action, or it fires twice for the same action. Either way, the count rises for reasons that have nothing to do with how many people actually did the thing being measured.
2. **A contaminated population.** Traffic that should never be counted as a real user, bot traffic, QA accounts, or a company's own staff, gets mixed into the real user count. Every one of those extra counts looks identical to a genuine one in the raw numbers.
3. **A changed metric definition.** What counts as a conversion, or what counts as an active user, quietly shifts. The new number ends up measuring something slightly different from what the old number measured, even though both still carry the same name.
4. **Double counting across a boundary.** A timezone or a date rollover counts one real session on two separate days. The same activity shows up twice in the data instead of once.
5. **One outlier skewing an aggregate.** A single huge session, or one very active user, dominates a sum or an average. The aggregate moves because of that one case, not because of a broad shift across everyone it is supposed to represent.

=== step === widget
## Where the checkout spike's 2,000 conversions came from

Day 14 logged 2,000 conversions in total. Break that number down by where each conversion actually came from, and the cause shows up immediately.

Here is day 14's 2,000 conversions split by source.

::widget styled-table {"cols":["source","conversions logged","share of day 14 total"],"rows":[["Organic customers",640,"32.0%"],["QA load-test script",1360,"68.0%"]],"title":"Where day 14 conversions actually came from","note":"The QA team ran its load-test script against the live checkout success page right after the deploy."}

Only 640 of those 2,000 conversions came from organic customers actually buying something. The other 1,360 came from a QA load-test script that, right after the deploy, hit the checkout success page directly. It skipped the cart and the payment steps a real purchase goes through, yet each hit still logged as a conversion event.

That is a contaminated population: traffic that should never count as a real customer, here the QA script, got mixed directly into the real customer count. The QA script's hits make up 68.0% of day 14's recorded conversions, more than double the real customers' share.

=== step === quiz
## Quick check: which culprit produced this spike?

Match the checkout funnel's day 14 spike to the culprit that actually produced it.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- An instrumentation bug: the conversion event fired twice for every real purchase on day 14. ::no
- A contaminated population: the QA script's hits got logged as if they came from real customers. ::ok Right. The QA team's own traffic got mixed into the real customer count, which is exactly what a contaminated population looks like.
- A changed metric definition: what counts as a conversion was redefined right before the deploy. ::no
- One outlier skewing the aggregate: a single huge session accounted for most of day 14's conversions. ::no The spike did not come from a redefinition. Nothing about what counts as a conversion changed. It also did not come from an instrumentation bug, since the event did not fire twice, it fired once for every QA hit, and it did not come from one outlier either, since 1,360 separate script hits is not one large session. It came from a contaminated population: the QA script's traffic mixed into the real customer count.

=== step === concept
## The real rate, once the QA hits come out

Pull the QA script's hits back out of day 14's count and see what the checkout funnel's conversion rate actually was.

```r
# Recompute day 14's conversion rate once the QA script hits are removed
day14_visits <- 20400
day14_conversions <- 2000
qa_script_hits <- 1360

recorded_rate <- round(100 * day14_conversions / day14_visits, 2)
real_conversions <- day14_conversions - qa_script_hits
real_rate <- round(100 * real_conversions / day14_visits, 2)

cat(sprintf("recorded rate: %.2f percent\n", recorded_rate))
cat(sprintf("real conversions: %d\n", real_conversions))
cat(sprintf("real rate: %.2f percent\n", real_rate))
#> recorded rate: 9.80 percent
#> real conversions: 640
#> real rate: 3.14 percent
```

The recorded rate, 9.80%, is what day 14 showed before anyone looked inside it. Subtract the 1,360 QA script hits from the 2,000 recorded conversions and only 640 real conversions are left. Divide those 640 by the same 20,400 visits and the real rate comes out at 3.14%, squarely inside the 3.12% to 3.37% band the other 13 days held.

The spike was never there. Once the QA script's hits are removed, day 14 looks exactly like every other ordinary day.

=== step === widget
## Reading the spike against 14 days of ordinary variation

Plot the same 14 days twice: once with day 14 at its recorded 9.80%, and once with day 14 corrected to 3.14%.

::widget chart-plotter {"data":[{"x":1,"y":3.26,"fill":"recorded"},{"x":2,"y":3.28,"fill":"recorded"},{"x":3,"y":3.17,"fill":"recorded"},{"x":4,"y":3.37,"fill":"recorded"},{"x":5,"y":3.22,"fill":"recorded"},{"x":6,"y":3.12,"fill":"recorded"},{"x":7,"y":3.30,"fill":"recorded"},{"x":8,"y":3.25,"fill":"recorded"},{"x":9,"y":3.20,"fill":"recorded"},{"x":10,"y":3.29,"fill":"recorded"},{"x":11,"y":3.24,"fill":"recorded"},{"x":12,"y":3.18,"fill":"recorded"},{"x":13,"y":3.28,"fill":"recorded"},{"x":14,"y":9.80,"fill":"recorded"},{"x":1,"y":3.26,"fill":"cleaned"},{"x":2,"y":3.28,"fill":"cleaned"},{"x":3,"y":3.17,"fill":"cleaned"},{"x":4,"y":3.37,"fill":"cleaned"},{"x":5,"y":3.22,"fill":"cleaned"},{"x":6,"y":3.12,"fill":"cleaned"},{"x":7,"y":3.30,"fill":"cleaned"},{"x":8,"y":3.25,"fill":"cleaned"},{"x":9,"y":3.20,"fill":"cleaned"},{"x":10,"y":3.29,"fill":"cleaned"},{"x":11,"y":3.24,"fill":"cleaned"},{"x":12,"y":3.18,"fill":"cleaned"},{"x":13,"y":3.28,"fill":"cleaned"},{"x":14,"y":3.14,"fill":"cleaned"}],"geoms":["line","bar","point"],"x":"day","y":"conversion_rate"}

Switch to the point geom and read the Pearson r the widget reports in the corner: about 0.30 between day and rate, across all 28 points on the chart, both series together. That reads as if the conversion rate were climbing over the two weeks, when 27 of those 28 points show nothing of the sort.

See how much of that 0.30 comes from the one recorded, contaminated point by computing the same correlation with it and without it.

```r
# Compute the day-vs-rate correlation across both series, with and
# without day 14's recorded (contaminated) point
day <- rep(1:14, 2)
rate <- c(3.26, 3.28, 3.17, 3.37, 3.22, 3.12, 3.30, 3.25, 3.20, 3.29, 3.24, 3.18, 3.28, 9.80,
          3.26, 3.28, 3.17, 3.37, 3.22, 3.12, 3.30, 3.25, 3.20, 3.29, 3.24, 3.18, 3.28, 3.14)

with_spike <- round(cor(day, rate), 2)
keep <- !(day == 14 & rate == 9.80)
without_spike <- round(cor(day[keep], rate[keep]), 2)

cat(sprintf("correlation with the contaminated point: %.2f\n", with_spike))
cat(sprintf("correlation with that point removed: %.2f\n", without_spike))
#> correlation with the contaminated point: 0.30
#> correlation with that point removed: -0.18
```

One point out of 28 swings the correlation from 0.30 to -0.18. A single bad number does not just distort the day it sits on. It can distort what a chart or a summary statistic says about the entire series around it.

=== step === concept
## The habit: a short checklist before you celebrate anything
::prose-only the checklist restates the culprits and the band as one ordered routine

Before trusting a surprising number, run it through five questions.

1. Did the metric's definition change?
2. Did the population change: bots, QA traffic, or internal staff mixed into real users?
3. Is there double counting across a boundary, a timezone or a date rollover?
4. Does one outlier dominate the aggregate?
5. Does the number sit outside the band ordinary days actually show?

Skipping this checklist costs you either way. You might launch on a win that was never there, or kill a feature over a loss that was never real either. Running the checklist costs a few minutes against a segment breakdown, the same kind you just worked through for the checkout funnel.

=== step === quiz
## Closing quiz: Twyman's law in a new case

Try the checklist on a case that has nothing to do with checkout funnels. A mobile app's weekly active users count normally sits around 40,000. Then, the same week the data team ships a change to how active is measured, counting a push notification open as active and not just an actual app open, the count jumps to 81,000.

Which culprit produced this jump?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- A contaminated population: a flood of bot accounts started opening the app that week. ::no
- An instrumentation bug: the active event started firing twice for every app open. ::no
- A changed metric definition: counting a push notification open as active, not just an app open, changes what the metric measures without any real change in behavior. ::ok Right. Active users did not actually double. The metric itself now counts a broader action, so the jump sits in the definition, not in behavior.
- One outlier skewing the aggregate: a single account accounted for the extra 41,000 active users. ::no A single point can swing a correlation reading, as the day 14 chart showed earlier, but it cannot manufacture 41,000 extra active users across a whole week on its own. It is also not a contaminated population or a duplicated event, since nothing suggests outside traffic or a doubled count. The real cause is that active itself was redefined.

=== step === tryit
## Your turn: find the real rate behind a new spike

A newsletter's confirmation page normally converts about 3.00% of its 15,000 daily visits. One day it logs 1,350 confirmations, 9.00%, and 900 of those confirmations came from an uptime-monitoring bot pinging the confirmation URL directly.

Subtract the bot hits from the recorded confirmations, divide by the day's visits, and multiply by 100 to find the real confirmation rate.

```r
# A newsletter confirmation page normally converts about 3.00% of its
# 15,000 daily visits. One day it logs 1,350 confirmations, of which 900
# came from an uptime-monitoring bot pinging the confirmation URL.
# Compute the real confirmation rate once the 900 bot hits are
# subtracted from the 1,350 recorded confirmations. Press Run and Check.
```
::check {"regex": "(?=[\\s\\S]*1350)(?=[\\s\\S]*900)(?=[\\s\\S]*15000)(?=[\\s\\S]*/)", "gate": true, "difficulty": "intermediate", "ok": "Right. The expression comes out at 3.00 percent, back at the baseline this newsletter ordinarily holds. The uptime bot inflated the recorded number, the same mechanism as the QA script in the checkout funnel, just a different source of contamination.", "no": "Subtract the 900 bot hits from the 1350 recorded confirmations, then divide by the 15000 visits and multiply by 100: (1350 - 900) / 15000 * 100."}
::solution
```r
# Compute the real confirmation rate once the bot hits are removed from
# the day's 1,350 recorded confirmations
real_confirmations <- 1350 - 900
real_rate <- round(100 * real_confirmations / 15000, 2)
cat(sprintf("real confirmations: %d\n", real_confirmations))
cat(sprintf("real rate: %.2f percent\n", real_rate))
#> real confirmations: 450
#> real rate: 3.00 percent
```

The bot's 900 hits were a third of the day's recorded confirmations, enough to turn an ordinary 3.00% into a false 9.00%. Remove them and the real rate lands right back at 3.00%, exactly where every ordinary day sits.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The chapter on trust that states Twyman's law and places a pipeline check before any metric is read.
- Dmitriev, P., Gupta, S., Kim, D. W., and Vaz, G. (2017). [A Dirty Dozen: Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments](https://doi.org/10.1145/3097983.3098024). KDD 2017. The catalogue of pitfalls this lesson's standard culprits are drawn from.
- Crook, T., Frasca, B., Kohavi, R., and Longbotham, R. (2009). [Seven Pitfalls to Avoid when Running Controlled Experiments on the Web](https://exp-platform.com/seven-pitfalls/). KDD 2009.
- Kohavi, R. and Longbotham, R. (2017). Online Controlled Experiments and A/B Testing. Encyclopedia of Machine Learning and Data Mining.

=== step === complete
## Quick recap

Run back through what the checkout funnel's day 14 spike taught you.

- **Twyman's law** says any figure that looks interesting or different is usually wrong. It is a prior for where to check first, not a verdict, since a real large effect and a broken number both happen in real data.
- A broken number almost always traces to one of five **standard culprits**: an instrumentation bug, a contaminated population, a changed metric definition, double counting across a boundary, or one outlier skewing an aggregate. Here it was a contaminated population, a QA load-test script whose hits made up 68.0% of day 14's recorded conversions.
- The **real rate** is what is left once the contamination is removed. Day 14's recorded 9.80% became a real rate of 3.14% once the 1,360 QA script hits came out, squarely inside the 3.12% to 3.37% band the other 13 days held.
- The **habit** is a five-question checklist, run before trusting any surprising number: the metric's definition, the population, double counting, one outlier, and whether the number sits outside its ordinary band.
