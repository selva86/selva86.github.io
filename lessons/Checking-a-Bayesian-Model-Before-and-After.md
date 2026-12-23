---
title: "Bayesian Data Analysis Lesson 5: Prior and Posterior Predictive Checks"
description: "Simulate fake data from a Bayesian model before fitting and after updating to catch absurd priors, overdispersion, and excess zeros in base R."
catalog_blurb: "Catch bad priors and misfitting models using simulated data checks"
post_type: "LESSON"
curriculum_id: "4.110.5"
course_id: "res-bayes"
course_title: "Bayesian Data Analysis"
course_lesson: "5"
course_total: "8"
course_landing: "Bayesian-Data-Analysis-Course.html"
course_prev: "Partial-Pooling-and-the-Shrinkage-It-Buys.html"
course_next: "Comparing-Models-by-Predictive-Accuracy.html"
lesson_access: "pro"
target_minutes: "13"
webr: true
mathjax: false
---

=== step === cover
## Prior and Posterior Predictive Checks

<img src="www/lesson-scenes/Checking-a-Bayesian-Model-Before-and-After.svg" alt="Flat editorial illustration of a small harbor ferry on waves beside a logbook clipboard and magnifying glass" class="lesson-scene-img">

The crew manager at Alder Bay Ferry needs to decide whether to schedule a standby deckhand on busy mornings. That call depends on how often a day turns into a crunch day with 5 or more late sailings.

Alder Bay runs 12 scheduled sailings every day. Over the last 40 days, the harbor analyst logged how many sailings arrived more than 10 minutes late each day, then fit a Gamma-Poisson model.

The model reports a calm posterior average of 1.39 delays per day, which sounds reassuring (as if most days had 0 to 3 late sailings). Yet the real 40-day log had 24 completely smooth zero-delay days alongside 6 crunch days with 5 to 8 late sailings. How can you catch impossible assumptions before you see the data and spot a misfitting model after you update it?

=== step === concept
## A Generative Model Works in Reverse

Suppose you guess that tomorrow's delay rate is 2 delayed sailings per day (`lambda = 2`). You do not have to wait for tomorrow's ferry log to see what that model believes: you can ask R to invent 4 fake days.

```r
# Simulate 4 fake daily delay counts at rate lambda = 2
set.seed(7)
rpois(4, lambda = 2)
#> [1] 6 1 0 0
```

That output shows four invented days: one day had 6 delays, one had 1, and two had 0. Normally fitting works backward from observed data to an unknown rate; here a **generative model** runs forward (the reverse of fitting), turning a rate into fake observations on the exact same scale as real ferry logs.

<img src="www/lesson-diagrams/Checking-a-Bayesian-Model-Before-and-After/predictive-loop.svg" alt="Two-row workflow diagram showing prior predictive checks before seeing data and posterior predictive checks after updating with the 40-day ferry log" class="lesson-diagram">

That forward habit gives you two distinct checks: one before you touch the real data, and one after you update the model.

=== step === concept
## When a Flat-Sounding Prior Breaks Reality

Start with the first check, before touching any real data. Alder Bay runs 12 sailings a day, so daily delays must stay between 0 and 12.

Suppose a teammate wants a safe, vague starting guess and picks `lambda ~ Gamma(shape = 1, rate = 0.05)` because its curve spreads thinly across a wide range. A Gamma distribution has mean `shape / rate`, which here is `1 / 0.05 = 20` delays a day.

Before fitting any data, ask what that prior says real logs should look like:

- **Physical limit:** A 12-sailing ferry can never log more than 12 late sailings in a day.
- **Prior center:** An average rate of 20 delays per day already sits above the daily schedule.
- **Hidden cost:** A "neutral" flat-looking curve can quietly favor impossible worlds before the data even speaks.

=== step === concept
## Simulating 4,000 Fake Days from That Prior

To test `Gamma(1, 0.05)` in real ferry-log units, draw 4,000 candidate rates from the prior and simulate one fake day for each rate. Three short R details power the summary below:

- `lambda = lam_bad` pairs each of the 4,000 fake days with its own sampled rate.
- `unname()` strips the `95%` label that `quantile()` attaches to its result.
- `mean(y_bad > 12)` treats `TRUE`/`FALSE` as `1`/`0`, giving the fraction of days above 12.

```r
# Prior predictive check for a wide Gamma(1, 0.05) prior
set.seed(42)
lam_bad <- rgamma(4000, shape = 1, rate = 0.05)
y_bad <- rpois(4000, lambda = lam_bad)
c(
  median = median(y_bad),
  q95 = unname(quantile(y_bad, 0.95)),
  max = max(y_bad),
  share_over_12 = round(mean(y_bad > 12), 3)
)
#>        median           q95           max share_over_12 
#>        14.000        61.000       209.000         0.536
```

Read those four numbers against the 12-sailing limit: the median fake day hits `14` delays, the 95th percentile reaches `61`, the worst simulated day logs `209` delays, and `53.6%` of fake days exceed 12 sailings. That "neutral" prior pushes hard toward physically impossible schedules.

Drawing candidate rates from the prior, passing them into the likelihood to generate fake observations, and inspecting them before fitting any real data is a **prior predictive check**.

=== step === quiz
## Predict a Tighter Prior Check

