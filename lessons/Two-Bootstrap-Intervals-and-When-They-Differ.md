---
title: "Estimation and the Bootstrap Lesson 5: Percentile vs. BCa Bootstrap Intervals"
description: "Compare plain percentile and BCa bootstrap confidence intervals in base R, compute bias correction z0 and leave-one-out acceleration a, and test coverage on skewed data."
catalog_blurb: "Fix skewed bootstrap intervals with BCa cutoffs and check coverage."
post_type: "LESSON"
curriculum_id: "4.20.5"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "5"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "How-Much-Information-a-Sample-Carries.html"
course_next: "Estimating-Error-by-Leaving-One-Out.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "13"
---

=== step === cover
## Percentile vs. BCa Bootstrap Intervals

<img src="www/lesson-scenes/Two-Bootstrap-Intervals-and-When-They-Differ.svg" alt="Balance scale tilted right by one heavy commercial oven heating coil against four small routine gaskets, with an emerald slider shifted right along the beam" class="lesson-scene-img">

Samira runs a neighborhood bakery with several commercial deck ovens. Most repair visits are quick gasket or igniter swaps around two hundred dollars, yet every so often a burned-out heating element sends a single bill past a thousand.

To set next year's repair budget, she takes the middle ninety-five percent of her resampled averages. On lopsided bills like these, that standard cutoff hugs the cheap visits tightly and chops off the expensive side too early, missing the true average more often than promised.

How do you shift those two cutoffs so the interval leans into the heavy right tail instead of cutting it short?

=== step === concept
## Meet Samira's 15 Oven Repair Bills

Here are all 15 commercial oven repair bills (in dollars) from Samira's past year, sorted from smallest to largest. Most visits sit between `$140` and `$310`, while two major failures jump to `$1,380` and `$2,970`.

```r
# Inspect Samira's 15 commercial oven repair bills (dollars)
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
round(c(n = length(bills), mean = mean(bills), median = median(bills), sd = sd(bills)), 2)
#>      n   mean median     sd
#>  15.00 546.67 260.00 742.56
```

The sample mean (`$546.67`) is more than double the median (`$260.00`), and the standard deviation (`$742.56`) is larger than the mean itself. Those two major coil bills pull the average sharply to the right.

=== step === concept
## The Plain Percentile Bootstrap Interval

Start with the tool you already know: resample `bills` 5,000 times with replacement, compute the mean of each resample, and take the `2.5%` and `97.5%` quantiles.

```r
# Draw 5,000 bootstrap means and compute the plain percentile 95% CI
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) {
  boot[b] <- mean(sample(bills, length(bills), replace = TRUE))
}
theta_hat <- mean(bills)
pct <- quantile(boot, c(0.025, 0.975))
round(pct, 2)
#>   2.5%  97.5%
#> 260.00 975.34
```

The plain percentile interval runs from `$260.00` to `$975.34` (width `$715.34`). Notice the lopsided gaps around the sample mean `$546.67`: using the displayed rounded values, it reaches `$286.67` below the mean and `$428.67` above it.

Here `theta_hat` is just a short label for our observed sample statistic (`mean(bills)`). Keep that label steady whenever you compare resamples to the observed estimate.

=== step === quiz
## Predict Where the Sample Mean Sits

In R, the logical test `boot < theta_hat` marks every resampled mean below `$546.67` as `TRUE` (`1`) and the rest as `FALSE` (`0`). Taking `mean(boot < theta_hat)` gives the share of resamples falling below the sample mean.

On a right-skewed set of resamples like Samira's, what will `mean(boot < theta_hat)` return?

::predict {"correct":3, "gate":true, "code":"mean(boot < theta_hat)", "ok":"Right! Draws that grab multiple copies of the $2,970 bill pull the mean way up, so more than half of the 5,000 resamples fall below $546.67.", "no":"Think about a right-skewed distribution: a few huge values pull the mean to the right of the median, leaving more than half of the draws on the low side."}
- Noticeably below 0.50
- Almost exactly 0.50
- Above 0.50
::hint Remember where the median sits relative to the mean when a distribution has a long right tail.
::hint In Samira's sample, roughly a quarter of resamples grab multiple copies of $2,970, while most grab routine visits.

=== step === concept
## Why Fixed 2.5% and 97.5% Cutoffs Miss Too Often

When a bootstrap distribution is symmetric, half of the resamples sit below the sample mean, so cutting off `2.5%` on each end stays balanced. On Samira's bills, `55.5%` of resamples fall to the left of `$546.67`, and the spread stretches wider on the high side than on the low side.

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/percentile-vs-bca-tails.svg" alt="Right-skewed histogram of 5,000 bootstrap mean oven repair bills from 150 to 1,450 dollars, showing the sample mean at 547 dollars, the percentile interval from 260 to 975 dollars, and the BCa interval shifted right to 310 to 1,175 dollars" class="lesson-diagram">

The **BCa (bias-corrected and accelerated)** interval fixes that mismatch without throwing away your resamples. It adjusts the two quantile probabilities: on Samira's bills, it moves the lower cutoff up from `2.5%` to `8.4%` and pushes the upper cutoff out from `97.5%` to `99.8%`, reaching an extra `$200` into the right tail.

