---
title: "Generalized Linear Models Lesson 1: Logistic Regression: Odds and Probabilities"
description: "See why linear regression breaks on binary 0/1 outcomes, convert probabilities to odds and log-odds, fit glm(..., family = binomial), and read odds ratios and predicted probabilities."
catalog_blurb: "Convert probabilities to odds, fit logistic models, and interpret odds ratios"
post_type: "LESSON"
curriculum_id: "4.80.1"
webr: true
mathjax: false
lesson_access: "free"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "1"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: ""
course_next: "Three-Link-Functions-and-Why-the-Choice-Rarely-Matters.html"
target_minutes: "12"
---

=== step === cover
## Logistic Regression: Odds and Probabilities

<img src="www/lesson-scenes/Logistic-Regression-from-the-Odds-Up.webp" alt="A sleek intact emerald water pipe joined to a weathered kraft-tan pipe with an ochre-amber valve and leaking amber droplets framed between upper and lower rails, pierced diagonally by a rigid charcoal rod breaking past both bounds" class="lesson-scene-img">

A city water department inspects 20 buried pipe segments ranging from 8 to 84 years old. Engineers mark each pipe `1` if it leaked during winter testing and `0` if it stayed intact.

A junior analyst fits an ordinary straight line with `lm()` to estimate leak probability from pipe age. For a 10-year-old pipe, the line predicts **-6.8%**. For an 80-year-old pipe, it predicts **103.7%**.

Neither number can be a probability. How can we keep the simplicity of a straight line while guaranteeing leak predictions stay strictly between 0 and 1?

=== step === concept
## Why a Straight Line Breaks on 0/1 Data

A probability lives from `0` (impossible) to `1` (certain). Ordinary linear regression draws an endless straight line, so it has no floor at `0` and no ceiling at `1`.

Let us fit `lm()` directly to the 20 inspected water pipes in R and check its predictions at ages 10, 45, and 80.

```r
# Fit a straight line to 0/1 leak data and inspect out-of-bounds predictions
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
lm_fit <- lm(leaked ~ age, data = pipes)
round(coef(lm_fit), 4)
#> (Intercept)         age 
#>     -0.2263      0.0158
round(predict(lm_fit, newdata = data.frame(age = c(10, 45, 80))), 3)
#>      1      2      3 
#> -0.068  0.484  1.037
```

The fitted slope `0.0158` adds about 1.6 percentage points per year with no way to stop. That gives a sensible `0.484` at age 45, yet shoots to `-0.068` (`-6.8%`) at age 10 and `1.037` (`103.7%`) at age 80.

=== step === concept
## Seeing Why We Need an S-Curve

Here are those 20 pipes plotted alongside the straight `lm()` fit to see where it breaks, and what shape replaces it.

<img src="www/lesson-diagrams/Logistic-Regression-from-the-Odds-Up/linear-vs-logistic.svg" alt="Scatterplot of 20 water-main segments marked 0 or 1 across pipe age 8 to 84, comparing the dashed orange straight line crossing into impossible regions (-0.068 at age 10 and 1.037 at age 80) against an emerald logistic S-curve staying inside 0 and 1" class="lesson-diagram">

Even inside the age range of the actual pipes, the orange straight line crosses straight into the red impossible zones below `0` and above `1`.

We need a curve like the green S-shape above: steep in the middle where intact and leaking pipes overlap, then gently flattening as it nears `0` and `1`.

=== step === quiz
## Spot the Impossible Prediction

Using the intercept (`-0.2263`) and slope (`0.0158`) from `lm(leaked ~ age, data = pipes)`, what happens when you ask that straight line to predict a 90-year-old pipe?

::predict {"correct":2, "gate":true, "code":"age <- 90\n-0.2263 + 0.0158 * age", "ok":"Right. Multiplying 0.0158 by 90 adds 1.422, leaving 1.196 (about 1.195 using unrounded coefficients), which is an impossible 119.6% chance of leaking.", "no":"Plug age = 90 into the line formula: 0.0158 times 90 is about 1.42, then subtract 0.226."}
- About 0.95, flattening safely under 1
- About 1.20, an impossible probability above 1
- About 0.48, right in the middle
::hint Multiply 0.0158 by 90 (close to 0.016 times 90 = 1.44), then subtract 0.226.
::hint A straight line cannot bend to stop at 1.0; it already passed 1.037 back at age 80.

=== step === concept
## From Probability to Odds

Before we bend the curve, we transform the probability `p` into a scale that has room to grow without hitting a wall at `1`.

Start with three concrete water-pipe leak probabilities:

