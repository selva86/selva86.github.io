---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
description: "Distinguish fixed-trial Binomial counts from open-ended Poisson arrival counts, compute exact and upper-tail probabilities in R without off-by-one errors, and spot overdispersion by comparing variance to the mean."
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
<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Wooden rack of five sealed water-sample vials beside a round lab stopwatch" class="lesson-scene-img">

On a dry Tuesday morning at a municipal water-testing lab, two counting questions hit your desk at the same time:

- Out of a fixed rack of 12 sealed tap-station vials, how many will flag a re-test?
- At the front-desk rush drop-box, how many unscheduled well-water requests will arrive in the next hour?

Both answers are whole numbers (0, 1, 2, ...), so it is tempting to reach for one formula. Use the wrong count model, though, and your staffing risk estimate misses either the hard ceiling or the wild swings.

=== step === concept
## Fixed Trials vs Open-Ended Arrivals

Look at the two lab streams side by side:

- On the district rack, `n = 12` independent tap stations (separate pipes on a dry morning) each flag a re-test (probability `p = 0.20`) or clear (probability `1 - p = 0.80`). Because the total stops at 12, it follows a **Binomial** distribution.
- At the rush drop-box, requests arrive at a steady, independent rate of `lambda = 2.4` per hour with no upper cap. An hour might bring 0, 3, 7, or 13 drop-offs. That open-ended count follows a **Poisson** distribution.

| Question | Binomial (tap rack) | Poisson (rush drop-box) |
|---|---|---|
| Hard upper cap? | Yes, stops at `n = 12` | No upper limit |
| Inputs you supply | Fixed trials `n`, chance `p` | Average rate `lambda` |
| Mean (average count) | `n * p = 2.4` | `lambda = 2.4` |
| Variance (spread) | `n * p * (1 - p) = 1.92` | `lambda = 2.4` |

Start every count problem by asking one question: is there a fixed batch of `n` independent yes/no trials, or are events simply arriving over time or space?

=== step === concept
## Same Average, Different Spread

Here is the catch that surprises newcomers: the tap rack and the rush drop-box both average **2.4** events, yet notice how the Poisson bars spread wider and spill past 12.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binom-vs-pois.svg" alt="Stacked bar charts comparing Binomial(12, 0.20) with mean 2.4 and variance 1.92 against Poisson(2.4) with mean 2.4 and variance 2.40" class="lesson-diagram">

For steady, independent arrivals with no upper cap, there is no `1 - p` factor shrinking the spread, so Poisson variance equals its mean (`2.4 = 2.4`), called **equidispersion**.

A Binomial count multiplies its mean by `1 - p` (the chance a station clears): if `p = 0.90`, almost every station flags so counts barely wobble (`1 - p = 0.10`); at `p = 0.20`, variance drops to `2.4 * 0.80 = 1.92`.

Run this short check to compare the mean and variance of both models:

```r
# Compare mean and variance for both models
n <- 12
p <- 0.20
lambda <- 2.4

c(binom_mean = n * p, binom_var = n * p * (1 - p))
#> binom_mean  binom_var
#>       2.40       1.92

c(pois_mean = lambda, pois_var = lambda)
#> pois_mean  pois_var
#>       2.4       2.4
```

Both printed means equal `2.4`, yet the rack's variance drops to `1.92` while the drop-box stays at `2.4`.

Past 12, Binomial drops strictly to `0`, while Poisson leaves a tiny `0.00015%` chance (about 1.5 hours in a million), computed with an R tail function coming up next.

=== step === quiz
## Pick the Right Count Model

A lab clerk logs counts from three separate morning logs. Which question fits a **Poisson** model rather than a Binomial model?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right call. Courier drop-offs have no fixed upper limit and arrive at an average rate per window, which matches Poisson.", "no":"Look for the log with no fixed batch size n. A rack of 12 vials and a pack of 20 strips both cap the count at a fixed number of trials."}
- How many of 12 sealed tap-station vials fail a cloudiness check (`p = 0.20`).
- How many broken courier seals arrive at receiving during a 4-hour window (average `1.8`, no cap on deliveries).
- How many of 20 chlorine test strips in a fresh sleeve fail calibration (`p = 0.05`).
::hint Ask which log could, in principle, climb past any preset batch count if a morning gets unusually busy.

=== step === quiz
## Check Variance Before Moving On

You saw the 12-station rack pull variance below its mean (`1.92 < 2.4`). Now try a fresh sleeve of `n = 20` independent chlorine strips, each with a `p = 0.25` chance of failing calibration (average `20 * 0.25 = 5`).

