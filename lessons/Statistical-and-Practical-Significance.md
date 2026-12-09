---
title: "Decision Making and Communication Lesson 2: Statistical and Practical Significance"
catalog_blurb: "When a significant result isn't worth shipping, and a non-significant one is."
description: "Larkspur's onboarding test is significant but too small to ship. Its notification test is not significant but clears the bar. Here is how to tell them apart."
keywords: "statistical significance, practical significance, p-value, confidence interval, two-proportion z-test, effect size, A/B testing, decision threshold"
post_type: "LESSON"
curriculum_id: "3.100.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "2"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_next: "Decision-Theory-and-Expected-Loss.html"
course_prev: "Reading-and-Reporting-an-Effect-Size.html"
---

=== step === cover
## Statistical and Practical Significance

Today let's understand the difference between a result being statistically significant and a result being worth acting on, using two real decisions from Larkspur, a daily habit-tracking app.

Larkspur tracks day-7 retention: the share of new signups who are still active a week after they join. It is the team's activation metric, the number that tells them whether a change actually keeps people around.

The product team ran two tests on it. The first redesigned onboarding: 400,000 signups saw the old flow, 400,000 saw the new one, and day-7 retention moved from 20.0% to 20.3%, a lift of 0.30 percentage points. The second changed when the daily reminder notification goes out, morning instead of evening, and is still running in beta: 400 signups per arm, with retention moving from 20.0% to 24.0%, a lift of 4.00 percentage points.

Here are those two lifts side by side.

::widget chart-plotter {"data":[{"x":"Onboarding redesign","y":0.30,"fill":"Onboarding redesign"},{"x":"Notification timing","y":4.00,"fill":"Notification timing"}],"geoms":["bar"],"x":"experiment","y":"lift in day-7 retention (points)"}

Onboarding ran on 400,000 signups a side and moved retention by 0.30 points. Notification timing ran on only 400 signups a side, still in beta, and moved it by 4.00 points, over ten times as much. Which one should Larkspur ship? That is the question this lesson answers.

=== step === concept
## What a p-value tells you, and what it leaves out

Start with the onboarding test, the one that ran at full scale.

Before asking whether 0.30 points is worth anything, check whether it is even real, rather than the kind of gap you would expect anyway from showing two different sets of 400,000 people two different pages. The way to check that is a **p-value**.

To compute one, you first assume the opposite of what you are trying to show: that the redesign changed nothing at all, and the two groups' true retention rate is exactly the same. That assumption is called the **null hypothesis**. Then you ask: if the null hypothesis were true, how often would two groups this size, by pure chance, end up at least 0.30 points apart? That chance is the p-value.

For two proportions like this, a retention rate in a control arm against a retention rate in a treatment arm, there is a direct formula for that chance: the **two-proportion z-test**.

\[z = \frac{\hat{p}_2 - \hat{p}_1}{SE_{pooled}}, \quad SE_{pooled} = \sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_1} + \frac{1}{n_2}\right)}\]

Here \(\hat{p}_1\) and \(\hat{p}_2\) are the two arms' observed retention rates, \(n_1\) and \(n_2\) are their sample sizes, and \(\hat{p}\) is the pooled retention rate you get by combining both arms into one, the single rate the null hypothesis assumes they share. `z` measures the gap between the two arms in standard-error units, so the bigger `z` is, the further the observed gap sits from what the null hypothesis predicts. The p-value turns that `z` into a probability using the normal distribution.

Compute it on the onboarding test's real counts: 400,000 signups per arm, 80,000 retained in control (20.0%) and 81,200 retained in treatment (20.3%).

```r
# Run a two-proportion z-test on the onboarding redesign's retention counts
two_prop_ztest <- function(x1, n1, x2, n2) {
  p1 <- x1 / n1
  p2 <- x2 / n2
  diff <- p2 - p1

  p_pool <- (x1 + x2) / (n1 + n2)
  se_pool <- sqrt(p_pool * (1 - p_pool) * (1 / n1 + 1 / n2))
  z <- diff / se_pool
  p_value <- 2 * pnorm(-abs(z))

  se_unpooled <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
  ci <- diff + c(-1, 1) * 1.96 * se_unpooled

  list(diff_points = diff * 100, z = z, p_value = p_value, ci_points = ci * 100)
}

onboarding <- two_prop_ztest(x1 = 80000, n1 = 400000, x2 = 81200, n2 = 400000)
round(c(z = onboarding$z, p_value = onboarding$p_value), 4)
#>       z p_value 
#>  3.3447  0.0008 
```

