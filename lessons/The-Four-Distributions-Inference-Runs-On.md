---
title: "Probability and Estimation Lesson 2: Normal and t Distributions"
post_type: "LESSON"
curriculum_id: "4.10.2"
webr: true
mathjax: false
lesson_access: "free"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "2"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Chi-Squared-and-F-Distributions.html"
course_prev: "What-a-Random-Variable-Really-Is.html"
catalog_blurb: "Judge how far sample averages drift and why small samples need wider cutoffs."
description: "Learn why sample averages wobble less than single measurements, compute z-scores using standard error, and compare qnorm() and qt() cutoffs for small samples."
keywords: "normal distribution R, Student t distribution, standard error, z-score, qnorm vs qt, degrees of freedom"
---

=== step === cover
## Normal and t Distributions

<img src="www/lesson-scenes/The-Four-Distributions-Inference-Runs-On.webp" alt="Minimalist flat illustration of a kraft crate holding four emerald green olive oil bottles beside a single bottle on a charcoal balance scale beneath a brass filling spout with one ochre droplet." class="lesson-scene-img">

An artisan olive oil bottler sets its filling machine to a **500 mL** target. When one bottle lands at 496 mL, nobody blinks: individual bottles always wobble a bit.

Yet when a restaurant's 16-bottle crate averages **497.6 mL**, the owner stops the line. Why is a 2.4 mL dip yawn-worthy for one bottle and eye-catching for a 16-bottle average?

And on Monday, when a brand-new nozzle only has **5 test bottles**, the usual yardstick breaks down. You will build both yardsticks in R and see when to switch.

=== step === concept
## Single Bottles vs Crate Averages

Start with the established bottling line, which has poured thousands of bottles around the 500 mL target. Single bottles vary with a known standard deviation of `sigma = 4.0` mL, so pours between 496 mL and 504 mL happen routinely.

Now shift from one bottle (`n = 1`) to the **average of a crate** (`n = 4` or `n = 16`). Inside a crate, one light bottle at 496 mL and one heavy bottle at 504 mL pull against each other and cancel out when averaged. Because errors partly cancel, crate averages huddle far closer to 500 mL than single bottles do.

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/single-vs-mean.svg" alt="Three bell curves centered at 500 mL on the same horizontal mL scale: single bottles dashed grey with SD 4.0 mL, 4-bottle crate means ochre with SE 2.0 mL, and 16-bottle crate means emerald green with SE 1.0 mL." class="lesson-diagram">

That narrower wobble of a sample mean has its own name: the **standard error**, written `SE = sigma / sqrt(n)`. Notice the square root: packing **4 times** as many bottles (`n = 4`) cuts the wobble in half (`4.0 / 2 = 2.0` mL), and packing **16 times** as many (`n = 16`) cuts it to a quarter (`4.0 / 4 = 1.0` mL).

=== step === quiz
## Estimate the Crate Wobble

A wholesale customer orders **25-bottle crates** from the same established line, where single bottles still vary with `sigma = 4.0` mL.

::slider-guess {"gate":true, "min":0, "max":4, "step":0.1, "start":2.0, "answer":0.8, "tol":0.15, "label":"Estimated standard error of a 25-bottle crate mean (mL)", "unit":" mL", "ok":"Spot on: 4.0 / sqrt(25) = 4.0 / 5 = 0.8 mL.", "no":"Divide sigma (4.0) by the square root of 25, not by 25 itself."}
::hint Recall the formula: SE = sigma / sqrt(n).
::hint The square root of 25 is 5, so compute 4.0 / 5.

=== step === concept
## Watch Averaging Shrink the Spread

You do not even need bell-shaped bottles for averaging to calm things down. In the simulator below, keep the tab on **Flat** (or try **Skewed**) and drag `n` from **1** up to **30**. Leave **Heavy tail** alone here: the square-root rule assumes the population has a finite spread.

::widget clt-sampler {"parent":"unif","n":10}

