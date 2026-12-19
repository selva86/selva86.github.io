---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Tell fixed-ceiling Binomial counts from uncapped Poisson arrivals, check variance against the mean for overdispersion, and compute exact and cumulative probabilities in R."
keywords: "binomial distribution, poisson distribution, dbinom, pbinom, dpois, ppois, equidispersion, overdispersion, discrete probability, R"
mathjax: false
webr: true
curriculum_id: "4.10.3"
post_type: "LESSON"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "4"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Why-Averages-Go-Normal.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
lesson_access: "pro"
catalog_blurb: "Choose Binomial or Poisson for count data, check overdispersion, and compute probabilities."
target_minutes: "7"
---

=== step === cover
## Binomial and Poisson Distributions

<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Flat-vector pottery studio still-life showing an emerald glazed pitcher, a kraft terracotta bowl, a rack of ten circular glaze dots, and two stoneware mugs on a shelf" class="lesson-scene-img">

A neighborhood pottery studio keeps two count logs on the front counter every day. One tracks how many mugs in a 10-mug kiln rack come out with a tiny glaze pinhole. The other tracks how many walk-in customers arrive to pick up finished orders during a single hour.

Both columns hold whole numbers like 0, 2, or 5, yet the two processes behave very differently. Before reaching for a probability formula, three practical questions separate them:

- Which counts hit a hard upper ceiling, and which can keep climbing?
- How do you check whether hourly arrivals stay steady enough for a simple rate model?
- How do you calculate exact and "at least" probabilities in R without an off-by-one mistake?

=== step === concept
## Ceiling First: Two Kinds of Counts

Start by looking at the maximum count each studio log could possibly record:

- **Flawed mugs per rack:** A rack holds exactly 10 mugs. Each mug either has a pinhole or does not, with roughly a 20% flaw chance independent of its neighbors. You can count 0, 1, ..., or 10 flawed mugs, never 11.
- **Walk-in pickups per hour:** During a quiet weekday hour, customers wander in independently at an average rate of 3 per hour. Most hours see 1 to 5 pickups, yet nothing stops 11 or 12 people from showing up.

Those two processes give rise to the two workhorse discrete distributions:

- A **Binomial** distribution models the number of "yes" outcomes in `n` independent yes-or-no trials, each with the same probability `p`.
- A **Poisson** distribution models the number of independent events occurring in a fixed window of time or space at an average rate `lambda`.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson.svg" alt="Side-by-side probability bar charts comparing Binomial(n = 10, p = 0.2) with a dashed hard ceiling at 10 against Poisson(lambda = 3) with an open right arrow showing no ceiling" class="lesson-diagram">

Notice the dashed wall on the left and the open arrow on the right. Asking "is there a fixed number of slots `n`?" almost always tells you which distribution fits.

=== step === quiz
## Spot the Binomial Counts

Use the ceiling-and-trials test on four fresh scenarios outside the studio.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Both the box of 20 fuses and the tray of 15 pots have a fixed number of independent yes-or-no trials with a hard ceiling. Hotline calls and raindrops arrive in open time windows with no fixed cap, so Poisson fits them better.", "no":"Check which scenarios have a fixed number of separate items n that each pass or fail independently, versus an open time window where arrivals have no hard ceiling."}
- Number of defective fuses in a sealed box of 20 tested independently.
- Number of emergency calls reaching a hotline between noon and 1 PM.
- Number of seedlings that sprout in a tray of 15 separate pots with the same germination chance.
- Number of raindrops hitting a paving stone during a 10-second burst.
::hint Ask whether you could ever observe a count larger than a fixed total written in the prompt.
::hint Counts inside a fixed time window without a cap on total attempts point to Poisson, not Binomial.

=== step === concept
## Exact Binomial Probabilities with `dbinom`

Once you know the kiln rack is Binomial with `n = 10` mugs and flaw chance `p = 0.2`, suppose you want the chance that **exactly 3** mugs have a pinhole.

In R, functions that start with `d` return the exact probability of a single count (the height of one bar in the chart). Pass the target count `x`, the fixed trial count `size`, and the per-trial probability `prob` to `dbinom()`:

