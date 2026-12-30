---
title: "Estimation and the Bootstrap Lesson 4: Fisher Information and the Cramer-Rao Bound"
description: "Read log-likelihood peak curvature as Fisher information, compute MLE standard errors, and verify the Cramer-Rao lower bound in base R."
catalog_blurb: "Read peak curvature as Fisher information and verify the variance floor."
post_type: "LESSON"
curriculum_id: "4.20.4"
course_id: "res-estimation"
course_title: "Estimation and the Bootstrap"
course_lesson: "4"
course_total: "7"
course_landing: "Estimation-and-the-Bootstrap-Course.html"
course_prev: "Matching-Moments-to-Estimate-a-Parameter.html"
course_next: "Two-Bootstrap-Intervals-and-When-They-Differ.html"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "12"
---

=== step === cover

## Fisher Information and the Cramer-Rao Bound

<img src="www/lesson-scenes/How-Much-Information-a-Sample-Carries.svg" alt="Two identical solar streetlamps showing the same one-in-four fault rate: the left lamp audited across 20 lamps casts a wide hazy tan beam, while the right lamp audited across 200 lamps casts a narrow focused amber beam." class="lesson-scene-img">

A city lighting crew tests new solar streetlamps after dusk to see how often a lamp fails overnight.

One week a crew checks 20 lamps and finds 5 out. The next week they check 200 lamps and find 50 out. Both checks land on the exact same estimate: one faulty lamp in four.

What separates an estimate backed by 20 lamps from one backed by 200?

=== step === concept

## Same Estimate, Different Peak

Both audits give the same fault-rate estimate, `0.25`. To see why 200 lamps pin it down far more tightly than 20, we draw both log-likelihood curves and shift them vertically so their peaks sit together at `0`.

<img src="www/lesson-diagrams/How-Much-Information-a-Sample-Carries/sharp-vs-flat-peak.svg" alt="Relative log-likelihood curves for 5 of 20 lamps (flat amber curve) and 50 of 200 lamps (sharp emerald curve), both peaking at p = 0.25. At a drop of 2 units below the peak, the 20-lamp curve spans 0.10 to 0.47 while the 200-lamp curve spans only 0.19 to 0.31." class="lesson-diagram">

Shifting both peaks to `0` puts them on the same drop scale. Look at the dashed horizontal line, a fixed two-unit drop ruler below the peak: the 20-lamp curve stays above it from `0.10` to `0.47`, while the 200-lamp curve drops below it outside `0.19` to `0.31`.

A **sharp peak** means nearby wrong guesses score much worse, so the data rule them out fast. A **flat peak** leaves a wide range of guesses looking plausible.

=== step === concept

## Measuring Bend With Three Points

Let `n` be the number of lamps checked, `k` the faulty lamps found, and `p_hat = k / n` the sample peak (`0.25` in both audits). Write `ell(p)` (short for log-likelihood) for the curve scoring each candidate fault rate `p`.

We measure how sharply `ell(p)` bends down at `p_hat = 0.25` by stepping a tiny amount `h = 0.01` left and right:

| Audit | `ell(0.24) - peak` | Peak at `0.25` | `ell(0.26) - peak` |
|---|---|---|---|
| `n = 20, k = 5` | `-0.0054` | `0.0000` | `-0.0052` |
| `n = 200, k = 50` | `-0.0543` | `0.0000` | `-0.0524` |

At the same tiny step away from `0.25`, the 200-lamp curve drops ten times farther than the 20-lamp curve.

Walk through the `n = 20` arithmetic directly: add the left drop and right drop, `(-0.0054) + (-0.0052) = -0.0106`, flip the minus sign positive (`+0.0106`), and divide by `h^2 = 0.0001` to get `106` (or `106.7` using unrounded drops).

We divide by `h^2` because curvature takes two divisions by `h`: dividing height change by `h` gives slope, and dividing the change in slope by `h` measures how fast that slope bends. That keeps the score stable as `h` shrinks.

=== step === concept

## Observed Fisher Information

Adding the left drop and right drop together gives `(ell(p_hat + h) - ell(p_hat)) + (ell(p_hat - h) - ell(p_hat))`, which simplifies cleanly to `ell(p_hat + h) - 2 * ell(p_hat) + ell(p_hat - h)`.

<img src="www/lesson-diagrams/How-Much-Information-a-Sample-Carries/peak-downward-bend.webp" alt="A smooth emerald arch resting on a tan bar, with a charcoal dot at the peak on a horizontal dashed line and two lower amber dots beneath downward arrows." data-caption="Both side points sit below the peak dot, making the second difference negative until the leading minus sign flips it positive." class="lesson-intuition-img">

