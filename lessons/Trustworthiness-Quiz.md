---
title: "Experiment Trustworthiness Lesson 7: Quiz"
catalog_blurb: "Six questions on one case: every trust check from this section, checked in order."
description: "Hearthside tests a one-click Save Card checkout. Review the A/A test, sample ratio mismatch, Twyman's law, validity, Simpson's paradox and peeking, in order."
keywords: "A/A test, false positive rate, sample ratio mismatch, chi-square goodness of fit test, Twyman's law, intent to treat, internal validity, external validity, Simpson's paradox, peeking, alpha inflation, A/B testing"
post_type: "LESSON"
curriculum_id: "3.40.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "7"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: ""
course_prev: "Peeking-and-Alpha-Inflation.html"
lesson_kind: "quiz"
---

=== step === cover
## Quiz

Today let's put every trust check from this section to work on one single case.

Hearthside is an online furniture and home goods retailer. It is A/B testing a one-click Save Card checkout against its existing multi-step checkout, with 30,000 sessions split toward a 50/50 target between the two arms.

This quiz carries that one test through six checks, one at a time.

- The A/A test, and the real chance it flags purely by chance once you check more than one metric.
- The sample ratio mismatch check, run on the test's own assignment counts.
- Twyman's law's usual list of culprits behind a number that looks too surprising to be true.
- Internal validity and external validity, and what each one actually asks of a result.
- Simpson's paradox, where a pooled result reverses once you split it by segment.
- Peeking and alpha inflation, from checking an accumulating result every morning.

Partway through, two steps are live R, where you compute the sample ratio mismatch's chi-square statistic and the intent to treat rate yourself, straight from Hearthside's own counts.

Two detours carry their own numbers along the way: a timezone bug that briefly doubles a day's order count, and a separate assembly-video test whose pooled result reverses once you split it by customer type.

=== step === quiz
## Checking several metrics on one A/A test

Before trusting a new experimentation platform, Hearthside runs an A/A test on it. An A/A test sends 15,000 visitors through the platform's own randomizer into two groups that see the exact same page, with no real difference between them anywhere.

Hearthside checks 4 metrics on that A/A test: checkout conversion rate, average order value, items per cart, and bounce rate. Each metric gets its own significance test at the usual 5% threshold, so each one has its own 5% chance of coming back significant purely by chance, even though nothing in the page actually differs between the two groups.

That raises a question worth working out by hand. With 4 independent metrics, each carrying its own 5% false alarm chance, what is the real chance that at least one of the 4 comes back significant purely by luck?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- 5%, since each of the 4 metrics still carries its own 5% false alarm chance on its own. ::no
- About 18.55%, from 1 minus 0.95 raised to the 4th power: the chance all 4 metrics stay quiet is about 81.45%, so the chance at least one flags by pure luck is the rest. ::ok Right. Each metric keeps its own 5% rate, but running 4 of them gives pure luck 4 separate chances to clear that bar, and that pushes the real chance of at least one false alarm well past 5%.
- 20%, simply 4 times the 5% false alarm rate of any one metric on its own. ::no
- 5%, since checking several metrics still counts as running one single A/A test, not four. ::no Three of these four either keep the single metric's own 5% rate, or just multiply it by 4 to get 20%. Neither is right. Each metric keeps its own 5% threshold, but pure luck gets 4 independent chances to clear it, one per metric, and the chance at least one clears it by accident is 1 minus the chance all 4 stay quiet, 0.95 raised to the 4th power, which comes to about 18.55%, well past either guess.

=== step === concept
## The sample ratio mismatch check on Hearthside's own counts

Hearthside's Save Card checkout test targets a 50/50 split of 30,000 sessions between its two arms, Control and Treatment. That works out to 15,000 sessions expected in each arm.

Before trusting any result from this test, check whether the randomizer actually delivered that split. This check is called the sample ratio mismatch check, and it looks only at how many sessions actually landed in each arm, nothing about what those sessions did once they got there.

The first run of the test logs 15,420 sessions in Control and 14,580 in Treatment, a gap of 420 sessions in each direction from the expected 15,000. Compute the chi-square goodness of fit statistic on those counts to see whether a gap that size is something a working 50/50 randomizer would ever produce.

```r
# Compute Hearthside's assignment gap, then the chi-square statistic by hand
observed <- c(control = 15420, treatment = 14580)
expected <- c(control = 15000, treatment = 15000)

gap <- observed - expected
gap
#>   control treatment 
#>       420      -420 

chi_sq_by_hand <- sum((observed - expected)^2 / expected)
round(chi_sq_by_hand, 2)
#> [1] 23.52

chisq.test(observed, p = c(0.5, 0.5))
#> 
#> 	Chi-squared test for given probabilities
#> 
#> data:  observed
#> X-squared = 23.52, df = 1, p-value = 1.236e-06
```

