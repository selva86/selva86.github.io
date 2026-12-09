---
title: "Experiment Trustworthiness Lesson 4: Internal and External Validity"
catalog_blurb: "Why a measured lift can be fake, and a real one may not generalize."
description: "A food delivery test's measured lift turns out to be a crash hiding slow-converting sessions, and a real lift still fails to generalize beyond three markets."
keywords: "internal validity, external validity, differential attrition, intent to treat analysis, A/B test, randomization, generalizability, experiment trustworthiness"
post_type: "LESSON"
curriculum_id: "3.40.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "4"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Simpsons-Paradox.html"
course_prev: "Twymans-Law.html"
---

=== step === cover
## Internal and External Validity

Today let's understand internal and external validity, the two questions you ask before you trust any A/B test result, and before you act on it anywhere else.

A food delivery app wants to know if a free-delivery offer nudges people to check out. The team adds a banner, free delivery on orders over $25. Over 14 days, it randomizes 60,000 sessions to see the banner and 60,000 sessions to see the old checkout, and measures checkout conversion in each arm.

Control sessions convert at 4.10%, 2,460 of the 60,000. Treatment sessions, as the team has currently analyzed them, convert at 4.44%, 2,400 of 54,000. That reads like a 0.34 percentage point lift from the banner.

::widget chart-plotter {"data":[{"x":"Control","y":4.10},{"x":"Treatment (as analyzed)","y":4.44}],"x":"group","y":"conversion_rate","geoms":["bar"]}

Ask two separate questions about the 0.34 point gap above. First, is the gap real for this test, the exact 120,000 sessions that ran? Second, would it hold up in every market the chain operates in, not only the ones the test happened to run on?

=== step === concept
## What internal validity asks about a test
::prose-only the question is about the comparison itself, reusing the cover's 4.10 and 4.44

Internal validity asks one question: is the difference you measured caused by the change, for the exact sessions and the exact period the test ran on?

Randomization sent 60,000 sessions to control and 60,000 to treatment over 14 days, with identical checkout in both arms except for the banner. Randomization promises that any difference between the two arms, averaged over that many sessions, comes only from the banner, because chance splits every other factor evenly between the arms: device, time of day, how a shopper usually buys.

That promise holds only while you compare the groups randomization created. The 0.34 point gap from the cover, 4.44% against 4.10%, means what it looks like only if the 54,000 treatment sessions behind it are the sessions randomization put into that arm.

The 54,000 analyzed sessions are not the 60,000 that randomization put in. How this test ran explains the difference between randomized and analyzed.

=== step === concept
## The crash that broke the comparison
::prose-only the crash's mechanism is carried entirely by the numbers already stated, no new visual needed

The new banner ships with a bug. On an old build of the app, loading the banner crashes the checkout screen before the app logs a single event, not even a session-started event. Only treatment sessions can hit this bug, since only treatment sessions load the banner.

Of the 60,000 sessions randomization put into the treatment arm, 6,000, or 10%, hit this crash and vanish before any event fires. Nothing in the logs marks them as treatment, or as anything else. The team never counts them and analyzes only the 54,000 treatment sessions that remain.

The 6,000 sessions that crashed were not a random one in ten of the treatment arm. They came overwhelmingly from the old app build, and an old app build means an old, slow device. Slow devices already convert below the 4.10% baseline before the banner entered the picture, since a slow checkout loses shoppers regardless of free delivery.

So removing those 6,000 sessions does not remove a random slice of the treatment arm. It removes a slice that was already converting worse than average, for reasons that have nothing to do with the $0 delivery fee. Pull disproportionately many non-converters out of a group and the average of the remaining sessions rises on its own, with no real improvement behind it.

This is **differential attrition**. Attrition means sessions that randomization put into an arm but that never reach the analysis. Differential means the attrition is uneven across arms. Here it is also uneven within the arm it hits, because it took disproportionately many non-converters. Differential attrition threatens internal validity because it breaks the one thing randomization promised: after the test, you are still comparing the groups chance created before it.

=== step === concept
## Why intent to treat fixes the comparison
::prose-only the general rule and its disguised version are stated in words, grounded in the crash just explained

The fix for differential attrition is **intent to treat** analysis, or ITT. It comes from clinical trials. When a patient drops out partway through a drug trial, you still count them in whichever arm they were randomized to, as a treatment failure if nobody knows what happened to them. You do not remove them from the trial as if they never existed.

The rule is one sentence: analyze the groups randomization created, never the groups that survive to the end of the funnel. Randomization guarantees that the two arms are comparable. The moment you drop sessions from an arm because of anything that happened after assignment (crashing, erroring, abandoning the page), you are no longer comparing the groups randomization made. You are comparing whatever smaller groups made it through, and those groups can differ from the originals in ways that have nothing to do with the change you are testing, exactly as the slow devices did here.

