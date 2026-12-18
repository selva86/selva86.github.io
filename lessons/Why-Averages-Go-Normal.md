---
title: "Probability and Estimation Lesson 5: The Central Limit Theorem"
post_type: "LESSON"
curriculum_id: "4.10.4"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "5"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
catalog_blurb: "See why sample averages turn bell shaped as n grows, and when they fail."
description: "See through R simulation why sample averages from skewed populations become normal with standard error sigma/sqrt(n), how skew sets sample size, and why Cauchy breaks the Central Limit Theorem."
keywords: "central limit theorem, R simulation, standard error, sample mean, skewed distribution, Cauchy distribution, finite variance"
---

=== step === cover
## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="Flat vector still life of a ceramic espresso cup, a mechanical stopwatch, and stacked kraft order slips" class="lesson-scene-img">

At a busy espresso counter, most single orders finish in 1 or 2 minutes, while a few big trays drag past 12 minutes. Single wait times are lopsided, nowhere near a bell curve.

Yet when you average batches of 16 orders at a time, those batch averages settle into a clean, symmetric bell.

- See why averaging erases skew and shrinks spread by a predictable rule.
- Check how large a sample you need when starting data are lopsided.
- Meet one concrete heavy-tailed case where averaging never settles.

=== step === concept
## One Order Is Skewed, Not Bell Shaped

Picture four real wait times timed at the counter: `1.2`, `1.8`, `2.5`, and `10.5` minutes. Most drinks come out fast, while one slow tray stretches the right tail far out.

In R, `rexp(n, rate = 1/4)` generates right-skewed waits like these, with a true population mean of `4` minutes and a population standard deviation of `4` minutes.

Below, we simulate 1,000 single orders and use `quantile(waits, 0.95)` to find the 95th percentile, the wait time that 95% of orders finish below.

```r
# Draw 1,000 single coffee wait times (mean = 4 min, sd = 4 min)
set.seed(101)
waits <- rexp(1000, rate = 1/4)
round(c(
  mean = mean(waits),
  sd = sd(waits),
  median = median(waits),
  p95 = quantile(waits, 0.95, names = FALSE)
), 2)
#>   mean     sd median    p95 
#>   3.87   3.75   2.78  11.60
```

Half of single orders finish in under `2.78` minutes (`median`), yet rare slow trays pull the `mean` up to `3.87` minutes and push the slowest 5% past `11.60` minutes (`p95`).

=== step === quiz
## Predict What Averaging Does

Single espresso waits are strongly right-skewed (mean `4` minutes, SD `4` minutes). Now suppose you group orders into batches of `n = 16`, take each batch average, and repeat 1,000 times.

Before running a single line of code, what shape will those 1,000 batch averages take?

::quiz {"correct":2, "gate":true, "retry":true}
- Still hard right-skewed, with the same 4-minute spread as single orders ::no One slow 12-minute order inside a batch of 16 gets pulled down toward 4 minutes by the 15 shorter orders around it.
- Roughly symmetric and bell-shaped, clustered tightly around 4 minutes ::ok Extreme waits almost never happen 16 times in a row, so batch averages pile up symmetrically around the true mean of 4 minutes.
- Completely flat between 1 and 12 minutes ::no Averages cluster near the center rather than spreading evenly, because most batches mix fast and slow orders.
::hint Think about what happens to a batch average when one slow 12-minute order lands alongside fifteen 2-minute orders.

=== step === concept
## Why Averages Cancel Out Skew

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/skew-to-bell.svg" alt="Four stacked distributions of coffee wait averages on a shared 0 to 14 minute axis showing single orders skewed right at n=1, softening at n=4, nearly bell-shaped at n=16, and tightly peaked around 4 minutes at n=64" class="lesson-diagram">

To see one 12-minute wait, you only need a single unlucky order. To see a 12-minute *average* across 16 orders, you would need 16 slow orders back to back.

High and low waits inside each batch offset each other, shrinking the spread of batch averages, called the **standard error (`SE`)**, while keeping the center at the population mean (`mu = 4` minutes).

