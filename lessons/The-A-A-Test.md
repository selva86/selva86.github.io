---
title: "Experiment Trustworthiness Lesson 1: The A/A Test"
catalog_blurb: "Why a test with no real difference can still come back significant sometimes."
description: "Portside runs an A/A test on its own experimentation platform and learns why a significant result there is always a false positive, never a real effect."
keywords: "A/A test, false positive, Type I error, p-value, two-proportion test, prop.test, multiple comparisons, pre-launch check, significance threshold, experimentation platform"
post_type: "LESSON"
curriculum_id: "3.40.1"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "1"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Sample-Ratio-Mismatch.html"
course_prev: ""
---

=== step === cover
## The A/A Test

Today let's understand the A/A test, the check an experimentation team runs before it trusts a new platform with anything real.

Portside is an online marketplace, and it has just finished setting up a new experimentation platform, the system that will split visitors into groups to test future changes to the site. Before Portside trusts that system with anything real, it runs one test where both groups see the exact same checkout page. Nothing is different between them, on purpose.

So if that test reports a significant result, something is wrong, because there was nothing real to find.

That is not as rare as it sounds. Pure luck can look like a real finding more often than you would guess. Watch the guessing game below: ten purely random guesses, no skill involved at all, and see how often luck alone lands nine or more of them right.

::widget luck-simulator {"trials": 10, "p": 0.5, "observed": 9, "unit": "correct guesses"}

That is the same trap an A/A test can fall into. Run the game a few times and watch how often a lucky streak turns up even though nothing about the guesser ever changed.

=== step === concept
## What an A/A test is, and why any significant result is a false positive

An **A/A test** is an experiment where both groups see the identical experience: not a new checkout page against an old one, not an orange button against a blue one, but the exact same page shown to both groups.

So by design, no real difference exists between the two groups in an A/A test. Whatever gap you measure between them, however large, comes from nothing but which visitors happened to land in which group.

Now, how do you decide whether a gap like that is worth paying attention to? You run a statistical test, and it returns a **p-value**: the chance of seeing a gap at least this large if there really is no difference between the groups. If that p-value falls below an agreed line, usually 0.05 and called **alpha**, you call the result significant.

But here is the part that makes an A/A test special. Since no real difference exists in an A/A test by construction, any result that clears that 0.05 line cannot be a real finding. It has to be a **false positive**, also called a **Type I error**: the test flagging a difference that was never there.

[KEY INSIGHT]
In an A/A test, significant can never mean real. Both groups saw the same page, so a significant result only ever means the test's own false-alarm rate caught up with you this time.

=== step === concept
## Running Portside's A/A test and reading the counts

Portside splits 20,000 visitors at random into two groups. Both groups see the identical checkout page, so nothing differs between them except which visitors happened to land where.

Build the two groups' counts and look at their conversion rates.

```r
# Build Portside's A/A test counts: two groups, same checkout page
aa_test <- data.frame(
  group = c(1, 2),
  n = c(20000, 20000),
  conversions = c(2444, 2304)
)
aa_test$rate <- aa_test$conversions / aa_test$n
aa_test
#>   group     n conversions   rate
#> 1     1 20000        2444 0.1222
#> 2     2 20000        2304 0.1152
```

Group 1 converts at 12.22%, group 2 at 11.52%. That is a 0.70 percentage point gap between two groups that, by Portside's own design, should behave identically.

So which is it: did group 1 genuinely convert better, or is 0.70 points just the kind of wobble you get whenever you split 40,000 visitors into two piles at random?

=== step === widget
## Is a 0.70-point gap more than noise?

To judge whether 0.70 points is unusual, put it on a common scale: standard errors instead of percentage points. A **standard error** here is the typical size of the wobble you would expect from splitting visitors into two groups purely at random, and measuring a gap in standard errors tells you how many of those typical wobbles away from zero it sits.

If Portside's platform is working the way it should, the gap between two identical groups will cluster around zero most of the time, with the occasional larger gap thinning out the further you move from zero. Portside's 0.70 point gap lands 2.164 standard errors out from that centre.

::widget null-distribution {"tails": 2, "max": 4, "start": 2.164, "label": "the A/A test gap, in standard errors"}

Drag the slider and watch the shaded area, the p-value, shrink as the gap moves further from zero, and grow as it moves back toward it. At 2.164 standard errors, the shaded area is already fairly thin on both sides, because the curve is tallest at zero and this gap sits well out in one of its tails.

That number, 2.164, is called a **z-statistic**: how many standard errors the real gap sits from zero.

=== step === concept
## Confirming it by hand: the z-test and prop.test()

