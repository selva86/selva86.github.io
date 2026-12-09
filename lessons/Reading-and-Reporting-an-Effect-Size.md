---
title: "Decision Making and Communication Lesson 1: Reading and Reporting an Effect Size"
catalog_blurb: "How to report a lift correctly and avoid effect sizes that mislead a decision."
description: "Calder's checkout lift looks tiny in absolute terms but 15% in relative terms, and standardising it can make the wrong metric look like the bigger win."
keywords: "effect size, absolute lift, relative lift, confidence interval, delta method, Cohen's d, Cohen's h, standardised effect size, A/B testing, product metrics"
post_type: "LESSON"
curriculum_id: "3.100.1"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-decision"
course_title: "Decision Making and Communication"
course_lesson: "1"
course_total: "11"
course_landing: "Decision-Making-and-Communication-Course.html"
course_next: "Statistical-and-Practical-Significance.html"
course_prev: ""
---

=== step === cover
## Reading and Reporting an Effect Size

Today let's understand how to report the size of a result from an experiment, not just whether it happened, and why the same test can look big by one number and small by another.

Calder is an online furniture retailer. It tests a redesigned one-page checkout against its existing three-page checkout: 20,000 shoppers take part, 10,000 see the old three-page checkout and 10,000 see the new one-page checkout.

One metric that comes off that test is checkout completion: the share of shoppers who finish buying. The control arm completes at 4.0%. The treatment arm completes at 4.6%.

Here is that gap as two bars.

::widget chart-plotter {"data":[{"x":"Control","y":4.0,"fill":"Control"},{"x":"Treatment","y":4.6,"fill":"Treatment"}],"geoms":["bar"],"x":"arm","y":"checkout completion rate (percent)"}

Look at how small that gap looks sitting between the two bars. That is exactly the question this lesson answers: how to report a gap like this one so that the number you hand over says what it actually means.

=== step === concept
## Absolute lift and relative lift, defined

Let's start by putting a number on that gap.

The control arm's checkout completion rate is 4.0%. Out of 10,000 shoppers, 400 completed checkout. The treatment arm's rate is 4.6%. Out of its own 10,000 shoppers, 460 completed checkout.

Press Run.

```r
# Compute Calder's checkout completion rate for each arm, then the absolute and relative lift
conv_ctrl <- rep(c(1, 0), times = c(400, 9600))
conv_trt <- rep(c(1, 0), times = c(460, 9540))

conv_ctrl_rate <- mean(conv_ctrl)
conv_trt_rate <- mean(conv_trt)
conv_ctrl_rate
conv_trt_rate
#> [1] 0.04
#> [1] 0.046

abs_lift_conv <- conv_trt_rate - conv_ctrl_rate
rel_lift_conv <- abs_lift_conv / conv_ctrl_rate
abs_lift_conv
rel_lift_conv
#> [1] 0.006
#> [1] 0.15
```

`conv_ctrl` and `conv_trt` are 10,000 ones and zeros each, a 1 for a shopper who completed checkout and a 0 for one who did not. `mean()` on a column of ones and zeros is just the share of ones, so it gives each arm's completion rate directly: 0.04 for control, 0.046 for treatment.

`abs_lift_conv` is the **absolute lift**: treatment's rate minus control's rate, 0.046 minus 0.04, 0.006. Multiply that by 100 and it reads as 0.6 **percentage points**. That phrase matters here. 0.6 percentage points is not the same thing as 0.6%. Completion rose from a rate of 4.0% to a rate of 4.6%, and the gap between those two rates, in points, is 0.6.

`rel_lift_conv` is the **relative lift**: the absolute lift divided by control's own rate, 0.006 divided by 0.04, 0.15. That is 15%: treatment's rate is 15% bigger than control's, relative to where control started.

The same gap produces two different numbers. Neither one is wrong. The absolute lift answers "how many more points did completion gain?" The relative lift answers "how much bigger is that gain, compared to where completion started?" Which one you reach for depends on which question you are actually being asked.

=== step === concept
## The same two lifts on a continuous metric

Checkout completion is a **proportion**: each shopper either buys or does not. Calder's test also measures something different in kind, a **continuous** metric: how many minutes each shopper spends in a session before checking out.

`dur_ctrl` and `dur_trt` below are 10,000 simulated session lengths per arm, built so that control's average lands exactly on 6.00 minutes and treatment's lands exactly on 6.30 minutes, both with a standard deviation of 3.00 minutes.