```r
# Exact probability of getting x flawed mugs in a 10-mug rack (p = 0.2)
dbinom(3, size = 10, prob = 0.2)
#> [1] 0.2013266
round(dbinom(0:5, size = 10, prob = 0.2), 4)
#> [1] 0.1074 0.2684 0.3020 0.2013 0.0881 0.0264
```

Passing the vector `0:5` prints the first six bar heights in one shot: a 2-flaw rack is the single most likely outcome (`0.3020`), and a 3-flaw rack shows up about `20.1%` of the time.

=== step === widget
## Watch the Kiln Rack Ceiling Live

Before writing a formula for "4 or more flawed mugs," build feel for how bouncy a 10-mug rack really is when `p = 0.2`.

In the simulator below, treat each "game" as one 10-mug kiln rack where every mug independently has a 20% flaw chance. Click **Run 100**, then **Run 1,000**. Watch the orange bars (the right-hand tail of the chart) and note the percentage reported for 4 or more flawed mugs in the summary line under the bars.

::widget luck-simulator {"trials": 10, "p": 0.2, "observed": 4, "unit": "flawed mugs", "seed": 42}

Notice that even after 1,000 simulated racks, counts pile up around 1, 2, and 3, and never spill past 10.

=== step === quiz
## Estimate the Upper Tail

Use what you just saw in the simulator before calculating the exact figure in R.

::slider-guess {"gate":true, "min":0, "max":40, "step":0.5, "start":20, "answer":12.1, "tol":3.0, "label":"Roughly what percent of 10-mug racks (p = 0.2) end up with 4 or more flawed mugs?", "unit":"%", "ok":"Nice eye! The exact figure is 12.1%. Next, compute it directly in R without running 1,000 simulations.", "no":"Think back to the orange bar summary from the 1,000 runs on the previous slide (step back one slide if you want to check it). Four or more flawed mugs is much rarer than 20%, closer to roughly 1 in 8 racks."}
::hint Think back to the orange bar summary from the 1,000 runs on the previous slide (you can step back one slide to check it), or sum the upper bars past 3 flawed mugs.
::hint Most racks land at 0, 1, 2, or 3 flawed mugs, leaving just over one tenth of racks in the orange tail.

=== step === concept
## Cumulative Binomial and the Off-by-One Trap

Adding `dbinom(4, ...)` through `dbinom(10, ...)` by hand works, yet R has a direct shortcut. Functions that start with `p` give cumulative "at most" probabilities: `pbinom(q, size, prob)` sums every bar from `0` through `q`.

To get **"4 or more"** (`4, 5, ..., 10`), subtract everything **below** 4 (`0, 1, 2, 3`) from `1`, or set `lower.tail = FALSE` with the same cutoff `3`:

```r
# Cumulative probabilities for flawed mugs in a 10-mug rack (p = 0.2)
pbinom(3, size = 10, prob = 0.2)           # at most 3 (0, 1, 2, or 3)
#> [1] 0.8791261
1 - pbinom(3, size = 10, prob = 0.2)       # at least 4 (4 through 10)
#> [1] 0.1208739
pbinom(3, size = 10, prob = 0.2, lower.tail = FALSE)
#> [1] 0.1208739
1 - pbinom(4, size = 10, prob = 0.2)       # trap: drops 4 (5 through 10)
#> [1] 0.0327935
```

Three or fewer flawed mugs account for `87.9%` (`0.8791`), and the remaining `12.1%` (`0.1209`) closely matches the simulator. Watch out for the last line: writing `1 - pbinom(4, ...)` subtracts `4` along with `0` to `3`, leaving only `5` or more (`3.3%`). For any "at least `k`" question, always plug in `k - 1`.

=== step === quiz
## Predict the Difference

Read the R expression below and decide which single probability it equals without running it.

