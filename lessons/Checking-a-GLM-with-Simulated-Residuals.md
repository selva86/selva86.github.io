---
title: "Generalized Linear Models Lesson 8: GLM Diagnostics with Simulated Residuals"
slug: "Checking-a-GLM-with-Simulated-Residuals"
curriculum_id: "4.80.8"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "8"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Too-Many-Zeros-and-the-Two-Ways-to-Model-Them"
course_next: ""
lesson_access: "pro"
post_type: "LESSON"
webr: true
mathjax: true
target_minutes: "14"
catalog_blurb: "Diagnose discrete GLMs using uniform simulated residuals in base R."
keywords: "simulated quantile residuals, GLM diagnostics, uniform QQ plot, overdispersion, excess zeros, missing offset, base R"
description: "Learn why raw and Pearson residuals mislead on discrete GLMs, build randomized Uniform(0, 1) simulated quantile residuals from scratch in base R, and catch overdispersion, excess zeros, missing curves, and missing offsets."
---

=== step === cover
## GLM Diagnostics with Simulated Residuals

<img src="www/lesson-scenes/Checking-a-GLM-with-Simulated-Residuals.webp" alt="A solar streetlight beam casting skewed diagonal amber and tan dot stripes into the top half of a square frame, then emerging below the divider as an even emerald grid" class="lesson-scene-img">

Eastbridge runs solar streetlights across its parks and trails. After fitting a Poisson model to nightly fault tickets, maintenance analyst Nadia opens the standard residual plot and freezes. The dots line up in curved diagonal stripes, skew upward above zero, and fan wide open on stormy nights where expected tickets reach 6 instead of 0.6.

She is ready to scrap the model as broken. Yet when she checks counts drawn straight from a healthy Poisson model, the exact same ugly stripes, skew, and widening fan appear on the screen.

If a completely correct count model looks broken on a standard residual plot, how can you tell a healthy GLM from a truly faulty one?

=== step === concept
## Why Standard Residuals Mislead on Counts

Start with one calm night where a correctly specified Poisson model expects `0.6` fault tickets. Because actual tickets can only be whole numbers (`0, 1, 2, 3, ...`), only a handful of raw residuals (`observed - predicted`) can ever occur.

| Observed tickets | Expected count | Raw residual |
|---|---|---|
| 0 | 0.6 | -0.6 |
| 1 | 0.6 | +0.4 |
| 2 | 0.6 | +1.4 |
| 3 | 0.6 | +2.4 |

Notice the built-in asymmetry: a night expecting `0.6` tickets can never dip below `-0.6`, yet rare nights jump far above `+2`.

Compare calm nights (`fitted < 1.5`) with stormy nights (`fitted > 3.5`) from a healthy 180-night Poisson GLM where `runif(n, 0, 10)` draws random storm scores in `0` to `10`. At `storm = 0`, `exp(-0.5)` is about `0.6` tickets; at `storm = 10`, `exp(1.8)` is about `6.0`.

```r
# Compare raw residuals on calm vs stormy nights from a healthy Poisson GLM
set.seed(2026)
n <- 180
storm <- runif(n, 0, 10)
tickets <- rpois(n, lambda = exp(-0.5 + 0.23 * storm))
m_ok <- glm(tickets ~ storm, family = poisson)
raw_ok <- residuals(m_ok, type = "response")
calm <- fitted(m_ok) < 1.5
stormy <- fitted(m_ok) > 3.5
round(c(calm_sd = sd(raw_ok[calm]), stormy_sd = sd(raw_ok[stormy]),
        calm_min = min(raw_ok[calm]), calm_max = max(raw_ok[calm]),
        stormy_min = min(raw_ok[stormy]), stormy_max = max(raw_ok[stormy])), 2)
#>    calm_sd  stormy_sd   calm_min   calm_max stormy_min stormy_max
#>       0.87       1.90      -1.49       2.72      -3.24       6.30
```

Even though the model matches the true generator, raw residual spread more than doubles from `0.87` (calm) to `1.90` (stormy).

For calm nights (`fitted < 1.5`), the lowest residual reaches near `-1.5` (`calm_min = -1.49`), while the range widens from `[-1.49, 2.72]` to `[-3.24, 6.30]`, creating the funnel illusion.

=== step === concept
## Pearson Residuals Fix Spread, Not Shape

In a Poisson model, variance equals the mean (`mu`), so raw spread naturally grows with fitted values. **Pearson residuals** divide each raw residual by `sqrt(mu)`, which steadies the spread across calm and stormy nights.

```r
# Check Pearson residual spread and range on the same healthy Poisson GLM
set.seed(2026)
n <- 180
storm <- runif(n, 0, 10)
tickets <- rpois(n, lambda = exp(-0.5 + 0.23 * storm))
m_ok <- glm(tickets ~ storm, family = poisson)
pear_ok <- residuals(m_ok, type = "pearson")
calm <- fitted(m_ok) < 1.5
stormy <- fitted(m_ok) > 3.5
round(c(calm_sd = sd(pear_ok[calm]), stormy_sd = sd(pear_ok[stormy]),
        calm_min = min(pear_ok[calm]), calm_max = max(pear_ok[calm]),
        stormy_min = min(pear_ok[stormy]), stormy_max = max(pear_ok[stormy])), 2)
#>    calm_sd  stormy_sd   calm_min   calm_max stormy_min stormy_max
#>       0.86       0.92      -1.22       2.40      -1.42       3.27
```

Standard deviations now match nicely (`0.86` vs `0.92`).

Yet Pearson residuals still show curved integer stripes (`(y - mu) / sqrt(mu)` for `y = 0, 1, 2, ...`, which bends each integer stripe into a curve) and remain right-skewed: calm nights stop at `-1.22` below zero but stretch to `+2.40` above zero, and stormy nights stop at `-1.42` while reaching `+3.27`.

=== step === quiz
## Check: Why a Stripe Is Not a Bug

On a calm night where a healthy Poisson GLM predicts `0.5` fault tickets, why do raw residuals never fall below `-0.5`?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Correct. Actual counts cannot drop below 0, so 0 minus 0.5 sets a hard floor at -0.5.", "no":"Look at the smallest possible whole-number ticket count (0) and subtract the predicted mean of 0.5."}
- Observed ticket counts cannot go below 0, so `0 - 0.5` creates a hard floor.
- Pearson scaling clips every negative residual at `-0.5`.
- A floor at `-0.5` means the model is missing a storm predictor.
- Poisson variance drops to zero whenever the predicted mean is under 1.
::hint Subtract the predicted count from the smallest possible observed ticket count.
::hint Negative ticket counts do not exist, while large positive counts can still happen.

=== step === concept
## Turning Counts into a 0-to-1 Rank

To escape skewed, striped count scales, stop subtracting `mu`. Instead, ask a fairer question: *if this fitted model were true, where would tonight's count rank among synthetic nights drawn straight from that model?*