This mistake rarely shows up as plainly as a crash. It usually arrives quietly as an analysis choice nobody questions: you exclude sessions that did not finish checkout, did not fully load the page, or threw some error, from either arm, after those sessions were assigned. Each of those exclusions is the same move as counting only the 54,000 treatment sessions that survived the crash. The exclusion just does not announce itself as a bug.

=== step === widget
## Reading the manufactured lift

Apply intent to treat to this test and watch the 0.34 point lift collapse.

The fix is one line of arithmetic: put the crashed 6,000 sessions back into the treatment denominator, count them as non-conversions since nobody saw whether they would have bought, and divide by the full 60,000 sessions randomization assigned to that arm.

```r
# Compare the lift as currently analyzed against the lift once the
# 6,000 crashed sessions are counted back in as non-conversions
control_conversions <- 2460
control_sessions <- 60000
treatment_conversions <- 2400
treatment_sessions_analyzed <- 54000
treatment_sessions_randomized <- 60000

control_rate <- round(100 * control_conversions / control_sessions, 2)
treatment_rate_as_analyzed <- round(100 * treatment_conversions / treatment_sessions_analyzed, 2)
treatment_rate_itt <- round(100 * treatment_conversions / treatment_sessions_randomized, 2)

cat(sprintf("control rate: %.2f percent\n", control_rate))
cat(sprintf("treatment rate, as analyzed: %.2f percent\n", treatment_rate_as_analyzed))
cat(sprintf("treatment rate, intent to treat: %.2f percent\n", treatment_rate_itt))
#> control rate: 4.10 percent
#> treatment rate, as analyzed: 4.44 percent
#> treatment rate, intent to treat: 4.00 percent
```

As analyzed, treatment looks ahead of control, 4.44% against 4.10%, the 0.34 point lift from the cover. Once you count the 6,000 crashed sessions as non-conversions, treatment's real rate across everyone randomization put into that arm is 4.00%.

::widget chart-plotter {"data":[{"x":"Control","y":4.10},{"x":"Treatment (as analyzed)","y":4.44},{"x":"Treatment (intent to treat)","y":4.00}],"x":"group","y":"conversion_rate","geoms":["bar"]}

Look at the three bars together. The lift did not shrink. It disappeared and went slightly negative, 4.00% against control's 4.10%. The 0.34 point gap the cover opened with was never a real effect of the $0 delivery fee. Differential attrition created it: a disproportionately low-converting slice of the treatment arm went missing from the count.

=== step === quiz
## Quick check: spot the internal validity threat

Four product teams each look at a surprising test result. Which one is looking at a genuine internal validity threat, the same kind the crash just caused?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Team A ran its test for only 3 days instead of the planned 14, and worries the sample is too small to trust. ::no
- Team B's tracking pixel silently failed to fire for slow-loading sessions in the treatment arm only, after those sessions were already randomized in, so the sessions that stayed in the analysis are a biased subset of what was assigned. ::ok Right. A tracking failure that removes a biased subset of sessions after randomization is the same differential attrition the crash caused. It breaks the comparison for this test's 120,000 sessions, and it has nothing to do with other markets or other periods.
- Team C ran its test in a single country out of the twenty the product ships in, and wonders if the result holds everywhere else. ::no
- Team D saw the treatment arm end up with slightly more desktop sessions than the control arm, purely by chance in how randomization fell. ::no Team A has a sample size problem, which is a power question. It does not threaten whether the comparison is correct. Team C is asking whether a result from one country generalizes to the other nineteen, an external validity question, not an internal one. Team D's device mix difference is ordinary randomization noise: every randomized split produces some by chance, and a large enough sample absorbs it. It is not a bias introduced after assignment. Team B's tracking pixel is the one case where the test silently dropped sessions after randomization, and dropped them unevenly. That is what differential attrition means.

=== step === concept
## A clean rerun, and a genuine lift
::prose-only the clean rerun's numbers are restated directly in words, no new visual needed

The team fixes the crash and reruns the test. This time the analysis drops nothing after assignment. Every session randomization puts into an arm stays in that arm's count, crash or no crash, all the way through.

Control holds at 4.10%, 2,460 of 60,000, same as before. Treatment converts at 4.70%, 2,820 of 60,000: a genuine 0.60 point lift, measured on the full groups randomization created, with nothing missing from either side.

This result passes the internal validity question. The comparison is between the groups randomization created, nobody vanished from the count after assignment, and the gap is a real effect of the banner, not an artifact of which sessions stayed logged.

But the clean rerun, like the broken one before it, tells you only about the 120,000 sessions that took part. Whether a 0.60 point lift measured there would show up anywhere else the chain operates is a separate question. A correct comparison on these sessions cannot answer it.

