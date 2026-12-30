---
title: "Additive and Nonparametric Models Lesson 5: Quantile Regression"
description: "Fit conditional medians and upper-tail lines from scratch in base R by minimizing asymmetric pinball loss."
post_type: "LESSON"
lesson_access: "pro"
curriculum_id: "4.100.5"
course_id: "res-additive"
course_title: "Additive and Nonparametric Models"
course_lesson: "5"
course_total: "6"
course_landing: "Additive-and-Nonparametric-Models-Course.html"
course_prev: "Estimating-a-Density-Without-Assuming-One"
course_next: "Regression-That-Ignores-the-Outlier"
target_minutes: "13"
webr: true
mathjax: false
catalog_blurb: "Model medians and tail risk with asymmetric pinball loss."
keywords: "quantile regression, pinball loss, check loss, conditional median, heteroskedasticity, base R, optim"
---

=== step === cover
## Quantile Regression

<img src="www/lesson-scenes/Modeling-the-Median-and-the-Tails.webp" alt="A dock gantry crane over three rising shipping container stacks where a single straight average line fits the short green stack but misses the tall ochre containers bursting above it" class="lesson-scene-img">

A container-port scheduler books dock berths using one rule: the average unloading time for a given cargo load.

Small loads behave neatly and finish within roughly an hour of each other. Heavy loads look calm on average too, finishing just under 8 hours. Yet crane swaps, wind gusts, and buried containers push the slowest heavy ships past 10 hours, leaving incoming vessels idling offshore.

How can a regression line warn you about the slowest 10% of ships when the average line hides them?

=== step === concept
## When One Average Hides a Growing Fan

To see the problem in concrete numbers, simulate a log of 200 unloaded ships. Cargo `load` runs from `1` to `5` (meaning 100 to 500 containers, 40 ships at each tier).

`hours` builds unloading time from a `1.2 + 0.9 * load` baseline plus right-skewed random delays via `rexp()`, where `rate = 1 / (0.4 * load)` makes the average delay grow to `0.4 * load` hours so higher loads spread wider.

In the summary below, `split()` groups `hours` by `load`, `sapply()` computes the five stats per tier, `unname()` drops quantile labels, and `t()` flips groups into rows.

```r
# Summarize unloading hours (10th, 50th, mean, 90th, and 90th-minus-10th gap)
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)

round(t(sapply(split(hours, load), function(h) {
  c(q10 = unname(quantile(h, 0.10)), median = median(h),
    mean = mean(h), q90 = unname(quantile(h, 0.90)),
    gap = unname(quantile(h, 0.90) - quantile(h, 0.10)))
})), 2)
#>    q10 median mean  q90  gap
#> 1 2.20   2.40 2.49 2.91 0.71
#> 2 3.20   3.80 3.95 5.20 2.00
#> 3 4.10   4.65 4.93 6.22 2.12
#> 4 4.99   6.00 6.30 8.11 3.12
#> 5 6.20   7.30 7.78 9.91 3.71
```

Look at the `gap` column (`q90 - q10`), which measures the middle 80% of unloading times. At 100 containers (`load = 1`), the gap is just `0.71` hours. At 500 containers (`load = 5`), it stretches to `3.71` hours, more than 5 times wider.

That fanning spread is **heteroskedasticity**. Notice also that `mean` sits slightly above `median` at every single tier because occasional long delays stretch the upper tail upward.

=== step === widget
## Watch the Spread Fan Out

Use the buttons below to view that exact 200-ship `q90 - q10` gap as bars or a connected trend line across all five cargo tiers.

::widget chart-plotter {"data":[{"x":"100 boxes","y":0.71},{"x":"200 boxes","y":2.00},{"x":"300 boxes","y":2.12},{"x":"400 boxes","y":3.12},{"x":"500 boxes","y":3.71}],"geoms":["bar","line"],"x":"cargo_load","y":"gap_hours","code":{"bar":"ggplot(df, aes(factor(cargo_load), gap_hours)) +\n  geom_col()","line":"ggplot(df, aes(cargo_load, gap_hours, group = 1)) +\n  geom_line() +\n  geom_point()"}}

