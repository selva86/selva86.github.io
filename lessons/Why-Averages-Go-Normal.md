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
description: "Learn why sample averages turn bell shaped as sample size grows, how standard error shrinks as sigma divided by sqrt(n), and when heavy tails break the rule."
keywords: "central limit theorem, sampling distribution of the mean, standard error, skewed distribution, cauchy distribution, r simulation"
---

=== step === cover
## The Central Limit Theorem

<img src="www/lesson-scenes/Why-Averages-Go-Normal.svg" alt="A kraft bakery bag with a round loaf, a brass service bell, and a plain stopwatch illustrating checkout wait times" class="lesson-scene-img">

Picture a corner bakery counter during the morning rush. Most shoppers pay and leave in under a minute.

Every so often, a huge gift-box order stalls the line for four or five minutes. Single waits are wildly uneven.

- What happens to that lopsided pattern when you average batches of shoppers instead?
- And is there any case where averaging stops helping altogether?

=== step === concept
## Single waits are lopsided
::prose-only introduces the four-wait example and right-skewed shape before simulating in R

Start with four real checkout waits in minutes: `0.2`, `0.5`, `0.6`, and `2.7`. Their average is `1.0` minute, yet three of the four waits sit well below `1.0`.

Most values crowd near zero, while a few slow orders stretch far to the right. Statisticians call that shape **right-skewed**.

Because rare long delays pull the average up, a right-skewed shape has a **mean** noticeably above its **median** (middle value).

Statisticians often model wait times like these with an **exponential distribution**. Here the true population mean (`mu`) is `1` minute and the true standard deviation (`sigma`) is `1` minute.

=== step === concept
## Simulate 1,000 single waits in R
::prose-only the next step asks the learner to predict the averaged shape before revealing the curves

In R, `rexp(1000, rate = 1)` draws 1,000 random waits from that exponential model, where `rate = 1` means 1 shopper per minute on average (`mu = 1 / rate = 1`, `sigma = 1`). Here `set.seed(42)` locks the random draws so everyone gets the same numbers.

Below, `c()` bundles named summaries, `round(..., 2)` keeps two decimals, and `waits > 3` turns each wait into `TRUE` or `FALSE` so `sum()` counts every wait past three minutes.

```r
# Simulate 1,000 single bakery checkout waits (mean 1 min)
set.seed(42)
waits <- rexp(1000, rate = 1)
round(c(
  mean = mean(waits),
  sd = sd(waits),
  median = median(waits),
  over_3 = sum(waits > 3),
  max = max(waits)
), 2)
#>   mean     sd median over_3    max 
#>   1.08   1.08   0.76  63.00   8.46 
```

The mean (`1.08`) sits well above the median (`0.76`), showing clear right skew. The sample spread (`sd = 1.08`) matches the model, `63` shoppers waited past three minutes, and the longest hit `8.46` minutes.

=== step === quiz
## Predict the shape of batch averages

Now stop tracking one shopper at a time. Instead, group shoppers into batches of `5` and record each batch's average wait.

Before you run the simulation, predict what the shape of 1,000 five-wait averages will look like.

::predict {"correct":2, "gate":true, "code":"replicate(1000, mean(rexp(5, rate = 1)))", "ok":"Yes! Inside a batch of five, one slow order gets diluted by four typical quick orders, so the pile shifts into a rounder mound near 1.", "no":"Think about how rare it is for all five shoppers in one batch to hit a long delay at the same time."}
- The same sharp spike at zero with a long tail past 8 minutes
- A much rounder mound centered near 1 minute with far fewer extremes
- A flat bar where every average between 0 and 4 is equally likely
::hint Ask how likely it is to draw five slow 4-minute orders in a row.
::hint Inside a batch of five, high waits cancel out against typical short waits.

=== step === concept
## Averaging pulls extremes toward the center

Remember our four waits: `0.2`, `0.5`, `0.6`, and `2.7`. The `2.7`-minute outlier looked huge alone, yet averaged with three quick orders it dropped to `1.0`.

