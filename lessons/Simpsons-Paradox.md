---
title: "Experiment Trustworthiness Lesson 5: Simpson's Paradox"
catalog_blurb: "Why a pooled test result can reverse once you split it by segment."
description: "A checkout redesign loses pooled, 17.0% against 34.0%, yet wins in every customer segment. See the mix shift behind the reversal, and the guard that catches it."
keywords: "Simpson's paradox, pooled conversion rate, segment mix shift, weighted average, lurking variable, confounding, A/B test segmentation, experiment trustworthiness"
post_type: "LESSON"
curriculum_id: "3.40.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "5"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Peeking-and-Alpha-Inflation.html"
course_prev: "Internal-and-External-Validity.html"
---

=== step === cover
## Simpson's Paradox

Today let's understand Simpson's paradox, the pattern where a test looks like a clear loss once you pool the numbers, yet turns into a win in every single group that makes up that pool.

A checkout redesign, the treatment, is tested against the live checkout, the control, across 20,000 sessions split evenly, 10,000 to each arm. Pooled, control converts at 34.0% and treatment converts at only 17.0%, a 17 point loss for the redesign.

::widget chart-plotter {"data":[{"x":"Control","y":34.0},{"x":"Treatment","y":17.0}],"x":"arm","y":"conversion_rate","geoms":["bar"]}

That looks like a clear verdict. But does splitting those same 20,000 sessions by customer segment, new customers against returning customers, tell the same story? That is the puzzle this lesson works through, using exactly these sessions and nothing else.

=== step === concept
## What the pooled numbers say

The checkout test actually ran on four groups: control's new customers, control's returning customers, treatment's new customers, and treatment's returning customers. Build those four rows in R, with the sessions and conversions each one really recorded.

```r
# Build the checkout test counts by arm and segment, then pool each arm's rate
checkout_df <- data.frame(
  arm = c("control", "control", "treatment", "treatment"),
  segment = c("new", "returning", "new", "returning"),
  sessions = c(2000, 8000, 8000, 2000),
  conversions = c(200, 3200, 880, 820)
)

control_sessions <- sum(checkout_df$sessions[checkout_df$arm == "control"])
control_conversions <- sum(checkout_df$conversions[checkout_df$arm == "control"])
treatment_sessions <- sum(checkout_df$sessions[checkout_df$arm == "treatment"])
treatment_conversions <- sum(checkout_df$conversions[checkout_df$arm == "treatment"])

control_rate <- round(100 * control_conversions / control_sessions, 1)
treatment_rate <- round(100 * treatment_conversions / treatment_sessions, 1)

cat(sprintf("control pooled: %d / %d = %.1f percent\n", control_conversions, control_sessions, control_rate))
cat(sprintf("treatment pooled: %d / %d = %.1f percent\n", treatment_conversions, treatment_sessions, treatment_rate))
#> control pooled: 3400 / 10000 = 34.0 percent
#> treatment pooled: 1700 / 10000 = 17.0 percent
```

Pooling means adding both segments' sessions and both segments' conversions together before dividing, so the two rows inside an arm collapse into one combined rate for that arm. Pooling control's two rows gives 3,400 conversions out of 10,000 sessions, 34.0%. Pooling treatment's two rows gives 1,700 conversions out of 10,000 sessions, 17.0%, the same two numbers the cover chart showed.

By this pooled number alone, control beats treatment by 17 points, and the redesign looks like it should be scrapped.

=== step === concept
## Splitting the result by customer segment

Pooling adds both segments together before dividing. Splitting does the opposite: keep new customers and returning customers apart, and compute each arm's rate inside each segment on its own.

The table below holds all six numbers: the four segment rates checkout_df already carries, plus the two pooled rates from the code above.