```r
# Compute Calder's average session duration for each arm, then the absolute and relative lift
set.seed(42)
z1 <- rnorm(10000)
dur_ctrl <- (z1 - mean(z1)) / sd(z1) * 3 + 6

set.seed(43)
z2 <- rnorm(10000)
dur_trt <- (z2 - mean(z2)) / sd(z2) * 3 + 6.3

dur_ctrl_mean <- mean(dur_ctrl)
dur_trt_mean <- mean(dur_trt)
dur_ctrl_mean
dur_trt_mean
#> [1] 6
#> [1] 6.3

abs_lift_dur <- dur_trt_mean - dur_ctrl_mean
rel_lift_dur <- abs_lift_dur / dur_ctrl_mean
abs_lift_dur
rel_lift_dur
#> [1] 0.3
#> [1] 0.05
```

The same two definitions carry over untouched. `abs_lift_dur` is treatment's mean minus control's mean, 6.30 minus 6.00, 0.30 minutes. `rel_lift_dur` is that absolute lift divided by control's own mean, 0.30 divided by 6.00, 0.05, or 5%.

Absolute lift and relative lift are not tied to proportions. They are two ways of describing any gap between two numbers, a proportion or a continuous mean alike.

But look at what just happened between the two metrics. Checkout completion's relative lift is 15%. Session duration's relative lift is only 5%, a third as big, on the exact same 20,000-shopper test. Which one of those is really the bigger effect?

=== step === widget
## Comparing the two metrics' relative lift side by side

Here are those two relative lifts side by side, on one chart.

::widget chart-plotter {"data":[{"x":"Checkout completion","y":15,"fill":"Checkout completion"},{"x":"Session duration","y":5,"fill":"Session duration"}],"geoms":["bar"],"x":"metric","y":"relative lift (percent)"}

Checkout completion's bar stands three times as tall as session duration's. Read only the relative lift, and checkout completion looks like the metric that moved the most.

=== step === concept
## Why the interval on relative lift is not symmetric

A single lift number, 0.6 points or 15%, is one estimate from one test. Reporting it on its own hides how much that estimate could still move around. The usual way to show that is a 95% **confidence interval**: a range built so that, under repeated tests like this one, it would contain the true lift about 95% of the time.

Build that interval for the absolute lift first. Checkout completion is a proportion in each arm, so the standard error of the gap between two proportions is:

\[ SE_{abs} = \sqrt{\frac{p_{ctrl}(1-p_{ctrl})}{n_{ctrl}} + \frac{p_{trt}(1-p_{trt})}{n_{trt}}} \]

where \(p_{ctrl}\) and \(p_{trt}\) are the two completion rates and \(n_{ctrl}\) and \(n_{trt}\) are the two arm sizes, 10,000 each. The 95% interval is the lift plus or minus 1.96 times that standard error, 1.96 being the multiple that carves out the middle 95% of a near-normal distribution.

Now build an interval for the relative lift, 15%. A relative lift is a **ratio**, treatment's rate divided by control's rate, 1.15, minus 1. A ratio does not spread out symmetrically the way a plain difference does.

So instead, take its natural log first. On the log scale, the ratio's spread is close to symmetric and close to normal, with standard error:

\[ SE_{\log} = \sqrt{\frac{1-p_{ctrl}}{n_{ctrl}\,p_{ctrl}} + \frac{1-p_{trt}}{n_{trt}\,p_{trt}}} \]

Build the interval there, symmetric around \(\log(p_{trt}/p_{ctrl})\), then undo the log by exponentiating both ends back to an ordinary ratio, and subtract 1 to read it as a percentage lift again. This two-step route, log first, then back, is what the **delta method** does for any quantity that is naturally a ratio.

Compute both intervals, and plot them one above the other.

```r
# Compute the 95% interval on the absolute lift and on the relative lift, then plot both
library(ggplot2)

se_abs <- sqrt(conv_ctrl_rate * (1 - conv_ctrl_rate) / 10000 +
  conv_trt_rate * (1 - conv_trt_rate) / 10000)
abs_lo <- (abs_lift_conv - 1.96 * se_abs) * 100
abs_hi <- (abs_lift_conv + 1.96 * se_abs) * 100

log_ratio <- log(conv_trt_rate / conv_ctrl_rate)
se_log <- sqrt((1 - conv_ctrl_rate) / (10000 * conv_ctrl_rate) +
  (1 - conv_trt_rate) / (10000 * conv_trt_rate))
rel_lo <- (exp(log_ratio - 1.96 * se_log) - 1) * 100
rel_hi <- (exp(log_ratio + 1.96 * se_log) - 1) * 100

intervals <- data.frame(
  metric = c("Absolute lift (points)", "Relative lift (percent)"),
  estimate = round(c(abs_lift_conv * 100, rel_lift_conv * 100), 2),
  lower = round(c(abs_lo, rel_lo), 2),
  upper = round(c(abs_hi, rel_hi), 2)
)
intervals
#>                    metric estimate lower upper
#> 1  Absolute lift (points)      0.6  0.04  1.16
#> 2 Relative lift (percent)     15.0  0.87 31.11

ggplot(intervals, aes(x = estimate, y = metric)) +
  geom_pointrange(aes(xmin = lower, xmax = upper))
```

