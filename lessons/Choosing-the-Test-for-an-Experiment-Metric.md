---
title: "Experiment Design and Power Lesson 3: Choosing the Test for an Experiment Metric"
catalog_blurb: "The right significance test depends on the metric, not the experiment."
description: "Loopline runs one onboarding test but gets four different metrics back. See why revenue, conversion, tickets and upgrades each need their own significance test."
keywords: "Welch's t-test, Student's t-test, two-proportion test, prop.test, Poisson test, poisson.test, permutation test, rate ratio, p-value, confidence interval, heteroskedasticity, A/B test metrics"
post_type: "LESSON"
curriculum_id: "3.30.3"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-design"
course_title: "Experiment Design and Power"
course_lesson: "3"
course_total: "11"
course_landing: "Experiment-Design-and-Power-Course.html"
course_next: "Type-I-Error-Type-II-Error-and-Power.html"
course_prev: "Randomisation-Units.html"
---

=== step === cover
## Choosing the Test for an Experiment Metric

Today let's understand how to pick the right significance test for a metric, instead of reaching for whichever test you already know best.

Loopline is a project management SaaS, and it just tested a new onboarding checklist against its current one. 500 new trial sign-ups went through the new checklist and another 500 went through the old one. That one test produced three different metrics.

Revenue per user came in at $56.10 under the new checklist against $48.44 under the old one. Conversion from trial to paid came in at 24.2% against 16.2%. Tickets opened per user came in at 0.388 against 0.424.

All three metrics come from one experiment, but a dollar amount, a yes or no outcome and a count are three different shapes of data. The shape of a metric, not the experiment it came from, decides which test fits.

The table below matches each of the three metrics to the test that metric calls for.

::widget styled-table {"cols":["Metric","Type","Right test"],"rows":[["Revenue per user","Continuous amount","t-test"],["Conversion","Yes/no outcome","Two-proportion test"],["Tickets per user","Count per user","Poisson test"]],"title":"One experiment, three metrics, three right tests","note":"All numbers come from the Loopline onboarding test, 500 sign-ups per arm."}

You will now run all three of those tests in R and see why each one fits its metric.

=== step === concept
## One test, three different metrics

Let's look at Loopline's test closely before computing any test statistic.

Loopline's product team wants to know if a new onboarding checklist gets trial users to stick around and pay. So they ran an A/B test: 500 new trial sign-ups went through the new checklist, and another 500, picked the same way, went through the existing one.

That one test on those 1,000 users produced three separate metrics. Revenue per user is how many dollars each user spent in their first month, a continuous amount that can take any value. Conversion is whether a user upgraded from the free trial to a paid plan, a yes or no outcome for every user. Tickets per user is how many support tickets each user opened, a count that starts at 0 and only goes up.

Those are three different shapes of data, so one test cannot answer all three. A test built to compare two averages works for revenue. Run that same test on conversion or on tickets, and the test answers a question that metric was never built to ask.

Build the three datasets in R with the real numbers Loopline saw, and look at each metric's two group values side by side.

```r
# Build Loopline's three metrics for both arms of the onboarding test
set.seed(42)
rev_control <- round(rgamma(500, shape = 6, rate = 0.12), 2)
rev_treat   <- round(rgamma(500, shape = 6, rate = 0.108), 2)
conv_control <- rbinom(1, 500, 0.18)
conv_treat   <- rbinom(1, 500, 0.223)
tickets_control <- rpois(500, 0.42)
tickets_treat   <- rpois(500, 0.33)

round(mean(rev_control), 2)
round(mean(rev_treat), 2)
conv_control
conv_treat
sum(tickets_control)
sum(tickets_treat)
#> [1] 48.44
#> [1] 56.1
#> [1] 81
#> [1] 121
#> [1] 212
#> [1] 194
```

Read those six numbers as three pairs. Revenue per user averaged $48.44 under the old checklist and $56.10 under the new one. 81 of the 500 old-checklist users converted against 121 of the 500 new-checklist users, 16.2% against 24.2%. The old checklist's users opened 212 tickets between them, and the new checklist's users opened 194, 0.424 tickets per user against 0.388.

Those three pairs raise three different kinds of question. Is $56.10 really higher than $48.44? Is 121 out of 500 really higher than 81 out of 500? Is 194 tickets really fewer than 212? Each of those questions needs its own kind of test, starting with revenue.

