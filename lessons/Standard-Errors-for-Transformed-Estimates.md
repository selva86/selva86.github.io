---
title: "Estimation and the Bootstrap Lesson 7: The Delta Method for Transformed Estimates"
description: "Learn the univariate delta method in base R to approximate standard errors of transformed estimates using analytic or finite-difference slopes, check them against simulation and bootstrap, and diagnose when curvature or flat slopes break the tangent line."
catalog_blurb: "Estimate standard errors for transformed quantities using local slopes and diagnostics."
post_type: "LESSON"
curriculum_id: "4.20.7"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "7"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Estimating-Error-by-Leaving-One-Out.html"
course_next: ""
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover
## The Delta Method for Transformed Estimates

<img src="www/lesson-scenes/Standard-Errors-for-Transformed-Estimates.webp" alt="An emerald city express bus rolling along a flat charcoal road that bends sharply upward, with a short amber bracket under the flat start and a tall stretched amber bracket beside the steep rise." class="lesson-scene-img">

Nadia manages scheduling for a city express bus route and wants to report its reliability as odds: on-time buses for every late bus. Her route runs on time 80 percent of trips with a standard error of 4 percentage points, putting the odds at 4 to 1.

A coworker plugs that 4-point error straight into the odds formula and gets about 0.04. Yet when Nadia checks one standard error below and above 80 percent, the odds swing from about 3.2 to 5.3, roughly one full unit each way, twenty-five times larger.

Why did plugging the standard error straight into the formula miss by a factor of twenty-five?

=== step === concept
## Why You Cannot Transform a Standard Error

Nadia defines `odds(p) = p / (1 - p)` on Route 14's `n = 100` weekday trips, where `p_hat = 0.80` arrived on time. She computes the proportion's standard error `sqrt(p_hat * (1 - p_hat) / n) = 0.04`, then compares her coworker's plug-in against stepping one standard error below and above `0.80`.

```r
# Compare plugging SE into odds() against stepping +-1 SE around p_hat
p_hat <- 0.80
n <- 100
se_p <- sqrt(p_hat * (1 - p_hat) / n)
odds <- function(p) p / (1 - p)

c(odds_hat = odds(p_hat), wrong_plugin = odds(se_p))
#>     odds_hat wrong_plugin 
#>   4.00000000   0.04166667 

c(low = odds(p_hat - se_p), high = odds(p_hat + se_p))
#>      low     high 
#> 3.166667 5.250000 

(odds(p_hat + se_p) - odds(p_hat - se_p)) / 2
#> [1] 1.041667
```

The first line prints odds of `4.00` beside the coworker's plug-in of `0.042`. Stepping `0.04` below and above `0.80` instead gives `3.17` (a drop of `0.83`) and `5.25` (a jump of `1.25`), for an average half-spread of `1.04`.

A standard error is a small step sideways around `0.80`, not a brand-new trip rate near `0.04`. Near `0.80`, `p / (1 - p)` climbs steeply, so a tiny sideways shift creates a wide vertical swing.

=== step === quiz
## Quick Check: Move to a Flatter Spot

::predict {"correct":1, "gate":true, "code":"odds <- function(p) p / (1 - p); (odds(0.20 + 0.04) - odds(0.20 - 0.04)) / 2", "ok":"Near p = 0.20 the odds curve is much flatter: odds run from 0.190 to 0.316, so the same 0.04 step gives a half-spread of just 0.063 instead of 1.04.", "no":"Look at where the curve sits near p = 0.20. Because 1 - p is 0.80 instead of 0.20, a 0.04 change in p barely moves p / (1 - p)."}
- About 0.06 (much smaller than 1.04)
- About 1.04 (same as at p = 0.80, since the step is still 0.04)
- About 4.00 (four times bigger than 1.04)
::hint Compare the denominator 1 - p at 0.20 (about 0.80) versus at 0.80 (about 0.20).
::hint Try the mental math: 0.16 / 0.84 is under 0.20, while 0.24 / 0.76 is just above 0.31.

=== step === concept
## Local Slope Stretches the Step

Near `p = 0.20` the odds curve is flat, whereas at `p_hat = 0.80` it rises steeply.

Zooming in at `p_hat = 0.80`, a sideways step of `0.04` rises `1.00` on the straight line just touching the odds curve (the **tangent line**): a rise of `1.00` over a run of `0.04` gives a slope of `25`, whose formula we will compute on the next slide.

Multiplying `25 * 0.04 = 1.00` lands right beside the real curve's half-spread of `1.04`.

<img src="www/lesson-diagrams/Standard-Errors-for-Transformed-Estimates/tangent-stretch.svg" alt="Odds curve p over 1 minus p plotted from 0.55 to 0.90 with a dashed amber tangent line of slope 25 touching at 0.80, showing the 0.04 standard error window stretching from 3.00 to 5.00 on the tangent and 3.17 to 5.25 on the curve." class="lesson-diagram">

