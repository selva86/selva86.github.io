---
title: "Generalized Linear Models Lesson 8: GLM Diagnostics with Simulated Residuals"
catalog_blurb: "Build simulated residuals by hand, and use them to catch three real GLM faults."
description: "A Poisson GLM's residual plot fans out even when the model is right. Build the simulated quantile residual by hand, and use it to catch three real faults."
keywords: "simulated residuals in r, randomized quantile residuals, dharma package r, poisson glm diagnostics, overdispersion test, missing offset glm, zero inflated count model, posterior predictive check, glm residual plot, goodness of fit test"
post_type: "LESSON"
curriculum_id: "4.80.8"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "8"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_next: ""
course_prev: "Too-Many-Zeros-and-the-Two-Ways-to-Model-Them"
---

=== step === cover
## GLM Diagnostics with Simulated Residuals

Today let's understand why a Poisson GLM's residual plot can look alarming even when the model is exactly right, and how to build a residual that means the same thing no matter which family fit the data.

A city runs 30 bike-share stations. Each station has a typical number of daily rentals, anywhere from under 100 to over 300, and each station filed some number of maintenance tickets over the last 30 days.

Here are 8 of the 30 stations.

::widget styled-table {"cols": ["daily rentals", "tickets filed"], "rows": [[74, 0], [95, 0], [188, 1], [214, 3], [271, 3], [280, 4], [306, 8], [343, 17]], "formats": {}, "title": "8 of the 30 bike-share stations", "note": "You will fit one Poisson GLM to all 30 stations, modeling tickets filed in the last 30 days on how many rentals each station sees in a typical day."}

Across all 30 stations, tickets filed range from 0 to 17 and average 2.97, and 6 stations report none. A straight line is the wrong tool for counts shaped like that, so you fit a Poisson GLM instead.

Once that model is fit, can you read its residual plot the way you read one from an ordinary linear regression? You cannot, and the reason changes what you should watch for in that plot.

=== step === widget
## Why an ordinary residual plot looks alarming for a GLM

In linear regression, a healthy residual plot is a flat, even band around zero. A funnel, where the spread grows as the fitted value rises, means trouble: the model's errors are not constant, and its standard errors are wrong.

Flip through the three shapes below to recall that habit.

::widget residual-plot {"start": "healthy"}

Now fit the Poisson GLM to the 30 stations and look at its residuals the same way.

```r
# Build the 30 stations and fit a Poisson GLM of tickets on rentals
set.seed(814)
rentals <- round(runif(30, 60, 350))
mu <- exp(-2.3 + 0.014 * rentals)
tickets <- rpois(30, mu)

fit <- glm(tickets ~ rentals, family = poisson)
round(coef(fit), 5)
#> (Intercept)     rentals 
#>    -3.00217     0.01631 
round(unname(exp(coef(fit)["rentals"] * 50)), 2)
#> [1] 2.26
```

Scale the rentals coefficient to 50 rentals and exponentiate it: each extra 50 daily rentals multiplies the expected ticket rate by 2.26. This rate ratio is the ordinary way to read a Poisson GLM coefficient.

Now look at the model's response residuals, observed tickets minus fitted tickets, split by how low or high the fitted value is.

```r
# Compare the spread of residuals at the 15 lowest- and 15 highest-fitted stations
response_resid <- residuals(fit, type = "response")
ord <- order(fitted(fit))
round(c(sd_low15 = sd(response_resid[ord][1:15]), sd_high15 = sd(response_resid[ord][16:30])), 2)
#> sd_low15 sd_high15 
#>     0.50      1.82 

plot(fitted(fit), response_resid, xlab = "fitted value", ylab = "response residual",
     pch = 16, main = "")
abline(h = 0, lty = 2)
```

The spread among the 15 lowest-fitted stations is 0.50. Among the 15 highest-fitted stations it is 1.82, more than three times as wide. That is a real funnel, and the model that produced it is exactly correct.

[KEY INSIGHT]
A Poisson distribution's variance always equals its mean. So a station with a high fitted rate should have a wider spread of possible counts than a station with a low fitted rate. That wider spread is built into the distribution, not a mistake. The funnel you just drew is that fact showing up on a plot, not a sign the model needs fixing.

=== step === quiz
## Quick check: is a funnel always trouble?

