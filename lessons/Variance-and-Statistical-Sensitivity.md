---
title: "Experiment Sensitivity Lesson 1: Variance and Statistical Sensitivity"
description: "Learn how metric spread (sd), total sample size (N), and traffic split move the two-sample standard error and z-statistic in A/B tests, and verify each lever in R."
keywords: "statistical sensitivity, A/B testing variance, standard error, sample size, traffic split, 50/50 split, z-statistic, experiment design, R"
post_type: "LESSON"
curriculum_id: "3.50.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "pds-sensitivity"
course_title: "Experiment Sensitivity"
course_lesson: "1"
course_total: "9"
course_landing: "Experiment-Sensitivity-Course.html"
course_prev: ""
course_next: "Triggering.html"
target_minutes: "12"
catalog_blurb: "See how spread, sample size, and traffic split move A/B sensitivity."
---

=== step === cover
## Variance and Statistical Sensitivity

<img src="www/lesson-scenes/Variance-and-Statistical-Sensitivity.webp" alt="A balanced two-pan scale holding a small seed pot and a large heavy stack of stone pavers on both sides, with one small green mulch bag added to the right pan so the scale barely tilts" class="lesson-scene-img">

Cedarline Garden Shop tests a new checkout prompt that suggests a cedar mulch bag to online buyers. After 10,000 checkout visitors split evenly between the old page and the new page, average order value is $48.00 in Control and $51.00 in Treatment: a +$3.00 lift.

Yet the significance test stops short of the `|z| >= 1.96` bar (`p < 0.05`). The prompt looks helpful, but the test cannot separate that +$3.00 gain from ordinary swings between small seed orders and large stone paver orders.

Why can a real +$3.00 lift miss the significance bar with 10,000 visitors, and which three levers inside the test's noise measure (the standard error) can help the test detect it?

=== step === concept
## Signal Meets Noise

When you compare two group means in an A/B test, the z-statistic measures **signal divided by noise**: `z = lift / SE`. Here, `lift` is the difference in average spend (the signal), and **standard error** (`SE`) measures how much that difference could bounce by chance alone (the noise).

**Statistical sensitivity** is how easily your test clears the significance bar (`|z| >= 1.96` for two-sided `p < 0.05`) when a real lift exists. Smaller `SE` means less noise, a larger `|z|`, and higher sensitivity.

| Group | Visitors (`n`) | Mean order value | Order spread (`sd`) |
|---|---|---|---|
| Control | 5,000 | $48.00 | $90.00 |
| Treatment | 5,000 | $51.00 | $90.00 |

Notice that `sd` ($90.00) is larger than the $48.00 mean because mixing small seed orders with large stone paver orders pushes a few purchases far above the average.

=== step === concept
## The Two-Sample Standard Error

Using `_c` for Control and `_t` for Treatment, the two-sample standard error combines each group's spread and visitor count:

`SE = sqrt(sd_c^2 / n_c + sd_t^2 / n_t)`

For each group, squaring spread gives its **variance** (`sd^2`), and dividing by visitor count (`sd^2 / n`) gives the variance of that group's sample mean (how much that group's average bounces by chance). Because Control and Treatment are independent, their mean variances add together before `sqrt()` returns squared dollars back to dollars.

This code computes `SE` and `z` from Cedarline's baseline values.

```r
# Compute the baseline two-sample SE and z-statistic for Cedarline
lift <- 51 - 48
sd_c <- 90
sd_t <- 90
n_c <- 5000
n_t <- 5000
se <- sqrt(sd_c^2 / n_c + sd_t^2 / n_t)
z <- lift / se
c(lift = lift, se = round(se, 2), z = round(z, 2))
#> lift   se    z 
#> 3.00 1.80 1.67
```

With `SE = $1.80`, the +$3.00 lift lands at `z = 1.67`, short of `1.96`.

=== step === widget
## Slide z Across the 1.96 Bar

Before changing any lever inside `SE`, feel how close Cedarline's test sits to the cutoff. The slider below starts at `1.65`, the nearest slider tick to `1.67`, where the two-sided p-value is `0.099`. At unrounded `z = 3 / 1.8` (`1.667`), `p` is `0.096`.

Drag the slider upward to watch the shaded tail area shrink until it crosses `p = 0.05`.

::widget null-distribution {"tails":2,"max":4,"start":1.65,"label":"Observed z-statistic"}

Notice the flip right at `1.96`: the moment `|z|` reaches `1.96`, the combined tail area drops to `0.05` and the result counts as statistically significant.

=== step === quiz
## Check: What Clears the Bar?

For Cedarline's exact +$3.00 lift (`SE = $1.80`, `z = 1.67`), what must happen to `SE` so that `z = lift / SE` reaches at least `1.96`?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Because z divides lift by SE, you need SE at most 3.00 / 1.96 (about $1.53) for a +$3.00 lift to clear the 1.96 bar.", "no":"Look at z = lift / SE. Making SE larger shrinks z, and leaving SE at $1.80 keeps z stuck at 1.67."}
- Stay at $1.80 because 10,000 visitors is already enough.
- Drop to about $1.53 or smaller so 3.00 / SE reaches 1.96.
- Grow larger than $1.80 so the test allows wider order swings.
::hint Start from the cutoff rule: `3.00 / SE >= 1.96`.
::hint Divide both sides by `1.96`: `SE <= 3.00 / 1.96`.

=== step === concept
## Lever 1: Metric Spread (sd)

Before touching visitor counts or the traffic split, start with the first lever: **metric spread** (`sd`). Two groups can share the exact same average order value and still swing wildly from shopper to shopper.

Look at two tiny four-order samples that both average $48.00:

```r
# Compare mean and spread for two four-order samples
calm_orders <- c(46, 48, 48, 50)
mixed_orders <- c(10, 18, 60, 104)
c(calm_mean = mean(calm_orders), calm_sd = round(sd(calm_orders), 2))
#> calm_mean   calm_sd 
#>     48.00      1.63
c(mixed_mean = mean(mixed_orders), mixed_sd = round(sd(mixed_orders), 2))
#> mixed_mean   mixed_sd 
#>       48.0       43.3
```

