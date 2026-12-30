---
title: "Causal Inference from Data Lesson 8: Mediation and Sensitivity Analysis"
description: "Split a total treatment effect into direct and indirect pathways with a base-R bootstrap interval, then measure hidden-confounder tipping points."
catalog_blurb: "Split direct and indirect effects, then measure hidden-confounder tipping points."
post_type: "LESSON"
curriculum_id: "4.130.8"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-causal"
course_title: "Causal Inference from Data"
course_lesson: "8"
course_total: "8"
course_landing: "Causal-Inference-from-Data-Course.html"
course_prev: "Regression-Discontinuity-and-Synthetic-Control"
course_next: ""
target_minutes: "13"
---

=== step === cover
## Mediation and Sensitivity Analysis
<img src="www/lesson-scenes/Mediation-and-How-Wrong-You-Can-Afford-to-Be.webp" alt="A forked running track splits from a starting line into a level emerald direct lane and a dipping tan detour lane through an amber cone pulled downward by a hanging charcoal weight before rejoining at a flat stopwatch dial." class="lesson-scene-img">

You coach 300 novice 5K runners in a 6-week trial. Half are randomly assigned to paced Saturday group runs, while half train solo. At the finish line, group runners shaved about 51 seconds more off their 5K time on average.

Before funding more live coaches, you notice group runners also logged extra weekly miles. If extra mileage drove the whole win, a low-cost reminder app could replace Saturday coaches. If live pacing itself did the work, you need coaches on the track.

There is one catch: you never measured each runner's natural energy or recovery, which could raise both weekly miles and 5K speed at once.

How do you split a total effect into its direct and indirect parts, and measure how much unseen influence it takes to erase the claim?

=== step === concept
## Start With One Tiny Split
::prose-only a short four-number example before any diagram or model

Picture one runner who switches from solo training to the paced Saturday group. Suppose that switch adds **3 extra miles** per week, and each extra mile shaves **6 seconds** off a 5K time. Meanwhile, live pacing itself shaves **32 seconds** directly.

Multiply the detour through weekly miles first: 3 times 6 equals **18 seconds**. Add the direct shortcut of 32 seconds, and the runner improves by **50 seconds** overall.

Those three pieces have standard names. The **total effect** (`c` = 50) splits into the **direct effect** (`c'` = 32) and the **indirect effect** (`a * b` = 18), where `a = 3` tracks how treatment moves the middle variable and `b = 6` tracks how that middle variable moves the outcome.

=== step === concept
## Two Roads From Group Runs to 5K Speed
<img src="www/lesson-diagrams/Mediation-and-How-Wrong-You-Can-Afford-to-Be/mediation-dag.svg" alt="Causal diagram showing randomized group runs X pointing directly to 5K gain Y with direct effect c prime equals 32 seconds, and indirectly through weekly miles M with a equals 3 miles and b equals 6 seconds per mile (a times b equals 18 seconds, total c equals 50 seconds), while an unmeasured dashed node U for energy points into both M and Y." class="lesson-diagram">

The middle variable, weekly miles (`M`), is called a **mediator** because it carries part of the treatment's push from group runs (`X`) to 5K improvement (`Y`). In a linear model, the two roads add up exactly: `c = c' + a * b`.

Look at the labels on the arrows: `a = 3` extra miles, `b = 6` seconds per mile, and direct effect `c' = 32` seconds match our four-number example before we estimate those arrows from data.

Notice the dashed box `U` at the top right for unmeasured energy. Even when `X` is randomly assigned, `M` is not, so we will return shortly to how `U` threatens the `M -> Y` arrow.

=== step === quiz
## Quick Check: Indirect vs Direct
::fill-blank {"gate":true, "prompt":"In mediation, the treatment shifts the ___ by slope a, and that middle variable shifts the outcome by slope b, giving an ___ effect of a times b.", "blanks":["mediator","indirect"], "bank":["mediator","indirect","direct","confounder"], "ok":"Right. The mediator sits on the path between treatment and outcome, and multiplying a by b gives the indirect effect flowing through it.", "no":"Look at the middle variable between X and Y, then recall the name for the pathway that travels through that variable rather than straight from X to Y."}
::hint The first blank names the variable M that sits between treatment X and outcome Y.
::hint The second blank names the routed effect (a times b), the opposite of the direct shortcut c'.

=== step === concept
## Meet the 300-Runner Trial in R

Next we build the 300-runner dataset inline so every block runs on its own. `rep(c(0, 1), each = n / 2)` creates 150 solo runners (`0`) and 150 group runners (`1`), `rnorm()` adds realistic runner-to-runner spread, and `tapply()` computes group averages for each arm.

