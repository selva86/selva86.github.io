---
title: "Multivariate Measurement and Missing Data Lesson 5: Item Response Theory (IRT)"
post_type: "LESSON"
curriculum_id: "4.150.5"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-multivariate"
course_title: "Multivariate Measurement and Missing Data"
course_lesson: "5"
course_total: "7"
course_landing: "Multivariate-Measurement-and-Missing-Data-Course.html"
course_prev: "Fitting-a-Model-of-How-Things-Relate.html"
course_next: "MCAR-MAR-and-MNAR-Told-Apart.html"
target_minutes: "11"
catalog_blurb: "Model 1PL and 2PL item curves, ability, and test precision."
description: "Learn 1PL and 2PL item characteristic curves, maximum likelihood ability estimation, and conditional test precision in base R."
---

=== step === cover
## Item Response Theory (IRT)

<img src="www/lesson-scenes/Item-Response-Theory-and-the-Difficulty-of-a-Question.svg" alt="Two archery targets side by side: a wide easy target with two loose arrows and a small tight bullseye with two centered arrows, joined by an equals sign." class="lesson-scene-img">

At a community archery club, Coach Tomas runs a four-target pass/fail qualification before issuing outdoor lane badges. Each archer takes one scored arrow per target, moving from a wide close ring to a narrow distant bullseye.

Two new members, Devon and Nadia, both finish with 2 hits out of 4. Devon clears the two easy close targets and misses both tough ones, while Nadia misses both easy close ones early and nails both tough distant ones. On the tally sheet, they are dead tied.

How do you estimate an archer's skill from which targets they hit, and know how reliable that estimate is across skill levels?

=== step === concept
## Meet the Four Targets

To look past raw counts, we first lay out the exact pass/fail results for each archer. A `1` records a hit and a `0` records a miss.

| Target | Setup | Devon (`y`) | Nadia (`y`) |
| --- | --- | --- | --- |
| Close | Wide ring at 10 m | 1 | 0 |
| Mid | Standard ring at 18 m | 1 | 0 |
| Wind | Narrow gate, crosswind | 0 | 1 |
| Long | Tight bullseye at 40 m | 0 | 1 |

Each row is one item, and `sum(y)` gives the raw count (2 for both archers). To compare them, **Item Response Theory (IRT)** places every archer and every target on one shared hidden scale called **latent ability**, written `theta`.

Typical club archers sit near `theta = 0`. Negative values represent below-average skill, and positive values represent above-average skill.

=== step === concept
## Difficulty (`b`): Where a Hit Turns 50/50

Start at `theta = 0`: an average archer should hit the wide close ring easily and the tight distant bullseye rarely.

Each target has a **difficulty** `b` on the `theta` scale where hit probability is 50%. Coach Tomas takes `b = -1.5, -0.4, 0.4, 1.3` as given from prior club shoots.

The **1-parameter logistic (1PL)** model turns `theta - b` into a probability with `plogis()`. Here `0 - b` subtracts each element of `b` from `0` (positive when skill exceeds difficulty, negative when below).

`plogis()` maps any number between `0` and `1`, returning `0.5` at input `0`.

```r
# 1PL hit probabilities at theta = 0 for the four targets
b <- c(-1.5, -0.4, 0.4, 1.3)
p_avg <- plogis(0 - b)
names(p_avg) <- c("close", "mid", "wind", "long")
round(p_avg, 3)
#> close   mid  wind  long 
#> 0.818 0.599 0.401 0.214 
```

At `theta = 0`, hit probabilities are `81.8%` on `close` (`b = -1.5`), `59.9%` on `mid` (`b = -0.4`), `40.1%` on `wind` (`b = 0.4`), and `21.4%` on `long` (`b = 1.3`).

=== step === quiz
## Quick Check: Right at Difficulty `b`

The `wind` target has difficulty `b = 0.4`. Predict what this 1PL expression prints for an archer whose ability equals that difficulty (`theta = 0.4`).

