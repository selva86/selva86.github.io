---
title: "Estimation and the Bootstrap Lesson 2: Maximum Likelihood Estimation"
catalog_blurb: "See where a maximum likelihood estimate comes from, not just the formula for it."
description: "See how maximum likelihood scores every candidate value of a parameter against real data, then find its peak by eye, by grid search, and by optimise()."
keywords: "maximum likelihood, likelihood function, log-likelihood, maximum likelihood estimation, MLE, optimise, grid search, dbinom, R"
post_type: "LESSON"
curriculum_id: "4.20.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "2"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Matching-Moments-to-Estimate-a-Parameter.html"
course_prev: "Bias-Variance-and-the-Cost-of-an-Estimator.html"
---

=== step === cover
## Maximum Likelihood Estimation

When you have data from a process with an unknown setting, maximum likelihood gives you a direct way to estimate that setting: pick the value that makes your observed data most probable.

Mia has a coin she suspects is weighted, and she wants to estimate how heavily. She flips it 40 times and gets 12 heads. That is 30% heads and 70% tails.

The coin has one unknown number behind those flips, the true probability that it lands heads, which statisticians call a parameter. Call it p. Mia cannot inspect p directly; all she has are these 40 flips and the 12 heads they produced.

Given 12 heads in 40 flips, which value of p best explains what Mia saw? You can work that out in three steps.

::widget process-flow {"steps":[{"title":"40 flips, 12 heads","sub":"the observed data Mia has in hand"},{"title":"Score every candidate value of p","sub":"how probable these flips are under each value"},{"title":"Keep the best-scoring value","sub":"that value is the maximum likelihood estimate"}]}

Start by putting numbers on that second step for a few candidate values of p on Mia's coin.

=== step === concept
## Scoring one candidate value against the data

Pick a candidate value for p and ask: if that value were true, how probable would Mia's actual data, 12 heads out of 40 flips, be?

R has a built-in function for this calculation. `dbinom(k, n, p)` returns the probability of getting exactly k successes in n independent trials, each with success probability p. For Mia's coin, k = 12 heads out of n = 40 flips.

Score three candidate values of p: 0.1, 0.3 and 0.6.

```r
# Score three candidate values of p against Mia's data: 12 heads in 40 flips
k <- 12
n <- 40
candidates <- c(0.1, 0.3, 0.6)
scores <- dbinom(k, n, candidates)
names(scores) <- candidates
round(scores, 6)
#>      0.1      0.3      0.6 
#> 0.000292 0.136574 0.000088 
```

If p were 0.1, getting 12 heads would have a probability of only 0.000292. If p were 0.6, that probability drops even further to 0.000088. At p = 0.3, the exact same outcome has probability 0.136574, hundreds of times higher than at 0.1 and well over a thousand times higher than at 0.6.

So 0.3 explains Mia's 40 flips far better than 0.1 or 0.6 does. When you hold the observed data fixed and evaluate `dbinom(12, 40, p)` at a candidate value of p, that score is called the **likelihood** of p. Likelihood measures how probable the observed data would be if that candidate were true, not how probable the candidate itself is. A score of 0.136574 at p = 0.3 tells you the chance of observing 12 heads if p were 0.3; it does not mean there is a 0.136574 probability that p equals 0.3.

=== step === widget
## Plotting the score across every value of p

Comparing three candidates showed that 0.3 beats 0.1 and 0.6 by a wide margin, and you do not have to stop at three. You can score candidate values of p across a whole range and inspect the full curve.

Away from the peak, `dbinom()` returns tiny probabilities that are hard to compare on a single axis, as you saw at p = 0.1 and p = 0.6. Taking the logarithm of the likelihood turns those tiny values into ordinary numbers that plot cleanly. Because a larger positive number always has a larger logarithm, taking the log preserves the exact ranking of all candidates and never changes which value of p scores highest. That transformed score is the **log-likelihood**.

This plot shows the log-likelihood across p from 0.02 to 0.60, shifted upward by a constant so the highest point sits at zero. Try switching between the point view and the line view; both trace the same curve.

