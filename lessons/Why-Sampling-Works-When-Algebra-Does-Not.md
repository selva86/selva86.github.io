---
title: "Bayesian Data Analysis Lesson 2: MCMC and Hamiltonian Monte Carlo"
slug: "Why-Sampling-Works-When-Algebra-Does-Not"
description: "Build a base-R random-walk Metropolis sampler for a non-conjugate posterior, diagnose mixing with R-hat and ESS, and see why Hamiltonian Monte Carlo scales."
post_type: "LESSON"
curriculum_id: "4.110.2"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "2"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Updating-a-Belief-with-One-Dataset"
course_next: "Your-First-Bayesian-Regression"
catalog_blurb: "Sample non-conjugate posteriors with Metropolis, diagnose chains, and understand HMC."
target_minutes: "13"
---

=== step === cover
## MCMC and Hamiltonian Monte Carlo

<img src="www/lesson-scenes/Why-Sampling-Works-When-Algebra-Does-Not.webp" alt="Vintage brass pocket watch with a narrow green target zone at the top mark, a coiled balance spring inside a small lower cutout, and an amber timing hand swung far clockwise past zero" class="lesson-scene-img">

Watchmaker Elena has just serviced a vintage mechanical pocket watch. Most clean tune-ups settle near zero seconds of daily drift, though occasionally a magnetized balance spring throws one noticeably off mark.

Her morning test averages about 5 seconds fast per day across 8 readings. Swapping a tidy bell-shaped normal prior for one that allows rare big jumps stalls Bayes' rule: the bottom number scaling the posterior to area 1 has no neat algebra answer.

How can you still get an honest estimate and credible interval from a posterior curve when algebra cannot finish the denominator?

=== step === concept
## A Prior That Allows Rare Big Jumps

Before seeing today's readings, Elena compares two priors centered at 0 seconds per day, both with scale 1. A standard normal curve expects almost every watch within 2 or 3 seconds of zero. A **Cauchy prior** keeps a similar bell shape near zero, yet its tails fade much more slowly so rare big shifts stay plausible.

In R, `dcauchy()` works just like `dnorm()`: pass a value, a center (`location`), and a spread (`scale`), and it returns the curve's height. Use `signif()` to keep scientific-notation numbers compact when checking the density at 5 seconds fast.

```r
# Compare Normal(0, 1) and Cauchy(0, 1) heights at 0 and +5 sec/day
norm_0 <- dnorm(0, mean = 0, sd = 1)
cauc_0 <- dcauchy(0, location = 0, scale = 1)
norm_5 <- dnorm(5, mean = 0, sd = 1)
cauc_5 <- dcauchy(5, location = 0, scale = 1)

round(c(norm_0 = norm_0, cauc_0 = cauc_0), 3)
#> norm_0 cauc_0 
#>  0.399  0.318
c(norm_5 = signif(norm_5, 3), cauc_5 = round(cauc_5, 5), ratio = round(cauc_5 / norm_5))
#>    norm_5    cauc_5     ratio 
#> 1.490e-06 1.224e-02 8.235e+03
```

Right at zero, both curves sit at roughly the same height (`0.399` vs `0.318`). Out at 5 seconds fast, the Cauchy prior is `8,235` times taller (`0.01224` vs `0.00000149`, using unrounded values). A normal prior treats a magnetized spring as nearly impossible, while a Cauchy prior stays open to the evidence.

=== step === concept
## Elena's Data and the Normal-Prior Baseline

Elena records 8 timing-bench readings (`y`, seconds fast per day), where prior calibration puts bench measurement noise at `sigma = 2` and a baseline `Normal(0, 1)` prior sets spread `tau = 1`.

Under a normal prior, the posterior mean is a weighted average using **precision** (`1 / variance`), so tighter curves pull harder.

With 8 readings at noise `sigma = 2`, data precision is `8 / 4 = 2`, while prior precision is `1 / 1 = 1` (centered at `0`), a 2-to-1 weighting that pulls the mean one-third toward zero.

```r
# Compute data precision, prior precision, and the Normal(0, 1) posterior mean
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
sigma <- 2
tau <- 1

prec_data <- length(y) / sigma^2
prec_prior <- 1 / tau^2
norm_post_mean <- (sum(y) / sigma^2) / (prec_data + prec_prior)
round(c(data_prec = prec_data, prior_prec = prec_prior, data_mean = mean(y), data_sd = sd(y), normal_prior_mean = norm_post_mean), 2)
#>         data_prec        prior_prec         data_mean           data_sd 
#>              2.00              1.00              5.00              1.89 
#> normal_prior_mean 
#>              3.33
```

The 8 readings average `5.00` sec/day with sample standard deviation `1.89`, right in line with `sigma = 2`. Because the normal prior gets one-third of the total precision (`1` out of `3`), it pulls the estimate down to `3.33` sec/day, a drop of `1.67` seconds.

=== step === concept
## Seeing the Non-Conjugate Posterior

<img src="www/lesson-diagrams/Why-Sampling-Works-When-Algebra-Does-Not/prior-and-posterior.svg" alt="Two-panel chart comparing Normal(0,1) and Cauchy(0,1) priors on the left and the resulting posteriors after 8 readings averaging 5.0 seconds per day on the right, showing the Normal prior drags the mean down to 3.33 while the Cauchy prior stays near 4.80" class="lesson-diagram">

On the left panel, both `Normal(0, 1)` and `Cauchy(0, 1)` priors sit near zero before any readings arrive, yet the Cauchy curve stays over `8,200` times taller out at `+5` seconds fast.

On the right panel, combining Elena's 8 readings (mean `5.00`, `sigma = 2`) with each prior yields two very different posteriors. The normal prior drags the mean down to `3.33`, while the Cauchy-prior posterior stays near `4.80` sec/day.

With a Cauchy prior, the integral scaling that curve to area 1 has no closed-form formula, so we will estimate `4.80` by sampling.

=== step === quiz
## Quick Check: Why Switch Priors?

