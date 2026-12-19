---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
description: "See why sample averages turn bell-shaped even from skewed data, shrink at sigma over sqrt(n), and break under infinite variance."
keywords: "central limit theorem, sampling distribution, standard error, replicate in R, heavy tails, Cauchy"
mathjax: false
webr: true
curriculum_id: "4.10.4"
post_type: "LESSON"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "5"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
lesson_access: "pro"
target_minutes: "6"
catalog_blurb: "Predict how sample averages tighten, become bell-shaped, and break on heavy tails."
---

=== step === cover
## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="Flat vector editorial illustration of a city bike-share bicycle, a folded route map, and a stopwatch" class="lesson-scene-img">

Suppose you manage a city bike-share fleet. Most trips are quick 3 to 8 minute errands, while a few riders take an hour across town. Single trip lengths are lopsided and nowhere near a bell curve.

Yet every morning, when you track the average duration of a batch of trips, the pattern changes completely:

- Why do batch averages settle into a symmetric bell shape when single rides stay skewed?
- How many more rides do you need to cut the random wobble in half?
- When does averaging fail to calm the spread at all?

You will see the rule behind that surprise, test where it breaks, and verify every number in interactive R.

=== step === concept
## Individual rides vs. batch averages

Picture four real bike-share trips, in minutes: `2, 4, 6, 28`. Three are short errands and one is long, so the list is heavily skewed right. Yet the batch average is `(2 + 4 + 6 + 28) / 4 = 10` minutes.

Suppose the full bike-share trip population has mean `10` minutes and standard deviation `10` minutes. Averaging softens its extremes: a single 28-minute ride adds only `7` minutes when divided by `4`, and drawing four unusually long rides in a row is rare. Across many repeated batches of size `n`, the distribution of those batch averages forms the **sampling distribution of the mean** (the diagram labels its spread as **SE**, short for standard error, defined right after the quick check).

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/raw-vs-means.svg" alt="Three density curves on a shared 0 to 40 minute axis: single rides are strongly right-skewed with SD 10, averages of 4 rides narrow to SE 5.0 with fading skew, and averages of 36 rides form a tight bell matching the dashed normal curve with SE 1.67" class="lesson-diagram">

All three panels share the same `0` to `40` minute horizontal axis. Notice two shifts at once: the lopsided curve rounds into a bell, and the width narrows sharply around `10` minutes.

=== step === quiz
## Quick intuition check

Suppose you record 500 more **individual** bike-share trips instead of averaging them into batches. What happens to the histogram of those single trip lengths?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. More single rides just fill in a cleaner picture of the same skewed population. It is the batch averages that turn bell-shaped, not the raw data.", "no":"Careful: are you plotting individual trips or averages of trips? Collecting more single rides makes the histogram look more like the parent population, not more like a bell."}
- It turns into a narrow bell curve centered at 10 minutes.
- It keeps the same right-skewed shape as the underlying trip population.
- It flattens out until short and long trips appear equally often.
::hint Ask yourself whether each bar counts one single ride or the mean of a batch.

=== step === concept
## The two promises of the theorem

While collecting more individual rides leaves the raw shape skewed, averaging them tells a different story. Extreme highs rarely land all together in the same independent batch. Usually a long 28-minute ride gets paired with typical short rides (like 2, 4, and 6), pulling the batch average back toward 10. That balancing effect is the engine behind the **Central Limit Theorem (CLT)**.

Draw independent batches of size `n` from a population with mean `mu` and finite standard deviation `sigma`. As `n` grows, two things happen to the sample means:

- **Shape:** The sampling distribution of the mean stays centered at `mu` and approaches a normal (bell) curve, even when the parent population is skewed or flat.
- **Spread:** The standard deviation of those sample means, called the **standard error (SE)**, equals `sigma / sqrt(n)`.

Because of the square root in the denominator, noise shrinks slowly. Doubling `n` does not halve the SE; **quadrupling** `n` cuts it in half, because `sqrt(4) = 2`.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/se-sqrt-n.svg" alt="Curve of SE equals 10 divided by sqrt(n) for batch sizes 1 to 64, marking four halving jumps: n equals 1 at 10.0 min, n equals 4 at 5.0 min, n equals 16 at 2.5 min, and n equals 64 at 1.25 min" class="lesson-diagram">

Going from 1 ride to 4 buys a huge drop of `5.0` minutes in SE. Buying the exact same percentage drop later takes 48 extra rides, jumping from 16 to 64.

=== step === quiz
## Try the square-root rule

