---
title: "Linear Regression, Properly Lesson 7: Variable Transformations and Back-Transformation"
slug: "Transformations-That-Earn-Their-Keep"
post_type: "LESSON"
curriculum_id: "4.60.7"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "7"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "The-One-Point-Carrying-Your-Regression.html"
course_next: "From-Coefficients-to-Predictions-People-Understand.html"
catalog_blurb: "Choose log transformations, interpret slopes accurately, and fix back-transformation bias."
target_minutes: "13"
description: "Decide when a log transformation outperforms square-root or reciprocal fits, interpret log-linear and log-log slopes accurately, and remove back-transformation bias using Duan smearing."
---

=== step === cover
## Variable Transformations and Back-Transformation

<img src="www/lesson-scenes/Transformations-That-Earn-Their-Keep.webp" alt="A steel-arch municipal bridge spanning two tall stone piers, with an emerald measuring bar beneath the deck stopping short of the right pier and an ochre dashed gap marking the shortfall" class="lesson-scene-img">

You work for a city public-works department budgeting annual bridge repairs from past contractor bids, which span small culverts to huge steel spans.

Dollar errors fanned wildly on the raw scale, so you modeled the natural log of each bid instead. On that log scale, your errors balanced cleanly around zero.

When you converted each predicted log-bid back into dollars and added them up, real contractor spending landed hundreds of thousands of dollars above your budget.

Why does a balanced log model underbudget in dollars, and which transformation earns its keep in the first place?

=== step === concept
## Multiplicative Costs, Not Flat Dollars

Start with how bridge repair costs actually move across different bridge sizes.

Suppose labor and materials jump by 5% across four bridges of very different sizes:

| Bridge size | Original bid | +5% dollar jump | Natural log before | Natural log after | Log change |
|---|---:|---:|---:|---:|---:|
| Small culvert | \$15,000 | +\$750 | 9.616 | 9.665 | +0.0488 |
| Local crossing | \$40,000 | +\$2,000 | 10.597 | 10.645 | +0.0488 |
| Arterial span | \$120,000 | +\$6,000 | 11.695 | 11.744 | +0.0488 |
| Steel viaduct | \$300,000 | +\$15,000 | 12.612 | 12.660 | +0.0488 |

A 5% jump adds \$750 on a small culvert and \$15,000 on a steel viaduct. On the natural log scale, `log()` turns that same 5% ratio into an identical `+0.0488` step for every bridge.

That pattern is a **multiplicative effect**. Random cost surprises behave the same way: a percentage swing creates **proportional spread**, leaving dollar errors far wider on big bridges than on small ones.

=== step === quiz
## Quick Check: Equal Percent, Equal Log Step

The \$15,000 culvert and the \$300,000 viaduct both increased in repair cost by exactly 5%. Predict how the log change on the \$300,000 viaduct compares with the log change on the \$15,000 culvert.

::predict {"correct":2, "gate":true, "code":"c(culvert = log(15750) - log(15000), viaduct = log(315000) - log(300000))", "ok":"Spot on. Both differences equal about 0.0488 because log() turns multiplication (x 1.05) into addition (+ log(1.05)).", "no":"Check the ratio of after to before on both bridges: 15,750 / 15,000 and 315,000 / 300,000 are both 1.05."}
- Viaduct is 20 times larger, because 15,000 dollars is 20 times 750 dollars.
- Both are equal, because log() converts ratios into constant differences.
- Viaduct is smaller, because log() shrinks huge numbers down near zero.
::hint Subtracting logs equals the log of the ratio: log(a) - log(b) = log(a / b).

=== step === concept
## Inspecting the Bridge Bid Data

To test which transformation earns its keep, generate 100 past municipal bridge repair bids with deck area (`area`, square meters), years since overhaul (`age`), and saltwater exposure (`coastal`, `1` = coastal, `0` = inland).

The error line combines normal noise (`rnorm()`) with occasional right-skewed foundation surprises (`rexp()`), centered at zero. `exp(runif(n, log(40), log(800)))` draws uniformly on the log scale so small, medium, and large bridges spread evenly across multiplicative size bands instead of bunching near 400 to 800 square meters.

`runif()` draws uniform ranges, `rbinom()` flips a 35% coastal coin, and `round(..., -2)` rounds bids to the nearest hundred dollars.

```r
# Simulate 100 municipal bridge repair bids with proportional, skewed errors
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
c(min = min(bid), median = median(bid), mean = round(mean(bid)), max = max(bid), total = sum(bid))
#>     min  median    mean     max   total
#>    9800   38900   55573  349000 5557300
```

Past bids run from \$9,800 to \$349,000, totaling \$5,557,300 across all 100 bridges. Notice the mean (\$55,573) sits well above the median (\$38,900), the classic signature of a right-skewed cost distribution.

=== step === concept
## Comparing Four Response Transforms