The hand computation sums, over each arm, the squared gap between the observed and expected count divided by the expected count: 420 squared over 15,000, added to 420 squared over 15,000, which comes to 23.52. `chisq.test()` confirms the exact same statistic on 1 degree of freedom, with a p-value of 1.236e-06, far below the usual 0.05 threshold.

A working 50/50 randomizer essentially never produces a gap this large by chance. So the sample ratio mismatch check fails, and that failure says one thing clearly: something in the system is pushing sessions toward one arm over the other, before a single click on the new checkout is even counted.

=== step === quiz
## Why a failed sample ratio mismatch check can't be caveated away

Investigating Hearthside's 420-session gap finds a redirect that was only ever added to Treatment's one-click modal. That redirect drops shoppers on slow connections before their session ever gets logged, and it runs only on the Treatment arm, never on Control.

So the 14,580 sessions that did land in Treatment are not a random 50% slice of the 30,000 shoppers the randomizer actually assigned. They are whichever shoppers happened to have a connection fast enough to survive the redirect, and slow connections are not spread evenly across every kind of shopper. Comparing that survivor group against Control's full, untouched 15,420 sessions compares two different populations, not two random halves of the same one.

Once a test fails its sample ratio mismatch check for a reason like this, what should Hearthside actually do next?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Keep the result as it stands, and add a caveat noting the sample ratio mismatch alongside it. ::no
- Rerun the same chi-square test at a stricter significance threshold, and trust the result if it still clears that stricter bar. ::no
- Fix the redirect, then rerun the whole test from scratch. The surviving Treatment sessions are not the same population the randomizer actually assigned, so no analysis on top of them can repair that. ::ok Right. A sample ratio mismatch this large means the two arms no longer hold the same kind of shopper, and that is not something a caveat, a stricter threshold, or extra sessions can fix after the fact. The only fix is removing the cause and starting the randomization over.
- Keep the current sessions, but top up Treatment with freshly randomized sessions until the counts match 50/50. ::no Three of these four try to patch the test after the fact: a caveat, a stricter threshold, or extra sessions bolted onto the lopsided groups that already exist. None of that works, because the real problem is not the count, it is which shoppers ended up in which arm. Topping up Treatment does not undo the redirect's bias in the sessions already there, and neither does a caveat or a stricter cutoff. Once the mechanism breaks the randomization, the only fix is removing that mechanism and running the whole test again from a clean start.

=== step === concept
## Recomputing the Save Card lift by intent to treat

Once the redirect is fixed, Hearthside reruns the Save Card test cleanly: 15,000 sessions land in Control, and 15,000 in Treatment, a genuine 50/50 split this time.

Control converts at 750 out of 15,000 sessions. But 1,500 of the Treatment sessions crash on an old browser version before they ever reach the confirmation page, and the team's first analysis simply drops those 1,500 crashed sessions from the count, comparing only the 13,500 Treatment sessions that made it through.

That is not a fair comparison. Those 1,500 sessions were still randomized into Treatment. Dropping them from the analysis just because they crashed removes exactly the sessions the one-click checkout itself broke, and excluding those sessions from the count is bound to make Treatment look better than it actually performed.

The fix is called intent to treat: count every session by the arm it was randomized into, no matter what happened to it afterward. A crashed Treatment session still counts as a Treatment session, and if it never converted, it counts as a non-conversion.

Compute both the as-analyzed rate and the intent to treat rate side by side.

```r
# Compute Hearthside's as-analyzed Save Card rate, then the intent to treat rate
control_conversions <- 750
control_sessions <- 15000
treatment_conversions <- 743
treatment_sessions_analyzed <- 13500
treatment_sessions_randomized <- 15000

control_rate <- control_conversions / control_sessions
as_analyzed_rate <- treatment_conversions / treatment_sessions_analyzed
itt_rate <- treatment_conversions / treatment_sessions_randomized

round(100 * c(control_rate = control_rate, as_analyzed_rate = as_analyzed_rate, itt_rate = itt_rate), 2)
#>     control_rate as_analyzed_rate         itt_rate 
#>             5.00             5.50             4.95 
```