=== step === widget
## Watch Plain Percentile Undercover Live

Before building BCa, watch what the plain percentile bootstrap delivers across 60 fresh samples from a strongly skewed population whose true mean is `1`. Each line is one 95% interval, and dots mark intervals that miss the truth.

::widget ci-coverage {"method":"boot","parent":"skew","n":10}

With `Bootstrap` selected on `Strongly skewed` at `n = 10`, only `52 of 60` intervals (`87%`) contain `1`. Notice this interactive widget compares **z, t, and plain percentile bootstrap**; next you will build **BCa** in R to address the skewed-tail shortfall.

Try switching between `Bell-shaped` and `Strongly skewed`, or dragging sample size to `5`, `20`, `40`, and `80`, to see how fast the percentile bootstrap recovers.

=== step === quiz
## Why Are Most Misses on the High Side?

When Samira builds a plain 95% percentile interval from a right-skewed sample, which mistake happens most often?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Because small samples rarely capture the biggest tail values, the upper cutoff stops too low, leaving the true mean above the interval far more often than 2.5% of the time.", "no":"Think about what happens when a random sample of bills happens to miss the $2,970 failure: both the mean and the upper cutoff sit too low."}
- The lower cutoff lands above the true mean too often
- The upper cutoff stops below the true mean too often
- Both ends miss at identical 2.5% rates
::hint Most draws from a right-skewed population contain mostly routine values and few extreme bills.
::hint When a draw misses the rare large bills, the whole interval shifts left of the true mean.

=== step === concept
## Step 1 of BCa: Measuring Bias with z0

To shift those two cutoffs into the right tail, BCa builds two numbers from your data. First, we measure bias.

To combine that bias with the standard `-1.96` and `+1.96` normal endpoints, `qnorm()` maps the share of resamples below `theta_hat` (median bias) onto that same standard normal `z`-scale: `0.50` sits at `0`, while `0.55` sits slightly right of center at `+0.1257` standard normal units.

That normal score is the **bias correction** (`z0`): `z0 = qnorm(mean(boot < theta_hat))`. It equals `0` when half of the resamples fall below `theta_hat`, turns positive when more than half fall below, and turns negative when fewer than half fall below.

```r
# Compute the bias-correction z0 from the exact same 5,000 resamples
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) {
  boot[b] <- mean(sample(bills, length(bills), replace = TRUE))
}
p_below <- mean(boot < mean(bills))
z0 <- qnorm(p_below)
round(c(p_below = p_below, z0 = z0), 4)
#> p_below      z0
#>  0.5546  0.1373
```

Here `0.5546` (55.46% of resamples) landed below `$546.67`, giving `z0 = +0.1373` standard normal units. That positive shift tells BCa to slide both cutoffs slightly to the right.

=== step === quiz
## Slide to Estimate z0

Suppose `60%` (`0.60`) of your bootstrap resamples fall below the sample estimate `theta_hat`. On the standard normal curve, roughly where does `z0 = qnorm(0.60)` sit?

::slider-guess {"gate":true, "min":-1, "max":1, "step":0.05, "start":0, "answer":0.25, "tol":0.08, "label":"Estimate z0 when p_below = 0.60", "unit":"", "ok":"Spot on! qnorm(0.60) is 0.2533, roughly a quarter of a standard deviation above zero.", "no":"Remember qnorm(0.50) = 0 and qnorm(0.84) is about +1.0, so qnorm(0.60) sits about a quarter of the way from 0 to 1."}
::hint Half of the normal curve sits below 0, and 60% is 10 percentage points above half.
::hint Around zero, every 10 percentage points of area moves roughly 0.25 units along the horizontal axis.

=== step === concept
## Step 2a of BCa: Leave-One-Out Gaps

Bias correction `z0` only shifts the center. A bakery averaging `$900` per repair swings far more wildly from year to year than one averaging `$200`, so the sampling spread stretches wider on the high side than on the low side.

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/leave-one-out-coil.webp" alt="Three small kraft tan oven gaskets on a flat charcoal rail beside an empty dashed slot where one heavy ochre heating coil has been lifted away, with an emerald arrow pointing left beneath the remaining gaskets" data-caption="Removing the lone ochre coil leaves three routine tan gaskets, pulling the remaining average left and creating one large positive gap." class="lesson-intuition-img">

Start with a tiny 4-bill example: `tiny <- c(180, 200, 220, 600)` (mean `$300`). In R, `tiny[-i]` drops item `i`, leaving four means in `jack`: `$340`, `$333.33`, `$326.67`, and `$200`. Their average is `jack_bar = $300`.

Define the gaps `d <- jack_bar - jack` (`-40`, `-33.33`, `-26.67`, `+100`). Subtracting in that order (`jack_bar - jack`) makes dropping the `$600` bill give a positive gap (`300 - 200 = +100`), matching the right-skewed tail.

