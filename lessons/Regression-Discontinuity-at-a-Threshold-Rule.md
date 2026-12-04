---
post_type: "LESSON"
course_id: "pds-causal"
course_title: "Causal Inference Without Randomisation"
course_lesson: "7"
course_total: "12"
course_landing: "Causal-Inference-Without-Randomisation-Course.html"
course_prev: "Staggered-Adoption-and-Two-Way-Fixed-Effects.html"
course_next: "Instrumental-Variables-and-Two-Stage-Least-Squares.html"
curriculum_id: "3.80.7"
lesson_access: "pro"
title: "Causal Inference Without Randomisation Lesson 7: Regression Discontinuity at a Threshold Rule"
catalog_blurb: "Why a cutoff rule turns ordinary business data into a natural experiment."
description: "Spoonful upgrades customers to Gold tier at 500 loyalty points. Why comparing customers near that cutoff beats comparing everyone, and what moves the estimate."
keywords: "regression discontinuity design, running variable, cutoff, sharp assignment, bandwidth choice, local linear regression, manipulation check, bunching at the cutoff, natural experiment, causal inference"
mathjax: false
webr: true
---

=== step === cover
## Regression Discontinuity at a Threshold Rule

Today let's understand regression discontinuity, often shortened to RDD, a way to pull a causal effect out of data where nobody was ever randomly assigned to anything.

Spoonful is a meal-kit subscription box. Customers earn loyalty points on every order, and the moment a customer's points balance crosses 500 on the monthly snapshot, Spoonful auto-upgrades them to Gold tier. Gold tier gets free shipping on every order from then on.

Here are 80 of Spoonful's customers, each one plotted by their points balance and their spend over the next 60 days.

::widget chart-plotter {"data":[{"x":478.44,"y":41.91},{"x":585.30,"y":82.27},{"x":437.62,"y":35.66},{"x":403.09,"y":34.51},{"x":570.53,"y":72.61},{"x":546.13,"y":68.26},{"x":571.96,"y":72.63},{"x":575.84,"y":68.20},{"x":413.63,"y":39.32},{"x":462.60,"y":46.94},{"x":448.80,"y":37.14},{"x":583.88,"y":73.82},{"x":415.10,"y":30.91},{"x":436.27,"y":26.37},{"x":503.08,"y":47.85},{"x":485.43,"y":31.53},{"x":546.50,"y":62.50},{"x":462.67,"y":41.10},{"x":400.34,"y":27.61},{"x":472.42,"y":35.86},{"x":464.77,"y":35.11},{"x":457.37,"y":41.81},{"x":407.42,"y":30.89},{"x":549.00,"y":74.85},{"x":477.18,"y":37.87},{"x":406.89,"y":32.29},{"x":412.29,"y":30.64},{"x":559.46,"y":82.89},{"x":583.66,"y":76.74},{"x":416.66,"y":36.53},{"x":563.21,"y":71.80},{"x":592.72,"y":74.83},{"x":554.79,"y":57.42},{"x":437.68,"y":43.63},{"x":502.52,"y":58.07},{"x":547.89,"y":67.19},{"x":523.79,"y":66.02},{"x":433.73,"y":36.84},{"x":553.21,"y":73.86},{"x":567.79,"y":77.00},{"x":535.94,"y":65.52},{"x":460.99,"y":31.55},{"x":507.02,"y":54.86},{"x":522.36,"y":64.95},{"x":514.11,"y":59.96},{"x":523.46,"y":53.56},{"x":514.94,"y":68.13},{"x":433.43,"y":45.90},{"x":540.20,"y":56.31},{"x":528.76,"y":53.97},{"x":533.82,"y":68.31},{"x":553.28,"y":57.23},{"x":445.84,"y":35.36},{"x":511.80,"y":59.44},{"x":432.46,"y":36.23},{"x":491.40,"y":44.17},{"x":453.50,"y":38.86},{"x":499.89,"y":35.62},{"x":503.24,"y":41.43},{"x":591.95,"y":80.60},{"x":570.27,"y":75.85},{"x":442.63,"y":33.70},{"x":564.13,"y":81.24},{"x":574.07,"y":71.97},{"x":471.87,"y":29.94},{"x":485.89,"y":44.84},{"x":573.88,"y":66.97},{"x":547.71,"y":66.10},{"x":420.87,"y":41.54},{"x":541.13,"y":64.02},{"x":434.35,"y":30.81},{"x":457.23,"y":30.42},{"x":548.21,"y":54.70},{"x":533.24,"y":69.55},{"x":421.18,"y":39.91},{"x":587.15,"y":94.06},{"x":442.92,"y":40.84},{"x":434.36,"y":25.50},{"x":466.25,"y":42.57},{"x":438.97,"y":34.33}],"geoms":["point"],"x":"points balance","y":"60-day spend"}

