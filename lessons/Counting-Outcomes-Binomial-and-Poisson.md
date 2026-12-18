---
title: "Probability and Estimation Lesson 4: Binomial and Poisson Distributions"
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
course_next: "Why-Averages-Go-Normal.html"
course_prev: "Chi-Squared-and-F-Distributions.html"
catalog_blurb: "Tell a fixed-count problem from an open-ended one, and compute either exactly."
description: "Tell fixed-trial Binomial counts from open-ended Poisson counts, compute exact and tail probabilities in R, and spot overdispersion when variance exceeds the mean."
keywords: "binomial distribution R, poisson distribution R, dbinom, pbinom, dpois, ppois, equidispersion, overdispersion"
---

=== step === cover
## Binomial and Poisson Distributions
<img src="www/lesson-scenes/Counting-Outcomes-Binomial-and-Poisson.svg" alt="Flat textbook illustration of a bicycle wheel, a green valve patch-kit tin, a hanging kraft inspection tag, and an ochre wrench" class="lesson-scene-img">

Saturday starts with two counting jobs at a neighborhood bike shop.

First, you inspect a box of **10 inner tubes** to count how many valves leak. Second, you stand by the door and count how many **walk-in riders** roll up during one hour.

Both jobs produce whole numbers: 0, 1, 2, 3. Yet they follow two different probability rules because one count has a hard ceiling and the other does not.

- Tell fixed-trial counts from open-ended counts and compute either one in R.
- Check whether real count data is too clumpy for a plain Poisson model.

=== step === concept
## Two Ways Counts Happen

Picture the two bike-shop counts side by side before reaching for any formula.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/binomial-vs-poisson.svg" alt="Side-by-side comparison showing 10 fixed tube slots for Binomial on the left and a 60-minute arrival timeline with uncapped counts for Poisson on the right" class="lesson-diagram">

In the tube box, you check a fixed pile of `n = 10` tubes drawn from mixed stock. Each tube independently leaks with probability `p = 0.2`, so one leak does not cause the next.

That fixed-trial yes-or-no count follows a **Binomial** distribution. You can never count 11 leaks in a box of 10 tubes.

At the shop door, walk-in riders arrive independently at an average rate of `lambda = 3` riders per hour. Nothing stops 7 or 12 riders from showing up in a busy hour.

That open-ended arrival count over a fixed window follows a **Poisson** distribution. To choose the right model, ask two questions:

- Is there a fixed number of independent yes-or-no tries `n`? Choose **Binomial**.
- Are independent events arriving across a stretch of time or space with no hard cap? Choose **Poisson**.

=== step === quiz
## Match Each Count to Its Model

Before seeing any R functions, sort four bike-shop counts by the rule that generated them.

::match {"gate":true, "prompt":"Pair each counting job with its matching model and parameter.", "pairs":[["Leaking valves in a box of 10 tubes","Binomial: n = 10"],["Helmets passing check out of 12","Binomial: n = 12"],["Walk-in repairs in 1 hour (avg 3)","Poisson: lambda = 3"],["Phone calls in 2 hours (avg 8)","Poisson: lambda = 8"]], "ok":"Spot on. Fixed batches of yes-or-no items are Binomial, and open-ended arrivals in a window are Poisson.", "no":"Check whether each count stops at a fixed number of items or happens across an open stretch of time."}
::hint Ask: could the count exceed the batch size? If not, it is Binomial.
::hint A count of arrivals during 1 hour or 2 hours has no hard ceiling, so it is Poisson.

=== step === concept
## Exact Binomial Probabilities in R

Start with the box of `n = 10` inner tubes where each tube leaks with probability `p = 0.2`. Suppose you want the chance of finding **exactly 2** leaking tubes.

In R, `dbinom(x, size, prob)` computes the exact probability of getting `x` hits out of `size` trials at per-trial chance `prob`. The leading `d` stands for the probability at one specific count.

```r
# Compute exact Binomial probabilities for n = 10 tubes and p = 0.2
exact_two <- dbinom(2, size = 10, prob = 0.2)
print(round(exact_two, 4))
print(round(dbinom(0:5, size = 10, prob = 0.2), 3))
```
```
#> [1] 0.302
#> [1] 0.107 0.268 0.302 0.201 0.088 0.026
```

The first line says about **30.2%** of boxes have exactly 2 leaking tubes.

The second line passes `0:5` (counts 0 through 5) to show probabilities rising up to 2 leaks and tapering off.

It stops at 5 just for space. The full set of counts runs from 0 through 10 and sums to 1.

=== step === widget
## Watch 4 or More Leaks Happen by Chance

Knowing the exact chance of 2 leaks is useful, but shop mechanics usually worry about a range: how often does a box hold **4 or more** leaking tubes just by chance?

