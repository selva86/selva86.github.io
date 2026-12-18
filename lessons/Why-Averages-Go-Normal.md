---
title: "Probability and Estimation Lesson 4: The Central Limit Theorem"
catalog_blurb: "Why sample averages turn bell shaped as n grows, and when they don't."
description: "The central limit theorem, checked by simulation: why a sample mean turns bell shaped as n grows, and the one population where averaging never helps at all."
keywords: "central limit theorem, sampling distribution of the mean, standard error, replicate, rexp, sample mean, R"
post_type: "LESSON"
curriculum_id: "4.10.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "4"
course_total: "7"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "The-Sampling-Distribution-of-a-Statistic.html"
course_prev: "Counting-Outcomes-Binomial-and-Poisson.html"
---

=== step === cover
## The Central Limit Theorem

Priya runs the front desk at a walk-in clinic. When a patient checks in, she notes the time, and when the doctor calls them in, she logs how many minutes they waited. Look at the wait times for 20 patients she logged one morning: switch between `bar` (patient by patient) and `histogram` (grouped by wait length) to see the shape directly.

::widget chart-plotter {"data":[{"x":"P1","y":2.4},{"x":"P2","y":7.9},{"x":"P3","y":3.4},{"x":"P4","y":0.5},{"x":"P5","y":5.7},{"x":"P6","y":17.6},{"x":"P7","y":3.8},{"x":"P8","y":4.9},{"x":"P9","y":14.3},{"x":"P10","y":8.6},{"x":"P11","y":16.1},{"x":"P12","y":28.9},{"x":"P13","y":1.2},{"x":"P14","y":0.7},{"x":"P15","y":15},{"x":"P16","y":3.7},{"x":"P17","y":5.7},{"x":"P18","y":7.5},{"x":"P19","y":14.9},{"x":"P20","y":4.4}],"geoms":["bar","histogram"],"x":"patient","y":"wait_minutes","code":{"bar":"ggplot(clinic, aes(factor(patient), wait_minutes)) +\n  geom_col()","histogram":"ggplot(clinic, aes(wait_minutes)) +\n  geom_histogram(bins = 8)"}}

Individual wait times swing widely: most patients wait only a few minutes, while a handful wait much longer, including one past 28 minutes. If you line those wait times up from shortest to longest, most pile up at the low end and a long tail stretches out toward the high end. Statisticians call that shape right skewed, and it shows up in wait times, incomes, and the gaps between calls at a support desk.

Averaging groups of patients behaves very differently from looking at one patient at a time. When you take the average wait across a group of patients and repeat that across many groups, the averages lose that lopsided tail and settle into a symmetric bell shape: a peak in the middle that tapers off evenly on both sides. That pattern is the central limit theorem, and you will test it directly by simulation.

=== step === concept
## The population we start from

Priya's 20 patients are only one small sample from a single morning. To test what happens when you average many groups, you need the full population those samples come from: every patient who could walk into the clinic.

Wait times like these are commonly modelled with the exponential distribution, which describes how long you wait for an event that happens at a steady average rate, like a bus arriving or a patient being called in. It takes a single setting, that rate. For Priya's clinic, that setting gives a mean wait of 12 minutes and, because of how the exponential distribution works, a standard deviation of 12 minutes as well.

Draw 2,000 simulated wait times from this population in R, plot a histogram, and check how closely their mean and standard deviation match 12.

```r
# Draw a large sample standing in for the clinic's full population of wait times
set.seed(1)
pop_sample <- rexp(2000, rate = 1/12)
hist(pop_sample, breaks = 30, main = "2,000 simulated wait times", xlab = "minutes")
round(mean(pop_sample), 2)
#> [1] 12.09
round(sd(pop_sample), 2)
#> [1] 11.88
```

`rexp(2000, rate = 1/12)` draws 2,000 random values from this exponential distribution. The rate is 1 divided by 12 because an exponential distribution's mean is always 1 divided by the rate. The histogram reproduces the right skew of Priya's 20 patients, with a tall bar near 0 minutes and a long, thinning tail to the right, and both `mean()` and `sd()` land close to 12.

[NOTE]
From here on, you will use `rexp(n, rate = 1/12)` whenever you draw n wait times from the clinic's population.

=== step === concept
## One sample, one average, and what happens if you repeat it

In practice, Priya never sees the whole population. She only sees whoever walks in on a given morning. Suppose she records the wait times of 4 patients and takes their average.

Draw 4 wait times and compute their mean.

```r
# Draw one small sample of 4 patients and compute its mean
set.seed(2)
sample1 <- rexp(4, rate = 1/12)
round(sample1, 1)
#> [1] 22.4  4.9  1.8 20.8
round(mean(sample1), 2)
#> [1] 12.44
```

That 12.44 minutes is the sample mean for those 4 patients.

