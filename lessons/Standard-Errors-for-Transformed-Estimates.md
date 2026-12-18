---
title: "Estimation and the Bootstrap Lesson 7: The Delta Method for Transformed Estimates"
catalog_blurb: "Multiply a standard error by a slope to get one for a transformed quantity."
description: "Learn the delta method, which turns a standard error you already have into one for a transformed quantity, by multiplying it by the transform's slope."
keywords: "delta method, standard error, Taylor expansion, variance of a transformed estimate, bootstrap, log-odds to probability, logistic regression, R statistics"
post_type: "LESSON"
curriculum_id: "4.20.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "7"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: ""
course_prev: "Estimating-Error-by-Leaving-One-Out.html"
---

=== step === cover
## The Delta Method for Transformed Estimates

Often you already have a standard error for one estimate, when what you actually need is the standard error for a function of that estimate. The delta method gets you there without refitting a model.

Start with a simple example: a coin flipped 40 times lands heads 12 times. The peak of this likelihood curve sits at the estimated chance of heads, and the curve's width gives you the standard error for that estimate directly, without needing a separate formula.

::widget likelihood-curve {"model": "bern", "n": 40}

That standard error is for the chance of heads. Now suppose you need a function of that chance instead, such as its reciprocal or its square. The delta method carries the standard error over to the new quantity using just one number: the slope of the function at your estimate.

=== step === concept
## Why you cannot just start over

A small online store's support desk logs the waiting gap, in minutes, before each of 40 tickets during one shift. Most gaps last a minute or two, while a few stretch much longer: ticket 23 waited 9.99 minutes after the ticket before it.

Here are all 40 gaps, in arrival order.

```r
# Log the gap, in minutes, between each of 40 consecutive support tickets
set.seed(42)
gaps <- round(rexp(40, rate = 0.5), 2)
gaps
#>  [1] 0.40 1.32 0.57 0.08 0.95 2.93 0.63 0.82 2.38 1.43 2.69 4.82 0.19 0.11 2.51
#> [16] 0.62 0.95 1.24 2.49 0.74 9.73 1.33 9.99 0.45 2.42 1.44 2.62 0.56 0.46 2.57
#> [31] 1.14 6.04 1.00 0.71 3.51 1.47 0.06 0.70 0.79 3.80
```

Model those gaps with an exponential distribution, the standard choice for waiting times between events. Its sole parameter is the arrival rate, lambda, measured in tickets per minute, and the usual estimate is one over the mean gap. Compute that estimate and its standard error.

```r
# Estimate the ticket arrival rate and its standard error
lambda_hat <- 1 / mean(gaps)
se_lambda <- lambda_hat / sqrt(40)
round(lambda_hat, 4)
#> [1] 0.5085
round(se_lambda, 4)
#> [1] 0.0804
```

The estimated rate, lambda_hat, is 0.5085 tickets per minute, with a standard error, se_lambda, of 0.0804. That standard error tells you how much lambda_hat would typically shift from one 40-ticket shift to another. The formula used here, lambda_hat over the square root of n, is the standard asymptotic (large-sample) formula for an exponential rate, and it gives the same plug-in standard error you would read from the curvature of its log-likelihood.

Management did not ask for tickets per minute, though. They want the mean wait in minutes between tickets, which is 1 over lambda_hat. Flipping the rate gives you that estimate right away, but it does not hand you its standard error.

In principle, you could start over and derive a brand-new standard error formula for the mean wait from scratch, just as se_lambda was derived for the rate. For this specific transform a clean formula happens to exist, and you will check it shortly. Most functions of an estimate have no such shortcut, and deriving fresh estimation theory every time someone asks for a transformed quantity is rarely practical.

You already have lambda_hat and se_lambda. Next, you will carry that standard error across to the mean wait without repeating the work.

=== step === concept
## The rule: multiply by the slope

Zoom in close enough to an estimate and almost any smooth function looks like a straight line. A derivative gives the slope of that best straight-line approximation at a single point. Call the transform function g and the original estimate theta_hat.

Suppose theta_hat shifts by roughly SE(theta_hat) from one sample to the next. Near theta_hat, g behaves like a straight line with slope g_prime(theta_hat), turning a step of size SE(theta_hat) in theta into a step of size g_prime(theta_hat) times SE(theta_hat) in g(theta). Because a standard error can never be negative, take the absolute value of the slope:

`SE(g(theta_hat)) = |g_prime(theta_hat)| x SE(theta_hat)`

[KEY INSIGHT]
The whole method is a single multiplication: evaluate the slope of your function at the estimate you already have, take its absolute value, and multiply by the original standard error.

For the support desk, the transform from arrival rate to mean wait is g(lambda) = 1 / lambda, with derivative g_prime(lambda) = -1 / lambda^2. The minus sign makes physical sense, since a faster arrival rate means a shorter wait between tickets, and it shows why taking the absolute value is necessary.

You might wonder why you cannot simply take the rate's 95% interval, lambda_hat plus or minus 1.96 times se_lambda, and push both endpoints through g. Because g is one to one, that endpoint trick does give an interval for the mean wait, but it never gives you a standalone standard error you can carry into later calculations. Whenever g curves noticeably across that interval, the two methods also disagree: the delta method produces a symmetric interval around g(lambda_hat), whereas transforming the endpoints does not.

=== step === quiz
## Quick check: the delta method's rule

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- SE(g(theta_hat)) = g_prime(theta_hat) x SE(theta_hat), with no absolute value. ::no
- SE(g(theta_hat)) = the absolute value of g_prime(theta_hat), evaluated at theta_hat, multiplied by SE(theta_hat). ::ok Right. Evaluate the derivative at the estimate theta_hat, take its absolute value so the standard error stays nonnegative, and multiply by SE(theta_hat).
- SE(g(theta_hat)) = the absolute value of g_prime, evaluated at SE(theta_hat) instead of at theta_hat, multiplied by SE(theta_hat). ::no
- SE(g(theta_hat)) = g_prime(theta_hat) squared, multiplied by SE(theta_hat). ::no Evaluate the derivative at the estimate theta_hat, not at the standard error, so the slope measures how steeply g changes right where your estimate sits. Dropping the absolute value can produce a negative standard error, which is impossible. Squaring the derivative belongs to the variance formula, not the standard error formula: take the absolute value of the slope and multiply once.

=== step === widget
## Reading the rate's standard error off its curve

This interactive curve uses the waiting-time model instead of the coin flip from the opening. Its built-in waiting times are set to average 2 minutes, giving a rate of 0.5 rather than the support desk's exact 0.5085. Because both estimates sit near the same rate and share a sample size of 40, the curve behaves just like the one behind your support-desk data.

::widget likelihood-curve {"model": "expo", "n": 40}

The peak marks the rate estimate, and the readout computes a standard error straight from how sharply the curve drops away on either side. Drag the sample-size slider upward: as the curve narrows, the reported standard error shrinks with it. You are seeing the same quantity as se_lambda, read off the curve's sharpness instead of a formula.

=== step === concept
## Turning the rate into a mean, by hand

Now apply the rule to the support desk numbers. For g(lambda) = 1 / lambda, the derivative is g_prime(lambda) = -1 / lambda^2, so the delta method multiplies the absolute value of that derivative at lambda_hat by se_lambda.

```r
# Carry the rate's standard error over to the mean wait, g(lambda) = 1 / lambda
g_prime <- 1 / lambda_hat^2
se_mu <- g_prime * se_lambda
mu_hat <- 1 / lambda_hat
ci_mu <- mu_hat + c(-1.96, 1.96) * se_mu
round(g_prime, 4)
#> [1] 3.8671
round(se_mu, 4)
#> [1] 0.3109
round(mu_hat, 4)
#> [1] 1.9665
round(ci_mu, 4)
#> [1] 1.3571 2.5759
```

At lambda_hat, the absolute value of the slope of 1 / lambda is 3.8671, which is fairly steep because lambda_hat sits well below 1. Multiplying that magnitude by se_lambda (0.0804) gives se_mu = 0.3109 for the mean wait, mu_hat = 1.9665 minutes. Adding and subtracting 1.96 times se_mu around mu_hat produces a 95% interval of 1.3571 to 2.5759 minutes, built entirely from lambda_hat, se_lambda, and one derivative.

=== step === concept
## Checking the answer against a formula you already trust

You can check the delta method's result against an independent formula. Because lambda_hat is one over the mean gap, flipping it back gives mu_hat, which is simply the sample mean of the 40 gaps. For an exponential distribution, the population standard deviation equals the population mean, so the textbook standard error of a sample mean, mu over the square root of n, becomes mu_hat over the square root of n once you plug in the estimate.