By `n = 16` and `n = 64`, the shaded curve hugs the overlaid **dashed normal curve**. This pull toward symmetry is the **Central Limit Theorem (CLT)**, even when single observations are skewed.

=== step === concept
## How Fast the Spread Shrinks

Start with single coffee waits whose spread is `4.0` minutes (`n = 1`). Quadruple the batch size to `4`, `16`, and `64` orders, and the standard error cuts in half each step: `2.0`, `1.0`, and `0.5` minutes.

That halving pattern gives the **standard error formula**: `SE = sigma / sqrt(n)`, where `sigma` is the single-order standard deviation (`4` minutes) and `n` is the batch size.

Verify that shrinkage in R across 2,000 simulated batches per size and collect the results into a table with `data.frame()`.

```r
# Compare observed spread of 2,000 batch averages against 4 / sqrt(n)
set.seed(202)
avg_4  <- replicate(2000, mean(rexp(4,  rate = 1/4)))
avg_16 <- replicate(2000, mean(rexp(16, rate = 1/4)))
avg_64 <- replicate(2000, mean(rexp(64, rate = 1/4)))

data.frame(
  n = c(4, 16, 64),
  mean = round(c(mean(avg_4), mean(avg_16), mean(avg_64)), 2),
  observed_sd = round(c(sd(avg_4), sd(avg_16), sd(avg_64)), 2),
  formula_se = c(4 / sqrt(4), 4 / sqrt(16), 4 / sqrt(64))
)
#>    n mean observed_sd formula_se
#> 1  4 4.01        1.98        2.0
#> 2 16 4.01        1.03        1.0
#> 3 64 4.01        0.49        0.5
```

The simulated spreads (`1.98`, `1.03`, and `0.49` minutes) match the formula predictions (`2.0`, `1.0`, and `0.5`) almost to the hundredth, proving `sigma / sqrt(n)` governs how fast batch averages tighten around `4.01` minutes.

=== step === quiz
## Estimate the Standard Error

Our espresso counter has single-order standard deviation `sigma = 4` minutes. Suppose the cafe manager averages larger batches of `n = 100` orders.

Slide to the standard error predicted by `SE = sigma / sqrt(n)`.

::slider-guess {"gate":true, "min":0.1, "max":2.0, "step":0.1, "start":1.2, "answer":0.4, "tol":0.1, "label":"Standard error at n = 100 (minutes)", "unit":" min", "ok":"Spot on: 4 / sqrt(100) = 4 / 10 = 0.4 minutes. Averaging 100 orders squeezes batch spread down to one-tenth of a single order.", "no":"Divide sigma = 4 by sqrt(100). Remember that sqrt(100) is 10."}
::hint Plug sigma = 4 and n = 100 into SE = sigma / sqrt(n).
::hint Since sqrt(100) = 10, divide 4 by 10.

=== step === widget
## Test Four Starting Shapes

Does averaging only tame skewed coffee waits, or other non-normal shapes too?

The left panel shows a starting population. The right panel shows 1,200 sample averages on the same horizontal axis, with the green bell predicted by `sigma / sqrt(n)`.

- Start on **Skewed** and drag `n` from `1` up to `30` and `100` to watch the lopsided bars settle neatly inside the green bell.
- Switch to **Flat** and **Two humps**: notice how quickly both symmetric shapes turn bell-shaped, even by `n = 5` or `10`.
- Finish on **Heavy tail** and push `n` all the way to `100` to see what breaks.

::widget clt-sampler {"parent":"skew", "n":1}

=== step === quiz
## Lock In the Core Rule

Fill in the two blanks to summarize what you just verified in R and saw across the first three shapes (Flat, Skewed, and Two humps).

