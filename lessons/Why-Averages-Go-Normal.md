---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
description: "See why sample averages turn bell-shaped and shrink at rate sigma / sqrt(n) even for skewed data, simulate means in R with replicate(), and catch heavy-tail Cauchy failures."
keywords: "central limit theorem, sampling distribution of the mean, standard error, sigma over sqrt n, replicate in R, rexp, rcauchy, IQR, heavy tails"
post_type: LESSON
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "5"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
curriculum_id: "4.10.4"
lesson_access: "pro"
target_minutes: "6"
catalog_blurb: "Predict how averages narrow and verify where the theorem fails"
webr: true
mathjax: false
---

=== step === cover

## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="Minimal flat still-life of an elevator floor-indicator arch, analog stopwatch, pocket tally clipboard, and round call button" class="lesson-scene-img">

Picture yourself standing in an office-tower lobby with a stopwatch. Most elevator waits are short, under 1 minute, yet a few rides stall past 3 or 4 minutes when cars bunch up on upper floors.

Those individual waits are strongly right-skewed, with average `mu = 1` minute and standard deviation `sigma = 1` minute. Now compare timing two things:

- One random elevator ride.
- The batch average of `n` random elevator rides.

Individual waits stay lopsided no matter how long you stand in the lobby. Yet batch averages settle into a crisp bell curve and tighten predictably around 1 minute, unless extreme outliers show up so often that they break that pattern.

=== step === quiz

## A Quick Guess About Elevator Waits

Suppose you repeat the lobby stopwatch check many times. Compare recording one random wait against recording the average of 30 random waits.

Which number jumps around more from trial to trial?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. A single wait can easily land at 0.1 min or 4 min. Averaging 30 waits mixes fast and slow rides together, pulling rare spikes back toward 1 min.", "no":"Picture mixing fast and slow rides into one batch. A rare 4-minute wait gets diluted by 29 ordinary rides, so the average stays much steadier than a single ride."}
- A single random elevator wait
- The average of 30 random elevator waits
- Both jump around by the exact same amount
::hint Think about what happens when one 4-minute wait shares a batch with 29 quick rides.

=== step === concept

## Counting Every Pair and Triple

Before modeling smooth wait times, shrink the problem to a tiny right-skewed pool you can count by hand: `{0, 0, 3}` minutes.

It is a toy version (two instant rides and one slow ride), with mean `mu = 1` minute.

Draw batches with replacement and list every possible batch average:

- `n = 1` (3 outcomes): `0` appears `2/3` of the time; `3` appears `1/3` of the time.
- `n = 2` (9 pairs): `0` (`4/9`), `1.5` (`4/9`), and `3` (`1/9`).
- `n = 3` (27 triples): `0` (`8/27`), `1` (`12/27`), `2` (`6/27`), and `3` (`1/27`).

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/toy-cancellation.svg" alt="Exact sampling distributions of the mean for n equals 1, 2, and 3 draws from the pool 0, 0, 3 minutes, showing the peak shifting to 1 and the probability of 3 shrinking from 1/3 to 1/9 to 1/27" class="lesson-diagram">

To average `3`, every ride must be `3`, so that extreme bar collapses from `1/3` to `1/9` to `1/27`. Mixed batches cancel highs against lows, piling up on the mean at `1` minute.

That distribution of batch averages across all possible samples is called the **sampling distribution of the mean**.

=== step === concept

## The Central Limit Theorem

The same cancellation drives real lobby elevator waits (`mu = 1` min, `sigma = 1` min). As `n` grows, the sampling distribution of the mean approaches a symmetric bell curve centered at `mu`.

This **Central Limit Theorem** (**CLT**) applies to independent draws with **finite variance**, meaning extreme outliers do not push the population spread to infinity (an exception you will see shortly).

| What you plot | Shape as `n` grows | Center |
|---|---|---|
| Individual elevator waits | Stays right-skewed | `mu = 1` min |
| Batch averages of size `n` | Turns bell-shaped | `mu = 1` min |

=== step === concept

## Standard Error and the 4x Rule

Averaging shrinks spread, too. **Variance** is standard deviation squared (`sigma^2`), and variances add across independent draws.

Take `n = 4` independent waits: adding them multiplies variance by 4 (`4 * sigma^2`), so the sum's standard deviation only doubles to `2 * sigma`. Dividing by 4 to average leaves `(2 * sigma) / 4 = sigma / 2 = sigma / sqrt(4)`.

