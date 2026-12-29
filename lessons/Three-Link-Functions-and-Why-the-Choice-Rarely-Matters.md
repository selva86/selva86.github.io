---
title: "Generalized Linear Models Lesson 2: Link Functions: Logit, Probit, and Cloglog"
description: "Compare logit, probit, and complementary log-log binomial GLMs in R, see why raw slopes differ by scale, and learn when asymmetric tail behavior separates cloglog."
keywords: "link functions, logit probit cloglog, binomial glm, complementary log-log, glm link argument, R"
post_type: "LESSON"
webr: true
mathjax: true
lesson_access: "pro"
target_minutes: "13"
curriculum_id: "4.80.2"
course_id: "res-glm"
course_title: "Generalized Linear Models"
course_lesson: "2"
course_total: "8"
course_landing: "Generalized-Linear-Models-Course.html"
course_prev: "Logistic-Regression-from-the-Odds-Up"
course_next: "Modeling-Counts-with-Poisson-Regression"
catalog_blurb: "Compare logit, probit, and cloglog models on probability and tail risk"
---

=== step === cover
## Link Functions: Logit, Probit, and Cloglog

<img src="www/lesson-scenes/Three-Link-Functions-and-Why-the-Choice-Rarely-Matters.svg" alt="Bolted municipal water pipe joint with a sealed emerald left side and a single amber weak spot leaking sharply upward on the right side" class="lesson-scene-img">

A city water utility tests 400 pipe-joint seals across routine operating pressures (measured in bar, roughly normal atmospheric pressure), recording whether each joint holds or leaks.

An engineer fits the same pipe-test data using three standard settings for yes/no regression in R. When she opens the summary tables, one model prints a pressure slope near 0.94 and another prints 0.56, about 60% as large.

Yet when she asks all three models for the leak chance at a typical working pressure of 4 bar, they all answer about 25% to 26%. Push out to very low or very high pressures, though, and one curve quietly pulls away from the other two.

How can slopes that look roughly 1.6 to 1.7 times as big produce nearly identical middle probabilities, and when does choosing a different curve actually change a risk estimate?

=== step === concept
## What a Link Function Actually Does

Before fitting the pipe data, we need a way to link yes/no probabilities to a straight line. A line can cross below 0 or above 1, whereas probabilities stay between 0 and 1.

A **link function** maps probability `p` onto the full number line, from negative to positive infinity. We call that straight-line score **eta** (written \(\eta\)).

Each column below places the same three probabilities on a different ruler. The third, **cloglog** (short for **complementary log-log**), takes the natural log `log()` twice of `1 - p`, negating the inner log so the input to the outer log stays positive:

| Probability `p` | logit: `qlogis(p)` | probit: `qnorm(p)` | cloglog: `log(-log(1 - p))` |
|---|---|---|---|
| 0.10 | -2.197 | -1.282 | -2.250 |
| 0.50 | 0.000 | 0.000 | -0.367 |
| 0.90 | 2.197 | 1.282 | 0.834 |

The regression fits a straight line on that stretched scale, then maps back to probability. Notice `0.10` and `0.90` mirror each other for `logit` and `probit`, whereas `cloglog` does not put `0.50` at `0`.

=== step === concept
## Three Inverse Curves Side by Side

To turn a straight-line score `eta` back into a leak probability `p`, each link uses its own **inverse link function**:

- **logit**: `plogis(eta)`, or \(\frac{1}{1 + e^{-\eta}}\), converts log-odds back to probability.
- **probit**: `pnorm(eta)`, the cumulative area under the standard normal bell curve (mean 0, standard deviation 1).
- **cloglog** (complementary log-log): \(1 - \exp(-\exp(\eta))\), which pairs with `log(-log(1 - p))` using R's exponential function `exp(x)` (meaning \(e^x\)) and natural log `log()`.

Here is what all three inverse curves return when `eta` equals zero:

```r
# Evaluate all three inverse link functions at eta = 0
eta <- 0
c(
  logit   = plogis(eta),
  probit  = pnorm(eta),
  cloglog = 1 - exp(-exp(eta))
)
#>     logit    probit   cloglog 
#> 0.5000000 0.5000000 0.6321206 
```

Both `logit` and `probit` cross the middle at exactly `0.500` when `eta = 0`. Meanwhile, `cloglog` already sits at `0.632`, because its curve is asymmetric and shifted off-center rather than passing through `0.5` at `eta = 0`.

=== step === quiz
## Predict Cloglog Below Zero

Before running it in R, predict what the inverse `cloglog` formula `1 - exp(-exp(eta))` returns when `eta = -1`.

