---
title: "Product Metric Design Lesson 3: Guardrail Metrics"
catalog_blurb: "How to pick guardrail metrics and set their thresholds before a test runs."
description: "Crestline Hardware's one-click checkout wins its OEC but breaches a refund-rate guardrail. Learn to pick guardrails and fix their thresholds before a test runs."
keywords: "guardrail metrics, guardrail metric threshold, A/B test guardrails, overall evaluation criterion, OEC, one-sided threshold, two-proportion test, product data science, experimentation metrics, launch decision"
post_type: "LESSON"
curriculum_id: "3.20.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-metrics"
course_title: "Product Metric Design"
course_lesson: "3"
course_total: "9"
course_landing: "Product-Metric-Design-Course.html"
course_next: "Goodharts-Law-and-Metric-Gaming.html"
course_prev: "The-Overall-Evaluation-Criterion.html"
---

=== step === cover
## Guardrail Metrics

Today let's understand guardrail metrics, the numbers a team checks on the side to catch harm its main metric was never built to see.

Crestline Hardware, an online hardware and tools retailer, is A/B testing a new one-click Buy Now checkout button against the two-step checkout it runs today. The one-click button skips the order-review screen: a shopper lands on the cart, presses Buy Now, and the order goes through right away. Two equal groups of 10,000 visitors each take part. Control sees the current two-step flow, and Variant B sees the one-click button.

To decide whether to ship the button, Crestline uses one number it fixed in advance, its Overall Evaluation Criterion: completed purchase rate. Under the button, completed purchase rate rose from 3.90% to 4.41%. But refund rate within 7 days of purchase rose too, from 2.31% to 5.67%.

Here is how Control and Variant B compare on both numbers.

::widget styled-table {"cols":["Metric","Control","Variant B"],"rows":[["Completed purchase rate","3.90%","4.41%"],["Refund rate within 7 days","2.31%","5.67%"]],"formats":{},"title":"Control vs Variant B at Crestline Hardware","note":"Completed purchase rate and refund rate within 7 days both rise under Variant B."}

Both numbers rose under Variant B.

=== step === concept
## What a guardrail metric is

Crestline's Overall Evaluation Criterion settles one question: does the button make more people complete a purchase? It does. Completed purchase rate rose from 3.90% to 4.41%, so on that one measure, the button wins.

::prose-only the distinction stated directly against the cover's own two numbers, no new visual needed

But a test can also move metrics other than the one the team uses to decide whether to ship. Refund rate within 7 days is one of those other metrics, and the job it does has a name.

A guardrail metric is a metric you check separately from the OEC to catch harm the OEC was never designed to see. A guardrail answers a different question: not "did we win", but "did we do unacceptable harm". A breach can block the launch by itself, even when the OEC wins.

For this test, refund rate within 7 days is Crestline's guardrail.

=== step === concept
## Why the OEC alone cannot catch this kind of harm

Why did completed purchase rate, Crestline's OEC, miss the refund problem?

::prose-only reasoning continues on the cover's table, no new visual needed

Removing the confirmation step makes checkout faster. With fewer taps between wanting the item and placing the order, fewer shoppers give up partway through. That is why completed purchase rate rose.

But removing that step also removes the one moment where a shopper could catch a mistake before the order goes through. The mistake could be the wrong size, the wrong color or one too many of something. Without that moment, some of those mistakes turn into orders, and some of those orders turn into refunds. That is why refund rate rose too.

Completed purchase rate and refund rate within 7 days measure two different consequences of the same change. Completed purchase rate was built to see the first consequence, people getting through checkout, but it cannot see the second, people buying the wrong thing by accident. That is why a separate guardrail metric exists.

=== step === concept
## Choosing which metrics are guardrails

Refund rate was one of several metrics Crestline could have turned into a guardrail. Before the test ran, the team had a longer list of candidates: refund rate within 7 days, support contact rate, page load time, and employee overtime hours.

Not every metric on that list deserves guardrail status. A guardrail has to pass two rules. First, the team has to be willing to act on it: a big enough change in the metric would make them stop the launch. Second, the metric has to be measurable within this test, with the sample and the timeframe the test has.

A third rule applies to the whole list rather than to any one metric: keep the list short. A long list of guardrails trips some threshold by pure chance, so a team that tags everything as a guardrail ends up blocking launches for reasons that were never real.

Here is how the four candidates score against the first two rules.

