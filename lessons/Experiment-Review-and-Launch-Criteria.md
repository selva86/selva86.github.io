---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "8"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Communicating-to-Non-Technical-Stakeholders.html"
course_next: "Institutional-Memory-and-Meta-Analysis.html"
curriculum_id: "3.100.8"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 8: Experiment Review and Launch Criteria"
catalog_blurb: "The six checks a trustworthy team runs before trusting any experiment's result."
description: "Porchlight's day-9 test shows an 11.7% lift at p 0.03, but the team peeked five times. Run the six checks a trustworthy launch review needs before shipping it."
keywords: "sample ratio mismatch, peeking and alpha inflation, guardrail metrics, statistical significance, practical significance, novelty effect, launch readiness review, experiment trust checks, A/B test checklist, ship hold or kill decision"
mathjax: true
webr: true
---

=== step === cover
## Experiment Review and Launch Criteria

Today let's understand the six checks a trustworthy team runs on an experiment's result before it trusts that result enough to act on it.

Porchlight, an online furniture retailer, tests a new "buy now, pay later" badge beside its checkout button against the plain button, planned to run for 28 days. The team stops at day 9, the first day its running p-value drops under 0.05: the badge converts at 2.61% against the plain button's 2.34%, an 11.7% relative lift.

That headline number alone cannot tell Porchlight whether to ship. Here are the six checks a trustworthy review runs before any of that gets decided, in the order they run.

::widget process-flow {"steps":[{"title":"Randomisation","sub":"does the actual split match the planned 50/50"},{"title":"Guardrails","sub":"did anything the test was not designed to measure get hurt"},{"title":"Statistical significance","sub":"is the gap bigger than pure chance"},{"title":"How it was run","sub":"did the way the test was monitored distort the p-value"},{"title":"Practical significance","sub":"is the effect big enough to act on"},{"title":"Durability","sub":"does the effect hold up over the whole run"}]}

Each one gets its turn, in exactly that order, starting with the split itself.

=== step === concept
## What a launch review actually decides
::prose-only states the running example's plan and day-9 numbers before any check has run

A launch review ends in one of three calls: ship the change, hold it and look again, or kill it. A headline number cannot make that call by itself. It says nothing about whether the result can be trusted, and separately, nothing about whether the effect is big enough to act on.

Porchlight planned this test carefully before a single visitor saw either button.

| | Plan | Day 9 |
|---|---|---|
| Duration | 28 days | stopped at day 9 |
| Minimum relative lift worth shipping for | 5% | |
| Power | 80% | |
| Plain button (control) | | 712 conversions out of 30,480 visitors |
| Badge (treatment) | | 788 conversions out of 30,206 visitors |

So Porchlight planned to run the full 28 days, sized to reliably detect a lift of at least 5%, with 80% power. Instead it stopped nine days in, the moment the running p-value first dropped under 0.05. None of the six checks has run on that result yet. A launch review starts exactly here.

=== step === concept
## Check one: does the sample split match the planned 50/50?

Before trusting anything about the 11.7% lift, check something that has nothing to do with it: did the randomiser that sends visitors to each button actually split them close to 50/50? This is the sample ratio mismatch check, SRM for short, and it always runs first, because if the split itself is broken, nothing measured downstream of it can be trusted either.

Porchlight's day-9 split was 30,480 visitors on the plain button against 30,206 on the badge, 60,686 in total. A perfect 50/50 split of that total would put 30,343 on each side.

The SRM check turns that gap into a Z statistic: how far the actual count in one arm sits from the expected count, measured in units of how much an honest 50/50 split would ordinarily wobble by chance.

\[ Z = \frac{\text{observed} - \text{expected}}{\sqrt{n \times 0.5 \times (1 - 0.5)}} \]

`observed` is the control arm's actual count, `expected` is what a perfect 50/50 split would give it, and `n` is the total number of visitors across both arms.

```r
# Check whether Porchlight's day-9 split matches the planned 50/50 assignment
control_n <- 30480
treatment_n <- 30206
total_n <- control_n + treatment_n
expected_each <- total_n / 2

z_srm <- (control_n - expected_each) / sqrt(total_n * 0.5 * 0.5)
round(c(expected_each = expected_each, z = z_srm), 3)
#> expected_each             z 
#>     30343.000         1.112 
```

