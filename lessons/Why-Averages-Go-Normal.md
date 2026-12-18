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

Priya runs the front desk at a walk-in clinic, logging how many minutes each patient waits between check-in and seeing the doctor. Below are the wait times for 20 patients from one morning.

Switch between `bar` (patient by patient) and `histogram` (grouped by wait length) to inspect the shape of those individual waits.

::widget chart-plotter {"data":[{"x":"P1","y":2.4},{"x":"P2","y":7.9},{"x":"P3","y":3.4},{"x":"P4","y":0.5},{"x":"P5","y":5.7},{"x":"P6","y":17.6},{"x":"P7","y":3.8},{"x":"P8","y":4.9},{"x":"P9","y":14.3},{"x":"P10","y":8.6},{"x":"P11","y":16.1},{"x":"P12","y":28.9},{"x":"P13","y":1.2},{"x":"P14","y":0.7},{"x":"P15","y":15},{"x":"P16","y":3.7},{"x":"P17","y":5.7},{"x":"P18","y":7.5},{"x":"P19","y":14.9},{"x":"P20","y":4.4}],"geoms":["bar","histogram"],"x":"patient","y":"wait_minutes","code":{"bar":"ggplot(clinic, aes(factor(patient), wait_minutes)) +\n  geom_col()","histogram":"ggplot(clinic, aes(wait_minutes)) +\n  geom_histogram(bins = 8)"}}

Most patients wait only a few minutes, while a handful wait much longer, one even past 28 minutes. That stretched tail to the right makes the distribution **right skewed**, a common shape in wait times, incomes, and gaps between support calls.

Now suppose you average the wait times across a group of patients instead of looking at one person at a time. Those group averages behave very differently from the raw waits above: as the group size grows, they settle into a symmetric bell curve. That pattern is the **central limit theorem**, and you will test it directly by simulation.

=== step === concept
## The population we start from

Priya's 20 patients are one small **sample**. To study the clinic's wait times in general, you need the full **population** behind them: every patient who could walk in.

Wait times like these are often modelled with the **exponential distribution**, which describes how long you wait when events occur at a steady average rate, such as a bus arriving or a patient being called in. Its single rate parameter sets both its center and its spread: for Priya's clinic, the population has a mean of 12 minutes and, for this distribution, a standard deviation of 12 minutes as well.

Draw 2,000 wait times from this model in R, plot their histogram, and check whether the simulated mean and standard deviation match those two numbers.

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

`rexp(2000, rate = 1/12)` draws 2,000 wait times from the exponential distribution, using 1 divided by 12 because the mean is always 1 divided by the rate.

The histogram reproduces the same right skew seen in Priya's 20 patients: a tall bar near 0 minutes and a long tail to the right. Both `mean()` and `sd()` land near 12, matching the population settings.

[NOTE]
From here on, `rexp(n, rate = 1/12)` is how we draw n wait times from the clinic's population.

=== step === concept
## One sample, one average, and what happens if you repeat it

In practice, Priya never sees the whole population. She only sees the patients who walk in on a given morning, so suppose she records 4 wait times and averages them.

Draw 4 wait times and calculate their mean.

```r
# Draw one small sample of 4 patients and compute its mean
set.seed(2)
sample1 <- rexp(4, rate = 1/12)
round(sample1, 1)
#> [1] 22.4  4.9  1.8 20.8
round(mean(sample1), 2)
#> [1] 12.44
```

That average, 12.44 minutes, is the **sample mean** for those 4 patients.

Draw a second, independent group of 4 patients and average their wait times too.

```r
# Draw a second, independent sample of 4 patients and compute its mean
set.seed(3)
sample2 <- rexp(4, rate = 1/12)
round(sample2, 1)
#> [1] 20.8  7.4 14.8 12.0
round(mean(sample2), 2)
#> [1] 13.75
```

The second group averages 13.75 minutes instead of 12.44, even though both came from the same clinic at the same sample size. Because each sample captures different patients, the sample mean itself varies from one sample to the next.

=== step === concept
## Building the sampling distribution of the mean with replicate()

Two samples already gave two different means, so two tries cannot show the full spread of values a 4-patient mean can take. To see the whole pattern, use `replicate()` to run the same code repeatedly and collect every result in one vector.

Repeat the 4-patient draw 2,000 times and plot the 2,000 means it produces.

```r
# Repeat the 4-patient sample 2000 times, and keep the mean from each one
set.seed(4)
means4 <- replicate(2000, mean(rexp(4, rate = 1/12)))
hist(means4, breaks = 30, main = "2,000 means, each from 4 patients", xlab = "minutes")
```

`means4` holds 2,000 sample means, one for each simulated group of 4 patients. Their distribution is called the **sampling distribution of the mean**: the distribution of averages you get across repeated samples of the same size.

Compare this histogram with the earlier population histogram. Even though every value comes from the same clinic, the means are less lopsided and sit inside a narrower range of minutes.

