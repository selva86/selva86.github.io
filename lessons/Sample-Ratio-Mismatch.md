---
title: "Experiment Trustworthiness Lesson 2: Sample Ratio Mismatch"
catalog_blurb: "The check that catches a broken randomizer before you trust any result."
description: "A checkout redesign logs 10,347 users in Control against 9,653 in Treatment, not an even split, and the sample ratio mismatch check explains why that matters."
keywords: "sample ratio mismatch, SRM, chi-square goodness of fit, chisq.test, A/B test validity, experiment trustworthiness, randomization bug, instrumentation bug, selection bias"
post_type: "LESSON"
curriculum_id: "3.40.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "2"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Twymans-Law.html"
course_prev: "The-A-A-Test.html"
---

=== step === cover
## Sample Ratio Mismatch

Today let's understand the sample ratio mismatch check, the one test every experimenter runs on the raw assignment counts before looking at the metric they care about.

A team redesigns its checkout page and runs an A/B test on it. Control keeps the old checkout, Treatment gets the new one, and 20,000 users take part over one week. The randomizer that assigns each visitor to an arm is supposed to split them 50/50, 10,000 to Control and 10,000 to Treatment.

But that is not what the logs show.

This table sets what the experiment logged next to what you expected.

::widget styled-table {"cols":["arm","expected","observed"],"rows":[["Control",10000,10347],["Treatment",10000,9653]],"title":"Checkout redesign: who got assigned","note":"20,000 users, one week, intended 50/50 split."}

Look at that gap. Control came in 347 users over, Treatment 347 under. Is that the kind of wobble a fair coin toss produces on its own, or did something in the experiment break?

=== step === concept
## What a sample ratio mismatch actually is

That gap between what the randomizer was supposed to produce and what it logged has a name: a **sample ratio mismatch**, or **SRM**. The ratio of users logged into each arm does not match the ratio the experiment intended to assign.

SRM says nothing about conversion, revenue, or any other metric the test is trying to measure. It is about the arm sizes only: the counts of who showed up in each bucket, before you look at what they did there.

Put the checkout experiment's numbers side by side and compute the gap.

```r
# Compare the logged assignment counts against the expected 50/50 split
observed <- c(control = 10347, treatment = 9653)
expected <- c(control = 10000, treatment = 10000)
gap <- observed - expected
observed
expected
gap
#>   control treatment
#>     10347      9653
#>   control treatment
#>     10000     10000
#>   control treatment
#>       347      -347
```

Control has 347 more users than expected, Treatment has 347 fewer. The two numbers always move in opposite directions by the same amount, because the total of 20,000 users is fixed: whatever Control gains, Treatment loses.

=== step === concept
## Why 50/50 never lands on 50/50 by chance

Before calling the 694-user gap broken, you need to know what a healthy randomizer produces. Even a fair coin toss, repeated 20,000 times and split into two piles, rarely lands on exactly 10,000 and 10,000. So the question is not whether the split is perfectly even. It is whether 694 is bigger than the ordinary wobble a fair 50/50 split produces.

Simulate 10,000 separate worlds where a fair randomizer assigns 20,000 users 50/50, and measure how big the gap between the two arms gets in each one.

```r
# Simulate 10,000 fair 20,000-user splits to see how big the gap gets by chance alone
set.seed(1)
noise_sim <- rbinom(10000, 20000, 0.5)
gap_sim <- abs(2 * noise_sim - 20000)
cat("median gap   :", median(gap_sim), "\n")
cat("95th pct gap :", quantile(gap_sim, 0.95, names = FALSE), "\n")
cat("max gap      :", max(gap_sim), "\n")

# A fine, ordinary split for comparison: Control 10,100, Treatment 9,900
pass_case <- c(control = 10100, treatment = 9900)
cat("pass_case gap:", abs(diff(pass_case)), "\n")
#> median gap   : 95
#> 95th pct gap : 278.1
#> max gap      : 522
#> pass_case gap: 200
```

`rbinom(10000, 20000, 0.5)` draws 10,000 separate counts of how many of 20,000 fair coin tosses came up Control, each one a complete simulated experiment. In the typical run, the gap between the two arms is only 95. Only the worst 5% of these 10,000 fair runs pass 278.1, and no run in all 10,000 goes past 522.

A split like 10,100 against 9,900, a gap of 200, sits comfortably inside that range: ordinary noise, nothing to flag. The checkout experiment's gap of 694 does not. It sits far outside anything the 10,000 fair simulated splits produced, which is the first sign that this is not pure chance.

