---
title: "Estimation and the Bootstrap Lesson 4: Fisher Information and the Cramer-Rao Bound"
post_type: "LESSON"
curriculum_id: "4.20.4"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "4"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_next: "Two-Bootstrap-Intervals-and-When-They-Differ.html"
course_prev: "Matching-Moments-to-Estimate-a-Parameter.html"
catalog_blurb: "Learn to read a likelihood curve's sharpness as Fisher information, and its floor."
description: "Measure log-likelihood curvature as Fisher information in R and verify the Cramer-Rao lower bound for unbiased estimators by simulation."
keywords: "fisher information, cramer-rao lower bound, log-likelihood curvature, second derivative, finite difference, binomial variance floor, r simulation"
---

=== step === cover
## Fisher Information and the Cramer-Rao Bound

<img src="www/lesson-scenes/How-Much-Information-a-Sample-Carries.svg" alt="Flat vector illustration of a terracotta nursery seed tray with ten soil cells, three green sprouts, a wooden plant marker, and four loose seeds" class="lesson-scene-img">

A nursery tests heirloom tomato seeds in trays. In a small tray, 3 of 10 seeds sprout.

In a larger tray, 12 of 40 seeds sprout. Both trays give the exact same estimate: a 30% germination rate (`p = 0.30`).

Yet nobody trusts 10 seeds as much as 40. How do you put a single number on how tightly a sample pins down `p`, and what is the smallest error bar any unbiased estimator can ever reach?

- Read a log-likelihood curve's sharpness as **Fisher information**, computed two ways in R.
- Verify the **Cramer-Rao lower bound** by testing three unbiased estimators in simulation.

=== step === concept
## Same Estimate, Different Evidence

Suppose a nursery runs three seed trials, all landing on a 30% sprout rate:

- Small tray: `n = 10` seeds, `k = 3` sprouts.
- Medium tray: `n = 40` seeds, `k = 12` sprouts.
- Bench trial: `n = 160` seeds, `k = 48` sprouts.

Plot all three log-likelihood curves on one shared scale, each shifted so its peak sits at zero. Every peak marks `p = 0.30`, yet the curves bend away at wildly different speeds.

<img src="www/lesson-diagrams/How-Much-Information-a-Sample-Carries/peak-curvature.svg" alt="Three binomial log-likelihood curves centered at p = 0.30 on a shared axis, showing much steeper drops at p = 0.40 as n increases from 10 to 40 to 160" class="lesson-diagram">

Test a competing guess, `p = 0.40`, in R using `dbinom(..., log = TRUE)`. The bigger the sample, the harder the curve rejects `0.40`.

```r
# Log-likelihood drop when shifting from 0.30 to 0.40 across three tray sizes
ll_drop <- function(n, k, p_alt = 0.40) {
  dbinom(k, n, p_alt, log = TRUE) - dbinom(k, n, k / n, log = TRUE)
}
drops <- c(n10 = ll_drop(10, 3), n40 = ll_drop(40, 12), n160 = ll_drop(160, 48))
round(drops, 2)
#>   n10   n40  n160
#> -0.22 -0.86 -3.46
```

At `p = 0.40`, the drop grows from `-0.22` (`n = 10`) to `-0.86` (`n = 40`) to `-3.46` (`n = 160`). Before rounding, each 4x increase in seed count produces a 4x deeper log-likelihood penalty.

=== step === quiz
## Predict the Drop at 320 Seeds

A fourth bench trial plants `n = 320` seeds and sees `k = 96` sprouts (still 30%). Remember the drops you just saw: `-0.22` at `n = 10`, `-0.86` at `n = 40`, and `-3.46` at `n = 160`.

::predict {"correct":2, "gate":true, "code":"ll_drop(320, 96, p_alt = 0.40)", "ok":"Right. Doubling n from 160 to 320 doubles the log-likelihood drop, from -3.46 to -6.91 (exact doubling before rounding). Information adds linearly with every extra seed.", "no":"Look at the jump from n = 40 (-0.86) to n = 160 (-3.46). Multiplying n by 4 multiplied the drop by 4."}
- About -4.89 (1.41 times deeper, scaling with the square root of n)
- About -6.91 (2 times deeper, scaling linearly with n)
- About -13.82 (4 times deeper, scaling with n squared)
- About -3.46 (unchanged because the rate is still 0.30)
::hint Compare `-0.86` at `n = 40` with `-3.46` at `n = 160`: `4 * -0.86` is `-3.44`.
::hint Now double `n` once more, from 160 to 320.