Press **Run 1,000** below to simulate 1,000 boxes of 10 tubes with a 20% leak rate. Counts of **4 or more leaking tubes** light up in amber.

::widget luck-simulator {"trials":10,"p":0.2,"observed":4,"unit":"leaking tubes","seed":42}

Watch the amber share settle right around **12%** of boxes. Even with a normal 20% valve defect rate, roughly 1 in 8 boxes will show 4 or more leaks.

=== step === concept
## Cumulative Binomial Tails with pbinom()

Simulation gave you about 12%. To compute that tail probability **exactly** without simulating, R offers `pbinom(q, size, prob)`.

The leading `p` stands for a cumulative probability: `pbinom(q, ...)` adds up every count from `0` through `q` ("at most `q`").

To find **4 or more** leaks, subtract "at most 3" from 1. Use `3`, not `4`, because `4` belongs inside "4 or more."

```r
# Compute P(X <= 3) and P(X >= 4) for Binomial(n = 10, p = 0.2)
at_most_three <- pbinom(3, size = 10, prob = 0.2)
four_or_more <- 1 - at_most_three
print(round(c(at_most_3 = at_most_three, four_or_more = four_or_more), 4))
print(round(pbinom(3, size = 10, prob = 0.2, lower.tail = FALSE), 4))
```
```
#>    at_most_3 four_or_more 
#>       0.8791       0.1209 
#> [1] 0.1209
```

Both `1 - pbinom(3, ...)` and `pbinom(3, ..., lower.tail = FALSE)` give **0.1209** (12.1%), matching the live simulation closely. Setting `lower.tail = FALSE` directly asks for counts strictly above `q`.

=== step === quiz
## Predict What This Call Computes

Check the boundary rule before moving on to walk-in riders. What probability does the R expression below compute for a box of 10 tubes?

::predict {"correct":2, "gate":true, "code":"1 - pbinom(4, size = 10, prob = 0.2)", "ok":"Correct. pbinom(4, ...) covers 0 through 4, so subtracting it from 1 leaves 5 through 10.", "no":"Look closely at which counts pbinom(4, ...) includes: it adds 0, 1, 2, 3, and 4."}
- The chance of at least 4 leaking tubes (4 through 10)
- The chance of at least 5 leaking tubes (5 through 10)
- The chance of exactly 4 leaking tubes
::hint `pbinom(4, ...)` sums every count less than or equal to 4.
::hint Subtracting `0, 1, 2, 3, 4` from 1 leaves only counts strictly greater than 4.

=== step === concept
## Exact and Tail Poisson Probabilities in R

Now step away from the tube box and stand by the shop door. Walk-in riders arrive independently at an average rate of `lambda = 3` per hour, with no upper cap.

R keeps the exact same `d` and `p` naming pattern for Poisson counts:

- `dpois(x, lambda)` returns the exact probability of `x` arrivals in one window.
- `ppois(q, lambda)` returns the cumulative probability of `0` through `q` arrivals ("at most `q`").

Let us compute three shop-door questions: a completely quiet hour (`0`), an exact-average hour (`3`), and a rush hour (`6 or more`).

```r
# Compute exact and upper-tail probabilities for Poisson(lambda = 3)
zero_riders <- dpois(0, lambda = 3)
three_riders <- dpois(3, lambda = 3)
six_or_more <- 1 - ppois(5, lambda = 3)
print(round(c(zero = zero_riders, three = three_riders, six_plus = six_or_more), 4))
```
```
#>     zero    three six_plus 
#>   0.0498   0.2240   0.0839 
```

Even with an average of 3 riders per hour, about **5.0%** of hours see zero riders, **22.4%** see exactly 3, and **8.4%** see 6 or more.

Notice `1 - ppois(5, ...)` uses `5` for the same boundary reason: subtracting 0 through 5 leaves 6 and up.

=== step === quiz
## Pick the Right Poisson Function

Complete both shop-door R calls using the `d` versus `p` rule.

::fill-blank {"gate":true, "prompt":"To find the exact probability of 4 walk-in riders when lambda = 3, call ___(4, lambda = 3). To find the chance of 4 or fewer, call ___(4, lambda = 3).", "blanks":["dpois","ppois"], "bank":["dpois","ppois","dbinom","pbinom"], "ok":"Exactly right. Walk-in riders are Poisson counts, with dpois for one exact count and ppois for cumulative counts up to q.", "no":"First match the distribution (open-ended riders are Poisson), then match d for exact and p for cumulative."}
::hint Open-ended arrivals over an hour use the `pois` suffix, not `binom`.
::hint Use `d` for one exact count and `p` for "at most q."