Now draw a second group of 4 patients the same way and average them.

```r
# Draw a second, independent sample of 4 patients and compute its mean
set.seed(3)
sample2 <- rexp(4, rate = 1/12)
round(sample2, 1)
#> [1] 20.8  7.4 14.8 12.0
round(mean(sample2), 2)
#> [1] 13.75
```

The second group averages 13.75 minutes instead of 12.44, even though both groups came from the same clinic and had the same size. Because a sample mean depends on which patients happen to be in the sample, it is a random quantity that changes from one sample to the next.

=== step === concept
## Building the sampling distribution of the mean with replicate()

Two samples gave two different means, which is nowhere near enough to see the full range of averages a group of 4 patients can produce. To see that whole pattern, you need thousands of simulated mornings. `replicate()` runs the same R expression over and over and collects every result in one vector.

Repeat that 4-patient draw 2,000 times, collect all 2,000 means, and plot them.

```r
# Repeat the 4-patient sample 2000 times, and keep the mean from each one
set.seed(4)
means4 <- replicate(2000, mean(rexp(4, rate = 1/12)))
hist(means4, breaks = 30, main = "2,000 means, each from 4 patients", xlab = "minutes")
```

`means4` now holds 2,000 sample means, one for each simulated morning of 4 patients. Its histogram pictures the sampling distribution of the mean: the distribution formed by taking repeated samples of the same size from the clinic and computing the mean each time.

Compare this histogram with the histogram of pop_sample. Even though both come from the same clinic, averaging a group of patients pulls unusually long waits toward the middle when they are combined with shorter waits in the same sample, so the averages sit in a narrower range and look less lopsided than individual wait times do.

=== step === concept
## Raising n tightens and smooths it further

If averaging 4 patients narrows the spread, averaging larger groups should narrow it further. Build `means16` (16 patients per group) and `means64` (64 patients per group) by repeating each draw 2,000 times just like `means4`, then plot all three histograms side by side. The layout lines at the start and end of the plot block simply arrange the three panels in a single row, so focus on the range along the horizontal axis and the overall shape.

```r
# Repeat the averaging at n = 16 and n = 64, each one 2000 times
set.seed(5)
means16 <- replicate(2000, mean(rexp(16, rate = 1/12)))

set.seed(6)
means64 <- replicate(2000, mean(rexp(64, rate = 1/12)))

par(mfrow = c(1, 3))
lims <- range(means4)
hist(means4,  breaks = 30, xlim = lims, main = "n = 4",  xlab = "minutes")
hist(means16, breaks = 30, xlim = lims, main = "n = 16", xlab = "minutes")
hist(means64, breaks = 30, xlim = lims, main = "n = 64", xlab = "minutes")
par(mfrow = c(1, 1))
```

Across the three panels, the horizontal range shrinks and the bars grow more symmetric as n increases. By n = 64, the distribution is close to a clean bell curve, even though every draw came from the same right-skewed clinic as pop_sample.

Next, check the exact numbers behind that shrinking spread by comparing the observed standard deviation of each simulated set of means against 12 divided by the square root of n.

```r
# Compare the observed spread of each set of means to sigma divided by the square root of n
c(n4 = round(sd(means4), 2), n16 = round(sd(means16), 2), n64 = round(sd(means64), 2))
#>   n4  n16  n64
#> 5.97 2.99 1.54
c(n4 = round(12 / sqrt(4), 2), n16 = round(12 / sqrt(16), 2), n64 = round(12 / sqrt(64), 2))
#>  n4 n16 n64
#> 6.0 3.0 1.5
```

The observed standard deviations of the 2,000 means, 5.97 at n = 4, 2.99 at n = 16, and 1.54 at n = 64, closely match the second row: 12 divided by the square root of n. That spread of the sampling distribution of the mean is called the standard error, and its formula is the population's standard deviation divided by the square root of the sample size.

Notice how fast n has to grow to cut the standard error in half. Going from n = 4 to n = 16 multiplies n by 4, and the spread drops by half, from about 6 to 3. Going from n = 16 to n = 64 multiplies n by 4 again, and the spread drops by half again, from 3 to 1.5.

Because n sits inside a square root in the denominator, cutting the standard error in half always takes a sample 4 times as large, not 2 times as large. At n = 256, 4 times larger than 64, the formula predicts a spread of 0.75 minutes, half of 1.5.

=== step === widget
## Narrowing the sampling distribution with a slider

Now adjust n directly in an interactive simulator. It starts with a right-skewed population shaped like pop_sample, though on a different scale from Priya's clinic, shown on the left alongside the sampling distribution of its mean at sample size 5 on the right.

::widget clt-sampler {"parent": "skew", "n": 5}

