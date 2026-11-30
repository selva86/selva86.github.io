---
title: "Experiment Design and Power Lesson 1: An A/B Test, End to End"
catalog_blurb: "Walk one A/B test from question to ship decision, start to finish."
description: "Larkspur tests an orange Buy Now button against the old blue one, then runs the whole A/B test loop by hand: question, hypothesis, split, test, decide."
keywords: "A/B test, two-proportion z-test, prop.test, null hypothesis, p-value, confidence interval, conversion rate, random assignment, experiment design, hypothesis testing"
post_type: "LESSON"
curriculum_id: "3.30.1"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "1"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Randomisation-Units.html"
course_prev: ""
---

=== step === cover
## An A/B Test, End to End

Today let's walk through one complete A/B test, from the question that starts it to the ship decision it ends on.

Larkspur is an online store, and right now its checkout page ends with a blue Buy Now button. The product team wants to know if changing that button to orange gets more visitors to buy. So they are going to run an experiment, and every A/B test, this one included, follows the same six stages.

Here is that loop, the same one you will walk through for Larkspur's button test.

::widget process-flow {"steps":[{"title":"Ask the question","sub":"name the metric you want to move, and what counts as success"},{"title":"State the hypothesis","sub":"assume the button changes nothing, so any gap you see might just be chance"},{"title":"Split visitors at random","sub":"send each visitor to one button, so the two groups start out alike"},{"title":"Run the test","sub":"let both buttons run long enough to collect real conversions"},{"title":"Test the gap","sub":"ask whether a gap this size is still believable under pure chance"},{"title":"Decide","sub":"ship the orange button only once chance has been ruled out"}]}

That loop is the whole shape of this lesson. Each box becomes one step, worked out in full, in the order you see it here.

=== step === concept
## Turning a product question into a test
::prose-only the comparison is stated in words here; the real counts and the chart arrive in the next two steps

Larkspur's checkout page currently shows a blue Buy Now button. The product team's question is simple to say, but it needs to be made precise before anyone can test it: does an orange Buy Now button get more visitors to buy than the blue one?

To test that, you need three things nailed down before any data comes in.

First, the metric: what number will decide the answer? Here it is the conversion rate, the share of visitors who buy, computed as the number of purchases divided by the number of visitors who saw the page.

Second, the groups: who sees which button? Larkspur assigns 10,000 checkout visitors to see the current blue button, called the control group, and another 10,000 to see the new orange button, called the treatment group.

Assigning visitors at random, rather than letting them pick, is what makes a fair comparison possible. It spreads every other difference between visitors, the device they use, the time of day, how much they already wanted to buy, evenly across both groups, so the only thing that differs on purpose is the button's color.

With the metric fixed and the groups split, Larkspur runs the test and waits for the purchases to come in.

=== step === concept
## Running the test and reading the raw counts

Once the test window closes, Larkspur counts how many visitors in each group actually bought something.

Press Run to build that count into a small table and see each group's conversion rate.

```r
# Build the test's raw counts and compute each group's conversion rate
button_test <- data.frame(
  group = c("control", "treatment"),
  n = c(10000, 10000),
  conversions = c(1000, 1150)
)
button_test$rate <- button_test$conversions / button_test$n

button_test
#>       group     n conversions  rate
#> 1   control 10000        1000 0.100
#> 2 treatment 10000        1150 0.115
```

`button_test` holds one row per group: how many visitors saw that button (`n`), how many of them bought (`conversions`), and the `rate` column, conversions divided by n.

Read the rate column as a percentage. The control group, the blue button, converted 10.0% of its 10,000 visitors, and the treatment group, orange, converted 11.5% of its 10,000. That is a gap of 1.5 percentage points, the orange button ahead of the blue one.

[NOTE]
A percentage point is not the same thing as a percent change. Going from 10.0% to 11.5% is a rise of 1.5 percentage points, but as a percent change in purchases, it is a 15% jump (1.5 divided by 10.0). This lesson sticks to percentage points throughout, since that is the unit the test itself is measured in.

=== step === widget
## Comparing the two groups, and why a gap alone proves nothing

Here is that 1.5 point gap as a chart, the two conversion rates side by side.