Why does Elena choose a Cauchy prior instead of a normal prior centered at 0?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A Cauchy prior keeps its peak at 0 for typical clean watches while its heavier tails allow rare large shifts like a magnetized spring.", "no":"Look at the two curves at +5 seconds per day: both peak at 0, so the key difference is how slowly the Cauchy tails drop off."}
- Because the Cauchy prior always gives a neat closed-form posterior mean.
- Because it stays centered at 0 while staying open to rare large drifts.
- Because it ignores the 8 bench readings and locks the estimate at 5.00.
::hint At 0 sec/day both priors sit close (0.399 vs 0.318), while at +5 sec/day Cauchy is 0.01224 vs 0.00000149 for Normal.

=== step === concept
## The Bottom Number Cancels Out

::prose-only concrete two-number cancellation arithmetic and the ratio equation carry this idea directly

With the Cauchy prior chosen, we now have to sidestep the stalled bottom number in Bayes' rule. Let $\theta$ represent Elena's unknown daily watch drift in seconds fast per day.

Try two concrete numbers first. Suppose at drift `4` sec/day, `prior * likelihood` equals `0.008`, and at drift `5` sec/day it equals `0.016`.

If total area is `0.02`, the posterior ratio is $(0.016 / 0.02) / (0.008 / 0.02) = 2$. If total area is `0.0005`, the ratio is still $(0.016 / 0.0005) / (0.008 / 0.0005) = 2$.

Call the top part (`prior * likelihood`) the **unnormalized score**, written $\tilde{p}(\theta)$, and call the unknown bottom area the **normalizing constant**, written $Z$.

$$\frac{p(\theta_{\text{new}} \mid y)}{p(\theta_{\text{curr}} \mid y)} = \frac{\tilde{p}(\theta_{\text{new}}) / Z}{\tilde{p}(\theta_{\text{curr}}) / Z} = \frac{\tilde{p}(\theta_{\text{new}})}{\tilde{p}(\theta_{\text{curr}})}$$

Because $Z$ is the exact same constant for every candidate value of $\theta$, it cancels whenever we compare two candidates by division. Any sampler that only asks "how many times taller is the new spot than where I stand?" never needs to calculate $Z$.

=== step === quiz
## Quick Check: What Cancels in a Ratio?

Fill in the two blanks to state why we can bypass the stalled integral.

::fill-blank {"gate":true, "prompt":"When you divide two candidate posterior heights, the unknown ___ cancels out, leaving only the ratio of ___ scores.", "blanks":["normalizing constant","unnormalized"], "bank":["normalizing constant","unnormalized","sample mean","step size"], "ok":"Exactly right. The normalizing constant Z multiplies both candidates equally, so only their unnormalized prior-times-likelihood scores remain.", "no":"Think about the fraction (p_tilde_new / Z) divided by (p_tilde_curr / Z): which term disappears, and what stays?"}
::hint One blank names the bottom area Z; the other names prior times likelihood before dividing by Z.

=== step === concept
## Why We Work on the Log Scale

Now that only the ratio of two unnormalized scores matters, we need a way to compute those scores safely in R. Even with 8 readings, raw probabilities get tiny fast. Multiplying dozens of small bell-curve heights together can shrink past the smallest positive number a computer stores, rounding down to `0` so a ratio becomes `0 / 0`.

To see that risk in R, repeat Elena's 8 readings 20 times with `rep()` (160 readings total) and compare `prod(dnorm(...))` against `sum(dnorm(..., log = TRUE))`. Setting `log = TRUE` returns log-densities, turning fragile products into safe sums.

```r
# Compare raw density products vs summed log-densities on 160 readings
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
y_many <- rep(y, 20)

prod(dnorm(y_many, mean = 5, sd = 2))
#> [1] 5.630503e-140
round(prod(dnorm(y_many, mean = 5, sd = 2)), 3)
#> [1] 0
round(sum(dnorm(y_many, mean = 5, sd = 2, log = TRUE)), 2)
#> [1] -320.63
```

The raw product shrinks to `5.63e-140` and rounds to `0` at three decimal places; a few hundred more readings turn it into literal `0`. On the log scale, `-320.63` stays an ordinary number, and dividing turns into simple subtraction: $\log(a / b) = \log(a) - \log(b)$.

=== step === concept
## Writing Elena's Log-Posterior in R

Now wrap Elena's prior and likelihood into one reusable R function using `function(theta)`. It adds the Cauchy log-prior to the summed normal log-likelihoods across all 8 readings, with no `Z` anywhere inside. Use `exp()` to convert a log difference back into a plain ratio.

```r
# Define the unnormalized log-posterior and compare drifts 4 and 5
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(theta) {
  dcauchy(theta, 0, 1, log = TRUE) + sum(dnorm(y, theta, 2, log = TRUE))
}

lp_4 <- log_post(4)
lp_5 <- log_post(5)
round(c(log_p4 = lp_4, log_p5 = lp_5, diff = lp_5 - lp_4, ratio = exp(lp_5 - lp_4)), 3)
#>  log_p4  log_p5    diff   ratio 
#> -21.010 -20.435   0.575   1.777
```

Drift `5` scores `-20.435` while drift `4` scores `-21.010`. Their difference is `0.575`, and `exp(0.575)` equals `1.777`, so drift `5` has about `1.78` times the posterior density of drift `4`. Both scores miss the exact same `log(Z)`, which drops right out when we subtract.

=== step === quiz
## Predict the Log Difference

Suppose a proposed drift has **twice** the posterior height of your current drift. What does this expression return?

::predict {"correct":1, "gate":true, "code":"log_post(prop) - log_post(curr)", "ok":"Right. A ratio of 2 becomes log(2), which is positive (about 0.693) because log_post(prop) is higher than log_post(curr).", "no":"Remember log(a / b) = log(a) - log(b). When a is larger than b, the ratio exceeds 1, so its natural log is positive."}
- A positive number (about 0.69)
- Exactly 0
- A negative number (about -0.69)
::hint Substitute a / b = 2 into log(a) - log(b) = log(2).

=== step === concept
## The Three-Line Metropolis Rule

With a safe log-density difference, we can draw a posterior chain. Picture a hiker on a foggy ridge checking only the height (`log_post`) underfoot.