Spend climbs as points balance climbs, and nowhere on this scatter is the 500-point cutoff marked yet.

=== step === concept
## The running variable, the cutoff and sharp assignment

::prose-only grounded in the cover's scatter; names the running variable, the cutoff and sharp assignment, and argues why a threshold rule acts like a natural experiment near the cutoff

Look again at the scatter from the last step. Every customer sits somewhere along the points balance axis, and that balance is the variable the whole design runs on. Statisticians call it the running variable: the one number that decides what happens to a customer next.

For Spoonful, the running variable is points balance, and the cutoff is 500. The moment a customer's points balance reaches 500, Gold tier switches on, and nothing in between. A customer at 499 points is treated exactly like every other non-Gold customer, and a customer at 500 points is treated exactly like every other Gold customer. Because the rule flips entirely at one value, with no partial membership on the way, statisticians call this sharp assignment.

Spoonful never flipped a coin to decide who got Gold tier. Nobody here was randomized. But look at two particular customers: one who ended the month with 495 points, and one who ended with 505 points. Ten points of balance barely tells these two apart. They likely shop at Spoonful about the same amount and care about free shipping about the same amount, and mostly differ in which side of 500 they happened to land on. That near-identical pair, split only by the cutoff, is what makes a threshold rule behave like a small natural experiment, even though nothing about it was randomized on purpose.

=== step === concept
## Why comparing everyone above and below 500 overstates the effect

The simplest thing to try is to compare the 60-day spend of every Gold-tier customer against every non-Gold customer, no matter how many points they have. Let's compute that on Spoonful's own 80 customers.

```r
# Create Spoonful's 80 customers: points balance, Gold-tier status and 60-day spend
set.seed(508)
points <- runif(80, 400, 600)
treat <- as.integer(points >= 500)
spend60 <- 42 + 0.18 * (points - 500) + 0.0007 * (points - 500)^2 + 14 * treat + rnorm(80, 0, 6)

# Compare the mean spend of Gold-tier customers against everyone else
naive_gap <- mean(spend60[treat == 1]) - mean(spend60[treat == 0])
round(naive_gap, 2)
#> [1] 30.93
```

Gold-tier customers spent, on average, $30.93 more over 60 days than everyone else. That number looks like Gold tier's effect. It is not, at least not only that.

The problem is that `treat` was never handed out at random. A customer only reaches 500 points by shopping at Spoonful a lot already, which means a high-points customer was likely already a bigger spender before Gold tier ever switched on. The 30.93 gap mixes two things together: whatever free shipping genuinely buys, and the fact that big spenders and Gold-tier members are mostly the same people to begin with. Points balance predicts spend on its own, with or without the Gold-tier perk, and that confound sits inside every comparison that uses the full range of points.

Now go back to the 495-points and 505-points customers from the last step. They are close enough in points balance that whatever made one of them a slightly bigger spender than the other has almost nothing to do with points balance itself, since ten points barely separates two otherwise similar shoppers. A comparison restricted to a narrow band around 500 removes almost all of the confound that the full-range comparison carries, because both sides of that narrow band are, on average, the same kind of customer.