Now switch to `Gamma(shape = 2, rate = 1)`, which has mean `2 / 1 = 2` delays per day. Before running it, predict roughly what fraction of 4,000 simulated days will exceed 12 delays.

::predict {"correct":1, "gate":true, "code":"set.seed(12)\nround(mean(rpois(4000, rgamma(4000, shape = 2, rate = 1)) > 12), 4)", "ok":"Right! With mean 2 delays per day, simulated counts stay almost entirely inside 0 to 12, giving 0.0022 (about 0.2%) above 12.", "no":"Remember the Gamma mean is shape / rate = 2 / 1 = 2 delays per day. Most Poisson draws around 2 sit well below 12."}
- About 0.002 (roughly 0.2%)
- About 0.15 (roughly 15%)
- About 0.50 (roughly 50%)
::hint Compute the prior mean first: shape divided by rate is 2 / 1 = 2.
::hint A Poisson centered near 2 puts almost all of its probability below 12.

=== step === concept
## Tightening the Prior to Match Domain Reality

Let us inspect the full summary of `Gamma(shape = 2, rate = 1)` using the exact same simulation seed (`42`) as the `Gamma(1, 0.05)` check. Switching from seed `12` on the previous step to seed `42` accounts for the slight Monte Carlo difference from `0.0022` to `0.0013` (both under `0.2%`).

```r
# Prior predictive check for a domain-grounded Gamma(2, 1) prior
set.seed(42)
lam_good <- rgamma(4000, shape = 2, rate = 1)
y_good <- rpois(4000, lambda = lam_good)
c(
  median = median(y_good),
  q95 = unname(quantile(y_good, 0.95)),
  max = max(y_good),
  share_over_12 = round(mean(y_good > 12), 4)
)
#>        median           q95           max share_over_12 
#>        1.0000        6.0000       17.0000        0.0013
```

The share of impossible days drops from `53.6%` to `0.13%` (exactly 5 fake days out of 4,000), and 95% of days stay at 6 delays or fewer.

Notice a small, honest tradeoff: a Poisson distribution has no hard ceiling at 12, so a tiny tail draw like 17 can still appear. The goal of a prior predictive check is not perfection; it is catching priors that put big mass on nonsense.

=== step === concept
## Why Prior Parameters Fool the Eye

You might wonder why we bother simulating fake days instead of just glancing at the prior's center. Parameters often look reasonable right up until a nonlinear step stretches their tails.

Because a rate cannot be negative, analysts sometimes put a prior on its logarithm (`log_rate`) and convert back with `exp()` (a habit you will meet again in regression models).

With `log_rate ~ Normal(mean = 0, sd = 2)`, symmetry puts half the draws below `0` and half above, so the median rate is `exp(0) = 1` delay per day, which sounds ideal for Alder Bay Ferry.

Yet exponentiating stretches big draws fast: `log_rate = 4` (two standard deviations above 0) turns into `exp(4) = 54.6` (about `55` delays a day).

```r
# Prior predictive check for Normal(0, 2) on the log delay rate
set.seed(42)
log_rate <- rnorm(4000, mean = 0, sd = 2)
y_log <- rpois(4000, lambda = exp(log_rate))
c(
  median_rate = exp(0),
  median_y = median(y_log),
  q95 = unname(quantile(y_log, 0.95)),
  max = max(y_log),
  share_over_12 = round(mean(y_log > 12), 3)
)
#>   median_rate      median_y           q95           max share_over_12 
#>         1.000         1.000        26.000      1351.000         0.106
```

Even with a median of 1 delay a day, exponentiating wide draws puts the 95th percentile at `q95 = 26` delays, pushes `10.6%` of simulated days past 12 sailings, and spikes up to 1,351 delays. Always check priors in observable data units, not only in parameter units.

=== step === quiz
## Name the Two Prior Check Steps

Complete the sentence describing how a prior predictive check works.

::fill-blank {"gate":true, "prompt":"To run a prior predictive check, you first draw candidate rates from the ___ and then simulate fake observations from the ___ before fitting the real data.", "blanks":["prior","likelihood"], "bank":["prior","likelihood","posterior","mean"], "ok":"Exactly right. Draw parameters from the prior, then run them through the likelihood to generate fake observations.", "no":"Before seeing data you do not have a posterior yet. Start with the prior for rates, then use the likelihood for fake counts."}
::hint You have not opened the 40-day ferry log yet, so one of the four choices is not available.
::hint In our code, rgamma() plays the first role and rpois() plays the second.

=== step === tryit
## Run Your Own Prior Predictive Check

Test a candidate prior `Gamma(shape = 3, rate = 0.2)` on Alder Bay Ferry's 12-sailing schedule. Fill in the three blanks using `rgamma()`, `rpois()`, and `mean()` to compute the share of simulated days with more than 12 delays.

