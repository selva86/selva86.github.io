---
post_type: "LESSON"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "4"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_prev: "Decision-Theory-and-Expected-Loss.html"
course_next: "Equivalence-Testing-and-Reporting-a-Null.html"
curriculum_id: "3.100.4"
lesson_access: "pro"
title: "Decision Making and Communication Lesson 4: Bayesian A/B Testing"
catalog_blurb: "How to compute the probability B actually beats A, with the prior made explicit."
description: "Boxcart runs an A/B test on its Add to Cart button and gets p = 0.16, not significant. Here is how to properly compute the real probability that B beats A."
keywords: "Bayesian A/B testing, probability B beats A, Beta-Binomial model, conjugate prior, posterior distribution, informative prior, posterior predictive check, p-value misinterpretation, Bayesian inference, product analytics"
mathjax: false
webr: true
---

=== step === cover
## Bayesian A/B Testing

Today let's understand how to answer a question every A/B test raises but a p-value never actually settles: what is the probability that B truly beats A.

Boxcart, an online retailer, tested two versions of its Add to Cart button for one week. 4,000 visitors saw the old button, and 412 of them added something to their cart, a rate of 10.3%. Another 4,000 visitors saw the new button, and 452 of them added something, a rate of 11.3%.

Here is that same comparison as a chart.

::widget chart-plotter {"data":[{"x":"Old button (A)","y":10.3},{"x":"New button (B)","y":11.3}],"geoms":["bar"],"x":"button version","y":"add-to-cart rate (percent)"}

The new button looks ahead by one percentage point. But that gap could just be noise from which 4,000 visitors happened to land on which button. And even once Boxcart decides the gap is real, there is a second question waiting right behind it: how likely is it that the new button is actually the better one. That is exactly what this lesson works out.

=== step === concept
## What a p-value does not tell you

Boxcart's first instinct is to run the comparison it already knows: a two-proportion test on the two conversion counts.

```r
# Compare the two buttons with a two-proportion test
ab_test <- data.frame(group = c("A", "B"), n = c(4000, 4000), x = c(412, 452))
prop.test(ab_test$x, ab_test$n)
#>
#> 	2-sample test for equality of proportions with continuity correction
#>
#> data:  ab_test$x out of ab_test$n
#> X-squared = 1.9736, df = 1, p-value = 0.1601
#> alternative hypothesis: two.sided
#> 95 percent confidence interval:
#>  -0.023851006  0.003851006
#> sample estimates:
#> prop 1 prop 2 
#>  0.103  0.113 
```

The line to read is `p-value = 0.1601`. By the usual 0.05 cutoff, that is not significant, so this test alone cannot say the new button is better.

But notice what the p-value actually answers. It says: if the two buttons truly converted at the same rate, a gap at least this big would show up in about 16% of tests just from which visitors happened to land on which button. It never once computes the probability that B's rate is higher than A's. That is a different question, and answering it needs a different kind of calculation, one that uses something a p-value never uses: what Boxcart already believed about this button before the test ran.

=== step === concept
## Writing the prior down as a Beta distribution

Boxcart has run plenty of button tests before, and almost all of them converted somewhere near 10%. That history is worth something, and Bayesian statistics has a way to write it down as a number instead of leaving it as a vague feeling.

The tool for a rate between 0 and 1 is the **Beta distribution**, written Beta(a, b). It behaves like two pseudo counts: a pseudo successes and b pseudo failures, from a pseudo sample of a + b visitors. A Beta(20, 180) says: imagine 200 past visitors, 20 of whom added something to their cart. That is a 10% rate, exactly where Boxcart's history sits, and 200 pseudo visitors is a modest amount of confidence, not an overwhelming one.

Here is what that belief looks like as a curve over every possible rate.

```r
# Plot the prior belief about the add-to-cart rate as a Beta(20, 180) curve
theta <- seq(0, 0.3, by = 0.001)
prior_density <- dbeta(theta, 20, 180)

plot(theta, prior_density, type = "l", lwd = 2, col = "steelblue",
     main = "Prior belief about the add-to-cart rate",
     xlab = "add-to-cart rate (theta)", ylab = "density")
abline(v = 20 / (20 + 180), col = "firebrick", lty = 2)

20 / (20 + 180)
#> [1] 0.1
```

`dbeta(theta, 20, 180)` computes the height of the Beta(20, 180) curve at every rate in `theta`, the same way `dnorm()` would for a normal curve. The curve peaks right around 0.10, the dashed line, and it is already fairly narrow: that is the history talking. This curve is Boxcart's **prior**, its belief about the add-to-cart rate before this week's test added anything new.

=== step === widget
## Watching a prior become a posterior

Before combining Boxcart's own prior with its own test data, it helps to see the general mechanics once, on easier numbers.

