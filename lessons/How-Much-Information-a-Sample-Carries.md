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

Today let's work out exactly how much one sample tells you about the number you are trying to estimate.

A hospital tries a new treatment on patients who either respond to it or do not. Forty patients take it, and 12 of them respond, an observed rate of 0.3. Call the treatment's true response rate p, the number you do not know and are trying to pin down.

Some candidate values of p explain that sample better than others. Give each one a score for how well it explains the 12 responses you actually saw, called its likelihood, and plot that score for every p from near 0 to near 1. The curve below is that plot. It peaks right at 0.3, because 0.3 is the value that explains the data best.

::widget likelihood-curve {"model": "bern", "n": 40}

The picture uses a coin instead of patients, held at the same 30% rate. Its label talks about flips rather than responses, but the curve has exactly the shape the trial would give, since both have the same ratio. Look at how fast the curve drops as you move left or right of the peak. That drop can be sharp or shallow, and you can put a number on how sharp it is.

=== step === widget
## A bigger sample sharpens the curve and shrinks the standard error

Here is the same widget again, and this time the sample-size slider is yours to move. It still runs on a coin held at exactly 30%, the same rate as the hospital's trial. So at 40 flips you are looking at the trial's own 12-of-40 shape, only with a coin label instead of a patient one.

::widget likelihood-curve {"model": "bern", "n": 40}

Move the slider from 40 up to 160 and watch both the peak and the curve around it.

The peak stays put. It sits at 0.3 at every sample size, because the rate behind the data never changes. All that changes is how much data you have.

The curve around it does change. At 40, the readout below the picture puts the standard error, which is how much the estimate would typically wobble if you reran the trial, at 0.0725. Slide up to 160 and that readout drops to 0.0362, less than half. The curve narrows to match, so at 160 even values a little away from 0.3 score far worse than they did at 40.

So here the bigger sample leaves the estimate where it was, since the rate was always 0.3. What it gives you is a sharper curve, and the smaller standard error that comes with it.

=== step === concept
## Fisher information: the curve's own curvature, numeric and closed form

The sharpness you just watched change is called Fisher information. To measure it, take the log of the likelihood score, which gives you the log-likelihood. Taking a log never moves where a curve peaks, but it turns a product of many small probabilities into a sum, and a sum is far easier to differentiate. Fisher information is defined as the negative of the log-likelihood's second derivative, measured right at the peak. A sharp peak falls away fast, so its second derivative is a large negative number, and the information, being the negative of that, is a large positive one. A flat peak falls away slowly, so the information stays small.

Compute it directly, starting with the hospital's own sample of 40 patients and 12 responses.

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

A second derivative is the rate at which a slope changes, and that is what makes a peak sharp or flat. You can approximate it with a finite difference: nudge p_hat a tiny step in each direction and see how fast the slope of the log-likelihood is changing there.

```r
# Approximate the second derivative at the peak with a finite difference
h <- 1e-4
d2_num <- (loglik(p_hat + h) - 2 * loglik(p_hat) + loglik(p_hat - h)) / h^2
info_numeric <- -d2_num
info_numeric
#> [1] 190.4762
```

A finite difference only gives an approximation. R can also differentiate the log-likelihood exactly, by doing it symbolically with `D()`. You give `D()` an unevaluated expression and a variable name, and it returns the derivative with respect to that variable as another expression, which you can then evaluate at any point.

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

The finite difference and the exact symbolic derivative give the identical number, 190.4762. For a Bernoulli rate, that second derivative always simplifies to one plain formula: n divided by p times (1 minus p).

```r
# The same number falls out of a plain closed-form formula
info40 <- n / (p_hat * (1 - p_hat))
info40
#> [1] 190.4762
```

So the finite difference, the symbolic derivative and the closed-form formula all land on 190.4762, the Fisher information in the hospital's 40-patient sample. Now run the same closed form on a 160-patient version of the same trial, where 48 of 160 patients respond, still 30%.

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

Four times the patients gave exactly four times the Fisher information, 761.9048 against 190.4762. That is the algebra behind the much sharper curve you saw at 160 on the slider: the formula says sample size and information scale together, one for one.

=== step === quiz
## Quick check: what made the curve sharper

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The 160-patient curve is sharper because 160 patients happens to carry a different, more favorable true response rate than the 40-patient trial. ::no
- The 160-patient curve is sharper because its Fisher information is larger: n divided by p times (1 minus p) gives 761.9048 at 160 patients against 190.4762 at 40, with the rate held fixed at 0.3 throughout. ::ok Right. Only n changed while the rate stayed put, and the formula has information scaling directly with n, so four times the patients gave exactly four times the information.
- The two curves carry about the same information, since the finite-difference second derivative and the closed-form formula only ever agree approximately, never exactly. ::no
- The 40-patient curve is actually sharper, because fewer patients leaves fewer candidate values of p to rule out, which the formula reads as more information. ::no The finite difference, the exact symbolic derivative and the closed-form formula did not merely come close to one another. They landed on the identical number at each sample size, 190.4762 at 40 patients and 761.9048 at 160. The rate stayed at 0.3 in both samples, so only the sample size changed. For a Bernoulli rate, Fisher information is n divided by p times (1 minus p), so at the same p a larger n always means more information, never less.