=== step === concept
## Mean and Variance: Built-In Rules

Probabilities tell you how likely one count is. Mean and variance tell you the center and spread across many boxes or many hours.

Compare our two bike-shop models directly on the same horizontal and vertical scales below.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/mean-vs-variance.svg" alt="Exact probability bar charts comparing Binomial(10, 0.2) with mean 2.0 and variance 1.6 against Poisson(3) with mean 3.0 and variance 3.0" class="lesson-diagram">

Each model locks its variance to its mean in a different way:

- **Binomial:** mean is `n * p`, and variance is `n * p * (1 - p)`. Whenever `p` is above 0, `(1 - p)` is less than 1, so the variance is always smaller than the mean.
- **Poisson:** mean is `lambda`, and variance is also `lambda`. That exact match between center and spread is called **equidispersion**.

Check both rules from exact probabilities in R, using Lesson 1's formulas `E[X] = sum(k * probs)` and `Var[X] = sum((k - mean)^2 * probs)`. Counts past 30 add almost no Poisson probability.

```r
# Verify mean and variance for Binomial(10, 0.2) and Poisson(3)
kb <- 0:10
bprobs <- dbinom(kb, size = 10, prob = 0.2)
bin_mean <- sum(kb * bprobs)
bin_var <- sum((kb - bin_mean)^2 * bprobs)
k <- 0:30
probs <- dpois(k, lambda = 3)
pois_mean <- sum(k * probs)
pois_var <- sum((k - pois_mean)^2 * probs)
print(c(bin_mean = bin_mean, bin_var = bin_var, pois_mean = pois_mean, pois_var = pois_var))
```
```
#>  bin_mean   bin_var pois_mean  pois_var 
#>       2.0       1.6       3.0       3.0 
```

The probability sums confirm Binomial mean `2.0` and variance `1.6` (matching `n * p` and `n * p * (1 - p)`), and Poisson mean and variance `3.0` (matching `lambda`).

=== step === quiz
## Estimate the Binomial Variance

Suppose a larger crate holds `n = 20` tubes, and each tube leaks independently with `p = 0.5`. Its mean count of leaking tubes is `20 * 0.5 = 10`.

Slide to the exact **variance** of that Binomial count.

::slider-guess {"gate":true, "min":0, "max":20, "step":0.5, "start":10, "answer":5, "tol":0.5, "label":"Variance for Binomial(n = 20, p = 0.5)", "unit":"", "ok":"Nice work. Variance is n times p times (1 - p) = 20 times 0.5 times 0.5 = 5, half as large as the mean.", "no":"Do not leave the slider on the mean of 10. Multiply the mean by (1 - p) for a Binomial count."}
::hint Poisson sets variance equal to the mean, but Binomial shrinks it by `(1 - p)`.
::hint Compute `10 * (1 - 0.5)`.

=== step === concept
## When Real Counts Break Poisson: Overdispersion

Equidispersion gives you a fast sanity check on real count logs. Compare two 12-hour bike-shop logs below that share the **exact same mean** of 3.0 riders per hour.

<img src="www/lesson-diagrams/Counting-Outcomes-Binomial-and-Poisson/steady-vs-clumpy.svg" alt="Bar charts of two 12-hour rider logs sharing a mean of 3.0: steady weekday hours with variance 2.73 versus clumpy storm and club hours with variance 14.55" class="lesson-diagram">

The steady weekday hours bounce gently around the dashed mean line. The clumpy hours mix passing storms (mostly zeros) with a Saturday bike-club rush (8, 9, and 10 riders in a row).

Let us compute `mean()` and `var()` for both logs in R.

```r
# Compare sample mean and variance for two 12-hour rider logs
steady_hours <- c(1, 3, 5, 2, 4, 0, 6, 3, 2, 4, 3, 3)
clumpy_hours <- c(0, 0, 1, 0, 1, 2, 0, 9, 10, 8, 4, 1)
print(round(c(steady_mean = mean(steady_hours), steady_var = var(steady_hours)), 2))
print(round(c(clumpy_mean = mean(clumpy_hours), clumpy_var = var(clumpy_hours)), 2))
```
```
#> steady_mean  steady_var 
#>        3.00        2.73 
#> clumpy_mean  clumpy_var 
#>        3.00       14.55 
```

The steady log has `var = 2.73`, sitting close to its mean of `3.00`, just as a plain Poisson model expects.

The clumpy log has `var = 14.55` - nearly five times its mean. When real counts have **variance clearly larger than the mean**, that warning sign is called **overdispersion**.

A plain Poisson model assumes `var = mean`, so on clumpy counts it underestimates both the dead zero-rider hours and the biggest rushes.

=== step === quiz
## Check Every True Statement