Putting the sign flip and division by `h^2` in place gives the compact three-point curvature formula:

`-(ell(p_hat + h) - 2 * ell(p_hat) + ell(p_hat - h)) / h^2`

Because a peak bends downward, the bracket is negative; the leading minus sign flips it positive. That positive sharpness score at the sample peak is the **observed Fisher information**, written `I_obs`. Using unrounded drops with `h = 0.01`, the 20-lamp audit gives about `106.7`, and the 200-lamp audit gives about `1067.3`.

=== step === quiz

## Quick Check: Sharpness and Sign

Suppose two audits both peak at `p_hat = 0.25`, and you evaluate `ell(p)` at `p_hat - h`, `p_hat`, and `p_hat + h`. What does the leading minus sign in `-(ell(p_hat + h) - 2 * ell(p_hat) + ell(p_hat - h)) / h^2` accomplish?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right! A peak sits above its left and right neighbors, so the second difference is negative; the leading minus sign turns downward bend into a positive information score.", "no":"Compare the height at the peak to the two lower neighbors: ell(p_hat + h) and ell(p_hat - h) are both smaller than ell(p_hat)."}
- It centers the peak vertically at zero so curves share one scale.
- It flips the negative downward bend at a peak into a positive sharpness score.
- It converts a fault probability into a count of faulty lamps.
::hint Remember that at a maximum, both neighbor points sit lower than the peak point.

=== step === concept

## Computing Observed Information in R

Now let us compute that same observed information in R instead of by hand. In R, `function(p, k, n)` defines a reusable rule taking a candidate rate `p`, observed faults `k`, and lamps tested `n`. Setting `log = TRUE` inside `dbinom()` returns the exact log-likelihood value directly.

We shrink `h` from `0.01` to `0.001` so the three-point bend hugs the peak even more tightly:

```r
# Observed Fisher information for 20 and 200 solar streetlamps
ell_binom <- function(p, k, n) dbinom(k, size = n, prob = p, log = TRUE)
p_hat <- 0.25
h <- 0.001
I_20 <- -(ell_binom(p_hat + h, 5, 20) - 2 * ell_binom(p_hat, 5, 20) +
  ell_binom(p_hat - h, 5, 20)) / h^2
I_200 <- -(ell_binom(p_hat + h, 50, 200) - 2 * ell_binom(p_hat, 50, 200) +
  ell_binom(p_hat - h, 50, 200)) / h^2
print(c(I_20 = round(I_20, 2), I_200 = round(I_200, 2)))
#>    I_20   I_200
#>  106.67 1066.67
```

The 20-lamp audit carries a curvature score of `106.67`, while the 200-lamp audit carries `1066.67` (shrinking `h` to `0.001` tightened `1067.3` to `1066.67`). Ten times as many lamps produce ten times as much curvature at the peak.

=== step === quiz

## Quick Check: Sharpness and Sample Size

::fill-blank {"gate":true, "prompt":"At a smooth peak, a ___ log-likelihood curve gives a larger observed Fisher information, and multiplying the sample size by 10 multiplies the information by ___.", "blanks":["sharper","10"], "bank":["sharper","flatter","10","100"], "ok":"Exactly right. Peak sharpness equals curvature, and Fisher information grows linearly with sample size n.", "no":"Look at the two streetlamp outputs: 20 lamps gave 106.67 and 200 lamps gave 1066.67."}
::hint Check whether 1066.67 is 10 times or 100 times larger than 106.67.

=== step === concept

## The Closed Form and Expected Information

For single yes/no (Bernoulli) trials or Binomial counts, taking the negative second derivative with calculus produces a clean shortcut: `n / (p * (1 - p))`. Let us test it on `n = 20` and `n = 200` at `p_hat = 0.25`.

For 20 lamps: `0.25 * 0.75 = 0.1875`, and `20 / 0.1875 = 106.67`. For 200 lamps: `200 / 0.1875 = 1066.67`.

```r
# Compare closed-form Fisher information to observed curvature
n_small <- 20
n_large <- 200
p_hat <- 0.25
print(c(
  small = round(n_small / (p_hat * (1 - p_hat)), 2),
  large = round(n_large / (p_hat * (1 - p_hat)), 2)
))
#>   small   large
#>  106.67 1066.67
```

Both numbers match our three-point R curvature to two decimals (`106.67` and `1066.67`).

If you ran many fresh audits at true fault rate `p`, each draw's count `k` would vary, shifting `I_obs` slightly. **Expected Fisher information**, written `I(p) = n / (p * (1 - p))`, averages curvature at true `p` across all possible samples (where on average `k = n * p` lamps fail), depending only on true `p` and `n`.