Both samples average $48.00, yet four similar mulch orders keep `calm_sd` at `$1.63`. Mixing small seed orders with a $104 stone paver purchase pushes `mixed_sd` all the way to `$43.30`.

=== step === concept
## Why Cutting Spread Shrinks Noise Directly

::prose-only algebraic factoring before the noise-zone diagram

When both groups share the same spread `sd`, you can factor `sd` straight out of the square root:

`SE = sqrt(sd^2 / n_c + sd^2 / n_t) = sd * sqrt(1 / n_c + 1 / n_t)`

Because `sd` sits in the **numerator** of `SE`, wider swings directly multiply the noise, and cutting `sd` reduces `SE` by the exact same factor. For Cedarline (`10,000` visitors split `50/50`), halving `sd` from `$90` to `$45` cuts `SE` from `$1.80` to `$0.90` and doubles `z = 3.00 / SE` from `1.67` to `3.33`.

Later lessons cover practical ways to shrink spread; for now, treat `sd` as a dial to see its effect on `SE`.

=== step === concept
## Seeing the 95% Noise Zone in Dollars

To picture why `z = 1.67` misses while `z = 3.33` clears the bar, rewrite `|lift / SE| < 1.96` on the dollar scale: `lift` sits within `±1.96 * SE` of `$0`. If the true lift were `$0`, repeated runs would fall inside that chance-noise zone 95% of the time.

<img src="www/lesson-diagrams/Variance-and-Statistical-Sensitivity/spread-and-se.svg" alt="Two stacked null sampling distributions on a shared axis from minus 4 to plus 4 dollars. At sd 90 dollars, SE is 1.80 dollars and the plus 3 dollar lift sits inside the gray 95 percent noise zone (z equals 1.67, not significant). At sd 45 dollars, SE is 0.90 dollars and the plus 3 dollar lift sits outside the gray 95 percent noise zone (z equals 3.33, significant)." class="lesson-diagram">

- **Top panel** (`sd = $90`, `SE = $1.80`): the noise zone spans `-$3.53` to `+$3.53` and swallows the `+$3.00` lift (`z = 1.67`, not significant).
- **Bottom panel** (`sd = $45`, `SE = $0.90`): the noise zone shrinks in half to `-$1.76` to `+$1.76`, leaving `+$3.00` clearly outside (`z = 3.33`, significant).

=== step === quiz
## Predict: Narrower Spread ($60)

Suppose Cedarline's metric spread drops from `$90` to `$60` in both arms while `lift = 3` and `n_c = n_t = 5000` stay unchanged (baseline `SE = $1.80`). What value does this code print?

::predict {"correct":3, "gate":true, "code":"lift <- 3\nn_c <- 5000; n_t <- 5000\nsd_val <- 60\nse <- sqrt(sd_val^2 / n_c + sd_val^2 / n_t)\nround(lift / se, 2)", "ok":"Exactly. Two-thirds of the baseline spread (60 / 90 = 2/3) cuts SE from $1.80 to $1.20, lifting z from 1.67 to 2.5 without adding a single visitor.", "no":"Track the numerator: sd drops to two-thirds of $90, so SE drops to two-thirds of $1.80 ($1.20). Then compute 3 / 1.20."}
- 1.11
- 1.67
- 2.5
- 3.33
::hint First compare the new spread (`$60`) with the baseline spread (`$90`): `60 / 90 = 2/3`.
::hint Multiply baseline `SE` (`$1.80`) by `2/3` to get `$1.20`, then compute `3 / 1.20`.

=== step === concept
## Lever 2: Total Traffic (N)

What if order values keep swinging at `sd = $90`, and Cedarline simply lets the test run longer? Let `N = n_c + n_t` be total visitors split 50/50 (`N / 2` per arm). This block holds `sd = $90` and the observed `+$3.00` lift fixed to isolate how `N` moves `SE` and `z`.

Because `total_n` holds four values, R computes `SE` and `z` for all four sizes at once, and `data.frame()` displays them as a table.

```r
# Compare SE and z across four total sample sizes (50/50 split, sd = 90)
lift <- 3
sd_val <- 90
total_n <- c(2500, 10000, 20000, 40000)
se_vals <- sqrt(sd_val^2 / (total_n / 2) + sd_val^2 / (total_n / 2))
z_vals <- lift / se_vals
data.frame(N = total_n, se = round(se_vals, 2), z = round(z_vals, 2))
#>       N   se    z
#> 1  2500 3.60 0.83
#> 2 10000 1.80 1.67
#> 3 20000 1.27 2.36
#> 4 40000 0.90 3.33
```

Doubling `N` from `10,000` to `20,000` (row 3) does not cut `SE` in half: it divides `SE` by `sqrt(2)` (about `1.41`), dropping `SE` to `$1.27` and clearing `1.96` at `z = 2.36`. (In a live rerun, the sample mean fluctuates too.)

=== step === concept
## Why You Must Quadruple N to Halve SE

At a 50/50 split with equal `sd` (`n_c = n_t = N / 2`), substituting `N / 2` into `sd * sqrt(1 / n_c + 1 / n_t)` gives `sd * sqrt(2 / N + 2 / N) = sd * sqrt(4 / N) = 2 * sd / sqrt(N)`.

Because `N` sits **inside a square root in the denominator**, cutting `SE` in half requires multiplying `N` by **4** (since `sqrt(4) = 2`):

| Total visitors (`N`) | Step from prior row | `SE` (`sd = $90`) | `z` (`+$3.00` lift) |
|---|---|---|---|
| `2,500` | Quarter baseline | `$3.60` | `0.83` |
| `10,000` | `4x` traffic halves `SE` | `$1.80` | `1.67` |
| `40,000` | `4x` traffic halves `SE` | `$0.90` | `3.33` |

