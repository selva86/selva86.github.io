---
title: "Experiment Sensitivity Lesson 1: Variance and Statistical Sensitivity"
catalog_blurb: "The three levers that decide whether an A/B test can detect its own lift."
description: "Alderbrook tests a $2 revenue lift that barely clears the usual significance cutoff, and this lesson shows how traffic, variance and the split each move it."
keywords: "standard error, z-statistic, statistical significance, sample size, variance reduction, A/B testing, revenue per visitor, traffic split, detectability"
post_type: "LESSON"
curriculum_id: "3.50.1"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "1"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "Triggering.html"
course_prev: ""
---

=== step === cover
## Variance and Statistical Sensitivity

Today let's understand why a $2.00 lift can be perfectly real and still nearly invisible in the data, and what actually decides whether a test can find it.

Alderbrook is an online retailer that just redesigned its product page, and ran it as an A/B test against the current page. The metric it tracked was revenue per visitor: how much each visitor spends on average, whether they buy anything or not. Control saw the current page and Treatment saw the redesign, and Treatment's average revenue per visitor came in at $66.00 against Control's $64.00, a lift of $2.00.

On its own, $2.00 sounds small. Before deciding whether it actually is, look at what any one visitor's own revenue looks like in each arm, not just the two averages.

Below is a small simulated snapshot of 150 visitors in each arm: switch between the histogram and the boxplot to see how much the two arms overlap.

