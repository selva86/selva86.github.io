---
title: "Causal Inference from Data Lesson 6: Instrumental Variables (2SLS)"
description: "Learn how instrumental variables and two-stage least squares (2SLS) recover causal effects under unobserved confounding in base R, with corrected standard errors, weak-instrument diagnostics, and LATE."
post_type: "LESSON"
curriculum_id: "4.130.6"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "6"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Difference-in-Differences-and-Its-One-Assumption"
course_next: "Regression-Discontinuity-and-Synthetic-Control"
catalog_blurb: "Estimate causal effects using instruments, two-stage least squares, and LATE."
target_minutes: "13"
---

=== step === cover
## Instrumental Variables (2SLS)

<img src="www/lesson-scenes/Instrumental-Variables-When-You-Cannot-Randomize.webp" alt="A classic coastal passenger ferry floating on an emerald wave with a muted ochre sun rising behind its smokestack and a kraft fuel barrel tethered to its bow" class="lesson-scene-img">

Harborline Ferries runs weekend crossings to a coastal island town. When managers looked back at past bookings, weekends with higher ticket prices sold more tickets, not fewer.

Raising a fare should not create extra riders. Behind the scenes, unrecorded sunny holiday weather pushed both fares and dock crowds up at the same time.

Randomizing ticket prices would anger regular passengers, and managers cannot adjust for weather logs that were never saved.

How can Harborline measure the true effect of a fare hike when a hidden force moves price and sales together?

=== step === concept
## When Naive OLS Flips the Sign

Let us simulate 400 weekend sailings for Harborline Ferries so we know the true answer in advance. In this data, raising a ticket by \$1 truly loses **6 tickets** (slope `-6.0`).

Because the booking table is missing the sunny holiday score (`surge`), naive OLS regresses `tickets` on `price` alone. Notice `fuel_tax` in the simulation below: it is a background harbor diesel tax that varies by weekend, which naive OLS ignores for now.

```r
# Simulate 400 weekend sailings with an unobserved surge confounder
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)  # sunny holiday demand (missing from booking logs)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

naive_fit <- lm(tickets ~ price)
round(summary(naive_fit)$coefficients, 3)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  120.931      9.624  12.566        0
#> price          2.282      0.362   6.299        0
```

Look at the `price` row: naive OLS estimates **+2.282** tickets per dollar (`SE = 0.362`, `t = 6.299`, `p < 0.001`). Even the sign is backwards.

The intercept (`120.931`) is just the line's height at a \$0 fare, so focus on the slope. When a treatment is tangled up with an unobserved confounder inside the error term, statisticians call it **endogeneity**.

=== step === quiz
## Quick Check: Why Did the Sign Flip?

Harborline's true price effect is `-6.0` tickets per dollar, yet `lm(tickets ~ price)` returned `+2.282`. What caused that sign flip?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Unobserved sunny holiday surges lift both price and tickets sold, creating a positive bias that swamps the true -6 drop.", "no":"Look at the surge term in both equations: it pushes price up (+3.0) and tickets up (+42) on the same weekends."}
- The sample of 400 weekend sailings was too small for OLS to stabilize.
- An unobserved confounder (`surge`) pushes both `price` and `tickets` upward together.
- Adding `fuel_tax` inside the data generator made `lm()` reverse the sign of `price`.
- Naive OLS always returns a positive slope whenever ticket prices exceed 20 dollars.
::hint Check how `surge` enters the formulas for both `price` and `tickets`.

=== step === concept
## Find a Push That Ignores the Surge

Suppose Harborline cannot recover the missing weather logs, but the state sets a marine diesel tax (`fuel_tax`: \$0, \$0.50, \$1.00, or \$1.50 per gallon) on a legislative calendar. Higher diesel taxes raise ferry fares, yet they do not change Saturday beach weather.

A variable like `fuel_tax` is called an **instrumental variable** (`Z`): an outside push that moves the treatment (`X`) without sharing the hidden confounder (`U`) or touching the outcome (`Y`) directly.

<img src="www/lesson-diagrams/Instrumental-Variables-When-You-Cannot-Randomize/iv-dag.svg" alt="Causal diagram showing fuel tax Z pushing price X to affect tickets Y, unobserved sunny holiday surge U pointing to both X and Y, and red crossed-out dashed arcs blocking Z to U and direct Z to Y" class="lesson-diagram">

Trace the clean path: `fuel_tax` shifts `price` slightly, and that tax-driven shift in `price` reveals how `tickets` truly respond.

=== step === concept
## Three Rules Every Instrument Needs

Every valid instrumental variable (`Z`) must satisfy three path rules connecting the instrument, treatment (`X`), hidden confounder (`U`), and outcome (`Y`):

