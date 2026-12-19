---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Tell fixed-trial Binomial counts apart from open-ended Poisson arrivals, compute exact and upper-tail probabilities in R without off-by-one errors, and spot overdispersion by comparing variance to mean."
keywords: "binomial distribution R, poisson distribution R, dbinom, pbinom, dpois, ppois, lower.tail, overdispersion, equidispersion, count data"
post_type: "LESSON"
curriculum_id: "4.10.3"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "4"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
course_next: "Why-Averages-Go-Normal.html"
catalog_blurb: "Tell a fixed-count problem from an open-ended one, and compute either exactly."
---

=== step === cover
## Binomial and Poisson Distributions
<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Flat vector illustration of a spoked bicycle wheel, a tire pressure gauge, and a tally clipboard on a workbench" class="lesson-scene-img">

Two counts hit a neighborhood bike repair shop on the same Tuesday, and both average **2.4**.

First: out of a morning batch of **12 inner tubes**, how many leak? Second: between noon and 1 PM, how many **walk-in riders** show up with flats?

- One count hits a hard wall at 12.
- The other can climb past 12 on a rainy afternoon.

Pick the wrong count model, and both your extreme-day chances and your staffing plan go sideways.

=== step === concept
## Fixed Trials vs. Open Arrivals

Both counts are whole numbers (`0, 1, 2, ...`). What separates them is whether you know the ceiling before you start counting.

| Question | Morning tube batch | Afternoon walk-ins |
|---|---|---|
| Upper ceiling? | Hard wall at 12 tubes | No fixed upper limit |
| What you know | `n = 12` trials, leak probability `p = 0.20` (since `2.4 / 12 = 0.20`) | Rate `lambda = 2.4` per hour |
| Average count | 2.4 leaking tubes | 2.4 walk-in riders |
| Distribution | **Binomial** | **Poisson** |

Use **Binomial** when you test a fixed `n` independent yes-or-no trials with the same probability `p` each time. In statistics, "success" just means the outcome you are counting, even if that outcome is a leaking tube.

Use **Poisson** when events arrive independently over a fixed window of time, distance, or area at a steady average rate `lambda`, with no built-in cap.

=== step === quiz
## Classify Four Fresh Shop Counts

Match each shop count to the model that fits its setup.

::match {"gate":true, "prompt":"Match each count on the left to its distribution on the right:", "pairs":[["Defective brake cables in a sealed box of 20","Binomial (fixed n = 20)"],["Walk-in derailleur tweaks per Saturday hour","Poisson (open time window)"],["Punctures logged along a 50 km bike trail","Poisson (open stretch of distance)"],["Bikes passing inspection out of 15 checked","Binomial (fixed n = 15)"]], "ok":"Clean read. A sealed box of 20 and a batch of 15 set a hard ceiling n, while Saturday hours and a 50 km trail leave the arrival count open-ended.", "no":"Look for a hard ceiling. Whenever you count outcomes out of a fixed batch of n independent trials, pick Binomial. Whenever events occur across time or distance with no upper cap, pick Poisson."}
::hint Ask one question first: could the count exceed some known batch size, or is there no fixed cap?
::hint Notice that a Poisson window can be distance (a 50 km trail), not only clock time.

=== step === concept
## Counting Fixed-Batch Leaks in R

Suppose one morning batch of 12 refurbished tubes produces 6 leaks. Before blaming the supplier, check how rare that outcome is when each tube leaks independently with probability `p = 0.20`.

R uses two short prefixes for discrete counts:

- `dbinom()` is the **probability mass function** (PMF) for one exact count `k`.
- `pbinom()` is the **cumulative distribution function** (CDF) for **at most** `q`.

We compute `at_most_5 = pbinom(5, ...)` because its complement `1 - at_most_5` gives the chance of **6 or more** leaks, and we print the batch mean and variance alongside it.

