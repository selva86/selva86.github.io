---
title: "Linear Regression, Properly Lesson 8: Marginal Effects and Prediction Intervals"
catalog_blurb: "Turn fitted coefficients into clear predictions, intervals, and changing slopes."
description: "Forty-eight cargo drone flights show why raw coefficients mislead, how prediction intervals differ from confidence intervals, and how marginal effects change across a curve."
keywords: "marginal effects, average marginal effect, prediction interval, confidence interval, predict, newdata, expand.grid, quadratic regression, held-fixed curve, R"
post_type: "LESSON"
curriculum_id: "4.60.8"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "8"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "Transformations-That-Earn-Their-Keep.html"
course_next: ""
target_minutes: "12"
---

=== step === cover
## Marginal Effects and Prediction Intervals

<img src="www/lesson-scenes/From-Coefficients-to-Predictions-People-Understand.webp" alt="A cargo quadcopter drone carrying a tan parcel crate into curling headwind arcs, dropping steeply along a concave amber curve well below a straight, slightly downward-sloping dashed green reference line." class="lesson-scene-img">

A clinic dispatch team flies battery-powered cargo drones carrying medical kits from a depot. After fitting a curved regression to 48 past flights, an analyst shares two headline figures: a flat weight penalty of barely a third of a minute per kilogram, and a tight 34-to-35-minute window for a 3-kilogram flight into a steady headwind.

Neither number was a typo, yet both mislead the team on the flight line. When a single heavy 5-kilogram delivery actually flies, each extra kilogram costs nearly 8 minutes of battery life, and individual 3-kilogram flights scatter across a much wider range of over 6 minutes than that tight window suggests.

Why does a valid regression table hide the real penalty of extra weight and give a single delivery a deceptively narrow range?

=== step === concept
## Meet the 48 test flights

To see where those two misleading figures came from, let's build the 48-flight dataset (`payload` in kg, `headwind` in km/h, and `flight_min` in minutes) and fit a curved `lm()` model. Wrapping `payload^2` inside `I()` tells R to square the weight as ordinary arithmetic rather than formula syntax.

```r
# Simulate 48 cargo drone flights and fit the curved endurance model
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
head(drones, 3)
#>   payload headwind flight_min
#> 1     0.8        4       47.0
#> 2     4.6       19       22.5
#> 3     5.2       10       21.8
round(summary(fit)$coefficients, 3)
#>              Estimate Std. Error t value Pr(>|t|)
#> (Intercept)    48.242      0.980  49.211    0.000
#> payload        -0.313      0.718  -0.436    0.665
#> I(payload^2)   -0.738      0.120  -6.122    0.000
#> headwind       -0.402      0.034 -11.792    0.000
round(c(rse = summary(fit)$sigma, r2 = summary(fit)$r.squared), 3)
#>   rse    r2
#> 1.539 0.964
range(drones$payload)
#> [1] 0.5 5.4
```

This model fits tightly: it explains 96.4% of the variation in flight time (`r2 = 0.964`) with a typical residual scatter of `1.54` minutes (`rse = 1.539`) across payloads from `0.5` to `5.4` kg.

Yet look at the `payload` row: `-0.313` with a p-value of `0.665`, right above a huge curved term (`I(payload^2) = -0.738`, p-value under `0.001`) and a steady headwind penalty (`-0.402` min per km/h).

=== step === concept
## Why the -0.31 row tricks people

Plug three weights into the fitted equation at a 15 km/h headwind (`48.242 - 0.313*payload - 0.738*payload^2 - 0.402*15`):

- At `0 kg`: predicted endurance is `42.2 min`, and the instantaneous **tangent slope** right at `0 kg` is **-0.31 min/kg**.
- At `1 kg`: predicted endurance is `41.2 min`, and the tangent slope right at `1 kg` is **-1.79 min/kg**.
- At `5 kg`: predicted endurance is `22.2 min`, and the tangent slope right at `5 kg` is **-7.69 min/kg**.

Notice that going from `0` to `1 kg` drops endurance by `1.0 min` (`42.2` to `41.2`), not `1.79 min`, because the curve starts flatter at `0 kg` and grows steeper by `1 kg`. We will compute those exact tangent slopes right after building predictions.

<img src="www/lesson-diagrams/From-Coefficients-to-Predictions-People-Understand/curve-vs-naive-slope.svg" alt="Curved flight-time fit at 15 km/h headwind comparing the nearly flat dashed tangent at 0 kg (-0.31 min/kg) against the steep amber tangent at 5 kg (-7.69 min/kg), with observed payloads shaded from 0.5 to 5.4 kg." class="lesson-diagram">

