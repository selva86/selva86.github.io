---
title: "Estimation and the Bootstrap Lesson 4: Fisher Information and the Cramer-Rao Bound"
catalog_blurb: "Learn to read a likelihood curve's sharpness as Fisher information, and its floor."
description: "Compute Fisher information for a Bernoulli rate two ways, a numeric second derivative and its closed form, then check the Cramer-Rao bound by simulation."
keywords: "Fisher information, Cramer-Rao bound, log-likelihood, maximum likelihood estimation, standard error, unbiased estimator, R"
post_type: "LESSON"
curriculum_id: "4.20.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "4"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Two-Bootstrap-Intervals-and-When-They-Differ.html"
course_prev: "Matching-Moments-to-Estimate-a-Parameter.html"
---

=== step === cover
## Fisher Information and the Cramer-Rao Bound

A hospital tries a new treatment on patients who either respond to it or do not. Forty patients take it, and 12 respond, an observed rate of 0.3. Call the treatment's true response rate p, the unknown number you want to pin down. How much does this single sample actually tell you about p?

Some candidate values of p explain those 12 responses better than others. Score every candidate from near 0 to near 1 by how well it fits the sample, a score called the likelihood, and plot those scores. The curve below shows that plot at a 30% rate, labeling the outcomes as coin flips rather than patients, which gives the exact same curve shape. It peaks right at 0.3, the value that matches the observed data best.

::widget likelihood-curve {"model": "bern", "n": 40}

Look at how fast the curve drops as you move left or right of the peak. A steep drop means values even slightly away from 0.3 fit the sample much worse; a shallow curve means a wide range of values remain plausible. You can put an exact number on that sharpness.

=== step === widget
## A bigger sample sharpens the curve and shrinks the standard error

This time the sample-size slider is active, still at the same 30% rate so 40 flips match the hospital's 12-of-40 trial. Move the slider from 40 up to 160 and watch both where the peak sits and how sharply the curve drops around it.

::widget likelihood-curve {"model": "bern", "n": 40}

The peak stays at 0.3 across every sample size, because the underlying rate has not changed. What shrinks is the uncertainty around it. At 40, the readout below the curve puts the standard error, how much the estimate would typically wobble across repeated trials, at 0.0725. Slide to 160 and that standard error drops to 0.0362, about half as large. The curve narrows to match, so at 160 even candidates slightly away from 0.3 score much worse than they did at 40.

With four times the data at the same 0.3 rate, the peak stays put while the curve sharpens and the standard error shrinks.

=== step === concept
## Fisher information: the curve's own curvature, numeric and closed form

You just watched the curve grow sharper as the sample grew. Statisticians measure that sharpness with a number called Fisher information. First take the log of the likelihood to get the log-likelihood. Taking a log never moves where a curve peaks, because log rises whenever likelihood rises, and it turns a product of many small probabilities into a sum that is far easier to differentiate. At the peak, a sharp curve bends downward fast, so its second derivative is a large negative number; a flat curve bends gently, so its second derivative is a small negative number. Flipping the sign turns that downward curvature into a positive measure of sharpness: Fisher information at the peak is the negative of the log-likelihood's second derivative.

Start by writing the log-likelihood function in R for the hospital's 40 patients and 12 responses.

```r
# The clinical trial: 12 of 40 patients responded, an observed rate of 0.3
n <- 40
k <- 12
p_hat <- k / n
p_hat
#> [1] 0.3

# The log-likelihood for a Bernoulli rate p, given this exact data
loglik <- function(p) k * log(p) + (n - k) * log(1 - p)
```

Because a second derivative measures how quickly a curve's slope changes, you can approximate it numerically with a finite difference: nudge p_hat a tiny step in both directions and see how fast the slope bends at the peak.

```r
# Approximate the second derivative at the peak with a finite difference
h <- 1e-4
d2_num <- (loglik(p_hat + h) - 2 * loglik(p_hat) + loglik(p_hat - h)) / h^2
info_numeric <- -d2_num
info_numeric
#> [1] 190.4762
```

