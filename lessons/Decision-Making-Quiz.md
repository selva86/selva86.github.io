---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "11"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Research-Ethics-in-Product-Experimentation.html"
course_next: ""
curriculum_id: "3.100.11"
lesson_access: "pro"
lesson_kind: "quiz"
title: "Decision Making and Communication Lesson 11: Quiz"
catalog_blurb: "Ten decision and communication skills checked on one company's own experiments."
description: "Fernbridge runs six product experiments at once. Ten questions and two R exercises cover effect size, decision theory, Bayesian testing and research ethics."
keywords: "effect size, Cohen's d, statistical significance, practical significance, decision theory, expected loss, Bayesian A/B testing, equivalence testing, experiment readout, stakeholder communication, launch review, meta-analysis, research ethics, A/B testing"
mathjax: false
webr: true
---

=== step === cover
## Quiz

Today let's put ten decision and communication skills from this section to work on one running case.

Fernbridge is a meal-kit delivery company, and it has six product experiments running at once. Here is what this quiz carries through them, one skill at a time:

- Absolute lift, relative lift and the standardised effect sizes that can mislead a comparison between two different metrics.
- Statistical significance read against a practical bar set before a test ever ran.
- Decision theory's expected loss, where a real, significant lift can still lose to a large enough asymmetric cost.
- Bayesian A/B testing's direct probability that one version beats another.
- Equivalence testing against a margin set in advance.
- The four-part experiment readout.
- Writing one result honestly for an engineer, a product manager and an executive.
- The six checks a trustworthy launch review runs, in order.
- Pooling past experiments into one estimate, and a win rate.
- The three tests, consent, risk, reversibility, that decide whether a test should run at all.

The last two steps are live R, where you recompute Fernbridge's own expected loss and its own Bayesian update yourself.

=== step === widget
## Effect size: absolute lift, relative lift and the standardised size

Fernbridge's first experiment tests a self-serve Skip-a-Week pause feature against its old support-ticket flow, 5,000 subscribers in each arm. Day-90 retention moved from 60.0% in the old flow to 63.0% with Skip-a-Week. Weekly orders per subscriber moved from 1.80 to 1.95.

Start with the plain numbers. Retention's absolute lift is 3.0 percentage points, and its relative lift is 5.0%, the 3.0-point rise divided by the 60.0% starting point. Weekly orders moved by 0.15, a relative lift of 8.33%, the 0.15 rise divided by the 1.80 starting point.

Those two lifts sit on different scales, points for retention, orders for weekly orders, so they cannot be compared directly. Standardising each one against its own spread puts them on one common scale. For a proportion like retention, that standardised size is called Cohen's h, and it comes out to 0.0617. For a continuous metric like weekly orders, it is Cohen's d, and it comes out to 0.15.

Here is both standardised sizes side by side.

::widget chart-plotter {"data":[{"x":"Retention, standardised (h)","y":0.0617,"fill":"Retention"},{"x":"Weekly orders, standardised (d)","y":0.15,"fill":"Weekly orders"}],"geoms":["bar"],"x":"metric","y":"standardised effect size"}

Weekly orders' 0.15 is about 2.4 times bigger than retention's 0.0617. But retention is the metric that actually keeps a subscriber paying every month, and weekly orders is a smaller side effect of the same feature.

[KEY INSIGHT]
A standardised effect size tells you how far a metric moved relative to its own typical spread. It never tells you which metric matters more to the business. That judgment has to come from somewhere else, not from the size of the standardised number.

=== step === quiz
## Why the bigger standardised number isn't the bigger effect

