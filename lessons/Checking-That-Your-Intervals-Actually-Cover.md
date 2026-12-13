---
title: "Confidence Intervals and P-Values Lesson 4: Checking that your intervals actually cover"
catalog_blurb: "Measure how often your interval recipe actually contains the truth, not just the label."
description: "A confidence interval's 95% is a claim about the recipe that built it, not about one interval. Simulate thousands of samples to check whether that holds."
keywords: "confidence interval, coverage, coverage probability, z interval, t interval, percentile bootstrap, skewed population, sample size, simulation, standard error, R"
post_type: "LESSON"
curriculum_id: "4.30.4"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-inference"
course_title: "Confidence Intervals and P-Values"
course_lesson: "4"
course_total: "6"
course_landing: "Confidence-Intervals-and-P-Values-Course.html"
course_next: "Standard-Errors-You-Can-Trust.html"
course_prev: "Inference-by-Simulation-Instead-of-Formula.html"
---

=== step === cover
## Checking that your intervals actually cover

Today let's check whether a 95% confidence interval covers the truth 95% of the time, as its label says.

Picture a clinic's walk-in desk, where every patient's wait gets logged in minutes. Most patients wait only a few minutes, but a few wait much longer. That long tail pulls the wait times hard to the right, so they are skewed. Across every patient who could ever walk through that door, the true average wait is 4 minutes.

In real work you would never know that true average ahead of time, and that is why you reach for a confidence interval. But to check whether the 95% label is honest, you need to know the true answer before you build anything.

Draw a small sample of 5 wait times, and build the usual 95% interval for the average wait from it. Now repeat that 60 times, so you have 60 fresh samples of 5 wait times each and 60 intervals. If the 95% label means what it says, only about 3 of those 60 intervals should miss the true average.

Below are 60 such intervals, drawn from a population with the same skew as the clinic's wait times.

::widget ci-coverage {"method":"z","parent":"skew","n":5}

50 of those 60 touch the true value marked on the chart, and 10 miss it. All 60 use the same 95% formula, applied the same honest way. So why did those 10 miss? That is the question you are going to answer.

=== step === concept
## One sample, one interval, and no way to tell if it covers

Some of those sixty intervals missed. Before you ask why, build one confidence interval the usual way, from one sample of the clinic's wait times, so you have something concrete to examine.

```r
# Draw one sample of 5 clinic wait times and build its 95% interval
set.seed(42)
clinic_sample5 <- rexp(5, rate = 0.25)
round(clinic_sample5, 2)

xbar <- mean(clinic_sample5)
se   <- sd(clinic_sample5) / sqrt(5)
ci   <- xbar + c(-1, 1) * qnorm(0.975) * se

round(c(xbar = xbar, se = se, lower = ci[1], upper = ci[2]), 2)
#> [1] 0.79 2.64 1.13 0.15 1.89
#>  xbar    se lower upper 
#>  1.32  0.43  0.47  2.17 
```

Five wait times came back: 0.79, 2.64, 1.13, 0.15, 1.89 minutes. `xbar`, the sample mean, is their average: 1.32 minutes. `se`, the standard error, is how much that average would move around if you kept drawing fresh samples of 5 and recomputing the mean each time: 0.43 here.

To build the interval, you take the sample mean, then add and subtract a margin of error. That margin is `qnorm(0.975)`, the normal distribution's cutoff that leaves 2.5% in each tail, multiplied by the standard error. Because the margin comes from the normal distribution, this kind of interval is called a z interval. Its two ends, 0.47 and 2.17, are `xbar` minus and plus that margin.

Look at where that interval sits: 0.47 to 2.17. The true average wait is 4 minutes, and 4 is well outside that range. You built this interval the honest way, with the correct formula, and it still missed.

[NOTE]
In a real analysis you would never know the true average wait is 4 minutes, which is why you build the interval. So you would never see this miss. The interval 0.47 to 2.17 looks no different from one that does contain the truth.

So one interval cannot tell you whether the recipe behind it is trustworthy. Even an honest recipe misses sometimes, and one interval is only one outcome. You need a way to check the recipe itself.

=== step === concept
## Measuring a recipe instead of trusting its label