::fill-blank {"gate":true, "prompt":"As sample size n increases, sample averages stay centered on the population ___ and their standard error shrinks like sigma divided by ___.", "blanks":["mean","sqrt(n)"], "bank":["mean","sqrt(n)","n","maximum"], "ok":"Right: sample averages stay centered at the population mean mu, while their spread shrinks by 1 / sqrt(n).", "no":"Check both slots: averages keep the population center, and quadrupling n cuts the spread in half because of the square root."}
::hint Averaging moves the spread, not the center of the distribution.
::hint Quadrupling n halves the standard error, which points to sqrt(n) rather than n.

=== step === tryit
## Simulate Your Own Skewed Averages

Your turn to verify the rule for a new batch size: `n = 25` coffee orders. With `sigma = 4`, the formula predicts a standard error of `4 / sqrt(25) = 0.8` minutes.

Replace `NULL` using `replicate()`, `mean()`, and `rexp()` to simulate `2000` batch averages of size `n = 25` with `rate = 1/4`, then print both `mean(batch_means)` and `sd(batch_means)`.

```r
# Simulate 2,000 averages of 25 skewed wait times
set.seed(42)
n <- 25
# Build batch_means and check its average and spread below
batch_means <- NULL
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)[^#\\n]*<-\\s*NULL)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\brexp\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:1\\s*/\\s*4|0?\\.25))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(]\\s*batch_means\\b)(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bsd\\s*[(]\\s*batch_means\\b)[\\s\\S]+$", "gate":true, "ok":"Clean simulation: mean(batch_means) lands near 4.0 and sd(batch_means) matches 4 / sqrt(25) = 0.80.", "no":"Make sure you replace NULL with replicate(..., mean(rexp(n, rate = 1/4))) and compute both mean(batch_means) and sd(batch_means)."}
::hint Wrap mean(rexp(n, rate = 1/4)) inside replicate(2000, ...) to collect 2,000 batch averages.
::hint After creating batch_means, compute mean(batch_means) and sd(batch_means) to check the center and standard error.
::solution
```r
# Simulate 2,000 averages of 25 skewed wait times
set.seed(42)
n <- 25
batch_means <- replicate(2000, mean(rexp(n, rate = 1/4)))
c(mean = round(mean(batch_means), 2),
  sd = round(sd(batch_means), 2),
  formula = 4 / sqrt(n))
#>    mean      sd formula 
#>    3.99    0.80    0.80
```

=== step === concept
## How Large Must n Be?

In the interactive sampler, **Flat** and **Two humps** looked bell-shaped by `n = 5` or `10`, while **Skewed** still leaned right until roughly `n = 30`. Starting shape controls how fast the theorem kicks in.

- **Symmetric shapes** have balanced tails that cancel quickly, so small `n` (often `5` to `15`) is enough.
- **Strong right skew** needs larger batches (`n = 30` or more, and `100+` for extreme skew) before the normal curve matches the upper tail.

Watch that difference in R by comparing the simulated 95th percentile (`quantile()`) against the normal bell curve prediction (`qnorm()`) at `n = 4` versus `n = 40`.

```r
# Compare simulated 95th percentile of averages to the normal prediction
set.seed(303)
avg_4  <- replicate(4000, mean(rexp(4,  rate = 1/4)))
avg_40 <- replicate(4000, mean(rexp(40, rate = 1/4)))