Cohen's d for weekly orders comes out to 0.15, about 2.4 times bigger than Cohen's h for retention, 0.0617. Does the bigger standardised number mean the orders lift is the more important result for Fernbridge?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- No. Retention is the metric that actually keeps a subscriber paying, and a standardised size only says how far a metric moved relative to its own spread, not which metric matters more to the business. ::ok Right. Cohen's h and Cohen's d both measure distance from zero in units of each metric's own spread. Neither one carries any information about which outcome actually drives Fernbridge's revenue.
- Yes. The bigger standardised number always marks the effect that matters more. ::no 0.15 being bigger than 0.0617 says the orders lift moved further from zero relative to its own spread. It says nothing about which outcome, orders or retention, actually matters more to Fernbridge's revenue.
- There is no way to compare them. A proportion's standardised size and a continuous metric's standardised size are never on the same scale. ::no Cohen's h and Cohen's d are both built to put different kinds of metrics, a proportion and a continuous one, on the same standardised footing. That is the whole point of standardising them: it makes a direct comparison possible, not impossible.
- Yes, because Cohen's d only comes out bigger than Cohen's h when the underlying test ran on a bigger sample. ::no Cohen's h and Cohen's d measure how far an effect sits from zero relative to its own spread, not the number of subscribers behind the test. A bigger standardised size says the orders metric moved further from its own typical scatter. It says nothing about sample size, and nothing about which outcome, orders or retention, matters more to Fernbridge's revenue.

=== step === quiz
## Statistical significance against a practical bar

Fernbridge set a bar before running the Skip-a-Week test: the feature needs to lift day-90 retention by at least 1.5 percentage points to cover what it costs to build and maintain. That bar was fixed in advance, before anyone looked at the results.

The test itself came back strong. A two-proportion test on the retention counts, 3,000 of 5,000 subscribers retained in the old flow against 3,150 of 5,000 with Skip-a-Week, gives z = 3.08 and p = 0.002. The 95% confidence interval for the lift runs from 1.09 to 4.91 percentage points.

The point estimate, 3.0 points, clears the 1.5-point bar twice over. But the interval's low end, 1.09 points, still sits just under that bar. So the true lift could, in the worst case the data allows, fall short of covering what Skip-a-Week costs to maintain.

Is the result settled?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Yes. p = 0.002 is comfortably below 0.05, so the lift is real and settled. ::no p = 0.002 does say the 3.0-point lift is very unlikely to be pure chance. But statistical significance is a separate question from practical significance, whether the lift, once real, clears the 1.5-point bar with confidence. The interval's low end still falls under that bar.
- Not fully. The point estimate, 3.0 points, clears the 1.5-point bar twice over, but the interval's low end, 1.09 points, sits just under it, so the true lift could still fall short of covering the feature's upkeep. ::ok Right. A result can be statistically real and still practically uncertain. Here both are true at once: p = 0.002 rules out pure chance, and the interval's own low end still leaves room for a lift too small to clear the bar.
- No. Since the interval dips under the bar at its low end, the feature should be shelved outright. ::no The interval dipping under the bar at one end does not mean the feature should be shelved outright either. It means the data cannot yet rule out a lift too small to cover the upkeep cost, which calls for a closer look, not an automatic no.
- Yes, because a 3.0-point lift is always practically significant regardless of what bar was set. ::no A lift can be statistically real, which p = 0.002 already shows, without being practically settled. The practical question is whether the 1.5-point bar clears with confidence, and here the interval's low end, 1.09 points, still sits under that bar. So the result is real but not yet settled either way.

=== step === quiz
## Decision theory: when a significant lift still loses

Fernbridge's second experiment is a renewal nudge banner, tested on 1,200 subscribers per arm. Average renewal payment moved from $86.00 to $89.50, pooled standard deviation $40.00. That gives z = 2.14 and p = 0.032: a real, statistically significant result.

But shipping the banner carries a risk. If the true lift actually turns out to be zero or negative, a badly timed nudge can trigger a billing-compliance incident across every renewing subscriber, priced at $1,000,000. Holding the banner back, on the other hand, costs $12,000 in foregone revenue for one renewal cycle, if the lift is in fact real.

Decision theory turns this into one number for each action: the expected loss, the cost of being wrong multiplied by how likely that wrong outcome actually is. Call q the probability that the true lift is zero or negative. From z = 2.14, q works out to 0.016, not zero, but small.

Expected loss from shipping is q times the cost of shipping wrong: 0.016 times $1,000,000, about $16,044. Expected loss from holding is 1 minus q times the cost of holding wrong: 0.984 times $12,000, about $11,807. Holding's expected loss is the smaller of the two.