::widget chart-plotter {"data":[{"x":"Control","y":111.19},{"x":"Control","y":101.6},{"x":"Control","y":101.07},{"x":"Control","y":236.54},{"x":"Control","y":44.09},{"x":"Control","y":69.15},{"x":"Control","y":14.93},{"x":"Control","y":59.83},{"x":"Control","y":67.02},{"x":"Control","y":9.11},{"x":"Control","y":14.36},{"x":"Control","y":96.32},{"x":"Control","y":11.42},{"x":"Control","y":22.8},{"x":"Control","y":146.81},{"x":"Control","y":111.9},{"x":"Control","y":11.24},{"x":"Control","y":226.21},{"x":"Control","y":28},{"x":"Control","y":111.06},{"x":"Control","y":26.8},{"x":"Control","y":24.91},{"x":"Control","y":68.49},{"x":"Control","y":44.26},{"x":"Control","y":47.31},{"x":"Control","y":53.7},{"x":"Control","y":14.89},{"x":"Control","y":12},{"x":"Control","y":77.17},{"x":"Control","y":14.43},{"x":"Control","y":147.82},{"x":"Control","y":3.1},{"x":"Control","y":9.79},{"x":"Control","y":57.99},{"x":"Control","y":75.87},{"x":"Control","y":58.16},{"x":"Control","y":103.97},{"x":"Control","y":71.26},{"x":"Control","y":51.77},{"x":"Control","y":49.07},{"x":"Control","y":77.02},{"x":"Control","y":449.37},{"x":"Control","y":52.89},{"x":"Control","y":27.95},{"x":"Control","y":57.41},{"x":"Control","y":134.07},{"x":"Control","y":125.29},{"x":"Control","y":52.79},{"x":"Control","y":45.85},{"x":"Control","y":134.95},{"x":"Control","y":98.79},{"x":"Control","y":135.59},{"x":"Control","y":38.91},{"x":"Control","y":12.2},{"x":"Control","y":11.77},{"x":"Control","y":7.55},{"x":"Control","y":139.95},{"x":"Control","y":53.92},{"x":"Control","y":23.46},{"x":"Control","y":68.71},{"x":"Control","y":156.64},{"x":"Control","y":103.24},{"x":"Control","y":12.32},{"x":"Control","y":45.74},{"x":"Control","y":17.63},{"x":"Control","y":39.28},{"x":"Control","y":26.98},{"x":"Control","y":27.68},{"x":"Control","y":103.57},{"x":"Control","y":15.76},{"x":"Control","y":18.51},{"x":"Control","y":59.25},{"x":"Control","y":64.47},{"x":"Control","y":50.21},{"x":"Control","y":44.79},{"x":"Control","y":12.52},{"x":"Control","y":60.89},{"x":"Control","y":2.14},{"x":"Control","y":114.57},{"x":"Control","y":41.87},{"x":"Control","y":63.85},{"x":"Control","y":21.57},{"x":"Control","y":76.86},{"x":"Control","y":42.21},{"x":"Control","y":75.53},{"x":"Control","y":108.25},{"x":"Control","y":12.26},{"x":"Control","y":74.59},{"x":"Control","y":61.44},{"x":"Control","y":74.94},{"x":"Control","y":16.61},{"x":"Control","y":5.95},{"x":"Control","y":43.83},{"x":"Control","y":75.24},{"x":"Control","y":80.26},{"x":"Control","y":120.18},{"x":"Control","y":26.34},{"x":"Control","y":25.94},{"x":"Control","y":47.62},{"x":"Control","y":118.32},{"x":"Control","y":72.5},{"x":"Control","y":28.3},{"x":"Control","y":59.24},{"x":"Control","y":143.84},{"x":"Control","y":226.22},{"x":"Control","y":2.64},{"x":"Control","y":41.17},{"x":"Control","y":49.19},{"x":"Control","y":14.38},{"x":"Control","y":165.59},{"x":"Control","y":104.41},{"x":"Control","y":39.39},{"x":"Control","y":20.59},{"x":"Control","y":82.82},{"x":"Control","y":24.72},{"x":"Control","y":57.4},{"x":"Control","y":129.52},{"x":"Control","y":53.78},{"x":"Control","y":31.64},{"x":"Control","y":66.93},{"x":"Control","y":113.49},{"x":"Control","y":59.72},{"x":"Control","y":23.32},{"x":"Control","y":60.83},{"x":"Control","y":33.15},{"x":"Control","y":85.76},{"x":"Control","y":114.5},{"x":"Control","y":59.34},{"x":"Control","y":73.94},{"x":"Control","y":38.16},{"x":"Control","y":17.14},{"x":"Control","y":32.69},{"x":"Control","y":153.33},{"x":"Control","y":18.21},{"x":"Control","y":66.9},{"x":"Control","y":49.81},{"x":"Control","y":95.7},{"x":"Control","y":41.24},{"x":"Control","y":85.38},{"x":"Control","y":5.16},{"x":"Control","y":25.14},{"x":"Control","y":54.62},{"x":"Control","y":28.94},{"x":"Control","y":59.12},{"x":"Control","y":2.83},{"x":"Control","y":108.9},{"x":"Control","y":23.64},{"x":"Control","y":38.26},{"x":"Control","y":47.64},{"x":"Control","y":23.14},{"x":"Treatment","y":63.69},{"x":"Treatment","y":61.47},{"x":"Treatment","y":51.67},{"x":"Treatment","y":78.89},{"x":"Treatment","y":26.51},{"x":"Treatment","y":48.63},{"x":"Treatment","y":55.38},{"x":"Treatment","y":14.11},{"x":"Treatment","y":64.78},{"x":"Treatment","y":223.75},{"x":"Treatment","y":110.53},{"x":"Treatment","y":24.52},{"x":"Treatment","y":22.92},{"x":"Treatment","y":40.66},{"x":"Treatment","y":177.54},{"x":"Treatment","y":93.01},{"x":"Treatment","y":118.94},{"x":"Treatment","y":2.38},{"x":"Treatment","y":99.77},{"x":"Treatment","y":49.39},{"x":"Treatment","y":11.19},{"x":"Treatment","y":248.27},{"x":"Treatment","y":17.27},{"x":"Treatment","y":34.86},{"x":"Treatment","y":79.9},{"x":"Treatment","y":200.37},{"x":"Treatment","y":38.98},{"x":"Treatment","y":57.38},{"x":"Treatment","y":43.01},{"x":"Treatment","y":12.84},{"x":"Treatment","y":23.13},{"x":"Treatment","y":65.87},{"x":"Treatment","y":56.95},{"x":"Treatment","y":17.89},{"x":"Treatment","y":28.52},{"x":"Treatment","y":35.19},{"x":"Treatment","y":67.11},{"x":"Treatment","y":11.24},{"x":"Treatment","y":96.28},{"x":"Treatment","y":4.99},{"x":"Treatment","y":31.86},{"x":"Treatment","y":26.45},{"x":"Treatment","y":52.7},{"x":"Treatment","y":21.55},{"x":"Treatment","y":37.71},{"x":"Treatment","y":9.98},{"x":"Treatment","y":52.33},{"x":"Treatment","y":4.56},{"x":"Treatment","y":4.37},{"x":"Treatment","y":23.76},{"x":"Treatment","y":38.08},{"x":"Treatment","y":20.69},{"x":"Treatment","y":34.81},{"x":"Treatment","y":132.02},{"x":"Treatment","y":60.64},{"x":"Treatment","y":98.13},{"x":"Treatment","y":252.17},{"x":"Treatment","y":6.62},{"x":"Treatment","y":11.51},{"x":"Treatment","y":93.95},{"x":"Treatment","y":133.01},{"x":"Treatment","y":21.54},{"x":"Treatment","y":145.08},{"x":"Treatment","y":22.18},{"x":"Treatment","y":57.41},{"x":"Treatment","y":66.88},{"x":"Treatment","y":98.57},{"x":"Treatment","y":161.79},{"x":"Treatment","y":53.89},{"x":"Treatment","y":64.43},{"x":"Treatment","y":81.81},{"x":"Treatment","y":154.44},{"x":"Treatment","y":59.06},{"x":"Treatment","y":37.89},{"x":"Treatment","y":95.27},{"x":"Treatment","y":28.77},{"x":"Treatment","y":69.14},{"x":"Treatment","y":12.77},{"x":"Treatment","y":24.82},{"x":"Treatment","y":50.92},{"x":"Treatment","y":184.04},{"x":"Treatment","y":232.5},{"x":"Treatment","y":82.21},{"x":"Treatment","y":52.95},{"x":"Treatment","y":33.16},{"x":"Treatment","y":94.03},{"x":"Treatment","y":80.27},{"x":"Treatment","y":110.83},{"x":"Treatment","y":8.7},{"x":"Treatment","y":55.66},{"x":"Treatment","y":7.22},{"x":"Treatment","y":120.39},{"x":"Treatment","y":52.02},{"x":"Treatment","y":44.63},{"x":"Treatment","y":63.27},{"x":"Treatment","y":3.49},{"x":"Treatment","y":20.1},{"x":"Treatment","y":53.27},{"x":"Treatment","y":5.49},{"x":"Treatment","y":28.92},{"x":"Treatment","y":108.29},{"x":"Treatment","y":6.91},{"x":"Treatment","y":27.47},{"x":"Treatment","y":100.84},{"x":"Treatment","y":85.45},{"x":"Treatment","y":186.01},{"x":"Treatment","y":83.16},{"x":"Treatment","y":30.78},{"x":"Treatment","y":9.27},{"x":"Treatment","y":44.05},{"x":"Treatment","y":115},{"x":"Treatment","y":87.3},{"x":"Treatment","y":39.61},{"x":"Treatment","y":134.11},{"x":"Treatment","y":132.98},{"x":"Treatment","y":108.34},{"x":"Treatment","y":98.97},{"x":"Treatment","y":28.28},{"x":"Treatment","y":110.78},{"x":"Treatment","y":30.95},{"x":"Treatment","y":155.99},{"x":"Treatment","y":7.78},{"x":"Treatment","y":40.12},{"x":"Treatment","y":92.96},{"x":"Treatment","y":20.44},{"x":"Treatment","y":12.6},{"x":"Treatment","y":71.74},{"x":"Treatment","y":35.26},{"x":"Treatment","y":26.6},{"x":"Treatment","y":44.56},{"x":"Treatment","y":70.82},{"x":"Treatment","y":7.75},{"x":"Treatment","y":47.72},{"x":"Treatment","y":78.82},{"x":"Treatment","y":60.46},{"x":"Treatment","y":158.23},{"x":"Treatment","y":61.33},{"x":"Treatment","y":16.53},{"x":"Treatment","y":26.77},{"x":"Treatment","y":30.23},{"x":"Treatment","y":179.9},{"x":"Treatment","y":91.17},{"x":"Treatment","y":85.79},{"x":"Treatment","y":127.75},{"x":"Treatment","y":38.36},{"x":"Treatment","y":142.18},{"x":"Treatment","y":26.01},{"x":"Treatment","y":102.96},{"x":"Treatment","y":58.49},{"x":"Treatment","y":45.6}],"geoms":["histogram","boxplot"],"x":"arm","y":"revenue_per_visitor","code":{"histogram":"ggplot(revenue, aes(revenue_per_visitor)) +\n  geom_histogram(bins = 20) +\n  facet_wrap(~arm)","boxplot":"ggplot(revenue, aes(arm, revenue_per_visitor)) +\n  geom_boxplot()"}}