That local slope rule is the **univariate delta method**: for one smooth transformation `g` of a single estimate `theta_hat`,

`SE(g(theta_hat)) ≈ |g'(theta_hat)| * SE(theta_hat)`

Here `g'(theta_hat)` is the **derivative** (the exact slope of the tangent line at `theta_hat`). The absolute value bars `| |` keep the standard error positive even when `g` slopes downward.

=== step === concept
## Computing the Odds Slope in R

For the odds formula `g(p) = p / (1 - p)`, the exact local slope is `g'(p) = 1 / (1 - p)^2`. At `p_hat = 0.80`, the denominator is `0.20^2 = 0.04`, giving a slope of `25`.

Let us check that formula in R beside the average slope across Route 14's `±1 SE` window (the **secant slope** from `0.76` to `0.84`, where `2 * se_p` is the total width `0.84 - 0.76 = 0.08`).

```r
# Compare the window slope against the exact derivative for odds()
p_hat <- 0.80
se_p <- 0.04
odds <- function(p) p / (1 - p)

secant_slope <- (odds(p_hat + se_p) - odds(p_hat - se_p)) / (2 * se_p)
slope_odds <- 1 / (1 - p_hat)^2
se_odds_delta <- abs(slope_odds) * se_p

c(secant = secant_slope, exact_slope = slope_odds, delta_se = se_odds_delta)
#>      secant exact_slope    delta_se 
#>    26.04167    25.00000     1.00000 
```

The average slope across `[0.76, 0.84]` is `26.04`, very close to the exact local slope `25.00`. Multiplying `|25|` by `0.04` gives `delta_se = 1.00`, nearly matching the real half-spread of `1.04`.

=== step === quiz
## Quick Check: Estimate a Calm Route

A calmer crosstown route has `p_hat = 0.50` and `se_p = 0.05`. Using `1 / (1 - p)^2`, the local slope of odds at `0.50` is `4`.

::slider-guess {"gate":true, "min":0, "max":1, "step":0.05, "start":0.5, "answer":0.2, "tol":0.05, "label":"Delta-method SE(odds) at p_hat = 0.50, SE = 0.05", "unit":"", "ok":"Exact match: |4| times 0.05 = 0.20, five times smaller than Route 14's 1.00 even though se_p is actually wider.", "no":"Multiply the local slope (4) by the base standard error (0.05)."}
::hint Use |g'(p_hat)| * SE(p_hat) with g'(0.50) = 4 and SE = 0.05.
::hint Four nickels (4 * 0.05) equals 0.20.

=== step === widget
## Same Error, Different Slope

Suppose four bus routes each track `n = 100` trips, with on-time rates `0.20`, `0.50`, `0.70`, and `0.80`. Notice that `p = 0.20` and `p = 0.80` share the exact same base error `SE(p) = 0.04` (while `p = 0.50` and `p = 0.70` have `SE = 0.050` and `0.046`).

Toggle between `bar` and `point`, then compare the first value (`p = 0.20`) to the last (`p = 0.80`): both share `SE(p) = 0.04`, yet the odds SE jumps sixteen-fold.

::widget chart-plotter {"data":[{"x":"p = 0.20","y":0.0625},{"x":"p = 0.50","y":0.2},{"x":"p = 0.70","y":0.5092},{"x":"p = 0.80","y":1}],"geoms":["bar","point"],"x":"rate","y":"odds_se","code":{"bar":"ggplot(df, aes(factor(rate, levels = c(\"p = 0.20\", \"p = 0.50\", \"p = 0.70\", \"p = 0.80\")), odds_se)) + geom_col() + labs(x = \"On-time rate\", y = \"Delta-method SE(odds)\")","point":"ggplot(df, aes(factor(rate, levels = c(\"p = 0.20\", \"p = 0.50\", \"p = 0.70\", \"p = 0.80\")), odds_se)) + geom_point(size = 3) + labs(x = \"On-time rate\", y = \"Delta-method SE(odds)\")"}}

Even with identical `SE(p) = 0.04`, the odds standard error climbs from `0.0625` at `p = 0.20` (slope `1.56`) to `1.00` at `p = 0.80` (slope `25`), a sixteen-fold jump driven purely by where the estimate sits on the curve.

=== step === concept
## When a Transform Squeezes Error: log()

Not every transformation stretches uncertainty. Suppose late buses on Route 14 wait an average of `w_hat = 8.0` minutes with `se_w = 1.2` minutes. Taking `log()` maps `6.8` to `9.2` minutes onto `1.92` to `2.22`, shrinking the half-spread to about `0.15`.

<img src="www/lesson-diagrams/Standard-Errors-for-Transformed-Estimates/log-squeeze.webp" alt="Emerald city express bus climbing a concave-down charcoal road that flattens out gently on the right, with a wide amber horizontal bracket beneath the bus and a short amber vertical bracket beside the right edge." data-caption="On a flattening curve like log(w), a wide horizontal error bar turns into a much smaller vertical swing." class="lesson-intuition-img">