1. **Relevance** (`Z -> X`): The instrument shifts the treatment. You can test this in data.
2. **Independence** (no link between `Z` and `U`): The instrument ignores unobserved confounders. Justify this from how `Z` was set.
3. **Exclusion restriction** (no direct `Z -> Y` path): The instrument affects `tickets` *only* through `price`. Data cannot prove this rule.

If even one rule fails, the instrument stops isolating the causal effect of `price`.

=== step === quiz
## Match Each Rule to Harborline

Match each instrumental-variable assumption to the question Harborline must ask about `fuel_tax`.

::match {"gate":true, "prompt":"Pair each assumption with its plain-English check.", "pairs":[["Relevance","Does the diesel tax actually change weekend ticket prices?"],["Independence","Is the tax schedule unrelated to sunny holiday surges?"],["Exclusion restriction","Does the tax affect ticket sales only through the ferry fare?"]], "ok":"Clean match. Relevance checks the Z to X link, independence checks no Z to U link, and exclusion rules out any direct Z to Y shortcut.", "no":"Match each rule to its path: relevance requires Z to move X, independence rules out any link between Z and U, and exclusion rules out any direct Z to Y path."}
::hint Start with the only rule you can test directly by regressing `price` on `fuel_tax`.

=== step === concept
## The Two-Level Shortcut: Divide Two Jumps

With all three rules in mind, let us put `fuel_tax` to work. Before using all four tax levels, compare just two groups from our 400 sailings: tax-free weekends (`fuel_tax == 0`) and \$1 tax weekends (`fuel_tax == 1`).

```r
# Compare average price and tickets on tax-free vs $1 tax weekends
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

p0 <- mean(price[fuel_tax == 0])
p1 <- mean(price[fuel_tax == 1])
t0 <- mean(tickets[fuel_tax == 0])
t1 <- mean(tickets[fuel_tax == 1])
round(c(p0 = p0, p1 = p1, dp = p1 - p0, t0 = t0, t1 = t1, dt = t1 - t0, ratio = (t1 - t0) / (p1 - p0)), 2)
#>     p0     p1     dp     t0     t1     dt  ratio 
#>  23.88  27.28   3.40 197.30 172.45 -24.85  -7.31
```

Moving from \$0 to \$1 tax raised average price by `dp = 3.40` dollars (from \$23.88 to \$27.28) and lowered average sales by `dt = -24.85` tickets (from 197.30 to 172.45).

Because sunny holidays balance out across the two tax levels, exclusion says the entire `-24.85` ticket drop came from the \$3.40 fare jump. Dividing `-24.85 / 3.40` converts that drop into a per-dollar effect of **-7.31** tickets per dollar: already near the true `-6.0`, using only half the data. This ratio of two jumps is the **Wald ratio**.

=== step === concept
## The Wald Ratio Across All Tax Levels

To use all four tax levels at once, we replace the two-group jump with covariance. In R, `cov(a, b)` measures how two variables move together, and `var(z)` measures the spread of `z`.

$$\hat{\beta}_{\text{Wald}} = \frac{\operatorname{Cov}(Y, Z)}{\operatorname{Cov}(X, Z)} = \frac{\operatorname{Cov}(Y, Z) / \operatorname{Var}(Z)}{\operatorname{Cov}(X, Z) / \operatorname{Var}(Z)}$$

The second version works because an OLS slope equals `Cov(outcome, predictor) / Var(predictor)`. Dividing both top and bottom by `Var(Z)` turns the numerator into the **reduced form** (slope of `tickets` on `fuel_tax`) and the denominator into the **first stage** (slope of `price` on `fuel_tax`).

```r
# Compute the Wald ratio across all 400 sailings
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

cov_yz <- cov(tickets, fuel_tax)
cov_xz <- cov(price, fuel_tax)
var_z <- var(fuel_tax)
round(c(cov_yz = cov_yz, cov_xz = cov_xz, wald = cov_yz / cov_xz), 3)
#> cov_yz cov_xz   wald 
#> -6.157  1.060 -5.808
round(c(reduced_form = cov_yz / var_z, first_stage = cov_xz / var_z), 3)
#> reduced_form  first_stage 
#>      -20.084        3.458
```

Every \$1/gal tax hike lifts fares by **3.458** dollars (`first_stage`) and drops sales by **20.084** tickets (`reduced_form`, a `-20.084` change). Their ratio (`-6.157 / 1.060` or `-20.084 / 3.458`) is **-5.808** tickets per dollar, right next to the true `-6.0`.

=== step === quiz
## Estimate the Wald Ratio

A different coastal port raises a harbor fee. That fee lifts average ticket prices by **\$4.00** and lowers average sales by **22.0 tickets**. Drag the slider to estimate the Wald ratio (tickets per \$1 fare increase).