**Observed Fisher information** evaluates curvature at the sample peak `p_hat`. For Binomial counts, plugging `p_hat` into the closed form matches `I_obs` identically.

=== step === concept

## Where Information Is Flattest and Sharpest

Hold the audit size fixed at `n = 20` lamps and plug in three different fault rates: `0.05`, `0.25`, and `0.50`. Notice how `p * (1 - p)` changes the denominator.

```r
# Fisher information across three fault rates at fixed n = 20
n <- 20
rates <- c(0.05, 0.25, 0.50)
info <- n / (rates * (1 - rates))
print(data.frame(p = rates, I_p = round(info, 2)))
#>      p    I_p
#> 1 0.05 421.05
#> 2 0.25 106.67
#> 3 0.50  80.00
```

At `p = 0.50`, each lamp is a pure coin flip, the least predictable outcome possible, so information drops to its minimum (`80.00`). At `p = 0.05`, almost every lamp behaves the same way, so a single fault tells you far more (`421.05`).

One boundary rule applies: this smooth-peak formula requires an interior parameter (`0 < p < 1`). If `0` of `20` lamps fail (or all `20` fail), `p * (1 - p)` hits zero and there is no two-sided peak.

=== step === quiz

## Predict the Information Output

What does this R expression print?

::predict {"correct":3, "gate":true, "code":"n <- 100\np <- 0.5\nn / (p * (1 - p))", "ok":"Spot on! p times (1 - p) is 0.25, and dividing 100 by 0.25 multiplies by 4, giving 400.", "no":"First compute 0.5 times (1 - 0.5), which is 0.25, then divide 100 by 0.25."}
- 25
- 100
- 400
::hint Remember that dividing by 0.25 is the same as multiplying by 4.

=== step === concept

## Turning Information Into a Standard Error

Start from the familiar Binomial variance `p_hat * (1 - p_hat) / n` (the square of the Binomial standard error). Flipping it upside down shows it is literally the reciprocal `1 / (n / (p_hat * (1 - p_hat))) = 1 / I_obs`.

Let us compare `1 / sqrt(I_obs)` against the textbook Binomial standard error `sqrt(p_hat * (1 - p_hat) / n)` on both streetlamp audits:

```r
# Convert Fisher information into the MLE standard error
n_vals <- c(20, 200)
p_hat <- 0.25
I_vals <- n_vals / (p_hat * (1 - p_hat))
se_from_info <- 1 / sqrt(I_vals)
se_textbook <- sqrt(p_hat * (1 - p_hat) / n_vals)
print(data.frame(
  n = n_vals,
  I_obs = round(I_vals, 2),
  se_info = round(se_from_info, 4),
  se_formula = round(se_textbook, 4)
))
#>     n   I_obs se_info se_formula
#> 1  20  106.67  0.0968     0.0968
#> 2 200 1066.67  0.0306     0.0306
```

At `n = 20`, the standard error is `0.0968` (about 9.7 percentage points). At `n = 200`, it shrinks to `0.0306` (about 3.1 percentage points), and both columns agree to four decimals.

Because `1 / I_obs` sits on the variance scale, taking its square root gives the **MLE standard error**: `1 / sqrt(I_obs)`. Notice the scaling trap: multiplying `n` by `10` multiplies information by `10`, but shrinks the standard error by `sqrt(10)` (about `3.16`), not by `10`.

=== step === tryit

## Your Turn: Curvature and Standard Error

A third lighting crew checks `n = 80` solar streetlamps and finds `k = 20` faulty lamps (`p_hat = 0.25`). The log-likelihood function `ell(p)` and step size `h = 0.001` are ready below.

Replace the two `____` blanks to compute `I_obs` using the finite-difference second derivative formula (not the closed form), then convert `I_obs` into `se_hat` on the standard-error scale.