Without running code, slide to the **variance** of that Binomial count.

::slider-guess {"gate":true, "min":0, "max":8, "step":0.05, "start":5, "answer":3.75, "tol":0.35, "label":"Variance of Binomial(n = 20, p = 0.25):", "unit":"", "ok":"Spot on. Because variance is `n * p * (1 - p) = 5 * 0.75 = 3.75`, it sits well below the mean of 5.", "no":"Remember a Binomial count has variance smaller than its mean: multiply `n * p` (which is 5) by (1 - p)."}
::hint What is `1 - 0.25`, and what happens when you multiply the mean 5 by it?

=== step === widget
## Watch Fixed-Trial Counts Pile Up

Before computing exact formulas, watch repeated Binomial batches take shape. Below, each click simulates fresh 12-station racks (the widget calls one rack a game), where each independent station flags a re-test with 20% probability.

Ochre bars highlight the lab's staffing trigger of **5 or more** re-tests. Click **Run 1,000** once or twice and note where the bars peak, where they stop, and roughly what percent lands in ochre.

::widget luck-simulator {"trials":12,"p":0.2,"observed":5,"unit":"re-tests","seed":42}

=== step === concept
## Exact Counts vs Upper Tails in Binomial

A supervisor rarely asks for the chance of *exactly* 5 re-tests. The staffing rule says: call in a second analyst if **5 or more** of the 12 stations (`p = 0.20`) flag a re-test.

Let `X` be the number of flagged stations and `k` be a target count. Base R separates exact and cumulative questions with a single-letter prefix on `dbinom()` and `pbinom()`, where `size` is `n` and `prob` is `p`:

- `d` (density, called probability mass for discrete counts) gives the **exact** probability of one count: `P(X = k)`.
- `p` (cumulative probability) adds up **at most** `k`, meaning `0` through `k` inclusive: `P(X <= k)`.

To get **5 or more** (`5, 6, ..., 12`), exclude `0, 1, 2, 3, 4` by passing `4` (`k - 1`), not `5`, to `pbinom()`. Setting `lower.tail = FALSE` returns the upper tail directly, avoiding rounding loss from subtracting a number near `1`.

```r
# Exact 5 re-tests vs 5 or more out of 12 stations (p = 0.20)
dbinom(5, size = 12, prob = 0.20)
#> [1] 0.05315022

sum(dbinom(0:4, size = 12, prob = 0.20))
#> [1] 0.9274445

pbinom(4, size = 12, prob = 0.20, lower.tail = FALSE)
#> [1] 0.0725555

1 - pbinom(4, size = 12, prob = 0.20)
#> [1] 0.0725555
```

Adding `0` through `4` with `sum(dbinom(0:4, ...))` gives `0.9274`, leaving **7.3%** (`0.0726`) for 5 or more, matching the ochre bars you just simulated:

- **Exact 5:** `0.0532` (5.3%).
- **6 or more:** `0.0194` (1.9%, since `0.0726 - 0.0532 = 0.0194`). Passing `5` by mistake drops exact 5 and returns only `0.0194`.

=== step === concept
## Same Prefix Rule for Poisson Arrivals

Switch to the rush drop-box (`lambda = 2.4` requests per hour) and notice nothing changes except the function stem and the parameter name: `dpois()` and `ppois()` take `lambda` instead of `size` and `prob`.

The off-by-one rule is identical. To find the chance of **4 or more** rush requests in an hour, exclude `0, 1, 2, 3` by passing `3` (`4 - 1`).

```r
# Exact 0, exact 4, and 4 or more rush requests (lambda = 2.4)
dpois(0, lambda = 2.4)
#> [1] 0.09071795

dpois(4, lambda = 2.4)
#> [1] 0.1254085

ppois(3, lambda = 2.4, lower.tail = FALSE)
#> [1] 0.2212771

1 - ppois(3, lambda = 2.4)
#> [1] 0.2212771
```

Read those three numbers like a shift lead: about 9.1% of hours stay completely quiet, 12.5% bring exactly 4 rush requests, and 22.1% bring 4 or more.

=== step === quiz
## Spot the Off-by-One Trap

A colleague wants the probability of **5 or more** rush drop-offs in an hour when `lambda = 2.4`, so they run the expression below. What event does it actually calculate?