`z` comes out to 3.3447, and the p-value that goes with it is 0.0008. That means if onboarding truly made no difference, two groups of 400,000 would land 0.30 points apart or further only about 8 times in every 10,000 tries. That is rare enough that almost nobody would call it chance. The gap is real: Larkspur's onboarding redesign did move retention.

But read that last sentence again, and notice what it never said. It never said how much 0.30 points is worth, in dollars, in engineering time, or against anything the team actually cares about. A p-value only ever answers one question: how surprising is this gap, assuming nothing changed. Whether that gap is big enough to matter is a completely different question, and it is the one that actually decides what gets shipped.

=== step === concept
## A number worth shipping, the practical significance threshold
::prose-only one number set against the 1.0 point bar, read directly from the running example; nothing new to compute yet

0.30 points being real is one thing. Whether it is worth shipping is another question entirely, and it has nothing to do with the p-value.

Every change to onboarding costs Larkspur engineering time, QA, and the risk of breaking something else in a flow millions of people go through. Before either test ran, Larkspur's growth team decided how big a retention lift would have to be to justify that cost: **1.0 percentage point** of day-7 retention. Below that bar, even a completely real, completely proven lift is not worth shipping. Above it, the lift pays for itself.

That bar is called **practical significance**: not whether a result is real, but whether it is big enough to matter. Statistical significance asks "is this gap real, or just noise?" Practical significance asks "is this gap big enough to be worth anything?" They are two different questions, decided by two different numbers, and a result can answer one of them and fail the other.

Larkspur's onboarding redesign moved retention by 0.30 points, well under that 1.0 point bar.

=== step === widget
## What a 95% interval actually means

The onboarding test's z-test also produces a **95% confidence interval**: a range of plausible values for the true lift, not just the single number 0.30. Before reading that interval for real, it helps to see what "95%" actually buys you, because it is easy to misread.

Here is a small interactive version of the same idea. It does not use Larkspur's own data; it draws 60 samples of size `n` from a known, simulated population, so for once you get to see the true value, builds a 95% confidence interval from each sample, and counts how many of those 60 intervals actually contain it.

::widget ci-coverage {"method":"z","parent":"norm","n":10}

Right now `n` sits at 10. Drag the slider down toward 5 and the intervals widen, and some clearly miss the true value, marked as misses. Drag it up toward 80 and the intervals narrow, hugging closer to the truth, and the hit count climbs toward 58 or so out of 60, close to the 95% the label promises.

This widget cannot reach Larkspur's sample sizes. 80 is its own ceiling, nowhere near the 400 signups in the notification test or the 400,000 in the onboarding test. But the pattern it shows holds at any scale: a bigger sample gives a tighter interval.

That is exactly why, soon, onboarding's own interval is going to come out narrow and notification's is going to come out wide. One test ran on 400,000 signups a side, the other on 400.

What "95%" means is not a probability about any one interval you happen to build. It means that if you kept repeating this exact procedure, drawing a new sample and building a new interval each time, about 95% of those intervals, across all those repeats, would contain the true value. Any single interval either contains the truth or it does not, and there is no way to know which from the interval alone.

=== step === concept
## The onboarding test, worked through, significant and still not worth shipping

Now read off the onboarding test's own interval, the one its z-test already built.

\[(\hat{p}_2 - \hat{p}_1) \pm 1.96 \times SE, \quad SE = \sqrt{\frac{\hat{p}_1(1-\hat{p}_1)}{n_1} + \frac{\hat{p}_2(1-\hat{p}_2)}{n_2}}\]

This is the same shape of calculation as the z-test's `z`, but it uses each arm's own observed rate to measure spread, instead of the single pooled rate the null hypothesis assumed. 1.96 is the same number from the widget above: the cutoff that leaves 95% of a normal distribution in the middle.

