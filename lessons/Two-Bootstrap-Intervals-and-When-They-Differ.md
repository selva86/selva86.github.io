---
title: "Estimation and the Bootstrap Lesson 5: Percentile vs. BCa Bootstrap Intervals"
catalog_blurb: "See a percentile interval and a BCa interval diverge, and which one to trust."
description: "Build a percentile bootstrap interval and a bias-corrected BCa interval from the same resamples, then check how often each one really covers the truth."
keywords: "bootstrap confidence interval, BCa, bias correction, acceleration, jackknife, percentile interval, coverage, R"
post_type: "LESSON"
curriculum_id: "4.20.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "5"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Estimating-Error-by-Leaving-One-Out.html"
course_prev: "How-Much-Information-a-Sample-Carries.html"
---

=== step === cover
## Percentile vs. BCa Bootstrap Intervals

You can take the exact same bootstrap distribution, cut it at two different places, and end up with two very different confidence intervals.

A small insurer has twelve claims filed this month, in dollars: 185, 205, 198, 220, 210, 192, 230, 178, 1850, 240, 202, 215. Eleven sit under $250. The twelfth, $1850, is nearly eight times the next largest claim.

The strip below stands for those twelve claims, one badge per claim, numbered in that order. Press "Draw again" and watch which claims get picked more than once, and which get left out, when R resamples all twelve with replacement.

::widget bootstrap-sample {"n": 12, "seed": 2026, "tail": "Claim 9 is the one at 1850 dollars. Whenever it lands twice or more in a draw, it pulls the mean of that resample well above the rest."}

Claim 9 is the badge to watch. Every draw catches it once, catches it several times, or misses it altogether, and that count drives where the resample mean lands.

=== step === concept
## Twelve claims, one mean, and the percentile bootstrap

Start with the twelve claims and their sample mean.

```r
# Twelve claims, in dollars, and their sample mean
claims <- c(185, 205, 198, 220, 210, 192, 230, 178, 1850, 240, 202, 215)
mean(claims)
#> [1] 343.75
```

The sample mean is $343.75. Even though most of the claims cluster under $250, the $1850 claim alone drags the average well above them.

That mean came from a single month of claims. Another month would bring twelve different claims and a different mean. To build an interval around $343.75 without assuming a formula, the bootstrap resamples the twelve claims directly.

```r
# Resample the 12 claims with replacement, recompute the mean, 2000 times
set.seed(2026)
boot_means <- replicate(2000, mean(sample(claims, 12, replace = TRUE)))
summary(boot_means)
#>    Min. 1st Qu.  Median    Mean 3rd Qu.    Max. 
#>   190.3   210.2   342.7   348.5   476.2   899.1 
```

`sample(claims, 12, replace = TRUE)` draws twelve claims with replacement, just like the widget above. `replicate(2000, ...)` repeats that draw and computes its mean 2000 times, storing all 2000 resampled means in `boot_means`.

In the summary, the median resampled mean (342.7) sits close to the original $343.75, while the average of the 2000 resampled means (348.5) sits slightly higher. The upper end reaches 899.1, far above the median, whereas the lower end stops at 190.3. A distribution with its mean above its median and a long upper tail like this is right-skewed. Across the 2000 resamples, the $1850 claim shows up zero, one, two, or more times, pulling the upper tail further out whenever it repeats.

To get a 95% interval straight from those 2000 resampled means, trim off the bottom 2.5% and the top 2.5%.

```r
# Cut the bottom 2.5% and top 2.5% off the 2000 resampled means
pct_ci <- quantile(boot_means, c(0.025, 0.975))
pct_ci
#>     2.5%    97.5% 
#> 199.7500 623.0021 
```

$199.75 to $623.00. That is the percentile bootstrap interval for the mean claim amount, read straight off the 2000 resampled means with a single call to `quantile()`.

```r
# Plot the 2000 resampled means and mark where the percentile interval cuts
hist(boot_means, col = "grey85", border = "white",
     main = "2000 bootstrap means", xlab = "Bootstrap mean claim amount ($)")
abline(v = pct_ci, col = "firebrick", lwd = 2, lty = 2)
```