::predict {"correct":3, "gate":true, "code":"ppois(5, lambda = 2.4, lower.tail = FALSE)", "ok":"Exact catch. lower.tail = FALSE gives P(X > 5), which excludes 0 through 5 and returns the chance of 6 or more (0.0357 instead of 0.0959).", "no":"Remember ppois(5, ...) covers 0 through 5 inclusive, so flipping to lower.tail = FALSE excludes 5 as well."}
- Exactly 5 rush drop-offs (`X = 5`).
- 5 or more rush drop-offs (`X >= 5`).
- 6 or more rush drop-offs (`X >= 6`).
::hint Which integers are inside `ppois(5, lambda = 2.4)` when `lower.tail = TRUE`? Everything left over is `lower.tail = FALSE`.

=== step === quiz
## Match Each R Call to Its Question

Link each R expression on the left with the exact plain-English probability it returns.

::match {"gate":true, "prompt":"Match each call to the event it measures:", "pairs":[["dbinom(5, 12, 0.20)","Exactly 5 re-tests out of 12"],["pbinom(4, 12, 0.20, lower.tail = FALSE)","5 or more re-tests out of 12"],["dpois(0, 2.4)","Zero rush drop-offs in an hour"],["ppois(3, 2.4, lower.tail = FALSE)","4 or more rush drop-offs in an hour"]], "ok":"Every pair matches. You kept `d*` for exact counts, `p*` with lower.tail = FALSE for upper tails, and shifted k down by 1.", "no":"Check two clues: `d*` means one exact count while `p*` with lower.tail = FALSE means strictly greater than the first argument."}
::hint Remember that `lower.tail = FALSE` returns `P(X > k)`, so `k = 3` means 4 or more.

=== step === concept
## When Real Counts Spread Wider Than Poisson

So far the drop-box assumed a steady rate of 2.4 independent arrivals every hour. Now pull 30 actual weekday hours from the lab log: dry afternoons often sit at `0`, while a passing storm sends `7, 9, 8, 6, 4, 7` requests tumbling in back to back.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/overdispersion-gap.svg" alt="Bar chart of 30 observed weekday rush-request hours overlaid with a Poisson(2.4) curve, showing excess zeros (33.3% vs 9.1%) and a heavy upper tail of 7 or more (13.3% vs 1.2%)" class="lesson-diagram">

That exact failure mode has a name: **overdispersion**, meaning the observed variance is clearly larger than the mean (`var(x) > mean(x)`). Because a plain Poisson locks variance to equal the mean, it misses on **both** ends at once: it underpredicts quiet zeros and underpredicts extreme upper-tail spikes.

Run the log check directly in R. Because R treats `TRUE` as `1` and `FALSE` as `0`, `mean(rush_hours == 0)` gives the share of zero-request hours and `mean(rush_hours >= 7)` gives the share of `7+` hours:

```r
# Compare 30 observed weekday hours against Poisson(mean = 2.4)
rush_hours <- c(0, 0, 1, 0, 2, 0, 0, 3, 1, 0,
                2, 4, 0, 1, 0, 3, 2, 0, 1, 0,
                5, 7, 9, 8, 6, 4, 7, 2, 1, 3)

c(mean = mean(rush_hours), var = var(rush_hours))
#>     mean      var
#> 2.400000 7.282759

c(obs_zero = mean(rush_hours == 0), pois_zero = dpois(0, mean(rush_hours)))
#>   obs_zero  pois_zero
#> 0.33333333 0.09071795

c(obs_7plus = mean(rush_hours >= 7), pois_7plus = ppois(6, mean(rush_hours), lower.tail = FALSE))
#>  obs_7plus pois_7plus
#> 0.13333333 0.01159408
```

A variance of **7.28** against a mean of **2.40** rules out plain Poisson storm-risk numbers here:

- **Quiet zeros:** 33.3% observed vs 9.1% from Poisson (nearly 4x higher).
- **7+ surge hours:** 13.3% observed vs 1.2% from Poisson (over 11x higher).

Always compare `var(x)` to `mean(x)` before relying on Poisson tail probabilities.

=== step === quiz
## Diagnose a New Lab Log

A backup drop-box logs 40 hours with `mean(x) = 4.0`, `var(x) = 11.6`, and 20% zero-request hours (for reference, `dpois(0, 4.0)` is about 1.8%). Which statements are true?

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Clean diagnosis. Variance is nearly triple the mean, so plain Poisson fails by understating both the zero-request hours and the heavy upper tail.", "no":"Compare var(x) = 11.6 to mean(x) = 4.0. Remember equidispersion checks variance = mean, and a Binomial count always has variance smaller than its mean."}
- Variance (11.6) sits far above the mean (4.0), which signals overdispersion.
- A plain Poisson model with `lambda = 4.0` understates how often zero-request hours happen.
- A plain Poisson model with `lambda = 4.0` will understate extreme upper-tail bursts.
- A Binomial model guarantees `var(x) > mean(x)` whenever `n` is large.
- Equidispersion holds here because the mean is a whole number.
::hint Overdispersion breaks Poisson on both ends at once, while Binomial variance `n * p * (1 - p)` is always strictly less than `n * p`.