- `p = 0.20`: 1 leaking pipe for every 4 intact pipes, so the ratio is `0.20 / 0.80 = 0.25`.
- `p = 0.50`: 1 leaking pipe for every 1 intact pipe, so the ratio is `0.50 / 0.50 = 1`.
- `p = 0.80`: 4 leaking pipes for every 1 intact pipe, so the ratio is `0.80 / 0.20 = 4`.

That ratio, `p / (1 - p)`, is called the **odds**: the probability an event happens divided by the probability it does not. In R, `p / (1 - p)` runs across all five probabilities below at once.

```r
# Convert five leak probabilities into odds using p / (1 - p)
p <- c(0.05, 0.20, 0.50, 0.80, 0.95)
odds <- p / (1 - p)
data.frame(p = p, odds = round(odds, 3))
#>      p   odds
#> 1 0.05  0.053
#> 2 0.20  0.250
#> 3 0.50  1.000
#> 4 0.80  4.000
#> 5 0.95 19.000
```

Odds remove the upper wall at `1`: as `p` inches from `0.80` to `0.95`, the odds leap from `4` to `19` and can climb forever.

=== step === concept
## Unfolding Odds into Log-Odds

Odds solve the ceiling problem, yet they still have two flaws for a straight line. First, odds can never go below `0` (for example, `p = 0.05` squeezes odds down to `0.053`, jammed close against the zero floor).

Second, they are lopsided around `p = 0.50`: moving down `0.30` to `p = 0.20` drops odds from `1` to `0.25` (a gap of `0.75`), while moving up `0.30` to `p = 0.80` jumps odds from `1` to `4` (a gap of `3`).

Taking the natural logarithm `log(odds)` fixes both issues at once:

- `p = 0.50` (`odds = 1`): `log(1) = 0`.
- `p = 0.20` vs `0.80` (`odds = 0.25` vs `4`): `log(0.25) = -1.39` mirrors `log(4) = +1.39`.
- `p = 0.05` vs `0.95` (`odds = 0.053` vs `19`): `log(0.053) = -2.94` mirrors `log(19) = +2.94`.

Now the scale is completely symmetric and stretches from minus infinity to plus infinity, `(-inf, +inf)`. That transformed number, `log(p / (1 - p))`, is called the **log-odds** (or **logit**).

=== step === concept
## Seeing All Three Scales Side by Side

Here is that same probability-to-odds-to-log-odds mapping across three aligned tracks for five probabilities (`0.10`, `0.25`, `0.50`, `0.75`, and `0.90`). Watch `0.10` and `0.25` crowd together on the odds track (`0.11` and `0.33`), then land symmetrically at `-2.20` and `-1.10` on log-odds, mirroring `+1.10` and `+2.20`.

<img src="www/lesson-diagrams/Logistic-Regression-from-the-Odds-Up/scale-transform.svg" alt="Three aligned horizontal number lines mapping five probabilities (0.10, 0.25, 0.50, 0.75, 0.90) from a bounded (0, 1) track, to lopsided odds (0.11, 0.33, 1, 3, 9) on (0, +inf), to symmetric log-odds (-2.20, -1.10, 0, +1.10, +2.20) on (-inf, +inf)" class="lesson-diagram">

=== step === quiz
## Check the Log-Odds Anchor

When a water pipe has a leak probability of `p = 0.50`, what does `log(odds)` equal?

::quiz {"correct":3, "gate":true, "ok":"Right. At p = 0.50, the odds are 1.0, and log(1) equals 0.0, placing a 50-50 chance right at the center of the log-odds scale.", "no":"Convert p = 0.50 to odds first: 0.50 / (1 - 0.50) = 1.0. Then take the natural logarithm of 1.0."}
- 1.0
- 0.50
- 0.0
- -1.0
::hint First compute the odds: p / (1 - p) at p = 0.50.
::hint Remember that log(1) equals 0 in any base, including R's natural log().

=== step === concept
## Computing Log-Odds in R

Now let us compute `odds` and `log_odds` in R for the five probabilities shown on the diagram (`0.10`, `0.25`, `0.50`, `0.75`, and `0.90`).

```r
# Map five probabilities to odds and log-odds
p <- c(0.10, 0.25, 0.50, 0.75, 0.90)
odds <- p / (1 - p)
log_odds <- log(odds)
data.frame(p = p, odds = round(odds, 2), log_odds = round(log_odds, 2))
#>      p odds log_odds
#> 1 0.10 0.11     -2.2
#> 2 0.25 0.33     -1.1
#> 3 0.50 1.00      0.0
#> 4 0.75 3.00      1.1
#> 5 0.90 9.00      2.2
```