You fit the Poisson GLM above and plot its residuals against the fitted values. The spread grows as the fitted value rises, the same funnel shape that would mean trouble for an ordinary linear regression. What does this funnel mean here?

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- The model is wrong. A funnel always means the variance needs fixing before the fit can be trusted. ::no
- Nothing by itself. A Poisson distribution's variance equals its mean, so the spread of the counts has to grow as the fitted value grows, even when the model is exactly right. ::ok Exactly. The funnel is not a sign of trouble. It comes from Var(Y) = mean, which always holds for a Poisson distribution, so you need to read a GLM residual plot differently from an OLS one.
- The GLM has a coding error, since a correctly specified model should give residuals with constant spread. ::no
- The sample of 30 stations is too small to say anything about the fit. ::no You cannot read a Poisson GLM the way you read an OLS fit. Its variance equals its mean, so the spread of the residuals has to widen as the fitted value rises, even on a model that is exactly right. Watch for a pattern that the variance-equals-mean rule cannot explain, not for a widening band.

=== step === concept
## A residual that means the same thing in every family

An ordinary residual, observed minus fitted, means something different depending on the family. A residual of 2 is enormous for a Poisson GLM fitting counts of 1 or 2, but it is nothing for a Poisson GLM fitting counts near 500. The simulated quantile residual fixes that problem by asking a question that means the same thing in every family: where does the observed value sit, as a percentile, inside the distribution the model predicted for that observation?

For a continuous outcome this percentile is one clean number. If a model predicts a Normal distribution for an observation and the observed value lands exactly at the predicted mean, its percentile is 0.5, right in the middle. Across every observation, a correctly specified model should produce percentiles spread evenly between 0 and 1, which is what a Uniform(0,1) distribution looks like.

A count cannot give you that one clean percentile, because a Poisson distribution only puts probability on whole numbers. Suppose a model predicts a Poisson with mean 2 for an observation, and the real count is 2. \(P(Y < 2)\) works out to 0.406, and \(P(Y \le 2)\) works out to 0.677. Those two numbers bracket the count 2: the first is the probability of a count strictly below 2, and the second is the probability of a count at or below 2. Under a Poisson(2), the count 2 has no single point between 0.406 and 0.677 to call its percentile, so a plain percentile does not exist here the way it does for a continuous outcome.

The fix is to draw a uniform random number between those two cumulative probabilities, here, anywhere between 0.406 and 0.677. This randomized draw is the simulated quantile residual. The random draw spreads the tie evenly across the gap a discrete count leaves behind, instead of always rounding the tie the same way. That even spread keeps a correctly specified model's residuals looking uniform.

=== step === concept
## Simulating one station's residual by hand

Go back to the 30 stations and pick the one with 271 daily rentals, which filed 3 tickets over the last 30 days.

```r
# Pick the station with 271 daily rentals and read its own fitted rate
station <- 9
y_obs <- tickets[station]
mu_station <- fitted(fit)[station]
round(c(rentals = rentals[station], tickets = y_obs, fitted_mu = unname(mu_station)), 3)
#>   rentals   tickets fitted_mu 
#>   271.000     3.000     4.127 
```

The model's fitted rate for this station is 4.127 tickets. The station filed 3. To find out whether 3 is ordinary or surprising under a Poisson(4.127), draw 1000 counts from that distribution and see where 3 sits among them.

```r
# Draw 1000 Poisson(4.127) counts and read off the two cumulative probabilities
set.seed(99)
sim_draws <- rpois(1000, mu_station)
p_lower <- mean(sim_draws < y_obs)
p_upper <- mean(sim_draws <= y_obs)
round(c(p_lower = p_lower, p_upper = p_upper), 3)
#> p_lower p_upper 
#>   0.242   0.426 
```

Of the 1000 simulated counts, 24.2% landed strictly below 3 (\(p_{lower}\)), and 42.6% landed at or below 3 (\(p_{upper}\)). Those two numbers bracket the observed count of 3, which is the discrete tie that a count variable creates and a continuous variable never does. Draw the simulated quantile residual by picking a uniform value between the two probabilities.

```r
# Draw the simulated quantile residual uniformly between the two probabilities
set.seed(2787)
u <- runif(1, p_lower, p_upper)
round(u, 3)
#> [1] 0.279
```

That single number, 0.279, is the station's simulated quantile residual. The residual sits closer to 0 than to 1, so this station's 3 observed tickets were on the lower side of what the model expected, but nowhere near an extreme. Repeat this recipe once for every station, and you have a complete set of residuals that behaves the same way whichever family generated the counts.