For the natural log `g(w) = log(w)`, the slope is `1 / w`. At `w_hat = 8.0`, `|1 / 8.0| = 0.125` (below `1`, so it **squeezes** the error). Below, we check the delta method against `rnorm()`, which draws simulated normal values centered at `w_hat` with spread `se_w`.

```r
# Delta-method SE for log(wait time), checked with 5,000 normal draws
w_hat <- 8.0
se_w <- 1.2
slope_log <- 1 / w_hat
se_log_delta <- abs(slope_log) * se_w

set.seed(204)
w_sim <- rnorm(5000, mean = w_hat, sd = se_w)
c(log_wait = log(w_hat), delta_se = se_log_delta, rel_se = se_w / w_hat, sim_sd = sd(log(w_sim)))
#>  log_wait  delta_se    rel_se    sim_sd 
#> 2.0794415 0.1500000 0.1500000 0.1536135 
```

The transformed estimate is `2.079` log-minutes, and its delta-method SE is `0.150`, matching both the relative error `1.2 / 8.0 = 0.15` (15 percent) and the simulated spread `0.154`. Notice `log(w)` works cleanly here because every simulated wait stays well above zero.

=== step === concept
## Squeezing Log-Odds Back to Probabilities

Another common squeezing transform turns log-odds back into a probability. A second bus route reports its reliability score in **log-odds** (`log(p / (1 - p))`): `x_hat = 1.4` with `se_x = 0.35`.

Stepping `0.35` below and above `1.4` maps `1.05` to `0.741` and `1.75` to `0.852` under the **inverse-logit** `g(x) = 1 / (1 + exp(-x))` (built into R as `plogis(x)`), shrinking the half-spread from `0.35` to `0.056`.

Its slope is `p * (1 - p)`, where `p = g(x)`, peaking at `0.5 * 0.5 = 0.25`, so the inverse-logit always squeezes uncertainty.

```r
# Delta-method SE for inverse-logit, checked against plogis() and simulation
x_hat <- 1.4
se_x <- 0.35
inv_logit <- function(x) 1 / (1 + exp(-x))
p2 <- inv_logit(x_hat)
slope_il <- p2 * (1 - p2)
se_p2_delta <- abs(slope_il) * se_x

set.seed(304)
x_sim <- rnorm(5000, mean = x_hat, sd = se_x)
c(prob = p2, plogis_check = plogis(x_hat), slope = slope_il, delta_se = se_p2_delta, sim_sd = sd(inv_logit(x_sim)))
#>         prob plogis_check        slope     delta_se       sim_sd 
#>   0.80218389   0.80218389   0.15868490   0.05553971   0.05550702 
```

Both `inv_logit(1.4)` and `plogis(1.4)` return an on-time probability of `0.802`, giving `slope = 0.1587` (`0.802 * 0.198`). Multiplying `0.1587` by `0.35` produces a delta-method SE of `0.0555`, matching the simulated spread `0.0555` to four decimal places.

=== step === quiz
## Quick Check: Match Transform to Slope

::match {"gate":true, "prompt":"Match each transformation to its local slope g'(x) and effect on standard errors.", "pairs":[["Odds: p / (1 - p)","1 / (1 - p)^2 (stretches sharply near 1)"],["Natural log: log(w)","1 / w (equals relative SE, squeezes when w is above 1)"],["Inverse-logit: 1 / (1 + exp(-x))","p * (1 - p) (always squeezes, at most 0.25)"]],"ok":"All three match cleanly: odds can explode as p nears 1, log(w) turns SE into a relative fraction, and inverse-logit always shrinks SE by at most a quarter.","no":"Check what happens to the size of each slope when the input changes: p near 1 makes 1 - p tiny, log(w) divides by w, and probabilities stay in [0, 1]."}
::hint Odds grows steepest near p = 1 because 1 - p sits in the denominator.
::hint Inverse-logit always maps the real line into [0, 1], so its slope tops out at 0.5 * 0.5 = 0.25.

=== step === concept
## No Calculus Needed: Numerical Slopes

What if Nadia uses a formula whose derivative she does not remember? Remember the secant slope from Slide 5? Shrinking the window half-width from `se_p = 0.04` down to a tiny step `h = 0.00001` (`1e-5` in scientific notation) turns that window slope into a sharp local estimate.

<img src="www/lesson-diagrams/Standard-Errors-for-Transformed-Estimates/central-difference.webp" alt="Emerald city express bus centered on a gently arched charcoal road tilted slightly upward, with two equal tan step brackets below and a straight amber chord linking two flanking dots under the curve." data-caption="Stepping equally left and right aligns a straight chord with the local slope at the center." class="lesson-intuition-img">

That formula is the **central finite difference**: `(g(x + h) - g(x - h)) / (2 * h)`. Stepping equally on both sides balances out mild bending, making it far more accurate than stepping forward only.