```r
# Leave one bill out at a time on a tiny 4-bill example
tiny <- c(180, 200, 220, 600)
jack <- numeric(4)
for (i in 1:4) {
  jack[i] <- mean(tiny[-i])
}
jack_bar <- mean(jack)
d <- jack_bar - jack
round(jack, 2)
#> [1] 340.00 333.33 326.67 200.00
round(jack_bar, 2)
#> [1] 300
round(d, 2)
#> [1] -40.00 -33.33 -26.67 100.00
```

`jack` holds the four leave-one-out means (`$340.00`, `$333.33`, `$326.67`, `$200.00`), `jack_bar` confirms their average is `$300`, and `d` shows three modest negative gaps beside one big `+100.00` jump when `$600` is removed.

=== step === concept
## Step 2b of BCa: Turning Gaps into Acceleration a

Now turn those four gaps `d = c(-40, -33.33, -26.67, 100)` into one summary number. Cubing magnifies the single large gap: `100^3 = +1,000,000` easily outweighs the three negative cubes (`-64,000`, `-37,037`, `-18,963`), summing to `+880,000`.

Dividing by `sum(d^2)^(3/2)` cancels the cubed dollar units so the result is unitless, and `6` is the scaling constant from the BCa derivation. That number is the **acceleration** (`a`).

```r
# Compute acceleration a from the 4-bill leave-one-out gaps
tiny <- c(180, 200, 220, 600)
jack <- numeric(4)
for (i in 1:4) {
  jack[i] <- mean(tiny[-i])
}
d <- mean(jack) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
round(a, 4)
#> [1] 0.0943
```

Here `a = 0.0943` is positive because dropping `$600` creates one dominant positive gap (`+100`). Leaving out one observation at a time is called the **jackknife**; it serves strictly as a 3-line helper for `a` here, and Lesson 6 covers jackknife standard errors and influence diagnostics in full.

=== step === concept
## Computing Acceleration on Samira's 15 Oven Bills

Now run the exact same leave-one-out loop on all 15 of Samira's oven repair bills.

```r
# Compute leave-one-out acceleration a on Samira's 15 bills
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
jack <- numeric(15)
for (i in 1:15) {
  jack[i] <- mean(bills[-i])
}
d <- mean(jack) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
round(c(drop_140 = d[1], drop_2970 = d[15], a = a), 4)
#>  drop_140 drop_2970         a
#>  -29.0476  173.0952    0.1122
```

Dropping the smallest bill (`$140`) nudges the mean up slightly (`mean(jack) - jack[1] = -29.05`). Dropping the `$2,970` coil failure plunges the mean sharply (`mean(jack) - jack[15] = +173.10`), pushing acceleration to `a = 0.1122`.

=== step === quiz
## Check Your Intuition for z0 and a

Which statements below are true about `z0` and `a`? Select all that apply.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct! When resamples split evenly around theta_hat, z0 is 0; x[-i] drops element i; and dropping one huge positive bill gives a large positive gap mean(jack) - jack, pushing a above 0.", "no":"Check the sign of each piece: dropping a huge bill lowers jack[i], so mean(jack) - jack[i] is positive, and positive z0 happens when more than half of resamples fall below theta_hat."}
- If exactly 50% of bootstrap resamples fall below the sample estimate, z0 equals 0
- Dropping a very large bill makes jack_bar - jack negative
- In R, bills[-i] returns the vector with the i-th bill removed
- Positive skewness in the leave-one-out gaps pulls acceleration a above 0
::hint Remember z0 uses qnorm(p_below), and qnorm(0.50) equals 0.
::hint When a huge bill is removed, jack[i] is much smaller than jack_bar, so jack_bar minus jack[i] is positive.

=== step === concept
## Step 3 of BCa: The Cutoff Formula and Pipeline

For Samira's bills, we now have `z0 = 0.1373`, `a = 0.1122`, and the two standard normal endpoints `z = qnorm(c(0.025, 0.975))` (`-1.96` and `+1.96`).

First check zero: when `z0 = 0` and `a = 0`, no adjustment happens and you get back `0.025` and `0.975`.

On Samira's data, the denominator `1 - a * (z0 + z)` equals `1 - 0.1122 * (0.1373 - 1.96) = 1.2045` on the low end (lifting `0.025` to `0.0844`) and `1 - 0.1122 * (0.1373 + 1.96) = 0.7647` on the high end (pushing `0.975` to `0.9980`).

That calculation is the general BCa cutoff formula:

`alpha = pnorm(z0 + (z0 + z) / (1 - a * (z0 + z)))`

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/bca-cutoff-pipeline.svg" alt="Flow diagram showing how 5,000 bootstrap resamples and the original 15 bills feed bias correction z0 and leave-one-out acceleration a to compute shifted BCa quantile cutoffs of 0.084 and 0.998, giving a BCa interval of 310 to 1,175 dollars" class="lesson-diagram">

Even though `(8.4%, 99.8%)` spans `91.4%` of the resamples, it still targets `95%` coverage of the true mean because shifting both ends rightward trades a small trim on the cramped cheap side for extra reach into the sparse expensive tail.

=== step === concept
## Computing the BCa Cutoffs in R and Two Cautions

Now run the formula from the pipeline diagram in base R, checking the zero baseline right beside Samira's numbers.