=== step === concept
## Every station, and a correct model's residuals come out flat

Scale the station-by-station recipe up to all 30 stations at once. For every station, the code below repeats what you just did by hand for one: draw 1000 counts from that station's fitted Poisson, find the two cumulative probabilities, and draw a uniform value between them.

```r
# Repeat the hand computation for every station: 1000 draws each, then a uniform draw
sim_quantile_resid <- function(y_obs_vec, mu_vec, nsim = 1000, seed_base) {
  out <- numeric(length(y_obs_vec))
  for (i in seq_along(y_obs_vec)) {
    set.seed(seed_base + i)
    draws <- rpois(nsim, mu_vec[i])
    p_lo <- mean(draws < y_obs_vec[i])
    p_hi <- mean(draws <= y_obs_vec[i])
    out[i] <- runif(1, p_lo, p_hi)
  }
  out
}

sqr <- sim_quantile_resid(tickets, fitted(fit), seed_base = 1000)
round(sqr, 3)
#>  [1] 0.727 0.180 0.704 0.688 0.770 0.530 0.846 0.591 0.283 0.429 0.641 0.635
#> [13] 0.065 0.518 0.748 0.869 0.674 0.664 0.107 0.393 0.357 0.087 0.888 0.310
#> [25] 0.882 0.547 0.162 0.516 0.008 0.326
```

You get 30 numbers scattered across the whole 0 to 1 range, not clumped near the middle or piled at either end. A histogram and a formal test against Uniform(0,1) confirm that spread.

```r
# A histogram of the 30 simulated residuals, and a formal test against Uniform(0,1)
hist(sqr, breaks = 10, col = "grey85", border = "white",
     main = "", xlab = "simulated quantile residual")

ks.test(sqr, "punif")
#> 
#> 	Exact one-sample Kolmogorov-Smirnov test
#> 
#> data:  sqr
#> D = 0.1155, p-value = 0.7762
#> alternative hypothesis: two-sided
```

The Kolmogorov-Smirnov test compares the 30 simulated residuals against a Uniform(0,1) distribution and returns p = 0.776. The test finds no evidence that the residuals depart from uniform, which is what a correctly specified model is supposed to give you. This is your baseline: a healthy set of simulated residuals gives a flat histogram and a large KS p-value. Now watch what happens to that flat picture when something is wrong with the model.

=== step === concept
## Fault 1: overdispersion piles residuals into the tails

Suppose the real ticket counts are more erratic than a Poisson distribution allows. Some stations run unusually quiet months and others unusually busy ones, beyond what the rentals-driven rate alone would produce. Regenerate the 30 stations' ticket counts from a negative binomial distribution, which has the same fitted means as before but extra variance. Then fit a Poisson GLM to the result anyway, the mistake an analyst who never checked would make.

```r
# Regenerate tickets with extra variance, and wrongly fit a Poisson GLM to them
set.seed(271)
tickets_od <- rnbinom(30, mu = mu, size = 0.7)
fit_od <- glm(tickets_od ~ rentals, family = poisson)

dispersion_ratio <- sum(residuals(fit_od, type = "pearson")^2) / fit_od$df.residual
round(dispersion_ratio, 2)
#> [1] 6.39
```

The dispersion ratio, the sum of squared Pearson residuals divided by residual degrees of freedom, should sit near 1 for a well-specified Poisson model. Here the ratio comes out at 6.39, more than six times the variance a Poisson can explain. Now check what that extra variance does to the simulated quantile residuals.

```r
# Simulated residuals for the overdispersed data, and how many land in the extreme tails
sqr_od <- sim_quantile_resid(tickets_od, fitted(fit_od), seed_base = 1)
sum(sqr_od < 0.05 | sqr_od > 0.95)
#> [1] 13

round(sqr_od, 3)
#>  [1] 0.080 0.000 0.940 0.163 0.159 0.996 0.005 0.081 0.402 0.962 0.086 0.252
#> [13] 0.974 1.000 0.012 0.353 0.281 0.025 0.343 0.054 0.023 0.059 0.366 1.000
#> [25] 0.003 0.163 0.664 0.973 0.491 0.036

hist(sqr_od, breaks = 10, col = "grey85", border = "white",
     main = "", xlab = "simulated quantile residual")
```

Under a correctly specified model, you expect only about 10% of the 30 stations, 3 of them, to land in the extreme 5% tails on either side. Here 13 do, more than four times the expected count. The model assumed too little variance for the data it was given, so the simulated residuals pile up where that mistake shows: hard against 0 and hard against 1, instead of spreading evenly across the middle.