What is the lower-expected-loss call?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Ship. A significant result with q this small, 0.016, means the lift is essentially certain to be real. ::no q = 0.016 does mean the lift is very likely real. But "likely real" is not the same question as "worth shipping once you weigh the cost of being wrong." Multiplying that small probability by a cost as large as $1,000,000 can still outweigh the alternative.
- Hold. Expected loss from shipping, q times the $1,000,000 cost, comes to about $16,044, more than holding's expected loss of about $11,807, even though q itself is small. ::ok Right. A small probability times a large enough cost can still beat a bigger probability times a small cost. That is exactly the trap here: the significant, real lift still loses once the asymmetric cost of being wrong is weighed in.
- Ship. The $1,000,000 figure only matters once the lift itself actually turns out to be negative, which has not happened yet. ::no Expected loss weighs a cost by how likely it is to happen, not by waiting to see if it happens. q = 0.016 already prices in the chance the lift is zero or negative, so the $1,000,000 figure is doing real work in the computation right now, before any outcome is known.
- Hold, but only because $1,000,000 is a bigger number than $12,000, regardless of how likely each outcome actually is. ::no Expected loss multiplies each cost by the probability it actually applies. It is not just a comparison of the two raw dollar figures. Shipping's expected loss is q, 0.016, times $1,000,000, about $16,044. Holding's is 1 minus q, 0.984, times $12,000, about $11,807. Holding wins because that weighted figure is smaller, not because $1,000,000 looks bigger on its own.

=== step === widget
## Bayesian A/B testing: updating the upsell button's prior

Fernbridge's renewal nudge banner also carries an Add-a-Box upsell button. Its click rate moved from 180 of 1,200 subscribers, 15.0%, to 204 of 1,200, 17.0%, when the button's wording changed.

Fernbridge keeps a running prior for this button's click rate, Beta(30, 170), built from its own history of upsell tests. That prior's mean sits at 30 divided by 200, 15%, close to what the old wording was already getting. Updating that prior with each arm's own counts gives the posterior for the old wording, Beta(210, 1190), and the posterior for the new wording, Beta(234, 1166).

Simulating draws from both posteriors and counting how often the new wording's draw beats the old wording's draw puts P(B beats A) at about 0.89.

The widget below draws its own generic prior and data to show how a Beta-Binomial update moves as more data arrives. Map its prior mean and confidence onto Fernbridge's 15% historical rate and its Beta(30, 170) prior, and its data average and n onto the upsell test's own 180-of-1200 and 204-of-1200 counts.

::widget bayes-update {}

Fernbridge's own informed prior gave 0.89. Running the same update with a flat Beta(1, 1) prior, one that assumes nothing about the button's history, barely moves that number, to about 0.91. The two land close together because 1,200 visitors per arm is enough data to swamp almost any reasonable starting prior.

=== step === quiz
## Reading P(B beats A) correctly

The simulation puts P(B beats A) at about 0.89 using Fernbridge's own Beta(30, 170) prior, and about 0.91 using a flat Beta(1, 1) prior. What is the right way to read that 0.89?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- B's click rate is 89% higher than A's. ::no 0.89 is a probability about which rate is higher, not a percentage difference between the two rates. B's click rate, 17.0%, is about 2 points above A's 15.0%, a separate number from the 0.89 probability.
- There is about an 89% chance that B's true click rate is higher than A's, given the data and the prior. ::ok Right. P(B beats A) is a direct probability statement about which version's true rate is higher. It answers the exact question stakeholders usually think a p-value answers, properly, with the prior made explicit.
- The two priors landing so close together, 0.89 against 0.91, is just a coincidence; a different informed prior could easily have pulled the answer somewhere else entirely. ::no With 1,200 visitors per arm, the data itself carries most of the weight in the posterior, so a weak prior like Beta(1, 1) and an informed one like Beta(30, 170) land close together, 0.91 against 0.89. That is not a coincidence: it is exactly what happens when the sample is large enough to swamp the prior.
- Fernbridge's Beta(30, 170) prior is the only one worth trusting, so the flat prior's 0.91 should be thrown out. ::no Both priors are legitimate starting points, and the fact that they land close together, 0.89 against 0.91, is itself informative: it shows the 1,200 visitors per arm are doing almost all the work, so the final answer barely depends on which reasonable prior you started with. Neither number needs to be thrown out.

=== step === quiz
## Equivalence testing: a cheaper delivery partner

Fernbridge's third experiment switches to a cheaper delivery partner and checks whether it changes average order value, 2,500 orders per arm. Average order value moved from $52.00 to $51.90, pooled standard deviation $18.00.