To pull a whole batch average far above `1.0`, nearly every shopper in that batch must be slow. As batch size `n` (waits per average) grows, the pile turns symmetric and bell-shaped.

That reliable shift is **the Central Limit Theorem (CLT)**: averages of **independent** draws with **finite variance** approach a normal (bell) curve centered at `mu`.

Here **independent** means one shopper's wait does not affect the next. **Finite variance** means spread squared (`sd^2`) stays bounded instead of blowing up to infinity.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/clt-averaging-stages.svg" alt="Three side-by-side curves on a pinned 0 to 4 minute axis showing Exp(1) waits turning from sharply right-skewed at n=1 to a tight symmetric bell matching a dashed normal curve at n=30" class="lesson-diagram">

The x-axis stays pinned from `0` to `4` minutes across all three panels. By `n = 30`, the exact curve hugs the **dashed orange normal curve**, while SD shrinks from `1.00` to `0.45` to `0.18`.

=== step === concept
## Check the diagram with simulated batches
::prose-only verifying the simulated averages and spreads from the diagram directly in R

Let us compare simulated batches against those theoretical numbers in R. We will simulate 2,000 batches at `n = 1`, `n = 5`, and `n = 30`.

`replicate(2000, ...)` repeats the same batch average 2,000 times, and `c()` bundles labeled results into one neat row.

```r
# Compare batch averages of 1, 5, and 30 bakery waits
set.seed(42)
m1  <- replicate(2000, mean(rexp(1, rate = 1)))
m5  <- replicate(2000, mean(rexp(5, rate = 1)))
m30 <- replicate(2000, mean(rexp(30, rate = 1)))
round(c(mean_1 = mean(m1), mean_5 = mean(m5), mean_30 = mean(m30)), 2)
round(c(sd_1 = sd(m1), sd_5 = sd(m5), sd_30 = sd(m30)), 2)
#>  mean_1  mean_5 mean_30 
#>    1.04    1.00    0.99 
#>  sd_1  sd_5 sd_30 
#>  1.02  0.45  0.18
```

The simulated means stay near `1.00` (`1.04`, `1.00`, and `0.99` minutes). The spreads drop from `1.02` at `n = 1` to `0.45` at `n = 5` and `0.18` at `n = 30`, closely matching the diagram.

=== step === concept
## How fast the spread shrinks

Look back at those three spreads: `1.02`, `0.45`, and `0.18`. Going from `n = 1` to `n = 30` did not shrink the spread by a factor of `30`.

Instead, the spread of sample averages shrinks with the **square root of n**. We call that spread the **standard error**, written `SE = sigma / sqrt(n)`, where `sigma` is the population standard deviation.

For our bakery waits (`sigma = 1` minute), three batch sizes make the rule easy to feel:

- At `n = 4`, `SE = 1 / sqrt(4) = 0.50` minutes.
- At `n = 16`, `SE = 1 / sqrt(16) = 0.25` minutes.
- At `n = 100`, `SE = 1 / sqrt(100) = 0.10` minutes.

<img src="www/lesson-diagrams/Why-Averages-Go-Normal/se-sqrt-curve.svg" alt="Curve plotting standard error 1 divided by sqrt(n) from n=1 to 100 with labeled points at n=1, 4, 16, 25, and 100 and a dashed callout showing 4x batch size halves SE from 0.50 to 0.25" class="lesson-diagram">

That square-root curve carries a practical price tag: to cut the standard error in half, you must collect **4 times** as many waits per batch.

=== step === quiz
## Estimate the standard error

Now picture a busier lunch rush where single waits have `sigma = 2` minutes. You average batches of `n = 16` shoppers.

Slide to the standard error (`SE = sigma / sqrt(n)`) when `sigma = 2` minutes and `n = 16`.