```r
# Check Gamma(shape = 3, rate = 0.2) before seeing any data
set.seed(11)
n_draws <- 4000

# 1. Draw candidate daily delay rates from Gamma(shape = 3, rate = 0.2)
lam_try <- ____

# 2. Simulate one fake daily delay count for each rate
y_try <- ____

# 3. Compute the share of impossible days (more than 12 delays)
share_over_12 <- ____
round(share_over_12, 3)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lam_try[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lam_try[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_try[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_try[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*share_over_12[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_try[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\blam_try\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*lam_try[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\by_try\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_try[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*lam_try[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?rgamma[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n_draws|4000L?)[ \\t]*,[ \\t]*(?:(?:shape[ \\t]*=[ \\t]*)?3(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:(?:rate[ \\t]*=[ \\t]*)?(?:0?\\.20*|1(?:\\.0+)?[ \\t]*/[ \\t]*5(?:\\.0+)?)|scale[ \\t]*=[ \\t]*5(?:\\.0+|L)?)|(?:rate[ \\t]*=[ \\t]*(?:0?\\.20*|1(?:\\.0+)?[ \\t]*/[ \\t]*5(?:\\.0+)?)|scale[ \\t]*=[ \\t]*5(?:\\.0+|L)?)[ \\t]*,[ \\t]*shape[ \\t]*=[ \\t]*3(?:\\.0+|L)?)|shape[ \\t]*=[ \\t]*3(?:\\.0+|L)?[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*(?:n_draws|4000L?)[ \\t]*,[ \\t]*(?:(?:rate[ \\t]*=[ \\t]*)?(?:0?\\.20*|1(?:\\.0+)?[ \\t]*/[ \\t]*5(?:\\.0+)?)|scale[ \\t]*=[ \\t]*5(?:\\.0+|L)?)|(?:rate[ \\t]*=[ \\t]*(?:0?\\.20*|1(?:\\.0+)?[ \\t]*/[ \\t]*5(?:\\.0+)?)|scale[ \\t]*=[ \\t]*5(?:\\.0+|L)?)[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n_draws|4000L?))|(?:rate[ \\t]*=[ \\t]*(?:0?\\.20*|1(?:\\.0+)?[ \\t]*/[ \\t]*5(?:\\.0+)?)|scale[ \\t]*=[ \\t]*5(?:\\.0+|L)?)[ \\t]*,[ \\t]*(?:n[ \\t]*=[ \\t]*(?:n_draws|4000L?)[ \\t]*,[ \\t]*shape[ \\t]*=[ \\t]*3(?:\\.0+|L)?|shape[ \\t]*=[ \\t]*3(?:\\.0+|L)?[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n_draws|4000L?)))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*y_try[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?rpois[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:n_draws|4000L?|length[(][ \\t]*lam_try[ \\t]*[)])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam_try|lambda[ \\t]*=[ \\t]*lam_try[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:n_draws|4000L?|length[(][ \\t]*lam_try[ \\t]*[)]))[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:(?:base::)?round[(][ \\t]*)?(?:(?:base::)?(?:unname|as\\.numeric)[(][ \\t]*)?(?:(?:base::)?(?:mean[(][ \\t]*(?:(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)|[(][ \\t]*(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|sum[(][ \\t]*(?:(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)|[(][ \\t]*(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:y_try[ \\t]*>(?:[ \\t]*12(?:\\.0+|L)?|=[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*<|3(?:\\.0+|L)?[ \\t]*<=)[ \\t]*y_try)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n_draws|4000L?|length[(][ \\t]*y_try[ \\t]*[)]))|1(?:\\.0+)?[ \\t]*-[ \\t]*(?:base::)?(?:mean[(][ \\t]*(?:(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)|[(][ \\t]*(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|sum[(][ \\t]*(?:(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)|[(][ \\t]*(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:y_try[ \\t]*<(?:=[ \\t]*12(?:\\.0+|L)?|[ \\t]*13(?:\\.0+|L)?)|1(?:2(?:\\.0+|L)?[ \\t]*>=|3(?:\\.0+|L)?[ \\t]*>)[ \\t]*y_try)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n_draws|4000L?|length[(][ \\t]*y_try[ \\t]*[)])))(?:[ \\t]*[)])?(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*L?[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:base::)?round[(](?![^#\\n;]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?!(?:base::)?round[(])[^#\\n;]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:(?:base::)?round[(][ \\t]*|(?!(?:base::)?round[(]))(?:base::)?(?:unname|as\\.numeric)[(][^#\\n;]*(?:sum[(][^#\\n;]*/[ \\t]*(?:n_draws|4000L?|length[(][ \\t]*y_try[ \\t]*[)])|mean[(](?:[^#\\n;]*(?:TRUE|T)[ \\t]*[)]|[ \\t]*(?:[^(#\\n;,()]+[ \\t]*[)]|[(][ \\t]*[^(#\\n;,()]+[ \\t]*[)][ \\t]*[)]|[(][ \\t]*[(][ \\t]*[^(#\\n;,()]+[ \\t]*[)][ \\t]*[)][ \\t]*[)])))(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*L?[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*share_over_12[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:(?:base::)?round[(][ \\t]*|(?!(?:base::)?round[(]))(?!(?:base::)?(?:unname|as\\.numeric)[(])[^#\\n;]*(?:sum[(][^#\\n;]*/[ \\t]*(?:n_draws|4000L?|length[(][ \\t]*y_try[ \\t]*[)])[ \\t]*[)]|mean[(](?:[^#\\n;]*(?:TRUE|T)[ \\t]*[)][ \\t]*[)]|[ \\t]*(?:[^(#\\n;,()]+[ \\t]*[)][ \\t]*[)]|[(][ \\t]*[^(#\\n;,()]+[ \\t]*[)][ \\t]*[)][ \\t]*[)]|[(][ \\t]*[(][ \\t]*[^(#\\n;,()]+[ \\t]*[)][ \\t]*[)][ \\t]*[)][ \\t]*[)])))(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9]\\d*L?[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work! Gamma(3, 0.2) produces 0.53 (53%) impossible days above 12 sailings, so you would reject this prior before fitting.", "no": "Check all three lines: draw n_draws values with rgamma(..., shape = 3, rate = 0.2), pass lam_try to rpois(), and take the mean of testing whether y_try is greater than 12."}
::hint For line 1, pass n_draws, shape = 3, and rate = 0.2 (not scale = 0.2) to rgamma().
::hint For line 3, a logical test checking whether y_try is greater than 12 turns into TRUE/FALSE values whose mean() is that fraction.
::solution
```r
# Check Gamma(shape = 3, rate = 0.2) before seeing any data
set.seed(11)
n_draws <- 4000