=== step === concept
## Turning the gap into one number: the chi-square statistic

10,000 simulated splits give a convincing picture, but practitioners do not usually rerun a simulation every time they check a split. They use a direct formula built for exactly this situation, the **chi-square goodness-of-fit statistic**, often written as \(\chi^2\).

The statistic compares each arm's observed count against its expected count and turns the comparison into one number.

\[ \chi^2 = \sum \frac{(\text{observed} - \text{expected})^2}{\text{expected}} \]

For each arm, take the gap between observed and expected, square it so a shortfall counts the same as an overage, then divide by what was expected. Add the two arms together and that sum is \(\chi^2\).

Compute it from the checkout experiment's numbers.

```r
# Turn the gap into one number: the chi-square goodness-of-fit statistic
chi_sq <- sum((observed - expected)^2 / expected)
chi_sq
#> [1] 24.0818

# Chi-square on 1 degree of freedom is a squared z-score, so its square
# root reads like one: how many standard deviations the split sits from even
sqrt(chi_sq)
#> [1] 4.907321
```

347 squared over 10,000 is 12.04 for Control, and the same 12.04 for Treatment, since the two gaps are mirror images of each other. Add them and you get 24.08, the chi-square statistic for this split, on what statisticians call **1 degree of freedom**. With two arms and a fixed total of 20,000, one arm's count gives you the other, so only one number is free.

That number alone does not mean much yet. But chi-square on 1 degree of freedom has a convenient property: it is a squared standard normal value. So its square root, 4.91, reads like a z-score, something you already understand: the number of standard deviations this split's gap sits from a perfectly even one.

=== step === widget
## Is 24.08 big enough to matter?

A chi-square of 24.08 needs a yardstick before you can call it big or small. Its square root, 4.91, puts it on a scale you know: a z-score on the standard normal curve, the bell curve centered at zero that a perfectly even split's gap would sit on.

Drag the slider to 4.91, where this split's z-score sits, and watch how much of the curve's area falls beyond it on both sides.

::widget null-distribution {"tails":2,"max":6,"start":4.91,"label":"root chi-square for the checkout split"}

That shaded area is the **p-value**. If a fair randomizer were splitting users 50/50, it is the share of the time a gap this large or larger would turn up by pure chance. At 4.91 standard deviations out, the shaded area is razor thin, and the widget's readout agrees: reject the idea that the randomizer is working as intended.

A p-value this small, rounded to three decimal places, does not mean the real chance is zero. It means the true value is smaller than three decimal places can show: a working randomizer does not produce a split this far from even.

=== step === quiz
## Quick check: what does a p-value this small actually tell you?

The checkout split's chi-square came out at 24.08, with a p-value so small the widget could only show it as 0.000. What does a result like that tell you?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 694-user gap proves the new checkout page hurt conversion among the users it was shown to. ::no
- A split this far from even would almost never come from a working randomizer by chance, so something in assignment or logging broke. ::ok Right. The p-value says nothing about conversion. It only says whether the split is plausible from a correctly working 50/50 randomizer. A result this extreme means something upstream of the metric broke.
- 20,000 users is too small a sample to say anything about the split. ::no
- The chi-square test itself must be miscalibrated, since no real experiment should return a p-value this small. ::no The chi-square test is not under suspicion here. It is doing its job: flagging that a split this lopsided essentially never comes from a correctly working 50/50 randomizer. The problem is upstream, in assignment or logging, not in the test.

=== step === concept
## Running the test properly: chisq.test() in R

Simulating 10,000 fair splits and computing chi-square by hand both got you to the same place. In R, `chisq.test()` does the whole thing in one line.

Run it on the checkout experiment's counts, against the 50/50 split you expected.

```r
# Run the sample ratio mismatch check properly with R's own chi-square test
chisq.test(observed, p = c(0.5, 0.5))
#>
#> 	Chi-squared test for given probabilities
#>
#> data:  observed
#> X-squared = 24.082, df = 1, p-value = 9.233e-07
```

`X-squared = 24.082` matches the 24.08 you worked out by hand, and `df = 1` is the one degree of freedom from before. Read `p-value = 9.233e-07` closely. It is R's way of writing 0.0000009233, the exact number the widget's slider could only show as 0.000: nine chances in ten million. That is not zero, but it is close enough that a working 50/50 randomizer essentially never produces a split this lopsided.

