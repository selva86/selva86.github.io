---
title: "Estimation and the Bootstrap Lesson 5: Percentile vs. BCa Bootstrap Intervals"
post_type: "LESSON"
curriculum_id: "4.20.5"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "5"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Estimating-Error-by-Leaving-One-Out.html"
course_prev: "How-Much-Information-a-Sample-Carries.html"
catalog_blurb: "See a percentile interval and a BCa interval diverge, and which one to trust."
description: "See why plain percentile bootstrap intervals miss their 95% target on biased or skewed estimates, compute z0 and acceleration a in R, and build BCa intervals."
keywords: "BCa bootstrap interval, percentile bootstrap, bias correction z0, acceleration a, bootstrap coverage R, confidence interval skewness"
---

=== step === cover
## Percentile vs. BCa Bootstrap Intervals

<img src="www/lesson-scenes/Two-Bootstrap-Intervals-and-When-They-Differ.svg" alt="Flat vector illustration of an analog stopwatch, an espresso portafilter, and a ceramic espresso cup" class="lesson-scene-img">

A neighborhood cafe is dialing in a new espresso grinder. The barista wants shot-to-shot spread (standard deviation, **SD**) under **4.0 seconds**.

She pulls 12 shots and builds two 95% bootstrap intervals from the exact same resamples. One clears 4.0 seconds; the other crosses it.

- Spot why a plain percentile interval under-covers skewed or biased estimates.
- Compute both **bias-corrected and accelerated (BCa)** knobs in R and shift the cutoffs.
- Compare percentile and BCa coverage across repeated simulations.

=== step === concept
## Meet the 12 Espresso Shots

An average brew time of 28 seconds still ruins drinks if shots swing wildly. Consistency depends on the **sample SD**, measured in seconds.

Run the block below to record the 12 pull times and compute their mean and SD.

```r
# Record 12 espresso shot times (seconds) and compute their mean and SD
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
round(c(mean_s = mean(shots), sd_s = sd(shots)), 2)
#> mean_s   sd_s 
#>  28.25   3.02 
```

The mean pull time is **28.25 s**, and the sample SD is **3.02 s**, below the 4.0-second limit. Still, 12 shots is small, and one 34-second pull sits on the right edge.

=== step === widget
## Why Resampling Shrinks the Spread

Bootstrap resampling picks 12 shots **with replacement**. Click **Draw again** below to watch which shots repeat and which ones drop out.

::widget bootstrap-sample {"n":12,"seed":5,"tail":"Repeated shots pull a resample tight, while dropped edge shots shrink its spread."}

