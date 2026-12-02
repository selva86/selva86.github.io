---
title: "Experiment Trustworthiness Lesson 6: Peeking and Alpha Inflation"
catalog_blurb: "Why checking an A/B test every morning inflates its false-alarm rate, and the fix."
description: "Keel & Co checks a null A/B test every morning and stops at the first win. See how much that habit inflates the false-alarm rate, and the two honest fixes."
keywords: "peeking, alpha inflation, repeated significance testing, false-alarm rate, Type I error, sequential testing, stopping rule, p-value monitoring, A/B testing, two-proportion z-test"
post_type: "LESSON"
curriculum_id: "3.40.6"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "pds-trust"
course_title: "Experiment Trustworthiness"
course_lesson: "6"
course_total: "7"
course_landing: "Experiment-Trustworthiness-Course.html"
course_next: "Trustworthiness-Quiz.html"
course_prev: "Simpsons-Paradox.html"
---

=== step === cover
## Peeking and Alpha Inflation

Today let's understand what happens to a test's honesty once you start checking it every single morning.

Keel & Co is an online eyewear retailer. It has just added a virtual try-on button to its product page, so a shopper can hold a pair of glasses up against their own photo before buying. The team wants to know if that button lifts conversions, so they run an A/B test: the current product page against the page with the new button, 500 new visitors assigned to each version every day, for a planned 21 days.

Priya, the team's data scientist, set the test up properly. She agreed in advance on a statistical test to run on the conversion rates, and on calling the button a winner the moment that test comes back significant. But like a lot of experimenters, she also has a habit: she opens the dashboard every single morning to check on the test, and if it looks significant before day 21, she plans to stop right there and ship the button.

To see why that habit is risky, suppose the button, by design, changes nothing at all: both the current page and the new one truly convert at 8%. Any "win" the dashboard reports over those 21 days then has to be a false alarm, pure noise mistaken for a real effect.

If you treated each of the 21 mornings as its own separate 5% chance of a false alarm, with no connection to any other morning, simple probability says at least one of those 21 chances comes up a false alarm 1 minus 0.95 to the power 21 of the time. That works out to about 65.9%, roughly two chances in three. That is a lot of false alarms for a test that is only supposed to raise one 5% of the time.

The simulator below runs exactly that: 21 trials, each one a 5% chance of looking like a win, and counts how many of the 21 come up a win.

::widget luck-simulator {"trials": 21, "p": 0.05, "observed": 1, "unit": "day that looks like a win", "seed": 7}

Run it a few times, in batches of 21, and watch how often at least one of the 21 trials comes up a win purely by chance.

=== step === concept
## The test behind the daily dashboard
::prose-only the setup is stated in words here, grounded in step 1's numbers; the first computed visual arrives two steps later

Let's lay out Keel & Co's test completely before going any further, since every number from here on builds on this setup.

Call the current product page, with no try-on button, variant A. Call the page with the new button variant B. Every day, 500 new visitors are randomly assigned to variant A and another 500 new visitors to variant B, for a planned 21 days. By the time the test is scheduled to end, that is up to 10,500 visitors on each side.

For this lesson, both variant A and variant B are set to truly convert at the same rate, 8%. The button does nothing. That is not a guess. It is how this lesson's example is built, on purpose, so that anything the test reports over the next 21 days can only be a false alarm, never a real effect. That lets you measure exactly how often a given way of checking the test produces one of those false alarms, with no real effect mixed in to confuse the count.

The test Priya planned is a two-proportion z-test: it compares variant A's conversion rate against variant B's, using however many conversions and visitors have piled up by the day it is run. It is two-sided, because a button that actually hurts conversions is just as newsworthy as one that helps. And it uses the usual threshold, alpha = 0.05: if the test's p-value falls below 0.05, Priya calls the result significant.

If Priya only ran that test once, at the planned end of day 21, this would be an entirely ordinary, well-behaved test. The trouble starts with what she actually does every morning before then.

=== step === widget
## What one honest look costs

Suppose Priya does the disciplined thing instead: she never opens the dashboard until day 21, then looks exactly once.

How often would a single, planned look like that raise a false alarm? Since both pages truly convert at 8%, find out by simulation: draw each page's full 10,500-visitor outcome thousands of times, and see how often the resulting z-test crosses the usual cutoff.