=== step === concept
## What a failed SRM means mechanically

A failed SRM check does not tell you what broke. It tells you only that something broke between two events: the moment a user gets assigned to an arm and the moment that assignment gets logged. In a healthy experiment, those two counts are the same number. In this one, they are not.

The two counts drift apart for a short list of mechanical reasons, and all of them share the same shape: something happens to one arm's users, between assignment and logging, that does not happen equally to the other arm's users.

1. **An exposure gap.** A user gets assigned to an arm, but leaves the page before the tracking event that records that assignment fires. If one arm's experience is slower or heavier to load, more of its users leave before being logged, and that arm's logged count comes in short even though its assigned count was correct.
2. **A bucketing or hashing bug.** The randomizer typically hashes a user ID into a bucket number and assigns an arm based on that bucket. If the bucket ranges are uneven or the hash function is biased, the assignment is not a true 50/50 split from the start.
3. **A redirect added to only one arm.** If Treatment sends users through an extra redirect step that Control does not have, users on a slow or unstable connection are more likely to drop out of Treatment during that redirect, before they reach the point where they get logged.
4. **A bot filter that catches one arm's traffic unevenly.** If a filter removes traffic based on something that correlates with the arm, say a different URL or page structure for Treatment, the filter can strip out more of one arm's users than the other, even though neither arm attracted more bots.

Every one of these breaks something before anyone measures the metric you care about, and none of them is a problem with the metric itself. That is why you have to investigate a failed SRM check before you trust anything else about the experiment.

=== step === widget
## Where the mismatch actually is

A mechanical cause always leaves a trace somewhere in the data, usually in a segment where it hits harder than everywhere else. Break the same 20,000 users down by device, desktop or mobile, and the trace shows up immediately.

::widget styled-table {"cols":["device","control","treatment","gap"],"rows":[["Desktop",5800,5800,0],["Mobile",4547,3853,694]],"title":"Where the mismatch is","note":"Same 20,000 users, split by device."}

Desktop splits perfectly: 5,800 and 5,800. The entire 694-user gap sits inside Mobile, where Control logged 4,547 and Treatment logged only 3,853. Toggle to the report table above and the same numbers read the same way, just formatted.

That pattern points to one of the mechanical causes from before: an exposure gap. The redesigned checkout page is heavier to load on mobile than the old one. So some mobile users who were assigned to Treatment left the page before the tracking pixel that logs their assignment fired, while desktop users, on faster connections, mostly stayed long enough to be counted either way.

=== step === concept
## Why the result becomes unusable, not merely suspicious
::prose-only the selection-bias argument builds directly on the device breakdown from the step before, with no new visual needed

You may be tempted to treat the SRM as a footnote: mention it in the report, then look at the conversion numbers anyway. That is the wrong move, and the device breakdown you just saw shows why.

The mobile Treatment users who never got logged were not a random handful of mobile users. Whatever made them likely to bounce before the tracking pixel fired, such as a slow device, a weak connection or an impatient visit, is not random with respect to whether they would have bought something. A visitor who bounces off a slow-loading page is also less likely to sit through a checkout flow and buy.

So the mobile Treatment users who remain in the data are no longer a fair comparison group. They are the mobile visitors who happened to have fast enough connections and enough patience to survive the page until they were logged, filtered by the kind of trait that also affects whether someone converts. Compare their conversion rate to Control's and you no longer measure just the checkout redesign. You also measure this hidden filter mixed in with it, and the logged data alone cannot tell you how much of the difference comes from each.

[KEY INSIGHT]
A caveat tells the reader to be a little less confident in a number that is still basically right. A failed SRM is not that. The surviving Treatment sample is a different, filtered population from Control, so the conversion numbers the two groups report are not comparable, however the arithmetic comes out.

That is why a failed SRM check does not get a footnote. It gets a fix: find the mechanical cause, repair it, and rerun the whole experiment from scratch, so you compare two groups built the same way again.

=== step === quiz
## Quick check: so what's the right next step?

The checkout experiment failed its SRM check, and you have traced the gap to mobile exposure. What do you do next?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Keep the conversion result as it is, and add a caveat in the report noting that the SRM check failed. ::no
- Drop the mobile users from the analysis and report the desktop-only comparison instead. ::no
- Fix the mobile exposure or logging bug that caused the mismatch, then rerun the whole experiment from scratch. ::ok Right. The surviving Treatment sample is no longer a fair comparison group, and no amount of re-slicing or caveating the current data fixes that. Only a clean rerun, after you fix the mechanical cause, produces two groups built the same way again.
- Rerun the same chi-square test at a stricter significance threshold, like 0.01 instead of 0.05, to be more certain. ::no A stricter threshold changes how extreme a gap has to be before you call it an SRM. It does nothing about the mismatch that is already there: this split failed at 0.05 by a wide margin, and a stricter bar does not un-break the mobile exposure problem that caused it.