Look at the `log_odds` column: `-2.2`, `-1.1`, `0.0`, `1.1`, `2.2`. Probabilities of `0.25` and `0.75` now sit the exact same distance from zero, just on opposite sides.

=== step === concept
## Walking Back from Log-Odds to Probability

To turn log-odds back into a probability, undo `log()` first with `exp()` to recover positive odds. Suppose you recover `odds = 4`: that means 4 leaking pipes for every 1 intact pipe, so `4 + 1 = 5` pipes in total and `p = 4 / (1 + 4) = 0.80`.

In general, `p = odds / (1 + odds)`. Writing `odds` directly as `exp(log_odds)` gives `p = exp(log_odds) / (1 + exp(log_odds))`.

Let us verify the round trip in R for the same five probabilities and confirm `back_p` recovers every value in `p`.

```r
# Convert log-odds back to probability with exp(log_odds) / (1 + exp(log_odds))
p <- c(0.10, 0.25, 0.50, 0.75, 0.90)
odds <- p / (1 - p)
log_odds <- log(odds)
back_p <- exp(log_odds) / (1 + exp(log_odds))
data.frame(p = p, odds = round(odds, 2), log_odds = round(log_odds, 2), back_p = round(back_p, 2))
#>      p odds log_odds back_p
#> 1 0.10 0.11     -2.2   0.10
#> 2 0.25 0.33     -1.1   0.25
#> 3 0.50 1.00      0.0   0.50
#> 4 0.75 3.00      1.1   0.75
#> 5 0.90 9.00      2.2   0.90
```

Every number in `back_p` matches its starting `p`, so we can model freely on log-odds and always walk safely back to a probability strictly between 0 and 1.

=== step === concept
## Why Log-Odds Always Maps Between 0 and 1

Why can `exp(log_odds) / (1 + exp(log_odds))` never breach `0` or `1`?

<img src="www/lesson-diagrams/Logistic-Regression-from-the-Odds-Up/bounded-fraction.webp" alt="Three stacked horizontal flanged pipes spanning between left and right charcoal walls, moving from a short leaking kraft-tan section with a long intact emerald section, to an equal split, to a long tan section with a narrow emerald end-cap" data-caption="Because the leaking tan share stays positive and the intact emerald piece never vanishes, the fraction stays strictly between 0 and 1." class="lesson-intuition-img">

Because `exp(log_odds)` is always a positive number for any finite `log_odds`, dividing a positive number by `1` plus itself is always greater than `0` and less than `1`.

Even extreme inputs stay cleanly bounded: `log_odds = 10` maps to `0.99995`, and `log_odds = -10` maps to `0.00005`.

=== step === quiz
## Match Each Scale to Its Rule

Match each quantity or R expression to what it produces.

::match {"gate":true, "prompt":"Pair each scale or conversion with its exact range and meaning.", "pairs":[["Probability p","Strictly between 0 and 1 for finite log-odds"],["Odds p / (1 - p)","Runs from 0 to infinity; equals 1 at p = 0.50"],["Log-odds log(p / (1 - p))","Runs across the whole real line; equals 0 at p = 0.50"],["exp(log_odds)","Reverses the log to recover positive odds"]], "ok":"All four matched. Probability stays strictly between 0 and 1 for finite log-odds, odds remove the ceiling, log-odds unfolds both ends symmetrically, and exp() takes you back to odds.", "no":"Check the anchor at p = 0.50: odds equal 1 there, and log(1) equals 0. Remember exp() is the exact inverse of log()."}
::hint Start with the anchor p = 0.50: half leaking and half intact gives odds = 1 and log-odds = 0.
::hint Remember exp() undoes log(), returning positive odds before you divide by (1 + odds) to get probability.

=== step === tryit
## Try It: Convert Probability to Odds and Log-Odds

Suppose a pipe inspector estimates a leak probability of `0.80`. Fill in the two blanks to compute its `odds` and its natural `log_odds`, then run the block to check both numbers.

```r
# Convert a 0.80 leak probability to odds and log-odds
p <- 0.80
odds <- ____
log_odds <- ____
c(odds = odds, log_odds = round(log_odds, 3))
```

