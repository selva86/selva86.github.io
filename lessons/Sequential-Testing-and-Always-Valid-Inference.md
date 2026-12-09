---
title: "Experiment Sensitivity Lesson 6: Sequential Testing and Always-Valid Inference"
catalog_blurb: "The fix for peeking at results early, and the extra sample size it costs."
description: "Fenwick checks a null checkout test daily: the naive interval false-alarms 45.98% of the time, nine times the rate it promised. A confidence sequence fixes it."
keywords: "sequential testing, always-valid inference, confidence sequence, mixture sequential probability ratio test, peeking, continuous monitoring, false-positive rate, Type I error, A/B testing, power"
post_type: "LESSON"
curriculum_id: "3.50.6"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "6"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_next: "A-B-n-Tests-and-Multiple-Comparisons.html"
course_prev: "CUPAC-Predictions-as-Covariates.html"
---

=== step === cover
## Sequential Testing and Always-Valid Inference

Today let's understand how often an experiment cries wolf when you check its results every day instead of waiting for the one day you planned to look.

Fenwick is an online retailer. It has redesigned its checkout page and wants to know if the redesign lifts revenue per visitor over the current page. Visitors arrive in matched pairs, one shown the current page and one shown the redesign, about 100 pairs a day. The team planned a single look after 40 days, 4,000 pairs.

But the dashboard updates after every pair, and the team watches it daily. Here is that dashboard for one simulated 40-day run where the redesign changes nothing.

::widget chart-plotter {"x":"pairs so far","y":"running mean lift","geoms":["line"],"data":[{"x":50,"y":10.13},{"x":55,"y":11.16},{"x":56,"y":11.32},{"x":57,"y":9.96},{"x":60,"y":9.16},{"x":65,"y":9.64},{"x":70,"y":11.97},{"x":80,"y":8.34},{"x":90,"y":6.02},{"x":100,"y":5.88},{"x":120,"y":6.54},{"x":140,"y":7.83},{"x":160,"y":6.22},{"x":180,"y":5.96},{"x":200,"y":5.71},{"x":250,"y":4.05},{"x":300,"y":3.31},{"x":350,"y":2.59},{"x":400,"y":1.94},{"x":450,"y":1.76},{"x":500,"y":1.91},{"x":600,"y":1.60},{"x":700,"y":0.91},{"x":800,"y":0.90},{"x":900,"y":-0.02},{"x":1000,"y":0.13},{"x":1200,"y":-0.15},{"x":1400,"y":-0.25},{"x":1600,"y":-0.24},{"x":1800,"y":0.35},{"x":2000,"y":0.46},{"x":2250,"y":0.32},{"x":2500,"y":0.18},{"x":2750,"y":0.09},{"x":3000,"y":0.28},{"x":3250,"y":0.32},{"x":3500,"y":0.47},{"x":3750,"y":0.53},{"x":4000,"y":0.33}]}

The running lift wanders well above zero at first, then settles toward it as more pairs pile up, even though the redesign changed nothing.

=== step === concept
## Why Fenwick's team wanted to check every day instead of waiting

Let's state Fenwick's setup precisely, for a single pre-chosen look.

Each arm's revenue per visitor has a standard deviation of \$30. A pair's revenue difference is the redesign's revenue minus the current page's revenue for that one matched pair. The two revenues are independent, so the variances add: 2 times 30 squared.

```r
# Find the variance of one visitor pair's revenue difference, and define
# the width of a single, pre-chosen 95% interval at any sample size n
Sig2 <- 2 * 30^2
naive_halfwidth <- function(n) qnorm(0.975) * sqrt(Sig2 / n)
Sig2
round(naive_halfwidth(4000), 2)
#> [1] 1800
#> [1] 1.31
```

So one pair's revenue difference has a variance of 1800. At the planned day 40, with 4,000 pairs banked, a 95% interval on the running lift extends \$1.31 on either side of the running lift.

That \$1.31 is a promise about one specific interval: the one you get by plugging n = 4,000 into this formula, computed once, at the n chosen before any data arrived. It says nothing about an interval computed at n = 50, n = 1,000, or any other n along the way. A promise about one n does not cover a habit of checking at every n, so a team watching a dashboard every day needs more than this one formula.