sim_95 <- c(
  quantile(avg_4, 0.95, names = FALSE),
  quantile(avg_40, 0.95, names = FALSE)
)
norm_95 <- c(
  qnorm(0.95, mean = 4, sd = 4 / sqrt(4)),
  qnorm(0.95, mean = 4, sd = 4 / sqrt(40))
)
data.frame(
  n = c(4, 40),
  sim_95th = round(sim_95, 2),
  normal_95th = round(norm_95, 2),
  gap = round(sim_95 - norm_95, 2)
)
#>    n sim_95th normal_95th  gap
#> 1  4     7.73        7.29 0.44
#> 2 40     5.06        5.04 0.02
```

At `n = 4`, the normal curve underpredicts the slowest 5% of batch averages by `0.44` minutes (`7.73` vs `7.29`). By `n = 40`, that gap drops to `0.02` minutes (`5.06` vs `5.04`), close enough for real counter planning.

=== step === concept
## When the Theorem Fails: Infinite Variance

Does a larger `n` always rescue the bell curve? Think back to the **Heavy tail** tab that refused to settle even at `n = 100`.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/finite-vs-cauchy.svg" alt="Side-by-side running averages from n=1 to 500: left panel shows skewed coffee waits settling onto 4 minutes inside a shrinking band, right panel shows Cauchy averages jolting sharply downward at n=426 without stabilizing" class="lesson-diagram">

Each panel tracks a **running average**, recomputing the mean after each new draw from `n = 1` to `500`. Coffee waits (`rexp()`) settle onto `4` minutes, whereas heavy-tailed **Cauchy** draws (`rcauchy()`) suffer a sharp downward plunge at `n = 426`.

That plunge reveals the theorem's one non-negotiable condition: the population must have a **finite variance** (a finite `sigma`). Cauchy tails are so heavy that `sigma` does not exist, so one giant draw can always hijack the average.

Because `sd()` lurches wildly for Cauchy, `IQR()` (the middle-50% spread, 75th minus 25th percentile) tells the honest truth: averaging gives zero shrinkage.

=== step === quiz
## Predict the Cauchy Average

Suppose you simulate 2,000 averages of `n = 10` draws from `rcauchy()`, then 2,000 averages of `n = 1000` draws, and measure each middle-50% spread with `IQR()`.

::predict {"correct":2, "gate":true, "code":"c(n10 = IQR(replicate(2000, mean(rcauchy(10)))), n1000 = IQR(replicate(2000, mean(rcauchy(1000)))))", "ok":"Exactly right: both land right around 2. Because Cauchy has infinite variance, averaging 1,000 draws leaves the distribution just as wide as averaging 10 draws.", "no":"Cauchy has infinite variance, so giant new draws keep resetting the average. Raising n from 10 to 1,000 leaves the middle-50% spread (IQR) near 2 instead of shrinking it."}
- n1000 is 10 times smaller than n10, shrinking like 1 / sqrt(n)
- Both stay roughly around 2, because averaging never shrinks a Cauchy distribution
- n1000 drops close to 0 as extreme outliers cancel each other out
::hint For a standard Cauchy distribution, one new giant draw can outweigh the previous 999 draws combined.
::hint Remember the finite-variance condition: without a finite sigma, the sigma / sqrt(n) formula does not apply.

=== step === quiz
## Check When the Theorem Holds

Select every statement that is true about the Central Limit Theorem.

::multi-select {"correct":[1,2], "gate":true, "ok":"Well reasoned: finite-variance skewed populations do turn normal at larger n, symmetric shapes converge faster, Cauchy never stabilizes, and halving SE requires quadrupling n.", "no":"Check each rule carefully: recall the finite-variance condition, the effect of skew on n, and the square root inside sigma / sqrt(n)."}
- A strongly skewed population with finite variance still yields bell-shaped sample averages once n is large enough.
- Symmetric populations like a flat distribution turn bell-shaped at smaller n than hard-skewed populations.
- Any population, including Cauchy (rcauchy()), becomes bell-shaped once n reaches 1,000.
- Doubling the sample size n cuts the standard error of the sample mean in half.
::hint Two statements are true and two break a rule you tested earlier.
::hint Check the square root in SE = sigma / sqrt(n): does doubling n halve the denominator, or does quadrupling n?

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Core Team - The Exponential Distribution (`rexp`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html)
- [R Core Team - The Cauchy Distribution (`rcauchy`)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html)
- [OpenIntro Statistics - Foundations for Inference and the Central Limit Theorem](https://www.openintro.org/book/os/)
- [NIST/SEMATECH e-Handbook of Statistical Methods - Central Limit Theorem](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc14.htm)

=== step === complete
## Averages Explained

You can now show by simulation why averages from a skewed, finite-variance population settle into a bell curve centered at the population mean with standard error `sigma / sqrt(n)`.

You also know how strong skew raises the sample size `n` needed for that bell to appear, and why infinite-variance heavy tails like `rcauchy()` break averaging completely.