```r
# Simulate the 21-day test checked only once, at the planned end: draw the
# full 10,500-visitor total for each page in one shot, both pages truly at
# 8%, and see how often that single z-test crosses the usual cutoff
set.seed(3)
n_reps <- 20000
n <- 10500
p0 <- 0.08
conv_a <- rbinom(n_reps, n, p0)
conv_b <- rbinom(n_reps, n, p0)
rate_a <- conv_a / n
rate_b <- conv_b / n
pooled <- (conv_a + conv_b) / (2 * n)
se <- sqrt(pooled * (1 - pooled) * (2 / n))
z <- (rate_b - rate_a) / se
mean(abs(z) > 1.96)
#> [1] 0.04905
```

A single look, taken once as planned, raises a false alarm 4.9% of the time. That matches the planned 5% almost exactly. The small gap between 4.9% and 5.0% is just the usual wobble from running "only" 20,000 replicate tests.

Now see what one such ending actually looks like, playing out one concrete 21-day history for Keel & Co.

```r
# Play out one concrete 21-day history: 500 new visitors per page per day,
# both pages truly converting at 8%, and recompute the two-proportion
# z-test on the totals so far every morning
set.seed(19)
p0 <- 0.08
n_per_day <- 500
days <- 21
conv_a <- 0
conv_b <- 0
history <- data.frame(day = integer(0), conv_a = integer(0),
                       conv_b = integer(0), n = integer(0), z = numeric(0))
for (day in 1:days) {
  conv_a <- conv_a + rbinom(1, n_per_day, p0)
  conv_b <- conv_b + rbinom(1, n_per_day, p0)
  n <- day * n_per_day
  rate_a <- conv_a / n
  rate_b <- conv_b / n
  pooled <- (conv_a + conv_b) / (2 * n)
  se <- sqrt(pooled * (1 - pooled) * (2 / n))
  z <- (rate_b - rate_a) / se
  history <- rbind(history, data.frame(day = day, conv_a = conv_a,
                                        conv_b = conv_b, n = n, z = round(z, 3)))
}
history[21, ]
#>    day conv_a conv_b     n     z
#> 21  21    823    848 10500 0.637
```

By day 21, variant A has 823 conversions out of 10,500 visitors, 7.84%, and variant B has 848 out of 10,500, 8.08%. The gap between them, expressed as a z-statistic, how many standard errors apart the two rates sit, works out to 0.637, nowhere near the usual 1.96 cutoff. Checked honestly, once, at the planned end, this history correctly shows nothing, because there was nothing real to find.

The widget below puts that 0.637 on the null distribution, the spread of z-statistics you would expect from this test if the two pages really do convert at the same rate, which here they do.

::widget null-distribution {"tails": 2, "max": 4, "start": 0.637, "label": "z, single look at day 21"}

Drag the slider and watch the shaded area, the p-value, change as the statistic moves. At 0.637, almost all of the curve still sits beyond either cutoff, so the shaded area is large and the result is nowhere near significant.

=== step === concept
## Why checking every morning is a different test
::prose-only the mechanism is explained in words here; the next step shows it play out as one concrete number

But Priya does not wait for day 21. She opens the dashboard every morning, starting from day 1, and recomputes the same two-proportion z-test on however many conversions and visitors have piled up so far. The moment that test's p-value drops below 0.05, on any morning at all, she plans to stop and call the button a winner.

Two things change the moment you do that.

First, the number of chances. A single planned look gives ordinary noise exactly one chance to cross the significance line. Checking every morning for 21 days gives it 21 chances, one per day, to cross that same line at least once.

Second, those 21 chances are not independent of each other the way 21 separate coin flips would be. Day 6's total includes every conversion counted on days 1 through 5, and day 7's total includes day 6's. Each morning's test reruns on a slightly bigger pile of the same data, not a fresh one. So a crossing on day 6 is not an isolated event. It is the running total briefly wandering past the line, something a cumulative total built from random noise does far more often than 21 truly separate tests would.

More chances, and chances that share almost all of their data with each other: that combination is what makes checking every morning a different test from checking once. The next step shows you exactly what it produces.

=== step === widget
## One look that fools the dashboard

Go back to the exact same 21-day history from a few steps ago, the one stored in `history`. You already know how it ends: nothing significant by day 21. But Priya never makes it to day 21 without checking first. See what her dashboard would have shown her on day 6.

