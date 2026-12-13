---
title: "Probability and Estimation Lesson 7: Confidence intervals by bootstrap"
catalog_blurb: "A 95% interval built by resampling alone, and what that 95% really means."
description: "Build a 95% bootstrap confidence interval for a median with no formula, resampling with replacement, and learn what that 95% promises, and where it fails."
keywords: "bootstrap, resampling, percentile interval, standard error, confidence interval, coverage, R"
post_type: "LESSON"
curriculum_id: "4.10.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "7"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: ""
course_prev: "Point-Estimates-and-the-Standard-Error.html"
---

=== step === cover
## Confidence intervals by bootstrap

Today let's understand how to put a confidence interval on a median, a typical number that has no simple formula for its uncertainty.

Mo runs a small coffee cart. One Saturday morning she timed how long each of 16 customers waited in line, in minutes: 4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 10, 11, 13, 19, 27. Two of those waits, 19 and 27 minutes, happened because the register jammed partway through the morning.

The typical wait, the median, works out to 7.5 minutes. But that number came from only 16 customers on one Saturday. Mo wants to know how far off 7.5 could be.

::widget null-distribution {"tails": 2, "label": "the median wait"}

Drag the marker above and watch the two shaded slices shrink or grow as the marker moves. Each point you pick cuts off a certain amount of the spread at either end. You will use that idea to build an interval for Mo's 7.5 minutes: cut a slice off each end and see what is left in the middle.

=== step === concept
## A statistic with no formula for its spread

A mean has a direct formula for how much it would wobble from one sample to the next: the standard deviation of the data, divided by the square root of the sample size. That number is the standard error, and it tells you roughly how far off the mean could be.

Mo's median has no such shortcut. Compute all three numbers on her 16 wait times and see for yourself.

```r
# Compute the mean, median and spread of Mo's 16 wait times, then the mean's formula-based standard error
wait_times <- c(4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 10, 11, 13, 19, 27)
mean(wait_times)
#> [1] 9.5
median(wait_times)
#> [1] 7.5
round(sd(wait_times), 2)
#> [1] 5.94
se_mean <- sd(wait_times) / sqrt(16)
round(se_mean, 2)
#> [1] 1.49
```

The mean, 9.5 minutes, sits well above the median, 7.5, because the two long waits from the register jam pull the mean up without moving the median. `sd(wait_times)` gives 5.94, the spread of the 16 individual wait times. Divide 5.94 by the square root of 16 and you get 1.49 minutes. That is the mean's standard error: how much the mean would typically wobble across fresh batches of 16 customers.

Now try asking the same question about the median. Is there a line of algebra that turns Mo's 16 numbers into the median's standard error, the way `sd(wait_times) / sqrt(16)` just did for the mean?

There is no clean one. The median looks only at the two numbers that sit in the middle once the data are sorted. No simple formula describes how much that middle pair would move from one batch of 16 customers to the next. Every number in the sample pulls on the mean, so the mean gets a tidy formula. The median depends only on ranking, and ranking does not reduce to a formula nearly as easily.

So without a formula, how do you measure how uncertain the median is? That is what the bootstrap is for.

=== step === widget
## What one bootstrap resample looks like

Pretend Mo's 16 wait times are the whole population of customers, and draw a new sample of 16 from them, with replacement. "With replacement" means that you put each wait time back as soon as you draw it, so you can pick the same value again.

Try it once in R.

```r
# Draw one resample of 16 wait times, with replacement, from Mo's original 16
set.seed(42)
one_resample <- sample(wait_times, 16, replace = TRUE)
one_resample
#>  [1]  4  6  4  8  8  6  5  8  4 27 19  7  7  6  8  6
median(one_resample)
#> [1] 6.5
```

`sample(wait_times, 16, replace = TRUE)` draws 16 values from `wait_times`, putting each one back before the next draw. Look at the result: 4 shows up three times, 8 shows up three times, and several of the original waits, like 9, 10, 11 and 13, do not show up. That is what "with replacement" buys you: some values repeat, some are left out, but the resample stays the same size as the original, 16.

The median of that one resample is 6.5 minutes, close to Mo's real 7.5 but not the same. Draw again and you would get a different mix of repeats and gaps, and a different median along with it.

The widget below repeats that draw at the press of a button.

::widget bootstrap-sample {"n": 16, "tail": "The 16 wait times, resampled with repeats and gaps, the same way as above."}