# 1. Draw candidate daily delay rates from Gamma(shape = 3, rate = 0.2)
lam_try <- rgamma(n_draws, shape = 3, rate = 0.2)

# 2. Simulate one fake daily delay count for each rate
y_try <- rpois(n_draws, lambda = lam_try)

# 3. Compute the share of impossible days (more than 12 delays)
share_over_12 <- mean(y_try > 12)
round(share_over_12, 3)
#> [1] 0.53
```

=== step === widget
## Meet the Real 40-Day Ferry Log

Now we move from before the data to after the data. Alder Bay's 40-day log records `55` total delayed sailings, giving a sample mean of `1.375` delays per day.

Toggle between `bar` and `line` below to inspect how many days landed at each delay count from 0 to 8 (`line` highlights the steep drop from 24 calm days at 0 down to 1 day at 3 and 4 delays, then the bumpy tail from 5 to 8), and press Run to draw the live chart.

::widget chart-plotter {"data":[{"x":0,"y":24},{"x":1,"y":5},{"x":2,"y":3},{"x":3,"y":1},{"x":4,"y":1},{"x":5,"y":2},{"x":6,"y":2},{"x":7,"y":1},{"x":8,"y":1}],"geoms":["bar","line"],"x":"delays","y":"days"}

Look at that two-part shape: a towering bar of `24` calm days at zero delays (`60%` of the log), followed by a long lumpy tail stretching out to `8` delays on foggy mornings.

=== step === concept
## Update the Model and Simulate Replicated Logs

Using our grounded prior `Gamma(2, 1)` and conjugate Gamma-Poisson updating on `n = 40` days totaling `55` delays, the posterior is `Gamma(2 + 55, 1 + 40) = Gamma(57, 41)` (posterior mean `1.39` delays per day).

In a **posterior predictive check (PPC)**, each simulation draw picks one posterior rate `lam_post[i]` and then generates a full **replicated dataset** of `40` days (`y_rep`); matching `n = 40` puts every simulated summary on the same scale as the real log. Below, `numeric(n_sim)` pre-allocates `2,000` zero slots to fill inside the loop.

```r
# Simulate 2,000 replicated 40-day logs and record each mean
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_mean <- numeric(n_sim)
for (i in 1:n_sim) {
  y_rep <- rpois(40, lambda = lam_post[i])
  rep_mean[i] <- mean(y_rep)
}
c(obs_mean = mean(ferry_delays), rep_q05 = unname(quantile(rep_mean, 0.05)),
  rep_median = median(rep_mean), rep_q95 = unname(quantile(rep_mean, 0.95)))