That overlap is the whole reason Alderbrook's $2.00 lift is not something you can settle by eyeballing it. The gap between the two averages is small next to how much any single visitor's own revenue varies.

=== step === concept
::prose-only restates the cover's overlapping chart in words; no new computation yet
## Why the size of a lift does not decide whether a test can find it

The chart above showed two distributions sitting almost on top of each other, even though one of them truly averages $2.00 more than the other. That overlap is the whole puzzle this lesson works through.

A $2.00 lift like Alderbrook's is what statisticians call the signal: the real, average difference the redesign produced. How much any one visitor's own revenue swings around that average, instead, is the noise.

The same $2.00 signal behaves very differently depending on how much noise sits around it. Against a metric where every visitor spends close to the average, a $2.00 lift stands out clearly. Against a metric where visitors' spending swings as widely as Alderbrook's revenue per visitor does, that same $2.00 lift gets buried in the noise.

So the size of a lift never decides, by itself, whether a test can find it. What decides that is the signal measured against the noise, not the signal alone.

=== step === concept
## The standard error of a difference in two means

To tell whether Alderbrook's $2.00 lift is signal or noise, you need to measure the noise in the same units as the lift: dollars. That measurement is called a standard error.

A standard error measures how much a sample average would move if you ran the exact same test again on a fresh batch of visitors. Pull a different 5,000 visitors into Control next week, and its average revenue per visitor would not land on exactly $64.00 again. It would land somewhere close, and the standard error says how close.

Alderbrook's own history says each visitor's revenue, in either arm, varies around its average with a standard deviation of $50.00, written sigma. Assuming Control and Treatment share that one sigma, the standard error of the difference between the two arms' averages is: take sigma squared, divide it by each arm's visitor count, add the two results together, then take the square root.

Compute that for the baseline test, 5,000 visitors in each arm.

```r
# Compute the standard error of the difference between Control and Treatment
sigma <- 50
n_a <- 5000
n_b <- 5000
lift <- 2
se <- sqrt(sigma^2 / n_a + sigma^2 / n_b)
se
#> [1] 1
```

se comes out to $1.00. That is the typical size of the gap you would see between two freshly drawn 5,000-visitor averages, purely from which visitors happened to land in each one.

=== step === widget
## Why a sample average has a standard error at all

Before going further with the formula, it helps to see mechanically why a standard error exists at all.

Picture drawing a batch of visitors into Control. Which actual people land in that batch, out of everyone who could have visited, is down to chance. A different batch would catch a different mix of visitors, a few big spenders more or less, a few non-buyers more or less. Since an average is just a sum divided by a count, a different mix of visitors gives a different sum, and so a different average.

The widget below makes that concrete on a small lineup of 12, standing in for a much larger batch of Alderbrook visitors.

::widget bootstrap-sample {"n": 12, "tail": "This strip stands for a much smaller slice of one of the 5,000-visitor batches Alderbrook draws; which visitors actually land in a batch moves around the same way, and that movement is exactly what a standard error measures."}

Draw it again and watch which entries repeat, which get skipped, and how that changes who actually ends up in the batch. Every one of Alderbrook's own 5,000-visitor batches works the same way: a slightly different mix of visitors gives a slightly different average revenue per visitor, and that movement from batch to batch is exactly what the $1.00 standard error you just computed measures.

=== step === concept
## Turning the $2.00 lift into a z-statistic

Now put the lift and its standard error together. Divide Alderbrook's $2.00 lift by its $1.00 standard error, and you get the lift measured in standard errors from zero, a quantity called a z-statistic.

```r
# Convert the $2.00 lift into a z-statistic
z <- lift / se
z
#> [1] 2
```

z comes out to 2.00: Alderbrook's $2.00 lift sits exactly 2.00 standard errors above zero.

With thousands of visitors in each arm, the difference between the two arms' averages is close enough to a normal distribution that you can read z against a fixed cutoff. For a two-sided test at the usual 5% significance level, that cutoff is 1.96: a lift clears it once z moves past 1.96 standard errors from zero.

```r
# Check whether Alderbrook's z clears the usual 1.96 cutoff
z > 1.96
#> [1] TRUE
```

Alderbrook's baseline z of 2.00 just clears that line, with no safety margin to spare.

=== step === quiz
## Quick check: reading the z-statistic

::quiz {"correct": 2, "gate": true, "difficulty": "beginner"}
- A bigger standard error always means a more reliable result, so z would rise too. ::no
- z would fall, because z is the $2.00 lift divided by the standard error, and dividing by a bigger number gives a smaller result. ::ok Right. Raising the standard error while the lift stays fixed always pulls z down, because z is nothing but the lift measured in standard errors from zero.
- z would stay at 2.00, since z only depends on the lift and never on the standard error. ::no
- A different batch of visitors means the redesign no longer has a real effect, so z would fall to zero. ::no A different batch of 5,000 visitors gives a slightly different average purely because a different mix of visitors landed in it, the exact mixing effect the batch-drawing widget makes visible; the redesign's real $2.00 lift has not gone anywhere. z is the lift divided by the standard error, so whenever the standard error goes up and the lift stays the same, z goes down. It never drops all the way to zero just because one batch happened to differ from another.

=== step === concept
## Lever one: more traffic shrinks the standard error

Here is the first lever: raise the sample size and watch what happens to z. Keep Alderbrook's $2.00 lift and $50.00 standard deviation exactly as they were, and quadruple the traffic in each arm, from 5,000 to 20,000 visitors.

```r
# Recompute the standard error and z-statistic at four times the baseline traffic
n_a <- 20000
n_b <- 20000
se <- sqrt(sigma^2 / n_a + sigma^2 / n_b)
z <- lift / se
se
#> [1] 0.5
z
#> [1] 4
```

se drops from $1.00 to $0.50, and z doubles from 2.00 to 4.00.

Look at where n sits in the formula: sigma squared is divided by n, and only then does the square root get taken. Quadrupling n divides sigma squared over n by four, and the square root of a quarter is a half, not a quarter. That is why four times the traffic only buys half the standard error, not a quarter of it.

And because z is the lift divided by the standard error, halving the standard error on an unchanged $2.00 lift doubles z, from 2.00 to 4.00.

=== step === concept
## Lever two: a smaller standard deviation shrinks the standard error