Suppose one night has `M = 10` simulated draws: `0, 0, 1, 1, 1, 2, 2, 2, 3, 4`, and you actually observed `2` tickets.

In R, `mean()` turns `TRUE` into `1` and `FALSE` into `0`, so `mean(sims_10 < y_one)` gives the fraction strictly below `2` (`0.50`). The three draws tied at `2` push `p_high` to `0.80`, creating the `[0.50, 0.80]` tie band.

```r
# Compute the tie-breaking band for one observed count among 10 simulated counts
sims_10 <- c(0, 0, 1, 1, 1, 2, 2, 2, 3, 4)
y_one <- 2
p_low <- mean(sims_10 < y_one)
p_high <- mean(sims_10 <= y_one)
set.seed(42)
u_one <- runif(1, min = p_low, max = p_high)
round(c(p_low = p_low, p_high = p_high, u_one = u_one), 2)
#>  p_low p_high  u_one
#>   0.50   0.80   0.77
```

Here `runif(1, min = p_low, max = p_high)` picks one random spot inside the tie band `[0.50, 0.80]`, returning `0.77`. That single number is a **simulated quantile residual** (also called a randomized quantile residual), mapping every observation onto a common `0` to `1` scale. Next, you will see why picking a random spot inside that band beats a fixed midpoint.

=== step === quiz
## Predict the Tie-Breaking Band

Read the short R snippet below and predict the printed values of `p_low` and `p_high` before running it.

::predict {"correct":2, "gate":true, "code":"sims <- c(0, 0, 0, 1, 1, 2, 2, 3, 4, 5)\nc(mean(sims < 1), mean(sims <= 1))", "ok":"Right. Three of ten draws are strictly below 1 (0.3), and five of ten draws are at or below 1 (0.5).", "no":"Count strictly smaller draws (0s) first, then add the draws equal to 1, and divide each count by 10."}
- `0.2` and `0.5`
- `0.3` and `0.5`
- `0.3` and `0.4`
- `0.5` and `0.7`
::hint Count how many zeros appear in `sims`, then divide by the total length of 10.
::hint Include both zeros and ones for the second number, then divide by 10.

=== step === concept
## Why Randomization Creates a Flat Uniform Scale

With very large `M`, the simulated bands settle onto exact Poisson probabilities, shown here at `mu = 0.6`. Without random tie-breaking, every night with the same count would pile onto a single point (such as `0.549` at `p_high`) instead of spreading smoothly.

<img src="www/lesson-diagrams/Checking-a-GLM-with-Simulated-Residuals/uniform-tie-bands.webp" alt="Two stacked horizontal trays split into three unequal chambers: amber and tan dots piled in narrow vertical stacks on top, and even emerald rows filling the bottom strip." data-caption="Fixed tie-breaks pile counts into spikes with gaps; random draws spread each count across its band to fill 0 to 1 evenly." class="lesson-intuition-img">

| Observed count (`mu = 0.6`) | Probability | Tie-breaking band |
|---|---|---|
| 0 | 0.549 | `[0.000, 0.549]` |
| 1 | 0.329 | `[0.549, 0.878]` |
| 2 | 0.099 | `[0.878, 0.977]` |
| 3 | 0.020 | `[0.977, 0.997]` |

Each count appears in proportion to its exact band width (`54.9%` of nights spread evenly across width `0.549`, `32.9%` across `0.329`, and so on). Picking one random value inside each band fills `[0, 1]` evenly, with no gaps and no discrete spikes.

When the fitted GLM is correctly specified, the resulting simulated quantile residuals follow a flat **Uniform(0, 1)** distribution (mean `0.500`, standard deviation `1 / sqrt(12)` or about `0.289`).

=== step === concept
## Building Simulated Residuals in Base R

Now apply that exact tie-breaking rule to every night in Eastbridge's 180-night healthy model. For each row `i`, `seq_len(n)` steps from `1` to `180`, `numeric(n)` prepares an empty results vector, and `rpois(500, lambda = mu_ok[i])` draws `500` synthetic counts.

```r
# Build simulated quantile residuals for the healthy Poisson GLM (180 nights)
set.seed(2026)
n <- 180
storm <- runif(n, 0, 10)
tickets <- rpois(n, lambda = exp(-0.5 + 0.23 * storm))
mu_ok <- fitted(glm(tickets ~ storm, family = poisson))
set.seed(11)
u_ok <- numeric(n)
for (i in seq_len(n)) {
  sims <- rpois(500, lambda = mu_ok[i])
  u_ok[i] <- runif(1, min = mean(sims < tickets[i]), max = mean(sims <= tickets[i]))
}
round(c(mean = mean(u_ok), sd = sd(u_ok), tails = sum(u_ok < 0.1 | u_ok > 0.9)), 3)
#>   mean     sd  tails
#>  0.508  0.287 34.000
```

Look how closely `u_ok` matches `Uniform(0, 1)`: mean `0.508` (target `0.500`), standard deviation `0.287` (target `0.289`), and `34` of `180` nights in the outer 20% tails below `0.1` or above `0.9` (target `36`). In `sum(u_ok < 0.1 | u_ok > 0.9)`, `|` means "or", and `sum()` counts how many `TRUE` nights land in either outer tail.

<img src="www/lesson-diagrams/Checking-a-GLM-with-Simulated-Residuals/raw-vs-sim-residuals.svg" alt="Two-panel plot of the same 180-night healthy Poisson GLM showing striped, fanning raw residuals on the left and a flat, even cloud of simulated quantile residuals from 0 to 1 on the right" class="lesson-diagram">

The stripes, the hard floor, and the widening fan vanish completely on the right, even though the underlying model did not change.

=== step === quiz
## Order the Simulation Loop

Arrange the four steps required to compute one observation's simulated quantile residual from top to bottom.

::reorder {"gate":true, "prompt":"Drag the steps into the order executed inside the diagnostic loop.", "ok":"Exact order. Fit, simulate from the fitted model, find the tie band, then sample inside that band.", "no":"Think chronologically: you need synthetic draws before ranking, and both bounds before calling runif()."}
- Fit the GLM and read the predicted parameter for observation i.
- Simulate M synthetic outcomes from the fitted distribution at that parameter.
- Compute p_low (share strictly below y_i) and p_high (share at or below y_i).
- Draw one random value uniformly between p_low and p_high.
::hint Step 1 gives you the expected mean or probability for row i before simulating anything.
::hint Randomizing inside the band always happens last, after p_low and p_high are known.

=== step === tryit
## Try It: Compute One Simulated Residual

Finish the code below for a single night with `y_obs <- 3` tickets and predicted mean `mu_hat <- 2.2`. Replace the four `____` blanks using `mean()` for `p_low` and `p_high`, then pass both bounds into `runif()`.

