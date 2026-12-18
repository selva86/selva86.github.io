---
title: "Probability and Estimation Lesson 7: Point Estimates and Standard Errors"
post_type: "LESSON"
curriculum_id: "4.10.6"
webr: true
mathjax: false
lesson_access: "pro"
target_minutes: "6"
course_id: "res-probability"
course_title: "Probability and Estimation, from the ground up"
course_lesson: "7"
course_total: "8"
course_landing: "Probability-and-Estimation-Course.html"
course_next: "Confidence-Intervals-by-Bootstrap.html"
course_prev: "The-Sampling-Distribution-of-a-Statistic.html"
catalog_blurb: "What makes an estimator good, and why precision grows slower than sample size."
description: "Score competing point estimators by bias, variance, standard error, and MSE in R, and compute why halving your standard error takes four times as much data."
keywords: "point estimate, standard error, bias, variance, mean squared error, MSE, Laplace smoothing, sample size, R"
---

=== step === cover
## Point Estimates and Standard Errors
<img src="www/lesson-scenes/Point-Estimates-and-the-Standard-Error.svg" alt="Kraft heirloom seed packet, white tray with five green shoots, and wooden plant tag" class="lesson-scene-img">

A grower tests 5 heirloom tomato seeds on a damp tray to estimate the whole batch's sprouting rate. All 5 sprout.

Should you print "100% germination" on the packet, or nudge that single number down?

- Compare two simple guessing rules: how far off they lean, how wildly they bounce, and their total miss.
- Find out how many more seeds it takes to cut your typical miss in half.

=== step === concept
## Two Rules for Estimating a Rate
::prose-only compares two arithmetic formulas in a compact table before simulation

A single number meant to estimate an unknown value is a **point estimate**. Suppose behind the scenes the batch's true sprout rate is `p = 0.80` (unknown to the grower) so we can compare both rules.

The formula that turns your sample into that guess is an **estimator**. For `k` sprouts out of `n = 5` seeds, compare two rules:

- **Raw rate** (`raw`): `k / n`, the plain share that sprouted.
- **Add-1 smoothing** (`add1`): `(k + 1) / (n + 2)`, also called Laplace smoothing. Pretend you saw one extra sprout and one extra failure before dividing.

| Sprouts (`k` of 5) | `raw = k / 5` | `add1 = (k + 1) / 7` |
|---|---|---|
| 2 | 0.40 | 0.43 |
| 3 | 0.60 | 0.57 |
| 4 | 0.80 | 0.71 |
| 5 | 1.00 | 0.86 |

Notice how `add1` softens the jump to `1.00` when all 5 seeds happen to sprout.

=== step === quiz
## Predict Which Rule Misses Less

Suppose the true sprout rate is `p = 0.80`. We simulate 10,000 tiny tests of `n = 5` seeds, comparing `raw = k / 5` against `add1 = (k + 1) / 7`.

Which rule gets the smaller average squared miss from `0.80`?

::predict {"correct":2, "gate":true, "code":"c(raw = mean((raw - 0.80)^2), add1 = mean((add1 - 0.80)^2))", "ok":"Yes! Pulling 5-of-5 guesses from 1.00 down to 0.86 cuts big errors more than the slight inward nudge costs.", "no":"Look at how often k = 5 happens at p = 0.80 (almost 1 in 3 trays). Squaring magnifies big misses like 1.00 - 0.80 = 0.20."}
- raw has the smaller average squared miss
- add1 has the smaller average squared miss
- Both rules tie closely over 10,000 batches
::hint When p = 0.80, getting k = 5 gives raw = 1.00 (a miss of 0.20), while add1 gives 0.86 (a miss of only 0.06).
::hint Squaring penalizes large misses heavily, so reining in extreme guesses can help even when you nudge k = 4 away from 0.80.

=== step === concept
## Three Ways to Judge an Estimator
::prose-only introduces the three error metrics before running the 10,000-tray simulation on the next slide

Three metrics capture how each rule behaves across many repeated samples:

- **Bias:** `mean(est) - truth`. A rule is **unbiased** when its bias is zero (centered on the true rate).
- **Variance and standard error (SE):** `var(est)` tracks squared scatter around the rule's own average. Its square root, **SE** (`sd(est)`), returns spread to rate units.
- **Mean squared error (MSE):** `mean((est - truth)^2)`, the average squared miss from the truth. Over large simulations, it splits into `bias^2 + var(est)`.

=== step === concept
## Run the 10,000-Tray Simulation
::prose-only computes bias, variance, SE, and MSE for raw and add-1 directly in R

Let's simulate 10,000 trays of `n = 5` seeds at `p = 0.80`. Here `set.seed(42)` makes random `rbinom()` draws repeatable, `data.frame()` builds a table, and `round(..., 4)` keeps four decimals:

```r
# Compare raw (k / n) vs add-1 ((k + 1) / (n + 2)) over 10,000 batches
set.seed(42)
p_true <- 0.80
n <- 5
k <- rbinom(10000, size = n, prob = p_true)
raw <- k / n
add1 <- (k + 1) / (n + 2)

data.frame(
  rule = c("raw", "add1"),
  bias = round(c(mean(raw) - p_true, mean(add1) - p_true), 4),
  var  = round(c(var(raw), var(add1)), 4),
  se   = round(c(sd(raw), sd(add1)), 4),
  mse  = round(c(mean((raw - p_true)^2), mean((add1 - p_true)^2)), 4)
)
#>   rule    bias    var     se    mse
#> 1  raw  0.0004 0.0320 0.1790 0.0320
#> 2 add1 -0.0854 0.0163 0.1279 0.0236
```

`raw` is essentially unbiased (`bias = 0.0004`, just simulation noise around `0`), with `var = 0.0320`, `se = 0.1790`, and `mse = 0.0320`.

`add1` leans low (`bias = -0.0854`), yet cuts **variance** roughly in half (`0.0163`), trims `se` by 29% (`0.1279`), and lowers `mse` to `0.0236` (26% lower).

Check the split for `add1`: `(-0.0854)^2 + 0.0163 = 0.0073 + 0.0163 = 0.0236`.

=== step === concept
## Why a Biased Rule Can Win

The diagram plots every possible estimate from `n = 5` seeds at `p = 0.80`. It uses exact theory, so values differ slightly from our simulation.

<img src="www/lesson-diagrams/Point-Estimates-and-the-Standard-Error/raw-vs-add1.svg" alt="Dot plot comparing all possible raw and add-1 estimates from 5 seeds against the true rate 0.80" class="lesson-diagram">

`add1` shrinks the whole row toward `0.50`, pulling `1.00` down to `0.86` and `0.00` up to `0.14`.