```r
# Compare BCa quantile probabilities when z0 and a are zero vs Samira's bills
z <- qnorm(c(0.025, 0.975))
round(pnorm(0 + (0 + z) / (1 - 0 * (0 + z))), 4)
#> [1] 0.025 0.975
z0 <- 0.1373
a <- 0.1122
round(pnorm(z0 + (z0 + z) / (1 - a * (z0 + z))), 4)
#> [1] 0.0844 0.9980
```

Those cutoffs move from `(0.025, 0.975)` to `(0.0844, 0.9980)`, pulling the lower endpoint up and stretching the upper endpoint deep into the right tail.

Because `0.9980` reads the top `0.2%` of resamples, use a large resample count `B` (such as `B = 5,000` or more) so that upper edge stays steady from run to run.

Watch for breakdown too: if extreme skewness ever pushes `a * (z0 + z)` to `1` or higher, the denominator turns zero or negative and the BCa formula fails.

=== step === quiz
## Order the BCa Recipe

Put the four steps of building a BCa bootstrap interval into the exact order you run them.

::reorder {"gate":true, "prompt":"Drag the four steps from first to last:", "ok":"Clean order! You generate boot once, compute z0 and a in parallel from boot and the original bills, plug them into pnorm() for alpha, and pull the final interval with quantile(boot, alpha).", "no":"Start by building boot, then compute z0 and a together before shifting alpha with pnorm() and calling quantile(boot, alpha)."}
- Generate B = 5,000 bootstrap resamples boot from the original bills
- Compute z0 from boot and acceleration a from leave-one-out means on the original bills
- Plug z0 and a into pnorm() to get shifted cutoffs alpha
- Take quantile(boot, alpha) to read the final BCa interval
::hint Neither z0 nor a depends on the other, so they belong together right after boot exists.
::hint Calling quantile(boot, alpha) is always the very last step.

=== step === concept
## Percentile vs. BCa on the Exact Same Resamples

Now read both intervals off the **exact same 5,000 resamples** of Samira's oven repair bills. Only the two quantile probabilities change.

```r
# Compare percentile and BCa 95% CIs on the exact same 5,000 resamples
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) boot[b] <- mean(sample(bills, 15, replace = TRUE))
z0 <- qnorm(mean(boot < mean(bills)))
jack <- numeric(15)
for (i in 1:15) jack[i] <- mean(bills[-i])
d <- mean(jack) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
z <- qnorm(c(0.025, 0.975))
alpha <- pnorm(z0 + (z0 + z) / (1 - a * (z0 + z)))
round(c(pct = quantile(boot, c(0.025, 0.975)), bca = quantile(boot, alpha)), 2)
#>      pct.2.5%     pct.97.5%  bca.8.44311% bca.99.80122%
#>        260.00        975.34        309.67       1175.13
```

Percentile reports `$260.00` to `$975.34` (width `$715.34`). BCa reports `$309.67` to `$1,175.13` (width `$865.46` from the rounded ends; `$865.47` unrounded): it moves the lower end up `$49.67` away from the cheap visits and pushes the upper end out `$199.79` into the expensive tail.

=== step === tryit
## Build z0 and a Yourself

Fill in the two blanks below to compute `z0` (using `qnorm()` and `mean()`) and `a` (using `sum()` and the already-computed gap vector `d`).

```r
# Compute bias correction z0 and acceleration a from boot and jack
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) boot[b] <- mean(sample(bills, 15, replace = TRUE))
theta_hat <- mean(bills)
jack <- numeric(15)
for (i in 1:15) jack[i] <- mean(bills[-i])
d <- mean(jack) - jack
z0 <- ____
a <- ____
c(z0 = round(z0, 4), a = round(a, 4))
```