=== step === concept
## The Cramer-Rao bound: a floor no unbiased estimator can get under

Fisher information also sets a limit on how precisely you can ever hope to estimate p from a sample of that size, whichever unbiased method you use. The limit is called the Cramer-Rao bound, and it says that no unbiased estimator of p can have a variance smaller than 1 divided by the Fisher information.

Try it on the two sample sizes you already have.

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

Both standard errors match what the widget showed you on the slider, 0.0725 at 40 patients and 0.0362 at 160. The widget below, now set to 160, is one more check.

::widget likelihood-curve {"model": "bern", "n": 160}

It runs on the same built-in 30% coin as before, and its readout puts the standard error at 0.0362, exactly se160 above. The bound itself is a property of the sample size and the rate, fixed before you ever choose an estimator, and it tells you what no unbiased method can beat. Whether a particular estimator actually reaches that floor is a separate question.

=== step === concept
## Does the sample proportion reach the Cramer-Rao bound? A sweep across sample sizes

The ordinary sample proportion, responses divided by patients, is an unbiased estimator of p. The Cramer-Rao bound gives the smallest variance any unbiased estimator of p could have. Those are two different claims, and nothing so far has shown that the sample proportion actually reaches that floor. It could be sitting somewhere above it.

You can check this by simulation. Take eight sample sizes, from 10 patients up to 300, and simulate 50,000 trials of each size at the true rate 0.3. Compute the variance of the sample proportion across those 50,000 repeats, then set it beside the Cramer-Rao bound for the same size, p times (1 minus p) divided by n.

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

Read across each row and the two columns are, within rounding, the same number: 0.021369 against 0.021 at 10 patients, 0.004202 against 0.0042 at 50, 0.000693 against 0.0007 at 300. To see it as one picture instead of eight separate comparisons, plot both series on the same axes.

```r
# Plot the simulated variance against the Cramer-Rao bound, same axes
plot(n_sweep, sim_var, type = "b", pch = 16, col = "steelblue",
     xlab = "sample size", ylab = "variance of the sample proportion",
     main = "Simulated variance vs the Cramer-Rao bound")
lines(n_sweep, crlb_sweep, type = "b", pch = 1, col = "firebrick", lty = 2)
legend("topright", legend = c("simulated variance", "Cramer-Rao bound"),
       col = c("steelblue", "firebrick"), pch = c(16, 1), lty = c(1, 2))
```

At every single sample size the two lines sit on top of each other, so this is more than a close match on average across many sizes. The sample proportion is unbiased, and it also reaches the Cramer-Rao bound exactly, at every sample size this sweep tried.

=== step === tryit
## Your turn: information and its floor for a new trial

A second hospital runs the same kind of trial on a different drug, with 80 patients and a 25% response rate. Neither the Fisher information nor the Cramer-Rao bound for this trial has been computed yet.

Use the same two formulas as before, storing the Fisher information in `info3` and the Cramer-Rao bound in `crlb3`. Fisher information for a Bernoulli rate is n divided by p times (1 minus p). The Cramer-Rao bound it sets is 1 divided by that information.

```r
# A second trial: 80 patients, a 25% response rate
n3 <- 80
p3 <- 0.25

# Store the Fisher information in info3, then the Cramer-Rao bound in crlb3
# Two lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*info3\\s*(?:<-|=)\\s*n3\\s*/\\s*[(]\\s*p3\\s*\\*\\s*[(]\\s*1\\s*-\\s*p3\\s*[)]\\s*[)](?:\\s*(?:#.*)?$|\\s*[;\\n]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*crlb3\\s*(?:<-|=)\\s*1\\s*/\\s*info3(?:\\s*(?:#.*)?$|\\s*[;\\n]))", "gate": true, "difficulty": "intermediate", "ok": "Right: info3 is 426.6667 and crlb3 is 0.00234375. The same two formulas that handled the 40 and 160-patient trials work for any Bernoulli rate and sample size, so you needed nothing new.", "no": "Use the same two formulas as before: info3 <- n3 / (p3 * (1 - p3)), then crlb3 <- 1 / info3."}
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
- The sample proportion's simulated variance matching the bound at every sample size shows that this particular estimator, for this particular model, is as precise as any unbiased estimator of p can possibly be. That is a property of the sample proportion, not something every unbiased estimator gets for free. ::ok Yes. Being unbiased only gets an estimator a place at or above the floor. Reaching the floor exactly, as the sample proportion did at every size in the sweep, is a separate and stronger fact, and it had to be checked rather than assumed.
- Reaching the bound and having no bias are two names for the same property, so confirming one in the simulation also confirmed the other. ::no Unbiasedness and reaching the Cramer-Rao bound are two different claims. An estimator can be unbiased and still sit above the floor, with a variance larger than the bound. The simulation checked the stronger, separate claim: the variance of the sample proportion matched the bound exactly at every one of the eight sample sizes tried, which says more than that it carried no bias.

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

The sample proportion reached both floors exactly, confirmed by simulation rather than assumed from the formula. That result belongs to this particular estimator on this particular model. It does not carry over automatically to every parameter or every estimator you will meet elsewhere, so whether a method reaches its own Cramer-Rao bound is always worth checking on its own terms, as you did here.

Next you will move from a floor on precision to two different ways of building an interval from a bootstrap, and find out exactly when they stop agreeing.
