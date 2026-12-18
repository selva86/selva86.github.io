---
title: "Estimation and the Bootstrap Lesson 3: The Method of Moments"
catalog_blurb: "Fit a distribution by matching its own mean to your sample's, no optimiser needed."
description: "Match a sample's mean and variance to a distribution's own to estimate its parameters in closed form, and see where that disagrees with maximum likelihood."
keywords: "method of moments, moment matching, maximum likelihood, Poisson distribution, exponential distribution, gamma distribution, parameter estimation, R"
post_type: "LESSON"
curriculum_id: "4.20.3"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "3"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "How-Much-Information-a-Sample-Carries.html"
course_prev: "Maximum-Likelihood-from-the-Curve-Up.html"
---

=== step === cover
## The Method of Moments

You can estimate a distribution's parameters using summary numbers you already know how to compute, such as a sample mean or a sample variance. These summaries are called moments: you compute them from your data, set them equal to the distribution's formulas for the same moments, and solve for the unknown parameters.

Priya runs the helpdesk for a small software company and logs everything that moves through it. She has three sets of records: forty hourly counts of incoming tickets that average 4 an hour, forty gap times between consecutive tickets that average 15 minutes, and fifty handling times (from picking up a ticket to closing it) that average 8 minutes with a moment variance of 16.

Each log points to an unknown parameter Priya wants to estimate: how many tickets to expect in an hour, how long a gap between tickets typically runs, and how handling times are spread around their average. To estimate each one, you follow the same three steps.

::widget process-flow {"steps":[{"title":"Compute the sample moments","sub":"the mean, plus the variance when a second parameter is unknown"},{"title":"Set them equal to the distribution moments","sub":"the formulas linking each parameter to the mean and variance"},{"title":"Solve for the parameters","sub":"plain algebra, no optimiser needed"}]}

You will now apply these three steps to Priya's logs, one distribution at a time.

=== step === concept
## The method of moments on one parameter: tickets per hour

Start with Priya's simplest log: how many tickets arrive in an hour. Over forty separate hours she counted the incoming tickets, and those forty counts average 4 per hour.

A Poisson distribution is the standard model for counting events in a fixed window with no upper cap. It has one parameter, written \(\lambda\) (lambda), which equals the distribution's mean. Whatever value lambda takes is the average count the Poisson distribution produces.

That makes the method of moments immediate. Compute the mean of Priya's forty counts, set it equal to the Poisson mean (lambda), and read off the estimate directly.

Compute that sample mean in R.

```r
# Match the sample mean of 40 hourly ticket counts to the Poisson's own mean, lambda
hourly_tickets <- c(4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4,
                     3, 3, 3, 3, 3, 3, 3, 3, 3, 3,
                     5, 5, 5, 5, 5, 5, 5, 5, 5, 5)
lambda_hat <- mean(hourly_tickets)
lambda_hat
#> [1] 4
```

Because the forty counts average 4, the method-of-moments estimate lambda-hat is 4. You did not need to run a search or an optimiser: the moment equation simply equates lambda to the sample mean.

Here is the full spread of those forty hourly counts.

::widget chart-plotter {"data":[{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":4},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":3},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5},{"x":5}],"geoms":["histogram"],"x":"ticket_count"}

Twenty of the forty hours had 4 tickets, ten had 3, and ten had 5. Individual hours bounce around, but the sample centres at 4. Because the Poisson mean is lambda itself, matching the two sets lambda-hat to 4.

=== step === concept
## The gaps between tickets: matching moments for the exponential

Next, instead of counting tickets per hour, look at the gap between one ticket and the next. Priya timed forty consecutive gaps in minutes, and their average is 15 minutes.

Waiting times until the next event, in a process with no memory of how long you have already waited, are commonly modelled with an exponential distribution. It has one parameter, written \(\theta\) (theta), called the rate. Unlike the Poisson, the exponential's mean is 1 over theta rather than theta itself: a higher rate produces shorter average gaps, and a lower rate produces longer ones.