```r
# Third streetlamp audit: 20 faulty lamps out of 80 checked
n <- 80
k <- 20
p_hat <- 0.25
h <- 0.001
ell <- function(p) dbinom(k, size = n, prob = p, log = TRUE)

I_obs <- ____
se_hat <- ____
print(c(I_obs = round(I_obs, 2), se_hat = round(se_hat, 4)))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"']{0,80};)?[ \\t]*se_hat[ \\t]*(?:<-|=)[ \\t]*(?:(?:1\\s*\\/\\s*(?:base::)?sqrt\\s*[(]\\s*I_obs\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*\\/\\s*I_obs\\s*[)])|[(]\\s*(?:1\\s*\\/\\s*(?:base::)?sqrt\\s*[(]\\s*I_obs\\s*[)]|(?:base::)?sqrt\\s*[(]\\s*1\\s*\\/\\s*I_obs\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"']{0,80};)?[ \\t]*I_obs[ \\t]*(?:<-|=)[ \\t]*(?:(?=(?:-\\s*[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])|-\\s*[(]\\s*[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)]|[(]\\s*-\\s*[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)]|[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*[(]\\s*-\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)]|[(]\\s*[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*[(]\\s*-\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)]\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:-\\s*[(](?:\\s*[(])?\\s*|[(]\\s*-\\s*[(]\\s*|[(]\\s*(?:[(]\\s*)?)(?:ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)]\\s*-\\s*(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2)\\s*\\+\\s*ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]|ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]\\s*-\\s*(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2)\\s*\\+\\s*ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)]|ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)]\\s*\\+\\s*ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]\\s*-\\s*(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2)|ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]\\s*\\+\\s*ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)]\\s*-\\s*(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2))\\s*[)]\\s*\\/\\s*(?:(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])|[(]\\s*-\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)])(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))|(?=(?:[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])|[(]\\s*[(]\\s*[^;#\"']{1,200}?\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:[(]\\s*)?[(]\\s*(?:(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2)\\s*-\\s*ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)]\\s*-\\s*ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]|(?:2\\s*\\*\\s*ell\\s*[(]\\s*p_hat\\s*[)]|ell\\s*[(]\\s*p_hat\\s*[)]\\s*\\*\\s*2)\\s*-\\s*ell\\s*[(]\\s*p_hat\\s*-\\s*h\\s*[)]\\s*-\\s*ell\\s*[(]\\s*(?:p_hat\\s*\\+\\s*h|h\\s*\\+\\s*p_hat)\\s*[)])\\s*[)]\\s*\\/\\s*(?:h\\s*(?:\\^|\\*\\*)\\s*2|[(]\\s*h\\s*(?:\\^|\\*\\*)\\s*2\\s*[)]|[(]\\s*h\\s*\\*\\s*h\\s*[)])(?:\\s*[)])?[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?!(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:<<-|->|\\bassign[ \\t]*[(]|[^\\s;\\n\"'#][ \\t]*\\b(?:I_obs|se_hat|n|k|p_hat|h|ell)\\b[ \\t]*<-|\\b(?:I_obs|se_hat|n|k|p_hat|h|ell)[ \\t]*\\x5B{1,2}[^\\n\\x5D]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=(?!=))|\\bprint[ \\t]*[(][ \\t]*(?:I_obs|se_hat|n|k|p_hat|h|ell)\\b[ \\t]*=(?!=)|(?:^|\\n|;)[ \\t]*(?:n\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*80(?![0-9.]))|k\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*20(?![0-9.]))|p_hat\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*0?\\.25(?![0-9]))|h\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*0?\\.001(?![0-9]))|ell\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*function[ \\t]*[(][ \\t]*p[ \\t]*[)][ \\t]*dbinom\\b))))(?!(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:(?:^|\\n|;)[ \\t]*(I_obs|se_hat|n|k|p_hat|h|ell)\\b[ \\t]*(?:<-|=(?!=))(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:^|\\n|;)[ \\t]*\\1\\b[ \\t]*(?:<-|=(?!=))|(?:^|\\n|;)[ \\t]*se_hat\\b[ \\t]*(?:<-|=(?!=))(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:^|\\n|;)[ \\t]*I_obs\\b[ \\t]*(?:<-|=(?!=))))[\\s\\S]*$", "gate":true, "ok":"Nice work! With 80 lamps (four times 20), observed information jumps fourfold to 426.67 and the standard error drops in half to 0.0484.", "no":"Use the three-point curvature formula -(ell(p_hat + h) - 2 times ell(p_hat) + ell(p_hat - h)) / h^2 for I_obs, then 1 / sqrt(I_obs) for se_hat."}
::hint Build I_obs using ell(p_hat + h), 2 times ell(p_hat), and ell(p_hat - h), all divided by h^2 with a leading minus sign.
::hint Once I_obs is computed, set se_hat to 1 divided by sqrt(I_obs).
::solution
```r
# Third streetlamp audit: 20 faulty lamps out of 80 checked
n <- 80
k <- 20
p_hat <- 0.25
h <- 0.001
ell <- function(p) dbinom(k, size = n, prob = p, log = TRUE)