=== step === concept
## A difference in means: the t-test family

Start with revenue, since it is the simplest shape: a continuous dollar amount, one number per user.

The natural test for comparing two groups' averages is a **t-test**. A t-test takes the gap between the two group means and divides it by a standard error, a measure of how much that gap could wobble just from which users happened to land in which group. The bigger the standard error, the less you should trust a gap of any given size.

That standard error is built from the spread within each group, meaning how far a typical user's revenue sits from the average of that group. The original version of the t-test, **Student's t-test**, assumes both groups share exactly one spread, and pools the two group spreads into a single number before computing the standard error.

So before running any test, check how close Loopline's two groups come to sharing one spread.

```r
# Compare the two revenue groups' center and spread
control_mean <- round(mean(rev_control), 2)
control_sd   <- round(sd(rev_control), 2)
treat_mean   <- round(mean(rev_treat), 2)
treat_sd     <- round(sd(rev_treat), 2)
control_mean
control_sd
treat_mean
treat_sd
#> [1] 48.44
#> [1] 20.38
#> [1] 56.1
#> [1] 22.53
```

The old checklist's users spread out by $20.38 around their $48.44 average, and the new checklist's users spread out by $22.53 around their $56.10 average. Those two spreads are close but not identical, and in a real test you never get to assume two spreads are equal just because the difference looks small.

So Loopline has a mild case of unequal spread. Push two spreads much further apart, and watch what happens to the confidence interval you were about to trust.

=== step === widget
## What an unequal spread does to the ordinary interval

The widget below runs a separate simulation that does not use Loopline's revenue data. At every setting of the dial, it fits a straight line to simulated points over and over, thousands of times. The dial sets how much the spread of the errors grows with x. At severity 0, the spread is the same everywhere, which is the condition Student's t-test assumes.

Drag the dial and watch two numbers. **Coverage** is the share of those thousands of 95% intervals that contain the true slope, the rate a 95% interval is built to hit. **R-squared** is how well the fitted line matches the data it was fit to.

::widget assumption-dial {"assumption":"heteroskedasticity","start":0,"seed":17}

At severity 0, both numbers start close to where they should, with coverage near the 95% target. Push the dial up and the spread of errors grows wider at one end of x than the other. Coverage falls well under 95% as you go, but R-squared barely moves, because the fitted line is still a fine summary of the data. Only the uncertainty statement built on top of that line breaks, because that statement assumed every point carried the same amount of noise.

Loopline's revenue groups sit at the mild end of this same mechanism. Their spreads, $20.38 and $22.53, are close, but a real test never comes with a severity-0 guarantee that two groups have exactly equal spreads.

=== step === concept
## Why Welch is the default, not Student

**Welch's t-test** handles unequal spreads: it builds the standard error from the spread of each group separately instead of pooling the two spreads into one, so its confidence interval keeps hitting that 95% coverage target whether the spreads match or not.

Run both versions on Loopline's real revenue numbers and compare.

```r
# Compare Welch's test against Student's on the same revenue data
welch   <- t.test(rev_treat, rev_control, var.equal = FALSE)
student <- t.test(rev_treat, rev_control, var.equal = TRUE)
welch
student
#>
#> 	Welch Two Sample t-test
#>
#> data:  rev_treat and rev_control
#> t = 5.639, df = 988.06, p-value = 2.232e-08
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>   4.995371 10.327869
#> sample estimates:
#> mean of x mean of y 
#>  56.10132  48.43970 
#>
#>
#> 	Two Sample t-test
#>
#> data:  rev_treat and rev_control
#> t = 5.639, df = 998, p-value = 2.226e-08
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>   4.995404 10.327836
#> sample estimates:
#> mean of x mean of y 
#>  56.10132  48.43970 
```

Both tests give the same answer here. t comes out at 5.64 either way, and the p-value rounds to less than 0.001 for both. The Welch and Student confidence intervals both run from $5.00 to $10.33, matching to the cent. The only real difference is the degrees of freedom: Welch calculates 988.06 from how unequal the two spreads are, while Student always uses 998, the two sample sizes added together and minus 2.