::check {"regex":"^(?![\\s\\S]*?#>)(?![\\s\\S]*?(?:^|\\n)[ \\t]*> )(?![\\s\\S]*?____)(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*p[ \\t]*(?:<-|=)[ \\t]*(?:0?\\.80*|[(][ \\t]*0?\\.80*[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*odds[ \\t]*(?:<-|=)[ \\t]*(?:(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])|[(][ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*log_odds[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:odds|[(][ \\t]*odds[ \\t]*[)]|(?:(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])|[(][ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])[ \\t]*[)]))(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*[)])?[ \\t]*[)]|(?:stats::)?qlogis[ \\t]*[(][ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*[)])|[(][ \\t]*(?:(?:base::)?log[ \\t]*[(][ \\t]*(?:odds|[(][ \\t]*odds[ \\t]*[)]|(?:(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])|[(][ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*/[ \\t]*(?:0?\\.20*|[(][ \\t]*(?:1(?:\\.0+)?[ \\t]*-[ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])|0?\\.20*)[ \\t]*[)])[ \\t]*[)]))(?:[ \\t]*,[ \\t]*(?:base[ \\t]*=[ \\t]*)?(?:base::)?exp[ \\t]*[(][ \\t]*1(?:\\.0+)?[ \\t]*[)])?[ \\t]*[)]|(?:stats::)?qlogis[ \\t]*[(][ \\t]*(?:0?\\.80*|p|[(][ \\t]*(?:0?\\.80*|p)[ \\t]*[)])[ \\t]*[)])[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(p|odds|log_odds)[ \\t]*(?:<-|=)(?![=])[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(?:odds[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bp\\b[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*p|log_odds[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bodds\\b[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*odds)[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Spot on. A leak probability of 0.80 means 4-to-1 odds and a natural log-odds of 1.386.", "no":"Compute odds as p divided by (1 - p), then take the natural log with log(odds). Avoid overwriting p or changing its value."}
::hint Odds compare happening to not happening: divide p by (1 - p).
::hint Log-odds uses R's natural logarithm function log() applied to odds.
::solution
```r
# Convert a 0.80 leak probability to odds and log-odds
p <- 0.80
odds <- p / (1 - p)
log_odds <- log(odds)
c(odds = odds, log_odds = round(log_odds, 3))
#>     odds log_odds 
#>    4.000    1.386
```

=== step === concept
## Fitting a Line on Log-Odds

::prose-only explains why logistic regression models estimated log-odds rather than plugging raw 0/1 outcomes into log(p / (1 - p))

Now that log-odds runs freely from minus infinity to plus infinity, a straight line fits it without ever hitting a wall. That is the core idea of **logistic regression**.

We do not plug each pipe's raw `0` or `1` directly into `log(p / (1 - p))`, because `log(0)` drops to minus infinity (`-Inf`) and `1 / (1 - 1)` divides by zero.

Instead, logistic regression finds the straight line of estimated log-odds across age that best matches the observed pattern of `0`s and `1`s.

=== step === concept
## Fitting the Model with glm()

In R, swap `lm()` for `glm()` (generalized linear model) and pass `family = binomial`. That argument tells R your outcome is binary (`0` or `1`) and defaults to fitting a straight line on the log-odds scale.

```r
# Fit a logistic regression predicting pipe leaks from pipe age
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_glm <- glm(leaked ~ age, data = pipes, family = binomial)
round(coef(pipe_glm), 4)
#> (Intercept)         age 
#>     -5.0072      0.1089
```

Read both numbers directly on the log-odds scale:

- `(Intercept) = -5.0072`: estimated log-odds of a leak at age `0` (very low, under 1%).
- `age = 0.1089`: each extra year of pipe age **adds 0.1089** to the log-odds of a leak.

When we convert that unbounded straight line back into probabilities later, it bends automatically into an S-curve strictly between `0` and `1`.

=== step === quiz
## Reading the Slope Scale

Fill in both blanks to confirm what the raw coefficients from `glm()` measure.

::fill-blank {"gate":true, "prompt":"In glm(leaked ~ age, data = pipes, family = binomial), the slope 0.1089 is the change in ___ for each extra year of pipe age. When log-odds equal 0, the leak probability is ___.", "blanks":["log-odds","0.50"], "bank":["log-odds","0.50","probability","odds","1.00"], "ok":"Exactly right. The raw glm() slope sits on the log-odds scale, and log-odds = 0 always maps to a 50-50 probability (0.50).", "no":"Remember glm() with family = binomial fits a straight line on log-odds, not on raw probability or odds. At p = 0.50, odds are 1 and log(1) is 0."}
::hint Ask yourself which scale covers minus infinity to plus infinity so a straight line can fit it.
::hint What probability gives odds of 1, where log(1) = 0?

=== step === concept
## Why Adding Log-Odds Multiplies Odds

