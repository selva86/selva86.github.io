---
title: "Regression Modeling Strategies Lesson 2: Nonlinearity with Restricted Cubic Splines"
description: "Model smooth curves in R without polynomial edge blow-up using restricted cubic splines (splines::ns), quantile knots, joint F-tests, and calm linear tail predictions."
keywords: "restricted cubic splines R, natural cubic spline, splines::ns, nonlinear regression R, Boundary.knots, polynomial overfitting, Runge effect, regression modeling strategies"
mathjax: true
webr: true
curriculum_id: "4.70.2"
post_type: "LESSON"
course_id: "res-model-strategy"
course_title: "Regression Modeling Strategies"
course_lesson: "2"
course_total: "7"
course_landing: "Regression-Modeling-Strategies-Course.html"
course_prev: "Why-Stepwise-Selection-Lies-to-You.html"
course_next: "Choosing-Interactions-Before-You-Look.html"
lesson_access: "pro"
catalog_blurb: "Model smooth curves safely without edge blow-up using restricted cubic splines."
lesson_kind: "concept"
target_minutes: "13"
---

=== step === cover
## Nonlinearity with Restricted Cubic Splines

<img src="www/lesson-scenes/Fitting-a-Curve-Without-Guessing-Its-Shape.webp" alt="Minimalist spot illustration of an electric delivery van perched on a smooth emerald arch whose outer ends curl wildly skyward in muted ochre" class="lesson-scene-img">

An electric delivery-van fleet tracks battery range across a full year, from -10 C winters to 40 C summers. Range drops hard in deep cold, peaks near 280 km in mild spring weather, and dips again when summer air conditioning kicks in.

A straight line misses that arch completely. When the team fit a wiggly high-degree polynomial to catch the bend, it predicted their longest range of the year - 292 km - during a -16 C freeze.

How do you fit a smooth curve that follows real bends without letting edge predictions explode?

=== step === widget
## See the Battery Range Arch

Before fitting any model, inspect the fleet's average battery range across seven temperature bands from `-7` C to `35` C. Start on `bar` to scan every temperature, then switch to `point` to check the straight-line correlation `r`, and `line` to trace the shape.

::widget chart-plotter {"data":[{"x":-7,"y":218},{"x":0,"y":258.7},{"x":7,"y":271.3},{"x":14,"y":278},{"x":21,"y":276.7},{"x":28,"y":265.5},{"x":35,"y":234.7}],"geoms":["bar","point","line"],"x":"temp_c","y":"range_km","code":{"bar":"ggplot(bands, aes(factor(temp_c), range_km)) +\n  geom_col()","point":"ggplot(bands, aes(temp_c, range_km)) +\n  geom_point()","line":"ggplot(bands, aes(temp_c, range_km)) +\n  geom_line()"}}

Notice two surprises in that arch. Range climbs `60` km from `-7` C (`218` km) to `14` C (`278` km) and falls `43` km by `35` C (`235` km), yet the straight-line correlation is only `0.23` because the climb and drop cancel out. Winter cold also hits harder than summer heat, so the curve is lopsided.

=== step === concept
## Build the Fleet Data and Fit Two Flawed Models

Slide 2 showed `7` grouped band averages (`r = 0.23`); now let us simulate `80` individual fleet trips spanning `-10` C to `40` C, where trip-level noise pulls the straight-line correlation down to `0.144`.

In the data formula, `280 - 110 * exp(...) - 55 * exp(...) + rnorm(80, 0, 7)` builds the true lopsided arch peaking near `280` km (steeper cold drop than heat drop) plus `7` km of random trip noise.

Below, `poly(temp_c, 2)` builds two smooth polynomial terms so `lm()` can bend once like a symmetric parabola, and `AIC()` scores fit error against parameter count (lower is better).

```r
# Simulate 80 fleet trips and compare a straight line to a parabola
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(
  280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) +
    rnorm(80, 0, 7),
  1
)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_lin   <- lm(range_km ~ temp_c, data = vans)
m_poly2 <- lm(range_km ~ poly(temp_c, 2), data = vans)

round(cor(vans$temp_c, vans$range_km), 3)
#> [1] 0.144
AIC(m_lin, m_poly2)
#>         df      AIC
#> m_lin    3 713.3086
#> m_poly2  4 558.6082
```

(Notice the `df` column: `AIC()` counts the estimated noise SD, `sigma`, as `1` extra parameter, so a `2`-coefficient straight line shows `df = 3` and a `3`-coefficient parabola shows `df = 4`.)

Across all `80` trips, correlation with temperature is just `0.144`. Adding a single bend (`m_poly2`) slashes `AIC` from `713.3` down to `558.6`, yet a parabola forces winter and summer to drop symmetrically, which misses the sharper cold cliff.