Now put four outcome transformations head-to-head on the exact same predictors (`area + age + coastal`): raw dollars, `sqrt(bid)`, reciprocal `I(1 / bid)`, and `log(bid)`. Wrapping `1 / bid` inside `I()` tells `lm()` to divide literally instead of treating `/` as formula syntax.

We use `fitted()` to get each bridge's predicted value and split the 100 bridges at the median predicted log-bid from the log model. That keeps the exact same 50 lower-cost and 50 higher-cost bridges across all four fits, since `1 / bid` reverses order.

Then we divide the residual standard deviation of large bridges by that of small bridges. A ratio near `1.0` means constant spread across sizes.

```r
# Compare residual spread ratio (large vs small bridges) for four transforms
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
fits <- list(
  raw = lm(bid ~ area + age + coastal),
  sqrt = lm(sqrt(bid) ~ area + age + coastal),
  inv = lm(I(1 / bid) ~ area + age + coastal),
  log = lm(log(bid) ~ area + age + coastal)
)
large <- fitted(fits$log) > median(fitted(fits$log))
ratios <- c()
for (nm in names(fits)) {
  r <- residuals(fits[[nm]])
  ratios[nm] <- round(sd(r[large]) / sd(r[!large]), 2)
}
ratios
#>  raw sqrt  inv  log
#> 3.18 1.80 0.48 1.01
```

On raw dollars, large-bridge residuals spread `3.18` times wider than small-bridge residuals. `sqrt(bid)` trims that only to `1.80`, `1 / bid` overshoots to `0.48` (flipping the funnel onto small bridges), and `log(bid)` hits `1.01`, practically flat.

=== step === quiz
## Quick Check: Which Spread Ratio Is Flattest?

Look at the large-to-small residual SD ratios across the four bridge fits: raw (`3.18`), `sqrt(bid)` (`1.80`), `1 / bid` (`0.48`), and `log(bid)` (`1.01`). Which transformation produced the flattest error spread?

::quiz {"correct":4, "gate":true, "retry":true, "ok":"Right! A ratio of 1.01 sits almost directly on 1.0, meaning large and small bridges share nearly the same residual spread.", "no":"Look for the ratio closest to 1.0. Raw (3.18) and sqrt (1.80) still fan wider on large bridges, while 1 / bid (0.48) over-shrinks large bridges and flips the wider spread onto small ones."}
- Raw bid (3.18)
- sqrt(bid) (1.80)
- 1 / bid (0.48)
- log(bid) (1.01)
::hint Constant error spread means large and small bridges have nearly equal residual SDs, so their ratio sits close to 1.0, not simply as small as possible.

=== step === concept
## Seeing the Residual Spread Across Scales

Plotting those same four sets of residuals from small bridges on the left to large bridges on the right makes the spread ratios unmistakable.

<img src="www/lesson-diagrams/Transformations-That-Earn-Their-Keep/transform-spread.svg" alt="Four side-by-side residual scatter panels comparing raw bid (3.18x fan), square root (1.80x fan), reciprocal (0.48x reversed fan), and natural log (1.01x even band) from small to large bridges" class="lesson-diagram">

Only `log(bid)` keeps an even vertical band across all bridge sizes. Notice we do not pick a winner by comparing `R^2` across different scales, because those numbers measure variance in incompatible units.

=== step === concept
## Why Square Root and Reciprocal Fall Short

::prose-only plain-language comparison of unit interpretability and the zero edge case

Two practical defects also disqualify the alternatives beyond their uneven residual spread. First, `sqrt(bid)` leaves every slope in awkward "square-root dollars," which nobody budgets with.

Second, `1 / bid` turns every prediction into "bridges per dollar." Larger repair costs shrink that fraction, so `1 / bid` reverses every effect sign and makes higher-cost coastal salt exposure look negative.

One real edge case: `log(0)` is undefined. When an outcome truly contains zeros, a log-link model (covered in the GLM course) handles them directly without adding an arbitrary constant.

=== step === quiz
## Quick Check: Match Each Transform

Match each response transformation to its observed behavior on the 100 municipal bridge repair bids.

::match {"gate":true, "prompt":"Pair each transform with what it did to spread and interpretability.", "pairs":[["Untransformed bid","Spread fans out 3.18x wider on large bridges"],["sqrt(bid)","Leaves 1.80x spread and square-root dollar units"],["1 / bid","Reverses funnel to 0.48x and flips slope signs"],["log(bid)","Flattens spread to 1.01x with percentage meaning"]], "ok":"All four matched. Log earns its keep because it stabilizes proportional spread and keeps slopes readable.", "no":"Look back at the spread ratios: raw was 3.18, sqrt was 1.80, reciprocal reversed to 0.48, and log landed at 1.01."}
::hint Remember which transform reversed the funnel so small bridges had wider residuals than large ones.

=== step === concept
## Fitting the Log-Log Bridge Model