::widget styled-table {"cols":["Candidate metric","Would we act on it","Measurable in this test"],"rows":[["Refund rate within 7 days","Yes","Yes"],["Support contact rate","Yes","Yes"],["Page load time","Yes","No"],["Employee overtime hours","No","No"]],"formats":{},"title":"Crestline Hardware guardrail candidates","note":"Refund rate and support contact rate pass both rules. Page load time and employee overtime hours each fail at least one."}

Refund rate and support contact rate pass both rules, so Crestline fixed those two as its guardrails before the test ran. The team would act on page load time, but Crestline did not record it as part of this test, so page load time fails the second rule. Employee overtime hours fails both rules: this launch decision would not turn on it, and the number is not even tied to which checkout a visitor saw.

=== step === concept
## Where to set the threshold

Refund rate and support contact rate qualify as Crestline's two guardrails. Next, Crestline has to decide where to set the threshold for each guardrail. A threshold is the line that separates a change the business can live with from a change it cannot.

::prose-only states the two thresholds the reader will use again in step 8, no new visual needed

That threshold is not "any worsening at all". Refund rate was never going to stay at exactly 2.31% under a different checkout flow; some wobble between tests is normal. The threshold also does not measure how confident the team is that the change is real. How confident you are that something changed is one question, and how much that change should worry the business is another. A guardrail threshold answers only the second question.

The threshold is the smallest change the business is willing to absorb. Crestline priced out what a refund costs: the shipping already spent, the restocking, the staff time spent reviewing the return. The team weighed that cost against what the one-click button could realistically earn back in extra sales and decided that a rise in refund rate beyond 1.5 percentage points would cost more than the button could ever make up.

So 1.5 points became refund rate's threshold. The team applied the same reasoning to the cost of handling a support contact and set support contact rate's threshold at 2.5 points.

Both thresholds count only a rise. Crestline does not need a guardrail against a fall in refund rate or support contact rate, so each threshold is one-sided: a metric breaches its guardrail only when it moves in the direction that causes harm.

=== step === concept
## Fixing the threshold before the test runs

Why did Crestline set 1.5 points and 2.5 points before it randomised a single visitor into Control or Variant B, rather than after the results came in?

::prose-only the specific failure a threshold fixed in advance prevents, no new visual needed

If the team picks a threshold after the data is in, someone can quietly argue for a looser one. Imagine the team saw the 3.36-point rise in refund rate first and decided on a threshold afterwards. Whoever wants the one-click button to ship has every reason to argue that the real line should sit at 4 points, not 1.5. No data can prove that person wrong, because the threshold was never a measurement. It is a business decision, and a decision made after looking at the answer is not a real decision.

Fixing 1.5 points and 2.5 points in advance removes that argument completely. By the time the test finishes, nobody has anything left to negotiate: the refund-rate threshold already exists, and it does not depend on the number the test happens to produce. A team writes and fixes its analysis plan before a test runs, not after, for the same reason: the rules then cannot bend to fit whichever answer somebody prefers.

=== step === widget
## Is the refund-rate gap real, or could it be noise

Before you compare the 3.36-point rise in refund rate with its 1.5-point threshold, you need to check that the rise is more than noise. Ten thousand visitors a side is a lot of visitors, but refunds are rare. So a rise this size could, in principle, still come from the luck of which shoppers landed on which checkout.

Rule noise out with a one-sided two-proportion test. Pool the refund counts from both groups into one shared rate, the rate you would expect if Control and Variant B refund at the same rate. Then measure how many standard errors apart the two observed rates sit. That distance is the z statistic. Turn it into a one-sided p-value, and you learn how often a gap this large would appear by chance alone if the two rates were identical.

Press Run to compute the two-proportion z statistic and its one-sided p-value.

```r
# Test whether Variant B's refund-rate rise is real or just sampling noise
library(tibble)

checkout <- tribble(
  ~group,      ~visitors, ~purchases, ~refunds, ~support_contacts,
  "Control",   10000,     390,        9,        7,
  "Variant B", 10000,     441,        25,       18
)

n_control <- checkout$purchases[checkout$group == "Control"]
n_variant <- checkout$purchases[checkout$group == "Variant B"]
p_control <- checkout$refunds[checkout$group == "Control"] / n_control
p_variant <- checkout$refunds[checkout$group == "Variant B"] / n_variant
p_pooled  <- sum(checkout$refunds) / sum(checkout$purchases)
se_pooled <- sqrt(p_pooled * (1 - p_pooled) * (1 / n_control + 1 / n_variant))
z         <- (p_variant - p_control) / se_pooled
p_value   <- 1 - pnorm(z)
round(c(z = z, p_value = p_value), 4)
#>       z p_value 
#>  2.4411  0.0073 
```