#>   obs_mean    rep_q05 rep_median    rep_q95 
#>      1.375      0.975      1.375      1.850
```

Here `obs_mean = 1.375` sits right in the center of the simulated 90% range from `rep_q05 = 0.975` to `rep_q95 = 1.850`, matching `rep_median = 1.375`. We saved one summary number per simulated log (`mean(y_rep)`), called a **test statistic**.

=== step === quiz
## Order the Posterior Predictive Check Steps

Put the four steps of a posterior predictive check in the exact order they run.

::reorder {"gate":true, "prompt":"Drag the steps into the order you run them after collecting the 40-day ferry log.", "ok":"Spot on! Update first, sample a posterior rate, generate a full n = 40 replicate, then summarize and repeat.", "no":"Think about what each line in our R loop needs before it can run."}
- Update the prior with the observed 40-day log to get Gamma(57, 41)
- Draw a candidate rate lambda from the posterior distribution
- Simulate a full 40-day replicated dataset with rpois(40, lambda)
- Compute the test statistic on the replicate and repeat the draw-simulate-summarize cycle 2,000 times
::hint You cannot draw from the posterior until you combine the prior with the observed data.
::hint Computing the test statistic happens at the end of each pass through the loop.

=== step === concept
## The Mean Blind Spot and the PPC p-Value

Across our 2,000 simulated 40-day means (`rep_mean`), `52.2%` were at least as large as the observed `1.375`. That share of simulated test statistics at least as large as the observed value is the **posterior predictive p-value (PPC p-value)**.

```r
# Compute the posterior predictive p-value for the 40-day mean
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_mean <- numeric(n_sim)
for (i in 1:n_sim) {
  rep_mean[i] <- mean(rpois(40, lambda = lam_post[i]))
}
c(ppc_p_mean = round(mean(rep_mean >= mean(ferry_delays)), 3))
#> ppc_p_mean 
#>      0.522
```

Here `ppc_p_mean = 0.522` sits right near `0.5`. Unlike a classic hypothesis test looking for `p` below `0.05` to declare a discovery, a PPC p-value checks model fit:

| PPC p-value | Meaning |
|---|---|
| Near `0.5` | Simulated logs match the observed summary |
| Near `0` or `1` | Signals a mismatch (observed sits far above or far below simulated logs) |

Why did the mean look spotless? Because the Poisson posterior already centers on the observed sample mean (`55 / 40 = 1.375`; posterior mean `1.39`), so fake logs from that posterior almost always pass a mean check. That blind spot hides the shape of the data.

=== step === concept
## Catching Overdispersion with Variance

A Poisson distribution has a strict built-in rule: its **variance must equal its mean**. At `lambda = 1.39`, a Poisson expects a variance near `1.39`.

Let us compute the variance of every replicated 40-day log using the same `for` loop and compare against the real ferry variance (`5.163`).

```r
# Posterior predictive check using variance (spread of daily delays)
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_var <- numeric(n_sim)
for (i in 1:n_sim) {
  y_rep <- rpois(40, lambda = lam_post[i])
  rep_var[i] <- var(y_rep)
}
c(obs_var = round(var(ferry_delays), 3), rep_median = round(median(rep_var), 3),
  rep_q95 = round(unname(quantile(rep_var, 0.95)), 3), rep_max = round(max(rep_var), 3),
  ppc_p_var = mean(rep_var >= var(ferry_delays)))
#>    obs_var rep_median    rep_q95    rep_max  ppc_p_var 
#>      5.163      1.328      2.102      3.276      0.000
```

The 2,000 simulated variances centered at `rep_median = 1.328` with 95th percentile `rep_q95 = 2.102`, and the largest reached only `3.276`. Not one came close to `5.163`, so `ppc_p_var = 0`. When real count data spreads far wider than the model allows, that mismatch is **overdispersion**.

<img src="www/lesson-diagrams/Checking-a-Bayesian-Model-Before-and-After/ppc-comparison.svg" alt="Two histograms of 2,000 posterior predictive replicates: mean delays centered right on the observed 1.375 with p equals 0.522, and variances clustered near 1.33 far below the observed 5.163 with p equals 0.000" class="lesson-diagram">

Read the two panels side by side: on the left, the observed mean `1.375` lands right in the middle (`p = 0.522`). On the right, the observed variance `5.163` sits far outside the entire simulated curve (`p = 0.000`).

=== step === quiz
## Why Did the Mean Pass While Variance Failed?

Our Poisson model passed the mean check (`p = 0.522`) yet completely failed the variance check (`p = 0.000`). What best explains that split?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct! Fitting a single rate parameter locks onto the mean, leaving the wide gap between calm days and foggy crunch days invisible until you check variance.", "no":"Think about what a Poisson likelihood controls directly and what constraint it forces between mean and variance."}
- 2,000 simulations were too few to estimate the mean accurately.
- The Poisson posterior centers on the observed mean, hiding extra spread from calm and foggy days.
- The Gamma(2, 1) prior forced the real data variance to exceed the mean.
::hint A prior never changes the variance of the already-collected 40-day ferry log.
::hint With 2,000 replicates, the median replicated mean matched 1.375 exactly.

=== step === concept
## Catching Excess Zeros

Overdispersion is not the only clue we can check. Start with the quiet side of the harbor log: how many days had zero delays? Inside the loop, `y_rep == 0` marks each zero-delay day as `TRUE` (counted as `1`), so `sum(y_rep == 0)` counts zero-delay days per replicate.

```r
# Posterior predictive check for zero-delay days
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_zeros <- numeric(n_sim)
for (i in 1:n_sim) {
  y_rep <- rpois(40, lambda = lam_post[i])
  rep_zeros[i] <- sum(y_rep == 0)
}
c(obs_zeros = sum(ferry_delays == 0), rep_zeros_med = median(rep_zeros),
  ppc_p_zeros = mean(rep_zeros >= sum(ferry_delays == 0)))