```r
# Compare against the exponential's own textbook standard error for its mean
se_mu_known <- mu_hat / sqrt(40)
round(se_mu_known, 4)
#> [1] 0.3109
round(mean(gaps), 4)
#> [1] 1.9665
```

[KEY INSIGHT]
se_mu_known is 0.3109, matching se_mu from the delta method exactly. The delta method reached that number using a general slope rule that works for any smooth transform, while se_mu_known relied on a special property of the exponential distribution, that its standard deviation equals its mean.

=== step === widget
## Checking the delta method against a bootstrap

You can also run a check that relies on no exponential-distribution formula at all. Resample the 40 logged gaps with replacement, recompute the mean on each draw, and take the spread of those resampled means as the standard error.

::widget bootstrap-sample {"n": 40, "seed": 42, "tail": "Each badge stands for one of the 40 logged gaps between tickets. Some of them turn up twice or more in a single draw below, and some do not turn up at all."}

Now run 5,000 bootstrap resamples on the support desk's 40 gaps.

```r
# Bootstrap the mean wait: resample the 40 gaps and recompute the mean, 5000 times
set.seed(42)
boot_mu <- replicate(5000, mean(sample(gaps, 40, replace = TRUE)))
round(sd(boot_mu), 4)
#> [1] 0.3592
round(quantile(boot_mu, c(0.025, 0.975)), 4)
#>   2.5%  97.5%
#> 1.3354 2.7437
```

The bootstrap standard error, 0.3592, is close to the delta method's 0.3109, though visibly larger. Its 95% interval, 1.3354 to 2.7437 minutes, is also wider than the delta method's 1.3571 to 2.5759, especially at the upper end. That upper stretch reflects the right skew in these 40 gaps: a few long waits, such as the 9.99-minute gap, can pull a resampled mean up further than any short wait can pull it down, and a symmetric interval from the delta method cannot capture that asymmetry.

=== step === concept
## A second case: turning an odds into a probability

You can also chain the delta method across two transforms in a row.

A win-back email campaign reaches 150 lapsed customers, and 36 buy again. Fitting a logistic regression with no predictors estimates their reactivation on the log-odds scale.

```r
# A reactivation campaign: 36 of 150 lapsed customers came back
reactivated <- 36
not_reactivated <- 114
fit <- glm(cbind(reactivated, not_reactivated) ~ 1, family = binomial)
beta0_hat <- coef(fit)[[1]]
se_beta0 <- sqrt(vcov(fit)[1, 1])
round(beta0_hat, 4)
#> [1] -1.1527
round(se_beta0, 4)
#> [1] 0.1912
```

The model gives an estimated log-odds of beta0_hat = -1.1527, with standard error se_beta0 = 0.1912. First convert the log-odds to odds using g(x) = exp(x). Because the derivative of exp(x) is exp(x) itself, and always positive, the slope at beta0_hat is simply odds_hat.

```r
# Convert the log-odds to an odds: g(x) = exp(x), whose own derivative is exp(x)
odds_hat <- exp(beta0_hat)
se_odds <- odds_hat * se_beta0
round(odds_hat, 4)
#> [1] 0.3158
round(se_odds, 4)
#> [1] 0.0604
```

Next convert the odds to a probability, the scale most teams want to report. The transform is g(x) = x / (1 + x), whose derivative is 1 / (1 + x)^2, also always positive.

```r
# Convert the odds to a probability: g(x) = x / (1 + x)
p_hat <- odds_hat / (1 + odds_hat)
slope_p <- 1 / (1 + odds_hat)^2
se_p <- slope_p * se_odds
round(p_hat, 4)
#> [1] 0.24
round(se_p, 4)
#> [1] 0.0349
```

p_hat lands on 0.24, matching the raw proportion of 36 out of 150 customers, with standard error se_p = 0.0349. Compare that against the textbook binomial formula for a sample proportion.

```r
# Compare against the textbook standard error of a sample proportion
se_p_known <- sqrt(p_hat * (1 - p_hat) / 150)
round(se_p_known, 4)
#> [1] 0.0349
```

Both give 0.0349. The log-odds standard error passed through two transforms, exp and then x / (1 + x), each multiplying it by a slope. Across a two-stage chain, those slopes multiply together rather than add.

=== step === tryit
## Your turn: a transform you have not seen yet