Individual bike-share rides still have standard deviation `sigma = 10` minutes. Suppose you summarize batches of `n = 25` rides instead of single rides. Estimate the standard error of the 25-ride average.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.5, "start":6, "answer":2, "tol":0.5, "label":"Standard error for batches of n = 25 rides:", "unit":" min", "ok":"Spot on: 10 / sqrt(25) = 10 / 5 = 2 minutes. Cutting the spread by a factor of 5 takes 25 rides, not 5.", "no":"Not quite. Remember the formula is sigma / sqrt(n), so take the square root of 25 before dividing 10."}
::hint Compute sqrt(25) first, then divide 10 by that number.

=== step === widget
## Test it live across parent shapes

So far you looked at one skewed curve. Now watch what happens across four different parent populations on a pinned x-axis. Note the scale shift: the `Skewed` tab uses a right-skewed waiting-time curve (called a unit exponential, with mean `1` and standard deviation `1`; think of `1` unit as `10` minutes).

- Start on `Skewed` and drag `n` from `1` up to `30`: watch the bars narrow into the green normal overlay.
- Try `Flat`, then `Two humps`: notice how quickly even `n = 5` fills in the gap between the two peaks on `Two humps`.
- Switch to `Heavy tail` and push `n` all the way to `100` to see a surprise.

::widget clt-sampler {"parent":"skew","n":1}

Keep an eye on the readout below the plot: for `Flat`, `Skewed`, and `Two humps`, the observed spread tracks `sigma / sqrt(n)`. On `Heavy tail`, something breaks.

=== step === concept
## When averaging breaks: infinite variance

The `Heavy tail` tab you just tested draws from a **Cauchy distribution**. Unlike bike-share rides, which daylight and battery life cap, extreme financial-return shocks or severe network outage spikes can have tails so heavy that they carry **infinite variance**: rare extremes are large enough that no finite population standard deviation exists.

Compare what happens when one outlier drops into a batch of 100 values:

| Population | 99 typical values + 1 spike | Batch average | What happens |
| --- | --- | --- | --- |
| Ordinary skewed rides | `99` around `10` + one `50`-min ride | `(99 * 10 + 50) / 100 = 10.4` | Batch absorbs the spike |
| Cauchy heavy-tail | `99` near `0` + one draw of `2,500` | `(99 * 0 + 2500) / 100 = 25` | Bigger batches meet bigger spikes |

Taking 10x as many draws does not save you: in 1,000 Cauchy draws, a single spike around 25,000 pulls the batch average right back near 25.

Because the population standard deviation does not exist for Cauchy, quoting `sd()` on Cauchy averages produces wild numbers that jump unpredictably. Instead, we measure spread with the **interquartile range (IQR)**, the width of the middle 50 percent of averages.

=== step === concept
## Testing Cauchy averages in R

Run this check in interactive R to see whether averaging 10 or 100 Cauchy draws shrinks the middle half. First `set.seed(101)` locks the random draws so your console matches the output below; then three functions do the work (read from inside out):

- `rcauchy(n)` draws `n` standard Cauchy values (centered at `0`, scale `1`).
- `replicate(2000, mean(...))` repeats that batch 2,000 times, returning a vector of 2,000 batch averages.
- `IQR()` takes that vector and measures the width of its middle 50 percent.

```r
# Compare IQR of Cauchy averages as n grows (no finite variance)
set.seed(101)
iqr_1   <- IQR(replicate(2000, mean(rcauchy(1))))
iqr_10  <- IQR(replicate(2000, mean(rcauchy(10))))
iqr_100 <- IQR(replicate(2000, mean(rcauchy(100))))
round(c(n_1 = iqr_1, n_10 = iqr_10, n_100 = iqr_100), 2)
#>   n_1  n_10 n_100 
#>  1.97  1.91  1.99
```

All three stay pinned near `2.00`. Averaging buys zero tightening when variance is infinite.

=== step === quiz
## Check the theorem and its limits

Which statements accurately describe how the Central Limit Theorem behaves?

::multi-select {"correct":[2,4], "gate":true, "ok":"Well reasoned. Finite variance gives you bell-shaped averages that shrink at 1 / sqrt(n), raw data stays skewed, and heavy-tailed Cauchy breaks the rule.", "no":"Check each claim against the two promises and the counterexample: raw data does not turn normal, and doubling n is not enough to halve the spread."}
- Doubling n cuts the standard error of the sample mean in half.
- Sample averages from a skewed population with finite variance approach a bell shape as n grows.
- Adding more data to a single raw-data histogram turns the underlying population normal.
- A Cauchy population breaks the rule because its extreme tails give it infinite variance.
::hint Remember how big a factor n must jump by to halve SE, and ask what changes when you collect more data: raw points or batch means?

