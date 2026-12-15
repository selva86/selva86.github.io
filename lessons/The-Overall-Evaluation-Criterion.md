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

Arrow Outfitters, an online apparel retailer, is running an A/B test on a redesigned product page with a bigger image gallery and a simpler size chart. Equal-sized groups of visitors see either the current page (Control) or the redesign (Variant B).

By the end of the test, all four tracked metrics have moved. Conversion rate rose from 3.80% to 4.10%, and revenue per visitor climbed from \$3.10 to \$3.25. At the same time, return rate jumped from 9.0% to 10.4%, while page load time slowed from 1.8 seconds to 2.1 seconds.

Side by side, the results split down the middle.

::widget styled-table {"cols":["Metric","Control","Variant B"],"rows":[["Conversion rate","3.80%","4.10%"],["Revenue per visitor","$3.10","$3.25"],["Return rate","9.00%","10.40%"],["Page load time","1.8s","2.1s"]],"formats":{},"title":"Control vs Variant B for Arrow Outfitters","note":"Conversion rate and revenue per visitor favour Variant B. Return rate and page load time do not."}

Variant B comes out ahead on two metrics and falls behind on two. On its own, the table leaves the launch decision unresolved.

=== step === concept
## What the Overall Evaluation Criterion is

When an experiment pulls four metrics in opposite directions, deciding whether to ship turns into a tug of war. Looking only at conversion rate makes Variant B look like a clear win; looking only at page load time makes it look like a mistake. Without a single decision rule, whichever metric gets checked first tends to settle the launch, and someone with a different favourite metric can argue the opposite case.

::prose-only the definition stated plainly, no new visual needed yet

In controlled experiments, teams solve this with an Overall Evaluation Criterion, or OEC: a single score built from multiple metrics that the team agrees on before the test begins. Before anyone sees which page won, the team decides which metrics enter the score and how much each one counts. Once the results come in, the team reads the OEC and follows it instead of negotiating over which metric to trust.

=== step === concept
## Choosing which metrics belong in the OEC

Arrow Outfitters includes all four metrics from the experiment, split into two groups: the goals of the redesign and its potential side effects.

::prose-only the four metrics sorted into outcome and cost, no new visual needed

Conversion rate and revenue per visitor measure what the redesign is meant to achieve. A larger image gallery and a cleaner size chart are supposed to help more shoppers buy and lift the revenue earned from each visit.

Return rate and page load time capture the trade-offs that same redesign can introduce. Larger images add weight to the page and can slow loading down, while a stripped-down size chart can leave buyers guessing their fit and sending more orders back.

Leaving out either side breaks the score. Without the cost metrics, a redesign could rack up higher sales while slowing the site or driving a wave of returns and still earn a strong OEC. Without the outcome metrics, a bare page that loads fast and rarely gets returned could score well even if it barely sells anything.

=== step === concept
## Putting four differently-scaled metrics on one scale

Selecting the right four metrics does not mean you can add their raw movements together. Conversion rate rose 0.30 percentage points (from 3.80% to 4.10%), while revenue per visitor increased by \$0.15 (from \$3.10 to \$3.25). On the cost side, return rate climbed 1.4 percentage points (from 9.0% to 10.4%), and page load time grew by 0.3 seconds (from 1.8 to 2.1).

Those raw movements live in incompatible units: percentage points on two different baselines, dollars, and seconds. Adding 0.30, 0.15, 1.4, and 0.3 together makes no more sense than adding 2 kilograms to 2 minutes.

To put all four on common ground, express each change relative to where it started. Divide every metric's difference by its Control value and multiply by 100. That turns every raw movement into a unitless percent change from Control.

Press Run to convert all four raw changes into percent changes from Control.

```r
# Turn each raw metric change into a percent change relative to control
control <- c(conversion = 3.80, revenue = 3.10, returns = 9.0, load_time = 1.8)
variant_b <- c(conversion = 4.10, revenue = 3.25, returns = 10.4, load_time = 2.1)
pct_change <- (variant_b - control) / control * 100
round(pct_change, 2)
#> conversion    revenue    returns  load_time 
#>       7.89       4.84      15.56      16.67 
```

Relative to Control, conversion rate rose 7.89%, revenue per visitor rose 4.84%, return rate rose 15.56%, and page load time rose 16.67%. Every figure now sits on a single unitless scale, making 7.89, 15.56, and 16.67 directly comparable even though the first two began as percentage-point shifts on different baselines and the last came from seconds.