Z comes out at 1.11: the actual split sits about 1.11 standard deviations away from a perfect 50/50 split. Is that a lot, or completely ordinary? That is exactly what the next check answers.

=== step === widget
## Is that split close enough to trust?

A Z of 1.11 only means something once you see how far a healthy randomiser's own ordinary wobble reaches. Drag the slider to where Porchlight's split actually landed and read the shaded area.

::widget null-distribution {"tails":2,"max":4,"start":1.11,"label":"observed Z (SRM check)"}

That shaded area is the p-value for the SRM check: the share of perfectly healthy 50/50 randomisers that would, by pure chance, produce a split at least this far from even. At Z = 1.11 it comes out close to 0.27, nowhere near the thin tails a genuinely broken split would sit in, which only start past about Z = 3.3, where the p-value drops under 0.001. Porchlight's split passes. Whatever the remaining checks find, it will not be because visitors landed in the wrong arm.

=== step === quiz
## Quick check: when the SRM check itself fails

Picture a different experiment where the SRM check's Z comes out past 3.3, with a p-value under 0.001, while the headline conversion lift still looks strong. What should the reviewer do?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Ship it anyway. The lift is large. ::no
- Stop. Randomisation is broken, so the lift cannot be attributed to the change being tested. ::ok Right. A failed SRM check says nothing about the metric itself, only that the two arms are no longer comparable groups. Once that is true, no lift the test reports, however large, can be read as the effect of the change.
- Rerun the same test with a correction, then trust the corrected number. ::no
- Ignore it. The guardrail metric passed. ::no A passed guardrail says nothing about whether the split itself can be trusted. The two checks test completely different things, and a failed SRM means the two arms are not comparable groups any more, which no other passed check can repair.

=== step === concept
## Checks two and three: guardrails, and whether the gap beats chance

With the split cleared, two more checks come before Porchlight's conversion lift gets discussed at all.

The second check is a guardrail: a metric the test was never built to move, watched only to catch harm the main metric would not see. Porchlight's guardrail here is its return rate, the share of orders sent back. A one-click "buy now, pay later" badge could tempt shoppers into orders they later regret, so a guardrail breach here would matter even if conversion itself looked great.

The third check is statistical significance: is the conversion gap bigger than pure chance alone would produce? Run both as a two-proportion test, guardrail first.

```r
# Run the guardrail check, then the primary-metric significance check
control_returns <- 1768
treatment_returns <- 1843
prop.test(c(control_returns, treatment_returns), c(control_n, treatment_n))

control_conv <- 712
treatment_conv <- 788
prop.test(c(control_conv, treatment_conv), c(control_n, treatment_n))
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  c(control_returns, treatment_returns) out of c(control_n, treatment_n)
#> X-squared = 2.4012, df = 1, p-value = 0.1212
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.0068067215  0.0007884842
#> sample estimates:
#>     prop 1     prop 2 
#> 0.05800525 0.06101437 
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  c(control_conv, treatment_conv) out of c(control_n, treatment_n)
#> X-squared = 4.5709, df = 1, p-value = 0.03252
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.0052320278 -0.0002238766
#> sample estimates:
#>     prop 1     prop 2 
#> 0.02335958 0.02608753 
```

The guardrail passes: returns sit at 5.8% for control against 6.1% for treatment, a gap of `p-value = 0.1212`, well above 0.05, so chance alone explains it. The primary metric looks like a clean pass too: control converts at 2.34%, treatment at 2.61%, and `p-value = 0.03252` clears the usual 0.05 line.

Two checks down, both looking good. But a p-value passing the 0.05 line only tells you the gap probably is not zero. It says nothing yet about how that p-value was produced, and that is exactly where Porchlight's result runs into trouble.

=== step === concept
## Check four: how the test was actually run

Statistical significance looked like a clean pass: p = 0.03, under the usual line. But that number hides something about how it was produced. Porchlight's team did not wait for the one planned look at day 28. They checked the running result most mornings, five separate times across the first nine days, and stopped the moment that running p-value first dropped under 0.05, on day 9.

This habit has a name: peeking, checking an accumulating result repeatedly and stopping at the first look that crosses the significance line, instead of waiting for the one look decided on in advance. Peeking does not use a different formula, and every single peek still compares against the same 0.05 cutoff. The problem is that each extra look is another honest-looking chance for ordinary noise to cross that line by luck alone, and those chances add up.

