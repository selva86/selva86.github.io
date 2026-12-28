---
title: "State Space Models and the Kalman Filter Lesson 1: An observed series as a noisy view of a hidden state"
description: "Learn the two-equation local-level state-space model in base R using StructTS, see why it matches simple exponential smoothing and ARIMA(0,1,1), and handle missing observations cleanly."
catalog_blurb: "Separate hidden drift from sensor noise and handle missing readings."
post_type: "LESSON"
curriculum_id: "5.80.1"
course_id: "ts-statespace"
course_title: "State Space Models and the Kalman Filter"
course_lesson: "1"
course_total: "7"
course_landing: "State-Space-Models-and-the-Kalman-Filter-Course.html"
course_prev: ""
course_next: "The-Kalman-Filter-and-Smoother.html"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "12"
---

=== step === cover
## An observed series as a noisy view of a hidden state
<img src="www/lesson-scenes/Why-State-Space-Models.webp" alt="Cutaway of a tan brick well shaft showing a calm emerald underground water surface below a dark acoustic sensor emitting a broken jagged amber signal wave" class="lesson-scene-img">

A rural water district monitors an underground aquifer well with a solar-powered acoustic sensor suspended above the water. Every morning it records water height above the pump intake, in meters.

On Day 17 the reading is 4.54 m. On Day 18 it plunges to 3.15 m, a 1.39 m drop overnight, before snapping back to 4.25 m on Day 19. Earlier that week, thick fog knocked out the radio for three mornings in a row, leaving `NA`, `NA`, `NA` in the log.

How can one simple model separate real water-level drift from sensor jitter, and keep tracking the aquifer right through three missing days?

=== step === concept
## Zooming in on the ten-day jump

Start with the full ten-day stretch from Days 13 to 22 before we put the three-day fog outage back in later. Toggle between bars and a line below to feel how sharply Day 18 stands out from the days around it.

::widget chart-plotter {"data":[{"x":13,"y":4.07},{"x":14,"y":4.12},{"x":15,"y":3.95},{"x":16,"y":3.92},{"x":17,"y":4.54},{"x":18,"y":3.15},{"x":19,"y":4.25},{"x":20,"y":5.04},{"x":21,"y":4.63},{"x":22,"y":4.89}],"geoms":["bar","line"],"x":"day","y":"height_m"}

Focus on four consecutive readings right in the middle: `4.54`, `3.15`, `4.25`, and `5.04` meters. An entire underground aquifer rarely empties by 1.39 m on Day 18 and refills by 1.10 m on Day 19.

What you are seeing is a **one-day blip** mixed into slower movement. A sensor reading is never pure truth; it is the true water height plus whatever ripple or echo hit the ping that morning.

=== step === quiz
## Quick check: blip or lasting shift?

Suppose the underground aquifer genuinely dropped from 4.54 m to 3.15 m overnight and stayed down at the new level. Where would Day 19 most likely land?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A real drop changes the hidden level itself, so tomorrow starts near 3.15 m rather than springing straight back to 4.25 m.", "no":"Think about what happens to a true physical level versus a single noisy ping. If the water itself really fell to 3.15 m, tomorrow begins from 3.15 m."}
- Near 5.93 m, bouncing just as far above 4.54 m
- Near 3.15 m, hovering around the new lower level
- Exactly 4.54 m, erasing the previous day completely
::hint Ask whether a real loss of water undoes itself by the next morning.
::hint A single-day sensor glitch leaves the water unchanged; a real drop becomes the new starting point.

=== step === concept
## Two hidden jobs inside every reading

Suppose behind the scenes in this example, on Day 18 the true hidden water stood at **4.05 m**, down just 0.06 m from Day 17 (4.11 m). The acoustic ping came back 0.90 m low, turning 4.05 m into 3.15 m.

The next morning, the hidden water nudged up 0.17 m to **4.22 m**, and the ping added just +0.03 m of jitter, producing 4.25 m.

<img src="www/lesson-diagrams/Why-State-Space-Models/two-equations.svg" alt="Two-equation local-level state-space diagram linking hidden daily water height mu with drift eta and noisy sensor readings y with jitter eps" class="lesson-diagram">

That two-part story gives us the **local-level model**, the simplest **state-space model**:

- **State equation:** `mu_t = mu_{t-1} + eta_t`. The hidden true level carries over from yesterday plus a random daily drift `eta_t` averaging zero.
- **Observation equation:** `y_t = mu_t + eps_t`. Today's recorded reading equals the hidden level plus one-day sensor jitter `eps_t` averaging zero.

Only `mu_t` carries forward to tomorrow. Today's echo `eps_t` vanishes as soon as the morning ping finishes.

=== step === concept
## Two variances behind every daily swing

Picture flat `4.0 m` true water with zero drift. A `+0.5` glitch on Day 1 (`4.5`) followed by a `-0.4` glitch on Day 2 (`3.6`) creates a `-0.9` swing (`3.6 - 4.5 = -0.9`), even though the aquifer never moved.

Because we never see `eta_t` or `eps_t` directly, the model works backward from daily swings to infer two separate variances (average squared swings):

- **Level variance** (`var(eta_t)`): how much the real aquifer drifts from one day to the next.
- **Observation variance** (`var(eps_t)`): how wildly the sensor jitters on a single ping.