::slider-guess {"gate":true, "min":0.1, "max":2.0, "step":0.05, "start":1.0, "answer":0.5, "tol":0.05, "label":"Standard error (min) for sigma = 2, n = 16:", "unit":" min", "ok":"Spot on! 2 divided by sqrt(16) is 2 / 4 = 0.50 minutes.", "no":"Divide sigma = 2 by the square root of 16 (which is 4), not by 16 itself."}
::hint Use the formula SE = sigma / sqrt(n) with sigma = 2 and n = 16.
::hint The square root of 16 is 4, so compute 2 divided by 4.

=== step === widget
## Explore four populations live

So far you tested one right-skewed shape. Does averaging also turn a flat bar or a two-hump mixture into a bell?

Use the switches below to test all four shapes while keeping the x-axis fixed across both panels:

- **Flat**: every value equally likely.
- **Skewed**: our bakery waits (`mu = 1`, `sigma = 1`).
- **Two humps**: a split mixture with two peaks.
- **Heavy tail**: extreme outliers (peek here last; we unpack why it breaks shortly).

Drag **sample size n** from `1` up to `30` and `100` on the first three shapes (**Flat**, **Skewed**, and **Two humps**). Watch the green normal curve snap onto the bars, and see the spread match `sigma / sqrt(n)`.

::widget clt-sampler {"parent":"skew","n":1}

The button inside the widget also runs a quick R preview comparing skewed waits to that extreme heavy tail.

=== step === quiz
## Complete the core promise

Fill in the three blanks to lock in what the Central Limit Theorem promises whenever a population has finite variance.

::fill-blank {"gate":true, "prompt":"As batch size n grows, sample averages from a population with finite variance settle into a ___ shape centered at the population ___, with standard error equal to sigma divided by ___.", "blanks":["normal","mean","sqrt(n)"], "bank":["normal","mean","sqrt(n)","skewed","median","n"], "ok":"Exactly right: bell-shaped (normal), centered at the population mean, with spread sigma / sqrt(n).", "no":"Check all three pieces: the shape of the curve, its center, and the square-root denominator for standard error."}
::hint Averaging smooths out skew and aims at the average of the population, not the middle value.
::hint Remember that quadrupling n only cuts the spread in half.

=== step === concept
## When the theorem needs a bigger n
::prose-only contrasts two right-skewed simulations numerically with mean, median, and max

In the explorer, **Flat** turned bell-shaped almost right away, while **Skewed** still leaned right at `n = 5`. That reveals a key trap: `n = 30` is **not** a magic switch.

Squaring each wait (`rexp(30, rate = 1)^2`) barely moves short waits (`0.5^2 = 0.25`) but explodes long ones (`4^2 = 16`), pulling the true mean up from `1.00` to `2.00`.

Compare 30-wait averages for ordinary versus squared waits, then try `n = 100`.

```r
# Compare moderate (n = 30) vs stronger right skew (n = 30, 100)
set.seed(7)
mod30 <- replicate(2000, mean(rexp(30, rate = 1)))
sq30  <- replicate(2000, mean(rexp(30, rate = 1)^2))
sq100 <- replicate(2000, mean(rexp(100, rate = 1)^2))
round(c(mod_mean = mean(mod30), mod_med = median(mod30), mod_max = max(mod30)), 2)
round(c(sq_mean = mean(sq30), sq_med = median(sq30), sq_max = max(sq30)), 2)
round(c(sq100_mean = mean(sq100), sq100_med = median(sq100), sq100_max = max(sq100)), 2)
#> mod_mean  mod_med  mod_max 
#>     1.00     1.00     1.75 
#> sq_mean  sq_med  sq_max 
#>    1.99    1.84    8.18 
#> sq100_mean  sq100_med  sq100_max 
#>       2.01       1.96       3.93
```

At `n = 30`, ordinary waits are balanced (`mod_mean = 1.00`, `mod_med = 1.00`, `mod_max = 1.75`). Squared waits still lean right: `sq_mean` (`1.99`) sits above `sq_med` (`1.84`) because rare long delays pull the mean up, with `sq_max` spiking to `8.18`.