```r
# Check how unusual 6 leaking tubes out of 12 is when p = 0.20
n <- 12; p <- 0.20
round(c(exact_6 = dbinom(6, size = n, prob = p),
        at_most_5 = pbinom(5, size = n, prob = p),
        mean = n * p,
        variance = n * p * (1 - p)), 4)
#>   exact_6 at_most_5      mean  variance 
#>    0.0155    0.9806    2.4000    1.9200
```

In a normal batch of 12 tubes, there is only a **1.55%** chance of **exactly 6** leaks (`exact_6 = 0.0155`), and a **98.06%** chance of **5 or fewer** (`at_most_5 = 0.9806`), leaving **1.94%** for **6 or more** leaks.

For any Binomial count, `mean = n * p` and `variance = n * p * (1 - p)`. Because `1 - p` (`0.80`) is strictly below `1`, the **variance** (`1.92`) sits **below the mean** (`2.40`), since the ceiling at `n` caps how high counts can swing.

=== step === widget
## Feel Chance Fluctuate in a Fixed Batch

Numbers click faster once you watch full batches pile up. Each simulated batch below tests **12 independent tubes** that each leak **20%** of the time, coloring **6 or more leaks** in orange.

::widget luck-simulator {"trials": 12, "p": 0.2, "observed": 6, "unit": "leaking tubes", "seed": 6}

Press **Run 1,000** and watch how rarely pure chance hits **6 or more leaking tubes**. That simulated ~2% matches the exact 1.94% tail from Slide 4 (`1 - 0.9806`). Next, switch to open-ended afternoon arrivals where there is no 12-tube ceiling.

=== step === concept
## Open-Ended Arrivals with Poisson

Now leave the test bench for the front door. Afternoon walk-in riders arrive at an average rate of `lambda = 2.4` per hour, with no fixed upper limit.

The Poisson helpers `dpois` and `ppois` mirror `dbinom` and `pbinom`, taking a single rate `lambda` instead of `size` and `prob`.

```r
# Compare Poisson(2.4) probabilities and check the upper wall at 13
lam <- 2.4
round(c(exact_0 = dpois(0, lambda = lam),
        exact_4 = dpois(4, lambda = lam),
        at_most_4 = ppois(4, lambda = lam)), 4)
#>   exact_0   exact_4 at_most_4 
#>    0.0907    0.1254    0.9041
round(c(binom_13 = dbinom(13, size = 12, prob = 0.20),
        pois_13 = dpois(13, lambda = lam)), 6)
#> binom_13  pois_13 
#>    0e+00    1e-06
```

In a typical hour at `lambda = 2.4`, there is about a **9.1%** chance of zero walk-ins (`exact_0 = 0.0907`), a **12.5%** chance of exactly 4 (`exact_4 = 0.1254`), and a **90.4%** chance of 4 or fewer walk-ins (`at_most_4 = 0.9041`).

At 13, Binomial drops to `0` (`0e+00`) because only 12 tubes exist. Poisson gives `0.000001` (`1e-06`): tiny, yet never zero.

To see what happens to the variance, think of the hour as `n = 1,000` tiny slots, each with arrival probability `p = 0.0024` (since `2.4 / 1,000 = 0.0024`). Because `1 - p = 0.9976` is almost `1`, the Binomial variance `n * p * (1 - p) = 2.394` barely shrinks below `2.4`.

Unlike the 12-tube batch (where variance fell to `1.92`), an open-ended Poisson count lands right on **variance equal to mean** (`mean = variance = lambda = 2.4`), a balance called **equidispersion**.

=== step === concept
## Dodging the Discrete Off-by-One Trap

Slide 6 found the chance of 4 or fewer walk-ins at `lambda = 2.4`. Now flip that question at the same rate (`lambda = 2.4`): suppose you call in a second mechanic whenever the walk-in count `X` is **5 or more** (`P(X >= 5)`).

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/upper-tail-off-by-one.svg" alt="Bar chart of Poisson(2.4) probabilities showing P(X >= 5) includes bar 5 via 1 - ppois(4, 2.4) = 0.0959 while 1 - ppois(5, 2.4) = 0.0357 drops bar 5" class="lesson-diagram">