=== step === quiz
## Quick check: why flat water still shows a daily swing

Suppose true aquifer height stays completely flat at `4.0 m` on both Day 1 and Day 2. Day 1 reads `4.5 m` (`+0.5` glitch) and Day 2 reads `3.6 m` (`-0.4` glitch), giving `y_2 - y_1 = -0.9 m`. What caused that `-0.9 m` swing?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. Both days' sensor glitches sit inside a single daily change, so -0.4 minus +0.5 produces a -0.9 m swing even with zero drift.", "no":"The water stayed flat at 4.0 m on both days, so drift is zero. Subtract Day 1's reading from Day 2's reading and watch both glitches combine."}
- Both days' sensor glitches combining inside one difference (-0.4 - 0.5 = -0.9 m)
- Real aquifer drift of -0.9 m overnight between Day 1 and Day 2
- Only Day 2's glitch (-0.4 m), since Day 1's glitch cancels out completely
::hint Ask how much the hidden true level `mu` moved from Day 1 to Day 2.
::hint Compute `y_2 - y_1` using each day's glitch: `-0.4` minus `+0.5`.

=== step === concept
## Why daily differences carry twice the jitter variance

::prose-only algebraic substitution showing why daily differences add two independent jitter variances

Now write that same subtraction with symbols. Since `mu_t = mu_{t-1} + eta_t`, substituting into `y_t = mu_t + eps_t` gives `y_t = mu_{t-1} + eta_t + eps_t`.

Subtract yesterday's reading `y_{t-1} = mu_{t-1} + eps_{t-1}` from today's reading. The shared starting level `mu_{t-1}` cancels cleanly:

`(mu_{t-1} + eta_t + eps_t) - (mu_{t-1} + eps_{t-1}) = eta_t + eps_t - eps_{t-1}`

Because variance squares deviations, subtracting an independent error still adds spread. Drift `eta_t` and the two independent pings `eps_t` and `eps_{t-1}` (each with the same daily jitter variance `var(eps_t)`) therefore add to `var(eta_t) + var(eps_t) + var(eps_{t-1}) = var(eta_t) + 2 * var(eps_t)`.

=== step === concept
## Comparing a steady probe and a noisy probe

Let's test that `var(eta_t) + 2 * var(eps_t)` rule in R by watching the exact same hidden water with a steady probe (`0.08 m` jitter SD) and a noisy probe (`0.60 m` jitter SD).

Below, `set.seed(12)` locks the random numbers so results repeat, and `rnorm(n, mean, sd)` generates `n` random normal draws with the given mean and standard deviation (`sd`). Then `cumsum(c(0, ...))` stacks daily drifts (`0.25 m` SD): Day 1 starts at `4.2 m`, followed by 29 daily drifts, and `diff()` takes day-to-day changes.

```r
# Compare day-to-day change variance for the same hidden water under two probes
set.seed(12)
n <- 30
true_level <- 4.2 + cumsum(c(0, rnorm(n - 1, 0, 0.25)))
steady_read <- true_level + rnorm(n, 0, 0.08)
noisy_read  <- true_level + rnorm(n, 0, 0.60)

cat("var(diff(true_level))  =", round(var(diff(true_level)), 3), "\n")
cat("var(diff(steady_read)) =", round(var(diff(steady_read)), 3), "\n")
cat("var(diff(noisy_read))  =", round(var(diff(noisy_read)), 3), "\n")
#> var(diff(true_level))  = 0.049 
#> var(diff(steady_read)) = 0.066 
#> var(diff(noisy_read))  = 0.698 
```

The steady probe lifts difference variance only slightly from `0.049` to `0.066` (near `0.049 + 2 * 0.08^2 = 0.062`). The noisy probe inflates it sharply to `0.698` (near `0.049 + 2 * 0.60^2 = 0.769`).

=== step === quiz
## Quick check: how jitter affects difference variance

Suppose the true aquifer drift stays the same, but a noisier sensor adds extra jitter variance. What happens to the expected day-to-day difference variance `var(diff(y))`?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. Every day-to-day change mixes today's +eps_t and yesterday's -eps_{t-1}, so each extra unit of jitter variance adds 2 units to the expected difference variance.", "no":"Remember that each daily change includes both today's jitter and yesterday's jitter, and independent variances add even when one term is subtracted."}
- It drops, because positive and negative glitches cancel out inside each day's change.
- It stays unchanged, because only hidden level drift affects day-to-day changes.
- It rises by twice the added jitter variance, because each difference mixes two independent pings.
::hint Think about which two jitter errors appear in `y_t - y_{t-1}`.
::hint Independent variances add even when one term is subtracted from the other.

=== step === concept
## Why sensor jitter creates a negative lag-1 bounce-back (one day apart)

::prose-only concrete single-glitch mechanism showing why sensor jitter creates negative lag-1 bounce-back before running cor() in R

One difference variance still mixes drift and jitter together (one number, two unknowns). To break the tie, look at how consecutive daily changes move from one day to the next.

Picture flat `4.0 m` true water hit by a single `+0.9` glitch on Day 2 (`4.0, 4.9, 4.0`). Its day-to-day changes swing `+0.9` then `-0.9`, mirroring Day 17 to 19's `-1.39` and `+1.10` (`4.54 -> 3.15 -> 4.25`).