```r
# Build the 300-runner trial dataset and compare group averages
set.seed(31)
n <- 300
group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

runners[c(1, 2, 151, 152), ]
round(tapply(runners$gain_sec, runners$group, mean), 2)
round(tapply(runners$miles, runners$group, mean), 2)
#>     group miles gain_sec
#> 1       0  12.1     83.5
#> 2       0  11.6    100.3
#> 151     1  12.9    153.3
#> 152     1  13.8     82.2
#>      0      1
#>  79.67 130.25
#>     0     1
#> 12.08 15.44
```

The slice prints two solo runners (rows 1 and 2) and two group runners (rows 151 and 152), showing weekly `miles` and `gain_sec` (seconds shaved off a 5K time). Average 5K gain jumps from `79.67` seconds solo to `130.25` seconds in the group arm, a `50.58`-second total lead. Weekly mileage jumps from `12.08` to `15.44` miles, a `3.36`-mile lead.

=== step === concept
## Three OLS Fits Give Every Path

Ordinary least squares (`lm()`) estimates all three pieces cleanly when the relationships are linear. `fit_total` measures the overall gap `c`, `fit_m` measures path `a`, and `fit_y` holds each predictor fixed while estimating the other (`c'` holds `miles` fixed; `b` holds `group` fixed). `unname()` strips the variable label from `coef()` so the output vector reads cleanly.

```r
# Fit total, mediator, and outcome regressions to split the effect
set.seed(31); n <- 300; group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

fit_total <- lm(gain_sec ~ group, data = runners)
fit_m <- lm(miles ~ group, data = runners)
fit_y <- lm(gain_sec ~ group + miles, data = runners)

c_tot <- unname(coef(fit_total)["group"])
a <- unname(coef(fit_m)["group"]); c_dir <- unname(coef(fit_y)["group"])
b <- unname(coef(fit_y)["miles"]); indirect <- a * b
round(c(total = c_tot, direct = c_dir, a = a, b = b,
        indirect = indirect, share_pct = 100 * indirect / c_tot), 2)
#>     total    direct         a         b  indirect share_pct
#>     50.58     30.59      3.36      5.95     20.00     39.53
```

`total` is `50.58` seconds faster overall, matching the raw group-mean gap. Group runners logged `a = 3.36` extra weekly miles, and each extra mile predicts `b = 5.95` more seconds shaved off, giving an `indirect` effect of `20.00` seconds (`39.53%` of the total). Direct coaching accounts for `30.59` seconds (`30.59 + 20.00` differs from `50.58` by `0.01` solely from rounding).

In everyday work, the `mediation` package automates this decomposition across many model types, though understanding the three regressions underneath keeps you honest.

=== step === quiz
## Predict the Indirect Effect
::slider-guess {"gate":true, "min":0, "max":25, "step":0.5, "start":18, "answer":10, "tol":0.5, "label":"A second running club finds a = 2.5 extra weekly miles and b = 4.0 seconds shaved per mile. What is the indirect effect (a * b) in seconds?", "unit":" sec", "ok":"Spot on. Multiplying 2.5 extra miles by 4.0 seconds per mile gives an indirect effect of 10.0 seconds.", "no":"Multiply the two legs along the mediated path: a (extra miles) times b (seconds shaved per extra mile)."}
::hint Multiply a by b: 2.5 times 4.0.
::hint Half of 4.0 is 2.0, so 2.5 times 4.0 equals 8.0 plus 2.0.

=== step === concept
## Check Uncertainty With a Bootstrap CI

Because `a * b` multiplies two noisy slope estimates, you cannot just add their standard errors. A **bootstrap** resamples `n` rows with replacement 500 times, refits `fit_m` and `fit_y` on each draw, and tracks how much `a * b` shifts from sample to sample.

Here `numeric(B)` reserves an empty vector of length 500, `seq_len(B)` loops from 1 to 500, `sample.int()` draws row indices with replacement, and `quantile()` pulls the middle 95% range.

```r
# Compute a 95% bootstrap confidence interval for the indirect effect
set.seed(31); n <- 300; group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

B <- 500; boot_ind <- numeric(B)
for (i in seq_len(B)) {
  d <- runners[sample.int(n, size = n, replace = TRUE), ]
  a_i <- coef(lm(miles ~ group, data = d))["group"]
  b_i <- coef(lm(gain_sec ~ group + miles, data = d))["miles"]
  boot_ind[i] <- a_i * b_i
}
round(c(boot_mean = mean(boot_ind), boot_sd = sd(boot_ind),
        ci_low = unname(quantile(boot_ind, 0.025)),
        ci_high = unname(quantile(boot_ind, 0.975))), 2)
#> boot_mean   boot_sd    ci_low   ci_high
#>     20.13      3.33     13.66     26.97
```

