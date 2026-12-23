---
title: "Bayesian Data Analysis Lesson 3: Bayesian Linear Regression in R"
description: "Refit an ordinary linear regression in Bayesian terms using pure base R to get credible intervals and direct threshold probabilities."
catalog_blurb: "Refit linear regression to get credible intervals and threshold probabilities"
post_type: "LESSON"
curriculum_id: "4.110.3"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "3"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Why-Sampling-Works-When-Algebra-Does-Not.html"
course_next: "Partial-Pooling-and-the-Shrinkage-It-Buys.html"
lesson_access: "pro"
webr: true
mathjax: false
target_minutes: "13"
---

=== step === cover
## Bayesian Linear Regression in R

<img src="www/lesson-scenes/Your-First-Bayesian-Regression.svg" alt="Flat illustration of a green express bus on a painted ochre lane beside a stopwatch and a clipboard chart" class="lesson-scene-img">

You are a transit analyst advising a city council on a major capital vote: whether to fund 20 more miles of painted express bus lanes. The council set one clear break-even bar. Each extra mile of express lane needs to cut morning commute times by more than 1.0 minute, or the budget would be better spent elsewhere.

Over the past season, your team tracked 12 newly upgraded corridors ranging from 2.0 to 11.8 miles long and recorded each corridor's average morning minutes saved. When you fit an ordinary linear regression with `lm()`, the estimated slope looks encouraging at 1.17 minutes saved per mile. Yet the 95% confidence interval runs from 0.88 to 1.46 minutes per mile, dipping below the 1.0 break-even mark.

At the briefing, the council chair asks the exact question every decision-maker asks: "So what is the probability the true saving is above 1.0 minute per mile?" An ordinary `lm()` confidence interval cannot answer that question directly. What stays almost the same when you refit this regression as Bayesian, what new probability answers appear, and how do you compute them in pure base R?

=== step === widget
## Meet the Twelve Bus Corridors

Before fitting any line, look at the 12 corridors sorted from shortest (2.0 miles) to longest (11.8 miles). Longer dedicated lanes generally save more minutes, though real traffic noise pulls individual corridors above and below the trend.

Toggle between **point** and **line** below to see the upward relationship and its correlation (`r = 0.942`, rounded to `0.94` on the preview). Press Run to draw the same chart in R.

::widget chart-plotter {"data":[{"x":2.0,"y":2.1},{"x":2.8,"y":4.6},{"x":3.5,"y":5.1},{"x":4.2,"y":3.4},{"x":5.0,"y":7.4},{"x":5.8,"y":6.2},{"x":6.6,"y":6.8},{"x":7.5,"y":11.1},{"x":8.4,"y":8.2},{"x":9.5,"y":12.6},{"x":10.6,"y":11.9},{"x":11.8,"y":14.5}],"geoms":["point","line"],"x":"express_miles","y":"minutes_saved","code":{"point":"ggplot(corridors, aes(express_miles, minutes_saved)) +\n  geom_point(size = 3)","line":"ggplot(corridors, aes(express_miles, minutes_saved)) +\n  geom_line() +\n  geom_point(size = 2)"}}

=== step === concept
## The Ordinary Regression Baseline

Start with the standard `lm()` fit you already know. That gives us the exact slope estimate, its standard error, the residual noise size (`sigma`), and the 95% frequentist (repeated-sample) confidence interval.

Run the block below to inspect the corridor baseline in base R.

```r
# Fit ordinary least squares and inspect slope, SE, CI, and residual SD
corridors <- data.frame(
  express_miles = c(2.0, 2.8, 3.5, 4.2, 5.0, 5.8, 6.6, 7.5, 8.4, 9.5, 10.6, 11.8),
  minutes_saved = c(2.1, 4.6, 5.1, 3.4, 7.4, 6.2, 6.8, 11.1, 8.2, 12.6, 11.9, 14.5)
)
fit <- lm(minutes_saved ~ express_miles, data = corridors)
round(summary(fit)$coefficients, 4)
round(confint(fit), 3)
round(summary(fit)$sigma, 3)
#>               Estimate Std. Error t value Pr(>|t|)
#> (Intercept)     0.2479     0.9402  0.2637   0.7974
#> express_miles   1.1702     0.1316  8.8928   0.0000
#>                2.5 % 97.5 %
#> (Intercept)   -1.847  2.343
#> express_miles  0.877  1.463
#> [1] 1.377
```

Each extra mile of express lane is estimated to save **1.170 minutes** (standard error `0.1316`), with corridor noise around **1.377 minutes**. Because the 95% interval `[0.877, 1.463]` crosses `1.0`, the council cannot treat success as guaranteed.

=== step === quiz
## Check the Estimated Corridor Slope

The city needs more than `1.0` minute saved per extra mile to justify the project. From `lm()`, the two coefficient estimates were:

- `(Intercept)`: `0.2479` minutes
- `express_miles`: `1.1702` minutes per mile