A finite difference gives only an approximation. R can also differentiate the log-likelihood symbolically using `D()`, which takes an unevaluated expression and a variable name and returns the exact derivative formula to evaluate at any point.

```r
# Differentiate the same log-likelihood symbolically, twice, with D()
ll_expr <- quote(k * log(p) + (n - k) * log(1 - p))
d1 <- D(ll_expr, "p")
d1
#> k * (1/p) - (n - k) * (1/(1 - p))

d2 <- D(d1, "p")
d2
#> -(k * (1/p^2) + (n - k) * (1/(1 - p)^2))

info_closed_form <- -eval(d2, list(p = p_hat, n = n, k = k))
info_closed_form
#> [1] 190.4762
```

Both the finite difference and the exact symbolic derivative print 190.4762. At the peak, where k equals n times p_hat, the negative second derivative for a Bernoulli rate simplifies to one compact formula: n divided by p times (1 minus p). Check that it produces the same number below.

```r
# The same number falls out of a plain closed-form formula
info40 <- n / (p_hat * (1 - p_hat))
info40
#> [1] 190.4762
```

That gives 190.4762 for the Fisher information in the 40-patient sample. Now apply the same formula to a 160-patient trial with 48 responses, still a 30% rate.

```r
# The same closed form at 160 patients: 48 of 160 responded, still 30%
n2 <- 160
k2 <- 48
p_hat2 <- k2 / n2
info160 <- n2 / (p_hat2 * (1 - p_hat2))
info160
#> [1] 761.9048

info160 / info40
#> [1] 4
```

With four times the patients, the Fisher information jumps fourfold, from 190.4762 to 761.9048. Because n sits in the numerator of the formula, information scales one for one with sample size, which is why the 160-patient curve on the slider looked so much sharper.

=== step === quiz
## Quick check: what made the curve sharper

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 160-patient curve is sharper because 160 patients happens to carry a different, more favorable true response rate than the 40-patient trial. ::no
- The 160-patient curve is sharper because its Fisher information is larger: n divided by p times (1 minus p) gives 761.9048 at 160 patients against 190.4762 at 40, with the rate held fixed at 0.3 throughout. ::ok Right. Only n changed while the rate stayed fixed, and because n sits in the numerator, four times the patients gave four times the information.
- The two curves carry about the same information, since the finite-difference second derivative and the closed-form formula only ever agree approximately, never exactly. ::no
- The 40-patient curve is actually sharper, because fewer patients leaves fewer candidate values of p to rule out, which the formula reads as more information. ::no The finite difference and the exact formulas both print 190.4762 at 40 patients and 761.9048 at 160, and the symbolic derivative matches the closed form exactly. Because the rate stayed at 0.3 in both trials, only the sample size changed. For a Bernoulli rate, Fisher information is n divided by p times (1 minus p), so at the same p a larger n always gives more information, never less.

=== step === concept
## The Cramer-Rao bound: a floor no unbiased estimator can get under

A sharper likelihood peak narrows the range of plausible values for p, which puts a limit on how much any unbiased estimator (one that hits p on average over repeated samples) can vary from trial to trial. That limit is called the Cramer-Rao bound: no unbiased estimator of p can have a variance smaller than 1 divided by the Fisher information.

Compute that variance floor and its square root, the smallest possible standard error, for both trial sizes.

```r
# The Cramer-Rao bound: 1 over the Fisher information, and its square root
crlb40 <- 1 / info40
se40 <- sqrt(crlb40)
cat("crlb40:", crlb40, " se40:", round(se40, 4), "\n")
#> crlb40: 0.00525  se40: 0.0725 

crlb160 <- 1 / info160
se160 <- sqrt(crlb160)
cat("crlb160:", crlb160, " se160:", round(se160, 4), "\n")
#> crlb160: 0.0013125  se160: 0.0362 
```