=== step === quiz
## What Happens When You Crank Up the Degree?

Suppose the team fits a degree-`8` polynomial (`poly(temp_c, 8)`) so the curve can hug the steep cold drop, the mild plateau, and the gentler summer dip. Inside `-10` C to `40` C it tracks trip averages closely.

Now dispatch asks for a forecast during a `-16` C cold snap, just `6` C colder than the coldest logged trip. What will `m_poly8` predict?

::predict {"correct":3, "gate":true, "code":"predict(m_poly8, data.frame(temp_c = -16))", "ok":"Exact match! At -16 C the degree-8 polynomial shoots up to 292.1 km - higher than a mild spring day at 18 C (278.4 km).", "no":"Global high-degree polynomials whip sharply right past the edge of observed data instead of continuing the downward cold trend."}
- Around 172 km (follows the steep winter drop)
- Around 200 km (flattens near the coldest logged trip)
- Around 292 km (shoots higher than mild spring weather)
::hint A single degree-8 equation ties every bend across the entire temperature axis together.
::hint A freeze at -16 C sits 6 C outside the coldest logged trip (-10 C), right where a degree-8 equation can counter-swing sharply upward.

=== step === concept
## Why High-Degree Polynomials Whip at the Edges

The plot below overlays the `80` simulated trips, the true range curve (dashed), the nearly flat straight line, and the degree-`8` polynomial. Inside the data boundaries (`-10` C and `40` C), `poly(temp_c, 8)` looks convincing; just `6` C outside either edge (shaded amber), it whips violently upward.

<img src="www/lesson-diagrams/Fitting-a-Curve-Without-Guessing-Its-Shape/poly-blowup.svg" alt="Plot of 80 delivery-van trips from -10 to 40 C showing a straight line missing the arch while a degree-8 polynomial shoots to 292.1 km at -16 C and rebounds to 274.7 km at 46 C" class="lesson-diagram">

| Temperature (C) | True range (km) | Straight line | Degree-8 polynomial |
|---|---|---|---|
| `-16` (cold snap) | `172.2` | `253.7` | `292.1` |
| `-10` (coldest trip) | `200.6` | `254.9` | `199.6` |
| `18` (mild peak) | `278.1` | `260.8` | `278.4` |
| `40` (hottest trip) | `229.3` | `265.4` | `228.9` |
| `46` (heat wave) | `226.1` | `266.7` | `274.7` |

A global polynomial lets one steep drop drag every other region around. Twisting hard enough to match `-10` C to `10` C forces steep counter-swings past the boundaries, turning an extrapolation (forecasting outside observed data) into nonsense.

=== step === concept
## Fit Smooth Pieces, Not One Giant Formula

::prose-only a short wooden-strip analogy sets up knots before the spline diagram

To stop one steep drop from dragging the entire curve around, switch from a single global formula to short local curves joined smoothly end to end.

Imagine bending a thin wooden strip across three checkpoints along temperature: around `1` C, `11` C, and `25` C, which roughly split the trips into quarters. Each short stretch only needs a gentle **cubic** curve (`x`, `x^2`, `x^3`) to match its own neighborhood, so a steep winter drop never drags summer sideways.

Those checkpoints are called **knots**. Joining local cubic pieces end-to-end so they match in height, slope, and bend at every knot (leaving zero sharp corners) creates a **cubic spline**.

=== step === quiz
## Lock In the Problem and the Fix

Complete the contrast between global polynomials and cubic splines.

::fill-blank {"gate":true, "prompt":"High-degree polynomials bend ___ across the whole range, so edges can whip wildly. A cubic spline splits the range at ___ so each local piece stays tame.", "blanks":["globally","knots"], "bank":["globally","locally","knots","residuals","intercepts"], "ok":"Spot on! Splitting the predictor at knots isolates local bends instead of forcing one global equation to twist everywhere.", "no":"Think about scope (whole range vs one stretch) and the name of the checkpoints where cubic pieces meet."}
::hint The first blank describes an equation that ties every temperature together at once.
::hint The second blank names the checkpoints placed along the predictor axis.

=== step === concept
## Restrict the Tails to Straight Lines

A plain cubic spline can still curl sharply past the outer edges where data runs out.

A **restricted cubic spline** (also called a **natural cubic spline**) keeps flexible cubic pieces between the two outer **boundary knots** (`-10` and `40` C), joined smoothly at the **interior knots** (`1.2`, `11.2`, and `24.5` C), and beyond both boundary knots forces the curve to become a **straight line**.

<img src="www/lesson-diagrams/Fitting-a-Curve-Without-Guessing-Its-Shape/spline-knots-anatomy.svg" alt="Natural cubic spline with df = 4 fitted to 80 delivery-van trips, marking boundary knots at -10 and 40 C, interior knots at 1.2, 11.2, and 24.5 C, and straight linear tails outside both boundaries" class="lesson-diagram">