```r
# Compute one randomized quantile residual from 400 simulated Poisson counts
set.seed(77)
y_obs <- 3
mu_hat <- 2.2
sims <- rpois(400, lambda = mu_hat)
p_low <- ____
p_high <- ____
set.seed(88)
u_one <- runif(1, min = ____, max = ____)
round(c(p_low = p_low, p_high = p_high, u_one = u_one), 3)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bif[ \\t]*[(]\\s*(?:FALSE|F|0L?)\\s*[)])(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:round|c)[ \\t]*[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:[^()#]|#[^\\n]*(?:\\n|$))*[)])*[)])*[)])*$)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(y_obs|mu_hat|sims|p_low|p_high|u_one)[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:u_one[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bp_low\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_low[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|u_one[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bp_high\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_high[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|p_low[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bsims\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sims[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|p_high[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bsims\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sims[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|p_low[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\by_obs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_obs[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|p_high[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\by_obs\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_obs[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:p_low|p_high|u_one)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_low[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:sims\\s*<\\s*y_obs|y_obs\\s*>\\s*sims)|(?:sims\\s*<=\\s*y_obs[ \\t]*-[ \\t]*1L?|y_obs[ \\t]*-[ \\t]*1L?\\s*>=\\s*sims))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:sims\\s*<\\s*y_obs|y_obs\\s*>\\s*sims)|(?:sims\\s*<=\\s*y_obs[ \\t]*-[ \\t]*1L?|y_obs[ \\t]*-[ \\t]*1L?\\s*>=\\s*sims))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:400L?|(?:base::)?length[ \\t]*[(][ \\t]*sims[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:(?:sims\\s*<\\s*y_obs|y_obs\\s*>\\s*sims)|(?:sims\\s*<=\\s*y_obs[ \\t]*-[ \\t]*1L?|y_obs[ \\t]*-[ \\t]*1L?\\s*>=\\s*sims))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:sims\\s*<\\s*y_obs|y_obs\\s*>\\s*sims)|(?:sims\\s*<=\\s*y_obs[ \\t]*-[ \\t]*1L?|y_obs[ \\t]*-[ \\t]*1L?\\s*>=\\s*sims))(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:400L?|(?:base::)?length[ \\t]*[(][ \\t]*sims[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_high[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:sims\\s*<=\\s*y_obs|y_obs\\s*>=\\s*sims)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:sims\\s*<=\\s*y_obs|y_obs\\s*>=\\s*sims)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:400L?|(?:base::)?length[ \\t]*[(][ \\t]*sims[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:sims\\s*<=\\s*y_obs|y_obs\\s*>=\\s*sims)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:sims\\s*<=\\s*y_obs|y_obs\\s*>=\\s*sims)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:400L?|(?:base::)?length[ \\t]*[(][ \\t]*sims[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*u_one[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?runif[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:min[ \\t]*=[ \\t]*p_low[ \\t]*,[ \\t]*max[ \\t]*=[ \\t]*p_high|max[ \\t]*=[ \\t]*p_high[ \\t]*,[ \\t]*min[ \\t]*=[ \\t]*p_low|p_low[ \\t]*,[ \\t]*p_high)[ \\t]*[)]))\\s*[)]|(?:(?:(?:stats::)?runif[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?1L?[ \\t]*,[ \\t]*(?:min[ \\t]*=[ \\t]*p_low[ \\t]*,[ \\t]*max[ \\t]*=[ \\t]*p_high|max[ \\t]*=[ \\t]*p_high[ \\t]*,[ \\t]*min[ \\t]*=[ \\t]*p_low|p_low[ \\t]*,[ \\t]*p_high)[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Spot on. You computed the tie band [0.645, 0.828] and sampled one uniform residual (0.720) inside it.","no":"Use strict less-than for p_low, less-than-or-equal for p_high, and pass min = p_low and max = p_high to runif()."}
::hint Compare `sims` against `y_obs` with `mean()` so R returns the share of draws below or at `y_obs`.
::hint Set `min = p_low` and `max = p_high` inside `runif(1, ...)`.
::solution
```r
# Compute one randomized quantile residual from 400 simulated Poisson counts
set.seed(77)
y_obs <- 3
mu_hat <- 2.2
sims <- rpois(400, lambda = mu_hat)
p_low <- mean(sims < y_obs)
p_high <- mean(sims <= y_obs)
set.seed(88)
u_one <- runif(1, min = p_low, max = p_high)
round(c(p_low = p_low, p_high = p_high, u_one = u_one), 3)
#>  p_low p_high  u_one
#>  0.645  0.828  0.720
```

=== step === concept
## The Same Scale Works for Binomial GLMs

What makes simulated quantile residuals universal across GLM families is that only the simulator line changes. Suppose Eastbridge instead tracks nightly lamp outages out of `20` tested poles with a binomial GLM: swap `rpois()` for `rbinom()` and keep the rest of the loop identical.

Below, `plogis()` converts log-odds to probabilities between `0` and `1`, and `seq_along(outages)` steps from `1` to `length(outages)`.

```r
# Simulated quantile residuals work identically for a binomial GLM
set.seed(413)
tested <- rep(20, 120)
rain <- runif(120, 0, 10)
outages <- rbinom(120, size = tested, prob = plogis(-2.2 + 0.35 * rain))
m_bin <- glm(cbind(outages, tested - outages) ~ rain, family = binomial)
p_hat <- fitted(m_bin)
set.seed(108)
u_bin <- numeric(length(outages))
for (i in seq_along(outages)) {
  sims <- rbinom(500, size = tested[i], prob = p_hat[i])
  u_bin[i] <- runif(1, min = mean(sims < outages[i]), max = mean(sims <= outages[i]))
}
round(c(mean = mean(u_bin), sd = sd(u_bin),
        ks_p = ks.test(u_bin, "punif")$p.value), 3)