One miss proves nothing, because even an honest 95% recipe is allowed to miss sometimes. The question is how often. To answer it, run the same recipe thousands of times against the clinic's known true average, and count how many of the intervals contain that average.

```r
# Measure how often an interval recipe actually covers mu, over many repeated samples
coverage <- function(n, reps, method, mu = 4, rate = 0.25, B = 1000) {
  hits <- replicate(reps, {
    x <- rexp(n, rate = rate)
    xbar <- mean(x)
    se <- sd(x) / sqrt(n)
    if (method == "z") {
      lower <- xbar - qnorm(0.975) * se
      upper <- xbar + qnorm(0.975) * se
    } else if (method == "t") {
      lower <- xbar - qt(0.975, df = n - 1) * se
      upper <- xbar + qt(0.975, df = n - 1) * se
    } else if (method == "boot") {
      boot_means <- colMeans(matrix(sample(x, n * B, replace = TRUE), nrow = n))
      bounds <- quantile(boot_means, c(0.025, 0.975))
      lower <- bounds[1]
      upper <- bounds[2]
    }
    (mu >= lower) && (mu <= upper)
  })
  mean(hits)
}

set.seed(1)
round(coverage(5, 10000, "z"), 3)

set.seed(1)
round(coverage(80, 10000, "z"), 3)
#> [1] 0.809
#> [1] 0.935
```

`coverage()` repeats one recipe `reps` times. Each pass draws a fresh sample of size `n`, builds an interval the way `method` says to, and records `TRUE` in `hits` if the true value `mu` falls between that interval's `lower` and `upper` bound. `mean(hits)` at the end is the share of passes that hit, which is the fraction of intervals that contained the truth.

That fraction is called the recipe's coverage: how often, across many repeated samples, the interval it builds contains the true value.

Run `coverage()` on the z recipe at n = 5, the same recipe and sample size as the single interval from a moment ago, and it covers only 80.9% of the time, not 95%. Push the sample size up to n = 80, and coverage climbs to 93.5%, better, but still short of the label.

[KEY INSIGHT]
A 95% on an interval's label is a claim about its recipe, not a fact you can take on faith. Coverage is how you check that claim: run the recipe many times against a truth you already know, and count the hits. That habit matters more than any single formula.

=== step === widget
## Watching a recipe fail, sixty intervals at a time

Now drive the same kind of widget you saw at the very top: switch the recipe, the population, or the sample size, and watch the count move.

::widget ci-coverage {"method":"z","parent":"skew","n":5}

[NOTE]
The skewed population built into this widget has a true average of 1, not 4, to keep its numbers small. But this population and the clinic's wait times are both exponential, and an exponential distribution keeps the same skew at every scale. Multiply every value by 4, and the mean becomes 4, the margin of error multiplies by 4 too, and whether the true value sits inside the interval does not change. So a hit on the widget's population of mean 1 is a hit on the clinic's wait times of mean 4 as well, and the count carries over exactly.

With the z recipe, the skewed population and n = 5, the count reads 50 of 60, or 83%, short of the 95% the label claims. Switch the top toggle to the bootstrap, keep the same population and n = 5, and the count drops to 48 of 60, or 80%, so the bootstrap does no better than z.

Both counts come from the same sixty samples, read through two different recipes. Neither recipe reaches 95% on samples this small from a skewed population.

=== step === quiz
## Quick check: what does the 95% actually refer to?

You have now seen misses from the interval you built by hand and from the widget just above, where only 50 of 60 intervals covered. Which sentence says what that 95% means?

::quiz {"correct": 1, "gate": true, "difficulty": "intermediate"}
- If the recipe above were run many times on fresh samples, about 95% of the intervals it produced would contain the true value. ::ok Right. The 95% belongs to the recipe run many times, not to any one interval the recipe produces. The widget's sixty intervals and your coverage() counts both show that.
- There is a 95% probability that this particular interval, 0.47 to 2.17, contains the true value. ::no
- A wider interval means more confidence that it contains the true value. ::no Both of these miss it. Once you compute an interval's two endpoints from one sample, they are fixed numbers. The true value is either between them or not, so you have no probability left to attach to that one interval. Width is not coverage either: a wider interval is not automatically more trustworthy. Only its hit rate over many repeats tells you that, which is what the widget and coverage() measured.