::predict {"correct":1, "gate":true, "code":"pbinom(3, size = 10, prob = 0.2) - pbinom(2, size = 10, prob = 0.2)", "ok":"Spot on! pbinom(3, ...) sums counts 0, 1, 2, and 3, while pbinom(2, ...) sums 0, 1, and 2. Subtracting cancels 0, 1, and 2, leaving only the exact probability of 3 flawed mugs: 0.2013.", "no":"List which integer counts are inside each pbinom() sum. Everything in 0..2 cancels out when you subtract."}
- `dbinom(3, size = 10, prob = 0.2)`
- `dbinom(2, size = 10, prob = 0.2)`
- `1 - pbinom(3, size = 10, prob = 0.2)`
- `dbinom(2, size = 10, prob = 0.2) + dbinom(3, size = 10, prob = 0.2)`
::hint Write out which counts from 0 to 10 belong to pbinom(3, ...) and which belong to pbinom(2, ...).
::hint Only one count remains after subtracting the smaller sum from the larger sum.

=== step === concept
## Exact and Cumulative Poisson: `dpois` and `ppois`

Now step over from the kiln rack to the studio counter. Walk-in pickups during a quiet weekday hour have no fixed ceiling, only an average rate of `lambda = 3` per hour.

R keeps the exact same `d` and `p` naming convention, swapping `size` and `prob` for the single argument `lambda`:

```r
# Walk-in pickups per hour when the average rate is lambda = 3
dpois(0, lambda = 3)                  # exactly 0 pickups
#> [1] 0.04978707
dpois(3, lambda = 3)                  # exactly 3 pickups
#> [1] 0.2240418
ppois(2, lambda = 3)                  # at most 2 pickups (0, 1, or 2)
#> [1] 0.4231901
1 - ppois(4, lambda = 3)              # 5 or more pickups
#> [1] 0.1847368
```

An empty hour happens about `5.0%` of the time, exactly 3 pickups happen `22.4%` of the time, two or fewer pickups happen `42.3%` of the time, and a busy hour with 5 or more pickups happens `18.5%` of the time. Notice the same off-by-one rule applies: "5 or more" uses `1 - ppois(4, lambda = 3)`.

=== step === quiz
## Match Each R Call to Its Question

Pair each R expression with the exact studio question it answers.

::match {"gate":true, "prompt":"Match each R expression on the left with the matching studio probability question on the right:", "pairs":[["dbinom(2, size = 10, prob = 0.2)","Exactly 2 flawed mugs in a 10-mug rack"],["1 - pbinom(3, size = 10, prob = 0.2)","At least 4 flawed mugs in a 10-mug rack"],["dpois(0, lambda = 3)","No walk-in pickups during one hour"],["1 - ppois(4, lambda = 3)","Five or more walk-in pickups during one hour"]], "ok":"All four matched cleanly! You separated d (exact) from p (cumulative), binom from pois, and applied the k - 1 rule to both upper tails.", "no":"Check three clues in each call: d means exact while 1 - p(cutoff) means strictly more than that cutoff (starting at cutoff + 1), binom uses size and prob (mugs), and pois uses lambda (hourly pickups)."}
::hint Match exact-count questions to functions starting with d, and at-least questions to 1 - p(...).
::hint Remember that 1 - p...(cutoff) counts everything strictly greater than cutoff, starting at cutoff + 1.

=== step === concept
## The Poisson Signature Check: Mean vs. Variance

Having `dpois()` and `ppois()` run without errors does not guarantee the counts actually follow a Poisson process. One quick check catches most mismatches right away.

Compare the 10-mug kiln rack (`n = 10`, `p = 0.2`) against 20 quiet weekday morning pickup hours from the studio log. For a Binomial count, theory gives mean `n * p` and variance `n * p * (1 - p)`; for the 20 quiet morning hours, compute `mean()` and `var()` directly from the log:

```r
# Mean vs variance: Binomial formula and 20 quiet morning hours
n <- 10; p <- 0.2
c(binom_mean = n * p, binom_var = n * p * (1 - p))
#> binom_mean  binom_var 
#>        2.0        1.6 

quiet <- c(3, 2, 4, 1, 3, 5, 2, 0, 3, 6, 2, 3, 1, 4, 7, 3, 2, 5, 1, 3)
c(mean = mean(quiet), var = round(var(quiet), 2))
#> mean  var 
#> 3.00 3.16 
```

On the kiln rack, you average `2.0` flawed mugs per rack with a smaller variance of `1.6` around that average. On the quiet mornings, a variance of `3.16` beside a mean of `3.00` is right in line with sampling noise around equal mean and variance, so Poisson is a sensible fit for those hours.