Notice row 3 (`40,000` visitors): it reaches **SE = $0.90 and z = 3.33**, the exact same gain as halving `sd` from `$90` to `$45` at `10,000` visitors.

=== step === quiz
## Match the Change to Its SE Effect

Starting from Cedarline's baseline (`sd = $90`, `N = 10,000`, 50/50 split, `SE = $1.80`), match each single change to the resulting `SE`.

::match {"gate":true, "prompt":"Match each experiment change to its new standard error:", "pairs":[["Cut sd in half (to $45)","Cuts SE in half to $0.90"],["Double total traffic N (to 20,000)","Divides SE by sqrt(2) to $1.27"],["Double sd (to $180)","Doubles SE to $3.60"],["Multiply total traffic N by 9 (to 90,000)","Divides SE by 3 to $0.60"]], "ok":"Clean match. SE scales directly with sd and inversely with sqrt(N), so multiplying N by 9 divides SE by 3 (down to $0.60), while doubling sd doubles SE to $3.60.", "no":"Remember: SE moves linearly with sd, and with 1 / sqrt(N) for total traffic."}
::hint Compare `sqrt(2)` (about `1.41`) with `sqrt(9)` (`3`).
::hint Because `sd` sits in the numerator, doubling `sd` multiplies `SE` by `2`.

=== step === concept
## Lever 3: Traffic Split (50/50 vs Skewed)

Teams often send only a small slice of visitors to a new checkout flow to limit risk. Suppose Cedarline keeps **total traffic at 10,000** (`sd = $90`), but changes the split from **50/50** (`5,000` vs `5,000`) to **90/10** (`9,000` Control vs `1,000` Treatment).

Recall that `sd^2 / n` is each arm's variance share inside the sum `sd^2 / n_c + sd^2 / n_t`.

```r
# Compare each arm's variance share for 50/50 vs 90/10 at N = 10,000
sd_val <- 90
c_50 <- sd_val^2 / 5000
t_50 <- sd_val^2 / 5000
c_90 <- sd_val^2 / 9000
t_90 <- sd_val^2 / 1000
c(var_c_50 = c_50, var_t_50 = t_50, sum_50 = c_50 + t_50, se_50 = sqrt(c_50 + t_50))
#> var_c_50 var_t_50   sum_50    se_50 
#>     1.62     1.62     3.24     1.80
c(var_c_90 = c_90, var_t_90 = t_90, sum_90 = c_90 + t_90, se_90 = sqrt(c_90 + t_90), ratio = t_90 / c_90)
#> var_c_90 var_t_90   sum_90    se_90    ratio 
#>      0.9      8.1      9.0      3.0      9.0
```

At `50/50`, both arms carry equal variance (`1.62` each, sum `3.24`, `SE = $1.80`). At `90/10`, the small Treatment arm contributes **9 times more variance** than Control (`8.1` vs `0.9`), pushing `SE` to `$3.00`. **The smaller arm is the bottleneck.**

=== step === concept
## Effective Sample Size Across Splits

Comparing `SE` across four splits of `10,000` visitors (at `sd = $90` and `lift = +$3.00`) makes the cost of an uneven rollout concrete:

<img src="www/lesson-diagrams/Variance-and-Statistical-Sensitivity/traffic-split-se.svg" alt="Horizontal stacked bars showing four splits of 10,000 visitors at sd 90 dollars. 50/50 gives SE 1.80, z 1.67, equivalent 50/50 N 10,000. 80/20 gives SE 2.25, z 1.33, equivalent N 6,400. 90/10 gives SE 3.00, z 1.00, equivalent N 3,600. 95/5 gives SE 4.13, z 0.73, equivalent N 1,900." class="lesson-diagram">

That rightmost column shows **effective 50/50 sample size**: a `90/10` test on `10,000` visitors has the exact same `SE` (`$3.00`) as a `50/50` test on only **3,600 visitors (1,800 per arm)**, because `sqrt(90^2 / 1800 + 90^2 / 1800) = sqrt(4.5 + 4.5) = $3.00`.

You will see the one-line formula for `3,600` right after combining all three levers. At `95/5`, effective `N` shrinks to `1,900` (`z = 0.73`).

=== step === widget
## Compare SE Across Traffic Splits

Switch between `bar` and `line` below to see how `SE` responds as Cedarline pushes the `10,000`-visitor split away from `50/50` (holding `sd = $90` fixed). You can also click Run inside the panel to render the same plot with R.

::widget chart-plotter {"data":[{"x":"50/50","y":1.8},{"x":"60/40","y":1.84},{"x":"70/30","y":1.96},{"x":"80/20","y":2.25},{"x":"90/10","y":3.0}],"geoms":["bar","line"],"x":"split","y":"se_dollars","code":{"bar":"ggplot(df, aes(split, se_dollars)) +\n  geom_col()","line":"ggplot(df, aes(split, se_dollars, group = 1)) +\n  geom_line() +\n  geom_point()"}}

Look at the curve shape in `line` view: moving from `50/50` to `60/40` barely nudges `SE` (`$1.80` to `$1.84`), because a near-even split keeps both arms large. Pushing past `80/20` to `90/10` bends the curve sharply upward.

=== step === quiz
## Estimate SE at 40,000 Visitors and 90/10

You already know that at `N = 40,000`, `sd = $90`, and a `50/50` split, `SE` is `$0.90`. Now suppose Cedarline keeps `40,000` visitors and `sd = $90` but shifts to a **90/10 split** (`36,000` vs `4,000`).

::slider-guess {"gate":true, "min":0.5, "max":3.0, "step":0.05, "start":1.0, "answer":1.5, "tol":0.15, "label":"Estimated SE ($) at N = 40,000, sd = $90, split = 90/10:", "unit":" dollars", "ok":"Spot on. A 90/10 split multiplies SE by 5/3 (about 1.67) compared with 50/50, turning $0.90 into exactly $1.50.", "no":"Scale the 50/50 SE ($0.90) by the same 90/10 penalty you saw at N = 10,000 ($1.80 up to $3.00)."}
::hint At `N = 40,000` and `50/50`, `SE = $0.90`. Changing the split to `90/10` multiplies `SE` by the exact same factor as at `N = 10,000`.
::hint At `N = 10,000`, `SE` grew from `$1.80` to `$3.00`, which is `3.00 / 1.80` (about `1.67` times larger).