Telling a city water director that "each year adds `0.1089` to the log-odds" gets blank stares. Nobody thinks in log-odds. See what adding `+0.1089` to log-odds does to two concrete pipes:

- **Pipe A** starts at `odds = 1` (`log_odds = 0`). Add one year's slope (`+0.1089`) to reach `0.1089`, then undo `log()` with `exp(0.1089) = 1.115` (`1 * 1.115`).
- **Pipe B** starts at `odds = 2` (`log_odds = 0.6931`). Add `+0.1089` to reach `0.8020`, then undo `log()` with `exp(0.8020) = 2.230` (`2 * 1.115`).

Both pipes multiplied their starting odds by the exact same factor (`1.115`) because `exp(a + b)` equals `exp(a) * exp(b)`: where `a` is the starting log-odds (so `exp(a)` is the starting odds), adding `b = 0.1089` always multiplies it by `exp(0.1089) = 1.115`.

That constant factor you **multiply** the odds by for each one-unit step in `age` is the **odds ratio**.

=== step === concept
## Computing the 1-Year Odds Ratio in R

Let us compute that 1-year odds ratio directly from `pipe_glm` in R. Here `coef(pipe_glm)["age"]` pulls just the age slope, and `unname()` strips the inherited `"age"` label so the printed vector name stays clean.

```r
# Exponentiate the slope to get the 1-year odds ratio
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_glm <- glm(leaked ~ age, data = pipes, family = binomial)
or_1yr <- exp(coef(pipe_glm)["age"])
round(c(per_1_year = unname(or_1yr)), 3)
#> per_1_year 
#>      1.115
```

Every extra year of age multiplies a pipe's leak odds by **1.115**, an 11.5% rise in odds. Notice the neutral benchmark: if age had zero effect, the slope would be `0`, so the odds ratio would be `exp(0) = 1.0`.

=== step === concept
## Scaling an Odds Ratio to 10 Years

A single year changes pipe odds gently, so engineers often compare pipes that are 10 years apart. Because each extra year adds `0.1089` to log-odds, 10 extra years add `10 * 0.1089` to log-odds.

Undoing `log()` turns repeated addition into repeated multiplication: the odds get multiplied by `1.115` ten times in a row (`1.115^10`), not `10 * 1.115`. Let us compute the exact 10-year odds ratio in R.

```r
# Put 10 * inside exp() to compute the 10-year odds ratio
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_glm <- glm(leaked ~ age, data = pipes, family = binomial)
b1 <- unname(coef(pipe_glm)["age"])
or_10yr <- exp(10 * b1)
round(b1, 6)
#> [1] 0.108852
round(c(per_10_years = or_10yr), 3)
#> per_10_years 
#>         2.97
```

Using the unrounded slope (`0.108852` to 6 decimals), the 10-year odds ratio is **2.97** (rounded to 3 decimals, `2.970` prints without the trailing zero). That matches `1.115^10` rather than `10 * 1.115` (`11.15`).

=== step === quiz
## Estimate the Next Decade's Odds

A 40-year-old pipe has leak odds of `0.520`. Each 10 extra years multiplies the leak odds by `2.97`. Slide to estimate the leak odds for a 50-year-old pipe.

::slider-guess {"gate":true, "min":0, "max":4, "step":0.05, "start":0.8, "answer":1.55, "tol":0.15, "label":"Leak odds at age 50", "unit":"", "ok":"Nice estimate. 0.520 times 2.97 is about 1.544 (1.546 using unrounded model values), since 10 extra years multiply the odds by 2.97.", "no":"Remember the odds ratio multiplies rather than adds: compute roughly 0.52 times 3."}
::hint Round 2.97 up to 3 for a quick mental check, and multiply 0.52 by 3.
::hint Notice 0.52 times 3 is just slightly above 1.5.

=== step === concept
## Predicting Probabilities with predict()

Field crews still need a plain leak **probability** for a specific pipe age, not log-odds and not raw odds.

Watch out for the `type` argument in `predict()` when working with a logistic `glm()`. By default, R uses `type = "link"` (the **log-odds** scale that links the straight line to probability). Set `type = "response"` to run `exp(log_odds) / (1 + exp(log_odds))` automatically and get a bounded **probability**.

