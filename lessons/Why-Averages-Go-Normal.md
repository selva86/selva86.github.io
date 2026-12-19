---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
description: "Learn why repeated sample averages turn bell shaped even from skewed data, how standard error shrinks with sigma / sqrt(n), and when heavy tails or dependence break the rule."
keywords: "central limit theorem, sampling distribution, standard error, sample mean, skewed distribution, cauchy distribution, replicate, rexp, rcauchy, R"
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
catalog_blurb: "See why sample averages turn bell shaped as n grows, and when they fail."
target_minutes: "6"
---

=== step === cover
## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="An appliance-repair clipboard showing skewed bars turning into a smooth bell curve, beside a wrench and a stopwatch" class="lesson-scene-img">

Suppose you schedule jobs for a small appliance-repair crew. Individual service calls are badly lopsided: most fixes wrap up in under an hour, while a few stubborn compressor jobs stretch past three or four.

Now group those jobs into batches and track only the average repair time for each batch. Two practical questions come up right away:

- Do the batch averages stay just as lopsided as single jobs?
- If you quadruple the batch size, how much tighter do the averages get?

Watching how averages behave, and seeing the exact cases where they fail, shows why bell curves appear across real data.

=== step === concept
## One Job Versus a Batch Average

Before naming any rule, look at 16 actual repair calls grouped into four batches of `n = 4`. On Batch 1, the crew logged `0.2`, `0.5`, `0.8`, and `2.5` hours.

One slow job pulled the batch right, yet the three quick fixes balanced it out: the average is `(0.2 + 0.5 + 0.8 + 2.5) / 4 = 1.00` hour.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/single-vs-batch-means.svg" alt="Sixteen individual repair calls spread from 0.1 to 3.1 hours collapse into four batch means from 0.55 to 1.60 hours" class="lesson-diagram">

Single calls span from `0.1` to `3.1` hours (standard deviation, or SD, `0.86` hours) because nothing offsets a lone surprise. The four batch means span only `0.55` to `1.60` hours (SD `0.44` hours), clustered much closer to the overall `1.01`-hour mean.

If you collected the mean of thousands of repeated batches of size `n`, you would see the **sampling distribution of the sample mean**. It tracks the behavior of *averages*, not of individual observations.

=== step === quiz
## Predict What Happens to Daily Averages

Before running any simulation, picture tracking 200 workdays where each day averages `n = 16` independent repair calls (instead of looking at single jobs).

How will the histogram of those 200 daily averages compare with the histogram of single calls?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Quick calls regularly cancel slow ones inside a 16-job day, so averages pile up symmetrically near 1 hour with far less spread than single calls.", "no":"Think about what happens inside one 16-job day. A 3-hour repair rarely stands alone; most of the other 15 jobs finish much faster, pulling the day back toward 1 hour without changing the true average."}
- Same right-skewed shape and same wide spread as single calls
- Narrower and more bell shaped, still centered near 1 hour
- Much wider, because rare 3-hour calls multiply across the batch
- Shifted well above 1 hour, because slow calls pull every day upward
::hint A single 3-hour call makes a lone observation extreme, but inside an average of 16 calls it carries only 1/16 of the weight.

=== step === concept
## Simulating Repeated Averages in R

Instead of waiting months for hundreds of workdays, R can mimic the crew in milliseconds. `rexp(n, rate = 1)` draws `n` random skewed repair times from the exponential distribution, with true mean `1` hour and true standard deviation `sigma = 1` hour.

About 63% of single draws finish within 1 hour, while roughly 5% drag past 3 hours. Wrapping `mean(rexp(n, rate = 1))` inside `replicate(4000, ...)` repeats that batch draw 4,000 times and collects all 4,000 batch averages.

Here we compare `n = 1`, `4`, `16`, and `64` side by side:

```r
# Simulate 4,000 batch means of skewed repair times (mean = 1, SD = 1)
set.seed(42)
m1 <- replicate(4000, mean(rexp(1, rate = 1)))
m4 <- replicate(4000, mean(rexp(4, rate = 1)))
m16 <- replicate(4000, mean(rexp(16, rate = 1)))
m64 <- replicate(4000, mean(rexp(64, rate = 1)))
data.frame(
  n = c(1, 4, 16, 64),
  center = round(c(mean(m1), mean(m4), mean(m16), mean(m64)), 2),
  spread = round(c(sd(m1), sd(m4), sd(m16), sd(m64)), 3)
)
#>    n center spread
#> 1  1   1.02  1.027
#> 2  4   1.01  0.500
#> 3 16   0.99  0.249
#> 4 64   1.00  0.126
```

Look at the two summary columns. The `center` hovers near `1.00` hour at every batch size, while `spread` (the SD of the 4,000 averages) drops from `1.027` to `0.500`, `0.249`, and `0.126`.

=== step === widget
## Watch the Bell Form and Narrow

Now watch both the shape and the width change together. The interactive chart below plots the starting population on the left and the distribution of sample means on the right, using the same horizontal axis on both panels so shrinking spread stays visible.

::widget clt-sampler {"parent":"skew","n":1}