::slider-guess {"gate":true, "min":-12, "max":2, "step":0.5, "start":-2, "answer":-5.5, "tol":0.5, "label":"Wald ratio (tickets per $1):", "unit":"", "ok":"Spot on. Dividing the outcome change (-22.0) by the price change (+4.00) yields -5.5 tickets per dollar.", "no":"Divide the change in tickets (-22.0) by the change in price (+4.00)."}
::hint Put tickets on top and price on the bottom: -22 divided by 4.

=== step === tryit
## Try It: Compute the Wald Ratio

A fresh sample of 350 Harborline sailings is ready below. Fill in the two blanks using `cov()` so `wald` equals the Wald ratio of `tickets` and `price` with respect to `fuel_tax`.

```r
# Compute the Wald ratio using cov() for Harborline Ferries
set.seed(101)
n <- 350
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

cov_yz <- cov(tickets, fuel_tax)
cov_xz <- ____
wald <- ____
round(wald, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(cov_yz|cov_xz|wald)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:wald[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcov_xz\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cov_xz[ \\t]*(?:<-|=)(?![=])|wald[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bcov_yz\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*cov_yz[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cov_yz[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*cov_xz[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*wald[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*(?:cov_yz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:cov_yz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)]))\\s*/\\s*(?:[(]\\s*(?:cov_xz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:cov_xz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])))\\s*[)]|(?:(?:[(]\\s*(?:cov_yz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:cov_yz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:tickets[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*tickets)|(?:x[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*tickets|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*tickets|y[ \\t]*=[ \\t]*tickets[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)]))\\s*/\\s*(?:[(]\\s*(?:cov_xz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)])\\s*[)]|(?:cov_xz|(?:stats::)?cov[ \\t]*[(][ \\t]*(?:(?:price[ \\t]*,[ \\t]*fuel_tax|fuel_tax[ \\t]*,[ \\t]*price)|(?:x[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*fuel_tax|y[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*price|x[ \\t]*=[ \\t]*fuel_tax[ \\t]*,[ \\t]*y[ \\t]*=[ \\t]*price|y[ \\t]*=[ \\t]*price[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*fuel_tax))[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. On this fresh sample, the Wald ratio recovers -5.785 tickets per dollar, right next to the true -6.0.", "no":"Set cov_xz to cov(price, fuel_tax), then divide cov_yz by cov_xz."}
::hint Match the pattern of `cov_yz` using `price` and `fuel_tax`.
::hint Divide the outcome covariance `cov_yz` by the treatment covariance `cov_xz`.
::solution
```r
# Compute the Wald ratio using cov() for Harborline Ferries
set.seed(101)
n <- 350
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

cov_yz <- cov(tickets, fuel_tax)
cov_xz <- cov(price, fuel_tax)
wald <- cov_yz / cov_xz
round(wald, 3)
#> [1] -5.785
```

=== step === concept
## Two-Stage Least Squares (2SLS)

What if you also need extra control variables or multiple instruments? The Wald ratio generalizes to **Two-Stage Least Squares (2SLS)**, which runs two linked regressions:

- **Stage 1:** Regress `price` on `fuel_tax`. Use `fitted()` (which extracts each row's predicted value) to save `price_hat`: the part of price moved *only* by the tax.
- **Stage 2:** Regress `tickets` on `price_hat`.

We also inspect `summary(stage1)$fstatistic[1]`, which pulls the first-stage `F`-statistic measuring how strongly `fuel_tax` moves `price`, and wrap it in `unname()` to drop its `"value"` label.

```r
# Run Stage 1 and Stage 2 on the 400 Harborline sailings
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

stage1 <- lm(price ~ fuel_tax)
price_hat <- fitted(stage1)
stage2 <- lm(tickets ~ price_hat)