<img src="www/lesson-diagrams/Why-Sampling-Works-When-Algebra-Does-Not/metropolis-rule.webp" alt="Curved tan ridge with a small brass pocket-watch bezel marker at the peak, a solid green arrow climbing uphill from a lower circular marker, a dashed amber arrow stepping downhill, and a small amber loop turning back onto the peak" data-caption="Uphill moves always step higher, while downhill moves pass only by chance and rejections repeat the current peak draw." class="lesson-intuition-img">

If spot A is twice as tall as spot B: from B always step to A, and from A accept B half the time (staying half the time), spending twice as many draws at A. The **random-walk Metropolis algorithm** repeats three lines:

1. **Propose** a nearby candidate: `prop <- rnorm(1, curr, step)`.
2. **Compare** log heights: `log_r <- log_post(prop) - log_post(curr)`.
3. **Accept or stay:** Move if `log_r >= 0`. Else draw `u` with `runif(1)` (between 0 and 1), move if `log(u) < log_r`, or **repeat the current value**.

Because `u` sits in `(0, 1)`, `log(u)` is always negative, so `log(u) < log_r` automatically accepts every uphill move (`log_r >= 0`).

Downhill, it equals `u < exp(log_r)`: a spot half as tall passes 50% of the time. Repeating rejected draws keeps tall peaks properly weighted.

=== step === quiz
## Put the Metropolis Step in Order

Drag these four actions into the exact sequence performed on each iteration of random-walk Metropolis.

::reorder {"gate":true, "prompt":"Order the steps inside one Metropolis iteration:", "ok":"Spot on. Propose locally, subtract log-posteriors, compare log(runif(1)) to the difference, then either move or record the current spot again.", "no":"Start by picking a candidate value near the current draw, and end by storing either the new value or the repeated current value."}
- Propose a nearby candidate centered at the current value.
- Compute the difference log_post(prop) - log_post(curr).
- Draw u from runif(1) and test whether log(u) is less than that difference.
- Move to prop if accepted, or record the current value again if rejected.
::hint You need a candidate before you can score it, and a score difference before you can roll the random acceptance check.

=== step === concept
## Running Your First Metropolis Chain

Now let's run 6,000 **MCMC (Markov chain Monte Carlo)** steps on Elena's 8 readings. *Markov chain* means each draw depends only on the previous draw, and *Monte Carlo* means estimating by random sampling.

Calling `set.seed(42)` locks the random draws, and `numeric(6000)` fills 6,000 slots with zeros so the chain starts at `0` with step size `1.5`.

In the last line, `chain[-1] != chain[-6000]` pairs each draw with the one before it (draw 2 vs draw 1, draw 3 vs draw 2, and so on), and `mean()` computes the *proportion* of `TRUE` values. Because continuous proposals virtually never land on the exact previous value by chance, that proportion gives the acceptance rate.

```r
# Run a 6,000-step random-walk Metropolis chain for Elena's watch drift
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(th) dcauchy(th, 0, 1, log = TRUE) + sum(dnorm(y, th, 2, log = TRUE))

set.seed(42)
chain <- numeric(6000)
for (i in 2:6000) {
  prop <- rnorm(1, chain[i - 1], 1.5)
  accept <- log(runif(1)) < log_post(prop) - log_post(chain[i - 1])
  chain[i] <- if (accept) prop else chain[i - 1]
}
round(chain[1:10], 2)
#>  [1] 0.00 2.06 3.49 4.44 5.25 5.25 5.25 5.15 5.15 5.15
round(mean(chain[-1] != chain[-6000]), 3)
#> [1] 0.483
```

Starting at `0.00`, the chain climbs through `2.06`, `3.49`, and `4.44` into the `5.25` neighborhood in just 4 steps. Rejected proposals hold `5.25` for three draws in a row (one arrival plus two rejected repeats), then `5.15` for three draws in a row (two rejected repeats). Overall, `48.3%` of proposals are accepted.

=== step === tryit
## Your Turn: Score and Test One Proposal

Complete the two blanks to compute the log-posterior difference `log_r` between `prop` and `curr`, then store `TRUE` or `FALSE` in `accepted` using `log(runif(1))`.

```r
# Score one proposed watch drift and test whether Metropolis accepts it
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(theta) {
  dcauchy(theta, 0, 1, log = TRUE) + sum(dnorm(y, theta, 2, log = TRUE))
}

set.seed(7)
curr <- 4.2
prop <- 4.9
log_r <- ____
accepted <- ____
accepted
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(log_r|accepted|u)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:accepted[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blog_r\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*log_r[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*log_r[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*accepted[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)]\\s*[)]\\s*<=?\\s*(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))|(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))\\s*>=?\\s*(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)]\\s*[)]))\\s*[)]|(?:(?:(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)]\\s*[)]\\s*<=?\\s*(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))|(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))\\s*>=?\\s*(?:base::)?log[ \\t]*[(]\\s*(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)]\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)])\\s*[)]|(?:(?:stats::)?runif[ \\t]*[(]\\s*(?:n\\s*=\\s*)?(?:1|1L)\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)accepted[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?log[ \\t]*[(]\\s*\\2\\s*[)]\\s*<=?\\s*(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))|(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))\\s*>=?\\s*(?:base::)?log[ \\t]*[(]\\s*\\2\\s*[)]))\\s*[)]|(?:(?:(?:base::)?log[ \\t]*[(]\\s*\\2\\s*[)]\\s*<=?\\s*(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))|(?:(?:[(]\\s*(?:log_r)\\s*[)]|(?:log_r))|(?:[(]\\s*(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])\\s*[)]|(?:log_post[ \\t]*[(]\\s*prop\\s*[)]\\s*-\\s*log_post[ \\t]*[(]\\s*curr\\s*[)])))\\s*>=?\\s*(?:base::)?log[ \\t]*[(]\\s*\\2\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Nice work! Moving from 4.2 to 4.9 raises the log-posterior by 0.336, so log(runif(1)) is automatically below log_r and accepted is TRUE.", "no":"Check both lines carefully: subtract curr from prop on the log scale, and compare log(runif(1)) against log_r."}
::hint Subtract `log_post(curr)` from `log_post(prop)` so positive values mean the proposal climbed higher.
::hint For `accepted`, compare `log(runif(1))` with `log_r` so higher proposals are always accepted and lower ones sometimes pass.
::solution
```r
# Score one proposed watch drift and test whether Metropolis accepts it
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(theta) {
  dcauchy(theta, 0, 1, log = TRUE) + sum(dnorm(y, theta, 2, log = TRUE))
}

