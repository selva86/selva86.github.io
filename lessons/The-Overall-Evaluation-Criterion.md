---
title: "Product Metric Design Lesson 2: The Overall Evaluation Criterion"
catalog_blurb: "Combine four metrics into one weighted score fixed before the test runs."
description: "Arrow Outfitters' redesign moves four metrics in different directions. Learn to combine them into one Overall Evaluation Criterion fixed before the test runs."
keywords: "overall evaluation criterion, OEC, weighted metric score, percent change normalisation, metric weighting, ship decision, A/B test metrics, product data science, experimentation metrics"
post_type: "LESSON"
curriculum_id: "3.20.2"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-metrics"
course_title: "Product Metric Design"
course_lesson: "2"
course_total: "9"
course_landing: "Product-Metric-Design-Course.html"
course_next: "Guardrail-Metrics.html"
course_prev: "Metric-Taxonomy-Input-Output-Leading-Lagging.html"
---

=== step === cover
## The Overall Evaluation Criterion

When an A/B test improves two metrics and worsens two others, a team needs a way to turn all four into one number that decides whether to ship.

Arrow Outfitters, an online apparel retailer, is A/B testing a redesigned product page with a bigger image gallery and a simpler size chart against its current page. Equal-sized groups of visitors see the current page (Control) and the redesign (Variant B).

When the test finishes, all four numbers have moved. Conversion rate climbed from 3.80% to 4.10%, and revenue per visitor rose from \$3.10 to \$3.25. Over the same test, return rate jumped from 9.0% to 10.4%, and page load time slowed from 1.8 seconds to 2.1 seconds.

::widget styled-table {"cols":["Metric","Control","Variant B"],"rows":[["Conversion rate","3.80%","4.10%"],["Revenue per visitor","$3.10","$3.25"],["Return rate","9.00%","10.40%"],["Page load time","1.8s","2.1s"]],"formats":{},"title":"Control vs Variant B for Arrow Outfitters","note":"Conversion rate and revenue per visitor favour Variant B. Return rate and page load time do not."}

Two of the four numbers favour Variant B and two go against it, so the table alone cannot say which page wins.

=== step === concept
## What the Overall Evaluation Criterion is

A test that moves four metrics in opposite directions leaves the team stuck. Read conversion rate alone and Variant B looks good. Read page load time alone and it looks bad. Whichever metric someone checks first ends up driving the launch call, and another teammate's favourite metric would point the other way.

::prose-only the definition stated plainly, no new visual needed yet

In controlled experiments, teams solve this with an Overall Evaluation Criterion, or OEC: a single number built from several metrics that the team agrees in advance will govern the ship decision. The advance agreement matters most. Before the test starts, while nobody knows which page will win, the team chooses which metrics go in and how much each counts. Once the results arrive, you read off the OEC rather than renegotiating it.

=== step === concept
## Choosing which metrics belong in the OEC

Arrow Outfitters puts all four metrics from the first table into its OEC, split into two pairs.

::prose-only the four metrics sorted into outcome and cost, no new visual needed

Conversion rate and revenue per visitor measure what the redesign is meant to achieve: a bigger image gallery and a simpler size chart should get more visitors to buy and raise revenue per visitor.

Return rate and page load time track the costs those same changes can introduce. Larger images can slow the page down, and a simpler size chart can lead buyers to pick the wrong size and send items back.

Leave either pair out and the score misleads you. Without the cost metrics, a redesign that lifts sales while hurting size accuracy or page speed still scores well. Without the outcome metrics, a fast page with few returns that sells nothing scores well too. A useful OEC covers both what the change is trying to win and what it might damage.

=== step === concept
## Putting four differently-scaled metrics on one scale

Even with the right four metrics in hand, you cannot simply add their raw changes. Conversion rate moved up 0.30 percentage points (from 3.80% to 4.10%), revenue per visitor gained \$0.15 (from \$3.10 to \$3.25), return rate increased by 1.4 percentage points (from 9.0% to 10.4%), and page load time grew by 0.3 seconds (from 1.8 to 2.1).

Adding 0.30, 0.15, 1.4 and 0.3 mixes percentage points on different bases, dollars and seconds. It makes no more sense than adding 2 kilograms to 2 minutes.

What all four metrics have in common is how large each shift is relative to its starting value. Divide each change by its Control value and multiply by 100 to turn every metric into a unitless percent change relative to Control.

Press Run to convert all four raw changes to percent changes.

```r
# Turn each raw metric change into a percent change relative to control
control <- c(conversion = 3.80, revenue = 3.10, returns = 9.0, load_time = 1.8)
variant_b <- c(conversion = 4.10, revenue = 3.25, returns = 10.4, load_time = 2.1)
pct_change <- (variant_b - control) / control * 100
round(pct_change, 2)
#> conversion    revenue    returns  load_time 
#>       7.89       4.84      15.56      16.67 
```

Relative to Control, conversion rate rose 7.89%, revenue per visitor rose 4.84%, return rate rose 15.56%, and page load time rose 16.67%. All four now sit on one scale, so 7.89 and 15.56 are directly comparable despite coming from different bases, and both sit alongside 16.67 even though load time started in seconds.