Notice the two green straight tails in the diagram: range rises at `+6.73` km/C as temperature warms out of the cold end (so colder weather cuts range fast), and drops at `-3.80` km/C as temperature climbs past `40` C.

Linear does not mean flat - the tails simply keep the smooth edge slope learned from the nearest real trips instead of making a wild U-turn.

=== step === concept
## Verify Straight Tails in Base R

Let us confirm those straight tails in R. R's built-in `splines` package fits restricted cubic splines with `ns(temp_c, df = 4)`, which here places `3` interior knots (we unpack how `df` maps to knots two slides ahead). Below, `unname()` strips the row labels from `predict()`, and `diff()` computes the step-by-step difference between consecutive predictions.

```r
# Verify exact straight-line tails beyond -10 C and 40 C
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)
m_ns4 <- lm(range_km ~ ns(temp_c, df = 4), data = vans)

p_left <- predict(m_ns4, data.frame(temp_c = c(-20, -15, -10)))
round(unname(p_left), 1)
#> [1] 134.9 168.5 202.1
round(diff(unname(p_left)), 2)
#> [1] 33.63 33.63
p_right <- predict(m_ns4, data.frame(temp_c = c(40, 45, 50)))
round(unname(p_right), 1)
#> [1] 224.4 205.4 186.4
round(diff(unname(p_right)), 2)
#> [1] -18.99 -18.99
```

Below -10 C, moving left to right from -20 C to -10 C, predictions climb by the exact same +33.63 km every 5 C (+6.73 km per C, meaning every 5 C colder drops range by 33.63 km). Above 40 C, they drop by 18.99 km every 5 C (-18.99 km per step, or -3.80 km per C).

In absolute range, the straight tails predict `134.9` km during a `-20` C deep freeze and `186.4` km during a `50` C heat wave: steep but physically sensible extensions instead of a wild U-turn.

=== step === quiz
## What Makes a Spline "Restricted"?

Select every statement that accurately describes a restricted (natural) cubic spline.

::multi-select {"correct":[1,3], "gate":true, "ok":"Right! Local cubic pieces join smoothly at interior knots, and straight-line (not necessarily flat) tails take over outside the boundary knots.", "no":"Check the difference between linear (constant slope) and flat (slope zero), and remember splines still keep their knots."}
- It joins smooth local cubic pieces at interior knots
- It forces the curve to be flat (slope 0) beyond the boundary knots
- It forces the curve to be linear (straight) beyond the boundary knots
- It removes all knots so one global polynomial fits the full range
::hint In the van example, the cold tail climbed at +6.73 km/C and the hot tail fell at -3.80 km/C: constant non-zero slopes, not flat.
::hint Interior knots create flexibility inside the data; boundary constraints tame the tails.

=== step === concept
## Counting Knots and Degrees of Freedom

In R's `ns()`, you pick flexibility with `df` rather than typing knots, so let us map knots to `df`.

Our van spline pairs `2` boundary knots (`-10`, `40` C) with `3` interior knots (`1.2`, `11.2`, `24.5` C), giving `5` total knots. Straight tails turn those into `4` **basis columns** (derived numeric columns `lm()` weights linearly, like ordinary predictors) plus `1` intercept (`5` coefficients).

In general, `K` **total knots** (`2` boundary plus `K - 2` interior) yield `df = K - 1` basis columns (`K` coefficients with intercept):

| `df` in `ns()` | Interior knots | Total knots (`K`) | `lm()` coefficients | Shape allowed | `AIC` on `vans` |
|---|---|---|---|---|---|
| `1` | `0` | `2` | `2` | Straight line | `713.3` |
| `2` | `1` | `3` | `3` | One gentle bend | `563.2` |
| `3` | `2` | `4` | `4` | Asymmetric arch or S-curve | `555.3` |
| `4` | `3` | `5` | `5` | Steep cliff, plateau, and dip | `541.3` |
| `5` | `4` | `6` | `6` | Extra bend (risks chasing noise) | `539.1` |

At `df = 1`, zero interior knots leave a straight line matching `lm(range_km ~ temp_c)` to the last decimal place.

We keep `df = 4` (`541.3`) over `df = 5` (`539.1`), just `2.2` `AIC` points lower for an unplanned extra bend. Remember `AIC()` also counts `sigma`, so `m_ns4` prints `df = 6`.

=== step === quiz
## Count the Degrees of Freedom

Suppose you plan a restricted cubic spline with `2` boundary knots and `3` interior knots (`5` total knots). How many basis degrees of freedom (`df` argument in `splines::ns()`) does it use, not counting the intercept?