```r
# Read day 6's row from the same 21-day history built two steps back
history[6, ]
#>   day conv_a conv_b    n     z
#> 6   6    220    264 3000 2.086
```

By day 6, variant A has 220 conversions out of 3,000 visitors, 7.33%, and variant B has 264 out of 3,000, 8.80%. That gap gives a z-statistic of 2.086, past the usual 1.96 cutoff, with a two-sided p-value of 0.037, under 0.05.

::widget null-distribution {"tails": 2, "max": 4, "start": 2.086, "label": "z, checked on day 6"}

Checked only once, on day 21, this exact history would never have raised an alarm, since you already saw it settle down to z = 0.637 by the end. But because Priya checks every morning, her dashboard crosses the significance line on day 6 and tells her to stop and ship the button right there.

That result is not real. Both pages still truly convert at 8%, in this history and every other one. The button never did anything. Checking every morning gave this one run of noise an exit it would not have had if Priya had waited for day 21, and noise took it.

=== step === quiz
## Quick check: why daily checking is riskier

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- Checking a test more than once invalidates it, no matter what happens afterward. ::no
- Keel & Co's dashboard needs more than 500 visitors a day before it can be trusted. ::no
- Stopping the moment any one of several daily looks crosses the line gives ordinary noise repeated chances to cross it, while a single planned look spends close to exactly the agreed 5%. ::ok Right. Day 6's false alarm in the last step is exactly that: one of 21 chances for noise to cross the line, not a risk taken only once.
- It changes nothing, as long as you only stop and act the first time the p-value actually drops below 0.05. ::no Acting only once does not undo the daily checking that came before it. The false-alarm risk comes from how many mornings get a chance to cross the line before that first "yes," and Priya's dashboard gives noise 21 of those chances, not one.

=== step === concept
## The real size of the inflation

You have now seen the two extremes. A single planned look spends close to exactly 5%. One particular run of daily checking produced a false alarm on day 6 that a single look would have missed entirely. What you have not seen yet is the actual size of the false-alarm rate Priya's exact habit produces, averaged over many such 21-day tests.

Find that out by simulation too: play out thousands of 21-day histories, both pages still truly converting at 8% in every one, recomputing the two-proportion z-test on the totals so far every morning, and record the first morning, if any, that each history's z-statistic crosses 1.96 in absolute value.

```r
# Simulate Priya's exact daily-checking habit thousands of times: both
# pages truly at 8%, recompute the two-proportion z-test on the totals so
# far every morning, and record the first morning its z-statistic crosses
# 1.96 in absolute value, if any
set.seed(1033)
n_reps <- 20000
p0 <- 0.08
n_per_day <- 500
days <- 21
conv_a <- numeric(n_reps)
conv_b <- numeric(n_reps)
first_cross <- rep(NA_integer_, n_reps)
for (day in 1:days) {
  conv_a <- conv_a + rbinom(n_reps, n_per_day, p0)
  conv_b <- conv_b + rbinom(n_reps, n_per_day, p0)
  n <- day * n_per_day
  rate_a <- conv_a / n
  rate_b <- conv_b / n
  pooled <- (conv_a + conv_b) / (2 * n)
  se <- sqrt(pooled * (1 - pooled) * (2 / n))
  z <- (rate_b - rate_a) / se
  crossed_today <- is.na(first_cross) & abs(z) > 1.96
  first_cross[crossed_today] <- day
}
check_days <- c(1, 5, 10, 15, 21)
false_alarm_rate <- sapply(check_days, function(d) mean(!is.na(first_cross) & first_cross <= d))
data.frame(day = check_days, false_alarm_rate = round(100 * false_alarm_rate, 1))
#>   day false_alarm_rate
#> 1   1              4.9
#> 2   5             14.1
#> 3  10             19.5
#> 4  15             22.5
#> 5  21             25.2
```

After day 1 alone, no peeking has happened yet, so this is the same as a single planned look on 500 visitors a page, and the false-alarm rate sits at 4.9%, right where it should. But by day 5 it has climbed to 14.1%. By day 10 it is 19.5%. By day 15, 22.5%. And by the planned end, day 21, it reaches 25.2%, a quarter of these truly-null tests raising a false alarm at some point along the way.

