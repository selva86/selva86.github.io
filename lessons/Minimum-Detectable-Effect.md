---
title: "Experiment Design and Power Lesson 6: Minimum Detectable Effect"
catalog_blurb: "Choose the smallest lift worth shipping, then size the test to catch it."
description: "Fix the smallest lift a test must catch before it runs, not after. Price that choice in sample size with R's power.prop.test, on a real checkout example."
keywords: "minimum detectable effect, MDE, power.prop.test, sample size calculation, A/B test design, effect size, Cohen's d, experiment design in R"
post_type: "LESSON"
curriculum_id: "3.30.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "6"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Sample-Size-and-Test-Duration.html"
course_prev: "Power-Analysis-by-Simulation.html"
---

=== step === cover
## Minimum Detectable Effect

Today let's understand the minimum detectable effect, the number that decides how big a test actually needs to be.

Say your checkout page converts 10% of its visitors into buyers. The product team wants to redesign it, but a redesign only earns its keep if it lifts that rate to at least 11%, one percentage point higher.

Here is that choice as a picture: the checkout page today, next to the bar the redesign has to clear to be worth shipping.

::widget chart-plotter {"data":[{"x":"Current checkout","y":10},{"x":"Redesign","y":11}],"geoms":["bar"],"x":"page version","y":"conversion rate, percent"}

That one-point gap, from 10% to 11%, is what this lesson calls the minimum detectable effect.

=== step === concept
## What minimum detectable effect means
::prose-only the definition is carried by the checkout numbers from the cover, not a new picture

The checkout page's one-point gap has a name: it is the test's minimum detectable effect, MDE for short.

An MDE is a number the team fixes before the test starts: the smallest true gap between the two versions the test is built to catch reliably, at whatever power and significance level the team has chosen. You never get to read this number off the result once the test is done. It has to be decided first, not afterward.

Two numbers hide inside "reliably." The first is power: the chance the test actually catches the effect, if that effect is really there. The checkout team, like most teams, sets power at 80%. That means if the redesign really does lift conversion by the MDE or more, the test will say so 80 times out of 100.

The second is significance level: the false-alarm rate the team is willing to accept, usually 5%. It is how often the test would claim the redesign worked when nothing had actually changed.

Put those two together and the minimum detectable effect answers one exact question: how small a true lift can this test still catch, 80% of the time, while keeping its false-alarm rate at 5%?

MDE is easy to confuse with the effect the team expects, or hopes, the redesign will deliver. They are not the same thing. The effect you expect is a guess about reality, maybe the redesign lifts conversion by 1.5 points. The MDE is a design choice: the smallest lift the test is built to notice, whatever you expect to happen.

A test can be built with an MDE of 1 point even if nobody expects the real lift to land on exactly 1 point. An MDE of 1 point only means that a true lift at least this big will very likely be caught. A true lift smaller than that might slip past, not because it was not real, but because the test was never built to catch something that small.

=== step === concept
## Choosing an MDE: a product decision, not a statistical one
::prose-only the product-cost argument is carried in prose and the checkout's own traffic number, not a new picture

So where does that one-point number actually come from? Not from a statistics textbook. It comes from the business.

The checkout page gets 6,000 visitors a day. A lift of 1 percentage point, from 10% to 11%, means 60 more people complete checkout every day, 1% of 6,000. The product team already worked out that 60 extra checkouts a day is roughly what it costs to build, run and maintain a second version of the checkout flow permanently.

So 1 point is the smallest lift the team can actually afford to care about. The redesign could genuinely improve conversion by half a point, and the team would still not want to ship it, because half a point of extra checkouts does not cover what running two checkout flows costs.

That is why the MDE is a product decision first, and a statistical input only after. Power, significance level and sample size all come once the team has already decided the smallest lift worth shipping. Set the MDE too small and you pay for a sample size far bigger than the business question needs. Set it too big and the test will wave through a lift that was never going to pay for itself.

=== step === widget
## Where a chosen MDE sits in the power trade-off

The widget below is not tied to any one baseline rate. It uses Cohen's d, a standardized effect size: how many standard deviations apart two groups' averages are, instead of raw units like percentage points or dollars. Standardizing this way lets the same small, medium and large buckets apply whether you are comparing conversion rates, average order values or response times.

Each checkout visit is really a 0 or a 1, bought or did not buy, so its standard deviation is sqrt(0.10 * 0.90), about 0.3. Dividing the checkout's own 1 point gap, 0.01, by that 0.3 gives its d: 0.01 / 0.3 = 0.033.

Toggle the widget between small (d = 0.2), medium (d = 0.5) and large (d = 0.8), the effect sizes Cohen defined from how such gaps typically look in practice, and read off the sample size each one needs for 80% power.