round(unname(summary(stage1)$fstatistic[1]), 1)
#> [1] 130.5
round(summary(stage2)$coefficients, 3)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  333.587     18.630  17.906        0
#> price_hat     -5.808      0.707  -8.217        0
```

Stage 1 is strong (`F = 130.5`), and Stage 2 prints a slope of **-5.808**, identical to the Wald ratio. Keep one eye on that `0.707` standard error: we are about to see why it is wrong.

=== step === quiz
## Predict the 2SLS Slope

Suppose Harborline quotes the diesel tax in half-dollars (`2 * fuel_tax`), doubling every tax number in Stage 1. What happens to the Stage-2 slope?

::predict {"correct":3, "gate":true, "code":"coef(lm(tickets ~ fitted(lm(price ~ I(2 * fuel_tax)))))[2]", "ok":"Exact match. Rescaling fuel_tax scales both the first stage and the reduced form by the same factor, so those factors cancel and the Stage-2 slope stays -5.808.", "no":"Compare the predicted fares: doubling fuel_tax halves the Stage-1 coefficient on fuel_tax, leaving every fitted price_hat unchanged."}
- It doubles to `-11.616` because the tax numbers are twice as large.
- It halves to `-2.904` because each unit of tax looks half as strong.
- It stays `-5.808` because `price_hat` still predicts the same dollar fares.
::hint Ask whether changing the units of `fuel_tax` changes the predicted dollar fare `price_hat` for each weekend.

=== step === concept
## Why Stage-2 Standard Errors Are Too Small

Naive Stage-2 `lm(tickets ~ price_hat)` gets the **right slope** (`-5.808`) but the **wrong standard error** (`0.707`), because R builds residuals from `price_hat` instead of actual `price`.

Below, `model.matrix()` builds the actual fare matrix `X` (a column of 1s plus `price`) and `%*%` multiplies it by `b_2sls`. Next we will pair `X` with Stage 2's `X_hat`.

```r
# Compare naive Stage-2 residuals against true 2SLS residuals
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

stage1 <- lm(price ~ fuel_tax)
price_hat <- fitted(stage1)
stage2 <- lm(tickets ~ price_hat)

X <- model.matrix(~ price)
b_2sls <- coef(stage2)
e_2sls <- tickets - X %*% b_2sls
round(c(sd_naive = sd(residuals(stage2)), sd_true = sd(e_2sls)), 2)
#> sd_naive  sd_true 
#>    27.00    41.79
```

Take a sunny weekend (`surge = +1`, `fuel_tax = 0`, `price = 27`, `price_hat = 24`, `tickets = 220`). With the Stage-2 line (`333.587 - 5.808 * price`), `price_hat = 24` predicts `194.195` (naive residual `220 - 194.195 = 25.81`).

Actual `price = 27` drops that prediction by `-5.808 * 3 = -17.424` to `176.771`, lifting the true residual to `220 - 176.771 = 43.23`.

Across all 400 weekends, naive residuals shrink to `sd_naive = 27.00`, while true residuals using `X` reach **41.79** (55% larger), making naive `lm()` overconfident.

=== step === concept
## Building the Corrected 2SLS Variance

To fix the standard errors, we combine the corrected residuals `e_2sls` with the Stage-2 matrix `X_hat`:

- **Error variance** (`sigma2`): Divide `sum(e_2sls^2)` by degrees of freedom `nrow(X) - ncol(X)` (`n - k`). Actual `X` stays here because residuals must measure misses against actual fares charged.
- **Matrix denominator** (`crossprod(X_hat)`): `crossprod(X_hat)` is shorthand for `t(X_hat) %*% X_hat`, where `t()` transposes rows and columns. `X_hat` stays in the denominator because Stage 2 regressed `tickets` on `price_hat`. Then `solve()` takes the matrix inverse.

```r
# Compute residual variance sigma2 and corrected 2SLS covariance matrix
set.seed(42); n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

price_hat <- fitted(lm(price ~ fuel_tax))
stage2 <- lm(tickets ~ price_hat); b_2sls <- coef(stage2)
X <- model.matrix(~ price); X_hat <- model.matrix(~ price_hat)

e_2sls <- tickets - X %*% b_2sls
sigma2 <- sum(e_2sls^2) / (nrow(X) - ncol(X))
vcov_2sls <- sigma2 * solve(crossprod(X_hat))
list(sigma2 = round(sigma2, 1), vcov = round(vcov_2sls, 3))
#> $sigma2
#> [1] 1751.1
#> 
#> $vcov
#>             (Intercept) price_hat
#> (Intercept)     831.740   -31.475
#> price_hat       -31.475     1.197
```

The bottom-right diagonal cell (`1.197`) holds the corrected sampling variance of the `price` slope.

=== step === concept
## Honest Standard Errors and t-Statistics

Take the square root of the diagonal of `vcov_2sls` with `sqrt(diag(vcov_2sls))` to extract the corrected standard errors, then place the `price` value next to the naive Stage-2 standard error (`0.707`).

```r
# Compare naive Stage-2 SE against corrected 2SLS SE
set.seed(42); n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

price_hat <- fitted(lm(price ~ fuel_tax))
stage2 <- lm(tickets ~ price_hat); b_2sls <- coef(stage2)
X <- model.matrix(~ price); X_hat <- model.matrix(~ price_hat)