The two dashed lines mark $199.75 and $623.00, the cutoffs `quantile()` returned. A tall clump sits near $205 (resamples that missed the $1850 claim), another sits near $343 (resamples that drew it once), and smaller clumps stretch out past $600 whenever the $1850 claim gets picked two or more times. The percentile interval takes whatever sits at the 2.5% and 97.5% marks, ignoring how lopsided that distribution is.

=== step === widget
## Why the resampled means come out skewed

Because $1850 is nearly eight times the next largest claim ($240), `boot_means` comes out right-skewed.

Draw the $1850 claim two or three times and the resample mean jumps well above $343.75. Miss it completely and the mean drops near $205, the average of the eleven ordinary claims alone. Every resample falls into a band set by how many times that single large claim gets picked.

::widget bootstrap-sample {"n": 12, "seed": 91, "tail": "Watch claim 9 across each draw. When it lands once the mean stays near the original average, when it lands twice or more the mean jumps well above it, and when it is missing the mean drops near the eleven ordinary claims alone."}

Press "Draw again" a few times and count how often claim 9 appears. Repeating an ordinary claim barely moves the mean, while repeating claim 9 shifts the whole resample.

=== step === concept
## The bias correction z0: is the bootstrap centered on the mean?

The percentile interval ignores whether `boot_means` is centered on $343.75 or shifted to one side. The bias-correction term z0 is the first of two adjustments that checks for that shift.

z0 starts with one count: out of the 2000 resampled means, what share fall below the original mean of $343.75?

```r
# How many of the 2000 resampled means fall below the original mean?
below <- mean(boot_means < mean(claims))
below
#> [1] 0.5315
z0 <- qnorm(below)
z0
#> [1] 0.07904101
```

Of the 2000 resampled means, 1063 (53.15%) fall below $343.75. `qnorm()` converts that proportion to the standard normal scale, giving z0 = 0.079.

If exactly half of `boot_means` fell below $343.75, the original mean would sit right at the median of the bootstrap distribution and z0 would be 0. Because slightly more than half fall below it here, z0 is slightly positive, though still close to zero.

Even though the histogram of `boot_means` is clearly right-skewed, z0 stays close to zero. Those two properties are distinct. Every resample draws from the same twelve claims with equal chance, so the long-run average of resampled means equals $343.75 regardless of how lopsided the claims are. Right skew stretches the upper tail of `boot_means`, but z0 does not measure tail stretch. It only checks what share of resampled means fall below $343.75, and here that share sits just past half.

=== step === concept
## The acceleration term a, found by leaving one claim out

While z0 checks where the bootstrap distribution sits, the second correction, called a, captures how fast the spread of the mean changes as the true claim amount changes. You compute it with the jackknife, a different resampling method.

To run the jackknife, drop one claim and recompute the mean of the remaining eleven. Put that claim back, drop the next one, and repeat across all twelve claims to get twelve leave-one-out means.

```r
# Drop each claim in turn and recompute the mean of the remaining 11
jack_means <- sapply(1:12, function(i) mean(claims[-i]))
jack_means
#>  [1] 358.1818 356.3636 357.0000 355.0000 355.9091 357.5455 354.0909 358.8182
#>  [9] 206.8182 353.1818 356.6364 355.4545
```

Eleven of those twelve means cluster tightly between 353.18 and 358.82. Dropping any ordinary claim barely shifts the average because the $1850 claim stays in the pool and keeps pulling it up. The ninth value, 206.8182, breaks away from the group: dropping claim 9 leaves the $1850 claim out and gives the average of the eleven ordinary claims alone, almost 150 dollars below the other eleven.

The acceleration term a measures how lopsided those twelve leave-one-out means are.

```r
# The acceleration term: how lopsided are the leave-one-out means?
a <- sum((mean(jack_means) - jack_means)^3) /
  (6 * (sum((mean(jack_means) - jack_means)^2))^1.5)
a
#> [1] 0.1446946
```

Here a equals 0.1447, well above zero. When the twelve leave-one-out means sit roughly symmetrically around their average, a stays near zero. Because 206.8182 sits far below the other eleven, that single outlier drives almost all of a.