That contrast holds in general. In a **Binomial** count, the mean is `n * p` and the variance is `n * p * (1 - p)`, so variance is always **strictly smaller** than the mean when `p` is between 0 and 1. In a **Poisson** count, arrivals happen independently at one constant rate, forcing the theoretical **mean and variance to both equal** `lambda`. Statisticians call that balance **equidispersion** (`variance ~= mean`).

=== step === concept
## When Arrivals Clump: Overdispersion

Now suppose the studio mixes quiet afternoons with hours right after sending a "your mug is ready!" text blast. People arrive in bursts instead of independently, while many other hours stay completely empty.

Compare the mean and variance of both 20-hour logs side by side:

```r
# Compare quiet mornings against mixed hours after pickup text blasts
quiet <- c(3, 2, 4, 1, 3, 5, 2, 0, 3, 6, 2, 3, 1, 4, 7, 3, 2, 5, 1, 3)
mixed <- c(0, 8, 1, 0, 0, 5, 9, 0, 2, 1, 0, 10, 3, 1, 7, 0, 4, 1, 3, 5)
c(quiet_mean = mean(quiet), quiet_var = round(var(quiet), 2))
#> quiet_mean  quiet_var 
#>       3.00       3.16 
c(mixed_mean = mean(mixed), mixed_var = round(var(mixed), 2))
#> mixed_mean  mixed_var 
#>       3.00      10.84 
```

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/equidispersion-vs-overdispersion.svg" alt="Two 20-hour pickup histograms with shared mean 3.0: quiet weekday mornings closely follow the dashed Poisson(3) curve with variance 3.16, whereas mixed text-blast hours show 6 empty hours and 4 rush hours of 7 or more with variance 10.84" class="lesson-diagram">

Look at the dashed `Poisson(3)` curve across both panels: quiet morning bars hug it closely, while mixed hours spike at `0` and stretch past `7`. Both logs average **3.00 pickups per hour**, yet the mixed log has variance `10.84` (more than 3.5 times the mean). When variance climbs far above the mean, the counts show **overdispersion**.

=== step === concept
## Where the Plain Poisson Model Breaks

See how badly a plain Poisson model with `lambda = 3` (matching that shared `3.00` mean) misses the ends of the 20 mixed hours:

```r
# Compare observed extremes in the 20 mixed hours against Poisson(lambda = 3)
mixed <- c(0, 8, 1, 0, 0, 5, 9, 0, 2, 1, 0, 10, 3, 1, 7, 0, 4, 1, 3, 5)
c(obs_empty = sum(mixed == 0), obs_rush = sum(mixed >= 7))
#> obs_empty  obs_rush 
#>         6         4 
c(exp_empty = round(20 * dpois(0, lambda = 3), 1),
  exp_rush  = round(20 * (1 - ppois(6, lambda = 3)), 1))
#> exp_empty  exp_rush 
#>       1.0       0.7 
```

Here `mixed == 0` marks each empty hour `TRUE` (which `sum()` counts as `1`), and `mixed >= 7` does the same for rush hours of 7 or more pickups. Multiplying `dpois(0, lambda = 3)` and `1 - ppois(6, lambda = 3)` by `20` turns each single-hour probability into the expected count across 20 hours.

A plain Poisson curve cannot stretch wide enough: it expects only `1.0` empty hour (we saw `6`) and `0.7` rush hours with 7 or more pickups (we saw `4`). Always check `var() / mean()` before trusting a Poisson rate.

=== step === quiz
## Check the Spread Rule

Fill in the three blanks to lock in how ceiling and spread separate these two models.

::fill-blank {"gate":true, "prompt":"A Binomial count has a fixed ceiling and variance ___ than its mean; a Poisson count has no ceiling and variance roughly ___ to its mean. When hourly variance jumps far above the mean, the data shows ___.", "blanks":["smaller","equal","overdispersion"], "bank":["smaller","larger","equal","zero","overdispersion","independence"], "ok":"Locked in! Binomial variance stays below the mean (`np(1 - p) < np`), Poisson matches variance to mean (equidispersion), and excess variance flags overdispersion.", "no":"Recall the kiln rack (mean 2.0, var 1.6), the quiet mornings (mean 3.00, var 3.16), and the mixed text-blast hours (mean 3.00, var 10.84)."}
::hint Compare the Binomial variance formula `n * p * (1 - p)` to the mean `n * p` when `p` is between 0 and 1.
::hint Equidispersion means equal mean and variance; clumps and extra zeros push variance way above the mean.

