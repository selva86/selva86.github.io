---
title: "Probability and Estimation Lesson 6: Point estimates and the standard error"
catalog_blurb: "What makes an estimator good, and why precision grows slower than sample size."
description: "Score two competing estimators of a rate by bias, variance and mean squared error, then see why a standard error shrinks more slowly as the sample grows."
keywords: "point estimate, estimator, bias, variance, mean squared error, standard error, Laplace's rule of succession, R"
post_type: "LESSON"
curriculum_id: "4.10.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "6"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Confidence-Intervals-by-Bootstrap.html"
course_prev: "The-Sampling-Distribution-of-a-Statistic.html"
---

=== step === cover
## Point estimates and the standard error

A sample hands you a single number. You will compare two ways of turning sample data into an estimate, and measure how much you can trust that single number.

Devi runs a small bakery testing a new sourdough loaf. She leaves free samples by the register and tracks who comes back to buy a loaf. Each bar below shows one of today's 20 tasters: 1 means the taster bought a loaf, and 0 means they only tried the sample.

::widget chart-plotter {"data":[{"x":1,"y":0},{"x":2,"y":0},{"x":3,"y":0},{"x":4,"y":0},{"x":5,"y":0},{"x":6,"y":1},{"x":7,"y":0},{"x":8,"y":0},{"x":9,"y":1},{"x":10,"y":0},{"x":11,"y":0},{"x":12,"y":0},{"x":13,"y":1},{"x":14,"y":1},{"x":15,"y":1},{"x":16,"y":0},{"x":17,"y":0},{"x":18,"y":0},{"x":19,"y":0},{"x":20,"y":0}],"geoms":["bar"],"x":"taster","y":"bought","code":{"bar":"ggplot(tasters, aes(factor(taster), bought)) +\n  geom_col()"}}

5 of the 20 tasters bought a loaf today, a rate of 0.25. Can Devi count on that figure, or would a different group of 20 tasters tomorrow give a very different rate?

=== step === concept
::prose-only the three terms applied to the cover's own number, 0.25
## An estimate, an estimator, and the parameter they all describe

Devi's 0.25 from today's tasters illustrates three distinct ideas: a parameter, an estimator, and an estimate.

The parameter is the fixed target you want to know: Devi's true buy rate, the share of tasters who would buy a loaf if she could offer samples to every customer she will ever see. In a real bakery, nobody observes that number directly. Because you will simulate her tasters in R to test competing rules, we fix that true rate at 0.30.

Keep that true rate in mind: you will score each rule by how close its answers get to it and how much they move from sample to sample.

The estimator is the rule itself: count how many sampled tasters bought a loaf, then divide by the sample size. Written as x over n and called phat, pronounced "p hat", the same rule works on any sample Devi could draw, not just today's 20.

The estimate is the single number the rule returns once you plug in one sample's data. Applying phat to today's 20 tasters gives 5 over 20, or 0.25. Draw a different sample tomorrow and the estimate can change, while the estimator and the parameter stay the same.

=== step === concept
## A second way to estimate the same rate

phat is not the only rule you can apply to the same sample. A second option, Laplace's rule of succession, adds one buyer and one non-buyer to the count before dividing, giving x plus 1 over n plus 2. Treating every sample as if you already saw an even split of one buyer and one non-buyer pulls the estimate slightly toward 0.5, and that pull shrinks as the sample grows.

Compute both estimates on Devi's 20 tasters.

```r
# Draw today's 20 tasters and compute both estimators of the true buy rate
set.seed(11)
bought_today <- rbinom(20, 1, 0.30)
x <- sum(bought_today)
n <- length(bought_today)
phat <- x / n
laplace_today <- (x + 1) / (n + 2)
x
#> [1] 5
phat
#> [1] 0.25
round(laplace_today, 4)
#> [1] 0.2727
```

`rbinom(20, 1, 0.30)` generates 20 independent 0s and 1s, each equal to 1 with probability 0.30, to represent Devi's 20 tasters at her true buy rate. `x` counts the buyers, 5, so `phat` comes out to 5 over 20, or 0.25. On the same sample, `laplace_today` gives 0.2727.