An ordinary two-sided test on that difference gives p = 0.84, not significant. On its own, that only says the data cannot rule out zero difference. It says nothing about whether a difference big enough to matter has been ruled out too.

Before running the test, Fernbridge set a margin: any shift smaller than $1.00 either way counts as no real difference in average order value. The 90% confidence interval for the shift, -$0.94 to $0.74, sits entirely inside that $1.00 margin.

What does that combination actually show?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Not significant alone already proves the swap is safe to make. ::no "Not significant" only says the data could not rule out zero difference. It does not by itself rule out a difference big enough to matter. The equivalence test's own margin is what turns this into a real finding.
- The swap is shown equivalent, not merely undecided: the 90% interval falls entirely inside the pre-set $1.00 margin, a positive finding in its own right, not just the absence of a significant difference. ::ok Right. Equivalence testing turns "we could not find a difference" into "we can state the difference is smaller than the margin we care about." That is a stronger, more useful claim than a bare non-significant result.
- A narrower margin, say $0.50, would have made this result more trustworthy. ::no The margin is supposed to be set in advance to the size of difference Fernbridge actually cares about, not picked to make the interval look tighter after the fact. A narrower margin does not make a result more trustworthy; it changes what counts as practically different.
- The two numbers, p = 0.84 and the 90% interval, contradict each other, so neither can be trusted. ::no The two numbers are not in conflict: they are answering two different questions, and both point the same way here. p = 0.84 says an ordinary two-sided test cannot rule out zero difference. The 90% interval, -$0.94 to $0.74, sitting entirely inside the pre-set $1.00 margin, positively shows the swap is equivalent, not just that nothing was detected.

=== step === widget
## Building the experiment readout for Skip-a-Week

A readout has four parts:

- A header naming the test and its owner.
- A headline stating the result against the bar it is judged by.
- One chart, in the same unit as that bar.
- The one caveat the numbers actually leave unresolved.

Here is Skip-a-Week's own readout, built from the numbers already on this page: a 3.0-point retention lift, 95% CI 1.09 to 4.91, against the 1.5-point bar.

::widget doc-structure {"blocks":[{"type":"yaml","text":"test: Skip-a-Week self-serve pause vs the old support-ticket flow\nmetric: day-90 retention\nowner: Growth analytics"},{"type":"prose","text":"## Headline\n\nDay-90 retention rose 3.0 points, from 60.0% to 63.0% (95% CI 1.09 to 4.91 points, z = 3.08, p = 0.002) against a 1.5-point bar."},{"type":"code","text":"ggplot(skipaweek_retention, aes(arm, retention_pct)) +\n  geom_col()","chart":[{"x":"Control","y":60.0},{"x":"Skip-a-Week","y":63.0}]},{"type":"prose","text":"## Caveat\n\nThe 95% interval runs from 1.09 to 4.91 points, and the low end of that range sits under the 1.5-point bar. So the data cannot yet say for certain that the lift clears what the feature costs to maintain."}]}

The chart is a bar of retention by arm, in percentage points, the same unit the 1.5-point bar is stated in. Any other chart, say, one that diagrams how the pause flow works, answers a different question than the one this readout exists to settle.

The caveat names the one thing the numbers actually leave open: the interval's own low end still sits under the bar. A caveat that raises something the data never measured, like regional variation, would not be honest, because nothing in this test checked for that.

=== step === quiz
## Which chart and caveat belong in the readout

Skip-a-Week's readout needs one chart and one caveat. Which pair actually belongs?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- A bar chart of retention by arm, in percentage points, the same unit as the 1.5-point bar, and the caveat that the interval's low end, 1.09 points, still sits under that bar. ::ok Right. The chart shows the metric the decision actually rides on, in the bar's own unit. The caveat names the one thing the data genuinely leaves unresolved, not something invented after the fact.
- A diagram of the pause flow's own steps, so readers can see how the feature works, and the same caveat about the interval's low end. ::no A diagram of how the pause flow works belongs in a product spec, not a readout. A readout's one chart should show the metric the decision rides on, retention by arm, in the same unit as the bar it is being judged against.
- The retention bar chart, and a caveat that results may vary by region. ::no The chart choice is right, but a caveat has to name the one thing the data actually leaves unresolved. Nothing in this test measured anything by region, so that caveat is invented, not real. The genuine caveat is that the interval's own low end, 1.09 points, still sits under the 1.5-point bar.
- A diagram of the pause flow's own steps, and a caveat that results may vary by region. ::no Both parts are wrong here. The chart needs to show the metric the decision rides on, retention by arm in percentage points, not a diagram of how the feature works. And the caveat has to name something the data actually left unresolved, which is the interval's low end, 1.09 points, sitting under the 1.5-point bar, not an untested claim about regional variation.

