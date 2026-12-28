---
title: "Mixed Effects and Longitudinal Models Lesson 7: Troubleshooting Mixed-Model Convergence"
description: "Diagnose the four root causes of mixed-model convergence and boundary warnings in R, then apply and verify the matching fix using nlme and base R."
catalog_blurb: "Diagnose mixed-model convergence warnings and apply the matching fix"
post_type: "LESSON"
curriculum_id: "4.90.7"
webr: true
mathjax: false
lesson_access: "pro"
course_id: "res-mixed"
course_title: "Mixed Effects and Longitudinal Models"
course_lesson: "7"
course_total: "7"
course_landing: "Mixed-Effects-and-Longitudinal-Models-Course.html"
course_prev: "Correlated-Residuals-Inside-a-Group"
course_next: ""
target_minutes: "13"
---

=== step === cover
## Troubleshooting Mixed-Model Convergence

<img src="www/lesson-scenes/What-to-Do-When-Your-Mixed-Model-Will-Not-Converge.webp" alt="A wooden and charcoal produce balance scale tilted sharply to the right, holding one tiny green apple on the raised left pan and a full wooden crate of apples resting on the base stopper on the lowered right pan" class="lesson-scene-img">

You are an agronomist tracking apple yields across regional commercial orchards. You fit a mixed-effects model to link fertilizer, block area, and soil acidity with harvest weight per tree, and R stops you with a message saying it failed to converge or cannot compute uncertainty bounds.

Your first instinct might be to raise the iteration limit, switch optimizers, or ignore the warning and read the fixed-effects table anyway. That can hide an impossible variance estimate, an unstable slope, or a p-value of 0.99 when 70 percent of valley plots suffer frost damage and zero ridge plots do.

What concrete problem is your mixed model actually pointing to, and how do you fix the cause rather than silencing the symptom?

=== step === concept
## A Warning Is a Diagnostic Clue, Not Noise

To fit a mixed model, R runs a numerical optimizer that searches for the parameter values that make your data most likely. Picture walking downhill inside a smooth bowl until the ground levels out at the lowest point: reaching that bottom cleanly is **convergence**.

<img src="www/lesson-diagrams/What-to-Do-When-Your-Mixed-Model-Will-Not-Converge/bowl-convergence.webp" alt="Cutaway wooden bowl holding a green apple settled at the bottom center and an amber apple stopped high on the left wall by a charcoal wedge" data-caption="A green apple at the bowl bottom shows clean convergence; an amber apple caught on the slope shows a stalled or boundary fit." class="lesson-intuition-img">

When `lme()` stops early or `intervals()` refuses to print uncertainty bounds, R's search for best-fitting estimates stopped short or hit a boundary. Treat that message as a diagnostic clue, not noise.

The same patterns appear in `lme4::lmer()` and `glmer()` as "boundary (singular) fit" or "failed to converge." Every runnable example uses `nlme` and base R so you can test each fix directly in the page.

=== step === concept
## Cause 1: When Groups Really Do Not Differ

Start with our first orchard dataset: 8 orchards (`O1` through `O8`), with 5 plots per orchard (40 rows total). Fertilizer boosts apple yield steadily from plot to plot, while the orchards themselves sit in the same valley with nearly identical soil and weather.

Toggle between `boxplot` and `point` below to inspect the raw yields across all 8 orchards. Notice where every orchard's center sits before we fit a single model.

::widget chart-plotter {"data":[{"x":"O1","y":42.2},{"x":"O1","y":47},{"x":"O1","y":50.4},{"x":"O1","y":52.9},{"x":"O1","y":54.8},{"x":"O2","y":45.8},{"x":"O2","y":43.9},{"x":"O2","y":48.1},{"x":"O2","y":52.3},{"x":"O2","y":57.2},{"x":"O3","y":45.2},{"x":"O3","y":48.3},{"x":"O3","y":51.5},{"x":"O3","y":54.5},{"x":"O3","y":54.5},{"x":"O4","y":41.2},{"x":"O4","y":47.9},{"x":"O4","y":48.6},{"x":"O4","y":51.9},{"x":"O4","y":57.1},{"x":"O5","y":44.3},{"x":"O5","y":47.1},{"x":"O5","y":47.6},{"x":"O5","y":51.4},{"x":"O5","y":57.6},{"x":"O6","y":43.5},{"x":"O6","y":46},{"x":"O6","y":47.4},{"x":"O6","y":57.4},{"x":"O6","y":57.3},{"x":"O7","y":41.9},{"x":"O7","y":44.7},{"x":"O7","y":49.7},{"x":"O7","y":54.1},{"x":"O7","y":55.5},{"x":"O8","y":40.6},{"x":"O8","y":48.3},{"x":"O8","y":50.7},{"x":"O8","y":50.9},{"x":"O8","y":55.9}],"geoms":["boxplot","point"],"x":"orchard","y":"yield_kg","code":{"boxplot":"ggplot(orchards, aes(orchard, yield_kg)) +\n  geom_boxplot()","point":"ggplot(orchards, aes(orchard, yield_kg)) +\n  geom_point()"}}

=== step === quiz
## Quick Check: Reading the 8 Orchards

Looking at the 8 orchard boxplots you just inspected, how does the gap between orchard centers compare to the spread of plots inside each orchard?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Right. Orchard medians run from 47.4 kg (O6) to 51.5 kg (O3), and orchard means run from 49.2 kg (O7) to 50.8 kg (O3), while plots inside each orchard span 9.3 to 15.9 kg.", "no":"Look at the dark horizontal median bars across O1 through O8 versus the vertical span from lowest to highest plot inside each orchard."}
- Orchard medians jump by more than 15 kg from lowest to highest.
- Orchard medians sit nearly flat across all 8 orchards, far smaller than the spread inside each orchard.
- Every orchard has zero spread between its own 5 plots.
::hint Focus on the dark horizontal median line inside each box rather than the whiskers, and compare that shift to the full vertical range inside each orchard.

=== step === concept
## Reading a Zero-Variance Boundary Warning in R

Because a variance can never be negative, the lowest value it can take is **0**. When true orchard-to-orchard variance is tiny (or 0), sampling noise pulls the estimate right up against that **0 boundary**.

Let's fit a random-intercept model to those 40 rows, print `VarCorr(m1)`, and ask `intervals(m1)` for 95% confidence intervals. The `tryCatch()` wrapper catches the error message cleanly so R prints it instead of halting.