set.seed(7)
curr <- 4.2
prop <- 4.9
log_r <- log_post(prop) - log_post(curr)
accepted <- log(runif(1)) < log_r
accepted
```

=== step === concept
## Dropping Burn-In to Summarize the Chain

Because Elena started at `0`, the earliest draws only reflect that starting guess climbing uphill. Practitioners drop this initial warm-up segment, called **burn-in**. Even though our chain reached the `5` neighborhood in just 4 steps, removing the first `1,000` draws with `chain[-(1:1000)]` acts as a generous warm-up safety margin, leaving `5,000` draws.

Use `quantile()` to pull the 2.5% and 97.5% cutoffs directly from those 5,000 draws, giving our 95% credible interval.

```r
# Drop 1,000 burn-in draws and summarize the posterior chain
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(th) dcauchy(th, 0, 1, log = TRUE) + sum(dnorm(y, th, 2, log = TRUE))

set.seed(42)
chain <- numeric(6000)
for (i in 2:6000) {
  prop <- rnorm(1, chain[i - 1], 1.5)
  accept <- log(runif(1)) < log_post(prop) - log_post(chain[i - 1])
  chain[i] <- if (accept) prop else chain[i - 1]
}
draws <- chain[-(1:1000)]
round(c(mean = mean(draws), sd = sd(draws), quantile(draws, c(0.025, 0.975))), 2)
#>  mean    sd  2.5% 97.5% 
#>  4.81  0.71  3.41  6.17
```

After dropping burn-in, the chain estimates a daily drift mean of `4.81` seconds fast (`sd = 0.71`), with a 95% credible interval from `3.41` to `6.17` seconds per day. That confirms the magnetized pocket watch is genuinely running fast.

=== step === tryit
## Your Turn: Drop Burn-In and Summarize

Remove the first 1,000 burn-in draws from `chain` into `draws`, then compute the 95% credible interval (`0.025` and `0.975`) with `quantile()` and store it in `ci`.

```r
# Drop 1,000 warm-up draws and compute the 95% credible interval
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(theta) {
  dcauchy(theta, 0, 1, log = TRUE) + sum(dnorm(y, theta, 2, log = TRUE))
}

set.seed(42)
chain <- numeric(6000)
chain[1] <- 0
for (i in 2:6000) {
  prop <- rnorm(1, chain[i - 1], 1.5)
  chain[i] <- if (log(runif(1)) < log_post(prop) - log_post(chain[i - 1])) prop else chain[i - 1]
}