::widget bayes-update {}

This widget runs on its own generic prior and its own generic data, not Boxcart's. Drag the "prior confidence" slider and the "data points n" slider, and watch the posterior curve settle somewhere between the prior and the data, always narrower than either one alone, and pulled further toward the data as n climbs. That squeeze, prior and data combining into something tighter than either one, is exactly the move Boxcart's own numbers go through next.

=== step === concept
## The exact update, and the probability B beats A

Combining a Beta prior with test counts does not need simulation or approximation. It has an exact rule: add the successes to a, and add the failures to b.

```r
# Update the Beta(20, 180) prior with each button's test counts
a0 <- 20
b0 <- 180

posterior_A <- c(a = a0 + ab_test$x[1], b = b0 + (ab_test$n[1] - ab_test$x[1]))
posterior_B <- c(a = a0 + ab_test$x[2], b = b0 + (ab_test$n[2] - ab_test$x[2]))

posterior_A
#>    a    b 
#>  432 3768 
posterior_B
#>    a    b 
#>  472 3728 
```

Button A had 412 successes out of 4,000, so its posterior is Beta(20 + 412, 180 + 3588) = Beta(432, 3768). Button B had 452 successes, so its posterior is Beta(472, 3728). Each posterior's mean rate, a divided by a + b, works out to 10.3% for A and 11.2% for B, both pulled only slightly from the raw 10.3% and 11.3%, because 4,000 visitors a button heavily outweighs the 200 pseudo visitors each prior started with.

Having two posterior distributions, not two single numbers, is what makes "the probability B beats A" answerable at all. Draw a large number of plausible rates from each posterior, and check how often the B draw comes out higher than the A draw.

```r
# Draw 200,000 samples from each posterior and compare them
set.seed(42)
draws_A <- rbeta(200000, posterior_A["a"], posterior_A["b"])
draws_B <- rbeta(200000, posterior_B["a"], posterior_B["b"])

p_B_beats_A <- mean(draws_B > draws_A)
p_B_beats_A
#> [1] 0.921035

lift <- (draws_B - draws_A) * 100
round(quantile(lift, c(0.025, 0.975)), 1)
#>  2.5% 97.5% 
#>  -0.4   2.3 
```

`rbeta(200000, a, b)` draws 200,000 plausible rates from a Beta(a, b) posterior, the same distribution the curve in the earlier plot traced, just sampled instead of drawn as a line. `mean(draws_B > draws_A)` then counts the share of those 200,000 paired draws where B's sampled rate beat A's: 0.921, or about 92%. The lift, B's rate minus A's in percentage points, has a 95% interval from about -0.4 to +2.3 points: still some chance the new button is actually slightly worse, which is exactly why the probability is 0.921 and not 1.

=== step === quiz
## Quick check: what 92% actually says

The simulation gave P(B beats A) = 0.921. Which one of these is the right reading of that number?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- B's true add-to-cart rate is 92% higher than A's. ::no
- 92% of the visitors who saw the new button ended up adding something to their cart. ::no
- Given Boxcart's prior and the test's 8,000 visitors, B's true add-to-cart rate is higher than A's in 92% of the simulated draws, which is 92% of the rates the data and the prior together say are plausible for A and B. ::ok That is it. 0.921 is a probability statement about the rate itself, built by drawing from each button's posterior distribution, not a statement about the raw conversion counts or about how much bigger B's rate is.
- There is an 8% chance the one-point gap between A and B is just random noise, the same thing a p-value of 0.08 would say. ::no None of the first three readings are right. "92% higher" and "92% of visitors" both put the number on the wrong quantity, the size of the lift or the raw counts, when it is really a probability about the rate itself. And it is not a p-value in disguise either. A p-value asks how surprising the data would be if the two true rates were equal. 0.921 answers a different question directly: given everything Boxcart knew before the test and everything the test showed, how likely is it that B's rate is higher than A's.

=== step === concept
## How much the prior is doing the work

Before relying on a probability of 0.921, it is worth checking that it is not secretly just a restatement of whatever prior Boxcart happened to pick. The way to check that is to rerun the whole calculation with a prior that assumes almost nothing, and see whether the answer holds up.

A Beta(1, 1) prior is flat: every rate between 0 and 1 is equally plausible beforehand, which is as close to "no real belief" as this model gets.

```r
# Rerun the same update with a flat Beta(1, 1) prior
a0_flat <- 1
b0_flat <- 1

posterior_A_flat <- c(a = a0_flat + ab_test$x[1], b = b0_flat + (ab_test$n[1] - ab_test$x[1]))
posterior_B_flat <- c(a = a0_flat + ab_test$x[2], b = b0_flat + (ab_test$n[2] - ab_test$x[2]))

set.seed(42)
draws_A_flat <- rbeta(200000, posterior_A_flat["a"], posterior_A_flat["b"])
draws_B_flat <- rbeta(200000, posterior_B_flat["a"], posterior_B_flat["b"])

mean(draws_B_flat > draws_A_flat)
#> [1] 0.92506
```

