---
title: "Experiment Design and Power Lesson 10: Pre-Registration and the Analysis Plan"
catalog_blurb: "Why writing the plan before the data arrive stops multiple comparisons inflating your risk."
description: "Bramblewood pre-registers one checkout test, but its data allows fourteen comparisons. See why that turns a 5% risk into 51%, then corrects it with Bonferroni."
keywords: "pre-registration, analysis plan, multiple comparisons problem, false positive rate, Type I error, Bonferroni correction, p.adjust, researcher degrees of freedom, checkout completion rate, p-hacking, A/B testing, experiment design"
post_type: "LESSON"
curriculum_id: "3.30.10"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "10"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Experiment-Design-Quiz.html"
course_prev: "Overlapping-Experiments-Layers-and-Collisions.html"
---

=== step === cover
## Pre-Registration and the Analysis Plan

Today let's understand why writing down your analysis plan before the data arrive is what actually protects a test's result.

Bramblewood, an online furniture retailer, is replacing its four-step checkout with a single page. It sends 25,000 shoppers to each version over two weeks, 50,000 shoppers in total, chosen at random.

Before a single shopper visits either version, the team writes its plan down.

::widget doc-structure {"blocks":[{"type":"yaml","text":"experiment: One-page checkout vs four-step checkout\nprimary_metric: Checkout completion rate\nsample_size: 25,000 shoppers per arm\nduration: 2 weeks\nalpha: 0.05\ndecision_rule: Ship only if the lift is positive and significant"},{"type":"prose","text":"## The test\n\nBramblewood sends 25,000 shoppers to the existing four-step checkout and another 25,000 to the new one-page checkout, chosen at random, over two weeks. At the end of the two weeks, the team compares the two completion rates once, the way this plan says to."}]}

That is Bramblewood's whole plan: one metric, one comparison and one rule for what counts as a win, all fixed before anyone has seen a single result.

=== step === concept
## What a pre-registered analysis plan commits to
::prose-only points back at the plan already shown in the cover, no new visual needed

A pre-registered analysis plan is a written statement of exactly what you are going to test, decided and saved before you look at a single result. Bramblewood's plan fixes three things.

The first is the metric: checkout completion rate, and nothing else, is the number that decides this test. The second is the comparison: the one-page checkout against the four-step checkout, over these same 25,000 shoppers per arm, for these same two weeks. The third is the decision rule: ship only if the one-page checkout's completion rate comes back both higher and statistically significant at alpha = 0.05.

Once the two weeks are over and the real numbers exist, none of those three can move. The metric cannot quietly become average order value because completion rate came back flat. The comparison cannot narrow down to "the one-page checkout, but only on mobile" because that cut happens to look better. And the decision rule cannot loosen from "significant" to "directionally positive" because the real p-value came back at 0.07 instead of 0.03.

Fixing the three in advance is what keeps the test honest. Every choice that could bend toward a favourable result gets made before anyone knows what a favourable result would even look like.

=== step === concept
## Counting every comparison available on one dataset
::prose-only a markdown table carries the visual here, not a widget

Bramblewood's plan commits to testing exactly one of those three things. But the two weeks of data collected do not know that. Once the test ends, the same 50,000 shoppers and their checkout outcomes just sit there, and nothing stops anyone on the team from slicing that data a dozen different ways.

Here is every comparison available on that one dataset, beyond the pre-registered one.

| # | Comparison | Shoppers per arm |
|---|---|---|
| 1 | Completion rate (the pre-registered primary) | 25,000 |
| 2 | Time to checkout | 25,000 |
| 3 | Cart abandonment | 25,000 |
| 4 | Support tickets | 25,000 |
| 5 | Desktop shoppers | 11,000 |
| 6 | Mobile shoppers | 11,500 |
| 7 | Tablet shoppers | 2,500 |
| 8 | United States shoppers | 9,000 |
| 9 | United Kingdom shoppers | 5,000 |
| 10 | Canada shoppers | 3,000 |
| 11 | Australia shoppers | 2,000 |
| 12 | New customers | 10,000 |
| 13 | Returning customers | 15,000 |
| 14 | Weekday shoppers | 18,000 |

That is fourteen comparisons, each one a legitimate statistical test you could run on data Bramblewood already has. Three of them are other metrics the team also recorded: how long checkout took, how often a cart got abandoned, and how many support tickets came in. The rest are the same completion rate, recomputed inside a slice of the shoppers: by device, by country, by whether the shopper was new or returning, and by whether they shopped on a weekday.

Statisticians have a name for how much room this gives a team: the researcher's degrees of freedom, the number of comparisons available on a single dataset. Bramblewood's plan named one test. The data makes fourteen possible.

=== step === concept
## What happens when you run all fourteen
::prose-only the runnable simulation below carries the visual