#>  mean    sd  ks_p
#> 0.484 0.289 0.407
```

Here `ks.test(u_bin, "punif")` runs a Kolmogorov-Smirnov test comparing our residuals to a flat `Uniform(0, 1)` curve (`p = 0.407` shows no departure). The mean (`0.484`) and standard deviation (`0.289`) land right on target too. In everyday practice, `DHARMa::simulateResiduals()` automates this exact simulation loop for many GLM families and runs the matching diagnostic checks.

=== step === quiz
## Match Each Step to Its Base R Call

Match each task inside a simulated residual check to the base R call that performs it.

::match {"gate":true, "prompt":"Pair each modeling step with the matching base R expression.", "pairs":[["Poisson count GLM","rpois(M, lambda = fitted(m)[i])"],["Binomial outages (k of n)","rbinom(M, size = n[i], prob = fitted(m)[i])"],["Random tie-break inside band","runif(1, min = p_low, max = p_high)"]], "ok":"All three match cleanly. Only the simulator changes between Poisson and binomial; the tie-break step stays identical.", "no":"Match Poisson to rpois, binomial trials to rbinom, and the 0-to-1 tie-breaking draw to runif."}
::hint `rpois()` takes a mean `lambda`, whereas `rbinom()` takes both `size` and `prob`.
::hint Randomizing between `p_low` and `p_high` always uses `runif()`.

=== step === concept
## Reading a Uniform QQ Plot

Now that every observation sits on `Uniform(0, 1)`, how do you spot a faulty model? First, compare five observed quantiles of our healthy residuals (`quantile(u_ok, probs)`) against their matching Uniform targets (`probs`).

```r
# Compare healthy simulated residuals to theoretical Uniform(0, 1) quantiles
set.seed(2026)
n <- 180
storm <- runif(n, 0, 10)
tickets <- rpois(n, lambda = exp(-0.5 + 0.23 * storm))
m_ok <- glm(tickets ~ storm, family = poisson)
set.seed(11)
u_ok <- numeric(n)
for (i in seq_along(tickets)) {
  sims <- rpois(500, lambda = fitted(m_ok)[i])
  u_ok[i] <- runif(1, min = mean(sims < tickets[i]), max = mean(sims <= tickets[i]))
}
probs <- c(0.10, 0.25, 0.50, 0.75, 0.90)
round(rbind(observed = quantile(u_ok, probs), uniform = probs), 3)
#>            10%   25%   50%   75%   90%
#> observed 0.098 0.262 0.545 0.745 0.881
#> uniform  0.100 0.250 0.500 0.750 0.900
```

Every observed quantile sits within `0.05` of the theoretical Uniform target (`0.098` vs `0.100`, `0.262` vs `0.250`, `0.545` vs `0.500`, `0.745` vs `0.750`, and `0.881` vs `0.900`).

To inspect all `180` points at once, build a **Uniform QQ plot**: `ppoints(n)` generates `n` evenly spaced probability positions in `(0, 1)` for the x-axis, and plotting `sort(u)` against `ppoints(n)` matches every observed versus Uniform pair along the 45-degree diagonal.

=== step === quiz
## Estimate the Healthy Outer-Tail Share

When a GLM fits properly and its simulated residuals follow `Uniform(0, 1)`, roughly what percent of observations should fall in the extreme outer bands below `0.10` or above `0.90`?

::slider-guess {"gate":true, "min":0, "max":60, "step":1, "start":40, "answer":20, "tol":5, "label":"Expected percent in outer tails (below 0.10 or above 0.90):", "unit":" percent", "ok":"Right on target. A flat Uniform(0, 1) distribution puts 10 percent below 0.10 and 10 percent above 0.90, for 20 percent total.", "no":"Add the width of the lower band (0.00 to 0.10) and the upper band (0.90 to 1.00), then convert to a percent."}
::hint Each outer band has width `0.10`, and a Uniform distribution assigns equal probability to equal widths.
::hint Combine both outer ends: `10 percent + 10 percent`.

=== step === concept
## Fault 1: Overdispersion Draws an S-Curve

Now inspect a park corridor with hidden night-to-night surges (gusts, aging batteries) that swing ticket counts much wider than Poisson allows. Below, `rgamma(n, shape = 1.6, rate = 1.6)` multiplies each night's mean by random surges averaging `1` that inflate variance, and `unname()` drops percentage labels from `quantile()` so the printed names stay clean `q25` and `q75`.

```r
# Simulated quantile residuals for the overdispersed corridor (180 nights)
set.seed(2027)
n <- 180
storm <- runif(n, 0, 10)
y_od <- rpois(n, lambda = exp(0.4 + 0.18 * storm) * rgamma(n, shape = 1.6, rate = 1.6))
mu_od <- fitted(glm(y_od ~ storm, family = poisson))
set.seed(22)
u_od <- numeric(n)
for (i in seq_len(n)) {
  sims <- rpois(500, lambda = mu_od[i])
  u_od[i] <- runif(1, min = mean(sims < y_od[i]), max = mean(sims <= y_od[i]))
}
round(c(sd = sd(u_od), q25 = unname(quantile(u_od, 0.25)),
        q75 = unname(quantile(u_od, 0.75)), tails = sum(u_od < 0.1 | u_od > 0.9)), 2)
#>    sd   q25   q75 tails
#>  0.35  0.11  0.78 71.00
```

All four figures point to overdispersion: `sd = 0.35` rises well above the healthy `Uniform(0, 1)` target of `0.289`, `q25 = 0.11` drops below `0.25`, and `q75 = 0.78` climbs above `0.75`, carving an **S-curve** on the QQ plot. In the outer tails, `71` of `180` nights (`39%`) pile below `0.1` or above `0.9` instead of `36`.

=== step === concept
## Testing Overdispersion by Simulation

Visual tail bulges are a strong clue; next, confirm overdispersion directly with a **simulation-based dispersion check**.

Below, `obs_p` is the **sum of squared Pearson residuals**, which averages near `n = 180` when a Poisson model is true, and `replicate(500, ...)` repeats a synthetic Poisson simulation `500` times using `(y - mu)^2 / mu` (the exact squared Pearson residual formula `((y - mu) / sqrt(mu))^2`).

```r
# Compare observed Pearson sum against 500 simulated Poisson datasets
set.seed(2027)
n <- 180
storm <- runif(n, 0, 10)
y_od <- rpois(n, lambda = exp(0.4 + 0.18 * storm) * rgamma(n, shape = 1.6, rate = 1.6))
m_od <- glm(y_od ~ storm, family = poisson)
obs_p <- sum(residuals(m_od, type = "pearson")^2)
set.seed(22)
sim_p <- replicate(500, sum((rpois(n, fitted(m_od)) - fitted(m_od))^2 / fitted(m_od)))
round(c(obs = obs_p, sim_mean = mean(sim_p), sim_max = max(sim_p), ratio = obs_p / mean(sim_p)), 2)
#>      obs sim_mean  sim_max    ratio
#>   568.24   179.81   248.43     3.16
```

The observed sum of squared Pearson residuals (`568.24`) is **3.16 times** the simulated average (`179.81`). Not a single one of the `500` synthetic datasets reached it (highest simulated sum was `248.43`).

=== step === quiz
## Check: Interpreting a Dispersion Ratio

On a new 180-night Poisson GLM, the observed sum of squared Pearson residuals is `410`. Across `500` synthetic datasets drawn from the fitted model, the simulated sums average `180` and peak at `240` (ratio `2.28`, with zero simulated runs reaching `410`, so `p_disp = 0`). What does this tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. An observed sum of 410 far beyond the simulated peak of 240 (ratio 2.28) shows clear overdispersion relative to Poisson.", "no":"Compare the observed sum (410) against both the simulated mean (180) and the highest simulated run (240)."}
- The model is healthy because `410` is close to twice `180`.
- Ticket counts vary far more than Poisson allows (overdispersion).
- The model has too little spread (underdispersion) and needs a smaller variance.
- Raising the simulation count from `500` to `5,000` will pull the ratio back to `1.0`.
::hint A healthy Poisson GLM produces an observed sum of squared Pearson residuals near the simulated average of `180`, not past the maximum of `240`.
::hint More simulated draws reduce random noise around `180`, but they cannot shrink the observed sum of `410`.

=== step === concept
## Fault 2: Excess Zeros Pile Near Zero

Next, suppose a reporting relay sleeps on `30%` of nights and logs `0` tickets regardless of storms. Fit a plain Poisson GLM and check where zero nights versus nonzero nights land on the `0`-to-`1` scale.

```r
# Simulated quantile residuals for the excess-zero corridor (180 nights)
set.seed(2028)
n <- 180
storm <- runif(n, 0, 10)
y_zi <- ifelse(rbinom(n, 1, 0.30) == 1, 0, rpois(n, exp(0.8 + 0.12 * storm)))
mu_zi <- fitted(glm(y_zi ~ storm, family = poisson))
set.seed(33)
u_zi <- numeric(n)
for (i in seq_len(n)) {
  sims <- rpois(500, lambda = mu_zi[i])
  u_zi[i] <- runif(1, min = mean(sims < y_zi[i]), max = mean(sims <= y_zi[i]))
}
round(c(zero_med = median(u_zi[y_zi == 0]), nonzero_med = median(u_zi[y_zi > 0]),
        max_tickets = max(y_zi)), 2)