Set the slider to the `lm()` estimated slope (not the `1.0` break-even bar).

::slider-guess {"gate":true, "min":0.5, "max":1.8, "step":0.01, "start":0.85, "answer":1.17, "tol":0.05, "label":"Slide to the estimated slope (minutes saved per mile) returned by lm() for these 12 corridors.", "unit":" min/mi", "ok":"Spot on. The ordinary regression slope is 1.170 minutes saved per extra mile, just above the 1.0 break-even mark.", "no":"Use the express_miles estimate listed above, not the intercept or the 1.0 break-even bar."}
::hint Pick the express_miles coefficient listed above (just above 1.15), not the intercept.

=== step === widget
## Feel the Single Best-Fit Line

Ordinary least squares (OLS) chooses **one** slope and **one** intercept to make the sum of squared residuals as small as possible. Drag the sliders below to shrink the red error squares, then press **Snap to least squares** to watch the line jump to the exact `lm()` fit (`1.17` slope, `0.25` intercept).

Notice what this tool gives you: one single best line, not a full probability curve over competing slopes.

::widget ols-fit {"points":[{"x":2.0,"y":2.1},{"x":2.8,"y":4.6},{"x":3.5,"y":5.1},{"x":4.2,"y":3.4},{"x":5.0,"y":7.4},{"x":5.8,"y":6.2},{"x":6.6,"y":6.8},{"x":7.5,"y":11.1},{"x":8.4,"y":8.2},{"x":9.5,"y":12.6},{"x":10.6,"y":11.9},{"x":11.8,"y":14.5}]}

=== step === concept
## What a Confidence Interval Cannot Answer

Here is the real mismatch behind the chair's question. A frequentist 95% confidence interval (`[0.877, 1.463]`) describes a repeated-sample procedure: if you repeated this 12-corridor study many times, about 95% of the resulting intervals would trap the fixed true slope.

A Bayesian **posterior distribution** puts probability directly on plausible values of the slope itself, given our data. From that curve, we can read a 95% **credible interval** (where 95% of our posterior probability sits) and directly shade the share above `1.0` (`89.8%`, which you will compute in R shortly).

<img src="www/lesson-diagrams/Your-First-Bayesian-Regression/ci-vs-posterior.svg" alt="Side by side diagram comparing six repeated-sample frequentist 95 percent confidence intervals against one Bayesian posterior bell curve with 89.8 percent shaded above 1.0" class="lesson-diagram">

=== step === quiz
## Spot the Valid Probability Statements

Suppose a Bayesian fit with a very wide, uninformative prior reports a 95% credible interval of `[0.910, 1.428]` (which you will compute in R shortly), while `lm()` reports a 95% confidence interval of `[0.877, 1.463]`. Select every statement that is **true**.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. A credible interval gives direct probability statements about the slope given the data, while a confidence interval describes long-run capture across repeated samples.", "no":"Remember which framework treats the slope as fixed versus giving the slope its own probability distribution. Only two statements hold."}
- Given our model and data, there is a 95% probability the slope sits between 0.910 and 1.428.
- The lm() confidence interval proves there is a 95% chance the true slope lies between 0.877 and 1.463.
- About 95% of intervals built the lm() way across repeated studies would capture a fixed true slope.
- Because the 95% credible interval contains 1.0, the probability the slope beats 1.0 must be 95%.
::hint Match "95% probability for this slope" to the Bayesian posterior, and "95% of repeated studies" to lm().
::hint An interval that reaches below 1.0 cannot guarantee a 95% chance of staying above 1.0.

=== step === concept
## Two Bell Curves: Weak Prior and Data Likelihood

To turn `lm()`'s corridor estimate into a Bayesian posterior in base R, we combine two bell curves: a starting guess (**prior**) before seeing these 12 corridors, and the curve supported by the data itself (the **likelihood**).

For the starting guess, pick a wide **weak prior** `N(0, 10)`: centered at `0` with SD `10`, so almost any plausible slope is allowed.

For the data likelihood, center it at `b_hat` (`1.1702`) with SD equal to `se_b` (`0.13159` unrounded, printed as `0.1316` in the baseline output). That standard error measures uncertainty in the slope estimate itself, distinct from the `1.377`-minute scatter of individual corridors around the line.

That narrow likelihood (`SD = 0.13159`) is far more concentrated than the wide `N(0, 10)` prior (`SD = 10`):

| Curve | Center | SD |
|---|---|---|
| Weak prior `N(0, 10)` | `0` | `10` |
| Data likelihood | `1.1702` | `0.13159` |

=== step === concept
## Measure Curve Strength with Precision

Cutting a bell curve's SD in half takes four times as much data. Here the likelihood's SD (`0.13159`) is roughly 76 times narrower than the prior's SD (`10`), so the data carry roughly `(10 / 0.13159)^2 = 5,775` times as much information.

In a Bayesian update, the prior and likelihood combine on the **precision** (`1 / SD^2`) scale, giving narrower curves sharply more weight (with `variance = SD^2 = 1 / precision`):