`z` says the gap sits about 2.44 standard errors away from the point where the two refund rates would be identical. `p_value` is about 0.0073: if refund rate were identical under both checkouts, a gap this large or larger would appear in only about 7 of every 1,000 tests. That is rare enough to treat the 3.36-point rise as real, not chance.

The plot below places your z statistic on the null distribution, the spread of gaps you would expect to see under pure chance if refund rate did not differ between Control and Variant B.

::widget null-distribution {"tails": 1, "max": 4, "start": 2.4, "label": "z for the refund-rate gap"}

The marker starts at 2.4, almost exactly where the z statistic you just computed sits. The shaded tail is the p-value, the share of pure-chance gaps that reach that far out or further.

Drag the marker further from zero and the shaded tail keeps shrinking. Pull the marker back toward zero and the tail swells, meaning a gap that small would be unremarkable under pure chance. At 2.4 the tail is already thin, and that is what the 0.0073 you just calculated looks like.

=== step === widget
## Reading the guardrail's verdict, and why it blocks the launch

The two-proportion test confirmed the refund-rate gap is real. Now compare the change in each of the two guardrails with the threshold Crestline fixed for that guardrail before the test ran.

Here is each guardrail next to its threshold.

::widget styled-table {"cols":["Guardrail","Observed change","Threshold","Verdict"],"rows":[["Refund rate within 7 days","+3.36 pts","1.5 pts","Breached"],["Support contact rate","+2.29 pts","2.5 pts","Passes"]],"formats":{},"title":"Crestline Hardware guardrail verdicts","note":"The rise in refund rate is more than double its threshold. The rise in support contact rate stays under its threshold."}

Refund rate rose 3.36 points, more than double its 1.5-point threshold, which makes it a breach. Support contact rate also moved in the wrong direction, rising 2.29 points, but it stays under its 2.5-point threshold, so it passes.

A metric moving in the wrong direction is not automatically a breach. The verdict depends on whether the size of the rise crosses the line fixed in advance for that guardrail.

Crestline set a simple launch rule: the OEC has to win, and every guardrail has to pass. Completed purchase rate did win, up 0.51 points, a 13.1% relative lift. But refund rate, one of the two guardrails, breached its threshold.

One breach is enough. Despite winning its OEC by a wide margin, Crestline's one-click button is blocked.

=== step === quiz
## Quick check: a winning OEC and a breached guardrail

Crestline's one-click checkout button won its OEC by 0.51 points, a 13.1% relative lift. The two-proportion test also confirmed that refund rate's 3.36-point rise is real, not noise. What do those two results mean for the launch?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The button should ship. The OEC won, and a rise this size in refund rate could still just be sampling noise. ::no
- The button is blocked. The OEC won by 0.51 points, but refund rate, one of Crestline's two guardrails, breached its 1.5-point threshold, and one breach is enough regardless of the OEC. ::ok Right. The two-proportion test already ruled out noise, with a z of about 2.44 and a one-sided p of about 0.0073, so the 3.36-point rise is real. A real rise over the 1.5-point threshold is a breach, and the launch rule needs every guardrail to pass as well as the OEC to win.
- The button is blocked, but for a different reason: support contact rate also worsened, so both guardrails breached. ::no Check two things. First, the refund-rate rise is not noise: it already passed the check against the null distribution, with a one-sided p of about 0.0073. Second, each guardrail verdict depends on the threshold for that guardrail, not just on the direction the metric moved. Support contact rate also rose, by 2.29 points, but stayed under its 2.5-point threshold, so it passed. Refund rate is the one guardrail that breached, and that breach alone is enough to block the launch.

=== step === tryit
## Your turn: set a one-sided threshold from a dollar cost

QuickCart, a grocery delivery app, is testing a button that skips its address-confirmation screen. The team is watching order-cancellation rate as a possible guardrail: skipping confirmation could send more orders to the wrong address, and those orders get cancelled once the mistake is caught. Cancellation rate passes both guardrail rules: the team would act on a rise in cancellation rate, and it is measurable within this test's numbers. So cancellation rate qualifies as QuickCart's guardrail.