=== step === widget
## A local line on each side of the cutoff

That narrow-band idea has a name: local linear regression. Fit a straight line to the points just below the cutoff, fit another straight line to the points just above it, and read the vertical gap between the two lines right at the cutoff. That gap is the estimated effect.

The widget below is not Spoonful's own data. It carries a small built-in example: a running variable that runs from -1 to 1, a cutoff at 0, and a true jump of 4 built into the data. Think of its running variable as a recentered points balance, where 0 stands in for Spoonful's 500, and think of its jump as standing in for the Gold-tier effect.

::widget rdd-cutoff {}

Toggle between a narrow, medium and wide bandwidth, and watch which points each local line uses. A narrow bandwidth throws out everything but the points closest to 0, while a wide bandwidth pulls in points much further away on both sides. The jump at the cutoff is read off wherever the two lines meet the vertical line at 0.

=== step === concept
## The jump in Spoonful's own numbers, at three bandwidths

Do the same thing to Spoonful's real 80 customers. Fit a line on the points within some bandwidth `h` below 500, fit another line on the points within `h` above 500, and read the gap between the two lines right at 500.

```r
# Fit a local line just below 500 and one just above, and read the jump, at three bandwidths
h <- 30
left_fit <- lm(spend60 ~ points, subset = points >= (500 - h) & points < 500)
right_fit <- lm(spend60 ~ points, subset = points >= 500 & points <= (500 + h))
jump_30 <- as.numeric(predict(right_fit, data.frame(points = 500)) - predict(left_fit, data.frame(points = 500)))

h <- 50
left_fit <- lm(spend60 ~ points, subset = points >= (500 - h) & points < 500)
right_fit <- lm(spend60 ~ points, subset = points >= 500 & points <= (500 + h))
jump_50 <- as.numeric(predict(right_fit, data.frame(points = 500)) - predict(left_fit, data.frame(points = 500)))

h <- 100
left_fit <- lm(spend60 ~ points, subset = points >= (500 - h) & points < 500)
right_fit <- lm(spend60 ~ points, subset = points >= 500 & points <= (500 + h))
jump_100 <- as.numeric(predict(right_fit, data.frame(points = 500)) - predict(left_fit, data.frame(points = 500)))

cat("naive gap:", round(naive_gap, 2), "\n")
cat("jump at h = 30:", round(jump_30, 2), "\n")
cat("jump at h = 50:", round(jump_50, 2), "\n")
cat("jump at h = 100:", round(jump_100, 2), "\n")
#> naive gap: 30.93
#> jump at h = 30: 10.96
#> jump at h = 50: 14.34
#> jump at h = 100: 12.59
```

All three local estimates sit far below the naive gap of 30.93. Restricting the comparison to customers near the cutoff removed most of the confound from the last step, and what is left, roughly 11 to 14 dollars, is a far more honest estimate of what Gold tier alone is worth.

But the three estimates do not agree with each other either. At h = 30, only 8 customers fall on the left and 11 on the right, so that estimate is built from just 19 people and can swing around on a handful of noisy observations. At h = 100, 39 customers sit on the left and 41 on the right, plenty of data, but now the bandwidth reaches far enough from 500 that the straight line has to cover a stretch of the relationship that actually curves, and fitting a straight line across a curve biases the fit. The bandwidth choice is a trade-off: too narrow and the estimate is noisy from too few customers, too wide and the estimate is biased from a straight line fit where the real relationship bends.

=== step === quiz
## Quick check: the naive comparison versus the local one