```r
# Read off the onboarding test's lift and 95% confidence interval, in points
round(c(diff_points = onboarding$diff_points,
        ci_low_points = onboarding$ci_points[1],
        ci_high_points = onboarding$ci_points[2]), 4)
#>    diff_points  ci_low_points ci_high_points 
#>         0.3000         0.1242         0.4758 
```

The interval runs from 0.1242 to 0.4758 points. That is narrow, exactly what you would expect from a test built on 400,000 signups per arm: the widget above just showed that more signups means a tighter interval, and 400,000 is about 5,000 times its own ceiling of 80.

Now set that interval against the 1.0 point bar from two steps back. Both ends, 0.1242 and 0.4758, sit below 1.0. Not just the point estimate of 0.3000, the entire range of plausible true lifts sits under the bar. Even in the best case the data can support, the true lift is less than half the size needed to earn its engineering cost.

So the onboarding test is statistically significant, p = 0.0008, and genuinely well estimated, with a narrow interval that rules out a lift anywhere near 1.0 point. And it still fails practical significance. The honest decision is to not ship the redesign as built: the lift is real, but too small to be worth what it costs.

=== step === quiz
## Quick check: reading a confidence interval against a cost bar

Onboarding's interval just came out at 0.1242 to 0.4758 points, at 95% confidence. Which sentence reads that correctly?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- There is a 95% chance that the true lift falls somewhere between 0.1242 and 0.4758 points. ::no
- If Larkspur reran this exact test many times and built an interval the same way each time, about 95% of those intervals would contain the true lift. This particular interval either contains it or it does not, and there is no way to tell which from the interval alone. ::ok Exactly. The 95% describes the long-run behaviour of the procedure, not a probability about this one interval. That is the same thing the widget two steps back was counting: hits out of 60 repeats, not a single repeat.
- 95% of Larkspur's signups personally experienced a lift somewhere in that range. ::no
- Because the interval sits entirely above zero, it proves the redesign caused the lift. ::no None of the other readings hold up. A confidence interval says nothing about any one signup's experience, and ruling out zero is evidence the gap is real, not proof of what caused it on its own, though here the controlled test design is what actually supports that causal claim. What "95%" promises is about the procedure across repeats: build an interval this way 100 times, and about 95 of them would contain the true lift. This one either does or it does not.

=== step === concept
## The notification test, worked through, not significant but not yet disproven

Run the exact same two-proportion z-test on the second experiment: moving the daily reminder from evening to morning. It is still in beta, running on only 400 signups per arm, 80 retained in control (20.0%) and 96 retained in treatment (24.0%).

```r
# Run the same two-proportion z-test on the notification-timing test's counts
notification <- two_prop_ztest(x1 = 80, n1 = 400, x2 = 96, n2 = 400)
round(c(z = notification$z, p_value = notification$p_value,
        diff_points = notification$diff_points,
        ci_low_points = notification$ci_points[1],
        ci_high_points = notification$ci_points[2]), 4)
#>              z        p_value    diff_points  ci_low_points ci_high_points 
#>         1.3656         0.1721         4.0000        -1.7345         9.7345 
```

The lift itself, 4.0000 points, is over ten times the size of onboarding's. But `z` comes out to only 1.3656, and the p-value is 0.1721, well above the usual 0.05 cutoff. By the usual rule, this result is not statistically significant.

Look at why. The interval runs from -1.7345 to 9.7345 points, and it straddles zero: the data cannot yet rule out that notification timing does nothing at all. That follows directly from the sample size. 400 signups a side is a tiny fraction of onboarding's 400,000, so the same shrink-with-n pattern the widget showed earlier cuts the other way here: a small sample gives a wide interval, and this one is wide enough to include zero.

But look at the upper end of that same interval: 9.7345 points, far past the 1.0 point practical significance bar. The data is honestly uncertain about whether notification timing works at all, but it is just as honestly uncertain about whether it works a lot. "Not significant" here does not mean "no effect." It means under-evidenced: 400 signups a side is not enough to tell apart "no effect" from "a large effect," and the interval's own width says so directly.

Because this test is cheap, still in beta, reversible, and costs little to extend, the decision is not to ship it and not to shelve it either. It is to gather more data. A beta notification change costs far less to keep running than Larkspur's onboarding flow costs to rebuild, so there is little reason to stop early on a result this inconclusive.