In our simulation, that squeeze cuts variance roughly in half (`0.0320` to `0.0163`) while adding only `(-0.0854)^2 = 0.0073` squared bias: `0.0073 + 0.0163 = 0.0236` (matching the diagram's exact `0.0237` within rounding).

One boundary matters: because `add1` pulls toward `0.50`, it can lose when `p` sits near `0` or `1` (such as `0.95`). You will test that in R shortly.

=== step === widget
## See Error Split on a Target

To feel that tradeoff directly, picture each estimate from a fresh sample as a dart aimed at the bullseye.

Drag **bias** to push the cluster off center and **variance** to spread shots apart. The dartboard uses generic units and computes both `bias^2` and `variance` directly from the 12 simulated darts shown, so both readouts vary slightly from your slider settings.

::widget bias-variance-target {"bias": 0.0, "variance": 0.5}

Set **bias = 0.50** and **variance = 0.14** (`bias^2 0.27 + variance 0.12 = MSE 0.39`). Now compare **bias = 0.00** and **variance = 0.70** (`bias^2 0.00 + variance 0.59 = MSE 0.59`).

The tight, slightly shifted cluster wins (`0.39` vs `0.59`) even though the wider one is centered.

=== step === quiz
## Compare Two Estimators on MSE

Now test the same tradeoff with plain numbers for two rules estimating the same true value:

- **Rule A:** `bias = 0.20`, `variance = 0.01`
- **Rule B:** `bias = 0.00`, `variance = 0.09`

Which rule has the lower mean squared error (MSE)?

::quiz {"correct":1, "gate":true, "retry":true}
- Rule A, because 0.20^2 + 0.01 = 0.05 beats 0.09 ::ok Exact. Squaring 0.20 gives only 0.04, so Rule A posts MSE = 0.05 while Rule B posts 0.09.
- Rule B, because zero bias guarantees the lowest MSE ::no Unbiasedness only means the average sits on target. You still must add variance: 0^2 + 0.09 = 0.09.
- A tighter rule always wins, because lower variance always cancels out any amount of bias ::no Lower variance cannot cancel arbitrarily large bias. Rule A wins here only because 0.20^2 = 0.04 is small enough that 0.04 + 0.01 = 0.05 beats 0.09.
::hint Use MSE = bias^2 + variance for each rule separately.
::hint Remember to square bias first: 0.20 * 0.20 = 0.04.

=== step === concept
## Why Precision Grows Slowly

Picking a smarter rule helps, yet 5 seeds still leave wide error (`raw` had `SE = 0.1790`). Testing more seeds shrinks that spread, just not quickly.

Code one seed as `1` (sprout, prob `0.80`) or `0` (fail, prob `0.20`). Its variance is `0.80 * (1 - 0.80)^2 + 0.20 * (0 - 0.80)^2 = 0.16`, which simplifies in general to `p * (1 - p)`, with SD `sqrt(0.16) = 0.40`.

Dividing one seed's SD by `sqrt(n)` gives `SE = 0.18` at `n = 5` (matching our `0.1790` simulation), `0.10` at `n = 16`, and `0.05` at `n = 64`.

In general, the exact standard error for a proportion from `n` seeds is:

`SE = sqrt(p * (1 - p) / n)`

<img src="www/lesson-diagrams/Point-Estimates-and-the-Standard-Error/se-sqrt-n.svg" alt="Standard error curve SE = 0.40 divided by square root of n showing fourfold sample size increases at n = 16, 64, 256, and 1024" class="lesson-diagram">

Because `n` sits under a square root, SE shrinks as `1 / sqrt(n)`. Moving from `n = 256` to `n = 1024` adds 768 seeds just to trim SE from `0.025` to `0.0125`.

=== step === quiz
## Halving the Standard Error

Apply the `1 / sqrt(n)` scaling rule to a new tray size: suppose testing `n = 25` seeds gives `SE = 0.08`.

How many total seeds `n` do you need to cut that standard error in half, down to `0.04`?

::slider-guess {"gate":true, "min":25, "max":150, "step":5, "start":50, "answer":100, "tol":5, "label":"Sample size n for SE = 0.04", "unit":" seeds", "ok":"Spot on! Because sqrt(4) = 2, cutting SE in half requires 4 times as many seeds: 4 * 25 = 100.", "no":"Doubling n to 50 only divides SE by sqrt(2) (about 1.41). To divide by 2, you must multiply n by 2^2 = 4."}
::hint To make 1 / sqrt(n) half as large, sqrt(n) must double.
::hint Multiply 25 by 4 to double its square root.

=== step === concept
## Verify the SE Curve in R
::prose-only checks the four sample sizes from the curve directly in R

Let's verify that `4x` curve in R by simulating 5,000 trays at each sample size (`16`, `64`, `256`, `1024`) with `p = 0.80`:

```r
# Check how SE shrinks as sample size n quadruples (p = 0.80)
set.seed(7)
p_true <- 0.80
ns <- c(16, 64, 256, 1024)
sim_se <- c(
  sd(rbinom(5000, 16, p_true) / 16),
  sd(rbinom(5000, 64, p_true) / 64),
  sd(rbinom(5000, 256, p_true) / 256),
  sd(rbinom(5000, 1024, p_true) / 1024)
)
theory_se <- sqrt(p_true * (1 - p_true) / ns)
data.frame(n = ns, sim_se = round(sim_se, 4), theory_se = round(theory_se, 4))
#>      n sim_se theory_se
#> 1   16 0.1008    0.1000
#> 2   64 0.0499    0.0500
#> 3  256 0.0253    0.0250
#> 4 1024 0.0126    0.0125
```

Every simulated SE tracks the formula tightly: `0.1008` vs `0.1000` at `n = 16`, `0.0499` vs `0.0500` at `n = 64`, `0.0253` vs `0.0250` at `n = 256`, and `0.0126` vs `0.0125` at `n = 1024`.

Quadrupling `n` genuinely halves SE at every step.

=== step === concept
## Planning Your Sample Size
::prose-only rearranges the standard error formula to solve for sample size in R

Before testing, you can flip `SE = sqrt(p * (1 - p) / n)` around to plan your tray size: `n = p * (1 - p) / SE^2`.

Check one seed's variance across guesses: `0.50 * 0.50 = 0.25`, `0.80 * 0.20 = 0.16`, and `0.95 * 0.05 = 0.0475`. Setting `p = 0.50` maximizes spread for a safe upper bound.

Here `ceiling()` rounds up to a whole seed so you hit `target_se = 0.03`:

```r
# Seeds needed to reach SE = 0.03 at p = 0.80 vs worst-case p = 0.50
target_se <- 0.03
raw_n <- c(p_80 = 0.80 * 0.20 / target_se^2, p_50 = 0.50 * 0.50 / target_se^2)
round(raw_n, 1)
#>  p_80  p_50 
#> 177.8 277.8 
ceiling(raw_n)
#> p_80 p_50 
#>  178  278 
```

At `p = 0.80`, `177.8` rounds up to `178` seeds. For worst-case `p = 0.50`, `277.8` rounds up to `278` seeds.

=== step === tryit
## Test When Smoothing Loses

Earlier, `add1` beat `raw` at `p = 0.80`. Now test a nearly perfect batch where `p_true = 0.95` and `n = 5`.

Edit the code to compute bias and MSE for `add1` using `mean()` (and `var()` if you use the split formula), and print them beside `raw`. Run it to see which rule wins!

```r
# Compare raw and add-1 when true germination is 0.95 (n = 5)
set.seed(99)
p_true <- 0.95
k <- rbinom(10000, size = 5, prob = p_true)
raw <- k / 5
add1 <- (k + 1) / 7

# Add bias and MSE for add1 below
bias_raw <- mean(raw) - p_true
mse_raw <- mean((raw - p_true)^2)
round(c(bias_raw = bias_raw, mse_raw = mse_raw), 4)
```

::check {"regex":"(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:mean\\s*[(]\\s*add1\\s*[)]\\s*-\\s*(?:p_true\\b|0?\\.95\\b)|mean\\s*[(]\\s*add1\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]))(?=[\\s\\S]*(?:^|\\n)[^#\\n]*(?:mean\\s*[(]\\s*[(]\\s*add1\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]\\s*\\^\\s*2\\s*[)]|mean\\s*[(]\\s*[(]\\s*(?:p_true\\b|0?\\.95\\b)\\s*-\\s*add1\\s*[)]\\s*\\^\\s*2\\s*[)]|(?:[(]\\s*mean\\s*[(]\\s*add1\\s*[)]\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]|mean\\s*[(]\\s*add1\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]|[(]\\s*(?:p_true\\b|0?\\.95\\b)\\s*-\\s*mean\\s*[(]\\s*add1\\s*[)]\\s*[)]|mean\\s*[(]\\s*(?:p_true\\b|0?\\.95\\b)\\s*-\\s*add1\\s*[)])\\s*\\^\\s*2\\s*\\+\\s*var\\s*[(]\\s*add1\\s*[)]|var\\s*[(]\\s*add1\\s*[)]\\s*\\+\\s*(?:[(]\\s*mean\\s*[(]\\s*add1\\s*[)]\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]|mean\\s*[(]\\s*add1\\s*-\\s*(?:p_true\\b|0?\\.95\\b)\\s*[)]|[(]\\s*(?:p_true\\b|0?\\.95\\b)\\s*-\\s*mean\\s*[(]\\s*add1\\s*[)]\\s*[)]|mean\\s*[(]\\s*(?:p_true\\b|0?\\.95\\b)\\s*-\\s*add1\\s*[)])\\s*\\^\\s*2|\\b(?!bias_raw\\b|b_raw\\b|raw_bias\\b|raw_b\\b|p_true\\b|raw\\b)[a-zA-Z_.][a-zA-Z0-9_.]*\\s*\\^\\s*2\\s*\\+\\s*var\\s*[(]\\s*add1\\s*[)]|var\\s*[(]\\s*add1\\s*[)]\\s*\\+\\s*(?!bias_raw\\b|b_raw\\b|raw_bias\\b|raw_b\\b|p_true\\b|raw\\b)[a-zA-Z_.][a-zA-Z0-9_.]*\\s*\\^\\s*2))[\\s\\S]*", "gate":true, "ok":"Nice work! At p = 0.95, add1 carries heavy bias (-0.1292), pushing its MSE to 0.0217, more than double the raw error (0.0098).", "no":"Compute both bias and MSE for add1 on non-comment lines using mean() (and var() if you use the bias^2 + variance split)."}
::hint Mirror the two calculations already written for raw, swapping raw for add1.
::hint Store bias and MSE for add1 in new variables, then include both names inside round(c(...), 4).
::solution
```r
# Compare raw and add-1 when true germination is 0.95 (n = 5)
set.seed(99)
p_true <- 0.95
k <- rbinom(10000, size = 5, prob = p_true)
raw <- k / 5
add1 <- (k + 1) / 7

bias_raw <- mean(raw) - p_true
mse_raw <- mean((raw - p_true)^2)
bias_add1 <- mean(add1) - p_true
mse_add1 <- mean((add1 - p_true)^2)
round(c(bias_raw = bias_raw, mse_raw = mse_raw,
        bias_add1 = bias_add1, mse_add1 = mse_add1), 4)
#>  bias_raw   mse_raw bias_add1  mse_add1 
#>   -0.0009    0.0098   -0.1292    0.0217 
```

=== step === quiz
## Match Each Concept to Its Role

Pair each estimation term with its matching formula or scaling rule.

::match {"gate":true, "prompt":"Match each term on the left to its exact meaning on the right.", "pairs":[["Bias","mean(est) - true"],["Standard error","sd(est)"],["MSE","bias^2 + var(est)"],["Halving SE","4x as much data"]], "ok":"All four matched cleanly. Those pieces let you judge any estimator and plan sample sizes.", "no":"Check the units: SE is the square root of variance (sd), MSE squares bias before adding variance, and n sits under a square root."}
::hint Standard error puts spread back in the estimate units by taking sd().
::hint MSE combines squared offset and variance; halving 1 / sqrt(n) requires multiplying n by 2^2.

=== step === concept
## References
::prose-only the sources are text, not a visual

- [OpenIntro Statistics](https://www.openintro.org/book/os/): free introductory textbook covering point estimates, sample proportions, and standard error formulas.
- [Seeing Theory: Frequentist Inference](https://seeing-theory.brown.edu/frequentist-inference/index.html): interactive visual guide to sampling variability and estimation.
- [Mean squared error (Wikipedia)](https://en.wikipedia.org/wiki/Mean_squared_error): derivation of the `MSE = bias^2 + variance` decomposition.
- [Laplace rule of succession (Wikipedia)](https://en.wikipedia.org/wiki/Rule_of_succession): background on the add-1 smoothing rule `(k + 1) / (n + 2)`.
- [R stats::Binomial manual](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Binomial.html): official reference for `rbinom()` and related functions.

=== step === complete
## You Can Score Estimators and Price Precision

You now know how to evaluate competing point estimators in R using **bias**, **variance**, **standard error**, and **MSE**, including when a slightly biased rule beats an unbiased one, and when it does not.

You can also apply the `1 / sqrt(n)` rule and solve `n = p * (1 - p) / SE^2` to see how quickly sample-size costs grow as you demand tighter estimates.