=== step === tryit
## Compute an Upper-Tail Poisson Probability

On a steady weekday afternoon, the studio receives pickup calls independently at an average rate of `lambda = 3.2` calls per hour, and a quick log check confirms `mean` and `var` are both near `3.2`.

Write a single R expression using `ppois()` (no rounding needed) to compute the probability of getting **5 or more** pickup calls in one hour.

```r
# Compute the probability of 5 or more pickup calls for lambda = 3.2

```

::check {"regex":"^(?![\\s\\S]*#>)(?:[ \\t]*(?:#[^\\r\\n]*)?\\r?\\n)*[ \\t]*(?:[A-Za-z.][A-Za-z0-9._]*[ \\t]*(?:<-|=)[ \\t]*)?(?:1[ \\t]*-[ \\t]*ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.]))(?:[ \\t]*,[ \\t]*(?:lower\\.tail[ \\t]*=[ \\t]*)?(?:TRUE|T)(?![A-Za-z0-9_.]))?|(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])|lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lower\\.tail[ \\t]*=[ \\t]*(?:TRUE|T)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.]))[ \\t]*[)]|ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.]))[ \\t]*,[ \\t]*(?:lower\\.tail[ \\t]*=[ \\t]*)?(?:FALSE|F)(?![A-Za-z0-9_.])|(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])|lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?3\\.20*(?![0-9A-Za-z_.])|lower\\.tail[ \\t]*=[ \\t]*(?:FALSE|F)(?![A-Za-z0-9_.])[ \\t]*,[ \\t]*lambda[ \\t]*=[ \\t]*3\\.20*(?![0-9A-Za-z_.])[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:4(?:L|\\.0+)?|5[ \\t]*-[ \\t]*1)(?![0-9A-Za-z_.]))[ \\t]*[)])[ \\t]*(?:#[^\\r\\n]*)?(?:\\r?\\n[ \\t]*(?:#[^\\r\\n]*)?)*$", "gate":true, "ok":"Exact! Both 1 - ppois(4, lambda = 3.2) and ppois(4, lambda = 3.2, lower.tail = FALSE) return 0.2194 (about 21.9% of hours see 5 or more calls).", "no":"Remember the off-by-one rule for P(X >= 5): subtract ppois() up through 4 from 1, or pass 4 with lower.tail = FALSE. Do not include console output or #> lines."}
::hint Five or more calls means everything strictly above 4 (so counts 0, 1, 2, 3, and 4 sit in the lower tail).
::hint Use either 1 - ppois(q, lambda) or ppois(q, lambda, lower.tail = FALSE) with rate 3.2.
::solution
```r
# Probability of 5 or more pickup calls per hour at rate lambda = 3.2
1 - ppois(4, lambda = 3.2)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) for `dbinom()`, `pbinom()`, and argument details.
- [R Documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html) for `dpois()`, `ppois()`, and the `lambda` parameter.
- [NIST/SEMATECH e-Handbook: Binomial Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm) for formulas, assumptions, mean, and variance.
- [NIST/SEMATECH e-Handbook: Poisson Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm) for rate assumptions and the equal mean-and-variance property.

=== step === complete
## You Can Now Model Count Outcomes

You can now tell fixed-ceiling **Binomial** counts apart from uncapped **Poisson** arrival counts, verify Poisson equidispersion by comparing variance against the mean to catch overdispersion before trusting a rate model, and compute exact and cumulative probabilities in R with `dbinom()`, `pbinom()`, `dpois()`, and `ppois()`.

Keep the off-by-one rule close whenever a question says "at least `k`": subtract `k - 1` from `1`, or pass `lower.tail = FALSE`. Next, see why averages of repeated counts and measurements pull toward a bell curve regardless of where they start.