::widget chart-plotter {"data":[{"x":0.02,"y":-23.075},{"x":0.0332,"y":-17.379},{"x":0.0464,"y":-13.75},{"x":0.0595,"y":-11.137},{"x":0.0727,"y":-9.132},{"x":0.0859,"y":-7.534},{"x":0.0991,"y":-6.228},{"x":0.1123,"y":-5.142},{"x":0.1255,"y":-4.229},{"x":0.1386,"y":-3.455},{"x":0.1518,"y":-2.797},{"x":0.165,"y":-2.236},{"x":0.1782,"y":-1.759},{"x":0.1914,"y":-1.356},{"x":0.2045,"y":-1.017},{"x":0.2177,"y":-0.735},{"x":0.2309,"y":-0.505},{"x":0.2441,"y":-0.323},{"x":0.2573,"y":-0.185},{"x":0.2705,"y":-0.087},{"x":0.2836,"y":-0.026},{"x":0.2968,"y":-0.001},{"x":0.31,"y":-0.009},{"x":0.3232,"y":-0.05},{"x":0.3364,"y":-0.121},{"x":0.3495,"y":-0.221},{"x":0.3627,"y":-0.35},{"x":0.3759,"y":-0.507},{"x":0.3891,"y":-0.691},{"x":0.4023,"y":-0.902},{"x":0.4155,"y":-1.14},{"x":0.4286,"y":-1.404},{"x":0.4418,"y":-1.694},{"x":0.455,"y":-2.01},{"x":0.4682,"y":-2.353},{"x":0.4814,"y":-2.722},{"x":0.4945,"y":-3.119},{"x":0.5077,"y":-3.543},{"x":0.5209,"y":-3.996},{"x":0.5341,"y":-4.477},{"x":0.5473,"y":-4.988},{"x":0.5605,"y":-5.53},{"x":0.5736,"y":-6.103},{"x":0.5868,"y":-6.71},{"x":0.6,"y":-7.351}],"geoms":["point","line"],"x":"p","y":"log_likelihood"}

The curve climbs from the left, reaches a single peak near p = 0.3, and drops off again on the right. Every candidate away from that peak, including 0.1 and 0.6, receives a lower log-likelihood than the values right around 0.3.

=== step === quiz
## Quick check: what a likelihood score means

`dbinom(12, 40, 0.3)` gave a score of 0.136574.

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- It is the probability that 0.3 is the true heads-probability of Mia's coin. ::no
- It is the probability of seeing the data Mia actually has, 12 heads in 40 flips, worked out as if p were 0.3. ::ok Right. A likelihood score tells you how probable the observed data would be under a given candidate parameter value, not how probable that parameter value is.
- It is one of several numbers that must add up to 1 as p ranges over every candidate value. ::no
- It is how many more heads Mia's coin would show at p = 0.3 than at p = 0.1 or p = 0.6. ::no A likelihood score is the probability of the observed data assuming a candidate value of p. It does not give the probability of p itself, and likelihoods across different values of p do not have to sum to 1: the three candidates you tested summed to just over 0.13.

=== step === concept
## Finding the peak numerically: grid search and optimise()

Reading a peak off a chart gets you close, but eyeballing "close to 0.3" does not pin down the number. In R, you can locate the peak numerically in two ways.

First, use a grid search: evaluate the log-likelihood at every value of p from 0.01 to 0.99 in steps of 0.0005 (nearly 2,000 candidates) and keep the one with the highest score.

```r
# Find the value of p that maximizes the log-likelihood: grid search, then optimise()
loglik <- function(p) k * log(p) + (n - k) * log(1 - p)

p_grid <- seq(0.01, 0.99, by = 0.0005)
p_hat_grid <- p_grid[which.max(loglik(p_grid))]
p_hat_grid
#> [1] 0.3

p_hat_opt <- optimise(loglik, c(0.001, 0.999), maximum = TRUE)$maximum
p_hat_opt
#> [1] 0.2999945
```

`loglik(p)` keeps the part of the log-likelihood that depends on p, leaving out the constant term that does not change with p and never shifts the peak. `which.max()` returns the index of the largest score in the grid, and `p_grid[...]` pulls out the value of p at that index. Because 0.3 falls on this grid, the grid search lands on 0.3.