Now that `log(bid)` stabilized the outcome spread, look at deck area (`area`, ranging from 40 to 800 square meters). Does doubling deck area double the repair cost, or do fixed crane and crew mobilization costs soften the increase?

Logging `area` turns multiplicative size jumps (like doubling from 100 to 200 square meters) into a constant step, so a slope below 1 means slower-than-proportional cost growth. Meanwhile `age` stays linear, and binary `coastal` (`0` or `1`) cannot be logged.

That makes `log(area)` a **log-log term**, while `age` and `coastal` stay raw (**log-linear terms**). Refit the model and inspect the four coefficients plus the updated spread ratio.

```r
# Fit the log-log bridge model and inspect coefficients and spread ratio
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
round(coef(m_log), 4)
#> (Intercept)   log(area)         age     coastal
#>      6.0292      0.7341      0.0414      0.3192
large <- fitted(m_log) > median(fitted(m_log))
round(sd(residuals(m_log)[large]) / sd(residuals(m_log)[!large]), 2)
#> [1] 0.96
```

The spread ratio stays essentially flat at `0.96`. Each coefficient sits on the `log(bid)` scale: intercept `6.0292`, `log(area)` slope `0.7341`, `age` slope `0.0414`, and `coastal` slope `0.3192`.

=== step === concept
## Reading Log-Linear Slopes Accurately

Those log-linear slopes (`age = 0.0414` and `coastal = 0.3192`) hold other predictors fixed. Adding a slope `b` on the `log(bid)` scale multiplies the dollar `bid` by `exp(b)`, so the exact percentage change is `(exp(b) - 1) * 100%`. Analysts often use `100 * b` as a quick mental shortcut when `b` is small.

For `age`, `exp(0.0414)` is `1.0423`, a **+4.23%** jump per year, while the shortcut `100 * b` says `+4.14%`. For `coastal`, the shortcut claims `+31.92%`, whereas `exp(b) - 1` using unrounded `b = 0.319228...` reveals **+37.61%** (nearly 6 percentage points higher; rounding `b` to `0.3192` first gives `37.60%`).

```r
# Compare the 100 * b shortcut against exact (exp(b) - 1) * 100
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
b <- coef(m_log)[c("age", "coastal")]
data.frame(coef = round(b, 4), approx_pct = round(100 * b, 2), exact_pct = round((exp(b) - 1) * 100, 2))
#>           coef approx_pct exact_pct
#> age     0.0414       4.14      4.23
#> coastal 0.3192      31.92     37.61
```

For any log-linear slope `b`, the **exact percentage change** for a 1-unit increase in the raw predictor is `(exp(b) - 1) * 100%`. The quick `100 * b` rule only stays close when `|b|` is below about `0.10`.

=== step === quiz
## Quick Check: Log-Linear Slope Rules

Using the bridge slopes (`age`: `0.0414`, giving `4.14%` approx vs `4.23%` exact; `coastal`: `0.3192`, giving `31.92%` approx vs `37.61%` exact), select every true statement about interpreting log-linear slopes.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Small slopes match 100 times b closely, while (exp(b) - 1) times 100 stays exact at every slope size.", "no":"Remember the coastal slope (0.3192): 100 times b understated it by nearly 6 percentage points, and log-scale slopes measure percentages, not flat dollars."}
- For small slopes like age (0.0414), 100 * b (4.14%) is close to the exact 4.23%.
- The shortcut 100 * b stays exact even for large slopes like 0.32 or 0.50.
- The formula (exp(b) - 1) * 100 converts any log-linear slope to an exact percentage change.
- A coastal slope of 0.3192 means coastal bridges cost 0.32 dollars more than inland bridges.
::hint Compare 100 times b against (exp(b) - 1) times 100 for both age (0.0414) and coastal (0.3192).

=== step === concept
## Reading Log-Log Slopes as Elasticities

Now shift from raw predictors to `log(area)`, whose slope is `0.7341`. Suppose deck area doubles from `100` to `200` square meters (`k = 2`): because `log(2 * area) = log(area) + log(2)`, log-bid rises by `0.7341 * log(2) = log(2^0.7341)`, so `bid` scales by `2^0.7341 = 1.663` (**+66.3%**, not `+100%`, reflecting shared crane and crew setup costs).