In this lesson, Bramblewood's redesign truly changes nothing: both the one-page checkout and the four-step checkout convert shoppers at the exact same underlying rate, 22%. Every number from here on is simulated from that one shared rate, so you can watch exactly what fourteen comparisons do to data that you already know contains no real difference.

Run all fourteen comparisons from the table above, each one a two-proportion test comparing the one-page checkout's arm against the four-step checkout's arm, and see what comes back.

```r
# Simulate Bramblewood's 14 available comparisons, all under the SAME shared completion
# rate in both arms, so every "significant" result here is a false positive by construction
segments <- c("Completion rate (primary)", "Time to checkout", "Cart abandonment",
              "Support tickets", "Desktop", "Mobile", "Tablet", "United States",
              "United Kingdom", "Canada", "Australia", "New customers",
              "Returning customers", "Weekday shoppers")
arm_n <- c(25000, 25000, 25000, 25000, 11000, 11500, 2500, 9000, 5000, 3000, 2000, 10000, 15000, 18000)
true_rate <- 0.22

set.seed(29)
seg_pvalues <- numeric(length(segments))
for (i in seq_along(segments)) {
  completed_1pg   <- rbinom(1, arm_n[i], true_rate)
  completed_4step <- rbinom(1, arm_n[i], true_rate)
  seg_pvalues[i] <- prop.test(c(completed_1pg, completed_4step), c(arm_n[i], arm_n[i]))$p.value
}

data.frame(
  segment = segments,
  p_value = round(seg_pvalues, 4),
  flag = ifelse(seg_pvalues < 0.05, "<-- false positive", "")
)
#>                    segment p_value               flag
#>  Completion rate (primary)  0.9139                   
#>           Time to checkout  0.2538                   
#>           Cart abandonment  0.0316 <-- false positive
#>            Support tickets  0.0941                   
#>                    Desktop  0.8967                   
#>                     Mobile  0.2799                   
#>                     Tablet  0.5678                   
#>              United States  0.0808                   
#>             United Kingdom  0.5994                   
#>                     Canada  0.7608                   
#>                  Australia  0.6941                   
#>              New customers  0.7201                   
#>        Returning customers  0.4265                   
#>           Weekday shoppers  0.2695                   
```

`rbinom(1, arm_n[i], true_rate)` draws how many of that segment's shoppers would complete checkout, if each one independently converts at 22%. Doing that separately for the one-page arm and the four-step arm, with the SAME true_rate feeding both, is exactly what "nothing really changed" means in code. `prop.test()` then compares the two counts the normal way, the same test Bramblewood's team would run on real data.

Look at the output. Thirteen of the fourteen p-values land comfortably above 0.05. But cart abandonment comes back at 0.0316, under the usual bar, even though nothing about cart abandonment actually changed between the two checkouts. The true rate feeding both arms was identical, so that 0.0316 happened by chance alone, out of fourteen tries.

This is called a false positive, or a Type I error: a test says there is a real effect when there is not one. Notice that the pre-registered primary test, row one, correctly comes back non-significant at 0.9139, exactly what the actual plan expected. It is only once you go looking through the other thirteen comparisons that one of them lights up.

=== step === widget
## How the false-positive rate climbs with the number of tests
::prose-only the widget below carries the visual; two formulas ground it in the number already seen

Finding one false positive out of fourteen tries is not bad luck in the way it feels. It is arithmetic, and the arithmetic has a name.

Each of Bramblewood's fourteen tests, run on data where nothing changed, has exactly a 5% chance of coming back under 0.05 on its own. That is what alpha = 0.05 is defined to mean: a 5% false-alarm rate for one test. So the chance that a single test avoids a false alarm is 1 minus 0.05, or 0.95. For all fourteen tests to avoid a false alarm, every one of them has to dodge it, which means multiplying 0.95 by itself fourteen times.

\(P(\text{no false alarm in any of 14 tests}) = (1 - 0.05)^{14} = 0.488\)

The chance of at least one false alarm is whatever is left over once you subtract that from 1.

\(P(\text{at least one false alarm}) = 1 - (1 - 0.05)^{14} = 0.512\)

51.2%. Better than a coin flip, built entirely out of fourteen tests that were each individually fair. Drag the widget below to k = 14 and watch its simulated curve pass through that same number, proven out across thousands of simulated versions of Bramblewood's test rather than the single one you just watched.

::widget multiplicity-sim {"kMax": 50, "kStart": 14, "alpha": 0.05, "nStudies": 4000, "corrections": ["none"], "seed": 29}

Drag k down toward 1 and the curve collapses back to 5%, because with one test there is nothing to inflate. Drag it up past 14, toward 50, and the curve keeps climbing, because every additional comparison is one more chance for pure luck to produce a hit.