=== step === concept
## Substituting Traffic Share Into SE

::prose-only three-step substitution from arm counts to traffic share

Now combine spread (`sd`), total traffic (`N`), and traffic split into one equation. Call Treatment's traffic share `p_treat` (not `p`, so it never collides with the p-value), leaving Control with `1 - p_treat`:

- Start with equal spread: `SE = sd * sqrt(1 / n_c + 1 / n_t)`.
- Substitute `n_c = N * (1 - p_treat)` and `n_t = N * p_treat`: `SE = sd * sqrt(1 / (N * (1 - p_treat)) + 1 / (N * p_treat))`.
- Factor out `1 / sqrt(N)`: `SE = (sd / sqrt(N)) * sqrt(1 / (1 - p_treat) + 1 / p_treat)`.

=== step === concept
## Simplifying to One Compact Formula

::prose-only algebraic simplification of the split factor and baseline check

Inside the square root, put the two split fractions over a common denominator:

- `1 / (1 - p_treat) + 1 / p_treat = (p_treat + 1 - p_treat) / (p_treat * (1 - p_treat))`
- Since `p_treat + 1 - p_treat = 1`, that simplifies to `1 / (p_treat * (1 - p_treat))`.

Taking the square root and multiplying back by `sd / sqrt(N)` gives the equal-spread formula:

`SE = sd / sqrt(N * p_treat * (1 - p_treat))`

Check at Cedarline's `50/50` baseline (`p_treat = 0.5`): `0.5 * 0.5 = 0.25`, `10,000 * 0.25 = 2,500`, and `90 / sqrt(2,500) = 90 / 50 = $1.80`.

=== step === concept
## Why 50/50 Maximizes Sensitivity

In `SE = sd / sqrt(N * p_treat * (1 - p_treat))`, making `p_treat * (1 - p_treat)` larger in the denominator shrinks `SE`. Compare that product across five concrete splits:

| Split | `p_treat` | `1 - p_treat` | Product `p_treat * (1 - p_treat)` |
|---|---|---|---|
| **50/50** | `0.50` | `0.50` | **0.2500** (peak) |
| **51/49** | `0.49` | `0.51` | `0.2499` |
| **60/40** | `0.40` | `0.60` | `0.2400` |
| **80/20** | `0.20` | `0.80` | `0.1600` |
| **90/10** | `0.10` | `0.90` | `0.0900` |

Any move away from `50/50` shrinks the product, shrinks the denominator, and inflates `SE`. Under equal spread, `50/50` always gives the smallest noise for a fixed `N`.

=== step === quiz
## Which Split Gives Smaller Noise?

Two tests run with the exact same total traffic (`N = 10,000`) and equal spread (`sd = $90`): Test A uses a **70/30** split (`p_treat = 0.30`), and Test B uses an **85/15** split (`p_treat = 0.15`). Which test has the smaller standard error?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. 0.30 times 0.70 is 0.21, larger than 0.15 times 0.85 (0.1275), so the 70/30 split keeps a larger denominator and smaller SE.", "no":"Compare p_treat times (1 - p_treat) for both splits: whichever product is closer to the 0.25 peak gives the smaller SE."}
- Test A (70/30 split), because `0.30 * 0.70 = 0.21` is closer to `0.25`.
- Test B (85/15 split), because putting 85% in Control shrinks noise.
- Both have identical SE because total traffic is `10,000` in both tests.
::hint A larger denominator in `SE = sd / sqrt(N * p_treat * (1 - p_treat))` means smaller noise.

=== step === concept
## Deriving Effective 50/50 Sample Size

At equal `sd`, two tests have the exact same `SE = sd / sqrt(N * p_treat * (1 - p_treat))` whenever the expressions inside `sqrt(...)` match.

Set a 50/50 test of size `N_eff` (where `0.50 * 0.50 = 0.25`) equal to a skewed test of size `N`:

- Match the denominators: `N_eff * 0.25 = N * p_treat * (1 - p_treat)`
- Divide both sides by `0.25` (the same as multiplying by `4`): `N_eff = 4 * p_treat * (1 - p_treat) * N`

At `N = 10,000`, an **80/20** split (`0.20 * 0.80 = 0.16`) yields `N_eff = 4 * 0.16 * 10,000 = 6,400`, and a **90/10** split (`0.10 * 0.90 = 0.09`) yields `N_eff = 4 * 0.09 * 10,000 = 3,600`.

=== step === quiz
## Check Your Split Intuition

A team runs a 60/40 test on 10,000 visitors (`p_treat = 0.4`, `1 - p_treat = 0.6`). Using `4 * p_treat * (1 - p_treat) * N`, what is its effective 50/50 sample size?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Exact: 4 times 0.4 times 0.6 = 0.96, so a 60/40 split keeps 96% of its sensitivity (9,600 effective 50/50 visitors), barely losing anything.", "no":"Multiply 4 times 0.4 times 0.6 to get the effective fraction (0.96), then multiply by 10,000."}
- 9,600 effective 50/50 visitors
- 6,000 effective 50/50 visitors
- 4,000 effective 50/50 visitors
::hint First compute the effective fraction: `4 * 0.4 * 0.6`.

=== step === concept
## All Three Sensitivity Levers at a Glance

Together, these three levers determine how small `SE` can get for any fixed lift:

| Lever | Where it sits | Effect on SE | Fastest rule of thumb |
|---|---|---|---|
| Spread (`sd`) | Numerator | Linear (halving `sd` halves `SE`) | Smaller spread shrinks `SE` directly |
| Total traffic (`N`) | Square root in denominator | Inverse square root (4x `N` halves `SE`) | Quadrupling `N` halves `SE` |
| Split share (`p_treat`) | `p_treat * (1 - p_treat)` in denominator | Minimum at 50/50 (product peaks at 0.25) | `SE` is lowest at `p_treat = 0.50` (equal spread) |