Both estimates came from the same 20 tasters, and neither rule is wrong. Telling which rule performs better takes more than one day's sample, because either rule can land closer by luck on a single batch.

=== step === concept
## Scoring both estimators by simulating 2000 days

One day of 20 tasters cannot tell you how good a rule is, because either estimator can get lucky or unlucky on a single batch. To score a rule, repeat Devi's 20-taster day many times, apply the rule on every repeat, and look at how the estimates behave across the whole run.

Three numbers summarize that behavior. Bias is how far the rule's average estimate sits from the true parameter, 0.30; zero bias means the rule hits the target on average even when any single day misses. Variance measures how much the rule's estimate bounces from day to day, so a low-variance rule gives steady answers even if they sit slightly off target. Mean squared error, MSE, combines both into one score for total error: it is the average squared distance from the true rate, which equals bias squared plus variance.

Repeat Devi's 20-taster day 2000 times, apply both rules to every day, and compute bias, variance, and MSE for each.

```r
# Repeat today's 20-taster day 2000 times and score both estimators against the true rate of 0.30
set.seed(2026)
sims2000 <- replicate(2000, rbinom(20, 1, 0.30))
x_sims <- colSums(sims2000)
phat_sims <- x_sims / 20
laplace_sims <- (x_sims + 1) / (20 + 2)
true_p <- 0.30

round(c(bias = mean(phat_sims) - true_p, variance = var(phat_sims), mse = mean((phat_sims - true_p)^2)), 4)
#>     bias variance      mse
#>   0.0026   0.0100   0.0100

round(c(bias = mean(laplace_sims) - true_p, variance = var(laplace_sims), mse = mean((laplace_sims - true_p)^2)), 4)
#>     bias variance      mse
#>   0.0205   0.0083   0.0087
```

`sims2000` holds 2000 simulated days of 20 tasters each, all drawn from the true rate of 0.30. `x_sims` counts the buyers on each day, so `phat_sims` and `laplace_sims` store 2000 estimates apiece, one pair per simulated day, from the same two rules you ran on a single day.

Across those days, phat is nearly unbiased: its average estimate lands just 0.0026 above 0.30, with a variance of 0.0100. The Laplace rule carries a noticeable bias of 0.0205, because nudging every estimate toward 0.5 pushes the average upward when the true rate sits below 0.5. Its variance drops to 0.0083, however, because that same pull reins in extreme days toward the middle.

Combining bias squared and variance gives an MSE of 0.0100 for phat and 0.0087 for the Laplace rule. On total error, the biased rule wins: its small bias squared adds far less to MSE than its lower variance saves.

=== step === widget
## The bias-variance trade-off, as a dartboard

Picture that trade-off on a dartboard. Each dart is one simulated day's estimate: bias is how far the cluster sits from the bullseye on average, and variance is how widely the darts scatter around their own center.

The dartboard starts at the Laplace rule's numbers: bias 0.0205 and variance 0.0083.

::widget bias-variance-target {"bias":0.0205,"variance":0.0083}

Drag either slider to see bias squared, variance, and MSE update together. Push bias down to 0 and the darts center on the bullseye, yet MSE can still climb if the spread grows. A tight cluster slightly off center can beat a centered cluster that scatters widely, which is the trade-off between phat and the Laplace rule.

=== step === quiz
## Quick check: what happens when an estimator shrinks too much

Consider a third rule: ignore the 20 tasters completely and always report 0.5. Because the output never changes, its variance is zero, while its bias is fixed at 0.5 minus 0.30, or 0.2. Squaring that bias gives 0.04, which is its entire MSE. Compare that score to phat's 0.0100 and the Laplace rule's 0.0087 from the simulation.