In general, the standard deviation of the sampling distribution is the **standard error**, written `SE = sigma / sqrt(n)`. Because random highs and lows only partly cancel, spread falls with the square root of `n`, not `n` itself.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/sqrt-n-curve.svg" alt="Curve of standard error SE equals 1 divided by square root of n for n from 1 to 100, marking (1, 1.000), (4, 0.500), (16, 0.250), and (64, 0.125)" class="lesson-diagram">

Read off the four marked checkpoints when `sigma = 1` minute:

- `n = 1`: `SE = 1.000` minute.
- `n = 4`: `SE = 0.500` minutes (4x the waits cut SE in half).
- `n = 16`: `SE = 0.250` minutes (another 4x jump halves SE again).
- `n = 64`: `SE = 0.125` minutes (48 extra waits just to shave off `0.125` minutes).

That square root creates a hard practical trade-off: halving the noise always demands **4x the data**.

=== step === widget

## Watch Averages Narrow on a Fixed Axis

Try that narrowing live. The left panel shows raw draws from a non-normal population; the right shows 1,200 sample averages of size `n`. Both share one pinned horizontal axis, and the green curve marks the bell shape the CLT predicts.

::widget clt-sampler {"parent":"skew","n":1}

Three quick experiments make the mechanism stick:

- Leave `Skewed` selected at `n = 1`: the right panel shows the same skewed population shape, with spread `0.999` against theoretical `1.000`.
- Drag `n` to `30` and then `100`: the raw left panel stays lopsided while the right panel turns bell-shaped and tightens to spread `0.185` and then `0.100`.
- Switch to `Flat` and `Two humps` at `n = 30`: the green bell still hugs the bars, regardless of the parent shape. Leave `Heavy tail` aside for a closer check once you test this scaling rule in R.

=== step === quiz

## Raw Waits vs Batch Averages

Imagine timing 1,000 individual elevator waits and separately computing 1,000 batch averages of `n = 30` waits each (from the same `mu = 1`, `sigma = 1` skewed population).

Which statements are true?

::multi-select {"correct":[2,3], "gate":true, "ok":"Correct. More single waits only draw a sharper picture of the same skewed parent. Only the batch averages turn bell-shaped and shrink at rate sigma / sqrt(n).", "no":"Separate the left panel (raw waits) from the right panel (averages of 30). Raw data never turn bell-shaped, and doubling n does not halve SE because of the square root."}
- Collecting 1,000 single elevator waits turns the raw wait histogram bell-shaped.
- The 1,000 single elevator waits stay strongly right-skewed, with spread close to 1 minute.
- The 1,000 averages of `n = 30` waits form a tighter, roughly bell-shaped distribution centered near 1 minute.
- Doubling `n` from 15 to 30 cuts the standard error of the averages in half.
::hint Compare the left panel (individual waits) against the right panel (averages of `n` waits).
::hint Check what multiplier `n` needs inside `sqrt(n)` to cut `SE` in half.

=== step === quiz

## How Many Waits to Halve the Noise?

Switch to a pharmacy pickup counter where wait times have `sigma = 12` minutes. Averaging batches of `n = 9` pickups gives `SE = 12 / sqrt(9) = 4` minutes.

You want a tighter average with `SE = 2` minutes. Slide to the batch size `n` you need.

::slider-guess {"gate":true, "min":9, "max":60, "step":1, "start":18, "answer":36, "tol":1, "label":"Batch size n for SE = 2 min:", "unit":" waits", "ok":"Spot on: n = 36 gives 12 / sqrt(36) = 12 / 6 = 2 min. Stopping at n = 18 only lowers SE to about 2.83 min; halving SE takes 4x the data.", "no":"Remember the square root in SE = sigma / sqrt(n). To divide SE by 2, sqrt(n) must double, which means n must multiply by 4."}
::hint Start from `sqrt(9) = 3`. What must `sqrt(n)` equal so that `12 / sqrt(n) = 2`?
::hint Square that target value to recover `n`.

=== step === concept

## Simulating Sample Means in R

Back at the elevator lobby, you can check `SE = sigma / sqrt(n)` directly in R. Wait times with `mu = 1` minute and `sigma = 1` minute match an exponential distribution with `rate = 1`, because for an exponential distribution both the mean and standard deviation equal `1 / rate`.

Two base R functions do the heavy lifting:

- `rexp(16, rate = 1)` draws 16 random right-skewed elevator waits.
- `replicate(2000, ...)` re-runs the expression inside it 2,000 times (here drawing a fresh batch of 16 waits and taking their `mean()`), storing all 2,000 averages in one vector.

Calling `set.seed(123)` locks the random draws so your console matches the output below.