::slider-guess {"gate":true, "min":1, "max":10, "step":1, "start":7, "answer":4, "tol":0, "label":"Spline df (basis columns)", "unit":"df", "ok":"Exact! Five total knots (K = 5) produce df = K - 1 = 4 basis columns, plus 1 intercept for 5 lm() coefficients.", "no":"Use the rule df = K - 1 where K is the total number of knots (boundary plus interior)."}
::hint Add the boundary knots and interior knots first to find K.
::hint Subtract 1 from K to get the df argument for splines::ns().

=== step === concept
## Place Knots Without Peeking at the Outcome

If you stare at a scatterplot of `range_km` and hand-place a knot right on top of the peak near `18` C, you quietly spend extra degrees of freedom searching the outcome. Because `lm()` treats hand-placed knots as fixed in advance, standard errors turn too narrow and p-values turn overconfident.

That is why passing `df` to `splines::ns()` chooses knots from `temp_c` alone. It ignores `range_km` completely, puts boundary knots at `range(temp_c)`, and places interior knots at evenly spaced **quantiles** of `temp_c` (`quantile()` finds cutpoints dividing temperatures into equal-sized groups, so `df = 4` uses quartiles: `25%`, `50%`, and `75%` quantiles).

Below, `attr(..., "knots")` reads the knot metadata saved on the spline matrix.

```r
# Inspect the spline matrix dimensions and quantile-based knots
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
b4 <- ns(temp_c, df = 4)

dim(b4)
#> [1] 80  4
round(attr(b4, "knots"), 1)
#> [1]  1.2 11.2 24.5
round(quantile(temp_c, c(0.25, 0.50, 0.75)), 1)
#>  25%  50%  75% 
#>  1.2 11.2 24.5
attr(b4, "Boundary.knots")
#> [1] -10  40
```

Those `3` interior knots (`1.2`, `11.2`, `24.5` C) match the `25%`, `50%`, and `75%` quartiles of `temp_c` to the tenth of a degree. `b4` is simply an `80` by `4` numeric matrix, so `lm()` weights those `4` columns linearly just like ordinary predictors.

=== step === quiz
## Spot the Honest Way to Place Knots

You are modeling battery range on a new fleet of electric buses and want `3` interior knots without leaking outcome information. Which choice follows sound modeling strategy?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct! Placing knots at predictor quantiles via df = 4 uses only the x distribution, keeping your inference honest.", "no":"Any rule that moves knots after inspecting y (range) or cherry-picking the lowest error spends hidden degrees of freedom."}
- Plot range vs temperature, find the sharpest kink by eye, and place knots directly on it
- Set df = 4 so splines::ns() puts knots at the 25%, 50%, and 75% quantiles of temperature alone
- Try 20 different knot layouts and report only the p-value from the lowest-error fit
::hint Honest knot placement looks at the predictor x, never at the outcome y.
::hint Picking bend locations after looking at y spends extra fitting flexibility that standard errors and p-values never charge for.

=== step === concept
## Fit and Compare: Line, Parabola, Poly-8, and Spline

Now put all four models head-to-head on the `80` fleet trips. Check both `AIC()` (which penalizes extra parameters) and adjusted `R^2` (variance explained after penalizing extra terms).

```r
# Compare linear, parabola, degree-8 polynomial, and natural spline models
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_lin   <- lm(range_km ~ temp_c, data = vans)
m_poly2 <- lm(range_km ~ poly(temp_c, 2), data = vans)
m_ns4   <- lm(range_km ~ ns(temp_c, df = 4), data = vans)
m_poly8 <- lm(range_km ~ poly(temp_c, 8), data = vans)

AIC(m_lin, m_poly2, m_ns4, m_poly8)
#>         df      AIC
#> m_lin    3 713.3086
#> m_poly2  4 558.6082
#> m_ns4    6 541.3065
#> m_poly8 10 542.3778

round(c(lin = summary(m_lin)$adj.r.squared, poly2 = summary(m_poly2)$adj.r.squared, ns4 = summary(m_ns4)$adj.r.squared, poly8 = summary(m_poly8)$adj.r.squared), 3)
#>   lin poly2   ns4 poly8 
#> 0.008 0.858 0.889 0.892
```

`m_ns4` beats the straight line by `172` `AIC` points (`541.3` vs `713.3`) and beats the parabola by `17.3` points (`541.3` vs `558.6`). Adjusted `R^2` tells the same story: `0.008` for the straight line, `0.858` for the parabola, and `0.889` for `m_ns4`, virtually tying `m_poly8`'s `0.892`.

Even more telling, `m_ns4` beats `m_poly8` on `AIC` (`541.3` vs `542.4`) using `4` fewer parameters (`df = 6` vs `10`) - and without wild tails.

=== step === tryit
## Fit a Natural Cubic Spline Yourself