With the flat prior, posterior A becomes Beta(413, 3589) and posterior B becomes Beta(453, 3549), both barely different from the Beta(20, 180) versions. P(B beats A) comes out to 0.925, against 0.921 before. A four-thousand-visitor test simply outweighs a 200-visitor prior, on either button, so the informative prior and the flat one land in nearly the same place. That agreement is why Boxcart can rely on 0.921: the test's own data is doing almost all of the work, and the prior is only a minor adjustment on top of it.

=== step === widget
## Posterior predictive checks: simulated vs real data

A probability built on a model is only as good as the model fits what Boxcart actually saw. There is a direct way to check that, and it is worth seeing once in general before running it on Boxcart's own numbers.

::widget ppc-overlay {}

This widget also runs on its own generic good-fit and bad-fit example, not Boxcart's. Toggle between the two models and watch where the red line, the real observed value, lands against the histogram of values the model simulates for itself. Under the good model the line sits in the thick of the crowd and the PPC p-value shown beneath it is not tiny; under the bad model the line sits out in a thin tail and that p-value shrinks. The same comparison, model simulates its own data and the real data is checked against it, is what Boxcart's own test goes through next.

=== step === concept
## Checking Boxcart's own model

The model behind P(B beats A) = 0.921 assumes each button converts visitors at some fixed Beta-distributed rate, and whatever gap shows up in a test is just that rate doing its job 4,000 times. A posterior predictive check asks that model to simulate its own test data, over and over, and then checks whether the real gap Boxcart saw, 452 minus 412, which is 40, fits comfortably among the model's own simulations.

```r
# Simulate 2,000 replicate datasets from the fitted model
set.seed(42)
post_p_A <- rbeta(2000, posterior_A["a"], posterior_A["b"])
post_p_B <- rbeta(2000, posterior_B["a"], posterior_B["b"])

sim_x_A <- rbinom(2000, ab_test$n[1], post_p_A)
sim_x_B <- rbinom(2000, ab_test$n[2], post_p_B)
sim_gap <- sim_x_B - sim_x_A

observed_gap <- ab_test$x[2] - ab_test$x[1]
observed_gap
#> [1] 40

mean(sim_gap)
#> [1] 38.219

mean(sim_gap >= observed_gap)
#> [1] 0.4945
```

Each of the 2,000 rounds draws one plausible rate from posterior A and one from posterior B, then uses `rbinom()` to simulate how many of 4,000 visitors would add something to their cart at that rate, for each button. `sim_gap` is the simulated version of the exact same thing Boxcart measured: B's simulated count minus A's.

Here is the same comparison as a picture.

```r
# Plot the 2,000 simulated gaps against the real one
hist(sim_gap, breaks = 30, col = "grey85", border = "white",
     main = "2,000 simulated gaps from the fitted model",
     xlab = "simulated add-to-cart gap (B minus A)")
abline(v = observed_gap, col = "firebrick", lwd = 3)
```

The red line, the observed gap of 40, sits right in the thick of the grey pile, not out in a tail. The mean simulated gap is 38.2, almost exactly 40, and 49.45% of the simulated gaps are at least as large as the real one, about half. A model that fit badly would have pushed the observed value out toward one edge of the histogram. This one does not, so the model behind the 0.921 probability reproduces data that looks like what Boxcart actually saw.

=== step === quiz
## Closing quiz: reading Boxcart's Bayesian A/B test

Three things backed up Boxcart's P(B beats A) = 0.921: an explicit prior, a result that barely moved to 0.925 under a flat prior instead, and a posterior predictive check whose observed gap of 40 landed centrally among 2,000 simulated gaps. Which one of these would actually be a reason to doubt that 0.921?

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- The 95% interval on the lift ran from about -0.4 to +2.3 percentage points, which includes zero. ::no
- Switching to a flat Beta(1, 1) prior had moved P(B beats A) from 0.921 to something far away, like 0.55, instead of staying close at 0.925. ::ok Right. If a different, equally reasonable prior swings the answer that much, the 0.921 is really coming from the prior Boxcart chose, not from the test data. Here it barely moved, 0.921 to 0.925, which is why the data, not the prior, is doing almost all of the work.
- The posterior predictive check's observed gap of 40 landed near the middle of the 2,000 simulated gaps instead of out in the tail. ::no
- Running the whole test on 600 visitors a button instead of 4,000. ::no None of these three is actually a reason to doubt 0.921. A lift interval that includes zero is just an honest statement of remaining uncertainty, not a flaw in the method. A posterior predictive check whose observed gap lands near the middle of the simulated ones is a model passing its check, not failing it. And fewer visitors would only widen the uncertainty around the answer, it would not by itself prove the probability wrong. The one real warning sign is the prior: since a different, equally reasonable prior barely moved this result, from 0.921 to 0.925, the 0.921 can be trusted as coming mostly from the data Boxcart actually collected.