Here is a second lever, completely different from the first: instead of touching the traffic, shrink the metric's own standard deviation. Suppose Alderbrook caps a handful of its largest orders, a few customers who buy in bulk and skew revenue per visitor upward, so each visitor's revenue varies less around the average. Say that capping cuts sigma in half, from $50.00 to $25.00, while the traffic stays at the baseline's 5,000 visitors per arm.

```r
# Recompute the standard error and z-statistic after halving the metric's standard deviation
sigma <- 25
n_a <- 5000
n_b <- 5000
se <- sqrt(sigma^2 / n_a + sigma^2 / n_b)
z <- lift / se
se
#> [1] 0.5
z
#> [1] 4
```

se drops to $0.50 and z rises to 4.00: the exact same numbers lever one reached by quadrupling the traffic instead.

That is not a coincidence. sigma actually factors out of the square root entirely: se equals sigma times the square root of 1 over n_a plus 1 over n_b. n sits inside that square root, so it only buys a shrink at the rate a square root allows. sigma sits outside it, with nothing slowing it down, so halving sigma halves the standard error exactly, one for one.

So halving the metric's own standard deviation buys exactly as much detectability as quadrupling the sample size, but the two levers cost completely different things. Quadrupling the sample size, from 5,000 to 20,000 visitors per arm, costs four times the traffic. Halving sigma costs whatever it takes to shrink the metric's own spread, capping or trimming its most extreme values for instance, without needing a single extra visitor.

=== step === widget
## What a smaller standard deviation looks like in the data

Lever two is not just an equation: capping a handful of oversized orders is something you can actually see in the data.

Below is the same simulated revenue snapshot shown at the very start of this lesson, now pooled across both arms and shown before and after capping its largest orders: switch between the histogram and the boxplot to see the spread narrow.