Because `ppois(q, lam)` sums every integer from `0` through `q` **inclusive**, writing `1 - ppois(5, lam)` wipes out bar 5 too. You can also skip `1 -` by passing `lower.tail = FALSE`, which tells R to sum every integer strictly above `q` directly.

```r
# Compare wrong P(X > 5) against right P(X >= 5) for lambda = 2.4
lam <- 2.4
round(c(wrong_gt_5 = 1 - ppois(5, lambda = lam),
        right_ge_5 = 1 - ppois(4, lambda = lam),
        tail_false = ppois(4, lambda = lam, lower.tail = FALSE),
        bar_5_gap = dpois(5, lambda = lam)), 4)
#> wrong_gt_5 right_ge_5 tail_false  bar_5_gap 
#>     0.0357     0.0959     0.0959     0.0602
```

In shop terms, calling in a second mechanic (5 or more walk-ins) happens in **9.6%** of hours (`right_ge_5 = 0.0959`, matching `tail_false = 0.0959`), not **3.6%** (`wrong_gt_5 = 0.0357`), because dropping bar 5 loses **6.0%** (`bar_5_gap = 0.0602`).

For **at least** `k` using either cumulative function (`pbinom` or `ppois`), pass `k - 1` with `lower.tail = FALSE` (or `1 - p*(k - 1, ...)`).

Passing `lower.tail = FALSE` lets R sum the upper tail directly, avoiding rounding loss when subtracting a cumulative probability very close to `1`.

=== step === quiz
## Predict the Upper-Tail Mistake

Back at the morning tube batch (`n = 12`, `p = 0.20`), you already saw two numbers: `pbinom(5, 12, 0.20) = 0.9806` and `dbinom(6, 12, 0.20) = 0.0155`.

::predict {"correct":4, "gate":true, "code":"round(pbinom(6, size = 12, prob = 0.20, lower.tail = FALSE), 4)", "ok":"Sharp catch. Because q is 6, lower.tail = FALSE sums only 7 through 12 (P(X > 6)). That removes bar 6 (0.0155) from 1 - 0.9806 = 0.0194, leaving 0.0039.", "no":"Remember that lower.tail = FALSE returns P(X > q), never P(X >= q). First find P(X >= 6) = 1 - 0.9806 = 0.0194, then subtract the missing bar dbinom(6) = 0.0155."}
- 0.9806
- 0.0194
- 0.0155
- 0.0039
::hint `pbinom(6, ..., lower.tail = FALSE)` excludes 6 itself, so it returns `P(X >= 7)`.
::hint Subtract `dbinom(6, 12, 0.20) = 0.0155` from `1 - pbinom(5, 12, 0.20) = 0.0194`.

=== step === tryit
## Practice: Rainy-Saturday Walk-In Risk

On a rainy Saturday, walk-in flat fixes rise to an average rate of **3.5 per hour** (stored in `lam <- 3.5` below).

Compute the probability of **6 or more** walk-ins in an hour using `ppois()` with `lower.tail = FALSE`.