::quiz {"correct": 3, "gate": true, "difficulty": "beginner"}
- The naive comparison used too small a sample to be reliable. ::no
- The gap between Gold and non-Gold customers reflects measurement error in how spend was recorded. ::no
- Points balance predicts spend on its own, so the naive comparison mixes the Gold-tier perk together with the fact that high-points customers were already bigger spenders. ::ok Exactly. That confound is why the naive 30.93 sits so far above every bandwidth's estimate, and why the comparison has to be narrowed to customers near 500 to isolate the perk.
- Spoonful never randomized who got Gold tier, and that alone makes the naive comparison biased. ::no Randomization is not the issue here. A threshold rule can still support a fair comparison near the cutoff, since customers on either side of 500 are otherwise alike. The naive comparison fails for a more specific reason: points balance itself predicts spend, so comparing the full range of points mixes that relationship in with the Gold-tier effect, and neither sample size nor measurement error is what is driving the 30.93 gap.

=== step === widget
## Checking the running variable for bunching at 500

Everything so far assumes that landing just above or just below 500 was not something a customer, or anyone at Spoonful, could engineer. If a customer who was about to hit 500 found a way to nudge themselves over, by ordering one more item just to clear the threshold, the customers just above 500 would no longer be an ordinary slice of Spoonful's shoppers. They would be a slice that specifically wanted Gold tier badly enough to manipulate their own points balance, and the "otherwise alike" argument from two steps back would break.

The check for this is to look at how points balances are distributed, and ask whether there is a pile-up right at the cutoff, what statisticians call bunching. If customers, or an employee trying to help them, were pushing balances over 500 on purpose, that pile-up is exactly what would show up: more customers than expected just above 500, and fewer than expected just below it.

Switch the widget below from the scatter you already saw to a histogram of points balance, counted in bins of 20 points.

::widget chart-plotter {"data":[{"x":478.44,"y":41.91},{"x":585.30,"y":82.27},{"x":437.62,"y":35.66},{"x":403.09,"y":34.51},{"x":570.53,"y":72.61},{"x":546.13,"y":68.26},{"x":571.96,"y":72.63},{"x":575.84,"y":68.20},{"x":413.63,"y":39.32},{"x":462.60,"y":46.94},{"x":448.80,"y":37.14},{"x":583.88,"y":73.82},{"x":415.10,"y":30.91},{"x":436.27,"y":26.37},{"x":503.08,"y":47.85},{"x":485.43,"y":31.53},{"x":546.50,"y":62.50},{"x":462.67,"y":41.10},{"x":400.34,"y":27.61},{"x":472.42,"y":35.86},{"x":464.77,"y":35.11},{"x":457.37,"y":41.81},{"x":407.42,"y":30.89},{"x":549.00,"y":74.85},{"x":477.18,"y":37.87},{"x":406.89,"y":32.29},{"x":412.29,"y":30.64},{"x":559.46,"y":82.89},{"x":583.66,"y":76.74},{"x":416.66,"y":36.53},{"x":563.21,"y":71.80},{"x":592.72,"y":74.83},{"x":554.79,"y":57.42},{"x":437.68,"y":43.63},{"x":502.52,"y":58.07},{"x":547.89,"y":67.19},{"x":523.79,"y":66.02},{"x":433.73,"y":36.84},{"x":553.21,"y":73.86},{"x":567.79,"y":77.00},{"x":535.94,"y":65.52},{"x":460.99,"y":31.55},{"x":507.02,"y":54.86},{"x":522.36,"y":64.95},{"x":514.11,"y":59.96},{"x":523.46,"y":53.56},{"x":514.94,"y":68.13},{"x":433.43,"y":45.90},{"x":540.20,"y":56.31},{"x":528.76,"y":53.97},{"x":533.82,"y":68.31},{"x":553.28,"y":57.23},{"x":445.84,"y":35.36},{"x":511.80,"y":59.44},{"x":432.46,"y":36.23},{"x":491.40,"y":44.17},{"x":453.50,"y":38.86},{"x":499.89,"y":35.62},{"x":503.24,"y":41.43},{"x":591.95,"y":80.60},{"x":570.27,"y":75.85},{"x":442.63,"y":33.70},{"x":564.13,"y":81.24},{"x":574.07,"y":71.97},{"x":471.87,"y":29.94},{"x":485.89,"y":44.84},{"x":573.88,"y":66.97},{"x":547.71,"y":66.10},{"x":420.87,"y":41.54},{"x":541.13,"y":64.02},{"x":434.35,"y":30.81},{"x":457.23,"y":30.42},{"x":548.21,"y":54.70},{"x":533.24,"y":69.55},{"x":421.18,"y":39.91},{"x":587.15,"y":94.06},{"x":442.92,"y":40.84},{"x":434.36,"y":25.50},{"x":466.25,"y":42.57},{"x":438.97,"y":34.33}],"geoms":["point","histogram"],"x":"points balance","y":"60-day spend"}