::widget chart-plotter {"data":[{"x":"Uncapped","y":111.19},{"x":"Uncapped","y":101.6},{"x":"Uncapped","y":101.07},{"x":"Uncapped","y":236.54},{"x":"Uncapped","y":44.09},{"x":"Uncapped","y":69.15},{"x":"Uncapped","y":14.93},{"x":"Uncapped","y":59.83},{"x":"Uncapped","y":67.02},{"x":"Uncapped","y":9.11},{"x":"Uncapped","y":14.36},{"x":"Uncapped","y":96.32},{"x":"Uncapped","y":11.42},{"x":"Uncapped","y":22.8},{"x":"Uncapped","y":146.81},{"x":"Uncapped","y":111.9},{"x":"Uncapped","y":11.24},{"x":"Uncapped","y":226.21},{"x":"Uncapped","y":28},{"x":"Uncapped","y":111.06},{"x":"Uncapped","y":26.8},{"x":"Uncapped","y":24.91},{"x":"Uncapped","y":68.49},{"x":"Uncapped","y":44.26},{"x":"Uncapped","y":47.31},{"x":"Uncapped","y":53.7},{"x":"Uncapped","y":14.89},{"x":"Uncapped","y":12},{"x":"Uncapped","y":77.17},{"x":"Uncapped","y":14.43},{"x":"Uncapped","y":147.82},{"x":"Uncapped","y":3.1},{"x":"Uncapped","y":9.79},{"x":"Uncapped","y":57.99},{"x":"Uncapped","y":75.87},{"x":"Uncapped","y":58.16},{"x":"Uncapped","y":103.97},{"x":"Uncapped","y":71.26},{"x":"Uncapped","y":51.77},{"x":"Uncapped","y":49.07},{"x":"Uncapped","y":77.02},{"x":"Uncapped","y":449.37},{"x":"Uncapped","y":52.89},{"x":"Uncapped","y":27.95},{"x":"Uncapped","y":57.41},{"x":"Uncapped","y":134.07},{"x":"Uncapped","y":125.29},{"x":"Uncapped","y":52.79},{"x":"Uncapped","y":45.85},{"x":"Uncapped","y":134.95},{"x":"Uncapped","y":98.79},{"x":"Uncapped","y":135.59},{"x":"Uncapped","y":38.91},{"x":"Uncapped","y":12.2},{"x":"Uncapped","y":11.77},{"x":"Uncapped","y":7.55},{"x":"Uncapped","y":139.95},{"x":"Uncapped","y":53.92},{"x":"Uncapped","y":23.46},{"x":"Uncapped","y":68.71},{"x":"Uncapped","y":156.64},{"x":"Uncapped","y":103.24},{"x":"Uncapped","y":12.32},{"x":"Uncapped","y":45.74},{"x":"Uncapped","y":17.63},{"x":"Uncapped","y":39.28},{"x":"Uncapped","y":26.98},{"x":"Uncapped","y":27.68},{"x":"Uncapped","y":103.57},{"x":"Uncapped","y":15.76},{"x":"Uncapped","y":18.51},{"x":"Uncapped","y":59.25},{"x":"Uncapped","y":64.47},{"x":"Uncapped","y":50.21},{"x":"Uncapped","y":44.79},{"x":"Uncapped","y":12.52},{"x":"Uncapped","y":60.89},{"x":"Uncapped","y":2.14},{"x":"Uncapped","y":114.57},{"x":"Uncapped","y":41.87},{"x":"Uncapped","y":63.85},{"x":"Uncapped","y":21.57},{"x":"Uncapped","y":76.86},{"x":"Uncapped","y":42.21},{"x":"Uncapped","y":75.53},{"x":"Uncapped","y":108.25},{"x":"Uncapped","y":12.26},{"x":"Uncapped","y":74.59},{"x":"Uncapped","y":61.44},{"x":"Uncapped","y":74.94},{"x":"Uncapped","y":16.61},{"x":"Uncapped","y":5.95},{"x":"Uncapped","y":43.83},{"x":"Uncapped","y":75.24},{"x":"Uncapped","y":80.26},{"x":"Uncapped","y":120.18},{"x":"Uncapped","y":26.34},{"x":"Uncapped","y":25.94},{"x":"Uncapped","y":47.62},{"x":"Uncapped","y":118.32},{"x":"Uncapped","y":72.5},{"x":"Uncapped","y":28.3},{"x":"Uncapped","y":59.24},{"x":"Uncapped","y":143.84},{"x":"Uncapped","y":226.22},{"x":"Uncapped","y":2.64},{"x":"Uncapped","y":41.17},{"x":"Uncapped","y":49.19},{"x":"Uncapped","y":14.38},{"x":"Uncapped","y":165.59},{"x":"Uncapped","y":104.41},{"x":"Uncapped","y":39.39},{"x":"Uncapped","y":20.59},{"x":"Uncapped","y":82.82},{"x":"Uncapped","y":24.72},{"x":"Uncapped","y":57.4},{"x":"Uncapped","y":129.52},{"x":"Uncapped","y":53.78},{"x":"Uncapped","y":31.64},{"x":"Uncapped","y":66.93},{"x":"Uncapped","y":113.49},{"x":"Uncapped","y":59.72},{"x":"Uncapped","y":23.32},{"x":"Uncapped","y":60.83},{"x":"Uncapped","y":33.15},{"x":"Uncapped","y":85.76},{"x":"Uncapped","y":114.5},{"x":"Uncapped","y":59.34},{"x":"Uncapped","y":73.94},{"x":"Uncapped","y":38.16},{"x":"Uncapped","y":17.14},{"x":"Uncapped","y":32.69},{"x":"Uncapped","y":153.33},{"x":"Uncapped","y":18.21},{"x":"Uncapped","y":66.9},{"x":"Uncapped","y":49.81},{"x":"Uncapped","y":95.7},{"x":"Uncapped","y":41.24},{"x":"Uncapped","y":85.38},{"x":"Uncapped","y":5.16},{"x":"Uncapped","y":25.14},{"x":"Uncapped","y":54.62},{"x":"Uncapped","y":28.94},{"x":"Uncapped","y":59.12},{"x":"Uncapped","y":2.83},{"x":"Uncapped","y":108.9},{"x":"Uncapped","y":23.64},{"x":"Uncapped","y":38.26},{"x":"Uncapped","y":47.64},{"x":"Uncapped","y":23.14},{"x":"Uncapped","y":63.69},{"x":"Uncapped","y":61.47},{"x":"Uncapped","y":51.67},{"x":"Uncapped","y":78.89},{"x":"Uncapped","y":26.51},{"x":"Uncapped","y":48.63},{"x":"Uncapped","y":55.38},{"x":"Uncapped","y":14.11},{"x":"Uncapped","y":64.78},{"x":"Uncapped","y":223.75},{"x":"Uncapped","y":110.53},{"x":"Uncapped","y":24.52},{"x":"Uncapped","y":22.92},{"x":"Uncapped","y":40.66},{"x":"Uncapped","y":177.54},{"x":"Uncapped","y":93.01},{"x":"Uncapped","y":118.94},{"x":"Uncapped","y":2.38},{"x":"Uncapped","y":99.77},{"x":"Uncapped","y":49.39},{"x":"Uncapped","y":11.19},{"x":"Uncapped","y":248.27},{"x":"Uncapped","y":17.27},{"x":"Uncapped","y":34.86},{"x":"Uncapped","y":79.9},{"x":"Uncapped","y":200.37},{"x":"Uncapped","y":38.98},{"x":"Uncapped","y":57.38},{"x":"Uncapped","y":43.01},{"x":"Uncapped","y":12.84},{"x":"Uncapped","y":23.13},{"x":"Uncapped","y":65.87},{"x":"Uncapped","y":56.95},{"x":"Uncapped","y":17.89},{"x":"Uncapped","y":28.52},{"x":"Uncapped","y":35.19},{"x":"Uncapped","y":67.11},{"x":"Uncapped","y":11.24},{"x":"Uncapped","y":96.28},{"x":"Uncapped","y":4.99},{"x":"Uncapped","y":31.86},{"x":"Uncapped","y":26.45},{"x":"Uncapped","y":52.7},{"x":"Uncapped","y":21.55},{"x":"Uncapped","y":37.71},{"x":"Uncapped","y":9.98},{"x":"Uncapped","y":52.33},{"x":"Uncapped","y":4.56},{"x":"Uncapped","y":4.37},{"x":"Uncapped","y":23.76},{"x":"Uncapped","y":38.08},{"x":"Uncapped","y":20.69},{"x":"Uncapped","y":34.81},{"x":"Uncapped","y":132.02},{"x":"Uncapped","y":60.64},{"x":"Uncapped","y":98.13},{"x":"Uncapped","y":252.17},{"x":"Uncapped","y":6.62},{"x":"Uncapped","y":11.51},{"x":"Uncapped","y":93.95},{"x":"Uncapped","y":133.01},{"x":"Uncapped","y":21.54},{"x":"Uncapped","y":145.08},{"x":"Uncapped","y":22.18},{"x":"Uncapped","y":57.41},{"x":"Uncapped","y":66.88},{"x":"Uncapped","y":98.57},{"x":"Uncapped","y":161.79},{"x":"Uncapped","y":53.89},{"x":"Uncapped","y":64.43},{"x":"Uncapped","y":81.81},{"x":"Uncapped","y":154.44},{"x":"Uncapped","y":59.06},{"x":"Uncapped","y":37.89},{"x":"Uncapped","y":95.27},{"x":"Uncapped","y":28.77},{"x":"Uncapped","y":69.14},{"x":"Uncapped","y":12.77},{"x":"Uncapped","y":24.82},{"x":"Uncapped","y":50.92},{"x":"Uncapped","y":184.04},{"x":"Uncapped","y":232.5},{"x":"Uncapped","y":82.21},{"x":"Uncapped","y":52.95},{"x":"Uncapped","y":33.16},{"x":"Uncapped","y":94.03},{"x":"Uncapped","y":80.27},{"x":"Uncapped","y":110.83},{"x":"Uncapped","y":8.7},{"x":"Uncapped","y":55.66},{"x":"Uncapped","y":7.22},{"x":"Uncapped","y":120.39},{"x":"Uncapped","y":52.02},{"x":"Uncapped","y":44.63},{"x":"Uncapped","y":63.27},{"x":"Uncapped","y":3.49},{"x":"Uncapped","y":20.1},{"x":"Uncapped","y":53.27},{"x":"Uncapped","y":5.49},{"x":"Uncapped","y":28.92},{"x":"Uncapped","y":108.29},{"x":"Uncapped","y":6.91},{"x":"Uncapped","y":27.47},{"x":"Uncapped","y":100.84},{"x":"Uncapped","y":85.45},{"x":"Uncapped","y":186.01},{"x":"Uncapped","y":83.16},{"x":"Uncapped","y":30.78},{"x":"Uncapped","y":9.27},{"x":"Uncapped","y":44.05},{"x":"Uncapped","y":115},{"x":"Uncapped","y":87.3},{"x":"Uncapped","y":39.61},{"x":"Uncapped","y":134.11},{"x":"Uncapped","y":132.98},{"x":"Uncapped","y":108.34},{"x":"Uncapped","y":98.97},{"x":"Uncapped","y":28.28},{"x":"Uncapped","y":110.78},{"x":"Uncapped","y":30.95},{"x":"Uncapped","y":155.99},{"x":"Uncapped","y":7.78},{"x":"Uncapped","y":40.12},{"x":"Uncapped","y":92.96},{"x":"Uncapped","y":20.44},{"x":"Uncapped","y":12.6},{"x":"Uncapped","y":71.74},{"x":"Uncapped","y":35.26},{"x":"Uncapped","y":26.6},{"x":"Uncapped","y":44.56},{"x":"Uncapped","y":70.82},{"x":"Uncapped","y":7.75},{"x":"Uncapped","y":47.72},{"x":"Uncapped","y":78.82},{"x":"Uncapped","y":60.46},{"x":"Uncapped","y":158.23},{"x":"Uncapped","y":61.33},{"x":"Uncapped","y":16.53},{"x":"Uncapped","y":26.77},{"x":"Uncapped","y":30.23},{"x":"Uncapped","y":179.9},{"x":"Uncapped","y":91.17},{"x":"Uncapped","y":85.79},{"x":"Uncapped","y":127.75},{"x":"Uncapped","y":38.36},{"x":"Uncapped","y":142.18},{"x":"Uncapped","y":26.01},{"x":"Uncapped","y":102.96},{"x":"Uncapped","y":58.49},{"x":"Uncapped","y":45.6},{"x":"Capped","y":111.19},{"x":"Capped","y":101.6},{"x":"Capped","y":101.07},{"x":"Capped","y":150},{"x":"Capped","y":44.09},{"x":"Capped","y":69.15},{"x":"Capped","y":14.93},{"x":"Capped","y":59.83},{"x":"Capped","y":67.02},{"x":"Capped","y":9.11},{"x":"Capped","y":14.36},{"x":"Capped","y":96.32},{"x":"Capped","y":11.42},{"x":"Capped","y":22.8},{"x":"Capped","y":146.81},{"x":"Capped","y":111.9},{"x":"Capped","y":11.24},{"x":"Capped","y":150},{"x":"Capped","y":28},{"x":"Capped","y":111.06},{"x":"Capped","y":26.8},{"x":"Capped","y":24.91},{"x":"Capped","y":68.49},{"x":"Capped","y":44.26},{"x":"Capped","y":47.31},{"x":"Capped","y":53.7},{"x":"Capped","y":14.89},{"x":"Capped","y":12},{"x":"Capped","y":77.17},{"x":"Capped","y":14.43},{"x":"Capped","y":147.82},{"x":"Capped","y":3.1},{"x":"Capped","y":9.79},{"x":"Capped","y":57.99},{"x":"Capped","y":75.87},{"x":"Capped","y":58.16},{"x":"Capped","y":103.97},{"x":"Capped","y":71.26},{"x":"Capped","y":51.77},{"x":"Capped","y":49.07},{"x":"Capped","y":77.02},{"x":"Capped","y":150},{"x":"Capped","y":52.89},{"x":"Capped","y":27.95},{"x":"Capped","y":57.41},{"x":"Capped","y":134.07},{"x":"Capped","y":125.29},{"x":"Capped","y":52.79},{"x":"Capped","y":45.85},{"x":"Capped","y":134.95},{"x":"Capped","y":98.79},{"x":"Capped","y":135.59},{"x":"Capped","y":38.91},{"x":"Capped","y":12.2},{"x":"Capped","y":11.77},{"x":"Capped","y":7.55},{"x":"Capped","y":139.95},{"x":"Capped","y":53.92},{"x":"Capped","y":23.46},{"x":"Capped","y":68.71},{"x":"Capped","y":150},{"x":"Capped","y":103.24},{"x":"Capped","y":12.32},{"x":"Capped","y":45.74},{"x":"Capped","y":17.63},{"x":"Capped","y":39.28},{"x":"Capped","y":26.98},{"x":"Capped","y":27.68},{"x":"Capped","y":103.57},{"x":"Capped","y":15.76},{"x":"Capped","y":18.51},{"x":"Capped","y":59.25},{"x":"Capped","y":64.47},{"x":"Capped","y":50.21},{"x":"Capped","y":44.79},{"x":"Capped","y":12.52},{"x":"Capped","y":60.89},{"x":"Capped","y":2.14},{"x":"Capped","y":114.57},{"x":"Capped","y":41.87},{"x":"Capped","y":63.85},{"x":"Capped","y":21.57},{"x":"Capped","y":76.86},{"x":"Capped","y":42.21},{"x":"Capped","y":75.53},{"x":"Capped","y":108.25},{"x":"Capped","y":12.26},{"x":"Capped","y":74.59},{"x":"Capped","y":61.44},{"x":"Capped","y":74.94},{"x":"Capped","y":16.61},{"x":"Capped","y":5.95},{"x":"Capped","y":43.83},{"x":"Capped","y":75.24},{"x":"Capped","y":80.26},{"x":"Capped","y":120.18},{"x":"Capped","y":26.34},{"x":"Capped","y":25.94},{"x":"Capped","y":47.62},{"x":"Capped","y":118.32},{"x":"Capped","y":72.5},{"x":"Capped","y":28.3},{"x":"Capped","y":59.24},{"x":"Capped","y":143.84},{"x":"Capped","y":150},{"x":"Capped","y":2.64},{"x":"Capped","y":41.17},{"x":"Capped","y":49.19},{"x":"Capped","y":14.38},{"x":"Capped","y":150},{"x":"Capped","y":104.41},{"x":"Capped","y":39.39},{"x":"Capped","y":20.59},{"x":"Capped","y":82.82},{"x":"Capped","y":24.72},{"x":"Capped","y":57.4},{"x":"Capped","y":129.52},{"x":"Capped","y":53.78},{"x":"Capped","y":31.64},{"x":"Capped","y":66.93},{"x":"Capped","y":113.49},{"x":"Capped","y":59.72},{"x":"Capped","y":23.32},{"x":"Capped","y":60.83},{"x":"Capped","y":33.15},{"x":"Capped","y":85.76},{"x":"Capped","y":114.5},{"x":"Capped","y":59.34},{"x":"Capped","y":73.94},{"x":"Capped","y":38.16},{"x":"Capped","y":17.14},{"x":"Capped","y":32.69},{"x":"Capped","y":150},{"x":"Capped","y":18.21},{"x":"Capped","y":66.9},{"x":"Capped","y":49.81},{"x":"Capped","y":95.7},{"x":"Capped","y":41.24},{"x":"Capped","y":85.38},{"x":"Capped","y":5.16},{"x":"Capped","y":25.14},{"x":"Capped","y":54.62},{"x":"Capped","y":28.94},{"x":"Capped","y":59.12},{"x":"Capped","y":2.83},{"x":"Capped","y":108.9},{"x":"Capped","y":23.64},{"x":"Capped","y":38.26},{"x":"Capped","y":47.64},{"x":"Capped","y":23.14},{"x":"Capped","y":63.69},{"x":"Capped","y":61.47},{"x":"Capped","y":51.67},{"x":"Capped","y":78.89},{"x":"Capped","y":26.51},{"x":"Capped","y":48.63},{"x":"Capped","y":55.38},{"x":"Capped","y":14.11},{"x":"Capped","y":64.78},{"x":"Capped","y":150},{"x":"Capped","y":110.53},{"x":"Capped","y":24.52},{"x":"Capped","y":22.92},{"x":"Capped","y":40.66},{"x":"Capped","y":150},{"x":"Capped","y":93.01},{"x":"Capped","y":118.94},{"x":"Capped","y":2.38},{"x":"Capped","y":99.77},{"x":"Capped","y":49.39},{"x":"Capped","y":11.19},{"x":"Capped","y":150},{"x":"Capped","y":17.27},{"x":"Capped","y":34.86},{"x":"Capped","y":79.9},{"x":"Capped","y":150},{"x":"Capped","y":38.98},{"x":"Capped","y":57.38},{"x":"Capped","y":43.01},{"x":"Capped","y":12.84},{"x":"Capped","y":23.13},{"x":"Capped","y":65.87},{"x":"Capped","y":56.95},{"x":"Capped","y":17.89},{"x":"Capped","y":28.52},{"x":"Capped","y":35.19},{"x":"Capped","y":67.11},{"x":"Capped","y":11.24},{"x":"Capped","y":96.28},{"x":"Capped","y":4.99},{"x":"Capped","y":31.86},{"x":"Capped","y":26.45},{"x":"Capped","y":52.7},{"x":"Capped","y":21.55},{"x":"Capped","y":37.71},{"x":"Capped","y":9.98},{"x":"Capped","y":52.33},{"x":"Capped","y":4.56},{"x":"Capped","y":4.37},{"x":"Capped","y":23.76},{"x":"Capped","y":38.08},{"x":"Capped","y":20.69},{"x":"Capped","y":34.81},{"x":"Capped","y":132.02},{"x":"Capped","y":60.64},{"x":"Capped","y":98.13},{"x":"Capped","y":150},{"x":"Capped","y":6.62},{"x":"Capped","y":11.51},{"x":"Capped","y":93.95},{"x":"Capped","y":133.01},{"x":"Capped","y":21.54},{"x":"Capped","y":145.08},{"x":"Capped","y":22.18},{"x":"Capped","y":57.41},{"x":"Capped","y":66.88},{"x":"Capped","y":98.57},{"x":"Capped","y":150},{"x":"Capped","y":53.89},{"x":"Capped","y":64.43},{"x":"Capped","y":81.81},{"x":"Capped","y":150},{"x":"Capped","y":59.06},{"x":"Capped","y":37.89},{"x":"Capped","y":95.27},{"x":"Capped","y":28.77},{"x":"Capped","y":69.14},{"x":"Capped","y":12.77},{"x":"Capped","y":24.82},{"x":"Capped","y":50.92},{"x":"Capped","y":150},{"x":"Capped","y":150},{"x":"Capped","y":82.21},{"x":"Capped","y":52.95},{"x":"Capped","y":33.16},{"x":"Capped","y":94.03},{"x":"Capped","y":80.27},{"x":"Capped","y":110.83},{"x":"Capped","y":8.7},{"x":"Capped","y":55.66},{"x":"Capped","y":7.22},{"x":"Capped","y":120.39},{"x":"Capped","y":52.02},{"x":"Capped","y":44.63},{"x":"Capped","y":63.27},{"x":"Capped","y":3.49},{"x":"Capped","y":20.1},{"x":"Capped","y":53.27},{"x":"Capped","y":5.49},{"x":"Capped","y":28.92},{"x":"Capped","y":108.29},{"x":"Capped","y":6.91},{"x":"Capped","y":27.47},{"x":"Capped","y":100.84},{"x":"Capped","y":85.45},{"x":"Capped","y":150},{"x":"Capped","y":83.16},{"x":"Capped","y":30.78},{"x":"Capped","y":9.27},{"x":"Capped","y":44.05},{"x":"Capped","y":115},{"x":"Capped","y":87.3},{"x":"Capped","y":39.61},{"x":"Capped","y":134.11},{"x":"Capped","y":132.98},{"x":"Capped","y":108.34},{"x":"Capped","y":98.97},{"x":"Capped","y":28.28},{"x":"Capped","y":110.78},{"x":"Capped","y":30.95},{"x":"Capped","y":150},{"x":"Capped","y":7.78},{"x":"Capped","y":40.12},{"x":"Capped","y":92.96},{"x":"Capped","y":20.44},{"x":"Capped","y":12.6},{"x":"Capped","y":71.74},{"x":"Capped","y":35.26},{"x":"Capped","y":26.6},{"x":"Capped","y":44.56},{"x":"Capped","y":70.82},{"x":"Capped","y":7.75},{"x":"Capped","y":47.72},{"x":"Capped","y":78.82},{"x":"Capped","y":60.46},{"x":"Capped","y":150},{"x":"Capped","y":61.33},{"x":"Capped","y":16.53},{"x":"Capped","y":26.77},{"x":"Capped","y":30.23},{"x":"Capped","y":150},{"x":"Capped","y":91.17},{"x":"Capped","y":85.79},{"x":"Capped","y":127.75},{"x":"Capped","y":38.36},{"x":"Capped","y":142.18},{"x":"Capped","y":26.01},{"x":"Capped","y":102.96},{"x":"Capped","y":58.49},{"x":"Capped","y":45.6}],"geoms":["histogram","boxplot"],"x":"version","y":"revenue_per_visitor","code":{"histogram":"ggplot(revenue, aes(revenue_per_visitor)) +\n  geom_histogram(bins = 20) +\n  facet_wrap(~version)","boxplot":"ggplot(revenue, aes(version, revenue_per_visitor)) +\n  geom_boxplot()"}}