This population has a standard deviation of 1, so the standard error formula predicts a spread of 1 divided by the square root of 5, or about 0.447. The simulator's readout reports an observed spread of 0.450; that tiny gap comes from sampling noise across 1,200 repeats.

At n = 5, the right panel is still slightly lopsided, though already much narrower than the population on the left. Drag the slider up toward 100 and watch the bars tighten around the green bell curve predicted by the formula while the skewed population on the left stays fixed. Drag it back down to n = 1, and the right panel turns back into a copy of the skewed population, because the mean of a single value is just that value itself.

=== step === quiz
## Quick check: how the standard error changes with n

Before testing a different population, check how the standard error scales with sample size. Earlier, the standard error was 3.0 minutes at n = 16 and 1.5 minutes at n = 64. When n grew from 16 to 64, a factor of 4, what happened to the standard error?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- It is cut in half, because the standard error is the population's standard deviation divided by the square root of n, and the square root of 4 is 2. ::ok Right. Raising n by a factor of 4, from 16 to 64, shrinks the standard error by the square root of 4, which is 2, dropping it from 3.0 to 1.5 minutes.
- It is cut to a quarter, matching the factor of 4 that n itself rose by. ::no
- It stays the same, because the central limit theorem is about the sampling distribution becoming bell shaped, not about how spread out it is. ::no The standard error shrinks as n grows; becoming bell shaped and getting narrower happen together. Raising n by a factor of 4, from 16 to 64, divides the standard error by the square root of that factor, dropping it from 3.0 to 1.5 minutes.

=== step === widget
## Shape does not matter: a two-humped population folds into a bell too

Next, try a population that looks nothing like Priya's clinic: two separate humps, like measurements from children and adults mixed together without labels. The left panel shows that two-humped population, and the right panel shows the distribution of sample means for groups of 10.

::widget clt-sampler {"parent": "bimodal", "n": 10}

Averaging 10 values at a time has already merged the two humps into a single bell curve. That happens because most samples of 10 pull some values from the left hump and some from the right, so their averages land in the middle between the two peaks instead of staying split.

This population's standard deviation is the square root of 2.5, or about 1.58, so the standard error formula predicts the square root of 2.5 divided by the square root of 10, which simplifies to exactly 0.5. The simulator's readout reports an observed spread of 0.496, right in line with the formula.

Drag the slider down to n = 1 and the two humps return immediately, because a mean of one value is just a single draw from one hump or the other. Drag it back up and the two humps merge well before n reaches 30, while the population on the left never moves. For populations like the skewed wait times and these two humps, the starting shape only changes how quickly the sample mean settles into a bell, and here it settles faster than it did for the clinic.

=== step === widget
## When averaging does not help: a population with no finite variance

The simulator also includes a heavy-tailed population, a shape seen in some financial returns. Here the heavy-tailed population sits on the left, and the distribution of sample means for groups of 100 sits on the right.

::widget clt-sampler {"parent": "heavy", "n": 100}

In this Cauchy-like heavy-tailed population, extreme values happen so often and reach so far from the centre that even one huge draw in a large sample can pull the average far away from the middle. Because the tails stay thick out to the extremes, the usual calculation for spread never settles on a fixed number: the population has no finite variance, and not even a finite mean.

With no finite standard deviation to report, the readout under the chart shows the interquartile range (labeled middle half) instead: 2.07 at n = 100. Meanwhile, 117 of those 1,200 means landed outside the plotted window. Drag the slider down to n = 1 and almost the same count, 121 out of 1,200, fall outside that window. Averaging 100 values at a time instead of 1 did not narrow the spread at all.

That failure exposes the condition the central limit theorem depends on: the population being averaged must have a finite variance. Wait times and most quantities you measure in practice have one, whereas an extreme heavy-tailed population like this one breaks the condition, so averaging fails to pull its sample means into a tighter bell curve.

=== step === concept
## What the central limit theorem actually says, and why it matters

Across those three simulations, the sample mean settled into a bell curve for the skewed population and the two-humped population, and failed only when the population had no finite variance. Together, those three cases give you the full theorem.

::widget process-flow {"steps":[{"title":"Any finite-variance population","sub":"skewed, two-humped, or flat, with mean mu and spread sigma"},{"title":"Average n independent draws","sub":"repeat across many samples of size n"},{"title":"Normal bell curve emerges","sub":"centred at mu with standard error sigma divided by sqrt(n)"}]}

[KEY INSIGHT]
The central limit theorem states that for any population with a finite variance, a mean mu, and a standard deviation sigma, the distribution of the sample mean approaches a normal bell curve as the sample size n grows. That bell curve is centred at mu and has a standard deviation of sigma divided by the square root of n, regardless of the shape of the original population.

At Priya's clinic, a single patient's wait time is heavily right skewed, nowhere near a bell curve. Even so, the average wait across enough patients follows a near-normal bell curve centred at 12 minutes, with a spread that shrinks as you include more patients.