The two tests agree because the spreads happened to sit close enough that pooling them barely changes anything. But Welch's test never depended on close spreads. With spreads further apart, Student's test, built for 95% coverage, would have quietly delivered less. So reach for Welch's version first, every time, instead of checking the spreads and picking a test afterward.

=== step === quiz
## Quick check: Welch or Student

A different test reports session duration for two groups on a new feature page. The control group's sessions have a standard deviation of 4.1 minutes, and the treatment group's sessions have a standard deviation of 9.8 minutes, visibly different from each other.

Which test should you reach for first?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Student's t-test, since it is the original and more familiar version. ::no
- Welch's t-test, because it does not need the two groups' spreads to match before you trust its p-value. ::ok Right. Welch builds its standard error from the spread of each group separately, so it already handles the gap between 4.1 and 9.8 minutes.
- Either test works equally well here, since both groups have the same number of sessions. ::no
- Test whether the two spreads are equal first, then run Student if they match and Welch if they do not. ::no The Welch test was built to skip that extra step. It never needs the two spreads to match, so no version of this answer makes Student the safer first choice.

=== step === concept
## A difference in proportions: the two-proportion test

Conversion is a different shape of data. Every user either converted or did not, so conversion is a yes or no outcome, not an amount.

You could code conversion as 1 for converted and 0 for not, and the average of those 0s and 1s is just the conversion rate. But a t-test builds its standard error from a group's spread around its mean, and the spread of a proportion is not free to vary the way the spread of a dollar amount is. The rate alone pins that spread down, through `p(1-p)/n`, so a test built for proportions uses the formula directly instead of borrowing the t-test machinery.

That test is the **two-proportion test**. It compares the two rates, 121 of 500 against 81 of 500, with a standard error built from `p(1-p)/n` for each group rather than from a mean and a spread.

```r
# Test the gap between the two conversion rates directly
conversion_test <- prop.test(c(conv_treat, conv_control), c(500, 500))
conversion_test
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  c(conv_treat, conv_control) out of c(500, 500)
#> X-squared = 9.4357, df = 1, p-value = 0.002128
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  0.02847904 0.13152096
#> sample estimates:
#> prop 1 prop 2 
#>  0.242  0.162 
```

The test statistic, X-squared, comes out at 9.44 on 1 degree of freedom, and the p-value rounds to 0.002. The confidence interval runs from 2.8 to 13.2 percentage points, the range of true gaps between the two conversion rates that this data is consistent with. The higher conversion rate under the new checklist looks like a true difference, not luck.

=== step === concept
## A rate per user: the Poisson test

Tickets per user is a count: 0, 1, 2 and up, never negative, never a fraction. A count rules out both the t-test and the two-proportion test.

You usually model a count like this as a **Poisson** variable, where you do not estimate the spread as a separate number. The mean sets the spread directly: the higher the average rate, the more the count bounces around that average. A t-test needs a spread that is free to take any value, so a t-test does not fit a count whose spread is locked to its mean.

The 500 new-checklist users opened 194 tickets, 0.388 each. The 500 old-checklist users opened 212 tickets, 0.424 each. The **Poisson test** compares those two counts directly, through the ratio of their rates rather than a difference of means.

```r
# Compare the two ticket rates with a test built for counts
ticket_test <- poisson.test(c(sum(tickets_treat), sum(tickets_control)), c(500, 500))
ticket_test
#>
#> 	Comparison of Poisson rates
#>
#> data:  c(sum(tickets_treat), sum(tickets_control)) time base: c(500, 500)
#> count1 = 194, expected count1 = 203, p-value = 0.3989
#> alternative hypothesis: true rate ratio is not equal to 1
#> 95 percent confidence interval:
#>  0.7492578 1.1171254
#> sample estimates:
#> rate ratio 
#>  0.9150943 
```

The rate ratio comes out at 0.915: the new checklist's ticket rate is about 91.5% of the old checklist's rate, a small drop. But the 95% confidence interval runs from 0.749 to 1.117, which includes 1, and the p-value is 0.399. A rate ratio of exactly 1 would mean no difference, and this data cannot rule that ratio out. Unlike revenue and conversion, tickets per user shows no reliable signal either way.

=== step === concept
## When nothing holds: the permutation test

Loopline tracked one more metric: the dollars of annual-plan upgrades bought by the users who saw an upsell prompt, 24 per arm.