Switching between `bar` and `line` makes the pattern hard to miss: uncertainty grows steadily with cargo load, jumping from `0.71` hours at 100 containers to `3.71` hours at 500 containers.

=== step === quiz
## Quick Read on the Fanning Log

At 500 containers (`load = 5`), the median ship finishes in `7.30` hours, the mean is `7.78` hours, and the 90th percentile is `9.91` hours. If the scheduler reserves `7.78` hours for every 500-container ship, what happens?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. A mean slot misses the right-skewed upper tail badly, leaving the slowest 10% of heavy ships finishing more than 2 hours late.", "no":"Look at the gap between 7.78 hours and 9.91 hours: the mean is slightly higher than the median, yet it still sits over 2 hours below the 90th percentile."}
- Nearly 90% of heavy ships finish on time because the mean sits above the median.
- Many heavy ships still overrun the slot, and the slowest 10% run past 9.91 hours, over 2 hours late.
- Heavy ships have the exact same 0.71-hour uncertainty as 100-container ships.
::hint Compare the mean (7.78 hours) directly against the 90th percentile (9.91 hours).
::hint Remember that right-skewed delays pull the mean slightly past the median without protecting the slow tail.

=== step === concept
## Four Ships, Two Competing Penalties

Why does ordinary least squares (`lm()`) land on the mean instead of the median or the 90th percentile? It all comes down to how a model scores its misses.

Take four 400-container ships from one busy shift: `6`, `7`, `9`, and `18` hours. Three runs are routine, and one hits a storm delay. Their **mean** is `10` hours, and their **median** is `8` hours (halfway between `7` and `9`).

```r
# Compare squared error vs absolute error at guess = 8 (median) and 10 (mean)
y_tiny <- c(6, 7, 9, 18)
c(mean = mean(y_tiny), median = median(y_tiny))
#>   mean median 
#>     10      8 

for (g in c(8, 10)) {
  r <- y_tiny - g
  cat(sprintf("guess = %2d | squared = %3d | absolute = %2d\n",
              g, sum(r^2), sum(abs(r))))
}
#> guess =  8 | squared = 106 | absolute = 14
#> guess = 10 | squared =  90 | absolute = 16
```

Under squared error (`sum(r^2)`), `guess = 10` wins (`90` vs `106`) because at `guess = 8`, missing the 18-hour ship by 10 hours costs `10^2 = 100` on its own (pushing its total squared error to `106`), while `guess = 10` trims that single miss to 8 hours (costing `64`). Squaring forces the estimate up toward the outlier.

Under absolute error (`sum(abs(r))`), every extra hour of error counts equally, so `guess = 8` wins (`14` vs `16`) and lands directly on the median.

=== step === concept
## Tilting the V to Aim at Any Quantile

Absolute error draws a symmetric V around zero: finishing 4 hours early and running 4 hours late carry the exact same penalty (`2.0` each when scaled to `0.5 * |r|`). That symmetry always targets the middle (`0.50`).

Now suppose you pick a target **quantile** `tau` between `0` and `1`, such as `0.90` for the 90th percentile. To keep 9 of 10 ships inside your berth slot, running `+4` hours late costs `3.6` while finishing `-4` hours early costs just `0.4`, a **9:1 ratio**.

<img src="www/lesson-diagrams/Modeling-the-Median-and-the-Tails/pinball-loss.svg" alt="Two-panel plot comparing symmetric squared error and median check loss on the left against tilted 90th-percentile check loss on the right" class="lesson-diagram">

Reading the three curves from left to right: the dashed **squared error** curve explodes on large misses (`16` at `r = +4`), while the green `tau = 0.50` line rises evenly on both sides (`2.0` at `r = +4`).

The orange `tau = 0.90` line tilts sharply upward on the late side (`3.6`) while staying nearly flat on the early side (`0.4`).

=== step === concept
## The Pinball Loss Formula