Notice we pass bare function names (`log`, not `log()`) into `num_slope()` so R can evaluate `g` at `x + h` and `x - h`. Let us test it on Route 14's on-time rate (`0.80`), average late wait time (`8.0` minutes), and the second route's log-odds (`1.4`).

```r
# Estimate slopes numerically with central finite difference (h = 0.00001)
num_slope <- function(g, x, h = 1e-5) {
  (g(x + h) - g(x - h)) / (2 * h)
}
odds <- function(p) p / (1 - p)
inv_logit <- function(x) 1 / (1 + exp(-x))

c(
  odds = num_slope(odds, 0.80),
  log = num_slope(log, 8.0),
  inv_logit = num_slope(inv_logit, 1.4)
)
#>       odds        log  inv_logit 
#> 25.0000001  0.1250000  0.1586849 
```

The three numerical slopes print `25.0000001`, `0.1250000`, and `0.1586849`, matching our exact formulas (`25`, `1/8 = 0.125`, and `0.802 * (1 - 0.802) = 0.1587`) without a single derivative rule.

=== step === quiz
## Quick Check: The Finite-Difference Recipe

::fill-blank {"gate":true, "prompt":"To estimate a slope without calculus, nudge x by h on both sides and divide g(x + h) - g(x - h) by ___ . Then multiply the ___ value of that slope by SE(theta_hat).","blanks":["2 * h","absolute"],"bank":["2 * h","absolute","h","squared"],"ok":"Exact match: going from x - h to x + h spans a total horizontal width of 2h, and taking the absolute value keeps SE positive.","no":"Check the total distance between x - h and x + h, and remember a standard error can never be negative."}
::hint Subtract (x - h) from (x + h) to find the run.
::hint A downward-sloping function has a negative derivative, so wrap it in | |.

=== step === tryit
## Try It: Delta-Method SE Two Ways

Route 22 has `p_hat = 0.75` on-time trips out of `n = 100`. Complete both blanks below to compute the odds slope analytically (from the derivative of `p / (1 - p)` evaluated at `p_hat`) and numerically (using the central finite difference around `p_hat` with step `h` and `odds()`).

```r
# Compute the odds SE for Route 22 analytically and numerically
p_hat <- 0.75
n <- 100
se_p <- sqrt(p_hat * (1 - p_hat) / n)
odds <- function(p) p / (1 - p)

slope_analytic <- ____
se_analytic <- abs(slope_analytic) * se_p

h <- 1e-5
slope_numeric <- ____
se_numeric <- abs(slope_numeric) * se_p

c(analytic = se_analytic, numeric = se_numeric)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_hat|n|se_p|h|odds|slope_analytic|se_analytic|slope_numeric|se_numeric)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p_hat[ \\t]*(?:<-|=)[ \\t]*0?\\.75(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)n[ \\t]*(?:<-|=)[ \\t]*100|n[ \\t]*(?:<-|=)[ \\t]*100(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)p_hat[ \\t]*(?:<-|=)[ \\t]*0?\\.75)(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_p[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sqrt[ \\t]*[(]\\s*(?:p_hat\\s*\\*\\s*[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]|[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\*\\s*p_hat)\\s*/\\s*n\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*odds[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(]\\s*p\\s*[)]\\s*p[ \\t]*/\\s*[(]\\s*1\\s*-\\s*p\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*slope_analytic[ \\t]*(?:<-|=)[ \\t]*(?:1\\s*/\\s*(?:[(]\\s*(?:[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\^\\s*2|[(]\\s*[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\*\\s*[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*[)])\\s*[)]|(?:[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\^\\s*2|[(]\\s*[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\*\\s*[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*[)]))|[(]\\s*1\\s*-\\s*(?:p_hat|0?\\.75)\\s*[)]\\s*\\^\\s*(?:[(]\\s*-2\\s*[)]|-2))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_analytic[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?abs[ \\t]*[(]\\s*slope_analytic\\s*[)]|slope_analytic)\\s*\\*\\s*se_p|se_p\\s*\\*\\s*(?:(?:base::)?abs[ \\t]*[(]\\s*slope_analytic\\s*[)]|slope_analytic))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*h[ \\t]*(?:<-|=)[ \\t]*(?:1e-5|1e-05|0\\.00001)(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)slope_numeric[ \\t]*(?:<-|=)[ \\t]*[(]\\s*odds[ \\t]*[(]\\s*p_hat\\s*\\+\\s*h\\s*[)]\\s*-\\s*odds[ \\t]*[(]\\s*p_hat\\s*-\\s*h\\s*[)]\\s*[)]\\s*/\\s*[(]\\s*(?:2\\s*\\*\\s*h|h\\s*\\*\\s*2)\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_numeric[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?abs[ \\t]*[(]\\s*slope_numeric\\s*[)]|slope_numeric)\\s*\\*\\s*se_p|se_p\\s*\\*\\s*(?:(?:base::)?abs[ \\t]*[(]\\s*slope_numeric\\s*[)]|slope_numeric))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Both slopes equal 16, giving se_analytic = 0.6928 and se_numeric = 0.6928.", "no":"Evaluate the odds derivative 1 over (1 minus p_hat) squared in slope_analytic, and divide the change in odds across p_hat +- h by (2 times h) in slope_numeric."}
::hint For the odds derivative, divide 1 by the square of the late-trip probability (1 - p_hat).
::hint For the central finite difference, subtract odds at p_hat - h from odds at p_hat + h, wrap the numerator and 2 times h denominator in parentheses, and leave the setup and abs(...) times se_p lines intact.
::solution
```r
# Compute the odds SE for Route 22 analytically and numerically
p_hat <- 0.75
n <- 100
se_p <- sqrt(p_hat * (1 - p_hat) / n)
odds <- function(p) p / (1 - p)