=== step === concept
## Weighting each metric by how much it matters

Putting all four metrics on one scale still does not say how much Arrow Outfitters cares about each one. A 16.67% jump in page load time does not carry the same business weight as a 4.84% gain in revenue per visitor.

The team assigns each metric a weight to reflect its importance: 0.50 for revenue per visitor (the top priority), 0.30 for conversion rate, -0.15 for return rate, and -0.05 for page load time.

Return rate and page load time get negative weights so that an increase in either cost subtracts from the final score instead of adding to it.

The weights' absolute values sum to 1 (0.50 plus 0.30 plus 0.15 plus 0.05). That keeps the final score on the same scale as a single percent change, instead of inflating the score whenever another metric is added.

Press Run to see each metric's percent change next to the weight the team gave it.

```r
# Give each metric a business-chosen weight, negative for a cost metric
weights_v1 <- c(conversion = 0.30, revenue = 0.50, returns = -0.15, load_time = -0.05)
sum(abs(weights_v1))
#> [1] 1
data.frame(percent_change = round(pct_change, 2), weight = weights_v1)
#>            percent_change weight
#> conversion           7.89   0.30
#> revenue              4.84   0.50
#> returns             15.56  -0.15
#> load_time           16.67  -0.05
```

`sum(abs(weights_v1))` confirms the absolute weights sum to 1, and the table pairs the two ingredients of the score. The first column came from the test data; the second came from a business decision about priorities made before anyone saw the results.

=== step === widget
## Arrow Outfitters' OEC, laid out as one table

Multiply each metric's percent change by its weight to get its contribution to the score, then add all four contributions to get the Overall Evaluation Criterion.

::widget styled-table {"cols":["Metric","Percent change","Weight","Weighted contribution"],"rows":[["Conversion rate","+7.89%","0.30","+2.37"],["Revenue per visitor","+4.84%","0.50","+2.42"],["Return rate","+15.56%","-0.15","-2.33"],["Page load time","+16.67%","-0.05","-0.83"],["Overall Evaluation Criterion","","","+1.62"]],"formats":{},"title":"The Overall Evaluation Criterion for Arrow Outfitters","note":"Weighted contribution is percent change multiplied by weight. The four contributions sum to the OEC."}

Conversion rate adds +2.37 (7.89% times 0.30) and revenue per visitor adds +2.42 (4.84% times 0.50). On the cost side, return rate contributes -2.33 (15.56% times -0.15) and page load time contributes -0.83 (16.67% times -0.05), both pulling the score down.

Sum the four full-precision contributions and round once, and the OEC comes to +1.62. If you add the rounded figures from the table by hand (2.37 plus 2.42 minus 2.33 minus 0.83), you get 1.63 instead, because rounding each row first discards a sliver of precision. Because +1.62 is positive, the pre-agreed rule says Arrow Outfitters ships Variant B.

Both cost metrics, return rate and page load time, got worse under Variant B. The OEC still finished positive because the gains on conversion rate and revenue per visitor carried heavier weights and outweighed those costs.

=== step === widget
## Charting the OEC as a balance of gains and costs

Plotting the same four weighted contributions as bars makes it easier to see at a glance which metrics pull the score up and which pull it down.

::widget chart-plotter {"data":[{"x":"Conversion","y":2.37},{"x":"Revenue","y":2.42},{"x":"Returns","y":-2.33},{"x":"Load time","y":-0.83}],"geoms":["bar"],"x":"metric","y":"weighted_contribution"}

Conversion rate and revenue per visitor rise above zero, while return rate and page load time drop below it. The OEC is not a fifth bar; it is what is left once the bars above zero and the bars below zero are added together, +2.37 plus 2.42 minus 2.33 minus 0.83, the same +1.62 as before.

The chart shows the OEC for what it is: a net balance of four contributions pulling in two directions, where the sign tells you which side won.

=== step === concept
## What changing the weights does to the decision

Suppose another team at Arrow Outfitters cared much more about returns, because shipping and restocking cost more than a sale is worth. That team might weight revenue per visitor at 0.35, conversion rate at 0.20, return rate at -0.35, and page load time at -0.10. The absolute values still sum to 1, so these weights form a valid OEC that puts heavier emphasis on costs.

Nothing about the test itself changes: both teams feed the exact same four percent changes (7.89, 4.84, 15.56 and 16.67) into the formula.

Press Run to recompute the OEC with these new weights on the same percent changes.

```r
# Re-weight toward the cost metrics and recompute the OEC on the same data
weights_v2 <- c(conversion = 0.20, revenue = 0.35, returns = -0.35, load_time = -0.10)
oec_v2 <- sum(weights_v2 * pct_change)
round(oec_v2, 2)
#> [1] -3.84
```

The OEC flips to -3.84. On the exact same test and the exact same four percent changes, this weighting blocks the launch that the first weighting approved.