=== step === widget
## The same result, written three ways

The same Skip-a-Week result, a 3.0-point retention lift against a 1.5-point bar, needs to reach three different readers without a single fact changing between the three write-ups.

- For an engineer, keep every figure: z = 3.08, p = 0.002, the 95% CI 1.09 to 4.91 points, n = 5,000 per arm.
- For a product manager, keep the lift and its interval sitting right next to the 1.5-point bar they are judged against.
- For an executive, state it plainly: the lift is real, but the data has not yet cleared the bar with certainty. Never "ship it everywhere," because the interval's own low end still falls short.

Switch between the four write-ups below, built from this same test.

::widget report-four-ways {"studies":[{"label":"Fernbridge Skip-a-Week test","outcome":"day-90 retention","unit":"percentage points","n1":5000,"n2":5000,"m1":60.0,"m2":63.0,"sd":48.99,"mcid":1.5}],"start":0}

Notice that every write-up agrees on the underlying fact. What changes is how much detail each reader needs to act on it, not the truth each one is being told.

=== step === quiz
## Writing one result for three readers

Which write-up is the honest one for an executive?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- "Skip-a-Week is a clear win. Ship it everywhere." ::no "Clear win, ship it everywhere" states more certainty than the data supports. The point estimate clears the 1.5-point bar, but the interval's low end still sits under it, so calling it settled misleads the one reader who will act on this line alone.
- "Retention rose from 60.0% to 63.0%." Nothing more is needed for an executive. ::no Quoting only the rounded retention figures, 60.0% to 63.0%, drops the one number an executive actually needs to judge it by: the 1.5-point bar the lift is being measured against. Without that bar, 60.0% to 63.0% says nothing about whether the feature is worth its upkeep.
- "The lift is real, 3.0 points, but the data has not yet cleared the 1.5-point bar with certainty: the interval's low end still falls under it." ::ok Right. This keeps the fact intact, the lift is real, while being honest about what is still uncertain, whether it clears the bar, in language an executive can act on without a statistics background.
- "z = 3.08, p = 0.002, 95% CI 1.09 to 4.91 points, n = 5,000 per arm." ::no Every one of these figures is exactly right, z, p, the interval, n, but this is the engineer's version, not the executive's. An executive needs the same underlying fact in plain language: the lift is real but has not yet cleared the bar with certainty, not a results table.

=== step === widget
## The six-check launch review: Skip-a-Week's confirmatory run

Before fully trusting Skip-a-Week's result, Fernbridge runs a separate confirmatory test, planned for 21 days at a 50/50 split, tracking the pause flow's own completion rate rather than the day-90 retention already read in earlier steps. The team ends up peeking at its dashboard every few days and stops the test early, at day 7.

Run the same six checks from the launch review against this confirmatory run.

::widget process-flow {"steps":[{"title":"Randomisation","sub":"the 50/50 split landed at 3,022 against 2,978, SRM Z = 0.57"},{"title":"Guardrails","sub":"the support-contact rate held steady in both arms"},{"title":"Statistical significance","sub":"the pooled completion-rate gap through day 7 comes back significant"},{"title":"How it was run","sub":"the team peeked at the dashboard repeatedly before stopping at day 7"},{"title":"Practical significance","sub":"the day 1 gap, 9.0 points, clears the 5-point bar easily"},{"title":"Durability","sub":"the gap fades to 4.7 points by day 7, under that same bar"}]}

Randomisation passes: Z = 0.57 is an ordinary wobble, nowhere near the broken-split range. Guardrails pass too: contacting support about the pause flow stayed just as rare in both arms.

Statistical significance also passes on the pooled numbers: through day 7, control's completion rate sits at 40.0% against treatment's 44.7%, a 4.7-point gap with z = 3.68, comfortably past the usual bar. Taken alone, that looks like a clean, significant win.

