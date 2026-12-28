---
title: "Linear Regression, Properly Lesson 5: Weighted and Generalized Least Squares"
description: "Use inverse-variance weights in R with lm() and nlme::gls() to sharpen noisy regressions, handle correlated errors, and avoid bad-weight traps."
post_type: "LESSON"
curriculum_id: "4.60.5"
webr: true
mathjax: true
lesson_access: "pro"
course_id: "res-linear-models"
course_title: "Linear Regression, Properly"
course_lesson: "5"
course_total: "8"
course_landing: "Linear-Regression-Properly-Course.html"
course_prev: "Robust-Standard-Errors-and-When-They-Are-Not-Enough.html"
course_next: "The-One-Point-Carrying-Your-Regression.html"
catalog_blurb: "Give noisy points less say using weighted and generalized least squares."
target_minutes: "12"
---

=== step === cover
## Weighted and Generalized Least Squares

<img src="www/lesson-scenes/Weighting-Observations-That-Deserve-Less-Say.webp" alt="A balance scale tilting down toward a single amber water-sample flask despite six emerald water-sample flasks sitting on the opposite pan" class="lesson-scene-img">

A county water engineer tracks how river nitrate levels rise with distance downstream from a farmland valley. Most monitoring stations run automated samplers all summer and log dozens of lab tests, while a remote station lost power and logged only two.

When she fits a standard straight line through the station averages, that shaky two-test average gets the exact same vote as a steady hundred-test average. One lucky or unlucky reading tilts the entire trend line and widens its uncertainty.

How do you fit a trend line that gives steady station averages more say than shaky two-test guesses, without throwing away real data?

=== step === concept
## Why Equal Votes Waste Precision

Suppose a single water lab test has random noise with standard deviation \(\sigma = 2\) mg/L (so variance \(\sigma^2 = 4\)). A station average based on \(n\) tests has variance \(\sigma^2 / n\).

| Station tests (\(n\)) | Variance of mean (\(\sigma^2 / n\)) | SD of mean / SE (\(2 / \sqrt{n}\)) |
|---|---|---|
| 2 tests | 2.00 | 1.41 mg/L |
| 10 tests | 0.40 | 0.63 mg/L |
| 100 tests | 0.04 | 0.20 mg/L |

Notice the jump from 2 tests to 100 tests: the mean variance shrinks by a factor of 50 (from 2.00 down to 0.04), and the standard error (SE) shrinks by \(\sqrt{50}\), roughly 7 times tighter.

=== step === concept
## Inverse-Variance Weighting

Take the reciprocal of those three station mean variances from the previous slide (\(\sigma = 2\), \(n = 2, 10, 100\)): \(1 / 2.00 = 0.50\), \(1 / 0.40 = 2.50\), and \(1 / 0.04 = 25.0\). Compare the shrinking uncertainty bars (`SE`) on the left with the growing precision weights on the right.

<img src="www/lesson-diagrams/Weighting-Observations-That-Deserve-Less-Say/station-weights.svg" alt="Uncertainty whiskers for 2, 10, and 100 lab tests beside horizontal bars showing inverse-variance weights of 0.50, 2.50, and 25.0" class="lesson-diagram">

**Inverse-variance weighting** sets each point's weight to \(w_i = 1 / \text{Var}(e_i)\), where \(e_i\) is the random error of station \(i\).

For group averages with equal per-test noise, \(w_i = 1 / (\sigma^2 / n_i) = n_i / \sigma^2\). Because only relative weight ratios affect the regression fit (as we will check shortly), you can drop the constant \(\sigma^2\) and use each station's test count \(n_i\) directly as the weight.

=== step === quiz
## Check the Variance Ratio

Station A ran 100 lab tests and Station B ran 4 lab tests, with the same single-test noise.

::slider-guess {"gate":true, "min":1, "max":50, "step":1, "start":10, "answer":25, "tol":0, "label":"How many times larger is Station B's mean variance than Station A's?", "unit":"x", "ok":"Spot on. Mean variance scales as 1 / n, so 100 / 4 = 25 times larger variance, and Station A earns 25 times the weight.", "no":"Compare the sample sizes directly: mean variance is sigma squared divided by n, so take the ratio 100 / 4."}
::hint Mean variance is \(\sigma^2 / n\). Divide \((\sigma^2 / 4)\) by \((\sigma^2 / 100)\).
::hint The \(\sigma^2\) cancels completely, leaving \(100 / 4\).

=== step === concept
## Weighted Least Squares in Plain Arithmetic

Ordinary least squares (OLS) picks the line that minimizes the plain sum of squared misses, \(\sum (y_i - \hat{y}_i)^2\). Every station pays the same penalty for missing the line by 1 mg/L.

Now multiply each squared miss by its weight \(w_i\):

| Observation | Weight (\(w_i\)) | Miss (\(y_i - \hat{y}_i\)) | Penalty (\(w_i \times \text{miss}^2\)) |
|---|---|---|---|
| 100-test station | 100 | 1.0 mg/L | 100 |
| 2-test station | 2 | 1.0 mg/L | 2 |