You follow the same three steps as before, with one quick piece of algebra at the end. Compute the sample mean (15 minutes), set it equal to 1 over theta, and take the reciprocal to solve for theta.

```r
# Match the sample mean of 40 gap times to the exponential's own mean, 1 over the rate
ticket_gaps <- c(9.14, 79.71, 0.24, 47.91, 28.08, 9.72, 0.97, 14.62, 5.33, 1.68,
                  9.15, 9.51, 13.09, 12.48, 31.73, 15.81, 14.66, 0.11, 11.44, 15.28,
                  22.86, 7.13, 3.24, 9.13, 31.19, 8.17, 33.30, 10.50, 3.14, 51.58,
                  0.07, 2.23, 9.65, 11.16, 19.24, 2.21, 16.69, 5.75, 20.28, 1.82)
theta_hat <- 1 / mean(ticket_gaps)
round(theta_hat, 5)
#> [1] 0.06667
```

Because the forty gaps average 15 minutes, theta-hat is 1 divided by 15, or about 0.0667 tickets per minute. Mean gap and rate express the same pace from two angles: waiting 15 minutes on average between tickets is the same as receiving roughly 1 ticket every 15 minutes.

Try the interactive curve on a separate set of shorter waiting times to see what changes as the sample grows.

::widget likelihood-curve {"model": "expo", "n": 40}

These built-in waiting times average 2 minutes instead of Priya's 15, so the estimated rate sits at 0.5 rather than about 0.0667. Either way, the estimate comes from setting the sample mean equal to 1 over the rate.

Drag the sample-size slider and watch the curve narrow around its peak as the sample gets larger. The peak stays fixed at 0.5 because the built-in data keeps its mean at 2 minutes at every sample size. If Priya kept logging more gaps with the same 15-minute average, the same thing would happen around her 0.0667 estimate: the estimate itself would stay put while your certainty about it tightened.

=== step === concept
## Why these moment estimates are also maximum likelihood estimates

Maximum likelihood scores each candidate parameter value by how probable the observed data would be under that value, then picks the value with the highest score. That sounds completely different from matching a sample mean to a distribution mean, yet for the Poisson and the exponential both methods lead to the same equation.

Take the Poisson first. For n ticket counts \(x_1\) through \(x_n\), the log-likelihood is

\[\ell(\lambda) = \Big(\sum x_i\Big)\log\lambda - n\lambda - \sum\log(x_i!)\]

At the peak of this curve the slope is zero, so differentiate with respect to lambda and set the derivative to zero:

\[\frac{d\ell}{d\lambda} = \frac{\sum x_i}{\lambda} - n = 0 \quad\Rightarrow\quad \hat\lambda = \frac{\sum x_i}{n}\]

That right-hand side is the sample mean, the exact equation you already solved by matching moments.

The exponential works the same way. For n gaps, the log-likelihood is

\[\ell(\theta) = n\log\theta - \theta\sum x_i\]

Differentiate with respect to theta and set the derivative to zero:

\[\frac{d\ell}{d\theta} = \frac{n}{\theta} - \sum x_i = 0 \quad\Rightarrow\quad \hat\theta = \frac{n}{\sum x_i} = \frac{1}{\bar{x}}\]

Again, this is the moment equation: the rate that sets 1 over theta equal to the sample mean.

For these two distributions, matching moments by algebra and maximising the log-likelihood by calculus reduce to the exact same equation.

Check this numerically by passing both log-likelihoods to `optimise()` and comparing the peaks it finds against lambda-hat and theta-hat.