But two things undercut it. First, the day-by-day completion-rate gap has been shrinking the entire time:

| Day | Completion-rate gap (points) |
|---|---|
| 1 | 9.0 |
| 2 | 8.1 |
| 3 | 7.3 |
| 4 | 6.6 |
| 5 | 5.9 |
| 6 | 5.3 |
| 7 | 4.7 |

Day 1's gap, 9.0 points, clears this metric's own 5-point practical bar easily. By day 7, the gap has faded to 4.7 points, under that same bar. So durability fails: the effect that looked strong early is still shrinking, and nothing says it stops shrinking there.

Second, the team peeked at this test's dashboard repeatedly before stopping at day 7. Repeated peeking inflates the false-positive rate of the exact significance check that produced z = 3.68, so that check cannot be trusted regardless of what number it shows.

=== step === quiz
## Trust failure or worth failure: the right call on this run

Randomisation passes (SRM Z = 0.57), the support-contact guardrail passes, and the pooled completion-rate gap through day 7 looks significant. But the team peeked at this test's dashboard repeatedly before stopping it, and the day-by-day gap faded from 9.0 points on day 1 to 4.7 points by day 7, under this metric's 5-point bar. What is the right call?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Go ahead. Randomisation and the guardrail both passed, and that is what matters most. ::no Randomisation and the guardrail passing rules out two specific failures, a broken split and a hurt side metric, but it says nothing about whether the effect held up over the run or whether the significance check itself can be trusted. Both of those still need their own answer.
- Hold, but only because durability failed: the gap fell under the 5-point bar by day 7. ::no Durability failing, the gap fading to 4.7 points, under the 5-point bar, by day 7, is already enough to hold on its own. But it is not the only problem here: the repeated peeking means the significance check's own p-value cannot be trusted either, a second, separate failure sitting inside the same result.
- Hold. Durability already failed on its own, and the repeated peeking means the significance check itself cannot be trusted either, so there are two separate reasons to hold, not one. ::ok Right. A trust failure, peeking, and a worth failure, durability, can sit inside the very same result. Each one is enough to hold by itself, and this run has both.
- Go ahead. A pooled z of about 3.68 is large enough that the daily fade and the peeking do not matter. ::no A large pooled z does not repair either problem. The day-by-day fade shows the effect itself shrinking, which the one final number hides, and repeated peeking inflates the false-positive rate of exactly the significance check that z comes from. Both failures stand regardless of how big that one number looks.

=== step === widget
## Institutional memory: pooling four past tests

Fernbridge has run four past self-serve-flexibility tests before Skip-a-Week: Swap-a-Box, Change Delivery Day, Pause Subscription and Skip Next Box. Each measured its own retention lift, with its own confidence interval.

::widget forest-plot {"studies":[{"name":"Swap-a-Box","est":1.6,"lo":-1.6,"hi":4.8},{"name":"Change Delivery Day","est":3.0,"lo":0.7,"hi":5.3},{"name":"Pause Subscription","est":2.2,"lo":-1.2,"hi":5.6},{"name":"Skip Next Box","est":3.6,"lo":0.1,"hi":7.1}],"xlab":"retention lift (percentage points)","effect":"pts"}

Pooling the four by inverse-variance weighting, giving more say to the studies with narrower intervals, gives a pooled estimate of 2.64% (95% CI 1.16 to 4.12). Change Delivery Day carries the most weight in that pool, 41.6%, because it has the narrowest interval of the four, not because 3.0 is the biggest raw estimate. Skip Next Box's 3.6 is actually the biggest estimate, but its wider interval, 0.1 to 7.1, earns it far less weight, 17.4%.

Separately, Fernbridge's full log holds 65 checkout experiments in total, and 22 of them have ever shipped, a 33.8% win rate. That number answers a different question than the pooled estimate: not how big a typical lift tends to be, but how often a checkout idea makes it to shipping at all.

[NOTE]
The pooled 2.64% is a prior, a reasonable starting expectation built from Fernbridge's own history. It is not a replacement for Skip-a-Week's own measured 3.0-point result, which still comes from Skip-a-Week's own 5,000-subscriber test.

=== step === quiz
## What the pooled estimate and the win rate each answer