**Weighted least squares (WLS)** minimizes \(\sum w_i (y_i - \hat{y}_i)^2\). A 1 mg/L miss at the 100-test station costs 50 times more than the same miss at the 2-test station, so the line hugs reliable data.

In Lesson 4, robust sandwich standard errors corrected the *uncertainty band* around the OLS line so tests stopped being overconfident. They never moved the noisy OLS slope itself. WLS changes the fit inside the regression so noisy points stop tugging the line.

=== step === concept
## Meet the Eight Monitoring Stations

Here are the engineer's eight river monitoring stations (`stations`), moving from 2 to 16 miles downstream. As distance grows, test counts fall from 100 down to 2, and station `S8` landed unusually high.

The code below builds `stations` inline and fits ordinary least squares with `lm()`.

```r
# Build the 8 river monitoring stations and fit ordinary least squares
stations <- data.frame(
  station = c("S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"),
  miles = c(2, 4, 6, 8, 10, 12, 14, 16),
  n_tests = c(100, 80, 60, 40, 20, 10, 4, 2),
  nitrate = c(2.5, 3.3, 3.7, 4.5, 4.9, 5.5, 6.5, 9.4)
)
ols_fit <- lm(nitrate ~ miles, data = stations)
round(summary(ols_fit)$coef, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   1.2821     0.6110  2.0986   0.0806
#> miles         0.4173     0.0605  6.8977   0.0005
```

OLS estimates an intercept of 1.2821 mg/L (SE 0.6110) and a slope of 0.4173 mg/L per mile (SE 0.0605). That single two-test reading at `S8` (9.4 mg/L) has full voting power and pulls the line sharply upward.

=== step === concept
## Fit Weighted Least Squares with lm()

To run WLS in base R, pass the inverse-variance weights to the `weights =` argument of `lm()`. Here `n_tests` is proportional to \(1 / \text{Var}\).

The dashed amber line below shows OLS tilting toward `S8`, while the solid emerald line shows WLS hugging the high-test stations. Dot area scales with `n_tests`.

<img src="www/lesson-diagrams/Weighting-Observations-That-Deserve-Less-Say/ols-vs-wls-line.svg" alt="Scatterplot of 8 river monitoring stations sized by lab test count, comparing the steeper dashed amber OLS line with slope 0.42 against the steadier solid emerald WLS line with slope 0.33" class="lesson-diagram">

The code below fits WLS with `weights = n_tests`.

```r
# Fit weighted least squares using n_tests as weights
stations <- data.frame(
  station = c("S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"),
  miles = c(2, 4, 6, 8, 10, 12, 14, 16),
  n_tests = c(100, 80, 60, 40, 20, 10, 4, 2),
  nitrate = c(2.5, 3.3, 3.7, 4.5, 4.9, 5.5, 6.5, 9.4)
)
wls_fit <- lm(nitrate ~ miles, data = stations, weights = n_tests)
round(summary(wls_fit)$coef, 4)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   1.8619     0.1719 10.8300        0
#> miles         0.3268     0.0290 11.2831        0
```

WLS shifts the slope down from 0.4173 to 0.3268 mg/L per mile and cuts its standard error more than in half (from 0.0605 to 0.0290). The intercept moves from 1.2821 (SE 0.6110) to 1.8619 (SE 0.1719).

=== step === quiz
## Predict Rescaled Weights

What happens to the fitted slope and its standard error if you run this line?

::predict {"correct":2, "gate":true, "code":"lm(nitrate ~ miles, data = stations, weights = 10 * n_tests)", "ok":"Right. Multiplying all weights by 10 keeps every ratio between stations identical, so the slope, intercept, and standard errors stay unchanged.", "no":"Only the relative weight ratios matter in WLS. Multiplying every penalty by 10 leaves the winning line and its standard errors in the same place."}
- The slope stays the same, but its SE shrinks by a factor of 10.
- Both the slope and its SE stay identical to using weights = n_tests.
- The slope gets steeper because large stations get 10 times more say.
::hint Both the 100-test station and the 2-test station get multiplied by 10, so their ratio is still 50 to 1.
::hint Multiplying every term in \(\sum w_i (y_i - \hat{y}_i)^2\) by 10 does not change which line minimizes the sum.

=== step === concept
## Confirm Weight Rescaling and Weighted Sigma

Let us check that rescaling rule with another constant factor, dividing every weight by 4 (the same holds for `10 * n_tests`), and comparing both the fitted table and the residual standard error (`sigma`).