=== step === concept
## Curvature Measures Sharpness

Checking `p = 0.40` worked, yet `0.40` was arbitrary. Instead, measure bending right at the peak.

At the peak, the slope (first derivative) is zero for every tray size. Because the curve bends downward, its second derivative is negative; flipping the sign gives **Fisher information**, written `I(p)`.

Let `p_hat = k / n` be the sample estimate (`0.30`) and `ll(p)` be the binomial log-likelihood at `p`. Stepping left and right by a tiny nudge `h = 1e-4` gives:

- Right slope: `(ll(p_hat + h) - ll(p_hat)) / h`.
- Left slope: `(ll(p_hat) - ll(p_hat - h)) / h`.
- Negative slope-change rate: `-(ll(p_hat + h) - 2 * ll(p_hat) + ll(p_hat - h)) / h^2`.

The code checks `slope` with the symmetric two-sided difference `(ll(p_hat + h) - ll(p_hat - h)) / (2 * h)`, plus `info_num`, at `p_hat = 0.30` (`n = 40`, `k = 12`).

```r
# Numeric slope and negative curvature at the peak for n = 40, k = 12
n <- 40
k <- 12
p_hat <- k / n
h <- 1e-4
ll <- function(p) dbinom(k, n, p, log = TRUE)
slope <- (ll(p_hat + h) - ll(p_hat - h)) / (2 * h)
info_num <- -(ll(p_hat + h) - 2 * ll(p_hat) + ll(p_hat - h)) / h^2
round(c(slope = slope, info_num = info_num), 2)
#>    slope info_num
#>     0.00   190.48
```

Here `slope = 0.00` confirms the peak is flat, and `info_num = 190.48` is the 40-seed tray's sharpness score.

=== step === concept
## The Exact Binomial Formula
::prose-only derives the exact closed-form binomial Fisher information right before comparing three rates in R

You do not always need finite differences. Start with the binomial log-likelihood:

`ll(p) = log(choose(n, k)) + k * log(p) + (n - k) * log(1 - p)`

Here `log(choose(n, k))` is a constant counting factor that drops out when differentiating with respect to `p`. Taking the negative second derivative gives:

`-ll''(p) = k / p^2 + (n - k) / (1 - p)^2`

That formula leads to two closely linked versions of **Fisher information**:

- **Observed information** plugs `k = n * p_hat` into `-ll''(p)` at your sample estimate `p_hat`.
- **Expected Fisher information** replaces `k` with the expected sprout count `E[k] = n * p` at the true `p`.

Both simplify to `I(p) = n / (p * (1 - p))`. Plug in our 40-seed tray at `p = 0.30`: `40 / (0.30 * 0.70) = 190.5`, matching `190.48` from finite differences.

=== step === concept
## Why the Rate p Changes Information
::prose-only compares Fisher information across three true rates directly in R

Why does `p * (1 - p)` sit in the denominator? Compare three true rates across 40 seeds below, where `paste0()` joins `"p="` onto each value for clean labels.

```r
# Exact binomial Fisher information across three true rates at n = 40
n <- 40
p_vals <- c(0.1, 0.3, 0.5)
info_exact <- n / (p_vals * (1 - p_vals))
names(info_exact) <- paste0("p=", p_vals)
round(info_exact, 1)
#> p=0.1 p=0.3 p=0.5
#> 444.4 190.5 160.0
```

At `p = 0.50`, outcomes are hardest to predict (`p * (1 - p) = 0.25`), giving the lowest information (`160.0`). Our tray at `p = 0.30` scores `190.5`, while rare sprouts at `p = 0.10` jump to `444.4`.

=== step === quiz
## Match Each Idea to Its Meaning

Connect each piece from the binomial log-likelihood curve to what it tells you.

::match {"gate":true, "prompt":"Match each term on the left to its meaning on the right:", "pairs":[["Slope at the peak","Zero for every sample size"],["Negative second derivative","Positive sharpness, called Fisher information"],["p = 0.50 at fixed n","Lowest information per observation"],["p = 0.10 at fixed n","Highest information of the three (at fixed n)"]], "ok":"Every pair matches. A flat slope finds the peak, negative curvature scores its sharpness, and rates near 0 or 1 carry more information per trial than 0.50.", "no":"Check the signs and the denominator p * (1 - p): it is largest at p = 0.50, making I(p) smallest there."}
::hint The first derivative flattens out at the very top of every smooth peak.
::hint Dividing `n` by a smaller `p * (1 - p)` makes `I(p)` larger.