Because changing the weights alone can flip the decision, the team has to agree on them before the test runs. Picking weights after seeing +1.62 and -3.84 is not measuring the redesign; it is choosing the answer you already want.

=== step === concept
## What the OEC score does and does not tell you

Go back to Arrow Outfitters' first weighting, which produced +1.62 and a ship decision.

::prose-only the point is what the score from the earlier table settles versus what it leaves open, no new visual needed

That score settles one pre-agreed question: given these four metrics and weights, does the weighted, normalised combination favour Variant B? Here it does, so the team ships Variant B, and no one can swap in a different decision rule after seeing the results.

A positive score does not mean every metric improved. Return rate and page load time both got worse under Variant B; the OEC simply weighs the gains against those costs and still lands above zero.

The score also leaves open whether either cost is unacceptable on its own. A 15.56% jump in return rate may still demand attention even when the overall score says to ship.

=== step === quiz
## Quick check: reading an OEC score

Arrow Outfitters' first weighting gave an OEC of +1.62. What does that number tell you?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Every one of Arrow Outfitters' four metrics improved under Variant B. ::no
- The weighted, normalised combination of the four metrics favours Variant B, which is why the team ships it. ::ok Right. An OEC settles one question: under the pre-agreed weights, does the combined score favour the variant? It does not mean every metric improved, and the weights were fixed in advance rather than estimated from the test.
- The weights were estimated by measuring how much each metric moved during the test, the way a regression coefficient is estimated. ::no The weights are not estimated from test data. Arrow Outfitters chose 0.30, 0.50, -0.15 and -0.05 before the test ran, like setting weights on a scale rather than fitting a regression. A positive OEC does not mean every metric improved either; return rate and page load time both worsened under Variant B.

=== step === tryit
## Your turn: compute the OEC under a new set of weights

`pct_change` still holds the four percent changes. Suppose a third team sets the weights to 0.30 for conversion, 0.40 for revenue, -0.20 for returns, and -0.10 for load time. Compute the OEC under these weights and check which side of zero it lands on.

```r
# Compute a third OEC score from the same percent changes, a different weight set
weights_v3 <- c(conversion = 0.30, revenue = 0.40, returns = -0.20, load_time = -0.10)
oec_v3 <- ____
round(oec_v3, 2)
```
::check {"regex": "(?=[\\s\\S]*sum[(])(?=[\\s\\S]*weights_v3)(?=[\\s\\S]*pct_change)", "gate": true, "difficulty": "intermediate", "ok": "Right: -0.47. That score is just below zero, so this third weighting also blocks the launch. Landing this close to zero shows how sensitive the ship decision is to the weights chosen before the test.", "no": "Multiply the weight vector by the pct_change object and add the four products: sum(weights_v3 * pct_change)."}
::solution
```r
# Compute a third OEC score from the same percent changes, a different weight set
weights_v3 <- c(conversion = 0.30, revenue = 0.40, returns = -0.20, load_time = -0.10)
oec_v3 <- sum(weights_v3 * pct_change)
round(oec_v3, 2)
#> [1] -0.47
```

=== step === concept
## References
::prose-only the references are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985). Cambridge University Press. Defines the Overall Evaluation Criterion and its role in deciding an experiment before it runs.
- Kohavi, R. and Longbotham, R. (2017). [Online Controlled Experiments and A/B Testing](https://doi.org/10.1007/978-1-4899-7687-1_891). Encyclopedia of Machine Learning and Data Mining, Springer. Introduces the OEC as a single metric a team agrees on in advance.
- Kohavi, R., Deng, A., Frasca, B., Walker, T., Xu, Y., and Pohlmann, N. (2013). [Online Controlled Experiments at Large Scale](https://doi.org/10.1145/2487575.2488217). Proceedings of the 19th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining. Discusses combining several metrics into one overall evaluation criterion at scale.
- Tang, D., Agarwal, A., O'Brien, D., and Meyer, M. (2010). [Overlapping Experiment Infrastructure: More, Better, Faster Experimentation](https://doi.org/10.1145/1835804.1835810). Proceedings of the 16th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining. An early industry account of combining multiple metrics into one experiment-level decision metric.

=== step === complete
## One number, chosen in advance

Arrow Outfitters ran one test and got two opposite answers. Under the first weights (conversion 0.30, revenue 0.50, returns -0.15, load time -0.05), the OEC was +1.62 and the page shipped. Under the second weights (revenue 0.35, conversion 0.20, returns -0.35, load time -0.10), the exact same four percent changes produced -3.84 and blocked the launch.

Nothing in the experiment moved between those two scores: conversion rate rose 7.89%, revenue per visitor rose 4.84%, return rate rose 15.56%, and page load time rose 16.67%. Only the weights changed, and weights are a business decision, not a measurement.

An Overall Evaluation Criterion only works when the weights are locked before the test starts. Choose metrics for both the gains you want and the costs you risk, convert their raw changes to percent changes, and agree on weights the team can defend before any result arrives. Pick the weights after seeing the data, and the score stops measuring the change.

The next lesson covers guardrail metrics, which can block a launch even when the OEC improves.