::check {"regex": "^(?=[\\s\\S]*\\bz0\\b)(?=[\\s\\S]*\\ba\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*->>?[ \\t]*(?:z0|a|d|boot|jack|theta_hat|bills)\\b)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(z0|a|d|boot|jack|theta_hat|bills)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bd\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*d[ \\t]*(?:<-|=)(?![=]))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z0[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?qnorm[ \\t]*[(]\\s*(?:base::)?mean[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot))\\s*[)]|(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot)))(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)])\\s*[)]|(?:(?:stats::)?qnorm[ \\t]*[(]\\s*(?:base::)?mean[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot))\\s*[)]|(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot)))(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)]\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:base::)?mean[ \\t]*[(]\\s*(?:[(]\\s*(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot))\\s*[)]|(?:(?:boot\\s*<\\s*(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])|(?:theta_hat|mean[ \\t]*[(][ \\t]*bills[ \\t]*[)])\\s*>\\s*boot)))(?:\\s*,\\s*na\\.rm\\s*=\\s*(?:TRUE|T))?\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![^#\\n]*->>?[ \\t]*\\2\\b)(?![\\s\\S]*\\n[^#\\n]*->>?[ \\t]*\\2\\b)(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)z0[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?qnorm[ \\t]*[(]\\s*\\2\\s*[)])\\s*[)]|(?:(?:stats::)?qnorm[ \\t]*[(]\\s*\\2\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a[ \\t]*(?:<-|=)[ \\t]*(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)]))\\s*/\\s*[(]\\s*(?:6\\s*\\*\\s*(?:[(]\\s*(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3)))\\s*[)]|(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3))))|(?:[(]\\s*(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3)))\\s*[)]|(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3))))\\s*\\*\\s*6)\\s*[)]|(?:[(]\\s*(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)]))\\s*/\\s*6)\\s*[)]|(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*3\\s*[)]))\\s*/\\s*6))\\s*/\\s*(?:[(]\\s*(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3)))\\s*[)]|(?:(?:(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:\\^|\\*\\*)\\s*(?:[(]\\s*(?:3\\s*/\\s*2|1\\.5)\\s*[)]|1\\.5)|sqrt[ \\t]*[(]\\s*(?:[(]\\s*(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)])\\s*[)]|(?:sum[ \\t]*[(]\\s*d\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]))\\s*(?:(?:\\^|\\*\\*)\\s*3\\s*[)]|[)]\\s*(?:\\^|\\*\\*)\\s*3)))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work! You got z0 = 0.1373 and a = 0.1122 directly from boot and the leave-one-out gaps d.", "no": "Check both formulas carefully: z0 passes the share of boot values less than theta_hat into qnorm(), and a wraps the full denominator (6 times sum(d^2)^(3/2)) in parentheses."}
::hint For z0, count the share of boot values less than theta_hat using mean(), then wrap that share in qnorm().
::hint For a, divide sum(d^3) by parentheses around 6 times sum(d^2)^(3/2) so R multiplies before dividing.
::solution
```r
# Compute bias correction z0 and acceleration a from boot and jack
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) boot[b] <- mean(sample(bills, 15, replace = TRUE))
theta_hat <- mean(bills)
jack <- numeric(15)
for (i in 1:15) jack[i] <- mean(bills[-i])
d <- mean(jack) - jack
z0 <- qnorm(mean(boot < theta_hat))
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
c(z0 = round(z0, 4), a = round(a, 4))
```

=== step === concept
## Control Check: Symmetric Sourdough Loaf Weights

Now check what BCa does when skewness disappears. Samira also weighed 12 sourdough loaves (in grams) scattered evenly around `900g`.

Notice one clean shortcut for the mean: dropping each loaf in turn equals `(sum(loaves) - loaves) / 11` (`12 - 1 = 11`). Because R subtracts every value in `loaves` at once, that single line matches the `for` loop and runs faster in simulations.

```r
# Control check: symmetric sourdough loaf weights (grams)
loaves <- c(880, 888, 892, 895, 898, 900, 900, 902, 905, 908, 912, 920)
set.seed(42)
boot_l <- numeric(5000)
for (b in 1:5000) boot_l[b] <- mean(sample(loaves, 12, replace = TRUE))
z0_l <- qnorm(mean(boot_l < mean(loaves)))
jack_l <- (sum(loaves) - loaves) / 11
d_l <- mean(jack_l) - jack_l
a_l <- sum(d_l^3) / (6 * sum(d_l^2)^(3/2))
z <- qnorm(c(0.025, 0.975))
alpha_l <- pnorm(z0_l + (z0_l + z) / (1 - a_l * (z0_l + z)))
round(c(z0 = z0_l, a = a_l, pct = quantile(boot_l, c(0.025, 0.975)), bca = quantile(boot_l, alpha_l)), 4)
#>            z0             a      pct.2.5%     pct.97.5% bca.2.589206%
#>        0.0075        0.0000      894.1667      905.8333      894.1667
#> bca.97.58661%
#>      905.9167
```

Here `z0 = 0.0075` and `a = 0.0000`. Percentile (`894.17g` to `905.83g`) and BCa (`894.17g` to `905.92g`) agree to within `0.09g`! BCa adds adjustment only when the data ask for it.

=== step === quiz
## When Do BCa and Percentile Agree?

Complete the sentence using the word bank.

::fill-blank {"gate":true, "prompt":"When bootstrap resamples are symmetric and unbiased, z0 and a both sit near ___, so the BCa interval collapses right back to the ___ interval.", "blanks":["zero","percentile"], "bank":["zero","percentile","one","wider","median","negative"], "ok":"Exactly right! With z0 and a near zero, the adjusted cutoffs stay right around 2.5% and 97.5%, matching the percentile interval.", "no":"Look back at Samira's symmetric sourdough loaves: z0 was 0.0075 and a was 0.0000, giving virtually the same interval as plain percentile."}
::hint Remember what pnorm(0 + (0 + z) / (1 - 0)) returns.
::hint Which interval uses the fixed 2.5% and 97.5% cutoffs?

=== step === concept
## Simulation Setup: One Skewed Repair-Bill Draw

One sample shows the two intervals differ; simulation tests their 95% promise. Below, `rexp(20, rate = 1 / 500)` draws `20` right-skewed bills from an exponential distribution with true mean `$500`.

`matrix(sample(x, 500 * 20, replace = TRUE), nrow = 500)` packs `500` resamples of `20` bills into rows, and `rowMeans()` computes one mean per row. Clamping `p_below` between `1 / 501` and `500 / 501` prevents `qnorm(0) = -Inf` and `qnorm(1) = Inf` with `500` resamples.