::predict {"correct":2, "gate":true, "code":"round(1 - exp(-exp(-1)), 2)", "ok":"Right. exp(-1) is about 0.368, exp(-0.368) is about 0.692, and 1 - 0.692 rounds to 0.31.", "no":"Plug in eta = -1 step by step: first find exp(-1), negate it, take exp() again, and subtract from 1."}
- 0.15
- 0.31
- 0.63
::hint Start from the inside out: `exp(-1)` is about 0.37, so the outer call becomes `1 - exp(-0.37)`.
::hint Since `exp(-0.37)` is about 0.69, subtracting it from 1 lands just above 0.30.

=== step === concept
## Fitting All Three in Base R

Now fit all three links to the city utility's routine pipe-joint test: 80 joints tested at each pressure from 3 to 7 bar (400 joints total).

Each row stores the leak count and hold count together. `cbind(leaks, holds)` pairs those two columns so `glm()` knows each pressure row represents 80 tested joints, and putting `leaks` first tells R to model `P(leak)`, while `binomial(link = ...)` chooses which link function to use.

```r
# Fit logit, probit, and cloglog GLMs to the routine pipe-joint tests
pipes <- data.frame(
  pressure = 3:7,
  leaks    = c(8, 23, 37, 53, 69),
  holds    = c(72, 57, 43, 27, 11)
)
m_logit   <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"),   data = pipes)
m_probit  <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"),  data = pipes)
m_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "cloglog"), data = pipes)
round(c(
  logit   = coef(m_logit)[2],
  probit  = coef(m_probit)[2],
  cloglog = coef(m_cloglog)[2]
), 3)
#>   logit.pressure  probit.pressure cloglog.pressure 
#>            0.937            0.565            0.649 
```

`coef(m)[2]` pulls out the pressure slope from each model (after the intercept in slot `[1]`). The three slopes look wildly different: `0.937` for `logit`, `0.565` for `probit`, and `0.649` for `cloglog`.

=== step === concept
## Same Middle Probabilities, Different Slopes

Raw slopes cannot be compared directly across links because each link uses a different internal scale. Always convert back to predicted leak probabilities first using `predict(..., type = "response")`.

Passing `type = "response"` applies the inverse link automatically so R returns probabilities between 0 and 1 instead of raw `eta` scores.

```r
# Compare predicted leak probabilities across 3 to 7 bar
pipes <- data.frame(pressure = 3:7, leaks = c(8, 23, 37, 53, 69), holds = c(72, 57, 43, 27, 11))
m_logit   <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"),   data = pipes)
m_probit  <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"),  data = pipes)
m_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "cloglog"), data = pipes)
preds <- data.frame(
  pressure = pipes$pressure,
  observed = round(pipes$leaks / 80, 3),
  logit    = round(predict(m_logit,   pipes, type = "response"), 3),
  probit   = round(predict(m_probit,  pipes, type = "response"), 3),
  cloglog  = round(predict(m_cloglog, pipes, type = "response"), 3)
)
print(preds, row.names = FALSE)
#>  pressure observed logit probit cloglog
#>         3    0.100 0.118  0.113   0.143
#>         4    0.288 0.254  0.258   0.256
#>         5    0.462 0.465  0.467   0.433
#>         6    0.662 0.689  0.685   0.662
#>         7    0.863 0.850  0.852   0.875
```

Look at 4 bar: `logit` gives `0.254`, `probit` gives `0.258`, and `cloglog` gives `0.256` (within 0.5 percentage points). Across the entire 3 to 7 bar routine range, the largest gap between any two models is only 3.4 percentage points (`0.467` vs `0.433` at 5 bar).

=== step === quiz
## Should You Worry About 0.94 vs 0.56?

An analyst fits both `logit` (slope `0.937`) and `probit` (slope `0.565`) to the routine pipe-joint data and warns that switching to `probit` cut the pressure effect almost in half. Which response is accurate?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Exact. Logit and probit measure slopes on different internal scales, so compare predicted probabilities between 0 and 1 before judging effect size.", "no":"Look back at the predicted probability table: at 4 bar both models gave 0.254 vs 0.258 even though the slopes differed."}
- Probit must be underestimating the real effect of water pressure.
- The two slopes live on different scales, so compare predicted probabilities instead.
- Logit doubled the sample size internally to produce a larger slope.
- One of the two models failed to converge on the routine pipe data.
::hint Ask whether 0.254 and 0.258 at 4 bar look like one effect is half the size of the other.

=== step === tryit
## Your Turn: Fit a Probit Pipe Model