::widget styled-table {"cols":["arm","segment","sessions","conversions","rate"],"rows":[["control","new",2000,200,0.10],["control","returning",8000,3200,0.40],["control","pooled",10000,3400,0.34],["treatment","new",8000,880,0.11],["treatment","returning",2000,820,0.41],["treatment","pooled",10000,1700,0.17]],"formats":{"rate":"pct"},"title":"Checkout conversion by arm, segment and pooled","note":"Treatment leads control by 1.0 point in both segments, new and returning, but trails by 17 points once each arm is pooled."}

Inside new customers, treatment converts at 11.0% against control's 10.0%, ahead by 1.0 point. Inside returning customers, treatment converts at 41.0% against control's 40.0%, also ahead by 1.0 point. Treatment wins both segments by about a point, yet loses pooled by 17 points, computed from the exact same 20,000 sessions.

Both of those statements are correct. Neither one is a mistake, and neither one needs to be thrown out to make room for the other.

=== step === concept
## Why the two numbers disagree: the segment mix shifted

The segment rates in the table above do not contradict the pooled rates. They are measuring something the pooled number hides: how many of each arm's 10,000 sessions came from each segment.

Control's 10,000 sessions are mostly returning customers, 8,000 of them, 80%, with only 2,000 new customers, 20%. Treatment's 10,000 sessions are the mirror image: 8,000 new customers, 80%, and only 2,000 returning customers, 20%.

::widget chart-plotter {"data":[{"x":"Control","y":0.20,"fill":"New"},{"x":"Control","y":0.80,"fill":"Returning"},{"x":"Treatment","y":0.80,"fill":"New"},{"x":"Treatment","y":0.20,"fill":"Returning"}],"x":"arm","y":"share_of_sessions","geoms":["bar"]}

That split did not happen by chance. The redesign launched together with a referral promotion, and every signup the promotion brought in, a new customer by definition, was routed straight into treatment. So treatment ended up carrying far more new customers than control did, while new customers convert at a much lower rate than returning customers in both arms.

A pooled rate blends whatever mix of segments happens to make up that arm's traffic. When the two arms carry different mixes, the way control and treatment do here, a pooled comparison stops comparing like with like, even though the sessions and conversions behind it are completely real.

=== step === quiz
## Quick check: reading the two numbers together

Control's traffic is mostly returning customers, the stronger converting segment in both arms. Treatment's traffic is mostly new customers, the weaker converting segment in both arms. Which reading of the checkout test's numbers is right?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Treatment is still the worse checkout overall, since the pooled rate is built from the full 20,000 sessions and should outweigh any smaller segment breakdown. ::no
- Treatment converts better than control within both segments, new and returning. The pooled comparison only favors control because the two arms carry a very different mix of new and returning customers. ::ok Right. New customers convert at 11.0% in treatment against 10.0% in control, and returning customers convert at 41.0% against 40.0%, treatment ahead in both. The pooled rate only favors control because control's 10,000 sessions are 80% returning customers, the stronger converting segment, while treatment's are 80% new customers, the weaker one.
- The two sets of numbers cannot both be real, so one of the sessions or conversions counts must have been logged incorrectly somewhere. ::no
- Pooled rates are the ones to trust whenever the sample is large, and 20,000 sessions is large enough that the 17.0% against 34.0% pooled gap settles it. ::no Look at the two segments, not the sample size. Treatment wins both the new customer comparison and the returning customer comparison. The pooled number reverses that only because control's traffic and treatment's traffic carry a different mix of new versus returning customers, not because either set of counts is wrong or because the sample is too small to trust.

=== step === concept
## The arithmetic behind the reversal, and its name

Here is the exact arithmetic that turns the segment numbers into the pooled numbers, with nothing hidden. A pooled rate is each segment's share of that arm's sessions, times that segment's own rate, added across both segments.

For control, that is 20% of sessions, the new customers, times their 10.0% rate, plus 80% of sessions, the returning customers, times their 40.0% rate. For treatment, it is 80% times 11.0%, plus 20% times 41.0%.