OOB (out-of-bag) marks shots dropped from that draw, and rows 1 to 12 represent our 12 espresso shots (#1 = 24 s through #12 = 34 s).

This first draw drops both edge shots (#1 and #12), pulling the resampled SD down to **2.29 s** from **3.02 s**.

=== step === quiz
## Predict Where Most Resampled SDs Land

Before running 5,000 resamples from `shots`, predict the share whose SD falls below the original 3.02 seconds.

::predict {"correct":3, "gate":true, "code":"mean(boot_sd < sd(shots))  # boot_sd defined next", "ok":"Right! Duplicates and dropped edge shots pull most resampled SDs below 3.02 s, so well over half land lower.", "no":"Think about what duplicates do to spread: repeated values lie zero seconds apart, which drags most resampled SDs downward."}
- Near 0.35 (most resamples spread wider than 3.02 s)
- Near 0.50 (half fall below, half rise above 3.02 s)
- Near 0.62 (more than half fall below 3.02 s)
::hint Sampling with replacement repeats some shots and drops extremes like 24 s and 34 s.
::hint A centered bootstrap distribution puts 0.50 below the original estimate; repeated values push this share higher.

=== step === concept
## When the Percentile Interval Misleads

Now run **B = 5,000** resamples in R to inspect `boot_sd` alongside the plain 95% **percentile bootstrap interval**. Inside `mean()`, `boot_sd < obs_sd` returns `TRUE`/`FALSE` values (treated as `1`/`0`), giving the fraction of `TRUE`s.

```r
# Resample 12 shots 5,000 times and compute the plain 95% percentile interval
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
obs_sd <- sd(shots)
set.seed(42)
boot_sd <- replicate(5000, sd(sample(shots, length(shots), replace = TRUE)))
round(c(obs_sd = obs_sd, boot_mean = mean(boot_sd), boot_median = median(boot_sd)), 3)
#>      obs_sd   boot_mean boot_median 
#>       3.019       2.839       2.860 
round(mean(boot_sd < obs_sd), 4)
#> [1] 0.6162
round(quantile(boot_sd, c(0.025, 0.975), names = FALSE), 2)
#> [1] 1.78 3.77
```

Look at two warning signs:

- **Bias:** Both the mean (`2.839` s) and median (`2.860` s) sit below `3.019` s, leaving **61.6%** of resamples under `obs_sd`.
- **Skew:** Reading `[0.025, 0.975]` directly cuts off at `[1.78, 3.77]` s, putting `3.02` s far right of center.

The **BCa** (bias-corrected and accelerated) interval fixes both flaws by shifting *which* percentile cutoffs you read from those exact same resamples.

=== step === concept
## Knob 1: Bias Correction (z0)

When 61.6% of resamples fall below `obs_sd` instead of 50%, the bootstrap distribution is centered too low.

BCa measures that gap on the standard normal scale with **bias correction (`z0`)**. It passes the below-estimate share `p_below` straight into `qnorm()`.

```r
# Compute bias correction z0 from the share of resamples below obs_sd
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
obs_sd <- sd(shots)
set.seed(42)
boot_sd <- replicate(5000, sd(sample(shots, length(shots), replace = TRUE)))
p_below <- mean(boot_sd < obs_sd)
z0 <- qnorm(p_below)
round(c(p_below = p_below, z0 = z0), 4)
#> p_below      z0 
#>  0.6162  0.2955 
```

Here `z0 = 0.2955 > 0` confirms that bootstrap SDs lean low, so BCa will nudge cutoffs upward.

The sign of `z0` tells you which way the bootstrap distribution leans:

- `p_below = 0.50` gives `z0 = 0` (centered, no bias shift).
- `p_below > 0.50` gives `z0 > 0` (resamples run low, shift cutoffs up).
- `p_below < 0.50` gives `z0 < 0` (resamples run high, shift cutoffs down).

=== step === concept
## Knob 2: Acceleration (a)

Fixing the center is only half the repair. Dropping edge shot **#12 (34 s)** shrinks the SD sharply, while dropping middle shot **#7 (28 s)** barely moves it.

BCa measures that uneven pull with **acceleration (`a`)**: `sapply(seq_along(shots), function(i) ...)` runs the drop-one SD (`shots[-i]`) for each position `i = 1` to `12`.

```r
# Compute leave-one-out SD shifts and acceleration a
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
loo_sd <- sapply(seq_along(shots), function(i) sd(shots[-i]))
round(loo_sd, 2)
#>  [1] 2.84 2.98 3.08 3.08 3.14 3.14 3.17 3.16 3.11 3.03 2.91 2.53
diff_loo <- mean(loo_sd) - loo_sd
round(c(mean_loo = mean(loo_sd), d12 = diff_loo[12], c12 = diff_loo[12]^3), 3)
#> mean_loo      d12      c12 
#>    3.014    0.480    0.111 
round(c(d7 = diff_loo[7], c7 = diff_loo[7]^3), 3)
#>     d7     c7 
#> -0.151 -0.003 
a <- sum(diff_loo^3) / (6 * sum(diff_loo^2)^1.5)
round(a, 4)
#> [1] 0.0794
```

Subtracting from `mean(loo_sd) = 3.014` turns a drop from losing a high-pull edge (`#12`) into a positive shift (**+0.480** vs **-0.151** for middle shot `#7`). Cubing keeps that sign while amplifying uneven tail pulls (**+0.111** vs **-0.003**) to measure skewness.

Dividing by `6 * sum(diff_loo^2)^1.5` cancels units (seconds) and applies the BCa constant `1/6`. That yields **`a = 0.0794`**, which stretches the upper cutoff further right.

=== step === quiz
## Check Both BCa Knobs

Match each knob to the calculation that produces it.

::fill-blank {"gate":true, "prompt":"In BCa, ___ comes from the share of resamples below the original estimate, while ___ comes from leave-one-out shifts.", "blanks":["bias correction (z0)","acceleration (a)"], "bank":["bias correction (z0)","acceleration (a)","percentile width","resample count (B)"], "ok":"Exactly right. z0 converts the below-estimate share via qnorm(), and a summarizes the cubed leave-one-out shifts.", "no":"Look back at the two inputs: qnorm(mean(boot_sd < obs_sd)) versus shots[-i]."}
::hint One knob checks how often resamples land below obs_sd.
::hint The other knob drops one observation at a time to measure uneven pull.

=== step === concept
## Shift the Quantile Cutoffs

A plain 95% percentile interval always reads `0.025` and `0.975`, whose normal z-scores are `z_alpha = qnorm(c(0.025, 0.975))` (`-1.96` and `+1.96`).

BCa shifts `z_alpha` by `z0` once for resample bias, divides by `1 - a * (z0 + z_alpha)` for skewness, and adds `z0` a second time to place the final cutoff:

```r
# Shift both 95% normal cutoffs using z0 and a (before pnorm)
z0 <- 0.2955
a <- 0.0794
z_alpha <- qnorm(c(0.025, 0.975))
denom <- 1 - a * (z0 + z_alpha)
z_adj <- z0 + (z0 + z_alpha) / denom
out <- rbind(z_alpha = z_alpha, denom = denom, z_adj = z_adj, shift = z_adj - z_alpha)
colnames(out) <- c("z_low", "z_high")
round(out, 3)
#>          z_low z_high
#> z_alpha -1.960  1.960
#> denom    1.132  0.821
#> z_adj   -1.175  3.043
#> shift    0.785  1.083
```

- `z_low` rises **+0.785** (`-1.960` to **`-1.175`**) because its denominator **`1.132`** shrinks the step.
- `z_high` rises **+1.083** (`+1.960` to **`+3.043`**) because its denominator **`0.821`** stretches the step.
- Then `adj_p <- pnorm(z0 + (z0 + z_alpha) / (1 - a * (z0 + z_alpha)))` turns both z-scores back into percentile cutoffs.

=== step === quiz
## Estimate the Shifted Lower Cutoff

The plain percentile interval reads its lower bound at the **2.5%** mark (`z = -1.96`). Where does `z_low_adj = -1.175` place the BCa lower cutoff?

::slider-guess {"gate":true, "min":0, "max":25, "step":0.5, "start":2.5, "answer":12.0, "tol":2.0, "label":"Shifted lower percentile (%)", "unit":"%", "ok":"Spot on! pnorm(-1.175) is 0.120, so BCa reads its lower bound at the 12.0% mark instead of 2.5%.", "no":"Remember standard normal marks: z = -1.96 is 2.5%, z = -1.0 is about 16%, and z = 0 is 50%."}
::hint Moving z from -1.96 up to -1.175 shifts the lower percentile sharply upward from 2.5%.
::hint A standard normal score of -1.0 leaves roughly 16% below it, so -1.175 sits just below 16%.

=== step === concept
## Percentile vs. BCa on the Same Resamples

Now apply `pnorm()` to both ends and look up the shifted quantiles in `boot_sd`. No extra resampling is needed.

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/percentile-vs-bca.svg" alt="Histogram of 5,000 resampled espresso shot standard deviations comparing the 95% percentile interval (1.78 to 3.77 seconds) and the 95% BCa interval (2.22 to 4.14 seconds) against the 4.0-second target limit" class="lesson-diagram">

```r
# Build both 95% intervals from the exact same 5,000 resamples
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
obs_sd <- sd(shots)
set.seed(42)
boot_sd <- replicate(5000, sd(sample(shots, length(shots), replace = TRUE)))
z0 <- qnorm(mean(boot_sd < obs_sd))
loo_sd <- sapply(seq_along(shots), function(i) sd(shots[-i]))
diff_loo <- mean(loo_sd) - loo_sd
a <- sum(diff_loo^3) / (6 * sum(diff_loo^2)^1.5)
z_alpha <- qnorm(c(0.025, 0.975))
adj_p <- pnorm(z0 + (z0 + z_alpha) / (1 - a * (z0 + z_alpha)))
round(adj_p, 4)
#> [1] 0.1201 0.9988
round(quantile(boot_sd, c(0.025, 0.975), names = FALSE), 2)
#> [1] 1.78 3.77
round(quantile(boot_sd, adj_p, names = FALSE), 2)
#> [1] 2.22 4.14
sum(boot_sd >= quantile(boot_sd, adj_p[2], names = FALSE))
#> [1] 6
```

The cafe decision flips. Percentile stops at **3.77 s** and clears the 4.0-second limit, whereas BCa reaches **4.14 s** and says the grinder may still exceed spec.

In the final line, `sum(...)` counts the `TRUE` resamples at or above the upper cutoff: only **6 of 5,000** draws sit past `0.9988`. Use several thousand resamples so far-tail cutoffs stay steady.

=== step === concept
## When Percentile and BCa Barely Differ

BCa does not always move an interval dramatically. Run the exact same recipe for the **mean** of those 12 espresso shots instead of their SD.

```r
# Compare percentile and BCa for the mean of the same 12 espresso shots
shots <- c(24, 25, 26, 26, 27, 27, 28, 29, 30, 31, 32, 34)
obs_mean <- mean(shots)
set.seed(42)
boot_mean <- replicate(5000, mean(sample(shots, length(shots), replace = TRUE)))
z0 <- qnorm(mean(boot_mean < obs_mean))
loo_m <- sapply(seq_along(shots), function(i) mean(shots[-i]))
d <- mean(loo_m) - loo_m
a <- sum(d^3) / (6 * sum(d^2)^1.5)
z_alpha <- qnorm(c(0.025, 0.975))
adj_p <- pnorm(z0 + (z0 + z_alpha) / (1 - a * (z0 + z_alpha)))
round(c(z0 = z0, a = a, p_lo = adj_p[1], p_hi = adj_p[2]), 3)
#>     z0      a   p_lo   p_hi 
#> -0.012  0.022  0.029  0.978 
round(quantile(boot_mean, c(0.025, 0.975), names = FALSE), 2)
#> [1] 26.67 29.92
round(quantile(boot_mean, adj_p, names = FALSE), 2)
#> [1] 26.75 30.00
```

Both knobs sit near zero (`z0 = -0.012`, `a = 0.022`), so the cutoffs stay near `[0.029, 0.978]` and both intervals match within **0.08 s**. When the bootstrap distribution is centered and symmetric, percentile and BCa agree.

=== step === quiz
## Match Each BCa Piece to Its Role

Pair each quantity on the left with what it tells you.

::match {"gate":true, "prompt":"Match each BCa term to its meaning.", "pairs":[["z0 near 0","Resamples split roughly 50/50 around the estimate"],["z0 positive","Over half of resamples fall below the estimate"],["a positive","Upper cutoff stretches out more on the z-score scale"],["Large B (e.g. 5000)","Keeps extreme shifted cutoffs like 0.999 stable"]], "ok":"All four matched cleanly. Those signs and sample counts explain every shift BCa makes.", "no":"Check the direction of z0, the role of a in the denominator, and why 0.9988 needed 5,000 draws."}
::hint Recall that qnorm(0.50) equals 0, while qnorm(0.62) is positive.
::hint Dividing by 1 - a * (z0 + z_alpha) shrinks the denominator on the upper tail when a is positive.

=== step === concept
## Check One Simulated Sample
::prose-only checks one simulated normal draw in R before sweeping 2,000 samples beside the coverage chart on the next slide

One espresso batch proves the two intervals can disagree. To test which hits the **95% nominal target** more often, start with one fresh normal sample (`n = 12`, true SD = `3.0` s) and `B = 400` resamples so our full sweep stays fast in the page.

Below, `rep(colMeans(M), each = n)` aligns each column mean down column-major `M` so `colSums()` computes all 400 SDs at once, `min/max` keeps `p_lt` away from `0` and `1` for finite `qnorm()`, and `seq_len(n)` builds `1` to `n`.

```r
# Check whether percentile and BCa cover true SD = 3 on one n = 12 sample
set.seed(99)
n <- 12; B <- 400; z_a <- qnorm(c(0.025, 0.975))
x <- rnorm(n, mean = 28, sd = 3)
M <- matrix(sample(x, n * B, replace = TRUE), nrow = n)
boot <- sqrt(colSums((M - rep(colMeans(M), each = n))^2) / (n - 1))
p_lt <- min(max(mean(boot < sd(x)), 1 / (B + 1)), B / (B + 1))
z0 <- qnorm(p_lt)
loo <- sapply(seq_len(n), function(i) sd(x[-i]))
d <- mean(loo) - loo; a <- sum(d^3) / (6 * sum(d^2)^1.5)
adj <- pnorm(z0 + (z0 + z_a) / (1 - a * (z0 + z_a)))
cp <- quantile(boot, c(0.025, 0.975), names = FALSE)
cb <- quantile(boot, adj, names = FALSE)
c(pct = cp[1] <= 3 && 3 <= cp[2], bca = cb[1] <= 3 && 3 <= cb[2])
#>   pct   bca 
#> FALSE FALSE 
```

On that first unlucky `n = 12` draw, both intervals miss `3.0` s (`FALSE`). Next, repeat that exact check 500 times at four sample sizes.

=== step === concept
## Simulation Check: Which Interval Hits 95%?

Wrapping that single-sample check into `one_cov(n)` lets us test 500 fresh samples at `n = 12, 20, 30, 50` (2,000 samples total, true SD = `3.0` s).

<img src="www/lesson-diagrams/Two-Bootstrap-Intervals-and-When-They-Differ/coverage-by-n.svg" alt="Line chart of empirical 95% confidence interval coverage for sample standard deviation across sample sizes 12, 20, 30, and 50: BCa leads percentile at every size while both climb toward 95%" class="lesson-diagram">

```r
# Repeat 500 samples at n = 12, 20, 30, and 50 (same seed as the chart)
one_cov <- function(n, B = 400, z_a = qnorm(c(0.025, 0.975))) {
  x <- rnorm(n, mean = 28, sd = 3)
  M <- matrix(sample(x, n * B, replace = TRUE), nrow = n)
  boot <- sqrt(colSums((M - rep(colMeans(M), each = n))^2) / (n - 1))
  p_lt <- min(max(mean(boot < sd(x)), 1 / (B + 1)), B / (B + 1))
  z0 <- qnorm(p_lt)
  loo <- sapply(seq_len(n), function(i) sd(x[-i]))
  d <- mean(loo) - loo; a <- sum(d^3) / (6 * sum(d^2)^1.5)
  adj <- pnorm(z0 + (z0 + z_a) / (1 - a * (z0 + z_a)))
  cp <- quantile(boot, c(0.025, 0.975), names = FALSE)
  cb <- quantile(boot, adj, names = FALSE)
  c(pct = cp[1] <= 3 && 3 <= cp[2], bca = cb[1] <= 3 && 3 <= cb[2])
}
set.seed(99)
cov_tbl <- sapply(c(12, 20, 30, 50), function(n) rowMeans(replicate(500, one_cov(n))))
colnames(cov_tbl) <- c("n=12", "n=20", "n=30", "n=50")
round(100 * cov_tbl, 1)
#>     n=12 n=20 n=30 n=50
#> pct 82.2 85.0 88.0 92.0
#> bca 86.8 87.4 88.4 92.6
```

BCa beats percentile at every size, gaining **4.6 percentage points** at `n = 12` (`86.8%` vs `82.2%`). As `n` grows to 50, both approach 95% and the gap shrinks to 0.6 points.

Keep the honest limit in view: even BCa still hits only **86.8%** at `n = 12`, because 12 measurements carry thin tail information.

=== step === quiz
## Choose the Interval You Can Trust

A small lab wants its batch SD under **4.0 s**, and gets percentile `[1.8, 3.8]` versus BCa `[2.2, 4.1]` from 12 readings and 5,000 resamples. Which conclusion matches the evidence?

::quiz {"correct":2, "gate":true, "retry":true}
- Trust the percentile interval because it is narrower and stops below 4.0. ::no Narrower is worse here: the percentile interval under-covers skewed, downward-biased SDs on small samples.
- Trust the BCa interval, while remembering that even BCa still under-covers 95% at n = 12. ::ok Right. BCa corrects for bias and skewness so it tracks closer to 95%, though n = 12 still leaves noticeable under-coverage.
- Drop BCa because the shifted upper cutoff reaches past 0.99. ::no Far-tail cutoffs simply require large B (like 5,000 resamples); they are doing the job of correcting the short upper tail.
- Assume percentile and BCa always disagree strongly at n = 12, even for symmetric means. ::no When z0 and a sit near zero (as for symmetric means), percentile and BCa closely agree.
::hint Check both facts from the simulation: BCa beats percentile at n = 12, and neither actually reaches 95% yet.

=== step === tryit
## Build a BCa Interval Yourself

The cafe also tracks how long 10 pour-over brews take to cool before serving (`cool`, in minutes). The starter code already computes `boot_sd`, `obs_sd`, `a`, and `z_alpha`.

Finish the block by adding three lines:

- Store bias correction in `z0` using `qnorm()` and `mean(boot_sd < obs_sd)`.
- Store shifted cutoffs in `adj_p` using `pnorm()` with `z0`, `a`, and `z_alpha`.
- Compute the rounded 95% BCa interval with `quantile()` and `adj_p`.

```r
# Compute a 95% BCa interval for the SD of 10 brew cooldown times (minutes)
cool <- c(4.1, 4.3, 4.5, 4.6, 4.7, 4.9, 5.1, 5.3, 5.8, 6.9)
obs_sd <- sd(cool)
set.seed(11)
boot_sd <- replicate(4000, sd(sample(cool, length(cool), replace = TRUE)))
loo_sd <- sapply(seq_along(cool), function(i) sd(cool[-i]))
diff_loo <- mean(loo_sd) - loo_sd
a <- sum(diff_loo^3) / (6 * sum(diff_loo^2)^1.5)
z_alpha <- qnorm(c(0.025, 0.975))
# Add lines for z0, adj_p, and the rounded BCa interval below:
round(quantile(boot_sd, c(0.025, 0.975), names = FALSE), 2)
#> [1] 0.33 1.13
```

::check {"regex":"^(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*(?:mean[ \\t]*[(][ \\t]*(?:boot_sd[ \\t]*<=?[ \\t]*obs_sd|obs_sd[ \\t]*>=?[ \\t]*boot_sd)[ \\t]*[)]|sum[ \\t]*[(][ \\t]*(?:boot_sd[ \\t]*<=?[ \\t]*obs_sd|obs_sd[ \\t]*>=?[ \\t]*boot_sd)[ \\t]*[)][ \\t]*/[ \\t]*(?:length[ \\t]*[(][ \\t]*boot_sd[ \\t]*[)]|4000(?![0-9]))))(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*\\bz0[ \\t]*(?:<-|=)[ \\t]*qnorm[ \\t]*[(][ \\t]*(?!c[ \\t]*[(]|0\\.|1\\b))(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*\\bpnorm[ \\t]*[(])(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*1[ \\t]*-[ \\t]*(?:a[ \\t]*\\*[ \\t]*[(]?[ \\t]*(?:z0[ \\t]*\\+[ \\t]*z_alpha|z_alpha[ \\t]*\\+[ \\t]*z0|[A-Za-z.][A-Za-z0-9._]*)[ \\t]*[)]?|[(]?[ \\t]*(?:z0[ \\t]*\\+[ \\t]*z_alpha|z_alpha[ \\t]*\\+[ \\t]*z0|[A-Za-z.][A-Za-z0-9._]*)[ \\t]*[)]?[ \\t]*\\*[ \\t]*a))(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*(?:z0[ \\t]*\\+[ \\t]*[^\\n#]*/|/[ \\t]*[^\\n#]*\\+[ \\t]*z0))(?=[\\s\\S]*(?:^|\\n)[ \\t]*[^\\n#]*quantile[ \\t]*[(](?:[ \\t]*(?:x[ \\t]*=[ \\t]*)?boot_sd[ \\t]*,[ \\t]*(?:probs[ \\t]*=[ \\t]*)?(?:adj_p|pnorm[ \\t]*[(])|[ \\t]*probs[ \\t]*=[ \\t]*(?:adj_p|pnorm[ \\t]*[(])[ \\t]*,[ \\t]*x[ \\t]*=[ \\t]*boot_sd))", "gate":true, "ok":"Nice work! BCa shifts the 95% cooldown SD interval from [0.33, 1.13] min up to [0.45, 1.29] min.", "no":"Make sure your code assigns z0 using qnorm() on the mean share of resamples below obs_sd, computes adj_p via pnorm(z0 + (z0 + z_alpha) / (1 - a * (z0 + z_alpha))), and passes adj_p into quantile(boot_sd, adj_p)."}
::hint Start with `z0 <- qnorm(mean(boot_sd < obs_sd))`.
::hint Subtract `a * (z0 + z_alpha)` from `1` in the denominator before calling `pnorm()`, and pass `names = FALSE` to `quantile()` for a clean printout.
::solution
```r
# Compute a 95% BCa interval for the SD of 10 brew cooldown times (minutes)
cool <- c(4.1, 4.3, 4.5, 4.6, 4.7, 4.9, 5.1, 5.3, 5.8, 6.9)
obs_sd <- sd(cool)
set.seed(11)
boot_sd <- replicate(4000, sd(sample(cool, length(cool), replace = TRUE)))
loo_sd <- sapply(seq_along(cool), function(i) sd(cool[-i]))
diff_loo <- mean(loo_sd) - loo_sd
a <- sum(diff_loo^3) / (6 * sum(diff_loo^2)^1.5)
z_alpha <- qnorm(c(0.025, 0.975))
z0 <- qnorm(mean(boot_sd < obs_sd))
adj_p <- pnorm(z0 + (z0 + z_alpha) / (1 - a * (z0 + z_alpha)))
round(quantile(boot_sd, adj_p, names = FALSE), 2)
#> [1] 0.45 1.29
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- Efron, B. (1987). [Better Bootstrap Confidence Intervals](https://doi.org/10.1080/01621459.1987.10478410). *Journal of the American Statistical Association*, 82(397), 171-185.
- DiCiccio, T. J., & Efron, B. (1996). [Bootstrap Confidence Intervals](https://doi.org/10.1214/ss/1032280214). *Statistical Science*, 11(3), 189-228.
- R `boot` package documentation: [boot.ci() reference manual](https://stat.ethz.ch/R-manual/R-devel/Rpackage/boot/html/boot.ci.html).
- CRAN package page: [boot package for bootstrap functions](https://cran.r-project.org/package=boot).

=== step === complete
## You Can Compare and Build BCa Intervals

You saw how a plain percentile interval cuts straight through a biased, skewed bootstrap distribution and flips a decision on 12 espresso shots.

You built both BCa knobs (`z0` and `a`) in R, shifted the cutoffs from `[0.025, 0.975]` to `[0.120, 0.999]`, and checked coverage by simulation.