That is far below the naive 65.9% from the very first step. The naive number treated the 21 mornings as 21 separate studies, each with its own fresh 5% risk. They are not separate. Each morning's total is built from every visitor counted on every earlier morning, so a crossing on day 12 shares almost all of its data with whatever the dashboard showed on day 11. That overlap is why 25.2% lands so far under 65.9%.

But 25.2% is still five times the 5% Priya's test was designed to produce. Checking every morning and stopping at the first crossing is a real, measurable trust problem, even once you account for the overlap between mornings.

=== step === concept
## Two honest ways to decide when to stop
::prose-only the two fixes are stated in words here, restating the day-6 and day-21 numbers already shown rather than a new visual

Priya's dashboard is not broken. The two-proportion z-test itself works exactly as designed. The problem is entirely in when she looks and when she decides to stop, and there are two honest ways to fix that.

The first is the one you already saw in action: commit to a sample size or an end date before the test starts, and look exactly once, when that point is reached. That is exactly the single planned look from a few steps back, the one that raised a false alarm only 4.9% of the time, right where the plan said it should.

The second keeps the daily habit but changes what counts as significant. Agree, before the test starts, on a stricter cutoff than the usual 1.96: for example, |z| = 2.576 instead of 1.96. A stricter cutoff makes any single morning's crossing rarer, which brings the false-alarm rate across all 21 mornings back down toward 5%, even though Priya is still checking every day.

Both fixes share one requirement, and it is the one that actually matters: the stopping rule has to be fixed before the data arrive. Deciding to look once, or deciding on a stricter cutoff, after you have already seen a result you like, protects nothing. It just relabels the exact same peeking that gave Priya a false alarm on day 6, dressed up as if a rule had been followed.

=== step === quiz
## Closing quiz: a different dashboard, the same habit

A different team at Keel & Co is testing a discount banner on the cart page. They check its dashboard every morning for 14 days, recomputing the same cumulative two-proportion z-test each time, and they never agreed on a stopping rule before the test started. What should you expect from that setup?

::quiz {"correct": 2, "gate": true, "difficulty": "intermediate"}
- Nothing unusual, because they still only stop and ship once a morning's p-value actually drops below 0.05. ::no
- The false-alarm rate across the 14 mornings will land well above the planned 5%, for the same reason Priya's 21-morning habit reached 25.2%: each morning gives noise one more chance to cross the line, on top of totals it already shares with every earlier morning. ::ok Right. The exact number would not be 25.2%, since this test runs 14 mornings instead of 21, but the mechanism is identical: no stopping rule agreed in advance means every morning is one more chance for noise to cross the line.
- The problem is that each day only brings in a small number of new visitors. ::no
- The real issue is what percentage lift the banner needs to show before it counts as a win. ::no Neither the daily sample size nor the size of the lift is the issue here. The inflation comes from checking the same accumulating total repeatedly with no stopping rule fixed in advance, exactly what happened to Priya's test, not from how many visitors arrive each day or how big a lift counts as a win.

=== step === tryit
## Your turn: apply the stricter cutoff

The code below is the exact simulation from a few steps back: Priya's daily-checking habit, played out thousands of times, comparing each morning's z-statistic against the usual 1.96 cutoff.

Change the comparison to use the stricter, pre-agreed cutoff from the last step, 2.576 instead of 1.96, then press Run and Check.