Across 500 resamples, the indirect effect averages `20.13` seconds with a standard deviation of `3.33` seconds. The 95% bootstrap interval runs from `13.66` to `26.97` seconds, clearing zero by more than 13 seconds.

That interval rules out pure sampling luck, assuming our regression has no hidden confounders. In a moment, you will see why that assumption is much shakier than it looks.

=== step === tryit
## Try It: Split a Walking-Group Trial

A clinic ran a walking-group trial (`n_c = 200`). `group` (`0` control, `1` walking group) is randomized, `k_steps` is daily steps in thousands, and `bp_drop` is systolic blood-pressure drop in mmHg.

Replace both `____` blanks so `fit_mc` regresses `k_steps` on `group`, and `indirect_c` multiplies `a_c` by `b_c`.

```r
# Complete the mediator model and indirect effect for the walking trial
set.seed(15)
n_c <- 200
group_c <- rep(c(0, 1), each = n_c / 2)
k_steps <- round(4.0 + 1.8 * group_c + rnorm(n_c, 0, 1.1), 2)
bp_drop <- round(2.0 + 4.5 * group_c + 2.5 * k_steps + rnorm(n_c, 0, 4.0), 1)
clinic <- data.frame(group = group_c, k_steps = k_steps, bp_drop = bp_drop)

fit_mc <- lm(k_steps ~ ____, data = clinic)
fit_yc <- lm(bp_drop ~ group + k_steps, data = clinic)
a_c <- unname(coef(fit_mc)["group"])
b_c <- unname(coef(fit_yc)["k_steps"])
indirect_c <- ____
round(c(a = a_c, b = b_c, indirect = indirect_c), 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_mc|indirect_c)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:indirect_c[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\ba_c\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a_c[ \\t]*(?:<-|=)(?![=])|indirect_c[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb_c\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_c[ \\t]*(?:<-|=)(?![=])|a_c[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bfit_mc\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*fit_mc[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_mc[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][ \\t]*(?:(?:formula[ \\t]*=[ \\t]*)?k_steps[ \\t]*~[ \\t]*group[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*)?clinic|(?:data[ \\t]*=[ \\t]*)?clinic[ \\t]*,[ \\t]*(?:formula[ \\t]*=[ \\t]*)?k_steps[ \\t]*~[ \\t]*group)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*indirect_c[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:a_c\\s*\\*\\s*b_c|b_c\\s*\\*\\s*a_c))\\s*[)]|(?:(?:a_c\\s*\\*\\s*b_c|b_c\\s*\\*\\s*a_c)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. Walking groups raised daily steps by 1.56 thousand, each thousand steps predicted a 2.71 mmHg drop, and the indirect effect is 4.24 mmHg.", "no":"Check both blanks: fit_mc should predict k_steps from group inside clinic, and indirect_c should multiply a_c by b_c."}
::hint In fit_mc, put the treatment column name (group) on the right side of the tilde.
::hint Multiply a_c times b_c to compute indirect_c.
::solution
```r
# Complete the mediator model and indirect effect for the walking trial
set.seed(15)
n_c <- 200
group_c <- rep(c(0, 1), each = n_c / 2)
k_steps <- round(4.0 + 1.8 * group_c + rnorm(n_c, 0, 1.1), 2)
bp_drop <- round(2.0 + 4.5 * group_c + 2.5 * k_steps + rnorm(n_c, 0, 4.0), 1)
clinic <- data.frame(group = group_c, k_steps = k_steps, bp_drop = bp_drop)