#>    zero_med nonzero_med max_tickets
#>        0.02        0.78       13.00
```

Zero nights collapse right near `0` (`zero_med = 0.02`), pulling the fitted Poisson mean downward so nonzero nights jump high (`nonzero_med = 0.78`), while the highest count stays modest (`max_tickets = 13`).

=== step === concept
## Testing Excess Zeros by Simulation

Now run a **simulation-based zero-count check** comparing observed zeros against `500` synthetic Poisson datasets. Inside `replicate()`, `sum(... == 0)` counts how many `TRUE` zeros appear in each simulated dataset.

```r
# Compare observed zero nights against 500 simulated Poisson datasets
set.seed(2028)
n <- 180
storm <- runif(n, 0, 10)
y_zi <- ifelse(rbinom(n, 1, 0.30) == 1, 0, rpois(n, exp(0.8 + 0.12 * storm)))
mu_zi <- fitted(glm(y_zi ~ storm, family = poisson))
set.seed(33)
sim_z <- replicate(500, sum(rpois(n, lambda = mu_zi) == 0))
round(c(obs_zeros = sum(y_zi == 0), sim_mean = mean(sim_z), sim_max = max(sim_z)), 2)
#> obs_zeros  sim_mean   sim_max
#>     60.00     12.71     23.00
```

We observed **60 zeros**, while `500` simulated Poisson datasets averaged `12.71` zeros and peaked at `23`.

If you run that same zero check on the overdispersed corridor from earlier, it shows `26` observed zeros vs `12.2` simulated, though its ticket counts climb up to `28` instead of stopping at `13`.

Because excess zeros push `zero_med` down to `0.02` and `nonzero_med` up to `0.78`, they also bulge both tails into an S-curve and fail a dispersion check, so always pair the zero-count check with the dispersion check and upper tail!

=== step === quiz
## Check: Separating Overdispersion from Excess Zeros

A Poisson GLM shows an S-curve on a Uniform QQ plot and fails a dispersion check. Which statements below are true? Select all that apply.

::multi-select {"correct":[1,2], "gate":true, "ok":"Correct. Both faults bulge the tails, so pairing the dispersion check with a simulation-based zero-count check reveals which mechanism drives the failure.", "no":"Remember that excess zeros also pull the fitted mean down and inflate dispersion, so you need targeted simulation checks to tell the two apart."}
- You should run a simulation-based zero-count check to test whether excess zeros explain the tail bulge.
- Comparing observed Pearson sum against simulated Pearson sums from the fitted model directly checks dispersion.
- An S-curve on the QQ plot proves no extra zeros exist.
- Raw residuals would have stayed completely flat if the Poisson model were right.
::hint Extra zeros drag the fitted Poisson mean down, pushing nonzero observations upward toward `1`.
::hint Recall Slide 2: even a 100% healthy Poisson model fans and stripes on raw residuals.

=== step === widget
## Compare the Residual Distributions Live

The widget below loads `40` sampled nights (simulated residuals) from each Eastbridge model: `Healthy`, `Overdisp`, and `Zero-infl`.

Toggle from `point` to `boxplot` to compare quartiles: the box widens from Healthy (`0.23` to `0.72`) to Overdisp (`0.13` to `0.79`) and pulls its lower edge (25th percentile) near zero for Zero-infl (`0.06` to `0.85`).

::widget chart-plotter {"data":[{"x":"Healthy","y":0.01},{"x":"Healthy","y":0.24},{"x":"Healthy","y":0.48},{"x":"Healthy","y":0.17},{"x":"Healthy","y":0.65},{"x":"Healthy","y":0.83},{"x":"Healthy","y":0.72},{"x":"Healthy","y":0.09},{"x":"Healthy","y":0.01},{"x":"Healthy","y":0.66},{"x":"Healthy","y":0.65},{"x":"Healthy","y":0.47},{"x":"Healthy","y":0.73},{"x":"Healthy","y":0.95},{"x":"Healthy","y":0.75},{"x":"Healthy","y":0.16},{"x":"Healthy","y":0.67},{"x":"Healthy","y":0.9},{"x":"Healthy","y":0.32},{"x":"Healthy","y":0.44},{"x":"Healthy","y":0.31},{"x":"Healthy","y":0.92},{"x":"Healthy","y":0.68},{"x":"Healthy","y":0.06},{"x":"Healthy","y":0.09},{"x":"Healthy","y":0.6},{"x":"Healthy","y":0.43},{"x":"Healthy","y":0.81},{"x":"Healthy","y":0.79},{"x":"Healthy","y":0.62},{"x":"Healthy","y":0.72},{"x":"Healthy","y":0.19},{"x":"Healthy","y":0.54},{"x":"Healthy","y":0.54},{"x":"Healthy","y":0.15},{"x":"Healthy","y":0.53},{"x":"Healthy","y":0.17},{"x":"Healthy","y":0.66},{"x":"Healthy","y":0.39},{"x":"Healthy","y":0.79},{"x":"Overdisp","y":0.25},{"x":"Overdisp","y":0.77},{"x":"Overdisp","y":1.0},{"x":"Overdisp","y":0.13},{"x":"Overdisp","y":0.21},{"x":"Overdisp","y":0.61},{"x":"Overdisp","y":0.09},{"x":"Overdisp","y":0.13},{"x":"Overdisp","y":1.0},{"x":"Overdisp","y":0.69},{"x":"Overdisp","y":0.1},{"x":"Overdisp","y":0.57},{"x":"Overdisp","y":0.93},{"x":"Overdisp","y":0.34},{"x":"Overdisp","y":1.0},{"x":"Overdisp","y":0.0},{"x":"Overdisp","y":0.78},{"x":"Overdisp","y":0.42},{"x":"Overdisp","y":0.25},{"x":"Overdisp","y":0.06},{"x":"Overdisp","y":0.42},{"x":"Overdisp","y":0.0},{"x":"Overdisp","y":0.04},{"x":"Overdisp","y":0.34},{"x":"Overdisp","y":0.8},{"x":"Overdisp","y":0.25},{"x":"Overdisp","y":0.43},{"x":"Overdisp","y":0.28},{"x":"Overdisp","y":0.3},{"x":"Overdisp","y":0.01},{"x":"Overdisp","y":0.89},{"x":"Overdisp","y":0.83},{"x":"Overdisp","y":0.9},{"x":"Overdisp","y":1.0},{"x":"Overdisp","y":0.53},{"x":"Overdisp","y":0.29},{"x":"Overdisp","y":0.22},{"x":"Overdisp","y":0.95},{"x":"Overdisp","y":0.01},{"x":"Overdisp","y":0.11},{"x":"Zero-infl","y":0.35},{"x":"Zero-infl","y":0.54},{"x":"Zero-infl","y":0.87},{"x":"Zero-infl","y":0.7},{"x":"Zero-infl","y":0.03},{"x":"Zero-infl","y":0.0},{"x":"Zero-infl","y":0.04},{"x":"Zero-infl","y":0.47},{"x":"Zero-infl","y":0.99},{"x":"Zero-infl","y":0.01},{"x":"Zero-infl","y":0.99},{"x":"Zero-infl","y":0.08},{"x":"Zero-infl","y":0.25},{"x":"Zero-infl","y":0.4},{"x":"Zero-infl","y":0.01},{"x":"Zero-infl","y":0.84},{"x":"Zero-infl","y":0.7},{"x":"Zero-infl","y":0.41},{"x":"Zero-infl","y":0.63},{"x":"Zero-infl","y":0.06},{"x":"Zero-infl","y":0.85},{"x":"Zero-infl","y":0.08},{"x":"Zero-infl","y":0.89},{"x":"Zero-infl","y":0.03},{"x":"Zero-infl","y":1.0},{"x":"Zero-infl","y":0.01},{"x":"Zero-infl","y":0.98},{"x":"Zero-infl","y":0.65},{"x":"Zero-infl","y":0.85},{"x":"Zero-infl","y":0.14},{"x":"Zero-infl","y":0.05},{"x":"Zero-infl","y":0.96},{"x":"Zero-infl","y":0.02},{"x":"Zero-infl","y":0.43},{"x":"Zero-infl","y":0.52},{"x":"Zero-infl","y":0.91},{"x":"Zero-infl","y":0.75},{"x":"Zero-infl","y":0.65},{"x":"Zero-infl","y":0.96},{"x":"Zero-infl","y":0.01}],"geoms":["point","boxplot"],"x":"model","y":"sim_resid","code":{"point":"ggplot(df, aes(model, sim_resid)) + geom_jitter(width = 0.14, color = \"#1f7a55\", alpha = 0.75)","boxplot":"ggplot(df, aes(model, sim_resid)) + geom_boxplot(fill = \"#e7f3ec\", color = \"#1f7a55\")"}}

=== step === quiz
## Fill In the Diagnostic Clue

Complete the sentence summarizing what a healthy versus overdispersed model looks like on simulated residuals.

::fill-blank {"gate":true, "prompt":"On a Uniform QQ plot, overdispersion creates an ___ shape, while a healthy model places roughly ___ percent of residuals below 0.1 or above 0.9.", "blanks":["S-curve","20"], "bank":["S-curve","20","flat line","50"], "ok":"Nice work. Overdispersion pushes observations into both extremes (S-curve), well above the healthy 20 percent outer-tail share.", "no":"Think about the QQ shape when both tails bulge, and add the lower 10 percent and upper 10 percent together."}
::hint Below the diagonal on the left and above the diagonal on the right traces the letter S.
::hint A Uniform(0, 1) distribution puts 10 percent in each outer tenth.

=== step === concept
## Fault 3A: Missing Curvature Against a Predictor

Some faults hide inside a single predictor rather than the distribution family. Both freezing cold (`0` C) and scorching heat (`36` C) drain Eastbridge's solar batteries, while mild `18` C nights stay calm.

Start with a straight-line Poisson model, using `cut()` to split temperature into four bands (`include.lowest = TRUE` puts `0` inside `[0,9]`) and `tapply()` to average the residuals in each band.

```r
# Check mean simulated residual by temperature band for a straight-line GLM
set.seed(2029)
n <- 180
temp <- runif(n, 0, 36)
y_nl <- rpois(n, lambda = exp(0.2 + 0.007 * (temp - 18)^2))
mu_lin <- fitted(glm(y_nl ~ temp, family = poisson))
set.seed(44)
u_lin <- numeric(n)
for (i in seq_len(n)) {
  s <- rpois(500, lambda = mu_lin[i])
  u_lin[i] <- runif(1, min = mean(s < y_nl[i]), max = mean(s <= y_nl[i]))
}
round(tapply(u_lin, cut(temp, c(0, 9, 18, 27, 36), include.lowest = TRUE), mean), 3)
#>   [0,9]  (9,18] (18,27] (27,36]
#>   0.702   0.185   0.283   0.686
```

The straight-line fit leaves a dramatic **U-shape**: cold (`0.702`) and hot (`0.686`) nights average well above `0.50`, while mild nights sink to `0.185` and `0.283`.

=== step === concept
## Fixing Missing Curvature With a Quadratic Term

Now refit the same data with a quadratic curve using `poly(temp, 2, raw = TRUE)`, which adds both `temp` and `temp^2`, and recheck those exact four temperature bands.

```r
# Refit with a quadratic temperature term and recheck the same four bands
set.seed(2029)
n <- 180
temp <- runif(n, 0, 36)
y_nl <- rpois(n, lambda = exp(0.2 + 0.007 * (temp - 18)^2))
mu_quad <- fitted(glm(y_nl ~ poly(temp, 2, raw = TRUE), family = poisson))
set.seed(44)
u_quad <- numeric(n)
for (i in seq_len(n)) {
  s <- rpois(500, lambda = mu_quad[i])
  u_quad[i] <- runif(1, min = mean(s < y_nl[i]), max = mean(s <= y_nl[i]))
}
round(tapply(u_quad, cut(temp, c(0, 9, 18, 27, 36), include.lowest = TRUE), mean), 3)
#>   [0,9]  (9,18] (18,27] (27,36]
#>   0.491   0.418   0.575   0.504
```

Adding the quadratic term flattens every band right back near `0.50` (`0.491, 0.418, 0.575, 0.504`).

=== step === quiz
## Check: Reading a Predictor U-Shape

You group simulated residuals from a straight-line Poisson GLM across four humidity quarters and see mean residuals of `0.72`, `0.22`, `0.24`, and `0.70`. Which fix fits this pattern best?

::quiz {"correct":3, "gate":true, "retry":true, "ok":"Correct. High residuals at both ends and low residuals in the middle signal missing curvature in that predictor, so add a quadratic or spline term.", "no":"Look at where the mean residuals sit relative to 0.50 across the four humidity quarters: high, low, low, high."}
- Remove the humidity predictor entirely so all bands merge.
- Switch straight to a zero-inflated model with no curve term.
- Add a nonlinear humidity term, such as a quadratic or spline.
- Run the simulation loop with a second random seed until the U-shape disappears.
::hint A straight-line fit cannot bend upward at both low and high humidity, leaving a U-shape in the residuals.
::hint Switching the count family or changing the random seed will not fix a curved predictor relationship.

=== step === concept
## Fault 3B: Missing Offset Creates a Size Trend

Exposure differences can masquerade as plain overdispersion until you plot simulated residuals against district size. Here Eastbridge zones hold `10`, `20`, or `40` solar poles, yet the first model leaves out `offset(log(poles))`.

<img src="www/lesson-diagrams/Checking-a-GLM-with-Simulated-Residuals/missing-offset-poles.webp" alt="Three groups of one, two, and four solar streetlights beneath one level dashed emerald line, with amber dots rising from below to far above the line." data-caption="Without an offset, one flat baseline under-predicts large districts and over-predicts small ones, creating a rising trend in the residuals." class="lesson-intuition-img">

For a quick analytic dispersion ratio, the last line divides the squared Pearson sum by `df.residual(m_no)` (`178 = n - 2`, residual degrees of freedom). That denominator stands in for the simulated healthy average near `180`, so this ratio also lands near `1` when the model fits.

```r
# Group simulated residuals by district pole count when offset is omitted
set.seed(2030)
n <- 180
storm <- runif(n, 0, 10)
poles <- sample(c(10, 20, 40), n, replace = TRUE)
y_off <- rpois(n, lambda = poles * exp(-3.2 + 0.18 * storm))
m_no <- glm(y_off ~ storm, family = poisson)
set.seed(55)
u_no <- numeric(n)
for (i in seq_len(n)) {
  s <- rpois(500, lambda = fitted(m_no)[i])
  u_no[i] <- runif(1, min = mean(s < y_off[i]), max = mean(s <= y_off[i]))
}
round(c(tapply(u_no, poles, mean), cor_poles = cor(u_no, poles)), 3)
#>        10        20        40 cor_poles
#>     0.278     0.398     0.781     0.621
round(c(disp_ratio = sum(residuals(m_no, type = "pearson")^2) / df.residual(m_no)), 2)
#> disp_ratio
#>       1.85
```

Without the offset, average residuals climb sharply from `0.278` (10 poles) to `0.781` (40 poles), driving a correlation of `0.621` with `poles` and inflating the dispersion ratio to `1.85`.

=== step === concept
## Fixing a Missing Offset With offset(log(poles))

Now add `offset(log(poles))` so the model scales expected tickets proportionally with district size, then recheck the group averages, `cor_poles`, and the dispersion ratio.

```r
# Add offset(log(poles)) and confirm residuals flatten across district sizes
set.seed(2030)
n <- 180
storm <- runif(n, 0, 10)
poles <- sample(c(10, 20, 40), n, replace = TRUE)
y_off <- rpois(n, lambda = poles * exp(-3.2 + 0.18 * storm))
m_off <- glm(y_off ~ storm + offset(log(poles)), family = poisson)
set.seed(55)
u_off <- numeric(n)
for (i in seq_len(n)) {
  s <- rpois(500, lambda = fitted(m_off)[i])
  u_off[i] <- runif(1, min = mean(s < y_off[i]), max = mean(s <= y_off[i]))
}
round(c(tapply(u_off, poles, mean), cor_poles = cor(u_off, poles)), 3)
#>        10        20        40 cor_poles
#>     0.493     0.447     0.518     0.047
round(c(disp_ratio = sum(residuals(m_off, type = "pearson")^2) / df.residual(m_off)), 2)
#> disp_ratio
#>       1.09
```

Adding `offset(log(poles))` snaps all three averages flat near `0.50` (`0.493, 0.447, 0.518`), drops correlation to `0.047`, and restores the dispersion ratio to `1.09`.

=== step === quiz
## Check: Spot the Hidden Offset Fault

A transit agency models weekly escalator faults across stations with `4`, `8`, or `16` escalators using a Poisson GLM without an offset. Mean simulated residuals are `0.21` (4 escalators), `0.50` (8 escalators), and `0.78` (16 escalators). What is the best first fix?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exactly right. Residuals climbing steadily with station size point directly to a missing exposure offset.", "no":"Look at which variable tracks the residual jump from 0.21 to 0.78: station size (number of escalators)."}
- Add `offset(log(escalators))` to the Poisson GLM.
- Drop every 16-escalator station as an outlier.
- Switch straight to a zero-inflated model.
- Raise `M` from `500` to `5,000` simulated draws.
::hint A four-fold jump in escalators naturally brings roughly four times as many expected faults.
::hint Adding more simulated draws only reduces random simulation jitter; it cannot fix a missing model term.

=== step === concept
## All Four Diagnostic Signatures Side by Side

Here are all four exact patterns from Eastbridge's data side by side, so you can recognize each failure at a glance.

<img src="www/lesson-diagrams/Checking-a-GLM-with-Simulated-Residuals/fault-signatures.svg" alt="Four-panel diagnostic chart showing A healthy QQ hugging the diagonal, B overdispersed S-curve QQ, C excess-zero histogram with tall bar near 0 and tail bump near 1, and D missing-curve U-shape plotted against temperature" class="lesson-diagram">

| Diagnostic plot and shape | What it signals |
|---|---|
| QQ plot: straight 45-degree diagonal (A) | Healthy fit on the chosen family |
| QQ plot: S-curve, below the diagonal on the left and above it on the right (B) | Too many extremes in both tails (often overdispersion) |
| Histogram: heavy spike near `0`, plus bump near `1` (C) | Excess zeros dragging the mean down (verify with a zero-count check) |
| Predictor plot: U-shape (D) or rising trend vs exposure | Missing nonlinear curve or missing offset |

Healthy residuals hug the diagonal (A), while overdispersion pulls the QQ plot into an S-curve (B) calling for a Negative Binomial or quasi-Poisson model.

Excess zeros spike in the lowest bin (C), pointing toward a zero-inflated or hurdle model once verified with a zero-count check. A U-shape against a predictor (D) calls for a nonlinear term such as a quadratic or spline, and a missing offset (Fault 3B) creates a rising trend against exposure just as Panel D draws a U-shape against temperature.

=== step === tryit
## Try It: Run a Simulation-Based Zero Check

A new corridor logged `100` nights of fault counts in `y_new`. Complete the two `____` blanks to count observed zeros in `obs_zeros` and compute `p_zero`, the share of `200` simulated Poisson datasets that produce at least as many zeros as we observed.

```r
# Compare observed zeros to 200 simulated Poisson datasets
n <- 100
set.seed(505)
y_new <- ifelse(rbinom(n, 1, 0.25) == 1, 0, rpois(n, lambda = 3.2))
mu_fit <- rep(mean(y_new), n) # intercept-only Poisson mean
obs_zeros <- ____
set.seed(506)
sim_zeros <- replicate(200, sum(rpois(n, lambda = mu_fit) == 0))
p_zero <- ____
c(obs = obs_zeros, sim_mean = mean(sim_zeros), p_zero = p_zero)
```

::check {"regex":"^(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\bif[ \\t]*[(]\\s*(?:FALSE|F|0L?)\\s*[)])(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:round|c)[ \\t]*[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:(?:[^()#]|#[^\\n]*(?:\\n|$))|[(](?:[^()#]|#[^\\n]*(?:\\n|$))*[)])*[)])*[)])*$)(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(n|y_new|mu_fit|obs_zeros|sim_zeros|p_zero)[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)]))))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p_zero[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bobs_zeros\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*obs_zeros[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|p_zero[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bsim_zeros\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*sim_zeros[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|obs_zeros[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\by_new\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*y_new[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|sim_zeros[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bmu_fit\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*mu_fit[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))|sim_zeros[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))[^\\n#;]*\\bn\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*n[ \\t]*(?:<-|=(?!=)(?![ \\t]*(?:obs_zeros|sim_zeros|p_zero)\\b[ \\t]*(?:[,)]|(?:#[^\\n]*)?\\n[ \\t]*[)])))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*obs_zeros[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:y_new\\s*(?:==\\s*0L?|<\\s*1L?|<=\\s*0L?)|(?:0L?\\s*==|1L?\\s*>|0L?\\s*>=)\\s*y_new)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:y_new\\s*(?:==\\s*0L?|<\\s*1L?|<=\\s*0L?)|(?:0L?\\s*==|1L?\\s*>|0L?\\s*>=)\\s*y_new)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*sim_zeros[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?200L?[ \\t]*,[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:stats::)?rpois[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?mu_fit[ \\t]*[)]\\s*(?:==\\s*0L?|<\\s*1L?|<=\\s*0L?)|(?:0L?\\s*==|1L?\\s*>|0L?\\s*>=)\\s*(?:stats::)?rpois[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?mu_fit[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?replicate[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?200L?[ \\t]*,[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:stats::)?rpois[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?mu_fit[ \\t]*[)]\\s*(?:==\\s*0L?|<\\s*1L?|<=\\s*0L?)|(?:0L?\\s*==|1L?\\s*>|0L?\\s*>=)\\s*(?:stats::)?rpois[ \\t]*[(][ \\t]*(?:n[ \\t]*=[ \\t]*)?n[ \\t]*,[ \\t]*(?:lambda[ \\t]*=[ \\t]*)?mu_fit[ \\t]*[)])(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*[)])))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_zero[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:201L?|[(][ \\t]*(?:(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)])[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)]))[ \\t]*[)])))\\s*[)]|(?:(?:(?:base::)?mean[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)]|(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*/[ \\t]*(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)][ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:sim_zeros\\s*>=\\s*obs_zeros|obs_zeros\\s*<=\\s*sim_zeros)(?:[ \\t]*,[ \\t]*na\\.rm[ \\t]*=[ \\t]*(?:TRUE|T))?[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:201L?|[(][ \\t]*(?:(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)])[ \\t]*\\+[ \\t]*1L?|1L?[ \\t]*\\+[ \\t]*(?:200L?|(?:base::)?length[ \\t]*[(][ \\t]*sim_zeros[ \\t]*[)]))[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Well done. You observed 30 zeros against an average of 9.395 simulated zeros (p_zero = 0), catching clear excess zeros.","no":"Use sum(y_new == 0) to count observed zeros, and use mean() to check how often sim_zeros reaches or beats obs_zeros."}
::hint Count zeros with `sum()`, not `mean()`, so `obs_zeros` matches the scale of `sim_zeros`.
::hint Use the greater-than-or-equal operator inside `mean()` to find the share of simulated runs reaching or beating `obs_zeros`.
::solution
```r
# Compare observed zeros to 200 simulated Poisson datasets
n <- 100
set.seed(505)
y_new <- ifelse(rbinom(n, 1, 0.25) == 1, 0, rpois(n, lambda = 3.2))
mu_fit <- rep(mean(y_new), n) # intercept-only Poisson mean
obs_zeros <- sum(y_new == 0)
set.seed(506)
sim_zeros <- replicate(200, sum(rpois(n, lambda = mu_fit) == 0))
p_zero <- mean(sim_zeros >= obs_zeros)
c(obs = obs_zeros, sim_mean = mean(sim_zeros), p_zero = p_zero)
#>      obs sim_mean   p_zero
#>   30.000    9.395    0.000
```

=== step === concept
## Your Four-Check GLM Diagnostic Workflow

Whenever you fit a discrete GLM, run these four simulated checks in order rather than trusting raw residuals.

| Check | What you compare in base R | Fault it catches |
|---|---|---|
| 1. Uniformity | `quantile(u, probs)` and outer tails below `0.1` or above `0.9` | Overall mismatch with the model family |
| 2. Dispersion | Observed Pearson sum vs `replicate()` simulated sums | Overdispersion or underdispersion (less spread than Poisson allows) |
| 3. Zero count | `sum(y == 0)` vs `replicate()` simulated zero counts | Excess zeros versus broad spread |
| 4. Predictor scan | Group or plot `u` against every predictor and exposure variable | Missing curve or missing `offset(log(...))` |

Use at least `M = 250` to `500` draws per observation and confirm borderline findings with a second random seed so random tie-breaking noise never drives a modeling decision.

=== step === concept
## References

::prose-only the sources are text, not a visual

1. Dunn, P. K., & Smyth, G. K. (1996). Randomized quantile residuals. *Journal of Computational and Graphical Statistics*, 5(3), 236-244. [JSTOR](https://www.jstor.org/stable/1390802)
2. R Core Team. `stats::glm` documentation. [R Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html)
3. R Core Team. `stats::residuals.glm` documentation. [R Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/residuals.glm.html)
4. R Core Team. `stats::rpois` documentation. [R Manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Poisson.html)

=== step === complete
## Lesson Complete

You saw why raw residuals stay striped, skewed, and fanning, and why Pearson residuals fix the fan but stay striped and skewed, on discrete GLMs even when the fitted model is completely right. You built randomized simulated quantile residuals from scratch in base R, turning both Poisson and binomial observations onto one universal `Uniform(0, 1)` scale.

You then used Uniform QQ patterns, dispersion and zero-count simulations, and predictor scans to catch overdispersion, excess zeros, missing curvature, and missing offsets.