```r
# Compute P(X >= 6) for Poisson walk-ins averaging 3.5 per hour
lam <- 3.5

```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*>[ \\t])(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\\x22\\x27]*;)?[ \\t]*(?:[A-Za-z.][A-Za-z0-9._]*[ \\t]*(?:<-|=)(?!=)[ \\t]*)?(?:round\\s*[(]\\s*(?:x\\s*=\\s*)?ppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._]))|lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*(?:q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_]))|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*(?:q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])|lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])))(?:\\s*,\\s*log\\.p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._]))?\\s*[)]\\s*,\\s*(?:digits\\s*=\\s*)?[1-9][0-9]*\\s*[)]|ppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*(?:(?:lambda\\s*=\\s*)?(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._]))|lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*(?:q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_]))|lower\\.tail\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._])\\s*,\\s*(?:q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])\\s*,\\s*lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])|lambda\\s*=\\s*(?:lam|3\\.50*)(?![A-Za-z0-9._])\\s*,\\s*q\\s*=\\s*(?:5(?:L|\\.0+)?|6\\s*-\\s*1|[(]\\s*6\\s*-\\s*1\\s*[)])(?![0-9.A-Za-z_])))(?:\\s*,\\s*log\\.p\\s*=\\s*(?:FALSE|F)(?![A-Za-z0-9._]))?\\s*[)])[ \\t]*(?:;[ \\t]*)?(?:#[^\\n]*)?(?:\\r?\\n|$))", "gate":true, "ok":"Spot on. Passing q = 5 with lower.tail = FALSE keeps 6 in the upper tail and prints 0.1424 (14.2%).", "no":"Check three pieces: call ppois() (not dpois or pbinom), pass 5 (which is 6 - 1) as the first argument, and include lower.tail = FALSE. Leave out any console output like #>."}
::hint Remember that `ppois(q, lam, lower.tail = FALSE)` returns `P(X > q)`, so which integer belongs in `q` to keep `6` inside the tail?
::hint Pass `5` (or `6 - 1`), `lambda = lam`, and `lower.tail = FALSE`. You can optionally wrap the call in `round(..., 4)`.
::solution
```r
# Compute P(X >= 6) for Poisson walk-ins averaging 3.5 per hour
lam <- 3.5
round(ppois(5, lambda = lam, lower.tail = FALSE), 4)
#> [1] 0.1424
```

=== step === concept
## Check Variance Against Mean

Poisson assumes riders arrive at a steady `2.4` per hour all week. On real shop logs, dry afternoons stay quiet while sudden rainstorms pack the door.

Run this check on 40 recorded afternoon walk-in hours.

```r
# Check variance against mean on 40 afternoon walk-in hours
walk_ins <- c(5, 3, 1, 7, 0, 2, 2, 4, 0, 5, 6, 0, 0, 5, 0, 0, 1, 0, 1, 3,
              0, 0, 4, 1, 3, 8, 6, 3, 9, 2, 0, 1, 0, 0, 2, 4, 7, 1, 0, 0)
round(c(mean = mean(walk_ins),
        variance = var(walk_ins),
        var_over_mean = var(walk_ins) / mean(walk_ins)), 2)
#>          mean      variance var_over_mean 
#>          2.40          6.81          2.84
```

The average still equals `2.40`, yet the variance jumps to `6.81` (**2.84 times** the mean). When `var(x)` rises well above `mean(x)`, the counts show **overdispersion**.

=== step === concept
## Where Plain Poisson Misses

Because a plain Poisson locks `variance = mean`, it cannot stretch wide enough to match real bursty shop hours. It misses on **both ends** at once.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/poisson-overdispersion.svg" alt="Bar chart comparing 40 observed bike shop walk-in hours to a plain Poisson(2.4) curve, showing 35.0% observed zeros vs 9.1% Poisson and 15.0% observed 6+ hours vs 3.6% Poisson" class="lesson-diagram">

To get observed proportions in R, `mean(walk_ins == 0)` and `mean(walk_ins >= 6)` treat `TRUE` as `1` and `FALSE` as `0`, averaging the matching hours.

```r
# Compare observed quiet and rush proportions to plain Poisson(2.4)
walk_ins <- c(5, 3, 1, 7, 0, 2, 2, 4, 0, 5, 6, 0, 0, 5, 0, 0, 1, 0, 1, 3,
              0, 0, 4, 1, 3, 8, 6, 3, 9, 2, 0, 1, 0, 0, 2, 4, 7, 1, 0, 0)
round(c(obs_zero = mean(walk_ins == 0),
        pois_zero = dpois(0, mean(walk_ins)),
        obs_6plus = mean(walk_ins >= 6),
        pois_6plus = ppois(5, mean(walk_ins), lower.tail = FALSE)), 3)
#>   obs_zero  pois_zero  obs_6plus pois_6plus 
#>      0.350      0.091      0.150      0.036
```

- **Zero hours:** Poisson predicts **9.1%** (`0.091`), yet the shop logged **35.0%** (`0.350`), nearly 4x as many quiet hours.
- **Extreme spikes (6+ riders):** Poisson predicts **3.6%** (`0.036`), yet the shop hit **15.0%** (`0.150`), over 4x as many rush hours.

Always compare `var(x)` against `mean(x)` before trusting Poisson tail probabilities for staffing or inventory risk.

=== step === quiz
## Check the Variance Rules

Select every statement that holds true for the count models and real logs you saw.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"All three hold. Poisson pins variance to mean, Binomial compresses variance below mean by (1 - p), and overdispersion causes plain Poisson to understate both zeros and extreme upper-tail spikes.", "no":"Re-check statement 3. With overdispersed counts, plain Poisson predicts too few zeros (9.1% vs 35.0%), not too many."}
- A plain Poisson model sets variance equal to the mean.
- A Binomial(12, 0.20) count has variance smaller than its mean.
- On overdispersed counts, plain Poisson overstates how often zero happens.
- On overdispersed counts, plain Poisson understates extreme upper-tail spikes.
::hint Compare the variance formulas for Binomial (`n * p * (1 - p)`) and Poisson (`lambda`).
::hint Recall the two ends of the 40-hour shop log: zero-rider hours and 6+ rush hours.