::predict {"correct":2, "gate":true, "code":"plogis(0.4 - 0.4)", "ok":"Right! When theta equals b, the gap is 0, and plogis(0) returns exactly 0.5 (a 50/50 coin flip).", "no":"Compute the difference inside plogis() first, then remember what the logistic S-curve returns at input 0."}
- 0
- 0.5
- 1
- 0.4
::hint Subtract 0.4 from 0.4 before passing the result to plogis().
::hint The logistic curve crosses its exact midpoint, 0.5, when the input is 0.

=== step === concept
## Reading One Curve Across Ability

Checking `theta = 0` gives just one slice. Plotting hit probability across every ability level from `-3` to `3` draws an **item characteristic curve (ICC)** for each target.

<img src="www/lesson-diagrams/Item-Response-Theory-and-the-Difficulty-of-a-Question/icc-1pl.svg" alt="Four parallel S-shaped 1PL item characteristic curves for Close, Mid, Wind, and Long crossing p equals 0.50 at b values -1.5, -0.4, 0.4, and 1.3." class="lesson-diagram">

Notice that every 1PL curve shares the exact same S-shape and steepness because every item shares a log-odds multiplier of `1.0` (`1 * (theta - b)`, not the rise-over-run slope on the probability axis, which is `0.25` at `p = 0.50`).

Only `b` changes, sliding each curve left for easier targets or right for harder targets so it crosses `p = 0.50` right at `b`.

That single number per item (`b`) is why this model is called **1PL** (one parameter logistic).

=== step === concept
## Scoring Devon and Nadia Under 1PL

Now let us score both archers from their hits (`1`) and misses (`0`) using **maximum likelihood**.

Each hit contributes probability `p` and each miss contributes `1 - p`; taking `log()` lets us sum all four targets into one log-likelihood score for any `theta` (so `y * log(p) + (1 - y) * log(1 - p)` picks `log(p)` when `y = 1` and `log(1 - p)` when `y = 0`).

Here, `ll_1pl()` computes that sum, and `optimize()` searches `interval = c(-5, 5)` for the peak (`maximum = TRUE`). It returns `$maximum` (the best-fitting ability `theta_hat`) and `$objective` (the log-likelihood height at that peak).

```r
# Estimate 1PL ability (shared slope = 1) with optimize()
b <- c(-1.5, -0.4, 0.4, 1.3)
devon <- c(1, 1, 0, 0)
nadia <- c(0, 0, 1, 1)

ll_1pl <- function(theta, y) {
  p <- plogis(theta - b)
  sum(y * log(p) + (1 - y) * log(1 - p))
}

fit_d1 <- optimize(ll_1pl, interval = c(-5, 5), y = devon, maximum = TRUE)
fit_n1 <- optimize(ll_1pl, interval = c(-5, 5), y = nadia, maximum = TRUE)
round(c(devon_theta = fit_d1$maximum, devon_ll = fit_d1$objective,
        nadia_theta = fit_n1$maximum, nadia_ll = fit_n1$objective), 3)
#> devon_theta    devon_ll nadia_theta    nadia_ll 
#>      -0.040      -1.468      -0.040      -5.068 
```

Surprise: both archers land on the **exact same** `theta_hat = -0.040`! Nadia's peak log-likelihood is much lower (`-5.068` vs `-1.468`), meaning her unusual pattern looks less likely under the model, yet her ability estimate still ties Devon's.

=== step === quiz
## Interpreting the 1PL Surprise

Devon hit `(1, 1, 0, 0)` and Nadia hit `(0, 0, 1, 1)` on the same four targets (`b = -1.5, -0.4, 0.4, 1.3`). Under 1PL, both got `theta_hat = -0.040`, while Nadia's peak log-likelihood dropped from `-1.468` to `-5.068`. What does that tell you?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exactly. Nadia's pattern is less probable overall, which pushes the curve downward, but its peak still lands at the exact same theta_hat.", "no":"Look at both printed values together: theta_hat did not move from -0.040, while the log-likelihood height fell by 3.600."}
- 1PL ranks Nadia above Devon because her peak log-likelihood is further from zero.
- 1PL finds Nadia's pattern less likely overall, yet still gives her the exact same ability estimate as Devon.
- `optimize()` stopped early before finding Nadia's true peak inside `-5` to `5`.
- Difficulty `b` was ignored when computing Nadia's log-likelihood height.
::hint Compare `devon_theta` and `nadia_theta` side by side first.
::hint A more negative log-likelihood means a smaller probability, not a higher ability estimate.