You already know the gap sits 2.164 standard errors from zero. Now see where that 2.164 comes from, and turn it into an exact p-value.

First, pool both groups together to find the rate you would expect if there were truly one shared conversion rate behind both of them.

\[ \hat p = \frac{2444 + 2304}{20000 + 20000} = \frac{4748}{40000} = 0.1187 \]

Second, use that pooled rate to compute the standard error: the size of a typical gap you would expect from two random groups of this size, if nothing really differed between them.

\[ SE = \sqrt{0.1187 \times (1 - 0.1187) \times \left(\frac{1}{20000} + \frac{1}{20000}\right)} \]

Third, divide the observed gap by that standard error. That ratio is the z-statistic: how many standard errors the real gap sits from zero.

\[ z = \frac{0.1222 - 0.1152}{SE} \]

Press Run to carry out all three steps, then check the result against R's `prop.test()`.

```r
# Compute the pooled proportion, standard error, and z-statistic by hand
pooled <- sum(aa_test$conversions) / sum(aa_test$n)
se <- sqrt(pooled * (1 - pooled) * (1 / aa_test$n[1] + 1 / aa_test$n[2]))
z <- (aa_test$rate[1] - aa_test$rate[2]) / se
p_hand <- 2 * (1 - pnorm(z))
c(pooled = pooled, se = se, z = z, p_hand = p_hand)
#>      pooled          se           z      p_hand 
#> 0.118700000 0.003234352 2.164266790 0.030443880 

# Confirm the same test with R's own two-proportion test
prop.test(aa_test$conversions, aa_test$n)
#> 
#> 	2-sample test for equality of proportions with continuity correction
#> 
#> data:  aa_test$conversions out of aa_test$n
#> X-squared = 4.6174, df = 1, p-value = 0.03165
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  0.0006111583 0.0133888417
#> sample estimates:
#> prop 1 prop 2 
#> 0.1222 0.1152 
```

The hand calculation gives z = 2.164 and a p-value of 0.030. `prop.test()` agrees closely, at p = 0.03165, the small difference coming from a continuity correction `prop.test()` applies by default. Both sit comfortably under the usual 0.05 threshold.

So by the usual rule, Portside's A/A test is significant. And you already know exactly what that has to mean here: a false positive, because nothing about the two groups actually differed.

=== step === quiz
## Quick check: reading a significant A/A test correctly

Portside's A/A test came back significant: p = 0.03165, under the usual 0.05 threshold. What does this result actually tell you?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- Portside's experimentation platform has a bug that needs fixing before it can be trusted. ::no
- Nothing real differs between the two groups, since both saw the identical checkout page, so this significant result is a false positive. ::ok Right. Both groups saw the identical page, so there was nothing real for the platform to find. p = 0.03165 under 0.05 just means this particular A/A test landed in the slice of cases where pure chance alone clears the bar.
- Group 1 really does convert better than group 2, just by a small 0.70 point margin. ::no
- The result would stop being a false positive if Portside tested on more than 20,000 visitors a group. ::no A false positive here has nothing to do with sample size. Both groups saw the exact same checkout page, so there is no real difference of any size for a bigger sample to confirm. A significant result only ever means this test's own false-alarm rate caught up with it.

=== step === widget
## What a calibrated false-positive rate looks like, run twenty times

Portside's single A/A test came back significant. But before reading too much into one result, see what a correctly working 5% false-alarm rate actually looks like over many repeated tests.

The game below runs 20 single-metric A/A tests at a time, each carrying exactly a 5% chance of a false alarm, the same threshold you just saw at work. A marker sits at 1, the number of false alarms you would expect on average across 20 such tests.

::widget luck-simulator {"trials": 20, "p": 0.05, "observed": 1, "unit": "false alarms"}

Run it a few times, in batches of 20. Some batches land on 0 false alarms, some land on 1, and sometimes a batch lands on 2, 3, or more, purely from the spread pure luck produces around that expected 1.

=== step === concept
## Checking the real rate: 2,000 repeats of Portside's own test

The game above showed what a calibrated 5% false-alarm rate looks like in small batches of 20. Now check whether Portside's own single-metric A/A test actually runs at that rate, using far more repeats than any one batch of 20 could show.

Simulate Portside's exact test 2,000 times. Each time, draw a fresh conversion count for both groups from Portside's own pooled conversion rate, 0.12, then run `prop.test()` exactly as before and record the p-value.