e_2sls <- tickets - X %*% b_2sls
sigma2 <- sum(e_2sls^2) / (nrow(X) - ncol(X))
vcov_2sls <- sigma2 * solve(crossprod(X_hat))
se_2sls <- sqrt(diag(vcov_2sls))
round(c(se_naive = summary(stage2)$coefficients[2, 2], se_2sls = unname(se_2sls[2])), 3)
#> se_naive  se_2sls 
#>    0.707    1.094
```

The true standard error for `price` is **1.094**, not `0.707` (55% wider, matching the residual jump we just saw). That shrinks the `t`-statistic in magnitude from `-8.22` (exact Stage-2 `t`) to `-5.31` (`-5.808 / 1.094`): still strong, now honest.

In everyday production R work, packages such as `ivreg::ivreg()` or `fixest::feols()` run both stages and apply this corrected standard error automatically.

=== step === quiz
## Order the 2SLS Workflow

Drag the four steps of Two-Stage Least Squares into the order you run them.

::reorder {"gate":true, "prompt":"Arrange the four steps of 2SLS from first to last.", "ok":"Exact order. First isolate tax-driven price variation, save the predictions, fit Stage 2 for the slope, then plug actual X into the residuals for honest standard errors.", "no":"Think about what each step needs as input: Stage 2 needs price_hat from Stage 1, and corrected SEs need b_2sls from Stage 2."}
- Regress `price` on `fuel_tax` (Stage 1)
- Save predicted prices `price_hat` with `fitted()`
- Regress `tickets` on `price_hat` (Stage 2) for the slope
- Compute residuals with actual `X` to get corrected standard errors
::hint You cannot save `price_hat` until Stage 1 is fitted, and you cannot fix standard errors until Stage 2 yields `b_2sls`.

=== step === tryit
## Try It: Fix the 2SLS Standard Error

Complete the two blanks on the fresh 350-sailing sample. Use the **actual** design matrix `X` for the residuals `e_2sls`, and the **Stage-1** predicted matrix `X_hat` inside `crossprod()`.

```r
# Fix the 2SLS standard error using actual X for the residuals
set.seed(101); n <- 350
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

stage1 <- lm(price ~ fuel_tax)
price_hat <- fitted(stage1)
stage2 <- lm(tickets ~ price_hat)
X <- model.matrix(~ price); X_hat <- model.matrix(~ price_hat)
b_2sls <- coef(stage2)