Now the team has to set the threshold the way Crestline set 1.5 points for refund rate: from a dollar cost, not from how confident the team is that the rate changed. Each cancelled order costs QuickCart $4.50 in groceries that were already picked but never delivered. The test will run 10,000 orders, and across them the team has decided it can absorb at most $900 of that cost. Beyond $900, the button would cost more than it could realistically earn back.

Baseline cancellation rate is 1.20%. Work out how many extra cancellations $900 covers, then turn that count into a one-sided percentage-point threshold.

```r
# Turn QuickCart's dollar budget into a one-sided percentage-point threshold
orders_tested <- 10000
extra_cancellations_allowed <- ____
threshold_pct <- extra_cancellations_allowed / orders_tested * 100
round(threshold_pct, 2)
```
::check {"regex": "(?=[\\s\\S]*900)(?=[\\s\\S]*4\\.5)", "gate": true, "difficulty": "intermediate", "ok": "Right: 2. 900 divided by 4.50 is 200 extra cancellations QuickCart can absorb, and 200 out of 10,000 orders is a 2 percentage point threshold. From now on, any rise in cancellation rate beyond 2 points breaches the QuickCart guardrail.", "no": "Divide the dollar budget by the cost of one cancellation: 900 / 4.50. That gives the extra cancellations the budget allows, which the next line turns into a percentage."}
::solution
```r
# Turn QuickCart's dollar budget into a one-sided percentage-point threshold
orders_tested <- 10000
extra_cancellations_allowed <- 900 / 4.50
threshold_pct <- extra_cancellations_allowed / orders_tested * 100
round(threshold_pct, 2)
#> [1] 2
```

The baseline cancellation rate, 1.20%, never entered the calculation. The threshold comes entirely from what the business can absorb in dollars. Crestline's 1.5 points also came from what a refund costs to process, not from how often refunds already happen.

=== step === concept
## References
::prose-only the references are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985). Cambridge University Press. Defines guardrail metrics and the practice of fixing their thresholds before a test runs.
- Dmitriev, P. and Wu, X. (2016). [Measuring Metrics](https://doi.org/10.1145/2983323.2983356). Proceedings of the 25th ACM International Conference on Information and Knowledge Management (CIKM), 429-437. On measuring the sensitivity and trustworthiness of the metrics a team chooses to track in an experiment.
- Deng, A. and Shi, X. (2016). [Data-Driven Metric Development for Online Controlled Experiments: Seven Lessons Learned](https://doi.org/10.1145/2939672.2939700). Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, 77-86. Lessons on developing and selecting experiment metrics, including organisational guardrail-style metrics.
- Xu, Y., Chen, N., Fernandez, A., Sinno, O., and Bhasin, A. (2015). [From Infrastructure to Culture: A/B Testing Challenges in Large Scale Social Networks](https://doi.org/10.1145/2783258.2788602). Proceedings of the 21st ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, 2227-2236. An industry account of operating guardrail metrics and trust at scale.
- Fabijan, A., Dmitriev, P., McFarland, C., Vermeer, L., Holmstrom Olsson, H., and Bosch, J. (2018). [Experimentation Growth: Evolving Trustworthy A/B Testing Capabilities in Online Software Companies](https://doi.org/10.1002/smr.2113). Journal of Software: Evolution and Process, 30(12), e2113. On the organisational practice of setting guardrail and OEC metrics as an experimentation program matures.

=== step === complete
## One breach is enough

Crestline's one-click checkout button won its OEC. Completed purchase rate rose 0.51 points, from 3.90% to 4.41%, a 13.1% relative lift. By that one measure alone, the button looks like a clear win.

But a guardrail metric exists to catch the kind of harm an OEC was never built to see. Refund rate within 7 days and support contact rate both qualified as guardrails because the team would act on a rise in either one and both are measurable within this test. Before randomising a single visitor, Crestline fixed a threshold of 1.5 points for refund rate and 2.5 points for support contact rate. Both thresholds came from what each kind of harm costs the business, not from whatever the test happened to produce.

A two-proportion test confirmed that refund rate's rise is real, and at 3.36 points the rise is more than double the refund-rate threshold. Support contact rate rose too, by 2.29 points, but stayed under its 2.5-point line. Under the launch rule, one breached guardrail is enough: the button is blocked, despite winning its OEC by a wide margin.

Next, you will see what happens once a metric everyone is watching becomes a target worth gaming.