```r
# Confirm the moment estimates sit at the peak of each log-likelihood
loglik_pois <- function(lambda) sum(dpois(hourly_tickets, lambda, log = TRUE))
lambda_opt <- optimise(loglik_pois, c(0.1, 20), maximum = TRUE)$maximum

loglik_expo <- function(theta) sum(dexp(ticket_gaps, rate = theta, log = TRUE))
theta_opt <- optimise(loglik_expo, c(0.001, 1), maximum = TRUE)$maximum

round(c(lambda_hat = lambda_hat, lambda_opt = lambda_opt), 6)
#> lambda_hat lambda_opt 
#>   4.000000   3.999999 
round(c(theta_hat = theta_hat, theta_opt = theta_opt), 6)
#>  theta_hat  theta_opt 
#>   0.066667   0.066648 
```

`optimise()` searches for each peak numerically without calculus and lands right next to lambda-hat and theta-hat. The tiny differences left over, 0.000001 for lambda and about 0.00002 for theta, come only from `optimise()` stopping once it is close enough instead of solving the algebra exactly.

=== step === quiz
## Quick check: why do these two estimates agree with maximum likelihood?

Lambda-hat came out to 4 and theta-hat came out to 1 over 15. Both values are also the maximum likelihood estimates for their distributions, the values that make the observed data most probable. Why do the two methods produce the exact same estimates here?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Because for the Poisson and the exponential, setting the log-likelihood's slope to zero algebraically reduces to the exact same equation the moment-matching step already solved: the sample mean equals the distribution's own mean. ::ok Right. Matching averages and setting a derivative to zero look like different procedures, but for the Poisson and the exponential they reduce to the same equation.
- Because method of moments and maximum likelihood always land on the same estimate, for any distribution. ::no
- Because this particular sample of forty tickets and forty gaps happened to behave unusually well; a different sample would likely give the two methods two different numbers. ::no This agreement does not depend on Priya's particular sample. For the Poisson and the exponential, the moment equation is algebraically identical to the equation you get by setting the log-likelihood's derivative to zero. Any other sample of forty would still give the same answer from both methods, just at a different lambda or theta.

=== step === concept
## Matching two moments at once: how long a ticket takes to resolve

The Poisson and exponential models each had one unknown parameter, so a single moment equation was enough to estimate it. Handling time, how long it takes to close a ticket once someone picks it up, calls for a two-parameter model.

Priya logged fifty handling times in minutes. They average 8 minutes, with a moment variance of 16. Here, moment variance is the average squared distance of each handling time from that 8-minute mean, dividing by 50 instead of 49 the way R's `var()` does. The difference is small, but dividing by 50 gives the exact variance formula that the method of moments matches.

A gamma distribution is the standard model for a positive, right-skewed measurement like handling time, where most tickets close fairly quickly and a few take much longer. It has two parameters, shape and rate, so one moment equation is not enough. Its mean is shape divided by rate, and its variance is shape divided by rate squared:

\[\text{mean} = \frac{\text{shape}}{\text{rate}}, \qquad \text{variance} = \frac{\text{shape}}{\text{rate}^2}\]

That gives two equations in two unknowns. Divide the variance equation by the mean equation so shape cancels and leaves rate on its own:

\[\frac{\text{variance}}{\text{mean}} = \frac{1}{\text{rate}} \quad\Rightarrow\quad \hat{\text{rate}} = \frac{\text{mean}}{\text{variance}}\]

Substitute that rate back into the mean equation to get shape:

\[\hat{\text{shape}} = \hat{\text{rate}} \times \text{mean}\]

You solve for both parameters by substitution, without an optimiser. Run this code to generate fifty handling times whose mean and moment variance equal the 8 and 16 Priya measured, then apply both formulas.

```r
# Match two moments at once: the gamma's mean and variance, to the 50 handling times
set.seed(42)
handling_times <- rgamma(50, shape = 4, rate = 0.5)
mv0 <- mean((handling_times - mean(handling_times))^2)
rescale <- sqrt(16 / mv0)
handling_times <- 8 + rescale * (handling_times - mean(handling_times))

m1 <- mean(handling_times)
m2 <- mean((handling_times - m1)^2)
rate_hat <- m1 / m2
shape_hat <- m1 * rate_hat
round(c(m1 = m1, m2 = m2, rate_hat = rate_hat, shape_hat = shape_hat), 4)
#>        m1        m2  rate_hat shape_hat 
#>       8.0      16.0       0.5       4.0 
```