fit_mc <- lm(k_steps ~ group, data = clinic)
fit_yc <- lm(bp_drop ~ group + k_steps, data = clinic)
a_c <- unname(coef(fit_mc)["group"])
b_c <- unname(coef(fit_yc)["k_steps"])
indirect_c <- a_c * b_c
round(c(a = a_c, b = b_c, indirect = indirect_c), 2)
```

=== step === concept
## Why Randomizing X Still Leaves M Exposed
::prose-only a focused explanation of mediator-outcome confounding

Back in our 5K trial, randomizing `group` (`X`) cuts every backdoor path into treatment. That keeps the **total effect** (`c`) of 50.58 seconds and the **first leg** (`a`) of 3.36 extra miles completely honest.

Nobody randomized **weekly miles** (`M`), though. Runners chose how far to train each week after assignment, so an unmeasured trait like natural energy or recovery (`U`) can push *both* `M` up (`U -> M`) and `gain_sec` up (`U -> Y`).

When `U` drives both `M` and `Y` upward, OLS mistakes energetic runners for mileage gains. It **overstates** `b` (and `a * b`) while **understating** `c'`, because the fixed total effect `c` stays equal to `c' + a * b`. That vulnerability is called **mediator-outcome confounding**.

=== step === widget
## Explore Path Blocking in a Causal Graph

Before we measure how much an unmeasured confounder `U` could hurt us, practice opening and closing a measured backdoor path `Z` on a separate clinical-trial graph (`Z` = baseline severity, `X` = treatment, `M` = adherence, `Y` = outcome).

Turn on both dashed arrows (`X -> M` and `M -> Y`), then click `Z` so the estimate matches the total effect (`0.520`). Click `M` last to block the indirect path and isolate the direct effect (`0.300`).

::widget dag-editor {"scenario":"confounding","scenarios":["confounding"]}

In the sandbox above, `Z` is measured so you can click it to close the backdoor. In our 5K trial, energy (`U`) is unmeasured, so you cannot click it closed.

=== step === quiz
## Quick Check: What Randomization Protects
::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Randomizing X protects the total effect c (and path a), not the M-to-Y leg, so an unmeasured U pushing both M and Y upward inflates the indirect effect.", "no":"Think about which variable the coin flip actually assigned (X, never M), and remember that a bootstrap CI only measures sampling noise, not missing confounders."}
- Randomizing X protects the total effect (c) from hidden confounders.
- Randomizing X also protects the M-to-Y slope (b) from hidden confounders.
- Unmeasured energy U driving both M and Y upward inflates the estimated indirect effect.
- A narrow bootstrap CI proves there is zero hidden confounding.
::hint Ask yourself whether runners were randomly assigned to their weekly mileage M.
::hint Bootstrap resampling mimics drawing a new sample from the same biased world; it cannot reveal an unmeasured column.

=== step === concept
## Observed Residuals Always Hide the Problem

If `U` links the unexplained parts of `M` and `Y`, you might hope to check `cor(resid(fit_m), resid(fit_y))` in R. Here `resid()` pulls each model's prediction errors, and `cor()` measures their correlation.

```r
# Check the correlation between the two OLS residual vectors
set.seed(31)
n <- 300
group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

fit_m <- lm(miles ~ group, data = runners)
fit_y <- lm(gain_sec ~ group + miles, data = runners)
round(cor(resid(fit_m), resid(fit_y)), 10)
#> [1] 0
```

It prints an exact `0`. That happens mathematically every single time: `resid(fit_m)` is just `miles` minus its `group` mean, and OLS forces `fit_y`'s residuals to be uncorrelated with both `group` and `miles`.

Here `e_M` and `e_Y` are the *true* unobserved world errors in the mediator and outcome equations, which still contain hidden factors like `U` (unlike OLS's forced-uncorrelated `resid()` vectors). So observed residuals can never tell you the **true unobserved error correlation**, written `rho = cor(e_M, e_Y)`, which runs from `-1` to `+1`; instead, you treat `rho` as a "what-if" knob.

=== step === concept
## Watch a Hidden Confounder Invent b

Before writing any sensitivity formula, watch what happens in a simulated world of `100,000` runners where **weekly miles have zero real effect** (`b_true = 0`), and unmeasured `energy` drives both `miles` and `gain_sec`. Here `rbinom(n_sim, 1, 0.5)` flips a fair coin for group assignment.

```r
# Simulate zero true effect of miles plus an unmeasured energy confounder
set.seed(9)
n_sim <- 100000
energy <- rnorm(n_sim)
grp_sim <- rbinom(n_sim, 1, 0.5)
em_true <- 1.5 * energy + rnorm(n_sim, 0, 2.0)
ey_true <- 12.0 * energy + rnorm(n_sim, 0, 24.0)
miles_sim <- 12 + 3.5 * grp_sim + em_true
gain_sim <- 6 + 34 * grp_sim + 0 * miles_sim + ey_true

fm_sim <- lm(miles_sim ~ grp_sim)
fy_sim <- lm(gain_sim ~ grp_sim + miles_sim)
round(c(b_true = 0,
        b_ols = unname(coef(fy_sim)["miles_sim"]),
        true_rho = cor(em_true, ey_true),
        ols_resid_cor = cor(resid(fm_sim), resid(fy_sim))), 3)