=== step === quiz
## Quick check: what z0 and a are each correcting

You now have two correction terms: z0 = 0.079 and a = 0.1447. Each one adjusts for a different feature of the data.

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- z0 reads how far the share of resampled means below the original mean sits from one half, while a reads how lopsided the twelve leave-one-out means are, the jackknife's signal for how fast the spread would change with the true claim amount. ::ok Right. z0 tracks where these 2000 resampled means sit relative to the original mean of $343.75, while a tracks how lopsided the twelve leave-one-out means are, driven here almost entirely by the 206.8182 mean produced when the $1850 claim is dropped.
- z0 measures how biased the mean is as an estimator in general, not just the position of this one bootstrap distribution. ::no
- a corrects for having only twelve claims to work with, a small-sample problem. ::no Both miss what the two terms actually measure. z0 checks where this specific set of 2000 resampled means sits relative to the original mean, not whether the sample mean is biased as an estimator in general. And a does not adjust for sample size directly; it measures how lopsided the twelve leave-one-out means are, which here comes almost entirely from the single claim that dominates the sum.

=== step === concept
## Assembling BCa: the adjusted percentiles, and the two compared

Neither z0 nor a changes `boot_means`. Instead, they shift which two percentiles you read off as the interval endpoints, replacing the plain 2.5% and 97.5% cuts.

```r
# Shift the two percentile cut points by the bias correction and the acceleration
a1 <- pnorm(z0 + (z0 - 1.96) / (1 - a * (z0 - 1.96)))
a2 <- pnorm(z0 + (z0 + 1.96) / (1 - a * (z0 + 1.96)))
a1
#> [1] 0.08083022
a2
#> [1] 0.998518
```

Instead of 0.025 and 0.975, BCa uses a1 = 0.0808 and a2 = 0.9985. Both cutoffs shift upward, driven mostly by a because z0 is too small to move them far.

```r
# Read the BCa interval off the same 2000 resampled means, at the shifted percentiles
bca_ci <- quantile(boot_means, c(a1, a2))
bca_ci
#> 8.083022%  99.8518% 
#>  203.0483  890.5908 
```

Compare that with the percentile interval:

- Percentile: $199.75 to $623.00
- BCa: $203.05 to $890.59

The lower end barely moves, rising from $199.75 to $203.05, while the upper end jumps from $623.00 to $890.59, an extra $267.59. Reading the 99.85th percentile instead of the 97.5th produces that lopsided jump on a right-skewed distribution. Near the bottom, `boot_means` is dense, so stepping from the 2.5th percentile to the 8.08th barely changes the dollar figure; on the high end, the tail stretches far out, so stepping from the 97.5th percentile to the 99.85th covers much more ground.

```r
# Plot the resampled means again, this time marking both intervals
hist(boot_means, col = "grey85", border = "white",
     main = "2000 bootstrap means: percentile vs BCa", xlab = "Bootstrap mean claim amount ($)")
abline(v = pct_ci, col = "firebrick", lwd = 2, lty = 2)
abline(v = bca_ci, col = "steelblue", lwd = 2, lty = 3)
```

Four lines now cross the histogram: the two red dashed percentile cuts, and the two blue dotted BCa cuts shifted further into the right tail. Both intervals come from the same 2000 resampled means; only the cut points differ.

=== step === widget
## How often a 95% bootstrap interval actually covers the truth

Calling an interval "95%" is a claim about repeated sampling: if you run the same procedure on fresh samples over and over, intervals should catch the true value at that rate. The widget below tests the percentile method on a built-in skewed population with the same right skew and small sample size.

::widget ci-coverage {"method": "boot", "parent": "skew", "n": 10}

Of the 60 intervals shown, 52 contain the true value, or 87%. That already falls short of the 95% the percentile method promises, on a population with the same two ingredients as our twelve claims: a long right tail and only a handful of draws.

=== step === concept
## The honest coverage check: neither interval is there at n = 10