=== step === quiz
## Quick check: what does running ten tests on pure noise cost you?

Suppose Bramblewood's team had pulled only 10 of its fourteen comparisons instead of all fourteen, still each one individually fair at alpha = 0.05, and still none of them real. About what share of the time would at least one of those 10 come back significant by chance alone?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- About 5%, since each test was still run at the usual 5% threshold. ::no
- About 40%, since 1 minus 0.95 raised to the 10th power works out to roughly that. ::ok Right. 1 minus 0.95 raised to the 10th power is about 0.401. Ten individually fair tests on data with nothing real in it still turn up at least one false positive close to 40% of the time.
- About 50%, since that is close to the 51.2% fourteen tests produced. ::no
- About 95%, since that is 1 minus the per-test error rate. ::no None of those numbers answer what 10 tests on a true null actually cost. 5% is the rate for a single test, not a family of 10. 50% is close to where fourteen tests land, not ten. And 95% inverts the wrong probability: it is the chance that one test avoids a false alarm, not the chance that at least one of ten produces one. The right answer, about 40%, comes from 1 minus 0.95 raised to the 10th power.

=== step === widget
## Correcting for multiple tests, and what it costs
::prose-only the widget below carries the visual; the threshold is worked out in prose first

If fourteen tests at the usual 5% bar produce a 51.2% chance of a false alarm, the fix has to make each individual test harder to pass. Leaving the bar at 0.05 and hoping nothing lights up will not do it.

Bonferroni correction does exactly that. Instead of testing each comparison against alpha, it tests each one against alpha divided by k, the number of comparisons in the family.

\(\text{Bonferroni threshold} = \dfrac{0.05}{14} = 0.0036\)

Each of the fourteen p-values now has to clear 0.0036, not 0.05, before it counts as significant. That is fourteen times stricter than the usual bar. Go back to cart abandonment's p-value, 0.0316: comfortably under 0.05, but nowhere close to 0.0036.

Watch the correction applied to the whole curve, at Bramblewood's actual k of 14.

::widget multiplicity-sim {"kMax": 50, "kStart": 14, "alpha": 0.05, "nStudies": 4000, "corrections": ["none", "bonferroni"], "seed": 29}

With no correction, the simulated rate at k = 14 sits at the same 51.2% from a few steps back. Switch to Bonferroni, and the rate collapses back down near 5%, the same risk a single test carries on its own. That is the whole payoff: Bonferroni buys back the honest 5% false-alarm rate for the entire family of fourteen.

It does not come free. Holding every test to a bar fourteen times stricter means a real effect has to produce a much smaller p-value before Bonferroni will notice it. Bramblewood is not paying that cost in this lesson, since nothing in its data is real, but a team whose redesign genuinely worked would feel it.

=== step === widget
## What the plan looks like once the real numbers arrive
::prose-only the widget below carries the visual

Two weeks pass, and the real numbers come in. Here is Bramblewood's plan again, this time with the actual result filled in.

::widget doc-structure {"blocks":[{"type":"yaml","text":"decision_rule: Ship only if the lift is positive and significant\nresult: Completion rate 21.94% (one-page) vs 21.90% (four-step)\np_value: 0.9139\nlift: +0.04 percentage points, not significant\ndecision: Do not ship"},{"type":"prose","text":"## The two-week result\n\nThe one-page checkout converted 21.94% of its 25,000 shoppers; the four-step checkout converted 21.90% of its own 25,000. The lift is positive but tiny, and the pre-registered test puts the p-value at 0.9139, nowhere near significant."},{"type":"code","text":"prop.test(c(5485, 5474), c(25000, 25000))","chart":[{"x":"One-page checkout","y":21.94},{"x":"Four-step checkout","y":21.9}]}]}

Applying the decision rule took no new choice. The plan already said ship only if the lift is positive and significant. The lift came back positive, by four hundredths of a percentage point, but the p-value is 0.9139, nowhere near significant. So the rule, written down before a single shopper visited either checkout, says do not ship, and there is no decision left to make.

That is what a plan protects against. Bramblewood can still look at the other thirteen comparisons: the device cuts, the country cuts, cart abandonment and the rest. Looking is fine.

But a later look at any of them is exploratory, a lead worth checking again in its own pre-registered test, not evidence it can act on by itself. The one test that counts as evidence here is the one the plan named before anyone saw a number.

=== step === quiz
## Quick check: which plan actually protects the result?