=== step === widget
## Explore Curvature as Sample Size Grows

The interactive curve below plots coin flips with the same 3-in-10 rate (`p = 0.30`) as our seed trays. Every number matches the binomial formulas you just ran.

Drag sample size `n` from 10 to 320 and read **observed information** and **standard error** (`1 / sqrt(I)`, previewing the floor formalized two slides ahead).

The horizontal axis auto-zooms to frame up to ~4 standard errors on each side of `0.30`, clipped above `0` on the left for small `n`.

Watch the **x-axis tick labels pull closer together**, information double when `n` doubles, and the dashed parabola (a symmetric quadratic curve matching the peak's sharpness) merge onto the solid curve.

::widget likelihood-curve {"model":"bern","n":40}

=== step === quiz
## Complete the Information Rule

Lock in the three rules connecting the curve, sample size, and standard error.

::fill-blank {"gate":true, "prompt":"At the peak of a log-likelihood curve, the slope is ___. Doubling n ___ Fisher information, and taking one over the square root of I(p) gives the ___.", "blanks":["zero","doubles","standard error"], "bank":["zero","doubles","standard error","negative","quadruples","bias"], "ok":"Exact match. Zero slope marks the peak, information grows linearly with n, and 1 / sqrt(I(p)) translates curvature into standard error.", "no":"Check each slot: the curve is flat at its peak, each extra seed adds equal curvature, and SE shrinks with 1 / sqrt(I)."}
::hint What happens to the observed information readout when you slide `n` from 40 to 80?
::hint Notice how the widget computes `standard error` directly from `observed information`.

=== step === concept
## The Variance Floor: Cramer-Rao Lower Bound

Now ask the natural payoff question: if Fisher information measures how sharply data pin down `p`, what is the tightest variance **any unbiased estimator** can achieve?

For smooth models whose possible outcomes do not shift with `p`, the **Cramer-Rao lower bound (CRLB)** sets an unbeatable floor:

- Variance floor: `Var(T) >= 1 / I(p)`
- Standard error floor: `SE(T) >= 1 / sqrt(I(p))`

Here `T` is any unbiased estimator of `p`, meaning its long-run average equals `p`.

Plugging in `I(p) = n / (p * (1 - p))` flips the fraction into the classic proportion variance formula: `p * (1 - p) / n`.

Verify the numbers for `n = 40` and `p = 0.30`. They match the `0.0725` standard error shown in the interactive curve.

```r
# Cramer-Rao variance floor and minimum standard error for n = 40, p = 0.30
n <- 40
p <- 0.30
info <- n / (p * (1 - p))
crlb <- 1 / info
c(info = round(info, 1), crlb = round(crlb, 5), min_se = round(sqrt(crlb), 4))
#>      info      crlb    min_se
#> 190.50000   0.00525   0.07250
```

For the 40-seed tray, Fisher information is `190.5`, locking the smallest possible variance at `crlb = 0.00525`. Its square root gives `min_se = 0.0725`, a standard error floor of roughly 7.3 percentage points.

=== step === concept
## Three Unbiased Estimators on Trial

So far we tracked the total sprout count `k`. To test uneven weights, switch to 40 individual `0/1` seeds (`size = 1`), where `1` means sprouted.

Compare three unbiased ways to estimate `p = 0.30` from the same 40 seeds:

- **Full proportion (`full`):** equal weight (`1/40`) on all 40 seeds.
- **Uneven weights (`weighted`):** weights the first 20 seeds three times as heavily as the last 20.
- **Half tray (`half`):** averages only the first 20 seeds, ignoring the rest.

Normalizing `w <- w / sum(w)` keeps `weighted` unbiased because the weights sum to `1`. For independent seeds, multiplying a seed by weight `w` multiplies its variance by `w^2`, so `Var(sum(w * x)) = sum(w^2) * p * (1 - p)`.

Equal weights give `40 * (1/40)^2 = 1/40 = 0.025`, while uneven `3:1` weights give `20 * (3/80)^2 + 20 * (1/80)^2 = 1/32 = 0.03125`, a `1.25x` variance jump.

```r
# Verify normalized weights and exact theoretical variances for n = 40, p = 0.30
n <- 40
p <- 0.30
w <- c(rep(3, 20), rep(1, 20))
w <- w / sum(w)
crlb <- p * (1 - p) / n
exact_var <- c(full = crlb, weighted = sum(w^2) * p * (1 - p), half = p * (1 - p) / 20)
round(c(sum_w = sum(w), sum_w2 = sum(w^2), exact_var), 5)
#>    sum_w   sum_w2     full weighted     half
#>  1.00000  0.03125  0.00525  0.00656  0.01050
```

All weights sum to `1.00000`, keeping `weighted` unbiased, while `sum_w2 = 0.03125` pushes its exact variance to `0.00656` (25% above `0.00525`). Using only 20 seeds doubles the floor to `0.01050`.

=== step === concept
## Verify the Floor in 10,000 Trials

Now test those theoretical numbers against 10,000 simulated 40-seed trays (`p = 0.30`).

<img src="www/lesson-diagrams/How-Much-Information-a-Sample-Carries/crlb-floor.svg" alt="Horizontal bar chart comparing exact and simulated variances of three unbiased estimators against the Cramer-Rao lower bound wall at 0.00525 for n = 40 and p = 0.30" class="lesson-diagram">

In the code below, `sum(w * x)` computes the weighted average, `rowMeans(sims)` averages each row, and `apply(sims, 1, var)` takes variance across each row (margin `1`) of the 3-by-10,000 matrix.

```r
# Simulate 10,000 trays of 40 individual 0/1 seeds (p = 0.30)
set.seed(42)
n <- 40
p <- 0.30
w <- c(rep(3, 20), rep(1, 20))
w <- w / sum(w)
sims <- replicate(10000, {
  x <- rbinom(n, size = 1, prob = p)
  c(full = mean(x), weighted = sum(w * x), half = mean(x[1:20]))
})
exact_var <- c(full = p * (1 - p) / n, weighted = sum(w^2) * p * (1 - p), half = p * (1 - p) / 20)
round(rbind(mean = rowMeans(sims), sim_var = apply(sims, 1, var), exact_var = exact_var), 5)
#>              full weighted    half
#> mean      0.30045  0.30107 0.30168
#> sim_var   0.00518  0.00649 0.01036
#> exact_var 0.00525  0.00656 0.01050
```

All three `mean` values sit right near `0.30`, confirming zero bias. Simulated variances (`sim_var`) track `exact_var`: `full` (`0.00518` vs `0.00525`), `weighted` (`0.00649` vs `0.00656`), and `half` (`0.01036` vs `0.01050`).

The tiny dip of `0.00518` below `0.00525` is just sampling noise across 10,000 runs, not a breach of the bound.

=== step === quiz
## Check What the Bound Guarantees

Based on the simulation and the Cramer-Rao inequality `Var(T) >= 1 / I(p)`, which statements are true?

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on. The sample proportion hits the exact floor p * (1 - p) / n, and tilting weights keeps an estimator unbiased while pushing its variance strictly above the bound.", "no":"Recheck the weighted estimator row: it used all 40 seeds, stayed unbiased, and still jumped from 0.00525 to 0.00656. Also, quadrupling n cuts the variance floor by 4, not 2."}
- The equal-weight sample proportion reaches the exact Cramer-Rao floor `p * (1 - p) / n`.
- Any unbiased estimator that uses all 40 observations automatically hits the Cramer-Rao bound.
- Weighting the first 20 seeds 3:1 over the last 20 leaves the estimate unbiased but raises its variance above the floor.
- Quadrupling the sample size cuts the Cramer-Rao variance floor in half.
::hint Compare `weighted` (`0.00656`) with `full` (`0.00525`) on the bar chart.
::hint If `I(p)` quadruples when `n` quadruples, what happens to `1 / I(p)`?

=== step === tryit
## Compute Information and the Floor Yourself

A new seed tray plants `n = 80` seeds and sees `k = 16` sprouts (`p_hat = 0.20`). Finish the starter code to assign three objects:

- `info_num`: numeric negative second derivative of `ll` at `p_hat` using step `h`.
- `info_exact`: closed-form binomial Fisher information at `p_hat`.
- `crlb`: the Cramer-Rao lower bound from either information value.

Run your code to confirm both information calculations agree and inspect the resulting variance floor.

```r
# Compute numeric Fisher info, exact info, and the CRLB for 16 sprouts in 80 seeds
n <- 80
k <- 16
p_hat <- k / n
h <- 1e-4
ll <- function(p) dbinom(k, n, p, log = TRUE)
p_hat
```

::check {"regex":"(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*info_num[ \\t]*(?:<-|=(?!=))[ \\t]*(?:-[ \\t]*[(][ \\t]*(?:(?:ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*(?:-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)]|[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)])|ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*(?:-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)]|[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)]))|[(][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[)][ \\t]*-[ \\t]*[(][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w))[ \\t]*[)]|(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w)))|-[ \\t]*[(][ \\t]*[(][ \\t]*(?:(?:ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*(?:-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)]|[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)])|ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*(?:-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)]|[+][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)]))|[(][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*[)][ \\t]*-[ \\t]*[(][ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w))[ \\t]*[)]|(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w)))[ \\t]*[)]|[(][ \\t]*2[ \\t]*\\*[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[)][ \\t]*(?:-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)]|-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*-[ \\t]*h[ \\t]*[)][ \\t]*-[ \\t]*ll[(][ \\t]*p_hat[ \\t]*[+][ \\t]*h[ \\t]*[)])[ \\t]*[)][ \\t]*/[ \\t]*(?:[(][ \\t]*(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w))[ \\t]*[)]|(?:h\\^2(?![0-9])|h\\*\\*2(?![0-9])|h[ \\t]*\\*[ \\t]*h(?![ \\t]*\\*[ \\t]*h|\\w)))))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*info_exact[ \\t]*(?:<-|=(?!=))[ \\t]*(?:n[ \\t]*/[ \\t]*[(][ \\t]*(?:p_hat[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)][ \\t]*\\*[ \\t]*p_hat|p_hat[ \\t]*-[ \\t]*p_hat\\^2)[ \\t]*[)]|n[ \\t]*/[ \\t]*p_hat[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)]|n[ \\t]*/[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)][ \\t]*/[ \\t]*p_hat))(?=[\\s\\S]*(?:^|[\\n;])[ \\t]*crlb[ \\t]*(?:<-|=(?!=))[ \\t]*(?:1[ \\t]*/[ \\t]*(?:info_exact|info_num)|[(]?[ \\t]*(?:p_hat[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p_hat[ \\t]*[)][ \\t]*\\*[ \\t]*p_hat)[ \\t]*[)]?[ \\t]*/[ \\t]*n))", "gate":true, "ok":"Nailed it. Both formulas give I(0.20) = 500, so the Cramer-Rao variance floor is 1 / 500 = 0.002 (minimum standard error about 0.0447).", "no":"Check all three assignments: keep the minus sign and h^2 divisor in info_num, divide n by p_hat * (1 - p_hat) in info_exact, and invert information for crlb."}
::hint For `info_num`, take `-(ll(p_hat + h) - 2 * ll(p_hat) + ll(p_hat - h)) / h^2`.
::hint Remember to put parentheses around `p_hat * (1 - p_hat)` in `info_exact`, then set `crlb <- 1 / info_exact`.
::solution
```r
# Compute numeric Fisher info, exact info, and the CRLB for 16 sprouts in 80 seeds
n <- 80
k <- 16
p_hat <- k / n
h <- 1e-4
ll <- function(p) dbinom(k, n, p, log = TRUE)

info_num <- -(ll(p_hat + h) - 2 * ll(p_hat) + ll(p_hat - h)) / h^2
info_exact <- n / (p_hat * (1 - p_hat))
crlb <- 1 / info_exact
c(info_num = round(info_num, 1), info_exact = round(info_exact, 1), crlb = crlb)
#>   info_num info_exact       crlb
#>      5e+02      5e+02      2e-03
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R documentation: The Binomial Distribution (dbinom, rbinom)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html)
- [Penn State STAT 415: Introduction to Mathematical Statistics](https://online.stat.psu.edu/stat415/)
- [Wikipedia: Fisher information](https://en.wikipedia.org/wiki/Fisher_information)
- [Wikipedia: Cramer-Rao bound](https://en.wikipedia.org/wiki/Cram%C3%A9r%E2%80%93Rao_bound)

=== step === complete
## You Can Read a Curve's Sharpness

You can now turn a log-likelihood curve's negative curvature into **Fisher information** in R, both numerically with finite differences and exactly with `n / (p * (1 - p))`.

You also verified the **Cramer-Rao lower bound** (`1 / I(p)`) by simulation, seeing why the equal-weight proportion hits the variance floor while discarding data or tilting weights stays strictly above it.

Next up, you will switch from theoretical variance floors to building bootstrap confidence intervals from the data itself.