```r
# Fit a random-intercept model when true orchard variance is zero
library(nlme)
set.seed(303)
df1 <- data.frame(
  orchard = factor(rep(paste0("O", 1:8), each = 5)),
  fert = rep(c(1, 2, 3, 4, 5), times = 8)
)
df1$yield_kg <- round(40 + 3.2 * df1$fert + rnorm(40, 0, 2.0), 1)

m1 <- lme(yield_kg ~ fert, random = ~ 1 | orchard, data = df1)
print(VarCorr(m1))
#> orchard = pdLogChol(1) 
#>             Variance     StdDev      
#> (Intercept) 2.886073e-09 5.372218e-05
#> Residual    2.766303e+00 1.663221e+00

cat(tryCatch(intervals(m1), error = function(e) conditionMessage(e)), "\n")
#> cannot get confidence intervals on var-cov components: Non-positive definite approximate variance-covariance
#>  Consider 'which = "fixed"'
```

Look at the `(Intercept)` row in `VarCorr(m1)`: the orchard standard deviation collapsed to `0.00005` kg while the residual standard deviation is `1.66` kg. That is why `intervals(m1)` fails on the variance components: the estimate is pinned against the 0 floor, where symmetric uncertainty intervals cannot be computed.

=== step === quiz
## Predict: Fixed-Effects Intervals at the Boundary

Notice the hint inside R's error message: `Consider 'which = "fixed"'`. What happens when we ask `intervals(m1, which = "fixed")` on this exact model `m1`?

::predict {"correct":2, "gate":true, "code":"intervals(m1, which = \"fixed\")", "ok":"Exact match. The wall only blocks uncertainty intervals for the collapsed variance component, so the fixed-effects intervals still print cleanly.", "no":"Think about which parameter actually hit the 0 boundary: the orchard variance, or the average fertilizer slope."}
- It throws the same non-positive-definite error because the whole model is broken.
- It succeeds and prints finite 95% intervals for the intercept and fertilizer slope.
- It drops fert from the model and prints only the overall mean.
::hint Re-read the error text: it specifically says it cannot get intervals on "var-cov components".

=== step === concept
## Check Fixed Effects Against Ordinary `lm()`

When `VarCorr()` reveals a variance term pinned near 0, compare the mixed model's fixed effects against an ordinary `lm()` without the orchard term.

```r
# Compare fixed effects from the boundary mixed model and lm()
library(nlme)
set.seed(303)
df1 <- data.frame(
  orchard = factor(rep(paste0("O", 1:8), each = 5)),
  fert = rep(c(1, 2, 3, 4, 5), times = 8)
)
df1$yield_kg <- round(40 + 3.2 * df1$fert + rnorm(40, 0, 2.0), 1)
m1 <- lme(yield_kg ~ fert, random = ~ 1 | orchard, data = df1)

print(intervals(m1, which = "fixed"))
#> Approximate 95% confidence intervals
#>
#>  Fixed effects:
#>                 lower    est.     upper
#> (Intercept) 38.574653 39.8325 41.090347
#> fert         2.903245  3.2825  3.661755

m1_lm <- lm(yield_kg ~ fert, data = df1)
print(round(summary(m1_lm)$coefficients, 4))
#>             Estimate Std. Error t value Pr(>|t|)
#> (Intercept)  39.8325     0.6167 64.5857        0
#> fert          3.2825     0.1860 17.6522        0
```

Both models return the exact same intercept (`39.8325`, 95% CI `38.57` to `41.09`, `lm()` SE `0.6167`) and fertilizer slope (`3.2825`, 95% CI `2.90` to `3.66`, `lm()` SE `0.1860`).

=== step === concept
## Test Whether the Random Intercept Helps

To run a likelihood-ratio test comparing `m1` against a fixed-only baseline, fit `gls()` (the same model as `lm()`, just formatted so `anova()` accepts it alongside `lme()`).

```r
# Run a likelihood-ratio test against a fixed-only gls() model
library(nlme)
set.seed(303)
df1 <- data.frame(
  orchard = factor(rep(paste0("O", 1:8), each = 5)),
  fert = rep(c(1, 2, 3, 4, 5), times = 8)
)
df1$yield_kg <- round(40 + 3.2 * df1$fert + rnorm(40, 0, 2.0), 1)
m1 <- lme(yield_kg ~ fert, random = ~ 1 | orchard, data = df1)

m1_gls <- gls(yield_kg ~ fert, data = df1)
print(anova(m1, m1_gls))
#>        Model df      AIC      BIC    logLik   Test      L.Ratio p-value
#> m1         1  4 162.5757 169.1260 -77.28784                            
#> m1_gls     2  3 160.5757 165.4884 -77.28784 1 vs 2 1.489749e-08  0.9999
```

`anova()` gives `p = 0.9999` and a lower AIC for `m1_gls` (`160.58` vs `162.58`), meaning there is zero evidence the random intercept improves the fit.

**Rule for Cause 1:** When a random slope collapses near 0, simplify back to `~ 1 | group`. When the random intercept itself collapses near 0, keep it if the design creates dependence (such as repeated measurements on the same tree, where ignoring grouping hides correlated errors); otherwise, drop it for cleaner intervals and the same fixed estimates.

=== step === quiz
## Quick Check: Zero-Variance Diagnosis

Complete the diagnostic takeaway for Cause 1.

::fill-blank {"gate":true, "prompt":"When a group variance hits the ___ boundary, check ___ first, and only drop the random term if ___ and your study design agree it adds nothing.", "blanks":["0","VarCorr()","anova()"], "bank":["0","VarCorr()","anova()","intervals()","gls()","100"], "ok":"Nice. Zero is the hard floor for variance, VarCorr() exposes a collapsed standard deviation, and anova() confirms the simpler model matches just as well.", "no":"Think about the floor of a variance, the function that prints random-effect standard deviations, and the function that compares two nested models."}
::hint Variances cannot be negative, so check what function printed 5.37e-05 for the orchard StdDev.

=== step === concept
## Cause 2: Too Few Groups for Correlated Random Slopes

Now look at a second orchard dataset (`df2`): here orchards genuinely differ, with only **6 orchards and 4 plots each** (24 rows total). Asking for `random = ~ 1 + fert | orchard` asks R to estimate three random-effects parameters from just 6 groups: the intercept variance, the fertilizer-slope variance, and the correlation between them.

Watch what `lme()` prints when we fit that correlated random-slope model on `df2`.

```r
# Fit a correlated random slope with only 6 orchards and 4 plots each
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

err_nlminb <- tryCatch(
  lme(yield_kg ~ fert, random = ~ 1 + fert | orchard, data = df2),
  error = function(e) conditionMessage(e)
)
cat(err_nlminb, "\n")
#> nlminb problem, convergence error code = 1
#>   message = iteration limit reached without convergence (10)
```