- Weak prior precision: `1 / 10^2 = 0.01`
- Data likelihood precision: `1 / 0.13159^2 = 57.75` (using rounded `0.1316` gives `57.74`)
- Total precision: `0.01 + 57.75 = 57.76`

Divide each precision by the total to get its weight: `0.01 / 57.76 = 0.0002` (`0.02%`) for the prior and `57.75 / 57.76 = 0.9998` (`99.98%`) for the data.

| Curve | Precision (`1 / SD^2`) | Share of total | Weight |
|---|---|---|---|
| Weak prior `N(0, 10)` | `0.01` | `0.01 / 57.76` | `0.02%` |
| Data likelihood | `57.75` | `57.75 / 57.76` | `99.98%` |

=== step === concept
## Blend Them: The Normal-Normal Update

With the weak prior mean (`prior_mean = 0`) and both precisions ready (`prior_prec = 0.01` and `data_prec = 57.75`), add the precisions and take a precision-weighted average of the two means:

- Total precision: `0.01 + 57.75 = 57.76`
- Weighted mean: `0.02% * 0 + 99.98% * 1.1702 = 1.1700`
- Posterior SD: `sqrt(1 / 57.76) = 0.1316`

That gives the **posterior**: mean `1.1700`, SD `0.1316`, and precision `57.76`.

| Source | Mean | SD | Precision (`1 / SD^2`) | Weight |
|---|---|---|---|---|
| Weak prior `N(0, 10)` | `0` | `10` | `0.01` | `0.02%` |
| Data likelihood (`lm()`) | `1.1702` | `0.13159` | `57.75` | `99.98%` |
| **Posterior** | `1.1700` | `0.1316` | `57.76` | `100.00%` |

This exact blend is the **Normal-Normal update**. It assumes a flat prior on the intercept (treating all intercepts as equally plausible) and holds residual noise fixed at the `1.377`-minute `lm()` residual SD for now. Later you will check what happens when you relax that fixed-noise assumption.

=== step === quiz
## Check Which Side Drives the Posterior

With prior precision `0.01` and data precision `57.75`, which side controls the posterior slope?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Because the data likelihood has precision 57.75 against 0.01 for the weak prior, the data earns about 99.98% of the weight and controls the posterior slope.", "no":"Compare precision (1 / SD^2), not raw SD. A wider SD produces much smaller precision and therefore very little weight."}
- The weak prior dominates because its SD is larger
- Both split the weight 50/50
- The data likelihood dominates (~99.98%) because its precision is vastly higher
::hint Higher precision (1 / SD^2), not larger SD, earns the larger share of the weight.

=== step === concept
## Factoring the Formula for Base R

In symbol form, that precision-weighted average is:

```text
(prior_mean * prior_prec + b_hat * data_prec) / (prior_prec + data_prec)
```

Because `post_var <- 1 / (prior_prec + data_prec)` is the posterior variance (`SD^2`), factoring out `post_var` gives `post_mean <- post_var * (prior_mean * prior_prec + b_hat * data_prec)`, so you reuse `post_var` for both the mean and `post_sd` next:

| Quantity | R formula | Weak-prior value |
|---|---|---|
| Posterior variance (`SD^2`) | `post_var <- 1 / (prior_prec + data_prec)` | `0.0173` (SD `0.1316`) |
| Posterior mean | `post_mean <- post_var * (prior_mean * prior_prec + b_hat * data_prec)` | `1.1700` |

=== step === concept
## Run the Weak-Prior Update in Base R

Run the formula from above with `lm()`'s unrounded slope standard error (`se_b = 0.13159`) and the weak `N(0, 10)` prior to check the exact data share, posterior mean, and posterior SD.

```r
# Compute exact Normal-Normal posterior mean and SD under a weak N(0, 10) prior
b_hat <- 1.1702
se_b <- 0.13159
prior_mean <- 0
prior_sd <- 10
prior_prec <- 1 / prior_sd^2
data_prec <- 1 / se_b^2
post_var <- 1 / (prior_prec + data_prec)
post_mean <- post_var * (prior_mean * prior_prec + b_hat * data_prec)
post_sd <- sqrt(post_var)
data_share <- data_prec / (prior_prec + data_prec)
round(c(data_share = data_share, post_mean = post_mean, post_sd = post_sd), 4)
#> data_share  post_mean    post_sd 
#>     0.9998     1.1700     0.1316
```

The data receives **99.98%** of the total weight, so the Bayesian slope (`1.1700`) and SD (`0.1316`) match `lm()` almost identically.

=== step === quiz
## Predict the Weak-Prior Slope

What happens when you replace a weak prior `N(0, 10)` with the even weaker prior `N(0, 100)` on these same 12 corridors (where `lm()` returned `1.1702`)?