I_obs <- -(ell(p_hat + h) - 2 * ell(p_hat) + ell(p_hat - h)) / h^2
se_hat <- 1 / sqrt(I_obs)
print(c(I_obs = round(I_obs, 2), se_hat = round(se_hat, 4)))
#>    I_obs   se_hat
#> 426.6700   0.0484
```

=== step === widget

## Explore Curvature as Sample Size Grows

This interactive sandbox switches to a classic coin-flip series (with `p` pinned at `0.300`) so you can isolate sample size `n` from 10 to 320. Leave the model on Bernoulli (you can ignore the waiting-time toggle, which switches to a different model).

As you drag `n` upward, watch the x-axis range pinch tighter, the observed information double each time `n` doubles, and the dashed parabola matching the curve's peak sharpness hug the true log-likelihood more closely as `n` grows.

::widget likelihood-curve {"model":"bern","n":80}

=== step === quiz

## Estimate the Standard Error

Suppose an audit gives an observed Fisher information of `400`. Slide to the matching MLE standard error `1 / sqrt(I_obs)`.

::slider-guess {"gate":true, "min":0, "max":0.2, "step":0.01, "start":0.12, "answer":0.05, "tol":0.01, "label":"MLE standard error when I_obs = 400", "unit":"", "ok":"Yes! sqrt(400) is 20, so 1 / 20 gives a standard error of 0.05.", "no":"First take the square root of 400 (which number squared equals 400?), then compute 1 divided by that number."}
::hint What number multiplied by itself equals 400?

=== step === concept

## Normal Fisher Information for Battery Voltage

We saw `1 / I(p)` match the Binomial variance. Does `1 / I` also match the variance of the sample mean for continuous measurements? Switch to the rechargeable battery packs inside those same solar streetlamps.

Suppose we record `n = 25` **Normally distributed** voltage readings with true mean `mu = 12.0` volts and known standard deviation `sigma = 0.6` volts. For Normal readings, calculus gives `I(mu) = n / sigma^2`, so `1 / I(mu) = sigma^2 / n = 0.36 / 25 = 0.0144` volts squared.

Let us double-check that formula with our three-point curvature trick.

Here `dnorm(voltage, mean = mu, sd = sigma, log = TRUE)` returns the log-density of each reading, and `sum()` adds them up into the total log-likelihood:

```r
# Verify Fisher information for a Normal mean (n = 25, sigma = 0.6 V)
set.seed(42)
n <- 25
sigma <- 0.6
voltage <- rnorm(n, mean = 12.0, sd = sigma)
ell_norm <- function(mu) sum(dnorm(voltage, mean = mu, sd = sigma, log = TRUE))
mu_hat <- mean(voltage)
h <- 0.001
I_num <- -(ell_norm(mu_hat + h) - 2 * ell_norm(mu_hat) + ell_norm(mu_hat - h)) / h^2
I_exact <- n / sigma^2
print(c(I_num = round(I_num, 2), I_exact = round(I_exact, 2),
        inv_I = round(1 / I_exact, 4)))
#>   I_num I_exact   inv_I
#> 69.4400 69.4400  0.0144
```

Both the numerical curvature and `n / sigma^2` print `69.44`, and `1 / 69.44` prints `0.0144` volts squared. (That equals a standard error of `sqrt(0.0144) = 0.12` volts.)

=== step === concept

## A Hard Floor on Variance: The Cramer-Rao Bound

With `sigma^2 / n = 0.0144` in hand, a bigger question follows: could a cleverer **unbiased** estimator squeeze variance even smaller?

<img src="www/lesson-diagrams/How-Much-Information-a-Sample-Carries/cramer-rao-floor.svg" alt="Large-sample Normal variance benchmark for two unbiased estimators (n = 25, sigma = 0.6 V): the Cramer-Rao floor sits at 0.0144, the sample mean lands directly on 0.0144 (1.00 times the floor), and the sample median sits above it at 0.0226 (1.57 times the floor, large-sample pi/2 approximation)." class="lesson-diagram">

The sample mean sits directly on `0.0144`. The sample median is also unbiased on a symmetric Normal curve, yet it wastes information: its large-sample `(pi / 2)` approximation is `0.0226` (`1.57x` the floor; the exact finite-sample variance at `n = 25` is `0.0222`, `1.54x`, checked by simulation shortly).

Now write `theta` as a general name for any unknown parameter, such as a fault rate `p` or a mean battery voltage `mu`. Under smooth interior-peak conditions, the **Cramer-Rao lower bound** states that every unbiased estimator `theta_hat` obeys `Var(theta_hat) >= 1 / I(theta)`.

=== step === quiz

## Quick Check: Match Each Quantity

::match {"gate":true, "prompt":"Match each term on the left to what it measures or computes on the right.", "pairs":[["Observed Fisher information","Curvature of ell at the peak"],["MLE standard error","1 / sqrt(I_obs)"],["Cramer-Rao lower bound","1 / I(theta), the unbiased variance floor"]], "ok":"All three matched cleanly: curvature gives I, 1 / I sets the unbiased variance floor, and 1 / sqrt(I) turns that variance into a standard error.", "no":"Keep variance and standard error separate: the floor is on the variance scale (no square root), while standard error takes the square root."}
::hint Standard error is the square root of the variance floor.

=== step === concept

## Simulating Sample Mean vs Sample Median

Now we test the Cramer-Rao bound by simulation. We draw `4000` fresh batches of `n = 25` voltage readings (`mu = 12.0`, `sigma = 0.6`), compute both the sample mean and sample median for each batch, and compare their variances.

Here `numeric(4000)` creates an empty vector of `4000` zeros (copied into both `means` and `medians`), and `seq_len(4000)` counts from `1` to `4000`:

```r
# Compare sample mean and sample median variance over 4000 Normal batches
set.seed(42)
n <- 25
sigma <- 0.6
means <- medians <- numeric(4000)
for (i in seq_len(4000)) {
  batch <- rnorm(n, mean = 12.0, sd = sigma)
  means[i] <- mean(batch)
  medians[i] <- median(batch)
}
print(c(floor = round(sigma^2 / n, 4), var_mean = round(var(means), 5),
        var_med = round(var(medians), 5), ratio = round(var(medians) / var(means), 3)))