Notice the difference from Cause 1: the model did not even finish fitting. R's default optimizer (`nlminb`) ran out of steps trying to pin down three intertwined random-effects numbers from only 6 orchards.

=== step === concept
## Test the Optimizer Before Blaming It

Before changing your model, run one fast diagnostic test: ask `lme()` to use a second optimizer with `control = lmeControl(opt = "optim")`. That tells you whether the failure was just a finicky default search algorithm or a genuinely **over-parameterized random structure**.

```r
# Re-run the exact same model with optim to test numerical vs structural failure
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

err_optim <- tryCatch(
  lme(yield_kg ~ fert, random = ~ 1 + fert | orchard, data = df2,
      control = lmeControl(opt = "optim")),
  error = function(e) conditionMessage(e)
)
cat(err_optim, "\n")
#> optim problem, convergence error code = 1
#>   message =
```

Both `nlminb` and `optim` failed on the exact same formula (error code `1` still signals non-convergence even when `optim` leaves `message =` blank). Two completely different search routines failing tells you the bottleneck is **structural**: the dataset does not carry enough information for a correlated intercept and slope across 6 orchards.

=== step === quiz
## Quick Check: When Two Optimizers Both Fail

On `df2` (just 6 orchards), both the default `nlminb` optimizer and `lmeControl(opt = "optim")` failed to converge on `random = ~ 1 + fert | orchard`. What should you do next?

::quiz {"correct":2, "gate":true, "retry":true, "ok":"Correct. Two optimizers failing points to an over-parameterized model, so simplifying the random-effects structure fixes the real cause.", "no":"Cranking up iteration limits or ignoring the warning leaves you with an unreliable fit when the data simply cannot identify all three random-effects parameters."}
- Increase the maximum iteration count to 10,000 and keep the same correlated random slope.
- Simplify the random-effects structure, starting by dropping the intercept-slope correlation.
- Report the warning as harmless because `df2` has 24 total rows.
::hint Remember how many distinct orchards (groups), not total rows, estimate the random-effects variance and correlation.

=== step === concept
## Drop the Correlation First with `pdDiag()`

You do not have to throw away the random slope right away. Wrapping the random formula in `pdDiag()` estimates intercept and fertilizer-slope variances separately while fixing their correlation at 0.

Because `pdDiag()` defines a custom variance-covariance structure, `nlme` passes it inside a named list (`list(orchard = pdDiag(~ 1 + fert))`) instead of `~ 1 + fert | orchard`.

Dropping that single correlation parameter often stabilizes the fit while letting each orchard keep its own slope.

```r
# Drop the intercept-slope correlation using pdDiag()
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

m2_diag <- lme(yield_kg ~ fert, random = list(orchard = pdDiag(~ 1 + fert)), data = df2)
print(VarCorr(m2_diag))
#> orchard = pdDiag(1 + fert) 
#>             Variance  StdDev   
#> (Intercept) 6.7979052 2.6072793
#> fert        0.2812212 0.5303029
#> Residual    2.7294884 1.6521163

print(intervals(m2_diag))
#> Approximate 95% confidence intervals
#>
#>  Fixed effects:
#>                 lower      est.     upper
#> (Intercept) 38.149003 40.991667 43.834330
#> fert         2.598322  3.381667  4.165011
#>
#>  Random Effects:
#>   Level: orchard 
#>                      lower      est.    upper
#> sd((Intercept)) 1.05476160 2.6072793 6.444968
#> sd(fert)        0.09975812 0.5303029 2.819031
#>
#>  Within-group standard error:
#>    lower     est.    upper 
#> 1.159059 1.652116 2.354917
```

It converged immediately, and every confidence interval in `intervals(m2_diag)` is finite: the fixed fertilizer slope is `3.38` kg (95% CI `2.60` to `4.17`), `Residual` SD is `1.65` kg, and `sd((Intercept))` is `2.61` kg. Notice `sd(fert)` is `0.53` kg with a wide 95% CI (`0.10` to `2.82`), which tees up our next check: is that random slope even needed?

=== step === concept
## Check Whether the Extra Slope Is Even Needed

Once `pdDiag()` converges, ask one more honest question: with only 6 orchards, does the random fertilizer slope actually improve fit over a plain random-intercept model? Compare them with `anova()`.

```r
# Compare intercept-only against uncorrelated random slope
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

m2_diag <- lme(yield_kg ~ fert, random = list(orchard = pdDiag(~ 1 + fert)), data = df2)
m2_int <- lme(yield_kg ~ fert, random = ~ 1 | orchard, data = df2)
print(anova(m2_int, m2_diag))
#>         Model df      AIC      BIC    logLik   Test   L.Ratio p-value
#> m2_int      1  4 114.4051 118.7693 -53.20256                         
#> m2_diag     2  5 115.8737 121.3290 -52.93687 1 vs 2 0.5313736   0.466
```

`m2_int` has the lower AIC (`114.41` vs `115.87`) and `L.Ratio = 0.53` (`p = 0.466`). That gives you a clean ladder for Cause 2: try `pdDiag()` to drop the correlation first, and if `anova()` shows the slope variance adds little evidence, simplify further to `~ 1 | group`.

=== step === tryit
## Try It: Simplify `df2` with `pdDiag()`

Complete the code below so `m2_diag` fits an **uncorrelated** random intercept and fertilizer slope by orchard using `pdDiag()`, then prints `VarCorr(m2_diag)`.