=== step === concept
## Putting effect size and cost side by side, the decision rule
::prose-only the three-question decision rule stated as a list, then applied to the two results already computed; nothing new to compute

Two results, two different decisions, and neither decision came from the p-value alone. Pull apart what actually drove each one, and it collapses to three questions.

1. **Does the confidence interval exclude zero?** This is what "statistically significant" means in practice: not a probability, but whether the data rules out "no effect at all" as a plausible explanation.
2. **Does the point estimate, and ideally the whole interval, clear the practical significance bar?** This is the question the p-value never answers. A real effect can still be too small to be worth its cost.
3. **What does it cost to be wrong, in each direction?** Shipping a change that does not help wastes engineering effort and adds risk to a flow that already works. Not shipping, or not testing further, a change that does help means leaving real retention on the table.

Apply it to onboarding: the interval excludes zero (yes, it is significant), the interval does not clear 1.0 point (no, it misses the bar), and shipping it anyway costs real engineering time for a gain the data says will not cover it. Shelve it.

Apply it to notification timing: the interval does not exclude zero (no, it is not significant), but its upper end reaches well past 1.0 point (yes, it might clear the bar by a wide margin), and the cost of running the cheap, reversible beta a while longer is low next to what a real 4.0 point lift would be worth. Keep testing.

Neither decision needed anything beyond what you already computed for each test. The rule just puts the three pieces in one place instead of reading the p-value alone and stopping there.

=== step === widget
## Seeing both experiments on one plane

Put both results on one chart: the size of the lift along the bottom, the p-value up the side.

::widget chart-plotter {"data":[{"x":0.30,"y":0.0008,"fill":"Onboarding redesign"},{"x":4.00,"y":0.1721,"fill":"Notification timing"}],"geoms":["point"],"x":"Lift in day-7 retention (points)","y":"p-value","code":{"point":"ggplot(df, aes(x, y, color = fill)) +\n  geom_point(size = 3) +\n  geom_hline(yintercept = 0.05, linetype = \"dashed\") +\n  geom_vline(xintercept = 1.0, linetype = \"dashed\")"}}

The dashed horizontal line marks the usual 0.05 significance cutoff. The dashed vertical line marks Larkspur's 1.0 point practical significance bar. Onboarding's point sits left of the vertical line and under the horizontal one: small lift, significant. Notification timing's point sits right of the vertical line and over the horizontal one: a much bigger lift, not yet significant.

Neither point sits in the same quadrant. That is exactly why the two decisions came out different, and why reading either test by its p-value alone, without also asking where it sits against the 1.0 point bar, would have gotten both of them wrong.

=== step === quiz
## Closing check: which result ships, which waits

Both of Larkspur's tests are now computed: onboarding significant at p = 0.0008 with an interval of 0.1242 to 0.4758 points, entirely under the 1.0 point bar; notification timing not significant at p = 0.1721 with an interval of -1.7345 to 9.7345 points, reaching well past the bar. What should Larkspur do with each one?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Ship the onboarding redesign, since it is statistically significant, and shelve notification timing, since it is not. ::no
- Shelve the onboarding redesign, since its entire interval sits under the 1.0 point bar, and keep testing notification timing, since its interval reaches well past the bar even though it has not yet reached significance. ::ok Right. Statistical significance and practical significance answered different questions for each test. Onboarding passed the first and failed the second; notification timing failed the first, but its interval has not ruled out passing the second either, which is a reason to gather more data, not to stop.
- Shelve both. Neither test reached a p-value comfortably below 0.01, so neither is trustworthy enough to act on. ::no
- Notification timing's p-value of 0.1721 shows the new send time has no real effect on retention, so stop testing it now. ::no A p-value above 0.05 never proves an effect is absent, it only means this sample was not enough to rule out zero. Onboarding's own interval, entirely under 1.0 point, is the test that should be shelved, not the one with the bigger lift and the wider interval. Notification timing's interval still reaches to 9.7345 points, far past the practical bar, so "no effect" is not what the data actually says here.

=== step === tryit
## Your turn: a third Larkspur result

Larkspur ran one more test: a simplified sign-up form. 10,000 signups saw the old form and 10,000 saw the simplified one. Day-7 retention moved from 20.0% (2,000 of 10,000 retained) to 22.0% (2,200 of 10,000 retained).