=== step === concept
## Raising n tightens and smooths it further

Averaging 4 patients at a time narrowed the spread, so larger groups should narrow it further.

Build `means16` and `means64` by averaging 16 and 64 patients across 2,000 repeats each, then plot all three histograms on the same horizontal scale to compare their widths directly.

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

Each panel is tighter and more symmetric than the one before it. By n = 64, the distribution forms a nearly symmetric bell even though every draw still came from the same right-skewed clinic.

Measure the standard deviation of each set of sample means and compare those spreads with the formula's prediction.

```r
# Compare the observed spread of each set of means to sigma divided by the square root of n
c(n4 = round(sd(means4), 2), n16 = round(sd(means16), 2), n64 = round(sd(means64), 2))
#>   n4  n16  n64
#> 5.97 2.99 1.54
c(n4 = round(12 / sqrt(4), 2), n16 = round(12 / sqrt(16), 2), n64 = round(12 / sqrt(64), 2))
#>  n4 n16 n64
#> 6.0 3.0 1.5
```

The observed spreads of the 2,000 means, 5.97 at n = 4, 2.99 at n = 16, and 1.54 at n = 64, closely match the second row: 12 divided by the square root of n. That spread of the sampling distribution is the **standard error**, equal to the population standard deviation divided by the square root of the sample size.

Notice how much n had to grow to halve the spread. Increasing n 4 times from n = 4 to n = 16 cut the spread from about 6 to 3, and another 4 times increase from n = 16 to n = 64 cut it from 3 to 1.5.

Because the formula divides by the square root of n, cutting the standard error in half always takes a sample 4 times as large, rather than 2 times as large. At n = 256, 4 times larger than 64, the formula predicts 0.75 minutes, half of 1.5.

=== step === widget
## Narrowing the sampling distribution with a slider

Next, use the interactive simulator below, built to run far more repeats than this page can print. It draws its own skewed population every time it loads, shaped like the clinic wait times on a smaller scale.

The left panel shows that skewed population, and the right panel shows the sampling distribution of its mean starting at n = 5.

::widget clt-sampler {"parent": "skew", "n": 5}

This population has a standard deviation of 1, so the formula predicts a spread of 1 divided by the square root of 5, about 0.447. The readout reports 0.450, with the small gap reflecting random variation across 1,200 repeats.

At n = 5, the right panel is still slightly lopsided, though much narrower than the population on the left. Drag the slider toward 100 to watch the bars tighten around the green normal curve, even while the left panel stays skewed.

Drag the slider back down to n = 1: the average of a single draw is just that draw itself, so the right panel returns to the skewed population shape.

=== step === quiz
## Quick check: how the standard error changes with n

Check your intuition on the clinic results before moving to a new population. When n rose from 16 to 64 (a factor of 4), the standard error moved from 3.0 minutes to 1.5 minutes. What happened to the standard error?

::quiz {"correct": 1, "gate": true, "difficulty": "beginner"}
- It is cut in half, because the standard error is the population's standard deviation divided by the square root of n, and the square root of 4 is 2. ::ok Right. Increasing n by a factor of 4 (from 16 to 64) shrinks the standard error by the square root of 4, which is 2, cutting it in half from 3.0 to 1.5 minutes.
- It is cut to a quarter, matching the factor of 4 that n itself rose by. ::no
- It stays the same, because the central limit theorem is about the sampling distribution becoming bell shaped, not about how spread out it is. ::no The shape becoming bell-like and the spread shrinking both happen as n grows, so the standard error changes with n. Going from 16 to 64 multiplies n by 4, so the standard error drops by the square root of that factor, from 3.0 to 1.5.

=== step === widget
## Shape does not matter: a two-humped population folds into a bell too

Now try a population that looks nothing like the clinic's: two separate humps, such as measurements from children and adults combined without group labels. The left panel shows that two-humped population, and the right panel averages 10 draws at a time.

::widget clt-sampler {"parent": "bimodal", "n": 10}

Even though the population on the left has two clear peaks, the averages of 10 draws on the right already form a single bell. Each sample of 10 mixes values from both humps, so their averages land in the middle between the peaks rather than staying split at the ends.

This population's standard deviation is the square root of 2.5, about 1.58, so the formula predicts a spread of the square root of 2.5 divided by the square root of 10, or 0.5. The readout shows an observed spread of 0.496, matching the formula closely.

Drag the slider down to n = 1 and the two humps return, because the mean of a single draw is just that draw from one hump or the other. Slide back up and the two humps merge into a bell well before n = 30, settling faster than the skewed clinic population did.

=== step === widget
## When averaging does not help: a population with no finite variance

Next is a population with a **heavy tail**, similar to some real financial returns. The left panel shows that heavy-tailed population, and the right panel averages 100 draws at a time.

::widget clt-sampler {"parent": "heavy", "n": 100}