```r
# Preview one simulated sample of 20 exponential bills (true mean $500)
set.seed(2026)
x <- rexp(20, rate = 1 / 500)
bt <- rowMeans(matrix(sample(x, 500 * 20, replace = TRUE), nrow = 500))
p_below <- min(max(mean(bt < mean(x)), 1 / 501), 500 / 501)
z0 <- qnorm(p_below)
jack <- (sum(x) - x) / 19
d <- mean(x) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
round(c(x_mean = mean(x), jack_mean = mean(jack), p_below = p_below, z0 = z0, a = a), 4)
#>    x_mean jack_mean   p_below        z0         a
#>  823.8448  823.8448    0.5520    0.1307    0.0562
```

Notice `jack_mean` equals `x_mean` (`$823.84`) exactly: for the sample mean, every bill appears in 19 of the 20 leave-one-out averages, so `mean(jack) == mean(x)` lets the next slide's simulation loop write `mean(x)` directly.

Just like Samira's bills, `p_below = 0.5520` (`55.2%` of resamples below `$823.84`) gives positive `z0 = 0.1307` and `a = 0.0562`, confirming the right-skewed shape.

=== step === concept
## Simulation: 600 Reps on Skewed Repair Bills

Now repeat that exact draw `600` times. Inside each rep, `names = FALSE` drops percentage labels, `&&` checks both ends of an interval together, `500 > cp[2]` flags a high-side miss (true mean `$500` above the upper cutoff), and `colMeans(hits)` averages the `600` rows into hit and miss fractions.

```r
# Compare percentile vs BCa 95% CI coverage on Exp(mean = 500), n = 20
set.seed(2026)
z <- qnorm(c(0.025, 0.975)); hits <- matrix(FALSE, nrow = 600, ncol = 4)
for (r in 1:600) {
  x <- rexp(20, rate = 1 / 500)
  bt <- rowMeans(matrix(sample(x, 500 * 20, replace = TRUE), nrow = 500))
  cp <- quantile(bt, c(0.025, 0.975), names = FALSE)
  p_below <- min(max(mean(bt < mean(x)), 1 / 501), 500 / 501)
  z0 <- qnorm(p_below)
  d <- mean(x) - (sum(x) - x) / 19
  a <- sum(d^3) / (6 * sum(d^2)^(3/2))
  cb <- quantile(bt, pnorm(z0 + (z0 + z) / (1 - a * (z0 + z))), names = FALSE)
  hits[r, ] <- c(cp[1] <= 500 && 500 <= cp[2], cb[1] <= 500 && 500 <= cb[2], 500 > cp[2], 500 > cb[2])
}
round(100 * colMeans(hits), 1)
#> [1] 88.3 89.2  9.5  7.3
```

The four percentages printed are percentile coverage (`88.3%`), BCa coverage (`89.2%`), percentile high-side misses (`9.5%`), and BCa high-side misses (`7.3%`). BCa cuts high-side misses by `2.2` points here.

=== step === widget
## High-Side Miss Rates Across Sample Sizes

Running that exact same 600-rep simulation at `n = 10, 20, 40, 80` shows how both intervals behave as `n` grows. A balanced 95% interval should miss above the upper bound only `2.5%` of the time.

Switch between the bar and point views below to compare each Pct and BCa pair against the `2.5%` high-side target as `n` grows from `10` to `80`.

::widget chart-plotter {"data":[{"x":"Pct 10","y":11.3},{"x":"BCa 10","y":8.0},{"x":"Pct 20","y":9.5},{"x":"BCa 20","y":7.3},{"x":"Pct 40","y":6.8},{"x":"BCa 40","y":4.3},{"x":"Pct 80","y":5.7},{"x":"BCa 80","y":4.3}],"geoms":["bar","point"],"x":"method_n","y":"hi_miss_pct","code":{"bar":"ggplot(df, aes(factor(method_n, levels = c(\"Pct 10\", \"BCa 10\", \"Pct 20\", \"BCa 20\", \"Pct 40\", \"BCa 40\", \"Pct 80\", \"BCa 80\")), hi_miss_pct)) +\n  geom_col() +\n  labs(x = \"Method and n\", y = \"High-side miss (%)\")","point":"ggplot(df, aes(factor(method_n, levels = c(\"Pct 10\", \"BCa 10\", \"Pct 20\", \"BCa 20\", \"Pct 40\", \"BCa 40\", \"Pct 80\", \"BCa 80\")), hi_miss_pct)) +\n  geom_point(size = 3) +\n  labs(x = \"Method and n\", y = \"High-side miss (%)\")"}}

BCa lowers the high-side miss rate at every sample size: `11.3%` to `8.0%` at `n = 10`, `9.5%` to `7.3%` at `n = 20`, `6.8%` to `4.3%` at `n = 40`, and `5.7%` to `4.3%` at `n = 80`.

Total coverage improved at each step too: `86.7%` to `88.8%` (`n = 10`), `88.3%` to `89.2%` (`n = 20`), `91.7%` to `93.2%` (`n = 40`), and `93.3%` to `93.8%` (`n = 80`).