#>        b_true         b_ols      true_rho ols_resid_cor
#>         0.000         2.966         0.277         0.000
```

Even though `b_true` is `0.000`, OLS invents a slope of `2.966` seconds per extra mile because the true errors share a hidden correlation of `true_rho = 0.277`. Yet `ols_resid_cor` still prints `0.000`, hiding the bias completely.

=== step === quiz
## Predict the Shifted Direct Effect
::predict {"correct":2, "gate":true, "code":"c_tot <- 50.58; indirect_adj <- 10.00; round(c_tot - indirect_adj, 2)", "ok":"Right. Because total effect c stays fixed at 50.58 when X is randomized, shrinking the indirect effect from 20.00 to 10.00 shifts 10.00 seconds into the direct effect (40.58).", "no":"Remember the identity c = c' + indirect: if the total stays 50.58 and the indirect piece drops to 10.00, subtract indirect from total."}
- 20.58
- 40.58
- 50.58
::hint Total effect equals direct plus indirect, so direct equals c_tot minus indirect_adj.
::hint Subtract 10.00 from 50.58.

=== step === concept
## Sweep rho With One Closed-Form Formula
::prose-only this formula sets up the sensitivity curve on the next slide

Instead of guessing whether hidden confounding exists, **sensitivity analysis** asks: "how large must `rho` be before my indirect effect disappears?" For linear models with no treatment-by-mediator interaction, Imai, Keele, and Yamamoto (2010) give an exact formula using only your two fitted OLS models:

$$b(\rho) = \hat{b} - \frac{\rho}{\sqrt{1 - \rho^2}} \cdot \frac{\hat{\sigma}_Y}{\hat{\sigma}_M}, \qquad \text{ACME}(\rho) = \hat{a} \cdot b(\rho)$$

Here **ACME** (Average Causal Mediation Effect) is the standard name for the indirect effect `a * b`. `sigma_m` and `sigma_y` are the residual standard deviations from `fit_m` and `fit_y` (accessible via `summary(fit)$sigma`), which scale how much unexplained spread lives in `miles` and `gain_sec` (so the ratio `sigma_y / sigma_m` converts a unitless correlation into outcome-per-mediator units, seconds per mile).

Notice the subtraction sign: when `rho` is positive (like unmeasured energy lifting both `M` and `Y`), the adjusted slope `b(rho)` shrinks below the naive estimate `b_hat`.

=== step === concept
## The Sensitivity Curve and Tipping Point
<img src="www/lesson-diagrams/Mediation-and-How-Wrong-You-Can-Afford-to-Be/sensitivity-curve.svg" alt="Line plot of the indirect effect ACME against assumed unobserved error correlation rho from minus 0.50 to plus 0.55. The curve passes through the naive estimate of 20.00 seconds at rho equals 0, drops steadily, crosses zero at the tipping point rho star equals 0.374, and enters a shaded negative zone beyond 0.374." class="lesson-diagram">

Read the curve across three landmarks from left to right. At `rho = 0` (the green dot), zero hidden confounding reproduces the naive estimate of `20.00` seconds. Moving right as positive `rho` grows, the curve slopes downward because a hidden factor lifting both `M` and `Y` eats into the claimed mileage effect.

The orange dot marks the **tipping point** `rho* = 0.374`, where the curve crosses zero into the shaded negative zone. Beyond `rho*`, the indirect effect flips negative.

=== step === concept
## Sweeping rho in Base R

Evaluate the linear sensitivity formula across seven values of `rho` at once using a vectorized `rho_grid` vector (`-0.4` to `0.5`) to inspect how `b_adj`, `acme`, and the remaining direct effect shift together.

```r
# Sweep unobserved error correlation rho using the linear sensitivity formula
set.seed(31); n <- 300; group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

fit_m <- lm(miles ~ group, data = runners)
fit_y <- lm(gain_sec ~ group + miles, data = runners)
c_tot <- unname(coef(lm(gain_sec ~ group, data = runners))["group"])
a <- unname(coef(fit_m)["group"]); b <- unname(coef(fit_y)["miles"])
sm <- summary(fit_m)$sigma; sy <- summary(fit_y)$sigma

rho_grid <- c(-0.4, -0.2, 0, 0.2, 0.3, 0.4, 0.5)
b_adj <- b - (rho_grid / sqrt(1 - rho_grid^2)) * (sy / sm)
acme_adj <- a * b_adj
round(data.frame(rho = rho_grid, b_adj = b_adj,
                 acme = acme_adj, direct_adj = c_tot - acme_adj), 2)