The capped version's values pile up closer to the centre, and the long right tail the uncapped version carries is cut short. That narrower spread is exactly what a smaller sigma looks like, once you stop treating it as a number in a formula.

=== step === concept
## Lever three: how the sample is split between the two arms

Here is a third lever, and it does not touch the total traffic or the metric's spread at all: it only changes how that traffic is divided between the two arms. Keep the same 10,000 total visitors as the baseline, Alderbrook's original sigma of $50.00, and the same $2.00 lift. But instead of splitting them evenly, send 9,000 to Control and only 1,000 to Treatment.

```r
# Recompute the standard error and z-statistic for an uneven 9,000/1,000 split of the same 10,000 total visitors
sigma <- 50
n_a <- 9000
n_b <- 1000
se <- sqrt(sigma^2 / n_a + sigma^2 / n_b)
z <- lift / se
round(se, 2)
#> [1] 1.67
round(z, 2)
#> [1] 1.2
```

The standard error rises to $1.67 and z falls to 1.20, below the 1.96 line Alderbrook's baseline test cleared. Nothing about the redesign changed: the same 10,000 visitors took part, split differently.

Why does the uneven split cost so much? Look at Treatment's own term in the formula, sigma squared over n_b: with only 1,000 visitors in that arm, that term is 2500 divided by 1000, which is 2.5. Control's parallel term, sigma squared over n_a, is only 2500 divided by 9000, about 0.28. The small arm dominates the formula far more than the large arm helps it.