Compared with phat and the Laplace rule, how does ignoring the sample and always reporting that fixed number affect MSE?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Worse: MSE climbs to 0.04, well above phat's 0.0100 and the Laplace rule's 0.0087, because giving up all the variance cost more than it saved. ::ok Right. Always reporting 0.5 drops variance to 0, but a bias of 0.2 squares to 0.04, leaving its MSE far worse than either real rule. Shrinking an estimator too far adds more squared bias than the variance it removes.
- Better, because an estimator with zero variance always beats one that carries any variance at all. ::no
- About the same, since all three rules are still estimating the same true rate from the same kind of sample. ::no Zero variance alone does not make a good estimator. MSE is bias squared plus variance, and here a bias of 0.2 squares to a much higher MSE than either phat or the Laplace rule. Two rules can target the same parameter and still have very different total error.

=== step === concept
## The standard error is an estimator's own estimated spread

In real life, Devi only sees today's single sample, not 2000 simulated days, so she cannot measure phat's bias or variance directly. What she can compute from her one sample is an estimate of how much phat would bounce around across repeated days: its estimated standard error.

The true standard error of an estimator is the standard deviation of its sampling distribution, the spread you would see across repeated samples. Because Devi does not know the true rate, she estimates that spread from her single sample by plugging phat into the formula: the square root of phat times 1 minus phat, divided by n.

Plug in today's phat of 0.25 and n of 20, then compare the result with the true standard error built from the true rate.

```r
# Compare the estimated standard error (built from phat) against the true standard error (built from the true rate)
se_estimated <- sqrt(phat * (1 - phat) / 20)
se_true <- sqrt(true_p * (1 - true_p) / 20)
round(se_estimated, 4)
#> [1] 0.0968
round(se_true, 4)
#> [1] 0.1025
```

`se_estimated`, 0.0968, is the value Devi can compute from today's sample because it uses only phat and n. `se_true`, 0.1025, is the true standard error, which requires the true rate of 0.30 that Devi never sees. The two sit close without matching exactly, because `se_estimated` substitutes phat for the unknown true rate.

In practice, when you report a standard error from one sample, you are reporting that plug-in estimate in place of the true spread you cannot compute directly.

=== step === concept
::prose-only algebra beside the numbers already simulated two steps back
## Where the square root of n comes from

Each taster is an independent 0-or-1 draw, and phat is the mean of n such draws. A single 0-or-1 draw with buy probability p has variance p times 1 minus p. At Devi's true rate of 0.30, each taster's variance is 0.30 times 0.70, or 0.21.

When you add independent draws, their variances add, so the total count of buyers has variance n times 0.21. To form phat, you divide that sum by n. Dividing a random quantity by n divides its variance by n squared, because variance scales with the square of whatever constant you multiply the data by. Dividing the sum's variance, n times 0.21, by n squared leaves 0.21 over n. Taking the square root turns that variance into a standard deviation, which gives the true standard error.

Check that formula against the 2000 simulated days. At n equals 20, 0.21 divided by 20 gives 0.0105. The simulated variance for phat was 0.0100, matching the theoretical variance closely.

=== step === concept
## Why a bigger sample narrows the standard error at a decelerating rate

To see how fast the standard error shrinks as Devi collects more tasters, plug four sample sizes into the 0.21 over n formula, each four times the last.

```r
# Standard error at four sample sizes, each four times the last
sigma2 <- true_p * (1 - true_p)
ns <- c(20, 80, 320, 1280)
se_n <- sqrt(sigma2 / ns)
round(se_n, 4)
#> [1] 0.1025 0.0512 0.0256 0.0128

round(se_n[-length(se_n)] / se_n[-1], 2)
#> [1] 2 2 2
```

Each time n quadruples, from 20 to 80 to 320 to 1280, the standard error drops by half: 0.1025, 0.0512, 0.0256, and 0.0128, with an exact ratio of 2 at every step. Quadrupling n divides the variance 0.21 over n by 4, and taking the square root cuts the standard error in half rather than to a quarter.

Cutting Devi's standard error in half always takes four times as many tasters, not twice as many. Larger samples keep tightening precision, but each new halving demands a much bigger jump in sample size than the last.

=== step === widget
## Watching precision tighten as n grows

The same square-root-of-n pace applies far beyond Devi's buy rate. It also governs the standard error of a regression line's fitted mean at a given x value.