e_2sls <- ____
sigma2 <- sum(e_2sls^2) / (nrow(X) - ncol(X))
vcov_2sls <- sigma2 * solve(crossprod(____))
sqrt(diag(vcov_2sls))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(e_2sls|sigma2|vcov_2sls)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:sigma2[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\be_2sls\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*e_2sls[ \\t]*(?:<-|=)(?![=])|vcov_2sls[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsigma2\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sigma2[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*e_2sls[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*tickets\\s*-\\s*(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*X\\s*%\\*%\\s*b_2sls[ \\t]*[)]|(?:[(]\\s*(?:X\\s*%\\*%\\s*b_2sls)\\s*[)]|(?:X\\s*%\\*%\\s*b_2sls)))[ \\t]*[)]|tickets\\s*-\\s*(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*X\\s*%\\*%\\s*b_2sls[ \\t]*[)]|(?:[(]\\s*(?:X\\s*%\\*%\\s*b_2sls)\\s*[)]|(?:X\\s*%\\*%\\s*b_2sls)))))\\s*[)]|(?:(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*tickets\\s*-\\s*(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*X\\s*%\\*%\\s*b_2sls[ \\t]*[)]|(?:[(]\\s*(?:X\\s*%\\*%\\s*b_2sls)\\s*[)]|(?:X\\s*%\\*%\\s*b_2sls)))[ \\t]*[)]|tickets\\s*-\\s*(?:(?:base::)?(?:as\\.numeric|drop)[ \\t]*[(][ \\t]*X\\s*%\\*%\\s*b_2sls[ \\t]*[)]|(?:[(]\\s*(?:X\\s*%\\*%\\s*b_2sls)\\s*[)]|(?:X\\s*%\\*%\\s*b_2sls))))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vcov_2sls[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:sigma2\\s*\\*\\s*(?:base::)?solve[ \\t]*[(][ \\t]*(?:(?:base::)?crossprod[ \\t]*[(][ \\t]*X_hat(?:[ \\t]*,[ \\t]*X_hat)?[ \\t]*[)]|(?:base::)?t[ \\t]*[(][ \\t]*X_hat[ \\t]*[)]\\s*%\\*%\\s*X_hat)[ \\t]*[)]|(?:base::)?solve[ \\t]*[(][ \\t]*(?:(?:base::)?crossprod[ \\t]*[(][ \\t]*X_hat(?:[ \\t]*,[ \\t]*X_hat)?[ \\t]*[)]|(?:base::)?t[ \\t]*[(][ \\t]*X_hat[ \\t]*[)]\\s*%\\*%\\s*X_hat)[ \\t]*[)]\\s*\\*\\s*sigma2))\\s*[)]|(?:(?:sigma2\\s*\\*\\s*(?:base::)?solve[ \\t]*[(][ \\t]*(?:(?:base::)?crossprod[ \\t]*[(][ \\t]*X_hat(?:[ \\t]*,[ \\t]*X_hat)?[ \\t]*[)]|(?:base::)?t[ \\t]*[(][ \\t]*X_hat[ \\t]*[)]\\s*%\\*%\\s*X_hat)[ \\t]*[)]|(?:base::)?solve[ \\t]*[(][ \\t]*(?:(?:base::)?crossprod[ \\t]*[(][ \\t]*X_hat(?:[ \\t]*,[ \\t]*X_hat)?[ \\t]*[)]|(?:base::)?t[ \\t]*[(][ \\t]*X_hat[ \\t]*[)]\\s*%\\*%\\s*X_hat)[ \\t]*[)]\\s*\\*\\s*sigma2)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Correct. Actual X goes into the residuals (e_2sls), and X_hat stays inside crossprod(), lifting the slope SE from 0.676 up to 1.063.", "no":"Subtract the matrix product of actual X and b_2sls from tickets, and pass X_hat (not X) inside crossprod()."}
::hint For `e_2sls`, subtract the matrix product of `X` and `b_2sls` from `tickets` using `%*%`.
::hint Pass `X_hat` into `crossprod()` so the denominator matches the Stage-2 predictor matrix.
::solution
```r
# Fix the 2SLS standard error using actual X for the residuals
set.seed(101); n <- 350
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)

stage1 <- lm(price ~ fuel_tax)
price_hat <- fitted(stage1)
stage2 <- lm(tickets ~ price_hat)
X <- model.matrix(~ price); X_hat <- model.matrix(~ price_hat)
b_2sls <- coef(stage2)

e_2sls <- tickets - X %*% b_2sls
sigma2 <- sum(e_2sls^2) / (nrow(X) - ncol(X))
vcov_2sls <- sigma2 * solve(crossprod(X_hat))
sqrt(diag(vcov_2sls))
#> (Intercept)   price_hat 
#>   28.072540    1.063174
```

=== step === concept
## When an Instrument Breaks the Exclusion Rule

Now that the 2SLS math and standard errors are fixed, check what happens when one of the instrument's assumptions breaks.

Suppose the marine diesel tax does *not* only raise ferry fares. Imagine it also raises island delivery costs and harbor shuttle prices, scaring away **12 riders per \$1 tax** directly, even if the ferry ticket stayed the same.

```r
# Add a direct Z -> Y leak of -12 tickets per $1 tax and check both diagnostics
set.seed(42)
n <- 400
fuel_tax <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE)
surge <- rnorm(n)
price <- 24 + 3.5 * fuel_tax + 3.0 * surge + rnorm(n, sd = 1.5)
tickets <- 340 - 6.0 * price + 42 * surge + rnorm(n, sd = 10)
tickets_leak <- tickets - 12 * fuel_tax

wald_clean <- cov(tickets, fuel_tax) / cov(price, fuel_tax)
wald_leak <- cov(tickets_leak, fuel_tax) / cov(price, fuel_tax)
stage1_f <- unname(summary(lm(price ~ fuel_tax))$fstatistic[1])
round(c(wald_clean = wald_clean, wald_leak = wald_leak, stage1_f = stage1_f), 3)
#> wald_clean  wald_leak   stage1_f 
#>     -5.808     -9.279    130.502
```

The estimate plunges from `-5.808` to **-9.279** (biased by `-12 / 3.458 = -3.47` tickets per dollar, dividing the direct leak by the first-stage slope `3.458`). Yet `stage1_f` stays **130.502**, giving zero warning. You must defend exclusion with real-world reasoning, not an R test.

=== step === quiz
## Spot Threats to Independence or Exclusion

Select **every** statement below that threatens either **independence** or the **exclusion restriction** for Harborline's `fuel_tax` instrument.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. A direct shuttle-fare hit breaks exclusion, and timing tax hikes to summer booms breaks independence. Weak movement is a relevance issue, and sunny weather is the original confounder.", "no":"Look for pathways where fuel_tax either touches tickets sold directly (exclusion) or moves together with hidden demand booms (independence)."}
- Higher marine diesel tax also raises shuttle-bus fares to the harbor, directly reducing ferry riders.
- The diesel tax moves ticket prices by only \$0.10 per gallon.
- Legislators only enact diesel tax hikes during booming summer tourism years.
- Unobserved sunny holiday weather raises both ticket prices and ticket sales.
::hint Remember that relevance asks how strongly `Z` moves `X`, while independence and exclusion block forbidden paths to `U` and `Y`.

=== step === concept
## Weak Instruments: A Tiny Denominator

Now look back at the Wald ratio: `cov(Y, Z) / cov(X, Z)`. What happens if an instrument barely moves `price`, say a tiny dock-paint fee that passes through only \$0.40 per \$1 unit instead of \$3.50 (a **weak instrument**, where first-stage `F < 10`)?

Its denominator sits near zero, so any random wobble explodes the ratio. Below, `sim_iv()` runs 500 draws comparing a strong pass-through (`3.5`) against a weak one (`0.4`). Here `IQR()` measures the middle-50% spread, and `mean(iv_est > 0)` averages logical `TRUE`/`FALSE` flags as `1`/`0` (times 100 for a percentage).

```r
# Compare strong vs weak instruments across 500 simulated samples
set.seed(7)
sim_iv <- function(z_eff, n_draws = 500, n = 400) {
  iv_est <- ols_est <- f_vals <- numeric(n_draws)
  for (i in 1:n_draws) {
    z <- sample(c(0, 0.5, 1.0, 1.5), n, replace = TRUE); u <- rnorm(n)
    x <- 24 + z_eff * z + 3.0 * u + rnorm(n, sd = 1.5)
    y <- 340 - 6.0 * x + 42 * u + rnorm(n, sd = 10)
    ols_est[i] <- coef(lm(y ~ x))["x"]; iv_est[i] <- cov(y, z) / cov(x, z)
    f_vals[i] <- summary(lm(x ~ z))$fstatistic[1]
  }
  c(med_f = round(median(f_vals), 1), med_ols = round(median(ols_est), 2),
    med_iv = round(median(iv_est), 2), iqr_iv = round(IQR(iv_est), 2), pct_pos = round(100 * mean(iv_est > 0), 1))
}
rbind(strong = sim_iv(3.5), weak = sim_iv(0.4))
#>        med_f med_ols med_iv iqr_iv pct_pos
#> strong 135.4    2.34  -6.07   1.45     0.0
#> weak     1.7    5.16  -3.11  12.62    26.4
```

=== step === concept
## Reading the Strong vs Weak Table

Comparing the two rows shows why a weak instrument breaks inference in three ways at once:

| Metric | Strong (`3.5`) | Weak (`0.4`) |
| --- | ---: | ---: |
| `med_f` (first-stage strength) | `135.4` | `1.7` |
| `med_ols` (naive OLS median) | `2.34` | `5.16` |
| `med_iv` (Wald median, true `-6.0`) | `-6.07` | `-3.11` |
| `iqr_iv` (middle-50% spread) | `1.45` | `12.62` |
| `pct_pos` (wrong-sign draws) | `0.0%` | `26.4%` |

First, `med_ols` jumped from `2.34` to `5.16`: with less clean `z`-driven price movement, unobserved `u` accounts for a larger share of `Var(x)` (rising from about 60% to 80%), pulling naive OLS further upward.

Second, `iqr_iv` explodes nearly ninefold (`1.45` to `12.62`), and **26.4%** of weak-instrument draws flip to a positive sign. Third, median IV slides roughly a quarter of the way back toward biased OLS (`-3.11` toward `+5.16`, about halfway back to zero).

That is why practitioners check **first-stage F greater than 10** as a bare minimum rule of thumb (and often prefer `F > 20` or higher in modern work).

=== step === widget
## Explore Strong vs Weak Instruments

This chart tracks Harborline's middle-50% spread (`iqr_iv`) across six tax pass-through levels: \$0.40, \$0.80, \$1.20, \$1.80, \$2.50, and \$3.50 per unit. Each bar runs 500 fresh draws (`n = 400`, resetting `set.seed(7)` per level, so \$0.40 gives `iqr_iv = 11.40` at `F = 1.9` versus `12.62` from the second sequential draw above).

Toggle between `bar`, `line`, and `point` to watch the spread collapse as median `F` climbs past `10`.

::widget chart-plotter {"x":"median_f","y":"iqr_iv","geoms":["bar","line","point"],"data":[{"x":"F=1.9","y":11.4},{"x":"F=7.3","y":6.71},{"x":"F=16.2","y":4.36},{"x":"F=36.0","y":2.86},{"x":"F=69.1","y":2.04},{"x":"F=135.4","y":1.45}],"code":{"bar":"ggplot(df, aes(factor(median_f, levels = median_f), iqr_iv)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Median first-stage F\", y = \"IQR of IV slope\")","line":"ggplot(df, aes(factor(median_f, levels = median_f), iqr_iv, group = 1)) +\n  geom_line(color = \"#1f7a55\", linewidth = 1) +\n  geom_point(color = \"#1f7a55\", size = 2.5) +\n  labs(x = \"Median first-stage F\", y = \"IQR of IV slope\")","point":"ggplot(df, aes(factor(median_f, levels = median_f), iqr_iv)) +\n  geom_point(color = \"#1f7a55\", size = 3) +\n  labs(x = \"Median first-stage F\", y = \"IQR of IV slope\")"}}

=== step === quiz
## Fill In the Weak-Instrument Rule

Complete the sentence describing what happens when an instrument is too weak.

::fill-blank {"gate":true, "prompt":"A weak instrument has a first-stage F-statistic below ___, which inflates ___ and pulls the 2SLS estimate back toward biased ___.", "blanks":["10","variance","OLS"], "bank":["10","variance","OLS","50","causality","zero"], "ok":"Exactly right. Below F = 10, weak instruments blow up variance and pull 2SLS back toward naive biased OLS.", "no":"Recall the rule-of-thumb F threshold and the two problems you saw in the 500-draw simulation: wider IQR and median sliding toward naive OLS."}
::hint Check the `weak` row of the 500-draw simulation: its spread (`iqr_iv`) exploded and its median drifted toward `med_ols`.

=== step === concept
## Who Does IV Actually Measure? (LATE)

Even with a strong, valid instrument, one question remains: *which* weekends does that estimate actually describe?

Suppose we simplify Harborline's story to a **binary surcharge** (`Z = 0` off, `Z = 1` on) and a **binary high-fare tier** (`X = 0` low, `X = 1` high). Every sailing falls into one of four types:

<img src="www/lesson-diagrams/Instrumental-Variables-When-You-Cannot-Randomize/late-groups.svg" alt="Table of four sailing types under a binary tax surcharge showing always-takers stay high, never-takers stay low, compliers switch from low to high and give LATE, and defiers are ruled out by monotonicity" class="lesson-diagram">

Always-takers and never-takers never change fare when `Z` flips, so they add zero change to the numerator and denominator of the Wald ratio. Assuming no defiers exist (**monotonicity**: raising a tax never causes a sailing to cut its fare), IV isolates *only* the **compliers**.

That means IV estimates a **Local Average Treatment Effect (LATE)**: the causal effect for the group whose treatment actually moved because of `Z`, not necessarily the average across every sailing.

=== step === quiz
## Quick Check: Who Is in Your Estimate?

Harborline tests a new diesel surcharge (`Z`). Contracted commuter sailings keep fixed low fares no matter what, holiday-peak sailings always charge the high tier, and flexible weekend sailings switch from low to high only when the surcharge turns on. Who does the resulting IV estimate describe?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Only flexible weekend sailings changed fare tier when the surcharge turned on, so IV estimates the LATE for those compliers.", "no":"Ask which group actually changed treatment status when Z switched from 0 to 1."}
- Every sailing Harborline operates across the entire year.
- Only the contracted commuter sailings with fixed low fares.
- Only the flexible weekend sailings whose fare moved because of the surcharge.
- Only the holiday-peak sailings that always charge the high tier.
::hint Groups that stay at the same fare under both `Z = 0` and `Z = 1` contribute zero movement to the denominator of the Wald ratio.

=== step === concept
## A Four-Step Checklist for Any IV Study

Before trusting an instrumental-variable estimate in your own work, run through four checks:

1. **Name the confounder** (`U`): Explain why naive OLS is biased.
2. **Check relevance** (`F > 10`): Test first-stage `F` against weak instruments.
3. **Defend independence and exclusion:** Rule out `U` links and `Z -> Y` shortcuts using domain facts.
4. **Fix SEs and state LATE:** Use actual `X` in residuals (or `ivreg::ivreg()` / `fixest::feols()`) and name your compliers.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Nick Huntington-Klein, [The Effect, Chapter 19: Instrumental Variables](https://theeffectbook.net/ch-Instrumental-Variables.html)
- Scott Cunningham, [Causal Inference: The Mixtape, Chapter 7: Instrumental Variables](https://mixtape.scunning.com/07-instrumental_variables.html)
- John Fox, Christian Kleiber, and Achim Zeileis, [ivreg: Two-Stage Least-Squares Regression with Diagnostics](https://cran.r-project.org/web/packages/ivreg/vignettes/ivreg.html)
- James H. Stock and Motohiro Yogo, [Testing for Weak Instruments in Linear IV Regression (NBER TWP 284)](https://www.nber.org/papers/t0284.pdf)

=== step === complete
## You Separated Fare From Weather

You started with a naive regression that told Harborline to raise fares to sell more tickets, and ended by recovering `-5.808`, close to the true `-6.0` drop, with an instrument (`fuel_tax`).

You can now compute the Wald ratio and 2SLS in base R, fix the naive Stage-2 standard error trap using actual `X`, test first-stage strength (`F > 10`), spot threats to independence and the untestable exclusion restriction, and interpret every IV estimate as a Local Average Treatment Effect (LATE) for compliers.