```r
# Repeat Portside's own single-metric A/A test 2,000 times in simulation
set.seed(1)
n_reps <- 2000
sim_single <- numeric(n_reps)
for (i in 1:n_reps) {
  arm1 <- rbinom(1, 20000, 0.12)
  arm2 <- rbinom(1, 20000, 0.12)
  sim_single[i] <- prop.test(c(arm1, arm2), c(20000, 20000))$p.value
}
mean(sim_single < 0.05)
#> [1] 0.054
```

`rbinom(1, 20000, 0.12)` draws one simulated conversion count out of 20,000 visitors, each converting with probability 0.12, Portside's own pooled rate. Both arms are drawn the exact same way, so by construction neither arm has any real advantage: this is 2,000 fresh A/A tests, all of them truly null.

Out of those 2,000 replicate tests, 5.4% came back significant. That is close to the nominal 5% a single-metric test promises: Portside's pipeline, at least when checking one metric at a time, is behaving exactly as a correctly calibrated test should.

[NOTE]
Nominal here means the rate the 0.05 threshold is supposed to produce by design. Empirical means the rate actually measured by running the test over and over. A healthy pipeline makes the two match.

=== step === concept
## Four flags out of twenty: broken pipeline, or something else?
::prose-only the count is stated in words here, and the explanation follows afterward

Portside has actually run 20 of these pre-launch A/A tests on its platform over time, checking real metrics each time, not simulated ones. Out of those 20 real tests, 4 came back significant on at least one metric.

You just confirmed that a single-metric A/A test's false-positive rate matches its nominal 5%. At that rate, 20 tests should produce around 1 false alarm, not 4.

So why did Portside see 4, almost four times what a correctly calibrated 5% rate predicts?

=== step === concept
## Checking several metrics raises the real false-positive rate

Here is the piece the single-metric simulation left out. It checked exactly one metric, checkout conversion rate. But Portside's real dashboard checks five metrics on every A/A test it runs: checkout conversion rate, average order value, items per order, time on page, and bounce rate.

Each of those five metrics gets its own two-proportion test, and each one, on its own, has a 5% chance of a false alarm. Portside calls the whole A/A test a false alarm if even one of the five flags.

So what is the chance that at least one of five independently tested metrics flags, purely by chance? Work it out from the other direction: first find the chance that all five correctly show no effect, then subtract that from 1.

\[ P(\text{no metric flags}) = 0.95^5 = 0.774 \]

\[ P(\text{at least one flags}) = 1 - 0.774 = 0.226 \]

So checking five metrics instead of one raises the false-alarm rate from 5% to about 22.6%, as long as the five metrics behave independently of each other.

```r
# The chance all five metrics correctly show no effect, and its complement
analytic_rate <- 1 - 0.95^5
analytic_rate
#> [1] 0.2262191
```

Confirm that by simulation, the same way as before, except now each replicate runs five independent metric checks instead of one, and counts as a false alarm if any of the five comes back significant.

```r
# Simulate 5,000 replicate A/A tests, each checking five metrics
set.seed(2)
n_reps <- 5000
n_metrics <- 5
sim_multi <- logical(n_reps)
for (i in 1:n_reps) {
  flags <- logical(n_metrics)
  for (m in 1:n_metrics) {
    arm1 <- rbinom(1, 20000, 0.12)
    arm2 <- rbinom(1, 20000, 0.12)
    flags[m] <- prop.test(c(arm1, arm2), c(20000, 20000))$p.value < 0.05
  }
  sim_multi[i] <- any(flags)
}
mean(sim_multi)
#> [1] 0.2264
```

5,000 replicate five-metric A/A tests flagged 22.64% of the time, matching the 22.6% the arithmetic predicted.

Now go back to Portside's real 20 tests. At a 22.64% false-alarm rate, 20 tests predict about 20 x 0.2264 = 4.5 tests with at least one flag. Portside saw 4. The pipeline was never broken: checking five metrics instead of one was, on its own, almost enough to explain the whole gap.

=== step === quiz
## Quick check: the cost of checking many metrics

Suppose a different experimentation dashboard checks three metrics on every A/A test instead of five, each one independently carrying the usual 5% chance of a false alarm. What is the chance that at least one of the three flags, purely by chance?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- About 5%, the same as a single metric, since each metric still carries its own 5% threshold on its own. ::no
- About 15%, since three metrics at 5% each simply add up to 3 times 5%. ::no
- About 14.3%, since the chance all three correctly show no effect is 0.95 cubed, 0.857, and the chance at least one flags is 1 minus that. ::ok Right. The chance none of the three flags is 0.95^3, about 0.857, so the chance at least one flags is 1 - 0.857 = 0.143. Adding the three 5% rates together looks close but is not correct, because it double-counts the rarer cases where more than one metric flags at once.
- About 0.0125%, since the chance all three flag together is 0.05 cubed. ::no That multiplies the three 5% rates together, which is the chance all three flag at once, an extremely rare event. The question asks for at least one flagging, the far more common case: 1 minus the chance that none of them flags, 1 - 0.95^3 = 0.143.