slope_analytic <- 1 / (1 - p_hat)^2
se_analytic <- abs(slope_analytic) * se_p

h <- 1e-5
slope_numeric <- (odds(p_hat + h) - odds(p_hat - h)) / (2 * h)
se_numeric <- abs(slope_numeric) * se_p

c(analytic = se_analytic, numeric = se_numeric)
#>  analytic   numeric 
#> 0.6928203 0.6928203 
```

=== step === concept
## Checking Delta SE Against Bootstrap

Let us return to Route 14 (`80` on-time trips, `20` late trips) and check the delta-method SE against 4,000 bootstrap resamples. `rep(c(1, 0), c(80, 20))` builds the 100 weekday trips, and each loop iteration resamples 100 trips with replacement and computes the odds.

```r
# Compare delta-method SE against 4,000 bootstrap resamples for Route 14
set.seed(104)
p_hat <- 0.80
n <- 100
se_p <- 0.04
odds <- function(p) p / (1 - p)
delta_se <- abs(1 / (1 - p_hat)^2) * se_p
trips <- rep(c(1, 0), c(80, 20))

boot_odds <- numeric(4000)
for (i in 1:4000) boot_odds[i] <- odds(mean(sample(trips, n, replace = TRUE)))
c(delta_se = delta_se, boot_sd = sd(boot_odds))
#> delta_se  boot_sd 
#> 1.000000 1.199387 
```

Multiplying the slope `25` by `0.04` gives `delta_se = 1.00`. The bootstrap SD is `1.20`, close to `1.00` though slightly larger because the upper tail bends steeper than the tangent line.

=== step === concept
## Comparing Three 95 Percent Intervals

A standard error tells you typical spread, but a 95 percent interval also reveals skew. We can build one in three ways: a symmetric **delta interval** (`odds(p_hat) +- 1.96 * delta_se`), or an **endpoint-transform interval** (`odds(p_hat + c(-1.96, 1.96) * se_p)`), passing Route 14's 95 percent proportion bounds straight through `odds()` to preserve asymmetry.

The third option is a **bootstrap interval**, using `quantile()` to pull the middle 95 percent of resampled odds.

Below, `rbind()` stacks all three rows together so we can compare their lower and upper bounds side by side.

```r
# Compare symmetric delta, endpoint-transform, and bootstrap 95% intervals
set.seed(104)
p_hat <- 0.80
n <- 100
se_p <- 0.04
odds <- function(p) p / (1 - p)
delta_se <- abs(1 / (1 - p_hat)^2) * se_p
trips <- rep(c(1, 0), c(80, 20))

boot_odds <- numeric(4000)
for (i in 1:4000) boot_odds[i] <- odds(mean(sample(trips, n, replace = TRUE)))

rbind(
  delta = odds(p_hat) + c(-1.96, 1.96) * delta_se,
  endpoint = odds(p_hat + c(-1.96, 1.96) * se_p),
  bootstrap = quantile(boot_odds, c(0.025, 0.975))
)
#>               2.5%    97.5%
#> delta     2.040000 5.960000
#> endpoint  2.591954 7.223684
#> bootstrap 2.571429 7.333333
```

The symmetric delta interval `[2.04, 5.96]` shifts left of the bootstrap interval `[2.57, 7.33]`, cutting off over a full unit of upper odds. By contrast, transforming Route 14's proportion endpoints produces `[2.59, 7.22]`, tracking the bootstrap bounds closely on both ends.

=== step === quiz
## Quick Check: Order the Workflow

::reorder {"gate":true, "prompt":"Put the four steps of applying and checking the univariate delta method in order.","ok":"Solid workflow: get the base estimate and SE first, find the local slope, scale SE by |slope|, then check curvature across +-2 SE or against resampling.","no":"Start from the base estimate and finish by checking whether the straight-line approximation actually held up."}
- Compute the base estimate theta_hat and its SE(theta_hat)
- Find the local slope g'(theta_hat) analytically or with a central finite difference
- Multiply |g'(theta_hat)| by SE(theta_hat) to get the approximate transformed SE
- Check g across +-1.96 to +-2 SE around theta_hat or compare with bootstrap or simulation
::hint You cannot evaluate the slope g'(theta_hat) before knowing theta_hat.
::hint Verification against curvature or simulation comes last.

=== step === concept
## Failure 1: Strong Curvature Across +-2 SE

Now suppose Nadia monitors a smaller pilot route with just `n = 25` trips (`20` on time, `5` late). `p_hat` is still `0.80`, so `se_p` doubles to `0.08`, and the delta-method SE doubles to `25 * 0.08 = 2.00`.

With a wider window, the odds curve bends dramatically. Below, `is.finite()` filters out bootstrap draws where all 25 resampled trips happened to be on time (`1 / 0 = Inf`), and `sum(!is.finite(...))` counts them.

```r
# Small sample (n = 25): watch delta interval diverge from endpoints and bootstrap
set.seed(404)
p_hat <- 0.80; n <- 25; se_p <- sqrt(p_hat * (1 - p_hat) / n)
odds <- function(p) p / (1 - p)
delta_se <- abs(1 / (1 - p_hat)^2) * se_p
trips <- rep(c(1, 0), c(20, 5))