Select every true statement about Binomial and Poisson counts and overdispersion.

::multi-select {"correct":[1,2,4], "gate":true, "ok":"Right on all three. Binomial variance stays below its mean when p is above 0, Poisson enforces equidispersion, and var = 14 versus mean = 4 signals overdispersion.", "no":"Re-check which statement claims a plain Poisson fits tightly when variance is more than three times the mean."}
- A Binomial count always has variance smaller than its mean when p is above 0.
- A plain Poisson model assumes variance equals the mean (equidispersion).
- If hourly repair counts have mean = 4 and var = 14, a plain Poisson fits them tightly.
- If hourly repair counts have mean = 4 and var = 14, the data shows overdispersion.
::hint Remember Binomial variance multiplies the mean by `(1 - p)`, which is under 1 whenever `p > 0`.
::hint When `var` (14) sits far above `mean` (4), counts are too clumpy for a plain Poisson model.

=== step === tryit
## Check a Busy Sunday Log in R

On a busy Sunday, walk-in riders averaged `lambda = 4` per hour, and you logged 8 hourly counts in `sunday_counts`.

In the editor below, use `ppois()` (with `lambda = 4`), `mean()`, and `var()` to compute:

- The plain Poisson probability of **7 or more** riders in one hour.
- The sample mean and variance of `sunday_counts` to check for overdispersion.

```r
# Compute P(X >= 7) for Poisson(lambda = 4), plus mean and variance of sunday_counts
sunday_counts <- c(1, 0, 2, 11, 12, 0, 5, 1)

# 1. Probability of 7 or more riders under Poisson(lambda = 4)


# 2. Sample mean and variance of sunday_counts

```

::check {"regex":"^(?=[\\s\\S]*(?:(?:^|\\n)[^#\\n]*(?:^|[^\\d.])1\\s*-\\s*ppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?6(?:\\.0+)?\\s*,\\s*(?:lambda\\s*=\\s*)?4(?:\\.0+)?|(?:lambda\\s*=\\s*)?4(?:\\.0+)?\\s*,\\s*q\\s*=\\s*6(?:\\.0+)?)(?:\\s*,\\s*(?:lower(?:\\.tail)?\\s*=\\s*)?(?:TRUE|T))?\\s*[)]|(?:^|\\n)(?:[^#\\n-]|\\x3c-|-(?!\\s*ppois))*\\bppois\\s*[(]\\s*(?:(?:q\\s*=\\s*)?6(?:\\.0+)?\\s*,\\s*(?:lambda\\s*=\\s*)?4(?:\\.0+)?|lambda\\s*=\\s*4(?:\\.0+)?\\s*,\\s*q\\s*=\\s*6(?:\\.0+)?)\\s*,\\s*(?:lower(?:\\.tail)?\\s*=\\s*)?(?:FALSE|F)\\s*[)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bmean\\s*[(]\\s*(?:x\\s*=\\s*)?sunday_counts\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bvar\\s*[(]\\s*(?:x\\s*=\\s*)?sunday_counts\\s*[)])", "gate":true, "ok":"Great work. Plain Poisson gives about 0.1107 for 7 or more riders, while sunday_counts has mean 4 and variance 24 - strong overdispersion.", "no":"Use 1 - ppois(6, lambda = 4) (or lower.tail = FALSE) for 7 or more riders, then call mean(sunday_counts) and var(sunday_counts)."}
::hint For "7 or more," subtract counts 0 through 6 from 1: `1 - ppois(6, lambda = 4)`.
::hint Check both `mean(sunday_counts)` and `var(sunday_counts)` on their own lines (not commented out).
::solution
```r
# Compute P(X >= 7) for Poisson(lambda = 4), plus mean and variance of sunday_counts
sunday_counts <- c(1, 0, 2, 11, 12, 0, 5, 1)
rush_prob <- 1 - ppois(6, lambda = 4)
print(round(rush_prob, 4))
print(c(mean = mean(sunday_counts), var = var(sunday_counts)))
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R Documentation: The Binomial Distribution (dbinom and pbinom)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Binomial.html)
- [R Documentation: The Poisson Distribution (dpois and ppois)](https://stat.ethz.ch/R-manual/R-patched/library/stats/html/Poisson.html)
- [NIST/SEMATECH e-Handbook: Binomial Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm)
- [NIST/SEMATECH e-Handbook: Poisson Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm)

=== step === complete
## Lesson Complete

You can now separate fixed-trial **Binomial** counts from open-ended **Poisson** counts and compute exact or tail probabilities for either one using `dbinom()`, `pbinom()`, `dpois()`, and `ppois()`.

You also know how each distribution links its mean and variance, and how to spot **overdispersion** whenever `var()` jumps well above `mean()` on real count data.