At `n = 20`, low-side misses rise slightly (`2.2%` to `3.5%`), so cutting high-side misses by `2.2` points (`9.5%` to `7.3%`) lifts total coverage by `0.9` points (`88.3%` to `89.2%`).

That brings the high tail closer to `2.5%` and narrows the gap between the two tails from `7.3` points down to `3.8` points, even though the low tail slightly overshoots `2.5%`.

=== step === tryit
## Compute the Adjusted BCa Cutoffs Yourself

Back on Samira's 15 oven repair bills, fill in the two blanks to compute the shifted quantile probabilities `alpha` (with `pnorm()`) and the final BCa interval `bca` (with `quantile()` on `boot`).

```r
# Compute adjusted BCa cutoffs alpha and interval bca from boot
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) boot[b] <- mean(sample(bills, 15, replace = TRUE))
z0 <- qnorm(mean(boot < mean(bills)))
jack <- (sum(bills) - bills) / 14
d <- mean(jack) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
z <- qnorm(c(0.025, 0.975))
alpha <- ____
bca <- ____
round(bca, 2)
```

::check {"regex": "^(?=[\\s\\S]*\\balpha\\b)(?=[\\s\\S]*\\bbca\\b)(?![\\s\\S]*(?:#>|____|(?:^|\\n)(?:[ \\t]*> |[^#\\n]*->>?[ \\t]*(?:alpha|bca|z0|a|z|boot|bills)\\b)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(alpha|bca|z0|a|z|boot|bills)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:bca[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\balpha\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*alpha[ \\t]*(?:<-|=)(?![=])|alpha[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bz0\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z0[ \\t]*(?:<-|=)(?![=])|alpha[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\ba\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a[ \\t]*(?:<-|=)(?![=])|alpha[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bz\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*z[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*alpha[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?pnorm[ \\t]*[(]\\s*(?:z0\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)])\\s*[)]|(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)]))|(?:[(]\\s*(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)])\\s*[)]|(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)]))\\s*\\+\\s*z0)\\s*[)])\\s*[)]|(?:(?:stats::)?pnorm[ \\t]*[(]\\s*(?:z0\\s*\\+\\s*(?:[(]\\s*(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)])\\s*[)]|(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)]))|(?:[(]\\s*(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)])\\s*[)]|(?:[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*/\\s*[(]\\s*1\\s*-\\s*(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]|[(]\\s*(?:z0\\s*\\+\\s*z|z\\s*\\+\\s*z0)\\s*[)]\\s*\\*\\s*a)))\\s*[)]))\\s*\\+\\s*z0)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*bca[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?quantile[ \\t]*[(]\\s*boot\\s*,\\s*(?:probs\\s*=\\s*)?alpha(?:\\s*,\\s*(?:(?:names|na\\.rm)\\s*=\\s*(?:TRUE|FALSE|T|F)|type\\s*=\\s*7L?)){0,3}\\s*[)][ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(]\\s*boot\\s*,\\s*(?:probs\\s*=\\s*)?alpha(?:\\s*,\\s*(?:(?:names|na\\.rm)\\s*=\\s*(?:TRUE|FALSE|T|F)|type\\s*=\\s*7L?)){0,3}\\s*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?quantile[ \\t]*[(]\\s*boot\\s*,\\s*(?:probs\\s*=\\s*)?alpha(?:\\s*,\\s*(?:(?:names|na\\.rm)\\s*=\\s*(?:TRUE|FALSE|T|F)|type\\s*=\\s*7L?)){0,3}\\s*[)][ \\t]*[)]|(?:stats::)?quantile[ \\t]*[(]\\s*boot\\s*,\\s*(?:probs\\s*=\\s*)?alpha(?:\\s*,\\s*(?:(?:names|na\\.rm)\\s*=\\s*(?:TRUE|FALSE|T|F)|type\\s*=\\s*7L?)){0,3}\\s*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Exact match! Your BCa interval runs from $309.67 to $1,175.13 using the adjusted cutoffs.", "no": "Check the parentheses inside pnorm(): wrap both (z0 + z) and (1 - a times (z0 + z)), then pass boot and alpha to quantile()."}
::hint Start with pnorm(z0 + (z0 + z) / (1 - a times (z0 + z))) to compute alpha.
::hint Once alpha is computed, pass boot and alpha (in that order) to quantile().
::solution
```r
# Compute adjusted BCa cutoffs alpha and interval bca from boot
bills <- c(140, 165, 180, 195, 210, 225, 240, 260, 285, 310, 380, 520, 740, 1380, 2970)
set.seed(42)
boot <- numeric(5000)
for (b in 1:5000) boot[b] <- mean(sample(bills, 15, replace = TRUE))
z0 <- qnorm(mean(boot < mean(bills)))
jack <- (sum(bills) - bills) / 14
d <- mean(jack) - jack
a <- sum(d^3) / (6 * sum(d^2)^(3/2))
z <- qnorm(c(0.025, 0.975))
alpha <- pnorm(z0 + (z0 + z) / (1 - a * (z0 + z)))
bca <- quantile(boot, alpha)
round(bca, 2)
```