boot_odds <- numeric(4000)
for (i in 1:4000) boot_odds[i] <- odds(mean(sample(trips, n, replace = TRUE)))
c(se_p = se_p, delta_se = delta_se, finite_boot_sd = sd(boot_odds[is.finite(boot_odds)]), inf_count = sum(!is.finite(boot_odds)))
#>           se_p       delta_se finite_boot_sd      inf_count 
#>       0.080000       2.000000       3.786981      17.000000 

rbind(
  delta = odds(p_hat) + c(-1.96, 1.96) * delta_se,
  endpoint = odds(p_hat + c(-1.96, 1.96) * se_p),
  bootstrap = quantile(boot_odds, c(0.025, 0.975))
)
#>               2.5%    97.5%
#> delta     0.080000  7.92000
#> endpoint  1.802691 22.14815
#> bootstrap 1.777778 24.00000
```

Even ignoring `17` infinite resamples, the bootstrap SD is `3.79`, nearly double `delta_se = 2.00`. Notice that `quantile()` still returns finite 95 percent bounds because only `17` of `4,000` draws hit `Inf`, well outside the `97.5`th percentile.

Worse, the symmetric delta interval `[0.08, 7.92]` completely misses the true upper range: both endpoint transformation (`[1.80, 22.15]`) and bootstrap (`[1.78, 24.00]`) show odds can easily climb past `22`.

=== step === quiz
## Quick Check: Predict a Flat Slope

Curvature is only one failure mode. What if the slope itself goes flat? Suppose Route 14's average schedule miss is exactly `d_hat = 0` minutes (actual minus scheduled), with `SE(d_hat) = 1.5` minutes. Nadia squares the miss, `g(d) = d^2`, to penalize early and late buses equally, giving a derivative of `g'(d) = 2 * d`.

::predict {"correct":1, "gate":true, "code":"d_hat <- 0; se_d <- 1.5; abs(2 * d_hat) * se_d", "ok":"Right! At d_hat = 0, the slope 2 times 0 is zero, so the delta method reports SE = 0, falsely claiming zero uncertainty even though real draws vary by +-1.5 minutes.", "no":"Plug d_hat = 0 straight into |2 times d_hat| times se_d. A flat bottom makes the local tangent line completely horizontal."}
- 0 (the formula predicts zero uncertainty)
- 2.25 (se_d squared)
- 3.00 (2 times se_d)
::hint Evaluate the slope g'(0) = 2 * 0 before multiplying by se_d.
::hint Multiplying anything by 0 gives 0.

=== step === concept
## Failure 2: A Flat Slope Near Zero

A flat slope breaks the delta method even when the estimate is only *near* zero. Suppose Route 14 averages `d_hat = 0.1` minutes late with `se_d = 1.5` minutes, and Nadia evaluates squared miss `g(d) = d^2`.

At `d_hat = 0.1`, the slope is `2 * 0.1 = 0.2`, so the delta method gives `SE = 0.2 * 1.5 = 0.30`. Let us compare that against 5,000 simulated draws squared.

```r
# Near-zero slope: compare delta SE against 5,000 squared normal draws
set.seed(504)
d_hat <- 0.1
se_d <- 1.5
se_delta <- abs(2 * d_hat) * se_d
d_sim <- rnorm(5000, mean = d_hat, sd = se_d)
sq_sim <- d_sim^2

c(est = d_hat^2, delta_se = se_delta, sim_sd = sd(sq_sim))
#>      est delta_se   sim_sd 
#> 0.010000 0.300000 3.099425 

rbind(
  delta = d_hat^2 + c(-1.96, 1.96) * se_delta,
  simulated = quantile(sq_sim, c(0.025, 0.975))
)
#>                   2.5%    97.5%
#> delta     -0.578000000  0.59800
#> simulated  0.002702295 11.12817
```