#>    floor var_mean  var_med    ratio
#>  0.01440  0.01450  0.02223  1.53300
```

The sample mean variance (`0.01450`) lands right on the Cramer-Rao floor (`0.01440`). The sample median variance (`0.02223`) sits `1.533` times higher. At `n = 25` across infinite batches, the exact ratio settles near `1.54` (and approaches `pi / 2`, about `1.57`, as sample size `n` grows large); random simulation noise nudges `4000` batches slightly off `1.54`.

=== step === concept

## Why a Biased Estimator Can Dip Below the Floor

The bound protects unbiased estimators only. What happens if we allow a small bias?

Return to our `n = 20` solar streetlamp audit with true fault rate `p = 0.25`. Its unbiased Cramer-Rao floor is `0.25 * 0.75 / 20 = 0.00938`.

Now compare two estimators across `5000` simulated audits: the unbiased MLE `k / n`, and the **Laplace estimator** `(k + 1) / (n + 2)`, which adds one pretend faulty lamp and one pretend working lamp:

```r
# Compare unbiased MLE vs biased Laplace shrinkage at n = 20, true p = 0.25
set.seed(42)
n <- 20
p_true <- 0.25
k_sim <- rbinom(5000, size = n, prob = p_true)
p_mle <- k_sim / n
p_lap <- (k_sim + 1) / (n + 2)
cr_floor <- p_true * (1 - p_true) / n
print(data.frame(
  method = c("MLE (k/n)", "Laplace"),
  bias = round(c(mean(p_mle) - p_true, mean(p_lap) - p_true), 4),
  var = round(c(var(p_mle), var(p_lap)), 5),
  mse = round(c(mean((p_mle - p_true)^2), mean((p_lap - p_true)^2)), 5),
  floor = round(c(cr_floor, cr_floor), 5)
))
#>      method   bias     var     mse   floor
#> 1 MLE (k/n) 0.0011 0.00951 0.00951 0.00938
#> 2   Laplace 0.0237 0.00786 0.00842 0.00938
```

Laplace variance (`0.00786`) drops clearly below the floor (`0.00938`), while the MLE lands at `0.00951` (slightly above from simulation noise). That does not break the Cramer-Rao bound, because the floor governs **unbiased** estimators only.

Adding two pretend lamps shrinks estimates slightly toward `0.50`, introducing a small bias (`+0.0237`). Near `p = 0.25`, the variance drop outweighs the squared bias so MSE improves too (`0.00842` vs `0.00951`).

Near an extreme like `p = 0.05`, that same pull adds larger bias and raises MSE above the MLE, because `0.05` sits much farther from `0.50` than `0.25` does.

=== step === quiz

## Quick Check: What Is Actually True?

Select every statement that is true about Fisher information and the Cramer-Rao lower bound.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct! A sharper peak means higher Fisher information, and biased estimators can sit below 1 / I(theta) because the bound applies only to unbiased estimators.", "no":"Check which estimators the floor governs (unbiased only) and remember that SE equals 1 / sqrt(I), not 1 / I."}
- A sharper log-likelihood peak corresponds to larger Fisher information and a smaller standard error.
- Multiplying sample size by 10 divides the MLE standard error by 10.
- A slightly biased estimator like Laplace shrinkage can have variance below 1 / I(theta).
- For Normal data, the sample median has lower variance than the sample mean.
::hint Remember that SE uses a square root, and check the simulated sample median variance against the sample mean variance.

=== step === tryit

## Your Turn: Verify the Floor at n = 36

Now run a fresh check on `2000` simulated batches of `n = 36` battery voltage readings (`mu = 12.0` V, `sigma = 0.6` V). The simulation loop is ready below.

Replace the two `____` blanks to compute the theoretical Cramer-Rao floor `cr_floor` (using `sigma^2 / n`) and the variance ratio `ratio` comparing the sample median variance to the sample mean variance.

```r
# Simulate 2000 batches of 36 battery voltage readings (mean = 12, sd = 0.6)
set.seed(7)
n <- 36
sigma <- 0.6
means <- medians <- numeric(2000)
for (i in seq_len(2000)) {
  batch <- rnorm(n, mean = 12.0, sd = sigma)
  means[i] <- mean(batch)
  medians[i] <- median(batch)
}
cr_floor <- ____
ratio <- ____
print(c(floor = cr_floor, var_mean = round(var(means), 5), var_med = round(var(medians), 5), ratio = round(ratio, 3)))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"']{0,80};)?[ \\t]*ratio[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:stats::)?var[ \\t]*[(][ \\t]*medians[ \\t]*[)]|[(][ \\t]*(?:stats::)?var[ \\t]*[(][ \\t]*medians[ \\t]*[)][ \\t]*[)])[ \\t]*\\/[ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*means[ \\t]*[)]|[(][ \\t]*(?:stats::)?var[ \\t]*[(][ \\t]*means[ \\t]*[)][ \\t]*[)])|[(][ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*medians[ \\t]*[)]|[(][ \\t]*(?:stats::)?var[ \\t]*[(][ \\t]*medians[ \\t]*[)][ \\t]*[)])[ \\t]*\\/[ \\t]*(?:(?:stats::)?var[ \\t]*[(][ \\t]*means[ \\t]*[)]|[(][ \\t]*(?:stats::)?var[ \\t]*[(][ \\t]*means[ \\t]*[)][ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"']{0,80};)?[ \\t]*cr_floor[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])|(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])|1[ \\t]*\\/[ \\t]*[(][ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])|[(][ \\t]*(?:(?:(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])|(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])|1[ \\t]*\\/[ \\t]*[(][ \\t]*(?:n|[(][ \\t]*n[ \\t]*[)])[ \\t]*\\/[ \\t]*(?:(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*(?:\\^|\\*\\*)[ \\t]*2[ \\t]*[)]|[(][ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*\\*[ \\t]*(?:sigma|[(][ \\t]*sigma[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?!(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:<<-|->|\\bassign[ \\t]*[(]|[^\\s;\\n\"'#][ \\t]*\\b(?:cr_floor|ratio|sigma|n|means)\\b[ \\t]*<-|\\b(?:cr_floor|ratio|sigma|n)[ \\t]*\\x5B{1,2}[^\\n\\x5D]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=(?!=))|\\bmeans[ \\t]*\\x5B{1,2}[^\\n\\x5D]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=(?!=))(?![ \\t]*mean[ \\t]*[(][ \\t]*batch[ \\t]*[)])|\\bmedians[ \\t]*\\x5B{1,2}[^\\n\\x5D]{0,80}\\x5D{1,2}[ \\t]*(?:<-|=(?!=))(?![ \\t]*median[ \\t]*[(][ \\t]*batch[ \\t]*[)])|\\bprint[ \\t]*[(][ \\t]*(?:cr_floor|ratio|sigma|n|means|medians)\\b[ \\t]*=(?!=)|(?:^|\\n|;)[ \\t]*(?:n\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*36(?![0-9.]))|sigma\\b[ \\t]*(?:<-|=(?!=))(?![ \\t]*0?\\.6(?![0-9])))))(?!(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:(?:^|\\n|;)[ \\t]*(cr_floor|ratio|sigma|n|means|medians)\\b[ \\t]*(?:<-|=(?!=))(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:^|\\n|;)[ \\t]*\\1\\b[ \\t]*(?:<-|=(?!=))|\\bmedians\\b[ \\t]*(?:<-|=(?!=))(?:(?:[^\"'#]|\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^'\\\\]|\\\\.)*'|#[^\\n]*(?=\\n|$)))*?(?:^|\\n|;)[ \\t]*medians\\b[ \\t]*(?:<-|=(?!=))))[\\s\\S]*$", "gate":true, "ok":"Well done! At n = 36 the variance floor drops to exactly 0.0100, var(means) hugs it at 0.01021, and the median sits about 1.529 times higher.", "no":"Set cr_floor to sigma^2 / n (the variance floor, not the standard error) and set ratio to var(medians) / var(means)."}
::hint The Cramer-Rao floor for a Normal mean is the variance of one reading (sigma^2) divided by sample size n.
::hint Put var(medians) in the numerator and var(means) in the denominator so the ratio stays above 1.
::solution
```r
# Simulate 2000 batches of 36 battery voltage readings (mean = 12, sd = 0.6)
set.seed(7)
n <- 36
sigma <- 0.6
means <- medians <- numeric(2000)
for (i in seq_len(2000)) {
  batch <- rnorm(n, mean = 12.0, sd = sigma)
  means[i] <- mean(batch)
  medians[i] <- median(batch)
}
cr_floor <- sigma^2 / n
ratio <- var(medians) / var(means)
print(c(floor = cr_floor, var_mean = round(var(means), 5), var_med = round(var(medians), 5), ratio = round(ratio, 3)))
#>    floor var_mean  var_med    ratio
#>  0.01000  0.01021  0.01561  1.52900
```