Fit a `probit` binomial GLM named `m_pr` on the `pipes` data frame, then compute `p6`, the predicted leak probability at `pressure = 6` bar. Fill in the two `____` blanks below and run the code.

```r
# Fit a probit GLM and predict leak probability at 6 bar
pipes <- data.frame(
  pressure = 3:7,
  leaks    = c(8, 23, 37, 53, 69),
  holds    = c(72, 57, 43, 27, 11)
)
m_pr <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = ____), data = pipes)
p6 <- predict(m_pr, data.frame(pressure = 6), type = ____)
round(p6, 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?:[^#A-Za-z0-9_.]|#[^\\n]*(?=\\n|$)|(?!m_pr(?![A-Za-z0-9_.]))[A-Za-z0-9_.]+(?![A-Za-z0-9_.]))*m_pr(?![A-Za-z0-9_.])(?![ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_pr|p6)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_pr[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?pipes|(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*data\\s*=\\s*pipes\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]|data\\s*=\\s*pipes\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]|data\\s*=\\s*pipes\\s*,\\s*family\\s*=\\s*(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure)\\s*[)])\\s*[)]|(?:(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?pipes|(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*data\\s*=\\s*pipes\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]|data\\s*=\\s*pipes\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]|data\\s*=\\s*pipes\\s*,\\s*family\\s*=\\s*(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']probit[\"']\\s*[)]\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p6[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?m_pr\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*6(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?m_pr\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*6(?:\\.0+)?\\s*[)])\\s*[)])\\s*[)]|(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?m_pr\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*6(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?m_pr\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*6(?:\\.0+)?\\s*[)])\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. You fitted the probit model and converted the 6 bar prediction to a leak probability of 0.685.", "no":"Pass the quoted string \"probit\" to link = and the quoted string \"response\" to type = in predict()."}
::hint Both blanks take quoted strings: the link name first, and the prediction scale second.
::hint Use `type = "response"` so R returns a probability rather than a normal-scale z-score.
::solution
```r
# Fit a probit GLM and predict leak probability at 6 bar
pipes <- data.frame(
  pressure = 3:7,
  leaks    = c(8, 23, 37, 53, 69),
  holds    = c(72, 57, 43, 27, 11)
)
m_pr <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"), data = pipes)
p6 <- predict(m_pr, data.frame(pressure = 6), type = "response")
round(p6, 3)
#>     1 
#> 0.685 
```

=== step === concept
## Why Raw Slopes Differ by Scale

Remember the probability rulers from earlier: moving from `p = 0.10` to `p = 0.90` spans `-2.197` to `+2.197` on `logit` (`4.394` units wide), compared with `-1.282` to `+1.282` on `probit` (`2.564` units wide using the table's rounded endpoints).

Because the `logit` ruler is `4.394 / 2.564 = 1.71` times wider, a line crossing the exact same probabilities needs a steeper slope on `logit` than on `probit`. Check that ratio directly on our pipe-joint fits:

```r
# Compare the pipe-joint logit and probit slopes on the same data
pipes <- data.frame(
  pressure = 3:7,
  leaks    = c(8, 23, 37, 53, 69),
  holds    = c(72, 57, 43, 27, 11)
)
m_logit  <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"),  data = pipes)
m_probit <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"), data = pipes)
round(c(
  logit_slope  = unname(coef(m_logit)[2]),
  probit_slope = unname(coef(m_probit)[2]),
  pipe_ratio   = unname(coef(m_logit)[2] / coef(m_probit)[2])
), 3)
#>  logit_slope probit_slope   pipe_ratio 
#>        0.937        0.565        1.660 
```

Dividing the unrounded slopes (`0.937` by `0.565`) gives `1.660`, right beside that `1.71` ruler ratio. (`unname()` strips R's element name `pressure` so the printed output stays tidy.)

=== step === concept
## Where the 1.6 to 1.8 Rule Comes From

That ruler gap gives the **1.6 to 1.8 rule of thumb**: `logit` slopes are typically 1.6 to 1.8 times larger than `probit` slopes on the same data. Two theoretical benchmarks bracket the rule:

- **SD ratio (1.814):** The standard logistic distribution behind `plogis()` has standard deviation \(\pi / \sqrt{3} = 1.814\), compared with standard deviation `1` for the standard normal behind `pnorm()`.
- **Center-slope match at p = 0.5 (1.596):** At `eta = 0`, the `probit` S-curve's steepness is `dnorm(0) = 0.399` (the bell curve's peak height), while the `logit` S-curve's peak slope is `p * (1 - p) = 0.5 * 0.5 = 0.25` (also `dlogis(0)`). Dividing `0.399 / 0.25` gives `1.596`.

```r
# Verify both benchmarks and scale the pipe-joint probit slope by 1.6
pipes <- data.frame(
  pressure = 3:7,
  leaks    = c(8, 23, 37, 53, 69),
  holds    = c(72, 57, 43, 27, 11)
)
m_probit <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"), data = pipes)
round(c(
  slope_match_50 = dnorm(0) / (0.5 * 0.5),
  sd_ratio       = pi / sqrt(3),
  scaled_probit  = unname(1.6 * coef(m_probit)[2])
), 3)
#> slope_match_50       sd_ratio  scaled_probit 
#>          1.596          1.814          0.904 
```

Multiplying our `probit` slope (`0.565`) by `1.6` gives `0.904`, already close to the fitted `logit` slope of `0.937`.

=== step === quiz
## Convert a Probit Slope

A colleague fits a `probit` binomial GLM and gets a pressure slope of `0.50`. Use the 1.6 to 1.8 rule of thumb to estimate the `logit` slope on the same data.

::slider-guess {"gate":true, "min":0.4, "max":1.3, "step":0.05, "start":0.5, "answer":0.85, "tol":0.12, "label":"Estimated logit slope", "unit":"", "ok":"Spot on. Multiplying 0.50 by 1.6 to 1.8 puts the logit slope between 0.80 and 0.90.", "no":"Multiply the probit slope of 0.50 by roughly 1.6 to 1.8 to translate it onto the logit scale."}
::hint `1.6 times 0.50 = 0.80`, and `1.8 times 0.50 = 0.90`.
::hint Aim right between 0.80 and 0.90.

=== step === concept
## Match the Three Curves at 50%

Once we shift and rescale `probit` and `cloglog` so all three curves pass through `0.50` at the same steepness, the ruler difference disappears and we can see pure **shape**.

<img src="www/lesson-diagrams/Three-Link-Functions-and-Why-the-Choice-Rarely-Matters/three-links-curves.svg" alt="Line chart comparing logit, probit, and cloglog curves matched at probability 0.50 with identical center slope, showing logit and probit hugging tightly while cloglog stays higher at negative eta and rushes to 1 faster at positive eta" class="lesson-diagram">

Both `logit` (solid green) and `probit` (dashed blue) are **symmetric S-curves**: rotate either curve 180 degrees around `(0, 0.50)` and it lands right back on itself (the lower half mirrors the upper half). Through the shaded middle range, all three curves stay tightly bunched.

Only `cloglog` (solid amber) breaks symmetry. On the left it approaches 0 slowly; on the right it climbs into 1 much faster than `logit` or `probit`.

=== step === quiz
## Match Each Link to Its Shape

Pair each link name with the shape that describes its probability curve.

::match {"gate":true, "prompt":"Match each link function to its curve shape.", "pairs":[["logit","Symmetric S-curve on the log-odds scale"],["probit","Symmetric S-curve using the normal bell CDF"],["cloglog","Asymmetric curve reaching 1 faster than 0"]], "ok":"All three matched. Logit and probit are symmetric twins on different scales; cloglog is the asymmetric one.", "no":"Remember which two curves mirror themselves around 0.50, and which curve climbs sharply toward 1."}
::hint The normal bell curve belongs to `probit`, and log-odds belong to `logit`.

=== step === concept
## Why Is Cloglog Asymmetric?

Why would a curve leave 0 slowly yet rush toward 1? Think back to the rubber gasket inside each pipe joint.

Suppose a seal ring has an average of **lambda** (written \(\lambda\)) failing weak spots along its circumference. If **even one** failing weak spot gives way, the whole joint leaks.

For random independent failing weak spots averaging \(\lambda\) per gasket, the chance of **zero failing weak spots** (the joint holds) shrinks smoothly as \(\exp(-\lambda)\). For example, at \(\lambda = 1\) failing weak spot on average, \(\exp(-1) = 0.368\) of joints hold, so \(1 - 0.368 = 0.632\) leak, matching `eta = 0` earlier.

In general, the chance of **at least one failing weak spot** (the joint leaks) is:

\[
P(\text{leak}) = 1 - \exp(-\lambda)
\]

Setting \(\lambda = \exp(\eta)\) guarantees a positive average for any real number `eta`, because `exp()` is always above zero. Plugging that in yields exact `cloglog`:

\[
P(\text{leak}) = 1 - \exp(-\exp(\eta))
\]

=== step === concept
## Watch the Flaw-Count Table Bend

Check that formula on four small average counts of failing weak spots (labeled `expected_flaws` below) using base R. `log(lambda)` gives the matching linear predictor `eta`.

```r
# Turn expected flaw counts into leak probabilities with 1 - exp(-exp(eta))
lambda <- c(0.05, 0.5, 1.0, 3.0)
eta <- log(lambda)
flaw_tbl <- data.frame(
  expected_flaws = lambda,
  eta            = round(eta, 3),
  p_hold         = round(exp(-exp(eta)), 3),
  p_leak         = round(1 - exp(-exp(eta)), 3)
)
print(flaw_tbl, row.names = FALSE)
#>  expected_flaws    eta p_hold p_leak
#>            0.05 -2.996  0.951  0.049
#>            0.50 -0.693  0.607  0.393
#>            1.00  0.000  0.368  0.632
#>            3.00  1.099  0.050  0.950
```

From `eta = 0` (`p_leak = 0.632`), dropping to `p_leak = 0.049` takes nearly 3.0 units left (`eta = -2.996`), a long slow left tail. Climbing from `eta = 0` to `p_leak = 0.950` takes only 1.1 units right (`eta = 1.099`), rushing sharply toward 1.

The same math appears in **discrete-time hazard** models, where the **hazard** is failure risk during one time window given the joint survived earlier windows. For example, a joint checked once per winter for pressure surges, coded `1` on the first winter it fails, produces the exact same `1 - exp(-exp(eta))` curve.

=== step === quiz
## Complete the Cloglog Mechanism

Fill in the three blanks describing how `cloglog` behaves when `y = 1` tracks a failure event.

::fill-blank {"gate":true, "prompt":"In cloglog, y = 1 means at least ___ weak spot fails, so the curve leaves 0 ___ and climbs toward 1 ___.", "blanks":["one","slowly","sharply"], "bank":["one","slowly","sharply","half","evenly","linearly"], "ok":"Exactly right. First-failure logic leaves 0 gradually when failing weak spots are rare, then saturates quickly toward 1.", "no":"Check the table: at eta = -2.996 (0.05 failing weak spots on average) leak risk is only 0.049, while at eta = 1.099 (3.0 on average) it reaches 0.950."}
::hint Remember the rule for a leaking seal: how many weak spots need to fail for the whole joint to leak?
::hint Look at the matched curve: `cloglog` stays higher on the left (slow approach to 0) and hits 1 first on the right (sharp climb).

=== step === concept
## Which Side Is 1 Matters for Cloglog

Because `logit` and `probit` are symmetric, swapping what you call `1` and `0` leaves the model fit unchanged. Only the sign of the slope flips, and predicted probabilities become `1 - p`.

For `cloglog`, swapping `leaks` and `holds` asks a completely different physical question. Remember that the first column in `cbind()` is coded as `1`:

| Coding choice | Symmetric links (`logit`, `probit`) | Asymmetric `cloglog` |
|---|---|---|
| `cbind(leaks, holds)` | Predicts `P(leak)` | `y = 1` is at least one leak (slow near 0, steep near 1) |
| `cbind(holds, leaks)` | Slope flips sign; exact same fit | Applies the slow-start, steep-top curve to holds instead of leaks (reversing the seal physics so `P(leak)` rises steeply near 0 and flattens near 1) |

Before using `cloglog`, always double-check which outcome you coded as `1`.

=== step === concept
## Expanding the Pipe Test to Both Tails

Now the city expands testing to cover the full range from 1 to 9 bar, with 100 joints per pressure (900 joints total).

We fit all three links, plus two flipped models using `cbind(holds, leaks)`, and compare them with **AIC** (`AIC()` is a fit score where lower is better; all five models have the exact same two parameters, so the comparison is fair).

As a rough guide, an AIC gap above 4 points clearly favors the lower score, and above 10 is strong evidence.

```r
# Fit all three links on the 1 to 9 bar test and check flipping holds vs leaks
wide <- data.frame(
  pressure = 1:9,
  leaks    = c(4, 3, 5, 15, 25, 41, 62, 89, 98),
  holds    = c(96, 97, 95, 85, 75, 59, 38, 11, 2)
)
w_logit   <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"),   data = wide)
w_probit  <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"),  data = wide)
w_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "cloglog"), data = wide)
w_flip_lo <- glm(cbind(holds, leaks) ~ pressure, family = binomial(link = "logit"),   data = wide)
w_flip_cl <- glm(cbind(holds, leaks) ~ pressure, family = binomial(link = "cloglog"), data = wide)
round(c(
  logit_aic      = AIC(w_logit),
  probit_aic     = AIC(w_probit),
  cloglog_aic    = AIC(w_cloglog),
  flip_logit_aic = AIC(w_flip_lo),
  flip_cl_aic    = AIC(w_flip_cl)
), 1)
#>      logit_aic     probit_aic    cloglog_aic flip_logit_aic    flip_cl_aic 
#>           56.2           62.2           43.2           56.2          101.6 
```

On the wide data stretching into both tails, `cloglog` achieves an AIC of `43.2`, beating `logit` (`56.2`) by 13.0 points and `probit` (`62.2`) by 19.0 points. Swapping `holds` and `leaks` leaves `logit` untouched at `56.2`, while flipped `cloglog` shoots up to `101.6`.

=== step === quiz
## What Flips When You Swap 0 and 1?

Suppose you switch the outcome from `cbind(leaks, holds)` to `cbind(holds, leaks)` on the 900-joint wide pressure test. Select every true statement.

::multi-select {"correct":[1,3,4], "gate":true, "ok":"Correct. Logit and probit are symmetric so their fit stays identical, while cloglog reverses direction and jumps from 43.2 to 101.6 AIC.", "no":"Check the AIC output right above: flipped logit stayed at 56.2, while flipped cloglog jumped to 101.6."}
- The logit slope flips sign, but logit AIC stays identical at 56.2.
- The cloglog AIC stays identical at 43.2.
- Probit produces 1 minus the original leak probabilities.
- Cloglog fits much worse (AIC jumps from 43.2 to 101.6) because its asymmetry faces the wrong tail.
::hint Two of the three links are symmetric; one is not.
::hint Look at `flip_logit_aic` vs `flip_cl_aic` in the output.

=== step === concept
## Where the Three Models Actually Separate

See all three fitted curves drawn on top of the 900 observed pipe-joint tests. Watch the amber `cloglog` line pull away from the emerald `logit` and dashed blue `probit` curves at the edges and at 6 bar.

<img src="www/lesson-diagrams/Three-Link-Functions-and-Why-the-Choice-Rarely-Matters/asymmetric-tail-pipes.svg" alt="Plot of observed leak rates at 1 to 9 bar with fitted logit, probit, and cloglog curves showing cloglog tracking 2.0 percent at 1 bar, 41.9 percent at 6 bar, and 98.1 percent at 9 bar while logit predicts 1.0, 47.2, and 93.0 percent" class="lesson-diagram">

At 9 bar, `cloglog` predicts `98.1%` leaks (matching the observed `98%`), whereas `logit` underpredicts at `93.0%` (5.1 percentage points low). At 1 bar, `cloglog` predicts `2.0%` versus `logit`'s `1.0%`: a tiny 1-point gap that nearly doubles the predicted failure rate.

=== step === widget
## Explore the Tail Risk Ratio

At 1 bar, `2.0%` versus `1.0%` looks harmless on a 0-to-100% chart. Dividing `cloglog` by `logit` reveals the real operational multiplier.

Toggle between **bar** and **line** below to see the exact `cloglog / logit` risk ratio across all 9 test pressures. Near `1.0` means both models tell the same story; `1.98` (from unrounded probabilities) means `cloglog` predicts nearly double the leaks.

Ratios magnify rare low-tail events, whereas the 5.1-point gap at 9 bar looks modest as a leak ratio (`1.05`) even though predicted holds plunge from `7.0%` to `1.9%`. (Pressing Run updates the interactive plot with those exact ratios; all model-fitting code uses base R.)

::widget chart-plotter {"data":[{"x":1,"y":1.98},{"x":2,"y":1.57},{"x":3,"y":1.26},{"x":4,"y":1.04},{"x":5,"y":0.91},{"x":6,"y":0.89},{"x":7,"y":0.95},{"x":8,"y":1.03},{"x":9,"y":1.05}], "geoms":["bar","line"], "x":"pressure", "y":"risk_ratio"}

=== step === quiz
## Why a 1-Point Gap Still Matters

A water district has 10,000 pipe joints operating at 1 bar. On that data, `logit` predicts about a `1.0%` leak probability and `cloglog` predicts about `2.0%`. What does that mean for maintenance planning?

::quiz {"correct":1, "gate":true, "retry":true, "ok":"Right. 2.0 percent of 10,000 joints is 200 leaks, compared to 100 under logit, so rare-event tail gaps double the repair load.", "no":"Multiply both percentages by 10,000 pipe joints to compare the actual number of expected leaks."}
- Cloglog expects about 200 leaking joints instead of 100, doubling the maintenance estimate.
- A 1 percentage-point gap never matters regardless of how many joints are buried.
- Both models predict roughly 10 leaking joints because 1 percent and 2 percent round down.
- Logit always predicts higher leak rates than cloglog in the low tail.
::hint Multiply `0.01 times 10000` and `0.02 times 10000`.

=== step === concept
## Compare Predictions and Extrapolation in R

Now compute exact predicted probabilities from the wide dataset at five key pressures, including an out-of-range check at `0` bar, plus the unrounded `cloglog / logit` ratio.

```r
# Compare fitted leak probabilities from 0 to 9 bar and compute cloglog/logit ratio
wide <- data.frame(
  pressure = 1:9,
  leaks    = c(4, 3, 5, 15, 25, 41, 62, 89, 98),
  holds    = c(96, 97, 95, 85, 75, 59, 38, 11, 2)
)
w_logit   <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"),   data = wide)
w_probit  <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "probit"),  data = wide)
w_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "cloglog"), data = wide)
grid <- data.frame(pressure = c(0, 1, 5, 6, 9))
p_lo <- predict(w_logit,   grid, type = "response")
p_pr <- predict(w_probit,  grid, type = "response")
p_cl <- predict(w_cloglog, grid, type = "response")
out <- data.frame(
  pressure    = grid$pressure,
  logit       = round(p_lo, 4),
  probit      = round(p_pr, 4),
  cloglog     = round(p_cl, 4),
  ratio_cl_lo = round(p_cl / p_lo, 2)
)
print(out, row.names = FALSE)
#>  pressure  logit probit cloglog ratio_cl_lo
#>         0 0.0041 0.0012  0.0102        2.51
#>         1 0.0099 0.0056  0.0197        1.98
#>         5 0.2672 0.2971  0.2442        0.91
#>         6 0.4722 0.4870  0.4185        0.89
#>         9 0.9297 0.9289  0.9805        1.05
```

Pushing past the data to `0` bar widens the gap sharply: `probit` has the thinnest bell-curve tail and plunges to `0.0012`, `logit` drops to `0.0041`, and `cloglog` stays at `0.0102` (about `2.51` times `logit` and over `8` times `probit`). Notice `ratio_cl_lo` at 1 bar is `1.98` using the unrounded probabilities.

=== step === tryit
## Your Turn: Compute the 1 Bar Risk Ratio

On the wide pipe-joint data, fit `w_cloglog` using the `cloglog` link, predict the leak probability at `pressure = 1` bar into `p_cl` (with `type = "response"`), and divide by `p_lo` to compute `ratio_1bar`. Fill in the two `____` blanks below.

```r
# Fit cloglog on the wide pipe test and compare to logit at 1 bar
wide <- data.frame(
  pressure = 1:9,
  leaks    = c(4, 3, 5, 15, 25, 41, 62, 89, 98),
  holds    = c(96, 97, 95, 85, 75, 59, 38, 11, 2)
)
w_logit <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"), data = wide)
p_lo <- predict(w_logit, data.frame(pressure = 1), type = "response")
w_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = ____), data = wide)
p_cl <- ____
ratio_1bar <- p_cl / p_lo
round(ratio_1bar, 2)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?!(?:[^#A-Za-z0-9_.]|#[^\\n]*(?=\\n|$)|(?!w_cloglog(?![A-Za-z0-9_.]))[A-Za-z0-9_.]+(?![A-Za-z0-9_.]))*w_cloglog(?![A-Za-z0-9_.])(?![ \\t]*(?:<-|=)(?![=])))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(w_cloglog|ratio_1bar)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*w_cloglog[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?wide|(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*data\\s*=\\s*wide\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]|data\\s*=\\s*wide\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]|data\\s*=\\s*wide\\s*,\\s*family\\s*=\\s*(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure)\\s*[)])\\s*[)]|(?:(?:stats::)?glm\\s*[(]\\s*(?:(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?wide|(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*data\\s*=\\s*wide\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]|data\\s*=\\s*wide\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure\\s*,\\s*(?:family\\s*=\\s*)?(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]|data\\s*=\\s*wide\\s*,\\s*family\\s*=\\s*(?:stats::)?binomial\\s*[(]\\s*(?:link\\s*=\\s*)?[\"']cloglog[\"']\\s*[)]\\s*,\\s*(?:formula\\s*=\\s*)?cbind\\s*[(]\\s*leaks\\s*,\\s*holds\\s*[)]\\s*~\\s*pressure)\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*ratio_1bar[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)])\\s*[)])\\s*/\\s*p_lo)\\s*[)]|(?:(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)])\\s*[)])\\s*/\\s*p_lo))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)])\\s*[)])\\s*[)]|(?:(?:stats::)?predict(?:\\.glm)?\\s*[(]\\s*(?:(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)]\\s*,\\s*(?:type\\s*=\\s*)?[\"']response[\"']|(?:object\\s*=\\s*)?w_cloglog\\s*,\\s*type\\s*=\\s*[\"']response[\"']\\s*,\\s*(?:newdata\\s*=\\s*)?data\\.frame\\s*[(]\\s*pressure\\s*=\\s*1(?:\\.0+)?\\s*[)])\\s*[)]))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)ratio_1bar[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:\\2)\\s*/\\s*p_lo)\\s*[)]|(?:(?:\\2)\\s*/\\s*p_lo))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Well done. You fitted the cloglog model and confirmed it predicts 1.98 times the logit leak rate at 1 bar.", "no":"Use \"cloglog\" for link =, then mirror the p_lo line using w_cloglog inside predict() with type = \"response\"."}
::hint The first blank is the quoted string `"cloglog"`.
::hint The second blank mirrors the `p_lo <- predict(...)` line right above it, replacing `w_logit` with `w_cloglog`.
::solution
```r
# Fit cloglog on the wide pipe test and compare to logit at 1 bar
wide <- data.frame(
  pressure = 1:9,
  leaks    = c(4, 3, 5, 15, 25, 41, 62, 89, 98),
  holds    = c(96, 97, 95, 85, 75, 59, 38, 11, 2)
)
w_logit <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "logit"), data = wide)
p_lo <- predict(w_logit, data.frame(pressure = 1), type = "response")
w_cloglog <- glm(cbind(leaks, holds) ~ pressure, family = binomial(link = "cloglog"), data = wide)
p_cl <- predict(w_cloglog, data.frame(pressure = 1), type = "response")
ratio_1bar <- p_cl / p_lo
round(ratio_1bar, 2)
#>    1 
#> 1.98 
```

=== step === concept
## A Practical Rule for Choosing a Link

Use this table as your quick decision rule on real yes/no modeling jobs:

| Link | Best fit | Key trade-off |
|---|---|---|
| `logit` | Default for binary data, especially in the 0.2 to 0.8 range | Symmetric; easy odds-ratio interpretation |
| `probit` | Field convention (e.g., toxicology or econometrics), or an outcome crossing a normal bell cutoff | Symmetric; slopes sit roughly 1/1.6 to 1/1.8 the size of `logit` slopes |
| `cloglog` | `y = 1` means at least one failure or discrete-time hazard, and tails matter | Asymmetric; swapping `0` and `1` changes the fit |

When unsure, fit both `logit` and `cloglog`, check `AIC`, and compare predicted probabilities directly rather than comparing raw slopes.

=== step === quiz
## Order the Link-Comparison Workflow

Put these four actions in the order you should follow when comparing `logit`, `probit`, and `cloglog` on a new dataset.

::reorder {"gate":true, "prompt":"Arrange the workflow from first to last.", "ok":"Clean workflow. Fit on the same data, move to the probability scale, inspect middle vs tail gaps, then check AIC and outcome direction.", "no":"Start by fitting all candidates on identical data, then convert to predicted probabilities before comparing middle vs tail gaps."}
- Fit the candidate binomial GLMs using the same predictors and outcome coding
- Convert each model back to predicted probabilities instead of comparing raw slopes
- Check whether the probabilities agree in the middle or pull apart in either tail
- Compare AIC and confirm y = 1 matches the at-least-one-failure direction before picking cloglog
::hint You need fitted models before you can call `predict(..., type = "response")`.
::hint Check `AIC` and outcome direction last, after seeing whether the tails actually differ.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R Documentation: family objects for models (stats::binomial links)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/family.html)
- [R Documentation: Fitting Generalized Linear Models (stats::glm)](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/glm.html)
- [UCLA OARC: Probit Regression in R](https://stats.oarc.ucla.edu/r/dae/probit-regression/)
- [Gelman, Hill, and Vehtari (2020): Regression and Other Stories](https://avehtari.github.io/ROS-Examples/)

=== step === complete
## What You Can Now Do

You can fit `logit`, `probit`, and `cloglog` binomial GLMs in base R, explain why `logit` slopes sit roughly 1.6 to 1.8 times above `probit` slopes on the same data, and compare models on the probability scale instead of raw coefficients.

You also know why `cloglog` breaks symmetry through `1 - exp(-exp(eta))`, why coding `1` vs `0` changes its fit, and when rare-event or discrete-time hazard tails make the choice of link genuinely matter.