The widget tested only the percentile method on a separate skewed population. Now test both methods, percentile and BCa, directly on the claims distribution: draw with replacement from the twelve claims, so the true mean is exactly $343.75. For each simulated sample, bootstrap it, build both intervals, and check whether $343.75 lands inside. Repeat that 2000 times at n = 10, then again at n = 40.

```r
# Check coverage: how often does each recipe's interval actually contain 343.75?
coverage_check <- function(n, reps = 2000, B = 500, mu = 343.75) {
  pct_hits <- 0
  bca_hits <- 0
  for (i in 1:reps) {
    s <- sample(claims, n, replace = TRUE)
    xbar <- mean(s)

    idx <- matrix(sample.int(n, n * B, replace = TRUE), nrow = n)
    boot_i <- colMeans(matrix(s[idx], nrow = n))
    pct_i <- quantile(boot_i, c(0.025, 0.975))
    if (mu >= pct_i[1] && mu <= pct_i[2]) pct_hits <- pct_hits + 1

    jack_i <- (sum(s) - s) / (n - 1)
    a_i <- sum((mean(jack_i) - jack_i)^3) /
      (6 * (sum((mean(jack_i) - jack_i)^2))^1.5)
    p_below <- min(max(mean(boot_i < xbar), 1 / (B + 1)), B / (B + 1))
    z0_i <- qnorm(p_below)
    a1_i <- pnorm(z0_i + (z0_i - 1.96) / (1 - a_i * (z0_i - 1.96)))
    a2_i <- pnorm(z0_i + (z0_i + 1.96) / (1 - a_i * (z0_i + 1.96)))
    bca_i <- quantile(boot_i, c(min(max(a1_i, 0), 1), min(max(a2_i, 0), 1)))
    if (mu >= bca_i[1] && mu <= bca_i[2]) bca_hits <- bca_hits + 1
  }
  c(percentile = pct_hits / reps, bca = bca_hits / reps)
}

set.seed(2026)
cov_10 <- coverage_check(10)
cov_10 * 100
#> percentile        bca 
#>       54.9       52.9 

set.seed(2026)
cov_40 <- coverage_check(40)
cov_40 * 100
#> percentile        bca 
#>       86.3       95.0 
```

At n = 10, the percentile interval contains $343.75 only 54.9% of the time, and BCa lands slightly lower at 52.9%. Both recipes claim 95%. Neither comes close.

A sample of 10 drawn with replacement from the twelve claims often misses the $1850 claim altogether. When a sample misses it, every bootstrap resample drawn from that sample misses it too, so all the resampled means and both resulting intervals sit far below $343.75. Neither bias correction nor acceleration can recover information about a large claim that never appeared in the sample.

At n = 40, the two methods separate. The percentile interval climbs to 86.3%, still well short of 95%, while BCa climbs to 95.0%, matching its nominal rate. Across 40 draws, missing the $1850 claim completely is rare, so most samples now contain information about the tail. The percentile interval still undercovers because fixed 2.5% and 97.5% cuts ignore the skew. Once the sample is large enough to catch the large claim, BCa's two adjustments close the gap the percentile interval leaves behind.

=== step === quiz
## Quick check: reading the coverage honestly

In the coverage widget on a skewed population at n = 10, the plain percentile interval caught the true value in 52 of 60 draws (87%). In the simulation on the claims population, percentile hit 54.9% and BCa hit 52.9% at n = 10; at n = 40, percentile reached 86.3% and BCa reached 95.0%. Which statement reads those results accurately?

::quiz {"correct": 1, "gate": true, "difficulty": "advanced"}
- BCa corrects where the bootstrap distribution is centered and how its spread responds to the data, but at a small sample, n = 10, it still falls well short of the 95% it claims, just like the percentile interval does. ::ok Exactly. Even with both corrections applied, 52.9% at n = 10 is nowhere near 95%. By n = 40, the corrections closed the gap so BCa reached 95.0% while the percentile interval stayed at 86.3%, but neither method is reliable at n = 10.
- BCa always hits exactly 95% coverage, which is the whole point of adding the two corrections. ::no
- The percentile interval's real problem is that it comes out too wide. ::no Neither distractor fits the results. BCa's 52.9% at n = 10 rules out "always 95%". And the percentile interval is not too wide; at $423.25 wide, it is narrower than BCa's $687.54 because its upper cut stops short of the right tail.