Most of those 48 users bought nothing. One user in the treatment arm bought a $2,400 upgrade, by far the biggest number in the whole dataset.

```r
# Loopline's upgrade revenue: 24 users per arm, mostly zero
upgrade_control <- c(rep(0, 22), 180, 240)
upgrade_treat   <- c(rep(0, 21), 150, 190, 2400)
welch_upgrade <- t.test(upgrade_treat, upgrade_control)
welch_upgrade
#>
#> 	Welch Two Sample t-test
#>
#> data:  upgrade_treat and upgrade_control
#> t = 0.96073, df = 23.69, p-value = 0.3464
#> alternative hypothesis: true difference in means is not equal to 0
#> 95 percent confidence interval:
#>  -111.1423  304.4756
#> sample estimates:
#> mean of x mean of y 
#>  114.1667   17.5000 
```

The treatment arm's mean is $114.17 against the control arm's $17.50, a gap of $96.67. But the Welch confidence interval runs from -$111 to $304, and its p-value is 0.346. That interval relies on an approximation that works well once the average of enough values starts to look bell-shaped. In the treatment arm, 24 mostly-zero values with one $2,400 outlier among them leave the average nowhere near that shape yet.

So instead of trusting that approximation, shuffle the real 48 values between the two arms and see how often a reshuffled gap matches or beats the real one. This is the **permutation test**. It makes no assumption about the shape of the data, because it uses only the 48 real numbers you already have.

```r
# Shuffle the 48 real upgrade values between the two arms, 2,000 times
observed_diff <- mean(upgrade_treat) - mean(upgrade_control)
set.seed(99)
all_values <- c(upgrade_treat, upgrade_control)
n_reps <- 2000
perm_diffs <- numeric(n_reps)
for (i in 1:n_reps) {
  shuffled <- sample(all_values)
  perm_diffs[i] <- mean(shuffled[1:24]) - mean(shuffled[25:48])
}
perm_p <- mean(abs(perm_diffs) >= abs(observed_diff))

round(observed_diff, 2)
round(perm_p, 3)
#> [1] 96.67
#> [1] 0.609
```

Each of the 2,000 shuffles mixes all 48 real dollar values into two fresh groups of 24, with no connection left to which arm a user was in. `perm_p` is the share of those 2,000 meaningless reshuffles that produced a gap of $96.67 or more in either direction, and it comes out at 0.609. So a gap this size or bigger turns up in well over half of reshuffles where the arm a user saw made no difference. Upgrade revenue shows no reliable signal either, and this time the answer came from the shape of the data instead of a formula that assumed a shape.

=== step === widget
## All four metrics, the test each one calls for

The table below puts all four of Loopline's metrics side by side, with the test each metric needed and what that test found.

::widget styled-table {"cols":["Metric","Type","Test","p","Verdict"],"rows":[["Revenue per user","Continuous amount","Welch t-test","p under 0.001","Ship"],["Conversion","Yes/no outcome","Two-proportion test","p = 0.002","Ship"],["Tickets per user","Count per user","Poisson test","p = 0.399","No signal"],["Upgrade revenue","Skewed, mostly zero","Permutation test","p = 0.609","No signal"]],"title":"Test results for all four Loopline metrics","note":"All four metrics come from the same Loopline test; upgrade revenue is from the 24 users per arm who saw the upsell prompt."}

The four metrics from this one experiment took four different tests, and the results split two in each direction. Revenue and conversion both moved enough that chance alone is an unlikely explanation. Tickets and upgrade revenue did not. For upgrade revenue, the permutation test reached that "no signal" result without any assumption about how upgrade revenue is shaped.

=== step === quiz
## Closing quiz: match the metric to its test

A checkout page test measures two things at once: the average cart value in dollars, and whether each visit ended in an abandoned cart, yes or no.

Which pair of tests fits those two metrics?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Run a two-proportion test on both cart value and abandonment, since one test is simpler to report than two. ::no
- Run Welch's t-test on cart value and a two-proportion test on abandonment. ::ok Right. Cart value is a continuous dollar amount, so Welch's t-test fits it. Abandonment is a yes or no outcome, so the two-proportion test fits abandonment.
- Run a permutation test on both metrics, since it needs no distributional assumptions and works on anything. ::no
- Code abandonment as 0 for a completed checkout and 1 for an abandoned one, then run Welch's t-test on cart value and on that 0/1 column. ::no A permutation test is the fallback for when nothing else holds, not a default that saves you from choosing between tests. And coding a yes or no outcome as 0 and 1 does not turn it into a continuous amount. A yes or no outcome still needs the two-proportion test built for that shape.