#>    rho b_adj  acme direct_adj
#> 1 -0.4 12.39 41.63       8.95
#> 2 -0.2  8.96 30.12      20.47
#> 3  0.0  5.95 20.00      30.59
#> 4  0.2  2.94  9.88      40.71
#> 5  0.3  1.31  4.41      46.18
#> 6  0.4 -0.49 -1.64      52.22
#> 7  0.5 -2.57 -8.62      59.21
```

Row 3 (`rho = 0.0`) reproduces the naive split: `b_adj = 5.95`, `acme = 20.00`, and `direct_adj = 30.59`.

At `rho = 0.2`, over half the indirect effect vanishes (`9.88` seconds left). By `rho = 0.4`, `acme` flips negative (`-1.64`) and `direct_adj` hits `52.22` (above the `50.58` total because direct coaching would offset a negative mileage effect).

Rows 1 and 2 (`-0.4` and `-0.2`) show the mirror case. If a hidden factor pushed miles and 5K gain in opposite directions (`rho` below `0`), the true indirect effect would actually exceed `20.00` seconds.

=== step === quiz
## Quick Check: Match Each Term to Its Role
::match {"gate":true, "prompt":"Match each sensitivity-analysis symbol or term to what it tells you.", "pairs":[["rho = 0","Assumes zero hidden mediator-outcome confounding"],["rho* (tipping point)","Error correlation that drives ACME exactly to zero"],["sigma_y / sigma_m","Ratio of unexplained outcome spread to mediator spread"],["ACME","Standard name for the indirect effect through M"]], "ok":"Every term lined up cleanly. Reading rho = 0 as the naive baseline and rho_star as the zero-crossing point anchors any sensitivity curve.", "no":"Look at the units and meaning of each piece: one is the baseline assumption, one is where the curve crosses zero, one scales the slope shift, and one renames a times b."}
::hint Start with the baseline row: rho = 0 reproduces your naive OLS regression.
::hint The star in rho* always marks the exact crossing where the indirect effect hits zero.

=== step === concept
## Solve for the Exact Tipping Point rho*

Rather than eyeballing where `acme` crosses zero between `0.3` and `0.4`, set `b(rho) = 0` and rearrange: `rho / sqrt(1 - rho^2) = b * sigma_m / sigma_y`. Calling that right-hand side `r0` and squaring both sides (`rho^2 = r0^2 * (1 - rho^2)`) gives the exact **tipping point** `rho* = r0 / sqrt(1 + r0^2)`.

```r
# Solve for the exact tipping point rho* where ACME hits zero
set.seed(31); n <- 300; group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

fit_m <- lm(miles ~ group, data = runners)
fit_y <- lm(gain_sec ~ group + miles, data = runners)
a <- unname(coef(fit_m)["group"]); b <- unname(coef(fit_y)["miles"])
sm <- summary(fit_m)$sigma; sy <- summary(fit_y)$sigma

r0 <- b * sm / sy
rho_star <- r0 / sqrt(1 + r0^2)
acme_star <- a * (b - (rho_star / sqrt(1 - rho_star^2)) * (sy / sm))
round(c(sigma_m = sm, sigma_y = sy, r0 = r0,
        rho_star = rho_star, acme_at_star = acme_star), 4)
#>      sigma_m      sigma_y           r0     rho_star acme_at_star
#>       2.0643      30.4614       0.4034       0.3741       0.0000
```

`r0` equals `0.4034`, `rho_star` equals `0.3741`, and plugging `rho_star` back into the formula returns `acme_at_star = 0.0000` exactly.

Notice a surprising fact: as long as `a` is not zero, `a` cancels out when solving for zero, so `rho*` depends only on `b`, `sigma_m`, and `sigma_y`. In practice, the correlation where the 95% confidence *band* touches zero is always closer to zero than this point-estimate `rho*` (which `mediation::medsens()` plots automatically).

=== step === concept
## Fragile vs Robust: Judging rho*

A tipping point is only meaningful when compared across real studies and plausible hidden factors. Look at three trials side by side:

| Trial | `b` (slope) | `sigma_m` | `sigma_y` | `rho*` | Assessment |
|---|---:|---:|---:|---:|---|
| App reminder | 1.80 | 2.20 | 24.00 | 0.163 | Fragile: mild confounding erases it |
| 5K group runs | 5.953 | 2.064 | 30.461 | 0.374 | Moderate: plausible energy link matters |
| Supervised rehab | 9.00 | 2.40 | 22.00 | 0.701 | Robust: requires a huge hidden force |

There is no universal pass/fail threshold for `rho*`. You compare `rho*` against the strongest unmeasured factor your domain experts can imagine: in the 5K trial, `0.374` is large enough that a tiny quirk will not sink it, yet small enough that unmeasured recovery or sleep could seriously dent the mileage claim.

=== step === tryit
## Try It: Find a Trial Tipping Point

A separate sleep-coaching study finds `b <- 3.6` outcome points per extra hour of sleep, with residual SDs `sm <- 2.5` and `sy <- 25.0`.

Replace both `____` blanks to compute `r0` and the tipping point `rho_star`.

```r
# Solve for r0 and the tipping point rho_star in the sleep-coaching study
b <- 3.6
sm <- 2.5
sy <- 25.0