Independent daily drift has zero expected bounce-back from one day to the next. Sensor jitter adds `+eps_t` to today's change and `-eps_t` to tomorrow's, so consecutive differences tend to swing in opposite directions.

=== step === concept
## Measuring the negative bounce-back in R

Now check that bounce-back on the noisy probe simulation from the earlier probe comparison using `cor()`.

Because `rnorm()` pulls numbers sequentially after `set.seed(12)`, keeping `steady_read` ensures `noisy_read` receives the exact same random draws as in the earlier probe simulation.

Next, `d <- diff(noisy_read)` stores its daily changes. Pairing `d[-length(d)]` (drops the last change) with `d[-1]` (drops the first) lines up each day's change with the next.

```r
# Compute lag-1 correlation of consecutive differences for the noisy probe
set.seed(12)
n <- 30
true_level <- 4.2 + cumsum(c(0, rnorm(n - 1, 0, 0.25)))
steady_read <- true_level + rnorm(n, 0, 0.08)
noisy_read  <- true_level + rnorm(n, 0, 0.60)
d <- diff(noisy_read)
round(cor(d[-length(d)], d[-1]), 3)
#> [1] -0.489
```

That `-0.489` bounce-back is the fingerprint of sensor jitter: a sharp jump one morning tends to reverse the next morning, letting the model tell noise apart from lasting drift.

=== step === quiz
## Match each piece to its plain-English job

Before fitting the model in R, lock in the four symbols from our two equations.

::match {"gate":true, "prompt":"Match each symbol on the left with its role in the well model.", "pairs":[["mu_t","Hidden true water height on day t"],["y_t","Recorded morning sensor reading"],["eta_t","Daily drift carried forward to tomorrow"],["eps_t","One-day sensor jitter that vanishes"]],"ok":"Clean match. Separating lasting drift (eta_t) from vanishing jitter (eps_t) is what stops the model from panicking on a noisy reading.","no":"Check which pieces live in the state equation versus the observation equation."}
::hint `mu_t` and `eta_t` belong to the water itself; `y_t` and `eps_t` belong to the sensor ping.
::hint Remember which error stays only on day `t` instead of carrying into day `t + 1`.

=== step === concept
## Fitting the local-level model in base R

You do not need an add-on package to fit this model. Base R ships with `StructTS()` in the built-in `stats` package, and `type = "level"` selects the two-equation local-level model.

Run it on all 30 mornings of our aquifer well log and inspect `fit$coef` and `sqrt(fit$coef)`.

```r
# Fit the local-level model to 30 daily well readings using base R stats::StructTS
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit <- StructTS(well, type = "level")
round(fit$coef, 4)
round(sqrt(fit$coef), 2)
#>   level epsilon 
#>  0.0775  0.1301 
#>   level epsilon 
#>    0.28    0.36
```

Watch the units carefully: `fit$coef` returns **variances**, not standard deviations. `level` is the daily drift variance `var(eta_t)` (not the water height `mu_t`), and `epsilon` is the sensor jitter variance `var(eps_t)`. Taking `sqrt()` puts both back into meters: about `0.28 m` of daily aquifer drift and `0.36 m` of sensor jitter per ping.

=== step === quiz
## Predict the daily drift standard deviation

Without running code, what does this line print after fitting `fit <- StructTS(well, type = "level")` where `fit$coef["level"]` is `0.0775` and `fit$coef["epsilon"]` is `0.1301`?

::predict {"correct":2, "gate":true, "code":"round(sqrt(fit$coef[\"level\"]), 2)", "ok":"Exact. fit$coef stores variances (meters squared), and sqrt(0.0775) is 0.28 m of daily drift.", "no":"Remember fit$coef['level'] is a variance (0.0775 m^2), and sqrt(0.0775) sits just below sqrt(0.09) = 0.30."}
- 0.08
- 0.28
- 0.36
::hint Compare `0.0775` with `0.09` (`0.30 * 0.30`).
::hint `level` is the hidden drift variance; `epsilon` is the sensor-jitter variance.

=== step === concept
## Signal-to-noise ratio decides how much to trust a new ping

Compare two extreme wells to see how the model reacts to a surprise like Day 18:

- `level = 0.01`, `epsilon = 1.00`: tiny real drift and huge sensor noise, so the model barely reacts to a sudden ping.
- `level = 1.00`, `epsilon = 0.01`: fast real drift and a razor-sharp sensor, so the model nearly follows every ping.

Our well sits in between (`level = 0.0775`, `epsilon = 0.1301`). The model summarizes that balance with the **signal-to-noise ratio**, `q = level / epsilon`.

On Day 1, the model starts with an uncertain initial guess for Day 1's water height. After a few readings that guess fades and the model reaches **steady state**.

In steady state, updating settles to a fixed weight `alpha` on today's reading blended with `1 - alpha` on yesterday's estimate. That weight sits near `0` when `q` is tiny and near `1` when `q` is huge.

=== step === concept
## Computing q and steady-state alpha in R

Between those two extremes, steady-state `alpha` follows the shortcut `alpha = (-q + sqrt(q^2 + 4 * q)) / 2` (you will unpack where that formula comes from later in this course).

Below, `unname()` drops R's inherited `"level"` label from `q` so the printed vector displays clean names.