Using the pre-built `vans` data frame (`temp_c`, `range_km`) and `splines` already loaded, replace both `____` blanks so `m_ns4` fits a restricted cubic spline with `4` degrees of freedom and `AIC()` scores it.

```r
# Build the 80-trip fleet dataset
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

# Fit a natural cubic spline with df = 4 and store it in m_ns4
m_ns4 <- lm(range_km ~ ____, data = vans)
AIC(____)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m_ns4|vans|m_lin)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*\\bm_ns4\\b)(?=[\\s\\S]*\\bAIC\\b)(?![\\s\\S]*(?:^|\\n)[^#\\n]*\\b(?:AIC[ \\t]*[(][^)\\n]*\\bm_ns4|m_ns4\\s*\\|>\\s*(?:stats::)?AIC)\\b(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_ns4[ \\t]*(?:<-|=)(?![=]))(?:(?![\\s\\S]*\\bAIC[ \\t]*[(][^)\\n]*\\bm_lin\\b)|(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_lin[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(][^)\\n]+[)](?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?)[^#\\n]*\\bAIC[ \\t]*[(][^)\\n]*\\bm_lin\\b))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_ns4[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?vans|data\\s*=\\s*vans\\s*,\\s*(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)])\\s*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?vans|data\\s*=\\s*vans\\s*,\\s*(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)])\\s*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vans[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_ns4[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_ns4[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:(?:base::)?print[ \\t]*[(]\\s*(?:(?:base::)?round[ \\t]*[(]\\s*(?:x\\s*=\\s*)?(?:stats::)?AIC[ \\t]*[(]\\s*(?:(?:(?:object\\s*=\\s*)?m_ns4|m_ns4\\s*,\\s*m_lin|m_lin\\s*,\\s*m_ns4)(?:\\s*,\\s*k\\s*=\\s*2(?:\\.0*)?L?)?|k\\s*=\\s*2(?:\\.0*)?L?\\s*,\\s*(?:object\\s*=\\s*)?m_ns4)\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)]|(?:stats::)?AIC[ \\t]*[(]\\s*(?:(?:(?:object\\s*=\\s*)?m_ns4|m_ns4\\s*,\\s*m_lin|m_lin\\s*,\\s*m_ns4)(?:\\s*,\\s*k\\s*=\\s*2(?:\\.0*)?L?)?|k\\s*=\\s*2(?:\\.0*)?L?\\s*,\\s*(?:object\\s*=\\s*)?m_ns4)\\s*[)]|m_ns4\\s*\\|>\\s*(?:stats::)?AIC[ \\t]*[(]\\s*(?:k\\s*=\\s*2(?:\\.0*)?L?)?\\s*[)](?:\\s*\\|>\\s*(?:base::)?round[ \\t]*[(]\\s*(?:(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)])?)\\s*[)]|(?:[A-Za-z.][\\w.]*[ \\t]*(?:<-|=)[ \\t]*)?(?:(?:base::)?round[ \\t]*[(]\\s*(?:x\\s*=\\s*)?(?:stats::)?AIC[ \\t]*[(]\\s*(?:(?:(?:object\\s*=\\s*)?m_ns4|m_ns4\\s*,\\s*m_lin|m_lin\\s*,\\s*m_ns4)(?:\\s*,\\s*k\\s*=\\s*2(?:\\.0*)?L?)?|k\\s*=\\s*2(?:\\.0*)?L?\\s*,\\s*(?:object\\s*=\\s*)?m_ns4)\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)]|(?:stats::)?AIC[ \\t]*[(]\\s*(?:(?:(?:object\\s*=\\s*)?m_ns4|m_ns4\\s*,\\s*m_lin|m_lin\\s*,\\s*m_ns4)(?:\\s*,\\s*k\\s*=\\s*2(?:\\.0*)?L?)?|k\\s*=\\s*2(?:\\.0*)?L?\\s*,\\s*(?:object\\s*=\\s*)?m_ns4)\\s*[)]|m_ns4\\s*\\|>\\s*(?:stats::)?AIC[ \\t]*[(]\\s*(?:k\\s*=\\s*2(?:\\.0*)?L?)?\\s*[)](?:\\s*\\|>\\s*(?:base::)?round[ \\t]*[(]\\s*(?:(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)])?))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean fit! m_ns4 scores AIC 541.3 - a massive drop from the straight line (713.3) with only 4 spline degrees of freedom.", "no":"Use ns(temp_c, df = 4) inside lm(range_km ~ ..., data = vans) and pass m_ns4 into AIC()."}
::hint Call ns() on temp_c with df = 4 in the first blank.
::hint Pass your fitted model object m_ns4 into AIC() in the second blank.
::solution
```r
# Fit a natural cubic spline with df = 4 and score it with AIC
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_ns4 <- lm(range_km ~ ns(temp_c, df = 4), data = vans)
AIC(m_ns4)
#> [1] 541.3065
```

=== step === concept
## Test Whether the Curve Is Really Nonlinear

`AIC()` ranks models by penalized fit, while a formal `anova()` F-test answers a sharper question: could the curve's extra bends be mere noise? Individual coefficients of `ns()` basis columns have no plain-English slope meaning, and checking their t-tests one at a time inflates false positives, so test all nonlinear terms **jointly** in one call.

Because every straight line is a special case of a natural cubic spline (zero bend everywhere), `m_lin` is **nested** inside `m_ns4`. That lets `anova(m_lin, m_ns4)` run an exact F-test for nonlinearity.

```r
# Joint F-test comparing a straight line against the df = 4 natural spline
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(
  280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) +
    rnorm(80, 0, 7),
  1
)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_lin <- lm(range_km ~ temp_c, data = vans)
m_ns4 <- lm(range_km ~ ns(temp_c, df = 4), data = vans)
anova(m_lin, m_ns4)
#> Analysis of Variance Table
#> 
#> Model 1: range_km ~ temp_c
#> Model 2: range_km ~ ns(temp_c, df = 4)
#>   Res.Df   RSS Df Sum of Sq      F    Pr(>F)    
#> 1     78 32387                                  
#> 2     75  3500  3     28887 206.34 < 2.2e-16 ***
#> ---
#> Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1
```

Read three numbers from row 2: `Df = 3` (the `3` extra degrees of freedom beyond `1` linear term), the residual sum of squares (`RSS`) plunging from `32387` to `3500` (an `89%` drop in squared error), and `F = 206.34` (`Pr(>F) < 2.2e-16`), decisive evidence that battery range is genuinely curved.

=== step === quiz
## How Many Extra Degrees of Freedom Does the F-Test Check?

Suppose you compare a straight line `lm(range_km ~ temp_c)` against a slightly more flexible spline `lm(range_km ~ ns(temp_c, df = 5))`. What value will appear in the `Df` column of `anova(m_lin, m_ns5)`?

::predict {"correct":2, "gate":true, "code":"anova(m_lin, m_ns5)$Df[2]", "ok":"Yes! m_lin already spends 1 linear degree of freedom, so moving to df = 5 tests 5 - 1 = 4 extra nonlinear terms.", "no":"Subtract the 1 degree of freedom already used by the straight line from the df of the spline."}
- 3
- 4
- 5
::hint The straight line already covers 1 of the 5 spline degrees of freedom.
::hint In our df = 4 run, Df was 3.

=== step === concept
## Pin Knots and Boundaries Explicitly When Needed

Most of the time, passing `df = 3` to `5` is all you need. Two situations call for explicit `knots` and `Boundary.knots`: matching identical cutpoints across separate fleet reports or data splits, or clamping straight-line tails to engineering limits like `c(-10, 40)` even if one subset lacks the extreme day.

One built-in safety feature helps automatically: when you run `predict(m_ns4, new_data)`, R reuses the **training** `knots` and `Boundary.knots` stored inside `m_ns4`. It never recomputes knots on `new_data`.

```r
# Fit with explicit interior knots and boundary knots, then predict extremes
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_fixed <- lm(range_km ~ ns(temp_c, knots = c(0, 15, 30), Boundary.knots = c(-10, 40)), data = vans)
round(AIC(m_fixed), 2)
#> [1] 544.79