=== step === concept
## Where Neither Interval Rescues You: Tiny n and max()

BCa shifts quantile probabilities, yet it can only pick values that actually appeared inside `boot`. That creates two hard limits you should know before trusting any bootstrap interval.

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/max-ceiling-trap.webp" alt="Three ascending stacks of kraft tan oven gaskets and one taller ochre heating coil resting on a charcoal shelf flush against a solid charcoal ceiling bar, with a dashed emerald line and diamond floating above a clear air gap" data-caption="Resampling traps every draw beneath the solid bar at the tallest observed ochre coil, leaving the true dashed emerald ceiling unreachable." class="lesson-intuition-img">

First, on tiny skewed samples (such as `n = 5`, where testing `Strongly skewed` in the coverage widget drops percentile to roughly `80%`), the sample itself rarely contains the right tail. BCa still falls far short of `95%` because it cannot invent extreme values that never showed up.

Second, for boundary statistics like `max()`, resampling with replacement can never exceed the largest value already in your sample.

```r
# Show why neither interval captures a true upper bound for max()
set.seed(7)
max_x <- runif(20, 0, 100)
max_boot <- numeric(2000)
for (b in 1:2000) max_boot[b] <- max(sample(max_x, 20, replace = TRUE))
round(c(obs_max = max(max_x), boot_max = max(max_boot), pct_hi = quantile(max_boot, 0.975, names = FALSE)), 2)
#>  obs_max boot_max   pct_hi
#>    98.89    98.89    98.89
round(c(share_below = mean(max_boot < max(max_x)), share_equal = mean(max_boot == max(max_x))), 3)
#> share_below share_equal
#>       0.345       0.655
```

Here `runif(20, 0, 100)` draws 20 random numbers uniformly between `0` and `100`, so the true ceiling is `100`. The observed max (`obs_max`), largest resample max (`boot_max`), and `97.5%` cutoff (`pct_hi`) all equal `98.89`.

Below that line, `share_below = 0.345` means `34.5%` of resamples fall below `98.89`, `share_equal = 0.655` means `65.5%` tie right at `98.89`, and `0%` exceed it. Because no resample can pass `98.89`, neither percentile nor BCa can ever cover the true ceiling `100` (`0%` coverage).

=== step === quiz
## Match Each Situation to What Happens

Match each data situation on the left with the outcome you should expect on the right.

::match {"gate":true, "prompt":"Match each situation to its bootstrap interval behavior:", "pairs":[["Symmetric sample, mean","BCa and percentile nearly match"],["Right-skewed bills, moderate n","BCa shifts cutoffs right and cuts high misses"],["Sample maximum (boundary stat)","Both miss because resamples never pass observed max"],["Tiny skewed sample (n = 5)","Both undercover because the tail rarely appears"]],"ok":"Every pair matches! BCa shines when skewness exists and n is large enough to show the tail, matches percentile on symmetric data, and still respects resample limits.", "no":"Focus on what resampling can see: if the data are symmetric, z0 and a vanish; if a value cannot appear in boot, neither method can reach it."}
::hint Ask whether resamples can ever contain values larger than the observed sample maximum.
::hint On symmetric data, z0 and a both sit near zero.

=== step === concept
## Percentile vs. BCa at a Glance

Now that you have built and tested both intervals in base R, here is how they compare side by side.

| Feature | Percentile bootstrap CI | BCa bootstrap CI |
|---|---|---|
| Quantile probabilities | Fixed at `2.5%` and `97.5%` | Shifted by `z0` and `a` via `pnorm()` |
| Extra work required | None beyond `boot` | `z0` from `boot`, `a` from leave-one-out `jack` |
| Symmetric, unbiased data | Balanced near 95% | Nearly identical to percentile |
| Right-skewed data (moderate `n`) | Cuts right tail short; high misses pile up | Shifts right; trims high-side miss rate |
| Tiny `n` or `max()` | Undercovers or misses ceiling | Still undercovers or misses ceiling |

In Lesson 6, you will take the leave-one-out idea you used for `a` and turn it into a full tool for jackknife standard errors and spotting single observations that dominate an estimate.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Efron, B. (1987). [Better Bootstrap Confidence Intervals](https://doi.org/10.1080/01621459.1987.10478410). *Journal of the American Statistical Association*, 82(397), 171-185.
- Efron, B., and Tibshirani, R. J. (1993). [An Introduction to the Bootstrap](https://doi.org/10.1201/9780429246593). Chapman & Hall/CRC.
- Hesterberg, T. C. (2015). [What Teachers Should Know about the Bootstrap](https://doi.org/10.1080/00031305.2015.1089789). *The American Statistician*, 69(4), 371-386.
- R Core Team. [Sample Quantiles documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html) and [Normal Distribution documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html).

=== step === complete
## Lesson Complete

You computed both the plain percentile interval and the BCa interval from the exact same bootstrap resamples using bias correction `z0`, leave-one-out acceleration `a`, and shifted `pnorm()` cutoffs. You also verified that BCa matches percentile on symmetric data, trims high-side misses on skewed samples, and still cannot rescue tiny `n` or boundary statistics like `max()`.