```r
# Compare default type = "link" (log-odds) vs type = "response" (probability)
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_glm <- glm(leaked ~ age, data = pipes, family = binomial)
new_pipes <- data.frame(age = c(30, 50, 70))
log_odds <- predict(pipe_glm, newdata = new_pipes, type = "link")
prob <- predict(pipe_glm, newdata = new_pipes, type = "response")
manual <- exp(log_odds) / (1 + exp(log_odds))
data.frame(age = new_pipes$age, log_odds = round(log_odds, 3), prob = round(prob, 3), manual = round(manual, 3))
#>   age log_odds  prob manual
#> 1  30   -1.742 0.149  0.149
#> 2  50    0.435 0.607  0.607
#> 3  70    2.612 0.932  0.932
```

Every `prob` matches `manual` to the last decimal: `-1.742` turns into `0.149`, `0.435` turns into `0.607`, and `2.612` turns into `0.932` safely below `1`.

=== step === concept
## Why Odds Ratio Is Not a Probability Multiplier

Now that `predict(..., type = "response")` gives bounded probabilities, check the most common mistake with logistic regression: reading the 10-year odds ratio (`2.97`) as "a 10-year-older pipe is 2.97 times as probable to leak." Let us compare **odds** and **probability** across ages 40, 50, 60, and 70.

<img src="www/lesson-diagrams/Logistic-Regression-from-the-Odds-Up/shrinking-probability-gains.webp" alt="Four equal-height vertical cutaway standpipes with emerald collars framed between charcoal floor and ceiling rails, filled with flat ochre-amber liquid rising in shrinking jumps toward the top rail" data-caption="Each decade multiplies the odds by 2.97, yet the amber leak probability climbs in smaller steps as it crowds the ceiling." class="lesson-intuition-img">

```r
# Compare decade-by-decade odds ratios against actual probability gains
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_glm <- glm(leaked ~ age, data = pipes, family = binomial)
check_ages <- c(40, 50, 60, 70)
p <- predict(pipe_glm, newdata = data.frame(age = check_ages), type = "response")
odds <- p / (1 - p)
data.frame(
  age = check_ages,
  prob = round(p, 3),
  odds = round(odds, 3),
  odds_ratio = c(NA, round(odds[-1] / odds[-4], 2)),
  prob_gain = c(NA, round(diff(p), 3))
)
#>   age  prob   odds odds_ratio prob_gain
#> 1  40 0.342  0.520         NA        NA
#> 2  50 0.607  1.546       2.97     0.265
#> 3  60 0.821  4.590       2.97     0.214
#> 4  70 0.932 13.632       2.97     0.111
```

In the code above, `odds[-1]` drops the 1st entry (leaving ages `50, 60, 70`) and `odds[-4]` drops the 4th (leaving ages `40, 50, 60`), dividing each decade's odds by the previous decade's. `diff(p)` computes each decade's probability jump from the row before, with `NA` in row 1 because age 40 has no earlier decade.

Look at age 50: a pipe's leak probability is `0.607`. Multiply `0.607` by `2.97` and you get `1.80`, an impossible 180% probability! The odds ratio stays rock-steady at **2.97** every decade, while the probability jump shrinks (`+0.265`, `+0.214`, `+0.111`) toward its ceiling at `1`.

=== step === quiz
## Check That Odds Ratio Claim

Your model reports an odds ratio of `1.115` per year and `2.97` per decade. Select **all** statements that are true.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. An odds ratio multiplies the odds (and equals 1.0 when there is no effect). It never multiplies raw probability directly or adds fixed percentage points.", "no":"Look closely at which quantity is being multiplied: exp(coef()) applies strictly to odds, not to probability."}
- A 1-year-older pipe has 1.115 times the odds of leaking.
- A 10-year-older pipe is 2.97 times as probable to leak, starting from any age.
- An odds ratio of 1.0 means pipe age has no effect on leak odds.
- Each extra year adds 11.5 percentage points to the leak probability.
::hint Remember our age-50 example: multiplying p = 0.607 by 2.97 gives 1.80, which proves probabilities do not multiply by 2.97.
::hint Check exp(0) to verify what odds ratio corresponds to a slope of zero.

=== step === widget
## Explore the Fitted Water-Main S-Curve

Now step back and view the fitted curve across ages 10 to 90. The bars show the fitted leak probability from `pipe_glm` at each 10-year age step. Toggle to `line` to see how the predicted probabilities rise steeply through mid-life and flatten gently near `0` and `1`, then press Run to render the chart in R.