With a Cauchy-like heavy tail, extreme values occur often enough that the population has neither a finite mean nor a **finite variance**. No matter how far out you look, enough probability sits in the tails that the usual spread formula never settles on a fixed number.

Because no standard deviation exists to report, the readout shows the interquartile range (labeled middle half), which is 2.07 at n = 100, and 117 of the 1,200 means fall outside the plotted window. Drag the slider to n = 1 and 121 of the 1,200 values fall outside that same window, so averaging 100 values instead of 1 narrowed nothing.

That exposes the condition the central limit theorem requires: the population must have a finite variance. Wait times and most everyday measurements meet that condition, whereas extreme Cauchy-like heavy-tailed returns do not, and no amount of averaging fixes a missing variance.

=== step === concept
## What the central limit theorem actually says, and why it matters

Those three populations show both when sample means turn bell shaped and the one condition that controls it. Follow the three-step sequence below.

::widget process-flow {"steps":[{"title":"Any finite-variance population","sub":"skewed, two-humped, or flat, with mean mu and spread sigma"},{"title":"Average n independent draws","sub":"repeat across many samples of size n"},{"title":"Normal bell curve emerges","sub":"centred at mu with standard error sigma divided by sqrt(n)"}]}

[KEY INSIGHT]
For any population with a finite variance, mean mu, and standard deviation sigma, the distribution of the sample mean approaches a **normal distribution** (a symmetric bell curve) centred at mu with standard error sigma divided by the square root of n as the sample size n grows. This **central limit theorem** holds regardless of the original population's shape.

Back at Priya's clinic, a single patient's wait time is right skewed, yet the average wait across a large enough group is approximately normal, centred at 12 minutes, with a spread that shrinks as sample size grows.

That is why many statistical methods can assume the sample mean is approximately normal even when the raw data is skewed: the assumption rests on sample size and finite variance.

=== step === quiz
## Practice: a new population, same reasoning

Apply that condition to a population you have not simulated yet. Suppose a volatile stock has daily percentage returns with a heavy tail like the heavy-tailed population above, and you average 1,000 daily returns at once. What happens to the spread of that average?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Averaging still does not help, because a Cauchy-like heavy-tailed population like this one has no finite variance or finite mean for the standard error formula to shrink. ::ok Right. Both the bell shape and the shrinking spread require a finite variance, and a Cauchy-like return series lacks even a finite mean. No amount of averaging narrows the spread, just as the heavy-tailed simulator showed at n = 100.
- Any sample size eventually gives a bell curve, since the central limit theorem applies to every population given enough n. ::no
- n = 1,000 is simply too small, and a larger n would finally narrow the spread. ::no The central limit theorem applies only when the population has a finite variance; increasing n helps only after that condition is met. Because a heavy-tailed return series has no finite variance, no sample size narrows its spread. Population shape alone never stopped the bell curve from forming, as the two-humped population showed, whereas a missing variance always does.

=== step === tryit
## Your turn: check the formula on a new clinic

A second clinic across town also has right-skewed wait times, with a mean and standard deviation of 20 minutes each, modelled by `rexp(1, rate = 1/20)`.

Simulate the sampling distribution of the mean for n = 25 patients across 2,000 repeats, then compare its spread with the standard error formula.

```r
# A second clinic's wait times: mean and sd both 20 minutes, from rexp(1, rate = 1/20)
# Build the sampling distribution of the mean at n = 25 patients, repeated 2000 times,
# then compare its spread to 20 divided by the square root of 25.
# Two lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*(?:^|\\n)[^#\\n]*replicate\\s*[(]\\s*2000(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*mean\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*rexp\\s*[(]\\s*25(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*rate\\s*=\\s*1\\s*/\\s*20(?![0-9.]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*sd\\s*[(])(?=[\\s\\S]*(?:^|\\n)[^#\\n]*sqrt\\s*[(])", "gate": true, "difficulty": "intermediate", "ok": "Right: your simulated spread lands near 4, matching 20 divided by the square root of 25 (4.05 with set.seed(7)). The formula holds on the slower clinic too.", "no": "Build the sampling distribution the same way means4, means16 and means64 were built using replicate(2000, mean(rexp(25, rate = 1/20))), then check sd() against 20 / sqrt(25)."}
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

Your simulations demonstrated four main results:

- Averaging 4, 16, and 64 patients at a time narrowed the spread of the sampling distribution from about 6 to 3 to 1.5 minutes, tracking 12 divided by the square root of n exactly.
- That narrowing and the shift toward a bell curve appeared whether the starting population was right skewed like the clinic's wait times or split into two separate humps.
- The rule breaks down when a population has no finite variance: averaging 100 values at a time narrowed nothing compared with taking 1 value at a time.
- On the slower second clinic, the formula predicted a spread of 4 minutes against a simulated 4.05.

Whenever a statistical method assumes a sample mean is approximately normal, it requires two conditions: a large enough sample and a population with finite variance. Next in this course, you will use the same simulation approach on other statistics, including a median and a proportion.