=== step === tryit
## Your turn: Boxcart's mobile checkout test

Boxcart ran a second test, this time on its mobile checkout page. 600 visitors saw the old button, A2, and 54 of them added something to their cart, a rate of 9.0%. Another 600 visitors saw the new button, B2, and 72 of them did, a rate of 12.0%. Using the same Beta(20, 180) prior Boxcart has always used for this button, work out the probability that B2 beats A2.

```r
# mobile_test holds Boxcart's mobile checkout test: A2 is the old button, B2 is the new one
mobile_test <- data.frame(group = c("A2", "B2"), n = c(600, 600), x = c(54, 72))

# Using the same Beta(20, 180) prior:
# 1. Build posterior_A2 and posterior_B2, each as c(a = 20 + x, b = 180 + (n - x))
# 2. set.seed(42), then draw 200,000 samples into draws_A2 and draws_B2
# 3. Compute mean(draws_B2 > draws_A2)
```

::check {"regex": "mean[(]draws_B2\\s*>\\s*draws_A2[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: P(B2 beats A2) = 0.931. Boxcart's mobile result is even more one-sided than the desktop one, a 9.0% rate against a 12.0% rate, using the exact same two-line method with new counts.", "no": "Build each posterior as c(a = 20 + x, b = 180 + (n - x)) for A2 and B2, set.seed(42), draw 200,000 samples with rbeta() into draws_A2 and draws_B2, then take mean(draws_B2 > draws_A2)."}
::solution
```r
# Update the prior with each mobile button's counts, then simulate and compare
posterior_A2 <- c(a = 20 + mobile_test$x[1], b = 180 + (mobile_test$n[1] - mobile_test$x[1]))
posterior_B2 <- c(a = 20 + mobile_test$x[2], b = 180 + (mobile_test$n[2] - mobile_test$x[2]))

set.seed(42)
draws_A2 <- rbeta(200000, posterior_A2["a"], posterior_A2["b"])
draws_B2 <- rbeta(200000, posterior_B2["a"], posterior_B2["b"])

mean(draws_B2 > draws_A2)
#> [1] 0.93066
```

=== step === concept
## References

- [Doing Bayesian Data Analysis, 2nd edition](https://sites.google.com/site/doingbayesiandataanalysis/) - Kruschke, J.K. (2014), Academic Press. The Beta-Binomial model for one rate, and for comparing two, worked through from first principles.
- [Bayesian Data Analysis, 3rd edition](http://www.stat.columbia.edu/~gelman/book/) - Gelman, A., Carlin, J.B., Stern, H.S., Dunson, D.B., Vehtari, A., Rubin, D.B. (2013), CRC Press. Conjugate priors, chapter 2, and posterior predictive checking, chapter 6.
- [Posterior Predictive Assessment of Model Fitness via Realized Discrepancies](https://www3.stat.sinica.edu.tw/statistica/j6n4/j6n41/j6n41.htm) - Gelman, A., Meng, X.L., Stern, H. (1996), Statistica Sinica 6(4), 733 to 760. The check this lesson runs on Boxcart's own model.
- [Bayesian A/B Testing at VWO](https://www.chrisstucchio.com/pubs/VWO_SmartStats_technical_whitepaper.pdf) - Stucchio, C. (2015), white paper. Computing P(B beats A) from two Beta posteriors by simulation, the exact method this lesson walks through.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., Xu, Y. (2020), Cambridge University Press. Why stakeholders so often assume an ordinary test already hands them P(B beats A).

=== step === complete
## What you can do now with Bayesian A/B testing

Boxcart's two-proportion test gave p = 0.16, which only ever said how surprising a one-point gap would be if the two buttons truly converted the same. It never answered the question the team actually wanted answered.

Getting there took writing the prior down as a real number, Beta(20, 180), and updating it with the test's counts using one exact rule: successes added to a, failures added to b. Drawing from the two resulting posteriors and comparing them gave P(B beats A) = 0.921, a direct probability statement about which button's rate is truly higher.

Two checks backed that number up. A flat prior barely moved it, to 0.925, so the data was doing almost all of the work. And a posterior predictive check showed the fitted model's own simulated data landing right around the real 40-point gap, instead of out in some unlikely tail.

You can now take any A/B test's raw counts, write down a real prior, and turn them into the one number stakeholders have been assuming a p-value gave them all along, properly earned this time.