```r
# Compute signal-to-noise ratio q and steady-state weight alpha for the well series
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit <- StructTS(well, type = "level")
q <- unname(fit$coef["level"] / fit$coef["epsilon"])
alpha <- (-q + sqrt(q^2 + 4 * q)) / 2
round(c(q = q, alpha = alpha), 3)
#>     q alpha 
#> 0.596 0.529 
```

Here `q = 0.596` puts daily drift variance above half of sensor-jitter variance, giving a steady-state weight of `alpha = 0.529`.

=== step === concept
## How alpha blends Day 18's reading with yesterday's level

Now see that `alpha = 0.529` weight in action on Days 16 to 20. In base R, `fitted(fit)` returns the filtered level (using only readings up through each day, never future days), and `as.numeric()` strips R's `ts` (time-series) metadata so values print cleanly in a data frame.

```r
# Print observed and filtered well levels for Days 16 to 20
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit <- StructTS(well, type = "level")
data.frame(
  day = 16:20,
  obs = well[16:20],
  filtered = round(as.numeric(fitted(fit))[16:20], 2)
)
#>   day  obs filtered
#> 1  16 3.92     3.96
#> 2  17 4.54     4.27
#> 3  18 3.15     3.68
#> 4  19 4.25     3.98
#> 5  20 5.04     4.54
```

With `alpha = 0.529`, the model trusts today's new reading slightly over half (`52.9%`) and keeps `47.1%` of yesterday's filtered level (`4.27 m`). On Day 18, `0.529 * 3.15 + 0.471 * 4.27 = 3.68 m`, cushioning the `3.15 m` drop instead of panicking.

=== step === tryit
## Your turn: fit the well series and compute q

Complete the two `____` blanks below so `fit` holds the local-level `StructTS()` model on `well`, and `q` holds the signal-to-noise ratio (level variance divided by epsilon variance).

```r
# Fit the local-level model and compute q = level variance / epsilon variance
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit <- StructTS(well, type = ____)
q <- ____ / fit$coef["epsilon"]
round(q, 3)
```

::check {"regex":"^(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?StructTS[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?well[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\"']level[\"']|type[ \\t]*=[ \\t]*[\"']level[\"'][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?well)[ \\t]*[)]|[(][ \\t]*(?:stats::)?StructTS[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?well[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\"']level[\"']|type[ \\t]*=[ \\t]*[\"']level[\"'][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?well)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*q[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D))[ \\t]*/[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D))[ \\t]*[)]|[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D))[ \\t]*/[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D))[ \\t]*[)]|(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']level[\"']|1L?)[ \\t]*\\x5D))[ \\t]*/[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D)[ \\t]*[)]|fit\\$coef[ \\t]*(?:\\x5B\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:[\"']epsilon[\"']|2L?)[ \\t]*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*?#>)(?![\\s\\S]*?____)(?![\\s\\S]*(?:^|\\n)(?=[^\\n])(?:[ \\t]*> |(?:[^#\\n]*;)?[ \\t]*(?:fit[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=])|q[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*q[ \\t]*(?:<-|=)(?![=])|q[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit\\b(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*fit[ \\t]*(?:<-|=)(?![=]))))[\\s\\S]*$", "gate":true, "ok":"Spot on. You fitted StructTS(well, type = \"level\") and computed q = 0.596, putting daily drift variance above half of sensor-jitter variance.", "no":"Check both blanks: pass the quoted string \"level\" to type, and put the drift variance fit$coef[\"level\"] in the numerator above fit$coef[\"epsilon\"]."}
::hint `type` takes a quoted string naming the local-level model.
::hint `q` is signal (drift variance) divided by noise (sensor variance), so pull `"level"` from `fit$coef`.
::solution
```r
# Fit the local-level model and compute q = level variance / epsilon variance
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit <- StructTS(well, type = "level")
q <- fit$coef["level"] / fit$coef["epsilon"]
round(q, 3)
#> level 
#> 0.596 
```

=== step === concept
## Matching simple exponential smoothing in base R

State-space thinking connects directly to classic forecasting tools. On complete, evenly spaced data, the steady-state local-level rule (`alpha * today + (1 - alpha) * yesterday`) is **simple exponential smoothing** (SES).

Base R fits simple exponential smoothing with `HoltWinters()`. Setting `beta = FALSE` and `gamma = FALSE` turns off trend and seasonality, leaving only a level.

Below, `predict(model, 1)` requests a 1-day-ahead forecast. `StructTS()` stores that forecast inside `$pred`, while `HoltWinters()` returns the forecast value directly.

```r
# Compare StructTS local-level and HoltWinters simple exponential smoothing
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit_ss <- StructTS(well, type = "level")
fit_hw <- HoltWinters(well, beta = FALSE, gamma = FALSE)
q_ss <- unname(fit_ss$coef["level"] / fit_ss$coef["epsilon"])
a_ss <- (-q_ss + sqrt(q_ss^2 + 4 * q_ss)) / 2
data.frame(
  model = c("StructTS (level)", "HoltWinters (SES)"),
  weight = round(c(a_ss, as.numeric(fit_hw$alpha)), 3),
  day31_fc = round(c(as.numeric(predict(fit_ss, 1)$pred),
    as.numeric(predict(fit_hw, 1))), 3)
)
#>               model weight day31_fc
#> 1  StructTS (level)  0.529    4.327
#> 2 HoltWinters (SES)  0.528    4.327
```