#>     obs_zeros rep_zeros_med   ppc_p_zeros 
#>       24.0000       10.0000        0.0005
```

The real log recorded `24` calm zero-delay days against a simulated median of `10` (`ppc_p_zeros = 0.0005`). When a count dataset has far more zeros than the model predicts, that mismatch is **excess zeros**.

=== step === quiz
## Estimate the Poisson Expected Zero Days

Let us check whether quick math matches the simulation. On Alder Bay Ferry's Poisson model (`lambda = 57 / 41`, about `1.39`), a single day has probability (from the Poisson formula at zero) `exp(-1.39) = 0.249` (about 25%) of zero delays, so expected zero days across 40 days is `40 * exp(-1.39)`.

::slider-guess {"gate":true, "min":0, "max":30, "step":1, "start":18, "answer":10, "tol":2, "label":"Out of 40 days, about how many zero-delay days does 40 times exp(-1.39) give?", "unit":" days", "ok":"Spot on! 40 times 0.249 is 9.96 (about 10 zero-delay days), matching the simulated median of 10 and far below the 24 real zero-delay days.", "no":"Multiply 40 days by 0.249 to double-check the simulation median of 10."}
::hint About one quarter (0.25) of 40 days is expected to have zero delays.
::hint Divide 40 by 4 to get a quick mental estimate.

=== step === concept
## Catching Worst-Day Maximum and 5+ Crunch Days

Now check the stormy tail that drives standby-deckhand staffing. Using the same loop with separate storage vectors, track each replicate's worst day (`max(y_rep)`) and its count of 5+ delay crunch days (`sum(y_rep >= 5)`).

```r
# Posterior predictive checks for worst-day maximum and 5+ crunch days
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_max <- numeric(n_sim)
rep_5plus <- numeric(n_sim)
for (i in 1:n_sim) {
  y_rep <- rpois(40, lambda = lam_post[i])
  rep_max[i] <- max(y_rep)
  rep_5plus[i] <- sum(y_rep >= 5)
}
c(obs_max = max(ferry_delays), rep_max_med = median(rep_max),
  ppc_p_max = mean(rep_max >= max(ferry_delays)),
  obs_5plus = sum(ferry_delays >= 5), rep_5plus_med = median(rep_5plus),
  rep_5plus_mean = round(mean(rep_5plus), 2),
  ppc_p_5plus = mean(rep_5plus >= sum(ferry_delays >= 5)))
#>        obs_max    rep_max_med      ppc_p_max      obs_5plus  rep_5plus_med 
#>         8.0000         4.0000         0.0035         6.0000         0.0000 
#> rep_5plus_mean    ppc_p_5plus 
#>         0.5900         0.0000
```

The real worst day hit `8` delays against a simulated median of `4` (`ppc_p_max = 0.0035`). For 5+ crunch days, the simulated median is `0`, so we report `rep_5plus_mean = 0.59` to show the average count per 40-day log against `6` observed (`ppc_p_5plus = 0.0000`). That directly breaks the standby-deckhand decision.

=== step === concept
## What a Passing Check Looks Like

So far the Poisson failed on Alder Bay's foggy-day ferry log. To see what a passing check looks like with the exact same posterior-draw method, simulate a 40-day log that truly came from `Poisson(1.39)` and run our variance and zero checks on it.

```r
# Posterior predictive check on a true-Poisson 40-day log
set.seed(17)
y_ok <- rpois(40, lambda = 1.39)
set.seed(101)
n_sim <- 2000
lam_ok <- rgamma(n_sim, shape = 2 + sum(y_ok), rate = 1 + 40)
ok_var <- numeric(n_sim)
ok_zeros <- numeric(n_sim)
for (i in 1:n_sim) {
  y_rep <- rpois(40, lambda = lam_ok[i])
  ok_var[i] <- var(y_rep)
  ok_zeros[i] <- sum(y_rep == 0)
}
c(obs_var = round(var(y_ok), 3), rep_var_med = round(median(ok_var), 3),
  p_var = round(mean(ok_var >= var(y_ok)), 3),
  obs_zeros = sum(y_ok == 0), rep_zeros_med = median(ok_zeros),
  p_zeros = round(mean(ok_zeros >= sum(y_ok == 0)), 3))
#>       obs_var   rep_var_med         p_var     obs_zeros rep_zeros_med 
#>         1.333         1.436         0.590         9.000         9.000 
#>       p_zeros 
#>         0.528
```

Put that true Poisson log side by side with Alder Bay Ferry:

| 40-day log | Variance (median) | Variance p | Zeros (median) | Zeros p |
|---|---|---|---|---|
| True Poisson (`y_ok`) | `1.333` (`1.436`) | `0.590` | `9` (`9`) | `0.528` |
| Alder Bay Ferry | `5.163` (`1.328`) | `0.000` | `24` (`10`) | `0.0005` |

When the model matches how the data was generated, PPC p-values tend to stay away from `0` and `1` and cluster around `0.5` (here `0.590` and `0.528`).

=== step === quiz
## Match Each Check Clue to Its Meaning

Match each Alder Bay Ferry simulation finding to the exact diagnosis it signals.

::match {"gate":true, "prompt":"Pair each diagnostic output with what it tells you.", "pairs":[["53.6% of prior draws exceed 12 sailings","Prior generates physically impossible data"],["Observed mean p = 0.522 on a Poisson","Blind spot because the mean is fitted directly"],["Observed variance 5.16 vs. median 1.33","Overdispersion beyond the Poisson rule"],["24 zero days vs. 10 expected zeros","Excess zeros on calm, delay-free days"]], "ok":"Every clue matches its exact diagnosis, from bad prior scale to Poisson overdispersion and excess zeros.", "no":"Look at whether each clue happens before seeing data (prior) or checks mean, spread, or zero counts after updating."}
::hint Start with the one clue measured before opening the 40-day ferry log.
::hint Overdispersion shows up when variance is much larger than the model allows.

=== step === concept
## Reading Both Ends of the Tail

Earlier we noted that PPC p-values near `0` and near `1` both signal a mismatch. To see why, take Alder Bay's `24` observed zero-delay days and compare the upper tail (`>=`) with the opposite lower tail (`<=`).

Compute both tail probabilities on the same 2,000 replicates: `p_high` counts replicates at or above `24`, and `p_low` counts replicates at or below `24`.

```r
# Compare both tail directions for the 24 observed zero-delay days
ferry_delays <- c(0,0,1,0,6,0,0,2,0,5, 0,1,0,0,0,7,1,0,3,0,
                  0,0,4,0,1,0,0,8,2,0, 0,5,0,1,0,0,6,0,2,0)
