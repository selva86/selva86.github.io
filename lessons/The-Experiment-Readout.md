---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "6"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Equivalence-Testing-and-Reporting-a-Null.html"
course_next: "Communicating-to-Non-Technical-Stakeholders.html"
curriculum_id: "3.100.6"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 6: The Experiment Readout"
catalog_blurb: "Which chart, caveat and headline actually belong in an experiment readout."
description: "Northfield's badge test lifts order value by $3.10, but does that cover its $3.00 cost? Learn to build a readout with the one chart and caveat that belong."
keywords: "experiment readout, A/B test reporting, effect size reporting, confidence interval, practical significance, decision making, stakeholder communication, p-value reporting, data storytelling, reporting caveats"
mathjax: false
webr: true
---

=== step === cover
## The Experiment Readout

Today let's understand what belongs in an experiment readout, using one real test as the example throughout.

Northfield Outfitters, an online outdoor gear retailer, tested a free shipping badge on its product page against the old page, 2,400 checkout sessions on each side. The badge raised average order value from $46.00 to $49.10, a $3.10 lift. The 95% confidence interval on that lift runs $1.52 to $4.68, and p comes out below 0.001. The badge itself costs Northfield about $3.00 per order, since somebody has to pay for the free shipping.

Here is the actual readout Northfield's analyst sent to the team.

::widget doc-structure {"blocks":[{"type":"yaml","text":"test: Free shipping badge vs the old page\nmetric: average order value\nowner: Growth analytics"},{"type":"prose","text":"## Recommendation\n\nThe free shipping badge raised average order value from $46.00 to $49.10, a $3.10 lift (95% CI $1.52 to $4.68, p below 0.001) against a $3.00 shipping cost. Ship the badge."},{"type":"code","text":"ggplot(aov_data, aes(page, mean_aov)) +\n  geom_col()","chart":[{"x":"Old page","y":46.00},{"x":"Badge","y":49.10}]}]}

That readout has four parts: a header naming the test, a headline sentence with the number and the recommendation, one chart, and one caveat, all built from the numbers above.

=== step === concept
## What a readout actually has to do
::prose-only the point is what a readout is for, not a picture; the chart it eventually carries arrives in a later step

A readout is not the analysis itself. Northfield's actual test produced far more than four sentences and one chart. It produced raw checkout logs for every session, the full output of a t-test, and whatever else the analyst checked along the way.

So what is a readout, then? It is the small part of that analysis a decision maker actually needs, arranged in the order they need it. Someone who was not in the room while the test ran, maybe a product manager or a VP, should be able to read the readout alone and decide whether to ship the badge, without reopening the analysis or asking the analyst to explain it in a meeting.

That is the one job a readout has to do. Everything in it earns its place by serving that job, and anything that does not serve it does not belong, however interesting it might be to the person who ran the test.

=== step === widget
## The anatomy of a readout

Northfield's readout from the cover step has exactly four parts, and each one does a different job. The header names what was tested and who owns the result, so a reader knows what they are looking at before reading a word further. The headline states the result and the recommendation in one sentence, the part most readers will only ever read. The chart shows the one comparison the decision depends on, and the caveat states the one thing the numbers themselves leave unresolved.

Toggle between the source and the rendered view below to see all four parts, built from Northfield's own numbers.

::widget doc-structure {"blocks":[{"type":"yaml","text":"test: Free shipping badge vs the old page\nmetric: average order value\nowner: Growth analytics"},{"type":"prose","text":"## Headline\n\nAverage order value rose $3.10, from $46.00 to $49.10 (95% CI $1.52 to $4.68, p below 0.001) against a $3.00 shipping cost. Ship the badge."},{"type":"code","text":"ggplot(aov_data, aes(page, mean_aov)) +\n  geom_col()","chart":[{"x":"Old page","y":46.00},{"x":"Badge","y":49.10}]},{"type":"prose","text":"## Caveat\n\nThe 95% interval runs from $1.52 to $4.68, and that range includes the $3.00 shipping cost. So the data cannot say for certain that the lift covers what the badge costs."}]}