```r
# Fit df2 with an uncorrelated random intercept and slope
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

m2_diag <- lme(yield_kg ~ fert,
               random = list(orchard = ____(~ 1 + fert)),
               data = df2)
VarCorr(m2_diag)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(m2_diag)[ \\t]*(?:<<?-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<<?-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*m2_diag[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme\\s*[(]\\s*(?:(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*fert\\s*,\\s*random\\s*=\\s*list\\s*[(]\\s*(?:orchard|\"orchard\"|'orchard')\\s*=\\s*(?:nlme::)?pdDiag\\s*[(]\\s*(?:form\\s*=\\s*)?~\\s*(?:1\\s*\\+\\s*fert|fert\\s*\\+\\s*1|fert)\\s*[)]\\s*[)]\\s*,\\s*(?:data\\s*=\\s*)?df2|(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*fert\\s*,\\s*(?:data\\s*=\\s*)?df2\\s*,\\s*random\\s*=\\s*list\\s*[(]\\s*(?:orchard|\"orchard\"|'orchard')\\s*=\\s*(?:nlme::)?pdDiag\\s*[(]\\s*(?:form\\s*=\\s*)?~\\s*(?:1\\s*\\+\\s*fert|fert\\s*\\+\\s*1|fert)\\s*[)]\\s*[)]|random\\s*=\\s*list\\s*[(]\\s*(?:orchard|\"orchard\"|'orchard')\\s*=\\s*(?:nlme::)?pdDiag\\s*[(]\\s*(?:form\\s*=\\s*)?~\\s*(?:1\\s*\\+\\s*fert|fert\\s*\\+\\s*1|fert)\\s*[)]\\s*[)]\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*fert\\s*,\\s*(?:data\\s*=\\s*)?df2|random\\s*=\\s*list\\s*[(]\\s*(?:orchard|\"orchard\"|'orchard')\\s*=\\s*(?:nlme::)?pdDiag\\s*[(]\\s*(?:form\\s*=\\s*)?~\\s*(?:1\\s*\\+\\s*fert|fert\\s*\\+\\s*1|fert)\\s*[)]\\s*[)]\\s*,\\s*data\\s*=\\s*df2\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*fert)(?:\\s*,\\s*control\\s*=\\s*(?:nlme::)?lmeControl\\s*[(]\\s*opt\\s*=\\s*(?:\"optim\"|'optim')\\s*[)])?\\s*[)][ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*m2_diag[ \\t]*[)]|m2_diag[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|m2_diag[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?print[ \\t]*[(][ \\t]*[)]|(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*m2_diag[ \\t]*[)]|m2_diag[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Clean fit. pdDiag(~ 1 + fert) drops the intercept-slope correlation, letting nlme estimate both standard deviations (2.61 and 0.53) cleanly.", "no":"Replace ____ with the nlme constructor that creates a diagonal (uncorrelated) positive-definite matrix for random effects."}
::hint The function name starts with pd (positive-definite) and ends with Diag (diagonal matrix, zero correlation).
::solution
```r
# Fit df2 with an uncorrelated random intercept and slope
library(nlme)
set.seed(55)
orch2 <- factor(rep(paste0("O", 1:6), each = 4))
fert2 <- rep(1:4, times = 6)
rain2 <- rep(c(10, 25, 18, 30), times = 6) # unmeasured plot rainfall, not in model
b0_2 <- rnorm(6, 0, 4.0); b1_2 <- rnorm(6, 0, 0.4)
df2 <- data.frame(orchard = orch2, fert = fert2,
  # look up each row's orchard intercept and slope
  yield_kg = round(42 + b0_2[as.integer(orch2)] + (2.5 + b1_2[as.integer(orch2)]) * fert2 + 0.1 * rain2 + rnorm(24, 0, 1.5), 1))

m2_diag <- lme(yield_kg ~ fert,
               random = list(orchard = pdDiag(~ 1 + fert)),
               data = df2)
VarCorr(m2_diag)
```

=== step === concept
## Cause 3: Wildly Mismatched Predictor Scales

Now suppose you actually have plenty of data: **10 orchards with 8 plots each** (80 rows total), and both slopes genuinely vary across orchards. The catch is in the units you recorded:

- `area_sqm`: orchard block area in square meters, ranging from `22,926` to `86,024` (SD = `13,441`).
- `ph_shift`: soil acidity change measured in tiny decimals, ranging from `0.00012` to `0.00096` (SD = `0.000194`).

One column's standard deviation is about **69 million times larger** (`69.4M`) than the other's. In the diagram below, raw scales stretch the loss surface on the left into a narrow canyon where steps bounce across steep walls and stall short, while `scale()` turns it into the round bowl on the right so the optimizer moves straight to the minimum.

<img src="www/lesson-diagrams/What-to-Do-When-Your-Mixed-Model-Will-Not-Converge/scale-bowl.svg" alt="Two contour plots side by side: on the left, narrow stretched canyon contours for raw predictor scales where the optimizer zigzags and stalls; on the right, concentric circular contours after standardizing where the optimizer moves straight to the minimum" class="lesson-diagram">

=== step === concept
## Watch Raw Scales Trigger False Convergence

Run `lme()` directly on `area_sqm` and `ph_shift` in `df3`. Even with 80 rows and real random slopes for both predictors, `nlminb` aborts with `false convergence (8)`.

```r
# Raw predictor scales differ by ~69 million times in SD
library(nlme)
set.seed(1)
orch3 <- factor(rep(paste0("O", 1:10), each = 8))
b0_3 <- rnorm(10, 0, 3.0); b1_3 <- rnorm(10, 0, 1.2); b2_3 <- rnorm(10, 0, 1.0)
z_area <- rnorm(80); z_ph <- rnorm(80)
df3 <- data.frame(orchard = orch3,
  area_sqm = round(50000 + 15000 * z_area),
  ph_shift = round(0.0005 + 0.0002 * z_ph, 7),
  # look up each row's orchard intercept and slopes
  yield_kg = round(45 + b0_3[as.integer(orch3)] + (2.4 + b1_3[as.integer(orch3)]) * z_area + (1.8 + b2_3[as.integer(orch3)]) * z_ph + rnorm(80, 0, 1.5), 1))

cat("SD ratio:", signif(sd(df3$area_sqm) / sd(df3$ph_shift), 2), "\n")
#> SD ratio: 6.9e+07