See exactly how much they add up by simulating a world where Porchlight's badge truly converts at the same rate as the plain button, Porchlight's own pooled day-9 rate, and checking the running result every single day for nine days.

```r
# Simulate how often checking a running result every day for 9 days manufactures
# a false win, even though nothing is actually different between the two arms
set.seed(42)
p_true <- (control_conv + treatment_conv) / (control_n + treatment_n)
n_day <- 3380
days <- 9
alpha <- 0.05

first_false_win <- function() {
  new_control <- rbinom(days, n_day, p_true)
  new_treatment <- rbinom(days, n_day, p_true)
  cum_control <- cumsum(new_control)
  cum_treatment <- cumsum(new_treatment)
  n_cum <- n_day * (1:days)
  p_pool <- (cum_control + cum_treatment) / (2 * n_cum)
  se <- sqrt(p_pool * (1 - p_pool) * (2 / n_cum))
  z <- (cum_treatment / n_cum - cum_control / n_cum) / se
  p_each_day <- 2 * (1 - pnorm(abs(z)))
  any(p_each_day < alpha)
}

false_win_rate <- mean(replicate(20000, first_false_win()))
round(false_win_rate, 3)
#> [1] 0.187
```

Out of 20,000 simulated nine-day histories where the two arms genuinely convert at the same rate, 18.7% of them still produce at least one day where the running p-value dips under 0.05, more than three times the 5% false-positive rate a single, honestly pre-planned look would cost. Porchlight's team did not check in quite that often, five times rather than nine, but five honestly-timed looks is still several more chances than the one look a 0.05 threshold was built to cost. That is why day 9's p of 0.03 cannot be read at face value: some unknown part of that result is a real effect, and some part is exactly this kind of chance.

=== step === concept
## Check five: is the effect big enough to act on?
::prose-only states the 5% minimum bar against the naive day-9 estimate; no new computation needed

Even a p-value you could trust completely would only say the gap is probably not zero. It says nothing about whether that gap is big enough to be worth the cost and risk of shipping a new badge. That is what practical significance checks: is the effect, if it is real, bigger than the smallest lift Porchlight decided was worth shipping for?

Porchlight set that bar before the test ever started: ship only if the real relative lift is at least 5%. The naive day-9 numbers, a treatment rate of 2.61% against control's 2.34%, work out to an 11.7% relative lift, more than twice that bar.

11.7% clears the bar comfortably. Hold onto that number. Whether it held up across the whole nine days, or was already slipping by the time Porchlight looked at it, is the last thing worth checking before anyone decides to ship.

=== step === widget
## Check six: does the effect hold up over the whole run?

Pooling all nine days into one 11.7% lift hides whatever happened day by day. Break the same 712 and 788 conversions down by day instead, and the picture changes.

::widget chart-plotter {"data":[{"x":1,"y":2.32,"fill":"control"},{"x":1,"y":2.93,"fill":"treatment"},{"x":2,"y":2.34,"fill":"control"},{"x":2,"y":2.84,"fill":"treatment"},{"x":3,"y":2.32,"fill":"control"},{"x":3,"y":2.71,"fill":"treatment"},{"x":4,"y":2.35,"fill":"control"},{"x":4,"y":2.65,"fill":"treatment"},{"x":5,"y":2.35,"fill":"control"},{"x":5,"y":2.58,"fill":"treatment"},{"x":6,"y":2.33,"fill":"control"},{"x":6,"y":2.49,"fill":"treatment"},{"x":7,"y":2.35,"fill":"control"},{"x":7,"y":2.46,"fill":"treatment"},{"x":8,"y":2.33,"fill":"control"},{"x":8,"y":2.40,"fill":"treatment"},{"x":9,"y":2.33,"fill":"control"},{"x":9,"y":2.38,"fill":"treatment"}],"x":"day","y":"conversion rate (%)","geoms":["point","boxplot"],"code":{"point":"# Plot the daily conversion rate for each arm across all 9 days\nggplot(porchlight_daily, aes(day, rate, color = arm)) +\n  geom_line(linewidth = 1) +\n  geom_point(size = 2) +\n  labs(x = \"day\", y = \"conversion rate (%)\", color = \"arm\") +\n  theme_minimal()","boxplot":"# Compare the conversion rate of each arm, one box per arm, across day 1 through day 9\nggplot(porchlight_daily, aes(arm, rate, fill = arm)) +\n  geom_boxplot() +\n  labs(x = \"arm\", y = \"conversion rate (%)\", fill = \"arm\") +\n  theme_minimal()"}}