=== step === concept
## Fault 2: a missing offset shows up as a trend, not a shape

A missing offset is a different kind of mistake. Suppose some stations were monitored for the full 30 days while others, maybe installed partway through the month, were only watched for a handful of days. Give each station a days_observed value, and regenerate its ticket count so the rate scales with how long the station was watched.

```r
# Give each station a days-observed exposure, and scale its ticket rate to match
set.seed(332)
days_observed <- round(runif(30, 3, 30))
tickets_off <- rpois(30, mu * days_observed / 30)
range(days_observed)
#> [1]  6 30
```

Days observed ranges from 6 to 30 across the 30 stations. Now fit a Poisson GLM on rentals alone, the way an analyst who never thought to check exposure would, and simulate its residuals.

```r
# Fit without the offset, and correlate the simulated residuals against days observed
fit_nooffset <- glm(tickets_off ~ rentals, family = poisson)
sqr_nooffset <- sim_quantile_resid(tickets_off, fitted(fit_nooffset), seed_base = 257)
round(cor(sqr_nooffset, days_observed), 2)
#> [1] 0.19
```

The simulated residuals correlate 0.19 with days_observed, a variable the model never saw. Stations watched for fewer days systematically land on one side of the residual scale, and stations watched longer land on the other.

The fix is to tell the model how long each station was watched. Adding `offset(log(days_observed/30))` with its coefficient fixed at one turns the count model into a rate model.

```r
# Add the offset, and recheck the correlation against days observed
fit_offset <- glm(tickets_off ~ rentals + offset(log(days_observed / 30)), family = poisson)
sqr_offset <- sim_quantile_resid(tickets_off, fitted(fit_offset), seed_base = 257)
round(cor(sqr_offset, days_observed), 2)
#> [1] -0.05

par(mfrow = c(1, 2))
plot(days_observed, sqr_nooffset, xlab = "days observed", ylab = "simulated residual",
     pch = 16, main = "without offset")
plot(days_observed, sqr_offset, xlab = "days observed", ylab = "simulated residual",
     pch = 16, main = "with offset")
par(mfrow = c(1, 1))
```

Once the offset is in place, the correlation drops from 0.19 to -0.05, close enough to zero to call the trend gone. A missing offset leaves its mark as a trend between the simulated residuals and the exposure variable the model never saw, not as the pile-up in the tails you saw with overdispersion.

=== step === concept
## Fault 3: too many real zeros pile residuals at the floor

A third fault comes from too many real zeros. Suppose 40% of the 30 stations are brand new and sit in a grace period where no tickets are filed, however many rentals they see, while the rest run as ordinary Poisson stations.

```r
# Put 40% of stations through a zero-ticket grace period, then regenerate tickets
set.seed(447)
grace_period <- rbinom(30, 1, 0.4)
tickets_zi <- ifelse(grace_period == 1, 0, rpois(30, mu))

sum(tickets_zi == 0)
#> [1] 13
sum(grace_period == 1 & tickets_zi == 0)
#> [1] 11
sum(grace_period == 0 & tickets_zi == 0)
#> [1] 2
```

Of 30 stations, 13 report zero tickets. 11 of those are structural: they come from stations in the grace period that could never have filed a ticket, no matter their rentals. The other 2 are ordinary stations that happened to draw zero from their Poisson rate. A Poisson GLM has no way to tell these two kinds of zero apart. Fit a Poisson GLM anyway, one that knows nothing about the grace period, and look at its simulated residuals.

```r
# Fit a Poisson GLM ignorant of the grace period, and count residuals near the floor
fit_zi <- glm(tickets_zi ~ rentals, family = poisson)
sqr_zi <- sim_quantile_resid(tickets_zi, fitted(fit_zi), seed_base = 3)
sum(sqr_zi < 0.05)
#> [1] 4

round(sqr_zi, 3)
#>  [1] 0.709 0.002 0.327 0.182 0.106 0.861 0.924 0.482 0.421 0.039 0.091 0.253
#> [13] 0.600 0.978 0.070 0.545 0.010 0.734 1.000 0.013 0.852 0.867 0.359 0.963
#> [25] 0.411 0.396 0.908 0.431 0.770 0.225

hist(sqr_zi, breaks = 10, col = "grey85", border = "white",
     main = "", xlab = "simulated quantile residual")
```