```r
# Confirm rescaled weights keep coefficients and SEs identical, while sigma rescales
stations <- data.frame(
  station = c("S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"),
  miles = c(2, 4, 6, 8, 10, 12, 14, 16),
  n_tests = c(100, 80, 60, 40, 20, 10, 4, 2),
  nitrate = c(2.5, 3.3, 3.7, 4.5, 4.9, 5.5, 6.5, 9.4)
)
wls_fit <- lm(nitrate ~ miles, data = stations, weights = n_tests)
wls_scaled <- lm(nitrate ~ miles, data = stations, weights = n_tests / 4)
round(summary(wls_scaled)$coef, 4)
round(c(sigma_n = summary(wls_fit)$sigma, sigma_n_div_4 = summary(wls_scaled)$sigma), 3)
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   1.8619     0.1719 10.8300        0
#> miles         0.3268     0.0290 11.2831        0
#>       sigma_n sigma_n_div_4 
#>         1.574         0.787 
```

Dividing every weight by 4 leaves every coefficient and SE identical to four decimal places, confirming that only relative weight ratios matter.

One number does change: `summary(wls_fit)$sigma` (1.574) estimates single-test noise when `weights = n_tests` because `n_tests` cancels the `1 / n` factor in station-mean variance. Under `n_tests / 4`, `summary(wls_scaled)$sigma` rescales to 0.787 (half as large) even though coefficients and SEs stay identical, so never compare raw weighted `sigma` straight to unweighted OLS `sigma`.

=== step === tryit
## Try It: Fit WLS on Creek Stations

Five side-creek stations recorded average nitrate with very unequal test counts (`creek`). Replace the blank (`____`) inside `lm()` so `wls_creek` weights each station by its sample size (`n_tests`).

```r
# Fit weighted least squares on the 5 creek stations using test counts
creek <- data.frame(
  miles = c(1, 3, 5, 7, 9),
  n_tests = c(80, 60, 30, 8, 2),
  nitrate = c(2.1, 2.8, 3.3, 4.5, 6.8)
)
wls_creek <- lm(nitrate ~ miles, data = creek, weights = ____)
round(coef(wls_creek), 4)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(wls_creek)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*wls_creek[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:stats::)?lm[ \\t]*[(][ \\t]*nitrate[ \\t]*~[ \\t]*miles[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*creek[ \\t]*,[ \\t]*weights[ \\t]*=[ \\t]*(?:creek\\$)?n_tests|weights[ \\t]*=[ \\t]*(?:creek\\$)?n_tests[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*creek)[ \\t]*[)])\\s*[)]|(?:(?:stats::)?lm[ \\t]*[(][ \\t]*nitrate[ \\t]*~[ \\t]*miles[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*creek[ \\t]*,[ \\t]*weights[ \\t]*=[ \\t]*(?:creek\\$)?n_tests|weights[ \\t]*=[ \\t]*(?:creek\\$)?n_tests[ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*creek)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Nice work. WLS lowers the creek slope from 0.555 (OLS) to 0.3829 by giving the 2-test station far less pull than the 80-test station.", "no":"Pass the column holding the test counts directly to weights = inside lm(), without inverting it."}
::hint Group mean variance is \(\sigma^2 / n\), so inverse variance is proportional to `n_tests`.
::hint Replace `____` with `n_tests`.
::solution
```r
# Fit weighted least squares on the 5 creek stations using test counts
creek <- data.frame(
  miles = c(1, 3, 5, 7, 9),
  n_tests = c(80, 60, 30, 8, 2),
  nitrate = c(2.1, 2.8, 3.3, 4.5, 6.8)
)
wls_creek <- lm(nitrate ~ miles, data = creek, weights = n_tests)
round(coef(wls_creek), 4)
```

=== step === concept
## Proof by Simulation: Less Wobble, Not Just Smaller SE

One dataset could just get lucky. To prove WLS actually produces sharper estimates, let us simulate 500 watersheds where we know the true intercept (2.0), true slope (0.30), and single-test SD (2.0).

In each run, the loop fits three models: OLS (equal weights), WLS (true weights `n_sim`), and a backwards mistake (`1 / n_sim`, which trusts the noisiest stations most).

Passing the 8-value vector `true_sd` to `sd =` inside `rnorm()` gives each station its own noise SD, `b_ols <- b_wls <- b_bad <- numeric(500)` allocates three 500-slot vectors, and `coef(...)[2]` grabs the estimated slope.

```r
# Compare slope stability across 500 simulated watersheds (true slope = 0.30)
set.seed(42)
miles_sim <- c(2, 4, 6, 8, 10, 12, 14, 16)
n_sim <- c(100, 80, 60, 40, 20, 10, 4, 2)
true_sd <- 2.0 / sqrt(n_sim)
b_ols <- b_wls <- b_bad <- numeric(500)
for (i in 1:500) {
  y <- 2.0 + 0.30 * miles_sim + rnorm(8, sd = true_sd)
  b_ols[i] <- coef(lm(y ~ miles_sim))[2]
  b_wls[i] <- coef(lm(y ~ miles_sim, weights = n_sim))[2]
  b_bad[i] <- coef(lm(y ~ miles_sim, weights = 1 / n_sim))[2]
}
data.frame(method = c("OLS", "WLS (n)", "Bad (1/n)"),
           mean_slope = round(c(mean(b_ols), mean(b_wls), mean(b_bad)), 4),
           sd_slope = round(c(sd(b_ols), sd(b_wls), sd(b_bad)), 4))