=== step === concept
## Where the test ran, and where it would have to work
::prose-only the four market numbers are restated here in words; the comparison between them is plotted next

The test that produced this lift ran in the chain's three biggest metro markets. Average order value there is $31, and average delivery distance is 2.1 miles.

A free-delivery-on-orders-over-$25 banner is an easy win for a shopper in those markets. Most carts already clear $31, well past the $25 threshold, so free delivery is close to automatic rather than a stretch goal. And the chain gives up little by waiving the fee, since 2.1 miles is a short, cheap delivery.

The other roughly 197 markets the chain operates in look different. Average order value there is $19, and average delivery distance is 6.4 miles. For a shopper in one of those markets, $25 is a real stretch above a typical $19 cart, so the banner is a bigger ask before it pays off. And for the chain, waiving delivery on a 6.4 mile trip gives up far more than waiving it on a 2.1 mile one.

The 0.60 point lift from the clean rerun depends on this arithmetic: an easy threshold and a cheap delivery to give up. Neither is guaranteed to hold in a market built on a smaller typical order and a longer average delivery. The same banner in a market with different numbers can produce a smaller lift, no lift, or a loss, because it now depends on economics nobody tested.

=== step === widget
## Comparing the tested and untested markets

Two numbers carry the mechanism above: average order value, $31 in the metro markets against $19 in the other markets, and average delivery distance, 2.1 miles against 6.4.

```r
# Compare the market economics behind the tested and untested markets
metro_avg_order <- 31
metro_avg_distance <- 2.1
other_avg_order <- 19
other_avg_distance <- 6.4

order_value_gap <- metro_avg_order - other_avg_order
distance_gap <- other_avg_distance - metro_avg_distance

cat(sprintf("order value gap: $%d\n", order_value_gap))
cat(sprintf("distance gap: %.1f miles\n", distance_gap))
#> order value gap: $12
#> distance gap: 4.3 miles
```

::widget chart-plotter {"data":[{"x":"Metro markets (tested)","y":31},{"x":"Other markets (not tested)","y":19}],"x":"market_group","y":"average_order_value","geoms":["bar"]}

The bar for the tested metro markets sits $12 above the other markets' average order. The gap in delivery distance runs the other way: the other markets average 6.4 miles against the metro markets' 2.1, a 4.3 mile gap that works against the banner, since a longer delivery costs the chain more to give away free. Both gaps point in the same direction: the economics behind the 0.60 point lift are specific to where the test ran, not a property of the banner.

=== step === concept
## Before you roll it out everywhere

Before you trust the clean rerun's 0.60 point lift to hold everywhere the chain operates, run it through four questions.

::widget process-flow {"steps":[{"title":"What was randomized","sub":"sessions from the three metro markets, not a sample of every market the chain runs in"},{"title":"Does the new audience share the driver","sub":"the room between a typical order and the $25 threshold, and how much delivery cost the chain gives up"},{"title":"Did anything time-boxed happen","sub":"a holiday, a competitor promotion, or a price change during the 14 days that will not repeat at rollout"},{"title":"Is the mechanism the same at full scale","sub":"whether free delivery still changes behavior once it reaches markets built on a $19 order and a 6.4 mile trip"}]}

Run the metro test's numbers through that list and the gap shows up on the second question. The driver behind the 0.60 point lift, an easy $25 threshold and a cheap delivery to waive, is a metro market trait. The other roughly 197 markets do not share that trait, since their $19 average order and 6.4 mile average distance work against both of the things that made the metro result easy.

The two questions are not symmetric. A test can be internally valid without being externally valid, and that is the common, healthy case: most results are true for the place and period they were measured on, and local. But a test can never be externally valid without first being internally valid, because an internally invalid result has nothing correct in it to generalize. The crash's manufactured 0.34 point lift was never a real number for anyone, metro market or otherwise.

=== step === quiz
## Quick check: internal validity or external validity

A ride-hailing app tests a price cap feature in one city, during a week when a major sports tournament triples normal demand. Randomization is confirmed clean: no sessions were dropped from either arm after assignment, and the measured comparison is sound. Which read of this result is correct?

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- The result cannot be trusted, since randomizing during a demand spike like a tournament week breaks randomization itself. ::no
- This is an internal validity problem: the tournament week introduced a bias into which sessions were compared. ::no
- This is an external validity question: the result is sound for this city during tournament week, but tournament-week demand in one city may not represent the company's usual markets and conditions, so whether the measured effect holds elsewhere, on an ordinary week, is still open. ::ok Right. The comparison itself is clean, so there is no internal validity problem here. What is open is whether one city during an extreme demand week represents the markets and conditions the feature would ship into. That is the same kind of question the metro markets' lift raised about the chain's other 197 markets.
- Since randomization was confirmed clean, the measured result needs no further question before it ships everywhere. ::no Clean randomization answers only the internal validity question: is the comparison correct for the sessions that ran. It says nothing about whether one city during a demand spike that triples usual traffic represents the company's ordinary markets and conditions, and that is what still needs checking. Calling this an internal validity or randomization problem mislabels it, since nothing about the comparison is broken. It is an external validity question, the same kind the metro markets' lift raised, not a new weakness in the test's mechanics.