The second method skips building a grid. `optimise()` searches continuously for the value of p that maximizes `loglik()`, evaluating candidates as it homes in on the top of the curve and stopping once its search interval is narrow enough. That is why it returns 0.2999945, within 0.0000055 of 0.3: a tiny numerical stopping gap, not a different peak.

The curve, the grid search, and optimise() all point to 0.3. The parameter value that maximizes the likelihood of the observed data is called the **maximum likelihood estimate**, or MLE.

=== step === concept
## Why the maximum likelihood estimate works out to k over n

Grid search and optimise() both converged on 0.3 by testing candidate values and keeping the best one. For this coin problem, you can skip searching altogether: write the log-likelihood as a function of p, use calculus to find where the curve stops climbing and starts falling, and solve for p directly.

Written for a general k heads in n flips instead of Mia's specific counts, the log-likelihood (without the constant term) is:

$$\ell(p) = k \log(p) + (n - k)\log(1 - p)$$

At the top of this smooth curve, the slope flattens out to zero. Differentiate with respect to p and set the derivative to zero:

$$\frac{d\ell}{dp} = \frac{k}{p} - \frac{n-k}{1-p} = 0$$

Multiply both sides by p(1 - p) to clear the fractions, and the kp terms cancel out:

$$k(1-p) = p(n-k) \quad\Rightarrow\quad k - kp = pn - pk \quad\Rightarrow\quad k = pn \quad\Rightarrow\quad \hat{p} = \frac{k}{n}$$

The maximum likelihood estimate of the heads-probability is simply the proportion of flips that landed heads. For Mia's coin, that is 12 divided by 40. An equation you can plug data into directly, without running a numerical search, is called a **closed form**.

```r
# Check the closed-form shortcut against the slower optimise() result from before
p_hat_formula <- k / n
round(c(formula = p_hat_formula, optimise = p_hat_opt), 4)
#> formula optimise 
#>     0.3      0.3 
```

Both round to 0.3 because they target the same peak on the same curve. The closed form simply finds that peak analytically instead of searching for it numerically.

=== step === widget
## Watching the curve as the sample grows

Every calculation so far used one sample: 40 flips and 12 heads. What happens to the log-likelihood curve if Mia flips more or fewer times while landing on the same 30% heads rate?

Use the slider to change the sample size while keeping the observed heads rate fixed at 30%. At 40 flips, the curve matches Mia's 12 heads in 40 flips; other settings show smaller or larger samples with that same proportion.

::widget likelihood-curve {"model": "bern", "n": 40}

Drag the slider from 10 flips up to 320 and compare the peak's location with the curve's width.

The peak stays fixed at 0.3 across every sample size, because the observed ratio of heads to flips is held at 30%, and the MLE equals that ratio.

The width of the curve changes sharply. At 10 flips, the curve is wide and flat: many nearby values of p score almost as well as 0.3 because 10 flips leave plenty of room for other rates. At 320 flips, the curve is steep and narrow: values even slightly away from 0.3 score much worse because 320 flips rule them out. You can read that tighter precision in the standard error of the estimate, which measures how much the estimate would typically vary across repeated samples of that size: it drops from about 0.1449 at 10 flips to about 0.0256 at 320 flips.

Holding the proportion at 0.3 leaves the estimate unchanged, while adding more flips narrows the curve to a tighter range of plausible values around 0.3.

=== step === quiz
## Quick check: does the estimate move, or just the curve?

A different coin is flipped 80 times and lands heads 24 times, the same 30% rate as Mia's 40-flip coin.

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Its maximum likelihood estimate is higher than 0.3, because 24 heads is a bigger number than Mia's 12. ::no
- Its maximum likelihood estimate is still 0.3, and its log-likelihood curve is sharper than Mia's, because 80 flips pin the rate down more tightly than 40 flips do. ::ok Right. The ratio sets the estimate: 24 over 80 is 0.3, the same as 12 over 40. At the same observed rate, a larger sample size does not move the peak, but it does make the curve sharper.
- Its maximum likelihood estimate is still 0.3, but its log-likelihood curve is flatter than Mia's, because more flips means more different ways the 24 heads could have come up. ::no
- Its maximum likelihood estimate is lower than 0.3, because more flips give the coin more chances to miss the rate by accident. ::no The estimate depends only on the ratio of heads to flips, 24 over 80 here, which is 0.3. For the peak's location, raw counts like 24 and 12, or 80 and 40, matter only through that ratio; for the curve's width, more flips at the same rate make the peak sharper and rule out nearby values more strongly.