=== step === concept
## Why 1PL Always Ties Equal Raw Counts

That tie is not a quirk of our four numbers. Because log-odds equals `theta - b`, each target's log-likelihood term simplifies cleanly:

- Expanding `(1 - y) * log(1 - p)` and grouping the `y` terms turns `y * log(p) + (1 - y) * log(1 - p)` into `y * log(p / (1 - p)) + log(1 - p)`.
- Because `log(p / (1 - p))` is the log-odds (`theta - b`), that becomes `y * (theta - b) + log(1 - p)`.
- Summing across all four targets gives `sum(y) * theta - sum(y * b) + sum(log(1 - p))`.
- The third piece ignores `y`, and `-sum(y * b)` is a flat constant that ignores `theta`.

With `b = (-1.5, -0.4, 0.4, 1.3)`, check our exact shift: `-sum(b * devon) = -((-1.5) + (-0.4)) = 1.9` and `-sum(b * nadia) = -(0.4 + 1.3) = -1.7`. Taking the difference `-1.7 - 1.9 = -3.6`, Nadia's curve sits exactly `3.600` units lower (Nadia `-5.068` minus Devon `-1.468` = `-3.600`) at every single `theta`.

Sliding a curve straight down never moves its peak left or right. Only `sum(y) * theta` mixes the data with `theta`, so in 1PL the **raw count is a sufficient statistic**: every 2/4 pattern ties.

=== step === concept
## Discrimination (`a`): How Steeply a Target Separates Skill

Wait: on Coach Tomas's range, not all targets separate skilled archers from beginners equally well. A distracted archer can miss the wide close ring, and a lucky beginner can clip it, so its curve rises gradually.

The crosswind gate and long bullseye are different: a small gain in form turns a rare hit into a reliable hit, so their curves rise steeply. The **2-parameter logistic (2PL)** model adds a slope called **discrimination**, written `a`, inside `plogis(a * (theta - b))`.

<img src="www/lesson-diagrams/Item-Response-Theory-and-the-Difficulty-of-a-Question/icc-2pl.svg" alt="Four 2PL item characteristic curves with unequal slopes: Close is flat (a=0.7, b=-1.5), Mid is moderate (a=1.0, b=-0.4), Wind is steep (a=2.2, b=0.4), and Long is steepest (a=2.5, b=1.3)." class="lesson-diagram">

All four curves still cross `p = 0.50` at their exact same `b` values (`-1.5, -0.4, 0.4, 1.3`), while their `a` values rise from `0.7` (`close`) and `1.0` (`mid`) to `2.2` (`wind`) and `2.5` (`long`).

Higher `a` tilts a curve steeper around `b`, turning it into a sharper separator of skill, and setting `a = 1` for every item reduces 2PL right back to 1PL.

=== step === quiz
## Match Each IRT Concept

Pair each term with the exact job it performs in our 1PL and 2PL models.

::match {"gate":true, "prompt":"Match each term on the left to its meaning on the right.", "pairs":[["Difficulty b","Ability where hit probability equals 0.50"],["Discrimination a","Slope controlling how steeply the curve rises"],["1PL model","Same slope for every item; raw count decides theta_hat"],["2PL model","Allows slopes to differ across items"]],"ok":"Clean match! Parameter b sets left-right position, parameter a sets steepness, and allowing a to vary moves us from 1PL to 2PL.", "no":"Separate position (where p reaches 0.50) from steepness (how fast p climbs across ability), and recall how many parameters vary per item."}
::hint Remember which letter shifts a curve left or right versus tilting it steeper.
::hint 1PL has one parameter per item; 2PL adds a second parameter per item.

=== step === concept
## Computing 2PL Hit Probabilities in R

With `a = c(0.7, 1.0, 2.2, 2.5)` and `b = c(-1.5, -0.4, 0.4, 1.3)`, let us compare a below-average archer (`theta = -1`) against an above-average archer (`theta = 1`). In R, `theta - b` subtracts each element of `b` from the single number `theta`, and `a * (...)` multiplies element by element.