set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_zeros <- numeric(n_sim)
for (i in 1:n_sim) {
  rep_zeros[i] <- sum(rpois(40, lambda = lam_post[i]) == 0)
}
c(
  p_high = mean(rep_zeros >= sum(ferry_delays == 0)),
  p_low = mean(rep_zeros <= sum(ferry_delays == 0))
)
#> p_high  p_low 
#>  5e-04  1e+00
```

In scientific notation, `5e-04` is `0.0005` and `1e+00` is `1`. Here 1 out of 2,000 replicates tied 24 (`1 / 2,000 = 0.0005`), and ties count in both `>=` and `<=`.

=== step === concept
## Underprediction vs. Overprediction

Alder Bay's model **underpredicts** zeros: the real log has `24` zero-delay days, while the model simulates about `10`. Now flip the picture: suppose you observe only `4` zero-delay days when a different model simulates about `20` zero-delay days. That model **overpredicts** zeros, so the two tail checks reverse direction.

| Case | `p_high`: `mean(rep >= obs)` | `p_low`: `mean(rep <= obs)` |
|---|---|---|
| Underprediction (Alder Bay: `24` observed vs. about `10` simulated) | Near `0` (here `0.0005`) | Near `1` (here `1`) |
| Overprediction (example: `4` observed vs. about `20` simulated) | Near `1` | Near `0` |

Either extreme points to which assumption to upgrade next: a Negative Binomial (which allows variance above the mean) for overdispersion, or a zero-inflated model (which adds extra probability for structural zeros) for excess zeros. Comparing competing models by predictive accuracy comes in a later lesson.

=== step === tryit
## Run a Posterior Predictive Zero Check

Complete the two blanks in this base R loop for Alder Bay Ferry's `Gamma(57, 41)` posterior: simulate a full 40-day replicated log inside the loop using `lam_post[i]`, then compute the PPC p-value for observing at least `obs_zeros` zero-delay days.

```r
# Posterior predictive check for zero-delay days (Gamma(57, 41) posterior)
ferry_delays <- c(
  0, 0, 1, 0, 6, 0, 0, 2, 0, 5,
  0, 1, 0, 0, 0, 7, 1, 0, 3, 0,
  0, 0, 4, 0, 1, 0, 0, 8, 2, 0,
  0, 5, 0, 1, 0, 0, 6, 0, 2, 0
)
obs_zeros <- sum(ferry_delays == 0)

set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_zeros <- numeric(n_sim)

for (i in 1:n_sim) {
  # 1. Simulate a full 40-day replicated log using lam_post[i]
  y_rep <- ____
  rep_zeros[i] <- sum(y_rep == 0)
}