Press "Draw again" a few times. Each press builds a fresh resample of 16 with different repeats and gaps, drawn the same way as the resample above.

=== step === concept
## Doing it two thousand times: the bootstrap distribution

One resample gave one median, 6.5. One median cannot tell you how much the median wobbles. So draw a resample and compute its median 2000 times, and look at what comes back.

```r
# Resample with replacement and recompute the median, 2000 times
set.seed(42)
boot_medians <- replicate(2000, median(sample(wait_times, 16, replace = TRUE)))
summary(boot_medians)
#>    Min. 1st Qu.  Median    Mean 3rd Qu.    Max. 
#>   5.000   7.000   7.500   7.667   8.000  13.000 
length(unique(boot_medians))
#> [1] 16
```

`replicate(2000, ...)` runs the same resample-and-median routine 2000 times and stores every result. Those 2000 medians are called the bootstrap distribution of the median. They run from 5 minutes up to 13 and average 7.667.

Now look at `length(unique(boot_medians))`, which returns only 16. Even across 2000 resamples, the median lands on just 16 distinct values. Mo has only 16 wait times to draw from, so a resample of 16 can produce only so many different middle pairs. A bigger original sample would spread the bootstrap medians across more distinct values.

The bootstrap distribution matters because it stands in for what you want to know: how the median would vary if Mo could run her Saturday morning over and over with fresh customers. She cannot do that. The bootstrap distribution is the closest thing you can build from the one Saturday she has.

=== step === concept
## The percentile interval, built by hand

Those 2000 bootstrap medians give you a 95% confidence interval without any formula. Cut off the bottom 2.5% and the top 2.5% of the 2000 values. What is left in the middle is the interval.

```r
# Read the 95% percentile interval straight off the 2000 bootstrap medians
quantile(boot_medians, c(0.025, 0.975))
#>  2.5% 97.5% 
#>     6    10 
```

`quantile(boot_medians, c(0.025, 0.975))` finds those two cut points: 6 and 10 minutes. That is Mo's 95% percentile bootstrap confidence interval for the median wait.

You used no formula like `sd(wait_times) / sqrt(16)` in that calculation. The two ends of the interval are two percentiles of the 2000 resampled medians you just built. You can bootstrap any statistic you can compute the same way: resample, recompute, read off the percentiles.

Every one of those 2000 resamples behind `boot_medians` is built like the single resample you drew earlier. Which of these best describes such a resample?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- 16 wait times drawn with replacement from Mo's original 16, so some repeat and some are left out, every time the same size as the original sample. ::ok Right. Every one of the 2000 resamples behind boot_medians is built exactly like the single resample from earlier: 16 draws, with replacement, from the same 16 original wait times.
- The original 16 wait times, just shuffled into a different order, with no repeats and nothing left out. ::no
- A smaller sample, say 8 wait times, drawn with replacement from the original 16. ::no Every resample behind boot_medians is the same size as Mo's original sample, 16, and it is drawn WITH replacement, so some wait times repeat and some get left out. The bootstrap does not shuffle without replacement, and it does not draw a smaller sample.

=== step === concept
## Why cutting two tails gives 95%

Plot all 2000 bootstrap medians and mark where the interval's two ends sit.

```r
# Plot the 2000 bootstrap medians and mark the percentile interval's two ends
hist(boot_medians, col = "grey85", border = "white",
     main = "2000 bootstrap medians", xlab = "Bootstrap median wait (minutes)")
abline(v = c(6, 10), col = "firebrick", lwd = 2, lty = 2)
```

The two dashed lines sit at 6 and 10, the numbers `quantile()` returned. By definition, `quantile(boot_medians, 0.025)` leaves close to 2.5% of the 2000 medians at or below it, and `quantile(boot_medians, 0.975)` leaves close to 2.5% at or above it. So whatever sits between those two lines is, by construction, close to the middle 95%.

That is the entire trick behind a 95% bootstrap interval. You never build the interval from how far the median typically moves. You read it straight off the 2000 resampled medians, where their 2.5% and 97.5% marks fall.

=== step === concept
## Reading a standard error off the same numbers

The same 2000 bootstrap medians also give you a standard error without a formula. A standard error is the standard deviation of a statistic's distribution across samples. The bootstrap hands you that distribution directly, so you do not have to derive it.

```r
# The median's bootstrap standard error: the spread of the 2000 resampled medians themselves
round(sd(boot_medians), 2)
#> [1] 0.93
```

