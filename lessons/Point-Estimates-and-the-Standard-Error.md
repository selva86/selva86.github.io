---
title: "Probability and Estimation Lesson 6: Point Estimates and Standard Errors"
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
## Point Estimates and Standard Errors

One sample only hands you a single number. You will compare two rules for turning sample data into an estimate, and measure how much a single estimate can move from one sample to the next.

Devi runs a small bakery testing a new sourdough loaf. She leaves free samples by the register and tracks who comes back to buy a loaf. The chart below shows today's 20 tasters as bars: 1 means the taster bought a loaf, and 0 means they only tried the sample.

::widget chart-plotter {"data":[{"x":1,"y":0},{"x":2,"y":0},{"x":3,"y":0},{"x":4,"y":0},{"x":5,"y":0},{"x":6,"y":1},{"x":7,"y":0},{"x":8,"y":0},{"x":9,"y":1},{"x":10,"y":0},{"x":11,"y":0},{"x":12,"y":0},{"x":13,"y":1},{"x":14,"y":1},{"x":15,"y":1},{"x":16,"y":0},{"x":17,"y":0},{"x":18,"y":0},{"x":19,"y":0},{"x":20,"y":0}],"geoms":["bar"],"x":"taster","y":"bought","code":{"bar":"ggplot(tasters, aes(factor(taster), bought)) +\n  geom_col()"}}

Out of today's 20 tasters, 5 bought a loaf, giving a rate of 0.25. Can Devi count on that figure, or would a fresh group of 20 tasters tomorrow give a very different rate?

=== step === concept
::prose-only the three terms applied to the cover's own number, 0.25
## An estimate, an estimator, and the parameter they all describe

Before scoring any rules, separate the unknown target Devi wants to learn from the recipe she follows and the single number she gets today.

First is the fixed target behind the data: the share of tasters who would buy a loaf if Devi could offer samples to every customer she will ever see. In statistics, that unknown value is the parameter. Nobody observes it directly in a real bakery, so to test competing rules in R, we fix Devi's true buy rate at 0.30. You will score each rule by how close its answers land to 0.30 and how much they move from sample to sample.

Next is the general recipe you apply to whatever data come in: count how many sampled tasters bought a loaf, then divide by the sample size. Written as x over n and called phat, pronounced "p hat", that rule is an estimator. It stays the same recipe whether Devi checks 20 tasters today or a new batch tomorrow.

Finally, plug today's 20 tasters into that recipe and you get 5 over 20, or 0.25. That single number calculated from one sample is an estimate. Draw a different group of 20 tasters tomorrow and the estimate can shift, while both the estimator and the true parameter stay fixed.

=== step === concept
## A second way to estimate the same rate

Different estimators can read the same sample in different ways. A second rule acts as if you already saw one buyer and one non-buyer, then adds your sample counts to give x plus 1 over n plus 2. That formula is Laplace's rule of succession. Pretending you started with an even split of one buyer and one non-buyer pulls the estimate slightly toward 0.5, and that pull shrinks as the sample grows.

Run both rules on a simulated batch of Devi's 20 tasters. Here `rbinom(20, 1, 0.30)` generates 20 independent 0s and 1s, each equal to 1 with probability 0.30, to stand in for one day at her true buy rate; notice how `phat` and `laplace_today` disagree on the exact same 5 buyers.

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

With `x` equal to 5 buyers out of 20, `phat` comes out to 5 over 20, or 0.25, while `laplace_today` returns 0.2727. Both estimates came from the same 20 tasters, and neither rule is wrong. Telling which estimator performs better takes more than one day's sample, because either rule can land closer to 0.30 by luck on a single batch.

=== step === concept
## Scoring both estimators by simulating 2000 days

To judge both rules fairly, repeat Devi's 20-taster day many times, apply each rule on every repeat, and look at how the estimates behave across the whole run.

Start with two separate questions about those repeated estimates. First, does the rule hit the true parameter of 0.30 on average? That gap between the rule's average estimate and 0.30 is its bias; zero bias means the rule lands on target on average even when single days miss. Second, how widely do the estimates bounce from day to day? That day-to-day spread is variance, so a low-variance rule gives steady answers even if they sit slightly off target. Mean squared error, MSE, combines aim and spread into one score for total error: it is the average squared distance from the true rate, which equals bias squared plus variance.