Both estimates come straight from the mean and moment variance in closed form: rate-hat is 0.5 and shape-hat is 4. Next, plot a histogram of the fifty handling times and overlay the gamma density defined by shape-hat and rate-hat.

```r
# Plot the 50 handling times with the fitted gamma density drawn over them
library(ggplot2)
handling_df <- data.frame(handling_time = handling_times)
ggplot(handling_df, aes(handling_time)) +
  geom_histogram(aes(y = after_stat(density)), bins = 10, fill = "grey80", color = "white") +
  stat_function(fun = dgamma, args = list(shape = shape_hat, rate = rate_hat),
                color = "steelblue", linewidth = 1)
```

That blue curve is the gamma density with shape 4 and rate 0.5, plugged straight in from the moment equations. It follows the grey bars closely: a right-skewed hump peaking a little under 8 minutes, with a long thin tail reaching out to the handful of slower tickets.

=== step === concept
## Fitting the same handling times by maximum likelihood

The moment equations gave shape and rate directly with no searching, but maximum likelihood cannot do that for a gamma distribution. Differentiating the gamma log-likelihood with respect to shape traps shape inside a function with no algebraic inverse, so you cannot isolate it by substitution. Instead, maximum likelihood has to search numerically over both unknowns at once, using `optim()` the way `optimise()` searched over one unknown earlier.

Because `optim()` only minimises functions, you flip the sign of the log-likelihood and ask `optim()` to minimise that negative log-likelihood instead. Minimising the negative of a function finds the same peak as maximising the function itself.

```r
# Fit the gamma by maximum likelihood with optim(), starting from the moment estimates
negloglik_gamma <- function(par, x) -sum(dgamma(x, shape = par[1], rate = par[2], log = TRUE))
fit <- optim(c(shape_hat, rate_hat), negloglik_gamma, x = handling_times,
             method = "L-BFGS-B", lower = c(0.01, 0.01))
round(c(shape_mle = fit$par[1], rate_mle = fit$par[2]), 4)
#> shape_mle  rate_mle 
#>    3.6621    0.4578 
round(c(shape_hat = shape_hat, rate_hat = rate_hat), 4)
#> shape_hat  rate_hat 
#>       4.0       0.5 
```

This time the two methods disagree. Maximum likelihood puts shape at 3.6621 and rate at 0.4578, while the moment equations gave 4 and 0.5. The estimates are close, not identical, because for the gamma distribution the moment equations and the likelihood equations are different equations underneath. Even starting directly at the moment estimates, `optim()` stepped away to a different peak.

=== step === concept
## Why a moment estimator breaks first when the model is slightly wrong

Everything so far used a clean sample of fifty handling times, and real logs rarely stay that clean. Suppose two tickets this month took far longer than usual to close, 70 minutes and 90 minutes, and join the same fifty.

Recompute both the moment estimates and the maximum likelihood estimates on all fifty-two handling times, then compare each one to its value before those two long tickets arrived.