err_raw <- tryCatch(lme(yield_kg ~ area_sqm + ph_shift, random = ~ 1 + area_sqm + ph_shift | orchard, data = df3), error = function(e) conditionMessage(e))
cat(err_raw, "\n")
#> nlminb problem, convergence error code = 1
#>   message = false convergence (8)
```

Notice the printed `SD ratio` is `6.9e+07` (~69 million). We did not run out of data here.

`nlminb` hit `false convergence (8)` (stopping early on a steep ridge before reaching a trustworthy minimum) while balancing slopes per square meter against slopes per full unit of pH.

=== step === quiz
## Predict: Standardize Without Dropping a Single Term

The `scale()` function centers each predictor at `0` and divides by its SD, putting both in SD units; `as.numeric()` turns that result into a plain numeric vector.

Suppose we create `area_z` and `ph_z` with `as.numeric(scale(...))` and refit the **exact same** correlated model (`~ 1 + area_z + ph_z | orchard`) without dropping any term. What do you expect?

::predict {"correct":3, "gate":true, "code":"lme(yield_kg ~ area_z + ph_z,\n    random = ~ 1 + area_z + ph_z | orchard, data = df3)", "ok":"Yes. Turning the stretched canyon into a round bowl lets nlme fit the exact same full model cleanly with finite intervals.", "no":"Remember df3 has 10 orchards, 8 plots each, and genuine random variation in both slopes, so the only flaw was the 69-million-fold unit gap."}
- It still fails with false convergence (8) because the predictors are unchanged in meaning.
- It converges, but `intervals()` fails because random slopes cannot use standardized predictors.
- It converges cleanly with healthy random-effect variances and finite intervals.
::hint Standardizing turns the stretched canyon on the left of our diagram into the round bowl on the right.

=== step === concept
## Standardize with `scale()` and Check Random Effects

Watch the exact same correlated random-slope structure succeed immediately once both predictors are converted to SD units. In `nlme`, `intervals(m3_sc)$reStruct$orchard` extracts just the random-effects intervals table for the `orchard` grouping level.

```r
# Standardize predictors to SD units and inspect random effects
library(nlme)
set.seed(1)
orch3 <- factor(rep(paste0("O", 1:10), each = 8))
b0_3 <- rnorm(10, 0, 3.0); b1_3 <- rnorm(10, 0, 1.2); b2_3 <- rnorm(10, 0, 1.0)
z_area <- rnorm(80); z_ph <- rnorm(80)
df3 <- data.frame(orchard = orch3, area_sqm = round(50000 + 15000 * z_area), ph_shift = round(0.0005 + 0.0002 * z_ph, 7),
  yield_kg = round(45 + b0_3[as.integer(orch3)] + (2.4 + b1_3[as.integer(orch3)]) * z_area + (1.8 + b2_3[as.integer(orch3)]) * z_ph + rnorm(80, 0, 1.5), 1))

df3$area_z <- as.numeric(scale(df3$area_sqm))
df3$ph_z <- as.numeric(scale(df3$ph_shift))
m3_sc <- lme(yield_kg ~ area_z + ph_z, random = ~ 1 + area_z + ph_z | orchard, data = df3)
print(VarCorr(m3_sc))
#> orchard = pdLogChol(1 + area_z + ph_z) 
#>             Variance  StdDev    Corr         
#> (Intercept) 5.2721436 2.2961149 (Intr) area_z
#> area_z      0.5542201 0.7444596 -0.205       
#> ph_z        1.9491600 1.3961232 -0.863  0.256
#> Residual    2.6285668 1.6212856              

print(round(intervals(m3_sc)$reStruct$orchard, 3))
#>                          lower   est.  upper
#> sd((Intercept))          1.398  2.296  3.772
#> sd(area_z)               0.290  0.744  1.911
#> sd(ph_z)                 0.747  1.396  2.608
#> cor((Intercept),area_z) -0.828 -0.205  0.643
#> cor((Intercept),ph_z)   -0.987 -0.863 -0.093
#> cor(area_z,ph_z)        -0.636  0.256  0.855
```

Every variance, correlation, and confidence interval is finite and well-behaved: `sd((Intercept))` is `2.30` kg (`1.40` to `3.77`), `sd(area_z)` is `0.74` kg (`0.29` to `1.91`), and `sd(ph_z)` is `1.40` kg (`0.75` to `2.61`).

=== step === concept
## Interpret Standardized Slopes in Original Units

Now inspect `summary(m3_sc)$tTable`, which is `nlme`'s fixed-effects table holding each estimate, standard error, degrees of freedom, t-value, and p-value.

```r
# Inspect the fixed-effects table for the standardized model
library(nlme)
set.seed(1)
orch3 <- factor(rep(paste0("O", 1:10), each = 8))
b0_3 <- rnorm(10, 0, 3.0); b1_3 <- rnorm(10, 0, 1.2); b2_3 <- rnorm(10, 0, 1.0)
z_area <- rnorm(80); z_ph <- rnorm(80)
df3 <- data.frame(orchard = orch3, area_sqm = round(50000 + 15000 * z_area), ph_shift = round(0.0005 + 0.0002 * z_ph, 7),
  yield_kg = round(45 + b0_3[as.integer(orch3)] + (2.4 + b1_3[as.integer(orch3)]) * z_area + (1.8 + b2_3[as.integer(orch3)]) * z_ph + rnorm(80, 0, 1.5), 1))

df3$area_z <- as.numeric(scale(df3$area_sqm))
df3$ph_z <- as.numeric(scale(df3$ph_shift))
m3_sc <- lme(yield_kg ~ area_z + ph_z, random = ~ 1 + area_z + ph_z | orchard, data = df3)
print(round(summary(m3_sc)$tTable, 3))
#>              Value Std.Error DF t-value p-value
#> (Intercept) 45.690     0.752 68  60.763   0.000
#> area_z       2.737     0.319 68   8.581   0.000
#> ph_z         1.508     0.493 68   3.060   0.003
```

Remember two practical habits when you use `scale()`:

- **Bridge the new units when reporting:** `area_z = 2.737` means a 1-SD larger orchard block (about `13,441` sq m) averages `2.74` kg more yield per tree, not per 1 sq m. Likewise, `ph_z = 1.508` is per 1-SD shift in `ph_shift` (`0.000194`).
- **Wrap in** `as.numeric()`: `scale()` returns a 1-column matrix with extra attributes; `as.numeric()` turns it into a clean numeric vector that behaves smoothly in later summaries and `predict()` calls.

=== step === tryit
## Try It: Fix Mismatched Scales on `df3`

Replace the two `____` blanks below to standardize `df3$area_sqm` and `df3$ph_shift` using `scale()`, then fit the full correlated random-slope model `m3_sc` and inspect `VarCorr(m3_sc)`.

```r
# Standardize both predictors, then refit the full random-slope model
library(nlme)
set.seed(1)
orch3 <- factor(rep(paste0("O", 1:10), each = 8))
b0_3 <- rnorm(10, 0, 3.0); b1_3 <- rnorm(10, 0, 1.2); b2_3 <- rnorm(10, 0, 1.0)
z_area <- rnorm(80); z_ph <- rnorm(80)
df3 <- data.frame(orchard = orch3, area_sqm = round(50000 + 15000 * z_area), ph_shift = round(0.0005 + 0.0002 * z_ph, 7),
  yield_kg = round(45 + b0_3[as.integer(orch3)] + (2.4 + b1_3[as.integer(orch3)]) * z_area + (1.8 + b2_3[as.integer(orch3)]) * z_ph + rnorm(80, 0, 1.5), 1))

df3$area_z <- ____
df3$ph_z <- ____

m3_sc <- lme(yield_kg ~ area_z + ph_z,
             random = ~ 1 + area_z + ph_z | orchard,
             data = df3)