=== step === tryit
## Your turn: does this split pass or fail its own SRM check?

Take a new, borderline split from a different experiment: Control logged 10,140 users, Treatment 9,860, against an intended 50/50 split of the same size.

The vector below is already built for you. Add the one line that runs the same check you just ran on the checkout data, then press Run and Check.

```r
# borderline_case holds a new split: Control 10,140, Treatment 9,860,
# against an intended 50/50 split
borderline_case <- c(control = 10140, treatment = 9860)

# Run the sample ratio mismatch check on borderline_case, the same way
# you ran it on the checkout experiment's own counts
```
::check {"regex": "(?=[\\s\\S]*chisq[.]test)(?=[\\s\\S]*10140)(?=[\\s\\S]*9860)(?=[\\s\\S]*0[.]5)", "gate": true, "difficulty": "intermediate", "ok": "Right: chi-square comes out at 3.92 with a p-value of 0.0477, just under the usual 0.05 line. This split fails its SRM check, barely, which is the kind of case an SRM check is built to catch.", "no": "Call chisq.test() on borderline_case against the same 50/50 split you used before: chisq.test(borderline_case, p = c(0.5, 0.5))."}
::solution
```r
# Run the sample ratio mismatch check on the borderline split
borderline_case <- c(control = 10140, treatment = 9860)
chisq.test(borderline_case, p = c(0.5, 0.5))
#>
#> 	Chi-squared test for given probabilities
#>
#> data:  borderline_case
#> X-squared = 3.92, df = 1, p-value = 0.04771
```

A p-value of 0.0477 sits just under the usual 0.05 line, so this split fails its SRM check too, but barely. That is the realistic case: most SRM failures are not as extreme as the checkout experiment's nine-in-ten-million p-value. They look like this, a split a little too far from even to wave away, and the same test catches both.

=== step === concept
## References

- Fabijan, A., Dmitriev, P., McFarland, C., Vermeer, L., Holmstrom Olsson, H., and Bosch, J. (2019). [Diagnosing Sample Ratio Mismatch in Online Controlled Experiments](https://doi.org/10.1145/3292500.3330722): A Taxonomy and Rules of Thumb for Practitioners. KDD 2019. The taxonomy this lesson's mechanical causes, exposure gaps, bucketing bugs, redirects, and bot filters, are drawn from.
- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The chapter on trust and Twyman's law that places the sample ratio mismatch check first among experiment health checks.
- R Core Team. [Pearson's Chi-squared Test for Count Data](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html). The documentation for `chisq.test()`, the goodness-of-fit test this lesson runs.
- Casella, G. and Berger, R. L. Statistical Inference, 2nd ed. Duxbury. The result that a chi-squared variable on 1 degree of freedom is a squared standard normal, which connects the chi-square statistic to the null-distribution widget.
- Kohavi, R. and Longbotham, R. (2017). Online Controlled Experiments and A/B Testing. Encyclopedia of Machine Learning and Data Mining.

=== step === complete
## Quick recap

Run back through what the checkout experiment's sample ratio mismatch taught you.

- A **sample ratio mismatch** is a gap between the split an experiment intended and the split it logged, 10,347 against 9,653 here instead of an even 10,000 and 10,000. It says nothing about the metric.
- The **chi-square goodness-of-fit statistic** turns that gap into one number, 24.08 on 1 degree of freedom here, computed the same way whether you work it out by hand or let `chisq.test()` do it: X-squared = 24.082, p-value = 9.233e-07.
- A failed check always has a mechanical cause: an exposure gap, a bucketing bug, an uneven redirect, or an uneven bot filter. Here it was an exposure gap, concentrated entirely in mobile, where the redesigned page loaded too slowly for some Treatment users to get logged.
- The result does not get a caveat. The surviving Treatment sample is a different, filtered population from Control, so the two groups are no longer comparable, and the only fix is to repair the mechanical cause and rerun the whole experiment.

Before you trust any number that comes out of a passed SRM check, ask one more thing: is the number too good, or too strange, to be true?