```r
# Add two unusually long handling times and recompute both estimators
handling_times_contam <- c(handling_times, 70, 90)

m1c <- mean(handling_times_contam)
m2c <- mean((handling_times_contam - m1c)^2)
rate_hat_c <- m1c / m2c
shape_hat_c <- m1c * rate_hat_c

fit_c <- optim(c(shape_hat, rate_hat), negloglik_gamma, x = handling_times_contam,
               method = "L-BFGS-B", lower = c(0.01, 0.01))

tab <- data.frame(
  estimator = c("moment shape", "MLE shape", "moment rate", "MLE rate"),
  before = round(c(shape_hat, fit$par[1], rate_hat, fit$par[2]), 4),
  after = round(c(shape_hat_c, fit_c$par[1], rate_hat_c, fit_c$par[2]), 4)
)
tab$change <- round(tab$after - tab$before, 4)
tab$pct <- round(100 * tab$change / tab$before, 1)
print(tab, row.names = FALSE)
#>     estimator before  after  change   pct
#>  moment shape 4.0000 0.5498 -3.4502 -86.3
#>     MLE shape 3.6621 1.5905 -2.0716 -56.6
#>   moment rate 0.5000 0.0511 -0.4489 -89.8
#>      MLE rate 0.4578 0.1477 -0.3101 -67.7
```

Look at the change column. The moment shape estimate fell from 4 to 0.5498, a drop of 86.3%. The maximum likelihood shape estimate also fell, from 3.6621 to 1.5905, a drop of 56.6% on the same two extra values. The rate estimates moved the same way: the moment rate dropped 89.8%, while the likelihood rate dropped 67.7%.

That larger drop changes the whole shape of the fitted curve. A gamma distribution with shape below 1 has no hump at all: its density is highest right at zero and falls away from there. The moment estimate crossed that threshold, dropping from 4 (a clear hump near 8 minutes) to 0.5498, which describes handling times piled up near zero rather than fifty-two tickets that mostly run between 4 and 15 minutes. The likelihood estimate stayed at 1.5905, above that threshold, so the fitted curve keeps its hump.

The reason the moment estimator moves so much further lies in how m2 is built. It averages squared deviations from the mean, so squaring the distance from 70 or 90 minutes to a mean near 8 produces an enormous term that dominates the whole variance. By contrast, the gamma likelihood equation that `optim()` solves works with the logarithms of the data rather than squared deviations, and a logarithm grows far more slowly than a square. The logarithm of ninety is only a little larger than the logarithm of eight, whereas squaring how far ninety sits from eight overwhelms the spread of the other fifty tickets.

Speed is what the method of moments buys, and sensitivity to extreme values is what it pays whenever its equations rely on squared deviations. Because squaring magnifies a stray large value far more than taking a logarithm does, the moment estimator pulls away much faster than maximum likelihood when a few unusual values enter a gamma sample.

=== step === quiz
## Quick check: method of moments and its limits

Another team logs sixty call-wait times and fits a gamma distribution by matching its first two moments, just as you did for Priya's handling times. Partway through logging, a handful of unusually long waits join the sixty. What should the team expect?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The moment estimate and the maximum likelihood estimate will still land on the same number, the way lambda-hat and theta-hat did for the Poisson and the exponential. ::no
- The moment estimate will move more than a maximum likelihood estimate on the same contaminated data would, because the moment equations run on squared deviations, which a few large values dominate far more than a gamma likelihood equation does. ::ok Right. The Poisson and exponential were special cases where both methods reduce to the same equation. For a model like the gamma, the two estimates already differ on clean data, and the moment estimate shifts further once a few unusually long waits arrive.
- Method of moments cannot be used here at all, since it only works when there is a single unknown parameter. ::no
- The moment estimate will be biased by the same fixed amount no matter how many long waits get added, since bias is a property of the estimator, not of the data in front of it. ::no Method of moments and maximum likelihood agree exactly only for certain distributions such as the Poisson and the exponential; for the gamma, they already disagreed on clean data. Method of moments also handles two parameters directly, as you saw with Priya's handling times. Finally, the shift here is not a fixed bias: it comes from how sensitive squared deviations are to extreme values, which grows with how far out those values sit, just as shape-hat dropped from 4 to 0.5498 after two long handling times were added.

=== step === tryit
## Your turn: match the moments for a new parameter

Priya also records a customer satisfaction score from 1 to 10 for each resolved ticket. Here are ten of those scores, and they look roughly normal. Match the normal distribution's first two moments to this sample the same way you matched the gamma's: set mu-hat equal to the sample mean, and sigma2-hat equal to the sample's moment variance, the average squared distance from that mean.