4 of the 30 simulated residuals sit below 0.05, a pile-up hard against the floor of the 0 to 1 range. Each structural zero the model cannot explain gets the lowest possible percentile under that station's fitted rate, because a real zero looks far more extreme to a Poisson model than it should once some stations are never going to report anything but zero.

=== step === widget
## Checking the whole dataset at once, not just one station

You read all three faults off station-by-station residuals. A posterior predictive check asks the same kind of question about the whole dataset: pick a summary statistic, simulate it many times under the fitted model, and see where the real dataset's value for that statistic falls among the replicates.

This widget runs that check on a built-in example, counting how many zeros turn up out of 60 observations under a wrong model and a right one.

::widget ppc-overlay {}

Switch between the two fits. Under the wrong model, the observed zero count sits far out in the tail of the replicated counts. Under the right model, the observed count sits comfortably in the crowd.

Run that check on the 30 stations' zero-inflated data: how many zeros does the fitted Poisson GLM expect across the whole dataset, compared to the 13 observed?

```r
# Posterior predictive check: does the fitted Poisson reproduce 13 observed zeros?
observed_zeros <- sum(tickets_zi == 0)
set.seed(24)
replicated_zeros <- replicate(3000, sum(rpois(30, fitted(fit_zi)) == 0))
round(c(observed = observed_zeros, mean_simulated = mean(replicated_zeros)), 2)
#>        observed mean_simulated 
#>           13.00            7.63 
mean(replicated_zeros >= observed_zeros)
#> [1] 0.012
```

Across 3000 replicated datasets simulated from the fitted model, the average number of zeros is 7.63. The real dataset has 13, and only 1.2% of the replicates reached that many or more. The fitted Poisson GLM cannot reproduce how often these stations report zero tickets. The station-level residuals already showed you that miss, and this check confirms it from a second angle.

=== step === quiz
## Your turn: name the fault from its signature

A dataset's simulated quantile residuals are not pushed into the extreme tails, and they do not pile up near zero. But when you plot the residuals against a variable left out of the model, they show a clear upward trend. Which fault produced this pattern?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Overdispersion. ::no
- A missing offset. ::ok Right. Overdispersion piles residuals into the tails and zero-inflation piles them at the floor, and neither leaves a trend against an outside variable. A trend against something the model never saw, with no pile-up at either end, is the signature of a missing offset. The simulated residuals showed that trend against days observed.
- Structural zero-inflation. ::no Each fault leaves a different mark. Overdispersion pushes residuals into the extreme tails because the model assumed too little spread. Structural zero-inflation piles residuals near zero because the model cannot explain every real zero. A missing offset looks like a trend against a left-out variable, with no pile-up at either end, because the model scales every station rate wrong in the same direction as that variable.

=== step === tryit
## Your turn: compute a dataset's simulated residuals

Here is a fresh set of 10 stations, built the same correct way as the first 30, with a new seed and no injected fault.

```r
# A fresh 10-station sample, built the same correct way, no injected fault
set.seed(900)
rentals_try <- round(runif(10, 60, 350))
mu_try <- exp(-2.3 + 0.014 * rentals_try)
tickets_try <- rpois(10, mu_try)
fit_try <- glm(tickets_try ~ rentals_try, family = poisson)
round(coef(fit_try), 4)
#> (Intercept) rentals_try 
#>     -2.6014      0.0133 
```

Complete the loop below so it builds each station's simulated quantile residual. The p_lo line is already written for you.

```r
# Complete the loop: build each station's simulated quantile residual
sqr_try <- numeric(10)
for (i in 1:10) {
  set.seed(6000 + i)
  draws <- rpois(1000, fitted(fit_try)[i])
  p_lo <- mean(draws < tickets_try[i])
  p_hi <- ______________________________   # share of draws AT OR BELOW tickets_try[i]
  sqr_try[i] <- runif(1, p_lo, p_hi)
}
round(sqr_try, 3)
ks.test(sqr_try, "punif")
# Two lines to fill in one blank. Press Check when you have it.
```
::check {"regex": "mean[(]draws\\s*<=\\s*tickets_try\\[i\\][)]", "gate": true, "difficulty": "intermediate", "ok": "Yes. p_hi is the share of the 1000 simulated draws at or below the observed ticket count for that station, mean(draws <= tickets_try[i]). The two probabilities bracket the observed count, and the uniform draw between them is the simulated quantile residual.", "no": "p_hi works like p_lo, with the boundary included this time: it is the share of draws at or below the observed count. Write it as mean(draws <= tickets_try[i])."}
::solution
```r
# Fill in p_hi, then run the completed loop over all 10 stations
sqr_try <- numeric(10)
for (i in 1:10) {
  set.seed(6000 + i)
  draws <- rpois(1000, fitted(fit_try)[i])
  p_lo <- mean(draws < tickets_try[i])
  p_hi <- mean(draws <= tickets_try[i])
  sqr_try[i] <- runif(1, p_lo, p_hi)
}
round(sqr_try, 3)
#>  [1] 0.038 0.928 0.283 0.682 0.419 0.946 0.643 0.732 0.137 0.790
ks.test(sqr_try, "punif")
#> 
#> 	Exact one-sample Kolmogorov-Smirnov test
#> 
#> data:  sqr_try
#> D = 0.24314, p-value = 0.5191
#> alternative hypothesis: two-sided
```