For a tiny **1%** increase (`k = 1.01`), `1.01^0.7341 = 1.00733`, about **+0.73%**. In general, because both `bid` and `area` are logged, multiplying `area` by any factor `k` multiplies the expected bid by `k^b` (`^` is R's exponent operator). In the code below, `unname()` strips the coefficient label for clean printing.

```r
# Compute exact bid multipliers when scaling deck area (elasticity = 0.7341)
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
b_area <- unname(coef(m_log)["log(area)"])
scales <- c(1.01, 1.10, 2.00)
round(data.frame(area_mult = scales, bid_mult = scales^b_area, pct_change = (scales^b_area - 1) * 100), 3)
#>   area_mult bid_mult pct_change
#> 1      1.01    1.007      0.733
#> 2      1.10    1.072      7.247
#> 3      2.00    1.663     66.337
```

That slope is an **elasticity**: the approximate percentage change in the outcome for a 1% increase in the predictor (here, `+0.73%` per 1% more deck area). A 10% larger deck lifts the bid by `+7.25%`, and doubling the deck lifts it by `+66.34%`.

=== step === quiz
## Quick Check: Estimate an Elasticity Jump

Suppose a neighboring town fits a log-log bridge model and gets a slope of `0.50` on `log(area)`. If a bridge's deck area doubles (`2x`), by what percentage does the expected repair bid increase?

::slider-guess {"gate":true, "min":0, "max":120, "step":0.5, "start":70, "answer":41.4, "tol":3, "label":"Expected percent increase when deck area doubles (slope = 0.50)", "unit":"%", "ok":"Nice work. Multiplying area by 2 multiplies the bid by 2^0.50 = 1.414, which is a +41.4% increase.", "no":"Use the scaling rule k^b - 1: with k = 2 and b = 0.50, 2^0.50 is the square root of 2."}
::hint Remember 2^0.50 equals the square root of 2, which is about 1.414.

=== step === tryit
## Try It: Compute the Exact Coastal Markup

Fit the log-log regression `m_log` using `lm()` with `log(bid)` explained by `log(area)`, `age`, and `coastal`. Extract the `"coastal"` slope into `b_coast` with `coef()`, then store the exact percentage markup (for example `25.4`, not `0.254`) in `coastal_pct` using `exp()`.

```r
# Fit the log-log model and compute the exact coastal percent increase
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)

m_log <- ____
b_coast <- ____
coastal_pct <- ____
round(coastal_pct, 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_log|b_coast|coastal_pct)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:b_coast[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bm_log\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_log[ \\t]*(?:<-|=)(?![=])|coastal_pct[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bb_coast\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*b_coast[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_log[ \\t]*(?:<-|=)[ \\t]*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*log[ \\t]*[(][ \\t]*bid[ \\t]*[)][ \\t]*~[ \\t]*(?=[^#\\n;]*\\blog[ \\t]*[(][ \\t]*area[ \\t]*[)])(?=[^#\\n;]*\\bage\\b)(?=[^#\\n;]*\\bcoastal\\b)(?:log[ \\t]*[(][ \\t]*area[ \\t]*[)]|age|coastal)[ \\t]*\\+[ \\t]*(?:log[ \\t]*[(][ \\t]*area[ \\t]*[)]|age|coastal)[ \\t]*\\+[ \\t]*(?:log[ \\t]*[(][ \\t]*area[ \\t]*[)]|age|coastal)[ \\t]*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*b_coast[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*m_log[ \\t]*[)]|m_log\\$coefficients)(?:\\x5B\\x5B[ \\t]*(?:\"coastal\"|'coastal')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"coastal\"|'coastal')[ \\t]*\\x5D)[ \\t]*[)]|(?:(?:stats::)?coef(?:ficients)?[ \\t]*[(][ \\t]*m_log[ \\t]*[)]|m_log\\$coefficients)(?:\\x5B\\x5B[ \\t]*(?:\"coastal\"|'coastal')[ \\t]*\\x5D\\x5D|\\x5B[ \\t]*(?:\"coastal\"|'coastal')[ \\t]*\\x5D)))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*coastal_pct[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:[(]\\s*(?:(?:(?:[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)])|(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)])[ \\t]*-[ \\t]*100(?:\\.0+)?))\\s*[)]|(?:(?:(?:[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)])|(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)])[ \\t]*-[ \\t]*100(?:\\.0+)?)))[ \\t]*[)]|(?:[(]\\s*(?:(?:(?:[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)])|(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)])[ \\t]*-[ \\t]*100(?:\\.0+)?))\\s*[)]|(?:(?:(?:[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)][ \\t]*-[ \\t]*1(?:\\.0+)?[ \\t]*[)])|(?:(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)]\\s*\\*\\s*100(?:\\.0+)?|100(?:\\.0+)?\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*b_coast[ \\t]*[)])[ \\t]*-[ \\t]*100(?:\\.0+)?)))))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Exact! Coastal saltwater exposure adds 37.6% to the expected repair bid, nearly 6 points above the sloppy 31.9% shortcut.", "no":"Fit lm(log(bid) ~ log(area) + age + coastal), pull the coastal entry from coef(m_log), and convert with (exp(b_coast) - 1) times 100."}
::hint Use coef(m_log)["coastal"] to pull the coastal coefficient by name.
::hint Remember to subtract 1 from exp(b_coast) before multiplying by 100.
::solution
```r
# Fit the log-log model and compute the exact coastal percent increase
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)