=== step === concept
## Comparing All Three Levers in R

To test baseline, half spread, quadruple traffic, and a 90/10 split without retyping the formula, wrap `sd_val / sqrt(N * p_treat * (1 - p_treat))` inside a reusable R helper with `function()`. Then stack the four named rows into one table with `rbind()`.

```r
# Compute equal-spread SE and z across spread, N, and traffic split
calc_z <- function(lift, sd_val, N, p_treat) {
  se <- sd_val / sqrt(N * p_treat * (1 - p_treat))
  round(c(se = se, z = lift / se), 2)
}
rbind(
  baseline = calc_z(3, 90, 10000, 0.5),
  half_sd  = calc_z(3, 45, 10000, 0.5),
  quad_n   = calc_z(3, 90, 40000, 0.5),
  split_90 = calc_z(3, 90, 10000, 0.1)
)
#>           se    z
#> baseline 1.8 1.67
#> half_sd  0.9 3.33
#> quad_n   0.9 3.33
#> split_90 3.0 1.00
```

Both `half_sd` and `quad_n` cut `SE` to `$0.90` and push `z` to `3.33`, clearing `1.96` easily. By contrast, `split_90` pushes `SE` up to `$3.00` and drags `z` down to `1.00`, buried inside chance noise.

=== step === tryit
## Try It: Halving Spread vs Quadrupling Traffic

Replace the two `____` blanks below using `sqrt()` so that `se_half_sd` cuts `sd_base` in half (at `n_base` and `p_treat = 0.5`) and `se_quad_n` multiplies `n_base` by four (at `sd_base` and `p_treat = 0.5`), then press **Check**. Both values should compute cleanly from the setup variables, not hardcoded numbers.