The simulated standard deviation is `3.10`, over **ten times bigger** than `delta_se = 0.30`. The delta interval `[-0.58, 0.60]` even predicts impossible negative squared minutes while cutting off `11.13` at the top end of the real simulated 95 percent range `[0.003, 11.13]`.

=== step === concept
## Two Ways the Tangent Line Breaks

Put both failures side by side and the geometry explains everything: a straight line pinned at one point cannot follow a curve that bends sharply inside `±2 SE`.

<img src="www/lesson-diagrams/Standard-Errors-for-Transformed-Estimates/curvature-and-flat-slope.svg" alt="Two-panel plot comparing delta-method tangent lines against exact curves: Panel A shows odds for n equal to 25 curving up to 24.0 while the tangent stops at 8.0; Panel B shows d squared near 0.1 curving up to 8.4 and 9.6 while the tangent stays flat near zero." class="lesson-diagram">

- **Strong curvature (Panel A):** across `[0.64, 0.96]`, the tangent stops at `8.0` while the real curve explodes to `24.0`. For a one-way (strictly increasing or decreasing) curve, transform the interval endpoints `[g(lo), g(hi)]` or use bootstrap.
- **Near-zero slope (Panel B):** at `d_hat = 0.1`, the tangent hugs zero while the parabola jumps to `8.4` and `9.6` on both sides across `[-2.9, 3.1]`. Even endpoint transformation misses the bowl's bottom here, so simulate draws or bootstrap directly.

=== step === quiz
## Quick Check: Spot the Poor Fits

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct: odds with small n bends sharply across +-2 SE, and d^2 near 0 has a nearly flat slope. Both log(8.0) and inverse-logit(1.4) curve gently over their error bars.","no":"Check whether g bends sharply or flattens out across the +-2 SE window around each estimate."}
- Route odds p / (1 - p) at p_hat = 0.80 with n = 25 (SE = 0.08)
- Natural log of late wait log(w) at w_hat = 8.0 min (SE = 1.2)
- Squared schedule miss d^2 at d_hat = 0.1 min (SE = 1.5)
- Inverse-logit probability at log-odds x_hat = 1.4 (SE = 0.35)
::hint For the odds example, compute 0.80 + 2 * 0.08 = 0.96 and picture how steep p / (1 - p) gets there.
::hint For d^2 at d_hat = 0.1, notice the window [-2.9, 3.1] passes right through the flat bottom at 0.

=== step === tryit
## Try It: Diagnose a Flat-Slope Transform

A night-express route averages `d_hat = 0.05` minutes off schedule with `se_d = 1.2` minutes. Using `g(d) = d^2` (slope `2 * d`), compute `se_delta` via the delta method and `se_sim` as the standard deviation of the **squared** simulated misses.

```r
# Compare delta-method SE against Monte Carlo simulation for d^2
set.seed(604)
d_hat <- 0.05
se_d <- 1.2

se_delta <- ____

d_sim <- rnorm(5000, mean = d_hat, sd = se_d)
se_sim <- ____

c(delta = se_delta, simulated = se_sim)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(d_hat|se_d|se_delta|d_sim|se_sim)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:base::)?set\\.seed[ \\t]*[(]\\s*604\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*d_hat[ \\t]*(?:<-|=)[ \\t]*0?\\.05(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_d[ \\t]*(?:<-|=)[ \\t]*1\\.20?(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_delta[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?abs[ \\t]*[(]\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*(?:base::)?abs[ \\t]*[(]\\s*d_hat\\s*[)]|[(]\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2)\\s*[)]|(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2))\\s*\\*\\s*se_d|se_d\\s*\\*\\s*(?:(?:base::)?abs[ \\t]*[(]\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2)\\s*[)]|2\\s*\\*\\s*(?:base::)?abs[ \\t]*[(]\\s*d_hat\\s*[)]|[(]\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2)\\s*[)]|(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2))|(?:base::)?abs[ \\t]*[(]\\s*(?:2\\s*\\*\\s*(?:d_hat\\s*\\*\\s*se_d|se_d\\s*\\*\\s*d_hat)|d_hat\\s*\\*\\s*(?:2\\s*\\*\\s*se_d|se_d\\s*\\*\\s*2)|se_d\\s*\\*\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2))\\s*[)]|(?:2\\s*\\*\\s*(?:d_hat\\s*\\*\\s*se_d|se_d\\s*\\*\\s*d_hat)|d_hat\\s*\\*\\s*(?:2\\s*\\*\\s*se_d|se_d\\s*\\*\\s*2)|se_d\\s*\\*\\s*(?:2\\s*\\*\\s*d_hat|d_hat\\s*\\*\\s*2)))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)d_sim[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?rnorm[ \\t]*[(]\\s*5000\\s*,\\s*(?:mean[ \\t]*=[ \\t]*)?d_hat\\s*,\\s*(?:sd[ \\t]*=[ \\t]*)?se_d\\s*[)](?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)se_sim[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?sd[ \\t]*[(]\\s*(?:(?:[(]\\s*d_sim\\s*[)]|d_sim)\\s*\\^\\s*2|d_sim\\s*\\*\\s*d_sim)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?=(?:[ \\t]*;[^#\\n]*?;|[\\s\\S]*?\\n(?:[^#\\n]*?;)?)[ \\t]*se_sim[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?sd[ \\t]*[(]\\s*([A-Za-z.][A-Za-z0-9_.]*)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[ \\t]*;[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*;)?[ \\t]*)\\2[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:[(]\\s*d_sim\\s*[)]|d_sim)\\s*\\^\\s*2|d_sim\\s*\\*\\s*d_sim)\\s*[)]|(?:(?:[(]\\s*d_sim\\s*[)]|d_sim)\\s*\\^\\s*2|d_sim\\s*\\*\\s*d_sim))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*?;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?\\n(?:[^#\\n]*?;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*?;)?[ \\t]*|[\\s\\S]*?\\n(?:[^#\\n]*?;)?[ \\t]*)se_sim[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?sd[ \\t]*[(]\\s*\\2\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Spot on: delta SE is just 0.12 while the true simulated spread is 2.04, a seventeen-fold miss caused by the flat slope near 0.", "no":"Use the absolute value of twice d_hat times se_d for se_delta, and square d_sim inside sd(d_sim^2) for se_sim."}
::hint For g(d) = d^2, the slope is 2 * d_hat.
::hint Square the simulated draws BEFORE calling sd(): write sd(d_sim^2), not sd(d_sim)^2.
::solution
```r
# Compare delta-method SE against Monte Carlo simulation for d^2
set.seed(604)
d_hat <- 0.05
se_d <- 1.2