```r
# Compare 2PL hit probabilities for a below-average and above-average archer
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)

p_low  <- plogis(a * (-1 - b))
p_high <- plogis(a * (1 - b))
data.frame(
  target = c("close", "mid", "wind", "long"),
  low_m1 = round(p_low, 3),
  high_p1 = round(p_high, 3),
  jump = round(p_high - p_low, 3)
)
#>   target low_m1 high_p1  jump
#> 1  close  0.587   0.852 0.265
#> 2    mid  0.354   0.802 0.448
#> 3   wind  0.044   0.789 0.745
#> 4   long  0.003   0.321 0.318
```

Look at the `jump` column between `theta = -1` and `theta = 1`. The flat `close` target (`a = 0.7`) rises modestly from `0.587` to `0.852` (a `0.265` jump), while the sharp `wind` target (`a = 2.2`) leaps from `0.044` to `0.789` (a massive `0.745` jump).

Even though `long` has the highest slope (`a = 2.5`), it jumps only `0.318` across that same range because its difficulty `b = 1.3` sits above `theta = 1`, so its steep middle has barely begun inside that window.

=== step === tryit
## Try It: Compute 2PL Probabilities at `theta = 0.4`

Fill in the blank to compute 2PL hit probabilities for all four targets at `theta = 0.4` using `plogis()`, `a`, and `b`, and store the result in `p_check`. Check that the `wind` target (position 3, where `b = 0.4`) lands right at `0.500`.

```r
# Compute 2PL hit probabilities at theta = 0.4
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
p_check <- plogis(____)
round(p_check, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(a|b|p_check)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p_check[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\ba\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a[ \\t]*(?:<-|=)(?![=])|p_check[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c[ \\t]*[(][ \\t]*0\\.7[ \\t]*,[ \\t]*1(?:\\.0)?[ \\t]*,[ \\t]*2\\.2[ \\t]*,[ \\t]*2\\.5[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b[ \\t]*(?:<-|=)[ \\t]*(?:base::)?c[ \\t]*[(][ \\t]*-1\\.5[ \\t]*,[ \\t]*-0\\.4[ \\t]*,[ \\t]*0\\.4[ \\t]*,[ \\t]*1\\.3[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_check[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a)))[ \\t]*[)])\\s*[)]|(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*0?\\.40?[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a)))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*theta[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:0?\\.40?)\\s*[)]|(?:0?\\.40?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*theta[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*theta[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_check[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a)))[ \\t]*[)])\\s*[)]|(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:q[ \\t]*=[ \\t]*)?(?:[(]\\s*(?:(?:a\\s*\\*\\s*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a))\\s*[)]|(?:(?:a\\s*\\*\\s*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]\\s*\\*\\s*a)))[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_check[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btheta\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*theta[ \\t]*(?:<-|=)(?![=]))))[\\s\\S]*$", "gate":true, "ok":"Nice! You got 0.791, 0.690, 0.500, and 0.095, with the wind target hitting exactly 0.500 because theta equals its difficulty b = 0.4.", "no":"Multiply discrimination a by the difference (0.4 - b) inside plogis(), and leave the provided vectors a and b unchanged."}
::hint Subtract b from 0.4 (not the reverse) so higher ability raises hit probability.
::hint Multiply that difference by a before wrapping it in plogis().
::solution
```r
# Compute 2PL hit probabilities at theta = 0.4
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
p_check <- plogis(a * (0.4 - b))
round(p_check, 3)
#> [1] 0.791 0.690 0.500 0.095
```

=== step === concept
## Breaking the 2/4 Tie Under 2PL

Now plug those exact 2PL slopes (`a = c(0.7, 1.0, 2.2, 2.5)`) into maximum likelihood for Devon (`1, 1, 0, 0`) and Nadia (`0, 0, 1, 1`). Everything stays identical to our 1PL run except `plogis(a * (theta - b))`.

```r
# Estimate 2PL ability (unequal slopes a) with optimize()
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
devon <- c(1, 1, 0, 0)
nadia <- c(0, 0, 1, 1)