=== step === tryit
## Compute a Shift-Risk Probability in R

Back on a steady, independent shift where plain Poisson applies: during the evening shift, rush requests arrive at the south intake drop-box at an average rate of `lambda = 3.2` per hour (no upper limit).

Use `ppois()` to compute the probability of seeing **6 or more** rush requests in a single hour, making sure to avoid the off-by-one mistake. You may use either `lower.tail = FALSE` or `1 - ppois(...)`.

```r
# Rate of evening rush requests per hour
lambda <- 3.2

```

::check {"regex":"^(?![\\s\\S]*#>)(?![ \\t]*> )(?![\\s\\S]*\\n[ \\t]*> )(?!(?:[ \\t]*(?:#[^\\n]*)?\\n)*[^#\\n]*[,=][ \\t]*lambda(?![A-Za-z0-9_.]|[ \\t]*=))(?:[ \\t]*(?:#[^\\n]*\\n|\\n|lambda[ \\t]*(?:<-|=)[ \\t]*3[.]20*[ \\t]*(?:#[^\\n]*)?\\n))*[ \\t]*(?:[A-Za-z.][A-Za-z0-9_.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?|lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)]|1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))(?:[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?)?|lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)])|round[(][ \\t]*(?:ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?|lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)]|1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))(?:[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?)?|lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9][0-9]*[ \\t]*[)]|print[(][ \\t]*(?:(?:ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?|lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)]|1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))(?:[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?)?|lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)])|round[(][ \\t]*(?:ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?|lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*F(?:ALSE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)]|1(?:[.]0+)?[ \\t]*-[ \\t]*ppois[(][ \\t]*(?:(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))(?:[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?)?|lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))|(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?(?:lambda|3[.]20*)|lambda[ \\t]*=[ \\t]*(?:lambda|3[.]20*)[ \\t]*,[ \\t]*lower[.]tail[ \\t]*=[ \\t]*T(?:RUE)?[ \\t]*,[ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:5|6[ \\t]*-[ \\t]*1))[ \\t]*[)])[ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[1-9][0-9]*[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*$", "gate":true, "ok":"Exact upper tail: about 0.1054 (10.5% chance of 6 or more evening rush requests).", "no":"Double-check three things: use ppois (not dpois), exclude 0 through 5 by passing 5 (not 6), and take the upper tail with lower.tail = FALSE or 1 - ppois(...) without mixing both."}
::hint To keep 6 or more in the upper tail, which integer is the highest count to exclude?
::hint Write either `ppois(5, lambda = lambda, lower.tail = FALSE)` or `1 - ppois(5, lambda = lambda)`.
::solution
```r
# Probability of 6 or more evening rush requests (lambda = 3.2)
lambda <- 3.2
ppois(5, lambda = lambda, lower.tail = FALSE)
#> [1] 0.1054081
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html) - official `stats` reference for exact probabilities (`dbinom`), cumulative tails (`pbinom`), and `lower.tail`.
- [R Documentation: The Poisson Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html) - official `stats` reference for exact probabilities (`dpois`), cumulative tails (`ppois`), and `lambda`.
- [Penn State STAT 414: Introduction to Probability Theory](https://online.stat.psu.edu/stat414/) - accessible derivations for discrete random variables, Binomial trials, and Poisson counts.
- [Penn State STAT 504: Analysis of Discrete Data](https://online.stat.psu.edu/stat504/) - practical discussion of equidispersion and diagnosing overdispersion in real count logs.

=== step === complete
## Ready to Model Real Counts

You can now separate fixed-trial Binomial batches (capped at `n`, `variance < mean`) from open-ended Poisson arrivals (rate `lambda`, `variance = mean`), and compute exact (`d*`) or upper-tail (`lower.tail = FALSE` with `k - 1`) probabilities in R without the discrete off-by-one error.

Before trusting a plain Poisson tail risk on real operational logs, compare `var(x)` to `mean(x)`: variance sitting well above the mean warns you that both quiet zeros and extreme upper-tail spikes happen far more often than Poisson expects.