The median's bootstrap standard error is 0.93 minutes. Compare that with the mean's formula-based standard error from earlier, 1.49 minutes. Both numbers measure how much a statistic would wobble from one batch of 16 customers to the next, one for the median and one for the mean. The mean's standard error came from an algebra formula. The median's came from measuring how much the 2000 resampled medians spread out.

=== step === concept
## What 95% confidence actually means

When you call 6 to 10 minutes "the 95% interval," what does that 95% describe?

You might read it as "there is a 95% chance the shop's real median wait is somewhere between 6 and 10." That reading is not quite right. Mo's real median wait, across every customer she will ever see, is some fixed number. The number does not move around, so you cannot give it some probability of being inside 6 to 10 and some probability of being outside. Either it is in that range, or it is not.

The 95% describes the procedure: resample, recompute, cut off the two tails. Run that procedure on sample after sample, and about 95% of the intervals it produces will contain the true value. So 95% is a property of running the recipe again and again, not a probability about the one interval in front of you.

You can check that claim directly. Build a population of customers whose true median wait is known, 7.16 minutes. Draw 200 separate Saturdays of 16 customers from it, build a percentile bootstrap interval for each Saturday, and count how many of those 200 intervals contain 7.16.

```r
# Simulate 200 Saturdays from a population with a known true median, and count how many
# bootstrap intervals contain it
set.seed(123)
true_median <- 3 + log(2) * 6
hits <- 0
for (i in 1:200) {
  sample_k <- 3 + rexp(16, rate = 1 / 6)
  boot_k <- replicate(999, median(sample(sample_k, 16, replace = TRUE)))
  ci_k <- quantile(boot_k, c(0.025, 0.975))
  if (true_median >= ci_k[1] && true_median <= ci_k[2]) {
    hits <- hits + 1
  }
}
round(true_median, 2)
#> [1] 7.16
hits
#> [1] 187
```

The code fixes `true_median` at 7.16 minutes on purpose, so you can check every one of the 200 simulated Saturdays against the same known answer. Each pass through the loop draws a fresh sample of 16 customers from that population, bootstraps 999 resamples from it, and builds a percentile interval the same way you built one for Mo's real data.

187 of the 200 intervals contain 7.16, which is 93.5%. That is close to 95% but not exactly on it, because 93.5% comes from only 200 trials, and a rate from 200 trials wobbles around whatever the true long-run rate is. Run a different 200 Saturdays and you would get a different count, maybe 184, maybe 191, scattered around the same neighborhood.

That is the whole meaning of 95%. It says what happens when you resample, recompute and cut the tails over and over, on sample after sample, and says nothing special about Mo's one Saturday. For any single sample, including Mo's real Saturday, the interval either caught the true median or it did not, and the data alone cannot tell you which.

=== step === widget
## Where the bootstrap undercovers

The bootstrap is not magic. It can badly undercover, meaning fewer than 95% of its intervals contain the truth. You can see this most easily with a small sample and the wrong kind of statistic.

On a slower Tuesday, the same cart only saw 5 customers, with wait times of 2, 3, 4, 5 and 20 minutes. This time, bootstrap the maximum instead of the median.

```r
# Resample Tuesday's 5 wait times with replacement, and bootstrap the maximum 2000 times
small_sample <- c(2, 3, 4, 5, 20)
set.seed(42)
boot_max <- replicate(2000, max(sample(small_sample, 5, replace = TRUE)))
quantile(boot_max, c(0.025, 0.975))
#>  2.5% 97.5% 
#>     4    20 
sum(boot_max == 20)
#> [1] 1306
```

The percentile interval comes out as 4 to 20 minutes. Look closely at that upper end: it is capped at exactly 20, the largest wait time Tuesday had. Resampling with replacement from only 5 numbers can never produce a value bigger than the biggest one already in hand. And 20 shows up in 1306 of the 2000 resamples, 65.3% of them.

Suppose the shop's real longest wait, on an ordinary Tuesday with more customers, is higher than 20, say 30 minutes. This interval could never catch it. Bad luck is not the reason. The maximum of a resample can never exceed the maximum of the original sample, and no amount of bootstrapping fixes that.

::widget bootstrap-sample {"n": 5, "tail": "Only five distinct waits to draw from. Twenty comes back in most resamples; nothing goes higher."}

Press "Draw again" a few times here. With only 5 original waits to choose from, 20 keeps reappearing, and no resample can ever beat it. The same limit caps the interval above. When you bootstrap a statistic like the maximum from a small sample, the interval badly undercovers, because the original sample boxes in every resample.