r0 <- ____
rho_star <- ____
round(c(r0 = r0, rho_star = rho_star), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(r0|rho_star)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:rho_star[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\br0\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*r0[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*r0[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:(?:[(][ \\t]*(?:(?:b[ \\t]*\\*[ \\t]*sm|sm[ \\t]*\\*[ \\t]*b))[ \\t]*[)]|(?:(?:b[ \\t]*\\*[ \\t]*sm|sm[ \\t]*\\*[ \\t]*b)))[ \\t]*/[ \\t]*sy|b[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:sm[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:sm[ \\t]*/[ \\t]*sy))|sm[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:b[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:b[ \\t]*/[ \\t]*sy))|(?:[(][ \\t]*(?:b[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:b[ \\t]*/[ \\t]*sy))[ \\t]*\\*[ \\t]*sm|(?:[(][ \\t]*(?:sm[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:sm[ \\t]*/[ \\t]*sy))[ \\t]*\\*[ \\t]*b)[ \\t]*[)]|(?:(?:[(][ \\t]*(?:(?:b[ \\t]*\\*[ \\t]*sm|sm[ \\t]*\\*[ \\t]*b))[ \\t]*[)]|(?:(?:b[ \\t]*\\*[ \\t]*sm|sm[ \\t]*\\*[ \\t]*b)))[ \\t]*/[ \\t]*sy|b[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:sm[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:sm[ \\t]*/[ \\t]*sy))|sm[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:b[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:b[ \\t]*/[ \\t]*sy))|(?:[(][ \\t]*(?:b[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:b[ \\t]*/[ \\t]*sy))[ \\t]*\\*[ \\t]*sm|(?:[(][ \\t]*(?:sm[ \\t]*/[ \\t]*sy)[ \\t]*[)]|(?:sm[ \\t]*/[ \\t]*sy))[ \\t]*\\*[ \\t]*b))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*rho_star[ \\t]*(?:<-|=)[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*/[ \\t]*(?:sqrt[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1))[ \\t]*[)]|(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1)))[ \\t]*[)]|[(][ \\t]*(?:[(][ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1))[ \\t]*[)]|(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1)))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)])))[ \\t]*[)]|(?:r0[ \\t]*/[ \\t]*(?:sqrt[ \\t]*[(][ \\t]*(?:[(][ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1))[ \\t]*[)]|(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1)))[ \\t]*[)]|[(][ \\t]*(?:[(][ \\t]*(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1))[ \\t]*[)]|(?:(?:1[ \\t]*\\+[ \\t]*(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))|(?:[(][ \\t]*(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0))[ \\t]*[)]|(?:r0[ \\t]*(?:\\^[ \\t]*2|\\*[ \\t]*r0)))[ \\t]*\\+[ \\t]*1)))[ \\t]*[)][ \\t]*\\^[ \\t]*(?:0?\\.5|[(][ \\t]*1[ \\t]*/[ \\t]*2[ \\t]*[)]))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$","gate":true,"ok":"Spot on. With r0 = 0.36, the sleep-coaching claim tips to zero at rho_star = 0.339.","no":"Check both formulas: r0 multiplies b by sm and divides by sy, and rho_star divides r0 by sqrt(1 + r0^2) with a plus sign."}
::hint Remember sm sits in the numerator with b, and sy goes in the denominator.
::hint In rho_star, divide r0 by the square root of 1 plus r0 squared.
::solution
```r
# Solve for r0 and the tipping point rho_star in the sleep-coaching study
b <- 3.6
sm <- 2.5
sy <- 25.0

r0 <- b * sm / sy
rho_star <- r0 / sqrt(1 + r0^2)
round(c(r0 = r0, rho_star = rho_star), 3)
```

=== step === concept
## Translate Bias Into a Real Confounder

Back in our 5K trial, within the same group arm, suppose 1 extra weekly mile means `0.25` SD higher energy, and each SD shaves `24` seconds off a 5K (holding `group` and `miles` fixed). Multiplying gives `0.25 * 24 = 6.0` fake seconds per mile, erasing the `5.95` slope.

**Omitted-variable sensitivity** writes that bias as `bias = gamma * delta`: `gamma` is the regression slope of `U` predicted by `miles` (holding `group` fixed), and `delta` is seconds shaved per SD of `U` (holding `group` and `miles` fixed). Units cancel cleanly: `(SD / mile) * (sec / SD) = sec / mile`.