That tilted V has a compact name and rule: **pinball loss** (also called **check loss**). Define each ship's residual as `r = y - y_hat` (actual minus predicted hours), so late ships have positive `r` and early ships have negative `r`.

Each ship then scores `r * (tau - I(r < 0))`, where `I(r < 0)` is `1` when `r` is negative and `0` otherwise.

- When `r >= 0` (ship ran late, under-predicted), `I(r < 0)` is `0`, so the penalty is `tau * r`. At `tau = 0.90`, that is `0.9 * r` (`3.6` at `r = +4`).
- When `r < 0` (ship finished early, over-predicted), `I(r < 0)` is `1`, so the penalty is `(tau - 1) * r`, which equals `(1 - tau) * |r|`. At `tau = 0.90`, that is `0.1 * |r|` (`0.4` at `r = -4`), **9 times lighter**.
- At `tau = 0.50`, both arms rise at `0.5` per hour, giving `0.5 * |r|` per ship and summing to `0.5 * sum(abs(r))` across all ships, which recovers the median.

=== step === quiz
## Trace One Asymmetric Penalty

On the 18-hour storm ship, suppose your `tau = 0.90` model predicted `10` hours, so the residual is `r = 18 - 10 = +8` hours.

Slide to that single ship's pinball loss penalty.

::slider-guess {"gate":true, "min":0, "max":10, "step":0.1, "start":4.0, "answer":7.2, "tol":0.1, "label":"Pinball loss for r = +8 at tau = 0.90:", "unit":"pts", "ok":"Spot on. Because r = +8 is positive (an under-prediction), it receives the heavy arm: 0.9 times 8 = 7.2.", "no":"Check the sign of r = 18 - 10 = +8. It is positive, so apply the 0.9 arm rather than the 0.1 arm or 0.5 arm."}
::hint Positive residuals mean the ship took longer than predicted, so I(r below 0) equals 0.
::hint Multiply 8 by tau (0.90).
::hint If this ship had finished 8 hours early (r = -8), the penalty would have been just 0.1 times 8 = 0.8.

=== step === concept
## Checking the 4-Ship Trace in R

Score `c(6, 7, 9, 18)` across guesses `8`, `10`, `15`, and `18`. In R, `(r < 0)` acts as `1`/`0`, and `sapply()` runs `pb_1d()` for each guess.

```r
# Score candidate dock-time guesses on the 4-ship shift
y_tiny <- c(6, 7, 9, 18)
pb_1d <- function(guess, tau) {
  r <- y_tiny - guess
  sum(r * (tau - (r < 0)))
}

guesses <- c(8, 10, 15, 18)
data.frame(
  guess = guesses,
  loss_50 = sapply(guesses, pb_1d, tau = 0.50),
  loss_90 = sapply(guesses, pb_1d, tau = 0.90)
)
#>   guess loss_50 loss_90
#> 1     8       7    10.2
#> 2    10       8     8.0
#> 3    15      13     5.0
#> 4    18      16     3.2
```

At `tau = 0.50`, `loss_50` is exactly half the absolute error (`7` vs `14` at `8`, `8` vs `16` at `10`), so the median `8` wins.

At `tau = 0.90`, `guess = 10` (`r = -4, -3, -1, +8`) costs `0.4 + 0.3 + 0.1 = 0.8` on early ships and `7.2` on the late ship, totaling `8.0`.

Moving to `18` erases that `7.2` penalty while charging only `0.1` per hour on the three faster ships (`1.2 + 1.1 + 0.9 = 3.2` total, `+2.4` above `0.8`), dropping total loss to `3.2`.

On 4 ships, `loss_90` bottoms out at `18`: each `+1` hr step above `9` saves `0.9` on the 18-hr ship while costing `0.3` on the other three (net `-0.6` per hour).

=== step === quiz
## Match Loss Rules to What They Target

Pair each loss rule with the conditional summary (the summary for a given cargo load) it minimizes.