That is why many statistical methods can work with a normal sampling distribution for the mean even when the raw measurements are far from normal. Those methods do not require normal raw data; they require a large enough sample from a population with a finite variance.

=== step === quiz
## Practice: a new population, same reasoning

Apply the same reasoning to a new setting. Suppose you are tracking the daily percentage return of a volatile stock whose returns follow a heavy-tailed distribution like the one in the simulator. If you average 1,000 daily returns at once, what happens to the spread of that average?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Averaging still does not help, because a Cauchy-like heavy-tailed population like this one has no finite variance or finite mean for the standard error formula to shrink. ::ok Right. Both the bell shape and the standard error formula require a finite variance. A Cauchy-like return series lacks even a finite mean, so averaging does not narrow the spread, matching what the simulator showed at n = 100.
- Any sample size eventually gives a bell curve, since the central limit theorem applies to every population given enough n. ::no
- n = 1,000 is simply too small, and a larger n would finally narrow the spread. ::no The central limit theorem only applies when the population has a finite variance; increasing n helps only after that condition holds. A heavy-tailed series like this one fails that condition, so even a huge n will not narrow the spread. The two-humped population showed that starting shape does not stop the theorem, but having no finite variance does.

=== step === tryit
## Your turn: check the formula on a new clinic

A second clinic across town also sees right-skewed wait times, but it runs slower: both its mean and its standard deviation are 20 minutes, from `rexp(1, rate = 1/20)`.

Simulate the sampling distribution of its mean at n = 25 patients, repeated 2,000 times, and check the observed spread against the standard error formula.

```r
# A second clinic's wait times: mean and sd both 20 minutes, from rexp(1, rate = 1/20)
# Build the sampling distribution of the mean at n = 25 patients, repeated 2000 times,
# then compare its spread to 20 divided by the square root of 25.
# Two lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*replicate\\s*[(]\\s*2000(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*mean\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*rexp\\s*[(]\\s*25(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*rate\\s*=\\s*1\\s*/\\s*20(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*sd\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*sqrt\\s*[(])", "gate": true, "difficulty": "intermediate", "ok": "Right: your simulated spread lands right around 4, matching 20 divided by the square root of 25 (4.05 with set.seed(7)). The formula holds on this slower clinic too.", "no": "Build the sampling distribution the same way means4, means16 and means64 were built: replicate(2000, mean(rexp(25, rate = 1/20))), then take its sd() and compare to 20 / sqrt(25)."}
::solution
```r
# Build the second clinic's sampling distribution of the mean and check its spread
set.seed(7)
clinic2_means <- replicate(2000, mean(rexp(25, rate = 1/20)))
round(sd(clinic2_means), 2)
#> [1] 4.05
round(20 / sqrt(25), 2)
#> [1] 4
```

=== step === concept
## References
::prose-only the sources are text, not a visual

- [Casella, G. and Berger, R., *Statistical Inference* (2nd ed., Chapman and Hall/CRC), Chapter 5, the Central Limit Theorem](https://www.routledge.com/Statistical-Inference/Berger-Casella/p/book/9781032593036)
- [Wasserman, L., *All of Statistics* (Springer), Chapter 5, Convergence of Random Variables, covering the CLT](https://doi.org/10.1007/978-0-387-21736-9)
- [Ross, S., *A First Course in Probability* (10th ed., Pearson), the chapter deriving the normal approximation to a sum of independent variables](https://www.pearson.com/en-us/subject-catalog/p/first-course-in-probability-a/P200000006334)
- [Nolan, J.P., *Stable Distributions: Models for Heavy Tailed Data*, Chapter 1, on populations with no finite variance, free to read](https://edspace.american.edu/jpnolan/wp-content/uploads/sites/1720/2020/09/Chap1.pdf)
- [R documentation for replicate()](https://search.r-project.org/R/refmans/base/html/replicate.html)

=== step === complete
## What today's simulation showed

You tested the central limit theorem directly through simulation:

- Averaging 4, then 16, then 64 patients at a time narrowed the spread of the sampling distribution of the mean from about 6 to 3 to 1.5 minutes, closely tracking 12 divided by the square root of n.
- Both that narrowing and the shift toward a bell shape happened whether the starting population was right skewed like the clinic's wait times or split into two separate humps.
- That pattern failed only when the population had no finite variance, where averaging 100 values did not narrow the spread compared with taking 1 value at a time.
- The same standard error formula held on a second, slower clinic: a predicted spread of exactly 4 minutes against an observed 4.05.

As long as a population has a finite variance and your sample is large enough, the sample mean will follow an approximately normal distribution even when individual measurements do not. Next, you will run the same kind of simulation on other statistics, including the median and a proportion.