=== step === tryit
## Your turn: adjust a percentile for bias and acceleration

Suppose a different estimate produced 8 bootstrap replicates: 18, 19, 20, 21, 21, 22, 23, 35. The original estimate is 20, and its acceleration term is a = 0.1. Compute the bias correction z0 and the BCa-adjusted lower percentile a1 using the same formulas you used for the claims.

```r
# Eight bootstrap replicate values for a different estimate, and its given acceleration
new_boot <- c(18, 19, 20, 21, 21, 22, 23, 35)
estimate <- 20
a <- 0.1

# Write the bias correction z0, the same recipe used on the claims above

# Write the BCa-adjusted lower percentile a1, the same recipe used on the claims above

```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\bz0\\s*(?:<-|=)\\s*qnorm\\s*[(]\\s*mean\\s*[(]\\s*new_boot\\s*<\\s*estimate\\s*[)]\\s*[)])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*\\ba1\\s*(?:<-|=)\\s*pnorm\\s*[(][\\s\\S]*\\bz0\\b[\\s\\S]*1\\.96[\\s\\S]*\\ba\\b[\\s\\S]*[)])", "gate": true, "difficulty": "intermediate", "ok": "Right. z0 comes out negative, -0.6745, since only 2 of the 8 values sit below the estimate, 20. Pushed through the acceleration a = 0.1, the lower cut moves from the plain 2.5th percentile all the way down to the 0.29th, a1 = 0.0029.", "no": "Reuse the two recipes already on the page: z0 <- qnorm(mean(new_boot < estimate)), then a1 <- pnorm(z0 + (z0 - 1.96) / (1 - a * (z0 - 1.96)))."}
::solution
```r
# The bias correction and the BCa-adjusted lower percentile for the new estimate
z0 <- qnorm(mean(new_boot < estimate))
z0
#> [1] -0.6744898
a1 <- pnorm(z0 + (z0 - 1.96) / (1 - a * (z0 - 1.96)))
a1
#> [1] 0.002893193
```

=== step === concept
::prose-only the sources are text, not a visual
## References

- [Better Bootstrap Confidence Intervals](https://doi.org/10.1080/01621459.1987.10478410) - Efron (1987), Journal of the American Statistical Association 82(397), 171-185. Introduces the bias-correction term z0 and the acceleration term a that you computed by hand.
- [An Introduction to the Bootstrap](https://doi.org/10.1201/9780429246593) - Efron and Tibshirani (1993), Chapman and Hall/CRC. Works through the BCa interval end to end, with the same jackknife-based acceleration term used here.
- [Bootstrap Confidence Intervals](https://doi.org/10.1214/ss/1032280214) - DiCiccio and Efron (1996), Statistical Science 11(3), 189-228. Compares BCa against other bootstrap interval methods, including the plain percentile interval.
- [Bootstrap Methods and Their Application](https://statwww.epfl.ch/davison/BMA) - Davison and Hinkley (1997), Cambridge University Press. Develops the repeated-sampling coverage framework behind the simulation above.

=== step === complete
## What two bootstrap intervals from the same resamples teach

One claim out of twelve, $1850, drove every difference you saw. It skewed `boot_means` to the right, left the bias-correction term z0 near zero because just over half of the resampled means still fell below the original average, and dominated the acceleration term a through one leave-one-out mean of 206.8182 when dropped. Together, those two corrections shifted the BCa interval ($203.05 to $890.59) well past the plain percentile interval ($199.75 to $623.00), mainly by reaching further into the right tail.

The coverage simulation showed the limits of both methods. At a sample size of 10, neither method came close to its 95% claim, landing at 54.9% for percentile and 52.9% for BCa. The corrections paid off once the sample grew to 40, where BCa closed the gap and the plain percentile interval still fell short.

Next, you will take the leave-one-out calculation you built here for the acceleration term and use the jackknife as a standalone method in its own right.