=== step === concept
## Simulating a sampling distribution in R

Now use the same `replicate()` pattern on the bike-share trips. For an exponential distribution, `rate` equals `1 / mean`, so `rexp(16, rate = 1/10)` generates one batch of 16 skewed rides with mean `10` and standard deviation `10`, and `mean(...)` summarizes that batch into a single number.

Just like in the Cauchy check, `replicate(4000, ...)` collects 4,000 batch averages into a vector, here called `means_16`. Then we compare its simulated mean and standard deviation against the CLT prediction `10 / sqrt(16) = 2.50`.

```r
# Simulate 4,000 batch averages of 16 bike trips (mean = 10, sigma = 10)
set.seed(42)
means_16 <- replicate(4000, mean(rexp(16, rate = 1/10)))
round(c(sim_mean = mean(means_16),
        sim_se   = sd(means_16),
        theory   = 10 / sqrt(16)), 2)
#> sim_mean   sim_se   theory 
#>     9.97     2.49     2.50
```

The simulated mean (`9.97`) lands right next to `10`, and the simulated standard error (`2.49`) matches `2.50` to within a hundredth of a minute.

=== step === quiz
## Predict the output at n = 64

You just saw `n = 16` give a standard error of `2.49` minutes (theory `2.50`). Now jump to `n = 64`, four times as many rides per batch. Predict what this line prints.

::predict {"correct":2, "gate":true, "code":"set.seed(7); x <- replicate(4000, mean(rexp(64, rate = 1/10))); round(sd(x), 1)", "ok":"Right! Theoretical SE is 10 / sqrt(64) = 1.25, and this 4,000-batch simulation gave 1.257, which rounds to 1.3.", "no":"Look at the jump from 16 to 64: multiplying n by 4 divides the standard error by sqrt(4) = 2, not by 4 and not by 1."}
- 0.6
- 1.3
- 2.5
- 5.0
::hint Start from 2.50 at n = 16 and divide by sqrt(64 / 16).

=== step === concept
## Verifying 1/sqrt(n) scaling and the heavy-tail failure

Switch back to unit scale (`rate = 1`, so `sigma = 1`, matching the interactive widget) so you can watch `1 / sqrt(n)` directly. Remember that multiplying every ride by `10` multiplies every spread by `10`, so the shrinkage factor is identical.

This short table runs both `rexp()` and `rcauchy()` across `n = 4, 16, 64`, lining up the simulated exponential SD beside `1 / sqrt(n)` and the Cauchy IQR. Calling `sapply()` applies the one-line `function(n)` rule to each value in `ns` and collects the results into a plain vector:

```r
# Verify 1/sqrt(n) scaling on Exponential (rate = 1) vs Cauchy failure
set.seed(21)
ns <- c(4, 16, 64)
exp_sd <- sapply(ns, function(n) sd(replicate(4000, mean(rexp(n, rate = 1)))))
cau_iqr <- sapply(ns, function(n) IQR(replicate(4000, mean(rcauchy(n)))))
data.frame(n = ns,
           exp_sd = round(exp_sd, 3),
           theory = round(1 / sqrt(ns), 3),
           cauchy_iqr = round(cau_iqr, 2))
#>    n exp_sd theory cauchy_iqr
#> 1  4  0.497  0.500       1.96
#> 2 16  0.251  0.250       2.02
#> 3 64  0.125  0.125       1.99
```

Look at the two stories side by side: `exp_sd` cuts cleanly in half at each 4x jump (`0.497 -> 0.251 -> 0.125`), matching `theory` almost identically, while `cauchy_iqr` stays flat near `2.00`.

=== step === quiz
## Put the mental model together

Complete the summary statement by tapping the right chip for each blank.

::fill-blank {"gate":true, "prompt":"Even for skewed data, the distribution of ___ turns bell-shaped as n grows, with spread shrinking at ___ divided by sqrt(n), which requires ___ times the data to cut the noise in half, unless ___ variance breaks the theorem.", "blanks":["sample averages","sigma","4","infinite"], "bank":["sample averages","raw values","sigma","mean","2","4","infinite","zero"], "ok":"Locked in. Sample averages tighten toward a bell at sigma / sqrt(n), needing 4x the data to halve SE, as long as variance stays finite.", "no":"Re-check each slot: what becomes bell-shaped, which spread goes on top of sqrt(n), how much bigger n must be to halve SE, and what kind of variance breaks Cauchy?"}
::hint Think of the raw vs. means panels first, then SE = sigma / sqrt(n), then why Cauchy fails.