At `n = 100`, squared waits rebalance (`sq100_mean = 2.01`, `sq100_med = 1.96`), cutting the max spike from `8.18` down to `3.93` (`sq100_max`).

That contrast explains how big `n` needs to be:

- **Symmetric or flat shapes** often look bell-shaped by `n = 5` to `10`.
- **Moderately skewed waits** (like `rexp(n, rate = 1)`) look fairly bell-shaped around `n = 30`.
- **Strongly skewed waits** can still trail out at `n = 30` and need `n = 100` or more.

=== step === tryit
## Simulate batch averages yourself

Before we look at the one case where averaging breaks completely, put your simulation skills to work on ordinary bakery waits to verify the standard error rule.

Here each wait still uses `rate = 1` (`sigma = 1` minute), so the target standard error for `n = 25` is `1 / sqrt(25) = 0.20`.

1. Use `replicate()`, `mean()`, and `rexp()` to simulate `1000` sample averages of `25` waits each.
2. Print the standard deviation (`sd()`) of those `1000` averages to check it against `1 / sqrt(25) = 0.20`.

You can name your vector anything you like. Adding `set.seed(42)` keeps your run repeatable, though it is optional.

```r
# Simulate 1,000 averages of 25 bakery waits (rate = 1) and check sd()

```

::check {"regex":"^(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\breplicate\\s*[(]\\s*(?:(?:n\\s*=\\s*)?(?:1000|1[eE]\\+?0*3)(?![0-9.eE])\\s*,|expr\\s*=\\s*(?:[^()#]|[(](?:[^()#]|[(][^()#]*[)])*[)])*,\\s*n\\s*=\\s*(?:1000|1[eE]\\+?0*3)(?![0-9.eE])\\s*[,)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\brexp\\s*[(]\\s*(?:(?:n\\s*=\\s*)?25(?![0-9.eE])\\s*(?:,\\s*(?:rate\\s*=\\s*)?1(?:\\.0+)?(?![0-9.eE])\\s*)?[)]|rate\\s*=\\s*1(?:\\.0+)?(?![0-9.eE])\\s*,\\s*(?:n\\s*=\\s*)?25(?![0-9.eE])\\s*[)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bsd\\s*[(])", "gate":true, "ok":"Nice work! Your simulated spread should sit right around 0.20 minutes, matching 1 / sqrt(25).", "no":"Make sure your code calls replicate(1000, ...), averages rexp(25, rate = 1) with mean(), and measures the spread with sd()."}
::hint Build the simulation with replicate(1000, mean(rexp(25, rate = 1))) and save it to a vector.
::hint Pass that vector into sd() (and mean() if you want to check the center too).
::solution
```r
# Simulate 1,000 averages of 25 bakery waits
set.seed(42)
batch_means <- replicate(1000, mean(rexp(25, rate = 1)))
round(mean(batch_means), 3)
round(sd(batch_means), 3)
#> [1] 1.01
#> [1] 0.198
```

=== step === concept
## When averaging never settles: Cauchy
::prose-only the heavy tail counterexample was visualized in the interactive widget earlier

Remember the **Heavy tail** tab in the explorer? Every rule has a boundary, and for the Central Limit Theorem that boundary is **finite variance**.

Consider four draws: `0.2`, `0.5`, `-0.3`, and `1000`. One monster value sends their average straight to `250.1`. Adding more ordinary values never reliably dilutes shocks thousands of times bigger.

In R, `rcauchy(n)` draws from the **Cauchy** distribution, centered symmetrically around `0` with infinite variance. Since Cauchy has no real `sd()`, we track the middle 50% width using `IQR()` (the **interquartile range**).

Below, `abs()` takes distance from zero regardless of sign, so `max(abs(...))` catches the largest swing in either direction.