Read the table first. The absolute lift's interval is 0.04 to 1.16 points, around a point estimate of 0.6: 0.56 points below it, 0.56 points above it. The margins are equal on both sides, because a plain difference between two near-normal numbers spreads out the same way in both directions.

The relative lift's interval is 0.87% to 31.11%, around a point estimate of 15%: 14.1 points below it, 16.1 points above it, not an equal margin on both sides. The plot shows it directly: the top row's bar reaches noticeably further to the right of its dot than to the left of it.

Here is why. The interval was built symmetric in log units, around \(\log(1.15)\).

But moving that same fixed distance up and down in log units does not move the same fixed distance once you exponentiate back, because the exponential function grows faster the higher it starts from.

Stepping up from \(\log(1.15)\) by 1.96 standard errors multiplies the ratio by a bigger factor than stepping down by the same 1.96 standard errors divides it by. A symmetric step on the log scale becomes a lopsided step once it lands back on the percentage scale you actually read.

So an asymmetric interval on a relative lift is not a mistake and it is not a sign that the underlying data is skewed. It is what the log-and-back construction always produces, every time the point estimate itself sits above 1.

=== step === quiz
## Quick check: reading a skewed interval

Calder's relative conversion lift of 15% comes back with a 95% interval of roughly 0.9% to 31.1%, visibly longer above 15% than below it. What should you conclude?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- The underlying conversion data must itself be skewed. ::no
- This is expected. The interval is built symmetric on the log scale, and only looks uneven once it is converted back into a percentage. ::ok Right. The log-and-back construction behind a relative lift's interval always produces this shape once the point estimate sits above 1. It says nothing about the shape of the underlying data.
- Someone made an arithmetic mistake. A correct interval always has equal margins on both sides. ::no Equal margins only hold for a plain difference's interval, the way the absolute lift's 0.04-to-1.16 interval sits evenly around 0.6. A ratio's interval is built symmetric on the log scale, not on the percentage scale, so once it is converted back it comes out lopsided on purpose, not by mistake. The data being skewed is not the cause either: the asymmetry comes from the ratio's own construction, whatever the data looks like.

=== step === concept
## Standardising effect sizes across metrics

Checkout completion's relative lift, 15%, and session duration's relative lift, 5%, are not actually comparable the way they look. One is a lift in a proportion, the other a lift in a mean measured in minutes. To set two different metrics on one scale, you need a **standardised effect size**: a lift re-expressed in units that do not depend on what the metric itself is measured in.

For a continuous metric like session duration, that standardised size is **Cohen's d**: the absolute lift divided by the metric's own standard deviation.

\[ d = \frac{\bar{x}_{trt} - \bar{x}_{ctrl}}{s} \]

For a proportion like checkout completion, dividing by a standard deviation does not work the same way, because a proportion's spread already depends on the proportion itself. Instead, **Cohen's h** first applies an **arcsine square-root transform** to each rate. That is a standard fix that puts proportions on a scale where a gap of the same size counts the same everywhere between 0 and 1, not more in the middle and less near the edges, the way raw percentage points do. Then it takes the plain difference on that transformed scale.

\[ h = 2\arcsin(\sqrt{p_{trt}}) - 2\arcsin(\sqrt{p_{ctrl}}) \]

```r
# Standardise duration's lift as Cohen's d and conversion's lift as Cohen's h
cohen_d <- (dur_trt_mean - dur_ctrl_mean) / sd(dur_ctrl)
cohen_h <- 2 * asin(sqrt(conv_trt_rate)) - 2 * asin(sqrt(conv_ctrl_rate))
round(cohen_d, 2)
round(cohen_h, 2)
round(cohen_h, 4)
#> [1] 0.1
#> [1] 0.03
#> [1] 0.0296
```

Session duration's Cohen's d is 0.10: the lift expressed in standard deviations instead of minutes. Checkout completion's Cohen's h is 0.0296, which rounds to 0.03: the lift expressed on the arcsine-based scale instead of percentage points.