::match {"gate":true, "prompt":"Match each loss function to its target:", "pairs":[["Squared error: sum(r^2)","Conditional mean (OLS)"],["Symmetric check loss (tau = 0.50)","Conditional median"],["Tilted check loss (tau = 0.90)","Upper tail (9 in 10 finish by this time)"],["Tilted check loss (tau = 0.10)","Fast end (1 in 10 finish by this time)"]],"ok":"Clean match. Changing one number (tau) lets the exact same check-loss formula target the fast tail, the middle, or the slow tail.", "no":"Look at which side of the residual gets penalized harder: equal linear arms hit the median, squaring hits the mean, and a larger tau pulls the line upward."}
::hint When tau = 0.90, running late hurts 9 times more than finishing early, pushing the prediction high.
::hint When tau = 0.50, both sides have weight 0.5, splitting the observations evenly.

=== step === concept
## Writing the Pinball Loss Function for a Line

Moving from a single number `guess` to a straight regression line takes one tiny swap: replace `guess` with `b[1] + b[2] * x`, where the intercept `b[1]` and slope `b[2]` are packed into a single vector `b` so `optim()` can tune both together.

```r
# Evaluate tau = 0.50 pinball loss on two candidate lines for the 200 ships
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)

pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}

c(flat = pinball(c(5, 0), load, hours, 0.50),
  sloped = pinball(c(1.2, 1.2), load, hours, 0.50))
#>   flat sloped 
#>  170.9   73.4
```

A flat line at `5` hours scores a hefty `170.9` in total check loss across the 200 ships. The sloped line `1.2 + 1.2 * load` cuts that loss more than in half to `73.4`. Lower check loss means a better fit for that specific quantile `tau`.

=== step === tryit
## Code the Pinball Loss Yourself

Fill in the two blanks inside `pinball()`: one sets the zero cutoff that flags negative residuals, and the other passes the target quantile argument. Then run the code to verify your function returns `8` on the 4-ship shift at `guess = 10` and `tau = 0.90`.

```r
# Compute pinball loss for a line b = c(intercept, slope) at quantile tau
pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (____ - (r < ____)))
}

# Test it on the 4-ship shift with b = c(10, 0) and tau = 0.90
pinball(c(10, 0), c(4, 4, 4, 4), c(6, 7, 9, 18), 0.90)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(pinball)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*pinball[ \\t]*(?:<-|=)[ \\t]*function[ \\t]*[(][^)#\\n]*\\btau\\b[^)#\\n]*[)][ \\t]*[{][ \\t]*(?:(?:#[^\\n}]*)?\\n(?:[ \\t]*#[^\\n}]*\\n|[ \\t]*\\n)*[ \\t]*)?r[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:y[ \\t]*-[ \\t]*[(][ \\t]*(?:b\\x5B1\\x5D[ \\t]*\\+[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)|(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)[ \\t]*\\+[ \\t]*b\\x5B1\\x5D)[ \\t]*[)]|y[ \\t]*-[ \\t]*b\\x5B1\\x5D[ \\t]*-[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)|y[ \\t]*-[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)[ \\t]*-[ \\t]*b\\x5B1\\x5D))\\s*[)]|(?:(?:y[ \\t]*-[ \\t]*[(][ \\t]*(?:b\\x5B1\\x5D[ \\t]*\\+[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)|(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)[ \\t]*\\+[ \\t]*b\\x5B1\\x5D)[ \\t]*[)]|y[ \\t]*-[ \\t]*b\\x5B1\\x5D[ \\t]*-[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)|y[ \\t]*-[ \\t]*(?:b\\x5B2\\x5D[ \\t]*\\*[ \\t]*x|x[ \\t]*\\*[ \\t]*b\\x5B2\\x5D)[ \\t]*-[ \\t]*b\\x5B1\\x5D)))[ \\t]*(?:;|(?:#[^\\n}]*)?\\n(?:[ \\t]*#[^\\n}]*\\n|[ \\t]*\\n)*)[ \\t]*(?:return[ \\t]*[(][ \\t]*(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:r[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)])))|(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)])))[ \\t]*\\*[ \\t]*r|ifelse[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r))\\s*[)]|(?:(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)))[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r[ \\t]*[)]|ifelse[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:r\\s*>=\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*<=\\s*r))\\s*[)]|(?:(?:r\\s*>=\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*<=\\s*r)))[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*[)]|pmax[ \\t]*[(][ \\t]*(?:tau[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r|(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r)[ \\t]*[)])[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?sum[ \\t]*[(][ \\t]*(?:r[ \\t]*\\*[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)])))|(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*(?:(?:base::)?as\\.(?:numeric|integer)[ \\t]*[(][ \\t]*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)[ \\t]*[)]|[(]\\s*(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)\\s*[)])))[ \\t]*\\*[ \\t]*r|ifelse[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r))\\s*[)]|(?:(?:r\\s*<\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*>\\s*r)))[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r[ \\t]*[)]|ifelse[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:r\\s*>=\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*<=\\s*r))\\s*[)]|(?:(?:r\\s*>=\\s*0(?:\\.0+)?(?![0-9.])|0(?:\\.0+)?(?![0-9.])\\s*<=\\s*r)))[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*[)]|pmax[ \\t]*[(][ \\t]*(?:tau[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r|(?:[(]\\s*(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.]))\\s*[)]|(?:tau[ \\t]*-[ \\t]*1(?:\\.0+)?(?![0-9.])))[ \\t]*\\*[ \\t]*r[ \\t]*,[ \\t]*tau[ \\t]*\\*[ \\t]*r)[ \\t]*[)])[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n}]*)?(?:[}]|$|\\n)))[\\s\\S]*$","gate":true,"ok":"Your pinball() function works for every quantile tau and matches the hand trace (8) on the 4-ship shift.","no":"Keep the function general using the tau argument (not a fixed number like 0.9) and compare residual r against 0."}
::hint The first blank holds the target quantile argument passed into the function.
::hint The indicator flips from 0 to 1 whenever the residual r drops below zero.
::solution
```r
# Compute pinball loss for a line b = c(intercept, slope) at quantile tau
pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}