Both models land on virtually the same smoothing weight (`0.529` and `0.528`) and the exact same Day 31 forecast (`4.327 m`).

=== step === concept
## Pulling back a noisy spike in ARIMA(0, 1, 1)

::prose-only concrete pullback example introducing f_t and forecast error e_t before the ARIMA(0, 1, 1) equation

Because taking day-to-day differences creates a negative lag-1 bounce-back (like the `-0.489` reversal from noisy pings we measured earlier), the local-level model also matches **ARIMA(0, 1, 1)**, whose `MA(1)` term pulls back part of a surprise.

Because both drift and jitter average zero, yesterday's filtered level doubles as today's flat forecast, `f_t`.

Suppose `f_t = 4.0 m` and today reads `y_t = 5.0 m`. That `+1.0 m` surprise is `e_t = y_t - f_t`, the **1-step-ahead forecast error**.

Keep `e_t` distinct from raw sensor jitter `eps_t`: `e_t` bundles real drift, any error in yesterday's estimated level, and today's jitter together.

Pulling back half of that surprise gives tomorrow's forecast `5.0 - 0.5 * 1.0 = 4.5 m`. That matches simple exponential smoothing: `0.5 * 5.0 + 0.5 * 4.0 = 4.5 m`.

=== step === concept
## From the ARIMA(0, 1, 1) equation to tomorrow's forecast

::prose-only algebraic step from R's ARIMA(0, 1, 1) difference equation to tomorrow's forecast formula

With `f_t`, `y_t`, and `e_t = y_t - f_t` in hand, look at how R's `arima()` writes tomorrow's change for `ARIMA(0, 1, 1)`:

`y_{t+1} - y_t = e_{t+1} + ma1 * e_t`

Here `ma1` is the moving-average coefficient `arima()` reports. It is typically negative so it pulls back part of a noisy spike.

Setting tomorrow's unknown surprise `e_{t+1} = 0` replaces `y_{t+1}` with tomorrow's forecast `f_{t+1}`. Adding `y_t` to both sides gives `f_{t+1} = y_t + ma1 * (y_t - f_t)`.

=== step === quiz
## Quick check: forecasting with ma1 = -0.5

Suppose yesterday forecasted `f_t = 4.0 m` for today, today reads `y_t = 5.0 m`, and `arima()` reports `ma1 = -0.5`. Using `f_{t+1} = y_t + ma1 * (y_t - f_t)`, what does `ARIMA(0, 1, 1)` forecast for tomorrow?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Today's 1-step forecast error is 5.0 - 4.0 = +1.0 m, so 5.0 + (-0.5) times 1.0 pulls the forecast back to 4.5 m.", "no":"Start with today's reading (5.0 m), compute the surprise y_t - f_t (5.0 - 4.0 = +1.0 m), then add ma1 times that surprise."}
- 5.5 m, pushing the forecast above today's 5.0 m reading
- 4.5 m, pulling back half of the +1.0 m surprise
- 4.0 m, ignoring today's 5.0 m reading completely
::hint Compute the forecast error `e_t = y_t - f_t` first: `5.0 - 4.0 = 1.0`.
::hint Multiply `ma1` (`-0.5`) by `1.0`, then add the result to `y_t` (`5.0`).

=== step === concept
## Why ma1 equals alpha minus 1

::prose-only two-line rearrangement matching ARIMA(0, 1, 1) to simple exponential smoothing

Start from tomorrow's `ARIMA(0, 1, 1)` forecast and distribute `ma1`:

`y_t + ma1 * (y_t - f_t) = y_t + ma1 * y_t - ma1 * f_t = (1 + ma1) * y_t - ma1 * f_t`