```r
# Recompute each arm's pooled rate as the mix-weighted average of its two segment rates
new_rate <- c(control = 10.0, treatment = 11.0)
returning_rate <- c(control = 40.0, treatment = 41.0)
new_share <- c(control = 0.20, treatment = 0.80)
returning_share <- c(control = 0.80, treatment = 0.20)

control_weighted <- round(new_share["control"] * new_rate["control"] + returning_share["control"] * returning_rate["control"], 1)
treatment_weighted <- round(new_share["treatment"] * new_rate["treatment"] + returning_share["treatment"] * returning_rate["treatment"], 1)

cat(sprintf("control weighted average: %.1f percent\n", control_weighted))
cat(sprintf("treatment weighted average: %.1f percent\n", treatment_weighted))
#> control weighted average: 34.0 percent
#> treatment weighted average: 17.0 percent
```

Both weighted averages land exactly on the pooled numbers computed earlier: 34.0% for control and 17.0% for treatment. The weights are different in each arm, 20/80 for control against 80/20 for treatment, so the two averages are not really comparable even though every one of their ingredients, both segment rates, favors treatment.

This reversal, a pooled comparison that flips once the two groups are weighted by a mix that differs between them, is called Simpson's paradox, after the statistician E. H. Simpson, whose 1951 paper described exactly this kind of reversal.

=== step === concept
## Where the mix shift came from, and the guard that catches it
::prose-only restates the mix mechanism from the previous widget as the evidence behind the habit

The reason treatment's mix skewed so heavily toward new customers was not random. It traces to one concrete decision: a referral promotion launched at the same time as the redesign, and the promotion routed every referred signup, a new customer by definition, straight into treatment.

That mechanism gives you the guard that would have caught this before anyone trusted the pooled 17.0% against 34.0% gap. Compare each arm's segment mix before reading a pooled result.

If the mix matches across arms, pool the result and trust it. If the mix differs the way control's 80% returning and treatment's 80% new differ here, read the segment level rates instead, or reweight both arms to a common mix before comparing them.

=== step === quiz
## Closing quiz: spotting Simpson's paradox elsewhere

Try the same check on a case with nothing to do with checkouts. A bank audits two loan reviewers, each handed 1,000 applications. Reviewer A approves 200 of 800 high risk applications, 25.0%, and 180 of 200 low risk applications, 90.0%.

Reviewer B approves 40 of 200 high risk applications, 20.0%, and 680 of 800 low risk applications, 85.0%. A beats B in both tiers, yet pooled, A approves 380 of 1,000, 38.0%, against B's 720 of 1,000, 72.0%.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Reviewer B must really be the more accurate approver, since B's pooled approval rate, 72.0%, dwarfs A's pooled 38.0%. ::no
- The two reviewers' caseloads differ sharply in risk mix, so the per tier rates, where A beats B in both high risk and low risk applications, are the comparison to trust. ::ok Right. A approves 25.0% of high risk applications against B's 20.0%, and 90.0% of low risk applications against B's 85.0%, ahead in both tiers. A's caseload is 800 high risk and 200 low risk applications out of 1,000, mostly the harder tier to approve, while B's is 200 high risk and 800 low risk, mostly the easier tier. That mix difference, not accuracy, produces the reversed pooled gap.
- The per tier numbers must be a coincidence, since a pooled gap this large, 38.0% against 72.0%, is too big to be explained by anything else. ::no
- Reviewer A's lower pooled rate of 38.0% means A is the stricter reviewer, making it harder to get approved overall, regardless of application type. ::no The pooled rate says nothing about how strict either reviewer actually is. A reviewed mostly high risk applications, the harder tier to get approved in, while B reviewed mostly low risk applications, the easier tier. Compare the two reviewers inside each tier instead: A approves more of its high risk caseload than B does, and more of its low risk caseload too.

=== step === tryit
## Your turn: compute it both ways in R

Now reproduce the whole reversal yourself, straight from checkout_df. Group it by arm and segment to get the four segment rates already shown above, then group it by arm alone to get the two pooled rates, 34.0% for control and 17.0% for treatment.