new_t <- data.frame(temp_c = c(-16, -10, 18, 40, 46))
round(data.frame(temp_c = new_t$temp_c, pred = predict(m_fixed, new_t)), 1)
#>   temp_c  pred
#> 1    -16 164.6
#> 2    -10 203.3
#> 3     18 275.8
#> 4     40 223.9
#> 5     46 199.3
```

Predicted ranges stay calm at both extremes: `164.6` km at `-16` C and `199.3` km at `46` C extend the cold and heat drops smoothly instead of `m_poly8`'s `292.1` and `274.7` km.

Three interior knots (`0`, `15`, `30`) plus two boundary knots (`-10`, `40`) still equals `5` total knots, so `m_fixed` has `4` basis `df` automatically (`AIC = 544.79`, close to the quantile spline's `541.31`).

=== step === tryit
## Compare Edge Forecasts Against the Degree-8 Polynomial

Both models (`m_ns4` and `m_poly8`) are already fit below, along with an `edge` data frame holding the `-16` C cold snap and `46` C heat wave. Fill both `____` blanks so `p_ns4` stores predictions from `m_ns4` and `p_poly8` stores predictions from `m_poly8` on `edge`.

```r
# Compare edge forecasts at -16 C and 46 C
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_ns4   <- lm(range_km ~ ns(temp_c, df = 4), data = vans)
m_poly8 <- lm(range_km ~ poly(temp_c, 8), data = vans)