Four parts, each with one job: name the test, state the result, show the comparison, and flag what is still unresolved.

=== step === widget
## The headline: how much of the result to show

Northfield's test produced exactly one result. But that one result can be written up several different ways, and the write-up a reader sees changes what they can decide.

Here are the raw numbers behind it: a $3.10 lift, a 95% confidence interval of $1.52 to $4.68, a t-statistic of 3.84 on 4,798 degrees of freedom, p below 0.001, and Cohen's d of 0.11. Cohen's d is the lift divided by the $28.00 spread in order values, so it turns a dollar lift into a unit that can be compared across different metrics.

Pick whichever write-up you would put in a headline.

::widget report-four-ways {"studies":[{"label":"Northfield badge test","outcome":"average order value","unit":"dollars","n1":2400,"n2":2400,"m1":46.00,"m2":49.10,"sd":28.00,"mcid":3.00}],"start":0}

Whichever card you picked, every one of them describes the exact same test. What changes from card to card is how much of the result you were allowed to see.

The bare write-up only says the result was detectable. Adding Cohen's d says how big it is in a comparable unit, but still does not say whether $3.10 is worth having. The interval without p states the size of the lift and how uncertain it is, which is closer, but it still leaves out the one number the decision actually depends on: the $3.00 it costs to offer the badge.

Only the full write-up puts the interval next to that $3.00 cost. And once you do that, you can see something the first three write-ups hid: the interval runs from $1.52, which is below the cost, to $4.68, which is above it. So the full write-up is the only one that lets you check whether the lift actually clears what the badge costs, and that is the one that belongs in the headline.

=== step === quiz
## Quick check: the headline that belongs