That **-0.31** row is only the slope where `payload` equals **0 kg** (an empty cargo bay outside our 0.5 to 5.4 kg flights). Because the `I(payload^2)` term bends the curve downward faster and faster, no single row of the table tells a dispatcher what an extra kilogram costs on a real delivery.

=== step === quiz
## Quick check: reading a curved coefficient

Before turning the model into plain answers, make sure the trap in the `payload` row is clear.

Why does the fitted table print `payload = -0.313` even though heavy deliveries lose nearly 8 minutes per extra kilogram?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. In a model with I(payload^2), the linear payload row is only the tangent slope at payload = 0 kg, before the squared term pulls the curve sharply downward.", "no":"Look at the diagram on the previous step. The curve starts nearly flat at 0 kg and bends steeply downward as weight grows."}
- Because R dropped the squared term when estimating `payload`.
- Because `payload = -0.313` is only the slope at `payload = 0`, where the curve has barely begun to bend.
- Because `headwind` absorbed all of the weight penalty on heavy flights.
::hint Think about the weight where the squared term contributes zero extra bend.
::hint Notice that all 48 recorded flights carried between `0.5` and `5.4` kg, so `0` kg sits outside the real deliveries.

=== step === concept
## Step 1: Ask for predictions with a clean newdata grid

Instead of asking stakeholders to read raw regression rows, hand them predicted flight times at specific, realistic cases. Pass a small data frame to `predict()` using the `newdata` argument, making sure every column name matches the raw predictor names used inside `lm()` (`payload` and `headwind`), and R computes `I(payload^2)` automatically.

```r
# Predict average flight time across 1, 3, and 5 kg at 15 km/h headwind
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
grid <- data.frame(payload = c(1, 3, 5), headwind = 15)
grid$pred_min <- round(predict(fit, newdata = grid), 1)
grid
#>   payload headwind pred_min
#> 1       1       15     41.2
#> 2       3       15     34.6
#> 3       5       15     22.2
```

Notice how readable that table is: holding `headwind` steady at `15` km/h, a `1` kg box averages `41.2` minutes, a `3` kg box averages `34.6` minutes, and a `5` kg box drops to `22.2` minutes. You do not need to mention `I(payload^2)` to share those numbers with operations.

=== step === quiz
## Check: what must match in newdata?

Complete the rule for building a clean prediction table to pass to `predict()`.

::fill-blank {"gate":true, "prompt":"When you call predict(fit, newdata = grid), the ___ names inside grid must match the model predictors, and any squared term like ___ is computed automatically by R.", "blanks":["column","I(payload^2)"], "bank":["column","row","I(payload^2)","flight_min"], "ok":"Exactly. R only needs the raw predictor columns named payload and headwind, and it evaluates I(payload^2) inside the formula for you.", "no":"Think about the two columns we put inside data.frame() on the previous step: payload and headwind, not the outcome or the squared column."}
::hint Check the columns created in `grid <- data.frame(payload = c(1, 3, 5), headwind = 15)`.
::hint You never have to manually add a squared column to `newdata` when the formula uses `I(payload^2)`.

=== step === concept
## Two different questions need two different intervals

A point prediction like `34.6` minutes never captures uncertainty, and the right range depends on the question. Imagine comparing two questions about `3` kg deliveries flying into a `15` km/h headwind:

- Question A: *"Across hundreds of flights like this, what is the **average** flight time?"*
- Question B: *"For **one single flight** leaving the pad tomorrow morning, how long might its battery last?"*

<img src="www/lesson-diagrams/From-Coefficients-to-Predictions-People-Understand/ci-vs-pi-bands.svg" alt="Forty-eight wind-adjusted drone flights plotted around the fitted endurance curve at 15 km/h headwind, showing the narrow emerald 95 percent confidence band for the average nested inside the much wider amber 95 percent prediction band for a single flight." class="lesson-diagram">

A **confidence interval** answers Question A: it captures uncertainty about where the true average curve sits, so it is narrow. A **prediction interval** answers Question B: it starts with that same curve uncertainty and adds the real flight-to-flight scatter on top, so individual dots fit inside it while escaping the narrow green band.

=== step === quiz
## Check: estimate the single-flight interval width

At `3` kg and `15` km/h headwind, the 95% confidence band for the average flight is about `1.4` minutes wide, and the typical single-flight residual scatter is `rse = 1.54` minutes. Remember a 95% band runs roughly two standard deviations below and above the fit.