Those standard errors, 0.0725 at 40 patients and 0.0362 at 160, match the slider from earlier. Verify the 160-flip figure on the 30% coin widget below.

::widget likelihood-curve {"model": "bern", "n": 160}

Its readout gives 0.0362, matching se160. Because the bound depends only on the sample size and the true rate, it is fixed before you choose an estimator. Whether a particular estimator actually reaches that floor is a separate question.

=== step === concept
## Does the sample proportion reach the Cramer-Rao bound? A sweep across sample sizes

The ordinary sample proportion, responses divided by patients, is an unbiased estimator of p. That alone only tells you its variance sits at or above the Cramer-Rao bound; it does not tell you whether the sample proportion actually reaches that floor or stays above it.

Test this by simulation across eight sample sizes, from 10 patients up to 300. Run 50,000 simulated trials at each size with true rate 0.3, compute the variance of the sample proportion across those 50,000 repeats, and compare it with the Cramer-Rao bound, p times (1 minus p) divided by n.

```r
# Eight sample sizes, each simulated 50,000 times at the true rate 0.3
n_sweep <- c(10, 20, 30, 50, 80, 120, 200, 300)
set.seed(42)
sim_var <- sapply(n_sweep, function(sz) var(rbinom(50000, sz, 0.3) / sz))
crlb_sweep <- 0.3 * 0.7 / n_sweep

data.frame(n = n_sweep, simulated_variance = round(sim_var, 6), crlb = round(crlb_sweep, 6))
#>     n simulated_variance     crlb
#> 1  10           0.021369 0.021000
#> 2  20           0.010487 0.010500
#> 3  30           0.007041 0.007000
#> 4  50           0.004202 0.004200
#> 5  80           0.002640 0.002625
#> 6 120           0.001746 0.001750
#> 7 200           0.001057 0.001050
#> 8 300           0.000693 0.000700
```

Across every row, the simulated variance tracks the bound closely, with small differences like 0.021369 against 0.021 at 10 patients, 0.004202 against 0.0042 at 50, and 0.000693 against 0.0007 at 300 coming from finite simulation noise across 50,000 random trials. Plot both series on the same axes to see how tightly they align across all eight sample sizes.

```r
# Plot the simulated variance against the Cramer-Rao bound, same axes
plot(n_sweep, sim_var, type = "b", pch = 16, col = "steelblue",
     xlab = "sample size", ylab = "variance of the sample proportion",
     main = "Simulated variance vs the Cramer-Rao bound")
lines(n_sweep, crlb_sweep, type = "b", pch = 1, col = "firebrick", lty = 2)
legend("topright", legend = c("simulated variance", "Cramer-Rao bound"),
       col = c("steelblue", "firebrick"), pch = c(16, 1), lty = c(1, 2))
```

At every sample size in the sweep, the two lines sit right on top of each other. The sample proportion is unbiased, and for this model it hits the Cramer-Rao floor across every sample size tested.

=== step === tryit
## Your turn: information and its floor for a new trial

A second hospital runs the same kind of trial on a different drug, with 80 patients and a 25% response rate.

Compute the Fisher information and store it in `info3` using n divided by p times (1 minus p), then store the Cramer-Rao bound in `crlb3` as 1 divided by that information.