VarCorr(m3_sc)
```

::check {"regex":"^(?![\\s\\S]*#>)(?![\\s\\S]*(?:^|\\n)[ \\t]*> )(?![\\s\\S]*____)(?![\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*(df3\\$area_z|df3\\$ph_z|m3_sc)[ \\t]*(?:<<?-|=)(?![=])(?:[^#\\n]*;|[^\\n]*\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*\\1[ \\t]*(?:<<?-|=)(?![=]))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*df3\\$area_z[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|c|drop)\\s*[(]\\s*(?:base::)?scale\\s*[(]\\s*(?:x\\s*=\\s*)?df3\\$area_sqm(?:\\s*,\\s*(?:center\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*scale\\s*=\\s*(?:TRUE|T))?|scale\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*center\\s*=\\s*(?:TRUE|T))?|(?:TRUE|T)(?:\\s*,\\s*(?:scale\\s*=\\s*)?(?:TRUE|T))?))?\\s*[)]\\s*[)]|(?:base::)?scale\\s*[(]\\s*(?:x\\s*=\\s*)?df3\\$area_sqm(?:\\s*,\\s*(?:center\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*scale\\s*=\\s*(?:TRUE|T))?|scale\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*center\\s*=\\s*(?:TRUE|T))?|(?:TRUE|T)(?:\\s*,\\s*(?:scale\\s*=\\s*)?(?:TRUE|T))?))?\\s*[)](?:\\s*\\x5B\\s*,\\s*1\\s*\\x5D)?)[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m3_sc[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme\\s*[(]\\s*(?:(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*(?:data\\s*=\\s*)?df3|(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*(?:data\\s*=\\s*)?df3\\s*,\\s*random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard|random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*(?:data\\s*=\\s*)?df3|random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*data\\s*=\\s*df3\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z))\\s*[)][ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*(?:(?:base::)?print[ \\t]*[(][ \\t]*(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*m3_sc[ \\t]*[)]|m3_sc[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)])[ \\t]*[)]|m3_sc[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)][ \\t]*\\|>[ \\t]*(?:base::)?print[ \\t]*[(][ \\t]*[)]|(?:(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*m3_sc[ \\t]*[)]|m3_sc[ \\t]*\\|>[ \\t]*(?:nlme::)?VarCorr[ \\t]*[(][ \\t]*[)]))[ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))(?=[\\s\\S]*(?:^|\\n)(?:[^#\\n]*;)?[ \\t]*df3\\$ph_z[ \\t]*(?:<-|=)[ \\t]*(?:(?:base::)?(?:as\\.numeric|as\\.vector|c|drop)\\s*[(]\\s*(?:base::)?scale\\s*[(]\\s*(?:x\\s*=\\s*)?df3\\$ph_shift(?:\\s*,\\s*(?:center\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*scale\\s*=\\s*(?:TRUE|T))?|scale\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*center\\s*=\\s*(?:TRUE|T))?|(?:TRUE|T)(?:\\s*,\\s*(?:scale\\s*=\\s*)?(?:TRUE|T))?))?\\s*[)]\\s*[)]|(?:base::)?scale\\s*[(]\\s*(?:x\\s*=\\s*)?df3\\$ph_shift(?:\\s*,\\s*(?:center\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*scale\\s*=\\s*(?:TRUE|T))?|scale\\s*=\\s*(?:TRUE|T)(?:\\s*,\\s*center\\s*=\\s*(?:TRUE|T))?|(?:TRUE|T)(?:\\s*,\\s*(?:scale\\s*=\\s*)?(?:TRUE|T))?))?\\s*[)](?:\\s*\\x5B\\s*,\\s*1\\s*\\x5D)?)[ \\t]*(?:;(?:[^#\\n]*;)?|(?:#[^\\n]*)?\\n(?:[\\s\\S]*\\n)?(?:[^#\\n]*;)?)[ \\t]*m3_sc[ \\t]*(?:<-|=)[ \\t]*(?:nlme::)?lme\\s*[(]\\s*(?:(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*(?:data\\s*=\\s*)?df3|(?:fixed\\s*=\\s*)?yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*(?:data\\s*=\\s*)?df3\\s*,\\s*random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard|random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*,\\s*(?:data\\s*=\\s*)?df3|random\\s*=\\s*~\\s*(?:1\\s*\\+\\s*)?(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z)\\s*\\|\\s*orchard\\s*,\\s*data\\s*=\\s*df3\\s*,\\s*fixed\\s*=\\s*yield_kg\\s*~\\s*(?:area_z\\s*\\+\\s*ph_z|ph_z\\s*\\+\\s*area_z))\\s*[)][ \\t]*(?:;|(?:#[^\\n]*)?(?:$|\\n)))[\\s\\S]*$", "gate":true, "ok":"Solved. Standardizing both predictors removes the 69-million-fold gap so the full correlated random-slope model converges without dropping a single term.", "no":"Use as.numeric(scale(df3$area_sqm)) for area_z and as.numeric(scale(df3$ph_shift)) for ph_z."}
::hint Wrap scale(df3$area_sqm) and scale(df3$ph_shift) inside as.numeric() so each new column is a plain numeric vector.
::solution
```r
# Standardize both predictors, then refit the full random-slope model
library(nlme)
set.seed(1)
orch3 <- factor(rep(paste0("O", 1:10), each = 8))
b0_3 <- rnorm(10, 0, 3.0); b1_3 <- rnorm(10, 0, 1.2); b2_3 <- rnorm(10, 0, 1.0)
z_area <- rnorm(80); z_ph <- rnorm(80)
df3 <- data.frame(orchard = orch3, area_sqm = round(50000 + 15000 * z_area), ph_shift = round(0.0005 + 0.0002 * z_ph, 7),
  yield_kg = round(45 + b0_3[as.integer(orch3)] + (2.4 + b1_3[as.integer(orch3)]) * z_area + (1.8 + b2_3[as.integer(orch3)]) * z_ph + rnorm(80, 0, 1.5), 1))

df3$area_z <- as.numeric(scale(df3$area_sqm))
df3$ph_z <- as.numeric(scale(df3$ph_shift))

m3_sc <- lme(yield_kg ~ area_z + ph_z,
             random = ~ 1 + area_z + ph_z | orchard,
             data = df3)