Four e-commerce teams each wrote something they called an analysis plan before running a checkout redesign test. Which one actually protects the result the way Bramblewood's does?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Test the new checkout against the old one, and look at whichever device or country segment shows the clearest difference. ::no
- Test checkout completion rate, plus conversion, revenue per visitor, and other metrics we find interesting, over two weeks. ::no
- Test checkout completion rate, one-page versus four-step, over two weeks, 25,000 shoppers per arm. Ship only if the lift is positive and significant at alpha = 0.05. ::ok Right. This is Bramblewood's own plan: one named metric, one named comparison and one decision rule, all fixed before the data arrive. Nothing is left open to pick after the fact.
- Test checkout completion rate, one-page versus four-step, over two weeks. Ship if the result looks promising. ::no The other three plans each leave something open. The first lets the team pick whichever segment looks best once the data are in. The second names no single metric, just other metrics we find interesting, which invites looking until something clears the bar. The fourth names a metric and a comparison but never says what counts as a win, so looks promising becomes whatever the team decides once the numbers exist. Bramblewood's plan is the only one that fixes the metric, the comparison and the decision rule together, before any data arrive.

=== step === tryit
## Your turn: adjust Bramblewood's fourteen p-values

Bramblewood's fourteen raw p-values are already loaded below, in the same order as the comparisons table a few steps back. Call p.adjust() on them with the Bonferroni method, then count how many stay below 0.05 after the correction.

```r
# Bramblewood's 14 raw p-values, one per comparison from the table above
bramblewood_p <- c(0.9139, 0.2538, 0.0316, 0.0941, 0.8967, 0.2799, 0.5678, 0.0808,
                    0.5994, 0.7608, 0.6941, 0.7201, 0.4265, 0.2695)

# Apply Bonferroni correction, then count how many p-values survive below 0.05
```
::check {"regex": "p[.]adjust[(][^)]*bonferroni", "gate": true, "difficulty": "intermediate", "ok": "Right: every one of the 14 adjusted p-values lands at or above 0.4424, so zero survive below 0.05. Not even cart abandonment's 0.0316, the one raw p-value that looked significant, makes it through once Bonferroni accounts for all fourteen comparisons.", "no": "Call p.adjust(bramblewood_p, method = \"bonferroni\"), then count how many of the adjusted values come out below 0.05."}
::solution
```r
# Apply Bonferroni correction, then count how many p-values survive below 0.05
adjusted_p <- p.adjust(bramblewood_p, method = "bonferroni")
round(adjusted_p, 4)
#>  [1] 1.0000 1.0000 0.4424 1.0000 1.0000 1.0000 1.0000 1.0000 1.0000 1.0000
#> [11] 1.0000 1.0000 1.0000 1.0000

sum(adjusted_p < 0.05)
#> [1] 0
```

Zero. Not one of the fourteen comparisons survives Bonferroni correction, including cart abandonment, whose raw p-value of 0.0316 looked like a real finding a few steps back. That is correction working exactly as it should: nothing in Bramblewood's data was ever real, and once the correction accounts for all fourteen looks, nothing claims to be either.

=== step === concept
## References
::prose-only the references are text, not a visual

- Simmons, J. P., Nelson, L. D., and Simonsohn, U. (2011). [False-Positive Psychology: Undisclosed Flexibility in Data Collection and Analysis Allows Presenting Anything as Significant](https://doi.org/10.1177/0956797611417632). Psychological Science, 22(11), 1359 to 1366. The paper behind researcher degrees of freedom, and why checking many comparisons on one dataset inflates the false-positive rate.
- Nosek, B. A., Ebersole, C. R., DeHaven, A. C., and Mellor, D. T. (2018). [The Preregistration Revolution](https://doi.org/10.1073/pnas.1708274114). Proceedings of the National Academy of Sciences, 115(11), 2600 to 2606. On what a pre-registered plan commits to, and why fixing it in advance protects a result.
- Holm, S. (1979). [A Simple Sequentially Rejective Multiple Test Procedure](https://www.jstor.org/stable/4615733). Scandinavian Journal of Statistics, 6(2), 65 to 70. A step-down alternative to Bonferroni correction for a family of comparisons.
- R Core Team. [stats::p.adjust() documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html). Bonferroni and the other p-value adjustment methods used in this lesson.

=== step === complete
## Quick recap

Bramblewood's plan fixed three things before a single shopper saw either checkout: the metric, checkout completion rate; the comparison, one-page against four-step; and the decision rule, ship only if the lift is positive and significant.

That mattered because the same two weeks of data made fourteen comparisons possible, not one. Checking all fourteen at the usual 5% threshold, on data where nothing was real, turned up a false positive more often than not: a 51.2% chance of at least one, from 1 minus 0.95 raised to the 14th power. Bonferroni correction, dividing alpha by the number of comparisons, brought that risk back down near 5%, at the cost of a stricter bar for each individual test. And Bramblewood's fixed decision rule meant the real result, non-significant at p = 0.9139, decided the ship call on its own, with no later look allowed to override it.

Next comes checking whether an experiment actually ran the way its plan assumed it would.