The interactive plot below uses built-in regression data instead of Devi's bakery so you can watch the same rule work on a different kind of estimate. Slide n up and down and watch two bands at once: the confidence band for the fitted mean, and the prediction band for a single new point.

::widget regression-intervals {}

As n grows, the confidence band around the fitted mean narrows at the same square-root-of-n pace you saw for Devi's proportion. The prediction band for a single new observation barely moves. More data pins down where the average line sits, while the natural scatter of individual points around that line stays the same no matter how large n gets.

=== step === quiz
## Practice: naming the estimate, the estimator and the parameter

Today's 20 tasters gave two different numbers: 0.25 from phat and 0.2727 from the Laplace rule. Which statement correctly names what those two numbers are?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Both are estimates. Each came from applying a different rule, a different estimator, to the exact same sample, so they differ because the rules differ, not because the parameter changed. ::ok Right. The parameter is Devi's true rate of 0.30, which never changed. phat and the Laplace rule are two different estimators, so they produce two different estimates from the same 20 tasters.
- 0.2727 must be the parameter, since it sits closer to the true rate Devi fixed for this simulation. ::no
- Only one of them can be valid, since Devi's buy rate is a single quantity and a quantity can only have one estimate. ::no Neither of those holds. The parameter is Devi's single true rate, and a number calculated from a sample never becomes the parameter, no matter how close it lands. A single parameter can also have more than one valid estimate: phat and the Laplace rule are both valid estimators, so getting two different numbers from the same sample is completely normal.

=== step === tryit
## Your turn: how far a bigger sample shrinks the standard error

Devi expects about 80 tasters next week, four times today's 20. Because she still does not know her true buy rate, she plugs today's phat of 0.25 into the formula in place of p.

Compute her estimated standard error at n = 80 using the square root of phat times 1 minus phat, divided by n.

```r
# phat = 0.25 is today's estimate, the best guess available for the unknown true rate.
# Compute the estimated standard error at n = 80 instead of 20:
# sqrt(phat * (1 - phat) / 80)
# One line. Press Check when you have it.
```
::check {"regex": "sqrt[(]\\s*phat\\s*[*]\\s*[(]1\\s*-\\s*phat[)]\\s*/\\s*80\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: 0.0484, half of 0.0968. Quadrupling the sample cuts the standard error in half, matching the square-root-of-n pace from the regression plot.", "no": "Reuse the standard error formula with 80 as the sample size: sqrt(phat * (1 - phat) / 80)."}
::solution
```r
# Estimated standard error at n = 80, plugging in phat for the unknown true rate
se_80 <- sqrt(phat * (1 - phat) / 80)
round(se_80, 4)
#> [1] 0.0484
```

=== step === concept
::prose-only the sources are text, not a visual
## References

- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 7.3, bias, variance and mean squared error of a point estimator](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036)
- [Wasserman, L., *All of Statistics* (Springer), Chapter 9, the standard error of an estimator and how it is estimated from data](https://doi.org/10.1007/978-0-387-21736-9)
- Agresti, A. (2013). *Categorical Data Analysis* (3rd ed.). Wiley. Shrinkage and add-constant estimators of a binomial proportion, including Laplace's rule of succession.
- [R documentation for replicate(), rbinom() and var()](https://search.r-project.org/R/refmans/base/html/replicate.html)

=== step === complete
## What today's two estimators showed

Comparing Devi's rules across repeated 20-taster days leaves four main points:

- phat is unbiased across repeated samples, averaging right around the true rate of 0.30, at the cost of higher day-to-day variance.
- The Laplace rule trades a small bias toward 0.5 for lower variance. That bias squared adds less to MSE than the lower variance saves, so it wins on total error.
- Always reporting 0.5 pushes shrinkage too far. Its zero variance cannot make up for a bias so large that squaring it alone makes its MSE far worse than either real rule.
- A standard error measures an estimator's spread across repeated samples, estimated in practice by plugging your single sample into the formula. It shrinks as sigma over the square root of n, so quadrupling the sample size cuts it in half.