=== step === concept
## Why the t interval and the bootstrap do not fully rescue skew

The z interval is not your only recipe. Run the same `coverage()` function on the t interval and on the percentile bootstrap, at the same n = 5, and compare all three side by side.

```r
# Compare the z, t and bootstrap recipes at n = 5, using the same coverage() function
set.seed(1)
z_n5 <- coverage(5, 10000, "z")

set.seed(2)
t_n5 <- coverage(5, 10000, "t")

set.seed(3)
boot_n5 <- coverage(5, 2000, "boot")

round(c(z = z_n5, t = t_n5, boot = boot_n5), 3)
#>     z     t  boot 
#> 0.809 0.882 0.772 
```

The t interval uses the same recipe as z, but takes its margin from the t-distribution instead of the normal. That gives a wider cutoff, which pays for estimating the standard error from the sample instead of knowing it in advance. The percentile bootstrap works differently: you resample the one sample with replacement 1,000 times, recompute the mean on each resample, and take the middle 95% of those 1,000 resampled means as the interval.

Read the three numbers. The t interval reaches 88.2%, better than z's 80.9%, because its wider margin helps. But the percentile bootstrap covers only 77.2%, worse than z.

Why does the bootstrap do worse here? It can only resample the five points you already have. Five points from a population with a long right tail rarely include enough of that tail, and resampling those five cannot rebuild a shape they never captured.

[KEY INSIGHT]
Fixing one broken assumption does not fix an unrelated one. The t interval's wider margin solves the problem of not knowing the standard error in advance. It was never built to solve skew, and it only partly helps with skew by accident. The bootstrap has a separate weakness on samples this small from a skewed population, and neither recipe closes the gap to 95% on its own.

=== step === widget
## Watching coverage climb back toward 95% as the sample grows

You compared the three recipes at a sample of only 5. Does a bigger sample fix the shortfall? Run the z recipe's `coverage()` at five different sample sizes and plot the result.

::widget chart-plotter {"data":[{"x":5,"y":0.809,"fill":"z interval"},{"x":10,"y":0.869,"fill":"z interval"},{"x":20,"y":0.905,"fill":"z interval"},{"x":40,"y":0.928,"fill":"z interval"},{"x":80,"y":0.935,"fill":"z interval"}],"x":"n","y":"coverage","geoms":["point","line"]}

Coverage goes from 80.9% at n = 5 to 86.9% at n = 10, 90.5% at n = 20, 92.8% at n = 40 and 93.5% at n = 80, each from `coverage()` run 10,000 times at that sample size.

The climb is real. But even at n = 80, a sample size most practitioners would call plenty, coverage is still short of the 95% on the label.

That is because the normal approximation behind the z interval improves gradually as the sample grows, not all at once at some fixed size. When the population is skewed, the sample mean is slow to look normal, so coverage recovers slowly too. What counts as "large enough" depends on how skewed the population is, so you cannot rely on one round number.

=== step === quiz
## Quick check: reading a coverage result like a practitioner

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- n = 80 is always enough, since the Central Limit Theorem guarantees the sampling distribution of the mean is close to normal by then. ::no
- At n = 80 the z interval still covers only 93.5%, so check coverage on data shaped like your own population instead of assuming any one sample size is automatically safe. ::ok Right. The climb from 80.9% at n = 5 to 93.5% at n = 80 is real progress, but even the largest sample size here falls short of 95%. That is why you check coverage on data shaped like your own population instead of trusting a round sample size.
- The 1.5-point gap between 93.5% and 95% means there is an arithmetic error somewhere in the coverage() function. ::no Both of these miss it. The Central Limit Theorem does make the z interval's coverage improve as n grows, but the speed depends on how skewed the population is, so no single sample size is "always enough" for every population. The gap is not an arithmetic error either. The 93.5% comes from running the z recipe 10,000 times, and the shortfall appears because the recipe meets a population shape it was not built for.

=== step === tryit
## Your turn: measure a recipe's coverage yourself

You have now run `coverage()` on the z recipe, the t recipe and the bootstrap, each at n = 5. Below is a simplified version built for the bootstrap alone, at a new sample size, n = 10. One line is left as a placeholder for you: the same hit test `coverage()` has used every time so far.