::predict {"correct":2, "gate":true, "code":"prior_mean <- 0; prior_sd <- 100\nprior_prec <- 1 / prior_sd^2\ndata_prec <- 57.75\npost_mean <- (prior_mean * prior_prec + 1.1702 * data_prec) / (prior_prec + data_prec)\nround(post_mean, 4)", "ok":"Right. A prior SD of 100 gives prior precision 0.0001, so the data carries virtually 100% of the weight and post_mean stays at 1.1702.", "no":"Compare 1 / 100^2 (0.0001) against data precision (57.75). Almost zero weight goes to 0."}
- 0.5851, halfway between 0 and 1.1702
- 1.1702, virtually identical to the lm() slope
- 0.0001, pulled all the way down to the prior mean
::hint Larger SD means smaller precision (1 / SD^2).
::hint Divide 57.75 by (0.0001 + 57.75) to see how much weight the data gets.

=== step === concept
## Draw Posterior Slopes and Read Probabilities

With `post_mean` and `post_sd` in hand, draw 10,000 plausible slopes from the posterior using `rnorm()`. Turning a distribution into a vector of draws makes every decision question a one-liner:

- `quantile(draws_weak, c(0.025, 0.975))` leaves `2.5%` in each tail, capturing the `95%` **credible interval** in the middle.
- `draws_weak > 1.0` returns `TRUE`/`FALSE` values that R counts as `1`/`0`, so `mean()` returns the proportion above `1.0` (for example, `mean(c(0.95, 1.05, 1.20) > 1.0)` is `2/3 = 0.667`).

Run this block to answer the council chair's question under the weak prior.

```r
# Draw 10,000 weak-prior slopes and compute the 95% CrI and P(slope > 1.0 | data)
set.seed(42)
post_mean <- 1.1700
post_sd <- 0.1316
draws_weak <- rnorm(10000, mean = post_mean, sd = post_sd)

round(quantile(draws_weak, c(0.025, 0.975)), 3)
round(mean(draws_weak > 1.0), 3)
#>  2.5% 97.5% 
#> 0.910 1.428 
#> [1] 0.898
```

That gives **95% credible interval [0.910, 1.428]** and `P(slope > 1.0 | data) = 0.898` (read the vertical bar as "given the data"), or **89.8%**. For comparison, the exact Normal area above `1.0` is `90.2%`, and the small gap is random noise across 10,000 draws.

Nearly 9 out of 10 plausible slopes beat the break-even bar, though about 1 in 10 fall short.

=== step === tryit
## Compute the Decision Probability Yourself

The weak-prior posterior draws are already generated in `draws`. Fill the two `____` blanks below: store the 95% credible interval in `cri` using `quantile()`, and store the probability the slope beats `1.0` in `prob_above_1` using `mean()`.

```r
# Compute the 95% credible interval and P(slope > 1.0 | data)
set.seed(42)
post_mean <- 1.1700
post_sd <- 0.1316
draws <- rnorm(10000, mean = post_mean, sd = post_sd)

cri <- ____
prob_above_1 <- ____
round(cri, 3)
round(prob_above_1, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cri[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cri[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_above_1[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*prob_above_1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cri[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdraws\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*draws[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_above_1[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bdraws\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*draws[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cri[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?quantile[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?draws[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?c[(][ \\t]*(?:0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*|0?\\.9750*[ \\t]*,[ \\t]*0?\\.0250*)[ \\t]*[)]|probs[ \\t]*=[ \\t]*c[(][ \\t]*(?:0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*|0?\\.9750*[ \\t]*,[ \\t]*0?\\.0250*)[ \\t]*[)][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?draws)(?:[ \\t]*,[ \\t]*(?:na\\.rm|names|type)[ \\t]*=[ \\t]*[\\w.]+)*[ \\t]*[)]|[(][ \\t]*(?:(?:stats::)?quantile[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?draws[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?c[(][ \\t]*(?:0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*|0?\\.9750*[ \\t]*,[ \\t]*0?\\.0250*)[ \\t]*[)]|probs[ \\t]*=[ \\t]*c[(][ \\t]*(?:0?\\.0250*[ \\t]*,[ \\t]*0?\\.9750*|0?\\.9750*[ \\t]*,[ \\t]*0?\\.0250*)[ \\t]*[)][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?draws)(?:[ \\t]*,[ \\t]*(?:na\\.rm|names|type)[ \\t]*=[ \\t]*[\\w.]+)*[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*prob_above_1[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?mean[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:draws[ \\t]*>[ \\t]*1(?:\\.0*)?|[(][ \\t]*draws[ \\t]*>[ \\t]*1(?:\\.0*)?[ \\t]*[)]|1(?:\\.0*)?[ \\t]*<[ \\t]*draws|[(][ \\t]*1(?:\\.0*)?[ \\t]*<[ \\t]*draws[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?mean[(][ \\t]*(?:x[ \\t]*=[ \\t]*)?(?:draws[ \\t]*>[ \\t]*1(?:\\.0*)?|[(][ \\t]*draws[ \\t]*>[ \\t]*1(?:\\.0*)?[ \\t]*[)]|1(?:\\.0*)?[ \\t]*<[ \\t]*draws|[(][ \\t]*1(?:\\.0*)?[ \\t]*<[ \\t]*draws[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T|FALSE|F))?[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Clean work. You extracted [0.910, 1.428] with quantile() and found the 0.898 (89.8%) chance of beating 1.0 minute per mile.","no":"Use quantile() on draws with c(0.025, 0.975) for the central 95% interval, and mean() over a greater-than 1.0 comparison for the share exceeding 1.0."}
::hint For a central 95% interval, leave 2.5% in each tail: c(0.025, 0.975).
::hint Logical comparisons using the greater-than operator return TRUE/FALSE values, and mean() converts those directly into a proportion.
::solution
```r
# Compute the 95% credible interval and P(slope > 1.0 | data)
set.seed(42)
post_mean <- 1.1700
post_sd <- 0.1316
draws <- rnorm(10000, mean = post_mean, sd = post_sd)