se_delta <- abs(2 * d_hat) * se_d

d_sim <- rnorm(5000, mean = d_hat, sd = se_d)
se_sim <- sd(d_sim^2)

c(delta = se_delta, simulated = se_sim)
#>     delta simulated 
#>  0.120000  2.035365 
```

=== step === concept
## Choosing the Right Uncertainty Tool

Before trusting any delta-method number, run a two-second sanity check: plug `theta_hat ± 2 * SE` into `g` and compare the lower and upper swings from `g(theta_hat)`.

| Situation | Delta SE reliable? | Better next step |
|---|---|---|
| Mild curve across +-2 SE (e.g., log(8.0), plogis(1.4)) | Yes | Multiply abs(slope) by SE |
| Steep one-way curve (e.g., odds at small n) | Poor for intervals | Transform endpoints `[g(lo), g(hi)]` or bootstrap |
| Flat slope near a bottom or peak (e.g., d^2 near 0) | No | Simulate draws or bootstrap directly |

Unsure of the exact derivative? Verify it numerically with `(g(x + h) - g(x - h)) / (2 * h)` using `h = 1e-5`.

When the lower drop and upper jump move in opposite directions by nearly equal amounts and the local slope is well away from zero, the tangent line is a fast, trustworthy shortcut. When they diverge sharply or flatten out, switch to endpoints or resampling.

=== step === quiz
## Final Check: Asymmetric Intervals

You have a 95 percent interval `[p_lo, p_hi]` for a proportion and apply a smooth, strictly increasing function `g(p)` that bends sharply upward across `[p_lo, p_hi]`. Which interval captures that asymmetry directly?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct! Passing the endpoints through a strictly increasing curve preserves the 95 percent ordering and captures the steeper upper tail without assuming symmetry.", "no":"Only transforming the actual interval endpoints [p_lo, p_hi] lets the upper and lower sides move different distances."}
- Transform the margin of error: `g(1.96 * SE)`
- Transform both endpoints: `[g(p_lo), g(p_hi)]`
- Add a symmetric tangent band: `g(p_hat) +- 1.96 * |g'(p_hat)| * SE`
::hint Remember Slide 2: plugging a standard error straight into g() fails.
::hint A symmetric +- band around g(p_hat) forces both sides to have the same length.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Delta method overview (Wikipedia)](https://en.wikipedia.org/wiki/Delta_method): definition, univariate statement, and limitations when the derivative vanishes.
- [Delta method lecture notes (StatLect)](https://www.statlect.com/asymptotic-theory/delta-method): asymptotic normality and standard errors for transformed estimators.
- [R Logistic distribution docs (stat.ethz.ch)](https://stat.ethz.ch/R-manual/R-release/library/stats/html/Logistic.html): reference for `plogis()` and `qlogis()` in base R `stats`.
- [Finite difference approximations (Wikipedia)](https://en.wikipedia.org/wiki/Finite_difference): central finite difference formula and error order.

=== step === complete
## You Can Transform Uncertainty Safely

You can now propagate standard errors through smooth transformations with `SE(g(theta_hat)) ≈ |g'(theta_hat)| * SE(theta_hat)` in pure base R, using either an exact derivative or a central finite difference.

Before trusting that shortcut, check `g` across `theta_hat ± 2 SE` against simulation or bootstrap so you catch strong curvature and flat slopes early.