The counts run 8, 11, 7, 9, 4, 7, 7, 12, 9, 6 across the ten bins from 400 up to 600. The bin just above the cutoff, 500 to 520, holds 7 customers, well inside the range the other bins show, from 4 to 12. There is no spike where manipulation would leave one: no unusually large count right above 500, and no unusually small one right below it. That is the manipulation check this whole design depends on, and Spoonful's own points balances pass it.

=== step === concept
## What the jump does, and does not, tell you

::prose-only grounded in step 5's worked numbers; states the RDD estimate is a local average effect at the cutoff, not an average effect for every customer

Step back and look at what the roughly 11 to 14 dollar jump from a few steps ago actually describes. It describes customers who sit close to 500 points, the ones the local lines were fit on. It does not describe every customer Spoonful has.

Take a customer sitting at 410 points, nowhere near the cutoff. Spoonful has no way to isolate what Gold tier alone would be worth to that customer, because a customer at 410 differs from a customer at 500 in ways this design cannot pull apart from the Gold-tier perk itself: how often they shop, how price-sensitive they are, how long they have been a subscriber. All of that is tangled up with points balance across the full range, which is exactly why a comparison across the full range could never isolate the perk on its own.

So the honest way to state the result is this: near the 500-point cutoff, Gold tier is worth roughly 11 to 14 dollars of 60-day spend. Whether it is worth the same, more, or less to a customer at 410 points is a question this design was never built to answer.

=== step === quiz
## Quick check: reading an RDD result end to end

Suppose a different team at another company runs their own regression discontinuity design. Their estimate wobbles a fair amount across bandwidths, and a histogram of their running variable shows a clear spike right at the cutoff, more units just above it than just below. Which of these is the bigger problem for trusting their result?

::quiz {"correct": 3, "gate": true, "difficulty": "intermediate"}
- Their bandwidth sensitivity alone, since any estimate that moves when the bandwidth changes cannot be trusted. ::no
- Their small sample size near the cutoff alone, since every RDD estimate is built from a narrow slice of the data. ::no
- The spike in their running variable right at the cutoff, since that breaks the core assumption the whole design leans on. ::ok Right. A spike means some units landed just above the cutoff on purpose, so the two sides are no longer the ordinary lookalikes the design needs. That is worse than bandwidth wobble or a small sample, because no bandwidth choice can fix it.
- The fact that their estimate is local to the cutoff and says nothing about units far from it. ::no Bandwidth sensitivity, a small sample and a local-only estimate are all real limits, and a careful write-up reports every one of them. But they describe how precise the estimate is, or how far it reaches, not whether the comparison itself is fair. A spike in the running variable means some units crossed the cutoff on purpose, which breaks the "otherwise alike" assumption the whole design depends on. That is a different kind of problem, and no bandwidth choice, sample size, or caveat about reach can repair a comparison built on units that engineered their own side of the line.

=== step === tryit
## Your turn: compute the jump at a new bandwidth

Reuse the exact pattern from a few steps back: fit a line below the cutoff, fit a line above it, and read the gap at 500. The code below is set to a bandwidth of 30. Change `h` to 70, press Run, then press Check.