=== step === concept
## Weighting each metric by how much it matters

Putting all four metrics on one scale still treats them as equally important, and Arrow Outfitters does not value them equally. A 16.67% jump in page load time does not carry the same business importance as a 4.84% rise in revenue per visitor.

To reflect its priorities, the team assigns each metric a weight. Revenue per visitor carries the largest share at 0.50, followed by conversion rate at 0.30. Return rate takes -0.15, and page load time takes -0.05.

The negative signs on return rate and page load time flip their direction in the score. When a cost metric rises, multiplying by a negative weight pulls the total down.

Notice also that the absolute values of the weights add up to 1 (0.50 plus 0.30 plus 0.15 plus 0.05). Normalising the weights that way keeps the final OEC on the scale of a percent change instead of letting it grow larger whenever more metrics are added.

Press Run to check the weight sum and pair each metric's percent change with its weight.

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

`sum(abs(weights_v1))` confirms that the absolute weights sum to 1, and the table puts the two inputs side by side. The percent changes come from the experiment data; the weights come from the team's priorities, locked in before anyone saw the results.

=== step === widget
## Arrow Outfitters' OEC, laid out as one table

Each metric's contribution is its percent change multiplied by its weight. Summing all four contributions produces the Overall Evaluation Criterion.

::widget styled-table {"cols":["Metric","Percent change","Weight","Weighted contribution"],"rows":[["Conversion rate","+7.89%","0.30","+2.37"],["Revenue per visitor","+4.84%","0.50","+2.42"],["Return rate","+15.56%","-0.15","-2.33"],["Page load time","+16.67%","-0.05","-0.83"],["Overall Evaluation Criterion","","","+1.62"]],"formats":{},"title":"The Overall Evaluation Criterion for Arrow Outfitters","note":"Weighted contribution is percent change multiplied by weight. The four contributions sum to the OEC."}

On the gain side, conversion rate adds +2.37 (7.89% times 0.30) and revenue per visitor adds +2.42 (4.84% times 0.50). On the cost side, return rate contributes -2.33 (15.56% times -0.15), and page load time contributes -0.83 (16.67% times -0.05).

Summed together, the four contributions produce an OEC of +1.62. If you add the rounded figures from the table by hand (2.37 plus 2.42 minus 2.33 minus 0.83), you get 1.63 instead, because rounding each row early drops a sliver of precision. Computing the sum at full precision and rounding only at the end gives +1.62. Because the score is positive, the pre-agreed rule tells Arrow Outfitters to ship Variant B.

Both cost metrics, return rate and page load time, got worse under Variant B. Even so, the OEC stays above zero because conversion rate and revenue per visitor carried heavier weights and outweighed those losses. The launch decision came from the weighted sum as a whole.

=== step === widget
## Charting the OEC as a balance of gains and costs

Plotting the same four weighted contributions as bars makes the tug of war easier to read than a column of figures, showing at a glance which metrics push the score up and which drag it down.

::widget chart-plotter {"data":[{"x":"Conversion","y":2.37},{"x":"Revenue","y":2.42},{"x":"Returns","y":-2.33},{"x":"Load time","y":-0.83}],"geoms":["bar"],"x":"metric","y":"weighted_contribution"}

Conversion rate and revenue per visitor rise above zero, while return rate and page load time drop below it. The OEC is the net balance left after combining the positive and negative bars: +2.37 plus 2.42 minus 2.33 minus 0.83, giving the same +1.62 as before. Viewed as a balance of gains against costs, the final score simply records which side outweighs the other.

=== step === concept
## What changing the weights does to the decision

Now suppose another team at Arrow Outfitters worries far more about returns, perhaps because shipping and restocking eat up more than the profit on a sale. That team might put revenue per visitor at 0.35, conversion rate at 0.20, return rate at -0.35, and page load time at -0.10. Their absolute values still sum to 1, making this an equally valid OEC that puts heavier penalties on the cost side.

Nothing from the experiment changes. Both teams work from the same four percent changes: 7.89, 4.84, 15.56, and 16.67.

Press Run to recalculate the OEC with these stricter weights.