As `n` climbs, the right-hand histogram tightens on the same horizontal axis and matches the `sigma / sqrt(n)` readout right beneath the chart. Let's compute the exact standard errors for our olive oil crates (`n = 1, 4, 16`) in R:

```r
# Compute standard error for 1-, 4-, and 16-bottle crates
sigma <- 4.0
n <- c(1, 4, 16)
se <- sigma / sqrt(n)
data.frame(bottles = n, se_ml = se)
#>   bottles se_ml
#> 1       1     4
#> 2       4     2
#> 3      16     1
```

Each time `n` quadruples, `se_ml` drops by half.

=== step === concept
## Measuring Drift in Standard Errors

Return to that restaurant crate: `n = 16` bottles averaging **497.6 mL**, which sits `2.4` mL below the 500 mL target.

Compare the exact same `-2.4` mL gap against both yardsticks:

- **One bottle** (`sigma = 4.0` mL): `-2.4 / 4.0 = -0.6` spreads below target. Completely ordinary.
- **16-bottle mean** (`SE = 1.0` mL): `(497.6 - 500) / 1.0 = -2.4` standard errors below target. Far less ordinary.

That count of standard errors from the target is a **z-score**: `z = (sample mean - target) / SE`. When `sigma` is known and sample means follow a bell curve, `z` follows the **standard normal distribution** (centered at 0, spread 1).

<img src="www/lesson-diagrams/The-Four-Distributions-Inference-Runs-On/standard-normal-cutoffs.svg" alt="Standard normal bell curve with z-score axis from -4 to +4, shaded green middle 95 percent between -1.960 and +1.960, shaded ochre 2.5 percent tails on each side, and a red marker at z = -2.4 for the 497.6 mL restaurant crate." class="lesson-diagram">

To mark the **middle 95%** of ordinary crate means in R, we call `qnorm(0.975)`. Why `0.975` instead of `0.95`? Because the outer 5% splits evenly into 2.5% on the left and 2.5% on the right, so `97.5%` of the curve lies to the left of the upper cutoff (`+1.960`). By symmetry, the lower cutoff is `-1.960`, placing the restaurant crate (`z = -2.4`) outside the middle 95% zone.

=== step === quiz
## Predict the z-Score

Another 16-bottle crate from the same line (`sigma = 4.0` mL, target 500 mL) averages **502.0 mL**. Predict what R prints before running the expression in your head.

::predict {"correct":3, "gate":true, "code":"sigma <- 4.0\nn <- 16\nxbar <- 502.0\n(xbar - 500) / (sigma / sqrt(n))", "ok":"Right: the gap is +2.0 mL, and SE is 4.0 / sqrt(16) = 1.0 mL, so z = +2.0.", "no":"First find SE = 4.0 / sqrt(16), then divide (502.0 - 500) by that SE."}
- -2
- 0.5
- 2
- 8
::hint First compute the standard error for n = 16: 4.0 / sqrt(16).
::hint Now divide the gap from target (+2.0 mL) by that standard error (1.0 mL).

=== step === concept
## When Spread Comes From the Sample

Now switch to Monday morning: the bottler installs a **brand-new nozzle** aimed at the same 500 mL target. There is no historical `sigma` yet, only a small test crate of `n = 5` bottles.

With `sigma` gone, we plug in the crate's own sample standard deviation `s = sd(crate)` instead:

```r
# Measure a 5-bottle test crate from the new nozzle
crate <- c(497.2, 500.6, 496.0, 499.4, 495.8)
n <- length(crate)
xbar <- mean(crate)
s <- sd(crate)
se_est <- s / sqrt(n)
t_score <- (xbar - 500) / se_est
round(c(mean = xbar, s = s, se_est = se_est, t_score = t_score), 3)
#>    mean       s  se_est t_score 
#> 497.800   2.121   0.949  -2.319
```