VarCorr(m3_sc)
```

=== step === concept
## Cause 4: Binary Separation (All 0s or All 1s)

The fourth root cause hits yes/no outcomes rather than continuous weights. Suppose you record `frost_hit` (`0` = no damage, `1` = frost damage) across 36 plots in 6 orchards, along with `low_pocket` (`0` = upper ridge, `1` = low valley pocket where cold air pools).

Let's fit a logistic regression with `glm(..., family = binomial)` to see the exact signature. Binary mixed models such as `lme4::glmer(..., family = binomial)` suffer the exact same explosion under separation.

```r
# Fit a binomial GLM when frost damage never occurs on upper ridges
frost_df <- data.frame(
  orchard = factor(rep(paste0("O", 1:6), each = 6)),
  low_pocket = c(0,0,0,1,1,1, 0,0,1,1,1,1, 0,0,0,1,1,1,
                 0,0,0,1,1,1, 0,0,1,1,1,1, 0,0,0,1,1,1),
  frost_hit  = c(0,0,0,1,0,1, 0,0,1,1,0,1, 0,0,0,1,0,1,
                 0,0,0,0,1,1, 0,0,1,0,1,1, 0,0,0,1,1,0)
)

m4 <- glm(frost_hit ~ low_pocket + orchard, family = binomial, data = frost_df)
print(round(summary(m4)$coefficients, 2))
#>             Estimate Std. Error z value Pr(>|z|)
#> (Intercept)   -19.68    2680.76   -0.01     0.99
#> low_pocket     20.37    2680.76    0.01     0.99
#> orchardO2       0.41       1.68    0.24     0.81
#> orchardO3       0.00       1.73    0.00     1.00
#> orchardO4       0.00       1.73    0.00     1.00
#> orchardO5       0.41       1.68    0.24     0.81
#> orchardO6       0.00       1.73    0.00     1.00
```

Under separation, R often warns `glm.fit: fitted probabilities numerically 0 or 1 occurred`. Here the smallest fitted probability is `2.8e-09` (just above R's internal `2.2e-15` warning cutoff), so the exploded estimate and SE are the main red flag on this run.

Stare at the `low_pocket` row: the estimate jumped to `20.37`, the SE hit `2680.76`, and `p = 0.99` pretends low valley pockets have no effect.

=== step === concept
## Spot the Empty Cell with `table()`

Cross-tabulate the outcome against each predictor with `table()` right away to see which column contains an all-0 or all-1 slice.

```r
# Cross-tabulate frost_hit against each predictor to find empty 0 cells
frost_df <- data.frame(
  orchard = factor(rep(paste0("O", 1:6), each = 6)),
  low_pocket = c(0,0,0,1,1,1, 0,0,1,1,1,1, 0,0,0,1,1,1,
                 0,0,0,1,1,1, 0,0,1,1,1,1, 0,0,0,1,1,1),
  frost_hit  = c(0,0,0,1,0,1, 0,0,1,1,0,1, 0,0,0,1,0,1,
                 0,0,0,0,1,1, 0,0,1,0,1,1, 0,0,0,1,1,0)
)

print(table(low_pocket = frost_df$low_pocket, frost_hit = frost_df$frost_hit))
#>           frost_hit
#> low_pocket  0  1
#>          0 16  0
#>          1  6 14

print(table(orchard = frost_df$orchard, frost_hit = frost_df$frost_hit))
#>        frost_hit
#> orchard 0 1
#>      O1 4 2
#>      O2 3 3
#>      O3 4 2
#>      O4 4 2
#>      O5 3 3
#>      O6 4 2
```

Every upper ridge plot (`low_pocket = 0`) had **0 frost hits** (`0` of `16`), while low valley pockets had **14 of 20** (`70%`). Every orchard has both 0s and 1s, so `low_pocket` is the sole culprit.

=== step === concept
## Why Separation Breaks the `z`-Test, and What to Do

On the log-odds scale, the only way to keep ridge predictions near probability `0` while valley pockets hit `70%` is to push the ridge baseline intercept toward minus infinity (`-19.68`) and the `low_pocket` slope toward plus infinity (`20.37`). Maximum likelihood stops early at huge estimates with giant standard errors (`2680.76`), making the `z`-test (`p = 0.99`) completely misleading.

<img src="www/lesson-diagrams/What-to-Do-When-Your-Mixed-Model-Will-Not-Converge/ridge-valley-separation.webp" alt="Stepped orchard ground cross-section with four green apples on the high left ridge and four amber plus two green apples in the sunken right valley pocket" data-caption="Upper ridge plots have only undamaged green apples while the valley mixes frost-hit amber and green, pushing log-odds slopes toward infinity." class="lesson-intuition-img">

**Your real next steps:**

- Check that the zero cell is not a data-entry mistake or a predictor accidentally copied from the outcome.
- Collect more observations in the empty cell if possible.
- If the zero cell reflects reality in a small sample, report the exact counts (`0/16` vs `14/20`) or collapse rare levels instead of trusting the giant SE or `p = 0.99`.

=== step === quiz
## Quick Check: Warning Signs of Binary Separation

Select **every** clue below that signals binary separation in a logistic or binary mixed model.

::multi-select {"correct":[1,2,3], "gate":true, "ok":"Spot on. Numerical 0 or 1 probabilities, exploding standard errors with p near 1, and an empty cell in table() are the classic triad of separation. A near-zero StdDev in VarCorr() points to Cause 1 (boundary variance).", "no":"Check which clues describe an all-0 or all-1 slice in a binary outcome versus a continuous group variance hitting 0."}
- A warning that fitted probabilities of 0 or 1 occurred.
- A huge coefficient and standard error (such as 20.37 with SE 2680.76) alongside a p-value near 1.
- A zero-count cell in `table(predictor, outcome)`.
- A random-intercept StdDev of 0.00005 in `VarCorr()` for a continuous weight outcome.
::hint Remember we found Cause 4 in `frost_df` using `glm(..., family = binomial)` and `table()`, whereas Cause 1 appeared in `VarCorr()` on continuous apple yields.

=== step === concept
## When Switching Optimizers Really Does Help

Earlier, `lmeControl(opt = "optim")` failed on `df2` because the model was truly over-parameterized. So when *does* switching optimizers actually solve the problem?

Only when predictors are on comparable scales, the data supports the random structure, and `nlminb` merely stalled on a flat patch.

Watch `df_opt` (10 orchards, 8 plots each, scaled `x1` and `x2`): `nlminb` hits its iteration limit, while `optim` converges with finite intervals and interior variance/correlation estimates (CIs stay wide with only 10 orchards).

```r
# Healthy scaled model where nlminb stalls but optim succeeds cleanly
library(nlme)
set.seed(33)
orch_o <- factor(rep(paste0("O", 1:10), each = 8))
b0_o <- rnorm(10, 0, 3.0); b1_o <- rnorm(10, 0, 1.2); b2_o <- rnorm(10, 0, 1.0)
z1 <- rnorm(80); z2 <- rnorm(80)
df_opt <- data.frame(orchard = orch_o, x1 = round(z1, 2), x2 = round(z2, 2),
  # look up each row's orchard intercept and slopes
  yield_kg = round(45 + b0_o[as.integer(orch_o)] + (2.4 + b1_o[as.integer(orch_o)]) * z1 + (1.8 + b2_o[as.integer(orch_o)]) * z2 + rnorm(80, 0, 1.5), 1))