Splitting the same total evenly, the way the baseline test already does, is what keeps that formula at its smallest. Moving visitors away from either arm, in either direction, only ever raises the standard error, never lowers it.

=== step === quiz
## Quick check: comparing the three levers

Suppose Alderbrook, keeping the original 5,000 visitors in each arm, caps even more orders and brings sigma down from $25.00 to $12.50. Which lever is that, and what happens to z?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Lever three, the traffic split, and z falls. ::no
- Lever two, the metric's standard deviation, and z doubles again. ::ok Right. Cutting sigma in half again, with traffic unchanged, is lever two once more: because the standard error scales directly with sigma, halving it a second time doubles z again, from 4.00 to 8.00.
- Lever one, the sample size, and z stays at 4.00 since traffic never changed. ::no
- Lever three, the traffic split, and z rises. ::no This change touches neither the total traffic nor how it is split between the two arms: it shrinks the metric's own standard deviation, which is lever two, the same lever that took sigma from $50.00 to $25.00 earlier. Lever three only ever moves when visitors move between the two arms, and traffic size, not spread, was what stayed fixed here.

=== step === tryit
## Your turn: find the standard error and z for a new split

Alderbrook is considering one more split of the same 10,000 total visitors: 8,000 to Control and 2,000 to Treatment, keeping sigma at $50.00 and the $2.00 lift unchanged. Compute the standard error and the z-statistic for that split, the same way you did for the 9,000/1,000 split, and check whether it clears the 1.96 line.