=== step === quiz
## Quick check: the interval's meaning against the coverage number

187 of 200 simulated intervals caught the true median, 93.5%. Tuesday's bootstrap interval for the maximum came up capped at 20, short of whatever the shop's real longest wait might be. What do those two results show?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- 95% describes how often the procedure catches the truth across many samples, not the chance that one particular interval is right, and the bootstrap can badly undercover for a statistic like a maximum drawn from a small sample. ::ok Right. 95% promises a long-run catch rate, and 93.5% is how often resample, recompute and cut-the-tails caught the truth across 200 tries. The maximum on Tuesday's 5 wait times shows where that promise can fail: a small sample boxes the resampled statistic in.
- There was a 95% chance that each of the 200 intervals contained the true median, and the maximum's interval only came up short because of bad luck in that one Tuesday sample. ::no
- Both results describe the same thing: a percentile interval always reaches close to 95% coverage, no matter which statistic or sample size built it. ::no Neither reading holds up. 95% is a rate measured across many intervals, never a probability attached to one interval you have already built. And the maximum's interval on Tuesday fell short because a resample drawn from only 5 numbers can never beat the largest one already there. That cap comes from principle, not chance.

=== step === tryit
## Your turn: build a percentile interval for a new sample

A different coffee cart down the street shares its wait times, in minutes: 3, 4, 4, 5, 6, 6, 7, 9, 10, 15. The code below resamples and recomputes the median the same way as before. Add the one line that reads the 95% percentile interval off the result.

```r
# A different coffee cart's wait times, in minutes
new_waits <- c(3, 4, 4, 5, 6, 6, 7, 9, 10, 15)

# Resample with replacement and recompute the median, 2000 times
set.seed(7)
boot_new <- replicate(2000, median(sample(new_waits, length(new_waits), replace = TRUE)))

# Write the line that reads the 95% percentile interval off boot_new:

```
::check {"regex": "quantile[(]\\s*boot_new\\s*,\\s*c[(]\\s*0.025\\s*,\\s*0.975\\s*[)]\\s*[)]", "gate": true, "difficulty": "intermediate", "ok": "Right: 4 to 9 minutes. The quantile() line from earlier, pointed at the bootstrap medians for the new cart, reads the 95% percentile interval for that cart straight off.", "no": "Reuse the earlier quantile line and point it at boot_new: quantile(boot_new, c(0.025, 0.975))"}
::solution
```r
# The 95% percentile interval for the new cart's median wait
quantile(boot_new, c(0.025, 0.975))
#>  2.5% 97.5% 
#>     4     9 
```

=== step === concept
::prose-only the sources are text, not a visual
## References

- [Efron, B. (1979). Bootstrap methods: another look at the jackknife](https://doi.org/10.1214/aos/1176344552). *Annals of Statistics*, 7(1), 1-26.
- [Efron, B. and Tibshirani, R. (1993). An Introduction to the Bootstrap](https://www.routledge.com/product/isbn/9780412042317). Chapman and Hall/CRC.
- [Davison, A.C. and Hinkley, D.V. (1997). Bootstrap Methods and Their Application](https://www.cambridge.org/core/books/bootstrap-methods-and-their-application/ED2FD043579F27952363566DC09CBD6A). Cambridge University Press.
- [R documentation for sample(), replicate() and quantile()](https://search.r-project.org/R/refmans/base/html/sample.html)
- [Canty, A. and Ripley, B. boot: Bootstrap R (S-Plus) Functions](https://cran.r-project.org/package=boot)

=== step === complete
## The bootstrap in three lines

With Mo's 16 wait times, you built a recipe that works on almost any statistic:

- Resample the original data with replacement, same size as the original.
- Recompute the statistic on that resample, and repeat both steps 2000 times or more.
- Read the interval straight off the percentiles of those recomputed values, no formula required.

That recipe gave Mo both a 95% interval for her median, 6 to 10 minutes, and a standard error, 0.93 minutes, with no algebra anywhere.

But 95% describes the recipe run over and over, not any one interval it produces, and the recipe can fail. When you bootstrap a statistic like a maximum from a small sample, whatever happened to be in that one sample boxes the statistic in, and no number of resamples fixes that.

The percentile interval you built here is also not the only version of a bootstrap interval. Other versions correct for a resampled distribution that is skewed rather than symmetric. Whichever version you reach for, check its actual coverage rather than assuming the label on it is right.