```r
# checkout_df already holds the four arm by segment rows. Group it by
# arm and segment to get the four segment rates, then group it by arm
# alone to get the two pooled rates, 34.0 and 17.0.
# Press Run and Check.
```
::check {"regex": "(?=[\\s\\S]*34\\.0)(?=[\\s\\S]*17\\.0)", "gate": true, "difficulty": "intermediate", "ok": "Right. Grouping checkout_df by arm and segment reproduces 10.0%, 40.0%, 11.0% and 41.0%, and grouping it by arm alone reproduces the pooled 34.0% and 17.0%, the same two pairs of numbers this lesson has been working with.", "no": "Group checkout_df by arm and segment first, sum sessions and conversions, then divide, and you should get 10.0, 40.0, 11.0 and 41.0. Then group checkout_df by arm alone the same way, and you should get 34.0 and 17.0."}
::solution
```r
# Group checkout_df by arm and segment to get the four segment rates, then
# by arm alone to get the two pooled rates
checkout_df$rate <- round(100 * checkout_df$conversions / checkout_df$sessions, 1)
checkout_df[, c("arm", "segment", "rate")]

control_pooled <- round(100 * sum(checkout_df$conversions[checkout_df$arm == "control"]) / sum(checkout_df$sessions[checkout_df$arm == "control"]), 1)
treatment_pooled <- round(100 * sum(checkout_df$conversions[checkout_df$arm == "treatment"]) / sum(checkout_df$sessions[checkout_df$arm == "treatment"]), 1)

cat(sprintf("pooled control: %.1f percent\n", control_pooled))
cat(sprintf("pooled treatment: %.1f percent\n", treatment_pooled))
#>         arm   segment rate
#> 1   control       new   10
#> 2   control returning   40
#> 3 treatment       new   11
#> 4 treatment returning   41
#> pooled control: 34.0 percent
#> pooled treatment: 17.0 percent
```

Same checkout_df, same four rows, two different groupings, two different stories. Group by arm and segment and treatment wins both times. Group by arm alone and treatment loses, because that grouping folds the mix shift back in.

=== step === concept
## References

- Simpson, E. H. (1951). [The Interpretation of Interaction in Contingency Tables](https://doi.org/10.1111/j.2517-6161.1951.tb00088.x). Journal of the Royal Statistical Society, Series B. The original paper behind a pooled comparison reversing when a lurking variable's mix differs between the groups compared.
- Bickel, P. J., Hammel, E. A., and O'Connell, J. W. (1975). [Sex Bias in Graduate Admissions: Data from Berkeley](https://doi.org/10.1126/science.187.4175.398). Science, 187(4175), 398 to 404. A real case where a pooled admission rate gap reversed once admissions were split by department.
- Charig, C. R., Webb, D. R., Payne, S. R., and Wickham, J. E. (1986). [Comparison of treatment of renal calculi](https://doi.org/10.1136/bmj.292.6524.879). British Medical Journal, 292(6524), 879 to 882. A kidney stone treatment dataset where one method wins within every stone size group and loses pooled.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers segment mix shifts between arms as a trustworthiness check before reading a pooled experiment result.

=== step === complete
## What to do the next time a pooled number surprises you

- **The reversal.** The checkout redesign lost pooled, 17.0% against 34.0%, but won inside both segments that made up that pool: 11.0% against 10.0% for new customers, 41.0% against 40.0% for returning customers.
- **Why it happened.** Control's 10,000 sessions were 80% returning customers, the stronger segment. Treatment's were 80% new customers, the weaker one, because a referral promotion routed every new signup straight into treatment. The mix, not behavior, produced the reversal.
- **The name.** A pooled comparison that reverses once two groups are weighted by a mix that differs between them is called **Simpson's paradox**.
- **The guard.** Before trusting a pooled number, compare the segment mix between the groups being compared. If the mix matches, pool it. If it does not, read the segment level rates instead, or reweight both groups to a common mix first.