Control sits flat across all nine days, close to 2.33% every single day. Treatment opens far ahead, close to 26% above control on day 1, but that gap shrinks steadily with every day that passes. By day 7 it has already fallen under the 5% bar from the check before this one, and by day 9 it sits at only about 2%.

That pattern has a name: a novelty spike. Some of the shoppers who see the new badge click it simply because it is new, not because a buy-now-pay-later option genuinely changes their mind, and that curiosity effect fades as the badge stops being novel. The pooled 11.7% from check five was never one steady number. It was a fast-fading early gap averaged together with a shrinking late one, and the settled, late-run number is the one that actually predicts what keeps happening after Porchlight ships.

=== step === concept
## Trust checks and worth checks: which failures block a launch outright
::prose-only two-column pass/fail recap of the six checks for Porchlight; no new computation needed

Six checks, two different jobs. The first four ask whether the number can be trusted at all. The last two ask whether a trusted number is big enough to act on.

| Trust checks | Result |
|---|---|
| Randomisation (SRM) | pass, Z = 1.11, p about 0.27 |
| Guardrails | pass, return rate did not move more than chance explains |
| Statistical significance | looks like a pass, p = 0.03 |
| How it was run | fail, peeking inflates the false-positive rate well past 5% |

| Worth checks | Result |
|---|---|
| Practical significance | provisional pass, the naive 11.7% clears the 5% bar |
| Durability | fail, the settled late-run lift sits under the 5% bar |

A trust failure blocks a launch outright, no matter how good the headline number looks, because it means the number itself cannot be attributed to the change being tested. A worth failure is a different kind of call: the number can be trusted, it is just not big enough, or not durable enough, to act on yet.

Porchlight's badge fails one check from each group. Either failure alone would be reason enough to hold. Together, they leave no real case for shipping on day 9's headline.

=== step === quiz
## Quick check: judging a launch from its checks

A different team's test passes randomisation, passes its guardrail, and its settled daily numbers hold up durably all the way through. The primary metric is up with a small p-value. But the team checked the running result repeatedly and stopped the moment it first crossed 0.05. Should it launch?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Yes. Every other check passed. ::no
- No, hold. How the test was run invalidates the p-value, regardless of its size. ::ok Right. A trust failure blocks a launch outright. Every other check passing does not repair a p-value that cannot be trusted in the first place, because the significance the team is relying on might be exactly the kind of chance repeated peeking manufactures.
- Only if the guardrail metric also moves. ::no
- Yes, but halve the claimed lift and ship it. ::no Halving the lift does not fix what peeking broke. The problem with a peeked p-value is not that it overstates the size of the effect, it is that the effect cannot be told apart from pure chance in the first place, and no simple adjustment to the lift repairs that.

=== step === tryit
## Your turn: run the checks on a new experiment

Here is a different experiment's day-9 counts. The planned split was 50/50, same as Porchlight's.

```r
# A new experiment's day-9 counts: planned 50/50
new_control_n <- 20500
new_treatment_n <- 19500
new_control_conv <- 410
new_treatment_conv <- 460
new_total_n <- new_control_n + new_treatment_n
new_expected_each <- new_total_n / 2

# Run the SRM check: the Z statistic for how far the actual split sits
# from the expected 50/50 split, the same formula from a few steps back


# Run the primary-metric significance check with a two-proportion test


# Print both results, then add one comment: name which check fails here,
# and say whether that blocks the launch
```