```r
# A second trial: 80 patients, a 25% response rate
n3 <- 80
p3 <- 0.25

# Store the Fisher information in info3, then the Cramer-Rao bound in crlb3
# Two lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*info3\\s*(?:<-|=)\\s*n3\\s*/\\s*[(]\\s*p3\\s*\\*\\s*[(]\\s*1\\s*-\\s*p3\\s*[)]\\s*[)](?:\\s*(?:#.*)?$|\\s*[;\\n]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*crlb3\\s*(?:<-|=)\\s*1\\s*/\\s*info3(?:\\s*(?:#.*)?$|\\s*[;\\n]))", "gate": true, "difficulty": "intermediate", "ok": "Right: info3 is 426.6667 and crlb3 is 0.00234375. The same two formulas that worked for the 40- and 160-patient trials work for any Bernoulli sample size and rate.", "no": "Use the two formulas from earlier: info3 <- n3 / (p3 * (1 - p3)), then crlb3 <- 1 / info3."}
::solution
```r
# Fisher information and the Cramer-Rao bound it sets, for the new trial
info3 <- n3 / (p3 * (1 - p3))
crlb3 <- 1 / info3
round(info3, 4)
#> [1] 426.6667
round(crlb3, 8)
#> [1] 0.00234375
```

=== step === quiz
## Quick check: what reaching the bound actually means

::quiz {"correct": 3, "gate": true, "difficulty": "advanced"}
- Every unbiased estimator reaches the Cramer-Rao bound automatically, so the simulation in the last step only confirmed something already guaranteed. ::no
- A bigger sample eventually drives the Cramer-Rao bound itself down to zero, so at a large enough sample size any estimator would appear to reach it. ::no
- The sample proportion's simulated variance matching the bound at every sample size shows that this particular estimator, for this particular model, is as precise as any unbiased estimator of p can possibly be. That is a property of the sample proportion, not something every unbiased estimator gets for free. ::ok Yes. Being unbiased only puts an estimator at or above the floor. Reaching the floor itself, as the sample proportion did across the sweep, is a separate and stronger property that had to be checked rather than assumed.
- Reaching the bound and having no bias are two names for the same property, so confirming one in the simulation also confirmed the other. ::no Unbiasedness and reaching the Cramer-Rao bound are two different claims. An estimator can be unbiased and still sit above the floor, with a variance larger than the bound. The simulation checked the stronger, separate claim: the variance of the sample proportion matched the bound closely across all eight sample sizes tried, which says more than that it carried no bias.

=== step === concept
::prose-only the sources are text, not a visual
## References

- Fisher, R. A. (1922). "On the Mathematical Foundations of Theoretical Statistics." *Philosophical Transactions of the Royal Society A*, 222, 309-368. The paper that introduced Fisher information.
- Rao, C. R. (1945). "Information and the accuracy attainable in the estimation of statistical parameters." *Bulletin of the Calcutta Mathematical Society*, 37, 81-91. The Rao half of the Cramer-Rao bound.
- Cramer, H. (1946). *Mathematical Methods of Statistics*. Princeton University Press. The Cramer half of the name.
- [Casella, G. and Berger, R. L., *Statistical Inference* (2nd ed., Duxbury/Chapman and Hall)](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036), the chapter on Fisher information, the information inequality, and efficient estimators.
- [Wasserman, L., *All of Statistics* (Springer, 2004), the chapter on Fisher information and asymptotic efficiency](https://doi.org/10.1007/978-0-387-21736-9)
- [Wikipedia, "Fisher information"](https://en.wikipedia.org/wiki/Fisher_information), the general definition and its role in the Cramer-Rao bound.
- [R documentation for `D()` (stats package)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/deriv.html), the symbolic differentiation function that gave you Fisher information exactly.

=== step === complete
## What Fisher information guarantees, and what it does not

The hospital's 40-patient trial carried a Fisher information of 190.4762. The 160-patient version carried 761.9048, four times as much for four times the patients. Each number set a floor on how precisely any unbiased method could ever pin down the true response rate from a sample of that size: a variance no smaller than 0.00525 at 40 patients, and no smaller than 0.0013125 at 160.

For a Bernoulli rate, the sample proportion hits that floor directly, as your simulation across eight sample sizes showed. Still, that efficiency belongs to this particular estimator on this model. Other parameters and estimators do not reach their Cramer-Rao bound automatically, so whether a method attains the floor always has to be checked on its own terms.

Next you will move from a floor on precision to two ways of building a bootstrap interval, and see when they stop agreeing.