Try these three checks (the widget runs its own random draw, so `0.999` at `n = 1` differs slightly from the R simulation's `1.027`):

- Drag `n` from `1` to `10`, `30`, and `100` on **Skewed**: watch the bars match the green bell curve by `n = 30` and `100`. At the same time, the observed spread shrinks from `0.999` (`n = 1`) to `0.315` (`n = 10`), `0.185` (`n = 30`), and `0.100` (`n = 100`).
- Switch to **Flat** and slide `n` up: even a rectangle turns bell shaped once averages combine several draws.
- Switch to **Two humps** and slide `n` up: the two peaks merge into one central mound as `n` grows.

This pattern is the **Central Limit Theorem** for independent draws with mean `mu` and finite standard deviation `sigma` (no wild tails so extreme that the spread blows up, which we test shortly).

As `n` grows, the distribution of sample means approaches a normal bell curve centered at `mu`, regardless of the population shape.

=== step === concept
## Why Spread Shrinks by the Square Root

Look back at the R output from the repair simulation:

- `n = 1` to `n = 4`: spread dropped from `1.027` to `0.500` (about half).
- `n = 4` to `n = 16`: spread dropped from `0.500` to `0.249` (half again).
- `n = 16` to `n = 64`: spread dropped from `0.249` to `0.126` (half once more).

Halving the spread took **four times** as many jobs, not twice as many. Why? Track **variance** (`SD^2`), which adds cleanly across independent calls.

Check `n = 4` with `sigma = 1`: adding 4 independent variances gives `4 * 1 = 4`. Because variance uses squared units, dividing the batch sum by `4` divides variance by `4^2 = 16`.

That leaves `4 / 16 = 1 / 4`. Taking the square root gives `sqrt(1 / 4) = 1 / 2 = 0.50` hours, matching the R simulation's `0.500`.

In general, variance shrinks by `n / n^2 = 1 / n`, so the **standard error of the mean** is `SE = sigma / sqrt(n)` (here `sigma = 1` hour).

Keep the two quantities separate: `sigma` measures how widely *single observations* scatter, while `SE` measures how widely *sample means* scatter from batch to batch.

=== step === concept
## Diminishing Returns as n Grows

Plot `SE = 1 / sqrt(n)` across batch sizes from `n = 1` to `n = 64` to see how quickly gains flatten out:

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/se-sqrt-n-scaling.svg" alt="Standard error curve SE equals 1 divided by square root of n from n = 1 to n = 64, highlighting that quadrupling n cuts SE in half" class="lesson-diagram">

Going from 1 call to 4 calls bought a full `0.50`-hour drop in standard error. Cutting SE from `0.25` to `0.125` hours from `n = 16` to `n = 64` demanded 48 extra calls.

=== step === quiz
## Estimate the Standard Error

A parcel-sorting hub records skewed package weights with population standard deviation `sigma = 12` ounces. Supervisors weigh random batches of `n = 36` parcels and record each batch mean.

::slider-guess {"gate":true, "min":0, "max":12, "step":0.5, "start":6, "answer":2, "tol":0.5, "label":"What is the standard error of the 36-parcel batch mean?", "unit":" oz", "ok":"Spot on. SE = sigma / sqrt(n) = 12 / sqrt(36) = 12 / 6 = 2 oz.", "no":"Close, but check the formula SE = sigma / sqrt(n). Divide sigma = 12 by the square root of 36, not by 36 or by 2."}
::hint Remember the rule: SE = sigma / sqrt(n).
::hint Here sigma is 12 and sqrt(36) is 6. Divide 12 by 6.

=== step === quiz
## Predict the Spread at n = 100

Check the same square-root rule inside R. Recall that `rexp(n, rate = 1)` has `sigma = 1`.

::predict {"correct":2, "gate":true, "code":"set.seed(42)\nsd(replicate(4000, mean(rexp(100, rate = 1))))", "ok":"Exactly right. Because sigma = 1 and sqrt(100) = 10, the standard error is 1 / 10 = 0.10. Under set.seed(42), R returns 0.102.", "no":"Check the denominator. Sample means shrink by sqrt(n), not n itself, and not 1. Take sqrt(100) and divide sigma = 1 by that number."}
- About 0.01, because 1 / 100 = 0.01
- About 0.10, because 1 / sqrt(100) = 0.10
- About 0.25, the same spread as n = 16
- About 1.00, because sigma does not change
::hint Divide sigma = 1 by sqrt(100), not by 100.

=== step === widget
## When Heavy Tails Break the Rule

So far every shape settled down: flat, skewed, and two humps. Does averaging *always* turn sample means into a neat bell curve?

Not when a population has **heavy tails** with **infinite variance**, like extreme catastrophe losses or wild financial-return shocks. In those populations, `sigma` does not even exist.

Picture four draws: `0.2`, `-0.3`, `0.4`, and `500`. Their average is `125.1`, so one giant value dwarfs the rest and averaging fails to cancel extremes.

The chart below opens on the **Heavy tail** population at `n = 30` (R models this exact shape with `rcauchy()`):

::widget clt-sampler {"parent":"heavy","n":30}

Slide `n` down to `1` and up to `100` and compare with `n = 30`:

- There is no green normal curve, because no finite `sigma` exists to build one.
- The readout switches from SD to the middle-half spread (IQR), because SD swings wildly when variance is infinite, and the IQR refuses to shrink (`2.08` at `n = 1`, `1.81` at `n = 30`, `2.07` at `n = 100`).
- Even at `n = 100`, `117` of the `1,200` batch means fly right off the pinned `-6` to `6` window, almost matching `121` at `n = 1`.

=== step === concept
## Proving Heavy Tails Fail in R

Let us confirm that failure directly in R with `rcauchy(n)`, which is centered at `0`. Because `sd()` swings wildly when variance does not exist, this check reports `IQR()` (the middle 50% spread) and `max(abs(...))` (the single batch mean furthest from zero):

```r
# Simulate 4,000 batch means from a Cauchy distribution (infinite variance)
set.seed(42)
c1 <- replicate(4000, mean(rcauchy(1)))
c10 <- replicate(4000, mean(rcauchy(10)))
c100 <- replicate(4000, mean(rcauchy(100)))
c1000 <- replicate(4000, mean(rcauchy(1000)))
data.frame(
  n = c(1, 10, 100, 1000),
  iqr = round(c(IQR(c1), IQR(c10), IQR(c100), IQR(c1000)), 2),
  furthest = round(c(max(abs(c1)), max(abs(c10)), max(abs(c100)), max(abs(c1000))), 1)
)
#>      n  iqr furthest
#> 1    1 1.91  12685.5
#> 2   10 2.00   2106.3
#> 3  100 1.95   4954.1
#> 4 1000 2.06  97651.9
```

Even when each batch averages `1,000` numbers, the `iqr` stays stuck near `2.0`, and one batch mean landed at `97,651.9` from zero. Averaging bought zero stability.

=== step === tryit
## Verify the Square-Root Rule Yourself

Contrast that wild heavy-tail breakdown with a well-behaved finite-variance sample: verify the square-root rule yourself in R by simulating `2,000` batch means of `n = 16` skewed repair times (`rexp(16, rate = 1)`).

Use `replicate()` and `mean()` to collect the batch means, then compute their standard deviation with `sd()`. You can save the vector to a variable first or nest the calls directly. With `set.seed(7)` and `sigma = 1`, your result should land close to `1 / sqrt(16) = 0.25`.

```r
# Simulate 2,000 batch means of n = 16 skewed repair times (sigma = 1)
set.seed(7)

```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?:[\\s\\S]*?(?:^|\\n)(?:[^#\\n;]*;)*[^#;\\n]*\\bsd\\s*[(]\\s*(?:x\\s*=\\s*)?replicate\\s*[(]\\s*(?:(?:n\\s*=\\s*)?(?:2000L?|2[eE]\\+?0*3))\\s*,\\s*(?:expr\\s*=\\s*)?mean\\s*[(]\\s*rexp\\s*[(]\\s*(?:(?:(?:n\\s*=\\s*)?16L?)(?:\\s*,\\s*(?:(?:rate\\s*=\\s*)?1(?:\\.0*|L)?))?|(?:rate\\s*=\\s*1(?:\\.0*|L)?)\\s*,\\s*(?:(?:n\\s*=\\s*)?16L?))\\s*[)]\\s*[)]\\s*[)](?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|[\\s\\S]*?(?:^|\\n)(?:[^#\\n;]*;)*[^#;\\n]*\\breplicate\\s*[(]\\s*(?:(?:n\\s*=\\s*)?(?:2000L?|2[eE]\\+?0*3))\\s*,\\s*(?:expr\\s*=\\s*)?mean\\s*[(]\\s*rexp\\s*[(]\\s*(?:(?:(?:n\\s*=\\s*)?16L?)(?:\\s*,\\s*(?:(?:rate\\s*=\\s*)?1(?:\\.0*|L)?))?|(?:rate\\s*=\\s*1(?:\\.0*|L)?)\\s*,\\s*(?:(?:n\\s*=\\s*)?16L?))\\s*[)]\\s*[)]\\s*[)]\\s*[|]>\\s*sd\\s*[(]\\s*(?:na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F)\\s*)?[)]|[\\s\\S]*?(?:^|\\n)(?:[^#\\n;]*;)*[ \\t]*([A-Za-z.][A-Za-z0-9._]*)[ \\t]*(?:<-|=)[ \\t]*replicate\\s*[(]\\s*(?:(?:n\\s*=\\s*)?(?:2000L?|2[eE]\\+?0*3))\\s*,\\s*(?:expr\\s*=\\s*)?mean\\s*[(]\\s*rexp\\s*[(]\\s*(?:(?:(?:n\\s*=\\s*)?16L?)(?:\\s*,\\s*(?:(?:rate\\s*=\\s*)?1(?:\\.0*|L)?))?|(?:rate\\s*=\\s*1(?:\\.0*|L)?)\\s*,\\s*(?:(?:n\\s*=\\s*)?16L?))\\s*[)]\\s*[)]\\s*[)](?:(?:[^#\\n;]*;)+[^#\\n;]*\\bsd\\s*[(]\\s*(?:x\\s*=\\s*)?\\1(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]|[^\\n]*\\n(?:[^\\n]*\\n)*?[^#\\n]*\\bsd\\s*[(]\\s*(?:x\\s*=\\s*)?\\1(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|FALSE|T|F))?\\s*[)]))", "gate":true, "ok":"Nice work. Running it with set.seed(7) gives about 0.245, right beside the theoretical 1 / sqrt(16) = 0.25.", "no":"Make sure your code uses replicate(2000, mean(rexp(16, rate = 1))) and passes those 2,000 batch means to sd()."}
::hint Start by wrapping `mean(rexp(16, rate = 1))` inside `replicate(2000, ...)` and saving the result in a variable.
::hint On the next line, call `sd()` on your vector of batch means (without pasting any `#>` output).
::solution
```r
# Simulate 2,000 batch means of n = 16 skewed repair times (sigma = 1)
set.seed(7)
batch_means <- replicate(2000, mean(rexp(16, rate = 1)))
round(sd(batch_means), 3)
#> [1] 0.245
```

=== step === concept
## Two Other Traps to Check First

Heavy tails are the dramatic counterexample, but two everyday traps also break the bell-curve promise in practice:

| Condition violated | Everyday example | What happens to batch means |
| --- | --- | --- |
| Infinite variance (heavy tails) | Extreme catastrophe losses modeled by `rcauchy()` | Spread never shrinks as `n` grows; rare spikes hijack the mean |
| Sample size too small for strong skew | Averaging just `n = 2` skewed repair calls | Batch means remain visibly right skewed; no fixed sample size works for every skew |
| Observations are not independent | 20 repair calls triggered by one heatwave or power outage | Calls move together like fewer draws, so means wobble wider than `sigma / sqrt(n)` |

Picture those 20 dependent repair calls across different days: on a heatwave day all 20 stretch near `3` hours together, while on a mild day all 20 wrap near `0.5` hours together.

Because the calls move together, daily means bounce wildly from `0.5` to `3.0` like only 1 or 2 independent draws instead of canceling near `1.0`.

Before trusting a bell curve or `sigma / sqrt(n)`, check all three: finite variance, enough observations for the skew, and genuinely independent draws.

=== step === quiz
## Match Each Situation to Its Outcome

Apply those three checks to four fresh situations.

::match {"gate":true, "prompt":"Match each data situation with what happens to its repeated sample means:", "pairs":[["Skewed delivery times with finite SD, averaged in batches of n = 36","Bell shaped around the mean, with spread equal to sigma / 6"],["Skewed delivery times with finite SD, averaged in batches of n = 2","Still visibly right skewed rather than symmetric"],["Extreme draws from rcauchy(), averaged in batches of n = 1,000","Middle-half spread stays near 2.0 and huge spikes still occur"],["20 sensor readings recorded during one shared power surge","Wobble wider than sigma / sqrt(20) because draws move together"]], "ok":"All four matched cleanly. You spotted both when the rule holds and each way it breaks.", "no":"Check the three conditions for each row: finite variance, big enough n for the skew, and independent draws."}
::hint Separate finite-variance cases (where n controls shape and spread) from infinite-variance and dependent cases.
::hint Remember that 36 has a square root of 6, while draws during one shared event fail independence.

=== step === quiz
## Final Check: What the Theorem Promises

Before wrapping up, check which statements actually hold true about the Central Limit Theorem.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right. Quadrupling n from 10 to 40 halves the standard error, and large n turns skewed finite-variance populations bell shaped. Neither infinite variance nor dependent shocks satisfy the theorem.", "no":"Re-check both failure conditions: n = 1,000 does not fix infinite variance (like Cauchy), and shared shocks break independence."}
- Increasing the batch size from n = 10 to n = 40 cuts the standard error of the sample mean in half.
- Taking n = 1,000 guarantees a bell-shaped sampling distribution even when the population has no finite variance.
- A strongly skewed population with finite variance still produces roughly bell-shaped sample means once n is large enough.
- Readings collected during one shared disruption satisfy the sigma / sqrt(n) rule just like independent draws.
::hint Two of these four statements are true. One tests the 4x sample-size rule, and one tests finite variance.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Central limit theorem (Wikipedia)](https://en.wikipedia.org/wiki/Central_limit_theorem): statement of the classical theorem, finite-variance condition, and standard examples.
- [Central limit theorem (StatLect)](https://www.statlect.com/asymptotic-theory/central-limit-theorem): concise derivation of standardized sample means and their normal limit.
- [Exponential distribution in R (rexp)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html): official R manual documentation for `rexp()` and the `rate` parameter.
- [Cauchy distribution in R (rcauchy)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html): official R manual documentation for `rcauchy()`, whose mean and variance do not exist.

=== step === complete
## You Can Read Sample Averages Clearly

You can now separate skewed single observations from the sampling distribution of their sample mean, predict how quadrupling `n` halves the standard error via `sigma / sqrt(n)`, and simulate both the skewed and heavy-tailed cases in R with `replicate()`.

Just as important, you know the three checks to run before trusting a bell curve: finite variance (avoiding heavy-tailed traps like `rcauchy()`), a large enough sample size for the skew, and independent observations.