The KS test against Uniform(0,1) comes back with p = 0.519, nowhere near small enough to flag a problem. Ten stations is a small sample, so one draw can look a little rough. But this sample has no overdispersion piling into the tails, no trend against a left-out variable and no floor pile-up, because you injected none of those faults into it.

=== step === concept
## References

::prose-only a list of citations carries no visualizable concept

- [Randomized Quantile Residuals](https://doi.org/10.1080/10618600.1996.10474708) - Dunn, P.K. and Smyth, G.K. (1996), Journal of Computational and Graphical Statistics, 5(3), 236-244. The paper that defined the residual you built by hand.
- [DHARMa: Residual Diagnostics for Hierarchical (Multi-Level/Mixed) Regression Models](https://cran.r-project.org/package=DHARMa) - Hartig, F., CRAN. A production shortcut for the loop you built by hand.
- McCullagh, P. and Nelder, J.A. (1989). Generalized Linear Models, 2nd edition. Chapman and Hall. The source of the variance-equals-mean fact behind the funnel you drew.
- [Bayesian Data Analysis, 3rd edition](https://sites.stat.columbia.edu/gelman/book/) - Gelman, A., Carlin, J.B., Stern, H.S., Dunson, D.B., Vehtari, A., and Rubin, D.B. (2013), Chapter 6. The posterior predictive check behind the dataset-level zero count test.
- [Extending the Linear Model with R, 2nd edition](https://www.routledge.com/Extending-the-Linear-Model-with-R-Generalized-Linear-Mixed-Effects-and-Nonparametric-Regression-Models-Second-Edition/Faraway/p/book/9781498720960) - Faraway, J.J. (2016), CRC Press. A practical treatment of GLM diagnostics and the three faults you tested for.

=== step === complete
## Checking a GLM with simulated residuals

A Poisson GLM's residual plot fans out even when the model is exactly right, because Poisson variance equals the mean by construction. To read that plot correctly, use the simulated quantile residual: simulate many counts from the fitted model for each observation, find the two cumulative probabilities that the observed count straddles, and draw uniformly between them. A correctly specified model gives you residuals close to Uniform(0,1), which you checked with a Kolmogorov-Smirnov test.

Each fault you injected left a different signature on those residuals. Overdispersion piled 13 of 30 into the extreme tails, against an expected 3. A missing offset showed up as a correlation with the exposure variable the model never saw, 0.19 before the fix and -0.05 after. Structural zero-inflation piled residuals at the floor, and the same miss reappeared at the dataset level: 13 zeros observed against 7.63 expected under the fitted model.

In practice nobody writes this loop by hand every time. The DHARMa package wraps the steps you just built: `simulateResiduals()` runs the per-observation simulation, `plotQQunif()` draws the uniform check, and `testDispersion()` and `testZeroInflation()` run the tail and floor checks as formal tests.

```r-static
# Run this locally: DHARMa wraps the hand-built steps above into four calls
library(DHARMa)

sim <- simulateResiduals(fit, n = 1000)   # the same 1000-draws-per-observation idea, for every station at once
plotQQunif(sim)                            # the uniform check from the all-stations step
testDispersion(sim)                        # the tail-count check from the overdispersion fault
testZeroInflation(sim)                     # the floor-pileup check from the zero-inflation fault
```

Next time a GLM residual plot looks like it is fanning out or curving, check whether the family's variance rule already predicts that shape before you call it a problem. If the shape is a real problem, a simulated quantile residual will show you which one.