=== step === quiz
## Handle an Overdispersed Fleet Log

A courier fleet logs 50 weekly flat-tire counts with `mean = 4.0` and `var = 11.2`. Your manager asks for `ppois(7, 4.0, lower.tail = FALSE)` to plan spare tubes for weeks with 8 or more flats. What should you do?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right judgment. Variance is 2.8 times the mean (11.2 vs 4.0), so plain Poisson will understate both zero-flat weeks and 8+ flat spikes. Flag the overdispersion before basing stock on that tail.", "no":"Check the variance first. Plain Poisson ignores that 11.2 is 2.8x larger than 4.0, subtracting 1 shifts the mean to the wrong value, and Binomial(50, 0.08) squeezes variance even tighter to 3.68 (below 4.0)."}
- Report the Poisson tail directly because the average of 4.0 is exact.
- Switch to `dbinom(8, size = 50, prob = 0.08)` so the model handles the extra spread.
- Flag overdispersion first because `var` is nearly 3x `mean`, so plain Poisson will understate both zeros and spikes.
- Subtract 1 from the mean to make the upper-tail probability more conservative.
::hint Compute the ratio `11.2 / 4.0` and compare it to what Poisson assumes.
::hint Remember that Binomial variance `50 * 0.08 * 0.92 = 3.68` is smaller than `4.0`, not larger.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Core Team: The Binomial Distribution (stats package)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Binomial.html)
- [R Core Team: The Poisson Distribution (stats package)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Poisson.html)
- [NIST/SEMATECH e-Handbook: Binomial Distribution (Section 1.3.6.6.18)](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm)
- [NIST/SEMATECH e-Handbook: Poisson Distribution (Section 1.3.6.6.19)](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm)

=== step === complete
## You Can Model Count Data Cleanly

You can now separate a fixed-trial **Binomial** count from an open-ended **Poisson** arrival count, and compute exact (`dbinom`/`dpois`) and upper-tail (`pbinom`/`ppois` with `k - 1` and `lower.tail = FALSE`) probabilities in R without dropping the cutoff value.

You also know the first sanity check to run on real logs: compare `var(x)` to `mean(x)` so you never let an overdispersed dataset hide behind plain Poisson tails.