Simulate Devi's 20-taster day 2000 times below so `sims2000` holds 2000 batches of 20 tasters at the true rate of 0.30. Then `x_sims` counts the buyers per day so `phat_sims` and `laplace_sims` store 2000 estimates apiece, letting you compare bias, variance, and MSE side by side.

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

Across those 2000 days, phat is nearly unbiased: its average estimate sits just 0.0026 above 0.30, with a variance of 0.0100. The Laplace rule carries a larger bias of 0.0205, because pulling every estimate toward 0.5 pushes the average upward when the true rate sits below 0.5. Yet that same pull reins in extreme days toward the middle, dropping its variance to 0.0083.

Combining bias squared and variance gives an MSE of 0.0100 for phat and 0.0087 for the Laplace rule. On total error, the biased rule wins: its small bias squared adds far less to MSE than its lower variance saves.

=== step === widget
## The bias-variance trade-off, as a dartboard

Picture that trade-off on a dartboard, where each dart is one simulated day's estimate. Bias is how far the cluster sits from the bullseye on average, and variance is how widely the darts scatter around their own center. The plot below starts at the Laplace rule's bias of 0.0205 and variance of 0.0083, and lets you drag either slider to watch bias squared, variance, and MSE update together.

::widget bias-variance-target {"bias":0.0205,"variance":0.0083}

Push bias down to 0 and the darts center on the bullseye, yet MSE still climbs if the spread grows. A tight cluster slightly off center beats a centered cluster that scatters widely, which is why the Laplace rule beat phat in the simulation.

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

In a real bakery, Devi only sees today's single sample, not 2000 simulated days, so she cannot measure phat's spread by simulating. She still wants to know how much phat would bounce around if she repeated today's 20-taster test day after day. Across repeated samples, the standard deviation of an estimator's sampling distribution is its true standard error.

The catch is that the formula for phat's true standard error uses the unknown true buy rate, p: the square root of p times 1 minus p, divided by n. Because Devi does not know p, she substitutes today's phat into that same formula to get her estimated standard error: the square root of phat times 1 minus phat, divided by n.

Compare both numbers on today's sample: `se_estimated` plugs in phat of 0.25 at n equal to 20, while `se_true` uses the simulation's true rate of 0.30.

```r
# Compare the estimated standard error (built from phat) against the true standard error (built from the true rate)
se_estimated <- sqrt(phat * (1 - phat) / 20)
se_true <- sqrt(true_p * (1 - true_p) / 20)
round(se_estimated, 4)
#> [1] 0.0968
round(se_true, 4)
#> [1] 0.1025
```

Today's `se_estimated` comes out to 0.0968, sitting close to `se_true` at 0.1025. They do not match exactly because replacing 0.30 with a single-day estimate of 0.25 shifts the result slightly.

In practice, when you report a standard error from one sample, you are reporting that plug-in estimate in place of the true spread you cannot compute directly.

=== step === concept
::prose-only algebra beside the numbers already simulated two steps back
## Where the square root of n comes from

Why does the standard error formula divide by the square root of n instead of n itself? Start with a single taster: an independent 0-or-1 draw with buy probability p has variance p times 1 minus p, so at Devi's true rate of 0.30, each taster's variance is 0.30 times 0.70, or 0.21.

Because the tasters are independent, adding n of them adds their variances, giving the total count of buyers a variance of n times 0.21. To form phat, you divide that sum by n. Since variance measures average squared deviations from the mean, dividing every outcome by n scales the variance down by n squared rather than by n. Dividing the sum's variance, n times 0.21, by n squared cancels one n and leaves 0.21 over n. Taking the square root turns that variance into a standard deviation, putting n under a square root in the true standard error.

Check that formula against the 2000 simulated days. At n equal to 20, 0.21 divided by 20 gives 0.0105, matching the simulated variance of 0.0100 for phat closely.

=== step === concept
## Why a bigger sample narrows the standard error at a decelerating rate