=== step === concept

## Reading Efficiency in Practice

Flipping that large-sample `pi / 2` (`1.57x`) theoretical Normal ratio upside down gives the **relative efficiency** of an unbiased estimator: `floor / Var(estimator)`. For the sample median on clean Normal data, that gives `2 / pi`, or about `0.64`.

| Estimator (Normal data) | Variance vs floor | Relative efficiency | Effective readings per 100 |
|---|---|---|---|
| Sample mean | `1.00x` | `1.00` (100%) | 100 readings |
| Sample median | `1.57x` | `0.64` (64%) | 64 readings |

In practical terms, collecting `100` clean battery voltage readings and summarizing them with the median gives roughly the same precision as collecting only `64` readings and taking the mean.

=== step === quiz

## Put the Workflow in Order

Arrange the four steps to turn a log-likelihood curve into an efficiency check.

::reorder {"gate":true, "prompt":"Drag the steps from first to last.", "ok":"Clean sequence: build the log-likelihood, find its peak, measure downward curvature, then convert to SE or the variance floor.", "no":"You cannot measure curvature until the peak is located, and you cannot compute 1 / sqrt(I_obs) until you have I_obs."}
- Write the log-likelihood function ell(theta) for your sample data
- Locate the peak theta_hat where ell is highest
- Measure downward curvature I_obs using three points around the peak
- Compute 1 / sqrt(I_obs) for the SE or compare unbiased variance to 1 / I(theta)
::hint Start by defining the scoring function ell(theta) before evaluating it anywhere.