::widget chart-plotter {"data":[{"x":"Control (blue)","y":10.0},{"x":"Treatment (orange)","y":11.5}],"x":"button","y":"conversion_rate","geoms":["bar"]}

The orange bar sits above the blue one. But a taller bar is not, on its own, proof that the orange button caused it. Larkspur split 20,000 visitors at random into two groups of 10,000, and even two groups built by a fair coin flip will rarely come out at exactly the same rate. Some of that 1.5 point gap could just be which particular visitors happened to land in which group.

To check whether the gap is more than that, you first have to state the boring explanation and test it directly. That boring explanation is called the null hypothesis, written H0: the orange button changes nothing, and the entire 1.5 point gap is the kind of wobble that random assignment alone can produce even when both buttons convert at exactly the same underlying rate.

H0 is not a guess anyone believes. It is the question's opposite, stated exactly, so you have something precise to test the data against. If the data would be very unusual under H0, that counts as evidence against it. If the data look ordinary under H0, there is nothing yet to act on.

=== step === widget
## Is a 1.5-point gap more than noise?

To see how unusual 1.5 points really is under H0, it helps to put it on a common scale, not percentage points, but standard errors: how many units of pure, expected noise the gap sits away from zero.

Under H0, if you ran Larkspur's exact test over and over with both buttons secretly converting at the same rate, the gap you would measure each time would cluster around zero and spread out in a bell-shaped curve, wider or narrower depending on how many visitors you tested. Larkspur's 1.5 point gap happens to land 3.42 standard errors out from the centre of that curve, far out in one of its thin tails.

Here is that same curve, with Larkspur's gap marked and its shaded tail, the p-value, ready for you to drag.

::widget null-distribution {"tails": 2, "start": 3.42, "max": 4, "label": "the Buy Now gap, in standard errors"}

Push the slider further from zero, as if Larkspur's gap had been even bigger, and the shaded area keeps shrinking: a result further from zero is rarer under H0, so it carries a smaller p-value. Pull it back toward zero and the shaded area swells, since small gaps are exactly what pure chance produces most of the time.

At 3.42 standard errors, the shaded area is already thin. That number, 3.42, is called a z-statistic.

=== step === quiz
## Quick check: reading the gap and the null hypothesis

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- A 1.5 point gap can only show up if the orange button is genuinely better. ::no
- The orange button changes nothing under the null hypothesis, so a gap like this can still appear from random assignment alone; the thinner the shaded tail, the rarer that gap is under the null hypothesis, not the more likely. ::ok Exactly. H0 is the precise, boring claim that the button does nothing, and a thin tail says a gap this size would be rare if that claim were true.
- A thinner shaded tail means the gap matters less to Larkspur's business. ::no
- Pulling the slider further from zero makes the shaded tail grow, since a bigger gap looks even less believable. ::no The tail shrinks as the slider moves away from zero, not grows: a result further from the null hypothesis's centre is rarer under it, which is exactly why it carries a smaller p-value. And the null hypothesis itself says the button changes nothing, so the gap you see is the kind of wobble that random assignment alone can produce even then.

=== step === concept
## Computing the test statistic, and what its p-value says

You already saw the shape of this answer: Larkspur's gap sits 3.42 standard errors from zero. Now see where that 3.42 actually comes from, and turn it into an exact p-value.

The test is called a two-proportion z-test, and it runs in three moves.

First, pool the two groups into one shared rate, the rate you would expect if H0 were true and both buttons really did convert at the same underlying rate.

\[ \hat p = \frac{1000 + 1150}{10000 + 10000} = \frac{2150}{20000} = 0.1075 \]

Second, use that pooled rate to compute the standard error, the size of a typical gap you would expect from two random groups of this size, if H0 were true.

\[ SE = \sqrt{0.1075 \times (1 - 0.1075) \times \left(\frac{1}{10000} + \frac{1}{10000}\right)} \]

Third, divide the observed gap by that standard error. That ratio is the z-statistic, how many standard errors the real gap sits from zero.

\[ z = \frac{0.115 - 0.100}{SE} \]

Press Run to carry out all three moves, then check them against R's own `prop.test()`.