```r
# Finish the hit test: replace NA with TRUE when mu sits between the interval's lower and upper bound
coverage <- function(n, reps, mu = 4, rate = 0.25, B = 1000) {
  hits <- replicate(reps, {
    x <- rexp(n, rate = rate)
    boot_means <- colMeans(matrix(sample(x, n * B, replace = TRUE), nrow = n))
    bounds <- quantile(boot_means, c(0.025, 0.975))
    lower <- bounds[1]
    upper <- bounds[2]
    NA
  })
  mean(hits)
}

set.seed(4)
round(coverage(10, 2000), 3)
```
::check {"regex": "mu\\s*>=\\s*lower\\s*[)]?\\s*&&\\s*[(]?\\s*mu\\s*<=\\s*upper", "gate": true, "difficulty": "intermediate", "ok": "Right: 0.854. That beats the 77.2% the percentile bootstrap covered at n = 5, for the same reason a bigger sample helps the z and t recipes: more data pins the sample closer to the true shape it was drawn from.", "no": "Replace NA with the same hit test coverage() has used every time so far: mu >= lower and mu <= upper, joined with &&."}
::solution
```r
# Percentile-bootstrap coverage at n = 10, hit test filled in
coverage <- function(n, reps, mu = 4, rate = 0.25, B = 1000) {
  hits <- replicate(reps, {
    x <- rexp(n, rate = rate)
    boot_means <- colMeans(matrix(sample(x, n * B, replace = TRUE), nrow = n))
    bounds <- quantile(boot_means, c(0.025, 0.975))
    lower <- bounds[1]
    upper <- bounds[2]
    mu >= lower && mu <= upper
  })
  mean(hits)
}

set.seed(4)
round(coverage(10, 2000), 3)
#> [1] 0.854
```

0.854 is better than the 77.2% the same bootstrap recipe covered at n = 5. Ten points carry more of a skewed population's long right tail than five do, so the resampled intervals land closer to the truth. A bigger sample helps the z and t recipes for the same reason.

=== step === concept
::prose-only the sources are text, not a visual
## References

- [What teachers should know about the bootstrap: resampling in the undergraduate statistics curriculum](https://doi.org/10.1080/00031305.2015.1089789). Hesterberg, T. (2015), The American Statistician, 69(4), 371-386. Treats coverage as the standard way to judge whether an interval recipe, bootstrap or otherwise, is trustworthy.
- [An Introduction to the Bootstrap](https://doi.org/10.1201/9780429246593). Efron, B. and Tibshirani, R. (1993), Chapman and Hall/CRC. The source of the percentile interval you checked for coverage.
- [Bootstrap Confidence Intervals](https://doi.org/10.1214/ss/1032280214). DiCiccio, T. and Efron, B. (1996), Statistical Science, 11(3), 189-228. Compares the percentile interval against other bootstrap recipes built to correct for exactly the kind of shortfall you measured.
- [All of Statistics](https://doi.org/10.1007/978-0-387-21736-9). Wasserman, L. (2004), Springer, Chapter 6 (confidence intervals) and Chapter 8 (the bootstrap). The formal treatment behind every recipe you compared.

=== step === complete
## The habit, and what to do with it

Every coverage check you ran used the same three ingredients: a recipe for building an interval, a population with a known true value to simulate from, and a count of how often the interval contained that value over many repeats.

Here is what those three ingredients showed on the clinic's wait times. The z recipe covered only 80.9% of the time at a sample of 5, far short of its 95% label. The t recipe reached 88.2%, only a partial fix, because its wider margin pays for not knowing the standard error in advance, which is a separate problem from skew. The percentile bootstrap covered only 77.2%, worse than z, because five points from a long right tail rarely carry enough of that tail to rebuild it by resampling. Growing the sample helped the most: the z recipe climbed to 93.5% at n = 80, and even that fell short of 95%.

One rule comes out of those four numbers. Skew costs a small sample more coverage than switching to any single textbook recipe can win back, and the bootstrap is not an automatic cure. To know whether a recipe is trustworthy on data shaped like yours, build it, run it against a known truth thousands of times, and count the hits.

In the next lesson, you will learn what to do when the standard error itself, not just the interval recipe, cannot be trusted.