=== step === tryit
## Your turn: pick the test and read the answer

Another experiment tracked errors logged per user, with 300 users per arm. The control arm logged 40 errors in total, and the treatment arm logged 25.

Errors per user is a count, the same shape as tickets per user. Fill in the test that fits a count, then press Check.

```r
# A new metric: errors logged per user, 300 users per arm
errors_treat <- 25
errors_control <- 40
n_per_arm <- 300

# errors_treat, errors_control and n_per_arm are ready above.
# Run the Poisson test comparing the two error counts over the same
# time base, and store it in rate_test, then print rate_test.
# Two lines. Press Check when you have them.
```
::check {"regex": "poisson[.]test[(]\\s*c[(]\\s*errors_treat\\s*,\\s*errors_control\\s*[)]\\s*,\\s*c[(]\\s*n_per_arm\\s*,\\s*n_per_arm\\s*[)]\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right. The rate ratio is 0.625 with a p-value of 0.082. The treatment arm logs errors at about 62.5% of the rate of the control arm, but this data alone cannot rule out that the true rate ratio is 1.", "no": "Errors per user is a count, the same shape as tickets per user. Reach for poisson.test(), comparing c(errors_treat, errors_control) against c(n_per_arm, n_per_arm)."}
::solution
```r
# Run the Poisson test on the two error rates
rate_test <- poisson.test(c(errors_treat, errors_control), c(n_per_arm, n_per_arm))
rate_test
#>
#> 	Comparison of Poisson rates
#>
#> data:  c(errors_treat, errors_control) time base: c(n_per_arm, n_per_arm)
#> count1 = 25, expected count1 = 32.5, p-value = 0.08168
#> alternative hypothesis: true rate ratio is not equal to 1
#> 95 percent confidence interval:
#>  0.3633933 1.0557954
#> sample estimates:
#> rate ratio 
#>      0.625 
```

The rate ratio of 0.625 makes the treatment arm's error rate look lower. But the 95% interval runs from 0.363 to 1.056, which still includes 1, so even here this data does not quite rule out equal error rates in the two arms.

=== step === concept
## References

- [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985) - Kohavi, Tang and Xu (2020), Cambridge University Press. The source for choosing a test from the type of the metric, not from the experiment the metric came from.
- [The generalization of Student's problem when several different population variances are involved](https://doi.org/10.2307/2332510) - Welch (1947), Biometrika, 34(1-2), 28-35. The paper behind the unequal-variance t-test used here as the default.
- [Permutation, Parametric and Bootstrap Tests of Hypotheses](https://doi.org/10.1007/b138696) - Good (2005), 3rd edition, Springer. The permutation test as the fallback when no distributional assumption holds.
- [Regression Analysis of Count Data](https://www.cambridge.org/core/books/regression-analysis-of-count-data/2AB83B406C5798030F7C91ECC99B1BE4) - Cameron and Trivedi (2013), 2nd edition, Cambridge University Press. Why a count metric needs a Poisson-based test rather than a t-test.

=== step === complete
## What to carry into your next test

One experiment gave Loopline four metrics, and each metric called for a different test.

- Revenue per user is a continuous dollar amount, so Welch's t-test compared the two group means without needing the two spreads to match.
- Conversion is a yes or no outcome, and the two-proportion test compared the two rates directly through `p(1-p)/n`.
- Tickets per user is a count, and the Poisson test compared the two rates through their ratio instead of a difference of means.
- Upgrade revenue was skewed and mostly zero, so a permutation test reshuffled the real 48 values instead of leaning on an approximation that did not fit.

Before running any test, ask one simple question about the shape of the metric: is it a continuous amount, a yes or no outcome, or a count? That shape, not the experiment the metric came from, decides the test. And whenever the metric is continuous, keep Welch's t-test as the default over Student's, because Welch's test costs nothing when the two spreads already match and it protects the answer when they do not.

Now that you know how to pick the right test, the next question is what the answer from that test can tell you: how often the test would flag a change that never happened, and how reliably it would catch a real one.