cri <- quantile(draws, c(0.025, 0.975))
prob_above_1 <- mean(draws > 1.0)
round(cri, 3)
round(prob_above_1, 3)
```

=== step === concept
## Why a Peer-City Prior Changes the Answer

Under a weak prior, the Bayesian slope simply echoes `lm()`. Now suppose evaluations from peer cities with painted express bus lanes average **0.85 minutes saved per mile** with an SD of **0.20** (`N(0.85, 0.20)`). That is an **informative prior**: narrow enough to carry real precision (`1 / 0.20^2 = 25.0`).

Compare both panels below on the exact same horizontal scale. Two things shift when peer-city evidence enters: the posterior center gets **pulled toward 0.85**, and the bell **grows taller and narrower** because two independent sources of evidence are now combined.

<img src="www/lesson-diagrams/Your-First-Bayesian-Regression/prior-likelihood-posterior.svg" alt="Two stacked density panels on the same axis showing weak prior N(0, 10) leaving the posterior at 1.170 versus peer-city prior N(0.85, 0.20) pulling the posterior to 1.073 and narrowing it" class="lesson-diagram">

=== step === concept
## Refit with the Peer-City Prior in Base R

The update formula matches the weak-prior step; only the prior mean (`0.85`) and prior SD (`0.20`) change, then we draw 10,000 posterior slopes. Notice how `prior_share` jumps from `0.02%` to **30.2%** (`25.0 / (25.0 + 57.75)`, using data precision `57.75`).

Run the block to see how peer-city evidence moves both the credible interval and the vote probability.

```r
# Refit with informative peer-city prior N(0.85, 0.20) and draw 10,000 slopes
b_hat <- 1.1702
se_b <- 0.13159
prior_prec <- 1 / 0.20^2
data_prec <- 1 / se_b^2
post_var <- 1 / (prior_prec + data_prec)
post_mean <- post_var * (0.85 * prior_prec + b_hat * data_prec)
post_sd <- sqrt(post_var)
set.seed(42)
draws_peer <- rnorm(10000, mean = post_mean, sd = post_sd)
round(c(prior_share = prior_prec / (prior_prec + data_prec), post_mean = post_mean, post_sd = post_sd), 4)
round(quantile(draws_peer, c(0.025, 0.975)), 3)
round(mean(draws_peer > 1.0), 3)
#> prior_share   post_mean     post_sd 
#>      0.3021      1.0735      0.1099 
#>  2.5% 97.5% 
#> 0.856 1.289 
#> [1] 0.744
```

The posterior slope drops from `1.170` to **1.073**, its SD shrinks from `0.132` to **0.110**, and the 95% credible interval shifts downward and narrows from `[0.910, 1.428]` to **[0.856, 1.289]**. The chance of beating `1.0` falls from **89.8%** down to **74.4%**, the difference between "nearly 9 in 10" and "roughly 3 in 4."

=== step === quiz
## Match Each Prior to Its Effect

Pair each Bayesian piece with what it actually does in the express-lane regression.

::match {"gate":true, "prompt":"Match each input or summary expression to its role.", "pairs":[["Weak prior N(0, 10)","Matches lm() closely and carries 0.02% weight"],["Peer-city prior N(0.85, 0.20)","Pulls slope to 1.073 and narrows SD to 0.110"],["mean() over draws above 1.0","Share of posterior slopes clearing break-even"]], "ok":"Exactly right. Weak priors let the data speak; informative priors shift and tighten the posterior; mean() turns draws into a threshold probability.", "no":"Look at the numbers each piece moves: N(0, 10) barely pulls, N(0.85, 0.20) carries 30.2% weight, and mean() evaluates a logical vector."}
::hint Recall which prior carried 30.2% of the total precision.

=== step === tryit
## Test a Skeptical Downtown Prior

A reviewer flags studies from dense downtown corridors reporting `prior_mean = 0.80` min/mile with an even tighter `prior_sd = 0.15` (`prior_prec = 44.44`). Fill the two `____` blanks to compute `post_var` and `post_mean` from `prior_prec`, `data_prec`, `prior_mean`, and `b_hat`, then run to watch the decision probability shift down from 89.8% (weak prior) and 74.4% (peer-city prior).

```r
# Compute the posterior variance and mean for a skeptical downtown prior N(0.80, 0.15)
b_hat <- 1.1702
se_b <- 0.13159
prior_mean <- 0.80
prior_sd <- 0.15
prior_prec <- 1 / prior_sd^2
data_prec <- 1 / se_b^2