```r
# Re-weight toward the cost metrics and recompute the OEC on the same data
weights_v2 <- c(conversion = 0.20, revenue = 0.35, returns = -0.35, load_time = -0.10)
oec_v2 <- sum(weights_v2 * pct_change)
round(oec_v2, 2)
#> [1] -3.84
```

This time the OEC lands at -3.84. From the exact same experiment and the exact same four percent changes, the first weight set approved the launch while the second blocks it.

That sensitivity is why the weights have to be agreed before the test starts. Changing the weights alone flipped the score from +1.62 to -3.84. If a team waits until results arrive to pick its weights, anyone can tune the formula to produce whichever decision they already wanted.

=== step === concept
## What the OEC score does and does not tell you

Return to Arrow Outfitters' original weighting, which produced an OEC of +1.62 and a decision to ship.

::prose-only the point is what the score from the earlier table settles versus what it leaves open, no new visual needed

That +1.62 answers one specific question: under the four metrics and weights agreed before the test, does the weighted, normalised combination favour Variant B? Here the score is positive, so the team ships the redesign. Fixing that rule in advance keeps anyone from swapping in a more convenient verdict after the data arrives.

A positive score does not mean every metric moved in the right direction. Return rate and page load time both worsened under Variant B, as the opening table showed. The OEC weighs those regressions against the gains in conversion and revenue without erasing them.

The score also leaves open whether any single regression is serious enough to block or follow up on. A 15.56% jump in returns could still warrant a fix, or even a hold, despite a positive overall score. Answering that takes a separate check outside the OEC.

=== step === quiz
## Quick check: reading an OEC score

Arrow Outfitters' first weighting gave an OEC of +1.62. What does that number tell you?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Every one of Arrow Outfitters' four metrics improved under Variant B. ::no
- The weighted, normalised combination of the four metrics favours Variant B, which is why the team ships it. ::ok Right. An OEC settles one question: under the weights agreed before the test, does the combined score favour the variant? It does not mean every metric improved, and the weights are a business choice set ahead of time rather than estimates from the test.
- The weights were estimated by measuring how much each metric moved during the test, the way a regression coefficient is estimated. ::no The weights are chosen ahead of time, not estimated from the experiment. Arrow Outfitters set 0.30, 0.50, -0.15, and -0.05 by hand before the test ran rather than fitting them like regression coefficients. A positive OEC also does not mean every metric improved; return rate and page load time both got worse under Variant B.

=== step === tryit
## Your turn: compute the OEC under a new set of weights

`pct_change` still holds the four percent changes. Suppose a third team sets the weights at conversion 0.30, revenue 0.40, returns -0.20, and load time -0.10. Compute the OEC for these weights and check which side of zero it lands on.

```r
# Compute a third OEC score from the same percent changes, a different weight set
weights_v3 <- c(conversion = 0.30, revenue = 0.40, returns = -0.20, load_time = -0.10)
oec_v3 <- ____
round(oec_v3, 2)
```
::check {"regex": "(?=[\\s\\S]*sum[(])(?=[\\s\\S]*weights_v3)(?=[\\s\\S]*pct_change)", "gate": true, "difficulty": "intermediate", "ok": "Right: -0.47. Negative, so this third weighting also lands on the do not ship side, though only just. A weight set this close to zero shows how sensitive the ship decision can be to a choice made before anyone sees the data.", "no": "Multiply the weight vector by the pct_change object and add the four products: sum(weights_v3 * pct_change)."}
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

Arrow Outfitters ran a single experiment and could have reached two opposite conclusions. With the first weights (conversion 0.30, revenue 0.50, returns -0.15, load time -0.05), the OEC came to +1.62 and the redesign shipped. With the second weights (revenue 0.35, conversion 0.20, returns -0.35, load time -0.10), the same percent changes produced -3.84 and blocked the launch.

The experiment data did not move between those two scores: conversion rate rose 7.89%, revenue per visitor 4.84%, return rate 15.56%, and page load time 16.67%. Only the weights changed, because weights reflect business priorities rather than a measurement from the test.

An Overall Evaluation Criterion works only when the team commits to those weights before the experiment runs. Choose metrics that cover both expected gains and plausible costs, convert raw changes into percent changes, and agree on weights everyone will stand behind before results arrive. Pick the weights after seeing the data, and the score turns into a way to justify whatever outcome someone already prefers.

Next come guardrail metrics, which can stop a launch when a single cost crosses an unacceptable threshold even if the OEC stays positive.
