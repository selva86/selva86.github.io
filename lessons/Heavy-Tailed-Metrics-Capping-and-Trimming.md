---
title: "Experiment Sensitivity Lesson 3: Heavy-Tailed Metrics: Capping and Trimming"
catalog_blurb: "How a handful of extreme values break a confidence interval, and what to do."
description: "Thorncastle's whale players make its revenue per user so skewed that the usual n = 30 rule fails, until capping or trimming buys back a trustworthy interval."
keywords: "heavy-tailed distribution, skewness, central limit theorem, sample size, capping, trimming, winsorization, variance reduction, A/B testing sensitivity"
post_type: "LESSON"
curriculum_id: "3.50.3"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "3"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "CUPED-Pre-Period-Data-as-a-Covariate.html"
course_prev: "Triggering.html"
---

=== step === cover
## Heavy-Tailed Metrics: Capping and Trimming

Today let's understand what happens to a confidence interval when nearly all of a metric's value sits on a tiny handful of rows, and what you can do about it.

Thorncastle is a mobile game that measures revenue per user: how much each player spends in their first week after installing the game. Most players spend nothing. A few spend a little. And a handful, the players the free-to-play business calls "whales", spend a lot.

The histogram below groups a small sample of Thorncastle's players by how much each one spent in their first week.