post_var <- ____
post_mean <- ____
post_sd <- sqrt(post_var)

set.seed(7)
draws_down <- rnorm(10000, mean = post_mean, sd = post_sd)
round(c(post_mean = post_mean, post_sd = post_sd, prob = mean(draws_down > 1.0)), 3)
round(quantile(draws_down, c(0.025, 0.975)), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(post_var|post_mean|prior_prec|data_prec|prior_mean|b_hat)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bpost_var\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*post_var[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_var[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(prior_prec|data_prec)\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\b(prior_prec|data_prec|prior_mean|b_hat)\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\3[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_var[ \\t]*(?:<-|=)[ \\t]*(?:(?:1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1[ \\t]*[)]|-1))|[(][ \\t]*(?:(?:1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*\\^[ \\t]*(?:[(][ \\t]*-1[ \\t]*[)]|-1)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*post_mean[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:post_var|(?:1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\*[ \\t]*[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*(?:post_var|[(][ \\t]*1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|(?:(?:post_var[ \\t]*\\*[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])|(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|prior_mean[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*\\+[ \\t]*(?:post_var[ \\t]*\\*[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|b_hat[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*b_hat)|(?:post_var[ \\t]*\\*[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|b_hat[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*b_hat)[ \\t]*\\+[ \\t]*(?:post_var[ \\t]*\\*[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])|(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|prior_mean[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_mean))|(?:(?:(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*prior_mean|prior_mean[ \\t]*\\*[ \\t]*(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*b_hat|b_hat[ \\t]*\\*[ \\t]*(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))|(?:(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*b_hat|b_hat[ \\t]*\\*[ \\t]*(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*prior_mean|prior_mean[ \\t]*\\*[ \\t]*(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))))|[(][ \\t]*(?:(?:(?:post_var|(?:1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\*[ \\t]*[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)]|[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)][ \\t]*\\*[ \\t]*(?:post_var|[(][ \\t]*1(?:\\.0*)?[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\+[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)]))[ \\t]*[)][ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|(?:(?:post_var[ \\t]*\\*[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])|(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|prior_mean[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*\\+[ \\t]*(?:post_var[ \\t]*\\*[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|b_hat[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*b_hat)|(?:post_var[ \\t]*\\*[ \\t]*(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])|(?:(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)|[(][ \\t]*(?:b_hat[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*b_hat)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|b_hat[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*data_prec|data_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*b_hat)[ \\t]*\\+[ \\t]*(?:post_var[ \\t]*\\*[ \\t]*(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])|(?:(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)|[(][ \\t]*(?:prior_mean[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*prior_mean)[ \\t]*[)])[ \\t]*\\*[ \\t]*post_var|prior_mean[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_prec|prior_prec[ \\t]*\\*[ \\t]*post_var[ \\t]*\\*[ \\t]*prior_mean))|(?:(?:(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*prior_mean|prior_mean[ \\t]*\\*[ \\t]*(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*b_hat|b_hat[ \\t]*\\*[ \\t]*(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))|(?:(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*b_hat|b_hat[ \\t]*\\*[ \\t]*(?:data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*data_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)]))[ \\t]*\\+[ \\t]*(?:(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])[ \\t]*\\*[ \\t]*prior_mean|prior_mean[ \\t]*\\*[ \\t]*(?:prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)]|[(][ \\t]*prior_prec[ \\t]*/[ \\t]*[(][ \\t]*(?:prior_prec[ \\t]*\\+[ \\t]*data_prec|data_prec[ \\t]*\\+[ \\t]*prior_prec)[ \\t]*[)][ \\t]*[)])))))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Nice work. Under the skeptical N(0.80, 0.15) prior, the posterior drops to 1.009 (SD 0.099) and the probability of beating 1.0 sinks to 54.0%, barely above a coin flip.","no":"Invert the summed precisions for post_var using 1 / (prior_prec + data_prec), then multiply post_var by the sum of each mean times its own precision."}
::hint Total posterior precision equals prior_prec + data_prec; variance is 1 divided by that sum.
::hint Multiply each mean by its own precision, add them, and multiply by post_var.
::solution
```r
# Compute the posterior variance and mean for a skeptical downtown prior N(0.80, 0.15)
b_hat <- 1.1702
se_b <- 0.13159
prior_mean <- 0.80
prior_sd <- 0.15
prior_prec <- 1 / prior_sd^2
data_prec <- 1 / se_b^2

post_var <- 1 / (prior_prec + data_prec)
post_mean <- post_var * (prior_mean * prior_prec + b_hat * data_prec)
post_sd <- sqrt(post_var)

set.seed(7)
draws_down <- rnorm(10000, mean = post_mean, sd = post_sd)
round(c(post_mean = post_mean, post_sd = post_sd, prob = mean(draws_down > 1.0)), 3)
round(quantile(draws_down, c(0.025, 0.975)), 3)
```

=== step === concept
## Compare All Four Fits Side by Side

Putting every fit in one table makes both lessons clear at a glance. Weak priors match `lm()` closely while unlocking direct probability answers; stronger priors pull the slope toward prior evidence and shrink its uncertainty.

| Model | Slope estimate | Spread (SE or SD) | 95% interval | P(slope above 1.0) |
|---|---|---|---|---|
| `lm()` ordinary regression | 1.170 | 0.132 | [0.877, 1.463] | Not given |
| Bayesian weak `N(0, 10)` | 1.170 | 0.132 | [0.910, 1.428] | 89.8% |
| Bayesian peer-city `N(0.85, 0.20)` | 1.073 | 0.110 | [0.856, 1.289] | 74.4% |
| Bayesian downtown `N(0.80, 0.15)` | 1.009 | 0.099 | [0.816, 1.207] | 54.0% |

Notice why stating your prior openly matters to the city council: with 12 corridors, the same data supports anywhere from an **89.8%** chance to a **54.0%** chance of clearing the bar depending on which outside evidence belongs in the decision.

=== step === quiz
## Check the Four-Fit Pattern

Fill each blank with the word that summarizes how Bayesian linear regression compares to `lm()`.

::fill-blank {"gate":true, "prompt":"With a weak prior, the Bayesian slope matches ___ closely. Adding an informative prior shifts the posterior toward the ___ and shrinks its ___. Once you draw posterior slopes, the mean of draws above 1 gives a direct ___.", "blanks":["OLS","prior","spread","probability"], "bank":["OLS","prior","spread","probability","sample size","intercept"], "ok":"All four fit cleanly. Weak priors echo OLS, informative priors pull and tighten the posterior, and posterior draws turn thresholds into direct probabilities.", "no":"Think about the table you just read: weak priors match lm() (OLS), informative priors pull toward themselves and tighten SD (spread), and mean() over a greater-than-1 test computes a probability."}
::hint The first blank names the ordinary regression method lm() fits.
::hint The last blank is the quantity an lm() confidence interval cannot give directly.

=== step === concept
## Why Fixed Noise Narrows the Interval

Look back at the four-fit table: the weak-prior Normal interval `[0.910, 1.428]` is slightly narrower than `lm()`'s `[0.877, 1.463]`. Why? Our simple update treated the corridor residual noise as known and fixed at `1.377` minutes, so it left out uncertainty about the noise itself on just 12 corridors.

Instead of holding noise fixed, put a standard noninformative prior on the intercept, slope, and unknown noise so the model avoids favoring any particular noise size before seeing the data. That yields an exact Student-t posterior with `df = nrow(corridors) - 2 = 10` degrees of freedom (`12` corridors minus `2` estimated parameters: intercept and slope).

A Student-t curve has **heavier tails** than a Normal bell: it places slightly more probability in the outer edges, widening the interval to reflect that extra noise uncertainty.

| Residual noise assumption | Posterior shape | Tail behavior |
|---|---|---|
| Fixed at `1.377` minutes | Normal (`mean = b_hat`, `sd = se_b`) | Thinner tails (`[0.910, 1.428]`) |
| Unknown (`sigma` estimated from 12 corridors) | Student-t (`df = 10`) | Wider, heavier tails |

=== step === concept
## Scaling Student-t Draws with rt()

To sample from that Student-t posterior in base R, use `rt()`, R's random generator for a standard Student-t curve centered at `0`. Unlike `rnorm()`, `rt()` has no `mean` or `sd` arguments.

Multiply each draw by `se_b` to scale it and add `b_hat` to shift the center: `b_hat + se_b * rt(10000, df = nrow(corridors) - 2)`. For instance, if `rt()` returns `-1.0`, the scaled slope is `1.1702 + 0.13159 * (-1.0) = 1.039`.

| Noise assumption | Base R draw expression |
|---|---|
| Fixed noise (Normal) | `rnorm(10000, mean = b_hat, sd = se_b)` |
| Unknown noise (Student-t) | `b_hat + se_b * rt(10000, df = nrow(corridors) - 2)` |

=== step === concept
## Check the Student-t Draws in Base R

Run this side-by-side comparison to see how accounting for unknown residual noise widens the interval and shifts the break-even probability on the 12 bus corridors.

```r
# Compare fixed-noise Normal draws against exact noninformative Student-t(10) draws
corridors <- data.frame(
  express_miles = c(2.0, 2.8, 3.5, 4.2, 5.0, 5.8, 6.6, 7.5, 8.4, 9.5, 10.6, 11.8),
  minutes_saved = c(2.1, 4.6, 5.1, 3.4, 7.4, 6.2, 6.8, 11.1, 8.2, 12.6, 11.9, 14.5)
)
fit <- lm(minutes_saved ~ express_miles, data = corridors)
b_hat <- coef(fit)[["express_miles"]]
se_b <- summary(fit)$coefficients["express_miles", "Std. Error"]

set.seed(42)
draws_norm <- rnorm(10000, mean = b_hat, sd = se_b)
set.seed(42)
draws_t <- b_hat + se_b * rt(10000, df = nrow(corridors) - 2)
cat("Normal (fixed noise):\n")
round(quantile(draws_norm, c(0.025, 0.975)), 3)
round(mean(draws_norm > 1.0), 3)
cat("Student-t (unknown noise):\n")
round(quantile(draws_t, c(0.025, 0.975)), 3)
round(mean(draws_t > 1.0), 3)
#> Normal (fixed noise):
#>  2.5% 97.5% 
#> 0.910 1.428 
#> [1] 0.899
#> Student-t (unknown noise):
#>  2.5% 97.5% 
#> 0.877 1.464 
#> [1] 0.883
```

Notice the tiny gap from the earlier weak-prior block (`0.898` vs. `0.899`): here `lm()` supplies unrounded `b_hat` and `se_b` with no prior pull, nudging the rounded share by `0.001` (only `3` draws out of `10,000` crossing the rounding boundary).

Accounting for unknown noise widens the 95% credible interval back to **[0.877, 1.464]**, virtually matching `lm()` (within 0.001 simulation noise), and lowers the break-even probability slightly to **88.3%**.

In real projects with multiple predictors, unknown noise, or non-linear terms, packages such as `brms` automate this posterior sampling without needing closed-form formulas.

=== step === quiz
## Order the Bayesian Regression Steps

Arrange the workflow in the order you build and read a Bayesian slope estimate.

::reorder {"gate":true, "prompt":"Drag the four steps into logical order from start to decision.", "ok":"Right order: state the prior, estimate the likelihood from data, combine precisions into the posterior, then draw slopes to answer the decision question.", "no":"Begin with what you believe before seeing these 12 corridors, then bring in the corridor data, blend both, and end by summarizing posterior draws."}
- State a prior mean and SD for the slope before checking these corridors
- Fit the data likelihood using the observed slope and standard error
- Combine prior precision and data precision into the posterior mean and SD
- Draw posterior slopes to compute credible intervals and threshold probabilities
::hint You cannot blend prior and data until both the prior and the likelihood are specified.

=== step === quiz
## Advise the Transit Council Chair

The council chair looks at the weak-prior 95% credible interval `[0.910, 1.428]` and asks: "So there is a 95% chance the new bus lanes beat our 1.0 minute-per-mile bar, right?" Which reply is right?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Clear and accurate. Because 1.0 sits inside [0.910, 1.428], you must check the share of posterior slopes above 1.0 directly, and disclose how outside priors shift that probability.", "no":"Check whether 1.0 sits inside [0.910, 1.428]. If values below 1.0 are inside the interval, the chance of beating 1.0 must be lower than 95%, and it depends on the prior."}
- Yes. Any 95% interval whose mean exceeds 1.0 gives a 95% chance of clearing 1.0.
- No. Neither Bayesian nor frequentist models can compute a probability that a slope exceeds 1.0.
- No. The interval dips below 1.0; the chance of beating 1.0 is about 90% under the weak prior and 74% with peer-city evidence.
- Yes, as long as we keep the residual noise fixed at 1.377 minutes.
::hint Remember our direct posterior counts: 0.898 for the weak prior and 0.744 for the peer-city prior.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Johnson, A. A., Ott, M. Q., and Dogucu, M. [Bayes Rules! An Introduction to Applied Bayesian Modeling](https://www.bayesrulesbook.com/) (open-access textbook covering priors, likelihoods, posteriors, and Bayesian regression).
- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., and Rubin, D. B. [Bayesian Data Analysis, 3rd Edition](https://stat.columbia.edu/~gelman/book/) (official book page with full-text PDF and R resources).
- McElreath, R. [Statistical Rethinking](https://xcelab.net/rm/statistical-rethinking/) (companion lectures, datasets, and code translations for Bayesian modeling in R).
- R Core Team. [Fitting Linear Models: stats::lm Documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html) (official manual for ordinary least squares estimation in base R).

=== step === complete
## What You Can Now Do

You can refit a simple linear regression in Bayesian terms using pure base R, see why a weak prior recovers nearly the same slope as `lm()`, and explain why a posterior distribution gives direct probability statements that a frequentist confidence interval cannot.

You can also blend prior and data precisions, draw posterior slopes with `rnorm()`, read a 95% credible interval with `quantile()`, and calculate decision-threshold probabilities with `mean(draws > threshold)`. Next up in the course, you will extend this exact idea across multiple groups to see how partial pooling shrinks noisy estimates.