edge <- data.frame(temp_c = c(-16, 46))
p_ns4   <- predict(____, newdata = edge)
p_poly8 <- predict(____, newdata = edge)
round(data.frame(temp_c = edge$temp_c, ns4 = p_ns4, poly8 = p_poly8), 1)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(p_ns4|p_poly8|edge|m_ns4|m_poly8|vans)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?![\\s\\S]*predict(?:\\.lm)?[ \\t]*[(][^)]*\\btype\\s*=[^)]*\\btype\\s*=)(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_ns4[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?vans|data\\s*=\\s*vans\\s*,\\s*(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:splines::)?ns[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:df\\s*=\\s*)?4L?|df\\s*=\\s*4L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_poly8[ \\t]*(?:<-|=)[ \\t]*(?:stats::)?lm[ \\t]*[(]\\s*(?:(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:stats::)?poly[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:degree\\s*=\\s*)?8L?|degree\\s*=\\s*8L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?vans|data\\s*=\\s*vans\\s*,\\s*(?:formula\\s*=\\s*)?range_km\\s*~\\s*(?:stats::)?poly[ \\t]*[(]\\s*(?:(?:x\\s*=\\s*)?temp_c\\s*,\\s*(?:degree\\s*=\\s*)?8L?|degree\\s*=\\s*8L?\\s*,\\s*(?:x\\s*=\\s*)?temp_c)\\s*[)])\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*edge[ \\t]*(?:<-|=)[ \\t]*(?:base::)?data\\.frame[ \\t]*[(]\\s*temp_c\\s*=\\s*(?:base::)?c[ \\t]*[(]\\s*-16(?:\\.0*)?L?\\s*,\\s*46(?:\\.0*)?L?\\s*[)]\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_ns4[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?round[ \\t]*[(]\\s*(?:x\\s*=\\s*)?(?:stats::)?predict(?:\\.lm)?[ \\t]*[(]\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:(?:object\\s*=\\s*)?m_ns4\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:newdata\\s*=\\s*)?edge|newdata\\s*=\\s*edge\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:object\\s*=\\s*)?m_ns4)(?:\\s*,\\s*type\\s*=\\s*(?:\"response\"|\\x27response\\x27))?\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(]\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:(?:object\\s*=\\s*)?m_ns4\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:newdata\\s*=\\s*)?edge|newdata\\s*=\\s*edge\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:object\\s*=\\s*)?m_ns4)(?:\\s*,\\s*type\\s*=\\s*(?:\"response\"|\\x27response\\x27))?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*p_poly8[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?round[ \\t]*[(]\\s*(?:x\\s*=\\s*)?(?:stats::)?predict(?:\\.lm)?[ \\t]*[(]\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:(?:object\\s*=\\s*)?m_poly8\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:newdata\\s*=\\s*)?edge|newdata\\s*=\\s*edge\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:object\\s*=\\s*)?m_poly8)(?:\\s*,\\s*type\\s*=\\s*(?:\"response\"|\\x27response\\x27))?\\s*[)](?:\\s*,\\s*(?:digits\\s*=\\s*)?\\d+L?)?\\s*[)]|(?:stats::)?predict(?:\\.lm)?[ \\t]*[(]\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:(?:object\\s*=\\s*)?m_poly8\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:newdata\\s*=\\s*)?edge|newdata\\s*=\\s*edge\\s*,\\s*(?:type\\s*=\\s*(?:\"response\"|\\x27response\\x27)\\s*,\\s*)?(?:object\\s*=\\s*)?m_poly8)(?:\\s*,\\s*type\\s*=\\s*(?:\"response\"|\\x27response\\x27))?\\s*[)])[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vans[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_ns4[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*vans[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m_poly8[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_ns4[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_ns4[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m_poly8[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_poly8[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*edge[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_ns4[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*edge[ \\t]*(?:<-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*p_poly8[ \\t]*(?:<-|=)(?![=]))[\\s\\S]*$", "gate":true, "ok":"There is the proof in numbers! The spline drops calmly to 161.8 km (-16 C) and 201.6 km (46 C), while poly(8) shoots to 292.1 km and 274.7 km.", "no":"Pass m_ns4 in the first predict() call and m_poly8 in the second, keeping newdata = edge."}
::hint Match each variable name to its model object: p_ns4 uses m_ns4.
::hint The second blank takes m_poly8.
::solution
```r
# Compare edge forecasts at -16 C and 46 C
library(splines)
set.seed(24)
temp_c <- round(runif(80, -10, 40), 1)
range_km <- round(280 - 110 * exp(-((temp_c + 18) / 14)^2) - 55 * exp(-((temp_c - 44) / 14)^2) + rnorm(80, 0, 7), 1)
vans <- data.frame(temp_c = temp_c, range_km = range_km)

m_ns4   <- lm(range_km ~ ns(temp_c, df = 4), data = vans)
m_poly8 <- lm(range_km ~ poly(temp_c, 8), data = vans)

edge <- data.frame(temp_c = c(-16, 46))
p_ns4   <- predict(m_ns4, newdata = edge)
p_poly8 <- predict(m_poly8, newdata = edge)
round(data.frame(temp_c = edge$temp_c, ns4 = p_ns4, poly8 = p_poly8), 1)
#>   temp_c   ns4 poly8
#> 1    -16 161.8 292.1
#> 2     46 201.6 274.7
```

=== step === quiz
## Match Each Tool to Its Job

Pair each R tool or argument with what it does in a restricted cubic spline workflow.

::match {"gate":true, "prompt":"Match each tool on the left to its exact job on the right.", "pairs":[["ns(x, df = 4)","Place 3 interior knots at x quantiles (4 df)"],["Boundary.knots","Set where the curve turns strictly straight"],["anova(m_lin, m_ns4)","Test all nonlinear terms jointly"],["AIC(m_lin, m_ns4)","Compare fit error vs complexity across models"]], "ok":"Every piece clicks together: ns() builds quantile knots, Boundary.knots pins the straight tails, anova() tests curvature jointly, and AIC() weighs fit against parameters.", "no":"Think about which function tests nested models with F, which scores complexity-penalized fit, and which argument controls the outer tails."}
::hint Boundary.knots marks the start of the two linear tail regions.
::hint anova() compares nested models with an F-test; AIC() trades fit against parameter count.

=== step === concept
## Practical Rules of Thumb

- Start with `df = 3` to `5` for most continuous predictors: flexible enough for arches, plateaus, and S-curves without chasing noise.
- Choose `df` up front from sample size and domain expectation; never scan dozens of knot layouts and report only the smallest p-value.
- Always check predictions inside the observed range *and* slightly past both edges; straight-line tails stay calm, yet far extrapolation still carries physical risk.
- For comparison with the `rms` package, `rms::rcs(x, 5)` fits the same natural cubic spline family using `5` total knots (`4` df) with slightly different default outer boundary knot positions (slightly inside the min and max instead of right at the extremes).

Once smooth single-predictor curves feel natural, the next modeling decision is choosing which predictor interactions to include before peeking at the data.

=== step === quiz
## Order the Nonlinearity Workflow

Arrange these four steps in the order that keeps your modeling strategy honest and prevents edge blow-up.

::reorder {"gate":true, "prompt":"Drag the steps into order from first to last.", "ok":"Clean workflow! Decide complexity up front, let quantiles place knots, test curvature jointly, and verify predictions through both tails.", "no":"Start by choosing flexibility before peeking at the outcome, then fit, test, and inspect predictions."}
- Pick spline df (for example, 3 to 5) up front using domain judgment rather than outcome peeking
- Fit m_ns4 <- lm(y ~ ns(x, df = 4)) so interior knots sit at quantiles of x
- Run anova(m_lin, m_ns4) against a straight-line m_lin to test all nonlinear terms jointly
- Inspect predictions across the data range and just beyond both boundary knots
::hint Choosing df happens before fitting any spline to y.
::hint Checking predictions near the boundaries comes after fitting and testing the model.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [R splines::ns documentation](https://stat.ethz.ch/R-manual/R-devel/library/splines/html/ns.html) - Official reference for natural cubic spline basis functions, `df`, `knots`, and `Boundary.knots`.
- [Harrell, F. E. - Regression Modeling Strategies](https://hbiostat.org/rmsc/) - Chapter 2 on restricted cubic splines, knot counts, and pre-specifying nonlinearity without spending hidden degrees of freedom.
- [James, Witten, Hastie, and Tibshirani - An Introduction to Statistical Learning](https://www.statlearning.com/) - Chapter 7 (Moving Beyond Linearity) covering polynomials, cubic splines, and natural splines.
- [Perperoglou et al. (2019), BMC Medical Research Methodology](https://bmcmedresmethodol.biomedcentral.com/articles/10.1186/s12874-019-0666-3) - Practical review of spline function procedures in R.

=== step === complete
## You Can Model Curves Without Guessing Their Shape

You now know why straight lines miss real curvature and why high-degree polynomials whip wildly outside observed data. Restricted cubic splines solve both problems by joining smooth local cubic pieces between the boundary knots (meeting at the interior knots) while staying strictly straight beyond both boundary knots.

In base R, you can fit quantile-based splines with `splines::ns()`, pin custom `knots` and `Boundary.knots` when needed, test curvature jointly with `anova()`, weigh complexity with `AIC()`, and inspect tail behavior with `predict()`.