Compare that term-by-term with simple exponential smoothing, `alpha * y_t + (1 - alpha) * f_t` (`f_t` equals yesterday's filtered level in this flat-forecast model). The weights on `y_t` must agree: `1 + ma1 = alpha`, so `ma1 = -(1 - alpha) = alpha - 1`.

Check the weights on `f_t` too: since `ma1 = alpha - 1`, `-ma1 = 1 - alpha`. Both terms match exactly, turning `alpha = 0.5` into `ma1 = -0.5`.

=== step === concept
## Running all three models side by side in base R

Run all three built-in `stats` functions side by side on `well` (`arima()` also stores its forecast inside `$pred`).

```r
# Compare weights and Day 31 forecasts across StructTS, HoltWinters, and ARIMA(0,1,1)
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit_ss <- StructTS(well, type = "level")
fit_hw <- HoltWinters(well, beta = FALSE, gamma = FALSE)
fit_ar <- arima(well, order = c(0, 1, 1))
q_ss <- fit_ss$coef["level"] / fit_ss$coef["epsilon"]
a_ss <- (-q_ss + sqrt(q_ss^2 + 4 * q_ss)) / 2
ma1 <- as.numeric(fit_ar$coef["ma1"])
cat("ma1 =", round(ma1, 3), "\n")
data.frame(
  model = c("StructTS (level)", "HoltWinters (SES)", "ARIMA(0, 1, 1)"),
  weight = round(c(a_ss, as.numeric(fit_hw$alpha), 1 + ma1), 3),
  day31_fc = round(c(as.numeric(predict(fit_ss, 1)$pred),
    as.numeric(predict(fit_hw, 1)), as.numeric(predict(fit_ar, 1)$pred)), 3)
)
#> ma1 = -0.471 
#>               model weight day31_fc
#> 1  StructTS (level)  0.529    4.327
#> 2 HoltWinters (SES)  0.528    4.327
#> 3    ARIMA(0, 1, 1)  0.529    4.327
```

R reports `ma1 = -0.471`, so `1 + (-0.471) = 0.529` recovers the exact same weight as `StructTS` (`0.529`) and `HoltWinters` (`0.528`). Classic simple exponential smoothing and `ARIMA(0, 1, 1)` are really two shortcuts for the same hidden-level model, producing identical `4.327 m` forecasts on complete daily data.

=== step === quiz
## Fill in how the three models line up

Complete the two blanks summarizing how the local-level model connects to `HoltWinters` and `ARIMA(0, 1, 1)`.

::fill-blank {"gate":true, "prompt":"On complete daily data in steady state, the ratio of the two variances picks the ___ weight used by simple exponential smoothing, and the moving-average coefficient equals that weight minus ___.", "blanks":["alpha","1"],"bank":["alpha","1","0","trend","season"],"ok":"Yes. The signal-to-noise ratio determines alpha (about 0.529 here), and ma1 equals alpha minus 1 (0.529 - 1 = -0.471).","no":"Remember: the smoothing weight is alpha, and we added 1 to ma1 to recover alpha."}
::hint The first blank is the name of the smoothing weight returned by `fit_hw$alpha`.
::hint In our output, `1 + ma1` recovered `0.529`, so `ma1 = alpha - ___`.

=== step === concept
## What happens when fog cuts the radio for three days?

Simple exponential smoothing breaks the moment a reading disappears. Set Days 14, 15, and 16 to `NA` and compare `HoltWinters()` with `StructTS()`. Below, `tryCatch()` captures the error message as text so the script keeps running to `StructTS()`.

```r
# Insert a three-day radio outage (NA) and compare HoltWinters vs StructTS
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
well_gap <- well
well_gap[14:16] <- NA
hw_msg <- tryCatch(
  { HoltWinters(well_gap, beta = FALSE, gamma = FALSE); "ok" },
  error = function(e) conditionMessage(e)
)
cat("HoltWinters:", hw_msg, "\n")
fit_gap <- StructTS(well_gap, type = "level")
round(fit_gap$coef, 4)
#> HoltWinters: NA/NaN/Inf in foreign function call (arg 1) 
#>   level epsilon 
#>  0.0812  0.1477
```

`HoltWinters()` crashes immediately. Dropping the `NA` rows breaks the clock (pretending Day 17 arrived 1 day after Day 13 instead of 4 days later), and plugging in the overall average invents a reading that never happened. `StructTS()` keeps the real calendar and fits cleanly (`level = 0.0812`, `epsilon = 0.1477`).

=== step === concept
## Bridging the three-day fog gap

When day `t` is `NA`, the state-space model skips the observation update and runs only the state equation forward.

The best forward (**filtered**) estimate stays flat at Day 13's filtered level (`4.014 m`, slightly below its raw `4.07 m` reading; you will print the full table next), while uncertainty widens each missed day because the water keeps drifting unseen.

In contrast, the **smoothed** estimate looks at readings both before and after the gap, so it can draw a bridge across the missing days once later pings arrive.

<img src="www/lesson-diagrams/Why-State-Space-Models/na-gap-bridge.svg" alt="Chart of Days 11 to 20 showing observed aquifer readings, a shaded three-day NA outage on Days 14 to 16, flat filtered level at 4.014 m, widening plus or minus 1 SD band, and dashed smoothed bridge" class="lesson-diagram">

Read the three layers across the gray outage: the solid green line is the flat filtered level, the shaded cone is its widening plus-or-minus 1 SD band, and the dashed slate line is the smoothed bridge drawn using readings after the gap as well.

=== step === concept
## Comparing filtered and smoothed levels across the outage

In R, `fitted(fit_gap)` returns the filtered level (readings up through day `t` only), while `tsSmooth(fit_gap)` returns the smoothed level (readings before and after day `t`).

```r
# Print filtered and smoothed levels across Days 11 to 20 around the NA outage
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
well_gap <- well; well_gap[14:16] <- NA
fit_gap <- StructTS(well_gap, type = "level")
print(data.frame(
  day = 11:20,
  obs = well_gap[11:20],
  filtered = round(as.numeric(fitted(fit_gap))[11:20], 3),
  smoothed = round(as.numeric(tsSmooth(fit_gap))[11:20], 3)
), row.names = FALSE)
#>  day  obs filtered smoothed
#>   11 3.56    3.545    3.764
#>   12 4.34    3.955    3.998
#>   13 4.07    4.014    4.043
#>   14   NA    4.014    4.074
#>   15   NA    4.014    4.105
#>   16   NA    4.014    4.136
#>   17 4.54    4.398    4.167
#>   18 3.15    3.698    3.992
#>   19 4.25    3.988    4.281
#>   20 5.04    4.533    4.586
```

`filtered` holds flat at `4.014` across Days 13 to 16, then jumps to `4.398` when Day 17 reads `4.54 m`. That jump is about `73%` of the way from `4.014` to `4.54`, because three missed days widened level uncertainty.

Compare that `73%` jump to a normal day on `fit_gap`: with `level = 0.0812` and `epsilon = 0.1477` (`q = 0.550`), the steady-state weight is `0.516` (about `52%`, similar to `53%` on the full 30-day series). Three missed days pushed Day 17's weight well above normal.

Meanwhile, `smoothed` uses Day 17 and later pings to step evenly from `4.043` to `4.167` across the outage.

=== step === quiz
## Quick check: filtered versus smoothed across a gap

Across Days 14 to 16 (`NA`, `NA`, `NA`), how do `fitted(fit_gap)` and `tsSmooth(fit_gap)` behave?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Right. fitted() looks only at readings up through each day so it holds flat during an NA outage, whereas tsSmooth() uses later readings too to bridge smoothly across the gap.", "no":"Remember the direction of information: fitted() uses past readings only (so it stays flat across NA days), while tsSmooth() looks forward as well to bridge the gap."}
- tsSmooth() stays flat on NA days using past readings; fitted() uses future readings to bridge across them.
- Both fitted() and tsSmooth() drop NA days and shorten the calendar from 30 days to 27 days.
- fitted() stays flat on NA days using past readings; tsSmooth() uses future readings to bridge across them.
::hint Ask which function can peek ahead at Day 17 and later readings when estimating Days 14 to 16.
::hint On the outage chart, the solid flat green line comes from fitted() and the dashed bridge comes from tsSmooth().

=== step === concept
## How forecast uncertainty grows ahead of Day 30

Return to the full 30-day `well` series (no missing days), whose fitted drift variance is `level = 0.0775` rather than `well_gap`'s `0.0812`. A forecast ahead of Day 30 behaves like an `NA` gap: the point estimate stays flat while uncertainty widens each day.

Below, `fc3$pred` gives the point forecast and `fc3$se` gives its standard error (`se`).

```r
# Forecast Days 31 to 33 from the complete 30-day well series
well <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  4.63, 4.89, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit_full <- StructTS(well, type = "level")
fc3 <- predict(fit_full, n.ahead = 3)
data.frame(
  day = 31:33,
  pred = round(as.numeric(fc3$pred), 3),
  se = round(as.numeric(fc3$se), 3)
)
#>   day  pred    se
#> 1  31 4.327 0.526
#> 2  32 4.327 0.595
#> 3  33 4.327 0.657
```

Day 31's forecast variance (`0.277 = 0.526^2`) already combines remaining uncertainty in Day 30's level, one day of drift, and one sensor ping.

On Day 32, Day 31's sensor jitter vanishes and Day 32 replaces it with its own single ping, so each extra day without an observed reading adds only `0.0775` of drift variance. That lifts Day 32 to `0.354` (SE `0.595`) and Day 33 to `0.432` (SE `0.657`), with tiny rounding at the third decimal.

=== step === quiz
## Estimate the forecast uncertainty two days ahead

On the full 30-day series, the Day 31 forecast SE is `0.526 m` (variance `0.277`), and each missed day adds `0.0775` of drift variance. Slide to estimate the **two-day-ahead** forecast SE (`sqrt(0.277 + 0.0775)`).

::slider-guess {"gate":true, "min":0.45, "max":0.75, "step":0.005, "start":0.50, "answer":0.595, "tol":0.03, "label":"Two-day-ahead forecast SE (m)","unit":"m","ok":"Right on target. Adding variances (0.277 + 0.0775 = 0.3545) and taking the square root gives 0.595 m.","no":"Add the variances first (0.277 + 0.0775 = 0.3545), then take the square root. Notice 0.60 squared is 0.36."}
::hint Remember that variances add linearly, not standard deviations.
::hint Try squaring your guess: you want a number whose square is close to `0.354`.

=== step === tryit
## Your turn: fit across a gap and forecast three days ahead

Here Days 21 and 22 are `NA`. Complete the two `____` blanks so `fit_gap2` fits the local-level state-space model with `StructTS()`, and `fc_gap2` forecasts 3 days ahead with `predict()`.

```r
# Fit the local-level model across two missing days and forecast 3 days ahead
well_gap2 <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  NA, NA, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit_gap2 <- ____(well_gap2, type = "level")
fc_gap2 <- predict(fit_gap2, n.ahead = ____)
round(fc_gap2$se, 3)
```

::check {"regex":"^(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_gap2[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?StructTS[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?well_gap2[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\"']level[\"']|type[ \\t]*=[ \\t]*[\"']level[\"'][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?well_gap2)[ \\t]*[)]|[(][ \\t]*(?:stats::)?StructTS[ \\t]*[(][ \\t]*(?:(?:x[ \\t]*=[ \\t]*)?well_gap2[ \\t]*,[ \\t]*(?:type[ \\t]*=[ \\t]*)?[\"']level[\"']|type[ \\t]*=[ \\t]*[\"']level[\"'][ \\t]*,[ \\t]*(?:x[ \\t]*=[ \\t]*)?well_gap2)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fc_gap2[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?fit_gap2[ \\t]*,[ \\t]*(?:n\\.ahead[ \\t]*=[ \\t]*)?3L?|n\\.ahead[ \\t]*=[ \\t]*3L?[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?fit_gap2)[ \\t]*[)]|[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?fit_gap2[ \\t]*,[ \\t]*(?:n\\.ahead[ \\t]*=[ \\t]*)?3L?|n\\.ahead[ \\t]*=[ \\t]*3L?[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?fit_gap2)[ \\t]*[)][ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*?#>)(?![\\s\\S]*?____)(?![\\s\\S]*(?:^|\\n)(?=[^\\n])(?:[ \\t]*> |(?:[^#\\n]*;)?[ \\t]*(?:fit_gap2[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*fit_gap2[ \\t]*(?:<-|=)(?![=])|fc_gap2[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*fc_gap2[ \\t]*(?:<-|=)(?![=])|fc_gap2[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_gap2\\b(?:[^#\\n]*;|[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?)[ \\t]*fit_gap2[ \\t]*(?:<-|=)(?![=]))))[\\s\\S]*$", "gate":true, "ok":"Nicely done. StructTS handles the two-day NA gap directly and produces steadily widening forecast SEs: 0.541, 0.603, and 0.659 m.", "no":"Use StructTS in the first blank so NAs are handled cleanly, and set n.ahead to 3 for a three-day forecast."}
::hint `HoltWinters()` fails on `NA` values; use the base R structural model function from `stats`.
::hint Pass the integer `3` to `n.ahead`.
::solution
```r
# Fit the local-level model across two missing days and forecast 3 days ahead
well_gap2 <- c(
  4.88, 4.29, 5.23, 4.33, 4.11, 4.01, 2.74, 3.35, 3.37, 3.67,
  3.56, 4.34, 4.07, 4.12, 3.95, 3.92, 4.54, 3.15, 4.25, 5.04,
  NA, NA, 4.71, 4.67, 4.39, 4.70, 4.04, 4.44, 4.06, 4.43
)
fit_gap2 <- StructTS(well_gap2, type = "level")
fc_gap2 <- predict(fit_gap2, n.ahead = 3)
round(fc_gap2$se, 3)
#> Time Series:
#> Start = 31 
#> End = 33 
#> Frequency = 1 
#> [1] 0.541 0.603 0.659
```

=== step === concept
## When a local-level model is enough (and when it is not)

Because the local-level model keeps its state flat between observations, its point forecast is always a flat horizontal line (`4.327, 4.327, 4.327`). That makes it ideal for drifting levels without a steady upward or downward trend or repeating cycle.

| What your series does | Does local-level fit? | Why |
| --- | --- | --- |
| Drifts around a changing level with noisy pings | Yes | `mu_t` drifts while `eps_t` absorbs one-day spikes |
| Drops readings as `NA` during outages | Yes | State equation steps forward and widens uncertainty |
| Climbs on a steady upward slope or weekly cycle | No | Flat forecasts miss ongoing slope or seasonal swings |

Keep this rule of thumb handy before reaching for larger state-space models with slope or seasonal states later.

=== step === quiz
## Which statements hold for a local-level state-space model?

Select every statement that is true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Sensor jitter stays on day t without entering tomorrow, and missing NA days propagate the state forward with wider uncertainty.", "no":"Re-check both equations and the NA behavior: jitter never carries forward, and StructTS keeps NA slots on the calendar rather than deleting them."}
- Observation jitter eps_t affects only today's reading and does not carry forward to tomorrow.
- fit$coef returns standard deviations directly in the same units as the data.
- On a missing NA day, StructTS skips the reading update and widens uncertainty using drift variance.
- Dropping NA rows produces the exact same uncertainty bands as keeping them as NA.
::hint Check whether `fit$coef` needed `sqrt()` to return meters.
::hint Think about what happens to forecast variance when Day 17 is treated as 1 day after Day 13 instead of 4 days later.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [R stats::StructTS Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/StructTS.html) - Official documentation for fitting local-level structural time series models by maximum likelihood in base R, noting that missing values are allowed.
- [R stats::tsSmooth Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/tsSmooth.html) - Fixed-interval smoothing for fitted `StructTS` objects using observations before and after each time point.
- [R stats::HoltWinters Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/HoltWinters.html) - Simple exponential smoothing in base R (`beta = FALSE, gamma = FALSE`), along with starting values, optimization, and forecasting.
- [Hyndman and Athanasopoulos, Forecasting: Principles and Practice (3rd ed.), Chapter 8: Exponential Smoothing, Section 8.5](https://otexts.com/fpp3/ets.html) - Clear overview connecting exponential smoothing methods to state-space models.

=== step === complete
## What you can do now

You can separate real daily drift from one-day sensor jitter using the two-equation local-level model, fit it in pure base R with `StructTS(..., type = "level")`, and see why its steady-state weight and forecast match `HoltWinters()` and `ARIMA(0, 1, 1)`.

You can also pass series with `NA` gaps directly to `StructTS()`, keeping the hidden state moving forward with widening uncertainty instead of crashing or distorting time. Beyond the final observation, you can interpret multi-step forecasts and growing `predict()` standard errors.

Next lesson: you will open the black box behind `fitted()` and `tsSmooth()` to see how the Kalman filter updates the hidden level and its uncertainty step by step.