::widget chart-plotter {"data":[{"x":10,"y":0.019},{"x":20,"y":0.056},{"x":30,"y":0.149},{"x":40,"y":0.342},{"x":50,"y":0.607},{"x":60,"y":0.821},{"x":70,"y":0.932},{"x":80,"y":0.976},{"x":90,"y":0.992}],"geoms":["bar","line"],"x":"age","y":"prob","code":{"bar":"ggplot(curve_df, aes(factor(age), prob)) + geom_col() + labs(x = \"Pipe age (years)\", y = \"Predicted leak probability\") + ylim(0, 1)","line":"ggplot(curve_df, aes(age, prob)) + geom_line() + geom_point() + labs(x = \"Pipe age (years)\", y = \"Predicted leak probability\") + ylim(0, 1)"}}

Notice how even at age 90, where the straight line predicted `1.195` (119.5%), the logistic curve settles safely at **0.992**, and at age 10 it sits cleanly at **0.019** instead of `-0.068`.

=== step === quiz
## Put the Logistic Workflow in Order

Arrange the four steps of fitting and reading a logistic regression in order from start to finish.

::reorder {"gate":true, "prompt":"Drag each step into the natural order you run and read it in R.", "ok":"Clean workflow. Fit the binomial GLM first, read the log-odds slope, exponentiate it for the odds ratio, and predict with type = \"response\" for probabilities.", "no":"Think about dependencies: you must fit the model before reading coef(), take exp(coef()) after reading the log-odds slope, and convert predictions to probabilities at the end."}
- Fit glm(leaked ~ age, data = pipes, family = binomial) on the 0/1 outcome
- Read the raw slope on the log-odds scale with coef()
- Exponentiate the slope with exp(coef()) to get the multiplicative odds ratio
- Call predict(..., type = "response") to get bounded leak probabilities
::hint You cannot call coef() or predict() until the model object exists.
::hint Raw coef() gives log-odds first; exp(coef()) turns that into the odds ratio.

=== step === tryit
## Try It: Fit the Model and Predict Age 60

Complete the two blanks below: tell `glm()` to use the binomial family for our `0/1` leak outcome, and tell `predict()` to return a probability rather than log-odds. Leave `odds_ratio` intact and run the block to inspect both results.

```r
# Fit the logistic model, extract the odds ratio, and predict at age 60
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_fit <- glm(leaked ~ age, data = pipes, family = ____)
odds_ratio <- exp(coef(pipe_fit)["age"])
p_60 <- predict(pipe_fit, newdata = data.frame(age = 60), type = ____)
c(odds_ratio = round(unname(odds_ratio), 3), prob_60 = round(unname(p_60), 3))
```