err_o <- tryCatch(lme(yield_kg ~ x1 + x2, random = ~ 1 + x1 + x2 | orchard, data = df_opt), error = function(e) conditionMessage(e))
cat(err_o, "\n")
#> nlminb problem, convergence error code = 1
#>   message = iteration limit reached without convergence (10)

m_opt <- lme(yield_kg ~ x1 + x2, random = ~ 1 + x1 + x2 | orchard, data = df_opt, control = lmeControl(opt = "optim"))
print(VarCorr(m_opt))
#> orchard = pdLogChol(1 + x1 + x2) 
#>             Variance  StdDev    Corr      
#> (Intercept) 8.8734851 2.9788396 (Intr) x1 
#> x1          0.2021171 0.4495744  0.097    
#> x2          1.8447827 1.3582278 -0.541  0.752
#> Residual    2.5602727 1.6000852           

print(round(intervals(m_opt)$reStruct$orchard, 3))
#>                      lower   est. upper
#> sd((Intercept))      1.804  2.979 4.919
#> sd(x1)               0.094  0.450 2.141
#> sd(x2)               0.706  1.358 2.613
#> cor((Intercept),x1) -0.788  0.097 0.851
#> cor((Intercept),x2) -0.910 -0.541 0.307
#> cor(x1,x2)          -0.847  0.752 0.997
```

Here `optim` returns positive SDs (`sd((Intercept)) = 2.98`, `sd(x1) = 0.45`, `sd(x2) = 1.36`) and interior correlations (`cor(x1, x2) = 0.752`, 95% CI `-0.847` to `0.997`).

Treat `lmeControl(opt = "optim")` as a **verification test**, never a rubber stamp: keep it only when SDs are positive, correlations stay inside -1 and +1, and `intervals()` returns finite bounds.

=== step === concept
## Your Four-Cause Diagnostic Map

Now that you have seen each failure mode in action, keep this 2-by-2 map beside your keyboard whenever a mixed model complains. Match the clue first, run the targeted R check, apply the matching repair, and always verify with `VarCorr()`, `intervals()`, and `anova()`.

<img src="www/lesson-diagrams/What-to-Do-When-Your-Mixed-Model-Will-Not-Converge/four-causes-map.svg" alt="A 2-by-2 diagnostic grid mapping each of the four root causes (zero variance at boundary, over-complex random structure, mismatched predictor scales, and binary separation) to its warning clue, first R check, and matching repair" class="lesson-diagram">

=== step === quiz
## Match Each Warning to Its Matching Repair

Pair each concrete model symptom with the R check or fix that addresses its root cause.

::match {"gate":true, "prompt":"Match each warning symptom on the left to the right diagnostic check or repair on the right.", "pairs":[["VarCorr() shows StdDev = 0.00005 and intervals() errors","Confirm with anova() and drop the zero-variance term if warranted"],["Both nlminb and optim fail with 6 groups and random slopes","Drop slope correlation with pdDiag() or simplify to ~ 1 | group"],["area_sqm spans 23k to 86k while ph_shift spans 0.0001 to 0.001","Standardize both predictors with as.numeric(scale(x)) and refit"],["Binary GLM warns probabilities 0 or 1 with SE = 2680","Inspect table(predictor, outcome) to spot empty 0-count cells"]], "ok":"Every single match is exact. Each symptom maps cleanly to one specific root cause and one targeted fix.", "no":"Look for the pair that matches each exact mechanism: boundary floor, too few groups, unit mismatch, or empty binary cell."}
::hint Check whether the symptom mentions a near-zero StdDev, two optimizers failing, widely different numeric ranges, or a giant SE on a binary outcome.

=== step === quiz
## Order Your Troubleshooting Workflow

Put these four steps in the safest order for handling a mixed-model convergence or boundary warning.

::reorder {"gate":true, "prompt":"Drag the troubleshooting steps into order from first reaction to final check.", "ok":"Great workflow. Read the clue and check for binary separation first, standardize mismatched predictor scales, inspect VarCorr()/intervals() or test optim to separate optimizer limits from structural problems, and finally simplify the random structure and verify with anova().", "no":"Do not jump straight to changing optimizers or deleting random terms before reading the message, inspecting the data with table(), and fixing mismatched scales."}
- Read the exact warning or error message and inspect the data (check for binary separation with table()).
- Check predictor scales and standardize mismatched scales with scale().
- Inspect VarCorr() and intervals() if a fit returned, or test lmeControl(opt = "optim") to separate optimizer limits from structural problems.
- Simplify the random structure (pdDiag() or drop a zero-variance slope) and verify with anova().
::hint Gather the free clues (message, empty cells, and predictor scales) before inspecting variances, testing a second optimizer, or simplifying random terms.

=== step === concept
## References

::prose-only the sources are text, not a visual

- Pinheiro, J. & Bates, D. (R Core Team). [nlme: Linear and Nonlinear Mixed Effects Models (CRAN manual)](https://cran.r-project.org/web/packages/nlme/nlme.pdf).
- R Core Team. [lmeControl: Control Values for lme Fit](https://stat.ethz.ch/R-manual/R-devel/library/nlme/html/lmeControl.html).
- Bolker, B. [GLMM FAQ: Convergence Warnings and Singular Fits](https://bbolker.github.io/mixedmodels-misc/glmmFAQ.html).
- UCLA OARC Statistical Consulting Group. [Complete or Quasi-Complete Separation in Logistic/Probit Regression](https://stats.oarc.ucla.edu/other/mult-pkg/faq/general/faqwhat-is-complete-or-quasi-complete-separation-in-logisticprobit-regression-and-how-do-we-deal-with-them/).

=== step === complete
## You Can Now Diagnose and Repair Convergence Failures

When a mixed model stops or prints a boundary warning, you now know how to trace it to its exact cause instead of silencing the message.

You can spot a zero-variance boundary in `VarCorr()`, test numerical stalls against structural overfitting with `lmeControl(opt = "optim")`, simplify random slopes with `pdDiag()`, remove wild unit gaps with `scale()`, and catch binary separation with `table()` before trusting a misleading p-value.