draws <- ____
ci <- ____
round(c(mean = mean(draws), low = unname(ci[1]), high = unname(ci[2])), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(draws|ci)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:ci[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdraws\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*draws[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*draws[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:chain[ \\t]*\\x5B\\s*(?:-\\s*(?:[(]\\s*1(?:L)?\\s*:\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|c[ \\t]*[(]\\s*1(?:L)?\\s*:\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|1(?:L)?\\s*:\\s*-\\s*(?:1000|1000L|1e3|1e[+]3|1e03)|(?:seq[ \\t]*[(]\\s*(?:from\\s*=\\s*)?1(?:L)?\\s*,\\s*(?:to\\s*=\\s*)?(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|seq_len[ \\t]*[(]\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]))|(?:1001|1001L)\\s*:\\s*(?:(?:6000|6000L|6e3|6e[+]3|6e03)|(?:base::)?length[ \\t]*[(]\\s*chain\\s*[)])|seq[ \\t]*[(]\\s*(?:from\\s*=\\s*)?(?:1001|1001L)\\s*,\\s*(?:to\\s*=\\s*)?(?:(?:6000|6000L|6e3|6e[+]3|6e03)|(?:base::)?length[ \\t]*[(]\\s*chain\\s*[)])\\s*[)])\\s*\\x5D|(?:utils::)?tail[ \\t]*[(]\\s*(?:x\\s*=\\s*)?chain\\s*,\\s*(?:n\\s*=\\s*)?(?:(?:5000|5000L|5e3|5e[+]3|5e03)|-\\s*(?:1000|1000L|1e3|1e[+]3|1e03))\\s*[)]))\\s*[)]|(?:(?:chain[ \\t]*\\x5B\\s*(?:-\\s*(?:[(]\\s*1(?:L)?\\s*:\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|c[ \\t]*[(]\\s*1(?:L)?\\s*:\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|1(?:L)?\\s*:\\s*-\\s*(?:1000|1000L|1e3|1e[+]3|1e03)|(?:seq[ \\t]*[(]\\s*(?:from\\s*=\\s*)?1(?:L)?\\s*,\\s*(?:to\\s*=\\s*)?(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]|seq_len[ \\t]*[(]\\s*(?:1000|1000L|1e3|1e[+]3|1e03)\\s*[)]))|(?:1001|1001L)\\s*:\\s*(?:(?:6000|6000L|6e3|6e[+]3|6e03)|(?:base::)?length[ \\t]*[(]\\s*chain\\s*[)])|seq[ \\t]*[(]\\s*(?:from\\s*=\\s*)?(?:1001|1001L)\\s*,\\s*(?:to\\s*=\\s*)?(?:(?:6000|6000L|6e3|6e[+]3|6e03)|(?:base::)?length[ \\t]*[(]\\s*chain\\s*[)])\\s*[)])\\s*\\x5D|(?:utils::)?tail[ \\t]*[(]\\s*(?:x\\s*=\\s*)?chain\\s*,\\s*(?:n\\s*=\\s*)?(?:(?:5000|5000L|5e3|5e[+]3|5e03)|-\\s*(?:1000|1000L|1e3|1e[+]3|1e03))\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ci[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?quantile[ \\t]*[(]\\s*(?:x\\s*=\\s*)?draws\\s*,\\s*(?:probs\\s*=\\s*)?(?:c[ \\t]*[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]|(?:[(]\\s*(?:c[ \\t]*[(]\\s*2\\.5\\s*,\\s*97\\.5\\s*[)])\\s*[)]|(?:c[ \\t]*[(]\\s*2\\.5\\s*,\\s*97\\.5\\s*[)]))\\s*/\\s*100(?:\\.0*)?)(?:(?:\\s*,\\s*(?:names|na\\.rm)\\s*=\\s*(?:FALSE|TRUE|F|T))){0,2}\\s*[)])\\s*[)]|(?:(?:stats::)?quantile[ \\t]*[(]\\s*(?:x\\s*=\\s*)?draws\\s*,\\s*(?:probs\\s*=\\s*)?(?:c[ \\t]*[(]\\s*0?\\.025\\s*,\\s*0?\\.975\\s*[)]|(?:[(]\\s*(?:c[ \\t]*[(]\\s*2\\.5\\s*,\\s*97\\.5\\s*[)])\\s*[)]|(?:c[ \\t]*[(]\\s*2\\.5\\s*,\\s*97\\.5\\s*[)]))\\s*/\\s*100(?:\\.0*)?)(?:(?:\\s*,\\s*(?:names|na\\.rm)\\s*=\\s*(?:FALSE|TRUE|F|T))){0,2}\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. Dropping the first 1,000 draws yields posterior mean 4.81 and a 95% credible interval from 3.41 to 6.17 seconds per day.", "no":"Make sure draws excludes indices 1 through 1000 (not keeping them) and quantile() runs on draws with probs c(0.025, 0.975)."}
::hint Use negative indexing `chain[-(1:1000)]`, positive slicing `chain[1001:6000]`, or `tail(chain, 5000)` to drop the warm-up.
::hint Pass `draws` and `c(0.025, 0.975)` to `quantile()` for the 95% credible interval.
::solution
```r
# Drop 1,000 warm-up draws and compute the 95% credible interval
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(theta) {
  dcauchy(theta, 0, 1, log = TRUE) + sum(dnorm(y, theta, 2, log = TRUE))
}

set.seed(42)
chain <- numeric(6000)
chain[1] <- 0
for (i in 2:6000) {
  prop <- rnorm(1, chain[i - 1], 1.5)
  chain[i] <- if (log(runif(1)) < log_post(prop) - log_post(chain[i - 1])) prop else chain[i - 1]
}

draws <- chain[-(1:1000)]
ci <- quantile(draws, c(0.025, 0.975))
round(c(mean = mean(draws), low = unname(ci[1]), high = unname(ci[2])), 2)
```

=== step === concept
## Building a Fine 1D Grid Check

Because Elena's model has only one parameter, we can double-check our sampler against a dense numerical grid. Set slice width `dx <- 0.005` so each grid point represents a tiny slice that turns curve heights into areas adding up to total probability.

Store the log unnormalized score at every grid point in `lu`. Inside the loop, `dnorm(yi, grid, 2, log = TRUE)` evaluates all `5,201` grid points at once.

Subtracting `max(lu)` inside `exp(lu - max(lu))` prevents the underflow we saw earlier (where raw products rounded toward `0`) while preserving relative heights. Dividing by `sum(post_g) * dx` scales the area to `1`.

```r
# Build and normalize a fine 1D posterior grid (slice width dx = 0.005)
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
dx <- 0.005
grid <- seq(-10, 16, by = dx)
lu <- dcauchy(grid, 0, 1, log = TRUE)
for (yi in y) lu <- lu + dnorm(yi, grid, 2, log = TRUE)

post_g <- exp(lu - max(lu))
post_g <- post_g / (sum(post_g) * dx)
c(n_grid = length(grid), area = sum(post_g) * dx)
#> n_grid   area 
#>   5201      1
```

Checking `sum(post_g) * dx` prints exactly `1`, confirming the `5,201`-slice curve is now a properly normalized posterior density.

=== step === concept
## Reading Mean, SD, and 95% Interval Off the Grid

With `post_g` scaled to total area `1`, we can read the posterior mean, standard deviation, and 95% credible interval straight off those slices.

Calling `cumsum(post_g) * dx` accumulates slice areas from left to right up to `1`, forming the cumulative distribution. Then `which(g_cdf >= 0.025)[1]` grabs the first grid index crossing `2.5%`, and `which(g_cdf >= 0.975)[1]` grabs the first index crossing `97.5%`.

```r
# Compute posterior mean, SD, and 95% CI from the fine 1D grid
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
dx <- 0.005
grid <- seq(-10, 16, by = dx)
lu <- dcauchy(grid, 0, 1, log = TRUE)
for (yi in y) lu <- lu + dnorm(yi, grid, 2, log = TRUE)
post_g <- exp(lu - max(lu))
post_g <- post_g / (sum(post_g) * dx)

g_mean <- sum(grid * post_g) * dx
g_sd <- sqrt(sum((grid - g_mean)^2 * post_g) * dx)
g_cdf <- cumsum(post_g) * dx
round(c(mean = g_mean, sd = g_sd, low = grid[which(g_cdf >= 0.025)[1]], high = grid[which(g_cdf >= 0.975)[1]]), 2)
#> mean   sd  low high 
#> 4.80 0.72 3.38 6.21
```

The grid returns mean `4.80`, sd `0.72`, and 95% credible interval `[3.38, 6.21]`, matching our Metropolis sampler (`4.81`, `0.71`, `[3.41, 6.17]`) within a few hundredths of a second per day. In 1 dimension a grid works too; shortly we will see why grids collapse past a few parameters.

=== step === quiz
## Quick Check: Why Drop Burn-In?

Why did we discard the first 1,000 draws before summarizing Elena's watch drift?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Starting at 0 puts the earliest draws far from the true posterior, so dropping burn-in removes that startup climb.", "no":"Metropolis starts accepting immediately from step 2, and the grid does not depend on chain length. Think about where we started the chain."}
- Because Metropolis cannot accept any proposals during the first 1,000 steps.
- Because early draws reflect our starting guess climbing toward the posterior.
- Because a 1D numerical grid requires exactly 5,000 draws to compare.
::hint Remember we started the chain at 0 even though the readings averaged 5.0.

=== step === concept
## Tuning the Proposal Step Size

The single knob in random-walk Metropolis is proposal step size. Set it too tiny and nearly every step lands right beside the current value, pushing acceptance near 100% while the chain crawls. Set it too huge and proposals land in empty tails, collapsing acceptance into flat repeats.

Use `data.frame()` and a `for` loop with `seq_along()` to compare three step sizes on Elena's readings.

```r
# Compare acceptance rate across tiny, tuned, and huge proposal steps
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(th) dcauchy(th, 0, 1, log = TRUE) + sum(dnorm(y, th, 2, log = TRUE))
steps <- c(0.05, 1.5, 10)
accept_pct <- numeric(3)
for (k in seq_along(steps)) {
  set.seed(42)
  ch <- numeric(6000)
  for (i in 2:6000) {
    prop <- rnorm(1, ch[i - 1], steps[k])
    ch[i] <- if (log(runif(1)) < log_post(prop) - log_post(ch[i - 1])) prop else ch[i - 1]
  }
  accept_pct[k] <- round(100 * mean(ch[-1] != ch[-6000]), 1)
}
data.frame(step = steps, accept_pct = accept_pct)
#>    step accept_pct
#> 1  0.05       96.7
#> 2  1.50       48.3
#> 3 10.00        8.5
```

Step `0.05` accepts `96.7%` of proposals yet barely moves. Step `10.00` accepts only `8.5%`, stalling in flat repeats. Step `1.50` accepts `48.3%`, sitting right inside the classic 1-parameter sweet spot of roughly 40% to 50%.

=== step === widget
## Explore Proposal Width Live

Toggle between "Too small", "Good", and "Too large" below to watch how step size reshapes both the chain's **trace** (its path over iterations) and its histogram against the true curve. This built-in interactive sandbox runs on a separate normal-mean example centered near `3.19` (`sd = 0.224`), not Elena's pocket-watch data.

::widget mcmc-walk {}

Look for healthy movement across the posterior, called **mixing**: a trace that resembles a flat, fuzzy caterpillar bouncing freely up and down with no slow drifting waves and no long flat staircases.

=== step === quiz
## Match Each Symptom to Its Cause

Pair each chain diagnostic pattern with what is going wrong (or right).

::match {"gate":true, "prompt":"Match each trace pattern to the best diagnosis:", "pairs":[["96% acceptance, slowly drifting wavy trace","Proposal step too small"],["8% acceptance, flat horizontal staircases","Proposal step too large"],["45% acceptance, steady fuzzy caterpillar","Well-tuned mixing"],["Early climb away from an arbitrary start","Burn-in to discard"]], "ok":"All four matched cleanly. Acceptance rate only tells half the story; always inspect how freely the trace explores.", "no":"Think about what happens physically: tiny steps crawl (high acceptance), huge steps get rejected (flat repeats), and early steps just leave the starting guess."}
::hint Flat horizontal segments happen when the chain keeps rejecting proposals and repeating the same value.

=== step === concept
## Running Four Chains from Distant Starts

A single slow chain can look smooth inside its own window even though it never crossed the posterior. To catch that trap, run **four independent chains** from widely spread starts (`-2`, `0`, `5`, `10`), storing one post-burn-in chain per column of a `matrix()`.

Here `colMeans(mat)` prints each chain's average (after naming the columns `c1` to `c4`), `apply(mat, 2, var)` computes the variance (`var()`) inside each column (`2` means columns), and `rbind()` stacks the `tiny` and `good` summary rows into one table.

```r
# Run 4 chains (2,000 steps, 500 burn-in) at tiny vs tuned step sizes
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(th) dcauchy(th, 0, 1, log = TRUE) + sum(dnorm(y, th, 2, log = TRUE))
run_4 <- function(step) {
  mat <- matrix(0, 1500, 4)
  colnames(mat) <- c("c1", "c2", "c3", "c4")
  for (j in 1:4) {
    set.seed(100 + j)
    ch <- c(c(-2, 0, 5, 10)[j], numeric(1999))
    for (i in 2:2000) {
      p <- rnorm(1, ch[i - 1], step)
      ch[i] <- if (log(runif(1)) < log_post(p) - log_post(ch[i - 1])) p else ch[i - 1]
    }
    mat[, j] <- ch[-(1:500)]
  }
  round(c(colMeans(mat), W = mean(apply(mat, 2, var))), 3)
}
rbind(tiny = run_4(0.05), good = run_4(1.5))
#>         c1    c2    c3    c4     W
#> tiny 3.338 4.197 5.434 5.259 0.517
#> good 4.789 4.785 4.865 4.738 0.499
```

With `step = 0.05`, the four chains stall at very different averages (`3.338`, `4.197`, `5.434`, `5.259`), while with `step = 1.5`, all four meet tightly near `4.80` (`4.789`, `4.785`, `4.865`, `4.738`).

Even though each tiny-step chain crawls slowly, drifting steadily across its own stretch still spreads its 1,500 draws out about as wide as a healthy chain, giving nearly identical `W` (`0.517` vs `0.499`).

=== step === concept
## Checking Agreement with R-hat

**R-hat** ($\hat{R}$) turns that four-chain comparison into one number by comparing estimated total variance across all chains against average within-chain variance (`W`):

$$\hat{R} = \sqrt{\frac{\frac{n - 1}{n} W + \frac{1}{n} B}{W}}$$

Here `B = n * var(means)` multiplies the variance of the chain means by `n` (`1,500`) to put it back on the single-draw variance scale. Blending `(n - 1) / n * W + B / n` estimates total variance across all four chains, and `sqrt()` returns to the standard-deviation scale.

Modern workflows require **$\hat{R} < 1.01$** for split, rank-normalized R-hat (whereas this classic unsplit formula historically used `< 1.1`).

```r
# Compute B and R-hat from the 4 chain means and W printed above
n <- 1500
tiny_means <- c(3.338, 4.197, 5.434, 5.259)
good_means <- c(4.789, 4.785, 4.865, 4.738)
W_tiny <- 0.517
W_good <- 0.499

B_tiny <- n * var(tiny_means)
B_good <- n * var(good_means)
rhat_tiny <- sqrt(((n - 1) / n * W_tiny + B_tiny / n) / W_tiny)
rhat_good <- sqrt(((n - 1) / n * W_good + B_good / n) / W_good)
round(c(B_tiny = B_tiny, B_good = B_good, rhat_tiny = rhat_tiny, rhat_good = rhat_good), 3)
#>    B_tiny    B_good rhat_tiny rhat_good 
#>  1438.747     4.141     1.690     1.002
```

For the stalled `0.05`-step chains, between-chain variance explodes to `B_tiny = 1438.747` and $\hat{R} = 1.690$ (`1.689` using full unrounded precision), flagging a serious failure to converge. For the tuned `1.5`-step chains, `B_good = 4.141` and $\hat{R} = 1.002$, safely below `1.01`.

=== step === quiz
## Quick Check: Reading a High R-hat

Suppose four chains started far apart report $\hat{R} = 1.69$. What does that tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. An R-hat of 1.69 means between-chain variance is far larger than within-chain variance, so the chains have not converged to the same posterior.", "no":"Remember R-hat compares total variance (blending W and B) to within-chain variance W. A value near 1.0 means agreement; 1.69 means the chains disagree sharply."}
- All four chains converged closely and the posterior mean is safe to report.
- The chains are still far apart and have not mixed across the posterior, so do not trust summaries yet.
- Each chain must have generated 1.69 times as many draws as requested.
::hint Compare 1.69 to the target threshold near 1.01 (or 1.1 for the classic unsplit formula).

=== step === concept
## Counting Independent Draws with ESS

Even when four chains agree on the same posterior, correlated draws hold far less independent information than their raw count suggests. Compare pulling 10 fresh balls from an urn against writing down the same measurement 10 times: both lists have length 10, yet the repeated list holds only about 1 fresh piece of information.

<img src="www/lesson-diagrams/Why-Sampling-Works-When-Algebra-Does-Not/ess-draws.webp" alt="Flat kraft-tan two-slot watchmaker tray with nine green beads spaced widely across the top rail and nine amber beads tightly clustered in one clump on the bottom rail" data-caption="Equal raw counts behave very differently: spread-out green beads add fresh information, while clustered amber beads nearly repeat one spot." class="lesson-intuition-img">

Because each Metropolis draw depends on the draw before it, chains show **autocorrelation** ($\rho_k$, how strongly draw $t$ tracks draw $t - k$). The **effective sample size (ESS)** estimates how many *independent* draws a correlated chain of length $N$ is worth:

$$\text{ESS} \approx \frac{N}{1 + 2 \sum_{k \ge 1} \rho_k}$$

We sum positive autocorrelations $\rho_k$ only up to the first negative lag, because lags past that crossing mostly bounce randomly around zero as sampling noise rather than real dependence.

=== step === concept
## Computing ESS Across Step Sizes in R

In R, `acf(..., plot = FALSE)$acf[-1]` computes the autocorrelations while dropping lag `0` (which is always `1`, since every draw matches itself perfectly). Setting `lag.max = 1000` gives slow chains enough room to cross zero instead of cutting off early.

Inside the function, `is.na(fn)` protects against chains that stay positive through lag `1,000`, and `max(0, fn - 1)` guards against a negative lag `1` so `seq_len()` never receives a negative count.

```r
# Compute lag-1 autocorrelation and ESS for N = 5,000 draws per step size
y <- c(2.4, 7.6, 3.8, 6.1, 6.9, 2.9, 5.8, 4.5)
log_post <- function(th) dcauchy(th, 0, 1, log = TRUE) + sum(dnorm(y, th, 2, log = TRUE))
ess_for <- function(step) {
  set.seed(42)
  ch <- numeric(6000)
  for (i in 2:6000) {
    prop <- rnorm(1, ch[i - 1], step)
    ch[i] <- if (log(runif(1)) < log_post(prop) - log_post(ch[i - 1])) prop else ch[i - 1]
  }
  acs <- acf(ch[-(1:1000)], lag.max = 1000, plot = FALSE)$acf[-1]
  fn <- which(acs < 0)[1]
  keep <- if (is.na(fn)) acs else acs[seq_len(max(0, fn - 1))]
  c(ac1 = round(acs[1], 3), ess = round(5000 / (1 + 2 * sum(keep))))
}
rbind(tiny = ess_for(0.05), good = ess_for(1.5), huge = ess_for(10))
#>        ac1  ess
#> tiny 0.998    8
#> good 0.632 1159
#> huge 0.885  226
```

Every run saved 5,000 draws, yet `tiny` has lag-1 autocorrelation `0.998` and does not cross zero until lag `599`, collapsing to `ESS = 8` (far too noisy for a reliable 95% interval). `huge` drops to `ESS = 226` from repeated rejections. Our tuned step `1.50` delivers `ESS = 1159`, over 140 times more usable information than `tiny`.

=== step === quiz
## Check: Healthy Chain Diagnostics

Select **all** statements that accurately describe MCMC diagnostics.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. R-hat near 1.002 confirms multiple chains agree, and high autocorrelation shrinks ESS well below the raw draw count.", "no":"Re-check our tiny-step run: 96.7% acceptance gave R-hat around 1.69 and ESS = 8, which is far too noisy for reliable tail intervals."}
- Four chains from distant starts overlap closely and report R-hat = 1.002.
- A 97% acceptance rate proves a Metropolis chain is mixing as fast as possible.
- High lag-1 autocorrelation shrinks ESS well below the total number of saved draws.
- An ESS of 8 out of 5,000 draws is plenty for a stable 95% credible interval.
::hint Remember what happened to both R-hat and ESS when step size was 0.05.

=== step === concept
## Why Grids and Random Walks Stall in Many Dimensions

Earlier we matched a 1-parameter posterior with a dense grid. Even a coarse grid of 100 points per parameter needs `100^3 = 1,000,000` checks for 3 parameters and `100^20 = 10^40` checks for 20 parameters, which no computer could finish.

Random-walk Metropolis skips the grid, yet hits its own wall in many dimensions. Almost every blind random direction heads downhill off the narrow region holding posterior probability. Watch acceptance collapse with fixed step size `1.0` on a standard normal target (log-density `-0.5 * sum(x^2)`). In R, adding a logical `ok` (`TRUE`/`FALSE`) adds `1` or `0` to `hits`.

```r
# Fixed step size 1.0 on a d-dimensional standard normal target
set.seed(7)
dims <- c(1, 5, 20, 50)
acc <- numeric(4)
for (k in 1:4) {
  x <- rep(0, dims[k])
  hits <- 0
  for (i in 1:2000) {
    prop <- x + rnorm(dims[k], 0, 1)
    ok <- log(runif(1)) < -0.5 * (sum(prop^2) - sum(x^2))
    if (ok) x <- prop
    hits <- hits + ok
  }
  acc[k] <- round(100 * hits / 2000, 1)
}
data.frame(dimensions = dims, accept_pct = acc)
#>   dimensions accept_pct
#> 1          1       72.0
#> 2          5       31.1
#> 3         20        3.8
#> 4         50        0.0
```

At 1 dimension, `72.0%` of steps are accepted. At 20 dimensions, acceptance drops to `3.8%`. At 50 dimensions, zero proposals out of 2,000 get accepted. Shrinking the step rescues acceptance, yet forces the chain to crawl painfully slowly.

=== step === quiz
## Quick Estimate: 20-Dimensional Collapse

From the simulation just above (`d = 1: 72.0%`, `d = 5: 31.1%`, `d = 50: 0.0%`), slide to estimate what percentage of random-walk proposals were accepted at `d = 20` with fixed step size `1.0`.

::slider-guess {"gate":true, "min":0, "max":100, "step":1, "start":50, "answer":4, "tol":5, "label":"Estimated acceptance rate at d = 20:", "unit":"%", "ok":"Yes! Only 3.8% of proposals were accepted in 20 dimensions, showing why blind random walks stall in high dimensions.", "no":"Look at how fast acceptance dropped between d = 1 (72.0%), d = 5 (31.1%), and d = 50 (0.0%)."}
::hint It sits well below 31.1% and just above 0.0%.

=== step === concept
## Hamiltonian Monte Carlo: Glide With Momentum

<img src="www/lesson-diagrams/Why-Sampling-Works-When-Algebra-Does-Not/rw-vs-hmc.svg" alt="Two-panel contour chart of a narrow diagonal two-parameter posterior ridge. On the left, random-walk Metropolis zig-zags in small steps with dashed amber rejections hugging one corner. On the right, Hamiltonian Monte Carlo glides smoothly along the ridge in three sweeping arcs." class="lesson-diagram">

Picture a frictionless puck sliding inside a curved valley shaped like the negative log-posterior, flipping the probability peak upside down so the highest-probability region sits at the bottom of the valley.

**Hamiltonian Monte Carlo (HMC)** replaces blind coin-flip jumps with physics. Each iteration gives the puck a random push (**momentum**), then uses the **gradient** (local slope of the log-posterior) to curve it along the valley wall.

On the left, 36 random-walk proposals barely escape one corner of a diagonal ridge. On the right, three momentum-guided HMC glides sweep cleanly from end to end with high acceptance probability, slashing autocorrelation and boosting ESS in high dimensions.

Production Bayesian tools such as Stan and `brms` run a self-tuning version of HMC under the hood, so you can fit realistic non-conjugate models without hand-coding every sampler loop.

=== step === quiz
## Quick Check: Why HMC Scales

Why does Hamiltonian Monte Carlo stay efficient along a narrow, high-dimensional ridge where random-walk Metropolis stalls?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Spot on. Momentum plus the gradient steer proposals along the curved high-density valley instead of stepping blindly off the ridge.", "no":"HMC still samples from the target posterior using accept/reject checks; the speedup comes from using the local slope (gradient) and momentum to propose far-reaching moves that stay in high density."}
- Because it skips all random draws and solves the normalizing integral Z by algebra.
- Because it takes even smaller blind steps until acceptance hits 100%.
- Because it pairs momentum with the gradient to curve proposals along the high-density ridge.
::hint Think about how the frictionless puck stays inside the valley instead of jumping blindly up the walls.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., and Rubin, D. B. (2013). *Bayesian Data Analysis* (3rd ed.), Chapter 11: Basics of Markov chain simulation. [http://www.stat.columbia.edu/~gelman/book/](http://www.stat.columbia.edu/~gelman/book/)
- Betancourt, M. (2017). *A Conceptual Introduction to Hamiltonian Monte Carlo*. [https://arxiv.org/abs/1701.02434](https://arxiv.org/abs/1701.02434)
- Vehtari, A., Gelman, A., Simpson, D., Carpenter, B., and Burkner, P.-C. (2021). *Rank-Normalization, Folding, and Localization: An Improved R-hat for Assessing Convergence of MCMC*. [https://arxiv.org/abs/1903.08008](https://arxiv.org/abs/1903.08008)
- Stan Development Team. *Stan Reference Manual: Posterior Analysis*. [https://mc-stan.org/docs/reference-manual/posterior-analysis.html](https://mc-stan.org/docs/reference-manual/posterior-analysis.html)

=== step === complete
## Lesson Complete

You moved past conjugate algebra by letting the normalizing constant cancel in log-posterior ratios, then built and verified a base-R random-walk Metropolis sampler on Elena's vintage pocket-watch readings.

You also diagnosed chain health with acceptance rate, burn-in, R-hat, and effective sample size, and saw why Hamiltonian Monte Carlo glides across correlated, high-dimensional posteriors where random walks stall. Next, you will fit your first Bayesian regression model.