::slider-guess {"gate":true, "min":1, "max":12, "step":0.2, "start":3, "answer":6.4, "tol":0.7, "label":"Estimated width of the 95% prediction interval at 3 kg:", "unit":"min", "ok":"Spot on. A residual scatter of 1.54 min pushes a single flight roughly 3.1 min below and 3.1 min above the line, giving a 6.4-minute prediction interval.", "no":"Think about both sides of the curve: roughly 2 times 1.54 minutes down and 2 times 1.54 minutes up, plus a tiny bit for curve uncertainty."}
::hint Rough mental math: a 95% range reaches about 2 residual SDs below the line and 2 above (about `4 * 1.54`).
::hint For these 48 flights, the prediction interval width is strictly larger than `4 * 1.54 = 6.16` minutes because curve uncertainty adds a small extra slice.

=== step === concept
## Computing both intervals in R

In `predict()`, set `interval = "confidence"` for the group average or `interval = "prediction"` for one new flight. Both default to `level = 0.95` (a 95% interval) and return three columns: the center estimate (`fit`), the lower bound (`lwr`), and the upper bound (`upr`).

```r
# Compare 95% confidence and prediction intervals at 15 km/h headwind
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
grid <- data.frame(payload = c(1, 3, 5), headwind = 15)
ci <- predict(fit, newdata = grid, interval = "confidence")
pi <- predict(fit, newdata = grid, interval = "prediction")
round(ci, 1)
#>    fit  lwr  upr
#> 1 41.2 40.3 42.0
#> 2 34.6 33.9 35.3
#> 3 22.2 21.2 23.2
round(pi, 1)
#>    fit  lwr  upr
#> 1 41.2 37.9 44.4
#> 2 34.6 31.5 37.8
#> 3 22.2 19.0 25.5
round(c(ci_w3 = ci[2, "upr"] - ci[2, "lwr"], pi_w3 = pi[2, "upr"] - pi[2, "lwr"]), 1)
#> ci_w3 pi_w3
#>   1.4   6.4
```

Both tables share the exact same center predictions (`41.2`, `34.6`, `22.2` min), yet the ranges tell totally different stories. At `3` kg, the 95% confidence interval spans just `1.4` minutes (`33.9` to `35.3`), while the 95% prediction interval spans `6.4` minutes (`31.5` to `37.8`, computed before rounding), over four times wider because of the `1.54`-minute flight-to-flight scatter.

=== step === quiz
## Check: average or single flight?

Match each dispatch question to the `predict()` setting that actually answers it.

::match {"gate":true, "prompt":"Pair each question with the right interval setting.", "pairs":[["Best single estimate for a 3 kg route","No interval (fit only)"],["Expected average across 200 identical flights","interval = \"confidence\""],["95% planning range for tomorrow's one clinic flight","interval = \"prediction\""]], "ok":"Clean match. Point estimates give the center, confidence intervals bound the group average, and prediction intervals bound a single new delivery.", "no":"Ask whether each line talks about one value, a long-run average of many flights, or one individual future flight."}
::hint One specific flight tomorrow includes individual gusts and battery variation, so it needs the widest option.
::hint A long-run average averages out individual flight noise.

=== step === concept
## Why individual flights escape the confidence band

Check the 48 actual test flights against both intervals computed at each flight's own payload and headwind. Omitting `newdata` tells `predict()` to evaluate all 48 recorded flights, and `sum()` counts every flight where both comparisons are `TRUE` (`1` for inside the band, `0` for outside).

Wrapping the training-data prediction interval call in `suppressWarnings()` silences R's reminder that prediction intervals are meant for *new* future flights rather than rows used to fit the line.

```r
# Count how many of the 48 recorded flights sit inside each 95% band
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
ci_all <- predict(fit, interval = "confidence")
pi_all <- suppressWarnings(predict(fit, interval = "prediction"))
c(in_ci = sum(flight_min >= ci_all[, "lwr"] & flight_min <= ci_all[, "upr"]),
  in_pi = sum(flight_min >= pi_all[, "lwr"] & flight_min <= pi_all[, "upr"]))
#> in_ci in_pi
#>    21    46
```

Only **21 of 48** real flights (`44%`) land inside their own 95% confidence interval, while **46 of 48** (`96%`) land inside their 95% prediction interval. Whenever a dispatcher promises a single delivery will stay inside the confidence interval, more than half of flights can miss it.

=== step === tryit
## Your turn: build a prediction interval for one delivery

Tomorrow's clinic delivery carries a `4` kg kit into a `10` km/h headwind. Fill in the blanks to build a one-row data frame named `new_flight` and compute its 95% **prediction** interval in `pi_4kg`.