The four past self-serve-flexibility tests pool to 2.64% (95% CI 1.16 to 4.12), with Change Delivery Day carrying the most weight, 41.6%, and separately, 22 of 65 logged checkout experiments have ever shipped, a 33.8% win rate. What is the right way to use these two numbers?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The pooled 2.64% should replace Skip-a-Week's own 3.0-point result outright, since it draws on more data. ::no A pooled estimate from past, related tests is useful context, a prior, for judging a new result. It does not outrank or replace Skip-a-Week's own measured 3.0-point lift, which comes from Skip-a-Week's own data.
- The win rate and the pooled estimate answer the same question, so either one alone is enough. ::no 22 of 65, 33.8%, answers how often a checkout idea ships at all. The pooled 2.64% answers something different: how big the typical lift is among tests that did get measured. Knowing one does not tell you the other.
- The pooled estimate is a prior to weigh alongside Skip-a-Week's own result, not a replacement for it, and the win rate answers a separate question, how often a checkout idea ships at all, not how big any one lift tends to be. ::ok Right. Institutional memory works best as context next to a new result, not as a substitute for it, and a win rate and a pooled effect size are two different, equally useful numbers.
- Change Delivery Day carries the most weight because it had the biggest estimate among the four studies. ::no Change Delivery Day carries the most weight, 41.6%, because it has the narrowest confidence interval of the four studies, not the biggest estimate. Inverse-variance weighting favours precision over the size of the raw number. In fact, Skip Next Box has a bigger estimate and far less weight.

=== step === widget
## The three tests: a false low-stock badge

Fernbridge's growth team has proposed one more test: an "only 2 left this week" badge, shown to 200,000 weekly subscribers. The badge fires for 24,000 of them, a 12% trigger rate. But only 25% of those flagged genuinely have low stock, so 18,000 subscribers would see a false scarcity claim.

The harm this causes is that a subscriber pays an extra $12 for express shipping, based on a claim that was not true. That charge is refundable on request.

Run the three tests, consent, risk and reversibility, against this proposal.

::widget styled-table {"cols":["test","deceptive","serious risk","reversible","verdict"],"rows":[["Low-stock scarcity badge","yes","no","yes","needs ethics review"]],"title":"The low-stock badge against the three tests","note":"18,000 of 24,000 flagged subscribers see a false scarcity claim; the harm is a $12 express-shipping upgrade, refundable on request."}

Consent asks whether a subscriber would feel misled learning exactly how the badge was produced. Here the answer is yes: 18,000 of them would be shown a scarcity claim that is not true, with no disclosure. So the badge is deceptive.

Risk asks for the realistic worst case, and who it falls on. Here that is a $12 express-shipping charge, not a serious or lasting harm. Reversibility asks whether the harm undoes itself once the test stops. Here it does, because the $12 charge is refundable on request.

A test that is both seriously risky and irreversible gets blocked outright. This one is neither. But a test that is deceptive, even with no serious or lasting risk, still needs a closer look before it ships, which makes the right verdict needs ethics review, not a clean ship and not do not run.

=== step === quiz
## Consent, risk, reversibility: the right verdict on this badge

An "only 2 left this week" badge shows for 24,000 of 200,000 weekly subscribers, but only 25% of those flagged genuinely have low stock, so 18,000 subscribers see a false scarcity claim. The harm it causes is a $12 express-shipping upgrade, refundable on request. Running this through consent, risk and reversibility, what is the right verdict?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Do not run. Real money is changing hands, so this is too risky to test. ::no Real money changing hands is not by itself what blocks a test outright. Do not run is reserved for harm that is both serious and cannot be undone. Here the $12 charge is refundable on request, so it is neither.
- Ship. The harm is refundable, so there is nothing to review. ::no The harm being refundable means this is not a do not run case, but it does not clear the test either. The badge is still deceptive, 18,000 subscribers see a false scarcity claim with no disclosure, and that alone earns a closer look.
- Needs ethics review. The badge is deceptive, 18,000 subscribers see a false claim, but the harm it causes is neither serious nor lasting, since the $12 charge is refundable on request. ::ok Right. A test that is deceptive but carries no serious or lasting risk sits in the middle verdict: it does not clear instantly, and it is not a safety-driven do not run either.
- Do not run. Any test that involves a real dollar charge to the user automatically fails the reversibility test. ::no Reversibility asks whether the harm can be undone once it happens, not whether any money changed hands at all. A $12 charge that is refundable on request is, by definition, reversible. The actual issue here is that the badge is deceptive to 18,000 subscribers, which is why the right call is needs ethics review, not ship and not do not run.