```r
# Compute the pooled proportion, standard error, and z-statistic by hand
pooled_p <- sum(button_test$conversions) / sum(button_test$n)
se <- sqrt(pooled_p * (1 - pooled_p) * (1 / button_test$n[1] + 1 / button_test$n[2]))
z <- (button_test$rate[2] - button_test$rate[1]) / se

c(pooled_p = pooled_p, se = se, z = z)
#>    pooled_p          se           z 
#> 0.107500000 0.004380497 3.424269335 

# Confirm the same result with prop.test()
test_result <- prop.test(
  x = button_test$conversions,
  n = button_test$n,
  correct = FALSE
)
test_result
#> 
#> 	2-sample test for equality of proportions without continuity correction
#> 
#> data:  button_test$conversions out of button_test$n
#> X-squared = 11.726, df = 1, p-value = 0.0006165
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.023583098 -0.006416902
#> sample estimates:
#> prop 1 prop 2 
#>  0.100  0.115
```

The by-hand z, 3.42, matches `prop.test()`'s own result exactly: squaring z gives the 11.726 shown as X-squared, and the p-value, 0.0006165, rounds to the 0.0006 you will carry forward.

Read that p-value the way it is actually defined, not the way it sounds. It does not say there is a 0.06% chance the orange button does nothing. It says this: if the orange button truly changed nothing, a gap of 1.5 points or larger would still show up about 6 times in every 10,000 runs of this exact test. The gap is real data, the 0.0006 is how rare that data would be inside the boring, assumed world where H0 holds.

=== step === concept
## From the test result to a ship decision

The z-test gave Larkspur a p-value of 0.0006: a gap this large or larger would show up only about 6 times in 10,000 tests if the button changed nothing. That number alone tells Larkspur the 1.5 point gap is not simply noise. But a p-value never says how big the true improvement actually is, or whether that improvement is big enough to act on. For that, Larkspur needs a confidence interval.

Press Run to get the 95% confidence interval on the treatment's lift, straight from the same counts.

```r
# Get the 95% confidence interval on the treatment's lift over control
lift_test <- prop.test(
  x = c(button_test$conversions[2], button_test$conversions[1]),
  n = c(button_test$n[2], button_test$n[1]),
  correct = FALSE
)
lift_test$conf.int
#> [1] 0.006416902 0.023583098
#> attr(,"conf.level")
#> [1] 0.95
```

Reordering treatment before control in `x` and `n` makes the interval read as the orange button's lift over the blue one, rather than the other way around.

That interval runs from about 0.6 to 2.4 percentage points, and the whole range sits above zero. Combined with the p-value, this says two things at once: the gap is very unlikely to be pure chance, and the true lift is somewhere between a small win and a solid one, never a loss.

The lower end of that range, 0.6 percentage points, matters on its own. On a base rate of 10.0%, a 0.6 point lift is about a 6% relative increase in purchases, worth having even in the worst case the interval allows for. So Larkspur has three numbers pointing the same way: a p-value far below 0.05, an interval that clears zero, and a lift that is large enough to matter even at its smallest plausible size. Larkspur ships the orange button.

[KEY INSIGHT]
A ship decision is never the p-value alone. It needs the p-value to rule out pure chance, the confidence interval to size the true effect honestly, and a judgement about whether even the smallest plausible effect is worth shipping.

=== step === quiz
## Quick check: putting the loop together

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- p = 0.20 means there is a 20% chance this page change did nothing. ::no
- A different test comes back with p = 0.20 and a 95% confidence interval on the lift running from -0.3 to 1.1 percentage points. Since the interval crosses zero and p is well above 0.05, this result does not clear the bar to ship. ::ok Right. A p-value above 0.05 and an interval that straddles zero both say the same thing here: the gap is well within what pure chance alone could produce.
- Because the interval's upper end reaches 1.1 points, the page should ship on the strength of its best-case lift. ::no
- p = 0.20 is close enough to Larkspur's own 0.0006 that both results say the same thing about a button change. ::no A p-value is never a probability about the hypothesis itself, and it does not become more convincing just by sitting near another test's result. Here, p = 0.20 and an interval that crosses zero both say the same thing: a lift this small, or even a loss, is entirely consistent with pure chance, so this result does not clear the bar to ship.