=== step === tryit
## Your turn: a new coin, a new estimate

A second coin is flipped 50 times and lands heads 9 times. Compute its maximum likelihood estimate in `p_hat2_formula` using the closed-form formula, then compare it with optimise() on the same data.

```r
# A second coin: 9 heads in 50 flips
k2 <- 9
n2 <- 50
loglik2 <- function(p) k2 * log(p) + (n2 - k2) * log(1 - p)

# Store the one-line closed-form estimate in p_hat2_formula (heads divided by flips)


# optimise() is already here, to check your answer against
p_hat2_opt <- optimise(loglik2, c(0.001, 0.999), maximum = TRUE)$maximum
p_hat2_opt
#> [1] 0.1800051
```
::check {"regex": "(?:^|\\n)[^#\\n]*p_hat2_formula\\s*<-\\s*k2\\s*/\\s*n2(?:\\s*(?:#.*)?$|(?:\\s*[,;\\n]))", "gate": true, "difficulty": "intermediate", "ok": "Right: dividing heads by flips gives 0.18 directly, matching the numerical search from optimise() on the same data.", "no": "Use the closed-form formula for a heads-probability, heads divided by flips. Write p_hat2_formula <- k2 / n2."}
::solution
```r
# Fill in the closed form, then check it against optimise()
p_hat2_formula <- k2 / n2
p_hat2_opt <- optimise(loglik2, c(0.001, 0.999), maximum = TRUE)$maximum
round(c(formula = p_hat2_formula, optimise = p_hat2_opt), 4)
#> formula optimise 
#>    0.18    0.18 
```

Both methods give 0.18. The closed form finds the peak in a single division, and optimise() lands on the same peak numerically.

=== step === concept
::prose-only the sources are text, not a visual
## References

- Fisher, R. A. (1922). "On the Mathematical Foundations of Theoretical Statistics." *Philosophical Transactions of the Royal Society A*, 222, 309-368. The original paper naming and developing the method of maximum likelihood.
- Casella, G. and Berger, R. L. *Statistical Inference* (2nd ed., Duxbury/Cengage). The chapter on point estimation, covering the likelihood function and its maximum.
- [Wasserman, L., *All of Statistics* (Springer, 2004), the chapter on point estimation and the maximum likelihood estimator](https://doi.org/10.1007/978-0-387-21736-9)
- Pawitan, Y. (2001). *In All Likelihood: Statistical Modelling and Inference Using Likelihood*. Oxford University Press. Treats the likelihood function itself as the primary object of statistical inference.
- [Wikipedia, "Likelihood function"](https://en.wikipedia.org/wiki/Likelihood_function), the general definition of the likelihood and its role in maximum likelihood estimation.
- [R Core Team, documentation for `optimise()` (stats package)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html), the one-dimensional optimiser used to find the maximum without a grid.

=== step === complete
## What you can do with any likelihood curve now

Mia's coin gave an estimate of 0.3, and the second coin, with 9 heads in 50 flips, gave 0.18. Both came from the same principle: score candidate parameter values by how probable they make the observed data, and pick the value with the highest score.

Reading the log-likelihood curve by eye got you close to that peak, and three methods pinned it down. A grid search scored candidates along a fine grid and kept the best one. optimise() searched for the same peak directly without building a grid. For a heads-probability, calculus gave a closed-form shortcut, k divided by n, that lands on the same peak without running any search at all.

Next, you will estimate a parameter a different way, by matching the sample's mean to a distribution's mean instead of maximizing a likelihood, and compare what that shortcut gets right with what maximum likelihood still does better.