lambda_hat and se_lambda from the support desk's 40 gaps are still in your workspace. The exponential distribution's variance is also a function of lambda: sigma^2 = 1 / lambda^2. Find its standard error the same way you found se_mu, by taking the derivative and multiplying.

```r
# lambda_hat and se_lambda already hold the rate estimate and its standard error.
# The exponential's variance is g(lambda) = 1 / lambda^2.
# Find g_prime, the derivative -2 / lambda_hat^3, then:
#   se_var <- abs(g_prime) * se_lambda
# Two lines. Press Check when you have them.
```
::check {"regex": "-\\s*2\\s*/\\s*lambda_hat\\s*\\^\\s*3[\\s\\S]*?abs[(][\\s\\S]*?[)]\\s*[*]\\s*se_lambda", "gate": true, "difficulty": "intermediate", "ok": "Right: g_prime is about -15.2094 and se_var is about 1.2229. Near this rate, the variance changes much faster than the mean does, so its slope is far steeper than the 3.8671 slope magnitude you found for the mean wait.", "no": "Differentiate g(lambda) = 1 / lambda^2 just as you differentiated 1 / lambda earlier: g_prime is -2 / lambda_hat^3. Then take its absolute value and multiply by se_lambda."}
::solution
```r
# The standard error of the exponential's variance, via the delta method
g_prime <- -2 / lambda_hat^3
se_var <- abs(g_prime) * se_lambda
round(g_prime, 4)
#> [1] -15.2094
round(se_var, 4)
#> [1] 1.2229
```

=== step === quiz
## Quick check: the delta method, start to finish

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The delta method gives an exact standard error for the transformed quantity, the same as fitting a brand new model for it would. ::no
- The delta method's one-term Taylor expansion only gives an approximate standard error, which is exactly why it is worth checking against a bootstrap on real data, the way the support desk's resampling check did. ::ok Right. A straight-line approximation is still an approximation, so checking it against a bootstrap on the same data is a good way to see whether the two agree.
- Once you have SE(theta_hat), you can reuse that same number unchanged as the standard error of g(theta_hat), on any new scale. ::no
- When a transform is applied twice in a row, like log-odds to odds to probability, the overall slope is the sum of the two slopes from each stage. ::no The delta method is a first-order approximation rather than an exact answer, which is why checking it against a bootstrap on the same data is worthwhile. You cannot reuse SE(theta_hat) unchanged on a new scale; you have to multiply it by the absolute value of the transform's slope at the estimate. When a transform runs in two stages, such as log-odds to odds to probability, the two slopes multiply together instead of adding.

=== step === concept
::prose-only the sources are text, not a visual
## References

- [Casella, G. and Berger, R. L., *Statistical Inference* (2nd ed., Duxbury/Chapman and Hall)](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036), the delta method and its derivation from a one-term Taylor expansion.
- [Efron, B. and Tibshirani, R. J., *An Introduction to the Bootstrap* (Chapman and Hall/CRC, 1993)](https://doi.org/10.1201/9780429246593), the bootstrap used here as a resampling check on a delta-method standard error.
- Agresti, A. *Categorical Data Analysis* (3rd ed.). Wiley. Standard errors for log-odds, odds and proportions under logistic regression.
- Oehlert, G. W. (1992). "A note on the delta method." *The American Statistician*, 46(1), 27-29.
- Ver Hoef, J. M. (2012). "Who invented the delta method?" *The American Statistician*, 66(2), 124-140.
- [Wikipedia, "Delta method"](https://en.wikipedia.org/wiki/Delta_method), the general statement of the rule and its derivation from a one-term Taylor expansion.

=== step === complete
## What the delta method gives you

- The rule: multiply a standard error you already have by the absolute value of the transform's slope at the estimate.
- For the support desk, that turned se_lambda, 0.0804, into se_mu, 0.3109, by multiplying by the absolute slope of 1 / lambda at lambda_hat, 3.8671.
- For the reactivation campaign, the same rule ran twice in a row, carrying a log-odds standard error through odds to a probability, with the two slopes multiplying rather than adding.
- When you have no closed-form textbook formula to check the delta method against, run a bootstrap on the same data and compare the two. If they agree, trust the shortcut. If they do not, trust the bootstrap.

When a quantity combines two estimates at once, such as a ratio or a difference of two rates, you extend this same slope rule to multiple inputs.