```r
# Simulate 2,000 sample means of n = 16 elevator waits (rate = 1)
set.seed(123)
wait_means <- replicate(2000, mean(rexp(16, rate = 1)))
mean(wait_means)
sd(wait_means)
1 / sqrt(16)
#> [1] 1.004151
#> [1] 0.2451148
#> [1] 0.25
```

Across 2,000 batches, `mean(wait_means)` lands at `1.004` (right on `mu = 1`), and `sd(wait_means)` lands at `0.245`, right beside the theoretical `1 / sqrt(16) = 0.25`.

=== step === quiz

## Predict the Spread at Two Batch Sizes

The snippet below runs 2,000 simulated averages of `rate = 1` waits (`sigma = 1`) at two sample sizes: `n = 4` and `n = 100`.

What pair of rounded standard deviations will R print?

::predict {"correct":2, "gate":true, "code":"set.seed(7)\nn4 <- replicate(2000, mean(rexp(4, rate = 1)))\nn100 <- replicate(2000, mean(rexp(100, rate = 1)))\nround(c(sd(n4), sd(n100)), 2)", "ok":"Exact match. With sigma = 1, 1 / sqrt(4) = 0.50 and 1 / sqrt(100) = 0.10, so round(..., 2) prints 0.5 and 0.1.", "no":"Plug each sample size into SE = sigma / sqrt(n) with sigma = 1. Avoid dividing by n directly, and avoid treating 25x more data as 25x smaller spread."}
- `0.25 0.01`
- `0.5 0.1`
- `1 1`
- `0.5 0.02`
::hint Both batches use `rate = 1`, so `sigma = 1`. Take the square root of `4` and `100` before dividing.
::hint `sqrt(4) = 2` and `sqrt(100) = 10`.

=== step === concept

## Checking the 1 / sqrt(n) Rule Across Four Sizes

Checking one or two sample sizes confirms isolated points; running all four sizes (`1, 4, 16, 64`) across three quadruplings checks the entire scaling rule at once.

In the code below, `sapply()` runs the 2,000-batch simulation for every value in `ns`, handing each element to `function(n)` as `n`, and `data.frame()` prints the simulated spread side by side with `1 / sqrt(ns)`.

```r
# Compare simulated SE against 1 / sqrt(n) for n = 1, 4, 16, 64
set.seed(42)
ns <- c(1, 4, 16, 64)
sim_se <- sapply(ns, function(n) {
  sd(replicate(2000, mean(rexp(n, rate = 1))))
})
data.frame(
  n = ns,
  sim_se = round(sim_se, 3),
  theory_se = round(1 / sqrt(ns), 3)
)
#>    n sim_se theory_se
#> 1  1  1.021     1.000
#> 2  4  0.500     0.500
#> 3 16  0.254     0.250
#> 4 64  0.126     0.125
```

As `n` quadruples from `1` to `4` to `16` to `64`, `sim_se` drops `1.021`, `0.500`, `0.254`, `0.126`, right beside `theory_se` at `1.000`, `0.500`, `0.250`, `0.125`, halving the wait-time wobble at each 4x step.

=== step === widget

## Where the Rule Breaks: Heavy Tails

That tidy `1 / sqrt(n)` scaling needs **finite variance**. Imagine 99 waits near 1 minute plus one freak 500-minute spike dragging the average up near 6; when freak spikes keep arriving, averages never settle.

A standard **Cauchy** population (centered at `0`) behaves that way, giving it **infinite variance**.

Here the true population standard deviation is infinite, so sample `sd()` swings wildly instead of settling down, making it meaningless. Instead, measure the width of the **middle half** of values (from the 25th to the 75th percentile), called the **interquartile range** (**IQR**).

::widget clt-sampler {"parent":"heavy","n":100}

Drag `n` down to `1` and back up to `100` on the heavy-tailed panel:

- The green bell overlay disappears altogether because the theorem does not apply here.
- The `middle half` spans `2.07`, practically unchanged from `2.08` at `n = 1`.
- `117` of the 1,200 batch averages still fall completely outside the `-6` to `6` display window.

=== step === concept

## Verifying the Cauchy Breakdown in R

Verify that breakdown directly in R with two new base functions: `rcauchy(n)` draws random values from a standard Cauchy population, and `IQR()` computes the middle-half spread. For a standard Cauchy sample mean, the true middle-half spread stays stuck at `2.0` no matter how big `n` gets.

Below, `sapply()` runs both `IQR(mc)` and `sd(mc)` on the exact same batch `mc` of 2,000 averages, storing them as two rows in `res`.

In `res["iqr", ]` and `res["sd", ]`, leaving the column slot blank grabs all three `n` values from that row, placing `iqr_means` and `sd_means` side by side as columns in the output table.