Use `two_prop_ztest()`, the same function from a few steps back, to run the test on these counts. Then apply the three-question rule: does the interval exclude zero, does it clear the 1.0 point bar, and given this is a simplified, low-risk form change rather than a costly engineering rebuild, is the evidence enough to act on? Write your decision as `"ship"`, `"hold"` or `"wait"`.

```r
# Run the two-proportion z-test on the sign-up form test's counts
signup <- two_prop_ztest(x1 = ____, n1 = ____, x2 = ____, n2 = ____)
round(c(z = signup$z, p_value = signup$p_value,
        diff_points = signup$diff_points,
        ci_low_points = signup$ci_points[1],
        ci_high_points = signup$ci_points[2]), 4)

# Apply the three-question rule, then write your decision
decision <- "____"
decision
```
::check {"regex": "(?=[\\s\\S]*0\\.8713)(?=[\\s\\S]*(ship|hold|wait))", "gate": true, "difficulty": "beginner", "ok": "Right. z = 3.4721, p = 0.0005, well under 0.05: the interval excludes zero. The point estimate, 2.0000 points, clears the 1.0 point bar twice over, and even though the interval's own lower edge, 0.8713, sits just under 1.0, the sign-up form is a small, low-risk change, not a costly rebuild. Significant, a point estimate comfortably past the bar, and low cost to being wrong: ship it.", "no": "Fill in the sign-up form's real counts: x1 = 2000, n1 = 10000, x2 = 2200, n2 = 10000. Then read the result the same way the decision rule did earlier: does the interval exclude zero, does the estimate clear 1.0 point, and what does being wrong cost here."}
::solution
```r
# Run the two-proportion z-test on the sign-up form test's counts, then decide
signup <- two_prop_ztest(x1 = 2000, n1 = 10000, x2 = 2200, n2 = 10000)
round(c(z = signup$z, p_value = signup$p_value,
        diff_points = signup$diff_points,
        ci_low_points = signup$ci_points[1],
        ci_high_points = signup$ci_points[2]), 4)
#>              z        p_value    diff_points  ci_low_points ci_high_points 
#>         3.4721         0.0005         2.0000         0.8713         3.1287 

decision <- "ship"
decision
#> [1] "ship"
```

=== step === concept
## References

- [Practical Significance: A Concept Whose Time Has Come](https://doi.org/10.1177/0013164496056005002) - Kirk, R.E. (1996), Educational and Psychological Measurement, 56(5), 746-759. Names and defines the distinction this lesson teaches, between a result being real and a result being worth acting on.
- [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108) - Wasserstein, R.L. and Lazar, N.A. (2016), The American Statistician, 70(2), 129-133. On what a p-value does and does not establish, the grounding for the onboarding test's p-value.
- [The Earth Is Round (p < .05)](https://doi.org/10.1037/0003-066X.49.12.997) - Cohen, J. (1994), American Psychologist, 49(12), 997-1003. The classic case against treating a significance threshold as a stand-in for importance.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D. and Xu, Y. (2020), Cambridge University Press. On setting a practical significance threshold before a test runs, the basis for the three-question decision rule.

=== step === complete
## What you can do now with statistical and practical significance

Larkspur's two tests asked the same underlying question in two different ways. Onboarding's 0.30 point lift was real, p = 0.0008, with an interval entirely under the 1.0 point bar: significant, and still not worth shipping. Notification timing's 4.00 point lift was not yet significant, p = 0.1721, but its interval reached well past the same bar: under-evidenced, not disproven.

To recap:

- **Statistical significance** asks whether a result is real: whether the confidence interval excludes zero, or equivalently, whether the p-value falls under the usual 0.05 cutoff.
- **Practical significance** asks whether a result is big enough to be worth its cost, measured against a threshold set before the test ran, not after seeing the result.
- A result can pass one and fail the other, in either direction. A big, reversible test that misses significance is not proof of no effect, just a sign that it needs more data.
- The three-question rule ties them together: does the interval exclude zero, does the estimate clear the practical bar, and what does being wrong cost in each direction. That rule, not the p-value alone, is what actually decided what Larkspur does next with each test.