=== step === concept

## Putting All Four Quantities Side by Side

Here are the four connected quantities you just used, all flowing from one log-likelihood curve:

| Quantity | Formula | Scale | What it tells you |
|---|---|---|---|
| Observed info (`I_obs`) | `-(ell(p_hat + h) - 2 * ell(p_hat) + ell(p_hat - h)) / h^2` | Curvature at `p_hat` | How sharply the data's curve peaks |
| Expected info (`I(p)` or `I(mu)`) | `n / (p * (1 - p))` or `n / sigma^2` | Average curvature | Information expected at true parameter |
| MLE standard error | `1 / sqrt(I_obs)` | Parameter units | Typical spread of the MLE estimate |
| Cramer-Rao floor | `1 / I(theta)` | Variance | Hard minimum variance for unbiased estimators |

Notice how sample size `n` drives everything: doubling `n` doubles information, halves the variance floor, and shrinks the standard error by `sqrt(2)`.

=== step === concept

## References

::prose-only the sources are text, not a visual

- [Fisher information (Wikipedia)](https://en.wikipedia.org/wiki/Fisher_information): definitions of observed and expected Fisher information and regular-model conditions.
- [STAT 415: Introduction to Mathematical Statistics (Penn State)](https://online.stat.psu.edu/stat415/lesson/7): asymptotic distribution of maximum likelihood estimators, Fisher information, and numerical calculation in R.
- [The Binomial Distribution in R (R Documentation)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html): reference for `dbinom(..., log = TRUE)` and `rbinom()`.
- [The Normal Distribution in R (R Documentation)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html): reference for `dnorm(..., log = TRUE)` and `rnorm()`.

=== step === complete

## You Can Measure How Much a Sample Knows

You can now quantify the sharpness of a log-likelihood peak as Fisher information, both numerically via a three-point second difference and with the closed forms `n / (p * (1 - p))` and `n / sigma^2`.

You can also convert information into an MLE standard error (`1 / sqrt(I_obs)`) and verify the Cramer-Rao variance floor (`1 / I(theta)`), while recognizing why biased shrinkage can dip below it.