```r
# Build a 4 kg, 10 km/h flight row and compute its 95% prediction interval
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)

new_flight <- data.frame(payload = ____, headwind = ____)
pi_4kg <- predict(fit, newdata = new_flight, interval = "____")
round(pi_4kg, 1)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(new_flight|pi_4kg)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pi_4kg[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bnew_flight\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*new_flight[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*\\b(?:base::)?(?:round|print)[ \\t]*[(](?:[^()#;]|[(][^()#;]*[)])*(?:;|#[^\\n]*$|$))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*new_flight[ \\t]*(?:<-|=)[ \\t]*data\\.frame\\s*[(]\\s*(?:payload\\s*=\\s*4(?:\\.0+)?\\s*,\\s*headwind\\s*=\\s*10(?:\\.0+)?|headwind\\s*=\\s*10(?:\\.0+)?\\s*,\\s*payload\\s*=\\s*4(?:\\.0+)?)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pi_4kg[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*(?:object\\s*=\\s*)?fit\\s*,\\s*(?:(?:newdata\\s*=\\s*)?new_flight\\s*,\\s*interval\\s*=\\s*(?:\"prediction\"|'prediction')(?:\\s*,\\s*level\\s*=\\s*0?\\.95)?|interval\\s*=\\s*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata\\s*=\\s*)?new_flight(?:\\s*,\\s*level\\s*=\\s*0?\\.95)?|(?:newdata\\s*=\\s*)?new_flight\\s*,\\s*level\\s*=\\s*0?\\.95\\s*,\\s*interval\\s*=\\s*(?:\"prediction\"|'prediction')|interval\\s*=\\s*(?:\"prediction\"|'prediction')\\s*,\\s*level\\s*=\\s*0?\\.95\\s*,\\s*(?:newdata\\s*=\\s*)?new_flight|level\\s*=\\s*0?\\.95\\s*,\\s*(?:newdata\\s*=\\s*)?new_flight\\s*,\\s*interval\\s*=\\s*(?:\"prediction\"|'prediction')|level\\s*=\\s*0?\\.95\\s*,\\s*interval\\s*=\\s*(?:\"prediction\"|'prediction')\\s*,\\s*(?:newdata\\s*=\\s*)?new_flight)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate": true, "ok": "Nice work. A single 4 kg flight in a 10 km/h headwind averages 31.2 minutes, and its 95% prediction interval runs from 28.0 to 34.3 minutes.", "no": "Set payload = 4 and headwind = 10 in new_flight, and use interval = \"prediction\" so the range covers one individual delivery."}
::hint For one individual delivery, use `"prediction"` rather than `"confidence"`.
::hint Check both predictor names inside `new_flight`: `payload = 4` and `headwind = 10`.
::solution
```r
# Build a 4 kg, 10 km/h flight row and compute its 95% prediction interval
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)

new_flight <- data.frame(payload = 4, headwind = 10)
pi_4kg <- predict(fit, newdata = new_flight, interval = "prediction")
round(pi_4kg, 1)
```

=== step === concept
## Step 2: A changing slope along the curve

Now solve the second half of the dispatcher's confusion: *"How much battery life does one extra kilogram cost?"* Compute predictions at `1, 2, 3, 4, 5` kg (holding `headwind = 15`), then call `diff()` to subtract each value from the one right after it.

```r
# Measure the battery drop for each extra 1 kg step at 15 km/h headwind
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
steps <- data.frame(payload = 1:5, headwind = 15)
preds <- predict(fit, newdata = steps)
round(preds, 1)
#>    1    2    3    4    5
#> 41.2 38.6 34.6 29.2 22.2
round(diff(preds), 1)
#>    2    3    4    5
#> -2.5 -4.0 -5.5 -7.0
```

Going from `1` to `2` kg costs `2.5` minutes, `2` to `3` kg costs `4.0`, `3` to `4` kg costs `5.5`, and `4` to `5` kg costs `7.0` minutes (before rounding).

That change in the predicted outcome per unit nudge in one input, holding other inputs fixed, is a **marginal effect**.

=== step === concept
## Computing the exact marginal effect

The discrete `1` to `2` kg drop (`-2.5` min) sits halfway between the instantaneous tangent slope right at `1` kg (`-1.79` min/kg) and the steeper slope right at `2` kg (`-3.26` min/kg).

To measure the exact slope at one single weight `x` using our fitted `payload = -0.313` and `I(payload^2) = -0.738` coefficients, plug into the quadratic slope rule: at `x = 1`, `-0.313 + 2 * (-0.738) * 1 = -1.79` min/kg (rounding `-1.789`).

In general, for `b0 + b1*x + b2*x^2`, calculus gives `b1 + 2 * b2 * x` (grabbing the fitted estimates with `coef(fit)`).

```r
# Compute exact quadratic marginal effects at 1, 3, and 5 kg
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
b <- coef(fit)
xs <- c(1, 3, 5)
exact_me <- b["payload"] + 2 * b["I(payload^2)"] * xs
round(data.frame(payload = xs, exact = exact_me), 2)
#>   payload exact
#> 1       1 -1.79
#> 2       3 -4.74
#> 3       5 -7.69
```

At `1` kg, the exact marginal effect is **-1.79** min/kg; at `3` kg, **-4.74** min/kg; and at `5` kg, **-7.69** min/kg (over four times steeper than at `1` kg).

=== step === concept
## The finite-difference shortcut

Try one tiny nudge by hand first: at `3.00` kg (`15` km/h headwind), adding `0.01` kg to reach `3.01` kg drops predicted flight time by `0.0475` minutes (from `34.6336` to `34.5861` min). Dividing by `0.01` (the same as multiplying by `100`) rescales that tiny step back to `-4.75` minutes per full kilogram.

<img src="www/lesson-diagrams/From-Coefficients-to-Predictions-People-Understand/finite-difference-magnifier.webp" alt="A magnifying glass centered on a concave-downward amber flight-time arc beneath a small cargo drone carrying a tan crate, zooming in until the segment looks straight with a solid emerald horizontal step and dashed vertical drop." data-caption="Zooming in on a tiny nudge makes the amber curve look straight, so emerald drop over horizontal step measures the slope." class="lesson-intuition-img">

That nudge-and-divide recipe skips calculus completely and is called a **finite difference**.

```r
# Compare the h = 0.01 finite-difference nudge with the exact slope
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
b <- coef(fit)
xs <- c(1, 3, 5)
exact_me <- b["payload"] + 2 * b["I(payload^2)"] * xs
h <- 0.01
nudge_me <- (predict(fit, newdata = data.frame(payload = xs + h, headwind = 15)) -
             predict(fit, newdata = data.frame(payload = xs, headwind = 15))) / h