# 2. Compute the PPC p-value (share of replicates with >= obs_zeros)
ppc_p_zeros <- ____
c(obs_zeros = obs_zeros, rep_median = median(rep_zeros), ppc_p = ppc_p_zeros)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ppc_p_zeros[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*ppc_p_zeros[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*y_rep[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*[;{]|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*[;{])?)[ \\t]*y_rep[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*[;{])?[ \\t]*y_rep[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:stats::)?rpois[(][ \\t]*(?:(?:n[ \\t]*=[ \\t]*)?(?:40(?:\\.0+|L)?|length[(][ \\t]*ferry_delays[ \\t]*[)])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?lam_post[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D|lambda[ \\t]*=[ \\t]*lam_post[ \\t]*\\x5B[ \\t]*i[ \\t]*\\x5D[ \\t]*,[ \\t]*n[ \\t]*=[ \\t]*(?:40(?:\\.0+|L)?|length[(][ \\t]*ferry_delays[ \\t]*[)]))[ \\t]*[)][ \\t]*(?:[;}]|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ppc_p_zeros[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:(?:base::)?round[(][ \\t]*)?(?:(?:base::)?(?:mean[(][ \\t]*(?:(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)|[(][ \\t]*(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|sum[(][ \\t]*(?:(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)|[(][ \\t]*(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:rep_zeros[ \\t]*>=[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*<=[ \\t]*rep_zeros)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n_sim|2000L?|length[(][ \\t]*rep_zeros[ \\t]*[)]))|1(?:\\.0+)?[ \\t]*-[ \\t]*(?:base::)?(?:mean[(][ \\t]*(?:(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)|[(][ \\t]*(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|sum[(][ \\t]*(?:(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)|[(][ \\t]*(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)[ \\t]*[)]|[(][ \\t]*[(][ \\t]*(?:rep_zeros[ \\t]*<[ \\t]*(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])|(?:obs_zeros|24(?:\\.0+|L)?|sum[(][ \\t]*(?:ferry_delays[ \\t]*==[ \\t]*0L?|0L?[ \\t]*==[ \\t]*ferry_delays)[ \\t]*[)])[ \\t]*>[ \\t]*rep_zeros)[ \\t]*[)][ \\t]*[)])(?:,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:n_sim|2000L?|length[(][ \\t]*rep_zeros[ \\t]*[)])))(?:[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[4-9]|[1-9]\\d+)L?[ \\t]*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ppc_p_zeros[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?:base::)?round[(](?![^#\\n;]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[4-9]|[1-9]\\d+)L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ppc_p_zeros[ \\t]*(?:<-|=)[ \\t]*(?=[^ \\t\\n])(?!(?:base::)?round[(])[^#\\n;]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?(?:[4-9]|[1-9]\\d+)L?[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Well done! Your PPC returns 24 observed zeros against a median of 10 simulated zeros (ppc_p = 0.0005), flagging clear excess zeros.", "no": "Inside the loop, call rpois(40, lambda = lam_post[i]) (do not forget [i] or the 40-day sample size). Then compute the mean of testing whether rep_zeros is at least obs_zeros."}
::hint Use 40 (or length(ferry_delays)) as the first argument to rpois() and lam_post[i] as lambda.
::hint The PPC p-value is the mean of the logical comparison checking whether rep_zeros is at least obs_zeros.
::solution
```r
# Posterior predictive check for zero-delay days (Gamma(57, 41) posterior)
ferry_delays <- c(
  0, 0, 1, 0, 6, 0, 0, 2, 0, 5,
  0, 1, 0, 0, 0, 7, 1, 0, 3, 0,
  0, 0, 4, 0, 1, 0, 0, 8, 2, 0,
  0, 5, 0, 1, 0, 0, 6, 0, 2, 0
)
obs_zeros <- sum(ferry_delays == 0)

set.seed(101)
n_sim <- 2000
lam_post <- rgamma(n_sim, shape = 57, rate = 41)
rep_zeros <- numeric(n_sim)

for (i in 1:n_sim) {
  # 1. Simulate a full 40-day replicated log using lam_post[i]
  y_rep <- rpois(40, lambda = lam_post[i])
  rep_zeros[i] <- sum(y_rep == 0)
}

# 2. Compute the PPC p-value (share of replicates with >= obs_zeros)
ppc_p_zeros <- mean(rep_zeros >= obs_zeros)
c(obs_zeros = obs_zeros, rep_median = median(rep_zeros), ppc_p = ppc_p_zeros)
#>  obs_zeros rep_median      ppc_p 
#>    24.0000    10.0000     0.0005
```

=== step === concept
## Your Before-and-After Model Checklist

Before you act on any Bayesian model output, run both checks in sequence:

- **Before fitting (prior predictive check):** Draw rates from the prior, simulate fake observations in real data units, and discard priors that put a large share of draws on impossible values (like delays past 12 sailings).
- **After updating (posterior predictive check):** For each posterior draw, simulate a full dataset of size `n`, compare targeted summaries (variance, zero count, maximum, or crunch-day count), and flag PPC p-values near `0` or `1`.
- **For Alder Bay Ferry:** Do not staff standby deckhands from the `1.39` Poisson mean. The checks proved the model misses both quiet zero days and 5-plus-delay crunch days, pointing toward an overdispersed or zero-inflated count model next.

=== step === quiz
## Spot the Valid Predictive Check Practices

Select every statement that accurately describes a sound predictive check.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! Check priors before touching the real data, and simulate a full size-n dataset for each posterior draw.", "no":"Remember: a mean check near 0.5 does not clear the whole model, and a wildly impossible prior can still distort conclusions."}
- Run the prior predictive check on fake observations before fitting the real 40-day log.
- Treat a posterior predictive p-value of 0.52 on the mean as proof that the whole model fits well.
- Simulate a full replicated dataset of size n for each posterior parameter draw.
- Keep a prior that puts half of its simulated days above 12 sailings because data will fix it anyway.
::hint Two of the four statements are good habits and two are classic traps from this lesson.
::hint Ask yourself: did passing the mean check catch the ferry model's missing crunch days?

=== step === concept
## References

::prose-only the sources are text, not a visual

- Gelman, A., Carlin, J. B., Stern, H. S., Dunson, D. B., Vehtari, A., & Rubin, D. B. (2013). [Bayesian Data Analysis (3rd ed.)](http://www.stat.columbia.edu/~gelman/book/), Chapter 6: Model Checking.
- Gabry, J., Simpson, D., Vehtari, A., Betancourt, M., & Gelman, A. (2019). [Visualization in Bayesian workflow](https://doi.org/10.1111/rssa.12378). Journal of the Royal Statistical Society: Series A.
- Gelman, A., Vehtari, A., Simpson, D., et al. (2020). [Bayesian Workflow](https://arxiv.org/abs/2011.01808). arXiv preprint.
- R Core Team. [The Poisson Distribution (stats package documentation)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html).

=== step === complete
## You Can Audit a Bayesian Model End to End

You can now run a prior predictive check in base R to catch priors that invent impossible data (like Alder Bay Ferry's 53.6% over-capacity days) before fitting a model.

You can also run a posterior predictive check by simulating full replicated datasets from posterior draws, comparing variance, zeros, and maximums, and reading the PPC p-value to spot overdispersion and excess zeros before acting on a forecast.