Neither number carries a unit anymore, points or minutes or percent. That is exactly what lets you set them side by side on one axis, something you could not honestly do with conversion's 0.6 points against duration's 0.30 minutes.

=== step === widget
## Comparing two standardised effect sizes on one axis

::widget chart-plotter {"data":[{"x":"Checkout completion","y":0.03,"fill":"Checkout completion"},{"x":"Session duration","y":0.1,"fill":"Session duration"}],"geoms":["bar"],"x":"metric","y":"standardised effect size"}

Read only this chart, and session duration's bar stands about three times as tall as checkout completion's: 0.10 against 0.03. Standardising flipped which metric looks bigger. On the relative-lift chart, checkout completion was the taller bar. Here, session duration is.

=== step === concept
## Why a bigger standardised number can mislead a product decision

::prose-only reuses steps 7 and 8's own numbers, no new computation

Session duration's Cohen's d, 0.10, looks three times the size of checkout completion's Cohen's h, 0.03. Read at face value, that says session duration moved more.

But translate each one back into its own metric's real units, and the picture reverses. Session duration's lift is 0.30 extra minutes of browsing per session: a secondary signal of engagement, useful to know, but not revenue on its own. Checkout completion's lift is 0.6 extra percentage points of shoppers who actually complete a purchase: an outcome that turns directly into revenue, for every one of Calder's 20,000 shoppers.

Comparing 0.10 against 0.03 and stopping there would say session duration is the more important effect. That is exactly backwards from which effect Calder's business should actually care about.

A standardised effect size does its job well: it lets you set two different metrics side by side on one scale. But the number it gives only means something once you translate it back into its own metric's real units and weigh that against what the metric is actually worth to the business. Skip that translation, and the bigger bar on the standardised chart can point you at the wrong decision.

=== step === quiz
## Quiz: which effect size would mislead you

Calder runs a second redesign test. A secondary click-through metric comes back with a Cohen's d of 0.22. The primary purchase-rate metric comes back with a Cohen's h of 0.07. Someone on the team concludes the click-through effect matters more, because its standardised size is bigger.

::quiz {"correct": 2, "gate": true, "difficulty": "advanced"}
- The bigger standardised number always marks the more important effect. ::no
- That conclusion does not follow yet. Each size needs translating back into its own metric's real units and business weight first, the same trap session duration's number set earlier in this lesson. ::ok Right. A Cohen's d of 0.22 and a Cohen's h of 0.07 sit on the same unitless scale, but the scale only tells you which number is bigger, not which effect matters more to the business. That still needs each one translated back into minutes, points, dollars, or whatever the metric actually counts.
- A Cohen's d and a Cohen's h can never be compared at all. ::no The two can be read side by side. They sit on the same standardised scale on purpose, so a bigger number is at least directly comparable to a smaller one. What you cannot do is trust that comparison at face value. The bigger standardised number does not automatically mark the more important effect, not until both are translated back into their own metric's real units and weighed against what each metric is worth.

=== step === tryit
## Your turn: compute, standardise and compare

Calder runs a second test, with two different metrics: an email signup rate, control 2.5%, treatment 2.8%, and a page-load time in seconds, control mean 3.00, treatment mean 2.85, both arms with a standard deviation of 1.00.

For each pair, compute the absolute lift, the relative lift and a standardised effect size: Cohen's h for the signup rate, since it is a proportion, Cohen's d for load time, since it is a continuous mean. Then print both standardised sizes together, so you can compare them.

```r
# Two new Calder metrics: an email signup rate and a page-load time in seconds
signup_ctrl <- rep(c(1, 0), times = c(250, 9750))
signup_trt <- rep(c(1, 0), times = c(280, 9720))

set.seed(44)
z3 <- rnorm(10000)
load_ctrl <- (z3 - mean(z3)) / sd(z3) * 1 + 3.00

set.seed(45)
z4 <- rnorm(10000)
load_trt <- (z4 - mean(z4)) / sd(z4) * 1 + 2.85

# Compute each pair's absolute lift, relative lift and standardised effect
# size (Cohen's h for signup rate, Cohen's d for load time). Round each
# standardised size to 4 decimals, then print both together.
# Press Check when it prints.
```