::widget power-curve {}

Notice how far below even the small bucket the checkout's own 0.033 sits. That is exactly why its sample size runs into the thousands, while even the small bucket (d = 0.2) needs only a few hundred per arm, and medium or large effects need just dozens. A smaller standardized gap always costs a bigger sample, and the checkout's gap is a very small one on this scale.

=== step === quiz
## Quick check: MDE versus the effect you expect

The product team sets the checkout redesign's minimum detectable effect at 1 percentage point. Which statement correctly describes what that MDE is?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- The smallest true lift the test is built to catch reliably, fixed before the test runs, at the team's chosen power and significance level. ::ok Exactly. The MDE is a design choice made in advance, not a forecast read off the result and not a number anyone simply hopes to see.
- The lift the team expects the redesign will actually deliver once it ships. ::no
- The lift the team hopes the redesign will deliver, if everything goes well. ::no
- A large effect, since 1 percentage point is a sizeable number on the checkout's own scale. ::no On a standardized scale, Cohen's d, the checkout's 1 point MDE works out to 0.033, far below even the small bucket (d = 0.2). It feels large only because it is expressed in raw percentage points, not because the underlying effect actually is large, and it is not a forecast or a wish either: an MDE is the smallest lift a test is deliberately built to catch, fixed before the test runs.

=== step === widget
## What a 1 percentage point MDE actually costs in sample size

The checkout team actually priced several candidate MDEs before settling on 1 point. R's `power.prop.test` solves exactly that pricing problem: given a baseline rate, the lift you want to catch, and your chosen power and significance level, it returns the visitors each arm of the test needs.

The chart below plots five candidate MDEs, half a point up to 3 points, against the per-arm sample size each one needs.

::widget chart-plotter {"data":[{"x":0.5,"y":57763},{"x":1,"y":14751},{"x":1.5,"y":6693},{"x":2,"y":3841},{"x":3,"y":1774}],"geoms":["point","line"],"x":"minimum detectable effect, percentage points","y":"sample size needed per arm"}

Read off the team's chosen point: 1 percentage point needs 14,751 visitors per arm. Halve that MDE to 0.5 points, asking the test to catch an even smaller lift, and the requirement does not just double. It very nearly quadruples, to 57,763 per arm.

Go the other way and it falls just as fast. At 1.5 points the test needs only 6,693 per arm, and at 3 points, three times the original MDE, it needs just 1,774, a small fraction of what 0.5 points demanded.

That is the trade-off worth remembering: a smaller MDE does not cost a little more sample size, it costs a lot more, because the test has to pull an ever smaller signal out of the same amount of visit-to-visit noise. Halving the effect you are hunting for costs roughly four times the visitors, not twice.

=== step === concept
## The mistake: letting your traffic choose your MDE

Here is the mistake that undoes all of this: setting your MDE from how much traffic you have, instead of from the lift worth shipping.

Suppose the team gets impatient and decides to run the test for just one day. The checkout page gets 6,000 visitors a day, split evenly, so one day gives 3,000 visitors per arm. That sounds like a reasonable sample. Is it?

`power.prop.test` can also run in reverse: given a fixed sample size, a baseline rate, and the team's power and significance level, it solves for the smallest lift that sample size can actually catch.

```r
# Solve power.prop.test for the lift this one-day sample size can actually catch
one_day_test <- power.prop.test(n = 3000, p1 = 0.10, sig.level = 0.05, power = 0.80)
one_day_test
#>
#>      Two-sample comparison of proportions power calculation 
#>
#>               n = 3000
#>              p1 = 0.1
#>              p2 = 0.1227736
#>       sig.level = 0.05
#>           power = 0.8
#>     alternative = two.sided
#>
#> NOTE: n is number in *each* group

round((one_day_test$p2 - 0.10) * 100, 2)
#> [1] 2.28
```

Read `p2`: 0.1227736, about 12.3%. That is the smallest conversion rate this one-day sample size can reliably tell apart from the current 10%. In the same percentage-point units the team already thinks in, that is a 2.28 point lift.

So one day's traffic can only resolve a 2.28 point lift, more than twice the 1 point the checkout team actually priced as worth shipping. Picture the redesign genuinely delivering exactly that 1 point gain, the outcome the team wanted all along. Run this one-day test against it and the result would most likely land on not significant. The lift was real. The test was simply too small to see it.

That is the trap: the sample size you happen to have quietly sets your MDE for you, whether or not anyone looks at the number. The checkout team priced its MDE at 1 point from the cost of the change. One day's traffic prices it, without anyone deciding to, at 2.28.

=== step === quiz
## Quick check: is this design built to catch the stated MDE