Here is why the standard normal curve no longer fits. Before, only the numerator (`xbar - 500`) wobbled from crate to crate. Now **both** the numerator and the sample spread (`s`) inside the denominator wobble.

In a small crate, five bottles occasionally land tightly bunched purely by chance, making `s` unusually small. Dividing by a tiny `s` shoots the ratio out into the far tails much more often than a normal curve allows.

That thicker-tailed bell is **Student's t distribution**. Its shape is controlled by **degrees of freedom**, `df = n - 1` (here `df = 4`). Once you fix a 5-bottle crate's average, 4 bottle gaps from that average can vary freely, and the 5th is locked so the gaps sum to zero.

=== step === quiz
## Fill the Small-Sample Gap

Lock in the three pieces that shift us from the standard normal curve to Student's t curve.

::fill-blank {"gate":true, "prompt":"When sigma is unknown, plugging in the sample spread ___ adds extra wobble to the denominator, creating heavier ___ described by the t distribution with df equal to ___.", "blanks":["s","tails","n - 1"], "bank":["s","z","tails","peaks","n - 1","n"], "ok":"Exactly right: estimating s creates heavier tails governed by df = n - 1.", "no":"Check the highlighted slot. Think about what replaces sigma, where extra extreme ratios pile up, and how many gaps vary freely."}
::hint The symbol for the sample standard deviation computed by sd() is a single letter.
::hint Dividing by an unusually tiny sample spread pushes extreme ratios into the far ends of the curve.

=== step === concept
## Comparing Normal and t Cutoffs

Stay on the **t** tab below and drag `df` from **1** up to **30** (ignore the other two tabs for now; they appear in later lessons). Notice how the solid green `t` curve sits lower at the center and higher in the tails than the dashed standard normal curve when `df` is small.

::widget dist-shapes {"dist":"t","df":4}

As `df` grows, `s` becomes a steadier stand-in for `sigma`, so the solid curve settles right onto the dashed normal. Let's compare R's `qt()` cutoff against `qnorm(0.975)` across four crate sizes:

```r
# Compare middle-95% upper cutoffs: t (qt) vs standard normal (qnorm)
dfs <- c(4, 9, 29, 99)
z_cut <- qnorm(0.975)
t_cut <- qt(0.975, df = dfs)
data.frame(df = dfs, t_cut = round(t_cut, 3), z_cut = round(z_cut, 3))
#>   df t_cut z_cut
#> 1  4 2.776  1.96
#> 2  9 2.262  1.96
#> 3 29 2.045  1.96
#> 4 99 1.984  1.96
```

Look back at Monday's 5-bottle nozzle crate, which gave `t_score = -2.319`. If you used the normal cutoff (`-1.960`), it would look outside the middle 95% zone. Against the honest `df = 4` cutoff (`-2.776`), it sits comfortably inside.

=== step === quiz
## What Changes With Small Samples?

Select every true statement about replacing known `sigma` with `s` from a 5-bottle crate (`n = 5`).

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Right on all three: extra wobble in s thickens the tails, pushes qt(0.975, df = 4) above 1.960, and fades as df grows.", "no":"Re-check which statements match the widget and R table above (remember df = n - 1)."}
- The ratio lands in the far tails more often than a standard normal curve predicts.
- qt(0.975, df = 4) is larger than qnorm(0.975).
- As df grows large, the t curve settles onto the standard normal curve.
- Using s makes the middle 95% cutoff narrower than 1.960.
- A 5-bottle crate gives df = 5 degrees of freedom.
::hint Check the df = 4 row in the R output: is 2.776 bigger or smaller than 1.960?
::hint Remember how many bottle gaps remain free once the crate mean is fixed.

=== step === concept
## Known Spread vs Estimated Spread

::prose-only summary table contrasting the two recipes side by side

Every olive oil check uses the same structure: gap from target divided by standard error. Only the spread source and reference curve change:

| Situation | Spread used | Curve | df | Middle 95% cutoff |
| --- | --- | --- | --- | --- |
| Established line (history known) | Known `sigma` | Standard normal (`z`) | None | `qnorm(0.975)` = `1.960` |
| New nozzle (5-bottle test crate) | Estimated `s = sd(crate)` | Student's `t` | `n - 1` = `4` | `qt(0.975, df = 4)` = `2.776` |
| New nozzle (100-bottle test) | Estimated `s = sd(crate)` | Student's `t` | `n - 1` = `99` | `qt(0.975, df = 99)` = `1.984` |

=== step === quiz
## Match Each Piece to Its Role

Connect each symbol from the olive oil crate checks to what it measures.

::match {"gate":true, "prompt":"Click a left item, then click its matching description on the right.", "pairs":[["sigma / sqrt(n)","Wobble of a crate average when population spread is known"],["z","How many standard errors a crate mean sits from target"],["s","Spread estimated from the sample crate itself"],["n - 1","Degrees of freedom that control tail heaviness"]],"ok":"Clean sweep: each piece of the z and t yardsticks is in place.", "no":"Look closely at which symbol measures spread vs. distance vs. tail shape."}
::hint Separate quantities that measure spread (mL) from the dimensionless ratio (z) and the count (n - 1).

=== step === tryit
## Try It: Price a 10-Bottle Crate

A follow-up test of the new nozzle pours **n = 10** bottles, still with unknown `sigma`.

Compute the upper middle-95% cutoff (2.5% in each tail) for this 10-bottle crate using `qt()`, store it in `t_cut`, and then print `t_cut` minus the matching `qnorm()` cutoff.

```r
# Store the 10-bottle t cutoff in t_cut, then compare against qnorm()
n <- 10

```

::check {"regex":"^(?=[\\s\\S]*t_cut\\s*(?:<-|=)\\s*qt\\s*[(]\\s*0?\\.975\\s*,\\s*(?:df\\s*=\\s*)?(?:9|(?:n|10)\\s*-\\s*1)\\s*[)])(?=[\\s\\S]*qnorm\\s*[(]\\s*0?\\.975\\s*[)])", "gate":true, "ok":"Nice work! With 9 degrees of freedom, qt(0.975, df = 9) is 2.262, which is 0.302 wider than qnorm(0.975) = 1.960.", "no":"Assign the qt() cutoff for 0.975 and df = n - 1 to t_cut, then subtract the matching qnorm() cutoff."}
::hint Use 0.975 for the upper cutoff leaving 2.5% in each tail, and set df to n - 1 (which is 9).
::hint Finish with t_cut - qnorm(0.975) so you can read the extra width directly.
::solution
```r
# Compute the 10-bottle t cutoff and compare against the normal cutoff
n <- 10
t_cut <- qt(0.975, df = n - 1)
t_cut - qnorm(0.975)
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Stats Package: The Normal Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Normal.html) (`qnorm`) - official documentation for standard normal density, cumulative probability, and quantiles.
- [R Stats Package: Student's t Distribution](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/TDist.html) (`qt`) - official documentation for `dt()`, `pt()`, `qt()`, and `rt()` with degrees of freedom `df`.
- [OpenIntro Statistics, 4th edition](https://www.openintro.org/book/os/) - sampling variability, standard error, the normal model, and Student's t distribution.
- [NIST Engineering Statistics Handbook: t Distribution](https://www.itl.nist.gov/div898/handbook/eda/section3/eda3664.htm) - shape, tail behavior, and degrees of freedom reference for Student's t.

=== step === complete
## You Can Choose Between z and t

You now know why sample averages wobble by `sigma / sqrt(n)` instead of `sigma`, and how a **z-score** measures a sample mean's distance from target in standard errors. When spread must be estimated from a small sample with `s`, extra wobble in the denominator thickens the tails into **Student's t distribution** with `df = n - 1`, and you can measure the exact gap between `qt()` and `qnorm()` in R.