ll_2pl <- function(theta, y) {
  p <- plogis(a * (theta - b))
  sum(y * log(p) + (1 - y) * log(1 - p))
}

fit_d2 <- optimize(ll_2pl, interval = c(-5, 5), y = devon, maximum = TRUE)
fit_n2 <- optimize(ll_2pl, interval = c(-5, 5), y = nadia, maximum = TRUE)
round(c(devon_theta = fit_d2$maximum, devon_ll = fit_d2$objective,
        nadia_theta = fit_n2$maximum, nadia_ll = fit_n2$objective), 3)
#> devon_theta    devon_ll nadia_theta    nadia_ll 
#>      -0.104      -1.190       1.326      -4.781 
```

The tie is broken decisively! Devon lands at `theta_hat = -0.104` while Nadia climbs to `theta_hat = 1.326`, a gap of **1.430 units** on the ability scale from the exact same 2/4 raw count.

=== step === concept
## Visualizing the Peak Shift: 1PL vs 2PL

Comparing both log-likelihood plots side by side makes the entire mechanism obvious at a glance.

<img src="www/lesson-diagrams/Item-Response-Theory-and-the-Difficulty-of-a-Question/ll-1pl-vs-2pl.svg" alt="Two-panel plot comparing Devon and Nadia log-likelihood curves: under 1PL both peak at -0.04 shifted vertically by -3.60; under 2PL Devon peaks at -0.10 and Nadia peaks at 1.33." class="lesson-diagram">

In 1PL, only `sum(y) * theta` mixed the data `y` with `theta`; multiplying `(theta - b)` by `a` in 2PL turns that term into `sum(a * y) * theta`. Devon's hits weight up to `0.7 + 1.0 = 1.7`, while Nadia's sharp hits weight up to `2.2 + 2.5 = 4.7`, pulling her peak far to the right.

Notice why `a`, not `b`, breaks the tie: if all four targets shared one equal slope (even `a = 1.5`), then `1.5 * sum(y)` would depend only on the raw count again, and every 2/4 pattern would tie.

=== step === quiz
## Check: What Actually Breaks a Raw-Score Tie?

Select every statement that is **true** for Coach Tomas's four-target qualification (`b = -1.5, -0.4, 0.4, 1.3`).

::multi-select {"correct":[1,3], "gate":true, "ok":"Spot on! Equal slopes always tie equal raw counts regardless of b, while unequal slopes let sharper hits carry more weight in theta_hat.", "no":"Remember which parameter multiplies theta in the weighted score, and which parameter only shifts an ICC curve horizontally."}
- Under 1PL (all `a = 1`), Devon and Nadia get the exact same `theta_hat` because raw count is sufficient.
- Setting every target to `a = 1.5` while keeping different `b` values breaks the tie between Devon and Nadia.
- Under 2PL with unequal `a`, hitting two sharper targets (`sum(a * y) = 4.7`) yields a higher `theta_hat` than hitting two flatter targets (`sum(a * y) = 1.7`).
- Changing an item's difficulty `b` makes its ICC curve steeper.
::hint In 2PL, ask whether `a * sum(y)` still collapses to raw count when every item shares `a = 1.5`.
::hint Recall from the ICC plots which parameter moves a curve left/right versus tilting its slope.

=== step === concept
## Same Test, Different Precision

Estimating `theta_hat` is only half the problem. Next, Coach Tomas needs to know how much to trust that estimate across skill levels.

At `theta = -3` (almost always miss) or `theta = 3` (almost always hit), a small nudge in skill barely changes hit probability. Near difficulty `b` (`p = 0.5`), outcomes shift fastest.

For each target `j`, **item information** is `I_j(theta) = a_j^2 * p_j * (1 - p_j)`.

The product `p * (1 - p)` shrinks near the ends (`0.1 * 0.9 = 0.09`) and peaks at `p = 0.5` (`0.5 * 0.5 = 0.25`), while a steeper curve sharpens the log-likelihood peak proportionally to `a^2`, not just `a`, giving max information `a^2 * 0.25`.

| Target | `b` | `a` | `a^2` | Peak info (`a^2 * 0.25`) |
| --- | --- | --- | --- | --- |
| Close | -1.5 | 0.7 | 0.49 | 0.1225 |
| Mid | -0.4 | 1.0 | 1.00 | 0.2500 |
| Wind | 0.4 | 2.2 | 4.84 | 1.2100 |
| Long | 1.3 | 2.5 | 6.25 | 1.5625 |

Because `a` is squared, `long` (`a = 2.5`) packs nearly 13 times more peak information (`6.25 / 0.49`) than `close` (`a = 0.7`).

=== step === quiz
## Slider Check: Peak Item Information

For the `long` target (`a = 2.5`, `b = 1.3`), slide to its **maximum item information**, using `a^2 * 0.25` (the value reached right at `theta = 1.3`).

::slider-guess {"gate":true, "min":0, "max":3, "step":0.05, "start":0.5, "answer":1.56, "tol":0.15, "label":"Peak item information for Long (a = 2.5):", "unit":"", "ok":"Right on target! 2.5 squared is 6.25, and 6.25 times 0.25 equals 1.5625 (about 1.56).", "no":"Square the discrimination first (2.5 times 2.5), then multiply by 0.25 (the peak of p times (1 - p) at p = 0.5)."}
::hint Start by computing `2.5 * 2.5`.
::hint Multiply that number by `0.25` (divide by 4).

=== step === concept
## Total Test Information and Standard Error

Because targets give independent hits and misses once `theta` is fixed, individual item informations simply add up into **test information**: `I(theta) = sum(a^2 * p * (1 - p))`.

More information means a sharper peak in the log-likelihood curve, leaving less uncertainty at a given `theta`. Because that uncertainty varies with ability level `theta`, IRT calls it the **conditional standard error**: `SE(theta) = 1 / sqrt(I(theta))`.

Below, `numeric(length(theta_grid))` creates seven zero slots for `-3` through `3`, and `seq_along(theta_grid)` steps through positions `1` to `7` inside a plain `for` loop.

```r
# Compute total test information I(theta) and SE(theta) from -3 to 3
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
theta_grid <- -3:3
info <- numeric(length(theta_grid))