=== step === tryit
## Your turn: test a different pair of numbers

Larkspur runs the same kind of test again, this time on its signup page instead of checkout.

Press Run to load the new counts: control converts 640 of 8,000 visitors, and treatment converts 700 of 8,000.

```r
# Build the signup test's raw counts
signup_test <- data.frame(
  group = c("control", "treatment"),
  n = c(8000, 8000),
  conversions = c(640, 700)
)
signup_test$rate <- signup_test$conversions / signup_test$n

signup_test
#>       group    n conversions   rate
#> 1   control 8000         640 0.0800
#> 2 treatment 8000         700 0.0875
```

That is a gap of 0.75 percentage points, treatment ahead of control, smaller than checkout's 1.5 point gap. Your turn: run a two-proportion test on `signup_test` the same way you ran one on `button_test`, and read what it says about this gap.

```r
# signup_test is already built, holding control and treatment
# counts for the signup page.
# Run a two-proportion test on signup_test's conversions and n,
# and print the result.
# One line. Press Check when you have it.
```
::check {"regex": "prop[.]test[(][^)]*signup_test[$]conversions", "gate": true, "difficulty": "intermediate", "ok": "Right: p = 0.092, well above 0.05, and a 95% confidence interval running from about -1.6 to 0.1 percentage points, crossing zero. Unlike checkout's button, this signup gap is not yet distinguishable from pure chance.", "no": "Call prop.test() the same way you did earlier, with the two groups' conversions and n from signup_test: prop.test(signup_test$conversions, signup_test$n)."}
::solution
```r
# Run a two-proportion test on signup_test's conversions and n
prop.test(signup_test$conversions, signup_test$n)
#> 
#> 	2-sample test for equality of proportions with continuity correction
#> 
#> data:  signup_test$conversions out of signup_test$n
#> X-squared = 2.8352, df = 1, p-value = 0.09222
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.016208763  0.001208763
#> sample estimates:
#> prop 1 prop 2 
#> 0.0800 0.0875
```

Read the three numbers the same way you read Larkspur's checkout test. The p-value, 0.092, is well above 0.05, so a gap this size is not especially rare under the null hypothesis. And the 95% confidence interval, about -1.6 to 0.1 percentage points, crosses zero: the true effect could be a small loss, nothing at all, or a small gain. Put together, this signup test has not yet ruled out pure chance, so there is no case yet to ship the new signup page.

=== step === complete
## What this loop sets up next

You just walked one A/B test from its opening question to its ship decision. Six stages carried the whole thing.

1. Ask the question: does the orange Buy Now button raise checkout conversion over the blue one?
2. State the hypothesis: assume the button changes nothing, and test that claim directly.
3. Split visitors at random: 10,000 to the blue button, 10,000 to the orange one.
4. Run the test: collect real conversions from both groups.
5. Test the gap: measure how many standard errors the observed gap sits from zero.
6. Decide: combine the p-value, the confidence interval, and the size of the lift into a ship or no-ship call.

For Larkspur's own button test, the numbers were a p-value of 0.0006, a 95% confidence interval on the lift running from about 0.6 to 2.4 percentage points, and a decision to ship.

One thing stayed fixed throughout this lesson and is worth naming before you move on: which unit gets randomised. Every visitor here was randomised on their own, as an individual. But a visitor is not always the right unit to split on, a user, a session, a device and a cluster are all options, and changing which one you randomise can change the answer even on the exact same data.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The standard reference for running an A/B test end to end, from question to decision.
- [Documentation for prop.test()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html) - R Core Team. The two-proportion test this lesson uses for the p-value and the confidence interval.
- Wasserstein, R.L. and Lazar, N.A. (2016). [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108). The American Statistician, 70(2), 129-133. The correct reading of a p-value this lesson's z-test result rests on.
- Fisher, R.A. (1935). [The Design of Experiments](https://archive.org/details/in.ernet.dli.2015.502684). Oliver and Boyd. The original statement of random assignment and the null hypothesis this lesson relies on.