```r
# Compare middle-50% spread (IQR) and largest swing for Cauchy averages
set.seed(42)
c1   <- replicate(2000, mean(rcauchy(1)))
c10  <- replicate(2000, mean(rcauchy(10)))
c100 <- replicate(2000, mean(rcauchy(100)))
round(c(iqr_1 = IQR(c1), iqr_10 = IQR(c10), iqr_100 = IQR(c100)), 2)
round(c(max_1 = max(abs(c1)), max_10 = max(abs(c10)), max_100 = max(abs(c100))), 1)
#>   iqr_1  iqr_10 iqr_100 
#>    1.88    1.95    2.06 
#>   max_1  max_10 max_100 
#> 12685.5   482.5  4864.9
```

The middle-50% width (`IQR()`) refuses to shrink: `1.88` at `n = 1`, `1.95` at `n = 10`, and `2.06` at `n = 100`.

The largest distance from zero swings wildly: `12,685.5` at `n = 1`, `482.5` at `n = 10`, and `4,864.9` units from zero at `n = 100`.

=== step === quiz
## Match each population to its average

Match each starting population on the left with how its batch averages behave as `n` grows.

::match {"gate":true, "prompt":"Pair each population shape with the behavior of its sample mean.", "pairs":[["Flat (every value equally likely)","Turns bell-shaped fast, often by n = 5 to 10"],["Right-skewed bakery waits","Looks bell-shaped around n = 30"],["Heavy-tailed Cauchy draws","Never settles, spread stays wide at any n"]], "ok":"Clean sweep! Symmetry speeds up the bell, skew slows it down, and infinite variance breaks it completely.", "no":"Compare the three shapes: flat is already symmetric, bakery waits are skewed but finite, and Cauchy has infinite variance."}
::hint Which population is symmetric from the start?
::hint Only one of these three has no finite variance.

=== step === quiz
## Spot why the theorem fails

A teammate takes `n = 500` draws from `rcauchy()` (centered symmetrically at `0`) and assumes `mean()` must now sit tightly near `0` with a tiny standard error. What actually goes wrong?

::quiz {"correct":1, "gate":true, "retry":true}
- Cauchy has infinite variance, so rare extreme draws keep hijacking the average even at n = 500. ::ok Right! Without finite variance, averaging 500 draws never shrinks the spread.
- A sample size of 500 is slightly too small; pushing n to 1,000 makes the spread shrink like 1 / sqrt(n). ::no Even n = 1,000 or 1,000,000 will not stabilize Cauchy averages because the variance does not exist.
- Cauchy is right-skewed like bakery waits, so its averages drift steadily above zero. ::no Cauchy is symmetric around zero; the failure comes from extreme heavy tails and infinite variance, not right skew.
::hint Recall whether Cauchy satisfies the finite-variance condition behind the CLT.
::hint Ask what happened to IQR() when n jumped from 1 to 100 in the simulation.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: The Exponential Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Exponential.html) - reference for `rexp()` and the rate parameter.
- [R Documentation: The Cauchy Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Cauchy.html) - reference for `rcauchy()`.
- [Seeing Theory: Probability Distributions](https://seeing-theory.brown.edu/probability-distributions/index.html) - interactive visual introduction to probability distributions and averages.
- [Wikipedia: Central Limit Theorem](https://en.wikipedia.org/wiki/Central_limit_theorem) - statement, conditions, and finite-variance requirement.
- [Wikipedia: Cauchy Distribution](https://en.wikipedia.org/wiki/Cauchy_distribution) - why the mean and variance are undefined.

=== step === complete
## You can now spot when averages go normal

You simulated right-skewed bakery waits and saw batch averages settle into a symmetric bell centered at the population mean, with spread shrinking as `sigma / sqrt(n)`.

You also learned why strong skew asks for a larger `n` than `30`, and why infinite-variance heavy tails like `rcauchy()` break averaging altogether. Next up in Lesson 6, you will generalize this idea to other statistics like medians, maxima, and proportions.