A second product team also wants to catch a minimum detectable effect, 1.5 percentage points on the same 10% baseline, and the sample-size curve from the last step says that needs 6,693 visitors per arm. But their page only gets 3,000 visitors per arm a week, so that is what they run the test with. Is their test actually built to catch the 1.5 point MDE they wrote down?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- Yes, 3,000 per arm is a large, round sample size, so it comfortably covers a 1.5 point MDE. ::no
- No. At 3,000 per arm and a 10% baseline, the test can only reliably catch a lift of about 2.28 percentage points, so it quietly raised its own MDE above the 1.5 points the team wrote down. ::ok Right. The sample size decides what MDE a test can actually catch, not the number written on a planning document. 3,000 per arm catches roughly 2.28 points here, well above the 1.5 the team wanted, exactly the trap from the last step.
- Yes, because 3,000 per arm is the most traffic the page gets in a week, so it is the best the team can do. ::no
- No, because 3,000 visitors is too small a number in absolute terms, and no fixed sample size is ever enough. ::no A fixed sample size is not automatically too small, it has an exact MDE it can catch, worked out the same way as the last step: here, about 2.28 percentage points at this baseline. Writing 1.5 points on a document does not change what the sample size itself can detect, and "the most traffic available" is a traffic constraint, not evidence that the design matches the stated MDE.

=== step === tryit
## Your turn: size a test for a new metric

A different product, a signup flow instead of checkout, converts 5% of its visitors into signups. The team wants to catch the same kind of lift the checkout team did: 1 percentage point, from 5% to 6%.

The block below still has the checkout's own numbers in it. Edit `p1` and `p2` to the signup flow's 5% and 6%, then press Run to get the per-arm sample size this new test needs.

```r
# Edit this to size a test for the signup flow instead of checkout
signup_test <- power.prop.test(p1 = 0.10, p2 = 0.11, sig.level = 0.05, power = 0.80)
ceiling(signup_test$n)
#> [1] 14751
```
::check {"regex": "(?=[\\s\\S]*p1\\s*=\\s*0\\.05)(?=[\\s\\S]*p2\\s*=\\s*0\\.06)", "gate": true, "difficulty": "easy", "ok": "Right: 8,158 per arm. Same method, same power and significance level, just the signup flow's own baseline and target rate in place of checkout's.", "no": "Edit the two numbers inside power.prop.test(): p1 to the signup flow's baseline, 0.05, and p2 to its target, 0.06. Everything else, sig.level and power, stays the same."}
::solution
```r
# One way to edit it: the signup flow's own baseline and target rate
signup_test <- power.prop.test(p1 = 0.05, p2 = 0.06, sig.level = 0.05, power = 0.80)
ceiling(signup_test$n)
#> [1] 8158
```

8,158 per arm, a little over half of what the checkout test needed, because this flow's lower baseline, 5% against 10%, carries less variance per visit, so the same one-point lift needs fewer visitors to show up clearly.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments](https://experimentguide.com/) - Kohavi, Tang and Xu (Cambridge University Press, 2020). The standard reference for setting a minimum detectable effect before a test runs.
- [Analytics-Toolkit.com](https://www.analytics-toolkit.com/) - Georgiev, the company behind *Statistical Methods in Online A/B Testing* (2019), a practitioner's treatment of MDE and the sample-size trade-off.
- [power.prop.test](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.prop.test.html) - R Core Team, the documentation for the function used throughout this lesson.
- [Statistical Power Analysis for the Behavioral Sciences](https://doi.org/10.4324/9780203771587) - Cohen (2nd ed., 1988). The standard reference for standardized effect size, Cohen's d, used in the widget in this lesson.

=== step === complete
## Recap: setting an MDE, its sample-size cost, and the undersizing mistake

Here is what this lesson covered, end to end, on the checkout page's own numbers.

- A minimum detectable effect is the smallest true lift a test is deliberately built to catch, reliably, at a stated power and significance level, fixed before the test runs. It is not the lift you expect, and not the lift you hope for.
- Choosing it is a product decision first. The checkout team set its MDE at 1 percentage point because that is 60 extra checkouts a day on 6,000 visitors, the threshold that covers the cost of running the redesign permanently.
- Sample size pays for that choice steeply. Catching 1 point needed 14,751 visitors per arm. Halving the MDE to 0.5 points nearly quadrupled that, to 57,763.
- Letting the sample size you happen to have set your MDE for you is the mistake to avoid. One day's traffic, 3,000 per arm, is only built to catch a 2.28 point lift, more than double what the checkout team actually wanted to catch.

Once an MDE is fixed and priced in sample size, the next question is how many real days of traffic that sample size actually takes, and what else decides when a test is allowed to stop.