To see how slowly that square root shrinks the error as Devi collects more tasters, plug four sample sizes into the 0.21 over n formula, multiplying n by 4 at each step, and check the ratio between consecutive standard errors.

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

As n quadruples from 20 to 80 to 320 to 1280, the standard error drops by half each time: 0.1025, 0.0512, 0.0256, and 0.0128, with an exact ratio of 2 at every step. Quadrupling n divides the variance 0.21 over n by 4, and taking the square root cuts the standard error in half rather than to a quarter.

Because precision grows with the square root of n, cutting Devi's standard error in half always takes four times as many tasters. Going from 0.1025 down to 0.0512 means jumping from 20 tasters to 80, while cutting it in half again from 0.0256 to 0.0128 means jumping from 320 to 1280.

=== step === widget
## Watching precision tighten as n grows

That square-root-of-n pace is not specific to buy rates. It also governs how tightly a regression line estimates the average outcome at a given x value.

The interactive plot below switches from Devi's bakery to built-in regression data so you can watch the same rule work on a line instead of a proportion. Slide n up and down and watch two shaded bands: the confidence band tracks uncertainty in where the average line sits, and the prediction band tracks where a single new observation could fall.

::widget regression-intervals {}

As n grows, the confidence band around the fitted mean narrows at that square-root-of-n pace, while the prediction band barely moves. More observations pin down where the average line sits, yet they cannot shrink the natural scatter of individual points around that line.

=== step === quiz
## Practice: naming the estimate, the estimator and the parameter

Today's 20 tasters gave two different numbers: 0.25 from phat and 0.2727 from the Laplace rule. Which statement correctly names what those two numbers are?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Both are estimates. Each came from applying a different rule, a different estimator, to the exact same sample, so they differ because the rules differ, not because the parameter changed. ::ok Right. The parameter is Devi's true rate of 0.30, which never changed. phat and the Laplace rule are two different estimators, so they produce two different estimates from the same 20 tasters.
- 0.2727 must be the parameter, since it sits closer to the true rate Devi fixed for this simulation. ::no
- Only one of them can be valid, since Devi's buy rate is a single quantity and a quantity can only have one estimate. ::no Neither of those holds. The parameter is Devi's single true rate, and a number calculated from a sample never becomes the parameter, no matter how close it lands. A single parameter can also have more than one valid estimate: phat and the Laplace rule are both valid estimators, so getting two different numbers from the same sample is completely normal.

=== step === tryit
## Your turn: how far a bigger sample shrinks the standard error

Devi expects about 80 tasters next week, four times today's 20. Without knowing her true buy rate p, she keeps today's phat of 0.25 as her best stand-in.

Compute her estimated standard error at n = 80 using the square root of phat times 1 minus phat, divided by n.

```r
# phat = 0.25 is today's estimate, the best guess available for the unknown true rate.
# Compute the estimated standard error at n = 80 instead of 20.
# One line. Press Check when you have it.
```
::check {"regex": "(?:^|\\n)[^#\\n]*sqrt\\s*[(]\\s*phat\\s*[*]\\s*[(]\\s*1\\s*-\\s*phat\\s*[)]\\s*/\\s*80(?![0-9.])\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: 0.0484, half of 0.0968. Quadrupling the sample cuts the standard error in half.", "no": "Reuse the standard error formula with 80 as the sample size: sqrt(phat * (1 - phat) / 80)."}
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
- [R documentation for replicate()](https://search.r-project.org/R/refmans/base/html/replicate.html)

=== step === complete
## What today's two estimators showed

Comparing Devi's rules across repeated 20-taster days leaves four main points:

- phat is unbiased across repeated samples, averaging right around the true rate of 0.30, at the cost of higher day-to-day variance.
- The Laplace rule trades a small bias toward 0.5 for lower variance. That bias squared adds less to MSE than the lower variance saves, so it wins on total error.
- Always reporting 0.5 pushes shrinkage too far. Its zero variance cannot make up for a bias so large that squaring it alone makes its MSE far worse than either real rule.
- A standard error measures an estimator's spread across repeated samples, estimated in practice by plugging your single sample into the formula. It shrinks with the square root of n in the denominator, so quadrupling the sample size cuts it in half.