```r
# Simulate the daily-checking habit thousands of times and compare each
# morning's z-statistic against a cutoff
set.seed(1033)
n_reps <- 20000
p0 <- 0.08
n_per_day <- 500
days <- 21
conv_a <- numeric(n_reps)
conv_b <- numeric(n_reps)
first_cross <- rep(NA_integer_, n_reps)
for (day in 1:days) {
  conv_a <- conv_a + rbinom(n_reps, n_per_day, p0)
  conv_b <- conv_b + rbinom(n_reps, n_per_day, p0)
  n <- day * n_per_day
  rate_a <- conv_a / n
  rate_b <- conv_b / n
  pooled <- (conv_a + conv_b) / (2 * n)
  se <- sqrt(pooled * (1 - pooled) * (2 / n))
  z <- (rate_b - rate_a) / se
  crossed_today <- is.na(first_cross) & abs(z) > 1.96
  first_cross[crossed_today] <- day
}
check_days <- c(1, 5, 10, 15, 21)
false_alarm_rate <- sapply(check_days, function(d) mean(!is.na(first_cross) & first_cross <= d))
data.frame(day = check_days, false_alarm_rate = round(100 * false_alarm_rate, 1))
```
::check {"regex": "abs[(]z[)]\\s*>\\s*2\\.576", "gate": true, "difficulty": "intermediate", "ok": "Right: the day-21 false-alarm rate falls from 25.2% to 6.5%, much closer to the planned 5%, just from agreeing on a stricter cutoff before the test starts.", "no": "Change the one comparison inside the day loop, abs(z) > 1.96, to abs(z) > 2.576. That single edit drives the whole simulation, since every morning's crossing check reads that line."}
::solution
```r
# Simulate the daily-checking habit thousands of times, this time against
# the stricter, pre-agreed cutoff of 2.576 instead of 1.96
set.seed(1033)
n_reps <- 20000
p0 <- 0.08
n_per_day <- 500
days <- 21
conv_a <- numeric(n_reps)
conv_b <- numeric(n_reps)
first_cross <- rep(NA_integer_, n_reps)
for (day in 1:days) {
  conv_a <- conv_a + rbinom(n_reps, n_per_day, p0)
  conv_b <- conv_b + rbinom(n_reps, n_per_day, p0)
  n <- day * n_per_day
  rate_a <- conv_a / n
  rate_b <- conv_b / n
  pooled <- (conv_a + conv_b) / (2 * n)
  se <- sqrt(pooled * (1 - pooled) * (2 / n))
  z <- (rate_b - rate_a) / se
  crossed_today <- is.na(first_cross) & abs(z) > 2.576
  first_cross[crossed_today] <- day
}
check_days <- c(1, 5, 10, 15, 21)
false_alarm_rate <- sapply(check_days, function(d) mean(!is.na(first_cross) & first_cross <= d))
data.frame(day = check_days, false_alarm_rate = round(100 * false_alarm_rate, 1))
#>   day false_alarm_rate
#> 1   1              1.0
#> 2   5              3.2
#> 3  10              4.7
#> 4  15              5.7
#> 5  21              6.5
```

With the stricter cutoff, the day-21 false-alarm rate drops to 6.5%, close to the planned 5%, even though Priya is still checking the dashboard every single morning. The honest fix was never "stop checking." It was "agree, in advance, on a rule strict enough to survive how often you check."

=== step === concept
## References

- [Repeated Significance Tests on Accumulating Data](https://doi.org/10.2307/2343787) - Armitage, P., McPherson, C. K., and Rowe, B. C. (1969), Journal of the Royal Statistical Society, Series A (General), 132(2), 235-244. The original result on how much repeated looks inflate the false-alarm rate.
- [Peeking at A/B Tests: Why It Matters and What to Do About It](https://doi.org/10.1145/3097983.3097992) - Johari, R., Koomen, P., Pekelis, L., and Walsh, D. (2017), KDD '17, 1517-1525. The same peeking problem, framed for online experimentation.
- [Trustworthy Online Controlled Experiments](https://doi.org/10.1017/9781108653985) - Kohavi, R., Tang, D., and Xu, Y. (2020), Cambridge University Press. The wider checklist of experiment trust risks this course works through, peeking among them.
- [Sequential Tests of Statistical Hypotheses](https://doi.org/10.1214/aoms/1177731118) - Wald, A. (1945), Annals of Mathematical Statistics, 16(2), 117-186. The foundational result behind a stopping rule built for data that arrives one look at a time.

=== step === complete
## What peeking costs, and the fix

Run back through what Keel & Co's test taught you.

- A single, planned look, taken once at the agreed end of a test, raises a false alarm close to exactly the rate it was designed for: 4.9% here, against a planned 5%.
- Checking the same test every morning for 21 days, with no stopping rule agreed in advance, raises that false-alarm rate to 25.2%. Far below the naive guess of treating 21 mornings as 21 separate studies, because they share one accumulating dataset, but still five times the planned rate.
- Agreeing on a stricter cutoff before the test starts, 2.576 instead of 1.96, while still checking every morning, brings that rate back down to 6.5%, close to the plan.

The one thing both honest fixes share is timing. The stopping rule, whichever one you pick, has to be fixed before the data start arriving. Decide it after a result already looks good, and you are back to exactly the habit that gave Priya a false alarm on day 6.

So the next time a dashboard looks significant on some morning before the test was due to end, the question worth asking is not "is this real." It is "was this stopping point agreed on before we started checking."