round(data.frame(payload = xs, exact = exact_me, nudge = nudge_me), 2)
#>   payload exact nudge
#> 1       1 -1.79 -1.80
#> 2       3 -4.74 -4.75
#> 3       5 -7.69 -7.70
```

Both columns agree to a hundredth of a min/kg (`-1.79` vs `-1.80`, `-4.74` vs `-4.75`, `-7.69` vs `-7.70`). Better still, this finite-difference shortcut works on any smooth continuous predictor in any fitted model with zero hand-derived calculus.

=== step === quiz
## Check: predict the output of a finite-difference call

Read the expression below before thinking of a number. At `payload = 4` kg, the exact marginal effect is `-6.21` min/kg.

::predict {"correct":2, "gate":true, "code":"(predict(fit, data.frame(payload = 4.01, headwind = 15)) - predict(fit, data.frame(payload = 4, headwind = 15))) / 0.01", "ok":"Right. Dividing the tiny 0.06-minute drop by h = 0.01 rescales it back to a per-kilogram rate of about -6.22 min/kg.", "no":"Remember two things: heavier loads reduce flight time (negative sign), and dividing by 0.01 scales the 0.01-kg drop back up to a 1-kg rate."}
- `-0.06`
- `-6.22`
- `+6.22`
::hint Adding weight shortens battery endurance, so the difference `predict(4.01) - predict(4)` is negative.
::hint Dividing by `0.01` is the same as multiplying by `100`, turning a `0.01`-kg drop into a per-kilogram rate.

=== step === concept
## Watch the penalty steepen across payloads

Here is the **instantaneous rate of battery loss (marginal effect in min/kg) right at each payload** from `1` kg up to `5` kg (not full `+1` kg steps), plotted as positive losses so you can compare their heights directly.

Switch between `bar` and `line` to see the steady linear climb of the penalty, and press Run to reproduce the chart in R.

::widget chart-plotter {"data":[{"x":"1 kg","y":1.79},{"x":"2 kg","y":3.26},{"x":"3 kg","y":4.74},{"x":"4 kg","y":6.21},{"x":"5 kg","y":7.69}],"geoms":["bar","line"],"x":"load_kg","y":"min_lost_per_kg","code":{"bar":"ggplot(df, aes(factor(load_kg, levels = load_kg), min_lost_per_kg)) +\n  geom_col() +\n  labs(x = \"Payload\", y = \"Minutes lost per extra kg\")","line":"ggplot(df, aes(factor(load_kg, levels = load_kg), min_lost_per_kg, group = 1)) +\n  geom_line() +\n  geom_point() +\n  labs(x = \"Payload\", y = \"Minutes lost per extra kg\")"}}

Each extra kilogram adds roughly `1.48` more minutes to the penalty than the kilogram before it (`2 * 0.738`, from the fitted `I(payload^2) = -0.738` term). That is why a single flat coefficient from the regression table can never describe the full fleet.

=== step === concept
## One summary number: the average marginal effect

Suppose a manager still asks for *"one headline number for the slide deck."* Instead of quoting `-0.31` at an empty bay, compute the marginal effect at every one of our 48 actual flights (`drones`) and take their mean. That number is the **average marginal effect (AME)**.

```r
# Compute the average marginal effect across all 48 actual flights
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
h <- 0.01
drones_plus <- drones
drones_plus$payload <- drones_plus$payload + h
slopes <- (predict(fit, newdata = drones_plus) - predict(fit, newdata = drones)) / h
round(c(ame = mean(slopes), min = min(slopes), max = max(slopes)), 2)
#>   ame   min   max
#> -4.45 -8.29 -1.06
```

Across our 48 actual flights (`0.5` to `5.4` kg), each extra kilogram costs **4.45 minutes on average** (`ame = -4.45`). Pair that average with its range (`-1.06` to `-8.29` min/kg) so nobody treats it as a flat rule.

In production R workflows, packages like `marginaleffects` also automate these calculations across dozens of model types.

=== step === concept
## Step 3: Held-fixed prediction curves

So far we held headwind at one value (`15` km/h). Next, compare full **held-fixed prediction curves** across a calm day (`5` km/h) and a windy day (`20` km/h): sweep `payload` from `1` to `5` kg while holding `headwind` steady at each level. Base R's `expand.grid()` builds every combination of the values you list.

<img src="www/lesson-diagrams/From-Coefficients-to-Predictions-People-Understand/held-fixed-wind-shift.webp" alt="Two matching cargo drones carrying tan crates along parallel concave-downward curves: an upper emerald curve for calm air and a lower amber curve facing curling charcoal headwind gusts, connected by two equal vertical double-headed arrows." data-caption="With no interaction term, headwind shifts the amber curve vertically below the calm emerald curve by the same gap at every load." class="lesson-intuition-img">

```r
# Build a held-fixed prediction grid for calm (5 km/h) vs windy (20 km/h) days
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)
curve_grid <- expand.grid(payload = 1:5, headwind = c(5, 20))
curve_grid$pred_min <- round(predict(fit, newdata = curve_grid), 1)
curve_grid
#>    payload headwind pred_min
#> 1        1        5     45.2
#> 2        2        5     42.7
#> 3        3        5     38.7
#> 4        4        5     33.2
#> 5        5        5     26.2
#> 6        1       20     39.2
#> 7        2       20     36.6
#> 8        3       20     32.6
#> 9        4       20     27.1
#> 10       5       20     20.2
```

Every `15` km/h jump in headwind shifts the whole curve down by about `6.0` minutes (`15 * 0.402 = 6.03`, from the fitted `headwind = -0.402` min per km/h term), because this model has no interaction term.

If a future model adds `payload:headwind`, this same `expand.grid()` and nudge-by-`h` recipe automatically shows diverging curves and wind-dependent slopes without extra algebra.

=== step === quiz
## Check: reorder the workflow

Put these four steps in the order you would follow to turn a fitted curved model into answers stakeholders can act on.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last.", "ok":"You have the full recipe: fit the model, build a realistic grid, predict intervals matching the decision, then summarize changing slopes honestly with a range.", "no":"Start with fitting the model on the data, then build realistic inputs before calling predict(), and finish by summarizing slopes and ranges."}
- Fit the curved `lm()` model on the observed flights.
- Build a clean `newdata` grid holding other inputs fixed.
- Compute `predict()` with `"confidence"` (average) or `"prediction"` (one flight).
- Compute finite-difference marginal effects and report the AME with its range.
::hint `predict()` cannot run until you have both a fitted model and a realistic `newdata` grid.
::hint Summarizing the slope and range happens last, once predictions are ready.

=== step === concept
## Turning raw R output into a report table

Raw `predict()` columns (`fit`, `lwr`, `upr`) still confuse non-technical readers unless you label what each range covers. Toggle between `Raw print` (an unformatted monospace grid) and `Report table` (a styled table with a title, bold uppercase headers, zebra striping, right-aligned average minutes, and a footnote) to see how one clean summary presents predictions, both intervals, and the local marginal effect.

::widget styled-table {"cols":["Payload","Avg (min)","95% avg","95% 1-flight","Slope (min/kg)"],"rows":[["1 kg",41.2,"40.3 to 42.0","37.9 to 44.4","-1.8 min/kg"],["3 kg",34.6,"33.9 to 35.3","31.5 to 37.8","-4.7 min/kg"],["5 kg",22.2,"21.2 to 23.2","19.0 to 25.5","-7.7 min/kg"]],"formats":{"Avg (min)":"1dp"},"title":"Cargo drone flight time at 15 km/h headwind","note":"95% avg is a confidence interval for many flights. 95% 1-flight is a prediction interval for one delivery. Slope (min/kg) is the local marginal effect."}

Every column now answers a question a dispatcher actually asks: expected flight time, uncertainty on the fleet average, 95% planning range for one delivery, and the local battery cost of adding another kilogram.

=== step === quiz
## Check: which claims are true for stakeholders?

Select every statement that is **true** for our 48-flight cargo drone model at a `15` km/h headwind.

::multi-select {"correct":[2,3], "gate":true, "ok":"Exactly. Each extra kilogram hurts far more at 5 kg than at 1 kg, and an AME should always travel alongside the low-to-high range.", "no":"Check which two statements confuse either the 0 kg coefficient with real deliveries or the average band with a single-flight band."}
- The `-0.31` coefficient means every extra kilogram trims about 0.3 minutes off any delivery.
- The marginal effect (rate of battery loss) is much steeper at `5` kg (`-7.7` min/kg) than at `1` kg (`-1.8` min/kg).
- An average marginal effect of `-4.45` min/kg should be reported together with its low-to-high range.
- Around 95% of single future deliveries should fall inside the 95% confidence interval.
::hint Remember that `-0.31` only holds at `0` kg, and only `21` of `48` flights fell inside the confidence interval.
::hint Two of the four statements are accurate.

=== step === tryit
## Your turn: compute the marginal effect at 5 kg

Use the finite-difference recipe to compute the marginal effect of `payload` at `5` kg (holding `headwind = 15` km/h and using `h = 0.01`). Fill in the blanks to create `x_plus` and save the slope in `me_5`.

```r
# Compute the marginal effect of payload at 5 kg (15 km/h headwind)
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)