# Test it on the 4-ship shift with b = c(10, 0) and tau = 0.90
pinball(c(10, 0), c(4, 4, 4, 4), c(6, 7, 9, 18), 0.90)
```

=== step === concept
## Fitting Three Quantile Lines with optim()

Now hand `pinball()` to base R's `optim()` function, starting from the ordinary least squares line `coef(lm(hours ~ load))`; `$par` extracts the winning `(intercept, slope)` pair from `optim()`. In production R projects, `quantreg::rq()` solves this exact problem with a fast linear-programming solver, while `optim()` in base R lets you see and verify every piece directly.

```r
# Fit q10, median (q50), OLS mean, and q90 lines on the 200-ship log
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)
pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}
ols <- coef(lm(hours ~ load))
fit_q <- function(tau) optim(ols, pinball, x = load, y = hours, tau = tau)$par
lines_tbl <- rbind(q10 = fit_q(0.10), q50 = fit_q(0.50), ols = ols, q90 = fit_q(0.90))
colnames(lines_tbl) <- c("intercept", "slope")
round(lines_tbl, 3)
#>     intercept slope
#> q10     1.233 0.967
#> q50     1.200 1.200
#> ols     1.213 1.292
#> q90     1.285 1.728
```

Every line starts at almost the same intercept (around `1.2` hours), yet their slopes climb sharply across quantiles: `0.967` for the fast 10th percentile, `1.200` for the median, `1.292` for the OLS mean, and `1.728` for the slow 90th percentile.

Note that `fit_q(0.50)` lands on exactly `(1.200, 1.200)`, the same answer you get by minimizing `sum(abs(r))`.

=== step === concept
## Reading the Fanning Quantile Slopes

Plotting those four fitted lines right over all 200 ships turns that small slope table into an immediate dock-scheduling picture.

<img src="www/lesson-diagrams/Modeling-the-Median-and-the-Tails/quantile-fan.svg" alt="Scatterplot of 200 container ships showing unloading hours fanning out by cargo load with fitted q10, q50 median, OLS mean, and q90 regression lines" class="lesson-diagram">

Each extra 100 containers adds `0.97` hours for fast ships (`q10`), `1.20` hours for typical ships (`q50`), `1.29` hours for the OLS mean, and `1.73` hours for the slowest 10% (`q90`), nearly **1.8 times** steeper than the fast tail.

At 500 containers (`load = 5`), the OLS mean line predicts `7.68` hours (leaving 17 of the 40 heavy ships running late). The `q90` line warns you to plan `9.93` hours instead, over 2 hours higher.

=== step === quiz
## Check Your Reading of the Slopes

Complete the sentence using the fitted slopes from the 200-ship unloading log.

::fill-blank {"gate":true, "prompt":"Because unloading delays fan out with cargo size, the ___ slope (1.73 hrs per 100 containers) is steeper than the ___ slope (1.29) and the ___ slope (0.97).","blanks":["90th-percentile","mean","10th-percentile"],"bank":["90th-percentile","mean","10th-percentile","median","intercept"],"ok":"Exactly right. The lines fan apart from bottom to top: q10 (0.97), q50 median (1.20), OLS mean (1.29), and q90 (1.73).", "no":"Match each slope to its line in the diagram: 1.73 is the steepest top line, 1.29 is the dashed OLS line, and 0.97 is the flattest bottom line."}
::hint The slowest ships grow worst with larger cargo loads, so the steepest slope belongs to the top quantile.
::hint Remember the median slope is 1.20, slightly below the dashed OLS line at 1.29.

=== step === concept
## Checking Coverage: Did Each Line Hit Its Target?

After fitting any quantile line with `optim()`, verify it with one simple sanity check: **empirical coverage**, `mean(hours <= y_hat)`, which averages `TRUE`/`FALSE` as `1`/`0` to give the fraction of real ships finishing at or before your line's prediction. In the code below, `apply(..., 1, ...)` runs that check on each row of `lines_tbl`.

```r
# Check the share of all 200 ships at or below each fitted line
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)
pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}
ols <- coef(lm(hours ~ load))
fit_q <- function(tau) optim(ols, pinball, x = load, y = hours, tau = tau)$par
lines_tbl <- rbind(q10 = fit_q(0.10), q50 = fit_q(0.50), ols = ols, q90 = fit_q(0.90))
round(apply(lines_tbl, 1, function(b) mean(hours <= b[1] + b[2] * load)), 3)
#>   q10   q50   ols   q90 
#> 0.095 0.510 0.595 0.900
```

Look how closely every quantile line hits its target: `q10` covers `0.095` (9.5%, right beside 10%), `q50` covers `0.510` (51.0%, beside 50%), and `q90` covers `0.900` (exact 90.0%).

Because `hours` is rounded to 0.1-hour ties (and `optim()` stops at a small numerical tolerance on the kinked loss), coverage can sit slightly off `tau`, yet landing within a percentage point or two is a quick sanity check that the lines sit in the right place.

Meanwhile, the `ols` mean line sits at `0.595`, meaning 81 of the 200 ships (`40.5%`) actually take longer than the mean line predicts.

=== step === quiz
## Predict What One 40-Hour Storm Does

Now that coverage confirms the lines sit where they should, test how an extreme storm outlier shakes the OLS mean versus the quantile fits.

Suppose one 500-container ship (`hours[161]`, originally `8.7` hours) gets trapped in a severe storm and takes `40` hours to unload.

Before running R, predict how the **OLS mean slope** (`1.292`) and the **median slope** (`q50`, `1.200`) change.

::predict {"correct":2, "gate":true, "code":"hours_storm <- hours\nhours_storm[161] <- 40", "ok":"Yes. OLS squares the huge extra error and tilts upward, whereas median check loss gives that ship the exact same upward pull whether it sits at 8.7 or 40 hours.", "no":"Think about how each loss scores a ship moving from 8.7 hours to 40 hours: squared error explodes quadratically, while pinball loss at tau = 0.50 grows only linearly (constant slope 0.5)."}
- Both slopes jump upward by about 0.16 hours per 100 containers.
- The OLS mean slope jumps upward, while the median slope stays right at 1.200.
- The median slope jumps upward, while the OLS slope stays flat because 199 ships did not move.
::hint Remember our 4-ship shift: why did the 18-hour ship pull the mean to 10 while leaving the median at 8?
::hint At tau = 0.50, moving a point from 8.7 hours to 40 hours leaves it on the exact same side of the line.

=== step === concept
## Why the Median Line Ignores the 40-Hour Storm

Let us swap `hours[161]` from `8.7` to `40` hours and refit OLS, the median (`q50`), and the 90th percentile (`q90`).

<img src="www/lesson-diagrams/Modeling-the-Median-and-the-Tails/storm-outlier-pull.webp" alt="A dock gantry crane lifting one ochre shipping container high above three rising stacks of tan containers, with a dashed charcoal line tilting steeply toward it while a solid green line runs steadily across the tan stacks" data-caption="One extreme ochre delay pulls the dashed charcoal mean line steeper, while the green median line stays steady across the tan stacks." class="lesson-intuition-img">

```r
# Replace one 500-container ship (8.7 hrs) with a 40-hour storm delay
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)
pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}
hours_storm <- replace(hours, 161, 40)
ols_after <- coef(lm(hours_storm ~ load))
res <- rbind(
  ols_before = coef(lm(hours ~ load)), ols_after = ols_after,
  q50_after = optim(ols_after, pinball, x = load, y = hours_storm, tau = 0.50)$par,
  q90_after = optim(ols_after, pinball, x = load, y = hours_storm, tau = 0.90)$par)