=== step === tryit
## Your turn: find the false-positive rate for eight metrics

Suppose Portside's dashboard grows from five metrics to eight: checkout conversion rate, average order value, items per order, time on page, bounce rate, cart abandonment rate, pages per session, and refund rate.

The code below is the same five-metric calculation you just ran: the analytic rate, then the simulation that confirms it. Change `n_metrics` from 5 to 8, in the one line where it is set, then press Run and Check.

```r
# Compute the analytic chance that at least one of several independently
# tested metrics flags by pure chance
n_metrics <- 5
analytic_rate <- 1 - 0.95^n_metrics
analytic_rate

# Simulate replicate A/A tests checking that many metrics, and compare
set.seed(119)
n_reps <- 5000
sim_rate <- logical(n_reps)
for (i in 1:n_reps) {
  flags <- logical(n_metrics)
  for (m in 1:n_metrics) {
    arm1 <- rbinom(1, 20000, 0.12)
    arm2 <- rbinom(1, 20000, 0.12)
    flags[m] <- prop.test(c(arm1, arm2), c(20000, 20000))$p.value < 0.05
  }
  sim_rate[i] <- any(flags)
}
mean(sim_rate)
```
::check {"regex": "n_metrics[ ]*<-[ ]*8", "gate": true, "difficulty": "intermediate", "ok": "Right: the analytic rate is 1 - 0.95^8, about 0.337, and the simulation lands close to it. Eight independently checked metrics push the real false-positive rate above a third, more than six times the 5% a single metric promises.", "no": "Change the one line n_metrics <- 5 to n_metrics <- 8. That single edit drives both the analytic formula and the simulation loop below it, since both read n_metrics."}
::solution
```r
# Set n_metrics to 8, then compute the analytic rate and simulate it
n_metrics <- 8
analytic_rate <- 1 - 0.95^n_metrics
analytic_rate
#> [1] 0.3365796

set.seed(119)
n_reps <- 5000
sim_rate <- logical(n_reps)
for (i in 1:n_reps) {
  flags <- logical(n_metrics)
  for (m in 1:n_metrics) {
    arm1 <- rbinom(1, 20000, 0.12)
    arm2 <- rbinom(1, 20000, 0.12)
    flags[m] <- prop.test(c(arm1, arm2), c(20000, 20000))$p.value < 0.05
  }
  sim_rate[i] <- any(flags)
}
mean(sim_rate)
#> [1] 0.3368
```

0.3366 from the arithmetic, 0.3368 from 5,000 replicate simulations. Checking eight metrics instead of one turns a 5% false-positive rate into one above 33%.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The A/A test as a pre-launch check on an experimentation platform's pipeline, and the multiple comparisons problem of checking several metrics on one test, used throughout this lesson.
- Wasserstein, R.L. and Lazar, N.A. (2016). [The ASA Statement on p-Values: Context, Process, and Purpose](https://doi.org/10.1080/00031305.2016.1154108). The American Statistician, 70(2), 129-133. The correct reading of a p-value this lesson relies on throughout.
- [Test of equal or given proportions](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html) - R Core Team. The documentation for `prop.test()`, the two-proportion test used on Portside's counts.

=== step === complete
## What an A/A test tells you, and what to watch next

Run back through what Portside's A/A test taught you.

- An A/A test shows both groups the identical experience, so no real difference exists between them by design. Any result that clears the usual 0.05 threshold is therefore always a false positive, never evidence that anything actually changed.
- Checking one metric, Portside's own false-positive rate measured out at 5.4% across 2,000 replicate tests, close to the nominal 5% a single-metric test promises.
- But Portside's real dashboard checks five metrics on every test, and that alone raises the real false-positive rate to 22.64%, confirmed by 5,000 replicate simulations and matching the arithmetic, 1 - 0.95^5.
- At that 22.64% rate, 20 real A/A tests predict about 4.5 with at least one false alarm. Portside saw 4. The pipeline was never broken: checking five metrics instead of one explains nearly all of it.

So before trusting any experimentation platform with a real test, run an A/A test on it first, and count how many metrics it checks each time, because that count alone decides how often it will cry wolf.

One more thing worth checking before trusting a platform: whether the two groups it actually produced ended up the sizes you asked for in the first place.