=== step === tryit
## Your turn: recover the groups randomization created

A second delivery banner test lets you apply the fix.

This time, randomization puts 80,000 sessions into each arm. Control converts at 4.20%, 3,360 of 80,000. In the treatment arm, 9,600 sessions crash before logging, the same kind of crash as the main example, leaving 70,400 sessions analyzed with 3,520 conversions: 5.00% as currently analyzed.

Dividing conversions by the analyzed sessions repeats the mistake the main example made. Divide by the sessions randomization assigned to the treatment arm instead.

```r
# A second delivery banner test randomizes 80,000 sessions to the
# treatment arm. 9,600 of them crash before logging, leaving 70,400
# analyzed sessions with 3,520 conversions.
# Compute the intent to treat rate: divide the 3,520 conversions by
# the full 80,000 sessions randomization assigned to this arm, not
# by the 70,400 that stayed in the analysis. Multiply by 100.
# One line. Press Check when you have it.
```
::check {"regex": "(?=[\\s\\S]*3520)(?=[\\s\\S]*80000)(?=[\\s\\S]*/)", "gate": true, "difficulty": "intermediate", "ok": "Right. 3,520 divided by the full 80,000 randomized sessions gives 4.40 percent. That is a real lift over the 4.20 percent control rate, smaller than the 5.00 percent the analyzed denominator showed but still genuine, unlike the main example, where intent to treat erased the lift.", "no": "Divide the 3,520 conversions by the 80,000 sessions randomization assigned to the arm, not by the 70,400 analyzed sessions: 100 * 3520 / 80000."}
::solution
```r
# Recover the intent to treat rate: divide conversions by every
# session randomization assigned to the arm, not just the sessions
# that stayed in the analysis after the crash
treatment_conversions <- 3520
treatment_sessions_randomized <- 80000

treatment_rate_itt <- round(100 * treatment_conversions / treatment_sessions_randomized, 2)
cat(sprintf("treatment rate, intent to treat: %.2f percent\n", treatment_rate_itt))
#> treatment rate, intent to treat: 4.40 percent
```

Control held at 4.20%. The intent to treat rate comes out at 4.40%, a real 0.20 point lift that survives once you count every randomized session. That is the opposite of the main example, where the same fix took the lift all the way past zero. Differential attrition does not always manufacture an effect out of nothing. Sometimes, as here, it only inflates a real one. To tell which is happening, run the fix every time.

=== step === concept
## References

- Campbell, D.T. and Stanley, J.C. (1963). *Experimental and Quasi-Experimental Designs for Research*. Houghton Mifflin. The source of the internal and external validity distinction this lesson teaches.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. Covers differential attrition and generalizability in online experiments.
- Dmitriev, P., Gupta, S., Kim, D. W., and Vaz, G. (2017). [A Dirty Dozen: Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments](https://doi.org/10.1145/3097983.3098024). KDD 2017. Names sample ratio mismatch and attrition pitfalls that break internal validity.
- Gerber, A.S. and Green, D.P. (2012). [Field Experiments: Design, Analysis, and Interpretation](https://isps.yale.edu/resource/field-experiments-design-analysis-and-interpretation). W.W. Norton. The chapter on intention-to-treat analysis this lesson's fix is drawn from.

=== step === complete
## What you can check now

You can now check these things on any A/B test result before you trust it.

- **Internal validity** asks whether the comparison you measured is still between the groups randomization created. The crash's 0.34 point lift failed this question: the analyzed group quietly lost 6,000 crashed treatment sessions, concentrated on slow devices that already converted below average.
- **Differential attrition** is that failure: sessions lost after randomization, unevenly across arms. **Intent to treat** is the fix: analyze every session randomization assigned to an arm, crashed or not, rather than only the ones that survive to the end.
- **External validity** asks a separate question: do the population and period a result came from match where it needs to apply? The clean rerun's genuine 0.60 point lift passed internal validity, but you measured it only in three metro markets whose high order values and short delivery distances make the banner an easy win. The chain's other roughly 197 markets do not share those numbers.
- The two questions are not symmetric. A result can be internally valid without being externally valid, and that is the normal, healthy case, just local to where it was measured. But a result can never be externally valid without first being internally valid, since there is nothing correctly measured to generalize otherwise.

The next lesson in this course stays with the same kind of surprise: a result that reverses once you split the data into segments, even though nothing is wrong with the comparison.