```r
# Compare halving spread against quadrupling total traffic (50/50 split)
sd_base <- 90
n_base <- 10000
p_treat <- 0.5

se_half_sd <- ____
se_quad_n <- ____
c(half_sd = se_half_sd, quad_n = se_quad_n)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\bse_half_sd\\b)(?=[\\s\\S]*\\bse_quad_n\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(se_half_sd|se_quad_n|sd_base|n_base|p_treat) *(?:<-|=)(?!=)(?:[^\\n#]*;[^\\n#]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *\\1 *(?:<-|=)(?!=))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_half_sd *(?:<-|=)(?!=)(?=(?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(][^()#;\\n]*[)])*[)])*[)])*[)])*(?:;|#[^\\n]*|$|\\n))(?![^#;\\n]*sqrt[^#;\\n]*sqrt)(?![^#;\\n]*(?:[(] *\\*|\\* *[)]|[(] *[)]|[)] *[(]|(?:4|n_base|p_treat|[)]) *(?:4|n_base|p_treat|[(])))(?:(?=[^#;\\n]*sqrt *[(](?! *\\*)(?=[^#;\\n]*n_base)(?=[^#;\\n]*1 *- *p_treat)(?=[^#;\\n]*p_treat[^#;\\n]*p_treat)(?![^#;\\n]*(?:p_treat(?:[^#;\\n]*p_treat){2}|1 *- *p_treat[^#;\\n]*1 *- *p_treat|n_base[^#;\\n]*n_base|\\* *\\*))(?:n_base|p_treat|[(] *1 *- *p_treat *[)]|[()* ])+[)]) *(?:[(] *)?(?:(?:[(] *)?(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)]? *(?:/ *sqrt *[(][^#;\\n+/02-9]+[)]|\\* *[(]? *1 */ *sqrt *[(][^#;\\n+/02-9]+[)] *[)]?)|[(]? *1 */ *sqrt *[(][^#;\\n+/02-9]+[)] *[)]? *\\* *(?:[(] *)?(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)]?|(?:[(] *)?sd_base *[)]? */ *[(] *(?:2 *\\* *sqrt *[(][^#;\\n+/02-9]+[)]|sqrt *[(][^#;\\n+/02-9]+[)] *\\* *2) *[)]|[(]? *(?:[(] *)?sd_base *[)]? */ *sqrt *[(][^#;\\n+/02-9]+[)] *[)]? *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *[(] *(?:[(] *)?sd_base *[)]? */ *sqrt *[(][^#;\\n+/02-9]+[)] *[)]) *[)]?| *(?:[(] *)?2 *\\* *(?:[(] *)?(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)]? */ *sqrt *[(] *n_base *[)] *[)]?|(?=[^#;\\n]*sqrt *[(][^+\\n#;]*/ *(?:[(] *(?:n_base */ *2) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:n_base */ *2) *[)]|[(] *(?:0?\\.5 *\\* *n_base) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:0?\\.5 *\\* *n_base) *[)]|[(] *(?:n_base *\\* *0?\\.5) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:n_base *\\* *0?\\.5) *[)]|[(] *(?:(?:n_base *\\* *p_treat|p_treat *\\* *n_base)) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:(?:n_base *\\* *[(] *(?:1 *- *p_treat) *[)]|[(] *(?:1 *- *p_treat) *[)] *\\* *n_base)) *[)]|[(] *(?:(?:n_base *\\* *[(] *(?:1 *- *p_treat) *[)]|[(] *(?:1 *- *p_treat) *[)] *\\* *n_base)) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:(?:n_base *\\* *p_treat|p_treat *\\* *n_base)) *[)]) *[)] *(?:[)]|\\*)?) *(?:[(] *)?(?:(?:[(] *)?(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)]? *\\* *sqrt *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)]|sqrt *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)] *\\* *(?:[(] *)?(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)]?|sqrt *[(] *(?:[(]? *(?:[(] *(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)] *(?:\\^|\\*\\*) *2|[(]? *sd_base *(?:\\^|\\*\\*) *2 */ *4 *[)]?) */ *[(][^+#;\\n]*[)] *[)]? *\\+ *[(]? *(?:[(] *(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)] *(?:\\^|\\*\\*) *2|[(]? *sd_base *(?:\\^|\\*\\*) *2 */ *4 *[)]?) */ *[(][^+#;\\n]*[)] *[)]?|(?:[(] *(?:sd_base *(?:/ *2|\\* *0?\\.5)|0?\\.5 *\\* *sd_base) *[)] *(?:\\^|\\*\\*) *2|[(]? *sd_base *(?:\\^|\\*\\*) *2 */ *4 *[)]?) *\\* *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)]) *[)]) *[)]?)[ \\t]*(?:;|#[^\\n]*|$|\\n))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_quad_n *(?:<-|=)(?!=)(?=(?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(][^()#;\\n]*[)])*[)])*[)])*[)])*(?:;|#[^\\n]*|$|\\n))(?![^#;\\n]*sqrt[^#;\\n]*sqrt)(?![^#;\\n]*(?:[(] *\\*|\\* *[)]|[(] *[)]|[)] *[(]|(?:4|n_base|p_treat|[)]) *(?:4|n_base|p_treat|[(])))(?:(?=[^#;\\n]*sqrt *[(](?! *\\*)(?=[^#;\\n]*\\b4\\b)(?=[^#;\\n]*n_base)(?=[^#;\\n]*1 *- *p_treat)(?=[^#;\\n]*p_treat[^#;\\n]*p_treat)(?![^#;\\n]*(?:p_treat(?:[^#;\\n]*p_treat){2}|1 *- *p_treat[^#;\\n]*1 *- *p_treat|n_base[^#;\\n]*n_base|\\b4\\b[^#;\\n]*\\b4\\b|\\* *\\*))(?:4|n_base|p_treat|[(] *1 *- *p_treat *[)]|[()* ])+[)]) *(?:[(] *)?(?:(?:[(] *)?sd_base *[)]? *(?:/ *sqrt *[(][^#;\\n+/0235-9]+[)]|\\* *[(]? *1 */ *sqrt *[(][^#;\\n+/0235-9]+[)] *[)]?)|[(]? *1 */ *sqrt *[(][^#;\\n+/0235-9]+[)] *[)]? *\\* *(?:[(] *)?sd_base *[)]?) *[)]?| *(?:[(] *)?2 *\\* *(?:[(] *)?sd_base *[)]? */ *sqrt *[(] *[(]? *(?:4 *\\* *n_base|n_base *\\* *4) *[)]? *[)] *[)]?|(?=[^#;\\n]*sqrt *[(][^+\\n#;]*/ *(?:[(] *(?:2 *\\* *n_base) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:2 *\\* *n_base) *[)]|[(] *(?:n_base *\\* *2) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:n_base *\\* *2) *[)]|[(] *(?:[(]? *4 *\\* *n_base *[)]? */ *2) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:[(]? *4 *\\* *n_base *[)]? */ *2) *[)]|[(] *(?:[(]? *n_base *\\* *4 *[)]? */ *2) *[)] *[)]? *\\+ *[^+\\n#;]*/ *[(] *(?:[(]? *n_base *\\* *4 *[)]? */ *2) *[)]|(?=[^#;\\n]*1 *- *p_treat)(?![^#;\\n]*(?:\\b(4|n_base|p_treat)\\b(?:[^#;\\n]*\\b\\2\\b){2}|1 *- *p_treat[^#;\\n]*1 *- *p_treat))(?=[^+\\n#;]*\\b4\\b)(?=[^+\\n#;]*n_base)(?=[^+\\n#;]*p_treat)(?![^+\\n#;]*\\* *\\*)[(](?! *\\*)(?:4|n_base|p_treat|[(] *1 *- *p_treat *[)]|[()* ])+[)] *[)]? *\\+ *[^+\\n#;]*/ *(?=[^+\\n#;]*\\b4\\b)(?=[^+\\n#;]*n_base)(?=[^+\\n#;]*p_treat)(?![^+\\n#;]*\\* *\\*)[(](?! *\\*)(?:4|n_base|p_treat|[(] *1 *- *p_treat *[)]|[()* ])+[)]) *[)] *(?:[)]|\\*)?) *(?:[(] *)?(?:(?:[(] *)?sd_base *[)]? *\\* *sqrt *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)]|sqrt *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)] *\\* *(?:[(] *)?sd_base *[)]?|sqrt *[(] *(?:[(]? *[(]? *(?:[(] *)?sd_base *[)]? *(?:\\^|\\*\\*) *2 *[)]? */ *[(][^+#;\\n]*[)] *[)]? *\\+ *[(]? *[(]? *(?:[(] *)?sd_base *[)]? *(?:\\^|\\*\\*) *2 *[)]? */ *[(][^+#;\\n]*[)] *[)]?|[(]? *(?:[(] *)?sd_base *[)]? *(?:\\^|\\*\\*) *2 *[)]? *\\* *[(] *1 */ *[(][^+#;\\n]*[)] *\\+ *1 */ *[(][^+#;\\n]*[)] *[)]) *[)]) *[)]?)[ \\t]*(?:;|#[^\\n]*|$|\\n))[\\s\\S]*$","gate":true,"ok":"Exact match. Both expressions return 0.90, proving in R that halving spread matches quadrupling traffic.","no":"Use the equal-spread standard error formula with half the spread in the first line and four times the traffic in the second."}
::hint Use `sd_base / 2` as the spread for `se_half_sd`, keeping `n_base` and `p_treat` unchanged.
::hint For `se_quad_n`, keep `sd_base` unchanged and replace `n_base` with `4 * n_base` inside `sqrt()`.
::solution
```r
# Compare halving spread against quadrupling total traffic (50/50 split)
sd_base <- 90
n_base <- 10000
p_treat <- 0.5