x_base <- data.frame(payload = 5, headwind = 15)
h <- 0.01
x_plus <- data.frame(payload = ____, headwind = 15)
me_5 <- (predict(fit, newdata = x_plus) - predict(fit, newdata = x_base)) / ____
round(me_5, 2)
```

::check {"regex": "^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(me_5|x_base|x_plus|p_base|p_plus|h)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:me_5[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bx_plus\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*x_plus[ \\t]*(?:<-|=)(?![=])|me_5[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bx_base\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*x_base[ \\t]*(?:<-|=)(?![=])|me_5[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_plus\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_plus[ \\t]*(?:<-|=)(?![=])|me_5[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp_base\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_base[ \\t]*(?:<-|=)(?![=])|me_5[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h[ \\t]*(?:<-|=)(?![=])|x_plus[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h[ \\t]*(?:<-|=)(?![=])|x_plus\\$payload[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bh\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*h[ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*\\b(?:base::)?(?:round|print)[ \\t]*[(](?:[^()#;]|[(][^()#;]*[)])*(?:;|#[^\\n]*$|$))(?!(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*h[ \\t]*(?:<-|=)[ \\t]*0?\\.01[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*(?:^|\\n)[^#\\n]*\\bh\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*me_5[ \\t]*(?:<-|=)[ \\t]*(?:base::)?unname\\s*[(][^;#]*\\/\\s*(?:h|0?\\.01)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*me_5[ \\t]*(?:<-|=)[ \\t]*[(][^;#]*\\/\\s*(?:h|0?\\.01)\\s*[)])(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*x_base[ \\t]*(?:<-|=)[ \\t]*data\\.frame\\s*[(]\\s*(?:payload\\s*=\\s*5(?:\\.0+)?\\s*,\\s*headwind\\s*=\\s*15(?:\\.0+)?|headwind\\s*=\\s*15(?:\\.0+)?\\s*,\\s*payload\\s*=\\s*5(?:\\.0+)?)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*x_plus[ \\t]*(?:<-|=)[ \\t]*data\\.frame\\s*[(]\\s*(?:payload\\s*=\\s*(?:5\\.01|(?:(?:5(?:\\.0+)?|x_base\\$payload)\\s*\\+\\s*(?:h|0?\\.01)|(?:h|0?\\.01)\\s*\\+\\s*(?:5(?:\\.0+)?|x_base\\$payload)))\\s*,\\s*headwind\\s*=\\s*15(?:\\.0+)?|headwind\\s*=\\s*15(?:\\.0+)?\\s*,\\s*payload\\s*=\\s*(?:5\\.01|(?:(?:5(?:\\.0+)?|x_base\\$payload)\\s*\\+\\s*(?:h|0?\\.01)|(?:h|0?\\.01)\\s*\\+\\s*(?:5(?:\\.0+)?|x_base\\$payload))))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*x_plus[ \\t]*(?:<-|=)[ \\t]*x_base[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*x_plus\\$payload[ \\t]*(?:<-|=)[ \\t]*(?:(?:x_plus\\$payload|x_base\\$payload|5(?:\\.0+)?)\\s*\\+\\s*(?:h|0?\\.01)|(?:h|0?\\.01)\\s*\\+\\s*(?:x_plus\\$payload|x_base\\$payload|5(?:\\.0+)?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*me_5[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?unname\\s*[(]\\s*)?[(]\\s*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?x_plus\\s*[)]\\s*-\\s*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?x_base\\s*[)]\\s*[)]\\s*/\\s*(?:h|0?\\.01)(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_base[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?x_base\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_plus[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?x_plus\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*me_5[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?unname\\s*[(]\\s*)?[(]\\s*p_plus\\s*-\\s*p_base\\s*[)]\\s*/\\s*(?:h|0?\\.01)(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*me_5[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?unname\\s*[(]\\s*)?[(]\\s*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*(?:payload\\s*=\\s*(?:5\\.01|(?:5(?:\\.0+)?\\s*\\+\\s*(?:h|0?\\.01)|(?:h|0?\\.01)\\s*\\+\\s*5(?:\\.0+)?))\\s*,\\s*headwind\\s*=\\s*15(?:\\.0+)?|headwind\\s*=\\s*15(?:\\.0+)?\\s*,\\s*payload\\s*=\\s*(?:5\\.01|(?:5(?:\\.0+)?\\s*\\+\\s*(?:h|0?\\.01)|(?:h|0?\\.01)\\s*\\+\\s*5(?:\\.0+)?)))\\s*[)]\\s*[)]\\s*-\\s*(?:stats::)?predict\\s*[(]\\s*fit\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*(?:payload\\s*=\\s*5(?:\\.0+)?\\s*,\\s*headwind\\s*=\\s*15(?:\\.0+)?|headwind\\s*=\\s*15(?:\\.0+)?\\s*,\\s*payload\\s*=\\s*5(?:\\.0+)?)\\s*[)]\\s*[)]\\s*[)]\\s*/\\s*(?:h|0?\\.01)(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate": true, "ok": "Exact match. At 5 kg and a 15 km/h headwind, nudging payload by 0.01 kg returns a marginal effect of -7.70 min/kg.", "no": "Set payload = 5 + h (or 5.01) in x_plus while keeping headwind = 15, then divide the prediction difference by h."}
::hint Start from `5` and nudge it upward by `h`: `5 + h`.
::hint Divide `(predict(fit, newdata = x_plus) - predict(fit, newdata = x_base))` by the step size `h`.
::solution
```r
# Compute the marginal effect of payload at 5 kg (15 km/h headwind)
set.seed(12)
payload <- round(runif(48, 0.5, 5.5), 1)
headwind <- round(runif(48, 0, 25), 0)
flight_min <- round(48 - 0.6 * payload - 0.72 * payload^2 - 0.35 * headwind + rnorm(48, 0, 1.8), 1)
drones <- data.frame(payload, headwind, flight_min)
fit <- lm(flight_min ~ payload + I(payload^2) + headwind, data = drones)