for (i in seq_along(theta_grid)) {
  p <- plogis(a * (theta_grid[i] - b))
  info[i] <- sum(a^2 * p * (1 - p))
}

se <- 1 / sqrt(info)
data.frame(theta = theta_grid, info = round(info, 3), se = round(se, 3))
#>   theta  info    se
#> 1    -3 0.161 2.490
#> 2    -2 0.285 1.874
#> 3    -1 0.571 1.324
#> 4     0 1.562 0.800
#> 5     1 2.388 0.647
#> 6     2 1.036 0.983
#> 7     3 0.153 2.557
```

Precision changes dramatically across the scale. At `theta = 1`, `I(1) = 2.388` gives the tightest error bar on this grid (`SE = 0.647`). At `theta = -3` (`SE = 2.490`) and `theta = 3` (`SE = 2.557`), the standard error is nearly **4 times wider**.

=== step === concept
## Seeing Information and SE Together

Plotting both curves on one shared `theta` axis reveals why precision moves in opposite directions from information.

<img src="www/lesson-diagrams/Item-Response-Theory-and-the-Difficulty-of-a-Question/test-info-se.svg" alt="Stacked two-panel diagram sharing ability theta from -3 to 3: top panel shows dashed item information curves adding to total information peaking at 2.39 near theta 1.03; bottom panel shows SE dipping to 0.65 there and flaring above 2.5 at both ends." class="lesson-diagram">

The two sharp targets (`wind` at `b = 0.4` and `long` at `b = 1.3`) stack up to produce a smooth peak at `theta = 1.03` (`I = 2.39`, `SE = 0.65`), closely matching our integer grid's `theta = 1` row.

Outside that zone, precision collapses. If someone scores `0/4` or `4/4`, pure maximum likelihood pushes `theta_hat` straight toward `-Inf` or `+Inf` (hitting the edge of `optimize()`'s interval), because pushing `theta` further out always increases the probability of an all-miss or all-hit pattern, and out there information approaches zero.

=== step === widget
## Explore Test Information Across Ability

Switch between `bar` and `line` below to inspect Coach Tomas's exact test information values from `-3` to `3` (matching our R table), then press **Run this chart** to render it live in R. Watch how strongly information piles up around `theta = 0` and `1` while both ends sit nearly flat.

::widget chart-plotter {"data":[{"x":-3,"y":0.161},{"x":-2,"y":0.285},{"x":-1,"y":0.571},{"x":0,"y":1.562},{"x":1,"y":2.388},{"x":2,"y":1.036},{"x":3,"y":0.153}],"geoms":["bar","line"],"x":"theta","y":"info"}

=== step === quiz
## Order the Conditional SE Steps

Arrange these four steps in the exact order needed to compute conditional `SE(theta)` at any ability level `theta`.

::reorder {"gate":true, "prompt":"Drag the steps into top-to-bottom order.", "ok":"Exact pipeline! Probabilities feed item information, summing gives test information, and 1 / sqrt(I) converts it to SE.", "no":"Think about dependencies: which quantity must exist before you can plug it into the next formula?"}
- Compute each item's hit probability `p` with `plogis(a * (theta - b))`.
- Compute each item's information with `a^2 * p * (1 - p)`.
- Sum the item informations to get total test information `I(theta)`.
- Take `1 / sqrt(I(theta))` to get the conditional standard error.
::hint You need `p` before you can evaluate `p * (1 - p)`.
::hint `sqrt(I(theta))` needs the single summed test total, not the four item values separately.

=== step === tryit
## Try It: Information and SE at `theta = 0`

Complete `info_0` and `se_0` for our four-target test at `theta = 0` using `sum()`, `sqrt()`, `a`, and `p` (already computed for you). Check that your output matches row 4 of our grid table (`info = 1.562`, `se = 0.800`).

```r
# Compute total test information and SE at theta = 0
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
theta <- 0
p <- plogis(a * (theta - b))
info_0 <- ____
se_0 <- ____
c(info = round(info_0, 3), se = round(se_0, 3))
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(a|b|theta|p|info_0|se_0)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:p[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\ba\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*a[ \\t]*(?:<-|=)(?![=])|p[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b[ \\t]*(?:<-|=)(?![=])|p[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\btheta\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*theta[ \\t]*(?:<-|=)(?![=])|info_0[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bp\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p[ \\t]*(?:<-|=)(?![=])|se_0[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\binfo_0\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*info_0[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*a[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*0\\.7[ \\t]*,[ \\t]*1(?:\\.0)?[ \\t]*,[ \\t]*2\\.2[ \\t]*,[ \\t]*2\\.5[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?c[ \\t]*[(][ \\t]*-1\\.5[ \\t]*,[ \\t]*-0\\.4[ \\t]*,[ \\t]*0\\.4[ \\t]*,[ \\t]*1\\.3[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*theta[ \\t]*(?:<-|=)[ \\t]*(?:0(?:\\.0)?)[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:a[ \\t]*\\*[ \\t]*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)][ \\t]*\\*[ \\t]*a)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?plogis[ \\t]*[(][ \\t]*(?:a[ \\t]*\\*[ \\t]*[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)]|[(][ \\t]*theta[ \\t]*-[ \\t]*b[ \\t]*[)][ \\t]*\\*[ \\t]*a)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*info_0[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*(?:(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))|(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))|p[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*p)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))|(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))|p[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*p))\\s*[)]|(?:(?:(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))|(?:[(][ \\t]*(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p)[ \\t]*[)]|(?:p[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*p))[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))|p[ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)]|[(][ \\t]*1[ \\t]*-[ \\t]*p[ \\t]*[)][ \\t]*\\*[ \\t]*(?:[(][ \\t]*a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a)[ \\t]*[)]|a[ \\t]*(?:(?:\\^|\\*\\*)[ \\t]*2|\\*[ \\t]*a))[ \\t]*\\*[ \\t]*p)))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![^#\\n]*;[ \\t]*(?:\\2|p)[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*p[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)info_0[ \\t]*(?:<-|=)[ \\t]*(?:base::)?sum[ \\t]*[(][ \\t]*\\2[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*se_0[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:1[ \\t]*\\/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*info_0[ \\t]*[)]|(?:base::)?sqrt[ \\t]*[(][ \\t]*1[ \\t]*\\/[ \\t]*info_0[ \\t]*[)]|info_0[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-0?\\.5[ \\t]*[)]|-0?\\.5)))\\s*[)]|(?:(?:1[ \\t]*\\/[ \\t]*(?:base::)?sqrt[ \\t]*[(][ \\t]*info_0[ \\t]*[)]|(?:base::)?sqrt[ \\t]*[(][ \\t]*1[ \\t]*\\/[ \\t]*info_0[ \\t]*[)]|info_0[ \\t]*\\^[ \\t]*(?:[(][ \\t]*-0?\\.5[ \\t]*[)]|-0?\\.5))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact match: info_0 = 1.562 and se_0 = 0.800, matching the integer grid table.", "no":"Square a before multiplying by p times (1 - p), sum across all four targets for info_0, then invert the square root of info_0 for se_0."}
::hint For `info_0`, wrap `a^2 * p * (1 - p)` inside `sum()`.
::hint For `se_0`, divide `1` by `sqrt(info_0)`.
::solution
```r
# Compute total test information and SE at theta = 0
a <- c(0.7, 1.0, 2.2, 2.5)
b <- c(-1.5, -0.4, 0.4, 1.3)
theta <- 0
p <- plogis(a * (theta - b))
info_0 <- sum(a^2 * p * (1 - p))
se_0 <- 1 / sqrt(info_0)
c(info = round(info_0, 3), se = round(se_0, 3))
#>  info    se 
#> 1.562 0.800 
```

=== step === concept
## What Coach Tomas Changes Tomorrow

Back at the archery club, Coach Tomas now has concrete answers to both parts of his qualification puzzle:

- **Under 1PL**, every target shares one slope, so raw counts fix `theta_hat` completely (Devon and Nadia both land at `-0.040`).
- **Under 2PL**, unequal slopes (`a = 0.7, 1.0, 2.2, 2.5`) separate sharp hits from noisy hits (Devon: `-0.104` vs Nadia: `1.326`).
- **For precision**, this four-target check measures best near `theta = 1` (`SE = 0.647`); to measure beginners near `-2` or experts near `3` tightly, he must add sharp targets with difficulties `b` near those levels.

=== step === quiz
## Final Review: Core Terms

Fill in the three blanks to complete this summary of 1PL and 2PL IRT.

::fill-blank {"gate":true, "prompt":"Under 1PL, equal ___ yield the exact same ability estimate because every item shares one slope. Under 2PL, unequal ___ values let sharp items shift the peak, and item information peaks right at each item's ___ value.", "blanks":["raw counts","discrimination","difficulty"], "bank":["raw counts","discrimination","difficulty","standard error","variance"], "ok":"All three locked in! Equal slopes tie raw counts, unequal discrimination separates them, and information peaks right at each item's difficulty.", "no":"Think about what ties under 1PL, what slope parameter 2PL unlocks, and where p times (1 - p) reaches its peak of 0.25."}
::hint Remember which summary statistic is sufficient under 1PL.
::hint Recall the name of parameter a (slope) and parameter b (location of p = 0.50).

=== step === concept
## References

::prose-only the sources are text, not a visual

- Baker, F. B. (2001). [The Basics of Item Response Theory, 2nd Edition (ERIC ED458219)](https://eric.ed.gov/?id=ED458219)
- Columbia University Mailman School of Public Health. [Item Response Theory overview](https://www.publichealth.columbia.edu/research/population-health-methods/item-response-theory)
- R Core Team. [Logistic Distribution (plogis) manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Logistic.html)
- R Core Team. [One-Dimensional Optimization (optimize) manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/optimize.html)

=== step === complete
## Complete

You can now compute 1PL and 2PL item characteristic curves with `plogis()` and estimate latent ability `theta_hat` with `optimize()`. You also saw why equal raw counts tie under 1PL yet split apart under 2PL when discriminations `a` differ.

Finally, you computed item information, total test information `I(theta)`, and conditional `SE(theta)` to pinpoint where a short test measures precisely and where uncertainty widens sharply.