```r
# Check Cauchy sample means across n = 1, 10, 100 with IQR() and sd()
set.seed(99)
ns <- c(1, 10, 100)
res <- sapply(ns, function(n) {
  mc <- replicate(2000, mean(rcauchy(n)))
  c(iqr = IQR(mc), sd = sd(mc))
})
data.frame(
  n = ns,
  iqr_means = round(res["iqr", ], 2),
  sd_means = round(res["sd", ], 2)
)
#>     n iqr_means sd_means
#> 1   1      1.93    72.02
#> 2  10      1.97   159.64
#> 3 100      1.94    29.13
```

`iqr_means` refuses to shrink (`1.93`, `1.97`, `1.94`), staying pinned near `2.0`. Meanwhile `sd_means` swings erratically between `29` and `160` because a handful of massive draws hijack the calculation, showing why `sd()` is meaningless here and `IQR()` is the right spread check.

=== step === quiz

## Match Each Case to Its Outcome

Put the scaling rule, the raw-vs-average split, and the heavy-tail boundary together.

::match {"gate":true, "prompt":"Match each situation on the left with the outcome on the right:", "pairs":[["One skewed wait (n = 1)","Stays right-skewed with spread equal to sigma"],["Average of 30 skewed waits","Turns roughly bell-shaped and much narrower"],["Multiplying sample size n by 4","Cuts standard error of the mean in half"],["Average of 100 Cauchy draws","Middle half stays near 2.0 and sd() is meaningless"]], "ok":"Every pair matched. Averages of finite-variance data tighten as sigma / sqrt(n), raw data stay skewed, and Cauchy averages never settle.", "no":"Keep three rules apart: raw data versus batch averages, the square-root multiplier, and the finite-variance requirement."}
::hint Separate a single observation from an average of many observations.
::hint Only finite-variance populations shrink at `sigma / sqrt(n)`; Cauchy violates that condition.

=== step === tryit

## Your Turn: Commuter Ferry Waits

Wait times at a commuter ferry terminal follow a skewed exponential pattern with `rate = 0.2`, meaning both `mu = 5` minutes and `sigma = 5` minutes.

Complete the code below to check whether the simulated spread lands near `5 / sqrt(25) = 1.0` minute:

- Keep `set.seed(42)` at the top for reproducible draws.
- Simulate `2000` sample means of `n = 25` waits using `replicate()`, `mean()`, and `rexp(25, rate = 0.2)`, saving the vector as `ferry_means`.
- Print `sd(ferry_means)`.