```r
# sigma is 50 and lift is 2, unchanged from the baseline test.
# Set n_a to 8000 and n_b to 2000, then compute se and z the
# same way as before.
# Three lines. Press Check when you have them.
```
::check {"regex": "(?=[\\s\\S]*8000)(?=[\\s\\S]*2000)(?=[\\s\\S]*sqrt[(])", "gate": true, "difficulty": "intermediate", "ok": "Right: se comes out to $1.25 and z to 1.60, below the 1.96 line. Even an 8,000/2,000 split, far less extreme than 9,000/1,000, still costs enough standard error to lose a lift that cleared the line at an even 5,000/5,000 split.", "no": "Reuse the standard error formula with the new split: se <- sqrt(sigma^2 / 8000 + sigma^2 / 2000), then z <- lift / se."}
::solution
```r
# Compute se and z for an 8,000/2,000 split of the same 10,000 total visitors
sigma <- 50
n_a <- 8000
n_b <- 2000
lift <- 2
se <- sqrt(sigma^2 / n_a + sigma^2 / n_b)
z <- lift / se
round(se, 2)
#> [1] 1.25
round(z, 2)
#> [1] 1.6
```

Even this gentler 8,000/2,000 split still leaves Alderbrook's redesign undetectable, the same cost lever three imposes whenever traffic drifts away from an even split.

=== step === concept
## References

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985). Cambridge University Press. The standard reference on sensitivity and variance reduction in online experiments, the broader subject this lesson's three levers belong to.
- Neyman, J. (1934). [On the Two Different Aspects of the Representative Method: the Method of Stratified Sampling and the Method of Purposive Selection](https://doi.org/10.2307/2342192). Journal of the Royal Statistical Society, 97(4), 558-625. The classical result on splitting a fixed total sample across groups to minimize the standard error of a comparison, the basis for lever three.
- Gelman, A. and Carlin, J. (2014). [Beyond Power Calculations: Assessing Type S (Sign) and Type M (Magnitude) Errors](https://doi.org/10.1177/1745691614551642). Perspectives on Psychological Science, 9(6), 641-651. Why a result's detectability depends on the standard error behind it, not on the size of the effect alone.
- [power.t.test: power calculations for one- and two-sample t tests](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/power.t.test.html) - R Core Team. The documentation for `power.t.test()`, the base R function built on the same standard error and sample size relationship this lesson's formula rests on.

=== step === complete
## What decides whether a test can detect anything, and the three levers that help

Run back through what Alderbrook's test showed.

- A $2.00 lift is not detectable or undetectable on its own. What decides that is the lift measured against its standard error, the z-statistic, not the size of the lift by itself.
- At the baseline test, 5,000 visitors per arm and sigma at $50.00, Alderbrook's $2.00 lift gave a standard error of $1.00 and a z of 2.00, just clearing the usual 1.96 line.
- Lever one, quadrupling the traffic to 20,000 visitors per arm, and lever two, halving sigma to $25.00, each independently doubled z to 4.00: more traffic buys detectability through a square root, a smaller sigma buys the same detectability one for one.
- Lever three, splitting the same 10,000 total visitors unevenly, 9,000 to Control and 1,000 to Treatment, dropped z to 1.20, below the line, even though the total traffic never changed.

One formula, the standard error of a difference in two means, and three ways to shrink it: more traffic, a smaller standard deviation, and an even split between the two arms.