```r
# Match the normal's two moments, mu and sigma^2, to these ten satisfaction scores
x <- c(6, 7, 8, 7, 9, 6, 8, 7, 9, 8)

# Store the sample mean in mu_hat, and the sample moment variance in sigma2_hat


```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*mu_hat\\s*(?:<-|=)\\s*mean\\s*[(]\\s*x\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*sigma2_hat\\s*(?:<-|=)\\s*mean\\s*[(]\\s*[(]\\s*x\\s*-\\s*(?:mean\\s*[(]\\s*x\\s*[)]|mu_hat)\\s*[)]\\s*\\^\\s*2\\s*[)])", "gate": true, "difficulty": "beginner", "ok": "Right: mu-hat is 7.5 and sigma2-hat is 1.05. A normal distribution has its mean and variance as its two parameters, so computing the sample mean and moment variance gives both estimates directly.", "no": "Compute both moments in two lines: mu_hat <- mean(x), then sigma2_hat <- mean((x - mean(x))^2)."}
::solution
```r
# Match the normal's two moments to the ten satisfaction scores
x <- c(6, 7, 8, 7, 9, 6, 8, 7, 9, 8)
mu_hat <- mean(x)
sigma2_hat <- mean((x - mean(x))^2)
round(c(mu_hat = mu_hat, sigma2_hat = sigma2_hat), 2)
#>     mu_hat sigma2_hat 
#>       7.50       1.05 
```

For a normal distribution, its two parameters are simply its mean and its variance. Once you compute the sample mean and moment variance, you already have both estimates with no extra algebra.

=== step === concept
::prose-only the sources are text, not a visual
## References

- Pearson, K. (1894). "Contributions to the Mathematical Theory of Evolution." *Philosophical Transactions of the Royal Society A*, 185, 71-110. The paper that introduced the method of moments.
- Fisher, R. A. (1922). "On the Mathematical Foundations of Theoretical Statistics." *Philosophical Transactions of the Royal Society A*, 222, 309-368. The paper that introduced maximum likelihood, for contrast.
- [Casella, G. and Berger, R. L., *Statistical Inference* (2nd ed., Duxbury/Chapman and Hall)](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036), the chapter comparing method-of-moments and maximum likelihood estimators.
- Huber, P. J. (1981). *Robust Statistics*. Wiley. Classic reference on how outliers affect variance-based and likelihood-based estimators, and how to build robust alternatives.
- [Wikipedia, "Method of moments (statistics)"](https://en.wikipedia.org/wiki/Method_of_moments_(statistics)), the general definition and its use across distributions.
- [R documentation for `MASS::fitdistr`](https://stat.ethz.ch/R-manual/R-devel/library/MASS/html/fitdistr.html), for fitting a distribution by maximum likelihood in R.

=== step === complete
## What the method of moments gives, and what it costs

Across all three distributions, you used the same recipe: compute the sample moments, set them equal to the distribution's moment formulas, and solve. For the Poisson and the exponential, that took one line of algebra and gave the exact same answer maximum likelihood finds by searching. For the gamma, matching two moments at once still gave closed-form estimates with no optimiser, though they differed slightly from maximum likelihood on clean data and pulled much further away once two unusually long handling times entered the sample.

That tradeoff is the price of the method's speed. You get quick closed-form arithmetic instead of a numerical search, exact for some distributions and close for others. When a second moment is required, however, relying on squared deviations costs robustness, because squaring magnifies stray large values far more than a logarithm-based likelihood like the gamma's does.

None of these estimates from forty counts, forty gaps, or fifty handling times equals the true parameter; each reflects only one sample. Draw a different forty hours or a different fifty tickets, and you would get a slightly different lambda-hat, theta-hat, shape-hat, and rate-hat every time.