```r
# Simulate 2,000 averages of n = 25 ferry waits (rate = 0.2) and print sd()
set.seed(42)

```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?=((?:(?:[^#;\\n\"\\x27]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#;\\n\"\\x27]*)*(?:;|#[^\\n]*\\n|\\n)))*?[ \\t]*set\\.seed[ \\t]*[(][ \\t\\n]*(?:seed[ \\t]*=[ \\t\\n]*)?42(?![0-9.])[ \\t\\n]*[)](?=[ \\t]*(?:$|[\\n;#]))))\\1[ \\t]*(?:;|#[^\\n]*\\n|\\n)(?=((?:(?:[^#;\\n\"\\x27]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#;\\n\"\\x27]*)*(?:;|#[^\\n]*\\n|\\n)))*?[ \\t]*ferry_means[ \\t]*(?:<-|=)[ \\t\\n]*replicate[ \\t]*[(][ \\t\\n]*(?:n[ \\t]*=[ \\t\\n]*)?2000(?![0-9.])[ \\t\\n]*,[ \\t\\n]*(?:expr[ \\t]*=[ \\t\\n]*)?(?:\\{[ \\t\\n]*)?mean[ \\t]*[(][ \\t\\n]*(?:x[ \\t]*=[ \\t\\n]*)?rexp[ \\t]*[(][ \\t\\n]*(?:(?:n[ \\t]*=[ \\t\\n]*)?25(?![0-9.])[ \\t\\n]*,[ \\t\\n]*(?:rate[ \\t]*=[ \\t\\n]*)?(?:0?\\.20*|1[ \\t]*\\/[ \\t]*5)(?![0-9.])|rate[ \\t]*=[ \\t\\n]*(?:0?\\.20*|1[ \\t]*\\/[ \\t]*5)(?![0-9.])[ \\t\\n]*,[ \\t\\n]*(?:n[ \\t]*=[ \\t\\n]*)?25(?![0-9.])|(?:0?\\.20*|1[ \\t]*\\/[ \\t]*5)(?![0-9.])[ \\t\\n]*,[ \\t\\n]*n[ \\t]*=[ \\t\\n]*25(?![0-9.]))[ \\t\\n]*[)](?:[ \\t\\n]*,[ \\t\\n]*na\\.rm[ \\t]*=[ \\t\\n]*(?:TRUE|T|FALSE|F))?[ \\t\\n]*[)](?:[ \\t\\n]*\\})?(?:[ \\t\\n]*,[ \\t\\n]*simplify[ \\t]*=[ \\t\\n]*(?:TRUE|T))?[ \\t\\n]*[)](?=[ \\t]*(?:$|[\\n;#]))))\\2[ \\t]*(?:;|#[^\\n]*\\n|\\n)(?=((?:(?:[^#;\\n\"\\x27]*(?:(?:\"[^\"\\n]*\"|\\x27[^\\x27\\n]*\\x27)[^#;\\n\"\\x27]*)*(?:;|#[^\\n]*\\n|\\n)))*?[ \\t]*(?:sd[ \\t]*[(][ \\t\\n]*(?:x[ \\t]*=[ \\t\\n]*)?ferry_means(?![A-Za-z0-9_.])[ \\t\\n]*(?:,[ \\t\\n]*na\\.rm[ \\t]*=[ \\t\\n]*(?:TRUE|T|FALSE|F))?[ \\t\\n]*[)]|(?:print|cat)[ \\t]*[(][ \\t\\n]*sd[ \\t]*[(][ \\t\\n]*(?:x[ \\t]*=[ \\t\\n]*)?ferry_means(?![A-Za-z0-9_.])[ \\t\\n]*(?:,[ \\t\\n]*na\\.rm[ \\t]*=[ \\t\\n]*(?:TRUE|T|FALSE|F))?[ \\t\\n]*[)][ \\t\\n]*[)]|round[ \\t]*[(][ \\t\\n]*sd[ \\t]*[(][ \\t\\n]*(?:x[ \\t]*=[ \\t\\n]*)?ferry_means(?![A-Za-z0-9_.])[ \\t\\n]*(?:,[ \\t\\n]*na\\.rm[ \\t]*=[ \\t\\n]*(?:TRUE|T|FALSE|F))?[ \\t\\n]*[)](?:[ \\t\\n]*,[ \\t\\n]*(?:digits[ \\t]*=[ \\t\\n]*)?[0-9]+)?[ \\t\\n]*[)])(?=[ \\t]*(?:$|[\\n;#]))))\\3", "gate":true, "ok":"Nice work. With rate = 0.2 (sigma = 5 min) and n = 25, sd(ferry_means) prints 1.003, matching 5 / sqrt(25) = 1.0 min.", "no":"Make sure your code sets set.seed(42), assigns replicate(2000, mean(rexp(25, rate = 0.2))) to ferry_means, and prints sd(ferry_means) without pasting console output."}
::hint Wrap `mean(rexp(25, rate = 0.2))` inside `replicate(2000, ...)` and assign it to `ferry_means`.
::hint Add `sd(ferry_means)` on the following line to print the simulated standard error.
::solution
```r
# Simulate 2,000 sample means of n = 25 ferry waits (rate = 0.2)
set.seed(42)
ferry_means <- replicate(2000, mean(rexp(25, rate = 0.2)))
sd(ferry_means)
#> [1] 1.003127
```

=== step === concept

## References

::prose-only the sources are text, not a visual

- [Central limit theorem (Wikipedia)](https://en.wikipedia.org/wiki/Central_limit_theorem): formal statement of convergence and the finite-variance condition.
- [Seeing Theory: Probability Distributions](https://seeing-theory.brown.edu/probability-distributions/index.html): Brown University interactive visual guide to distributions and sample averages.
- [R stats manual: Exponential distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html): reference for `rexp()` and its `rate` parameterization.
- [R stats manual: Cauchy distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html): reference for `rcauchy()`, a classic heavy-tailed distribution without finite variance.
- [R stats manual: Interquartile range](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/IQR.html): reference for `IQR()`, measuring middle-half spread when `sd()` fails.

=== step === complete

## Wrapping Up

You can now explain why sample averages turn bell-shaped and shrink at rate `sigma / sqrt(n)` while raw skewed data keep their shape, and why cutting standard error in half requires 4x the data.

In R, you can simulate sampling distributions of the mean with `replicate()`, `mean()`, and `rexp()`, check the `1 / sqrt(n)` scaling curve across sample sizes, and catch heavy-tailed Cauchy failures using `rcauchy()` and `IQR()`.