=== step === tryit
## Your turn: verify a 9x jump in sample size

Increasing `n` from `4` to `36` multiplies the batch size by `9`, so the standard error should shrink by `sqrt(9) = 3` (from about `0.50` to about `0.17`).

Using `replicate()`, `mean()`, `rexp()` with `rate = 1`, and `sd()`:

- Store 3,000 simulated sample means at `n = 4` in `m4`.
- Store 3,000 simulated sample means at `n = 36` in `m36`.
- Print `sd(m4)` and `sd(m36)` (for example inside `c()` or `round()`).

```r
# Simulate 3,000 means at n = 4 and n = 36 (rate = 1), then compare sd()
set.seed(123)

```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?=[\\s\\S]*(?:^|\\n)(?:[ \\t]*|[^#\\n]*;[ \\t]*)m4\\s*(?:<-|=)\\s*replicate\\s*[(]\\s*(?:n\\s*=\\s*)?[0-9]{3,}\\s*,\\s*mean\\s*[(]\\s*rexp\\s*[(]\\s*(?:(?:n\\s*=\\s*)?4(?![0-9.])(?:\\s*,\\s*(?:rate\\s*=\\s*)?1(?:\\.0+)?(?![0-9./]))?|rate\\s*=\\s*1(?:\\.0+)?(?![0-9./])\\s*,\\s*n\\s*=\\s*4(?![0-9.]))\\s*[)]\\s*[)]\\s*[)])(?=[\\s\\S]*(?:^|\\n)(?:[ \\t]*|[^#\\n]*;[ \\t]*)m36\\s*(?:<-|=)\\s*replicate\\s*[(]\\s*(?:n\\s*=\\s*)?[0-9]{3,}\\s*,\\s*mean\\s*[(]\\s*rexp\\s*[(]\\s*(?:(?:n\\s*=\\s*)?36(?![0-9.])(?:\\s*,\\s*(?:rate\\s*=\\s*)?1(?:\\.0+)?(?![0-9./]))?|rate\\s*=\\s*1(?:\\.0+)?(?![0-9./])\\s*,\\s*n\\s*=\\s*36(?![0-9.]))\\s*[)]\\s*[)]\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bsd\\s*[(]\\s*m4(?:\\s*,\\s*(?:na\\.rm\\s*=\\s*)?(?:TRUE|FALSE|T|F))?\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bsd\\s*[(]\\s*m36(?:\\s*,\\s*(?:na\\.rm\\s*=\\s*)?(?:TRUE|FALSE|T|F))?\\s*[)])[\\s\\S]+$", "gate":true, "ok":"Nice work! With set.seed(123) and 3,000 reps, sd(m4) is 0.492 and sd(m36) is 0.166, a ratio of 2.97 right on top of sqrt(9) = 3.", "no":"Make sure you assign m4 and m36 using replicate() with mean(rexp(4, rate = 1)) and mean(rexp(36, rate = 1)), then call sd(m4) and sd(m36) in your R code (do not paste console output)."}
::hint Start each assignment with replicate(3000, mean(rexp(..., rate = 1))) using 4 for m4 and 36 for m36.
::hint Wrap both sd() calls inside c(sd_4 = sd(m4), sd_36 = sd(m36)) to see them side by side.
::solution
```r
# Simulate 3,000 means at n = 4 and n = 36 (rate = 1), then compare sd()
set.seed(123)
m4 <- replicate(3000, mean(rexp(4, rate = 1)))
m36 <- replicate(3000, mean(rexp(36, rate = 1)))
round(c(sd_4 = sd(m4), sd_36 = sd(m36)), 3)
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Seeing Theory: Probability Distributions and Central Limit Theorem](https://seeing-theory.brown.edu/probability-distributions/index.html#section3) - Interactive visual chapter from Brown University showing sample means converging to a normal bell.
- [OpenIntro Statistics](https://www.openintro.org/) - Free textbook covering sampling variability, standard error, and CLT conditions.
- [R documentation: replicate](https://stat.ethz.ch/R-manual/R-devel/library/base/html/lapply.html) - Base R reference for repeating an expression across simulations.
- [R documentation: Exponential distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html) - Parameterization of rate and random draws for skewed waiting times.
- [R documentation: Cauchy distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html) - Reference for the heavy-tailed distribution with undefined mean and variance.

=== step === complete
## You know why averages go normal

You can now explain why batch averages turn bell-shaped even when raw measurements stay skewed, and why halving the standard error costs four times as much data (`sigma / sqrt(n)`). You can also simulate sampling distributions with `replicate()` in R and spot heavy-tailed Cauchy data where infinite variance breaks the rule.