Dropping the 1,500 crashed sessions gives Treatment 743 conversions out of 13,500 sessions, 5.50%, an apparent 0.50 point lift over Control's 5.00%. But count those same 1,500 crashed sessions back in as non-conversions against the full 15,000 Treatment sessions, the way intent to treat requires, and Treatment lands at 743 out of 15,000, 4.95%, flat against Control.

The apparent lift was never a real improvement in purchases. It was the crash quietly removing exactly the sessions most likely to count against the new checkout, and intent to treat is what puts them back.

=== step === quiz
## Does the fixed Save Card lift generalize

Hearthside's engineering team fixes the crash itself this time, not just the analysis. A second clean rerun follows: Treatment converts at 780 out of 15,000 sessions, 5.20%, against Control's 5.00%, a genuine 0.20 point lift with no crashed sessions to argue about.

This lift is internally valid. It reflects what actually happened inside this test, with both arms built from the same correctly randomized population and every session counted by intent to treat. But the one-click Save Card button only works for returning customers who already have a card saved on file, so every session in this rerun comes from that one subgroup of Hearthside's shoppers.

That leaves a separate question still open. Does this 0.20 point lift say anything about guest shoppers or first-time customers, who have no saved card and would see an entirely different checkout flow? The lift was measured on returning customers with a saved card alone, and nothing about that result speaks to a shopper who was never in the test at all.

What should Hearthside conclude about this lift's external validity, its reach beyond the group it was actually measured on?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- The clean rerun's internal validity already settles this. Since the result is genuine within the test, it must hold for every Hearthside customer. ::no
- The lift is real for returning customers with a saved card, the only group this test actually measured, and it says nothing about guest or first-time customers, an untested mechanism entirely. ::ok Right. Internal validity and external validity ask two different questions. This result passes the first: it genuinely reflects what happened inside the test. But it was only ever measured on returning customers with a card on file, so whether it carries over to guest or first-time checkout is still completely open.
- The result can't be trusted at all, since it only ever covered one subgroup of Hearthside's customers. ::no
- The lift should transfer to every customer type, since one-click convenience should appeal to any shopper regardless of whether they have a saved card. ::no Three of these four either assume internal validity settles the whole question, throw out a genuine result because it only covers one subgroup, or assume convenience alone must carry over to a mechanism the test never ran. None of that is right. A result can be completely trustworthy inside the population it was measured on, which this one is, and still say nothing about a different population the test never touched. Guest and first-time checkout work through a different mechanism, no saved card, so the lift has to be tested there separately before it can be trusted there too.

=== step === quiz
## What an early crossing during daily checking actually means

The Save Card clean rerun's 15,000 sessions per arm built up gradually, over three weeks of real traffic. Hearthside's team checked the test's cumulative z-statistic every morning rather than waiting for the three weeks to finish, a habit called peeking, using a single number that measures how many standard errors the gap between Control and Treatment sits from zero so far.

Partway through, on one morning before the planned end date, that z-statistic crossed 1.96, the usual cutoff for significance at the 5% level. By the final day, though, it had settled back under 1.96, ending at the genuine 0.20 point lift.

Checking a result every single morning gives ordinary noise many separate chances to cross that line at some point along the way, even when nothing about the true lift ever changes. That extra false-alarm risk from repeated looks is called alpha inflation, and one early crossing is exactly what it produces: one of those many chances landing, not a sign that the test's early reading was somehow more correct than its final one.

What does that one early crossing, on its own, actually tell Hearthside about the Save Card lift?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- It was the real result, and the extra two weeks of data only diluted it back down to 0.20 points. ::no
- Checking every morning is fine, as long as the team only acts the very first time the line is crossed. ::no
- It is one of many chances ordinary noise gets to cross the 1.96 line at some point during daily checking, not evidence the lift was ever bigger than the 0.20 points the final day settled on. ::ok Right. Checking a cumulative result every morning, with no single look or stricter cutoff fixed in advance, hands noise many separate chances to cross 1.96 somewhere along the way. One of those chances landing on an early morning says nothing about what the true lift actually is.
- The sample size calculation behind the test must have been wrong, since the result moved after the early crossing. ::no Three of these four either treat the early number as the real one, treat acting on the very first crossing as a safe habit, or blame the sample size math for a result that moved. None of that holds up. Daily checking with no stopping rule fixed in advance gives noise many chances to cross the line early, which is exactly what happened here, and the final day's 0.20 point lift, not the early crossing, is the number the full three weeks of data actually support.

=== step === quiz
## Twyman's law and the orders count that doubled overnight