```r
# Compute the jump at a bandwidth of your choosing, reusing the step 5 pattern
h <- 30
left_fit <- lm(spend60 ~ points, subset = points >= (500 - h) & points < 500)
right_fit <- lm(spend60 ~ points, subset = points >= 500 & points <= (500 + h))
jump <- as.numeric(predict(right_fit, data.frame(points = 500)) - predict(left_fit, data.frame(points = 500)))
round(jump, 2)
```
::check {"regex": "(?=[\\s\\S]*h\\s*<-\\s*70)(?=[\\s\\S]*500\\s*-\\s*h)(?=[\\s\\S]*500\\s*\\+\\s*h)", "gate": true, "difficulty": "intermediate", "ok": "Right: at h = 70, 29 customers fall on each side of 500, and the jump comes out at 12.31, right in the same 11 to 14 dollar range the other three bandwidths gave, and still far below the naive 30.93.", "no": "Change h <- 30 to h <- 70, and keep both lm() subset conditions written in terms of h: points >= (500 - h) & points < 500 on the left, points >= 500 & points <= (500 + h) on the right."}
::solution
```r
# Change the bandwidth to 70 and read the jump at the cutoff again
h <- 70
left_fit <- lm(spend60 ~ points, subset = points >= (500 - h) & points < 500)
right_fit <- lm(spend60 ~ points, subset = points >= 500 & points <= (500 + h))
jump <- as.numeric(predict(right_fit, data.frame(points = 500)) - predict(left_fit, data.frame(points = 500)))
round(jump, 2)
#> [1] 12.31
```

=== step === concept
## References

- [Regression-Discontinuity Analysis: An Alternative to the Ex Post Facto Experiment](https://doi.org/10.1037/h0044319) - Thistlethwaite, D.L. and Campbell, D.T. (1960), Journal of Educational Psychology, 51(6), 309-317. The paper that introduced the design this lesson runs on Spoonful's loyalty-points cutoff.
- [Regression Discontinuity Designs: A Guide to Practice](https://doi.org/10.1016/j.jeconom.2007.05.001) - Imbens, G.W. and Lemieux, T. (2008), Journal of Econometrics, 142(2), 615-635. The practitioner's guide behind the local linear fit and the bandwidth choice used in this lesson's worked example.
- [Manipulation of the Running Variable in the Regression Discontinuity Design: A Density Test](https://econpapers.repec.org/RePEc:eee:econom:v:142:y:2008:i:2:p:698-714) - McCrary, J. (2008), Journal of Econometrics, 142(2), 698-714. The formal version of the histogram check for bunching this lesson runs by eye.
- [Regression Discontinuity Designs in Economics](https://doi.org/10.1257/jel.48.2.281) - Lee, D.S. and Lemieux, T. (2010), Journal of Economic Literature, 48(2), 281-355. A survey of the design's assumptions and applications beyond Spoonful's loyalty-tier rule.

=== step === complete
## Quick recap: the local jump, the bandwidth trade-off, and the manipulation check

Here is what Spoonful's 80 customers taught you. Comparing every Gold-tier customer against everyone else gave a gap of 30.93, inflated by the fact that points balance predicts spend on its own. Restricting that comparison to customers near the 500-point cutoff brought the estimate down to somewhere between 11 and 14 dollars, depending on the bandwidth.

That dependence on bandwidth is not a flaw to shrug off. It is the trade-off this design always carries. A narrow bandwidth keeps the two sides of the cutoff looking alike, but leaves you with few customers and a noisier number. A wide bandwidth gives you more customers, but risks fitting a straight line over a stretch where the real relationship curves.

And none of it is worth trusting without the manipulation check: a running variable that shows no pile-up right at the cutoff, the way Spoonful's points balances did not. Without that check, you cannot tell whether the two sides of the cutoff are genuinely alike, or whether some of them pushed their way across on purpose.

Next, picture a design where nobody crosses a cutoff and nobody flips a coin either. Instead, something pushes some units toward treatment without quite forcing it, and the question becomes how to use that push alone to estimate an effect.