se_half_sd <- (sd_base / 2) / sqrt(n_base * p_treat * (1 - p_treat))
se_quad_n <- sd_base / sqrt((4 * n_base) * p_treat * (1 - p_treat))
c(half_sd = se_half_sd, quad_n = se_quad_n)
#> half_sd  quad_n 
#>     0.9     0.9
```

=== step === concept
## How a Skewed Split Can Hide a Real Win

Now watch sample size and split interact on a 40,000-visitor test (with `sd = $90` and `lift = +$3.00`), enough to catch the lift clearly under a balanced split.

Again, `p_treat` holds four splits so R computes all four rows at once.

```r
# Check how skewing a 40,000-visitor test shifts SE and z
lift <- 3
sd_val <- 90
N <- 40000
p_treat <- c(0.50, 0.20, 0.10, 0.05)
se_vals <- sd_val / sqrt(N * p_treat * (1 - p_treat))
data.frame(
  split = c("50/50", "80/20", "90/10", "95/5"),
  se = round(se_vals, 2),
  z = round(lift / se_vals, 2)
)
#>   split   se    z
#> 1 50/50 0.90 3.33
#> 2 80/20 1.12 2.67
#> 3 90/10 1.50 2.00
#> 4  95/5 2.06 1.45
```

As the split skews from `50/50` to `90/10` to `95/5`, `z` slides from `3.33` to `2.00` (two-sided `p = 0.046`) down to **1.45** (two-sided `p = 0.146`), hiding a real win that `40,000` visitors would have caught. (In row 2, the exact `SE` is `$1.125`, which R's `round()` rounds to even as `1.12`.)

=== step === tryit
## Try It: Compute SE and z for a 90/10 Test

Complete `se_90` and `z_90` for Cedarline's `90/10` test on `40,000` visitors (`n_c = 36000`, `n_t = 4000`, `sd_val = 90`, `lift = 3`), then press **Check**. Use `sqrt()` and the two-sample standard error formula rather than typing the final numbers directly.

```r
# Compute SE and z for a 90/10 checkout test with 40,000 visitors
lift <- 3
sd_val <- 90
n_c <- 36000
n_t <- 4000