```r
# Compute confounder strength pairs (gamma, delta) that erase b = 5.95
set.seed(31)
n <- 300
group <- rep(c(0, 1), each = n / 2)
miles <- round(12 + 3.5 * group + rnorm(n, 0, 2.1), 1)
gain_sec <- round(6 + 34 * group + 5.8 * miles + rnorm(n, 0, 30), 1)
runners <- data.frame(group = group, miles = miles, gain_sec = gain_sec)

b <- unname(coef(lm(gain_sec ~ group + miles, data = runners))["miles"])
gammas <- c(0.20, 0.25, 0.35, 0.40)
round(data.frame(gamma_sd_per_mile = gammas,
                 delta_sec_per_sd = b / gammas), 2)
#>   gamma_sd_per_mile delta_sec_per_sd
#> 1              0.20            29.76
#> 2              0.25            23.81
#> 3              0.35            17.01
#> 4              0.40            14.88
```

With SD(`U`) = 1, `|gamma|` must stay between `rho* / sigma_m = 0.1812` (`0.3741 / 2.0643`; smaller values force `U` above 100% of unexplained variance in `gain_sec`) and `1 / sigma_m = 0.4844` (larger values force `U` and `miles` to correlate past 1).

At `gamma = 0.25`, energy needs `23.81` seconds per SD to erase `b`; at `0.40`, just `14.88`. For full contour plots, `sensemakr` automates these checks.

=== step === quiz
## Quick Check: Order the Workflow
::reorder {"gate":true, "prompt":"Put the four steps of a linear mediation and sensitivity analysis in order.", "ok":"Exact order. You fit the three paths, quantify sampling uncertainty, sweep hidden correlation rho to find rho_star, and then judge plausibility in your real domain.", "no":"Start by fitting the regressions to split total, direct, and indirect effects; quantify sampling uncertainty before sweeping hidden-confounder sensitivity and interpreting it."}
- Fit total (Y ~ X), mediator (M ~ X), and outcome (Y ~ X + M) models.
- Compute the indirect effect (a * b) and a bootstrap confidence interval.
- Sweep error correlation rho to map ACME(rho) and solve for rho*.
- Judge whether a hidden confounder that strong is plausible in context.
::hint You need the regression slopes a, b, and residual SDs before you can run a sensitivity sweep.
::hint Interpreting plausibility comes last, after you know the exact tipping point rho_star.

=== step === quiz
## Quick Check: Read a Tipping Point

In a randomized trial, the indirect effect's 95% bootstrap confidence interval excludes zero, and sensitivity analysis finds a tipping point of rho* = 0.14. Which conclusion is justified?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly right. A rho_star of 0.14 warns you that even a modest unmeasured factor could explain away the entire indirect pathway, even though the randomized total effect stays valid.", "no":"Remember two facts: bootstrap CIs ignore hidden confounding, and randomizing X still keeps the total effect honest even when the mediated pathway is fragile."}
- The mediator definitely causes the outcome because the bootstrap CI excluded zero.
- The mediation claim is fragile: even a weak unmeasured confounder could erase the indirect effect.
- The total effect of the randomized treatment must also be invalid.
::hint Ask whether 0.14 is small or large compared to typical omitted-variable correlations in real studies.
::hint Randomizing X protects the total effect c even when the M-to-Y leg is exposed.

=== step === concept
## References
::prose-only the sources are text, not a visual

- Imai, K., Keele, L., & Yamamoto, T. (2010). [Identification, Inference and Sensitivity Analysis for Causal Mediation Effects](https://projecteuclid.org/journals/statistical-science/volume-25/issue-1/Identification-Inference-and-Sensitivity-Analysis-for-Causal-Mediation-Effects/10.1214/10-STS321.full), *Statistical Science*, 25(1), 51-71.
- Tingley, D., Yamamoto, T., Hirose, K., Keele, L., & Imai, K. (2014). [mediation: R Package for Causal Mediation Analysis (CRAN)](https://CRAN.R-project.org/package=mediation).
- Cinelli, C., & Hazlett, C. (2020). [Making Sense of Sensitivity: Extending Omitted Variable Bias](https://doi.org/10.1111/rssb.12348), *Journal of the Royal Statistical Society: Series B*, 82(1), 39-67.
- Cinelli, C., Ferwerda, J., & Hazlett, C. (2024). [sensemakr: Sensitivity Analysis Tools for OLS (CRAN)](https://CRAN.R-project.org/package=sensemakr).

=== step === complete
## Lesson Complete

You decomposed a total causal effect (`c`) into its direct (`c'`) and indirect (`a * b`) pathways with three base-R regressions and a bootstrap confidence interval. You also saw why randomizing treatment `X` still leaves the `M -> Y` leg exposed to unmeasured confounding `U`.

You then ran a closed-form sensitivity sweep across `rho` to find the exact tipping point `rho*` (`0.374` in the 5K trial). Finally, you translated that risk into concrete omitted-variable pairs (`gamma * delta`) to judge whether a causal claim is fragile or robust.