round(res, 3)
#>            (Intercept)  load
#> ols_before       1.213 1.292
#> ols_after        0.900 1.449
#> q50_after        1.200 1.200
#> q90_after        1.250 1.750
```

That single storm ship pushes the OLS slope from `1.292` up to `1.449` (`+0.157` hours per 100 containers) and drops the OLS intercept from `1.213` to `0.900`, because squaring the extra error adds over `1,000` squared hours to the loss.

Yet `q50_after` stays locked at `(1.200, 1.200)`, unchanged from `(1.200, 1.200)` before! Even `q90_after` nudges by only `+0.022` (from `1.728` to `1.750`), because pinball loss pulls based on side rather than squared distance.

Specifically, `8.7` was already above `q50` (`7.20`), so jumping to `40` kept it on the exact same side, whereas `8.7` sat below `q90` (`9.93`) and crossed above it at `40`, flipping that single ship's pull.

=== step === tryit
## Fit the 75th Percentile and Check Its Coverage

Return to the clean 200-ship log (`hours`, without the storm ship) to practice fitting a new quantile line at `tau = 0.75`.

Fill in the two blanks to fit the **75th-percentile line** (`tau = 0.75`) using `optim()`, then compute empirical coverage `mean(hours <= yhat75)`.

```r
# 200-ship port unloading log (cargo load in hundreds of containers)
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)

pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}

# Fit the 75th-percentile line and check the share of ships at or below it
b75 <- optim(coef(lm(hours ~ load)), pinball, x = load, y = hours, tau = ____)$par
yhat75 <- b75[1] + b75[2] * load
mean(hours <= ____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(b75|yhat75)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:yhat75[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb75\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b75[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*b75[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?optim[ \\t]*[(]\\s*(?:par\\s*=\\s*)?(?:stats::)?coef[ \\t]*[(]\\s*(?:stats::)?lm[ \\t]*[(]\\s*hours\\s*~\\s*load\\s*[)]\\s*[)]\\s*,\\s*(?:fn\\s*=\\s*)?pinball\\s*,(?=[^()#;]*\\bx\\s*=\\s*load(?![\\w.]))(?=[^()#;]*\\by\\s*=\\s*hours(?![\\w.]))(?=[^()#;]*\\btau\\s*=\\s*(?:0?\\.750*|3\\s*/\\s*4)(?![0-9.]))(?![^()#;]*\\b(?:x\\s*=\\s*hours|y\\s*=\\s*load)(?![\\w.]))[^()#;]*[)][ \\t]*(?:\\$[ \\t]*par|\\x5B\\x5B\\s*(?:\"par\"|\\x27par\\x27)\\s*\\x5D\\x5D)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*yhat75[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D))\\s*[)]|(?:(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*yhat75|yhat75\\s*>=\\s*hours)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*yhat75|yhat75\\s*>=\\s*hours)[ \\t]*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*yhat75|yhat75\\s*>=\\s*hours)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*yhat75|yhat75\\s*>=\\s*hours)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n\"\\x27]*;)?[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)|(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)\\s*>=\\s*hours)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)|(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)\\s*>=\\s*hours)[ \\t]*[)])[ \\t]*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)|(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)\\s*>=\\s*hours)[ \\t]*[)][ \\t]*,[ \\t]*(?:digits[ \\t]*=[ \\t]*)?[0-9]+[ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:hours\\s*<=\\s*(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)|(?:b75\\x5B1\\x5D[ \\t]*\\+[ \\t]*b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load|b75\\x5B2\\x5D[ \\t]*\\*[ \\t]*load[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D|load[ \\t]*\\*[ \\t]*b75\\x5B2\\x5D[ \\t]*\\+[ \\t]*b75\\x5B1\\x5D)\\s*>=\\s*hours)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$","gate":true,"ok":"Nice work. You get slope 1.525 (between median 1.200 and q90 1.728) and coverage 0.74, right next to your 0.75 target.","no":"Set tau = 0.75 inside optim() and compare hours against the fitted prediction vector yhat75 inside mean()."}
::hint Pass the decimal quantile 0.75 to tau.
::hint The second blank takes the predicted unloading times stored right above the mean() line.
::solution
```r
# 200-ship port unloading log (cargo load in hundreds of containers)
set.seed(1)
load <- rep(1:5, each = 40)
hours <- round(1.2 + 0.9 * load + rexp(200, rate = 1 / (0.4 * load)), 1)

pinball <- function(b, x, y, tau) {
  r <- y - (b[1] + b[2] * x)
  sum(r * (tau - (r < 0)))
}

# Fit the 75th-percentile line and check the share of ships at or below it
b75 <- optim(coef(lm(hours ~ load)), pinball, x = load, y = hours, tau = 0.75)$par
yhat75 <- b75[1] + b75[2] * load
mean(hours <= yhat75)
```

=== step === quiz
## Put the Quantile Workflow in Order

Arrange the four steps of fitting and auditing a quantile regression line from start to finish.

::reorder {"gate":true, "prompt":"Order these steps from first to last:", "ok":"All four steps in order. You now have a complete, repeatable workflow for modeling medians and tails in base R.", "no":"Start by inspecting the spread in the data, then define the loss, minimize it with optim(), and finally verify empirical coverage."}
- Inspect unloading spread across cargo loads to spot fanning variance.
- Define the asymmetric pinball loss for your target quantile tau.
- Minimize that loss with optim() starting from coef(lm(y ~ x)) for each tau.
- Verify empirical coverage lands near tau and compare slopes across quantiles.
::hint You cannot minimize a loss function before you write it.
::hint Checking empirical coverage happens after fitting the line.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [Koenker and Bassett (1978), Regression Quantiles, Econometrica 46(1), 33-50](https://doi.org/10.2307/1913643)
- [R stats manual: optim()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optim.html)
- [R stats manual: quantile()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html)
- [CRAN package quantreg](https://CRAN.R-project.org/package=quantreg)

=== step === complete
## Lesson Complete

You can now explain why asymmetric pinball loss aims a regression line at any quantile `tau` instead of the mean, trace the `9:1` penalty ratio at `tau = 0.90` by hand, and fit conditional lines from scratch in base R using `optim()`.

You also saw how diverging slopes expose fanning tail risk that OLS hides, why the median line resists extreme vertical outliers, and how `mean(hours <= y_hat)` audits empirical coverage. Next, you will explore regression methods built specifically to downweight extreme outliers while still estimating the center of the data.