Hearthside's daily orders-placed count normally sits somewhere between 1,750 and 1,870 orders. On the day a backend timezone migration ships, that count logs 3,540 orders, roughly double the usual range.

Twyman's law says any number that looks far more interesting than it has any right to be is usually wrong, and the fix is to check the pipeline before celebrating or panicking over it. A number this far outside Hearthside's normal range, arriving on the exact day a backend change shipped, is exactly the kind of figure Twyman's law warns about.

Tracing it down finds the real cause. The timezone migration briefly let one two-hour window of orders get written into both that day's bucket and the previous day's bucket, so the same orders were counted twice across the date boundary. Nothing about actual customer demand moved at all.

Which explanation actually matches what caused Hearthside's order count to double overnight?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- A contaminated population, like a QA script's test traffic getting mixed into the real orders count. ::no
- A two-hour window of orders getting written into both that day's bucket and the previous day's bucket during the migration, so the same orders were counted twice across the date boundary. ::ok Right. The migration briefly let one window of orders land in two buckets at once, a pipeline bug, not a change in how many orders customers actually placed.
- One large outlier order skewing the whole day's aggregate count upward. ::no
- A genuine, if temporary, surge in customer demand triggered by the migration itself. ::no Three of these four either reach for a contaminated population, a single outlier order, or a real demand surge. None of those match what actually happened. No new traffic entered the count, and no single order could double an aggregate built from thousands of them. The real cause was mechanical: a two-hour window double-counted across the date boundary during the migration, exactly the kind of pipeline culprit Twyman's law points you toward before you trust a number that looks this surprising.

=== step === quiz
## Reading the assembly-video test's pooled reversal

A separate Hearthside test puts a furniture assembly video on product pages, Control without the video, Treatment with it. Pooled across all sessions, Control converts at 29.0%, 3,480 out of 12,000 sessions, against Treatment's 16.0%, 1,920 out of 12,000, a 13 point loss for the video.

Split by customer type, the picture flips. Among new customers, Treatment converts at 9% against Control's 8%. Among returning customers, Treatment converts at 37% against Control's 36%. The video wins in both segments, by a point each time.

| | New customers | Returning customers |
|---|---|---|
| Control | 8% | 36% |
| Treatment | 9% | 37% |

The difference is the mix. Control's 12,000 sessions are 75% returning customers and 25% new. Treatment's 12,000 sessions are 75% new customers and 25% returning. Returning customers convert far higher than new customers regardless of which page they see.

So Control's pooled rate leans on a segment that converts well anyway, while Treatment's pooled rate leans on a segment that converts poorly anyway. That is Simpson's paradox: a pooled result reversing because the two groups being pooled are made of different mixes of an underlying segment, not because the thing being tested actually performs worse.

Given that the video wins in both the new and the returning segment, what does the pooled 13 point loss for Treatment actually show?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The segment numbers must be a fluke, since the pooled gap is far too large to explain any other way. ::no
- The customer type mix behind each arm, not the video, drives the pooled reversal. Control's sessions lean returning, Treatment's lean new, and returning customers convert far higher regardless of the video. ::ok Right. The video actually wins in both segments. The pooled number only looks like a loss because Control's sessions happen to be mostly the high-converting segment, and Treatment's happen to be mostly the low-converting one.
- Treatment is still the worse page overall, since its pooled sample is the larger comparison and should be trusted first. ::no
- The video specifically hurts new customers, since that is where most of Treatment's sessions came from. ::no Three of these four either dismiss the segment numbers as a fluke, trust the pooled number because its sample looks bigger, or blame the video for hurting the segment Treatment happened to be full of. None of that is right. Both segments show the video winning, by a point each. What actually drives the 13 point pooled loss is that Control's 12,000 sessions lean 75% returning, a high-converting group, while Treatment's lean 75% new, a low-converting group, and that mix difference, not the video, is what the pooled number is really showing.

=== step === complete
## Section complete

This quiz carried six checks through Hearthside's Save Card checkout test and its two detours. You worked out the real chance several metrics inflate an A/A test's false alarm rate, computed the sample ratio mismatch's chi-square statistic by hand, and saw why a failed check forces a full rerun rather than a caveat. You recomputed a lift by intent to treat and watched a manufactured 0.50 point gain collapse to flat, then told an internally valid result apart from one still waiting on an external validity question.

You also traced a doubled order count back to Twyman's law's usual culprits, read an early crossing during daily checking for what it actually means, and worked out why a pooled result can reverse through Simpson's paradox even when every segment agrees.

Section 5 picks up from here, on how sensitive a result still needs to be before it can detect anything at all.