m_log <- lm(log(bid) ~ log(area) + age + coastal)
b_coast <- coef(m_log)["coastal"]
coastal_pct <- (exp(b_coast) - 1) * 100
round(coastal_pct, 1)
#> coastal
#>    37.6
```

=== step === concept
## Back to Dollars: The Hidden Trap

You can now choose `log(bid)` and read every slope accurately. Time to solve the opening budget mystery: turning predicted log-bids back into **expected dollars**.

<img src="www/lesson-diagrams/Transformations-That-Earn-Their-Keep/jensen-balance.webp" alt="A steel-truss balance beam with equal arms on a stone pier fulcrum, tipped downward by a large amber block outweighing a small emerald block" data-caption="Equal log steps add far more dollars upward (amber) than they subtract downward (emerald), so symmetric errors tilt the dollar mean higher." class="lesson-intuition-img">

Suppose two equally likely repair bids sit symmetrically around `log(bid) = 10` (\$22,026): one at `9.5` and one at `10.5`.

The average of their logs is `10`, so naive back-transformation gives `exp(10)` = \$22,026. Convert first, then average: `exp(9.5)` = \$13,360 and `exp(10.5)` = \$36,316, whose actual dollar average is **\$24,838** (12.8% higher).

Why? Adding `+0.5` lifts dollars by **+\$14,289** (`exp(10.5) - exp(10)` = \$14,289.04), while subtracting `-0.5` lowers dollars by only **-\$8,667** (`exp(10) - exp(9.5)` = \$8,666.74). That asymmetry is **Jensen's inequality**: for any upward-bending function like `exp()`, the average of the outputs is always larger than the output of the average whenever values vary.

=== step === concept
## Seeing Jensen's Inequality on the Curve

Plotting those two bids right on the `exp(x)` curve makes the dollar shortfall impossible to miss.

<img src="www/lesson-diagrams/Transformations-That-Earn-Their-Keep/jensen-curve.svg" alt="Upward-bending exponential curve plotting log bids 9.5 (13,360 dollars) and 10.5 (36,316 dollars), connected by a dashed chord whose midpoint (24,838 dollars) sits 2,811 dollars (+12.8 percent) above exp(10) (22,026 dollars)" class="lesson-diagram">

Follow the straight dashed line linking `exp(9.5)` and `exp(10.5)`. Its midpoint (\$24,838) floats **\$2,811 (+12.8%) above** the curve at `exp(10)` (`mean(c(exp(9.5), exp(10.5))) - exp(10)` = \$2,811.15).

Let `yhat` stand for the model's predicted log-bid. For symmetric log errors, `exp(yhat)` estimates the **median** (middle outcome), not the **mean**: because `exp()` always rises with its input, it preserves rank order and maps the middle log-bid straight to the middle dollar bid. Because a city's annual budget adds up expected bids, adding naive medians leaves the department systematically short.

=== step === quiz
## Quick Check: Averaging exp() Around Zero

If two log residuals are `-0.5` and `+0.5` (average `0`), what does `mean(exp(c(-0.5, 0.5)))` return?

::predict {"correct":2, "gate":true, "code":"mean(exp(c(-0.5, 0.5)))", "ok":"Right! exp(0.5) = 1.649 and exp(-0.5) = 0.607, whose average is 1.128, a +12.8% upward shift.", "no":"exp() bends upward, so the positive residual pushes the average up farther than the negative residual pulls it down."}
- 1.000, because exp(0) = 1.
- 1.128, because exp(0.5) rises more than exp(-0.5) falls.
- 0.886, because the negative residual pulls the average below 1.
::hint Compute rough values: exp(0.5) is about 1.65 and exp(-0.5) is about 0.61.

=== step === concept
## Checking the Naive Shortfall on 100 Bridges

Now measure how badly naive `exp(yhat)` underbudgets across our 100 municipal bridges, using `fitted(m_log)` for each bridge's `yhat`.

```r
# Compare actual total spending against naive sum(exp(yhat))
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
actual_total <- sum(bid)
naive_total <- sum(exp(fitted(m_log)))
round(c(actual = actual_total, naive = naive_total, gap = naive_total - actual_total))
#>  actual   naive     gap
#> 5557300 5125377 -431923
round((naive_total / actual_total - 1) * 100, 1)
#> [1] -7.8
```

Actual spending totals \$5,557,300, yet naive `exp(yhat)` predicts only \$5,125,377. Even though log-scale residuals average zero, the city's naive budget comes up **\$431,923 short (-7.8%)**.

=== step === concept
## Fix 1: The Lognormal Half-Variance Factor

Since naive `exp(yhat)` systematically misses the mean by a multiplicative factor, how do we compute that factor?

Writing `exp(yhat + error) = exp(yhat) * exp(error)` shows why the bias is a multiplicative factor. Plugging `sigma = 0.5` into `exp(sigma^2 / 2)` gives `1.133`, right next to the earlier `1.128` average for `-0.5` and `+0.5`.

If log-scale residuals follow a bell-shaped **normal** distribution with constant spread `sigma`, the exact average of `exp(error)` is `exp(sigma^2 / 2)`. Notice it always exceeds `1` whenever `sigma` is positive. In R, `summary(m_log)$sigma` pulls that residual standard error.

```r
# Apply the lognormal half-variance correction exp(sigma^2 / 2)
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
sig <- summary(m_log)$sigma
ln_factor <- exp(sig^2 / 2)
ln_total <- sum(exp(fitted(m_log)) * ln_factor)
round(c(sigma = sig, ln_factor = ln_factor), 4)
#>     sigma ln_factor
#>    0.3964    1.0817
round(c(ln_total = ln_total, gap = ln_total - sum(bid)))
#> ln_total      gap
#>  5544335   -12965
```

With `sigma = 0.3964`, the lognormal factor is `1.0817` (an +8.2% upward boost). That lifts the budget from \$5,125,377 to **\$5,544,335**, just \$12,965 (-0.2%) below actual spending.

One key assumption: `exp(sigma^2 / 2)` trusts that log-scale residuals are approximately **normal** and **constant in spread**.

=== step === quiz
## Quick Check: Median, Mean, and the Correction

Fill in the three blanks summarizing naive back-transformation and the lognormal correction.

::fill-blank {"gate":true, "prompt":"With symmetric log errors, naive exp(yhat) targets the ___ and underpredicts the ___. When those log errors are also normal with constant spread, multiply by ___ to correct the mean.", "blanks":["median","mean","exp(sigma^2 / 2)"], "bank":["median","mean","exp(sigma^2 / 2)","variance","log(sigma)","exp(sigma)"], "ok":"Exactly right. exp(yhat) tracks the median under symmetry, misses the mean, and exp(sigma^2 / 2) fixes it under normality.", "no":"Think about the upward curve of exp(): it hits the middle value (median), falls below the average (mean), and uses half the variance inside exp()."}
::hint Remember the half-variance factor puts sigma squared divided by 2 inside exp().

=== step === concept
## Fix 2: Duan's Smearing Estimator

What if log residuals are **not** bell-shaped, because a few bridges hit big underground foundation surprises?

<img src="www/lesson-diagrams/Transformations-That-Earn-Their-Keep/duan-tail.webp" alt="Nine small emerald square blocks clustered inside a dashed kraft-tan bell arch, separated from one taller solid amber monolith standing far to the right" data-caption="One giant surprise repair (amber) towers past a bell assumption (tan) around nine routine jobs (emerald), so Duan smearing averages actual multipliers." class="lesson-intuition-img">

Test a tiny 10-residual example: nine routine repairs land at `-0.2`, and one bridge jumps `+1.8` (`rep(-0.2, 9)` repeats `-0.2` nine times). Their average is still `0`, yet the right tail is heavy.

```r
# Compare lognormal vs Duan smearing on 10 right-skewed residuals
r_skew <- c(rep(-0.2, 9), 1.8)
round(c(mean_r = mean(r_skew), lognorm = exp(sd(r_skew)^2 / 2), smearing = mean(exp(r_skew))), 3)
#>   mean_r  lognorm smearing
#>    0.000    1.221    1.342
```

Here the bell-curve shortcut `exp(sd(r_skew)^2 / 2)` suggests only `1.221` (+22.1%). Averaging the actual multipliers with `mean(exp(r_skew))` gives **1.342** (+34.2%), 12 percentage points higher because it measures the surprise tail directly.

That nonparametric fix is **Duan's smearing estimator**: multiply naive `exp(yhat)` by `mean(exp(residuals(fit)))`. It drops the normality assumption completely and only needs log-scale errors to keep roughly the same spread across predictors (constant variance).

=== step === concept
## Applying Duan's Smearing to Our 100 Bridges

Now run Duan's smearing on our 100 municipal bridges and check the residual skewness with `mean((r_log / sd(r_log))^3)` (cubing standardized residuals keeps the sign and amplifies big positive tail surprises; `0` means symmetric and positive means a right tail).

```r
# Check residual skewness and apply Duan's smearing to the 100 bridges
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
r_log <- residuals(m_log)
skew <- mean((r_log / sd(r_log))^3)
sm_factor <- mean(exp(r_log))
sm_total <- sum(exp(fitted(m_log)) * sm_factor)
round(c(resid_skew = skew, ln_factor = exp(summary(m_log)$sigma^2 / 2), sm_factor = sm_factor), 4)
#> resid_skew  ln_factor  sm_factor
#>     0.9969     1.0817     1.0903
round(c(sm_total = sm_total, gap = sm_total - sum(bid)))
#> sm_total      gap
#>  5588095    30795
```

Log residuals still lean right (`resid_skew = 0.9969`), so Duan's smearing factor (`1.0903`, +9.0%) nudges slightly above lognormal (`1.0817`, +8.2%). That puts the total at **\$5,588,095** (+0.6% above actual \$5,557,300).

On this single random sample, lognormal happened to land slightly closer (-0.2% vs +0.6%), purely from sample noise. In both cases, removing the downward bias wipes out the \$431,923 (-7.8%) naive shortfall.

=== step === widget
## Compare All Four Portfolio Totals

Click **point** below to zoom straight into the gap between the four portfolio totals (in thousands of dollars). Notice how `Naive exp` drops sharply below `Actual`, while both `Lognormal` and `Smearing` climb right back to the real spending total.

::widget chart-plotter {"data":[{"x":"Actual","y":5557.3},{"x":"Naive exp","y":5125.4},{"x":"Lognormal","y":5544.3},{"x":"Smearing","y":5588.1}],"geoms":["bar","point"],"x":"method","y":"total_k","code":{"bar":"ggplot(df, aes(factor(method, levels = method), total_k)) +\n  geom_col()","point":"ggplot(df, aes(factor(method, levels = method), total_k)) +\n  geom_point(size = 3)"}}

=== step === quiz
## Quick Check: Order the Full Workflow

Put these five steps for modeling and budgeting right-skewed bridge bids into the correct order.

::reorder {"gate":true, "prompt":"Drag or order the steps from first check to final dollar prediction.", "ok":"Clean workflow! Always check the spread first, interpret on the log scale properly, then correct the mean when returning to dollars.", "no":"Start with diagnosing spread on the raw bids, then fit log(bid), read slopes, compute the smearing factor, and finally back-transform predictions."}
- Check whether residual spread grows proportionally with bridge size
- Fit the model on log(bid) and confirm residual spread is flat
- Convert slopes to exact percentages with exp(b) - 1 or elasticities
- Compute Duan smearing factor mean(exp(residuals(fit)))
- Multiply exp(predict(fit, newdata)) by the smearing factor
::hint The smearing factor needs the residuals from the fitted log model before you can multiply new predictions.

=== step === concept
## Predicting One New Coastal Bridge

Before trying one yourself, predict the expected repair bid for a single upcoming coastal bridge with 200 square meters of deck area and 15 years since its last overhaul.

Here `predict(m_log, new_coastal)` returns the log-scale forecast, and `unname()` cleans its label.

```r
# Compare naive vs Duan-smeared dollar prediction for one coastal bridge
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
sm_factor <- mean(exp(residuals(m_log)))
new_coastal <- data.frame(area = 200, age = 15, coastal = 1)
yhat <- unname(predict(m_log, new_coastal))
round(c(log_hat = yhat, naive = exp(yhat), smeared = exp(yhat) * sm_factor, diff = exp(yhat) * (sm_factor - 1)), 2)
#>  log_hat    naive  smeared     diff
#>    10.86 52006.78 56701.93  4695.15
```

On just one bridge, naive `exp(yhat)` gives \$52,007 (using unrounded `10.85913`, whereas `exp(10.86)` gives \$52,052) while Duan's smearing lifts the expected bid to **\$56,702** (+\$4,695). Multiply that gap across dozens of projects each year and the budget falls dangerously behind.

=== step === tryit
## Try It: Smeared Prediction for an Inland Bridge

Using `m_log` and `new_bridge` (`400` square meters, `20` years old, inland), compute Duan's smearing factor in `smear` using `mean()`, `exp()`, and `residuals()`. Then store the smearing-corrected dollar prediction in `pred_bid` using `exp()`, `predict()`, and `smear`.

```r
# Predict expected dollar repair cost for a 400 m2, 20-year-old inland bridge
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
new_bridge <- data.frame(area = 400, age = 20, coastal = 0)