se_90 <- ____
z_90 <- ____
c(se = se_90, z = z_90)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*\\bse_90\\b)(?=[\\s\\S]*\\bz_90\\b)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(se_90|z_90|lift|sd_val|n_c|n_t|p_treat) *(?:<-|=)(?!=)(?:[^\\n#]*;[^\\n#]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *\\1 *(?:<-|=)(?!=))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_90 *(?:<-|=)(?!=)[^\\n#;]*\\bse_90\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *se_90 *(?:<-|=)(?!=))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_90 *(?:<-|=)(?!=)(?:[^\\n#]*;[^\\n#]*|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?) *p_treat *(?:<-|=)(?!=))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_90 *(?:<-|=)(?!=)(?=(?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(](?:[^()#;\\n]|[(][^()#;\\n]*[)])*[)])*[)])*[)])*(?:;|#[^\\n]*|$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:se_90 *(?:<-|=)(?!=)(?:(?=[^#;\\n]*/ *(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))(?!\\w))(?=[^#;\\n]*/ *(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))(?!\\w)) *(?:[(] *)?(?:sqrt *[(] *(?:[(]? *(?:[(] *)?(?:(?:[(] *)?(?:sd_val|90)(?: *[)])? *(?:\\^|\\*\\*) *2|(?:sd_val|90) *\\* *(?:sd_val|90)|8100)(?: *[)])? */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)]? *\\+ *[(]? *(?:[(] *)?(?:(?:[(] *)?(?:sd_val|90)(?: *[)])? *(?:\\^|\\*\\*) *2|(?:sd_val|90) *\\* *(?:sd_val|90)|8100)(?: *[)])? */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)]?|(?:[(] *)?(?:(?:[(] *)?(?:sd_val|90)(?: *[)])? *(?:\\^|\\*\\*) *2|(?:sd_val|90) *\\* *(?:sd_val|90)|8100)(?: *[)])? *\\* *[(] *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *\\+ *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)]|[(] *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *\\+ *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)] *\\* *(?:[(] *)?(?:(?:[(] *)?(?:sd_val|90)(?: *[)])? *(?:\\^|\\*\\*) *2|(?:sd_val|90) *\\* *(?:sd_val|90)|8100)(?: *[)])?) *[)]|(?:[(] *)?(?:sd_val|90)(?: *[)])? *\\* *sqrt *[(] *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *\\+ *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)]|sqrt *[(] *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *\\+ *1 */ *(?:(?:[(] *(?:n_c|36000) *[)]|(?:n_c|36000))|(?:[(] *(?:n_t|4000) *[)]|(?:n_t|4000))) *[)] *\\* *(?:[(] *)?(?:sd_val|90)(?: *[)])?)(?: *[)])?| *(?:[(] *)?(?:[(] *)?(?:sd_val|90)(?: *[)])? */ *sqrt *[(] *(?:(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000) *\\* *[(]? *(?:0?\\.10? *\\* *(?:0?\\.90?|[(] *1 *- *0?\\.10? *[)])|0?\\.90? *\\* *(?:0?\\.10?|[(] *1 *- *0?\\.90? *[)])|[(] *1 *- *0?\\.10? *[)] *\\* *0?\\.10?|[(] *1 *- *0?\\.90? *[)] *\\* *0?\\.90?|0?\\.09) *[)]?|[(]? *(?:0?\\.10? *\\* *(?:0?\\.90?|[(] *1 *- *0?\\.10? *[)])|0?\\.90? *\\* *(?:0?\\.10?|[(] *1 *- *0?\\.90? *[)])|[(] *1 *- *0?\\.10? *[)] *\\* *0?\\.10?|[(] *1 *- *0?\\.90? *[)] *\\* *0?\\.90?|0?\\.09) *[)]? *\\* *(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000)) *[)](?: *[)])?)[ \\t]*(?:;|#[^\\n]*|$|\\n)|p_treat *(?:<-|=)(?!=) *[(]? *(?:n_t|n_c) */ *[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)] *[)]?[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*se_90 *(?:<-|=)(?!=) *(?:[(] *)?(?:[(] *)?(?:sd_val|90)(?: *[)])? */ *sqrt *[(] *(?:(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000) *\\* *[(]? *(?:p_treat *\\* *[(] *1 *- *p_treat *[)]|[(] *1 *- *p_treat *[)] *\\* *p_treat) *[)]?|[(]? *(?:p_treat *\\* *[(] *1 *- *p_treat *[)]|[(] *1 *- *p_treat *[)] *\\* *p_treat) *[)]? *\\* *(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000)|[(] *(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000) *\\* *p_treat *[)] *\\* *[(] *1 *- *p_treat *[)]|[(] *(?:[(] *(?:n_c *\\+ *n_t|n_t *\\+ *n_c) *[)]|40000) *\\* *[(] *1 *- *p_treat *[)] *[)] *\\* *p_treat) *[)](?: *[)])?[ \\t]*(?:;|#[^\\n]*|$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*z_90 *(?:<-|=)(?!=) *(?:(?:[(] *)?(?:[(] *)?(?:lift|3)(?: *[)])? */ *(?:[(] *)?se_90(?: *[)])?(?: *[)])?|round *[(] *(?:[(] *)?(?:[(] *)?(?:lift|3)(?: *[)])? */ *(?:[(] *)?se_90(?: *[)])?(?: *[)])? *(?:, *(?:digits *= *)?\\d+ *)?[)])[ \\t]*(?:;|#[^\\n]*|$|\\n))[\\s\\S]*$","gate":true,"ok":"Well done. You get SE = 1.50 and z = 2.00, confirming that a 90/10 split barely clears 1.96 even with 40,000 visitors.","no":"First compute se_90 using the square root of the sum of each arm's squared spread divided by its visitor count, then compute z_90 as signal divided by SE."}
::hint For `se_90`, wrap the sum of Control's variance share and Treatment's variance share inside `sqrt()`.
::hint Once `se_90` is computed, divide `lift` by `se_90` to get `z_90`.
::solution
```r
# Compute SE and z for a 90/10 checkout test with 40,000 visitors
lift <- 3
sd_val <- 90
n_c <- 36000
n_t <- 4000

se_90 <- sqrt(sd_val^2 / n_c + sd_val^2 / n_t)
z_90 <- lift / se_90
c(se = se_90, z = z_90)
#>  se   z 
#> 1.5 2.0
```

=== step === quiz
## Check: Which Changes Increase Sensitivity?

Holding all other inputs fixed, select every change that raises `|z|` (makes a real +$3.00 lift easier to detect).

::multi-select {"correct":[1,3,4], "gate":true, "ok":"All three right. Smaller spread, larger total traffic, and a split closer to 50/50 each shrink SE and boost |z|.", "no":"Test each option against the equal-spread SE formula: sensitivity rises only when SE gets smaller."}
- Cut metric sd from $90 to $45
- Move the traffic split from 50/50 to 90/10
- Raise total visitors N from 10,000 to 40,000
- Move the traffic split from 80/20 to 50/50
- Lower total visitors N from 10,000 to 2,500
::hint Ask whether each change shrinks `SE` or grows `SE`.
::hint Remember that `p_treat * (1 - p_treat)` is largest at `50/50`, so moving toward `50/50` shrinks `SE`.

=== step === widget
## Putting Sensitivity to Work Before Launch

Before Cedarline restarts a checkout experiment, three quick checks protect the team from burning weeks of traffic on a noisy test:

::widget process-flow {"steps":[{"title":"Check spread (sd)","sub":"Wide swings bury small lifts inside a large SE."},{"title":"Balance the split","sub":"Stay near 50/50 so neither arm bottlenecks SE."},{"title":"Size traffic (N)","sub":"Remember halving sd matches quadrupling N."}]}

Recall that effective `50/50` sample size is `4 * p_treat * (1 - p_treat) * N` (`3,600` at `90/10` when `N = 10,000`).

=== step === quiz
## Fill in the Sensitivity Rule

Complete the core summary of how the three levers move the two-sample standard error.

::fill-blank {"gate":true, "prompt":"Holding lift fixed, cutting spread in ___ shrinks SE by the same factor as multiplying total traffic by ___, and when both arms have equal spread, a ___ split always gives the smallest SE for a given N.", "blanks":["half","four","50/50"], "bank":["half","four","two","50/50","90/10","eight"], "ok":"Exactly right. Those three facts sum up the mechanics of statistical sensitivity in two-sample A/B tests.", "no":"Check the square root on N: to match cutting sd by 2, N must grow by 2 squared. And p_treat times (1 - p_treat) peaks at the balanced split."}
::hint Because `N` sits under a square root, `sqrt(N)` must double to match cutting `sd` in half.
::hint Balanced traffic maximizes `p_treat * (1 - p_treat)`.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Kohavi, R., Tang, D., and Xu, Y. (2020). [Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing](https://experimentguide.com/). Official companion site for the Cambridge University Press book on A/B test design and sensitivity.
- NIST/SEMATECH. [e-Handbook of Statistical Methods, Section 1.3.5.3: Two-Sample t-Test for Equal Means](https://www.itl.nist.gov/div898/handbook/eda/section3/eda353.htm). Reference definitions for two-sample standard error and variance assumptions.
- Cetinkaya-Rundel, M., and Hardin, J. [Introduction to Modern Statistics, Chapter 20: Inference for Comparing Two Independent Means](https://openintro-ims.netlify.app/inference-two-means). Clear walkthrough of comparing two group means and standard error structure.
- R Core Team. [R Manual: sd Standard Deviation Documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/sd.html). Official specification of R's sample standard deviation calculation.

=== step === complete
## Lesson Complete

You can now explain how metric spread (`sd`), total sample size (`N`), and traffic split shape the two-sample standard error and `z`-statistic for a fixed lift. You also computed each effect in R to verify why halving spread matches quadrupling traffic and why `50/50` minimizes noise when both arms have equal spread.

Next up in the course, you will see how triggering isolates the visitors who actually saw a change so unaffected traffic stops diluting your lift and adding noise.