x_base <- data.frame(payload = 5, headwind = 15)
h <- 0.01
x_plus <- data.frame(payload = 5 + h, headwind = 15)
me_5 <- (predict(fit, newdata = x_plus) - predict(fit, newdata = x_base)) / h
round(me_5, 2)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R stats manual: predict.lm](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.lm.html) - official reference for `newdata`, `interval = "confidence"`, and `interval = "prediction"`.
- [Arel-Bundock, Greifer, & Heiss (2024), Journal of Statistical Software](https://doi.org/10.18637/jss.v111.i09) - unified conceptual framework for predictions, comparisons, and slopes across statistical models.
- [marginaleffects documentation and guide](https://marginaleffects.com/) - tutorials and Model to Meaning reference for automating marginal effects in R.
- [James, Witten, Hastie, & Tibshirani, An Introduction to Statistical Learning](https://www.statlearning.com/) - accessible coverage of linear regression, polynomial terms, and prediction intervals.

=== step === complete
## You can now turn coefficients into clear answers

You can take a curved `lm()` model, evaluate held-fixed predictions on a clean `newdata` grid with `expand.grid()`, and choose the right interval between a group average (`"confidence"`) and a single new case (`"prediction"`).

You also know how to measure changing slopes along a curve with the finite-difference nudge recipe and summarize an average marginal effect alongside its real low-to-high range in plain language stakeholders can trust.