smear <- ____
pred_bid <- ____
round(pred_bid)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(smear|pred_bid)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(?:pred_bid[ \\t]*(?:<-|=)(?![=])[^\\n#;]*\\bsmear\\b(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*smear[ \\t]*(?:<-|=)(?![=])))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*smear[ \\t]*(?:<-|=)[ \\t]*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*m_log[ \\t]*[)]|m_log\\$residuals)[ \\t]*[)][ \\t]*[)][ \\t]*[)]|(?:base::)?mean[ \\t]*[(][ \\t]*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:stats::)?resid(?:uals)?[ \\t]*[(][ \\t]*m_log[ \\t]*[)]|m_log\\$residuals)[ \\t]*[)][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?:(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*pred_bid[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)])[ \\t]*[)]\\s*\\*\\s*smear|smear\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)])[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)])[ \\t]*[)]\\s*\\*\\s*smear|smear\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)])[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*([A-Za-z.][A-Za-z0-9_.]*)[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)]))\\s*[)]|(?:(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)][ \\t]*[)]|(?:stats::)?predict[ \\t]*[(][ \\t]*(?:(?:object[ \\t]*=[ \\t]*)?m_log[ \\t]*,[ \\t]*(?:newdata[ \\t]*=[ \\t]*)?new_bridge|newdata[ \\t]*=[ \\t]*new_bridge[ \\t]*,[ \\t]*(?:object[ \\t]*=[ \\t]*)?m_log)[ \\t]*[)])))(?=[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?![ \\t]*;[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*\\2[ \\t]*(?:<-|=)(?![=]))(?:[ \\t]*;(?:[^#\\n]*;)?[ \\t]*|[\\s\\S]*\\n(?:[^#\\n]*;)?[ \\t]*)pred_bid[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:unname|as\\.numeric)[ \\t]*[(][ \\t]*(?:(?:base::)?exp[ \\t]*[(][ \\t]*\\2[ \\t]*[)]\\s*\\*\\s*smear|smear\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*\\2[ \\t]*[)])[ \\t]*[)]|(?:(?:base::)?exp[ \\t]*[(][ \\t]*\\2[ \\t]*[)]\\s*\\*\\s*smear|smear\\s*\\*\\s*(?:base::)?exp[ \\t]*[(][ \\t]*\\2[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n))))[\\s\\S]*$", "gate":true, "ok":"Well done! The smearing-corrected expected repair bid for that 400 m2 inland bridge is 84,307 dollars.", "no":"Apply exp() inside mean() for residuals(m_log), then multiply exp(predict(m_log, new_bridge)) by smear."}
::hint Remember to exponentiate each residual before averaging, not after.
::hint Multiply exp(predict(m_log, new_bridge)) by smear to return to expected dollars.
::solution
```r
# Predict expected dollar repair cost for a 400 m2, 20-year-old inland bridge
set.seed(123)
n <- 100
area <- round(exp(runif(n, log(40), log(800))))
age <- round(runif(n, 2, 30))
coastal <- rbinom(n, 1, 0.35)
raw_err <- rnorm(n, 0, 0.22) + rexp(n, rate = 2.6)
bid <- round(exp(5.8 + 0.78 * log(area) + 0.04 * age + 0.36 * coastal + raw_err - mean(raw_err)), -2)
m_log <- lm(log(bid) ~ log(area) + age + coastal)
new_bridge <- data.frame(area = 400, age = 20, coastal = 0)

smear <- mean(exp(residuals(m_log)))
pred_bid <- exp(predict(m_log, new_bridge)) * smear
round(pred_bid)
#>     1
#> 84307
```

=== step === concept
## When Log Earns Its Keep

Four habits cover nearly every multiplicative regression problem:

- **Pick the log transform for proportional spread:** Compare large-bridge versus small-bridge residual spread before keeping `sqrt(y)` or `1 / y`, and do not compare raw `R^2` across different response scales.
- **Read slopes cleanly:** Use `(exp(b) - 1) * 100%` for log-linear slopes (not `100 * b` when `|b|` exceeds `0.10`), and read log-log slopes as elasticities (`k^b` scaling).
- **Fix back-transformation bias:** Never sum or average naive `exp(yhat)` to estimate means. Use `exp(sigma^2 / 2)` when log errors are normal and constant-spread, or **Duan's smearing** `mean(exp(residuals(fit)))` when log errors are skewed and constant-spread.
- **Respect true zeros:** Because `log(0)` is undefined, use a log-link model (in the GLM course) rather than shifting zeros by an arbitrary constant.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Duan, N. (1983). [Smearing Estimate: A Nonparametric Retransformation Method](https://doi.org/10.1080/01621459.1983.10478017). *Journal of the American Statistical Association*, 78(383), 605-610.
- University of Virginia Library DataLab. [Interpreting Log Transformations in a Linear Model](https://library.virginia.edu/data/articles/interpreting-log-transformations-in-a-linear-model).
- UCLA Office of Advanced Research Computing (OARC). [How Do I Interpret a Regression Model When Some Variables Are Log Transformed?](https://stats.oarc.ucla.edu/other/mult-pkg/faq/general/faqhow-do-i-interpret-a-regression-model-when-some-variables-are-log-transformed/).
- R Core Team. [Fitting Linear Models: lm() Documentation](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html).

=== step === complete
## Lesson Complete

You tested raw, square-root, reciprocal, and log transformations on 100 municipal bridge repair bids and saw why `log(bid)` uniquely stabilizes proportional spread while preserving percentage meaning.

You converted a log-linear slope to an exact percentage increase with `(exp(b) - 1) * 100`, read a log-log slope as an elasticity (`k^b`), and fixed Jensen's inequality back-transformation bias using both the lognormal half-variance factor and Duan's smearing estimator in R.

In the next lesson, you will pair these unbiased predictions with uncertainty intervals and plain-language effect summaries.