::check {"regex": "0\\.0187[\\s\\S]*-0\\.15", "gate": true, "difficulty": "intermediate", "ok": "Right: load time's standardised size, Cohen's d of -0.15, is larger in magnitude than signup rate's Cohen's h of 0.0187. But a faster page load is only worth something once those 0.15 seconds are translated back into whatever that speed is actually worth to Calder, the same translation session duration needed earlier in this lesson. A bigger standardised size is never the end of the comparison on its own.", "no": "Compute each pair the same way the earlier conversion and duration steps did: mean(trt) - mean(ctrl) for the absolute lift, that divided by mean(ctrl) for the relative lift, then a 2 * asin(sqrt(.)) difference for signup rate's Cohen's h and (mean(trt) - mean(ctrl)) / sd(ctrl) for load time's Cohen's d. Round both standardised sizes to 4 decimals and print them together to compare them."}
::solution
```r
# Compute absolute lift, relative lift and standardised effect size for both pairs, then compare
signup_abs <- mean(signup_trt) - mean(signup_ctrl)
signup_rel <- signup_abs / mean(signup_ctrl)
signup_h <- 2 * asin(sqrt(mean(signup_trt))) - 2 * asin(sqrt(mean(signup_ctrl)))

# Same three numbers for load time
load_abs <- mean(load_trt) - mean(load_ctrl)
load_rel <- load_abs / mean(load_ctrl)
load_d <- (mean(load_trt) - mean(load_ctrl)) / sd(load_ctrl)

round(signup_abs * 100, 2)
round(signup_rel * 100, 2)
#> [1] 0.3
#> [1] 12

round(load_abs, 2)
round(load_rel * 100, 2)
#> [1] -0.15
#> [1] -5

round(c(signup_h = signup_h, load_d = load_d), 4)
#> signup_h   load_d 
#>   0.0187  -0.1500 
```

Signup rate's absolute lift is 0.3 percentage points, a 12% relative lift, and a Cohen's h of 0.0187. Load time's absolute lift is -0.15 seconds, a -5% relative lift, and a Cohen's d of -0.15: the negative sign just means load time went down, a faster page, which here is the improvement. Compare the two standardised sizes by their size alone, ignoring sign, and load time's 0.15 is the larger one.

=== step === concept
## References

- [Statistical Power Analysis for the Behavioral Sciences](https://search.worldcat.org/title/17877467) - Cohen, J. (1988). The source of Cohen's d and Cohen's h, the two standardised effect sizes this lesson computes for Calder's two metrics.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D. and Xu, Y. (2020), Cambridge University Press. Covers reporting a relative, percent-change lift in online experiments, the quantity this lesson builds an asymmetric interval around.
- [Applying the Delta Method in Metric Analytics: A Practical Guide with Novel Ideas](https://doi.org/10.1145/3219819.3219919) - Deng, A., Knoblich, U. and Lu, J. (2018), KDD '18: 24th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining. The delta-method construction behind the log-scale interval this lesson builds for the relative lift.
- [Calculating and Reporting Effect Sizes to Facilitate Cumulative Science](https://doi.org/10.3389/fpsyg.2013.00863) - Lakens, D. (2013), Frontiers in Psychology, 4, 863. On computing and reporting standardised effect sizes, and their limits when comparing across different measures.
- [It's the Effect Size, Stupid: What Effect Size Is and Why It Is Important](https://cebma.org/assets/Uploads/Coe-2002.pdf) - Coe, R. (2002), paper presented at the British Educational Research Association annual conference, Exeter. On the gap between a raw effect and a standardised one, and how reporting only the standardised number can mislead a decision.

=== step === complete
## What you can do now with an effect size

Calder's checkout test produced one gap, read four different ways. Checkout completion rose 0.6 percentage points, a 15% relative lift. Session duration rose 0.30 minutes, only a 5% relative lift. The relative lift's 95% interval ran from 0.87% to 31.11%, wider above 15% than below it, because a ratio's interval is built symmetric on the log scale and only looks lopsided once it is converted back. And session duration's Cohen's d of 0.10 looked three times checkout completion's Cohen's h of 0.03, even though checkout completion is the metric that drives Calder's revenue directly.

To recap:

- **Absolute lift** is a plain difference, treatment minus control. **Relative lift** is that difference divided by control's own value. Neither is wrong; they answer different questions.
- A confidence interval on a relative lift is built symmetric on the log scale, then exponentiated back, which stretches it unevenly once it lands back on a percentage scale. That is expected, not a sign of a mistake or of skewed data.
- A **standardised effect size**, Cohen's d for a continuous metric, Cohen's h for a proportion, puts two different metrics on one unitless scale so you can set them side by side.
- A bigger standardised number is not automatically the more important effect. Translate each one back into its own metric's real units and what that metric is worth to the business before trusting the comparison.

The next part of this course looks at what happens once you have an effect size in hand: when a statistically significant result is not actually worth shipping, and when a result that misses significance is still worth shipping anyway.