Northfield's test came back with a $3.10 lift (95% CI $1.52 to $4.68), t(4798) = 3.84, p < 0.001, d = 0.11, against a $3.00 shipping cost. Which write-up belongs in the readout's headline?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The badge raised average order value significantly (p < 0.001). ::no This reads as complete, but it only says the lift was detectable. It does not say how big the lift is, or whether $3.10 actually clears the $3.00 it costs to offer the badge.
- The badge raised average order value significantly (Cohen's d = 0.11, p < 0.001). ::no Each of these says the result is real without saying whether the $3.10 lift actually covers the $3.00 it costs to deliver. Only the full write-up, with the confidence interval and the cost together, answers that.
- Average order value rose $3.10 (95% CI $1.52 to $4.68), t(4798) = 3.84, p < 0.001, d = 0.11, against a $3.00 shipping cost, and the interval runs from below that cost to above it. ::ok Right. The full write-up is the only one that lets you line the lift up against the $3.00 cost it has to clear.

=== step === concept
## The one chart that belongs

A readout gets exactly one chart, so that chart has to earn its place. The test it has to pass is simple: does the chart show the comparison the decision actually depends on, in the unit the decision is made in? For Northfield, the decision depends on comparing average order value in dollars against a $3.00 cost, so any chart that cannot be checked against that $3.00 number does not belong.

Three charts might tempt an analyst here, and each one fails that test. A funnel of the checkout steps, showing how many visitors reached each stage, says nothing about dollars. A daily time series of average order value over the two weeks of the test would show day to day noise, not the one number, $3.10, that the decision rests on. And a running p-value, plotted as the test collects more sessions, shows how the p-value moved over time, but a p-value is not a dollar amount and cannot be checked against a $3.00 cost either.

The chart that passes is a bar chart of average order value by page, in dollars.

Press Run to build it from Northfield's own numbers.

```r
# Plot average order value for the old page against the badge, in dollars
library(ggplot2)

aov_data <- data.frame(
  page = c("Old page", "Badge"),
  mean_aov = c(46.00, 49.10)
)

aov_data
#>       page mean_aov
#> 1 Old page     46.0
#> 2    Badge     49.1

ggplot(aov_data, aes(x = page, y = mean_aov)) +
  geom_col(fill = "#2563a8", width = 0.6) +
  labs(x = "Page", y = "Average order value (dollars)")
```

The two bars sit right next to each other in dollars, the same unit as the $3.00 cost. That is what makes this chart, and not the other three, something a reader can actually check the decision against.

=== step === concept
## The caveat that belongs

Every readout needs exactly one caveat, the thing the numbers themselves leave unresolved. For Northfield, that caveat comes straight out of the interval already on the page: $1.52 to $4.68.

The shipping badge costs about $3.00 per order. And $3.00 sits inside that interval, not outside it: the low end, $1.52, is below the cost, while the high end, $4.68, is above it. So the data cannot say for certain that the real lift covers what the badge costs. The true lift could be as small as $1.52, which would not cover the $3.00 cost, or as large as $4.68, which would cover it comfortably.

That is the one real caveat Northfield's readout needs: the interval straddles the cost, so shipping the badge is a bet that the true lift sits on the right side of $3.00, not a certainty.

=== step === concept
## The three caveats that don't
::prose-only the point is telling a grounded caveat from a boilerplate one by its wording, not a picture

Three other caveats show up in readouts all the time, and none of them belong in Northfield's. Seeing why each one fails is what tells a real caveat apart from a boilerplate one.

The first is that results may vary by region or by customer segment. Randomly assigning 2,400 sessions to each page already spreads regions and segments evenly across both groups, so this caveat is answered by the test's own design before the data even comes in.

The second is that past performance does not guarantee future results. That sentence is true of every single test ever run, which is exactly the problem: it says nothing about this particular test that would not apply to any other, so it gives the reader nothing to act on.

The third is a bare warning that statistically significant does not mean practically important. That is a fair thing to worry about in general. But Northfield's own caveat already says the same thing with real numbers attached: the interval reaches down to $1.52 against the $3.00 cost, so it already states exactly how much the result might fail to matter. Repeating the general warning on top of that adds nothing new.

=== step === widget
## Putting the readout together

Northfield now has everything a readout needs: a header naming the test, a headline that states the full result against the $3.00 cost, a bar chart of average order value in dollars, and one caveat grounded in the interval itself.

Put those four pieces together and here is the complete readout.

::widget doc-structure {"blocks":[{"type":"yaml","text":"test: Free shipping badge vs the old page\nmetric: average order value\nowner: Growth analytics"},{"type":"prose","text":"## Headline\n\nMean difference $3.10 (95% CI $1.52 to $4.68), t(4798) = 3.84, p below 0.001, d = 0.11, n = 2400 and 2400, against a $3.00 shipping cost. Recommendation: ship the badge."},{"type":"code","text":"ggplot(aov_data, aes(page, mean_aov)) +\n  geom_col()","chart":[{"x":"Old page","y":46.00},{"x":"Badge","y":49.10}]},{"type":"prose","text":"## Caveat\n\nThe 95% interval runs from $1.52 to $4.68, and that range includes the $3.00 shipping cost. So the data cannot say for certain that the lift covers what the badge costs."}]}

Notice what is missing from it. There is no funnel, no daily time series, no running p-value, no warning about regions or about past performance. Each of those was tested against the one question a readout has to answer, and each one failed it. What is left is the smallest readout that still lets someone who was not in the room make the ship or hold decision on their own.

=== step === quiz
## Quick check: picking the chart and the caveat

Brightleaf Market, a grocery delivery app, tests a one tap reorder button. Average order value rises by $2.10, with a 95% confidence interval of $0.80 to $3.40, against a $1.00 cost to build and maintain the feature. Which pair, the chart and the caveat, belongs in Brightleaf's readout?

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- A funnel chart of the checkout steps, with the caveat that results may vary by store. ::no A funnel of the checkout steps cannot be checked against a dollar cost, so it fails the chart test regardless of which caveat sits next to it.
- A daily time series of order value, with the caveat that past performance does not guarantee future results. ::no A daily time series shows day to day noise, not the one number the decision depends on, so it fails the same test a funnel does.
- A bar chart of average order value in dollars, with the caveat that the result is significant but might not be practically important. ::no Each of the other pairs uses a chart that cannot be checked against a dollar threshold, or a caveat that is true of every test and says nothing about this one. The only pair that belongs is the bar chart of order value in dollars, next to the caveat built from this test's own interval and cost: $0.80 to $3.40 against a $1.00 cost.
- A bar chart of average order value in dollars, with the caveat that the 95% interval runs $0.80 to $3.40, which straddles the $1.00 cost to build the feature. ::ok Right. The bar chart shows the decision's comparison in dollars, and the caveat is the one real thing this test's own numbers leave unresolved: the interval reaches down to $0.80, below the $1.00 cost, so the data cannot say for certain the lift covers it.

=== step === tryit
## Your turn: does the lift clear its own cost

Riverton Appliances ran a similar test: a 95% confidence interval of $2.69 to $5.31 on its lift, against a $2.50 cost to deliver whatever it tested. Complete the line below that checks whether even the low end of the interval clears that cost.

```r
# Riverton Appliances: check whether the lift clears the 2.50 dollar cost
ci_lo <- 2.69
ci_hi <- 5.31
mcid <- 2.50

cat("ci_lo = ", sprintf("%.2f", ci_lo), ", ci_hi = ", sprintf("%.2f", ci_hi), ", mcid = ", sprintf("%.2f", mcid), "\n", sep = "")

# Write one line: covers_cost <- TRUE if ci_lo is at or above mcid,
# FALSE otherwise. Press Check when you have it.
```
::check {"regex": "ci_lo\\s*>=\\s*mcid|mcid\\s*<=\\s*ci_lo", "gate": true, "difficulty": "intermediate", "ok": "Right: 2.69 is at or above 2.50, so even the worst case in Riverton's interval still clears its 2.50 dollar cost. That is the opposite situation from Northfield, where the interval's low end sat below the cost.", "no": "Write one line: covers_cost <- ci_lo >= mcid. That compares the interval's low end, 2.69, against the cost, 2.50."}
::solution
```r
# Riverton Appliances: check whether the lift clears the 2.50 dollar cost
ci_lo <- 2.69
ci_hi <- 5.31
mcid <- 2.50

cat("ci_lo = ", sprintf("%.2f", ci_lo), ", ci_hi = ", sprintf("%.2f", ci_hi), ", mcid = ", sprintf("%.2f", mcid), "\n", sep = "")
#> ci_lo = 2.69, ci_hi = 5.31, mcid = 2.50

covers_cost <- ci_lo >= mcid
covers_cost
#> [1] TRUE
```

=== step === concept
## References

- Kohavi, R., Tang, D. and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The standard reference for what belongs in a result write-up for a decision maker, including which caveats are worth stating.
- Wasserstein, R.L. and Lazar, N.A. (2016). [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108). The American Statistician, 70(2). On why a bare p-value does not tell a reader what a decision needs.
- Cumming, G. (2012). [Understanding The New Statistics: Effect Sizes, Confidence Intervals, and Meta-Analysis](https://www.routledge.com/Understanding-The-New-Statistics-Effect-Sizes-Confidence-Intervals-and-Meta-Analysis/Cumming/p/book/9780415879682). Routledge. The case for reporting an interval against a threshold instead of significance alone.
- Tufte, E.R. (1983). [The Visual Display of Quantitative Information](https://www.edwardtufte.com/book/the-visual-display-of-quantitative-information/). Graphics Press. On choosing the one chart that belongs over a decorative one.
- Cohen, J. (1988). [Statistical Power Analysis for the Behavioral Sciences](https://search.worldcat.org/title/17877467) (2nd ed.). Lawrence Erlbaum Associates. The standard reference for Cohen's d.

=== step === complete
## What you can do now with an experiment readout

You can now build and judge an experiment readout, not just a test result.

The headline states the whole result in the decision's own unit, checked against the number the decision actually depends on, not just whether the test cleared significance. Northfield's headline worked because it set the $3.10 lift and its interval right next to the $3.00 cost.

The one chart shows that same comparison, in the same unit, so a reader can check it with their own eyes. The one caveat is the thing the numbers themselves leave unresolved, not a general worry that could be pasted into any readout.

Everything else, a funnel, a time series, a running p-value, a warning about regions or about past performance, is decoration or boilerplate. It does not help the one person reading the readout make a decision, so it does not belong.