::check {"regex":"^(?![\\s\\S]*?#>)(?![\\s\\S]*?(?:^|\\n)[ \\t]*> )(?![\\s\\S]*?____)(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*pipes[ \\t]*(?:<-|=)[ \\t]*(?:base::)?data\\.frame\\s*[(]\\s*(?:age[ \\t]*=[ \\t]*c\\s*[(]\\s*8\\s*,\\s*12\\s*,\\s*16\\s*,\\s*20\\s*,\\s*24\\s*,\\s*28\\s*,\\s*32\\s*,\\s*36\\s*,\\s*40\\s*,\\s*44\\s*,\\s*48\\s*,\\s*52\\s*,\\s*56\\s*,\\s*60\\s*,\\s*64\\s*,\\s*68\\s*,\\s*72\\s*,\\s*76\\s*,\\s*80\\s*,\\s*84\\s*[)]\\s*,\\s*leaked[ \\t]*=[ \\t]*c\\s*[(]\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*1\\s*,\\s*0\\s*,\\s*0\\s*,\\s*1\\s*,\\s*0\\s*,\\s*1\\s*,\\s*1\\s*,\\s*0\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*[)]|leaked[ \\t]*=[ \\t]*c\\s*[(]\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*0\\s*,\\s*1\\s*,\\s*0\\s*,\\s*0\\s*,\\s*1\\s*,\\s*0\\s*,\\s*1\\s*,\\s*1\\s*,\\s*0\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*,\\s*1\\s*[)]\\s*,\\s*age[ \\t]*=[ \\t]*c\\s*[(]\\s*8\\s*,\\s*12\\s*,\\s*16\\s*,\\s*20\\s*,\\s*24\\s*,\\s*28\\s*,\\s*32\\s*,\\s*36\\s*,\\s*40\\s*,\\s*44\\s*,\\s*48\\s*,\\s*52\\s*,\\s*56\\s*,\\s*60\\s*,\\s*64\\s*,\\s*68\\s*,\\s*72\\s*,\\s*76\\s*,\\s*80\\s*,\\s*84\\s*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*pipe_fit[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?glm\\s*[(]\\s*(?:(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age\\s*,\\s*data[ \\t]*=[ \\t]*pipes\\s*,\\s*(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))|(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age\\s*,\\s*(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))\\s*,\\s*data[ \\t]*=[ \\t]*pipes|data[ \\t]*=[ \\t]*pipes\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age\\s*,\\s*(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))|data[ \\t]*=[ \\t]*pipes\\s*,\\s*(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age|(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age\\s*,\\s*data[ \\t]*=[ \\t]*pipes|(?:family[ \\t]*=[ \\t]*)?(?:(?:stats::)?binomial(?:[ \\t]*[(][ \\t]*(?:(?:link[ \\t]*=[ \\t]*)?(?:\"logit\"|'logit'))?[ \\t]*[)])?|(?:\"binomial\"|'binomial'))\\s*,\\s*data[ \\t]*=[ \\t]*pipes\\s*,\\s*(?:formula[ \\t]*=[ \\t]*)?leaked[ \\t]*~[ \\t]*age)\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*odds_ratio[ \\t]*(?:<-|=)[ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*pipe_fit[ \\t]*[)]|pipe_fit\\$coefficients)[ \\t]*(?:\\x5B[ \\t]*(?:(?:\"age\"|'age')|2L?)[ \\t]*\\x5D|\\x5B\\x5B[ \\t]*(?:(?:\"age\"|'age')|2L?)[ \\t]*\\x5D\\x5D)[ \\t]*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*p_60[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:object[ \\t]*=[ \\t]*)?pipe_fit\\s*,\\s*(?:(?:newdata[ \\t]*=[ \\t]*)?data\\.frame[ \\t]*[(][ \\t]*age[ \\t]*=[ \\t]*60(?:\\.0+|L)?[ \\t]*[)]\\s*,\\s*type[ \\t]*=[ \\t]*(?:\"response\"|'response')|type[ \\t]*=[ \\t]*(?:\"response\"|'response')\\s*,\\s*(?:newdata[ \\t]*=[ \\t]*)?data\\.frame[ \\t]*[(][ \\t]*age[ \\t]*=[ \\t]*60(?:\\.0+|L)?[ \\t]*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(pipes|pipe_fit|odds_ratio|p_60)[ \\t]*(?:<-|=)(?![=])[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*?(?:^|\\n)(?:[^#;\\n]*;)*[ \\t]*(?:pipe_fit[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bpipes\\b[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*pipes|(?:odds_ratio|p_60)[ \\t]*(?:<-|=)(?![=])[^#\\n;]*\\bpipe_fit\\b[^#\\n]*(?:;|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#;\\n]*;)*)[ \\t]*pipe_fit)[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"Well done. Using family = binomial gives a 1-year odds ratio of 1.115, and type = \"response\" predicts an 82.1% leak probability at age 60.", "no":"Check both arguments: glm() needs family = binomial (unquoted or quoted) for binary 0/1 outcomes, and predict() needs type = \"response\" to return a probability instead of log-odds."}
::hint Pass binomial to the family argument of glm().
::hint Pass the quoted string "response" to the type argument of predict().
::solution
```r
# Fit the logistic model, extract the odds ratio, and predict at age 60
pipes <- data.frame(
  age = c(8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84),
  leaked = c(0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1)
)
pipe_fit <- glm(leaked ~ age, data = pipes, family = binomial)
odds_ratio <- exp(coef(pipe_fit)["age"])
p_60 <- predict(pipe_fit, newdata = data.frame(age = 60), type = "response")
c(odds_ratio = round(unname(odds_ratio), 3), prob_60 = round(unname(p_60), 3))
#> odds_ratio    prob_60 
#>      1.115      0.821
```

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: glm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html) for fitting generalized linear models with `family = binomial`.
- [R Documentation: predict.glm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/predict.glm.html) for comparing `type = "link"` and `type = "response"`.
- [UCLA OARC: Logit Regression in R](https://stats.oarc.ucla.edu/r/dae/logit-regression/) for worked examples of odds ratios and predicted probabilities.
- [An Introduction to Statistical Learning](https://www.statlearning.com/) for the logistic regression chapter and its odds-scale interpretation.

=== step === complete
## You Can Model Binary Outcomes Safely

You saw why ordinary linear regression breaks on `0/1` outcomes, and how turning probability into odds (`p / (1 - p)`) and log-odds (`log(p / (1 - p))`) maps `(0, 1)` smoothly onto the whole real line.

You can now fit `glm(y ~ x, data = df, family = binomial)` in R, read `exp(coef(...))` as a multiplicative odds ratio rather than a probability multiplier, and turn predictions back into bounded probabilities with `predict(..., type = "response")`.