#>      method mean_slope sd_slope
#> 1       OLS     0.3007   0.0663
#> 2   WLS (n)     0.3014   0.0357
#> 3 Bad (1/n)     0.2922   0.1677
```

All three methods average right around the true slope of 0.30 (0.3007, 0.3014, and 0.2922), so none of them is systematically biased.

What separates them is wobble across repeated samples. OLS slopes bounce with an SD of 0.0663, WLS cuts that nearly in half to 0.0357, and backwards weights (`1 / n`) explode to 0.1677, about 4.7 times noisier than WLS.

=== step === widget
## Compare Estimator Spread Visually

Toggle between `bar` and `point` below to compare the repeated-sampling SD of the slope from those 500 simulated watersheds. Notice how true WLS cuts the wobble almost in half while backwards weights tower above OLS.

::widget chart-plotter {"data":[{"x":"OLS","y":0.0663},{"x":"WLS (n)","y":0.0357},{"x":"Bad (1/n)","y":0.1677}],"geoms":["bar","point"],"x":"estimator","y":"slope_sd","code":{"bar":"ggplot(comp, aes(estimator, slope_sd)) +\n  geom_col(fill = \"#1f7a55\") +\n  labs(x = \"Method\", y = \"SD of estimated slope\")","point":"ggplot(comp, aes(estimator, slope_sd)) +\n  geom_point(size = 4, color = \"#1f7a55\") +\n  labs(x = \"Method\", y = \"SD of estimated slope\")"}}

=== step === quiz
## Fill In the Core WLS Principle

Complete this summary of how inverse-variance weighting works.

::fill-blank {"gate":true, "prompt":"Inverse-variance weighting sets each weight to one divided by the ___ of that point. When errors are noisier, the weight shrinks so the line pays ___ attention to shaky data. Multiplying all weights by the same constant leaves the slope ___.", "blanks":["variance","less","unchanged"], "bank":["variance","less","unchanged","mean","more","doubled"], "ok":"Exactly right. Weights equal 1 / variance, noisier points get less say, and constant rescaling leaves the fitted line unchanged.", "no":"Check each slot: inverse-variance divides 1 by variance, noisier data earns less say, and only relative weight ratios affect the slope."}
::hint The method's name points straight to the first blank.
::hint In our 10 * n_tests check, scaling every weight by the same factor changed nothing.

=== step === concept
## Checking Whether Your Weights Actually Worked

Once you fit WLS, how do you check whether your weights actually put every station on a fair footing?

Suppose station A (with SD = 1.4 mg/L) misses the line by 1.4 mg/L, and station B (with SD = 0.2 mg/L) also misses by 1.4 mg/L. Raw residuals say both misses are identical, even though station A's miss is normal (1.0 SD) and station B's is alarming (7.0 SD).

<img src="www/lesson-diagrams/Weighting-Observations-That-Deserve-Less-Say/weighted-residual-scale.webp" alt="Two water-sample flasks lifted the same height above a flat baseline: the left amber flask fits inside a tall tan band, while the right emerald flask rises above a short tan band" data-caption="An equal miss is routine inside a wide-error station spread (amber) but alarming outside a tight-error station spread (emerald)." class="lesson-intuition-img">

To inspect residuals on a fair common scale, multiply each raw residual \(r_i = y_i - \hat{y}_i\) by the square root of its weight: **weighted residuals** equal \(r_i \sqrt{w_i}\). Since \(w_i = 1 / \text{Var}(e_i)\), multiplying by \(\sqrt{w_i} = 1 / \text{SD}(e_i)\) puts every point onto one constant SD scale.

- **Healthy WLS fit:** weighted residuals look roughly constant in spread across `x`, with any fan-shaped spread flattened out.
- **Avoid raw scale traps:** `summary(wls_fit)$sigma` measures the scaled noise, not raw `y` error, so compare slope SEs and weighted residuals instead of comparing `sigma` values directly.

=== step === concept
## Modeled Variance Without Group Sizes

Often each row is one individual reading, with no `n_tests` column to hand `lm()`. Suppose 50 individual well readings (`wells`) come from 2, 5, 10, 15, and 20 miles downstream, and error SD grows steadily with distance (`SD = 0.15 * miles`, so variance grows like `miles^2`).

The helper `tapply(values, groups, sd)` splits a vector by group and computes the SD inside each group, and passing the vector `0.15 * well_miles` to `sd =` inside `rnorm()` gives each simulated well its own noise SD. Here `tapply()` reveals the funnel before and after weighting by `1 / miles^2`.

```r
# Simulate 50 individual well readings where SD grows with distance
set.seed(123)
well_miles <- rep(c(2, 5, 10, 15, 20), each = 10)
well_nitrate <- round(1.5 + 0.25 * well_miles + rnorm(length(well_miles), sd = 0.15 * well_miles), 2)
wells <- data.frame(miles = well_miles, nitrate = well_nitrate)
ols_w <- lm(nitrate ~ miles, data = wells)
wls_w <- lm(nitrate ~ miles, data = wells, weights = 1 / miles^2)
round(tapply(residuals(ols_w), wells$miles, sd), 2)
round(tapply(residuals(wls_w) * sqrt(1 / wells$miles^2), wells$miles, sd), 2)
round(summary(ols_w)$coef, 4)
round(summary(wls_w)$coef, 4)
#>    2    5   10   15   20 
#> 0.29 0.78 1.40 1.19 3.25 
#>    2    5   10   15   20 
#> 0.14 0.16 0.14 0.08 0.16 
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   1.4356     0.4551  3.1543   0.0028
#> miles         0.2608     0.0371  7.0374   0.0000
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)   1.5277     0.1190 12.8394        0
#> miles         0.2501     0.0295  8.4822        0
```

OLS residual SD fans out more than 11-fold, from 0.29 mg/L at mile 2 to 3.25 mg/L at mile 20. After weighting by `1 / miles^2`, the weighted residual SD flattens cleanly between 0.08 and 0.16 (right around the true factor 0.15).

Look at the precision gain: the intercept SE shrinks almost 4-fold (0.4551 to 0.1190), the slope SE tightens from 0.0371 to 0.0295, and the slope hits 0.2501 (true value 0.25).

=== step === quiz
## Check: Valid WLS Diagnostics

Which statements accurately describe checking a weighted least squares fit? Select all that apply.

::multi-select {"correct":[1,3], "gate":true, "ok":"Correct. Weighted residuals rescale every observation onto a constant SD yardstick, and WLS sigma lives on the scaled noise unit rather than the raw OLS unit.", "no":"Think about scale: raw residuals still show the original funnel even when weights are perfect, and raw WLS sigma is not directly comparable to OLS sigma."}
- Multiply raw residuals by sqrt(weights) to check whether the funnel flattened out.
- Raw residuals(wls_fit) should always look equally spread across x when weights are correct.
- Comparing summary(wls_fit)$sigma straight to summary(ols_fit)$sigma is misleading because the scales differ.
- A lower raw residual sum of squares proves OLS is more precise than WLS.
::hint Remember our two-point miss check: a 1.4 mg/L miss means very different things at SD = 1.4 versus SD = 0.2.
::hint OLS always minimizes the unweighted sum of squared residuals by definition, even when variance is unequal.

=== step === concept
## Generalizing Beyond Fixed Weights: nlme::gls()

`lm(..., weights = ...)` only accepts fixed numbers you already know, and it assumes errors are completely independent. **Generalized least squares (GLS)**, provided by `gls()` in R's built-in recommended `nlme` package, lifts both limits.

Watch one famous direction trap before writing a line of code:

- `lm(..., weights = w)` expects **precision** (`1 / variance`), so `S1` (`n = 100`) gets weight 100 while `S8` (`n = 2`) gets weight 2.
- `gls(..., weights = varFixed(~ v))` expects a formula naming what **variance** is proportional to (`variance`), so `S1` needs `1 / 100 = 0.01` (small variance) while `S8` needs `1 / 2 = 0.50` (large variance).

To pass `1 / n_tests`, wrap it in `I(...)`: a good defensive habit so R's formula parser treats `/` as arithmetic instead of formula nesting. The result table lives in `summary(...)$tTable`.

```r
# Match lm() WLS using gls() with varFixed(~ I(1 / n_tests))
library(nlme)
stations <- data.frame(
  station = c("S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"),
  miles = c(2, 4, 6, 8, 10, 12, 14, 16),
  n_tests = c(100, 80, 60, 40, 20, 10, 4, 2),
  nitrate = c(2.5, 3.3, 3.7, 4.5, 4.9, 5.5, 6.5, 9.4)
)
gls_ok <- gls(nitrate ~ miles, data = stations, weights = varFixed(~ I(1 / n_tests)))
round(summary(gls_ok)$tTable, 4)
#>              Value Std.Error t-value p-value
#> (Intercept) 1.8619    0.1719 10.8300       0
#> miles       0.3268    0.0290 11.2831       0
```

`varFixed(~ I(1 / n_tests))` reproduces `lm()` WLS to every single digit: slope 0.3268, SE 0.0290.

=== step === concept
## What Happens If You Flip varFixed() Backwards

If you drop `1 /` and pass `varFixed(~ n_tests)`, `gls()` treats `S1` (100 tests) as having 50 times the error variance (about 7.1 times the SD) of `S8` (2 tests). Here is what happens on the same eight stations:

```r
# See what forgetting 1 / inside varFixed() does to the fit
library(nlme)
stations <- data.frame(
  station = c("S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"),
  miles = c(2, 4, 6, 8, 10, 12, 14, 16),
  n_tests = c(100, 80, 60, 40, 20, 10, 4, 2),
  nitrate = c(2.5, 3.3, 3.7, 4.5, 4.9, 5.5, 6.5, 9.4)
)
gls_flip <- gls(nitrate ~ miles, data = stations, weights = varFixed(~ n_tests))
round(summary(gls_flip)$tTable, 4)
#>               Value Std.Error t-value p-value
#> (Intercept) -1.1356    1.7045 -0.6662  0.5301
#> miles        0.6231    0.1187  5.2495  0.0019
```

Forgetting the `1 /` flips the weights completely backwards, pulling the slope up to 0.6231 (SE 0.1187) because the shaky two-test station `S8` now dominates the fit.

=== step === quiz
## Match Formula Syntax to What It Means

Pair each R argument with what it actually tells the model about station noise.

::match {"gate":true, "prompt":"Match each weighting syntax to its true meaning.", "pairs":[["lm(..., weights = n_tests)","Higher counts mean tighter, more trusted points"],["varFixed(~ I(1 / n_tests))","Declares variance proportional to 1 / n_tests"],["varFixed(~ n_tests)","Mistake: treats large-n stations as noisier"]], "ok":"All three matched. Keeping precision (lm) and variance (nlme varFixed) straight prevents the most common WLS bug in R.", "no":"Check the direction: lm() weights by inverse variance (higher = steadier), while varFixed() specifies variance itself (higher = noisier)."}
::hint `varFixed(~ v)` sets variance proportional to `v`, the exact reverse of `lm()`.
::hint `I(1 / n_tests)` turns high test counts into small variance.

=== step === concept
## Letting R Estimate the Variance Pattern: varPower()

With individual wells, we guessed that SD grew linearly with `miles` (so variance grew like `miles^2`). In real data, you rarely know the exact exponent ahead of time.

Inside `nlme::gls()`, `varPower(form = ~ miles)` models error SD as proportional to `|miles|^delta` (variance proportional to `|miles|^(2 * delta)`) and estimates `delta` directly from the data.

To read `delta` on its natural scale instead of an internal optimization scale, pull it from `modelStruct$varStruct` with `unconstrained = FALSE`.

```r
# Let gls() estimate the variance power directly from the well readings
library(nlme)
set.seed(123)
well_miles <- rep(c(2, 5, 10, 15, 20), each = 10)
well_nitrate <- round(1.5 + 0.25 * well_miles + rnorm(length(well_miles), sd = 0.15 * well_miles), 2)
wells <- data.frame(miles = well_miles, nitrate = well_nitrate)
gls_p <- gls(nitrate ~ miles, data = wells, weights = varPower(form = ~ miles))
round(summary(gls_p)$tTable, 4)
round(coef(gls_p$modelStruct$varStruct, unconstrained = FALSE), 3)
#>              Value Std.Error t-value p-value
#> (Intercept) 1.5273    0.1223 12.4853       0
#> miles       0.2502    0.0291  8.5942       0
#> power 
#> 0.965 
```

`gls()` estimates `power = 0.965`, right beside the true exponent of 1.0 (`SD = 0.15 * miles`). Its slope (0.2502, SE 0.0291) and intercept (1.5273, SE 0.1223) match the known-weight `1 / miles^2` WLS fit almost identically (slope 0.2501, SE 0.0295; intercept 1.5277, SE 0.1190), without forcing you to guess the exponent by hand.

=== step === tryit
## Try It: Estimate the Variance Power with gls()

Thirty pump readings (`pump`) have error spread that grows with `miles`. Fill in the blank (`____`) so `fit_p` lets `gls()` estimate a power variance function of `miles` using `varPower()`.

```r
# Let gls() estimate how error spread grows with distance downstream
library(nlme)
set.seed(55)
p_miles <- rep(c(2, 6, 12), each = 10)
p_nitrate <- round(1.0 + 0.30 * p_miles + rnorm(length(p_miles), sd = 0.12 * p_miles), 2)
pump <- data.frame(miles = p_miles, nitrate = p_nitrate)
fit_p <- gls(nitrate ~ miles, data = pump, weights = ____)
round(coef(fit_p$modelStruct$varStruct, unconstrained = FALSE), 3)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(fit_p)[ \\t]*(?:<-|=)(?![=])(?:[^\\n#]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*fit_p[ \\t]*(?:<-|=)[ \\t]*(?:[(]\\s*(?:(?:nlme::)?gls[ \\t]*[(][ \\t]*nitrate[ \\t]*~[ \\t]*miles[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*pump[ \\t]*,[ \\t]*weights[ \\t]*=[ \\t]*(?:nlme::)?varPower[ \\t]*[(][ \\t]*(?:form[ \\t]*=[ \\t]*)?~[ \\t]*miles[ \\t]*[)]|weights[ \\t]*=[ \\t]*(?:nlme::)?varPower[ \\t]*[(][ \\t]*(?:form[ \\t]*=[ \\t]*)?~[ \\t]*miles[ \\t]*[)][ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*pump)[ \\t]*[)])\\s*[)]|(?:(?:nlme::)?gls[ \\t]*[(][ \\t]*nitrate[ \\t]*~[ \\t]*miles[ \\t]*,[ \\t]*(?:data[ \\t]*=[ \\t]*pump[ \\t]*,[ \\t]*weights[ \\t]*=[ \\t]*(?:nlme::)?varPower[ \\t]*[(][ \\t]*(?:form[ \\t]*=[ \\t]*)?~[ \\t]*miles[ \\t]*[)]|weights[ \\t]*=[ \\t]*(?:nlme::)?varPower[ \\t]*[(][ \\t]*(?:form[ \\t]*=[ \\t]*)?~[ \\t]*miles[ \\t]*[)][ \\t]*,[ \\t]*data[ \\t]*=[ \\t]*pump)[ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Well done. gls() estimates a variance power of 1.195 right from the pump data, close to the true linear spread exponent of 1.0.", "no":"Use varPower() with form = ~ miles inside the weights argument of gls()."}
::hint Pass `varPower(...)` with a one-sided formula naming `miles`.
::hint Replace `____` with `varPower(form = ~ miles)`.
::solution
```r
# Let gls() estimate how error spread grows with distance downstream
library(nlme)
set.seed(55)
p_miles <- rep(c(2, 6, 12), each = 10)
p_nitrate <- round(1.0 + 0.30 * p_miles + rnorm(length(p_miles), sd = 0.12 * p_miles), 2)
pump <- data.frame(miles = p_miles, nitrate = p_nitrate)
fit_p <- gls(nitrate ~ miles, data = pump, weights = varPower(form = ~ miles))
round(coef(fit_p$modelStruct$varStruct, unconstrained = FALSE), 3)
```

=== step === concept
## Beyond Unequal Variance: Correlated Errors

`lm(..., weights = ...)` assumes every error is independent of every other error. What if you measure **one river gauge for 30 consecutive weeks**, and a high reading this week tends to stay high next week?

<img src="www/lesson-diagrams/Weighting-Observations-That-Deserve-Less-Say/correlated-readings-chain.webp" alt="Four separate emerald water-sample flasks on a top shelf with alternating heights above four amber flasks linked by a charcoal bar on a bottom shelf stepping smoothly downward" data-caption="Independent readings (emerald) jump freely each week, while linked AR(1) readings (amber) carry drift forward and act like fewer fresh clues." class="lesson-intuition-img">

Those 30 rows do not give 30 fresh independent clues, so treating them as independent makes the standard error look falsely tiny. In `gls()`, `correlation = corAR1(form = ~ week)` adds AR(1) (lag-1 autocorrelation), modeling readings one week apart as sharing correlation \(\phi\) and two weeks apart as \(\phi^2\).

Below, `arima.sim(list(ar = 0.70), ...)` generates correlated weekly noise with true lag-1 correlation \(\phi = 0.70\) (which `Phi = 0.776` estimates), and `as.numeric()` strips its time-series wrapper so it sits cleanly in a data frame. The call to `modelStruct$corStruct` reads back the estimated \(\phi\).

```r
# Compare independent vs AR(1) errors on 30 consecutive weekly readings
library(nlme)
set.seed(31)
week <- 1:30
err <- as.numeric(arima.sim(list(ar = 0.70), n = 30, sd = 0.4))
gauge <- data.frame(week = week, nitrate = round(3.0 + 0.08 * week + err, 2))
gls_ind <- gls(nitrate ~ week, data = gauge)
gls_ar1 <- gls(nitrate ~ week, data = gauge, correlation = corAR1(form = ~ week))
round(summary(gls_ind)$tTable, 4)
round(summary(gls_ar1)$tTable, 4)
round(coef(gls_ar1$modelStruct$corStruct, unconstrained = FALSE), 3)
#>              Value Std.Error t-value p-value
#> (Intercept) 3.1502    0.1885 16.7107   0e+00
#> week        0.0490    0.0106  4.6120   1e-04
#>              Value Std.Error t-value p-value
#> (Intercept) 3.1625    0.5011  6.3115  0.0000
#> week        0.0436    0.0267  1.6339  0.1135
#>   Phi 
#> 0.776 
```

The slope barely changes (0.0490 vs 0.0436 mg/L per week), yet the standard error more than doubles from 0.0106 to 0.0267 once GLS estimates `Phi = 0.776`. The verdict flips from an apparent slam-dunk trend (`p = 0.0001`) to inconclusive (`p = 0.1135`).

=== step === concept
## The Trap: When Wrong Weights Make Things Worse

Weighting is not free insurance. Suppose all eight stations actually had **equal error variance** (`sigma = 1.0` mg/L everywhere), yet someone plugged in an outdated `n_tests` column anyway.

The simulation below runs 500 constant-variance watersheds and compares OLS against wrongly weighting by `n_sim`.

```r
# Test wrong weights when all 8 stations actually share equal variance
set.seed(7)
miles_sim <- c(2, 4, 6, 8, 10, 12, 14, 16)
n_sim <- c(100, 80, 60, 40, 20, 10, 4, 2)
reps <- 500
c_ols <- numeric(reps)
c_wrong <- numeric(reps)

for (i in 1:reps) {
  y <- 2.0 + 0.30 * miles_sim + rnorm(length(miles_sim), sd = 1.0)
  c_ols[i] <- coef(lm(y ~ miles_sim))[2]
  c_wrong[i] <- coef(lm(y ~ miles_sim, weights = n_sim))[2]
}
round(c(ols_sd = sd(c_ols), wrong_w_sd = sd(c_wrong), ratio = sd(c_wrong) / sd(c_ols)), 4)
#>     ols_sd wrong_w_sd      ratio 
#>     0.0769     0.1253     1.6290
```

When errors truly have equal spread, OLS achieves slope SD 0.0769, while the wrong weights push slope SD up to 0.1253: **63% noisier** (ratio 1.6290). You threw away perfectly accurate information from the stations you down-weighted.

Rule of thumb: use WLS or GLS only when weights come from a solid physical source (like sample sizes `n`) or a clearly modeled variance pattern. If you are guessing shaky weights from tiny counts, plain OLS with Lesson 4's robust SEs is safer.

=== step === quiz
## Order the Workflow for Unequal Variance

Arrange these four steps in the order a practitioner should follow when variance looks unequal.

::reorder {"gate":true, "prompt":"Drag the steps into the recommended workflow order.", "ok":"Clean workflow. Start with OLS diagnostics, pick weights for a real reason, inspect weighted residuals, and compare precision against OLS.", "no":"Inspect the OLS spread before choosing weights, and verify weighted residuals before trusting the new standard errors."}
- Fit OLS and inspect residuals (or known sample sizes) for unequal spread
- Choose inverse-variance weights only when you have a clear source or variance model
- Check weighted residuals to confirm the funnel flattened out
- Compare slope SE against OLS, and fall back to OLS plus robust SEs if weights are shaky
::hint Always diagnose the problem on an unweighted fit first.
::hint Verification with weighted residuals happens right after fitting WLS or GLS.

=== step === concept
## Choosing the Right Tool

Match the method to what you actually know about the errors:

| Scenario | R Call | What It Fixes |
|---|---|---|
| Variance looks unequal, but weights are shaky | OLS + robust SEs (Lesson 4) | Honest SEs without risking bad weights |
| Known precision weights (like group counts `n`) | `lm(y ~ x, weights = n)` | Tighter slope and SE via WLS |
| Smooth funnel, unknown exponent | `gls(y ~ x, weights = varPower(form = ~ x))` | Estimates the variance curve from data |
| Time-ordered or correlated errors | `gls(y ~ x, correlation = corAR1(form = ~ t))` | Stops redundant repeats from shrinking SE |

=== step === quiz
## Final Decision Check

A colleague has 12 weather stations and wants to compute a sample variance from just 3 noisy readings at each station, then plug `1 / s^2` straight into `lm(..., weights = ...)`. What should you advise?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Wise call. Variances estimated from 3 readings bounce wildly, so plugging them into lm() weights can make the slope noisier than plain OLS.", "no":"Sample variances from n = 3 are extremely noisy. Trusting them as exact weights can amplify random error instead of reducing it."}
- Go ahead; any inverse-variance weights always beat OLS in precision.
- Be cautious: variance guesses from 3 points are too noisy and can hurt the slope compared with OLS plus robust SEs.
- Pass `s^2` directly into `lm(..., weights = s^2)` instead of `1 / s^2`.
::hint Remember our constant-variance simulation: misspecified weights inflated the slope SD by 63%.
::hint A variance computed from only 3 observations carries huge sampling error of its own.

=== step === concept
## References

::prose-only the sources are text, not a visual

- [NIST/SEMATECH e-Handbook of Statistical Methods: Section 4.1.4.3 Weighted Least Squares Regression](https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd143.htm)
- [R stats package documentation: lm()](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/lm.html)
- [R nlme package documentation: gls()](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/gls.html)
- [R nlme package documentation: varPower()](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/varPower.html)

=== step === complete
## You Can Weight Data Honestly

You learned how inverse-variance weighting stops noisy points from tugging a regression line, cutting repeated-sampling slope wobble when weights reflect real precision such as group sample sizes or modeled variance.

You can fit and verify weighted least squares with `lm(..., weights = ...)`, check weighted residuals, and decide when to reach for `nlme::gls()` with `varFixed()`, `varPower()`, or `corAR1()`. You also know the warning sign: guessing bad weights can make an estimate noisier than ordinary least squares with robust standard errors.