=== step === concept
## Computing the expected loss of shipping and holding in R

Build the renewal-payment test's own numbers, the standard error, z, the p-value and q, then turn q and the two costs into both expected losses.

```r
# Compute the standard error, z, p-value, q and both expected losses for the renewal-payment test
n_arm <- 1200
mean_control <- 86.00
mean_treatment <- 89.50
pooled_sd <- 40.00

se <- sqrt(pooled_sd^2 / n_arm + pooled_sd^2 / n_arm)
z <- (mean_treatment - mean_control) / se
p_value <- 2 * pnorm(-abs(z))
q <- pnorm(-z)

cost_ship_wrong <- 1000000
cost_hold_wrong <- 12000
expected_loss_ship <- q * cost_ship_wrong
expected_loss_hold <- (1 - q) * cost_hold_wrong

round(c(se = se, z = z), 3)
#>    se     z 
#> 1.633 2.143 
round(c(p_value = p_value, q = q), 3)
#> p_value       q 
#>   0.032   0.016 
round(c(expected_loss_ship = expected_loss_ship, expected_loss_hold = expected_loss_hold), 2)
#> expected_loss_ship expected_loss_hold 
#>           16044.37           11807.47 
```

`se` combines both arms' spread the same way the earlier step described it, and `z` divides the observed gap by that spread. `pnorm(-z)` turns z into q, the probability the true lift is zero or negative, 0.016.

The last line is the actual decision. `expected_loss_ship` multiplies that small q by the large $1,000,000 cost of shipping a wrong lift, landing at $16,044.37. `expected_loss_hold` multiplies the much larger 1 minus q, 0.984, by the smaller $12,000 cost of holding back a real one, landing at $11,807.47. Holding's figure is the smaller of the two, so holding is the lower-expected-loss action, exactly matching the call made earlier by hand.

=== step === concept
## Updating the upsell prior and simulating P(B beats A) in R

Update Fernbridge's Beta(30, 170) prior with the upsell button's own click counts, then draw 200,000 samples from each posterior to simulate how often the new wording beats the old one.

```r
# Update the Beta(30, 170) prior with the upsell click counts and simulate P(B beats A)
set.seed(42)
prior_alpha <- 30
prior_beta <- 170

n_arm <- 1200
clicks_A <- 180
clicks_B <- 204

posterior_A <- c(alpha = prior_alpha + clicks_A, beta = prior_beta + (n_arm - clicks_A))
posterior_B <- c(alpha = prior_alpha + clicks_B, beta = prior_beta + (n_arm - clicks_B))

draws_A <- rbeta(200000, posterior_A["alpha"], posterior_A["beta"])
draws_B <- rbeta(200000, posterior_B["alpha"], posterior_B["beta"])

p_b_beats_a <- mean(draws_B > draws_A)

posterior_A
#> alpha  beta 
#>   210  1190 
posterior_B
#> alpha  beta 
#>   234  1166 
round(p_b_beats_a, 2)
#> [1] 0.89
```

The Beta-Binomial update just adds each arm's clicks to the prior's alpha, and each arm's non-clicks to the prior's beta. 180 clicks out of 1,200 turns Beta(30, 170) into Beta(210, 1190) for the old wording, and 204 clicks turns it into Beta(234, 1166) for the new one.

`rbeta()` draws 200,000 random values from each posterior, and `mean(draws_B > draws_A)` counts how often the new wording's draw actually came out higher. That share, 0.89, is the simulated P(B beats A), matching the number read off the widget two steps back.

=== step === complete
## Section complete

This quiz carried ten decision and communication skills through Fernbridge's six experiments and its 65-experiment log: reading an effect size without being misled by its standardised size, telling statistical significance apart from a practical bar, computing an expected loss that can flip a significant result, a Bayesian A/B test's direct probability, equivalence testing against a pre-set margin, the four-part readout, writing one result honestly for three different readers, the six-check launch review, pooling past experiments into a prior and a win rate, and the three tests that decide whether a proposed test should run at all.