::check {"regex": "(?=[\\s\\S]*sqrt[(])(?=[\\s\\S]*new_expected_each)(?=[\\s\\S]*prop[.]test)(?=[\\s\\S]*SRM)", "gate": true, "difficulty": "intermediate", "ok": "Right: the SRM check gives Z = 5, a split far more lopsided than a working 50/50 randomiser ever produces by chance. The primary metric looks like a genuine win, p = 0.015, control at 2.0% against treatment's 2.36%. But SRM is a trust check. It fails outright, so the primary metric result cannot be attributed to the change being tested, and that blocks the launch regardless of how good the headline number looks.", "no": "Complete both checks: the SRM Z statistic, (new_control_n - new_expected_each) / sqrt(new_total_n * 0.5 * 0.5), and the primary-metric test, prop.test(c(new_control_conv, new_treatment_conv), c(new_control_n, new_treatment_n)). Then add a comment naming which check fails."}
::solution
```r
# A new experiment's day-9 counts: planned 50/50
new_control_n <- 20500
new_treatment_n <- 19500
new_control_conv <- 410
new_treatment_conv <- 460
new_total_n <- new_control_n + new_treatment_n
new_expected_each <- new_total_n / 2

# Run the SRM check: the Z statistic for how far the actual split sits
# from the expected 50/50 split, the same formula from a few steps back
new_z_srm <- (new_control_n - new_expected_each) / sqrt(new_total_n * 0.5 * 0.5)
new_z_srm
#> [1] 5

# Run the primary-metric significance check with a two-proportion test
prop.test(c(new_control_conv, new_treatment_conv), c(new_control_n, new_treatment_n))
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  c(new_control_conv, new_treatment_conv) out of c(new_control_n, new_treatment_n)
#> X-squared = 5.8851, df = 1, p-value = 0.01527
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.0065051395 -0.0006743477
#> sample estimates:
#>     prop 1     prop 2 
#> 0.02000000 0.02358974 

# SRM fails: Z = 5 is far beyond the ordinary wobble of a working 50/50
# randomiser. That blocks the launch outright, even though the primary
# metric alone looks like a significant win.
```

A Z of 5 on the SRM check sits nowhere near the ordinary wobble of a working randomiser, so this split cannot be trusted. The primary metric, on its own, looks tempting: p = 0.015, treatment converting at 2.36% against control's 2.0%. But a trust failure blocks a launch outright, regardless of how good any other number looks, because it means this split's conversion numbers cannot be attributed to whatever change is being tested.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The standard reference for launch readiness, guardrail metrics, and the order in which a trustworthy review runs its checks.
- Fabijan, A., Dmitriev, P., McFarland, C., Vermeer, L., Holmstrom Olsson, H., and Bosch, J. (2019). [Diagnosing Sample Ratio Mismatch in Online Controlled Experiments](https://doi.org/10.1145/3292500.3330722): A Taxonomy and Rules of Thumb for Practitioners. KDD 2019. The taxonomy behind the SRM check this lesson runs first.
- Johari, R., Koomen, P., Pekelis, L., and Walsh, D. (2017). [Peeking at A/B Tests: Why It Matters and What to Do About It](https://doi.org/10.1145/3097983.3097992). KDD '17, 1517-1525. The cost of checking an accumulating result repeatedly before declaring a winner, the fourth check this lesson runs.
- Deng, A., Lu, J., and Litz, J. (2017). [Trustworthy Analysis of Online A/B Tests](https://doi.org/10.1145/3018661.3018677): Pitfalls, Challenges and Solutions. WSDM 2017, 641-649. On guardrail metrics and the pre-launch checks a trustworthy analysis runs before a result gets reported.

=== step === complete
## What a trustworthy review protects

Run back through the six checks Porchlight's badge went through.

- Randomisation passed: the day-9 split was close enough to 50/50 that an ordinary working randomiser explains it.
- Guardrails passed: the return rate did not move more than chance would explain.
- Statistical significance looked like a pass, p = 0.03, until the fourth check caught how that number was produced: Porchlight checked the running result five times in nine days, and a null simulation showed that habit alone can push the false-positive rate well past 5%, so that p-value cannot be read at face value.
- Practical significance provisionally cleared the 5% bar on the naive day-9 number, but durability did not: the daily breakdown showed the lift fading toward day 9, well under the bar by the time the badge was actually being tested evenly.

Porchlight's verdict is hold, and for two separate reasons. A trust check failed on how the test was run, and separately, a worth check failed on durability. Either reason alone would be enough.

A trust failure blocks a launch outright, regardless of how good the headline number looks. A worth failure is a judgement call: hold and keep testing, or iterate and try again. Knowing which kind of failure you are looking at is what a trustworthy review actually protects.

Next time, the question turns from reviewing one experiment on its own to what a hundred past experiments like it can tell you that this one cannot.