::widget chart-plotter {"data":[{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":0},{"x":5},{"x":5},{"x":50},{"x":50},{"x":2000}],"geoms":["histogram"],"x":"revenue","y":"count","code":{"histogram":"ggplot(players, aes(revenue)) +\n  geom_histogram(bins = 8)"}}

Almost every bar sits at the far left, at zero. But one player sits so far to the right that the chart barely has room for the rest on the same axis. That one player is the problem you will deal with today.

=== step === concept
## Thorncastle's revenue per user: mostly zero, a few far out

Thorncastle tracked 10,000 players over their first week after install, split into four tiers by how much each one paid:

- 9,000 players, 90% of them, paid nothing
- 900 players, 9%, paid \$5
- 90 players, 0.9%, paid \$50
- 10 players, just 0.1% of the total, paid \$2,000 each

Those last ten are the whales: a tiny slice of the player base that still accounts for most of the money coming in.

Build that population in R from the same four tiers and see what it adds up to.

```r
# Build Thorncastle's revenue-per-user population from its four tiers
revenue <- c(rep(0, 9000), rep(5, 900), rep(50, 90), rep(2000, 10))
length(revenue)
sum(revenue)
mean(revenue)
#> [1] 10000
#> [1] 29000
#> [1] 2.9
```

`revenue` now holds one value for every one of the 10,000 players. It sums to \$29,000, so dividing by the 10,000 players gives a mean of \$2.90 per player. That \$2.90 is the true mean of Thorncastle's revenue per user, the number any experiment on this metric would be trying to estimate.

=== step === concept
## Heavy-tailed: when the standard deviation dwarfs the mean

That \$2.90 mean looks like an easy number to pin down. Run `sd()` on the same `revenue` vector to see how spread out the data is around it.

```r
# How spread out is Thorncastle's revenue around its mean?
round(sd(revenue), 2)
#> [1] 63.38
```

The standard deviation is about \$63.38, over twenty times the \$2.90 mean. The ten whale players cause almost all of that: take them out and the rest of the data barely varies.

A distribution whose standard deviation dwarfs its mean like this is called heavy-tailed.

Skewness measures how lopsided a distribution is. It is computed from the cubed distance of every value from the mean:

$$\text{skewness} = \frac{\text{mean of }(x - \bar{x})^3}{s^3}$$

Here \(x\) is a single player's revenue, \(\bar{x}\) is the mean revenue, and \(s\) is the standard deviation. Cubing keeps the sign, so values far above the mean, like a \$2,000 whale, push skewness up, while in a symmetric population the positive and negative cubes cancel out to zero.

Write that formula as a function and run it on Thorncastle's revenue.

```r
# Thorncastle's own skewness: how lopsided is this population?
skewness <- function(x) {
  centred <- x - mean(x)
  mean(centred^3) / sd(x)^3
}
round(skewness(revenue), 2)
#> [1] 31.29
```

Thorncastle's revenue per user has a skewness of about 31.3. A perfectly symmetric population, like a normal distribution, has a skewness of 0. An ordinary right-skewed metric, like how long people wait in a queue, usually sits around 2. Thorncastle's revenue is more than fifteen times as lopsided as that.

=== step === widget
## What the textbook central limit theorem predicts, on a milder skew

A skewness this large should worry you. First, see what the textbook central limit theorem predicts for a population skewed far less than Thorncastle's.

The widget below starts on a population with a hard right skew, skewness around 2, the same shape as waiting times or incomes. The sample size is already set to 30.

::widget clt-sampler {"parent": "skew", "n": 30}

At n = 30, the right panel shows the distribution of the sample mean, and it already sits snugly against the normal curve the theorem predicts. That is the central limit theorem at work: average enough values, and the sample mean settles into a normal shape, however skewed the original population was.

But that widget's population has a skewness of about 2. Thorncastle's revenue per user has a skewness of about 31. Does the same prediction hold at the same n = 30, on a population skewed fifteen times more?

=== step === quiz
## Quick check: a little skew versus a lot

A different metric at a different company has a skewness of about 35, far beyond the skewness of 2 you just watched settle down nicely at n = 30.

Is n = 30 enough for the sampling distribution of this metric's mean to look normal?

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- Yes, n = 30 is already the standard large enough sample size for any population, however skewed ::no
- Yes, as long as the mean of the new metric stays a positive number ::no
- No, a metric skewed this much more than the widget's own population needs a sample far larger than n = 30 before its sampling distribution of the mean looks normal ::ok Right. The widget's population had a skewness of about 2, and even that only looked normal by n = 30. A skewness of 35 is a different order of magnitude, and n = 30 does not fix that.
- No, but only because the skewness of 35 itself would first need to be brought down before n = 30 can be trusted ::no No single sample size is large enough for every population: n = 30 works only because most real metrics are not this skewed. A positive mean says nothing about how lopsided a distribution is. And skewness is a property of the data, not a number you tune before trusting a sample size. A population skewed this far beyond the widget's needs a sample size that matches its skew.

=== step === concept
## Simulating Thorncastle's own sampling distribution of the mean

Thorncastle's revenue per user has a skewness of about 31, fifteen times the widget's population. To find out whether Thorncastle's sampling distribution of the mean is close to normal at an ordinary sample size, build that sampling distribution directly: draw samples from the four tiers and average each one.

Watch one thing while that runs. Only 0.1% of players are whales, so catching one in any single draw is rare. And when a sample misses every whale, the \$2,000 a whale would have contributed is missing from the sample mean.

Draw 2,000 samples at n = 30, n = 100, and n = 3,000, and for each size record how often at least one whale turns up and how much the resulting means swing around.

```r
# How often does a sample catch a whale, and how much does catching
# one swing the sample mean, at n = 30, 100, and 3,000?
simulate_n <- function(n, seed) {
  set.seed(seed)
  samples <- replicate(2000, sample(c(0, 5, 50, 2000), n, replace = TRUE,
    prob = c(0.9, 0.09, 0.009, 0.001)))
  means <- colMeans(samples)
  whales <- colSums(samples == 2000)
  c(share_caught = mean(whales > 0), formula = 1 - 0.999^n,
    sd_means = sd(means), mean_whales = mean(whales), max_whales = max(whales))
}
round(simulate_n(30, seed = 101), 3)
round(simulate_n(100, seed = 102), 3)
round(simulate_n(3000, seed = 103), 3)
#> share_caught      formula     sd_means  mean_whales   max_whales
#>        0.025        0.030       10.810        0.026        2.000
#> share_caught      formula     sd_means  mean_whales   max_whales
#>        0.105        0.095        6.456        0.108        2.000
#> share_caught      formula     sd_means  mean_whales   max_whales
#>        0.949        0.950        1.145        2.987       10.000
```

At n = 30, only 2.5% of the 2,000 simulated samples caught a whale, close to the 3.0% that the formula `1 - 0.999^30` predicts. Each of the 30 draws has a 0.1% chance of landing on a whale, so the chance that none of them do is \(0.999^{30}\), and the chance that at least one does is 1 minus that.

The 2,000 sample means have a standard deviation of about \$10.81, and almost all of it comes from that rare 2.5%. Most samples miss every whale and land near the low end. The few that catch one or two spike far above it.

Push n up to 100, the clt-sampler widget's maximum, and the catch rate only rises to 10.5%. Nine samples out of ten still miss every whale. The spread of the means falls to \$6.46, still enormous next to the \$2.90 true mean.

Even at n = 3,000, ten times bigger than any sample size the widget lets you try, 94.9% of samples catch at least one whale. But the number of whales still bounces between 0 and 10, averaging about 3. The standard deviation of the means is down to \$1.14, which is still about 40% of the true mean.

You do not need a huge sample to include a whale. You need one for the number of whales to stop varying from one sample to the next, and that is a far harder bar to clear.

=== step === concept
## Trimming: dropping the extreme values outright

You can tame a metric like this by throwing away the extreme values before you compute anything. This is called trimming.

Drop Thorncastle's ten whale players from the revenue vector and see what is left.

```r
# Drop the ten $2,000 players entirely and see what trimming costs
trimmed <- revenue[revenue < 2000]
length(trimmed)
round(mean(trimmed), 2)
round(mean(trimmed) - mean(revenue), 2)
round(sd(trimmed), 2)
#> [1] 9990
#> [1] 0.9
#> [1] -2
#> [1] 4.9
```

Dropping those ten rows leaves 9,990 players and a mean of about \$0.90, against the true \$2.90. That is a bias of about -\$2.00, or about -69%. Trimming reduces the spread, but it also throws away part of the revenue the metric is meant to measure. In exchange, the standard deviation falls from \$63.38 to about \$4.90, well under a tenth of what it was.

=== step === concept
## Capping: holding every value to a ceiling instead

Trimming deletes rows. Capping keeps every player in the data but holds each value to a chosen ceiling instead of letting it run free. With a ceiling of \$500, any player who paid more than \$500 is counted as having paid \$500.

Cap every value in Thorncastle's revenue vector at \$500 and compare the result with trimming.

```r
# Cap every value at $500 instead of dropping the whales
capped500 <- pmin(revenue, 500)
round(mean(capped500), 2)
round(mean(capped500) - mean(revenue), 2)
round(sd(capped500), 2)
#> [1] 1.4
#> [1] -1.5
#> [1] 16.52
```

`capped500` still holds all 10,000 players, but every one of the ten whales now reads \$500 instead of \$2,000. The mean is \$1.40, a bias of -\$1.50, or about -52%. That bias is smaller than trimming's -69%, because capping keeps part of what each whale paid instead of discarding it. The standard deviation falls to about \$16.52, which is higher than trimming's \$4.90, because a capped whale still pulls harder on the data than a trimmed one, who is gone.

=== step === widget
## Capping's distribution, before and after

A pair of numbers is one way to see what capping did. A picture is another.

The boxplot below places the same small sample of Thorncastle players twice: once raw, and once with every value capped at \$500.

::widget chart-plotter {"data":[{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":0},{"x":"Raw","y":5},{"x":"Raw","y":5},{"x":"Raw","y":50},{"x":"Raw","y":50},{"x":"Raw","y":2000},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":0},{"x":"Capped","y":5},{"x":"Capped","y":5},{"x":"Capped","y":50},{"x":"Capped","y":50},{"x":"Capped","y":500}],"geoms":["boxplot"],"x":"version","y":"revenue","code":{"boxplot":"ggplot(players, aes(version, revenue)) +\n  geom_boxplot()"}}

In the raw version, the one whale sits so far above the box that the rest of the sample is squashed into a thin line near the bottom. In the capped version, that same player's value is pulled down to \$500, and the whisker above the box sits closer to everyone else. Nothing else about the sample changed: only that one ceiling moved the most extreme value in.

=== step === concept
## Pricing the trade: bias against the sample size it buys back

Both techniques traded some bias for a smaller standard deviation. What matters is how much that smaller standard deviation is worth. A required sample size scales with variance, the square of the standard deviation, not with the standard deviation. Cut the standard deviation in half, and a test needs only a quarter as many samples for the same precision.

Put the raw, capped, and trimmed numbers side by side, and work out how many times fewer samples each technique needs for the same precision.

```r
# Price each technique: its bias against the true mean, and the sample
# size multiple its smaller standard deviation buys back
sd_raw <- sd(revenue)
sd_capped <- sd(capped500)
sd_trimmed <- sd(trimmed)
summary_table <- data.frame(
  technique = c("Raw", "Capped at $500", "Trimmed top 0.1%"),
  mean = round(c(mean(revenue), mean(capped500), mean(trimmed)), 2),
  bias = round(c(0, mean(capped500) - mean(revenue), mean(trimmed) - mean(revenue)), 2),
  sd = round(c(sd_raw, sd_capped, sd_trimmed), 2),
  sample_size_multiple = round((sd_raw / c(sd_raw, sd_capped, sd_trimmed))^2, 1)
)
summary_table
#>          technique mean bias    sd sample_size_multiple
#> 1              Raw  2.9  0.0 63.38                  1.0
#> 2   Capped at $500  1.4 -1.5 16.52                 14.7
#> 3 Trimmed top 0.1%  0.9 -2.0  4.90                167.6
```

Capping at \$500 needs about 14.7 times fewer samples than the raw metric for the same precision, and costs a \$1.50 bias, about -52%. Trimming the top 0.1% needs about 167.6 times fewer samples and costs a \$2.00 bias, about -69%. Trimming buys back far more sample size but costs more bias, and it discards the genuine revenue those ten whales spent. Which trade is worth making depends on whether you can live with the bias for the question you are trying to answer.

=== step === quiz
## Closing quiz: capping, trimming, or neither

A different product tracks sessions per user. This metric is only mildly right skewed, with a skewness of about 1.8 and no whale-like outliers, and it already looks close to normal by a few hundred users.

Should you cap it, trim it, or do neither?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- Neither capping nor trimming is needed here. The skew is mild enough that a practical sample size already makes the naive interval trustworthy, the same thing the clt-sampler widget already showed on an ordinary right skew ::ok Right. A skewness of 1.8 is close to the widget's population, which already looked normal well within a practical sample size. Capping or trimming a metric that does not need it adds bias and buys nothing.
- Cap this metric too, since any right-skewed metric benefits from capping regardless of how mild the skew is ::no
- Trimming never introduces bias, only capping does, so trimming is always the safer choice ::no
- Capping always beats trimming because it keeps more data points ::no Three of these reach for a technique this metric does not need, or get the trade-off backwards. Capping and trimming both accept some bias in exchange for a smaller required sample size, and that trade is only worth making when the skew is severe enough to need it, the way Thorncastle's whales were. Trimming introduces bias too, and in Thorncastle's numbers it introduces more than capping, not less. And keeping more rows is not the same as keeping more precision.

=== step === tryit
## Your turn: price a new cap

You have seen what capping at \$500 costs and buys. Now price a different ceiling yourself.

```r
# revenue already holds all 10,000 Thorncastle players.
# Cap every value at $1,000 instead of $500, then print the mean,
# the bias against the true mean, and the standard deviation.
# Four lines. Press Check when you have them.
```
::check {"regex": "pmin[(][\\s\\S]*1000", "gate": true, "difficulty": "intermediate", "ok": "Right: capping at 1,000 instead of 500 gives a mean of 1.90, a bias of -1.00 (about -34%), and a standard deviation of about 31.96. That cut in the standard deviation is smaller than capping at 500 gave, because a higher ceiling keeps more of what each whale paid.", "no": "Cap every value in revenue at 1000 with pmin(revenue, 1000), store it as cap1000, then print mean(cap1000), the bias against mean(revenue), and sd(cap1000)."}
::solution
```r
# Cap every value at $1,000 instead of $500
cap1000 <- pmin(revenue, 1000)
mean(cap1000)
mean(cap1000) - mean(revenue)
round(sd(cap1000), 2)
#> [1] 1.9
#> [1] -1
#> [1] 31.96
```

Capping at \$1,000 gives a mean of \$1.90, a bias of -\$1.00 (about -34%), and a standard deviation of about \$31.96. That ceiling keeps more of each whale's \$2,000 than \$500 did, so the bias is smaller, but the standard deviation is higher, because a shallower cut buys back less variance reduction than the sharper \$500 ceiling did.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://doi.org/10.1017/9781108653985). Cambridge University Press. Chapter 18, "Variance Estimation and Improved Sensitivity: Pitfalls and Solutions," the general reference for the variance-reduction techniques, capping among them, that you applied to Thorncastle's revenue.
- Tukey, J.W., and McLaughlin, D.H. (1963). Less Vulnerable Confidence and Significance Procedures for Location Based on a Single Sample: Trimming and Winsorizing. Sankhya A, 25, 331-352. The original statistical treatment of trimming and winsorizing, the two techniques you applied to Thorncastle's revenue per user.
- Wang, J., and Burke, P. (2019). [Measuring Average Treatment Effect from Heavy-tailed Data](https://arxiv.org/abs/1905.09252). arXiv:1905.09252. An eBay study of winsorization on real heavy-tailed spending data, the setting Thorncastle's revenue per user is modeled on.
- Aziz et al. (2025). [Sample Size Requirements for the Central Limit Theorem for Skewed Distributions: A Simulation Study](https://ejournal.um.edu.my/index.php/JOSMA/article/view/63192). Journal of Statistical Modelling and Analytics, 7(2), 16-31. A simulation study finding that distributions with skewness past about 2.5 may already need samples well over 100, the same conclusion you reached by simulating Thorncastle's revenue per user.

=== step === complete
## Recap: what buys back a naive interval on a heavy-tailed metric

Thorncastle's revenue per user has a true mean of \$2.90 and a standard deviation of \$63.38, over twenty times the mean. Ten whale players out of 10,000 drive almost all of that spread. Thorncastle's skewness, about 31, is more than fifteen times higher than the ordinary right-skewed population the clt-sampler widget showed settling into a normal shape by n = 30.

When you simulated Thorncastle's sampling distribution of the mean, you saw why that skew defeats the textbook rule: a sample of 30 catches a whale only 2.5% of the time, a sample of 100 only 10.5% of the time, and even a sample of 3,000 leaves the number of whales caught bouncing from one sample to the next.

Trimming the top 0.1% and capping at \$500 each bought back a smaller standard deviation, and with it a smaller sample size for the same precision. The price was bias: -\$2.00 for trimming and -\$1.50 for capping. Neither technique is free, and neither is automatically the right call. For any metric, ask the question you asked of Thorncastle's: how skewed is it, and what would each technique cost and buy back?