=== step === widget
## A single, pre-chosen look is exactly as honest as it claims

Before blaming the 95% recipe for anything, check that it does what it says when you use it as designed: pick the sample size in advance, then look once.

The widget below is not Fenwick's test. It draws a bell-shaped population and runs the standard z-interval recipe at a small, fixed sample size, n = 40, set before any sample is drawn. Run it and compare how often the interval contains the population's true value, over many repeated samples, with the 95% stamped on its label.

::widget ci-coverage {"method":"z","parent":"norm","n":40}

The bridge to Fenwick is conceptual, not numerical. The widget's n = 40 is nowhere near Fenwick's 4,000 pairs, and its population is not the pair-difference you just defined. What carries over is the one idea: 40 independent experiments, each honoring a single pre-chosen stopping point, deliver results that agree with the 95% stamped on the label. That is the 95% rate that day 40 alone would have delivered for Fenwick if the team had looked only once.

=== step === concept
## What peeking actually does: one interval, reused at every n
::prose-only the mechanism is stated against the single-look case the widget already showed

So the recipe is not the problem. What is Fenwick's team doing differently?

From day 1 (n = 50 pairs, half a day's worth) to day 40 (n = 4,000 pairs), the dashboard recomputes that same 95% interval with the naive half-width formula at whatever n has piled up so far. The rule is to stop and call the test the moment the interval excludes 0.

That sounds like one test run for 40 days. It is dozens of separate 95% intervals, one at every new n, each as honest as a single pre-chosen look. But the 95% guarantee covers only one of those intervals, the one computed at the n chosen in advance. When you check all of them and stop at the first one that excludes 0, you give ordinary chance that many separate chances to wander past 0, even when there is nothing there. Measure how often that happens directly instead of guessing.

=== step === quiz
## Quick check: an honest recipe versus an honest number of looks

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- The usual 95% cutoff is too lenient for a test this size, and a stricter cutoff would have kept Fenwick's dashboard honest on its own. ::no
- Each visitor pair's revenue difference has too large a standard deviation for a 95% interval to ever behave as advertised. ::no
- The single, pre-chosen 95% interval, at one n chosen in advance, is exactly as honest as it claims. What breaks Fenwick's dashboard is reusing that same interval at every new n from day 1 to day 40, something the 95% guarantee was never made about. ::ok Right. The recipe is not broken. The damage comes entirely from checking the same interval dozens of times instead of once. You can measure that damage directly.
- Fenwick simply has not collected enough pairs yet, and the interval would behave once n is larger. ::no

=== step === concept
## Measuring the damage: the false-positive rate under daily peeking

Measure how much damage reusing that interval does instead of taking anyone's word for it. Simulate many repeats of Fenwick's 40-day test with the redesign truly changing nothing, check the naive 95% interval at every pair from n = 50 onward, and count how often that interval excludes 0 at least once before day 40.

```r
# Simulate 5,000 repeats of Fenwick's 40-day test with NO true difference,
# and check the naive 95% interval at every pair from n = 50 to n = 4000
set.seed(42)
n_reps <- 5000
n_max <- 4000
diffs <- matrix(rnorm(n_reps * n_max, mean = 0, sd = sqrt(Sig2)), nrow = n_max, ncol = n_reps)
running_mean <- apply(diffs, 2, cumsum) / (1:n_max)
checkpoints <- 50:n_max
naive_bound <- naive_halfwidth(checkpoints)
naive_crosses <- colSums(abs(running_mean[checkpoints, ]) > naive_bound) > 0
round(mean(naive_crosses), 4)
#> [1] 0.4598
```

In all 5,000 simulated 40-day tests the redesign did nothing, yet checking the naive interval every day instead of once on day 40 raised a false alarm in 45.98% of them. That's over nine times the 5% the team thought it had signed up for. Johari, Pekelis and Walsh (2017) report the same shape of failure on real experimentation platforms: Type I error can climb fivefold even at 10,000 samples, a size common in online A/B testing.

=== step === concept
## The fix: a confidence sequence that widens enough to stay honest

So you cannot check the naive interval at every n and still trust what it says. Instead you want a band built from the start to be checked at every n, honest no matter how many times you look or when you decide to stop. That is a confidence sequence.

One way to build a confidence sequence is the mixture sequential probability ratio test. It mixes the likelihood ratio across a whole range of plausible lifts, weighting each candidate lift by a normal prior whose variance, written \(\gamma^2\), is tuned to the smallest lift worth catching quickly. For Fenwick that smallest lift is \$5, so \(\gamma^2 = 5^2 = 25\).

Let S stand for Sig2, the variance of one pair's revenue difference, and let \(s_n\) be the running mean lift after n pairs. The mixture likelihood ratio after n pairs works out to:

\[
\Lambda_n = \sqrt{\frac{S}{n\gamma^2+S}}\ \exp\left(\frac{n^2\gamma^2 s_n^2}{2S(n\gamma^2+S)}\right)
\]

Declare the test over the moment \(\Lambda_n\) climbs to \(1/\alpha\) or higher, where \(\alpha = 0.05\) is the same false-alarm budget as before. That is the same as watching the running mean \(s_n\) leave a band around 0 whose half-width shrinks as n grows:

\[
w(n) = \sqrt{\frac{S(n\gamma^2+S)}{n^2\gamma^2}\ \log\left(\frac{n\gamma^2+S}{\alpha^2 S}\right)}
\]

That w(n) is the always-valid half-width. Unlike the naive half-width, w(n) was built to stay honest no matter how many times you check it.

```r
# Build the always-valid half-width from the mixture sequential probability
# ratio test, tuned to flag a $5 lift, and compare it to the naive
# half-width at three sample sizes
gamma2 <- 5^2
alpha <- 0.05
halfwidth <- function(n) {
  sqrt(Sig2 * (n * gamma2 + Sig2) / (n^2 * gamma2) * log((n * gamma2 + Sig2) / (alpha^2 * Sig2)))
}
n_check <- c(50, 1000, 4000)
data.frame(n = n_check,
           naive = round(naive_halfwidth(n_check), 2),
           always_valid = round(halfwidth(n_check), 2))
#>      n naive always_valid
#> 1   50 11.76        23.93
#> 2 1000  2.63         4.10
#> 3 4000  1.31         2.14
```

At all three sample sizes, the always-valid half-width comes out wider than the naive one: close to twice as wide at n = 50 and n = 1,000, and about 1.6 times as wide at n = 4,000. That is the price of a band built to survive being checked at every n instead of only one. Check directly whether that price is worth paying instead of guessing.

=== step === concept
## Confirming the fix: the false-positive rate under the same daily peeking

The always-valid band is wider than the naive one at every n you just saw. Does that extra width buy back the honesty that daily peeking costs? Find out by running the same 5,000 simulated no-true-difference runs again, this time checking the always-valid band instead of the naive one at every pair.

```r
# Rerun the same 5,000-repeat, no-true-difference simulation, but check
# the always-valid band instead of the naive one, at every pair
av_bound <- halfwidth(checkpoints)
av_crosses <- colSums(abs(running_mean[checkpoints, ]) > av_bound) > 0
round(mean(av_crosses), 4)
#> [1] 0.0298
```

The always-valid band's false-positive rate comes out at 2.98%. Checked every day for 40 days on the same simulated data that gave the naive rule a 45.98% false-positive rate, the band stays inside its 5% budget. That is the point of a confidence sequence: it is built from the start to be checked continuously, so it does not depend on the "look only once" discipline the naive interval needs to stay honest.

=== step === concept
## The power it costs

So the always-valid band keeps its promise under daily peeking. What does that honesty cost?

```r
# How much wider is the always-valid band at day 40, and how many pairs
# would the naive band need to match that width?
width_ratio <- halfwidth(4000) / naive_halfwidth(4000)
equivalent_n <- uniroot(function(n) halfwidth(n) - naive_halfwidth(4000), c(4000, 50000))$root
round(width_ratio, 2)
round(equivalent_n)
#> [1] 1.63
#> [1] 11609
```

At day 40, the always-valid half-width is 1.63 times the naive one. Matching the naive band's day-40 precision would take about 11,600 pairs with the always-valid band instead of 4,000, roughly 2.9 times the planned sample size. That is the price of a band that stays honest at every look instead of just one.

Weigh that cost against what the band buys back when there is something to find. Simulate the same 40-day test again, this time with a genuine lift in every pair, the size the always-valid band was tuned to catch quickly, and see how fast the band notices.

```r
# Simulate 3,000 repeats of the same 40-day test, this time with a real
# $5 lift in every pair, and record the first pair where the always-valid
# band catches it
set.seed(2)
n_reps2 <- 3000
lift <- matrix(rnorm(n_reps2 * n_max, mean = 5, sd = sqrt(Sig2)), nrow = n_max, ncol = n_reps2)
lift_mean <- apply(lift, 2, cumsum) / (1:n_max)
av_bound_full <- halfwidth(1:n_max)
first_catch <- apply(abs(lift_mean) > av_bound_full, 2, function(col) which(col)[1])
round(mean(!is.na(first_catch)), 2)
median(first_catch, na.rm = TRUE)
#> [1] 1
#> [1] 543
```

All 3,000 simulated runs catch the lift before pair 4,000, and the typical run catches it by pair 543, well under a sixth of the way to the planned day 40. That is the full trade: the band is wider at any one sample size, but it stays honest under daily checking and still catches a real effect far earlier than waiting for the end would.

=== step === widget
## Watching one run: the fixed band breaks, the always-valid band holds

Averages over thousands of simulated runs are convincing, but it helps to watch one run up close. Here is one simulated 40-day test, with the redesign again truly doing nothing, and its running lift plotted against both bands: the naive one and the always-valid one.

::widget chart-plotter {"x":"pair","y":"value","geoms":["line"],"data":[{"x":50,"y":10.13,"fill":"Running mean"},{"x":55,"y":11.16,"fill":"Running mean"},{"x":56,"y":11.32,"fill":"Running mean"},{"x":57,"y":9.96,"fill":"Running mean"},{"x":60,"y":9.16,"fill":"Running mean"},{"x":65,"y":9.64,"fill":"Running mean"},{"x":70,"y":11.97,"fill":"Running mean"},{"x":80,"y":8.34,"fill":"Running mean"},{"x":90,"y":6.02,"fill":"Running mean"},{"x":100,"y":5.88,"fill":"Running mean"},{"x":120,"y":6.54,"fill":"Running mean"},{"x":140,"y":7.83,"fill":"Running mean"},{"x":160,"y":6.22,"fill":"Running mean"},{"x":180,"y":5.96,"fill":"Running mean"},{"x":200,"y":5.71,"fill":"Running mean"},{"x":250,"y":4.05,"fill":"Running mean"},{"x":300,"y":3.31,"fill":"Running mean"},{"x":350,"y":2.59,"fill":"Running mean"},{"x":400,"y":1.94,"fill":"Running mean"},{"x":450,"y":1.76,"fill":"Running mean"},{"x":500,"y":1.91,"fill":"Running mean"},{"x":600,"y":1.60,"fill":"Running mean"},{"x":700,"y":0.91,"fill":"Running mean"},{"x":800,"y":0.90,"fill":"Running mean"},{"x":900,"y":-0.02,"fill":"Running mean"},{"x":1000,"y":0.13,"fill":"Running mean"},{"x":1200,"y":-0.15,"fill":"Running mean"},{"x":1400,"y":-0.25,"fill":"Running mean"},{"x":1600,"y":-0.24,"fill":"Running mean"},{"x":1800,"y":0.35,"fill":"Running mean"},{"x":2000,"y":0.46,"fill":"Running mean"},{"x":2250,"y":0.32,"fill":"Running mean"},{"x":2500,"y":0.18,"fill":"Running mean"},{"x":2750,"y":0.09,"fill":"Running mean"},{"x":3000,"y":0.28,"fill":"Running mean"},{"x":3250,"y":0.32,"fill":"Running mean"},{"x":3500,"y":0.47,"fill":"Running mean"},{"x":3750,"y":0.53,"fill":"Running mean"},{"x":4000,"y":0.33,"fill":"Running mean"},{"x":50,"y":11.76,"fill":"Naive band (upper)"},{"x":55,"y":11.21,"fill":"Naive band (upper)"},{"x":56,"y":11.11,"fill":"Naive band (upper)"},{"x":57,"y":11.01,"fill":"Naive band (upper)"},{"x":60,"y":10.74,"fill":"Naive band (upper)"},{"x":65,"y":10.31,"fill":"Naive band (upper)"},{"x":70,"y":9.94,"fill":"Naive band (upper)"},{"x":80,"y":9.30,"fill":"Naive band (upper)"},{"x":90,"y":8.77,"fill":"Naive band (upper)"},{"x":100,"y":8.32,"fill":"Naive band (upper)"},{"x":120,"y":7.59,"fill":"Naive band (upper)"},{"x":140,"y":7.03,"fill":"Naive band (upper)"},{"x":160,"y":6.57,"fill":"Naive band (upper)"},{"x":180,"y":6.20,"fill":"Naive band (upper)"},{"x":200,"y":5.88,"fill":"Naive band (upper)"},{"x":250,"y":5.26,"fill":"Naive band (upper)"},{"x":300,"y":4.80,"fill":"Naive band (upper)"},{"x":350,"y":4.44,"fill":"Naive band (upper)"},{"x":400,"y":4.16,"fill":"Naive band (upper)"},{"x":450,"y":3.92,"fill":"Naive band (upper)"},{"x":500,"y":3.72,"fill":"Naive band (upper)"},{"x":600,"y":3.39,"fill":"Naive band (upper)"},{"x":700,"y":3.14,"fill":"Naive band (upper)"},{"x":800,"y":2.94,"fill":"Naive band (upper)"},{"x":900,"y":2.77,"fill":"Naive band (upper)"},{"x":1000,"y":2.63,"fill":"Naive band (upper)"},{"x":1200,"y":2.40,"fill":"Naive band (upper)"},{"x":1400,"y":2.22,"fill":"Naive band (upper)"},{"x":1600,"y":2.08,"fill":"Naive band (upper)"},{"x":1800,"y":1.96,"fill":"Naive band (upper)"},{"x":2000,"y":1.86,"fill":"Naive band (upper)"},{"x":2250,"y":1.75,"fill":"Naive band (upper)"},{"x":2500,"y":1.66,"fill":"Naive band (upper)"},{"x":2750,"y":1.59,"fill":"Naive band (upper)"},{"x":3000,"y":1.52,"fill":"Naive band (upper)"},{"x":3250,"y":1.46,"fill":"Naive band (upper)"},{"x":3500,"y":1.41,"fill":"Naive band (upper)"},{"x":3750,"y":1.36,"fill":"Naive band (upper)"},{"x":4000,"y":1.31,"fill":"Naive band (upper)"},{"x":50,"y":-11.76,"fill":"Naive band (lower)"},{"x":55,"y":-11.21,"fill":"Naive band (lower)"},{"x":56,"y":-11.11,"fill":"Naive band (lower)"},{"x":57,"y":-11.01,"fill":"Naive band (lower)"},{"x":60,"y":-10.74,"fill":"Naive band (lower)"},{"x":65,"y":-10.31,"fill":"Naive band (lower)"},{"x":70,"y":-9.94,"fill":"Naive band (lower)"},{"x":80,"y":-9.30,"fill":"Naive band (lower)"},{"x":90,"y":-8.77,"fill":"Naive band (lower)"},{"x":100,"y":-8.32,"fill":"Naive band (lower)"},{"x":120,"y":-7.59,"fill":"Naive band (lower)"},{"x":140,"y":-7.03,"fill":"Naive band (lower)"},{"x":160,"y":-6.57,"fill":"Naive band (lower)"},{"x":180,"y":-6.20,"fill":"Naive band (lower)"},{"x":200,"y":-5.88,"fill":"Naive band (lower)"},{"x":250,"y":-5.26,"fill":"Naive band (lower)"},{"x":300,"y":-4.80,"fill":"Naive band (lower)"},{"x":350,"y":-4.44,"fill":"Naive band (lower)"},{"x":400,"y":-4.16,"fill":"Naive band (lower)"},{"x":450,"y":-3.92,"fill":"Naive band (lower)"},{"x":500,"y":-3.72,"fill":"Naive band (lower)"},{"x":600,"y":-3.39,"fill":"Naive band (lower)"},{"x":700,"y":-3.14,"fill":"Naive band (lower)"},{"x":800,"y":-2.94,"fill":"Naive band (lower)"},{"x":900,"y":-2.77,"fill":"Naive band (lower)"},{"x":1000,"y":-2.63,"fill":"Naive band (lower)"},{"x":1200,"y":-2.40,"fill":"Naive band (lower)"},{"x":1400,"y":-2.22,"fill":"Naive band (lower)"},{"x":1600,"y":-2.08,"fill":"Naive band (lower)"},{"x":1800,"y":-1.96,"fill":"Naive band (lower)"},{"x":2000,"y":-1.86,"fill":"Naive band (lower)"},{"x":2250,"y":-1.75,"fill":"Naive band (lower)"},{"x":2500,"y":-1.66,"fill":"Naive band (lower)"},{"x":2750,"y":-1.59,"fill":"Naive band (lower)"},{"x":3000,"y":-1.52,"fill":"Naive band (lower)"},{"x":3250,"y":-1.46,"fill":"Naive band (lower)"},{"x":3500,"y":-1.41,"fill":"Naive band (lower)"},{"x":3750,"y":-1.36,"fill":"Naive band (lower)"},{"x":4000,"y":-1.31,"fill":"Naive band (lower)"},{"x":50,"y":23.93,"fill":"Always-valid band (upper)"},{"x":55,"y":22.26,"fill":"Always-valid band (upper)"},{"x":56,"y":21.96,"fill":"Always-valid band (upper)"},{"x":57,"y":21.68,"fill":"Always-valid band (upper)"},{"x":60,"y":20.87,"fill":"Always-valid band (upper)"},{"x":65,"y":19.68,"fill":"Always-valid band (upper)"},{"x":70,"y":18.65,"fill":"Always-valid band (upper)"},{"x":80,"y":16.97,"fill":"Always-valid band (upper)"},{"x":90,"y":15.65,"fill":"Always-valid band (upper)"},{"x":100,"y":14.58,"fill":"Always-valid band (upper)"},{"x":120,"y":12.94,"fill":"Always-valid band (upper)"},{"x":140,"y":11.73,"fill":"Always-valid band (upper)"},{"x":160,"y":10.81,"fill":"Always-valid band (upper)"},{"x":180,"y":10.07,"fill":"Always-valid band (upper)"},{"x":200,"y":9.47,"fill":"Always-valid band (upper)"},{"x":250,"y":8.33,"fill":"Always-valid band (upper)"},{"x":300,"y":7.54,"fill":"Always-valid band (upper)"},{"x":350,"y":6.94,"fill":"Always-valid band (upper)"},{"x":400,"y":6.47,"fill":"Always-valid band (upper)"},{"x":450,"y":6.08,"fill":"Always-valid band (upper)"},{"x":500,"y":5.76,"fill":"Always-valid band (upper)"},{"x":600,"y":5.26,"fill":"Always-valid band (upper)"},{"x":700,"y":4.87,"fill":"Always-valid band (upper)"},{"x":800,"y":4.56,"fill":"Always-valid band (upper)"},{"x":900,"y":4.31,"fill":"Always-valid band (upper)"},{"x":1000,"y":4.10,"fill":"Always-valid band (upper)"},{"x":1200,"y":3.75,"fill":"Always-valid band (upper)"},{"x":1400,"y":3.49,"fill":"Always-valid band (upper)"},{"x":1600,"y":3.28,"fill":"Always-valid band (upper)"},{"x":1800,"y":3.10,"fill":"Always-valid band (upper)"},{"x":2000,"y":2.95,"fill":"Always-valid band (upper)"},{"x":2250,"y":2.80,"fill":"Always-valid band (upper)"},{"x":2500,"y":2.66,"fill":"Always-valid band (upper)"},{"x":2750,"y":2.55,"fill":"Always-valid band (upper)"},{"x":3000,"y":2.45,"fill":"Always-valid band (upper)"},{"x":3250,"y":2.36,"fill":"Always-valid band (upper)"},{"x":3500,"y":2.28,"fill":"Always-valid band (upper)"},{"x":3750,"y":2.21,"fill":"Always-valid band (upper)"},{"x":4000,"y":2.14,"fill":"Always-valid band (upper)"},{"x":50,"y":-23.93,"fill":"Always-valid band (lower)"},{"x":55,"y":-22.26,"fill":"Always-valid band (lower)"},{"x":56,"y":-21.96,"fill":"Always-valid band (lower)"},{"x":57,"y":-21.68,"fill":"Always-valid band (lower)"},{"x":60,"y":-20.87,"fill":"Always-valid band (lower)"},{"x":65,"y":-19.68,"fill":"Always-valid band (lower)"},{"x":70,"y":-18.65,"fill":"Always-valid band (lower)"},{"x":80,"y":-16.97,"fill":"Always-valid band (lower)"},{"x":90,"y":-15.65,"fill":"Always-valid band (lower)"},{"x":100,"y":-14.58,"fill":"Always-valid band (lower)"},{"x":120,"y":-12.94,"fill":"Always-valid band (lower)"},{"x":140,"y":-11.73,"fill":"Always-valid band (lower)"},{"x":160,"y":-10.81,"fill":"Always-valid band (lower)"},{"x":180,"y":-10.07,"fill":"Always-valid band (lower)"},{"x":200,"y":-9.47,"fill":"Always-valid band (lower)"},{"x":250,"y":-8.33,"fill":"Always-valid band (lower)"},{"x":300,"y":-7.54,"fill":"Always-valid band (lower)"},{"x":350,"y":-6.94,"fill":"Always-valid band (lower)"},{"x":400,"y":-6.47,"fill":"Always-valid band (lower)"},{"x":450,"y":-6.08,"fill":"Always-valid band (lower)"},{"x":500,"y":-5.76,"fill":"Always-valid band (lower)"},{"x":600,"y":-5.26,"fill":"Always-valid band (lower)"},{"x":700,"y":-4.87,"fill":"Always-valid band (lower)"},{"x":800,"y":-4.56,"fill":"Always-valid band (lower)"},{"x":900,"y":-4.31,"fill":"Always-valid band (lower)"},{"x":1000,"y":-4.10,"fill":"Always-valid band (lower)"},{"x":1200,"y":-3.75,"fill":"Always-valid band (lower)"},{"x":1400,"y":-3.49,"fill":"Always-valid band (lower)"},{"x":1600,"y":-3.28,"fill":"Always-valid band (lower)"},{"x":1800,"y":-3.10,"fill":"Always-valid band (lower)"},{"x":2000,"y":-2.95,"fill":"Always-valid band (lower)"},{"x":2250,"y":-2.80,"fill":"Always-valid band (lower)"},{"x":2500,"y":-2.66,"fill":"Always-valid band (lower)"},{"x":2750,"y":-2.55,"fill":"Always-valid band (lower)"},{"x":3000,"y":-2.45,"fill":"Always-valid band (lower)"},{"x":3250,"y":-2.36,"fill":"Always-valid band (lower)"},{"x":3500,"y":-2.28,"fill":"Always-valid band (lower)"},{"x":3750,"y":-2.21,"fill":"Always-valid band (lower)"},{"x":4000,"y":-2.14,"fill":"Always-valid band (lower)"}],"code":{"line":"ggplot(df, aes(pair, value, color = group)) +\n  geom_line() +\n  scale_color_manual(values = c(\"Running mean\" = \"#1f7a55\", \"Naive band (upper)\" = \"#b5631a\", \"Naive band (lower)\" = \"#b5631a\", \"Always-valid band (upper)\" = \"#2563a8\", \"Always-valid band (lower)\" = \"#2563a8\"))"}}

By pair 56, the running lift reaches \$11.32 and the naive band's half-width at that same n has already shrunk to \$11.11. The running lift crosses the naive band less than a day into the test, and a team watching only that band would stop right there and call a lift that was never real. At pair 56 the always-valid band is still \$21.96 wide on either side, nowhere close to being crossed. By pair 4,000, the running lift has settled to \$0.33 and the always-valid band has narrowed to \$2.14. The running lift never reaches the always-valid band at any point across the 4,000 pairs.

=== step === quiz
## Closing quiz: reading what the fix buys and what it costs

::quiz {"correct": 4, "gate": true, "difficulty": "intermediate"}
- The always-valid band is strictly better in every way: it is narrower than the naive band at every n, so there is no real tradeoff to weigh. ::no
- The always-valid band only fixes the false-positive rate under daily peeking. It is exactly as wide as the naive band at any given n, so nothing is given up to get it. ::no
- The always-valid band only pays off in needing more pairs. Its false-positive rate under daily peeking is no better than the naive band's 45.98%. ::no
- The always-valid band keeps the false-positive rate near its 5% target under daily peeking, 2.98% against the naive band's 45.98%, but it does that by running 1.63 times as wide at day 40, costing about 11,600 pairs to match the naive band's day-40 precision. A real lift the size it was tuned to catch is still caught early, typically by pair 543. ::ok Right. That is the trade: a wider band at any one n buys honesty at every look, and it still catches a real effect long before the fixed-horizon day 40 would.
- Checking a confidence sequence every day is identical to checking a fixed 95% interval every day; nothing about the band itself changes. ::no

=== step === tryit
## Your turn: compute the always-valid half-width for a new day

`naive_halfwidth()` and `halfwidth()` are both still defined in this session. The code below computes both at n = 4,000, the planned day 40. Edit it to compute both at n = 2,000, day 20 instead, and find the ratio between them.

```r
# Compute both half-widths, and their ratio, at a given pair count
n <- 4000
round(naive_halfwidth(n), 2)
round(halfwidth(n), 2)
round(halfwidth(n) / naive_halfwidth(n), 2)
```
::check {"regex": "n\\s*<-\\s*2000", "gate": true, "difficulty": "intermediate", "ok": "Right: at n = 2,000, the naive half-width is \\$1.86 and the always-valid half-width is \\$2.95, a ratio of 1.59. That is a touch smaller than the 1.63 at day 40, because the extra width of the always-valid band shrinks, relatively, as n grows.", "no": "Change the one line n <- 4000 to n <- 2000. All three lines below it reuse n, so that single edit recomputes everything at day 20."}
::solution
```r
# Compute both half-widths, and their ratio, at n = 2,000 pairs (day 20)
n <- 2000
round(naive_halfwidth(n), 2)
round(halfwidth(n), 2)
round(halfwidth(n) / naive_halfwidth(n), 2)
#> [1] 1.86
#> [1] 2.95
#> [1] 1.59
```

=== step === concept
## References

- [Always Valid Inference: Bringing Sequential Analysis to A/B Testing](https://arxiv.org/abs/1512.04922) - Johari, R., Pekelis, L., and Walsh, D. (2017), arXiv:1512.04922. The mixture sequential probability ratio test and the always-valid p-value and confidence sequence this lesson builds from.
- [Statistical Methods Related to the Law of the Iterated Logarithm](https://doi.org/10.1214/aoms/1177696786) - Robbins, H. (1970), Annals of Mathematical Statistics, 41(5), 1397-1409. The paper that introduced the mixture sequential probability ratio test.
- [Sequential Tests of Statistical Hypotheses](https://doi.org/10.1214/aoms/1177731118) - Wald, A. (1945), Annals of Mathematical Statistics, 16(2), 117-186. The original sequential probability ratio test the mixture version generalizes.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., and Xu, Y. (2020), Cambridge University Press. Covers continuous monitoring and peeking in applied A/B testing practice.

=== step === complete
## What continuous monitoring costs, and what buys it back

A single, pre-chosen look delivers its 95% as advertised. Checking that same naive interval every day instead pushes the false-positive rate up to 45.98%. A confidence sequence built to be checked at every look holds that rate at 2.98%, in exchange for running 1.63 times as wide at day 40.

So the next time you are tempted to check a dashboard before a test's planned end, the choice is never "peek or don't peek." It is "peek with a band built for peeking, or don't peek at all."
